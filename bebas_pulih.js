/* web/bebas_pulih.js - tombol Pulihkan di daftar dokumen bebas terhapus (Fitur 18B, #34/#35).
   Satu tombol per baris yang backend izinkan (pulih: true); klik membuka
   dialog konfirmasi tanyaPulih, sukses memuat ulang daftar terhapus.
   Dipisah dari bebas.js supaya berkas itu tetap < 250 baris.
   Butuh window.pilunBebasDialog (bebas_dialog.js). Dipanggil bebas.js: muatTerhapus. */
(function () {
  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }

  // Render baris tombol Pulihkan di bawah tabel terhapus; tanpa tombol bila
  // tidak ada baris yang boleh dipulihkan.
  function pasang(wadah, baris, muatUlang) {
    var bar = el('div', 'baris-tbl');
    (baris || []).forEach(function (x) {
      if (!x.pulih) return;
      var b = el('button', 'tbl', 'Pulihkan');
      b.type = 'button'; b.setAttribute('data-pulih', ''); b.setAttribute('data-b', x.id);
      b.addEventListener('click', function () {
        window.pilunBebasDialog.tanyaPulih({ b: x.id,
          saatSelesai: function (ok) { if (ok && typeof muatUlang === 'function') muatUlang(); } });
      });
      bar.appendChild(b);
    });
    if (bar.childNodes.length) wadah.appendChild(bar);
  }

  window.pilunBebasPulih = { pasang: pasang };
})();
