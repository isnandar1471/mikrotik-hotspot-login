// Logika semua halaman hotspot: memuat theme dari GitHub, mengisi teks, dan perilaku tiap halaman.
// Pengaturan ada di assets/pengaturan.js (dimuat sebelum file ini).
(function () {
  'use strict';

  var C = window.HS_PENGATURAN || {};

  // Teks cadangan untuk bagian yang diisi JS, dipakai sebelum/tanpa theme dari GitHub.
  // Teks lain sudah tertulis langsung di file HTML.
  var FALLBACK_COPY = {
    'login.title': { default: 'Selamat datang! 👋', pagi: 'Selamat pagi! ☀️', siang: 'Selamat siang! 👋', sore: 'Selamat sore! 🌤️', malam: 'Selamat malam! 🌙' },
    'login.subtitle': 'Masukkan kode voucher untuk mulai internetan.',
    'login.subtitleMember': 'Masuk dengan username & password member.',
    'login.voucherLabel': 'Kode Voucher',
    'login.voucherPlaceholder': 'Contoh: AB12CD',
    'login.usernameLabel': 'Username',
    'login.usernamePlaceholder': 'username',
    'login.loading': 'Sedang masuk…',
    'alogin.redirecting': 'Mengalihkan dalam {seconds} detik…',
    'status.timeLeft': 'sisa waktu',
    'status.elapsed': 'lama online',
    'status.unlimited': 'Tanpa batas waktu',
    'status.device': 'Perangkat',
    'status.limitLabel': 'Batas waktu',
    'status.validUntil': 'Berlaku sampai',
    'status.lowTime': '⏰ Waktumu tinggal sedikit, siapkan voucher baru ya.',
    'ads.label': 'Iklan',
    'footer': '© 2026 {brand} · Internet untuk semua'
  };

  // ======================================================================
  // Fungsi bantu (tanpa akses halaman)
  // ======================================================================

  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

  /** Gabungkan theme: objek digabung, selain itu (termasuk null) menimpa. */
  function merge(base, over) {
    if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
    var out = Object.assign({}, base);
    Object.keys(over).forEach(function (k) { out[k] = merge(base[k], over[k]); });
    return out;
  }

  /** Ubah path gambar/font/extra.css di sebuah theme menjadi alamat lengkap. */
  function resolveAssets(theme, folderUrl) {
    var abs = function (p) { return typeof p === 'string' && !/^(https?:|data:|\/)/.test(p) ? folderUrl + p : p; };
    var t = JSON.parse(JSON.stringify(theme || {}));
    if (isObj(t.images)) {
      Object.keys(t.images).forEach(function (k) {
        var v = t.images[k];
        if (isObj(v)) Object.keys(v).forEach(function (d) { v[d] = abs(v[d]); });
        else t.images[k] = abs(v);
      });
    }
    if (isObj(t.fonts)) ['heading', 'body'].forEach(function (f) { if (isObj(t.fonts[f])) t.fonts[f].url = abs(t.fonts[f].url); });
    if (t.decor && t.decor.extraCss) t.decor.extraCssUrl = folderUrl + 'extra.css';
    return t;
  }

  /** Tanggal dalam WIB (UTC+7), apa pun zona waktu HP pengunjung. */
  function wib(date) {
    var s = new Date((date || new Date()).getTime() + 7 * 3600e3).toISOString();
    return { ymd: s.slice(0, 10), md: s.slice(5, 10), year: +s.slice(0, 4) };
  }

  /** Apakah satu jadwal mencakup tanggal ini? MM-DD = tiap tahun (boleh lewat tahun baru), YYYY-MM-DD = tanggal pasti. */
  function inSchedule(s, d) {
    if (!s || !s.from || !s.to) return false;
    if (s.from.length === 10) return d.ymd >= s.from && d.ymd <= s.to;
    return s.from <= s.to ? d.md >= s.from && d.md <= s.to : d.md >= s.from || d.md <= s.to;
  }

  /** Theme yang jadwalnya cocok hari ini (priority terbesar menang), atau null. */
  function scheduledTheme(list, date) {
    var d = wib(date), best = null;
    (list || []).forEach(function (t) {
      var hit = (t.schedule || []).some(function (s) { return inSchedule(s, d); });
      if (hit && (!best || (t.priority || 0) > (best.priority || 0))) best = t;
    });
    return best ? best.id : null;
  }

  /** Bagian hari menurut jam HP pengunjung. */
  function dayPart(date) {
    var h = date.getHours() + date.getMinutes() / 60;
    return {
      special: h >= 2 && h < 4 ? 'sahur' : h >= 17.5 && h < 19 ? 'berbuka' : null,
      part: h >= 4 && h < 11 ? 'pagi' : h >= 11 && h < 15 ? 'siang' : h >= 15 && h < 18 ? 'sore' : 'malam'
    };
  }

  /** Nilai teks: string, array (acak), atau objek per waktu. */
  function pickCopy(v) {
    if (Array.isArray(v)) return v.length ? v[Math.floor(Math.random() * v.length)] : null;
    if (isObj(v)) {
      var p = dayPart(new Date());
      return (p.special && v[p.special]) || v[p.part] || v.default || Object.values(v)[0] || null;
    }
    return v;
  }

  function fillCopy(s, vars) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null && vars[k] !== '' ? vars[k] : m; });
  }

  /** Durasi MikroTik → detik: "1w2d3h4m5s", "5m57s", "01:02:03", "2d01:02:03". Kosong → null. */
  function parseDuration(s) {
    s = String(s || '').trim();
    if (!s) return null;
    var total = 0, found = false;
    var clock = s.match(/(\d+):(\d{2}):(\d{2})$/);
    if (clock) { total += +clock[1] * 3600 + +clock[2] * 60 + +clock[3]; s = s.slice(0, clock.index); found = true; }
    var unit = { w: 604800, d: 86400, h: 3600, m: 60, s: 1 };
    s.replace(/(\d+)\s*([wdhms])/g, function (_, n, u) { total += +n * unit[u]; found = true; return ''; });
    return found ? total : null;
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  /** "02:14:37", atau "2 hari 03:04:05" kalau lebih dari 24 jam. */
  function formatClock(sec) {
    sec = Math.max(0, Math.floor(sec));
    var d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
    return (d ? d + ' hari ' : '') + pad(h) + ':' + pad(m) + ':' + pad(sec % 60);
  }

  var SHADOW = { none: 'none', soft: '0 12px 32px -8px rgba(0,0,0,.10)', strong: '0 16px 40px -8px rgba(0,0,0,.40)' };
  function kebab(s) { return s.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }); }
  function px(v, d) { return v == null ? d : typeof v === 'number' ? v + 'px' : v === 'pill' ? '999px' : v; }

  /** Variabel CSS dari sebuah theme. img(slot, device) → nilai url(). */
  function themeVars(t, img) {
    var v = {};
    Object.keys(t.colors || {}).forEach(function (k) { if (t.colors[k]) v['--c-' + kebab(k)] = t.colors[k]; });
    var s = t.shape || {}, f = t.fonts || {}, dc = t.decor || {};
    v['--r'] = px(s.radius, '16px');
    v['--r-btn'] = px(s.buttonRadius, '12px');
    v['--r-in'] = px(s.inputRadius, '12px');
    v['--bw'] = px(s.borderWidth, '1px');
    v['--shadow'] = SHADOW[s.shadow] || SHADOW.soft;
    var fb = f.fallback || "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    v['--f-head'] = f.heading && f.heading.family ? '"' + f.heading.family + '", ' + fb : fb;
    v['--f-body'] = f.body && f.body.family ? '"' + f.body.family + '", ' + fb : fb;
    v['--fw-head'] = String((f.heading && f.heading.weight) || 800);
    v['--card-accent'] = dc.cardAccent || 'none';
    v['--bg-op'] = String(dc.backgroundOpacity || 0);
    v['--img-logo'] = img('logo');
    v['--img-banner'] = img('banner', 'desktop');
    v['--img-bg'] = img('background');
    return v;
  }

  /** Alamat gambar sebuah slot; slot boleh string atau { mobile, desktop }. */
  function slotUrl(images, slot, device) {
    var v = (images || {})[slot];
    if (!v) return null;
    if (typeof v === 'string') return v;
    return v[device] || v.mobile || v.desktop || null;
  }

  var PAGE_SLOT = { login: 'hero', alogin: 'success', status: 'hero', logout: 'goodbye', error: 'error' };

  // ======================================================================
  // Halaman
  // ======================================================================

  var d = document, root = d.documentElement, body = d.body;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // localStorage bisa diblokir di browser captive portal: semua akses dijaga.
  var store = (function () { try { localStorage.setItem('_hs', '1'); localStorage.removeItem('_hs'); return localStorage; } catch (e) { return null; } })();
  function load(k) { try { return store ? JSON.parse(store.getItem(k)) : null; } catch (e) { return null; } }
  function save(k, v) { try { if (store) { if (v == null) store.removeItem(k); else store.setItem(k, JSON.stringify(v)); } } catch (e) { /* penuh/diblokir */ } }

  var page = body.getAttribute('data-page') || 'login';

  // Nilai dari router di blok tersembunyi #hs (aman walau username mengandung tanda kutip).
  var hs = {};
  $$('#hs [data-k]').forEach(function (e) { hs[e.getAttribute('data-k')] = e.textContent.trim(); });

  // brandName manual menang; kosong = pakai $(hostname) router.
  var brand = C.brandName || hs.hostname || 'Hotspot';

  var vars = {
    username: hs.username, ip: hs.ip, mac: hs.mac, uptime: hs.uptime, timeLeft: hs['session-time-left'],
    download: hs['bytes-out-nice'], upload: hs['bytes-in-nice'], brand: brand, seconds: '3', days: ''
  };

  var copy = FALLBACK_COPY;
  var theme = null;
  var hooks = []; // dijalankan ulang setiap teks diperbarui

  function text(key) {
    var v = pickCopy(copy[key]);
    return v == null || v === '' ? null : fillCopy(v, vars);
  }

  function applyCopy() {
    $$('[data-c]').forEach(function (el) {
      var key = el.getAttribute('data-c');
      if (!(key in copy)) return;
      var v = text(key);
      // Sembunyikan kalau kosong atau placeholder tidak bisa diisi (mis. {days} tanpa hitung mundur).
      if (v == null || /\{\w+\}/.test(v)) { el.hidden = true; return; }
      el.hidden = false;
      el.textContent = v;
    });
    hooks.forEach(function (f) { f(); });
  }

  function applyBrand() {
    $$('[data-brand]').forEach(function (e) { e.textContent = brand; });
    var logo = $('.logo');
    if (logo) logo.setAttribute('aria-label', brand);
    // Pertahankan label halaman dari <title> ("Login | ..."), ganti bagian brand saja.
    var sep = d.title.indexOf(' | ');
    d.title = (sep >= 0 ? d.title.slice(0, sep + 3) : '') + brand;
  }

  // ---------- pesan error MikroTik ----------
  // errors.txt di router berisi teks yang sama dengan errors.* di theme default.
  // Setelah theme termuat, teks itu dikenali dan diganti versi theme aktif.
  var errorEls = $$('[data-error]').map(function (el) {
    var raw = el.textContent.trim();
    if (!raw) el.hidden = true;
    return { el: el, raw: raw };
  });
  function mapErrors(errMap) {
    errorEls.forEach(function (x) { var key = (errMap || {})[x.raw]; if (key) x.el.setAttribute('data-c', 'errors.' + key); });
  }

  // ---------- theme ----------

  var base = String(C.themeBaseUrl || '').replace(/\/?$/, '/');
  function getJson(u) {
    return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
  }
  function cssUrl(u) { return u ? 'url("' + String(u).replace(/"/g, '%22') + '")' : 'none'; }

  async function chooseTheme() {
    var cfg = await getJson(base + 'config.json');
    var allow = cfg.allowPreview !== false;
    var q = new URLSearchParams(location.search).get('theme');
    if (q === 'off') save('hs.preview', null);
    else if (q && allow && /^[a-z0-9-]+$/.test(q)) save('hs.preview', { id: q, until: Date.now() + 3600e3 });
    var pv = load('hs.preview');
    if (allow && pv && pv.until > Date.now()) return pv.id;
    if (cfg.themeMode === 'manual') return cfg.activeTheme || 'default';
    return scheduledTheme(cfg.themes) || cfg.activeTheme || 'default';
  }

  async function fetchTheme(id) {
    var dir = function (x) { return base + x + '/'; };
    var own = id !== 'default';
    var r = await Promise.all([
      getJson(dir('default') + 'theme.json'), getJson(dir('default') + 'copy.json'),
      own ? getJson(dir(id) + 'theme.json') : null, own ? getJson(dir(id) + 'copy.json') : null
    ]);
    var dt = r[0], dc = r[1], tt = r[2], tc = r[3];
    var t = merge(resolveAssets(dt, dir('default')), own ? resolveAssets(tt, dir(id)) : {});
    // extra.css hanya milik theme yang menyediakannya, tidak diwariskan.
    var ownExtra = own ? tt.decor && tt.decor.extraCss : dt.decor && dt.decor.extraCss;
    if (!ownExtra && t.decor) delete t.decor.extraCssUrl;
    var errMap = {};
    Object.keys(dc).forEach(function (k) { if (k.indexOf('errors.') === 0 && dc[k]) errMap[dc[k]] = k.slice(7); });
    return { id: id, theme: t, copy: merge(dc, tc || {}), errMap: errMap };
  }

  function applyTheme(data) {
    theme = data.theme;
    copy = merge(FALLBACK_COPY, data.copy || {});
    mapErrors(data.errMap);
    var t = theme, dc = t.decor || {}, anim = dc.animation || {};
    var slot = PAGE_SLOT[page] || 'hero';

    var v = themeVars(t, function (s, dev) { return cssUrl(slotUrl(t.images, s, dev || 'mobile')); });
    v['--art-m'] = cssUrl(slotUrl(t.images, slot, 'mobile'));
    v['--art-d'] = cssUrl(slotUrl(t.images, slot, 'desktop'));
    Object.keys(v).forEach(function (k) { root.style.setProperty(k, v[k]); });
    save('hs.v', v); // dibaca skrip kecil di <head> pada kunjungan berikutnya

    var scheme = (t.meta && t.meta.scheme) || 'light';
    root.setAttribute('data-scheme', scheme);
    root.style.colorScheme = scheme;
    var setData = function (k, val) { root.setAttribute('data-' + k, val || ''); };
    setData('hacc', dc.headerAccent); setData('frame', dc.cardFrame); setData('motion', anim.heroMotion);
    setData('btnfx', anim.buttonEffect); setData('loader', anim.loader); setData('accent', dc.cardAccent ? '1' : '');

    // Font
    var rules = '';
    ['heading', 'body'].forEach(function (k) {
      var f = (t.fonts || {})[k];
      if (f && f.url && f.family) rules += '@font-face{font-family:"' + f.family + '";src:url("' + f.url + '") format("woff2");font-weight:' + (f.weight || 400) + ';font-display:swap}';
    });
    var st = $('#hs-fonts');
    if (!st) { st = d.createElement('style'); st.id = 'hs-fonts'; d.head.appendChild(st); }
    st.textContent = rules;

    // extra.css milik theme
    var ex = $('#hs-extra');
    if (dc.extraCssUrl) {
      if (!ex) { ex = d.createElement('link'); ex.id = 'hs-extra'; ex.rel = 'stylesheet'; d.head.appendChild(ex); }
      if (ex.getAttribute('href') !== dc.extraCssUrl) ex.href = dc.extraCssUrl;
    } else if (ex) ex.remove();

    var fav = slotUrl(t.images, 'favicon'), icon = $('link[rel=icon]');
    if (fav && icon) icon.href = fav;
    var meta = $('meta[name=theme-color]');
    if (meta && t.colors) meta.content = t.colors.header || t.colors.bg || meta.content;

    $$('[data-badge]').forEach(function (el) { el.textContent = dc.badge ? dc.badge.text : ''; el.hidden = !dc.badge; });
    $$('[data-icon]').forEach(function (el) { var ic = (dc.icons || {})[el.getAttribute('data-icon')]; if (ic) el.textContent = ic; });

    // Hitung mundur hari besar ("MM-DDTHH:mm" berulang tiap tahun; WIB)
    vars.days = '';
    var cd = dc.countdown;
    if (cd && cd.to) {
      var to = cd.to;
      if (/^\d{2}-\d{2}/.test(to)) to = wib().year + '-' + to;
      if (to.length === 10) to += 'T00:00';
      if (to.length === 16) to += ':00+07:00';
      var days = Math.ceil((new Date(to).getTime() - Date.now()) / 864e5);
      if (days > 0) vars.days = String(days);
    }

    startParticles(anim.particles);
    applyCopy();
  }

  // ---------- iklan ----------
  // Data dari tema/iklan.json. Slot [data-ads] tetap hidden selama tidak ada iklan yang bisa tampil.

  var adSlot = $('[data-ads]');
  var adTimer = null;
  var ONLINE_PAGES = { status: 1, alogin: 1 }; // di halaman lain link ke luar diblokir walled garden

  function adUrl(p) { return typeof p === 'string' && !/^(https?:|data:|\/)/.test(p) ? base + p : p; }

  /** Iklan yang aktif, untuk halaman ini, dan sesuai jadwal (WIB). */
  function pickAds(cfg) {
    if (!isObj(cfg) || cfg.enabled === false || !Array.isArray(cfg.ads)) return [];
    var day = wib();
    return cfg.ads.filter(function (a) {
      return isObj(a) && a.image &&
        (!Array.isArray(a.pages) || a.pages.indexOf(page) >= 0) &&
        (!Array.isArray(a.schedule) || !a.schedule.length || a.schedule.some(function (s) { return inSchedule(s, day); }));
    });
  }

  /** Urutan acak berbobot: weight lebih besar cenderung tampil lebih dulu. */
  function weightedShuffle(list) {
    return list
      .map(function (a) { return { a: a, k: Math.pow(Math.random(), 1 / Math.max(+a.weight || 1, 0.01)) }; })
      .sort(function (x, y) { return y.k - x.k; })
      .map(function (x) { return x.a; });
  }

  function renderAds(cfg) {
    if (!adSlot) return;
    clearInterval(adTimer);
    adSlot.hidden = true;
    adSlot.textContent = '';
    var ads = weightedShuffle(pickAds(cfg));
    if (!ads.length) return;

    var ratio = String(cfg.ratio || '');
    adSlot.style.setProperty('--ad-ratio', /^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/.test(ratio) ? ratio : '4 / 1');

    var slides = [], cur = 0;
    var label = d.createElement('span');
    label.className = 'ad-label';
    label.setAttribute('data-c', 'ads.label'); // ikut diperbarui applyCopy() saat theme termuat
    label.textContent = text('ads.label') || 'Iklan';
    var dots = d.createElement('div');
    dots.className = 'ad-dots';
    dots.setAttribute('aria-hidden', 'true');

    function sync() {
      if (!slides.length) { clearInterval(adTimer); adSlot.hidden = true; return; }
      cur %= slides.length;
      dots.textContent = '';
      dots.hidden = slides.length < 2;
      slides.forEach(function (s, i) {
        var on = i === cur;
        s.classList.toggle('on', on);
        s.setAttribute('aria-hidden', String(!on));
        if (s.tagName === 'A') s.tabIndex = on ? 0 : -1;
        var dot = d.createElement('i');
        if (on) dot.className = 'on';
        dots.appendChild(dot);
      });
    }
    function drop(el) {
      var i = slides.indexOf(el);
      if (i < 0) return;
      slides.splice(i, 1);
      el.remove();
      if (cur > i) cur--;
      sync();
    }

    ads.forEach(function (a) {
      var linked = typeof a.link === 'string' && /^https?:\/\//.test(a.link) && (ONLINE_PAGES[page] || a.linkBeforeLogin);
      var el = d.createElement(linked ? 'a' : 'div');
      el.className = 'ad';
      if (linked) { el.href = a.link; el.target = '_blank'; el.rel = 'noopener sponsored'; }
      var pic = d.createElement('picture');
      if (a.imageDesktop) {
        var src = d.createElement('source');
        src.media = '(min-width: 960px)';
        src.srcset = adUrl(a.imageDesktop);
        pic.appendChild(src);
      }
      var img = d.createElement('img');
      img.alt = a.alt || '';
      img.decoding = 'async';
      // Slot baru muncul setelah ada gambar yang berhasil dimuat; gambar gagal dibuang dari giliran.
      img.onload = function () { if (slides.indexOf(el) >= 0) adSlot.hidden = false; };
      img.onerror = function () { drop(el); };
      img.src = adUrl(a.image);
      pic.appendChild(img);
      el.appendChild(pic);
      adSlot.appendChild(el);
      slides.push(el);
    });
    adSlot.appendChild(label);
    adSlot.appendChild(dots);
    sync();

    adTimer = setInterval(function () {
      if (d.hidden || slides.length < 2) return;
      cur++;
      sync();
    }, Math.max(3, +cfg.interval || 6) * 1000);
  }

  function loadAds() {
    if (!adSlot) return;
    var cachedAds = load('hs.ads');
    if (cachedAds) renderAds(cachedAds);
    getJson(base + 'iklan.json').then(function (cfg) {
      save('hs.ads', cfg);
      if (JSON.stringify(cfg) !== JSON.stringify(cachedAds)) renderAds(cfg);
    }).catch(function (e) {
      // TypeError = jaringan gagal: tetap pakai cache. Selain itu (404, JSON rusak): iklan dianggap tidak ada.
      if (e instanceof TypeError) return;
      save('hs.ads', null);
      renderAds(null);
    });
  }

  // ---------- efek ----------

  function fxBox(id, z) {
    var box = d.getElementById(id);
    if (!box) { box = d.createElement('div'); box.id = id; box.setAttribute('aria-hidden', 'true'); box.style.zIndex = z; body.appendChild(box); }
    return box;
  }

  var STATIC_FX = { stars: 1, fireworks: 1 }, RISING_FX = { lanterns: 1, bubbles: 1 };

  function spawn(box, cfg, i, temp) {
    var s = d.createElement('i');
    var cols = cfg.colors && cfg.colors.length ? cfg.colors : ['#fff'];
    var top = STATIC_FX[cfg.type] ? Math.random() * 90 + '%' : RISING_FX[cfg.type] ? '100%' : '-5%';
    s.className = 'p p-' + cfg.type;
    s.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;top:' + top + ';--d:' + (6 + Math.random() * 8).toFixed(1) + 's;' +
      '--dl:' + (temp ? (Math.random() * 1.5).toFixed(1) : -(Math.random() * 12).toFixed(1)) + 's;--s:' + (0.6 + Math.random() * 0.9).toFixed(2) + ';--col:' + cols[i % cols.length];
    box.appendChild(s);
    return s;
  }

  function startParticles(cfg) {
    var box = fxBox('fx', 0);
    box.innerHTML = '';
    if (reduced || !cfg || !cfg.type) return;
    for (var i = 0, n = Math.min(cfg.count || 20, 40); i < n; i++) spawn(box, cfg, i, false);
  }

  function burst(kind) {
    if (reduced || !kind) return;
    var p = theme && theme.decor && theme.decor.animation && theme.decor.animation.particles;
    var cs = getComputedStyle(root);
    var cols = (p && p.colors) || [cs.getPropertyValue('--c-primary').trim() || '#fff', cs.getPropertyValue('--c-accent').trim() || '#fc0'];
    var box = fxBox('fxt', 50);
    if (kind === 'confetti-burst' || kind === 'fireworks') {
      var origins = kind === 'fireworks' ? [[30, 30], [70, 25], [50, 45]] : [[50, 40]];
      origins.forEach(function (o, j) {
        for (var i = 0; i < 28; i++) {
          var a = Math.random() * Math.PI * 2, r = 80 + Math.random() * 160;
          var s = d.createElement('i');
          s.className = 'b ' + (kind === 'fireworks' ? 'b-spark' : 'b-confetti');
          s.style.cssText = 'left:' + o[0] + '%;top:' + o[1] + '%;--dx:' + (Math.cos(a) * r).toFixed(0) + 'px;--dy:' + (Math.sin(a) * r).toFixed(0) + 'px;--col:' + cols[i % cols.length] + ';animation-delay:' + j * 0.35 + 's';
          box.appendChild(s);
          setTimeout(s.remove.bind(s), 2000 + j * 350);
        }
      });
      return;
    }
    var type = { 'stars-rain': 'starfall', snow: 'snow', lanterns: 'lanterns' }[kind] || 'confetti';
    for (var k = 0; k < 24; k++) { var el = spawn(box, { type: type, colors: cols }, k, true); setTimeout(el.remove.bind(el), 9000); }
  }

  function initEasterEgg() {
    var logo = $('.logo');
    if (!logo) return;
    var n = 0, timer = 0;
    logo.addEventListener('click', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { n = 0; }, 2500);
      var egg = theme && theme.decor && theme.decor.animation && theme.decor.animation.easterEgg;
      if (++n >= 5 && egg) { n = 0; burst(egg.effect); }
    });
  }

  // ---------- login ----------

  function initLogin() {
    var f = d.forms.login;
    if (!f) return;
    var u = f.elements.username, p = f.elements.password;
    var tabs = $$('[data-tab]'), pwField = $('[data-field=password]'), label = $('[data-ulabel]');
    var sub = $('[data-sub]'), remember = $('[data-remember]'), submit = $('[data-submit]');
    var mode = load('hs.mode') === 'member' ? 'member' : 'voucher';

    function setMode(m) {
      mode = m;
      var v = m === 'voucher';
      body.setAttribute('data-mode', m);
      tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.getAttribute('data-tab') === m)); });
      pwField.hidden = v;
      label.textContent = text(v ? 'login.voucherLabel' : 'login.usernameLabel') || '';
      u.placeholder = text(v ? 'login.voucherPlaceholder' : 'login.usernamePlaceholder') || '';
      u.autocomplete = v ? 'off' : 'username';
      if (sub) { sub.setAttribute('data-c', v ? 'login.subtitle' : 'login.subtitleMember'); var s = text(sub.getAttribute('data-c')); if (s) sub.textContent = s; }
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { setMode(t.getAttribute('data-tab')); save('hs.mode', mode); u.focus(); }); });
    hooks.push(function () { setMode(mode); });

    var saved = load('hs.user');
    if (saved && !u.value) u.value = saved;
    if (remember) remember.checked = !!saved;

    var eye = $('[data-eye]');
    if (eye) eye.addEventListener('click', function () { p.type = p.type === 'password' ? 'text' : 'password'; });
    var clear = $('[data-clear]');
    if (clear) clear.addEventListener('click', function () { u.value = ''; u.focus(); });

    f.addEventListener('submit', function (e) {
      u.value = u.value.trim();
      if (!u.value) { e.preventDefault(); u.focus(); return; }
      if (mode === 'voucher') p.value = C.voucherPassword === 'empty' ? '' : u.value;
      save('hs.user', remember && remember.checked ? u.value : null);
      submit.classList.add('loading');
      var bl = $('[data-c="login.button"]', submit), lt = text('login.loading');
      if (bl && lt) bl.textContent = lt;
      // Login CHAP: kirim MD5 lewat form tersembunyi "sendin".
      var chap = window.HS_CHAP;
      if (chap && typeof window.hexMD5 === 'function') {
        e.preventDefault();
        var s = d.forms.sendin;
        s.elements.username.value = u.value;
        s.elements.password.value = window.hexMD5(chap[0] + p.value + chap[1]);
        s.submit();
      }
    });
    setMode(mode);
    if (!u.value) u.focus();
  }

  // ---------- status ----------

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function hhmm(t) { return pad(t.getHours()) + ':' + pad(t.getMinutes()); }

  function initStatus() {
    var t0 = Date.now();
    var left = parseDuration(hs['session-time-left']);
    var up = parseDuration(hs.uptime) || 0;
    var unlimited = left == null; // user tanpa batas waktu: MikroTik mengosongkan session-time-left
    var total = unlimited ? 0 : left + up;
    var end = unlimited ? null : new Date(t0 + left * 1000);
    root.classList.toggle('unl', unlimited);

    var clock = $('[data-clock]'), ring = $('.ring'), low = $('[data-low]');
    $$('[data-start]').forEach(function (e) { e.textContent = hhmm(new Date(t0 - up * 1000)); });

    function setText(sel, s) { $$(sel).forEach(function (e) { if (s != null) e.textContent = s; }); }
    hooks.push(function () {
      setText('[data-low]', text('status.lowTime'));
      if (unlimited) {
        setText('[data-clock-label]', text('status.elapsed'));
        setText('[data-until]', '∞  ' + (text('status.unlimited') || ''));
        setText('[data-s3-icon]', '📶');
        setText('[data-s4-icon]', '⏳');
        setText('[data-s3-label]', text('status.device'));
        setText('[data-s3-val]', hs.ip);
        setText('[data-s4-label]', text('status.limitLabel'));
        setText('[data-s4-val]', '∞');
      } else {
        setText('[data-clock-label]', text('status.timeLeft'));
        setText('[data-until]', (text('status.validUntil') || '') + ' ' + end.getDate() + ' ' + MON[end.getMonth()] + ' ' + end.getFullYear() + ', ' + hhmm(end));
        setText('[data-s4-val]', end.getDate() + ' ' + MON[end.getMonth()] + ', ' + hhmm(end));
      }
    });

    var reloading = false;
    function tick() {
      var passed = (Date.now() - t0) / 1000;
      if (unlimited) { clock.textContent = formatClock(up + passed); return; }
      var rem = left - passed;
      clock.textContent = formatClock(rem);
      if (ring) ring.style.setProperty('--p', total ? Math.max(0, rem / total).toFixed(4) : '0');
      if (low) low.hidden = rem > 300 || rem <= 0;
      if (rem <= 0 && left > 0 && !reloading) { reloading = true; setTimeout(function () { location.reload(); }, 1500); }
    }
    tick();
    setInterval(tick, 1000);
    setTimeout(function () { location.reload(); }, Math.max(15, C.statusRefresh || 60) * 1000);
  }

  // ---------- alogin ----------

  function initAlogin() {
    var target = hs['link-redirect'] || ($('[data-continue]') || {}).href;
    var n = 3;
    (function step() {
      vars.seconds = String(n);
      var r = $('[data-redirecting]'), s = text('alogin.redirecting');
      if (r && s) r.textContent = s;
      if (n <= 0) { if (target) location.href = target; return; }
      n--;
      setTimeout(step, 1000);
    })();
  }

  // ======================================================================
  // Mulai
  // ======================================================================

  var revealed = false;
  function reveal() {
    if (revealed) return;
    revealed = true;
    root.classList.remove('hs-wait');
    root.classList.add('hs-ready');
  }

  applyBrand();
  applyCopy();
  if (page === 'login') initLogin();
  if (page === 'status') initStatus();
  if (page === 'alogin') initAlogin();
  initEasterEgg();
  applyCopy();
  loadAds();

  // Theme terakhir yang tersimpan di HP: langsung dipakai supaya tidak berkedip.
  var cached = load('hs.theme');
  if (cached && cached.theme) {
    try { applyTheme(cached); } catch (e) { /* format lama */ }
    reveal();
  }
  var timeout = C.themeTimeoutMs || 2000;
  var started = Date.now();
  setTimeout(reveal, Math.min(timeout, 1000));

  chooseTheme().then(fetchTheme).then(function (data) {
    save('hs.theme', data);
    // Lewat batas tunggu: tampilan sekarang dipertahankan, theme baru dipakai di kunjungan berikutnya.
    var sameAsShown = cached && cached.id === data.id;
    if (Date.now() - started <= timeout || !revealed || sameAsShown) applyTheme(data);
    reveal();
    if (page === 'alogin') burst(((data.theme.decor || {}).animation || {}).successEffect);
  }).catch(function () {
    reveal(); // GitHub tidak terjangkau: tetap pakai theme cadangan dari router
  });
})();
