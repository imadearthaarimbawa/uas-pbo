# Siaga Air — Bantuan Air Bersih Desa Ban

Aplikasi web pelaporan dan penyaluran bantuan air bersih untuk warga
**Desa Ban, Kubu, Karangasem, Bali**. Dibuat untuk tugas **UAS PBO**
berdasarkan desain Figma, **tanpa framework**: hanya HTML, CSS, dan
JavaScript vanilla (plus PHP vanilla + MySQL untuk versi lokal Laragon).

Warga bisa melaporkan kebutuhan air bersih, petugas memverifikasi laporan
dengan rekomendasi skor prioritas, mencatat penyaluran, dan melihat
rekapitulasi.

Bahasa desainnya mengikuti dashboard CRM modern ala Ronas IT: latar
off-white hangat `#F7F7F1`, kartu putih radius 16–20px dengan border
hairline `#E7E4DE` tanpa shadow, tombol primer hitam, dan satu aksen teal
air (`#0E6E6E`) yang dipakai hemat untuk hero card, grafik, dan indikator
aktif. Tipografinya Plus Jakarta Sans untuk judul dan angka besar,
Inter untuk teks antarmuka, JetBrains Mono hanya untuk ID laporan.
Shell-nya sidebar putih bergrup menu dengan daftar petugas posko
(avatar + titik presence), topbar pencarian pill + blok user, kartu KPI
berlabel abu dengan delta, grafik batang berpasangan hitam + teal
berarsir, gauge tick setengah lingkaran, line chart berfade, board
kanban laporan per status (toggle Tabel/Board di Laporan saya dan
Verifikasi), peta skematik dusun Desa Ban yang bisa diklik untuk
menyaring, mode gelap charcoal hangat, pencarian global (tombol `/`),
notifikasi, dan tampilan mobile dengan tab menu yang bisa digeser.

## Fitur

**Umum**

- Pencarian global di topbar (ID laporan, nama pelapor, dusun/wilayah)
  dengan hasil dropdown; tombol `/` untuk fokus, Enter membuka hasil pertama
- Notifikasi (lonceng + badge belum dibaca): terbentuk saat
  status laporan berubah, bisa ditandai semua dibaca
- Mode gelap/terang tersimpan, halaman bantuan/FAQ + alur penanganan,
  profil (ubah nama/telepon, ganti kata sandi), reset data demo,
  halaman 404 yang rapi, dialog konfirmasi dan toast konsisten

**Ruang Warga**

- Daftar akun & masuk (ada tombol isi akun demo)
- **Laporan saya** — hero card penyaluran berjalan, kartu KPI, pencarian
  teks, saringan status berbentuk segmented tabs, urutan
  terbaru/terlama/kebutuhan terbesar, dan toggle tampilan **Tabel/Board**
  (kanban per status); status Menunggu, Disetujui, Ditangani, Selesai,
  Ditolak, Dibatalkan
- **Buat laporan** — kalkulator estimasi kebutuhan (anggota per keluarga x
  keluarga terdampak x liter/orang/hari, patokan 20 L) yang mengisi field
  kebutuhan, unggah foto kondisi (diperkecil otomatis, tampil di detail),
  ID `SA-xxx` otomatis
- **Ubah / batalkan laporan** yang masih Menunggu (dengan konfirmasi;
  statistik menyesuaikan)
- **Detail laporan** — rincian, foto, timeline riwayat penanganan, cetak
  ringkasan (stylesheet print), tautan telepon/WhatsApp posko

**Ruang Petugas**

- **Dasbor** — hero card teal total air disalurkan, kartu KPI berdelta,
  baris analitik 3 kartu (batang berpasangan hitam + teal berarsir,
  gauge tick penyelesaian, line chart volume air berfade), donat
  komposisi status, **peta skematik dusun** Desa Ban yang bisa diklik
  untuk menyaring, antrean prioritas terurut skor, jadwal tangki terdekat
- **Verifikasi** — saringan semua/menunggu/sudah diputuskan, toggle
  **Tabel/Board** kanban per status, antrean urut skor prioritas 0–12
  dengan gauge skor, panel detail termasuk foto dan keterangan,
  **Rekomendasi prioritas**, Tolak/Setujui (menolak wajib alasan),
  riwayat keputusan terakhir
- **Distribusi** — gauge **stok tangki** (kapasitas 20.000 L, sisa
  berkurang saat realisasi, bisa isi ulang), jadwal mendatang dengan
  tombol *Tandai selesai*, ubah/hapus catatan penyaluran, form catat
  penyaluran Terjadwal/Selesai (rencana dan realisasi dipisahkan)
