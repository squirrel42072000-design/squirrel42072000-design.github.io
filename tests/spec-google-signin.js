/* Rootling v26 — Google sign-in (Daniel's order: a simple 2-click
 * connect for any user who wants an account).
 *
 * Pins:
 *  1. config.js carries the app's real public Client ID.
 *  2. The welcome gate offers "Continue with Google" FIRST when the
 *     ID is configured — and does not offer it at all when it is not.
 *  3. The developer-console setup path is GONE from shipped files:
 *     no console URL, no setup-help function, no paste-an-ID field.
 *  4. The 2-click flow (button → Google window → profile back)
 *     creates a Rootling account keyed to the Google id, signs the
 *     person in, and a return visit makes no duplicate.
 *  5. A Google sign-in with the email of an existing on-device
 *     account LINKS to that account (its password and data stay).
 *  6. The on-device Create Account flow is unchanged.
 *  7. Two accounts never leak into each other's storage space.
 *  8. Inside an in-app browser the button refuses with Chrome
 *     guidance and loads no Google script.
 *  9. Password sign-in for a Google account points at the button.
 *
 * Run:  NODE_PATH=<jsdom node_modules> node tests/spec-google-signin.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const configSrc = fs.readFileSync(path.join(root, 'config.js'), 'utf8');
const accountsSrc = fs.readFileSync(path.join(root, 'accounts.js'), 'utf8');
const CLIENT_ID = '733665351116-sl44ddanfg7f2t0eps67i0ij7m0gbe0a.apps.googleusercontent.com';

let failures = 0, passes = 0;
function assert(cond, label) {
  if (cond) { passes++; console.log('  PASS  ' + label); }
  else { failures++; console.log('  FAIL  ' + label); }
}
const tick = (ms) => new Promise(r => setTimeout(r, ms || 60));

function makeGate(opts) {
  opts = opts || {};
  const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  if (opts.userAgent) {
    try { Object.defineProperty(w.navigator, 'userAgent', { value: opts.userAgent, configurable: true }); } catch (e) { /* older jsdom */ }
  }
  try { w.location.reload = function () {}; } catch (e) { /* jsdom may refuse; state is saved before reload anyway */ }
  if (opts.seed) opts.seed(w);
  w.eval(configSrc);
  if (opts.noClientId) w.ROOTLING_CONFIG.googleClientId = '';
  w.eval(accountsSrc);
  return dom;
}
function gateButtons(d) {
  return Array.prototype.map.call(d.querySelectorAll('#account-gate button'), function (b) { return b.textContent; });
}
function clickByText(d, text) {
  const b = Array.prototype.filter.call(d.querySelectorAll('#account-gate button'), function (x) { return x.textContent === text; })[0];
  if (b) b.click();
  return b;
}
function stubGoogle(w, profile) {
  w.google = {
    accounts: {
      oauth2: {
        initTokenClient: function (cfg) {
          return { requestAccessToken: function () { cfg.callback({ access_token: 'test-token' }); } };
        }
      }
    }
  };
  w.fetch = function () {
    return Promise.resolve({ ok: true, json: function () { return Promise.resolve(profile); } });
  };
}

