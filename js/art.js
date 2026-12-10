/* Procedural artwork for the hanging work cards. Deterministic per seed. */

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function rnd(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawArt(g, W, H, seed, palette) {
  const [a, b, base] = palette;
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);

  // deep colour blooms
  for (let k = 0; k < 11; k++) {
    const px = W * (0.08 + 0.84 * rnd(seed * 7 + k * 3));
    const py = H * (0.06 + 0.88 * rnd(seed * 11 + k * 5));
    const rad = W * (0.16 + 0.42 * rnd(seed * 5 + k * 13));
    const grad = g.createRadialGradient(px, py, 0, px, py, rad);
    const col = k % 3 === 0 ? '#ffffff' : k % 2 ? a : b;
    grad.addColorStop(0, hexA(col, k % 3 === 0 ? 0.22 : 0.5));
    grad.addColorStop(0.4, hexA(col, 0.16));
    grad.addColorStop(1, hexA(col, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }

  // hot cores
  for (let k = 0; k < 2; k++) {
    const px = W * (0.2 + 0.6 * rnd(seed * 17 + k * 31));
    const py = H * (0.18 + 0.55 * rnd(seed * 19 + k * 23));
    const rad = W * (0.05 + 0.07 * rnd(seed + k));
    const grad = g.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.35, hexA(b, 0.7));
    grad.addColorStop(1, hexA(b, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }

  // sweeping light ribbons
  g.save();
  g.globalCompositeOperation = 'screen';
  g.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    const y0 = H * (0.12 + 0.2 * k) + rnd(seed + k) * 40;
    g.moveTo(-W * 0.1, y0);
    g.bezierCurveTo(
      W * 0.3, y0 - H * 0.3 * rnd(seed * 3 + k),
      W * 0.64, y0 + H * 0.34 * rnd(seed * 5 + k),
      W * 1.1, y0 - H * 0.16
    );
    const lg = g.createLinearGradient(0, 0, W, H);
    lg.addColorStop(0, hexA(a, 0));
    lg.addColorStop(0.42, hexA(a, 0.32));
    lg.addColorStop(0.68, hexA(b, 0.22));
    lg.addColorStop(1, hexA(b, 0));
    g.strokeStyle = lg;
    g.lineWidth = 1 + rnd(seed + k * 9) * 22;
    g.stroke();
  }
  g.restore();

  // soft bokeh speckle
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let s = 0; s < 260; s++) {
    const sx = rnd(seed * 41 + s * 3) * W;
    const sy = rnd(seed * 43 + s * 7) * H;
    const r = 0.6 + rnd(seed * 47 + s) * 5.2;
    g.fillStyle = hexA(s % 3 ? b : a, 0.05 + rnd(s + seed) * 0.28);
    g.beginPath();
    g.arc(sx, sy, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  // vignette
  const vg = g.createRadialGradient(W * 0.5, H * 0.44, H * 0.2, W * 0.5, H * 0.5, W * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(2,3,6,0.62)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
}

/* Round-rect path helper. */
export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/* Card face: art + client + title + index. */
export function cardTexture(project, index, total, createCanvas) {
  const W = 1280;
  const H = 800;
  const cv = createCanvas();
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');

  g.save();
  roundRect(g, 0, 0, W, H, 46);
  g.clip();
  drawArt(g, W, H, project.seed, project.palette);

  // legibility shade toward the copy
  const shade = g.createLinearGradient(0, 0, 0, H * 0.75);
  shade.addColorStop(0, 'rgba(4,5,9,0.72)');
  shade.addColorStop(0.42, 'rgba(4,5,9,0.2)');
  shade.addColorStop(1, 'rgba(4,5,9,0)');
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);

  // inner border
  g.strokeStyle = 'rgba(255,255,255,0.22)';
  g.lineWidth = 2;
  roundRect(g, 1, 1, W - 2, H - 2, 45);
  g.stroke();
  g.restore();

  const pad = 64;
  g.textBaseline = 'alphabetic';

  // client
  g.textAlign = 'left';
  g.font = '400 22px "JetBrains Mono"';
  g.fillStyle = 'rgba(255,255,255,0.78)';
  g.fillText(project.client.toUpperCase(), pad, pad + 14);

  // category right
  g.textAlign = 'right';
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.fillText(project.tags[0].toUpperCase(), W - pad, pad + 14);

  // title
  g.textAlign = 'left';
  g.fillStyle = '#ffffff';
  g.font = '600 88px Archivo';
  const words = project.name.toUpperCase().split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > W - pad * 2 - 120 && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  const lh = 84;
  let y = pad + 118;
  lines.forEach((l) => {
    g.fillText(l, pad, y);
    y += lh;
  });

  // index
  g.textAlign = 'right';
  g.font = '400 20px "JetBrains Mono"';
  g.fillStyle = 'rgba(255,255,255,0.72)';
  g.fillText(`${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, W - pad, H - pad - 6);

  return cv;
}
