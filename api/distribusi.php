<?php
/**
 * Siaga Air — endpoint distribusi (penyaluran air bersih).
 *
 * GET   api/distribusi.php    daftar riwayat penyaluran
 * GET   api/distribusi.php?stok=1  stok tangki posko
 * POST  api/distribusi.php    {aksi: "isi_stok", volume_liter} isi ulang tangki
 * POST  api/distribusi.php    catat penyaluran (JSON):
 *       {laporan_id, tanggal, volume_liter, petugas, catatan, status_penyaluran}
 *       status_penyaluran: "Terjadwal" (default, rencana) atau "Selesai"
 *       (realisasi). Jadwal yang sudah ada diperbarui, bukan diduplikasi.
 *       Volume Terjadwal tidak dihitung sebagai air tersalurkan dan
 *       tidak mengurangi stok; realisasi Selesai mengurangi stok tangki.
 * PATCH api/distribusi.php    {id} tandai jadwal menjadi Selesai
 * PUT   api/distribusi.php    {id, tanggal, volume_liter, petugas,
 *                               status_penyaluran} ubah catatan
 * DELETE api/distribusi.php   {id} hapus catatan (stok dikembalikan
 *                               bila catatan berstatus Selesai)
 */

require __DIR__ . '/config.php';

$pdo = db();
$metode = $_SERVER['REQUEST_METHOD'];

function ambilStok(PDO $pdo): array
{
    $stok = $pdo->query('SELECT * FROM stok_tangki WHERE id = 1')->fetch();
    if (!$stok) {
        $pdo->exec('INSERT INTO stok_tangki (id, kapasitas_liter, sisa_liter)
                    VALUES (1, 20000, 13500)');
        $stok = $pdo->query('SELECT * FROM stok_tangki WHERE id = 1')->fetch();
    }
    return $stok;
}

function ubahStok(PDO $pdo, int $deltaBerkurang): void
{
    // Positif = stok berkurang, negatif = stok kembali/bertambah.
    $stok = ambilStok($pdo);
    $sisaBaru = (int) $stok['sisa_liter'] - $deltaBerkurang;
    if ($sisaBaru < 0) {
        kirimJson(422, ['error' => 'Stok tangki tidak cukup: sisa '
            . number_format((int) $stok['sisa_liter'], 0, ',', '.') . ' liter.']);
    }
    $sisaBaru = min((int) $stok['kapasitas_liter'], $sisaBaru);
    $stmt = $pdo->prepare('UPDATE stok_tangki SET sisa_liter = :sisa WHERE id = 1');
    $stmt->execute([':sisa' => $sisaBaru]);
}

if ($metode === 'GET') {
    if (!empty($_GET['stok'])) {
        kirimJson(200, ambilStok($pdo));
    }
    $stmt = $pdo->query(
        'SELECT d.*, l.wilayah, l.dusun
           FROM distribusi d
           JOIN laporan l ON l.id = d.laporan_id
          ORDER BY d.tanggal DESC, d.id DESC'
    );
    kirimJson(200, $stmt->fetchAll());
}

if ($metode === 'POST') {
    $b = bacaBody();
    if (($b['aksi'] ?? '') === 'isi_stok') {
        $liter = (int) ($b['volume_liter'] ?? 0);
        if ($liter < 50) {
            kirimJson(422, ['error' => 'Pengisian stok minimal 50 liter.']);
        }
        ubahStok($pdo, -$liter);
        kirimJson(200, ambilStok($pdo));
    }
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

    $stmt = $pdo->prepare('SELECT id, wilayah, dusun, email_pelapor FROM laporan WHERE id = :id');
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

        if ($statusPenyaluran === 'Selesai') {
            ubahStok($pdo, (int) $b['volume_liter']);
        }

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
            tambahNotifikasi($pdo, $laporan['email_pelapor'], $b['laporan_id'],
                'Penyaluran dijadwalkan',
                $b['laporan_id'] . ': tangki '
                . number_format((int) $b['volume_liter'], 0, ',', '.')
                . ' liter dijadwalkan ' . date('j M Y', strtotime($tanggal)) . '.');
        } else {
            tambahRiwayat($pdo, $b['laporan_id'], 'Penyaluran selesai',
                number_format((int) $b['volume_liter'], 0, ',', '.')
                . ' liter air bersih disalurkan ke ' . $laporan['dusun'] . '.');
            tambahNotifikasi($pdo, $laporan['email_pelapor'], $b['laporan_id'],
                'Penyaluran selesai',
                $b['laporan_id'] . ': '
                . number_format((int) $b['volume_liter'], 0, ',', '.')
                . ' liter air bersih sudah disalurkan ke ' . $laporan['dusun'] . '.');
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
        'stok' => ambilStok($pdo),
    ]);
}


