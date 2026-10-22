/* Rootling v25 — Play expansion Phase 1: needs-first hub suite.
 * Pins (PLAY-EXPANSION-PLAN.md §2, §3.0, §6):
 *  - the hub opens with "What would help right now?" — 11 needs,
 *    combinable, changeable, session-level by default;
 *  - chosen needs show their plain why-lines; the two needs with
 *    no (or only partial) Phase-1 game show the honest
 *    "More games for this are coming." line, never fake coverage;
 *  - the pet's suggestion shows its reason, built ONLY from the
 *    chosen need / chosen topics / useful marks — and dismisses
 *    for the rest of the visit in one tap;
 *  - shelves appear ONLY for topics the user already chose, in
 *    the user's own words, with "All games" always present;
 *  - remembered needs come back across a reload ONLY when memory
 *    consent is on.
 *
 * Run:  NODE_PATH=<jsdom node_modules> node tests/spec-games-needs.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const STACK = ['accounts.js', 'species-art.js', 'pet-art.js', 'companions.js', 'traits.js', 'burnoutEngine.js', 'companion-ux.js',
  'trust.js', 'pet-brain.js', 'config.js', 'research.js', 'app.js',
  'notifications.js', 'fitness.js', 'mood.js', 'assistant.js', 'playground-host.js', 'games.js'];
const src = {};
STACK.forEach(f => { src[f] = fs.readFileSync(path.join(root, f), 'utf8'); });
const playgroundSrc = fs.readFileSync(path.join(root, 'pet-playground.js'), 'utf8');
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
const CONSENT_ON = JSON.stringify({ version: 1, date: '2026-10-22', completed: true, memoryConsent: true, choices: {} });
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
function btnByText(w, text, scope) {
  return Array.from(w.document.querySelectorAll((scope || '#games-root') + ' button')).find(b => b.textContent.trim() === text) || null;
}
function rootText(w) { const r = w.document.getElementById('games-root'); return r ? r.textContent : ''; }

(async function main() {
  /* ---------- 1. Needs entry: 11 needs, combinable ---------- */
  console.log('— 1. Needs-first hub —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    assert(rootText(w).indexOf('What would help right now?') !== -1, 'the hub opens with the needs question');
    const chips = Array.from(d.querySelectorAll('#games-root .games-needs .games-need-chip'));
    assert(chips.length === 11, 'all 11 needs are offered as chips (got ' + chips.length + ')');
    assert(rootText(w).indexOf('Rootling never guesses') !== -1, 'the hub says plainly that nothing is guessed');
    btnByText(w, 'Starting something').click();
    await tick(30);
    assert(rootText(w).indexOf('You chose help getting started.') !== -1, 'the chosen need shows its why-line');
    assert(w.RootlingGames.debug().phase1.needs.indexOf('start') !== -1, 'the need is held for the visit');
    btnByText(w, 'Worry and uncertainty').click();
    await tick(30);
    assert(rootText(w).indexOf('You chose help with worry.') !== -1, 'needs combine — the second why-line shows too');
    btnByText(w, 'Starting something').click();
    await tick(30);
    assert(rootText(w).indexOf('You chose help getting started.') === -1, 'needs are changeable — tapping again takes one off');
  }

  /* ---------- 2. Honest coverage: the coming line ---------- */
  console.log('— 2. Honest coverage —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    btnByText(w, 'Worry and uncertainty').click();
    await tick(30);
    assert(rootText(w).indexOf('More games for this are coming.') === -1, 'a covered need shows no coming line');
    btnByText(w, 'Connection with other people').click();
    await tick(30);
    assert(rootText(w).indexOf('More games for this are coming.') !== -1, 'the uncovered connection need shows the honest coming line');
    const cards = Array.from(w.document.querySelectorAll('#games-root .games-card'));
    assert(cards.length === 12, 'every game is still listed — coverage is never faked by hiding games');
  }

  /* ---------- 3. Suggestion: reason shown, one-tap dismiss ---------- */
  console.log('— 3. Pet suggestion with reason —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    btnByText(w, 'Starting something').click();
    await tick(30);
    const sug = w.document.querySelector('#games-root .games-suggest');
    assert(!!sug, 'picking a need brings the pet suggestion');
    assert(sug.textContent.indexOf('Why this game: You chose help getting started.') !== -1, 'the reason is shown, and it is the chosen need');
    assert(sug.textContent.indexOf('Want to try') !== -1 && sug.textContent.indexOf('together?') !== -1, 'the suggestion is in the pet voice');
    btnByText(w, 'Not now', '#games-root .games-suggest').click();
    await tick(30);
    assert(!w.document.querySelector('#games-root .games-suggest'), 'one tap dismisses the suggestion');
    w.RootlingGames.hub();
    await tick(30);
    assert(!w.document.querySelector('#games-root .games-suggest'), 'the suggestion does not nag again in the same visit');
  }

  /* ---------- 4. No inference: reasons only from chosen things ---------- */
  console.log('— 4. No diagnosis inference —');
  {
    const dom = makeApp(krakenSeed(null, { profile: 'focus', profiles: ['focus'], topics: ['adhd'] }));
    const w = dom.window;
    await tick(200);
    const sug = w.document.querySelector('#games-root .games-suggest');
    if (sug) {
      assert(sug.textContent.indexOf('It fits the way you like to play.') !== -1, 'with no need picked, the reason is the chosen style/topic source');
      assert(!/ADHD/.test(sug.textContent), 'the suggestion never names a condition');
    } else {
      assert(true, 'no suggestion is also fine — nothing was inferred');
    }
    assert(!/because you feel|your mood|you seem/i.test(rootText(w)), 'hub copy never claims to read the user');
  }

  /* ---------- 5. Shelves: mirrored topics only ---------- */
  console.log('— 5. Condition shelves, mirrored form —');
  {
    const dom = makeApp(krakenSeed(null, { topics: ['adhd', 'autism'] })); const w = dom.window, d = w.document;
    await tick(200);
    assert(rootText(w).indexOf('Show games for:') !== -1, 'shelves appear for topics the user chose');
    assert(!!btnByText(w, 'All games'), 'the All games shelf is always present');
    assert(!!btnByText(w, 'Attention and ADHD'), 'the shelf uses the user\u2019s own topic words');
    btnByText(w, 'Attention and ADHD').click();
    await tick(30);
    const cards = Array.from(d.querySelectorAll('#games-root .games-card'));
    assert(cards.length === 3, 'the ADHD shelf lists only its games (got ' + cards.length + ')');
    ['Sorting Stones', 'Tiny Quest Builders', 'Pack Our Adventure'].forEach(function (n) {
      assert(cards.some(c => c.textContent.indexOf(n) !== -1), 'shelf lists: ' + n);
    });
    btnByText(w, 'All games').click();
    await tick(30);
    assert(d.querySelectorAll('#games-root .games-card').length === 12, 'All games brings the full list back');
  }
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    assert(rootText(w).indexOf('Show games for:') === -1, 'no chosen topics — no shelves, and Play never asks for a condition');
  }

  /* ---------- 6. Remembered needs only behind consent ---------- */
  console.log('— 6. Needs memory gate —');
  let carry;
  {
    const dom = makeApp(krakenSeed({ 'rootling-consent-v1': CONSENT_ON })); const w = dom.window;
    await tick(200);
    btnByText(w, 'Handling a change').click();
    await tick(30);
    carry = carryAll(w);
  }
  {
    const dom = makeApp(carry); const w = dom.window;
    await tick(200);
    const chip = btnByText(w, 'Handling a change');
    assert(chip && chip.getAttribute('aria-pressed') === 'true', 'with consent on, the need is remembered across a reload');
    assert(rootText(w).indexOf('You chose help with a change.') !== -1, 'the remembered need shows its why-line again');
  }
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    btnByText(w, 'Handling a change').click();
    await tick(30);
    carry = carryAll(w);
  }
  {
    const dom = makeApp(carry); const w = dom.window;
    await tick(200);
    const chip = btnByText(w, 'Handling a change');
    assert(chip && chip.getAttribute('aria-pressed') === 'false', 'with consent off, needs are NOT remembered across a reload');
    const st = w.RootlingGames.getStore();
    assert(!st.lastNeeds || st.lastNeeds.length === 0, 'with consent off, nothing about needs was stored');
  }

  console.log('\nSPEC-GAMES-NEEDS: ' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('SUITE ERROR', e); process.exit(1); });
