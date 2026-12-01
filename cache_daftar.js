// web/cache_daftar.js — S1-B: simpanan lokal RINGKASAN daftar perkara.
// Hanya ringkasan (bukan isi perkara), terikat identitas akun, ditampilkan dulu
// dengan penanda "memperbarui…", dibersihkan saat keluar dan saat sesi tak sah.
(function () {
  var AWALAN = 'pilun_daftar_';
  var PENUNJUK = 'pilun_akun_terakhir';
  // Field ringkasan yang boleh disimpan: tampil di tabel / dipakai saringan klien.
  // TANPA pelapor/terlapor/isi perkara/rev/token.
  var BOLEH = ['path', 'label', 'status', 'pasal', 'penyidik_utama', 'tgl_lp',
    'unit', 'no_lp', 'jenis', 'jenis_pidana', 'anggota', 'izin', 'diubah'];

  function kunci(id) { return AWALAN + String(id); }
  function ringkasBaris(b) {
    var r = {};
    BOLEH.forEach(function (k) { if (b[k] !== undefined) r[k] = b[k]; });
    return r;
  }
  function simpan(id, baris) {
    try {
      localStorage.setItem(kunci(id), JSON.stringify({
        diperbarui: new Date().toISOString(),
        baris: (baris || []).map(ringkasBaris)
      }));
      localStorage.setItem(PENUNJUK, String(id));
    } catch (e) { /* penyimpanan penuh/nonaktif: abaikan */ }
  }
  function baca(id) {
    try {
      var mentah = localStorage.getItem(kunci(id));
      if (!mentah) return null;
      var o = JSON.parse(mentah);
      if (!o || !Array.isArray(o.baris) || !o.diperbarui) return null;
      return o;
    } catch (e) { return null; }
  }
  function penunjuk() {
    try { return localStorage.getItem(PENUNJUK) || ''; } catch (e) { return ''; }
  }
  function hapusSemua() {
    try {
      var hapus = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(AWALAN) === 0) hapus.push(k);
      }
      hapus.forEach(function (k) { localStorage.removeItem(k); });
      localStorage.removeItem(PENUNJUK);
    } catch (e) { /* abaikan */ }
  }

  window.pilunCacheDaftar = {
    simpan: simpan, baca: baca, penunjuk: penunjuk, hapusSemua: hapusSemua, kunci: kunci
  };
})();
