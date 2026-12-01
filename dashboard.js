// web/dashboard.js - Fitur 09: halaman ringkasan perkara (aksi dashboard).
// Dipasang dashboard.html lewat window.dashPasang(wadah, opts).
// Data mengikuti gas/Dashboard.gs: jumlah, per_status (9 status alur),
// per_unit, per_penyidik, umur_aktif, tertua (perkara aktif tertua).
(function () {
  var STATUS_LABEL = {
    masuk: 'Belum disposisi', lidik: 'Lidik', sidik: 'Sidik',
    tersangka: 'Tersangka', pemberkasan: 'Pemberkasan', tahap2: 'Tahap II',
    henti_lidik: 'Henti Lidik', sp3: 'SP3', rj: 'Restorative Justice'
  };
  function labelStatus(s) {
    if (Object.prototype.hasOwnProperty.call(STATUS_LABEL, s)) return STATUS_LABEL[s];
    return String(s || '').replace(/_/g, ' ') || '(kosong)';
  }
  function el(tag, cls, teks) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (teks !== undefined && teks !== null) e.textContent = teks;
    return e;
  }
  function jum(n) { return (n === undefined || n === null) ? 0 : n; }
  function persen(bagian, total) {
    if (!total) return 0;
    return Math.round((bagian / total) * 100);
  }

  function kartuRingkas(kunci, judul, nilai, ket) {
    var d = el('div', 'dash-kartu');
    d.appendChild(el('div', 'dash-nama', judul));
    var a = el('div', 'dash-angka', String(jum(nilai)));
    a.setAttribute('data-kunci', kunci);
    d.appendChild(a);
    d.appendChild(el('div', 'dash-ket', ket));
    return d;
  }

  function barisStatus(s, total) {
    var r = el('div', 'dash-baris-status');
    // Fitur 14 (D8): baris status menaut ke daftar tersaring.
    var nama = el('a', 'dash-bnama', labelStatus(s.status));
    nama.href = 'index.html?status=' + encodeURIComponent(s.status);
    r.appendChild(nama);
    var rel = el('span', 'dash-rel');
    var isi = el('span', 'dash-isi');
    isi.style.width = persen(s.jumlah, total) + '%';
    rel.appendChild(isi);
    r.appendChild(rel);
    r.appendChild(el('span', 'dash-bnilai', s.jumlah + ' · ' + persen(s.jumlah, total) + '%'));
    if (s.selesai) r.appendChild(el('span', 'lencana aman', 'selesai'));
    return r;
  }

  // tautanKolom0 (opsional): function(nilaiSel) -> href untuk sel pertama.
  function tabel(judul, kepala, barisData, tautanKolom0) {
    var k = el('section', 'kartu');
    k.appendChild(el('h2', null, judul));
    if (!barisData.length) { k.appendChild(el('p', 'kosong', 'Belum ada data.')); return k; }
    var bungkus = el('div', 'bungkus-tabel');
    var t = el('table', 'tabel');
    var th = el('thead'); var tr = el('tr');
    kepala.forEach(function (h) { tr.appendChild(el('th', null, h)); });
    th.appendChild(tr); t.appendChild(th);
    var tb = el('tbody');
    barisData.forEach(function (b) {
      var r2 = el('tr');
      b.forEach(function (sel, i) {
        var td = el('td', i === 0 ? 'pokok' : null);
        td.setAttribute('data-label', kepala[i]);
        if (i === 0 && tautanKolom0) {
          var a = el('a', null, sel);
          a.href = tautanKolom0(sel);
          td.appendChild(a);
        } else td.textContent = sel;
        r2.appendChild(td);
      });
      tb.appendChild(r2);
    });
    t.appendChild(tb); bungkus.appendChild(t); k.appendChild(bungkus);
    return k;
  }

  function gambar(wadah, data, unitTerpilih) {
    wadah.innerHTML = '';
    var j = data.jumlah || {};
    var total = jum(j.total);

    var alat = el('div', 'dash-alat');
    var lbl = el('label', 'redup kecil', 'Unit: ');
    lbl.setAttribute('for', 'dash-unit');
    var pilih = el('select');
    pilih.id = 'dash-unit';
    var semua = el('option', null, 'Semua unit'); semua.value = '';
    pilih.appendChild(semua);
    (data.per_unit || []).forEach(function (u) {
      var o = el('option', null, u.unit + ' (' + u.total + ')');
      o.value = u.unit; pilih.appendChild(o);
    });
    pilih.value = unitTerpilih || '';
    alat.appendChild(lbl); alat.appendChild(pilih);
    var muat = el('button', 'tbl', 'Muat ulang'); muat.id = 'dash-muat'; muat.type = 'button';
    alat.appendChild(muat);
    var tautan = el('a', 'tbl', 'Lihat daftar perkara →'); tautan.href = 'index.html';
    alat.appendChild(tautan);
    wadah.appendChild(alat);

    if (total === 0) wadah.appendChild(el('p', 'kosong', 'Belum ada perkara.'));

    var kisi = el('div', 'dash-kisi');
    kisi.appendChild(kartuRingkas('total', 'Perkara terlihat', j.total, 'semua yang tampil bagi Anda'));
    kisi.appendChild(kartuRingkas('aktif', 'Aktif', j.aktif, 'masih berjalan'));
    kisi.appendChild(kartuRingkas('selesai', 'Selesai', j.selesai, 'tahap II, henti, SP3, RJ'));
    kisi.appendChild(kartuRingkas('masuk_bulan_ini', 'Masuk bulan ini', j.masuk_bulan_ini, 'laporan baru bulan berjalan'));
    wadah.appendChild(kisi);

    var kStatus = el('section', 'kartu');
    kStatus.appendChild(el('h2', null, 'Perkara per status'));
    (data.per_status || []).forEach(function (s) { kStatus.appendChild(barisStatus(s, total)); });
    if (!(data.per_status || []).length) kStatus.appendChild(el('p', 'kosong', 'Belum ada perkara.'));
    wadah.appendChild(kStatus);

    var dua = el('div', 'dash-dua');
    dua.appendChild(tabel('Perkara per unit', ['Unit', 'Total', 'Aktif'],
      (data.per_unit || []).map(function (u) { return [u.unit, String(u.total), String(u.aktif)]; }),
      function (unit) { return 'index.html?unit=' + encodeURIComponent(unit); }));
    dua.appendChild(tabel('Perkara per penyidik', ['Penyidik', 'Total', 'Aktif'],
      (data.per_penyidik || []).map(function (p) { return [p.id, String(p.total), String(p.aktif)]; })));
    wadah.appendChild(dua);

    var u = data.umur_aktif || {};
    var kUmur = el('section', 'kartu');
    kUmur.appendChild(el('h2', null, 'Umur perkara aktif'));
    var uKisi = el('div', 'dash-kisi');
    uKisi.appendChild(kartuRingkas('umur30', '≤ 30 hari', u.sampai30, 'baru masuk'));
    uKisi.appendChild(kartuRingkas('umur90', '31–90 hari', u.sampai90, 'perlu dipantau'));
    uKisi.appendChild(kartuRingkas('umurLebih90', '> 90 hari', u.lebih90, 'paling lama berjalan'));
    uKisi.appendChild(kartuRingkas('umurTanpa', 'Tanpa tanggal', u.tanpa_tanggal, 'tanggal LP tidak terbaca'));
    kUmur.appendChild(uKisi);
    wadah.appendChild(kUmur);

    var kTertua = el('section', 'kartu');
    kTertua.appendChild(el('h2', null, 'Perlu perhatian'));
    var tertua = data.tertua || [];
    if (!tertua.length) {
      kTertua.appendChild(el('p', 'kosong', 'Tidak ada perkara aktif yang perlu perhatian.'));
    } else {
      // Fitur 14 (D8): kotak cari menyaring daftar perhatian di sisi klien
      // (hanya 10 baris tertua yang diterima backend — bukan pencarian penuh).
      var cariT = el('input');
      cariT.id = 'dash-cari'; cariT.type = 'search';
      cariT.placeholder = 'Cari di daftar ini';
      cariT.setAttribute('aria-label', 'Cari perkara yang perlu perhatian');
      kTertua.appendChild(cariT);
      var ul = el('ul', 'dash-tertua');
      tertua.forEach(function (r) {
        var li = el('li');
        var a = el('a', null, r.label || '(tanpa label)');
        a.href = 'detail.html?p=' + encodeURIComponent(r.path || '');
        li.appendChild(a);
        li.appendChild(el('span', 'lencana', labelStatus(r.status)));
        var ket = [];
        if (r.penyidik_utama) ket.push(r.penyidik_utama);
        if (r.umur !== undefined && r.umur !== null) ket.push(r.umur + ' hari');
        if (r.tgl_lp) ket.push('LP ' + r.tgl_lp);
        li.appendChild(el('span', 'redup kecil', ket.join(' · ')));
        ul.appendChild(li);
      });
      kTertua.appendChild(ul);
      var timerCari = null;
      cariT.addEventListener('input', function () {
        if (timerCari) clearTimeout(timerCari);
        timerCari = setTimeout(function () {
          var q = cariT.value || '';
          var tampak = {};
          if (window.pilunCari) {
            window.pilunCari.saring(tertua, { q: q }).forEach(function (r) { tampak[r.path] = true; });
          } else {
            var kata = q.toLowerCase().split(/\s+/).filter(function (w) { return w; });
            tertua.forEach(function (r) {
              var teks = [r.label, r.status, r.penyidik_utama, r.tgl_lp].join(' ').toLowerCase();
              if (kata.every(function (w) { return teks.indexOf(w) !== -1; })) tampak[r.path] = true;
            });
          }
          var items = ul.querySelectorAll('li');
          for (var i = 0; i < items.length; i++) items[i].hidden = !tampak[tertua[i].path];
        }, 150);
      });
    }
    wadah.appendChild(kTertua);

    pilih.onchange = function () { window.dashPasang(wadah, { unit: pilih.value }); };
    muat.onclick = function () { window.dashPasang(wadah, { unit: pilih.value }); };
  }

  window.dashPasang = function (wadah, opts) {
    opts = opts || {};
    var unit = opts.unit || '';
    var pita = document.getElementById('dash-pita');
    function tampilGalat(pesan) {
      if (pita) { pita.textContent = pesan; pita.hidden = false; return; }
      var g = el('div', 'pita galat', pesan);
      wadah.appendChild(g);
    }
    if (pita) pita.hidden = true;
    wadah.innerHTML = '';
    wadah.appendChild(el('div', 'muat', 'Memuat…'));
    var janji = window.pilun.dashboard(unit);
    Promise.resolve(janji).then(function (r) {
      if (!r || !r.ok) { wadah.innerHTML = ''; tampilGalat((r && r.pesan) || 'Gagal memuat dashboard.'); return; }
      gambar(wadah, r.data || {}, unit);
    }).catch(function (e) {
      wadah.innerHTML = '';
      tampilGalat((e && e.message) || 'Gagal memuat dashboard.');
    });
  };
})();
