# Sukhad Yatra

> **Smarter Journeys. Safer Connections.**  
> Connection-protection and journey-intelligence platform for Indian Railways passengers—built with React 19, Vite, Three.js / React Three Fiber, AWS Serverless (Lambda + DynamoDB + API Gateway), RailRadar live feeds, and **Rail Sewak** AI assistance.

---

## Overview

Most railway apps track one train at a time. When an upstream winter-fog delay hits Train 1 at major junctions like **New Delhi (`NDLS`)**, **Kanpur (`CNB`)**, **Itarsi (`ET`)**, or **Jodhpur (`JU`)**, passengers are left guessing whether they can still catch Train 2.

**Sukhad Yatra** monitors both trains together against your personal walking & transfer needs:

- **Clear Connection Math**: Calculates `Extra Time Left = Second Train Departure − (First Train Arrival + Transfer + Winter Fog + Safety + Platform Walk)`.
- **Honest Statuses (`SAFE`, `RISKY`, `MISSED`, `UNCERTAIN`)**: Live timing older than **15 minutes** or missing data automatically switches to **`UNCERTAIN`** with its last known state and data age—never faking live status.
- **3D Express Train Intro & Interactive Views**: Opens with a 3D Three.js Indian Railways express sequence (`StartupSplash`) and includes a 3D Train Twin and interactive 3D Coach & Platform Guide (`/coach-3d`).
- **Rail Sewak AI Assistant**: Circular floating assistant (`POST /ai/rail-sewak`, powered by **Groq** on the backend with Gemini/OpenAI fallbacks) strictly scoped to Sukhad Yatra features, passenger connection risks, Plan B trains, and ticket refund guidance in **English, Hindi, or Hinglish**.
- **Automated Recovery & Family Sharing**: Surfaces ranked **Plan B** trains, multi-modal **Escape Plan** routes (bus/metro/cab), a 3-hour **Refund & TDR Timer**, and a privacy-safe **Family Pickup Link** (`/p/:token`) that never exposes email or PNR.

---

## UI & Component Architecture

Sukhad Yatra follows a synchronized Indian Railways palette (**Forest Green `#176B52`**, **Royal Blue `#1B5698`**, **Crimson Red `#C62828`**, **Warm Amber `#D98218`** on calm `#F7F8F4` / `#FFFFFF` surfaces) with non-technical passenger wording across modular components:

```text
src/
├── components/
│   ├── home/
│   │   ├── HeroSection.tsx               # Hero banner with connecting-trains illustration
│   │   └── SmartToolsGrid.tsx            # 6-card quick-access grid for primary passenger tools
│   ├── protection/
│   │   ├── ConnectionSummaryMetrics.tsx  # 4 KPI cards (Buffer Left, Arrivals, Switch Time)
│   │   ├── ConnectionTimeline.tsx        # 3-step visual timeline (Train 1 -> Transfer -> Train 2)
│   │   └── DelayTestControls.tsx         # Walking pace presets, delay sliders & test scenarios
│   ├── Layout/
│   │   └── AppShell.tsx                  # Responsive desktop navbar, mobile bottom tabs & footer
│   ├── ui/                               # Reusable Badge, Button, Card, Dropdown, Input, Modal, Skeleton, Tooltip
│   ├── JourneyCard.tsx                   # Spacious My Journeys card with overflow menu
│   ├── RailSewakWidget.tsx               # Circular floating Rail Sewak launcher & chat dialog
│   ├── StartupSplash.tsx                 # 3D Three.js express train startup intro (prefers-reduced-motion safe)
│   ├── TrainCoach3DViewer.tsx            # Interactive 3D coach position & footbridge walk map
│   ├── TrainTwin3D.tsx / Canvas.tsx      # 3D/2D status visualization
│   ├── RiskStatus.tsx / StatusBadge.tsx  # Semantic SAFE / RISKY / MISSED / UNCERTAIN indicators
│   └── PlanBCard.tsx / SmartAlertToast.tsx / AdminFogSimulator.tsx
├── pages/                                # 19 route screens (Home, My Journeys, Connection Check, Plan B, Features, About, etc.)
├── services/                             # fogApiClient.ts, railSewakService.ts, alertService.ts, pickupApiService.ts
├── store/                                # Zustand state store (useFogModeStore.ts)
├── i18n/                                 # Bilingual EN/HI + 10 Indian languages
└── utils/                                # Authoritative connectionEngine.ts math
```

---

## System & Serverless Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React 19 + Vite + Three.js)"]
        UI["Vite SPA (:3000) + Rail Sewak Widget"]
    end

    subgraph API["API Gateway HTTP API / Local Express (:4000)"]
        GW["HTTP Endpoints (/trips, /trains, /planb, /escape, /pnr, /share, /alerts, /ai/rail-sewak)"]
    end

    subgraph Lambdas["AWS Lambda Handlers (backend/src/lambdas/)"]
        L1["createTrip & tripManagement"]
        L2["getStatus & getTrainInfo"]
        L3["planB & escapePlan"]
        L4["pnrLookup & shareView"]
        L5["predictDelay & pollTrains"]
        L6["railSewak (Groq / Gemini AI)"]
    end

    subgraph Data["Storage & External APIs"]
        DDB[("Amazon DynamoDB (6 Tables)")]
        RR["RailRadar Live API"]
        ORS["OpenRouteService (Road Distance)"]
        AI["Groq AI / Gemini API (Backend Only)"]
    end

    UI <--> GW
    GW --> L1 & L2 & L3 & L4 & L5 & L6
    L1 & L2 & L3 & L5 <--> DDB
    L2 & L3 & L4 --> RR
    L3 --> ORS
    L6 --> AI
