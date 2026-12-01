/* web/dokumen.js - panel "Buat dokumen" (M3). Dipanggil detail.js: dokPasang(elemen, { jalur, bolehEdit, saatRev }) */
(function () {
  var jenis = null;      // daftar jenis, dimuat sekali
  var opsiAktif = null;

  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas; if (teks !== undefined) e.textContent = teks;
    return e;
  }
  function api(aksi, param) {
    if (!window.pilun || typeof window.pilun.panggil !== 'function') {
      return Promise.resolve({ ok: false, kode: 'api_lama', pesan: 'api.js belum punya panggil()' });
    }
    try { return Promise.resolve(window.pilun.panggil(aksi, param || {})); }
    catch (e) { return Promise.resolve({ ok: false, kode: 'jaringan', pesan: String(e && e.message || e) }); }
  }

  function pesan(wadah, teks, galat) {
    var p = wadah.querySelector('.dok-pesan');
    if (!p) return;
    p.textContent = teks || '';
    p.className = 'dok-pesan kecil' + (galat ? ' bahaya' : '');
  }

  function bikin(wadah, opsi) {
    wadah.innerHTML = '';
    var kartu = el('div', 'kartu');
    kartu.appendChild(el('h2', '', 'Buat dokumen'));

    var lab = el('label', 'isian');
    lab.appendChild(el('span', '', 'Jenis dokumen'));
    var pilih = el('select', 'isi');
    pilih.appendChild(el('option', '', 'Memuat…'));
    pilih.disabled = true;
    lab.appendChild(pilih);
    kartu.appendChild(lab);
    kartu.appendChild(el('div', 'dok-label'));

    var baris = el('div', 'baris-tbl');
    var buat = el('button', 'tbl utama', 'Buat');
    buat.type = 'button'; buat.disabled = true;
    baris.appendChild(buat);
    kartu.appendChild(baris);

    kartu.appendChild(el('div', 'dok-pesan kecil', ''));
    var hasil = el('div', 'dok-hasil kecil');
    kartu.appendChild(hasil);

    wadah.appendChild(kartu);

    // Kartu "Dokumen terbuat" (Fitur 06): daftar .docx di folder perkara.
    var kartuDaftar = el('div', 'kartu dok-daftar-kartu');
    kartuDaftar.appendChild(el('h2', '', 'Dokumen terbuat'));
    kartuDaftar.appendChild(el('div', 'dok-daftar kecil', 'Memuat…'));
    wadah.appendChild(kartuDaftar);
    muatDaftar(kartuDaftar, opsi);

    if (opsi && opsi.bolehEdit === false) {
      pilih.disabled = true;
      buat.disabled = true;
      pesan(wadah, 'Anda hanya bisa membaca; pembuatan dokumen perlu izin edit.');
      return;
    }
    buat.addEventListener('click', function () {
      if (window.pilunIsian && typeof window.pilunIsian.buka === 'function') bukaPanelIsian(wadah, pilih, buat, hasil, opsi);
      else buatDokumen(wadah, pilih, buat, hasil, opsi); });
    if (window.pilunNomor) { var catat = el('button', 'tbl', 'Catat nomor'); catat.type = 'button'; catat.addEventListener('click', function () { window.pilunNomor.buka({ mode: 'catat', jalur: (opsi && opsi.jalur) || '' }, function (ok) { if (ok) { jenis = null; isiJenis(wadah, pilih, buat, opsi); muatDaftar(kartuDaftar, opsi); } }); }); baris.appendChild(catat); }
    isiJenis(wadah, pilih, buat, opsi);
  }

  async function isiJenis(wadah, pilih, buat, opsi) {
    if (!jenis) {
      pesan(wadah, 'Memuat jenis dokumen…');
      var r = await api('dok_jenis', { p: (opsi && opsi.jalur) || '' });
      if (r.ok && r.data && r.data.baris) jenis = r.data.baris;
      else { pesan(wadah, 'Tidak bisa memuat jenis: ' + (r.pesan || r.kode), true); return; }
    }
    pilih.innerHTML = '';
    if (!jenis.length) {
      pilih.appendChild(el('option', '', '(tidak ada jenis dokumen)'));
      pesan(wadah, 'Belum ada jenis dokumen di config/dokumen.json.', true);
      return;
    }
    jenis.forEach(function (b) {
      var o = el('option', '', b.nama + (b.bernomor ? ' — bernomor' : ''));
      o.value = b.id;
      pilih.appendChild(o);
    });
    pilih.disabled = false;
    pilih.onchange = function () { tampilKunci(wadah, pilih, buat); };
    tampilKunci(wadah, pilih, buat);
  }

  // Fitur 07: gerbang tahap & syarat dasar tampil sebelum Buat ditekan.
  // Fitur 08: jenis berulang menampilkan isian label (+ info tanggal).
  function tampilKunci(wadah, pilih, buat) {
    var b = null;
    (jenis || []).forEach(function (x) { if (x.id === pilih.value) b = x; });
    var wadahLabel = wadah.querySelector('.dok-label');
    if (wadahLabel) {
      wadahLabel.innerHTML = '';
      if (b && b.berulang && b.label) {
        var namaLabel = { saksi_nama: 'Nama saksi', pihak_nama: 'Nama pihak', tersangka_nama: 'Nama tersangka' }[b.label] || 'Label';
        var lab = el('label', 'isian');
        lab.appendChild(el('span', '', namaLabel + ' (boleh kosong)'));
        var inp = el('input', 'isi');
        inp.type = 'text'; inp.placeholder = namaLabel; inp.autocomplete = 'off';
        lab.appendChild(inp);
        wadahLabel.appendChild(lab);
      }
      if (b && b.nama_tanggal) wadahLabel.appendChild(el('div', 'kecil redup', 'Tanggal surat: hari ini.'));
    }
    if (!b) { buat.disabled = true; pesan(wadah, 'Pilih jenis lalu tekan Buat.'); return; }
    if (b.terkunci) {
      buat.disabled = true;
      pesan(wadah, 'Belum bisa dibuat: ' + b.terkunci + '.', true);
      return;
    }
    if (b.kurang && b.kurang.length) {
      buat.disabled = true;
      pesan(wadah, 'Perlu dokumen dasar dulu: ' + b.kurang.map(function (k) { return k.nama; }).join(', ') + '.', true);
      return;
    }
    buat.disabled = false;
    pesan(wadah, 'Pilih jenis lalu tekan Buat.');
  }

  // Hasil pembuatan (dipakai jalur panel dan jalur langsung).
  function tampilHasil(wadah, pilih, tombol, hasil, opsi, d) {
    var nama = (d.berkas && d.berkas.nama) || 'dokumen.docx';
    pesan(wadah, 'Dokumen dibuat.');
    var a = el('a', '', 'Unduh ' + nama);
    a.href = (d.berkas && d.berkas.url) || '#';
    a.target = '_blank';
    a.rel = 'noopener';
    hasil.appendChild(a);
    if (d.surat && d.surat.nomor) hasil.appendChild(el('div', '', 'Nomor: ' + d.surat.nomor));
    if (d.agenda) hasil.appendChild(el('div', '', 'Salinan: ' + d.agenda.file + (d.agenda.nomor ? ' — Nomor: ' + d.agenda.nomor : '')));
    if (d.kosong && d.kosong.length) hasil.appendChild(el('div', 'redup', 'Isian kosong: ' + d.kosong.join(', ')));
    if (d.blok) hasil.appendChild(el('div', 'redup', d.blok + ' blok {% %} belum diproses.'));
    var kartuDaftar = wadah.querySelector('.dok-daftar-kartu');
    if (kartuDaftar) muatDaftar(kartuDaftar, opsi);
    // Gerbang bisa berubah sesudah dokumen terbuat: muat ulang jenis.
    jenis = null;
    isiJenis(wadah, pilih, tombol, opsi);
    if (typeof opsi.saatRev === 'function' && d.rev) { try { opsi.saatRev(d.rev); } catch (e) { /* abaikan */ } }
  }

  // Jalur langsung (cadangan bila panel_isian.js belum termuat).
  async function buatDokumen(wadah, pilih, tombol, hasil, opsi) {
    var jns = pilih.value;
    if (!jns) return;
    tombol.disabled = true;
    pesan(wadah, 'Membuat dokumen…');
    hasil.innerHTML = '';
    var param = { p: (opsi && opsi.jalur) || '', jenis: jns };
    var inpLabel = wadah.querySelector('.dok-label input');
    if (inpLabel && inpLabel.value.trim()) param.label = inpLabel.value.trim();
    var r = await api('dok_buat', param);
    tombol.disabled = false;
    if (!r.ok) { pesan(wadah, 'Gagal: ' + (r.pesan || r.kode), true); return; }
    tampilHasil(wadah, pilih, tombol, hasil, opsi, r.data || {});
  }

  // Jalur utama (Fitur 10): buka panel isian, lalu tampilkan hasil.
  function bukaPanelIsian(wadah, pilih, tombol, hasil, opsi) {
    var jns = pilih.value;
    if (!jns) return;
    var b = null;
    (jenis || []).forEach(function (x) { if (x.id === jns) b = x; });
    var inpLabel = wadah.querySelector('.dok-label input');
    var label = (inpLabel && inpLabel.value.trim()) || '';
    hasil.innerHTML = '';
    window.pilunIsian.buka({
      jalur: (opsi && opsi.jalur) || '', jenis: jns, nama: (b && b.nama) || jns, label: label,
      saatSelesai: function (data) {
        if (!data) return;
        tampilHasil(wadah, pilih, tombol, hasil, opsi, data);
      }
    });
  }

  function barisDokumen(b, jalur, muatUlang) {
    var w = el('div', 'dok-baris');
    var a = el('a', '', b.nama || b.file);
    a.href = b.url || '#';
    a.target = '_blank';
    a.rel = 'noopener';
    w.appendChild(a);
    if (b.belum) { w.appendChild(document.createTextNode(' ')); w.appendChild(el('span', 'lencana bahaya', 'belum bernomor')); }
    (b.kunci || []).forEach(function (k) {
      w.appendChild(el('div', 'kecil redup', k.key + ': ' + (k.nilai || '(kosong)')));
    });
    if (window.pilunBacaUlang) w.appendChild(window.pilunBacaUlang.tombolBaca(b, jalur, muatUlang));
    if (window.pilunNomor && ((b.kunci || []).some(function (x) { return !x.nilai; }) || !b.dok)) w.appendChild(window.pilunNomor.tombolIsi(b, jalur, muatUlang));
    if (b.diubah) w.appendChild(el('div', 'kecil redup', 'Diubah: ' + String(b.diubah).slice(0, 10)));
    return w;
  }

  // Daftar dokumen yang sudah terbuat (Fitur 06): kelompok per tahap + kronologi.
  async function muatDaftar(kartu, opsi) {
    var wadah = kartu.querySelector('.dok-daftar');
    if (!wadah) return;
    wadah.textContent = 'Memuat…';
    var r = await api('dok_daftar', { p: (opsi && opsi.jalur) || '' });
    if (!r.ok) { wadah.textContent = 'Tidak bisa memuat daftar: ' + (r.pesan || r.kode); return; }
    var d = r.data || {};
    wadah.textContent = '';
    var kelompok = d.kelompok || [];
    if (!kelompok.length) {
      wadah.appendChild(el('div', 'redup', 'Belum ada dokumen terbuat di perkara ini.'));
    }
    kelompok.forEach(function (k) {
      var lipat = el('details', 'lipat');
      if (k.buka) lipat.open = true;
      lipat.appendChild(el('summary', '', k.tahap + ' (' + k.baris.length + ' dokumen' +
        (k.belum ? ', ' + k.belum + ' belum bernomor' : '') + ')'));
      var isi = el('div', 'isi');
      (k.baris || []).forEach(function (b) { isi.appendChild(barisDokumen(b, (opsi && opsi.jalur) || '', function () { muatDaftar(kartu, opsi); })); });
      lipat.appendChild(isi);
      wadah.appendChild(lipat);
    });
    var kro = d.kronologi || [];
    if (kro.length) {
      wadah.appendChild(el('h3', '', 'Kronologi'));
      var ul = el('ul', 'kronologi');
      kro.forEach(function (x) {
        var li = el('li', x.kosong ? 'redup' : '');
        li.appendChild(el('strong', '', x.label + ': '));
        li.appendChild(document.createTextNode(x.teks));
        ul.appendChild(li);
      });
      wadah.appendChild(ul);
    }
  }

  /** Pintu masuk: pasang panel di elemen tertentu. */
  function dokPasang(elemen, opsi) {
    if (!elemen) return;
    opsi = opsi || {};
    opsiAktif = opsi;
    bikin(elemen, opsi);
  }

  window.dokPasang = dokPasang;
  window.pilunDokumen = { pasang: dokPasang, jenis: function () { return jenis; }, opsi: function () { return opsiAktif; } };
})();