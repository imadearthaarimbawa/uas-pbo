/*
 * Siaga Air — data awal (seed) & logika murni, lingkup Provinsi Bali.
 * File ini tidak menyentuh DOM, jadi bisa diuji dengan Node.js.
 * Di browser, isinya tersedia sebagai window.SIAGA.
 *
 * Seed: 26 laporan SA-002..SA-027 tersebar di 9 kabupaten/kota Bali
 * (8 Menunggu, 6 Disetujui, 4 Ditangani, 8 Selesai), penyaluran selesai
 * SA-016 + SA-018 = 6.500 liter, SA-026 terjadwal 10 Des 2026.
 * Akun awal: 1 admin, 9 petugas wilayah, 27 pelapor desa/kelurahan.
 * Password seed di file ini hanya berupa hash SHA-256 (passwordHash),
 * bukan plaintext; daftar password awal disimpan terpisah di luar repo.
 * Di MySQL password tersimpan sebagai hash bcrypt. Catatan jujur:
 * hash SHA-256 tanpa salt di mode demo browser hanya mencegah password
 * terbaca langsung dari repo, bukan pengganti keamanan server.
 * Ganti password awal setelah login pertama.
 */
(function (global) {
  'use strict';

  var WILAYAH_BALI = [
    { kabupaten: "Kab. Badung", desa: ["Desa Mengwi", "Desa Abiansemal", "Desa Petang"] },
    { kabupaten: "Kab. Bangli", desa: ["Desa Kintamani", "Desa Tembuku", "Desa Susut"] },
    { kabupaten: "Kab. Buleleng", desa: ["Desa Sukasada", "Desa Banjar", "Desa Gerokgak"] },
    { kabupaten: "Kab. Gianyar", desa: ["Desa Ubud", "Desa Sukawati", "Desa Blahbatuh"] },
    { kabupaten: "Kab. Jembrana", desa: ["Kelurahan Negara", "Desa Mendoyo", "Desa Pekutatan"] },
    { kabupaten: "Kab. Karangasem", desa: ["Desa Ban", "Desa Kubu", "Desa Rendang"] },
    { kabupaten: "Kab. Klungkung", desa: ["Kelurahan Semarapura", "Desa Banjarangkan", "Desa Dawan"] },
    { kabupaten: "Kab. Tabanan", desa: ["Desa Kediri", "Desa Marga", "Desa Penebel"] },
    { kabupaten: "Kota Denpasar", desa: ["Kelurahan Sanur", "Kelurahan Kesiman", "Desa Peguyangan"] }
  ];
  var KABUPATEN = WILAYAH_BALI.map(function (w) { return w.kabupaten; });
  // Kompatibilitas lama: WILAYAH kini daftar kabupaten/kota untuk saringan.
  var WILAYAH = KABUPATEN;
  var DESA_BALI = [];
  WILAYAH_BALI.forEach(function (w) {
    w.desa.forEach(function (d) { DESA_BALI.push(d); });
  });

  var KONDISI_SUMBER_AIR = [
    'Tidak tersedia', 'Sangat terbatas', 'Terbatas', 'Berkurang', 'Masih mengalir'
  ];
  var STATUS = ['Menunggu', 'Disetujui', 'Ditangani', 'Selesai', 'Ditolak', 'Dibatalkan'];
  var STATUS_PENYALURAN = ['Terjadwal', 'Selesai'];
  var PERAN = ['pelapor', 'petugas', 'admin'];

  var AKUN_AWAL = [
    { id: 1, nama: "Admin Siaga Air", email: "admin@siagaair.id", passwordHash: "056ec334f027b9ebdccdfd425861d583fc14b692f7eec7f4d66c3f51a72e96f3", peran: "admin", telepon: "081200000001", kabupaten: null, desa: null, aktif: true },
    { id: 2, nama: "Petugas BPBD Kabupaten Badung", email: "petugas.badung@siagaair.id", passwordHash: "4e2fa9641475f9ed487a8b5d4d769194813ff4f0f7e977b1e529dabe2c2aa6b6", peran: "petugas", telepon: "081210000001", kabupaten: "Kab. Badung", desa: null, aktif: true },
    { id: 3, nama: "Petugas BPBD Kabupaten Bangli", email: "petugas.bangli@siagaair.id", passwordHash: "a7faf523275bb51ebe11b456d0ec2ff1e9958ffbde49dcea73681c9efb05f86a", peran: "petugas", telepon: "081210000002", kabupaten: "Kab. Bangli", desa: null, aktif: true },
    { id: 4, nama: "Petugas BPBD Kabupaten Buleleng", email: "petugas.buleleng@siagaair.id", passwordHash: "d301d776682e0d661e603e5f8407075ade3a2effb8eb34a6f7c360bbdfe700f0", peran: "petugas", telepon: "081210000003", kabupaten: "Kab. Buleleng", desa: null, aktif: true },
    { id: 5, nama: "Petugas BPBD Kabupaten Gianyar", email: "petugas.gianyar@siagaair.id", passwordHash: "611661b45f0157b9cd2338c5facbb9d13f82297ca01c7790920a99504deadc61", peran: "petugas", telepon: "081210000004", kabupaten: "Kab. Gianyar", desa: null, aktif: true },
    { id: 6, nama: "Petugas BPBD Kabupaten Jembrana", email: "petugas.jembrana@siagaair.id", passwordHash: "e5256c254d991a8eb169c3db91e28ada0cd4f3da7b1af29f4999e7ce7e831bc3", peran: "petugas", telepon: "081210000005", kabupaten: "Kab. Jembrana", desa: null, aktif: true },
    { id: 7, nama: "Petugas BPBD Kabupaten Karangasem", email: "petugas.karangasem@siagaair.id", passwordHash: "ad9ea7a2161e1649d17358edbf82d576570f91c9b69776b3a97a8e775fcb6bfc", peran: "petugas", telepon: "081210000006", kabupaten: "Kab. Karangasem", desa: null, aktif: true },
    { id: 8, nama: "Petugas BPBD Kabupaten Klungkung", email: "petugas.klungkung@siagaair.id", passwordHash: "c1bb511dd34f90949c1078d6d7bf4f5ddd02bd4041ebd7f1a673e2f510e07806", peran: "petugas", telepon: "081210000007", kabupaten: "Kab. Klungkung", desa: null, aktif: true },
    { id: 9, nama: "Petugas BPBD Kabupaten Tabanan", email: "petugas.tabanan@siagaair.id", passwordHash: "b3c6e40eec295e9868421c8997f601bb49d0f3c1dd3b614346584dbd8f01b04b", peran: "petugas", telepon: "081210000008", kabupaten: "Kab. Tabanan", desa: null, aktif: true },
    { id: 10, nama: "Petugas BPBD Kota Denpasar", email: "petugas.denpasar@siagaair.id", passwordHash: "23b2dab457e86a8bac9f7a7f69dcfb5fea293b90a7ef4a596736045a13872118", peran: "petugas", telepon: "081210000009", kabupaten: "Kota Denpasar", desa: null, aktif: true },
    { id: 11, nama: "Pelapor Desa Mengwi", email: "pelapor.mengwi@siagaair.id", passwordHash: "4fcb41ae9a620e7116d7733de85f3edb466b6aad1e3b6832bf077cf182b92f34", peran: "pelapor", telepon: "081220000001", kabupaten: "Kab. Badung", desa: "Desa Mengwi", aktif: true },
    { id: 12, nama: "Pelapor Desa Abiansemal", email: "pelapor.abiansemal@siagaair.id", passwordHash: "2de2717da434d80404d59f8ea87bbd7f011c5504a556d5bd8549f96f4b9eac43", peran: "pelapor", telepon: "081220000002", kabupaten: "Kab. Badung", desa: "Desa Abiansemal", aktif: true },
    { id: 13, nama: "Pelapor Desa Petang", email: "pelapor.petang@siagaair.id", passwordHash: "afb855a88a56219ddd7a8fab513dc11ad9899e2bb1873f5ff343afeca3222114", peran: "pelapor", telepon: "081220000003", kabupaten: "Kab. Badung", desa: "Desa Petang", aktif: true },
    { id: 14, nama: "Pelapor Desa Kintamani", email: "pelapor.kintamani@siagaair.id", passwordHash: "48f25645959a967671b4e202c396a28011cd5d5f89f33ef6a5727d4462a5ff05", peran: "pelapor", telepon: "081220000004", kabupaten: "Kab. Bangli", desa: "Desa Kintamani", aktif: true },
    { id: 15, nama: "Pelapor Desa Tembuku", email: "pelapor.tembuku@siagaair.id", passwordHash: "c0fe1e4e094ea7909148a117d80db154e6b5f1e2741a187d20325782f974276a", peran: "pelapor", telepon: "081220000005", kabupaten: "Kab. Bangli", desa: "Desa Tembuku", aktif: true },
    { id: 16, nama: "Pelapor Desa Susut", email: "pelapor.susut@siagaair.id", passwordHash: "64edd7a9305b1d653afcbb9fab0c0f2e73ca55f3ea08b1068fe86311dedf75d5", peran: "pelapor", telepon: "081220000006", kabupaten: "Kab. Bangli", desa: "Desa Susut", aktif: true },
    { id: 17, nama: "Pelapor Desa Sukasada", email: "pelapor.sukasada@siagaair.id", passwordHash: "ac28228dd645624e916e6977e85d3f7a6cf9521850e002e3b1043ec4c4551eb1", peran: "pelapor", telepon: "081220000007", kabupaten: "Kab. Buleleng", desa: "Desa Sukasada", aktif: true },
    { id: 18, nama: "Pelapor Desa Banjar", email: "pelapor.banjar@siagaair.id", passwordHash: "9fed39ae627c1ef7c45a52b2222053e7853cc7bffe817eddd61ecf10507fc669", peran: "pelapor", telepon: "081220000008", kabupaten: "Kab. Buleleng", desa: "Desa Banjar", aktif: true },
    { id: 19, nama: "Pelapor Desa Gerokgak", email: "pelapor.gerokgak@siagaair.id", passwordHash: "8da25b073dc8c898c2580edcb0ccac0fbd70d8f64512678a6e3d6c4adb0b26c6", peran: "pelapor", telepon: "081220000009", kabupaten: "Kab. Buleleng", desa: "Desa Gerokgak", aktif: true },
    { id: 20, nama: "Pelapor Desa Ubud", email: "pelapor.ubud@siagaair.id", passwordHash: "f248f0c06a661cb9c00de4e48cbfb66f360217ded8c13e2345ef674f23ba67e1", peran: "pelapor", telepon: "081220000010", kabupaten: "Kab. Gianyar", desa: "Desa Ubud", aktif: true },
    { id: 21, nama: "Pelapor Desa Sukawati", email: "pelapor.sukawati@siagaair.id", passwordHash: "1cee5458b3c407c0ef474164600e2b5dadbaf306972faf290a720dbf0ca9d427", peran: "pelapor", telepon: "081220000011", kabupaten: "Kab. Gianyar", desa: "Desa Sukawati", aktif: true },
    { id: 22, nama: "Pelapor Desa Blahbatuh", email: "pelapor.blahbatuh@siagaair.id", passwordHash: "792a4889a0184aad56333b7ee822c1c5d39808c0771ff0c1ccdb5467a348fff6", peran: "pelapor", telepon: "081220000012", kabupaten: "Kab. Gianyar", desa: "Desa Blahbatuh", aktif: true },
    { id: 23, nama: "Pelapor Kelurahan Negara", email: "pelapor.negara@siagaair.id", passwordHash: "92947432ef6babdaf1bd2d14ef87ee3dedf6beed824bb15a7e580963ea8a5814", peran: "pelapor", telepon: "081220000013", kabupaten: "Kab. Jembrana", desa: "Kelurahan Negara", aktif: true },
    { id: 24, nama: "Pelapor Desa Mendoyo", email: "pelapor.mendoyo@siagaair.id", passwordHash: "30fd5a221744da4f965d4bda20bc22570af53169d72396f600173aaf6c0a6e96", peran: "pelapor", telepon: "081220000014", kabupaten: "Kab. Jembrana", desa: "Desa Mendoyo", aktif: true },
    { id: 25, nama: "Pelapor Desa Pekutatan", email: "pelapor.pekutatan@siagaair.id", passwordHash: "408ea10aa12efab6807a614feff695e9a75825b75cf30c8342a2fc88cb390688", peran: "pelapor", telepon: "081220000015", kabupaten: "Kab. Jembrana", desa: "Desa Pekutatan", aktif: true },
    { id: 26, nama: "Pelapor Desa Ban", email: "pelapor.ban@siagaair.id", passwordHash: "fe4c238a60b198aeea5898347d8c721fdc8c59e7e922629fee989b9eb2545547", peran: "pelapor", telepon: "081220000016", kabupaten: "Kab. Karangasem", desa: "Desa Ban", aktif: true },
    { id: 27, nama: "Pelapor Desa Kubu", email: "pelapor.kubu@siagaair.id", passwordHash: "3369d3f45937d660cafa6040193861b6fdcb5d000c5b185e9d90464df6e17908", peran: "pelapor", telepon: "081220000017", kabupaten: "Kab. Karangasem", desa: "Desa Kubu", aktif: true },
    { id: 28, nama: "Pelapor Desa Rendang", email: "pelapor.rendang@siagaair.id", passwordHash: "777a69c861ac337bf10733143f9a6762170b281884d665b59043eedc56f65465", peran: "pelapor", telepon: "081220000018", kabupaten: "Kab. Karangasem", desa: "Desa Rendang", aktif: true },
    { id: 29, nama: "Pelapor Kelurahan Semarapura", email: "pelapor.semarapura@siagaair.id", passwordHash: "78aea56609a9efd097f0a429f491d5a84ceec6f55c7541032f6ff906b3bce166", peran: "pelapor", telepon: "081220000019", kabupaten: "Kab. Klungkung", desa: "Kelurahan Semarapura", aktif: true },
    { id: 30, nama: "Pelapor Desa Banjarangkan", email: "pelapor.banjarangkan@siagaair.id", passwordHash: "e8b31762eb7b1e552f7bbc9daf195b9649d71e8556972a9648a2221cb246c175", peran: "pelapor", telepon: "081220000020", kabupaten: "Kab. Klungkung", desa: "Desa Banjarangkan", aktif: true },
    { id: 31, nama: "Pelapor Desa Dawan", email: "pelapor.dawan@siagaair.id", passwordHash: "49467ee9db634bef112578aa43d3fbd76e581d2df3dcf1d033653703d233ce2c", peran: "pelapor", telepon: "081220000021", kabupaten: "Kab. Klungkung", desa: "Desa Dawan", aktif: true },
    { id: 32, nama: "Pelapor Desa Kediri", email: "pelapor.kediri@siagaair.id", passwordHash: "5d0c11c11c475c9c5f2c996d461a61e886c1e30a0c4673ff110e89ed41f424d4", peran: "pelapor", telepon: "081220000022", kabupaten: "Kab. Tabanan", desa: "Desa Kediri", aktif: true },
    { id: 33, nama: "Pelapor Desa Marga", email: "pelapor.marga@siagaair.id", passwordHash: "099ccb8dee051763a6cff2d725b61c02c4e8ebbe70bbdc631a609efcfd68c373", peran: "pelapor", telepon: "081220000023", kabupaten: "Kab. Tabanan", desa: "Desa Marga", aktif: true },
    { id: 34, nama: "Pelapor Desa Penebel", email: "pelapor.penebel@siagaair.id", passwordHash: "d85f28d3eba412628c87f18d38718d3e825721b677a92e7b2677763e68967ac0", peran: "pelapor", telepon: "081220000024", kabupaten: "Kab. Tabanan", desa: "Desa Penebel", aktif: true },
    { id: 35, nama: "Pelapor Kelurahan Sanur", email: "pelapor.sanur@siagaair.id", passwordHash: "316d598831c1b6be2c6bba4b1600d063176f0a5622a7cb55f887785c6b1a991e", peran: "pelapor", telepon: "081220000025", kabupaten: "Kota Denpasar", desa: "Kelurahan Sanur", aktif: true },
    { id: 36, nama: "Pelapor Kelurahan Kesiman", email: "pelapor.kesiman@siagaair.id", passwordHash: "56535654087a4ec296f65d5b563906378d6fec68d681d4d89123ccf06c1c6ff9", peran: "pelapor", telepon: "081220000026", kabupaten: "Kota Denpasar", desa: "Kelurahan Kesiman", aktif: true },
    { id: 37, nama: "Pelapor Desa Peguyangan", email: "pelapor.peguyangan@siagaair.id", passwordHash: "54f44dbfc34f44553b8ccb6a6c86ee1924b2b6bfd099ca858378b7ff3b7701ff", peran: "pelapor", telepon: "081220000027", kabupaten: "Kota Denpasar", desa: "Desa Peguyangan", aktif: true }
  ];

  var DUSUN = ['Dusun Ban', 'Dusun Pengalusan', 'Dusun Temakung', 'Dusun Manikaji', 'Dusun Panek', 'Dusun Cegi', 'Dusun Belong'];
  var DESKRIPSI = [
    'Sumur warga mulai kering sejak dua minggu terakhir, air hanya keluar pada pagi hari.',
    'Sumber mata air di dekat dusun debitnya menurun drastis, warga antre sejak subuh.',
    'Bak penampungan bersama hampir kosong, kebutuhan minum dan masak mulai terganggu.',
    'Pipa distribusi dari sumber utama tidak mengalir, warga mengambil air ke desa sebelah.',
    'Air sumur berubah keruh dan berkurang, keluarga dengan balita dan lansia paling terdampak.',
    'Tandon dusun hanya terisi seperempat, pembagian air dilakukan bergiliran tiap dua hari.'
  ];

  /* [id, status, tanggal, kabupaten, desa, dusun, keluarga, kebutuhanLiter, kondisi] */
  var LAPORAN_SEED = [
    ["SA-002", "Selesai", "2026-11-20", "Kab. Karangasem", "Desa Kubu", "Banjar Kubu", 5, 900, "Terbatas"],
    ["SA-003", "Selesai", "2026-11-21", "Kab. Karangasem", "Desa Rendang", "Banjar Rendang", 6, 1100, "Sangat terbatas"],
    ["SA-004", "Ditangani", "2026-11-21", "Kab. Badung", "Desa Mengwi", "Banjar Mengwi", 7, 1300, "Terbatas"],
    ["SA-005", "Menunggu", "2026-11-22", "Kab. Badung", "Desa Abiansemal", "Banjar Abiansemal", 4, 800, "Berkurang"],
    ["SA-006", "Disetujui", "2026-11-22", "Kab. Bangli", "Desa Kintamani", "Banjar Kintamani", 8, 1500, "Sangat terbatas"],
    ["SA-007", "Selesai", "2026-11-23", "Kab. Bangli", "Desa Tembuku", "Banjar Tembuku", 6, 1000, "Terbatas"],
    ["SA-008", "Menunggu", "2026-11-23", "Kab. Buleleng", "Desa Sukasada", "Banjar Sukasada", 3, 700, "Berkurang"],
    ["SA-009", "Disetujui", "2026-11-24", "Kab. Buleleng", "Desa Gerokgak", "Banjar Gerokgak", 9, 1700, "Tidak tersedia"],
    ["SA-010", "Selesai", "2026-11-24", "Kab. Gianyar", "Desa Ubud", "Banjar Ubud", 5, 950, "Sangat terbatas"],
    ["SA-011", "Ditangani", "2026-11-25", "Kab. Gianyar", "Desa Sukawati", "Banjar Sukawati", 10, 1900, "Sangat terbatas"],
    ["SA-012", "Menunggu", "2026-11-25", "Kab. Jembrana", "Kelurahan Negara", "Banjar Negara", 2, 600, "Terbatas"],
    ["SA-013", "Disetujui", "2026-11-26", "Kab. Jembrana", "Desa Mendoyo", "Banjar Mendoyo", 7, 1400, "Terbatas"],
    ["SA-014", "Selesai", "2026-11-26", "Kab. Klungkung", "Kelurahan Semarapura", "Banjar Semarapura", 8, 1600, "Sangat terbatas"],
    ["SA-015", "Menunggu", "2026-11-27", "Kab. Klungkung", "Desa Dawan", "Banjar Dawan", 5, 850, "Berkurang"],
    ["SA-016", "Selesai", "2026-11-28", "Kab. Tabanan", "Desa Kediri", "Banjar Kediri", 7, 2500, "Sangat terbatas"],
    ["SA-017", "Disetujui", "2026-11-28", "Kota Denpasar", "Kelurahan Sanur", "Banjar Sanur", 6, 1200, "Terbatas"],
    ["SA-018", "Selesai", "2026-12-05", "Kab. Karangasem", "Desa Ban", "Dusun Temakung", 12, 4000, "Sangat terbatas"],
    ["SA-019", "Menunggu", "2026-11-29", "Kota Denpasar", "Kelurahan Kesiman", "Banjar Kesiman", 4, 750, "Berkurang"],
    ["SA-020", "Disetujui", "2026-11-30", "Kab. Tabanan", "Desa Marga", "Banjar Marga", 8, 1550, "Sangat terbatas"],
    ["SA-021", "Selesai", "2026-11-30", "Kab. Bangli", "Desa Susut", "Banjar Susut", 9, 1750, "Terbatas"],
    ["SA-022", "Ditangani", "2026-12-01", "Kab. Buleleng", "Desa Banjar", "Banjar Banjar", 11, 2100, "Tidak tersedia"],
    ["SA-023", "Menunggu", "2026-12-01", "Kab. Gianyar", "Desa Blahbatuh", "Banjar Blahbatuh", 3, 650, "Berkurang"],
    ["SA-024", "Disetujui", "2026-12-07", "Kab. Karangasem", "Desa Ban", "Dusun Pengalusan", 9, 2000, "Sangat terbatas"],
    ["SA-025", "Menunggu", "2026-12-02", "Kab. Jembrana", "Desa Pekutatan", "Banjar Pekutatan", 2, 550, "Terbatas"],
    ["SA-026", "Ditangani", "2026-12-08", "Kab. Karangasem", "Desa Ban", "Dusun Manikaji", 8, 1800, "Sangat terbatas"],
    ["SA-027", "Menunggu", "2026-12-09", "Kab. Karangasem", "Desa Ban", "Dusun Panek", 6, 1200, "Tidak tersedia"]
  ];

  var DISTRIBUSI_SEED = [
    ['SA-016', '2026-12-05', 2500, 'Selesai'],
    ['SA-018', '2026-12-07', 4000, 'Selesai'],
    ['SA-026', '2026-12-10', 1800, 'Terjadwal']
  ];

  function tanggalISO(tanggal) { return tanggal.toISOString().slice(0, 10); }
  function tambahHari(iso, hari) {
    var d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + hari);
    return tanggalISO(d);
  }
  function selisihHari(dariIso, sampaiIso) {
    return Math.round((new Date(sampaiIso + 'T00:00:00Z').getTime() -
      new Date(dariIso + 'T00:00:00Z').getTime()) / 86400000);
  }

  function buatSeed() {
    var users = AKUN_AWAL.map(function (u) {
      return {
        id: u.id, nama: u.nama, email: u.email, passwordHash: u.passwordHash,
        peran: u.peran, telepon: u.telepon, kabupaten: u.kabupaten,
        desa: u.desa, aktif: u.aktif !== false,
        wilayah: u.desa ? u.desa + ', ' + u.kabupaten : (u.kabupaten || 'Provinsi Bali')
      };
    });
    function pelaporDesa(desa) {
      for (var i = 0; i < users.length; i++) {
        if (users[i].peran === 'pelapor' && users[i].desa === desa) return users[i];
      }
      return null;
    }
    function petugasWilayah(kabupaten) {
      for (var i = 0; i < users.length; i++) {
        if (users[i].peran === 'petugas' && users[i].kabupaten === kabupaten) return users[i];
      }
      return null;
    }

    var laporan = [], distribusi = [], riwayat = [];
    LAPORAN_SEED.forEach(function (baris, i) {
      var id = baris[0], status = baris[1], tanggal = baris[2];
      var kabupaten = baris[3], desa = baris[4], dusun = baris[5];
      var pemilik = pelaporDesa(desa);
      laporan.push({
        id: id, userId: pemilik ? pemilik.id : null,
        pelapor: pemilik ? pemilik.nama : 'Pelapor ' + desa,
        emailPelapor: pemilik ? pemilik.email : '',
        kabupaten: kabupaten, desa: desa, wilayah: desa, dusun: dusun,
        alamatWilayah: dusun + ', ' + desa + ', ' + kabupaten,
        anggotaKeluarga: 3 + (i % 4), keluarga: baris[6],
        kebutuhanLiter: baris[7], kondisi: baris[8],
        deskripsi: DESKRIPSI[i % DESKRIPSI.length],
        kontak: pemilik ? pemilik.nama : 'Pelapor ' + desa,
        telepon: pemilik ? pemilik.telepon : '',
        tanggal: tanggal, status: status, foto: null
      });
      riwayat.push({ id: riwayat.length + 1, laporanId: id, tanggal: tanggal,
        judul: 'Laporan diterima', keterangan: 'Pengajuan tercatat.' });
      if (status !== 'Menunggu') {
        riwayat.push({ id: riwayat.length + 1, laporanId: id,
          tanggal: id === 'SA-026' ? tanggal : tambahHari(tanggal, 1),
          judul: 'Laporan disetujui', keterangan: 'Data kebutuhan terverifikasi.' });
      }
    });

    DISTRIBUSI_SEED.forEach(function (baris) {
      var lap = null;
      laporan.forEach(function (l) { if (l.id === baris[0]) lap = l; });
      var petugas = lap ? petugasWilayah(lap.kabupaten) : null;
      distribusi.push({
        id: distribusi.length + 1, laporanId: baris[0], tanggal: baris[1],
        volumeLiter: baris[2],
        petugas: petugas ? petugas.nama : 'Petugas BPBD',
        status: baris[3],
        catatan: baris[3] === 'Terjadwal'
          ? 'Rencana penyaluran air bersih dengan tangki ke titik kumpul dusun.'
          : 'Penyaluran air bersih dengan tangki ke titik kumpul dusun.'
      });
      if (baris[3] === 'Terjadwal') {
        riwayat.push({ id: riwayat.length + 1, laporanId: baris[0],
          tanggal: tambahHari(baris[1], -1), judul: 'Distribusi dijadwalkan',
          keterangan: 'Rencana penyaluran 10 Des 2026.' });
      } else {
        riwayat.push({ id: riwayat.length + 1, laporanId: baris[0], tanggal: baris[1],
          judul: 'Penyaluran selesai',
          keterangan: baris[2].toLocaleString('id-ID') +
            ' liter air bersih disalurkan ke ' + (lap ? lap.desa : 'wilayah laporan') + '.' });
      }
    });
    riwayat.sort(function (a, b) {
      if (a.laporanId !== b.laporanId) return a.laporanId < b.laporanId ? -1 : 1;
      if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? -1 : 1;
      return a.id - b.id;
    });
    riwayat.forEach(function (r, i) { r.id = i + 1; });

    var notifikasi = [
      { id: 1, email: 'pelapor.ban@siagaair.id', laporanId: 'SA-018', tanggal: '2026-12-07',
        judul: 'Penyaluran selesai',
        pesan: 'SA-018: 4.000 liter air bersih sudah disalurkan ke Dusun Temakung.', dibaca: true },
      { id: 2, email: 'pelapor.ban@siagaair.id', laporanId: 'SA-024', tanggal: '2026-12-08',
        judul: 'Laporan disetujui',
        pesan: 'SA-024 lolos verifikasi dan masuk antrean penjadwalan tangki.', dibaca: false },
      { id: 3, email: 'pelapor.ban@siagaair.id', laporanId: 'SA-026', tanggal: '2026-12-09',
        judul: 'Penyaluran dijadwalkan',
        pesan: 'SA-026: tangki 1.800 liter dijadwalkan datang 10 Des 2026. Siapkan jeriken di titik kumpul dusun.', dibaca: false },
      { id: 4, email: 'petugas.karangasem@siagaair.id', laporanId: 'SA-027', tanggal: '2026-12-09',
        judul: 'Laporan prioritas tinggi',
        pesan: 'SA-027 dari Dusun Panek, Desa Ban masuk dengan skor prioritas 8/12 dan air tidak tersedia.', dibaca: false }
    ];

    return {
      users: users, laporan: laporan, distribusi: distribusi,
      riwayat: riwayat, notifikasi: notifikasi,
      stok: { kapasitas: 20000, sisa: 13500 },
      nomorBerikutnya: 28
    };
  }

  function hitungStatistik(db) {
    var s = { total: 0, menunggu: 0, disetujui: 0, ditangani: 0, selesai: 0,
      ditolak: 0, dibatalkan: 0, airTercatat: 0, penyaluranSelesai: 0,
      keluargaPenerima: 0, perKabupaten: {} };
    KABUPATEN.forEach(function (k) {
      s.perKabupaten[k] = { total: 0, menunggu: 0, selesai: 0, airTercatat: 0 };
    });
    var perId = {};
    db.laporan.forEach(function (l) {
      perId[l.id] = l;
      if (l.status !== 'Dibatalkan') s.total++;
      var kunci = l.status.toLowerCase();
      if (typeof s[kunci] === 'number') s[kunci]++;
      var pk = s.perKabupaten[l.kabupaten];
      if (pk && l.status !== 'Dibatalkan') {
        pk.total++;
        if (l.status === 'Menunggu') pk.menunggu++;
        if (l.status === 'Selesai') pk.selesai++;
      }
    });
    db.distribusi.forEach(function (d) {
      if (d.status && d.status !== 'Selesai') return;
      s.airTercatat += Number(d.volumeLiter) || 0;
      s.penyaluranSelesai++;
      var l = perId[d.laporanId];
      if (l) {
        s.keluargaPenerima += Number(l.keluarga) || 0;
        if (s.perKabupaten[l.kabupaten]) {
          s.perKabupaten[l.kabupaten].airTercatat += Number(d.volumeLiter) || 0;
        }
      }
    });
    return s;
  }

  function skorPrioritas(laporan, tanggalAcuan) {
    var peta = { 'Tidak tersedia': 5, 'Sangat terbatas': 4, 'Terbatas': 3,
      'Berkurang': 2, 'Masih mengalir': 1 };
    var skorKetersediaan = peta[laporan.kondisi] != null ? peta[laporan.kondisi] : 2;
    var skorKeluarga = laporan.keluarga >= 10 ? 4 : laporan.keluarga >= 6 ? 3
      : laporan.keluarga >= 3 ? 2 : 1;
    var hariMenunggu = tanggalAcuan
      ? Math.max(0, selisihHari(laporan.tanggal, tanggalAcuan)) : 0;
    var skorLama = hariMenunggu >= 6 ? 3 : hariMenunggu >= 3 ? 2 : hariMenunggu >= 1 ? 1 : 0;
    var total = skorKetersediaan + skorKeluarga + skorLama;
    return { total: total, ketersediaan: skorKetersediaan, kondisi: skorKetersediaan,
      keluarga: skorKeluarga, lamaMenunggu: skorLama, hariMenunggu: hariMenunggu,
      label: total >= 8 ? 'Tinggi' : total >= 5 ? 'Sedang' : 'Rendah' };
  }

  function estimasiKebutuhan(anggotaKeluarga, keluarga, literPerOrang) {
    var hasil = (Number(anggotaKeluarga) || 0) * (Number(keluarga) || 0) *
      (Number(literPerOrang) || 0);
    return Math.max(0, Math.round(hasil / 50) * 50);
  }

  function trenLaporan(db, tanggalAcuan, jumlahHari) {
    var hasil = [];
    if (!tanggalAcuan) return hasil;
    for (var i = jumlahHari - 1; i >= 0; i--) {
      var tgl = tambahHari(tanggalAcuan, -i);
      hasil.push({ tanggal: tgl, jumlah: db.laporan.filter(function (l) {
        return l.tanggal === tgl && l.status !== 'Dibatalkan';
      }).length });
    }
    return hasil;
  }

  var api = {
    WILAYAH_BALI: WILAYAH_BALI, KABUPATEN: KABUPATEN, WILAYAH: WILAYAH,
    DESA_BALI: DESA_BALI, KONDISI_SUMBER_AIR: KONDISI_SUMBER_AIR,
    STATUS: STATUS, STATUS_PENYALURAN: STATUS_PENYALURAN, PERAN: PERAN,
    AKUN_AWAL: AKUN_AWAL, DUSUN: DUSUN, buatSeed: buatSeed,
    hitungStatistik: hitungStatistik, skorPrioritas: skorPrioritas,
    estimasiKebutuhan: estimasiKebutuhan, trenLaporan: trenLaporan,
    tambahHari: tambahHari
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SIAGA = api;
})(typeof window !== 'undefined' ? window : globalThis);
