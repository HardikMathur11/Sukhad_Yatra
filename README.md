# Sukhad Yatra — Fog Mode

> **Connection-Protection Assistant for Indian Train Travellers (AWS Winter Hacks 2026)**  
> Monitors two-leg train connections (`Train A → Junction → Train B`), computes live connection slack with honest staleness checks, visualizes risk in a 3D/2D Train Twin, alerts only on state transitions, and surfaces ranked Plan B recovery options.

---

## Why Fog Mode?

During North Indian winter fog, Train A delays frequently break two-train connections at junctions like New Delhi (`NDLS`), Itarsi (`ET`), Kanpur (`CNB`), and Jodhpur (`JU`). Existing railway apps track one train at a time—**Fog Mode** monitors the **connection gap**:

- **Connection-First Math**: Evaluates `slack = (B_dep + B_delay) - (A_arr + A_delay + personal_transfer)`.
- **Honest Uncertainty**: Never guesses safety from stale telemetry—data older than **15 minutes** switches to **`UNCERTAIN`** with last known state and data age.
- **Suspicious Jump Protection**: Sudden `30+ min` delay drops (e.g., `40m → 0m` near fog belts) hold **`RISKY`** with an **`UNVERIFIED`** flag until confirmed.
- **Smart Alerting**: Emits bilingual (English + Hindi) alerts only on state change with a **10-minute cooldown**.

---

## Our Solution — How Fog Mode Works

Instead of making travellers guess from raw delay numbers at 2 AM, **Fog Mode** turns two train legs into a single, live **Connection Protection Console**:

1. **Enter Both Legs Once (`/add-connection` or PNR)**: Enter Train A, Train B (or fetch live details via RailRadar / PNR), the connecting junction, travel date, and your **Personal Transfer Profile** (`Fast 10m`, `Normal 15m`, `Luggage 20m`, `Elderly/Wheelchair 25m`), plus optional **Winter Buffer** (`30m` in Dec–Jan).
2. **Continuous Adaptive Monitoring (`pollTrains` + EventBridge)**: A background poller checks live train status via RailRadar (cached for 3 minutes in DynamoDB to protect free-tier quota) and evaluates connection slack against your personal transfer time.
3. **Instant Visual Verdict (3D & 2D Train Twin)**: A React Three Fiber 3D scene (with automatic 2D fallback for budget phones) turns Green (`SAFE`), Amber (`RISKY`), Red (`MISSED`), or Grey (`UNCERTAIN`)—so anyone can read the risk in one second.
4. **Right-Time Bilingual Alerts & Decision Deadline**: Sends an English + Hindi alert (via SNS Email / in-app) only when the state changes, stating the exact **Decision Deadline** (*"Your connection still works if Train A reaches New Delhi by 08:10"*).
5. **Automated Recovery (`Plan B`, `Escape Plan`, `Refund Assistant`)**: When a connection turns `MISSED`, Fog Mode automatically ranks the next catchable non-cancelled trains from RailRadar, shows cab/bus/waiting-room escape options with estimated fares, and starts the 3-hour IRCTC TDR refund countdown for linked tickets.
6. **Privacy-Safe Family Pickup Link (`/p/:token`)**: Generates a read-only share link for family waiting at the destination showing live arrival ETA and platform—without ever exposing your email or PNR.

---

