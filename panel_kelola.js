/* web/panel_kelola.js - panel Kelola perkara (Fitur 05): tunjuk, status,
   serah-terima, anggota, spreadsheet. Butuh window.pilun (api.js).
   Dipanggil detail.js: window.pilunPanelKelola.buka(keadaan, selesai)
   Susunan mengikuti sumber/tampilan/kelola_panel.html + dialog tunjuk lama. */
(function () {
  var DENYUT_MS = 5 * 60 * 1000;
  var k = { jalur: '', isi: null, rev: '', label: '', data: null, panel: null, denyut: null, selesai: null, sedang: false };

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
  function status(teks, jenis) {
    if (!k.panel) return;
    var s = k.panel.querySelector('.panel-status');
    if (!s) return;
    s.textContent = teks || '';
    s.className = 'panel-status kecil' + (jenis ? ' ' + jenis : '');
  }
  function ambil(o, titik) { return titik.split('.').reduce(function (a, x) { return a && a[x] !== undefined ? a[x] : ''; }, o); }
  function tambah(ibu) { for (var i = 1; i < arguments.length; i++) ibu.appendChild(arguments[i]); return ibu; }

  // ---------- bangun tampilan ----------
  function medan(label, kontrol) { return tambah(el('label', 'isian'), el('span', '', label), kontrol); }
  function pilih(nama, pilihan, kini, kosong) {
    var s = el('select', ''); s.name = nama;
    if (kosong !== false) { var p0 = el('option', '', '— pilih —'); p0.value = ''; s.appendChild(p0); }
    (pilihan || []).forEach(function (p) {
      var t = el('option', '', p.sebut || p.id); t.value = p.id;
      if (p.id === kini) t.selected = true;
      if (p.mati) t.disabled = true;
      s.appendChild(t);
    });
    return s;
  }
  function pilihGrup(nama, grup, kini) {
    var s = el('select', ''); s.name = nama;
    (grup || []).forEach(function (g) {
      var og = document.createElement('optgroup'); og.label = g.unit;
      g.anggota.forEach(function (p) {
        var t = el('option', '', p.sebut + (p.id === kini ? ' (sekarang)' : '')); t.value = p.id;
        if (p.id === kini) t.selected = true;
        og.appendChild(t);
      });
      s.appendChild(og);
    });
    return s;
  }
  function masuk(nama, nilai, tipe, placeholder) {
    var i = el('input', ''); i.name = nama; i.type = tipe || 'text';
    if (nilai) i.value = nilai;
    if (placeholder) i.placeholder = placeholder;
    return i;
  }
  function kirimBtn(teks, aksi, utama) {
    var b = el('button', 'tbl' + (utama ? ' utama' : ''), teks);
    b.type = 'button'; b.setAttribute('data-kirim', aksi);
    b.addEventListener('click', function () { kirimDari(b, aksi); });
    return b;
  }
  function buatSeksi(nama, judul) {
    var s = el('section', 'kartu-k'); s.setAttribute('data-seksi', nama);
    s.appendChild(el('h3', '', judul)); return s;
  }
  function seksiTunjuk(d) {
    var s = buatSeksi('tunjuk', d.pembantu ? 'Ganti penyidik pembantu' : 'Tunjuk penyidik pembantu');
    tambah(s, el('div', 'kecil redup', 'Penyidik: ' + (d.kanit || '(Kanit unit belum ditemukan)') + ' — Kanit ' + (d.unit || '') + ', diisi otomatis.' + (d.boleh_ambil ? ' Perkara ini akan masuk ke ' + d.unit + '.' : '')),
      medan('Penyidik Pembantu (penanggung jawab berkas) *', pilih('ke', d.pilihan, d.pembantu)),
      medan('Tanggal Surat (tanggal SP Lidik)', masuk('tgl_surat', ambil(k.isi, 'tanggal.sp_lidik'), 'date')),
      medan('Tanggal Undangan (boleh kosong)', masuk('tgl_undangan', ambil(k.isi, 'tanggal.undangan'), 'date')),
      medan('Pukul Undangan (mis. 10.00, boleh kosong)', masuk('pukul', ambil(k.isi, 'undangan.pukul_undangan'), 'text', '10.00')),
      medan('Keterangan (masuk riwayat, boleh kosong)', masuk('ket', '', 'text')),
      el('div', 'kecil', 'Tanggal atau pukul yang dikosongkan tidak mengubah data yang sudah ada.'),
      kirimBtn('Simpan penunjukan', 'tunjuk', true));
    return s;
  }
  function seksiStatus(d) {
    var s = buatSeksi('status', 'Ubah status');
    tambah(s, medan('Status perkara', pilih('status', d.daftar_status.map(function (x) { return { id: x, sebut: x }; }), d.kelola.status, false)),
      medan('Keterangan (opsional)', masuk('ket', '', 'text')),
      kirimBtn('Ubah', 'status', true));
    return s;
  }
  function seksiSerah(d) {
    var s = buatSeksi('serah', 'Serah-terima penyidik utama');
    tambah(s, medan('Penyidik utama baru', pilihGrup('ke', d.penyidik_grup, d.penyidik_utama)),
      medan('Keterangan (opsional)', masuk('ket', '', 'text')),
      el('div', 'kecil', 'Jika penyidik baru dari unit lain:'));
    [['ya', 'Perkara pindah ke unit penyidik baru; dokumen berikutnya memakai unit baru', true],
     ['tidak', 'Perkara tetap di ' + (d.kelola.unit || ''), false]].forEach(function (r) {
      var lab = el('label', 'pilih'), radio = el('input', '');
      radio.type = 'radio'; radio.name = 'pindah'; radio.value = r[0];
      if (r[2]) radio.checked = true;
      tambah(lab, radio, el('span', '', r[1])); s.appendChild(lab);
    });
    tambah(s, el('div', 'kecil', 'Penyidik baru otomatis masuk anggota; penyidik lama tetap anggota.'),
      kirimBtn('Serahkan', 'serah', true));
    return s;
  }
  function seksiAnggota(d) {
    var s = buatSeksi('anggota', 'Anggota'), sudah = d.kelola.anggota || [], calon = [];
    d.penyidik_grup.forEach(function (g) { g.anggota.forEach(function (p) { if (sudah.indexOf(p.id) < 0) calon.push(p); }); });
    var hapus = sudah.map(function (id) {
      var nama = id;
      d.penyidik_grup.forEach(function (g) { g.anggota.forEach(function (p) { if (p.id === id) nama = p.sebut; }); });
      return { id: id, sebut: nama, mati: id === d.penyidik_utama };
    });
    tambah(s, medan('Tambah anggota', pilih('tambah_id', calon, '')), kirimBtn('+ Tambah', 'tambah'),
      medan('Hapus anggota', pilih('hapus_id', hapus, '')), kirimBtn('Hapus', 'hapus'),
      el('div', 'kecil', 'Penyidik utama tidak bisa dihapus dari anggota.'));
    return s;
  }
  function seksiSheet(d) {
    var s = buatSeksi('sheet', 'Spreadsheet DATA SELRA LPM'), nyala = !!d.kelola.tulis_sheet;
    var b = kirimBtn(nyala ? 'Matikan' : 'Nyalakan', 'sheet', !nyala);
    b.setAttribute('data-nyala', nyala ? '0' : '1');
    tambah(s, el('div', 'kecil', 'Tulis ke spreadsheet: ' + (nyala ? 'NYALA' : 'MATI')), b,
      el('div', 'kecil', 'Nyala: perkara masuk antrean halaman Sinkron Spreadsheet dan ditulis oleh pengelola. Mati: tidak ikut Sinkron; baris yang sudah tertulis di spreadsheet dibiarkan.'));
    return s;
  }
  function render() {
    var d = k.data, isi = k.panel.querySelector('.panel-isi');
    isi.textContent = '';
    tambah(isi, el('div', 'kecil redup', 'Perkara terkunci untuk Anda selama panel ini terbuka (maks. 60 menit, diperpanjang otomatis). Setiap tindakan dicatat atas nama Anda.'),
      el('div', 'kecil', 'Status: ' + (d.kelola.status || '-') + ' · ' + (d.kelola.unit || '-') + ' · penyidik utama: ' + (d.penyidik_utama || '-') + ' · anggota: ' + (d.kelola.anggota || []).join(', ')));
    var kisi = el('div', 'kelola-kisi');
    if (d.boleh_tunjuk) kisi.appendChild(seksiTunjuk(d));
    if (d.boleh_kelola) {
      tambah(kisi, seksiStatus(d), seksiSerah(d), seksiAnggota(d));
      if (d.jenis_dasar === 'LPM' || d.jenis_dasar === 'SPM') kisi.appendChild(seksiSheet(d));
    }
    isi.appendChild(kisi);
  }
  function bikinPanel() {
    var tirai = el('div', 'tirai'), p = el('aside', 'panel');
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Kelola perkara');
    var kepala = el('div', 'panel-kepala');
    tambah(kepala, el('h2', '', 'Kelola perkara — ' + (k.label || k.jalur)));
    var tutupBtn = el('button', 'tutup', '×');
    tutupBtn.type = 'button'; tutupBtn.setAttribute('aria-label', 'Tutup');
    tutupBtn.addEventListener('click', function () { tutup(false); });
    kepala.appendChild(tutupBtn);
    var kaki = el('div', 'panel-kaki');
    tambah(kaki, el('div', 'panel-status kecil', 'Mengambil kunci…'));
    var batal = el('button', 'tbl', 'Tutup');
    batal.type = 'button'; batal.addEventListener('click', function () { tutup(false); });
    kaki.appendChild(batal);
    tambah(p, kepala, el('div', 'panel-isi'), kaki);
    tirai.appendChild(p);
    tirai.addEventListener('click', function (e) { if (e.target === tirai) tutup(false); });
    document.body.appendChild(tirai);
    return tirai;
  }

  // ---------- kirim ----------
  function seksiDari(node) { while (node && !(node.getAttribute && node.getAttribute('data-seksi'))) node = node.parentNode; return node; }
  function nilaiDi(seksi, nama) { var x = seksi ? seksi.querySelector('[name="' + nama + '"]') : null; return x ? x.value : ''; }
  function kirimDari(tombol, aksi) {
    var s = seksiDari(tombol);
    if (aksi === 'tunjuk') return kirim('tunjuk', { ke: nilaiDi(s, 'ke'), tgl_surat: nilaiDi(s, 'tgl_surat'), tgl_undangan: nilaiDi(s, 'tgl_undangan'), pukul: nilaiDi(s, 'pukul'), ket: nilaiDi(s, 'ket') });
    if (aksi === 'status') return kirim('kelola', { aksi: 'status', status: nilaiDi(s, 'status'), ket: nilaiDi(s, 'ket') });
    if (aksi === 'serah') { var pindah = s ? s.querySelector('[name="pindah"]:checked') : null; return kirim('kelola', { aksi: 'serah', ke: nilaiDi(s, 'ke'), pindah: pindah ? pindah.value : 'ya', ket: nilaiDi(s, 'ket') }); }
    if (aksi === 'tambah') return kirim('kelola', { aksi: 'tambah', id: nilaiDi(s, 'tambah_id') });
    if (aksi === 'hapus') return kirim('kelola', { aksi: 'hapus', id: nilaiDi(s, 'hapus_id') });
    if (aksi === 'sheet') return kirim('kelola', { aksi: 'sheet', nyala: tombol.getAttribute('data-nyala') || '1' });
  }
  async function kirim(aksi, param) {
    if (k.sedang) return;
    k.sedang = true; status('Mengirim…');
    param = param || {}; param.jalur = k.jalur; param.rev = k.rev;
    var r = aksi === 'tunjuk' ? await api('tunjuk', param) : await api('kelola', param);
    k.sedang = false;
    if (!r.ok) {
      if (r.kode === 'berubah') status('Perkara ini berubah sejak panel dibuka. Tutup lalu buka lagi.', 'bahaya');
      else if (r.kode === 'terkunci') status('Terkunci oleh ' + (r.kunci && r.kunci.oleh) + '. Panel hanya-baca.', 'bahaya');
      else if (r.kode === 'perlu_login') status('Sesi habis. Silakan login ulang.', 'bahaya');
      else status('Gagal: ' + (r.pesan || r.kode), 'bahaya');
      return;
    }
    tutup(true);
  }

  // ---------- kunci ----------
  function mulaiDenyut() {
    berhentiDenyut();
    k.denyut = setInterval(async function () {
      var r = await api('kunci_denyut', { jalur: k.jalur });
      if (!r.ok) {
        status(r.kode === 'terkunci' ? 'Kunci diambil orang lain: ' + (r.kunci && r.kunci.oleh) + '. Simpan sekarang atau tutup panel.' : 'Kunci tidak bisa diperpanjang: ' + (r.pesan || r.kode), 'bahaya');
        berhentiDenyut(); return;
      }
      status('Terkunci untuk Anda.');
    }, DENYUT_MS);
  }
  function berhentiDenyut() { if (k.denyut) { clearInterval(k.denyut); k.denyut = null; } }
  function bacaSaja() {
    if (!k.panel) return;
    var semua = k.panel.querySelectorAll('input, select, button[data-kirim]');
    for (var i = 0; i < semua.length; i++) semua[i].disabled = true;
  }
  function tutup(sudahSimpan) {
    berhentiDenyut();
    var tirai = k.panel; k.panel = null;
    if (tirai && tirai.parentNode) tirai.parentNode.removeChild(tirai);
    var selesai = k.selesai, lepas = k.jalur;
    k.jalur = ''; k.isi = null; k.rev = ''; k.data = null; k.selesai = null; k.sedang = false;
    if (lepas) api('kunci_lepas', { jalur: lepas });
    if (typeof selesai === 'function') { try { selesai(sudahSimpan); } catch (e) {} }
  }

  // ---------- pintu masuk ----------
  async function buka(keadaan, selesai) {
    keadaan = keadaan || {};
    if (!keadaan.jalur) return;
    if (k.panel) tutup(false);
    k.jalur = keadaan.jalur; k.isi = keadaan.isi || {}; k.rev = keadaan.rev || '';
    k.label = keadaan.label || ''; k.selesai = selesai || null; k.sedang = false;
    k.panel = bikinPanel();
    status('Mengambil kunci…');
    var r = await api('kunci_ambil', { jalur: k.jalur, untuk: 'mengelola perkara' });
    var terkunci = null;
    if (!r.ok) {
      if (r.kode === 'terkunci' && r.kunci) {
        terkunci = r.kunci;
        status('Masih dikerjakan ' + terkunci.oleh + ' (' + terkunci.komputer + ') untuk ' + terkunci.untuk + ', sisa ' + terkunci.sisa_menit + ' menit. Panel dibuka hanya-baca.', 'awas');
      } else { status('Tidak bisa mengambil kunci: ' + (r.pesan || r.kode), 'bahaya'); return; }
    } else { mulaiDenyut(); status('Terkunci untuk Anda. Pilih tindakan lalu tekan tombolnya.'); }
    var d = await api('kelola_data', { jalur: k.jalur });
    if (!d.ok) { status('Tidak bisa memuat data kelola: ' + (d.pesan || d.kode), 'bahaya'); return; }
    k.data = d.data || {}; k.rev = k.data.rev || k.rev;
    render();
    if (terkunci) bacaSaja();
    else status('Terkunci untuk Anda. Pilih tindakan lalu tekan tombolnya.');
  }

  window.pilunPanelKelola = { buka: buka, tutup: function () { tutup(false); }, keadaan: k };
})();
