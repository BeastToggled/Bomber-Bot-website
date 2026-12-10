import * as THREE from '../vendor/three.module.js';
import { cardTexture } from './art.js';

/* Soft radial sprite used for card glow and ambient blooms. */
export function glowTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.28)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function sheenTexture() {
  const cv = document.createElement('canvas');
  cv.width = 640;
  cv.height = 400;
  const g = cv.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 640, 400);
  lg.addColorStop(0, 'rgba(255,255,255,0)');
  lg.addColorStop(0.44, 'rgba(255,255,255,0)');
  lg.addColorStop(0.5, 'rgba(255,255,255,0.5)');
  lg.addColorStop(0.58, 'rgba(255,255,255,0)');
  lg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = lg;
  g.fillRect(0, 0, 640, 400);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Cards hang in a loose double column down the Z axis.
 * The camera travels through them as the page scrolls.
 */
export function createCards(scene, projects, glowTex) {
  const geo = new THREE.PlaneGeometry(4.95, 3.09);
  const sheen = sheenTexture();
  const cards = [];

  projects.forEach((project, i) => {
    const tex = new THREE.CanvasTexture(
      cardTexture(project, i, projects.length, () => document.createElement('canvas'))
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const group = new THREE.Group();
    const x = (i % 2 ? 1 : -1) * (2.55 + (i % 3) * 0.42);
    const y = [0.85, -0.7, 0.1][i % 3];
    const z = -54 - i * 11.6;
    group.position.set(x, y, z);
    group.rotation.set(0.025 * ((i % 3) - 1), -x * 0.05, (i % 2 ? 1 : -1) * 0.014);

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    mesh.userData.index = i;
    mesh.renderOrder = 4;
    group.add(mesh);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: new THREE.Color(project.palette[0]),
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(6.6, 4.2, 1);
    glow.position.z = -0.7;
    glow.renderOrder = 3;
    group.add(glow);

    const shine = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: sheen,
        transparent: true,
        opacity: 0.09,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shine.position.z = 0.012;
    shine.renderOrder = 5;
    group.add(shine);

    scene.add(group);
    cards.push({ group, mesh, glow, baseY: y, baseX: x, index: i, hover: 0, match: true });
  });

  return cards;
}

export function updateCards(cards, camZ, time, hoverIndex, reduced, gate) {
  for (const card of cards) {
    const dz = camZ - card.group.position.z;
    let a = gate;
    if (dz < 7) a *= Math.max(0, (dz - 1.5) / 5.5);
    if (dz > 32) a *= Math.max(0, (58 - dz) / 26);
    a = Math.min(1, a);

    const target = card.index === hoverIndex ? 1 : 0;
    card.hover += (target - card.hover) * 0.12;

    const s = (card.baseScale || 1) * (1 + card.hover * 0.035);
    card.group.scale.setScalar(s);
    if (!card.match) a *= 0.1;

    if (!reduced) {
      card.group.position.y = card.baseY + Math.sin(time * 0.5 + card.index * 1.7) * 0.075;
      card.group.rotation.z += (Math.sin(time * 0.3 + card.index) * 0.006 - card.group.rotation.z) * 0.02;
    }

    const gs = 1 + card.hover * 0.06;
    card.mesh.material.opacity = a;
    card.mesh.visible = a > 0.01;
    card.glow.material.opacity = (0.22 + card.hover * 0.18) * a;
    card.glow.scale.set(6.6 * gs, 4.2 * gs, 1);
  }
}
