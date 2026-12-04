# Isi sebuah theme

Satu theme = satu folder di `tema/`:

```
tema/<id>/
├── theme.json   warna, font, bentuk, gambar, hiasan
├── copy.json    kata-kata
├── images/      hero-mobile.svg, hero-desktop.svg, banner.svg
├── fonts/       file .woff2 (dari Google Fonts, subset Latin)
└── extra.css    opsional, aktif kalau decor.extraCss = true
```

**Theme hanya perlu menulis bagian yang berbeda dari `tema/default/`.** Selebihnya otomatis ikut default. Nilai `null` berarti bagian itu tidak ditampilkan.

## Jadwal: `tema/config.json`

```json
{ "id": "merdeka", "name": "17 Agustus", "priority": 10, "schedule": [{ "from": "08-01", "to": "08-31" }] }
```

- `MM-DD` berulang setiap tahun dan boleh melewati tahun baru (`"12-28"` s/d `"01-03"`). `YYYY-MM-DD` hanya berlaku sekali.
- Kalau dua jadwal bertumpuk, `priority` terbesar yang menang.
- Tanggal dihitung dalam WIB.

## `theme.json`

| Bagian | Isi |
|---|---|
| `meta` | `id` (= nama folder), `name`, `scheme` (`light`/`dark`) |
| `colors` | `bg`, `surface`, `surfaceAlt`, `stroke`, `text`, `muted`, `primary`, `primaryText`, `soft`, `accent`, `success`, `danger`, `header`, `announceBg`, `announceText`, `heroFrom`, `heroTo` |
| `fonts` | `heading` dan `body`: `{ "family", "weight", "url" }`; `fallback` |
| `shape` | `radius`, `buttonRadius` (angka atau `"pill"`), `inputRadius`, `borderWidth`, `shadow` (`none`/`soft`/`strong`) |
| `images` | `logo`, `favicon`, `hero` (login), `banner` (status desktop), `success` (alogin), `goodbye` (logout), `error`, `background`. Nilainya path, atau `{ "mobile": …, "desktop": … }` |
| `decor` | lihat di bawah |

### `decor`

| Isian | Pilihan |
|---|---|
| `cardAccent` | CSS background untuk garis di atas kartu, misalnya `linear-gradient(90deg, #DC2626 50%, #FFF 50%)` |
| `headerAccent` | `bunting`, `lanterns`, `garland`, `wave` |
| `badge` | `{ "text": "HUT RI ke-81" }`: stiker di pojok kartu login |
| `icons` | `{ "voucher": "🎟", "member": "👤", "online": "🇮🇩" }` |
| `countdown` | `{ "to": "08-17T10:00" }`: hitung mundur, teksnya dari `countdown.text` |
| `cardFrame` | `ornament-corners` |
| `extraCss` | `true` untuk memuat `extra.css` |
| `animation.particles` | `{ "type": "confetti", "count": 30, "colors": [...] }`. Tipe: `stars`, `confetti`, `snow`, `petals`, `bubbles`, `lanterns`, `fireworks` (maksimal 40) |
| `animation.heroMotion` | `float`, `sway`, `wave`, `twinkle` |
| `animation.buttonEffect` | `shine`, `pulse` |
| `animation.loader` | `spinner`, `dots`, `moon`, `flag` |
| `animation.successEffect` | efek setelah login: `confetti-burst`, `fireworks`, `stars-rain`, `snow`, `lanterns` |
| `animation.easterEgg` | `{ "effect": "fireworks" }`: muncul saat logo diketuk 5× |

Semua animasi otomatis mati kalau HP pengunjung memakai setelan "kurangi gerakan".

## `copy.json`

Nilai teks bisa berupa:
- **string:** `"Selamat datang!"`
- **array**, dipilih acak: `["Halo!", "Hai!"]`
- **objek per jam:** `{ "default", "pagi", "siang", "sore", "malam", "sahur", "berbuka" }`

Placeholder (pakai `{…}`, **bukan** `$(…)`): `{username}`, `{ip}`, `{mac}`, `{uptime}`, `{timeLeft}`, `{download}`, `{upload}`, `{brand}`, `{seconds}`, `{days}`.

`{brand}` berisi `brandName` di `router/assets/pengaturan.js`, atau hostname router (DNS Name di Hotspot Server Profile) jika `brandName` dikosongkan.

Daftar kunci lengkap ada di `tema/default/copy.json`. Yang paling sering diubah:

| Kunci | Muncul di |
|---|---|
| `announce` | bar pengumuman di login & logout |
| `login.heroTitle`, `login.heroSubtitle` | teks besar di gambar (desktop) |
| `login.title`, `login.subtitle`, `login.button` | kartu login |
| `alogin.title`, `alogin.subtitle` | setelah berhasil login |
| `status.greeting` | sapaan di halaman status |
| `logout.title`, `logout.subtitle` | halaman logout |
| `error.title`, `errors.*` | pesan error |
| `footer` | bawah halaman |

## Catatan

- **User tanpa batas waktu** terdeteksi otomatis (MikroTik mengosongkan `session-time-left`). Halaman status lalu menghitung naik dan menampilkan "∞ Tanpa batas waktu".
- **"Berlaku sampai"** dihitung dari jam sekarang + sisa waktu sesi, karena MikroTik tidak punya variabel tanggal kedaluwarsa.
- **Ukuran wajar:** `theme.json` + `copy.json` ≤ 10 KB, gambar SVG ≤ 30 KB, maksimal 2 font.
