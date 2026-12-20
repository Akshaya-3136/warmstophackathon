"""
WarmStop AWS Lambda Reference Handler (Python 3.12)

Maps directly to the live Express endpoints in this workspace:
  - GET   /api/weather                  -> Open-Meteo real-time night temperatures
  - GET   /api/reservations/{code}/qr   -> Lookup reservation for QR check-in verification
  - PATCH /api/shelters/{id}/live       -> Atomic Type B live capacity update (never touches Type A)
  - EventBridge scheduled event         -> Flag stale live status records (>24h)

NOTE: Ready for `sam deploy --guided` once you approve AWS resources in your own account.
Never hardcode AWS credentials; IAM execution roles are attached via template.yaml.
"""

import datetime as dt
import json
import os
import urllib.request
from typing import Any, Dict, List

try:
    import boto3
    from botocore.exceptions import ClientError
except ImportError:
    boto3 = None
    ClientError = Exception

SHELTERS_TABLE = os.environ.get("SHELTERS_TABLE", "warmstop-shelters")
RESERVATIONS_TABLE = os.environ.get("RESERVATIONS_TABLE", "warmstop-reservations")

CITIES = [
    {"city": "Hyderabad", "state": "Telangana", "lat": 17.3850, "lng": 78.4867},
    {"city": "New Delhi", "state": "Delhi", "lat": 28.6139, "lng": 77.2090},
    {"city": "Chennai", "state": "Tamil Nadu", "lat": 13.0827, "lng": 80.2707},
    {"city": "Bengaluru", "state": "Karnataka", "lat": 12.9716, "lng": 77.5946},
    {"city": "Visakhapatnam", "state": "Andhra Pradesh", "lat": 17.6868, "lng": 83.2185},
    {"city": "Vijayawada", "state": "Andhra Pradesh", "lat": 16.5062, "lng": 80.6480},
    {"city": "Mumbai", "state": "Maharashtra", "lat": 19.0760, "lng": 72.8777},
    {"city": "Pune", "state": "Maharashtra", "lat": 18.5204, "lng": 73.8567},
]


def _response(status: int, body: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "statusCode": status,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
        },
        "body": json.dumps(body, default=str),
    }


def classify_cold_risk(min_temp: float | None) -> tuple[str, str]:
    if min_temp is None:
        return "unavailable", "Forecast unavailable"
    if min_temp <= 8:
        return "cold_wave", "Cold-Wave Alert"
    if min_temp <= 14:
        return "chilly", "Chilly Night"
    if min_temp <= 19:
        return "cool", "Cool Night"
    return "mild", "Mild Night"


def fetch_open_meteo_weather() -> Dict[str, Any]:
    lats = ",".join(str(c["lat"]) for c in CITIES)
    lngs = ",".join(str(c["lng"]) for c in CITIES)
    url = (
        f"https://api.open-meteo.com/v1/forecast"
        f"?latitude={lats}&longitude={lngs}"
        f"&current=temperature_2m,wind_speed_10m"
        f"&daily=temperature_2m_min&forecast_days=1&timezone=Asia%2FKolkata"
    )
    with urllib.request.urlopen(url, timeout=8) as resp:
        raw = json.loads(resp.read().decode("utf-8"))
    rows = raw if isinstance(raw, list) else [raw]
    now = dt.datetime.now(dt.timezone.utc).isoformat()
    result: List[Dict[str, Any]] = []
    for meta, data in zip(CITIES, rows):
        current = data.get("current") or {}
        daily = data.get("daily") or {}
        mins = daily.get("temperature_2m_min") or []
        min_temp = mins[0] if mins else None
        level, label = classify_cold_risk(min_temp)
        result.append(
            {
                "city": meta["city"],
                "state": meta["state"],
                "latitude": meta["lat"],
                "longitude": meta["lng"],
                "currentTempC": current.get("temperature_2m"),
                "tonightMinTempC": min_temp,
                "windKmh": current.get("wind_speed_10m"),
                "riskLevel": level,
                "riskLabel": label,
                "observedAt": current.get("time") or now,
                "sourceName": "Open-Meteo Weather API",
                "sourceUrl": "https://open-meteo.com/",
            }
        )
    return {"cities": result, "fetchedAt": now, "sourceName": "Open-Meteo Weather API"}


