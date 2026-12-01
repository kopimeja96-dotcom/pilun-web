/* web/bebas.js - halaman dokumen bebas (Fitur 18, #34-35).
   Daftar tersimpan, detail + tambah dokumen, daftar terhapus.
   Dialog langkah isian di web/bebas_dialog.js, langkah dokumen dasar di
   web/bebas_dasar.js, langkah isian di web/bebas_isian.js.
   Butuh window.pilun (api.js). Dipanggil bebas.html: window.bebasPasang(wadah, {}).
   Kelas CSS sudah ada di gaya.css; tidak butuh gaya baru. */
(function () {
  var k = { wadah: null, jenis: [], petaJenis: {}, b: '', detail: null, sudah: { nomor: [], dok: [] } };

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

  function terpilih() {
    return k.jenis.filter(function (d) {
      var c = k.wadah.querySelector('input[name="dok"][value="' + d.id + '"]');
      return c && c.checked;
    }).map(function (d) { return d.id; });
  }

  function bukaDialog() {
    var ids = terpilih();
    var st = k.wadah.querySelector('#bebas-status');
    if (!ids.length) {
      if (st) st.textContent = 'Centang dulu paling sedikit satu dokumen.';
      return;
    }
    if (st) st.textContent = '';
    window.pilunBebasDialog.buka({ jenis: k.jenis, sudah: k.sudah, b: k.b, wadah: k.wadah,
      terpilih: terpilih,
      saatSelesai: function (ok) { if (ok) { if (k.b) muatDetail(); else muatDaftar(); } } });
  }

  // Form centang dokumen per tahap (tanpa urutan tahap, setia bebas.html lama).
  function formDokumen(judul, ket, sudahDok) {
    var kartu = el('div', 'kartu');
    tambah(kartu, el('h2', '', judul));
    kartu.appendChild(el('div', 'kecil', ket));
    var tahap = {};
    k.jenis.forEach(function (d) {
      var t = d.tahap || 'Lainnya';
      if (!tahap[t]) tahap[t] = [];
      tahap[t].push(d);
    });
    Object.keys(tahap).sort().forEach(function (t) {
      kartu.appendChild(el('h3', '', t));
      tahap[t].forEach(function (d) {
        var lab = el('label', 'cari-centang');
        var c = el('input', '');
        c.type = 'checkbox'; c.name = 'dok'; c.value = d.id;
        lab.appendChild(c);
        lab.appendChild(el('span', '', d.nama));
        if (sudahDok && sudahDok.indexOf(d.id) >= 0) lab.appendChild(el('small', 'kecil', 'sudah dibuat'));
        kartu.appendChild(lab);
      });
    });
    var bar = el('div', 'baris-tbl');
    var st = el('span', 'kecil', '');
    st.id = 'bebas-status';
    var lanjut = el('button', 'tbl utama', 'Lanjut');
    lanjut.type = 'button'; lanjut.setAttribute('data-lanjut', '');
    lanjut.addEventListener('click', bukaDialog);
    tambah(bar, st, lanjut);
    kartu.appendChild(bar);
    return kartu;
  }

  // Tabel .tabel gaya.css (di HP jadi kartu); baris pertama boleh berupa tautan.
  function tabelDaftar(baris, kolom) {
    var bungkus = el('div', 'bungkus-tabel');
    var t = el('table', 'tabel');
    var thead = document.createElement('thead');
    var tr = document.createElement('tr');
    kolom.forEach(function (h) { tr.appendChild(el('th', '', h)); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tbody = document.createElement('tbody');
    baris.forEach(function (b) {
      var r = document.createElement('tr');
      var td1 = el('td', 'pokok', b.ket || '(tanpa keterangan)');
      td1.setAttribute('data-label', kolom[0]);
      if (b.id) {
        var a = el('a', '', b.ket || '(tanpa keterangan)');
        a.href = 'bebas.html?b=' + encodeURIComponent(b.id);
        td1.textContent = '';
        td1.appendChild(a);
      }
      r.appendChild(td1);
      (b.sel || []).forEach(function (pas, i) {
        var td = el('td', '', pas[1] || '-');
        td.setAttribute('data-label', kolom[i + 1]);
        r.appendChild(td);
      });
      tbody.appendChild(r);
    });
    t.appendChild(tbody);
    bungkus.appendChild(t);
    return bungkus;
  }

  async function muatJenis() {
    var r = await api('dok_jenis', {});
    k.jenis = (r.ok && r.data && r.data.baris) || [];
    k.petaJenis = {};
    k.jenis.forEach(function (d) { k.petaJenis[d.id] = d; });
  }

  async function muatDaftar() {
    k.b = ''; k.detail = null;
    k.sudah = { nomor: [], dok: [] };
    k.wadah.textContent = '';
    await muatJenis();
    var r = await api('bebas_daftar', {});
    k.wadah.textContent = '';
    if (!r.ok) {
      k.wadah.appendChild(el('p', 'pita galat', 'Gagal memuat daftar: ' + (r.pesan || r.kode)));
      return;
    }
    k.wadah.appendChild(formDokumen('Buat baru',
      'Centang dokumen yang ingin dibuat, lalu tekan Lanjut. Semua dokumen boleh dicentang, tanpa urutan tahap.'));
    var kartu = el('div', 'kartu');
    tambah(kartu, el('h2', '', 'Dokumen bebas tersimpan'));
    kartu.appendChild(el('div', 'kecil', 'Hanya yang boleh Anda buka.'));
    var baris = (r.data && r.data.baris) || [];
    if (!baris.length) {
      kartu.appendChild(el('p', 'kosong', 'Belum ada dokumen bebas yang boleh Anda buka.'));
    } else {
      kartu.appendChild(tabelDaftar(baris.map(function (x) {
        return { id: x.id, ket: x.ket, sel: [['Pembuat', x.pembuat], ['Dibuat', x.dibuat], ['Dokumen', x.n + ' dokumen']] };
      }), ['Keterangan', 'Pembuat', 'Dibuat', 'Dokumen']));
    }
    var tautan = el('button', 'tbl', 'Dokumen terhapus');
    tautan.type = 'button'; tautan.setAttribute('data-terhapus', '');
    tautan.addEventListener('click', muatTerhapus);
    kartu.appendChild(tautan);
    k.wadah.appendChild(kartu);
  }

  async function muatTerhapus() {
    k.wadah.textContent = '';
    k.wadah.appendChild(el('p', 'kosong', 'Memuat daftar terhapus…'));
    var r = await api('bebas_terhapus', {});
    k.wadah.textContent = '';
    var kembali = el('button', 'tbl', '← Kembali ke dokumen bebas');
    kembali.type = 'button';
    kembali.addEventListener('click', muatDaftar);
    k.wadah.appendChild(kembali);
    if (!r.ok) {
      k.wadah.appendChild(el('p', 'pita galat', 'Gagal memuat daftar terhapus: ' + (r.pesan || r.kode)));
      return;
    }
    var baris = (r.data && r.data.baris) || [];
    k.wadah.appendChild(el('h2', '', 'Dokumen bebas terhapus'));
    if (!baris.length) {
      k.wadah.appendChild(el('p', 'kosong', 'Belum ada dokumen bebas yang dihapus.'));
      return;
    }
    k.wadah.appendChild(tabelDaftar(baris.map(function (x) {
      return { id: '', ket: x.ket, sel: [['Pembuat', x.pembuat], ['Dibuat', x.dibuat], ['Dihapus', x.dihapus]] };
    }), ['Keterangan', 'Pembuat', 'Dibuat', 'Dihapus']));
    // Tombol pulih per baris (Fitur 18B, web/bebas_pulih.js): hanya bila backend mengizinkan (pulih: true).
    if (window.pilunBebasPulih) window.pilunBebasPulih.pasang(k.wadah, baris, muatTerhapus);
  }

  async function muatDetail() {
    k.wadah.textContent = '';
    k.wadah.appendChild(el('p', 'kosong', 'Memuat…'));
    await muatJenis();
    var r = await api('bebas_buka', { b: k.b });
    k.wadah.textContent = '';
    if (!r.ok) {
      k.wadah.appendChild(el('p', 'pita galat', 'Tidak bisa membuka dokumen bebas: ' + (r.pesan || r.kode)));
      var kembali = el('button', 'tbl', '← Semua dokumen bebas');
      kembali.type = 'button';
      kembali.addEventListener('click', muatDaftar);
      k.wadah.appendChild(kembali);
      return;
    }
    var d = r.data || {};
    k.detail = d;
    k.sudah = d.sudah || { nomor: [], dok: [] };
    var balik = el('a', '', '← Semua dokumen bebas');
    balik.href = 'bebas.html';
    k.wadah.appendChild(balik);
    var kartu = el('div', 'kartu');
    tambah(kartu, el('h2', '', d.ket || '(tanpa keterangan)'));
    var dl = el('dl', 'rinci');
    [['Dibuat', d.dibuat], ['Pembuat', d.pembuat], ['Tim', d.tim]].forEach(function (pas) {
      dl.appendChild(el('dt', '', pas[0]));
      dl.appendChild(el('dd', '', pas[1] || '-'));
    });
    kartu.appendChild(dl);
    if (d.hapus) {
      var hapus = el('button', 'tbl bahaya', 'Hapus dokumen bebas');
      hapus.type = 'button'; hapus.setAttribute('data-hapus', '');
      hapus.addEventListener('click', function () {
        window.pilunBebasDialog.tanyaHapus({ b: k.b, saatSelesai: function (ok) { if (ok) muatDaftar(); } });
      });
      kartu.appendChild(hapus);
    }
    if ((d.berkas || []).length) {
      (d.berkas || []).forEach(function (b) {
        var bar = el('div', 'baris-tbl');
        tambah(bar, el('span', '', b.nama || b.rel));
        var a = el('a', 'tbl kecil', 'Buka');
        a.href = b.url;
        a.target = '_blank'; a.rel = 'noopener';
        bar.appendChild(a);
        if (window.pilunBebasBuka) window.pilunBebasBuka.pasangBaris(bar, k.b, b);
        kartu.appendChild(bar);
      });
    } else {
      kartu.appendChild(el('p', 'kosong', 'Belum ada dokumen di berkas ini.'));
    }
    k.wadah.appendChild(kartu);
    k.wadah.appendChild(formDokumen('Tambah dokumen',
      'Centang dokumen yang ingin ditambahkan, lalu tekan Lanjut. Dokumen bertanda "sudah dibuat" boleh dibuat lagi.', d.sudah.dok));
  }

  async function bebasPasang(wadah, opsi) {
    if (!wadah) return;
    k.wadah = wadah;
    wadah.textContent = '';
    if (!window.pilun || typeof window.pilun.panggil !== 'function') {
      wadah.appendChild(el('p', 'kosong', 'api.js belum termuat.'));
      return;
    }
    if (!window.localStorage || !window.localStorage.getItem('pilun_token')) {
      wadah.appendChild(el('p', 'kosong', 'Anda belum masuk. Masuk lewat halaman daftar.'));
      return;
    }
    var cari = new URLSearchParams(window.location.search || '');
    k.b = cari.get('b') || '';
    wadah.appendChild(el('p', 'kosong', 'Memuat…'));
    if (k.b) muatDetail();
    else muatDaftar();
  }

  window.bebasPasang = bebasPasang;
})();
