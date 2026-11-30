/* web/arsip.js - halaman daftar arsip (Fitur 11): perkara yang dipindah ke
   perkara_arsip/. Butuh window.pilun (api.js). Dipanggil arsip.html:
   window.arsipPasang(wadah, {}). Tabel memakai .tabel gaya.css (di HP jadi kartu). */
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

  function tabel(baris) {
    var bungkus = el('div', 'bungkus-tabel');
    var t = el('table', 'tabel');
    var kepala = ['Perkara', 'Status', 'Unit', 'Diarsipkan', 'Tujuan'];
    var thead = document.createElement('thead');
    var tr = document.createElement('tr');
    kepala.forEach(function (h) { tr.appendChild(el('th', '', h)); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tbody = document.createElement('tbody');
    baris.forEach(function (b) {
      var r = document.createElement('tr');
      var td1 = el('td', 'pokok', b.label || '(tanpa label)');
      td1.setAttribute('data-label', 'Perkara');
      r.appendChild(td1);
      [['Status', b.status], ['Unit', b.unit], ['Diarsipkan', b.diarsipkan], ['Tujuan', b.tujuan]].forEach(function (pas) {
        var td = el('td', '', pas[1] || '-');
        td.setAttribute('data-label', pas[0]);
        r.appendChild(td);
      });
      tbody.appendChild(r);
    });
    t.appendChild(tbody);
    bungkus.appendChild(t);
    return bungkus;
  }

  async function arsipPasang(wadah, opsi) {
    if (!wadah) return;
    wadah.textContent = '';
    if (!window.pilun || typeof window.pilun.panggil !== 'function') {
      wadah.appendChild(el('p', 'kosong', 'api.js belum termuat.'));
      return;
    }
    if (!localStorage.getItem('pilun_token')) {
      wadah.appendChild(el('p', 'kosong', 'Anda belum masuk. Masuk lewat halaman daftar.'));
      return;
    }
    wadah.appendChild(el('p', 'kosong', 'Memuat daftar arsip…'));
    var r = await api('arsip_daftar', {});
    wadah.textContent = '';
    if (!r.ok) {
      if (r.kode === 'perlu_login') wadah.appendChild(el('p', 'kosong', 'Sesi habis. Silakan login ulang.'));
      else wadah.appendChild(el('p', 'pita galat', 'Gagal memuat daftar arsip: ' + (r.pesan || r.kode)));
      return;
    }
    var baris = (r.data && r.data.baris) || [];
    if (!baris.length) {
      wadah.appendChild(el('p', 'kosong', 'Belum ada perkara yang diarsipkan.'));
      return;
    }
    wadah.appendChild(tabel(baris));
  }

  window.arsipPasang = arsipPasang;
})();
