# Siaga Air — Posko Bantuan Air Bersih Desa Ban

Aplikasi web pelaporan dan penyaluran bantuan air bersih untuk warga
**Desa Ban, Kubu, Karangasem, Bali**. Dibuat untuk tugas **UAS PBO**
berdasarkan desain Figma, **tanpa framework**: hanya HTML, CSS, dan
JavaScript vanilla (plus PHP vanilla + MySQL untuk versi lokal Laragon).

Warga bisa melaporkan kebutuhan air bersih, petugas memverifikasi laporan
dengan rekomendasi skor prioritas, mencatat penyaluran, dan melihat
rekapitulasi.

Identitas visualnya **"buku catatan posko"**: tinta petrol di atas kertas
hangat, garis kontur terasering subak, stempel status yang sedikit miring,
label mono huruf kapital, tipografi Poppins untuk judul berpadu Inter
untuk teks antarmuka (JetBrains Mono untuk ID dan angka), dan ikon garis
SVG buatan sendiri. Halaman masuk berupa
poster editorial dengan ledger statistik dan ticker jadwal tangki; dasbor
petugas punya grafik tren, donat status, dan peta skematik dusun Desa Ban
yang bisa diklik untuk menyaring laporan. Ada mode gelap, pencarian global
(tombol `/`), notifikasi kabar posko, dan tampilan mobile dengan tab bawah.

## Fitur

**Umum**

- Pencarian global di topbar (ID laporan, nama pelapor, dusun/wilayah)
  dengan hasil dropdown; tombol `/` untuk fokus, Enter membuka hasil pertama
- Notifikasi kabar posko (lonceng + badge belum dibaca): terbentuk saat
  status laporan berubah, bisa ditandai semua dibaca
- Mode gelap/terang tersimpan, halaman bantuan/FAQ + alur penanganan,
  profil (ubah nama/telepon, ganti kata sandi), reset data demo,
  halaman 404 yang rapi, dialog konfirmasi dan toast konsisten

**Ruang Warga**

- Daftar akun & masuk (ada tombol isi akun demo)
- **Laporan saya** — pencarian teks, saringan status, urutan
  terbaru/terlama/kebutuhan terbesar; status Menunggu, Disetujui,
  Ditangani, Selesai, Ditolak, Dibatalkan
- **Buat laporan** — kalkulator estimasi kebutuhan (anggota per keluarga x
  keluarga terdampak x liter/orang/hari, patokan 20 L) yang mengisi field
  kebutuhan, unggah foto kondisi (diperkecil otomatis, tampil di detail),
  ID `SA-xxx` otomatis
- **Ubah / batalkan laporan** yang masih Menunggu (dengan konfirmasi;
  statistik menyesuaikan)
- **Detail laporan** — rincian, foto, timeline riwayat penanganan, cetak
  ringkasan (stylesheet print), tautan telepon/WhatsApp posko

**Ruang Petugas**

- **Dasbor** — strip KPI ledger, grafik tren laporan 7 hari, donat
  komposisi status, **peta skematik dusun** Desa Ban yang bisa diklik
  untuk menyaring, antrean prioritas terurut skor, jadwal tangki terdekat
- **Verifikasi** — saringan semua/menunggu/sudah diputuskan, antrean urut
  skor prioritas 0–12, panel detail termasuk foto dan keterangan,
  **Rekomendasi prioritas**, Tolak/Setujui (menolak wajib alasan),
  riwayat keputusan terakhir
- **Distribusi** — indikator **stok tangki** (kapasitas 20.000 L, sisa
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

Di halaman masuk ada tombol untuk mengisi akun demo otomatis, dan tombol
**Reset data demo** (di sidebar / halaman masuk) untuk mengembalikan data
ke kondisi awal.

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

Versi lokal memakai MySQL sungguhan lewat API PHP vanilla (PDO).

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
6. Cek API-nya jalan, misalnya buka:
   - `http://uas-pbo.test/api/laporan.php` — daftar laporan (JSON)
   - `http://uas-pbo.test/api/laporan.php?id=SA-026` — detail laporan
   - `http://uas-pbo.test/api/distribusi.php` — riwayat penyaluran

Konfigurasi koneksi ada di `api/config.php` dengan pengaturan bawaan
Laragon: host `localhost`, database `siaga_air`, user `root`, password
kosong. Kalau MySQL kamu memakai password, isi `DB_PASS` di file itu.

### Endpoint API (PHP vanilla + PDO)

| Metode | Endpoint              | Fungsi                                              |
|--------|-----------------------|-----------------------------------------------------|
| GET    | `api/laporan.php`     | Daftar laporan (filter `?status=`, `?wilayah=`, `?email=`) |
| GET    | `api/laporan.php?id=SA-026` | Detail laporan + riwayat + distribusi         |
| POST   | `api/laporan.php`     | Buat laporan baru (body JSON, boleh ada `foto`)     |
| PATCH  | `api/laporan.php`     | Ubah status/verifikasi/batal (`{id, status}`)       |
| PUT    | `api/laporan.php`     | Ubah isi laporan yang masih Menunggu                |
| GET    | `api/distribusi.php`  | Riwayat penyaluran (`?stok=1` untuk stok tangki)    |
| POST   | `api/distribusi.php`  | Catat penyaluran / isi stok (`{aksi: "isi_stok"}`)  |
| PATCH  | `api/distribusi.php`  | Tandai jadwal menjadi Selesai (`{id}`)              |
| PUT    | `api/distribusi.php`  | Ubah catatan penyaluran                             |
| DELETE | `api/distribusi.php`  | Hapus catatan (stok dikembalikan bila Selesai)      |
| POST   | `api/auth.php`        | Masuk/daftar/profil/ganti sandi (`{aksi: ...}`)     |

Catatan jujur: tampilan web (HTML/CSS/JS) saat ini membaca/menulis data
lewat localStorage agar versi GitHub Pages tetap berfungsi penuh. API PHP
+ MySQL di atas sudah lengkap dan siap dipakai; untuk menyambungkan
tampilan ke API saat berjalan di Laragon, ganti fungsi `muatDb()` /
`simpanDb()` di `js/app.js` dengan panggilan `fetch()` ke endpoint di atas.

## Struktur folder

```
uas-pbo/
├── index.html            # halaman utama (SPA)
├── css/
│   └── style.css         # gaya desktop + responsif mobile (<=768px)
├── js/
│   ├── data.js           # seed, statistik, skor prioritas, estimasi, tren
│   └── app.js            # routing hash, semua layar, grafik & peta SVG
├── api/                  # PHP vanilla (PDO MySQL) untuk Laragon
│   ├── config.php        # koneksi database
│   ├── auth.php          # masuk / daftar
│   ├── laporan.php       # GET list/detail, POST buat, PATCH verifikasi
│   └── distribusi.php    # GET riwayat, POST catat penyaluran
├── database/
│   └── schema.sql        # CREATE DATABASE + tabel + data contoh (impor di phpMyAdmin)
├── assets/               # (logo memakai inline SVG, folder ini cadangan)
├── .gitignore
└── README.md
```

## Layar

Masuk (poster posko) · Daftar akun · Laporan saya · Buat laporan ·
Ubah laporan · Detail laporan · Bantuan/FAQ · Profil · Dasbor petugas ·
Verifikasi · Distribusi · Rekapitulasi — masing-masing versi web dan
mobile responsif (tab bawah, daftar ledger), plus dialog konfirmasi
untuk setujui/tolak/batalkan/reset data.

Data pada aplikasi ini adalah **data simulasi** untuk keperluan tugas.
