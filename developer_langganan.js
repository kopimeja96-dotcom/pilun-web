/* web/developer_langganan.js - seksi langganan halaman developer (Fitur 22,
   #46 pilihan D): daftar langganan aktif + antrean permintaan + form
   setujui. Kunci privat dimuat dari berkas di mesin developer lewat
   pemilih berkas dan HANYA dipakai di browser untuk menandatangani
   catatan (WebCrypto Ed25519); kunci tidak pernah dikirim ke server.
   Server menghitung `sampai` (dev_langganan_sampai) dan memverifikasi
   tanda tangan ulang sebelum menulis (dev_langganan_setujui).
   Dipanggil developer.js: window.devPasangLangganan(wadah, {saya, diagnosa}).
   Seam uji: window.__devSubtle menggantikan crypto.subtle (jsdom tidak
   mendukung Ed25519); pola __DATA_LAMA_LEMBAR__ Fitur 20. */
(function () {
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
  function devSubtle_() {
    return window.__devSubtle || (window.crypto && window.crypto.subtle) || null;
  }
  // "YYYY-MM-DDTHH:mm:ss" waktu lokal, persis datetime.now().isoformat
  // (timespec="seconds") lama.
  function devDibuatLokal_() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
      'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }
  // Pesan yang ditandatangani — persis _pesan() Python (tanpa spasi).
  function devPesanLangganan_(id, email, sampai, dibuat) {
    return JSON.stringify(['PILUN-LANGGANAN-1', id, email, sampai, dibuat]);
  }
  function devB64KeByte_(b64) {
    var bin = atob(String(b64).replace(/\s+/g, ''));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function devByteKeB64_(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  // PEM PKCS#8 ("BEGIN PRIVATE KEY") -> byte DER. Bukan itu -> galat jelas.
  function devBacaKunciPem_(teks) {
    var isi = String(teks || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
    if (!/-----BEGIN PRIVATE KEY-----/.test(String(teks || '')) || !isi) {
      throw new Error('Berkas kunci harus berformat PEM "BEGIN PRIVATE KEY".');
    }
    return devB64KeByte_(isi);
  }
  function devBacaTeksBerkas_(berkas) {
    if (berkas && typeof berkas.text === 'function') return berkas.text();
    return new Promise(function (selesai, gagal) {
      var baca = new FileReader();
      baca.onload = function () { selesai(String(baca.result || '')); };
      baca.onerror = function () { gagal(new Error('Berkas kunci tidak bisa dibaca.')); };
      baca.readAsText(berkas);
    });
  }
  async function devTandaTanganCatatan_(id, email, sampai, dibuat, berkasKunci) {
    var subtle = devSubtle_();
    if (!subtle) throw new Error('Browser ini tidak mendukung tanda tangan Ed25519. Pakai Chrome terbaru.');
    var teks = await devBacaTeksBerkas_(berkasKunci);
    var der = devBacaKunciPem_(teks);
    var kunci;
    try {
      kunci = await subtle.importKey('pkcs8', der, { name: 'Ed25519' }, false, ['sign']);
    } catch (e) {
      throw new Error('Berkas kunci tidak bisa dipakai untuk tanda tangan Ed25519.');
    }
    var pesan = devPesanLangganan_(id, email, sampai, dibuat);
    var ttd = await subtle.sign({ name: 'Ed25519' }, kunci,
      new TextEncoder().encode(pesan));
    return devByteKeB64_(new Uint8Array(ttd));
  }

  function tabelAktif(aktif) {
    var bungkus = el('div', 'bungkus-tabel');
    if (!aktif.length) { bungkus.appendChild(el('p', 'kosong', 'Tidak ada langganan aktif.')); return bungkus; }
    var t = el('table', 'tabel');
    var thead = document.createElement('thead');
    var tr = document.createElement('tr');
    ['Nama', 'Sampai'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tbody = document.createElement('tbody');
    aktif.forEach(function (a) {
      var r = document.createElement('tr');
      var td1 = el('td', 'pokok', a.nama || a.id);
      td1.setAttribute('data-label', 'Nama');
      r.appendChild(td1);
      var td2 = el('td', '', a.sampai || '-');
      td2.setAttribute('data-label', 'Sampai');
      r.appendChild(td2);
      tbody.appendChild(r);
    });
    t.appendChild(tbody);
    bungkus.appendChild(t);
    return bungkus;
  }

  function devPasangLangganan(wadah, opsi) {
    var d = (opsi && opsi.diagnosa) || {};
    var seksi = el('section');
    seksi.appendChild(el('h2', '', 'Langganan aktif'));
    seksi.appendChild(tabelAktif(d.aktif || []));
    seksi.appendChild(el('h2', '', 'Permintaan aktivasi'));
    var minta = d.minta || { baris: [], total: 0 };
    if (!minta.baris.length) {
      seksi.appendChild(el('p', 'kosong', 'Tidak ada permintaan.'));
    } else {
      var bungkus = el('div', 'bungkus-tabel');
      var t = el('table', 'tabel');
      var thead = document.createElement('thead');
      var tr = document.createElement('tr');
      ['Nama', 'Email', 'Diminta', 'Status', ''].forEach(function (h) { tr.appendChild(el('th', '', h)); });
      thead.appendChild(tr);
      t.appendChild(thead);
      var tbody = document.createElement('tbody');
      minta.baris.forEach(function (b) {
        var r = document.createElement('tr');
        var td1 = el('td', 'pokok', b.nama || b.id);
        td1.setAttribute('data-label', 'Nama');
        r.appendChild(td1);
        [['Email', b.email || '-'], ['Diminta', b.waktu || '-'],
         ['Status', b.sudah_aktif ? 'sudah aktif' : 'menunggu']].forEach(function (pas) {
          var td = el('td', '', pas[1]);
          td.setAttribute('data-label', pas[0]);
          r.appendChild(td);
        });
        var tdAksi = document.createElement('td');
        var tombol = el('button', 'tbl', 'Setujui');
        tombol.type = 'button';
        tombol.setAttribute('data-setujui', b.id);
        tombol.addEventListener('click', function () { bukaFormSetujui(seksi, b); });
        tdAksi.appendChild(tombol);
        r.appendChild(tdAksi);
        tbody.appendChild(r);
      });
      t.appendChild(tbody);
      bungkus.appendChild(t);
      seksi.appendChild(bungkus);
    }
    var tempatForm = el('div');
    tempatForm.id = 'dev-setujui-tempat';
    seksi.appendChild(tempatForm);
    wadah.appendChild(seksi);
  }

  function bukaFormSetujui(seksi, baris) {
    var tempat = seksi.querySelector('#dev-setujui-tempat');
    tempat.textContent = '';
    var form = el('form');
    form.id = 'dev-setujui-form';
    form.appendChild(el('h3', '', 'Setujui langganan: ' + (baris.nama || baris.id)));
    var galat = el('p', 'pita galat');
    galat.hidden = true;
    form.appendChild(galat);
    var sukses = el('p', 'pita');
    sukses.hidden = true;
    form.appendChild(sukses);
    var lblLama = el('label', '', 'Lama langganan');
    var pilih = document.createElement('select');
    pilih.id = 'dev-lama';
    [['1', '1 bulan'], ['3', '3 bulan'], ['6', '6 bulan'], ['12', '12 bulan'],
     ['tanggal', 'sampai tanggal di kanan']].forEach(function (pas) {
      var o = document.createElement('option');
      o.value = pas[0];
      o.textContent = pas[1];
      pilih.appendChild(o);
    });
    lblLama.appendChild(pilih);
    form.appendChild(lblLama);
    var lblTgl = el('label', '', 'Tanggal khusus');
    var inTgl = document.createElement('input');
    inTgl.id = 'dev-tanggal';
    inTgl.type = 'date';
    lblTgl.appendChild(inTgl);
    form.appendChild(lblTgl);
    var lblKunci = el('label', '', 'Berkas kunci rahasia (.pem)');
    var inKunci = document.createElement('input');
    inKunci.id = 'dev-kunci';
    inKunci.type = 'file';
    inKunci.accept = '.pem';
    lblKunci.appendChild(inKunci);
    form.appendChild(lblKunci);
    form.appendChild(el('p', 'sub', 'Kunci hanya dipakai di browser ini untuk menandatangani catatan; kunci tidak pernah dikirim ke server.'));
    var kirim = el('button', 'tbl utama', 'Setujui dan terbitkan');
    kirim.type = 'submit';
    form.appendChild(kirim);
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      galat.hidden = true;
      sukses.hidden = true;
      var lama = pilih.value;
      var tanggal = inTgl.value || '';
      if (!inKunci.files || !inKunci.files[0]) {
        galat.textContent = 'Pilih berkas kunci rahasia dulu.';
        galat.hidden = false;
        return;
      }
      try {
        var s = await api('dev_langganan_sampai', { lama: lama, tanggal: tanggal });
        if (!s.ok) throw new Error(s.pesan || s.kode);
        var sampai = s.data.sampai;
        var dibuat = devDibuatLokal_();
        var ttd = await devTandaTanganCatatan_(baris.id, baris.email, sampai, dibuat, inKunci.files[0]);
        var hasil = await api('dev_langganan_setujui', {
          id: baris.id, lama: lama, tanggal: tanggal,
          catatan: { id: baris.id, email: baris.email, sampai: sampai, dibuat: dibuat, ttd: ttd }
        });
        if (!hasil.ok) throw new Error(hasil.pesan || hasil.kode);
        sukses.textContent = 'Langganan ' + hasil.data.nama + ' aktif sampai ' + hasil.data.sampai + '.';
        sukses.hidden = false;
        inKunci.value = '';
      } catch (e) {
        galat.textContent = 'Gagal menyetujui: ' + String(e && e.message || e);
        galat.hidden = false;
      }
    });
    tempat.appendChild(form);
  }

  window.devPasangLangganan = devPasangLangganan;
})();
