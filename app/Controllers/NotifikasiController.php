<?php
/**
 * Controller OOP untuk endpoint notifikasi.php.
 * Logika bisnis dan kontrak HTTP dipertahankan dari versi sebelumnya.
 */
require_once __DIR__ . '/../../api/config.php';
require_once __DIR__ . '/ApiController.php';

final class NotifikasiController extends ApiController
{
    public function handle(): void
    {
        /**
         * Siaga Air — endpoint notifikasi user sesi.
         *
         * GET   api/notifikasi.php          daftar notifikasi user yang masuk
         * PATCH api/notifikasi.php          {semua:true} tandai semua dibaca
         * PATCH api/notifikasi.php          {id:123}     tandai satu dibaca
         *
         * Notifikasi dibuat otomatis oleh laporan.php/distribusi.php setiap
         * status laporan berubah; endpoint ini hanya membaca/menandai.
         */



        $pdo = db();
        $user = wajibLogin($pdo);
        $metode = $_SERVER['REQUEST_METHOD'];

        if ($metode === 'GET') {
            $stmt = $pdo->prepare(
                'SELECT * FROM notifikasi WHERE email = :email
                  ORDER BY tanggal DESC, id DESC'
            );
            $stmt->execute([':email' => $user['email']]);
            kirimJson(200, array_map('formatNotifikasi', $stmt->fetchAll()));
        }

        if ($metode === 'PATCH') {
            $b = bacaBody();
            if (!empty($b['semua'])) {
                $stmt = $pdo->prepare(
                    'UPDATE notifikasi SET dibaca = 1
                      WHERE email = :email AND dibaca = 0'
                );
                $stmt->execute([':email' => $user['email']]);
                kirimJson(200, ['pesan' => 'Semua notifikasi ditandai dibaca.']);
            }
            if (!empty($b['id'])) {
                // Hanya notifikasi milik user sesi yang boleh ditandai.
                $stmt = $pdo->prepare(
                    'UPDATE notifikasi SET dibaca = 1
                      WHERE id = :id AND email = :email'
                );
                $stmt->execute([':id' => (int) $b['id'], ':email' => $user['email']]);
                if ($stmt->rowCount() === 0) {
                    // Sudah dibaca sebelumnya juga menghasilkan rowCount 0 di MySQL;
                    // bedakan dari "tidak ada / bukan milikmu" dengan cek keberadaan.
                    $cek = $pdo->prepare(
                        'SELECT id FROM notifikasi WHERE id = :id AND email = :email'
                    );
                    $cek->execute([':id' => (int) $b['id'], ':email' => $user['email']]);
                    if (!$cek->fetch()) {
                        kirimJson(404, ['error' => 'Notifikasi tidak ditemukan.']);
                    }
                }
                kirimJson(200, ['pesan' => 'Notifikasi ditandai dibaca.']);
            }
            kirimJson(422, ['error' => 'Isi {semua:true} atau {id} notifikasi.']);
        }

        kirimJson(405, ['error' => 'Metode tidak didukung.']);
    }
}
