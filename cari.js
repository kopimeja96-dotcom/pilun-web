// web/cari.js - Fitur 14: pencarian & saringan daftar (#6-8).
// Porting gas/Cari.gs ke sisi klien dengan semantik yang sama
// (multi-kata AND, tanpa huruf besar/kecil; saringan terstruktur cocok persis).
// Dipakai index.html (daftar penuh) dan dashboard.html (daftar perhatian).
// Pembalikan #8: pj/berjalan bergerbang kanit=1 (setia pilun_kanit);
// status/unit/tanpa_penyidik tetap tanpa gerbang (setia K173).
(function () {
  // Fitur 20: selesai mencakup status selesai arsip ('naik LP',
  // 'selesai (jenis tidak tertulis)') — cermin gas/Dashboard.gs dashSelesai_.
  var SELESAI = ['tahap2', 'henti_lidik', 'sp3', 'rj', 'naik LP', 'selesai (jenis tidak tertulis)'];

  // Fitur 20: jenis SELRA — cermin gas/DataLamaAksi.gs dataLamaSelraJenis_.
  function selraJenis(r) {
    if (r.arsip) return 'lpm';
    return /^LP(?![A-Z])/.test(String(r.label || '').trim().toUpperCase()) ? 'lp' : 'lpm';
  }

  function rendah(x) { return String(x == null ? '' : x).toLowerCase(); }

  function teksBaris(r, sebutan) {
    var bagian = [r.label, r.no_lp, r.status, r.unit, r.penyidik_utama,
      r.pelapor, r.terlapor, r.pasal, r.jenis_pidana, r.tgl_lp];
    if (sebutan && r.penyidik_utama && sebutan[r.penyidik_utama]) {
      bagian.push(sebutan[r.penyidik_utama]);
    }
    return bagian.map(rendah).join(' ');
  }

  function cocok(r, q, sebutan) {
    var kata = rendah(q).split(/\s+/).filter(function (w) { return w; });
    if (!kata.length) return true;
    var teks = teksBaris(r, sebutan);
    return kata.every(function (w) { return teks.indexOf(w) !== -1; });
  }

  function nilai(s, k) {
    if (!s || s[k] === undefined || s[k] === null) return '';
    return String(s[k]).trim();
  }

  function saring(baris, s, sebutan) {
    s = s || {};
    var hasil = (baris || []).slice();
    var unit = nilai(s, 'unit');
    if (unit) hasil = hasil.filter(function (r) { return String(r.unit || '') === unit; });
    var status = nilai(s, 'status');
    if (status) hasil = hasil.filter(function (r) { return String(r.status || '') === status; });
    // Gerbang kanit (pembalikan #8, setia pilun_kanit.saring_daftar):
    // pj dan berjalan hanya bila kanit tak-kosong. status/unit di atas
    // tetap tanpa gerbang — setia K173 lama (daftar.html): tautan kartu
    // dashboard utama menyaring di sisi klien tanpa kanit.
    if (nilai(s, 'kanit')) {
      var pj = nilai(s, 'pj');
      if (pj) hasil = hasil.filter(function (r) { return String(r.penyidik_utama || '') === pj; });
      if (nilai(s, 'berjalan') === '1') {
        hasil = hasil.filter(function (r) { return SELESAI.indexOf(r.status) === -1; });
      }
    }
    var personel = nilai(s, 'personel');
    if (personel) hasil = hasil.filter(function (r) { return (r.anggota || []).indexOf(personel) !== -1; });
    if (nilai(s, 'tanpa_penyidik') === '1') {
      hasil = hasil.filter(function (r) { return !r.penyidik_utama; });
    }
    // Fitur 20 (I-8): saringan arsip & SELRA (cermin gas/Cari.gs saringDaftar_).
    var arsip = nilai(s, 'arsip');
    if (arsip === '0') hasil = hasil.filter(function (r) { return !r.arsip; });
    if (arsip === '1') hasil = hasil.filter(function (r) { return !!r.arsip; });
    if (nilai(s, 'selesai') === '1') hasil = hasil.filter(function (r) { return SELESAI.indexOf(r.status) >= 0; });
    var selra = nilai(s, 'selra');
    if (selra === 'lp' || selra === 'lpm') hasil = hasil.filter(function (r) { return selraJenis(r) === selra; });
    var q = nilai(s, 'q');
    if (q) hasil = hasil.filter(function (r) { return cocok(r, q, sebutan); });
    return hasil;
  }

  function bacaSaringan(kontrol) {
    var s = {};
    if (kontrol.cari) s.q = kontrol.cari.value || '';
    if (kontrol.status) s.status = kontrol.status.value || '';
    if (kontrol.unit) s.unit = kontrol.unit.value || '';
    if (kontrol.personel) s.personel = kontrol.personel.value || '';
    if (kontrol.berjalan) s.berjalan = kontrol.berjalan.checked ? '1' : '';
    if (kontrol.tanpaPenyidik) s.tanpa_penyidik = kontrol.tanpaPenyidik.checked ? '1' : '';
    // Fitur 20: selesai/selra tidak punya kontrol formulir — dibaca sebagai
    // string tetap dari URL (daftar.js), atau dari elemen bila ada.
    if (typeof kontrol.selesai === 'string') s.selesai = kontrol.selesai;
    else if (kontrol.selesai) s.selesai = kontrol.selesai.value || '';
    if (typeof kontrol.selra === 'string') s.selra = kontrol.selra;
    else if (kontrol.selra) s.selra = kontrol.selra.value || '';
    return s;
  }

  function saringanAktif(s) {
    var daftar = [];
    if (s.q) daftar.push('cari: ' + s.q);
    if (s.status) daftar.push('status: ' + s.status);
    if (s.unit) daftar.push('unit: ' + s.unit);
    if (s.personel) daftar.push('personel: ' + s.personel);
    if (s.berjalan === '1') daftar.push('berjalan');
    if (s.tanpa_penyidik === '1') daftar.push('tanpa penyidik');
    if (s.selesai === '1') daftar.push('selesai');
    if (s.selra) daftar.push('selra: ' + s.selra);
    return daftar;
  }

  // Mengikat kontrol ke satu fungsi terapkan(): saring di memori, gambar
  // ulang lewat tampil(barisTersaring), perbarui hitungan + chip saringan.
  // ambilUlang (opsional): bila ada, perubahan saringan terstruktur
  // memanggil ambilUlang(saringan) -> Promise<baris baru> dari server;
  // pencarian teks tetap di sisi klien di atas baris yang sudah dimuat.
  function pasang(kontrol, baris, tampil, ambilUlang) {
    var barisSaatIni = (baris || []).slice();
    var total = barisSaatIni.length;
    var timer = null;
    var penghitung = 0;

    function perbaruiUI(hasil) {
      if (kontrol.hitung) {
        kontrol.hitung.textContent = hasil.length + ' dari ' + total + ' perkara';
      }
      if (kontrol.chip) {
        var aktif = saringanAktif(bacaSaringan(kontrol));
        kontrol.chip.textContent = aktif.length ? 'Saringan: ' + aktif.join(' · ') : '';
        kontrol.chip.hidden = !aktif.length;
      }
      tampil(hasil);
    }

    function terapkan() {
      var s = bacaSaringan(kontrol);
      perbaruiUI(saring(barisSaatIni, s));
    }

    function terapkanTeks() {
      var s = bacaSaringan(kontrol);
      perbaruiUI(saring(barisSaatIni, s));
    }

    function saringanBerubah() {
      var s = bacaSaringan(kontrol);
      if (!ambilUlang) { terapkan(); return; }
      var urutan = ++penghitung;
      Promise.resolve(ambilUlang(s)).then(function (baru) {
        if (urutan !== penghitung) return;
        barisSaatIni = (baru || []).slice();
        total = barisSaatIni.length;
        terapkanTeks();
      }).catch(function () { terapkan(); });
    }

    if (kontrol.cari) {
      kontrol.cari.addEventListener('input', function () {
        if (timer) clearTimeout(timer);
        timer = setTimeout(terapkanTeks, 150);
      });
    }
    ['status', 'unit', 'personel'].forEach(function (k) {
      if (kontrol[k]) kontrol[k].addEventListener('change', saringanBerubah);
    });
    ['berjalan', 'tanpaPenyidik'].forEach(function (k) {
      if (kontrol[k]) kontrol[k].addEventListener('change', saringanBerubah);
    });

    terapkan();
    return {
      muatUlang: function (baru) {
        barisSaatIni = (baru || []).slice();
        total = barisSaatIni.length;
        terapkan();
      }
    };
  }

  window.pilunCari = {
    teksBaris: teksBaris,
    cocok: cocok,
    saring: saring,
    selraJenis: selraJenis,
    bacaSaringan: bacaSaringan,
    pasang: pasang
  };
})();
