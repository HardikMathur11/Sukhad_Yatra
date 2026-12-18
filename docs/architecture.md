# Fog Mode — Project Architecture

## Repository Layout

```text
fog-mode/
├── src/                  # React + TypeScript + Vite frontend (root-mounted for Vite/AI Studio)
│   ├── components/       # Shared UI & 3D station/coach viewer
│   ├── data/             # Mock train schedules & Indian railway reference data
│   ├── hooks/            # React hooks (useTranslation)
│   ├── i18n/             # 10-language UI translation dictionaries
│   ├── pages/            # Route pages (Home, AddConnection, Protection, Plan B, etc.)
│   ├── store/            # Zustand persisted client store
│   ├── three/            # Three.js station & coach diorama builders
│   ├── types/            # Shared TypeScript interfaces
│   └── utils/            # Connection slack calculation & validation helpers
├── public/               # Static assets
├── backend/              # Express API structure (routes, controllers, services, middleware)
├── database/             # SQL migrations & mock train seed data
├── deployment/           # Docker & Nginx SPA deployment configuration
└── docs/                 # Architecture & developer guides
```
