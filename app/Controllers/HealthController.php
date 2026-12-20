<?php
/**
 * Controller OOP untuk endpoint health.php.
 * Logika bisnis dan kontrak HTTP dipertahankan dari versi sebelumnya.
 */
require_once __DIR__ . '/../../api/config.php';
require_once __DIR__ . '/ApiController.php';

final class HealthController extends ApiController
{
    public function handle(): void
    {
        /**
         * Siaga Air — cek mode data.
         *
         * GET api/health.php
         *   200 {ok:true, mode:"api", database:"siaga_air", statistik:{...}}
         *       hanya bila PDO berhasil konek DAN tabel inti sudah ada
         *       (schema.sql sudah diimpor).
         *   503 {ok:false, error:"..."} bila MySQL mati / database belum ada /
         *       schema belum diimpor. Frontend lalu memakai mode demo lokal
         *       (localStorage), seperti di GitHub Pages.
         */



        $galat = null;
        $pdo = koneksiDb($galat);
        if ($pdo === null) {
            kirimJson(503, ['ok' => false, 'mode' => 'lokal', 'error' => $galat]);
        }

        try {
            // Pastikan schema sudah diimpor, bukan sekadar database kosong.
            $tabel = $pdo->query(
                "SELECT COUNT(*) FROM information_schema.TABLES
                  WHERE TABLE_SCHEMA = DATABASE()
                    AND TABLE_NAME IN ('users', 'laporan', 'distribusi',
                                       'riwayat_status', 'notifikasi', 'stok_tangki')"
            )->fetchColumn();
            if ((int) $tabel < 6) {
                kirimJson(503, [
                    'ok' => false,
                    'mode' => 'lokal',
                    'error' => 'Database siaga_air ada, tetapi tabelnya belum lengkap. '
                        . 'Impor database/schema.sql lewat phpMyAdmin (tab Import), '
                        . 'lalu muat ulang halaman ini.',
                ]);
            }
            // Tabel ada saja belum cukup: seed harus ikut terimpor, kalau tidak
            // login akun awal gagal padahal indikator bilang terhubung.
            $pengguna = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
            $barisStok = (int) $pdo->query('SELECT COUNT(*) FROM stok_tangki')->fetchColumn();
            if ($pengguna < 1 || $barisStok < 1) {
                kirimJson(503, [
                    'ok' => false,
                    'mode' => 'lokal',
                    'error' => 'Tabel siaga_air ada, tetapi data awalnya kosong. '
                        . 'Impor ulang database/schema.sql lewat phpMyAdmin '
                        . '(tab Import), lalu muat ulang halaman ini.',
                ]);
            }
            $statistik = statistikGlobal($pdo);
            $tren = trenLaporanServer($pdo);
        } catch (PDOException $e) {
            kirimJson(503, [
                'ok' => false,
                'mode' => 'lokal',
                'error' => 'Database siaga_air belum siap: ' . $e->getMessage()
                    . ' Impor database/schema.sql lewat phpMyAdmin.',
            ]);
        }

        kirimJson(200, [
            'ok' => true,
            'mode' => 'api',
            'database' => DB_NAME,
            'statistik' => $statistik,
            'tren' => $tren,
        ]);
    }
}
