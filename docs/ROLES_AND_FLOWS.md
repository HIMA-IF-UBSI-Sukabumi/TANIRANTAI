# Peran, Alur, dan Arsitektur Bisnis TANIRANTAI

TANIRANTAI menghubungkan **Pembeli B2B**, **Petani**, dan **Hub Gapoktan** dalam alur pre-order hasil pertanian. Pembayaran buyer ditahan sebagai escrow sampai barang diterima atau sengketa selesai.

## Stack dan Peran

- **Backend:** Laravel 12 (PHP 8.5), Inertia.js v2, React 19, TypeScript, Vite, Tailwind CSS v4.
- **Data:** PostgreSQL; autentikasi berbasis sesi dengan middleware role.
- **Pembayaran:** Xendit (mode Sandbox untuk demo), untuk invoice, refund, dan disbursement.
- **Role aplikasi:** `buyer`, `farmer`, `gapoktan_admin`, `admin`. Registrasi publik hanya menyediakan tiga role pertama; admin masuk secara internal.

| Role | Halaman utama | Tanggung jawab |
|---|---|---|
| Admin | `/admin/disputes` | Verifikasi hub, menyelesaikan sengketa, memantau escrow |
| Hub Gapoktan | `/gapoktan/stock-incoming` | Menerima batch per order, QC, pengiriman/POD, komisi |
| Petani | `/farmer/dashboard` | Rekening pencairan, kuota panen, konfirmasi setor, payout |
| Pembeli B2B | `/buyer/catalog` | Profil usaha, pre-order, pembayaran, konfirmasi/pengaduan |

## Alur Demo End-to-End

### 1. Landing page dan simulasi split-pricing

Landing page menjelaskan nilai untuk Pembeli B2B, Petani, dan Gapoktan Hub. Simulator harga interaktif memperlihatkan komponen harga: **harga bersih petani (100%) + komisi sortir/logistik Hub (+10%) + biaya platform dan escrow (+5%) = harga jual B2B**.

### 2. Registrasi dan onboarding Hub

Registrasi publik (`/register`) menerima Pembeli B2B, Petani, atau Hub Gapoktan. Admin menggunakan login internal. Setelah mendaftar, Hub baru diarahkan untuk melengkapi profil berupa nama Hub, nama pengurus, alamat, koordinat GPS opsional, serta rekening payout.

Menu operasional **Stok Masuk**, **Inspeksi QC**, **Manajemen Pengiriman**, dan **Laporan Komisi** dilindungi middleware `gapoktan.verified` (EnsureGapokatanVerified). Sebelum Hub disetujui, menu menampilkan modal terkunci yang interaktif; profil Hub tetap dapat dilengkapi.

### 3. Admin memverifikasi Hub

Admin membuka **Verifikasi Hub** (`/admin/hub-verification`) dan memilih **Lihat Detail** untuk meninjau identitas, alamat/tautan koordinat, rekening payout, jumlah petani, status, dan catatan. Admin dapat memilih **Verifikasi**, **Tolak** dengan catatan, atau menonaktifkan Hub yang aktif. Hub yang ditolak/nonaktif dapat diajukan kembali untuk verifikasi.

### 4. Petani melengkapi akun dan menerbitkan panen

Petani mengisi **Rekening Pencairan** (`/farmer/payout-account`) sebelum membuat listing: detail bank, luas lahan, spesialisasi komoditas, dan Mitra Hub Gapoktan terverifikasi. Jarak ke Hub ditampilkan dalam kilometer bila koordinat tersedia.

Di `/farmer/listings/create`, Petani menerbitkan kuota total estimasi panen, misalnya 500 kg, beserta komoditas, tanggal panen, dan harga petani per kg. Kuota listing menjadi pasokan yang dapat dipesan beberapa kali.

### 5. Buyer mengatur profil, memilih katalog, dan membuat beberapa pre-order

Buyer melengkapi **Profil Bisnis** (`/buyer/profile`), termasuk alamat pengiriman dan koordinat GPS. Di **Katalog Panen** (`/buyer/catalog`), Buyer dapat membuat beberapa pre-order dari listing aktif. Checkout membuat order `PENDING_PAYMENT`, mengurangi sisa kuota secara terkunci, dan membuka invoice Xendit lewat tombol **Lanjut Bayar via Xendit** di tab baru (`target="_blank"`). Pembayaran yang dikonfirmasi webhook Xendit mengubah order menjadi `PRE_ORDERED` dan mencatat alokasi escrow.

Invoice hanya menawarkan kanal yang mendukung refund otomatis: **QRIS, DANA, GOPAY, SHOPEEPAY, dan CARDS**. Buyer hanya boleh membatalkan order berstatus `PENDING_PAYMENT`; pembatalan mengembalikan kuota. Order yang sudah dibayar tidak dapat dibatalkan sepihak, untuk melindungi pasokan dan modal kerja Petani. Order berbayar dilanjutkan ke pemenuhan atau penyelesaian sengketa.

### 6. Petani mengonfirmasi panen dan setor ke Hub

Petani membuka **Pesanan Masuk** (`/farmer/orders`) dan memilih **Konfirmasi Setor** untuk order berbayar (`PRE_ORDERED`). Dalam MVP/demo, konfirmasi setor fleksibel dan tidak dibatasi kalender. Rencana produksi adalah menerapkan jendela panen H-7 sebelum tanggal estimasi panen.

### 7. Hub melakukan QC, pengiriman, dan POD untuk tiap order

