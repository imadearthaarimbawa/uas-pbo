# Refactor OOP Siaga Air

## Yang dipertahankan
- URL endpoint tetap: `api/auth.php`, `api/bootstrap.php`, `api/health.php`, `api/laporan.php`, `api/distribusi.php`, `api/notifikasi.php`.
- Metode HTTP, parameter query/body, format JSON, pesan, dan status HTTP tetap berasal dari implementasi sebelumnya.
- Frontend (`index.html`, `js/`, `css/`) dan skema database tidak diubah.

## Struktur OOP
- `app/Controllers/ApiController.php`: abstraksi kontrak controller melalui abstract class `ApiController`.
- `AuthController`, `BootstrapController`, `HealthController`, `LaporanController`, `DistribusiController`, `NotifikasiController`: inheritance dari `ApiController`; masing-masing meng-override `handle()`. Pemanggilan `handle()` melalui tipe induk merupakan dispatch polymorphic.
- `DatabaseConnection`: enkapsulasi koneksi PDO dan cache error dengan properti private.
- `JsonResponse`: enkapsulasi pengiriman JSON dan status HTTP.
- `JsonRequest`: enkapsulasi pembacaan body JSON.
- Fungsi global lama di `api/config.php` dipertahankan sebagai adapter kompatibilitas agar logika endpoint tidak mengubah perilaku.

## Instalasi lokal
1. Salin folder proyek ke `C:/laragon/www/uas-pbo` (atau folder web Laragon).
2. Impor `database/schema.sql` melalui phpMyAdmin.
3. Sesuaikan `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS` pada `api/config.php` jika perlu.
4. Buka `http://uas-pbo.test/ (atau http://localhost/uas-pbo/)`.

## Catatan verifikasi
Refactor mempertahankan kode bisnis endpoint di dalam method controller. Lakukan pengujian integrasi terhadap database MySQL lokal untuk memverifikasi hasil runtime; pemeriksaan sintaks PHP saja tidak membuktikan perilaku database identik.
