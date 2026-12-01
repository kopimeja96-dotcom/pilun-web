/* web/panel_paksa_buka.js - panel konfirmasi paksa buka kunci (Fitur 17, #22).
   Dipanggil kelola.js saat kunci_ambil gagal 'terkunci' dan pemakai berhak
   mengelola: window.pilunPanelPaksaBuka.buka(keadaan, selesai).
   Susunan mengikuti sumber/tampilan/detail.html:55 + ui.py:779 (konfirmasi
   "Paksa buka kunci milik ...? Pastikan ia memang tidak sedang menyimpan.")
   dan pola web/panel_arsip.js. Semua nama/angka dari kunci asli, bukan contoh. */
(function () {
  var k = { jalur: '', isi: null, label: '', rev: '', kunci: null, bolehKelola: false, panel: null, selesai: null, sedang: false };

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
  function ambil(o, titik) { return titik.split('.').reduce(function (a, x) { return a && a[x] !== undefined ? a[x] : ''; }, o); }
  function tambah(ibu) { for (var i = 1; i < arguments.length; i++) ibu.appendChild(arguments[i]); return ibu; }

  function render() {
    var isi = k.panel.querySelector('.panel-isi');
    isi.textContent = '';
    if (!k.kunci) {
      isi.appendChild(el('div', 'kecil', 'Tidak ada kunci aktif pada perkara ini.'));
      return;
    }
    if (!k.bolehKelola) {
      isi.appendChild(el('div', 'kecil', 'Anda tidak berhak membuka kunci ini. Hanya Kanit/operator unit perkara, KBO, Kasat, atau pengelola yang boleh memaksa buka kunci.'));
      return;
    }
    var kunci = k.kunci;
    tambah(isi,
      el('div', 'kecil', 'Kunci ini akan dilepas paksa dan pelepasan dicatat di riwayat perkara. Pastikan ' + (kunci.oleh || '?') + ' memang tidak sedang menyimpan.'));
    var d = el('dl', 'rinci');
    [['Perkara', k.label || k.jalur],
     ['Dipegang oleh', (kunci.oleh || '?') + ' (' + (kunci.komputer || '?') + ')'],
     ['Untuk', kunci.untuk || '-'],
     ['Sejak', kunci.sejak || '-'],
     ['Sisa', (kunci.sisa_menit === undefined || kunci.sisa_menit === null) ? '-' : String(kunci.sisa_menit) + ' menit']].forEach(function (pas) {
      d.appendChild(el('dt', '', pas[0]));
      d.appendChild(el('dd', '', pas[1]));
    });
    isi.appendChild(d);
    var lab = el('label', 'pilih'), centang = el('input', '');
    centang.type = 'checkbox'; centang.name = 'yakin';
    centang.addEventListener('change', function () {
      var b = k.panel.querySelector('button[data-kirim="paksa-buka"]');
      if (b) b.disabled = !centang.checked;
    });
    tambah(lab, centang, el('span', '', 'Saya yakin ' + (kunci.oleh || '?') + ' tidak sedang menyimpan dan kunci ini boleh dibuka paksa'));
    isi.appendChild(lab);
    var b = el('button', 'tbl bahaya', 'Buka kunci paksa');
    b.type = 'button'; b.setAttribute('data-kirim', 'paksa-buka'); b.disabled = true;
    b.addEventListener('click', kirim);
    isi.appendChild(b);
  }

  function bikinPanel() {
    var tirai = el('div', 'tirai'), p = el('aside', 'panel');
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Paksa buka kunci');
    var kepala = el('div', 'panel-kepala');
    tambah(kepala, el('h2', '', 'Paksa buka kunci — ' + (k.label || k.jalur)));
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
    var centang = k.panel.querySelector('input[name="yakin"]');
    if (!centang || !centang.checked) { status('Centang pernyataan dulu.', 'bahaya'); return; }
    k.sedang = true; status('Membuka kunci…');
    var r = await api('kunci_paksa_buka', { jalur: k.jalur, rev: k.rev });
    k.sedang = false;
    if (!r.ok) {
      if (r.kode === 'konflik') status(r.pesan || 'Ditolak: ada file konflik di folder perkara. Kunci tidak diubah.', 'bahaya');
      else if (r.kode === 'dilarang') status(r.pesan || 'Anda tidak berhak membuka kunci ini.', 'bahaya');
      else if (r.kode === 'berubah') status((r.pesan || 'Perkara berubah.') + ' Kunci tidak diubah.', 'bahaya');
      else if (r.kode === 'perlu_login') status('Sesi habis. Silakan login ulang.', 'bahaya');
      else status('Gagal: ' + (r.pesan || r.kode), 'bahaya');
      return;
    }
    tutup(true);
  }

  function tutup(sudah) {
    var tirai = k.panel; k.panel = null;
    if (tirai && tirai.parentNode) tirai.parentNode.removeChild(tirai);
    var selesai = k.selesai;
    k.jalur = ''; k.isi = null; k.label = ''; k.rev = ''; k.kunci = null; k.bolehKelola = false; k.selesai = null; k.sedang = false;
    if (typeof selesai === 'function') { try { selesai(sudah); } catch (e) {} }
  }

  function buka(keadaan, selesai) {
    keadaan = keadaan || {};
    if (!keadaan.jalur) return;
    if (k.panel) tutup(false);
    k.jalur = keadaan.jalur; k.isi = keadaan.isi || {};
    k.label = keadaan.label || ''; k.rev = keadaan.rev || '';
    k.kunci = keadaan.kunci || null; k.bolehKelola = !!keadaan.boleh_kelola;
    k.selesai = selesai || null; k.sedang = false;
    k.panel = bikinPanel();
    render();
    status('');
  }

  /** Tombol di kaki panel kelola.js saat kunci dipegang orang lain (Fitur 17).
      Hanya bila pemakai berhak mengelola; klik membuka panel konfirmasi ini,
      sukses -> bukaUlang() (panel kelola dibuka lagi, kunci_ambil sukses). */
  function tawarkan(panel, keadaan, bukaUlang) {
    if (!panel || !keadaan.boleh_kelola) return;
    var kaki = panel.querySelector('.panel-kaki');
    if (!kaki || kaki.querySelector('[data-paksa-buka]')) return;
    var b = el('button', 'tbl bahaya', 'Paksa buka kunci');
    b.type = 'button'; b.setAttribute('data-paksa-buka', '1');
    b.addEventListener('click', function () {
      buka(keadaan, function (sudah) { if (sudah && typeof bukaUlang === 'function') bukaUlang(); });
    });
    kaki.appendChild(b);
  }

  window.pilunPanelPaksaBuka = { buka: buka, tutup: function () { tutup(false); }, keadaan: k, tawarkan: tawarkan };
})();
