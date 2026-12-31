/* Homepage radio: the row of stations and the visualizer. homepage-app.js owns the music (queue, buttons, bottom bar) and calls
   HTRHome.stations(), .station(), .track() and .wake(). The drawing is the same engine as the full radio (htr-studio-app/visualizer.js). */
window.HTRHome = (function () {
  const $ = (id) => document.getElementById(id), RADIO = 'https://htr-radio.hellotexasrecords.com/', RAW = 'https://raw.githubusercontent.com/SteveP999/htr-radio/main/', au = $('radio-audio'), cv = $('radio-viz'), box = $('radio-vizbox'), row = $('radio-dial');
  const TOUCH = matchMedia('(pointer:coarse)').matches; // phones: routing sound through the page mutes it on the lock screen, so they read a copy instead (same as the full radio)
  if (!TOUCH) au.crossOrigin = 'anonymous'; // without this the browser feeds the bars (and the speakers) silence
  let list = [], at = 0, tr = null, st = null, art = null, alb = null, logo = null, lines = [], ids = null, looks = {}, cfg = null, V = null, AC = null, ana = null, F, T, pcm = null, seen = false, clock = 0, last = 0, lite = false, qs = 1, slow = 0, nf = 0, hot = {}, fonts = {}, roster = {};
  const get = (u, j) => fetch(u).then((r) => (r.ok ? (j ? r.json() : r.text()) : null)).catch(() => null), pic = (u) => { if (!u) return null; const i = new Image(); i.crossOrigin = 'anonymous'; i.src = u; return i; }, ok = (i) => i && i.complete && i.naturalWidth;
  const audioUrl = (u) => { try { const x = new URL(u); if (/(^|\.)dropbox\.com$/i.test(x.hostname)) x.hostname = 'dl.dropboxusercontent.com'; return x.href; } catch (e) { return u; } };

  // ---------- the row of stations: the middle one is ON, its neighbors are dimmed ----------
  const bigArt = (s) => (!s.art ? 'htr-logo.png' : /^https?:/.test(s.art) ? s.art : RADIO + s.art.replace(/^\/+/, '')), smallArt = (s) => (s.art ? '/radio/stations/' + s.art.split('/').pop().replace(/\.\w+$/, '.webp') : 'htr-logo.png');
  function stations(l, i) {
    list = l; row.textContent = '';
    list.forEach((s, k) => {
      const b = document.createElement('button'), im = document.createElement('img'), on = document.createElement('span'); b.type = 'button'; b.className = 'dial-st'; b.style.setProperty('--c', s.color || '#c8922a'); im.alt = ''; im.draggable = false; on.className = 'dial-on'; on.textContent = 'On';
      im.onerror = () => { if (!im.dataset.big) { im.dataset.big = '1'; im.src = bigArt(s); } else { im.onerror = null; im.src = 'htr-logo.png'; } }; b._src = smallArt(s); b.append(im, on);
      b.onclick = () => { if (moved) return; const d = off(k); if (d) window.changeRadioStation(d); }; row.append(b);
    });
    station(i);
  }
  function off(k) { const n = list.length, h = Math.floor(n / 2); return ((k - at + n + h) % n) - h; } // how far around the dial, the short way
  function station(i) {
    at = i; st = list[i]; if (!st) return;
    row.querySelectorAll('.dial-st').forEach((b, k) => {
      const d = off(k), a = Math.abs(d); b.style.setProperty('--d', d); b.dataset.a = a > 2 ? 'x' : a; b.tabIndex = a > 2 ? -1 : 0; if (a <= 3 && b._src) { b.firstChild.src = b._src; b._src = ''; }
      if (a) b.removeAttribute('aria-current'); else b.setAttribute('aria-current', 'true'); b.setAttribute('aria-label', (a ? 'Switch to ' : 'On now: ') + list[k].name); b.title = a ? list[k].name : '';
    });
    $('radio-ch-name').textContent = st.name || st.shortName || 'HTR Radio'; $('radio-ch-tag').textContent = st.tagline || ''; $('radio-wrap').style.setProperty('--c', st.color || '#c8922a');
    const f = $('radio-full'); if (f) f.href = '/radio/?station=' + encodeURIComponent(st.id);
    if (tr) look();
  }
  let x0 = null, moved = false; // swipe the row on a phone
  row.addEventListener('pointerdown', (e) => { x0 = e.clientX; moved = false; }); addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { moved = true; setTimeout(() => { moved = false; }, 60); window.changeRadioStation(dx < 0 ? 1 : -1); } }); addEventListener('pointercancel', () => { x0 = null; });

  // ---------- what's playing ----------
  const HOUSE = { 'hello-christmas': 'Christmas', 'lone-star': 'Red Dirt', 'back-porch': 'Texas Night', 'voltage': 'Big Stage', 'velvet-lounge': 'Vinyl', 'neon-nights': 'Arcade', 'horizon': 'Dream', 'spirit-radio': 'Dream', 'retro-gold': 'Honky Tonk', 'sunset-boulevard': 'Red Dirt', 'htr-top-20': 'Neon', 'the-hits': 'Neon', 'open-road': 'Texas Night' }; // same feel per station as the full radio
  function font(n) { if (!n || fonts[n]) return; fonts[n] = 1; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(n).replace(/%20/g, '+') + ':wght@400;700&display=swap'; l.onload = () => { document.fonts.load('400 40px "' + n + '"'); document.fonts.load('700 40px "' + n + '"'); }; l.onerror = () => { const k = l.cloneNode(); k.onerror = null; k.href = l.href.replace(':wght@400;700', ''); document.head.appendChild(k); }; document.head.appendChild(l); }
  function look() {
    if (!window.HTRViz || !tr) return; const Z = window.HTRViz, id = (st || {}).id, base = Object.assign({}, Z.DEF, Z.PRESETS[HOUSE[id] || 'Glass'], { vzArt: 'square' }); if (!HOUSE[id] && st && st.color) base.vzAccent = st.color;
    cfg = Object.assign(base, Z.lookFor(looks, tr.artistId, tr.album, id, tr.id), { vzSlot: 'brand', vzProg: true }); if (lite) { cfg.vzGlow = 0; cfg.vzDots = Math.min(cfg.vzDots, 25); } font(cfg.font); font(cfg.vzTitleFont);
  }
  function words() { const t = tr; if (t && t.id && ids && ids.has(t.id) && window.HTRViz) get(RADIO + 'lyrics/' + encodeURIComponent(t.id) + '.txt').then((x) => { if (tr === t && x) lines = window.HTRViz.parseLyrics(x); }); }
  function track(t) { if (!t || tr === t) return; tr = t; lines = []; pcm = null; art = pic(t.coverImage || t.cover); alb = pic(t.albumCover || t.coverImage || t.cover); if (art) art.onerror = () => { if (tr === t) art = pic('htr-logo.png'); }; look(); words(); last = 0; }

  // ---------- sound for the bars ----------
  function wake() { // has to run inside a tap or click
    if (TOUCH) return; if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try { AC = new AudioContext(); const s = AC.createMediaElementSource(au); ana = AC.createAnalyser(); ana.fftSize = 2048; ana.smoothingTimeConstant = 0.6; s.connect(ana); ana.connect(AC.destination); F = new Uint8Array(ana.frequencyBinCount); T = new Uint8Array(ana.fftSize); } catch (e) { AC = null; }
  }
  async function decode() { if (!TOUCH || pcm || !tr || !seen || document.hidden || (navigator.connection && navigator.connection.saveData)) return; const t = tr; pcm = {}; try { const b = await (await fetch(au.currentSrc)).arrayBuffer(); if (tr !== t) return; const o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 22050), d = await o.decodeAudioData(b); if (tr === t) pcm = { d: d.getChannelData(0), r: d.sampleRate }; } catch (e) { /* the bars idle */ } }
  const N = 1024, win = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)), re = new Float32Array(N), im = new Float32Array(N), pf = new Uint8Array(N / 2), pt = new Uint8Array(N);
  function fft() { for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } } for (let l = 2; l <= N; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < N; i += l) { let cr = 1, ci = 0; for (let k = 0; k < l / 2; k++) { const u = i + k, v = u + l / 2, xr = re[v] * cr - im[v] * ci, xi = re[v] * ci + im[v] * cr; re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi; const n = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = n; } } } }
  function levels() {
    if (au.paused) return null; if (ana) { ana.getByteFrequencyData(F); ana.getByteTimeDomainData(T); return { freq: F, time: T, hz: AC.sampleRate / 2048 }; } if (!pcm || !pcm.d) return null;
    const s = Math.floor(au.currentTime * pcm.r) - N / 2; for (let i = 0; i < N; i++) { const v = pcm.d[s + i] || 0; re[i] = v * win[i]; im[i] = 0; pt[i] = Math.max(0, Math.min(255, 128 + v * 128)); } fft();
    for (let i = 0; i < N / 2; i++) { const db = 20 * Math.log10(Math.hypot(re[i], im[i]) * 2 / N + 1e-7), v = Math.max(0, Math.min(255, (db + 90) / 70 * 255)); pf[i] = Math.max(v, pf[i] * 0.8); } return { freq: pf, time: pt, hz: pcm.r / N };
  }

  // ---------- drawing: only while it's on the screen ----------
  function place(id, r, k) { const e = $(id); if (!r) { e.style.display = 'none'; return; } const v = [r.x, r.y, r.w, r.h].map((q) => Math.round(q * k) + 'px'); if (e._v === v.join()) return; e._v = v.join(); Object.assign(e.style, { display: 'block', left: v[0], top: v[1], width: v[2], height: v[3] }); }
  function frame(now) {
    if (!seen) return; requestAnimationFrame(frame); if (document.hidden || !cfg || !tr || now - last < (au.paused ? 45 : 15)) return;
    if (last && !au.paused && now - last < 1000) { slow += now - last; if (++nf >= 45) { if (slow / nf > 44) { if (!lite) { lite = true; look(); } else if (qs > 0.55) qs *= 0.8; } slow = nf = 0; } } // slow computer? drop the glow, then draw smaller
    clock += Math.min(0.1, last ? (now - last) / 1000 : 0); last = now; V = V || window.HTRViz.create();
    const w = box.clientWidth, h = box.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2) * qs, k = 1080 / Math.min(w, h), pw = Math.round(w * dpr), ph = Math.round(h * dpr); if (!w || !h) return; if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const nm = window.HTRViz.credit(tr.title, tr.artist, tr.artistId); V.tick(cfg, levels());
    const L = V.draw(cv.getContext('2d'), { W: w * k, H: h * k, scale: dpr / k, t: au.currentTime || 0, bgT: clock + 60, cfg: cfg, lines: lines, lyrics: lines.length > 0, total: au.duration || 0, title: nm.title, artist: nm.artist, album: tr.album, albumArt: ok(alb) ? alb : null, logo: logo, weight: cfg.bold || /^(Montserrat|Poppins|Inter|Oswald|Barlow Condensed|Teko|Kanit)$/.test(cfg.font) ? 700 : 400, buttons: false, links: true, playing: !au.paused, drawArt: (c, aw, ah) => { if (!ok(art)) return false; V.cover(c, art, 0, 0, aw, ah); return true; } });
    const a = roster[tr.artistId], u = a && a.siteUrl; place('rv-play', L.art, 1 / k); place('rv-bar', L.bar, 1 / k); ['albumName', 'artistName'].forEach((n) => { place('rv-' + n, u ? L[n] : null, 1 / k); if (u) $('rv-' + n).href = u; }); hot = L;
  }
  $('rv-play').onclick = () => $('radio-playbtn').click(); $('rv-bar').onclick = (e) => { const r = e.currentTarget.getBoundingClientRect(); if (au.duration) au.currentTime = (e.clientX - r.left) / r.width * au.duration; };
  au.addEventListener('playing', decode); document.addEventListener('visibilitychange', () => { if (!document.hidden && !au.paused) decode(); });
  // every play button on the page says the same thing, whoever pressed it
  const say = () => { const p = !au.paused; [['radio-playbtn', '\u275A\u275A Pause'], ['radio-playbtn-bottom', '\u275A\u275A Pause']].forEach(([id, t]) => { const b = $(id); if (b) { b.textContent = p ? t : '\u25B6 Play'; b.classList.toggle('active', id === 'radio-playbtn' || p); } }); box.classList.toggle('on', p); };
  au.addEventListener('play', say); au.addEventListener('pause', say); au.addEventListener('emptied', say);

  let errs = 0; au.addEventListener('playing', () => { errs = 0; }); au.addEventListener('error', () => { if (au.getAttribute('src') && ++errs < 5) setTimeout(() => window.nextTrack(), 900); }); // a song that won't load gets skipped

  { const a = $('radio-vol'), b = $('radio-vol-here'); b.oninput = () => { a.value = b.value; au.volume = +b.value; }; a.addEventListener('input', () => { b.value = a.value; }); au.volume = +a.value; }
  new IntersectionObserver((e) => document.body.classList.toggle('radio-here', e[0].isIntersecting)).observe($('radio-playbtn'));

  function start() { if (!window.HTRViz) { box.classList.add('plain'); return; } look(); words(); new IntersectionObserver((e) => { const v = e[0].isIntersecting; if (v && !seen) { seen = true; last = 0; requestAnimationFrame(frame); if (!au.paused) decode(); } else if (!v) seen = false; }, { rootMargin: '80px' }).observe(box); }
  Promise.all([get(RADIO + 'lyrics/index.json', 1), get(RAW + 'visualizer-looks.json', 1)]).then(([i, l]) => { ids = new Set((i && i.ids) || []); looks = l || {}; if (tr) { look(); words(); } });
  { const i = pic('htr-logo.png'); i.onload = () => { logo = window.HTRViz ? window.HTRViz.trim(i) : i; }; }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
  return { stations: stations, station: station, track: track, wake: wake, audioUrl: audioUrl, artists: (d) => { ((d && d.featuredArtists) || []).concat((d && d.nextArtists) || []).forEach((a) => { roster[a.id] = a; }); }, _s: () => ({ tr: tr, lines: lines, cfg: cfg, hot: hot, ac: AC && AC.state, pcm: pcm && !!pcm.d, seen: seen, at: at }) };
})();
