# BomberBot — Command Spine

A dark WebGL microsite for the BomberBot v22 self-bot suite. Ninety-three
commands across fifteen categories are strung along a rotating floral spine;
scrolling turns the helix so each card swings to the front. All artwork is
generated procedurally in the browser.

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
css/base.css        reset, fonts, loader, cursor, progress
css/ui.css          header, nav pill, filter panel, command modal
css/sections.css    hero, statement, work HUD, contact finale
js/main.js          boot, scroll mapping, screen states, UI wiring
js/scene.js         renderer, camera, bokeh shader, spine rail, stage
js/cards.js         helix card placement, glow, hover/pass-through animation
js/flora.js         procedural flowers, hero bloom, petals, pollen
js/art.js           procedural card artwork and card face textures
js/data.js          commands, categories, contact copy (from commands/help.py)
js/audio.js         generative ambient pad (WebAudio, off by default)
vendor/three.module.js
assets/fonts/       Archivo (display) + JetBrains Mono (labels)
```

## How it works

- The page scrolls a tall spacer. Progress `p` (0–1) is split into four
  screens: intro, statement, work, contact.
- During the work range the camera holds while the spine group rotates by one
  card every `STEP` radians and slides up by `SPACING`, forming a helix. Cards
  fade in as they face the camera and the active row.
- Cards use baked canvas textures: procedural art plus slash command,
  category, description and index. Hover raycasting lifts a card and shows the
  inspect cursor; clicking opens the command modal.
- Filters set a per-card match flag; non-matching cards dim to 10%.
- `window.__site.snap(p)` jumps to a scroll position for testing, and
  `window.__site.stage` exposes the Three.js objects.

## Editing

- Command data comes from `commands/help.py`. Re-run the generator to refresh
  `js/data.js`, then pick featured commands in `FEATURED`.
- Tune pacing in `js/main.js` (`WORK_IN`, `WORK_OUT`) and the helix in
  `js/cards.js` (`SPACING`, `RADIUS`, `STEP`).
- Flora tuning lives in `js/flora.js` (counts, palettes, sizes).
- Fonts are OFL (Archivo, JetBrains Mono) and served locally.
