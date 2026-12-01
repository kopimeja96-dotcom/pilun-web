/* web/bebas_dasar.js - langkah "Dokumen dasar" dialog dokumen bebas (Fitur 18).
   Porting setia kurang()/isiBaris()/cekDasar() di sumber/tampilan/bebas.html:
   dokumen terpilih yang merujuk surat lain boleh ikut dibuat sekarang,
   atau diisi nomor + tanggalnya, atau dilewati (dikosongkan).
   Dipakai web/bebas_dialog.js lewat window.pilunBebasDasar.
   ctx = {panel, wadah, jenis, sudahNomor, terpilih}. */
(function () {
  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }
  function tambah(ibu) { for (var i = 1; i < arguments.length; i++) ibu.appendChild(arguments[i]); return ibu; }

  function pemilikNomor(jenis, key) {
    for (var i = 0; i < jenis.length; i++) {
      var peta = jenis[i].nomor || {};
      for (var ph in peta) if (peta[ph] === key) return jenis[i];
    }
    return null;
  }

  // Kelompok dokumen dasar yang belum terpenuhi (setia kurang() lama).
  function kurang(jenis, sudahNomor, ids) {
    var h = {}, urut = [];
    ids.forEach(function (id) {
      var d = null;
      jenis.forEach(function (x) { if (x.id === id) d = x; });
      if (!d) return;
      (d.butuh || []).forEach(function (key) {
        if ((sudahNomor || []).indexOf(key) >= 0) return;
        var pemilik = pemilikNomor(jenis, key);
        if (pemilik && ids.indexOf(pemilik.id) >= 0) return;
        var g = pemilik ? pemilik.id : 'nomor:' + key;
        if (!h[g]) { h[g] = { g: g, id: pemilik ? pemilik.id : '', nama: pemilik ? pemilik.nama : 'Nomor ' + key, kunci: [] }; urut.push(h[g]); }
        if (h[g].kunci.indexOf(key) < 0) h[g].kunci.push(key);
      });
    });
    return urut;
  }

  // Tambah kelompok yang belum ada ke langkah dasar; kembalikan true bila ada yang baru.
  function bangun(ctx) {
    var isi = ctx.panel.querySelector('.panel-isi');
    var s = ctx.panel.querySelector('[data-langkah="dasar"]');
    if (!s) {
      s = el('section', '');
      s.setAttribute('data-langkah', 'dasar');
      s.hidden = true;
      s.appendChild(el('div', 'kecil',
        'Dokumen yang dicentang merujuk dokumen dasar di bawah ini. Pilih ikut dibuat sekarang, atau isi nomor dan tanggalnya bila suratnya sudah ada. Boleh dilewati: kosongkan saja, nomornya akan kosong di dokumen.'));
      isi.insertBefore(s, isi.firstChild);
    }
    var tambahBaru = false;
    kurang(ctx.jenis, ctx.sudahNomor, ctx.terpilih()).forEach(function (g) {
      var b = s.querySelector('[data-g="' + g.g + '"]');
      if (!b) {
        b = el('div', '');
        b.setAttribute('data-g', g.g);
        b.appendChild(el('b', '', g.nama));
        if (g.id) {
          var lIkut = el('label', 'cari-centang');
          var ck = el('input', '');
          ck.type = 'checkbox'; ck.setAttribute('data-ikut', ''); ck.value = g.id;
          lIkut.appendChild(ck);
          lIkut.appendChild(el('span', '', 'Ikut dibuat sekarang'));
          b.appendChild(lIkut);
        }
        var wadahIsi = el('div', '');
        wadahIsi.setAttribute('data-isi', '');
        b.appendChild(wadahIsi);
        var lTgl = el('label', 'isian');
        tambah(lTgl, el('span', '', 'Tanggal dokumen'));
        var tgl = el('input', 'isi');
        tgl.type = 'date'; tgl.name = 'tgldasar__' + g.g;
        lTgl.appendChild(tgl);
        b.appendChild(lTgl);
        s.appendChild(b);
        tambahBaru = true;
      }
      g.kunci.forEach(function (key) {
        if (b.querySelector('input[name="nomor__' + key + '"]')) return;
        var l = el('label', 'isian');
        tambah(l, el('span', '', 'Nomor ' + key));
        var inp = el('input', 'isi');
        inp.type = 'text'; inp.name = 'nomor__' + key; inp.maxLength = 60;
        inp.setAttribute('maxlength', '60');
        inp.placeholder = 'kosongkan untuk melewati';
        l.appendChild(inp);
        b.querySelector('[data-isi]').appendChild(l);
        tambahBaru = true;
      });
    });
    return tambahBaru;
  }

  function ada(ctx) {
    var s = ctx.panel.querySelector('[data-langkah="dasar"]');
    return !!(s && s.querySelector('[data-g]'));
  }

  function status(ctx, teks) {
    var s = ctx.panel.querySelector('.panel-status');
    if (!s) return;
    s.textContent = teks || '';
    s.className = 'panel-status kecil' + (teks ? ' bahaya' : '');
  }

  // Validasi langkah dasar (setia cekDasar() lama): nomor tanpa tanggal ditolak;
  // yang ikut dibuat dicentang di form utama; kelompok dasar baru menahan langkah.
  function cek(ctx) {
    var s = ctx.panel.querySelector('[data-langkah="dasar"]');
    if (!s) return true;
    var baris = s.querySelectorAll('[data-g]');
    for (var i = 0; i < baris.length; i++) {
      var b = baris[i], ik = b.querySelector('[data-ikut]');
      if (ik && ik.checked) continue;
      var tg = b.querySelector('input[type="date"]');
      var adaNo = false;
      b.querySelectorAll('input[name^="nomor__"]').forEach(function (x) { if (x.value.trim()) adaNo = true; });
      if (adaNo && tg && !tg.value) {
        status(ctx, 'Nomor diisi, jadi tanggal dokumennya wajib diisi: ' + b.querySelector('b').textContent);
        return false;
      }
    }
    baris.forEach(function (b) {
      var ik = b.querySelector('[data-ikut]');
      if (ik && ik.checked) {
        var c = ctx.wadah.querySelector('input[name="dok"][value="' + ik.value + '"]');
        if (c) c.checked = true;
        b.parentNode.removeChild(b);
      }
    });
    if (bangun(ctx)) {
      status(ctx, 'Dokumen yang ikut dibuat merujuk dokumen dasar lain. Centang, isi, atau kosongkan untuk melewati, lalu tekan Lanjut lagi.');
      return false;
    }
    return true;
  }

  window.pilunBebasDasar = { kurang: kurang, bangun: bangun, ada: ada, cek: cek };
})();
