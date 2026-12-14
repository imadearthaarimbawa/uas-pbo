/*
 * Siaga Air — aplikasi SPA vanilla (tanpa framework).
 * Routing memakai hash (#/masuk, #/laporan-saya, dst) supaya bisa
 * di-hosting di GitHub Pages. Data tersimpan di localStorage browser.
 * Label, placeholder, dan subtitle mengikuti desain Figma (UAS PBO).
 */
(function () {
  'use strict';

  // Versi kunci dinaikkan agar seed lama terganti seed sesuai desain.
  var KUNCI_DB = 'siaga_air_db_v2';
  var KUNCI_SESI = 'siaga_air_sesi_v1';
  var app = document.getElementById('app');

  /* ---------------- Penyimpanan (localStorage) ---------------- */

  function muatDb() {
    try {
      var mentah = localStorage.getItem(KUNCI_DB);
      if (mentah) {
        var db = JSON.parse(mentah);
        if (db && db.users && db.laporan && db.distribusi && db.riwayat) return db;
      }
    } catch (e) { /* data rusak -> buat ulang dari seed */ }
    var seed = window.SIAGA.buatSeed();
    simpanDb(seed);
    return seed;
  }

  function simpanDb(db) {
    localStorage.setItem(KUNCI_DB, JSON.stringify(db));
  }

  var db = muatDb();

  function sesiEmail() { return localStorage.getItem(KUNCI_SESI); }

  function penggunaAktif() {
    var email = sesiEmail();
    if (!email) return null;
    for (var i = 0; i < db.users.length; i++) {
      if (db.users[i].email === email) return db.users[i];
    }
    return null;
  }

  /* ---------------- Pembantu tampilan ---------------- */

  function esc(teks) {
    return String(teks == null ? '' : teks)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var NAMA_BULAN_SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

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

  function badgeStatus(status) {
    return '<span class="badge badge-' + status.toLowerCase() + '">' + esc(status) + '</span>';
  }

  function logoSvg(ukuran) {
    return '<svg width="' + ukuran + '" height="' + ukuran + '" viewBox="0 0 32 32" aria-hidden="true">' +
      '<path fill="#ffffff" d="M16 2C16 2 5 14 5 21a11 11 0 0 0 22 0C27 14 16 2 16 2z"/>' +
      '<path fill="#2f9be8" d="M16 9c0 0-6 6.6-6 10.5a6 6 0 0 0 12 0C22 15.6 16 9 16 9z"/></svg>';
  }

  function logo() {
    return '<span class="logo">' + logoSvg(30) +
      '<span class="logo-teks">Siaga<span>Air</span></span></span>';
  }

  var toastTimer = null;
  function toast(pesan) {
    var el = document.getElementById('toast');
    el.textContent = pesan;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3400);
  }

  // Dialog konfirmasi (OK + Batal) atau dialog info (satu tombol).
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
    var idBaru = db.riwayat.reduce(function (maks, r) { return Math.max(maks, r.id); }, 0) + 1;
    db.riwayat.push({
      id: idBaru, laporanId: laporanId, tanggal: hariIni(),
      judul: judul, keterangan: keterangan
    });
  }

  function urutTerbaru(daftar) {
    return daftar.slice().sort(function (a, b) {
      if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
      return a.id < b.id ? 1 : -1;
    });
  }

  // Tanggal acuan lama-menunggu: tanggal laporan terbaru di data,
  // supaya skor seed tetap persis desain (SA-027 baru diterima = 0 poin).
  function tanggalAcuanSkor() {
    var maks = null;
    db.laporan.forEach(function (l) {
      if (!maks || l.tanggal > maks) maks = l.tanggal;
    });
    return maks;
  }

  function skor(laporan) {
    return window.SIAGA.skorPrioritas(laporan, tanggalAcuanSkor());
  }

  /* ---------------- Kerangka (sidebar / header mobile) ---------------- */

  var MENU = {
    warga: [
      { rute: '#/laporan-saya', label: 'Laporan saya', kunci: 'laporan-saya' },
      { rute: '#/buat-laporan', label: '+ Buat laporan', kunci: 'buat-laporan' }
    ],
    petugas: [
      { rute: '#/dasbor', label: 'Dasbor', kunci: 'dasbor' },
      { rute: '#/verifikasi', label: 'Verifikasi', kunci: 'verifikasi' },
      { rute: '#/distribusi', label: 'Distribusi', kunci: 'distribusi' },
      { rute: '#/rekapitulasi', label: 'Rekapitulasi', kunci: 'rekapitulasi' }
    ]
  };

  function kerangka(user, menuAktif, isiHtml) {
    var menuHtml = MENU[user.peran].map(function (m) {
      return '<a href="' + m.rute + '"' + (m.kunci === menuAktif ? ' class="aktif"' : '') + '>' +
        esc(m.label) + '</a>';
    }).join('');

    return '<div class="kerangka">' +
      '<aside class="sidebar">' +
        '<div class="baris-atas">' + logo() +
          '<span class="chip chip-peran">' + (user.peran === 'petugas' ? 'PETUGAS' : 'WARGA') + '</span>' +
          '<button type="button" class="btn-keluar hanya-mobile" data-aksi="keluar">Keluar</button>' +
        '</div>' +
        '<div class="label-ruang">' + (user.peran === 'petugas' ? 'RUANG PETUGAS' : 'RUANG WARGA') + '</div>' +
        '<nav class="menu">' + menuHtml + '</nav>' +
        '<div class="kaki">' +
          '<div class="kartu-lokasi">' +
            '<div class="nama">' + esc(user.nama) + '</div>' +
            '<div class="lokasi">Desa Ban, Kubu, Karangasem, Bali</div>' +
          '</div>' +
          '<button type="button" class="btn-keluar" data-aksi="keluar">Keluar</button>' +
          '<button type="button" class="btn-reset" data-aksi="reset-data">Reset data demo</button>' +
        '</div>' +
      '</aside>' +
      '<main class="konten">' + isiHtml + '</main>' +
    '</div>';
  }

  function kepalaHalaman(overline, judul, sub, aksiHtml) {
    return '<div class="judul-baris"><div>' +
      '<div class="overline">' + esc(overline) + '</div>' +
      '<h1>' + esc(judul) + '</h1>' +
      (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') +
      '</div>' + (aksiHtml || '') + '</div>';
  }

  /* ---------------- Layar Masuk & Daftar ---------------- */

  function heroAuth() {
    return '<section class="auth-hero">' + logo() +
      '<div class="isi">' +
        '<span class="chip chip-outline">PORTAL BANTUAN AIR BERSIH</span>' +
        '<h1>Bantuan air bersih, lebih terkoordinasi.</h1>' +
        '<p class="pendukung">Laporkan kebutuhan air bersih saat kekeringan dan ikuti ' +
        'penanganannya, dari verifikasi hingga penyaluran.</p>' +
        '<div class="chip-baris">' +
          '<span class="chip chip-outline">Lapor</span>' +
          '<span class="chip chip-outline">Verifikasi</span>' +
          '<span class="chip chip-outline">Distribusi</span>' +
        '</div>' +
      '</div>' +
      '<div class="kaki">Sistem Informasi dan Aksi Gerak Air Bersih</div>' +
    '</section>';
  }

  function hintDemo() {
    return '<div class="demo-hint"><b>Akun demo</b> (klik untuk mengisi otomatis):<br>' +
      'Warga: <code>warga@siagaair.id</code> / <code>warga123</code><br>' +
      'Petugas: <code>petugas@siagaair.id</code> / <code>petugas123</code>' +
      '<div class="demo-tombol">' +
        '<button type="button" class="btn btn-garis btn-kecil" data-aksi="isi-demo" data-peran="warga">Isi akun warga</button>' +
        '<button type="button" class="btn btn-garis btn-kecil" data-aksi="isi-demo" data-peran="petugas">Isi akun petugas</button>' +
        '<button type="button" class="btn btn-garis btn-kecil" data-aksi="reset-data">Reset data demo</button>' +
      '</div></div>';
  }

  function fieldKataSandi(id, label, placeholder, autocomplete) {
    return '<div class="field"><label for="' + id + '">' + label + '</label>' +
      '<div class="field-sandi">' +
        '<input id="' + id + '" name="' + id + '" type="password" autocomplete="' +
          autocomplete + '" placeholder="' + placeholder + '" required>' +
        '<button type="button" class="btn-mata" data-aksi="lihat-sandi" data-target="' + id +
          '" aria-label="Tampilkan kata sandi" title="Tampilkan kata sandi">&#128065;</button>' +
      '</div></div>';
  }

  function tampilanMasuk() {
    app.innerHTML = '<div class="auth">' + heroAuth() +
      '<section class="auth-panel"><div class="auth-form">' +
        '<div class="overline">AKSES AKUN</div>' +
        '<h2>Masuk ke Siaga Air</h2>' +
        '<p class="sub">Akses laporan kebutuhan air bersih dan pantau status penanganannya.</p>' +
        '<div class="galat" id="galat"></div>' +
        '<form id="form-masuk" novalidate>' +
          '<div class="field"><label for="email">Email</label>' +
            '<input id="email" name="email" type="email" autocomplete="email" placeholder="nama@contoh.com" required></div>' +
          fieldKataSandi('password', 'Kata sandi', 'Masukkan kata sandi', 'current-password') +
          '<div class="tautan-baris">' +
            '<a href="#" data-aksi="isi-demo" data-peran="petugas">Masuk sebagai petugas</a>' +
            '<a href="#" data-aksi="lupa-sandi">Lupa kata sandi?</a>' +
          '</div>' +
          '<button type="submit" class="btn btn-primer">Masuk &rarr;</button>' +
        '</form>' +
        '<p class="alih">Belum punya akun warga? <a href="#/daftar">Daftar di sini</a></p>' +
        hintDemo() +
      '</div></section></div>';

    document.getElementById('form-masuk').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = document.getElementById('email').value.trim().toLowerCase();
      var password = document.getElementById('password').value;
      var galat = document.getElementById('galat');
      var user = null;
      db.users.forEach(function (u) { if (u.email === email) user = u; });
      if (!user || user.password !== password) {
        galat.textContent = 'Email atau kata sandi salah. Coba akun demo di bawah ini.';
        galat.classList.add('tampil');
        return;
      }
      localStorage.setItem(KUNCI_SESI, user.email);
      toast('Selamat datang, ' + user.nama + '.');
      location.hash = user.peran === 'petugas' ? '#/dasbor' : '#/laporan-saya';
    });
  }

  function tampilanDaftar() {
    app.innerHTML = '<div class="auth">' + heroAuth() +
      '<section class="auth-panel"><div class="auth-form">' +
        '<div class="overline">REGISTRASI WARGA</div>' +
        '<h2>Daftar akun warga</h2>' +
        '<p class="sub">Buat akun untuk melapor dan memantau status bantuan air bersih.</p>' +
        '<div class="galat" id="galat"></div>' +
        '<form id="form-daftar" novalidate>' +
          '<div class="field"><label for="nama">Nama lengkap</label>' +
            '<input id="nama" name="nama" type="text" autocomplete="name" placeholder="Nama sesuai identitas" required></div>' +
          '<div class="field"><label for="email">Email</label>' +
            '<input id="email" name="email" type="email" autocomplete="email" placeholder="nama@contoh.com" required></div>' +
          '<div class="field"><label for="telepon">Nomor telepon</label>' +
            '<input id="telepon" name="telepon" type="tel" autocomplete="tel" placeholder="Contoh: 08xxxxxxxxxx" required></div>' +
          fieldKataSandi('password', 'Kata sandi', 'Buat kata sandi', 'new-password') +
          fieldKataSandi('konfirmasi', 'Konfirmasi kata sandi', 'Ulangi kata sandi', 'new-password') +
          '<button type="submit" class="btn btn-primer">Buat akun &rarr;</button>' +
        '</form>' +
        '<p class="alih">Sudah punya akun? <a href="#/masuk">Masuk</a></p>' +
      '</div></section></div>';

    document.getElementById('form-daftar').addEventListener('submit', function (e) {
      e.preventDefault();
      var nama = document.getElementById('nama').value.trim();
      var email = document.getElementById('email').value.trim().toLowerCase();
      var telepon = document.getElementById('telepon').value.trim();
      var password = document.getElementById('password').value;
      var konfirmasi = document.getElementById('konfirmasi').value;
      var galat = document.getElementById('galat');
      function gagal(pesan) { galat.textContent = pesan; galat.classList.add('tampil'); }

      if (!nama || !email || !telepon) return gagal('Nama, email, dan nomor telepon wajib diisi.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return gagal('Format email tidak valid.');
      if (password.length < 6) return gagal('Kata sandi minimal 6 karakter.');
      if (password !== konfirmasi) return gagal('Konfirmasi kata sandi tidak sama.');
      if (db.users.some(function (u) { return u.email === email; })) {
        return gagal('Email sudah terdaftar. Silakan masuk.');
      }

      var idBaru = db.users.reduce(function (maks, u) { return Math.max(maks, u.id); }, 0) + 1;
      db.users.push({
        id: idBaru, nama: nama, email: email, password: password,
        peran: 'warga', telepon: telepon, wilayah: 'Desa Ban'
      });
      simpanDb(db);
      localStorage.setItem(KUNCI_SESI, email);
      toast('Akun berhasil dibuat. Selamat datang, ' + nama + '.');
      location.hash = '#/laporan-saya';
    });
  }

  /* ---------------- Komponen tabel laporan ---------------- */

  function tabelLaporan(daftar, tampilWilayah) {
    if (!daftar.length) {
      return '<div class="kosong"><span class="ikon">&#128167;</span>Belum ada laporan.</div>';
    }
    var baris = daftar.map(function (l) {
      return '<tr>' +
        '<td class="id-laporan">' + esc(l.id) + '</td>' +
        (tampilWilayah ? '<td>' + esc(l.wilayah) + '</td>' : '') +
        '<td>' + fmtTanggalSingkat(l.tanggal) + '</td>' +
        '<td>' + fmtAngka(l.kebutuhanLiter) + ' L &middot; ' + l.keluarga + ' keluarga</td>' +
        '<td>' + badgeStatus(l.status) + '</td>' +
        '<td><a href="#/detail/' + esc(l.id) + '">Rincian</a></td>' +
      '</tr>';
    }).join('');

    var list = daftar.map(function (l) {
      return '<a class="list-item" href="#/detail/' + esc(l.id) + '">' +
        '<span class="utama">' +
          '<span class="baris1">' + esc(l.id) + ' &middot; ' + fmtAngka(l.kebutuhanLiter) + ' L</span><br>' +
          '<span class="baris2">' + fmtTanggalSingkat(l.tanggal) + ' &middot; ' + l.keluarga + ' keluarga</span>' +
        '</span>' + badgeStatus(l.status) + '<span class="chevron">&rsaquo;</span></a>';
    }).join('');

    return '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
      '<th>ID laporan</th>' + (tampilWilayah ? '<th>Wilayah</th>' : '') +
      '<th>Tanggal</th><th>Kebutuhan</th><th>Status</th><th>Rincian</th>' +
      '</tr></thead><tbody>' + baris + '</tbody></table></div>' +
      '<div class="list-mobile">' + list + '</div>';
  }

  /* ---------------- Layar warga ---------------- */

  function tampilanLaporanSaya(user) {
    var milikSaya = urutTerbaru(db.laporan.filter(function (l) {
      return l.emailPelapor === user.email;
    }));

    var dalamPenanganan = milikSaya.filter(function (l) {
      return l.status === 'Ditangani';
    })[0];
    var highlight = '';
    if (dalamPenanganan) {
      var terjadwal = penyaluranTerjadwal(dalamPenanganan.id);
      highlight = '<a class="kartu kartu-highlight" href="#/detail/' + esc(dalamPenanganan.id) + '">' +
        '<div class="highlight-judul">Bantuan dalam penanganan</div>' +
        '<div class="highlight-teks">' + esc(dalamPenanganan.id) + ' &middot; ' +
          (terjadwal
            ? 'Penyaluran dijadwalkan ' + fmtTanggalSingkat(terjadwal.tanggal) + '.'
            : 'Sedang ditangani petugas.') +
        '</div></a>';
    }

    var isi = kepalaHalaman('RUANG WARGA / DATA SIMULASI', 'Laporan saya',
        'Ajukan kebutuhan air bersih dan pantau laporan milik Anda.',
        '<a class="btn btn-primer" href="#/buat-laporan">+ Buat laporan</a>') +
      highlight +
      '<section class="kartu">' +
        '<h2 class="kartu-judul">Riwayat laporan</h2>' +
        '<p class="kartu-sub">' + milikSaya.length + ' laporan terkirim dari akun ini.</p>' +
        tabelLaporan(milikSaya, true) +
      '</section>';

    app.innerHTML = kerangka(user, 'laporan-saya', isi);
  }

  function opsiSelect(daftar, terpilih) {
    return daftar.map(function (o) {
      return '<option value="' + esc(o) + '"' + (o === terpilih ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('');
  }

  function tampilanBuatLaporan(user) {
    var opsiKondisi = '<option value="" selected>Pilih kondisi</option>' +
      opsiSelect(window.SIAGA.KONDISI_SUMBER_AIR, null);

    var isi = kepalaHalaman('RUANG WARGA / PELAPORAN', 'Buat laporan',
        'Isi data agar petugas dapat menilai kebutuhan air di wilayah Anda.') +
      '<div class="duo"><section class="kartu">' +
        '<h2 class="kartu-judul">Data kebutuhan air</h2>' +
        '<p class="kartu-sub">Semua kolom wajib diisi.</p>' +
        '<div class="galat" id="galat"></div>' +
        '<form id="form-laporan" novalidate><div class="form-grid">' +
          '<div class="field"><label for="nama-pelapor">Nama pelapor</label>' +
            '<input id="nama-pelapor" name="nama-pelapor" type="text" autocomplete="name" ' +
              'placeholder="Masukkan nama lengkap" value="' + esc(user.nama) + '" required></div>' +
          '<div class="field"><label for="alamat-wilayah">Alamat wilayah</label>' +
            '<input id="alamat-wilayah" name="alamat-wilayah" type="text" ' +
              'placeholder="Masukkan dusun dan desa" required></div>' +
          '<div class="field"><label for="anggota-keluarga">Anggota keluarga</label>' +
            '<input id="anggota-keluarga" name="anggota-keluarga" type="number" min="1" max="99" ' +
              'placeholder="Contoh: 4 orang" required></div>' +
          '<div class="field"><label for="keluarga">Jumlah keluarga terdampak</label>' +
            '<input id="keluarga" name="keluarga" type="number" min="1" max="999" ' +
              'placeholder="Contoh: 1 keluarga" required></div>' +
          '<div class="field"><label for="kondisi">Ketersediaan air saat ini</label>' +
            '<select id="kondisi" name="kondisi" required>' + opsiKondisi + '</select></div>' +
          '<div class="field"><label for="kebutuhan">Perkiraan kebutuhan (liter)</label>' +
            '<input id="kebutuhan" name="kebutuhan" type="number" min="50" step="50" ' +
              'placeholder="Contoh: 400" required></div>' +
          '<div class="field lebar-penuh"><label for="deskripsi">Keterangan tambahan</label>' +
            '<textarea id="deskripsi" name="deskripsi" rows="4" ' +
              'placeholder="Jelaskan situasi dan kebutuhan khusus" required></textarea></div>' +
        '</div>' +
        '<button type="submit" class="btn btn-primer btn-lebar-mobile">Kirim laporan</button>' +
        '</form></section>' +
        '<aside class="kartu tips">' +
          '<h2 class="kartu-judul">Sebelum mengirim</h2>' +
          '<div class="tips-item"><b>Lokasi yang jelas</b>' +
            '<p>Cantumkan nama dusun, desa, dan alamat yang bisa diperiksa petugas.</p></div>' +
          '<div class="tips-item"><b>Tambahkan kondisi khusus</b>' +
            '<p>Sebutkan bila ada warga rentan atau sumber air tidak tersedia.</p></div>' +
        '</aside></div>';

    app.innerHTML = kerangka(user, 'buat-laporan', isi);

    document.getElementById('form-laporan').addEventListener('submit', function (e) {
      e.preventDefault();
      var ambil = function (id) { return document.getElementById(id).value.trim(); };
      var galat = document.getElementById('galat');
      function gagal(pesan) { galat.textContent = pesan; galat.classList.add('tampil'); }

      var namaPelapor = ambil('nama-pelapor');
      var alamatWilayah = ambil('alamat-wilayah');
      var anggotaKeluarga = Number(ambil('anggota-keluarga'));
      var keluarga = Number(ambil('keluarga'));
      var kondisi = ambil('kondisi');
      var kebutuhan = Number(ambil('kebutuhan'));
      var deskripsi = ambil('deskripsi');

      if (!namaPelapor || !alamatWilayah || !deskripsi) {
        return gagal('Semua kolom wajib diisi.');
      }
      if (!kondisi) return gagal('Pilih ketersediaan air saat ini terlebih dahulu.');
      if (!(anggotaKeluarga >= 1) || !(keluarga >= 1) || !(kebutuhan >= 50)) {
        return gagal('Anggota keluarga dan jumlah keluarga terdampak minimal 1, ' +
          'perkiraan kebutuhan minimal 50 liter.');
      }

      // Wilayah dikenali dari nama desa pada alamat, dusun dari bagian pertamanya.
      var wilayah = alamatWilayah;
      window.SIAGA.WILAYAH.forEach(function (w) {
        if (alamatWilayah.toLowerCase().indexOf(w.toLowerCase()) !== -1) wilayah = w;
      });
      var dusun = alamatWilayah.split(',')[0].trim() || alamatWilayah;

      var id = 'SA-' + ('00' + db.nomorBerikutnya).slice(-3);
      db.nomorBerikutnya++;
      db.laporan.push({
        id: id, pelapor: namaPelapor, emailPelapor: user.email,
        wilayah: wilayah, dusun: dusun, alamatWilayah: alamatWilayah,
        anggotaKeluarga: anggotaKeluarga,
        keluarga: keluarga, kebutuhanLiter: kebutuhan,
        kondisi: kondisi, deskripsi: deskripsi,
        kontak: namaPelapor, telepon: user.telepon || '',
        tanggal: hariIni(), status: 'Menunggu'
      });
      tambahRiwayat(id, 'Laporan diterima', 'Pengajuan tercatat.');
      simpanDb(db);
      infoDialog('Laporan terkirim',
        'Laporan ' + id + ' berhasil terkirim dan menunggu verifikasi petugas. ' +
        'Pantau status penanganannya di halaman Laporan saya.')
        .then(function () { location.hash = '#/detail/' + id; });
    });
  }

  function tampilanDetail(user, id) {
    var l = cariLaporan(id);
    if (!l) { tampilanTidakDitemukan(user); return; }
    if (user.peran === 'warga' && l.emailPelapor !== user.email) {
      toast('Laporan itu bukan milik akunmu.');
      location.hash = '#/laporan-saya';
      return;
    }

    // Timeline terbaru di atas, sesuai desain (mis. SA-026).
    var riwayat = db.riwayat
      .filter(function (r) { return r.laporanId === id; })
      .sort(function (a, b) {
        if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
        return b.id - a.id;
      });

    var timeline = riwayat.map(function (r, i) {
      return '<li' + (i === 0 ? ' class="terakhir"' : '') + '>' +
        '<span class="titik"></span>' +
        '<div class="judul">' + esc(r.judul) + '</div>' +
        '<div class="ket">' + fmtTanggalPendek(r.tanggal) + ' &middot; ' + esc(r.keterangan) + '</div></li>';
    }).join('');

    var terjadwal = penyaluranTerjadwal(l.id);
    var selesaiSalur = distribusiLaporan(l.id).filter(function (d) {
      return d.status === 'Selesai' || !d.status;
    });
    var highlight = '';
    if (terjadwal) {
      highlight = '<div class="highlight-rencana">' +
        '<div class="highlight-judul">Rencana penyaluran</div>' +
        '<div>' + fmtTanggalSingkat(terjadwal.tanggal) + ' &middot; ' +
          fmtAngka(terjadwal.volumeLiter) + ' liter &middot; Terjadwal</div></div>';
    } else if (selesaiSalur.length) {
      var terakhir = selesaiSalur[selesaiSalur.length - 1];
      highlight = '<div class="highlight-rencana">' +
        '<div class="highlight-judul">Penyaluran selesai</div>' +
        '<div>' + fmtTanggalSingkat(terakhir.tanggal) + ' &middot; ' +
          fmtAngka(terakhir.volumeLiter) + ' liter &middot; Selesai</div></div>';
    }

    var aksiPetugas = '';
    if (user.peran === 'petugas' && l.status === 'Menunggu') {
      aksiPetugas = '<div class="aksi-dua">' +
        '<button type="button" class="btn btn-merah-garis" data-aksi="tolak" data-id="' + esc(l.id) + '">Tolak</button>' +
        '<button type="button" class="btn btn-hijau" data-aksi="setujui" data-id="' + esc(l.id) + '">Setujui</button></div>';
    } else if (user.peran === 'petugas' && (l.status === 'Disetujui' || l.status === 'Ditangani')) {
      aksiPetugas = '<div class="aksi-dua"><a class="btn btn-primer" href="#/distribusi/' +
        esc(l.id) + '">Catat penyaluran</a></div>';
    }

    var kembali = user.peran === 'petugas' ? '#/dasbor' : '#/laporan-saya';

    var isi = kepalaHalaman(
        (user.peran === 'petugas' ? 'RUANG PETUGAS' : 'RUANG WARGA') + ' / DATA SIMULASI',
        'Detail laporan',
        l.id + ' · Diajukan ' + fmtTanggal(l.tanggal)) +
      '<p><a href="' + kembali + '">&larr; Kembali</a></p>' +
      '<div class="duo-sama">' +
        '<section class="kartu">' +
          '<div class="judul-badge"><h2 class="kartu-judul">Kebutuhan air bersih</h2>' +
            badgeStatus(l.status) + '</div>' +
          '<dl class="rincian">' +
            '<div><dt>Wilayah</dt><dd>' + esc(l.wilayah) + '</dd></div>' +
            '<div><dt>Keluarga terdampak</dt><dd>' + l.keluarga + ' keluarga</dd></div>' +
            '<div><dt>Perkiraan kebutuhan</dt><dd>' + fmtAngka(l.kebutuhanLiter) + ' liter</dd></div>' +
            '<div><dt>Ketersediaan air</dt><dd>' + esc(l.kondisi) + '</dd></div>' +
            '<div><dt>Alamat wilayah</dt><dd>' + esc(l.alamatWilayah || (l.dusun + ', ' + l.wilayah)) + '</dd></div>' +
            '<div><dt>Anggota keluarga</dt><dd>' + (l.anggotaKeluarga ? l.anggotaKeluarga + ' orang' : '-') + '</dd></div>' +
            '<div><dt>Pelapor</dt><dd>' + esc(l.pelapor) + '</dd></div>' +
            '<div><dt>Kontak</dt><dd>' + esc(l.kontak) + (l.telepon ? '<br>' + esc(l.telepon) : '') + '</dd></div>' +
          '</dl>' +
          highlight +
          '<p class="jarak-atas">' + esc(l.deskripsi) + '</p>' +
          aksiPetugas +
        '</section>' +
        '<section class="kartu">' +
          '<h2 class="kartu-judul">Riwayat penanganan</h2>' +
          '<ul class="timeline">' + timeline + '</ul>' +
        '</section>' +
      '</div>';

    app.innerHTML = kerangka(user, user.peran === 'petugas' ? 'dasbor' : 'laporan-saya', isi);
  }

  /* ---------------- Layar petugas ---------------- */

  function kartuStat(angka, label, aksen) {
    return '<div class="kartu kartu-stat' + (aksen ? ' aksen-' + aksen : '') + '">' +
      '<div class="angka">' + angka + '</div><div class="label">' + esc(label) + '</div></div>';
  }

  function gridStatistik(s) {
    return '<div class="grid-stat">' +
      kartuStat(fmtAngka(s.total), 'Laporan masuk') +
      kartuStat(fmtAngka(s.menunggu), 'Menunggu verifikasi', 'oranye') +
      kartuStat(fmtAngka(s.disetujui), 'Disetujui', 'biru') +
      kartuStat(fmtAngka(s.ditangani), 'Sedang ditangani', 'ungu') +
      kartuStat(fmtAngka(s.selesai), 'Selesai', 'hijau') +
      kartuStat(fmtAngka(s.airTercatat) + ' L', 'Air tercatat', 'biru') +
    '</div>';
  }

  function tampilanDasbor(user) {
    var s = window.SIAGA.hitungStatistik(db);

    var terbaru = urutTerbaru(db.laporan.filter(function (l) {
      return l.wilayah === 'Desa Ban';
    })).slice(0, 4);

    var perluDiperiksa = db.laporan
      .filter(function (l) { return l.status === 'Menunggu'; })
      .sort(function (a, b) { return skor(b).total - skor(a).total; })
      .slice(0, 3);
    var listPeriksa = perluDiperiksa.length
      ? perluDiperiksa.map(function (l) {
          return '<a class="list-item" href="#/verifikasi/' + esc(l.id) + '" style="display:flex">' +
            '<span class="utama"><span class="baris1">' + esc(l.id) + ' &middot; ' + esc(l.wilayah) + '</span><br>' +
            '<span class="baris2">' + l.keluarga + ' keluarga &middot; ' +
            fmtAngka(l.kebutuhanLiter) + ' liter &middot; Menunggu verifikasi</span></span>' +
            badgeStatus(l.status) + '<span class="chevron">&rsaquo;</span></a>';
        }).join('')
      : '<div class="kosong">Tidak ada laporan yang menunggu verifikasi.</div>';

    var terjadwal = db.distribusi
      .filter(function (d) { return d.status === 'Terjadwal'; })
      .sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
    var listBerikutnya = terjadwal.length
      ? terjadwal.map(function (d) {
          var l = cariLaporan(d.laporanId);
          return '<a class="list-item" href="#/distribusi/' + esc(d.laporanId) + '" style="display:flex">' +
            '<span class="utama"><span class="baris1">' + esc(d.laporanId) + ' &middot; ' +
            fmtTanggal(d.tanggal) + '</span><br>' +
            '<span class="baris2">' + (l ? l.keluarga + ' keluarga &middot; ' : '') +
            fmtAngka(d.volumeLiter) + ' liter &middot; Terjadwal</span></span>' +
            badgeStatus('Terjadwal') + '<span class="chevron">&rsaquo;</span></a>';
        }).join('')
      : '<div class="kosong">Belum ada penyaluran terjadwal.</div>';

    var isi = kepalaHalaman('RUANG PETUGAS / DATA SIMULASI', 'Dasbor petugas',
        'Desa Ban, Karangasem · Ringkasan 1–9 Desember 2026') +
      gridStatistik(s) +
      '<section class="kartu"><h2 class="kartu-judul">Laporan terbaru</h2>' +
        tabelLaporan(terbaru, true) +
      '</section>' +
      '<div class="duo-sama jarak-atas">' +
        '<section class="kartu"><h2 class="kartu-judul">Perlu diperiksa</h2>' +
          listPeriksa +
          '<p class="jarak-atas"><a href="#/verifikasi">Lihat semua antrean verifikasi &rarr;</a></p>' +
        '</section>' +
        '<section class="kartu"><h2 class="kartu-judul">Penyaluran berikutnya</h2>' +
          listBerikutnya +
          '<p class="jarak-atas"><a href="#/distribusi">Catat penyaluran &rarr;</a></p>' +
        '</section>' +
      '</div>';

    app.innerHTML = kerangka(user, 'dasbor', isi);
  }

  function tampilanVerifikasi(user, idTerpilih) {
    var antreanMenunggu = db.laporan
      .filter(function (l) { return l.status === 'Menunggu'; })
      .sort(function (a, b) {
        var selisih = skor(b).total - skor(a).total;
        return selisih !== 0 ? selisih : (a.tanggal < b.tanggal ? 1 : -1);
      });

    var kepala = kepalaHalaman('RUANG PETUGAS / DATA SIMULASI', 'Verifikasi laporan',
      'Periksa pengajuan dan tentukan keputusan verifikasi.');

    if (!antreanMenunggu.length) {
      app.innerHTML = kerangka(user, 'verifikasi', kepala +
        '<section class="kartu"><div class="kosong"><span class="ikon">&#9989;</span>' +
        'Tidak ada laporan yang menunggu verifikasi.</div></section>');
      return;
    }

    var terpilih = null;
    antreanMenunggu.forEach(function (l) { if (l.id === idTerpilih) terpilih = l; });
    if (!terpilih) terpilih = antreanMenunggu[0];

    var s = skor(terpilih);
    var persen = Math.round(s.total / 12 * 100);

    // Antrean penanganan: laporan aktif terbaru (Menunggu/Disetujui/Ditangani).
    var antrean = urutTerbaru(db.laporan.filter(function (l) {
      return ['Menunggu', 'Disetujui', 'Ditangani'].indexOf(l.status) !== -1;
    })).slice(0, 3);

    var barisAntrean = antrean.map(function (l) {
      return '<tr' + (l.id === terpilih.id ? ' style="background:#e3f1fb"' : '') + '>' +
        '<td class="id-laporan">' + esc(l.id) + '</td>' +
        '<td>' + esc(l.wilayah) + '</td>' +
        '<td>' + fmtTanggalSingkat(l.tanggal) + '</td>' +
        '<td>' + l.keluarga + ' keluarga</td>' +
        '<td>' + fmtAngka(l.kebutuhanLiter) + ' L</td>' +
        '<td>' + badgeStatus(l.status) + '</td>' +
        '<td>' + (l.status === 'Menunggu'
          ? '<a href="#/verifikasi/' + esc(l.id) + '">Periksa</a> &middot; '
          : '') +
        '<a href="#/detail/' + esc(l.id) + '">Rincian</a></td></tr>';
    }).join('');

    var listAntrean = antrean.map(function (l) {
      return '<a class="list-item" href="' +
        (l.status === 'Menunggu' ? '#/verifikasi/' : '#/detail/') + esc(l.id) + '">' +
        '<span class="utama"><span class="baris1">' + esc(l.id) + ' &middot; ' + esc(l.wilayah) + '</span><br>' +
        '<span class="baris2">' + fmtTanggalSingkat(l.tanggal) + ' &middot; ' +
        fmtAngka(l.kebutuhanLiter) + ' L</span></span>' +
        badgeStatus(l.status) + '<span class="chevron">&rsaquo;</span></a>';
    }).join('');

    var isi = kepala +
      '<div class="duo">' +
        '<section class="kartu">' +
          '<div class="judul-badge"><h2 class="kartu-judul">' + esc(terpilih.id) +
            ' &middot; ' + esc(terpilih.wilayah) + '</h2>' + badgeStatus(terpilih.status) + '</div>' +
          '<dl class="rincian">' +
            '<div><dt>Tanggal diterima</dt><dd>' + fmtTanggalSingkat(terpilih.tanggal) + '</dd></div>' +
            '<div><dt>Keluarga terdampak</dt><dd>' + terpilih.keluarga + ' keluarga</dd></div>' +
            '<div><dt>Ketersediaan air</dt><dd>' + esc(terpilih.kondisi) + '</dd></div>' +
            '<div><dt>Perkiraan kebutuhan</dt><dd>' + fmtAngka(terpilih.kebutuhanLiter) + ' liter</dd></div>' +
            '<div><dt>Pelapor</dt><dd>' + esc(terpilih.pelapor) + '</dd></div>' +
            '<div><dt>Alamat wilayah</dt><dd>' +
              esc(terpilih.alamatWilayah || (terpilih.dusun + ', ' + terpilih.wilayah)) + '</dd></div>' +
          '</dl>' +
          '<p class="jarak-atas">' + esc(terpilih.deskripsi) + '</p>' +
          '<div class="field jarak-atas"><label for="alasan-penolakan">Alasan penolakan (jika ditolak)</label>' +
            '<input id="alasan-penolakan" name="alasan-penolakan" type="text" ' +
              'placeholder="Tuliskan alasan penolakan"></div>' +
          '<div class="aksi-dua">' +
            '<button type="button" class="btn btn-merah-garis" data-aksi="tolak" data-id="' + esc(terpilih.id) + '">Tolak</button>' +
            '<button type="button" class="btn btn-hijau" data-aksi="setujui" data-id="' + esc(terpilih.id) + '">Setujui</button>' +
          '</div>' +
        '</section>' +
        '<aside class="kartu">' +
          '<div class="judul-badge"><h2 class="kartu-judul">Rekomendasi prioritas</h2>' +
            '<span class="badge badge-' + s.label.toLowerCase() + '">' + s.label + '</span></div>' +
          '<p class="kartu-sub">Skor simulasi: ' + s.total + ' / 12</p>' +
          '<div class="skor-besar">' + s.total + ' <small>/ 12</small></div>' +
          '<div class="meteran"><div style="width:' + persen + '%"></div></div>' +
          '<ul class="rincian-skor">' +
            '<li><span>Ketersediaan air</span><b>' + s.ketersediaan + ' poin</b></li>' +
            '<li><span>Keluarga terdampak</span><b>' + s.keluarga + ' poin</b></li>' +
            '<li><span>Lama menunggu</span><b>' + s.lamaMenunggu + ' poin</b></li>' +
          '</ul>' +
          '<div class="catatan"><b>Keputusan tetap pada petugas</b><br>' +
            'Skor hanya membantu menyusun urutan penanganan.</div>' +
        '</aside>' +
      '</div>' +
      '<section class="kartu jarak-atas">' +
        '<h2 class="kartu-judul">Antrean penanganan</h2>' +
        '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
          '<th>ID laporan</th><th>Wilayah</th><th>Tanggal</th><th>Keluarga</th>' +
          '<th>Kebutuhan</th><th>Status</th><th>Aksi</th>' +
        '</tr></thead><tbody>' + barisAntrean + '</tbody></table></div>' +
        '<div class="list-mobile">' + listAntrean + '</div>' +
      '</section>';

    app.innerHTML = kerangka(user, 'verifikasi', isi);
  }

  function tampilanDistribusi(user, idTerpilih) {
    var siapSalur = db.laporan.filter(function (l) {
      return l.status === 'Disetujui' || l.status === 'Ditangani';
    });
    // Laporan dengan penyaluran terjadwal tampil paling atas (SA-026 di seed).
    siapSalur.sort(function (a, b) {
      var ta = penyaluranTerjadwal(a.id) ? 0 : 1;
      var tb = penyaluranTerjadwal(b.id) ? 0 : 1;
      if (ta !== tb) return ta - tb;
      return a.tanggal < b.tanggal ? 1 : -1;
    });

    var terpilih = null;
    siapSalur.forEach(function (l) { if (l.id === idTerpilih) terpilih = l; });
    if (!terpilih && siapSalur.length) terpilih = siapSalur[0];

    var terjadwalTerpilih = terpilih ? penyaluranTerjadwal(terpilih.id) : null;
    var nilaiAwal = {
      tanggal: terjadwalTerpilih ? terjadwalTerpilih.tanggal : hariIni(),
      volume: terjadwalTerpilih ? terjadwalTerpilih.volumeLiter
        : (terpilih ? terpilih.kebutuhanLiter : ''),
      petugas: terjadwalTerpilih ? terjadwalTerpilih.petugas : 'Petugas Desa Ban',
      status: terjadwalTerpilih ? 'Terjadwal' : 'Terjadwal'
    };

    var opsiLaporan = siapSalur.map(function (l) {
      return '<option value="' + esc(l.id) + '"' +
        (terpilih && l.id === terpilih.id ? ' selected' : '') + '>' +
        esc(l.id) + ' &middot; ' + esc(l.wilayah) + '</option>';
    }).join('');

    var riwayatSalur = db.distribusi.slice().sort(function (a, b) {
      if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
      return b.id - a.id;
    });

    var barisRiwayat = riwayatSalur.map(function (d) {
      var l = cariLaporan(d.laporanId);
      return '<tr><td class="id-laporan">' + esc(d.laporanId) + '</td>' +
        '<td>' + esc(l ? l.wilayah : '-') + '</td>' +
        '<td>' + fmtTanggalSingkat(d.tanggal) + '</td>' +
        '<td>' + fmtAngka(d.volumeLiter) + ' L</td>' +
        '<td>' + badgeStatus(d.status || 'Selesai') + '</td></tr>';
    }).join('');

    var listRiwayat = riwayatSalur.map(function (d) {
      var l = cariLaporan(d.laporanId);
      return '<a class="list-item" href="#/detail/' + esc(d.laporanId) + '">' +
        '<span class="utama"><span class="baris1">' + esc(d.laporanId) + ' &middot; ' +
        fmtAngka(d.volumeLiter) + ' L</span><br>' +
        '<span class="baris2">' + fmtTanggalSingkat(d.tanggal) + ' &middot; ' +
        esc(l ? l.wilayah : '-') + '</span></span>' +
        badgeStatus(d.status || 'Selesai') + '<span class="chevron">&rsaquo;</span></a>';
    }).join('');

    var formHtml = siapSalur.length
      ? '<div class="galat" id="galat"></div>' +
        '<form id="form-distribusi" novalidate>' +
          '<div class="field"><label for="laporan">Laporan/penerima</label>' +
            '<select id="laporan" name="laporan">' + opsiLaporan + '</select></div>' +
          '<div class="form-grid">' +
            '<div class="field"><label for="tanggal">Tanggal</label>' +
              '<input id="tanggal" name="tanggal" type="date" value="' + nilaiAwal.tanggal + '" required></div>' +
            '<div class="field"><label for="volume">Volume (liter)</label>' +
              '<input id="volume" name="volume" type="number" min="50" step="50" value="' +
                nilaiAwal.volume + '" required></div>' +
            '<div class="field"><label for="petugas">Petugas</label>' +
              '<input id="petugas" name="petugas" type="text" value="' + esc(nilaiAwal.petugas) + '" required></div>' +
            '<div class="field"><label for="status-penyaluran">Status penyaluran</label>' +
              '<select id="status-penyaluran" name="status-penyaluran">' +
                opsiSelect(window.SIAGA.STATUS_PENYALURAN, nilaiAwal.status) +
              '</select></div>' +
          '</div>' +
          '<button type="submit" class="btn btn-primer btn-lebar-mobile">Simpan penyaluran</button>' +
        '</form>'
      : '<div class="kosong"><span class="ikon">&#128667;</span>' +
        'Belum ada laporan berstatus Disetujui/Ditangani.<br>' +
        '<a href="#/verifikasi">Verifikasi laporan dulu &rarr;</a></div>';

    var isi = kepalaHalaman('RUANG PETUGAS / DATA SIMULASI', 'Distribusi air',
        'Catat rencana dan realisasi penyaluran bantuan.') +
      '<div class="duo-balik">' +
        '<section class="kartu"><h2 class="kartu-judul">Catat penyaluran</h2>' +
          formHtml +
          '<div class="catatan"><b>Pisahkan rencana dan realisasi</b><br>' +
          'Volume terjadwal belum dihitung sebagai bantuan yang sudah disalurkan.</div>' +
        '</section>' +
        '<section class="kartu"><h2 class="kartu-judul">Riwayat penyaluran</h2>' +
          '<p class="kartu-sub">' + riwayatSalur.length + ' catatan penyaluran.</p>' +
          (riwayatSalur.length
            ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
              '<th>ID laporan</th><th>Wilayah</th><th>Tanggal</th><th>Volume</th><th>Status</th>' +
              '</tr></thead><tbody>' + barisRiwayat + '</tbody></table></div>' +
              '<div class="list-mobile">' + listRiwayat + '</div>'
            : '<div class="kosong">Belum ada penyaluran tercatat.</div>') +
        '</section>' +
      '</div>';

    app.innerHTML = kerangka(user, 'distribusi', isi);

    var selectLaporan = document.getElementById('laporan');
    if (selectLaporan) {
      selectLaporan.addEventListener('change', function () {
        var l = cariLaporan(selectLaporan.value);
        if (!l) return;
        var terjadwal = penyaluranTerjadwal(l.id);
        document.getElementById('tanggal').value = terjadwal ? terjadwal.tanggal : hariIni();
        document.getElementById('volume').value = terjadwal ? terjadwal.volumeLiter : l.kebutuhanLiter;
        document.getElementById('petugas').value = terjadwal ? terjadwal.petugas : 'Petugas Desa Ban';
        document.getElementById('status-penyaluran').value = 'Terjadwal';
      });
    }

    var form = document.getElementById('form-distribusi');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var laporanId = document.getElementById('laporan').value;
        var tanggal = document.getElementById('tanggal').value || hariIni();
        var volume = Number(document.getElementById('volume').value);
        var petugas = document.getElementById('petugas').value.trim() || 'Petugas Desa Ban';
        var statusPenyaluran = document.getElementById('status-penyaluran').value;
        var galat = document.getElementById('galat');
        var laporan = cariLaporan(laporanId);

        if (!laporan || !(volume >= 50)) {
          galat.textContent = 'Pilih laporan dan isi volume minimal 50 liter.';
          galat.classList.add('tampil');
          return;
        }

        // Jadwal yang sudah ada diperbarui (realisasi), bukan diduplikasi.
        var catatan = penyaluranTerjadwal(laporanId);
        if (catatan) {
          catatan.tanggal = tanggal;
          catatan.volumeLiter = volume;
          catatan.petugas = petugas;
          catatan.status = statusPenyaluran;
        } else {
          var idBaru = db.distribusi.reduce(function (maks, d) { return Math.max(maks, d.id); }, 0) + 1;
          db.distribusi.push({
            id: idBaru, laporanId: laporanId, tanggal: tanggal,
            volumeLiter: volume, petugas: petugas, status: statusPenyaluran,
            catatan: statusPenyaluran === 'Terjadwal'
              ? 'Rencana penyaluran air bersih ke ' + laporan.wilayah + '.'
              : 'Penyaluran air bersih ke ' + laporan.wilayah + '.'
          });
        }

        laporan.status = statusPenyaluran === 'Selesai' ? 'Selesai' : 'Ditangani';
        if (statusPenyaluran === 'Terjadwal') {
          tambahRiwayat(laporanId, 'Distribusi dijadwalkan',
            'Rencana penyaluran ' + fmtTanggalSingkat(tanggal) + '.');
        } else {
          tambahRiwayat(laporanId, 'Penyaluran selesai',
            fmtAngka(volume) + ' liter air bersih disalurkan ke ' + laporan.wilayah + '.');
        }
        simpanDb(db);

        var judulDialog = statusPenyaluran === 'Terjadwal'
          ? 'Jadwal penyaluran dicatat' : 'Penyaluran dicatat';
        var pesanDialog = statusPenyaluran === 'Terjadwal'
          ? 'Penyaluran ' + laporanId + ' sebesar ' + fmtAngka(volume) +
            ' liter dijadwalkan pada ' + fmtTanggal(tanggal) + '.'
          : 'Penyaluran ' + laporanId + ' sebesar ' + fmtAngka(volume) +
            ' liter telah disalurkan pada ' + fmtTanggal(tanggal) + '.';
        infoDialog(judulDialog, pesanDialog).then(function () { render(); });
      });
    }
  }

  /* ---------------- Rekapitulasi ---------------- */

  // Filter awal persis desain: Periode 1–9 Des 2026, Wilayah Desa Ban.
  var filterPeriode = '2026-12-01_2026-12-09';
  var filterWilayah = 'Desa Ban';

  function cocokPeriode(tanggal) {
    if (filterPeriode === 'semua') return true;
    if (filterPeriode.indexOf('_') !== -1) {
      var p = filterPeriode.split('_');
      return tanggal >= p[0] && tanggal <= p[1];
    }
    return tanggal.slice(0, 7) === filterPeriode;
  }

  function tampilanRekap(user) {
    var bulanTersedia = [];
    db.distribusi.forEach(function (d) {
      var kunci = d.tanggal.slice(0, 7);
      if (bulanTersedia.indexOf(kunci) === -1) bulanTersedia.push(kunci);
    });
    bulanTersedia.sort().reverse();

    var opsiPeriode =
      '<option value="2026-12-01_2026-12-09"' +
        (filterPeriode === '2026-12-01_2026-12-09' ? ' selected' : '') +
        '>1–9 Des 2026</option>' +
      '<option value="semua"' + (filterPeriode === 'semua' ? ' selected' : '') +
        '>Semua periode</option>' +
      bulanTersedia.map(function (k) {
        var p = k.split('-');
        var label = NAMA_BULAN[Number(p[1]) - 1] + ' ' + p[0];
        return '<option value="' + k + '"' + (filterPeriode === k ? ' selected' : '') +
          '>' + label + '</option>';
      }).join('');

    var opsiWilayah =
      '<option value="semua"' + (filterWilayah === 'semua' ? ' selected' : '') +
        '>Semua wilayah</option>' +
      window.SIAGA.WILAYAH.map(function (w) {
        return '<option value="' + esc(w) + '"' + (filterWilayah === w ? ' selected' : '') +
          '>' + esc(w) + '</option>';
      }).join('');

    // Rekap hanya mencakup penyaluran berstatus Selesai.
    var penyaluranSelesai = db.distribusi
      .filter(function (d) { return !d.status || d.status === 'Selesai'; })
      .filter(function (d) {
        var l = cariLaporan(d.laporanId);
        return cocokPeriode(d.tanggal) &&
          (filterWilayah === 'semua' || (l && l.wilayah === filterWilayah));
      })
      .sort(function (a, b) {
        if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
        return b.id - a.id;
      });

    var airDisalurkan = penyaluranSelesai.reduce(function (t, d) {
      return t + (Number(d.volumeLiter) || 0);
    }, 0);
    var keluargaPenerima = penyaluranSelesai.reduce(function (t, d) {
      var l = cariLaporan(d.laporanId);
      return t + (l ? Number(l.keluarga) || 0 : 0);
    }, 0);

    var barisSelesai = penyaluranSelesai.map(function (d) {
      var l = cariLaporan(d.laporanId);
      return '<tr><td class="id-laporan">' + esc(d.laporanId) + '</td>' +
        '<td>' + esc(l ? l.wilayah : '-') + '</td>' +
        '<td>' + fmtTanggalSingkat(d.tanggal) + '</td>' +
        '<td>' + fmtAngka(d.volumeLiter) + ' L</td>' +
        '<td>' + badgeStatus('Selesai') + '</td></tr>';
    }).join('');

    var listSelesai = penyaluranSelesai.map(function (d) {
      var l = cariLaporan(d.laporanId);
      return '<a class="list-item" href="#/detail/' + esc(d.laporanId) + '">' +
        '<span class="utama"><span class="baris1">' + esc(l ? l.wilayah : '-') +
        ' &middot; ' + fmtAngka(d.volumeLiter) + ' L</span><br>' +
        '<span class="baris2">' + esc(d.laporanId) + ' &middot; ' +
        fmtTanggalSingkat(d.tanggal) + '</span></span>' +
        badgeStatus('Selesai') + '<span class="chevron">&rsaquo;</span></a>';
    }).join('');

    var isi = kepalaHalaman('RUANG PETUGAS / DATA SIMULASI', 'Rekapitulasi',
        'Tinjau bantuan yang sudah disalurkan berdasarkan periode dan wilayah.',
        '<button type="button" class="btn btn-garis" data-aksi="unduh-csv">Unduh CSV</button>') +
      '<section class="kartu"><h2 class="kartu-judul">Filter rekap</h2>' +
        '<div class="filter-baris">' +
          '<div class="field"><label for="filter-periode">Periode</label>' +
            '<select id="filter-periode">' + opsiPeriode + '</select></div>' +
          '<div class="field"><label for="filter-wilayah">Wilayah</label>' +
            '<select id="filter-wilayah">' + opsiWilayah + '</select></div>' +
          '<button type="button" class="btn btn-primer" data-aksi="terapkan-filter">Terapkan filter</button>' +
        '</div>' +
      '</section>' +
      '<div class="grid-stat grid-stat-3 jarak-atas">' +
        kartuStat(fmtAngka(airDisalurkan) + ' L', 'Air disalurkan', 'biru') +
        kartuStat(fmtAngka(keluargaPenerima), 'Keluarga penerima') +
        kartuStat(fmtAngka(penyaluranSelesai.length), 'Penyaluran selesai', 'hijau') +
      '</div>' +
      '<section class="kartu"><h2 class="kartu-judul">Penyaluran selesai</h2>' +
        (penyaluranSelesai.length
          ? '<div class="tabel-bungkus"><table class="tabel"><thead><tr>' +
            '<th>ID laporan</th><th>Wilayah</th><th>Tanggal</th><th>Volume</th><th>Status</th>' +
            '</tr></thead><tbody>' + barisSelesai + '</tbody></table></div>' +
            '<div class="list-mobile">' + listSelesai + '</div>'
          : '<div class="kosong">Tidak ada penyaluran selesai pada filter ini.</div>') +
        '<div class="catatan"><b>Tentang rekap</b><br>' +
        'Hanya mencakup penyaluran berstatus Selesai.</div>' +
      '</section>';

    app.innerHTML = kerangka(user, 'rekapitulasi', isi);
  }

  /* ---------------- Aksi umum ---------------- */

  function tampilanTidakDitemukan(user) {
    var isi = kepalaHalaman('Siaga Air', 'Halaman tidak ditemukan',
      'Alamat yang kamu buka tidak tersedia.') +
      '<section class="kartu"><div class="kosong"><span class="ikon">&#128167;</span>' +
      '<a href="' + (user && user.peran === 'petugas' ? '#/dasbor' : '#/laporan-saya') +
      '">Kembali ke halaman utama</a></div></section>';
    app.innerHTML = user ? kerangka(user, '', isi)
      : '<div class="auth"><section class="auth-panel"><div class="auth-form">' + isi + '</div></section></div>';
  }

  function setujuiLaporan(id) {
    var laporan = cariLaporan(id);
    if (!laporan) return;
    laporan.status = 'Disetujui';
    tambahRiwayat(id, 'Laporan disetujui', 'Data kebutuhan terverifikasi.');
    simpanDb(db);
    infoDialog('Laporan disetujui',
      'Laporan ' + id + ' dari ' + laporan.wilayah + ' telah disetujui dan masuk ' +
      'antrean penanganan untuk dijadwalkan penyalurannya.')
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
      // Dari halaman detail: arahkan ke verifikasi untuk mengisi alasan.
      toast('Isi alasan penolakan terlebih dahulu.');
      location.hash = '#/verifikasi/' + id;
      return;
    }
    var alasan = inputAlasan.value.trim();
    if (!alasan) {
      infoDialog('Alasan penolakan diperlukan',
        'Tuliskan alasan penolakan pada kolom "Alasan penolakan (jika ditolak)" ' +
        'sebelum menolak laporan ' + id + '.');
      inputAlasan.focus();
      return;
    }
    laporan.status = 'Ditolak';
    tambahRiwayat(id, 'Laporan ditolak', alasan);
    simpanDb(db);
    infoDialog('Laporan ditolak',
      'Laporan ' + id + ' dari ' + laporan.wilayah + ' telah ditolak. Alasan: ' + alasan)
      .then(function () { location.hash = '#/verifikasi'; });
  }

  function unduhCsv() {
    var baris = [['ID laporan', 'Tanggal', 'Wilayah', 'Dusun', 'Pelapor', 'Keluarga',
      'Kebutuhan (liter)', 'Ketersediaan air', 'Status']];
    urutTerbaru(db.laporan).forEach(function (l) {
      baris.push([l.id, l.tanggal, l.wilayah, l.dusun, l.pelapor, l.keluarga,
        l.kebutuhanLiter, l.kondisi, l.status]);
    });
    var csv = baris.map(function (r) {
      return r.map(function (sel) {
        return '"' + String(sel).replace(/"/g, '""') + '"';
      }).join(';');
    }).join('\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var tautan = document.createElement('a');
    tautan.href = URL.createObjectURL(blob);
    tautan.download = 'rekap-siaga-air.csv';
    document.body.appendChild(tautan);
    tautan.click();
    tautan.remove();
    URL.revokeObjectURL(tautan.href);
    toast('File CSV rekap diunduh.');
  }

  document.addEventListener('click', function (e) {
    var tombol = e.target.closest('[data-aksi]');
    if (!tombol) return;
    var aksi = tombol.getAttribute('data-aksi');

    if (aksi === 'keluar') {
      localStorage.removeItem(KUNCI_SESI);
      toast('Kamu sudah keluar.');
      location.hash = '#/masuk';
    } else if (aksi === 'lihat-sandi') {
      var input = document.getElementById(tombol.getAttribute('data-target'));
      if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
        tombol.setAttribute('aria-label',
          input.type === 'password' ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi');
        input.focus();
      }
    } else if (aksi === 'isi-demo') {
      e.preventDefault();
      var peran = tombol.getAttribute('data-peran');
      var demo = window.SIAGA.AKUN_DEMO.filter(function (u) { return u.peran === peran; })[0];
      var inputEmail = document.getElementById('email');
      var inputPassword = document.getElementById('password');
      if (inputEmail && inputPassword && demo) {
        inputEmail.value = demo.email;
        inputPassword.value = demo.password;
        toast('Akun demo ' + peran + ' terisi. Klik Masuk.');
      }
    } else if (aksi === 'lupa-sandi') {
      e.preventDefault();
      infoDialog('Lupa kata sandi',
        'Hubungi admin desa untuk bantuan pemulihan akun.');
    } else if (aksi === 'reset-data') {
      konfirmasi('Reset data demo?',
        'Semua akun terdaftar, laporan, dan catatan penyaluran di browser ini akan ' +
        'dihapus dan diganti data contoh awal.',
        'Ya, reset').then(function (ya) {
          if (!ya) return;
          db = window.SIAGA.buatSeed();
          simpanDb(db);
          localStorage.removeItem(KUNCI_SESI);
          filterPeriode = '2026-12-01_2026-12-09';
          filterWilayah = 'Desa Ban';
          toast('Data demo sudah direset.');
          location.hash = '#/masuk';
          render();
        });
    } else if (aksi === 'setujui') {
      setujuiLaporan(tombol.getAttribute('data-id'));
    } else if (aksi === 'tolak') {
      tolakLaporan(tombol.getAttribute('data-id'));
    } else if (aksi === 'terapkan-filter') {
      filterPeriode = document.getElementById('filter-periode').value;
      filterWilayah = document.getElementById('filter-wilayah').value;
      render();
    } else if (aksi === 'unduh-csv') {
      unduhCsv();
    }
  });

  /* ---------------- Routing ---------------- */

  function render() {
    var hash = location.hash || '#/masuk';
    var bagian = hash.replace(/^#\//, '').split('/');
    var rute = bagian[0] || 'masuk';
    var param = bagian[1] ? decodeURIComponent(bagian[1]) : null;
    var user = penggunaAktif();

    window.scrollTo(0, 0);

    if (rute === 'masuk' || rute === 'daftar') {
      if (user) {
        location.hash = user.peran === 'petugas' ? '#/dasbor' : '#/laporan-saya';
        return;
      }
      if (rute === 'masuk') tampilanMasuk(); else tampilanDaftar();
      return;
    }

    if (!user) {
      location.hash = '#/masuk';
      return;
    }

    var ruteWarga = ['laporan-saya', 'buat-laporan'];
    var rutePetugas = ['dasbor', 'verifikasi', 'distribusi', 'rekapitulasi'];
    if (user.peran === 'warga' && rutePetugas.indexOf(rute) !== -1) {
      toast('Halaman itu khusus petugas.');
      location.hash = '#/laporan-saya';
      return;
    }
    if (user.peran === 'petugas' && ruteWarga.indexOf(rute) !== -1) {
      toast('Halaman itu khusus warga.');
      location.hash = '#/dasbor';
      return;
    }

    switch (rute) {
      case 'laporan-saya': tampilanLaporanSaya(user); break;
      case 'buat-laporan': tampilanBuatLaporan(user); break;
      case 'detail': tampilanDetail(user, param); break;
      case 'dasbor': tampilanDasbor(user); break;
      case 'verifikasi': tampilanVerifikasi(user, param); break;
      case 'distribusi': tampilanDistribusi(user, param); break;
      case 'rekapitulasi': tampilanRekap(user); break;
      default: tampilanTidakDitemukan(user);
    }
  }

  window.addEventListener('hashchange', render);
  render();
})();
