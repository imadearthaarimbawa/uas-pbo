<?php
/**
 * Controller OOP untuk endpoint laporan.php.
 * Logika bisnis dan kontrak HTTP dipertahankan dari versi sebelumnya.
 */
require_once __DIR__ . '/../../api/config.php';
require_once __DIR__ . '/ApiController.php';

final class LaporanController extends ApiController
{
    public function handle(): void
    {
        /**
         * Siaga Air — endpoint laporan (mode API / Laragon, wajib sesi login).
         *
         * GET    api/laporan.php                  daftar laporan
         *        (admin: semua; petugas: kabupatennya; pelapor: miliknya)
         *        ?status=Menunggu  ?kabupaten=Kab.%20Badung  filter tambahan
         * GET    api/laporan.php?id=SA-026        detail + riwayat + distribusi
         * POST   api/laporan.php                  buat laporan (khusus pelapor;
         *        kabupaten/desa terkunci dari akun sesi, foto boleh ikut)
         * PATCH  api/laporan.php                  {id, status, alasan?}
         *        Disetujui/Ditolak: khusus petugas, dari status Menunggu,
         *        penolakan wajib alasan. Dibatalkan: khusus pemilik, dari Menunggu.
         * PUT    api/laporan.php                  ubah isi laporan Menunggu
         *        milik sendiri (khusus pelapor).
         *
         * Setiap perubahan menulis baris riwayat_status + notifikasi dalam
         * satu transaksi MySQL.
         */



        $pdo = db();
        $user = wajibLogin($pdo);
        $metode = $_SERVER['REQUEST_METHOD'];

        function ambilLaporan(PDO $pdo, string $id): ?array
        {
            $stmt = $pdo->prepare('SELECT * FROM laporan WHERE id = :id');
            $stmt->execute([':id' => $id]);
            $laporan = $stmt->fetch();
            return $laporan ?: null;
        }

        /** Pelapor: miliknya. Petugas: kabupatennya. Admin: semua (baca). */
        function pastikanBolehAkses(array $laporan, array $user): void
        {
            if ($user['peran'] === 'pelapor' && !laporanMilik($laporan, $user)) {
                kirimJson(403, ['error' => 'Laporan ini bukan milikmu.']);
            }
            pastikanWilayahPetugas($laporan, $user);
        }

        function validasiFoto($foto): ?string
        {
            if ($foto === null || $foto === '') {
                return null;
            }
            if (!is_string($foto)
                || !preg_match('#^data:image/(jpeg|png|webp);base64,#', $foto)) {
                kirimJson(422, ['error' => 'Foto harus berupa gambar JPEG/PNG/WebP.']);
            }
            if (strlen($foto) > 1500000) {
                kirimJson(422, ['error' => 'Foto terlalu besar. Pakai foto yang lebih kecil.']);
            }
            return $foto;
        }

        if ($metode === 'GET') {
            if (!empty($_GET['id'])) {
                $laporan = ambilLaporan($pdo, $_GET['id']);
                if (!$laporan) {
                    kirimJson(404, ['error' => 'Laporan tidak ditemukan.']);
                }
                pastikanBolehAkses($laporan, $user);

                $hasil = formatLaporan($laporan);
                $stmt = $pdo->prepare(
                    'SELECT * FROM riwayat_status WHERE laporan_id = :id
                      ORDER BY tanggal ASC, id ASC'
                );
                $stmt->execute([':id' => $_GET['id']]);
                $hasil['riwayat'] = array_map('formatRiwayat', $stmt->fetchAll());

                $stmt = $pdo->prepare(
                    'SELECT * FROM distribusi WHERE laporan_id = :id ORDER BY tanggal ASC, id ASC'
                );
                $stmt->execute([':id' => $_GET['id']]);
                $hasil['distribusi'] = array_map('formatDistribusi', $stmt->fetchAll());

                kirimJson(200, $hasil);
            }

            $where = [];
            $params = [];
            if ($user['peran'] === 'pelapor') {
                $where[] = 'user_id = :user_id';
                $params[':user_id'] = (int) $user['id'];
            } elseif ($user['peran'] === 'petugas') {
                $where[] = 'kabupaten = :kabupaten_sesi';
                $params[':kabupaten_sesi'] = $user['kabupaten'];
            }
            if (!empty($_GET['status'])) {
                $where[] = 'status = :status';
                $params[':status'] = $_GET['status'];
            }
            if (!empty($_GET['wilayah'])) {
                $where[] = 'wilayah = :wilayah';
                $params[':wilayah'] = $_GET['wilayah'];
            }
            if (!empty($_GET['kabupaten'])) {
                $where[] = 'kabupaten = :kabupaten';
                $params[':kabupaten'] = $_GET['kabupaten'];
            }

            $sql = 'SELECT * FROM laporan';
            if ($where) {
                $sql .= ' WHERE ' . implode(' AND ', $where);
            }
            $sql .= ' ORDER BY tanggal DESC, id DESC';

            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            kirimJson(200, array_map('formatLaporan', $stmt->fetchAll()));
        }

        if ($metode === 'POST') {
            $user = wajibPelapor($pdo);
            $b = bacaBody();
            $wajib = ['pelapor', 'dusun', 'keluarga',
                      'kebutuhan_liter', 'kondisi', 'deskripsi'];
            if (empty($user['kabupaten']) || empty($user['desa'])) {
                kirimJson(422, ['error' => 'Akun pelapor belum punya wilayah desa. Hubungi admin.']);
            }
            foreach ($wajib as $kolom) {
                if (!isset($b[$kolom]) || $b[$kolom] === '') {
                    kirimJson(422, ['error' => "Kolom '$kolom' wajib diisi."]);
                }
            }
            if ((int) $b['keluarga'] < 1 || (int) $b['kebutuhan_liter'] < 50) {
                kirimJson(422, ['error' => 'Jumlah keluarga minimal 1 dan kebutuhan air minimal 50 liter.']);
            }
            $foto = validasiFoto($b['foto'] ?? null);

            $pdo->beginTransaction();
            try {
                // ID berikutnya: SA-xxx dari nomor terbesar yang sudah ada.
                // FOR UPDATE di dalam transaksi mengurangi tabrakan ID.
                $barisTerbesar = $pdo->query(
                    'SELECT id FROM laporan
                      ORDER BY CAST(SUBSTRING(id, 4) AS UNSIGNED) DESC
                      LIMIT 1 FOR UPDATE'
                )->fetch();
                $terbesar = $barisTerbesar ? (int) substr($barisTerbesar['id'], 3) : 0;
                $idBaru = 'SA-' . str_pad((string) ($terbesar + 1), 3, '0', STR_PAD_LEFT);

                $stmt = $pdo->prepare(
                    'INSERT INTO laporan
                       (id, user_id, pelapor, email_pelapor, kabupaten, desa, wilayah, dusun,
                        alamat_wilayah, anggota_keluarga, keluarga, kebutuhan_liter, kondisi,
                        deskripsi, kontak, telepon, foto, tanggal, status)
                     VALUES
                       (:id, :user_id, :pelapor, :email_pelapor, :kabupaten, :desa, :wilayah,
                        :dusun, :alamat_wilayah, :anggota_keluarga, :keluarga,
                        :kebutuhan_liter, :kondisi, :deskripsi, :kontak, :telepon, :foto,
                        CURDATE(), :status)'
                );
                $stmt->execute([
                    ':id' => $idBaru,
                    ':user_id' => (int) $user['id'],
                    ':pelapor' => trim($b['pelapor']),
                    ':email_pelapor' => $user['email'],
                    // Kabupaten/desa terkunci dari akun, body tidak dipercaya.
                    ':kabupaten' => $user['kabupaten'],
                    ':desa' => $user['desa'],
                    ':wilayah' => $user['desa'],
                    ':dusun' => trim($b['dusun']),
                    ':alamat_wilayah' => trim($b['dusun']) . ', ' . $user['desa']
                        . ', ' . $user['kabupaten'],
                    ':anggota_keluarga' => isset($b['anggota_keluarga']) ? (int) $b['anggota_keluarga'] : null,
                    ':keluarga' => (int) $b['keluarga'],
                    ':kebutuhan_liter' => (int) $b['kebutuhan_liter'],
                    ':kondisi' => $b['kondisi'],
                    ':deskripsi' => trim($b['deskripsi']),
                    ':kontak' => trim($b['kontak'] ?? $b['pelapor']),
                    ':telepon' => trim($b['telepon'] ?? $user['telepon'] ?? ''),
                    ':foto' => $foto,
                    ':status' => 'Menunggu',
                ]);
                tambahRiwayat($pdo, $idBaru, 'Laporan diterima', 'Pengajuan tercatat.');
                tambahNotifikasiPetugas($pdo, $idBaru, 'Laporan baru masuk',
                    $idBaru . ' dari ' . $b['dusun'] . ', ' . $user['desa']
                    . ', ' . $user['kabupaten'] . ' menunggu pemeriksaan.',
                    $user['kabupaten']);
                $pdo->commit();
            } catch (PDOException $e) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                kirimJson(500, ['error' => 'Gagal menyimpan laporan: ' . $e->getMessage()]);
            }

            kirimJson(201, ['id' => $idBaru, 'status' => 'Menunggu']);
        }

