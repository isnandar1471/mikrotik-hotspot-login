# Halaman Hotspot MikroTik

Halaman login, status, dan logout hotspot MikroTik dengan theme yang berganti otomatis (Ramadhan, 17 Agustus, Natal, dll.) dari GitHub Pages, tanpa perlu upload ulang ke router.

## Isi repo

```
router/    → disalin ke router (Winbox → Files). Pengaturan: router/assets/pengaturan.js
tema/      → dibaca halaman dari GitHub Pages. Theme aktif & jadwal: tema/config.json, iklan: tema/iklan.json
panduan/   → TEMA.md: isi file theme · IKLAN.md: memasang banner iklan
```

## Pemasangan

**1. GitHub Pages.** Upload seluruh repo ini ke GitHub (repository **Public**), lalu buka **Settings → Pages → Branch: main, folder / (root) → Save**. Setelah sekitar 1 menit, `https://<username>.github.io/<nama-repo>/tema/config.json` harus bisa dibuka di browser.

**2. Pengaturan.** Edit `router/assets/pengaturan.js`:

| Isian | Isi |
|---|---|
| `brandName` | nama hotspot; kosongkan (`''`) untuk memakai hostname router (DNS Name di Hotspot Server Profile) |
| `themeBaseUrl` | `https://<username>.github.io/<nama-repo>/tema/` |
| `voucherPassword` | `'same'` = password sama dengan kode voucher, `'empty'` = tanpa password |

Ganti logo di `router/assets/img/logo.svg` dan `tema/default/images/logo.svg`.

**3. Router.** Buat folder `hotspot-custom` di **Files**, salin **isi** folder `router/` ke sana, lalu jalankan:

```
/ip hotspot profile set [find] html-directory=hotspot-custom login-by=http-chap,http-pap,cookie
/ip hotspot walled-garden ip add action=accept dst-host=<username>.github.io comment="theme hotspot"
```

Simpan dulu cadangan folder hotspot lama sebelum mengganti `html-directory`.

## Ganti theme

Edit `tema/config.json` (bisa langsung di github.com), lalu commit. Perubahan terlihat dalam 1–10 menit.

- `"themeMode": "auto"`: theme berganti sesuai jadwal di daftar `themes`.
- `"themeMode": "manual"` + `"activeTheme": "<id>"`: selalu memakai satu theme.
- Coba theme di HP sendiri tanpa mengaktifkannya: buka halaman login dengan tambahan `?theme=<id>`. `?theme=off` untuk berhenti.

Router hanya perlu disalin ulang kalau ada file di `router/` yang berubah.

## Iklan

Taruh gambar di `tema/iklan/`, daftarkan di `ads` pada `tema/iklan.json`, lalu commit. Selama `ads` kosong, bagian iklan tidak tampil sama sekali. Detail di [panduan/IKLAN.md](panduan/IKLAN.md).

## Yang perlu dijaga

- **JSON harus valid.** Satu koma salah membuat theme gagal dimuat, dan halaman memakai theme cadangan. Cek di jsonlint.com kalau ragu.
- **Nama folder theme = `meta.id` di `theme.json` = `id` di `tema/config.json`.**
- **Semua file yang disebut `theme.json` harus ada**: gambar, font, dan `extra.css` (kalau `decor.extraCss: true`).
- **`router/errors.txt` harus sama teksnya dengan `errors.*` di `tema/default/copy.json`.**
- **Tanggal hari raya bergeser tiap tahun.** Perbarui `tema/config.json` dan angka tahun di `copy.json` dari SKB 3 Menteri (terbit sekitar September).
- **Jangan upload `.mcp.json`.** File ini berisi token dan sudah dikecualikan oleh `.gitignore`.
