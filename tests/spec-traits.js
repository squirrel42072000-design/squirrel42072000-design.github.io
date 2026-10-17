/* Rootling support-needs model (traits.js) — pure node suite.
 * Pins the install of Daniel's 2026-10-15 research briefs:
 *   - six support-need dimensions, plain words only
 *   - every support maps to a real feature + at least one dimension
 *     and carries evidence (strength + basis) from the briefs
 *   - NO diagnosis/clinical language in any user-facing string
 *   - scorer: pure, bounded 0–100, null (silent) without evidence,
 *     deterministic; supports rank by weighted need
 *   - app wiring: script tag + shell entry + learning integration
 *
 * Run:  node tests/spec-traits.js
 * Exit code 0 = all assertions passed.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const lib = require(path.join(root, 'traits.js'));
const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

let failures = 0;
let passes = 0;
function assert(cond, label) {
  if (cond) { passes++; console.log('  PASS  ' + label); }
  else { failures++; console.log('  FAIL  ' + label); }
}

/* ---------- dataset shape ---------- */
console.log('— Support-needs dataset —');
assert(lib && Array.isArray(lib.DIMENSIONS) && Array.isArray(lib.SUPPORTS), 'traits.js exports DIMENSIONS + SUPPORTS');
assert(lib.DIMENSIONS.length === 6, 'exactly six support-need dimensions (research brief model)');
const dimIds = lib.DIMENSIONS.map(d => d.id);
['executive', 'attention', 'sensory', 'feelings', 'routine', 'social'].forEach(id =>
  assert(dimIds.includes(id), 'dimension present: ' + id));
lib.DIMENSIONS.forEach(d => assert(d.name && d.about, 'dimension ' + d.id + ' has a plain name + about line'));

const FEATURES = ['today', 'focus', 'support', 'social', 'settings'];
lib.SUPPORTS.forEach(s => {
  assert(s.name && s.line, 'support ' + s.id + ' has plain name + line');
  assert(FEATURES.includes(s.feature), 'support ' + s.id + ' maps to a real feature (' + s.feature + ')');
  const dims = Object.keys(s.dims || {});
  assert(dims.length > 0 && dims.every(d => dimIds.includes(d)), 'support ' + s.id + ' weights only known dimensions');
  assert(dims.every(d => s.dims[d] >= 1 && s.dims[d] <= 3), 'support ' + s.id + ' weights within 1–3');
  assert(s.evidence && s.evidence.strength && s.evidence.basis, 'support ' + s.id + ' carries evidence strength + basis');
});
assert(lib.SUPPORTS.length >= 12, 'support library has real breadth (>= 12 supports)');
assert(lib.ESCALATION.length >= 1 && lib.ESCALATION[0].target === 'support', 'escalation signposts to the Support tab');

/* ---------- language guardrails: no diagnosis, no clinical framing ---------- */
console.log('— Language guardrails —');
const BANNED = ['diagnos', 'symptom', 'disorder', 'condition', 'treatment', 'cure', 'therapy',
  'patient', 'adhd', 'autism', 'autistic', 'illness', 'disease', 'clinical', 'medical'];
const userStrings = [];
lib.DIMENSIONS.forEach(d => userStrings.push(d.name, d.about));
lib.SUPPORTS.forEach(s => userStrings.push(s.name, s.line));
lib.ESCALATION.forEach(e => userStrings.push(e.line));
const blob = userStrings.join(' ').toLowerCase();
BANNED.forEach(w => assert(!blob.includes(w), 'no banned word in user-facing strings: "' + w + '"'));
userStrings.forEach(s2 => assert(s2.length <= 140, 'user string stays short (Grade 3–5): "' + s2.slice(0, 40) + '…"'));

/* ---------- scorer ---------- */
console.log('— Scorer —');
const empty = lib.scoreSupportNeeds({});
Object.keys(empty).forEach(k => assert(empty[k] === null, 'no evidence → ' + k + ' stays silent (null)'));
const low = lib.scoreSupportNeeds({ shown: 12, done: 11, skippedTotal: 0, daysObserved: 5, calmUsed: 0, groundingUsed: 0, moodSkipped: 0, fixedPrompts: false });
assert(typeof low.executive === 'number' && low.executive <= 15, 'high completion → low executive need (' + low.executive + ')');
const high = lib.scoreSupportNeeds({ shown: 12, done: 2, skippedTotal: 6, daysObserved: 9, calmUsed: 5, groundingUsed: 4, moodSkipped: 3, fixedPrompts: true, focusSessions: 6, focusReached: 2, socialActs: 5, socialBrave: 1 });
assert(high.executive >= 80, 'low completion + skips → high executive need (' + high.executive + ')');
assert(high.feelings >= 70, 'heavy calm/grounding use + mood skips → high feelings need (' + high.feelings + ')');
assert(high.routine === 70, 'fixed prompts adopted → routine need 70');
/* Directed change 2026-10-17 (v20, B6): focus-session + social-practice
 * signals are wired now, so attention/social score from real evidence.
 * This replaces the v9 pin "attention/social stay silent until their
 * signals are wired" — silence is still the rule with NO evidence. */
assert(high.attention === 63 && high.social === 65, 'attention/social score once their signals are wired (v20 B6)');
assert(lib.scoreSupportNeeds({ focusSessions: 1, focusReached: 1 }).attention === null, 'one focus time is not enough evidence — attention stays silent');
assert(lib.scoreSupportNeeds({ focusSessions: 4, focusReached: 4 }).attention === 24, 'focus times reached → low attention need');
assert(lib.scoreSupportNeeds({ socialActs: 1 }).social === 35, 'first social practice → social support wakes gently');
Object.values(high).forEach(v => assert(v === null || (v >= 0 && v <= 100), 'every score within 0–100'));
const again = lib.scoreSupportNeeds({ shown: 12, done: 2, skippedTotal: 6, daysObserved: 9, calmUsed: 5, groundingUsed: 4, moodSkipped: 3, fixedPrompts: true, focusSessions: 6, focusReached: 2, socialActs: 5, socialBrave: 1 });
assert(JSON.stringify(again) === JSON.stringify(high), 'scorer is deterministic');

const top = lib.topSupports(high, 3);
assert(top.length === 3 && top[0].total >= top[1].total && top[1].total >= top[2].total, 'top supports ranked by weighted need');
assert(top.every(r => lib.supportById(r.id)), 'every ranked id resolves to a support');
assert(lib.topSupports(empty, 3).length === 0, 'no scores → no supports pushed');

/* ---------- app wiring ---------- */
console.log('— App wiring —');
assert(html.includes('<script src="traits.js"></script>'), 'index.html loads traits.js');
assert(html.indexOf('<script src="traits.js">') < html.indexOf('<script src="app.js">'), 'traits.js loads before app.js');
assert(swJs.includes("'./traits.js'"), 'sw.js precaches traits.js');
assert(appJs.includes('function computeSupportNeeds'), 'app.js integrates computeSupportNeeds');
assert(appJs.includes('supportNeeds: null'), 'fresh learning state carries supportNeeds: null');
assert(appJs.includes('not labels about you'), 'Learned view states the honesty line (ways to help, not labels)');
assert(appJs.includes('ROOTLING_SUPPORT.ESCALATION'), 'escalation line is gated through learnedFacts');

console.log('\nspec-traits: ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
