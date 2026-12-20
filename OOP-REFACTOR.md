# Refactor OOP Siaga Air

## Yang dipertahankan
- URL endpoint: `api/auth.php`, `api/bootstrap.php`, `api/health.php`,
  `api/laporan.php`, `api/distribusi.php`, `api/notifikasi.php`,
  ditambah `api/admin.php` untuk kelola pengguna.
- Metode HTTP, format JSON, dan guard peran/wilayah di server.
- Frontend SPA vanilla + desain dashboard Ronas IT.

## Struktur OOP
- `app/Controllers/ApiController.php`: abstraksi kontrak controller
  melalui abstract class `ApiController` (`abstract handle()`).
- `AuthController`, `BootstrapController`, `HealthController`,
  `LaporanController`, `DistribusiController`, `NotifikasiController`,
  `AdminController`: inheritance dari `ApiController`, masing-masing
  meng-override `handle()` (polymorphism). `AdminController` juga
  memakai method `private` untuk validasi peran/wilayah dan ambil
  pengguna (enkapsulasi detail internal controller).
- `DatabaseConnection`: enkapsulasi koneksi PDO dan cache error
  dengan properti private.
- `JsonResponse`: enkapsulasi pengiriman JSON dan status HTTP.
- `JsonRequest`: enkapsulasi pembacaan body JSON.
- Fungsi global lama di `api/config.php` dipertahankan sebagai
  adapter kompatibilitas (guard `wajibPelapor/wajibPetugas/wajibAdmin`,
  `pastikanWilayahPetugas`, formatter, statistik per kabupaten).

## Lingkup Bali (2026-12-20)
Peran `pelapor` (27 desa/kelurahan), `petugas` (9 kabupaten/kota,
terfilter wilayah di query server), `admin` (kelola pengguna +
dasbor se-Bali, tidak ikut verifikasi/distribusi). Registrasi publik
ditutup; akun dibuat admin. Lihat README untuk deploy InfinityFree.

## Catatan verifikasi
Lakukan pengujian integrasi terhadap MySQL lokal/hosting untuk
memverifikasi runtime; pemeriksaan statis saja tidak membuktikan
perilaku database identik.
