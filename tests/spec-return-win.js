/* Rootling v28 — weekly update suite (2026-12-14).
 *
 * Shortlist items from research/WEEKLY-SHORTLIST-2026-12-14.md
 * (nightly 2026-12-14, Theme 7 rotation 5):
 *  P1 "Return is the win" — after a rest gap, the rest note leads with
 *     the return itself, keeps the cumulative total ("still here"),
 *     and names the first small step. Gap length is never stated, no
 *     missed-day count, no catch-up framing outside a negation.
 *  P6 "Maintenance is different, in plain words" — one plain note on
 *     the pet card: keeping going runs on the same small step, the
 *     same place, and coming back — not on trying harder. No habit
 *     programme, no habit promised by any date.
 *
 * Run:  NODE_PATH=<jsdom node_modules> node tests/spec-return-win.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const STACK = ['accounts.js', 'species-art.js', 'pet-art.js', 'companions.js', 'traits.js', 'burnoutEngine.js', 'companion-ux.js',
  'trust.js', 'pet-brain.js', 'config.js', 'research.js', 'app.js',
  'notifications.js', 'fitness.js', 'mood.js', 'assistant.js', 'playground-host.js', 'games.js', 'install.js'];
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
function keyDaysAgo(n) {
  const d = new Date(); d.setDate(d.getDate() - n);
  const p = (x) => String(x).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function gapSeed() {
  const care = [keyDaysAgo(4), keyDaysAgo(3)]; /* last care 3 days ago: a real rest gap, today untouched */
  const state = JSON.stringify({
    version: 2, petName: 'Squidward', form: 'animal', category: 'mythical', species: 'Kraken',
    companionPersonality: 'adventurer', identityLine: '', careStyle: 'balanced', profile: 'companion',
    learningEnabled: false, calmMode: false, pauseScreen: 'blank',
    toggles: { celebration: null, promptVariety: null, petEnergy: null, reminderIntensity: null },
    createdDate: keyDaysAgo(10), sunshine: 40, petXp: 0,
    checkins: { [care[0]]: { mood: 4 }, [care[1]]: { mood: 4 } }, careDays: care, learning: null
  });
  return {
    'sprout-state-v1': state,
    'rootling-companions-v1': JSON.stringify({ companions: [{ id: 'pet-kraken-1', ownerId: 'this-device', name: 'Squidward', category: 'mythical', species: 'Kraken', form: 'animal', personality: 'adventurer', identityLine: '', isMain: true, createdAt: keyDaysAgo(10), interactions: { chat: 0, play: 0, focus: 0, care: 0, days: {} }, traitWord: '', traitAnnounced: false, giftLastOpened: '' }], activeId: 'pet-kraken-1' }),
    'rootling-live-companion-v1': 'pet-kraken-1'
  };
}
function makeApp(seed, errors) {
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { if (errors) errors.push('jsdomError: ' + String((e.detail && (e.detail.message || e.detail)) || e.message || e).slice(0, 200)); });
  const dom = new JSDOM(html, { url: 'https://rootling.pages.dev/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  if (seed) for (const k of Object.keys(seed)) w.localStorage.setItem(k, seed[k]);
  w.Math.random = lcg(1234);
  STACK.forEach(f => {
    if (f === 'playground-host.js') { try { w.eval(moduleEval); } catch (e) { if (errors) errors.push('playground: ' + String(e).slice(0, 150)); } }
    try { w.eval(src[f]); } catch (e) { if (errors) errors.push('eval ' + f + ': ' + String((e && e.message) || e).slice(0, 200)); }
  });
  return dom;
}

(async function main() {
  console.log('— 1. Source pins: return copy (both forms) —');
  const restTexts = [...appSrc.matchAll(/restText: '([^']+)'/g)].map(m => m[1]);
  assert(restTexts.length === 2, 'exactly two form restTexts found (plant + animal)');
  restTexts.forEach((rt, i) => {
    assert(rt.indexOf('Welcome back.') === 0, 'form ' + i + ': rest note leads with the return ("Welcome back.")');
    assert(/Coming back is the win/.test(rt), 'form ' + i + ': the return itself is the celebrated event');
    assert(/still here/.test(rt) && /total days of care/.test(rt), 'form ' + i + ': cumulative total is intact ("still here")');
    assert(/first small step is any one check-in/.test(rt), 'form ' + i + ': first small step is named');
    assert(!/!/.test(rt), 'form ' + i + ': no exclamation point in the pet line (guardrail)');
    assert(!/\d+\s*(day|days|missed)/i.test(rt) && !/you missed|missed a/i.test(rt), 'form ' + i + ': gap length / missed count never stated');
    const bad = rt.split(/[.!?]\s*/).filter(s => /catch up/i.test(s) && !/\b(nothing|no|never|not)\b/i.test(s));
    assert(bad.length === 0, 'form ' + i + ': "catch up" appears only inside a negation');
  });

  console.log('— 2. Source pins: maintenance note + version —');
  assert(html.indexOf('id="keeping-going-note"') !== -1, 'index.html carries #keeping-going-note on the pet card');
  assert(html.indexOf('Keeping going is different from starting.') !== -1, 'note opens in plain words: keeping going differs from starting');
  assert(html.indexOf('not on trying harder') !== -1, 'note removes the willpower frame ("not on trying harder")');
  assert(html.indexOf('does not run a habit programme') !== -1 && html.indexOf('no habit is promised by any date') !== -1, 'note makes no programme / no by-date promise');
  assert(swSrc.indexOf("'rootling-v28'") !== -1, 'sw.js CACHE_VERSION is rootling-v28');

  console.log('— 3. DOM: a return after a rest gap —');
  {
    const errors = [];
    const dom = makeApp(gapSeed(), errors);
    const w = dom.window;
    await tick(400);
    const d = w.document;
    const main = d.getElementById('main-view');
    assert(main && !main.hidden, 'main view is shown for the returning user');
    const note = d.getElementById('rest-note');
    assert(note && !note.hidden, 'rest note is visible after a rest gap');
    assert(note && /Welcome back/.test(note.textContent) && /first small step/.test(note.textContent), 'visible note is the return-win copy');
    const total = d.getElementById('total-care-days');
    assert(total && total.textContent === '2', 'total days cared is preserved (2) — the gap erased nothing');
    const keep = d.getElementById('keeping-going-note');
    assert(keep && /Keeping going is different/.test(keep.textContent), 'maintenance note renders on the pet card');
    assert(errors.length === 0, 'no boot errors' + (errors.length ? ' — got: ' + errors.join(' | ') : ''));
    dom.window.close();
  }

  console.log('\n' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
