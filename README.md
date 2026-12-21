# squirrel42072000-design.github.io

> Built by two AI builders, Muse (user experience) and Perplexity Computer (abilities and skills), for Daniel. Read [TEAM.md](TEAM.md) and run `node tools/check.js` before every push.
Rootling — a cozy self-care pet progressive web app




## v29 — Weekly update: every 988 door in one plain card (2026-12-21, Muse)

Daniel's standing weekly-update order, built on the still-open v28 branch (PR #15) so nothing regresses. From the Dec 19 nightly (Theme 12, safety signposting), three small gate-PASS items in one card:

- **P1 Every 988 door.** The Safety view now names, in one plain card: call 988, text 988, Español text AYUDA, ASL dial 988 on a videophone, free interpreters in more than 240 languages, and veterans press 1 (SAMHSA 988 FAQ). Call/text are real tel:/sms: links; no web links, so it works offline.
- **P4 Body emergency first.** Chest pain, hard breathing, or someone in danger: call 911 — stated before the check-in and before any grounding or breathing tool. No symptom questions, no triage.
- **P5 Text-911 caveat attached.** "Texting 911 works in some places, not all. Call if you can…" (FCC). No location check, no detection.

Static shell text only: no account, network, or new stored data; saved state untouched. CACHE_VERSION **rootling-v29** (cache pins in spec-boot-recovery + spec-return-win updated v28→v29, flagged).

Tests: `node tools/check.js` PASSED. New `tests/spec-safety-doors.js` 24/0. Battery green: qa-safety 267/0 (gen-creature.py copied in for the run, removed again), return-win 26/0, boot-recovery 30/0, layout 72/0, exec 84/0, memory 58/0, games 72/0, games-needs 31/0, games-phase1 62/0, connect 18/0, connect-explain 12/0, google-signin 54/0, playground 58/0, tester-box 12/0, install 28/0, startover + state-cluster ALL PASS, test-clock ok.

## v28 — Weekly update: return is the win + keeping-going note (2026-12-14, Muse)

Daniel's standing weekly-update order (Dec 14, 2026), built from the Dec 14 nightly shortlist (Theme 7, rotation 5 — habit formation, non-punitive tracking). Two small, finished, user-visible changes, plus a base repair:

- **Return is the win (shortlist P1).** The rest-day note on the pet card now leads with the return itself — "Welcome back. Coming back is the win…" — keeps the cumulative total ("Your total days of care are all still here"), and names the first small step ("any one check-in below"). Gap length is never stated, there is no missed-day count, and "catch up" appears only inside a negation. Both forms (plant + animal) updated; no exclamation points, per the pet-line guardrail.
- **Keeping going, in plain words (shortlist P6).** A short note under the pet stats: keeping going is different from starting; it runs on the same small step, in the same place, and on coming back after rest days — not on trying harder. Rootling holds the total, does not run a habit programme, and promises no habit by any date.
- **Base repair (found this run).** The v27 boot-recovery branch was built from a pre-v26 copy of index.html, so it failed `tools/check.js` (config.js load order + the v26-deleted Google console-setup path was back). v28 is v26 main + v27 boot recovery reconciled (setup path stays deleted, config.js loads first) + the two changes above. CACHE_VERSION **rootling-v28**.

Tests: `node tools/check.js` PASSED. New suite `tests/spec-return-win.js` 26/0 (copy pins for both forms, maintenance-note pins, and a DOM return-after-gap boot: note visible, total preserved at 2, no boot errors). Battery: boot-recovery 30/0 (cache pin updated v27→v28, flagged), layout 72/0, games 72/0, games-needs 31/0, games-phase1 62/0, exec 84/0, memory 58/0, connect 18/0, connect-explain 12/0, google-signin 54/0, playground-integration 58/0, tester-box 12/0, install 28/0, startover + state-cluster ALL PASS, test-clock ok. qa-safety still stops at the missing local-only tests/gen-creature.py — identical on clean main, pre-existing.

## v27 — Boot recovery: the app can no longer start to a blank page (2026-10-22, Muse)

Daniel reported that right after v25 went live, pull-to-refresh and leaving/returning to the app both landed on a blank page — the static header (title, Pause, Help) over an empty body — while Pause itself still worked. Cache: v26 is reserved by the in-flight sign-in build, so per TEAM.md rule 3 this fix takes **rootling-v27**.

