# Siaga Air — Bantuan Air Bersih Provinsi Bali

Aplikasi web pelaporan dan penyaluran bantuan air bersih untuk
**9 kabupaten/kota di Provinsi Bali** (Badung, Bangli, Buleleng,
Gianyar, Jembrana, Karangasem, Klungkung, Tabanan, Kota Denpasar).
Dibuat untuk tugas **UAS PBO**, **tanpa framework**: HTML, CSS, dan
JavaScript vanilla di frontend, PHP vanilla (OOP) + MySQL di backend.

Bahasa desain mengikuti dashboard CRM modern ala Ronas IT: latar
off-white hangat `#F7F7F1`, kartu putih radius 16–20px border hairline
tanpa shadow, tombol primer hitam, aksen teal air (`#0E6E6E`) hemat.
Tipografi Plus Jakarta Sans (judul/angka) + Inter (UI) + JetBrains
Mono (ID laporan). Shell sidebar putih bergrup menu, topbar pencarian
pill, kartu KPI, grafik batang berarsir, gauge tick, line chart,
board kanban per status, mode gelap, pencarian global (`/`).

## Peran & lingkup wilayah

- **Pelapor desa/kelurahan** — 27 akun awal (3 desa/kelurahan per
  kabupaten/kota). Membuat, mengubah, dan membatalkan laporan
  desanya sendiri; kabupaten/desa pada form **terkunci dari akun**,
  tidak bisa mengaku desa lain.
- **Petugas wilayah** — 9 akun awal, 1 per kabupaten/kota
  (`petugas.<wilayah>@siagaair.id`). Verifikasi, distribusi, dasbor,
  dan rekap **hanya laporan kabupaten/kotanya** (ditegakkan di server
  dan UI).
- **Admin** — 1 akun (`admin@siagaair.id`). Dasbor ringkasan se-Bali,
  **Kelola pengguna** (tambah/ubah akun pelapor/petugas/admin,
  aktif/nonaktif, reset kata sandi), dan rekap semua wilayah.
  Admin tidak ikut verifikasi/distribusi; itu tugas petugas wilayah.

**Registrasi publik ditutup.** Akun dibuat oleh admin; halaman
`#/daftar` berisi info cara mendapatkan akun. Akun nonaktif tidak
bisa masuk. Password awal tiap akun ada di daftar akun terpisah
**di luar repo** (tidak ditulis di sini), tersimpan di MySQL sebagai
hash bcrypt, dan wajib diganti setelah login pertama.

## Fitur

- **Pelapor**: Laporan saya (KPI, saring status, cari, urut,
  Tabel/Board), Buat laporan (kabupaten/desa terkunci, kalkulator
  estimasi kebutuhan, unggah foto), ubah/batalkan laporan Menunggu,
  detail + timeline + cetak.
- **Petugas**: Dasbor wilayah (hero air tersalurkan, KPI, grafik,
  ringkasan per kabupaten/kota, antrean prioritas skor 0–12),
  Verifikasi (setujui/tolak wajib alasan), Distribusi + stok tangki,
  Rekap saringan tanggal/kabupaten/desa + CSV + cetak.
- **Admin**: Dasbor Bali (total per kabupaten/kota, status, air
  tersalurkan), Kelola pengguna (cari/filter peran+wilayah, tambah,
  ubah, aktif/nonaktif, reset sandi), Rekap se-Bali.
- Umum: notifikasi, pencarian global sesuai batas peran/wilayah,
  mode gelap, bantuan/FAQ, profil + ganti kata sandi.

Data contoh: 26 laporan SA-002–SA-027 tersebar di 9 kabupaten/kota
(8 Menunggu, 6 Disetujui, 4 Ditangani, 8 Selesai); penyaluran selesai
SA-016 + SA-018 = **6.500 liter** untuk **19 keluarga**; SA-026
terjadwal 10 Des 2026 (1.800 L, belum dihitung tersalurkan).
Skor prioritas SA-027 = **8/12** (Tinggi).

## Dua mode data (terdeteksi otomatis)

Frontend memanggil `api/health.php` saat halaman dimuat:

- **Mode API (Laragon / InfinityFree)** — health sukses: data dibaca
  dan ditulis ke **MySQL** lewat `api/` dengan sesi PHP, terfilter
  peran + wilayah. Indikator: **"Terhubung ke MySQL"**.
- **Mode lokal (GitHub Pages)** — health gagal (hosting statis):
  data di **localStorage** browser (kunci `siaga_air_db_v4`) dengan
  seed akun/laporan yang sama. Indikator: **"Mode demo lokal"**.
  Catatan: password seed tidak ada plaintext di repo — `js/data.js`
  hanya menyimpan hash SHA-256 (`passwordHash`) dan daftar password
  awal disimpan terpisah di luar repo. Hash tanpa salt di mode demo
  browser hanya mencegah password terbaca langsung, bukan pengganti
  keamanan server; jangan pakai password yang sama untuk hal penting,
  dan ganti password awal setelah login pertama.

## Deploy online + database: InfinityFree

1. Daftar InfinityFree, buat akun hosting + subdomain, lalu di panel
   buat **database MySQL** baru. Catat dari panel MySQL: hostname
   (bukan `localhost`, mis. `sqlXXX.infinityfree.com`), nama database
   berprefix (mis. `if0_12345678_siaga_air`), username berprefix, dan
   password database.
