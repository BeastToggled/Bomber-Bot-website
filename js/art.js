/* Abstract gradient artwork painted on a 2D canvas — no image assets. */

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function rnd(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function mix(hex, target, t) {
  const n = parseInt(hex.slice(1), 16);
  const m = parseInt(target.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * (1 - t) + ((m >> 16) & 255) * t);
  const g = Math.round(((n >> 8) & 255) * (1 - t) + ((m >> 8) & 255) * t);
  const b = Math.round((n & 255) * (1 - t) + (m & 255) * t);
  return `rgb(${r},${g},${b})`;
}

/* one reusable fine-grain tile */
let GRAIN = null;
function grainPattern(g) {
  if (GRAIN) return g.createPattern(GRAIN, 'repeat');
  const S = 140;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ng = cv.getContext('2d');
  const img = ng.createImageData(S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() < 0.5 ? 0 : 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.random() * 34;
  }
  ng.putImageData(img, 0, 0);
  GRAIN = cv;
  return g.createPattern(GRAIN, 'repeat');
}

export function drawArt(g, W, H, i, ART) {
  const [a, b, base] = ART[i % ART.length];
  const gold = mix(a, '#ffffff', 0.55);

  // deep, slightly graded base
  const bg = g.createLinearGradient(0, 0, W * 0.25, H);
  bg.addColorStop(0, mix(base, '#000000', 0.45));
  bg.addColorStop(0.45, base);
  bg.addColorStop(1, mix(base, '#000000', 0.25));
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // wide ambient washes
  g.save();
  g.globalCompositeOperation = 'screen';
  const washes = [
    [0.2, 0.16, 0.72, a, 0.16],
    [0.82, 0.28, 0.62, b, 0.14],
    [0.56, 0.9, 0.66, a, 0.1],
  ];
  for (const [px, py, rad, col, al] of washes) {
    const wa = g.createRadialGradient(W * px, H * py, 0, W * px, H * py, W * rad);
    wa.addColorStop(0, hexA(col, al));
    wa.addColorStop(0.55, hexA(col, al * 0.35));
    wa.addColorStop(1, hexA(col, 0));
    g.fillStyle = wa;
    g.fillRect(0, 0, W, H);
  }
  g.restore();

  // 9–11 radial blooms of colour
  g.save();
  g.globalCompositeOperation = 'screen';
  const blooms = 9 + Math.floor(rnd(i * 3.3) * 3);
  for (let k = 0; k < blooms; k++) {
    const px = W * (0.06 + 0.88 * rnd(i * 7 + k * 3.1));
    const py = H * (0.04 + 0.92 * rnd(i * 11 + k * 5.7));
    const rad = W * (0.1 + 0.36 * rnd(i * 5 + k * 13.7));
    const hot = k === Math.floor(blooms * 0.33) || k === Math.floor(blooms * 0.72);
    const col = k % 3 === 0 ? gold : k % 2 ? a : b;
    const grad = g.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, hexA(col, hot ? 0.85 : 0.6));
    grad.addColorStop(0.28, hexA(col, hot ? 0.34 : 0.24));
    grad.addColorStop(0.66, hexA(col, 0.08));
    grad.addColorStop(1, hexA(col, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }
  g.restore();

  // two bright hot cores
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 2; k++) {
    const px = W * (0.22 + 0.56 * rnd(i * 19 + k * 23.7));
    const py = H * (0.16 + 0.6 * rnd(i * 29 + k * 31.3));
    const rad = H * (0.06 + 0.09 * rnd(i * 13 + k * 7));
    const core = g.createRadialGradient(px, py, 0, px, py, rad);
    core.addColorStop(0, 'rgba(255,255,255,0.9)');
    core.addColorStop(0.16, hexA(gold, 0.7));
    core.addColorStop(0.5, hexA(a, 0.22));
    core.addColorStop(1, hexA(a, 0));
    g.fillStyle = core;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath();
    g.arc(px, py, 1.6, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  // sweeping light ribbons
  g.save();
  g.globalCompositeOperation = 'screen';
  g.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const y0 = H * (0.08 + 0.24 * k) + rnd(i + k) * 50;
    const path = () => {
      g.beginPath();
      g.moveTo(-W * 0.12, y0);
      g.bezierCurveTo(
        W * (0.24 + 0.1 * rnd(i * 2 + k)), y0 - H * 0.42 * rnd(i * 3 + k),
        W * (0.58 + 0.12 * rnd(i * 4 + k)), y0 + H * 0.46 * rnd(i * 5 + k),
        W * 1.12, y0 - H * 0.18
      );
    };
    const lg = g.createLinearGradient(0, 0, W, H);
    lg.addColorStop(0, hexA(a, 0));
    lg.addColorStop(0.28, hexA(a, 0.05 + rnd(k + i) * 0.05));
    lg.addColorStop(0.58, hexA(b, 0.16));
    lg.addColorStop(0.82, hexA(gold, 0.1));
    lg.addColorStop(1, hexA(b, 0));
    g.strokeStyle = lg;
    g.lineWidth = 20 + rnd(i + k * 9) * 48;
    path();
    g.stroke();
    g.lineWidth = 1.4 + rnd(i + k * 3) * 2.2;
    g.strokeStyle = hexA(gold, 0.14);
    path();
    g.stroke();
  }
  g.restore();

  // petal fans echoing the flora
  g.save();
  g.globalCompositeOperation = 'screen';
  g.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const cx = W * (0.16 + 0.7 * rnd(i * 31 + k * 7.3));
    const cy = H * (0.12 + 0.68 * rnd(i * 37 + k * 11.1));
    const rad = H * (0.14 + 0.22 * rnd(i * 41 + k));
    const count = 9 + Math.floor(rnd(i * 43 + k) * 4);
    for (let q = 0; q < count; q++) {
      const ang = (q / count) * Math.PI * 2 + rnd(i + q) * 0.3;
      g.save();
      g.translate(cx, cy);
      g.rotate(ang);
      const petal = g.createLinearGradient(0, 0, rad, 0);
      petal.addColorStop(0, hexA(q % 2 ? a : b, 0.16));
      petal.addColorStop(0.7, hexA(gold, 0.05));
      petal.addColorStop(1, hexA(gold, 0));
      g.fillStyle = petal;
      g.beginPath();
      g.ellipse(rad * 0.55, 0, rad * 0.55, rad * 0.14, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  g.restore();

  // fine dark grain + speckle
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.28;
  g.fillStyle = grainPattern(g);
  g.fillRect(0, 0, W, H);
  g.restore();

  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let s = 0; s < 260; s++) {
    const sx = rnd(i * 17 + s * 3.7) * W;
    const sy = rnd(i * 23 + s * 7.9) * H;
    const r = 0.4 + rnd(i * 29 + s) * 1.5;
    g.fillStyle = hexA(s % 3 ? b : gold, 0.1 + rnd(s + i) * 0.34);
    g.beginPath();
    g.arc(sx, sy, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  // vignette
  const vg = g.createRadialGradient(W * 0.52, H * 0.4, H * 0.18, W * 0.5, H * 0.52, W * 0.74);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(0.66, 'rgba(2,3,6,0.12)');
  vg.addColorStop(1, 'rgba(2,3,6,0.62)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);

  // legibility shade toward the copy
  const shade = g.createLinearGradient(0, H * 0.34, 0, H);
  shade.addColorStop(0, 'rgba(3,4,8,0)');
  shade.addColorStop(0.46, 'rgba(3,4,8,0.2)');
  shade.addColorStop(1, 'rgba(3,4,8,0.82)');
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);
}
