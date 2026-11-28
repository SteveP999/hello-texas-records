/*!
 * The Naughty List checker  ·  Hello, Christmas listening room easter egg
 * Hello Texas Records · NightStrike, "The Naughty List" (Dec 15)
 *
 * Visitor types a name, gets Naughty / Nice / Under Review plus a one-liner.
 * Same name always gets the same answer (it's a hash, not a coin flip).
 *
 * No dependencies. Namespaced (window.HTRNaughtyList, CSS "htrn-").
 */
(function (global) {
  'use strict';
  if (global.HTRNaughtyList) return;

  var LINES = {
    nice: [
      'Nice. Barely. Santa had to squint, but you’re in.',
      'Nice. You return your shopping cart. That’s basically sainthood these days.',
      'Nice. Not exciting, but nice. Like a good casserole.',
      'Nice. Santa says keep doing whatever it is you’re doing. He doesn’t know what it is either.',
      'Nice. You said thank you to a drive-thru speaker. It counted.',
      'Nice. Squeaky clean. Kind of suspicious, honestly.',
      'Nice. The elves voted. It wasn’t close. (One elf abstained. He’s like that.)',
      'Nice. You get the good stocking stuffers this year. Not socks. Okay, some socks.',
      'Nice. You let somebody merge in traffic. Santa saw. Santa always sees.',
      'Nice. Gold star. Don’t let it go to your head.',
      'Nice. You texted back within a day. Do you know how rare that is?',
      'Nice. Your file is so boring the elves fell asleep reading it. Congratulations.',
      'Nice. You’re on the easy delivery route. No dogs, short driveway.',
      'Nice. Turns out being decent still works. Who knew.'
    ],
    naughty: [
      'Naughty. You know what you did. (Santa does too. He kept receipts.)',
      'Naughty. Reply-all. Twice. In one week.',
      'Naughty. Coal’s on back order, so you’re getting a strongly worded note.',
      'Naughty. You said “we should hang out” and then never did. Santa noticed.',
      'Naughty. Not evil. Just a lot. In a fun way. Mostly.',
      'Naughty. You ate the last one and put the empty box back. What the hell.',
      'Naughty. The elves filed a complaint. It’s laminated.',
      'Naughty. You “borrowed” a pen in 2019. It’s still in your car.',
      'Naughty. Santa’s not mad. He’s disappointed. Which is worse.',
      'Naughty. Every song you skipped halfway through is on file. Every one.',
      'Naughty. Rudolph won’t even look at you.',
      'Naughty. You left the whole group chat on read. Bold move.',
      'Naughty. Honestly? Own it. Put on The Naughty List and turn it up.',
      'Naughty. You regifted a regift. That’s two strikes at the North Pole.',
      'Naughty. Santa’s not saying no presents. He’s saying “we’ll see.”'
    ],
    review: [
      'Under review. Santa’s waiting on one more character reference.',
      'Under review. Your file got wet. The elves are on it with a hair dryer.',
      'Under review. Too close to call. Elf lawyers are involved. Tiny briefcases.',
      'Under review. Nice on paper, naughty in practice. Santa’s thinking about it.',
      'Under review. The system crashed when it saw your name. Crapola.',
      'Under review. You’ve got till the 24th to tip the scales. Do something nice. Fast.',
      'Under review. Both lists claimed you. Custody hearing’s Tuesday.',
      'Under review. Mrs. Claus is the deciding vote, and she hasn’t had her coffee.'
    ]
  };

  // Hand-picked answers for a few names (keys are lowercase, punctuation stripped).
  var SPECIAL = {
    'santa': ['review', 'Under review. Santa checked himself. Twice. Still can’t decide.'],
    'santa claus': ['review', 'Under review. Santa checked himself. Twice. Still can’t decide.'],
    'mrs claus': ['nice', 'Nice. Obviously. She runs the place. Santa just drives.'],
    'rudolph': ['nice', 'Nice. Glowing review. Literally.'],
    'nightstrike': ['naughty', 'Naughty. Come on. They wrote the song.'],
    'vanta': ['naughty', 'Naughty. Batteries not included. Attitude very much included.'],
    'hello texas': ['naughty', 'Naughty. Sixty Christmas songs in one month. Festive? Sure. Excessive? Also yes.'],
    'hello texas records': ['review', 'Under review. Twenty-five days of Christmas music. The elves are still listening.'],
    'htr': ['review', 'Under review. Twenty-five days of Christmas music. The elves are still listening.']
  };

  var LABELS = { nice: 'Nice', naughty: 'Naughty', review: 'Under review' };

  var CSS = [
    '.htrn-card{--htrn-gold:#e8b04b;--htrn-cream:#f3e6cf;--htrn-ink:#1b1410;--htrn-panel:#211813;--htrn-line:rgba(243,230,207,.28);',
    '--htrn-nice:#9cc48a;--htrn-naughty:#e0634c;--htrn-review:#e8b04b;',
    'box-sizing:border-box;width:100%;max-width:440px;padding:22px;border-radius:18px;background:var(--htrn-panel);color:var(--htrn-cream);border:1px solid var(--htrn-line);font-family:inherit;text-align:left}',
    '.htrn-card *{box-sizing:border-box}',
    '.htrn-eyebrow{margin:0;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--htrn-gold)}',
    '.htrn-title{margin:4px 0 4px;font-family:var(--htr-display-font,Georgia,"Times New Roman",serif);font-weight:400;font-size:28px;line-height:1.1}',
    '.htrn-sub{margin:0 0 16px;font-size:14px;opacity:.8}',
    '.htrn-form{display:flex;gap:8px;flex-wrap:wrap}',
    '.htrn-input{flex:1 1 180px;min-width:0;font:inherit;font-size:16px;padding:10px 14px;border-radius:999px;border:1px solid var(--htrn-line);background:rgba(0,0,0,.35);color:var(--htrn-cream)}',
    '.htrn-input::placeholder{color:rgba(243,230,207,.5)}',
    '.htrn-input:focus-visible{outline:2px solid var(--htrn-gold);outline-offset:1px}',
    '.htrn-btn{font:inherit;font-size:15px;padding:10px 18px;border-radius:999px;border:1px solid var(--htrn-gold);background:var(--htrn-gold);color:var(--htrn-ink);cursor:pointer;white-space:nowrap}',
    '.htrn-btn:focus-visible{outline:2px solid var(--htrn-cream);outline-offset:2px}',
    '.htrn-btn.htrn-ghost{background:transparent;color:var(--htrn-cream);border-color:var(--htrn-line)}',
    '.htrn-result{margin-top:18px;min-height:20px}',
    '.htrn-result[hidden]{display:none}',
    '.htrn-name{margin:0 0 8px;font-size:13px;opacity:.75;overflow-wrap:anywhere}',
    '.htrn-stamp{display:inline-block;padding:4px 14px;border:3px double currentColor;border-radius:6px;font-family:var(--htr-display-font,Georgia,"Times New Roman",serif);font-size:26px;letter-spacing:.06em;text-transform:uppercase;transform:rotate(-4deg)}',
    '.htrn-stamp.htrn-thud{animation:htrn-thud .35s cubic-bezier(.2,1.6,.4,1)}',
    '@keyframes htrn-thud{from{transform:rotate(-14deg) scale(2.2);opacity:0}to{transform:rotate(-4deg) scale(1);opacity:1}}',
    '.htrn-v-nice{color:var(--htrn-nice)}.htrn-v-naughty{color:var(--htrn-naughty)}.htrn-v-review{color:var(--htrn-review)}',
    '.htrn-line{margin:14px 0 0;font-size:16px;line-height:1.45}',
    '.htrn-twice{margin:8px 0 0;font-size:12px;font-style:italic;opacity:.65}',
    '.htrn-twice[hidden]{display:none}',
    '.htrn-song{margin-top:14px}',
    '.htrn-song[hidden]{display:none}',
    '.htrn-checking{font-size:14px;opacity:.75}',
    '.htrn-overlay{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:16px;background:rgba(10,7,5,.72)}',
    '.htrn-overlay .htrn-card{position:relative;box-shadow:0 18px 50px rgba(0,0,0,.6)}',
    '.htrn-x{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:1px solid var(--htrn-line);background:transparent;color:var(--htrn-cream);font-size:18px;line-height:1;cursor:pointer}',
    '@media (prefers-reduced-motion:reduce){.htrn-card *{animation:none!important}}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('htrn-styles')) return;
    var st = document.createElement('style');
    st.id = 'htrn-styles';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function normalize(s) {
    s = String(s == null ? '' : s);
    if (s.normalize) s = s.normalize('NFKD').replace(/[̀-ͯ]/g, '');
    return s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function hash(str) { // FNV-1a, 32-bit
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  // Pure function: same name in, same answer out.
  function check(name, extraSpecial) {
    var raw = String(name == null ? '' : name).trim();
    var key = normalize(raw);
    if (!key) return { error: 'Type a name. Santa can’t check a blank. Well, he can, but it’s a weird look.' };
    if (raw.length > 60) return { error: 'That’s not a name, that’s a paragraph. First name’s fine.' };
    var special = (extraSpecial && extraSpecial[key]) || SPECIAL[key];
    if (special) return { key: key, verdict: special[0], label: LABELS[special[0]], line: special[1] };
    var bucket = hash(key) % 100;
    var verdict = bucket < 42 ? 'nice' : bucket < 84 ? 'naughty' : 'review';
    var pool = LINES[verdict];
    var line = pool[hash(key + '|line') % pool.length];
    return { key: key, verdict: verdict, label: LABELS[verdict], line: line };
  }

  function createCard(opts) {
    opts = opts || {};
    injectCSS();
    var checked = {};
    var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var uid = 'htrn-' + Math.random().toString(36).slice(2, 8);

    var card = document.createElement('section');
    card.className = 'htrn-card';
    card.setAttribute('aria-labelledby', uid + '-t');
    card.innerHTML =
      '<p class="htrn-eyebrow">NightStrike presents</p>' +
      '<h2 class="htrn-title" id="' + uid + '-t">The Naughty List</h2>' +
      '<p class="htrn-sub">Santa’s list leaked. Type a name and find out where they landed.</p>' +
      '<form class="htrn-form" novalidate>' +
      '<label for="' + uid + '-in" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Name to check</label>' +
      '<input class="htrn-input" id="' + uid + '-in" type="text" maxlength="80" autocomplete="off" placeholder="Whose name are we checking?">' +
      '<button class="htrn-btn" type="submit">Check the list</button>' +
      '</form>' +
      '<div class="htrn-result" aria-live="polite" hidden></div>';

    var form = card.querySelector('form');
    var input = card.querySelector('input');
    var out = card.querySelector('.htrn-result');

    function render(res, who) {
      out.hidden = false;
      out.innerHTML = '';
      if (res.error) {
        var e = document.createElement('p');
        e.className = 'htrn-line';
        e.textContent = res.error;
        out.appendChild(e);
        return;
      }
      var n = document.createElement('p');
      n.className = 'htrn-name';
      n.textContent = 'Checked: ' + who;
      var stamp = document.createElement('span');
      stamp.className = 'htrn-stamp htrn-v-' + res.verdict + (reduce ? '' : ' htrn-thud');
      stamp.textContent = res.label;
      var line = document.createElement('p');
      line.className = 'htrn-line';
      line.textContent = res.line;
      var twice = document.createElement('p');
      twice.className = 'htrn-twice';
      twice.textContent = 'Checked it twice. Same answer.';
      twice.hidden = !checked[res.key];
      checked[res.key] = true;
      out.appendChild(n);
      out.appendChild(stamp);
      out.appendChild(line);
      out.appendChild(twice);
      if (typeof opts.onPlaySong === 'function') {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'htrn-btn htrn-ghost htrn-song';
        b.textContent = opts.songLabel || 'Play The Naughty List · NightStrike';
        b.addEventListener('click', function () { opts.onPlaySong(res.verdict); });
        out.appendChild(b);
      }
      if (typeof opts.onVerdict === 'function') opts.onVerdict(res);
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var who = input.value.trim();
      var res = check(who, opts.special);
      if (res.error || reduce) { render(res, who); return; }
      out.hidden = false;
      out.innerHTML = '<p class="htrn-checking">Checking the list…</p>';
      setTimeout(function () { render(res, who); }, 650);
    });

    return card;
  }

  var api = {
    check: check,
    // Put the checker inline inside an element on your page.
    mount: function (target, opts) {
      var el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el) { console.warn('[HTRNaughtyList] target not found:', target); return null; }
      var card = createCard(opts);
      el.appendChild(card);
      return card;
    },
    // Or pop it up as a modal (e.g. from a hidden button in the room).
    open: function (opts) {
      var prev = document.activeElement;
      var overlay = document.createElement('div');
      overlay.className = 'htrn-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      var card = createCard(opts);
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'htrn-x';
      x.setAttribute('aria-label', 'Close');
      x.textContent = '×';
      card.appendChild(x);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      function close() {
        overlay.remove();
        document.removeEventListener('keydown', onKey);
        if (prev && prev.focus) prev.focus();
      }
      function onKey(e) { if (e.key === 'Escape') close(); }
      x.addEventListener('click', close);
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
      document.addEventListener('keydown', onKey);
      card.querySelector('input').focus();
      return { close: close };
    }
  };

  global.HTRNaughtyList = api;
})(window);
