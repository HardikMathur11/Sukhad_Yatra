# Sukhad Yatra — Fog Mode

> **Your Connection. Our Priority.**  
> An intelligent connecting-train protection assistant for Indian railway travellers—especially during winter fog delays.

**Fog Mode** monitors two-leg train connections (`Train A → Connecting Station → Train B`), calculates live connection slack, prevents false confidence with honest data-freshness checks, alerts passengers early when risk changes, visualizes the approaching and waiting trains in a 3D/2D Twin, and surfaces ranked Plan B recovery trains and read-only Family Pickup links.

---

## Key Features

### 1. Connection-First Trip Form (`/add-connection`, `/edit-connection/:id`)
- **Train A & Train B Capture**: Separate train number, train name, source/connecting/destination stations, scheduled arrival/departure, optional expected delay, and platform number.
- **Mock Train Quick-Fill**: Instant auto-fill from curated Indian Railways mock schedules (`MOCK_TRAIN_SCHEDULES`, e.g. `12002 Bhopal Shatabdi → 12952 Mumbai Tejas Rajdhani`).
- **Strict Validation**:
  - Validates all mandatory fields, journey date, and user email format (`isValidEmail`).
  - Enforces that Train A and Train B connect at the **same station** (`stationsMatch`, matching normalized names or station codes like `NDLS`), with a one-click **Match Train A** helper.
- **Personal Transfer Profiles**:
  - `Fast`: **10 minutes**
  - `Normal`: **15 minutes**
  - `Luggage`: **20 minutes**
  - `Elderly/Wheelchair`: **25 minutes**
- **Pre-Submission Journey Summary**: Full review of both legs, connecting station match, transfer allowance, buffers, and live slack preview before saving and navigating to `/protection`.

### 2. Connection Risk Calculation & Honest Uncertainty (`/protection`)
- **Single Authoritative Calculation Engine** (`src/utils/connectionEngine.ts`):
  ```text
  predictedArrivalA   = scheduledArrivalA + delayA
  predictedDepartureB = scheduledDepartureB + delayB
  slack               = predictedDepartureB - (predictedArrivalA + transferTime)
  decisionDeadline    = predictedDepartureB - transferTime
  ```
- **Four Risk States** (rendered via reusable `<RiskStatus />`):
  - `SAFE` (Green): `slack >= 20` minutes
  - `RISKY` (Amber): `0 <= slack < 20` minutes
  - `MISSED` (Red): `slack < 0` minutes or cancelled leg
  - `UNCERTAIN` (Grey): Missing delay values, missing/invalid timestamps, train API failure, or latest reading older than **15 minutes**
- **Midnight-Crossing Support**: Handles overnight connections (`Train A` arriving late night and `Train B` departing after `00:00`, including delays pushing `Train A` past midnight).
- **Data Freshness Indicator** (`<DataFreshnessIndicator />`):
  - Tracks per-train `lastUpdated` ISO timestamps and displays exact data age (`Just now`, `2m ago`, `22m ago`, etc.).
  - Never presents stale (`> 15m`) or unavailable telemetry as live; clearly shows **Last known risk state (not live)** and API error notices when `UNCERTAIN`.
- **Visual Connection Timeline**: Responsive **Train A arrival → Platform transfer → Train B departure** flow for mobile and desktop.

### 3. Fog Mode 3D Train Twin (`<TrainTwin3D />` with React Three Fiber & Drei)
- **Low-Poly 3D Railway Scene** (`src/components/TrainTwin3DCanvas.tsx`): Low-poly electric locomotive + 3 passenger coaches, parallel tracks, island station platform, and status signal mast.
- **State-Driven Behavior** connected to the single `riskState`:
  - `SAFE`: Green train approaching smoothly in clear conditions.
  - `RISKY`: Amber train moving slower (`0.78x`) in light winter fog.
  - `MISSED`: Red train halted before the junction with `HALTED · CHECK PLAN B` prompt.
  - `UNCERTAIN`: Grey train with frozen animation (`frameloop="demand"`) and last update age badge.
