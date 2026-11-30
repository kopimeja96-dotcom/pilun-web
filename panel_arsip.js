/* web/panel_arsip.js - panel konfirmasi arsipkan perkara (Fitur 11).
   Dipanggil detail.js: window.pilunPanelArsip.buka(keadaan, selesai).
   Susunan mengikuti sumber/tampilan/hapus_panel.html + dialog panel kelola.
   Jumlah .docx diambil dari aksi dok_daftar (data asli, bukan angka contoh). */
(function () {
  var k = { jalur: '', isi: null, label: '', panel: null, selesai: null, sedang: false };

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
  function tahunDari(isi) {
    var t = String(ambil(isi, 'tanggal.lp') || '');
    var m = /^(\d{4})/.exec(t);
    return m ? m[1] : String(new Date().getFullYear());
  }

  function render(jumlahDocx) {
    var isi = k.panel.querySelector('.panel-isi');
    isi.textContent = '';
    tambah(isi,
      el('div', 'kecil', 'Perkara ini tidak dihapus permanen. Perkara dipindah ke folder arsip dan dapat dipulihkan dengan memindahkan foldernya kembali, lalu Segarkan indeks.'));
    var d = el('dl', 'rinci');
    [['Perkara', k.label || k.jalur], ['Unit', ambil(k.isi, 'kelola.unit') || '-'],
     ['Status', ambil(k.isi, 'kelola.status') || '-'],
     ['Dokumen (.docx)', jumlahDocx === null || jumlahDocx === undefined ? 'tidak dapat dihitung' : String(jumlahDocx)],
     ['Tujuan', 'perkara_arsip/' + tahunDari(k.isi) + '/']].forEach(function (pas) {
      d.appendChild(el('dt', '', pas[0]));
      d.appendChild(el('dd', '', pas[1]));
    });
    isi.appendChild(d);
    var lab = el('label', 'pilih'), centang = el('input', '');
    centang.type = 'checkbox'; centang.name = 'yakin';
    centang.addEventListener('change', function () {
      var b = k.panel.querySelector('button[data-kirim="arsip"]');
      if (b) b.disabled = !centang.checked;
    });
    tambah(lab, centang, el('span', '', 'Saya yakin mengarsipkan perkara ini beserta seluruh dokumennya'));
    isi.appendChild(lab);
    var b = el('button', 'tbl bahaya', 'Arsipkan perkara');
    b.type = 'button'; b.setAttribute('data-kirim', 'arsip'); b.disabled = true;
    b.addEventListener('click', kirim);
    isi.appendChild(b);
  }

  function bikinPanel() {
    var tirai = el('div', 'tirai'), p = el('aside', 'panel');
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Arsipkan perkara');
    var kepala = el('div', 'panel-kepala');
    tambah(kepala, el('h2', '', 'Arsipkan perkara — ' + (k.label || k.jalur)));
    var tutupBtn = el('button', 'tutup', '×');
    tutupBtn.type = 'button'; tutupBtn.setAttribute('aria-label', 'Tutup');
    tutupBtn.addEventListener('click', function () { tutup(false); });
    kepala.appendChild(tutupBtn);
    var kaki = el('div', 'panel-kaki');
    tambah(kaki, el('div', 'panel-status kecil', 'Memuat jumlah dokumen…'));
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
    k.sedang = true; status('Mengarsipkan…');
    var r = await api('arsip', { jalur: k.jalur, yakin: 'hapus' });
    k.sedang = false;
    if (!r.ok) {
      if (r.kode === 'terkunci') status('Terkunci oleh ' + (r.kunci && r.kunci.oleh) + '. Tidak ada yang diubah.', 'bahaya');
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
    k.jalur = ''; k.isi = null; k.label = ''; k.selesai = null; k.sedang = false;
    if (typeof selesai === 'function') { try { selesai(sudah); } catch (e) {} }
  }

  async function buka(keadaan, selesai) {
    keadaan = keadaan || {};
    if (!keadaan.jalur) return;
    if (k.panel) tutup(false);
    k.jalur = keadaan.jalur; k.isi = keadaan.isi || {};
    k.label = keadaan.label || ''; k.selesai = selesai || null; k.sedang = false;
    k.panel = bikinPanel();
    var d = await api('dok_daftar', { p: k.jalur });
    var jumlah = (d.ok && d.data && typeof d.data.jumlah === 'number') ? d.data.jumlah : null;
    render(jumlah);
    status('');
  }

  window.pilunPanelArsip = { buka: buka, tutup: function () { tutup(false); }, keadaan: k };
})();
