// Pengaturan halaman hotspot.
// Edit nilai di bawah, simpan, lalu upload ulang file ini ke router (folder assets/).
window.HS_PENGATURAN = {
  // Nama hotspot: tampil di header, judul tab, dan {brand} di teks theme.
  // Kosongkan ('') untuk memakai hostname router (DNS Name di Hotspot Server Profile;
  // jika DNS Name kosong, yang tampil adalah IP hotspot). Isi untuk nama manual.
  brandName: '',

  // Alamat folder tema/ di GitHub Pages: https://<username>.github.io/<nama-repo>/tema/  (akhiri dengan "/")
  themeBaseUrl: 'https://isnandar1471.github.io/mikrotik-hotspot-login/tema/',

  // Password untuk login voucher:
  //   'same'  = password sama dengan kode voucher (umum di Mikhmon)
  //   'empty' = voucher tanpa password
  voucherPassword: 'same',

  // Batas tunggu theme dari GitHub (milidetik). Lewat dari ini, halaman memakai theme cadangan.
  themeTimeoutMs: 2000,

  // Halaman status dimuat ulang setiap ... detik.
  statusRefresh: 60
};
