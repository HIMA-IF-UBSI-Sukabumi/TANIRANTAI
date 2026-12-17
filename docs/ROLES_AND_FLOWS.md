# Peran & Alur Kerja TANIRANTAI

## Ringkasan Aplikasi

TANIRANTAI adalah platform **B2B pre-order hasil pertanian** yang menghubungkan petani, Gapoktan (hub pengumpul), buyer B2B, dan admin dalam satu alur kerja terintegrasi. Platform ini dirancang untuk menyelesaikan masalah rantai pasok hortikultura yang umum: harga tidak transparan, stok tidak pasti, mutu sulit diaudit, dan pembayaran berisiko bagi petani maupun buyer.

Masalah yang diselesaikan:
- **Ketidakpastian pasokan & harga** — petani memublikasikan jadwal panen dan kuota; buyer memesan lebih awal dengan harga B2B yang transparan.
- **Risiko pembayaran** — dana buyer ditahan sebagai escrow (Xendit) dan baru dicairkan ke petani/hub setelah pengiriman terverifikasi.
- **Mutu tidak terdokumentasi** — hub melakukan QC (timbangan/grade + foto) sebelum barang dikirim.
- **Sengketa sulit ditangani** — buyer punya jendela 12 jam setelah serah terima untuk mengajukan sengketa dengan bukti; admin memutuskan refund/penolakan.
- **Tata kelola hub** — admin memverifikasi hub; hub dengan tingkat sengketa refund > 5% otomatis disuspend.

## Tech Stack

- **Backend:** Laravel 12 (PHP 8.5), route web + Inertia
- **Frontend:** Inertia.js v2 + React 19 + TypeScript + Vite
- **Database:** PostgreSQL (UUID primary key pada tabel domain)
- **Styling:** Tailwind CSS v4
- **Pembayaran:** Xendit (mode **Sandbox** saat ini, belum production) — invoice, webhook, disbursement, refund
- **Auth:** session-based (login/register), role-based access middleware
- **Dev/ops:** Docker Compose, Makefile, `dev.ps1` (Windows), Adminer

## Role Pengguna

| Role | Akses utama | Redirect setelah login |
|---|---|---|
| `admin` | Verifikasi hub, mediasi sengketa, buku besar escrow | `/admin/disputes` |
| `gapoktan_admin` | Stok masuk, QC, pengiriman/POD, laporan komisi, profil hub | `/gapoktan/stock-incoming` |
| `farmer` | Dashboard, listing panen, order masuk, konfirmasi panen, rekening payout | `/farmer/dashboard` |
| `buyer` | Katalog, pre-order/checkout, pesanan, konfirmasi terima, sengketa, riwayat, profil bisnis | `/buyer/catalog` |

Catatan akses: route diproteksi middleware `auth` + `role:*`. Pengguna yang mengakses area role lain akan diarahkan ke dashboard role-nya sendiri. Registrasi mandiri hanya untuk `buyer`, `farmer`, dan `gapoktan_admin` (role `admin` tidak bisa self-register).

## State Machine Order

Status `PreOrder` (implementasi aktual):

`PENDING_PAYMENT` -> `PRE_ORDERED` -> `HARVESTED` -> `QC_VERIFIED` -> `IN_TRANSIT` -> `DELIVERED` -> `COMPLETED`  
Cabang: `DELIVERED` -> `DISPUTED` -> `COMPLETED` (diputus admin: refund atau ditolak).  
`CANCELLED` ada sebagai status terminal untuk pembatalan (seed/demo).

Penjelasan transisi:
- `PENDING_PAYMENT` -> `PRE_ORDERED`: webhook Xendit berstatus `PAID` (terverifikasi token) + pembuatan ledger escrow (Farmer, Gapoktan, Platform Fee).
- `PRE_ORDERED` -> `HARVESTED`: petani konfirmasi panen siap setor.
- `HARVESTED`/`PRE_ORDERED` -> `QC_VERIFIED`: hub submit laporan QC (foto + grade/berat; Grade A >= qty order).
- `QC_VERIFIED` -> `IN_TRANSIT`: hub tandai dalam perjalanan.
- `QC_VERIFIED`/`IN_TRANSIT` -> `DELIVERED`: hub submit POD (foto, penerima, koordinat GPS).
- `DELIVERED` -> `COMPLETED`: buyer konfirmasi terima, atau auto-release escrow oleh scheduler setelah 12 jam tanpa sengketa.
- `DELIVERED` -> `DISPUTED`: buyer ajukan sengketa dalam jendela 12 jam (dengan bukti foto).
- `DISPUTED` -> `COMPLETED`: admin putuskan `RESOLVED_REFUND` (refund ke buyer via Xendit + sisa escrow dicairkan) atau `RESOLVED_REJECTED` (escrow dicairkan penuh).

## Alur Kerja Lengkap per Role

### 1. Admin (`admin`)

Tujuan: menjaga kepercayaan pasar (hub terverifikasi, sengketa adil, dana escrow terlacak).

