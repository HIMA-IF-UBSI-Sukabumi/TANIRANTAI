# Project Setup Specification: TaniRantai (Laravel 13 + Inertia React TS + Docker Local)

Act as a Senior Full-Stack Architect. Initialize and scaffold the complete foundation for the **TaniRantai** monorepo web application (B2B Agricultural Pre-Order, Gapoktan Hub QC, and Automated Escrow Platform).

Do NOT use starter templates with bloated third-party UI kits. Build a clean, custom-coded, production-grade monorepo strictly adhering to the specifications below, modeled after an enterprise environment-driven Docker architecture (`include .env`, `ops/local/`, dedicated `queue` and `scheduler` workers, and cross-platform `Makefile` + Windows `dev.ps1`).

---

## 1. Tech Stack & Architecture Requirements
- **Backend Framework:** Laravel 13 (PHP 8.3+)
- **Frontend Stack:** React 18/19 + TypeScript + Inertia.js (Monorepo)
- **Styling:** Tailwind CSS v3/v4 + Inter Google Font (Minimalist flat aesthetic: `#F9FAFB` background, `#FFFFFF` cards, `1px solid #E5E7EB` borders, `#15803D` Deep Forest Green primary accent)
- **Database:** PostgreSQL 16 (via Docker)
- **Queue, Session & Cache Driver:** `database` (lightweight, zero Redis overhead)
- **Payment Gateway:** Xendit Sandbox API (Invoice & Disbursements)
- **Local Development Environment:** Docker (`ops/local/Dockerfile` + `docker-compose.local.yaml`) with cross-platform task runners: `Makefile` (Linux/macOS) and `dev.ps1` (Windows PowerShell).

---

## 2. Environment Configuration (`.env.example`)
Create `.env.example` as the Single Source of Truth read simultaneously by Laravel, `docker-compose.local.yaml`, `Makefile`, and `dev.ps1`:

    APP_NAME=TaniRantai
    APP_ENV=local
    APP_KEY=
    APP_DEBUG=true
    APP_URL=http://localhost:8000
    APP_TIMEZONE=Asia/Jakarta

    # Docker Local Orchestration Config
    DOCKER_PORT=127.0.0.1:8000
    DB_EXTERNAL_PORT=5432
    ADMINER_PORT=8080
    DOCKER_NAME=local-tanirantai
    DOCKER_REGISTRY=tanirantai
    IMAGE_VERSION=local

    APP_LOCALE=id
    APP_FALLBACK_LOCALE=en
    APP_FAKER_LOCALE=id_ID

    LOG_CHANNEL=stack
    LOG_STACK=single
    LOG_LEVEL=debug

    DB_CONNECTION=pgsql
    DB_HOST=postgres
    DB_PORT=5432
    DB_DATABASE=tanirantai
    DB_USERNAME=tanirantai_user
    DB_PASSWORD=secret

    DEFAULT_USER_PASSWORD=password

    SESSION_DRIVER=database
    SESSION_LIFETIME=120
    SESSION_ENCRYPT=false
    SESSION_PATH=/
    SESSION_DOMAIN=null

    BROADCAST_CONNECTION=log
    FILESYSTEM_DISK=public
    QUEUE_CONNECTION=database
    CACHE_STORE=database

    VITE_APP_NAME="${APP_NAME}"

    # Xendit Sandbox Credentials
    XENDIT_SECRET_KEY=
    XENDIT_WEBHOOK_TOKEN=

---

## 3. Docker & Infrastructure Setup (`ops/` + `docker-compose.local.yaml`)
Create a clean, reproducible Docker setup modeled after `console_himaif` local infrastructure:

