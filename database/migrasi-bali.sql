-- ============================================================
-- Siaga Air — migrasi lingkup Bali untuk database LAMA yang sudah
-- terimport skema sebelumnya (peran warga/petugas, users.wilayah).
-- Jalankan SEKALI lewat phpMyAdmin (tab SQL / Import) pada database
-- siaga_air yang sudah ada. Laporan lama TIDAK dihapus; laporan seed
-- SA-002..SA-027 dipetakan ke desa/kabupaten barunya.
-- Untuk instalasi baru pakai schema.sql saja, bukan file ini.
-- ============================================================
USE siaga_air;

-- 1) Peran baru + kolom wilayah/aktif (abaikan error kolom sudah ada
--    bila file ini tidak sengaja dijalankan dua kali).
ALTER TABLE users
  MODIFY peran VARCHAR(20) NOT NULL DEFAULT 'pelapor',
  ADD COLUMN kabupaten VARCHAR(60) DEFAULT NULL,
  ADD COLUMN desa VARCHAR(80) DEFAULT NULL,
  ADD COLUMN aktif TINYINT(1) NOT NULL DEFAULT 1;
UPDATE users SET peran = 'pelapor' WHERE peran = 'warga';
UPDATE users SET peran = 'pelapor'
 WHERE peran NOT IN ('pelapor', 'petugas', 'admin');
ALTER TABLE users
  MODIFY peran ENUM('pelapor', 'petugas', 'admin') NOT NULL DEFAULT 'pelapor';

ALTER TABLE laporan
  ADD COLUMN kabupaten VARCHAR(60) DEFAULT NULL,
  ADD COLUMN desa VARCHAR(80) DEFAULT NULL;

