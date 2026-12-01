/* web/detail.js - halaman detail perkara (hanya baca). Butuh window.pilun dari api.js.
   Alamat: detail.html?p=<jalur perkara.json> */
(function () {
  var SINGKATAN = ['lp', 'nik', 'hp', 'ttl',
    'jk', 'pn', 'ba', 'sp', 'tsk', 'spdp', 'sp2hp',
    'stp', 'spgl'];
  var jalur = new URLSearchParams(location.search).get('p') || '';
  var keadaan = { jalur: jalur, isi: null, rev: '', boleh_kelola: false, boleh_tunjuk: false, boleh_hapus: false, boleh_kerja: true, alasan_kerja: '' };

  function $(id) { return document.getElementById(id); }
  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }
  function objek(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function ambil(o, titik) {
    return titik.split('.').reduce(function (a, k) {
      return a && a[k] !== undefined ? a[k] : '';
    }, o);
  }

  // terlapor_nama dalam kelompok terlapor -> "Nama"; sp_kap -> "SP kap"
  function label(k, grup) {
    if (grup && k.indexOf(grup + '_') === 0) k = k.slice(grup.length + 1);
    return k.split('_').map(function (s, i) {
      if (SINGKATAN.indexOf(s) >= 0) return s.toUpperCase();
      return i === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s;
    }).join(' ');
  }

  function rinci(o, grup) {
    var d = el('dl', 'rinci');
    Object.keys(o).forEach(function (k) {
      d.appendChild(el('dt', '', label(k, grup)));
      var dd = el('dd');
      dd.appendChild(nilai(o[k]));
      d.appendChild(dd);
    });
    return d;
  }

  function nilai(v) {
    if (Array.isArray(v)) {
      if (!v.length) return document.createTextNode('-');
      if (!objek(v[0])) return document.createTextNode(v.join('\n'));
      var w = el('div');
      v.forEach(function (butir, i) {
        var b = el('div', 'butir');
        b.appendChild(el('div', 'judul-butir', '#' + (i + 1)));
        b.appendChild(rinci(butir));
        w.appendChild(b);
      });
      return w;
    }
    if (objek(v)) return rinci(v);
    return document.createTextNode(v === undefined || v === null || v === '' ? '-' : String(v));
  }
  function galat(pesan) {
    $('pita').hidden = !pesan;
    $('pita').textContent = pesan || '';
  }

  function keLogin() {
    sessionStorage.setItem('pilun_kembali', location.href);
    location.replace('index.html');
  }

  function renderRingkas(isi) {
    var r = $('ringkas');
    r.textContent = '';
    var lp = ambil(isi, 'nomor.lp');
    var nama = ambil(isi, 'tersangka.tersangka_nama') || ambil(isi, 'terlapor.terlapor_nama');
    var status = ambil(isi, 'kelola.status');
    $('judul').textContent = lp || 'Detail perkara';
    document.title = (lp || 'Detail perkara') + ' - PILUN';
    var h = el('h2', '', nama || '(tanpa nama)');
    if (status) { h.appendChild(document.createTextNode(' ')); h.appendChild(el('span', 'lencana', status)); }
    r.appendChild(h);
    var baris = [ambil(isi, 'kelola.unit'), ambil(isi, 'kelola.penyidik_utama'), ambil(isi, 'perkara.pasal')]
      .filter(Boolean).join(' \u00b7 ');
    r.appendChild(el('div', 'redup kecil', baris || jalur));
    r.hidden = false;
  }

  function render(isi) {
    var w = $('isi');
    w.textContent = '';
    renderRingkas(isi);
    Object.keys(isi).forEach(function (g, i) {
      var d = el('details', 'lipat');
      if (i === 0) d.open = true;
      d.appendChild(el('summary', '', label(g)));
      var b = el('div', 'isi');
      b.appendChild(objek(isi[g]) ? rinci(isi[g], g) : nilai(isi[g]));
      d.appendChild(b);
      w.appendChild(d);
    });
  }

  async function muat() {
    galat('');
    if (!jalur) return galat('Alamat tidak memuat perkara. Buka dari halaman daftar.');
    if (!window.pilun) return galat('api.js belum termuat di halaman ini.');
    if (!localStorage.getItem('pilun_token')) return keLogin();
    // Fitur 20 (I-9): path lama: dibuka sebagai kartu rincian data lama, bukan perkara.
    if (jalur.indexOf('lama:') === 0) return muatLama();
    var w = $('isi');
    w.textContent = '';
    w.appendChild(el('div', 'muat', 'Memuat perkara...'));
    var r = await window.pilun.perkara(jalur);
    if (!r.ok) {
      if (r.kode === 'perlu_login') return keLogin();
      w.textContent = '';
      return galat((r.pesan || 'Gagal memuat perkara') + ' (' + r.kode + ')');
    }
    var d = r.data || {};
    keadaan.isi = objek(d.isi) ? d.isi : d;
    keadaan.rev = d.rev || '';
    keadaan.boleh_kelola = !!d.boleh_kelola;
    keadaan.boleh_tunjuk = !!d.boleh_tunjuk;
    keadaan.boleh_hapus = !!d.boleh_hapus;
    // P1 (PEMBALIKAN-P1): boleh_kerja dari backend; bila balasan lama tanpa
    // field itu, jatuh ke aturan lama (izin === 'edit').
    bolehKerja = d.boleh_kerja === undefined ? null : !!d.boleh_kerja;
    keadaan.boleh_kerja = bolehKerja === null ? (d.izin === 'edit') : bolehKerja;
    keadaan.alasan_kerja = d.alasan_kerja || '';
    keadaan.label = ambil(keadaan.isi, 'nomor.lp') || '';
    izin = d.izin === 'edit' ? 'edit' : 'baca';
    // Spanduk "Hanya melihat" setia detail.html lama (K129): hanya bila tidak
    // berhak kerja dan ada alasan; bila berhak, pita tetap tersembunyi.
    if (!keadaan.boleh_kerja && keadaan.alasan_kerja) galat('Hanya melihat: ' + keadaan.alasan_kerja);
    pasangDokumen();
    render(keadaan.isi);
    $('aksi').hidden = false;
    // Fitur 17B (#22): simpan info kunci + pasang kotak info/tombol
    // paksa-buka (modul detail_paksa.js); data lama tidak punya kunci.
    keadaan.kunci = (d.kunci && typeof d.kunci === 'object') ? d.kunci : null;
    keadaan.kunci_saya = !!d.kunci_saya;
    if (window.pilunDetailPaksa && typeof window.pilunDetailPaksa.pasang === 'function') {
      window.pilunDetailPaksa.pasang(keadaan, muat);
    }
    // tombol Edit muncul setelah kelola.js (#3c) terpasang; dimatikan bila
    // tidak berhak kerja, setia detail.html lama (tombol disabled + title alasan)
    $('tblEdit').hidden = !(window.pilunKelola && typeof window.pilunKelola.buka === 'function');
    $('tblEdit').disabled = !keadaan.boleh_kerja;
    $('tblEdit').title = keadaan.boleh_kerja ? '' : keadaan.alasan_kerja;
    // tombol Kelola perkara (Fitur 05): hanya bila modul panel ada dan berhak mengelola/menunjuk
    $('tblKelola').hidden = !(window.pilunPanelKelola && typeof window.pilunPanelKelola.buka === 'function' &&
      (keadaan.boleh_kelola || keadaan.boleh_tunjuk));
    $('tblKelola').disabled = !keadaan.boleh_kerja;
    $('tblKelola').title = keadaan.boleh_kerja ? '' : keadaan.alasan_kerja;
    // tombol Arsipkan perkara (Fitur 11): hanya bila modul panel ada dan berhak mengarsipkan;
    // hapus hanya bila boleh_hapus dan berhak kerja (detail.html lama: boleh_hapus and not nonaktif)
    $('tblArsip').hidden = !(window.pilunPanelArsip && typeof window.pilunPanelArsip.buka === 'function' &&
      keadaan.boleh_hapus && keadaan.boleh_kerja);
  }


  // Fitur 20 (I-9): rincian baris lama (hanya-lihat + tandai selesai bila berhak).
  async function muatLama() {
    var w = $('isi');
    w.textContent = '';
    w.appendChild(el('div', 'muat', 'Memuat data lama...'));
    var r = await window.pilun.panggil('data_lama_detail', { id: jalur.slice(5) });
    if (!r.ok) {
      if (r.kode === 'perlu_login') return keLogin();
      w.textContent = '';
      return galat((r.pesan || 'Gagal memuat data lama') + ' (' + r.kode + ')');
    }
    var d = r.data || {};
    $('judul').textContent = d.lpm || 'Data lama';
    document.title = (d.lpm || 'Data lama') + ' - PILUN';
    $('ringkas').hidden = true;
    $('aksi').hidden = true;
    w.textContent = '';
    if (!window.dataLama) return galat('data_lama.js belum termuat di halaman ini.');
    w.appendChild(window.dataLama.kartuRincian(d, {
      bolehTulis: !!d.boleh_tulis,
      onSelesai: async function (kode) {
        var r2 = await window.pilun.panggil('data_lama_selesai', { id: d.id, kode: kode });
        if (!r2.ok) return galat((r2.pesan || 'Gagal menandai selesai') + ' (' + r2.kode + ')');
        muatLama();
      }
    }));
  }

  async function tampilSaya() {
    if (!window.pilun || !localStorage.getItem('pilun_token')) return;
    var r = await window.pilun.saya();
    if (r.ok && r.data) {
      $('saya').textContent = r.data.email || r.data.nama || '';
    }
  }

  // panel Buat dokumen (dokumen.js) - hanya bila modulnya ada
  // P1: bolehEdit memakai boleh_kerja bila backend mengirimnya, bila tidak
  // jatuh ke aturan lama (izin === 'edit').
  var izin = null;
  var bolehKerja = null;
  function pasangDokumen() {
    var wadah = document.getElementById('dokumen');
    if (!wadah || typeof window.dokPasang !== 'function') return;
    window.dokPasang(wadah, {
      jalur: jalur,
      bolehEdit: bolehKerja === null ? (izin === null ? true : izin === 'edit') : bolehKerja,
      saatRev: function (r) { keadaan.rev = r; }
    });
  }

  window.pilunDetail = { keadaan: keadaan, muat: muat, render: render, label: label, galat: galat };

  document.addEventListener('DOMContentLoaded', function () {
    $('tblMuat').addEventListener('click', muat);
    $('tblEdit').addEventListener('click', function () { window.pilunKelola.buka(keadaan); });
    $('tblKelola').addEventListener('click', function () {
      window.pilunPanelKelola.buka(keadaan, function (sudah) { if (sudah) muat(); });
    });
    $('tblArsip').addEventListener('click', function () {
      window.pilunPanelArsip.buka(keadaan, function (sudah) { if (sudah) location.replace('arsip.html'); });
    });
    muat();
    tampilSaya();
  });
})();
