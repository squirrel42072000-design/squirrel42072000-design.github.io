/* Rootling v29 — weekly update suite (2026-12-21).
 * Nightly 2026-12-19 Theme 12: P1 every 988 door in one plain card,
 * P4 body emergency is 911 before calming content, P5 text-911 only
 * with its caveat. Static shell text: no detection, triage, or fetch.
 * Run: NODE_PATH=<jsdom node_modules> node tests/spec-safety-doors.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const d = new JSDOM(html).window.document;
let passes = 0, failures = 0;
function assert(c, l) { if (c) { passes++; console.log('  PASS  ' + l); } else { failures++; console.log('  FAIL  ' + l); } }

const card = d.getElementById('safety-doors-card');
assert(!!card, 'safety doors card exists');
assert(card && card.closest('#safety-view') !== null, 'card lives in the Safety view');
const t = card ? card.textContent.replace(/\s+/g, ' ') : '';
[
  'Body emergency first', 'Chest pain, hard breathing', '911',
  'Call 988', 'Text 988', 'AYUDA', 'ASL: dial 988 on a videophone',
  'Interpreters are free', 'more than 240 languages',
  'Veterans: call 988, then press 1',
  'Texting 911 works in some places, not all', 'call or use relay'
].forEach(s => assert(t.indexOf(s) !== -1, 'card names: ' + s));
const hrefs = card ? [...card.querySelectorAll('a')].map(a => a.getAttribute('href')) : [];
assert(hrefs.includes('tel:911'), '911 is a tel: link');
assert(hrefs.includes('tel:988'), '988 call is a tel: link');
assert(hrefs.includes('sms:988'), '988 text is an sms: link');
assert(hrefs.every(h => /^(tel|sms):/.test(h)), 'no web links in the card (works offline)');
// Order: doors (911 first) before the check-in and any breathing/grounding
const sv = d.getElementById('safety-view');
const order = [...sv.querySelectorAll('#safety-doors-card, #safety-checkin-panel, #safety-grounding-btn, #safety-breathing-btn')].map(e => e.id);
assert(order[0] === 'safety-doors-card', 'doors come before check-in and calming tools: ' + order.join(','));
assert(t.indexOf('Body emergency first') < t.indexOf('Suicide and Crisis Lifeline'), '911 line before 988 list');
// Restraints: no triage, detection, promises, or exclamation
assert(!/panic|is it|symptom|we detected|your location|guarantee|will answer|certified/i.test(t), 'no triage/detection/promise wording');
assert(t.indexOf('!') === -1, 'no exclamation points');
assert(sw.indexOf("'rootling-v29'") !== -1, 'sw.js CACHE_VERSION is rootling-v29');
assert(html.indexOf('id="safety-doors-card"') === html.lastIndexOf('id="safety-doors-card"'), 'exactly one doors card');

console.log('\nSPEC-SAFETY-DOORS: ' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