1. **Login** di `/login` (redirect ke `/admin/disputes`).
2. **Verifikasi hub** (`/admin/hubs` / `/admin/hub-verification`):
   - Lihat daftar hub, status verifikasi, data bank, jumlah petani, dan `dispute_rate`.
   - Klik toggle verifikasi (POST `admin.hubs.toggle-verification`) untuk mengaktifkan/nonaktifkan hub.
3. **Mediasi sengketa** (`/admin/disputes`):
   - Tinjau daftar sengketa (order, komoditas, buyer, farmer, hub, nominal, alasan, deskripsi, foto bukti, foto/notes QC).
   - Putuskan sengketa (POST `admin.disputes.resolve`):
     - `RESOLVED_REJECTED`: komplain ditolak, order menjadi `COMPLETED`, escrow dicairkan penuh ke petani & hub.
     - `RESOLVED_REFUND`: isi nominal refund (harus > 0 dan < total escrow farmer+hub). Sistem memotong porsi farmer/hub secara proporsional, memproses refund Xendit ke pembayaran asal, mencairkan sisa escrow, dan menandai order `COMPLETED`.
   - Sistem menghitung ulang `dispute_rate` hub (persentase sengketa refund / order terkirim). Jika `dispute_rate > 5.00`, hub otomatis menjadi tidak terverifikasi (`is_verified = false`).
4. **Pantau buku besar escrow** (`/admin/escrow-ledger`):
   - Lihat ledger payout (FARMER/GAPOKTAN/PLATFORM_FEE), nominal, status (`HELD_IN_ESCROW/PROCESSING/COMPLETED/FAILED`), ID disbursement Xendit, waktu pencairan.
   - Filter status tersedia via query `payout_status` (UI saat ini juga melakukan filter sisi klien).

### 2. Gapoktan / Hub (`gapoktan_admin`)

Tujuan: menerima setoran panen, memastikan mutu, mengirim ke buyer, dan menerima komisi.

1. **Login** di `/login` (redirect ke `/gapoktan/stock-incoming`).
2. **Pantau stok masuk** (`/gapoktan/stock-incoming`):
   - Lihat order dengan status `PRE_ORDERED`, `HARVESTED`, `QC_VERIFIED` milik hub (petani, komoditas, qty, buyer, tanggal estimasi panen).
3. **Inspeksi QC** (`/gapoktan/qc-inspection`):
   - Pilih order (status `PRE_ORDERED`/`HARVESTED`), isi berat (gross/Grade A/Grade B/reject), catatan, dan unggah foto timbangan.
   - Submit QC (POST `gapoktan.orders.qc`). Validasi: Grade A >= quantity order; order belum punya QC; status valid. Status menjadi `QC_VERIFIED`.
4. **Kelola pengiriman** (`/gapoktan/deliveries` dan detail `/gapoktan/deliveries/{order}`):
   - Tandai dalam perjalanan (POST `gapoktan.orders.in-transit`) untuk order `QC_VERIFIED` -> `IN_TRANSIT`.
   - Unggah Proof of Delivery (POST `gapoktan.orders.deliver`): nama kurir, nama penerima, koordinat GPS, foto POD. Validasi status `QC_VERIFIED`/`IN_TRANSIT`. Status menjadi `DELIVERED`, `delivered_at` dicatat (memulai jendela sengketa 12 jam).
5. **Lihat laporan komisi** (`/gapoktan/commission-report`):
   - Ringkasan komisi selesai/ditahan, `dispute_rate`, info rekening hub, dan riwayat payout.
6. **Perbarui profil hub** (PUT `gapoktan.profile.update`):
   - Alamat hub, kode bank (BCA/BRI/BNI/MANDIRI/BSI/CIMB), nomor & nama pemilik rekening.

### 3. Petani (`farmer`)

Tujuan: menjual panen secara pre-order dengan harga transparan dan menerima pencairan aman.

1. **Login** di `/login` (redirect ke `/farmer/dashboard`).
2. **Lengkapi profil & rekening payout** (`/farmer/payout-account`, PUT):
   - Isi hub terverifikasi (saat pertama kali), luas lahan, spesialisasi komoditas, bank, nomor & nama pemilik rekening. Wajib sebelum membuat listing.
3. **Buat jadwal/listing panen** (`/farmer/listings/create`, POST):
   - Isi komoditas, tanggal estimasi panen (>= hari ini), kuota kg, harga petani/kg.
   - Sistem menghitung otomatis: `hub_fee = 10%`, `platform_fee = 5%`, `b2b_price = farmer + hub + platform`; `remaining_stock = total`.
4. **Kelola listing** (dashboard `/farmer/dashboard`):
   - Lihat statistik (escrow ditahan, payout selesai, listing aktif, total kuota).
   - Edit listing ACTIVE (PUT) — kuota baru tidak boleh kurang dari qty yang sudah dipesan; harga/fee dihitung ulang.
   - Batalkan listing (POST) bila tidak ada pre-order aktif.
