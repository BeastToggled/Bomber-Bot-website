import * as THREE from '../vendor/three.module.js?v=22.1';

/* Procedural flowers, petal rain and pollen â€” all canvas textures, no assets. */

const PALETTES = [
  ['#ffd6e8', '#ff8fb1', '#fff1c9'],
  ['#e2ccff', '#a78bfa', '#ffe9ff'],
  ['#c9fbff', '#5fd6e8', '#e6ffd9'],
  ['#ffe6a3', '#ffb950', '#fff8dc'],
  ['#ffd2c2', '#ff8a5c', '#ffeede'],
  ['#d6ffdf', '#7bd88a', '#f4fff4'],
  ['#ffc9f2', '#e879c8', '#fff0fb'],
];

function flowerTexture(palette, petals, seed) {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  const [light, mid, core] = palette;
  let r = seed * 9301 + 49297;

  const rnd = () => {
    r = (r * 9301 + 49297) % 233280;
    return r / 233280;
  };

  g.translate(S / 2, S / 2);

  // halo
  const halo = g.createRadialGradient(0, 0, S * 0.12, 0, 0, S * 0.5);
  halo.addColorStop(0, hexA(mid, 0.16));
  halo.addColorStop(1, hexA(mid, 0));
  g.fillStyle = halo;
  g.beginPath();
  g.arc(0, 0, S * 0.5, 0, Math.PI * 2);
  g.fill();

  // two petal layers
  for (let layer = 0; layer < 2; layer++) {
    const count = petals + layer * 2;
    const len = S * (0.36 - layer * 0.07);
    const wid = S * (0.115 - layer * 0.02);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + layer * 0.24 + rnd() * 0.06;
      g.save();
      g.rotate(a);
      const grad = g.createLinearGradient(0, 0, len, 0);
      grad.addColorStop(0, hexA(mid, layer ? 0.9 : 0.98));
      grad.addColorStop(0.7, hexA(light, layer ? 0.95 : 0.8));
      grad.addColorStop(1, hexA(light, 0.15));
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(len * 0.55, 0, len * 0.5, wid, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }

  // core
  const cg = g.createRadialGradient(0, 0, 0, 0, 0, S * 0.14);
  cg.addColorStop(0, '#fffdf2');
  cg.addColorStop(0.45, core);
  cg.addColorStop(1, hexA(mid, 0.2));
  g.fillStyle = cg;
  g.beginPath();
  g.arc(0, 0, S * 0.14, 0, Math.PI * 2);
  g.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function petalTexture(palette) {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 96;
  const g = cv.getContext('2d');
  const [light, mid] = palette;
  const grad = g.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0, hexA(light, 0.95));
  grad.addColorStop(1, hexA(mid, 0.35));
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(32, 4);
  g.bezierCurveTo(60, 26, 58, 70, 32, 92);
  g.bezierCurveTo(6, 70, 4, 26, 32, 4);
  g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export function makeFlowerTextures() {
  const out = [];
  for (let i = 0; i < 15; i++) {
    out.push(flowerTexture(PALETTES[i % PALETTES.length], 7 + (i % 5), i + 3));
  }
  return out;
}

/* Flowers wrapped around the spine itself. */
export function makeSpineFlora(spine, textures, height) {
  const flowers = [];
  const count = 38;

  for (let i = 0; i < count; i++) {
    const tex = textures[i % textures.length];
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0.26 + Math.random() * 0.24,
      depthWrite: false,
      depthTest: true,
    });
    const s = new THREE.Sprite(mat);
    const angle = Math.random() * Math.PI * 2;
    const radius = 2.2 + Math.random() * 1.8;
    s.position.set(
      Math.cos(angle) * radius,
      -height * (0.06 + Math.random() * 0.92),
      Math.sin(angle) * radius
    );
    const size = 0.35 + Math.random() * 0.6;
    s.scale.set(size, size, 1);
    s.userData = {
      base: s.position.clone(),
      phase: Math.random() * Math.PI * 2,
      speed: 0.25 + Math.random() * 0.5,
      sway: 0.06 + Math.random() * 0.12,
      size,
    };
    s.renderOrder = 2;
    spine.add(s);
    flowers.push(s);
  }

  // a few hero blooms further out
  for (let i = 0; i < 7; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures[(i * 3) % textures.length],
      transparent: true,
      opacity: 0.1 + Math.random() * 0.12,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const s = new THREE.Sprite(mat);
    const angle = Math.random() * Math.PI * 2;
    const radius = 8.5 + Math.random() * 5.0;
    s.position.set(Math.cos(angle) * radius, (Math.random() - 0.5) * 11, Math.sin(angle) * radius - 2);
    const size = 1.2 + Math.random() * 1.3;
    s.scale.set(size, size, 1);
    s.renderOrder = 1;
    s.userData = { phase: Math.random() * Math.PI * 2, speed: 0.2 + Math.random() * 0.3, size, hero: true };
    spine.add(s);
    flowers.push(s);
  }

  return flowers;
}

