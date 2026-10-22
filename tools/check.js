#!/usr/bin/env node
/* tools/check.js — Rootling integrity check (see TEAM.md).
 * Run before every push:  node tools/check.js
 * No packages needed. Exits 1 if anything is missing or broken. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const fails = [], notes = [];
const fail = m => fails.push(m), ok = m => notes.push(m);

/* 1. Every JS file parses. pet-playground.js is an ES module (the
 * Pet Playground package ships as one), so on a script-goal parse
 * failure its import/export statements are neutralized and the parse
 * retried — the goal is a syntax gate, not a module-system ruling. */
const jsFiles = fs.readdirSync(R).filter(f => f.endsWith('.js'));
jsFiles.forEach(f => {
  const srcText = read(f);
  try { new vm.Script(srcText, { filename: f }); }
  catch (e) {
    if (/^\s*(export|import)\s/m.test(srcText)) {
      try { new vm.Script(srcText.replace(/^\s*export\s+/gm, '').replace(/^\s*import\s+.*$/gm, ''), { filename: f }); return; }
      catch (e2) { fail(`${f}: syntax error — ${e2.message}`); return; }
    }
    fail(`${f}: syntax error — ${e.message}`);
  }
});
ok(`${jsFiles.length} JS files parse`);

/* 2. Protected element ids (TEAM.md). */
const html = read('index.html');
const PROTECTED = {
  Computer: ['pet-art-card', 'pet-art-pad', 'pet-art-list', 'ask-card', 'ask-log', 'ask-form', 'ask-input', 'ask-chips', 'ask-google-btn', 'ask-settings-card', 'fit-card', 'mood-card', 'mood-dots', 'mood-status', 'mood-watch'],
  Muse: ['pet-xp-line', 'connected-card', 'ai-access-card', 'privacy-mode-toggle', 'topics-card', 'topics-list', 'account-card', 'account-summary', 'today-card', 'brief-card']
};
const HIDDEN_OK = ['chat-card', 'fitness-card'];
for (const [lane, ids] of Object.entries(PROTECTED)) ids.forEach(id => {
  const m = html.match(new RegExp(`<[^>]*\\bid="${id}"[^>]*>`));
  if (!m) fail(`index.html: missing #${id} (${lane} lane). Do not remove another lane's piece — see TEAM.md.`);
  else if (/\shidden(\s|>|=)/.test(m[0]) && !/mood-|ask-timer|pet-art-pad/.test(id)) fail(`index.html: #${id} (${lane} lane) is hidden. Ask in TEAM.md first.`);
});
ok('protected ids present');

