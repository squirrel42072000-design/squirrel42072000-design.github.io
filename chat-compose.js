/* chat-compose.js — the chat bar's working parts (v21, Muse,
 * Daniel's 2026-10-18 chat order).
 *
 * The Ask card's form is a real chat bar now: a round + button, the
 * typing field (#ask-input, unchanged), and a round up-arrow send
 * button. This file wires what the bar adds, and nothing more:
 *
 *   1. The + button opens the attach menu. Every item works:
 *      - Add a photo: the device photo picker. The photo is shrunk
 *        on this device (max 512px, JPEG), shown in the chat, and
 *        kept on this device only, in the rootling-chat-photos-v1
 *        store (registered in accounts.js APP_KEYS, so account
 *        spaces, export, erase, and start-over include it, like
 *        every other store). The newest 6 photos are kept; older
 *        ones are dropped so photos can never crowd out the app's
 *        other memory. The companion answers through the assistant
 *        itself (RootlingAssistant.handle with fromUser=false, so
 *        the photo bubble is the user's turn and the reply is the
 *        pet's own words). Photos are drawn back into the chat on
 *        the next visit — they are never silently lost.
 *      - Park a thought / Start a focus time / Breathe with me:
 *        these run the assistant's own intents, word for word the
 *        phrases its chips and cards already send.
 *   2. The Talk card (#chat-card) starts folded, with the same
 *      Open/Close fold the other secondary cards use. The fold list
 *      lives in app.js (Computer's lane), so the fold contract is
 *      mirrored here, exactly: heading stays up, a .fold-toggle
 *      button is added, children the fold hides are tagged
 *      data-fold-hidden and only those are restored on open.
 *
 * Everything is guarded: if any piece is missing, the rest of the
 * app is untouched. No network, ever — photos never leave the
 * device, like all Rootling data. */