-- 2) Akun awal Bali: 1 admin, 9 petugas, 27 pelapor.
INSERT INTO users (nama, email, password_hash, peran, telepon, kabupaten, desa, aktif) VALUES
('Admin Siaga Air', 'admin@siagaair.id', '$2y$12$NJrgzoqKSE6li9ESslzmT./vBENnu5LmRvwcd.FH8j6s0/D4kKzRu', 'admin', '081200000001', NULL, NULL, 1),
('Petugas BPBD Kabupaten Badung', 'petugas.badung@siagaair.id', '$2y$12$0HTJt9tbe9YVwSos1HPKjui6TzYfqrUVdpwbL.pkv3Bbw49Z0ECEK', 'petugas', '081210000001', 'Kab. Badung', NULL, 1),
('Petugas BPBD Kabupaten Bangli', 'petugas.bangli@siagaair.id', '$2y$12$enadGQDt9nZjowclLtPhnOyGLU8mywehoefXg23QkwiPRfSeVlQHa', 'petugas', '081210000002', 'Kab. Bangli', NULL, 1),
('Petugas BPBD Kabupaten Buleleng', 'petugas.buleleng@siagaair.id', '$2y$12$TkHwtSjU8VAKv6n0JT0ZH.HvSpmQRqx2eLKd9KUvSeOQYfkon68lK', 'petugas', '081210000003', 'Kab. Buleleng', NULL, 1),
('Petugas BPBD Kabupaten Gianyar', 'petugas.gianyar@siagaair.id', '$2y$12$QZoAlGxFV6NXfZqJmaft4uSMP0cEgbW.hmAWnmTl3d3gRkiiMWYG2', 'petugas', '081210000004', 'Kab. Gianyar', NULL, 1),
('Petugas BPBD Kabupaten Jembrana', 'petugas.jembrana@siagaair.id', '$2y$12$W883duCYNJg0nS/eVPBQa.YJ7kkV4J6hlwPrx.b5/qnWAifYCz2Hm', 'petugas', '081210000005', 'Kab. Jembrana', NULL, 1),
('Petugas BPBD Kabupaten Karangasem', 'petugas.karangasem@siagaair.id', '$2y$12$QqT/nPcUfKhVvlU8wmWRQO7Inn3at.Cxh2o9g5SyyHkD.pHtgdUuC', 'petugas', '081210000006', 'Kab. Karangasem', NULL, 1),
('Petugas BPBD Kabupaten Klungkung', 'petugas.klungkung@siagaair.id', '$2y$12$WP8/aKDxDaylWCq4dO7KeOlq02cPKw5jvl8r7q8qqewjbCf7trGJ.', 'petugas', '081210000007', 'Kab. Klungkung', NULL, 1),
('Petugas BPBD Kabupaten Tabanan', 'petugas.tabanan@siagaair.id', '$2y$12$qNEPGcBgoKVbnWGjaIv2YuVJO7uiFA/m07OdVZ5up8/RHOdKww65m', 'petugas', '081210000008', 'Kab. Tabanan', NULL, 1),
('Petugas BPBD Kota Denpasar', 'petugas.denpasar@siagaair.id', '$2y$12$75rHuJDfRozIUa9vfD/9/e.i/5OvepncXkeEYrpUcMF9lwd875H46', 'petugas', '081210000009', 'Kota Denpasar', NULL, 1),
('Pelapor Desa Mengwi', 'pelapor.mengwi@siagaair.id', '$2y$12$tBKSTI0JBRL5u4UwZWfY8OKH6M49M49Nc3m/x9Z2H.GsGxncZ7jvq', 'pelapor', '081220000001', 'Kab. Badung', 'Desa Mengwi', 1),
('Pelapor Desa Abiansemal', 'pelapor.abiansemal@siagaair.id', '$2y$12$LyF8zumnw6iV776zJPvvsOlbniyqbL5CpYRckbt4TNya7JTZ2zXwe', 'pelapor', '081220000002', 'Kab. Badung', 'Desa Abiansemal', 1),
('Pelapor Desa Petang', 'pelapor.petang@siagaair.id', '$2y$12$IG0gmeJ5OJrqIzDIGtAe3eSzuf3NSfxHK40SP87a.subUEaR.eYq6', 'pelapor', '081220000003', 'Kab. Badung', 'Desa Petang', 1),
('Pelapor Desa Kintamani', 'pelapor.kintamani@siagaair.id', '$2y$12$Ny0rY.RXsZXJvVp5AkZAsOU7cX0K8sdquA8xP0yU6DaixXLGV6x/W', 'pelapor', '081220000004', 'Kab. Bangli', 'Desa Kintamani', 1),
('Pelapor Desa Tembuku', 'pelapor.tembuku@siagaair.id', '$2y$12$twa1Oik8w64O/Zh9ainGAeuO54ovoPZtu33VgLj/FV/aDGPCoCiIS', 'pelapor', '081220000005', 'Kab. Bangli', 'Desa Tembuku', 1),
('Pelapor Desa Susut', 'pelapor.susut@siagaair.id', '$2y$12$zqMxKkodWB38RMSaDtDSpuBLRTpkCHxfQBrANRkXFY/EBptxOV6Ym', 'pelapor', '081220000006', 'Kab. Bangli', 'Desa Susut', 1),
('Pelapor Desa Sukasada', 'pelapor.sukasada@siagaair.id', '$2y$12$.7f6tLAvfEzh9rkkDtRLXewHaq6b7MdK.uEIcTcwNZdnVaC9x1DkO', 'pelapor', '081220000007', 'Kab. Buleleng', 'Desa Sukasada', 1),
('Pelapor Desa Banjar', 'pelapor.banjar@siagaair.id', '$2y$12$jqjMdobZZtRDsEjAErM6bu4Nk9ozmMj0fVgRQtEGlSJ4NieUVDH/i', 'pelapor', '081220000008', 'Kab. Buleleng', 'Desa Banjar', 1),
('Pelapor Desa Gerokgak', 'pelapor.gerokgak@siagaair.id', '$2y$12$dDfth4OCL4lO69/lFHfYGO9lxwCGjBXgER58xw2hA5PZrQdgFsuxW', 'pelapor', '081220000009', 'Kab. Buleleng', 'Desa Gerokgak', 1),
('Pelapor Desa Ubud', 'pelapor.ubud@siagaair.id', '$2y$12$4sPEjw0TAB.O0PclPtRVG.DcQSL1qTYB1db9p1mrkg9FdUPOj0Rk6', 'pelapor', '081220000010', 'Kab. Gianyar', 'Desa Ubud', 1),
('Pelapor Desa Sukawati', 'pelapor.sukawati@siagaair.id', '$2y$12$zpsarEWnlgyRhXNay5cfQe5.1LIrTRSB2eLjwNi5tf5WX0QqvNx4G', 'pelapor', '081220000011', 'Kab. Gianyar', 'Desa Sukawati', 1),
('Pelapor Desa Blahbatuh', 'pelapor.blahbatuh@siagaair.id', '$2y$12$P1feuoNZudFYb3.WARS/6uI7rFD0B40wtDFAMu9IOg97tcOHgoTJq', 'pelapor', '081220000012', 'Kab. Gianyar', 'Desa Blahbatuh', 1),
('Pelapor Kelurahan Negara', 'pelapor.negara@siagaair.id', '$2y$12$cZV9MwgI5CougKypg8ONReCNwSJMFMcYjxlmL1jaRsjksuvuB3dui', 'pelapor', '081220000013', 'Kab. Jembrana', 'Kelurahan Negara', 1),
('Pelapor Desa Mendoyo', 'pelapor.mendoyo@siagaair.id', '$2y$12$CO5SG7WMO38PJk7jd3mpGutDqlzxKUsFOeX3GC4/eqfBz9ORiRPqC', 'pelapor', '081220000014', 'Kab. Jembrana', 'Desa Mendoyo', 1),
('Pelapor Desa Pekutatan', 'pelapor.pekutatan@siagaair.id', '$2y$12$t2YxCdNOX4iLWPApOvQYd.Hu0YIIgr/KyGnK7m44x6AB1unUU0D1W', 'pelapor', '081220000015', 'Kab. Jembrana', 'Desa Pekutatan', 1),
('Pelapor Desa Ban', 'pelapor.ban@siagaair.id', '$2y$12$pHapNzBFv6xi76GECFB7euUDcA/u8noLRHndJ5Gjsnl.YDVtC1eue', 'pelapor', '081220000016', 'Kab. Karangasem', 'Desa Ban', 1),
('Pelapor Desa Kubu', 'pelapor.kubu@siagaair.id', '$2y$12$sQD1skuIRM8BJwsw2AG8iuYn6NlEdEandplX9BfxR9NSh3Gumi7Pi', 'pelapor', '081220000017', 'Kab. Karangasem', 'Desa Kubu', 1),
('Pelapor Desa Rendang', 'pelapor.rendang@siagaair.id', '$2y$12$pCQoRdLezt9uU1aYeeF3sOzpxhv0zCuYhjQs8O0V8i5NscX3Zy2vi', 'pelapor', '081220000018', 'Kab. Karangasem', 'Desa Rendang', 1),
('Pelapor Kelurahan Semarapura', 'pelapor.semarapura@siagaair.id', '$2y$12$fJEkSCqMKP1hUlftDoTUjuzFMfrN4aF.f20g14a6oNMkwufuGMqlK', 'pelapor', '081220000019', 'Kab. Klungkung', 'Kelurahan Semarapura', 1),
('Pelapor Desa Banjarangkan', 'pelapor.banjarangkan@siagaair.id', '$2y$12$blQyIjK3/MTS8Hk78W8mTOTj9PwyxSdSYbXfkKrpjzOsCIuZqQ/ZC', 'pelapor', '081220000020', 'Kab. Klungkung', 'Desa Banjarangkan', 1),
('Pelapor Desa Dawan', 'pelapor.dawan@siagaair.id', '$2y$12$.H7o2nDwD5RLNQKhA0n0Q.ufIzY0R77PSXDpAynvcBlYmrZ7lTcdK', 'pelapor', '081220000021', 'Kab. Klungkung', 'Desa Dawan', 1),
('Pelapor Desa Kediri', 'pelapor.kediri@siagaair.id', '$2y$12$T3sKozEfZenPpquxkuUW1O.vLPsspu2gG93pwzzg2Opv7sYXyEzCy', 'pelapor', '081220000022', 'Kab. Tabanan', 'Desa Kediri', 1),
('Pelapor Desa Marga', 'pelapor.marga@siagaair.id', '$2y$12$kkgZrPpBEATBSBo.l1OhEeIC7dazQtvB2yJHqmh9ykhKeD1jB1.BW', 'pelapor', '081220000023', 'Kab. Tabanan', 'Desa Marga', 1),
('Pelapor Desa Penebel', 'pelapor.penebel@siagaair.id', '$2y$12$U8VbvQTfeOAa0r4A3UwWHed5UUBjx5lvU1DbRxb39RsKEW16SMbq2', 'pelapor', '081220000024', 'Kab. Tabanan', 'Desa Penebel', 1),
('Pelapor Kelurahan Sanur', 'pelapor.sanur@siagaair.id', '$2y$12$PqrMkAUMWYvTaC00YjqyRuAZjYA/YiJZaDfALn0ubjU7JhnpZBPWS', 'pelapor', '081220000025', 'Kota Denpasar', 'Kelurahan Sanur', 1),
('Pelapor Kelurahan Kesiman', 'pelapor.kesiman@siagaair.id', '$2y$12$zwimTtsVBjStTeAu41u08.gTx.uFii6r.I1NmdJOY2KRKUEY6lDNi', 'pelapor', '081220000026', 'Kota Denpasar', 'Kelurahan Kesiman', 1),
('Pelapor Desa Peguyangan', 'pelapor.peguyangan@siagaair.id', '$2y$12$7yIQUnZVqrdCO8a6NterheltaeCEpKmA.LPIzKIabsAkUQNShdGVe', 'pelapor', '081220000027', 'Kota Denpasar', 'Desa Peguyangan', 1)
ON DUPLICATE KEY UPDATE
  nama = VALUES(nama), password_hash = VALUES(password_hash),
  peran = VALUES(peran), telepon = VALUES(telepon),
  kabupaten = VALUES(kabupaten), desa = VALUES(desa), aktif = 1;