/* 3. Scripts: every script tag exists, every module is loaded and cached. */
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1].replace(/^\.\//, ''));
scripts.forEach(s => { if (!fs.existsSync(path.join(R, s))) fail(`index.html loads ${s}, but the file is missing`); });
const REQUIRED_SCRIPTS = ['accounts.js', 'app.js', 'species-art.js', 'pet-art.js', 'config.js', 'research.js', 'fitness.js', 'mood.js', 'assistant.js', 'trust.js', 'pet-brain.js', 'traits.js', 'companion-ux.js'];
REQUIRED_SCRIPTS.forEach(s => { if (scripts.indexOf(s) === -1) fail(`index.html no longer loads ${s}`); });
const order = (a, b) => scripts.indexOf(a) < scripts.indexOf(b);
if (!order('accounts.js', 'app.js')) fail('accounts.js must load before app.js');
if (!order('species-art.js', 'companions.js') || !order('species-art.js', 'app.js')) fail('species-art.js must load before companions.js and app.js (painted portraits, v15)');
if (!order('species-art.js', 'pet-art.js') || !order('pet-art.js', 'app.js')) fail('pet-art.js must load after species-art.js and before app.js (v16)');
if (!order('research.js', 'assistant.js') || !order('mood.js', 'assistant.js') || !order('fitness.js', 'assistant.js')) fail('research.js, fitness.js, mood.js must load before assistant.js');
const sw = read('sw.js');
const ver = (sw.match(/CACHE_VERSION = 'rootling-v(\d+)'/) || [])[1];
if (!ver) fail('sw.js: CACHE_VERSION not found'); else ok(`cache rootling-v${ver}`);
scripts.forEach(s => { if (sw.indexOf(`'./${s}'`) === -1) fail(`sw.js APP_SHELL is missing ./${s} (offline would break)`); });

/* 4. Store keys are registered everywhere (accounts + delete lists). */
const acc = read('accounts.js'), app = read('app.js');
const STORE_KEYS = ['rootling-assistant-v1', 'rootling-assistant-secrets-v1', 'rootling-fitness-v1', 'rootling-mood-v1', 'rootling-ai-access-v1', 'rootling-connected-v1', 'rootling-pet-art-v1', 'rootling-playground-v1', 'rootling-games-v1', 'rootling-tend-v1'];
STORE_KEYS.forEach(k => { if (acc.indexOf(`'${k}'`) === -1) fail(`accounts.js APP_KEYS is missing '${k}' (data would leak across accounts)`); });
['rootling-assistant-v1', 'rootling-fitness-v1', 'rootling-mood-v1', 'rootling-pet-art-v1', 'rootling-playground-v1', 'rootling-games-v1'].forEach(k => {
  const n = app.split(`'${k}'`).length - 1;
  if (n < 3) fail(`app.js: '${k}' should appear in MODULE_STORE_KEYS, ALL_KEYS, and AREA_KEYS (found ${n})`);
});
['ask-card', 'fit-card', 'mood-card'].forEach(id => { if (app.indexOf(`'${id}': 'home'`) === -1) fail(`app.js VIEW_OF_ID is missing '${id}': 'home'`); });
if (app.indexOf('RootlingSpeciesArt') === -1) fail('app.js no longer uses species-art.js (pets would show generic art again)');
if (app.indexOf('buildSupportPicker(') === -1 && app.indexOf('readProfileGroup(') === -1) fail('app.js: support styles must stay multi-select (Daniel, v14)');
if (app.indexOf('view-back-bar') === -1) fail('app.js: page Back bar is gone (Daniel, v14)');
/* v15: every painted species has its portrait, thumbnail and (animals) egg. */
{
  const SA = require(path.join(R, 'species-art.js'));
  const dir = path.join(R, 'assets', 'pets');
  SA.painted.forEach(slug => {
    ['', '-sm'].forEach(sfx => { if (!fs.existsSync(path.join(dir, `${slug}${sfx}.webp`))) fail(`assets/pets/${slug}${sfx}.webp is missing`); });
  });
  if (!SA.src('Kraken', 'egg', 'stage').endsWith('kraken-egg.webp')) fail('species-art.js: Kraken egg art path is wrong');
  SA.painted.forEach(slug => { const u = SA.src(slug, 'egg', 'stage'); if (/-egg\.webp$/.test(u) && !fs.existsSync(path.join(R, u))) fail(`${u} is missing`); });
  ok(`${SA.painted.length} painted species`);
}
if (app.indexOf('RootlingPetArt') === -1) fail('app.js no longer shows the user\'s pet drawing (pet-art.js, v16)');
if (app.indexOf('refreshPet: function') === -1 || app.indexOf('connected: {') === -1) fail('app.js: RootlingApp.refreshPet / RootlingApp.connected are gone (pet-art.js depends on them)');
if (/'apikey': SUPABASE_ANON_KEY/.test(app)) fail('app.js: callFunction sends an apikey header again; the functions\' CORS rules reject it (fix 0f0255e)');
{ const t = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'pet-art.test.js')], { encoding: 'utf8' });
  if (t.status !== 0) fail('pet-art.js unit tests failed:\n' + (t.stderr || t.stdout)); else ok('pet-art.js unit tests'); }
if (app.indexOf('addExperience: function') === -1) fail('app.js: RootlingApp.addExperience is gone (pet growth from abilities depends on it)');

/* 4b. v17 — Pet Playground wiring + connect honesty (fixes A–C).
 * The playground host must be loaded with its mount point present,
 * and the Connected-accounts connect handler must name its failure:
 * no generic catch-all, explicit branches for expired session, HTTP
 * status, missing URL, and network failure, plus the embedded-
 * browser guard (Google refuses sign-in inside FB/Instagram webviews). */