## AWS Serverless Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React 19 + Vite + 3D Train Twin)"]
        UI["AWS Amplify / Vite SPA (:3000)"]
    end

    subgraph API["API Gateway HTTP API / Local Gateway (:4000)"]
        GW["HTTP Endpoints (/trips, /trains, /planb, /escape, /pnr, /share, /alerts, /admin)"]
    end

    subgraph Lambdas["AWS Lambda Microservices (backend/src/lambdas/)"]
        L1["createTrip & tripManagement"]
        L2["getStatus & getTrainInfo"]
        L3["planB & escapePlan"]
        L4["pnrLookup & shareView"]
        L5["predictDelay (SageMaker)"]
        L6["pollTrains (Adaptive Poller)"]
    end

    subgraph Data["Storage & External APIs"]
        DDB[("Amazon DynamoDB\n(6 Tables)")]
        RR["RailRadar Live API\n(/live, /trains/between, /pnr)"]
        ORS["OpenRouteService\n(Road Distance)"]
    end

    subgraph Async["Background Monitoring & AI"]
        EB["EventBridge Scheduler\n(rate: 5 minutes)"]
        SNS["Amazon SNS\n(Email Alerts)"]
        SM["Amazon SageMaker\n(Fog Delay Prediction & Plan B Summary)"]
    end

    UI <--> GW
    GW --> L1 & L2 & L3 & L4 & L5
    EB --> L6
    L1 & L2 & L3 & L5 & L6 <--> DDB
    L2 & L3 & L4 & L6 --> RR
    L3 --> ORS
    L3 & L5 --> SM
    L1 -- "sns:Subscribe" --> SNS
    L6 -- "sns:Publish" --> SNS
```

---

## Background Polling & Risk Workflow

```mermaid
flowchart TD
    A["EventBridge wakes pollTrains"] --> B{"Trip muted?"}
    B -- Yes --> Z["Skip trip"]
    B -- No --> C["Fetch Train A & B via RailRadar / 3-min DynamoDB Cache"]
    C --> D{"Data age <= 15 min?"}
    D -- No --> E["State = UNCERTAIN\n(Keep last known state + age)"]
    D -- Yes --> F{"Delay dropped >= 30 min?"}
    F -- Yes --> G["Hold RISKY + flag UNVERIFIED"]
    F -- No --> H["Compute slack = B_dep - (A_arr + A_delay + transfer)"]
    H --> I{"slack >= margin (20/30m)?"}
    I -- Yes --> J["SAFE (Green)"]
    I -- "0 <= slack < margin" --> K["RISKY (Amber) / TIGHT if < 5m"]
    I -- "slack < 0" --> L["MISSED (Red) -> Rank Plan B & Escape"]
    J & K & L & E & G --> M{"State changed & 10m cooldown passed?"}
    M -- Yes --> N["Publish EN/HI Alert to SNS + AlertLog\nRecord DelayHistory"]
    M -- No --> O["Save reading & wait for next poll"]
```

---

## Core Risk States

| State | Rule | 3D Train Twin & UI Behaviour |
| :--- | :--- | :--- |
| **SAFE** | `slack >= safe_margin` (`20m`, or `30m` in Dec–Jan) | Green train, smooth glide, clear sky |
| **RISKY** | `0 <= slack < safe_margin` (`TIGHT` if `slack < 5m`) | Amber train, light fog, decision deadline ring |
| **MISSED** | `slack < 0` or Train B cancelled | Red train halted, auto-surfaces Plan B & Escape Plan |
| **UNCERTAIN** | Data older than `15 min` or missing | Grey frozen train, shows data age & last known state |
| **UNVERIFIED** | Delay drops `>= 30 min` in one reading | Holds `RISKY` until a second reading confirms |

### Worked Example: Agra → Chandigarh via New Delhi (`NDLS`)
- **Schedule**: Train A (`12002` Bhopal Shatabdi) due at `NDLS` at **07:30**; Train B (`12011` Kalka Shatabdi) departs at **08:25**.
- **Profile**: Riya needs **15 min** to change platforms (`Normal`) and has a **20 min** safe margin. **Decision Deadline** = `08:25 - 15m` = **`08:10`**.
  - **On time (`0m` delay)**: `slack = 08:25 - (07:30 + 15m) = +40 min` → **`SAFE`**
  - **30 min late**: `slack = 08:25 - (08:00 + 15m) = +10 min` → **`RISKY`** (triggers 1 bilingual alert with `08:10` deadline)
  - **55 min late**: `slack = 08:25 - (08:25 + 15m) = -15 min` → **`MISSED`** (Plan B + Escape Plan + 3-hour TDR reminder)
  - **No update for 25 min**: **`UNCERTAIN`** (shows last known state + `25m ago` age)
  - *Same 30m delay with `Fast (10m)` = `+15m` (`RISKY`), or `Elderly (25m)` = `0m` (`TIGHT`)*

---

## DynamoDB Data Model (6 Tables)

| Table | Partition Key (PK) | Sort Key (SK) | Purpose & TTL |
| :--- | :--- | :--- | :--- |
| `FogMode-Trips` | `trip_id` | — | Active connections, transfer profile, `share_token`, `last_alerted_state`, `simulation_scenario` |
| `FogMode-TrainStatus` | `train_date` (`train#YYYY-MM-DD`) | — | Shared 3-minute live status cache across all users (TTL enabled) |
| `FogMode-Timetable` | `station_dest` (`FROM#TO`) | — | Cached RailRadar trains-between-stations schedules (24h freshness) |
| `FogMode-AlertLog` | `trip_id` | `timestamp` | Deduplicated EN/HI alerts, delivery channel, read status (7-day TTL) |
| `FogMode-DelayHistory` | `train_no` | `date_stn` (`YYYY-MM-DD#STN`) | Historical fog delay snapshots feeding SageMaker delay prediction |
| `FogMode-FareRules` | `city_mode` (`STN#CAB`) | — | Base + per-km + night multiplier rules for Escape Plan estimates |

