/**
 * Form perkara baru (Fitur 04) — mengikuti susunan form /baru aplikasi lama.
 * Dipasang sekali ke elemen yang diberikan: window.baruPasang(elemen, {saya, saatBuat}).
 * Isian pokok saja; data lain dilengkapi lewat Edit data perkara.
 * Status awal perkara baru: masuk; penyidik ditunjuk belakangan (Fitur 05).
 */
(function () {
  function $(id) { return document.getElementById(id); }
  function buat(tag, isi) {
    var e = document.createElement(tag);
    if (isi) e.textContent = isi;
    return e;
  }
  function baris(label, anak, idBaris) {
    var tr = document.createElement('tr');
    if (idBaris) tr.id = idBaris;
    var td1 = document.createElement('td'); td1.className = 'k'; td1.textContent = label;
    var td2 = document.createElement('td'); td2.appendChild(anak);
    tr.appendChild(td1); tr.appendChild(td2);
    return tr;
  }
  function pilihan(select, daftar, nilai) {
    select.innerHTML = '';
    daftar.forEach(function (d) {
      var o = document.createElement('option');
      o.value = d[0]; o.textContent = d[1];
      if (nilai !== undefined && d[0] === nilai) o.selected = true;
      select.appendChild(o);
    });
  }
  function pimpinan(peran) {
    return (peran || []).some(function (p) { return ['kasat', 'kbo', 'pengelola'].indexOf(p) >= 0; });
  }

  window.baruPasang = function (wadah, opsi) {
    if (!wadah || wadah._baruTerpasang) return;
    wadah._baruTerpasang = true;
    opsi = opsi || {};
    var saya = opsi.saya || {};

    var judul = buat('h2', 'Perkara baru');
    var sub = buat('div', 'Isian pokok saja; data lain dilengkapi lewat Edit data perkara. Status awal: masuk. Folder dibuat di perkara/<tahun>/ dan tidak ada yang ditimpa.');
    sub.className = 'kecil'; sub.style.marginBottom = '8px';
    var galat = buat('div'); galat.id = 'baru-galat'; galat.className = 'galat sembunyi';
    var sukses = buat('div'); sukses.id = 'baru-sukses'; sukses.className = 'sembunyi';
    sukses.style.cssText = 'background:rgba(22,163,74,.08);border:1px solid rgba(22,163,74,.3);border-radius:10px;padding:8px 10px;margin:8px 0';

    var form = document.createElement('form');
    form.id = 'baru-form';
    var tabel = document.createElement('table');

    var jenis = document.createElement('select'); jenis.id = 'baru-jenis_dasar'; jenis.className = 'isi';
    pilihan(jenis, [['LP', 'LP'], ['LPM', 'LPM'], ['SPM', 'SPM - surat pengaduan masyarakat']], 'LPM');
    var lp = document.createElement('input'); lp.id = 'baru-lp'; lp.className = 'isi'; lp.placeholder = 'misal 125';
    var tglLp = document.createElement('input'); tglLp.id = 'baru-tanggal_lp'; tglLp.className = 'isi'; tglLp.type = 'date';
    var tglKejadian = document.createElement('input'); tglKejadian.id = 'baru-tanggal_kejadian'; tglKejadian.className = 'isi'; tglKejadian.type = 'date';
    var jenisPidana = document.createElement('select'); jenisPidana.id = 'baru-jenis_pidana'; jenisPidana.className = 'isi';
    var jenisLain = document.createElement('input'); jenisLain.id = 'baru-jenis_pidana_lain'; jenisLain.className = 'isi';
    jenisLain.placeholder = 'tulis jenis pidana sendiri'; jenisLain.style.display = 'none';
    var pasal = document.createElement('select'); pasal.id = 'baru-pasal'; pasal.className = 'isi';
    var pasalLain = document.createElement('input'); pasalLain.id = 'baru-pasal_lain'; pasalLain.className = 'isi';
    pasalLain.placeholder = 'tulis pasal sendiri'; pasalLain.style.display = 'none';
    var uraian = document.createElement('textarea'); uraian.id = 'baru-uraian_pidana'; uraian.className = 'isi'; uraian.rows = 3;
    var sapaan = document.createElement('select'); sapaan.id = 'baru-pelapor_sapaan'; sapaan.className = 'isi';
    pilihan(sapaan, [['', '-'], ['Sdr.', 'Sdr.'], ['Sdri.', 'Sdri.']], '');
    var pelaporNama = document.createElement('input'); pelaporNama.id = 'baru-pelapor_nama'; pelaporNama.className = 'isi';
    var pelaporAlamat = document.createElement('input'); pelaporAlamat.id = 'baru-pelapor_alamat'; pelaporAlamat.className = 'isi';
    var terlaporNama = document.createElement('input'); terlaporNama.id = 'baru-terlapor_nama'; terlaporNama.className = 'isi';
    terlaporNama.placeholder = 'boleh kosong';
    var tempat = document.createElement('input'); tempat.id = 'baru-tempat_kejadian'; tempat.className = 'isi';
    var unit = document.createElement('select'); unit.id = 'baru-unit'; unit.className = 'isi';
    var unitTetap = buat('div'); unitTetap.id = 'baru-unit_tetap';
    var tulisSheet = document.createElement('input'); tulisSheet.id = 'baru-tulis_sheet'; tulisSheet.type = 'checkbox'; tulisSheet.value = '1';
    var labelSheet = document.createElement('label');
    labelSheet.appendChild(tulisSheet);
    labelSheet.appendChild(document.createTextNode(' Tulis ke spreadsheet (hanya LPM/SPM)'));

    var wadahJenisPidana = document.createElement('div');
    wadahJenisPidana.appendChild(jenisPidana); wadahJenisPidana.appendChild(jenisLain);
    var wadahPasal = document.createElement('div');
    wadahPasal.appendChild(pasal); wadahPasal.appendChild(pasalLain);
    var wadahUnit = document.createElement('div');
    wadahUnit.appendChild(unit); wadahUnit.appendChild(unitTetap);

    tabel.appendChild(baris('Jenis dasar *', jenis));
    tabel.appendChild(baris('No. LP *', lp, 'baru-baris_lp'));
    tabel.appendChild(baris('Tanggal LP', tglLp, 'baru-baris_tgl'));
    tabel.appendChild(baris('Tanggal kejadian', tglKejadian));
    tabel.appendChild(baris('Unit *', wadahUnit, 'baru-baris_unit'));
    tabel.appendChild(baris('Jenis pidana', wadahJenisPidana));
    tabel.appendChild(baris('Pasal', wadahPasal));
    tabel.appendChild(baris('Uraian singkat', uraian));
    tabel.appendChild(baris('Sapaan pelapor', sapaan));
    tabel.appendChild(baris('Nama pelapor', pelaporNama, 'baru-baris_pelapor'));
    tabel.appendChild(baris('Alamat pelapor', pelaporAlamat));
    tabel.appendChild(baris('Nama terlapor', terlaporNama));
    tabel.appendChild(baris('Tempat kejadian', tempat));
    tabel.appendChild(baris('Spreadsheet', labelSheet, 'baru-baris_sheet'));
    form.appendChild(tabel);
    var tombol = document.createElement('button'); tombol.id = 'baru-kirim'; tombol.type = 'submit'; tombol.className = 'utama';
    tombol.textContent = 'Buat perkara'; tombol.style.marginTop = '10px';
    form.appendChild(tombol);

    wadah.appendChild(judul); wadah.appendChild(sub);
    wadah.appendChild(galat); wadah.appendChild(sukses); wadah.appendChild(form);

    var daftarTp = []; // [{pidana, pasal, uraian}] dari aksi tindak_pidana (D2 Fitur 19, K145 lama)
    var petaTp = {}; // pasal -> {pidana, uraian}, untuk isi uraian otomatis
    function isiUraian() {
      // K145 lama: pasal terpilih mengisi uraian otomatis.
      var u = petaTp[pasal.value];
      if (u) uraian.value = u.uraian || '';
    }
    function isiPasal() {
      var j = jenisPidana.value;
      var daftar = [];
      if (j && j !== '__lain__') {
        daftarTp.forEach(function (x) {
          if (x.pidana === j && x.pasal) daftar.push([x.pasal, x.pasal]);
        });
      }
      daftar.push(['__lain__', '(lain, tulis sendiri)']);
      pilihan(pasal, daftar, daftar[0][0]);
      pasalLain.style.display = pasal.value === '__lain__' ? '' : 'none';
      jenisLain.style.display = j === '__lain__' ? '' : 'none';
      isiUraian();
    }
    function isiJenis() {
      var spm = jenis.value === 'SPM';
      $('baru-baris_lp').style.display = spm ? 'none' : '';
      $('baru-baris_sheet').style.display = (jenis.value === 'LPM' || spm) ? '' : 'none';
      $('baru-baris_tgl').firstChild.textContent = spm ? 'Tanggal surat pengaduan *' : 'Tanggal LP';
      $('baru-baris_pelapor').firstChild.textContent = spm ? 'Nama pelapor / pengadu *' : 'Nama pelapor';
    }
    jenis.addEventListener('change', isiJenis);
    jenisPidana.addEventListener('change', isiPasal);
    pasal.addEventListener('change', function () { pasalLain.style.display = pasal.value === '__lain__' ? '' : 'none'; isiUraian(); });

    function tampilGalat(t) {
      if (!t) { galat.classList.add('sembunyi'); return; }
      galat.textContent = t; galat.classList.remove('sembunyi');
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      tampilGalat(''); sukses.classList.add('sembunyi'); sukses.innerHTML = '';
      tombol.disabled = true;
      var isi = {
        jenis_dasar: jenis.value, lp: lp.value, tanggal_lp: tglLp.value,
        tanggal_kejadian: tglKejadian.value, jenis_pidana: jenisPidana.value,
        jenis_pidana_lain: jenisLain.value, pasal: pasal.value, pasal_lain: pasalLain.value,
        uraian_pidana: uraian.value, pelapor_sapaan: sapaan.value,
        pelapor_nama: pelaporNama.value, pelapor_alamat: pelaporAlamat.value,
        terlapor_nama: terlaporNama.value, tempat_kejadian: tempat.value,
        unit: unit.value || saya.unit || '', tulis_sheet: tulisSheet.checked ? '1' : ''
      };
      var kirim = window.pilun.baru
        ? function (x) { return window.pilun.baru(x); }
        : function (x) { return window.pilun.panggil('perkara_baru', x); };
      var r;
      try { r = await kirim(isi); }
      catch (err) { r = { ok: false, pesan: err.message || 'Tidak bisa menghubungi server PILUN' }; }
      tombol.disabled = false;
      if (!r.ok) { tampilGalat(r.pesan || 'Gagal membuat perkara.'); return; }
      var a = document.createElement('a');
      a.href = 'detail.html?p=' + encodeURIComponent(r.data.jalur);
      a.textContent = 'Buka ' + (r.data.label || 'perkara baru');
      sukses.appendChild(document.createTextNode('Perkara baru dibuat: ' + (r.data.label || '') + ' — '));
      sukses.appendChild(a);
      sukses.classList.remove('sembunyi');
      if (opsi.saatBuat) opsi.saatBuat(r.data.jalur);
    });

    // Rujukan tindak pidana + daftar unit (pimpinan memilih, lainnya unit sendiri).
    var ambil = window.pilun.panggil ? window.pilun.panggil.bind(window.pilun) : null;
    if (ambil) {
      ambil('tindak_pidana').then(function (r) {
        if (r.ok && r.data && Array.isArray(r.data.daftar)) {
          daftarTp = r.data.daftar;
          petaTp = r.data.peta || {};
          var nama = [];
          daftarTp.forEach(function (x) { if (x.pidana && nama.indexOf(x.pidana) === -1) nama.push(x.pidana); });
          var daftar = nama.map(function (k) { return [k, k]; });
          daftar.push(['__lain__', '(lain, tulis sendiri)']);
          pilihan(jenisPidana, daftar, daftar[0] ? daftar[0][0] : '__lain__');
          isiPasal();
        }
      });
      ambil('personel').then(function (r) {
        var daftar = (r.ok ? r.data.daftar : []) || [];
        if (pimpinan(saya.peran)) {
          var unitSet = {};
          daftar.forEach(function (x) { if (x.unit) unitSet[x.unit] = true; });
          var unitDaftar = Object.keys(unitSet).sort().map(function (u) { return [u, u]; });
          unitDaftar.unshift(['', '-- pilih unit --']);
          pilihan(unit, unitDaftar, saya.unit || '');
          unitTetap.style.display = 'none';
        } else {
          unit.style.display = 'none';
          unitTetap.textContent = saya.unit || '-';
          unit.value = saya.unit || '';
        }
      });
    }
    isiJenis();
    isiPasal();
  };
})();
