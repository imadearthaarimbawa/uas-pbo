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
                 * POST api/auth.php {aksi:"keluar"}
         * POST api/auth.php {aksi:"profil", nama, telepon}            (wajib sesi)
         * POST api/auth.php {aksi:"ganti_sandi", password_lama,
         *                    password_baru}                            (wajib sesi)
         *
         * Registrasi publik DITUTUP: akun pelapor/petugas/admin dibuat
         * admin lewat api/admin.php. Profil/ganti sandi selalu memakai
         * user dari sesi, bukan email dari body.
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
            if (isset($user['aktif']) && !(int) $user['aktif']) {
                kirimJson(403, ['error' => 'Akun ini dinonaktifkan admin. Hubungi admin Siaga Air.']);
            }
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $user['id'];
            kirimJson(200, ['user' => userPublik($user)]);
        }

        if ($aksi === 'daftar') {
            kirimJson(403, ['error' => 'Pendaftaran publik ditutup. Akun pelapor dibuat oleh admin Siaga Air.']);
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

        kirimJson(422, ['error' => 'aksi harus "masuk", "keluar", "profil", atau "ganti_sandi".']);
    }
}
