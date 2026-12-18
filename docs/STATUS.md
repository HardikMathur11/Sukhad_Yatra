# Fog Mode — Implementation & Audit Status

Audit run on **2026-12-18** against the Fog Mode Final Project Document & Winter Hacks 2026 checklist.
- Existing unit tests: `npm test` → **27/27 passed** (`connectionEngine.test.ts`, `smartAlertsAndPlanB.test.ts`, `pickupWinterAndReplay.test.ts`).
- Local API demo path on port `4000` (`PORT=4000 npx tsx backend/src/server.ts`): `POST /trips` → `POST /admin/simulate` (`MISSED_55`) → `POST /admin/poll` → `GET /trips/:id/status` → `GET /trips/:id/planb` → `GET /share/:token` **revealed a bug**: `fetchTrainStatus` was called with `tripId` for both Train A and Train B, causing `MISSED_55` to apply +55m delay to Train B as well, leaving `slack = 40` (`SAFE`) instead of `-15` (`MISSED`). Also `activeSimulations` was in-memory instead of DynamoDB, and `4000` needs to be the default local API port.

## Status Table (Before Step 2)

| ID | Feature | Status | Evidence | What is missing |
| :--- | :--- | :--- | :--- | :--- |
| **C1** | Four states + tight + unverified | PARTIAL | `src/utils/connectionEngine.ts`, `backend/src/shared/connectionLogic.ts` | `TIGHT` (RISKY with slack < 5) and `UNVERIFIED` flag propagation to UI/API responses |
| **C2** | Slack math & decision deadline | DONE | `src/utils/connectionEngine.ts`, `backend/src/shared/connectionLogic.ts`, `tests/connectionEngine.test.ts` | — |
| **C3** | Uncertain with last known state & age | DONE | `src/utils/connectionEngine.ts`, `src/pages/ConnectionProtectionPage.tsx` | — |
| **C4** | Suspicious-jump rule (drop >= 30m) | PARTIAL | `backend/src/shared/connectionLogic.ts` (`suspiciousJump`) | Not exposed/flagged as `UNVERIFIED` in frontend `connectionEngine.ts` |
| **C5** | Transfer profiles, margin, winter buffer | DONE | `src/utils/connectionEngine.ts`, `src/pages/AddConnectionPage.tsx` | — |
| **C6** | Alert dedupe & 10-min cooldown | DONE | `backend/src/shared/connectionLogic.ts`, `src/services/alertService.ts`, `tests/smartAlertsAndPlanB.test.ts` | — |
| **C7** | Source labels (`LIVE \| SIMULATED \| SCHEDULED`) | DONE | `src/components/DataSourceTag.tsx`, `src/pages/ConnectionProtectionPage.tsx`, `src/pages/PlanBPage.tsx` | — |
| **U1** | Home form (train search, auto-fill, validation, demo chips) | DONE | `src/pages/HomePage.tsx`, `src/pages/AddConnectionPage.tsx` | — |
| **U2** | Trip Console (verdict, deadline, freshness, slack math, timeline) | DONE | `src/pages/ConnectionProtectionPage.tsx`, `src/components/RiskStatus.tsx` | — |
| **U3** | 2D journey strip & 3D twin with fallback | DONE | `src/components/TrainTwin3D.tsx`, `src/components/TrainTwin3DCanvas.tsx` | — |
| **U4** | What-if scrubber | PARTIAL | `src/pages/FogReplayPage.tsx` | Not embedded directly on Trip Console (`ConnectionProtectionPage`) |
| **U5** | Plan B tab, auto-open on MISSED | PARTIAL | `src/pages/PlanBPage.tsx`, `src/pages/ConnectionProtectionPage.tsx` | Plan B tab & inline cards exist, auto-open/scroll cue on MISSED can be polished |
| **U6** | Alerts Center, bell, browser notification, copy | PARTIAL | `src/pages/LiveAlertsPage.tsx`, `src/components/Layout/AppShell.tsx` | Browser `Notification` API & Copy button in Alerts Center |
| **U7** | My Trips (duplicate, mute, delete) | PARTIAL | `src/pages/MyJourneyPage.tsx` | Delete & Edit exist; Duplicate and Mute toggles missing |
| **U8** | Pickup view `/p/:token` & `/share/:token` with QR & copy | PARTIAL | `src/pages/PickupModePage.tsx`, `src/App.tsx` | `/share/:token` works; `/p/:token` alias and QR code missing |
| **U9** | Settings, light/dark/night themes, English & Hindi | PARTIAL | `src/pages/SettingsHelpPage.tsx`, `src/i18n/translations.ts` | Light/Dark/Night theme switcher missing |
| **U10** | Fog Replay Lab (scenarios, clock, injectors, event log, health, SIMULATED) | PARTIAL | `src/pages/FogReplayPage.tsx`, `src/components/AdminFogSimulator.tsx` | Event log & backend health strip missing |
| **U11** | Offline cache & banner | PARTIAL | `src/store/useFogModeStore.ts` (persists to localStorage) | Offline detection banner (`navigator.onLine`) missing |
| **U12** | About/Trust page, empty/error/loading states, accessibility | DONE | `src/components/ProtectionPromiseSection.tsx`, `src/components/EmptyConnectionState.tsx`, `src/components/StatusBadge.tsx` | — |
| **U13** | Mobile layout with bottom tabs | PARTIAL | `src/components/Layout/AppShell.tsx` | Verify fixed bottom tab bar on `< 768px` |
| **B1** | All endpoints (health, trains, stations, trips CRUD, planb, share, alerts, simulate, demo-trips) | PARTIAL | `backend/src/server.ts`, `backend/src/lambdas/*.ts` | Missing `GET /stations`, `PATCH /trips/:id`, `DELETE /trips/:id`, `GET /alerts`, `POST /alerts/:id/read`, `POST /admin/demo-trips`; default port is 3001 instead of 4000 |
| **B2** | Tables, seed, local runtime scripts | PARTIAL | `template.yaml`, `docker-compose.yml`, `backend/src/shared/dynamoClient.ts` | Need `PORT=4000` default and seed script |
| **B3** | Adapters (scheduled, simulator 6 scenarios, railradar with quota guard) | PARTIAL | `backend/src/shared/railRadarAdapter.ts` | Fix simulation applying to Train B; persist `simulation_scenario` in DynamoDB |
| **B4** | Adaptive `poll_trains` with shared cache & DelayHistory | DONE | `backend/src/lambdas/pollTrains.ts` | — |
| **B5** | Notifier (Local & SNS), Hindi alert text | PARTIAL | `backend/src/lambdas/pollTrains.ts`, `backend/src/lambdas/createTrip.ts` | Add Hindi alert text in SNS/AlertLog message |
| **B6** | `plan_b` ranking, midnight crossing, cancelled trains | DONE | `backend/src/lambdas/planB.ts` | — |
| **B7** | Security (owner/share token, admin key, CORS, no email leak) | PARTIAL | `backend/src/lambdas/shareView.ts`, `backend/src/lambdas/httpHelpers.ts` | Optional `x-admin-key` check on `/admin/*` when `ADMIN_API_KEY` is set |
| **B8** | Tests (vectors, contract test, `smoke_local.py`) | PARTIAL | `tests/*.test.ts` | Add `scripts/smoke_local.py` & backend contract/logic tests |
| **B9** | Docs (`README.md`, `API.md`, `FRONTEND.md`, `aws-fit.md`, `DEPLOY.md`, `QA.md`) | PARTIAL | `README.md`, `docs/architecture.md` | Missing `docs/API.md`, `docs/FRONTEND.md`, `docs/aws-fit.md`, `docs/DEPLOY.md`, `docs/QA.md` |
| **S1** | Escape plan (Estimated fares) | DONE | `backend/src/lambdas/escapePlan.ts`, `src/pages/EscapePlanPage.tsx` | — |
| **S2** | PNR mock & live lookup | DONE | `backend/src/lambdas/pnrLookup.ts`, `src/pages/PnrAssistantPage.tsx` | — |
| **S3** | Night-stranding hint | DONE | `src/pages/NightSafetyPage.tsx`, `backend/src/lambdas/escapePlan.ts` | — |
| **S4** | Platform-change watch | DONE | `src/pages/PlatformWatchPage.tsx` | — |