        if ($metode === 'PATCH') {
            $b = bacaBody();
            $statusBoleh = ['Disetujui', 'Ditolak', 'Dibatalkan'];
            if (empty($b['id']) || empty($b['status'])
                || !in_array($b['status'], $statusBoleh, true)) {
                kirimJson(422, ['error' => 'Status yang bisa diubah lewat sini: '
                    . implode(', ', $statusBoleh)
                    . '. Status Ditangani/Selesai berubah lewat catatan distribusi.']);
            }

            $laporanLama = ambilLaporan($pdo, $b['id']);
            if (!$laporanLama) {
                kirimJson(404, ['error' => 'Laporan tidak ditemukan.']);
            }

            if ($b['status'] === 'Dibatalkan') {
                wajibPelapor($pdo);
                pastikanBolehAkses($laporanLama, $user);
            } else {
                // Setujui/tolak khusus petugas wilayah laporan itu.
                wajibPetugas($pdo);
                pastikanWilayahPetugas($laporanLama, $user);
            }
            if ($laporanLama['status'] !== 'Menunggu') {
                kirimJson(422, ['error' => 'Laporan ini sudah tidak berstatus Menunggu, '
                    . 'jadi tidak bisa ' . ($b['status'] === 'Dibatalkan' ? 'dibatalkan' : 'diverifikasi ulang') . '.']);
            }
            if ($b['status'] === 'Ditolak' && empty(trim($b['alasan'] ?? ''))) {
                kirimJson(422, ['error' => 'Alasan penolakan diperlukan.']);
            }

            $pdo->beginTransaction();
            try {
                // Kunci barisnya: verifikasi bersamaan dari dua tab hanya satu
                // yang lolos, sisanya melihat status baru lalu rollback.
                $stmt = $pdo->prepare('SELECT status FROM laporan WHERE id = :id FOR UPDATE');
                $stmt->execute([':id' => $b['id']]);
                if ($stmt->fetchColumn() !== 'Menunggu') {
                    throw new Exception('Laporan ini sudah diproses. Muat ulang halaman.', 422);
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
                    $alasan = trim($b['alasan']);
                    tambahRiwayat($pdo, $b['id'], 'Laporan ditolak', $alasan);
                    tambahNotifikasi($pdo, $laporanLama['email_pelapor'], $b['id'],
                        'Laporan ditolak',
                        $b['id'] . ' belum bisa disetujui. Alasan petugas: ' . $alasan);
                } else {
                    tambahRiwayat($pdo, $b['id'], 'Laporan dibatalkan',
                        'Dibatalkan oleh pelapor.');
                }
                $pdo->commit();
            } catch (Exception $e) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                $kode = $e->getCode() === 422 ? 422 : 500;
                kirimJson($kode, ['error' => $kode === 422 ? $e->getMessage()
                    : 'Gagal mengubah status laporan: ' . $e->getMessage()]);
            }

