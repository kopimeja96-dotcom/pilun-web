/* web/langganan.js - halaman langganan (Fitur 13, fungsi #44-46): status
   langganan saya + tombol minta aktivasi + antrean permintaan untuk
   pengelola. Porting _hal_langganan() di sumber/ui.py (baris 346-398).
   Persetujuan tetap offline (keputusan Fitur 03): halaman ini hanya
   menampilkan antrean, tanpa tombol setujui. Butuh window.pilun (api.js).
   Dipanggil langganan.html: window.langgananPasang(wadah, {saya}).
   Tabel memakai .tabel gaya.css (di HP jadi kartu). */
(function () {
  var PESAN_TERKIRIM = 'Permintaan aktivasi sudah terkirim. Hubungi pengelola PILUN, lalu muat ulang halaman ini.';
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
  function galat(wadah, r, apa) {
    if (r.kode === 'perlu_login') wadah.appendChild(el('p', 'kosong', 'Sesi habis. Silakan login ulang.'));
    else wadah.appendChild(el('p', 'pita galat', 'Gagal memuat ' + apa + ': ' + (r.pesan || r.kode)));
  }
  function tabelAntrean(baris) {
    var bungkus = el('div', 'bungkus-tabel');
    var t = el('table', 'tabel');
    var kepala = ['Nama', 'Email', 'Diminta', 'Status'];
    var thead = document.createElement('thead');
    var tr = document.createElement('tr');
    kepala.forEach(function (h) { tr.appendChild(el('th', '', h)); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tbody = document.createElement('tbody');
    baris.forEach(function (b) {
      var r = document.createElement('tr');
      var td1 = el('td', 'pokok', b.nama || b.id || '(tanpa nama)');
      td1.setAttribute('data-label', 'Nama');
      r.appendChild(td1);
      [['Email', b.email], ['Diminta', b.waktu], ['Status', b.sudah_aktif ? 'sudah aktif' : 'menunggu']].forEach(function (pas) {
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

  async function langgananPasang(wadah, opsi) {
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
    var saya = (opsi && opsi.saya) || null;
    if (!saya) {
      var s;
      if (window.pilun && typeof window.pilun.saya === 'function') {
        try { s = await Promise.resolve(window.pilun.saya()); }
        catch (e) { s = { ok: false, kode: 'jaringan', pesan: String(e && e.message || e) }; }
      } else {
        s = await api('saya', {});
      }
      if (!s.ok || !s.data) { galat(wadah, s, 'langganan'); return; }
      saya = s.data;
    }
    wadah.appendChild(el('p', 'kosong', 'Memuat langganan…'));
    var r = await api('langganan_status', {});
    wadah.textContent = '';
    if (!r.ok) { galat(wadah, r, 'langganan'); return; }
    var st = r.data || {};
    var pStatus = el('p', '');
    pStatus.appendChild(document.createTextNode('Status: '));
    pStatus.appendChild(el('b', '', st.aktif ? 'AKTIF' : 'BELUM AKTIF'));
    if (st.aktif) {
      pStatus.appendChild(document.createTextNode(st.sampai ? ' sampai ' + st.sampai : (st.keterangan ? ' (' + st.keterangan + ')' : '')));
    } else {
      pStatus.appendChild(document.createTextNode(st.keterangan ? ' — ' + st.keterangan : ''));
    }
    wadah.appendChild(pStatus);
    if (!st.aktif) {
      var areaMinta = el('div', '');
      wadah.appendChild(areaMinta);
      if (st.sudah_minta) {
        areaMinta.appendChild(el('p', '', PESAN_TERKIRIM));
      } else {
        var tombol = el('button', 'tbl utama', 'Minta aktivasi');
        tombol.type = 'button';
        tombol.onclick = async function () {
          tombol.disabled = true;
          var m = await api('langganan_minta', {});
          if (!m.ok) {
            tombol.disabled = false;
            areaMinta.appendChild(el('p', 'pita galat', 'Permintaan gagal disimpan: ' + (m.pesan || m.kode)));
            return;
          }
          areaMinta.textContent = '';
          areaMinta.appendChild(el('p', '', PESAN_TERKIRIM));
        };
        areaMinta.appendChild(tombol);
      }
    }
    var peran = (saya && saya.peran) || [];
    if (peran.indexOf('pengelola') !== -1) {
      wadah.appendChild(el('h2', '', 'Permintaan aktivasi'));
      wadah.appendChild(el('p', '', 'Persetujuan dilakukan di luar aplikasi (offline) — halaman ini hanya menampilkan antrean.'));
      var a = await api('langganan_antrean', {});
      if (!a.ok) { galat(wadah, a, 'antrean'); return; }
      var baris = (a.data && a.data.baris) || [];
      if (!baris.length) {
        wadah.appendChild(el('p', 'kosong', 'Tidak ada permintaan.'));
        return;
      }
      wadah.appendChild(tabelAntrean(baris));
    }
  }

  window.langgananPasang = langgananPasang;
})();
