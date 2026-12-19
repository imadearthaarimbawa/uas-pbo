<?php
/**
 * Controller OOP untuk endpoint auth.php.
 * Logika bisnis dan kontrak HTTP dipertahankan dari versi sebelumnya.
 */
require_once __DIR__ . '/../../api/config.php';
require_once __DIR__ . '/ApiController.php';

final class AuthController extends ApiController
{
    public function handle(): void
    {
        /**
         * Siaga Air — endpoint akun (mode API / Laragon, sesi PHP).
         *
         * GET  api/auth.php                       user sesi saat ini (401 bila belum masuk)
         * POST api/auth.php {aksi:"masuk", email, password}
         * POST api/auth.php {aksi:"daftar", nama, email, telepon, password}
         * POST api/auth.php {aksi:"keluar"}
         * POST api/auth.php {aksi:"profil", nama, telepon}            (wajib sesi)
         * POST api/auth.php {aksi:"ganti_sandi", password_lama,
         *                    password_baru}                            (wajib sesi)
         *
         * Profil/ganti sandi selalu memakai user dari sesi, bukan email dari
         * body, supaya akun lain tidak bisa diubah. Akun demo:
         * warga@siagaair.id / warga123, petugas@siagaair.id / petugas123.
         */



        $pdo = db();

        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $user = penggunaSesi($pdo);
            if (!$user) {
                kirimJson(401, ['error' => 'Belum masuk.']);
            }
            kirimJson(200, ['user' => userPublik($user)]);
        }

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            kirimJson(405, ['error' => 'Gunakan GET atau POST.']);
        }

        $b = bacaBody();
        $aksi = $b['aksi'] ?? '';

        if ($aksi === 'masuk') {
            if (empty($b['email']) || empty($b['password'])) {
                kirimJson(422, ['error' => 'Email dan kata sandi wajib diisi.']);
            }
            $stmt = $pdo->prepare('SELECT * FROM users WHERE email = :email');
            $stmt->execute([':email' => strtolower(trim($b['email']))]);
            $user = $stmt->fetch();
            if (!$user || !password_verify($b['password'], $user['password_hash'])) {
                kirimJson(401, ['error' => 'Email atau kata sandi salah.']);
            }
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $user['id'];
            kirimJson(200, ['user' => userPublik($user)]);
        }

        if ($aksi === 'daftar') {
            foreach (['nama', 'email', 'telepon', 'password'] as $kolom) {
                if (empty($b[$kolom])) {
                    kirimJson(422, ['error' => "Kolom '$kolom' wajib diisi."]);
                }
            }
            if (!filter_var($b['email'], FILTER_VALIDATE_EMAIL)) {
                kirimJson(422, ['error' => 'Format email tidak valid.']);
            }
            if (strlen($b['password']) < 6) {
                kirimJson(422, ['error' => 'Kata sandi minimal 6 karakter.']);
            }

            $email = strtolower(trim($b['email']));
            $stmt = $pdo->prepare('SELECT id FROM users WHERE email = :email');
            $stmt->execute([':email' => $email]);
            if ($stmt->fetch()) {
                kirimJson(409, ['error' => 'Email sudah terdaftar. Silakan masuk.']);
            }

            $stmt = $pdo->prepare(
                'INSERT INTO users (nama, email, password_hash, peran, telepon, wilayah)
                 VALUES (:nama, :email, :password_hash, :peran, :telepon, :wilayah)'
            );
            $stmt->execute([
                ':nama' => trim($b['nama']),
                ':email' => $email,
                ':password_hash' => password_hash($b['password'], PASSWORD_DEFAULT),
                ':peran' => 'warga',
                ':telepon' => trim($b['telepon']),
                ':wilayah' => $b['wilayah'] ?? 'Desa Ban',
            ]);

            $stmt = $pdo->prepare('SELECT * FROM users WHERE id = :id');
            $stmt->execute([':id' => (int) $pdo->lastInsertId()]);
            $user = $stmt->fetch();
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $user['id'];
            kirimJson(201, ['user' => userPublik($user)]);
        }

        if ($aksi === 'keluar') {
            $_SESSION = [];
            if (ini_get('session.use_cookies')) {
                $params = session_get_cookie_params();
                setcookie(session_name(), '', time() - 42000, $params['path'],
                    $params['domain'], $params['secure'], $params['httponly']);
            }
            session_destroy();
            kirimJson(200, ['pesan' => 'Sudah keluar.']);
        }

        if ($aksi === 'profil') {
            $user = wajibLogin($pdo);
            if (empty($b['nama']) || empty($b['telepon'])) {
                kirimJson(422, ['error' => 'Nama dan nomor telepon wajib diisi.']);
            }
            $stmt = $pdo->prepare(
                'UPDATE users SET nama = :nama, telepon = :telepon WHERE id = :id'
            );
            $stmt->execute([
                ':nama' => trim($b['nama']),
                ':telepon' => trim($b['telepon']),
                ':id' => (int) $user['id'],
            ]);
            $stmt = $pdo->prepare('SELECT * FROM users WHERE id = :id');
            $stmt->execute([':id' => (int) $user['id']]);
            kirimJson(200, ['user' => userPublik($stmt->fetch())]);
        }

        if ($aksi === 'ganti_sandi') {
            $user = wajibLogin($pdo);
            if (empty($b['password_lama']) || empty($b['password_baru'])) {
                kirimJson(422, ['error' => 'Kata sandi lama dan kata sandi baru wajib diisi.']);
            }
            if (strlen($b['password_baru']) < 6) {
                kirimJson(422, ['error' => 'Kata sandi baru minimal 6 karakter.']);
            }
            if (!password_verify($b['password_lama'], $user['password_hash'])) {
                kirimJson(401, ['error' => 'Kata sandi sekarang tidak cocok.']);
            }
            $stmt = $pdo->prepare('UPDATE users SET password_hash = :hash WHERE id = :id');
            $stmt->execute([
                ':hash' => password_hash($b['password_baru'], PASSWORD_DEFAULT),
                ':id' => (int) $user['id'],
            ]);
            kirimJson(200, ['pesan' => 'Kata sandi berhasil diganti.']);
        }

        kirimJson(422, ['error' => 'aksi harus "masuk", "daftar", "keluar", "profil", atau "ganti_sandi".']);
    }
}