-- 3) Petakan laporan seed ke pemilik desa barunya.
UPDATE laporan l JOIN users u ON u.email = 'pelapor.kubu@siagaair.id' SET l.kabupaten = 'Kab. Karangasem', l.desa = 'Desa Kubu', l.wilayah = 'Desa Kubu', l.dusun = 'Banjar Kubu', l.alamat_wilayah = 'Banjar Kubu, Desa Kubu, Kab. Karangasem', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-002';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.rendang@siagaair.id' SET l.kabupaten = 'Kab. Karangasem', l.desa = 'Desa Rendang', l.wilayah = 'Desa Rendang', l.dusun = 'Banjar Rendang', l.alamat_wilayah = 'Banjar Rendang, Desa Rendang, Kab. Karangasem', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-003';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.mengwi@siagaair.id' SET l.kabupaten = 'Kab. Badung', l.desa = 'Desa Mengwi', l.wilayah = 'Desa Mengwi', l.dusun = 'Banjar Mengwi', l.alamat_wilayah = 'Banjar Mengwi, Desa Mengwi, Kab. Badung', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-004';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.abiansemal@siagaair.id' SET l.kabupaten = 'Kab. Badung', l.desa = 'Desa Abiansemal', l.wilayah = 'Desa Abiansemal', l.dusun = 'Banjar Abiansemal', l.alamat_wilayah = 'Banjar Abiansemal, Desa Abiansemal, Kab. Badung', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-005';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.kintamani@siagaair.id' SET l.kabupaten = 'Kab. Bangli', l.desa = 'Desa Kintamani', l.wilayah = 'Desa Kintamani', l.dusun = 'Banjar Kintamani', l.alamat_wilayah = 'Banjar Kintamani, Desa Kintamani, Kab. Bangli', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-006';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.tembuku@siagaair.id' SET l.kabupaten = 'Kab. Bangli', l.desa = 'Desa Tembuku', l.wilayah = 'Desa Tembuku', l.dusun = 'Banjar Tembuku', l.alamat_wilayah = 'Banjar Tembuku, Desa Tembuku, Kab. Bangli', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-007';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.sukasada@siagaair.id' SET l.kabupaten = 'Kab. Buleleng', l.desa = 'Desa Sukasada', l.wilayah = 'Desa Sukasada', l.dusun = 'Banjar Sukasada', l.alamat_wilayah = 'Banjar Sukasada, Desa Sukasada, Kab. Buleleng', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-008';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.gerokgak@siagaair.id' SET l.kabupaten = 'Kab. Buleleng', l.desa = 'Desa Gerokgak', l.wilayah = 'Desa Gerokgak', l.dusun = 'Banjar Gerokgak', l.alamat_wilayah = 'Banjar Gerokgak, Desa Gerokgak, Kab. Buleleng', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-009';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.ubud@siagaair.id' SET l.kabupaten = 'Kab. Gianyar', l.desa = 'Desa Ubud', l.wilayah = 'Desa Ubud', l.dusun = 'Banjar Ubud', l.alamat_wilayah = 'Banjar Ubud, Desa Ubud, Kab. Gianyar', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-010';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.sukawati@siagaair.id' SET l.kabupaten = 'Kab. Gianyar', l.desa = 'Desa Sukawati', l.wilayah = 'Desa Sukawati', l.dusun = 'Banjar Sukawati', l.alamat_wilayah = 'Banjar Sukawati, Desa Sukawati, Kab. Gianyar', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-011';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.negara@siagaair.id' SET l.kabupaten = 'Kab. Jembrana', l.desa = 'Kelurahan Negara', l.wilayah = 'Kelurahan Negara', l.dusun = 'Banjar Negara', l.alamat_wilayah = 'Banjar Negara, Kelurahan Negara, Kab. Jembrana', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-012';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.mendoyo@siagaair.id' SET l.kabupaten = 'Kab. Jembrana', l.desa = 'Desa Mendoyo', l.wilayah = 'Desa Mendoyo', l.dusun = 'Banjar Mendoyo', l.alamat_wilayah = 'Banjar Mendoyo, Desa Mendoyo, Kab. Jembrana', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-013';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.semarapura@siagaair.id' SET l.kabupaten = 'Kab. Klungkung', l.desa = 'Kelurahan Semarapura', l.wilayah = 'Kelurahan Semarapura', l.dusun = 'Banjar Semarapura', l.alamat_wilayah = 'Banjar Semarapura, Kelurahan Semarapura, Kab. Klungkung', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-014';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.dawan@siagaair.id' SET l.kabupaten = 'Kab. Klungkung', l.desa = 'Desa Dawan', l.wilayah = 'Desa Dawan', l.dusun = 'Banjar Dawan', l.alamat_wilayah = 'Banjar Dawan, Desa Dawan, Kab. Klungkung', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-015';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.kediri@siagaair.id' SET l.kabupaten = 'Kab. Tabanan', l.desa = 'Desa Kediri', l.wilayah = 'Desa Kediri', l.dusun = 'Banjar Kediri', l.alamat_wilayah = 'Banjar Kediri, Desa Kediri, Kab. Tabanan', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-016';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.sanur@siagaair.id' SET l.kabupaten = 'Kota Denpasar', l.desa = 'Kelurahan Sanur', l.wilayah = 'Kelurahan Sanur', l.dusun = 'Banjar Sanur', l.alamat_wilayah = 'Banjar Sanur, Kelurahan Sanur, Kota Denpasar', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-017';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.ban@siagaair.id' SET l.kabupaten = 'Kab. Karangasem', l.desa = 'Desa Ban', l.wilayah = 'Desa Ban', l.dusun = 'Dusun Temakung', l.alamat_wilayah = 'Dusun Temakung, Desa Ban, Kab. Karangasem', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-018';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.kesiman@siagaair.id' SET l.kabupaten = 'Kota Denpasar', l.desa = 'Kelurahan Kesiman', l.wilayah = 'Kelurahan Kesiman', l.dusun = 'Banjar Kesiman', l.alamat_wilayah = 'Banjar Kesiman, Kelurahan Kesiman, Kota Denpasar', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-019';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.marga@siagaair.id' SET l.kabupaten = 'Kab. Tabanan', l.desa = 'Desa Marga', l.wilayah = 'Desa Marga', l.dusun = 'Banjar Marga', l.alamat_wilayah = 'Banjar Marga, Desa Marga, Kab. Tabanan', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-020';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.susut@siagaair.id' SET l.kabupaten = 'Kab. Bangli', l.desa = 'Desa Susut', l.wilayah = 'Desa Susut', l.dusun = 'Banjar Susut', l.alamat_wilayah = 'Banjar Susut, Desa Susut, Kab. Bangli', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-021';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.banjar@siagaair.id' SET l.kabupaten = 'Kab. Buleleng', l.desa = 'Desa Banjar', l.wilayah = 'Desa Banjar', l.dusun = 'Banjar Banjar', l.alamat_wilayah = 'Banjar Banjar, Desa Banjar, Kab. Buleleng', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-022';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.blahbatuh@siagaair.id' SET l.kabupaten = 'Kab. Gianyar', l.desa = 'Desa Blahbatuh', l.wilayah = 'Desa Blahbatuh', l.dusun = 'Banjar Blahbatuh', l.alamat_wilayah = 'Banjar Blahbatuh, Desa Blahbatuh, Kab. Gianyar', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-023';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.ban@siagaair.id' SET l.kabupaten = 'Kab. Karangasem', l.desa = 'Desa Ban', l.wilayah = 'Desa Ban', l.dusun = 'Dusun Pengalusan', l.alamat_wilayah = 'Dusun Pengalusan, Desa Ban, Kab. Karangasem', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-024';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.pekutatan@siagaair.id' SET l.kabupaten = 'Kab. Jembrana', l.desa = 'Desa Pekutatan', l.wilayah = 'Desa Pekutatan', l.dusun = 'Banjar Pekutatan', l.alamat_wilayah = 'Banjar Pekutatan, Desa Pekutatan, Kab. Jembrana', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-025';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.ban@siagaair.id' SET l.kabupaten = 'Kab. Karangasem', l.desa = 'Desa Ban', l.wilayah = 'Desa Ban', l.dusun = 'Dusun Manikaji', l.alamat_wilayah = 'Dusun Manikaji, Desa Ban, Kab. Karangasem', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-026';
UPDATE laporan l JOIN users u ON u.email = 'pelapor.ban@siagaair.id' SET l.kabupaten = 'Kab. Karangasem', l.desa = 'Desa Ban', l.wilayah = 'Desa Ban', l.dusun = 'Dusun Panek', l.alamat_wilayah = 'Dusun Panek, Desa Ban, Kab. Karangasem', l.user_id = u.id, l.pelapor = u.nama, l.email_pelapor = u.email, l.kontak = u.nama, l.telepon = u.telepon WHERE l.id = 'SA-027';

