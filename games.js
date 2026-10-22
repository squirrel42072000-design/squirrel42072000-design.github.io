/* games.js — Rootling calm games (v21, Daniel 2026-10-22).
 *
 * A Play hub and six short games you play WITH your pet, on the
 * Activities tab (#games-card / #games-root). Design: GAMES-DESIGN.md.
 * Daniel's four-game spec + roadmap starter are the design core;
 * MASTER-SPEC's research laws govern where they conflict (the
 * reconciliations are logged in GAMES-DESIGN.md §5):
 *   - cards carry the game name + a plain line, never a condition label;
 *   - no pop-ups of any kind — praise lives in the pet speech line;
 *   - the pet is present in every game (the app's real painting, a
 *     fresh node — the Home element is never moved);
 *   - no countdowns, no performance scores, no fail states, nothing
 *     is ever lost; stopping is always a complete answer;
 *   - breathing games are calm play, never therapy: breathe along
 *     only if it feels good, stop any time, 911 line on screen.
 *
 * Data: one on-device store, 'rootling-games-v1' (registered in
 * accounts.js APP_KEYS, app.js MODULE_STORE_KEYS / ALL_KEYS /
 * AREA_KEYS): garden keepsakes, per-game play counts, and an XP
 * receipt ledger so a finished round pays its 5 growth points once.
 * Zero network. This module never touches another lane's files or
 * state; growth goes through RootlingApp.addExperience only.
 */