---

## Complete Feature & Route Matrix

| Tier | Route | Feature |
| :--- | :--- | :--- |
| **Core (Tier 1)** | `/add-connection` | Connection-first form with RailRadar auto-fill, station matching & validation |
| **Core (Tier 1)** | `/protection` | Live Connection Console: 3D/2D Train Twin, slack math, deadline, freshness |
| **Core (Tier 1)** | `/plan-b` | Ranked next catchable non-cancelled trains from RailRadar + AI summary |
| **Core (Tier 1)** | `/alerts` | Smart Alerts Center with state-change deduplication & 10-min cooldown |
| **Differentiator (Tier 2)** | `/p/:token`, `/share/:token` | Privacy-safe read-only Family Pickup link (never exposes email/PNR) |
| **Differentiator (Tier 2)** | `/fog-replay` | Fog Replay Lab with 6 scripted scenarios (`SIMULATED` badge) |
| **Differentiator (Tier 2)** | `/winter-buffer`, `/platform-watch` | Dec–Jan `30m` winter buffer & junction overbridge walk-time watch |
| **Differentiator (Tier 2)** | `/my-journey`, `/settings` | Trip management (Duplicate, Mute, Delete), Light/Dark/Night themes, 10 languages |
| **Stretch (Tier 3)** | `/escape-plan`, `/night-safety` | Multi-modal cab/bus/waiting-room recovery with `Estimated` fares & `139`/`112` help |
| **Stretch (Tier 3)** | `/pnr`, `/refund` | Live RailRadar PNR lookup (linked vs separate) & 3-hour IRCTC TDR countdown |
| **Stretch (Tier 3)** | `/delay-history`, `/coach-3d` | Amazon SageMaker fog delay prediction, corridor charts & 3D coach position |

---

## Microservices & API Endpoints

