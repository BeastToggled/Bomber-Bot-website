import * as THREE from '../vendor/three.module.js';

/* ============================================================
   flora.js — procedural flowers, petals and pollen
   ============================================================ */

const PALETTES = [
  ['#ff6a4d', '#ffd28a'], // coral -> amber
  ['#ff5f8f', '#ffb3cf'], // rose
  ['#2ee6c8', '#7ce0ff'], // teal -> sky
  ['#8b7bff', '#5ad0ff'], // periwinkle -> cyan
  ['#ffb347', '#ffe7a3'], // marigold
  ['#f2fff9', '#9be8ff'], // moonflower
];

const PETAL_CACHE = new Map();

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function petalTexture(deep, light) {
  const key = deep + light;
  if (PETAL_CACHE.has(key)) return PETAL_CACHE.get(key);

  const W = 160;
  const H = 256;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  const cx = W / 2;

  // full, rounded petal silhouette
  const shape = new Path2D();
  shape.moveTo(cx, H);
  shape.bezierCurveTo(W - 6, H - 26, W - 8, 96, 118, 40);
  shape.bezierCurveTo(102, 2, 58, 2, 42, 40);
  shape.bezierCurveTo(8, 96, 6, H - 26, cx, H);
  shape.closePath();

  const grad = g.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0.98)');
  grad.addColorStop(0.22, hexA(light, 0.98));
  grad.addColorStop(0.68, hexA(deep, 0.94));
  grad.addColorStop(1, hexA(deep, 0.55));
  g.fillStyle = grad;
  g.fill(shape);

  // soft rim light
  g.strokeStyle = hexA(light, 0.55);
  g.lineWidth = 3;
  g.stroke(shape);

  // inner vein
  g.save();
  g.globalCompositeOperation = 'screen';
  const vein = g.createLinearGradient(0, H, 0, 0);
  vein.addColorStop(0, 'rgba(255,255,255,0.5)');
  vein.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  vein.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = vein;
  g.beginPath();
  g.moveTo(cx, H - 4);
  g.bezierCurveTo(cx + 26, H - 60, cx + 20, 90, cx, 22);
  g.bezierCurveTo(cx - 20, 90, cx - 26, H - 60, cx, H - 4);
  g.closePath();
  g.fill();
  g.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  PETAL_CACHE.set(key, tex);
  return tex;
}

function petalGeometry() {
  if (petalGeometry._g) return petalGeometry._g;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.52, 0.16, 0.44, 0.82, 0, 1);
  s.bezierCurveTo(-0.44, 0.82, -0.52, 0.16, 0, 0);
  const g = new THREE.ShapeGeometry(s, 12);
  petalGeometry._g = g;
  return g;
}

const PETAL_GEO = petalGeometry();

function softSpriteTexture() {
  if (softSpriteTexture._t) return softSpriteTexture._t;
  const S = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.3, 'rgba(255,255,255,0.7)');
  grad.addColorStop(0.65, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  softSpriteTexture._t = tex;
  return tex;
}

const SOFT = softSpriteTexture();

/* ---------- flower ---------- */

const LAYERS = [
  { petals: 0, w: 0.62, h: 0.98, tilt: -0.24, z: 0.0, alpha: 1, offset: 0 },
  { petals: -1, w: 0.44, h: 0.7, tilt: -0.48, z: 0.05, alpha: 0.92, offset: 0.5 },
  { petals: 4, w: 0.28, h: 0.44, tilt: -0.72, z: 0.1, alpha: 0.85, offset: 0.25 },
];

export function makeFlower(opts = {}) {
  const {
    palette = 0,
    scale = 1,
    petals = 7,
    glow = true,
    layers = 3,
  } = opts;
  const [deep, light] = PALETTES[palette % PALETTES.length];
  const tex = petalTexture(deep, light);

  const group = new THREE.Group();
  const head = new THREE.Group();
  const deepColor = new THREE.Color(deep);

  LAYERS.slice(0, layers).forEach((layer, li) => {
    const n = layer.petals > 0 ? layer.petals : Math.max(5, petals + layer.petals);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: layer.alpha,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: true,
    });

    for (let i = 0; i < n; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.z = (i / n) * Math.PI * 2 + layer.offset + li * 0.2;

      const petal = new THREE.Mesh(PETAL_GEO, mat);
      petal.scale.set(layer.w * (0.96 + (i % 3) * 0.04), layer.h, 1);
      petal.position.z = layer.z;
      petal.rotation.x = layer.tilt - (i % 2) * 0.1;
      petal.rotation.z = (i % 2 ? 1 : -1) * 0.04;
      petal.renderOrder = 2 + li;
      pivot.add(petal);
      head.add(pivot);
    }
  });

  // dark seed core
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 8),
    new THREE.MeshBasicMaterial({ color: deepColor.clone().multiplyScalar(0.34) })
  );
  core.scale.set(1, 1, 0.5);
  core.position.z = 0.16;
  core.renderOrder = 6;
  head.add(core);

  if (glow) {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: SOFT,
        color: deepColor,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    halo.scale.set(2.6, 2.6, 1);
    halo.position.z = -0.1;
    head.add(halo);
    group.userData.glow = halo;
  }

  group.add(head);
  group.scale.setScalar(scale);

  // curved stem with a leaf
  const stemPts = [
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(0.08, -0.75, 0.03),
    new THREE.Vector3(-0.14, -1.6, -0.04),
    new THREE.Vector3(0.02, -2.6, 0),
  ];
  const curve = new THREE.CatmullRomCurve3(stemPts);
  const stem = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 20, 0.014, 4, false),
    new THREE.MeshBasicMaterial({
      color: deepColor.clone().multiplyScalar(0.42),
      transparent: true,
      opacity: 0.5,
      fog: true,
    })
  );
  group.add(stem);

  const leaf = new THREE.Mesh(PETAL_GEO, new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.35,
    color: deepColor.clone().multiplyScalar(0.55),
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  leaf.scale.set(0.2, 0.4, 1);
  leaf.position.set(0.12, -1.25, 0);
  leaf.rotation.set(0.5, 0.2, 1.25);
  group.add(leaf);

  group.userData.head = head;
  group.userData.phase = Math.random() * Math.PI * 2;
  group.userData.spin = 0.06 + Math.random() * 0.12;
  group.userData.deep = deep;
  return group;
}

