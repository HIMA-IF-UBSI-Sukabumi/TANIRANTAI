# TANIRANTAI

<p align="center">
  <img src="public/Logo-Tani-Rantai.jpeg" alt="Logo TaniRantai" width="180">
</p>

Platform **B2B pre-order hasil pertanian** yang menghubungkan petani, Gapoktan (hub), buyer B2B, dan admin dalam satu alur terintegrasi.

## Ringkasan & Nilai Utama

- **Harga transparan** — harga B2B dipecah jelas: harga petani + biaya hub + biaya platform.
- **Stok terkunci saat checkout** — kuota panen dipotong atomik untuk mencegah overselling.
- **Pembayaran aman (escrow)** — dana buyer ditahan lalu dicairkan ke petani & hub setelah pengiriman terverifikasi.
- **Mutu & pengiriman teraudit** — QC berbasis grade/foto timbangan dan Proof of Delivery (foto + GPS).
- **Sengketa terkendali** — jendela komplain 12 jam pasca-delivery; keputusan admin memicu refund/pencairan sesuai aturan.
- **Tata kelola hub** — verifikasi admin dan auto-suspend hub bila tingkat sengketa refund > 5%.

## Alur Demo

Landing page memperkenalkan manfaat untuk Pembeli B2B, Petani, dan Gapoktan Hub serta simulator harga: harga bersih Petani (100%) + komisi sortir/logistik Hub (+10%) + biaya platform dan escrow (+5%). Setelah registrasi dan verifikasi Hub, Petani melengkapi rekening pencairan dan menerbitkan kuota panen; Buyer mengatur profil bisnis, memilih beberapa listing, lalu membayar melalui invoice Xendit. Hub menerima setoran, menjalankan QC per order, mengirim barang, dan mengunggah POD. Buyer mengonfirmasi penerimaan atau mengajukan komplain dalam 12 jam; escrow kemudian dilepas atau diselesaikan oleh Admin.

**Aturan transaksi:** order hanya dapat dibatalkan Buyer saat `PENDING_PAYMENT`. Invoice menggunakan kanal refund-capable Xendit: QRIS, DANA, GOPAY, SHOPEEPAY, dan CARDS. Order yang telah dibayar harus melalui pemenuhan atau penyelesaian sengketa.

## URL Demo

**URL Demo:** _https://tanirantai.himaifubsismi.or.id/_

## Akun Demo

| Role | Email | Password |
|---|---|---|
| Admin | `admin@tanirantai.id` | `password` |
| Gapoktan Hub | `hub@tanirantai.id` | `password` |
| Petani | `petani@tanirantai.id` | `password` |
| Buyer | `buyer@tanirantai.id` | `password` |

Akun tambahan: `hub2`/`hub3`, `petani2`/`petani3`, `buyer2`/`buyer3` (pola email sama, password `password`).

## Catatan Demo

- Pembayaran menggunakan **Xendit mode Sandbox** (belum production). Isi `XENDIT_SECRET_KEY` dan `XENDIT_WEBHOOK_TOKEN` pada `.env` untuk uji checkout/webhook/pencairan/refund end-to-end.
- Data seeded mencakup berbagai status order untuk demo: `PENDING_PAYMENT`, `PRE_ORDERED`, `HARVESTED`, `QC_VERIFIED`, `IN_TRANSIT`, `DELIVERED`, `DISPUTED`, `COMPLETED`, `CANCELLED`.
- Data deployment demo yang diuji menampilkan **10 Batch Aktif** di katalog buyer (contoh: Wortel, Wortel Brastagi, Tomat, Buncis Kenya) dengan contoh kode order `TR-20261202-0008` dan `TR-20261202-0009`. Angka katalog mengikuti data deployment, bukan jumlah seeder lokal.
- Seluruh 20 halaman Inertia terhubung ke route dan data nyata (bukan placeholder).

## Quick Start

Prasyarat: Docker + Docker Compose. Gunakan `make` (Linux/macOS) atau `.\dev.ps1` (Windows PowerShell).

Linux / macOS:
```bash
cp .env.example .env
make setup
make up
```

Windows PowerShell:
```powershell
Copy-Item .env.example .env
.\dev.ps1 setup
.\dev.ps1 up
```

Aplikasi: `http://localhost:8000` · Adminer: `http://localhost:8080`

`setup` menyiapkan `.env` (jika belum ada), build container, install dependensi, generate app key, link storage, lalu migrasi + seed. `up` menyalakan container dan Vite dev server.

### Perintah Makefile

```text
make setup        Buat .env, build container, install deps, migrate --seed
make up           Nyalakan container & Vite dev server (alias: make serve)
make ps           Status container
make down         Hentikan container (volume DB tetap)
make db-up        Nyalakan PostgreSQL & Adminer saja
make db-down      Hentikan PostgreSQL & Adminer
make migrate      Jalankan migrasi
make db-fresh     Migrasi ulang, bersihkan cache, seed ulang
make shell        Shell ke container aplikasi
make db-cli       psql ke PostgreSQL
make schedule-run Jalankan scheduler (auto-release escrow) manual
make logs         Ikuti log container
```

### Perintah PowerShell

```powershell
.\dev.ps1 setup
.\dev.ps1 up          # alias: serve
.\dev.ps1 ps
.\dev.ps1 down
.\dev.ps1 db-up
.\dev.ps1 db-down
.\dev.ps1 migrate
.\dev.ps1 db-fresh
.\dev.ps1 shell
.\dev.ps1 db-cli
.\dev.ps1 schedule-run
.\dev.ps1 logs
.\dev.ps1 help
```

## Dokumentasi

- [Peran, Alur & Q&A Arsitektur Bisnis](docs/ROLES_AND_FLOWS.md) — alur demo lengkap, detail bisnis per role, escrow, sengketa, payout, dan moderasi Hub.
- [Rencana & Hasil QA](docs/QA_TEST_PLAN.md) — skenario uji, edge case, dan log eksekusi.