1. **`ops/local/Dockerfile`:**
   - Base image: `php:8.3-cli-alpine` (or `php:8.3-fpm-alpine` + Nginx/Supervisor listening on port `8000`).
   - Install system packages & PHP extensions: `pdo_pgsql`, `pgsql`, `gd`, `exif`, `zip`, `bcmath`, `pcntl`, `intl`, `bash`, `curl`, `git`.
   - Install `composer` (latest) and `nodejs` + `npm` (Node 20+) inside the container so both `php artisan` and `npm run dev/build` work seamlessly inside the container.
   - Set working directory to `/opt/apps/tanirantai`.
   - Expose port `8000` and set default CMD to run Laravel on `0.0.0.0:8000` (e.g., `php artisan serve --host=0.0.0.0 --port=8000`).

2. **`ops/queue.sh`:**
   - Executable shell script (`chmod +x`) running `php /opt/apps/tanirantai/artisan queue:work --verbose --tries=3 --timeout=90`.

3. **`docker-compose.local.yaml`:**
   - **`postgres`**:
     - `restart: always`
     - `container_name: tanirantai.postgres.local`
     - `image: postgres:16-alpine`
     - `environment`: `POSTGRES_USER: ${DB_USERNAME:-tanirantai_user}`, `POSTGRES_PASSWORD: ${DB_PASSWORD:-secret}`, `POSTGRES_DB: ${DB_DATABASE:-tanirantai}`
     - `ports`: `["${DB_EXTERNAL_PORT:-5432}:5432"]`
     - `volumes`: `['postgres:/var/lib/postgresql/data']`
     - `networks`: `[tanirantai]`
     - `healthcheck`: `test: ["CMD-SHELL", "pg_isready -U ${DB_USERNAME:-tanirantai_user} -d ${DB_DATABASE:-tanirantai}"]`, `interval: 5s`, `timeout: 5s`, `retries: 5`
   - **`web`**:
     - `restart: always`
     - `container_name: tanirantai.web.local`
     - `build`: `context: .`, `dockerfile: ops/local/Dockerfile`
     - `image: ${DOCKER_REGISTRY:-tanirantai}/web:${IMAGE_VERSION:-local}`
     - `user: "${UID:-1000}:${GID:-1000}"` (prevents root file ownership issues on Linux)
     - `ports`: `["${DOCKER_PORT:-127.0.0.1:8000}:8000"]`
     - `volumes`: `[".:/opt/apps/tanirantai"]`
     - `env_file`: `[.env]`
     - `depends_on`: `postgres: { condition: service_healthy }`
     - `networks`: `[tanirantai]`
   - **`queue`**:
     - `restart: always`
     - `container_name: tanirantai.queue.local`
     - `image: ${DOCKER_REGISTRY:-tanirantai}/web:${IMAGE_VERSION:-local}`
     - `command: ["sh", "/opt/apps/tanirantai/ops/queue.sh"]`
     - `user: "${UID:-1000}:${GID:-1000}"`
     - `volumes`: `[".:/opt/apps/tanirantai"]`
     - `env_file`: `[.env]`
     - `depends_on`: `postgres: { condition: service_healthy }`, `web: { condition: service_started }`
     - `networks`: `[tanirantai]`
   - **`scheduler`** (automatically executes the 12-hour Auto-Release Escrow cron job):
     - `restart: always`
     - `container_name: tanirantai.scheduler.local`
     - `image: ${DOCKER_REGISTRY:-tanirantai}/web:${IMAGE_VERSION:-local}`
     - `command: ["php", "artisan", "schedule:work"]`
     - `user: "${UID:-1000}:${GID:-1000}"`
     - `volumes`: `[".:/opt/apps/tanirantai"]`
     - `env_file`: `[.env]`
     - `depends_on`: `postgres: { condition: service_healthy }`, `web: { condition: service_started }`
     - `networks`: `[tanirantai]`
   - **`adminer`** (lightweight DB GUI):
     - `restart: always`
     - `container_name: tanirantai.adminer.local`
     - `image: adminer:latest`
     - `ports`: `["${ADMINER_PORT:-8080}:8080"]`
     - `depends_on`: `[postgres]`
     - `networks`: `[tanirantai]`
   - **`networks`**: `tanirantai: { name: tanirantai.local, driver: bridge }`
   - **`volumes`**: `postgres: { name: tanirantai.postgres.local }`