export function updateFlower(flower, t) {
  const { head, phase, spin } = flower.userData;
  head.rotation.z = t * spin + phase * 0.15;
  head.rotation.y = Math.sin(t * 0.5 + phase) * 0.16;
  head.rotation.x = Math.cos(t * 0.4 + phase) * 0.07;
  if (flower.userData.glow) {
    flower.userData.glow.material.opacity = 0.13 + Math.sin(t * 0.9 + phase) * 0.05;
  }
}

/* ---------- petals in the air ---------- */

export function makePetalRain(count, yTop, yBottom) {
  const geo = new THREE.PlaneGeometry(0.16, 0.28);
  const mat = new THREE.MeshBasicMaterial({
    map: petalTexture('#ff6a8f', '#ffd0a1'),
    color: 0xffffff,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    fog: true,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;

  const span = yTop - yBottom;
  const items = [];
  const color = new THREE.Color();
  const cols = [0xffb7a1, 0xffd7a1, 0x9be8ff, 0xd7c4ff, 0xb9ffe4];

  for (let i = 0; i < count; i++) {
    items.push({
      x: (Math.random() - 0.5) * 28,
      y: yBottom + Math.random() * span,
      z: (Math.random() - 0.5) * 14,
      v: 0.25 + Math.random() * 0.55,
      s: 0.4 + Math.random() * 0.9,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.6,
      drift: 0.12 + Math.random() * 0.26,
      ph: Math.random() * Math.PI * 2,
    });
    color.setHex(cols[i % cols.length]);
    color.multiplyScalar(0.85);
    mesh.setColorAt(i, color);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return { mesh, items, span };
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();

export function updatePetalRain(rain, dt, t, camY) {
  const { mesh, items, span } = rain;
  if (!mesh) return;
  const lo = camY - 17;
  const hi = camY + 13;

  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    p.y -= p.v * dt;
    p.x += Math.sin(t * 0.6 + p.ph) * p.drift * dt;
    p.rx += p.spin * dt;
    p.rz += p.spin * 0.6 * dt;

    if (p.y < lo) {
      p.y += span;
      p.x = (Math.random() - 0.5) * 28;
      p.z = (Math.random() - 0.5) * 14;
    }
    if (p.y > hi) p.y = lo;

    _e.set(p.rx, p.ry + t * 0.2, p.rz);
    _q.setFromEuler(_e);
    _v.set(p.x, p.y, p.z);
    _s.setScalar(p.s);
    _m.compose(_v, _q, _s);
    mesh.setMatrixAt(i, _m);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/* ---------- pollen / bokeh ---------- */

export function makePollen(count, yTop, yBottom, width = 26) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const data = [];
  const span = yTop - yBottom;
  const cols = [
    new THREE.Color(0xffcf8a),
    new THREE.Color(0xff9ec4),
    new THREE.Color(0x9be8ff),
    new THREE.Color(0xc9ffe6),
    new THREE.Color(0xd7c4ff),
  ];

  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * width;
    const y = yBottom + Math.random() * span;
    const z = (Math.random() - 0.5) * 12;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    const c = cols[i % cols.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    data.push({ baseX: x, y, baseZ: z, ph: Math.random() * Math.PI * 2, amp: 0.2 + Math.random() * 0.8 });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    map: SOFT,
    size: 0.42,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, data };
}

export function updatePollen(pollen, t) {
  const pos = pollen.points.geometry.attributes.position;
  const arr = pos.array;
  for (let i = 0; i < pollen.data.length; i++) {
    const d = pollen.data[i];
    arr[i * 3] = d.baseX + Math.sin(t * 0.22 + d.ph) * d.amp;
    arr[i * 3 + 1] = d.y + Math.cos(t * 0.16 + d.ph * 1.7) * d.amp * 0.6;
    arr[i * 3 + 2] = d.baseZ + Math.sin(t * 0.18 + d.ph) * d.amp * 0.5;
  }
  pos.needsUpdate = true;
}

/* ---------- a garden for the finale ---------- */

export function makeGarden(centerY) {
  const group = new THREE.Group();

  const spots = [
    [-6.2, 1.4, -1.2, 1.5, 0],
    [-4.6, -2.1, 0.4, 2.1, 2],
    [-2.4, 2.6, -2.4, 1.2, 5],
    [2.2, 2.4, -2.0, 1.35, 3],
    [4.4, -1.6, 0.6, 2.0, 1],
    [6.4, 1.8, -1.4, 1.4, 4],
    [-1.1, -3.1, 1.4, 1.6, 4],
    [1.6, -3.4, 1.0, 1.8, 0],
    [0.2, 3.6, -3.2, 1.0, 2],
  ];

  const flowers = [];
  spots.forEach(([x, y, z, s, pal]) => {
    const f = makeFlower({ palette: pal, scale: s, petals: 6 + (pal % 3) });
    f.position.set(x, centerY + y, z);
    group.add(f);
    flowers.push(f);
  });

  return { group, flowers };
}
