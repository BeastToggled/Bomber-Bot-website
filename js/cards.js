import * as THREE from '../vendor/three.module.js?v=22.3';
import { cardTexture } from './art.js?v=22.3';

export const SPACING = 3.55;
export const RADIUS = 5.35;
export const STEP = Math.PI / 6; // one card every 30 degrees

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
 * A helix of command cards around a glowing spine. The whole group rotates as
 * the page scrolls, so each card swings to the front when it reaches the
 * camera.
 */
export function createCards(spine, commands, categories, glowTex) {
  const geo = new THREE.PlaneGeometry(4.95, 3.09);
  const sheen = sheenTexture();
  const cards = [];

  commands.forEach((cmd, i) => {
    const category = categories.find((c) => c.name === cmd.cat) || categories[0];
    const angle = i * STEP;

    const group = new THREE.Group();
    group.position.set(Math.sin(angle) * RADIUS, -i * SPACING, Math.cos(angle) * RADIUS);
    group.rotation.y = angle;

    const tex = new THREE.CanvasTexture(
      cardTexture(cmd, i, commands.length, category, () => document.createElement('canvas'))
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    mesh.userData.index = i;
    mesh.renderOrder = 5;
    group.add(mesh);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: new THREE.Color(category.color),
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(7.2, 4.6, 1);
    glow.position.z = -0.55;
    glow.renderOrder = 4;
    group.add(glow);

    const shine = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: sheen,
        transparent: true,
        opacity: 0.1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shine.position.z = 0.012;
    shine.renderOrder = 6;
    group.add(shine);

    spine.add(group);
    cards.push({
      group,
      mesh,
      glow,
      index: i,
      angle,
      hover: 0,
      match: true,
      baseScale: 1,
      opacity: 1,
    });
  });

  return cards;
}

export function updateCards(cards, q, time, hoverIndex, reduced, gate) {
  const total = cards.length;
  const active = q * (total - 1);

  cards.forEach((card) => {
    const worldAngle = card.angle + card.group.parent.rotation.y;
    const facing = Math.cos(worldAngle);
    const faceFade = Math.max(0, Math.min(1, (facing + 0.02) / 0.42));

    const dist = card.index - active;
    const yFade = Math.max(0, 1 - Math.abs(dist) / 2.9);

    let a = gate * Math.pow(faceFade, 0.55) * Math.pow(yFade, 0.45);
    if (!card.match) a *= 0.08;
    if (reduced) a = a > 0.5 ? 1 : a;

    const target = card.index === hoverIndex ? 1 : 0;
    card.hover += (target - card.hover) * 0.1;
    const s = card.baseScale * (1 + card.hover * 0.04);
    card.group.scale.setScalar(s);

    if (!reduced) {
      card.group.rotation.x = Math.sin(time * 0.4 + card.index) * 0.012;
    }

    card.opacity += (a - card.opacity) * 0.16;
    const op = card.opacity;
    card.mesh.material.opacity = op;
    card.mesh.visible = op > 0.01;
    card.glow.material.opacity = (0.24 + card.hover * 0.2) * op;
    card.glow.scale.set(7.2 * s, 4.6 * s, 1);
  });
}