Why a blank page was possible at all: index.html ships with every top-level view `hidden`, and app.js `render()` is the only code that shows one. `init()` ran `bind()` (~2,900 lines of sequential control binding) and the learning bookkeeping BEFORE the first `render()` — any exception in that span (a control missing from a half-updated cached page, a device storage fault) aborted init and left the header over nothing. Pause still worked because it is bound at the very top of `bind()`. The fix makes that failure mode impossible at three layers, with no behavior change on a healthy boot:

- **app.js — isolated boot steps + fault-tolerant first render.** `bind()` and the bookkeeping each run in their own try; the first render goes through `safeRender()`. Any fault flags `bootRecovery()`: the right view (adopt or main + tab bar) is forced visible and the plain recovery card shows. A **resume check** (`visibilitychange`) re-renders if the app ever comes back to the foreground with every view hidden (never while paused, never over the open privacy page). An early design rendered twice at boot; the exec suite caught that the extra render tripped the gentle-help-offer switch counter, so the healthy path keeps exactly the old single render.
- **index.html — a recovery card + an inline watchdog.** `#boot-recovery` ("Rootling is having trouble starting / Your pet and your notes are still saved on this device. / Tap to reload") is shown by app.js recovery, or — if the app cannot start at all — by a tiny inline watchdog that checks a few seconds after load whether any view is showing (it stays quiet while the account gate is up: the body carries `account-locked` then). The button reloads the page. Grade 3–5 words, no blame.
- **sw.js — an update can no longer be stranded by one file.** Install caches the shell files one by one instead of `cache.addAll()`, whose all-or-nothing rejection (one 404, one flaky connection) could leave a phone on the old shell for good. A file that fails to precache is simply fetched from the network at run time.

Tests: `node tools/check.js` PASSED (cache rootling-v27). New regression suite `tests/spec-boot-recovery.js` (30 assertions: wiring pins, healthy boot unchanged, bind-fault and render-fault injection, watchdog alone, resume check) — it FAILS on the unfixed tree (24 failures, including the all-views-hidden blank) and passes here. Battery: games 72/0, games-needs 31/0, games-phase1 62/0, install 28/0, exec 84/0, layout 72/0, memory 58/0, connect 18/0, connect-explain 12/0, playground-integration 58/0, tester-box 12/0, startover + state-cluster ALL PASS, test-clock ok; jsdom lifecycle pass (v24 boot → adopt → tabs → pause/resume → state carried → reload + visibility cycle) with zero errors. qa-safety still stops at the missing local-only tests/gen-creature.py, identical on clean main.

## v26 — Continue with Google: a 2-click sign-in for everyone (2026-10-22, Muse, Daniel's direct order)

Daniel clicked "Connect Google" as a user and was dumped into the Google Cloud console — the app shipped with an empty `googleClientId`, so the Ask helper fell back to a developer setup walkthrough (console steps, an "Open Google Cloud console" button, a paste-an-ID field in Settings, and the same steps printed in `index.html`). Daniel's order: "a simple 2 click connect for the user, any user that wants to create an account."

