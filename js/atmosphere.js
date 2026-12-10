import * as THREE from '../vendor/three.module.js?v=22.6';

/*
 * Atmosphere layers behind the command spine:
 *   1. a domain-warped nebula shader on a full-bleed plane
 *   2. two parallax starfields with twinkle
 *   3. huge soft light blooms (breathing)
 *   4. foreground fireflies
 *   5. occasional meteors
 * Everything is procedural; no textures beyond generated canvases.
 */

/* ---------- nebula ---------- */

const NEBULA_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const NEBULA_FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uProgress;
uniform vec2 uPointer;
uniform vec2 uExtent;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uColorD;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.03 + 11.7;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = vec2(vUv.x * uExtent.x, vUv.y * uExtent.y) * 0.045;
  p += uPointer * vec2(0.8, 0.5);

  float t = uTime * 0.026;
  vec2 drift = vec2(t * 0.8, -t * 0.45);

  float warpA = fbm(p + drift);
  float warpB = fbm(p + vec2(7.3, 2.1) - drift * 0.7);
  vec2 warp = vec2(warpA, warpB);

  float body = fbm(p + warp * 1.7 + vec2(t * 0.2, t * 0.13));
  float filament = fbm(p * 2.1 + warp * 1.2 - vec2(t * 0.35, -t * 0.22));
  float fine = fbm(p * 4.3 + warp * 2.6 + vec2(-t * 0.5, t * 0.3));

  vec3 col = mix(uColorA, uColorB, smoothstep(0.16, 0.7, body));
  col = mix(col, uColorC, smoothstep(0.3, 0.9, filament) * 0.78);

  float veins = pow(1.0 - abs(filament * 2.0 - 1.0), 4.0);
  col += uColorD * veins * 0.45;
  col += uColorB * pow(fine, 2.4) * 0.38;
  col += uColorB * pow(body, 3.0) * 0.26;
  col += uColorC * pow(body, 6.0) * 0.3;

  // scroll shifts the whole field a touch warmer and denser.
  col = mix(col, uColorC * 1.1, uProgress * 0.2);

  // breathing brightness
  col *= 0.86 + 0.14 * sin(uTime * 0.21);

  // vignette
  float d = length((vUv - 0.5) * vec2(1.25, 1.0));
  float vig = smoothstep(0.78, 0.18, d);
  col *= mix(0.35, 1.0, vig);

  gl_FragColor = vec4(col, 1.0);
}`;

function makeNebula() {
  const extent = new THREE.Vector2(300, 172);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(extent.x, extent.y),
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uPointer: { value: new THREE.Vector2() },
        uExtent: { value: extent },
        uColorA: { value: new THREE.Color('#050a1c') },
        uColorB: { value: new THREE.Color('#123a56') },
        uColorC: { value: new THREE.Color('#361a68') },
        uColorD: { value: new THREE.Color('#6b3f12') },
      },
      vertexShader: NEBULA_VERT,
      fragmentShader: NEBULA_FRAG,
      depthWrite: false,
      depthTest: false,
    })
  );
  mesh.position.set(8, 2, -74);
  mesh.frustumCulled = false;
  mesh.renderOrder = -30;
  return mesh;
}

/* ---------- stars ---------- */

const STAR_VERT = `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
uniform float uTime;
uniform float uDpr;
varying vec3 vColor;
varying float vTw;
void main() {
  vColor = aColor;
  vTw = 0.5 + 0.5 * sin(uTime * (0.35 + fract(aPhase) * 1.4) + aPhase * 12.0);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uDpr * (170.0 / max(1.0, -mv.z));
  gl_Position = projectionMatrix * mv;
}`;

const STAR_FRAG = `
varying vec3 vColor;
varying float vTw;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d);
  if (r > 0.5) discard;
  float core = smoothstep(0.5, 0.02, r);
  float flare = smoothstep(0.5, 0.0, abs(d.x) * 6.0) * smoothstep(0.5, 0.0, abs(d.y) * 1.4);
  float a = core * core * (0.35 + 0.65 * vTw) + flare * 0.12 * vTw;
  gl_FragColor = vec4(vColor, a * 0.85);
}`;

function makeStarfield(count, spread, zNear, zFar, sizeScale) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const palette = ['#ffffff', '#dfe9ff', '#bfe9ff', '#ffe7c2', '#e6d6ff'].map((c) => new THREE.Color(c));

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread.x;
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread.y;
    pos[i * 3 + 2] = zNear - Math.random() * (zNear - zFar);
    const c = palette[Math.floor(Math.random() * palette.length)];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    sizes[i] = (0.35 + Math.pow(Math.random(), 2.2) * 1.5) * sizeScale;
    phases[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDpr: { value: Math.min(window.devicePixelRatio || 1, 2) } },
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -25;
  return points;
}

/* ---------- light blooms ---------- */

const BLOOM_TINTS = ['#2f6bff', '#1fae9e', '#8b3ff0', '#ff7ac8', '#59d0ff'];

export function makeLightBlooms(count = 7) {
  const geo = new THREE.PlaneGeometry(1, 1);
  const blooms = [];
  for (let i = 0; i < count; i++) {
    const color = new THREE.Color(BLOOM_TINTS[i % BLOOM_TINTS.length]);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: color },
        uOpacity: { value: 0.035 + Math.random() * 0.04 },
        uTime: { value: 0 },
        uPhase: { value: Math.random() * Math.PI * 2 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        uniform float uPhase;
        void main() {
          vec2 d = vUv - 0.5;
          float r = length(d);
          float glow = smoothstep(0.5, 0.0, r);
          glow = pow(glow, 2.4);
          float breathe = 0.75 + 0.25 * sin(uTime * 0.22 + uPhase);
          gl_FragColor = vec4(uColor, glow * uOpacity * breathe);
        }`,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const a = Math.random() * Math.PI * 2;
    const radius = 10 + Math.random() * 22;
    mesh.position.set(Math.cos(a) * radius, 2 + (Math.random() - 0.5) * 16, -24 - Math.random() * 26);
    const size = 18 + Math.random() * 30;
    mesh.scale.set(size, size, 1);
    mesh.renderOrder = -20;
    mesh.userData = { size, phase: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 0.08 };
    blooms.push(mesh);
  }
  return blooms;
}