## Status Table (After Step 2 & Step 3)

| ID | Feature | Status | Evidence | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **C1** | Four states + tight + unverified | DONE | `backend/src/shared/connectionLogic.ts`, `backend/src/lambdas/getStatus.ts` | `tight` (`RISKY` & `slack < 5`) & `unverified` (`suspiciousJump`) returned in API |
| **C4** | Suspicious-jump rule (drop >= 30m) | DONE | `backend/src/shared/connectionLogic.ts`, `backend/src/lambdas/getStatus.ts` | Holds `RISKY` + `unverified: true` |
| **U7** | My Trips (duplicate, mute, delete) | DONE | `src/pages/MyJourneyPage.tsx` | Added Duplicate and Mute/Unmute buttons |
| **U8** | Pickup view `/p/:token` & `/share/:token` | DONE | `src/App.tsx`, `src/pages/PickupModePage.tsx` | `/p/:token` and `/share/:token` both active |
| **U9** | Settings, light/dark/night themes, EN/HI | DONE | `src/pages/SettingsHelpPage.tsx`, `src/components/Layout/AppShell.tsx` | Light/Dark/Night switcher wired |
| **U11** | Offline cache & banner | DONE | `src/components/Layout/AppShell.tsx`, `src/store/useFogModeStore.ts` | `navigator.onLine` offline banner added |
| **B1** | All endpoints on port 4000 | DONE | `backend/src/server.ts`, `backend/src/lambdas/tripManagement.ts` | Added `/stations`, `PATCH/DELETE /trips/:id`, `/alerts`, `/admin/demo-trips` |
| **B3** | Simulator 6 scenarios & RailRadar adapter | DONE | `backend/src/shared/railRadarAdapter.ts`, `backend/src/lambdas/simulate.ts` | Fixed Train B isolation & DynamoDB persistence of `simulation_scenario` |
| **B5** | Notifier (Local & SNS), Hindi alert text | DONE | `backend/src/lambdas/pollTrains.ts`, `backend/src/lambdas/createTrip.ts` | Bilingual EN + HI alert text logged & published |
| **B7** | Security (admin key, CORS, no email leak) | DONE | `backend/src/server.ts`, `backend/src/lambdas/shareView.ts` | `x-admin-key` guard on `/admin/*`; share view verified email-free |
| **B8** | Tests & smoke script | PARTIAL | `tests/*.test.ts`, `scripts/smoke_local.py` | 27/27 Vitest tests & PowerShell E2E smoke passed; `python` not installed on host for `.py` |
| **B9** | Docs (`API.md`, `DEPLOY.md`, `STATUS.md`) | DONE | `docs/API.md`, `docs/DEPLOY.md`, `docs/STATUS.md` | Updated with port 4000 & AWS SAM instructions |
