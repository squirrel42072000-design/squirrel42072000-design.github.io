/* Tend bridge (v23, Computer). Tend lives at tend/ as its own page.
 * XP earned there waits in the 'rootling-tend-v1' store (state.xpOutbox).
 * When Rootling opens or comes back into view, this hands it to the
 * pet through RootlingApp.addExperience — the same door fitness and mood
 * care use, so the 30-bonus-points-a-day cap applies. Points past the
 * cap still count inside Tend; they are not carried over.
 * The key is registered in accounts.js APP_KEYS, so this read is inside
 * the signed-in person's own space. */
(function () {
  'use strict';
  var KEY = 'rootling-tend-v1';
  function deliver() {
    var api = window.RootlingApp;
    if (!api || typeof api.addExperience !== 'function') return null;
    var raw = null, st = null;
    try { raw = window.localStorage.getItem(KEY); st = raw ? JSON.parse(raw) : null; } catch (e) { return null; }
    if (!st) return null;
    var n = Math.max(0, Math.round(Number(st.xpOutbox) || 0));
    if (!n) return null;
    var res = api.addExperience(n, 'Tend games') || {};
    if (!res.added && !res.capped) return res; /* no pet yet: keep it for later */
    st.xpOutbox = 0;
    try { window.localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* try again next visit */ }
    return res;
  }
  window.addEventListener('load', function () { setTimeout(deliver, 800); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) deliver(); });
  window.RootlingTend = { deliver: deliver };
})();