- **Rekapitulasi** — saringan rentang tanggal dari–sampai + wilayah +
  dusun, grafik batang volume per dusun, unduh CSV sesuai saringan,
  cetak rekap. Rekap hanya mencakup penyaluran berstatus **Selesai**

Semua statistik dihitung dari data, bukan angka tempelan. Data contoh awal
sesuai desain Figma: 26 laporan SA-002–SA-027 (8 Menunggu, 6 Disetujui,
4 Ditangani, 8 Selesai); penyaluran selesai SA-016 (2.500 L) + SA-018
(4.000 L) = **6.500 liter** untuk **19 keluarga penerima**, dan SA-026
terjadwal 10 Des 2026 sebesar 1.800 liter (belum dihitung tersalurkan).
Contoh skor prioritas: SA-027 = **8/12** (ketersediaan air 5 poin +
keluarga terdampak 3 poin + lama menunggu 0 poin, prioritas **Tinggi**).

## Akun demo

| Peran   | Email                 | Kata sandi   |
|---------|-----------------------|--------------|
| Warga   | `warga@siagaair.id`   | `warga123`   |
| Petugas | `petugas@siagaair.id` | `petugas123` |

Di halaman masuk ada tombol untuk mengisi akun demo otomatis. Tombol
**Reset data demo** hanya bekerja di mode demo lokal (GitHub Pages);
di mode MySQL, kembalikan data awal dengan mengimpor ulang
`database/schema.sql` lewat phpMyAdmin.

## Dua mode data (terdeteksi otomatis)

Saat halaman dimuat, frontend memanggil `api/health.php`:

- **Mode API (Laragon)** — health sukses (MySQL menyala dan schema sudah
  diimpor): semua data dibaca/ditulis ke **MySQL `siaga_air`** lewat
  `fetch()` ke folder `api/` dengan sesi login PHP. Indikator di sidebar
  dan halaman masuk berbunyi **"Terhubung ke MySQL (Laragon)"**.
- **Mode demo lokal (GitHub Pages)** — health gagal (hosting statis tidak
  menjalankan PHP): data tersimpan di **localStorage** browser, indikator
  berbunyi **"Mode demo lokal (browser)"**. Semua fitur tetap jalan,
  tetapi data hanya ada di browser masing-masing pengunjung.

Jadi UI yang sama benar-benar terhubung ke database saat berjalan di
Laragon, dan tetap bisa didemokan online tanpa server.

## Cara menjalankan online (GitHub Pages)

Situs ini di-deploy sebagai situs statis di GitHub Pages dari branch `main`:

1. Di GitHub buka repo ini → **Settings → Pages**.
2. Pada **Build and deployment → Source**, pilih **Deploy from a branch**.
3. Branch: `main`, folder: `/ (root)`, lalu **Save**.
4. Tunggu ±1 menit. Situs online di
   `https://imadearthaarimbawa.github.io/uas-pbo/` dan otomatis ter-update
   setiap ada push baru ke `main`.

Routing memakai hash (`#/masuk`, `#/laporan-saya`, `#/dasbor`, dst) supaya
semua halaman jalan di GitHub Pages tanpa konfigurasi server.

> **Penting soal database:** GitHub Pages hanya melayani file statis —
> PHP dan MySQL **tidak bisa berjalan** di sana. Karena itu versi online
> menyimpan data di **localStorage browser** masing-masing pengunjung
> (data contoh dimuat saat pertama kali dibuka). Folder `api/` dan
> `database/` dipakai untuk versi lokal Laragon di bawah.

## Cara setup lokal dengan Laragon + phpMyAdmin

Versi lokal memakai MySQL sungguhan lewat API PHP vanilla (PDO):
frontend mendeteksi `api/health.php`, lalu masuk/daftar, buat/edit/batal
laporan, verifikasi, distribusi, stok tangki, notifikasi, profil, dan
ganti kata sandi semuanya memanggil endpoint `api/` dan mengubah tabel
MySQL. Sesi login memakai cookie sesi PHP; endpoint petugas menolak
sesi warga (403) dan warga hanya bisa mengakses laporannya sendiri.

