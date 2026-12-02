# TaniRantai

B2B Agricultural Pre-Order, Gapoktan Hub QC, and Automated Escrow Platform built with **Laravel 13**, **Inertia.js (React 19 + TypeScript)**, **Tailwind CSS v4**, and **PostgreSQL 16**.

---

## Tech Stack

- **Backend:** Laravel 13 (PHP 8.3+)
- **Frontend:** React 19 + TypeScript + Inertia.js + Tailwind CSS v4 (`@tailwindcss/vite`)
- **Database:** PostgreSQL 16 (UUID primary keys across all core tables)
- **Queue / Session / Cache:** `database` driver
- **Local Orchestration:** Docker Compose (`ops/local/Dockerfile` + `docker-compose.local.yaml`)

---

## Quick Start

### Linux / macOS (`Makefile`)

1. Initialize environment, build containers, install dependencies, and migrate + seed:
   ```bash
   make setup
   ```
2. Start all services and Vite HMR dev server:
   ```bash
   make up
   ```
   - App: `http://localhost:8000`
   - Adminer (DB GUI): `http://localhost:8080`

Other useful commands:
- `make ps` — Check container status
- `make down` — Stop and remove containers
- `make db-up` / `make db-down` — Start/stop PostgreSQL & Adminer only
- `make migrate` — Run pending migrations
- `make db-fresh` — Fresh migrate, clear caches, and re-seed
- `make shell` — Interactive shell inside `web` container
- `make db-cli` — Open PostgreSQL `psql` CLI
- `make schedule-run` — Manually trigger Laravel scheduler (`escrow:auto-release`)
- `make logs` — Tail container logs

### Windows PowerShell (`dev.ps1`)

```powershell
.\dev.ps1 setup
.\dev.ps1 up
```

Run `.\dev.ps1 help` to view all available commands (`ps`, `up`, `serve`, `down`, `db-up`, `db-down`, `migrate`, `db-fresh`, `shell`, `db-cli`, `schedule-run`, `logs`).

---

## Port Customization (`.env`)

All ports and Docker settings are controlled from `.env` (copied from `.env.example`):

| Variable | Default | Description |
| --- | --- | --- |
| `DOCKER_PORT` | `127.0.0.1:8000` | Laravel HTTP port binding |
| `VITE_PORT` | `5173` | Vite HMR dev server port |
| `DB_EXTERNAL_PORT` | `5432` | PostgreSQL host port |
| `ADMINER_PORT` | `8080` | Adminer web UI port |
| `DOCKER_NAME` | `local-tanirantai` | Docker Compose project name |

---

## Seeded Test Credentials

All seeded accounts share the default password: `password`

| Role | Email | Identity |
| --- | --- | --- |
| `admin` | `admin@tanirantai.id` | Admin TaniRantai |
| `gapoktan_admin` | `hub@tanirantai.id` | Gapoktan Tani Makmur |
| `farmer` | `petani@tanirantai.id` | Budi Santoso |
| `buyer` | `buyer@tanirantai.id` | Kopi Nusantara |