- **Performance & Fallbacks** (`src/components/TrainTwin3D.tsx`):
  - Code-split with `React.lazy` + `<Suspense>` loading fallback.
  - Mobile-optimized `dpr` and lighting, `CanvasErrorBoundary`, plus automatic and manual **2D Fallback** for weak devices or browsers without WebGL.

### 4. Smart Alerts & Alert History (`/alerts`, `<SmartAlertToast />`)
- **State-Change Notifications**: Automatically triggers alerts when connection status transitions, including the new state, human-readable reason, decision deadline, latest train update time, and clear next action.
- **Duplicate Suppression**: Never emits repeated alerts for consecutive identical states (`shouldEmitStatusChangeAlert`).
- **Backend-Ready Adapter**: `src/services/alertService.ts` includes `subscribeToBackendAlerts` (`EventSource` SSE hook) ready to plug into a real backend alert stream alongside the local mock tester.

### 5. Plan B Suggestions (`/plan-b`, `<PlanBCard />`)
- **Strict Qualification Rules** (`buildPlanBForJourney` in `src/data/railwayReference.ts`):
  - Departs **after** `predictedArrivalA + requiredTransferTotalMinutes`
  - Operates on the selected `journeyDate` weekday
  - Reaches the exact destination (`stationsMatch`)
  - Excludes all `CANCELLED` trains
- **Earliest-Arrival Ranking**: Ranks qualifying alternatives by earliest destination arrival (`arrivalOffsetMinutes`) and automatically surfaces the #1 **Next Suitable Train** on `/protection` when status is `MISSED`, with a clear empty state when none qualify.

### 6. Bilingual English & Hindi Explanations + 10-Language UI
- Dynamic English and Hindi connection explanations (`formatBilingualExplanation` in `src/i18n/translations.ts`) for every risk state (`SAFE`, `RISKY`, `MISSED`, `UNCERTAIN`).
- Quick `English` / `हिन्दी` toggle on the monitoring dashboard plus a 10-language switcher in the top navigation bar and `/settings` (`English`, `हिन्दी`, `বাংলা`, `मराठी`, `தமிழ்`, `తెలుగు`, `ગુજરાતી`, `ಕನ್ನಡ`, `മലയാളം`, `ਪੰਜਾਬੀ`).

### 7. Family Pickup Mode (`/pickup`, `/share/:token`)
- Generates a unique random share token (`generateShareToken()`) per trip.
- Uses a privacy-sanitized mock API (`src/services/pickupApiService.ts`) that strips `emailAddress`, `pnrA`, and `pnrB` and enforces `readOnly: true`.
- Public `/share/:token` page displays Train A status, estimated arrival, connecting station, `<RiskStatus />`, and latest update time without exposing private traveller data or allowing edits.

### 8. Winter Buffer & Admin Fog Replay Simulator
- **Winter Buffer** (`/winter-buffer`): Default **20-minute** winter safety margin with an optional **30-minute** margin highlighted for **December & January** peak fog travel (`isPeakWinterMonth`), plus an on/off toggle wired directly into `evaluateConnection`.
- **Admin-Only Fog Replay Simulator** (`<AdminFogSimulator />` on `/protection` + `/fog-replay`): Locked behind **Unlock Admin Controls** (`Admin Only`), plays 5 demo scenarios (`Train running on time`, `Delay gradually increasing`, `Train recovering from delay`, `Sudden delay jump`, `No update for 25 minutes`) that automatically update the dashboard across all 4 risk states with explicit **`SIMULATED`** labels.

