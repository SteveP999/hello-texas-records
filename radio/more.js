/* HTR Visualizer extras: videos, full screen art, listener settings, member sign-in and playlists.
   The page (index.html) owns the music and hands this file a small API: HTRMore(api). */
window.HTRMore = function (A) {
  'use strict';
  const $ = (id) => document.getElementById(id), TV = A.TV, au = A.au;
  const el = (tag, props, kids) => { const e = document.createElement(tag); Object.assign(e, props || {}); (kids || []).forEach((k) => k && e.append(k)); return e; };
  const btn = (text, fn, cls) => el('button', { textContent: text, onclick: fn, className: cls || '' });

  // ---------- what this listener likes (this device, plus their account when signed in) ----------
  let me = {}; try { me = JSON.parse(localStorage.getItem('htr-viz-me') || '{}') || {}; } catch (e) { /* private window */ }
  try { if (me.lyrics === undefined && localStorage.getItem('htr-radio-lyrics') === 'off') me.lyrics = false; } catch (e) { /* same */ }
  let start = {}; // the label's own starting point, set in HTR Studio
  let syncT = 0;
  function keep() { try { localStorage.setItem('htr-viz-me', JSON.stringify(me)); } catch (e) { /* fine */ } clearTimeout(syncT); syncT = setTimeout(async () => { if (FB && FB.user) try { await FB.f.updateDoc(FB.f.doc(FB.db, 'users', FB.user.uid), { viz: me }); } catch (e) { /* this device still remembers */ } }, 1500); }
  // the screens, from least to most. The first three are minimized. "full" is only for songs with their own wide or tall picture.
  const VIEWS = { bar: 'Minimized: just the bar', mini: 'Minimized: album art', minily: 'Minimized: album art and lyrics', art: 'Maximized: album art', lyr: 'Maximized: album art and lyrics', viz: 'Maximized: everything', full: 'Full screen picture' };
  const known = (v) => (v === 'square' ? 'art' : VIEWS[v] ? v : ''); // "square" is what album art used to be called
  const view = () => known(me.view) || known(start.view) || 'viz';
  const small = () => /^(bar|mini|minily)$/.test(view());
  const lyricsOn = () => { const v = view(); return v === 'viz' ? (typeof me.lyrics === 'boolean' ? me.lyrics : start.lyrics !== false) : v === 'lyr' || v === 'minily'; };
  function flipLyrics() { const v = view(); if (v === 'viz') { me.lyrics = !lyricsOn(); keep(); draw(); noWords(); } else setView({ bar: 'minily', mini: 'minily', minily: 'mini', art: 'lyr', lyr: 'art', full: 'lyr' }[v]); }
  const noWords = () => { if (lyricsOn() && !A.words()) A.say('No timed lyrics for this song yet', 2600); };
  const COLORS = { 'Neon pink': ['#ff2d8a', '#7a1bff', ['#ff2d8a', '#ff8a3d', '#ffd23f', '#7a1bff']], 'Texas sunset': ['#ff8a3d', '#8a1f3d', ['#ffd23f', '#ff8a3d', '#ff4b2b', '#c2185b']], 'Bluebonnet': ['#6ea8ff', '#2a3bd1', ['#9fd0ff', '#6ea8ff', '#7a5cff', '#ffffff']],
    'Whiskey': ['#e8ad4a', '#6b3a12', ['#ffe2a1', '#e8ad4a', '#c06a1e', '#8a3d12']], 'Red white and blue': ['#ff4b4b', '#1f4bd8', ['#ff3b3b', '#ffffff', '#3b6bff']], 'Cactus': ['#4fd18b', '#0f6b4a', ['#c8ff9e', '#4fd18b', '#1fa2a2', '#ffd86b']], 'Black and white': ['#f2f2f2', '#555555', ['#ffffff', '#bdbdbd', '#7d7d7d']] };
  const FONTS = ['Bebas Neue', 'Oswald', 'Anton', 'Alfa Slab One', 'Rye', 'Sancreek', 'Playfair Display', 'Abril Fatface', 'Lobster', 'Pacifico', 'Permanent Marker', 'Special Elite', 'Righteous', 'Bungee', 'Montserrat', 'Barlow Condensed'];
  function applyMe(cfg) {
    if (me.look && HTRViz.PRESETS[me.look]) Object.assign(cfg, HTRViz.PRESETS[me.look], { vzArt: cfg.vzArt });
    if (me.color && COLORS[me.color]) { const q = COLORS[me.color]; cfg.vzAccent = q[0]; cfg.vzAccent2 = q[1]; cfg.vzBarPal = q[2]; cfg.vzPartPal = ['#ffffff'].concat(q[2].slice(0, 2)); }
    if (me.spec) cfg.vzSpec = me.spec; if (me.back) cfg.vzBack = me.back;
    if (me.part === 'none') cfg.vzDots = 0; else if (me.part) { cfg.vzPart = me.part; cfg.vzDots = Math.max(35, cfg.vzDots || 0); }
    if (me.part2) cfg.vzPart2 = me.part2; if (me.part === 'none') cfg.vzPart2 = 'none';
    if (me.font) { cfg.font = me.font; cfg.vzTitleFont = ''; } if (me.energy) cfg.vzEnergy = +me.energy;
    if (me.sung) cfg.vzSung = me.sung; return cfg;
  }

  // ---------- panels: one stack, so Back / Esc always closes the top one ----------
  const stack = []; let lastFocus = null;
  function open(id) { if (!stack.length) lastFocus = document.activeElement; if (!stack.includes(id)) stack.push(id); $(id).classList.add('open'); const f = id === 'login' ? $('liEmail').value ? $('liPw') : $('liEmail') : $(id).querySelector('.on:not([disabled])') || $(id).querySelector('#pkBody button,#trayRow button,#mtBody button') || $(id).querySelector('button:not([disabled])'); if (f && (TV || id === 'login')) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); } }
  function close(id) { const i = stack.indexOf(id); if (i < 0) return false; stack.splice(i, 1); $(id).classList.remove('open'); if (document.activeElement) document.activeElement.blur(); const t = stack[stack.length - 1]; if (t && TV) { const f = $(t).querySelector('button'); if (f) f.focus(); } return true; }
  const top = () => stack[stack.length - 1] || '';

  // ---------- who is this? The road from a song on the radio to the person singing it ----------
  function meet() {
    const t = A.track(); if (!t) return; close('tray'); const n = HTRViz.credit(t.title, t.artist, t.artistId), a = (n.artist !== t.artist && A.byName(n.artist)) || A.who(t.artistId, t.artist), site = 'https://' + a.id + '.hellotexasrecords.com/', b = $('mtBody'); // tidy address for people to read
    const up = a.next && !A.label, url = up ? 'https://hellotexasrecords.com/htr-whats-next.html' : a.siteUrl || site; $('mtT').textContent = n.artist; b.textContent = '';
    const im = el('img', { alt: '' }), big = ['Roster Photos/' + a.id + '/' + a.id + '-roster-photo.png', 'Roster Photos/' + a.id + '-roster-photo.png'].map((p) => '/' + encodeURI(p)).concat([t.cover]); im.onerror = () => { const x = big.shift(); if (x) im.src = x; else im.remove(); }; im.src = 'artists/' + a.id + '.webp';
    b.append(el('div', { id: 'mtTop' }, [im, el('div', {}, [el('p', { textContent: a.tagline || 'On ' + (A.label ? A.label.name : 'Hello Texas Records') }), a.genre ? el('p', { textContent: a.genre }) : '', el('p', { textContent: 'Now playing: ' + n.title })])]));
    if (t.album) b.append(btn('\u25B6  Hear the album: ' + t.album, () => { close('meet'); A.album(t.artistId, t.album); }, 'gold'));
    b.append(btn('\u25B6  Hear more from ' + a.name, () => { close('meet'); A.album(a.id); }, t.album ? '' : 'gold'));
    if (A.trip) b.append(btn('\u2190  Back to ' + ((A.station() || {}).name || 'the radio'), () => { close('meet'); A.radio(); }));
    if (TV) { const c = el('canvas'); qr(c, url); b.append(el('div', { id: 'mtQr' }, [c, el('p', { textContent: up ? a.name + ' might be next on the roster. Point your phone here to vote' : 'Point your phone here to visit ' + a.name + ' on hellotexasrecords.com' })])); }
    else { const l = el('a', { href: url, target: '_blank', rel: 'noopener', textContent: up ? 'Vote for ' + a.name + ' in Who\u2019s Next  \u2197' : 'Visit ' + a.name + '\u2019s site  \u2197' }); l.addEventListener('click', () => { try { gtag('event', 'visit_artist', { artist: a.name, source: 'htr_radio' }); } catch (e) { /* no analytics */ } }); b.append(l); }
    try { gtag('event', 'meet_artist', { artist: a.name }); } catch (e) { /* no analytics */ }
    open('meet');
  }
  // small QR maker: version 4, level L, plenty for one web address (78 characters)
  function qr(cv, text) {
    const N = 33, d = new TextEncoder().encode(text); if (d.length > 78) return cv.remove(); let bits = '0100' + d.length.toString(2).padStart(8, '0'); d.forEach((x) => { bits += x.toString(2).padStart(8, '0'); }); bits += '0000'.slice(0, 640 - bits.length); while (bits.length % 8) bits += '0';
    const w = bits.match(/.{8}/g).map((x) => parseInt(x, 2)); for (let i = 0; w.length < 80; i++) w.push(i % 2 ? 17 : 236);
    const E = [], L = []; let v = 1; for (let i = 0; i < 255; i++) { E[i] = v; L[v] = i; v <<= 1; if (v > 255) v ^= 285; } const mul = (a, b) => (a && b ? E[(L[a] + L[b]) % 255] : 0);
    let g = [1]; for (let i = 0; i < 20; i++) { const q = g.concat(0); g.forEach((c, k) => { q[k + 1] ^= mul(c, E[i]); }); g = q; } const r = w.concat(new Array(20).fill(0)); for (let i = 0; i < 80; i++) { const c = r[i]; if (c) g.forEach((x, k) => { r[i + k] ^= mul(x, c); }); }
    const all = w.concat(r.slice(80)).map((x) => x.toString(2).padStart(8, '0')).join(''), M = Array.from({ length: N }, () => new Array(N).fill(null)), put = (y, x, on) => { if (y >= 0 && x >= 0 && y < N && x < N) M[y][x] = on ? 1 : 0; };
    [[0, 0], [0, N - 7], [N - 7, 0]].forEach((q) => { for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const m = Math.max(Math.abs(y - 3), Math.abs(x - 3)); put(q[0] + y, q[1] + x, m !== 2 && m < 4); } }); for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) put(26 + y, 26 + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    for (let i = 8; i < N - 8; i++) { M[6][i] = M[i][6] = i % 2 ? 0 : 1; } M[N - 8][8] = 1; const f = '111011111000100'; for (let i = 0; i < 15; i++) { const b = +f[i]; if (i < 6) M[8][i] = b; else if (i < 8) M[8][i + 1] = b; else if (i === 8) M[7][8] = b; else M[14 - i][8] = b; if (i < 7) M[N - 1 - i][8] = b; else M[8][N - 15 + i] = b; }
    let k = 0, up = true; for (let x = N - 1; x > 0; x -= 2) { if (x === 6) x--; for (let j = 0; j < N; j++) { const y = up ? N - 1 - j : j; for (let c = 0; c < 2; c++) if (M[y][x - c] === null) { const b = +(all[k++] || 0); M[y][x - c] = b ^ ((y + x - c) % 2 ? 0 : 1); } } up = !up; }
    const z = 6, q = 3; cv.width = cv.height = (N + q * 2) * z; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.width); c.fillStyle = '#000'; M.forEach((row, y) => row.forEach((b, x) => { if (b) c.fillRect((x + q) * z, (y + q) * z, z, z); }));
  }

  // arrow keys: jump to the nearest thing in that direction
  function roam(k) {
    const root = $(top()); if (!root) return false; const all = [...root.querySelectorAll('button,input')].filter((b) => b.offsetParent && !b.disabled), a = document.activeElement; if (!all.includes(a)) { if (all[0]) all[0].focus(); return true; }
    const c = (b) => { const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, p0 = c(a), hz = /Left|Right/.test(k), dir = /Right|Down/.test(k) ? 1 : -1; let best = null, bs = 1e9;
    const shut = root.querySelector('.ph [data-close],header button'); // the title row is pinned, so it always looks close by: only go there when nothing else is that way
    if (shut && shut !== a && !hz && dir < 0 && all.some((b) => b !== shut && b !== a && c(b)[1] < p0[1] - 4)) all.splice(all.indexOf(shut), 1);
    all.forEach((b) => { if (b === a) return; const p = c(b), f = (hz ? p[0] - p0[0] : p[1] - p0[1]) * dir, o = Math.abs(hz ? p[1] - p0[1] : p[0] - p0[0]); if (f < 4 || (hz && o > 30)) return; const v = f + o * (hz ? 3 : 0.6); if (v < bs) { bs = v; best = b; } });
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'center' }); } return !!best;
  }

  // ---------- videos ----------
  const ytId = (u) => { const m = /(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/.exec(u || ''); return m && m[1]; };
  const tall = () => innerHeight > innerWidth;
  function videos(t) { // [{label, yt|mp4}] best shape for this screen first
    return ((t && t.videos) || []).map((v) => {
      if (!v) return null; if (v.exclusive) { const m = tall() ? v.mp4_9 || v.mp4_16 : v.mp4_16 || v.mp4_9; return m && { label: 'Exclusive video', mp4: m }; }
      const w = ytId(v.youtube || v.url || v.href), n = ytId(v.youtube_9), y = tall() ? n || w : w || n; return y && { label: v.title && v.title !== 'Official Video' ? v.title : 'Watch video', yt: y };
    }).filter(Boolean).slice(0, 4);
  }
  let vid = null, ytp = null, ytReady = null, wasPlaying = false;
  const loadYT = () => (ytReady = ytReady || new Promise((ok, no) => { window.onYouTubeIframeAPIReady = ok; const s = el('script', { src: 'https://www.youtube.com/iframe_api' }); s.onerror = () => { ytReady = null; no(new Error('offline')); }; document.head.append(s); }));
  async function playVideo(v) {
    while (stack.length) close(top()); wasPlaying = !au.paused; A.pause(); vid = v; const box = $('vid'), spot = $('vidSpot'); spot.textContent = ''; box.classList.add('open'); note('');
    try { gtag('event', 'play_video', { song_title: A.track().title, artist: A.track().artist, source: 'visualizer' }); } catch (e) { /* no analytics */ }
    if (TV) { $('vidHint').style.display = 'block'; setTimeout(() => { $('vidHint').style.display = 'none'; }, 6000); }
    if (v.mp4) {
      const m = el('video', { src: A.dbx(v.mp4), autoplay: true, playsInline: true, controls: !TV }); m.onended = () => endVideo(true); m.onerror = () => { if (vid === v) { note('That video won\u2019t load right now'); setTimeout(() => vid === v && endVideo(false), 2500); } }; spot.append(m); m.play().catch(() => { m.controls = true; }); ytp = { toggle: () => (m.paused ? m.play() : m.pause()), seek: (d) => { m.currentTime = Math.max(0, m.currentTime + d); }, stop: () => { m.pause(); m.removeAttribute('src'); m.load(); } }; return;
    }
    const host = el('div'); spot.append(host);
    try { await loadYT(); } catch (e) { note('Can\u2019t reach YouTube right now'); setTimeout(() => vid === v && endVideo(false), 2500); return; }
    if (vid !== v) return;
    const p = new YT.Player(host, { videoId: v.yt, width: '100%', height: '100%', playerVars: { autoplay: 1, controls: TV ? 0 : 1, disablekb: TV ? 1 : 0, rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin },
      events: { onReady: (e) => { if (vid === v) e.target.playVideo(); }, onStateChange: (e) => { if (e.data === 0 && vid === v) endVideo(true); }, onError: (e) => { console.log('HTR video error ' + e.data + ' ' + v.yt); if (vid === v) { note('YouTube won\u2019t play that one here'); setTimeout(() => vid === v && endVideo(false), 2500); } } } });
    ytp = { p: p, toggle: () => (p.getPlayerState && p.getPlayerState() === 1 ? p.pauseVideo() : p.playVideo()), seek: (d) => p.seekTo(Math.max(0, p.getCurrentTime() + d), true), stop: () => p.destroy && p.destroy() };
  }
  const note = (m) => { $('vidNote').textContent = m; $('vidNote').style.display = m ? 'block' : 'none'; };
  function endVideo(done) { if (!vid) return false; vid = null; try { if (ytp) ytp.stop(); } catch (e) { /* already gone */ } ytp = null; $('vidSpot').textContent = ''; $('vid').classList.remove('open'); if (done) A.next(true); else if (wasPlaying) A.play(); return true; }

  // ---------- full screen art ----------
  let arts = {}; const albumKey = (t) => HTRViz.albumKey(t.artistId, t.album);
  function bigArt(t, needTall) { const k = needTall ? 't' : 'w', a = [(arts.songs || {})[t.id], t.album && (arts.albums || {})[albumKey(t)], (arts.artists || {})[t.artistId]].find((x) => x && x[k]); return a ? a[k] : ''; }
  const shrink = () => setView(/^(bar|mini|minily)$/.test(me.tiny || '') ? me.tiny : 'mini'), expand = () => setView(/^(art|lyr|full)$/.test(known(me.was)) ? known(me.was) : 'viz');
  function setView(v) { if (!small()) me.was = view(); me.view = v; if (small()) me.tiny = v; else me.was = v; keep(); A.look(); poke(); draw(); noWords(); } // Minimize and Expand go back to the kind they used last
  function nextView() { const o = Object.keys(VIEWS).filter((k) => k !== 'full' || bigArt(A.track(), tall())), i = o.indexOf(view()); setView(o[(i + 1) % o.length]); }
  // controls laid over the art; they step out of the way after a few seconds
  let ovT = 0; function poke() { document.body.classList.add('awake'); clearTimeout(ovT); ovT = setTimeout(() => { if (!stack.length && !au.paused) document.body.classList.remove('awake'); }, 4500); }
  ['pointermove', 'pointerdown', 'keydown'].forEach((e) => addEventListener(e, poke, { passive: true }));
  const fmt = (s) => { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function mini() { // the one bar that is left when the player is minimized
    const t = A.track(), on = small(); document.body.classList.toggle('mini', on); document.body.classList.toggle('mnart', on && view() !== 'bar'); document.body.classList.toggle('mnly', view() === 'minily'); document.body.classList.toggle('low', me.bar === 'bottom'); if (!t || !on) return;
    const n = HTRViz.credit(t.title, t.artist, t.artistId), s = $('mnSong'), a = $('mnAlb'), pic = (im, u) => { if (im.getAttribute('src') !== (u || '')) { if (u) im.src = u; else im.removeAttribute('src'); } im.style.display = u ? '' : 'none'; };
    s.querySelector('b').textContent = n.title; s.querySelector('i').textContent = n.artist; pic(s.querySelector('img'), t.cover); pic($('mnArt'), t.cover); a.style.display = t.album ? '' : 'none'; a.querySelector('b').textContent = t.album || ''; pic(a.querySelector('img'), A.alb || t.albumCover); $('mnStn').textContent = A.name();
  }
  // a bar that sits in one spot for hours can mark some TVs, so it drifts a few pixels now and then
  let drift = 0; setInterval(() => { if (small()) { drift = (drift + 1) % 4; $('mini').style.transform = 'translate(' + [0, 5, 0, -5][drift] + 'px,' + [0, 2, 4, 2][drift] * (me.bar === 'bottom' ? -1 : 1) + 'px)'; } }, 90000);
  $('mnArt').onclick = $('mnSong').onclick = $('mnAlb').onclick = () => meet(); $('mnPrev').onclick = () => A.prev(); $('mnPlay').onclick = () => A.toggle(); $('mnNext').onclick = () => A.next(); $('mnBig').onclick = () => expand(); $('miBtn').onclick = () => shrink(); $('mnStn').onclick = () => A.menu(); $('mnMore').onclick = () => $('moBtn').click();
  $('mnBar').onclick = (e) => { const r = $('mnBar').getBoundingClientRect(); A.seek((e.clientX - r.left) / r.width); };
  function overlay() { if (/^(viz|lyr)$/.test(view())) return; if (small()) { const d = au.duration || 0; $('mnPlay').textContent = au.paused ? '\u25B6' : '\u275A\u275A'; $('mnPlay').setAttribute('aria-label', au.paused ? 'Play' : 'Pause'); $('mnNow').textContent = fmt(au.currentTime); $('mnLen').textContent = fmt(d); $('mnFill').style.width = (d ? au.currentTime / d * 100 : 0) + '%'; return; } $('ovPlay').textContent = au.paused ? '\u25B6' : '\u275A\u275A'; $('ovPlay').setAttribute('aria-label', au.paused ? 'Play' : 'Pause'); const d = au.duration || 0; $('ovNow').textContent = fmt(au.currentTime); $('ovLen').textContent = fmt(d); $('ovFill').style.width = (d ? au.currentTime / d * 100 : 0) + '%'; }
  ['timeupdate', 'play', 'pause', 'loadedmetadata'].forEach((e) => au.addEventListener(e, overlay)); au.addEventListener('pause', poke);
  $('ovPrev').onclick = () => A.prev(); $('ovPlay').onclick = () => A.toggle(); $('ovNext').onclick = () => A.next(); $('ovBar').onclick = (e) => { const r = $('ovBar').getBoundingClientRect(); A.seek((e.clientX - r.left) / r.width); };

  // ---------- the row of buttons (Down on the remote, "More" everywhere else) ----------
  function draw() { // everything that depends on the song or the settings
    const t = A.track(); if (!t) return; const v = videos(t), row = $('trayRow'), had = row.contains(document.activeElement) ? [...row.children].indexOf(document.activeElement) : -1;
    row.textContent = ''; v.forEach((x) => row.append(btn('\u25B6  ' + x.label, () => playVideo(x), 'gold')));
    const who = HTRViz.credit(t.title, t.artist, t.artistId).artist; if (A.trip && TV) row.append(btn('\u2190  Radio', () => { close('tray'); A.radio(); })); if (!(A.label && A.label.solo)) row.append(btn('Who is ' + who + '?', meet));
    if (A.trip) row.append(btn('Shuffle: ' + (A.mix ? 'on' : 'off'), () => A.setMix(!A.mix)));
    row.append(A.label ? '' : btn('\u2665  Save song', () => save()), !TV && t.listed && !(A.label && A.label.solo) ? btn('Share song', () => shareSong(t)) : '', btn('Lyrics: ' + (lyricsOn() ? 'on' : 'off'), flipLyrics), small() ? btn('Expand', expand) : btn('Minimize', () => { close('tray'); shrink(); }), btn('View: ' + VIEWS[view()], nextView), btn('Settings', () => { close('tray'); settings(); open('set'); }));
    if (!TV && document.documentElement.requestFullscreen) row.append(btn(document.fullscreenElement ? 'Leave full screen' : 'Full screen', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }));
    if (had >= 0 && row.children[had]) row.children[had].focus();
    $('vdBtn').style.display = v.length ? '' : 'none'; if (TV) $('vdBtn').textContent = '\u25BC Video'; $('vdBtn').onclick = () => playVideo(v[0]); $('lyBtn').classList.toggle('on', lyricsOn());
    const n = HTRViz.credit(t.title, t.artist, t.artistId); $('ovTitle').textContent = n.title; $('ovArtist').textContent = n.artist + (t.album ? '  \u00b7  ' + t.album : ''); overlay();
    document.body.classList.toggle('artview', /^(art|full)$/.test(view())); document.body.classList.toggle('artcover', view() === 'art'); mini();
  }
  document.addEventListener('fullscreenchange', () => draw());
  $('moBtn').onclick = () => (top() === 'tray' ? close('tray') : (draw(), open('tray'))); $('svBtn').onclick = () => save(); $('lyBtn').onclick = flipLyrics;
  document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => close(b.dataset.close); });
  $('vidX').onclick = () => endVideo(false);

  async function shareSong(t) {
    const n = HTRViz.credit(t.title, t.artist, t.artistId), url = 'https://hellotexasrecords.com/song/' + t.artistId + '/' + encodeURIComponent(t.listed) + '/', title = n.title + ' by ' + n.artist;
    try { if (navigator.share) await navigator.share({ title: title, url: url }); else { await navigator.clipboard.writeText(url); A.say('Link copied', 2500); } } catch (e) { if (e.name !== 'AbortError') window.prompt('Copy this link:', url); }
  }

  // ---------- settings ----------
  function settings() {
    $('setTip').textContent = TV ? '\u00a0Press Back to finish' : ''; const box = $('setBody'), at = box.contains(document.activeElement) ? document.activeElement.dataset.k : ''; box.textContent = '';
    const group = (name, key, opts, cur) => { box.append(el('h4', { textContent: name })); const w = el('div', { className: 'chips' }); opts.forEach((o) => { const b = btn(o[1], () => { if (key === 'lyrics') me.lyrics = o[0]; else if (o[0] === '') delete me[key]; else if (key === 'view') { setView(o[0]); return settings(); } else me[key] = o[0]; keep(); A.look(); draw(); settings(); }, String(cur) === String(o[0]) ? 'on' : ''); b.dataset.k = key + ':' + o[0]; w.append(b); }); box.append(w); };
    const own = ['', A.label ? 'Our pick' : 'HTR\u2019s pick'], g = (k) => me[k] || '';
    group('Screen', 'view', Object.entries(VIEWS).filter((x) => x[0] !== 'full' || view() === 'full' || bigArt(A.track(), tall())), view());
    if (small()) group('Where the bar sits', 'bar', [['top', 'Top'], ['bottom', 'Bottom']], me.bar || 'top');
    if (view() === 'viz') group('Lyrics', 'lyrics', [[true, 'On'], [false, 'Off']], lyricsOn());
    group('Energy', 'energy', [own, [35, 'Calm'], [70, 'Easy'], [100, 'Normal'], [145, 'Lively'], [200, 'Wild']], g('energy'));
    if (!TV) { const r = el('input', { type: 'range', min: 5, max: 200, step: 5, value: me.energy || A.cfg().vzEnergy || 100 }); r.setAttribute('aria-label', 'Energy'); r.oninput = () => { me.energy = +r.value; A.look(); }; r.onchange = () => { keep(); settings(); }; box.append(r); }
    group('Font', 'font', [own].concat(FONTS.map((f) => [f, f])), g('font')); if (!TV) box.querySelectorAll('[data-k^="font:"]').forEach((b) => { const f = b.dataset.k.slice(5); if (f) { A.font(f); b.style.fontFamily = '"' + f + '", "Barlow Condensed", sans-serif'; } });
    group('Size of the line being sung', 'sung', [own, [75, 'Smaller'], [100, 'Regular'], [130, 'Bigger']], g('sung'));
    group('Style', 'look', [own].concat(Object.keys(HTRViz.PRESETS).map((k) => [k, k])), g('look'));
    group('Colors', 'color', [own].concat(Object.keys(COLORS).map((k) => [k, k])), g('color'));
    group('Music meter', 'spec', [own].concat(HTRViz.SPECTRA), g('spec'));
    group('Floating things', 'part', [own, ['none', 'None']].concat(HTRViz.PARTICLES), g('part'));
    group('Mix in something else', 'part2', [own, ['none', 'Nothing']].concat(HTRViz.PARTICLES), g('part2'));
    group('Background', 'back', [own].concat(HTRViz.BACKS), g('back'));
    const r = btn('Put everything back to ' + (A.label ? 'our pick' : 'HTR\u2019s pick'), () => { me = {}; keep(); A.look(); draw(); settings(); }); r.dataset.k = 'reset'; box.append(el('h4'), r);
    if (at) { const f = [...box.querySelectorAll('button')].find((b) => b.dataset.k === at); if (f) f.focus({ preventScroll: true }); }
  }

  // ---------- members: same accounts and playlists as the Fan Portal ----------
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.0/firebase-'; let FB = null, fbWait = null, lists = null;
  const flag = (v) => { try { if (v === undefined) return localStorage.getItem('htr-viz-in') === '1'; localStorage[v ? 'setItem' : 'removeItem']('htr-viz-in', '1'); } catch (e) { /* fine */ } return false; };
  function member() { // resolves to the signed-in member or null
    fbWait = fbWait || (async () => {
      const [a, u, f] = await Promise.all([import(SDK + 'app.js'), import(SDK + 'auth.js'), import(SDK + 'firestore-lite.js')]);
      const app = a.initializeApp({ apiKey: 'AIzaSyDCEQYAA3uSJhEbBpxDT1c6xw3OfPvV4yA', authDomain: 'htr-fans.firebaseapp.com', projectId: 'htr-fans', appId: '1:475143848447:web:288a666aa5a4556d6627ca' });
      FB = { u: u, f: f, auth: u.getAuth(app), db: f.getFirestore(app), user: null };
      await new Promise((ok) => { let first = true; u.onAuthStateChanged(FB.auth, async (x) => { const changed = (FB.user && FB.user.uid) !== (x && x.uid); FB.user = x; lists = null; flag(!!x); if (x && changed) await pull(); if (first) { first = false; ok(); } mine(); }); });
    })().catch((e) => { fbWait = null; throw e; });
    return fbWait.then(() => FB.user);
  }
  async function pull() { try { const d = await FB.f.getDoc(FB.f.doc(FB.db, 'users', FB.user.uid)), v = d.exists() && d.data(); FB.name = (v && v.firstName) || ''; if (v && v.viz && !Object.keys(me).length) { me = v.viz; localStorage.setItem('htr-viz-me', JSON.stringify(me)); A.look(); draw(); } } catch (e) { FB.name = ''; } }
  async function getLists(fresh) {
    if (lists && !fresh) return lists; const s = await FB.f.getDocs(FB.f.query(FB.f.collection(FB.db, 'playlists'), FB.f.where('userId', '==', FB.user.uid)));
    return (lists = s.docs.map((d) => Object.assign({ pid: d.id }, d.data())).sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0)));
  }
  function signIn() {
    if (!TV) { try { sessionStorage.setItem('htr-viz-back', location.search); } catch (e) { /* they land on the radio */ } flag(true); location.href = '/htr-fan-portal.html?mode=login&return=/radio/'; return; }
    $('liMsg').textContent = ''; open('login');
  }
  const oops = (e) => ({ 'auth/invalid-credential': 'That email and password don\u2019t match.', 'auth/wrong-password': 'That email and password don\u2019t match.', 'auth/user-not-found': 'No member with that email.', 'auth/invalid-email': 'That email doesn\u2019t look right.', 'auth/too-many-requests': 'Too many tries. Give it a few minutes.', 'auth/missing-email': 'Type your email first.' }[e && e.code] || 'Can\u2019t reach the member list right now.');
  $('liForm').onsubmit = async (e) => { e.preventDefault(); $('liMsg').textContent = 'Signing in\u2026'; try { await member(); await FB.u.signInWithEmailAndPassword(FB.auth, $('liEmail').value.trim(), $('liPw').value); $('liPw').value = ''; $('liMsg').textContent = ''; close('login'); A.say('You\u2019re in', 2500); if (afterIn) { const f = afterIn; afterIn = null; f(); } } catch (x) { $('liMsg').textContent = oops(x); } };
  $('liReset').onclick = async () => { $('liMsg').textContent = 'Sending\u2026'; try { await member(); await FB.u.sendPasswordResetEmail(FB.auth, $('liEmail').value.trim()); $('liMsg').textContent = 'Check your email on your phone, set a password, then sign in here.'; } catch (x) { $('liMsg').textContent = oops(x); } };
  let afterIn = null;
  const rec = (t) => { const n = HTRViz.credit(t.title, t.artist, t.artistId); return { id: t.id, songId: t.id, artistId: t.artistId || '', name: n.title || '', artist: n.artist || '', album: t.album || '', cover: t.cover || '', audio: t.audio || '', audioSrc: t.audio || '' }; };
  const has = (p, t) => { const r = rec(t); return (p.tracks || []).findIndex((x) => (x.songId ? x.songId === r.songId : x.name === r.name && x.artist === r.artist)); };
  async function save() {
    const t = A.track(); if (!t) return; close('tray'); let u; try { u = await member(); } catch (e) { return A.say('Can\u2019t reach the member list right now', 3000); }
    if (!u) { afterIn = save; if (TV) return signIn(); $('pkBody').textContent = ''; $('pkT').textContent = 'Save songs to your own playlists'; $('pkBody').append(el('p', { textContent: 'It\u2019s free. Sign in or join and you\u2019ll come right back here.' }), btn('Sign in or join HTR', signIn, 'gold')); return open('pick'); }
    await picker(t); open('pick');
  }
  async function picker(t) {
    const b = $('pkBody'); $('pkT').textContent = 'Save \u201c' + rec(t).name + '\u201d'; let ls; try { ls = await getLists(); } catch (e) { b.textContent = 'Can\u2019t get your playlists right now.'; return; } b.textContent = '';
    ls.forEach((p) => { const inn = has(p, t) >= 0, q = btn((inn ? '\u2713  ' : '+  ') + (p.title || 'Untitled'), async () => { q.disabled = true; try { const d = await FB.f.getDoc(FB.f.doc(FB.db, 'playlists', p.pid)); if (!d.exists()) throw 0; const cur = { tracks: (d.data().tracks || []).slice() }, i = has(cur, t); if (i >= 0) cur.tracks.splice(i, 1); else cur.tracks.push(rec(t)); await FB.f.updateDoc(FB.f.doc(FB.db, 'playlists', p.pid), { tracks: cur.tracks }); p.tracks = cur.tracks; A.say(i >= 0 ? 'Taken off ' + p.title : 'Saved to ' + p.title, 2500); close('pick'); mine(); } catch (e) { q.disabled = false; A.say('That didn\u2019t save. Try again.', 3000); } }, inn ? 'on' : ''); b.append(q); });
    const nm = el('input', { value: ls.length ? 'My HTR playlist ' + (ls.length + 1) : 'My HTR playlist', maxLength: 60 }); nm.setAttribute('aria-label', 'Playlist name');
    const mk = btn('Make it and save the song', async () => { mk.disabled = true; try { await FB.f.addDoc(FB.f.collection(FB.db, 'playlists'), { userId: FB.user.uid, userName: FB.name || 'Fan', title: nm.value.trim() || 'My HTR playlist', tracks: [rec(t)], createdAt: FB.f.serverTimestamp() }); lists = null; A.say('Saved to ' + (nm.value.trim() || 'My HTR playlist'), 2500); close('pick'); mine(); } catch (e) { mk.disabled = false; A.say('That didn\u2019t save. Try again.', 3000); } }, 'gold');
    b.append(el('h4', { textContent: 'New playlist' }), nm, mk);
  }
  // "My playlists" at the top of the menu
  async function mine() {
    const w = $('mine'); if (!w) return; const put = (k) => { const f = w.contains(document.activeElement); w.textContent = ''; k.forEach((x) => w.append(x)); if (f && w.querySelector('button')) w.querySelector('button').focus(); };
    if (!FB || !FB.user) return put([btn(TV ? 'Sign in to play and save your playlists' : 'Sign in or join to save playlists', () => { afterIn = null; signIn(); })]);
    let ls; try { ls = await getLists(); } catch (e) { return put([btn('Can\u2019t get your playlists. Try again', mine)]); }
    put(ls.filter((p) => (p.tracks || []).length).map((p) => btn((p.title || 'Untitled') + '  \u00b7  ' + p.tracks.length, () => A.go('playlist=' + encodeURIComponent(p.pid)), A.PL === p.pid ? 'on' : '')).concat([btn('Sign out' + (FB.name ? ' (' + FB.name + ')' : ''), async () => { await FB.u.signOut(FB.auth); lists = null; if (A.PL) A.radio(); })]));
  }
  // a saved playlist, matched back to today's catalog so a new master or cover shows up here too
  async function playlist(pid) {
    const u = await member(); if (!u) return null; const d = await FB.f.getDoc(FB.f.doc(FB.db, 'playlists', pid)); if (!d.exists()) return null; const p = d.data(), out = [];
    for (const x of p.tracks || []) { const a = x.artistId || (A.byName(x.artist) || {}).id; const l = a ? await A.catalog(a) : [], m = l.find((s) => (x.songId ? s.id === x.songId : s.title === x.name || s.id === x.id)); const src = x.audio || x.audioSrc; if (m) out.push(m); else if (src) out.push({ id: x.songId || String(x.id || ''), title: x.name, artist: x.artist, artistId: a || '', album: x.album || '', cover: x.cover || '', audio: src }); }
    return { name: p.title || 'My playlist', tracks: out };
  }

  // ---------- keys ----------
  function key(e) { // true = handled
    const k = e.key;
    if (vid) { if (k === 'Escape') endVideo(false); else if (TV && k === 'Enter') ytp && ytp.toggle(); else if (TV && /Arrow(Left|Right)/.test(k)) ytp && ytp.seek(k === 'ArrowRight' ? 10 : -10); else if (!TV) return true; if (TV) e.preventDefault(); return true; }
    if (!stack.length) return false; const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (k === 'Escape') { close(top()); return true; } if (typing && !/Arrow(Up|Down)/.test(k)) return true;
    if (top() === 'tray' && /Left|Right/.test(k)) { e.preventDefault(); const r = [...$('trayRow').children], i = r.indexOf(document.activeElement) + (k === 'ArrowRight' ? 1 : -1); if (r[i]) r[i].focus(); return true; } // the row can wrap; keep going to the next line
    if (/^Arrow/.test(k)) { e.preventDefault(); if (top() === 'tray' && /Up|Down/.test(k)) { if (!roam(k)) close('tray'); } else if (!roam(k) && top() === 'set' && k === 'ArrowRight') $('set').querySelector('[data-close]').focus(); } return true;
  }
  const back = () => endVideo(false) || (stack.length ? close(top()) : TV && small() ? (expand(), true) : TV && view() === 'full' ? (setView('viz'), true) : false);
  if (flag()) member().catch(() => {});
  return { applyMe: applyMe, view: view, small: small, setView: setView, lyricsOn: lyricsOn, open: open, close: close, top: top, key: key, back: back, draw: draw, mine: mine, member: member, playlist: playlist, poke: poke, bigArt: bigArt, tall: tall, videos: videos, playVideo: playVideo, meet: meet, mini: mini, shrink: shrink, expand: expand,
    busy: () => !!vid, tray: () => { draw(); open('tray'); }, media: (k) => { if (!vid) return false; if (k === 'pause') { if (ytp && ytp.p) ytp.p.pauseVideo(); else endVideo(false); } else if (ytp) { if (/next|prev/.test(k)) ytp.seek(k === 'next' ? 10 : -10); else ytp.toggle(); } return true; },
    setup: (looks, a) => { start = (looks && looks.start) || {}; arts = a || {}; } };
};
