-- ============================================================
-- Siaga Air — skema database MySQL (untuk Laragon / phpMyAdmin)
-- Cara pakai: buka phpMyAdmin -> tab Import -> pilih file ini.
-- Database "siaga_air" akan dibuat otomatis.
-- Akun demo: warga@siagaair.id / warga123
--            petugas@siagaair.id / petugas123
-- (password_hash di bawah adalah hash bcrypt dari password demo)
--
-- Data contoh sesuai desain Figma: 26 laporan SA-002..SA-027
-- (8 Menunggu, 6 Disetujui, 4 Ditangani, 8 Selesai).
-- Penyaluran Selesai: SA-016 (2.500 L) + SA-018 (4.000 L) = 6.500 L,
-- 19 keluarga penerima. SA-026 terjadwal 10 Des 2026 (1.800 L)
-- belum dihitung sebagai air tersalurkan.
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
  peran ENUM('warga', 'petugas') NOT NULL DEFAULT 'warga',
  telepon VARCHAR(20) DEFAULT NULL,
  wilayah VARCHAR(100) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE laporan (
  id VARCHAR(10) PRIMARY KEY,
  user_id INT UNSIGNED DEFAULT NULL,
  pelapor VARCHAR(100) NOT NULL,
  email_pelapor VARCHAR(150) NOT NULL,
  wilayah VARCHAR(100) NOT NULL,
  dusun VARCHAR(100) NOT NULL,
  alamat_wilayah VARCHAR(200) DEFAULT NULL,
  anggota_keluarga INT UNSIGNED DEFAULT NULL,
  keluarga INT UNSIGNED NOT NULL,
  kebutuhan_liter INT UNSIGNED NOT NULL,
  kondisi VARCHAR(50) NOT NULL,
  deskripsi TEXT NOT NULL,
  kontak VARCHAR(100) NOT NULL,
  telepon VARCHAR(20) NOT NULL,
  foto LONGTEXT DEFAULT NULL, -- dataURL JPEG hasil perkecil di browser
  tanggal DATE NOT NULL,
  status ENUM('Menunggu', 'Disetujui', 'Ditangani', 'Selesai', 'Ditolak', 'Dibatalkan')
    NOT NULL DEFAULT 'Menunggu',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_laporan_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL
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

-- Akun demo (password: warga123 / petugas123)
INSERT INTO users (id, nama, email, password_hash, peran, telepon, wilayah) VALUES
(1, 'Warga Demo', 'warga@siagaair.id', '$2b$12$VcXoBuRopcW0nxIuYEpzy.nKP6oQGq4aZJY5UDti71FL2OOMEPKN2', 'warga', '081234567890', 'Desa Ban'),
(2, 'Petugas Demo', 'petugas@siagaair.id', '$2b$12$T5I9eUdELsDeDKBpWvnaP.qDr.dKXuDsWn9P5uJWsg8Q1jFta5PI.', 'petugas', '081298765432', 'Desa Ban');

-- Data contoh: 26 laporan (8 Menunggu, 6 Disetujui, 4 Ditangani, 8 Selesai)
INSERT INTO laporan (id, user_id, pelapor, email_pelapor, wilayah, dusun, alamat_wilayah, anggota_keluarga, keluarga, kebutuhan_liter, kondisi, deskripsi, kontak, telepon, tanggal, status) VALUES
('SA-002', NULL, 'Made Wirawan', 'warga2@contoh.id', 'Desa Tianyar', 'Dusun Ban', 'Dusun Ban, Desa Tianyar', 3, 5, 900, 'Terbatas', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Made Wirawan', '081234560000', '2026-11-20', 'Selesai'),
('SA-003', NULL, 'Ni Luh Sari', 'warga3@contoh.id', 'Desa Tulamben', 'Dusun Pengalusan', 'Dusun Pengalusan, Desa Tulamben', 4, 6, 1100, 'Sangat terbatas', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Ni Luh Sari', '081234560137', '2026-11-21', 'Selesai'),
('SA-004', NULL, 'Ketut Arta', 'warga4@contoh.id', 'Desa Sukadana', 'Dusun Temakung', 'Dusun Temakung, Desa Sukadana', 5, 7, 1300, 'Terbatas', 'Bak penampungan bersama hampir kosong, kebutuhan minum dan masak mulai terganggu.', 'Ketut Arta', '081234560274', '2026-11-21', 'Ditangani'),
('SA-005', NULL, 'Wayan Sudirta', 'warga5@contoh.id', 'Desa Dukuh', 'Dusun Manikaji', 'Dusun Manikaji, Desa Dukuh', 6, 4, 800, 'Berkurang', 'Pipa distribusi dari sumber utama tidak mengalir, warga mengambil air ke desa sebelah.', 'Wayan Sudirta', '081234560411', '2026-11-22', 'Menunggu'),
('SA-006', NULL, 'Ni Made Rai', 'warga6@contoh.id', 'Desa Baturinggit', 'Dusun Panek', 'Dusun Panek, Desa Baturinggit', 3, 8, 1500, 'Sangat terbatas', 'Air sumur berubah keruh dan berkurang, keluarga dengan balita dan lansia paling terdampak.', 'Ni Made Rai', '081234560548', '2026-11-22', 'Disetujui'),
('SA-007', NULL, 'Gede Purnama', 'warga7@contoh.id', 'Desa Ban', 'Dusun Cegi', 'Dusun Cegi, Desa Ban', 4, 6, 1000, 'Terbatas', 'Tandon dusun hanya terisi seperempat, pembagian air dilakukan bergiliran tiap dua hari.', 'Gede Purnama', '081234560685', '2026-11-23', 'Selesai'),
('SA-008', NULL, 'Kadek Dewi', 'warga8@contoh.id', 'Desa Tianyar', 'Dusun Belong', 'Dusun Belong, Desa Tianyar', 5, 3, 700, 'Berkurang', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Kadek Dewi', '081234560822', '2026-11-23', 'Menunggu'),
('SA-009', NULL, 'Nyoman Suardana', 'warga9@contoh.id', 'Desa Tulamben', 'Dusun Ban', 'Dusun Ban, Desa Tulamben', 6, 9, 1700, 'Tidak tersedia', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Nyoman Suardana', '081234560959', '2026-11-24', 'Disetujui'),
('SA-010', NULL, 'Putu Ayu Lestari', 'warga10@contoh.id', 'Desa Sukadana', 'Dusun Pengalusan', 'Dusun Pengalusan, Desa Sukadana', 3, 5, 950, 'Sangat terbatas', 'Bak penampungan bersama hampir kosong, kebutuhan minum dan masak mulai terganggu.', 'Putu Ayu Lestari', '081234561096', '2026-11-24', 'Selesai'),
('SA-011', NULL, 'Komang Triana', 'warga11@contoh.id', 'Desa Dukuh', 'Dusun Temakung', 'Dusun Temakung, Desa Dukuh', 4, 10, 1900, 'Sangat terbatas', 'Pipa distribusi dari sumber utama tidak mengalir, warga mengambil air ke desa sebelah.', 'Komang Triana', '081234561233', '2026-11-25', 'Ditangani'),
('SA-012', NULL, 'I Gusti Ngurah', 'warga12@contoh.id', 'Desa Baturinggit', 'Dusun Manikaji', 'Dusun Manikaji, Desa Baturinggit', 5, 2, 600, 'Terbatas', 'Air sumur berubah keruh dan berkurang, keluarga dengan balita dan lansia paling terdampak.', 'I Gusti Ngurah', '081234561370', '2026-11-25', 'Menunggu'),
('SA-013', NULL, 'Ni Ketut Wulan', 'warga13@contoh.id', 'Desa Ban', 'Dusun Panek', 'Dusun Panek, Desa Ban', 6, 7, 1400, 'Terbatas', 'Tandon dusun hanya terisi seperempat, pembagian air dilakukan bergiliran tiap dua hari.', 'Ni Ketut Wulan', '081234561507', '2026-11-26', 'Disetujui'),
('SA-014', NULL, 'Made Dharma', 'warga14@contoh.id', 'Desa Tianyar', 'Dusun Cegi', 'Dusun Cegi, Desa Tianyar', 3, 8, 1600, 'Sangat terbatas', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Made Dharma', '081234561644', '2026-11-26', 'Selesai'),
('SA-015', NULL, 'Wayan Kosteria', 'warga15@contoh.id', 'Desa Tulamben', 'Dusun Belong', 'Dusun Belong, Desa Tulamben', 4, 5, 850, 'Berkurang', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Wayan Kosteria', '081234561781', '2026-11-27', 'Menunggu'),
('SA-016', NULL, 'Ni Putu Eka', 'warga16@contoh.id', 'Desa Ban', 'Dusun Ban', 'Dusun Ban, Desa Ban', 5, 7, 2500, 'Sangat terbatas', 'Bak penampungan bersama hampir kosong, kebutuhan minum dan masak mulai terganggu.', 'Ni Putu Eka', '081234561918', '2026-11-28', 'Selesai'),
('SA-017', NULL, 'Ketut Sujana', 'warga17@contoh.id', 'Desa Sukadana', 'Dusun Pengalusan', 'Dusun Pengalusan, Desa Sukadana', 6, 6, 1200, 'Terbatas', 'Pipa distribusi dari sumber utama tidak mengalir, warga mengambil air ke desa sebelah.', 'Ketut Sujana', '081234562055', '2026-11-28', 'Disetujui'),
('SA-018', 1, 'Warga Demo', 'warga@siagaair.id', 'Desa Ban', 'Dusun Temakung', 'Dusun Temakung, Desa Ban', 3, 12, 4000, 'Sangat terbatas', 'Air sumur berubah keruh dan berkurang, keluarga dengan balita dan lansia paling terdampak.', 'Warga Demo', '081234567890', '2026-12-05', 'Selesai'),
('SA-019', NULL, 'Gede Mahendra', 'warga19@contoh.id', 'Desa Dukuh', 'Dusun Manikaji', 'Dusun Manikaji, Desa Dukuh', 4, 4, 750, 'Berkurang', 'Tandon dusun hanya terisi seperempat, pembagian air dilakukan bergiliran tiap dua hari.', 'Gede Mahendra', '081234562329', '2026-11-29', 'Menunggu'),
('SA-020', NULL, 'Ni Wayan Rini', 'warga20@contoh.id', 'Desa Baturinggit', 'Dusun Panek', 'Dusun Panek, Desa Baturinggit', 5, 8, 1550, 'Sangat terbatas', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Ni Wayan Rini', '081234562466', '2026-11-30', 'Disetujui'),
('SA-021', NULL, 'Made Surya', 'warga21@contoh.id', 'Desa Ban', 'Dusun Cegi', 'Dusun Cegi, Desa Ban', 6, 9, 1750, 'Terbatas', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Made Surya', '081234562603', '2026-11-30', 'Selesai'),
('SA-022', NULL, 'Kadek Yoga', 'warga22@contoh.id', 'Desa Tianyar', 'Dusun Belong', 'Dusun Belong, Desa Tianyar', 3, 11, 2100, 'Tidak tersedia', 'Bak penampungan bersama hampir kosong, kebutuhan minum dan masak mulai terganggu.', 'Kadek Yoga', '081234562740', '2026-12-01', 'Ditangani'),
('SA-023', NULL, 'Ni Luh Putri', 'warga23@contoh.id', 'Desa Tulamben', 'Dusun Ban', 'Dusun Ban, Desa Tulamben', 4, 3, 650, 'Berkurang', 'Pipa distribusi dari sumber utama tidak mengalir, warga mengambil air ke desa sebelah.', 'Ni Luh Putri', '081234562877', '2026-12-01', 'Menunggu'),
('SA-024', 1, 'Warga Demo', 'warga@siagaair.id', 'Desa Ban', 'Dusun Pengalusan', 'Dusun Pengalusan, Desa Ban', 5, 9, 2000, 'Sangat terbatas', 'Air sumur berubah keruh dan berkurang, keluarga dengan balita dan lansia paling terdampak.', 'Warga Demo', '081234567890', '2026-12-07', 'Disetujui'),
('SA-025', NULL, 'Made Wirawan', 'warga25@contoh.id', 'Desa Sukadana', 'Dusun Temakung', 'Dusun Temakung, Desa Sukadana', 6, 2, 550, 'Terbatas', 'Tandon dusun hanya terisi seperempat, pembagian air dilakukan bergiliran tiap dua hari.', 'Made Wirawan', '081234563151', '2026-12-02', 'Menunggu'),
('SA-026', 1, 'Warga Demo', 'warga@siagaair.id', 'Desa Ban', 'Dusun Manikaji', 'Dusun Manikaji, Desa Ban', 3, 8, 1800, 'Sangat terbatas', 'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.', 'Warga Demo', '081234567890', '2026-12-08', 'Ditangani'),
('SA-027', NULL, 'Ketut Arta', 'warga27@contoh.id', 'Desa Ban', 'Dusun Panek', 'Dusun Panek, Desa Ban', 4, 6, 1200, 'Tidak tersedia', 'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.', 'Ketut Arta', '081234563425', '2026-12-09', 'Menunggu');

-- Data contoh: 3 catatan penyaluran (2 Selesai = 6.500 liter, 1 Terjadwal)
INSERT INTO distribusi (id, laporan_id, tanggal, volume_liter, petugas, status, catatan) VALUES
(1, 'SA-016', '2026-12-05', 2500, 'Petugas Desa Ban', 'Selesai', 'Penyaluran air bersih dengan tangki ke titik kumpul dusun.'),
(2, 'SA-018', '2026-12-07', 4000, 'Petugas Desa Ban', 'Selesai', 'Penyaluran air bersih dengan tangki ke titik kumpul dusun.'),
(3, 'SA-026', '2026-12-10', 1800, 'Petugas Desa Ban', 'Terjadwal', 'Rencana penyaluran air bersih dengan tangki ke titik kumpul dusun.');

-- Riwayat status tiap laporan (untuk timeline detail)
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
(27, 'SA-016', '2026-12-05', 'Penyaluran selesai', '2.500 liter air bersih disalurkan ke Desa Ban.'),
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

-- Stok tangki posko: kapasitas 20.000 L, sudah tersalurkan 6.500 L pada seed.
INSERT INTO stok_tangki (id, kapasitas_liter, sisa_liter) VALUES (1, 20000, 13500);

-- Notifikasi contoh (kabar posko untuk akun demo)
INSERT INTO notifikasi (id, email, laporan_id, judul, pesan, dibaca, tanggal) VALUES
(1, 'warga@siagaair.id', 'SA-018', 'Penyaluran selesai', 'SA-018: 4.000 liter air bersih sudah disalurkan ke Dusun Temakung.', 1, '2026-12-07'),
(2, 'warga@siagaair.id', 'SA-024', 'Laporan disetujui', 'SA-024 lolos verifikasi dan masuk antrean penjadwalan tangki.', 0, '2026-12-08'),
(3, 'warga@siagaair.id', 'SA-026', 'Penyaluran dijadwalkan', 'SA-026: tangki 1.800 liter dijadwalkan datang 10 Des 2026. Siapkan jeriken di titik kumpul dusun.', 0, '2026-12-09'),
(4, 'petugas@siagaair.id', 'SA-027', 'Laporan prioritas tinggi', 'SA-027 dari Dusun Panek masuk dengan skor prioritas 8/12 dan air tidak tersedia.', 0, '2026-12-09');