if (scripts.indexOf('playground-host.js') === -1) fail('index.html no longer loads playground-host.js (Pet Playground, v17)');
if (!/<[^>]*\bid="pet-playground"/.test(html)) fail('index.html: #pet-playground mount point is missing (Pet Playground, v17)');
if (sw.indexOf("'./pet-playground.js'") === -1) fail('sw.js APP_SHELL is missing ./pet-playground.js (the Playground module would not be cached for offline)');
if (app.indexOf('Could not start the connection') !== -1) fail('app.js: the connect handler still hides failures behind the generic "Could not start the connection" line (v17 fix A)');
['Opening Google…', 'Your sign-in expired. Sign in again on this card, then tap Connect.', 'Connect failed (HTTP ', 'Google link did not come back. Try again.', "Could not reach Rootling's server (network/CORS)."].forEach(m => {
  if (app.indexOf(m) === -1) fail(`app.js: connect handler is missing its honest status "${m}" (v17 fix A)`);
});
if (app.indexOf('refreshSession') === -1) fail('app.js: the connect path never refreshes a stale session before oauth-start (v17 fix B)');
if (app.indexOf('FB_IAB') === -1 || app.indexOf('Open in Chrome') === -1 || app.indexOf('Copy link') === -1) fail('app.js: embedded-browser guard (FB_IAB / Open in Chrome / Copy link) is missing (v17 fix C)');
ok('v17 playground + connect-honesty pins present');

/* 4c. v18 — state cluster (USER TEST #1/#2/#6/#7): check-ins, care days
 * and sunshine are the PERSON's, chat lines keep their speaker's name,
 * and a drawing set On Home stays on Home. */
const comp = read('companions.js'), art = read('pet-art.js');
if (comp.indexOf('rootling-person-state-v1') === -1 || comp.indexOf('applyPersonState') === -1) fail('companions.js: per-person state carry (v18 #1) is missing');
if (app.indexOf('applyPersonState(state)') === -1) fail('app.js: adopt form never folds per-person state into the new companion (v18 #1)');
if (app.indexOf('msg.petName') === -1 || app.indexOf('m.petName || state.petName') === -1) fail('app.js: chat lines do not keep the original pet name (v18 #6)');
if (art.indexOf('it.species !== species') !== -1) fail('pet-art.js: the species gate that hid On-Home drawings after adoption is back (v18 #7)');
ok('v18 state-cluster pins present');

/* 4d. v18 B2 — Start over: the confirm is the in-app #reset-confirm
 * card (never window.confirm, which some in-app browsers suppress),
 * and the reset scrubs person progress from every store the B1 carry
 * reads, so cleared sunshine/check-ins cannot resurrect on re-adopt. */
if (html.indexOf('id="reset-confirm"') === -1 || html.indexOf('id="reset-confirm-yes"') === -1 || html.indexOf('id="reset-confirm-no"') === -1) fail('index.html: the in-app start-over confirm card is missing (v18 B2)');
if (app.indexOf("window.confirm('Start over") !== -1) fail('app.js: start over is back on a native confirm dialog (v18 B2)');
if (app.indexOf('clearPersonProgress') === -1) fail('app.js: start over never scrubs person progress from the other stores (v18 B2)');
if (comp.indexOf('clearPersonProgress') === -1) fail('companions.js: clearPersonProgress is missing (v18 B2)');
if (comp.indexOf('rootling-startover-pending-v1') === -1 || app.indexOf('beginStartOver') === -1) fail('companions.js/app.js: the durable start-over pending mark is missing (v18 B2)');
ok('v18 start-over pins present');

/* 4e. v18 B3 — Pre-connect explainer: both Connect buttons explain, in
 * plain words, what access is asked for and that Google opens next,
 * BEFORE any OAuth jump. Settings path = the in-app #connect-confirm
 * card gating startConnectedConnect; Ask path = the withGoogle consent
 * reply gating proceedGoogle. */