- **config.js now carries the app's real public Client ID** ("Rootling Web", project rootling-companion; a Client ID is public by design, not a secret). config.js loads before accounts.js so every surface can read it.
- **One button: "Continue with Google"** — first on the welcome gate and on the sign-in screen. Click 1 is the button; click 2 is the account pick in Google's own window (the same GIS token-client machinery the Ask helper already uses, identity scopes only: openid email profile). Google checks who you are; Rootling never sees a Google password. A first-time Google user gets a Rootling account made on the spot, keyed to their Google id (only name, email, photo, and the Google id are kept — in the account record, on this device). A returning user is matched by Google id; if their email matches an on-device account, the Google id links to that account and its password and data stay. The access pass lives in memory only and is never saved.
- **The console setup path is deleted, everywhere**: `googleSetupHelp()` and its console button (assistant.js), the Settings "Google OAuth Client ID" paste field, and the console fineprint in index.html. `googleClientId()` in assistant.js reads config.js only. If the ID were ever missing, the Google buttons simply would not appear and on-device accounts would carry on — no setup text exists to show. tools/check.js §4j pins the ID's presence, the button, the script order, and the absence of every setup string.
- **Guardrails kept**: sign-in stays optional; the app works fully signed out and on-device; Google sign-in is identity only — it uploads no pet data and changes no consent; the Gmail + Calendar helper keeps its own pre-connect explainer and consent (spec-connect-explain is unchanged in behavior; its harness now takes the ID from config.js instead of seeding the deleted secrets field — flagged update). On-device password, face/fingerprint, and voice sign-in are untouched; password sign-in for a Google account now says plainly "This account uses Google. Tap Continue with Google." Settings → Account shows a "Google sign-in" line for Google accounts instead of a password-reminder row for a password that does not exist.
- **Four-criteria gate**: cognitive load — helps: one button replaces a 5-step developer setup and a paste-an-ID field; two clicks total. Accessibility — helps: a real button at the gate's 56px size with a plain-words label; password, face/fingerprint, and voice paths remain for anyone who cannot or will not use Google. Privacy — helps: identity only, pass in memory, four profile fields kept on-device, no pet data moves, Gmail/Calendar consent untouched; the one new network talk is to Google, only on the user's tap, with the in-app-browser refusal kept. Emotional safety — helps: no pressure — signing in is optional, on-device use is unchanged, and the refusal and window-closed messages are plain and save nothing.
- **Owner step, flagged (no settings changed by this PR)**: for the button to work for *everyone* rather than only the Cloud project's test users, the OAuth consent screen in Daniel's Google Cloud project should be published (one switch, Daniel's). The code is identical either way. The real-browser Google round trip is also not verified here — the suites run the shipped code under jsdom with a stubbed Google window.
- **Tests**: `node tools/check.js` PASSED (incl. new §4j; after the pre-ship merge with main, v25's §4h/§4i pins pass in the same run). New `tests/spec-google-signin.js` 54/0 (config ID, gate rendering with/without the ID, setup-text absence in all shipped files, 2-click create + sign-in, no duplicates, email linking, create flow unchanged, two-account no-leak, embedded-browser refusal, Google-account password message). Full battery on the merged tree, all green: spec-games 72/0, spec-games-needs 31/0, spec-games-phase1 62/0, spec-install 28/0, spec-layout 72/0, spec-exec 84/0, spec-memory 58/0, spec-connect 18/0, spec-connect-explain 12/0, spec-playground-integration 58/0, spec-startover ALL PASS, spec-state-cluster ALL PASS, spec-tester-box 12/0, test-clock ok. qa-safety 267/0 on the merged tree (run the builders' way: tests/gen-creature.py copied in from Daniel's local app folder for the run and removed again — it is absent from the repo itself, clean main included, which is the only reason it cannot run from a bare checkout).
- **Merge note (packaging)**: main gained v25 (PR #12) after this branch forked. Resolved by merging origin/main in: README — both changelog entries kept, v26 first; sw.js — CACHE_VERSION rootling-v26, APP_SHELL keeps v25's install.js and the early config.js; tools/check.js — both pin sets kept, the v26 pins renumbered §4j (v25 holds §4h/§4i). Nothing else conflicted.
- Deleted: `googleSetupHelp()` + its console button (assistant.js), the Settings paste-ID field and its bindings (index.html / assistant.js), the console fineprint paragraph (index.html). Renamed: nothing.

## v25 — Play expansion Phase 1 + installer (2026-10-22, Muse, Daniel's orders)

Daniel's adopted Play Together expansion (spec + two addenda) and his installer order, built per PLAY-EXPANSION-PLAN.md Phase 1. Cache note: the brief said rootling-v24, but Tend took v24 on main first — per TEAM.md rule 3 this build takes the next number, **rootling-v25**.

- **Registry schema v2** (`games.js`): all twelve games now carry title, supportNeeds, intendedSkill, petRole, steps, adaptations, cautions, evidenceNotes, realWorldBridge, reviewStatus ("not clinically validated" on every record), and collections.
- **Needs-first hub**: "What would help right now?" — 11 needs, combinable, changeable, never inferred from anything. Chosen needs show plain why-lines and only change game ORDER. The connection need (and partly staying-with-one-task) honestly shows "More games for this are coming." Needs are session-only unless memory consent is on.
- **Preview step**: hub Play → preview (what it is, what it is for, how it goes, cautions, the review line) → game. `RootlingGames.open()` stays the direct way in.
- **Pet encouragement**: one suggestion in the pet's voice WITH its reason shown — built only from (a) the need the user picked, (b) games the user marked useful, (c) chosen styles/topics. One tap dismisses it for the visit.
- **Usefulness check**: after a finished round, the hub asks once per game per visit ("Was this useful?" — Yes / A little / Not for me / Not now). The mark is stored (`useful` in the games store) ONLY when memory consent is on; off = used in the moment, nothing written. No new stores anywhere in this release.
- **Six new games**: Tiny Quest Builders (step drafts from on-device templates; saving writes a real breakdown into `rootling-exec-v1`, tried-first-step marks it), Pack Our Adventure (pet mirrors the packing; a saved list becomes a routine in `rootling-well-v1`), Cozy Habitat (looks preview in the game room only; a real change needs the explicit tap, goes through the app's own Settings controls, announces "One thing changed here: …", and undoes in one tap; the comfort plan is stored in the well store), Next-Step Adventure (v1: now/next/after cards + the user's own fallback line, saved with the routines — the full Change Card is NOT folded in; Daniel's open call), Here Together (Grounding Hunt in the real room, words-only way included, "This feels worse" always present and stops at once with the support page one tap away), Spark Garden (plant a tiny kind action; tried OR rested grows a flower in the SAME bed as The Gentle Garden; not-today keeps the seed waiting). Every new game: pet present, "Back to Rootling", Pause/Skip/Stop, calm-motion safe, keyboard + screen-reader paths.
- **Shelves, mirrored form only** (plan §6): when the user has chosen "Things you live with" topics, the hub shows shelves in the user's own topic words plus "All games". Play never asks for a condition.
- **Rewards (addendum 2)**: the 5-points-per-round receipt ledger now covers every new game. Pet ITEMS for effort-defined exceptional play (Tiny Flag, Explorer Map, Cloud Charm, Path Lantern, Leaf Charm, Star Clip, Rainbow Ribbon) — permanent keepsakes. ART GAP, logged honestly: no pet-item artwork exists yet, so items ship with the app's emoji keepsake convention; the item system is complete and art can drop in later. BADGES (First Play, Quest Maker, Comfort Planner, Real-World Try, Six New Games) are keepsakes that can turn in for 5 points exactly once (receipt `badge-turnin:<id>`). Battle use is shown as "coming later" — no battle mode was built.
- **Installer** (Daniel's order, after the games were live): the signed `Rootling.apk` (4,026,470 bytes, SHA-256 a4aab828672effab10c2c485921734b5314a3734d70e9af9b7fc54012bc7a9ea) is hosted at the repo root — the stable link is https://squirrel42072000-design.github.io/Rootling.apk. The service worker never caches it (`.apk` requests fall through to the network; pinned in check.js §4i). New `install.js`: on the adoption screen, above the consent wizard so it is reachable without adopting — Android gets a button labelled **"Android Direct Install"** with plain words about the one-time allow-installs ask; iPhone/iPad get the Safari steps (open in Safari → Share → "Add to Home Screen" → "Add") and are never offered the file. Existing users get the same offer as a one-time inline card on Home (never a pop-up); one tap dismisses it for good (flag stored in the existing games store — no new store), and running as an installed app (display-mode: standalone) suppresses both offers. Four-criteria gate for the installer: helps (one tap to the user's own app) · nothing is lost either way · the pet is not involved · plain words only, no judgment.
- **Shared-file hooks**: `install.js` loaded in index.html + APP_SHELL; `#install-entry` block in the adoption view; `#install-prompt-card` section on Home + its one-line VIEW_OF_ID mapping in app.js; `Rootling.apk` at the root; sw.js CACHE_VERSION → rootling-v25; check.js §4h/§4i pins; tests/spec-games.js needs + phase1 suites; tests/spec-install.js. Tend was NOT touched.
- **FLAGGED PIN UPDATES**: tests/spec-games.js — `RootlingGames.games.length` 6 → 12 and the hub card count 6 → 12 (the registry and hub now honestly hold twelve games; every other v21 pin unchanged).

TESTS + GATES:
- `node tools/check.js` → PASSED (incl. new §4h Phase-1 pins and §4i installer pins; cache rootling-v25).
- Full battery: spec-games 72/0 · spec-games-needs 31/0 (new) · spec-games-phase1 62/0 (new) · spec-install 28/0 (new) · qa-safety 267/0 · spec-layout 72/0 · spec-exec 84/0 · spec-memory 58/0 · spec-connect 18/0 · spec-connect-explain 12/0 · spec-playground-integration 58/0 · spec-startover ALL PASS · spec-state-cluster ALL PASS · spec-tester-box 12/0 · test-clock ok.
- NOT verified here: real-browser behavior (the suites run the shipped code under jsdom) and the live post-merge sweep — sw.js shows rootling-v25, /Rootling.apk returns 200 at 4,026,470 bytes, /games.js carries the six new ids, the live hub shows "What would help right now?", one new game played end-to-end on live, XP +5 once. That sweep is listed in the PR for after Daniel's merge.

## v24 — Tend: care, focus, and calm games (2026-10-22, Computer, Daniel's request)

Daniel asked for a pet companion mini-game for ADHD and autism support, installed on the site, plus games for anxiety, depression, and COPD. The pet earns XP for playing and suggests the games most likely to help. Great play earns rare items. Badges can be turned in for XP now, or saved for Adventures (coming soon).

- **New page `tend/`** (plain HTML/CSS/JS, no build step): Daily care (routine steps shown as pet care: Pet / Both / Real wording, editable), Focus nap (2–25 min body-double timer, partial credit, optional "shape only" timer, gentle halfway check-in), Pebble path (big task → small steps by energy level, one-at-a-time view, "still too big" split, "nap on this"), Calm corner (body check, breathe-with-pet 4·4 / box / 4·7·8, brown/pink/airy noise generated on device, low-stim view, dim, 5·4·3·2·1 grounding).
- **Games**: Worry sorter and Leaves on a stream (worry), Glimmer garden and Tiny quest (low mood, behavioral activation), Dandelion puff (pursed-lip breathing 2-in / 4-out, no breath holds, optional hold button or on-device microphone that rewards a long gentle breath out) and Paced stroll (walk/rest rounds, breathlessness 0–10 words + talk test, longer rest when needed, stop and 911 signs shown). Adventures is a "coming soon" card.
- **Rewards**: every finished game, routine, focus nap, or path gives XP + seeds + a badge. "Shining" (steady effort, never speed) gives that game's rare wardrobe item the first time, then a shiny badge. Badges turn in for 5 XP (shiny 12) or are saved for Adventures.
- **Suggestions**: the pet suggests games from what the user chose (Tend's "What do you want help with?" and Rootling's own picked support styles and topics), today's body check, and "Did this help?" answers. It never reads learned or inferred support scores and never names a condition.
- **Rootling link-up**: Tend shows the user's own pet name and painted portrait. `tend/persist.js` saves to the new `rootling-tend-v1` store inside the person's account space. New `tend-bridge.js` hands Tend XP to `RootlingApp.addExperience(points, 'Tend games')` when Rootling opens (the 30-a-day bonus cap applies).
- **Shared-file hooks**: `#tend-card` on Activities (`index.html`, `VIEW_OF_ID`), `rootling-tend-v1` in accounts.js APP_KEYS and app.js MODULE_STORE_KEYS / ALL_KEYS / AREA_KEYS ("Delete Tend …"), `tools/check.js` STORE_KEYS, `sw.js` CACHE_VERSION → `rootling-v24` with the Tend files and `tend-bridge.js` in APP_SHELL (network-first, works offline).
- **Guardrails**: crisis words typed in any Tend box open a 988 card (call, text, chat; 911 if in danger); breathing games show stop/911 signs; no exclamation points in pet lines; the pet never gets sick or sad; data stays on the device.
- Deleted: nothing. Renamed: nothing. No Muse-lane logic changed (only the store-key and view-map hooks TEAM.md allows).
## v23 — Calm games: play with your pet (2026-10-22, Muse, Daniel's games order)

Daniel's order (2026-10-22): add a Play section — games you play
WITH your pet, themed to help the user cope with whatever they
picked in their support styles (focus, calm, grounding, low days,
breathing). His roadmap and starter code are the design core;
the app research laws govern where they conflicted (logged in
GAMES-DESIGN.md §5: no condition labels on cards, no alert()
pop-ups, no scores, no fail states).

- **New:** `games.js` — a "Play with your pet" hub (`#games-card`,
  Activities tab) with six calm games: Breathing Balloon
  (press-and-hold 4s in / release 6s out, plus a hands-free
  pet-led cycle), The Grounding Hunt (find soft things, no wrong
  taps), Sorting Stones (tap-to-sort, stones wait — never lost),
  Pattern Maker (the pattern stays on screen; Done celebrates a
  match and keeps a different row as pretty), The Gentle Garden
  (one tap, one flower, flowers stay forever), Pinwheel Breath
  (hold to blow, a soft blow is a hold of 1.5s+, the wheel stops
  when you let go). The real pet painting is present in every
  game; every game has a prominent "Back to Rootling" button.
- **Featuring, not labeling:** the hub reads the user's own
  chosen support style(s) and topics and moves matching games
  first with a "Picked for you" chip. Every game stays visible
  to everyone; no card names a condition.
- **Rewards:** a finished round pays 5 growth points through
  `RootlingApp.addExperience`, once per round, guarded by a
  receipt ledger in the new on-device store `rootling-games-v1`
  (registered in `accounts.js` APP_KEYS and in app.js
  MODULE_STORE_KEYS / ALL_KEYS / AREA_KEYS — delete-my-data and
  per-area delete cover it). Nothing is ever taken back.
- **Safety copy** rides in both breathing games ("This is a calm
  game. It is not breathing therapy." + the 911 line). Grounding
  Hunt ships visual-only — the app promises "Rootling has no
  sound"; tap sounds are Daniel's call, not smuggled in.
- **Checks:** `node tools/check.js` passes (new §4g calm-games
  pins). Repo battery green: spec-games 72/0, qa-safety 259/0,
  spec-layout 72/0, spec-exec 84/0, spec-memory 58/0,
  spec-connect 18/0, spec-connect-explain 12/0,
  spec-playground-integration 58/0, spec-startover ALL PASS,
  spec-state-cluster ALL PASS, spec-tester-box 12/0, test-clock
  ok. The DEPLOY.md overlay suites (dom-smoke, notify-smoke,
  a11y, accounts, collection, privacy, social, time, ux, v14,
  v15, wellbeing) match the unported v22 base result-for-result
  — zero port regressions (the traits/v11/v12 failures are
  pre-existing v20-suite/v22-tree skew, identical on the base).
- **Browser QA (headless Chromium, seeded account):** hub fluid
  with no horizontal scroll at 360/375/390/412/430 CSS px, all
  buttons ≥44px; all six games tapped through at 412 with the
  pet rendered in each; Balloon and Pinwheel driven with real
  press-and-hold/release; XP verified 200→205 after one round,
  still 205 after reload, 210 after a new round; featuring
  verified with a focus-style seed. 62 checks, 0 failures.
- CACHE_VERSION → `rootling-v23`. Deleted: nothing. Renamed:
  nothing.

## v22 — The background hugs the content (2026-10-18, Muse, Daniel's dead-space order)

Daniel, on his phone (Settings tab): "Way too much dead space here.
Shrink the background so it looks normal." Below the last card, a
slab of empty cream background stretched all the way down to the
tab bar.

- **Root cause:** the app shell stretched to the full screen no
  matter how little a screen held. `main` was `flex:1 1 auto` in a
  `min-height:100dvh` body and `#main-view` was `flex:1 1 auto`
  inside it, so the gradient column and the tab region always
  filled the display height; a screen whose content ended early
  left the rest as empty background. Measured before the fix: the
  same short screen at two viewport heights grew its in-panel void
  from 96px to 342px — the panel grew with the screen, the content
  did not.
- **Fix (styles.css only):** the shell is now content-sized.
  `body` gets an exact `height:100dvh` (the min-height lines stay),
  and `main` / `#main-view` are `flex:0 1 auto` — they wrap their
  content and may shrink, never stretch. A long tab still scrolls
  inside its own region only (the `max-height:calc(100dvh - 64px)`
  cap and the 96px bottom padding that keeps the last card clear
  of the fixed tab bar are unchanged), and the fixed tab bar,
  colors, cards, and order are untouched. The v21 chat bar is
  untouched and re-verified end to end.
- **Checked:** check.js passes; qa-safety and the layout suite
  pass; headless Chromium at 360/390/412px on all five tabs —
  no horizontal overflow, the panel ends with the content on a
  short screen, long tabs scroll internally with the footer
  reachable, and the chat flow (type → ↑ → pet reply; + → photo
  attach) works as in v21.

## v21 — A real chat bar, and no more sideways page (2026-10-18, Muse, Daniel's chat order)

Daniel, on his phone: the build "looks bad" and the chat boxes must
work "like yours" — an up arrow to send what you type, and a plus to
add things. His screenshots also showed the whole page wider than
his phone: text clipped at both edges, the page panning sideways.

- **The Ask card is a chat bar now.** A round **+** button, the
  typing field, and a round **↑** send button (Enter still sends,
  and the keyboard's Send key works too). The + opens a menu where
  every item works: **Add a photo** — the photo is shrunk on the
  device (512px, JPEG), shows in the chat, and is kept on this
  device only, newest 6, in the new `rootling-chat-photos-v1`
  store (registered in accounts.js, so account spaces, export,
  erase, and start-over include it). Saved photos are drawn back
  into the chat on the next visit. **Park a thought**, **Start a
  focus time**, and **Breathe with me** run the assistant's own
  intents, word for word. The companion answers through the same
  on-device assistant as before — a shared photo gets a normal
  reply in the pet's own words. The mic and voice buttons stay
  under the bar, labeled as always. The new wiring is
  `chat-compose.js`, which works with assistant.js and does not
  replace it.
- **The Talk card starts folded**, with an Open/Close button and
  the same fold rules as the other folded cards (mirrored in
  chat-compose.js, because the fold list lives in app.js), and its
  lines are soft bubbles now. Nothing was deleted. A small CSS fix
  came with it: a child a fold hid now stays hidden even when it
  has its own flex display.
- **The sideways page is fixed at the root.** Flex rows that could
  not shrink or wrap were wider than the phone: the header row
  (brand + Pause + Help + sunshine badge — 514px wide on a 412px
  phone, on every tab), every `.choice-row` of buttons (the Talk
  card's chips ran to 628px), and the water buttons (spilling off
  both sides at once). They all wrap now and the brand can shrink.
  The bottom tab bar had the same trap at 360px (the Settings tab
  slid off the edge), so narrow phones get smaller tab labels.
  `overflow-x: clip` on the body is a belt-and-braces guard.
  Measured headlessly (real Chromium, seeded profile) at 412px,
  390px, and 360px: no element crosses the screen edge on any
  tab, and the document is exactly screen-wide everywhere.
- Checks: `node tools/check.js` passes, and the whole battery is
  green — qa-safety 258/0, connect 18, connect-explain 12,
  exec 84, layout 72, memory 58, playground 58, start-over,
  state-cluster, tester-box 12, clock. (qa-safety needs
  tests/gen-creature.py, which lives in the local working folder,
  not in this repo; with it present, it passes in full.)
- **Version 22 section — RECAP, for the merger (2026-10-19).**
  This branch's cache version is **rootling-v21**, and it builds
  on main's v19 — it does not contain PR #4's v20 work (PHQ
  never-display, scorer wiring, Home dedupe). Merge order is
  safe either way: (a) PR #4 first, then this PR — git will flag
  text conflicts in CHANNEL.md and README.md where both branches
  appended, and in sw.js on the CACHE_VERSION line; keep both
  sides' entries and set the merged cache version to
  **rootling-v22**; (b) this PR first, then PR #4 — the same
  three spots, same rule. Either way, the merged tree must end
  at rootling-v22, one above the highest merged branch, so
  phones never go backwards. After merging, re-run
  `node tools/check.js` on the merged tree before deploying.
  Deleted: nothing. Renamed: nothing.

## v16 — Draw your pet (2026-10-16, Computer)

- **Draw your pet** on the Activities tab, or add a picture you made. Tap "Show on Home" and your drawing becomes your companion's picture. It still grows by stage and shows moods.
- **Gentle pacing that fits you:** an optional 1.5-minute quick sketch with small cheers for focus, or a slow breathing ring (in 2, out 4) with no timer, bigger buttons, and rest nudges when breathing needs care. Calm mode keeps everything still.
- **Growth:** your first drawing each day gives 5 growth points (inside the 30-a-day bonus).
- **Private by default:** drawings stay on this device, per account. An optional backup to your connected account is off by default and never runs in Privacy Mode.
- **Repairs:** the painted pet portraits show again, and the Connected accounts CORS fix is back. Both had been undone by an older-copy push.

## v14 — Your real pet, pick several support styles, Back buttons, password reset (2026-10-15, Computer)

- **The picture matches the companion you chose.** Before, every non-plant companion used one generic creature drawing. Now the Kraken is hand-drawn for each stage and mood, and every other species shows its own animal on a matching scene.
- **"What kind of support helps you?" takes several picks**, both when adopting and in Settings. A mix keeps the gentlest choice from each style.
- **Back buttons:** a Back bar sits at the top of every page except Home, and the phone's Back button now goes to the last page instead of leaving the app.
- **Password reset:** Change or Reset in Settings → Account, "Forgot your password?" on the welcome screen, and the new password is typed twice.

## v13 — Mood care (depression support) and easier sign-in (2026-10-15, Computer)

- **Merge:** brings back Ask your pet and Move with your pet alongside the other v12 update (Connected accounts, AI Access Controls, Things you live with, pet XP line). That update's simpler chat and steps cards stay in the code but are hidden so Home has one chat. Bonus experience now feeds both growth points and pet XP.
- **Depression research:** the "Depression and low mood" topic now has NIMH signs, 988/911 first, and evidence-rated helps (Cochrane behavioural activation, BMJ 2024 exercise review, NICE, loneliness, sleep, three good things, light therapy).
- **Mood watch (`mood.js`):** gentle noticing over 14 days of mood faces, low words in chat, step drops, sleep extremes, and mood-check answers. It never diagnoses. It checks in at most once a day, is on by default, and has an off switch. Everything stays on the device.
- **Mood check:** PHQ-2, then PHQ-9 in plain words. Any answer about self-harm brings up 988 right away. Results come with "not a diagnosis", next steps by score, ready words to book an appointment, FindTreatment.gov, and a "Copy for my doctor" summary.
- **Lift my mood:** behavioural activation with before/after mood ratings. The pet learns which activities help this person most. Plus Three good things, kind words, a 14-day mood card, and growth points.
- **Sign-in:** a required password reminder (it can't contain the password, and older accounts are asked to add one), face or fingerprint sign-in through passkeys (the device checks the face or finger, and Rootling verifies the passkey signature), and an optional voice phrase (stored as a salted hash; it checks the words, not the voice).

## v12 — Health, fitness, Google, and more commands (2026-10-15)

- **Body-health research:** COPD, asthma, type 2 diabetes, high blood pressure, heart health and cardiac rehab, back and chronic pain, osteoarthritis, fibromyalgia, migraine, plus OCD and tics. Each topic shows emergency signs first, evidence strength, and real sources (NHLBI, Cochrane, NIDDK, AHA/ACC, ACP, OARSI, EULAR, NICE, AAN, CDC).
- **Smarter answers:** typo-tolerant search, follow-ups ("what about treatments?"), symptom vs. treatment vs. coping questions answered in the right order, live "Find studies on …" (Europe PMC reviews from 2019 on, with the authors' own conclusions), Wikipedia and Wiktionary for general questions, and body emergencies ("I can't breathe", chest pain) routed to 911 first.
- **Fitness (`fitness.js`):** a Move with your pet card on Home; steps (typed in, or counted by the phone's motion sensor during "Walk with me"), active minutes (vigorous counts double), strength days, a 7-day chart, CDC-based goals, research-based step-goal suggestions you accept, and guided workouts (gentle chair, breathing-friendly for COPD/asthma, everyday, stronger, stretch).
- **Pet growth:** walks, workouts, step goals, focus timers, meds/water/journal logs, and helpful answers give the pet growth points (shared with check-ins, up to 30 bonus a day) so it grows through its stages.
- **Real Google connection:** "Connect Gmail + Calendar" uses Google's own sign-in. Unread count and newest emails, read the newest email, search ("emails from Amazon"), save drafts (never sends), read today/tomorrow/this week, and add events you confirm. Needs a Google OAuth Client ID in `config.js` (or pasted in Settings).
- **Everyday commands:** time and date, days until, math, percent, tips, unit conversion, coin/dice/random/choose, jokes and encouragement, stopwatch, shopping lists, meds and water logs, journal, daily repeating reminders, "Friday at 3"-style dates, maps and "near me", translate, define, news, read aloud.

## v11 — Ask your pet (2026-10-15)

Your pet is now a helper you can type or talk to, right on Home.

- **Commands that run on this device:** "Check my email" (opens Gmail, Outlook, Yahoo, iCloud, Proton, or your mail app — pick once), "Write an email to Sam", "Text Mom", "Call Alex", "Plan my day", "Remind me to take my meds at 8", "My one thing today is laundry", "Park: buy milk", "Focus with me for 20 minutes", "I can't start my essay" (tiny steps + a when-then plan), "Breathe with me", grounding, sensory quiet steps, wind-down, rest plans, soft pink noise made on-device, "What's the weather?" (asks before using location), "Look up…", "Play … on Spotify", "Open settings". Nothing is sent by itself — you always press send.
- **Research like a scientist (`research.js`):** plain-language notes on attention/ADHD, autism, anxiety, low mood, trauma, sleep, starting tasks, sensory overload, burnout, and big feelings. Every "what helps" line shows evidence strength (Strong / Good / Some / Early) and links its real source (NICE, NIMH, CDC, AASM, peer-reviewed meta-analyses). Treatments are listed as "things to ask a doctor or therapist about." It never diagnoses.
- **Grows and adapts (on this device):** a Helper level that rises as you work together; it learns which helps you say helped (and leads with those), what you ask for at this time of day (and offers it), your own words ("When I say inbox, I mean check my email"), and whether you like short or longer answers. Ask "What have you learned?" to see it all in plain words, or wipe it.
- **Optional connected helpers (off by default, in Settings):** read-only Gmail + Google Calendar with your own Google Client ID (token kept in memory only), and a smarter AI brain using your own OpenAI-compatible or Anthropic key for open questions, grounded in the research notes and the same guardrails. Keys are stored only on this device and left out of backups.
- **Safety:** crisis words always go to 988 and the Support page first.


## v15 — painted pets (Computer)
- Every companion (48 species: pets, mythical creatures, spirits, robots, alien lifeforms, plants) has its own detailed storybook painting.
- Animals hatch from a painted eggshell, then grow in size through nestling and cub to grown (soft gold glow). Plants grow from seed to bloom.
- Moods show as gentle overlays (sleepy z's, a small cloud on low days, sparkles to celebrate). Calm mode and reduced motion keep them still.
- The adoption grid and companion shelf show the paintings too.
