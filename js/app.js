import * as THREE from '../vendor/three.module.js';
import { FEATURED, DIRECTORY, TOTAL_COMMANDS, TOTAL_GROUPS } from './data.js';
import {
  makeFlower,
  updateFlower,
  makePetalRain,
  updatePetalRain,
  makePollen,
  updatePollen,
  makeGarden,
} from './flora.js';

/* ============================================================
   helpers
   ============================================================ */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const pad2 = (n) => String(n).padStart(2, '0');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ACCENTS = ['#7ef2ff', '#a78bfa', '#e4ff6b'];

/* ============================================================
   dom
   ============================================================ */

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const loader = $('loader');
const loaderFill = $('loaderFill');
const loaderPct = $('loaderPct');
const hero = $('hero');
const spineHud = $('spineHud');
const rail = document.querySelector('.rail');
const railFill = $('railFill');
const hint = document.querySelector('.scroll-hint');
const outro = $('outro');
const cmdIndex = $('cmdIndex');
const cmdCat = $('cmdCat');
const cmdName = $('cmdName');
const cmdDesc = $('cmdDesc');
const cmdBar = $('cmdBar');
const scrollSpace = $('scrollSpace');
const overlay = $('indexOverlay');
const indexGrid = $('indexGrid');
const indexSearch = $('indexSearch');
const indexCount = $('indexCount');
const cursor = $('cursor');
const cursorLabel = $('cursorLabel');

let scrollMax = 1;
let targetP = 0;
let p = 0;

/* ============================================================
   loader / boot
   ============================================================ */

let progress = 0;
function setProgress(v) {
  progress = Math.max(progress, v);
  loaderFill.style.width = progress + '%';
  loaderPct.textContent = Math.round(progress) + '%';
}

function ready() {
  setProgress(100);
  updateScrollMetrics();
  if (!location.hash) window.scrollTo(0, 0);
  setTimeout(() => {
    loader.classList.add('done');
  }, 420);
}

async function boot() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  buildIndex();
  buildStats();
  wireUI();
  setProgress(10);

  try {
    await Promise.all([
      document.fonts.load('600 96px "Space Grotesk"'),
      document.fonts.load('400 24px "JetBrains Mono"'),
      document.fonts.ready,
    ]);
  } catch (e) { /* fonts are optional */ }
  setProgress(26);

  const ok = initThree();
  if (!ok) {
    document.body.classList.add('no-webgl');
    const note = document.createElement('p');
    note.className = 'no-webgl-note';
    note.textContent = 'WebGL unavailable — open the command index to browse the stack.';
    document.body.appendChild(note);
    ready();
    return;
  }

  setProgress(44);
  await nextFrame();
  buildSpine();
  setProgress(62);
  await nextFrame();
  buildPanels();
  setProgress(74);
  await nextFrame();
  buildFlora();
  setProgress(84);
  await nextFrame();
  layout();
  try { renderer.compile(scene, camera); } catch (e) {}
  setProgress(92);
  startLoop();
  ready();
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

/* ============================================================
   three scene
   ============================================================ */

let renderer, scene, camera;
let panelMeshes = [];
let spineGroup, filaments, dust, spineGlow = [];
let flowers = [];
let petalRain, pollen, garden;
const SPACING = 6.2;
const START_Y = 3.5;
const CAM_Z = 10.5;
const TRAVEL = (FEATURED.length - 1) * SPACING + 7;
const cameraState = { x: 0, y: 0, tx: 0, ty: 0 };
let hovered = null;

function initThree() {
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (e) {
    return false;
  }
  if (!renderer) return false;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05060a, 0.016);

  camera = new THREE.PerspectiveCamera(
    window.innerWidth < 700 ? 62 : 50,
    window.innerWidth / window.innerHeight,
    0.1,
    400
  );
  camera.position.set(0, START_Y, CAM_Z);
  camera.lookAt(0, START_Y - 0.7, 0);
  return true;
}

/* ---------- glow texture ---------- */

