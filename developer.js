/* web/developer.js - halaman developer (Fitur 22, #56 inti): diagnosa sistem
   + daftar personel + tautan halaman terkait. Porting /developer lama
   (ui.py:1159) + developer.html K231. Hanya pengelola. Butuh window.pilun
   (api.js). Dipanggil developer.html: window.devPasang(wadah, {saya}).
   Seksi langganan + config dirender developer_langganan.js /
   developer_config.js. Tabel memakai .tabel gaya.css (di HP jadi kartu). */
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
  function pita(wadah, teks) {
    var p = document.getElementById('dev-pita');
    if (!p) return;
    p.hidden = !teks;
    p.textContent = teks || '';
  }
  function ubin(judul, nilai, kecil) {
    var d = el('div', 'k231-u');
    d.appendChild(el('div', 'k231-nm', judul));
    d.appendChild(el('div', 'k231-nilai', nilai));
    if (kecil) d.appendChild(el('div', 'k231-kc', kecil));
    return d;
  }
  function tabelPersonel(orang) {
    var bungkus = el('div', 'bungkus-tabel');
    var t = el('table', 'tabel');
    var thead = document.createElement('thead');
    var tr = document.createElement('tr');
    ['Nama', 'Pangkat', 'Unit', 'Peran', 'Email', 'Langganan'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tbody = document.createElement('tbody');
    orang.forEach(function (o) {
      var r = document.createElement('tr');
      var td1 = el('td', 'pokok', (o.nama || o.id || '(tanpa nama)') + (o.aktif === false ? ' (nonaktif)' : ''));
      td1.setAttribute('data-label', 'Nama');
      r.appendChild(td1);
      [['Pangkat', o.pangkat || '-'], ['Unit', o.unit || '-'],
       ['Peran', (o.peran || []).join(', ') || '-'], ['Email', o.email || '-'],
       ['Langganan', o.langganan || '-']].forEach(function (pas) {
        var td = el('td', '', pas[1]);
        td.setAttribute('data-label', pas[0]);
        r.appendChild(td);
      });
      tbody.appendChild(r);
    });
    t.appendChild(tbody);
    bungkus.appendChild(t);
    return bungkus;
  }

  async function devPasang(wadah, opsi) {
    if (!wadah) return;
    wadah.textContent = '';
    var saya = (opsi && opsi.saya) || {};
    var peran = saya.peran || [];
    if (peran.indexOf('pengelola') === -1) {
      wadah.appendChild(el('p', 'kosong', 'Ditolak: halaman developer hanya untuk pengelola (pengembang).'));
      return;
    }
    var r = await api('dev_diagnosa');
    if (!r.ok) {
      pita(wadah, 'Gagal memuat diagnosa: ' + (r.pesan || r.kode));
      return;
    }
    var d = r.data || {};
    var info = d.info || {};
    var kepala = el('div', 'kepala-hal');
    var kiri = el('div');
    kiri.appendChild(el('h1', 'k211-judul', 'Status Sistem'));
    kiri.appendChild(el('div', 'sub', 'Hanya untuk pengelola (pengembang)'));
    kepala.appendChild(kiri);
    var aksi = el('div', 'k231-aksi');
    var btnSegar = el('button', 'tbl utama', 'Bangun ulang indeks');
    btnSegar.id = 'dev-segarkan';
    btnSegar.type = 'button';
    btnSegar.addEventListener('click', async function () {
      btnSegar.disabled = true;
      var s = await api('segarkan');
      btnSegar.disabled = false;
      if (!s.ok) { pita(wadah, 'Gagal membangun ulang indeks: ' + (s.pesan || s.kode)); return; }
      pita(wadah, '');
      devPasang(wadah, { saya: saya });
    });
    aksi.appendChild(btnSegar);
    kepala.appendChild(aksi);
    wadah.appendChild(kepala);

    var ubinWadah = el('div', 'k231-ubin');
    ubinWadah.appendChild(ubin('Indeks', info.jumlah_indeks + ' perkara', info.jumlah_arsip + ' arsip · ' + info.ukuran_indeks + ' KB'));
    ubinWadah.appendChild(ubin('File perkara', info.jumlah_file + ' berkas', info.jumlah_ganda ? info.jumlah_ganda + ' jalur ganda' : 'tidak ada ganda'));
    ubinWadah.appendChild(ubin('File konflik', info.konflik && info.konflik.length ? info.konflik.length + ' berkas' : 'Tidak ada', 'di folder perkara'));
    ubinWadah.appendChild(ubin('Langganan', info.langganan_aktif + ' aktif', info.langganan_minta + ' permintaan'));
    wadah.appendChild(ubinWadah);
    if (info.konflik && info.konflik.length) {
      wadah.appendChild(el('div', 'k231-kabar', 'Berkas konflik: ' + info.konflik.slice(0, 6).join(', ')));
    }
    var lingkungan = el('div', 'k231-dua');
    var kartu = el('div', 'k231-kartu');
    kartu.appendChild(el('h2', '', 'Lingkungan'));
    var dl = document.createElement('dl');
    [['Versi deployment', info.versi || '-'], ['Gerbang langganan', info.gerbang_langganan ? 'Nyala' : 'Mati']].forEach(function (pas) {
      var div = el('div', 'k231-brs');
      div.appendChild(el('dt', '', pas[0]));
      div.appendChild(el('dd', '', pas[1]));
      dl.appendChild(div);
    });
    kartu.appendChild(dl);
    lingkungan.appendChild(kartu);
    wadah.appendChild(lingkungan);

    var hPersonel = el('h2', '', 'Personel');
    wadah.appendChild(hPersonel);
    wadah.appendChild(tabelPersonel(d.orang || []));
    var tautan = el('p', 'sub');
    tautan.innerHTML = '<a href="personel.html">Kelola personel</a> · <a href="langganan.html">Langganan</a> · <a href="tindak_pidana.html">Tindak pidana</a>';
    wadah.appendChild(tautan);

    if (typeof window.devPasangLangganan === 'function') window.devPasangLangganan(wadah, { saya: saya, diagnosa: d });
    if (typeof window.devPasangConfig === 'function') window.devPasangConfig(wadah, { saya: saya });
  }

  window.devPasang = devPasang;
})();