---

## 4. Cross-Platform Task Runners (`Makefile` & Windows `dev.ps1`)
Create BOTH task runner files in the root directory with identical command semantics so Linux/macOS and Windows developers share the exact same workflow:

### A. `Makefile` (for Linux / macOS — with `include .env`)
Start with `#!make`, `-include .env`, `DOCKER_NAME ?= local-tanirantai`, `export UID := $(shell id -u)`, `export GID := $(shell id -g)`, and implement the following phony targets targeting `docker-compose.local.yaml` with `-p $(DOCKER_NAME)`:
- `make setup`: Copy `.env.example` to `.env` if not exists (`cp -n .env.example .env || true`), build & start containers (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) up -d --build`), install Composer & NPM dependencies inside `web`, run `php artisan key:generate`, `php artisan storage:link`, and `php artisan migrate --seed`.
- `make ps`: Show running containers (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) ps`).
- `make serve` / `make up`: Start all containers (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) up -d`) and launch Vite dev server (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) exec -d web npm run dev -- --host`). Print access URLs (`http://localhost:8000` for App, `http://localhost:8080` for Adminer).
- `make down`: Stop and remove containers (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) down`).
- `make db-up`: Start only PostgreSQL & Adminer (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) up -d postgres adminer`).
- `make db-down`: Stop PostgreSQL & Adminer (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) stop postgres adminer`).
- `make migrate`: Run `docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) exec web php artisan migrate`.
- `make db-fresh`: Run `docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) exec web sh -c "php artisan migrate:fresh --force && php artisan optimize:clear && php artisan db:seed --force"`.
- `make shell`: Enter interactive shell inside `web` container (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) exec -it web sh`).
- `make db-cli`: Enter PostgreSQL `psql` CLI (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) exec -it postgres psql -U $(DB_USERNAME) -d $(DB_DATABASE)`).
- `make schedule-run`: Trigger Laravel scheduler manually for escrow demo testing (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) exec web php artisan schedule:run`).
- `make logs`: Tail container logs (`docker compose -f docker-compose.local.yaml -p $(DOCKER_NAME) logs -f`).

### B. `dev.ps1` (for Windows PowerShell — Zero External Dependencies)
Create a clean PowerShell script `dev.ps1` accepting a `$Command` parameter (`param([string]$Command = "help")`) that reads `.env` values (`DOCKER_NAME`, `DB_USERNAME`, `DB_DATABASE`) if present and mirrors every single `Makefile` command using `docker compose -f docker-compose.local.yaml -p $DOCKER_NAME`:
- `.\dev.ps1 setup`
- `.\dev.ps1 ps`
- `.\dev.ps1 up` / `.\dev.ps1 serve`
- `.\dev.ps1 down`
- `.\dev.ps1 db-up`
- `.\dev.ps1 db-down`
- `.\dev.ps1 migrate`
- `.\dev.ps1 db-fresh`
- `.\dev.ps1 shell`
- `.\dev.ps1 db-cli`
- `.\dev.ps1 schedule-run`
- `.\dev.ps1 logs`
- `.\dev.ps1 help` (displays formatted list of available commands)

---

## 5. Database Schema (10 Core Tables with UUID Primary Keys)
Generate all 10 migrations in `database/migrations/` using `HasUuids` on all Eloquent models:

