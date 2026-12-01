/**
 * Transport ke Apps Script.
 * Apps Script tidak mengirim header CORS, jadi:
 *  - baca data  -> JSONP (script tag)
 *  - tulis data -> JSONP juga, muatan besar ditaruh di parameter isi
 * Kalau nanti terbukti CORS terbuka, cukup ubah MODE ke 'fetch'.
 */
(function () {
  var KONF = window.PILUN_KONFIG || {};
  var MODE = 'jsonp';
  var nomor = 0;

  function panggilJsonp(param) {
    return new Promise(function (selesai, gagal) {
      var cb = '__pilun' + (++nomor);
      var url = KONF.API_URL + '?callback=' + cb;
      Object.keys(param).forEach(function (k) {
        var v = param[k];
        if (v === undefined || v === null) return;
        url += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(typeof v === 'object' ? JSON.stringify(v) : v);
      });
      var s = document.createElement('script');
      var bersih = function () { delete window[cb]; if (s.parentNode) s.parentNode.removeChild(s); };
      window[cb] = function (hasil) { bersih(); selesai(hasil); };
      s.onerror = function () { bersih(); gagal(new Error('Tidak bisa menghubungi server PILUN')); };
      s.src = url;
      document.body.appendChild(s);
    });
  }

  async function panggilFetch(param) {
    var res = await fetch(KONF.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(param)
    });
    return res.json();
  }

  async function kirim(aksi, isi) {
    var param = { a: aksi, t: localStorage.getItem('pilun_token') || '' };
    Object.keys(isi || {}).forEach(function (k) { param[k] = isi[k]; });
    var hasil;
    try {
      hasil = MODE === 'fetch' ? await panggilFetch(param) : await panggilJsonp({ a: aksi, t: param.t, isi: JSON.stringify(isi || {}) });
    } catch (e) {
      return { ok: false, kode: 'jaringan', pesan: e.message };
    }
    if (!hasil.ok && hasil.kode === 'perlu_login') {
      localStorage.removeItem('pilun_token');
      // S1-B: sesi tak sah -> ringkasan daftar tersimpan tidak boleh bertahan.
      if (window.pilunCacheDaftar) window.pilunCacheDaftar.hapusSemua();
    }
    if (!hasil.ok && hasil.kode === 'langganan_tidak_aktif') {
      // BUGFIX-08: padanan redirect("/langganan") lama. Token tidak dihapus
      // (sesi masih sah, hanya langganan yang tidak aktif); di halaman
      // langganan sendiri tidak pindah (cegah putaran).
      if (!/langganan\.html$/.test(window.location.pathname || '')) {
        window.location.href = 'langganan.html';
      }
    }
    return hasil;
  }

  window.pilun = {
    meta: function () { return kirim('meta'); },
    login: async function (idToken) {
      var r = await kirim('login', { idToken: idToken });
      if (r.ok) localStorage.setItem('pilun_token', r.data.token);
      return r;
    },
    keluar: function () {
      localStorage.removeItem('pilun_token');
      // S1-B: keluar -> ringkasan daftar tersimpan di perangkat ini dihapus.
      if (window.pilunCacheDaftar) window.pilunCacheDaftar.hapusSemua();
    },
    saya: function () { return kirim('saya'); },
    // Fitur 14: param objek {personel, status, unit, pj, berjalan, tanpa_penyidik, q};
    // string lama tetap berarti personel (kompatibel mundur).
    // S1-B: sesi + daftar dalam satu panggilan (ganti saya()+daftar() di halaman daftar).
    muatAwal: function (param) { return kirim('muat_awal', param || {}); },
    daftar: function (param) {
      if (typeof param === 'string' || param === undefined) {
        return kirim('daftar', { personel: param === undefined ? '' : param });
      }
      return kirim('daftar', param || {});
    },
    perkara: function (jalur) { return kirim('perkara', { jalur: jalur }); },
    simpan: function (jalur, isi, rev) { return kirim('simpan', { jalur: jalur, isi: isi, rev: rev }); },
    segarkan: function () { return kirim('segarkan'); },
    baru: function (isi) { return kirim('perkara_baru', isi); },
    dashboard: function (p) {
      // string lama tetap berarti unit (kompatibel mundur); objek {unit, arsip_hitung} (Fitur 20/Q6).
      if (typeof p === 'string' || p === undefined) return kirim('dashboard', { unit: p || '' });
      return kirim('dashboard', p || {});
    },
    // Fitur 20: Data Lama SELRA (gas/DataLamaAksi.gs).
    dataLamaDaftar: function (param) { return kirim('data_lama_daftar', param || {}); },
    dataLamaDetail: function (id) { return kirim('data_lama_detail', { id: id }); },
    dataLamaKeadaan: function (param) { return kirim('data_lama_keadaan', param || {}); },
    dataLamaRingkasan: function (berkas) { return kirim('data_lama_ringkasan', { berkas: berkas }); },
    dataLamaSimpan: function (berkas) { return kirim('data_lama_simpan', { berkas: berkas }); },
    dataLamaPasang: function (isi) { return kirim('data_lama_pasang', isi || {}); },
    dataLamaSelesai: function (id, kode) { return kirim('data_lama_selesai', { id: id, kode: kode }); },
    dataLamaKembalikan: function () { return kirim('data_lama_kembalikan', {}); },
    dataLamaUnggah: function (nama, isi) { return kirim('data_lama_unggah', { nama: nama, isi: isi }); },
    dataLamaAmbil: function () { return kirim('data_lama_ambil', {}); },
    personelDaftar: function () { return kirim('personel_daftar'); },
    personelTambah: function (isi) { return kirim('personel_tambah', isi); },
    personelData: function (isi) { return kirim('personel_data', isi); },
    personelStatus: function (id, aktif) { return kirim('personel_status', { id: id, aktif: aktif }); },
    // pintu umum untuk panel kelola (kelola.js): panggil('kunci_ambil', {...})
    panggil: function (aksi, isi) { return kirim(aksi, isi); },
    setMode: function (m) { MODE = m; }
  };
})();
