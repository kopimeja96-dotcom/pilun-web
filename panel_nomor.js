/* web/panel_nomor.js - panel catat & isi nomor manual (Fitur 15).
   Dipanggil dokumen.js: window.pilunNomor.buka(keadaan, selesai).
   Dua mode: 'isi' (satu berkas .docx, aksi nomor_isi) dan 'catat'
   (sebar ke semua .docx perkara, aksi nomor_catat).
   Susunan mengikuti web/panel_arsip.js; gaya mengikuti web/gaya.css. */
(function () {
  var k = { mode: 'isi', jalur: '', docx: '', id: '', kunci: [], key: '', panel: null, selesai: null, sedang: false };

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
  function status(teks, jenis) {
    if (!k.panel) return;
    var s = k.panel.querySelector('.panel-status');
    if (!s) return;
    s.textContent = teks || '';
    s.className = 'panel-status kecil' + (jenis ? ' ' + jenis : '');
  }
  function tambah(ibu) { for (var i = 1; i < arguments.length; i++) ibu.appendChild(arguments[i]); return ibu; }

  // Daftar semua kunci nomor dari dok_jenis (dipakai bila baris dokumen tak dikenal jenisnya).
  // Mode catat mengecualikan kunci dokumen berulang (backend menolaknya).
  // INTEGRASI: syaratJenis_ (gas/Syarat.gs) harus menyertakan peta `nomor` di tiap baris.
  async function semuaKunci() {
    var r = await api('dok_jenis', { p: k.jalur });
    var daftar = [];
    ((r.ok && r.data && r.data.baris) || []).forEach(function (d) {
      if (k.mode === 'catat' && d.berulang) return;
      Object.keys(d.nomor || {}).forEach(function (ph) {
        var key = d.nomor[ph];
        if (key && daftar.every(function (x) { return x.key !== key; })) daftar.push({ key: key, nilai: '' });
      });
    });
    return daftar;
  }

  function kunciTerpilih() {
    var pilih = k.panel.querySelector('select[name="key"]');
    return pilih ? pilih.value : k.key;
  }

  function render() {
    var isi = k.panel.querySelector('.panel-isi');
    isi.textContent = '';
    var ket = k.mode === 'catat'
      ? 'Nomor surat yang sudah dibuat di luar PILUN dicatat, lalu disebar ke semua dokumen (.docx) perkara ini yang masih menunggu nomor itu.'
      : 'Nomor diisikan ke berkas ini saja. Bila nomornya milik dokumen berulang, nomor dicatat di agenda berkas itu, bukan di nomor perkara.';
    tambah(isi, el('div', 'kecil', ket));
    var d = el('dl', 'rinci');
    var baris = [['Perkara', k.jalur]];
    if (k.mode === 'isi') baris.push(['Berkas', k.docx]);
    baris.forEach(function (pas) {
      d.appendChild(el('dt', '', pas[0]));
      d.appendChild(el('dd', '', pas[1]));
    });
    isi.appendChild(d);
    var labKey = el('label', 'isian');
    tambah(labKey, el('span', '', 'Kunci nomor'));
    if (k.kunci.length > 1) {
      var pilih = el('select', '');
      pilih.name = 'key';
      k.kunci.forEach(function (x) {
        var o = el('option', '', x.key);
        o.value = x.key;
        pilih.appendChild(o);
      });
      pilih.addEventListener('change', function () {
        var entri = null;
        k.kunci.forEach(function (x) { if (x.key === pilih.value) entri = x; });
        var inp = k.panel.querySelector('input[name="nilai"]');
        if (inp) inp.value = (entri && entri.nilai) || '';
      });
      labKey.appendChild(pilih);
      k.key = k.kunci[0].key;
    } else {
      k.key = k.kunci[0].key;
      labKey.appendChild(el('span', '', k.key));
    }
    isi.appendChild(labKey);
    var labNilai = el('label', 'isian');
    tambah(labNilai, el('span', '', 'Nomor'));
    var inp = el('input', '');
    inp.type = 'text'; inp.name = 'nilai'; inp.required = true;
    if (k.mode === 'catat') { inp.maxLength = 60; inp.setAttribute('maxlength', '60'); } // BUGFIX-02b: batas 60 hanya jalur catat (setia /catat-nomor lama); mode isi bebas
    inp.setAttribute('aria-label', 'Nomor ' + k.key);
    inp.value = (k.kunci[0] && k.kunci[0].nilai) || '';
    inp.placeholder = 'contoh: B/12/XI/2026';
    labNilai.appendChild(inp);
    isi.appendChild(labNilai);
    var b = el('button', 'tbl utama', 'Simpan nomor');
    b.type = 'button'; b.setAttribute('data-kirim', 'nomor');
    b.addEventListener('click', kirim);
    isi.appendChild(b);
  }

  function bikinPanel() {
    var tirai = el('div', 'tirai'), p = el('aside', 'panel');
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', k.mode === 'catat' ? 'Catat nomor surat dari luar' : 'Isi nomor');
    var kepala = el('div', 'panel-kepala');
    tambah(kepala, el('h2', '', k.mode === 'catat' ? 'Catat nomor surat dari luar' : 'Isi nomor — ' + (k.docx || k.jalur)));
    var tutupBtn = el('button', 'tutup', '×');
    tutupBtn.type = 'button'; tutupBtn.setAttribute('aria-label', 'Tutup');
    tutupBtn.addEventListener('click', function () { tutup(false); });
    kepala.appendChild(tutupBtn);
    var kaki = el('div', 'panel-kaki');
    tambah(kaki, el('div', 'panel-status kecil', ''));
    var batal = el('button', 'tbl', 'Batal');
    batal.type = 'button'; batal.addEventListener('click', function () { tutup(false); });
    kaki.appendChild(batal);
    tambah(p, kepala, el('div', 'panel-isi'), kaki);
    tirai.appendChild(p);
    tirai.addEventListener('click', function (e) { if (e.target === tirai) tutup(false); });
    document.body.appendChild(tirai);
    return tirai;
  }

  async function kirim() {
    if (k.sedang) return;
    var inp = k.panel.querySelector('input[name="nilai"]');
    var nilai = inp ? inp.value.trim() : '';
    if (!nilai) { status('Nomor tidak boleh kosong.', 'bahaya'); return; }
    if (k.mode === 'catat') { // BUGFIX-02b: batas 60 / "-" hanya jalur catat (setia /catat-nomor lama); mode isi bebas
      if (nilai.length > 60) { status('Nomor maksimal 60 karakter.', 'bahaya'); return; }
      if (nilai.charAt(0) === '-') { status('Nomor tidak boleh diawali "-".', 'bahaya'); return; }
    }
    var key = kunciTerpilih();
    k.sedang = true; status('Menyimpan…');
    var param = { p: k.jalur, key: key, nilai: nilai };
    if (k.mode === 'isi') { param.docx = k.docx; if (k.id) param.id = k.id; }
    var r = await api(k.mode === 'catat' ? 'nomor_catat' : 'nomor_isi', param);
    k.sedang = false;
    if (!r.ok) {
      if (r.kode === 'terkunci') status('Terkunci oleh ' + (r.kunci && r.kunci.oleh) + '. Tidak ada yang diubah.', 'bahaya');
      else if (r.kode === 'perlu_login') status('Sesi habis. Silakan login ulang.', 'bahaya');
      else status('Gagal: ' + (r.pesan || r.kode), 'bahaya');
      return;
    }
    var d = r.data || {};
    if (d.diisi === 0) {
      status('Nomor tersimpan, tetapi tidak ada posisi kosong yang terisi di berkas (mungkin nomor sudah diketik).', '');
      return; // BUGFIX-02: panel tetap terbuka supaya peringatan terbaca
    }
    tutup(true);
  }

  function tutup(sudah) {
    var tirai = k.panel; k.panel = null;
    if (tirai && tirai.parentNode) tirai.parentNode.removeChild(tirai);
    var selesai = k.selesai;
    k.jalur = ''; k.docx = ''; k.id = ''; k.kunci = []; k.key = ''; k.selesai = null; k.sedang = false;
    if (typeof selesai === 'function') { try { selesai(sudah); } catch (e) {} }
  }

  async function buka(keadaan, selesai) {
    keadaan = keadaan || {};
    if (!keadaan.jalur) return;
    if (k.panel) tutup(false);
    k.mode = keadaan.mode === 'catat' ? 'catat' : 'isi';
    k.jalur = keadaan.jalur; k.docx = keadaan.docx || ''; k.id = keadaan.id || '';
    k.kunci = Array.isArray(keadaan.kunci) ? keadaan.kunci : [];
    k.selesai = selesai || keadaan.saatSelesai || null; k.sedang = false;
    k.panel = bikinPanel();
    if (!k.kunci.length) k.kunci = await semuaKunci();
    if (!k.kunci.length) { status('Tidak ada kunci nomor yang bisa diisi.', 'bahaya'); return; }
    render();
    status('');
  }

  /** Tombol "Isi nomor" untuk satu baris dokumen (dipakai dokumen.js,
      INTEGRASI Fitur 15: satu baris di barisDokumen). */
  function tombolIsi(baris, jalur, saatSelesai) {
    var b = el('button', 'tbl kecil', 'Isi nomor');
    b.type = 'button';
    b.addEventListener('click', function () {
      buka({ mode: 'isi', jalur: jalur, docx: baris.file, id: baris.id || '', namaDok: baris.nama, kunci: baris.kunci || [] }, saatSelesai);
    });
    return b;
  }

  window.pilunNomor = { buka: buka, tutup: function () { tutup(false); }, tombolIsi: tombolIsi, keadaan: k };
})();
