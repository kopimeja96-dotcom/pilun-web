/* web/bebas_dialog.js - dialog langkah buat dokumen bebas + konfirmasi hapus (Fitur 18).
   Urutan langkah mengikuti sumber/tampilan/bebas.html: Dokumen dasar (bila ada,
   lihat web/bebas_dasar.js) -> Dasar laporan dan tim -> isian dokumen
   (web/bebas_isian.js). Dipakai web/bebas.js lewat window.pilunBebasDialog.
   Kelas CSS sudah ada di gaya.css; tidak butuh gaya baru. */
(function () {
  var k = { panel: null, langkah: [], pos: 0, sedang: false, opts: null, ctxDasar: null };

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
  function tambah(ibu) { for (var i = 1; i < arguments.length; i++) ibu.appendChild(arguments[i]); return ibu; }
  function statusDialog(teks, jenis) {
    if (!k.panel) return;
    var s = k.panel.querySelector('.panel-status');
    if (!s) return;
    s.textContent = teks || '';
    s.className = 'panel-status kecil' + (jenis ? ' ' + jenis : '');
  }
  function opsi(select, nilai, teks, pilih) {
    var o = el('option', '', teks);
    o.value = nilai;
    if (pilih) o.selected = true;
    select.appendChild(o);
    return o;
  }

  function tampilLangkah() {
    var isi = k.panel.querySelector('.panel-isi');
    isi.querySelectorAll('[data-langkah]').forEach(function (x) { x.hidden = true; });
    if (!k.langkah.length) return;
    if (k.pos >= k.langkah.length) k.pos = k.langkah.length - 1;
    var aktif = k.langkah[k.pos];
    aktif.el.hidden = false;
    k.panel.querySelector('.panel-kepala h2').textContent = aktif.judul;
    k.panel.querySelector('[data-mundur]').disabled = k.pos === 0;
    k.panel.querySelector('[data-maju]').textContent = k.pos === k.langkah.length - 1 ? 'Generate' : 'Lanjut';
    isi.scrollTop = 0;
  }

  function tutupDialog() {
    var tirai = k.panel;
    k.panel = null; k.langkah = []; k.pos = 0; k.sedang = false; k.opts = null; k.ctxDasar = null;
    if (tirai && tirai.parentNode) tirai.parentNode.removeChild(tirai);
  }

  async function kirim() {
    if (k.sedang) return;
    var panel = k.panel, opts = k.opts;
    var pilihPembantu = panel.querySelector('select[name="pembantu1"]');
    if (pilihPembantu && !pilihPembantu.value && pilihPembantu.options.length > 1) {
      k.pos = k.langkah.findIndex(function (l) { return l.id === 'tim'; });
      if (k.pos < 0) k.pos = 0;
      tampilLangkah();
      statusDialog('Penyidik pembantu belum dipilih.', 'bahaya');
      return;
    }
    var param = { b: opts.b, dok: opts.terpilih(), isian: {} };
    panel.querySelectorAll('[data-langkah="tim"] input, [data-langkah="tim"] select').forEach(function (x) {
      if (x.name) param[x.name] = x.value;
    });
    panel.querySelectorAll('[data-langkah^="isian-"] input, [data-langkah^="isian-"] select, [data-langkah^="isian-"] textarea').forEach(function (x) {
      if (x.name) param.isian[x.name] = x.value;
    });
    var dasar = panel.querySelector('[data-langkah="dasar"]');
    if (dasar) {
      dasar.querySelectorAll('input[name^="nomor__"], input[name^="tgldasar__"]').forEach(function (x) {
        if (x.name) param[x.name] = x.value;
      });
    }
    k.sedang = true;
    statusDialog('Membuat dokumen…');
    var maju = panel.querySelector('[data-maju]');
    if (maju) maju.disabled = true;
    var r = await api('bebas_buat', param);
    k.sedang = false;
    if (maju) maju.disabled = false;
    if (!r.ok) {
      statusDialog('Gagal: ' + (r.pesan || r.kode), 'bahaya');
      return;
    }
    var selesai = opts.saatSelesai;
    tutupDialog();
    if (typeof selesai === 'function') { try { selesai(true); } catch (e) {} }
  }

  async function buka(opts) {
    opts = opts || {};
    var ids = opts.terpilih();
    if (!ids.length) return;
    if (k.panel) tutupDialog();
    k.opts = opts;
    var tirai = el('div', 'tirai'), p = el('div', 'panel');
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', 'Buat dokumen bebas');
    var kepala = el('div', 'panel-kepala');
    tambah(kepala, el('h2', '', 'Buat dokumen bebas'));
    var tutupBtn = el('button', 'tutup', '×');
    tutupBtn.type = 'button'; tutupBtn.setAttribute('aria-label', 'Tutup');
    tutupBtn.addEventListener('click', function () { tutupDialog(); });
    kepala.appendChild(tutupBtn);
    var isi = el('div', 'panel-isi');
    isi.appendChild(el('div', 'kecil', 'Memuat isian…'));
    tambah(p, kepala, isi);
    var kaki = el('div', 'panel-kaki');
    tambah(kaki, el('div', 'panel-status kecil', ''));
    var batal = el('button', 'tbl', 'Batal');
    batal.type = 'button'; batal.setAttribute('data-batal', '');
    batal.addEventListener('click', function () { tutupDialog(); });
    var mundur = el('button', 'tbl', 'Kembali');
    mundur.type = 'button'; mundur.setAttribute('data-mundur', '');
    mundur.addEventListener('click', function () { if (k.pos > 0) { k.pos--; tampilLangkah(); } });
    var maju = el('button', 'tbl utama', 'Lanjut');
    maju.type = 'button'; maju.setAttribute('data-maju', '');
    maju.addEventListener('click', function () {
      statusDialog('');
      var aktif = k.langkah[k.pos];
      if (!aktif) return;
      if (aktif.id === 'dasar') {
        if (window.pilunBebasDasar.cek(k.ctxDasar)) { k.pos++; tampilLangkah(); }
        return;
      }
      if (k.pos < k.langkah.length - 1) { k.pos++; tampilLangkah(); return; }
      kirim();
    });
    tambah(kaki, batal, mundur, maju);
    p.appendChild(kaki);
    tirai.appendChild(p);
    tirai.addEventListener('click', function (e) { if (e.target === tirai) tutupDialog(); });
    document.body.appendChild(tirai);
    k.panel = tirai;
    k.ctxDasar = { panel: tirai, wadah: opts.wadah, jenis: opts.jenis,
      sudahNomor: (opts.sudah && opts.sudah.nomor) || [], terpilih: opts.terpilih };

    var r = await api('bebas_isian', { dok: ids.join(','), b: opts.b });
    if (!k.panel) return;
    if (!r.ok) {
      isi.textContent = '';
      isi.appendChild(el('div', 'pita galat', 'Tidak bisa memuat isian: ' + (r.pesan || r.kode)));
      return;
    }
    var data = r.data || {};
    isi.textContent = '';
    k.langkah = [];
    window.pilunBebasDasar.bangun(k.ctxDasar);
    if (window.pilunBebasDasar.ada(k.ctxDasar)) {
      k.langkah.push({ id: 'dasar', judul: 'Dokumen dasar', el: k.panel.querySelector('[data-langkah="dasar"]') });
    }
    var tim = window.pilunBebasIsian.bangunTim(data);
    isi.appendChild(tim);
    k.langkah.push({ id: 'tim', judul: 'Dasar laporan dan tim', el: tim });
    if (window.pilunBebasIsian) {
      window.pilunBebasIsian.bangun(isi, data.langkah || []).forEach(function (l) { k.langkah.push(l); });
    }
    k.pos = 0;
    tampilLangkah();
    statusDialog('');
  }

  // Konfirmasi hapus memakai dialog PILUN, bukan kotak bawaan peramban (pola K227).
  function tanyaHapus(opts) {
    opts = opts || {};
    var tirai = el('div', 'tirai'), p = el('div', 'panel');
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', 'Hapus dokumen bebas');
    var kepala = el('div', 'panel-kepala');
    tambah(kepala, el('h2', '', 'Hapus dokumen bebas?'));
    var tutupBtn = el('button', 'tutup', '×');
    tutupBtn.type = 'button'; tutupBtn.setAttribute('aria-label', 'Tutup');
    tutupBtn.addEventListener('click', function () { tirai.parentNode.removeChild(tirai); });
    kepala.appendChild(tutupBtn);
    tambah(p, kepala, el('div', 'panel-isi',
      'Hapus dokumen bebas ini beserta semua dokumennya? Ia tidak akan tampil lagi di aplikasi. Foldernya dipindahkan ke dokumen terhapus.'));
    var kaki = el('div', 'panel-kaki');
    tambah(kaki, el('div', 'panel-status kecil', ''));
    var batal = el('button', 'tbl', 'Batal');
    batal.type = 'button';
    batal.addEventListener('click', function () { tirai.parentNode.removeChild(tirai); });
    var ya = el('button', 'tbl bahaya', 'Hapus');
    ya.type = 'button'; ya.setAttribute('data-ya-hapus', '');
    ya.addEventListener('click', async function () {
      var r = await api('bebas_hapus', { b: opts.b });
      if (!r.ok) {
        var s = p.querySelector('.panel-status');
        if (s) { s.textContent = 'Gagal: ' + (r.pesan || r.kode); s.className = 'panel-status kecil bahaya'; }
        return;
      }
      tirai.parentNode.removeChild(tirai);
      if (typeof opts.saatSelesai === 'function') { try { opts.saatSelesai(true); } catch (e) {} }
    });
    tambah(kaki, batal, ya);
    p.appendChild(kaki);
    tirai.appendChild(p);
    document.body.appendChild(tirai);
  }

  // Konfirmasi pulih memakai dialog PILUN, bukan kotak bawaan peramban (pola tanyaHapus, Fitur 18B).
  function tanyaPulih(opts) {
    opts = opts || {};
    var tirai = el('div', 'tirai'), p = el('div', 'panel');
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', 'Pulihkan dokumen bebas');
    var kepala = el('div', 'panel-kepala');
    tambah(kepala, el('h2', '', 'Pulihkan dokumen bebas?'));
    var tutupBtn = el('button', 'tutup', '×');
    tutupBtn.type = 'button'; tutupBtn.setAttribute('aria-label', 'Tutup');
    tutupBtn.addEventListener('click', function () { tirai.parentNode.removeChild(tirai); });
    kepala.appendChild(tutupBtn);
    tambah(p, kepala, el('div', 'panel-isi',
      'Folder dokumen bebas ini dipindahkan kembali ke dokumen bebas.'));
    var kaki = el('div', 'panel-kaki');
    tambah(kaki, el('div', 'panel-status kecil', ''));
    var batal = el('button', 'tbl', 'Batal');
    batal.type = 'button';
    batal.addEventListener('click', function () { tirai.parentNode.removeChild(tirai); });
    var ya = el('button', 'tbl utama', 'Pulihkan');
    ya.type = 'button'; ya.setAttribute('data-ya-pulih', '');
    ya.addEventListener('click', async function () {
      var r = await api('bebas_pulih', { b: opts.b });
      if (!r.ok) {
        var s = p.querySelector('.panel-status');
        if (s) { s.textContent = 'Gagal: ' + (r.pesan || r.kode); s.className = 'panel-status kecil bahaya'; }
        return;
      }
      tirai.parentNode.removeChild(tirai);
      if (typeof opts.saatSelesai === 'function') { try { opts.saatSelesai(true); } catch (e) {} }
    });
    tambah(kaki, batal, ya);
    p.appendChild(kaki);
    tirai.appendChild(p);
    document.body.appendChild(tirai);
  }

  window.pilunBebasDialog = { buka: buka, tanyaHapus: tanyaHapus, tanyaPulih: tanyaPulih, tutup: function () { tutupDialog(); } };
})();
