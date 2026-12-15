<?php
/**
 * Siaga Air — konfigurasi koneksi database (Laragon).
 *
 * Pengaturan bawaan Laragon: host localhost, user root, password kosong.
 * Kalau MySQL kamu memakai password, isi DB_PASS di bawah.
 *
 * Catatan: API PHP ini hanya berjalan di server lokal (Laragon/Apache).
 * Versi online di GitHub Pages memakai localStorage karena GitHub Pages
 * tidak menjalankan PHP/MySQL.
 */

define('DB_HOST', 'localhost');
define('DB_NAME', 'siaga_air');
define('DB_USER', 'root');
define('DB_PASS', '');

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]);
        } catch (PDOException $e) {
            kirimJson(500, [
                'error' => 'Gagal terhubung ke database. Pastikan MySQL di Laragon '
                    . 'sudah Start dan database siaga_air sudah diimpor dari database/schema.sql.',
            ]);
        }
    }
    return $pdo;
}

function kirimJson(int $kode, $data): void
{
    http_response_code($kode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Baca body request JSON menjadi array asosiatif. */
function bacaBody(): array
{
    $mentah = file_get_contents('php://input');
    $data = json_decode($mentah, true);
    return is_array($data) ? $data : [];
}

function tambahRiwayat(PDO $pdo, string $laporanId, string $judul, string $keterangan): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO riwayat_status (laporan_id, tanggal, judul, keterangan)
         VALUES (:laporan_id, CURDATE(), :judul, :keterangan)'
    );
    $stmt->execute([
        ':laporan_id' => $laporanId,
        ':judul' => $judul,
        ':keterangan' => $keterangan,
    ]);
}

function tambahNotifikasi(PDO $pdo, string $email, ?string $laporanId, string $judul, string $pesan): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO notifikasi (email, laporan_id, judul, pesan, tanggal)
         VALUES (:email, :laporan_id, :judul, :pesan, CURDATE())'
    );
    $stmt->execute([
        ':email' => $email,
        ':laporan_id' => $laporanId,
        ':judul' => $judul,
        ':pesan' => $pesan,
    ]);
}