/* Large blooms that crown the hero, fading as the command spine takes over. */
export function makeHeroBloom(textures) {
  const group = new THREE.Group();
  group.position.set(0, 0.2, 7.2);
  const sprites = [];

  for (let i = 0; i < 4; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures[(i * 4 + 2) % textures.length],
      transparent: true,
      opacity: 0.1 + Math.random() * 0.07,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const s = new THREE.Sprite(mat);
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const r = i === 0 ? 0 : 1.4 + Math.random() * 1.1;
    s.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.75, -i * 0.15);
    const size = i === 0 ? 4.6 : 2.6 + Math.random() * 1.8;
    s.scale.set(size, size, 1);
    s.userData = {
      base: mat.opacity,
      phase: Math.random() * Math.PI * 2,
      speed: 0.06 + Math.random() * 0.08,
      size,
      spin: (i % 2 ? -1 : 1) * (0.03 + Math.random() * 0.04),
    };
    s.renderOrder = 3;
    group.add(s);
    sprites.push(s);
  }

  return { group, sprites };
}

export function updateHeroBloom(bloom, time, progress, reduced) {
  const fade = Math.max(0, 1 - progress * 6.2);
  for (const s of bloom.sprites) {
    const u = s.userData;
    s.material.opacity = u.base * fade;
    s.visible = fade > 0.01;
    if (reduced) continue;
    const pulse = 1 + Math.sin(time * u.speed + u.phase) * 0.06;
    s.scale.set(u.size * pulse, u.size * pulse, 1);
    s.material.rotation += u.spin * 0.005;
  }
}

export function updateSpineFlora(flowers, time, reduced) {
  if (reduced) return;
  for (const f of flowers) {
    const u = f.userData;
    if (u.hero) {
      const p = 1 + Math.sin(time * u.speed + u.phase) * 0.05;
      f.scale.set(u.size * p, u.size * p, 1);
      f.material.rotation = Math.sin(time * 0.12 + u.phase) * 0.35;
    } else {
      f.position.x = u.base.x + Math.sin(time * u.speed + u.phase) * u.sway;
      f.position.z = u.base.z + Math.cos(time * u.speed * 0.8 + u.phase) * u.sway;
      f.material.rotation = Math.sin(time * u.speed + u.phase) * 0.25;
    }
  }
}

/* Petals drifting down the whole scene. */
export function makePetalRain(scene, count = 90) {
  const textures = [petalTexture(PALETTES[0]), petalTexture(PALETTES[1]), petalTexture(PALETTES[2]), petalTexture(PALETTES[3])];
  const petals = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures[i % textures.length],
      transparent: true,
      opacity: 0.35 + Math.random() * 0.4,
      depthWrite: false,
      depthTest: false,
      rotation: Math.random() * Math.PI * 2,
    });
    const s = new THREE.Sprite(mat);
    s.position.set((Math.random() - 0.5) * 26, (Math.random() - 0.5) * 17, -2 - Math.random() * 22);
    const size = 0.12 + Math.random() * 0.32;
    s.scale.set(size, size * 1.5, 1);
    s.userData = {
      speed: 0.22 + Math.random() * 0.4,
      sway: 0.4 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.9,
      size,
    };
    s.renderOrder = 3;
    scene.add(s);
    petals.push(s);
  }
  return petals;
}

export function updatePetalRain(petals, time, reduced) {
  if (reduced) return;
  for (const p of petals) {
    const u = p.userData;
    p.position.y -= u.speed * 0.016;
    p.position.x += Math.sin(time * 0.6 + u.phase) * u.sway * 0.004;
    p.material.rotation += u.spin * 0.008;
    if (p.position.y < -9) {
      p.position.y = 9;
      p.position.x = (Math.random() - 0.5) * 26;
    }
  }
}

/* Fine pollen dust. */
export function makePollen(scene, count = 320) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const palette = [new THREE.Color('#ffe6a3'), new THREE.Color('#ffc9f2'), new THREE.Color('#c9fbff')];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 30;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 20;
    pos[i * 3 + 2] = 6 - Math.random() * 30;
    const c = palette[i % palette.length];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    sizes[i] = 0.4 + Math.random() * 1.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDpr: { value: Math.min(window.devicePixelRatio || 1, 2) } },
    vertexShader: `
      attribute float aSize; attribute vec3 aColor;
      uniform float uTime; uniform float uDpr; varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec3 p = position;
        p.y += sin(uTime * 0.3 + p.x) * 0.4;
        p.x += cos(uTime * 0.22 + p.y) * 0.3;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uDpr * (120.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        gl_FragColor = vec4(vColor, smoothstep(0.5, 0.0, r) * 0.7);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 2;
  scene.add(points);
  return { points, mat };
}
