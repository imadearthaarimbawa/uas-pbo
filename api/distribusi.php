<?php
/**
 * Siaga Air — endpoint distribusi (penyaluran air bersih).
 *
 * GET   api/distribusi.php    daftar riwayat penyaluran
 * POST  api/distribusi.php    catat penyaluran (JSON):
 *       {laporan_id, tanggal, volume_liter, petugas, catatan, status_penyaluran}
 *       status_penyaluran: "Terjadwal" (default, rencana) atau "Selesai"
 *       (realisasi). Jadwal yang sudah ada diperbarui, bukan diduplikasi.
 *       Volume Terjadwal tidak dihitung sebagai air tersalurkan.
 */

require __DIR__ . '/config.php';

$pdo = db();
$metode = $_SERVER['REQUEST_METHOD'];

if ($metode === 'GET') {
    $stmt = $pdo->query(
        'SELECT d.*, l.wilayah
           FROM distribusi d
           JOIN laporan l ON l.id = d.laporan_id
          ORDER BY d.tanggal DESC, d.id DESC'
    );
    kirimJson(200, $stmt->fetchAll());
}

if ($metode === 'POST') {
    $b = bacaBody();
    if (empty($b['laporan_id']) || empty($b['volume_liter']) || empty($b['petugas'])) {
        kirimJson(422, ['error' => 'laporan_id, volume_liter, dan petugas wajib diisi.']);
    }
    if ((int) $b['volume_liter'] < 50) {
        kirimJson(422, ['error' => 'Volume air minimal 50 liter.']);
    }
    $statusPenyaluran = $b['status_penyaluran'] ?? 'Terjadwal';
    if (!in_array($statusPenyaluran, ['Terjadwal', 'Selesai'], true)) {
        kirimJson(422, ['error' => 'status_penyaluran harus "Terjadwal" atau "Selesai".']);
    }
    $statusAkhir = $statusPenyaluran === 'Selesai' ? 'Selesai' : 'Ditangani';
    $tanggal = $b['tanggal'] ?? date('Y-m-d');

    $stmt = $pdo->prepare('SELECT id, wilayah FROM laporan WHERE id = :id');
    $stmt->execute([':id' => $b['laporan_id']]);
    $laporan = $stmt->fetch();
    if (!$laporan) {
        kirimJson(404, ['error' => 'Laporan tidak ditemukan.']);
    }

    $catatan = $b['catatan'] ?? ($statusPenyaluran === 'Terjadwal'
        ? 'Rencana penyaluran air bersih ke ' . $laporan['wilayah'] . '.'
        : 'Penyaluran air bersih ke ' . $laporan['wilayah'] . '.');

    $pdo->beginTransaction();
    try {
        // Jadwal yang sudah ada diperbarui (realisasi), bukan diduplikasi.
        $stmt = $pdo->prepare(
            "SELECT id FROM distribusi
              WHERE laporan_id = :laporan_id AND status = 'Terjadwal'
              ORDER BY id DESC LIMIT 1"
        );
        $stmt->execute([':laporan_id' => $b['laporan_id']]);
        $jadwal = $stmt->fetch();

        if ($jadwal) {
            $idDistribusi = (int) $jadwal['id'];
            $stmt = $pdo->prepare(
                'UPDATE distribusi
                    SET tanggal = :tanggal, volume_liter = :volume_liter,
                        petugas = :petugas, status = :status, catatan = :catatan
                  WHERE id = :id'
            );
            $stmt->execute([
                ':tanggal' => $tanggal,
                ':volume_liter' => (int) $b['volume_liter'],
                ':petugas' => $b['petugas'],
                ':status' => $statusPenyaluran,
                ':catatan' => $catatan,
                ':id' => $idDistribusi,
            ]);
        } else {
            $stmt = $pdo->prepare(
                'INSERT INTO distribusi (laporan_id, tanggal, volume_liter, petugas, status, catatan)
                 VALUES (:laporan_id, :tanggal, :volume_liter, :petugas, :status, :catatan)'
            );
            $stmt->execute([
                ':laporan_id' => $b['laporan_id'],
                ':tanggal' => $tanggal,
                ':volume_liter' => (int) $b['volume_liter'],
                ':petugas' => $b['petugas'],
                ':status' => $statusPenyaluran,
                ':catatan' => $catatan,
            ]);
            $idDistribusi = (int) $pdo->lastInsertId();
        }

        $stmt = $pdo->prepare('UPDATE laporan SET status = :status WHERE id = :id');
        $stmt->execute([':status' => $statusAkhir, ':id' => $b['laporan_id']]);

        if ($statusPenyaluran === 'Terjadwal') {
            tambahRiwayat($pdo, $b['laporan_id'], 'Distribusi dijadwalkan',
                'Rencana penyaluran ' . date('j M Y', strtotime($tanggal)) . '.');
        } else {
            tambahRiwayat($pdo, $b['laporan_id'], 'Penyaluran selesai',
                number_format((int) $b['volume_liter'], 0, ',', '.')
                . ' liter air bersih disalurkan ke ' . $laporan['wilayah'] . '.');
        }

        $pdo->commit();
    } catch (Exception $e) {
        $pdo->rollBack();
        kirimJson(500, ['error' => 'Gagal menyimpan penyaluran: ' . $e->getMessage()]);
    }

    kirimJson(201, [
        'id' => $idDistribusi,
        'laporan_id' => $b['laporan_id'],
        'status_penyaluran' => $statusPenyaluran,
        'status' => $statusAkhir,
    ]);
}

kirimJson(405, ['error' => 'Metode tidak didukung.']);
