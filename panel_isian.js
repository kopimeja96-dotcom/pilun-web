/* web/panel_isian.js - panel isian per dokumen (Fitur 10).
   Susunan mengikuti sumber/tampilan/isian_panel.html; kunci edit
   mengikuti pola kelola.js. Dipanggil dokumen.js via window.pilunIsian. */
(function () {
  var DENYUT_MS = 5 * 60 * 1000;
  var k = { jalur: '', jenis: '', nama: '', label: '', rev: '', panel: null, denyut: null, selesai: null, kotor: false };

  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }
  function api(aksi, param) {
    if (!window.pilun || typeof window.pilun.panggil !== 'function') {
      return Promise.resolve({ ok: false, kode: 'api_lama', pesan: 'api.js belum punya panggil()' });
    }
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
  function judulBagian(sec) {
    var s = String(sec || '').replace(/_/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // ---------- bangun tampilan ----------
  function kontrol(baris) {
    var c;
    if (baris.tipe === 'pilih') {
      c = el('select', 'isi');
      c.name = baris.nama;
      var kosong = el('option', '', '(belum dipilih)');
      kosong.value = '';
      c.appendChild(kosong);
      if (baris.asing && baris.v) {
        var asing = el('option', '', baris.v + ' (isi sekarang)');
        asing.value = baris.v;
        asing.selected = true;
        c.appendChild(asing);
      }
      (baris.pilihan || []).forEach(function (g) {
        var og = document.createElement('optgroup');
        og.label = g[0];
        g[1].forEach(function (p) {
          var o = el('option', '', p[1]);
          o.value = p[0];
          if (p[0] === baris.v) o.selected = true;
          og.appendChild(o);
        });
        c.appendChild(og);
      });
    } else if (baris.banyak) {
      c = el('textarea', 'isi');
      c.name = baris.nama;
      c.rows = String(baris.v || '').split('\n').length + 1;
      c.value = baris.v || '';
      c.placeholder = 'belum diisi';
    } else {
      c = el('input', 'isi');
      c.name = baris.nama;
      c.type = baris.tipe === 'date' ? 'date' : 'text';
      c.value = baris.v || '';
      c.placeholder = 'belum diisi';
    }
    c.addEventListener('input', function () { k.kotor = true; tandai(c); });
    c.addEventListener('change', function () { k.kotor = true; tandai(c); });
    return c;
  }
  function tandai(c) {
    var lab = c.closest ? c.closest('.isian') : null;
    if (lab) lab.classList.toggle('isian-kosong', !String(c.value || '').trim());
  }
  function renderBagian(bagian) {
    var wadah = k.panel.querySelector('.isian-bagian');
    if (!wadah) return;
    wadah.textContent = '';
    if (!bagian || !bagian.length) {
      wadah.appendChild(el('div', 'kecil', 'Dokumen ini tidak memerlukan isian tambahan.'));
      return;
    }
    bagian.forEach(function (s) {
      var g = el('details', 'grup-edit');
      g.open = true;
      g.appendChild(el('summary', '', judulBagian(s[0])));
      (s[1] || []).forEach(function (b) {
        var lab = el('label', 'isian' + (b.kosong ? ' isian-kosong' : ''));
        lab.appendChild(el('span', '', b.label));
        lab.appendChild(kontrol(b));
        g.appendChild(lab);
      });
      wadah.appendChild(g);
    });
  }

  function bikinPanel() {
    var tirai = el('div', 'tirai');
    var panel = el('div', 'panel');
    var kepala = el('div', 'panel-kepala');
    kepala.appendChild(el('h2', '', 'Buat: ' + k.nama));
    var tutupBtn = el('button', 'tutup', '×');
    tutupBtn.type = 'button';
    tutupBtn.setAttribute('aria-label', 'Tutup');
    tutupBtn.addEventListener('click', function () { tutup(false); });
    kepala.appendChild(tutupBtn);
    panel.appendChild(kepala);
    var isi = el('div', 'panel-isi');
    isi.appendChild(el('div', 'kecil', 'Hanya isian yang dipakai dokumen ini. Nomor, hari, bulan, dan tahun, serta tanggal surat diisi PILUN sendiri. Nama, pangkat, dan NRP personel mengikuti pilihan di bagian Tim. Isian yang belum diisi ditandai.'));
    isi.appendChild(el('div', 'isian-bagian kecil', 'Memuat isian…'));
    panel.appendChild(isi);
    var kaki = el('div', 'panel-kaki');
    kaki.appendChild(el('span', 'panel-status kecil', ''));
    var batal = el('button', 'tbl', 'Batal');
    batal.type = 'button';
    batal.addEventListener('click', function () { tutup(false); });
    var kirim = el('button', 'tbl utama', 'Simpan dan buat dokumen');
    kirim.type = 'button';
    kirim.disabled = true;
    kirim.addEventListener('click', function () { kirimPanel(); });
    kaki.appendChild(batal);
    kaki.appendChild(kirim);
    panel.appendChild(kaki);
    tirai.appendChild(panel);
    document.body.appendChild(tirai);
    return tirai;
  }

  // ---------- kunci ----------
  function mulaiDenyut() {
    berhentiDenyut();
    k.denyut = setInterval(async function () {
      var r = await api('kunci_denyut', { jalur: k.jalur });
      if (!r.ok) {
        status(r.kode === 'terkunci'
          ? 'Kunci diambil orang lain: ' + (r.kunci && r.kunci.oleh) + '. Buat dokumen sekarang atau tutup panel.'
          : 'Kunci tidak bisa diperpanjang: ' + (r.pesan || r.kode), 'bahaya');
        berhentiDenyut();
        return;
      }
      status('Terkunci untuk Anda. Lengkapi isian lalu tekan Simpan dan buat dokumen.');
    }, DENYUT_MS);
  }
  function berhentiDenyut() { if (k.denyut) { clearInterval(k.denyut); k.denyut = null; } }

  /** Kunci dipegang orang lain: semua isian dimatikan. */
  function bacaSaja() {
    if (!k.panel) return;
    var semua = k.panel.querySelectorAll('.isi');
    for (var i = 0; i < semua.length; i++) semua[i].disabled = true;
    var b = k.panel.querySelector('.panel-kaki .utama');
    if (b) b.disabled = true;
  }

  async function muatIsian(bacaSajaDulu) {
    if (!bacaSajaDulu) status('Memuat isian…');
    var r = await api('dok_isian', { p: k.jalur, jenis: k.jenis });
    if (!r.ok) {
      status('Tidak bisa memuat isian: ' + (r.pesan || r.kode), 'bahaya');
      return;
    }
    k.rev = (r.data && r.data.rev) || '';
    renderBagian(r.data && r.data.bagian);
    var kirim = k.panel.querySelector('.panel-kaki .utama');
    if (kirim && !bacaSajaDulu) kirim.disabled = false;
    if (bacaSajaDulu) return bacaSaja();
    status('Terkunci untuk Anda. Lengkapi isian lalu tekan Simpan dan buat dokumen.');
  }

  async function kirimPanel() {
    if (!k.panel) return;
    var wadah = k.panel.querySelector('.isian-bagian');
    var isian = {};
    var kosong = 0;
    wadah.querySelectorAll('input.isi, textarea.isi, select.isi').forEach(function (x) {
      isian[x.name] = x.value;
      if (!String(x.value || '').trim()) kosong++;
    });
    if (kosong > 0 && typeof window.confirm === 'function') {
      if (!window.confirm('Masih ada ' + kosong + ' isian kosong. Bagian itu akan kosong di dokumen. Tetap buat dokumen?')) return;
    }
    var kirim = k.panel.querySelector('.panel-kaki .utama');
    if (kirim) kirim.disabled = true;
    status('Menyimpan dan membuat dokumen…');
    var param = { p: k.jalur, jenis: k.jenis, isian: isian, rev: k.rev };
    if (k.label) param.label = k.label;
    var r = await api('dok_isian_buat', param);
    if (!r.ok) {
      status('Gagal: ' + (r.pesan || r.kode), 'bahaya');
      if (kirim) kirim.disabled = false;
      return;
    }
    tutup(true, r.data || {});
  }

  function tutup(sudah, data) {
    berhentiDenyut();
    var tirai = k.panel;
    k.panel = null;
    if (tirai && tirai.parentNode) tirai.parentNode.removeChild(tirai);
    var selesai = k.selesai;
    var lepas = k.jalur;
    k.jalur = ''; k.jenis = ''; k.nama = ''; k.label = '';
    k.rev = ''; k.selesai = null; k.kotor = false;
    if (lepas) api('kunci_lepas', { jalur: lepas });
    if (typeof selesai === 'function') { try { selesai(sudah ? data : null); } catch (e) { /* abaikan */ } }
  }

  // ---------- pintu masuk ----------
  async function buka(opts) {
    opts = opts || {};
    if (!opts.jalur || !opts.jenis) return;
    if (k.panel) tutup(false);

    k.jalur = opts.jalur; k.jenis = opts.jenis;
    k.nama = opts.nama || opts.jenis; k.label = opts.label || '';
    k.selesai = opts.saatSelesai || null; k.kotor = false;

    k.panel = bikinPanel();
    status('Mengambil kunci…');
    var r = await api('kunci_ambil', { jalur: k.jalur, untuk: 'mengisi data dokumen' });
    if (!r.ok) {
      if (r.kode === 'terkunci' && r.kunci) {
        var pegang = r.kunci;
        status('Masih dikerjakan ' + pegang.oleh + ' (' + pegang.komputer + ') untuk ' + pegang.untuk +
          ', sisa ' + pegang.sisa_menit + ' menit. Panel dibuka hanya-baca.', 'awas');
        await muatIsian(true);
        return;
      }
      status('Tidak bisa mengambil kunci: ' + (r.pesan || r.kode), 'bahaya');
      return;
    }
    mulaiDenyut();
    await muatIsian(false);
  }

  window.addEventListener('beforeunload', function (e) {
    if (!k.kotor) return;
    e.preventDefault();
    e.returnValue = 'Ada perubahan belum disimpan.';
  });

  window.pilunIsian = { buka: buka, tutup: function () { tutup(false); } };
})();
