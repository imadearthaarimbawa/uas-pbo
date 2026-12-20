<?php
/**
 * Controller OOP untuk endpoint bootstrap.php.
 * Muatan awal setelah masuk, terfilter peran + wilayah:
 * - pelapor: hanya laporannya sendiri
 * - petugas: hanya laporan kabupaten wilayah tugasnya
 * - admin: semua laporan + daftar semua pengguna (tanpa hash)
 */
require_once __DIR__ . '/../../api/config.php';
require_once __DIR__ . '/ApiController.php';

final class BootstrapController extends ApiController
{
    public function handle(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            kirimJson(405, ['error' => 'Gunakan GET.']);
        }

        $pdo = db();
        $user = wajibLogin($pdo);
        $peran = $user['peran'];
        $kabupaten = $peran === 'petugas' ? ($user['kabupaten'] ?? null) : null;

        if ($peran === 'admin') {
            $laporan = $pdo->query(
                'SELECT * FROM laporan ORDER BY tanggal DESC, id DESC'
            )->fetchAll();
            $distribusi = $pdo->query(
                'SELECT * FROM distribusi ORDER BY tanggal DESC, id DESC'
            )->fetchAll();
            $riwayat = $pdo->query(
                'SELECT * FROM riwayat_status ORDER BY laporan_id ASC, tanggal ASC, id ASC'
            )->fetchAll();
        } elseif ($peran === 'petugas') {
            $stmt = $pdo->prepare(
                'SELECT * FROM laporan WHERE kabupaten = :kabupaten
                  ORDER BY tanggal DESC, id DESC'
            );
            $stmt->execute([':kabupaten' => $kabupaten]);
            $laporan = $stmt->fetchAll();

            $stmt = $pdo->prepare(
                'SELECT d.* FROM distribusi d
                   JOIN laporan l ON l.id = d.laporan_id
                  WHERE l.kabupaten = :kabupaten
                  ORDER BY d.tanggal DESC, d.id DESC'
            );
            $stmt->execute([':kabupaten' => $kabupaten]);
            $distribusi = $stmt->fetchAll();

            $stmt = $pdo->prepare(
                'SELECT r.* FROM riwayat_status r
                   JOIN laporan l ON l.id = r.laporan_id
                  WHERE l.kabupaten = :kabupaten
                  ORDER BY r.laporan_id ASC, r.tanggal ASC, r.id ASC'
            );
            $stmt->execute([':kabupaten' => $kabupaten]);
            $riwayat = $stmt->fetchAll();
        } else {
            $stmt = $pdo->prepare(
                'SELECT * FROM laporan WHERE user_id = :user_id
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

        $pengguna = [];
        if ($peran === 'admin') {
            $semua = $pdo->query(
                'SELECT * FROM users ORDER BY peran ASC, kabupaten ASC, desa ASC, nama ASC'
            )->fetchAll();
            $pengguna = array_map('userPublik', $semua);
        }

        kirimJson(200, [
            'ok' => true,
            'mode' => 'api',
            'user' => userPublik($user),
            'users' => $pengguna,
            'laporan' => array_map('formatLaporan', $laporan),
            'distribusi' => array_map('formatDistribusi', $distribusi),
            'riwayat' => array_map('formatRiwayat', $riwayat),
            'notifikasi' => array_map('formatNotifikasi', $notifikasi),
            'stok' => ambilStokTangki($pdo),
            'statistik' => statistikGlobal($pdo, $kabupaten),
            'tren' => trenLaporanServer($pdo, $kabupaten),
        ]);
    }
}
