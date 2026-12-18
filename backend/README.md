# Fog Mode — Backend Service

This directory is structured for the Node.js + Express backend service (using `express`, `dotenv`, `tsx`, and `@google/genai` declared in the root `package.json`).

## Planned Folder Structure

```text
backend/
├── src/
│   ├── routes/         # Express route definitions (/api/trips, /api/trains, /api/shares, /api/alerts, /api/assistant)
│   ├── controllers/    # Request validation & HTTP response handlers
│   ├── services/       # Connection slack evaluation, railway telemetry adapters, email dispatch, Gemini assistant
│   └── middleware/     # Error handling, rate limiting, request logging
└── README.md
```

## Notes
- Frontend currently runs standalone at the repository root (`src/`).
- No cloud-provider-specific SDKs (e.g., AWS) are configured at this stage.