| Method & Path | Lambda Handler | Purpose |
| :--- | :--- | :--- |
| `GET /health` | `server.ts` | Health, RailRadar key, DynamoDB status |
| `GET /stations?q=` | `tripManagement.ts` | Station code & name autocomplete |
| `GET /trains/:trainNumber` | `getTrainInfo.ts` | Live train timetable & platforms from RailRadar |
| `POST /trips` | `createTrip.ts` | Create trip, generate `share_token`, subscribe SNS email |
| `GET /trips/:id/status` | `getStatus.ts` | Compute live `state`, `tight`, `unverified`, `slack_min`, `decision_deadline` |
| `PATCH /trips/:id` | `tripManagement.ts` | Update `transfer_min`, `safe_margin`, `profile`, `muted` |
| `DELETE /trips/:id` | `tripManagement.ts` | Delete trip |
| `GET /trips/:id/planb` | `planB.ts` | Ranked direct trains from RailRadar `/trains/between` + AI summary |
| `GET /trips/:id/escape` | `escapePlan.ts` | Cab, bus, and waiting-room options with `Estimated` fares |
| `GET /trips/:id/predict` | `predictDelay.ts` | Amazon SageMaker / `DelayHistory` fog delay prediction |
| `POST /pnr` | `pnrLookup.ts` | Live RailRadar PNR lookup with mock fallback (no names stored) |
| `GET /share/:token` | `shareView.ts` | Read-only family pickup view (never exposes `email` or `pnr`) |
| `GET /alerts` & `POST /alerts/:id/read` | `tripManagement.ts` | List and acknowledge state-change alerts |
| `POST /admin/simulate` | `simulate.ts` | Trigger scripted fog scenarios (`ON_TIME`, `RISKY_30`, `MISSED_55`, `DATA_GAP`, `SUDDEN_JUMP`) |
| `POST /admin/poll` | `pollTrains.ts` | Manually trigger background `pollTrains` cycle |

---

## Quick Start (Local Development — $0 AWS Credits)

### 1. Prerequisites
- **Node.js 20+**
- **Docker** (for local DynamoDB)
- **AWS SAM CLI** (optional, for SAM build/deploy)

### 2. Install & Configure
```powershell
npm install --legacy-peer-deps
```
Create a `.env` file in the project root (never commit `.env`):
```env
RAILRADAR_API_KEY=your_railradar_api_key
RAILRADAR_BASE_URL=https://api.railradar.in/v1
DYNAMODB_ENDPOINT=http://localhost:8000
AWS_REGION=ap-south-1
DATA_ADAPTER_MODE=HYBRID
VITE_API_BASE_URL=http://localhost:4000
```

### 3. Start Services (3 Terminals)
```powershell
# Terminal 1: Local DynamoDB (port 8000)
docker compose up -d

# Terminal 2: Local Lambda API Gateway (port 4000, auto-creates 6 DynamoDB tables)
npm run dev:api

# Terminal 3: React + 3D Frontend (port 3000)
npm run dev
```
Open **http://localhost:3000** in your browser.

---

## Testing & Verification

```powershell
# Run all 27 Vitest unit tests (connection math, smart alerts, Plan B, winter buffer, pickup)
npm test

# Build frontend production bundle
npm run build

# Bundle all 12 AWS Lambda handlers into backend/dist/lambdas/
npm run build:backend

# End-to-end API smoke test (requires backend running on :4000)
python scripts/smoke_local.py
```

---

## Deploying to AWS (SAM CLI + Amplify)

- **Deployed Stack**: `aws-fogmode` (`ap-south-1`) — HTTP API Gateway, **10 Lambda functions** (including `GetTrainInfoFunction` on `GET /trains/{trainNumber}` with multi-key RailRadar fallback via `RAILRADAR_API_KEYS`), 6 DynamoDB tables, EventBridge Scheduler (`rate(5 minutes)`), and Amazon SNS.
- **Frontend**: Hosted on AWS Amplify (`sukhad-yatra.amplify.app`) with `VITE_API_BASE_URL` pointing to the live API Gateway URL.

```powershell
# 1. Bundle Lambdas and build SAM stack
npm run build:backend
sam validate --region ap-south-1
sam build

# 2. Deploy API Gateway, 9 Lambdas, 6 DynamoDB Tables, EventBridge, and SNS
sam deploy --guided --region ap-south-1
```
- Copy the **`ApiUrl`** from the `sam deploy` outputs.
- In **AWS Amplify**, connect this GitHub repo, set `VITE_API_BASE_URL=<ApiUrl>`, and deploy `dist/`.