1. **`users`**: `id` (UUID PK), `name`, `email` (unique), `password`, `role` (`enum: 'admin', 'farmer', 'gapoktan_admin', 'buyer'`), `phone_number` (nullable), `remember_token`, `timestamps`.
2. **`gapoktan_hubs`**: `id` (UUID PK), `user_id` (FK -> `users` cascade), `hub_name`, `leader_name`, `address_text`, `latitude` (`decimal(10,8)`), `longitude` (`decimal(11,8)`), `bank_code`, `bank_account_number`, `bank_account_holder`, `is_verified` (`boolean`, default `false`), `dispute_rate` (`decimal(5,2)`, default `0.00`), `timestamps`.
3. **`farmer_profiles`**: `id` (UUID PK), `user_id` (FK -> `users` cascade), `gapoktan_hub_id` (FK -> `gapoktan_hubs` restrict), `land_area_m2` (`integer`), `commodity_specialty`, `bank_code`, `bank_account_number`, `bank_account_holder`, `timestamps`.
4. **`buyer_profiles`**: `id` (UUID PK), `user_id` (FK -> `users` cascade), `business_name`, `business_type` (`enum: 'CAFE', 'RESTAURANT', 'CATERING', 'HOTEL', 'RETAIL'`), `outlet_address`, `latitude` (`decimal(10,8)`), `longitude` (`decimal(11,8)`), `pic_name`, `pic_phone`, `timestamps`.
5. **`harvest_listings`**: `id` (UUID PK), `farmer_profile_id` (FK -> `farmer_profiles` cascade), `gapoktan_hub_id` (FK -> `gapoktan_hubs` restrict), `commodity_name`, `estimated_harvest_date` (`date`), `total_quantity_kg` (`decimal(10,2)`), `remaining_stock_kg` (`decimal(10,2)`), `farmer_price_per_kg` (`decimal(12,2)`), `hub_fee_per_kg` (`decimal(12,2)`), `platform_fee_per_kg` (`decimal(12,2)`), `b2b_price_per_kg` (`decimal(12,2)`), `status` (`enum: 'ACTIVE', 'FULLY_BOOKED', 'COMPLETED', 'CANCELLED'`, default `'ACTIVE'`), `timestamps`.
6. **`pre_orders`**: `id` (UUID PK), `order_code` (unique string `TR-YYYYMMDD-XXXX`), `harvest_listing_id` (FK -> `harvest_listings` restrict), `buyer_profile_id` (FK -> `buyer_profiles` restrict), `quantity_kg` (`decimal(10,2)`), `total_farmer_amount` (`decimal(12,2)`), `total_hub_fee` (`decimal(12,2)`), `total_platform_fee` (`decimal(12,2)`), `grand_total` (`decimal(12,2)`), `status` (`enum: 'PENDING_PAYMENT', 'PRE_ORDERED', 'HARVESTED', 'QC_VERIFIED', 'IN_TRANSIT', 'DELIVERED', 'DISPUTED', 'COMPLETED', 'CANCELLED'`), `xendit_invoice_id` (nullable), `xendit_payment_url` (nullable), `delivered_at` (nullable timestamp), `completed_at` (nullable timestamp), `timestamps`.
7. **`hub_qc_reports`**: `id` (UUID PK), `pre_order_id` (FK -> `pre_orders` cascade), `inspector_user_id` (FK -> `users` restrict), `gross_weight_kg` (`decimal(10,2)`), `grade_a_weight_kg` (`decimal(10,2)`), `grade_b_weight_kg` (`decimal(10,2)`), `reject_weight_kg` (`decimal(10,2)`), `qc_photo_url`, `inspection_notes` (nullable), `inspected_at` (timestamp), `timestamps`.
8. **`delivery_proofs`**: `id` (UUID PK), `pre_order_id` (FK -> `pre_orders` cascade), `courier_name`, `recipient_name`, `pod_photo_url`, `latitude` (`decimal(10,8)`), `longitude` (`decimal(11,8)`), `received_at` (timestamp), `timestamps`.
9. **`disputes`**: `id` (UUID PK), `pre_order_id` (FK -> `pre_orders` cascade), `buyer_user_id` (FK -> `users` restrict), `reason_category` (`enum: 'QUALITY_MISMATCH', 'QUANTITY_SHORTAGE', 'DAMAGED_GOODS', 'LATE_DELIVERY'`), `description`, `evidence_photo_url`, `status` (`enum: 'PENDING_REVIEW', 'RESOLVED_REFUND', 'RESOLVED_REJECTED'`), `refund_amount_buyer` (`decimal(12,2)`, default `0.00`), `admin_notes` (nullable), `resolved_at` (nullable timestamp), `timestamps`.
10. **`escrow_and_payout_ledgers`**: `id` (UUID PK), `pre_order_id` (FK -> `pre_orders` cascade), `recipient_type` (`enum: 'FARMER', 'GAPOKTAN', 'PLATFORM_FEE'`), `recipient_user_id` (FK -> `users` restrict), `amount` (`decimal(12,2)`), `xendit_disbursement_id` (nullable), `payout_status` (`enum: 'HELD_IN_ESCROW', 'PROCESSING', 'COMPLETED', 'FAILED'`), `disbursed_at` (nullable timestamp), `timestamps`.