2. Isi kredensial itu ke `api/config.php` (`DB_HOST`, `DB_NAME`,
   `DB_USER`, `DB_PASS`). File hasil edit ini **jangan** di-commit
   dengan password asli ke repo publik.
3. Upload isi folder proyek ke **`htdocs/`** lewat File Manager/FTP
   (`index.html`, `css/`, `js/`, `api/`, `app/`, `database/`).
   Batas InfinityFree gratis: file HTML/PHP/JS maks **1 MB** per file
   (file proyek ini di bawah itu) dan ±50.000 hits/hari.
4. Buka phpMyAdmin dari panel, pilih database yang dibuat, tab
   **Import**, pilih `database/schema.sql`. Karena database sudah
   dibuatkan panel, **hapus dua baris `CREATE DATABASE`/`USE`** di
   awal file sebelum import (atau import lalu abaikan error baris itu
   bila tabel tetap terbentuk — cara aman: hapus dulu).
   Database lama yang sudah terimport skema sebelumnya: import
   `database/migrasi-bali.sql` sekali saja, laporan lama tidak dihapus.
5. Buka subdomain: indikator harus **"Terhubung ke MySQL"**. Masuk
   sebagai admin, ganti password awal, lalu bagikan akun pelapor/
   petugas dari daftar akun terpisah.
6. Jaga akun tetap aktif: hosting gratis bisa menonaktifkan akun yang
   sepi pengunjung ±30 hari; buka situsnya berkala sebelum presentasi.

## Setup lokal Laragon + phpMyAdmin

1. Salin folder ke `C:\laragon\www\uas-pbo`, Laragon **Start All**.
2. phpMyAdmin → **Import** → `database/schema.sql`
   (database `siaga_air` + 37 akun awal + 26 laporan dibuat otomatis).
   Database lama: import `database/migrasi-bali.sql` sekali.
3. Buka `http://uas-pbo.test`, pastikan indikator
   **"Terhubung ke MySQL"**.
4. Demo pembuktian: masuk pelapor desa → buat laporan → baris baru
   muncul di tabel `laporan` phpMyAdmin dengan kabupaten/desa akun;
   masuk petugas kabupaten itu → verifikasi → status + `notifikasi`
   berubah; petugas kabupaten lain tidak melihat laporan itu;
   masuk admin → Kelola pengguna + dasbor per kabupaten/kota.

Troubleshooting: indikator masih mode lokal → cek Apache/MySQL
menyala, folder di `C:\laragon\www\uas-pbo`, schema terimpor, lalu
buka `api/health.php` dan baca pesan `error`-nya. Konfigurasi bawaan
Laragon di `api/config.php`: host `localhost`, database `siaga_air`,
user `root`, password kosong.

## Endpoint API (PHP OOP + PDO)

Semua endpoint data wajib sesi login; guard peran/wilayah ditegakkan
di server (403 bila melanggar). Perubahan status menulis
`riwayat_status` + `notifikasi` dalam satu transaksi.

| Metode | Endpoint | Fungsi |
|---|---|---|
| GET | `api/health.php` | Deteksi mode + statistik/tren |
| GET/POST | `api/auth.php` | Sesi; `{aksi:"masuk"/"keluar"/"profil"/"ganti_sandi"}` (`daftar` ditolak 403) |
| GET | `api/bootstrap.php` | Muatan awal terfilter peran+wilayah (+ daftar pengguna untuk admin) |
| GET/POST/PATCH/PUT | `api/laporan.php` | Daftar/detail/buat (kabupaten+desa terkunci akun)/verifikasi/batal/ubah |
| GET/POST/PATCH/PUT/DELETE | `api/distribusi.php` | Penyaluran + stok, khusus petugas wilayah laporan |
| GET/PATCH | `api/notifikasi.php` | Notifikasi user sesi, tandai dibaca |
| GET/POST/PUT/PATCH | `api/admin.php` | Kelola pengguna, khusus admin (tambah/ubah/aktif/reset sandi) |

### Struktur OOP (konsep PBO)

`api/*.php` hanya pembungkus tipis; logika endpoint hidup di class
controller `app/Controllers/`:

- **Abstraksi** — abstract class `ApiController` dengan kontrak
  `abstract public function handle(): void;`
- **Inheritance** — `AuthController`, `BootstrapController`,
  `HealthController`, `LaporanController`, `DistribusiController`,
  `NotifikasiController`, `AdminController` mewarisi `ApiController`.
- **Polymorphism** — tiap controller meng-override `handle()`.
- **Enkapsulasi** — `DatabaseConnection`, `JsonResponse`,
  `JsonRequest` di `api/config.php` dengan properti/method terenkapsulasi;
  fungsi pembantu lama dipertahankan sebagai adapter.

Detail di `OOP-REFACTOR.md`.

## Struktur folder

```
uas-pbo/
├── index.html
├── css/style.css
├── js/data.js            # seed Bali (37 akun, 26 laporan), statistik, skor
├── js/app.js             # routing hash, layar pelapor/petugas/admin
├── api/                  # pembungkus endpoint + config.php
├── app/Controllers/      # ApiController + 7 controller turunan
├── database/
│   ├── schema.sql        # fresh import (Laragon/InfinityFree)
│   └── migrasi-bali.sql  # migrasi database lama, sekali jalan
├── OOP-REFACTOR.md
└── README.md
```

Data pada aplikasi ini adalah **data simulasi** untuk keperluan tugas.
