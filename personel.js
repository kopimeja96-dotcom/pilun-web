/* web/personel.js - halaman personel & akun (Fitur 12): daftar lengkap +
   tambah / ubah data / aktif-nonaktifkan, khusus pengelola.
   Butuh window.pilun (api.js). Dipanggil personel.html:
   window.personelPasang(wadah, { saya }). Tabel memakai .tabel gaya.css
   (di HP jadi kartu). */
(function () {
  var PERAN = [['kasat', 'Kasat'], ['kbo', 'KBO'], ['kanit', 'Kanit'],
    ['pembantu', 'Penyidik Pembantu'], ['operator', 'Operator'], ['pengelola', 'Pengelola']];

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
  function toast(pesan, galat) {
    var lama = document.querySelector('.roti');
    if (lama && lama.parentNode) lama.parentNode.removeChild(lama);
    var t = el('div', 'roti' + (galat ? ' galat' : ''), pesan);
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 4000);
  }
  function peranTampil(peran) {
    return (peran || []).map(function (p) {
      var ketemu = null;
      PERAN.forEach(function (pas) { if (pas[0] === p) ketemu = pas[1]; });
      return ketemu || p;
    }).join(', ') || '-';
  }

  function barisTabel(b, saya, onUbah, onStatus) {
    var tr = document.createElement('tr');
    tr.setAttribute('data-id', b.id);
    var td1 = el('td', 'pokok', (b.nama || '') + (b.id ? ' (' + b.id + ')' : ''));
    td1.setAttribute('data-label', 'Nama');
    tr.appendChild(td1);
    [['Pangkat', b.pangkat], ['Jabatan', b.jabatan], ['Unit', b.unit],
      ['Peran', peranTampil(b.peran)], ['HP', b.hp], ['Email', b.email]].forEach(function (pas) {
      var td = el('td', '', pas[1] || '-');
      td.setAttribute('data-label', pas[0]);
      tr.appendChild(td);
    });
    var tdStatus = document.createElement('td');
    tdStatus.setAttribute('data-label', 'Status');
    tdStatus.appendChild(el('span', 'lencana ' + (b.aktif ? 'aman' : 'bahaya'), b.aktif ? 'aktif' : 'nonaktif'));
    tr.appendChild(tdStatus);
    var tdAksi = document.createElement('td');
    tdAksi.setAttribute('data-label', 'Aksi');
    var bUbah = el('button', 'tbl', 'Ubah');
    bUbah.setAttribute('data-aksi', 'ubah'); bUbah.setAttribute('data-id', b.id);
    bUbah.onclick = function () { onUbah(b); };
    tdAksi.appendChild(bUbah);
    var bStatus = el('button', 'tbl' + (b.aktif ? ' bahaya' : ''), b.aktif ? 'Nonaktifkan' : 'Aktifkan');
    bStatus.setAttribute('data-aksi', 'status'); bStatus.setAttribute('data-id', b.id);
    bStatus.disabled = !!(saya && saya.id === b.id);
    bStatus.onclick = function () { onStatus(b); };
    tdAksi.appendChild(bStatus);
    tr.appendChild(tdAksi);
    return tr;
  }

  function medan(label, nama, nilai, tipe, nonaktif) {
    var bungkus = el('div', 'isian');
    bungkus.appendChild(el('span', '', label));
    var inp = document.createElement('input');
    inp.type = tipe || 'text'; inp.name = nama; inp.value = nilai || '';
    if (nonaktif) inp.disabled = true;
    bungkus.appendChild(inp);
    return bungkus;
  }

  function bukaForm(baris, onSimpan) {
    var lama = document.querySelector('.tirai');
    if (lama && lama.parentNode) lama.parentNode.removeChild(lama);
    var tirai = el('div', 'tirai');
    var panel = el('div', 'panel');
    var kepala = el('div', 'panel-kepala');
    kepala.appendChild(el('h2', '', baris ? 'Ubah data personel' : 'Tambah personel'));
    var tutup = el('button', 'tutup', '×');
    tutup.setAttribute('aria-label', 'Tutup');
    tutup.onclick = function () { if (tirai.parentNode) tirai.parentNode.removeChild(tirai); };
    kepala.appendChild(tutup);
    panel.appendChild(kepala);
    var isi = el('div', 'panel-isi');
    var form = document.createElement('form');
    form.setAttribute('data-form', 'personel');
    form.appendChild(medan('NRP (id)', 'id', baris ? baris.id : '', 'text', !!baris));
    form.appendChild(medan('Nama', 'nama', baris ? baris.nama : ''));
    form.appendChild(medan('Pangkat', 'pangkat', baris ? baris.pangkat : ''));
    form.appendChild(medan('Jabatan', 'jabatan', baris ? baris.jabatan : ''));
    form.appendChild(medan('Unit', 'unit', baris ? baris.unit : ''));
    form.appendChild(medan('No. HP', 'hp', baris ? baris.hp : '', 'tel'));
    form.appendChild(medan('Email', 'email', baris ? baris.email : '', 'email'));
    var bPeran = el('div', 'isian');
    bPeran.appendChild(el('span', '', 'Peran'));
    PERAN.forEach(function (pas) {
      var lab = document.createElement('label');
      lab.style.cssText = 'display:block;font-size:14px;padding:2px 0';
      var cb = document.createElement('input');
      cb.type = 'checkbox'; cb.name = 'peran'; cb.value = pas[0];
      cb.checked = !!(baris && (baris.peran || []).indexOf(pas[0]) !== -1);
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(' ' + pas[1]));
      bPeran.appendChild(lab);
    });
    form.appendChild(bPeran);
    var statusEl = el('p', 'panel-status', '');
    form.appendChild(statusEl);
    var barisTbl = el('div', 'baris-tbl');
    var kirim = el('button', 'tbl utama', 'Simpan');
    kirim.type = 'submit';
    barisTbl.appendChild(kirim);
    var batal = el('button', 'tbl', 'Batal');
    batal.type = 'button';
    batal.onclick = function () { if (tirai.parentNode) tirai.parentNode.removeChild(tirai); };
    barisTbl.appendChild(batal);
    form.appendChild(barisTbl);
    form.onsubmit = async function (ev) {
      ev.preventDefault();
      var nilai = {};
      ['id', 'nama', 'pangkat', 'jabatan', 'unit', 'hp', 'email'].forEach(function (k) {
        var inp = form.querySelector('[name="' + k + '"]');
        nilai[k] = inp ? inp.value : '';
      });
      nilai.peran = [];
      form.querySelectorAll('input[name="peran"]:checked').forEach(function (c) { nilai.peran.push(c.value); });
      var aksi = baris ? 'personel_data' : 'personel_tambah';
      var r = await api(aksi, nilai);
      if (!r.ok) {
        statusEl.textContent = r.pesan || r.kode;
        statusEl.classList.add('bahaya');
        return;
      }
      if (tirai.parentNode) tirai.parentNode.removeChild(tirai);
      toast(baris ? 'Data ' + (nilai.nama || nilai.id) + ' diperbarui.' : 'Personel ' + (nilai.nama || nilai.id) + ' ditambahkan.');
      onSimpan();
    };
    isi.appendChild(form);
    panel.appendChild(isi);
    tirai.appendChild(panel);
    document.body.appendChild(tirai);
  }

  async function gantiStatus(b, muat) {
    var mauAktif = !b.aktif;
    var nama = b.nama || b.id;
    if (!mauAktif && !window.confirm('Nonaktifkan akun ' + nama + '? Ia tidak bisa login dan tidak muncul di pilihan baru; dokumen lama tetap aman.')) return;
    if (mauAktif && !window.confirm('Aktifkan kembali akun ' + nama + '?')) return;
    var r = await api('personel_status', { id: b.id, aktif: mauAktif ? '1' : '0' });
    if (!r.ok) { toast(r.pesan || r.kode, true); return; }
    toast(mauAktif ? 'Akun ' + nama + ' diaktifkan kembali.' : 'Akun ' + nama + ' dinonaktifkan.');
    muat();
  }

  async function personelPasang(wadah, opsi) {
    if (!wadah) return;
    wadah.textContent = '';
    var saya = (opsi && opsi.saya) || {};
    if ((saya.peran || []).indexOf('pengelola') === -1) {
      wadah.appendChild(el('p', 'pita galat', 'Halaman ini hanya untuk pengelola.'));
      return;
    }
    if (!window.pilun || typeof window.pilun.panggil !== 'function') {
      wadah.appendChild(el('p', 'kosong', 'api.js belum termuat.'));
      return;
    }
    async function muat() {
      wadah.textContent = '';
      wadah.appendChild(el('p', 'kosong', 'Memuat daftar personel…'));
      var r = await api('personel_daftar', {});
      wadah.textContent = '';
      if (!r.ok) {
        wadah.appendChild(el('p', 'pita galat', 'Gagal memuat daftar personel: ' + (r.pesan || r.kode)));
        return;
      }
      var d = r.data || {};
      var baris = d.daftar || [];
      wadah.appendChild(el('p', 'redup', (d.jumlah !== undefined ? d.jumlah : baris.length) + ' orang · ' + (d.n_aktif || 0) + ' aktif · ' + (d.n_email || 0) + ' punya email'));
      var barisTbl = el('div', 'baris-tbl');
      var tblTambah = el('button', 'tbl utama', '+ Tambah personel');
      tblTambah.setAttribute('data-aksi', 'tambah');
      tblTambah.onclick = function () { bukaForm(null, muat); };
      barisTbl.appendChild(tblTambah);
      wadah.appendChild(barisTbl);
      if (!baris.length) {
        wadah.appendChild(el('p', 'kosong', 'Daftar personel kosong.'));
        return;
      }
      var bungkus = el('div', 'bungkus-tabel');
      var t = el('table', 'tabel');
      var thead = document.createElement('thead');
      var tr = document.createElement('tr');
      ['Nama', 'Pangkat', 'Jabatan', 'Unit', 'Peran', 'HP', 'Email', 'Status', 'Aksi'].forEach(function (h) { tr.appendChild(el('th', '', h)); });
      thead.appendChild(tr);
      t.appendChild(thead);
      var tbody = document.createElement('tbody');
      baris.forEach(function (b) {
        tbody.appendChild(barisTabel(b, saya,
          function (x) { bukaForm(x, muat); },
          function (x) { gantiStatus(x, muat); }));
      });
      t.appendChild(tbody);
      bungkus.appendChild(t);
      wadah.appendChild(bungkus);
      wadah.appendChild(el('p', 'redup kecil', 'Nama atau pangkat baru dipakai pada dokumen yang dibuat berikutnya; dokumen lama yang sudah ada tidak berubah. Menonaktifkan tidak menghapus apa pun.'));
    }
    await muat();
  }

  window.personelPasang = personelPasang;
})();
