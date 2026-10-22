/* Tend persistence for the Rootling site (GitHub Pages).
 * Lives at tend/persist.js. Loaded before tend/app.js.
 *
 * - Saves Tend progress on this device under 'rootling-tend-v1', inside the
 *   same per-account space Rootling uses (acct:<id>: / guest:), so sign-out,
 *   start-over, and delete-my-data cover it (key is registered in
 *   accounts.js APP_KEYS and app.js MODULE_STORE_KEYS / ALL_KEYS / AREA_KEYS).
 * - Reads (never writes) the user's Rootling pet: name, painted portrait, and
 *   the support styles and topics the USER picked. It does not read
 *   learned/inferred support scores, so Tend never guesses a label.
 * - XP earned in Tend waits in state.xpOutbox; ../tend-bridge.js hands it to
 *   RootlingApp.addExperience the next time Rootling opens (daily cap applies).
 */
(function () {
  'use strict';
  var KEY = 'rootling-tend-v1';
  var ACCOUNTS_KEY = 'rootling-accounts-v1', SESSION_KEY = 'rootling-session-v1';
  function raw(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function json(k) { try { return JSON.parse(raw(k) || 'null'); } catch (e) { return null; } }
  /* Same rule as accounts.js activePrefix(). */
  function prefix() {
    var a = json(ACCOUNTS_KEY), s = json(SESSION_KEY);
    var hasAccounts = a && Array.isArray(a.accounts) && a.accounts.length;
    var session = s && s.accountId ? s : null;
    if (!hasAccounts && !session) return '';
    if (session) return 'acct:' + session.accountId + ':';
    return 'guest:';
  }
  function slugOf(species) { return String(species || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }

  window.TendPersist = {
    load: function () { return json(prefix() + KEY); },
    save: function (state) {
      try { window.localStorage.setItem(prefix() + KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked: keep playing in memory */ }
    },
    rootling: function () {
      var st = json(prefix() + 'sprout-state-v1');
      if (!st || !st.petName) return null;
      var needs = [];
      function add(id) { if (id && typeof id === 'string' && needs.indexOf(id) === -1) needs.push(id); }
      if (Array.isArray(st.profiles)) st.profiles.forEach(add); else add(st.profile);
      if (Array.isArray(st.topics)) st.topics.forEach(add);
      var slug = slugOf(st.species);
      return {
        petName: String(st.petName).slice(0, 24),
        species: st.species || '',
        portrait: slug ? '../assets/pets/' + slug + '.webp' : '',
        needs: needs,
        home: '../'
      };
    }
  };
})();
