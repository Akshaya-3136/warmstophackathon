#!/usr/bin/env python3
"""
WarmStop reusable CSV/JSON shelter import script.

Reads permitted public CSV or JSON shelter files, validates required fields,
deduplicates entries, separates Type A (source-listed static details) from
Type B (live availability = Unknown), and outputs DynamoDB-compatible JSON
ready for WarmStop ingestion.

Usage:
  python scripts/import_shelters.py --input shelters.csv --source-name "BBMP OpenCity" --source-url "https://data.opencity.in/dataset/bbmp-homeless-shelters" --out imported_shelters.json
"""

import argparse
import csv
import datetime as dt
import hashlib
import json
from pathlib import Path
from typing import Any, Dict, List


def make_record_id(name: str, city: str, state: str) -> str:
    digest = hashlib.sha256(f"{name.strip().lower()}|{city.strip().lower()}|{state.strip().lower()}".encode("utf-8")).hexdigest()[:10]
    return f"imp-{digest}"


def parse_float(val: Any):
    try:
        if val is None or str(val).strip() == "":
            return None
        return float(str(val).strip())
    except ValueError:
        return None


def load_rows(path: Path) -> List[Dict[str, Any]]:
    if path.suffix.lower() == ".json":
        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else [data]
    if path.suffix.lower() == ".csv":
        with path.open("r", encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))
    raise ValueError(f"Unsupported file format: {path.suffix}")


def normalize_records(rows: List[Dict[str, Any]], source_name: str, source_url: str) -> List[Dict[str, Any]]:
    now = dt.datetime.now(dt.timezone.utc).isoformat()
    seen = set()
    output: List[Dict[str, Any]] = []

    for row in rows:
        name = str(row.get("name") or row.get("Shelter Name") or "").strip()
        address = str(row.get("address") or row.get("Address") or "").strip()
        city = str(row.get("city") or row.get("City") or "").strip()
        state = str(row.get("state") or row.get("State") or "").strip()

        if not (name and address and city and state):
            continue

        dedup_key = (name.lower(), city.lower(), state.lower())
        if dedup_key in seen:
            continue
        seen.add(dedup_key)

        lat = parse_float(row.get("latitude") or row.get("lat"))
        lng = parse_float(row.get("longitude") or row.get("lng"))
        rec_id = make_record_id(name, city, state)

        output.append(
            {
                "static": {
                    "id": rec_id,
                    "name": name,
                    "category": "overnight_shelter",
                    "demographic": str(row.get("demographic") or "General").strip(),
                    "organisationName": str(row.get("organisationName") or source_name).strip(),
                    "operatorType": "government",
                    "address": address,
                    "area": str(row.get("area") or city).strip(),
                    "city": city,
                    "state": state,
                    "country": "India",
                    "latitude": lat,
                    "longitude": lng,
                    "geocodingStatus": "approximate_area" if (lat is not None and lng is not None) else "missing_coordinates",
                    "facilities": [x.strip() for x in str(row.get("facilities") or "").split(",") if x.strip()],
                    "openingHours": str(row.get("openingHours") or "Confirm locally").strip(),
                    "supportsReservations": False,
                    "sourceName": source_name,
                    "sourceUrl": source_url,
                    "importedAt": now,
                    "verificationStatus": "source_listed",
                    "lastUpdatedAt": now,
                },
                "live": {
                    "shelterId": rec_id,
                    "availableBeds": None,
                    "totalOperationalCapacity": None,
                    "isTemporarilyClosed": False,
                    "openingStatus": "unknown",
                    "updatedAt": None,
                    "updatedByOrg": "No live provider feed connected",
                    "sourceType": "none",
                    "confidence": "unknown",
                    "isStale": False,
                },
            }
        )

    return output


def main() -> None:
    parser = argparse.ArgumentParser(description="Import permitted shelter CSV/JSON files for WarmStop.")
    parser.add_argument("--input", required=True, help="Path to CSV or JSON input file")
    parser.add_argument("--source-name", required=True, help="Official source attribution name")
    parser.add_argument("--source-url", required=True, help="Original official source URL")
    parser.add_argument("--out", default="imported_shelters.json", help="Output JSON path")
    args = parser.parse_args()

    rows = load_rows(Path(args.input))
    records = normalize_records(rows, args.source_name, args.source_url)
    Path(args.out).write_text(json.dumps(records, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Exported {len(records)} deduplicated source-listed record(s) to {args.out}")


if __name__ == "__main__":
    main()
