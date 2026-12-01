// web/tema.js — S1: ganti tema terang/gelap + buka/tutup bilah sisi (sentuh).
// Tema disimpan di localStorage (pilun_tema) dan diterapkan sedini mungkin.
(function () {
  var KUNCI = 'pilun_tema';

  function temaSekarang() {
    try { return localStorage.getItem(KUNCI) || 'terang'; } catch (e) { return 'terang'; }
  }
  function terapkan(t) {
    document.documentElement.setAttribute('data-tema', t);
    var b = document.getElementById('tombol-tema');
    if (b) {
      var lbl = b.querySelector('.lbl');
      if (lbl) lbl.textContent = t === 'gelap' ? 'Terang' : 'Gelap';
      else b.textContent = t === 'gelap' ? 'Terang' : 'Gelap';
    }
  }
  function simpan(t) {
    try { localStorage.setItem(KUNCI, t); } catch (e) { /* abaikan */ }
  }
  function alihTema() {
    var t = temaSekarang() === 'gelap' ? 'terang' : 'gelap';
    simpan(t);
    terapkan(t);
    return t;
  }
  function alihSidebar() {
    var s = document.querySelector('.side');
    if (s) s.classList.toggle('k210-buka');
  }
  function pasang() {
    var b = document.getElementById('tombol-tema');
    if (b) b.onclick = alihTema;
    var logo = document.querySelector('.side .logo');
    if (logo) logo.onclick = alihSidebar;
  }

  terapkan(temaSekarang());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pasang);
  else pasang();

  window.pilunTema = { alihTema: alihTema, terapkan: terapkan, temaSekarang: temaSekarang, alihSidebar: alihSidebar };
})();
