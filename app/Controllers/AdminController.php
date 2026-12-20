<?php
/**
 * Controller OOP untuk endpoint admin.php — kelola pengguna.
 * Khusus peran admin (403 selainnya).
 *
 * GET    api/admin.php                 daftar semua pengguna
 * POST   api/admin.php                 {aksi:"tambah", nama, email, telepon,
 *                                       password, peran, kabupaten, desa}
 * PUT    api/admin.php                 {id, nama, telepon, peran,
 *                                       kabupaten, desa, aktif}
 * PATCH  api/admin.php                 {aksi:"aktif", id, aktif}
 * PATCH  api/admin.php                 {aksi:"reset_sandi", id, password_baru}
 *
 * Admin tidak memverifikasi/mendistribusikan laporan; itu tugas petugas
 * wilayah. Admin menjaga akun + memantau ringkasan se-Bali.
 */
require_once __DIR__ . '/../../api/config.php';
require_once __DIR__ . '/ApiController.php';

final class AdminController extends ApiController
{
    private const KABUPATEN = [
        'Kab. Badung', 'Kab. Bangli', 'Kab. Buleleng', 'Kab. Gianyar',
        'Kab. Jembrana', 'Kab. Karangasem', 'Kab. Klungkung',
        'Kab. Tabanan', 'Kota Denpasar',
    ];