```

---

## Connection Risk States

| State | Rule | Visual & Passenger Guidance |
| :--- | :--- | :--- |
| **SAFE** (`#16865D`) | `Extra Buffer >= 20 mins` (or winter buffer preset) | Comfortable margin to walk and board Second Train |
| **RISKY** (`#D98218`) | `0 <= Extra Buffer < 20 mins` | Tight margin—shows latest arrival cutoff & prepares Plan B |
| **MISSED** (`#C62828`) | `Extra Buffer < 0` or train cancelled | Surfaces ranked Plan B trains, road Escape Plan & Refund Timer |
| **UNCERTAIN** (`#1B5698`) | Timing missing, offline, or older than `15 mins` | Shows last known state and data age without guessing |

---

## Microservices & API Endpoints

| Method & Path | Handler | Purpose |
| :--- | :--- | :--- |
| `GET /health` | `server.ts` | Health, RailRadar, `aiConfigured`, and DynamoDB status |
| `GET /stations?q=` | `tripManagement.ts` | Station code & name autocomplete |
| `GET /trains/:trainNumber` | `getTrainInfo.ts` | Live train timetable & platforms from RailRadar |
| `POST /trips` | `createTrip.ts` | Create trip, generate `share_token`, subscribe alerts |
| `GET /trips/:id/status` | `getStatus.ts` | Compute live state, slack, decision deadline & freshness |
| `PATCH /trips/:id` | `tripManagement.ts` | Update transfer time, safety margin, profile, mute state |
| `DELETE /trips/:id` | `tripManagement.ts` | Delete trip |
| `GET /trips/:id/planb` | `planB.ts` | Ranked onward trains from RailRadar + explanation |
| `GET /trips/:id/escape` | `escapePlan.ts` | Bus, metro & cab options with estimated fares |
| `GET /trips/:id/predict` | `predictDelay.ts` | Fog corridor delay estimation |
| `POST /pnr` | `pnrLookup.ts` | PNR lookup and linked vs separate ticket classification |
| `GET /share/:token` | `shareView.ts` | Read-only family pickup view (no email or PNR exposed) |
| `GET /alerts` & `POST /alerts/:id/read` | `tripManagement.ts` | List and mark smart alerts as read |
| `POST /ai/rail-sewak` | `railSewak.ts` | Context-aware Sukhad Yatra passenger assistant (Groq / Gemini) |
| `POST /admin/simulate` & `POST /admin/poll` | `simulate.ts` / `pollTrains.ts` | Scripted scenario simulation & manual poller trigger |

---

## Quick Start (Local Development)

### 1. Prerequisites
- **Node.js 20+**
- **Docker** (optional, for local DynamoDB; backend uses an automatic in-memory fallback if `:8000` is not running)

### 2. Install Dependencies
```powershell
npm install --legacy-peer-deps
```

### 3. Configure `.env` (Never Commit `.env`)
Copy `.env.example` or create `.env` in the repository root:

```env
PORT=4000
VITE_API_BASE_URL=http://localhost:4000

DATA_ADAPTER_MODE=HYBRID
RAILRADAR_API_KEY=your_railradar_api_key
RAILRADAR_BASE_URL=https://api.railradar.in/v1

# Backend-only AI credentials (never use VITE_ prefix)
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
```

### 4. Start Local Servers
```powershell
# Terminal 1 (optional): Local DynamoDB on port 8000
docker compose up -d

# Terminal 2: Local Backend API Gateway (:4000)
npm run dev:api

# Terminal 3: React + Vite Frontend (:3000)
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## Verification & Build Commands

```powershell
# TypeScript type check
npm run lint

# Run all 29 Vitest tests across 4 suites (connection math, smart alerts, pickup/winter, Rail Sewak context)
npm test

# Build frontend production bundle (dist/)
npm run build

# Bundle all 13 AWS Lambda handlers (backend/dist/lambdas/)
npm run build:backend
```

---

## AWS Deployment (SAM CLI + Amplify)

1. Bundle all Lambda functions and build with SAM:
   ```powershell
   npm run build:backend
   sam validate --region ap-south-1
   sam build
   sam deploy --guided --region ap-south-1
   ```
   Pass `GroqApiKey` (and optional `RailRadarApiKey`, `GeminiApiKey`) during `sam deploy`.
2. Deploy the frontend on **AWS Amplify** pointing `VITE_API_BASE_URL` to the deployed `ApiUrl`.

---

## Security & Privacy
- **No passenger names or phone numbers** are stored anywhere.
- **Read-only Pickup Links (`/p/:token`, `/share/:token`)** strictly omit `email` and `pnr`.
- **Server-side AI keys only**: `GROQ_API_KEY` / `GEMINI_API_KEY` live exclusively in backend environment variables (`.env` is gitignored via `.gitignore`).