---

## Project Structure

```text
Sukhad_Yatra/
├── backend/src/
│   ├── lambdas/          # Microservice Lambda handlers (createTrip, getStatus, planB, escapePlan, predictDelay, pollTrains, etc.)
│   ├── shared/           # dynamoClient (with auto-table setup), connectionLogic, railRadarAdapter
│   └── server.ts         # Local Express API Gateway (:4000) + local EventBridge poller
├── src/
│   ├── components/       # RiskStatus, TrainTwin3D, TrainTwin3DCanvas, PlanBCard, SmartAlertToast, AppShell
│   ├── pages/            # AddConnection, ConnectionProtection, PlanB, EscapePlan, PickupMode, FogReplay, etc.
│   ├── services/         # fogApiClient, alertService, pickupApiService
│   ├── store/            # Zustand store (useFogModeStore)
│   ├── i18n/             # Bilingual EN/HI + 10 Indian languages
│   └── utils/            # connectionEngine.ts
├── tests/                # 27 Vitest unit tests
├── scripts/              # smoke_local.py E2E verification
├── docs/                 # STATUS.md, API.md, DEPLOY.md, architecture.md
├── template.yaml         # AWS SAM infrastructure template
└── docker-compose.yml    # Local DynamoDB container
```

---

## Security & Privacy
- **No passenger names or phone numbers** are stored anywhere.
- **Read-only Pickup Share (`/p/:token` & `/share/:token`)** strictly strips `email` and `pnr`.
- **No secrets in Git**: `.env`, `.aws-sam/`, and `backend/dist/` are excluded via `.gitignore`.
- **Admin protection**: `/admin/*` endpoints support `x-admin-key` when `ADMIN_API_KEY` is configured.

---

## Target Audience & Competitive Edge

### Who Uses Fog Mode?
- **Students & Hostelers**: Early warning, affordable Plan B trains, and email alerts on winter corridors.
- **Families with Elders / Luggage**: Longer personal transfer buffers (`20m`–`25m`), fewer false alarms, and a read-only Pickup link.
- **Solo Night Travellers**: `22:00–05:00` night-stranding advice, waiting-room hints, and `139`/`112` emergency access.
- **Exam & Interview Candidates**: Clear **Decision Deadline** so they can switch to Plan B or road escape before it is too late.

### How Fog Mode Differs from Existing Apps
| App | What It Does | Gap Fog Mode Fills |
| :--- | :--- | :--- |
| **NTES / ixigo / Where is My Train** | Tracks one train's running status & platform | Monitors the **connection gap** + personal transfer time between two trains |
| **IRCTC Connecting Journey** | Refunds onward fare on linked PNRs | Live pre-miss alerts, decision deadline, Plan B ranking & TDR timer |
| **DB Navigator / Bahnvorhersage** | Transfer risk in Germany | Built for **Indian Railways**, winter fog delays, and EN/HI + regional UI |

---

## Demo Flow (Under 3 Minutes)
1. **Create Trip (`/add-connection`)**: Enter Train A (`12002` or `22491`) + Train B, click **Fetch Details** to autofill from RailRadar, select **Normal (15m)**, and save → shows **`SAFE`**.
2. **Fog Replay (`/fog-replay`)**: Trigger **`RISKY_30`** → 3D Train Twin turns **Amber** with light fog, slack drops to `10m`, and a bilingual alert fires with the **Decision Deadline**.
3. **Data Gap (`DATA_GAP`)**: Simulates a `25m` telemetry silence → switches honestly to **`UNCERTAIN`** with last known state and data age.
4. **Missed & Recovery (`MISSED_55`)**: Train halts in **Red** → **Plan B** ranks next catchable trains from RailRadar, **Escape Plan** shows estimated cab/bus fares, and **Pickup Link (`/p/:token`)** shows live ETA without exposing email.
