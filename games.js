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
 *
 * v25 — Play expansion Phase 1 (Daniel 2026-10-22; plan:
 * PLAY-EXPANSION-PLAN.md). Registry schema v2: every game record
 * also carries title, supportNeeds, intendedSkill, petRole, steps,
 * adaptations, cautions, evidenceNotes, realWorldBridge,
 * reviewStatus, and collections (the hub's mirrored shelves). The
 * hub is needs-first ("What would help right now?"), every game has
 * a preview step, the pet suggests one game WITH its reason shown
 * (chosen need / chosen topics / games the user marked useful —
 * nothing is ever inferred), and a usefulness check appears at most
 * once per game, stored only when memory consent is on. Six new
 * games: Tiny Quest Builders, Pack Our Adventure, Cozy Habitat,
 * Next-Step Adventure, Here Together, Spark Garden. Rewards grow:
 * pet items for effort-defined exceptional play (permanent) and
 * milestone badges (keepsakes that can turn in for points once;
 * badge battles are honestly labelled "coming later", not built).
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

  /* ================= registry schema v2 (v25) =================
   * Every record gains the plan's definition fields. The six shipped
   * games keep their original name/line/styles/topics above; the
   * DETAILS map below completes their records, and the six Phase-1
   * games are appended to GAMES with full records. reviewStatus is
   * the same honest line for all twelve: not clinically validated. */
  var REVIEW = 'not clinically validated';
  var DETAILS = {
    balloon: { supportNeeds: ['breath', 'overwhelmed'], collections: ['anxiety', 'copd', 'asthma'],
      intendedSkill: 'Breathing out slow, at your own pace',
      petRole: 'Your pet breathes with you and keeps the pace.',
      steps: ['Hold the button to breathe in', 'Let go to breathe out', 'Rest when you want'],
      adaptations: ['Hands-free way: your pet can lead', 'Works with calm motion on'],
      cautions: ['Breathe only if it feels good', 'Stop if breathing feels hard', 'If you cannot catch your breath, call 911'],
      evidenceNotes: 'Slow breathing with a longer breath out is taught in breathing-comfort care. This game is play, not treatment.',
      realWorldBridge: 'Try one slow breath out before a hard phone call.' },
    hunt: { supportNeeds: ['sensory', 'overwhelmed', 'worry'], collections: ['autism', 'anxiety'],
      intendedSkill: 'Noticing what is around you, one thing at a time',
      petRole: 'Your pet asks for soft things and looks with you.',
      steps: ['Your pet asks for a soft thing', 'Tap the ones you find', 'Three small searches make a round'],
      adaptations: ['Words-only way lives in Here Together', 'Other taps are never wrong — they just get a kind pointer'],
      cautions: ['Stop any time. Stopping is a full answer.'],
      evidenceNotes: 'Noticing what is around you is a common grounding practice. This game is play, not treatment.',
      realWorldBridge: 'In a real room, name one soft thing you can see.' },
    sorting: { supportNeeds: ['stay', 'start'], collections: ['adhd'],
      intendedSkill: 'Doing one small match at a time',
      petRole: 'Your pet sorts with you, one stone at a time.',
      steps: ['Tap a stone to hold it', 'Tap the basket with the same color word', 'Six stones finish the round'],
      adaptations: ['Stones wait at the bottom — they are never lost', 'No pace is set, ever'],
      cautions: ['Stop any time. The stones will wait.'],
      evidenceNotes: 'One small match at a time is a standard focus support. This game is play, not treatment.',
      realWorldBridge: 'Sort one real drawer the same way: one thing at a time.' },
    pattern: { supportNeeds: ['plan', 'stay'], collections: ['autism'],
      intendedSkill: 'Seeing a short order, then making your own',
      petRole: 'Your pet shows its pattern in shapes and words.',
      steps: ['Your pet makes a pattern of three shapes', 'It stays on screen in shapes and words', 'Make yours under it'],
      adaptations: ['The pattern never hides — memory is not the test', 'A different row is kept, never corrected'],
      cautions: ['Stop any time.'],
      evidenceNotes: 'Seeing steps in order is a standard routine support. This game is play, not treatment.',
      realWorldBridge: 'Lay out three real things in a row, in the order you will use them.' },
    garden: { supportNeeds: ['lowmood', 'start'], collections: ['lowmood', 'depression'],
      intendedSkill: 'One tiny kind action, done',
      petRole: 'Your pet watches the garden grow with you.',
      steps: ['Tap the water button', 'A flower grows', 'Your flowers stay'],
      adaptations: ['One tap is the whole game', 'Spark Garden grows flowers in this same garden'],
      cautions: ['Stop any time. Your flowers stay.'],
      evidenceNotes: 'Small kind actions are a standard low-day support. This game is play, not treatment.',
      realWorldBridge: 'One small kind thing in the real world counts the same way.' },
    pinwheel: { supportNeeds: ['breath'], collections: ['copd', 'asthma'],
      intendedSkill: 'Blowing out slow and soft',
      petRole: 'Your pet blows with you and counts the soft blows.',
      steps: ['Hold the button', 'Breathe out slow and soft', 'Let go to rest and breathe in'],
      adaptations: ['In calm motion, the wheel stays still and the words count', 'Short blows count as play'],
      cautions: ['The hold is a finger hold, never a breath hold', 'Blow only as soft as feels good', 'If you cannot catch your breath, call 911'],
      evidenceNotes: 'Blowing out against a light push is taught in breathing-comfort care. This game is play, not treatment.',
      realWorldBridge: 'Blow one real candle flame so it bends but stays lit.' }
  };
  GAMES.forEach(function (g) {
    var d = DETAILS[g.id] || {};
    g.title = g.name;
    g.supportNeeds = d.supportNeeds || [];
    g.collections = d.collections || g.topics.slice();
    g.intendedSkill = d.intendedSkill || '';
    g.petRole = d.petRole || '';
    g.steps = d.steps || [];
    g.adaptations = d.adaptations || [];
    g.cautions = d.cautions || [];
    g.evidenceNotes = d.evidenceNotes || '';
    g.realWorldBridge = d.realWorldBridge || '';
    g.reviewStatus = REVIEW;
  });
  /* The six Phase-1 games (plan §3.1–3.6). */
  [
    { id: 'tiny-quest', name: 'Tiny Quest Builders',
      line: 'Cut one big thing into tiny steps, with your pet.',
      styles: ['focus'], topics: ['adhd'],
      supportNeeds: ['start', 'plan'], collections: ['adhd'],
      intendedSkill: 'Cutting a big thing into a first tiny step',
      petRole: 'Your pet helps cut the steps and cheers the first one.',
      steps: ['Name the big thing', 'Your pet drafts small steps', 'Make the first step tiny', 'Save it to your plan'],
      adaptations: ['The steps are drafts — change any word', 'Shrink the first step as many times as you like'],
      cautions: ['Only do steps that are safe for you', 'Stop any time'],
      evidenceNotes: 'Cutting tasks into small steps is a standard planning support. This game is play, not treatment.',
      realWorldBridge: 'Your quest is saved with your task plans, so the first step is there when you are ready.' },
    { id: 'pack-adventure', name: 'Pack Our Adventure',
      line: 'Pack a bag together, one thing at a time.',
      styles: ['focus', 'lowdemand'], topics: ['adhd', 'autism'],
      supportNeeds: ['plan', 'change'], collections: ['adhd', 'autism'],
      intendedSkill: 'Getting ready for going somewhere',
      petRole: 'Your pet packs a tiny bag too, and counts with you.',
      steps: ['Say where you are going', 'Add things one at a time', 'Tick each thing as it goes in', 'Save the list if you want'],
      adaptations: ['Starter things you can tap to add', 'Your own words for every thing'],
      cautions: ['The list is a helper, not a test'],
      evidenceNotes: 'Ready-made lists are a standard planning support. This game is play, not treatment.',
      realWorldBridge: 'A saved list lives with your routines, ready for next time.' },
    { id: 'cozy-habitat', name: 'Cozy Habitat',
      line: 'Make a calm corner in the game. Then, only if you want, for real.',
      styles: ['calm', 'lowdemand'], topics: ['autism', 'anxiety'],
      supportNeeds: ['sensory', 'overwhelmed'], collections: ['autism', 'anxiety'],
      intendedSkill: 'Choosing what makes a place feel calm',
      petRole: 'Your pet sits in the corner with you and reads your plan back.',
      steps: ['Try looks in the game room', 'Pick the ones that feel calm', 'Write a comfort plan for your real room', 'Only if you tap yes, Rootling uses the look too'],
      adaptations: ['Every change shows in the game room first', 'One tap undoes a real change'],
      cautions: ['The game never changes your real settings on its own', 'Rootling has no sound. A plan can name things in your real room, like headphones.'],
      evidenceNotes: 'Choosing light, space, and word size is a standard comfort support. This game is play, not treatment.',
      realWorldBridge: 'Your comfort plan is saved with your sensory notes, in your own words.' },
    { id: 'next-step', name: 'Next-Step Adventure',
      line: 'See what comes now, next, and after — before a change.',
      styles: ['calm'], topics: ['autism', 'anxiety'],
      supportNeeds: ['change', 'plan'], collections: ['autism', 'anxiety'],
      intendedSkill: 'Seeing a change coming, in order',
      petRole: 'Your pet walks the path with you, one card at a time.',
      steps: ['Write what is happening now', 'Write what comes next', 'Write what comes after', 'Write your if-it-changes line'],
      adaptations: ['Just names, names and times, or names and pictures', 'Your own words everywhere'],
      cautions: ['Plans can change. The fallback line is there for that.'],
      evidenceNotes: 'Seeing steps in order before a change is a standard routine support. This game is play, not treatment.',
      realWorldBridge: 'Your path is saved with your routines, and your fallback line stays with it.' },
    { id: 'here-together', name: 'Here Together',
      line: 'The Grounding Hunt, in your real room — words only if you want.',
      styles: ['calm', 'grounding', 'lowdemand'], topics: ['autism', 'anxiety'],
      supportNeeds: ['sensory', 'overwhelmed', 'worry'], collections: ['autism', 'anxiety'],
      intendedSkill: 'Noticing your real room, one sense at a time',
      petRole: 'Your pet notices with you and never rushes you.',
      steps: ['Pick a sense: look, listen, touch, or words only', 'Your pet gives one small prompt', 'Tap Found it, or Skip this one', 'Three prompts make a round'],
      adaptations: ['Words-only way: read and think, nothing to find in the room', 'A This-feels-worse button is always here'],
      cautions: ['Only notice what is safe around you', 'If it feels worse, stop. The support page is one tap away.'],
      evidenceNotes: 'Noticing what is around you is a common grounding practice. This game is play, not treatment.',
      realWorldBridge: 'The same prompts work in any real room, any time.' },
    { id: 'spark-garden', name: 'Spark Garden',
      line: 'Plant one tiny kind action. Later, tell your pet how it went.',
      styles: ['lowdemand'], topics: ['lowmood', 'depression'],
      supportNeeds: ['lowmood', 'start'], collections: ['lowmood', 'depression'],
      intendedSkill: 'Picking one tiny kind action and trying it',
      petRole: 'Your pet keeps the seed safe and never minds the answer.',
      steps: ['Pick a kind of spark', 'Pick or write one tiny action', 'Your pet plants the seed', 'Later: I tried it, I rested instead, or Not today'],
      adaptations: ['Resting counts the same as trying', 'A seed can wait. It stays a seed until you are ready.'],
      cautions: ['Pick only actions that are safe for you', 'Not today is a full answer'],
      evidenceNotes: 'Small kind actions are a standard low-day support. This game is play, not treatment.',
      realWorldBridge: 'Trying grows a flower in the same garden as The Gentle Garden.' }
  ].forEach(function (g) { g.title = g.name; g.reviewStatus = REVIEW; GAMES.push(g); });

  /* ================= needs (plan §2) =================
   * Session-level by default. Remembered across visits ONLY when
   * memory consent is on. Needs change ORDER only — every game is
   * always listed and playable. Two needs are honestly not covered
   * by a Phase-1 game yet; the hub says so, never fakes coverage. */
  var NEEDS = [
    { id: 'start', label: 'Starting something', why: 'You chose help getting started.' },
    { id: 'plan', label: 'Planning and remembering', why: 'You chose help with planning and remembering.' },
    { id: 'stay', label: 'Staying with one task', why: 'You chose help staying with one task.' },
    { id: 'overwhelmed', label: 'Feeling overwhelmed', why: 'You chose help for a heavy, full feeling.' },
    { id: 'sensory', label: 'Sensory comfort', why: 'You chose help with how things feel around you.' },
    { id: 'change', label: 'Handling a change', why: 'You chose help with a change.' },
    { id: 'worry', label: 'Worry and uncertainty', why: 'You chose help with worry.' },
    { id: 'lowmood', label: 'Low mood or low energy', why: 'You chose help for a low day.' },
    { id: 'connect', label: 'Connection with other people', why: 'You chose help connecting with people.' },
    { id: 'breath', label: 'Breathing comfort and pacing', why: 'You chose help with breathing comfort.' },
    { id: 'play', label: 'Just playing together', why: '' }
  ];
  function needById(id) { for (var i = 0; i < NEEDS.length; i++) if (NEEDS[i].id === id) return NEEDS[i]; return null; }
  /* Needs with no (or only partial) Phase-1 game: the hub shows the
   * coming line for these instead of pretending. */
  var COMING_NEEDS = { connect: true, stay: true };
  /* The user's own topic words, mirrored for shelves (plan §6):
   * the app's own support library first, plain fallbacks second. */
  var TOPIC_WORDS = { adhd: 'Attention and ADHD', autism: 'Autism', anxiety: 'Anxiety and worry', lowmood: 'Low mood', depression: 'Low mood', copd: 'Breathing / COPD', asthma: 'Asthma' };
  function topicWord(id) {
    try {
      var lib = root.ROOTLING_SUPPORT;
      if (lib && lib.TOPICS) for (var i = 0; i < lib.TOPICS.length; i++) if (lib.TOPICS[i].id === id && lib.TOPICS[i].name) return lib.TOPICS[i].name;
    } catch (e) { /* fall through */ }
    return TOPIC_WORDS[id] || id;
  }

  /* ================= rewards: items + badges (addendum 2) ======
   * Items are earned by effort, defined per game — never by speed
   * or by beating anyone. Items and badges are permanent. A badge
   * can turn in for points exactly once (receipt-ledger guarded);
   * the badge itself stays as a keepsake either way. Badge battles
   * are a future mode: shown as "coming later", never built here. */
  var ITEMS = {
    'tiny-flag': { name: 'Tiny Flag', emoji: '\u{1F6A9}', how: 'For trying the first step of a tiny quest' },
    'explorer-map': { name: 'Explorer Map', emoji: '\u{1F5FA}\uFE0F', how: 'For packing everything on a list' },
    'cloud-charm': { name: 'Cloud Charm', emoji: '\u2601\uFE0F', how: 'For writing a comfort plan' },
    'path-lantern': { name: 'Path Lantern', emoji: '\u{1F3EE}', how: 'For writing an if-it-changes line' },
    'leaf-charm': { name: 'Leaf Charm', emoji: '\u{1F343}', how: 'For three rounds of noticing together' },
    'star-clip': { name: 'Star Clip', emoji: '\u2B50', how: 'For telling your pet how a spark went' },
    'rainbow-ribbon': { name: 'Rainbow Ribbon', emoji: '\u{1F308}', how: 'For trying all six new games' }
  };
  var BADGES = {
    'first-play': { name: 'First Play', line: 'You played a game with your pet.' },
    'quest-maker': { name: 'Quest Maker', line: 'You cut a big thing into tiny steps.' },
    'comfort-plan': { name: 'Comfort Planner', line: 'You wrote a comfort plan in your own words.' },
    'real-world': { name: 'Real-World Try', line: 'You tried a real step outside the game.' },
    'all-six': { name: 'Six New Games', line: 'You tried all six new games.' }
  };
  var NEW_GAME_IDS = ['tiny-quest', 'pack-adventure', 'cozy-habitat', 'next-step', 'here-together', 'spark-garden'];

  /* ================= store =================
   * v25 adds fields INSIDE the same store (no new store): useful
   * (usefulness marks, consent-gated), items + badges (permanent
   * keepsakes), sparks (Spark Garden seeds), lastNeeds (remembered
   * needs, consent-gated), installCard (installer-card dismissal —
   * see install.js). Store version stays 1; missing fields are
   * filled in on read, so older saves keep working. */
  function blankStore() {
    return { v: 1, garden: { flowers: 0 }, plays: {}, ledger: {}, useful: {}, items: {}, badges: {}, sparks: [], lastNeeds: [], installCard: '' };
  }
  function fillStore(d) {
    if (!d.useful || typeof d.useful !== 'object') d.useful = {};
    if (!d.items || typeof d.items !== 'object') d.items = {};
    if (!d.badges || typeof d.badges !== 'object') d.badges = {};
    if (!Array.isArray(d.sparks)) d.sparks = [];
    if (!Array.isArray(d.lastNeeds)) d.lastNeeds = [];
    if (typeof d.installCard !== 'string') d.installCard = '';
    return d;
  }
  function readStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blankStore();
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || d.v !== 1 || !d.garden || typeof d.garden.flowers !== 'number'
        || !d.plays || typeof d.plays !== 'object' || !d.ledger || typeof d.ledger !== 'object') return blankStore();
      return fillStore(d);
    } catch (e) { return blankStore(); }
  }
  function writeStore(s) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* private mode: play still works */ } }

  /* The app's own memory consent is the gate for remembering
   * anything across visits (plan §6): the consent record the
   * first-run wizard writes. Off = everything stays session-only. */
  function memoryOn() {
    try {
      var r = JSON.parse(localStorage.getItem('rootling-consent-v1') || 'null');
      return !!(r && r.memoryConsent === true);
    } catch (e) { return false; }
  }

  /* Permanent keepsakes. Earning is silent bookkeeping here; the
   * hub's keepsakes section is where the user sees them. */
  function earnItem(id) {
    if (!ITEMS[id]) return false;
    var s = readStore();
    if (s.items[id]) return false;
    s.items[id] = { at: new Date().toISOString() };
    writeStore(s);
    return true;
  }
  function earnBadge(id) {
    if (!BADGES[id]) return false;
    var s = readStore();
    if (s.badges[id]) return false;
    s.badges[id] = { at: new Date().toISOString(), turnedIn: false };
    writeStore(s);
    return true;
  }
  /* Turn a badge in for points, exactly once (receipt-ledger
   * guarded like every other award). The badge stays as a keepsake. */
  function turnInBadge(id) {
    var s = readStore();
    if (!s.badges[id] || s.badges[id].turnedIn) return false;
    if (!award('badge-turnin:' + id, 'badges')) return false;
    s = readStore();
    if (s.badges[id]) { s.badges[id].turnedIn = true; writeStore(s); }
    return true;
  }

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
    earnBadge('first-play');
    /* The usefulness check is offered at most once per game per
     * visit, on the next hub render — never inside the game. */
    if (!usefulAsked[gameId]) pendingUseful = gameId;
    return true;
  }
  function countPlay(gameId) {
    var s = readStore();
    s.plays[gameId] = (s.plays[gameId] || 0) + 1;
    writeStore(s);
    if (NEW_GAME_IDS.indexOf(gameId) !== -1) {
      var triedAll = NEW_GAME_IDS.every(function (id) { return (s.plays[id] || 0) > 0; });
      if (triedAll) { earnBadge('all-six'); earnItem('rainbow-ribbon'); }
    }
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
  var view = 'hub';           /* 'hub', 'preview', or a game id */
  var timers = [];            /* every timeout/interval a game runs */
  var sayEl = null;           /* the live pet speech line of the open game */
  /* v25 hub state: session-level unless memory consent is on. */
  var chosenNeeds = [];       /* need ids picked on the hub */
  var needsLoaded = false;    /* remembered needs load once per boot */
  var shelfTopic = null;      /* a chosen topic shelf, or null = all */
  var suggestDismissed = false;
  var pendingUseful = null;   /* game id owed a usefulness check */
  var usefulAsked = {};       /* game ids already asked this visit */
  var sessionUseful = {};     /* usefulness marks kept for this visit only */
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

  /* ================= hub (v25: needs-first) ================= */
  function appState() {
    try { return root.RootlingApp && root.RootlingApp.getState ? root.RootlingApp.getState() : null; } catch (e) { return null; }
  }
  function chosenTopics() {
    var st = appState();
    return st && Array.isArray(st.topics) ? st.topics : [];
  }
  /* Hub order: a game that fits a chosen need comes first, then a
   * game picked for the user's styles/topics. Order only — every
   * game is always listed and playable. */
  function hubOrder() {
    var feat = featuredIds();
    return GAMES.slice().sort(function (a, b) {
      var an = chosenNeeds.some(function (n) { return a.supportNeeds.indexOf(n) !== -1; }) ? 1 : 0;
      var bn = chosenNeeds.some(function (n) { return b.supportNeeds.indexOf(n) !== -1; }) ? 1 : 0;
      if (an !== bn) return bn - an;
      return (feat.indexOf(b.id) !== -1) - (feat.indexOf(a.id) !== -1);
    });
  }
  /* The pet's one suggestion, with its reason. Built ONLY from:
   * (a) a need the user picked on this hub, (b) games the user
   * marked useful, (c) the user's chosen styles/topics. Nothing is
   * read from mood, chats, days, or anything else. */
  function buildSuggestion(ordered) {
    var i, g;
    for (i = 0; i < chosenNeeds.length; i++) {
      var need = needById(chosenNeeds[i]);
      if (!need || !need.why) continue;
      for (var j = 0; j < ordered.length; j++) {
        if (ordered[j].supportNeeds.indexOf(need.id) !== -1) return { game: ordered[j], reason: need.why };
      }
    }
    var marks = {};
    if (memoryOn()) { var su = readStore().useful; for (var k in su) marks[k] = su[k]; }
    for (var m in sessionUseful) marks[m] = (marks[m] || 0) + sessionUseful[m];
    var best = null, bestN = 0;
    for (var id in marks) { if (marks[id] > bestN && gameById(id)) { best = gameById(id); bestN = marks[id]; } }
    if (best) return { game: best, reason: 'You marked this game useful before.' };
    var feat = featuredIds();
    for (i = 0; i < ordered.length; i++) {
      g = ordered[i];
      if (feat.indexOf(g.id) !== -1) return { game: g, reason: 'It fits the way you like to play.' };
    }
    return null;
  }

  function renderHub() {
    if (!rootEl) return;
    stopTimers(); view = 'hub'; sayEl = null;
    if (!needsLoaded) {
      needsLoaded = true;
      if (memoryOn()) {
        var remembered = readStore().lastNeeds;
        if (Array.isArray(remembered)) chosenNeeds = remembered.filter(function (n) { return !!needById(n); });
      }
    }
    rootEl.textContent = '';
    var wrap = el('div', 'games-wrap');
    var s = readStore();

    /* --- usefulness check: at most once per game per visit, never
     * blocks leaving, stored only when memory consent is on --- */
    if (pendingUseful && !usefulAsked[pendingUseful] && gameById(pendingUseful)) {
      var ug = gameById(pendingUseful);
      var uCard = el('div', 'games-useful');
      uCard.appendChild(el('p', 'q', petInfo().name + ' asks: was ' + ug.name + ' useful?'));
      var uRow = el('div', 'choice-row');
      var answer = function (mark) {
        usefulAsked[ug.id] = true; pendingUseful = null;
        if (mark > 0) {
          sessionUseful[ug.id] = (sessionUseful[ug.id] || 0) + 1;
          if (memoryOn()) { var st2 = readStore(); st2.useful[ug.id] = (st2.useful[ug.id] || 0) + 1; writeStore(st2); }
        }
        renderHub();
      };
      uRow.appendChild(btn('Yes, useful', 'btn btn-primary', function () { answer(1); }));
      uRow.appendChild(btn('A little', 'btn btn-soft', function () { answer(1); }));
      uRow.appendChild(btn('Not for me', 'btn btn-soft', function () { answer(0); }));
      uRow.appendChild(btn('Not now', 'btn btn-ghost', function () { usefulAsked[ug.id] = true; pendingUseful = null; renderHub(); }));
      uCard.appendChild(uRow);
      wrap.appendChild(uCard);
    }

    /* --- needs-first entry --- */
    wrap.appendChild(el('h4', 'games-hub-title', 'What would help right now?'));
    wrap.appendChild(el('p', 'q', 'Tap one, or more than one. You can change this any time. Rootling never guesses — it only uses what you pick.'));
    var chipRow = el('div', 'games-needs');
    NEEDS.forEach(function (n) {
      var on = chosenNeeds.indexOf(n.id) !== -1;
      var chip = btn(n.label, 'btn games-need-chip' + (on ? ' games-need-on' : ''));
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      chip.addEventListener('click', function () {
        var i = chosenNeeds.indexOf(n.id);
        if (i !== -1) chosenNeeds.splice(i, 1); else chosenNeeds.push(n.id);
        if (n.id === 'play') chosenNeeds = ['play'];
        if (memoryOn()) { var st3 = readStore(); st3.lastNeeds = chosenNeeds.slice(); writeStore(st3); }
        renderHub();
      });
      chipRow.appendChild(chip);
    });
    wrap.appendChild(chipRow);
    chosenNeeds.forEach(function (id) {
      var n = needById(id);
      if (n && n.why) wrap.appendChild(el('p', 'fineprint games-why', n.why));
    });
    if (chosenNeeds.some(function (id) { return !!COMING_NEEDS[id]; })) {
      wrap.appendChild(el('p', 'fineprint games-coming', 'More games for this are coming.'));
    }

    var ordered = hubOrder();

    /* --- the pet's suggestion, reason shown, one-tap dismiss --- */
    if (!suggestDismissed) {
      var sug = buildSuggestion(ordered);
      if (sug) {
        var sCard = el('div', 'games-suggest');
        var sPet = el('div', 'games-pet');
        var sBox = el('div', 'games-pet-box');
        sBox.appendChild(petNode(false));
        sPet.appendChild(sBox);
        var sSay = el('div', 'games-say-box');
        sSay.appendChild(el('p', 'pet-speech games-say', petInfo().name + ' says: Want to try ' + sug.game.name + ' together?'));
        sPet.appendChild(sSay);
        sCard.appendChild(sPet);
        sCard.appendChild(el('p', 'fineprint games-reason', 'Why this game: ' + sug.reason));
        var sRow = el('div', 'choice-row');
        sRow.appendChild(btn('Play', 'btn btn-primary', function () { renderPreview(sug.game.id); }));
        sRow.appendChild(btn('Not now', 'btn btn-ghost', function () { suggestDismissed = true; renderHub(); }));
        sCard.appendChild(sRow);
        wrap.appendChild(sCard);
      }
    }

    /* --- shelves: only topics the user already chose, in the
     * user's own words. "All games" is always here. Play never
     * asks for a condition. --- */
    var topics = chosenTopics();
    var shelfTopics = topics.filter(function (t) {
      return GAMES.some(function (g) { return g.collections.indexOf(t) !== -1; });
    });
    if (shelfTopics.length) {
      wrap.appendChild(el('p', 'games-label', 'Show games for:'));
      var shelfRow = el('div', 'games-shelves');
      var allChip = btn('All games', 'btn games-shelf-chip' + (!shelfTopic ? ' games-need-on' : ''));
      allChip.setAttribute('aria-pressed', !shelfTopic ? 'true' : 'false');
      allChip.addEventListener('click', function () { shelfTopic = null; renderHub(); });
      shelfRow.appendChild(allChip);
      shelfTopics.forEach(function (t) {
        var chip = btn(topicWord(t), 'btn games-shelf-chip' + (shelfTopic === t ? ' games-need-on' : ''));
        chip.setAttribute('aria-pressed', shelfTopic === t ? 'true' : 'false');
        chip.addEventListener('click', function () { shelfTopic = (shelfTopic === t) ? null : t; renderHub(); });
        shelfRow.appendChild(chip);
      });
      wrap.appendChild(shelfRow);
    }
    if (shelfTopic && !shelfTopics.length) shelfTopic = null;

    /* --- the games --- */
    wrap.appendChild(el('h4', 'games-hub-title', 'Choose a game'));
    wrap.appendChild(el('p', 'q', 'Short, calm games you play with your pet. Nothing counts down. Nothing is lost. Stop any time.'));
    var feat = featuredIds();
    var grid = el('div', 'games-cards');
    ordered.forEach(function (g) {
      if (shelfTopic && g.collections.indexOf(shelfTopic) === -1) return;
      var card = el('div', 'games-card');
      if (feat.indexOf(g.id) !== -1) card.appendChild(el('span', 'games-chip', 'Picked for you'));
      card.appendChild(el('h5', 'games-card-name', g.name));
      card.appendChild(el('p', 'games-card-line', g.line));
      card.appendChild(btn('Play', 'btn btn-primary games-play-btn', function () { renderPreview(g.id); }));
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
    if (s.garden.flowers > 0) wrap.appendChild(el('p', 'fineprint games-keepsake', 'Your garden has ' + s.garden.flowers + (s.garden.flowers === 1 ? ' flower' : ' flowers') + '. They stay.'));

    /* --- keepsakes: pet items + badges. Permanent. Badge battles
     * are a future mode and are labelled that way, not built. --- */
    var itemIds = Object.keys(s.items);
    var badgeIds = Object.keys(s.badges);
    if (itemIds.length || badgeIds.length) {
      var keep = el('div', 'games-keepsakes');
      keep.appendChild(el('h4', 'games-hub-title', 'Keepsakes'));
      if (itemIds.length) {
        keep.appendChild(el('p', 'games-label', 'Things your pet keeps:'));
        itemIds.forEach(function (id) {
          if (!ITEMS[id]) return;
          keep.appendChild(el('p', 'q games-keep-line', ITEMS[id].emoji + ' ' + ITEMS[id].name + ' — ' + ITEMS[id].how + '. It stays.'));
        });
      }
      if (badgeIds.length) {
        keep.appendChild(el('p', 'games-label', 'Badges:'));
        badgeIds.forEach(function (id) {
          if (!BADGES[id]) return;
          var row = el('div', 'games-badge-row');
          row.appendChild(el('p', 'q games-keep-line', '\u{1F3C5} ' + BADGES[id].name + ' — ' + BADGES[id].line));
          if (s.badges[id].turnedIn) {
            row.appendChild(el('p', 'fineprint', 'Turned in for points. The badge stays here as a keepsake.'));
          } else {
            row.appendChild(btn('Turn in for 5 points', 'btn btn-soft', function () { turnInBadge(id); renderHub(); }));
          }
          keep.appendChild(row);
        });
        keep.appendChild(el('p', 'fineprint', 'Badge battles are coming later. For now, badges are keepsakes — or points, when you turn one in.'));
      }
      wrap.appendChild(keep);
    }
    wrap.appendChild(backRow(false));
    rootEl.appendChild(wrap);
  }

  /* ================= preview step (v25) =================
   * Hub card -> preview -> game. The preview says what the game
   * is, what it is for, how it goes, and its honest review line,
   * before anything starts. openGame stays the direct way in. */
  function renderPreview(id) {
    var game = gameById(id);
    if (!game || !rootEl) return;
    stopTimers(); view = 'preview'; sayEl = null;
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
    sayBox.appendChild(el('p', 'pet-speech games-say', petInfo().name + ' is here with you.'));
    petRow.appendChild(sayBox);
    wrap.appendChild(petRow);
    wrap.appendChild(el('p', 'q', game.line));
    if (game.intendedSkill) wrap.appendChild(el('p', 'q', 'This game is for: ' + game.intendedSkill + '.'));
    if (game.petRole) wrap.appendChild(el('p', 'q', game.petRole));
    if (game.steps.length) {
      wrap.appendChild(el('p', 'games-label', 'How it goes:'));
      var ol = el('ol', 'games-steps');
      game.steps.forEach(function (st) { ol.appendChild(el('li', '', st)); });
      wrap.appendChild(ol);
    }
    if (game.adaptations.length) wrap.appendChild(el('p', 'fineprint', 'Ways to change it: ' + game.adaptations.join(' · ')));
    game.cautions.forEach(function (c) { wrap.appendChild(el('p', 'fineprint games-caution', c)); });
    wrap.appendChild(el('p', 'fineprint', 'This game is gentle practice and play. It is ' + game.reviewStatus + '.'));
    var row = el('div', 'choice-row');
    row.appendChild(btn('Start the game', 'btn btn-primary games-big-btn', function () { openGame(game.id); }));
    row.appendChild(btn('Back to games', 'btn btn-soft', function () { renderHub(); }));
    wrap.appendChild(row);
    wrap.appendChild(backRow(true));
    rootEl.appendChild(wrap);
    try { h.focus(); } catch (e) { /* ignore */ }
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
    else if (id === 'tiny-quest') openTinyQuest();
    else if (id === 'pack-adventure') openPack();
    else if (id === 'cozy-habitat') openCozy();
    else if (id === 'next-step') openNextStep();
    else if (id === 'here-together') openHereTogether();
    else if (id === 'spark-garden') openSpark();
  }

  /* ============ standard play controls (v25, plan §3.0) ========
   * Every Phase-1 game carries the same Pause / Skip / Stop row.
   * Pause keeps your place. Skip moves past the current bit. Stop
   * goes back to the hub — stopping is always a complete answer. */
  function playControls(body, onSkip) {
    var ctl = { paused: false };
    var row = el('div', 'choice-row games-controls');
    var pauseBtn = btn('Pause', 'btn btn-soft');
    pauseBtn.addEventListener('click', function () {
      ctl.paused = !ctl.paused;
      pauseBtn.textContent = ctl.paused ? 'Keep going' : 'Pause';
      say(ctl.paused ? 'Paused. Your place is kept.' : 'We keep going, at your pace.');
    });
    row.appendChild(pauseBtn);
    if (onSkip) {
      var skipBtn = btn('Skip', 'btn btn-soft');
      skipBtn.addEventListener('click', function () { if (!ctl.paused) onSkip(); });
      row.appendChild(skipBtn);
    }
    row.appendChild(btn('Stop', 'btn btn-soft', function () { renderHub(); }));
    body.appendChild(row);
    ctl.guard = function () {
      if (ctl.paused) { say('We are paused. Tap Keep going when you are ready.'); return true; }
      return false;
    };
    return ctl;
  }
  function textField(labelText) {
    var wrapF = el('div', 'games-field');
    wrapF.appendChild(el('label', 'games-label', labelText));
    var input = el('input', 'games-input');
    input.type = 'text';
    wrapF.appendChild(input);
    return { wrap: wrapF, input: input };
  }
  function uid(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36); }

  /* ===== bridges to the app's own stores (no new stores) =====
   * Prefer the owning module's LIVE object (its next save keeps
   * our change); fall back to the same localStorage key. */
  function execData() {
    try { if (root.RootlingExec && root.RootlingExec.getData) { var d = root.RootlingExec.getData(); if (d && typeof d === 'object') return d; } } catch (e) { /* fall through */ }
    try { var d2 = JSON.parse(localStorage.getItem('rootling-exec-v1') || 'null'); if (d2 && typeof d2 === 'object') return d2; } catch (e) { /* fall through */ }
    return { priority: '', parked: [], events: [], breakdowns: [], activeBreakdownId: null, anchor: null, focus: null, focusPlanMin: 25 };
  }
  function saveExec(d) { try { localStorage.setItem('rootling-exec-v1', JSON.stringify(d)); } catch (e) { /* play still works */ } }
  function wellData() {
    try { if (root.RootlingWell && root.RootlingWell.getWell) { var w = root.RootlingWell.getWell(); if (w && typeof w === 'object') return w; } } catch (e) { /* fall through */ }
    try { var w2 = JSON.parse(localStorage.getItem('rootling-well-v1') || 'null'); if (w2 && typeof w2 === 'object') return w2; } catch (e) { /* fall through */ }
    return { version: 1, dayPlan: 'regular', floorItems: [], routines: [], worryTime: '', worries: [], journal: [], unsent: [], mutedWords: [], sensory: [], contacts: [] };
  }
  function saveWell(w) { try { localStorage.setItem('rootling-well-v1', JSON.stringify(w)); } catch (e) { /* play still works */ } }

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

  /* ================= Tiny Quest Builders (v25) =================
   * Cut one big thing into tiny steps. The step drafts are plain
   * on-device templates — the user approves or edits every word;
   * they are never labelled as made by an AI. Saving writes a real
   * task breakdown into the exec store, so it lives in My Plan. */
  var QUEST_TEMPLATES = [
    { keys: ['clean', 'tidy', 'room', 'kitchen', 'wash', 'laundry'], steps: ['Get the bag or basket out', 'Pick up the things in one small corner', 'Wipe or wash one small part', 'Put the bag or basket away'] },
    { keys: ['call', 'phone', 'book', 'appointment'], steps: ['Find the phone number', 'Sit down with your phone', 'Make the call, or write what to say first', 'Write down what they said'] },
    { keys: ['shop', 'store', 'buy', 'food', 'groceries'], steps: ['Write the list', 'Get your bag and keys', 'Get the first three things on the list', 'Come home and put things away'] },
    { keys: [], steps: ['Get the things for it out', 'Open it up', 'Do the first small part', 'Put things away'] }
  ];
  var SHRINK_PREFIX = ['', 'Only the first bit: ', 'Just look at it: ', 'Just touch it: '];
  var tinyQuestState = null;
  function openTinyQuest() {
    var game = gameById('tiny-quest');
    var shell = gameShell(game, ['One big thing can be cut into tiny steps. Your pet drafts. You keep every word you like and change the rest.']);
    var body = shell.body;
    var st = { name: '', steps: [], shrink: 0, savedId: null, session: sessionId(), tried: false };
    tinyQuestState = st;
    var nameF = textField('What is the big thing?');
    body.appendChild(nameF.wrap);
    var draftBtn = btn('Ask my pet for steps', 'btn btn-primary');
    body.appendChild(draftBtn);
    var list = el('div', 'games-quest-steps');
    body.appendChild(list);
    var firstLine = el('p', 'games-big-line', '');
    firstLine.setAttribute('role', 'status'); firstLine.setAttribute('aria-live', 'polite');
    body.appendChild(firstLine);
    var addF = textField('Add your own step:');
    var addBtn = btn('Add this step', 'btn btn-soft');
    body.appendChild(addF.wrap);
    body.appendChild(addBtn);
    var actRow = el('div', 'choice-row');
    var shrinkBtn = btn('Make the first step smaller', 'btn btn-soft');
    var saveBtn = btn('Save my quest', 'btn btn-primary');
    actRow.appendChild(shrinkBtn); actRow.appendChild(saveBtn);
    body.appendChild(actRow);
    var finish = el('div', 'games-finish');
    finish.hidden = true;
    var triedBtn = btn('I tried the first step', 'btn btn-primary');
    var parkBtn = btn('Not today', 'btn btn-soft');
    finish.appendChild(triedBtn); finish.appendChild(parkBtn);
    body.appendChild(finish);
    var ctl = playControls(body, function () { say('Skipping is fine. The quest keeps what you made.'); renderHub(); });

    function renderSteps() {
      list.textContent = '';
      st.steps.forEach(function (s, i) {
        var row = el('div', 'games-step-row');
        row.appendChild(el('span', 'games-step-text', (i + 1) + '. ' + s));
        var rm = btn('Remove', 'btn btn-ghost games-step-rm');
        rm.addEventListener('click', function () { if (ctl.guard()) return; st.steps.splice(i, 1); st.shrink = 0; renderSteps(); });
        row.appendChild(rm);
        list.appendChild(row);
      });
      firstLine.textContent = st.steps.length ? 'First step: ' + st.steps[0] : '';
    }
    draftBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      st.name = nameF.input.value.trim();
      if (!st.name) { say('Write the big thing first. A few words is fine.'); return; }
      var low = st.name.toLowerCase();
      var t = QUEST_TEMPLATES[QUEST_TEMPLATES.length - 1];
      for (var i = 0; i < QUEST_TEMPLATES.length; i++) {
        if (QUEST_TEMPLATES[i].keys.some(function (k) { return low.indexOf(k) !== -1; })) { t = QUEST_TEMPLATES[i]; break; }
      }
      st.steps = t.steps.slice();
      st.shrink = 0;
      renderSteps();
      say('Here is a draft. Change any word. It is your quest.');
    });
    addBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      var v = addF.input.value.trim();
      if (!v) { say('Write a step first. Small words are fine.'); return; }
      st.steps.push(v);
      addF.input.value = '';
      renderSteps();
    });
    shrinkBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      if (!st.steps.length) { say('Ask for steps first, or add your own step.'); return; }
      st.shrink = Math.min(st.shrink + 1, SHRINK_PREFIX.length - 1);
      var base = st.steps[0];
      for (var i = 1; i < SHRINK_PREFIX.length; i++) if (base.indexOf(SHRINK_PREFIX[i]) === 0) base = base.slice(SHRINK_PREFIX[i].length);
      st.steps[0] = SHRINK_PREFIX[st.shrink] + base.charAt(0).toLowerCase() + base.slice(1);
      renderSteps();
      say(st.shrink >= SHRINK_PREFIX.length - 1 ? 'That is the tiniest first step. Tiny is good.' : 'Smaller. A tiny first step is a real step.');
    });
    saveBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      st.name = st.name || nameF.input.value.trim();
      if (!st.name || !st.steps.length) { say('The quest needs a name and at least one step.'); return; }
      var d = execData();
      if (!Array.isArray(d.breakdowns)) d.breakdowns = [];
      if (!Array.isArray(d.parked)) d.parked = [];
      var bd = { id: uid('task'), title: st.name, steps: st.steps.slice(), current: 0, mode: 'building', createdAt: Date.now() };
      d.breakdowns.push(bd);
      d.activeBreakdownId = bd.id;
      saveExec(d);
      st.savedId = bd.id;
      award('tiny-quest:save:' + bd.id, 'tiny-quest');
      earnBadge('quest-maker');
      cheer(shell.petBox);
      finish.hidden = false;
      say('Saved. Your quest is with your task plans. The first step is tiny and ready.');
    });
    triedBtn.addEventListener('click', function () {
      if (ctl.guard() || !st.savedId || st.tried) return;
      st.tried = true;
      var d = execData();
      (d.breakdowns || []).forEach(function (b) { if (b.id === st.savedId) b.current = Math.max(b.current || 0, 1); });
      saveExec(d);
      earnItem('tiny-flag');
      earnBadge('real-world');
      cheer(shell.petBox);
      say('You tried the first step. That is the brave part. Your pet keeps a Tiny Flag for that.');
    });
    parkBtn.addEventListener('click', function () {
      if (ctl.guard() || !st.savedId) return;
      var d = execData();
      if (!Array.isArray(d.parked)) d.parked = [];
      d.parked.push({ id: uid('park'), text: st.name, createdAt: Date.now() });
      saveExec(d);
      say('Parked. It will wait with your other parked things. Nothing is lost.');
    });
    say('Name one big thing. We will cut it tiny, together.');
    tinyQuestStateApi = st;
  }
  var tinyQuestStateApi = null;

  /* ================= Pack Our Adventure (v25) ==================
   * Pack a bag one thing at a time. The pet packs in step. A saved
   * list becomes a routine in the well store; unsaved, it is never
   * kept — the game says which. */
  var PACK_STARTERS = ['Water bottle', 'Snack', 'Tissues', 'Phone', 'Keys', 'Coat', 'Book', 'Headphones'];
  var packState = null;
  function openPack() {
    var game = gameById('pack-adventure');
    var shell = gameShell(game, ['Pack one thing at a time. Your pet packs a tiny bag too.']);
    var body = shell.body;
    var st = { dest: '', items: [], session: sessionId(), saved: false, ready: false };
    packState = st;
    var destF = textField('Where are you going?');
    body.appendChild(destF.wrap);
    body.appendChild(el('p', 'games-label', 'Tap to add:'));
    var chipRow = el('div', 'games-needs');
    PACK_STARTERS.forEach(function (name) {
      var chip = btn(name, 'btn games-need-chip');
      chip.setAttribute('aria-pressed', 'false');
      chip.addEventListener('click', function () {
        if (ctl.guard()) return;
        var i = st.items.findIndex(function (it) { return it.name === name; });
        if (i !== -1) { st.items.splice(i, 1); chip.setAttribute('aria-pressed', 'false'); chip.classList.remove('games-need-on'); }
        else { st.items.push({ name: name, packed: false }); chip.setAttribute('aria-pressed', 'true'); chip.classList.add('games-need-on'); }
        renderList();
      });
      chipRow.appendChild(chip);
    });
    body.appendChild(chipRow);
    var addF = textField('Add your own thing:');
    var addBtn = btn('Add this thing', 'btn btn-soft');
    body.appendChild(addF.wrap);
    body.appendChild(addBtn);
    var list = el('div', 'games-pack-list');
    body.appendChild(list);
    var mirror = el('p', 'q', '');
    mirror.setAttribute('role', 'status'); mirror.setAttribute('aria-live', 'polite');
    body.appendChild(mirror);
    var readyBtn = btn('We are ready', 'btn btn-primary games-big-btn');
    body.appendChild(readyBtn);
    var saveRow = el('div', 'choice-row');
    saveRow.hidden = true;
    saveRow.appendChild(el('span', 'q', 'Save this list to use again?'));
    var yesBtn = btn('Yes, save it', 'btn btn-primary');
    var noBtn = btn('No, just this once', 'btn btn-soft');
    saveRow.appendChild(yesBtn); saveRow.appendChild(noBtn);
    body.appendChild(saveRow);
    var ctl = playControls(body, function () { say('Skipping the packing is fine.'); renderHub(); });

    function renderList() {
      list.textContent = '';
      st.items.forEach(function (it) {
        var row = el('label', 'games-pack-row');
        var box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = !!it.packed;
        box.addEventListener('change', function () { it.packed = box.checked; renderMirror(); });
        row.appendChild(box);
        row.appendChild(el('span', '', it.name));
        list.appendChild(row);
      });
      renderMirror();
    }
    function renderMirror() {
      var n = st.items.filter(function (it) { return it.packed; }).length;
      mirror.textContent = st.items.length
        ? petInfo().name + ' packed ' + n + ' of ' + st.items.length + ' in the tiny bag too.'
        : 'The tiny bag is empty. Add one thing to start.';
    }
    addBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      var v = addF.input.value.trim();
      if (!v) { say('Write a thing first.'); return; }
      st.items.push({ name: v, packed: false });
      addF.input.value = '';
      renderList();
    });
    readyBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      st.dest = destF.input.value.trim();
      if (!st.items.length) { say('Add one thing first. One is enough.'); return; }
      st.ready = true;
      award('pack:ready:' + st.session, 'pack-adventure');
      var all = st.items.every(function (it) { return it.packed; });
      if (all) { earnItem('explorer-map'); say('Everything is packed. Your pet keeps an Explorer Map for that.'); }
      else say('Ready is ready. Packed or not, the list did its job.');
      cheer(shell.petBox);
      saveRow.hidden = false;
    });
    yesBtn.addEventListener('click', function () {
      if (st.saved) return;
      st.saved = true;
      var w = wellData();
      if (!Array.isArray(w.routines)) w.routines = [];
      w.routines.push({ id: uid('routine'), name: 'Pack list: ' + (st.dest || 'a trip'), steps: st.items.map(function (it) { return it.name; }), kind: 'pack-list' });
      saveWell(w);
      saveRow.hidden = true;
      say('Saved with your routines. It will be there next time.');
    });
    noBtn.addEventListener('click', function () {
      saveRow.hidden = true;
      say('Not saved. This list lives only here, only now.');
    });
    renderList();
    say('Where are we going? One thing at a time.');
    packStateApi = st;
  }
  var packStateApi = null;

  /* ================= Cozy Habitat (v25) ========================
   * Try looks in the game room first. A real change happens ONLY
   * on the explicit "Use this look" tap, goes through the app's
   * own Settings controls (so the appearance module itself saves
   * and applies it), is announced in plain words, and has a
   * one-tap Undo. Sound is never touched: Rootling has no sound;
   * the comfort plan can name things in the user's real room. */
  var cozyState = null;
  function currentAppearance() {
    try { if (root.RootlingAppearance && root.RootlingAppearance.getSettings) return root.RootlingAppearance.getSettings(); } catch (e) { /* fall through */ }
    try {
      var a = JSON.parse(localStorage.getItem('rootling-appearance-v1') || 'null');
      if (a && typeof a === 'object') return a;
    } catch (e) { /* fall through */ }
    return { theme: 'light', textSize: 'standard', font: 'standard', density: 'comfortable', calmMotion: false };
  }
  function setAppearanceControl(id, value, isCheck) {
    var c = document.getElementById(id);
    if (!c) return false;
    if (isCheck) { if (c.checked === !!value) return false; c.checked = !!value; }
    else { if (c.value === value) return false; c.value = value; }
    c.dispatchEvent(new root.Event('change', { bubbles: true }));
    return true;
  }
  var APPEAR_WORDS = { theme: 'colours', textSize: 'word size', density: 'space', calmMotion: 'calm motion' };
  function applyAppearance(map) {
    var changed = [];
    if (setAppearanceControl('appearance-theme', map.theme)) changed.push('theme');
    if (setAppearanceControl('appearance-text-size', map.textSize)) changed.push('textSize');
    if (setAppearanceControl('appearance-density', map.density)) changed.push('density');
    if (setAppearanceControl('appearance-calm-motion', map.calmMotion, true)) changed.push('calmMotion');
    return changed;
  }
  function openCozy() {
    var game = gameById('cozy-habitat');
    var shell = gameShell(game, ['Make the game room calm. Nothing real changes unless you tap the yes button.']);
    var body = shell.body;
    var before = currentAppearance();
    var st = { preview: { theme: before.theme, textSize: before.textSize, density: before.density, calmMotion: !!before.calmMotion },
      before: before, applied: false, undone: false, planSaved: false, plan: [], session: sessionId() };
    cozyState = st;
    var scene = el('div', 'games-cozy-scene');
    scene.setAttribute('aria-label', 'The game room');
    var scenePet = el('div', 'games-pet-box');
    scenePet.appendChild(petNode(false));
    scene.appendChild(scenePet);
    var sceneWords = el('p', 'games-cozy-words', 'Calm words look like this. \u{1F33F}');
    scene.appendChild(sceneWords);
    body.appendChild(scene);
    var note = el('p', 'fineprint', 'This is only in the game room for now.');
    note.setAttribute('role', 'status'); note.setAttribute('aria-live', 'polite');
    body.appendChild(note);

    function paintScene() {
      scene.setAttribute('data-theme-pick', st.preview.theme);
      scene.setAttribute('data-density-pick', st.preview.density);
      sceneWords.style.fontSize = st.preview.textSize === 'xlarge' ? '1.5em' : st.preview.textSize === 'large' ? '1.25em' : '1em';
      scene.style.padding = st.preview.density === 'compact' ? '8px' : '20px';
    }
    function pickRow(labelText, key, options) {
      body.appendChild(el('p', 'games-label', labelText));
      var row = el('div', 'games-needs');
      options.forEach(function (o) {
        var chip = btn(o[1], 'btn games-need-chip' + (st.preview[key] === o[0] ? ' games-need-on' : ''));
        chip.setAttribute('aria-pressed', st.preview[key] === o[0] ? 'true' : 'false');
        chip.addEventListener('click', function () {
          if (ctl.guard()) return;
          st.preview[key] = o[0];
          paintScene();
          Array.prototype.forEach.call(row.children, function (c2, i2) {
            var on = options[i2][0] === o[0];
            c2.classList.toggle('games-need-on', on);
            c2.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          say('The game room changed. Only the game room, for now.');
        });
        row.appendChild(chip);
      });
      body.appendChild(row);
      return row;
    }
    pickRow('Colours:', 'theme', [['light', 'Soft light'], ['dark', 'Dark'], ['contrast', 'High contrast']]);
    pickRow('Word size:', 'textSize', [['standard', 'Words: usual'], ['large', 'Words: bigger'], ['xlarge', 'Words: biggest']]);
    pickRow('Space:', 'density', [['comfortable', 'Roomy'], ['compact', 'Close together']]);
    var motionRow = el('div', 'choice-row');
    var motionBtn = btn(st.preview.calmMotion ? 'Calm motion: on' : 'Calm motion: off', 'btn btn-soft');
    motionBtn.setAttribute('aria-pressed', st.preview.calmMotion ? 'true' : 'false');
    motionBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      st.preview.calmMotion = !st.preview.calmMotion;
      motionBtn.textContent = st.preview.calmMotion ? 'Calm motion: on' : 'Calm motion: off';
      motionBtn.setAttribute('aria-pressed', st.preview.calmMotion ? 'true' : 'false');
      sceneWords.textContent = st.preview.calmMotion ? 'Calm words look like this. Nothing moves. \u{1F33F}' : 'Calm words look like this. \u{1F33F}';
    });
    motionRow.appendChild(motionBtn);
    body.appendChild(motionRow);

    var applyRow = el('div', 'choice-row');
    var applyBtn = btn('Use this look in Rootling too', 'btn btn-primary');
    var undoBtn = btn('Undo that change', 'btn btn-soft');
    undoBtn.hidden = true;
    applyRow.appendChild(applyBtn); applyRow.appendChild(undoBtn);
    body.appendChild(applyRow);
    var announce = el('p', 'q', '');
    announce.setAttribute('role', 'status'); announce.setAttribute('aria-live', 'polite');
    body.appendChild(announce);
    applyBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      st.before = currentAppearance();
      var changed = applyAppearance(st.preview);
      if (!changed.length) { announce.textContent = 'Rootling already looks like this. Nothing changed.'; return; }
      st.applied = true; st.undone = false;
      undoBtn.hidden = false;
      award('cozy:apply:' + st.session, 'cozy-habitat');
      var words = changed.map(function (k) { return APPEAR_WORDS[k]; });
      announce.textContent = (words.length === 1 ? 'One thing changed here: ' : 'Things changed here: ') + words.join(' and ') + '.';
      say('Done. You can undo it with one tap.');
    });
    undoBtn.addEventListener('click', function () {
      if (ctl.guard() || st.undone) return;
      applyAppearance({ theme: st.before.theme, textSize: st.before.textSize, density: st.before.density, calmMotion: !!st.before.calmMotion });
      st.undone = true;
      undoBtn.hidden = true;
      announce.textContent = 'Undone. Rootling looks like it did before.';
      say('Back to how it was.');
    });

    /* --- comfort plan for the user's REAL room --- */
    body.appendChild(el('p', 'games-label', 'A comfort plan for your real room:'));
    body.appendChild(el('p', 'fineprint', 'Tap the things that help in your real room. Your pet will read the plan back, one thing at a time.'));
    var PLAN_CHIPS = ['Headphones', 'A quieter room', 'Softer light', 'A break', 'Fewer things at once', 'None of these', 'I am not sure'];
    var planRow = el('div', 'games-needs');
    PLAN_CHIPS.forEach(function (name) {
      var chip = btn(name, 'btn games-need-chip');
      chip.setAttribute('aria-pressed', 'false');
      chip.addEventListener('click', function () {
        if (ctl.guard()) return;
        var i = st.plan.indexOf(name);
        if (i !== -1) { st.plan.splice(i, 1); chip.classList.remove('games-need-on'); chip.setAttribute('aria-pressed', 'false'); }
        else { st.plan.push(name); chip.classList.add('games-need-on'); chip.setAttribute('aria-pressed', 'true'); }
      });
      planRow.appendChild(chip);
    });
    body.appendChild(planRow);
    var planBtn = btn('Save my comfort plan', 'btn btn-primary');
    body.appendChild(planBtn);
    var readback = el('div', 'games-readback');
    body.appendChild(readback);
    planBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      if (!st.plan.length) { say('Tap one thing first. "I am not sure" counts.'); return; }
      var w = wellData();
      w.comfortPlan = { items: st.plan.slice(), at: new Date().toISOString() };
      saveWell(w);
      st.planSaved = true;
      award('cozy:plan:' + st.session, 'cozy-habitat');
      earnItem('cloud-charm');
      earnBadge('comfort-plan');
      cheer(shell.petBox);
      readback.textContent = '';
      readback.appendChild(el('p', 'games-label', 'Your plan says:'));
      st.plan.forEach(function (item, i) { readback.appendChild(el('p', 'q', (i + 1) + '. ' + item)); });
      say('Your plan says: ' + st.plan[0] + '. It is saved with your sensory notes. Your pet keeps a Cloud Charm for it.');
    });
    var ctl = playControls(body, null);
    paintScene();
    say('This room is ours to make calm. Try anything.');
    cozyStateApi = st;
  }
  var cozyStateApi = null;

  /* ================= Next-Step Adventure (v25) =================
   * v1 form per the plan: now / next / after cards at a detail
   * level the user picks, plus the user's own fallback line. The
   * full Change Card is NOT folded in — that is Daniel's open
   * call. The saved path lives with the routines. */
  var nextStepState = null;
  function openNextStep() {
    var game = gameById('next-step');
    var shell = gameShell(game, ['See the change before it comes: what is now, what is next, what is after. In your own words.']);
    var body = shell.body;
    var st = { detail: 'names', saved: false, session: sessionId() };
    nextStepState = st;
    body.appendChild(el('p', 'games-label', 'How much detail?'));
    var detailRow = el('div', 'games-needs');
    [['names', 'Just the names'], ['times', 'Names and times'], ['pictures', 'Names and pictures']].forEach(function (o) {
      var chip = btn(o[1], 'btn games-need-chip' + (st.detail === o[0] ? ' games-need-on' : ''));
      chip.setAttribute('aria-pressed', st.detail === o[0] ? 'true' : 'false');
      chip.addEventListener('click', function () {
        if (ctl.guard()) return;
        st.detail = o[0];
        Array.prototype.forEach.call(detailRow.children, function (c2, i2) {
          var on = ['names', 'times', 'pictures'][i2] === o[0];
          c2.classList.toggle('games-need-on', on);
          c2.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        paintCards();
      });
      detailRow.appendChild(chip);
    });
    body.appendChild(detailRow);
    var PICS = ['\u{1F3E0}', '\u{1F68C}', '\u{1F373}\uFE0F', '\u{1F4DA}', '\u{1F6CF}\uFE0F', '\u{1F3A8}', '\u{1F33F}', '\u2B50'];
    var rows = {};
    ['now', 'next', 'after'].forEach(function (key) {
      var label = key === 'now' ? 'Now:' : key === 'next' ? 'Next:' : 'After that:';
      var f = textField(label);
      body.appendChild(f.wrap);
      var extra = el('div', 'games-step-extra');
      var time = el('input', 'games-input games-time');
      time.type = 'text';
      time.setAttribute('aria-label', label + ' time');
      time.placeholder = 'A time, if you want';
      extra.appendChild(time);
      var picRow = el('div', 'games-needs');
      var picState = { value: '' };
      PICS.forEach(function (p) {
        var chip = btn(p, 'btn games-need-chip');
        chip.setAttribute('aria-pressed', 'false');
        chip.addEventListener('click', function () {
          picState.value = (picState.value === p) ? '' : p;
          Array.prototype.forEach.call(picRow.children, function (c2) {
            var on = c2.textContent === picState.value;
            c2.classList.toggle('games-need-on', on);
            c2.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          paintCards();
        });
        picRow.appendChild(chip);
      });
      extra.appendChild(picRow);
      body.appendChild(extra);
      rows[key] = { input: f.input, time: time, extra: extra, picRow: picRow, pic: picState };
      f.input.addEventListener('input', paintCards);
      time.addEventListener('input', paintCards);
    });
    var cards = el('div', 'games-path');
    body.appendChild(cards);
    var fbF = textField('If this changes, I can…');
    body.appendChild(fbF.wrap);
    var saveBtn = btn('Save my path', 'btn btn-primary games-big-btn');
    body.appendChild(saveBtn);
    var ctl = playControls(body, null);

    function paintCards() {
      ['now', 'next', 'after'].forEach(function (key) {
        rows[key].time.hidden = st.detail !== 'times';
        rows[key].picRow.hidden = st.detail !== 'pictures';
      });
      cards.textContent = '';
      ['now', 'next', 'after'].forEach(function (key, i) {
        var r = rows[key];
        var card = el('div', 'games-path-card');
        var head = (key === 'now' ? 'Now' : key === 'next' ? 'Next' : 'After');
        var txt = r.input.value.trim() || 'Nothing written yet';
        card.appendChild(el('p', 'games-label', head));
        if (st.detail === 'pictures' && r.pic.value) card.appendChild(el('p', 'games-path-pic', r.pic.value));
        card.appendChild(el('p', 'q', txt));
        if (st.detail === 'times' && r.time.value.trim()) card.appendChild(el('p', 'fineprint', r.time.value.trim()));
        cards.appendChild(card);
        if (i < 2) cards.appendChild(el('p', 'games-path-arrow', '\u2193'));
      });
    }
    saveBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      var now = rows.now.input.value.trim(), next = rows.next.input.value.trim(), after = rows.after.input.value.trim();
      var fb = fbF.input.value.trim();
      if (!next) { say('Write what comes next first. That is the only part you must write.'); return; }
      var w = wellData();
      if (!Array.isArray(w.routines)) w.routines = [];
      var stepsArr = [now, next, after].filter(function (x) { return !!x; });
      var existing = -1;
      w.routines.forEach(function (r, i) { if (r && r.kind === 'next-step') existing = i; });
      var rec = { id: existing !== -1 ? w.routines[existing].id : uid('routine'), name: 'My next step: ' + next, steps: stepsArr, fallback: fb, kind: 'next-step' };
      if (existing !== -1) w.routines[existing] = rec; else w.routines.push(rec);
      saveWell(w);
      st.saved = true;
      award('next-step:save:' + st.session, 'next-step');
      if (fb) earnItem('path-lantern');
      cheer(shell.petBox);
      say(fb ? 'Saved with your routines. Your if-it-changes line stays with it. Your pet keeps a Path Lantern for it.' : 'Saved with your routines.');
    });
    paintCards();
    say('We walk the path slowly. Now, next, after.');
    nextStepStateApi = st;
  }
  var nextStepStateApi = null;

  /* ================= Here Together (v25) =====================
   * The Grounding Hunt, in the user's real room. One sense at a
   * time, one small prompt at a time. The clinical name for this
   * practice never appears. "This feels worse" is always on
   * screen and stops the game at once. */
  var HERE_PROMPTS = {
    look: ['Find one thing that is soft to look at', 'Find one thing that is green, or growing', 'Find the biggest thing in the room', 'Find one thing with a round shape'],
    listen: ['Listen for the farthest sound you can hear', 'Listen for a sound close to you', 'Listen for a sound that comes and goes', 'Listen for your own breathing, just as it is'],
    touch: ['Touch something smooth', 'Touch something cool', 'Touch something soft', 'Hold something with a little weight'],
    words: ['Think of one word for this room', 'Think of one word for the air in here', 'Think of one word for how the light is', 'Think of one kind word for yourself']
  };
  var hereState = null;
  function openHereTogether() {
    var game = gameById('here-together');
    var shell = gameShell(game, ['Notice your real room, one small prompt at a time. There is no wrong answer.']);
    var body = shell.body;
    var st = { sense: null, idx: 0, answered: 0, rounds: 0, session: sessionId(), stopped: false };
    hereState = st;
    body.appendChild(el('p', 'games-label', 'Pick a sense:'));
    var senseRow = el('div', 'games-needs');
    [['look', 'Look'], ['listen', 'Listen'], ['touch', 'Touch'], ['words', 'Words only']].forEach(function (o) {
      var chip = btn(o[1], 'btn games-need-chip');
      chip.setAttribute('aria-pressed', 'false');
      chip.addEventListener('click', function () {
        if (ctl.guard() || st.stopped) return;
        st.sense = o[0]; st.idx = 0;
        Array.prototype.forEach.call(senseRow.children, function (c2, i2) {
          var on = ['look', 'listen', 'touch', 'words'][i2] === o[0];
          c2.classList.toggle('games-need-on', on);
          c2.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        showPrompt();
      });
      senseRow.appendChild(chip);
    });
    body.appendChild(senseRow);
    var prompt = el('p', 'games-big-line', 'Pick a sense to start.');
    prompt.setAttribute('role', 'status'); prompt.setAttribute('aria-live', 'polite');
    body.appendChild(prompt);
    var row = el('div', 'choice-row');
    var foundBtn = btn('Found it', 'btn btn-primary');
    var skipBtn = btn('Skip this one', 'btn btn-soft');
    foundBtn.hidden = true; skipBtn.hidden = true;
    row.appendChild(foundBtn); row.appendChild(skipBtn);
    body.appendChild(row);
    var worseBtn = btn('This feels worse', 'btn btn-soft games-worse');
    body.appendChild(worseBtn);
    var stopPanel = el('div', 'games-finish');
    stopPanel.hidden = true;
    stopPanel.appendChild(el('p', 'q', 'We stopped. Stopping is a full answer.'));
    var spRow = el('div', 'choice-row');
    spRow.appendChild(btn('Try a different game', 'btn btn-primary', function () { renderHub(); }));
    spRow.appendChild(btn('Open the support page', 'btn btn-soft', function () {
      try { if (root.RootlingWell && root.RootlingWell.openSafety) { root.RootlingWell.openSafety(); return; } } catch (e) { /* fall through */ }
      var tab = document.querySelector('[data-nav-view="support"]');
      if (tab) tab.click();
    }));
    stopPanel.appendChild(spRow);
    body.appendChild(stopPanel);
    var ctl = playControls(body, function () { if (!st.stopped) advance(false); });

    function showPrompt() {
      if (!st.sense) return;
      var list = HERE_PROMPTS[st.sense];
      prompt.textContent = list[st.idx % list.length];
      foundBtn.hidden = false; skipBtn.hidden = false;
      say('One small prompt. Take all the time you need.');
    }
    function advance(foundIt) {
      if (!st.sense || st.stopped) return;
      st.idx++;
      st.answered++;
      if (foundIt) say('Good noticing. We are here, together.');
      if (st.answered % 3 === 0) {
        st.rounds++;
        award('here-together:' + st.session + ':' + st.rounds, 'here-together');
        cheer(shell.petBox);
        if (st.rounds >= 3) earnItem('leaf-charm');
        prompt.textContent = 'That is a round of three. Rest, or keep noticing.';
        say(st.rounds >= 3 ? 'Three rounds of noticing. Your pet keeps a Leaf Charm for that.' : 'A round done. Rest is part of this game.');
        foundBtn.hidden = true; skipBtn.hidden = true;
        var moreRow = el('div', 'choice-row');
        moreRow.appendChild(btn('Keep noticing', 'btn btn-primary', function () { moreRow.remove(); showPrompt(); }));
        moreRow.appendChild(btn('That is enough', 'btn btn-soft', function () { renderHub(); }));
        body.appendChild(moreRow);
        return;
      }
      showPrompt();
    }
    foundBtn.addEventListener('click', function () { if (!ctl.guard() && !st.stopped) advance(true); });
    skipBtn.addEventListener('click', function () { if (!ctl.guard() && !st.stopped) advance(false); });
    worseBtn.addEventListener('click', function () {
      st.stopped = true;
      stopTimers();
      foundBtn.hidden = true; skipBtn.hidden = true;
      stopPanel.hidden = false;
      prompt.textContent = 'We stopped.';
      say('We stopped. You do not have to say why.');
    });
    say('We notice this room together. Slow is fine.');
    hereStateApi = st;
  }
  var hereStateApi = null;

  /* ================= Spark Garden (v25) =======================
   * Plant one tiny kind action as a seed. On a later open, the
   * user can say how it went: tried it, rested instead (counts
   * the same), or not today (the seed simply waits, as long as
   * it takes). Tried/rested grows a flower in the SAME bed
   * as The Gentle Garden. */
  var SPARK_IDEAS = {
    fun: ['Listen to one song you like', 'Look at the sky for one minute', 'Watch one short funny clip'],
    matter: ['Write one kind line to someone', 'Put one thing back in its place', 'Read one page of a book you like'],
    people: ['Say hi to one person', 'Sit with a person for a little bit', 'Send one short message'],
    done: ['Put one thing away', 'Throw one thing in the bin', 'Tick one tiny thing off a list']
  };
  var sparkState = null;
  function openSpark() {
    var game = gameById('spark-garden');
    var shell = gameShell(game, ['One tiny kind action is a seed. Your pet keeps it safe. Resting counts the same as trying.']);
    var body = shell.body;
    var s0 = readStore();
    var waiting = null;
    for (var i = 0; i < s0.sparks.length; i++) if (s0.sparks[i].state === 'waiting') { waiting = s0.sparks[i]; break; }
    var st = { kind: null, ideaAt: 0, waitingId: waiting ? waiting.id : null, session: sessionId(), planted: false, reported: false };
    sparkState = st;

    if (waiting) {
      var wCard = el('div', 'games-useful');
      wCard.appendChild(el('p', 'games-big-line', '\u{1F331} Your seed is waiting: ' + waiting.action));
      wCard.appendChild(el('p', 'q', 'How did it go? Any answer is fine.'));
      var wRow = el('div', 'choice-row');
      var report = function (how) {
        if (ctl.guard() || st.reported) return;
        st.reported = true;
        var s = readStore();
        s.sparks.forEach(function (sp) { if (sp.id === waiting.id) sp.state = 'done-' + how; });
        if (how === 'tried' || how === 'rested') {
          s.garden.flowers++;
          writeStore(s);
          award('spark:' + waiting.id, 'spark-garden');
          earnItem('star-clip');
          if (how === 'tried') earnBadge('real-world');
          cheer(shell.petBox);
          say(how === 'tried'
            ? 'You tried it. A flower grew in the garden. Your pet keeps a Star Clip for that.'
            : 'You rested. Resting counts the same here. A flower grew in the garden.');
        } else {
          writeStore(s);
          say('Not today is a full answer. The seed is planted again, and it can wait.');
          var s2 = readStore();
          s2.sparks.forEach(function (sp) { if (sp.id === waiting.id) sp.state = 'waiting'; });
          writeStore(s2);
        }
        plantBlock.hidden = false;
      };
      wRow.appendChild(btn('I tried it', 'btn btn-primary', function () { report('tried'); }));
      wRow.appendChild(btn('I rested instead', 'btn btn-soft', function () { report('rested'); }));
      wRow.appendChild(btn('Not today', 'btn btn-soft', function () { report('later'); }));
      wCard.appendChild(wRow);
      body.appendChild(wCard);
    }

    var plantBlock = el('div', '');
    if (waiting) plantBlock.hidden = true;
    plantBlock.appendChild(el('p', 'games-label', 'Plant a new seed:'));
    plantBlock.appendChild(el('p', 'games-label', 'What kind of spark?'));
    var kindRow = el('div', 'games-needs');
    [['fun', 'Something fun'], ['matter', 'Something that matters'], ['people', 'Time with a person'], ['done', 'Getting one thing done']].forEach(function (o) {
      var chip = btn(o[1], 'btn games-need-chip');
      chip.setAttribute('aria-pressed', 'false');
      chip.addEventListener('click', function () {
        if (ctl.guard()) return;
        st.kind = o[0]; st.ideaAt = 0;
        Array.prototype.forEach.call(kindRow.children, function (c2, i2) {
          var on = ['fun', 'matter', 'people', 'done'][i2] === o[0];
          c2.classList.toggle('games-need-on', on);
          c2.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        ideaLine.textContent = 'Tap "Show me an idea" for a tiny action, or write your own.';
      });
      kindRow.appendChild(chip);
    });
    plantBlock.appendChild(kindRow);
    var ideaLine = el('p', 'q', 'Pick a kind first.');
    plantBlock.appendChild(ideaLine);
    var ideaBtn = btn('Show me an idea', 'btn btn-soft');
    plantBlock.appendChild(ideaBtn);
    var actF = textField('Your tiny action:');
    plantBlock.appendChild(actF.wrap);
    var plantBtn = btn('Plant this seed', 'btn btn-primary games-big-btn');
    plantBlock.appendChild(plantBtn);
    body.appendChild(plantBlock);
    var bedLine = el('p', 'fineprint', '');
    body.appendChild(bedLine);
    var ctl = playControls(body, null);

    function paintBed() {
      var s = readStore();
      bedLine.textContent = 'The shared garden has ' + s.garden.flowers + (s.garden.flowers === 1 ? ' flower' : ' flowers') + '. They stay.';
    }
    ideaBtn.addEventListener('click', function () {
      if (ctl.guard()) return;
      var pool = [];
      try { if (root.RootlingActivities && root.RootlingActivities.lowEnergy) pool = root.RootlingActivities.lowEnergy.map(function (a) { return a.name; }); } catch (e) { /* curated list below is enough */ }
      var ideas = (st.kind && SPARK_IDEAS[st.kind] ? SPARK_IDEAS[st.kind] : []).concat(pool);
      if (!ideas.length) { say('Write your own tiny action. Any small kind thing counts.'); return; }
      var idea = ideas[st.ideaAt % ideas.length];
      st.ideaAt++;
      ideaLine.textContent = 'Idea: ' + idea;
      actF.input.value = idea;
    });
    plantBtn.addEventListener('click', function () {
      if (ctl.guard() || st.planted) return;
      var action = actF.input.value.trim();
      if (!action) { say('Write one tiny action, or tap "Show me an idea" first.'); return; }
      var s = readStore();
      s.sparks.push({ id: uid('spark'), action: action, kind: st.kind || '', at: new Date().toISOString(), state: 'waiting' });
      writeStore(s);
      st.planted = true;
      cheer(shell.petBox);
      say('Planted. Come back any day and tell me how it went. \u{1F331}');
      paintBed();
    });
    paintBed();
    say('One tiny kind action. That is the whole game.');
    sparkStateApi = st;
  }
  var sparkStateApi = null;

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
    needs: NEEDS,
    items: ITEMS,
    badges: BADGES,
    BREATH_MS: BREATH_MS,
    PINWHEEL_MIN_MS: PINWHEEL_MIN_MS,
    open: openGame,
    preview: renderPreview,
    hub: renderHub,
    getStore: function () { try { return readStore(); } catch (e) { return null; } },
    debug: function () {
      var st25 = readStore();
      return {
        view: view,
        balloon: balloonStateApi ? { phase: balloonStateApi.phase, rounds: balloonStateApi.rounds, leading: balloonStateApi.leading } : null,
        hunt: huntStateApi ? { asksDone: huntStateApi.asksDone, found: huntStateApi.found, need: huntStateApi.need, target: huntStateApi.target ? huntStateApi.target.key : null } : null,
        sorting: sortStateApi ? { sorted: sortStateApi.sorted, spawned: sortStateApi.spawned, held: sortStateApi.held ? sortStateApi.held.color.key : null } : null,
        pattern: patternStateApi ? { pet: patternStateApi.pet.map(function (s) { return s.key; }), mine: patternStateApi.mine.map(function (s) { return s.key; }), matched: patternStateApi.matched } : null,
        garden: gardenStateApi ? { stage: gardenStateApi.stage, flowers: readStore().garden.flowers } : null,
        pinwheel: pinStateApi ? { blows: pinStateApi.blows, angle: pinStateApi.angle } : null,
        phase1: {
          needs: chosenNeeds.slice(),
          shelf: shelfTopic,
          pendingUseful: pendingUseful,
          items: Object.keys(st25.items),
          badges: Object.keys(st25.badges),
          sparksWaiting: st25.sparks.filter(function (x) { return x.state === 'waiting'; }).length,
          tinyQuest: tinyQuestStateApi ? { steps: tinyQuestStateApi.steps.length, savedId: tinyQuestStateApi.savedId, tried: tinyQuestStateApi.tried } : null,
          pack: packStateApi ? { count: packStateApi.items.length, packed: packStateApi.items.filter(function (i) { return i.packed; }).length, ready: packStateApi.ready, saved: packStateApi.saved } : null,
          cozy: cozyStateApi ? { applied: cozyStateApi.applied, planSaved: cozyStateApi.planSaved, preview: cozyStateApi.preview } : null,
          nextStep: nextStepStateApi ? { saved: nextStepStateApi.saved, detail: nextStepStateApi.detail } : null,
          here: hereStateApi ? { sense: hereStateApi.sense, answered: hereStateApi.answered, rounds: hereStateApi.rounds, stopped: hereStateApi.stopped } : null,
          spark: sparkStateApi ? { planted: sparkStateApi.planted, reported: sparkStateApi.reported, waitingId: sparkStateApi.waitingId } : null
        }
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
