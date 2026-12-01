/* web/bebas_buka.js - buka dokumen bebas seperti berkas perkara (Fitur 18C, #34/#35).
   Jalur #25 (C-bagi + E): "Buka untuk edit" membagikan berkas ke email pemakai
   (tautan edit tampil), "Selesai & cabut akses" mencabutnya lagi, "Unggah hasil
   edit" mengganti isi .docx dengan berkas hasil edit. Tautan "Buka" (unduh)
   tetap ada di sampingnya. Dipanggil web/bebas.js lewat
   window.pilunBebasBuka.pasangBaris(bar, b, berkas) per baris berkas.
   Kelas CSS sudah ada di gaya.css; tidak butuh gaya baru. */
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
  function statusBaris(bar, teks, jenis) {
    var s = bar.querySelector('[data-buka-status]');
    if (!s) return;
    s.textContent = teks || '';
    s.className = 'kecil' + (jenis ? ' ' + jenis : '');
  }
  // Berkas -> base64 (tanpa awalan data:).
  function bacaBase64(berkas) {
    return new Promise(function (selesai, gagal) {
      var baca = new FileReader();
      baca.onload = function () {
        var hasil = String(baca.result || '');
        var i = hasil.indexOf(',');
        selesai(i >= 0 ? hasil.slice(i + 1) : hasil);
      };
      baca.onerror = function () { gagal(new Error('tidak bisa membaca berkas')); };
      baca.readAsDataURL(berkas);
    });
  }

  function pasangBaris(bar, b, berkas) {
    var rel = berkas.rel;
    var tautanEdit = null, tombolCabut = null;
    var st = el('span', 'kecil', '');
    st.setAttribute('data-buka-status', '');

    var tombolBagi = el('button', 'tbl kecil', 'Buka untuk edit');
    tombolBagi.type = 'button';
    tombolBagi.setAttribute('data-bagi', '');
    tombolBagi.setAttribute('data-rel', rel);
    tombolBagi.addEventListener('click', async function () {
      tombolBagi.disabled = true;
      statusBaris(bar, 'Membagikan berkas…');
      var r = await api('bebas_bagi', { b: b, rel: rel });
      tombolBagi.disabled = false;
      if (!r.ok) { statusBaris(bar, 'Gagal: ' + (r.pesan || r.kode), 'bahaya'); return; }
      tautanEdit = el('a', 'tbl kecil', 'Buka di Docs');
      tautanEdit.href = (r.data && r.data.url) || berkas.url;
      tautanEdit.target = '_blank'; tautanEdit.rel = 'noopener';
      bar.appendChild(tautanEdit);
      tombolCabut = el('button', 'tbl kecil', 'Selesai & cabut akses');
      tombolCabut.type = 'button';
      tombolCabut.setAttribute('data-cabut', '');
      tombolCabut.setAttribute('data-rel', rel);
      tombolCabut.addEventListener('click', async function () {
        tombolCabut.disabled = true;
        var r2 = await api('bebas_cabut', { b: b, rel: rel });
        tombolCabut.disabled = false;
        if (!r2.ok) { statusBaris(bar, 'Gagal: ' + (r2.pesan || r2.kode), 'bahaya'); return; }
        if (tautanEdit && tautanEdit.parentNode) tautanEdit.parentNode.removeChild(tautanEdit);
        tautanEdit = null;
        if (tombolCabut.parentNode) tombolCabut.parentNode.removeChild(tombolCabut);
        tombolCabut = null;
        tombolBagi.style.display = '';
        statusBaris(bar, 'Akses edit dicabut.');
      });
      bar.appendChild(tombolCabut);
      tombolBagi.style.display = 'none';
      statusBaris(bar, 'Dibagikan ke ' + ((r.data && r.data.email) || '') + '. Tekan "Selesai & cabut akses" bila sudah selesai.');
    });

    var tombolUnggah = el('button', 'tbl kecil', 'Unggah hasil edit');
    tombolUnggah.type = 'button';
    tombolUnggah.setAttribute('data-unggah', '');
    tombolUnggah.setAttribute('data-rel', rel);
    var pilih = document.createElement('input');
    pilih.type = 'file'; pilih.accept = '.docx'; pilih.style.display = 'none';
    tombolUnggah.addEventListener('click', function () { pilih.click(); });
    pilih.addEventListener('change', async function () {
      var f = pilih.files && pilih.files[0];
      if (!f) return;
      statusBaris(bar, 'Mengunggah ' + f.name + '…');
      var isi;
      try { isi = await bacaBase64(f); }
      catch (e) { statusBaris(bar, 'Gagal membaca berkas.', 'bahaya'); return; }
      var r = await api('bebas_unggah', { b: b, rel: rel, isi: isi });
      if (!r.ok) { statusBaris(bar, 'Gagal: ' + (r.pesan || r.kode), 'bahaya'); return; }
      statusBaris(bar, 'Hasil edit tersimpan (' + f.name + ').');
      pilih.value = '';
    });

    bar.appendChild(tombolBagi);
    bar.appendChild(tombolUnggah);
    bar.appendChild(pilih);
    bar.appendChild(st);
  }

  window.pilunBebasBuka = { pasangBaris: pasangBaris };
})();
