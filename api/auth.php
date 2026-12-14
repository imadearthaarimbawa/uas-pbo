<?php
/**
 * Siaga Air — endpoint akun (untuk versi lokal Laragon).
 *
 * POST api/auth.php  {aksi: "masuk", email, password}
 * POST api/auth.php  {aksi: "daftar", nama, email, telepon, password}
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

kirimJson(422, ['error' => 'aksi harus "masuk" atau "daftar".']);
