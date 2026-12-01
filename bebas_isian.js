/* web/bebas_isian.js - langkah isian dokumen bebas (Fitur 18).
   Kontrol isian mengikuti web/panel_isian.js (teks/tanggal/pilih/textarea,
   isian kosong ditandai). Dipakai web/bebas_dialog.js lewat
   window.pilunBebasIsian.bangun(isi, langkahData) -> [{id, judul, el}]. */
(function () {
  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }
  function tambah(ibu) { for (var i = 1; i < arguments.length; i++) ibu.appendChild(arguments[i]); return ibu; }
  function judulBagian(sec) {
    var s = String(sec || '').replace(/_/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function opsi(select, nilai, teks, pilih) {
    var o = el('option', '', teks);
    o.value = nilai;
    if (pilih) o.selected = true;
    select.appendChild(o);
    return o;
  }

  function kontrol(baris) {
    var c;
    if (baris.tipe === 'pilih') {
      c = el('select', 'isi');
      c.name = baris.nama;
      opsi(c, '', '(belum dipilih)');
      if (baris.asing && baris.v) opsi(c, baris.v, baris.v + ' (isi sekarang)', true);
      (baris.pilihan || []).forEach(function (g) {
        var og = document.createElement('optgroup');
        og.label = g[0];
        g[1].forEach(function (pr) { opsi(og, pr[0], pr[1], pr[0] === baris.v); });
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
    return c;
  }

  function bangun(isi, langkahData) {
    var keluar = [];
    (langkahData || []).forEach(function (L, i) {
      var s = el('section', '');
      s.setAttribute('data-langkah', 'isian-' + i);
      s.hidden = true;
      s.appendChild(el('div', 'kecil', 'Hanya isian yang dipakai dokumen yang dicentang. Nomor, hari, bulan, tahun, dan tanggal surat diisi PILUN sendiri. Isian yang belum diisi ditandai.'));
      (L.bagian || []).forEach(function (pas) {
        var g = el('details', 'grup-edit');
        g.open = true;
        g.appendChild(el('summary', '', judulBagian(pas[0])));
        (pas[1] || []).forEach(function (b) {
          var lab = el('label', 'isian' + (b.kosong ? ' isian-kosong' : ''));
          lab.appendChild(el('span', '', b.label));
          lab.appendChild(kontrol(b));
          g.appendChild(lab);
        });
        s.appendChild(g);
      });
      isi.appendChild(s);
      keluar.push({ id: 'isian-' + i, judul: L.judul || ('Data ' + (i + 1)), el: s });
    });
    return keluar;
  }

  // Langkah "Dasar laporan dan tim" (setia bebas_isian.html).
  function bangunTim(data) {
    var tim = el('section', '');
    tim.setAttribute('data-langkah', 'tim');
    tim.hidden = true;
    tim.appendChild(el('div', 'kecil', 'Hanya isian yang dipakai dokumen yang dicentang. Nomor, hari, bulan, tahun, dan tanggal surat diisi PILUN sendiri.'));
    var medan = [
      { nama: 'ket', label: 'Keterangan singkat (untuk mencari lagi nanti)', tipe: 'text', maks: 120, nilai: data.ket || '', ph: 'mis. nama pelapor atau perkaranya' },
      { nama: 'jenis_dasar', label: 'Jenis dasar', tipe: 'pilih',
        pilihan: [['LP', 'LP'], ['LPM', 'LPM'], ['SPM', 'Pengaduan (SPM)']], nilai: data.jenis_dasar || 'LP' },
      { nama: 'pengadu', label: 'Nama pengadu (hanya untuk Pengaduan)', tipe: 'text', nilai: data.pengadu || '' },
      { nama: 'no_lp', label: 'Nomor laporan', tipe: 'text', maks: 60, nilai: data.no_lp || '' },
      { nama: 'tgl_lp', label: 'Tanggal laporan', tipe: 'date', nilai: data.tgl_lp || '' }
    ];
    medan.forEach(function (f) {
      var lab = el('label', 'isian');
      tambah(lab, el('span', '', f.label));
      var inp;
      if (f.tipe === 'pilih') {
        inp = el('select', 'isi');
        inp.name = f.nama;
        (f.pilihan || []).forEach(function (pas) { opsi(inp, pas[0], pas[1], pas[0] === f.nilai); });
      } else {
        inp = el('input', 'isi');
        inp.type = f.tipe; inp.name = f.nama; inp.value = f.nilai;
        if (f.maks) { inp.maxLength = f.maks; inp.setAttribute('maxlength', String(f.maks)); }
        if (f.ph) inp.placeholder = f.ph;
      }
      lab.appendChild(inp);
      tim.appendChild(lab);
    });
    if (data.tim_pilih) {
      var labP = el('label', 'isian');
      tambah(labP, el('span', '', 'Penyidik pembantu'));
      var selP = el('select', 'isi');
      selP.name = 'pembantu1';
      opsi(selP, '', '(belum dipilih)');
      (data.calon || []).forEach(function (g) {
        var og = document.createElement('optgroup');
        og.label = g[0];
        g[1].forEach(function (pr) { opsi(og, pr[0], pr[1], false); });
        selP.appendChild(og);
      });
      labP.appendChild(selP);
      tim.appendChild(labP);
      if (!(data.calon || []).length) tim.appendChild(el('div', 'kecil', 'Tidak ada calon penyidik pembantu yang bisa dipilih; bagian itu akan kosong di dokumen.'));
    }
    tim.appendChild(el('div', 'kecil', 'Tim: ' + (data.tim_teks || '')));
    return tim;
  }

  window.pilunBebasIsian = { bangun: bangun, bangunTim: bangunTim, kontrol: kontrol };
})();
