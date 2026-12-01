/**
 * Halaman Kelola Tindak Pidana (Fitur 19, #48) — mengikuti
 * /developer/tindak-pidana aplikasi lama (pilun_tp.py K171/K176/K232).
 * Dipasang ke elemen yang diberikan: window.tpPasang(elemen, {saya}).
 * Butuh window.pilun (api.js). Khusus pengelola.
 */
(function () {
  function $(id) { return document.getElementById(id); }
  function buat(tag, isi, kelas) {
    var e = document.createElement(tag);
    if (isi !== undefined && isi !== null) e.textContent = isi;
    if (kelas) e.className = kelas;
    return e;
  }
  function rapat(v) { return String(v || '').replace(/\s+/g, ' ').trim(); }
  function buatOpsi(nilai, teks) {
    var o = document.createElement('option');
    o.value = nilai; o.textContent = teks;
    return o;
  }

  window.tpPasang = async function (wadah, opsi) {
    wadah.innerHTML = '';
    var saya = (opsi && opsi.saya) || {};
    if ((saya.peran || []).indexOf('pengelola') === -1) {
      wadah.appendChild(buat('p', 'Halaman ini hanya untuk pengelola.', 'pita galat'));
      return;
    }
    if (!window.pilun || typeof window.pilun.panggil !== 'function') {
      wadah.appendChild(buat('p', 'api.js belum punya panggil()', 'pita galat'));
      return;
    }
    var panggil = window.pilun.panggil.bind(window.pilun);

    var data = [];
    var terpilih = -1;
    var asal = { pidana: '', pasal: '' };

    var ket = buat('div', '', 'kecil');
    ket.id = 'tp-jumlah';
    var catatan = buat('div', 'Daftar ini mengisi pilihan Tindak Pidana, Pasal, dan Uraian Pasal di form perkara baru. Perubahan langsung berlaku tanpa menyalakan ulang aplikasi. Perkara yang sudah dibuat tidak ikut berubah.', 'kecil');
    function pitaTersembunyi(id, kelas) { var e = buat('div', '', kelas); e.id = id; e.hidden = true; return e; }
    var pesan = pitaTersembunyi('tp-pesan', 'pita');
    var galat = pitaTersembunyi('tp-galat', 'pita galat');

    // --- kartu cari ---
    var kartuCari = buat('div', null, 'kartu');
    kartuCari.appendChild(buat('h2', 'Cari'));
    var labelCari = buat('label', 'Nama, nomor pasal, atau isi uraian');
    var cari = document.createElement('input');
    cari.type = 'search'; cari.id = 'tp-cari';
    cari.placeholder = 'Ketik untuk mencari, lalu klik hasilnya';
    cari.autocomplete = 'off'; cari.className = 'isi';
    labelCari.appendChild(cari);
    kartuCari.appendChild(labelCari);
    var hasil = buat('div', null, '');
    hasil.id = 'tp-cari-hasil'; hasil.hidden = true;
    var petunjuk = buat('div', 'Hasil pencarian tampil di sini.', 'kosong');
    petunjuk.id = 'tp-cari-petunjuk';
    kartuCari.appendChild(hasil);
    kartuCari.appendChild(petunjuk);

    // --- form tambah/ubah ---
    var form = document.createElement('form');
    form.id = 'tp-form'; form.className = 'kartu'; form.autocomplete = 'off';
    var judul = buat('h2', 'Tambah baru');
    judul.id = 'tp-judul';
    form.appendChild(judul);
    var labelPilih = buat('label', 'Pilih: tambah baru, atau baris yang ingin diubah/dihapus (ketik untuk mencari)');
    var pilih = document.createElement('select');
    pilih.id = 'tp-pilih'; pilih.className = 'isi';
    labelPilih.appendChild(pilih);
    form.appendChild(labelPilih);
    var medan = {};
    [
      { id: 'tp-pidana', label: 'Tindak Pidana', tag: 'input', maks: 300, wajib: true },
      { id: 'tp-pasal', label: 'Pasal', tag: 'textarea', baris: 2, maks: 600, wajib: true },
      { id: 'tp-uraian', label: 'Uraian Pasal', tag: 'textarea', baris: 6, maks: 8000 }
    ].forEach(function (m) {
      var label = buat('label', m.label);
      var e = document.createElement(m.tag);
      e.id = m.id; e.className = 'isi';
      if (m.tag === 'input') { e.type = 'text'; e.autocomplete = 'off'; }
      if (m.baris) e.rows = m.baris;
      e.maxLength = m.maks;
      if (m.wajib) e.required = true;
      label.appendChild(e);
      form.appendChild(label);
      medan[m.id] = e;
    });
    var pidana = medan['tp-pidana'];
    var pasal = medan['tp-pasal'];
    var uraian = medan['tp-uraian'];
    var utama = buat('button', 'Tambah', 'tbl utama');
    utama.type = 'submit'; utama.id = 'tp-utama';
    utama.style.marginTop = '8px';
    var hapus = buat('button', 'Hapus', 'tbl bahaya');
    hapus.type = 'button'; hapus.id = 'tp-hapus';
    hapus.hidden = true; hapus.disabled = true;
    hapus.style.marginLeft = '8px';
    form.appendChild(utama);
    form.appendChild(hapus);

    // --- dialog hapus (markup statis, tanpa data pemakai) ---
    var dlg = document.createElement('dialog');
    dlg.id = 'tp-hapus-dlg';
    dlg.innerHTML = '<div><h2>Hapus baris ini?</h2><p id="tp-hapus-nama"></p>' +
      '<p>Baris ini akan dihapus dari daftar rujukan. Perkara yang sudah dibuat tidak ikut berubah.</p></div>' +
      '<div><button type="button" id="tp-hapus-batal" class="tbl">Batal</button>' +
      '<button type="button" id="tp-hapus-ya" class="tbl bahaya" style="margin-left:8px">Ya, hapus</button></div>';
    var batal = dlg.querySelector('#tp-hapus-batal');
    var ya = dlg.querySelector('#tp-hapus-ya');

    wadah.appendChild(ket);
    wadah.appendChild(catatan);
    wadah.appendChild(pesan);
    wadah.appendChild(galat);
    wadah.appendChild(kartuCari);
    wadah.appendChild(form);
    wadah.appendChild(dlg);

    function atur() {
      var i = pilih.value === '' ? -1 : parseInt(pilih.value, 10);
      var x = (i >= 0 && i < data.length) ? data[i] : null;
      terpilih = x ? i : -1;
      asal = x ? { pidana: x.pidana || '', pasal: x.pasal || '' } : { pidana: '', pasal: '' };
      pidana.value = x ? (x.pidana || '') : '';
      pasal.value = x ? (x.pasal || '') : '';
      uraian.value = x ? (x.uraian || '') : '';
      utama.textContent = x ? 'Simpan perubahan' : 'Tambah';
      hapus.hidden = !x;
      hapus.disabled = !x;
      judul.textContent = x ? ('Ubah atau hapus baris ' + (i + 1)) : 'Tambah baru';
    }

    async function muat(pertahankan) {
      var r = await panggil('tp_daftar');
      if (!r.ok) {
        galat.textContent = r.pesan || 'Gagal memuat daftar.';
        galat.hidden = false;
        return false;
      }
      data = (r.data && r.data.daftar) || [];
      ket.textContent = data.length + ' baris';
      pilih.innerHTML = '';
      pilih.appendChild(buatOpsi('', '+ Tambah baru'));
      data.forEach(function (x, i) {
        pilih.appendChild(buatOpsi(String(i), (i + 1) + '. ' + (x.pidana || '') + ' — ' + String(x.pasal || '').slice(0, 80)));
      });
      if (pertahankan && terpilih >= 0 && terpilih < data.length &&
          rapat(data[terpilih].pidana) === rapat(asal.pidana) &&
          rapat(data[terpilih].pasal) === rapat(asal.pasal)) {
        pilih.value = String(terpilih);
      } else {
        terpilih = -1;
        asal = { pidana: '', pasal: '' };
        pilih.value = '';
      }
      atur();
      return true;
    }

    function cariTp() {
      var k = cari.value.toLowerCase().split(' ').filter(Boolean);
      hasil.textContent = '';
      petunjuk.hidden = k.length > 0;
      if (!k.length) { hasil.hidden = true; return; }
      var n = 0;
      data.forEach(function (x, i) {
        var t = ((x.pidana || '') + ' ' + (x.pasal || '') + ' ' + (x.uraian || '')).toLowerCase();
        if (!k.every(function (w) { return t.indexOf(w) >= 0; })) return;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'tbl';
        b.appendChild(buat('b', (i + 1) + '. ' + (x.pidana || '')));
        b.appendChild(buat('span', String(x.pasal || '').slice(0, 90)));
        b.addEventListener('click', function () {
          pilih.value = String(i);
          pilih.dispatchEvent(new window.Event('change', { bubbles: true }));
          if (form.scrollIntoView) form.scrollIntoView();
        });
        hasil.appendChild(b);
        n++;
      });
      if (!n) hasil.appendChild(buat('div', 'Tidak ada yang cocok.', 'kosong'));
      hasil.hidden = false;
    }

    async function kirimHapus() {
      if (terpilih < 0) return;
      var r = await panggil('tp_hapus', { i: terpilih, asal_pidana: asal.pidana, asal_pasal: asal.pasal });
      if (!r.ok) {
        galat.textContent = r.pesan || 'Gagal menghapus.';
        galat.hidden = false;
        return;
      }
      pesan.textContent = 'Dihapus: ' + (r.data.pidana || '') + '.';
      pesan.hidden = false;
      await muat(false);
    }

    pilih.addEventListener('change', atur);
    cari.addEventListener('input', cariTp);
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      galat.hidden = true;
      pesan.hidden = true;
      var isi = { pidana: pidana.value, pasal: pasal.value, uraian: uraian.value };
      var r;
      if (terpilih >= 0) {
        r = await panggil('tp_ubah', { i: terpilih, asal_pidana: asal.pidana, asal_pasal: asal.pasal,
          pidana: isi.pidana, pasal: isi.pasal, uraian: isi.uraian });
      } else {
        r = await panggil('tp_tambah', isi);
      }
      if (!r.ok) {
        galat.textContent = r.pesan || 'Gagal menyimpan.';
        galat.hidden = false;
        return;
      }
      pesan.textContent = (terpilih >= 0 ? 'Disimpan: ' : 'Ditambahkan: ') + (r.data.pidana || '') + '.';
      pesan.hidden = false;
      await muat(terpilih >= 0);
    });
    hapus.addEventListener('click', function () {
      if (terpilih < 0) return;
      if (dlg && typeof dlg.showModal === 'function') {
        $('tp-hapus-nama').textContent = asal.pidana + ' - ' + asal.pasal;
        try { dlg.showModal(); return; } catch (err) { /* jatuh ke confirm */ }
      }
      if (window.confirm('Hapus baris ini dari daftar?')) kirimHapus();
    });
    ya.addEventListener('click', function () {
      if (typeof dlg.close === 'function') dlg.close();
      kirimHapus();
    });
    batal.addEventListener('click', function () {
      if (typeof dlg.close === 'function') dlg.close();
    });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg && typeof dlg.close === 'function') dlg.close();
    });

    await muat(false);
  };
})();
