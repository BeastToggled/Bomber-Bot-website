# Active Theory — clone

A dependency-free re-creation of the Active Theory homepage experience: a dark
WebGL stage, floating glass work cards, bokeh particles, a pill navigation and
a full-bleed contact finale. Project names, clients and copy come from
activetheory.net; all artwork is generated procedurally in the browser.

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
css/ui.css          header, nav pill, filters, project modal
css/sections.css    hero, statement, work HUD, contact finale
js/main.js          boot, scroll mapping, screen states, UI wiring
js/scene.js         renderer, camera, bokeh shader, emblem, blooms
js/cards.js         work cards, glow, hover/pass-through animation
js/art.js           procedural card artwork and card face textures
js/data.js          projects, categories, contact copy
js/audio.js         generative ambient pad (WebAudio, off by default)
vendor/three.module.js
assets/fonts/       Archivo (display) + JetBrains Mono (labels)
```

## How it works

- The page scrolls a 720vh spacer. Progress `p` (0–1) maps the camera from
  `z = 7` down the card column (`TRAVEL = 186`), so scrolling flies through the
  hanging cards.
- Cards use baked canvas textures (1280×800): procedural art plus client,
  title and index. Hover raycasting lifts the card and shows a `VIEW` cursor;
  clicking opens the project modal.
- Filters set a per-card match flag; non-matching cards dim to 10%.
- `window.__site.snap(p)` jumps to a scroll position for testing, and
  `window.__site.stage` exposes the Three.js objects.

## Editing

- Add or reorder work in `js/data.js`; art follows the palette and seed.
- Tune pacing in `js/scene.js` (`TRAVEL`, `START_Z`) and card layout in
  `js/cards.js`.
- Fonts are OFL (Archivo, JetBrains Mono) and served locally.
