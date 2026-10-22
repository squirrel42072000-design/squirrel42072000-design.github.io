/* install.js — Rootling installer (v25, Daniel 2026-10-22).
 *
 * The signed Rootling.apk is hosted on this site itself, so the
 * installer link never changes: ./Rootling.apk (the service worker
 * never caches it — see sw.js). Two calm places offer it, each in
 * the form that fits the visitor's own phone:
 *
 *   - the adoption (first-run) screen, above the consent wizard,
 *     so it is reachable without adopting: on Android a button
 *     labelled "Android Direct Install"; on iPhone/iPad, plain
 *     step-by-step Safari home-screen steps (an app file is of no
 *     use there, so it is never offered);
 *   - a one-time card on Home for people who already have a pet:
 *     inline in the page, never a pop-up (the break-reminder
 *     pattern). One tap dismisses it for good. The dismissal is
 *     stored in the existing games store (rootling-games-v1) —
 *     no new store was made for this.
 *
 * Running as an installed app (display-mode: standalone) hides
 * both: you cannot install what is already installed.
 *
 * Four-criteria gate: (1) it helps — one tap puts the person's own
 * app on their own phone; (2) nothing is lost either way — the web
 * app keeps working exactly as before; (3) the pet is not involved
 * and never reacts; (4) no judgment copy — plain words say what
 * happens next, including that Android asks once to allow installs.
 */
(function (root) {
  'use strict';
  var APK_URL = './Rootling.apk';
  var GAMES_KEY = 'rootling-games-v1';

  function platform() {
    var ua = '';
    try { ua = (root.navigator && root.navigator.userAgent) || ''; } catch (e) { ua = ''; }
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    try { if (root.navigator.platform === 'MacIntel' && root.navigator.maxTouchPoints > 1) return 'ios'; } catch (e) { /* not iOS */ }
    return 'other';
  }
  function isStandalone() {
    try { if (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches) return true; } catch (e) { /* ignore */ }
    try { if (root.navigator && root.navigator.standalone === true) return true; } catch (e) { /* ignore */ }
    return false;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function androidBlock() {
    var box = el('div', '');
    var a = el('a', 'btn btn-primary install-app-btn', 'Android Direct Install');
    a.setAttribute('href', APK_URL);
    box.appendChild(a);
    box.appendChild(el('p', 'fineprint', 'What happens: the app file comes to your phone. Your phone will ask if it can install apps this way. Say yes, just this once. Then open the file and tap Install.'));
    return box;
  }
  function iosBlock() {
    var box = el('div', '');
    box.appendChild(el('p', 'q', 'On iPhone or iPad, put Rootling on your home screen:'));
    var ol = el('ol', 'games-steps');
    ['Open Rootling in the Safari app.', 'Tap the Share button.', 'Tap \u201CAdd to Home Screen.\u201D', 'Tap \u201CAdd.\u201D'].forEach(function (s) {
      ol.appendChild(el('li', '', s));
    });
    box.appendChild(ol);
    box.appendChild(el('p', 'q', 'Rootling will sit on your home screen, like an app.'));
    return box;
  }
  function otherBlock() {
    return el('p', 'q', 'On a phone, open this page to put Rootling on the home screen. On an Android phone, you can install the app file from here too.');
  }
  function block() {
    var p = platform();
    if (p === 'android') return androidBlock();
    if (p === 'ios') return iosBlock();
    return otherBlock();
  }

  /* The dismissal lives in the games store (an existing store).
   * Read-modify-write, preserving every field the games own. */
  function readGames() {
    try {
      var d = JSON.parse(localStorage.getItem(GAMES_KEY) || 'null');
      if (d && typeof d === 'object') return d;
    } catch (e) { /* fall through */ }
    return null;
  }
  function dismissed() {
    var d = readGames();
    return !!(d && d.installCard === 'dismissed');
  }
  function dismiss() {
    try {
      var d = readGames() || { v: 1, garden: { flowers: 0 }, plays: {}, ledger: {} };
      d.installCard = 'dismissed';
      localStorage.setItem(GAMES_KEY, JSON.stringify(d));
    } catch (e) { /* the card simply may show again next visit */ }
  }
  function hasPet() {
    try {
      var st = root.RootlingApp && root.RootlingApp.getState ? root.RootlingApp.getState() : null;
      if (st && st.petName) return true;
    } catch (e) { /* fall through */ }
    var mv = document.getElementById('main-view');
    var av = document.getElementById('adopt-view');
    return !!(mv && av && !mv.hidden && av.hidden);
  }

  var cardDone = false;
  function maybeShowCard() {
    if (cardDone || isStandalone() || dismissed() || !hasPet()) return;
    var card = document.getElementById('install-prompt-card');
    var body = document.getElementById('install-prompt-body');
    if (!card || !body) return;
    cardDone = true;
    body.textContent = '';
    body.appendChild(block());
    card.hidden = false;
    var btn = document.getElementById('install-prompt-dismiss');
    if (btn) btn.addEventListener('click', function () { dismiss(); card.hidden = true; });
  }
  function boot() {
    if (isStandalone()) return;
    var entry = document.getElementById('install-entry');
    if (entry) {
      var wrap = el('div', 'install-block');
      wrap.appendChild(el('p', 'q', 'Want Rootling as an app on this phone? You can do that now, or after you adopt — your choice.'));
      wrap.appendChild(block());
      entry.appendChild(wrap);
    }
    maybeShowCard();
    /* Adoption finishes in-page; re-check when Home is opened. */
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-nav-view="home"]') : null;
      if (t) setTimeout(maybeShowCard, 80);
    });
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (e) { /* the installer is a bonus; never break boot */ }

  root.RootlingInstall = {
    apkUrl: APK_URL,
    platform: platform,
    standalone: isStandalone,
    dismissed: dismissed
  };
})(typeof window !== 'undefined' ? window : globalThis);
