# Fog Mode — Deployment Configuration

Local/containerized deployment templates (provider-agnostic; no cloud/AWS integration configured yet).

## Structure

```text
deployment/
├── docker/
│   ├── Dockerfile.frontend   # Multi-stage build serving Vite dist/ with Nginx
│   └── docker-compose.yml    # Local multi-service template (frontend + db placeholder)
├── nginx/
│   └── default.conf          # SPA fallback routing for React Router
└── README.md
```
