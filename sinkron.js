/* PILUN Online - halaman Sinkron Spreadsheet (Fitur 21, #55).
 * Menampilkan ringkasan tulis per unit (dihitung server, tanpa menulis),
 * tombol tulis per unit, dan kembalikan penulisan terakhir. Hanya pengelola:
 * server menolak peran lain (kode 'dilarang'). */
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function jumlah(u) { return (u.tambah || []).length + (u.ubah || []).length; }
  function keadaan(u) {
    if (u.galat) return u.galat;
    if (!u.aktif) return 'belum diaktifkan';
    if (jumlah(u) > 0) return 'siap ditulis';
    return 'tidak ada yang perlu ditulis';
  }
  function barisUnit(u) {
    return '<tr><td>' + esc(u.tab) + '</td><td>' + (u.tambah || []).length + '</td><td>' + (u.ubah || []).length
      + '</td><td>' + (u.sama || 0) + '</td><td>' + esc(keadaan(u)) + '</td></tr>';
  }
  function kartuUnit(u) {
    var h = '<div class="kartu"><h2>' + esc(u.tab) + '</h2>';
    if (u.galat) return h + '<p class="kecil">Tidak bisa disusun: ' + esc(u.galat) + '</p></div>';
    if (!u.aktif) return h + '<p class="kecil">Unit ini belum diaktifkan untuk Sinkron.</p></div>';
    var daftar = u.daftar || [];
    if (daftar.length) {
      h += '<table class="tabel"><thead><tr><th>Baris</th><th>Tindakan</th><th>LPM</th><th>Kasus</th><th>Pelapor</th><th>Terlapor</th><th>Penyidik</th><th>KET</th></tr></thead><tbody>';
      daftar.forEach(function (x) {
        var v = x.nilai || {};
        h += '<tr><td>' + esc(x.baris) + '</td><td>' + esc(x.jenis) + '</td><td class="sinkron-sel">' + esc(v.LPM)
          + '</td><td>' + esc(v.KASUS) + '</td><td>' + esc(v.PELAPOR) + '</td><td>' + esc(v.TERLAPOR)
          + '</td><td>' + esc(v.PENYIDIK) + '</td><td>' + esc(v.KET) + '</td></tr>';
      });
      h += '</tbody></table>';
      h += '<p><button class="tbl utama" data-tulis="' + esc(u.unit) + '" data-sidik="' + esc(u.sidik) + '">Tulis '
        + daftar.length + ' baris ke ' + esc(u.tab) + '</button></p>';
    } else {
      h += '<p class="kecil">tidak ada yang perlu ditulis</p>';
    }
    if (u.sama) h += '<p class="kecil">Sudah sama: ' + u.sama + ' baris.</p>';
    (u.bentrok || []).forEach(function (b) { h += '<p class="kecil">Bentrok: ' + esc(b.key) + ' — ' + esc(b.alasan) + '</p>'; });
    (u.lewat || []).forEach(function (b) { h += '<p class="kecil">Dilewati: ' + esc(b.key) + ' — ' + esc(b.alasan) + '</p>'; });
    return h + '</div>';
  }

  window.sinkronPasang = function (el, pilun) {
    var data = null, pesan = '', galat = '';

    function render() {
      var h = '';
      if (pesan) h += '<div class="pita">' + esc(pesan) + '</div>';
      if (galat) h += '<div class="pita galat">' + esc(galat) + '</div>';
      if (!data) { el.innerHTML = h + '<p class="kecil">Memuat ringkasan…</p>'; return; }
      h += '<div class="kartu"><h2>Spreadsheet sasaran</h2><p><strong>' + esc(data.judul || '') + '</strong> '
        + '<span class="sinkron-lencana">' + (data.asli ? 'SPREADSHEET ASLI' : 'salinan uji') + '</span></p>'
        + '<p class="kecil">Dibaca ' + esc(data.waktu || '-') + ' · ringkasan ini tidak menulis apa pun.</p>'
        + (data.rusak ? '<p class="kecil">' + data.rusak + ' perkara rusak dilewati (tidak bisa dibaca).</p>' : '')
        + '<p><button class="tbl" data-muat="1">Periksa ulang</button></p></div>';
      var units = data.unit || [], total = 0;
      units.forEach(function (u) { total += jumlah(u); });
      h += '<div class="kartu"><h2>Ringkasan per unit</h2>'
        + '<table class="tabel"><thead><tr><th>Tab</th><th>Ditambah</th><th>Diperbarui</th><th>Sudah sama</th><th>Keadaan</th></tr></thead><tbody>';
      units.forEach(function (u) { h += barisUnit(u); });
      h += '</tbody></table>';
      if (!total) h += '<p class="kecil">tidak ada yang perlu ditulis</p>';
      h += '</div>';
      units.forEach(function (u) { h += kartuUnit(u); });
      h += '<div class="kartu"><h2>Kembalikan</h2>'
        + '<p class="kecil">Membatalkan penulisan sinkron terakhir yang belum dikembalikan.</p>'
        + '<p><button class="tbl" data-kembali="1">Kembalikan penulisan terakhir</button></p></div>';
      el.innerHTML = h;
    }

    async function muat() {
      var r;
      try { r = await pilun.panggil('sinkron_ringkasan'); }
      catch (e) { r = { ok: false, pesan: String((e && e.message) || e) }; }
      if (!r || !r.ok) { galat = (r && (r.pesan || r.kode)) || 'Gagal memuat ringkasan.'; render(); return; }
      var d = r.data || {};
      if (d.salah) { galat = d.salah; render(); return; }
      data = d;
      galat = '';
      render();
    }

    async function tulis(unit, sidik) {
      var r = await pilun.panggil('sinkron_tulis', { unit: unit, sidik: sidik });
      if (r.ok) { pesan = (r.data && r.data.pesan) || 'Berhasil.'; galat = ''; await muat(); }
      else { pesan = ''; galat = (r && (r.pesan || r.kode)) || 'Gagal menulis.'; render(); }
    }

    async function kembali() {
      var r = await pilun.panggil('sinkron_kembalikan', {});
      if (r.ok) { pesan = (r.data && r.data.pesan) || 'Dikembalikan.'; galat = ''; await muat(); }
      else { pesan = ''; galat = (r && (r.pesan || r.kode)) || 'Gagal mengembalikan.'; render(); }
    }

    el.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!b) return;
      if (b.hasAttribute('data-muat')) { muat(); return; }
      if (b.hasAttribute('data-kembali')) { kembali(); return; }
      var unit = b.getAttribute('data-tulis');
      if (unit) tulis(unit, b.getAttribute('data-sidik'));
    });
    muat();
  };
})();
