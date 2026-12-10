# BomberBot — Command Spine

A self-contained, Active-Theory-style site for **BomberBot v22**: a WebGL spine of
command panels you travel by scrolling, plus a full searchable command index.

No build step. No framework. No external CDNs — Three.js and both fonts are vendored
locally, so the only requirement is a static file server.

## Run it

From this folder:

```powershell
python -m http.server 8080
```

Then open <http://localhost:8080>.

(Any static server works — `npx serve`, `php -S localhost:8080`, etc. Opening
`index.html` directly from disk will not work because ES modules require HTTP.)

## What's inside

```
website/
  index.html            markup + overlays
  favicon.svg
  css/style.css         design system, HUD, index overlay, finale wordmark
  js/data.js            featured spine commands + full directory (from /help)
  js/app.js             Three.js scene, scroll camera, raycasting, UI wiring
  js/flora.js           procedural flowers, petal rain, pollen, finale garden
  vendor/three.module.js
  assets/fonts/         Space Grotesk + JetBrains Mono (variable)
```

## Interactions

- **Scroll** to fly down the spine; each node is a command.
- **Hover** a panel to lift it; **click** it to jump the camera to that node.
- **Index** (top nav) opens the full command directory with live filtering.
  Commands marked with a cyan dot are on the spine — click one to fly to its node.
- **System** jumps to the end card with the live command/category totals.
- Full keyboard + reduced-motion support; mobile uses a tighter panel layout.

## Scene

- Glowing spine with rungs and a cyan light column, floating pollen and falling petals.
- Procedural daisy-like blooms (canvas petals, layered, tinted per palette) frame the
  hero and sit alongside the spine; they drift and breathe with the scroll.
- The finale blooms are blurred behind the end card, and a full-bleed **BOMBERBOT**
  wordmark rises from the bottom when the spine ends.
- All of it is generated at runtime — no image assets.

## Editing content

- Spine panels: `js/data.js` → `FEATURED` (24 entries, one per spine node).
  Add, remove or reorder freely; the spine, HUD counter and scroll length adapt.
- Full index: `js/data.js` → `DIRECTORY` (93 commands across 15 categories).
  Totals are computed from it, and rows are auto-marked when they match a spine node.
- Flower placement/palettes: `heroSpots`, `spineSpots` and `makeGarden` in `js/flora.js`.
- Palette: `ACCENTS` in `js/app.js`, `PALETTES` in `js/flora.js`, and the CSS
  variables at the top of `css/style.css` (`--cyan`, `--violet`, `--lime`).

## Notes

The visual language is an original homage to Active Theory's scroll-spine
interface, not a copy of their assets, copy, or code. Command descriptions are
taken from BomberBot's own `/help` categories.