(async function main() {
  console.log('— 1. Config carries the app Client ID —');
  {
    const dom = new JSDOM('', { url: 'http://localhost/', runScripts: 'outside-only' });
    dom.window.eval(configSrc);
    assert(dom.window.ROOTLING_CONFIG.googleClientId === CLIENT_ID, 'config.js googleClientId is the Rootling Web public Client ID');
  }

  console.log('— 2. The gate offers Continue with Google first (and only when configured) —');
  {
    const dom = makeGate(); const d = dom.window.document;
    await tick(120);
    const labels = gateButtons(d);
    assert(labels[0] === 'Continue with Google', 'landing: "Continue with Google" is the first button');
    assert(labels.indexOf('Create Account') !== -1 && labels.indexOf('Sign In') !== -1, 'landing: on-device Create Account / Sign In are still offered');
    const honest = d.querySelector('#account-gate .gate-honest');
    assert(!!honest && honest.textContent.indexOf('still lives on this device') !== -1, 'landing: the honest line says the account still lives on this device');
    assert(dom.window.RootlingAccounts.googleAvailable() === true, 'RootlingAccounts.googleAvailable() is true with the shipped config');
  }
  {
    const dom = makeGate({ noClientId: true }); const d = dom.window.document;
    await tick(120);
    const labels = gateButtons(d);
    assert(labels.indexOf('Continue with Google') === -1, 'no Client ID: no Google button anywhere on the gate');
    assert(labels.indexOf('Create Account') !== -1 && labels.indexOf('Sign In') !== -1, 'no Client ID: on-device accounts carry on alone');
    assert(dom.window.RootlingAccounts.googleAvailable() === false, 'RootlingAccounts.googleAvailable() is false without an ID');
  }

  console.log('— 3. The console setup path is absent from shipped files —');
  {
    const banned = ['console.cloud.google.com', 'googleSetupHelp', 'ask-set-google', 'Open Google Cloud console', 'Paste the Client ID'];
    ['assistant.js', 'accounts.js', 'index.html', 'config.js', 'app.js'].forEach(function (f) {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      banned.forEach(function (s) {
        assert(src.indexOf(s) === -1, f + ' does not contain "' + s + '"');
      });
    });
  }

  console.log('— 4. Two clicks: Google sign-in creates the account and signs in —');
  {
    const dom = makeGate(); const w = dom.window, d = w.document;
    await tick(120);
    stubGoogle(w, { sub: 'g-123', email: 'Pat@Example.com', name: 'Pat Example', picture: 'https://example.com/p.jpg' });
    clickByText(d, 'Continue with Google');
    await tick(120);
    const accts = w.RootlingAccounts.accounts();
    assert(accts.length === 1, 'one account was created');
    assert(accts[0] && accts[0].googleSub === 'g-123', 'the account is keyed to the Google id');
    assert(accts[0] && accts[0].email === 'pat@example.com', 'the email is kept, lower-cased');
    assert(accts[0] && accts[0].name === 'Pat Example' && accts[0].picture === 'https://example.com/p.jpg', 'name and photo from the Google profile are kept');
    assert(accts[0] && !accts[0].hash && !accts[0].salt, 'a Google account has no device password');
    const cur = w.RootlingAccounts.current();
    assert(!!cur && cur.id === accts[0].id, 'the person is signed in as the new account');
    /* Return visit: same Google id, no duplicate. */
    const again = w.RootlingAccounts._test.finishGoogleSignIn({ sub: 'g-123', email: 'pat@example.com', name: 'Pat Example' });
    assert(!!again && w.RootlingAccounts.accounts().length === 1, 'a return Google sign-in makes no duplicate account');
  }

  console.log('— 5. Google sign-in links to an existing on-device account by email —');
  {
    const dom = makeGate({
      seed: function (w) {
        w.localStorage.setItem('rootling-accounts-v1', JSON.stringify({
          accounts: [{ id: 'acct-device', name: 'Pat', email: 'pat@example.com', salt: 's', hash: 'h', subscriptionTier: 'Free', createdAt: '2026-10-01T00:00:00.000Z' }],
          migratedTo: 'acct-device'
        }));
      }
    });
    const w = dom.window;
    await tick(120);
    w.RootlingAccounts._test.finishGoogleSignIn({ sub: 'g-999', email: 'pat@example.com', name: 'Pat Example' });
    const accts = w.RootlingAccounts.accounts();
    assert(accts.length === 1 && accts[0].id === 'acct-device', 'no new account: the Google sign-in linked to the device account');
    assert(accts[0].googleSub === 'g-999' && accts[0].hash === 'h', 'the link kept the account password and added the Google id');
  }

  console.log('— 6. On-device Create Account still works as before —');
  {
    const dom = makeGate(); const w = dom.window, d = w.document;
    await tick(120);
    clickByText(d, 'Create Account');
    await tick(40);
    d.getElementById('gate-name').value = 'Sam';
    d.getElementById('gate-email').value = 'sam@example.com';
    d.getElementById('gate-password').value = 'willow-42';
    d.getElementById('gate-hint').value = 'a tree + a number';
    clickByText(d, 'Create Account');
    await tick(200);
    const accts = w.RootlingAccounts.accounts();
    assert(accts.length === 1 && accts[0].email === 'sam@example.com', 'the account was created');
    assert(!!accts[0].hash && !!accts[0].salt && !accts[0].googleSub, 'it is a password account, not a Google one');
    assert(d.querySelector('#account-gate .gate-heading').textContent === 'Make signing in easier', 'create still lands on the easier-sign-in offers');
  }

  console.log('— 7. Two accounts never share a storage space —');
  {
    const dom = makeGate({
      seed: function (w) {
        w.localStorage.setItem('rootling-accounts-v1', JSON.stringify({
          accounts: [
            { id: 'acct-a', name: 'A', email: 'a@example.com', salt: 's', hash: 'h' },
            { id: 'acct-b', name: 'B', email: 'b@example.com', googleSub: 'g-b' }
          ],
          migratedTo: 'acct-a'
        }));
      }
    });
    const w = dom.window;
    await tick(60);
    function setSession(id) { if (id) w.localStorage.setItem('rootling-session-v1', JSON.stringify({ accountId: id })); else w.localStorage.removeItem('rootling-session-v1'); }
    setSession('acct-a');
    w.localStorage.setItem('sprout-state-v1', JSON.stringify({ who: 'A' }));
    setSession('acct-b');
    assert(w.localStorage.getItem('sprout-state-v1') === null, 'account B does not see account A\u2019s pet data');
    w.localStorage.setItem('sprout-state-v1', JSON.stringify({ who: 'B' }));
    setSession('acct-a');
    assert(JSON.parse(w.localStorage.getItem('sprout-state-v1')).who === 'A', 'account A\u2019s data is intact and separate');
    setSession('acct-b');
    assert(JSON.parse(w.localStorage.getItem('sprout-state-v1')).who === 'B', 'account B\u2019s data is intact and separate');
    assert(w.localStorage.getItem('acct:acct-a:sprout-state-v1') !== null && w.localStorage.getItem('acct:acct-b:sprout-state-v1') !== null,
      'each account\u2019s data lives under its own namespaced key');
  }

  console.log('— 8. In-app browser: refusal, Chrome guidance, no Google script —');
  {
    const dom = makeGate({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/433.0.0.0.0;]' });
    const w = dom.window, d = w.document;
    await tick(120);
    clickByText(d, 'Continue with Google');
    await tick(60);
    const gate = d.getElementById('account-gate');
    assert(gate.textContent.indexOf('Open in Chrome') !== -1, 'the refusal points to Chrome');
    const gis = Array.prototype.filter.call(d.querySelectorAll('script'), function (s) { return (s.src || '').indexOf('accounts.google.com') !== -1; });
    assert(gis.length === 0, 'no Google sign-in script loads inside the in-app browser');
    assert(w.RootlingAccounts.accounts().length === 0, 'nothing was created or shared');
  }

  console.log('— 9. Password sign-in for a Google account points at the Google button —');
  {
    const dom = makeGate({
      seed: function (w) {
        w.localStorage.setItem('rootling-accounts-v1', JSON.stringify({
          accounts: [{ id: 'acct-g', name: 'Pat', email: 'pat@example.com', googleSub: 'g-1', subscriptionTier: 'Free', createdAt: '2026-10-01T00:00:00.000Z' }],
          migratedTo: 'acct-g'
        }));
      }
    });
    const w = dom.window, d = w.document;
    await tick(120);
    clickByText(d, 'Sign In');
    await tick(40);
    assert(gateButtons(d).indexOf('Continue with Google') !== -1, 'the sign-in screen offers the Google button too');
    d.getElementById('gate-signin-email').value = 'pat@example.com';
    d.getElementById('gate-signin-password').value = 'whatever-1';
    clickByText(d, 'Sign In');
    await tick(60);
    const errs = Array.prototype.map.call(d.querySelectorAll('#account-gate .gate-error'), function (e) { return e.textContent; }).join(' ');
    assert(errs.indexOf('This account uses Google') !== -1, 'the password form says plainly that this account uses Google');
  }

  console.log('\nSPEC-GOOGLE-SIGNIN: ' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('TEST ERROR', e); process.exit(2); });
