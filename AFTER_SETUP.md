# Status Setelah Setup Awal — TaniRantai

Ya, betul — tahap ini **baru berupa setup fondasi proyek (scaffolding & infrastruktur)** sesuai spesifikasi di `SETUP_PROMT.md`, **bukan** implementasi fitur bisnis maupun UI/UX final.

Semua halaman role (`Admin/*`, `Buyer/*`, `Farmer/*`, `Gapoktan/*`) saat ini masih berupa **halaman stub / placeholder** menggunakan komponen `SectionPlaceholder` agar struktur routing, RBAC, layout sidebar, dan TypeScript types sudah siap saat Anda mulai mengisi UI/UX dan logika bisnisnya.

---

## 1. Apa Saja yang Sudah Dibuat & Dilakukan

### A. Infrastruktur Docker & Task Runner
- **`.env.example` & `.env`**: Konfigurasi tunggal untuk Laravel, Docker Compose, `Makefile`, dan `dev.ps1` (PostgreSQL, port `8000`, Vite HMR port `5173`, Adminer `8080`).
- **`ops/local/Dockerfile`**: Image `php:8.4-cli-alpine` dengan ekstensi `pdo_pgsql`, `pgsql`, `gd`, `exif`, `zip`, `bcmath`, `pcntl`, `intl`, plus `composer`, `nodejs`, dan `npm`.
- **`ops/queue.sh`**: Worker script untuk `php artisan queue:work`.
- **`docker-compose.local.yaml`**: 5 container lokal (`postgres`, `web`, `queue`, `scheduler`, `adminer`).
- **`Makefile` & `dev.ps1`**: Perintah seragam untuk Linux/macOS dan Windows PowerShell (`setup`, `up`/`serve`, `down`, `ps`, `migrate`, `db-fresh`, `shell`, `db-cli`, `schedule-run`, `logs`).

### B. Database (PostgreSQL 16) & Seeder
- **10 Tabel Inti (UUID Primary Key)** di `database/migrations/` sudah dimigrasi:
  - `users`, `gapoktan_hubs`, `farmer_profiles`, `buyer_profiles`
  - `harvest_listings`, `pre_orders`, `hub_qc_reports`, `delivery_proofs`
  - `disputes`, `escrow_and_payout_ledgers`
- **Tabel Sistem**: `sessions` (menggunakan `foreignUuid('user_id')`), `password_reset_tokens`, `cache`, dan `jobs`.
- **10 Model Eloquent** di `app/Models/` sudah menggunakan `HasUuids` beserta relasi `belongsTo`, `hasOne`, dan `hasMany`.
- **`DatabaseSeeder.php`** sudah dijalankan dan mengisi:
  - 4 akun uji (`password`: `password`):
    - Admin: `admin@tanirantai.id`
    - Gapoktan Hub: `hub@tanirantai.id` (*Gapoktan Tani Makmur*)
    - Farmer: `petani@tanirantai.id` (*Budi Santoso*)
    - Buyer: `buyer@tanirantai.id` (*Kopi Nusantara*)
  - 3 `HarvestListing` (*Tomat Servo*, *Cabai Keriting*, *Buncis Kenya*).
  - 2 `PreOrder` contoh (`TR-20261202-0001`, `TR-20261202-0002`) + 3 entri `EscrowAndPayoutLedger`.

### C. Autentikasi, RBAC & Scheduler Stub
- **Custom Auth** (tanpa starter kit pihak ketiga): `LoginController`, `RegisterController`, serta halaman `Auth/Login.tsx` dan `Auth/Register.tsx` yang sudah berfungsi.
- **RBAC (`RoleMiddleware`)**: Memproteksi grup route `/admin/*`, `/buyer/*`, `/farmer/*`, `/gapoktan/*` dan otomatis me-redirect user sesuai `role` setelah login.
- **Scheduler Stub**: Command `escrow:auto-release` (`app/Console/Commands/ProcessAutoReleaseEscrow.php`) sudah terdaftar di `routes/console.php`.

