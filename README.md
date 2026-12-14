# Siaga Air — Portal Bantuan Air Bersih

Aplikasi web pelaporan dan penyaluran bantuan air bersih untuk warga
**Desa Ban, Kubu, Karangasem, Bali**. Dibuat untuk tugas **UAS PBO**
berdasarkan desain Figma, **tanpa framework**: hanya HTML, CSS, dan
JavaScript vanilla (plus PHP vanilla + MySQL untuk versi lokal Laragon).

Warga bisa melaporkan kebutuhan air bersih, petugas memverifikasi laporan
dengan rekomendasi skor prioritas, mencatat penyaluran, dan melihat
rekapitulasi. Tampilannya responsif: versi web memakai sidebar, versi
mobile memakai header + tab menu, satu kolom, dan tabel berubah jadi list.

## Fitur

**Ruang Warga**

- Daftar akun & masuk
- **Laporan saya** — riwayat laporan dengan status (Menunggu, Disetujui,
  Ditangani, Selesai, Ditolak)
- **Buat laporan** — nama pelapor, alamat wilayah (dusun dan desa),
  anggota keluarga, jumlah keluarga terdampak, ketersediaan air saat ini,
  perkiraan kebutuhan (liter), dan keterangan tambahan; ID laporan
  (`SA-xxx`) dibuat otomatis
- **Detail laporan** — rincian kebutuhan air + timeline riwayat penanganan

**Ruang Petugas**

- **Dasbor** — 6 kartu statistik (laporan masuk, menunggu verifikasi,
  disetujui, sedang ditangani, selesai, air tercatat), *Laporan terbaru*,
  kartu *Perlu diperiksa*, dan *Penyaluran berikutnya*
- **Verifikasi** — kartu laporan + **Rekomendasi prioritas** (skor simulasi
  0–12: ketersediaan air maks 5 poin, keluarga terdampak maks 4 poin, lama
  menunggu maks 3 poin), tombol **Tolak/Setujui** (menolak wajib mengisi
  alasan penolakan), dan tabel *Antrean penanganan*
- **Distribusi** — form *Catat penyaluran* (laporan/penerima, tanggal,
  volume, petugas, status penyaluran **Terjadwal/Selesai**) + tabel
  *Riwayat penyaluran*. Rencana dan realisasi dipisahkan: volume
  **Terjadwal** belum dihitung sebagai bantuan yang sudah disalurkan
- **Rekapitulasi** — *Filter rekap* **Periode** (awal: 1–9 Des 2026) dan
  **Wilayah** (awal: Desa Ban) dengan tombol *Terapkan filter*, statistik
  air disalurkan / keluarga penerima / penyaluran selesai, daftar
  *Penyaluran selesai*, dan unduh CSV. Rekap hanya mencakup penyaluran
  berstatus **Selesai**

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
   Database **`siaga_air`** beserta tabel `users`, `laporan`, `distribusi`,
   `riwayat_status` dan data contohnya akan dibuat otomatis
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
| POST   | `api/laporan.php`     | Buat laporan baru (body JSON)                       |
| PATCH  | `api/laporan.php`     | Ubah status/verifikasi (body JSON `{id, status}`)   |
| GET    | `api/distribusi.php`  | Riwayat penyaluran                                  |
| POST   | `api/distribusi.php`  | Catat penyaluran + ubah status laporan              |
| POST   | `api/auth.php`        | Masuk/daftar (`{aksi: "masuk" \| "daftar", ...}`)   |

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
│   ├── data.js           # data contoh (seed), statistik, skor prioritas
│   └── app.js            # routing hash, tampilan 9 layar, logika aplikasi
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

## Layar (sesuai desain Figma)

1. Masuk · 2. Daftar akun · 3. Laporan saya · 4. Buat laporan ·
5. Detail laporan · 6. Dasbor petugas · 7. Verifikasi · 8. Distribusi ·
9. Rekapitulasi — masing-masing versi web dan mobile responsif, plus
dialog konfirmasi untuk setujui/tolak/reset data.

Data pada aplikasi ini adalah **data simulasi** untuk keperluan tugas.
