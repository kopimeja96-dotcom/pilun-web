/* web/data_lama.js - Data Lama SELRA (Fitur 20, #50-54): kartu SELRA dashboard,
   kartu rincian baris lama, halaman kelola pengelola. Butuh window.pilun (api.js)
   untuk pemanggilan backend; semua pemanggilan lewat panggil() agar aman terhadap
   api.js yang belum punya metode khusus. Dipanggil dashboard.js, detail.js,
   dan data_lama.html. */
(function () {
  /* Cermin gas/DataLamaAksi.gs dataLamaSelraJenis_/Selesai_: status yang dipakai
     adalah status TAMPIL ('naik LP', 'selesai (jenis tidak tertulis)'), bukan
     kode mentah ('hl'/'naik'); arsip selalu lpm; label 'LP …' (bukan 'LPM') -> lp. */
  var SELESAI = ['tahap2', 'henti_lidik', 'sp3', 'rj', 'naik lp', 'selesai (jenis tidak tertulis)'];
  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }
  function api(aksi, param) {
    if (!window.pilun || typeof window.pilun.panggil !== 'function') return Promise.resolve({ ok: false, kode: 'api_lama', pesan: 'api.js belum punya panggil()' });
    try { return Promise.resolve(window.pilun.panggil(aksi, param || {})); }
    catch (e) { return Promise.resolve({ ok: false, kode: 'jaringan', pesan: String(e && e.message || e) }); }
  }

  /** 'lpm' bila baris arsip, atau labelnya bukan 'LP …'; 'lp' bila label 'LP …'. */
  function selraJenis(r) {
    if (r.arsip) return 'lpm';
    return /^LP(?![A-Z])/.test(String(r.label || '').trim().toUpperCase()) ? 'lp' : 'lpm';
  }
  function selraSelesai(r) { return SELESAI.indexOf(String(r.status || '').toLowerCase()) >= 0; }
  function selraSaring(baris, s) {
    if (!s) return (baris || []).slice();
    return (baris || []).filter(function (r) { return selraSelesai(r) && selraJenis(r) === s; });
  }
  function selraHitung(baris) {
    var h = { lpm: 0, lp: 0, selesai: 0 };
    (baris || []).forEach(function (r) { if (!selraSelesai(r)) return; h.selesai++; h[selraJenis(r)]++; });
    return h;
  }

  /** Kartu SELRA: dua angka (LPM, LP) yang menaut ke daftar dengan saringan selesai.
      baris boleh berupa larik baris, atau angka {lpm, lp} dari backend (aksi dashboard). */
  function kartuSelra(baris, dasar) {
    var h = Array.isArray(baris) ? selraHitung(baris) : (baris || { lpm: 0, lp: 0 });
    var k = el('div', 'selra-kartu');
    k.appendChild(el('h3', 'selra-judul', 'SELRA — Penyelesaian Perkara'));
    var isi = el('div', 'selra-isi');
    [['LPM', 'lpm', h.lpm], ['LP', 'lp', h.lp]].forEach(function (pas) {
      var a = el('a', 'selra-item', '');
      a.href = (dasar || 'index.html?') + 'selesai=1&selra=' + pas[1];
      a.appendChild(el('span', 'selra-angka', String(pas[2])));
      a.appendChild(el('span', 'selra-nama', pas[0]));
      isi.appendChild(a);
    });
    k.appendChild(isi);
    return k;
  }

  /** Kartu rincian baris lama. opts: {bolehTulis, onSelesai(kode)}. */
  function kartuRincian(d, opts) {
    opts = opts || {};
    var k = el('div', 'selra-rincian');
    k.appendChild(el('h2', '', d.lpm || '(tanpa nomor)'));
    k.appendChild(el('p', 'selra-pra', 'Data ini ada sebelum aplikasi.'));
    if (d.hilang) k.appendChild(el('p', 'selra-pra', 'Baris ini sudah tidak ada di spreadsheet sumber.'));
    var t = el('table', 'tabel');
    var tubuh = document.createElement('tbody');
    [['Unit', d.unit], ['Tindak pidana', d.kasus || d.pidana], ['Pelapor', d.pelapor],
      ['Terlapor', d.terlapor], ['Tanggal', d.tanggal || d.tgl_tampil || d.tgl || '-'], ['Status', d.status || '-'],
      ['Penyidik (tulisan di spreadsheet)', d.penyidik_teks || '-'],
      ['Penanggung jawab di aplikasi', d.penyidik_nama || d.pj_nama || '-'],
      ['Keterangan (KET)', d.ket || '-'], ['Letak di spreadsheet', d.letak || ('Baris ' + (d.baris || '-'))],
      ['Terakhir disinkronkan', d.disinkronkan || '-']].forEach(function (pas) {
      var tr = document.createElement('tr');
      tr.appendChild(el('th', '', pas[0]));
      tr.appendChild(el('td', '', pas[1] || '-'));
      tubuh.appendChild(tr);
    });
    t.appendChild(tubuh);
    k.appendChild(t);
    var boleh = opts.bolehTulis && d.status === 'lidik' && !d.hilang;
    if (boleh) {
      var aksi = el('div', 'selra-aksi');
      // Kode sesuai DATALAMA_TEKS backend (hl/naik/rj); 'hn'/'hj' bukan kode sah.
      [['hl', 'Tandai selesai — Henti Lidik'], ['naik', 'Tandai selesai — Naik LP'],
        ['rj', 'Tandai selesai — RJ']].forEach(function (pas) {
        var b = el('button', 'tbl', pas[1]);
        b.type = 'button';
        b.onclick = function () { if (opts.onSelesai) opts.onSelesai(pas[0]); };
        aksi.appendChild(b);
      });
      k.appendChild(aksi);
    }
    return k;
  }

  /** Tabel keadaan sinkron per unit (halaman kelola). */
  function tabelKeadaan(keadaan) {
    var bungkus = el('div', 'bungkus-tabel');
    var t = el('table', 'tabel');
    var thead = document.createElement('thead');
    var tr = document.createElement('tr');
    ['Unit', 'Baris tersimpan', 'Tidak ada lagi', 'Terakhir disinkronkan', 'Berkas sumber'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tubuh = document.createElement('tbody');
    (keadaan || []).forEach(function (u) {
      var r = document.createElement('tr');
      [u.unit, String(u.baris != null ? u.baris : 0), String(u.hilang || 0), u.disinkronkan || '-', u.sumber || '-'].forEach(function (v, i) {
        var td = el('td', '', v);
        td.setAttribute('data-label', ['Unit', 'Baris tersimpan', 'Tidak ada lagi', 'Terakhir disinkronkan', 'Berkas sumber'][i]);
        r.appendChild(td);
      });
      tubuh.appendChild(r);
    });
    t.appendChild(tubuh);
    bungkus.appendChild(t);
    return bungkus;
  }

  /** Tabel pasang penyidik: satu baris per tulisan nama. -> {form, baca()}; terima bentuk backend {teks,n,v,ket,kosong} atau uji {t,p,dipasang,keterangan}. */
  function tabelRagam(ragam, pilihan, unit) {
    var baris = (ragam || []).map(function (r) {
      var p = (r.v !== undefined && r.v !== '' ? r.v : (r.p || ''));
      var dipasang = r.dipasang !== undefined ? r.dipasang : !!r.v;
      var ket = r.ket || r.keterangan || (dipasang ? 'Sudah terpasang' : 'Belum terpasang');
      if (r.kosong) ket += ' (' + r.kosong + ')';
      return { t: r.teks || r.t, n: r.n, p: p, dipasang: dipasang, ket: ket };
    });
    var form = document.createElement('form');
    form.className = 'selra-form';
    var bungkus = el('div', 'bungkus-tabel');
    var t = el('table', 'tabel');
    var thead = document.createElement('thead');
    var tr = document.createElement('tr');
    ['Tulisan di spreadsheet', 'Baris', 'Penanggung jawab', 'Keterangan'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tubuh = document.createElement('tbody');
    (baris || []).forEach(function (r, i) {
      var tr2 = document.createElement('tr');
      if (r.dipasang) tr2.className = 'selra-sudah';
      var td1 = el('td', 'pokok', r.t);
      td1.setAttribute('data-label', 'Tulisan di spreadsheet');
      tr2.appendChild(td1);
      var td2 = el('td', '', String(r.n));
      td2.setAttribute('data-label', 'Baris');
      tr2.appendChild(td2);
      var td3 = document.createElement('td');
      td3.setAttribute('data-label', 'Penanggung jawab');
      var sel = document.createElement('select');
      sel.name = 'p' + i;
      sel.appendChild(new Option('', ''));
      sel.appendChild(new Option('(biarkan sebagai arsip)', '-'));
      (pilihan || []).forEach(function (p) { sel.appendChild(new Option(p[1], p[0])); });
      if (r.p) sel.value = r.p;
      td3.appendChild(sel);
      tr2.appendChild(td3);
      var td4 = el('td', '', r.ket);
      td4.setAttribute('data-label', 'Keterangan');
      tr2.appendChild(td4);
      tubuh.appendChild(tr2);
    });
    t.appendChild(tubuh);
    bungkus.appendChild(t);
    form.appendChild(bungkus);
    return {
      form: form,
      baca: function () {
        var out = [];
        (baris || []).forEach(function (r, i) {
          var sel = form.querySelector('select[name="p' + i + '"]');
          var v = sel ? sel.value : '';
          if (v !== '') out.push({ t: r.t, p: v });
        });
        return { unit: unit, pasangan: out };
      }
    };
  }

  /** Pasang halaman kelola di wadah (data_lama.html). opts: {saya}. */
  async function pasangHalaman(wadah, opts) {
    opts = opts || {};
    wadah.innerHTML = '';
    var pita = el('div', 'pita galat', '');
    pita.hidden = true;
    wadah.appendChild(pita);
    function galat(pesan) { pita.textContent = pesan; pita.hidden = false; }
    var k = await api('data_lama_keadaan', {});
    if (!k.ok) { galat(k.pesan || 'Tidak dapat memuat keadaan data lama.'); return; }
    var keadaan = k.data;
    wadah.appendChild(el('h2', '', 'Keadaan sinkron'));
    wadah.appendChild(tabelKeadaan(keadaan.keadaan || []));
    var unduh = el('a', 'tbl', 'Ambil spreadsheet sumber (.xlsx)');
    unduh.href = '#';
    unduh.onclick = function (e) {
      e.preventDefault();
      api('data_lama_ambil', {}).then(function (r) {
        if (!r.ok) { galat(r.pesan || 'Gagal mengunduh.'); return; }
        var a = document.createElement('a');
        a.href = 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + r.data.isi;
        a.download = r.data.nama || 'data-lama.xlsx';
        a.click();
      });
    };
    wadah.appendChild(unduh);
    var unit = (keadaan.keadaan || [])[0] ? (keadaan.keadaan[0].unit || '') : '';
    var pilih = document.createElement('select');
    (keadaan.keadaan || []).forEach(function (u) { pilih.appendChild(new Option(u.unit, u.unit)); });
    pilih.onchange = function () { muatRagam(pilih.value); };
    var labelPilih = el('label', '', 'Unit: ');
    labelPilih.appendChild(pilih);
    wadah.appendChild(labelPilih);
    var wadahRagam = el('div', 'selra-ragam');
    wadah.appendChild(wadahRagam);
    var kembali = el('button', 'tbl', 'Kembalikan penulisan terakhir');
    kembali.type = 'button';
    kembali.onclick = function () {
      api('data_lama_kembalikan', {}).then(function (r) {
        if (!r.ok) { galat(r.pesan || 'Tidak ada yang dikembalikan.'); return; }
        pasangHalaman(wadah, opts);
      });
    };
    wadah.appendChild(kembali);
    async function muatRagam(u) {
      var r = await api('data_lama_keadaan', { unit: u });
      if (!r.ok) { galat(r.pesan || 'Tidak dapat memuat unit.'); return; }
      wadahRagam.innerHTML = '';
      var t = tabelRagam(r.data.ragam || [], r.data.pilihan || [], u);
      wadahRagam.appendChild(t.form);
      var simpan = el('button', 'tbl', 'Simpan pasangan');
      simpan.type = 'button';
      simpan.onclick = function () {
        var b = t.baca();
        if (!b.pasangan.length) { galat('Belum ada pasangan yang dipilih.'); return; }
        api('data_lama_pasang', b).then(function (r2) {
          if (!r2.ok) { galat(r2.pesan || 'Gagal menyimpan pasangan.'); return; }
          muatRagam(u);
        });
      };
      wadahRagam.appendChild(simpan);
    }
    if (unit) muatRagam(unit);
  }

  window.dataLama = {
    selraJenis: selraJenis, selraSelesai: selraSelesai, selraSaring: selraSaring,
    selraHitung: selraHitung, kartuSelra: kartuSelra, kartuRincian: kartuRincian,
    tabelKeadaan: tabelKeadaan, tabelRagam: tabelRagam, pasangHalaman: pasangHalaman
  };
})();
