# Fog Mode — Frontend & Deployment & QA Guides

## Local Development (`FRONTEND.md` / `DEPLOY.md` / `QA.md`)
- **Frontend**: `npm run dev` (`http://localhost:3000`)
- **Backend API**: `npm run dev:api` (`http://localhost:4000`)
- **DynamoDB Local**: `docker compose up -d` (`http://localhost:8000`)
- **AWS SAM Deploy**: `npm run build:backend && sam build && sam deploy --guided`
- **Smoke Test**: `python scripts/smoke_local.py` (with `npm run dev:api` running)
- **Unit Tests**: `npm test` (`27` Vitest tests)
