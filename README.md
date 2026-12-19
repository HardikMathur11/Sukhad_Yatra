<div align="center">

# Sukhad Yatra

### Smarter Journeys. Safer Connections.

*An Indian Railways connecting-train risk monitor, backup planner, and passenger companion powered by AWS Serverless & Amazon SageMaker.*

[![License: MIT](https://img.shields.io/badge/License-MIT-176B52?style=flat-square)](./LICENSE)
[![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%2B%20TypeScript-1B5698?style=flat-square&logo=react&logoColor=white)](./package.json)
[![AWS API Gateway](https://img.shields.io/badge/AWS-API%20Gateway-C62828?style=flat-square&logo=amazonaws&logoColor=white)](./template.yaml)
[![AWS Lambda](https://img.shields.io/badge/AWS-Lambda%20(Node%2020)-D98218?style=flat-square&logo=awslambda&logoColor=white)](./backend/src/lambdas/)
[![Amazon DynamoDB](https://img.shields.io/badge/AWS-DynamoDB%20(6%20Tables)-1B5698?style=flat-square&logo=amazondynamodb&logoColor=white)](./template.yaml)
[![Amazon EventBridge](https://img.shields.io/badge/AWS-EventBridge-C62828?style=flat-square&logo=amazonaws&logoColor=white)](./template.yaml)
[![Amazon SNS](https://img.shields.io/badge/AWS-SNS%20Alerts-6D28D9?style=flat-square&logo=amazonaws&logoColor=white)](./backend/src/lambdas/pollTrains.ts)
[![Amazon SageMaker](https://img.shields.io/badge/AWS-SageMaker%20AI-176B52?style=flat-square&logo=amazonaws&logoColor=white)](./backend/src/shared/sagemakerClient.ts)

</div>

---

## Table of Contents

- [Why Sukhad Yatra?](#why-sukhad-yatra)
- [Core Passenger Features](#core-passenger-features)
- [How Connection Risk Works](#how-connection-risk-works)
- [AWS Cloud Architecture](#aws-cloud-architecture)
- [Organized Repository Structure](#organized-repository-structure)
- [Backend API Reference](#backend-api-reference)
- [Quick Start (Local Development)](#quick-start-local-development)
- [AWS SAM Cloud Deployment](#aws-sam-cloud-deployment)
- [License](#license)

---

## Why Sukhad Yatra?

Across Indian Railways—especially during North Indian winter fog—passengers frequently connect between two trains on separate PNRs. Standard tracking apps show each train independently, forcing travellers to guess in the middle of a delay whether they can still walk across the footbridge in time or need to switch to a backup train, bus, cab, or IRCTC TDR refund claim.

**Sukhad Yatra** monitors **Train A + Interchange Transfer + Train B** together as one connected journey and tells passengers clearly—in plain English, Hindi, and 8 additional Indian languages—whether their connection is safe or needs action.

---

## Core Passenger Features

### 1. Flexible Journey Planning (`/add-connection` & `/trains`)
- **PNR Auto-Fill (Optional)**: Enter 1 or 2 ten-digit PNRs (`POST /pnr`) to automatically fill train numbers, stations, schedules, and platforms—or skip PNR completely and enter trains manually.
- **Smart City Route Finder (`POST /ai/find-trips`)**: Enter any origin and destination city (e.g., *Agra → Chandigarh*) to receive both a **Cheapest Option** and a **Fastest Option** via **Amazon SageMaker AI** + live RailRadar route context, then load either into the planner in one click.
- **Find Trains (`/trains`)**: Direct station-to-station train search (`GET /trains/between/:from/:to`) backed by a 24-hour DynamoDB timetable cache.

### 2. Connection Risk Monitor (`/protection` & `/my-journey`)
- **Four Clear Statuses**: `SAFE` (Green), `RISKY` (Amber), `MISSED` (Red), and `UNCERTAIN` (Sapphire/Dashed — shown whenever telemetry is missing or older than 15 minutes).
- **My Journeys Hub (`/my-journey`)**: Filter trips (`All`, `Upcoming`, `Past`, `Cancelled`), inspect timeline metrics, and launch trip-specific **Plan B** or **Escape Plan** directly from each trip card.
- **Personal Walk Profiles & Winter Buffers**: Accounts for walking pace (Fast, Normal, Luggage, Elderly/Kids, Wheelchair), footbridge transfers, and winter fog cushions.

### 3. Recovery, Family Sharing & 3D Orientation
- **Plan B Next Trains (`/plan-b`)**: Ranks upcoming connecting trains departing after `Train A Predicted Arrival + Transfer Time`, highlighting cancellations and waiting gaps alongside plain-language English & Hindi summaries.
- **Road & Metro Escape Plan (`/escape-plan`)**: Surfaces cab, state bus, metro, and waiting-room fallback options with realistic road travel context.
- **Family Pickup Mode (`/pickup` & `/share/:token`)**: Read-only live ETA link so family waiting at the station always sees accurate arrival updates.
- **3D Coach & Station Orientation (`/coach-3d`)**: Interactive Three.js 3D Indian Railways train and platform layout alongside a 3D animated startup splash experience.

### 4. Rail Sewak — Passenger AI Companion
- Floating bottom-right assistant powered server-side by **Amazon SageMaker** (`POST /ai/rail-sewak`).
- Grounded strictly in Sukhad Yatra workflows and the passenger's active journey state, distinguishing live verified telemetry from user-entered delays or IRCTC/NTES general rules.

---

## How Connection Risk Works

The connection math runs deterministically in both [connectionEngine.ts](./src/utils/connectionEngine.ts) and [connectionLogic.ts](./backend/src/shared/connectionLogic.ts):

$$\text{Required Transfer Time} = \text{Transfer} + \text{Platform Walk} + \text{Footbridge} + \text{Winter Buffer} + \text{Safety Margin}$$

$$\text{Available Slack} = \text{Train B Expected Departure} - \left(\text{Train A Predicted Arrival} + \text{Required Transfer Time}\right)$$

| Status | Rule | Decision Meaning |
| :--- | :--- | :--- |
| **SAFE** | `Slack >= 20 min` & fresh data | Comfortable margin to switch platforms |
| **RISKY** | `0 <= Slack < 20 min` & fresh data | Tight gap — inspect Plan B and decision cutoff |
| **MISSED** | `Slack < 0 min` or Train B cancelled | Likely missed — take Plan B train, Escape Plan, or IRCTC TDR |
| **UNCERTAIN** | Timing missing, offline, or `> 15 min` old | Honest state — never fabricates or guesses live delays |

**Worked Example (`AGC → NDLS → CDG`)**: Train A scheduled arrival `14:30` with `+35m` delay arrives at `15:05`. With `30m` total transfer requirement, earliest safe departure is `15:35`. For a Train B departure at `16:00`, **Available Slack = `25m` (`SAFE`)**; if Train A delay rises to `+45m` (`15:15`), **Available Slack drops to `15m` (`RISKY`)** and **Plan B** triggers automatically.

---

## AWS Cloud Architecture

Sukhad Yatra is built as an event-driven serverless backend defined in [template.yaml](./template.yaml) using **6 core AWS services**:

| AWS Service | Role in Sukhad Yatra | Implementation Files |
| :--- | :--- | :--- |
| **Amazon API Gateway** | HTTP API (`FogModeApi`) routing REST endpoints with CORS to serverless functions | [template.yaml](./template.yaml) |
| **AWS Lambda** | 15 TypeScript Node.js 20 microservice modules for trips, trains, PNR, Plan B, simulation & AI | [backend/src/lambdas/](./backend/src/lambdas/) |
| **Amazon DynamoDB** | 6 PAY_PER_REQUEST NoSQL tables with automatic TTL expiration and quota-saving caches (`3m` live status, `24h` timetables) | [dynamoClient.ts](./backend/src/shared/dynamoClient.ts) |
| **Amazon EventBridge** | `PollSchedule` (`rate(5 minutes)`) triggers background polling of active trips even when passengers lose connectivity | [pollTrains.ts](./backend/src/lambdas/pollTrains.ts) |
| **Amazon SNS** | `FogMode-Alerts` topic subscribing opt-in passenger emails and publishing bilingual English + Hindi risk alerts | [createTrip.ts](./backend/src/lambdas/createTrip.ts), [pollTrains.ts](./backend/src/lambdas/pollTrains.ts) |
| **Amazon SageMaker** | `@aws-sdk/client-sagemaker-runtime` + SageMaker inference endpoints powering delay prediction, Plan B explanations, Rail Sewak chat & smart route discovery | [sagemakerClient.ts](./backend/src/shared/sagemakerClient.ts), [predictDelay.ts](./backend/src/lambdas/predictDelay.ts) |

```mermaid
flowchart LR
  UI["React 19 Web App\n(Vite + Tailwind + Three.js)"] -->|HTTPS JSON| APIGW["Amazon API Gateway\n(HTTP API)"]

  subgraph AWS["AWS Serverless Backend (ap-south-1)"]
    APIGW --> TRIPS["AWS Lambda\nTrips · Status · Share"]
    APIGW --> RECOVERY["AWS Lambda\nPlan B · Escape · PNR"]
    APIGW --> AI["AWS Lambda\nRail Sewak · Trip Finder · Predict"]
    EB["Amazon EventBridge\n(rate: 5 minutes)"] --> POLL["AWS Lambda\npollTrains.ts"]

    TRIPS & RECOVERY & POLL --> DDB[("Amazon DynamoDB\n6 Tables + TTL Caches")]
    POLL --> SNS["Amazon SNS\nBilingual EN/HI Alerts"]
    AI & RECOVERY --> SM["Amazon SageMaker\nRuntime & AI Endpoints"]
  end

  RECOVERY & POLL -->|3m/24h Cached| RR["RailRadar Live API"]
```

### DynamoDB Data Model (6 Tables)

1. `FogMode-Trips` (`trip_id`) — Saved journeys, transfer profiles, alert preferences, simulation flags, and share tokens.
2. `FogMode-TrainStatus` (`train_date`, TTL enabled) — 3-minute live status cache protecting free RailRadar API quotas.
3. `FogMode-Timetable` (`station_dest`) — 24-hour station-to-station & Plan B timetable cache.
4. `FogMode-AlertLog` (`trip_id`, `timestamp`, TTL enabled) — Alert history for in-app notifications and SNS audit trail.
5. `FogMode-DelayHistory` (`train_no`, `date_stn`) — Historical seasonal delay samples used by Amazon SageMaker `predictDelay`.
6. `FogMode-FareRules` (`city_mode`) — Reference cab, bus, and metro fallback cost/distance rules for Escape Plan.

---

## Organized Repository Structure

```text
.
├── src/
│   ├── components/
│   │   ├── home/               # HeroSection & SmartToolsGrid
│   │   ├── Layout/             # AppShell (navigation, footer, mobile bar)
│   │   ├── planner/            # PnrAutofillPanel & LocationTripFinderPanel
│   │   ├── protection/         # ConnectionSummaryMetrics, ConnectionTimeline, DelayTestControls
│   │   ├── ui/                 # Reusable Button, Card, Badge, Modal, Input, Skeleton, Tooltip
│   │   ├── StartupSplash.tsx   # 3D multi-color Indian Railways opening scene
│   │   ├── RailSewakWidget.tsx # Floating passenger AI assistant
│   │   └── TrainTwin3D.tsx     # Real-time 3D connection monitor
│   ├── pages/                  # Route pages (Home, My Journeys, Protection, Plan B, Find Trains, 3D Coach, etc.)
│   ├── services/               # fogApiClient, railSewakService, alertService, pickupApiService
│   ├── store/                  # Zustand state persistence & backend sync
│   ├── utils/                  # Deterministic connectionEngine math
│   └── i18n/                   # 10 Indian language translations
├── backend/src/
│   ├── lambdas/                # 15 serverless handlers (createTrip, getStatus, planB, escapePlan,
│   │                           # pnrLookup, searchTrains, shareView, simulate, pollTrains,
│   │                           # predictDelay, railSewak, tripFinder, tripManagement, getTrainInfo, httpHelpers)
│   ├── shared/                 # sagemakerClient.ts, dynamoClient.ts, railRadarAdapter.ts, connectionLogic.ts
│   └── server.ts               # Express local API gateway mirroring AWS SAM routes + EventBridge poller
├── database/                   # SQL reference schemas & seed data alongside DynamoDB model
├── deployment/                 # Dockerfiles & Nginx configuration for containerized deployment
├── docs/                       # API specs, architecture notes, deployment guide & verification logs
├── tests/                      # 4 Vitest suites covering risk math, alerts, PNR, context & pickup
├── .github/workflows/          # GitHub Actions CI/CD (deploy-sam.yml)
├── template.yaml               # AWS SAM infrastructure-as-code definition
├── docker-compose.yml          # Optional local DynamoDB container (:8000)
├── LICENSE                     # MIT License
└── package.json                # Unified workspace scripts & dependencies
```

---

## Backend API Reference

| Group | Method & Path | Lambda Handler | Purpose |
| :--- | :--- | :--- | :--- |
| **Health & Meta** | `GET /health` | `server.ts` | Backend health, RailRadar key status, Amazon SageMaker AI readiness & DynamoDB mode |
| **Health & Meta** | `GET /stations` | `tripManagement.ts` | Major Indian Railways station directory |
| **Journeys** | `POST /trips` | `createTrip.ts` | Save connecting trip, subscribe email to Amazon SNS & generate `share_token` |
| **Journeys** | `GET /trips/:id/status` | `getStatus.ts` | Live/cached status fetch + authoritative slack & risk classification |
| **Journeys** | `PATCH /trips/:id` / `DELETE` | `tripManagement.ts` | Edit connection parameters or remove saved trip |
| **Recovery** | `GET /trips/:id/planb` | `planB.ts` | Ranked backup trains + Amazon SageMaker plain-language guidance |
| **Recovery** | `GET /trips/:id/escape` | `escapePlan.ts` | Cab, bus & metro fallback options backed by `FareRules` |
| **Recovery** | `GET /trips/:id/predict` | `predictDelay.ts` | Amazon SageMaker fog delay forecast using `DelayHistory` |
| **Trains & PNR** | `GET /trains/between/:from/:to` | `searchTrains.ts` | Station-to-station search with 24h DynamoDB timetable cache |
| **Trains & PNR** | `GET /trains/:trainNumber` | `getTrainInfo.ts` | Single train schedule & route lookup |
| **Trains & PNR** | `POST /pnr` | `pnrLookup.ts` | PNR auto-fill status lookup |
| **Amazon SageMaker AI** | `POST /ai/rail-sewak` | `railSewak.ts` | Sukhad Yatra-scoped passenger assistant powered by Amazon SageMaker |
| **Amazon SageMaker AI** | `POST /ai/find-trips` | `tripFinder.ts` | Location-based Cheapest & Fastest route finder powered by Amazon SageMaker |
| **Sharing & Alerts** | `GET /share/:token` | `shareView.ts` | Read-only Family Pickup view payload |
| **Sharing & Alerts** | `GET /alerts` / `POST /alerts/:id/read` | `tripManagement.ts` | Retrieve alerts & mark notifications read |
| **Demo & Polling** | `POST /admin/simulate` · `/admin/poll` | `simulate.ts` / `pollTrains.ts` | Replay fog scenarios or trigger manual EventBridge poll cycle |

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 20+** and `npm`
- **Docker** *(optional — local backend falls back automatically to an in-memory store if DynamoDB Local on `:8000` is not running)*

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy [.env.example](./.env.example) to `.env` (`.env*` is ignored by [.gitignore](./.gitignore) — never commit API keys):

```env
PORT=4000
VITE_API_BASE_URL=http://localhost:4000
DATA_ADAPTER_MODE=HYBRID
RAILRADAR_API_KEY=your_railradar_api_key

# Amazon SageMaker AI (Backend-only)
SAGEMAKER_ENDPOINT_NAME=your_sagemaker_endpoint_name
SAGEMAKER_API_KEY=your_sagemaker_inference_api_key
SAGEMAKER_INFERENCE_URL=your_sagemaker_inference_url
SAGEMAKER_MODEL=openai/gpt-oss-120b
```

### 3. Run Locally
```bash
# Optional: Start local DynamoDB on port 8000
docker compose up -d

# Terminal A: Start Express API Gateway + EventBridge local poller (:4000)
npm run dev:api

# Terminal B: Start React 19 Vite frontend (:3000)
npm run dev
```

### 4. Verify Lint, Tests & Production Builds
```bash
npm run lint          # TypeScript type-check (tsc --noEmit)
npm test              # Vitest unit suites (tests/*.test.ts)
npm run build         # Production Vite bundle -> dist/
npm run build:backend # Bundle all 15 AWS Lambda handlers -> backend/dist/lambdas/
```

---

## AWS SAM Cloud Deployment

All serverless resources in [template.yaml](./template.yaml) deploy cleanly via AWS SAM CLI (or the included [.github/workflows/deploy-sam.yml](./.github/workflows/deploy-sam.yml) GitHub Action):

```bash
npm run build:backend
sam build
sam deploy --guided --capabilities CAPABILITY_IAM
```

Provide `RailRadarApiKey`, `SageMakerEndpointName` (or `SageMakerApiKey` & `SageMakerInferenceUrl`) as masked CloudFormation parameters when prompted.

---

## License

This project is open-sourced under the **MIT License** — see the [LICENSE](./LICENSE) file for full details.

---

<div align="center">

**Built with ❤️ by Team Sukhad Yatra**

*Smarter Journeys. Safer Connections.*

</div>
