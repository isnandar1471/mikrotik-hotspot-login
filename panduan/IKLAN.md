# Iklan

Banner gambar bergilir di semua halaman (login, alogin, status, logout, error). Datanya di `tema/iklan.json`, gambarnya di `tema/iklan/`. Seperti theme, cukup commit ke GitHub, tidak perlu upload ulang ke router.

**Tidak ada iklan = tidak ada ruang kosong.** Bagian iklan otomatis tersembunyi kalau `ads` kosong, `"enabled": false`, `iklan.json` dihapus, semua iklan di luar jadwal, atau gambarnya gagal dimuat.

## Format `tema/iklan.json`

```json
{
  "enabled": true,
  "interval": 6,
  "ratio": "4/1",
  "ads": [
    {
      "id": "kopi-senja",
      "image": "iklan/kopi-senja.jpg",
      "imageDesktop": "iklan/kopi-senja-desktop.jpg",
      "alt": "Kopi Senja: diskon 20% untuk pengguna WiFi",
      "link": "https://wa.me/6281234567890",
      "pages": ["login", "status"],
      "schedule": [{ "from": "12-01", "to": "12-31" }],
      "weight": 2
    }
  ]
}
```

| Isian | Wajib | Isi |
|---|---|---|
| `enabled` | | `false` = matikan semua iklan |
| `interval` | | detik per banner (minimal 3, default 6) |
| `ratio` | | perbandingan lebar/tinggi banner, mis. `"4/1"` (default) |
| `image` | ✔ | gambar banner, relatif ke folder `tema/` atau alamat lengkap `https://…` |
| `imageDesktop` | | gambar khusus layar ≥ 960px |
| `alt` | | teks pengganti gambar (untuk pembaca layar) |
| `link` | | alamat yang dibuka saat banner diklik (tab baru) |
| `pages` | | halaman tempat tampil: `login`, `alogin`, `status`, `logout`, `error`. Kosong = semua |
| `schedule` | | jadwal tayang, format sama dengan `tema/config.json` (`MM-DD` tiap tahun atau `YYYY-MM-DD`). Kosong = selalu |
| `weight` | | peluang tampil lebih dulu (default 1) |
| `linkBeforeLogin` | | `true` = link juga aktif di halaman login/logout/error (lihat di bawah) |

## Gambar

- Ukuran (rasio 4:1): **`image` 800×200** (wajib, dipakai di HP/tablet) dan **`imageDesktop` 1480×370** (opsional, layar ≥ 960px). Tanpa `imageDesktop`, gambar 800×200 dipakai juga di desktop dan agak kurang tajam di halaman status.
- Kalau `ratio` diganti, sesuaikan tinggi gambar: tinggi = lebar ÷ rasio. Gambar yang rasionya beda akan terpotong (tengah tetap terlihat).
- Format JPG/WebP, usahakan **≤ 60 KB**. Gambar dimuat sebelum pengguna login, jadi makin kecil makin cepat.
- Tulisan & tombol ajakan ("Lihat promo →") dibuat langsung di gambar. Halaman hanya menambah label "Iklan" di pojok kanan atas dan titik penanda di bawah, jadi biarkan area itu tidak berisi tulisan penting.

## Link & walled garden

Di halaman **status** dan **alogin** pengguna sudah online, jadi link iklan bisa langsung dibuka.

Di **login, logout, error** pengguna belum/tidak online: link ke luar akan dibelokkan ke halaman login. Karena itu di halaman tersebut banner tampil **tanpa link**, kecuali `"linkBeforeLogin": true` dan domain pengiklan sudah dibuka di walled garden:

```
/ip hotspot walled-garden add dst-host=*.contohtoko.com action=allow comment="iklan contohtoko"
```
