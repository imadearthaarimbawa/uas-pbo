<?php
/**
 * Siaga Air — konfigurasi koneksi database + pembantu bersama API.
 *
 * Pengaturan bawaan Laragon: host localhost, user root, password kosong.
 * Untuk InfinityFree: DB_HOST/DB_NAME/DB_USER/DB_PASS diisi dari panel
 * MySQL InfinityFree (host BUKAN localhost, nama database & user
 * berprefix, mis. if0_12345678_siaga_air). Lihat README bagian deploy.
 *
 * API ini berjalan di Laragon lokal atau hosting PHP/MySQL. Frontend
 * mendeteksi mode lewat api/health.php: bila health sukses, semua data
 * dibaca/ditulis ke MySQL lewat endpoint di folder ini; bila gagal
 * (mis. GitHub Pages yang statis), frontend memakai localStorage.
 */

define('DB_HOST', 'localhost');
define('DB_NAME', 'siaga_air');
define('DB_USER', 'root');
define('DB_PASS', '');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Sesi login PHP (cookie same-origin). Path '/' supaya cookie terkirim
// untuk halaman di root maupun endpoint di /api.
if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

/** Coba konek; kembalikan PDO atau null (pesan galat di $galat). */
function koneksiDb(&$galat = null): ?PDO
{
    return DatabaseConnection::connect($galat);
}

function db(): PDO
{
    $galat = null;
    $pdo = koneksiDb($galat);
    if ($pdo === null) {
        kirimJson(503, ['ok' => false, 'error' => $galat]);
    }
    return $pdo;
}

function kirimJson(int $kode, $data): void
{
    JsonResponse::send($kode, $data);
}

/** Baca body request JSON menjadi array asosiatif. */
function bacaBody(): array
{
    return JsonRequest::body();
}

/* ---------------- Sesi & guard peran ---------------- */

/** Bentuk user yang aman dikirim ke frontend (tanpa password_hash). */
function userPublik(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'nama' => $user['nama'],
        'email' => $user['email'],
        'peran' => $user['peran'],
        'telepon' => $user['telepon'],
        'kabupaten' => $user['kabupaten'] ?? null,
        'desa' => $user['desa'] ?? null,
        'aktif' => !isset($user['aktif']) || (bool) $user['aktif'],
        'wilayah' => !empty($user['desa'])
            ? $user['desa'] . ', ' . ($user['kabupaten'] ?? '')
            : ($user['kabupaten'] ?? 'Provinsi Bali'),
    ];
}

/** User dari sesi PHP saat ini, atau null bila belum masuk. */
function penggunaSesi(PDO $pdo): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    $stmt = $pdo->prepare('SELECT * FROM users WHERE id = :id');
    $stmt->execute([':id' => (int) $_SESSION['user_id']]);
    $user = $stmt->fetch();
    if (!$user || (isset($user['aktif']) && !(int) $user['aktif'])) {
        return null; // akun nonaktif dianggap tidak punya sesi
    }
    return $user;
}

/** Wajib masuk; balas 401 bila belum. Mengembalikan baris user. */
function wajibLogin(PDO $pdo): array
{
    $user = penggunaSesi($pdo);
    if (!$user) {
        kirimJson(401, ['error' => 'Silakan masuk terlebih dahulu.']);
    }
    return $user;
}

/** Wajib petugas; sesi warga ditolak 403. */
function wajibPetugas(PDO $pdo): array
{
    $user = wajibLogin($pdo);
    if ($user['peran'] !== 'petugas') {
        kirimJson(403, ['error' => 'Halaman ini khusus petugas wilayah.']);
    }
    return $user;
}

/** Wajib pelapor; sesi petugas/admin ditolak 403. */
function wajibPelapor(PDO $pdo): array
{
    $user = wajibLogin($pdo);
    if ($user['peran'] !== 'pelapor') {
        kirimJson(403, ['error' => 'Halaman ini khusus pelapor desa.']);
    }
    return $user;
}

