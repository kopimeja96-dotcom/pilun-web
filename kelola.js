/* web/kelola.js - panel Edit data + kunci edit (#3c). Butuh window.pilun (api.js).
   Dipanggil detail.js:
   window.pilunKelola.buka(keadaan, selesai) */
(function () {
  var TERLINDUNG = ['nomor', 'tanggal', 'berulang', 'kelola'];
  var DENYUT_MS = 5 * 60 * 1000;
  var k = { jalur: '', isi: null, rev: '', label: '', panel: null, denyut: null, selesai: null, kotor: false, sedang: false };

  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }
  function objek(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function judul(s) { s = String(s).replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); }

  // semua panggilan server lewat satu pintu; panggil() ditambahkan ke api.js sesudah file ini
  function api(aksi, param) {
    if (!window.pilun || typeof window.pilun.panggil !== 'function') return Promise.resolve({ ok: false, kode: 'api_lama', pesan: 'api.js belum punya panggil()' });
    try {
      return Promise.resolve(window.pilun.panggil(aksi, param || {}));
    } catch (e) {
      return Promise.resolve({ ok: false, kode: 'jaringan', pesan: String(e && e.message || e) });
    }
  }

  function status(teks, jenis) {
    if (!k.panel) return;
    var s = k.panel.querySelector('.panel-status');
    if (!s) return;
    s.textContent = teks || '';
    s.className = 'panel-status kecil' + (jenis ? ' ' + jenis : '');
  }

  // ---------- bangun tampilan ----------
  function isian(sec, kunci, nilai) {
    var lab = el('label', 'isian');
    lab.appendChild(el('span', '', judul(kunci)));
    var masuk;
    if (typeof nilai === 'string' && nilai.indexOf('\n') >= 0) {
      masuk = el('textarea', 'isi');
      masuk.rows = Math.min(8, nilai.split('\n').length + 1);
      masuk.value = nilai;
    } else {
      masuk = el('input', 'isi');
      masuk.type = typeof nilai === 'number' ? 'number' : 'text';
      masuk.value = nilai === null || nilai === undefined ? '' : nilai;
    }
    masuk.setAttribute('data-sec', sec);
    masuk.setAttribute('data-kunci', kunci);
    masuk.setAttribute('data-tipe', typeof nilai);
    masuk.addEventListener('input', function () { k.kotor = true; status('Ada perubahan belum disimpan.', 'awas'); });
    lab.appendChild(masuk);
    return lab;
  }

  function bagian(sec, isi) {
    var d = el('details', 'grup-edit');
    d.open = true;
    d.appendChild(el('summary', '', judul(sec)));
    var ada = false;
    Object.keys(isi).forEach(function (kunci) {
      var v = isi[kunci];
      if (objek(v) || Array.isArray(v)) return;              // bertingkat: tidak diedit di sini
      if (typeof v === 'function' || typeof v === 'undefined') return;
      ada = true;
      d.appendChild(isian(sec, kunci, v));
    });
    if (!ada) d.appendChild(el('div', 'kecil redup', 'Belum ada isian sederhana di bagian ini.'));
    return d;
  }

  function bikinPanel() {
    var tirai = el('div', 'tirai');
    var p = el('aside', 'panel');
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', 'Edit data perkara');

    var kepala = el('div', 'panel-kepala');
    var kiri = el('div');
    kiri.appendChild(el('h2', '', 'Edit data perkara'));
    kiri.appendChild(el('div', 'kecil redup', k.label || k.jalur));
    kepala.appendChild(kiri);
    var tutupBtn = el('button', 'tutup', '×');
    tutupBtn.type = 'button';
    tutupBtn.setAttribute('aria-label', 'Tutup');
    tutupBtn.addEventListener('click', function () { tutup(false); });
    kepala.appendChild(tutupBtn);
    p.appendChild(kepala);

    var isi = el('div', 'panel-isi');
    isi.appendChild(el('div', 'kecil redup',
      'Perkara terkunci untuk Anda selama panel ini terbuka (maks. 60 menit, diperpanjang otomatis). ' +
      'Bagian ' + TERLINDUNG.join(', ') + ' dan isian bertingkat tidak diubah di sini.'));
    var jumlah = 0;
    Object.keys(k.isi || {}).forEach(function (sec) {
      if (TERLINDUNG.indexOf(sec) >= 0) return;
      if (!objek(k.isi[sec])) return;
      jumlah++;
      isi.appendChild(bagian(sec, k.isi[sec]));
    });
    if (!jumlah) isi.appendChild(el('div', 'kecil redup', 'Tidak ada bagian yang bisa diedit.'));
    p.appendChild(isi);

    var kaki = el('div', 'panel-kaki');
    kaki.appendChild(el('div', 'panel-status kecil', 'Mengambil kunci…'));
    var batal = el('button', 'tbl', 'Batal');
    batal.type = 'button';
    batal.addEventListener('click', function () { tutup(false); });
    var simpanBtn = el('button', 'tbl utama', 'Simpan');
    simpanBtn.type = 'button';
    simpanBtn.addEventListener('click', function () { simpan(simpanBtn); });
    kaki.appendChild(batal);
    kaki.appendChild(simpanBtn);
    p.appendChild(kaki);

    tirai.appendChild(p);
    tirai.addEventListener('click', function (e) { if (e.target === tirai) tutup(false); });
    document.body.appendChild(tirai);
    return tirai;
  }

  // ---------- simpan ----------
  function kumpulkan(baru) {
    var semua = k.panel.querySelectorAll('.isi');
    for (var i = 0; i < semua.length; i++) {
      var x = semua[i];
      var sec = x.getAttribute('data-sec');
      var kunci = x.getAttribute('data-kunci');
      var tipe = x.getAttribute('data-tipe');
      var v = x.value;
      if (tipe === 'number') {
        if (v === '' || isNaN(Number(v))) return 'Isian ' + judul(kunci) + ' harus angka.';
        v = Number(v);
      } else if (tipe === 'boolean') {
        v = v === 'true' || v === 'ya';
      }
      if (!baru[sec]) baru[sec] = {};
      baru[sec][kunci] = v;
    }
    return '';
  }

  async function simpan(tombol) {
    if (k.sedang) return;
    var baru;
    try { baru = JSON.parse(JSON.stringify(k.isi || {})); }
    catch (e) { status('Isi perkara tidak bisa dibaca.', 'bahaya'); return; }
    var salah = kumpulkan(baru);
    if (salah) { status(salah, 'bahaya'); return; }

    k.sedang = true;
    if (tombol) tombol.disabled = true;
    status('Menyimpan…');
    var r = await api('simpan', { jalur: k.jalur, isi: baru, rev: k.rev });
    k.sedang = false;
    if (tombol) tombol.disabled = false;

    if (!r.ok) {
      if (r.kode === 'berubah') status('Perkara ini berubah sejak panel dibuka. Tutup lalu buka lagi.', 'bahaya');
      else if (r.kode === 'perlu_login') status('Sesi habis. Silakan login ulang.', 'bahaya');
      else status('Gagal menyimpan: ' + (r.pesan || r.kode), 'bahaya');
      return;
    }
    k.isi = baru;
    k.rev = r.data && r.data.rev || '';
    k.kotor = false;
    tutup(true);
  }

  // ---------- kunci ----------
  function mulaiDenyut() {
    berhentiDenyut();
    k.denyut = setInterval(async function () {
      var r = await api('kunci_denyut', { jalur: k.jalur });
      if (!r.ok) {
        status(r.kode === 'terkunci'
          ? 'Kunci diambil orang lain: ' + (r.kunci && r.kunci.oleh) + '. Simpan sekarang atau tutup panel.'
          : 'Kunci tidak bisa diperpanjang: ' + (r.pesan || r.kode), 'bahaya');
        berhentiDenyut();
        return;
      }
      status('Terkunci untuk Anda. Perubahan belum disimpan: ' + (k.kotor ? 'ada' : 'tidak ada') + '.');
    }, DENYUT_MS);
  }
  function berhentiDenyut() { if (k.denyut) { clearInterval(k.denyut); k.denyut = null; } }

  function tutup(sudahSimpan) {
    berhentiDenyut();
    var tirai = k.panel;
    k.panel = null;
    if (tirai && tirai.parentNode) tirai.parentNode.removeChild(tirai);
    var selesai = k.selesai;
    var lepas = k.jalur;
    k.jalur = '';
    k.isi = null;
    k.rev = '';
    k.selesai = null;
    k.kotor = false;
    if (lepas) api('kunci_lepas', { jalur: lepas });
    if (typeof selesai === 'function') { try { selesai(sudahSimpan); } catch (e) {} }
  }

  // ---------- pintu masuk ----------
  async function buka(keadaan, selesai) {
    keadaan = keadaan || {};
    if (!keadaan.jalur) return;
    if (k.panel) tutup(false);           // panel lama ditutup dulu, kuncinya dilepas

    k.jalur = keadaan.jalur;
    k.isi = keadaan.isi || {};
    k.rev = keadaan.rev || '';
    k.label = keadaan.label || '';
    k.selesai = selesai || null;
    k.kotor = false;

    k.panel = bikinPanel();
    status('Mengambil kunci…');
    var r = await api('kunci_ambil', { jalur: k.jalur, untuk: 'mengedit data' });
    if (!r.ok) {
      if (r.kode === 'terkunci' && r.kunci) {
        var pegang = r.kunci;
        status('Masih dikerjakan ' + pegang.oleh + ' (' + pegang.komputer + ') untuk ' + pegang.untuk +
          ', sisa ' + pegang.sisa_menit + ' menit. Panel dibuka hanya-baca.', 'awas');
        bacaSaja();
        if (window.pilunPanelPaksaBuka) window.pilunPanelPaksaBuka.tawarkan(k.panel, { jalur: k.jalur, isi: k.isi, label: k.label, rev: k.rev, kunci: pegang, boleh_kelola: keadaan.boleh_kelola }, function () { tutup(false); buka(keadaan); });
        return;
      }
      status('Tidak bisa mengambil kunci: ' + (r.pesan || r.kode), 'bahaya');
      return;
    }
    mulaiDenyut();
    status('Terkunci untuk Anda. Ubah isian lalu tekan Simpan.');
  }

  /** Kunci dipegang orang lain: semua isian dimatikan. */
  function bacaSaja() {
    if (!k.panel) return;
    var semua = k.panel.querySelectorAll('.isi');
    for (var i = 0; i < semua.length; i++) semua[i].disabled = true;
    var b = k.panel.querySelector('.panel-kaki .utama');
    if (b) b.disabled = true;
  }

  window.addEventListener('beforeunload', function (e) {
    if (!k.kotor) return;
    e.preventDefault();
    e.returnValue = 'Ada perubahan belum disimpan.';
  });

  window.pilunKelola = { buka: buka, tutup: function () { tutup(false); }, keadaan: k };
})();