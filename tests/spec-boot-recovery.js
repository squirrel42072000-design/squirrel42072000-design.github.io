/* Rootling v27 — boot recovery suite (2026-10-22).
 *
 * The bug (reported on the live site right after v25 shipped):
 * pull-to-refresh and leaving/returning to the app both landed on a
 * BLANK page — the static header (Rootling title, Pause, Help) over
 * an empty body, no tab bar. Pause still worked.
 *
 * Why a blank page is even possible: index.html ships with EVERY
 * top-level view hidden (#adopt-view, #main-view, #tab-bar,
 * #quiet-view all carry `hidden`), and app.js render() is the only
 * code that shows one. init() used to run bind() (~2,900 lines of
 * sequential control binding) and the learning bookkeeping BEFORE
 * the first render() — so any exception in that span (a control
 * missing from a half-updated cached page, a device storage fault)
 * aborted init before any view was shown. Pause still worked
 * because pauseApp is bound at the very top of bind().
 *
 * This suite reproduces that failure mode by fault injection at the
 * boot seam: rename an element init/bind/render rely on, and the
 * unfixed tree boots to all-views-hidden (these tests FAIL there),
 * while the fixed tree still shows the right screen plus the plain
 * recovery card (they PASS here). It also pins the three fix layers:
 * render-first + isolated boot steps in app.js, the resume check,
 * the inline watchdog + recovery card in index.html, and the
 * per-file shell install + CACHE_VERSION in sw.js.
 *
 * Run:  NODE_PATH=<jsdom node_modules> node tests/spec-boot-recovery.js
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

function stateSeed() {
  return JSON.stringify({
    version: 2, petName: 'Squidward', form: 'animal', category: 'mythical', species: 'Kraken',
    companionPersonality: 'adventurer', identityLine: '', careStyle: 'balanced', profile: 'companion',
    learningEnabled: false, calmMode: false, pauseScreen: 'blank',
    toggles: { celebration: null, promptVariety: null, petEnergy: null, reminderIntensity: null },
    createdDate: '2026-10-15', sunshine: 200, petXp: 0, checkins: {}, careDays: [], learning: null
  });
}
function krakenSeed() {
  return {
    'sprout-state-v1': stateSeed(),
    'rootling-companions-v1': JSON.stringify({ companions: [{ id: 'pet-kraken-1', ownerId: 'this-device', name: 'Squidward', category: 'mythical', species: 'Kraken', form: 'animal', personality: 'adventurer', identityLine: '', isMain: true, createdAt: '2026-10-15', interactions: { chat: 0, play: 0, focus: 0, care: 0, days: {} }, traitWord: '', traitAnnounced: false, giftLastOpened: '' }], activeId: 'pet-kraken-1' }),
    'rootling-live-companion-v1': 'pet-kraken-1'
  };
}
function makeApp(htmlText, seed, errors) {
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { if (errors) errors.push('jsdomError: ' + String((e.detail && (e.detail.message || e.detail)) || e.message || e).slice(0, 200)); });
  const dom = new JSDOM(htmlText, { url: 'https://squirrel42072000-design.github.io/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  w.addEventListener('error', (e) => { if (errors) errors.push('onerror: ' + String(e.message || e.error).slice(0, 200)); });
  if (seed) for (const k of Object.keys(seed)) w.localStorage.setItem(k, seed[k]);
  w.Math.random = lcg(1234);
  STACK.forEach(f => {
    if (f === 'playground-host.js') { try { w.eval(moduleEval); } catch (e) { if (errors) errors.push('playground: ' + String(e).slice(0, 150)); } }
    try { w.eval(src[f]); } catch (e) { if (errors) errors.push('eval ' + f + ': ' + String((e && e.message) || e).slice(0, 200)); }
  });
  return dom;
}
function views(w) {
  const d = w.document;
  const g = (id) => d.getElementById(id);
  return {
    main: g('main-view'), adopt: g('adopt-view'), quiet: g('quiet-view'),
    tabBar: g('tab-bar'), card: g('boot-recovery')
  };
}

(async function main() {
  /* ---------- 0. Wiring pins ---------- */
  console.log('— 0. Wiring: recovery card, watchdog, boot order, sw install —');
  assert(html.indexOf('id="boot-recovery"') !== -1, 'index.html carries the #boot-recovery card');
  assert(html.indexOf('id="boot-reload-btn"') !== -1 && html.indexOf('Tap to reload') !== -1, 'the card offers one plain action: Tap to reload');
  assert(html.indexOf('Rootling is having trouble starting') !== -1, 'the card speaks plainly (grade 3-5, no blame)');
  assert(html.indexOf('Your pet and your notes are still saved on this device.') !== -1, 'the card says the pet and notes are still saved');
  assert(html.indexOf('__rootlingBooted') !== -1, 'index.html carries the inline boot watchdog');
  assert(appSrc.indexOf('function safeRender()') !== -1, 'app.js has safeRender()');
  assert(appSrc.indexOf('function bootRecovery()') !== -1, 'app.js has bootRecovery()');
  assert(appSrc.indexOf('function armResumeCheck()') !== -1, 'app.js has the resume check');
  const initAt = appSrc.indexOf('function init()');
  const bindTry = appSrc.indexOf('try { bind(); }', initAt);
  const renderAfter = appSrc.indexOf('safeRender();', initAt);
  assert(bindTry !== -1 && renderAfter !== -1 && bindTry < renderAfter, 'init() isolates bind() in its own try before the fault-tolerant first render (a bind fault can no longer abort boot)');
  assert(swSrc.indexOf("'rootling-v27'") !== -1, 'sw.js CACHE_VERSION is rootling-v27');
  assert(swSrc.indexOf('cache.addAll(APP_SHELL') === -1, 'sw.js install no longer uses all-or-nothing cache.addAll');
  assert(swSrc.indexOf('cache.add(p)') !== -1, 'sw.js install caches the shell files one by one');

  /* ---------- 1. Healthy boot is unchanged ---------- */
  console.log('— 1. Healthy boot: renders as before, no recovery card —');
  {
    const errors = [];
    const dom = makeApp(html, krakenSeed(), errors);
    const w = dom.window;
    await tick(400);
    const v = views(w);
    assert(v.main && !v.main.hidden, 'main view is shown for an adopted pet');
    assert(v.adopt && v.adopt.hidden, 'adopt view stays hidden');
    assert(v.tabBar && !v.tabBar.hidden, 'tab bar is shown');
    assert(v.card && v.card.hidden, 'recovery card stays hidden on a healthy boot');
    assert(w.__rootlingBooted === true, 'the boot flag disarms the watchdog');
    assert(errors.length === 0, 'no boot errors on a healthy boot' + (errors.length ? ' — got: ' + errors.join(' | ') : ''));
    dom.window.close();
  }

  /* ---------- 2. Bind-fault boot (the reported failure mode) ---------- */
  console.log('— 2. Bind fault: a control bind() needs is missing —');
  {
    const broken = html.replace('id="adopt-form"', 'id="adopt-form-gone"');
    assert(broken !== html, 'fault injected: #adopt-form renamed');
    const dom = makeApp(broken, krakenSeed(), []);
    const w = dom.window;
    await tick(400);
    const v = views(w);
    assert(v.main && !v.main.hidden, 'main view is STILL shown when bind() throws (unfixed tree: hidden — blank page)');
    assert(v.card && !v.card.hidden, 'the recovery card is shown so the user has a way forward');
    dom.window.close();
  }

  /* ---------- 3. Render-fault boot ---------- */
  console.log('— 3. Render fault: the first render itself throws —');
  {
    const broken = html.replace('id="adopt-view"', 'id="adopt-view-gone"');
    assert(broken !== html, 'fault injected: #adopt-view renamed');
    const dom = makeApp(broken, krakenSeed(), []);
    const w = dom.window;
    await tick(400);
    const v = views(w);
    assert(v.main && !v.main.hidden, 'main view is forced visible when render() throws (unfixed tree: hidden — blank page)');
    assert(v.card && !v.card.hidden, 'the recovery card is shown');
    dom.window.close();
  }

  /* ---------- 4. Watchdog on its own ---------- */
  console.log('— 4. Watchdog: fires with no app, stays quiet when booted —');
  {
    const m = html.match(/<script>([\s\S]*?__rootlingBooted[\s\S]*?)<\/script>/);
    assert(!!m, 'watchdog script block found in index.html');
    const watchdogSrc = m ? m[1] : null;
    if (!watchdogSrc) {
      assert(false, 'watchdog checks skipped — no watchdog script (unfixed tree)');
      assert(false, 'watchdog checks skipped — no watchdog script (unfixed tree)');
      assert(false, 'watchdog checks skipped — no watchdog script (unfixed tree)');
    } else {
    function watchdogWindow(bootedFlag, showView) {
      const dom = new JSDOM(html, { url: 'https://squirrel42072000-design.github.io/', runScripts: 'outside-only', pretendToBeVisual: true });
      const w = dom.window;
      const timers = [];
      w.setTimeout = (fn) => { timers.push(fn); return timers.length; };
      if (bootedFlag) w.__rootlingBooted = true;
      if (showView) w.document.getElementById('main-view').hidden = false;
      w.eval(watchdogSrc);
      return { dom, w, timers };
    }
    {
      const { dom, w, timers } = watchdogWindow(false, false);
      for (let i = 0; i < 4 && timers.length; i++) { const fn = timers.shift(); fn(); }
      const card = w.document.getElementById('boot-recovery');
      assert(card && !card.hidden, 'no app + no view shown -> the watchdog shows the recovery card');
      dom.window.close();
    }
    {
      const { dom, w, timers } = watchdogWindow(true, false);
      for (let i = 0; i < 4 && timers.length; i++) { const fn = timers.shift(); fn(); }
      const card = w.document.getElementById('boot-recovery');
      assert(card && card.hidden, 'booted app -> the watchdog stays quiet');
      dom.window.close();
    }
    {
      const { dom, w, timers } = watchdogWindow(false, true);
      for (let i = 0; i < 4 && timers.length; i++) { const fn = timers.shift(); fn(); }
      const card = w.document.getElementById('boot-recovery');
      assert(card && card.hidden, 'a view is showing -> the watchdog stays quiet');
      dom.window.close();
    }
    }
  }

  /* ---------- 5. Resume check ---------- */
  console.log('— 5. Resume: returning to a stuck-hidden app re-renders —');
  {
    const dom = makeApp(html, krakenSeed(), []);
    const w = dom.window, d = w.document;
    await tick(400);
    const v = views(w);
    /* Simulate the stuck state the bug leaves behind: every view
     * hidden even though boot completed earlier, then the app comes
     * back to the foreground (jsdom starts hidden; a real return
     * reports hidden === false). */
    v.main.hidden = true; v.adopt.hidden = true; v.tabBar.hidden = true;
    Object.defineProperty(d, 'hidden', { value: false, configurable: true });
    Object.defineProperty(d, 'visibilityState', { value: 'visible', configurable: true });
    d.dispatchEvent(new w.Event('visibilitychange'));
    await tick(200);
    assert(!v.main.hidden, 'main view is shown again after a background->foreground return');
    assert(v.card && v.card.hidden, 'no recovery card needed when the re-render works');
    dom.window.close();
  }

  console.log('');
  console.log('spec-boot-recovery: ' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.log('FATAL', (e && e.stack) || e); process.exit(1); });
