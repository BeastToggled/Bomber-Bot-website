import * as THREE from '../vendor/three.module.js';
import { PROJECTS } from './data.js';
import { createCards, updateCards, glowTexture } from './cards.js';

export const TRAVEL = 196;
const START_Z = 7;

const BOKEH_VERT = `
attribute float aSize;
attribute vec3 aColor;
uniform float uTime;
uniform float uDpr;
varying vec3 vColor;
void main() {
  vColor = aColor;
  vec3 pos = position;
  pos.x += sin(uTime * 0.18 + position.y * 0.35) * 0.5;
  pos.y += cos(uTime * 0.15 + position.x * 0.3) * 0.4;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = aSize * uDpr * (260.0 / max(1.0, -mv.z));
  gl_Position = projectionMatrix * mv;
}`;

const BOKEH_FRAG = `
varying vec3 vColor;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d);
  if (r > 0.5) discard;
  float core = smoothstep(0.5, 0.1, r);
  float ring = smoothstep(0.5, 0.4, r) - smoothstep(0.4, 0.32, r);
  vec3 col = vColor + ring * 0.25;
  gl_FragColor = vec4(col, core * 0.5);
}`;

function makeBokeh(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const palette = [
    new THREE.Color('#dfe9ff'),
    new THREE.Color('#7ef2ff'),
    new THREE.Color('#ffd479'),
    new THREE.Color('#c08bff'),
    new THREE.Color('#ffffff'),
  ];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 76;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 50;
    pos[i * 3 + 2] = 18 - Math.random() * 250;
    const c = palette[Math.floor(Math.random() * palette.length)];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    size[i] = 0.6 + Math.pow(Math.random(), 2.4) * 6.5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDpr: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: BOKEH_VERT,
    fragmentShader: BOKEH_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 1;
  return points;
}

function makeRing(glowTex) {
  const group = new THREE.Group();
  const mat = (opacity) =>
    new THREE.MeshBasicMaterial({
      color: 0xdfe6ff,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  const outer = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.02, 10, 160), mat(0.7));
  const mid = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.012, 8, 6), mat(0.42));
  mid.rotation.z = Math.PI / 6;
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.014, 8, 6), mat(0.55));
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color('#6fe6ff'),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.set(6.5, 6.5, 1);
  group.add(glow, outer, mid, inner);
  group.position.set(0, 0, -1);
  group.userData.spin = [outer, mid, inner];
  return group;
}

function makeBlooms(scene, glowTex) {
  const colors = ['#7ef2ff', '#ffd479', '#c08bff', '#8ff7c8', '#ff8a3d'];
  const blooms = [];
  for (let i = 0; i < 34; i++) {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(colors[i % colors.length]),
      transparent: true,
      opacity: 0.12 + Math.random() * 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const s = new THREE.Sprite(mat);
    const z = 10 - Math.random() * 200;
    const edge = Math.random() > 0.5 ? 1 : -1;
    s.position.set(edge * (9 + Math.random() * 14), (Math.random() - 0.5) * 16, z);
    const scale = 4 + Math.random() * 9;
    s.scale.set(scale, scale, 1);
    s.renderOrder = 2;
    s.userData.phase = Math.random() * Math.PI * 2;
    s.userData.scale = scale;
    scene.add(s);
    blooms.push(s);
  }
  return blooms;
}

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
  camera.position.set(0, 0, START_Z);

  const glowTex = glowTexture();
  const bokeh = makeBokeh(1250);
  const ring = makeRing(glowTex);
  const blooms = makeBlooms(scene, glowTex);
  scene.add(bokeh, ring);

  const cards = createCards(scene, PROJECTS, glowTex);
  const meshes = cards.map((c) => c.mesh);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(0, 0);
  let hoverIndex = -1;

  function setSize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 720 ? 66 : 45;
    camera.updateProjectionMatrix();

    const narrow = w < 720;
    cards.forEach((card) => {
      card.group.position.x = card.baseX * (narrow ? 0.22 : 1);
      card.baseScale = narrow ? 0.48 : 1;
    });
  }

  function update(p, time, pointerState, reduced) {
    const camZ = START_Z - p * TRAVEL;
    pointer.set(pointerState.x, pointerState.y);

    const driftX = reduced ? 0 : Math.sin(time * 0.11) * 0.28;
    const driftY = reduced ? 0 : Math.cos(time * 0.09) * 0.18;
    camera.position.set(driftX + pointerState.x * 0.35, driftY - pointerState.y * 0.3, camZ);
    camera.lookAt(pointerState.x * 0.7, -pointerState.y * 0.5 - 0.05, camZ - 30);

    bokeh.material.uniforms.uTime.value = time;

    ring.rotation.z = time * 0.08;
    ring.position.y = reduced ? 0 : Math.sin(time * 0.4) * 0.05;

    for (const b of blooms) {
      const pulse = reduced ? 1 : 1 + Math.sin(time * 0.4 + b.userData.phase) * 0.06;
      b.scale.set(b.userData.scale * pulse, b.userData.scale * pulse, 1);
    }

    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes.filter((m) => m.visible), false)[0];
    hoverIndex = hit ? hit.object.userData.index : -1;

    const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
    const gate = ramp(p, 0.225, 0.30) * (1 - ramp(p, 0.87, 0.93));

    updateCards(cards, camZ, time, hoverIndex, reduced, gate);
    return hoverIndex;
  }

  function render() {
    renderer.render(scene, camera);
  }

  function setFilter(fn) {
    cards.forEach((card) => {
      card.match = fn(PROJECTS[card.index]);
    });
  }

  return { renderer, scene, camera, cards, update, render, setSize, setFilter, get hoverIndex() { return hoverIndex; } };
}
