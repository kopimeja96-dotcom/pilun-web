/* web/detail_paksa.js - kotak info kunci + tombol paksa-buka di halaman
   detail (Fitur 17B, #22, PUTARAN 9).
   Setia sumber/ui.py:776-784 + tampilan/detail.html:55-62 (templat paling
   update): bila perkara dikunci orang lain, kotak info menampilkan pemilik,
   komputer, keperluan, sejak, sampai, sisa menit — dan di dalam kotak yang
   sama, hanya bila boleh_kelola, ada tombol "Paksa buka kunci" (panel
   konfirmasi window.pilunPanelPaksaBuka yang sudah ada, Fitur 17).
   Bila kunci milik sendiri: kotak "Anda mengunci perkara ini…" tanpa tombol
   (tombol "Lepas kunci" lama tidak ikut — pelepasan kunci sendiri di web
   terjadi saat panel kelola ditutup, kelola.js).
   Tanpa emoji (filter anti-slop; glif kunci di templat lama tidak ditiru),
   memakai kelas .info / .tbl bahaya yang sudah ada di gaya.css.
   Dipanggil detail.js dari muat(): pasang(keadaan, muatUlang). */
(function () {
  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined && teks !== null) e.textContent = teks;
    return e;
  }

  function pasang(keadaan, muatUlang) {
    var lama = document.getElementById('kunciInfo');
    if (lama && lama.parentNode) lama.parentNode.removeChild(lama);
    keadaan = keadaan || {};
    var kunci = keadaan.kunci;
    if (!kunci) return;
    var aksi = document.getElementById('aksi');
    var kotak = el('div', 'info');
    kotak.id = 'kunciInfo';
    if (keadaan.kunci_saya) {
      kotak.appendChild(document.createTextNode('Anda mengunci perkara ini untuk '));
      kotak.appendChild(el('em', '', kunci.untuk || '-'));
      kotak.appendChild(document.createTextNode(' sejak ' + (kunci.sejak || '-') +
        ' (berakhir ' + (kunci.sampai || '-') + ').'));
    } else {
      kotak.appendChild(document.createTextNode('Sedang dikerjakan oleh '));
      kotak.appendChild(el('strong', '', kunci.oleh || '?'));
      kotak.appendChild(document.createTextNode(' (' + (kunci.komputer || '?') + ') untuk '));
      kotak.appendChild(el('em', '', kunci.untuk || '-'));
      kotak.appendChild(document.createTextNode(' sejak ' + (kunci.sejak || '-') +
        '; kunci berakhir ' + (kunci.sampai || '-') +
        ' (sisa ' + (kunci.sisa_menit === undefined || kunci.sisa_menit === null ? '-' : String(kunci.sisa_menit)) + ' menit).'));
      if (keadaan.boleh_kelola) {
        var b = el('button', 'tbl bahaya', 'Paksa buka kunci');
        b.type = 'button';
        b.setAttribute('data-paksa-buka', '1');
        b.addEventListener('click', function () {
          if (!window.pilunPanelPaksaBuka || typeof window.pilunPanelPaksaBuka.buka !== 'function') return;
          window.pilunPanelPaksaBuka.buka(keadaan, function (sudah) {
            if (sudah && typeof muatUlang === 'function') muatUlang();
          });
        });
        kotak.appendChild(document.createTextNode(' '));
        kotak.appendChild(b);
      }
    }
    if (aksi && aksi.parentNode) aksi.parentNode.insertBefore(kotak, aksi);
    else if (document.querySelector('main')) document.querySelector('main').appendChild(kotak);
    else document.body.appendChild(kotak);
  }

  window.pilunDetailPaksa = { pasang: pasang };
})();
