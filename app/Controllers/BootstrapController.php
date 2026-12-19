<?php
/**
 * Controller OOP untuk endpoint bootstrap.php.
 * Logika bisnis dan kontrak HTTP dipertahankan dari versi sebelumnya.
 */
require_once __DIR__ . '/../../api/config.php';
require_once __DIR__ . '/ApiController.php';

final class BootstrapController extends ApiController
{
    public function handle(): void
    {
        /**
         * Siaga Air — muatan awal setelah masuk (mode API / Laragon).
         *
         * GET api/bootstrap.php  (wajib sesi login)
         * Mengembalikan user sesi + data dalam bentuk yang sama persis dengan
         * struktur localStorage frontend:
         *   {user, laporan, distribusi, riwayat, notifikasi, stok, statistik}
         *
         * Petugas menerima semua laporan; warga hanya laporannya sendiri
         * (beserta distribusi, riwayat, dan notifikasinya). Statistik selalu
         * agregat seluruh data untuk hero/dasbor.
         */



        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            kirimJson(405, ['error' => 'Gunakan GET.']);
        }

        $pdo = db();
        $user = wajibLogin($pdo);
        $petugas = $user['peran'] === 'petugas';

        if ($petugas) {
            $laporan = $pdo->query(
                'SELECT * FROM laporan ORDER BY tanggal DESC, id DESC'
            )->fetchAll();
            $distribusi = $pdo->query(
                'SELECT * FROM distribusi ORDER BY tanggal DESC, id DESC'
            )->fetchAll();
            $riwayat = $pdo->query(
                'SELECT * FROM riwayat_status ORDER BY laporan_id ASC, tanggal ASC, id ASC'
            )->fetchAll();
        } else {
            $stmt = $pdo->prepare(
                'SELECT * FROM laporan
                  WHERE user_id = :user_id
                  ORDER BY tanggal DESC, id DESC'
            );
            $stmt->execute([':user_id' => (int) $user['id']]);
            $laporan = $stmt->fetchAll();

            $stmt = $pdo->prepare(
                'SELECT d.* FROM distribusi d
                   JOIN laporan l ON l.id = d.laporan_id
                  WHERE l.user_id = :user_id
                  ORDER BY d.tanggal DESC, d.id DESC'
            );
            $stmt->execute([':user_id' => (int) $user['id']]);
            $distribusi = $stmt->fetchAll();

            $stmt = $pdo->prepare(
                'SELECT r.* FROM riwayat_status r
                   JOIN laporan l ON l.id = r.laporan_id
                  WHERE l.user_id = :user_id
                  ORDER BY r.laporan_id ASC, r.tanggal ASC, r.id ASC'
            );
            $stmt->execute([':user_id' => (int) $user['id']]);
            $riwayat = $stmt->fetchAll();
        }

        $stmt = $pdo->prepare(
            'SELECT * FROM notifikasi WHERE email = :email
              ORDER BY tanggal DESC, id DESC'
        );
        $stmt->execute([':email' => $user['email']]);
        $notifikasi = $stmt->fetchAll();

        kirimJson(200, [
            'ok' => true,
            'mode' => 'api',
            'user' => userPublik($user),
            'laporan' => array_map('formatLaporan', $laporan),
            'distribusi' => array_map('formatDistribusi', $distribusi),
            'riwayat' => array_map('formatRiwayat', $riwayat),
            'notifikasi' => array_map('formatNotifikasi', $notifikasi),
            'stok' => ambilStokTangki($pdo),
            'statistik' => statistikGlobal($pdo),
            'tren' => trenLaporanServer($pdo),
        ]);
    }
}