(function (root) {
  'use strict';
  var STORE_KEY = 'rootling-games-v1';
  var XP_PER_ROUND = 5;

  /* Featured mapping (GAMES-DESIGN.md §1): support styles the user
   * picked (state.profile / state.profiles) and "Things you live
   * with" topics (state.topics) only change the ORDER of the cards.
   * Every game is always listed and always playable. */
  var GAMES = [
    { id: 'balloon', name: 'Breathing Balloon',
      line: 'Breathe slow with a soft balloon. You hold, it grows. You let go, it shrinks.',
      styles: ['lowdemand', 'grounding'], topics: ['anxiety', 'copd', 'asthma'] },
    { id: 'hunt', name: 'The Grounding Hunt',
      line: 'Find soft, calm things hiding in a garden picture.',
      styles: ['calm', 'grounding', 'lowdemand'], topics: ['autism', 'anxiety'] },
    { id: 'sorting', name: 'Sorting Stones',
      line: 'Sort colored stones into the right baskets, at your own pace.',
      styles: ['focus'], topics: ['adhd'] },
    { id: 'pattern', name: 'Pattern Maker',
      line: 'Copy the pattern your pet makes, or make your own.',
      styles: ['calm'], topics: ['autism'] },
    { id: 'garden', name: 'The Gentle Garden',
      line: 'One tap of water grows a flower. Your flowers stay.',
      styles: ['lowdemand'], topics: ['lowmood', 'depression'] },
    { id: 'pinwheel', name: 'Pinwheel Breath',
      line: 'Hold the button and breathe out slow. The pinwheel turns.',
      styles: ['lowdemand'], topics: ['copd', 'asthma'] }
  ];
  function gameById(id) { for (var i = 0; i < GAMES.length; i++) if (GAMES[i].id === id) return GAMES[i]; return null; }

  /* ================= store ================= */
  function blankStore() { return { v: 1, garden: { flowers: 0 }, plays: {}, ledger: {} }; }
  function readStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blankStore();
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || d.v !== 1 || !d.garden || typeof d.garden.flowers !== 'number'
        || !d.plays || typeof d.plays !== 'object' || !d.ledger || typeof d.ledger !== 'object') return blankStore();
      return d;
    } catch (e) { return blankStore(); }
  }
  function writeStore(s) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* private mode: play still works */ } }

  /* Award a round's growth points exactly once per receipt id. */
  function award(receiptId, gameId) {
    var s = readStore();
    if (s.ledger[receiptId]) return false;
    var added = 0;
    try {
      if (root.RootlingApp && root.RootlingApp.addExperience) {
        var res = root.RootlingApp.addExperience(XP_PER_ROUND, 'calm games ' + gameId);
        if (res && typeof res.added === 'number') added = res.added;
      }
    } catch (e) { /* growth is a bonus; the game is never held hostage */ }
    s = readStore();
    s.ledger[receiptId] = { xp: added, game: gameId, at: new Date().toISOString() };
    var ids = Object.keys(s.ledger);
    if (ids.length > 200) { ids.slice(0, ids.length - 200).forEach(function (k) { delete s.ledger[k]; }); }
    writeStore(s);
    return true;
  }
  function countPlay(gameId) {
    var s = readStore();
    s.plays[gameId] = (s.plays[gameId] || 0) + 1;
    writeStore(s);
  }

  /* ================= pet + calm ================= */
  function petInfo() {
    try {
      var h = root.RootlingPlaygroundHost;
      if (h && h.activePet) { var p = h.activePet(); if (p && p.name) return p; }
    } catch (e) { /* fall through */ }
    try {
      var st = root.RootlingApp && root.RootlingApp.getState ? root.RootlingApp.getState() : null;
      if (st && st.petName) return { id: 'main-pet', name: st.petName };
    } catch (e) { /* fall through */ }
    return { id: 'pet', name: 'Your pet' };
  }
  function still() {
    try { if (document.documentElement.classList.contains('calm-motion')) return true; } catch (e) { /* ignore */ }
    try { if (document.body && document.body.classList.contains('calm')) return true; } catch (e) { /* ignore */ }
    try { var st = root.RootlingApp.getState(); if (st && st.calmMode) return true; } catch (e) { /* ignore */ }
    try { if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) { /* ignore */ }
    return false;
  }
  /* A fresh pet node for a game view: the Playground host's renderer
   * (the exact painting Home shows), else a fresh img with Home's src.
   * The Home element itself is never moved or changed. */
  function petNode(cheer) {
    var node = null;
    try {
      var h = root.RootlingPlaygroundHost;
      if (h && h.renderPet) node = h.renderPet(petInfo(), {});
    } catch (e) { node = null; }
    if (!node || !(node instanceof Node)) {
      var img = document.createElement('img');
      img.className = 'games-pet-img';
      var home = document.getElementById('pet-img');
      img.src = (home && home.getAttribute('src')) || 'assets/sprout-placeholder.svg';
      img.alt = petInfo().name;
      node = img;
    }
    if (cheer && !still()) node.classList.add('games-pet-cheer');
    return node;
  }

  /* ================= small DOM helpers ================= */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(label, cls, onClick) {
    var b = el('button', cls || 'btn btn-soft', label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function sessionId() { return Date.now() + '-' + Math.floor(Math.random() * 1e6); }

  /* ================= module state ================= */
  var rootEl = null;
  var view = 'hub';           /* 'hub' or a game id */
  var timers = [];            /* every timeout/interval a game runs */
  var sayEl = null;           /* the live pet speech line of the open game */
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function every(fn, ms) { var t = setInterval(fn, ms); timers.push(t); return t; }
  function stopTimers() { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = []; }
  function say(text) { if (sayEl) sayEl.textContent = text; }

  function featuredIds() {
    var ids = [];
    try {
      var st = root.RootlingApp && root.RootlingApp.getState ? root.RootlingApp.getState() : null;
      if (!st) return ids;
      var styles = [];
      if (Array.isArray(st.profiles)) styles = styles.concat(st.profiles);
      if (st.profile) styles.push(st.profile);
      var topics = Array.isArray(st.topics) ? st.topics : [];
      GAMES.forEach(function (g) {
        var hit = g.styles.some(function (s) { return styles.indexOf(s) !== -1; })
          || g.topics.some(function (t) { return topics.indexOf(t) !== -1; });
        if (hit) ids.push(g.id);
      });
    } catch (e) { /* featuring is a nicety, never a blocker */ }
    return ids;
  }

  /* ================= chrome ================= */
  function goHome() {
    stopTimers(); view = 'hub'; renderHub();
    var tab = document.querySelector('[data-nav-view="home"]');
    if (tab) { tab.click(); return; }
    try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
  }
  function backRow(toHub) {
    var row = el('div', 'choice-row games-navrow');
    row.appendChild(btn('Back to Rootling', 'btn btn-soft', toHub ? renderHub : goHome));
    return row;
  }
  function gameShell(game, introLines) {
    stopTimers();
    rootEl.textContent = '';
    var wrap = el('div', 'games-wrap');
    wrap.appendChild(backRow(true));
    var h = el('h4', 'games-game-title', game.name);
    h.tabIndex = -1;
    wrap.appendChild(h);
    var petRow = el('div', 'games-pet');
    var petBox = el('div', 'games-pet-box');
    petBox.appendChild(petNode(false));
    petRow.appendChild(petBox);
    var sayBox = el('div', 'games-say-box');
    sayEl = el('p', 'pet-speech games-say', petInfo().name + ' is here with you.');
    sayBox.appendChild(sayEl);
    petRow.appendChild(sayBox);
    wrap.appendChild(petRow);
    (introLines || []).forEach(function (t) { wrap.appendChild(el('p', 'q games-intro', t)); });
    var body = el('div', 'games-body');
    wrap.appendChild(body);
    wrap.appendChild(backRow(true));
    rootEl.appendChild(wrap);
    try { h.focus(); } catch (e) { /* ignore */ }
    return { body: body, petBox: petBox };
  }
  function cheer(petBox) {
    if (!petBox) return;
    petBox.textContent = '';
    petBox.appendChild(petNode(true));
  }

  /* ================= hub ================= */
  function renderHub() {
    if (!rootEl) return;
    stopTimers(); view = 'hub'; sayEl = null;
    rootEl.textContent = '';
    var wrap = el('div', 'games-wrap');
    wrap.appendChild(el('h4', 'games-hub-title', 'Choose a game'));
    wrap.appendChild(el('p', 'q', 'Short, calm games you play with your pet. Nothing counts down. Nothing is lost. Stop any time.'));
    var feat = featuredIds();
    var ordered = GAMES.slice().sort(function (a, b) {
      return (feat.indexOf(b.id) !== -1) - (feat.indexOf(a.id) !== -1);
    });
    var grid = el('div', 'games-cards');
    ordered.forEach(function (g) {
      var card = el('div', 'games-card');
      if (feat.indexOf(g.id) !== -1) card.appendChild(el('span', 'games-chip', 'Picked for you'));
      card.appendChild(el('h5', 'games-card-name', g.name));
      card.appendChild(el('p', 'games-card-line', g.line));
      card.appendChild(btn('Play', 'btn btn-primary games-play-btn', function () { openGame(g.id); }));
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
    var s = readStore();
    if (s.garden.flowers > 0) wrap.appendChild(el('p', 'fineprint games-keepsake', 'Your garden has ' + s.garden.flowers + (s.garden.flowers === 1 ? ' flower' : ' flowers') + '. They stay.'));
    wrap.appendChild(backRow(false));
    rootEl.appendChild(wrap);
  }

  function openGame(id) {
    if (!gameById(id) || !rootEl) return;
    view = id;
    countPlay(id);
    if (id === 'balloon') openBalloon();
    else if (id === 'hunt') openHunt();
    else if (id === 'sorting') openSorting();
    else if (id === 'pattern') openPattern();
    else if (id === 'garden') openGarden();
    else if (id === 'pinwheel') openPinwheel();
  }

  /* ================= Breathing Balloon =================
   * Daniel's mechanic (Update 1): HOLD to breathe in (4s), RELEASE
   * to breathe out (6s). Hands-free toggle = his starter code's
   * auto-cycle. Calm play, never therapy; stop is always on screen. */
  var BREATH_MS = { in: 4000, out: 6000 };
  var balloonState = null;
  function openBalloon() {
    var game = gameById('balloon');
    var shell = gameShell(game, [
      'This is a calm game. It is not breathing therapy.',
      'Breathe with the balloon only if it feels good. You can just watch it move.',
      'If breathing feels hard, stop and rest. If you cannot catch your breath, call 911.'
    ]);
    var body = shell.body;
    balloonState = { phase: 'rest', rounds: 0, session: sessionId(), leading: false, running: false, holding: false };
    var text = el('p', 'games-big-line', 'The balloon is resting.');
    text.setAttribute('role', 'status'); text.setAttribute('aria-live', 'polite');
    body.appendChild(text);
    var circle = el('div', 'games-balloon');
    circle.setAttribute('aria-hidden', 'true');
    body.appendChild(circle);
    var count = el('p', 'fineprint', '');
    body.appendChild(count);
    var holdBtn = btn('Hold to breathe in', 'btn btn-primary games-big-btn');
    body.appendChild(holdBtn);
    var leadRow = el('div', 'choice-row');
    var leadBtn = btn('Let my pet lead (hands-free)', 'btn btn-soft');
    var stopBtn = btn('Stop', 'btn btn-soft');
    leadRow.appendChild(leadBtn); leadRow.appendChild(stopBtn);
    body.appendChild(leadRow);
    var leadControls = el('div', 'choice-row');
    leadControls.hidden = true;
    var startBtn = btn('Start', 'btn btn-primary');
    var leadStopBtn = btn('Stop', 'btn btn-soft');
    leadControls.appendChild(startBtn); leadControls.appendChild(leadStopBtn);
    body.appendChild(leadControls);

    function setCircle(grow, ms) {
      circle.style.transition = still() ? 'none' : 'transform ' + ms + 'ms linear';
      circle.style.transform = grow ? 'scale(2.1)' : 'scale(1)';
    }
    function finishOut() {
      if (!balloonState || view !== 'balloon') return;
      balloonState.phase = 'rest'; balloonState.running = false;
      balloonState.rounds++;
      count.textContent = balloonState.rounds === 1 ? 'You and your pet did 1 slow breath.' : 'You and your pet did ' + balloonState.rounds + ' slow breaths.';
      text.textContent = 'That was one slow breath. Rest, or hold again when you are ready.';
      say('Good. Slow and easy. We can rest now, or do one more.');
      award('balloon:' + balloonState.session, 'balloon');
      cheer(shell.petBox);
      if (balloonState.leading && balloonState.running_was) startCycle();
    }
    function startOut() {
      if (!balloonState) return;
      balloonState.phase = 'out'; balloonState.holding = false;
      text.textContent = 'Breathe out… let the air go slow.';
      setCircle(false, BREATH_MS.out);
      later(finishOut, still() ? 60 : BREATH_MS.out);
    }
    function startIn() {
      if (!balloonState) return;
      stopTimers();
      balloonState.phase = 'in'; balloonState.holding = true; balloonState.running = true;
      text.textContent = 'Breathe in… slow and soft.';
      setCircle(true, BREATH_MS.in);
      later(function () {
        if (balloonState && balloonState.phase === 'in') text.textContent = 'The balloon is full. Let go when you are ready.';
      }, still() ? 60 : BREATH_MS.in);
    }
    function startCycle() {
      if (!balloonState) return;
      balloonState.running_was = true;
      startIn();
      later(function () { if (balloonState && balloonState.phase === 'in') startOut(); }, still() ? 80 : BREATH_MS.in);
    }
    function fullStop() {
      stopTimers();
      if (!balloonState) return;
      balloonState.phase = 'rest'; balloonState.running = false; balloonState.running_was = false; balloonState.holding = false;
      circle.style.transition = 'none'; circle.style.transform = 'scale(1)';
      text.textContent = 'Stopped. You can rest now.';
      say('We stopped. Resting is always fine.');
    }
    holdBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!balloonState.leading) startIn(); });
    holdBtn.addEventListener('pointerup', function () { if (balloonState && balloonState.phase === 'in') startOut(); });
    holdBtn.addEventListener('pointerleave', function () { if (balloonState && balloonState.holding && balloonState.phase === 'in') startOut(); });
    holdBtn.addEventListener('pointercancel', function () { if (balloonState && balloonState.phase === 'in') startOut(); });
    holdBtn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !balloonState.leading) startIn(); });
    holdBtn.addEventListener('keyup', function (e) { if ((e.key === ' ' || e.key === 'Enter') && balloonState && balloonState.phase === 'in') startOut(); });
    leadBtn.addEventListener('click', function () {
      if (!balloonState) return;
      fullStop();
      balloonState.leading = !balloonState.leading;
      holdBtn.hidden = balloonState.leading;
      leadControls.hidden = !balloonState.leading;
      leadBtn.textContent = balloonState.leading ? 'I will hold the button myself' : 'Let my pet lead (hands-free)';
      text.textContent = balloonState.leading ? 'Your pet will lead. Press Start when you are ready.' : 'The balloon is resting.';
    });
    startBtn.addEventListener('click', function () { if (balloonState && balloonState.leading) { stopTimers(); startCycle(); } });
    leadStopBtn.addEventListener('click', fullStop);
    stopBtn.addEventListener('click', fullStop);
    say('We breathe together here. Only if it feels good.');
    balloonStateApi = balloonState;
  }
  var balloonStateApi = null;

  /* ================= The Grounding Hunt =================
   * Find soft things your pet asks for. No wrong answers, no pace.
   * Visual responses only — the app promises "no sound" in Settings
   * (GAMES-DESIGN.md §5.8). The clinical name never appears. */
  var HUNT_KINDS = [
    { key: 'blue-leaf', emoji: '🍃', label: 'blue leaf', plural: 'blue leaves', dot: '#5b84ae' },
    { key: 'green-leaf', emoji: '🍃', label: 'green leaf', plural: 'green leaves', dot: '#7fb069' },
    { key: 'soft-cloud', emoji: '☁️', label: 'soft cloud', plural: 'soft clouds', dot: '#c9d4ce' },
    { key: 'red-berry', emoji: '🍓', label: 'red berry', plural: 'red berries', dot: '#c65b4e' },
    { key: 'yellow-star', emoji: '⭐', label: 'yellow star', plural: 'yellow stars', dot: '#d9a441' },
    { key: 'smooth-stone', emoji: '🪨', label: 'smooth stone', plural: 'smooth stones', dot: '#8d99a0' },
    { key: 'pink-shell', emoji: '🐚', label: 'pink shell', plural: 'pink shells', dot: '#e3a7bf' },
    { key: 'pink-flower', emoji: '🌸', label: 'pink flower', plural: 'pink flowers', dot: '#e3a7bf' }
  ];
  var SOFT_WORDS = ['Soft.', 'There it is.', 'Calm and quiet.', 'Good noticing.'];
  var huntState = null;
  function openHunt() {
    var game = gameById('hunt');
    var shell = gameShell(game, ['Look around the garden picture. Your pet asks for a few soft things. Tap the ones you find.']);
    var body = shell.body;
    huntState = { asksDone: 0, session: sessionId(), target: null, need: 0, found: 0, wordAt: 0 };
    var ask = el('p', 'games-big-line', '');
    ask.setAttribute('role', 'status'); ask.setAttribute('aria-live', 'polite');
    body.appendChild(ask);
    var grid = el('div', 'games-items');
    body.appendChild(grid);
    var row = el('div', 'choice-row');
    var newBtn = btn('New hunt', 'btn btn-soft');
    var doneBtn = btn('I am done', 'btn btn-soft');
    row.appendChild(newBtn); row.appendChild(doneBtn);
    body.appendChild(row);

    function newAsk() {
      if (!huntState) return;
      grid.textContent = '';
      var kinds = HUNT_KINDS.slice();
      var ti = Math.floor(Math.random() * kinds.length);
      var target = kinds[ti];
      var need = 2 + Math.floor(Math.random() * 2); /* 2 or 3 */
      var items = [];
      var i;
      for (i = 0; i < need; i++) items.push(target);
      while (items.length < 9) {
        var k = kinds[Math.floor(Math.random() * kinds.length)];
        if (k.key !== target.key) items.push(k);
      }
      items.sort(function () { return Math.random() - 0.5; });
      huntState.target = target; huntState.need = need; huntState.found = 0;
      ask.textContent = 'Can you find ' + need + ' ' + target.plural + '? Found 0 of ' + need + '.';
      say('Let us look together. No rush.');
      items.forEach(function (kind) {
        var b = el('button', 'games-item');
        b.type = 'button';
        b.setAttribute('aria-label', kind.label);
        var dot = el('span', 'games-dot');
        dot.style.background = kind.dot;
        dot.setAttribute('aria-hidden', 'true');
        var em = el('span', 'games-item-emoji', kind.emoji);
        em.setAttribute('aria-hidden', 'true');
        var lab = el('span', 'games-item-label', kind.label);
        b.appendChild(dot); b.appendChild(em); b.appendChild(lab);
        b.addEventListener('click', function () {
          if (!huntState || b.disabled) return;
          if (kind.key === huntState.target.key) {
            b.disabled = true;
            b.classList.add('games-found');
            huntState.found++;
            say(SOFT_WORDS[huntState.wordAt++ % SOFT_WORDS.length]);
            ask.textContent = 'Can you find ' + huntState.need + ' ' + huntState.target.plural + '? Found ' + huntState.found + ' of ' + huntState.need + '.';
            if (huntState.found >= huntState.need) {
              huntState.asksDone++;
              award('hunt:' + huntState.session, 'hunt');
              cheer(shell.petBox);
              if (huntState.asksDone >= 3) {
                ask.textContent = 'You found them all. The garden feels calm.';
                say('We found every soft thing. Good looking, together.');
                grid.textContent = '';
              } else {
                say('You found them. One more small search, when you are ready.');
                later(newAsk, still() ? 60 : 900);
              }
            }
          } else {
            say('That is a ' + kind.label + '. The ' + huntState.target.plural + ' are still hiding.');
          }
        });
        grid.appendChild(b);
      });
    }
    newBtn.addEventListener('click', function () { if (huntState) { huntState.asksDone = 0; newAsk(); } });
    doneBtn.addEventListener('click', function () {
      stopTimers();
      ask.textContent = 'All done. Stopping is always fine.';
      say('We can stop here. The garden will wait.');
      grid.textContent = '';
    });
    newAsk();
    huntStateApi = huntState;
  }
  var huntStateApi = null;

  /* ================= Sorting Stones =================
   * Daniel's mechanic, pressure designed out (GAMES-DESIGN.md §5.7):
   * stones drift down gently and REST at the bottom — never lost,
   * never a miss. Tap a stone to hold it, tap its basket. No
   * countdown, no performance count, no wrong-basket penalty. */
  var SORT_COLORS = [
    { key: 'red', name: 'Red', fill: '#c65b4e' },
    { key: 'blue', name: 'Blue', fill: '#5b84ae' },
    { key: 'yellow', name: 'Yellow', fill: '#d9a441' }
  ];
  var SORT_ROUND = 6;
  var sortState = null;
  function openSorting() {
    var game = gameById('sorting');
    var shell = gameShell(game, ['Stones drift down and rest at the bottom. They wait for you. Tap a stone to hold it, then tap the basket with the same color word.']);
    var body = shell.body;
    sortState = { sorted: 0, spawned: 0, held: null, session: sessionId(), queue: [], stones: [] };
    var status = el('p', 'games-big-line', 'Stones are coming down, slow and gentle.');
    status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    body.appendChild(status);
    var area = el('div', 'games-sort-area');
    body.appendChild(area);
    var baskets = el('div', 'games-baskets');
    body.appendChild(baskets);
    var row = el('div', 'choice-row');
    var againBtn = btn('Play again', 'btn btn-soft');
    againBtn.hidden = true;
    row.appendChild(againBtn);
    body.appendChild(row);

    SORT_COLORS.forEach(function (c) {
      var b = btn(c.name + ' basket', 'btn btn-soft games-basket');
      b.style.borderColor = c.fill;
      b.addEventListener('click', function () {
        if (!sortState) return;
        if (!sortState.held) { say('Pick a stone first. Tap any stone to hold it.'); return; }
        var stone = sortState.held;
        if (stone.color.key === c.key) {
          if (stone.el.parentNode) stone.el.parentNode.removeChild(stone.el);
          sortState.stones = sortState.stones.filter(function (s) { return s !== stone; });
          sortState.held = null;
          sortState.sorted++;
          status.textContent = 'Sorted ' + sortState.sorted + ' of ' + SORT_ROUND + ' stones.';
          say('In it goes. ' + c.name + ' with ' + c.name.toLowerCase() + '.');
          if (sortState.sorted >= SORT_ROUND) {
            award('sorting:' + sortState.session, 'sorting');
            cheer(shell.petBox);
            status.textContent = 'All the stones are sorted. We did that together.';
            say('Every stone is home. Good sorting, together.');
            againBtn.hidden = false;
          } else {
            spawnNext();
          }
        } else {
          say('That basket is for ' + c.name.toLowerCase() + ' stones. This stone is ' + stone.color.name.toLowerCase() + '.');
        }
      });
      baskets.appendChild(b);
    });

    function spawnNext() {
      if (!sortState || sortState.spawned >= SORT_ROUND) return;
      var color = SORT_COLORS[Math.floor(Math.random() * SORT_COLORS.length)];
      var b = el('button', 'games-stone', color.name);
      b.type = 'button';
      b.style.background = color.fill;
      b.style.left = (8 + Math.floor(Math.random() * 70)) + '%';
      b.style.top = '0px';
      b.setAttribute('aria-label', color.name + ' stone');
      var stone = { color: color, el: b, top: 0, resting: false };
      b.addEventListener('click', function () {
        if (!sortState) return;
        if (sortState.held && sortState.held !== stone) sortState.held.el.classList.remove('games-stone-held');
        sortState.held = stone;
        b.classList.add('games-stone-held');
        say('You hold the ' + color.name.toLowerCase() + ' stone. Tap the ' + color.name + ' basket.');
      });
      area.appendChild(b);
      sortState.stones.push(stone);
      sortState.spawned++;
    }
    /* Gentle drift: unheld stones sink a little at a time until they
     * rest on the tray floor. Resting is a fine place to be. */
    every(function () {
      if (!sortState || view !== 'sorting') return;
      var floor = Math.max(0, area.clientHeight - 62);
      sortState.stones.forEach(function (s) {
        if (sortState.held === s || s.resting) return;
        s.top += 2;
        if (s.top >= floor) { s.top = floor; s.resting = true; }
        s.el.style.top = s.top + 'px';
      });
    }, 120);
    /* Keep up to three stones in the tray while the round lasts. */
    every(function () {
      if (!sortState || view !== 'sorting') return;
      if (sortState.stones.length < 3 && sortState.spawned < SORT_ROUND) spawnNext();
    }, 700);
    againBtn.addEventListener('click', function () {
      area.querySelectorAll('.games-stone').forEach(function (n) { n.remove(); });
      sortState.sorted = 0; sortState.spawned = 0; sortState.held = null; sortState.stones = []; sortState.session = sessionId();
      status.textContent = 'A new round. Stones are coming down, slow and gentle.';
      againBtn.hidden = true;
      spawnNext();
    });
    spawnNext();
    say('We sort together. One stone at a time.');
    sortStateApi = sortState;
  }
  var sortStateApi = null;

  /* ================= Pattern Maker =================
   * Your pet's pattern stays on screen in shapes AND words — memory
   * is never the test. A different row is kept, never corrected. */
  var PATTERN_SHAPES = [
    { key: 'star', emoji: '⭐', name: 'Star' },
    { key: 'moon', emoji: '🌙', name: 'Moon' },
    { key: 'leaf', emoji: '🍃', name: 'Leaf' },
    { key: 'shell', emoji: '🐚', name: 'Shell' }
  ];
  var patternState = null;
  function openPattern() {
    var game = gameById('pattern');
    var shell = gameShell(game, ['Your pet makes a pattern. It stays here in shapes and words. Make yours under it.']);
    var body = shell.body;
    patternState = { pet: [], mine: [], session: sessionId(), matched: false };
    body.appendChild(el('p', 'games-label', 'Your pet\u2019s pattern:'));
    var petRow = el('div', 'games-pattern-row');
    body.appendChild(petRow);
    var petWords = el('p', 'fineprint', '');
    body.appendChild(petWords);
    body.appendChild(el('p', 'games-label', 'Your pattern:'));
    var myRow = el('div', 'games-pattern-row');
    body.appendChild(myRow);
    var myWords = el('p', 'fineprint', 'Nothing yet. Tap a shape to start.');
    body.appendChild(myWords);
    var pad = el('div', 'games-blocks');
    body.appendChild(pad);
    var row = el('div', 'choice-row');
    var clearBtn = btn('Clear my row', 'btn btn-soft');
    var doneBtn = btn('Done', 'btn btn-primary');
    var newBtn = btn('New pattern', 'btn btn-soft');
    row.appendChild(clearBtn); row.appendChild(doneBtn); row.appendChild(newBtn);
    body.appendChild(row);

    function shapeChip(s) {
      var c = el('span', 'games-block games-block-shown');
      var em = el('span', 'games-block-emoji', s.emoji);
      em.setAttribute('aria-hidden', 'true');
      var lab = el('span', 'games-block-name', s.name);
      c.appendChild(em); c.appendChild(lab);
      c.setAttribute('aria-label', s.name);
      return c;
    }
    function words(list) { return list.map(function (s) { return s.name; }).join(', '); }
    function renderRows() {
      petRow.textContent = ''; myRow.textContent = '';
      patternState.pet.forEach(function (s) { petRow.appendChild(shapeChip(s)); });
      patternState.mine.forEach(function (s) { myRow.appendChild(shapeChip(s)); });
      petWords.textContent = words(patternState.pet);
      myWords.textContent = patternState.mine.length ? words(patternState.mine) : 'Nothing yet. Tap a shape to start.';
    }
    function newPattern() {
      if (!patternState) return;
      patternState.pet = [];
      for (var i = 0; i < 3; i++) patternState.pet.push(PATTERN_SHAPES[Math.floor(Math.random() * PATTERN_SHAPES.length)]);
      patternState.mine = [];
      patternState.matched = false;
      patternState.session = sessionId();
      renderRows();
      say('Here is my pattern. It stays right here. Yours can match it, or be its own.');
    }
    PATTERN_SHAPES.forEach(function (s) {
      var b = el('button', 'games-block games-block-btn');
      b.type = 'button';
      b.setAttribute('aria-label', 'Add ' + s.name);
      var em = el('span', 'games-block-emoji', s.emoji);
      em.setAttribute('aria-hidden', 'true');
      var lab = el('span', 'games-block-name', s.name);
      b.appendChild(em); b.appendChild(lab);
      b.addEventListener('click', function () {
        if (!patternState || patternState.mine.length >= 6) return;
        patternState.mine.push(s);
        renderRows();
      });
      pad.appendChild(b);
    });
    clearBtn.addEventListener('click', function () { if (patternState) { patternState.mine = []; renderRows(); say('Your row is clear. Start again when you are ready.'); } });
    doneBtn.addEventListener('click', function () {
      if (!patternState || !patternState.mine.length) { say('Tap a shape first. Any shape you like.'); return; }
      var same = patternState.mine.length === patternState.pet.length
        && patternState.mine.every(function (s, i) { return s.key === patternState.pet[i].key; });
      if (same) {
        patternState.matched = true;
        award('pattern:' + patternState.session, 'pattern');
        cheer(shell.petBox);
        say('Your pattern matches mine. We made the same one, together.');
      } else {
        say('Your pattern is pretty. It can stay. Mine was ' + words(patternState.pet) + '.');
      }
    });
    newBtn.addEventListener('click', newPattern);
    newPattern();
    patternStateApi = patternState;
  }
  var patternStateApi = null;

  /* ================= The Gentle Garden =================
   * One big button. One tap grows a flower. Flowers are keepsakes —
   * they stay, always (Law 2). Nothing can wilt. */
  var gardenState = null;
  function openGarden() {
    var game = gameById('garden');
    var shell = gameShell(game, ['One tap of water grows a flower. Your flowers stay.']);
    var body = shell.body;
    gardenState = { stage: 'seed' };
    var stage = el('div', 'games-plant', '🌱');
    stage.setAttribute('aria-hidden', 'true');
    body.appendChild(stage);
    var line = el('p', 'games-big-line', 'A seed is waiting.');
    line.setAttribute('role', 'status'); line.setAttribute('aria-live', 'polite');
    body.appendChild(line);
    var waterBtn = btn('Water the plant 💧', 'btn btn-primary games-big-btn');
    body.appendChild(waterBtn);
    body.appendChild(el('p', 'games-label', 'Your garden:'));
    var bed = el('div', 'games-garden-bed');
    body.appendChild(bed);
    var count = el('p', 'fineprint', '');
    body.appendChild(count);

    function renderBed() {
      var s = readStore();
      var n = s.garden.flowers;
      bed.textContent = n ? new Array(Math.min(n, 60) + 1).join('🌻 ') : '';
      count.textContent = n ? 'Your garden has ' + n + (n === 1 ? ' flower' : ' flowers') + '. They stay.' : 'No flowers yet. One tap grows the first.';
    }
    waterBtn.addEventListener('click', function () {
      if (!gardenState) return;
      if (gardenState.stage === 'seed') {
        gardenState.stage = 'flower';
        stage.textContent = '🌻';
        var s = readStore();
        s.garden.flowers++;
        writeStore(s);
        award('garden:flower:' + s.garden.flowers, 'garden');
        cheer(shell.petBox);
        line.textContent = 'It grew. A flower, from one small tap.';
        say('Look, it grew. You did that with one small tap.');
        waterBtn.textContent = 'Plant a new seed';
        renderBed();
      } else {
        gardenState.stage = 'seed';
        stage.textContent = '🌱';
        line.textContent = 'A new seed is here. Water it when you want. No rush.';
        say('A new seed is ready. Only when you want.');
        waterBtn.textContent = 'Water the plant 💧';
      }
    });
    renderBed();
    say('One small tap is the whole game. It always works.');
    gardenStateApi = gardenState;
  }
  var gardenStateApi = null;

  /* ================= Pinwheel Breath =================
   * Hold the button, breathe out slow, the pinwheel turns. The hold
   * is a FINGER hold — never a breath hold: you breathe in when you
   * let go. In calm / reduced-motion the wheel stays still and the
   * pet's words count the blows instead. */
  var PINWHEEL_MIN_MS = 1500;
  var pinState = null;
  function pinwheelSvg() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 110');
    svg.setAttribute('class', 'games-pin');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'A pinwheel');
    var stick = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    stick.setAttribute('x1', '50'); stick.setAttribute('y1', '50'); stick.setAttribute('x2', '50'); stick.setAttribute('y2', '108');
    stick.setAttribute('stroke', '#7fb069'); stick.setAttribute('stroke-width', '4'); stick.setAttribute('stroke-linecap', 'round');
    svg.appendChild(stick);
    var rotor = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    rotor.setAttribute('id', 'games-pin-rotor');
    var fills = ['#7fb069', '#f4b942', '#f6c9a0', '#2e7d5b'];
    for (var i = 0; i < 4; i++) {
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', 'M50 50 L50 14 A36 36 0 0 1 86 50 Z');
      p.setAttribute('fill', fills[i]);
      p.setAttribute('transform', 'rotate(' + (i * 90) + ' 50 50)');
      p.setAttribute('opacity', '0.9');
      rotor.appendChild(p);
    }
    var hub = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    hub.setAttribute('cx', '50'); hub.setAttribute('cy', '50'); hub.setAttribute('r', '6'); hub.setAttribute('fill', '#1f5c41');
    rotor.appendChild(hub);
    svg.appendChild(rotor);
    return { svg: svg, rotor: rotor };
  }
  function openPinwheel() {
    var game = gameById('pinwheel');
    var shell = gameShell(game, [
      'Hold the button. Breathe out slow and soft, like a light wind.',
      'Let go to rest and breathe in.',
      'Blow only as soft as feels good. Stop any time.',
      'If breathing feels hard, stop and rest. If you cannot catch your breath, call 911.'
    ]);
    var body = shell.body;
    pinState = { blows: 0, session: sessionId(), heldAt: 0, angle: 0 };
    var pin = pinwheelSvg();
    body.appendChild(pin.svg);
    var line = el('p', 'games-big-line', 'The pinwheel is resting.');
    line.setAttribute('role', 'status'); line.setAttribute('aria-live', 'polite');
    body.appendChild(line);
    var holdBtn = btn('Hold to blow', 'btn btn-primary games-big-btn');
    body.appendChild(holdBtn);

    function startHold() {
      if (!pinState || pinState.heldAt) return;
      pinState.heldAt = Date.now();
      line.textContent = 'Blowing, slow and soft…';
      if (!still()) {
        every(function () {
          if (!pinState) return;
          pinState.angle = (pinState.angle + 4) % 360;
          pin.rotor.setAttribute('transform', 'rotate(' + pinState.angle + ' 50 50)');
        }, 50);
      }
    }
    function endHold() {
      if (!pinState || !pinState.heldAt) return;
      var held = Date.now() - pinState.heldAt;
      pinState.heldAt = 0;
      stopTimers();
      if (held >= PINWHEEL_MIN_MS) {
        pinState.blows++;
        line.textContent = pinState.blows === 1 ? 'That was 1 soft blow. Rest now.' : 'That was ' + pinState.blows + ' soft blows. Rest now.';
        say('Soft and slow. Good. Rest and breathe in.');
        if (pinState.blows >= 3) {
          award('pinwheel:' + pinState.session, 'pinwheel');
          cheer(shell.petBox);
          say('Three soft blows. We did that together. Rest now.');
        }
      } else {
        line.textContent = 'That was a short blow. It still counts as play.';
        say('Short is fine. Soft is the whole game.');
      }
    }
    holdBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); startHold(); });
    holdBtn.addEventListener('pointerup', endHold);
    holdBtn.addEventListener('pointerleave', endHold);
    holdBtn.addEventListener('pointercancel', endHold);
    holdBtn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold(); });
    holdBtn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') endHold(); });
    say('We blow together here. Soft and slow, only if it feels good.');
    pinStateApi = pinState;
  }
  var pinStateApi = null;

  /* ================= boot ================= */
  function boot() {
    rootEl = document.getElementById('games-root');
    if (!rootEl) return;
    renderHub();
    /* Support styles are picked in Settings; refresh the hub's
     * featuring when the user comes back to the Activities tab. */
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-nav-view="activities"]') : null;
      if (t && view === 'hub') setTimeout(renderHub, 80);
    });
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (e) { /* the games are a bonus; never break boot */ }

  root.RootlingGames = {
    storeKey: STORE_KEY,
    games: GAMES,
    BREATH_MS: BREATH_MS,
    PINWHEEL_MIN_MS: PINWHEEL_MIN_MS,
    open: openGame,
    hub: renderHub,
    getStore: function () { try { return readStore(); } catch (e) { return null; } },
    debug: function () {
      return {
        view: view,
        balloon: balloonStateApi ? { phase: balloonStateApi.phase, rounds: balloonStateApi.rounds, leading: balloonStateApi.leading } : null,
        hunt: huntStateApi ? { asksDone: huntStateApi.asksDone, found: huntStateApi.found, need: huntStateApi.need, target: huntStateApi.target ? huntStateApi.target.key : null } : null,
        sorting: sortStateApi ? { sorted: sortStateApi.sorted, spawned: sortStateApi.spawned, held: sortStateApi.held ? sortStateApi.held.color.key : null } : null,
        pattern: patternStateApi ? { pet: patternStateApi.pet.map(function (s) { return s.key; }), mine: patternStateApi.mine.map(function (s) { return s.key; }), matched: patternStateApi.matched } : null,
        garden: gardenStateApi ? { stage: gardenStateApi.stage, flowers: readStore().garden.flowers } : null,
        pinwheel: pinStateApi ? { blows: pinStateApi.blows, angle: pinStateApi.angle } : null
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
