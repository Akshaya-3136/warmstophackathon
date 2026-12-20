# WarmStop — Intelligent Community Warming Network

WarmStop is an intelligent community winter-support platform connecting people across India to published government night shelters, hospital attendant facilities, winter essentials organisations, and multilingual support in English, Hindi, and Telugu.

## Runtime Architecture

The application runs on:

- **Frontend:** React 19, TypeScript, Tailwind CSS v4
- **Backend:** Node.js, Express (`server.ts`)
- **Real-time Updates:** Server-Sent Events (`/api/events`)
- **Storage:** Persistent JSON storage (`data/warmstop-db.json`)
- **Maps:** Leaflet.js and OpenStreetMap
- **Weather:** Open-Meteo API
- **Data Import:** Python-based CSV/JSON ingestion (`scripts/import_shelters.py`)

The current application runs locally. AWS services have been explored through a separate demonstration environment, as described below.

## Core Modules

### 1. WarmStay
- Multi-state shelter and warming-space finder.
- Browser geolocation and manual state/city filtering.
- Interactive Leaflet map.
- Reverse geocoding and directions.
- Official helplines.
- QR-based stay-request confirmation where enabled.

### 2. WarmKit
- Directory of published NGO winter clothing and blanket programs.
- Operator-managed inventory.
- Validated item requests.
- Clear distinction between published campaigns and confirmed live stock.

### 3. WarmConnect
- English, Hindi, and Telugu translations.
- Multilingual support and voice read-aloud.
- Official municipal helpline information.

## Honest Data Separation

WarmStop maintains two categories of information:

**Type A — Source-Listed / Verified Identity**
- Shelter names, addresses, categories, helplines, and original source URLs.
- Original source information is preserved.
- Records imported from public portals begin as `source_listed` until approved by an administrator.

**Type B — Live-Updated Availability**
- Bed counts, temporary closures, and clothing stock.
- Updated by authorised organisation operators.
- Unconfirmed availability is explicitly displayed as `Availability unknown` or `Needs confirmation`.

OpenStreetMap is used for geographic information and does not independently verify shelter availability or safety.

## Source-by-Source Integration Report

| Source | States | Access / API | Imported Records |
|---|---|---|---|
| DAY-NULM Portal (MoHUA) | All States | Manual ASP.NET WebForms portal; no public JSON API | Aggregate guidance tracked separately |
| GHMC / Telangana Public Notices | Telangana | Public notices and hospital listings; no API | 4 source-listed shelters |
| DUSIB Rain Basera Portal | Delhi | Public webpage; no public API | 5 source-listed shelters |
| GCC Night Shelter PDF | Tamil Nadu | Official PDF directory | 6 source-listed shelters |
| OpenCity BBMP Shelters Dataset | Karnataka | Open-data CSV / PDF | 5 source-listed shelters |
| GVMC / VMC Public Records | Andhra Pradesh | Municipal releases | 4 source-listed shelters |
| BMC / PMC Municipal Listings | Maharashtra | Municipal listings | 4 source-listed shelters |
| Yashoda Foundation, Faiz-e-Aam Trust, Umar Baitul Maal, Goonj | Telangana, Delhi, Pan-India | Official websites and published documents | 4 NGO profiles and 5 unconfirmed campaign entries |

## AWS Demonstration

As part of the project, AWS services were explored and demonstrated in a temporary AWS Workshop Studio environment.

### AWS Services Used

| AWS Service | Demonstration |
|---|---|
| AWS Step Functions | Created and successfully executed `WarmStopReservationWorkflow` |
| Amazon DynamoDB | Created `WarmStopShelters` and `WarmStopReservations` tables with demonstration records |
| Amazon S3 | Stored AWS demonstration screenshots and workflow evidence |
| Amazon CloudWatch | Verified Step Functions execution metrics, including `ExecutionsSucceeded` |

### Step Functions Workflow

The standalone workflow demonstrates:

1. Reservation validation.
2. Availability decision using a Choice state.
3. Sample reservation confirmation.
4. Generation of a demonstration pass.
5. Rejection branch for invalid reservations.

The workflow execution completed successfully.

### Important Integration Note

The AWS components are currently standalone demonstrations. They are not connected to the running React frontend, Express backend, local JSON database, actual shelter availability, or live reservation system.

The application currently uses local JSON storage. AWS integration is a potential future enhancement.

All AWS demonstration resources were created in a temporary workshop environment and are subject to its lifecycle and cleanup policies.

## Demo Accounts

The application provides Citizen, Organisation Host, and Administrator demo roles.

Demo credentials should be configured locally and must not be published in the public repository.

## 3-Minute Hackathon Demo Flow

1. Open the homepage and switch between English, Hindi, and Telugu using WarmConnect.
2. Open WarmStay, detect your location or select a supported city, and inspect shelters on the Leaflet map.
3. Verify Type A source information and Type B availability status.
4. Open WarmKit to explore published NGO winter-support programs.
5. Sign in as an Organisation Host and demonstrate a live bed-count or inventory update.
6. Observe real-time updates across open browser tabs.
7. Submit a new organisation through Partner and demonstrate administrator verification.

## Future Enhancements

- Integration of AWS Lambda and DynamoDB with the application backend.
- Automated shelter data ingestion.
- Verified real-time shelter availability.
- Expanded municipal and NGO partnerships.
- Improved multilingual accessibility.
- Scalable cloud deployment.

## Project Goal

WarmStop aims to make winter support information more accessible by connecting communities with published shelter information, verified organisations, and transparent availability updates through a simple multilingual platform.