-- ============================================================
-- Siaga Air — skema database MySQL, lingkup Provinsi Bali
-- Fresh import: phpMyAdmin -> tab Import -> pilih file ini.
-- Di InfinityFree database sudah dibuatkan panel: HAPUS dua baris
-- CREATE DATABASE/USE di bawah, lalu import ke database tersebut.
-- Akun awal: 1 admin, 9 petugas wilayah, 27 pelapor desa/kelurahan.
-- Password awal ada di daftar akun terpisah (di luar repo), tersimpan
-- di sini sebagai hash bcrypt. Ganti setelah login pertama.
-- Seed: 26 laporan SA-002..SA-027 di 9 kabupaten/kota
-- (8 Menunggu, 6 Disetujui, 4 Ditangani, 8 Selesai),
-- penyaluran selesai SA-016 + SA-018 = 6.500 liter.
-- ============================================================

CREATE DATABASE IF NOT EXISTS siaga_air
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE siaga_air;

DROP TABLE IF EXISTS notifikasi;
DROP TABLE IF EXISTS riwayat_status;
DROP TABLE IF EXISTS distribusi;
DROP TABLE IF EXISTS laporan;
DROP TABLE IF EXISTS stok_tangki;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  peran ENUM('pelapor', 'petugas', 'admin') NOT NULL DEFAULT 'pelapor',
  telepon VARCHAR(20) DEFAULT NULL,
  kabupaten VARCHAR(60) DEFAULT NULL,
  desa VARCHAR(80) DEFAULT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_peran_wilayah (peran, kabupaten)
) ENGINE=InnoDB;

CREATE TABLE laporan (
  id VARCHAR(10) PRIMARY KEY,
  user_id INT UNSIGNED DEFAULT NULL,
  pelapor VARCHAR(100) NOT NULL,
  email_pelapor VARCHAR(150) NOT NULL,
  kabupaten VARCHAR(60) NOT NULL,
  desa VARCHAR(80) NOT NULL,
  wilayah VARCHAR(80) NOT NULL,
  dusun VARCHAR(100) NOT NULL,
  alamat_wilayah VARCHAR(200) DEFAULT NULL,
  anggota_keluarga INT UNSIGNED DEFAULT NULL,
  keluarga INT UNSIGNED NOT NULL,
  kebutuhan_liter INT UNSIGNED NOT NULL,
  kondisi VARCHAR(50) NOT NULL,
  deskripsi TEXT NOT NULL,
  kontak VARCHAR(100) NOT NULL,
  telepon VARCHAR(20) NOT NULL,
  foto LONGTEXT DEFAULT NULL,
  tanggal DATE NOT NULL,
  status ENUM('Menunggu', 'Disetujui', 'Ditangani', 'Selesai', 'Ditolak', 'Dibatalkan')
    NOT NULL DEFAULT 'Menunggu',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_laporan_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL,
  INDEX idx_laporan_wilayah (kabupaten, status)
) ENGINE=InnoDB;