---

## 6. Eloquent Models, Seeders, RBAC & Folder Structure
1. **Models & Relationships:** Create all 10 Eloquent models using `Illuminate\Database\Eloquent\Concerns\HasUuids` and define all `belongsTo`, `hasOne`, and `hasMany` relationships cleanly.
2. **RBAC Middleware (`RoleMiddleware`):** Protect role routes (`admin`, `farmer`, `gapoktan_admin`, `buyer`) and redirect users after login based on their role.
3. **Database Seeder (`DatabaseSeeder.php`):** Seed 4 ready-to-test accounts (password: `password`):
   - Admin: `admin@tanirantai.id`
   - Gapoktan Hub: `hub@tanirantai.id` (Gapoktan Tani Makmur)
   - Farmer: `petani@tanirantai.id` (Budi Santoso)
   - Buyer: `buyer@tanirantai.id` (Kopi Nusantara)
   - Plus 3 realistic `HarvestListing` records (Tomat Servo, Cabai Keriting, Buncis Kenya) and 2 sample `PreOrder` records.
4. **Frontend Layout & Page Stubs (`resources/js/`):**
   - Create `Layouts/GuestLayout.tsx` and a unified `Layouts/AuthenticatedLayout.tsx` (220px fixed white sidebar, 64px top header, `#F9FAFB` canvas, `#15803D` primary green, active nav pill `bg-[#F0FDF4] text-[#15803D] border-[#DCFCE7]`).
   - Scaffold TypeScript interfaces in `resources/js/types/index.d.ts` and clean initial TSX page stubs for:
     - `Welcome.tsx`
     - `Auth/Login.tsx`, `Auth/Register.tsx`
     - `Admin/DisputeResolution.tsx`, `Admin/HubVerification.tsx`, `Admin/EscrowLedger.tsx`
     - `Buyer/Catalog.tsx`, `Buyer/MyOrders.tsx`, `Buyer/OrderDetail.tsx`, `Buyer/OrderHistory.tsx`, `Buyer/BusinessProfile.tsx`
     - `Farmer/Dashboard.tsx`, `Farmer/CreateListing.tsx`, `Farmer/IncomingOrders.tsx`, `Farmer/PayoutAccount.tsx`
     - `Gapoktan/StockIncoming.tsx`, `Gapoktan/QcInspection.tsx`, `Gapoktan/DeliveryManagement.tsx`, `Gapoktan/DeliveryDetail.tsx`, `Gapoktan/CommissionReport.tsx`
5. **README.md:** Write a concise setup guide documenting both `make` commands (Linux/macOS) and `.\dev.ps1` commands (Windows), port customization via `.env`, and the seeded test credentials.

Execute the scaffolding step-by-step, verify that there are no syntax or TypeScript errors, and confirm when the project structure is ready.