/** Alias lama supaya pemanggilan lama tidak pecah. */
function wajibWarga(PDO $pdo): array
{
    return wajibPelapor($pdo);
}

/** Wajib admin; selain admin ditolak 403. */
function wajibAdmin(PDO $pdo): array
{
    $user = wajibLogin($pdo);
    if ($user['peran'] !== 'admin') {
        kirimJson(403, ['error' => 'Halaman ini khusus admin Siaga Air.']);
    }
    return $user;
}

/** Petugas hanya boleh menangani laporan kabupatennya sendiri. */
function pastikanWilayahPetugas(array $laporan, array $user): void
{
    if ($user['peran'] === 'petugas'
        && ($laporan['kabupaten'] ?? null) !== ($user['kabupaten'] ?? null)) {
        kirimJson(403, ['error' => 'Laporan ini di luar wilayah tugasmu ('
            . ($user['kabupaten'] ?? '-') . ').']);
    }
}

/**
 * Laporan milik user ini? Kepemilikan murni lewat user_id: email pelapor
 * seed contoh tidak terverifikasi, jadi tidak boleh jadi kunci akses.
 */
function laporanMilik(array $laporan, array $user): bool
{
    return isset($laporan['user_id']) && $laporan['user_id'] !== null
        && (int) $laporan['user_id'] === (int) $user['id'];
}

/* ---------------- Pemformatan baris -> bentuk frontend ---------------- */

function formatLaporan(array $l): array
{
    return [
        'id' => $l['id'],
        'userId' => isset($l['user_id']) && $l['user_id'] !== null ? (int) $l['user_id'] : null,
        'pelapor' => $l['pelapor'],
        'emailPelapor' => $l['email_pelapor'],
        'kabupaten' => $l['kabupaten'] ?? null,
        'desa' => $l['desa'] ?? $l['wilayah'],
        'wilayah' => $l['wilayah'],
        'dusun' => $l['dusun'],
        'alamatWilayah' => $l['alamat_wilayah'],
        'anggotaKeluarga' => isset($l['anggota_keluarga']) && $l['anggota_keluarga'] !== null
            ? (int) $l['anggota_keluarga'] : null,
        'keluarga' => (int) $l['keluarga'],
        'kebutuhanLiter' => (int) $l['kebutuhan_liter'],
        'kondisi' => $l['kondisi'],
        'deskripsi' => $l['deskripsi'],
        'kontak' => $l['kontak'],
        'telepon' => $l['telepon'],
        'foto' => $l['foto'] ?? null,
        'tanggal' => $l['tanggal'],
        'status' => $l['status'],
    ];
}

function formatDistribusi(array $d): array
{
    return [
        'id' => (int) $d['id'],
        'laporanId' => $d['laporan_id'],
        'tanggal' => $d['tanggal'],
        'volumeLiter' => (int) $d['volume_liter'],
        'petugas' => $d['petugas'],
        'status' => $d['status'],
        'catatan' => $d['catatan'],
    ];
}

function formatRiwayat(array $r): array
{
    return [
        'id' => (int) $r['id'],
        'laporanId' => $r['laporan_id'],
        'tanggal' => $r['tanggal'],
        'judul' => $r['judul'],
        'keterangan' => $r['keterangan'],
    ];
}

function formatNotifikasi(array $n): array
{
    return [
        'id' => (int) $n['id'],
        'email' => $n['email'],
        'laporanId' => $n['laporan_id'],
        'judul' => $n['judul'],
        'pesan' => $n['pesan'],
        'dibaca' => (bool) $n['dibaca'],
        'tanggal' => $n['tanggal'],
    ];
}