1. **Salin folder** proyek ini ke `C:\laragon\www\uas-pbo`
   (sehingga ada `C:\laragon\www\uas-pbo\index.html`, `api\`, `database\`, dst).
2. Buka **Laragon**, klik **Start All** (Apache + MySQL menyala).
3. Buka **phpMyAdmin** dari Laragon (tombol *Database*), atau lewat browser
   ke `http://localhost/phpmyadmin`.
4. Di phpMyAdmin, klik tab **Import**, pilih file
   `C:\laragon\www\uas-pbo\database\schema.sql`, lalu klik **Import/Go**.
   Database **`siaga_air`** beserta tabel `users`, `laporan` (termasuk kolom
   `foto`), `distribusi`, `riwayat_status`, `notifikasi`, `stok_tangki`
   dan data contohnya akan dibuat otomatis
   (akun demo sama seperti tabel di atas, password tersimpan sebagai
   hash bcrypt).
5. Buka websitenya di browser: **`http://uas-pbo.test`**
   (Laragon membuat virtual host otomatis dari nama folder) atau
   `http://localhost/uas-pbo`.
6. Pastikan indikator di halaman masuk/sidebar berbunyi
   **"Terhubung ke MySQL (Laragon) · database siaga_air"**. Itu tanda
   frontend sedang memakai database, bukan localStorage.
7. (Opsional) Cek endpoint health: buka
   `http://uas-pbo.test/api/health.php` — harus menjawab JSON
   `{"ok":true,"mode":"api","database":"siaga_air",...}`.
   Endpoint data lain butuh sesi login, jadi membuka
   `api/laporan.php` langsung di tab baru akan menjawab 401
   "Silakan masuk terlebih dahulu" — itu normal.

### Langkah demo pembuktian (untuk laporan/presentasi)

1. Impor `database/schema.sql` di phpMyAdmin, buka `http://uas-pbo.test`,
   tunjukkan indikator **"Terhubung ke MySQL (Laragon)"**.
2. Masuk sebagai warga demo, buat laporan baru (boleh lampirkan foto),
   catat ID barunya (mis. `SA-028`).
3. Pindah ke phpMyAdmin, buka database `siaga_air` tabel `laporan`,
   klik **Refresh/Browse**: baris `SA-028` berstatus `Menunggu` sudah ada,
   lengkap dengan foto di kolom `foto`. Tabel `riwayat_status` dan
   `notifikasi` juga bertambah.
4. Keluar, masuk sebagai petugas demo, buka **Verifikasi**, setujui
   laporan itu (atau tolak dengan alasan). Refresh tabel `laporan`:
   statusnya berubah; tabel `notifikasi` bertambah untuk warga.
5. Di **Distribusi**, jadwalkan lalu tandai penyaluran selesai:
   tabel `distribusi` bertambah, `stok_tangki.sisa_liter` berkurang,
   status laporan menjadi `Selesai`.
6. Masuk lagi sebagai warga: lonceng notifikasi menunjukkan kabar
   perubahan status dari database.

### Troubleshooting mode lokal

Kalau indikator masih "Mode demo lokal (browser)" padahal membuka dari
Laragon, cek berurutan:

- Apache **dan** MySQL di Laragon sudah **Start All**?
- Folder proyek benar di `C:\laragon\www\uas-pbo` dan yang dibuka
  `http://uas-pbo.test` / `http://localhost/uas-pbo` (bukan file
  `index.html` langsung dari Explorer, bukan GitHub Pages)?
- `database/schema.sql` sudah diimpor dan database `siaga_air` beserta
  tabelnya terlihat di phpMyAdmin?
- Buka `http://uas-pbo.test/api/health.php`: pesan `error` di JSON-nya
  menyebut penyebabnya (MySQL mati / schema belum diimpor).
- Password MySQL bukan kosong? Isi `DB_PASS` di `api/config.php`.
- Setelah memperbaiki, muat ulang halaman (deteksi mode berjalan tiap
  halaman dimuat).

Konfigurasi koneksi ada di `api/config.php` dengan pengaturan bawaan
Laragon: host `localhost`, database `siaga_air`, user `root`, password
kosong. Kalau MySQL kamu memakai password, isi `DB_PASS` di file itu.

### Endpoint API (PHP vanilla + PDO)

Semua endpoint data wajib sesi login PHP; endpoint petugas menolak sesi
warga dengan 403, dan warga hanya bisa mengakses/mengubah laporannya
sendiri. Setiap perubahan status menulis baris `riwayat_status` +
`notifikasi` dalam satu transaksi.

| Metode | Endpoint              | Fungsi                                              |
|--------|-----------------------|-----------------------------------------------------|
| GET    | `api/health.php`      | Deteksi mode: `{ok:true, mode:"api", database:"siaga_air", statistik, tren}` bila MySQL + schema siap |
| GET    | `api/auth.php`        | User sesi saat ini (401 bila belum masuk)           |
| POST   | `api/auth.php`        | `{aksi:"masuk"/"daftar"/"keluar"/"profil"/"ganti_sandi"}` (sesi PHP, `password_verify`) |
| GET    | `api/bootstrap.php`   | Muatan awal setelah masuk: user, laporan (petugas semua / warga miliknya), distribusi, riwayat, notifikasi, stok, statistik |
| GET    | `api/laporan.php`     | Daftar laporan sesuai peran (filter `?status=`, `?wilayah=`) |
| GET    | `api/laporan.php?id=SA-026` | Detail laporan + riwayat + distribusi         |
| POST   | `api/laporan.php`     | Buat laporan (khusus warga, identitas dari sesi, boleh ada `foto` dataURL) |
| PATCH  | `api/laporan.php`     | Verifikasi/batal (`{id, status, alasan?}`; tolak wajib alasan) |
| PUT    | `api/laporan.php`     | Ubah isi laporan Menunggu milik sendiri             |
| GET    | `api/distribusi.php`  | Riwayat penyaluran, khusus petugas (`?stok=1` untuk stok tangki) |
| POST   | `api/distribusi.php`  | Catat penyaluran / isi stok (`{aksi: "isi_stok"}`)  |
| PATCH  | `api/distribusi.php`  | Tandai jadwal menjadi Selesai (`{id}`, stok berkurang) |
| PUT    | `api/distribusi.php`  | Ubah catatan penyaluran (termasuk pindah laporan)   |
| DELETE | `api/distribusi.php`  | Hapus catatan (stok dikembalikan bila Selesai)      |
| GET    | `api/notifikasi.php`  | Notifikasi user sesi                                |
| PATCH  | `api/notifikasi.php`  | Tandai dibaca (`{semua:true}` atau `{id}`)          |

### Struktur OOP (konsep PBO)

Backend PHP disusun berorientasi objek. File di `api/*.php` hanya
pembungkus tipis (URL, metode HTTP, dan kontrak JSON tidak berubah);
logika tiap endpoint hidup di class controller pada `app/Controllers/`:

- **Abstraksi** — `ApiController` adalah abstract class yang menetapkan
  kontrak `abstract public function handle(): void;` untuk semua endpoint.
- **Inheritance** — `AuthController`, `BootstrapController`,
  `HealthController`, `LaporanController`, `DistribusiController`, dan
  `NotifikasiController` mewarisi (`extends`) `ApiController`.
- **Polymorphism** — tiap controller meng-override `handle()` dengan
  perilaku endpoint-nya sendiri; pemanggilan `handle()` yang sama
  menjalankan implementasi class turunannya masing-masing.
- **Enkapsulasi** — `DatabaseConnection` (di `api/config.php`)
  menyembunyikan koneksi PDO + cache galat di properti `private static`,
  `JsonResponse` mengenkapsulasi pengiriman JSON + status HTTP, dan
  `JsonRequest` mengenkapsulasi pembacaan body JSON. Fungsi pembantu lama
  di `api/config.php` dipertahankan sebagai adapter kompatibilitas.

Detail refactor ada di `OOP-REFACTOR.md`.

## Struktur folder

```
uas-pbo/
├── index.html            # halaman utama (SPA)
├── css/
│   └── style.css         # gaya desktop + responsif mobile (<=768px)
├── js/
│   ├── data.js           # seed, statistik, skor prioritas, estimasi, tren
│   └── app.js            # routing hash, semua layar, grafik & peta SVG
├── api/                  # pembungkus endpoint tipis (URL tetap) untuk Laragon
│   ├── config.php        # DatabaseConnection/JsonResponse/JsonRequest, sesi, guard
│   ├── index.php         # 404 JSON untuk endpoint tak dikenal
│   ├── health.php        # -> HealthController (deteksi mode API vs demo lokal)
│   ├── auth.php          # -> AuthController (masuk/daftar/keluar/profil/sandi)
│   ├── bootstrap.php     # -> BootstrapController (muatan awal setelah masuk)
│   ├── laporan.php       # -> LaporanController (buat, verifikasi, ubah, batal)
│   ├── distribusi.php    # -> DistribusiController (penyaluran + stok tangki)
│   └── notifikasi.php    # -> NotifikasiController (daftar + tandai dibaca)
├── app/
│   └── Controllers/      # ApiController (abstract) + 6 controller turunan
├── OOP-REFACTOR.md       # catatan refactor OOP
├── database/
│   └── schema.sql        # CREATE DATABASE + tabel + data contoh (impor di phpMyAdmin)
├── assets/               # (logo memakai inline SVG, folder ini cadangan)
├── .gitignore
└── README.md
```

## Layar

Masuk (panel hero) · Daftar akun · Laporan saya · Buat laporan ·
Ubah laporan · Detail laporan · Bantuan/FAQ · Profil · Dasbor petugas ·
Verifikasi · Distribusi · Rekapitulasi — masing-masing versi web dan
mobile responsif (tab menu geser, daftar ringkas, board geser horizontal), plus dialog konfirmasi
untuk setujui/tolak/batalkan/reset data.

Data pada aplikasi ini adalah **data simulasi** untuk keperluan tugas.