/* ---------- fireflies ---------- */

export function makeFireflies(count = 110) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const palette = ['#ffd98a', '#ff9ed8', '#9ef6ff', '#cfb6ff'].map((c) => new THREE.Color(c));

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 26;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 16;
    pos[i * 3 + 2] = 4 - Math.random() * 22;
    const c = palette[i % palette.length];
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    sizes[i] = 0.7 + Math.random() * 2.0;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDpr: { value: Math.min(window.devicePixelRatio || 1, 2) } },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uDpr;
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        vColor = aColor;
        vec3 p = position;
        p.x += sin(uTime * 0.21 + aPhase) * 1.1;
        p.y += cos(uTime * 0.17 + aPhase * 1.4) * 0.8;
        p.z += sin(uTime * 0.13 + aPhase * 2.1) * 0.6;
        vPulse = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 0.8 + aPhase * 3.0), 2.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uDpr * (110.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d);
        if (r > 0.5) discard;
        float glow = smoothstep(0.5, 0.0, r);
        glow = pow(glow, 1.8);
        gl_FragColor = vec4(vColor, glow * 0.5 * vPulse);
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 4;
  return points;
}

/* ---------- meteors ---------- */

function meteorTexture() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 32;
  const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.55, 'rgba(210,235,255,0.28)');
  grad.addColorStop(0.86, 'rgba(255,255,255,0.95)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 9, 256, 14);
  // vertical falloff for the tail
  const vg = g.createLinearGradient(0, 8, 0, 24);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(0.5, 'rgba(0,0,0,1)');
  vg.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = vg;
  g.fillRect(0, 0, 256, 32);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeMeteors(count = 3) {
  const tex = meteorTexture();
  const out = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      rotation: Math.PI + 0.34,
    });
    const s = new THREE.Sprite(mat);
    s.scale.set(11, 0.5, 1);
    s.position.z = -30 - Math.random() * 10;
    s.renderOrder = -18;
    s.userData = {
      period: 15 + Math.random() * 14,
      offset: Math.random() * 22,
      dur: 1.9,
      startX: 10 + Math.random() * 9,
      startY: 7 + Math.random() * 4,
      drop: 9 + Math.random() * 5,
    };
    s.visible = false;
    out.push(s);
  }
  return out;
}

/* ---------- deep flora ---------- */

export function makeDeepFlora(textures, count = 11) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures[i % textures.length],
      transparent: true,
      opacity: 0.04 + Math.random() * 0.06,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    const s = new THREE.Sprite(mat);
    s.position.set(
      (Math.random() - 0.5) * 44,
      (Math.random() - 0.5) * 26,
      -18 - Math.random() * 24
    );
    const size = 4 + Math.random() * 9;
    s.scale.set(size, size, 1);
    s.renderOrder = -22;
    s.userData = {
      base: mat.opacity,
      phase: Math.random() * Math.PI * 2,
      speed: 0.08 + Math.random() * 0.12,
      spin: (Math.random() - 0.5) * 0.5,
      size,
    };
    out.push(s);
  }
  return out;
}

