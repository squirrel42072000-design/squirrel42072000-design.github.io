/* Rootling v25 — Play expansion Phase 1: the six games suite.
 * Pins (PLAY-EXPANSION-PLAN.md §3.0–3.6, §5; spec addenda 1–2):
 *  - a preview step sits between the hub card and every game, and
 *    carries the honest "not clinically validated" line;
 *  - Tiny Quest Builders writes a real breakdown into the exec
 *    store (it survives a reload and lives in My Plan) and the
 *    tried-first-step path earns the Tiny Flag + Real-World Try;
 *  - Pack Our Adventure: a fully packed list earns the Explorer
 *    Map; saving writes a routine into the well store;
 *  - Cozy Habitat: looks preview in the game room ONLY until the
 *    explicit apply tap, which announces the change and undoes in
 *    one tap; the comfort plan lands in the well store;
 *  - Next-Step Adventure: the saved path + fallback line live
 *    with the routines; a written fallback earns the Path Lantern;
 *  - Here Together: three prompts pay XP once per round through
 *    the receipt ledger; "This feels worse" stops at once and
 *    offers the support page;
 *  - Spark Garden: a planted seed waits; "I rested instead"
 *    counts the same as trying (flower in the SHARED garden bed,
 *    XP once, Star Clip);
 *  - usefulness: asked at most once per game per visit, and the
 *    mark is stored ONLY when memory consent is on;
 *  - badges turn in for points exactly once; trying all six new
 *    games earns the Six New Games badge + Rainbow Ribbon;
 *  - two accounts never see each other's pack lists, comfort
 *    plans, sparks, or usefulness marks.
 *
 * Run:  NODE_PATH=<jsdom node_modules> node tests/spec-games-phase1.js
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
function btnByText(w, text) {
  return Array.from(w.document.querySelectorAll('#games-root button')).find(b => b.textContent.trim() === text) || null;
}
function rootText(w) { const r = w.document.getElementById('games-root'); return r ? r.textContent : ''; }
function fire(w, el, type) { el.dispatchEvent(new w.MouseEvent(type, { bubbles: true, cancelable: true })); }
function fields(w) { return Array.from(w.document.querySelectorAll('#games-root .games-field .games-input')); }

(async function main() {
  /* ---------- 1. Preview step ---------- */
  console.log('— 1. Preview step —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    const card = Array.from(d.querySelectorAll('#games-root .games-card')).find(c => c.textContent.indexOf('Tiny Quest Builders') !== -1);
    assert(!!card, 'the hub lists Tiny Quest Builders');
    Array.from(card.querySelectorAll('button')).find(b => b.textContent.trim() === 'Play').click();
    await tick(30);
    assert(w.RootlingGames.debug().view === 'preview', 'the hub Play button opens the preview, not the game');
    assert(rootText(w).indexOf('not clinically validated') !== -1, 'the preview carries the honest review line');
    assert(rootText(w).indexOf('How it goes:') !== -1, 'the preview says how the game goes');
    assert(rootText(w).indexOf('This game is for:') !== -1, 'the preview says what the game is for');
    btnByText(w, 'Start the game').click();
    await tick(30);
    assert(w.RootlingGames.debug().view === 'tiny-quest', 'Start opens the game itself');
    assert(!!d.querySelector('#games-root .games-pet-box'), 'the pet is present in the game');
  }

  /* ---------- 2. Tiny Quest Builders + exec bridge ---------- */
  console.log('— 2. Tiny Quest Builders —');
  let carry;
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('tiny-quest');
    await tick(30);
    fields(w)[0].value = 'Clean the kitchen';
    btnByText(w, 'Ask my pet for steps').click();
    await tick(30);
    const steps = Array.from(d.querySelectorAll('#games-root .games-step-text'));
    assert(steps.length === 4, 'the pet drafts four tiny steps from an on-device template');
    btnByText(w, 'Make the first step smaller').click();
    await tick(30);
    assert(d.querySelector('#games-root .games-step-text').textContent.indexOf('Only the first bit:') !== -1, 'the first step shrinks');
    btnByText(w, 'Save my quest').click();
    await tick(30);
    const exec = JSON.parse(w.localStorage.getItem('rootling-exec-v1'));
    assert(exec.breakdowns.some(b => b.title === 'Clean the kitchen' && b.steps.length === 4), 'the quest is a real breakdown in the exec store');
    assert(w.RootlingGames.debug().phase1.tinyQuest.savedId, 'the game kept the breakdown id');
    btnByText(w, 'I tried the first step').click();
    await tick(30);
    const st = w.RootlingGames.getStore();
    assert(!!st.items['tiny-flag'], 'trying the first step earns the Tiny Flag item');
    assert(!!st.badges['quest-maker'] && !!st.badges['real-world'], 'quest + real-world badges earned');
    const exec2 = JSON.parse(w.localStorage.getItem('rootling-exec-v1'));
    assert(exec2.breakdowns.find(b => b.title === 'Clean the kitchen').current === 1, 'the tried step is marked in the breakdown');
    carry = carryAll(w);
  }
  {
    const dom = makeApp(carry); const w = dom.window;
    await tick(200);
    const exec = JSON.parse(w.localStorage.getItem('rootling-exec-v1'));
    assert(exec.breakdowns.some(b => b.title === 'Clean the kitchen'), 'the quest survives a reload');
  }

  /* ---------- 3. Pack Our Adventure + well bridge ---------- */
  console.log('— 3. Pack Our Adventure —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('pack-adventure');
    await tick(30);
    btnByText(w, 'Water bottle').click();
    btnByText(w, 'Snack').click();
    await tick(30);
    const boxes = Array.from(d.querySelectorAll('#games-root .games-pack-row input[type="checkbox"]'));
    assert(boxes.length === 2, 'two things are on the list');
    boxes.forEach(b => b.click());
    await tick(30);
    assert(rootText(w).indexOf('packed 2 of 2') !== -1, 'the pet mirror counts along');
    btnByText(w, 'We are ready').click();
    await tick(30);
    const st = w.RootlingGames.getStore();
    assert(!!st.items['explorer-map'], 'packing everything earns the Explorer Map');
    assert(Object.keys(st.ledger).some(k => k.indexOf('pack:ready:') === 0), 'the ready round paid its XP receipt');
    btnByText(w, 'Yes, save it').click();
    await tick(30);
    const well = JSON.parse(w.localStorage.getItem('rootling-well-v1'));
    assert(well.routines.some(r => r.name.indexOf('Pack list:') === 0 && r.steps.indexOf('Water bottle') !== -1), 'the saved list is a routine in the well store');
  }

  /* ---------- 4. Cozy Habitat: preview -> apply -> undo, comfort plan ---------- */
  console.log('— 4. Cozy Habitat —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window, d = w.document;
    await tick(200);
    w.RootlingGames.open('cozy-habitat');
    await tick(30);
    btnByText(w, 'Dark').click();
    await tick(30);
    const scene = d.querySelector('#games-root .games-cozy-scene');
    assert(scene.getAttribute('data-theme-pick') === 'dark', 'the look changes in the game room first');
    assert(w.RootlingAppearance.getSettings().theme === 'light', 'Rootling itself is NOT changed by the game-room preview');
    btnByText(w, 'Use this look in Rootling too').click();
    await tick(30);
    assert(w.RootlingAppearance.getSettings().theme === 'dark', 'the explicit tap applies the look through the app\u2019s own settings');
    assert(rootText(w).indexOf('One thing changed here: colours.') !== -1, 'the change is announced in plain words');
    btnByText(w, 'Undo that change').click();
    await tick(30);
    assert(w.RootlingAppearance.getSettings().theme === 'light', 'one tap undoes the real change');
    btnByText(w, 'Headphones').click();
    btnByText(w, 'Save my comfort plan').click();
    await tick(30);
    const well = JSON.parse(w.localStorage.getItem('rootling-well-v1'));
    assert(well.comfortPlan && well.comfortPlan.items.indexOf('Headphones') !== -1, 'the comfort plan is saved in the well store, in the user\u2019s words');
    assert(rootText(w).indexOf('Your plan says:') !== -1, 'the pet reads the plan back');
    const st = w.RootlingGames.getStore();
    assert(!!st.items['cloud-charm'] && !!st.badges['comfort-plan'], 'Cloud Charm + Comfort Planner badge earned');
  }

  /* ---------- 5. Next-Step Adventure ---------- */
  console.log('— 5. Next-Step Adventure —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    w.RootlingGames.open('next-step');
    await tick(30);
    const f = fields(w);
    f[0].value = 'At home'; f[1].value = 'Dentist visit'; f[2].value = 'Tea at home'; f[3].value = 'I can call Ana.';
    btnByText(w, 'Save my path').click();
    await tick(30);
    const well = JSON.parse(w.localStorage.getItem('rootling-well-v1'));
    const rec = well.routines.find(r => r.kind === 'next-step');
    assert(!!rec && rec.steps.join('|') === 'At home|Dentist visit|Tea at home', 'the path is saved with the routines, in order');
    assert(rec && rec.fallback === 'I can call Ana.', 'the user\u2019s own fallback line stays with the path');
    const st = w.RootlingGames.getStore();
    assert(!!st.items['path-lantern'], 'writing a fallback line earns the Path Lantern');
  }

  /* ---------- 6. Here Together ---------- */
  console.log('— 6. Here Together —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    const sun0 = w.RootlingApp.getState().sunshine;
    w.RootlingGames.open('here-together');
    await tick(30);
    btnByText(w, 'Look').click();
    await tick(30);
    for (let i = 0; i < 3; i++) { btnByText(w, 'Found it').click(); await tick(30); }
    const hz = w.RootlingGames.debug().phase1.here;
    assert(hz.rounds === 1 && hz.answered === 3, 'three prompts make a round');
    assert(w.RootlingApp.getState().sunshine === sun0 + 5, 'the round paid 5 growth points');
    const st = w.RootlingGames.getStore();
    assert(Object.keys(st.ledger).filter(k => k.indexOf('here-together:') === 0).length === 1, 'exactly one receipt for the round');
  }
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    w.RootlingGames.open('here-together');
    await tick(30);
    btnByText(w, 'Listen').click();
    await tick(30);
    btnByText(w, 'This feels worse').click();
    await tick(30);
    assert(w.RootlingGames.debug().phase1.here.stopped === true, '"This feels worse" stops the game at once');
    assert(rootText(w).indexOf('We stopped.') !== -1 && rootText(w).indexOf('Open the support page') !== -1, 'the stop offers the support page');
    assert(!!btnByText(w, 'Open the support page'), 'the support page is reachable in one tap from the stop');
  }

  /* ---------- 7. Spark Garden ---------- */
  console.log('— 7. Spark Garden —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    w.RootlingGames.open('spark-garden');
    await tick(30);
    btnByText(w, 'Something fun').click();
    btnByText(w, 'Show me an idea').click();
    await tick(30);
    assert(fields(w)[0].value.length > 0, 'an idea fills the action');
    btnByText(w, 'Plant this seed').click();
    await tick(30);
    let st = w.RootlingGames.getStore();
    assert(st.sparks.length === 1 && st.sparks[0].state === 'waiting', 'the seed is planted and waiting');
    carry = carryAll(w);
    const dom2 = makeApp(carry); const w2 = dom2.window;
    await tick(200);
    const flowers0 = w2.RootlingGames.getStore().garden.flowers;
    const sun0 = w2.RootlingApp.getState().sunshine;
    w2.RootlingGames.open('spark-garden');
    await tick(30);
    assert(rootText(w2).indexOf('Your seed is waiting:') !== -1, 'the waiting seed is offered first on the next visit');
    btnByText(w2, 'I rested instead').click();
    await tick(30);
    st = w2.RootlingGames.getStore();
    assert(st.garden.flowers === flowers0 + 1, 'resting grows a flower in the SAME garden bed');
    assert(st.sparks[0].state === 'done-rested', 'the spark is marked rested');
    assert(!!st.items['star-clip'], 'reporting earns the Star Clip');
    assert(w2.RootlingApp.getState().sunshine === sun0 + 5, 'resting pays the same 5 growth points as trying');
  }

  /* ---------- 8. Usefulness gate ---------- */
  console.log('— 8. Usefulness check + consent gate —');
  async function playBalloon(w) {
    w.RootlingGames.BREATH_MS.in = 30; w.RootlingGames.BREATH_MS.out = 30;
    w.RootlingGames.open('balloon');
    await tick(30);
    const hold = btnByText(w, 'Hold to breathe in');
    fire(w, hold, 'pointerdown'); fire(w, hold, 'pointerup');
    await tick(160);
    btnByText(w, 'Back to Rootling').click();
    await tick(30);
  }
  {
    const dom = makeApp(krakenSeed({ 'rootling-consent-v1': CONSENT_ON })); const w = dom.window;
    await tick(200);
    await playBalloon(w);
    assert(rootText(w).indexOf('was Breathing Balloon useful?') !== -1, 'the usefulness check appears once, on the hub');
    btnByText(w, 'Yes, useful').click();
    await tick(30);
    const st = w.RootlingGames.getStore();
    assert(st.useful.balloon === 1, 'with consent on, the useful mark is stored');
    await playBalloon(w);
    assert(rootText(w).indexOf('was Breathing Balloon useful?') === -1, 'it is not asked again in the same visit');
  }
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    await playBalloon(w);
    assert(rootText(w).indexOf('was Breathing Balloon useful?') !== -1, 'the check still appears without consent (it just cannot be stored)');
    btnByText(w, 'Yes, useful').click();
    await tick(30);
    const st = w.RootlingGames.getStore();
    assert(!st.useful.balloon, 'with consent off, the mark is NOT stored');
  }

  /* ---------- 9. Badges: turn-in pays once; all-six ---------- */
  console.log('— 9. Badges + items —');
  {
    const dom = makeApp(krakenSeed()); const w = dom.window;
    await tick(200);
    ['tiny-quest', 'pack-adventure', 'cozy-habitat', 'next-step', 'here-together', 'spark-garden'].forEach(id => w.RootlingGames.open(id));
    await tick(30);
    let st = w.RootlingGames.getStore();
    assert(!!st.badges['all-six'] && !!st.items['rainbow-ribbon'], 'trying all six new games earns the badge + Rainbow Ribbon');
    w.RootlingGames.open('tiny-quest');
    await tick(30);
    fields(w)[0].value = 'Tidy the desk';
    btnByText(w, 'Ask my pet for steps').click();
    await tick(30);
    btnByText(w, 'Save my quest').click();
    await tick(30);
    w.RootlingGames.hub();
    await tick(30);
    assert(rootText(w).indexOf('Turn in for 5 points') !== -1, 'the hub offers badge turn-in');
    assert(rootText(w).indexOf('Badge battles are coming later.') !== -1, 'battle use is labelled coming later, not built');
    const sun0 = w.RootlingApp.getState().sunshine;
    btnByText(w, 'Turn in for 5 points').click();
    await tick(30);
    assert(w.RootlingApp.getState().sunshine === sun0 + 5, 'turn-in pays 5 growth points');
    st = w.RootlingGames.getStore();
    const turned = Object.keys(st.badges).filter(id => st.badges[id].turnedIn);
    assert(turned.length === 1 && Object.keys(st.ledger).some(k => k.indexOf('badge-turnin:') === 0), 'exactly one badge turned in, receipt-guarded');
    assert(!!st.badges[turned[0]], 'the turned-in badge stays as a keepsake');
  }

  /* ---------- 10. Two accounts: no leak ---------- */
  console.log('— 10. Two-account no-leak —');
  {
    const accounts = JSON.stringify({ accounts: [
      { id: 'acct-a', name: 'Ana', email: 'ana@example.com' },
      { id: 'acct-b', name: 'Bea', email: 'bea@example.com' }
    ], migratedTo: null });
    const seedA = {
      'rootling-accounts-v1': accounts,
      'rootling-session-v1': JSON.stringify({ accountId: 'acct-a', since: '2026-10-22T00:00:00.000Z' }),
      'acct:acct-a:sprout-state-v1': stateSeed('Squidward', 'animal', 'mythical', 'Kraken'),
      'acct:acct-a:rootling-companions-v1': JSON.stringify({ companions: [KRAKEN_ENTRY], activeId: 'pet-kraken-1' }),
      'acct:acct-a:rootling-live-companion-v1': 'pet-kraken-1',
      'acct:acct-a:rootling-consent-v1': CONSENT_ON
    };
    const dom = makeApp(seedA); const w = dom.window;
    await tick(250);
    w.RootlingGames.open('pack-adventure');
    await tick(30);
    btnByText(w, 'Keys').click();
    await tick(30);
    Array.from(w.document.querySelectorAll('#games-root .games-pack-row input[type="checkbox"]')).forEach(b => b.click());
    btnByText(w, 'We are ready').click();
    await tick(30);
    btnByText(w, 'Yes, save it').click();
    await tick(30);
    w.RootlingGames.open('spark-garden');
    await tick(30);
    fields(w)[0].value = 'Ana\u2019s private spark';
    btnByText(w, 'Plant this seed').click();
    await tick(30);
    const dumpA = carryAll(w);
    assert((dumpA['acct:acct-a:rootling-well-v1'] || '').indexOf('Pack list:') !== -1, 'Ana\u2019s pack list sits inside Ana\u2019s account space');
    assert((dumpA['acct:acct-a:rootling-games-v1'] || '').indexOf('private spark') !== -1, 'Ana\u2019s spark sits inside Ana\u2019s account space');

    const seedB = Object.assign({}, dumpA, {
      'rootling-session-v1': JSON.stringify({ accountId: 'acct-b', since: '2026-10-22T01:00:00.000Z' }),
      'acct:acct-b:sprout-state-v1': stateSeed('Pip', 'animal', 'mythical', 'Kraken'),
      'acct:acct-b:rootling-companions-v1': JSON.stringify({ companions: [entry('pet-kraken-2', 'Pip', 'Kraken', 'mythical', 'animal', true)], activeId: 'pet-kraken-2' }),
      'acct:acct-b:rootling-live-companion-v1': 'pet-kraken-2'
    });
    const dom2 = makeApp(seedB); const w2 = dom2.window;
    await tick(250);
    const gamesB = w2.RootlingGames.getStore();
    assert(!gamesB.sparks || gamesB.sparks.length === 0, 'Bea sees none of Ana\u2019s sparks');
    assert(!gamesB.useful || Object.keys(gamesB.useful).length === 0, 'Bea sees none of Ana\u2019s usefulness marks');
    const wellB = JSON.parse(w2.localStorage.getItem('rootling-well-v1') || '{}');
    assert(!wellB.routines || !wellB.routines.some(r => r.name.indexOf('Pack list:') === 0), 'Bea sees none of Ana\u2019s pack lists');
    assert(!wellB.comfortPlan, 'Bea sees no comfort plan of Ana\u2019s');
    assert((w2.localStorage.getItem('acct:acct-a:rootling-games-v1') || '').indexOf('private spark') !== -1, 'Ana\u2019s data is untouched in her own space');
  }

  console.log('\nSPEC-GAMES-PHASE1: ' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('SUITE ERROR', e); process.exit(1); });
