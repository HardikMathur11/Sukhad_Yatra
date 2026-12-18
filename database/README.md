# Fog Mode — Database Layer

Local-first relational schema and seed files designed for PostgreSQL / SQLite compatibility without cloud-provider lock-in.

## Structure

```text
database/
├── migrations/
│   └── 001_init_schema.sql   # Core trips, train legs, alerts, and pickup shares tables
├── seeds/
│   └── 001_mock_trains.sql   # Mock Indian railway schedules matching frontend reference data
└── README.md
```