(function () {
  'use strict';

  var PHOTO_KEY = 'rootling-chat-photos-v1';
  var MAX_PHOTOS = 6;

  function $(id) { return document.getElementById(id); }

  /* ---------------- photos: store ---------------- */

  function loadPhotos() {
    try {
      var v = JSON.parse(localStorage.getItem(PHOTO_KEY) || '[]');
      return Object.prototype.toString.call(v) === '[object Array]' ? v : [];
    } catch (e) { return []; }
  }

  function savePhotos(list) {
    var keep = list.slice(-MAX_PHOTOS);
    try { localStorage.setItem(PHOTO_KEY, JSON.stringify(keep)); }
    catch (e) {
      /* Storage nearly full: keep only the newest 3 and try again.
       * If it still fails, the photo stays in this visit's chat and
       * nothing else is harmed. */
      try { localStorage.setItem(PHOTO_KEY, JSON.stringify(keep.slice(-3))); } catch (e2) { /* in-memory only */ }
    }
  }

  /* ---------------- photos: chat bubbles ---------------- */

  function photoBubble(dataUrl) {
    var log = $('ask-log');
    if (!log || !dataUrl) return;
    var row = document.createElement('div');
    row.className = 'ask-msg ask-user';
    var cap = document.createElement('p');
    cap.textContent = 'You shared a photo';
    var img = document.createElement('img');
    img.className = 'ask-photo-img';
    img.src = dataUrl;
    img.alt = 'A photo you shared with your companion';
    img.loading = 'lazy';
    row.appendChild(cap);
    row.appendChild(img);
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
  }

  function replayPhotos() {
    var list = loadPhotos();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].img) photoBubble(list[i].img);
    }
  }

  /* Shrink a picked photo on-device before it is kept. */
  function downscale(file, done) {
    var url = null;
    try {
      if (!window.URL || !URL.createObjectURL || typeof Image === 'undefined') { done(null); return; }
      url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var max = 512;
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          if (!w || !h) { if (url) URL.revokeObjectURL(url); done(null); return; }
          var scale = Math.min(1, max / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale));
          var ch = Math.max(1, Math.round(h * scale));
          var c = document.createElement('canvas');
          c.width = cw; c.height = ch;
          var ctx = c.getContext && c.getContext('2d');
          if (!ctx) { if (url) URL.revokeObjectURL(url); done(null); return; }
          ctx.drawImage(img, 0, 0, cw, ch);
          if (url) URL.revokeObjectURL(url);
          done(c.toDataURL('image/jpeg', 0.72));
        } catch (e) { if (url) URL.revokeObjectURL(url); done(null); }
      };
      img.onerror = function () { if (url) URL.revokeObjectURL(url); done(null); };
      img.src = url;
    } catch (e) { if (url) { try { URL.revokeObjectURL(url); } catch (e2) { /* ignore */ } } done(null); }
  }

  function onPhotoPicked(file) {
    if (!file) return;
    downscale(file, function (dataUrl) {
      if (!dataUrl) {
        /* The photo could not be read. Say so in the chat, kindly,
         * through the assistant's own voice. */
        if (window.RootlingAssistant) RootlingAssistant.handle('I tried to share a photo, but it did not work', false);
        return;
      }
      var list = loadPhotos();
      list.push({ img: dataUrl, at: Date.now() });
      savePhotos(list);
      photoBubble(dataUrl);
      /* Keep the photo in the assistant's chat history too, then let
       * the companion answer. The reply's save keeps both. */
      try {
        var st = window.RootlingAssistant && RootlingAssistant.getStore && RootlingAssistant.getStore();
        if (st && st.history) {
          st.history.push({ who: 'you', text: 'Shared a photo', img: dataUrl, at: Date.now() });
          if (st.history.length > 40) st.history = st.history.slice(-40);
        }
      } catch (e) { /* history is a bonus; the photo store is the record */ }
      if (window.RootlingAssistant) RootlingAssistant.handle('I shared a photo with you', false);
    });
  }

  /* ---------------- the + attach menu ---------------- */

  var QUICK = {
    park: 'Park a thought',
    focus: 'Focus with me for 15 minutes',
    breathe: 'Breathe with me'
  };

  function setMenu(open) {
    var menu = $('ask-attach-menu');
    var btn = $('ask-attach-btn');
    if (!menu || !btn) return;
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function wireAttach() {
    var btn = $('ask-attach-btn');
    var menu = $('ask-attach-menu');
    var file = $('ask-photo-input');
    if (!btn || !menu) return;
    btn.addEventListener('click', function () { setMenu(menu.hidden); });
    document.addEventListener('click', function (ev) {
      if (menu.hidden) return;
      if (menu.contains(ev.target) || btn.contains(ev.target)) return;
      setMenu(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') setMenu(false);
    });
    menu.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== menu && !t.getAttribute('data-attach') && t.id !== 'ask-photo-btn') t = t.parentNode;
      if (!t || t === menu) return;
      setMenu(false);
      if (t.id === 'ask-photo-btn') { if (file) file.click(); return; }
      var phrase = QUICK[t.getAttribute('data-attach')];
      if (phrase && window.RootlingAssistant) RootlingAssistant.handle(phrase);
    });
    if (file) file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      file.value = '';
      onPhotoPicked(f);
    });
  }

  /* ---------------- the Talk card fold ----------------
   * Mirrors the fold contract in app.js (see "Collapsible secondary
   * cards" there) for the one card that list does not carry. If the
   * core fold ever adopts chat-card, delete this section — the DOM
   * it leaves behind (button, data-folded, data-fold-hidden) is the
   * same shape the core fold makes. */

  function headingHost(card) {
    var kids = card.children;
    for (var i = 0; i < kids.length; i++) {
      var t = kids[i].tagName;
      if (t === 'H2' || t === 'H3' || t === 'H4') return kids[i];
      if (kids[i].querySelector && kids[i].querySelector('h2, h3, h4')) return kids[i];
    }
    return kids.length ? kids[0] : null;
  }

  function applyChatFold(card, toggle) {
    var host = headingHost(card);
    var folded = card.getAttribute('data-folded') === '1';
    for (var i = 0; i < card.children.length; i++) {
      var kid = card.children[i];
      if (kid === host || kid === toggle) continue;
      if (folded) {
        if (!kid.hidden) { kid.hidden = true; kid.setAttribute('data-fold-hidden', '1'); }
      } else if (kid.getAttribute('data-fold-hidden') === '1') {
        kid.hidden = false;
        kid.removeAttribute('data-fold-hidden');
      }
    }
    toggle.textContent = folded ? '▸ Open' : '▾ Close';
    toggle.setAttribute('aria-expanded', folded ? 'false' : 'true');
  }

  function foldChatCard() {
    var card = $('chat-card');
    if (!card) return;
    var host = headingHost(card);
    if (!host) return;
    var toggle = null;
    for (var i = 0; i < card.children.length; i++) {
      if (card.children[i].classList && card.children[i].classList.contains('fold-toggle')) { toggle = card.children[i]; break; }
    }
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'btn btn-ghost fold-toggle';
      toggle.setAttribute('aria-controls', card.id);
      toggle.addEventListener('click', function () {
        card.setAttribute('data-folded', card.getAttribute('data-folded') === '1' ? '0' : '1');
        applyChatFold(card, toggle);
      });
      if (host.nextSibling) card.insertBefore(toggle, host.nextSibling);
      else card.appendChild(toggle);
      if (card.getAttribute('data-folded') === null) card.setAttribute('data-folded', '1');
    }
    applyChatFold(card, toggle);
  }

  /* ---------------- init ---------------- */

  function init() {
    try { wireAttach(); } catch (e) { /* the bar still sends without the menu */ }
    try { replayPhotos(); } catch (e) { /* photos are a bonus, never a blocker */ }
    try { foldChatCard(); } catch (e) { /* the Talk card stays open, as before */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