function ambilStokTangki(PDO $pdo, bool $kunci = false): array
{
    // $kunci=true di dalam transaksi perubahan stok: baris dikunci
    // FOR UPDATE supaya dua penyaluran bersamaan tidak saling menimpa.
    $sql = 'SELECT * FROM stok_tangki WHERE id = 1' . ($kunci ? ' FOR UPDATE' : '');
    $stok = $pdo->query($sql)->fetch();
    if (!$stok) {
        $pdo->exec('INSERT INTO stok_tangki (id, kapasitas_liter, sisa_liter)
                    VALUES (1, 20000, 13500)');
        $stok = $pdo->query('SELECT * FROM stok_tangki WHERE id = 1')->fetch();
    }
    return [
        'kapasitas' => (int) $stok['kapasitas_liter'],
        'sisa' => (int) $stok['sisa_liter'],
    ];
}

/** Agregat seluruh data (untuk hero halaman masuk & dasbor). */
function statistikGlobal(PDO $pdo, ?string $kabupaten = null): array
{
    $whereKab = $kabupaten ? ' WHERE kabupaten = :kabupaten' : '';
    $stmtStatus = $pdo->prepare(
        'SELECT status, COUNT(*) AS jumlah FROM laporan' . $whereKab . ' GROUP BY status'
    );
    $stmtStatus->execute($kabupaten ? [':kabupaten' => $kabupaten] : []);
    $perStatus = $stmtStatus->fetchAll();
    $s = [
        'total' => 0, 'menunggu' => 0, 'disetujui' => 0, 'ditangani' => 0,
        'selesai' => 0, 'ditolak' => 0, 'dibatalkan' => 0,
        'airTercatat' => 0, 'penyaluranSelesai' => 0, 'keluargaPenerima' => 0,
        'perKabupaten' => [],
    ];
    foreach (['Kab. Badung', 'Kab. Bangli', 'Kab. Buleleng', 'Kab. Gianyar',
              'Kab. Jembrana', 'Kab. Karangasem', 'Kab. Klungkung',
              'Kab. Tabanan', 'Kota Denpasar'] as $kab) {
        $s['perKabupaten'][$kab] = ['total' => 0, 'menunggu' => 0,
            'selesai' => 0, 'airTercatat' => 0];
    }
    foreach ($perStatus as $baris) {
        $kunci = strtolower($baris['status']);
        if (isset($s[$kunci])) {
            $s[$kunci] = (int) $baris['jumlah'];
        }
        if ($baris['status'] !== 'Dibatalkan') {
            $s['total'] += (int) $baris['jumlah'];
        }
    }
    $stmtSalur = $pdo->prepare(
        "SELECT COALESCE(SUM(d.volume_liter), 0) AS air,
                COUNT(*) AS penyaluran,
                COALESCE(SUM(l.keluarga), 0) AS keluarga
           FROM distribusi d
           JOIN laporan l ON l.id = d.laporan_id
          WHERE d.status = 'Selesai'"
        . ($kabupaten ? ' AND l.kabupaten = :kabupaten' : '')
    );
    $stmtSalur->execute($kabupaten ? [':kabupaten' => $kabupaten] : []);
    $salur = $stmtSalur->fetch();
    $perKab = $pdo->query(
        "SELECT kabupaten, status, COUNT(*) AS jumlah FROM laporan
          WHERE status <> 'Dibatalkan' GROUP BY kabupaten, status"
    )->fetchAll();
    foreach ($perKab as $baris) {
        if (!isset($s['perKabupaten'][$baris['kabupaten']])) continue;
        $s['perKabupaten'][$baris['kabupaten']]['total'] += (int) $baris['jumlah'];
        if ($baris['status'] === 'Menunggu') {
            $s['perKabupaten'][$baris['kabupaten']]['menunggu'] = (int) $baris['jumlah'];
        }
        if ($baris['status'] === 'Selesai') {
            $s['perKabupaten'][$baris['kabupaten']]['selesai'] = (int) $baris['jumlah'];
        }
    }
    $airPerKab = $pdo->query(
        "SELECT l.kabupaten, COALESCE(SUM(d.volume_liter), 0) AS air
           FROM distribusi d JOIN laporan l ON l.id = d.laporan_id
          WHERE d.status = 'Selesai' GROUP BY l.kabupaten"
    )->fetchAll();
    foreach ($airPerKab as $baris) {
        if (isset($s['perKabupaten'][$baris['kabupaten']])) {
            $s['perKabupaten'][$baris['kabupaten']]['airTercatat'] = (int) $baris['air'];
        }
    }
    $s['airTercatat'] = (int) $salur['air'];
    $s['penyaluranSelesai'] = (int) $salur['penyaluran'];
    $s['keluargaPenerima'] = (int) $salur['keluarga'];
    return $s;
}

/** Tren laporan 7 hari, berakhir di tanggal laporan terbaru. */
function trenLaporanServer(PDO $pdo, ?string $kabupaten = null): array
{
    $tren = [];
    $terbaru = $pdo->query('SELECT MAX(tanggal) FROM laporan')->fetchColumn();
    if ($terbaru) {
        $stmt = $pdo->prepare(
            "SELECT COUNT(*) FROM laporan
              WHERE tanggal = :tanggal AND status <> 'Dibatalkan'"
            . ($kabupaten ? ' AND kabupaten = :kabupaten' : '')
        );
        for ($i = 6; $i >= 0; $i--) {
            $tgl = date('Y-m-d', strtotime($terbaru . ' -' . $i . ' days'));
            $params = [':tanggal' => $tgl];
            if ($kabupaten) $params[':kabupaten'] = $kabupaten;
            $stmt->execute($params);
            $tren[] = ['tanggal' => $tgl, 'jumlah' => (int) $stmt->fetchColumn()];
        }
    }
    return $tren;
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

/** Notifikasi ke semua akun petugas (untuk laporan baru). */
function tambahNotifikasiPetugas(PDO $pdo, string $laporanId, string $judul, string $pesan, ?string $kabupaten = null): void
{
    // Hanya petugas wilayah laporan itu (dan yang masih aktif).
    $stmt = $pdo->prepare(
        "SELECT email FROM users
          WHERE peran = 'petugas' AND aktif = 1"
        . ($kabupaten ? ' AND kabupaten = :kabupaten' : '')
    );
    $stmt->execute($kabupaten ? [':kabupaten' => $kabupaten] : []);
    foreach ($stmt->fetchAll() as $petugas) {
        tambahNotifikasi($pdo, $petugas['email'], $laporanId, $judul, $pesan);
    }
}


/* ==================== OOP infrastructure layer ==================== */

/** Encapsulates the shared PDO connection and its cached failure state. */
final class DatabaseConnection
{
    private static ?PDO $connection = null;
    private static ?string $lastError = null;

    public static function connect(?string &$error = null): ?PDO
    {
        if (self::$connection !== null) return self::$connection;
        if (self::$lastError !== null) { $error = self::$lastError; return null; }
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        try {
            self::$connection = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            return self::$connection;
        } catch (PDOException $e) {
            self::$lastError = 'Gagal terhubung ke database. Pastikan '
                . 'MySQL menyala (Laragon Start / hosting aktif), kredensial '
                . 'api/config.php benar, lalu impor '
                . 'database/schema.sql lewat phpMyAdmin.';
            $error = self::$lastError;
            return null;
        }
    }
}

/** Encapsulates JSON response output and HTTP status handling. */
final class JsonResponse
{
    public static function send(int $status, $payload): void
    {
        http_response_code($status);
        echo json_encode($payload, JSON_UNESCAPED_UNICODE);
        exit;
    }
}

/** Encapsulates decoding of JSON request bodies. */
final class JsonRequest
{
    public static function body(): array
    {
        $decoded = json_decode(file_get_contents('php://input'), true);
        return is_array($decoded) ? $decoded : [];
    }
}

// Backward-compatible procedural adapters preserve all existing API helpers.