-- Laporan lain (buatan pengguna lama) yang belum punya kabupaten:
-- anggap Desa Ban, Karangasem sesuai lingkup lama.
UPDATE laporan
   SET kabupaten = 'Kab. Karangasem', desa = wilayah
 WHERE kabupaten IS NULL;

-- 4) Notifikasi akun demo lama dialihkan ke akun Bali yang setara.
UPDATE notifikasi SET email = 'pelapor.ban@siagaair.id'
 WHERE email = 'warga@siagaair.id';
UPDATE notifikasi SET email = 'petugas.karangasem@siagaair.id'
 WHERE email = 'petugas@siagaair.id';

-- 5) Hapus akun demo lama (laporannya sudah dipindahkan di langkah 3).
DELETE FROM users WHERE email IN ('warga@siagaair.id', 'petugas@siagaair.id');

-- 6) Kolom wajib + indeks (setelah data lama terisi).
ALTER TABLE laporan
  MODIFY kabupaten VARCHAR(60) NOT NULL,
  MODIFY desa VARCHAR(80) NOT NULL,
  ADD INDEX idx_laporan_wilayah (kabupaten, status);
ALTER TABLE users ADD INDEX idx_users_peran_wilayah (peran, kabupaten);

-- Catatan: kolom lama users.wilayah dibiarkan ada (tidak dipakai lagi)
-- supaya migrasi ini aman; boleh dihapus manual setelah yakin.
