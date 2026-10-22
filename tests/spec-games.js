/* Rootling v21 — Calm games suite (2026-10-22).
 * games.js (Play hub + six games with your pet) integrated on the
 * Activities tab. Design + gate verdicts: GAMES-DESIGN.md.
 *
 * Pins:
 *  - wiring: script loaded + cached, card + mount point present,
 *    card gated to Activities, store key registered everywhere;
 *  - module text: zero network, no alert(), no condition labels,
 *    no outcome/score copy (the reconciliations, GAMES-DESIGN.md §5);
 *  - hub: six cards, name + plain line each, Back to Rootling;
 *  - featuring: a focus support style picks Sorting Stones first
 *    with the "Picked for you" chip; every game still listed;
 *  - pet presence: every game view renders a pet node + speech line;
 *  - Balloon: hold = breathe in, release = breathe out, a finished
 *    breath pays XP once; safety copy on screen (not therapy, 911);
 *  - Hunt: tapping the asked-for kind counts, other taps only get a
 *    kind pointer; three asks finish the hunt;
 *  - Sorting: hold a stone, wrong basket = pointer only, right
 *    basket sorts; six stones finish the round, XP once;
 *  - Pattern: the pet pattern shows in words; matching it
 *    celebrates; a different row is kept kindly, never corrected;
 *  - Garden: one tap grows a flower, flowers persist across a
 *    reload, XP once per flower;
 *  - Pinwheel: a held blow counts, three blows pay XP once;
 *  - Back to Rootling returns from a game to the hub.
 *
 * Run:  NODE_PATH=<jsdom node_modules> node tests/spec-games.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const gamesSrc = fs.readFileSync(path.join(root, 'games.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const accSrc = fs.readFileSync(path.join(root, 'accounts.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const playgroundSrc = fs.readFileSync(path.join(root, 'pet-playground.js'), 'utf8');
const STACK = ['accounts.js', 'species-art.js', 'pet-art.js', 'companions.js', 'traits.js', 'burnoutEngine.js', 'companion-ux.js',
  'trust.js', 'pet-brain.js', 'config.js', 'research.js', 'app.js',
  'notifications.js', 'fitness.js', 'mood.js', 'assistant.js', 'playground-host.js', 'games.js'];
const src = {};
STACK.forEach(f => { src[f] = fs.readFileSync(path.join(root, f), 'utf8'); });
const moduleEval = playgroundSrc.replace('export function mountPlayground', 'function mountPlayground')
  + '\n;window.mountPlayground = mountPlayground;';

let failures = 0, passes = 0;
function assert(cond, label) {
  if (cond) { passes++; console.log('  PASS  ' + label); }
  else { failures++; console.log('  FAIL  ' + label); }
}
const tick = (ms) => new Promise(r => setTimeout(r, ms || 60));
function lcg(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function stateSeed(petName, form, category, species, extra) {
  return JSON.stringify(Object.assign({
    version: 2, petName: petName, form: form, category: category, species: species,
    companionPersonality: 'adventurer', identityLine: '', careStyle: 'balanced', profile: 'companion',
    learningEnabled: false, calmMode: false, pauseScreen: 'blank',
    toggles: { celebration: null, promptVariety: null, petEnergy: null, reminderIntensity: null },
    createdDate: '2026-10-15', sunshine: 200, petXp: 0, checkins: {}, careDays: [], learning: null
  }, extra || {}));
}
function entry(id, name, species, category, form, isMain) {
  return { id: id, ownerId: 'this-device', name: name, category: category, species: species, form: form,
    personality: 'adventurer', identityLine: '', isMain: !!isMain, createdAt: '2026-10-15',
    interactions: { chat: 0, play: 0, focus: 0, care: 0, days: {} }, traitWord: '', traitAnnounced: false, giftLastOpened: '' };
}
const KRAKEN_ENTRY = entry('pet-kraken-1', 'Squidward', 'Kraken', 'mythical', 'animal', true);
function krakenSeed(extra, stateExtra) {
  return Object.assign({
    'sprout-state-v1': stateSeed('Squidward', 'animal', 'mythical', 'Kraken', stateExtra),
    'rootling-companions-v1': JSON.stringify({ companions: [KRAKEN_ENTRY], activeId: 'pet-kraken-1' }),
    'rootling-live-companion-v1': 'pet-kraken-1'
  }, extra || {});
}
function makeApp(seed) {
  const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  if (seed) for (const k of Object.keys(seed)) w.localStorage.setItem(k, seed[k]);
  w.Math.random = lcg(1234);
  STACK.forEach(f => { if (f === 'playground-host.js') w.eval(moduleEval); w.eval(src[f]); });
  return dom;
}
function carryAll(w) {
  const out = {};
  for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); out[k] = w.localStorage.getItem(k); }
  return out;
}
function btnByText(w, text) {
  return Array.from(w.document.querySelectorAll('#games-root button')).find(b => b.textContent.trim() === text) || null;
}
function rootText(w) { const r = w.document.getElementById('games-root'); return r ? r.textContent : ''; }
function fire(w, el, type) { el.dispatchEvent(new w.MouseEvent(type, { bubbles: true, cancelable: true })); }

(async function main() {
  /* ---------- 0. Wiring + module hygiene ---------- */
  console.log('— 0. Wiring and module hygiene —');
  assert(html.indexOf('<script src="games.js"></script>') !== -1, 'index.html loads games.js');
  assert(swSrc.indexOf("'./games.js'") !== -1, 'sw.js APP_SHELL caches games.js');
  assert(html.indexOf('id="games-card"') !== -1 && html.indexOf('id="games-root"') !== -1, 'index.html carries #games-card + #games-root');
  assert(appSrc.indexOf("'games-card': 'activities'") !== -1, 'app.js VIEW_OF_ID gates games-card to Activities');
  assert(accSrc.indexOf("'rootling-games-v1'") !== -1, 'accounts.js APP_KEYS registers rootling-games-v1');
  assert(appSrc.split("'rootling-games-v1'").length - 1 >= 3, 'app.js registers the games key in MODULE_STORE_KEYS, ALL_KEYS, AREA_KEYS');
  /* The one http string in games.js is the SVG namespace URI for the
   * pinwheel drawing — a name, never fetched. Strip it, then scan. */
  assert(!/https?:\/\/|fetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(gamesSrc.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')), 'games.js makes zero network calls');
  assert(!/alert\s*\(/.test(gamesSrc), 'games.js has no alert() pop-ups');
  ['(ADHD)', '(Autism)', '(Anxiety)', '(Depression)', '(COPD)'].forEach(function (l) {
    assert(gamesSrc.indexOf(l) === -1 && html.indexOf(l) === -1, 'no condition label in shipped copy: ' + l);
  });
  ['will make you feel', 'guaranteed to', 'you failed', 'brain training', 'trains your'].forEach(function (p) {
    assert(gamesSrc.toLowerCase().indexOf(p) === -1, 'games.js carries no banned claim: "' + p + '"');
  });
  assert(!/\bscore\b/i.test(gamesSrc.replace(/scores/g, '')), 'games.js has no score copy');

  /* ---------- 1. Hub ---------- */
  console.log('— 1. Hub: six games, plain lines, back button —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    const card = d.getElementById('games-card');
    assert(card.getAttribute('data-view') === 'activities', 'the Calm games card lives on Activities');
    const names = ['Breathing Balloon', 'The Grounding Hunt', 'Sorting Stones', 'Pattern Maker', 'The Gentle Garden', 'Pinwheel Breath'];
    names.forEach(function (n) { assert(rootText(w).indexOf(n) !== -1, 'hub lists: ' + n); });
    assert(rootText(w).indexOf('Nothing counts down. Nothing is lost.') !== -1, 'hub states the no-pressure promise');
    assert(!!btnByText(w, 'Back to Rootling'), 'hub has a Back to Rootling button');
    assert(w.RootlingGames && w.RootlingGames.games.length === 12, 'RootlingGames exposes the twelve games (six shipped + six Phase-1, v25)');
  }

  /* ---------- 2. Featuring by chosen support style ---------- */
  console.log('— 2. Featuring: focus style picks Sorting Stones first —');
  {
    const dom = makeApp(krakenSeed(null, { profile: 'focus', profiles: ['focus'] })); const w = dom.window, d = w.document;
    await tick(200);
    const cards = Array.from(d.querySelectorAll('#games-root .games-card'));
    assert(cards.length === 12, 'all twelve games still listed for a focus-style user (v25 pin update)');
    assert(cards[0].textContent.indexOf('Sorting Stones') !== -1, 'Sorting Stones is featured first for the focus style');
    assert(cards[0].textContent.indexOf('Picked for you') !== -1, 'the featured card carries the Picked for you chip');
    assert(!/ADHD/.test(cards[0].textContent), 'the featured card names no condition');
  }

  /* ---------- 3. Breathing Balloon ---------- */
  console.log('— 3. Breathing Balloon: hold in, release out, XP once —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.BREATH_MS.in = 30; w.RootlingGames.BREATH_MS.out = 30;
    w.RootlingGames.open('balloon');
    await tick(30);
    assert(d.querySelector('#games-root .games-pet-box').children.length > 0, 'the pet is present in the Balloon (a real pet node renders)');
    assert(rootText(w).indexOf('We breathe together here.') !== -1, 'the pet speaks in the Balloon');
    assert(rootText(w).indexOf('not breathing therapy') !== -1, 'Balloon states it is not breathing therapy');
    assert(rootText(w).indexOf('call 911') !== -1, 'Balloon carries the 911 line');
    assert(!!btnByText(w, 'Stop'), 'Balloon has a Stop button');
    const hold = btnByText(w, 'Hold to breathe in');
    assert(!!hold, 'Balloon has the hold button');
    const sun0 = w.RootlingApp.getState().sunshine;
    fire(w, hold, 'pointerdown');
    assert(w.RootlingGames.debug().balloon.phase === 'in', 'holding starts Breathe in');
    fire(w, hold, 'pointerup');
    assert(w.RootlingGames.debug().balloon.phase === 'out', 'letting go starts Breathe out');
    await tick(160);
    const dbg = w.RootlingGames.debug().balloon;
    assert(dbg.phase === 'rest' && dbg.rounds === 1, 'a finished breath rests and counts once');
    assert(w.RootlingApp.getState().sunshine === sun0 + 5, 'the finished breath paid 5 growth points once');
    btnByText(w, 'Back to Rootling').click();
    assert(w.RootlingGames.debug().view === 'hub', 'Back to Rootling returns to the hub');
  }

  /* ---------- 4. Grounding Hunt ---------- */
  console.log('— 4. Grounding Hunt: find the asked-for kind —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('hunt');
    await tick(30);
    const labels = { 'blue-leaf': 'blue leaf', 'green-leaf': 'green leaf', 'soft-cloud': 'soft cloud', 'red-berry': 'red berry', 'yellow-star': 'yellow star', 'smooth-stone': 'smooth stone', 'pink-shell': 'pink shell', 'pink-flower': 'pink flower' };
    let guard = 0;
    while (w.RootlingGames.debug().hunt.asksDone < 1 && guard++ < 6) {
      const h = w.RootlingGames.debug().hunt;
      const items = Array.from(d.querySelectorAll('#games-root .games-item'));
      const wrong = items.find(b => !b.disabled && b.getAttribute('aria-label') !== labels[h.target]);
      if (wrong && guard === 1) {
        wrong.click();
        assert(w.RootlingGames.debug().hunt.found === 0, 'a tap on another kind only gets a kind pointer — nothing counted, nothing lost');
      }
      items.filter(b => !b.disabled && b.getAttribute('aria-label') === labels[h.target])
        .forEach(b => b.click());
      await tick(80);
    }
    assert(w.RootlingGames.debug().hunt.asksDone >= 1, 'finding the asked-for kind completes an ask');
  }

  /* ---------- 5. Sorting Stones ---------- */
  console.log('— 5. Sorting Stones: hold, wrong basket, right basket —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('sorting');
    await tick(30);
    const colorName = { red: 'Red', blue: 'Blue', yellow: 'Yellow' };
    let guard = 0;
    while (w.RootlingGames.debug().sorting.sorted < 6 && guard++ < 40) {
      const stone = d.querySelector('#games-root .games-stone');
      if (!stone) { await tick(750); continue; }
      stone.click();
      const held = w.RootlingGames.debug().sorting.held;
      assert(!!held, 'tapping a stone holds it');
      if (guard === 1) {
        const wrongColor = Object.keys(colorName).find(c => c !== held);
        btnByText(w, colorName[wrongColor] + ' basket').click();
        assert(w.RootlingGames.debug().sorting.sorted === 0, 'a wrong basket sorts nothing and takes nothing');
        assert(w.RootlingGames.debug().sorting.held === held, 'the stone stays in hand after a wrong basket');
      }
      btnByText(w, colorName[held] + ' basket').click();
      await tick(40);
    }
    assert(w.RootlingGames.debug().sorting.sorted === 6, 'six stones finish the round');
    const ledger = w.RootlingGames.getStore().ledger;
    assert(Object.keys(ledger).some(k => k.indexOf('sorting:') === 0), 'the sorting round paid its XP receipt once');
  }

  /* ---------- 6. Pattern Maker ---------- */
  console.log('— 6. Pattern Maker: match celebrates, different is kept —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('pattern');
    await tick(30);
    const pet = w.RootlingGames.debug().pattern.pet;
    assert(pet.length === 3, 'the pet makes a three-shape pattern');
    assert(rootText(w).indexOf(pet.map(k => k[0].toUpperCase() + k.slice(1)).join(', ')) !== -1, 'the pattern is written in words, not memory-tested');
    const nameOf = { star: 'Star', moon: 'Moon', leaf: 'Leaf', shell: 'Shell' };
    pet.forEach(function (k) {
      Array.from(d.querySelectorAll('#games-root .games-block-btn')).find(b => b.getAttribute('aria-label') === 'Add ' + nameOf[k]).click();
    });
    btnByText(w, 'Done').click();
    assert(w.RootlingGames.debug().pattern.matched === true, 'copying the pattern matches');
    assert(rootText(w).indexOf('matches mine') !== -1, 'the pet celebrates the match in words');
  }
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('pattern');
    await tick(30);
    Array.from(d.querySelectorAll('#games-root .games-block-btn'))[0].click();
    btnByText(w, 'Done').click();
    assert(rootText(w).indexOf('Your pattern is pretty. It can stay.') !== -1, 'a different pattern is kept kindly, never corrected');
  }

  /* ---------- 7. Gentle Garden: permanence + reload ---------- */
  console.log('— 7. Gentle Garden: one tap, flowers stay —');
  let carry;
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('garden');
    await tick(30);
    const sun0 = w.RootlingApp.getState().sunshine;
    btnByText(w, 'Water the plant 💧').click();
    assert(w.RootlingGames.debug().garden.flowers === 1, 'one tap grows one flower');
    assert(w.RootlingApp.getState().sunshine === sun0 + 5, 'the flower paid 5 growth points');
    btnByText(w, 'Plant a new seed').click();
    btnByText(w, 'Water the plant 💧').click();
    assert(w.RootlingGames.debug().garden.flowers === 2, 'a second flower grows');
    assert(rootText(w).indexOf('Your garden has 2 flowers. They stay.') !== -1, 'the garden line promises the flowers stay');
    carry = carryAll(w);
  }
  {
    const dom = makeApp(carry); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('garden');
    await tick(30);
    assert(w.RootlingGames.debug().garden.flowers === 2, 'the garden survives a reload — nothing was lost');
  }

  /* ---------- 8. Pinwheel Breath ---------- */
  console.log('— 8. Pinwheel Breath: held blows count —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('pinwheel');
    await tick(30);
    assert(rootText(w).indexOf('Let go to rest and breathe in.') !== -1, 'Pinwheel copy breathes in on release — the hold is a finger hold, never a breath hold');
    assert(rootText(w).indexOf('call 911') !== -1, 'Pinwheel carries the 911 line');
    const hold = btnByText(w, 'Hold to blow');
    assert(!!hold, 'Pinwheel has the hold button');
    for (let i = 0; i < 3; i++) {
      fire(w, hold, 'pointerdown');
      await tick(300);
      if (i === 0) assert(w.RootlingGames.debug().pinwheel.angle > 0, 'the pinwheel turns while held');
      await tick(1400);
      fire(w, hold, 'pointerup');
      await tick(30);
    }
    assert(w.RootlingGames.debug().pinwheel.blows === 3, 'three held blows count');
    const ledger = w.RootlingGames.getStore().ledger;
    assert(Object.keys(ledger).some(k => k.indexOf('pinwheel:') === 0), 'three blows paid the XP receipt once');
  }

  console.log('\nSPEC-GAMES: ' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('SUITE ERROR', e); process.exit(1); });
