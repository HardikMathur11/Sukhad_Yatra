# Backend Services

Domain and integration services:
- `connectionRiskService`: Evaluates slack, status (`SAFE`, `RISKY`, `MISSED`, `UNCERTAIN`), and protection state.
- `trainDataService`: Adapter interface for mock schedules and future live Indian Railways feeds.
- `notificationService`: Email and alert deduplication/delivery.
- `assistantService`: Server-side `@google/genai` wrapper using `GEMINI_API_KEY`.