if ($metode === 'PATCH' || $metode === 'PUT' || $metode === 'DELETE') {
    $b = bacaBody();
    if (empty($b['id'])) {
        kirimJson(422, ['error' => 'Isi id catatan distribusi.']);
    }
    $stmt = $pdo->prepare(
        'SELECT d.*, l.dusun, l.wilayah, l.email_pelapor
           FROM distribusi d JOIN laporan l ON l.id = d.laporan_id
          WHERE d.id = :id'
    );
    $stmt->execute([':id' => (int) $b['id']]);
    $catatan = $stmt->fetch();
    if (!$catatan) {
        kirimJson(404, ['error' => 'Catatan distribusi tidak ditemukan.']);
    }

    $pdo->beginTransaction();
    try {
        if ($metode === 'DELETE') {
            if ($catatan['status'] === 'Selesai') {
                ubahStok($pdo, -(int) $catatan['volume_liter']);
            }
            $stmt = $pdo->prepare('DELETE FROM distribusi WHERE id = :id');
            $stmt->execute([':id' => (int) $b['id']]);
            $stmt = $pdo->prepare(
                "SELECT COUNT(*) FROM distribusi
                  WHERE laporan_id = :laporan_id AND status = 'Terjadwal'"
            );
            $stmt->execute([':laporan_id' => $catatan['laporan_id']]);
            $masihTerjadwal = (int) $stmt->fetchColumn() > 0;
            $stmt = $pdo->prepare('UPDATE laporan SET status = :status WHERE id = :id');
            $stmt->execute([
                ':status' => $masihTerjadwal ? 'Ditangani' : 'Disetujui',
                ':id' => $catatan['laporan_id'],
            ]);
            tambahRiwayat($pdo, $catatan['laporan_id'], 'Catatan penyaluran dihapus',
                'Petugas menghapus catatan '
                . number_format((int) $catatan['volume_liter'], 0, ',', '.')
                . ' liter berstatus ' . $catatan['status'] . '.');
            $pdo->commit();
            kirimJson(200, ['pesan' => 'Catatan dihapus.', 'stok' => ambilStok($pdo)]);
        }

        $statusBaru = $metode === 'PATCH'
            ? 'Selesai'
            : ($b['status_penyaluran'] ?? $catatan['status']);
        if (!in_array($statusBaru, ['Terjadwal', 'Selesai'], true)) {
            kirimJson(422, ['error' => 'status_penyaluran harus "Terjadwal" atau "Selesai".']);
        }
        $volumeBaru = $metode === 'PUT' && isset($b['volume_liter'])
            ? (int) $b['volume_liter'] : (int) $catatan['volume_liter'];
        if ($volumeBaru < 50) {
            kirimJson(422, ['error' => 'Volume air minimal 50 liter.']);
        }

        $deltaStok = 0;
        if ($statusBaru === 'Selesai' && $catatan['status'] !== 'Selesai') {
            $deltaStok = $volumeBaru;
        } elseif ($statusBaru === 'Selesai' && $catatan['status'] === 'Selesai') {
            $deltaStok = $volumeBaru - (int) $catatan['volume_liter'];
        } elseif ($statusBaru !== 'Selesai' && $catatan['status'] === 'Selesai') {
            $deltaStok = -(int) $catatan['volume_liter'];
        }
        if ($deltaStok !== 0) {
            ubahStok($pdo, $deltaStok);
        }

        $stmt = $pdo->prepare(
            'UPDATE distribusi
                SET tanggal = :tanggal, volume_liter = :volume_liter,
                    petugas = :petugas, status = :status
              WHERE id = :id'
        );
        $stmt->execute([
            ':tanggal' => $b['tanggal'] ?? $catatan['tanggal'],
            ':volume_liter' => $volumeBaru,
            ':petugas' => $b['petugas'] ?? $catatan['petugas'],
            ':status' => $statusBaru,
            ':id' => (int) $b['id'],
        ]);

        $statusLaporan = $statusBaru === 'Selesai' ? 'Selesai' : 'Ditangani';
        $stmt = $pdo->prepare('UPDATE laporan SET status = :status WHERE id = :id');
        $stmt->execute([':status' => $statusLaporan, ':id' => $catatan['laporan_id']]);

        if ($statusBaru === 'Selesai' && $catatan['status'] !== 'Selesai') {
            tambahRiwayat($pdo, $catatan['laporan_id'], 'Penyaluran selesai',
                number_format($volumeBaru, 0, ',', '.')
                . ' liter air bersih disalurkan ke ' . $catatan['dusun'] . '.');
            tambahNotifikasi($pdo, $catatan['email_pelapor'], $catatan['laporan_id'],
                'Penyaluran selesai',
                $catatan['laporan_id'] . ': '
                . number_format($volumeBaru, 0, ',', '.')
                . ' liter air bersih sudah disalurkan ke ' . $catatan['dusun'] . '.');
        }

        $pdo->commit();
        kirimJson(200, [
            'id' => (int) $b['id'],
            'status_penyaluran' => $statusBaru,
            'status' => $statusLaporan,
            'stok' => ambilStok($pdo),
        ]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        kirimJson(500, ['error' => 'Gagal mengubah penyaluran: ' . $e->getMessage()]);
    }
}

kirimJson(405, ['error' => 'Metode tidak didukung.']);
