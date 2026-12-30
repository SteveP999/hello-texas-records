/* Pick a take: a private-link page where someone hears a few versions of one song and picks a favorite. No sign-in.
   Pages are made in HTR Studio (Videos > Pick a Take); window.PICK = {title, artist, to, note, cover, takes:['a.mp3', ...]} */
(function () {
  var P = window.PICK, L = 'ABCDEFGHIJ'.split(''), root = document.getElementById('pick'), KEY = 'pick:' + location.pathname, cur = -1, best = -1, heard = {}, keep = true, want = false;
  var css = document.createElement('style');
  css.textContent = '#pick *{-webkit-tap-highlight-color:transparent}.pk-t{display:flex;flex-direction:column;gap:10px;margin:0 0 1.4rem}.pk{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:var(--dark-3);border:1px solid var(--border);border-radius:14px;padding:12px 14px;color:var(--cream);font:inherit;cursor:pointer}.pk.on{border-color:var(--rust-light);background:#2b2317}.pk b{font-family:"Bebas Neue",sans-serif;font-weight:400;font-size:1.5rem;letter-spacing:.05em;flex:1}.pk small{display:block;font-family:Barlow,sans-serif;font-size:.78rem;letter-spacing:0;color:var(--text-muted)}.pk .ic{width:46px;height:46px;border-radius:50%;background:var(--rust);color:#0d0c0b;display:flex;align-items:center;justify-content:center;font-size:1.05rem;flex:none}.pk .hz{font-size:1.7rem;color:#6d6253;background:none;border:0;padding:6px 8px;cursor:pointer;line-height:1}.pk .hz.on{color:#e0483c}'
    + '.pk-bar{height:26px;display:flex;align-items:center;cursor:pointer;flex:1}.pk-bar i{display:block;height:6px;border-radius:9px;width:100%;background:var(--dark-4);overflow:hidden}.pk-bar u{display:block;height:100%;width:0;background:var(--rust-light)}.pk-row{display:flex;align-items:center;gap:10px;font-size:.85rem;color:var(--text-muted);margin-bottom:.4rem}.pk-lnk{background:none;border:0;color:var(--rust-light);font:inherit;font-size:.9rem;text-decoration:underline;cursor:pointer;padding:6px 0}'
    + '.pk-send{width:100%;border:0;border-radius:12px;padding:16px;font-family:"Bebas Neue",sans-serif;font-size:1.35rem;letter-spacing:.06em;background:var(--rust);color:#0d0c0b;cursor:pointer;margin-top:10px}.pk-send:disabled{opacity:.4;cursor:default}#pick textarea{width:100%;min-height:84px;background:var(--dark-3);border:1px solid var(--border);border-radius:12px;color:var(--cream);font:inherit;font-size:1rem;padding:12px}.pk-note{text-align:center;color:#d8cdbd;line-height:1.5;margin-bottom:1.3rem;white-space:pre-line}.pk-ok{text-align:center;color:var(--rust-light);min-height:1.4em;margin-top:10px;line-height:1.45}.pk-cov{display:block;width:min(230px,60vw);aspect-ratio:1;object-fit:cover;border-radius:16px;margin:0 auto 1.2rem;border:1px solid var(--border)}';
  document.head.appendChild(css);
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, fmt = function (s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  if (P.cover) { var im = el('img', 'pk-cov'); im.src = P.cover; im.alt = ''; root.append(im); }
  var meta = el('div', 'htr-meta'); meta.append(el('div', 'htr-kicker', P.to ? 'Hey ' + P.to + ', pick your favorite' : 'Pick your favorite'), el('h1', '', P.title)); if (P.artist) meta.append(el('div', '', P.artist)); root.append(meta);
  if (P.note) root.append(el('p', 'pk-note', P.note));
  var list = el('div', 'pk-t'), rows = P.takes.map(function (src, i) {
    var r = el('div', 'pk'), ic = el('span', 'ic', '\u25B6'), n = el('b', '', 'Version ' + L[i]), sm = el('small', '', 'Tap to listen'), h = el('button', 'hz', '\u2665'), a = new Audio();
    r.setAttribute('role', 'button'); r.tabIndex = 0; h.setAttribute('aria-label', 'Version ' + L[i] + ' is my favorite'); n.append(sm); r.append(ic, n, h); list.append(r); a.preload = 'metadata'; a.src = src;
    r.onclick = function () { play(i); }; r.onkeydown = function (e) { if (e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); play(i); } };
    h.onclick = function (e) { e.stopPropagation(); best = best === i ? -1 : i; save(); draw(); };
    a.onended = function () { want = false; draw(); }; a.onplay = a.onpause = draw; a.onloadedmetadata = draw; a.onerror = function () { sm.textContent = 'This one won\u2019t load. Check your connection and refresh.'; };
    a.ontimeupdate = function () { if (i !== cur) return; fill.style.width = (a.duration ? a.currentTime / a.duration * 100 : 0) + '%'; now.textContent = fmt(a.currentTime); if (a.currentTime > 8) heard[i] = 1; };
    return { r: r, ic: ic, sm: sm, h: h, a: a };
  });
  var bar = el('div', 'pk-bar'), tr = el('i'), fill = el('u'), now = el('span', '', '0:00'), len = el('span', '', ''), line = el('div', 'pk-row'); tr.append(fill); bar.append(tr); line.append(now, bar, len);
  bar.onclick = function (e) { if (cur < 0) return; var q = bar.getBoundingClientRect(), a = rows[cur].a; if (a.duration) a.currentTime = (e.clientX - q.left) / q.width * a.duration; };
  var opts = el('div', 'pk-row'), kb = el('button', 'pk-lnk'), top = el('button', 'pk-lnk', 'Back to the start'); kb.onclick = function () { keep = !keep; draw(); }; top.onclick = function () { if (cur >= 0) rows[cur].a.currentTime = 0; }; opts.append(kb, el('span', '', ''), top); opts.style.justifyContent = 'space-between'; opts.style.marginBottom = '1.2rem';
  var tx = el('textarea'); tx.placeholder = 'Anything you liked or didn\u2019t? (optional)'; tx.oninput = save;
  var send = el('button', 'pk-send'), ok = el('div', 'pk-ok'); root.append(list, line, opts, tx, send, ok);
  function play(i) {
    var a = rows[i].a; if (i === cur) { if (a.paused) { want = true; a.play().catch(bad); } else { want = false; a.pause(); } return; }
    var t = 0; if (cur >= 0) { var o = rows[cur].a; if (keep) t = o.currentTime; o.pause(); }
    cur = i; want = true; var go = function () { try { a.currentTime = a.duration && t > a.duration - 2 ? 0 : t; } catch (e) { } };
    if (a.readyState) go(); else a.addEventListener('loadedmetadata', go, { once: true }); a.play().catch(bad); draw();
  }
  function bad(e) { if (e && e.name === 'AbortError') return; want = false; draw(); ok.textContent = 'That one didn\u2019t start. Tap it again.'; }
  function draw() {
    rows.forEach(function (q, i) { var on = i === cur; q.r.classList.toggle('on', on); q.ic.textContent = on && !q.a.paused ? '\u275A\u275A' : '\u25B6'; q.h.classList.toggle('on', i === best); q.sm.textContent = i === best ? 'Your favorite' : on && !q.a.paused ? 'Playing' : q.sm.textContent.indexOf('won\u2019t') > 0 ? q.sm.textContent : heard[i] ? 'Listened' : 'Tap to listen'; });
    len.textContent = cur >= 0 ? fmt(rows[cur].a.duration) : ''; kb.textContent = keep ? 'Switching keeps your place' : 'Switching starts over'; send.disabled = best < 0; send.textContent = best < 0 ? 'Tap the heart on your favorite' : 'Send my pick: Version ' + L[best];
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify([best, tx.value])); } catch (e) { } }
  send.onclick = function () {
    var m = 'My pick for "' + P.title + '": Version ' + L[best] + (tx.value.trim() ? '. ' + tx.value.trim() : '');
    var copy = function () { (navigator.clipboard ? navigator.clipboard.writeText(m) : Promise.reject()).then(function () { ok.textContent = 'Copied. Go back to the text I sent you and paste it as your reply.'; }).catch(function () { ok.textContent = 'Reply to my text with: ' + m; }); };
    if (navigator.share && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) navigator.share({ text: m }).then(function () { ok.textContent = 'Got it. Thank you!'; }).catch(function (e) { if (e.name !== 'AbortError') copy(); }); else copy();
  };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) { if (rows[s[0]]) best = s[0]; tx.value = s[1] || ''; } } catch (e) { }
  draw(); window.__pick = { rows: rows, play: play, get cur() { return cur; } };
})();
