# Backend Routes

Planned REST endpoints:
- `GET /api/health` — Service health check
- `GET /api/trains/mock` — Mock Indian Railways schedule lookup
- `POST /api/trips` / `GET /api/trips` / `PATCH /api/trips/:id` — Trip persistence
- `POST /api/shares` / `GET /api/shares/:token` — Privacy-safe read-only Pickup Mode snapshots (no PII/PNRs)
- `POST /api/alerts/email` — Risk alert notification dispatch
- `POST /api/assistant` — Server-side Gemini guidance grounded in active trip telemetry
