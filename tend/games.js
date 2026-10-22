/* Tend — gentle games for worry, low mood, and breathing (lung care).
 * Uses window.Tend (app.js). Every game:
 *   - finishing gives XP + seeds + a badge
 *   - "shining" (steady effort, never speed) gives a rare item the first time,
 *     then a shiny badge
 *   - ends with "Did this help?" so suggestions follow what helps YOU
 * Battles (Adventures) are coming later; badges are saved for them.
 * These are practice and comfort tools, not treatment.
 */
(function () {
  'use strict';
  var T = window.Tend; if (!T) return;
  var $ = function (id) { return document.getElementById(id); };
  var mount = $('gameMount'), hub = $('gamesHub'), view = $('gameView');
  var cleanup = null;
  function h(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function esc(s) { return T.esc(s); }
  var name = function () { return esc(T.petName()); };

  function open(id) {
    close(true);
    var g = GAMES[id]; if (!g) return;
    hub.hidden = true; view.hidden = false; mount.innerHTML = '';
    cleanup = g(mount) || null;
    view.scrollIntoView({ block: 'start', behavior: T.motionOK() ? 'smooth' : 'auto' });
    var f = mount.querySelector('h2'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); }
  }
  function close(silent) {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    mount.innerHTML = ''; view.hidden = true; hub.hidden = false;
    if (!silent) { T.renderSuggest(); T.renderBadges(); T.setBaseMood('content'); }
  }
  $('gameBack').addEventListener('click', function () { close(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-game]'), function (b) { b.addEventListener('click', function () { open(b.dataset.game); }); });

  function head(tagClass, tag, title, lede, why) {
    return '<div class="game-head"><span class="tag ' + tagClass + '">' + tag + '</span><h2>' + title + '</h2><p class="lede">' + lede + '</p>' + (why ? '<p class="why">' + why + '</p>' : '') + '</div>';
  }
  function finishBlock(root) { var d = document.createElement('div'); d.className = 'finish'; root.appendChild(d); return d; }

  var GAMES = {};

  /* ================================================================ */
  /* ANXIETY 1 — Worry sorter                                          */
  /* ================================================================ */
  GAMES.sorter = function (m) {
    var sorted = 0, acted = 0, done = false;
    var g = h('<div class="game">' +
      head('tag-anx', 'Worry', 'Worry sorter', 'Type a worry. Then decide together: can you do something about it, or can you let it float for now?',
        'Sorting worries into “I can act” and “not mine to fix right now” is a common part of CBT-style worry work.') +
      '<form class="add-task" id="wsForm" autocomplete="off"><label class="sr-only" for="wsIn">A worry</label><input id="wsIn" type="text" maxlength="100" placeholder="I am worried that…" /><button class="btn btn-soft" type="submit">Add worry</button></form>' +
      '<div id="wsCloud"></div>' +
      '<div class="sorter-zones"><div class="zone zone-act"><h4>I can do something</h4><p>Each one gets one tiny action.</p><div id="wsAct"></div></div>' +
      '<div class="zone zone-float"><h4>Letting it float</h4><p>Not mine to fix right now.</p><div id="wsFloat"></div></div></div>' +
      '<div class="row-gap"><button class="btn btn-primary" id="wsDone">I am done sorting</button></div>' +
      '</div>');
    m.appendChild(g);
    T.say('Tell me one worry. We will sort it together.', 'think', 4000);
    g.querySelector('#wsForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = g.querySelector('#wsIn').value.trim(); if (!v) return;
      if (T.checkCrisis(v)) return;
      g.querySelector('#wsIn').value = '';
      var c = g.querySelector('#wsCloud');
      c.innerHTML = '<div class="cloud-card"><p class="cloud-text"></p><div class="row-gap"><button class="btn btn-primary" data-s="act">I can do something</button><button class="btn btn-soft" data-s="float">Let it float</button></div></div>';
      c.querySelector('.cloud-text').textContent = v;
      c.querySelector('[data-s="act"]').addEventListener('click', function () {
        c.innerHTML = '<div class="cloud-card"><p>What is one tiny thing you could do? Smaller is better.</p><form class="add-task" autocomplete="off"><label class="sr-only" for="wsStep">Tiny action</label><input id="wsStep" type="text" maxlength="80" placeholder="Like: write it on my list, ask one person" /><button class="btn btn-primary" type="submit">Save</button></form></div>';
        var inp = c.querySelector('#wsStep'); inp.focus();
        c.querySelector('form').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var a = inp.value.trim(); if (!a) { inp.focus(); return; }
          if (T.checkCrisis(a)) return;
          var chip = h('<div class="worry-chip"><b></b><br><small></small> <button class="btn btn-ghost btn-sm" type="button">Make it a Pebble path</button></div>');
          chip.querySelector('b').textContent = a; chip.querySelector('small').textContent = 'for: ' + v;
          chip.querySelector('button').addEventListener('click', function () { close(true); T.addBreakerTask(a); });
          g.querySelector('#wsAct').appendChild(chip);
          sorted++; acted++; c.innerHTML = '';
          T.award({ xp: 1, seeds: 2 });
          T.say(T.pick(['That worry has a plan now. Plans make worries smaller.', 'One tiny action. That is enough.']), 'happy', 3000);
        });
      });
      c.querySelector('[data-s="float"]').addEventListener('click', function () {
        var card = c.querySelector('.cloud-card'); card.classList.add('floating-away');
        setTimeout(function () {
          var chip = h('<div class="worry-chip" style="opacity:.6"></div>'); chip.textContent = v;
          g.querySelector('#wsFloat').appendChild(chip); c.innerHTML = '';
        }, T.motionOK() ? 1500 : 0);
        sorted++;
        T.award({ xp: 1, seeds: 2 });
        T.say(T.pick(['We can let that one float. It can come back later, and that is okay.', 'Not ours to fix right now. Bye for now, cloud.']), 'calm', 3500);
      });
    });
    g.querySelector('#wsDone').addEventListener('click', function () {
      if (done) return;
      if (!sorted) { T.say('Try sorting just one worry first. Any size.', 'think', 3000); return; }
      done = true;
      T.award({ xp: 5, seeds: 5 }); T.earnBadge('sorted'); T.recordPlay('sorter');
      if (sorted >= 3 && acted >= 1) T.shine('sorter', 'charm', 'sorted');
      else T.say('You sorted ' + sorted + ' worr' + (sorted === 1 ? 'y' : 'ies') + '. Your head might have a little more room now.', 'proud', 4000);
      this.disabled = true;
      T.askHelped('sorter', finishBlock(g));
    });
  };

  /* ================================================================ */
  /* ANXIETY 2 — Leaves on a stream                                    */
  /* ================================================================ */
  GAMES.stream = function (m) {
    var count = 0, secs = 0, timer = null, done = false, GOAL = 120;
    var still = !T.motionOK();
    var g = h('<div class="game">' +
      head('tag-anx', 'Worry', 'Leaves on a stream', 'When a thought shows up, type it and set it on a leaf. Watch it float away. You do not have to argue with it or fix it.',
        'This is a mindfulness exercise from acceptance and commitment therapy (ACT). It practices noticing thoughts without getting pulled along.') +
      '<div class="scene stream' + (still ? ' stream-still' : '') + '" id="stScene" aria-hidden="true"></div>' +
      '<form class="add-task" id="stForm" autocomplete="off"><label class="sr-only" for="stIn">A thought</label><input id="stIn" type="text" maxlength="60" placeholder="A thought, a feeling, a sound…" /><button class="btn btn-soft" type="submit">Set on a leaf</button></form>' +
      '<label class="toggle"><input type="checkbox" id="stPrefix" checked /><span class="toggle-ui" aria-hidden="true"></span><span>Add “I notice the thought…”</span></label>' +
      '<p class="hint" id="stStat" aria-live="polite">Sit for 2 minutes. No thoughts is fine too.</p>' +
      '<div class="row-gap"><button class="btn btn-primary" id="stDone">Finish</button></div></div>');
    m.appendChild(g);
    T.setBaseMood('calm');
    T.say('I will sit by the water with you. Just notice.', 'calm', 4000);
    timer = setInterval(function () {
      secs++;
      if (secs === GOAL) T.say('Two minutes by the stream. You can keep going or finish.', 'calm', 4000);
      g.querySelector('#stStat').textContent = count + ' leaf' + (count === 1 ? '' : 'ves') + ' floated by · ' + Math.floor(secs / 60) + ':' + ('0' + secs % 60).slice(-2);
    }, 1000);
    g.querySelector('#stForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = g.querySelector('#stIn').value.trim(); if (!v) return;
      if (T.checkCrisis(v)) return;
      g.querySelector('#stIn').value = '';
      var text = g.querySelector('#stPrefix').checked ? 'I notice the thought: ' + v : v;
      var leaf = document.createElement('div'); leaf.className = 'stream-leaf'; leaf.textContent = text;
      var scene = g.querySelector('#stScene');
      if (still) { scene.appendChild(leaf); setTimeout(function () { leaf.style.transition = 'opacity 2s'; leaf.style.opacity = '0'; setTimeout(function () { leaf.remove(); }, 2100); }, 6000); }
      else {
        leaf.style.top = (15 + Math.random() * 60) + '%';
        leaf.classList.add('leaf-drift'); leaf.style.animationDuration = (14 + Math.random() * 6) + 's';
        scene.appendChild(leaf); setTimeout(function () { leaf.remove(); }, 21000);
      }
      count++;
      if (count === 1) T.say('There it goes. You do not have to follow it.', 'calm', 3000);
    });
    g.querySelector('#stDone').addEventListener('click', function () {
      if (done) return; done = true; clearInterval(timer); this.disabled = true;
      var xp = Math.min(8, 2 + Math.floor(secs / 30));
      T.award({ xp: xp, seeds: Math.min(10, 2 + count) }); T.earnBadge('leaf'); T.recordPlay('stream');
      if (secs >= GOAL && count >= 5) T.shine('stream', 'charm', 'leaf');
      else T.say('Thank you for sitting with me. Thoughts come and go, like leaves.', 'calm', 4000);
      T.askHelped('stream', finishBlock(g));
    });
    return function () { clearInterval(timer); };
  };

  /* ================================================================ */
  /* LOW MOOD 1 — Glimmer garden                                       */
  /* ================================================================ */
  var GLIMMER_PROMPTS = ['A warm drink', 'A song I liked', 'Someone was kind', 'I got out of bed', 'Sunlight', 'A good smell', 'My pet', 'I ate something'];
  GAMES.glimmer = function (m) {
    var planted = 0, done = false;
    var g = h('<div class="game">' +
      head('tag-mood', 'Low mood', 'Glimmer garden', 'A glimmer is a tiny good moment. It does not have to be big. Each one you name plants a flower.',
        'Noticing small positive moments is used in positive psychology and behavioral activation. It is not about pretending to feel fine.') +
      '<div class="scene garden"><svg viewBox="0 0 400 180" id="gdSvg" role="img" aria-label="Your garden"><rect x="0" y="140" width="400" height="40" fill="#A9C79F" opacity=".55"/></svg></div>' +
      '<div class="chips prompt-chips" id="gdPrompts"></div>' +
      '<form class="add-task" id="gdForm" autocomplete="off"><label class="sr-only" for="gdIn">A glimmer</label><input id="gdIn" type="text" maxlength="80" placeholder="One small good thing today…" /><button class="btn btn-soft" type="submit">Plant it</button></form>' +
      '<ul class="glimmer-list" id="gdList"></ul>' +
      '<p class="hint">Can not think of one? That is okay. Being here counts. Tap “Finish” any time.</p>' +
      '<div class="row-gap"><button class="btn btn-primary" id="gdDone">Finish</button></div></div>');
    m.appendChild(g);
    var svg = g.querySelector('#gdSvg');
    var COLORS = ['#F2C4B6', '#EBC366', '#C9B6E4', '#F0A7A0', '#A9CDE0', '#F6D9A8'];
    function flower(x, color, pop) {
      var hgt = 40 + Math.random() * 35, y = 145;
      var gEl = document.createElementNS('http://www.w3.org/2000/svg', 'g'); if (pop) gEl.setAttribute('class', 'flower-pop');
      gEl.innerHTML = '<path d="M' + x + ' ' + y + ' Q' + (x - 4) + ' ' + (y - hgt / 2) + ' ' + x + ' ' + (y - hgt) + '" stroke="#6FA279" stroke-width="3" fill="none"/>' +
        '<ellipse cx="' + (x - 7) + '" cy="' + (y - hgt / 2.5) + '" rx="7" ry="3.5" fill="#79AD82" transform="rotate(-30 ' + (x - 7) + ' ' + (y - hgt / 2.5) + ')"/>' +
        [0, 72, 144, 216, 288].map(function (a) { var r = a * Math.PI / 180; return '<circle cx="' + (x + Math.cos(r) * 7) + '" cy="' + (y - hgt + Math.sin(r) * 7) + '" r="6" fill="' + color + '"/>'; }).join('') +
        '<circle cx="' + x + '" cy="' + (y - hgt) + '" r="4.5" fill="#E2A64F"/>';
      svg.appendChild(gEl);
    }
    var past = T.state.glimmers.slice(-14);
    past.forEach(function (gl, i) { flower(20 + ((i * 53) % 360), COLORS[i % COLORS.length], false); });
    var pr = g.querySelector('#gdPrompts');
    GLIMMER_PROMPTS.forEach(function (p) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = p; b.addEventListener('click', function () { g.querySelector('#gdIn').value = p; g.querySelector('#gdIn').focus(); }); pr.appendChild(b); });
    T.say(past.length ? 'Your garden remembers ' + past.length + ' glimmers. Want to add one?' : 'Let us plant something. Even tiny counts.', 'happy', 3500);
    g.querySelector('#gdForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = g.querySelector('#gdIn').value.trim(); if (!v) return;
      if (T.checkCrisis(v)) return;
      g.querySelector('#gdIn').value = '';
      T.state.glimmers.push({ t: v, at: Date.now() }); if (T.state.glimmers.length > 60) T.state.glimmers.shift(); T.save();
      flower(20 + Math.random() * 360, COLORS[Math.floor(Math.random() * COLORS.length)], true);
      var li = document.createElement('li'); li.textContent = v; g.querySelector('#gdList').appendChild(li);
      planted++; T.award({ xp: 2, seeds: 3 });
      T.say(T.pick(['A flower for that. I like it.', 'Planted. That was a good thing.', 'Our garden is growing.']), 'happy', 2500);
    });
    g.querySelector('#gdDone').addEventListener('click', function () {
      if (done) return; done = true; this.disabled = true;
      T.award({ xp: planted ? 4 : 2, seeds: 3 }); T.recordPlay('glimmer');
      if (planted) T.earnBadge('glimmer');
      if (planted >= 3) T.shine('glimmer', 'star', 'glimmer');
      else T.say(planted ? 'Thank you for noticing. Hard days can still have glimmers.' : 'Thank you for visiting the garden with me. That counts.', 'proud', 4000);
      T.askHelped('glimmer', finishBlock(g));
    });
  };

  /* ================================================================ */
  /* LOW MOOD 2 — Tiny quest (behavioral activation)                   */
  /* ================================================================ */
  var QUESTS = {
    couch: [['Body', 'Stretch your arms up high, then let them drop. Do it 3 times.'], ['Joy', 'Play one song you like. Just listen.'], ['People', 'Send a heart or a hi to one person.'], ['Care', 'Drink a full glass of water.'], ['Done-it', 'Delete 5 old photos or messages.'], ['Joy', 'Look out a window for one minute. Name one thing you see.'], ['Care', 'Put on lotion, lip balm, or cozy socks.']],
    home: [['Done-it', 'Put 5 things back where they belong.'], ['Body', 'Walk to the kitchen and back, slowly.'], ['Care', 'Wash your face with warm water.'], ['Joy', 'Make a warm drink and hold the cup.'], ['Done-it', 'Take out one bag of trash or recycling.'], ['People', 'Ask someone at home how their day was.'], ['Joy', 'Doodle anything for 3 minutes.']],
    out: [['Body', 'Step outside for 2 minutes. Feel the air.'], ['Joy', 'Find one plant or tree and look closely.'], ['People', 'Say hi to a neighbor, or wave.'], ['Done-it', 'Check the mail.'], ['Body', 'Walk to the end of the street and back.'], ['Care', 'Stand in the sun for a few minutes, if there is sun.']]
  };
  var FEEL_WORDS = ['Very low', 'Low', 'Okay', 'Good', 'Great'];
  GAMES.quest = function (m) {
    var where = 'couch', card = null, before = null, completed = 0;
    var g = h('<div class="game">' +
      head('tag-mood', 'Low mood', 'Tiny quest', 'Low mood makes us do less, and doing less can make mood lower. A tiny quest gently breaks that loop. Pick where you are, draw a card, try it.',
        'Based on behavioral activation, which links small doable actions with mood. Trying part of it still counts.') +
      '<fieldset><legend>Where are you right now?</legend><div class="seg seg-wide" role="radiogroup" aria-label="Where are you"><button type="button" role="radio" data-w="couch">Bed or couch</button><button type="button" role="radio" data-w="home">At home</button><button type="button" role="radio" data-w="out">Can go outside</button></div></fieldset>' +
      '<div id="qStage"></div></div>');
    m.appendChild(g);
    var segs = g.querySelectorAll('[data-w]');
    function paint() { Array.prototype.forEach.call(segs, function (b) { b.setAttribute('aria-checked', b.dataset.w === where ? 'true' : 'false'); }); }
    Array.prototype.forEach.call(segs, function (b) { b.addEventListener('click', function () { where = b.dataset.w; paint(); if (!card) beforeStep(); }); });
    paint();
    var stage = g.querySelector('#qStage');
    function feelRow(id) { return '<div class="feel-scale" id="' + id + '">' + FEEL_WORDS.map(function (w, i) { return '<button type="button" class="chip" data-f="' + i + '">' + w + '</button>'; }).join('') + '</div>'; }
    function beforeStep() {
      stage.innerHTML = '<div class="quest-card"><p>Before we start: how is your mood right now?</p>' + feelRow('qBefore') + '<button type="button" class="btn btn-ghost btn-sm" id="qSkipFeel">Skip this</button></div>';
      Array.prototype.forEach.call(stage.querySelectorAll('[data-f]'), function (b) { b.addEventListener('click', function () { before = +b.dataset.f; draw(); }); });
      stage.querySelector('#qSkipFeel').addEventListener('click', function () { before = null; draw(); });
    }
    function draw() {
      var deck = QUESTS[where]; card = deck[Math.floor(Math.random() * deck.length)];
      stage.innerHTML = '<div class="quest-card"><span class="quest-kind">' + esc(card[0]) + ' quest</span><p class="quest-text">' + esc(card[1]) + '</p>' +
        '<div class="row-gap"><button class="btn btn-primary" data-q="did">I did it</button><button class="btn btn-soft" data-q="part">I tried part</button><button class="btn btn-ghost" data-q="new">Different card</button></div></div>';
      T.say(T.pick(['I will wait right here. Come back and tell me.', 'Small is the point. I believe in this one.']), 'happy', 3500);
      stage.querySelector('[data-q="new"]').addEventListener('click', draw);
      ['did', 'part'].forEach(function (k) { stage.querySelector('[data-q="' + k + '"]').addEventListener('click', function () { after(k); }); });
    }
    function after(kind) {
      completed++;
      T.award({ xp: kind === 'did' ? 5 : 3, seeds: 4 }); T.earnBadge('quest'); T.recordPlay('quest');
      stage.innerHTML = '<div class="quest-card"><p>' + (kind === 'did' ? 'You did it.' : 'Trying part counts.') + ' How is your mood now?</p>' + feelRow('qAfter') + '<p class="result-note" id="qRes"></p><div class="row-gap"><button class="btn btn-soft" id="qAgain">Another quest</button></div></div>';
      Array.prototype.forEach.call(stage.querySelectorAll('[data-f]'), function (b) {
        b.addEventListener('click', function () {
          var a = +b.dataset.f, r = stage.querySelector('#qRes');
          if (before === null) r.textContent = 'Now: ' + FEEL_WORDS[a] + '. Thank you for checking.';
          else if (a > before) r.textContent = 'Before: ' + FEEL_WORDS[before] + '. Now: ' + FEEL_WORDS[a] + '. Doing something small moved it a little.';
          else r.textContent = 'Before: ' + FEEL_WORDS[before] + '. Now: ' + FEEL_WORDS[a] + '. Mood can be slow to follow. The action still counts.';
          Array.prototype.forEach.call(stage.querySelectorAll('[data-f]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        });
      });
      stage.querySelector('#qAgain').addEventListener('click', function () { before = null; card = null; beforeStep(); });
      if (completed === 2) T.shine('quest', 'map', 'quest');
      else T.say(T.pick(['That was brave. Small things are real things.', 'You moved. I saw it.']), 'proud', 3500);
      if (completed === 1) T.askHelped('quest', finishBlock(g));
    }
    beforeStep();
  };

  /* ================================================================ */
  /* COPD 1 — Dandelion puff (pursed-lip breathing pacer)              */
  /* ================================================================ */
  GAMES.dandelion = function (m) {
    var pattern = [2, 4], rounds = 6, round = 0, running = false, phase = '', t0 = 0, raf = 0, steady = 0, holdMs = 0, holding = false, holdStart = 0;
    var mic = { on: false, stream: null, an: null, data: null, base: 0, level: 0, exMs: 0, last: 0 };
    var g = h('<div class="game">' +
      head('tag-lung', 'Breathing', 'Dandelion puff', 'Pursed-lip breathing: breathe in through your nose for 2, then breathe out slowly through pursed lips, like blowing on a candle, for 4. Each slow breath out sends seeds flying.',
        'Pursed-lip breathing is a standard technique taught in lung care and pulmonary rehab. Breathe out about twice as long as you breathe in. Do not force the air out, and do not hold your breath.') +
      '<div class="redflags" role="note"><b>Stop and rest if you feel dizzy or light-headed.</b> Start again when it passes. If you have chest pain, or breathing that is quickly getting worse, call <a href="tel:911">911</a>.</div>' +
      '<div class="scene dandelion-scene"><svg viewBox="0 0 400 220" id="dnSvg" aria-hidden="true"><path d="M200 215 Q196 160 200 110" stroke="#6FA279" stroke-width="4" fill="none"/><g id="dnSeeds"></g><circle cx="200" cy="110" r="6" fill="#B8A06A"/></svg></div>' +
      '<p class="breath-phase" id="dnPhase" aria-live="polite">Sit comfortably. Relax your shoulders.</p>' +
      '<p class="breath-count" id="dnCount"></p>' +
      '<div class="round-dots" id="dnDots" aria-hidden="true"></div>' +
      '<fieldset><legend>Pace</legend><div class="seg seg-wide" role="radiogroup" aria-label="Breathing pace"><button type="button" role="radio" data-p="2-4">In 2 · Out 4</button><button type="button" role="radio" data-p="3-6">In 3 · Out 6</button><button type="button" role="radio" data-p="2-3">In 2 · Out 3<small>easier</small></button></div></fieldset>' +
      '<fieldset><legend>How many breaths?</legend><div class="seg seg-wide" role="radiogroup" aria-label="Breaths"><button type="button" role="radio" data-r="4">4</button><button type="button" role="radio" data-r="6">6</button><button type="button" role="radio" data-r="10">10</button></div></fieldset>' +
      '<p class="hint">Want to play along? Press and hold the big button while you breathe out. Or turn on the microphone and blow softly toward it. The game listens for a long, gentle breath, not a hard one. Nothing is recorded or sent.</p>' +
      '<div class="row-gap"><button class="btn btn-primary" id="dnStart">Start</button><button class="btn btn-soft" id="dnHold" disabled>Hold while breathing out</button><button class="btn btn-ghost" id="dnMic">Use microphone</button></div>' +
      '<div class="mic-meter" id="dnMeter" hidden><span></span></div>' +
      '</div>');
    m.appendChild(g);
    var seedsG = g.querySelector('#dnSeeds'), seedEls = [];
    function buildSeeds() {
      seedsG.innerHTML = ''; seedEls = [];
      var n = rounds * 6;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2, r = 34 + (i % 3) * 6, x = 200 + Math.cos(a) * r, y = 110 + Math.sin(a) * r;
        var s = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        s.innerHTML = '<line x1="200" y1="110" x2="' + x + '" y2="' + y + '" stroke="#CFC6B0" stroke-width="1.2"/><circle cx="' + x + '" cy="' + y + '" r="3.2" fill="#FFFFFF" stroke="#CFC6B0"/>';
        s.style.transition = 'transform 2.4s ease-out, opacity 2.4s'; seedsG.appendChild(s); seedEls.push(s);
      }
    }
    function blowSeeds(k) {
      for (var i = 0; i < k && seedEls.length; i++) {
        var s = seedEls.splice(Math.floor(Math.random() * seedEls.length), 1)[0];
        if (T.motionOK()) { s.style.transform = 'translate(' + (80 + Math.random() * 120) + 'px,' + (-40 - Math.random() * 60) + 'px)'; s.style.opacity = '0'; }
        else s.style.opacity = '0';
      }
    }
    function bindSegLocal(attr, get, set) {
      var bs = g.querySelectorAll('[data-' + attr + ']');
      function p() { Array.prototype.forEach.call(bs, function (b) { b.setAttribute('aria-checked', b.dataset[attr] === get() ? 'true' : 'false'); }); }
      Array.prototype.forEach.call(bs, function (b) { b.addEventListener('click', function () { if (running) return; set(b.dataset[attr]); p(); }); }); p();
    }
    bindSegLocal('p', function () { return pattern.join('-'); }, function (v) { pattern = v.split('-').map(Number); });
    bindSegLocal('r', function () { return String(rounds); }, function (v) { rounds = +v; buildSeeds(); dots(); });
    function dots() { g.querySelector('#dnDots').innerHTML = Array.apply(null, Array(rounds)).map(function (_, i) { return '<span class="' + (i < round ? 'on' : '') + '"></span>'; }).join(''); }
    buildSeeds(); dots();
    var holdBtn = g.querySelector('#dnHold');
    function holdOn(e) { if (e) e.preventDefault(); if (!running) return; holding = true; holdStart = performance.now(); holdBtn.setAttribute('aria-pressed', 'true'); }
    function holdOff() { if (!holding) return; holding = false; if (phase === 'out') holdMs += performance.now() - holdStart; holdBtn.setAttribute('aria-pressed', 'false'); }
    holdBtn.addEventListener('pointerdown', holdOn); holdBtn.addEventListener('pointerup', holdOff); holdBtn.addEventListener('pointerleave', holdOff);
    holdBtn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) holdOn(e); });
    holdBtn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') holdOff(); });

    g.querySelector('#dnMic').addEventListener('click', function () {
      var btn = this;
      if (mic.on) { stopMic(); btn.textContent = 'Use microphone'; return; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { btn.textContent = 'Microphone not available'; btn.disabled = true; return; }
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }).then(function (st) {
        var c = T.audio(); mic.stream = st; mic.an = c.createAnalyser(); mic.an.fftSize = 1024;
        c.createMediaStreamSource(st).connect(mic.an); mic.data = new Uint8Array(mic.an.fftSize); mic.on = true; mic.base = 0;
        btn.textContent = 'Stop microphone'; g.querySelector('#dnMeter').hidden = false;
        var samples = [], t = performance.now();
        (function cal() { if (!mic.on) return; var l = level(); samples.push(l); if (performance.now() - t < 1200) requestAnimationFrame(cal); else { mic.base = samples.reduce(function (a, b) { return a + b; }, 0) / samples.length; } })();
      }).catch(function () { btn.textContent = 'Microphone blocked. Use the hold button.'; btn.disabled = true; });
    });
    function level() { mic.an.getByteTimeDomainData(mic.data); var s = 0; for (var i = 0; i < mic.data.length; i++) { var v = (mic.data[i] - 128) / 128; s += v * v; } return Math.sqrt(s / mic.data.length); }
    function stopMic() { mic.on = false; if (mic.stream) mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.stream = null; g.querySelector('#dnMeter').hidden = true; }

    var tooHardWarned = false;
    function loop(now) {
      if (!running) return;
      var el = (now - t0) / 1000, inS = pattern[0], outS = pattern[1], restS = 1.5;
      var p, left;
      if (el < inS) { p = 'in'; left = Math.ceil(inS - el); }
      else if (el < inS + outS) { p = 'out'; left = Math.ceil(inS + outS - el); }
      else if (el < inS + outS + restS) { p = 'rest'; left = 0; }
      else { endRound(); return; }
      if (p !== phase) {
        if (phase === 'out' && holding) { holdMs += now - holdStart; holdStart = now; }
        phase = p;
        if (p === 'in') { g.querySelector('#dnPhase').textContent = 'Breathe in through your nose'; T.softTone(392, 0.4); }
        if (p === 'out') { g.querySelector('#dnPhase').textContent = 'Purse your lips · breathe out slowly'; T.softTone(330, 0.6); if (holding) holdStart = now; }
        if (p === 'rest') g.querySelector('#dnPhase').textContent = 'Breathe normally';
      }
      g.querySelector('#dnCount').textContent = p === 'rest' ? '' : (p === 'in' ? 'in · ' : 'out · ') + (p === 'in' ? (inS - left + 1) : (outS - left + 1)) + ' of ' + (p === 'in' ? inS : outS);
      if (mic.on && mic.an) {
        var lv = level(), rel = Math.max(0, lv - mic.base);
        g.querySelector('#dnMeter span').style.width = Math.min(100, rel * 900) + '%';
        if (p === 'out') {
          var dt = now - (mic.last || now);
          if (rel > 0.012 && rel < 0.12) mic.exMs += dt; /* gentle and steady */
          if (rel >= 0.18 && !tooHardWarned) { tooHardWarned = true; T.say('Softer is better. Like making a candle flicker, not blowing it out.', 'calm', 3500); }
        }
        mic.last = now;
      }
      raf = requestAnimationFrame(loop);
    }
    function endRound() {
      var outMs = pattern[1] * 1000;
      if (holding) { holdMs += performance.now() - holdStart; holdStart = performance.now(); }
      var good = mic.on ? mic.exMs >= outMs * 0.75 : holdMs >= outMs * 0.75;
      var tracked = mic.on || holdMs > 0;
      if (good) steady++;
      blowSeeds(good || !tracked ? 6 : 4);
      round++; dots(); holdMs = 0; mic.exMs = 0; mic.last = 0;
      if (round >= rounds) { finish(); return; }
      t0 = performance.now(); phase = ''; raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running) return;
      T.audio(); running = true; round = 0; steady = 0; holdMs = 0; tooHardWarned = false; buildSeeds(); dots();
      g.querySelector('#dnStart').textContent = 'Stop'; holdBtn.disabled = false;
      T.setBaseMood('calm'); T.say('Breathe with me. Shoulders down. Nice and slow.', 'calm', 3500);
      t0 = performance.now() + 600; phase = ''; raf = requestAnimationFrame(loop);
    }
    function stop(early) {
      running = false; cancelAnimationFrame(raf); holdBtn.disabled = true; g.querySelector('#dnStart').textContent = 'Start again';
      g.querySelector('#dnCount').textContent = '';
      if (early) { g.querySelector('#dnPhase').textContent = 'Stopped. Breathe normally.'; if (round >= 2) { T.award({ xp: 2, seeds: round }); T.recordPlay('dandelion'); } }
    }
    function finish() {
      stop(false); blowSeeds(999);
      g.querySelector('#dnPhase').textContent = 'All seeds are flying. Breathe normally.';
      T.award({ xp: 4 + Math.min(6, rounds), seeds: rounds * 2 }); T.earnBadge('breeze'); T.recordPlay('dandelion'); T.chime();
      var tracked = steady > 0;
      if (tracked && steady >= Math.ceil(rounds * 0.8)) T.shine('dandelion', 'pinwheel', 'breeze');
      else T.say(tracked ? 'You did ' + rounds + ' slow breaths. ' + steady + ' were long and steady.' : 'You did ' + rounds + ' slow breaths with me. Your breathing helps me feel calm too.', 'proud', 4500);
      T.askHelped('dandelion', finishBlock(g));
    }
    g.querySelector('#dnStart').addEventListener('click', function () { running ? stop(true) : start(); });
    return function () { running = false; cancelAnimationFrame(raf); stopMic(); };
  };

  /* ================================================================ */
  /* COPD 2 — Paced stroll (walk / rest intervals + talk test)         */
  /* ================================================================ */
  var BORG = [[0, 'Nothing'], [2, 'Light'], [3, 'Medium'], [5, 'Strong'], [7, 'Very strong'], [10, 'Hardest']];
  GAMES.stroll = function (m) {
    var walkMin = 2, restMin = 1, rounds = 3, seated = false, cur = 0, phase = 'idle', endAt = 0, tick = null, checks = 0, rested = 0, beat = null;
    var g = h('<div class="game">' +
      head('tag-lung', 'Breathing', 'Paced stroll', 'Walk with your pet for a short time, then rest. After each walk, tell your pet how your breathing feels. Walking around your home counts.',
        'Pulmonary rehab programs use short, paced activity with planned rest. Some breathlessness is okay if you can still talk. Follow your own care team’s plan first.') +
      '<div class="redflags" role="note"><b>Not today if</b> you have a fever, chest pain, feel dizzy or weak, or are more short of breath than usual. If you use oxygen, use it while you walk.<br><b>Call <a href="tel:911">911</a></b> for chest pain or pressure, breathing that is severe or quickly getting worse, feeling very dizzy, or if you cannot talk.</div>' +
      '<div class="scene stroll-scene"><svg viewBox="0 0 400 140" aria-hidden="true"><path id="slPath" d="M20 110 C 100 70, 160 130, 240 90 S 360 70, 380 100" stroke="#CFC6B0" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="2 12"/><g id="slPet"><ellipse cx="0" cy="0" rx="14" ry="12" fill="var(--pet)"/><circle cx="-4" cy="-2" r="1.8" fill="#2B3630"/><circle cx="4" cy="-2" r="1.8" fill="#2B3630"/><path d="M0 -12 q2 -8 7 -10" stroke="#5E8C68" stroke-width="2" fill="none"/></g></svg></div>' +
      '<div class="stroll-status"><span class="stroll-phase" id="slPhase" aria-live="polite">Ready</span><span class="hint" id="slSub"></span></div>' +
      '<div id="slSetup" class="game">' +
      '<fieldset><legend>Walk for</legend><div class="seg seg-wide" role="radiogroup" aria-label="Walk minutes"><button type="button" role="radio" data-wm="1">1 min</button><button type="button" role="radio" data-wm="2">2 min</button><button type="button" role="radio" data-wm="3">3 min</button><button type="button" role="radio" data-wm="5">5 min</button></div></fieldset>' +
      '<fieldset><legend>Rest for</legend><div class="seg seg-wide" role="radiogroup" aria-label="Rest minutes"><button type="button" role="radio" data-rm="1">1 min</button><button type="button" role="radio" data-rm="2">2 min</button><button type="button" role="radio" data-rm="3">3 min</button></div></fieldset>' +
      '<fieldset><legend>Rounds</legend><div class="seg seg-wide" role="radiogroup" aria-label="Rounds"><button type="button" role="radio" data-rn="2">2</button><button type="button" role="radio" data-rn="3">3</button><button type="button" role="radio" data-rn="5">5</button></div></fieldset>' +
      '<label class="toggle"><input type="checkbox" id="slSeated" /><span class="toggle-ui" aria-hidden="true"></span><span>Seated version (march in your chair)</span></label>' +
      '<label class="toggle"><input type="checkbox" id="slOk" /><span class="toggle-ui" aria-hidden="true"></span><span>I feel okay to move today</span></label>' +
      '</div>' +
      '<div id="slCheck" hidden></div>' +
      '<div class="row-gap"><button class="btn btn-primary" id="slStart" disabled>Start</button><button class="btn btn-ghost" id="slStop" hidden>Stop and rest</button></div>' +
      '<p class="hint">While walking, try paced breathing: breathe in for 1 step, out through pursed lips for 2 steps.</p></div>');
    m.appendChild(g);
    function segLocal(attr, get, set) {
      var bs = g.querySelectorAll('[data-' + attr + ']');
      function p() { Array.prototype.forEach.call(bs, function (b) { b.setAttribute('aria-checked', b.dataset[attr] === String(get()) ? 'true' : 'false'); }); }
      Array.prototype.forEach.call(bs, function (b) { b.addEventListener('click', function () { set(+b.dataset[attr]); p(); }); }); p();
    }
    segLocal('wm', function () { return walkMin; }, function (v) { walkMin = v; });
    segLocal('rm', function () { return restMin; }, function (v) { restMin = v; });
    segLocal('rn', function () { return rounds; }, function (v) { rounds = v; });
    g.querySelector('#slSeated').addEventListener('change', function () { seated = this.checked; });
    g.querySelector('#slOk').addEventListener('change', function () { g.querySelector('#slStart').disabled = !this.checked; });
    var path = g.querySelector('#slPath'), petG = g.querySelector('#slPet'), plen = path.getTotalLength();
    function placePet(frac) { var pt = path.getPointAtLength(plen * Math.max(0, Math.min(1, frac))); petG.setAttribute('transform', 'translate(' + pt.x + ',' + (pt.y - 14) + ')'); }
    placePet(0);
    function fmt(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    function setPhase(p, mins) {
      phase = p; endAt = Date.now() + mins * 60000;
      g.querySelector('#slPhase').textContent = p === 'walk' ? (seated ? 'March in your chair' : 'Walk with ' + T.petName()) : 'Rest';
      T.setBaseMood(p === 'walk' ? 'happy' : 'calm');
      T.softTone(p === 'walk' ? 440 : 330, 0.6);
    }
    function totalMs() { return rounds * walkMin * 60000; }
    var walkedMs = 0, lastT = 0;
    function loop() {
      var now = Date.now(), left = endAt - now;
      if (phase === 'walk') { walkedMs += now - lastT; placePet(walkedMs / totalMs()); }
      lastT = now;
      g.querySelector('#slSub').textContent = fmt(left) + ' left · round ' + (cur + 1) + ' of ' + rounds;
      if (left <= 0) {
        if (phase === 'walk') { clearInterval(tick); askCheck(); }
        else if (phase === 'rest') { cur++; if (cur >= rounds) finish(true); else setPhase('walk', walkMin); }
      }
    }
    function askCheck() {
      phase = 'check';
      var c = g.querySelector('#slCheck'); c.hidden = false;
      g.querySelector('#slPhase').textContent = 'Check in with ' + T.petName();
      c.innerHTML = '<fieldset><legend>How hard is your breathing right now?</legend><div class="borg">' + BORG.map(function (b) { return '<button type="button" data-borg="' + b[0] + '"><b>' + b[0] + '</b>' + b[1] + '</button>'; }).join('') + '</div></fieldset>' +
        '<fieldset><legend>Can you talk in short sentences?</legend><div class="row-gap"><button type="button" class="chip" data-talk="yes">Yes</button><button type="button" class="chip" data-talk="no">Not really</button></div></fieldset>' +
        '<p class="result-note" id="slAdvice"></p><div class="row-gap"><button type="button" class="btn btn-primary" id="slGo" disabled>Rest now</button></div>';
      var val = null, talk = null;
      function upd() {
        var adv = c.querySelector('#slAdvice'), go = c.querySelector('#slGo');
        if (val === null || talk === null) return;
        go.disabled = false;
        if (talk === 'no' || val >= 7) {
          adv.innerHTML = 'Thank you for telling me. Let us take a longer rest and do pursed-lip breathing. If it does not get better with rest, or you feel chest pain or very dizzy, call <a href="tel:911">911</a>. Listening to your body is the right move.';
          go.textContent = 'Take a longer rest'; restExtra = 1; rested++;
        } else if (val >= 5) { adv.textContent = 'That is strong. Rest, breathe out slowly, and walk a bit slower next round.'; go.textContent = 'Rest now'; restExtra = 0; }
        else { adv.textContent = 'Good. This is a nice, steady pace.'; go.textContent = 'Rest now'; restExtra = 0; }
      }
      var restExtra = 0;
      Array.prototype.forEach.call(c.querySelectorAll('[data-borg]'), function (b) { b.addEventListener('click', function () { val = +b.dataset.borg; Array.prototype.forEach.call(c.querySelectorAll('[data-borg]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); upd(); }); });
      Array.prototype.forEach.call(c.querySelectorAll('[data-talk]'), function (b) { b.addEventListener('click', function () { talk = b.dataset.talk; Array.prototype.forEach.call(c.querySelectorAll('[data-talk]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); upd(); }); });
      c.querySelector('#slGo').addEventListener('click', function () {
        checks++; c.hidden = true;
        T.award({ xp: 2, seeds: 2 });
        if (cur + 1 >= rounds && !restExtra) { finish(true); return; }
        setPhase('rest', restMin + restExtra); lastT = Date.now(); tick = setInterval(loop, 500);
        T.say(restExtra ? 'Rest as long as you need. I am resting too.' : T.pick(['Rest time. Breathe out slow.', 'Nice walk. Now we rest.']), 'calm', 3000);
      });
    }
    function start() {
      cur = 0; checks = 0; rested = 0; walkedMs = 0; placePet(0);
      g.querySelector('#slSetup').hidden = true; g.querySelector('#slStart').hidden = true; g.querySelector('#slStop').hidden = false;
      setPhase('walk', walkMin); lastT = Date.now(); clearInterval(tick); tick = setInterval(loop, 500); loop();
      T.say(seated ? 'Let us march in place. Easy pace.' : 'Let us go. Slow is good. I will keep the time.', 'happy', 3000);
    }
    function finish(full) {
      clearInterval(tick); phase = 'done';
      g.querySelector('#slStop').hidden = true; g.querySelector('#slCheck').hidden = true;
      g.querySelector('#slPhase').textContent = full ? 'Stroll complete' : 'Resting now';
      g.querySelector('#slSub').textContent = '';
      T.setBaseMood('content');
      var walkedMin = Math.round(walkedMs / 60000);
      T.award({ xp: full ? 6 + rounds : Math.max(2, walkedMin), seeds: Math.max(2, walkedMin * 2) });
      T.recordPlay('stroll');
      if (full) {
        T.earnBadge('boot'); T.chime();
        if (checks >= rounds) T.shine('stroll', 'scarf', 'boot');
        else T.say('We walked ' + walkedMin + ' minutes together. That is good for both of us.', 'proud', 4000);
      } else T.say('Stopping to rest is smart. You still moved.', 'calm', 4000);
      T.askHelped('stroll', finishBlock(g));
    }
    g.querySelector('#slStart').addEventListener('click', start);
    g.querySelector('#slStop').addEventListener('click', function () { finish(false); });
    return function () { clearInterval(tick); clearInterval(beat); };
  };

  window.TendGames = { open: open, close: close };
})();