/* ---------- cursor glow ---------- */

export function makeCursorGlow() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#9ef6ff') },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
      uPhase: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uPhase;
      void main() {
        vec2 d = vUv - 0.5;
        float r = length(d);
        float glow = smoothstep(0.5, 0.0, r);
        glow = pow(glow, 2.0);
        float ripple = 0.85 + 0.15 * sin(uTime * 0.9 + uPhase);
        gl_FragColor = vec4(uColor, glow * uOpacity * ripple);
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.scale.set(13, 13, 1);
  mesh.position.set(0, 0, -6);
  mesh.renderOrder = -12;
  return mesh;
}



export function makeAtmosphere(scene, flowerTextures = []) {
  const group = new THREE.Group();

  const nebula = makeNebula();
  const starsFar = makeStarfield(340, new THREE.Vector2(90, 50), -24, -60, 1.5);
  const starsNear = makeStarfield(120, new THREE.Vector2(60, 34), -14, -34, 1.9);
  const blooms = makeLightBlooms(7);
  const deepFlora = flowerTextures.length ? makeDeepFlora(flowerTextures, 11) : [];
  const fireflies = makeFireflies(110);
  const meteors = makeMeteors(3);
  const cursorGlow = makeCursorGlow();

  group.add(nebula);
  group.add(...blooms);
  group.add(...deepFlora);
  group.add(starsFar);
  group.add(starsNear);
  group.add(cursorGlow);
  group.add(fireflies);
  group.add(...meteors);
  scene.add(group);

  return { group, nebula, starsFar, starsNear, blooms, deepFlora, fireflies, meteors, cursorGlow };
}

export function updateAtmosphere(atmo, time, progress, pointer, reduced) {
  const t = reduced ? 8.5 : time;

  atmo.nebula.material.uniforms.uTime.value = t;
  atmo.nebula.material.uniforms.uProgress.value = progress;
  const px = reduced ? 0 : pointer.x;
  const py = reduced ? 0 : pointer.y;
  atmo.nebula.material.uniforms.uPointer.value.set(px * 0.06, py * 0.04);

  atmo.starsFar.material.uniforms.uTime.value = t;
  atmo.starsNear.material.uniforms.uTime.value = t;
  atmo.fireflies.material.uniforms.uTime.value = t;

  // gentle parallax on the deep layers
  atmo.starsFar.position.x = -px * 0.9;
  atmo.starsFar.position.y = py * 0.5;
  atmo.starsNear.position.x = -px * 1.6;
  atmo.starsNear.position.y = py * 0.9;

  atmo.starsFar.rotation.y = t * 0.0035;
  atmo.starsNear.rotation.y = -t * 0.006;

  for (const b of atmo.blooms) {
    const u = b.material.uniforms;
    u.uTime.value = t;
    const pulse = 1 + (reduced ? 0 : Math.sin(t * 0.18 + b.userData.phase) * 0.12);
    b.scale.set(b.userData.size * pulse, b.userData.size * pulse, 1);
    b.material.rotation += reduced ? 0 : b.userData.spin * 0.002;
  }

  for (const f of atmo.deepFlora) {
    const u = f.userData;
    f.material.opacity = u.base * (0.7 + 0.3 * Math.sin(t * u.speed + u.phase));
    f.material.rotation = reduced ? 0 : Math.sin(t * u.speed * 0.8 + u.phase) * 0.4 + u.spin;
  }

  const glow = atmo.cursorGlow;
  if (glow) {
    const gu = glow.material.uniforms;
    gu.uTime.value = t;
    gu.uPhase.value = progress * 2.0;
    const targetX = px * 7.5;
    const targetY = py * 5.2;
    glow.position.x += (targetX - glow.position.x) * 0.06;
    glow.position.y += (targetY - glow.position.y) * 0.06;
    const idle = reduced ? 0 : Math.sin(t * 0.23) * 0.02;
    gu.uOpacity.value = 0.075 + idle + (reduced ? 0 : 0.05 * Math.min(1, Math.hypot(px, py)));
  }

  for (const m of atmo.meteors) {
    if (reduced) {
      m.visible = false;
      continue;
    }
    const u = m.userData;
    const local = (time + u.offset) % u.period;
    if (local > u.dur) {
      m.visible = false;
      m.material.opacity = 0;
      continue;
    }
    const k = local / u.dur;
    m.visible = true;
    m.position.x = u.startX - k * 44;
    m.position.y = u.startY - k * u.drop;
    m.material.opacity = Math.sin(k * Math.PI) * 0.75;
  }
}
