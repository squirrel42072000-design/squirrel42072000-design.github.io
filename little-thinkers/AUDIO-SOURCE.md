# Little Thinkers listen pages — audio source routing

## The routing-layer principle

Every printed Little Thinkers book carries a QR code. That code points at
**our page, forever**:

```
QR code in the printed book
        |
        v
https://squirrel42072000-design.github.io/little-thinkers/<slug>/
        |
        v
the CURRENT audio source (swappable)
```

The page URL is permanent. It is printed in physical books and must never
change, move, or be renamed. The audio source the page points at **can**
change: it starts as a placeholder, will become a direct MP3 file hosted in
the book's own folder, and may later become a podcast/Spotify embed. Each
swap is a small edit inside one page — the printed QR code never changes.

(GitHub Pages does not publish files whose names begin with `_`, and this
file's name does not, so this document is also reachable on the site. That
is fine: it contains no secrets, only maintenance notes.)

## Current audio source per book

All 10 books now use a **direct MP3** hosted in the book's own folder
(`audio.mp3`, read-along, series voice avocado_v2:MAI_01). Wired
2026-10-19.

| # | Book | Page (slug) | Current source |
|---|------|-------------|----------------|
| 1 | Sprout and the Tiny Bud | `sprout-and-the-tiny-bud` | mp3 — `audio.mp3` (book's own folder) |
| 2 | Pip and the New River | `pip-and-the-new-river` | mp3 — `audio.mp3` (book's own folder) |
| 3 | Fern and the Ripples That Came Home | `fern-and-the-ripples-that-came-home` | mp3 — `audio.mp3` (book's own folder) |
| 4 | Hazel and the Hill | `hazel-and-the-hill` | mp3 — `audio.mp3` (book's own folder) |
| 5 | Dante and the Dancing Shadows | `dante-and-the-dancing-shadows` | mp3 — `audio.mp3` (book's own folder) |
| 6 | Nib and the Invisible Hat | `nib-and-the-invisible-hat` | mp3 — `audio.mp3` (book's own folder) |
| 7 | Lark and the Name Song | `lark-and-the-name-song` | mp3 — `audio.mp3` (book's own folder) |
| 8 | Alder and the Rain to Come | `alder-and-the-rain-to-come` | mp3 — `audio.mp3` (book's own folder) |
| 9 | Luma and the Whole Wide Night | `luma-and-the-whole-wide-night` | mp3 — `audio.mp3` (book's own folder) |
| 10 | Nell and the Morning Guests | `nell-and-the-morning-guests` | mp3 — `audio.mp3` (book's own folder) |

When a book's source changes, update its row in this table in the same
commit as the page edit.

## Where the swappable block lives

In each book's `index.html`, the audio embed is a **single block**,
delimited by these two HTML comments:

```
<!-- AUDIO SOURCE: BEGIN swappable embed — see AUDIO-SOURCE.md -->
...
<!-- AUDIO SOURCE: END -->
```

At the top of the block is an `AUDIO SOURCE CONFIG` comment naming the
current source:

```
<!-- AUDIO SOURCE CONFIG
     source-type: placeholder
     source-url: (none yet)
     note: placeholder — audio ships with the print edition
     ... -->
```

Everything outside the BEGIN/END markers — the title, series line, byline,
placeholder wording card, back link, and styling — stays as it is.

## The one-edit swap procedure

For one book, when its audio is ready:

1. Open `little-thinkers/<slug>/index.html`.
2. Replace **only** the block between the `AUDIO SOURCE: BEGIN` and
   `AUDIO SOURCE: END` markers with the new embed (keep the two markers
   and the config comment, updated — see the examples below).
3. Update the config lines: `source-type` (`mp3` or `spotify-embed`, etc.),
   `source-url`, and the `note`.
4. Update that book's row in the table above.
5. Also update the placeholder wording card on the page if the audio is
   now live (the card above the embed block that says the audio is
   "coming with the print edition").
6. Ship it the repo's normal way: branch + pull request, `node
   tools/check.js` passing, a log entry appended to `_agents/CHANNEL.md`,
   and Daniel merges. **Never rename the page, the folder, or this file.**

### Example: direct MP3 (the expected first real source)

Upload the audio file into the book's own folder
(`little-thinkers/<slug>/audio.mp3`), then the block becomes:

```html
<!-- AUDIO SOURCE: BEGIN swappable embed — see AUDIO-SOURCE.md -->
<!-- AUDIO SOURCE CONFIG
     source-type: mp3
     source-url: audio.mp3 (same folder as this page)
     note: read-along audio, print edition -->
<section class="audio-slot" id="audio-source" aria-label="Read-along audio">
  <p class="audio-label">🎧 Listen along</p>
  <audio controls preload="metadata" src="audio.mp3" style="width:100%">
    Your browser does not support the audio element.
  </audio>
</section>
<!-- AUDIO SOURCE: END -->
```

### Example: podcast / Spotify embed (a possible later source)

```html
<!-- AUDIO SOURCE: BEGIN swappable embed — see AUDIO-SOURCE.md -->
<!-- AUDIO SOURCE CONFIG
     source-type: spotify-embed
     source-url: (the episode embed URL from the podcast host)
     note: read-along audio hosted on the podcast platform -->
<section class="audio-slot" id="audio-source" aria-label="Read-along audio">
  <p class="audio-label">🎧 Listen along</p>
  <!-- Paste the host's episode <iframe> embed here, replacing this comment. -->
</section>
<!-- AUDIO SOURCE: END -->
```

Note: an external embed is the one exception to these pages' "no external
assets" rule — it is allowed **only** inside the swappable block, and only
when Daniel has chosen that hosting move.