            kirimJson(200, ['id' => $b['id'], 'status' => $b['status']]);
        }

        if ($metode === 'PUT') {
            $user = wajibPelapor($pdo);
            $b = bacaBody();
            if (empty($b['id'])) {
                kirimJson(422, ['error' => 'Isi id laporan yang akan diubah.']);
            }
            $laporanLama = ambilLaporan($pdo, $b['id']);
            if (!$laporanLama) {
                kirimJson(404, ['error' => 'Laporan tidak ditemukan.']);
            }
            pastikanBolehAkses($laporanLama, $user);
            if ($laporanLama['status'] !== 'Menunggu') {
                kirimJson(422, ['error' => 'Hanya laporan Menunggu yang bisa diubah.']);
            }
            if (isset($b['keluarga']) && (int) $b['keluarga'] < 1) {
                kirimJson(422, ['error' => 'Jumlah keluarga minimal 1.']);
            }
            if (isset($b['kebutuhan_liter']) && (int) $b['kebutuhan_liter'] < 50) {
                kirimJson(422, ['error' => 'Kebutuhan air minimal 50 liter.']);
            }
            if (array_key_exists('foto', $b)) {
                $b['foto'] = validasiFoto($b['foto']);
            }

            // kabupaten/desa/wilayah tidak bisa diubah pelapor.
            $kolomBoleh = ['pelapor', 'dusun',
                'anggota_keluarga', 'keluarga', 'kebutuhan_liter', 'kondisi',
                'deskripsi', 'kontak', 'telepon', 'foto'];
            $b['alamat_wilayah'] = trim($b['dusun'] ?? $laporanLama['dusun'])
                . ', ' . $user['desa'] . ', ' . $user['kabupaten'];
            $kolomBoleh[] = 'alamat_wilayah';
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

            $pdo->beginTransaction();
            try {
                $stmt = $pdo->prepare('SELECT status FROM laporan WHERE id = :id FOR UPDATE');
                $stmt->execute([':id' => $b['id']]);
                if ($stmt->fetchColumn() !== 'Menunggu') {
                    throw new Exception('Laporan ini sudah diproses petugas. Muat ulang halaman.', 422);
                }
                $stmt = $pdo->prepare('UPDATE laporan SET ' . implode(', ', $set) . ' WHERE id = :id');
                $stmt->execute($params);
                tambahRiwayat($pdo, $b['id'], 'Laporan diperbarui',
                    'Pelapor memperbaiki data laporan sebelum verifikasi.');
                $pdo->commit();
            } catch (Exception $e) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                $kode = $e->getCode() === 422 ? 422 : 500;
                kirimJson($kode, ['error' => $kode === 422 ? $e->getMessage()
                    : 'Gagal mengubah laporan: ' . $e->getMessage()]);
            }
            kirimJson(200, ['id' => $b['id'], 'pesan' => 'Laporan diperbarui.']);
        }

        kirimJson(405, ['error' => 'Metode tidak didukung.']);
    }
}