if (html.indexOf('id="connect-confirm"') === -1 || html.indexOf('id="connect-confirm-yes"') === -1 || html.indexOf('id="connect-confirm-no"') === -1) fail('index.html: the in-app pre-connect explainer card is missing (v18 B3)');
if (html.indexOf('Google will open') === -1) fail('index.html: the pre-connect explainer never says Google opens next (v18 B3)');
if (html.indexOf('cannot change your calendar') === -1) fail('index.html: the Settings pre-connect explainer must stay read-only-true — the Supabase flow grants gmail.readonly + calendar.readonly only, no drafts, no event adds (v18 B3 QA)');
if (app.indexOf('showConnectConfirm') === -1 || app.indexOf('startConnectedConnect') === -1) fail('app.js: the Settings Connect button is not gated by the explainer (v18 B3)');
if (html.indexOf('id="signin-confirm"') === -1 || html.indexOf('id="signin-confirm-yes"') === -1 || html.indexOf('id="signin-confirm-no"') === -1) fail('index.html: the in-app pre-sign-in explainer card is missing (v18 B3 QA)');
if (html.indexOf('only your name badge') === -1) fail('index.html: the pre-sign-in explainer must say sign-in is only a name badge and does not read email (v18 B3 QA)');
if (app.indexOf('showSigninConfirm') === -1 || app.indexOf('startGoogleSignin') === -1) fail('app.js: the Settings Sign in button is not gated by its explainer (v18 B3 QA)');
if (read('assistant.js').indexOf('inEmbeddedBrowser') === -1) fail('assistant.js: the Ask connect path has no embedded-browser refusal (v18 B3 QA)');
const asstB3 = read('assistant.js');
if (asstB3.indexOf('Before we connect: Google will open next') === -1 || asstB3.indexOf('proceedGoogle') === -1) fail('assistant.js: the Ask Connect path is not gated by the explainer (v18 B3)');
ok('v18 pre-connect explainer pins present');

/* 4f. v18 B4 — Clock-robust tests + USER TEST #9: the two suites that
 * failed late at night (spec-exec relative-time fixtures, spec-memory
 * updated-date) now pin both clocks (Node + jsdom window) to a safe
 * local midday via tests/test-clock.js, and a Memory Book timestamp's
 * day label derives from the user's LOCAL date — dateOf parses a
 * timestamp instant, never slices the (UTC) date out of its string. */
if (app.indexOf("v.indexOf('T')") === -1 || app.indexOf('isNaN(dt.getTime())') === -1) fail('app.js: dateOf slices the date out of timestamp strings again — day labels must derive from the local date (v18 B4 / USER TEST #9)');
if (read('tests/spec-exec.js').indexOf('test-clock') === -1 || read('tests/spec-memory.js').indexOf('test-clock') === -1) fail('tests: spec-exec / spec-memory no longer pin their clocks — the late-night failures will return (v18 B4)');
if (read('tests/spec-exec.js').indexOf('installWindow') === -1 || read('tests/spec-memory.js').indexOf('installWindow') === -1 ||
    read('tests/spec-exec.js').indexOf('installNode') === -1 || read('tests/spec-memory.js').indexOf('installNode') === -1) fail('tests: spec-exec / spec-memory must actually install the pinned clock in both realms, not just require it (v18 B4 QA)');
if (read('tests/spec-memory.js').indexOf('2026-10-14T23:30:00-04:00') === -1 || read('tests/spec-memory.js').indexOf('2026-10-15T03:30:00.000Z') === -1) fail('tests/spec-memory.js: the paired USER TEST #9 timestamp fixtures are missing (v18 B4 QA)');
if (!fs.existsSync(path.join(R, 'tests/test-clock.js'))) fail('tests/test-clock.js is missing (v18 B4)');
ok('v18 clock-robust test pins present');

/* 4g. v21 — Calm games (Daniel 2026-10-22): games.js loaded with its
 * card + mount point present, cached for offline, the card gated to
 * the Activities tab, the store key registered (see §4), and the
 * module free of the starter code's banned shapes: no alert(), no
 * condition labels on cards, no outcome/score copy. Design and gate
 * verdicts: GAMES-DESIGN.md. */
