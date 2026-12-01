// web/daftar.js - Fitur 14: logika halaman daftar (dulu skrip sebaris index.html).
// Dipisah dari index.html supaya berkas halaman tetap < 250 baris.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function tampilPesan(t) { var e = $('galat'); if (!t) { e.classList.add('sembunyi'); return; } e.textContent = t; e.classList.remove('sembunyi'); }
  function tampil(t) { $('kartu-masuk').classList.toggle('sembunyi', !!t); $('kartu-daftar').classList.toggle('sembunyi', !t); $('tautan-keluar').classList.toggle('sembunyi', !t); $('tautan-dashboard').classList.toggle('sembunyi', !t); $('tautan-arsip').classList.toggle('sembunyi', !t); $('tautan-langganan').classList.toggle('sembunyi', !t); $('tautan-bebas').classList.toggle('sembunyi', !t); $('tautan-data-lama').classList.toggle('sembunyi', !t); $('tautan-sinkron').classList.toggle('sembunyi', !t); }

  function baris(r) {
    var tr = document.createElement('tr');
    var td1 = document.createElement('td');
    // tautan langsung ke halaman detail, supaya bisa dibuka di tab baru / dibagikan
    var a = document.createElement('a');
    a.href = 'detail.html?p=' + encodeURIComponent(r.path || '');
    a.textContent = r.label || '(tanpa label)';
    td1.appendChild(a);
    var kecil = document.createElement('div');
    kecil.style.cssText = 'color:var(--redup);font-size:12px';
    kecil.textContent = r.pasal || '';
    td1.appendChild(kecil);
    tr.appendChild(td1);
    ['status', 'penyidik_utama', 'tgl_lp'].forEach(function (k) {
      var td = document.createElement('td'); td.textContent = r[k] || '-'; tr.appendChild(td);
    });
    return tr;
  }

  var sayaSekarang = null;
  var cariPasang = null;
  var kontrolCari = null; // kontrol saringan (untuk hapus saringan, incl. selesai/selra)
  var pjTetap = '';
  var kanitTetap = ''; // Pembalikan #8: konteks kanit dari URL, diteruskan ke muat_awal/daftar

  // Fitur 14: saringan tinggal di URL (D9); dibaca saat muat, ditulis
  // ulang tiap kali saringan terstruktur berubah (tanpa reload halaman).
  function paramDariUrl() {
    var u = new URLSearchParams(location.search);
    var p = {};
    ['status', 'unit', 'pj', 'personel', 'berjalan', 'tanpa_penyidik', 'q', 'kanit', 'selesai', 'selra'].forEach(function (k) {
      var v = u.get(k); if (v) p[k] = v;
    });
    return p;
  }
  function perbaruiUrl(s) {
    try {
      var u = new URLSearchParams();
      ['status', 'unit', 'pj', 'personel', 'berjalan', 'tanpa_penyidik', 'q', 'kanit', 'selesai', 'selra'].forEach(function (k) {
        if (s[k]) u.set(k, s[k]);
      });
      history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u.toString() : ''));
    } catch (e) { /* bukan browser sungguhan */ }
  }
  function isiOpsi(select, nilai, label) {
    var ada = false;
    for (var i = 0; i < select.options.length; i++) if (select.options[i].value === nilai) { ada = true; break; }
    if (!ada) { var o = document.createElement('option'); o.value = nilai; o.textContent = label || nilai; select.appendChild(o); }
  }
  function saringanAktif() {
    return ($('cari') && $('cari').value) || ($('saring-status') && $('saring-status').value) ||
      ($('saring-unit') && $('saring-unit').value) || ($('saring-personel') && $('saring-personel').value) ||
      ($('saring-berjalan') && $('saring-berjalan').checked) ||
      ($('saring-tanpa-penyidik') && $('saring-tanpa-penyidik').checked) || pjTetap ||
      (kontrolCari && (kontrolCari.selesai || kontrolCari.selra));
  }
  function gambarDaftar(barisTampil) {
    var isi = $('isi-daftar'); isi.innerHTML = '';
    barisTampil.forEach(function (b) { isi.appendChild(baris(b)); });
    var kosong = $('kosong');
    if (!barisTampil.length) {
      kosong.textContent = saringanAktif() ? 'Tidak ada perkara yang cocok.' : 'Belum ada perkara untuk Anda.';
      kosong.classList.remove('sembunyi');
    } else kosong.classList.add('sembunyi');
  }

  // S1-B: penanda "memperbarui…" + cap waktu data terakhir (di atas tabel daftar).
  function penandaSegar(diperbarui) {
    var p = document.createElement('p');
    p.id = 'daftar-segar';
    p.style.cssText = 'color:var(--redup);font-size:12px;margin:0 0 10px';
    p.textContent = 'memperbarui… (data terakhir ' + String(diperbarui || '').slice(0, 19).replace('T', ' ') + ')';
    var kartu = $('kartu-daftar');
    kartu.insertBefore(p, kartu.querySelector('table'));
    return p;
  }
  // S1-B: baris skeleton berkilau saat belum ada cache untuk ditampilkan.
  function gambarKerangka() {
    var isi = $('isi-daftar'); isi.innerHTML = '';
    for (var i = 0; i < 3; i++) {
      var tr = document.createElement('tr');
      var td = document.createElement('td'); td.colSpan = 4;
      var s = document.createElement('span'); s.className = 'skel'; s.style.width = '80%';
      td.appendChild(s); tr.appendChild(td); isi.appendChild(tr);
    }
  }

  async function muat() {
    var awal = paramDariUrl();
    pjTetap = awal.pj || '';
    kanitTetap = awal.kanit || '';
    if (awal.personel === undefined) awal.personel = ''; // default efektif: semua dalam cakupan
    // S1-B: tampilkan ringkasan cache dulu (bila ada), lalu segarkan lewat SATU
    // panggilan muat_awal. Tanpa cache, tampilkan skeleton sambil menunggu.
    var penanda = null;
    var idCache = (window.pilunCacheDaftar && window.pilunCacheDaftar.penunjuk()) || '';
    var cache = idCache ? window.pilunCacheDaftar.baca(idCache) : null;
    if (cache && cache.baris) {
      gambarDaftar(cache.baris);
      tampil(true);
      penanda = penandaSegar(cache.diperbarui);
    } else gambarKerangka();
    var r = await pilun.muatAwal(awal);
    if (!r.ok) {
      if (penanda) penanda.remove();
      // Sesi tak sah: cache baru saja dibersihkan transport — jangan tampilkan cache lama.
      if (r.kode === 'perlu_login' || !cache) tampil(false);
      else tampilPesan(r.pesan || 'Tidak bisa memperbarui daftar.');
      return;
    }
    sayaSekarang = r.data.saya;
    // Ganti akun: cache lama bukan milik akun ini.
    if (window.pilunCacheDaftar && r.data.saya.id !== idCache) window.pilunCacheDaftar.hapusSemua();
    $('sapa').textContent = r.data.saya.id + (r.data.saya.unit ? ' · ' + r.data.saya.unit : '');
    var av = $('avatar-inisial');
    if (av) av.textContent = String(r.data.saya.id || 'P').charAt(0).toUpperCase();
    $('tombol-baru').classList.toggle('sembunyi', !r.data.saya.boleh_buat);
    $('tautan-personel').classList.toggle('sembunyi', (r.data.saya.peran || []).indexOf('pengelola') === -1);
    $('tautan-tindak-pidana').classList.toggle('sembunyi', (r.data.saya.peran || []).indexOf('pengelola') === -1);
    $('tautan-developer').classList.toggle('sembunyi', (r.data.saya.peran || []).indexOf('pengelola') === -1);
    $('tautan-data-lama').classList.toggle('sembunyi', (r.data.saya.peran || []).indexOf('pengelola') === -1);
    $('tautan-sinkron').classList.toggle('sembunyi', (r.data.saya.peran || []).indexOf('pengelola') === -1);
    // Fitur 20 (I-6): submenu Penyelesaian Perkara — judul mengikuti ?selesai=1.
    var judulDaftar = $('judul-daftar');
    if (judulDaftar) judulDaftar.textContent = awal.selesai === '1' ? 'Penyelesaian Perkara' : 'Daftar perkara';
    var daftar = r.data.baris || [];
    // Isi pemilih unit dari baris yang dimuat; pemilih personel dari aksi personel.
    var unitSel = $('saring-unit');
    var unitUrl = awal.unit || '';
    daftar.forEach(function (b) { if (b.unit) isiOpsi(unitSel, b.unit); });
    if (unitUrl) isiOpsi(unitSel, unitUrl);
    unitSel.value = unitUrl;
    var perSel = $('saring-personel');
    var perUrl = awal.personel || '';
    isiOpsi(perSel, r.data.saya.id, 'Perkara saya');
    try {
      var pr = await pilun.panggil('personel');
      if (pr.ok && pr.data && pr.data.daftar) {
        pr.data.daftar.forEach(function (x) { isiOpsi(perSel, x.id); });
      }
    } catch (e) { /* pemilih tetap berisi Semua + Perkara saya */ }
    if (perUrl) isiOpsi(perSel, perUrl);
    perSel.value = perUrl;
    $('cari').value = awal.q || '';
    $('saring-status').value = awal.status || '';
    $('saring-berjalan').checked = awal.berjalan === '1';
    $('saring-tanpa-penyidik').checked = awal.tanpa_penyidik === '1';
    if (window.pilunCari) {
      var kontrol = { cari: $('cari'), status: $('saring-status'), unit: unitSel,
        personel: perSel, berjalan: $('saring-berjalan'),
        tanpaPenyidik: $('saring-tanpa-penyidik'),
        hitung: $('hasil-hitung'), chip: $('saringan-aktif'),
        // Fitur 20 (I-6/I-8): selesai/selra dari URL, tanpa kontrol formulir.
        selesai: awal.selesai || '', selra: awal.selra || '' };
      kontrolCari = kontrol;
      if (cariPasang) {
        cariPasang.muatUlang(daftar);
      } else {
        cariPasang = pilunCari.pasang(kontrol, daftar, gambarDaftar, async function (s2) {
          var p2 = {}; Object.keys(s2).forEach(function (k) { p2[k] = s2[k]; });
          if (pjTetap) p2.pj = pjTetap;
          if (kanitTetap) p2.kanit = kanitTetap;
          perbaruiUrl(p2);
          var rr = await pilun.daftar(p2);
          return rr.ok ? (rr.data.baris || []) : [];
        });
      }
    } else gambarDaftar(daftar);
    if (window.pilunCacheDaftar) window.pilunCacheDaftar.simpan(r.data.saya.id, daftar);
    if (penanda) penanda.remove();
    tampil(true);
  }


  $('tombol-hapus-saringan').onclick = async function () {
    $('cari').value = '';
    $('saring-status').value = '';
    $('saring-unit').value = '';
    $('saring-personel').value = '';
    $('saring-berjalan').checked = false;
    $('saring-tanpa-penyidik').checked = false;
    pjTetap = '';
    kanitTetap = '';
    // Fitur 20: hapus juga saringan selesai/selra (submenu Penyelesaian Perkara).
    if (kontrolCari) { kontrolCari.selesai = ''; kontrolCari.selra = ''; }
    var judulDaftar = $('judul-daftar');
    if (judulDaftar) judulDaftar.textContent = 'Daftar perkara';
    perbaruiUrl({});
    var r = await pilun.daftar({ personel: '' });
    if (r.ok) {
      if (cariPasang) cariPasang.muatUlang(r.data.baris || []);
      else gambarDaftar(r.data.baris || []);
    } else tampilPesan(r.pesan);
  };
  $('tombol-segarkan').onclick = async function () {
    this.disabled = true;
    var r = await pilun.segarkan();
    this.disabled = false;
    if (r.ok) muat(); else tampilPesan(r.pesan);
  };
  $('tombol-baru').onclick = function () {
    $('kartu-baru').classList.remove('sembunyi');
    if (window.baruPasang) window.baruPasang($('baru'), { saya: sayaSekarang || {} });
    try { $('kartu-baru').scrollIntoView(); } catch (e) { /* jsdom: bukan browser sungguhan */ }
  };
  $('tautan-keluar').onclick = function (e) { e.preventDefault(); pilun.keluar(); location.reload(); };

  function siapGoogle() {
    if (!window.google || !google.accounts || !window.PILUN_KONFIG.CLIENT_ID || PILUN_KONFIG.CLIENT_ID.indexOf('XXXXX') === 0) return false;
    google.accounts.id.initialize({
      client_id: PILUN_KONFIG.CLIENT_ID,
      callback: async function (res) {
        tampilPesan('');
        var r = await pilun.login(res.credential);
        if (r.ok) muat(); else tampilPesan(r.pesan);
      }
    });
    google.accounts.id.renderButton($('tombol-google'), { theme: 'filled_blue', size: 'large', text: 'signin_with', locale: 'id' });
    return true;
  }

  var coba = 0;
  var timer = setInterval(function () {
    if (siapGoogle()) { clearInterval(timer); muat(); }
    else if (++coba > 40) { clearInterval(timer); muat(); }
  }, 250);
})();