### 9. Additional Passenger Tools
- **My Journey** (`/my-journey`): Manage saved trips, switch active journey, edit, or delete.
- **3D Coach & Platform Map** (`/coach-3d`, `/platform-watch`): Interactive Three.js 10-coach rake (`SLR`–`H1`) and Foot Over Bridge walking distance estimator.
- **Escape Plan** (`/escape-plan`): Multi-modal rail, bus, metro, cab, auto, and waiting-hall recovery options.
- **PNR Assistant** (`/pnr`) & **Refund Assistant** (`/refund`): 10-digit PNR format check, linked vs separate ticket rules, 3-hour TDR countdown timer, and TDR filing checklist.
- **Night Safety** (`/night-safety`) & **Delay History** (`/delay-history`): Late-night arrival (`22:00–05:00`) guidance with `139` / `112` helplines and Recharts winter fog corridor charts.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7
- **State Management**: Zustand v5 (`persist` middleware to `localStorage`)
- **3D Visualization**: `@react-three/fiber`, `@react-three/drei`, `three`
- **Charts & Icons**: `recharts`, `lucide-react`
- **Testing**: `vitest`

---

## Project Structure

```text
fog-mode/
├── src/
│   ├── components/         # RiskStatus, DataFreshnessIndicator, PlanBCard, SmartAlertToast, TrainTwin3D, AdminFogSimulator, Layout/AppShell, etc.
│   ├── data/               # Mock trains, Plan B timetable, escape options, 5-scenario & 8-scenario simulations
│   ├── hooks/              # useTranslation
│   ├── i18n/               # Translations & bilingual English/Hindi state explanations
│   ├── pages/              # Route pages (Home, AddConnection, ConnectionProtection, PlanB, LiveAlerts, PickupMode, etc.)
│   ├── services/           # alertService (SSE-ready), pickupApiService (mock sanitized shares)
│   ├── store/              # Zustand store (useFogModeStore)
│   ├── three/              # Three.js station & coach diorama builders
│   ├── types/              # TypeScript domain interfaces
│   └── utils/              # connectionEngine (risk calculation, freshness, midnight crossing, validation)
├── tests/                  # Vitest unit tests (27 tests across 3 suites)
├── backend/                # Express backend scaffold (routes, controllers, services, middleware)
├── database/               # SQL schema migrations & mock train seeds
├── deployment/             # Provider-agnostic Docker & Nginx SPA templates
├── docs/                   # Architecture documentation
├── public/                 # Static assets
├── .env.example            # Environment variable template (GEMINI_API_KEY, APP_URL)
├── package.json
└── vite.config.ts
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** `20+` (tested on `v22.16.0`) and **npm**

### 1. Install Dependencies
```bash
npm install --legacy-peer-deps
```
*(Note: `--legacy-peer-deps` handles the optional `esbuild` peer range in `vite@8` while preserving the original `package.json` dependency versions. If building with Vite after a fresh `npm install`, ensure `react-is` is present if `recharts` requires it: `npm install react-is@19.3.1 --no-save --legacy-peer-deps`.)*

### 2. Run the Development Server
```bash
npm run dev
```
Open **http://localhost:3000** in your browser.

### 3. Run Tests, Type-Check & Production Build
```bash
npm test          # Runs 27 Vitest unit tests across tests/
npm run lint      # Runs tsc --noEmit
npm run build     # Builds production bundle into dist/
npm run preview   # Previews the production build locally
```

---

## Architecture & Data Honesty Notes

- **Client-First Mock Mode**: Train schedules, running status updates, Plan B timetables, alert streams, and `/share/:token` pickup snapshots currently use deterministic mock data and browser persistence (`localStorage`) so the full workflow works locally without external railway APIs or cloud accounts.
- **Zero Fake Live Claims**: Missing delay values (`null`/`undefined`), missing timestamps, API errors, or readings older than `15` minutes automatically display `UNCERTAIN` and are explicitly marked as **not live**.
- **No Cloud Lock-In**: `backend/`, `database/`, and `deployment/` scaffolds are included for upcoming Express + PostgreSQL + Gemini server-side integration without AWS-specific dependencies.
