/* web/developer_config.js - seksi config halaman developer (Fitur 22):
   periksa template (#33) + config data lama (Q1 Fitur 20) + config
   sinkron (#55, bagian developer). Hanya pengelola (devPasang sudah
   memeriksa peran; aksi backend memeriksa ulang). Dipanggil developer.js:
   window.devPasangConfig(wadah, {saya}). */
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

  function seksiPeriksa(wadah) {
    var seksi = el('section');
    seksi.appendChild(el('h2', '', 'Periksa template'));
    var galat = el('p', 'pita galat');
    galat.hidden = true;
    seksi.appendChild(galat);
    var lbl = el('label', '', 'Jenis dokumen');
    var pilih = document.createElement('select');
    pilih.id = 'dev-periksa-jenis';
    var kosong = document.createElement('option');
    kosong.value = '';
    kosong.textContent = 'Pilih jenis…';
    pilih.appendChild(kosong);
    lbl.appendChild(pilih);
    seksi.appendChild(lbl);
    var hasil = el('div');
    hasil.id = 'dev-periksa-hasil';
    seksi.appendChild(hasil);
    pilih.addEventListener('change', async function () {
      hasil.textContent = '';
      galat.hidden = true;
      if (!pilih.value) return;
      var r = await api('dev_periksa', { jenis: pilih.value });
      if (!r.ok) { galat.textContent = 'Gagal memeriksa: ' + (r.pesan || r.kode); galat.hidden = false; return; }
      var d = r.data || {};
      hasil.appendChild(el('p', 'sub', 'Template: ' + (d.template || '-') + ' · ' + Object.keys(d.penanda || {}).length + ' penanda'));
      var daftar = el('ul');
      Object.keys(d.penanda || {}).sort().forEach(function (k) {
        daftar.appendChild(el('li', '', k + ' — ' + d.penanda[k] + ' kali'));
      });
      hasil.appendChild(daftar);
    });
    wadah.appendChild(seksi);
    api('dok_jenis').then(function (r) {
      if (!r.ok) return;
      (r.data.baris || []).forEach(function (b) {
        var o = document.createElement('option');
        o.value = b.id;
        o.textContent = b.nama || b.id;
        pilih.appendChild(o);
      });
    });
  }

  function formConfig(idForm, judul, idInput, idCek, labelInput, labelCek, aksiBaca, aksiSimpan, bangunParam) {
    var seksi = el('section');
    seksi.appendChild(el('h2', '', judul));
    var galat = el('p', 'pita galat');
    galat.hidden = true;
    seksi.appendChild(galat);
    var sukses = el('p', 'pita');
    sukses.hidden = true;
    seksi.appendChild(sukses);
    var form = el('form');
    form.id = idForm;
    var lbl = el('label', '', labelInput);
    var input = document.createElement('input');
    input.id = idInput;
    input.type = 'text';
    lbl.appendChild(input);
    form.appendChild(lbl);
    var cek = null;
    if (idCek) {
      var lblCek = el('label', '', labelCek);
      cek = document.createElement('input');
      cek.id = idCek;
      cek.type = 'checkbox';
      lblCek.appendChild(cek);
      form.appendChild(lblCek);
    }
    var kirim = el('button', 'tbl utama', 'Simpan');
    kirim.type = 'submit';
    form.appendChild(kirim);
    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      galat.hidden = true;
      sukses.hidden = true;
      var r = await api(aksiSimpan, bangunParam(input.value, cek ? cek.checked : undefined));
      if (!r.ok) { galat.textContent = 'Gagal menyimpan: ' + (r.pesan || r.kode); galat.hidden = false; return; }
      sukses.textContent = 'Tersimpan.';
      sukses.hidden = false;
    });
    seksi.appendChild(form);
    api(aksiBaca).then(function (r) {
      if (!r.ok) return;
      input.value = r.data.spreadsheet_id || '';
      if (cek) cek.checked = !!r.data.asli;
      var log = document.getElementById(idInput + '-log');
      if (log && r.data.log_folder !== undefined) log.value = r.data.log_folder;
    });
    return seksi;
  }

  function devPasangConfig(wadah, opsi) {
    seksiPeriksa(wadah);
    wadah.appendChild(formConfig('dev-datalama-form', 'Config data lama', 'dev-datalama-id', 'dev-datalama-asli',
      'ID spreadsheet sumber SELRA', 'Spreadsheet asli (bukan salinan uji)',
      'dev_data_lama_config', 'dev_data_lama_config_simpan',
      function (id, asli) { return { spreadsheet_id: id, asli: !!asli }; }));
    var sk = formConfig('dev-sinkron-form', 'Config sinkron spreadsheet', 'dev-sinkron-id', null,
      'ID spreadsheet tujuan', '',
      'dev_sinkron_config', 'dev_sinkron_config_simpan',
      function (id) {
        var log = document.getElementById('dev-sinkron-id-log');
        return { spreadsheet_id: id, log_folder: log ? log.value : 'sinkron_log' };
      });
    // Medan folder log ditambah sesudah form dibuat (dipakai saat simpan).
    var lblLog = el('label', '', 'Folder log');
    var inLog = document.createElement('input');
    inLog.id = 'dev-sinkron-id-log';
    inLog.type = 'text';
    lblLog.appendChild(inLog);
    sk.querySelector('form').insertBefore(lblLog, sk.querySelector('button'));
    wadah.appendChild(sk);
  }

  window.devPasangConfig = devPasangConfig;
})();