if (scripts.indexOf('games.js') === -1) fail('index.html no longer loads games.js (Calm games, v21)');
if (!/<[^>]*\bid="games-card"/.test(html) || !/<[^>]*\bid="games-root"/.test(html)) fail('index.html: #games-card / #games-root mount point is missing (Calm games, v21)');
if (sw.indexOf("'./games.js'") === -1) fail('sw.js APP_SHELL is missing ./games.js (Calm games would not be cached for offline)');
if (app.indexOf("'games-card': 'activities'") === -1) fail('app.js VIEW_OF_ID is missing the games-card -> activities mapping (the card would show on every tab)');
const gamesSrc = read('games.js');
if (/alert\s*\(/.test(gamesSrc)) fail('games.js: alert() pop-ups are banned (usability checklist) — praise lives in the pet speech line');
['(ADHD)', '(Autism)', '(Anxiety)', '(Depression)', '(COPD)'].forEach(lbl => { if (gamesSrc.indexOf(lbl) !== -1) fail(`games.js: card copy carries the condition label ${lbl} (Law 5 — games are never labeled by condition)`); });
if (gamesSrc.indexOf('Back to Rootling') === -1) fail('games.js: the "Back to Rootling" button is missing from the game chrome (Daniel, v21)');
ok('v21 calm-games pins present');

/* 4h. v25 — Play expansion Phase 1 (Daniel 2026-10-22; plan:
 * PLAY-EXPANSION-PLAN.md): registry schema v2 on all twelve games,
 * the needs-first hub, a preview step, consent-gated usefulness,
 * six new games, and the rewards layer (items + badges, battle
 * honestly "coming later", never built). */
['tiny-quest', 'pack-adventure', 'cozy-habitat', 'next-step', 'here-together', 'spark-garden'].forEach(id => {
  if (gamesSrc.indexOf("'" + id + "'") === -1) fail(`games.js: Phase-1 game '${id}' is missing (v25)`);
});
['supportNeeds', 'intendedSkill', 'petRole', 'realWorldBridge', 'reviewStatus', 'collections'].forEach(f => {
  if (gamesSrc.indexOf(f) === -1) fail(`games.js: registry schema v2 field '${f}' is missing (v25)`);
});
if (gamesSrc.indexOf('What would help right now?') === -1) fail('games.js: the needs-first hub entry is missing (v25)');
if (gamesSrc.indexOf('More games for this are coming.') === -1) fail('games.js: the honest not-yet-covered line is missing (v25)');
if (gamesSrc.indexOf('rootling-consent-v1') === -1) fail('games.js: usefulness memory is not behind the consent gate (v25)');
if (gamesSrc.indexOf('not clinically validated') === -1) fail('games.js: the review-status line is missing (v25)');
if (gamesSrc.indexOf('badge-turnin:') === -1 || gamesSrc.indexOf('coming later') === -1) fail('games.js: badge turn-in receipts or the honest battle "coming later" line is missing (v25)');
ok('v25 play-expansion pins present');

/* 4i. v25 — Installer (Daniel 2026-10-22): the signed Rootling.apk
 * is hosted at the repo root for a stable installer link; the SW
 * must never cache it or serve it as shell; install.js carries the
 * platform-fitting offers ("Android Direct Install" button on
 * Android, Safari home-screen steps on iOS) on the adoption screen
 * and as a one-time Home card. */
if (scripts.indexOf('install.js') === -1) fail('index.html no longer loads install.js (Installer, v25)');
if (html.indexOf('id="install-entry"') === -1) fail('index.html: #install-entry mount point is missing (Installer, v25)');
if (html.indexOf('id="install-prompt-card"') === -1) fail('index.html: #install-prompt-card is missing (Installer, v25)');
if (app.indexOf("'install-prompt-card': 'home'") === -1) fail('app.js VIEW_OF_ID is missing the install-prompt-card -> home mapping (Installer, v25)');
const installSrc = read('install.js');
if (installSrc.indexOf('Android Direct Install') === -1) fail('install.js: the "Android Direct Install" button label is missing (v25)');
if (installSrc.indexOf('Add to Home Screen') === -1) fail('install.js: the iOS home-screen steps are missing (v25)');
if (installSrc.indexOf('display-mode: standalone') === -1) fail('install.js: standalone suppression is missing (v25)');
if (sw.indexOf("'./Rootling.apk'") !== -1) fail('sw.js: Rootling.apk must never be in APP_SHELL or otherwise cached (Installer, v25)');
if (!/\\\.apk\$\//.test(sw) && sw.indexOf('.apk$') === -1) fail('sw.js: the .apk network fall-through is missing (Installer, v25)');
{ const apkPath = path.join(R, 'Rootling.apk');
  if (!fs.existsSync(apkPath)) fail('Rootling.apk is missing at the repo root (Installer, v25)');
  else if (fs.statSync(apkPath).size !== 4026470) fail('Rootling.apk size is not the signed 4026470 bytes (Installer, v25)');
}
ok('v25 installer pins present');

/* 4j. v26 — Google sign-in (Daniel 2026-10-22: "a simple 2 click
 * connect for the user, any user that wants to create an account").
 * config.js carries the app's public Client ID; config loads before
 * accounts.js so the welcome gate can offer "Continue with Google";
 * and the developer-console setup path is GONE for good — no shipped
 * app file may walk a user through console setup, offer a console
 * button, or carry a paste-an-ID field ever again. */
const cfg = read('config.js');
if (cfg.indexOf('733665351116-sl44ddanfg7f2t0eps67i0ij7m0gbe0a.apps.googleusercontent.com') === -1) fail('config.js: the app Google Client ID (Rootling Web, public by design) is missing — every Google button would vanish');
if (!order('config.js', 'accounts.js')) fail('index.html: config.js must load before accounts.js (the welcome gate reads ROOTLING_CONFIG when it builds)');
if (acc.indexOf('Continue with Google') === -1) fail('accounts.js: the "Continue with Google" button is missing from the sign-in gate (v26)');
const asstV26 = read('assistant.js');
['console.cloud.google.com', 'googleSetupHelp', 'ask-set-google', 'Open Google Cloud console', 'Paste the Client ID'].forEach(s => {
  if (asstV26.indexOf(s) !== -1) fail(`assistant.js: the deleted console-setup path is back ("${s}") — users must never be sent to a developer console (v26)`);
  if (acc.indexOf(s) !== -1) fail(`accounts.js: the deleted console-setup path is back ("${s}") (v26)`);
  if (html.indexOf(s) !== -1) fail(`index.html: the deleted console-setup path is back ("${s}") (v26)`);
});
ok('v26 google-signin pins present');

/* 5. Guardrails. */
const asst = read('assistant.js'), brain = read('pet-brain.js');
if (!/988/.test(asst) || !/988/.test(brain)) fail('988 crisis line missing from assistant.js or pet-brain.js');
if (!/911/.test(asst)) fail('911 body-emergency line missing from assistant.js');
if (!/not a diagnosis/i.test(asst) || !/not a diagnosis/i.test(html)) fail('mood check must say "not a diagnosis"');
ok('guardrail lines present');

/* 6. Research library: sources resolve; behavior unit tests. */
const RS = require(path.join(R, 'research.js'));
const srcIds = Object.keys(RS.SOURCES || {});
(RS.TOPICS || []).forEach(t => {
  (t.sources || []).concat(t.proSrc || []).concat((t.helps || []).map(h => h.src)).forEach(s => { if (s && srcIds.indexOf(s) === -1) fail(`research.js topic ${t.id} cites unknown source ${s}`); });
});
srcIds.forEach(s => { if (!/^https:\/\//.test(RS.SOURCES[s].url || '')) fail(`research.js source ${s} needs an https URL`); });
const expect = (q, id) => { const hit = RS.search(q, 1)[0]; if (!hit || hit.id !== id) fail(`research search "${q}" should find ${id}, got ${hit ? hit.id : 'nothing'}`); };
expect('depression', 'lowmood'); expect('what is copd', 'copd'); expect('adhd', 'adhd');
const M = require(path.join(R, 'mood.js'));
const ks = M.lastKeys(14), low = {}; ks.forEach((k, i) => low[k] = i % 2 ? 1 : 2);
if (M.detect({ moods: low }).level === 'none') fail('mood.js: two weeks of low faces should be noticed');
if (M.detect({}).level !== 'none') fail('mood.js: no data must mean no concern');
if (!M.detect({ checks: [{ at: Date.now(), type: 'phq9', score: 3, item9: 1 }] }).crisis) fail('mood.js: PHQ-9 item 9 above 0 must flag crisis');
if (M.phq9Band(10).band !== 'moderate' || M.phq9Band(20).band !== 'severe') fail('mood.js: PHQ-9 bands are wrong');
ok(`${(RS.TOPICS || []).length} research topics, ${srcIds.length} sources`);

notes.forEach(n => console.log('  ok  ' + n));
if (fails.length) { console.error('\nRootling check FAILED:'); fails.forEach(f => console.error('  x  ' + f)); console.error('\nSee TEAM.md.'); process.exit(1); }
console.log('\nRootling check passed.');
