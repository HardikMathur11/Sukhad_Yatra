# Fog Mode API Contract (Local Port 4000 / AWS API Gateway)

| Method & Path | Purpose |
| :--- | :--- |
| `GET /health` | Service health, RailRadar key status, DynamoDB endpoint |
| `GET /stations?q=` | Station lookup & code auto-fill |
| `GET /trains/{trainNumber}` | Live train route & timetable lookup via RailRadar |
| `POST /trips` | Create trip, subscribe email to SNS (if configured), return `trip_id` + `share_token` |
| `GET /trips/{id}/status` | Compute `state` (`SAFE\|RISKY\|MISSED\|UNCERTAIN`), `tight`, `unverified`, `slack_min`, `decision_deadline`, `source` |
| `PATCH /trips/{id}` | Update `transfer_min`, `safe_margin`, `profile`, `muted` |
| `DELETE /trips/{id}` | Delete trip |
| `GET /trips/{id}/planb` | Ranked alternative trains + SageMaker/plain-language summary |
| `GET /trips/{id}/escape` | Road/cab/bus/wait escape options with `Estimated` fares |
| `GET /trips/{id}/predict` | Amazon SageMaker fog delay prediction from `DelayHistory` |
| `POST /pnr` | Live RailRadar PNR lookup with mock fallback (never stores passenger names) |
| `GET /share/{token}` | Strictly read-only pickup view (never returns `email` or `pnr`) |
| `GET /alerts?trip_id=` | List state-change alerts |
| `POST /alerts/{id}/read` | Mark alert as read |
| `POST /admin/simulate` | Switch trip to scripted fog scenario (`ON_TIME`, `STEADY_DELAY`, `RISKY_30`, `MISSED_55`, `DATA_GAP`, `SUDDEN_JUMP`) |
| `POST /admin/demo-trips` | Seed Riya's New Delhi demo trip |
| `POST /admin/poll` | Run `poll_trains` on demand |