CREATE TABLE distribusi (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  laporan_id VARCHAR(10) NOT NULL,
  tanggal DATE NOT NULL,
  volume_liter INT UNSIGNED NOT NULL,
  petugas VARCHAR(100) NOT NULL,
  status ENUM('Terjadwal', 'Selesai') NOT NULL DEFAULT 'Terjadwal',
  catatan TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_distribusi_laporan FOREIGN KEY (laporan_id) REFERENCES laporan(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE riwayat_status (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  laporan_id VARCHAR(10) NOT NULL,
  tanggal DATE NOT NULL,
  judul VARCHAR(100) NOT NULL,
  keterangan TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_riwayat_laporan FOREIGN KEY (laporan_id) REFERENCES laporan(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notifikasi (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  laporan_id VARCHAR(10) DEFAULT NULL,
  judul VARCHAR(120) NOT NULL,
  pesan TEXT NOT NULL,
  dibaca TINYINT(1) NOT NULL DEFAULT 0,
  tanggal DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifikasi_laporan FOREIGN KEY (laporan_id) REFERENCES laporan(id)
    ON DELETE CASCADE,
  INDEX idx_notifikasi_email (email, dibaca)
) ENGINE=InnoDB;

CREATE TABLE stok_tangki (
  id INT UNSIGNED PRIMARY KEY,
  kapasitas_liter INT UNSIGNED NOT NULL,
  sisa_liter INT UNSIGNED NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Akun awal Bali (hash bcrypt; password di daftar akun terpisah)
INSERT INTO users (id, nama, email, password_hash, peran, telepon, kabupaten, desa, aktif) VALUES
(1, 'Admin Siaga Air', 'admin@siagaair.id', '$2y$12$NJrgzoqKSE6li9ESslzmT./vBENnu5LmRvwcd.FH8j6s0/D4kKzRu', 'admin', '081200000001', NULL, NULL, 1),
(2, 'Petugas BPBD Kabupaten Badung', 'petugas.badung@siagaair.id', '$2y$12$0HTJt9tbe9YVwSos1HPKjui6TzYfqrUVdpwbL.pkv3Bbw49Z0ECEK', 'petugas', '081210000001', 'Kab. Badung', NULL, 1),
(3, 'Petugas BPBD Kabupaten Bangli', 'petugas.bangli@siagaair.id', '$2y$12$enadGQDt9nZjowclLtPhnOyGLU8mywehoefXg23QkwiPRfSeVlQHa', 'petugas', '081210000002', 'Kab. Bangli', NULL, 1),
(4, 'Petugas BPBD Kabupaten Buleleng', 'petugas.buleleng@siagaair.id', '$2y$12$TkHwtSjU8VAKv6n0JT0ZH.HvSpmQRqx2eLKd9KUvSeOQYfkon68lK', 'petugas', '081210000003', 'Kab. Buleleng', NULL, 1),
(5, 'Petugas BPBD Kabupaten Gianyar', 'petugas.gianyar@siagaair.id', '$2y$12$QZoAlGxFV6NXfZqJmaft4uSMP0cEgbW.hmAWnmTl3d3gRkiiMWYG2', 'petugas', '081210000004', 'Kab. Gianyar', NULL, 1),
(6, 'Petugas BPBD Kabupaten Jembrana', 'petugas.jembrana@siagaair.id', '$2y$12$W883duCYNJg0nS/eVPBQa.YJ7kkV4J6hlwPrx.b5/qnWAifYCz2Hm', 'petugas', '081210000005', 'Kab. Jembrana', NULL, 1),
(7, 'Petugas BPBD Kabupaten Karangasem', 'petugas.karangasem@siagaair.id', '$2y$12$QqT/nPcUfKhVvlU8wmWRQO7Inn3at.Cxh2o9g5SyyHkD.pHtgdUuC', 'petugas', '081210000006', 'Kab. Karangasem', NULL, 1),
(8, 'Petugas BPBD Kabupaten Klungkung', 'petugas.klungkung@siagaair.id', '$2y$12$WP8/aKDxDaylWCq4dO7KeOlq02cPKw5jvl8r7q8qqewjbCf7trGJ.', 'petugas', '081210000007', 'Kab. Klungkung', NULL, 1),
(9, 'Petugas BPBD Kabupaten Tabanan', 'petugas.tabanan@siagaair.id', '$2y$12$qNEPGcBgoKVbnWGjaIv2YuVJO7uiFA/m07OdVZ5up8/RHOdKww65m', 'petugas', '081210000008', 'Kab. Tabanan', NULL, 1),
(10, 'Petugas BPBD Kota Denpasar', 'petugas.denpasar@siagaair.id', '$2y$12$75rHuJDfRozIUa9vfD/9/e.i/5OvepncXkeEYrpUcMF9lwd875H46', 'petugas', '081210000009', 'Kota Denpasar', NULL, 1),
(11, 'Pelapor Desa Mengwi', 'pelapor.mengwi@siagaair.id', '$2y$12$tBKSTI0JBRL5u4UwZWfY8OKH6M49M49Nc3m/x9Z2H.GsGxncZ7jvq', 'pelapor', '081220000001', 'Kab. Badung', 'Desa Mengwi', 1),
(12, 'Pelapor Desa Abiansemal', 'pelapor.abiansemal@siagaair.id', '$2y$12$LyF8zumnw6iV776zJPvvsOlbniyqbL5CpYRckbt4TNya7JTZ2zXwe', 'pelapor', '081220000002', 'Kab. Badung', 'Desa Abiansemal', 1),
(13, 'Pelapor Desa Petang', 'pelapor.petang@siagaair.id', '$2y$12$IG0gmeJ5OJrqIzDIGtAe3eSzuf3NSfxHK40SP87a.subUEaR.eYq6', 'pelapor', '081220000003', 'Kab. Badung', 'Desa Petang', 1),
(14, 'Pelapor Desa Kintamani', 'pelapor.kintamani@siagaair.id', '$2y$12$Ny0rY.RXsZXJvVp5AkZAsOU7cX0K8sdquA8xP0yU6DaixXLGV6x/W', 'pelapor', '081220000004', 'Kab. Bangli', 'Desa Kintamani', 1),
(15, 'Pelapor Desa Tembuku', 'pelapor.tembuku@siagaair.id', '$2y$12$twa1Oik8w64O/Zh9ainGAeuO54ovoPZtu33VgLj/FV/aDGPCoCiIS', 'pelapor', '081220000005', 'Kab. Bangli', 'Desa Tembuku', 1),
(16, 'Pelapor Desa Susut', 'pelapor.susut@siagaair.id', '$2y$12$zqMxKkodWB38RMSaDtDSpuBLRTpkCHxfQBrANRkXFY/EBptxOV6Ym', 'pelapor', '081220000006', 'Kab. Bangli', 'Desa Susut', 1),
(17, 'Pelapor Desa Sukasada', 'pelapor.sukasada@siagaair.id', '$2y$12$.7f6tLAvfEzh9rkkDtRLXewHaq6b7MdK.uEIcTcwNZdnVaC9x1DkO', 'pelapor', '081220000007', 'Kab. Buleleng', 'Desa Sukasada', 1),
(18, 'Pelapor Desa Banjar', 'pelapor.banjar@siagaair.id', '$2y$12$jqjMdobZZtRDsEjAErM6bu4Nk9ozmMj0fVgRQtEGlSJ4NieUVDH/i', 'pelapor', '081220000008', 'Kab. Buleleng', 'Desa Banjar', 1),
(19, 'Pelapor Desa Gerokgak', 'pelapor.gerokgak@siagaair.id', '$2y$12$dDfth4OCL4lO69/lFHfYGO9lxwCGjBXgER58xw2hA5PZrQdgFsuxW', 'pelapor', '081220000009', 'Kab. Buleleng', 'Desa Gerokgak', 1),
(20, 'Pelapor Desa Ubud', 'pelapor.ubud@siagaair.id', '$2y$12$4sPEjw0TAB.O0PclPtRVG.DcQSL1qTYB1db9p1mrkg9FdUPOj0Rk6', 'pelapor', '081220000010', 'Kab. Gianyar', 'Desa Ubud', 1),
(21, 'Pelapor Desa Sukawati', 'pelapor.sukawati@siagaair.id', '$2y$12$zpsarEWnlgyRhXNay5cfQe5.1LIrTRSB2eLjwNi5tf5WX0QqvNx4G', 'pelapor', '081220000011', 'Kab. Gianyar', 'Desa Sukawati', 1),
(22, 'Pelapor Desa Blahbatuh', 'pelapor.blahbatuh@siagaair.id', '$2y$12$P1feuoNZudFYb3.WARS/6uI7rFD0B40wtDFAMu9IOg97tcOHgoTJq', 'pelapor', '081220000012', 'Kab. Gianyar', 'Desa Blahbatuh', 1),
(23, 'Pelapor Kelurahan Negara', 'pelapor.negara@siagaair.id', '$2y$12$cZV9MwgI5CougKypg8ONReCNwSJMFMcYjxlmL1jaRsjksuvuB3dui', 'pelapor', '081220000013', 'Kab. Jembrana', 'Kelurahan Negara', 1),
(24, 'Pelapor Desa Mendoyo', 'pelapor.mendoyo@siagaair.id', '$2y$12$CO5SG7WMO38PJk7jd3mpGutDqlzxKUsFOeX3GC4/eqfBz9ORiRPqC', 'pelapor', '081220000014', 'Kab. Jembrana', 'Desa Mendoyo', 1),
(25, 'Pelapor Desa Pekutatan', 'pelapor.pekutatan@siagaair.id', '$2y$12$t2YxCdNOX4iLWPApOvQYd.Hu0YIIgr/KyGnK7m44x6AB1unUU0D1W', 'pelapor', '081220000015', 'Kab. Jembrana', 'Desa Pekutatan', 1),
(26, 'Pelapor Desa Ban', 'pelapor.ban@siagaair.id', '$2y$12$pHapNzBFv6xi76GECFB7euUDcA/u8noLRHndJ5Gjsnl.YDVtC1eue', 'pelapor', '081220000016', 'Kab. Karangasem', 'Desa Ban', 1),
(27, 'Pelapor Desa Kubu', 'pelapor.kubu@siagaair.id', '$2y$12$sQD1skuIRM8BJwsw2AG8iuYn6NlEdEandplX9BfxR9NSh3Gumi7Pi', 'pelapor', '081220000017', 'Kab. Karangasem', 'Desa Kubu', 1),
(28, 'Pelapor Desa Rendang', 'pelapor.rendang@siagaair.id', '$2y$12$pCQoRdLezt9uU1aYeeF3sOzpxhv0zCuYhjQs8O0V8i5NscX3Zy2vi', 'pelapor', '081220000018', 'Kab. Karangasem', 'Desa Rendang', 1),
(29, 'Pelapor Kelurahan Semarapura', 'pelapor.semarapura@siagaair.id', '$2y$12$fJEkSCqMKP1hUlftDoTUjuzFMfrN4aF.f20g14a6oNMkwufuGMqlK', 'pelapor', '081220000019', 'Kab. Klungkung', 'Kelurahan Semarapura', 1),
(30, 'Pelapor Desa Banjarangkan', 'pelapor.banjarangkan@siagaair.id', '$2y$12$blQyIjK3/MTS8Hk78W8mTOTj9PwyxSdSYbXfkKrpjzOsCIuZqQ/ZC', 'pelapor', '081220000020', 'Kab. Klungkung', 'Desa Banjarangkan', 1),
(31, 'Pelapor Desa Dawan', 'pelapor.dawan@siagaair.id', '$2y$12$.H7o2nDwD5RLNQKhA0n0Q.ufIzY0R77PSXDpAynvcBlYmrZ7lTcdK', 'pelapor', '081220000021', 'Kab. Klungkung', 'Desa Dawan', 1),
(32, 'Pelapor Desa Kediri', 'pelapor.kediri@siagaair.id', '$2y$12$T3sKozEfZenPpquxkuUW1O.vLPsspu2gG93pwzzg2Opv7sYXyEzCy', 'pelapor', '081220000022', 'Kab. Tabanan', 'Desa Kediri', 1),
(33, 'Pelapor Desa Marga', 'pelapor.marga@siagaair.id', '$2y$12$kkgZrPpBEATBSBo.l1OhEeIC7dazQtvB2yJHqmh9ykhKeD1jB1.BW', 'pelapor', '081220000023', 'Kab. Tabanan', 'Desa Marga', 1),
(34, 'Pelapor Desa Penebel', 'pelapor.penebel@siagaair.id', '$2y$12$U8VbvQTfeOAa0r4A3UwWHed5UUBjx5lvU1DbRxb39RsKEW16SMbq2', 'pelapor', '081220000024', 'Kab. Tabanan', 'Desa Penebel', 1),
(35, 'Pelapor Kelurahan Sanur', 'pelapor.sanur@siagaair.id', '$2y$12$PqrMkAUMWYvTaC00YjqyRuAZjYA/YiJZaDfALn0ubjU7JhnpZBPWS', 'pelapor', '081220000025', 'Kota Denpasar', 'Kelurahan Sanur', 1),
(36, 'Pelapor Kelurahan Kesiman', 'pelapor.kesiman@siagaair.id', '$2y$12$zwimTtsVBjStTeAu41u08.gTx.uFii6r.I1NmdJOY2KRKUEY6lDNi', 'pelapor', '081220000026', 'Kota Denpasar', 'Kelurahan Kesiman', 1),
(37, 'Pelapor Desa Peguyangan', 'pelapor.peguyangan@siagaair.id', '$2y$12$7yIQUnZVqrdCO8a6NterheltaeCEpKmA.LPIzKIabsAkUQNShdGVe', 'pelapor', '081220000027', 'Kota Denpasar', 'Desa Peguyangan', 1);

-- 26 laporan contoh tersebar se-Bali
INSERT INTO laporan (id, user_id, pelapor, email_pelapor, kabupaten, desa, wilayah, dusun, alamat_wilayah, anggota_keluarga, keluarga, kebutuhan_liter, kondisi, deskripsi, kontak, telepon, tanggal, status) VALUES
('SA-002', 27, 'Pelapor Desa Kubu', 'pelapor.kubu@siagaair.id', 'Kab. Karangasem', 'Desa Kubu', 'Desa Kubu', 'Banjar Kubu', 'Banjar Kubu, Desa Kubu, Kab. Karangasem', 3, 5, 900, 'Terbatas', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Pelapor Desa Kubu', '081220000017', '2026-11-20', 'Selesai'),
('SA-003', 28, 'Pelapor Desa Rendang', 'pelapor.rendang@siagaair.id', 'Kab. Karangasem', 'Desa Rendang', 'Desa Rendang', 'Banjar Rendang', 'Banjar Rendang, Desa Rendang, Kab. Karangasem', 4, 6, 1100, 'Sangat terbatas', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Pelapor Desa Rendang', '081220000018', '2026-11-21', 'Selesai'),
('SA-004', 11, 'Pelapor Desa Mengwi', 'pelapor.mengwi@siagaair.id', 'Kab. Badung', 'Desa Mengwi', 'Desa Mengwi', 'Banjar Mengwi', 'Banjar Mengwi, Desa Mengwi, Kab. Badung', 5, 7, 1300, 'Terbatas', 'Bak penampungan bersama hampir kosong, kebutuhan minum dan masak mulai terganggu.', 'Pelapor Desa Mengwi', '081220000001', '2026-11-21', 'Ditangani'),
('SA-005', 12, 'Pelapor Desa Abiansemal', 'pelapor.abiansemal@siagaair.id', 'Kab. Badung', 'Desa Abiansemal', 'Desa Abiansemal', 'Banjar Abiansemal', 'Banjar Abiansemal, Desa Abiansemal, Kab. Badung', 6, 4, 800, 'Berkurang', 'Pipa distribusi dari sumber utama tidak mengalir, warga mengambil air ke desa sebelah.', 'Pelapor Desa Abiansemal', '081220000002', '2026-11-22', 'Menunggu'),
('SA-006', 14, 'Pelapor Desa Kintamani', 'pelapor.kintamani@siagaair.id', 'Kab. Bangli', 'Desa Kintamani', 'Desa Kintamani', 'Banjar Kintamani', 'Banjar Kintamani, Desa Kintamani, Kab. Bangli', 3, 8, 1500, 'Sangat terbatas', 'Air sumur berubah keruh dan berkurang, keluarga dengan balita dan lansia paling terdampak.', 'Pelapor Desa Kintamani', '081220000004', '2026-11-22', 'Disetujui'),
('SA-007', 15, 'Pelapor Desa Tembuku', 'pelapor.tembuku@siagaair.id', 'Kab. Bangli', 'Desa Tembuku', 'Desa Tembuku', 'Banjar Tembuku', 'Banjar Tembuku, Desa Tembuku, Kab. Bangli', 4, 6, 1000, 'Terbatas', 'Tandon dusun hanya terisi seperempat, pembagian air dilakukan bergiliran tiap dua hari.', 'Pelapor Desa Tembuku', '081220000005', '2026-11-23', 'Selesai'),
('SA-008', 17, 'Pelapor Desa Sukasada', 'pelapor.sukasada@siagaair.id', 'Kab. Buleleng', 'Desa Sukasada', 'Desa Sukasada', 'Banjar Sukasada', 'Banjar Sukasada, Desa Sukasada, Kab. Buleleng', 5, 3, 700, 'Berkurang', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Pelapor Desa Sukasada', '081220000007', '2026-11-23', 'Menunggu'),
('SA-009', 19, 'Pelapor Desa Gerokgak', 'pelapor.gerokgak@siagaair.id', 'Kab. Buleleng', 'Desa Gerokgak', 'Desa Gerokgak', 'Banjar Gerokgak', 'Banjar Gerokgak, Desa Gerokgak, Kab. Buleleng', 6, 9, 1700, 'Tidak tersedia', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Pelapor Desa Gerokgak', '081220000009', '2026-11-24', 'Disetujui'),
('SA-010', 20, 'Pelapor Desa Ubud', 'pelapor.ubud@siagaair.id', 'Kab. Gianyar', 'Desa Ubud', 'Desa Ubud', 'Banjar Ubud', 'Banjar Ubud, Desa Ubud, Kab. Gianyar', 3, 5, 950, 'Sangat terbatas', 'Bak penampungan bersama hampir kosong, kebutuhan minum dan masak mulai terganggu.', 'Pelapor Desa Ubud', '081220000010', '2026-11-24', 'Selesai'),
('SA-011', 21, 'Pelapor Desa Sukawati', 'pelapor.sukawati@siagaair.id', 'Kab. Gianyar', 'Desa Sukawati', 'Desa Sukawati', 'Banjar Sukawati', 'Banjar Sukawati, Desa Sukawati, Kab. Gianyar', 4, 10, 1900, 'Sangat terbatas', 'Pipa distribusi dari sumber utama tidak mengalir, warga mengambil air ke desa sebelah.', 'Pelapor Desa Sukawati', '081220000011', '2026-11-25', 'Ditangani'),
('SA-012', 23, 'Pelapor Kelurahan Negara', 'pelapor.negara@siagaair.id', 'Kab. Jembrana', 'Kelurahan Negara', 'Kelurahan Negara', 'Banjar Negara', 'Banjar Negara, Kelurahan Negara, Kab. Jembrana', 5, 2, 600, 'Terbatas', 'Air sumur berubah keruh dan berkurang, keluarga dengan balita dan lansia paling terdampak.', 'Pelapor Kelurahan Negara', '081220000013', '2026-11-25', 'Menunggu'),
('SA-013', 24, 'Pelapor Desa Mendoyo', 'pelapor.mendoyo@siagaair.id', 'Kab. Jembrana', 'Desa Mendoyo', 'Desa Mendoyo', 'Banjar Mendoyo', 'Banjar Mendoyo, Desa Mendoyo, Kab. Jembrana', 6, 7, 1400, 'Terbatas', 'Tandon dusun hanya terisi seperempat, pembagian air dilakukan bergiliran tiap dua hari.', 'Pelapor Desa Mendoyo', '081220000014', '2026-11-26', 'Disetujui'),
('SA-014', 29, 'Pelapor Kelurahan Semarapura', 'pelapor.semarapura@siagaair.id', 'Kab. Klungkung', 'Kelurahan Semarapura', 'Kelurahan Semarapura', 'Banjar Semarapura', 'Banjar Semarapura, Kelurahan Semarapura, Kab. Klungkung', 3, 8, 1600, 'Sangat terbatas', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Pelapor Kelurahan Semarapura', '081220000019', '2026-11-26', 'Selesai'),
('SA-015', 31, 'Pelapor Desa Dawan', 'pelapor.dawan@siagaair.id', 'Kab. Klungkung', 'Desa Dawan', 'Desa Dawan', 'Banjar Dawan', 'Banjar Dawan, Desa Dawan, Kab. Klungkung', 4, 5, 850, 'Berkurang', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Pelapor Desa Dawan', '081220000021', '2026-11-27', 'Menunggu'),
('SA-016', 32, 'Pelapor Desa Kediri', 'pelapor.kediri@siagaair.id', 'Kab. Tabanan', 'Desa Kediri', 'Desa Kediri', 'Banjar Kediri', 'Banjar Kediri, Desa Kediri, Kab. Tabanan', 5, 7, 2500, 'Sangat terbatas', 'Bak penampungan bersama hampir kosong, kebutuhan minum dan masak mulai terganggu.', 'Pelapor Desa Kediri', '081220000022', '2026-11-28', 'Selesai'),
('SA-017', 35, 'Pelapor Kelurahan Sanur', 'pelapor.sanur@siagaair.id', 'Kota Denpasar', 'Kelurahan Sanur', 'Kelurahan Sanur', 'Banjar Sanur', 'Banjar Sanur, Kelurahan Sanur, Kota Denpasar', 6, 6, 1200, 'Terbatas', 'Pipa distribusi dari sumber utama tidak mengalir, warga mengambil air ke desa sebelah.', 'Pelapor Kelurahan Sanur', '081220000025', '2026-11-28', 'Disetujui'),
('SA-018', 26, 'Pelapor Desa Ban', 'pelapor.ban@siagaair.id', 'Kab. Karangasem', 'Desa Ban', 'Desa Ban', 'Dusun Temakung', 'Dusun Temakung, Desa Ban, Kab. Karangasem', 3, 12, 4000, 'Sangat terbatas', 'Air sumur berubah keruh dan berkurang, keluarga dengan balita dan lansia paling terdampak.', 'Pelapor Desa Ban', '081220000016', '2026-12-05', 'Selesai'),
('SA-019', 36, 'Pelapor Kelurahan Kesiman', 'pelapor.kesiman@siagaair.id', 'Kota Denpasar', 'Kelurahan Kesiman', 'Kelurahan Kesiman', 'Banjar Kesiman', 'Banjar Kesiman, Kelurahan Kesiman, Kota Denpasar', 4, 4, 750, 'Berkurang', 'Tandon dusun hanya terisi seperempat, pembagian air dilakukan bergiliran tiap dua hari.', 'Pelapor Kelurahan Kesiman', '081220000026', '2026-11-29', 'Menunggu'),
('SA-020', 33, 'Pelapor Desa Marga', 'pelapor.marga@siagaair.id', 'Kab. Tabanan', 'Desa Marga', 'Desa Marga', 'Banjar Marga', 'Banjar Marga, Desa Marga, Kab. Tabanan', 5, 8, 1550, 'Sangat terbatas', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Pelapor Desa Marga', '081220000023', '2026-11-30', 'Disetujui'),
('SA-021', 16, 'Pelapor Desa Susut', 'pelapor.susut@siagaair.id', 'Kab. Bangli', 'Desa Susut', 'Desa Susut', 'Banjar Susut', 'Banjar Susut, Desa Susut, Kab. Bangli', 6, 9, 1750, 'Terbatas', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Pelapor Desa Susut', '081220000006', '2026-11-30', 'Selesai'),
('SA-022', 18, 'Pelapor Desa Banjar', 'pelapor.banjar@siagaair.id', 'Kab. Buleleng', 'Desa Banjar', 'Desa Banjar', 'Banjar Banjar', 'Banjar Banjar, Desa Banjar, Kab. Buleleng', 3, 11, 2100, 'Tidak tersedia', 'Bak penampungan bersama hampir kosong, kebutuhan minum dan masak mulai terganggu.', 'Pelapor Desa Banjar', '081220000008', '2026-12-01', 'Ditangani'),
('SA-023', 22, 'Pelapor Desa Blahbatuh', 'pelapor.blahbatuh@siagaair.id', 'Kab. Gianyar', 'Desa Blahbatuh', 'Desa Blahbatuh', 'Banjar Blahbatuh', 'Banjar Blahbatuh, Desa Blahbatuh, Kab. Gianyar', 4, 3, 650, 'Berkurang', 'Pipa distribusi dari sumber utama tidak mengalir, warga mengambil air ke desa sebelah.', 'Pelapor Desa Blahbatuh', '081220000012', '2026-12-01', 'Menunggu'),
('SA-024', 26, 'Pelapor Desa Ban', 'pelapor.ban@siagaair.id', 'Kab. Karangasem', 'Desa Ban', 'Desa Ban', 'Dusun Pengalusan', 'Dusun Pengalusan, Desa Ban, Kab. Karangasem', 5, 9, 2000, 'Sangat terbatas', 'Air sumur berubah keruh dan berkurang, keluarga dengan balita dan lansia paling terdampak.', 'Pelapor Desa Ban', '081220000016', '2026-12-07', 'Disetujui'),
('SA-025', 25, 'Pelapor Desa Pekutatan', 'pelapor.pekutatan@siagaair.id', 'Kab. Jembrana', 'Desa Pekutatan', 'Desa Pekutatan', 'Banjar Pekutatan', 'Banjar Pekutatan, Desa Pekutatan, Kab. Jembrana', 6, 2, 550, 'Terbatas', 'Tandon dusun hanya terisi seperempat, pembagian air dilakukan bergiliran tiap dua hari.', 'Pelapor Desa Pekutatan', '081220000015', '2026-12-02', 'Menunggu'),
('SA-026', 26, 'Pelapor Desa Ban', 'pelapor.ban@siagaair.id', 'Kab. Karangasem', 'Desa Ban', 'Desa Ban', 'Dusun Manikaji', 'Dusun Manikaji, Desa Ban, Kab. Karangasem', 3, 8, 1800, 'Sangat terbatas', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Pelapor Desa Ban', '081220000016', '2026-12-08', 'Ditangani'),
('SA-027', 26, 'Pelapor Desa Ban', 'pelapor.ban@siagaair.id', 'Kab. Karangasem', 'Desa Ban', 'Desa Ban', 'Dusun Panek', 'Dusun Panek, Desa Ban, Kab. Karangasem', 4, 6, 1200, 'Tidak tersedia', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Pelapor Desa Ban', '081220000016', '2026-12-09', 'Menunggu');

INSERT INTO distribusi (id, laporan_id, tanggal, volume_liter, petugas, status, catatan) VALUES
(1, 'SA-016', '2026-12-05', 2500, 'Petugas BPBD Kabupaten Tabanan', 'Selesai', 'Penyaluran air bersih dengan tangki ke titik kumpul dusun.'),
(2, 'SA-018', '2026-12-07', 4000, 'Petugas BPBD Kabupaten Karangasem', 'Selesai', 'Penyaluran air bersih dengan tangki ke titik kumpul dusun.'),
(3, 'SA-026', '2026-12-10', 1800, 'Petugas BPBD Kabupaten Karangasem', 'Terjadwal', 'Rencana penyaluran air bersih dengan tangki ke titik kumpul dusun.');

INSERT INTO riwayat_status (id, laporan_id, tanggal, judul, keterangan) VALUES
(1, 'SA-002', '2026-11-20', 'Laporan diterima', 'Pengajuan tercatat.'),
(2, 'SA-002', '2026-11-21', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(3, 'SA-003', '2026-11-21', 'Laporan diterima', 'Pengajuan tercatat.'),
(4, 'SA-003', '2026-11-22', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(5, 'SA-004', '2026-11-21', 'Laporan diterima', 'Pengajuan tercatat.'),
(6, 'SA-004', '2026-11-22', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(7, 'SA-005', '2026-11-22', 'Laporan diterima', 'Pengajuan tercatat.'),
(8, 'SA-006', '2026-11-22', 'Laporan diterima', 'Pengajuan tercatat.'),
(9, 'SA-006', '2026-11-23', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(10, 'SA-007', '2026-11-23', 'Laporan diterima', 'Pengajuan tercatat.'),
(11, 'SA-007', '2026-11-24', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(12, 'SA-008', '2026-11-23', 'Laporan diterima', 'Pengajuan tercatat.'),
(13, 'SA-009', '2026-11-24', 'Laporan diterima', 'Pengajuan tercatat.'),
(14, 'SA-009', '2026-11-25', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(15, 'SA-010', '2026-11-24', 'Laporan diterima', 'Pengajuan tercatat.'),
(16, 'SA-010', '2026-11-25', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(17, 'SA-011', '2026-11-25', 'Laporan diterima', 'Pengajuan tercatat.'),
(18, 'SA-011', '2026-11-26', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(19, 'SA-012', '2026-11-25', 'Laporan diterima', 'Pengajuan tercatat.'),
(20, 'SA-013', '2026-11-26', 'Laporan diterima', 'Pengajuan tercatat.'),
(21, 'SA-013', '2026-11-27', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(22, 'SA-014', '2026-11-26', 'Laporan diterima', 'Pengajuan tercatat.'),
(23, 'SA-014', '2026-11-27', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(24, 'SA-015', '2026-11-27', 'Laporan diterima', 'Pengajuan tercatat.'),
(25, 'SA-016', '2026-11-28', 'Laporan diterima', 'Pengajuan tercatat.'),
(26, 'SA-016', '2026-11-29', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(27, 'SA-016', '2026-12-05', 'Penyaluran selesai', '2.500 liter air bersih disalurkan ke Desa Kediri.'),
(28, 'SA-017', '2026-11-28', 'Laporan diterima', 'Pengajuan tercatat.'),
(29, 'SA-017', '2026-11-29', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(30, 'SA-018', '2026-12-05', 'Laporan diterima', 'Pengajuan tercatat.'),
(31, 'SA-018', '2026-12-06', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(32, 'SA-018', '2026-12-07', 'Penyaluran selesai', '4.000 liter air bersih disalurkan ke Desa Ban.'),
(33, 'SA-019', '2026-11-29', 'Laporan diterima', 'Pengajuan tercatat.'),
(34, 'SA-020', '2026-11-30', 'Laporan diterima', 'Pengajuan tercatat.'),
(35, 'SA-020', '2026-12-01', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(36, 'SA-021', '2026-11-30', 'Laporan diterima', 'Pengajuan tercatat.'),
(37, 'SA-021', '2026-12-01', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(38, 'SA-022', '2026-12-01', 'Laporan diterima', 'Pengajuan tercatat.'),
(39, 'SA-022', '2026-12-02', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(40, 'SA-023', '2026-12-01', 'Laporan diterima', 'Pengajuan tercatat.'),
(41, 'SA-024', '2026-12-07', 'Laporan diterima', 'Pengajuan tercatat.'),
(42, 'SA-024', '2026-12-08', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(43, 'SA-025', '2026-12-02', 'Laporan diterima', 'Pengajuan tercatat.'),
(44, 'SA-026', '2026-12-08', 'Laporan diterima', 'Pengajuan tercatat.'),
(45, 'SA-026', '2026-12-08', 'Laporan disetujui', 'Data kebutuhan terverifikasi.'),
(46, 'SA-026', '2026-12-09', 'Distribusi dijadwalkan', 'Rencana penyaluran 10 Des 2026.'),
(47, 'SA-027', '2026-12-09', 'Laporan diterima', 'Pengajuan tercatat.');

INSERT INTO stok_tangki (id, kapasitas_liter, sisa_liter) VALUES (1, 20000, 13500);

INSERT INTO notifikasi (id, email, laporan_id, judul, pesan, dibaca, tanggal) VALUES
(1, 'pelapor.ban@siagaair.id', 'SA-018', 'Penyaluran selesai', 'SA-018: 4.000 liter air bersih sudah disalurkan ke Dusun Temakung.', 1, '2026-12-07'),
(2, 'pelapor.ban@siagaair.id', 'SA-024', 'Laporan disetujui', 'SA-024 lolos verifikasi dan masuk antrean penjadwalan tangki.', 0, '2026-12-08'),
(3, 'pelapor.ban@siagaair.id', 'SA-026', 'Penyaluran dijadwalkan', 'SA-026: tangki 1.800 liter dijadwalkan datang 10 Des 2026. Siapkan jeriken di titik kumpul dusun.', 0, '2026-12-09'),
(4, 'petugas.karangasem@siagaair.id', 'SA-027', 'Laporan prioritas tinggi', 'SA-027 dari Dusun Panek, Desa Ban masuk dengan skor prioritas 8/12 dan air tidak tersedia.', 0, '2026-12-09');
