<div align="center">

# Sukhad Yatra

### **Smarter Journeys. Safer Connections.**

**Real-Time Connection-Protection & Journey-Intelligence Platform for Indian Railways**

[![License: MIT](https://img.shields.io/badge/License-MIT-176B52?style=flat-square)](./LICENSE)
[![React 19](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%208-176B52?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-1B5698?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/3D%20Engine-Three.js%20%2B%20R3F-14231D?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![AWS Serverless](https://img.shields.io/badge/Backend-AWS%20SAM%20%2B%20DynamoDB-D98218?style=flat-square&logo=amazonaws&logoColor=white)](https://aws.amazon.com/serverless/sam/)
[![Groq AI](https://img.shields.io/badge/AI-Groq%20%2B%20RailRadar-C62828?style=flat-square)](https://groq.com/)
[![Tests](https://img.shields.io/badge/Tests-29%2F29%20Passing%20(Vitest)-16865D?style=flat-square)](./tests)

[The Problem](#the-problem) · [Key Features](#key-features) · [How Risk Works](#connection-risk-engine--worked-example) · [Architecture](#system--aws-serverless-architecture) · [API Reference](#api-endpoints) · [Quick Start](#quick-start-local-development) · [Deployment](#aws-deployment-sam--amplify) · [License](#license)

</div>

---

## The Problem

When Indian Railways passengers book connecting trains across major junctions like **New Delhi (`NDLS`)**, **Kanpur Central (`CNB`)**, **Itarsi (`ET`)**, or **Jodhpur (`JU`)**, every existing railway app only tracks **one train at a time**.

During winter fog or upstream delays:
- Passengers only discover they missed their second train **after** Train 1 reaches the junction—when backup trains are full and IRCTC TDR refund deadlines are missed.
- Apps rarely account for **personal walking speed**, **luggage/elderly needs**, **footbridge crossing time**, or **data staleness**.
- Stale delay readings get treated as live truth, creating false confidence.

**Sukhad Yatra** treats both legs (`First Train → Change Station → Second Train`) as **one connected journey**—giving travellers clear answers in plain English, Hindi, and regional Indian languages.

---

## Key Features

### 1. Three-Way Smart Journey Planner (`/add-connection`)
- **PNR Auto-Fill + Inline Manual Form (PNR Optional)**: Enter 1 or 2 ten-digit PNRs and train numbers, stations, schedules, and platforms automatically populate directly into the editable form below—or skip PNR completely and enter manually.
- **Smart Route Search (`POST /ai/find-trips`)**: Don't know train numbers? Enter your starting city and destination to receive **both** the **Cheapest Option** and **Fastest Option** via Groq AI + RailRadar timetable hints, then load either route into the form in one click.
- **Flexible Interchange Support**: Supports both same-station transfers and different-station city transfers (with automatic extra-buffer reminders) plus one-click **Find Trains (`/trains`)** handoff.

### 2. Real-Time Connection Engine & 3D Visualizations (`/protection`, `/coach-3d`)
- **Cinematographic 3D Express Intro (`StartupSplash`)**: Opens with a 3D Three.js Indian Railways express train (`WAP-7` + Crimson Red LHB, Royal Blue Express, Forest Green coaches) gliding across a sunrise station forecourt (respects `prefers-reduced-motion`).
- **4 Honest Connection States**: `SAFE` (20+ mins extra buffer), `RISKY` (0–19 mins left), `MISSED` (short on time or cancelled), and `UNCERTAIN` (live data missing or older than **15 minutes**—never faking live status).
- **3D Train Twin & 3D Coach/Platform Guide**: Visualizes live risk state in 3D/2D and estimates exact coach-to-coach walking distance across platforms and Foot Overbridges (FOBs).

### 3. Contextual Recovery Inside My Journeys (`/my-journey`, `/plan-b`, `/escape-plan`)
- Clean, decluttered trip cards keep trip-specific recovery actions right where they belong:
  - **Plan B (`/plan-b`)**: Ranks the next catchable non-cancelled trains from RailRadar by earliest destination arrival and lowest wait time.
  - **Escape Plan (`/escape-plan`)**: Multi-modal bus, metro, and cab alternatives with estimated INR fares (powered by OpenRouteService road distances).
  - **Refund & TDR Assistant (`/refund`)**: 3-hour station surrender countdown timer and step-by-step IRCTC TDR checklist for linked vs. separate tickets.

### 4. Rail Sewak — Application-Scoped AI Travel Helper (`POST /ai/rail-sewak`)
- Circular floating assistant powered server-side by **Groq** (`openai/gpt-oss-120b`, with Gemini/OpenAI fallbacks).
- Understands the passenger's active journey, slack buffer, freshness state, Plan B alternatives, and Escape routes.
- Strictly scoped to Sukhad Yatra features and Indian Railways passenger queries in **English, Hindi, and Hinglish**—never exposing API keys to the browser or fabricating live train status.

### 5. Find Trains, Family Pickup & Safety Suite
- **Find Trains (`/trains`)**: IRCTC-style direct search (`GET /trains/between/:from/:to`) backed by a **24-hour DynamoDB timetable cache**.
- **Privacy-Safe Family Pickup Link (`/p/:token`, `/share/:token`)**: Read-only arrival & platform tracker shared with family—never exposes passenger email or PNR.
- **Night Safety (`/night-safety`), Winter Extra Time (`/winter-buffer`), Delay History (`/delay-history`) & 10 Indian Languages (`/settings`)**.

---

## Connection Risk Engine & Worked Example

```text
Extra Buffer Left  =  Second Train Expected Departure
                   − (First Train Expected Arrival + Walk Pace + Winter Fog + Safety Margin + Bridge/Platform Walk)
```

| Status | Color | Trigger Rule | Passenger Action |
| :--- | :--- | :--- | :--- |
| **SAFE** | `#16865D` Green | `Extra Buffer >= 20m` (fresh feed) | Proceed normally to connecting platform |
| **RISKY** | `#D98218` Amber | `0m <= Extra Buffer < 20m` | Watch Decision Deadline & preview Plan B |
| **MISSED** | `#C62828` Red | `Extra Buffer < 0m` or train cancelled | Open ranked Plan B trains, Escape Plan & Refund Timer |
| **UNCERTAIN** | `#1B5698` Blue | Missing timing, offline, or `> 15m` old | Never guesses—verify station boards directly |

### Worked Example: Agra Cantt (`AGC`) → Chandigarh (`CDG`) via New Delhi (`NDLS`)
- **Train 1 (`12002` Bhopal Shatabdi)**: Scheduled `NDLS` arrival `07:30`
- **Train 2 (`12011` Kalka Shatabdi)**: Scheduled `NDLS` departure `08:25`
- **Transfer Time**: `15m` (`Normal Walk`) → **Latest Safe Arrival Cutoff**: `08:10`

| Scenario | Train 1 Delay | Buffer Left | Result | What Sukhad Yatra Does |
| :--- | :--- | :--- | :--- | :--- |
| **On Time** | `0m` | `+40m` | **SAFE** | Shows green status and platform walk guide |
| **Moderate Delay** | `+30m` | `+10m` | **RISKY** | Fires EN/HI alert with `08:10` cutoff & readies Plan B |
| **Heavy Fog Delay** | `+55m` | `-15m` | **MISSED** | Ranks next trains in Plan B, road Escape options & starts 3h TDR timer |
| **Feed Silence** | *No update 22m* | `Last known` | **UNCERTAIN** | Flags `22m ago` age honestly instead of displaying stale safety |

---

## System & AWS Serverless Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend SPA (React 19 · Vite 8 · Tailwind v4 · Three.js)"]
        UI["Sukhad Yatra Web App (:3000)"]
        AIW["Rail Sewak Chat & Route Search UI"]
    end

    subgraph API["HTTP API Gateway / Local Express Gateway (:4000)"]
        GW["REST Endpoints (/trips, /trains, /pnr, /planb, /escape, /share, /alerts, /ai/*)"]
    end

    subgraph Lambdas["Backend Handlers (backend/src/lambdas/)"]
        L1["createTrip · tripManagement"]
        L2["getStatus · getTrainInfo · searchTrains"]
        L3["planB · escapePlan · predictDelay"]
        L4["pnrLookup · shareView · pollTrains · simulate"]
        L5["railSewak · tripFinder (Backend AI)"]
    end

    subgraph Storage["Data & External Services"]
        DDB[("Amazon DynamoDB (6 Tables)")]
        RR["RailRadar Live API"]
        ORS["OpenRouteService API"]
        GROQ["Groq API (Server-Side Key Only)"]
    end

    UI <--> GW
    AIW <--> GW
    GW --> L1 & L2 & L3 & L4 & L5
    L1 & L2 & L3 & L4 <--> DDB
    L2 & L3 & L4 & L5 --> RR
    L3 --> ORS
    L5 --> GROQ
```

---

## Project Structure

```text
Sukhad_Yatra/
├── backend/src/
│   ├── lambdas/
│   │   ├── createTrip.ts        # Create protected connection & subscribe alerts
│   │   ├── tripManagement.ts    # Stations autocomplete, patch/delete trip, alert log
│   │   ├── getStatus.ts         # Evaluate live connection status & freshness
│   │   ├── getTrainInfo.ts      # Train timetable & intermediate halts lookup
│   │   ├── searchTrains.ts      # Direct trains-between search + 24h DynamoDB cache
│   │   ├── planB.ts             # Ranked alternative trains after arrival + transfer
│   │   ├── escapePlan.ts        # Bus, metro & cab recovery options + fare rules
│   │   ├── pnrLookup.ts         # Privacy-safe PNR lookup (strips names; honest fallback)
│   │   ├── predictDelay.ts      # Historical corridor fog delay prediction
│   │   ├── shareView.ts         # Sanitized read-only Family Pickup endpoint
│   │   ├── pollTrains.ts        # Background adaptive poller with 3-min cache
│   │   ├── simulate.ts          # Scripted fog delay scenario testing
│   │   ├── railSewak.ts         # Sukhad Yatra-scoped Groq/Gemini passenger assistant
│   │   └── tripFinder.ts        # Location-based Cheapest & Fastest trip finder (Groq)
│   ├── shared/                  # dynamoClient (auto-tables + memory fallback), railRadarAdapter, connectionLogic
│   └── server.ts                # Local Express API gateway (:4000) + polling scheduler
├── src/
│   ├── components/
│   │   ├── home/                # HeroSection.tsx, SmartToolsGrid.tsx
│   │   ├── planner/             # PnrAutofillPanel.tsx, LocationTripFinderPanel.tsx
│   │   ├── protection/          # ConnectionSummaryMetrics.tsx, ConnectionTimeline.tsx, DelayTestControls.tsx
│   │   ├── Layout/AppShell.tsx  # Full-width desktop (1400px) & mobile navigation shell
│   │   ├── ui/                  # Badge, Button, Card, Dropdown, ErrorState, Input, Modal, Skeleton, Tooltip
│   │   ├── StartupSplash.tsx    # 3D Three.js sunrise express train intro
│   │   ├── RailSewakWidget.tsx  # Circular floating Rail Sewak assistant & chat dialog
│   │   ├── JourneyCard.tsx      # My Journeys card with Plan B & Escape Plan shortcuts
│   │   └── TrainCoach3DViewer.tsx / TrainTwin3D.tsx / RiskStatus.tsx / PlanBCard.tsx
│   ├── pages/                   # 20 route screens (Home, FindTrains, AddConnection, MyJourneys, ConnectionCheck, etc.)
│   ├── services/                # fogApiClient.ts, railSewakService.ts, alertService.ts, pickupApiService.ts
│   ├── store/                   # Zustand store (useFogModeStore.ts)
│   ├── i18n/                    # 10 Indian languages (translations.ts)
│   └── utils/                   # Authoritative connectionEngine.ts math
├── tests/                       # 4 Vitest suites (29 unit tests)
├── template.yaml                # AWS SAM serverless stack template
└── docker-compose.yml           # Optional local DynamoDB container (:8000)
```

---

## API Endpoints

| Method & Path | Handler | Purpose |
| :--- | :--- | :--- |
| `GET /health` | `server.ts` | Health status, `railradarConfigured`, `aiConfigured`, DynamoDB mode |
| `GET /stations?q=` | `tripManagement.ts` | Station code & name autocomplete |
| `GET /trains/between/:from/:to` | `searchTrains.ts` | Direct train search with 24h DynamoDB timetable cache |
| `GET /trains/:trainNumber` | `getTrainInfo.ts` | Timetable, platforms, and intermediate station halts |
| `POST /trips` | `createTrip.ts` | Save trip, create `share_token`, register alerts |
| `GET /trips/:id/status` | `getStatus.ts` | Live risk evaluation, slack, deadline & freshness |
| `PATCH /trips/:id` / `DELETE /trips/:id` | `tripManagement.ts` | Update buffers/profile/mute or remove trip |
| `GET /trips/:id/planb` | `planB.ts` | Ranked onward trains after predicted arrival + transfer |
| `GET /trips/:id/escape` | `escapePlan.ts` | Bus, metro & cab recovery options with estimated fares |
| `GET /trips/:id/predict` | `predictDelay.ts` | Corridor winter fog delay estimation |
| `POST /pnr` | `pnrLookup.ts` | PNR lookup & linked vs. separate ticket classification |
| `POST /ai/rail-sewak` | `railSewak.ts` | Sukhad Yatra-scoped passenger AI chat (Groq / Gemini) |
| `POST /ai/find-trips` | `tripFinder.ts` | Location-based Cheapest & Fastest route finder (Groq) |
| `GET /share/:token` | `shareView.ts` | Privacy-safe read-only Family Pickup status |
| `GET /alerts` & `POST /alerts/:id/read` | `tripManagement.ts` | Alert history & read acknowledgement |
| `POST /admin/simulate` & `POST /admin/poll` | `simulate.ts` / `pollTrains.ts` | Scripted scenario playback & manual poller trigger |

---

## How Sukhad Yatra Stands Apart

| Platform | Focus | What Sukhad Yatra Adds |
| :--- | :--- | :--- |
| **NTES / ixigo / Where Is My Train** | Tracks one train at a time | Evaluates the **transfer window between two trains** using walking pace, bridge time & fog buffer |
| **IRCTC Connecting Journey** | Post-miss TDR refund rules | Pre-miss **Decision Deadline**, 3D risk clarity, ranked Plan B trains, road Escape Plan & 3h TDR timer |
| **Generic Chatbots** | Unverified general trivia | **Rail Sewak** stays strictly inside your trip context & Indian Railways travel help without inventing live status |

---

## Quick Start (Local Development)

### 1. Prerequisites
- **Node.js 20+**
- **Docker** *(optional — local backend falls back automatically to in-memory storage if DynamoDB on `:8000` is not running)*

### 2. Install Dependencies
```powershell
npm install --legacy-peer-deps
```

### 3. Configure Environment (`.env`)
Create a `.env` file in the root directory (never commit `.env` to Git):

```env
PORT=4000
VITE_API_BASE_URL=http://localhost:4000

DATA_ADAPTER_MODE=HYBRID
RAILRADAR_API_KEY=your_railradar_api_key
RAILRADAR_BASE_URL=https://api.railradar.in/v1
ORS_API_KEY=your_openrouteservice_key

# Backend-only AI credentials (never use VITE_ prefix)
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
```

### 4. Run Locally
```powershell
# Terminal 1 (optional): Start local DynamoDB (:8000)
docker compose up -d

# Terminal 2: Start local Backend API (:4000)
npm run dev:api

# Terminal 3: Start React + Vite Frontend (:3000)
npm run dev
```
Open **http://localhost:3000** in your browser.

---

## Verification & Build

```powershell
# TypeScript static check
npm run lint

# Run all 29 Vitest unit tests across 4 suites
npm test

# Build optimized frontend bundle (dist/)
npm run build

# Bundle all backend Lambda handlers (backend/dist/lambdas/)
npm run build:backend
```

---

## AWS Deployment (SAM & Amplify)

1. Build Lambda bundles and deploy the serverless API stack:
   ```powershell
   npm run build:backend
   sam validate --region ap-south-1
   sam build
   sam deploy --guided --region ap-south-1
   ```
   Supply `GroqApiKey` (plus `RailRadarApiKey` and optional `GeminiApiKey`) when prompted.
2. Connect the repository to **AWS Amplify**, set `VITE_API_BASE_URL=<ApiUrl>`, and deploy `dist/`.

---

## Security & Privacy
- **Zero Personal PII**: No passenger names or phone numbers are ever stored or returned.
- **Sanitized Pickup Links (`/p/:token`, `/share/:token`)**: Strictly strips `email` and `pnr` from public responses.
- **Server-Side Keys Only**: `GROQ_API_KEY`, `GEMINI_API_KEY`, and `RAILRADAR_API_KEY` stay strictly in backend environment variables (`.env*` ignored by [.gitignore](./.gitignore)).

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.

---

<div align="center">

**Built with ❤️ by Team Sukhad Yatra**

*Smarter Journeys. Safer Connections.*

</div>