### D. Fondasi Frontend (React 19 + TypeScript + Inertia + Tailwind v4)
- **Layout**:
  - `Layouts/GuestLayout.tsx` (untuk Login & Register).
  - `Layouts/AuthenticatedLayout.tsx` (sidebar fixed 220px dengan navigasi text-only sesuai role, header 64px, kanvas `#F9FAFB`, aksen `#15803D`).
- **TypeScript Types**: Interface lengkap untuk seluruh 10 entitas database di `resources/js/types/index.d.ts`.
- **Halaman yang Sudah Ada**:
  - **Sudah berfungsi (non-placeholder dasar)**: `Welcome.tsx`, `Auth/Login.tsx`, `Auth/Register.tsx`.
  - **Masih Placeholder (`SectionPlaceholder`)**:
    - `Admin/`: `DisputeResolution.tsx`, `HubVerification.tsx`, `EscrowLedger.tsx`
    - `Buyer/`: `Catalog.tsx`, `MyOrders.tsx`, `OrderDetail.tsx`, `OrderHistory.tsx`, `BusinessProfile.tsx`
    - `Farmer/`: `Dashboard.tsx`, `CreateListing.tsx`, `IncomingOrders.tsx`, `PayoutAccount.tsx`
    - `Gapoktan/`: `StockIncoming.tsx`, `QcInspection.tsx`, `DeliveryManagement.tsx`, `DeliveryDetail.tsx`, `CommissionReport.tsx`

---

## 2. Apa yang Belum Ada (Untuk Tahap Pengembangan Berikutnya)

- Controller bisnis dan endpoint CRUD (Pre-Order, Listing Panen, QC Grading, Proof of Delivery, Dispute Resolution).
- Integrasi Xendit Sandbox API (Invoice pembuatan tagihan, Webhook callback, dan Disbursement).
- Implementasi logika nyata 12-hour Auto-Release Escrow di `ProcessAutoReleaseEscrow.php`.
- UI/UX lengkap (tabel, form, modal, upload foto, peta/koordinat, kartu status) pada 17 halaman placeholder di atas.

---

## 3. Apa Saja yang Bisa Anda Cek & Lakukan Sekarang

1. **Cek Status Container**
   ```bash
   make ps
   ```
   Pastikan `postgres` (healthy), `web`, `queue`, `scheduler`, dan `adminer` berstatus `Up`.

2. **Jalankan Vite HMR & Buka Aplikasi**
   ```bash
   make up
   ```
   Lalu buka `http://localhost:8000` di browser:
   - Cek halaman **Welcome** (`/`).
   - Coba **Login** (`/login`) dengan salah satu akun seeder (mis. `buyer@tanirantai.id` / `password`, `petani@tanirantai.id` / `password`, `hub@tanirantai.id` / `password`, atau `admin@tanirantai.id` / `password`).
   - Perhatikan bahwa setiap role diarahkan ke dashboard-nya masing-masing dengan menu sidebar yang berbeda, dan akses ke URL role lain akan otomatis di-redirect oleh `RoleMiddleware`.
   - Coba **Register** (`/register`) untuk membuat akun baru dengan pilihan role.

3. **Cek Database via Adminer atau CLI**
   - Buka `http://localhost:8080` (Adminer):
     - **System**: `PostgreSQL`
     - **Server**: `postgres`
     - **Username**: `tanirantai_user`
     - **Password**: `secret`
     - **Database**: `tanirantai`
   - Atau lewat terminal:
     ```bash
     make db-cli
     ```

4. **Uji Scheduler & Queue**
   ```bash
   make schedule-run
   docker compose -f docker-compose.local.yaml -p local-tanirantai exec web php artisan escrow:auto-release
   ```

5. **Langkah Selanjutnya**
   - Anda bisa memberikan desain UI/UX atau detail fitur per modul (misalnya modul *Farmer Listing*, *Buyer Checkout + Xendit*, *Gapoktan QC*, atau *Admin Dispute*), lalu kita bangun implementasi penuhnya di atas fondasi yang sudah siap ini.
