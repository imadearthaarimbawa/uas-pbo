<?php
/**
 * Siaga Air — endpoint laporan.
 *
 * GET    api/laporan.php                  daftar laporan
 *        ?status=Menunggu                 filter status
 *        ?wilayah=Desa%20Ban              filter wilayah
 *        ?email=warga@siagaair.id         laporan milik satu akun
 * GET    api/laporan.php?id=SA-026        detail + riwayat + distribusi
 * POST   api/laporan.php                  buat laporan baru (JSON, boleh ada foto dataURL)
 * PATCH  api/laporan.php                  ubah status / verifikasi (JSON: {id, status})
 *        status Dibatalkan untuk pembatalan oleh warga
 * PUT    api/laporan.php                  ubah isi laporan yang masih Menunggu (JSON: {id, ...})
 */

require __DIR__ . '/config.php';

$pdo = db();
$metode = $_SERVER['REQUEST_METHOD'];

if ($metode === 'GET') {
    if (!empty($_GET['id'])) {
        $stmt = $pdo->prepare('SELECT * FROM laporan WHERE id = :id');
        $stmt->execute([':id' => $_GET['id']]);
        $laporan = $stmt->fetch();
        if (!$laporan) {
            kirimJson(404, ['error' => 'Laporan tidak ditemukan.']);
        }

        $stmt = $pdo->prepare(
            'SELECT * FROM riwayat_status WHERE laporan_id = :id ORDER BY id ASC'
        );
        $stmt->execute([':id' => $_GET['id']]);
        $laporan['riwayat'] = $stmt->fetchAll();

        $stmt = $pdo->prepare(
            'SELECT * FROM distribusi WHERE laporan_id = :id ORDER BY tanggal ASC'
        );
        $stmt->execute([':id' => $_GET['id']]);
        $laporan['distribusi'] = $stmt->fetchAll();

        kirimJson(200, $laporan);
    }

    $where = [];
    $params = [];
    if (!empty($_GET['status'])) {
        $where[] = 'status = :status';
        $params[':status'] = $_GET['status'];
    }
    if (!empty($_GET['wilayah'])) {
        $where[] = 'wilayah = :wilayah';
        $params[':wilayah'] = $_GET['wilayah'];
    }
    if (!empty($_GET['email'])) {
        $where[] = 'email_pelapor = :email';
        $params[':email'] = $_GET['email'];
    }

    $sql = 'SELECT * FROM laporan';
    if ($where) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }
    $sql .= ' ORDER BY tanggal DESC, id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    kirimJson(200, $stmt->fetchAll());
}

if ($metode === 'POST') {
    $b = bacaBody();
    $wajib = ['pelapor', 'email_pelapor', 'wilayah', 'dusun', 'keluarga',
              'kebutuhan_liter', 'kondisi', 'deskripsi', 'kontak', 'telepon'];
    foreach ($wajib as $kolom) {
        if (!isset($b[$kolom]) || $b[$kolom] === '') {
            kirimJson(422, ['error' => "Kolom '$kolom' wajib diisi."]);
        }
    }
    if ((int) $b['keluarga'] < 1 || (int) $b['kebutuhan_liter'] < 50) {
        kirimJson(422, ['error' => 'Jumlah keluarga minimal 1 dan kebutuhan air minimal 50 liter.']);
    }

    // ID berikutnya: SA-xxx dari nomor terbesar yang sudah ada.
    $terbesar = (int) $pdo->query(
        "SELECT COALESCE(MAX(CAST(SUBSTRING(id, 4) AS UNSIGNED)), 0) FROM laporan"
    )->fetchColumn();
    $idBaru = 'SA-' . str_pad((string) ($terbesar + 1), 3, '0', STR_PAD_LEFT);

    $stmt = $pdo->prepare(
        'INSERT INTO laporan
           (id, user_id, pelapor, email_pelapor, wilayah, dusun, alamat_wilayah,
            anggota_keluarga, keluarga, kebutuhan_liter, kondisi, deskripsi,
            kontak, telepon, foto, tanggal, status)
         VALUES
           (:id, :user_id, :pelapor, :email_pelapor, :wilayah, :dusun, :alamat_wilayah,
            :anggota_keluarga, :keluarga, :kebutuhan_liter, :kondisi, :deskripsi,
            :kontak, :telepon, :foto, CURDATE(), :status)'
    );
    $stmt->execute([
        ':id' => $idBaru,
        ':user_id' => $b['user_id'] ?? null,
        ':pelapor' => $b['pelapor'],
        ':email_pelapor' => $b['email_pelapor'],
        ':wilayah' => $b['wilayah'],
        ':dusun' => $b['dusun'],
        ':alamat_wilayah' => $b['alamat_wilayah'] ?? ($b['dusun'] . ', ' . $b['wilayah']),
        ':anggota_keluarga' => isset($b['anggota_keluarga']) ? (int) $b['anggota_keluarga'] : null,
        ':keluarga' => (int) $b['keluarga'],
        ':kebutuhan_liter' => (int) $b['kebutuhan_liter'],
        ':kondisi' => $b['kondisi'],
        ':deskripsi' => $b['deskripsi'],
        ':kontak' => $b['kontak'],
        ':telepon' => $b['telepon'],
        ':foto' => $b['foto'] ?? null,
        ':status' => 'Menunggu',
    ]);
    tambahRiwayat($pdo, $idBaru, 'Laporan diterima', 'Pengajuan tercatat.');
    tambahNotifikasi($pdo, 'petugas@siagaair.id', $idBaru, 'Laporan baru masuk',
        $idBaru . ' dari ' . $b['dusun'] . ', ' . $b['wilayah'] . ' menunggu pemeriksaan.');

    kirimJson(201, ['id' => $idBaru, 'status' => 'Menunggu']);
}