function glowTexture() {
  const s = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const GLOW = glowTexture();

function sprite(color, opacity, scale) {
  const mat = new THREE.SpriteMaterial({
    map: GLOW,
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scale, scale, 1);
  return sp;
}

/* ---------- spine ---------- */

function buildSpine() {
  const endY = -(FEATURED.length - 1) * SPACING - 26;
  const startY = 14;
  const span = startY - endY;
  spineGroup = new THREE.Group();

  // core rail
  const core = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, startY, 0),
      new THREE.Vector3(0, endY, 0),
    ]),
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  spineGroup.add(core);

  // side rails
  [-1.15, 1.15].forEach((x) => {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, startY, 0),
        new THREE.Vector3(x, endY, 0),
      ]),
      new THREE.LineBasicMaterial({
        color: 0x7fd8ff,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    spineGroup.add(line);
  });

  // soft light column behind the rails
  const colCv = document.createElement('canvas');
  colCv.width = 64;
  colCv.height = 8;
  const cg = colCv.getContext('2d');
  const cgrad = cg.createLinearGradient(0, 0, 64, 0);
  cgrad.addColorStop(0, 'rgba(255,255,255,0)');
  cgrad.addColorStop(0.5, 'rgba(255,255,255,0.65)');
  cgrad.addColorStop(1, 'rgba(255,255,255,0)');
  cg.fillStyle = cgrad;
  cg.fillRect(0, 0, 64, 8);
  const colTex = new THREE.CanvasTexture(colCv);
  colTex.colorSpace = THREE.SRGBColorSpace;

  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(5, span),
    new THREE.MeshBasicMaterial({
      map: colTex,
      color: 0x63d9ff,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  haze.position.set(0, (startY + endY) / 2, -0.9);
  spineGroup.add(haze);

  const hazeWide = haze.clone();
  hazeWide.material = haze.material.clone();
  hazeWide.material.color = new THREE.Color(0x8b6bff);
  hazeWide.material.opacity = 0.05;
  hazeWide.scale.set(2.6, 1, 1);
  hazeWide.position.z = -1.2;
  spineGroup.add(hazeWide);

  // vertebra ribs (horizontal rungs, gradient cyan -> violet)
  const step = 1.55;
  const ribs = Math.floor(span / step);
  const pos = [];
  const col = [];
  const cyan = new THREE.Color(0x7ef2ff);
  const violet = new THREE.Color(0xa78bfa);
  const lime = new THREE.Color(0xe4ff6b);
  const c = new THREE.Color();

  for (let r = 0; r < ribs; r++) {
    const t = r / (ribs - 1);
    const y = startY - t * span;
    const wide = r % 5 === 0 ? 1.05 : 0.82;
    c.copy(cyan).lerp(violet, t);
    if (r % 30 === 0) c.lerp(lime, 0.6);
    const k = r % 5 === 0 ? 1 : 0.55;
    pos.push(-wide, y, 0, wide, y, 0);
    col.push(c.r * k, c.g * k, c.b * k, c.r * k, c.g * k, c.b * k);
  }

  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  ribGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  spineGroup.add(new THREE.LineSegments(
    ribGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  ));

  // soft markers where the panels dock to the spine
  FEATURED.forEach((item, i) => {
    const accent = ACCENTS[i % ACCENTS.length];
    const sp = sprite(accent, 0.14, 3.2);
    sp.position.set(0, -i * SPACING + ((i % 3) - 1) * 0.18, 0);
    spineGroup.add(sp);
    spineGlow.push(sp);
  });

  scene.add(spineGroup);

  // paired filaments, offset from the axis
  filaments = new THREE.Group();
  for (let k = 0; k < 2; k++) {
    const pts = [];
    const steps = 700;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = startY - t * span;
      const side = k === 0 ? -1 : 1;
      pts.push(new THREE.Vector3(
        side * (1.7 + Math.sin(y * 0.34) * 0.1),
        y,
        0.35 * Math.cos(y * 0.28)
      ));
    }
    filaments.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: k === 0 ? 0x9fd6ff : 0xb9a1ff,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    ));
  }
  scene.add(filaments);

  // dust
  const count = 900;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = (Math.random() - 0.5) * 34;
    arr[i * 3 + 1] = startY + 12 - Math.random() * (span + 24);
    arr[i * 3 + 2] = (Math.random() - 0.5) * 20;
  }
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  dust = new THREE.Points(
    dgeo,
    new THREE.PointsMaterial({
      color: 0xa9d8ff,
      size: 0.055,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(dust);
}

/* ---------- panels ---------- */

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lh;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, lineY);
}