    public function handle(): void
    {
        $pdo = db();
        $admin = wajibAdmin($pdo);
        $metode = $_SERVER['REQUEST_METHOD'];

        if ($metode === 'GET') {
            $semua = $pdo->query(
                'SELECT * FROM users ORDER BY peran ASC, kabupaten ASC, desa ASC, nama ASC'
            )->fetchAll();
            kirimJson(200, ['users' => array_map('userPublik', $semua)]);
        }

        $b = bacaBody();

        if ($metode === 'POST' && ($b['aksi'] ?? '') === 'tambah') {
            foreach (['nama', 'email', 'password', 'peran'] as $kolom) {
                if (empty($b[$kolom])) {
                    kirimJson(422, ['error' => "Kolom '$kolom' wajib diisi."]);
                }
            }
            $peran = $this->validasiPeranWilayah($b);
            if (!filter_var($b['email'], FILTER_VALIDATE_EMAIL)) {
                kirimJson(422, ['error' => 'Format email tidak valid.']);
            }
            if (strlen($b['password']) < 8) {
                kirimJson(422, ['error' => 'Kata sandi awal minimal 8 karakter.']);
            }
            $email = strtolower(trim($b['email']));
            $stmt = $pdo->prepare('SELECT id FROM users WHERE email = :email');
            $stmt->execute([':email' => $email]);
            if ($stmt->fetch()) {
                kirimJson(409, ['error' => 'Email sudah terdaftar.']);
            }
            $stmt = $pdo->prepare(
                'INSERT INTO users
                   (nama, email, password_hash, peran, telepon, kabupaten, desa, aktif)
                 VALUES (:nama, :email, :hash, :peran, :telepon, :kabupaten, :desa, 1)'
            );
            $stmt->execute([
                ':nama' => trim($b['nama']),
                ':email' => $email,
                ':hash' => password_hash($b['password'], PASSWORD_DEFAULT),
                ':peran' => $peran,
                ':telepon' => trim($b['telepon'] ?? ''),
                ':kabupaten' => $b['kabupaten'] ?? null,
                ':desa' => $b['desa'] ?? null,
            ]);
            $stmt = $pdo->prepare('SELECT * FROM users WHERE id = :id');
            $stmt->execute([':id' => (int) $pdo->lastInsertId()]);
            kirimJson(201, ['user' => userPublik($stmt->fetch())]);
        }

        if ($metode === 'PUT') {
            if (empty($b['id'])) {
                kirimJson(422, ['error' => 'Isi id pengguna yang diubah.']);
            }
            $target = $this->ambilPengguna($pdo, (int) $b['id']);
            $gabung = array_merge($target, $b);
            $peran = $this->validasiPeranWilayah($gabung);
            $aktif = array_key_exists('aktif', $b)
                ? ($b['aktif'] ? 1 : 0) : (int) $target['aktif'];
            if ((int) $target['id'] === (int) $admin['id']
                && ($peran !== 'admin' || !$aktif)) {
                kirimJson(422, ['error' => 'Admin tidak bisa menurunkan peran atau menonaktifkan akunnya sendiri.']);
            }
            $stmt = $pdo->prepare(
                'UPDATE users SET nama = :nama, telepon = :telepon, peran = :peran,
                        kabupaten = :kabupaten, desa = :desa, aktif = :aktif
                  WHERE id = :id'
            );
            $stmt->execute([
                ':nama' => trim($gabung['nama']),
                ':telepon' => trim($gabung['telepon'] ?? ''),
                ':peran' => $peran,
                ':kabupaten' => $gabung['kabupaten'] ?? null,
                ':desa' => $gabung['desa'] ?? null,
                ':aktif' => $aktif,
                ':id' => (int) $target['id'],
            ]);
            kirimJson(200, ['user' => userPublik($this->ambilPengguna($pdo, (int) $target['id']))]);
        }

        if ($metode === 'PATCH' && ($b['aksi'] ?? '') === 'aktif') {
            if (empty($b['id']) || !array_key_exists('aktif', $b)) {
                kirimJson(422, ['error' => 'Isi id dan status aktif.']);
            }
            $target = $this->ambilPengguna($pdo, (int) $b['id']);
            if ((int) $target['id'] === (int) $admin['id'] && !$b['aktif']) {
                kirimJson(422, ['error' => 'Admin tidak bisa menonaktifkan akunnya sendiri.']);
            }
            $stmt = $pdo->prepare('UPDATE users SET aktif = :aktif WHERE id = :id');
            $stmt->execute([
                ':aktif' => $b['aktif'] ? 1 : 0,
                ':id' => (int) $target['id'],
            ]);
            kirimJson(200, ['user' => userPublik($this->ambilPengguna($pdo, (int) $target['id']))]);
        }

        if ($metode === 'PATCH' && ($b['aksi'] ?? '') === 'reset_sandi') {
            if (empty($b['id']) || empty($b['password_baru'])) {
                kirimJson(422, ['error' => 'Isi id dan kata sandi baru.']);
            }
            if (strlen($b['password_baru']) < 8) {
                kirimJson(422, ['error' => 'Kata sandi baru minimal 8 karakter.']);
            }
            $target = $this->ambilPengguna($pdo, (int) $b['id']);
            $stmt = $pdo->prepare('UPDATE users SET password_hash = :hash WHERE id = :id');
            $stmt->execute([
                ':hash' => password_hash($b['password_baru'], PASSWORD_DEFAULT),
                ':id' => (int) $target['id'],
            ]);
            kirimJson(200, ['pesan' => 'Kata sandi ' . $target['email'] . ' berhasil direset.']);
        }

        kirimJson(422, ['error' => 'Aksi admin tidak dikenal.']);
    }

    private function ambilPengguna(PDO $pdo, int $id): array
    {
        $stmt = $pdo->prepare('SELECT * FROM users WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $user = $stmt->fetch();
        if (!$user) {
            kirimJson(404, ['error' => 'Pengguna tidak ditemukan.']);
        }
        return $user;
    }

    /** Peran valid + wilayah wajib sesuai peran. Mengembalikan peran. */
    private function validasiPeranWilayah(array $b): string
    {
        $peran = $b['peran'] ?? '';
        if (!in_array($peran, ['pelapor', 'petugas', 'admin'], true)) {
            kirimJson(422, ['error' => 'Peran harus pelapor, petugas, atau admin.']);
        }
        if ($peran !== 'admin'
            && !in_array($b['kabupaten'] ?? '', self::KABUPATEN, true)) {
            kirimJson(422, ['error' => 'Pilih kabupaten/kota wilayah Bali yang valid.']);
        }
        if ($peran === 'pelapor' && empty(trim($b['desa'] ?? ''))) {
            kirimJson(422, ['error' => 'Pelapor wajib punya desa/kelurahan.']);
        }
        return $peran;
    }
}
