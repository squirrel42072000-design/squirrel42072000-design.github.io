/* Rootling v25 — Installer suite (Daniel 2026-10-22).
 * Pins:
 *  - the signed Rootling.apk sits at the repo root, byte size of
 *    the verified build, and the service worker NEVER caches it
 *    (not in APP_SHELL; .apk requests fall through to network);
 *  - the adoption screen carries the installer block ABOVE the
 *    consent wizard — reachable without adopting;
 *  - Android gets a button-shaped link labelled exactly
 *    "Android Direct Install" pointing at the APK, with plain
 *    words about what happens next; iPhone/iPad get the Safari
 *    home-screen steps instead and are NEVER offered the file;
 *  - existing users (pet adopted) get the card once, inline on
 *    Home; one tap dismisses it for good (games-store flag), and
 *    it stays gone across a reload;
 *  - running as an installed app (display-mode: standalone)
 *    suppresses both offers.
 *
 * Run:  NODE_PATH=<jsdom node_modules> node tests/spec-install.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const installSrc = fs.readFileSync(path.join(root, 'install.js'), 'utf8');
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
const UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
const UA_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
function makeApp(seed, ua, standaloneMode) {
  const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  /* jsdom keeps its own navigator UA; pin the test UA directly. */
  if (ua) Object.defineProperty(w.navigator, 'userAgent', { value: ua, configurable: true });
  if (seed) for (const k of Object.keys(seed)) w.localStorage.setItem(k, seed[k]);
  w.Math.random = lcg(1234);
  w.matchMedia = function (q) {
    return { matches: standaloneMode ? /standalone/.test(q) : false, media: q, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {} };
  };
  STACK.forEach(f => { if (f === 'playground-host.js') w.eval(moduleEval); w.eval(src[f]); });
  return dom;
}
function carryAll(w) {
  const out = {};
  for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); out[k] = w.localStorage.getItem(k); }
  return out;
}

(async function main() {
  /* ---------- 0. File + service worker pins ---------- */
  console.log('— 0. APK file + SW handling —');
  {
    const apk = path.join(root, 'Rootling.apk');
    assert(fs.existsSync(apk), 'Rootling.apk sits at the repo root (stable installer link)');
    assert(fs.statSync(apk).size === 4026470, 'Rootling.apk is the signed build (4026470 bytes)');
    assert(swSrc.indexOf("'./Rootling.apk'") === -1, 'the APK is NOT in the SW app shell');
    assert(/\.apk\$\//.test(swSrc) || swSrc.indexOf('.apk$') !== -1, 'the SW lets .apk requests fall through to the network');
    assert(swSrc.indexOf("'./install.js'") !== -1, 'install.js itself is cached for offline');
    assert(installSrc.indexOf('Android Direct Install') !== -1, 'the Android offer uses the exact button label');
  }

  /* ---------- 1. Entry screen: Android ---------- */
  console.log('— 1. Entry screen (Android) —');
  {
    const dom = makeApp(null, UA_ANDROID); const w = dom.window, d = w.document;
    await tick(250);
    const entryEl = d.getElementById('install-entry');
    assert(!!entryEl && entryEl.textContent.length > 0, 'the adoption screen carries the installer block');
    const adopt = d.getElementById('adopt-view');
    assert(adopt.contains(entryEl), 'the block lives on the adoption screen itself');
    const link = Array.from(entryEl.querySelectorAll('a')).find(a => a.textContent.trim() === 'Android Direct Install');
    assert(!!link, 'Android gets the "Android Direct Install" button');
    assert(link && /Rootling\.apk$/.test(link.getAttribute('href')), 'the button points at the hosted APK');
    assert(entryEl.textContent.indexOf('Say yes, just this once.') !== -1, 'plain words say Android will ask once to allow installs');
    assert(w.RootlingInstall && w.RootlingInstall.platform() === 'android', 'platform detection says android');
  }

  /* ---------- 2. Entry screen: iOS gets steps, never the file ---------- */
  console.log('— 2. Entry screen (iOS) —');
  {
    const dom = makeApp(null, UA_IOS); const w = dom.window, d = w.document;
    await tick(250);
    const entryEl = d.getElementById('install-entry');
    assert(entryEl.textContent.indexOf('Add to Home Screen') !== -1, 'iOS gets the home-screen steps');
    assert(entryEl.textContent.indexOf('Safari') !== -1, 'the steps are the Safari form');
    assert(!Array.from(entryEl.querySelectorAll('a')).some(a => /Rootling\.apk/.test(a.getAttribute('href') || '')), 'iOS is never offered the APK file');
    assert(w.RootlingInstall.platform() === 'ios', 'platform detection says ios');
  }

  /* ---------- 3. Existing user: one-time card + permanent dismiss ---------- */
  console.log('— 3. One-time card for existing users —');
  let carry;
  {
    const dom = makeApp(krakenSeed(), UA_ANDROID); const w = dom.window, d = w.document;
    await tick(250);
    const card = d.getElementById('install-prompt-card');
    assert(card && card.hidden === false, 'a user with a pet sees the installer card on Home');
    const link = Array.from(card.querySelectorAll('a')).find(a => a.textContent.trim() === 'Android Direct Install');
    assert(!!link, 'the card action is the "Android Direct Install" button');
    d.getElementById('install-prompt-dismiss').click();
    await tick(30);
    assert(card.hidden === true, 'one tap dismisses the card');
    const games = JSON.parse(w.localStorage.getItem('rootling-games-v1'));
    assert(games.installCard === 'dismissed', 'the dismissal is stored in the existing games store (no new store)');
    assert(w.RootlingInstall.dismissed() === true, 'the module reports the dismissal');
    carry = carryAll(w);
  }
  {
    const dom = makeApp(carry, UA_ANDROID); const w = dom.window, d = w.document;
    await tick(250);
    assert(d.getElementById('install-prompt-card').hidden === true, 'the card never shows again after dismissal');
  }

  /* ---------- 4. Standalone suppression ---------- */
  console.log('— 4. Already installed: no offers —');
  {
    const dom = makeApp(krakenSeed(), UA_ANDROID, true); const w = dom.window, d = w.document;
    await tick(250);
    assert(d.getElementById('install-prompt-card').hidden === true, 'standalone: the card is suppressed');
    assert(d.getElementById('install-entry').textContent.trim() === '', 'standalone: the entry block stays empty');
    assert(w.RootlingInstall.standalone() === true, 'standalone detection works');
  }

  /* ---------- 5. iOS card form ---------- */
  console.log('— 5. Card on iOS —');
  {
    const dom = makeApp(krakenSeed(), UA_IOS); const w = dom.window, d = w.document;
    await tick(250);
    const card = d.getElementById('install-prompt-card');
    assert(card.hidden === false, 'iOS users with a pet see the card too');
    assert(card.textContent.indexOf('Add to Home Screen') !== -1, 'the card shows the Safari steps, not the file');
    assert(!Array.from(card.querySelectorAll('a')).some(a => /Rootling\.apk/.test(a.getAttribute('href') || '')), 'the card never offers the APK on iOS');
  }

  console.log('\nSPEC-INSTALL: ' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('SUITE ERROR', e); process.exit(1); });
