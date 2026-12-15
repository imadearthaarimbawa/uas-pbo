/*
 * Siaga Air — data awal (seed) & logika murni.
 * File ini tidak menyentuh DOM, jadi bisa diuji dengan Node.js.
 * Di browser, isinya tersedia sebagai window.SIAGA.
 *
 * Seed disesuaikan dengan desain Figma (UAS PBO):
 * 26 laporan SA-002..SA-027 (8 Menunggu, 6 Disetujui, 4 Ditangani,
 * 8 Selesai), penyaluran selesai hanya SA-016 + SA-018 = 6.500 liter,
 * dan SA-026 terjadwal 10 Des 2026 (belum dihitung sebagai tersalurkan).
 */
(function (global) {
  'use strict';

  var WILAYAH = ['Desa Ban', 'Desa Tianyar', 'Desa Tulamben', 'Desa Sukadana', 'Desa Dukuh', 'Desa Baturinggit'];

  // Pilihan dropdown "Ketersediaan air saat ini" (urutan dari paling parah).
  var KONDISI_SUMBER_AIR = [
    'Tidak tersedia',
    'Sangat terbatas',
    'Terbatas',
    'Berkurang',
    'Masih mengalir'
  ];

  var STATUS = ['Menunggu', 'Disetujui', 'Ditangani', 'Selesai', 'Ditolak', 'Dibatalkan'];
  var STATUS_PENYALURAN = ['Terjadwal', 'Selesai'];

  // Akun demo (password hanya untuk demo lokal/online, jangan dipakai di produksi).
  var AKUN_DEMO = [
    { nama: 'Warga Demo', email: 'warga@siagaair.id', password: 'warga123', peran: 'warga', telepon: '081234567890', wilayah: 'Desa Ban' },
    { nama: 'Petugas Demo', email: 'petugas@siagaair.id', password: 'petugas123', peran: 'petugas', telepon: '081298765432', wilayah: 'Desa Ban' }
  ];

  var NAMA_PELAPOR = [
    'Made Wirawan', 'Ni Luh Sari', 'Ketut Arta', 'Wayan Sudirta', 'Ni Made Rai',
    'Gede Purnama', 'Kadek Dewi', 'Nyoman Suardana', 'Putu Ayu Lestari', 'Komang Triana',
    'I Gusti Ngurah', 'Ni Ketut Wulan', 'Made Dharma', 'Wayan Kosteria', 'Ni Putu Eka',
    'Ketut Sujana', 'Luh Putu Intan', 'Gede Mahendra', 'Ni Wayan Rini', 'Made Surya',
    'Kadek Yoga', 'Ni Luh Putri', 'Wayan Arimbawa'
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

  /*
   * Seed laporan persis desain:
   * [id, status, tanggal, wilayah, keluargaTerdampak, kebutuhanLiter, ketersediaanAir]
   * Laporan milik akun warga demo: SA-026, SA-024, SA-018 (Desa Ban).
   */
  var LAPORAN_SEED = [
    ['SA-002', 'Selesai',   '2026-11-20', 'Desa Tianyar',   5,  900, 'Terbatas'],
    ['SA-003', 'Selesai',   '2026-11-21', 'Desa Tulamben',  6, 1100, 'Sangat terbatas'],
    ['SA-004', 'Ditangani', '2026-11-21', 'Desa Sukadana',  7, 1300, 'Terbatas'],
    ['SA-005', 'Menunggu',  '2026-11-22', 'Desa Dukuh',     4,  800, 'Berkurang'],
    ['SA-006', 'Disetujui', '2026-11-22', 'Desa Baturinggit', 8, 1500, 'Sangat terbatas'],
    ['SA-007', 'Selesai',   '2026-11-23', 'Desa Ban',       6, 1000, 'Terbatas'],
    ['SA-008', 'Menunggu',  '2026-11-23', 'Desa Tianyar',   3,  700, 'Berkurang'],
    ['SA-009', 'Disetujui', '2026-11-24', 'Desa Tulamben',  9, 1700, 'Tidak tersedia'],
    ['SA-010', 'Selesai',   '2026-11-24', 'Desa Sukadana',  5,  950, 'Sangat terbatas'],
    ['SA-011', 'Ditangani', '2026-11-25', 'Desa Dukuh',    10, 1900, 'Sangat terbatas'],
    ['SA-012', 'Menunggu',  '2026-11-25', 'Desa Baturinggit', 2, 600, 'Terbatas'],
    ['SA-013', 'Disetujui', '2026-11-26', 'Desa Ban',       7, 1400, 'Terbatas'],
    ['SA-014', 'Selesai',   '2026-11-26', 'Desa Tianyar',   8, 1600, 'Sangat terbatas'],
    ['SA-015', 'Menunggu',  '2026-11-27', 'Desa Tulamben',  5,  850, 'Berkurang'],
    ['SA-016', 'Selesai',   '2026-11-28', 'Desa Ban',       7, 2500, 'Sangat terbatas'],
    ['SA-017', 'Disetujui', '2026-11-28', 'Desa Sukadana',  6, 1200, 'Terbatas'],
    ['SA-018', 'Selesai',   '2026-12-05', 'Desa Ban',      12, 4000, 'Sangat terbatas'],
    ['SA-019', 'Menunggu',  '2026-11-29', 'Desa Dukuh',     4,  750, 'Berkurang'],
    ['SA-020', 'Disetujui', '2026-11-30', 'Desa Baturinggit', 8, 1550, 'Sangat terbatas'],
    ['SA-021', 'Selesai',   '2026-11-30', 'Desa Ban',       9, 1750, 'Terbatas'],
    ['SA-022', 'Ditangani', '2026-12-01', 'Desa Tianyar',  11, 2100, 'Tidak tersedia'],
    ['SA-023', 'Menunggu',  '2026-12-01', 'Desa Tulamben',  3,  650, 'Berkurang'],
    ['SA-024', 'Disetujui', '2026-12-07', 'Desa Ban',       9, 2000, 'Sangat terbatas'],
    ['SA-025', 'Menunggu',  '2026-12-02', 'Desa Sukadana',  2,  550, 'Terbatas'],
    ['SA-026', 'Ditangani', '2026-12-08', 'Desa Ban',       8, 1800, 'Sangat terbatas'],
    ['SA-027', 'Menunggu',  '2026-12-09', 'Desa Ban',       6, 1200, 'Tidak tersedia']
  ];

  /*
   * Seed penyaluran persis desain. Volume Terjadwal TIDAK dihitung
   * sebagai air tersalurkan: total Selesai = 2.500 + 4.000 = 6.500 liter,
   * keluarga penerima = 7 + 12 = 19 keluarga.
   * [laporanId, tanggal, volumeLiter, statusPenyaluran]
   */
  var DISTRIBUSI_SEED = [
    ['SA-016', '2026-12-05', 2500, 'Selesai'],
    ['SA-018', '2026-12-07', 4000, 'Selesai'],
    ['SA-026', '2026-12-10', 1800, 'Terjadwal']
  ];

  function tanggalISO(tanggal) {
    return tanggal.toISOString().slice(0, 10);
  }

  function tambahHari(iso, hari) {
    var d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + hari);
    return tanggalISO(d);
  }

  function selisihHari(dariIso, sampaiIso) {
    var a = new Date(dariIso + 'T00:00:00Z').getTime();
    var b = new Date(sampaiIso + 'T00:00:00Z').getTime();
    return Math.round((b - a) / 86400000);
  }

  function buatSeed() {
    var users = AKUN_DEMO.map(function (u, i) {
      return {
        id: i + 1, nama: u.nama, email: u.email, password: u.password,
        peran: u.peran, telepon: u.telepon, wilayah: u.wilayah
      };
    });

    var laporan = [];
    var distribusi = [];
    var riwayat = [];

    LAPORAN_SEED.forEach(function (baris, i) {
      var id = baris[0];
      var status = baris[1];
      var tanggal = baris[2];
      var wilayah = baris[3];
      var keluarga = baris[4];
      var kebutuhan = baris[5];
      var kondisi = baris[6];

      // Tiga laporan milik akun warga demo, sesuai contoh di desain.
      var milikDemo = (id === 'SA-026' || id === 'SA-024' || id === 'SA-018');
      var pelapor = milikDemo ? 'Warga Demo' : NAMA_PELAPOR[i % NAMA_PELAPOR.length];
      var dusun = DUSUN[i % DUSUN.length];

      laporan.push({
        id: id,
        pelapor: pelapor,
        emailPelapor: milikDemo ? 'warga@siagaair.id' : 'warga' + Number(id.slice(3)) + '@contoh.id',
        wilayah: wilayah,
        dusun: dusun,
        alamatWilayah: dusun + ', ' + wilayah,
        anggotaKeluarga: 3 + (i % 4),
        keluarga: keluarga,
        kebutuhanLiter: kebutuhan,
        kondisi: kondisi,
        deskripsi: DESKRIPSI[i % DESKRIPSI.length],
        kontak: pelapor,
        telepon: milikDemo ? '081234567890' : '0812' + ('00000000' + (34560000 + i * 137)).slice(-8),
        tanggal: tanggal,
        status: status,
        foto: null
      });

      riwayat.push({
        id: riwayat.length + 1, laporanId: id, tanggal: tanggal,
        judul: 'Laporan diterima',
        keterangan: 'Pengajuan tercatat.'
      });

      if (status !== 'Menunggu') {
        riwayat.push({
          id: riwayat.length + 1, laporanId: id,
          // SA-026 disetujui di hari yang sama (8 Des), sesuai timeline desain.
          tanggal: id === 'SA-026' ? tanggal : tambahHari(tanggal, 1),
          judul: 'Laporan disetujui',
          keterangan: 'Data kebutuhan terverifikasi.'
        });
      }
    });

    DISTRIBUSI_SEED.forEach(function (baris) {
      var laporanId = baris[0];
      var tanggal = baris[1];
      var volume = baris[2];
      var statusPenyaluran = baris[3];
      var lap = null;
      laporan.forEach(function (l) { if (l.id === laporanId) lap = l; });

      distribusi.push({
        id: distribusi.length + 1, laporanId: laporanId, tanggal: tanggal,
        volumeLiter: volume, petugas: 'Petugas Desa Ban',
        status: statusPenyaluran,
        catatan: statusPenyaluran === 'Terjadwal'
          ? 'Rencana penyaluran air bersih dengan tangki ke titik kumpul dusun.'
          : 'Penyaluran air bersih dengan tangki ke titik kumpul dusun.'
      });

      if (statusPenyaluran === 'Terjadwal') {
        // SA-026: dijadwalkan 9 Des untuk penyaluran 10 Des 2026.
        riwayat.push({
          id: riwayat.length + 1, laporanId: laporanId,
          tanggal: tambahHari(tanggal, -1),
          judul: 'Distribusi dijadwalkan',
          keterangan: 'Rencana penyaluran 10 Des 2026.'
        });
      } else {
        riwayat.push({
          id: riwayat.length + 1, laporanId: laporanId, tanggal: tanggal,
          judul: 'Penyaluran selesai',
          keterangan: volume.toLocaleString('id-ID') + ' liter air bersih disalurkan ke ' +
            (lap ? lap.wilayah : 'wilayah laporan') + '.'
        });
      }
    });

    // Urutkan riwayat per laporan secara kronologis (id mengikuti urutan itu).
    riwayat.sort(function (a, b) {
      if (a.laporanId !== b.laporanId) return a.laporanId < b.laporanId ? -1 : 1;
      if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? -1 : 1;
      return a.id - b.id;
    });
    riwayat.forEach(function (r, i) { r.id = i + 1; });

    var notifikasi = [
      { id: 1, email: 'warga@siagaair.id', laporanId: 'SA-018', tanggal: '2026-12-07',
        judul: 'Penyaluran selesai',
        pesan: 'SA-018: 4.000 liter air bersih sudah disalurkan ke Dusun Temakung.',
        dibaca: true },
      { id: 2, email: 'warga@siagaair.id', laporanId: 'SA-024', tanggal: '2026-12-08',
        judul: 'Laporan disetujui',
        pesan: 'SA-024 lolos verifikasi dan masuk antrean penjadwalan tangki.',
        dibaca: false },
      { id: 3, email: 'warga@siagaair.id', laporanId: 'SA-026', tanggal: '2026-12-09',
        judul: 'Penyaluran dijadwalkan',
        pesan: 'SA-026: tangki 1.800 liter dijadwalkan datang 10 Des 2026. Siapkan jeriken di titik kumpul dusun.',
        dibaca: false },
      { id: 4, email: 'petugas@siagaair.id', laporanId: 'SA-027', tanggal: '2026-12-09',
        judul: 'Laporan prioritas tinggi',
        pesan: 'SA-027 dari Dusun Panek masuk dengan skor prioritas 8/12 dan air tidak tersedia.',
        dibaca: false }
    ];

    return {
      users: users,
      laporan: laporan,
      distribusi: distribusi,
      riwayat: riwayat,
      notifikasi: notifikasi,
      // Tangki posko: kapasitas 20.000 L; 6.500 L sudah tersalurkan pada seed.
      stok: { kapasitas: 20000, sisa: 13500 },
      nomorBerikutnya: 28
    };
  }

  function hitungStatistik(db) {
    var s = {
      total: 0, menunggu: 0, disetujui: 0,
      ditangani: 0, selesai: 0, ditolak: 0, dibatalkan: 0,
      airTercatat: 0, penyaluranSelesai: 0, keluargaPenerima: 0
    };
    var perId = {};
    db.laporan.forEach(function (l) {
      perId[l.id] = l;
      if (l.status !== 'Dibatalkan') s.total++;
      if (l.status === 'Menunggu') s.menunggu++;
      else if (l.status === 'Disetujui') s.disetujui++;
      else if (l.status === 'Ditangani') s.ditangani++;
      else if (l.status === 'Selesai') s.selesai++;
      else if (l.status === 'Ditolak') s.ditolak++;
      else if (l.status === 'Dibatalkan') s.dibatalkan++;
    });
    db.distribusi.forEach(function (d) {
      // Hanya penyaluran berstatus Selesai yang dihitung sebagai tersalurkan.
      // Catatan lama tanpa status dianggap Selesai.
      if (d.status && d.status !== 'Selesai') return;
      s.airTercatat += Number(d.volumeLiter) || 0;
      s.penyaluranSelesai++;
      if (perId[d.laporanId]) s.keluargaPenerima += Number(perId[d.laporanId].keluarga) || 0;
    });
    return s;
  }

  /*
   * Skor prioritas simulasi 0–12, sesuai rincian di desain:
   * - Ketersediaan air (maks 5): Tidak tersedia 5, Sangat terbatas 4,
   *   Terbatas 3, Berkurang 2, Masih mengalir 1.
   * - Keluarga terdampak (maks 4): >=10 keluarga 4, 6–9 keluarga 3,
   *   3–5 keluarga 2, 1–2 keluarga 1.
   * - Lama menunggu (maks 3): 0 hari 0, 1–2 hari 1, 3–5 hari 2,
   *   >=6 hari 3. Dihitung dari tanggal laporan ke tanggalAcuan;
   *   tanpa tanggalAcuan dianggap baru diterima (0 poin), sehingga
   *   SA-027 (Tidak tersedia, 6 keluarga, baru 9 Des) = 5 + 3 + 0 = 8.
   */
  function skorPrioritas(laporan, tanggalAcuan) {
    var petaKetersediaan = {
      'Tidak tersedia': 5, 'Sangat terbatas': 4, 'Terbatas': 3,
      'Berkurang': 2, 'Masih mengalir': 1
    };
    var skorKetersediaan = petaKetersediaan[laporan.kondisi] != null
      ? petaKetersediaan[laporan.kondisi] : 2;
    var skorKeluarga = laporan.keluarga >= 10 ? 4
      : laporan.keluarga >= 6 ? 3
      : laporan.keluarga >= 3 ? 2 : 1;
    var hariMenunggu = tanggalAcuan ? Math.max(0, selisihHari(laporan.tanggal, tanggalAcuan)) : 0;
    var skorLama = hariMenunggu >= 6 ? 3 : hariMenunggu >= 3 ? 2 : hariMenunggu >= 1 ? 1 : 0;
    var total = skorKetersediaan + skorKeluarga + skorLama;
    return {
      total: total,
      ketersediaan: skorKetersediaan,
      kondisi: skorKetersediaan,
      keluarga: skorKeluarga,
      lamaMenunggu: skorLama,
      hariMenunggu: hariMenunggu,
      label: total >= 8 ? 'Tinggi' : total >= 5 ? 'Sedang' : 'Rendah'
    };
  }

  // Estimasi kebutuhan: anggota per keluarga x keluarga terdampak x
  // liter per orang per hari, dibulatkan ke kelipatan 50 liter terdekat.
  function estimasiKebutuhan(anggotaKeluarga, keluarga, literPerOrang) {
    var hasil = (Number(anggotaKeluarga) || 0) * (Number(keluarga) || 0) *
      (Number(literPerOrang) || 0);
    return Math.max(0, Math.round(hasil / 50) * 50);
  }

  // Jumlah laporan masuk per hari untuk N hari terakhir sampai tanggalAcuan.
  function trenLaporan(db, tanggalAcuan, jumlahHari) {
    var hasil = [];
    for (var i = jumlahHari - 1; i >= 0; i--) {
      var tgl = tambahHari(tanggalAcuan, -i);
      hasil.push({
        tanggal: tgl,
        jumlah: db.laporan.filter(function (l) {
          return l.tanggal === tgl && l.status !== 'Dibatalkan';
        }).length
      });
    }
    return hasil;
  }

  var api = {
    WILAYAH: WILAYAH,
    KONDISI_SUMBER_AIR: KONDISI_SUMBER_AIR,
    STATUS: STATUS,
    STATUS_PENYALURAN: STATUS_PENYALURAN,
    AKUN_DEMO: AKUN_DEMO,
    DUSUN: DUSUN,
    buatSeed: buatSeed,
    hitungStatistik: hitungStatistik,
    skorPrioritas: skorPrioritas,
    estimasiKebutuhan: estimasiKebutuhan,
    trenLaporan: trenLaporan,
    tambahHari: tambahHari
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SIAGA = api;
})(typeof window !== 'undefined' ? window : globalThis);
