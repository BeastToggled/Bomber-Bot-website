import * as THREE from '../vendor/three.module.js?v=22.4';
import { COMMANDS, CATEGORIES, FEATURED } from './data.js?v=22.4';
import { createCards, updateCards, glowTexture, SPACING, STEP } from './cards.js?v=22.4';
import {
  makeFlowerTextures,
  makeSpineFlora,
  updateSpineFlora,
  makeHeroBloom,
  updateHeroBloom,
  makePetalRain,
  updatePetalRain,
  makePollen,
} from './flora.js?v=22.4';

const BOKEH_VERT = `
attribute float aSize;
attribute vec3 aColor;
uniform float uTime;
uniform float uDpr;
varying vec3 vColor;
void main() {
  vColor = aColor;
  vec3 pos = position;
  pos.x += sin(uTime * 0.16 + position.y * 0.4) * 0.5;
  pos.y += cos(uTime * 0.13 + position.x * 0.3) * 0.4;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = aSize * uDpr * (250.0 / max(1.0, -mv.z));
  gl_Position = projectionMatrix * mv;
}`;

const BOKEH_FRAG = `
varying vec3 vColor;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d);
  if (r > 0.5) discard;
  float core = smoothstep(0.5, 0.08, r);
  float ring = smoothstep(0.5, 0.4, r) - smoothstep(0.4, 0.31, r);
  vec3 col = vColor + ring * 0.3;
  gl_FragColor = vec4(col, core * 0.42);
}`;

function makeBokeh(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const palette = ['#dfe9ff', '#7ef2ff', '#ffd479', '#c08bff', '#ffc9f2', '#ffffff'].map((c) => new THREE.Color(c));

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 40;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 26;
    pos[i * 3 + 2] = 14 - Math.random() * 46;
    const c = palette[Math.floor(Math.random() * palette.length)];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    size[i] = 0.5 + Math.pow(Math.random(), 2.6) * 5.2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDpr: { value: Math.min(window.devicePixelRatio || 1, 2) } },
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

function makeSpineRail(commands, glowTex) {
  const height = (commands.length - 1) * SPACING + 14;
  const group = new THREE.Group();

  const rail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, height, 8, 1),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#9ad7ff'),
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    })
  );
  rail.position.y = -height / 2 + 7;
  rail.renderOrder = 2;
  group.add(rail);

  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#bfe9ff'),
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });

  for (let i = 0; i < commands.length; i += 2) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.008, 6, 96), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -i * SPACING;
    ring.renderOrder = 2;
    group.add(ring);
  }

  // soft halo down the middle
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: new THREE.Color(i % 2 ? '#ffd6e8' : '#c9fbff'),
        transparent: true,
        opacity: 0.07,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    s.position.y = -height * (0.12 + (i / 4) * 0.8);
    s.scale.set(3.6, 3.6, 1);
    group.add(s);
  }

  return group;
}

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 320);

  const glowTex = glowTexture();
  const bokeh = makeBokeh(760);
  scene.add(bokeh);

  const spine = new THREE.Group();
  scene.add(spine);

  const commands = FEATURED.map((name) => COMMANDS.find((c) => c.c === name)).filter(Boolean);
  const rail = makeSpineRail(commands, glowTex);
  spine.add(rail);

  const flowerTex = makeFlowerTextures();
  const flowers = makeSpineFlora(spine, flowerTex, (commands.length - 1) * SPACING);
  const heroBloom = makeHeroBloom(flowerTex);
  scene.add(heroBloom.group);
  const cards = createCards(spine, commands, CATEGORIES, glowTex);

  const petals = makePetalRain(scene, 50);
  const pollen = makePollen(scene, 260);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(0, 0);
  const meshes = cards.map((c) => c.mesh);
  let hoverIndex = -1;

  function setSize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 720 ? 62 : 45;
    camera.updateProjectionMatrix();
  }

  function update(p, q, time, pointerState, reduced, gate) {
    pointer.set(pointerState.x, pointerState.y);

    const total = commands.length - 1;
    const active = q * total;
    const idle = reduced ? 0 : Math.sin(time * 0.25) * 0.012;

    spine.rotation.y = -active * STEP + idle;
    spine.position.y = active * SPACING;

    const px = reduced ? 0 : pointerState.x;
    const py = reduced ? 0 : pointerState.y;
    camera.position.set(px * 0.55, 0.85 + py * 0.3, 16.4);
    camera.lookAt(-0.62 + px * 0.35, 0.12, 4.2);

    bokeh.material.uniforms.uTime.value = time;
    pollen.mat.uniforms.uTime.value = time;

    updateSpineFlora(flowers, time, reduced);
    updateHeroBloom(heroBloom, time, p, reduced);
    updatePetalRain(petals, time, reduced);

    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes.filter((m) => m.visible), false)[0];
    hoverIndex = hit ? hit.object.userData.index : -1;

    updateCards(cards, q, time, hoverIndex, reduced, gate);
    return hoverIndex;
  }

  function render() {
    renderer.render(scene, camera);
  }

  function setFilter(fn) {
    cards.forEach((card) => {
      card.match = fn(commands[card.index]);
    });
  }

  return {
    renderer,
    scene,
    camera,
    cards,
    commands,
    update,
    render,
    setSize,
    setFilter,
    get hoverIndex() {
      return hoverIndex;
    },
  };
}
