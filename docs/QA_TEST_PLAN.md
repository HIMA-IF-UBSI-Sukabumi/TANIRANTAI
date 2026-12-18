# QA Test Plan — TaniRantai

Dokumen matriks pengujian end-to-end untuk issue **QA-04 (#20)**. Dijalankan pada **QA-06 (#22)** sebelum finalisasi aplikasi.

## 1. Cakupan

Platform pre-order pertanian B2B dengan empat role aplikasi: `admin`, `buyer`, `farmer`, `gapoktan_admin`. Registrasi publik tersedia untuk buyer, farmer, dan gapoktan; admin login internal. Alur uang melewati escrow Xendit sampai dana dicairkan ke petani dan hub.

Tiga kelompok pengujian:

1. **RBAC** — akses lintas role pada `/admin`, `/buyer`, `/farmer`, `/gapoktan`.
2. **Happy path** — dari petani membuat listing sampai dana cair lewat scheduler 12 jam.
3. **Edge case** — batas kuota checkout, pembatalan hanya sebelum bayar, QC per order, dispute dalam 12 jam, auto-unverify Hub.

## 2. Persiapan

```bash
php artisan migrate:fresh --seed     # data uji
php artisan serve                    # server aplikasi
npm run dev                          # Vite (dibutuhkan untuk tampilan)
php artisan test                     # tes otomatis
```

Semua akun seeder memakai password `password`.

| Role | Email | Keterangan |
|---|---|---|
| admin | `admin@tanirantai.id` | Admin TaniRantai |
| gapoktan_admin | `hub@tanirantai.id` | Tani Makmur, verified, `dispute_rate` 2.50 |
| gapoktan_admin | `hub2@tanirantai.id` | Sari Tani Dieng, verified, `dispute_rate` 4.20 |
| gapoktan_admin | `hub3@tanirantai.id` | Harapan Jaya, **belum** verified |
| farmer | `petani@tanirantai.id` | Budi Santoso (hub Tani Makmur) |
| farmer | `petani2@tanirantai.id` | Siti Aminah (hub Tani Makmur) |
| farmer | `petani3@tanirantai.id` | Asep Sunandar (hub Sari Tani Dieng) |
| buyer | `buyer@tanirantai.id` | Kopi Nusantara |
| buyer | `buyer2@tanirantai.id` | Resto Sedap Rasa |
| buyer | `buyer3@tanirantai.id` | Katering Berkah Boga |

Data order seeder (`TR-20261202-xxxx`):

| Kode | Status | Catatan |
|---|---|---|
| 0001 | PRE_ORDERED | Tomat Servo 150 kg |
| 0002 | PENDING_PAYMENT | Cabai Keriting 50 kg |
| 0003 | HARVESTED | Buncis Kenya 60 kg |
| 0004 | QC_VERIFIED | Tomat Servo 100 kg |
| 0005 | IN_TRANSIT | Kentang Dieng 200 kg |
| 0006 | DELIVERED | Dikirim 3 jam lalu (dalam jendela 12 jam) |
| 0007 | COMPLETED | Dana sudah cair |
| 0008 | DISPUTED | Dispute `PENDING_REVIEW`, dikirim 5 jam lalu |
| 0009 | CANCELLED | Tanpa ledger |

Listing **Kubis Hijau** berstatus `FULLY_BOOKED` (stok 0).

## 3. Legenda

**Status** (kolom terakhir): `TODO` belum dijalankan, `PASS`, `FAIL`, `BLOCKED` (fitur belum tersedia).

**Fitur**: `Ada` sudah terimplementasi di kode, `Belum` skenario target yang menunggu fitur (isi kolom Catatan dengan issue terkait).

**Otomatis**: skenario sudah tercakup tes otomatis (`php artisan test`), tetap diverifikasi manual sekali di browser.

## 4. Tabel Test Case — RBAC

Pengalihan role salah: user diarahkan ke halaman utama role-nya sendiri.

| Role | Dashboard utama |
|---|---|
| admin | `/admin/disputes` |
| buyer | `/buyer/catalog` |
| farmer | `/farmer/dashboard` |
| gapoktan_admin | `/gapoktan/stock-incoming` |

| ID | Aktor | Langkah | Hasil yang diharapkan | Otomatis | Status |
|---|---|---|---|---|---|
| RBAC-01 | Guest | Buka `/admin/disputes` | Dialihkan ke `/login` | Ya | TODO |
| RBAC-02 | Guest | Buka `/buyer/catalog` | Dialihkan ke `/login` | Ya | TODO |
| RBAC-03 | Guest | Buka `/farmer/dashboard` | Dialihkan ke `/login` | Ya | TODO |
| RBAC-04 | Guest | Buka `/gapoktan/stock-incoming` | Dialihkan ke `/login` | Ya | TODO |
| RBAC-05 | Buyer | Buka `/admin/disputes` | Dialihkan ke `/buyer/catalog` | Ya | TODO |
| RBAC-06 | Buyer | Buka `/farmer/dashboard` | Dialihkan ke `/buyer/catalog` | Ya | TODO |
| RBAC-07 | Buyer | Buka `/gapoktan/stock-incoming` | Dialihkan ke `/buyer/catalog` | Ya | TODO |
| RBAC-08 | Farmer | Buka `/admin/disputes` | Dialihkan ke `/farmer/dashboard` | Ya | TODO |
| RBAC-09 | Farmer | Buka `/buyer/catalog` | Dialihkan ke `/farmer/dashboard` | Ya | TODO |
| RBAC-10 | Farmer | Buka `/gapoktan/stock-incoming` | Dialihkan ke `/farmer/dashboard` | Ya | TODO |
| RBAC-11 | Gapoktan | Buka `/admin/disputes` | Dialihkan ke `/gapoktan/stock-incoming` | Ya | TODO |
| RBAC-12 | Gapoktan | Buka `/buyer/catalog` | Dialihkan ke `/gapoktan/stock-incoming` | Ya | TODO |
| RBAC-13 | Gapoktan | Buka `/farmer/dashboard` | Dialihkan ke `/gapoktan/stock-incoming` | Ya | TODO |
| RBAC-14 | Admin | Buka `/buyer/catalog` | Dialihkan ke `/admin/disputes` | Ya | TODO |
| RBAC-15 | Admin | Buka `/farmer/dashboard` | Dialihkan ke `/admin/disputes` | Ya | TODO |
| RBAC-16 | Admin | Buka `/gapoktan/stock-incoming` | Dialihkan ke `/admin/disputes` | Ya | TODO |
| RBAC-17 | Admin | Buka `/admin/disputes`, `/admin/hub-verification`, `/admin/escrow-ledger` | Halaman tampil (200) | Ya | TODO |
| RBAC-18 | Buyer | Buka `/buyer/catalog`, `/buyer/orders`, `/buyer/history`, `/buyer/profile` | Halaman tampil (200) | Ya | TODO |
| RBAC-19 | Farmer | Buka `/farmer/dashboard`, `/farmer/listings/create`, `/farmer/orders`, `/farmer/payout-account` | Halaman tampil (200) | Ya | TODO |
| RBAC-20 | Gapoktan | Buka `/gapoktan/stock-incoming`, `/gapoktan/qc-inspection`, `/gapoktan/deliveries`, `/gapoktan/commission-report` | Halaman tampil (200) | Ya | TODO |
| RBAC-21 | Buyer | Kirim `POST /gapoktan/orders/{id}/qc` | Ditolak, dialihkan ke `/buyer/catalog`; tidak ada `HubQcReport` baru | Tidak | TODO |
| RBAC-22 | Farmer | Kirim `POST /buyer/pre-orders` | Ditolak, dialihkan ke `/farmer/dashboard`; tidak ada order baru | Tidak | TODO |
| RBAC-23 | Login | Masuk dengan tiap akun seeder | Langsung diarahkan ke dashboard role masing-masing | Tidak | TODO |
| RBAC-24 | Petani | Kirim `PUT /buyer/profile` | Ditolak, dialihkan ke `/farmer/dashboard`; tidak ada profil buyer baru | Ya | TODO |
| RBAC-25 | Buyer | Kirim `PATCH /admin/hubs/{hub}/verify` | Ditolak, dialihkan ke `/buyer/catalog`; `is_verified` tidak berubah | Ya | TODO |
| RBAC-26 | Buyer | Kirim `POST /admin/disputes/{dispute}/resolve` | Ditolak, dialihkan ke `/buyer/catalog`; sengketa tidak berubah | Tidak | TODO |

## 5. Tabel Test Case — Happy Path

Alur lengkap: petani membuat listing, buyer checkout dan membayar, petani setor, hub QC dan mengirim, barang diterima, dana cair lewat konfirmasi buyer atau scheduler 12 jam.

| ID | Aktor | Langkah | Hasil yang diharapkan | Fitur | Status |
|---|---|---|---|---|---|
| HP-01 | Petani | Login `petani@tanirantai.id`, buat listing (`POST /farmer/listings`) | Listing berstatus `ACTIVE`, `remaining_stock_kg` sama dengan total, harga B2B = harga petani + fee hub + fee platform | Ada | TODO |
| HP-02 | Buyer | Login `buyer@tanirantai.id`, buka `/buyer/catalog` | Listing `ACTIVE` dengan stok > 0 tampil; pencarian komoditas, petani, dan hub berfungsi | Ada | TODO |
| HP-03 | Buyer | Buat beberapa pre-order (`POST /buyer/pre-orders`) dari listing aktif dengan jumlah ≤ stok | Tiap order berstatus `PENDING_PAYMENT`, invoice dibuat, stok listing berkurang per order; tombol lanjut bayar membuka invoice di tab baru | Ada | TODO |
| HP-04 | Sistem | Callback Xendit `PAID` ke `POST /api/webhooks/xendit` dengan token valid | Order menjadi `PRE_ORDERED`, 3 ledger (`FARMER`, `GAPOKTAN`, `PLATFORM_FEE`) berstatus `HELD_IN_ESCROW` | Ada | TODO |
| HP-05 | Petani | `POST /farmer/orders/{order}/mark-harvested` | Order menjadi `HARVESTED` | Ada | TODO |
| HP-06 | Hub | `POST /gapoktan/orders/{order}/qc` dengan berat batch untuk order tersebut dan foto inspeksi | `HubQcReport` tersimpan untuk order itu (bukan total kuota listing), order menjadi `QC_VERIFIED` | Ada | TODO |
| HP-07 | Hub | `POST /gapoktan/orders/{order}/in-transit` | Order menjadi `IN_TRANSIT` | Ada | TODO |
| HP-08 | Hub | `POST /gapoktan/orders/{order}/deliver` dengan kurir, penerima, GPS, foto POD | `DeliveryProof` tersimpan, order `DELIVERED`, `delivered_at` terisi | Ada | TODO |
| HP-09 | Buyer | `POST /buyer/orders/{order}/confirm` pada order `DELIVERED` | Order `COMPLETED`, `completed_at` terisi; escrow Petani dan Hub dicairkan lewat Xendit (ledger `COMPLETED` dengan `xendit_disbursement_id`) | Ada | TODO |
| HP-10 | Scheduler | Jalankan `php artisan escrow:auto-release` saat `delivered_at` sudah lebih dari 12 jam dan tidak ada dispute | Order `COMPLETED`, `completed_at` terisi, ledger Petani dan Hub `COMPLETED` dengan `xendit_disbursement_id` dan `disbursed_at` | Ada | TODO |
| HP-11 | Admin | Buka `/admin/escrow-ledger` | Daftar ledger beserta kode order, nama penerima, dan rekening tampil; filter `?payout_status=` berfungsi | Ada | TODO |
| HP-12 | Admin | Buka `/admin/hubs`, verifikasi `hub3@` (`PATCH /admin/hubs/{hub}/verify`) | `is_verified` hub berubah menjadi true; hub yang belum verified tampil paling atas | Ada | TODO |
| HP-13 | Buyer | Isi profil bisnis lewat `PUT /buyer/profile` (nama usaha, kategori, alamat, koordinat, PIC) | Profil tersimpan; membuka `/buyer/profile` menampilkan data yang sama | Ada | TODO |
| HP-14 | Petani | Ubah lahan, komoditas, dan rekening lewat `PUT /farmer/account` | Data `FarmerProfile` berubah sesuai input | Ada | TODO |
| HP-15 | Hub | Ubah alamat dan rekening lewat `PUT /gapoktan/profile` | Data `GapoktanHub` berubah sesuai input | Ada | TODO |
| HP-16 | Buyer dan Admin | Buyer ajukan sengketa (`POST /buyer/orders/{order}/dispute`), admin putuskan (`POST /admin/disputes/{dispute}/resolve`) | Sengketa berstatus `RESOLVED_REFUND` atau `RESOLVED_REJECTED`, order `COMPLETED`, escrow disesuaikan lalu dicairkan, `dispute_rate` hub dihitung ulang | Ada | TODO |

Tip menguji HP-10 tanpa menunggu 12 jam: ubah `delivered_at` order uji menjadi 13 jam lalu lewat `php artisan tinker`, lalu jalankan command. Pencairan dan refund memanggil Xendit, jadi butuh `XENDIT_SECRET_KEY` sandbox di `.env` (atau fake di tes otomatis).

## 6. Tabel Test Case — Edge Case

| ID | Skenario | Langkah | Hasil yang diharapkan | Fitur | Status |
|---|---|---|---|---|---|
| EC-01 | Checkout melebihi kuota | Buyer checkout Tomat Servo (stok 350 kg) dengan 351 kg | Ditolak dengan pesan stok tidak mencukupi pada `quantity_kg`; order tidak dibuat; stok tidak berubah | Ada | TODO |
| EC-28 | Buyer membatalkan order setelah bayar | Buyer membatalkan order `PRE_ORDERED` | Ditolak; order berbayar tidak dapat dibatalkan sepihak dan dilanjutkan ke fulfillment/sengketa | Ada | TODO |
| EC-29 | Kanal pembayaran invoice | Buat invoice Xendit untuk checkout | Hanya kanal `QRIS`, `DANA`, `GOPAY`, `SHOPEEPAY`, `CARDS` tersedia | Ada | TODO |
| EC-02 | Checkout listing penuh | Buyer checkout Kubis Hijau (`FULLY_BOOKED`, stok 0) | Ditolak; tidak ada order baru | Ada | TODO |
| EC-03 | Checkout menghabiskan stok | Buyer checkout tepat sebesar sisa stok | Order dibuat, stok menjadi 0, listing berubah `FULLY_BOOKED` | Ada | TODO |
| EC-04 | Grade A kurang dari pesanan saat QC | Hub QC order 100 kg dengan Grade A 90 kg | Ditolak dengan pesan pada `grade_a_weight_kg`; `HubQcReport` tidak dibuat; status order tidak berubah | Ada | TODO |
| EC-05 | QC tanpa foto timbangan | Hub QC tanpa `qc_photo` | Ditolak validasi; tidak ada laporan | Ada | TODO |
| EC-06 | Pengiriman tanpa bukti | Hub `deliver` tanpa foto POD, atau latitude di luar -90..90 | Ditolak validasi; order tetap `IN_TRANSIT` | Ada | TODO |
| EC-07 | Webhook token salah | `POST /api/webhooks/xendit` dengan `x-callback-token` salah | Respons 403; order dan ledger tidak berubah | Ada (otomatis) | TODO |
| EC-08 | Webhook `PAID` berulang | Kirim callback `PAID` dua kali untuk order yang sama | Ledger tidak ganda; status tetap benar | Ada (otomatis) | TODO |
| EC-09 | Webhook bukan `PAID` | Kirim callback dengan status selain `PAID` | Diabaikan; order tidak berubah | Ada (otomatis) | TODO |
| EC-10 | Petani menyetor pesanan petani lain | Petani A memanggil `mark-harvested` untuk order milik petani B | Respons 403 | Ada | TODO |
| EC-11 | Setor di status yang salah | Petani `mark-harvested` untuk order bukan `PRE_ORDERED` | Ditolak dengan pesan error; status tidak berubah | Ada | TODO |
| EC-12 | Dispute di bawah 12 jam | Buyer mengajukan dispute (kategori, deskripsi, foto bukti) pada order `DELIVERED` yang dikirim 3 jam lalu (`0006`) | Dispute `PENDING_REVIEW` dibuat, order menjadi `DISPUTED`, dana tetap `HELD_IN_ESCROW` | Ada | TODO |
| EC-13 | Dispute lewat 12 jam | Buyer mengajukan dispute pada order `DELIVERED` yang dikirim lebih dari 12 jam lalu, atau pada order `COMPLETED` (`0007`) | Respons 409 (jendela 12 jam berakhir atau order tidak dapat disengketakan); tidak ada dispute baru | Ada | TODO |
| EC-14 | Auto-release mengabaikan order sengketa | Jalankan `escrow:auto-release` saat ada order `DISPUTED` (`0008`) | Order `DISPUTED` tidak dicairkan; ledger tetap `HELD_IN_ESCROW` | Ada | TODO |
| EC-15 | Auto-unverify hub | Admin memutuskan `RESOLVED_REFUND` sehingga `round((RESOLVED_REFUND disputes / delivered orders) * 100, 2)` melebihi 5.00%. Contoh: 1/19 = 5,26% | Tanpa minimum jumlah order, `is_verified=false` dan `verification_status=pending`; menu operasional terkunci sampai Admin verifikasi ulang | Ada | TODO |
| EC-16 | Hub pada/bawah ambang | Sengketa refund diputuskan dan `dispute_rate` tetap 5.00% atau kurang. Contoh: 1/20 = 5,00% | Aturan strict `> 5.00%` tidak meng-unverify Hub; sengketa ditolak tidak menambah pembilang, tetapi memicu hitung ulang | Ada | TODO |
| EC-17 | Dispute ganda | Buyer mengajukan dispute kedua untuk order yang sama | Respons 409; hanya satu dispute tersimpan | Ada | TODO |
| EC-18 | Dispute tidak valid | Ajukan dispute tanpa foto bukti, atau dengan `reason_category` di luar 4 kategori | Ditolak validasi; order tetap `DELIVERED` | Ada | TODO |
| EC-19 | Refund melebihi escrow | Admin memutuskan `RESOLVED_REFUND` dengan `refund_amount_buyer` sama atau lebih besar dari total escrow Petani dan Hub | Ditolak validasi pada `refund_amount_buyer`; ledger tidak berubah | Ada | TODO |
| EC-20 | Sengketa diputuskan dua kali | Admin memutuskan sengketa yang sudah diselesaikan dengan keputusan berbeda | Respons 409; keputusan pertama tetap | Ada | TODO |
| EC-21 | Konfirmasi di status yang salah | Buyer `confirm` pada order selain `DELIVERED` atau `COMPLETED` | Respons 409; status tidak berubah | Ada | TODO |
| EC-22 | Konfirmasi order buyer lain | Buyer A memanggil `confirm` atau `dispute` untuk order milik buyer B | Respons 404 | Ada | TODO |
| EC-23 | Profil buyer tidak valid | `PUT /buyer/profile` dengan `business_type` selain 5 kategori, latitude di luar -90..90, longitude di luar -180..180, atau `pic_name` kosong | Ditolak validasi per field; profil tidak berubah | Ada (otomatis) | TODO |
| EC-24 | Rekening bank tidak valid | `PUT /farmer/account` atau `PUT /gapoktan/profile` dengan `bank_code` di luar BCA, BRI, BNI, MANDIRI, BSI, CIMB | Ditolak validasi pada `bank_code`; data lama tetap | Ada (otomatis) | TODO |
| EC-25 | Hub belum terdaftar | Akun gapoktan tanpa data hub memanggil `PUT /gapoktan/profile` | Ditolak dengan pesan error; tidak ada data baru | Ada (otomatis) | TODO |
| EC-26 | Verifikasi hub oleh non-admin | Buyer memanggil `PATCH /admin/hubs/{hub}/verify` | Dialihkan ke `/buyer/catalog`; `is_verified` tidak berubah | Ada (otomatis) | TODO |
| EC-27 | Filter ledger tidak valid | `GET /admin/escrow-ledger?payout_status=BOGUS` | Ditolak validasi; daftar tidak tampil | Ada (otomatis) | TODO |

## 7. Catatan Temuan Awal

- **Data seeder order `0005`:** laporan QC memiliki Grade A 185 kg untuk pesanan 200 kg. Alur aplikasi (EC-04) menolak QC seperti itu, jadi data ini hanya mungkin ada lewat seeder. Pertimbangkan menyesuaikan seeder agar konsisten.
- **`dispute_rate` seeder:** angka 4,20 pada hub Sari Tani Dieng ditetapkan langsung. Saat ada sengketa diputuskan, aplikasi menghitung ulang dari data order, sehingga angka seeder tertimpa (lihat EC-15).
- **Frontend sudah tersambung ke endpoint nyata:** seluruh 20 halaman Inertia (termasuk 20 halaman domain di `resources/js/Pages/` yang dipetakan di `routes/web.php`) memiliki route dan data nyata dari controller; tidak ada halaman yang masih berupa placeholder `SectionPlaceholder`. Tombol verifikasi di `HubVerification` memanggil `POST /admin/hubs/{hub}/toggle-verification` (`resources/js/Pages/Admin/HubVerification.tsx:63-72`), sedangkan tombol simpan di `BusinessProfile` memanggil `PUT /buyer/profile` (`resources/js/Pages/Buyer/BusinessProfile.tsx:66-71`). Endpoint `PATCH /admin/hubs/{hub}/verify` juga tersedia sebagai jalur alternatif. Catatan tambahan: `Admin/EscrowLedger` melakukan filter di sisi klien meskipun controller mendukung `?payout_status=`.
- **Pencairan dan refund** memanggil layanan Xendit; pengujian manual membutuhkan kredensial sandbox.

## 8. Log Eksekusi (QA-06)

| Tanggal | Penguji | Ringkasan | Jumlah PASS | Jumlah FAIL | Bug dicatat |
|---|---|---|---|---|---|
| | | | | | |

Format laporan bug: ID skenario, langkah reproduksi, hasil aktual, hasil yang diharapkan, bukti (screenshot atau log).