**Stok Masuk** (`/gapoktan/stock-incoming`) dan **Inspeksi QC** (`/gapoktan/qc-inspection`) bekerja per order. Batch yang ditimbang adalah batch untuk order tersebut; berat bruto mencerminkan jumlah aktual batch yang disetor, bukan keseluruhan kuota listing. Hub menyimpan QC beserta foto inspeksi nyata, lalu order menjadi `QC_VERIFIED`.

Hub mengelola pengiriman di `/gapoktan/deliveries`, mengirim order, dan mengunggah foto Proof of Delivery (POD). Setelah POD disimpan, order berstatus `DELIVERED` dan waktu pengiriman memulai jendela pemeriksaan Buyer selama 12 jam.

### 8. Buyer memeriksa barang atau mengajukan komplain

Dalam 12 jam setelah `DELIVERED`, Buyer dapat **Konfirmasi Barang Sesuai** atau **Ajukan Komplain** dengan alasan dan foto bukti. Jika tidak ada tindakan sampai jendela berakhir, scheduler auto-release menyelesaikan order dan melepaskan escrow ke Petani dan Hub.

### 9. Admin memutuskan sengketa dan moderasi Hub

Di **Resolusi Sengketa** (`/admin/disputes`), Admin membandingkan foto QC dengan bukti komplain. Admin memilih **Partial Refund** (maksimum 50%, memicu refund Xendit) atau **Tolak Komplain** (payout penuh kepada Petani dan Hub). Refund yang diputuskan mengurangi bagian escrow Petani/Hub secara proporsional sebelum sisa payout diproses.

`dispute_rate` dihitung sebagai `round((jumlah sengketa RESOLVED_REFUND / jumlah order terkirim) * 100, 2)`. Komplain yang ditolak tidak masuk pembilang, tetapi penyelesaiannya tetap memicu penghitungan ulang. Tanpa syarat minimum jumlah order, nilai **lebih dari 5.00%** otomatis mengatur `is_verified = false` dan `verification_status = 'pending'`, sehingga menu operasional Hub terkunci sampai Admin meninjau dan memverifikasi kembali. Mengaktifkan kembali Hub tidak menghapus `dispute_rate`; nilainya tetap menjadi rekam historis sampai dihitung ulang.

### 10. Transparansi finansial

| Role | Halaman | Rincian |
|---|---|---|
| Petani | **Riwayat Payout** (`/farmer/payouts`) | Detail bruto, potongan refund, payout bersih, bank, referensi/status Xendit |
| Hub | **Laporan Komisi** (`/gapoktan/commission-report`) | Detail komisi bruto, potongan refund, komisi bersih, status |
| Admin | **Buku Besar Escrow** (`/admin/escrow-ledger`) | Status `HELD_IN_ESCROW`, `PROCESSING`, `COMPLETED`, `FAILED` |
| Buyer | **Pesanan Saya** (`/buyer/orders`) | Detail invoice, nilai refund, dan status order |

Payout berstatus `PROCESSING` berarti instruksi disbursement sedang diproses Xendit. Status berubah menjadi `COMPLETED` setelah webhook settlement Xendit mengonfirmasi pencairan.

## Q&A / Arsitektur Bisnis

**Bagaimana auto-moderasi Hub bekerja?** `dispute_rate = round((RESOLVED_REFUND disputes / delivered orders) * 100, 2)`. Nilai strict `> 5.00%` tanpa minimum order otomatis mengubah `is_verified` menjadi false dan status verifikasi menjadi pending. Komplain ditolak tidak menaikkan pembilang, namun tetap memicu hitung ulang.

**QC dilakukan untuk semua kuota panen sekaligus?** Tidak. QC, berat bruto, dan foto dicatat per order/batch yang disetor. Kuota listing adalah total estimasi pasokan yang bisa dipesan dalam beberapa order.

**Kapan Buyer dapat membatalkan, dan kanal pembayaran apa yang tersedia?** Pembatalan hanya saat `PENDING_PAYMENT`. Order yang sudah dibayar harus dipenuhi atau diselesaikan lewat sengketa. Xendit dibatasi ke QRIS, DANA, GOPAY, SHOPEEPAY, dan CARDS agar refund otomatis didukung.

**Apa beda `PROCESSING` dan `COMPLETED` pada payout?** `PROCESSING` menandakan Xendit sedang memproses disbursement; webhook settlement yang mengonfirmasi payout mengubahnya ke `COMPLETED`.

**Apakah konfirmasi setor Petani dibatasi H-7?** Belum pada MVP/demo; prosesnya fleksibel. Jendela H-7 sebelum estimasi panen adalah peningkatan yang direncanakan untuk produksi.

## Catatan Demo

- Xendit berjalan dalam mode Sandbox; checkout, webhook, refund, dan payout end-to-end memerlukan konfigurasi `XENDIT_SECRET_KEY` dan `XENDIT_WEBHOOK_TOKEN`.
- Order dapat berstatus `PENDING_PAYMENT`, `PRE_ORDERED`, `HARVESTED`, `QC_VERIFIED`, `IN_TRANSIT`, `DELIVERED`, `DISPUTED`, `COMPLETED`, atau `CANCELLED`.
- Auto-release escrow berjalan melalui command terjadwal `escrow:auto-release` untuk order `DELIVERED` tanpa sengketa setelah 12 jam.
- Detail setup lokal dan akun demo tersedia di [README](../README.md); matriks skenario QA tersedia di [QA_TEST_PLAN.md](QA_TEST_PLAN.md).
