/* Rootling v12 — topics (COPD), fitness, pet experience.
 * Daniel's direction (2026-10-15): employ other elements such as COPD,
 * assist fitness goals (exercise, step count), the pet grows and earns
 * experience points. Guardrails pinned: topics are user-declared only
 * (never inferred), supports stay evidence-noted and label-free, XP is
 * the PET's growth (never a score on the person), fitness language is
 * pressure-free.
 *
 * Run:  node tests/spec-v12.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const traits = require(path.join(root, 'traits.js'));
const ux = require(path.join(root, 'companion-ux.js'));
const trust = require(path.join(root, 'trust.js'));
const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

let failures = 0, passes = 0;
function assert(cond, label) {
  if (cond) { passes++; console.log('  PASS  ' + label); }
  else { failures++; console.log('  FAIL  ' + label); }
}

console.log('— COPD topic supports —');
assert(Array.isArray(traits.TOPICS) && traits.TOPICS.some(t => t.id === 'copd'), 'COPD topic exists');
const copdSupports = traits.SUPPORTS.filter(s => (s.topics || []).includes('copd'));
assert(copdSupports.length === 3, 'three COPD supports (breathing pace, sit-and-do, energy budget)');
copdSupports.forEach(s => {
  assert(s.evidence && s.evidence.basis && s.evidence.strength, 'COPD support is evidence-noted: ' + s.id);
  assert(['support', 'focus', 'today', 'social', 'settings'].includes(s.feature), 'COPD support maps to a real feature: ' + s.id);
});
assert(traits.SUPPORTS.length === 17, 'support library grew 14 → 17');
const copdBlob = copdSupports.map(s => s.name + ' ' + s.line).join(' ').toLowerCase();
['diagnos', 'treatment', 'cure', 'therapy', 'patient', 'prescri', 'disease'].forEach(w =>
  assert(!copdBlob.includes(w), 'COPD user-facing text is label/treatment-free: no "' + w + '"'));

console.log('— Topics are user-declared (wiring) —');
assert(html.includes('id="topics-card"') && html.includes('id="topics-list"'), 'topics picker card present');
assert(html.includes('It never guesses'), 'picker states the never-guesses rule');
assert(appJs.includes('function renderTopics'), 'topics render');
assert(appJs.includes('userTopics') && appJs.includes('Topic boost'), 'computeSupportNeeds applies the topic boost');
assert(appJs.includes('You told your pet you live with'), 'Learned view discloses declared topics');

console.log('— Fitness —');
/* Directed change 2026-10-17 (v20, B7 home-card dedupe): the old
 * #fitness-card ("Move & steps") duplicated #fit-card ("Move with
 * your pet") and no code ever unhid it, so it was removed from
 * index.html. The step functions below stay — chat/Ask "log steps"
 * still calls addSteps, and its renders are null-guarded. The
 * 'never a test' pressure-free line lived only on the removed
 * card, so that copy pin retired with it. */
assert(!html.includes('id="fitness-card"'), 'B7: duplicate Move & steps card is gone');
assert(html.includes('id="fit-card"'), 'the one movement card (#fit-card) is present');
assert(appJs.includes('function addSteps') && appJs.includes('function stepsInLastDays'), 'step logging + weekly totals');
assert(appJs.includes("applyCheckin(state, 'movement'"), 'walk button logs a real movement check-in');
const refl = trust.buildReflection({ stepsWeek: 12345 }, 'This week');
assert(refl.lines.some(l => l.includes('12345')), 'reflections include the weekly step total');

console.log('— Pet experience points —');
assert(ux.xpLevel(0) === 1 && ux.xpLevel(49) === 1 && ux.xpLevel(50) === 2 && ux.xpLevel(4000) === 10, 'xp levels follow thresholds');
assert(html.includes('id="pet-xp-line"'), 'pet card shows the XP line');
assert(appJs.includes('experience points'), 'XP line words the points as the pet\'s');
assert(appJs.includes('state.petXp = (state.petXp || 0) + 10'), 'check-in first-completion grants pet XP');
assert(appJs.includes('state.petXp = (state.petXp || 0) + 5'), 'can\'t-start help grants pet XP');
assert(appJs.includes('state.petXp = (state.petXp || 0) + 15'), 'task finish grants pet XP');
assert(appJs.includes('never a score on the person') || appJs.includes("pet's growth"), 'XP framing: pet growth, not a user score');

console.log('— Everyday commands (expanded library) —');
const brain = require(path.join(root, 'pet-brain.js'));
assert(brain.parseIntent('Log 500 steps').kind === 'log-steps' && brain.parseIntent('Log 500 steps').amount === 500, '"Log 500 steps" → log-steps 500');
assert(brain.parseIntent('I walked 2,400 steps today').amount === 2400, 'walked-with-number → steps parsed');
assert(brain.parseIntent('How many steps have I done?').kind === 'steps-query', 'steps query');
assert(brain.parseIntent('I went for a walk').kind === 'log-exercise', 'walk → exercise log');
assert(brain.parseIntent('I slept 7 hours').kind === 'log-sleep' && brain.parseIntent('I slept 7 hours').hours === 7, 'sleep with hours parsed');
assert(brain.parseIntent('I slept badly').kind === 'log-sleep' && brain.parseIntent('I slept badly').hours === null, 'sleep without hours asks back');
assert(brain.parseIntent('Breathe with me').kind === 'breathe', 'breathe order recognized');
assert(brain.parseIntent('Calm me down').kind === 'breathe', 'calm me → breathe');
assert(brain.parseIntent('Open Focus').kind === 'nav' && brain.parseIntent('Open Focus').view === 'focus', 'nav order: open focus');
assert(brain.parseIntent('What time is it?').kind === 'time', 'time query');
assert(brain.parseIntent('Good night').kind === 'goodnight', 'goodnight');
assert(brain.parseIntent('I drank 2 glasses of water').kind === 'log-water' && brain.parseIntent('I drank 2 glasses of water').amount === 2, 'water amount parsed');
assert(appJs.includes("intent.kind === 'log-steps'") && appJs.includes("intent.kind === 'nav'") && appJs.includes("intent.kind === 'breathe'"), 'app.js executes the new orders');
assert(html.includes('data-chat-send="Log 500 steps"') && html.includes('data-chat-send="Breathe with me"'), 'new command chips present');

console.log('\nspec-v12: ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
