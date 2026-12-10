# BomberBot — Command Spine

A dark WebGL microsite for the BomberBot self-bot suite. Ninety-three commands
across fifteen categories are strung along a rotating floral spine; scrolling
turns the helix so each card swings to the front. All artwork is generated
procedurally in the browser.

The hero and the nav both jump to the download finale, which serves the latest
self-bot build from `downloads/` as a zip.

## Live version

`js/version.js` reads this site's `/version.txt` and writes it into every
`[data-version]` node, the page title and the download filename. A scheduled
GitHub Action (`.github/workflows/sync-version.yml`) is what keeps
`version.txt` in sync with the selfbot's own source of truth:
`BeastToggled/BomberBot` on branch `Self`. The Action reads that private file
using the repository secret `BOMBERBOT_VERSION_TOKEN` and commits the result
once an hour (or on manual dispatch).

No GitHub credential is shipped to visitors. If the same-origin read fails,
the site falls back to `FALLBACK_VERSION` (`v22`).

## Run

ES modules need HTTP, so serve the folder:

```sh
cd website
python -m http.server 8080
```

Then open <http://localhost:8080>.

## Structure

```
index.html
version.txt         mirror of BomberBot@Self version.txt (written by Actions)
.github/workflows/  sync-version.yml — hourly version sync
css/base.css        reset, fonts, loader, cursor, progress
css/ui.css          header, nav pill, filter panel, command modal
css/sections.css    hero, statement, work HUD, download/contact finale
js/main.js          boot, scroll mapping, scroll tween, download, UI wiring
js/version.js       reads version.txt, applies to [data-version]
js/scene.js         renderer, camera, bokeh shader, spine rail, stage
js/atmosphere.js    nebula shader, starfields, blooms, fireflies, meteors
js/cards.js         helix card placement, glow, hover/pass-through animation
js/flora.js         procedural flowers, hero bloom, petals, pollen
js/art.js           procedural card artwork and card face textures
js/data.js          commands, categories, contact copy (from commands/help.py)
js/audio.js         generative ambient pad (WebAudio, off by default)
vendor/three.module.js
assets/fonts/       Archivo (display) + JetBrains Mono (labels)
downloads/          BomberBot.Self.zip (the shipped build)
```

## How it works

- The page scrolls a tall spacer. Progress `p` (0–1) is split into four
  screens: intro, statement, work, contact/download.
- During the work range the camera holds while the spine group rotates by one
  card every `STEP` radians and slides up by `SPACING`, forming a helix. Cards
  fade in as they face the camera and the active row.
- Cards use baked canvas textures: procedural art plus slash command,
  category, description and index. Hover raycasting lifts a card and shows the
  inspect cursor; clicking the canvas opens the command modal.
- Filters set a per-card match flag; non-matching cards dim to 10%.
- `data-goto` links run an eased scroll flight to the hero, work or download
  screen. Clicking the download CTA starts the zip download and swaps the
  arrow for a check.
- `window.__site.snap(p)` jumps to a scroll position for testing, and
  `window.__site.stage` exposes the Three.js objects.

## Shipping a new build

1. Replace `website/downloads/BomberBot.Self.zip` with the new zip.
2. Bump `version.txt` in `BeastToggled/BomberBot@Self`. The next Action run
   copies it here; the site picks it up automatically (five-minute client
   cache). No site edits needed.
3. Commit and push; GitHub Pages serves the new file at
   `downloads/BomberBot.Self.zip`.

## Version secret

`BOMBERBOT_VERSION_TOKEN` is a fine-grained token with **Contents: Read** on
`BeastToggled/BomberBot` only. Set or rotate it with:

```sh
gh secret set BOMBERBOT_VERSION_TOKEN -R BeastToggled/Bomber-Bot-website
```

## Editing

- Command data comes from `commands/help.py`. Re-run the generator to refresh
  `js/data.js`, then pick featured commands in `FEATURED`.
- Tune pacing in `js/main.js` (`WORK_IN`, `WORK_OUT`) and the helix in
  `js/cards.js` (`SPACING`, `RADIUS`, `STEP`).
- Flora tuning lives in `js/flora.js` (counts, palettes, sizes).
- The background stack lives in `js/atmosphere.js`: nebula shader, parallax
  starfields, light blooms, deep flowers, cursor glow, fireflies and meteors.
- Fonts are OFL (Archivo, JetBrains Mono) and served locally.