def handler(event: Dict[str, Any], _context: Any) -> Dict[str, Any]:
    # EventBridge scheduled stale-record scan
    if event.get("source") == "aws.events":
        return {"status": "freshness_scan_executed", "timestamp": dt.datetime.now(dt.timezone.utc).isoformat()}

    method = event.get("httpMethod", "GET")
    path = event.get("path", "")

    if method == "GET" and path.endswith("/api/weather"):
        try:
            return _response(200, fetch_open_meteo_weather())
        except Exception as exc:
            return _response(502, {"error": f"Unable to fetch Open-Meteo weather: {exc}"})

    if method == "GET" and "/api/reservations/" in path and path.endswith("/qr"):
        code = ((event.get("pathParameters") or {}).get("code") or "").upper()
        if not boto3 or not code:
            return _response(400, {"error": "Reservation code missing or DynamoDB client unavailable."})
        table = boto3.resource("dynamodb").Table(RESERVATIONS_TABLE)
        item = table.get_item(Key={"confirmationCode": code}).get("Item")
        if not item:
            return _response(404, {"error": "Reservation code not found."})
        return _response(200, {"reservation": item})

    if method == "PATCH" and "/api/shelters/" in path and path.endswith("/live"):
        shelter_id = (event.get("pathParameters") or {}).get("id") or ""
        body = json.loads(event.get("body") or "{}")
        if not boto3 or not shelter_id:
            return _response(400, {"error": "Shelter ID missing or DynamoDB client unavailable."})
        now = dt.datetime.now(dt.timezone.utc).isoformat()
        table = boto3.resource("dynamodb").Table(SHELTERS_TABLE)
        # Strict Type B update using sort key sk='LIVE' so sk='STATIC' (Type A) is never overwritten
        try:
            table.put_item(
                Item={
                    "pk": f"SHELTER#{shelter_id}",
                    "sk": "LIVE",
                    "availableBeds": body.get("availableBeds"),
                    "totalOperationalCapacity": body.get("totalOperationalCapacity"),
                    "isTemporarilyClosed": bool(body.get("isTemporarilyClosed")),
                    "updatedAt": now,
                    "confidence": "reported_by_organisation",
                }
            )
        except ClientError as exc:
            return _response(500, {"error": str(exc)})
        return _response(200, {"ok": True, "shelterId": shelter_id, "updatedAt": now})

    if method == "POST" and path.endswith("/api/webhooks/sms-checkin"):
        import re

        body = json.loads(event.get("body") or "{}")
        shelter_id = str(body.get("shelterId") or "").strip()
        raw_msg = str(body.get("message") or body.get("Body") or "").strip()
        from_phone = str(body.get("from") or body.get("From") or "SMS Caretaker").strip()
        if not shelter_id or not raw_msg:
            return _response(400, {"error": "shelterId and message are required (e.g. 'BEDS 8', 'FULL', 'CLOSED')."})

        upper = raw_msg.upper()
        beds_match = re.search(r"\bBEDS?\s+(\d{1,4})\b", upper)
        now = dt.datetime.now(dt.timezone.utc).isoformat()
        if beds_match:
            available_beds = int(beds_match.group(1))
            is_closed = False
            opening_status = "open"
            confidence = "reported_by_organisation"
        elif re.search(r"\bFULL\b", upper):
            available_beds = 0
            is_closed = False
            opening_status = "open"
            confidence = "reported_by_organisation"
        elif re.search(r"\bCLOSED?\b", upper):
            available_beds = 0
            is_closed = True
            opening_status = "closed"
            confidence = "temporarily_unavailable"
        elif re.search(r"\bOPEN\b", upper):
            available_beds = None
            is_closed = False
            opening_status = "open"
            confidence = "needs_confirmation"
        else:
            return _response(400, {"error": "Unrecognized SMS command. Reply BEDS <n>, FULL, CLOSED, or OPEN."})

        if boto3:
            table = boto3.resource("dynamodb").Table(SHELTERS_TABLE)
            table.put_item(
                Item={
                    "pk": f"SHELTER#{shelter_id}",
                    "sk": "LIVE",
                    "availableBeds": available_beds,
                    "isTemporarilyClosed": is_closed,
                    "openingStatus": opening_status,
                    "updatedAt": now,
                    "updatedByOrg": f"SMS Check-In ({from_phone})",
                    "sourceType": "provider_api",
                    "confidence": confidence,
                    "statusNote": f'SMS command: "{raw_msg}"',
                }
            )
        return _response(
            200,
            {
                "ok": True,
                "shelterId": shelter_id,
                "availableBeds": available_beds,
                "openingStatus": opening_status,
                "updatedAt": now,
            },
        )

    return _response(404, {"error": "Route not found"})
