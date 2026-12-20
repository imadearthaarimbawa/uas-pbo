/*
 * Siaga Air — aplikasi SPA vanilla (tanpa framework).
 * Bahasa desain: dashboard bersih ala CRM modern (kartu putih, aksen teal air).
 * Routing hash (#/masuk, #/laporan-saya, ...) agar jalan di GitHub Pages.
 * Lingkup Provinsi Bali: pelapor desa, petugas kabupaten/kota, admin.
 * Dua mode data, dideteksi otomatis lewat api/health.php:
 * - MODE API (Laragon/InfinityFree): health sukses -> data MySQL
 *   lewat fetch ke folder api/ (sesi PHP), terfilter peran+wilayah.
 * - MODE LOKAL (GitHub Pages): health gagal -> data di localStorage
 *   (kunci siaga_air_db_v4) dengan seed akun yang sama.
 */
(function () {
  'use strict';

  var KUNCI_DB = 'siaga_air_db_v4';
  var KUNCI_SESI = 'siaga_air_sesi_v1';
  var KUNCI_TEMA = 'siaga_air_tema';
  var app = document.getElementById('app');

  /* ---------------- Hash kata sandi mode lokal ----------------
   * Seed & localStorage hanya menyimpan hash SHA-256 kata sandi
   * (passwordHash), tidak pernah plaintext. crypto.subtle dipakai
   * bila tersedia (konteks aman); fallback implementasi SHA-256
   * murni di bawah untuk file:// / konteks non-secure. */
  function sha256HexMurni(teks) {
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
      0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
      0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
      0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
      0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
      0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
      0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
      0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
      0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
             0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var bytes = [];
    var utf8 = unescape(encodeURIComponent(String(teks)));
    for (var i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i) & 0xff);
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (var b = 7; b >= 0; b--) {
      bytes.push(Math.floor(bitLen / Math.pow(2, b * 8)) & 0xff);
    }
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    var w = new Array(64);
    for (var blok = 0; blok < bytes.length; blok += 64) {
      var t;
      for (t = 0; t < 16; t++) {
        w[t] = (bytes[blok + t * 4] << 24) | (bytes[blok + t * 4 + 1] << 16) |
               (bytes[blok + t * 4 + 2] << 8) | bytes[blok + t * 4 + 3];
      }
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], bb = H[1], c = H[2], d = H[3];
      var e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & bb) ^ (a & c) ^ (bb & c);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = bb; bb = a; a = (temp1 + temp2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0;
      H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0;
      H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) {
      return ('00000000' + (x >>> 0).toString(16)).slice(-8);
    }).join('');
  }

  function hashSandi(teks) {
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      return window.crypto.subtle
        .digest('SHA-256', new window.TextEncoder().encode(String(teks)))
        .then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (x) {
            return ('00' + x.toString(16)).slice(-2);
          }).join('');
        })
        .catch(function () { return sha256HexMurni(teks); });
    }
    return Promise.resolve(sha256HexMurni(teks));
  }

  function sandiCocok(user, teks) {
    if (!user) return Promise.resolve(false);
    if (user.passwordHash) {
      return hashSandi(teks).then(function (h) {
        return h === user.passwordHash;
      });
    }
    // Data lokal lama (sebelum perbaikan) mungkin masih plaintext:
    // cocokkan lalu migrasikan ke hash dan hapus plaintext-nya.
    if (typeof user.password === 'string') {
      if (user.password !== teks) return Promise.resolve(false);
      return hashSandi(teks).then(function (h) {
        user.passwordHash = h;
        delete user.password;
        simpanDb(db);
        return true;
      });
    }
    return Promise.resolve(false);
  }

  /* ---------------- Penyimpanan ---------------- */

  function muatDb() {
    try {
      var mentah = localStorage.getItem(KUNCI_DB);
      if (mentah) {
        var db = JSON.parse(mentah);
        if (db && db.users && db.laporan && db.distribusi && db.riwayat) {
          if (!db.notifikasi) db.notifikasi = [];
          if (!db.stok) db.stok = { kapasitas: 20000, sisa: 13500 };
          var adaPlaintext = false;
          db.users.forEach(function (u) {
            if (typeof u.password === 'string') {
              u.passwordHash = sha256HexMurni(u.password);
              delete u.password;
              adaPlaintext = true;
            }
          });
          if (adaPlaintext) simpanDb(db);
          return db;
        }
      }
    } catch (e) { /* data rusak -> seed ulang */ }
    var seed = window.SIAGA.buatSeed();
    simpanDb(seed);
    return seed;
  }

  function simpanDb(db) {
    try {
      localStorage.setItem(KUNCI_DB, JSON.stringify(db));
      return true;
    } catch (e) {
      toast('Penyimpanan browser penuh. Hapus foto laporan atau reset data lokal.');
      return false;
    }
  }

  var db = muatDb();

  /* ---------------- Mode data: API MySQL vs lokal ---------------- */

  var modeApi = false;        // true = terhubung MySQL lewat api/
  var penggunaApi = null;     // user sesi PHP (mode API)
  var statistikServer = null; // agregat dari health/bootstrap (mode API)
  var trenServer = null;      // tren 7 hari dari health (mode API)
  var modeTerdeteksi = false; // render menunggu deteksi mode selesai
  var galatHealth = null;     // PHP ada tapi MySQL/schema belum siap

  function dbKosong() {
    return {
      users: [], laporan: [], distribusi: [], riwayat: [], notifikasi: [],
      stok: { kapasitas: 20000, sisa: 13500 }, nomorBerikutnya: 28
    };
  }

  function indikatorModeHtml() {
    return '<div class="indikator-mode' + (modeApi ? ' api' : '') + '">' +
      '<span class="titik-mode" aria-hidden="true"></span>' +
      (modeApi
        ? 'Terhubung ke MySQL &middot; data tersimpan di server'
        : 'Mode demo lokal (browser) &middot; data di localStorage' +
          (galatHealth ? ' &middot; MySQL belum siap, cek api/health.php' : '')) +
      '</div>';
  }

  /** fetch JSON same-origin dengan cookie sesi; lempar Error(pesan server). */
  function apiFetch(jalur, opsi) {
    opsi = opsi || {};
    var init = {
      method: opsi.method || 'GET',
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' }
    };
    if (opsi.body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opsi.body);
    }
    if (opsi.signal) init.signal = opsi.signal;
    return fetch(jalur, init).then(function (res) {
      return res.text().then(function (teks) {
        var data = null;
        try { data = JSON.parse(teks); } catch (e) { /* bukan JSON */ }
        if (!res.ok || !data) {
          var pesan = (data && data.error) ||
            'Server menjawab ' + res.status + '. Coba lagi sebentar.';
          var galat = new Error(pesan);
          galat.status = res.status;
          galat.data = data;
          throw galat;
        }
        return data;
      });
    }, function () {
      throw new Error('Tidak bisa menghubungi server. Pastikan ' +
        'MySQL/hosting menyala, lalu coba lagi.');
    });
  }

  function terapkanBootstrap(data) {
    penggunaApi = data.user;
    statistikServer = data.statistik || statistikServer;
    if (data.tren) trenServer = data.tren;
    db = {
      users: (data.users && data.users.length) ? data.users : [data.user],
      laporan: data.laporan || [],
      distribusi: data.distribusi || [],
      riwayat: data.riwayat || [],
      notifikasi: data.notifikasi || [],
      stok: data.stok || { kapasitas: 20000, sisa: 13500 },
      nomorBerikutnya: 28
    };
  }

  /** Ambil ulang seluruh state dari MySQL setelah mutasi. */
  function segarkanDariServer() {
    return apiFetch('api/bootstrap.php').then(function (data) {
      terapkanBootstrap(data);
      return data;
    });
  }

  /*
   * Deteksi mode saat halaman dimuat: health sukses -> MODE API
   * (sekalian ambil bootstrap bila sesi PHP masih hidup), selain itu
   * MODE LOKAL tanpa error yang mengganggu (GitHub Pages).
   */
  function deteksiMode() {
    var janjiHealth;
    if (typeof AbortController !== 'undefined') {
      var kontrol = new AbortController();
      var batas = setTimeout(function () { kontrol.abort(); }, 3000);
      janjiHealth = apiFetch('api/health.php', { signal: kontrol.signal })
        .then(function (data) { clearTimeout(batas); return data; },
              function (e) { clearTimeout(batas); throw e; });
    } else {
      janjiHealth = apiFetch('api/health.php');
    }
    return janjiHealth.then(function (data) {
      if (!data || data.ok !== true) throw new Error('health tidak ok');
      modeApi = true;
      statistikServer = data.statistik || null;
      trenServer = data.tren || null;
      db = dbKosong();
      return segarkanDariServer().catch(function () {
        // Belum masuk (401) itu wajar: tampilkan halaman masuk mode API.
        penggunaApi = null;
      });
    }).catch(function (e) {
      modeApi = false;
      penggunaApi = null;
      // PHP menjawab tapi MySQL/schema belum siap: beri tahu, jangan diam.
      // Di GitHub Pages health 404 bukan JSON, jadi tidak ada peringatan.
      if (e && e.data && e.data.ok === false && e.data.error) {
        galatHealth = e.data.error;
      }
      db = muatDb();
    });
  }

  function sesiEmail() { return localStorage.getItem(KUNCI_SESI); }

  function penggunaAktif() {
    if (modeApi) return penggunaApi;
    var email = sesiEmail();
    if (!email) return null;
    for (var i = 0; i < db.users.length; i++) {
      if (db.users[i].email === email) {
        return db.users[i].aktif === false ? null : db.users[i];
      }
    }
    return null;
  }

  function labelPeran(user) {
    if (!user) return '';
    if (user.peran === 'admin') return 'Admin Siaga Air';
    if (user.peran === 'petugas') return 'Petugas ' + (user.kabupaten || 'Bali');
    return 'Pelapor ' + (user.desa || 'Bali');
  }
  function ruteAwal(user) {
    return user && user.peran === 'pelapor' ? '#/laporan-saya' : '#/dasbor';
  }
  /* Laporan yang boleh dilihat user ini (mode lokal db berisi semua). */
  function laporanTerlihat(user) {
    if (!user) return [];
    if (user.peran === 'admin') return db.laporan.slice();
    if (user.peran === 'petugas') {
      return db.laporan.filter(function (l) {
        return l.kabupaten === user.kabupaten;
      });
    }
    return db.laporan.filter(function (l) {
      return l.emailPelapor === user.email;
    });
  }
  function distribusiTerlihat(user) {
    var ids = {};
    laporanTerlihat(user).forEach(function (l) { ids[l.id] = true; });
    return db.distribusi.filter(function (d) { return ids[d.laporanId]; });
  }
  function dbTerlihat(user) {
    return { users: db.users, laporan: laporanTerlihat(user),
      distribusi: distribusiTerlihat(user), riwayat: db.riwayat,
      notifikasi: db.notifikasi, stok: db.stok };
  }
  function petugasWilayah(kabupaten) {
    for (var i = 0; i < db.users.length; i++) {
      if (db.users[i].peran === 'petugas' &&
          db.users[i].kabupaten === kabupaten) return db.users[i];
    }
    return null;
  }

  /* ---------------- Tema ---------------- */

  function temaAktif() {
    return document.documentElement.getAttribute('data-tema') === 'gelap'
      ? 'gelap' : 'terang';
  }

  function aturTema(tema) {
    document.documentElement.setAttribute('data-tema', tema);
    try { localStorage.setItem(KUNCI_TEMA, tema); } catch (e) { /* abaikan */ }
  }

  /* ---------------- Pembantu ---------------- */

  function esc(teks) {
    return String(teks == null ? '' : teks)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var NAMA_BULAN_SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function fmtTanggal(iso) {
    if (!iso) return '-';
    var p = iso.split('-');
    return Number(p[2]) + ' ' + NAMA_BULAN[Number(p[1]) - 1] + ' ' + p[0];
  }
  function fmtTanggalSingkat(iso) {
    if (!iso) return '-';
    var p = iso.split('-');
    return Number(p[2]) + ' ' + NAMA_BULAN_SINGKAT[Number(p[1]) - 1] + ' ' + p[0];
  }
  function fmtTanggalPendek(iso) {
    if (!iso) return '-';
    var p = iso.split('-');
    return Number(p[2]) + ' ' + NAMA_BULAN_SINGKAT[Number(p[1]) - 1];
  }
  function fmtAngka(n) { return Number(n || 0).toLocaleString('id-ID'); }

  function hariIni() {
    var d = new Date();
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + mm + '-' + dd;
  }

  function tanggalTopbar() {
    var d = new Date();
    return NAMA_HARI[d.getDay()] + ', ' + d.getDate() + ' ' +
      NAMA_BULAN[d.getMonth()] + ' ' + d.getFullYear();
  }

  function cariLaporan(id) {
    for (var i = 0; i < db.laporan.length; i++) {
      if (db.laporan[i].id === id) return db.laporan[i];
    }
    return null;
  }

  function distribusiLaporan(laporanId) {
    return db.distribusi.filter(function (d) { return d.laporanId === laporanId; });
  }

  function penyaluranTerjadwal(laporanId) {
    var daftar = distribusiLaporan(laporanId).filter(function (d) {
      return d.status === 'Terjadwal';
    });
    return daftar.length ? daftar[daftar.length - 1] : null;
  }

  function tambahRiwayat(laporanId, judul, keterangan) {
    var idBaru = db.riwayat.reduce(function (maks, r) {
      return Math.max(maks, r.id);
    }, 0) + 1;
    db.riwayat.push({
      id: idBaru, laporanId: laporanId, tanggal: hariIni(),
      judul: judul, keterangan: keterangan
    });
  }

  function tambahNotifikasi(email, laporanId, judul, pesan) {
    if (!email) return;
    var idBaru = db.notifikasi.reduce(function (maks, n) {
      return Math.max(maks, n.id);
    }, 0) + 1;
    db.notifikasi.push({
      id: idBaru, email: email, laporanId: laporanId, tanggal: hariIni(),
      judul: judul, pesan: pesan, dibaca: false
    });
  }

  function notifikasiPengguna(user) {
    return db.notifikasi
      .filter(function (n) { return n.email === user.email; })
      .sort(function (a, b) {
        if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
        return b.id - a.id;
      });
  }

  function urutTerbaru(daftar) {
    return daftar.slice().sort(function (a, b) {
      if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
      return a.id < b.id ? 1 : -1;
    });
  }

  // Tanggal acuan lama-menunggu = laporan terbaru di data, supaya skor
  // seed tetap persis (SA-027 baru diterima 9 Des = 0 poin lama menunggu).
  function tanggalAcuanSkor() {
    var maks = null;
    db.laporan.forEach(function (l) {
      if (!maks || l.tanggal > maks) maks = l.tanggal;
    });
    return maks || hariIni();
  }

  function skor(laporan) {
    return window.SIAGA.skorPrioritas(laporan, tanggalAcuanSkor());
  }

  function badgeStatus(status) {
    return '<span class="badge badge-' + status.toLowerCase() + '">' +
      esc(status) + '</span>';
  }

  /* ---------------- Ikon SVG garis custom ---------------- */

  var IKON = {
    tetes: '<path d="M12 3.5c2.8 3.6 5 6.4 5 9.3a5 5 0 1 1-10 0c0-2.9 2.2-5.7 5-9.3z"/><path d="M9.5 13.5a2.6 2.6 0 0 0 2 3"/>',
    buku: '<path d="M5 4h13a1 1 0 0 1 1 1v15H6a1 1 0 0 1-1-1z"/><path d="M5 17a1 1 0 0 1 1-1h13"/><path d="M9 8h6"/>',
    tambah: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.5v7M8.5 12h7"/>',
    dasbor: '<path d="M4 20V9M10 20V4M16 20v-8M21 20H3"/>',
    periksa: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="m9.5 14 2 2 3.5-4"/>',
    tangki: '<path d="M3 15h13l5 4v2H6l-3-2z"/><path d="M7 15V9h9v6"/><circle cx="8" cy="19" r="1.8"/><circle cx="17" cy="19" r="1.8"/><path d="M11 9V6h3"/>',
    rekap: '<path d="M5 20V6M5 20h15"/><rect x="8" y="13" width="3" height="7"/><rect x="13" y="9" width="3" height="11"/><rect x="18" y="5" width="3" height="15"/>',
    tanya: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4A2.6 2.6 0 1 1 12 12.4V14"/><path d="M12 17.2h.01"/>',
    orang: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.4-3.4 4-5 7-5s5.6 1.6 7 5"/>',
    lonceng: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.6 3H4.4z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
    cari: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>',
    matahari: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>',
    bulan: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    mata: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    pin: '<path d="M12 21s-6.5-5.4-6.5-10.4A6.5 6.5 0 0 1 12 4a6.5 6.5 0 0 1 6.5 6.6C18.5 15.6 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.3"/>',
    cetak: '<path d="M7 8V3.5h10V8"/><rect x="4" y="8" width="16" height="8"/><path d="M7 13h10v7.5H7z"/>',
    telepon: '<path d="M5 4h4l1.5 4.5L8 10.5a12 12 0 0 0 5.5 5.5l2-2.5L20 15v4a1.8 1.8 0 0 1-2 2A16.5 16.5 0 0 1 3 6a1.8 1.8 0 0 1 2-2z"/>',
    keluar: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h11"/>',
    kamera: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>',
    hitung: '<rect x="5" y="3" width="14" height="18"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01"/>',
    panah: '<path d="M5 12h14M14 6l6 6-6 6"/>',
    kembali: '<path d="M19 12H5M10 6l-6 6 6 6"/>',
    unduh: '<path d="M12 4v11M7 11l5 5 5-5M4.5 20h15"/>',
    kalender: '<rect x="4" y="5.5" width="16" height="15"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    kebab: '<circle cx="12" cy="5" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.1" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    pengguna: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c1.1-3 3.1-4.5 5.5-4.5s4.4 1.5 5.5 4.5"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.8 15.3c1.6.7 2.8 2.1 3.5 4.2"/>',
    roda: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
    papan: '<rect x="3.5" y="4" width="5" height="16" rx="1"/><rect x="9.5" y="4" width="5" height="10" rx="1"/><rect x="15.5" y="4" width="5" height="13" rx="1"/>',
    daftar: '<path d="M8.5 6h12M8.5 12h12M8.5 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    jam: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    pesan: '<path d="M4 5.5h16v11H9l-5 4z"/>',
    centang: '<path d="m4.5 12.5 5 5 10-11"/>',
    silang: '<path d="M6 6l12 12M18 6L6 18"/>',
    naik: '<path d="M4 16.5 9.5 11l3.5 3.5L19.5 8"/><path d="M14.5 7.5h5v5"/>',
    turun: '<path d="M4 7.5 9.5 13l3.5-3.5L19.5 16"/><path d="M14.5 16.5h5v-5"/>'
  };

  function ikon(nama, kelas) {
    return '<svg class="ikon' + (kelas ? ' ' + kelas : '') +
      '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[nama] || '') + '</svg>';
  }

  function logo(terang) {
    return '<span class="logo">' +
      '<span class="logo-mark' + (terang ? ' terang' : '') + '">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M12 3.5c2.8 3.6 5 6.4 5 9.3a5 5 0 1 1-10 0c0-2.9 2.2-5.7 5-9.3z" ' +
      'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '</svg></span>' +
      '<span class="logo-teks">Siaga Air<small>Provinsi Bali</small></span></span>';
  }

  var WARNA_AVATAR = ['#0e6e6e', '#083f3f', '#7fb5b0', '#2c5a7c', '#8a5a12', '#5d4a7a'];
  function inisial(nama) {
    var kata = String(nama || '?').trim().split(/\s+/);
    return ((kata[0] || '?')[0] + (kata.length > 1 ? kata[kata.length - 1][0] : '')).toUpperCase();
  }
  function avatar(nama, kelas) {
    var hash = 0;
    String(nama || '').split('').forEach(function (c) { hash += c.charCodeAt(0); });
    return '<span class="avatar' + (kelas ? ' ' + kelas : '') +
      '" style="background:' + WARNA_AVATAR[hash % WARNA_AVATAR.length] +
      '" aria-hidden="true">' + esc(inisial(nama)) + '</span>';
  }
  function tumpukanAvatar(namaDaftar) {
    return '<span class="tumpukan-avatar">' + namaDaftar.map(function (n) {
      return avatar(n, 'kecil');
    }).join('') + '</span>';
  }

  /* ---------------- Toast & dialog ---------------- */

  var toastTimer = null;
  function toast(pesan) {
    var el = document.getElementById('toast');
    el.textContent = pesan;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3600);
  }

  function dialog(judul, pesan, teksOk, satuTombol) {
    return new Promise(function (resolve) {
      var overlay = document.getElementById('dialog-overlay');
      document.getElementById('dialog-judul').textContent = judul;
      document.getElementById('dialog-pesan').textContent = pesan;
      var btnOk = document.getElementById('dialog-ok');
      var btnBatal = document.getElementById('dialog-batal');
      btnOk.textContent = teksOk || 'Ya, lanjutkan';
      btnBatal.style.display = satuTombol ? 'none' : '';
      overlay.hidden = false;
      btnOk.focus();
      function selesai(hasil) {
        overlay.hidden = true;
        btnOk.onclick = null;
        btnBatal.onclick = null;
        overlay.onclick = null;
        resolve(hasil);
      }
      btnOk.onclick = function () { selesai(true); };
      btnBatal.onclick = function () { selesai(false); };
      overlay.onclick = function (e) { if (e.target === overlay) selesai(false); };
    });
  }

  function konfirmasi(judul, pesan, teksOk) {
    return dialog(judul, pesan, teksOk, false);
  }
  function infoDialog(judul, pesan) {
    return dialog(judul, pesan, 'Mengerti', true);
  }

  /* ---------------- Keadaan tampilan ---------------- */

  var panelNotifTerbuka = false;
  var saringLaporanSaya = { kata: '', status: 'semua', urut: 'terbaru' };
  var saringVerifikasi = 'semua';
  var kabupatenDasbor = null;
  var saringPengguna = { kata: '', peran: 'semua', kabupaten: 'semua' };
  var editPenggunaId = null;
  var editDistribusiId = null;
  var modeLaporanSaya = 'tabel'; // 'tabel' | 'board'
  var modeVerifikasi = 'tabel';
  var rekap = { dari: '2026-11-20', sampai: '2026-12-09', wilayah: 'semua', dusun: 'semua' };
  var fotoSementara = null; // dataURL foto pada form buat/edit laporan

  var MENU = {
    pelapor: [
      { rute: '#/laporan-saya', label: 'Laporan saya', kunci: 'laporan-saya', ikon: 'buku' },
      { rute: '#/buat-laporan', label: 'Buat laporan', kunci: 'buat-laporan', ikon: 'tambah' },
      { rute: '#/bantuan', label: 'Bantuan', kunci: 'bantuan', ikon: 'tanya' },
      { rute: '#/profil', label: 'Profil', kunci: 'profil', ikon: 'orang' }
    ],
    petugas: [
      { rute: '#/dasbor', label: 'Dasbor', kunci: 'dasbor', ikon: 'dasbor' },
      { rute: '#/verifikasi', label: 'Verifikasi', kunci: 'verifikasi', ikon: 'periksa' },
      { rute: '#/distribusi', label: 'Distribusi', kunci: 'distribusi', ikon: 'tangki' },
      { rute: '#/rekapitulasi', label: 'Rekap', kunci: 'rekapitulasi', ikon: 'rekap' },
      { rute: '#/bantuan', label: 'Bantuan', kunci: 'bantuan', ikon: 'tanya' },
      { rute: '#/profil', label: 'Profil', kunci: 'profil', ikon: 'orang' }
    ],
    admin: [
      { rute: '#/dasbor', label: 'Dasbor Bali', kunci: 'dasbor', ikon: 'dasbor' },
      { rute: '#/kelola-pengguna', label: 'Kelola pengguna', kunci: 'kelola-pengguna', ikon: 'pengguna' },
      { rute: '#/rekapitulasi', label: 'Rekap', kunci: 'rekapitulasi', ikon: 'rekap' },
      { rute: '#/bantuan', label: 'Bantuan', kunci: 'bantuan', ikon: 'tanya' },
      { rute: '#/profil', label: 'Profil', kunci: 'profil', ikon: 'orang' }
    ]
  };

  function kerangka(user, menuAktif, isiHtml) {
    var menunggu = laporanTerlihat(user).filter(function (l) {
      return l.status === 'Menunggu';
    }).length;
    var notif = notifikasiPengguna(user);
    var belumDibaca = notif.filter(function (n) { return !n.dibaca; }).length;

    function butirMenu(m) {
      var lencana = (m.kunci === 'verifikasi' && menunggu)
        ? '<span class="lencana-jumlah">' + menunggu + '</span>' : '';
      return '<a href="' + m.rute + '"' +
        (m.kunci === menuAktif ? ' class="aktif" aria-current="page"' : '') + '>' +
        ikon(m.ikon) + '<span>' + esc(m.label) + '</span>' + lencana + '</a>';
    }
    var menuUtama = MENU[user.peran].filter(function (m) {
      return m.kunci !== 'bantuan' && m.kunci !== 'profil';
    });
    var menuUmum = MENU[user.peran].filter(function (m) {
      return m.kunci === 'bantuan' || m.kunci === 'profil';
    });

    var tim = [];
    if (user.peran === 'pelapor') {
      var petugasSaya = petugasWilayah(user.kabupaten);
      tim.push({ nama: petugasSaya ? petugasSaya.nama
          : 'Petugas BPBD ' + String(user.kabupaten || '').replace('Kab. ', ''),
        peran: 'Petugas wilayahmu', online: true });
      tim.push({ nama: 'Admin Siaga Air', peran: 'Pengelola akun', online: true });
    } else if (user.peran === 'petugas') {
      tim.push({ nama: user.nama, peran: 'Wilayah ' + user.kabupaten, online: true });
      tim.push({ nama: 'Admin Siaga Air', peran: 'Pengelola akun', online: true });
    } else {
      tim = db.users.filter(function (u) { return u.peran === 'petugas'; })
        .slice(0, 3).map(function (u) {
          return { nama: u.nama, peran: u.kabupaten, online: u.aktif !== false };
        });
      if (!tim.length) {
        tim = [{ nama: 'Petugas BPBD Bali', peran: '9 wilayah', online: true }];
      }
    }
    var timHtml = tim.map(function (t) {
      return '<div class="butir-tim">' + avatar(t.nama) +
        '<span class="utama"><span class="nama-tim">' + esc(t.nama) + '</span>' +
        '<span class="peran-tim">' + esc(t.peran) + '</span></span>' +
        '<span class="titik-hadir' + (t.online ? ' online' : '') +
        '" title="' + (t.online ? 'Sedang bertugas' : 'Tidak bertugas') + '"></span></div>';
    }).join('');

    var panelNotif = '';
    if (panelNotifTerbuka) {
      var daftarNotif = notif.length
        ? notif.map(function (n) {
            return '<a class="item-notif' + (n.dibaca ? '' : ' belum') +
              '" href="#/detail/' + esc(n.laporanId) + '" data-aksi="buka-notif" data-id="' + n.id + '">' +
              '<span class="kotak-ikon">' + ikon('lonceng') + '</span>' +
              '<span class="utama"><span class="judul-notif">' + esc(n.judul) +
              '<time>' + fmtTanggalPendek(n.tanggal) + '</time></span>' +
              '<span class="pesan-notif">' + esc(n.pesan) + '</span></span></a>';
          }).join('')
        : '<div class="kosong"><span class="judul-kosong">Belum ada notifikasi</span>' +
          'Perubahan status laporan akan muncul di sini.</div>';
      panelNotif = '<div class="panel-notif" role="region" aria-label="Notifikasi">' +
        '<div class="kepala-notif"><b>Notifikasi</b>' +
        (belumDibaca
          ? '<button type="button" data-aksi="tandai-semua-dibaca">Tandai semua dibaca</button>'
          : '') +
        '</div><div class="daftar-notif">' + daftarNotif + '</div></div>';
    }

    var gelap = temaAktif() === 'gelap';

    return '<div class="kerangka">' +
      '<aside class="sidebar">' +
        '<div class="baris-atas">' + logo() +
          '<button type="button" class="btn-keluar hanya-mobile" data-aksi="keluar">' +
            ikon('keluar') + 'Keluar</button>' +
        '</div>' +
        '<div class="label-grup">Menu</div>' +
        '<nav class="menu" aria-label="Menu utama">' +
          menuUtama.map(butirMenu).join('') + '</nav>' +
        '<div class="label-grup">Umum</div>' +
        '<nav class="menu" aria-label="Menu umum">' +
          menuUmum.map(butirMenu).join('') + '</nav>' +
        "<div class=\"label-grup\">" + (user.peran === 'admin' ? 'Petugas wilayah' : 'Tim Siaga Air') + '</div>' +
        '<div class="daftar-tim">' + timHtml + '</div>' +
        '<div class="kaki">' + indikatorModeHtml() +
          '<a class="butir-kaki" href="#/profil">' + ikon('roda') +
            '<span>Pengaturan</span></a>' +
          (modeApi ? '' :
            '<button type="button" class="butir-kaki" data-aksi="reset-data">' +
            ikon('daftar') + '<span>Reset data lokal</span></button>') +
          '<button type="button" class="butir-kaki" data-aksi="keluar">' +
            ikon('keluar') + '<span>Keluar</span></button>' +
        '</div>' +
      '</aside>' +
      '<div class="kolom-utama">' +
        '<header class="topbar">' +
          '<div class="pencarian">' +
            '<span class="ikon-cari">' + ikon('cari') + '</span>' +
            '<input id="cari-global" type="search" autocomplete="off" ' +
              'placeholder="Cari ID laporan, nama, dusun..." ' +
              'aria-label="Pencarian global laporan">' +
            '<kbd>/</kbd>' +
            '<div id="hasil-cari"></div>' +
          '</div>' +
          '<div class="topbar-kanan">' +
            '<span class="indikator-topbar' + (modeApi ? ' api' : '') + '">' +
              '<span class="titik-mode" aria-hidden="true"></span>' +
              (modeApi ? 'MySQL' : 'Demo lokal') + '</span>' +
            '<span class="tanggal-topbar">' + esc(tanggalTopbar()) + '</span>' +
            '<button type="button" class="tombol-ikon" data-aksi="ganti-tema" ' +
              'aria-label="Ganti mode ' + (gelap ? 'terang' : 'gelap') + '" ' +
              'title="Mode ' + (gelap ? 'terang' : 'gelap') + '">' +
              ikon(gelap ? 'matahari' : 'bulan') + '</button>' +
            '<button type="button" class="tombol-ikon" data-aksi="panel-notif" ' +
              'aria-label="Notifikasi' + (belumDibaca ? ', ' + belumDibaca + ' belum dibaca' : '') + '">' +
              ikon('lonceng') +
              (belumDibaca ? '<span class="titik-notif">' + belumDibaca + '</span>' : '') +
            '</button>' +
            '<a class="blok-user" href="#/profil">' + avatar(user.nama) +
              '<span class="utama"><span class="nama-user">' + esc(user.nama) + '</span>' +
              '<span class="peran-user">' +
                esc(labelPeran(user)) +
              '</span></span>' + ikon('chevron') + '</a>' +
          '</div>' +
          panelNotif +
        '</header>' +
        '<main class="konten">' +
          '<div class="kepala-cetak"><div class="nama-posko">Siaga Air</div>' +
          '<div class="ket-cetak">Bantuan air bersih &middot; Provinsi Bali' +
          ' &middot; dicetak ' + esc(tanggalTopbar()) + '</div></div>' +
          isiHtml +
        '</main>' +
      '</div>' +
    '</div>';
  }

  function kepalaHalaman(overline, judul, sub, aksiHtml) {
    return '<div class="judul-baris"><div>' +
      '<div class="overline">' + esc(overline) + '</div>' +
      '<h1>' + esc(judul) + '</h1>' +
      (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') +
      '</div>' + (aksiHtml || '') + '</div>';
  }

  /* Pencarian global mengikuti batas peran + wilayah. */
  function cariGlobal(user, kata) {
    var k = kata.trim().toLowerCase();
    if (k.length < 2) return [];
    return laporanTerlihat(user).filter(function (l) {
      var teks = (l.id + ' ' + l.pelapor + ' ' + l.kabupaten + ' ' + l.desa +
        ' ' + l.wilayah + ' ' + l.dusun +
        ' ' + l.status).toLowerCase();
      return teks.indexOf(k) !== -1;
    }).sort(function (a, b) {
      var aId = a.id.toLowerCase().indexOf(k) === 0 ? 0 : 1;
      var bId = b.id.toLowerCase().indexOf(k) === 0 ? 0 : 1;
      if (aId !== bId) return aId - bId;
      return a.tanggal < b.tanggal ? 1 : -1;
    }).slice(0, 8);
  }

  function tampilHasilCari(user, kata) {
    var wadah = document.getElementById('hasil-cari');
    if (!wadah) return;
    if (!kata || kata.trim().length < 2) { wadah.innerHTML = ''; return; }
    var hasil = cariGlobal(user, kata);
    if (!hasil.length) {
      wadah.innerHTML = '<div class="hasil-cari"><div class="kosong-cari">' +
        'Tidak ditemukan. Coba ID seperti SA-026 atau nama dusun.</div></div>';
      return;
    }
    wadah.innerHTML = '<div class="hasil-cari">' +
      '<div class="judul-hasil">' + hasil.length + ' laporan ditemukan</div>' +
      hasil.map(function (l) {
        return '<a href="#/detail/' + esc(l.id) + '">' +
          '<span class="id-hasil">' + esc(l.id) + '</span>' +
          '<span class="ket-hasil">' + esc(l.pelapor) + ' &middot; ' + esc(l.dusun) +
          ', ' + esc(l.wilayah) + ' &middot; ' + fmtAngka(l.kebutuhanLiter) + ' L</span>' +
          badgeStatus(l.status) + '</a>';
      }).join('') + '</div>';
  }


  /* ---------------- Komponen dashboard ---------------- */

  function kartuKpi(label, nilai, deltaHtml) {
    return '<section class="kartu kpi"><div class="kpi-atas">' +
      '<span class="kpi-label">' + esc(label) + '</span>' +
      '<span class="kebab" aria-hidden="true">' + ikon('kebab') + '</span></div>' +
      '<div class="kpi-nilai">' + nilai + '</div>' +
      (deltaHtml ? '<div class="kpi-delta">' + deltaHtml + '</div>' : '') +
      '</section>';
  }

  function deltaHtml(persen, keterangan, baikNaik) {
    if (persen === null || !isFinite(persen)) {
      return '<span class="delta datar">' + esc(keterangan) + '</span>';
    }
    var naik = persen >= 0;
    var baik = baikNaik ? naik : !naik;
    return '<span class="delta ' + (baik ? 'baik' : 'buruk') + '">' +
      ikon(naik ? 'naik' : 'turun') + (naik ? '+' : '') +
      persen.toFixed(1).replace('.', ',') + '%</span> ' +
      '<span class="delta-ket">' + esc(keterangan) + '</span>';
  }

  // Gauge setengah lingkaran dari tick radial.
  function grafikGauge(persen, labelBawah) {
    var total = 41;
    var aktif = Math.round(Math.max(0, Math.min(100, persen)) / 100 * total);
    var cx = 110, cy = 104, r1 = 78, r2 = 94;
    var ticks = '';
    for (var i = 0; i < total; i++) {
      var sudut = Math.PI - (i / (total - 1)) * Math.PI;
      var x1 = cx + r1 * Math.cos(sudut), y1 = cy - r1 * Math.sin(sudut);
      var x2 = cx + r2 * Math.cos(sudut), y2 = cy - r2 * Math.sin(sudut);
      ticks += '<line class="tick-gauge' + (i < aktif ? ' aktif' : '') +
        '" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) +
        '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
    }
    return '<div class="gauge-bungkus"><svg class="grafik gauge" viewBox="0 0 220 122" ' +
      'role="img" aria-label="' + esc(labelBawah) + ': ' + Math.round(persen) + ' persen">' +
      ticks +
      '<text class="gauge-nilai" x="110" y="92" text-anchor="middle">' +
        Math.round(persen) + '%</text>' +
      '<text class="gauge-label" x="110" y="112" text-anchor="middle">' +
        esc(labelBawah) + '</text></svg></div>';
  }

  // Bar berpasangan: hitam solid (masuk) + teal berarsir (selesai).
  function grafikBatangBerpasangan(dbSumber) {
    dbSumber = dbSumber || db;
    var acuan = tanggalAcuanSkor();
    var masuk = window.SIAGA.trenLaporan(dbSumber, acuan, 7);
    var data = masuk.map(function (d) {
      return {
        tanggal: d.tanggal, masuk: d.jumlah,
        selesai: dbSumber.distribusi.filter(function (x) {
          return x.tanggal === d.tanggal && (!x.status || x.status === 'Selesai');
        }).length
      };
    });
    var maks = Math.max.apply(null, data.map(function (d) {
      return Math.max(d.masuk, d.selesai);
    }).concat([1]));
    var lebar = 560, tinggi = 230, atas = 26, bawah = 36;
    var areaH = tinggi - atas - bawah;
    var slot = (lebar - 24) / data.length;
    var lebarBar = Math.min(20, slot / 3.4);
    var batang = data.map(function (d, i) {
      var tengah = 12 + slot * i + slot / 2;
      function bar(nilai, dx, kelas) {
        var h = Math.max(3, (nilai / maks) * areaH);
        var y = atas + areaH - h;
        return '<rect class="' + kelas + '" x="' + (tengah + dx).toFixed(1) +
          '" y="' + y.toFixed(1) + '" width="' + lebarBar.toFixed(1) +
          '" height="' + h.toFixed(1) + '" rx="4"><title>' +
          fmtTanggalSingkat(d.tanggal) + '</title></rect>' +
          '<text class="nilai-grafik" x="' + (tengah + dx + lebarBar / 2).toFixed(1) +
          '" y="' + (y - 7).toFixed(1) + '" text-anchor="middle">' + nilai + '</text>';
      }
      return bar(d.masuk, -lebarBar - 2, 'bar-hitam') +
        bar(d.selesai, 2, 'bar-hatch') +
        '<text x="' + tengah.toFixed(1) + '" y="' + (tinggi - 12) +
        '" text-anchor="middle">' + fmtTanggalPendek(d.tanggal) + '</text>';
    }).join('');
    return '<svg class="grafik" viewBox="0 0 ' + lebar + ' ' + tinggi + '" role="img" ' +
      'aria-label="Grafik batang laporan masuk berbanding penyaluran selesai 7 hari">' +
      '<defs><pattern id="arsir-teal" width="6" height="6" ' +
      'patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect width="6" height="6" class="hatch-dasar"/>' +
      '<line x1="0" y1="0" x2="0" y2="6" class="hatch-garis"/></pattern></defs>' +
      batang + '</svg>' +
      '<div class="legenda"><span class="butir"><span class="kotak hitam"></span>' +
      'Laporan masuk</span><span class="butir"><span class="kotak arsir"></span>' +
      'Penyaluran selesai</span></div>';
  }

  // Line tipis aksen + fade di bawahnya: volume air disalurkan per hari.
  function grafikGarisAir(dbSumber) {
    dbSumber = dbSumber || db;
    var acuan = tanggalAcuanSkor();
    var hari = window.SIAGA.trenLaporan(dbSumber, acuan, 7).map(function (d) {
      return {
        tanggal: d.tanggal,
        volume: dbSumber.distribusi.filter(function (x) {
          return x.tanggal === d.tanggal && (!x.status || x.status === 'Selesai');
        }).reduce(function (t, x) { return t + (Number(x.volumeLiter) || 0); }, 0)
      };
    });
    var maks = Math.max.apply(null, hari.map(function (d) { return d.volume; }).concat([1]));
    var lebar = 560, tinggi = 210, kiri = 16, kanan = 16, atas = 34, bawah = 34;
    var areaW = lebar - kiri - kanan, areaH = tinggi - atas - bawah;
    var titik = hari.map(function (d, i) {
      return {
        x: kiri + (areaW / (hari.length - 1)) * i,
        y: atas + areaH - (d.volume / maks) * areaH, d: d
      };
    });
    var garis = titik.map(function (t, i) {
      return (i === 0 ? 'M' : 'L') + t.x.toFixed(1) + ' ' + t.y.toFixed(1);
    }).join(' ');
    var area = garis + ' L' + titik[titik.length - 1].x.toFixed(1) + ' ' +
      (atas + areaH) + ' L' + titik[0].x.toFixed(1) + ' ' + (atas + areaH) + ' Z';
    var puncak = titik.reduce(function (a, b) { return b.d.volume > a.d.volume ? b : a; });
    var label = titik.map(function (t) {
      return '<text x="' + t.x.toFixed(1) + '" y="' + (tinggi - 12) +
        '" text-anchor="middle">' + fmtTanggalPendek(t.d.tanggal) + '</text>';
    }).join('');
    var tooltip = puncak.d.volume > 0
      ? '<g class="tooltip-grafik"><rect x="' + Math.min(lebar - 118, Math.max(4, puncak.x - 52)).toFixed(1) +
        '" y="' + Math.max(2, puncak.y - 34).toFixed(1) + '" width="104" height="24" rx="6"/>' +
        '<text x="' + Math.min(lebar - 66, Math.max(56, puncak.x)).toFixed(1) +
        '" y="' + Math.max(18, puncak.y - 18).toFixed(1) + '" text-anchor="middle">' +
        fmtAngka(puncak.d.volume) + ' L &middot; ' + fmtTanggalPendek(puncak.d.tanggal) +
        '</text></g>'
      : '';
    return '<svg class="grafik" viewBox="0 0 ' + lebar + ' ' + tinggi + '" role="img" ' +
      'aria-label="Grafik garis volume air disalurkan 7 hari terakhir">' +
      '<defs><linearGradient id="fade-teal" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" class="fade-atas"/><stop offset="100%" class="fade-bawah"/>' +
      '</linearGradient></defs>' +
      '<path class="area-tren" d="' + area + '"/>' +
      '<path class="garis-tren" d="' + garis + '"/>' +
      titik.map(function (t) {
        return '<circle class="titik-tren" cx="' + t.x.toFixed(1) + '" cy="' +
          t.y.toFixed(1) + '" r="3.5"><title>' + fmtTanggalSingkat(t.d.tanggal) +
          ': ' + fmtAngka(t.d.volume) + ' liter</title></circle>';
      }).join('') + tooltip + label + '</svg>';
  }

  function toggleMode(mode, aksi) {
    return '<div class="segmen segmen-mode" role="group" aria-label="Mode tampilan">' +
      '<button type="button" data-aksi="' + aksi + '" data-nilai="tabel"' +
        (mode === 'tabel' ? ' class="aktif"' : '') + '>' + ikon('daftar') + 'Tabel</button>' +
      '<button type="button" data-aksi="' + aksi + '" data-nilai="board"' +
        (mode === 'board' ? ' class="aktif"' : '') + '>' + ikon('papan') + 'Board</button>' +
      '</div>';
  }

  // Board kanban laporan per status.
  function boardLaporan(daftar, user) {
    var kolomStatus = ['Menunggu', 'Disetujui', 'Ditangani', 'Selesai'];
    ['Ditolak', 'Dibatalkan'].forEach(function (st) {
      if (daftar.some(function (l) { return l.status === st; })) kolomStatus.push(st);
    });
    var tautanTambah = {
      Menunggu: '#/verifikasi', Disetujui: '#/distribusi',
      Ditangani: '#/distribusi', Selesai: '#/rekapitulasi',
      Ditolak: '#/verifikasi', Dibatalkan: '#/laporan-saya'
    };
    var kolom = kolomStatus.map(function (st) {
      var isiKolom = daftar.filter(function (l) { return l.status === st; });
      var kartu = isiKolom.map(function (l) {
        var href = (user && user.peran === 'petugas' && l.status === 'Menunggu')
          ? '#/verifikasi/' + l.id : '#/detail/' + l.id;
        return '<a class="kartu-board" href="' + href + '">' +
          '<span class="board-atas"><span class="board-id">' + esc(l.id) + '</span>' +
          badgeStatus(l.status) + '</span>' +
          '<span class="board-judul">' + esc(l.dusun) + ', ' + esc(l.desa || l.wilayah) + '</span>' +
          '<span class="board-deskripsi">' + esc(l.deskripsi) + '</span>' +
          '<span class="board-chip">' + ikon('kalender') + fmtTanggalSingkat(l.tanggal) +
          '</span>' +
          '<span class="board-kaki"><span class="board-meta">' + ikon('pengguna') +
            l.keluarga + ' keluarga</span>' +
          '<span class="board-meta">' + ikon('tetes') +
            fmtAngka(l.kebutuhanLiter) + ' L</span>' +
          tumpukanAvatar([l.pelapor, (petugasWilayah(l.kabupaten) || {}).nama || 'Petugas BPBD']) + '</span></a>';
      }).join('');
      return '<section class="kolom-board"><header class="kepala-kolom">' +
        '<span class="nama-kolom">' + esc(st) + '</span>' +
        '<span class="hitung-kolom">' + isiKolom.length + '</span>' +
        '<a class="tambah-kolom" href="' + (tautanTambah[st] || '#') +
        '" aria-label="Buka halaman terkait status ' + esc(st) + '">' +
        ikon('plus') + '</a></header>' +
        '<div class="isi-kolom">' +
        (kartu || '<div class="board-kosong">Tidak ada laporan</div>') +
        '</div></section>';
    }).join('');
    return '<div class="board" role="region" aria-label="Board laporan per status">' +
      kolom + '</div>';
  }

  /* ---------------- Masuk / Daftar ---------------- */

  function heroAuth() {
    var s = (modeApi && statistikServer)
      ? statistikServer : window.SIAGA.hitungStatistik(db);
    var persenSelesai = s.total ? (s.selesai / s.total) * 100 : 0;
    var tren = (modeApi && trenServer && trenServer.length)
      ? trenServer
      : window.SIAGA.trenLaporan(db, tanggalAcuanSkor(), 7);
    var maksTren = Math.max.apply(null, tren.map(function (d) { return d.jumlah; }).concat([1]));
    var batangMini = tren.map(function (d) {
      var h = Math.max(8, Math.round(d.jumlah / maksTren * 100));
      return '<span class="batang-mini" style="height:' + h + '%" title="' +
        fmtTanggalSingkat(d.tanggal) + ': ' + d.jumlah + ' laporan"></span>';
    }).join('');

    return '<section class="auth-hero">' +
      '<div class="hero-atas">' + logo(true) +
        "<span class=\"chip-hero\">9 kabupaten/kota &middot; Provinsi Bali</span></div>" +
      '<div class="hero-tengah">' +
        '<h1>Bantuan air bersih, tercatat rapi dari laporan sampai tangki tiba.</h1>' +
        '<p>Pelapor desa melaporkan kebutuhan wilayahnya, petugas BPBD ' +
        'kabupaten/kota memverifikasi dengan skor prioritas, lalu setiap ' +
        'liter penyaluran tercatat dan bisa dilacak.</p>' +
      '</div>' +
      '<div class="hero-kartu">' +
        '<div class="hero-kartu-atas"><span>Air sudah disalurkan</span>' +
          '<span class="chip-hero terang">' + fmtAngka(s.penyaluranSelesai) +
          ' penyaluran</span></div>' +
        '<div class="hero-angka">' + fmtAngka(s.airTercatat) + ' <small>liter</small></div>' +
        '<div class="hero-sub">' + fmtAngka(s.keluargaPenerima) +
          ' keluarga menerima &middot; ' + fmtAngka(s.menunggu) +
          ' laporan menunggu diperiksa</div>' +
        '<div class="hero-grafik"><div class="batang-mini-bungkus">' + batangMini + '</div>' +
          '<div class="hero-gauge">' + grafikGauge(persenSelesai, 'laporan selesai') +
          '</div></div>' +
      '</div>' +
      '<div class="hero-kaki"><span>' + fmtAngka(s.total) + ' laporan tercatat</span>' +
        "<span>Layanan 07.00&ndash;17.00 WITA</span></div>" +
      indikatorModeHtml() +
    '</section>';
  }

  function fieldKataSandi(id, label, placeholder, autocomplete) {
    return '<div class="field"><label for="' + id + '">' + label + '</label>' +
      '<div class="field-sandi">' +
        '<input id="' + id + '" name="' + id + '" type="password" autocomplete="' +
          autocomplete + '" placeholder="' + placeholder + '" required>' +
        '<button type="button" class="btn-mata" data-aksi="lihat-sandi" data-target="' + id +
          '" aria-label="Tampilkan kata sandi" title="Tampilkan kata sandi">' +
          ikon('mata') + '</button>' +
      '</div></div>';
  }

  function tampilanMasuk() {
    app.innerHTML = '<div class="auth">' + heroAuth() +
      '<section class="auth-panel"><div class="auth-form">' +
        '<div class="formulir-cap"><h2>Selamat datang kembali</h2></div>' +
        "<p class=\"sub\">Masuk dengan akun pelapor desa, petugas wilayah, atau admin yang dibuatkan untukmu.</p>" +
        '<div class="galat" id="galat"></div>' +
        '<form id="form-masuk" novalidate>' +
          '<div class="field"><label for="email">Email</label>' +
            '<input id="email" name="email" type="email" autocomplete="email" placeholder="nama@contoh.com" required></div>' +
          fieldKataSandi('password', 'Kata sandi', 'Masukkan kata sandi', 'current-password') +
          '<div class="tautan-baris">' +
            '<span>Akun dibuat oleh admin</span>' +
            '<a href="#" data-aksi="lupa-sandi">Lupa kata sandi?</a>' +
          '</div>' +
          '<button type="submit" class="btn btn-primer btn-utama">Masuk ' +
            ikon('panah') + '</button>' +
        '</form>' +
        '<p class="alih">Belum punya akun? <a href="#/daftar">Lihat cara mendapatkan akun</a></p>' +
      '</div></section></div>';
  }

  function tampilanDaftar() {
    app.innerHTML = '<div class="auth">' + heroAuth() +
      '<section class="auth-panel"><div class="auth-form">' +
        '<div class="formulir-cap"><h2>Akun dibuat oleh admin</h2></div>' +
        '<p class="sub">Pendaftaran publik ditutup supaya setiap laporan ' +
        'jelas desa dan kabupaten/kotanya. Akun pelapor desa, petugas ' +
        'wilayah, dan admin dibuatkan oleh admin Siaga Air.</p>' +
        '<div class="catatan"><b>Butuh akun pelapor?</b><br>' +
        'Hubungi admin Siaga Air atau petugas BPBD kabupaten/kotamu, ' +
        'sebutkan nama desa/kelurahan dan nomor telepon aktif. ' +
        'Setelah akun dibuat, kamu menerima email dan kata sandi awal ' +
        'untuk masuk, lalu wajib mengganti kata sandi di menu Profil.</div>' +
        '<a class="btn btn-primer btn-utama" href="#/masuk">Kembali ke halaman masuk ' +
          ikon('panah') + '</a>' +
      '</div></section></div>';
  }

  /* ---------------- Komponen daftar laporan ---------------- */

  function kosongHtml(judul, pesan, aksiHtml) {
    return '<div class="kosong"><span class="kotak-ikon besar">' + ikon('tetes') + '</span>' +
      '<span class="judul-kosong">' + esc(judul) + '</span>' + esc(pesan) +
      (aksiHtml ? '<div class="jarak-atas">' + aksiHtml + '</div>' : '') + '</div>';
  }

  function tabelLaporan(daftar, tampilWilayah, user) {
    if (!daftar.length) {
      return kosongHtml('Belum ada laporan',
        'Tidak ada laporan yang cocok. Coba longgarkan saringannya, atau buat laporan baru.');
    }
    var baris = daftar.map(function (l) {
      var aksi = '<a href="#/detail/' + esc(l.id) + '">Rincian</a>';
      if (user && user.peran === 'pelapor' && l.emailPelapor === user.email &&
          l.status === 'Menunggu') {
        aksi += '<a href="#/edit-laporan/' + esc(l.id) + '">Ubah</a>' +
          '<button type="button" class="bahaya" data-aksi="batalkan-laporan" data-id="' +
          esc(l.id) + '">Batalkan</button>';
      }
      return '<tr>' +
        '<td class="id-laporan">' + esc(l.id) + '</td>' +
        (tampilWilayah ? '<td>' + esc(l.dusun) + '<br><small>' + esc(l.desa || l.wilayah) + ' &middot; ' + esc(l.kabupaten || '') + '</small></td>' : '') +
        '<td>' + fmtTanggalSingkat(l.tanggal) + '</td>' +
        '<td><b>' + fmtAngka(l.kebutuhanLiter) + ' L</b><br><small>' +
          l.keluarga + ' keluarga</small></td>' +
        '<td>' + badgeStatus(l.status) + '</td>' +
        '<td><span class="aksi-tabel">' + aksi + '</span></td>' +
      '</tr>';
    }).join('');

    var list = daftar.map(function (l) {
      return '<a class="list-item" href="#/detail/' + esc(l.id) + '">' +
        '<span class="utama">' +
          '<span class="baris1"><span class="mono">' + esc(l.id) + '</span> &middot; ' +
            fmtAngka(l.kebutuhanLiter) + ' L</span><br>' +
          '<span class="baris2">' + esc(l.dusun) + ' &middot; ' +
            fmtTanggalSingkat(l.tanggal) + ' &middot; ' + l.keluarga + ' keluarga</span>' +
        '</span>' + badgeStatus(l.status) +
        '<span class="chevron">' + ikon('panah') + '</span></a>';
    }).join('');

    return '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
      '<th>ID laporan</th>' + (tampilWilayah ? '<th>Dusun / wilayah</th>' : '') +
      '<th>Tanggal</th><th>Kebutuhan</th><th>Status</th><th>Aksi</th>' +
      '</tr></thead><tbody>' + baris + '</tbody></table></div>' +
      '<div class="list-mobile">' + list + '</div>';
  }

  function opsiSelect(daftar, terpilih) {
    return daftar.map(function (o) {
      return '<option value="' + esc(o) + '"' + (o === terpilih ? ' selected' : '') +
        '>' + esc(o) + '</option>';
    }).join('');
  }

  /* ---------------- Laporan saya (cari, saring, urut) ---------------- */

  function saringDanUrutLaporan(daftar) {
    var hasil = daftar.filter(function (l) {
      if (saringLaporanSaya.status !== 'semua' &&
          l.status !== saringLaporanSaya.status) return false;
      if (saringLaporanSaya.kata) {
        var teks = (l.id + ' ' + l.dusun + ' ' + l.desa + ' ' + l.kabupaten + ' ' + l.deskripsi)
          .toLowerCase();
        if (teks.indexOf(saringLaporanSaya.kata.toLowerCase()) === -1) return false;
      }
      return true;
    });
    if (saringLaporanSaya.urut === 'terlama') {
      hasil.sort(function (a, b) {
        return a.tanggal !== b.tanggal
          ? (a.tanggal < b.tanggal ? -1 : 1)
          : (a.id < b.id ? -1 : 1);
      });
    } else if (saringLaporanSaya.urut === 'kebutuhan') {
      hasil.sort(function (a, b) { return b.kebutuhanLiter - a.kebutuhanLiter; });
    } else {
      hasil = urutTerbaru(hasil);
    }
    return hasil;
  }

  function tampilanLaporanSaya(user) {
    var milikSaya = db.laporan.filter(function (l) {
      return l.emailPelapor === user.email;
    });
    var tampil = saringDanUrutLaporan(milikSaya);
    var idMilik = {};
    milikSaya.forEach(function (l) { idMilik[l.id] = l; });
    var airDiterima = db.distribusi.filter(function (d) {
      return idMilik[d.laporanId] && (!d.status || d.status === 'Selesai');
    }).reduce(function (t, d) { return t + (Number(d.volumeLiter) || 0); }, 0);
    var jumlahSelesai = milikSaya.filter(function (l) {
      return l.status === 'Selesai';
    }).length;
    var jumlahBerjalan = milikSaya.filter(function (l) {
      return ['Menunggu', 'Disetujui', 'Ditangani'].indexOf(l.status) !== -1;
    }).length;

    var dalamPenanganan = milikSaya.filter(function (l) {
      return l.status === 'Ditangani';
    })[0];
    var sorotan = '';
    if (dalamPenanganan) {
      var terjadwal = penyaluranTerjadwal(dalamPenanganan.id);
      sorotan = '<a class="hero-card" href="#/detail/' + esc(dalamPenanganan.id) + '">' +
        '<span class="hero-card-label">Bantuan dalam penanganan</span>' +
        '<span class="hero-card-angka">' +
          (terjadwal ? fmtAngka(terjadwal.volumeLiter) + ' <small>liter</small>'
            : esc(dalamPenanganan.id)) + '</span>' +
        '<span class="hero-card-sub">Tangki untuk ' + esc(dalamPenanganan.dusun) +
          (terjadwal
            ? ' dijadwalkan ' + fmtTanggal(terjadwal.tanggal) +
              '. Siapkan jeriken di titik kumpul.'
            : ' sedang disiapkan petugas.') + '</span>' +
        '<span class="hero-card-kaki"><span>' + esc(dalamPenanganan.id) +
          '</span><span>Lihat rincian ' + ikon('panah') + '</span></span></a>';
    }

    var statusAda = ['semua'].concat(window.SIAGA.STATUS);
    var segmenStatus = '<div class="segmen" role="group" aria-label="Saring status laporan">' +
      statusAda.map(function (st) {
        var jumlah = st === 'semua' ? milikSaya.length
          : milikSaya.filter(function (l) { return l.status === st; }).length;
        return '<button type="button" data-aksi="saring-status-segmen" data-nilai="' + st + '"' +
          (saringLaporanSaya.status === st ? ' class="aktif"' : '') + '>' +
          (st === 'semua' ? 'Semua' : st) +
          ' <span class="hitung-segmen">' + jumlah + '</span></button>';
      }).join('') + '</div>';

    var isiDaftar = modeLaporanSaya === 'board'
      ? boardLaporan(tampil, user)
      : tabelLaporan(tampil, true, user);

    var isi = kepalaHalaman('Ruang pelapor', 'Laporan saya',
        ('Laporan ' + (user.desa || 'desamu') + ', ' + (user.kabupaten || 'Bali') + ', beserta kabar penanganannya.'),
        '<a class="btn btn-primer" href="#/buat-laporan">' + ikon('plus') +
          'Buat laporan</a>') +
      '<div class="baris-kpi' + (sorotan ? ' dengan-hero' : '') + '">' + sorotan +
        kartuKpi('Total laporan', fmtAngka(milikSaya.length),
          deltaHtml(null, 'dari akun ini')) +
        kartuKpi('Sedang berjalan', fmtAngka(jumlahBerjalan),
          deltaHtml(null, 'menunggu sampai ditangani')) +
        kartuKpi('Selesai', fmtAngka(jumlahSelesai),
          deltaHtml(null, fmtAngka(airDiterima) + ' L sudah diterima')) +
      '</div>' +
      '<section class="kartu jarak-atas">' +
        '<div class="kepala-kartu"><div><h2 class="kartu-judul">Riwayat laporan</h2>' +
        '<p class="kartu-sub">' + milikSaya.length + ' laporan terkirim dari akun ini' +
          (tampil.length !== milikSaya.length
            ? ', ' + tampil.length + ' yang cocok dengan saringan' : '') + '.</p></div>' +
        toggleMode(modeLaporanSaya, 'mode-laporan-saya') + '</div>' +
        '<div class="toolbar tanpa-cetak">' + segmenStatus +
          '<div class="field tumbuh"><label class="sr-saja" for="cari-laporan-saya">Cari laporan</label>' +
            '<input id="cari-laporan-saya" type="search" placeholder="Cari ID, dusun, isi laporan..." ' +
              'value="' + esc(saringLaporanSaya.kata) + '"></div>' +
          '<div class="field"><label class="sr-saja" for="urut-laporan">Urutkan</label>' +
            '<select id="urut-laporan">' +
              '<option value="terbaru"' + (saringLaporanSaya.urut === 'terbaru' ? ' selected' : '') + '>Terbaru dulu</option>' +
              '<option value="terlama"' + (saringLaporanSaya.urut === 'terlama' ? ' selected' : '') + '>Terlama dulu</option>' +
              '<option value="kebutuhan"' + (saringLaporanSaya.urut === 'kebutuhan' ? ' selected' : '') + '>Kebutuhan terbesar</option>' +
            '</select></div>' +
        '</div>' +
        isiDaftar +
      '</section>';

    app.innerHTML = kerangka(user, 'laporan-saya', isi);
  }

  /* ---------------- Buat / ubah laporan ---------------- */

  function formLaporan(user, laporanEdit) {
    var edit = !!laporanEdit;
    var nilai = laporanEdit || {
      pelapor: user.nama, dusun: '', kabupaten: user.kabupaten,
      desa: user.desa, wilayah: user.desa, anggotaKeluarga: 4, keluarga: 1,
      kondisi: '', kebutuhanLiter: '', deskripsi: '', foto: null
    };
    fotoSementara = nilai.foto || null;

    var opsiKondisi = '<option value=""' + (!nilai.kondisi ? ' selected' : '') +
      '>Pilih kondisi</option>' + opsiSelect(window.SIAGA.KONDISI_SUMBER_AIR, nilai.kondisi);
    var literAwal = 20;
    var estimasiAwal = window.SIAGA.estimasiKebutuhan(
      nilai.anggotaKeluarga, nilai.keluarga, literAwal);

    var isi = kepalaHalaman('Ruang pelapor',
        edit ? 'Ubah laporan ' + laporanEdit.id : 'Buat laporan',
        edit
          ? 'Laporan ini masih menunggu pemeriksaan, jadi datanya masih boleh diperbaiki.'
          : 'Isi sejujur-jujurnya. Petugas memakai data ini untuk menilai urutan tangki.') +
      '<div class="duo"><section class="kartu">' +
        '<h2 class="kartu-judul">Data kebutuhan air</h2>' +
        '<p class="kartu-sub">Kolom bertanda wajib harus diisi.</p>' +
        '<div class="galat" id="galat"></div>' +
        '<form id="form-laporan" data-edit-id="' + (edit ? esc(laporanEdit.id) : '') +
          '" novalidate><div class="form-grid">' +
          '<div class="field"><label for="nama-pelapor">Nama pelapor *</label>' +
            '<input id="nama-pelapor" type="text" autocomplete="name" ' +
              'placeholder="Masukkan nama lengkap" value="' + esc(nilai.pelapor) + '" required></div>' +
          '<div class="field"><label for="kabupaten-laporan">Kabupaten/kota</label>' +
            '<input id="kabupaten-laporan" type="text" value="' +
              esc(user.kabupaten || '') + '" readonly>' +
            '<div class="bantuan">Terkunci dari akun pelapor desamu.</div></div>' +
          '<div class="field"><label for="desa-laporan">Desa/kelurahan</label>' +
            '<input id="desa-laporan" type="text" value="' +
              esc(user.desa || '') + '" readonly>' +
            '<div class="bantuan">Tidak bisa mengaku desa lain; ubah lewat admin.</div></div>' +
          '<div class="field"><label for="dusun-laporan">Dusun/banjar *</label>' +
            '<input id="dusun-laporan" type="text" placeholder="Contoh: Dusun Panek" ' +
              'value="' + esc(nilai.dusun || '') + '" required>' +
            '<div class="bantuan">Titik dusun/banjar yang membutuhkan air.</div></div>' +
          '<div class="field"><label for="anggota-keluarga">Anggota per keluarga *</label>' +
            '<input id="anggota-keluarga" type="number" min="1" max="99" ' +
              'placeholder="Contoh: 4 orang" value="' + nilai.anggotaKeluarga + '" required></div>' +
          '<div class="field"><label for="keluarga">Jumlah keluarga terdampak *</label>' +
            '<input id="keluarga" type="number" min="1" max="999" ' +
              'placeholder="Contoh: 6 keluarga" value="' + nilai.keluarga + '" required></div>' +
          '<div class="field"><label for="kondisi">Ketersediaan air saat ini *</label>' +
            '<select id="kondisi" required>' + opsiKondisi + '</select></div>' +
          '<div class="field"><label for="kebutuhan">Perkiraan kebutuhan (liter) *</label>' +
            '<input id="kebutuhan" type="number" min="50" step="50" ' +
              'placeholder="Contoh: 400" value="' + nilai.kebutuhanLiter + '" required></div>' +
        '</div>' +
        '<div class="kalkulator">' +
          '<div class="judul-kalkulator">' + ikon('hitung') +
            'Kalkulator estimasi kebutuhan</div>' +
          '<div class="form-grid">' +
            '<div class="field"><label for="liter-per-orang">Liter per orang per hari</label>' +
              '<input id="liter-per-orang" type="number" min="5" max="100" value="' +
                literAwal + '"></div>' +
            '<div class="field"><label>Patokan posko</label>' +
              '<div class="bantuan" style="margin-top:10px">Kebutuhan dasar minum, masak, ' +
              'dan mandi seperlunya sekitar 20 liter per orang per hari.</div></div>' +
          '</div>' +
          '<div class="hasil-kalkulator">' +
            '<span class="nilai" id="hasil-estimasi">' + fmtAngka(estimasiAwal) + ' L</span>' +
            '<span class="rumus" id="rumus-estimasi"></span>' +
            '<button type="button" class="btn btn-tinta btn-kecil" ' +
              'data-aksi="pakai-estimasi">Pakai angka ini</button>' +
          '</div>' +
        '</div>' +
        '<div class="field"><label for="deskripsi">Keterangan tambahan *</label>' +
          '<textarea id="deskripsi" rows="4" ' +
            'placeholder="Ceritakan kondisi sumber air, sejak kapan, dan siapa yang paling terdampak" required>' +
            esc(nilai.deskripsi) + '</textarea></div>' +
        '<div class="field"><label for="foto">Foto kondisi sumber air (boleh kosong)</label>' +
          '<div class="unggah-foto" id="wadah-foto">' +
            (fotoSementara
              ? '<img id="pratinjau-foto" src="' + fotoSementara + '" alt="Foto kondisi sumber air">'
              : '<img id="pratinjau-foto" alt="Pratinjau foto kondisi" hidden>') +
            '<input id="foto" type="file" accept="image/*">' +
            '<div class="bantuan">Foto sumur, bak penampungan, atau antrean jeriken membantu ' +
            'petugas menilai. Foto diperkecil otomatis sebelum disimpan.</div>' +
            (fotoSementara
              ? '<button type="button" class="btn btn-garis btn-kecil jarak-atas" ' +
                'data-aksi="hapus-foto">Hapus foto</button>' : '') +
          '</div></div>' +
        '<div class="aksi-dua">' +
          '<a class="btn btn-garis" href="' +
            (edit ? '#/detail/' + esc(laporanEdit.id) : '#/laporan-saya') + '">Batal</a>' +
          '<button type="submit" class="btn btn-primer">' +
            (edit ? 'Simpan perubahan' : 'Kirim laporan') + '</button>' +
        '</div>' +
        '</form></section>' +
        '<aside class="kartu">' +
          '<h2 class="kartu-judul">Sebelum mengirim</h2>' +
          '<div class="tips-item"><span class="no-tips">1</span><div>' +
            '<b>Lokasi yang jelas</b><p>Cantumkan nama dusun, desa, dan patokan yang ' +
            'bisa ditemukan sopir tangki.</p></div></div>' +
          '<div class="tips-item"><span class="no-tips">2</span><div>' +
            '<b>Sebutkan yang rentan</b><p>Balita, lansia, ibu hamil, atau warga sakit ' +
            'membuat laporanmu diprioritaskan.</p></div></div>' +
          '<div class="tips-item"><span class="no-tips">3</span><div>' +
            '<b>Satu laporan per dusun</b><p>Kalau tetangga sudah melapor untuk titik ' +
            'yang sama, cukup pantau laporan itu.</p></div></div>' +
          '<div class="catatan"><b>Setelah terkirim</b><br>Laporan masuk antrean ' +
            'verifikasi. Kamu dapat kabar di lonceng notifikasi setiap statusnya berubah.</div>' +
        '</aside></div>';

    app.innerHTML = kerangka(user, edit ? 'laporan-saya' : 'buat-laporan', isi);
    perbaruiKalkulator(false);
  }

  function perbaruiKalkulator(isiKebutuhan) {
    var anggota = document.getElementById('anggota-keluarga');
    var keluarga = document.getElementById('keluarga');
    var liter = document.getElementById('liter-per-orang');
    var hasil = document.getElementById('hasil-estimasi');
    if (!anggota || !keluarga || !liter || !hasil) return 0;
    var estimasi = window.SIAGA.estimasiKebutuhan(
      anggota.value, keluarga.value, liter.value);
    hasil.textContent = fmtAngka(estimasi) + ' L';
    var rumus = document.getElementById('rumus-estimasi');
    if (rumus) {
      rumus.textContent = (Number(anggota.value) || 0) + ' orang x ' +
        (Number(keluarga.value) || 0) + ' keluarga x ' +
        (Number(liter.value) || 0) + ' L, dibulatkan ke 50 L';
    }
    if (isiKebutuhan) {
      var kebutuhan = document.getElementById('kebutuhan');
      if (kebutuhan && estimasi >= 50) kebutuhan.value = estimasi;
    }
    return estimasi;
  }

  // Perkecil foto di canvas supaya muat di localStorage (maks ~900 KB dataURL).
  function prosesFoto(file) {
    if (!file) return;
    if (file.type && file.type.indexOf('image/') !== 0) {
      toast('File itu bukan gambar. Pilih foto kondisi sumber air.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast('Foto terlalu besar (maks 12 MB).');
      return;
    }
    var pembaca = new FileReader();
    pembaca.onload = function () {
      var gambar = new Image();
      gambar.onload = function () {
        var maks = 900;
        var skala = Math.min(1, maks / Math.max(gambar.width, gambar.height));
        var kanvas = document.createElement('canvas');
        kanvas.width = Math.max(1, Math.round(gambar.width * skala));
        kanvas.height = Math.max(1, Math.round(gambar.height * skala));
        var ctx = kanvas.getContext('2d');
        ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
        var dataUrl = kanvas.toDataURL('image/jpeg', 0.72);
        if (dataUrl.length > 900000) {
          dataUrl = kanvas.toDataURL('image/jpeg', 0.5);
        }
        if (dataUrl.length > 900000) {
          toast('Foto masih terlalu besar setelah diperkecil. Coba foto lain.');
          return;
        }
        fotoSementara = dataUrl;
        var pratinjau = document.getElementById('pratinjau-foto');
        if (pratinjau) {
          pratinjau.src = dataUrl;
          pratinjau.hidden = false;
        }
        toast('Foto terlampir dan sudah diperkecil.');
      };
      gambar.onerror = function () { toast('Foto tidak bisa dibaca.'); };
      gambar.src = pembaca.result;
    };
    pembaca.readAsDataURL(file);
  }

  /* ---------------- Detail laporan ---------------- */

  function tampilanDetail(user, id) {
    var l = cariLaporan(id);
    if (!l) { tampilanTidakDitemukan(user); return; }
    if (user.peran === 'pelapor' && l.emailPelapor !== user.email) {
      toast('Laporan itu bukan milik akunmu.');
      location.hash = '#/laporan-saya';
      return;
    }
    if (user.peran === 'petugas' && l.kabupaten !== user.kabupaten) {
      toast('Laporan itu di luar wilayah tugasmu.');
      location.hash = '#/dasbor';
      return;
    }

    var riwayat = db.riwayat
      .filter(function (r) { return r.laporanId === id; })
      .sort(function (a, b) {
        if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
        return b.id - a.id;
      });
    var timeline = riwayat.map(function (r, i) {
      return '<li' + (i === 0 ? ' class="terakhir"' : '') + '>' +
        '<span class="titik"></span>' +
        '<div class="waktu">' + fmtTanggalSingkat(r.tanggal) + '</div>' +
        '<div class="judul">' + esc(r.judul) + '</div>' +
        '<div class="ket">' + esc(r.keterangan) + '</div></li>';
    }).join('');

    var terjadwal = penyaluranTerjadwal(l.id);
    var selesaiSalur = distribusiLaporan(l.id).filter(function (d) {
      return d.status === 'Selesai' || !d.status;
    });
    var highlight = '';
    if (terjadwal) {
      highlight = '<div class="highlight-rencana">' +
        '<div class="highlight-judul">Rencana penyaluran</div>' +
        '<div class="isi-rencana">' + fmtTanggal(terjadwal.tanggal) + ' &middot; ' +
          fmtAngka(terjadwal.volumeLiter) + ' liter &middot; Terjadwal</div>' +
        '<div>Petugas: ' + esc(terjadwal.petugas) +
          '. Kumpulkan jeriken bersih di titik kumpul ' + esc(l.dusun) + '.</div></div>';
    } else if (selesaiSalur.length) {
      var terakhir = selesaiSalur[selesaiSalur.length - 1];
      highlight = '<div class="highlight-rencana">' +
        '<div class="highlight-judul">Penyaluran selesai</div>' +
        '<div class="isi-rencana">' + fmtTanggal(terakhir.tanggal) + ' &middot; ' +
          fmtAngka(terakhir.volumeLiter) + ' liter &middot; Selesai</div>' +
        '<div>Disalurkan oleh ' + esc(terakhir.petugas) + '.</div></div>';
    }

    var aksi = '';
    if (user.peran === 'petugas' && l.status === 'Menunggu') {
      aksi = '<div class="aksi-dua tanpa-cetak">' +
        '<a class="btn btn-tinta" href="#/verifikasi/' + esc(l.id) + '">' +
          ikon('periksa') + 'Periksa di verifikasi</a></div>';
    } else if (user.peran === 'petugas' &&
        (l.status === 'Disetujui' || l.status === 'Ditangani')) {
      aksi = '<div class="aksi-dua tanpa-cetak"><a class="btn btn-primer" href="#/distribusi/' +
        esc(l.id) + '">' + ikon('tangki') + 'Catat penyaluran</a></div>';
    } else if (user.peran === 'pelapor' && l.status === 'Menunggu') {
      aksi = '<div class="aksi-dua tanpa-cetak">' +
        '<a class="btn btn-garis" href="#/edit-laporan/' + esc(l.id) + '">Ubah laporan</a>' +
        '<button type="button" class="btn btn-merah-garis" data-aksi="batalkan-laporan" ' +
          'data-id="' + esc(l.id) + '">Batalkan laporan</button></div>';
    }

    var kembali = user.peran === 'pelapor' ? '#/laporan-saya' : '#/dasbor';
    var isi = kepalaHalaman(
        (user.peran === 'admin' ? 'Ruang admin' : user.peran === 'petugas' ? 'Ruang petugas' : 'Ruang pelapor'),
        'Detail laporan',
        l.id + ' · diajukan ' + fmtTanggal(l.tanggal) + ' oleh ' + l.pelapor,
        '<span class="tanpa-cetak"><button type="button" class="btn btn-garis" ' +
          'data-aksi="cetak">' + ikon('cetak') + 'Cetak ringkasan</button></span>') +
      '<p class="tanpa-cetak"><a href="' + kembali + '">' + ikon('kembali') +
        ' Kembali ke daftar</a></p>' +
      '<div class="duo-sama">' +
        '<section class="kartu">' +
          '<div class="judul-badge"><h2 class="kartu-judul">Kebutuhan air bersih</h2>' +
            badgeStatus(l.status) + '</div>' +
          '<dl class="rincian">' +
            "<div><dt>Dusun / desa</dt><dd>" + esc(l.dusun) + ', ' + esc(l.desa || l.wilayah) + '</dd></div>' +
            '<div><dt>Kabupaten/kota</dt><dd>' + esc(l.kabupaten || '-') + '</dd></div>' +
            '<div><dt>Keluarga terdampak</dt><dd>' + l.keluarga + ' keluarga</dd></div>' +
            '<div><dt>Perkiraan kebutuhan</dt><dd>' + fmtAngka(l.kebutuhanLiter) + ' liter</dd></div>' +
            '<div><dt>Ketersediaan air</dt><dd>' + esc(l.kondisi) + '</dd></div>' +
            '<div><dt>Alamat wilayah</dt><dd>' +
              esc(l.alamatWilayah || (l.dusun + ', ' + (l.desa || l.wilayah))) + '</dd></div>' +
            '<div><dt>Anggota per keluarga</dt><dd>' +
              (l.anggotaKeluarga ? l.anggotaKeluarga + ' orang' : '-') + '</dd></div>' +
            '<div><dt>Pelapor</dt><dd>' + esc(l.pelapor) + '</dd></div>' +
            '<div><dt>Kontak</dt><dd>' + esc(l.kontak) +
              (l.telepon ? '<br><span class="mono">' + esc(l.telepon) + '</span>' : '') +
              '</dd></div>' +
          '</dl>' +
          highlight +
          '<p class="jarak-atas">' + esc(l.deskripsi) + '</p>' +
          (l.foto
            ? '<img class="foto-laporan" src="' + l.foto +
              '" alt="Foto kondisi sumber air laporan ' + esc(l.id) + '">' +
              '<div class="keterangan-foto">Foto kondisi terlampir dari pelapor &middot; ' +
              esc(l.id) + '</div>'
            : '') +
          aksi +
          '<div class="catatan tanpa-cetak"><b>Hubungi posko</b><br>' +
            'Ada perubahan kondisi di dusun? Telepon posko di ' +
            '<a href="tel:+6281234567890">0812-3456-7890</a> atau ' +
            '<a href="https://wa.me/6281234567890" target="_blank" rel="noopener">' +
            'kirim WhatsApp</a> (nomor contoh) sambil menyebut ID ' + esc(l.id) + '.</div>' +
        '</section>' +
        '<section class="kartu">' +
          '<h2 class="kartu-judul">Riwayat penanganan</h2>' +
          '<p class="kartu-sub">Catatan terbaru di paling atas.</p>' +
          '<ul class="timeline">' + timeline + '</ul>' +
        '</section>' +
      '</div>';

    app.innerHTML = kerangka(user,
      user.peran === 'pelapor' ? 'laporan-saya' : 'dasbor', isi);
  }

  /* ---------------- Profil & pengaturan ---------------- */

  function tampilanProfil(user) {
    var gelap = temaAktif() === 'gelap';
    var isi = kepalaHalaman('Pengaturan akun', 'Profil saya',
        'Nama dan nomor telepon ini dipakai petugas untuk menghubungimu soal laporan.') +
      '<div class="duo-sama">' +
        '<section class="kartu"><h2 class="kartu-judul">Data diri</h2>' +
          '<p class="kartu-sub">Email masuk: <span class="mono">' + esc(user.email) +
            '</span> &middot; ' + esc(labelPeran(user)) +
            (user.kabupaten ? ' &middot; ' + esc(user.kabupaten) : '') + '</p>' +
          '<div class="galat" id="galat-profil"></div>' +
          '<form id="form-profil" novalidate>' +
            '<div class="field"><label for="profil-nama">Nama lengkap</label>' +
              '<input id="profil-nama" type="text" autocomplete="name" value="' +
                esc(user.nama) + '" required></div>' +
            '<div class="field"><label for="profil-telepon">Nomor telepon</label>' +
              '<input id="profil-telepon" type="tel" autocomplete="tel" value="' +
                esc(user.telepon || '') + '" required></div>' +
            '<button type="submit" class="btn btn-primer btn-lebar-mobile">Simpan data diri</button>' +
          '</form>' +
          '<hr style="border:none;border-top:1px solid var(--garis);margin:26px 0">' +
          '<h2 class="kartu-judul">Ganti kata sandi</h2>' +
          '<div class="galat" id="galat-sandi"></div>' +
          '<form id="form-sandi" novalidate>' +
            fieldKataSandi('sandi-lama', 'Kata sandi sekarang', 'Kata sandi saat ini', 'current-password') +
            fieldKataSandi('sandi-baru', 'Kata sandi baru', 'Minimal 8 karakter', 'new-password') +
            fieldKataSandi('sandi-ulang', 'Ulangi kata sandi baru', 'Ulangi kata sandi baru', 'new-password') +
            '<button type="submit" class="btn btn-tinta btn-lebar-mobile">Ganti kata sandi</button>' +
          '</form>' +
        '</section>' +
        '<section class="kartu"><h2 class="kartu-judul">Tampilan & data</h2>' +
          '<p class="kartu-sub">Mode gelap dengan latar charcoal hangat ' +
            'dan aksen teal yang sama.</p>' +
          '<div class="field"><label>Mode tampilan</label>' +
            '<div class="segmen" role="group" aria-label="Pilih mode tampilan">' +
              '<button type="button" data-aksi="atur-tema" data-tema="terang"' +
                (!gelap ? ' class="aktif"' : '') + '>Terang</button>' +
              '<button type="button" data-aksi="atur-tema" data-tema="gelap"' +
                (gelap ? ' class="aktif"' : '') + '>Gelap</button>' +
            '</div></div>' +
          '<div class="catatan"><b>' + (modeApi ? 'Data MySQL' : 'Data lokal') +
            '</b><br>' + (modeApi
              ? 'Terhubung ke MySQL di server. Perubahan di halaman ini ' +
                'langsung mengubah tabel database.'
              : 'Mode lokal: data tersimpan di browser ini (localStorage) ' +
                'dengan seed Bali yang sama. Mereset mengembalikan data ' +
                'ke contoh awal: 26 laporan, 6.500 liter tersalurkan.') + '</div>' +
          '<div class="aksi-dua">' +
            (modeApi ? '' :
              '<button type="button" class="btn btn-merah-garis" data-aksi="reset-data">' +
              'Reset data lokal</button>') +
            '<button type="button" class="btn btn-garis" data-aksi="keluar">' +
              ikon('keluar') + 'Keluar</button>' +
          '</div>' +
        '</section>' +
      '</div>';
    app.innerHTML = kerangka(user, 'profil', isi);
  }

  /* ---------------- Bantuan / FAQ ---------------- */

  function tampilanBantuan(user) {
    var faq = [
      ['Siapa yang boleh melapor?',
        'Pelapor desa/kelurahan di 9 kabupaten/kota Bali yang akunnya dibuatkan admin. Satu laporan cukup untuk satu titik dusun/banjar; kabupaten dan desa terkunci dari akunmu.'],
      ['Bagaimana urutan tangki ditentukan?',
        'Petugas memeriksa laporan lalu memberi skor prioritas dari ketersediaan air, jumlah keluarga terdampak, dan lama menunggu. Dusun yang airnya habis sama sekali dan keluarganya banyak akan didahulukan, tetapi keputusan akhir tetap di tangan petugas yang tahu kondisi lapangan.'],
      ['Laporan saya sudah disetujui, lalu apa?',
        'Laporan masuk antrean penjadwalan. Begitu tanggal tangki ditetapkan, statusnya berubah menjadi Ditangani dan kamu menerima notifikasi. Siapkan jeriken bersih di titik kumpul dusun pada hari penyaluran.'],
      ['Bisa mengubah atau membatalkan laporan?',
        'Bisa, selama statusnya masih Menunggu. Buka detail laporan lalu pilih Ubah laporan atau Batalkan laporan. Kalau sudah disetujui, hubungi posko supaya jadwal tangki bisa diatur ulang.'],
      ['Berapa liter yang sebaiknya saya minta?',
        'Pakai kalkulator di form laporan: anggota per keluarga dikali jumlah keluarga dikali liter per orang per hari. Patokan posko 20 liter per orang per hari untuk minum, masak, dan mandi seperlunya.'],
      ['Foto kondisi itu wajib?',
        'Tidak wajib, tetapi sangat membantu. Foto bak penampungan yang kosong atau sumur yang kering membuat petugas lebih cepat yakin tanpa harus survei dua kali.']
    ];
    var isi = kepalaHalaman('Bantuan', 'Tanya jawab',
        'Hal-hal yang paling sering ditanyakan pelapor dan petugas wilayah.') +
      '<section class="kartu"><h2 class="kartu-judul">Alur penanganan</h2>' +
        '<p class="kartu-sub">Dari laporan masuk sampai air turun dari tangki.</p>' +
        '<div class="alur-langkah">' +
          "<div class=\"langkah\"><div class=\"no-langkah\">1</div><b>Pelapor desa melapor</b>" +
            '<p>Isi form kebutuhan, lampirkan foto kalau ada. Laporan langsung tercatat.</p></div>' +
          '<div class="langkah"><div class="no-langkah">2</div><b>Petugas memeriksa</b>' +
            '<p>Data dicek dan diberi skor prioritas. Laporan bisa disetujui atau ditolak dengan alasan.</p></div>' +
          '<div class="langkah"><div class="no-langkah">3</div><b>Tangki dijadwalkan</b>' +
            '<p>Tanggal dan volume ditetapkan. Warga menerima kabar jadwalnya.</p></div>' +
          '<div class="langkah"><div class="no-langkah">4</div><b>Air disalurkan</b>' +
            '<p>Tangki datang ke titik kumpul dusun dan realisasinya dicatat di rekap.</p></div>' +
        '</div></section>' +
      '<div class="duo jarak-atas">' +
        "<section class=\"kartu faq\"><h2 class=\"kartu-judul\">Pertanyaan umum</h2>" +
          faq.map(function (f, i) {
            return '<details' + (i === 0 ? ' open' : '') + '><summary>' +
              '<span class="no-faq">0' + (i + 1) + '</span>' + esc(f[0]) + '</summary>' +
              '<p>' + esc(f[1]) + '</p></details>';
          }).join('') +
        '</section>' +
        '<aside class="kartu"><h2 class="kartu-judul">Kontak posko</h2>' +
          '<dl class="rincian" style="grid-template-columns:1fr">' +
            "<div><dt>Lingkup</dt><dd>9 kabupaten/kota di Provinsi Bali</dd></div>" +
            '<div><dt>Jam layanan</dt><dd>Setiap hari 07.00&ndash;17.00 WITA</dd></div>' +
            '<div><dt>Telepon / WhatsApp</dt><dd><a href="tel:+6281234567890">' +
              '0812-3456-7890</a> (contoh)</dd></div>' +
            "<div><dt>Petugas wilayah</dt><dd>" + esc(user.peran === 'petugas' ? user.nama : ((petugasWilayah(user.kabupaten) || {}).nama || 'Petugas BPBD kabupaten/kota')) + '</dd></div>' +
          '</dl>' +
          '<div class="catatan"><b>Keadaan darurat</b><br>Kalau ada warga sakit atau ' +
            'sama sekali tidak ada air minum, jangan menunggu antrean web. ' +
            'Telepon posko atau datang langsung ke balai desa.</div>' +
        '</aside>' +
      '</div>';
    app.innerHTML = kerangka(user, 'bantuan', isi);
  }

  /* ---------------- Grafik SVG buatan tangan ---------------- */

  var WARNA_STATUS = {
    Menunggu: '#d9a441', Disetujui: '#7fb5b0', Ditangani: '#0e6e6e',
    Selesai: '#050505', Ditolak: '#c0532b', Dibatalkan: '#c9c6bd'
  };

  function grafikDonat(dbSumber) {
    var s = window.SIAGA.hitungStatistik(dbSumber || db);
    var bagian = [
      ['Menunggu', s.menunggu], ['Disetujui', s.disetujui],
      ['Ditangani', s.ditangani], ['Selesai', s.selesai],
      ['Ditolak', s.ditolak], ['Dibatalkan', s.dibatalkan]
    ].filter(function (b) { return b[1] > 0; });
    var total = bagian.reduce(function (t, b) { return t + b[1]; }, 0) || 1;
    var r = 62, keliling = 2 * Math.PI * r, mulai = 0;
    var lingkaran = bagian.map(function (b) {
      var panjang = (b[1] / total) * keliling;
      var segmen = '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="' +
        WARNA_STATUS[b[0]] + '" stroke-width="30" stroke-dasharray="' +
        Math.max(0, panjang - 2).toFixed(1) + ' ' + keliling.toFixed(1) +
        '" stroke-dashoffset="' + (-mulai).toFixed(1) +
        '" transform="rotate(-90 90 90)"><title>' + b[0] + ': ' + b[1] +
        ' laporan</title></circle>';
      mulai += panjang;
      return segmen;
    }).join('');
    var legenda = bagian.map(function (b) {
      return '<span class="butir"><span class="kotak" style="background:' +
        WARNA_STATUS[b[0]] + '"></span>' + b[0] + ' <b>' + b[1] + '</b></span>';
    }).join('');
    return '<div class="donat-bungkus">' +
      '<svg class="grafik" style="width:180px;flex:none" viewBox="0 0 180 180" ' +
        'role="img" aria-label="Donat komposisi status laporan">' + lingkaran +
        '<text class="donat-tengah" x="90" y="92" text-anchor="middle">' + total + '</text>' +
        '<text class="donat-tengah-kecil" x="90" y="112" text-anchor="middle">laporan</text>' +
      '</svg><div class="legenda" style="flex-direction:column;gap:9px;margin-top:0">' +
      legenda + '</div></div>';
  }

  function grafikBatangPerDusun(daftarDistribusi) {
    var perDusun = {};
    daftarDistribusi.forEach(function (d) {
      var l = cariLaporan(d.laporanId);
      if (!l) return;
      perDusun[l.desa || l.dusun] = (perDusun[l.desa || l.dusun] || 0) + (Number(d.volumeLiter) || 0);
    });
    var butir = Object.keys(perDusun).map(function (dusun) {
      return { dusun: dusun, volume: perDusun[dusun] };
    }).sort(function (a, b) { return b.volume - a.volume; });
    if (!butir.length) {
      return kosongHtml('Belum ada yang tersalurkan',
        'Pada saringan ini belum ada penyaluran selesai, jadi grafiknya masih kosong.');
    }
    var maks = Math.max.apply(null, butir.map(function (b) { return b.volume; }));
    var lebar = 560, tinggiBaris = 44, tinggi = butir.length * tinggiBaris + 16;
    var batang = butir.map(function (b, i) {
      var y = 10 + i * tinggiBaris;
      var w = Math.max(6, (b.volume / maks) * 300);
      return '<text x="0" y="' + (y + 15) + '">' + esc(b.dusun.replace('Desa ', '').replace('Kelurahan ', '')) + '</text>' +
        '<rect class="batang" x="118" y="' + y + '" width="' + w.toFixed(1) +
        '" height="20"><title>' + esc(b.dusun) + ': ' + fmtAngka(b.volume) +
        ' liter</title></rect>' +
        '<text class="nilai-grafik" x="' + (126 + w).toFixed(1) + '" y="' + (y + 15) +
        '">' + fmtAngka(b.volume) + ' L</text>';
    }).join('');
    return '<svg class="grafik" viewBox="0 0 ' + lebar + ' ' + tinggi +
      '" role="img" aria-label="Grafik batang volume tersalurkan per dusun">' +
      batang + '</svg>';
  }

  /* Ringkasan laporan per kabupaten/kota (klik untuk menyaring). */
  function ringkasanKabupaten(user) {
    var terlihat = laporanTerlihat(user);
    var maks = 1;
    var baris = window.SIAGA.KABUPATEN.map(function (kab) {
      var daftar = terlihat.filter(function (l) {
        return l.kabupaten === kab && l.status !== 'Dibatalkan';
      });
      maks = Math.max(maks, daftar.length);
      return { kabupaten: kab, total: daftar.length,
        menunggu: daftar.filter(function (l) {
          return l.status === 'Menunggu';
        }).length };
    });
    return '<div class="daftar-wilayah">' + baris.map(function (b) {
      var lebar = Math.round(b.total / maks * 100);
      return '<button type="button" class="baris-wilayah' +
        (kabupatenDasbor === b.kabupaten ? ' aktif' : '') +
        '" data-aksi="saring-kabupaten" data-kabupaten="' + esc(b.kabupaten) + '">' +
        '<span class="nama-wilayah">' + esc(b.kabupaten) + '</span>' +
        '<span class="meteran-wilayah"><span style="width:' + lebar + '%"></span></span>' +
        '<span class="hitung-wilayah">' + b.total + ' laporan' +
          (b.menunggu ? ' &middot; ' + b.menunggu + ' menunggu' : '') +
        '</span></button>';
    }).join('') + '</div>';
  }

  /* ---------------- Dasbor petugas ---------------- */

  function tampilanDasbor(user) {
    if (user.peran === 'admin') { tampilanDasborAdmin(user); return; }
    var dbW = dbTerlihat(user);
    var s = window.SIAGA.hitungStatistik(dbW);
    var acuan = tanggalAcuanSkor();
    var tren7 = window.SIAGA.trenLaporan(dbW, acuan, 7);
    var tren14 = window.SIAGA.trenLaporan(dbW, acuan, 14);
    var masuk7 = tren7.reduce(function (t, d) { return t + d.jumlah; }, 0);
    var masuk7Sebelum = tren14.slice(0, 7).reduce(function (t, d) {
      return t + d.jumlah;
    }, 0);
    var deltaMasuk = masuk7Sebelum
      ? ((masuk7 - masuk7Sebelum) / masuk7Sebelum) * 100 : null;
    var persenSelesai = s.total ? (s.selesai / s.total) * 100 : 0;
    var persenStok = db.stok.kapasitas
      ? (db.stok.sisa / db.stok.kapasitas) * 100 : 0;

    var antreanPrioritas = dbW.laporan
      .filter(function (l) { return l.status === 'Menunggu'; })
      .sort(function (a, b) {
        var beda = skor(b).total - skor(a).total;
        return beda !== 0 ? beda : (a.tanggal < b.tanggal ? -1 : 1);
      })
      .slice(0, 5);
    var listPrioritas = antreanPrioritas.length
      ? antreanPrioritas.map(function (l) {
          var sk = skor(l);
          return '<a class="butir-antrean" href="#/verifikasi/' + esc(l.id) + '">' +
            '<span class="kotak-ikon">' + ikon('periksa') + '</span>' +
            '<span class="utama"><span class="baris1">' + esc(l.id) + ' &middot; ' +
              esc(l.dusun) + ', ' + esc(l.desa || l.wilayah) + '</span>' +
            '<span class="baris2">' + l.keluarga + ' keluarga &middot; ' +
              fmtAngka(l.kebutuhanLiter) + ' liter &middot; air ' +
              esc(l.kondisi.toLowerCase()) + '</span></span>' +
            '<span class="skor-chip">' + sk.total + '/12</span>' +
            badgeStatus(l.status) + '</a>';
        }).join('')
      : kosongHtml('Antrean bersih', 'Tidak ada laporan yang menunggu pemeriksaan.');

    var terjadwal = dbW.distribusi
      .filter(function (d) { return d.status === 'Terjadwal'; })
      .sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
    var listJadwal = terjadwal.length
      ? terjadwal.map(function (d) {
          var l = cariLaporan(d.laporanId);
          return '<a class="butir-antrean" href="#/distribusi/' + esc(d.laporanId) + '">' +
            '<span class="kotak-ikon">' + ikon('tangki') + '</span>' +
            '<span class="utama"><span class="baris1">' + esc(d.laporanId) + ' &middot; ' +
              esc(l ? l.dusun : '-') + '</span>' +
            '<span class="baris2">' + fmtTanggalSingkat(d.tanggal) + ' &middot; ' +
              (l ? l.keluarga + ' keluarga &middot; ' : '') +
              fmtAngka(d.volumeLiter) + ' liter</span></span>' +
            badgeStatus('Terjadwal') + '</a>';
        }).join('')
      : kosongHtml('Belum ada jadwal', 'Belum ada tangki yang dijadwalkan berangkat.');

    var daftarTerbaru = urutTerbaru(dbW.laporan.filter(function (l) {
      return !kabupatenDasbor || l.kabupaten === kabupatenDasbor;
    })).slice(0, 6);

    var hero = '<section class="hero-card">' +
      '<span class="hero-card-label">Total air disalurkan</span>' +
      '<span class="hero-card-angka">' + fmtAngka(s.airTercatat) +
        ' <small>liter</small></span>' +
      '<span class="hero-card-sub">' + fmtAngka(s.keluargaPenerima) +
        ' keluarga menerima dari ' + fmtAngka(s.penyaluranSelesai) +
        ' penyaluran selesai.</span>' +
      '<span class="hero-card-kaki"><span>Stok tangki ' +
        fmtAngka(db.stok.sisa) + ' L</span>' +
        '<a href="#/rekapitulasi">Lihat rekap ' + ikon('panah') + '</a></span>' +
      '</section>';

    var isi = kepalaHalaman('Ruang petugas', 'Dasbor ' + (user.kabupaten || ''),
        'Ringkasan bantuan air wilayah tugasmu sampai ' +
        fmtTanggal(acuan) + '. Laporan wilayah lain tidak tampil di sini.',
        '<a class="btn btn-garis" href="#/rekapitulasi">' + ikon('unduh') +
          'Rekap</a>' +
        '<a class="btn btn-primer" href="#/verifikasi">' + ikon('plus') +
          'Periksa laporan</a>') +
      '<div class="baris-kpi dengan-hero">' + hero +
        kartuKpi('Laporan masuk', fmtAngka(s.total),
          deltaHtml(deltaMasuk, '7 hari terakhir', false)) +
        kartuKpi('Menunggu verifikasi', fmtAngka(s.menunggu),
          deltaHtml(null, 'perlu diperiksa petugas')) +
        kartuKpi('Selesai ditangani', fmtAngka(s.selesai),
          deltaHtml(null, Math.round(persenSelesai) + '% dari semua laporan')) +
      '</div>' +
      '<div class="grid-grafik">' +
        '<section class="kartu"><div class="kepala-kartu"><div>' +
          '<h2 class="kartu-judul">Laporan masuk vs penyaluran</h2>' +
          '<p class="kartu-sub">Per hari, 7 hari terakhir.</p></div>' +
          '<span class="kebab" aria-hidden="true">' + ikon('kebab') + '</span></div>' +
          grafikBatangBerpasangan(dbW) + '</section>' +
        '<section class="kartu"><div class="kepala-kartu"><div>' +
          '<h2 class="kartu-judul">Penyelesaian laporan</h2>' +
          '<p class="kartu-sub">' + s.selesai + ' dari ' + s.total +
          ' laporan sudah selesai.</p></div>' +
          '<span class="kebab" aria-hidden="true">' + ikon('kebab') + '</span></div>' +
          grafikGauge(persenSelesai, 'laporan selesai') +
          '<div class="gauge-kaki"><span>Stok tangki</span><b>' +
          Math.round(persenStok) + '% &middot; ' + fmtAngka(db.stok.sisa) +
          ' L</b></div></section>' +
        '<section class="kartu"><div class="kepala-kartu"><div>' +
          '<h2 class="kartu-judul">Volume air disalurkan</h2>' +
          '<p class="kartu-sub">Liter per hari, 7 hari terakhir.</p></div>' +
          '<span class="kebab" aria-hidden="true">' + ikon('kebab') + '</span></div>' +
          grafikGarisAir(dbW) + '</section>' +
      '</div>' +
      '<div class="duo jarak-atas">' +
        '<section class="kartu"><h2 class="kartu-judul">Laporan per kabupaten/kota</h2>' +
          '<p class="kartu-sub">Klik wilayah untuk menyaring daftar di bawah.</p>' +
          ringkasanKabupaten(user) +
          '<h2 class="kartu-judul jarak-atas">' +
            (kabupatenDasbor ? 'Laporan ' + esc(kabupatenDasbor)
              : 'Laporan terbaru ' + esc(user.kabupaten || 'Bali')) +
            '</h2>' +
          tabelLaporan(daftarTerbaru, true, user) +
        '</section>' +
        '<div>' +
          '<section class="kartu"><h2 class="kartu-judul">Komposisi status</h2>' +
            '<p class="kartu-sub">Sebaran seluruh laporan yang tercatat.</p>' +
            grafikDonat(dbW) + '</section>' +
          '<section class="kartu jarak-atas"><h2 class="kartu-judul">Antrean prioritas</h2>' +
            '<p class="kartu-sub">Menunggu verifikasi, skor tertinggi dulu.</p>' +
            listPrioritas +
            '<p class="jarak-atas"><a class="tautan-aksi" href="#/verifikasi">' +
              'Buka verifikasi ' + ikon('panah') + '</a></p></section>' +
          '<section class="kartu jarak-atas"><h2 class="kartu-judul">Jadwal tangki terdekat</h2>' +
            '<p class="kartu-sub">Penyaluran yang sudah dijanjikan ke warga.</p>' +
            listJadwal +
            '<p class="jarak-atas"><a class="tautan-aksi" href="#/distribusi">' +
              'Atur distribusi ' + ikon('panah') + '</a></p></section>' +
        '</div>' +
      '</div>';

    app.innerHTML = kerangka(user, 'dasbor', isi);
  }

  /* ---------------- Verifikasi ---------------- */

  function tampilanVerifikasi(user, idTerpilih) {
    var terlihat = laporanTerlihat(user);
    var menunggu = terlihat
      .filter(function (l) { return l.status === 'Menunggu'; })
      .sort(function (a, b) {
        var beda = skor(b).total - skor(a).total;
        return beda !== 0 ? beda : (a.tanggal < b.tanggal ? -1 : 1);
      });
    var idTerlihat = {};
    terlihat.forEach(function (l) { idTerlihat[l.id] = true; });
    var diputuskan = db.riwayat
      .filter(function (r) {
        return idTerlihat[r.laporanId] &&
          (r.judul === 'Laporan disetujui' || r.judul === 'Laporan ditolak');
      })
      .sort(function (a, b) {
        if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
        return b.id - a.id;
      })
      .slice(0, 6);

    var kepala = kepalaHalaman('Ruang petugas', 'Verifikasi laporan',
      ('Periksa pengajuan pelapor ' + (user.kabupaten || 'wilayahmu') + '. Skor hanya membantu urutan.'));

    var segmen = '<div class="toolbar tanpa-cetak"><div class="segmen" role="group" ' +
      'aria-label="Saring antrean verifikasi">' +
      [['semua', 'Semua'], ['menunggu', 'Menunggu (' + menunggu.length + ')'],
       ['diputuskan', 'Sudah diputuskan']].map(function (o) {
        return '<button type="button" data-aksi="saring-verifikasi" data-nilai="' + o[0] + '"' +
          (saringVerifikasi === o[0] ? ' class="aktif"' : '') + '>' + o[1] + '</button>';
      }).join('') + '</div>' + toggleMode(modeVerifikasi, 'mode-verifikasi') + '</div>';

    var riwayatKeputusan = '<section class="kartu jarak-atas">' +
      '<h2 class="kartu-judul">Keputusan terakhir</h2>' +
      '<p class="kartu-sub">Jejak persetujuan dan penolakan paling baru.</p>' +
      (diputuskan.length
        ? diputuskan.map(function (r) {
            var l = cariLaporan(r.laporanId);
            return '<a class="butir-antrean" href="#/detail/' + esc(r.laporanId) + '">' +
              '<span class="kotak-ikon">' + ikon('kalender') + '</span>' +
              '<span class="utama"><span class="baris1">' + esc(r.laporanId) + ' &middot; ' +
                esc(r.judul) + '</span><br>' +
              '<span class="baris2">' + fmtTanggalSingkat(r.tanggal) + ' &middot; ' +
                esc(l ? l.dusun + ', ' + (l.desa || l.wilayah) + ' &middot; ' : '') +
                esc(r.keterangan) + '</span></span>' +
              (l ? badgeStatus(l.status) : '') + '</a>';
          }).join('')
        : kosongHtml('Belum ada keputusan', 'Persetujuan dan penolakan akan tercatat di sini.')) +
      '</section>';

    if (saringVerifikasi === 'diputuskan') {
      app.innerHTML = kerangka(user, 'verifikasi', kepala + segmen + riwayatKeputusan);
      return;
    }

    if (!menunggu.length) {
      app.innerHTML = kerangka(user, 'verifikasi', kepala + segmen +
        '<section class="kartu">' +
        kosongHtml('Meja verifikasi bersih',
          'Semua laporan sudah diperiksa. Warga yang melapor berikutnya akan muncul di sini.') +
        '</section>' + riwayatKeputusan);
      return;
    }

    var terpilih = null;
    menunggu.forEach(function (l) { if (l.id === idTerpilih) terpilih = l; });
    if (!terpilih) terpilih = menunggu[0];
    var s = skor(terpilih);
    var persen = Math.round(s.total / 12 * 100);

    var barisAntrean = menunggu.map(function (l) {
      var sk = skor(l);
      return '<tr' + (l.id === terpilih.id ? ' class="terpilih"' : '') + '>' +
        '<td class="id-laporan">' + esc(l.id) + '</td>' +
        "<td>" + esc(l.dusun) + '<br><small>' + esc(l.desa || l.wilayah) + '</small></td>' +
        '<td>' + fmtTanggalSingkat(l.tanggal) + '</td>' +
        '<td>' + l.keluarga + ' keluarga</td>' +
        '<td><b>' + fmtAngka(l.kebutuhanLiter) + ' L</b></td>' +
        '<td><span class="mono"><b>' + sk.total + '</b>/12</span> ' +
          '<span class="badge badge-' + sk.label.toLowerCase() + '">' + sk.label + '</span></td>' +
        '<td><span class="aksi-tabel">' +
          '<a href="#/verifikasi/' + esc(l.id) + '">Periksa</a>' +
          '<a href="#/detail/' + esc(l.id) + '">Rincian</a></span></td></tr>';
    }).join('');
    var listAntrean = menunggu.map(function (l) {
      var sk = skor(l);
      return '<a class="list-item" href="#/verifikasi/' + esc(l.id) + '">' +
        '<span class="utama"><span class="baris1"><span class="mono">' + esc(l.id) +
          '</span> &middot; ' + esc(l.dusun) + '</span><br>' +
        '<span class="baris2">Skor ' + sk.total + '/12 &middot; ' + l.keluarga +
          ' keluarga &middot; ' + fmtAngka(l.kebutuhanLiter) + ' L</span></span>' +
        '<span class="badge badge-' + sk.label.toLowerCase() + '">' + sk.label + '</span></a>';
    }).join('');

    var isi = kepala + segmen +
      '<div class="duo">' +
        '<section class="kartu">' +
          '<div class="judul-badge"><h2 class="kartu-judul">' + esc(terpilih.id) +
            ' &middot; ' + esc(terpilih.dusun) + '</h2>' + badgeStatus(terpilih.status) + '</div>' +
          '<dl class="rincian">' +
            '<div><dt>Tanggal diterima</dt><dd>' + fmtTanggalSingkat(terpilih.tanggal) + '</dd></div>' +
            '<div><dt>Keluarga terdampak</dt><dd>' + terpilih.keluarga + ' keluarga</dd></div>' +
            '<div><dt>Ketersediaan air</dt><dd>' + esc(terpilih.kondisi) + '</dd></div>' +
            '<div><dt>Perkiraan kebutuhan</dt><dd>' + fmtAngka(terpilih.kebutuhanLiter) + ' liter</dd></div>' +
            '<div><dt>Pelapor</dt><dd>' + esc(terpilih.pelapor) +
              (terpilih.telepon ? '<br><span class="mono">' + esc(terpilih.telepon) + '</span>' : '') +
              '</dd></div>' +
            '<div><dt>Alamat wilayah</dt><dd>' +
              esc(terpilih.alamatWilayah || (terpilih.dusun + ', ' + terpilih.wilayah)) +
              '</dd></div>' +
          '</dl>' +
          '<p class="jarak-atas">' + esc(terpilih.deskripsi) + '</p>' +
          (terpilih.foto
            ? '<img class="foto-laporan" src="' + terpilih.foto +
              '" alt="Foto kondisi dari pelapor ' + esc(terpilih.id) + '">' +
              '<div class="keterangan-foto">Foto kondisi terlampir &middot; ' +
              esc(terpilih.id) + '</div>'
            : '<div class="catatan"><b>Tanpa foto</b><br>Pelapor tidak melampirkan ' +
              'foto kondisi. Pertimbangkan survei singkat sebelum memutuskan.</div>') +
          '<div class="field jarak-atas"><label for="alasan-penolakan">' +
            'Alasan penolakan (wajib jika ditolak)</label>' +
            '<input id="alasan-penolakan" type="text" ' +
              'placeholder="Tuliskan alasan yang bisa dipahami warga"></div>' +
          '<div class="aksi-dua">' +
            '<button type="button" class="btn btn-merah-garis" data-aksi="tolak" data-id="' +
              esc(terpilih.id) + '">Tolak laporan</button>' +
            '<button type="button" class="btn btn-hijau" data-aksi="setujui" data-id="' +
              esc(terpilih.id) + '">Setujui laporan</button>' +
          '</div>' +
        '</section>' +
        '<aside class="kartu">' +
          '<div class="judul-badge"><h2 class="kartu-judul">Rekomendasi prioritas</h2>' +
            '<span class="badge badge-' + s.label.toLowerCase() + '">' + s.label + '</span></div>' +
          '<p class="kartu-sub">Skor simulasi untuk ' + esc(terpilih.id) + '</p>' +
          '<div class="skor-besar">' + s.total + ' <small>/ 12 poin</small></div>' +
          grafikGauge(persen, 'dari skor maksimum') +
          '<ul class="rincian-skor">' +
            '<li><span>Ketersediaan air (' + esc(terpilih.kondisi) + ')</span><b>' +
              s.ketersediaan + ' poin</b></li>' +
            '<li><span>Keluarga terdampak (' + terpilih.keluarga + ')</span><b>' +
              s.keluarga + ' poin</b></li>' +
            '<li><span>Lama menunggu</span><b>' + s.lamaMenunggu + ' poin</b></li>' +
          '</ul>' +
          '<div class="catatan"><b>Keputusan tetap pada petugas</b><br>' +
            'Skor hanya membantu menyusun urutan penanganan, bukan menggantikan ' +
            'pengetahuan lapangan.</div>' +
        '</aside>' +
      '</div>' +
      '<section class="kartu jarak-atas">' +
        '<h2 class="kartu-judul">' +
          (modeVerifikasi === 'board' ? 'Board laporan per status' : 'Antrean penanganan') +
          '</h2>' +
        '<p class="kartu-sub">' + (modeVerifikasi === 'board'
          ? 'Semua laporan aktif, dikelompokkan menurut statusnya. Klik kartu untuk membuka.'
          : menunggu.length + ' laporan menunggu, diurutkan dari skor prioritas tertinggi.') +
          '</p>' +
        (modeVerifikasi === 'board'
          ? boardLaporan(terlihat.filter(function (l) {
              return l.status !== 'Dibatalkan';
            }), user)
          : '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
            '<th>ID laporan</th><th>Dusun / wilayah</th><th>Tanggal</th><th>Keluarga</th>' +
            '<th>Kebutuhan</th><th>Skor</th><th>Aksi</th>' +
            '</tr></thead><tbody>' + barisAntrean + '</tbody></table></div>' +
            '<div class="list-mobile">' + listAntrean + '</div>') +
      '</section>' +
      (saringVerifikasi === 'semua' ? riwayatKeputusan : '');

    app.innerHTML = kerangka(user, 'verifikasi', isi);
  }

  /* ---------------- Distribusi & stok tangki ---------------- */

  function panelStok() {
    var stok = db.stok;
    var persen = stok.kapasitas
      ? Math.max(0, Math.min(100, Math.round(stok.sisa / stok.kapasitas * 100))) : 0;
    return '<section class="kartu"><h2 class="kartu-judul">Stok tangki</h2>' +
      '<p class="kartu-sub">Air siap angkut di tandon. Berkurang setiap ' +
        'penyaluran selesai, bertambah saat diisi ulang dari sumber.</p>' +
      '<div class="stok-baris"><div class="stok-gauge">' +
        grafikGauge(persen, 'stok tersisa') + '</div>' +
      '<div class="stok-detail"><div class="stok-angka"><span>Sisa stok</span>' +
        '<b>' + fmtAngka(stok.sisa) + ' L</b></div>' +
      '<div class="stok-angka"><span>Kapasitas tangki</span>' +
        '<b>' + fmtAngka(stok.kapasitas) + ' L</b></div>' +
      '<div class="meteran' + (persen < 25 ? ' rendah' : '') +
        '"><div style="width:' + persen + '%"></div></div></div></div>' +
      (persen < 25
        ? '<div class="catatan"><b>Stok menipis</b><br>Jadwalkan pengisian ulang ' +
          'sebelum tangki berikutnya berangkat.</div>' : '') +
      '<form id="form-isi-stok" novalidate><div class="toolbar jarak-atas" style="margin-bottom:0">' +
        '<div class="field tumbuh"><label for="isi-stok-liter">Isi ulang (liter)</label>' +
          '<input id="isi-stok-liter" type="number" min="50" step="50" ' +
            'placeholder="Contoh: 5000"></div>' +
        '<button type="submit" class="btn btn-tinta">Isi ulang tangki</button>' +
      '</div></form></section>';
  }

  function tampilanDistribusi(user, idTerpilih) {
    var siapSalur = laporanTerlihat(user).filter(function (l) {
      return l.status === 'Disetujui' || l.status === 'Ditangani';
    });
    siapSalur.sort(function (a, b) {
      var ta = penyaluranTerjadwal(a.id) ? 0 : 1;
      var tb = penyaluranTerjadwal(b.id) ? 0 : 1;
      if (ta !== tb) return ta - tb;
      return a.tanggal < b.tanggal ? 1 : -1;
    });

    var catatanEdit = null;
    if (editDistribusiId) {
      db.distribusi.forEach(function (d) {
        if (d.id === editDistribusiId) catatanEdit = d;
      });
      if (!catatanEdit) editDistribusiId = null;
    }

    var terpilih = null;
    var idCari = catatanEdit ? catatanEdit.laporanId : idTerpilih;
    siapSalur.forEach(function (l) { if (l.id === idCari) terpilih = l; });
    if (!terpilih && catatanEdit) terpilih = cariLaporan(catatanEdit.laporanId);
    if (!terpilih && siapSalur.length) terpilih = siapSalur[0];

    var terjadwalTerpilih = terpilih ? penyaluranTerjadwal(terpilih.id) : null;
    var sumberNilai = catatanEdit || terjadwalTerpilih;
    var nilaiAwal = {
      tanggal: sumberNilai ? sumberNilai.tanggal : hariIni(),
      volume: sumberNilai ? sumberNilai.volumeLiter
        : (terpilih ? terpilih.kebutuhanLiter : ''),
      petugas: sumberNilai ? sumberNilai.petugas : user.nama,
      status: sumberNilai ? sumberNilai.status : 'Terjadwal'
    };

    var opsiLaporan = siapSalur.map(function (l) {
      return '<option value="' + esc(l.id) + '"' +
        (terpilih && l.id === terpilih.id ? ' selected' : '') + '>' +
        esc(l.id) + ' &middot; ' + esc(l.dusun) + ', ' + esc(l.desa || l.wilayah) + '</option>';
    }).join('');
    if (catatanEdit && terpilih && siapSalur.indexOf(terpilih) === -1) {
      opsiLaporan = '<option value="' + esc(terpilih.id) + '" selected>' +
        esc(terpilih.id) + ' &middot; ' + esc(terpilih.dusun) + ', ' +
        esc(terpilih.desa || terpilih.wilayah) + '</option>' + opsiLaporan;
    }

    var riwayatSalur = distribusiTerlihat(user).slice().sort(function (a, b) {
      if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
      return b.id - a.id;
    });
    var jadwalMendatang = riwayatSalur.filter(function (d) {
      return d.status === 'Terjadwal';
    }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });

    function barisDistribusi(d, denganAksiSelesai) {
      var l = cariLaporan(d.laporanId);
      var aksi = '<a href="#/detail/' + esc(d.laporanId) + '">Rincian</a>' +
        '<button type="button" data-aksi="edit-distribusi" data-id="' + d.id + '">Ubah</button>' +
        '<button type="button" class="bahaya" data-aksi="hapus-distribusi" data-id="' +
          d.id + '">Hapus</button>';
      if (denganAksiSelesai && d.status === 'Terjadwal') {
        aksi = '<button type="button" data-aksi="selesaikan-distribusi" data-id="' +
          d.id + '">Tandai selesai</button>' + aksi;
      }
      return '<tr><td class="id-laporan">' + esc(d.laporanId) + '</td>' +
        "<td>" + esc(l ? l.dusun : '-') + '<br><small>' + esc(l ? (l.desa || l.wilayah) : '') +
          '</small></td>' +
        '<td>' + fmtTanggalSingkat(d.tanggal) + '</td>' +
        '<td><b>' + fmtAngka(d.volumeLiter) + ' L</b></td>' +
        '<td>' + badgeStatus(d.status || 'Selesai') + '</td>' +
        '<td><span class="aksi-tabel">' + aksi + '</span></td></tr>';
    }
    function listDistribusi(d) {
      var l = cariLaporan(d.laporanId);
      return '<div class="list-item"><span class="utama">' +
        '<span class="baris1"><span class="mono">' + esc(d.laporanId) + '</span> &middot; ' +
          fmtAngka(d.volumeLiter) + ' L</span><br>' +
        '<span class="baris2">' + fmtTanggalSingkat(d.tanggal) + ' &middot; ' +
          esc(l ? l.dusun : '-') + '</span><br>' +
        '<span class="aksi-tabel">' +
          (d.status === 'Terjadwal'
            ? '<button type="button" data-aksi="selesaikan-distribusi" data-id="' +
              d.id + '">Tandai selesai</button>' : '') +
          '<button type="button" data-aksi="edit-distribusi" data-id="' + d.id + '">Ubah</button>' +
          '<button type="button" class="bahaya" data-aksi="hapus-distribusi" data-id="' +
            d.id + '">Hapus</button>' +
        '</span></span>' + badgeStatus(d.status || 'Selesai') + '</div>';
    }

    var formHtml = (siapSalur.length || catatanEdit)
      ? '<div class="galat" id="galat"></div>' +
        '<form id="form-distribusi" novalidate>' +
          '<div class="field"><label for="laporan">Laporan / penerima</label>' +
            '<select id="laporan" name="laporan">' + opsiLaporan + '</select></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label for="tanggal">Tanggal</label>' +
              '<input id="tanggal" type="date" value="' + nilaiAwal.tanggal + '" required></div>' +
            '<div class="field"><label for="volume">Volume (liter)</label>' +
              '<input id="volume" type="number" min="50" step="50" value="' +
                nilaiAwal.volume + '" required></div>' +
            '<div class="field"><label for="petugas">Petugas</label>' +
              '<input id="petugas" type="text" value="' + esc(nilaiAwal.petugas) + '" required></div>' +
            '<div class="field"><label for="status-penyaluran">Status penyaluran</label>' +
              '<select id="status-penyaluran">' +
                opsiSelect(window.SIAGA.STATUS_PENYALURAN, nilaiAwal.status) +
              '</select></div>' +
          '</div>' +
          '<div class="aksi-dua">' +
            (catatanEdit
              ? '<button type="button" class="btn btn-garis" data-aksi="batal-edit-distribusi">Batal ubah</button>'
              : '') +
            '<button type="submit" class="btn btn-primer">' +
              (catatanEdit ? 'Simpan perubahan' : 'Simpan penyaluran') + '</button>' +
          '</div>' +
        '</form>'
      : kosongHtml('Belum ada yang siap disalurkan',
          'Tidak ada laporan berstatus Disetujui atau Ditangani saat ini.',
          '<a class="btn btn-primer" href="#/verifikasi">Verifikasi laporan dulu</a>');

    var isi = kepalaHalaman('Ruang petugas', 'Distribusi air',
        ('Jadwalkan tangki untuk laporan ' + (user.kabupaten || 'wilayahmu') + ', tandai realisasinya, dan jaga stok tetap tercatat.')) +
      panelStok() +
      '<div class="duo-balik jarak-atas">' +
        '<section class="kartu"><h2 class="kartu-judul">' +
          (catatanEdit ? 'Ubah catatan penyaluran' : 'Catat penyaluran') + '</h2>' +
          formHtml +
          '<div class="catatan"><b>Pisahkan rencana dan realisasi</b><br>' +
          'Volume terjadwal belum dihitung sebagai bantuan yang sudah disalurkan ' +
          'dan belum mengurangi stok tangki.</div>' +
        '</section>' +
        '<div>' +
          '<section class="kartu"><h2 class="kartu-judul">Jadwal mendatang</h2>' +
            '<p class="kartu-sub">Tangki yang sudah dijanjikan. Tandai selesai ' +
              'begitu air benar-benar turun.</p>' +
            (jadwalMendatang.length
              ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
                '<th>ID</th><th>Dusun</th><th>Tanggal</th><th>Volume</th><th>Status</th><th>Aksi</th>' +
                '</tr></thead><tbody>' +
                jadwalMendatang.map(function (d) { return barisDistribusi(d, true); }).join('') +
                '</tbody></table></div>' +
                '<div class="list-mobile">' +
                jadwalMendatang.map(listDistribusi).join('') + '</div>'
              : kosongHtml('Tidak ada jadwal', 'Belum ada tangki yang dijadwalkan berangkat.')) +
          '</section>' +
          '<section class="kartu jarak-atas"><h2 class="kartu-judul">Riwayat penyaluran</h2>' +
            '<p class="kartu-sub">' + riwayatSalur.length + ' catatan penyaluran.</p>' +
            (riwayatSalur.length
              ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
                '<th>ID</th><th>Dusun</th><th>Tanggal</th><th>Volume</th><th>Status</th><th>Aksi</th>' +
                '</tr></thead><tbody>' +
                riwayatSalur.map(function (d) { return barisDistribusi(d, false); }).join('') +
                '</tbody></table></div>' +
                '<div class="list-mobile">' +
                riwayatSalur.map(listDistribusi).join('') + '</div>'
              : kosongHtml('Belum ada catatan', 'Belum ada penyaluran tercatat.')) +
          '</section>' +
        '</div>' +
      '</div>';

    app.innerHTML = kerangka(user, 'distribusi', isi);
  }

  /* ---------------- Rekapitulasi ---------------- */

  function penyaluranRekap() {
    var user = penggunaAktif();
    return (user ? distribusiTerlihat(user) : db.distribusi)
      .filter(function (d) { return !d.status || d.status === 'Selesai'; })
      .filter(function (d) {
        var l = cariLaporan(d.laporanId);
        if (rekap.dari && d.tanggal < rekap.dari) return false;
        if (rekap.sampai && d.tanggal > rekap.sampai) return false;
        if (rekap.wilayah !== 'semua' && (!l || l.kabupaten !== rekap.wilayah)) return false;
        if (rekap.dusun !== 'semua' && (!l || (l.desa || l.wilayah) !== rekap.dusun)) return false;
        return true;
      })
      .sort(function (a, b) {
        if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
        return b.id - a.id;
      });
  }

  function tampilanRekap(user) {
    var selesai = penyaluranRekap();
    var airDisalurkan = selesai.reduce(function (t, d) {
      return t + (Number(d.volumeLiter) || 0);
    }, 0);
    var keluargaPenerima = selesai.reduce(function (t, d) {
      var l = cariLaporan(d.laporanId);
      return t + (l ? Number(l.keluarga) || 0 : 0);
    }, 0);

    var opsiWilayah = '<option value="semua"' +
      (rekap.wilayah === 'semua' ? ' selected' : '') + '>Semua kabupaten/kota</option>' +
      window.SIAGA.KABUPATEN.map(function (w) {
        return '<option value="' + esc(w) + '"' +
          (rekap.wilayah === w ? ' selected' : '') + '>' + esc(w) + '</option>';
      }).join('');
    var opsiDusun = '<option value="semua"' +
      (rekap.dusun === 'semua' ? ' selected' : '') + '>Semua desa/kelurahan</option>' +
      window.SIAGA.DESA_BALI.map(function (d) {
        return '<option value="' + esc(d) + '"' +
          (rekap.dusun === d ? ' selected' : '') + '>' + esc(d) + '</option>';
      }).join('');

    var baris = selesai.map(function (d) {
      var l = cariLaporan(d.laporanId);
      return '<tr><td class="id-laporan">' + esc(d.laporanId) + '</td>' +
        "<td>" + esc(l ? l.dusun : '-') + '<br><small>' + esc(l ? (l.desa || l.wilayah) : '') +
          '</small></td>' +
        '<td>' + fmtTanggalSingkat(d.tanggal) + '</td>' +
        '<td><b>' + fmtAngka(d.volumeLiter) + ' L</b></td>' +
        '<td>' + (l ? l.keluarga + ' keluarga' : '-') + '</td>' +
        '<td>' + badgeStatus('Selesai') + '</td></tr>';
    }).join('');
    var list = selesai.map(function (d) {
      var l = cariLaporan(d.laporanId);
      return '<a class="list-item" href="#/detail/' + esc(d.laporanId) + '">' +
        '<span class="utama"><span class="baris1">' + esc(l ? l.dusun : '-') +
          ' &middot; ' + fmtAngka(d.volumeLiter) + ' L</span><br>' +
        '<span class="baris2">' + esc(d.laporanId) + ' &middot; ' +
          fmtTanggalSingkat(d.tanggal) + ' &middot; ' +
          (l ? l.keluarga + ' keluarga' : '') + '</span></span>' +
        badgeStatus('Selesai') + '</a>';
    }).join('');


    var isi = kepalaHalaman(user.peran === 'admin' ? 'Ruang admin' : 'Ruang petugas',
        'Rekap penyaluran',
        'Hanya penyaluran berstatus Selesai yang dihitung' +
        (user.peran === 'petugas' ? ' untuk ' + user.kabupaten : ' se-Provinsi Bali') + '.',
        '<span class="tanpa-cetak" style="display:inline-flex;gap:10px;flex-wrap:wrap">' +
          '<button type="button" class="btn btn-garis" data-aksi="unduh-csv">' +
            ikon('unduh') + 'Unduh CSV</button>' +
          '<button type="button" class="btn btn-tinta" data-aksi="cetak">' +
            ikon('cetak') + 'Cetak rekap</button></span>') +
      '<section class="kartu tanpa-cetak"><h2 class="kartu-judul">Saring rekap</h2>' +
        '<div class="toolbar" style="margin-bottom:0">' +
          '<div class="field"><label for="rekap-dari">Dari tanggal</label>' +
            '<input id="rekap-dari" type="date" value="' + esc(rekap.dari) + '"></div>' +
          '<div class="field"><label for="rekap-sampai">Sampai tanggal</label>' +
            '<input id="rekap-sampai" type="date" value="' + esc(rekap.sampai) + '"></div>' +
          "<div class=\"field\"><label for=\"rekap-wilayah\">Kabupaten/kota</label>" +
            '<select id="rekap-wilayah">' + opsiWilayah + '</select></div>' +
          "<div class=\"field\"><label for=\"rekap-dusun\">Desa/kelurahan</label>" +
            '<select id="rekap-dusun">' + opsiDusun + '</select></div>' +
          '<button type="button" class="btn btn-primer" data-aksi="terapkan-rekap">' +
            'Terapkan saringan</button>' +
        '</div></section>' +
      '<div class="baris-kpi tiga jarak-atas">' +
        kartuKpi('Air disalurkan', fmtAngka(airDisalurkan) + ' <small>L</small>',
          deltaHtml(null, 'pada saringan ini')) +
        kartuKpi('Keluarga penerima', fmtAngka(keluargaPenerima),
          deltaHtml(null, 'keluarga terbantu')) +
        kartuKpi('Penyaluran selesai', fmtAngka(selesai.length),
          deltaHtml(null, 'catatan terealisasi')) +
      '</div>' +
      '<div class="duo-sama">' +
        "<section class=\"kartu\"><h2 class=\"kartu-judul\">Volume per desa</h2>" +
          '<p class="kartu-sub">Desa/kelurahan mana yang sudah menerima paling banyak.</p>' +
          grafikBatangPerDusun(selesai) + '</section>' +
        '<section class="kartu"><h2 class="kartu-judul">Penyaluran selesai</h2>' +
          '<p class="kartu-sub">' + selesai.length + ' catatan pada saringan ini (' +
            fmtTanggalSingkat(rekap.dari) + ' s.d. ' + fmtTanggalSingkat(rekap.sampai) +
            ').</p>' +
          (selesai.length
            ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
              '<th>ID</th><th>Dusun</th><th>Tanggal</th><th>Volume</th><th>Keluarga</th><th>Status</th>' +
              '</tr></thead><tbody>' + baris + '</tbody></table></div>' +
              '<div class="list-mobile">' + list + '</div>'
            : kosongHtml('Tidak ada catatan',
                'Belum ada penyaluran selesai pada rentang dan wilayah ini. ' +
                'Coba lebarkan rentang tanggalnya.')) +
          '<div class="catatan"><b>Tentang rekap</b><br>Jadwal yang belum ' +
            'terealisasi tidak ikut dihitung, supaya angka di laporan ke desa ' +
            'tidak mengada-ada.</div>' +
        '</section>' +
      '</div>';

    app.innerHTML = kerangka(user, 'rekapitulasi', isi);
  }

  /* ---------------- Admin: dasbor Bali & kelola pengguna ---------------- */

  function tampilanDasborAdmin(user) {
    var s = window.SIAGA.hitungStatistik(db);
    var acuan = tanggalAcuanSkor();
    var persenSelesai = s.total ? (s.selesai / s.total) * 100 : 0;
    var penggunaAktifCount = db.users.filter(function (u) {
      return u.aktif !== false;
    }).length;
    var hero = '<section class="hero-card">' +
      '<span class="hero-card-label">Air disalurkan se-Bali</span>' +
      '<span class="hero-card-angka">' + fmtAngka(s.airTercatat) +
        ' <small>liter</small></span>' +
      '<span class="hero-card-sub">' + fmtAngka(s.keluargaPenerima) +
        ' keluarga menerima dari ' + fmtAngka(s.penyaluranSelesai) +
        ' penyaluran selesai di 9 kabupaten/kota.</span>' +
      '<span class="hero-card-kaki"><span>Stok tangki ' +
        fmtAngka(db.stok.sisa) + ' L</span>' +
        '<a href="#/rekapitulasi">Lihat rekap ' + ikon('panah') + '</a></span>' +
      '</section>';
    var barisKab = window.SIAGA.KABUPATEN.map(function (kab) {
      var pk = s.perKabupaten[kab] || { total: 0, menunggu: 0, selesai: 0, airTercatat: 0 };
      return '<tr><td>' + esc(kab) + '</td><td><b>' + pk.total + '</b></td>' +
        '<td>' + pk.menunggu + '</td><td>' + pk.selesai + '</td>' +
        '<td><b>' + fmtAngka(pk.airTercatat) + ' L</b></td></tr>';
    }).join('');
    var terbaru = urutTerbaru(db.laporan).slice(0, 6);
    var isi = kepalaHalaman('Ruang admin', 'Dasbor Provinsi Bali',
        'Ringkasan semua kabupaten/kota sampai ' + fmtTanggal(acuan) +
        '. Verifikasi dan distribusi tetap tugas petugas wilayah.',
        '<a class="btn btn-garis" href="#/rekapitulasi">' + ikon('unduh') +
          'Rekap</a>' +
        '<a class="btn btn-primer" href="#/kelola-pengguna">' + ikon('plus') +
          'Kelola pengguna</a>') +
      '<div class="baris-kpi dengan-hero">' + hero +
        kartuKpi('Total laporan', fmtAngka(s.total),
          deltaHtml(null, 'di 9 kabupaten/kota')) +
        kartuKpi('Menunggu verifikasi', fmtAngka(s.menunggu),
          deltaHtml(null, 'di antrean petugas wilayah')) +
        kartuKpi('Pengguna aktif', fmtAngka(penggunaAktifCount),
          deltaHtml(null, Math.round(persenSelesai) + '% laporan selesai')) +
      '</div>' +
      '<div class="grid-grafik">' +
        '<section class="kartu"><div class="kepala-kartu"><div>' +
          '<h2 class="kartu-judul">Laporan masuk vs penyaluran</h2>' +
          '<p class="kartu-sub">Se-Bali, per hari, 7 hari terakhir.</p></div>' +
          '<span class="kebab" aria-hidden="true">' + ikon('kebab') + '</span></div>' +
          grafikBatangBerpasangan(db) + '</section>' +
        '<section class="kartu"><div class="kepala-kartu"><div>' +
          '<h2 class="kartu-judul">Penyelesaian laporan</h2>' +
          '<p class="kartu-sub">' + s.selesai + ' dari ' + s.total +
          ' laporan sudah selesai.</p></div>' +
          '<span class="kebab" aria-hidden="true">' + ikon('kebab') + '</span></div>' +
          grafikGauge(persenSelesai, 'laporan selesai') + '</section>' +
        '<section class="kartu"><div class="kepala-kartu"><div>' +
          '<h2 class="kartu-judul">Volume air disalurkan</h2>' +
          '<p class="kartu-sub">Liter per hari, 7 hari terakhir.</p></div>' +
          '<span class="kebab" aria-hidden="true">' + ikon('kebab') + '</span></div>' +
          grafikGarisAir(db) + '</section>' +
      '</div>' +
      '<div class="duo jarak-atas">' +
        '<section class="kartu"><h2 class="kartu-judul">Per kabupaten/kota</h2>' +
          '<p class="kartu-sub">Total, menunggu, selesai, dan air tersalurkan.</p>' +
          '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
          '<th>Wilayah</th><th>Total</th><th>Menunggu</th><th>Selesai</th><th>Air</th>' +
          '</tr></thead><tbody>' + barisKab + '</tbody></table></div>' +
          '<h2 class="kartu-judul jarak-atas">Laporan terbaru se-Bali</h2>' +
          tabelLaporan(terbaru, true, user) +
        '</section>' +
        '<div><section class="kartu"><h2 class="kartu-judul">Komposisi status</h2>' +
          '<p class="kartu-sub">Sebaran seluruh laporan Bali.</p>' +
          grafikDonat(db) + '</section>' +
          '<section class="kartu jarak-atas"><h2 class="kartu-judul">Akun terdaftar</h2>' +
          '<p class="kartu-sub">' + db.users.length + ' akun: ' +
            db.users.filter(function (u) { return u.peran === 'pelapor'; }).length +
            ' pelapor, ' +
            db.users.filter(function (u) { return u.peran === 'petugas'; }).length +
            ' petugas, ' +
            db.users.filter(function (u) { return u.peran === 'admin'; }).length +
            ' admin.</p>' +
          '<p class="jarak-atas"><a class="tautan-aksi" href="#/kelola-pengguna">' +
            'Buka kelola pengguna ' + ikon('panah') + '</a></p></section></div>' +
      '</div>';
    app.innerHTML = kerangka(user, 'dasbor', isi);
  }

  function penggunaTersaring() {
    return db.users.filter(function (u) {
      if (saringPengguna.peran !== 'semua' && u.peran !== saringPengguna.peran) {
        return false;
      }
      if (saringPengguna.kabupaten !== 'semua' &&
          u.kabupaten !== saringPengguna.kabupaten) return false;
      if (saringPengguna.kata) {
        var teks = (u.nama + ' ' + u.email + ' ' + (u.kabupaten || '') +
          ' ' + (u.desa || '') + ' ' + u.peran).toLowerCase();
        if (teks.indexOf(saringPengguna.kata.toLowerCase()) === -1) return false;
      }
      return true;
    });
  }

  function tampilanKelolaPengguna(user) {
    var daftar = penggunaTersaring();
    var edit = null;
    db.users.forEach(function (u) { if (u.id === editPenggunaId) edit = u; });
    var nilai = edit || { nama: '', email: '', telepon: '', peran: 'pelapor',
      kabupaten: 'Kab. Badung', desa: 'Desa Mengwi' };
    var opsiPeran = ['pelapor', 'petugas', 'admin'].map(function (r) {
      return '<option value="' + r + '"' + (nilai.peran === r ? ' selected' : '') +
        '>' + r + '</option>';
    }).join('');
    var baris = daftar.map(function (u) {
      return '<tr><td><b>' + esc(u.nama) + '</b><br><small class="mono">' +
          esc(u.email) + '</small></td>' +
        '<td>' + esc(u.peran) + '</td>' +
        '<td>' + esc(u.desa || '-') + '<br><small>' +
          esc(u.kabupaten || 'Provinsi Bali') + '</small></td>' +
        '<td>' + (u.aktif === false
          ? '<span class="badge badge-ditolak">Nonaktif</span>'
          : '<span class="badge badge-selesai">Aktif</span>') + '</td>' +
        '<td><span class="aksi-tabel">' +
          '<button type="button" data-aksi="admin-edit" data-id="' + u.id + '">Ubah</button>' +
          '<button type="button" data-aksi="admin-aktif" data-id="' + u.id + '">' +
            (u.aktif === false ? 'Aktifkan' : 'Nonaktifkan') + '</button>' +
          '<button type="button" data-aksi="admin-reset" data-id="' + u.id +
            '">Reset sandi</button>' +
        '</span></td></tr>';
    }).join('');
    var isi = kepalaHalaman('Ruang admin', 'Kelola pengguna',
        'Buat dan atur akun pelapor desa, petugas wilayah, dan admin. ' +
        'Akun nonaktif tidak bisa masuk.') +
      '<div class="duo-balik">' +
        '<section class="kartu"><h2 class="kartu-judul">' +
          (edit ? 'Ubah pengguna' : 'Tambah pengguna') + '</h2>' +
          '<p class="kartu-sub">' + (edit
            ? 'Email tidak diubah. Isi kata sandi hanya untuk reset.'
            : 'Kata sandi awal minimal 8 karakter, sampaikan ke pemilik akun.') +
          '</p>' +
          '<div class="galat" id="galat-pengguna"></div>' +
          '<form id="form-pengguna" novalidate><div class="form-grid">' +
            '<div class="field"><label for="pengguna-nama">Nama</label>' +
              '<input id="pengguna-nama" type="text" value="' + esc(nilai.nama) + '" required></div>' +
            '<div class="field"><label for="pengguna-email">Email</label>' +
              '<input id="pengguna-email" type="email" value="' + esc(nilai.email) + '"' +
              (edit ? ' readonly' : ' required') + '></div>' +
            '<div class="field"><label for="pengguna-telepon">Telepon</label>' +
              '<input id="pengguna-telepon" type="tel" value="' +
              esc(nilai.telepon || '') + '"></div>' +
            '<div class="field"><label for="pengguna-peran">Peran</label>' +
              '<select id="pengguna-peran">' + opsiPeran + '</select></div>' +
            '<div class="field"><label for="pengguna-kabupaten">Kabupaten/kota</label>' +
              '<select id="pengguna-kabupaten">' +
              opsiSelect(window.SIAGA.KABUPATEN, nilai.kabupaten) + '</select></div>' +
            '<div class="field"><label for="pengguna-desa">Desa/kelurahan</label>' +
              '<select id="pengguna-desa">' +
              opsiSelect(window.SIAGA.DESA_BALI, nilai.desa) + '</select>' +
              '<div class="bantuan">Wajib untuk pelapor; petugas/admin boleh abaikan.</div></div>' +
          '</div>' +
          fieldKataSandi('pengguna-sandi',
            edit ? 'Kata sandi baru (boleh kosong)' : 'Kata sandi awal',
            edit ? 'Kosongkan bila tidak direset' : 'Minimal 8 karakter',
            'new-password') +
          '<div class="aksi-dua">' +
            (edit ? '<button type="button" class="btn btn-garis" ' +
              'data-aksi="admin-batal-edit">Batal ubah</button>' : '') +
            '<button type="submit" class="btn btn-primer">' +
              (edit ? 'Simpan perubahan' : 'Buat akun') + '</button>' +
          '</div></form></section>' +
        '<section class="kartu"><h2 class="kartu-judul">Semua pengguna</h2>' +
          '<p class="kartu-sub">' + daftar.length + ' dari ' + db.users.length +
          ' akun tampil.</p>' +
          '<div class="toolbar tanpa-cetak">' +
            '<div class="field tumbuh"><label class="sr-saja" for="cari-pengguna">Cari pengguna</label>' +
              '<input id="cari-pengguna" type="search" placeholder="Cari nama, email, desa..." value="' +
              esc(saringPengguna.kata) + '"></div>' +
            '<div class="field"><label class="sr-saja" for="saring-peran">Peran</label>' +
              '<select id="saring-peran">' +
                '<option value="semua"' + (saringPengguna.peran === 'semua' ? ' selected' : '') + '>Semua peran</option>' +
                ['pelapor', 'petugas', 'admin'].map(function (r) {
                  return '<option value="' + r + '"' +
                    (saringPengguna.peran === r ? ' selected' : '') + '>' + r + '</option>';
                }).join('') + '</select></div>' +
            '<div class="field"><label class="sr-saja" for="saring-kabupaten-pengguna">Wilayah</label>' +
              '<select id="saring-kabupaten-pengguna">' +
                '<option value="semua"' + (saringPengguna.kabupaten === 'semua' ? ' selected' : '') + '>Semua wilayah</option>' +
                opsiSelect(window.SIAGA.KABUPATEN, saringPengguna.kabupaten) +
              '</select></div>' +
          '</div>' +
          (daftar.length
            ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
              '<th>Pengguna</th><th>Peran</th><th>Wilayah</th><th>Status</th><th>Aksi</th>' +
              '</tr></thead><tbody>' + baris + '</tbody></table></div>'
            : kosongHtml('Tidak ada pengguna', 'Tidak ada akun yang cocok dengan saringan.')) +
        '</section>' +
      '</div>';
    app.innerHTML = kerangka(user, 'kelola-pengguna', isi);
  }

  function tampilanTidakDitemukan(user) {
    var isi = kepalaHalaman('Siaga Air', 'Halaman tidak ditemukan',
      'Alamat itu tidak ditemukan. Mungkin tautannya salah ketik.') +
      '<section class="kartu">' +
      kosongHtml('Halaman tidak ditemukan',
        'Kembali ke halaman utama dan lanjut dari sana.',
        '<a class="btn btn-primer" href="' +
          (user && user.peran === 'pelapor' ? '#/laporan-saya' : '#/dasbor') +
          '">Kembali ke halaman utama</a>') + '</section>';
    app.innerHTML = user ? kerangka(user, '', isi)
      : '<div class="auth"><section class="auth-panel"><div class="auth-form">' +
        isi + '</div></section></div>';
  }

  /* ---------------- Aksi data ---------------- */

  function setujuiLaporan(id) {
    var laporan = cariLaporan(id);
    if (!laporan) return;
    if (modeApi) {
      return apiFetch('api/laporan.php', {
        method: 'PATCH', body: { id: id, status: 'Disetujui' }
      }).then(segarkanDariServer).then(function () {
        return infoDialog('Laporan disetujui',
          'Laporan ' + id + ' dari ' + laporan.dusun + ', ' + laporan.wilayah +
          ' telah disetujui di database. Warga menerima notifikasi dan ' +
          'laporan masuk antrean distribusi.');
      }).then(function () {
        if (location.hash.indexOf('#/verifikasi') === 0) location.hash = '#/verifikasi';
        else render();
      }).catch(function (e) { toast(e.message); });
    }
    laporan.status = 'Disetujui';
    tambahRiwayat(id, 'Laporan disetujui', 'Data kebutuhan terverifikasi.');
    tambahNotifikasi(laporan.emailPelapor, id, 'Laporan disetujui',
      id + ' lolos verifikasi dan masuk antrean penjadwalan tangki.');
    simpanDb(db);
    infoDialog('Laporan disetujui',
      'Laporan ' + id + ' dari ' + laporan.dusun + ', ' + laporan.wilayah +
      ' telah disetujui. Warga menerima notifikasi dan laporan masuk antrean distribusi.')
      .then(function () {
        if (location.hash.indexOf('#/verifikasi') === 0) location.hash = '#/verifikasi';
        else render();
      });
  }

  function tolakLaporan(id) {
    var laporan = cariLaporan(id);
    if (!laporan) return;
    var inputAlasan = document.getElementById('alasan-penolakan');
    if (!inputAlasan) {
      toast('Isi alasan penolakan terlebih dahulu.');
      location.hash = '#/verifikasi/' + id;
      return;
    }
    var alasan = inputAlasan.value.trim();
    if (!alasan) {
      infoDialog('Alasan penolakan diperlukan',
        'Warga berhak tahu kenapa laporannya ditolak. Tuliskan alasannya pada ' +
        'kolom "Alasan penolakan" sebelum menolak laporan ' + id + '.');
      inputAlasan.focus();
      return;
    }
    if (modeApi) {
      return apiFetch('api/laporan.php', {
        method: 'PATCH', body: { id: id, status: 'Ditolak', alasan: alasan }
      }).then(segarkanDariServer).then(function () {
        return infoDialog('Laporan ditolak',
          'Laporan ' + id + ' dari ' + laporan.dusun + ', ' + laporan.wilayah +
          ' telah ditolak. Alasan yang dicatat: ' + alasan);
      }).then(function () { location.hash = '#/verifikasi'; })
        .catch(function (e) { toast(e.message); });
    }
    laporan.status = 'Ditolak';
    tambahRiwayat(id, 'Laporan ditolak', alasan);
    tambahNotifikasi(laporan.emailPelapor, id, 'Laporan ditolak',
      id + ' belum bisa disetujui. Alasan petugas: ' + alasan);
    simpanDb(db);
    infoDialog('Laporan ditolak',
      'Laporan ' + id + ' dari ' + laporan.dusun + ', ' + laporan.wilayah +
      ' telah ditolak. Alasan yang dicatat: ' + alasan)
      .then(function () { location.hash = '#/verifikasi'; });
  }

  function batalkanLaporan(user, id) {
    var laporan = cariLaporan(id);
    if (!laporan || laporan.status !== 'Menunggu') return;
    return konfirmasi('Batalkan laporan ' + id + '?',
      'Laporan ini akan ditandai Dibatalkan dan tidak lagi masuk antrean ' +
      'verifikasi. Kamu bisa membuat laporan baru kapan pun.',
      'Ya, batalkan').then(function (ya) {
        if (!ya) return;
        if (modeApi) {
          return apiFetch('api/laporan.php', {
            method: 'PATCH', body: { id: id, status: 'Dibatalkan' }
          }).then(segarkanDariServer).then(function () {
            toast('Laporan ' + id + ' dibatalkan.');
            if (location.hash.indexOf('#/detail') === 0) {
              location.hash = '#/laporan-saya';
            } else render();
          }).catch(function (e) { toast(e.message); });
        }
        laporan.status = 'Dibatalkan';
        tambahRiwayat(id, 'Laporan dibatalkan', 'Dibatalkan oleh pelapor.');
        simpanDb(db);
        toast('Laporan ' + id + ' dibatalkan.');
        if (location.hash.indexOf('#/detail') === 0) location.hash = '#/laporan-saya';
        else render();
      });
  }

  // Selesaikan satu catatan distribusi: stok berkurang, status & kabar warga.
  function selesaikanDistribusi(catatan) {
    var laporan = cariLaporan(catatan.laporanId);
    if (!laporan) return false;
    if (db.stok.sisa < catatan.volumeLiter) {
      toast('Stok tangki tidak cukup (' + fmtAngka(db.stok.sisa) +
        ' L tersisa). Isi ulang dulu.');
      return false;
    }
    catatan.status = 'Selesai';
    db.stok.sisa -= Number(catatan.volumeLiter) || 0;
    laporan.status = 'Selesai';
    tambahRiwayat(laporan.id, 'Penyaluran selesai',
      fmtAngka(catatan.volumeLiter) + ' liter air bersih disalurkan ke ' +
      laporan.dusun + ', ' + laporan.wilayah + '.');
    tambahNotifikasi(laporan.emailPelapor, laporan.id, 'Penyaluran selesai',
      laporan.id + ': ' + fmtAngka(catatan.volumeLiter) +
      ' liter air bersih sudah disalurkan ke ' + laporan.dusun + '.');
    return true;
  }

  function unduhCsv() {
    var selesai = penyaluranRekap();
    var baris = [['ID laporan', 'Tanggal penyaluran', 'Kabupaten/kota', 'Desa/kelurahan',
      'Dusun', 'Pelapor', 'Keluarga penerima', 'Volume (liter)', 'Petugas', 'Status']];
    selesai.forEach(function (d) {
      var l = cariLaporan(d.laporanId);
      baris.push([d.laporanId, d.tanggal, l ? l.kabupaten : '',
        l ? (l.desa || l.wilayah) : '', l ? l.dusun : '',
        l ? l.pelapor : '', l ? l.keluarga : '', d.volumeLiter, d.petugas, 'Selesai']);
    });
    var csv = baris.map(function (r) {
      return r.map(function (sel) {
        return '"' + String(sel).replace(/"/g, '""') + '"';
      }).join(';');
    }).join('\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var tautan = document.createElement('a');
    tautan.href = URL.createObjectURL(blob);
    tautan.download = 'rekap-penyaluran-siaga-air.csv';
    document.body.appendChild(tautan);
    tautan.click();
    tautan.remove();
    URL.revokeObjectURL(tautan.href);
    toast('CSV rekap (' + selesai.length + ' penyaluran) diunduh.');
  }

  /* ---------------- Penanganan formulir ---------------- */

  function tampilGalat(id, pesan) {
    var galat = document.getElementById(id);
    if (galat) {
      galat.textContent = pesan;
      galat.classList.add('tampil');
    }
  }

  function nilai(id) {
    var el = document.getElementById(id);
    return el ? String(el.value).trim() : '';
  }

  function tanganiMasuk() {
    var email = nilai('email').toLowerCase();
    var password = document.getElementById('password').value;
    if (!email || !password) {
      return tampilGalat('galat', 'Email dan kata sandi wajib diisi.');
    }
    if (modeApi) {
      return apiFetch('api/auth.php', {
        method: 'POST', body: { aksi: 'masuk', email: email, password: password }
      }).then(segarkanDariServer).then(function () {
        var user = penggunaApi;
        toast('Selamat datang, ' + user.nama + '.');
        location.hash = ruteAwal(user);
        render();
      }).catch(function (e) { tampilGalat('galat', e.message); });
    }
    var user = null;
    db.users.forEach(function (u) { if (u.email === email) user = u; });
    return sandiCocok(user, password).then(function (cocok) {
      if (!cocok) {
        tampilGalat('galat', 'Email atau kata sandi salah.');
        return;
      }
      if (user.aktif === false) {
        tampilGalat('galat', 'Akun ini dinonaktifkan admin. Hubungi admin Siaga Air.');
        return;
      }
      localStorage.setItem(KUNCI_SESI, user.email);
      toast('Selamat datang, ' + user.nama + '.');
      location.hash = ruteAwal(user);
    });
  }

  function tanganiPengguna(admin) {
    var nama = nilai('pengguna-nama');
    var email = nilai('pengguna-email').toLowerCase();
    var telepon = nilai('pengguna-telepon');
    var peran = nilai('pengguna-peran');
    var kabupaten = peran === 'admin' ? null : nilai('pengguna-kabupaten');
    var desa = peran === 'pelapor' ? nilai('pengguna-desa') : null;
    var sandiEl = document.getElementById('pengguna-sandi');
    var sandi = sandiEl ? sandiEl.value : '';
    if (!nama || !email) {
      return tampilGalat('galat-pengguna', 'Nama dan email wajib diisi.');
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return tampilGalat('galat-pengguna', 'Format email tidak valid.');
    }
    if (!editPenggunaId && sandi.length < 8) {
      return tampilGalat('galat-pengguna', 'Kata sandi awal minimal 8 karakter.');
    }
    if (editPenggunaId && sandi && sandi.length < 8) {
      return tampilGalat('galat-pengguna', 'Kata sandi baru minimal 8 karakter.');
    }
    if (modeApi) {
      var janji = editPenggunaId
        ? apiFetch('api/admin.php', { method: 'PUT', body: {
            id: editPenggunaId, nama: nama, telepon: telepon, peran: peran,
            kabupaten: kabupaten, desa: desa } }).then(function () {
            if (!sandi) return null;
            return apiFetch('api/admin.php', { method: 'PATCH', body: {
              aksi: 'reset_sandi', id: editPenggunaId, password_baru: sandi } });
          })
        : apiFetch('api/admin.php', { method: 'POST', body: {
            aksi: 'tambah', nama: nama, email: email, telepon: telepon,
            password: sandi, peran: peran, kabupaten: kabupaten, desa: desa } });
      return janji.then(segarkanDariServer).then(function () {
        toast(editPenggunaId ? 'Pengguna diperbarui di database.'
          : 'Akun ' + email + ' dibuat di database.');
        editPenggunaId = null;
        render();
      }).catch(function (e) { tampilGalat('galat-pengguna', e.message); });
    }
    if (editPenggunaId) {
      var target = null;
      db.users.forEach(function (u) { if (u.id === editPenggunaId) target = u; });
      if (!target) return tampilGalat('galat-pengguna', 'Pengguna tidak ditemukan.');
      if (target.id === admin.id && peran !== 'admin') {
        return tampilGalat('galat-pengguna',
          'Admin tidak bisa menurunkan peran akunnya sendiri.');
      }
      target.nama = nama; target.telepon = telepon; target.peran = peran;
      target.kabupaten = kabupaten; target.desa = desa;
      target.wilayah = desa ? desa + ', ' + kabupaten : (kabupaten || 'Provinsi Bali');
      editPenggunaId = null;
      var selesaiEdit = function () {
        simpanDb(db);
        toast('Pengguna diperbarui.');
        render();
      };
      if (sandi) {
        return hashSandi(sandi).then(function (h) {
          target.passwordHash = h;
          delete target.password;
          selesaiEdit();
        });
      }
      selesaiEdit();
      return;
    }
    if (db.users.some(function (u) { return u.email === email; })) {
      return tampilGalat('galat-pengguna', 'Email sudah terdaftar.');
    }
    var idBaru = db.users.reduce(function (maks, u) {
      return Math.max(maks, u.id);
    }, 0) + 1;
    return hashSandi(sandi).then(function (h) {
      db.users.push({ id: idBaru, nama: nama, email: email, passwordHash: h,
        peran: peran, telepon: telepon, kabupaten: kabupaten, desa: desa,
        aktif: true,
        wilayah: desa ? desa + ', ' + kabupaten : (kabupaten || 'Provinsi Bali') });
      simpanDb(db);
      toast('Akun ' + email + ' dibuat.');
      render();
    });
  }

  function adminUbahAktif(admin, id) {
    var target = null;
    db.users.forEach(function (u) { if (u.id === id) target = u; });
    if (!target) return;
    var aktifBaru = target.aktif === false;
    if (target.id === admin.id && !aktifBaru) {
      toast('Admin tidak bisa menonaktifkan akunnya sendiri.');
      return;
    }
    return konfirmasi(
      (aktifBaru ? 'Aktifkan ' : 'Nonaktifkan ') + target.email + '?',
      aktifBaru ? 'Akun ini bisa masuk lagi.'
        : 'Akun ini tidak bisa masuk sampai diaktifkan lagi oleh admin.',
      aktifBaru ? 'Ya, aktifkan' : 'Ya, nonaktifkan').then(function (ya) {
        if (!ya) return;
        if (modeApi) {
          return apiFetch('api/admin.php', { method: 'PATCH', body: {
            aksi: 'aktif', id: id, aktif: aktifBaru } })
            .then(segarkanDariServer).then(function () {
              toast('Status akun diperbarui di database.');
              render();
            }).catch(function (e) { toast(e.message); });
        }
        target.aktif = aktifBaru;
        simpanDb(db);
        toast('Status akun diperbarui.');
        render();
      });
  }

  function adminResetSandi(id) {
    var sandiEl = document.getElementById('pengguna-sandi');
    var sandi = sandiEl ? sandiEl.value : '';
    if (sandi.length < 8) {
      toast('Isi kata sandi baru (min. 8 karakter) di form pengguna dulu, lalu klik Reset sandi.');
      if (sandiEl) sandiEl.focus();
      return;
    }
    var target = null;
    db.users.forEach(function (u) { if (u.id === id) target = u; });
    if (!target) return;
    return konfirmasi('Reset kata sandi ' + target.email + '?',
      'Kata sandi lama tidak berlaku lagi. Sampaikan kata sandi baru ke pemilik akun.',
      'Ya, reset').then(function (ya) {
        if (!ya) return;
        if (modeApi) {
          return apiFetch('api/admin.php', { method: 'PATCH', body: {
            aksi: 'reset_sandi', id: id, password_baru: sandi } })
            .then(segarkanDariServer).then(function () {
              toast('Kata sandi direset di database.');
              render();
            }).catch(function (e) { toast(e.message); });
        }
        return hashSandi(sandi).then(function (h) {
          target.passwordHash = h;
          delete target.password;
          simpanDb(db);
          toast('Kata sandi direset.');
          render();
        });
      });
  }

  function tanganiFormLaporan(user, form) {
    var editId = form.getAttribute('data-edit-id');
    var namaPelapor = nilai('nama-pelapor');
    var dusun = nilai('dusun-laporan');
    var alamatWilayah = dusun + ', ' + user.desa + ', ' + user.kabupaten;
    var anggotaKeluarga = Number(nilai('anggota-keluarga'));
    var keluarga = Number(nilai('keluarga'));
    var kondisi = nilai('kondisi');
    var kebutuhan = Number(nilai('kebutuhan'));
    var deskripsi = nilai('deskripsi');

    if (!namaPelapor || !dusun || !deskripsi) {
      return tampilGalat('galat', 'Semua kolom wajib diisi.');
    }
    if (!kondisi) {
      return tampilGalat('galat', 'Pilih ketersediaan air saat ini terlebih dahulu.');
    }
    if (!(anggotaKeluarga >= 1) || !(keluarga >= 1) || !(kebutuhan >= 50)) {
      return tampilGalat('galat',
        'Anggota per keluarga dan jumlah keluarga terdampak minimal 1, ' +
        'perkiraan kebutuhan minimal 50 liter.');
    }

    // Kabupaten/desa terkunci dari akun pelapor, tidak dari isian form.
    var wilayah = user.desa;

    if (modeApi) {
      var muatan = {
        pelapor: namaPelapor, kabupaten: user.kabupaten, desa: user.desa,
        wilayah: wilayah, dusun: dusun,
        alamat_wilayah: alamatWilayah, anggota_keluarga: anggotaKeluarga,
        keluarga: keluarga, kebutuhan_liter: kebutuhan, kondisi: kondisi,
        deskripsi: deskripsi, kontak: namaPelapor,
        telepon: user.telepon || '', foto: fotoSementara
      };
      var janji = editId
        ? apiFetch('api/laporan.php', {
            method: 'PUT',
            body: Object.assign({ id: editId }, muatan)
          }).then(function () { return { id: editId }; })
        : apiFetch('api/laporan.php', { method: 'POST', body: muatan });
      return janji.then(function (hasil) {
        return segarkanDariServer().then(function () { return hasil; });
      }).then(function (hasil) {
        if (editId) {
          toast('Perubahan laporan ' + editId + ' tersimpan di database.');
          location.hash = '#/detail/' + editId;
        } else {
          return infoDialog('Laporan terkirim',
            'Laporan ' + hasil.id + ' sudah tercatat di database MySQL dan ' +
            'menunggu verifikasi petugas ' + user.kabupaten + '.')
            .then(function () { location.hash = '#/detail/' + hasil.id; });
        }
      }).catch(function (e) { tampilGalat('galat', e.message); });
    }

    if (editId) {
      var laporan = cariLaporan(editId);
      if (!laporan || laporan.status !== 'Menunggu' ||
          laporan.emailPelapor !== user.email) {
        toast('Laporan itu sudah tidak bisa diubah.');
        location.hash = '#/laporan-saya';
        return;
      }
      laporan.pelapor = namaPelapor;
      laporan.kontak = namaPelapor;
      laporan.alamatWilayah = alamatWilayah;
      laporan.kabupaten = user.kabupaten;
      laporan.desa = user.desa;
      laporan.wilayah = wilayah;
      laporan.dusun = dusun;
      laporan.anggotaKeluarga = anggotaKeluarga;
      laporan.keluarga = keluarga;
      laporan.kondisi = kondisi;
      laporan.kebutuhanLiter = kebutuhan;
      laporan.deskripsi = deskripsi;
      laporan.foto = fotoSementara;
      tambahRiwayat(editId, 'Laporan diperbarui',
        'Pelapor memperbaiki data laporan sebelum verifikasi.');
      if (!simpanDb(db)) return;
      toast('Perubahan laporan ' + editId + ' tersimpan.');
      location.hash = '#/detail/' + editId;
      return;
    }

    var id = 'SA-' + ('00' + db.nomorBerikutnya).slice(-3);
    db.nomorBerikutnya++;
    db.laporan.push({
      id: id, userId: user.id, pelapor: namaPelapor, emailPelapor: user.email,
      kabupaten: user.kabupaten, desa: user.desa,
      wilayah: wilayah, dusun: dusun, alamatWilayah: alamatWilayah,
      anggotaKeluarga: anggotaKeluarga, keluarga: keluarga,
      kebutuhanLiter: kebutuhan, kondisi: kondisi, deskripsi: deskripsi,
      kontak: namaPelapor, telepon: user.telepon || '',
      tanggal: hariIni(), status: 'Menunggu', foto: fotoSementara
    });
    tambahRiwayat(id, 'Laporan diterima', 'Pengajuan tercatat.');
    var petugasTujuan = petugasWilayah(user.kabupaten);
    if (petugasTujuan) {
      tambahNotifikasi(petugasTujuan.email, id, 'Laporan baru masuk',
        id + ' dari ' + dusun + ', ' + wilayah + ', ' + user.kabupaten +
        ' menunggu pemeriksaan.');
    }
    if (!simpanDb(db)) return;
    infoDialog('Laporan terkirim',
      'Laporan ' + id + ' sudah tercatat dan menunggu verifikasi. ' +
      'Kabar perubahannya akan muncul di lonceng notifikasi.')
      .then(function () { location.hash = '#/detail/' + id; });
  }

  function tanganiProfil(user) {
    var nama = nilai('profil-nama');
    var telepon = nilai('profil-telepon');
    if (!nama || !telepon) {
      return tampilGalat('galat-profil', 'Nama dan nomor telepon wajib diisi.');
    }
    if (!/^[0-9+\-\s]{9,16}$/.test(telepon)) {
      return tampilGalat('galat-profil', 'Nomor telepon sepertinya tidak valid.');
    }
    if (modeApi) {
      return apiFetch('api/auth.php', {
        method: 'POST', body: { aksi: 'profil', nama: nama, telepon: telepon }
      }).then(segarkanDariServer).then(function () {
        toast('Data diri tersimpan di database, ' + nama + '.');
        render();
      }).catch(function (e) { tampilGalat('galat-profil', e.message); });
    }
    user.nama = nama;
    user.telepon = telepon;
    simpanDb(db);
    toast('Data diri tersimpan, ' + nama + '.');
    render();
  }

  function tanganiGantiSandi(user) {
    var lama = document.getElementById('sandi-lama').value;
    var baru = document.getElementById('sandi-baru').value;
    var ulang = document.getElementById('sandi-ulang').value;
    if (baru.length < 8) {
      return tampilGalat('galat-sandi', 'Kata sandi baru minimal 8 karakter.');
    }
    if (baru === lama) {
      return tampilGalat('galat-sandi', 'Kata sandi baru sama dengan yang lama.');
    }
    if (baru !== ulang) {
      return tampilGalat('galat-sandi', 'Ulangi kata sandi baru tidak sama.');
    }
    if (modeApi) {
      return apiFetch('api/auth.php', {
        method: 'POST',
        body: { aksi: 'ganti_sandi', password_lama: lama, password_baru: baru }
      }).then(function () {
        toast('Kata sandi berhasil diganti.');
        render();
      }).catch(function (e) { tampilGalat('galat-sandi', e.message); });
    }
    return sandiCocok(user, lama).then(function (cocok) {
      if (!cocok) {
        return tampilGalat('galat-sandi', 'Kata sandi sekarang tidak cocok.');
      }
      return hashSandi(baru).then(function (h) {
        user.passwordHash = h;
        delete user.password;
        simpanDb(db);
        toast('Kata sandi berhasil diganti.');
        render();
      });
    });
  }

  function tanganiDistribusi() {
    var laporanId = nilai('laporan');
    var tanggal = nilai('tanggal') || hariIni();
    var volume = Number(nilai('volume'));
    var petugas = nilai('petugas') || (penggunaAktif() || {}).nama || 'Petugas BPBD';
    var statusPenyaluran = nilai('status-penyaluran');
    var laporan = cariLaporan(laporanId);
    if (!laporan || !(volume >= 50)) {
      return tampilGalat('galat', 'Pilih laporan dan isi volume minimal 50 liter.');
    }

    if (modeApi) {
      var muatanDistribusi = {
        laporan_id: laporanId, tanggal: tanggal, volume_liter: volume,
        petugas: petugas, status_penyaluran: statusPenyaluran
      };
      var janjiDistribusi = editDistribusiId
        ? apiFetch('api/distribusi.php', {
            method: 'PUT',
            body: Object.assign({ id: editDistribusiId }, muatanDistribusi)
          })
        : apiFetch('api/distribusi.php', {
            method: 'POST', body: muatanDistribusi
          });
      return janjiDistribusi.then(segarkanDariServer).then(function () {
        editDistribusiId = null;
        return infoDialog(
          statusPenyaluran === 'Terjadwal'
            ? 'Jadwal penyaluran dicatat' : 'Penyaluran dicatat',
          statusPenyaluran === 'Terjadwal'
            ? 'Tangki ' + fmtAngka(volume) + ' liter untuk ' + laporanId +
              ' dijadwalkan pada ' + fmtTanggal(tanggal) + ' di database.'
            : 'Penyaluran ' + laporanId + ' sebesar ' + fmtAngka(volume) +
              ' liter tercatat selesai di database. Sisa stok tangki ' +
              fmtAngka(db.stok.sisa) + ' liter.');
      }).then(function () { render(); })
        .catch(function (e) { tampilGalat('galat', e.message); });
    }

    var catatan = null;
    if (editDistribusiId) {
      db.distribusi.forEach(function (d) {
        if (d.id === editDistribusiId) catatan = d;
      });
    }
    if (!catatan) catatan = penyaluranTerjadwal(laporanId);

    var statusLama = catatan ? catatan.status : null;
    var volumeLama = catatan ? Number(catatan.volumeLiter) || 0 : 0;
    var deltaStok = 0; // positif = stok berkurang
    if (statusPenyaluran === 'Selesai' && statusLama !== 'Selesai') deltaStok = volume;
    else if (statusPenyaluran === 'Selesai' && statusLama === 'Selesai') {
      deltaStok = volume - volumeLama;
    } else if (statusPenyaluran !== 'Selesai' && statusLama === 'Selesai') {
      deltaStok = -volumeLama;
    }
    if (deltaStok > db.stok.sisa) {
      return tampilGalat('galat',
        'Stok tangki tidak cukup: sisa ' + fmtAngka(db.stok.sisa) +
        ' liter. Isi ulang tangki dulu atau kurangi volume.');
    }

    var baruDibuat = false;
    if (catatan) {
      catatan.laporanId = laporanId;
      catatan.tanggal = tanggal;
      catatan.volumeLiter = volume;
      catatan.petugas = petugas;
      catatan.status = statusPenyaluran;
    } else {
      var idBaru = db.distribusi.reduce(function (maks, d) {
        return Math.max(maks, d.id);
      }, 0) + 1;
      catatan = {
        id: idBaru, laporanId: laporanId, tanggal: tanggal,
        volumeLiter: volume, petugas: petugas, status: statusPenyaluran,
        catatan: statusPenyaluran === 'Terjadwal'
          ? 'Rencana penyaluran air bersih ke ' + laporan.dusun + '.'
          : 'Penyaluran air bersih ke ' + laporan.dusun + '.'
      };
      db.distribusi.push(catatan);
      baruDibuat = true;
    }
    db.stok.sisa = Math.min(db.stok.kapasitas, db.stok.sisa - deltaStok);
    editDistribusiId = null;

    if (statusPenyaluran === 'Selesai') {
      laporan.status = 'Selesai';
      if (statusLama !== 'Selesai') {
        tambahRiwayat(laporanId, 'Penyaluran selesai',
          fmtAngka(volume) + ' liter air bersih disalurkan ke ' +
          laporan.dusun + ', ' + laporan.wilayah + '.');
        tambahNotifikasi(laporan.emailPelapor, laporanId, 'Penyaluran selesai',
          laporanId + ': ' + fmtAngka(volume) +
          ' liter air bersih sudah disalurkan ke ' + laporan.dusun + '.');
      }
    } else {
      laporan.status = 'Ditangani';
      if (baruDibuat || statusLama !== 'Terjadwal') {
        tambahRiwayat(laporanId, 'Distribusi dijadwalkan',
          'Rencana penyaluran ' + fmtTanggalSingkat(tanggal) + '.');
        tambahNotifikasi(laporan.emailPelapor, laporanId, 'Penyaluran dijadwalkan',
          laporanId + ': tangki ' + fmtAngka(volume) + ' liter dijadwalkan ' +
          fmtTanggal(tanggal) + '. Siapkan jeriken di titik kumpul dusun.');
      }
    }
    simpanDb(db);
    infoDialog(
      statusPenyaluran === 'Terjadwal' ? 'Jadwal penyaluran dicatat' : 'Penyaluran dicatat',
      statusPenyaluran === 'Terjadwal'
        ? 'Tangki ' + fmtAngka(volume) + ' liter untuk ' + laporanId +
          ' dijadwalkan pada ' + fmtTanggal(tanggal) + '.'
        : 'Penyaluran ' + laporanId + ' sebesar ' + fmtAngka(volume) +
          ' liter tercatat selesai. Sisa stok tangki ' +
          fmtAngka(db.stok.sisa) + ' liter.')
      .then(function () { render(); });
  }

  function tanganiIsiStok() {
    var liter = Number(nilai('isi-stok-liter'));
    if (!(liter >= 50)) {
      toast('Isi jumlah pengisian minimal 50 liter.');
      return;
    }
    if (modeApi) {
      return apiFetch('api/distribusi.php', {
        method: 'POST', body: { aksi: 'isi_stok', volume_liter: liter }
      }).then(segarkanDariServer).then(function () {
        toast('Stok tangki sekarang ' + fmtAngka(db.stok.sisa) + ' liter.');
        render();
      }).catch(function (e) { toast(e.message); });
    }
    var sebelum = db.stok.sisa;
    db.stok.sisa = Math.min(db.stok.kapasitas, db.stok.sisa + liter);
    simpanDb(db);
    toast(db.stok.sisa === db.stok.kapasitas && sebelum + liter > db.stok.kapasitas
      ? 'Tangki penuh di ' + fmtAngka(db.stok.kapasitas) + ' liter.'
      : 'Stok tangki sekarang ' + fmtAngka(db.stok.sisa) + ' liter.');
    render();
  }

  /* ---------------- Kejadian (event delegation) ---------------- */

  function denganLoading(tombol, janji) {
    if (!janji || typeof janji.then !== 'function') return janji;
    if (tombol) {
      tombol.disabled = true;
      tombol.setAttribute('aria-busy', 'true');
    }
    return janji.then(function (hasil) {
      if (tombol && document.contains(tombol)) {
        tombol.disabled = false;
        tombol.removeAttribute('aria-busy');
      }
      return hasil;
    }, function (galat) {
      if (tombol && document.contains(tombol)) {
        tombol.disabled = false;
        tombol.removeAttribute('aria-busy');
      }
      throw galat;
    });
  }

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || !form.id) return;
    var user = penggunaAktif();
    e.preventDefault();
    var janji = null;
    if (form.id === 'form-masuk') janji = tanganiMasuk();
    else if (form.id === 'form-pengguna' && user) janji = tanganiPengguna(user);
    else if (form.id === 'form-laporan' && user) janji = tanganiFormLaporan(user, form);
    else if (form.id === 'form-profil' && user) janji = tanganiProfil(user);
    else if (form.id === 'form-sandi' && user) janji = tanganiGantiSandi(user);
    else if (form.id === 'form-distribusi') janji = tanganiDistribusi();
    else if (form.id === 'form-isi-stok') janji = tanganiIsiStok();
    denganLoading(form.querySelector('button[type="submit"]'), janji);
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el || !el.id) return;
    var user = penggunaAktif();
    if (el.id === 'cari-global' && user) {
      tampilHasilCari(user, el.value);
    } else if (el.id === 'cari-laporan-saya') {
      saringLaporanSaya.kata = el.value;
      var posisi = el.selectionStart;
      render();
      var baru = document.getElementById('cari-laporan-saya');
      if (baru) {
        baru.focus();
        try { baru.setSelectionRange(posisi, posisi); } catch (err) { /* abaikan */ }
      }
    } else if (el.id === 'cari-pengguna') {
      saringPengguna.kata = el.value;
      var posisiPengguna = el.selectionStart;
      render();
      var baruPengguna = document.getElementById('cari-pengguna');
      if (baruPengguna) {
        baruPengguna.focus();
        try { baruPengguna.setSelectionRange(posisiPengguna, posisiPengguna); }
        catch (err) { /* abaikan */ }
      }
    } else if (['anggota-keluarga', 'keluarga', 'liter-per-orang'].indexOf(el.id) !== -1) {
      perbaruiKalkulator(false);
    }
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el || !el.id) return;
    if (el.id === 'saring-peran') {
      saringPengguna.peran = el.value;
      render();
    } else if (el.id === 'saring-kabupaten-pengguna') {
      saringPengguna.kabupaten = el.value;
      render();
    } else if (el.id === 'pengguna-kabupaten') {
      var desaSelect = document.getElementById('pengguna-desa');
      var cocok = window.SIAGA.WILAYAH_BALI.filter(function (w) {
        return w.kabupaten === el.value;
      })[0];
      if (desaSelect && cocok) desaSelect.value = cocok.desa[0];
    } else if (el.id === 'saring-status') {
      saringLaporanSaya.status = el.value;
      render();
    } else if (el.id === 'urut-laporan') {
      saringLaporanSaya.urut = el.value;
      render();
    } else if (el.id === 'foto') {
      if (el.files && el.files[0]) prosesFoto(el.files[0]);
    } else if (el.id === 'laporan') {
      var l = cariLaporan(el.value);
      if (!l) return;
      var terjadwal = penyaluranTerjadwal(l.id);
      document.getElementById('tanggal').value =
        terjadwal ? terjadwal.tanggal : hariIni();
      document.getElementById('volume').value =
        terjadwal ? terjadwal.volumeLiter : l.kebutuhanLiter;
      document.getElementById('petugas').value =
        terjadwal ? terjadwal.petugas : (penggunaAktif() || {}).nama || 'Petugas BPBD';
      document.getElementById('status-penyaluran').value = 'Terjadwal';
    }
  });

  document.addEventListener('keydown', function (e) {
    var target = e.target;
    var sedangMengetik = target && (/INPUT|TEXTAREA|SELECT/.test(target.tagName || ''));
    if (e.key === '/' && !sedangMengetik) {
      var cari = document.getElementById('cari-global');
      if (cari) { e.preventDefault(); cari.focus(); }
    } else if (e.key === 'Escape') {
      panelNotifTerbuka = false;
      var wadah = document.getElementById('hasil-cari');
      if (wadah) wadah.innerHTML = '';
      if (penggunaAktif()) render();
    } else if (e.key === 'Enter' && target && target.id === 'cari-global') {
      var user = penggunaAktif();
      var hasil = user ? cariGlobal(user, target.value) : [];
      if (hasil.length) location.hash = '#/detail/' + hasil[0].id;
    } else if ((e.key === 'Enter' || e.key === ' ') && target &&
        target.getAttribute && target.getAttribute('data-aksi') === 'saring-kabupaten') {
      e.preventDefault();
      kabupatenDasbor = target.getAttribute('data-kabupaten') || null;
      render();
    }
  });

  document.addEventListener('click', function (e) {
    var tombol = e.target.closest ? e.target.closest('[data-aksi]') : null;

    // Klik di luar panel notifikasi / hasil cari menutupnya.
    if (!tombol && panelNotifTerbuka &&
        !(e.target.closest && e.target.closest('.panel-notif'))) {
      panelNotifTerbuka = false;
      render();
      return;
    }
    if (!tombol) {
      var wadah = document.getElementById('hasil-cari');
      if (wadah && !(e.target.closest && e.target.closest('.pencarian'))) {
        wadah.innerHTML = '';
      }
      return;
    }

    var aksi = tombol.getAttribute('data-aksi');
    var user = penggunaAktif();

    if (aksi === 'keluar') {
      panelNotifTerbuka = false;
      if (modeApi) {
        denganLoading(tombol, apiFetch('api/auth.php', {
          method: 'POST', body: { aksi: 'keluar' }
        }).catch(function (e) { toast(e.message); }).then(function () {
          penggunaApi = null;
          db = dbKosong();
          toast('Kamu sudah keluar.');
          location.hash = '#/masuk';
          render();
        }));
      } else {
        localStorage.removeItem(KUNCI_SESI);
        toast('Kamu sudah keluar.');
        location.hash = '#/masuk';
      }
    } else if (aksi === 'lihat-sandi') {
      var input = document.getElementById(tombol.getAttribute('data-target'));
      if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
        tombol.setAttribute('aria-label',
          input.type === 'password' ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi');
        input.focus();
      }
    } else if (aksi === 'lupa-sandi') {
      e.preventDefault();
      infoDialog('Lupa kata sandi',
        'Hubungi admin Siaga Air untuk reset kata sandi. Sebutkan email ' +
        'akun dan desa/kabupatenmu supaya admin bisa memastikan akun itu milikmu.');
    } else if (aksi === 'reset-data' && modeApi) {
      infoDialog('Data tersimpan di MySQL',
        'Saat ini terhubung ke MySQL di server, jadi data tidak bisa ' +
        'direset dari halaman ini.');
    } else if (aksi === 'reset-data') {
      konfirmasi('Reset data lokal?',
        'Semua akun terdaftar, laporan, foto, notifikasi, dan catatan penyaluran ' +
        'di browser ini akan dihapus dan diganti data contoh awal.',
        'Ya, reset').then(function (ya) {
          if (!ya) return;
          db = window.SIAGA.buatSeed();
          simpanDb(db);
          localStorage.removeItem(KUNCI_SESI);
          panelNotifTerbuka = false;
          saringLaporanSaya = { kata: '', status: 'semua', urut: 'terbaru' };
          saringVerifikasi = 'semua';
          modeLaporanSaya = 'tabel';
          modeVerifikasi = 'tabel';
          kabupatenDasbor = null;
          editDistribusiId = null;
          editPenggunaId = null;
          saringPengguna = { kata: '', peran: 'semua', kabupaten: 'semua' };
          rekap = { dari: '2026-11-20', sampai: '2026-12-09', wilayah: 'semua', dusun: 'semua' };
          toast('Data lokal sudah direset ke contoh awal Bali.');
          location.hash = '#/masuk';
          render();
        });
    } else if (aksi === 'ganti-tema') {
      aturTema(temaAktif() === 'gelap' ? 'terang' : 'gelap');
      render();
    } else if (aksi === 'atur-tema') {
      aturTema(tombol.getAttribute('data-tema'));
      render();
    } else if (aksi === 'panel-notif') {
      panelNotifTerbuka = !panelNotifTerbuka;
      render();
    } else if (aksi === 'tandai-semua-dibaca' && user) {
      if (modeApi) {
        denganLoading(tombol, apiFetch('api/notifikasi.php', {
          method: 'PATCH', body: { semua: true }
        }).then(segarkanDariServer).then(function () { render(); })
          .catch(function (e) { toast(e.message); }));
      } else {
        db.notifikasi.forEach(function (n) {
          if (n.email === user.email) n.dibaca = true;
        });
        simpanDb(db);
        render();
      }
    } else if (aksi === 'buka-notif') {
      var idNotif = Number(tombol.getAttribute('data-id'));
      panelNotifTerbuka = false;
      if (modeApi) {
        apiFetch('api/notifikasi.php', {
          method: 'PATCH', body: { id: idNotif }
        }).then(segarkanDariServer).then(function () { render(); })
          .catch(function (e) { toast(e.message); });
      } else {
        db.notifikasi.forEach(function (n) {
          if (n.id === idNotif) n.dibaca = true;
        });
        simpanDb(db);
        // Navigasi hash ditangani tautan; render ulang bila hash tidak berubah.
        setTimeout(render, 0);
      }
    } else if (aksi === 'setujui') {
      denganLoading(tombol, setujuiLaporan(tombol.getAttribute('data-id')));
    } else if (aksi === 'tolak') {
      denganLoading(tombol, tolakLaporan(tombol.getAttribute('data-id')));
    } else if (aksi === 'batalkan-laporan' && user) {
      denganLoading(tombol, batalkanLaporan(user, tombol.getAttribute('data-id')));
    } else if (aksi === 'pakai-estimasi') {
      var estimasi = perbaruiKalkulator(true);
      toast(estimasi >= 50
        ? 'Perkiraan kebutuhan diisi ' + fmtAngka(estimasi) + ' liter.'
        : 'Isi dulu anggota keluarga dan jumlah keluarga terdampak.');
    } else if (aksi === 'hapus-foto') {
      fotoSementara = null;
      var pratinjau = document.getElementById('pratinjau-foto');
      if (pratinjau) { pratinjau.hidden = true; pratinjau.removeAttribute('src'); }
      var inputFoto = document.getElementById('foto');
      if (inputFoto) inputFoto.value = '';
      tombol.remove();
      toast('Foto dihapus dari laporan.');
    } else if (aksi === 'saring-status-segmen') {
      saringLaporanSaya.status = tombol.getAttribute('data-nilai');
      render();
    } else if (aksi === 'mode-laporan-saya') {
      modeLaporanSaya = tombol.getAttribute('data-nilai');
      render();
    } else if (aksi === 'mode-verifikasi') {
      modeVerifikasi = tombol.getAttribute('data-nilai');
      render();
    } else if (aksi === 'saring-verifikasi') {
      saringVerifikasi = tombol.getAttribute('data-nilai');
      render();
    } else if (aksi === 'saring-kabupaten') {
      var kab = tombol.getAttribute('data-kabupaten');
      kabupatenDasbor = (!kab || kabupatenDasbor === kab) ? null : kab;
      render();
    } else if (aksi === 'admin-edit' && user) {
      editPenggunaId = Number(tombol.getAttribute('data-id'));
      render();
      window.scrollTo(0, 0);
    } else if (aksi === 'admin-batal-edit') {
      editPenggunaId = null;
      render();
    } else if (aksi === 'admin-aktif' && user) {
      denganLoading(tombol, adminUbahAktif(user, Number(tombol.getAttribute('data-id'))));
    } else if (aksi === 'admin-reset' && user) {
      denganLoading(tombol, adminResetSandi(Number(tombol.getAttribute('data-id'))));
    } else if (aksi === 'edit-distribusi') {
      editDistribusiId = Number(tombol.getAttribute('data-id'));
      render();
      window.scrollTo(0, 0);
    } else if (aksi === 'batal-edit-distribusi') {
      editDistribusiId = null;
      render();
    } else if (aksi === 'selesaikan-distribusi') {
      var idSelesai = Number(tombol.getAttribute('data-id'));
      var catatanSelesai = null;
      db.distribusi.forEach(function (d) {
        if (d.id === idSelesai) catatanSelesai = d;
      });
      if (!catatanSelesai) return;
      konfirmasi('Tandai penyaluran selesai?',
        'Tangki ' + fmtAngka(catatanSelesai.volumeLiter) + ' liter untuk ' +
        catatanSelesai.laporanId + ' dianggap sudah turun. Stok posko berkurang ' +
        'dan warga menerima notifikasi.',
        'Ya, sudah disalurkan').then(function (ya) {
          if (!ya) return;
          if (modeApi) {
            return apiFetch('api/distribusi.php', {
              method: 'PATCH', body: { id: idSelesai }
            }).then(segarkanDariServer).then(function () {
              toast('Penyaluran ' + catatanSelesai.laporanId +
                ' selesai. Sisa stok ' + fmtAngka(db.stok.sisa) + ' liter.');
              render();
            }).catch(function (e) { toast(e.message); });
          }
          if (selesaikanDistribusi(catatanSelesai)) {
            simpanDb(db);
            toast('Penyaluran ' + catatanSelesai.laporanId +
              ' selesai. Sisa stok ' + fmtAngka(db.stok.sisa) + ' liter.');
          }
          render();
        });
    } else if (aksi === 'hapus-distribusi') {
      var idHapus = Number(tombol.getAttribute('data-id'));
      var catatanHapus = null;
      db.distribusi.forEach(function (d) {
        if (d.id === idHapus) catatanHapus = d;
      });
      if (!catatanHapus) return;
      konfirmasi('Hapus catatan penyaluran?',
        'Catatan ' + catatanHapus.laporanId + ' sebesar ' +
        fmtAngka(catatanHapus.volumeLiter) + ' liter (' + catatanHapus.status +
        ') akan dihapus dari catatan' +
        (catatanHapus.status === 'Selesai'
          ? ' dan stok tangki dikembalikan' : '') + '.',
        'Ya, hapus').then(function (ya) {
          if (!ya) return;
          if (modeApi) {
            return apiFetch('api/distribusi.php', {
              method: 'DELETE', body: { id: idHapus }
            }).then(segarkanDariServer).then(function () {
              if (editDistribusiId === idHapus) editDistribusiId = null;
              toast('Catatan penyaluran dihapus dari database.');
              render();
            }).catch(function (e) { toast(e.message); });
          }
          if (catatanHapus.status === 'Selesai') {
            db.stok.sisa = Math.min(db.stok.kapasitas,
              db.stok.sisa + (Number(catatanHapus.volumeLiter) || 0));
          }
          db.distribusi = db.distribusi.filter(function (d) { return d.id !== idHapus; });
          var lap = cariLaporan(catatanHapus.laporanId);
          if (lap && (lap.status === 'Selesai' || lap.status === 'Ditangani')) {
            lap.status = penyaluranTerjadwal(lap.id) ? 'Ditangani' : 'Disetujui';
          }
          tambahRiwayat(catatanHapus.laporanId, 'Catatan penyaluran dihapus',
            'Petugas menghapus catatan ' + fmtAngka(catatanHapus.volumeLiter) +
            ' liter berstatus ' + catatanHapus.status + '.');
          if (editDistribusiId === idHapus) editDistribusiId = null;
          simpanDb(db);
          toast('Catatan penyaluran dihapus.');
          render();
        });
    } else if (aksi === 'terapkan-rekap') {
      var dari = nilai('rekap-dari');
      var sampai = nilai('rekap-sampai');
      if (dari && sampai && dari > sampai) {
        toast('Tanggal awal tidak boleh melewati tanggal akhir.');
        return;
      }
      rekap = {
        dari: dari, sampai: sampai,
        wilayah: nilai('rekap-wilayah'), dusun: nilai('rekap-dusun')
      };
      render();
    } else if (aksi === 'unduh-csv') {
      unduhCsv();
    } else if (aksi === 'cetak') {
      window.print();
    }
  });

  /* ---------------- Routing ---------------- */

  function render() {
    if (!modeTerdeteksi) return;
    var hash = location.hash || '#/masuk';
    var bagian = hash.replace(/^#\//, '').split('/');
    var rute = bagian[0] || 'masuk';
    var param = bagian[1] ? decodeURIComponent(bagian[1]) : null;
    var user = penggunaAktif();

    if (rute === 'masuk' || rute === 'daftar') {
      if (user) {
        location.hash = ruteAwal(user);
        return;
      }
      if (rute === 'masuk') tampilanMasuk(); else tampilanDaftar();
      window.scrollTo(0, 0);
      return;
    }

    if (!user) {
      location.hash = '#/masuk';
      return;
    }

    var rutePelapor = ['laporan-saya', 'buat-laporan', 'edit-laporan'];
    var rutePetugas = ['verifikasi', 'distribusi'];
    var ruteAdmin = ['kelola-pengguna'];
    if (user.peran === 'pelapor' &&
        (rutePetugas.indexOf(rute) !== -1 || ruteAdmin.indexOf(rute) !== -1 ||
         rute === 'dasbor' || rute === 'rekapitulasi')) {
      toast('Halaman itu bukan untuk pelapor.');
      location.hash = '#/laporan-saya';
      return;
    }
    if (user.peran === 'petugas' &&
        (rutePelapor.indexOf(rute) !== -1 || ruteAdmin.indexOf(rute) !== -1)) {
      toast(ruteAdmin.indexOf(rute) !== -1
        ? 'Halaman itu khusus admin.'
        : 'Halaman itu khusus pelapor. Petugas memantau dari dasbor.');
      location.hash = '#/dasbor';
      return;
    }
    if (user.peran === 'admin' &&
        (rutePelapor.indexOf(rute) !== -1 || rutePetugas.indexOf(rute) !== -1)) {
      toast('Admin tidak ikut verifikasi/distribusi. Itu tugas petugas wilayah.');
      location.hash = '#/dasbor';
      return;
    }

    switch (rute) {
      case 'laporan-saya': tampilanLaporanSaya(user); break;
      case 'buat-laporan': formLaporan(user, null); break;
      case 'edit-laporan': {
        var laporanEdit = cariLaporan(param);
        if (!laporanEdit || laporanEdit.emailPelapor !== user.email ||
            laporanEdit.status !== 'Menunggu') {
          toast('Laporan itu sudah tidak bisa diubah.');
          location.hash = '#/laporan-saya';
          return;
        }
        formLaporan(user, laporanEdit);
        break;
      }
      case 'detail': tampilanDetail(user, param); break;
      case 'profil': tampilanProfil(user); break;
      case 'bantuan': tampilanBantuan(user); break;
      case 'dasbor': tampilanDasbor(user); break;
      case 'verifikasi': tampilanVerifikasi(user, param); break;
      case 'distribusi': tampilanDistribusi(user, param); break;
      case 'rekapitulasi': tampilanRekap(user); break;
      case 'kelola-pengguna': tampilanKelolaPengguna(user); break;
      default: tampilanTidakDitemukan(user);
    }
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', function () {
    panelNotifTerbuka = false;
    render();
  });

  app.innerHTML = '<div class="auth"><section class="auth-panel">' +
    '<div class="auth-form"><p class="sub">Memuat Siaga Air...</p>' +
    '</div></section></div>';
  var janjiSiap = deteksiMode().then(function () {
    modeTerdeteksi = true;
    render();
    if (galatHealth) {
      toast('MySQL belum siap: ' + galatHealth +
        ' Sementara memakai mode demo lokal.');
    }
  });

  // Kait kecil untuk pengujian otomatis (tidak dipakai tampilan).
  window.SIAGA_APP = {
    render: render,
    siap: janjiSiap,
    modeApi: function () { return modeApi; },
    getDb: function () { return db; },
    cariGlobal: cariGlobal,
    penyaluranRekap: penyaluranRekap,
    saringDanUrutLaporan: saringDanUrutLaporan,
    kunciDb: KUNCI_DB
  };
})();
