/* web/panel_baca_ulang.js - panel baca ulang dokumen (Fitur 16, fungsi #32).
   Dipanggil dokumen.js: window.pilunBacaUlang.buka(keadaan) /
   .tombolBaca(baris, jalur, selesai).
   Susunan mengikuti form lama di sumber/tampilan/detail.html:173-178
   (pemilih jenis + centang timpa + tombol Baca per baris dokumen).
   Kelas CSS yang dipakai sudah ada di web/gaya.css. */
(function () {
  var k = { jalur: '', docx: '', dok: '', rev: '', panel: null, selesai: null, sedang: false, diubah: false };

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

  function bikinPanel() {
    var tirai = el('div', 'tirai'), p = el('aside', 'panel');
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Baca ulang dokumen');
    var kepala = el('div', 'panel-kepala');
    tambah(kepala, el('h2', '', 'Baca ulang — ' + k.docx));
    var tutupBtn = el('button', 'tutup', '×');
    tutupBtn.type = 'button'; tutupBtn.setAttribute('aria-label', 'Tutup');
    tutupBtn.addEventListener('click', function () { tutup(k.diubah); });
    kepala.appendChild(tutupBtn);
    var kaki = el('div', 'panel-kaki');
    tambah(kaki, el('div', 'panel-status kecil', ''));
    var batal = el('button', 'tbl', 'Batal');
    batal.type = 'button'; batal.addEventListener('click', function () { tutup(k.diubah); });
    kaki.appendChild(batal);
    tambah(p, kepala, el('div', 'panel-isi'), kaki);
    tirai.appendChild(p);
    tirai.addEventListener('click', function (e) { if (e.target === tirai) tutup(k.diubah); });
    document.body.appendChild(tirai);
    return tirai;
  }

  // Daftar jenis dokumen dari dok_jenis (INTEGRASI D2: baris membawa peta nomor).
  async function muatJenis() {
    var r = await api('dok_jenis', {});
    var baris = (r.ok && r.data && r.data.baris) || [];
    var pilih = k.panel && k.panel.querySelector('select[name="dok"]');
    if (!pilih) return;
    pilih.textContent = '';
    var oto = document.createElement('option');
    oto.value = ''; oto.textContent = '(deteksi otomatis)'; pilih.appendChild(oto);
    baris.forEach(function (d) {
      var o = document.createElement('option');
      o.value = d.id; o.textContent = d.nama || d.id; pilih.appendChild(o);
    });
    if (k.dok) {
      var ada = baris.some(function (d) { return d.id === k.dok; });
      if (!ada) {
        var o2 = document.createElement('option');
        o2.value = k.dok; o2.textContent = k.dok; pilih.appendChild(o2);
      }
      pilih.value = k.dok;
    }
  }

  function renderAwal() {
    var isi = k.panel.querySelector('.panel-isi');
    isi.textContent = '';
    tambah(isi,
      el('div', 'kecil', 'Nomor yang sudah diketik di dalam file Word dibaca kembali ke perkara ini.'));
    var d = el('dl', 'rinci');
    [['Berkas', k.docx], ['Perkara', k.jalur]].forEach(function (pas) {
      d.appendChild(el('dt', '', pas[0]));
      d.appendChild(el('dd', '', pas[1]));
    });
    isi.appendChild(d);
    var labDok = el('label', 'kecil', 'Jenis dokumen');
    var pilih = document.createElement('select');
    pilih.name = 'dok';
    var oto = document.createElement('option');
    oto.value = ''; oto.textContent = '(deteksi otomatis)'; pilih.appendChild(oto);
    if (k.dok) {
      var o = document.createElement('option');
      o.value = k.dok; o.textContent = k.dok; pilih.appendChild(o);
      pilih.value = k.dok;
    }
    labDok.appendChild(pilih);
    isi.appendChild(labDok);
    var labTimpa = el('label', 'kecil');
    var centang = el('input', '');
    centang.type = 'checkbox'; centang.name = 'timpa';
    tambah(labTimpa, centang, el('span', '', ' Timpa nomor yang sudah ada bila berbeda'));
    isi.appendChild(labTimpa);
    var b = el('button', 'tbl utama', 'Baca');
    b.type = 'button'; b.setAttribute('data-kirim', 'baca');
    b.addEventListener('click', kirim);
    isi.appendChild(b);
    isi.appendChild(el('div', 'baca-hasil'));
  }

  function labelStatus(st) {
    if (st === 'simpan') return 'disimpan';
    if (st === 'beda') return 'beda';
    return 'sama';
  }

  function renderHasil(d) {
    var wadah = k.panel.querySelector('.baca-hasil');
    if (!wadah) return;
    wadah.textContent = '';
    if (!d.hasil || !d.hasil.length) {
      wadah.appendChild(el('div', 'redup', 'Tidak ada nomor terbaca dari dokumen.'));
    }
    (d.hasil || []).forEach(function (x) {
      var teks = x.key + ': ' + x.nilai + ' — ' + labelStatus(x.status);
      if (x.status === 'simpan' && x.lama) teks += ' (sebelumnya ' + x.lama + ')';
      if (x.status === 'beda') teks += ' (data: ' + (x.lama || '(kosong)') + '). Centang timpa lalu Baca lagi.';
      wadah.appendChild(el('div', 'kecil', teks));
    });
    if ((d.pola_rusak || []).length) {
      wadah.appendChild(el('div', 'kecil awas', 'Pola rusak dilewati: ' + d.pola_rusak.join(', ')));
    }
    var tutupBtn = el('button', 'tbl utama', 'Tutup');
    tutupBtn.type = 'button'; tutupBtn.setAttribute('data-tutup', '1');
    tutupBtn.addEventListener('click', function () { tutup(k.diubah); });
    wadah.appendChild(tutupBtn);
  }

  async function kirim() {
    if (k.sedang) return;
    var pilih = k.panel.querySelector('select[name="dok"]');
    var centang = k.panel.querySelector('input[name="timpa"]');
    k.sedang = true; status('Membaca dokumen…');
    var r = await api('dok_baca_ulang', {
      p: k.jalur, docx: k.docx, dok: pilih ? pilih.value : '',
      timpa: !!(centang && centang.checked), rev: k.rev || ''
    });
    k.sedang = false;
    if (!r.ok) {
      if (r.kode === 'perlu_login') status('Sesi habis. Silakan login ulang.', 'bahaya');
      else status('Gagal: ' + (r.pesan || r.kode), 'bahaya');
      return;
    }
    var d = r.data || {};
    k.diubah = !!d.diubah;
    if (d.rev) k.rev = d.rev;
    status('');
    renderHasil(d);
  }

  function tutup(sudah) {
    var tirai = k.panel; k.panel = null;
    if (tirai && tirai.parentNode) tirai.parentNode.removeChild(tirai);
    var selesai = k.selesai;
    k.jalur = ''; k.docx = ''; k.dok = ''; k.rev = ''; k.selesai = null; k.sedang = false; k.diubah = false;
    if (typeof selesai === 'function') { try { selesai(sudah); } catch (e) {} }
  }

  async function buka(keadaan, selesai) {
    keadaan = keadaan || {};
    if (!keadaan.jalur || !keadaan.docx) return;
    if (k.panel) tutup(false);
    k.jalur = keadaan.jalur; k.docx = keadaan.docx; k.dok = keadaan.dok || '';
    k.rev = keadaan.rev || ''; k.selesai = selesai || keadaan.saatSelesai || null;
    k.sedang = false; k.diubah = false;
    k.panel = bikinPanel();
    renderAwal();
    status('');
    await muatJenis();
  }

  // Tombol "Baca ulang" untuk satu baris dok_daftar (dipakai INTEGRASI #3 di dokumen.js).
  function tombolBaca(baris, jalur, saatSelesai) {
    var b = el('button', 'tbl', 'Baca ulang');
    b.type = 'button';
    b.addEventListener('click', function () {
      buka({
        jalur: jalur, docx: (baris && (baris.file || baris.nama)) || '',
        dok: (baris && baris.dok) || '', saatSelesai: saatSelesai
      });
    });
    return b;
  }

  window.pilunBacaUlang = { buka: buka, tutup: function () { tutup(false); }, tombolBaca: tombolBaca, keadaan: k };
})();
