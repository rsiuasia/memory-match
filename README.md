# Memory Match 🃏

A gentle flip-card pairs game for little ones (made for a 5-year-old and a 2½-year-old).
It runs full screen on an iPad from the Home Screen, works offline, and nothing ever leaves the device.

**Play:** https://rsiuasia.github.io/memory-match/

- Every instruction is spoken and shown as a picture: no reading needed.
- No timers, no lost points, no "wrong" sound. A mismatch just flips back.
- English 🇺🇸, 中文 (Taiwan) 🇹🇼 and 日本語 🇯🇵 voices, chosen per pack.
- Three sizes: 🐣 Tiny (2 × 2), 🐥 Small (3–6 pairs), 🦊 Big (8–10 pairs). Boards grow quietly by one pair after two smooth games and shrink after a hard one.
- 👥 Two players (or child + grown-up, with an optional 🪄 Help mode), stickers for everyone, no winners or losers.
- ⭐ My Cards: make packs from your own photos, right on the iPad.

Plain HTML, CSS and JavaScript: no build step, no frameworks, no network calls after loading.

## Put it on the iPad

1. Turn on GitHub Pages once: on GitHub open **Settings → Pages**, set
   **Source: Deploy from a branch**, **Branch: `main` / `(root)`**, then **Save**.
   After a minute the game is at https://rsiuasia.github.io/memory-match/.
2. On the iPad open that address in **Safari**, tap **Share → Add to Home Screen**.
   The Memory Match icon opens the game full screen.
3. Open it once while online: every file is then saved on the iPad and it works offline.

## For grown-ups

- **⚙️ Settings**: press and **hold the ⚙️ button for 2 seconds** (bottom-right of the menu).
  There you can turn sound and voice on/off, change the voice speed, name the players and pick their
  avatars, see stats, reset progress, and manage My Cards.
- **✖ Exit** needs a 1-second hold so little fingers can't hit it by accident.
- Tap the player avatar (top-left of the menu) to pick who is playing; 👥 picks two players.
- Voices: the game uses the iPad's built-in voices (en-US, zh-TW "Meijia", ja-JP "Kyoko").
  A language with no voice installed is hidden from the picker. Better voices can be downloaded in
  iPad **Settings → Accessibility → Spoken Content → Voices**.

### 我的卡片 My Cards (family photos)

⚙️ Settings → **➕ New pack** → name it in any of the three languages, pick an icon and a card-back
color → **➕ Add card** → take a photo or pick one from Photos, drag/zoom to crop the square, and type
its name (any language can be left blank; a blank language hides that flag for the pack).
A pack appears on the menu once it has 2 cards.

Photos are resized to 512 × 512 and stored **only in this iPad's browser storage** (IndexedDB).
They are never uploaded and never part of this repository.
Use **💾 Export** to save all My Cards packs to one `.json` file (via the share sheet, e.g. to Files or
AirDrop) and **📂 Import** to bring them back or move them to another iPad.
`*.mycards.json` and `mycards/` are in `.gitignore` so an export can't be committed by accident.

> Note: if the Home Screen app is deleted, iPadOS deletes its storage too (progress and My Cards).
> Export My Cards first.

## Adding a card pack

A pack is one JSON file in `packs/` plus one line in `packs/index.json`. No code changes.

```json
{
  "id": "numbers",
  "title": { "en": "Numbers", "zh": "數字", "ja": "かず" },
  "icon": "🔢",
  "color": "#FFC94A",
  "motif": "stars",
  "langs": ["en", "zh", "ja"],
  "items": [
    { "id": "n5",
      "a": { "type": "numeral", "value": "5" },
      "b": { "type": "dots", "value": 5 },
      "say": { "en": "Five!", "zh": "五！", "ja": "ご！" },
      "level": 1 }
  ]
}
```

- Each item makes one pair: card `a` and card `b`.
- Card face types: `emoji` (`value`, optional `image` path that replaces the emoji if the file exists),
  `image` (`src`, e.g. `art/dimsum/hargow.svg`), `numeral` (`value`, optional `show` per language,
  e.g. `{ "zh": "五" }`), `dots` (`value` 1–10), `letter` (`value`), `word` (`text` per language).
- `say` is spoken when the pair is matched. A face can have its own `say` for when that single card
  flips; otherwise the pair's `say` is used. An optional `cheer` is spoken on the celebration screen.
- `langs` lists the languages the pack supports. Every item needs `say` (and any `word` text) in each.
  Missing translations are listed as a warning in the browser console when the game loads.
- `level` 1–3: easier items come first; harder ones are mixed in as boards grow.
- Optional per item: `langs` (only offer this item in these languages) and `group` (items with the same
  group never appear on the same board, used for the level-3 picture ↔ word variants).
- Optional per pack: `color` (card back and menu tile), `motif` (`clouds`, `stars` or `leaves` on the
  card back) and `scene` (an SVG shown on the hills behind the menu and board).

Then add the file name to `packs/index.json`, and bump the cache version (below).

## Art

All illustrations are original and drawn in code: `node tools/make-art.mjs` writes every SVG in
`art/` (dim sum, landmarks, rescue vehicles, forest friends, fairy tales, avatars, the mascot 小栗,
pack scenes) and `icons/icon.svg`. `node tools/make-icons.js` renders the PNG app icons (needs Playwright).

**Your own renders:** drop PNG files in and list them in `art/overrides.json`, e.g.

```json
{ "mascot": "./art/mascot/xiaoli.png", "avatars": { "sunny": "./art/avatars/sunny.png" } }
```

They then replace the SVGs everywhere. (Listing them there, instead of probing for files, keeps the
console free of 404s.)

## Releasing an update (cache version)

The service worker (`sw.js`) keeps a copy of every file so the game works offline. iPads only pick up
new files when the cache version changes. After any change:

```sh
node tools/build-sw.mjs --bump    # refreshes the file list in sw.js and mm-vN -> mm-vN+1
git commit -am "Release" && git push
```

The iPad downloads the update the next time the game is opened online, and uses it from the launch
after that.

## Fonts

`fonts/` holds subsets of Fredoka, 粉圓 Huninn and M PLUS Rounded 1c (SIL Open Font License).
If you add Chinese or Japanese words with new characters, re-run
`python3 tools/subset-fonts.py <folder with the original .ttf files>` (see `fonts/README.md`);
otherwise new characters simply show in the iPad's own font.

## Files

```
index.html  style.css  game.js     the game
packs/       card packs (JSON) + index.json
art/         original SVG art, overrides.json
fonts/       bundled rounded fonts
icons/       app icons
manifest.json, sw.js                Home Screen app + offline cache
tools/       scripts that generate art, icons, fonts and the cache list
```

Saved data (per player: last size and language per pack, board size progress, stickers, stats) lives
in `localStorage` on the device. ⚙️ → Reset progress clears it.
