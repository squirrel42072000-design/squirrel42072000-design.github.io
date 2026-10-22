/* Tend — core engine.
 * Pet care routines, focus naps, Pebble path (task breaker), calm corner,
 * XP / badges / rare items, and the pet's game suggestions.
 * Plain script, no build step. Games live in games.js and use window.Tend.
 *
 * Storage: in-memory by default. If persist.js is present (GitHub Pages
 * install), window.TendPersist saves progress on this device and, inside
 * Rootling, reads the user's own pet name, picture and chosen support needs.
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var P = window.TendPersist || null;
  var root = document.documentElement;
  var uid = function () { return Math.random().toString(36).slice(2, 9); };
  function todayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  /* ------------------------------------------------------------------ */
  /* Data                                                                */
  /* ------------------------------------------------------------------ */
  var PET_FRAMES = [
    [/water|drink|hydrat/i, "Fill {pet}'s water bowl"],
    [/breakfast|lunch|dinner|snack|eat|meal|food/i, 'Share a snack with {pet}'],
    [/teeth|brush|floss/i, "Polish {pet}'s leaves until they shine"],
    [/shower|bath|wash (face|up)/i, 'Give {pet} a splashy bath'],
    [/med|pill|vitamin|inhaler/i, "Give {pet} their dewdrop"],
    [/dress|clothes|outfit/i, "Pick {pet}'s outfit for the day"],
    [/bed|sleep|nap/i, 'Tuck {pet} into the moss bed'],
    [/homework|study|read|class|assignment/i, 'Read {pet} a story'],
    [/clean|tidy|room|desk|dish|laundry/i, 'Clear a path so {pet} can roll'],
    [/walk|outside|sun|fresh air/i, 'Take {pet} for a sunshine walk'],
    [/phone|screen|charge/i, 'Put the glowing rock to bed'],
    [/pack|bag|backpack|keys/i, "Pack {pet}'s adventure bag"],
    [/stretch|exercise|move|workout|dance/i, 'Do zoomies with {pet}'],
    [/plan|calendar|tomorrow|list/i, 'Look at the map with {pet}'],
    [/breath/i, 'Blow a dandelion with {pet}']
  ];
  function petFrame(real) {
    for (var i = 0; i < PET_FRAMES.length; i++) if (PET_FRAMES[i][0].test(real)) return PET_FRAMES[i][1];
    return 'Help {pet} with: ' + real.charAt(0).toLowerCase() + real.slice(1);
  }
  function T(real, mins, pet) { return { id: uid(), real: real, pet: pet || petFrame(real), mins: mins }; }
  function defaultRoutines() {
    return [
      { id: 'morning', name: 'Morning', tasks: [T('Drink a glass of water', 1), T('Take medicine, if you have any', 1), T('Brush your teeth', 2), T('Get dressed', 5), T('Eat something for breakfast', 10), T('Pack your bag', 3)] },
      { id: 'afternoon', name: 'Afternoon', tasks: [T('Eat lunch', 15), T('Drink water', 1), T('Move your body for 5 minutes', 5), T("Look at tomorrow's plan", 3)] },
      { id: 'evening', name: 'Evening', tasks: [T('Tidy one surface', 5), T('Take a shower', 10), T('Brush your teeth', 2), T('Put your phone on the charger', 1), T('Get into bed', 2)] }
    ];
  }

  /* Growth (Tend's own pet look). XP also flows to Rootling if installed. */
  var STAGES = [
    { id: 1, name: 'Sprout', at: 0 }, { id: 2, name: 'Leafling', at: 40 },
    { id: 3, name: 'Bramble', at: 120 }, { id: 4, name: 'Blossom', at: 260 }
  ];

  /* Wardrobe: bought with seeds, or rare items earned by shining in games. */
  var ITEMS = {
    glasses: { name: 'Round glasses', cost: 25 },
    bow: { name: 'Clay bow', cost: 35 },
    cap: { name: 'Acorn cap', cost: 50 },
    crown: { name: 'Flower crown', cost: 80 },
    pinwheel: { name: 'Breeze pinwheel', rare: true, from: 'Dandelion puff' },
    scarf: { name: 'Trail scarf', rare: true, from: 'Paced stroll' },
    star: { name: 'Star clip', rare: true, from: 'Glimmer garden' },
    nightcap: { name: 'Moon nightcap', rare: true, from: 'Focus nap' },
    charm: { name: 'Cloud charm', rare: true, from: 'Worry sorter or Leaves on a stream' },
    map: { name: 'Explorer map', rare: true, from: 'Tiny quest or Pebble path' }
  };

  /* Badges: earned by playing. Turn one in for XP now, or save it: in Adventures
   * (coming soon) each badge becomes the special move listed here. */
  var BADGES = {
    care: { name: 'Care heart', move: 'Warm hug', kind: 'heal', power: 6, from: 'Finish a routine' },
    nap: { name: 'Nap moon', move: 'Dream beam', kind: 'hit', power: 7, from: 'Finish a focus nap' },
    pebble: { name: 'Pebble', move: 'Pebble toss', kind: 'hit', power: 5, from: 'Finish a Pebble path' },
    sorted: { name: 'Sorted stone', move: 'Sort it out', kind: 'hit', power: 8, from: 'Worry sorter' },
    leaf: { name: 'Drift leaf', move: 'Let it pass', kind: 'heal', power: 8, from: 'Leaves on a stream' },
    glimmer: { name: 'Glimmer star', move: 'Little light', kind: 'both', power: 5, from: 'Glimmer garden' },
    quest: { name: 'Quest map', move: 'Small brave step', kind: 'hit', power: 7, from: 'Tiny quest' },
    breeze: { name: 'Breeze puff', move: 'Long breath out', kind: 'hit', power: 9, from: 'Dandelion puff' },
    boot: { name: 'Trail boot', move: 'Steady pace', kind: 'shield', power: 1, from: 'Paced stroll' }
  };
  var TURN_IN_XP = 5, SHINE_TURN_IN_XP = 12;

  /* Game catalog for suggestions. needs = support needs the game is built for. */
  var GAMES = {
    sorter: { name: 'Worry sorter', needs: ['worry'], tab: 'games' },
    stream: { name: 'Leaves on a stream', needs: ['worry', 'senses'], tab: 'games', evening: true },
    glimmer: { name: 'Glimmer garden', needs: ['lowmood'], tab: 'games', evening: true },
    quest: { name: 'Tiny quest', needs: ['lowmood', 'start'], tab: 'games' },
    dandelion: { name: 'Dandelion puff', needs: ['breath', 'worry'], tab: 'games' },
    stroll: { name: 'Paced stroll', needs: ['breath', 'lowmood'], tab: 'games', day: true },
    focus: { name: 'Focus nap', needs: ['focus', 'start'], tab: 'focus' },
    pebble: { name: 'Pebble path', needs: ['start', 'focus'], tab: 'break' },
    care: { name: 'Daily care', needs: ['routine'], tab: 'care', morning: true },
    breathe: { name: 'Breathe with your pet', needs: ['senses', 'worry'], tab: 'calm' }
  };
  var HELP_NEEDS = [
    { id: 'start', label: 'Starting things' }, { id: 'focus', label: 'Staying with one thing' },
    { id: 'routine', label: 'Steady routines' }, { id: 'senses', label: 'Senses and overwhelm' },
    { id: 'worry', label: 'Worry' }, { id: 'lowmood', label: 'Low mood or energy' },
    { id: 'breath', label: 'Easier breathing' }
  ];
  /* Rootling's own ids (chosen by the user there) mapped to Tend needs. */
  var ROOTLING_MAP = {
    adhd: ['focus', 'start', 'routine'], autism: ['senses', 'routine'], anxiety: ['worry'], lowmood: ['lowmood'], depression: ['lowmood'],
    copd: ['breath'], asthma: ['breath'], focus: ['focus', 'start'], calm: ['worry', 'senses'], grounding: ['worry', 'senses'],
    lowdemand: ['start', 'lowmood'], mood: ['lowmood'], movement: ['lowmood'], water: ['routine'],
    executive: ['start'], attention: ['focus'], sensory: ['senses'], feelings: ['worry', 'lowmood'], routine: ['routine'], sleep: ['senses']
  };
  var FEEL_MAP = {
    overwhelmed: ['breathe', 'stream', 'dandelion'], restless: ['stroll', 'sorter', 'focus'],
    tired: ['quest', 'glimmer', 'care'], foggy: ['pebble', 'quest', 'focus'], okay: ['glimmer', 'focus', 'quest']
  };

  function defaultState() {
    return {
      v: 2, petName: 'Mossy', petColor: 'sage', seeds: 0, xp: 0, xpOutbox: 0,
      owned: [], wearing: [], badges: {}, shineBadges: {},
      settings: { framing: 'both', sound: false, motion: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'on', tsize: 'm', readable: false, lowStim: false, predictable: false, theme: 'light', tstyle: 'numbers', halfway: false, helpWith: [] },
      routines: defaultRoutines(), activeRoutine: null,
      day: todayKey(), done: {}, today: { care: 0, focus: 0, steps: 0, xp: 0 }, focusLog: [],
      breaker: { task: '', energy: 'med', steps: [], cur: 0, view: 'one' },
      games: {}, feel: null, glimmers: [], routineBadgeDay: {}
    };
  }

  var state = defaultState();
  var rootling = null; /* { petName, species, portrait, needs[] } when inside Rootling */
  try {
    var loaded = P && P.load ? P.load() : null;
    if (loaded && loaded.v) state = merge(defaultState(), loaded);
  } catch (e) { /* start fresh */ }
  try { rootling = P && P.rootling ? P.rootling() : null; } catch (e) { rootling = null; }
  if (rootling && rootling.petName) state.petName = rootling.petName;

  function merge(base, over) {
    Object.keys(over).forEach(function (k) {
      if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) base[k] = merge(base[k], over[k]);
      else base[k] = over[k];
    });
    return base;
  }
  function newDayCheck() {
    if (state.day !== todayKey()) {
      state.day = todayKey(); state.done = {}; state.focusLog = []; state.today = { care: 0, focus: 0, steps: 0, xp: 0 }; state.feel = null;
    }
  }
  newDayCheck();
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { try { if (P && P.save) P.save(state); } catch (e) { /* in-memory only */ } }, 150);
  }
  function petName() { return state.petName || 'your pet'; }
  function fill(s) { return String(s).replace(/\{pet\}/g, petName()); }

  /* ------------------------------------------------------------------ */
  /* Sound (off by default; Web Audio, generated — no files)             */
  /* ------------------------------------------------------------------ */
  var actx = null;
  function ctx() { if (!actx) { var C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
  function chime(force) {
    if (!state.settings.sound && !force) return;
    var c = ctx(); if (!c) return;
    [523.25, 659.25, 783.99].forEach(function (f, i) {
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.18;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.3);
    });
  }
  function softTone(freq, dur) {
    if (!state.settings.sound) return;
    var c = ctx(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'sine'; o.frequency.value = freq || 440;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.6));
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + (dur || 0.6) + 0.1);
  }
  var noise = { node: null, gain: null, color: 'brown', on: false };
  function makeNoiseBuffer(c, color) {
    var len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    var last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      if (color === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else if (color === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      } else d[i] = w * 0.25;
    }
    return buf;
  }
  function startNoise() {
    var c = ctx(); if (!c) return;
    stopNoise(true);
    var src = c.createBufferSource(); src.buffer = makeNoiseBuffer(c, noise.color); src.loop = true;
    var g = c.createGain(); g.gain.value = 0;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = noise.color === 'white' ? 3500 : 1200;
    src.connect(lp).connect(g).connect(c.destination); src.start();
    g.gain.linearRampToValueAtTime(($('noiseVol').value / 100) * 0.5, c.currentTime + 1.5);
    noise.node = src; noise.gain = g; noise.on = true;
  }
  function stopNoise(quick) {
    if (noise.node) {
      var n = noise.node, g = noise.gain, c = ctx();
      if (quick) { try { n.stop(); } catch (e) {} }
      else { g.gain.linearRampToValueAtTime(0, c.currentTime + 0.8); setTimeout(function () { try { n.stop(); } catch (e) {} }, 900); }
    }
    noise.node = null; noise.on = false;
  }

  /* ------------------------------------------------------------------ */
  /* Pet                                                                 */
  /* ------------------------------------------------------------------ */
  var petEl = $('pet'), bubbleEl = $('bubble');
  var baseMood = 'content', moodTimer = null, bubbleTimer = null;
  function setMood(m, ms) {
    petEl.classList.remove('mood-content', 'mood-happy', 'mood-proud', 'mood-sleep', 'mood-calm', 'mood-think');
    petEl.classList.add('mood-' + m);
    var wrap = $('petWrap'); wrap.dataset.mood = m;
    clearTimeout(moodTimer);
    if (ms) moodTimer = setTimeout(function () { setMood(baseMood); }, ms);
  }
  function setBaseMood(m) { baseMood = m; setMood(m); }
  function say(text, mood, ms) {
    bubbleEl.textContent = fill(text);
    if (mood) setMood(mood, ms || 3500);
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { if (!focus.running) bubbleEl.textContent = ''; }, 9000);
  }
  function pick(arr) { return state.settings.predictable ? arr[0] : arr[Math.floor(Math.random() * arr.length)]; }
  function motionOK() { return state.settings.motion === 'on' && !state.settings.lowStim && !matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function bounce() {
    if (!motionOK()) return;
    petEl.classList.remove('bounce'); void petEl.getBoundingClientRect(); petEl.classList.add('bounce');
    setTimeout(function () { petEl.classList.remove('bounce'); }, 800);
  }
  function particles(kind, n) {
    if (!motionOK()) return;
    var box = $('particles');
    for (var i = 0; i < (n || 5); i++) {
      var p = document.createElement('span');
      p.className = 'particle' + (kind === 'seed' ? ' seed' : '');
      p.style.left = (35 + Math.random() * 30) + '%';
      p.style.animationDelay = (i * 0.12) + 's';
      box.appendChild(p);
      setTimeout(function (el) { return function () { el.remove(); }; }(p), 2400);
    }
  }
  function stageFor(xp) { var s = STAGES[0]; STAGES.forEach(function (x) { if (xp >= x.at) s = x; }); return s; }
  function renderPet() {
    root.dataset.pet = state.petColor;
    var st = stageFor(state.xp);
    petEl.classList.remove('stage-1', 'stage-2', 'stage-3', 'stage-4');
    petEl.classList.add('stage-' + st.id);
    Object.keys(ITEMS).forEach(function (k) { petEl.classList.toggle('wear-' + k, state.wearing.indexOf(k) !== -1); });
    $('petName').textContent = state.petName;
    $$('[data-pet-name]').forEach(function (el) { el.textContent = state.petName; });
    $('petTitle').textContent = state.petName + ', your companion';
    $('stageLabel').textContent = rootling ? 'Level ' + (1 + Math.floor(state.xp / 50)) : st.name;
    var next = STAGES.filter(function (x) { return x.at > state.xp; })[0];
    if (rootling) {
      var lvl = 1 + Math.floor(state.xp / 50), into = state.xp % 50;
      $('growthFill').style.width = (into / 50 * 100) + '%';
      $('growthText').textContent = state.xp + ' Tend XP · ' + (50 - into) + ' more to level ' + (lvl + 1) + ' · also grows ' + petName() + ' in Rootling';
    } else if (next) {
      var prev = st.at, pct = ((state.xp - prev) / (next.at - prev)) * 100;
      $('growthFill').style.width = clamp(pct, 0, 100) + '%';
      $('growthText').textContent = state.xp + ' XP · ' + (next.at - state.xp) + ' more to ' + next.name;
    } else { $('growthFill').style.width = '100%'; $('growthText').textContent = state.xp + ' XP · fully grown, still growing closer'; }
    $('seedCount').textContent = state.seeds;
    $('todayCare').textContent = state.today.care;
    $('todayFocus').textContent = state.today.focus;
    $('todaySteps').textContent = state.today.steps;
    /* Rootling portrait: show the user's own pet picture when we have one. */
    var img = $('petPortrait');
    if (rootling && rootling.portrait) {
      if (!img) {
        img = document.createElement('img'); img.id = 'petPortrait'; img.className = 'pet-portrait'; img.alt = '';
        img.onerror = function () { $('petWrap').classList.remove('has-portrait'); };
        $('petWrap').insertBefore(img, $('pet'));
        var tags = document.createElement('div'); tags.className = 'worn-tags'; tags.id = 'wornTags'; $('petWrap').appendChild(tags);
      }
      img.src = rootling.portrait;
      $('petWrap').classList.add('has-portrait');
      $('wornTags').innerHTML = state.wearing.map(function (k) { return '<span class="worn-tag">' + esc(ITEMS[k].name) + '</span>'; }).join('');
    }
    renderWardrobe();
  }

  /* ------------------------------------------------------------------ */
  /* Rewards: XP, seeds, badges, rare items                              */
  /* ------------------------------------------------------------------ */
  function award(o) {
    o = o || {};
    var xp = Math.max(0, Math.round(o.xp || 0)), seeds = Math.max(0, Math.round(o.seeds || 0));
    var before = stageFor(state.xp).id;
    state.xp += xp; state.seeds += seeds; state.today.xp += xp;
    state.xpOutbox = (state.xpOutbox || 0) + xp; /* delivered to Rootling by tend-bridge.js */
    if (o.care) state.today.care += o.care;
    var after = stageFor(state.xp);
    renderPet(); save();
    if (seeds) particles('seed', Math.min(6, 2 + Math.floor(seeds / 4)));
    if (after.id !== before && !rootling) setTimeout(function () { say(pick(['{pet} grew into a ' + after.name + '. Thank you for coming back.', 'Look. {pet} is a ' + after.name + ' now.']), 'proud', 4500); particles('leaf', 8); bounce(); }, 1200);
    if (xp) toast('+' + xp + ' XP' + (seeds ? ' · +' + seeds + ' seeds' : ''));
    return { xp: xp, seeds: seeds };
  }
  function earnBadge(type, shine) {
    if (!BADGES[type]) return;
    var bag = shine ? state.shineBadges : state.badges;
    bag[type] = (bag[type] || 0) + 1;
    save(); renderBadges();
    toast((shine ? 'Shiny ' : '') + BADGES[type].name + ' badge');
  }
  /* "Exceptional" play = a shine. First shine in a game gives its rare item;
   * after that, a shiny badge (worth more XP, stronger in Adventures later). */
  function shine(gameId, itemKey, badgeType) {
    var g = gameRec(gameId); g.shines = (g.shines || 0) + 1;
    if (itemKey && state.owned.indexOf(itemKey) === -1) {
      state.owned.push(itemKey); save(); renderPet();
      say(pick(['You did that so well. {pet} found the ' + ITEMS[itemKey].name + '. Try it on in the Wardrobe.', '{pet} found something special: the ' + ITEMS[itemKey].name + '.']), 'proud', 5000);
      particles('leaf', 8); bounce(); chime();
      return { item: itemKey };
    }
    earnBadge(badgeType, true);
    say(pick(['That was a shiny round. {pet} kept a shiny badge for you.', 'You shined there. A shiny badge goes in your pouch.']), 'proud', 4500);
    return { badge: badgeType };
  }
  function turnIn(type, shiny) {
    var bag = shiny ? state.shineBadges : state.badges;
    if (!bag[type]) return;
    bag[type]--; if (!bag[type]) delete bag[type];
    award({ xp: shiny ? SHINE_TURN_IN_XP : TURN_IN_XP });
    say(pick(['Thank you. {pet} feels a little stronger.', '{pet} tucked that badge into their growing spot.']), 'happy', 3000);
    renderBadges(); save();
  }
  function useBadge(type, shiny) {
    var bag = shiny ? state.shineBadges : state.badges;
    if (!bag[type]) return false;
    bag[type]--; if (!bag[type]) delete bag[type];
    save(); renderBadges();
    return true;
  }
  function badgeCount() { var n = 0; Object.keys(state.badges).forEach(function (k) { n += state.badges[k]; }); Object.keys(state.shineBadges).forEach(function (k) { n += state.shineBadges[k]; }); return n; }

  var toastTimer = null;
  function toast(text) {
    var t = $('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = text; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function renderWardrobe() {
    var box = $('wardrobe'); if (!box) return;
    box.innerHTML = '';
    Object.keys(ITEMS).forEach(function (k) {
      var it = ITEMS[k], owned = state.owned.indexOf(k) !== -1, wearing = state.wearing.indexOf(k) !== -1;
      if (it.rare && !owned) {
        var lock = document.createElement('div'); lock.className = 'ward-item ward-locked';
        lock.innerHTML = '<span>' + esc(it.name) + '</span><span class="wi-cost">Rare · shine in ' + esc(it.from) + '</span>';
        box.appendChild(lock); return;
      }
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ward-item' + (it.rare ? ' ward-rare' : '');
      b.setAttribute('aria-pressed', wearing ? 'true' : 'false');
      b.innerHTML = '<span>' + esc(it.name) + '</span><span class="wi-cost">' + (owned ? (wearing ? 'Wearing' : 'Tap to wear') : it.cost + ' seeds') + '</span>';
      if (!owned && state.seeds < it.cost) b.disabled = true;
      b.addEventListener('click', function () {
        if (!owned) {
          if (state.seeds < it.cost) return;
          state.seeds -= it.cost; state.owned.push(k); state.wearing.push(k);
          say(pick(['{pet} loves the ' + it.name + '.', 'A new ' + it.name + '. {pet} does a little spin.']), 'happy', 3000); bounce();
        } else if (wearing) state.wearing.splice(state.wearing.indexOf(k), 1);
        else state.wearing.push(k);
        save(); renderPet();
      });
      box.appendChild(b);
    });
  }

  function renderBadges() {
    var box = $('badgePouch'); if (!box) return;
    var rows = [];
    [['shineBadges', true], ['badges', false]].forEach(function (pair) {
      var bag = state[pair[0]];
      Object.keys(bag).forEach(function (k) { if (bag[k] > 0) rows.push({ k: k, n: bag[k], shiny: pair[1] }); });
    });
    if (!rows.length) {
      box.innerHTML = '<p class="hint">No badges yet. You earn one each time you finish a game, a routine, a focus nap, or a Pebble path.</p>';
      return;
    }
    box.innerHTML = rows.map(function (r) {
      var b = BADGES[r.k];
      return '<div class="badge-row' + (r.shiny ? ' shiny' : '') + '"><span class="badge-icon" data-b="' + r.k + '" aria-hidden="true"></span>' +
        '<span class="badge-txt"><b>' + (r.shiny ? 'Shiny ' : '') + esc(b.name) + ' ×' + r.n + '</b><small>Adventure move: ' + esc(b.move) + ' · coming soon</small></span>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-turnin="' + r.k + '" data-shiny="' + r.shiny + '">Turn in +' + (r.shiny ? SHINE_TURN_IN_XP : TURN_IN_XP) + ' XP</button></div>';
    }).join('');
    $$('[data-turnin]', box).forEach(function (btn) {
      btn.addEventListener('click', function () { turnIn(btn.dataset.turnin, btn.dataset.shiny === 'true'); });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Suggestions: what might help most, from what the USER told us.      */
  /* Never guesses a diagnosis. Inputs: needs picked in Tend or Rootling, */
  /* today's body check, "did this help?" answers, time of day.           */
  /* ------------------------------------------------------------------ */
  function gameRec(id) { if (!state.games[id]) state.games[id] = { plays: 0, helped: { yes: 0, little: 0, no: 0 }, shines: 0, lastAt: 0 }; return state.games[id]; }
  function userNeeds() {
    var n = state.settings.helpWith.slice();
    if (rootling && Array.isArray(rootling.needs)) rootling.needs.forEach(function (id) { (ROOTLING_MAP[id] || []).forEach(function (x) { if (n.indexOf(x) === -1) n.push(x); }); });
    return n;
  }
  function recommend(limit) {
    var needs = userNeeds(), feel = state.feel && FEEL_MAP[state.feel.id] ? FEEL_MAP[state.feel.id] : [];
    var hour = new Date().getHours(), now = Date.now();
    var routineLeft = currentRoutine().tasks.some(function (t) { return !state.done[t.id]; });
    var scored = Object.keys(GAMES).map(function (id) {
      var g = GAMES[id], rec = state.games[id], s = 0, why = '';
      var match = g.needs.filter(function (x) { return needs.indexOf(x) !== -1; });
      if (match.length) { s += 3 * match.length; var nl = needLabel(match[0]); why = 'You said you want help with ' + nl.charAt(0).toLowerCase() + nl.slice(1) + '.'; }
      var fi = feel.indexOf(id);
      if (fi !== -1) { s += 6 - fi; why = 'You said your body feels ' + feelWord(state.feel.id) + ' right now.'; }
      if (rec) {
        var h = rec.helped, score = h.yes * 2 + h.little - h.no * 1.5;
        if (score > 0) { s += Math.min(5, score); if (h.yes >= 1 && !why) why = 'Last time you said it helped.'; else if (h.yes >= 1) why += ' Last time it helped.'; }
        if (score < -1) s -= 3;
        if (now - rec.lastAt < 45 * 60 * 1000) s -= 4; /* just played: suggest something else */
      } else if (!needs.length && !feel.length) s += 0.5; /* new to you */
      if (g.morning && hour < 11 && routineLeft) { s += 2; if (!why) why = 'It is morning, and your routine has steps left.'; }
      if (g.evening && hour >= 19) s += 1;
      if (g.day && (hour < 8 || hour >= 20)) s -= 2;
      if (!why) why = 'It is short and gentle.';
      return { id: id, score: s, why: why };
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, limit || 2);
  }
  function needLabel(id) { var x = HELP_NEEDS.filter(function (h) { return h.id === id; })[0]; return x ? x.label : id; }
  function feelWord(id) { return { overwhelmed: 'like too much', restless: 'buzzy', tired: 'heavy', foggy: 'foggy', okay: 'okay' }[id] || id; }

  function renderSuggest() {
    var box = $('suggestBox'); if (!box) return;
    var recs = recommend(2);
    box.innerHTML = '<div class="suggest-head"><h3>' + esc(petName()) + ' thinks these might help today</h3>' +
      '<p class="hint">Based on what you picked, how you said you feel, and what you said helped. ' + esc(petName()) + ' never guesses a diagnosis.</p></div>' +
      '<div class="suggest-grid">' + recs.map(function (r) {
        return '<button type="button" class="suggest-card" data-suggest="' + r.id + '"><span class="gc-name">' + esc(GAMES[r.id].name) + '</span><span class="gc-sub">' + esc(r.why) + '</span></button>';
      }).join('') + '</div>' +
      (userNeeds().length ? '' : '<button type="button" class="btn btn-ghost btn-sm" id="pickNeeds">Tell ' + esc(petName()) + ' what you want help with</button>');
    $$('[data-suggest]', box).forEach(function (b) { b.addEventListener('click', function () { openGame(b.dataset.suggest); }); });
    var pn = $('pickNeeds'); if (pn) pn.addEventListener('click', function () { openDrawer(); setTimeout(function () { var f = $('helpChips'); if (f) f.scrollIntoView({ block: 'center' }); }, 320); });
  }
  function nudge() {
    var r = recommend(1)[0]; if (!r) return;
    var g = GAMES[r.id];
    say(pick(['Want to try ' + g.name + ' with me? ' + r.why, 'I have an idea: ' + g.name + '. ' + r.why]), 'happy', 4000);
  }
  function openGame(id) {
    var g = GAMES[id]; if (!g) return;
    if (g.tab === 'games') { selectTab('games'); if (window.TendGames) window.TendGames.open(id); }
    else selectTab(g.tab);
    if (id === 'breathe') { var bc = $('breathCard'); if (bc) bc.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'center' }); }
  }

  /* "Did this help?" — usefulness, kept apart from performance. */
  function askHelped(gameId, mount) {
    var wrap = document.createElement('div'); wrap.className = 'helped';
    wrap.innerHTML = '<p>Did this help, even a little?</p><div class="chips">' +
      '<button type="button" class="chip" data-h="yes">Yes</button><button type="button" class="chip" data-h="little">A little</button><button type="button" class="chip" data-h="no">Not today</button></div>';
    $$('[data-h]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        var rec = gameRec(gameId); rec.helped[b.dataset.h]++; save();
        wrap.innerHTML = '<p class="hint">' + esc(b.dataset.h === 'no' ? 'Thank you for telling me. ' + petName() + ' will suggest other things.' : 'Thank you. ' + petName() + ' will remember that.') + '</p>';
        renderSuggest();
      });
    });
    mount.appendChild(wrap);
  }
  function recordPlay(gameId) { var r = gameRec(gameId); r.plays++; r.lastAt = Date.now(); save(); }

  /* ------------------------------------------------------------------ */
  /* Crisis words → 988 card (Rootling guardrail)                        */
  /* ------------------------------------------------------------------ */
  var CRISIS_RE = /(kill(ing)? my ?self|suicid|end (it all|my life)|want(ed)? to die|wanna die|hurt(ing)? my ?self|self[- ]?harm|cut(ting)? my ?self|no reason to live|better off dead|don'?t want to (live|be here))/i;
  function checkCrisis(text) {
    if (!CRISIS_RE.test(String(text || ''))) return false;
    $('crisis').hidden = false; $('crisisClose').focus();
    return true;
  }
  $('crisisClose').addEventListener('click', function () { $('crisis').hidden = true; });

  /* ------------------------------------------------------------------ */
  /* Tabs                                                                */
  /* ------------------------------------------------------------------ */
  var tabs = $$('.tab');
  function selectTab(name) {
    tabs.forEach(function (t) {
      var on = t.id === 'tab-' + name;
      t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
      $(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (name === 'games') { renderSuggest(); renderBadges(); }
    if (name === 'calm' && !focus.running) setBaseMood('calm'); else if (!focus.running) setBaseMood('content');
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t.id.replace('tab-', '')); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      var n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click();
    });
  });

  function bindSeg(attr, get, set) {
    var btns = $$('[data-' + attr + ']');
    function paint() { btns.forEach(function (b) { b.setAttribute('aria-checked', b.dataset[toCamel(attr)] === get() ? 'true' : 'false'); }); }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(b.dataset[toCamel(attr)]); paint(); save(); }); });
    paint(); return paint;
  }
  function toCamel(s) { return s.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }); }

  /* ------------------------------------------------------------------ */
  /* CARE: routines as pet care                                          */
  /* ------------------------------------------------------------------ */
  function autoRoutine() { var h = new Date().getHours(); return h < 11 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; }
  function currentRoutine() {
    var id = state.activeRoutine || autoRoutine();
    return state.routines.filter(function (r) { return r.id === id; })[0] || state.routines[0];
  }
  var paintFraming = bindSeg('framing', function () { return state.settings.framing; }, function (v) { state.settings.framing = v; renderCare(); });
  var editing = null;
  function renderCare() {
    var rt = currentRoutine();
    $('routineTabs').innerHTML = state.routines.map(function (r) {
      var done = r.tasks.filter(function (t) { return state.done[t.id]; }).length;
      return '<button type="button" role="tab" class="routine-tab" data-rid="' + r.id + '" aria-selected="' + (r.id === rt.id) + '">' + esc(r.name) + ' <span class="rt-count">' + done + '/' + r.tasks.length + '</span></button>';
    }).join('');
    $$('[data-rid]').forEach(function (b) { b.addEventListener('click', function () { state.activeRoutine = b.dataset.rid; editing = null; renderCare(); save(); }); });
    var done = rt.tasks.filter(function (t) { return state.done[t.id]; }).length;
    $('rpFill').style.width = (rt.tasks.length ? done / rt.tasks.length * 100 : 0) + '%';
    $('rpText').textContent = done + ' of ' + rt.tasks.length;
    var list = $('taskList'); list.innerHTML = '';
    rt.tasks.forEach(function (t, idx) {
      var li = document.createElement('li'); li.className = 'task' + (state.done[t.id] ? ' done' : '');
      if (editing === t.id) {
        li.innerHTML = '<div class="task-edit"><label class="sr-only" for="er-' + t.id + '">Real task</label><input id="er-' + t.id + '" type="text" value="' + esc(t.real) + '" maxlength="80" />' +
          '<label class="sr-only" for="ep-' + t.id + '">Pet wording</label><input id="ep-' + t.id + '" type="text" value="' + esc(t.pet) + '" maxlength="80" /></div>' +
          '<div class="task-tools"><button class="mini-btn" data-act="save" title="Save"><svg viewBox="0 0 24 24"><path d="M5 12.5 9.5 17 19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="sr-only">Save</span></button>' +
          '<button class="mini-btn" data-act="del" title="Remove"><svg viewBox="0 0 24 24"><path d="M6 7h12M10 7V5h4v2M8 7l1 12h6l1-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="sr-only">Remove step</span></button></div>';
      } else {
        var f = state.settings.framing, main = f === 'real' ? t.real : fill(t.pet), sub = f === 'both' ? t.real : '';
        li.innerHTML = '<button class="task-check" data-act="toggle" aria-pressed="' + !!state.done[t.id] + '"><svg viewBox="0 0 24 24"><path d="M5 12.5 9.5 17 19 7.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg><span class="sr-only">Mark done: ' + esc(t.real) + '</span></button>' +
          '<div class="task-text"><span class="task-main">' + esc(main) + '</span>' + (sub ? '<span class="task-sub">' + esc(sub) + '</span>' : '') + '</div>' +
          (t.mins ? '<span class="task-mins">~' + t.mins + ' min</span>' : '') +
          '<div class="task-tools">' + (idx > 0 ? '<button class="mini-btn" data-act="up" title="Move up"><svg viewBox="0 0 24 24"><path d="M12 18V6M7 11l5-5 5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="sr-only">Move up</span></button>' : '') +
          '<button class="mini-btn" data-act="edit" title="Edit"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span class="sr-only">Edit</span></button></div>';
      }
      $$('[data-act]', li).forEach(function (b) {
        b.addEventListener('click', function () {
          var a = b.dataset.act;
          if (a === 'toggle') toggleTask(rt, t);
          else if (a === 'edit') { editing = t.id; renderCare(); var inp = $('er-' + t.id); if (inp) inp.focus(); }
          else if (a === 'save') { t.real = $('er-' + t.id).value.trim() || t.real; t.pet = $('ep-' + t.id).value.trim() || petFrame(t.real); editing = null; renderCare(); save(); }
          else if (a === 'del') { rt.tasks.splice(idx, 1); delete state.done[t.id]; editing = null; renderCare(); save(); }
          else if (a === 'up') { rt.tasks.splice(idx - 1, 0, rt.tasks.splice(idx, 1)[0]); renderCare(); save(); }
        });
      });
      list.appendChild(li);
    });
    if (rt.tasks.length && done === rt.tasks.length) {
      var li2 = document.createElement('li'); li2.className = 'routine-done';
      li2.textContent = fill(rt.name + ' care is done. {pet} feels so looked after, and so do you.');
      list.appendChild(li2);
    }
  }
  var CARE_LINES = ['Thank you. That felt nice.', 'You did it. I noticed.', 'Mm, that helps me too.', 'One more thing done. Good job.', 'I feel cared for. Do you?'];
  function toggleTask(rt, t) {
    if (state.done[t.id]) { delete state.done[t.id]; state.today.care = Math.max(0, state.today.care - 1); renderCare(); renderPet(); save(); return; }
    state.done[t.id] = true;
    award({ xp: 2, seeds: 2, care: 1 });
    bounce(); particles('leaf', 4);
    var all = rt.tasks.every(function (x) { return state.done[x.id]; });
    if (all) {
      if (state.routineBadgeDay[rt.id] !== state.day) { state.routineBadgeDay[rt.id] = state.day; award({ xp: 5, seeds: 5 }); earnBadge('care'); }
      say(pick(['You finished all of ' + rt.name.toLowerCase() + ' care. I am so proud of us.', 'All done. That was a lot of care.']), 'proud', 4500); chime();
    } else say(pick(CARE_LINES), 'happy', 2500);
    renderCare();
  }
  $('addTaskForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('addTaskInput').value.trim(); if (!v) return;
    if (checkCrisis(v)) return;
    currentRoutine().tasks.push(T(v, 0)); $('addTaskInput').value = '';
    renderCare(); save();
    say('New care step added. I will help you remember.', 'happy', 2500);
  });

  /* ------------------------------------------------------------------ */
  /* FOCUS NAP: focus timer reward loop                                  */
  /* ------------------------------------------------------------------ */
  var focus = { running: false, paused: false, mins: 10, endAt: 0, remainMs: 0, startAt: 0, elapsedBefore: 0, tick: null, halfDone: false, label: '' };
  var CIRC = 2 * Math.PI * 96;
  $('ringFill').style.strokeDasharray = CIRC;
  function paintDur() { $$('#durationChips .chip').forEach(function (c) { c.setAttribute('aria-pressed', +c.dataset.min === focus.mins ? 'true' : 'false'); }); }
  $$('#durationChips .chip').forEach(function (c) { c.addEventListener('click', function () { if (focus.running) return; focus.mins = +c.dataset.min; paintDur(); paintTimer(focus.mins * 60000, 1); }); });
  bindSeg('tstyle', function () { return state.settings.tstyle; }, function (v) { state.settings.tstyle = v; root.dataset.tstyle = v; paintTimer(focus.running ? remaining() : focus.mins * 60000, focus.running ? remaining() / (focus.mins * 60000) : 1); });
  $('halfwayNudge').checked = state.settings.halfway;
  $('halfwayNudge').addEventListener('change', function () { state.settings.halfway = this.checked; save(); });
  function fmt(ms) { var s = Math.ceil(ms / 1000), m = Math.floor(s / 60); s = s % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function remaining() { return focus.paused ? focus.remainMs : Math.max(0, focus.endAt - Date.now()); }
  function paintTimer(ms, frac) {
    $('timerTime').textContent = fmt(ms);
    $('ringFill').style.strokeDashoffset = CIRC * (1 - frac);
    if (state.settings.tstyle === 'visual' && focus.running) {
      $('timerSub').textContent = frac > 0.75 ? 'just getting cozy' : frac > 0.5 ? 'a good chunk left' : frac > 0.25 ? 'about half is done' : frac > 0.05 ? 'almost there' : 'waking up soon';
    }
  }
  function startFocus() {
    ctx();
    focus.running = true; focus.paused = false; focus.halfDone = false;
    focus.label = $('focusLabel').value.trim();
    if (checkCrisis(focus.label)) { focus.running = false; return; }
    focus.startAt = Date.now(); focus.elapsedBefore = 0; focus.endAt = Date.now() + focus.mins * 60000;
    $('focusStart').hidden = true; $('focusPause').hidden = false; $('focusStop').hidden = false; $('focusPause').textContent = 'Pause';
    $('focusSetup').classList.add('locked');
    $('timerSub').textContent = focus.label ? 'napping while you: ' + focus.label : petName() + ' is napping beside you';
    setBaseMood('sleep');
    say(pick(['I will nap right here while you work. You are not alone.', 'Cozy. I am right beside you. Start with one small bit.']));
    clearInterval(focus.tick); focus.tick = setInterval(tickFocus, 250); tickFocus();
  }
  function tickFocus() {
    if (!focus.running || focus.paused) return;
    var ms = remaining(), total = focus.mins * 60000;
    paintTimer(ms, ms / total);
    if (state.settings.halfway && !focus.halfDone && ms <= total / 2 && focus.mins >= 5) {
      focus.halfDone = true; softTone(440, 0.8);
      say(pick(['(sleepy) Halfway. Still with it? Drifting is okay. Just come back.', '(sleepy) Half done. Take a sip of water if you want.']));
    }
    if (ms <= 0) finishFocus(true);
  }
  function pauseFocus() {
    if (!focus.running) return;
    if (!focus.paused) { focus.remainMs = remaining(); focus.paused = true; $('focusPause').textContent = 'Keep going'; $('timerSub').textContent = 'paused, no rush'; setMood('content'); }
    else { focus.endAt = Date.now() + focus.remainMs; focus.paused = false; $('focusPause').textContent = 'Pause'; $('timerSub').textContent = petName() + ' is napping beside you'; setMood('sleep'); }
  }
  function finishFocus(full) {
    clearInterval(focus.tick);
    var total = focus.mins * 60000, left = remaining(), usedMin = Math.max(full ? focus.mins : Math.floor((total - left) / 60000), 0);
    focus.running = false; focus.paused = false;
    $('focusStart').hidden = false; $('focusPause').hidden = true; $('focusStop').hidden = true;
    $('focusSetup').classList.remove('locked');
    setBaseMood('content');
    var mins = full ? focus.mins : Math.max(1, usedMin);
    state.today.focus += mins;
    state.focusLog.unshift({ label: focus.label || 'Focus nap', mins: mins, full: full, at: Date.now() });
    award({ xp: full ? Math.ceil(mins / 2) + 3 : Math.ceil(mins / 2), seeds: mins * 2 });
    recordPlay('focus');
    if (full) {
      earnBadge('nap');
      if (focus.mins >= 25) shine('focus', 'nightcap', 'nap');
      else say(pick(['That was a good nap. And you did ' + mins + ' minutes of work. Want a short break?', 'I am awake. You stayed with it. A stretch might feel nice now.']), 'proud', 5000);
      chime();
    } else say(pick(['You did ' + mins + ' minute' + (mins === 1 ? '' : 's') + '. Every minute counts.', 'Stopping is okay. You still did something real.']), 'happy', 4500);
    $('timerSub').textContent = 'ready when you are';
    paintTimer(focus.mins * 60000, 1); renderFocusLog(); renderPet();
  }
  function renderFocusLog() {
    var ul = $('focusLog');
    ul.innerHTML = state.focusLog.length ? state.focusLog.map(function (l) { return '<li><span>' + esc(l.label) + '</span><span>' + l.mins + ' min' + (l.full ? '' : ' · partial') + '</span></li>'; }).join('') : '<li class="log-empty">No naps yet today. Even 2 minutes counts.</li>';
  }
  $('focusStart').addEventListener('click', startFocus);
  $('focusPause').addEventListener('click', pauseFocus);
  $('focusStop').addEventListener('click', function () { finishFocus(false); });

  /* ------------------------------------------------------------------ */
  /* PEBBLE PATH: executive-dysfunction task breaker                     */
  /* ------------------------------------------------------------------ */
  /* l: 'low' = only on low energy; 'med' = shown on low + okay energy. */
  var TEMPLATES = [
    { re: /clean|tidy|room|mess|declutter|organi[sz]e/i, steps: [['Put on shoes or socks so it feels like work time', 'low'], ['Grab a trash bag and one basket', 'med'], ['Throw away 5 pieces of trash'], ['Put 5 clothes in the basket'], ['Put back 5 things that have a home'], ['Take a water break with {pet}', 'low'], ['Clear one surface all the way'], ['Wipe that one surface'], ['Look around and notice what is better']] },
    { re: /homework|study|essay|assignment|paper|report|project|exam|test|read/i, steps: [['Open the assignment and read only the title', 'med'], ['Write what done looks like, in one sentence'], ['Get water and a snack nearby', 'low'], ['Gather what you need: book, notes, laptop'], ['Do the easiest one question or paragraph'], ['Start a 10-minute focus nap'], ['Do the next piece'], ['Save your work and write where to start next time']] },
    { re: /email|message|text|reply|write to|dm/i, steps: [['Open a blank message'], ['Type who it is for'], ['Write one messy sentence about what you need'], ['Read it out loud to {pet}', 'low'], ['Add a hello and a goodbye'], ['Press send. Good enough is good.']] },
    { re: /laundry|clothes|wash/i, steps: [['Carry the basket to the washer'], ['Put clothes in. No sorting needed.'], ['Add soap and press start'], ['Set a timer for when it is done'], ['Move clothes to the dryer or rack'], ['Fold or hang just 5 things'], ['Put away what is folded']] },
    { re: /dish|kitchen|sink/i, steps: [['Clear the drying rack or fill the sink'], ['Wash only the cups'], ['Wash only the forks and spoons'], ['Wash the plates'], ['Soak the hard pots for later'], ['Wipe the counter', 'med']] },
    { re: /call|appointment|doctor|schedule|book|phone/i, steps: [['Find the phone number or website'], ['Write what you want to say in 3 words'], ['Take one slow breath with {pet}', 'low'], ['Pick a time from your calendar', 'med'], ['Make the call or fill out the form'], ['Write the time where you will see it']] },
    { re: /shower|bath|hygiene/i, steps: [['Get a towel and put it by the shower'], ['Pick clean clothes to change into', 'med'], ['Turn on the water'], ['Step in. That is the hardest part.'], ['Wash hair and body, in any order'], ['Dry off and get dressed']] }
  ];
  function breakTask(text, energy) {
    var tpl = null; for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].re.test(text)) { tpl = TEMPLATES[i]; break; }
    var steps;
    if (tpl) steps = tpl.steps.filter(function (s) { if (!s[1]) return true; if (s[1] === 'low') return energy === 'low'; return energy !== 'high'; }).map(function (s) { return fill(s[0]); });
    else {
      var parts = text.split(/,| and | then |;/i).map(function (p) { return p.trim(); }).filter(Boolean);
      steps = [];
      if (energy !== 'high') steps.push('Name the very first thing your hands will do');
      steps.push('Put what you need in one spot');
      steps.push('Set a 2-minute timer and just start');
      if (parts.length > 1) parts.forEach(function (p) { steps.push('Do a small first piece of: ' + p); });
      else steps.push('Do the smallest piece you can see');
      if (energy === 'low') steps.push('Pause. Sip water. Stretch.');
      steps.push('Do the next smallest piece');
      steps.push('Check what is left and write it down');
      steps.push(fill('Tell {pet} you started. That counts.'));
    }
    return steps.map(function (t) { return { t: t, done: false, skip: false }; });
  }
  bindSeg('energy', function () { return state.breaker.energy; }, function (v) { state.breaker.energy = v; });
  var paintBview = bindSeg('bview', function () { return state.breaker.view; }, function (v) { state.breaker.view = v; renderBreaker(); });
  $('breakerForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('breakerInput').value.trim();
    if (!v) { $('breakerInput').focus(); say('Type the big task first. Any words are fine.', 'think', 3000); return; }
    if (checkCrisis(v)) return;
    state.breaker.task = v; state.breaker.steps = breakTask(v, state.breaker.energy); state.breaker.cur = 0;
    renderBreaker(); save();
    say(pick(['There. ' + state.breaker.steps.length + ' pebbles. We only need the first one.', 'Look, it is just pebbles now. One at a time.']), 'happy', 3500);
  });
  function nextIndex(from) { var s = state.breaker.steps; for (var i = from; i < s.length; i++) if (!s[i].done && !s[i].skip) return i; for (i = 0; i < s.length; i++) if (!s[i].done && !s[i].skip) return i; return -1; }
  function renderBreaker() {
    var b = state.breaker, has = b.steps.length > 0;
    $('breakerOut').hidden = !has; $('breakerForm').hidden = has;
    if (!has) return;
    $('pathViz').innerHTML = b.steps.map(function (s, i) { return '<span class="pebble' + (s.done ? ' done' : s.skip ? ' skipped' : i === b.cur ? ' current' : '') + '"></span>'; }).join('');
    var idx = nextIndex(b.cur); b.cur = idx === -1 ? b.cur : idx;
    var allDone = idx === -1;
    $('oneStep').hidden = b.view !== 'one'; $('stepList').hidden = b.view !== 'all';
    if (allDone) {
      $('oneCount').textContent = 'Path complete';
      $('oneText').textContent = fill('You finished "' + b.task + '". {pet} carried every pebble home.');
      $('stepDone').hidden = $('stepSplit').hidden = $('stepSkip').hidden = $('stepFocus').hidden = true;
    } else {
      $('stepDone').hidden = $('stepSplit').hidden = $('stepSkip').hidden = $('stepFocus').hidden = false;
      $('oneCount').textContent = 'Pebble ' + (b.cur + 1) + ' of ' + b.steps.length;
      $('oneText').textContent = b.steps[b.cur].t;
    }
    var ol = $('stepList'); ol.innerHTML = '';
    b.steps.forEach(function (s, i) {
      var li = document.createElement('li'); if (s.done) li.className = 'done';
      li.innerHTML = '<span class="st-text"></span><button class="mini-btn" data-a="done" title="Done"><svg viewBox="0 0 24 24"><path d="M5 12.5 9.5 17 19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="sr-only">Toggle done</span></button><button class="mini-btn" data-a="del" title="Remove"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="sr-only">Remove</span></button>';
      li.querySelector('.st-text').textContent = s.t + (s.skip ? ' (later)' : '');
      li.querySelector('[data-a="done"]').addEventListener('click', function () { if (!s.done) completeStep(i); else { s.done = false; renderBreaker(); save(); } });
      li.querySelector('[data-a="del"]').addEventListener('click', function () { b.steps.splice(i, 1); renderBreaker(); save(); });
      ol.appendChild(li);
    });
    var add = document.createElement('li');
    add.innerHTML = '<label class="sr-only" for="addStep">Add a step</label><input id="addStep" type="text" placeholder="Add a step" maxlength="80" />';
    add.querySelector('input').addEventListener('keydown', function (e) { if (e.key === 'Enter' && this.value.trim()) { b.steps.push({ t: this.value.trim(), done: false, skip: false }); renderBreaker(); save(); var n = $('addStep'); if (n) n.focus(); } });
    ol.appendChild(add);
  }
  function completeStep(i) {
    var b = state.breaker; b.steps[i].done = true; b.steps[i].skip = false;
    state.today.steps++;
    award({ xp: 1, seeds: 2 });
    bounce();
    var left = b.steps.filter(function (s) { return !s.done; }).length;
    if (!left) {
      award({ xp: 5, seeds: 6 }); earnBadge('pebble'); recordPlay('pebble'); chime();
      var anySkip = b.steps.some(function (s) { return s.skip; });
      if (b.steps.length >= 6 && !anySkip) shine('pebble', 'map', 'pebble');
      else say(pick(['The whole path is done. You did a hard thing in small pieces.', 'Every pebble is home. That is real work.']), 'proud', 5000);
    } else say(pick(['Pebble carried. ' + left + ' to go.', 'Got it. Next one is small too.', 'Clink. Another pebble home.']), 'happy', 2500);
    b.cur = i + 1; renderBreaker(); renderPet(); save();
  }
  $('stepDone').addEventListener('click', function () { completeStep(state.breaker.cur); });
  $('stepSkip').addEventListener('click', function () { var b = state.breaker; b.steps[b.cur].skip = true; b.cur++; renderBreaker(); save(); say('Saved for later. No problem.', 'content'); });
  $('stepSplit').addEventListener('click', function () {
    var b = state.breaker, s = b.steps[b.cur];
    b.steps.splice(b.cur, 1, { t: 'Get ready to: ' + s.t.charAt(0).toLowerCase() + s.t.slice(1), done: false, skip: false }, { t: 'Do just the first bit of it', done: false, skip: false }, { t: 'Finish: ' + s.t.charAt(0).toLowerCase() + s.t.slice(1), done: false, skip: false });
    renderBreaker(); save(); say('Smaller now. Only the first part matters.', 'think', 3000);
  });
  $('stepFocus').addEventListener('click', function () { $('focusLabel').value = state.breaker.steps[state.breaker.cur].t.slice(0, 60); focus.mins = 5; paintDur(); paintTimer(5 * 60000, 1); selectTab('focus'); });
  $('breakerReset').addEventListener('click', function () { state.breaker.steps = []; state.breaker.task = ''; $('breakerInput').value = ''; renderBreaker(); save(); $('breakerInput').focus(); });

  /* ------------------------------------------------------------------ */
  /* CALM corner                                                         */
  /* ------------------------------------------------------------------ */
  var FEEL_REPLY = {
    overwhelmed: 'That sounds like a lot. Try the low-stim view, or breathe with {pet} using Sleepy 4·7·8. Leaves on a stream is gentle too.',
    restless: 'Buzzy energy can go somewhere. A Paced stroll or the Worry sorter might help. Brown noise can soften the room.',
    tired: 'Heavy days are real. Try one Tiny quest card, or plant one glimmer. That is plenty.',
    foggy: 'Fog makes starting hard. Try Pebble path with low energy, or a 2-minute focus nap.',
    okay: 'Okay is good. Want to plant a glimmer, or try a short focus nap with {pet}?'
  };
  $$('#feelChips .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      $$('#feelChips .chip').forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
      state.feel = { id: c.dataset.feel, at: Date.now() }; save();
      $('feelReply').textContent = fill(FEEL_REPLY[c.dataset.feel]);
      say(c.dataset.feel === 'okay' ? 'Thanks for checking in with me.' : 'Thank you for telling me. I am here.', 'calm', 3500);
    });
  });
  var BREATHS = {
    soft: [['Breathe in', 4, 1.12], ['Breathe out', 4, 1]],
    box: [['Breathe in', 4, 1.12], ['Hold gently', 4, 1.12], ['Breathe out', 4, 1], ['Rest', 4, 1]],
    sleepy: [['Breathe in', 4, 1.12], ['Hold gently', 7, 1.12], ['Breathe out slowly', 8, 1]]
  };
  var breath = { pattern: 'soft', on: false, timer: null, phase: 0, count: 0 };
  bindSeg('breath', function () { return breath.pattern; }, function (v) { breath.pattern = v; if (breath.on) { stopBreath(); startBreath(); } });
  var breathe = petEl.querySelector('.pet-breathe');
  function startBreath() {
    breath.on = true; breath.phase = 0; $('breathToggle').textContent = 'Stop';
    setBaseMood('calm'); runPhase();
  }
  function runPhase() {
    if (!breath.on) return;
    var ph = BREATHS[breath.pattern][breath.phase], secs = ph[1];
    breathe.style.transitionDuration = secs + 's';
    breathe.style.transform = 'scale(' + ph[2] + ')';
    var n = 0;
    $('breathCue').textContent = ph[0] + ' · 1';
    clearInterval(breath.timer);
    breath.timer = setInterval(function () {
      n++;
      if (n >= secs) { clearInterval(breath.timer); breath.phase = (breath.phase + 1) % BREATHS[breath.pattern].length; if (breath.phase === 0) breath.count++; runPhase(); return; }
      $('breathCue').textContent = ph[0] + ' · ' + (n + 1);
    }, 1000);
  }
  function stopBreath() {
    breath.on = false; clearInterval(breath.timer);
    breathe.style.transform = ''; $('breathCue').textContent = breath.count ? breath.count + ' breaths together' : 'Ready';
    $('breathToggle').textContent = 'Start breathing';
    if (breath.count >= 3) { award({ xp: 2, seeds: 2 }); recordPlay('breathe'); }
    breath.count = 0; setBaseMood('calm');
  }
  $('breathToggle').addEventListener('click', function () { breath.on ? stopBreath() : startBreath(); });
  bindSeg('noise', function () { return noise.color; }, function (v) { noise.color = v; if (noise.on) startNoise(); });
  $('noiseToggle').addEventListener('click', function () {
    if (noise.on) { stopNoise(); this.textContent = 'Play sound'; } else { startNoise(); this.textContent = 'Stop sound'; }
  });
  $('noiseVol').addEventListener('input', function () { if (noise.gain) noise.gain.gain.value = (this.value / 100) * 0.5; });
  function setLowStim(v) {
    state.settings.lowStim = v; root.dataset.lowstim = v ? 'true' : 'false';
    $('lowStimToggle').checked = v; $('calmQuick').setAttribute('aria-pressed', v ? 'true' : 'false');
    save();
  }
  $('lowStimToggle').addEventListener('change', function () { setLowStim(this.checked); });
  $('calmQuick').addEventListener('click', function () { setLowStim(!state.settings.lowStim); say(state.settings.lowStim ? 'Quiet mode. Fewer colors, no moving parts.' : 'Colors are back.', 'calm', 2500); });
  $('dimRange').addEventListener('input', function () { $('dim').style.opacity = this.value / 100; });
  var GROUND = [
    ['Look around. Find 5 things you can see.', 5], ['Find 4 things you can feel, like your socks or the chair.', 4],
    ['Listen. Find 3 things you can hear.', 3], ['Find 2 things you can smell, or 2 smells you like.', 2],
    ['Find 1 thing you can taste, or take a sip of water.', 1], ['You did it. You are here, right now, with {pet}.', 0]
  ];
  var gi = -1;
  function paintGround() {
    $('groundDots').innerHTML = GROUND.slice(0, 5).map(function (_, i) { return '<span class="' + (i <= gi && gi < 5 ? 'on' : gi >= 5 ? 'on' : '') + '"></span>'; }).join('');
  }
  $('groundNext').addEventListener('click', function () {
    gi = Math.min(gi + 1, GROUND.length - 1);
    $('groundText').textContent = fill(GROUND[gi][0]);
    this.textContent = gi >= GROUND.length - 1 ? 'Done' : 'Next';
    $('groundReset').hidden = gi < 0;
    if (gi === GROUND.length - 1) { this.disabled = true; award({ xp: 2, seeds: 3 }); say('That was grounding. I feel steadier too.', 'calm', 3500); }
    paintGround();
  });
  $('groundReset').addEventListener('click', function () { gi = -1; $('groundText').textContent = 'Notice things around you, one sense at a time.'; $('groundNext').textContent = 'Begin'; $('groundNext').disabled = false; this.hidden = true; paintGround(); });

  /* ------------------------------------------------------------------ */
  /* Settings                                                            */
  /* ------------------------------------------------------------------ */
  var drawer = $('drawer'), scrim = $('scrim'), lastFocus = null;
  function openDrawer() {
    lastFocus = document.activeElement;
    drawer.classList.add('open'); drawer.removeAttribute('inert'); drawer.setAttribute('aria-hidden', 'false'); scrim.hidden = false;
    $('nameInput').value = state.petName; $('closeSettings').focus();
  }
  function closeDrawer() {
    drawer.classList.remove('open'); drawer.setAttribute('inert', ''); drawer.setAttribute('aria-hidden', 'true'); scrim.hidden = true;
    if (lastFocus) lastFocus.focus();
  }
  $('openSettings').addEventListener('click', openDrawer);
  $('closeSettings').addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!$('crisis').hidden) $('crisis').hidden = true; else if (drawer.classList.contains('open')) closeDrawer(); } });
  $('nameInput').addEventListener('change', function () {
    var v = this.value.trim().slice(0, 18); if (!v) return;
    state.petName = v; renderPet(); renderCare(); save(); say('I love my name.', 'happy', 2500);
  });
  if (rootling && rootling.petName) { $('nameInput').disabled = true; var nh = document.createElement('p'); nh.className = 'hint'; nh.textContent = 'This is your Rootling pet. Change the name in Rootling.'; $('nameInput').parentNode.appendChild(nh); }
  function paintSwatches() { $$('#swatches button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.color === state.petColor ? 'true' : 'false'); }); }
  $$('#swatches button').forEach(function (b) { b.addEventListener('click', function () { state.petColor = b.dataset.color; paintSwatches(); renderPet(); save(); }); });
  bindSeg('tsize', function () { return state.settings.tsize; }, function (v) { state.settings.tsize = v; root.dataset.tsize = v; });
  bindSeg('theme-pick', function () { return state.settings.theme; }, function (v) { state.settings.theme = v; root.dataset.theme = v; });
  function bindToggle(id, key, apply) {
    $(id).checked = !!(key === 'motion' ? state.settings.motion === 'off' : state.settings[key]);
    $(id).addEventListener('change', function () {
      if (key === 'motion') state.settings.motion = this.checked ? 'off' : 'on'; else state.settings[key] = this.checked;
      if (apply) apply(); save();
    });
  }
  bindToggle('setReadable', 'readable', function () { root.dataset.readable = state.settings.readable; });
  bindToggle('setMotion', 'motion', function () { root.dataset.motion = state.settings.motion; });
  bindToggle('setSound', 'sound', function () { if (state.settings.sound) chime(true); });
  bindToggle('setPredictable', 'predictable');
  /* Help-with chips (user-chosen needs drive suggestions) */
  (function () {
    var fs = document.createElement('fieldset');
    fs.innerHTML = '<legend>What do you want help with?</legend><p class="hint">Pick any. ' + esc(petName()) + ' uses this to suggest games. You can change it any time.</p><div class="chips" id="helpChips"></div>';
    var anchor = $('setReadable').closest('label'); anchor.parentNode.insertBefore(fs, anchor);
    var box = fs.querySelector('#helpChips');
    HELP_NEEDS.forEach(function (h) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = h.label;
      b.setAttribute('aria-pressed', state.settings.helpWith.indexOf(h.id) !== -1 ? 'true' : 'false');
      b.addEventListener('click', function () {
        var i = state.settings.helpWith.indexOf(h.id);
        if (i === -1) state.settings.helpWith.push(h.id); else state.settings.helpWith.splice(i, 1);
        b.setAttribute('aria-pressed', i === -1 ? 'true' : 'false'); save(); renderSuggest();
      });
      box.appendChild(b);
    });
    if (rootling && rootling.needs && rootling.needs.length) {
      var p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Your choices in Rootling are used too.'; fs.appendChild(p);
    }
  })();
  $('exportSave').addEventListener('click', function () {
    try { $('saveCode').value = btoa(unescape(encodeURIComponent(JSON.stringify(state)))); $('saveCode').select(); $('saveMsg').textContent = 'Code made. Copy it somewhere safe.'; } catch (e) { $('saveMsg').textContent = 'Could not make a code.'; }
  });
  $('importSave').addEventListener('click', function () {
    try {
      var obj = JSON.parse(decodeURIComponent(escape(atob($('saveCode').value.trim()))));
      if (!obj || !obj.v) throw new Error('bad');
      state = merge(defaultState(), obj); newDayCheck(); applySettings(); renderAll(); save();
      $('saveMsg').textContent = 'Progress loaded.';
    } catch (e) { $('saveMsg').textContent = 'That code did not work. Check that it was copied fully.'; }
  });
  $('resetDay').addEventListener('click', function () { state.done = {}; state.today.care = 0; renderCare(); renderPet(); save(); say('Fresh start. No pressure.', 'content'); });

  function applySettings() {
    var s = state.settings;
    root.dataset.theme = s.theme; root.dataset.tsize = s.tsize; root.dataset.readable = s.readable; root.dataset.motion = s.motion;
    root.dataset.lowstim = s.lowStim ? 'true' : 'false'; root.dataset.tstyle = s.tstyle;
    $('lowStimToggle').checked = s.lowStim; $('calmQuick').setAttribute('aria-pressed', s.lowStim ? 'true' : 'false');
    paintSwatches();
  }
  function renderAll() { renderPet(); renderCare(); renderFocusLog(); renderBreaker(); paintBview(); paintFraming(); renderBadges(); renderSuggest(); }

  /* ------------------------------------------------------------------ */
  /* Public API for games.js                                             */
  /* ------------------------------------------------------------------ */
  window.Tend = {
    get state() { return state; }, save: save, say: say, setMood: setMood, bounce: bounce, particles: particles,
    award: award, earnBadge: earnBadge, shine: shine, useBadge: useBadge, turnIn: turnIn, badges: BADGES, items: ITEMS,
    recordPlay: recordPlay, askHelped: askHelped, checkCrisis: checkCrisis, recommend: recommend, nudge: nudge,
    renderSuggest: renderSuggest, renderBadges: renderBadges, selectTab: selectTab, pick: pick, fill: fill, esc: esc,
    petName: petName, motionOK: motionOK, chime: chime, softTone: softTone, audio: ctx, rootling: function () { return rootling; },
    addBreakerTask: function (text) { $('breakerInput').value = text; state.breaker.steps = []; renderBreaker(); selectTab('break'); $('breakerInput').focus(); },
    setBaseMood: setBaseMood
  };

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  applySettings();
  paintDur(); paintTimer(focus.mins * 60000, 1);
  renderAll();
  selectTab('care');
  if (rootling) {
    var back = document.createElement('a'); back.href = rootling.home || '../'; back.className = 'btn btn-ghost btn-sm back-home'; back.textContent = 'Back to Rootling';
    document.querySelector('.topbar-right').insertBefore(back, document.querySelector('.topbar-right').firstChild);
  }
  setTimeout(function () {
    var h = new Date().getHours();
    var hi = h < 11 ? 'Good morning.' : h < 17 ? 'Hi again.' : 'Good evening.';
    var rt = currentRoutine(), left = rt.tasks.filter(function (t) { return !state.done[t.id]; }).length;
    if (userNeeds().length || state.games && Object.keys(state.games).length) nudge();
    else say(hi + (left ? ' Want to start ' + rt.name.toLowerCase() + ' care with me? Just one step is enough.' : ' Everything is cared for. Want to play?'), 'happy', 3500);
  }, 600);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { try { if (P && P.save) P.save(state); } catch (e) {} } });
})();