function panelTexture(item, i) {
  const W = 1024;
  const H = 512;
  const S = 0.75;
  const cv = document.createElement('canvas');
  cv.width = W * S;
  cv.height = H * S;
  const g = cv.getContext('2d');
  g.scale(S, S);
  const accent = ACCENTS[i % ACCENTS.length];

  g.fillStyle = 'rgba(10,12,18,0.96)';
  g.fillRect(0, 0, W, H);

  const top = g.createLinearGradient(0, 0, W, 0);
  top.addColorStop(0, accent);
  top.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  top.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = top;
  g.fillRect(0, 0, W, 3);

  g.strokeStyle = 'rgba(255,255,255,0.15)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, W - 2, H - 2);

  // watermark number
  g.save();
  g.font = '700 300px "Space Grotesk"';
  g.textAlign = 'right';
  g.fillStyle = accent;
  g.globalAlpha = 0.06;
  g.fillText(pad2(i + 1), W - 30, H - 8);
  g.restore();

  // top labels
  g.textAlign = 'left';
  g.font = '400 22px "JetBrains Mono"';
  g.fillStyle = 'rgba(255,255,255,0.4)';
  g.fillText(`NODE ${pad2(i + 1)} / ${pad2(FEATURED.length)}`, 44, 62);

  g.textAlign = 'right';
  g.fillStyle = accent;
  g.font = '400 21px "JetBrains Mono"';
  g.fillText(item.cat.toUpperCase(), W - 44, 62);

  // name
  g.textAlign = 'left';
  g.fillStyle = '#ffffff';
  g.font = '600 90px "Space Grotesk"';
  g.fillText('/' + item.c, 44, 224);

  // rule
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.fillRect(44, 264, W - 88, 1);

  // description
  g.font = '400 29px "Space Grotesk"';
  g.fillStyle = 'rgba(255,255,255,0.74)';
  wrapText(g, item.d, 44, 324, W - 110, 42);

  // footer
  g.font = '400 19px "JetBrains Mono"';
  g.fillStyle = 'rgba(255,255,255,0.26)';
  g.fillText('BOMBERBOT // V22', 44, H - 38);

  // corner ticks
  g.strokeStyle = accent;
  g.lineWidth = 3;
  g.globalAlpha = 0.8;
  const t = 18;
  g.beginPath();
  g.moveTo(44, 44 + t); g.lineTo(44, 44); g.lineTo(44 + t, 44);
  g.moveTo(W - 44 - t, 44); g.lineTo(W - 44, 44); g.lineTo(W - 44, 44 + t);
  g.moveTo(44, H - 44 - t); g.lineTo(44, H - 44); g.lineTo(44 + t, H - 44);
  g.moveTo(W - 44 - t, H - 44); g.lineTo(W - 44, H - 44); g.lineTo(W - 44, H - 44 - t);
  g.stroke();
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function buildPanels() {
  const geo = new THREE.PlaneGeometry(4.6, 2.3);
  const edgeGeo = new THREE.EdgesGeometry(geo);

  FEATURED.forEach((item, i) => {
    const accent = ACCENTS[i % ACCENTS.length];
    const side = i % 2 === 0 ? 1 : -1;
    const baseY = ((i % 3) - 1) * 0.18;

    const group = new THREE.Group();
    group.position.set(0, -i * SPACING + baseY, i % 2 === 0 ? -0.45 : 0.45);
    group.userData = { index: i, side, baseY, hover: 0, z: group.position.z };

    const mat = new THREE.MeshBasicMaterial({
      map: panelTexture(item, i),
      transparent: true,
      opacity: 1,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;
    mesh.userData.index = i;
    group.add(mesh);

    const edge = new THREE.LineSegments(
      edgeGeo,
      new THREE.LineBasicMaterial({
        color: new THREE.Color(accent),
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
      })
    );
    edge.renderOrder = 3;
    group.add(edge);

    const glow = sprite(accent, 0.2, 5);
    glow.scale.set(6, 3.4, 1);
    glow.position.z = -0.25;
    glow.renderOrder = 1;
    group.add(glow);

    const connector = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(1, 0, 0),
      ]),
      new THREE.LineBasicMaterial({
        color: new THREE.Color(accent),
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(connector);

    group.userData.mesh = mesh;
    group.userData.glow = glow;
    group.userData.connector = connector;
    group.userData.edge = edge;
    group.userData.mesh.material.needsUpdate = true;

    scene.add(group);
    panelMeshes.push(mesh);
    mesh.userData.group = group;
  });
}

/* ---------- flora ---------- */

function buildFlora() {
  const lastY = panelY(FEATURED.length - 1);

  // blooms flanking the hero
  const mobile = window.innerWidth < 700;
  const heroSpots = mobile
    ? [
        [-3.5, START_Y + 3.4, -6.4, 1.45, 0],
        [3.3, START_Y + 2.4, -6.8, 1.25, 2],
        [-3.1, START_Y - 2.8, -5.8, 1.15, 4],
        [3.5, START_Y - 3.2, -6.6, 1.05, 3],
      ]
    : [
        [-11.2, START_Y - 2.8, -8.6, 2.2, 0],
        [-9.8, START_Y - 6.0, -7.2, 1.5, 4],
        [9.2, START_Y + 2.4, -7.5, 2.1, 2],
        [8.0, START_Y - 0.8, -5.5, 1.4, 3],
        [10.6, START_Y - 3.4, -9.0, 1.8, 5],
      ];

  // blooms tucked alongside the spine
  const side = [2, 4, 6, 8, 11, 13, 16, 19, 22];
  const spineSpots = side.map((i, n) => {
    const dir = n % 2 === 0 ? 1 : -1;
    return [
      dir * (mobile ? 2.35 : 4.6 + (n % 3) * 0.85),
      panelY(i) + ((n % 4) - 1.5) * 0.85,
      -2.4 + (n % 3) * 0.8,
      mobile ? 0.9 + (n % 3) * 0.15 : 0.95 + (n % 4) * 0.22,
      (n * 2) % 6,
    ];
  });

  [...heroSpots, ...spineSpots].forEach(([x, y, z, s, pal], n) => {
    const f = makeFlower({
      palette: pal,
      scale: s,
      petals: 6 + (pal % 3),
      layers: n < heroSpots.length ? 3 : 2,
    });
    f.position.set(x, y, z);
    scene.add(f);
    flowers.push(f);
  });

  // finale garden
  garden = makeGarden(lastY - 1.6);
  scene.add(garden.group);
  flowers.push(...garden.flowers);

  pollen = makePollen(260, START_Y + 12, lastY - 30, 30);
  scene.add(pollen.points);

  petalRain = makePetalRain(110, START_Y + 10, lastY - 30);
  scene.add(petalRain.mesh);
}

/* ---------- layout ---------- */

let panelScale = 1;
let panelOffset = 3.45;

function layout() {
  if (!renderer) return;
  renderer.setSize(window.innerWidth, window.innerHeight);
  const w = window.innerWidth;
  camera.aspect = w / window.innerHeight;
  camera.fov = w < 700 ? 62 : w < 1000 ? 56 : 50;
  camera.updateProjectionMatrix();

  panelScale = w < 700 ? 0.6 : w < 1000 ? 0.8 : 0.92;
  panelOffset = w < 700 ? 1.18 : w < 1000 ? 2.5 : 3.45;

  panelMeshes.forEach((mesh) => {
    const g = mesh.userData.group;
    const side = g.userData.side;
    g.position.x = side * panelOffset;
    g.rotation.y = side > 0 ? -0.26 : 0.26;
    g.rotation.z = (side > 0 ? -1 : 1) * 0.008;
    g.scale.setScalar(panelScale);

    const s = panelScale;
    g.userData.glow.scale.set(6 * s, 3.4 * s, 1);

    const inner = -side * 2.3 * s;
    const spineX = -side * panelOffset;
    g.userData.connector.geometry.setFromPoints([
      new THREE.Vector3(spineX, 0, 0),
      new THREE.Vector3(inner, 0, 0),
    ]);
    g.userData.connector.geometry.computeBoundingSphere();
  });

  updateScrollMetrics();
}

function updateScrollMetrics() {
  scrollSpace.style.height = `${FEATURED.length * 78 + 110}vh`;
  scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  targetP = clamp(window.scrollY / scrollMax, 0, 1);
}

function camYFor(pv) {
  return START_Y - pv * TRAVEL;
}

function panelY(i) {
  return -i * SPACING + ((i % 3) - 1) * 0.18;
}

function pForIndex(i) {
  return clamp(Math.max(0.045, (START_Y - panelY(i) - 1.6) / TRAVEL), 0, 1);
}

/* ============================================================
   render loop
   ============================================================ */

let hudIndex = -1;
let outroShown = false;
let lastT = 0;

function startLoop() {
  requestAnimationFrame(frame);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  const t = now / 1000;

  if (window.__spine && window.__spine.paused) {
    requestAnimationFrame(frame);
    return;
  }

  const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 6);
  p += (targetP - p) * k;
  if (Math.abs(targetP - p) < 0.00005) p = targetP;

  const camY = camYFor(p);

  // mouse parallax
  const ease = 1 - Math.exp(-dt * 3.2);
  cameraState.x = lerp(cameraState.x, cameraState.tx, ease);
  cameraState.y = lerp(cameraState.y, cameraState.ty, ease);

  camera.position.x = cameraState.x * 0.7;
  camera.position.y = camY + cameraState.y * 0.22;
  camera.position.z = CAM_Z;
  camera.lookAt(cameraState.x * 0.35, camY - 0.7 + cameraState.y * 0.1, 0);
  if (!reduceMotion) camera.rotateZ(cameraState.x * 0.012);

  // panels
  let nearest = 0;
  let nearestDist = Infinity;

  for (const mesh of panelMeshes) {
    const g = mesh.userData.group;
    const d = camY - g.position.y;
    let a = smooth(-3.4, -0.6, d) * (1 - smooth(19, 30, d));
    a *= smooth(0.004, 0.035, p);
    a *= 1 - smooth(0.925, 0.958, p);

    if (a < 0.01) {
      mesh.material.opacity = 0;
      g.visible = false;
      continue;
    }
    g.visible = true;

    const hoverTarget = hovered === mesh ? 1 : 0;
    g.userData.hover = lerp(g.userData.hover, hoverTarget, 1 - Math.exp(-dt * 8));
    const hov = g.userData.hover;

    const swayX = reduceMotion ? 0 : Math.sin(t * 0.55 + g.userData.index * 1.7) * 0.04;
    const swayY = reduceMotion ? 0 : Math.cos(t * 0.45 + g.userData.index * 1.3) * 0.04;
    g.position.x = g.userData.side * panelOffset + swayX - g.userData.side * hov * 0.1;
    g.position.z = g.userData.z + hov * 0.3;
    g.position.y = panelY(g.userData.index) + swayY;
    g.scale.setScalar(panelScale * (1 + hov * 0.03));

    mesh.material.opacity = a;
    g.userData.edge.material.opacity = 0.55 * a;
    g.userData.glow.material.opacity = (0.2 + hov * 0.18) * a;
    g.userData.glow.scale.set(6 * panelScale * (1 + hov * 0.03), 3.4 * panelScale * (1 + hov * 0.03), 1);
    g.userData.connector.material.opacity = (0.28 + hov * 0.2) * a;

    if (Math.abs(d) < nearestDist) { nearestDist = Math.abs(d); nearest = g.userData.index; }
  }

  if (!reduceMotion) {
    dust.rotation.y = t * 0.004;
    flowers.forEach((f) => updateFlower(f, t));
    if (pollen) updatePollen(pollen, t);
    if (petalRain) updatePetalRain(petalRain, dt, t, camY);
    spineGlow.forEach((sp, i) => {
      sp.material.opacity = 0.1 + Math.sin(t * 1.3 + i * 0.7) * 0.04;
    });
  }

  renderer.render(scene, camera);

  // ---- UI state ----
  const outgoing = smooth(0.004, 0.055, p);
  hero.style.opacity = String(1 - outgoing);
  hero.style.transform = `translateY(${-outgoing * 40}px)`;
  hero.style.visibility = outgoing > 0.985 ? 'hidden' : 'visible';

  const showOutro = p > 0.935;
  const inSpine = p > 0.02 && p < 0.965 && !showOutro;
  spineHud.classList.toggle('on', inSpine);
  rail.classList.toggle('on', p > 0.02 && !showOutro);
  hint.classList.toggle('on', p > 0.02 && p < 0.86);

  railFill.style.height = (p * 100).toFixed(2) + '%';
  cmdBar.style.width = ((nearest + 1) / FEATURED.length) * 100 + '%';

  if (nearest !== hudIndex) {
    hudIndex = nearest;
    const item = FEATURED[nearest];
    cmdIndex.textContent = `${pad2(nearest + 1)} / ${pad2(FEATURED.length)}`;
    cmdCat.textContent = item.cat;
    cmdName.textContent = '/' + item.c;
    cmdDesc.textContent = item.d;
  }

  if (showOutro !== outroShown) {
    outroShown = showOutro;
    outro.classList.toggle('on', showOutro);
    if (showOutro) animateStats();
  }

  requestAnimationFrame(frame);
}

/* ============================================================
   stats count-up
   ============================================================ */

let statsDone = false;
function animateStats() {
  if (statsDone) return;
  statsDone = true;
  const targets = [
    ['statCommands', TOTAL_COMMANDS],
    ['statGroups', TOTAL_GROUPS],
  ];
  const start = performance.now();
  const dur = 1400;
  function tick(now) {
    const q = smooth(0, 1, clamp((now - start) / dur, 0, 1));
    for (const [id, val] of targets) {
      $(id).textContent = pad2(Math.round(val * q));
    }
    if (q < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* ============================================================
   input
   ============================================================ */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDown = null;

window.addEventListener('scroll', () => {
  targetP = clamp(window.scrollY / scrollMax, 0, 1);
}, { passive: true });

window.addEventListener('resize', layout);

window.addEventListener('pointermove', (e) => {
  const nx = (e.clientX / window.innerWidth) * 2 - 1;
  const ny = -(e.clientY / window.innerHeight) * 2 + 1;
  cameraState.tx = nx;
  cameraState.ty = ny;
  pointer.x = nx;
  pointer.y = ny;
  moveCursor(e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
  pointerDown = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointerup', (e) => {
  if (!pointerDown) return;
  const dist = Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y);
  pointerDown = null;
  if (dist > 8 || !hovered) return;
  const idx = hovered.userData.index;
  window.scrollTo({ top: pForIndex(idx) * scrollMax, behavior: reduceMotion ? 'auto' : 'smooth' });
});

/* ============================================================
   UI wiring
   ============================================================ */

function wireUI() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'index') openIndex();
    if (action === 'close-index') closeIndex();
    if (action === 'top') {
      if (overlay.classList.contains('open')) closeIndex();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    if (action === 'enter') {
      window.scrollTo({ top: scrollMax * 0.06, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    if (action === 'stats') {
      window.scrollTo({ top: scrollMax, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    if (action === 'about') {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeIndex();
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeIndex();
  });

  indexSearch.addEventListener('input', filterIndex);

  // custom cursor
  if (window.matchMedia('(pointer: fine)').matches) {
    document.body.classList.add('custom-cursor');
    document.addEventListener('pointermove', (e) => {
      if (!cursor.classList.contains('on')) cursor.classList.add('on');
      moveCursor(e.clientX, e.clientY);
    });
    document.addEventListener('pointerleave', () => cursor.classList.remove('on'));

    document.addEventListener('pointerover', (e) => {
      const hit = e.target.closest('button, a, input');
      if (hit) {
        cursor.classList.add('hover');
        cursorLabel.textContent = hit.tagName === 'INPUT' ? 'type' : 'open';
      } else if (!hovered) {
        cursor.classList.remove('hover');
      }
    });

    window.addEventListener('pointerdown', () => cursor.classList.add('press'));
    window.addEventListener('pointerup', () => cursor.classList.remove('press'));
  }

  updateClock();
  setInterval(updateClock, 1000);
}

let cursorX = 0, cursorY = 0, cursorTX = 0, cursorTY = 0;
function moveCursor(x, y) {
  cursorTX = x;
  cursorTY = y;
  if (!cursor.classList.contains('on')) cursor.classList.add('on');
}
(function cursorLoop() {
  cursorX = lerp(cursorX, cursorTX, 0.22);
  cursorY = lerp(cursorY, cursorTY, 0.22);
  cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
  requestAnimationFrame(cursorLoop);
})();

function updateClock() {
  const d = new Date();
  $('clock').textContent = [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map((n) => pad2(n))
    .join(':');
}

/* ============================================================
   index overlay
   ============================================================ */

function buildIndex() {
  const frag = document.createDocumentFragment();
  DIRECTORY.forEach((group) => {
    const sec = document.createElement('section');
    sec.className = 'index-group';
    sec.dataset.group = group.name.toLowerCase();

    const h = document.createElement('h3');
    h.innerHTML = `${group.name} <span>${pad2(group.items.length)}</span>`;
    sec.appendChild(h);

    group.items.forEach(([name, desc]) => {
      const onSpine = FEATURED.some((f) => f.c.toLowerCase() === name.toLowerCase());
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'cmd-row' + (onSpine ? ' is-linked' : '');
      row.dataset.cmd = name.toLowerCase();
      row.dataset.desc = desc.toLowerCase();
      row.innerHTML = `<b>${name}</b><span>${desc}</span>${onSpine ? '<i class="link-dot" aria-hidden="true"></i>' : ''}`;
      row.addEventListener('click', () => {
        const idx = FEATURED.findIndex((f) => f.c.toLowerCase() === name.toLowerCase());
        closeIndex();
        if (idx >= 0) {
          setTimeout(() => {
            window.scrollTo({ top: pForIndex(idx) * scrollMax, behavior: reduceMotion ? 'auto' : 'smooth' });
          }, 260);
        }
      });
      sec.appendChild(row);
    });

    frag.appendChild(sec);
  });

  indexGrid.appendChild(frag);
  $('indexTotal').textContent = `${TOTAL_COMMANDS} commands / ${TOTAL_GROUPS} categories`;
  indexCount.textContent = `${TOTAL_COMMANDS} commands`;
}

let overlayTimer = 0;
function openIndex() {
  clearTimeout(overlayTimer);
  overlay.hidden = false;
  requestAnimationFrame(() => overlay.classList.add('open'));
  document.body.classList.add('locked');
  setTimeout(() => indexSearch.focus({ preventScroll: true }), 120);
}

function closeIndex() {
  overlay.classList.remove('open');
  document.body.classList.remove('locked');
  indexSearch.value = '';
  filterIndex();
  clearTimeout(overlayTimer);
  overlayTimer = setTimeout(() => { overlay.hidden = true; }, 380);
}

function filterIndex() {
  const q = indexSearch.value.trim().toLowerCase();
  let count = 0;
  indexGrid.querySelectorAll('.index-group').forEach((sec) => {
    let visible = 0;
    sec.querySelectorAll('.cmd-row').forEach((row) => {
      const hit = !q || row.dataset.cmd.includes(q) || row.dataset.desc.includes(q) || sec.dataset.group.includes(q);
      row.style.display = hit ? '' : 'none';
      if (hit) visible++;
    });
    sec.style.display = visible ? '' : 'none';
    count += visible;
  });

  let empty = indexGrid.querySelector('.index-empty');
  if (!count) {
    if (!empty) {
      empty = document.createElement('div');
      empty.className = 'index-empty';
      empty.textContent = 'No command matches that.';
      indexGrid.appendChild(empty);
    }
  } else if (empty) {
    empty.remove();
  }

  indexCount.textContent = `${count} ${count === 1 ? 'command' : 'commands'}`;
}

function buildStats() {
  $('statCommands').textContent = pad2(TOTAL_COMMANDS);
  $('statGroups').textContent = pad2(TOTAL_GROUPS);
  $('indexTotal').textContent = `${TOTAL_COMMANDS} commands / ${TOTAL_GROUPS} categories`;
}

/* ============================================================
   hover raycast
   ============================================================ */

(function hoverLoop() {
  if (renderer && panelMeshes.length) {
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(panelMeshes, false);
    const next = hits.length ? hits[0].object : null;
    if (next !== hovered) {
      hovered = next;
      if (hovered) {
        cursor.classList.add('hover');
        cursorLabel.textContent = 'jump';
      } else {
        cursor.classList.remove('hover');
      }
    }
  }
  requestAnimationFrame(hoverLoop);
})();

/* ============================================================
   go
   ============================================================ */

window.__spine = {
  paused: false,
  snap(v) { targetP = v; p = v; },
  get renderer() { return renderer; },
  get scene() { return scene; },
  get camera() { return camera; },
  get panels() { return panelMeshes; },
  get hovered() { return hovered; },
};

boot();