5. **Pantau order masuk** (`/farmer/orders`):
   - Lihat order untuk listing miliknya (buyer, qty, nilai, status, status payout).
6. **Konfirmasi panen siap setor** (POST `farmer.orders.mark-harvested`):
   - Hanya untuk order miliknya dengan status `PRE_ORDERED` -> menjadi `HARVESTED` (sinyal ke hub untuk QC).

### 4. Buyer B2B (`buyer`)

Tujuan: mengamankan pasokan dengan pre-order, membayar aman via escrow, dan memverifikasi penerimaan.

1. **Register/Login** (`/register`, `/login`; redirect ke `/buyer/catalog`).
2. **Lengkapi profil bisnis** (`/buyer/profile`, PUT):
   - Nama bisnis, tipe (CAFE/RESTAURANT/CATERING/HOTEL/RETAIL), alamat outlet, koordinat lat/long, nama & telepon PIC.
3. **Jelajah katalog** (`/buyer/catalog`):
   - Lihat listing ACTIVE dengan stok > 0 (komoditas, hub, petani, tanggal panen, sisa stok, harga B2B). Filter `commodity`/`q` tersedia.
4. **Buat pre-order / checkout** (POST `buyer.pre-orders.store`):
   - Pilih listing + qty. Sistem memvalidasi stok secara atomik (`lockForUpdate`), menghitung total (farmer + hub + platform), membuat order `PENDING_PAYMENT`, mengunci stok (`remaining_stock_kg` berkurang; jadi `FULLY_BOOKED` bila habis), membuat invoice Xendit, lalu redirect ke URL pembayaran.
5. **Pembayaran (Sandbox)**:
   - Setelah pembayaran sukses, Xendit memanggil webhook (`POST /api/webhooks/xendit`) dengan token valid + status `PAID`. Sistem membuat ledger escrow (FARMER/GAPOKTAN/PLATFORM_FEE) dan mengubah order menjadi `PRE_ORDERED`.
6. **Pantau pesanan** (`/buyer/orders`, detail `/buyer/orders/{order}`):
   - Lihat status, rincian harga, QC report, dan bukti pengiriman.
7. **Konfirmasi penerimaan** (POST `buyer.orders.confirm`) untuk order `DELIVERED`:
   - Order menjadi `COMPLETED`; sistem memicu pencairan escrow ke petani & hub via Xendit.
8. **Ajukan sengketa** (POST `buyer.orders.dispute`) untuk order `DELIVERED` dalam **12 jam** sejak `delivered_at`:
   - Isi kategori (QUALITY_MISMATCH/QUANTITY_SHORTAGE/DAMAGED_GOODS/LATE_DELIVERY), deskripsi, foto bukti. Order menjadi `DISPUTED`; dana tetap ditahan sampai keputusan admin.
9. **Lihat riwayat** (`/buyer/history`): order `COMPLETED`.

## Catatan Teknis / Demo

- **Mode pembayaran:** integrasi Xendit saat ini menggunakan **mode Sandbox** (belum production). Endpoint invoice/disbursement/refund memakai API Xendit; pastikan `XENDIT_SECRET_KEY` dan `XENDIT_WEBHOOK_TOKEN` diisi untuk uji end-to-end pembayaran.
- **Auto-release escrow:** command `escrow:auto-release` (terjadwal tiap jam, `withoutOverlapping`) menyelesaikan order `DELIVERED` yang sudah lewat 12 jam tanpa sengketa dan memicu disbursement; juga memproses ulang order `COMPLETED` yang pencairannya belum selesai (kecuali kasus refund yang belum punya refund id).
- **Keamanan/validasi penting (aktual):** role middleware; ownership check (buyer/petani/hub hanya boleh aksi order miliknya); validasi file upload (jpg/jpeg/png/webp, max 5MB); idempotency/locking pada operasi kritikal (stok, QC, POD, dispute, webhook, disbursement); bank code dibatasi whitelist.
- **Data seeded:** mencakup akun demo semua role dan order dengan berbagai status (`PENDING_PAYMENT`, `PRE_ORDERED`, `HARVESTED`, `QC_VERIFIED`, `IN_TRANSIT`, `DELIVERED`, `DISPUTED`, `COMPLETED`, `CANCELLED`) untuk kebutuhan demo.
- **Data deployment demo:** katalog buyer menampilkan **10 Batch Aktif** (termasuk Wortel, Wortel Brastagi, Tomat, Buncis Kenya); contoh kode order petani: `TR-20261202-0008` dan `TR-20261202-0009`. Angka ini mengikuti data deployment, bukan jumlah seeder lokal.
- **Keterbatasan demo yang diketahui:** `dispute_rate` di seeder bisa tertimpa saat sengketa diputus (karena dihitung ulang dari data aktual); ada kasus seed QC yang sengaja/berisiko tidak konsisten untuk bahan uji (lihat `docs/QA_TEST_PLAN.md`).