if ($metode === 'PATCH') {
    $b = bacaBody();
    $statusValid = ['Menunggu', 'Disetujui', 'Ditangani', 'Selesai', 'Ditolak', 'Dibatalkan'];
    if (empty($b['id']) || empty($b['status']) || !in_array($b['status'], $statusValid, true)) {
        kirimJson(422, ['error' => 'Isi id dan status yang valid: ' . implode(', ', $statusValid) . '.']);
    }

    $stmt = $pdo->prepare('SELECT id, email_pelapor, status FROM laporan WHERE id = :id');
    $stmt->execute([':id' => $b['id']]);
    $laporanLama = $stmt->fetch();
    if (!$laporanLama) {
        kirimJson(404, ['error' => 'Laporan tidak ditemukan.']);
    }
    if ($b['status'] === 'Dibatalkan' && $laporanLama['status'] !== 'Menunggu') {
        kirimJson(422, ['error' => 'Hanya laporan Menunggu yang bisa dibatalkan.']);
    }

    // Penolakan wajib disertai alasan, sesuai desain.
    if ($b['status'] === 'Ditolak' && empty($b['alasan'])) {
        kirimJson(422, ['error' => 'Alasan penolakan diperlukan.']);
    }

    $stmt = $pdo->prepare('UPDATE laporan SET status = :status WHERE id = :id');
    $stmt->execute([':status' => $b['status'], ':id' => $b['id']]);

    if ($b['status'] === 'Disetujui') {
        tambahRiwayat($pdo, $b['id'], 'Laporan disetujui',
            'Data kebutuhan terverifikasi.');
        tambahNotifikasi($pdo, $laporanLama['email_pelapor'], $b['id'],
            'Laporan disetujui',
            $b['id'] . ' lolos verifikasi dan masuk antrean penjadwalan tangki.');
    } elseif ($b['status'] === 'Ditolak') {
        tambahRiwayat($pdo, $b['id'], 'Laporan ditolak', $b['alasan']);
        tambahNotifikasi($pdo, $laporanLama['email_pelapor'], $b['id'],
            'Laporan ditolak',
            $b['id'] . ' belum bisa disetujui. Alasan petugas: ' . $b['alasan']);
    } elseif ($b['status'] === 'Dibatalkan') {
        tambahRiwayat($pdo, $b['id'], 'Laporan dibatalkan', 'Dibatalkan oleh pelapor.');
    }

    kirimJson(200, ['id' => $b['id'], 'status' => $b['status']]);
}

if ($metode === 'PUT') {
    $b = bacaBody();
    if (empty($b['id'])) {
        kirimJson(422, ['error' => 'Isi id laporan yang akan diubah.']);
    }
    $stmt = $pdo->prepare('SELECT status FROM laporan WHERE id = :id');
    $stmt->execute([':id' => $b['id']]);
    $laporanLama = $stmt->fetch();
    if (!$laporanLama) {
        kirimJson(404, ['error' => 'Laporan tidak ditemukan.']);
    }
    if ($laporanLama['status'] !== 'Menunggu') {
        kirimJson(422, ['error' => 'Hanya laporan Menunggu yang bisa diubah.']);
    }
    $kolomBoleh = ['pelapor', 'wilayah', 'dusun', 'alamat_wilayah',
        'anggota_keluarga', 'keluarga', 'kebutuhan_liter', 'kondisi',
        'deskripsi', 'kontak', 'telepon', 'foto'];
    $set = [];
    $params = [':id' => $b['id']];
    foreach ($kolomBoleh as $kolom) {
        if (array_key_exists($kolom, $b)) {
            $set[] = $kolom . ' = :' . $kolom;
            $params[':' . $kolom] = $b[$kolom];
        }
    }
    if (!$set) {
        kirimJson(422, ['error' => 'Tidak ada kolom yang diubah.']);
    }
    $stmt = $pdo->prepare('UPDATE laporan SET ' . implode(', ', $set) . ' WHERE id = :id');
    $stmt->execute($params);
    tambahRiwayat($pdo, $b['id'], 'Laporan diperbarui',
        'Pelapor memperbaiki data laporan sebelum verifikasi.');
    kirimJson(200, ['id' => $b['id'], 'pesan' => 'Laporan diperbarui.']);
}

kirimJson(405, ['error' => 'Metode tidak didukung.']);
