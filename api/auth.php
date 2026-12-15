<?php
/**
 * Siaga Air — endpoint akun (untuk versi lokal Laragon).
 *
 * POST api/auth.php  {aksi: "masuk", email, password}
 * POST api/auth.php  {aksi: "daftar", nama, email, telepon, password}
 * POST api/auth.php  {aksi: "profil", email, nama, telepon}
 * POST api/auth.php  {aksi: "ganti_sandi", email, password_lama, password_baru}
 *
 * Akun demo: warga@siagaair.id / warga123, petugas@siagaair.id / petugas123.
 */

require __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    kirimJson(405, ['error' => 'Gunakan POST.']);
}

$pdo = db();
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
    unset($user['password_hash']);
    kirimJson(200, $user);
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

    kirimJson(201, [
        'id' => (int) $pdo->lastInsertId(),
        'nama' => trim($b['nama']),
        'email' => $email,
        'peran' => 'warga',
    ]);
}

if ($aksi === 'profil') {
    if (empty($b['email']) || empty($b['nama']) || empty($b['telepon'])) {
        kirimJson(422, ['error' => 'Email, nama, dan telepon wajib diisi.']);
    }
    $stmt = $pdo->prepare(
        'UPDATE users SET nama = :nama, telepon = :telepon WHERE email = :email'
    );
    $stmt->execute([
        ':nama' => trim($b['nama']),
        ':telepon' => trim($b['telepon']),
        ':email' => strtolower(trim($b['email'])),
    ]);
    if ($stmt->rowCount() === 0) {
        kirimJson(404, ['error' => 'Akun tidak ditemukan.']);
    }
    kirimJson(200, ['email' => strtolower(trim($b['email'])), 'nama' => trim($b['nama'])]);
}

if ($aksi === 'ganti_sandi') {
    if (empty($b['email']) || empty($b['password_lama']) || empty($b['password_baru'])) {
        kirimJson(422, ['error' => 'Email, kata sandi lama, dan kata sandi baru wajib diisi.']);
    }
    if (strlen($b['password_baru']) < 6) {
        kirimJson(422, ['error' => 'Kata sandi baru minimal 6 karakter.']);
    }
    $stmt = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = :email');
    $stmt->execute([':email' => strtolower(trim($b['email']))]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($b['password_lama'], $user['password_hash'])) {
        kirimJson(401, ['error' => 'Kata sandi sekarang tidak cocok.']);
    }
    $stmt = $pdo->prepare('UPDATE users SET password_hash = :hash WHERE id = :id');
    $stmt->execute([
        ':hash' => password_hash($b['password_baru'], PASSWORD_DEFAULT),
        ':id' => $user['id'],
    ]);
    kirimJson(200, ['pesan' => 'Kata sandi berhasil diganti.']);
}

kirimJson(422, ['error' => 'aksi harus "masuk", "daftar", "profil", atau "ganti_sandi".']);
