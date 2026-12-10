import { COMMANDS, CATEGORIES } from './data.js?v=22.3';
import { createStage } from './scene.js?v=22.3';
import { toggleAudio } from './audio.js?v=22.3';
import { drawArt, roundRect } from './art.js?v=22.3';
import { syncVersion } from './version.js?v=22.3';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('stage');
const body = document.body;

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

/* ---------- loader ---------- */
const loader = document.getElementById('loader');
const loadNum = document.getElementById('loadNum');
const loadBar = document.getElementById('loadBar');
let loadValue = 0;
const loadTimer = setInterval(() => {
  loadValue = Math.min(100, loadValue + 3 + Math.random() * 7);
  loadNum.textContent = String(Math.floor(loadValue)).padStart(2, '0');
  loadBar.style.width = loadValue + '%';
  if (loadValue >= 100) clearInterval(loadTimer);
}, 60);

/* ---------- cursor ---------- */
const cursor = document.getElementById('cursor');
let mx = window.innerWidth / 2;
let my = window.innerHeight / 2;
let cx = mx;
let cy = my;
let cursorLive = false;

window.addEventListener('pointermove', (e) => {
  mx = e.clientX;
  my = e.clientY;
  if (!cursorLive) {
    cursorLive = true;
    cursor.classList.add('is-live');
  }
}, { passive: true });
window.addEventListener('pointerleave', () => {
  cursorLive = false;
  cursor.classList.remove('is-live');
});

const pointer = { x: 0, y: 0 };

/* ---------- stage ---------- */
let stage = null;
let p = 0;
let targetP = 0;
let lastP = -1;

const screens = {
  intro: document.querySelector('[data-at="intro"]'),
  statement: document.querySelector('[data-at="statement"]'),
  work: document.querySelector('[data-at="work"]'),
  contact: document.querySelector('[data-at="contact"]'),
};
const state = { intro: true, statement: false, work: false, contact: false };

const progressBar = document.getElementById('progressBar');
const navLinks = [...document.querySelectorAll('.pill a')];
const clock = document.getElementById('clock');

/* ---------- modal ---------- */
const modal = document.getElementById('modal');
const modalArt = document.getElementById('modalArt');
const modalClient = document.getElementById('modalClient');
const modalTitle = document.getElementById('modalTitle');
const modalDesc = document.getElementById('modalDesc');
const modalTags = document.getElementById('modalTags');

function openModal(index) {
  const cmd = stage?.commands[index];
  if (!cmd) return;
  const category = CATEGORIES.find((c) => c.name === cmd.cat) || CATEGORIES[0];
  modalClient.textContent = category.icon + '  ' + category.name;
  modalTitle.textContent = '/' + cmd.c;
  modalDesc.textContent = cmd.d;
  const version = document.documentElement.dataset.buildVersion || 'v22';
  modalTags.textContent = `${String(index + 1).padStart(2, '0')} / ${stage.commands.length} — BomberBot ${version}`;

  const g = modalArt.getContext('2d');
  g.save();
  roundRect(g, 0, 0, modalArt.width, modalArt.height, 0);
  g.clip();
  drawArt(g, modalArt.width, modalArt.height, 7 + index * 13, [category.color, category.color, category.deep]);
  g.restore();

  modal.hidden = false;
  body.classList.add('modal-open');
  requestAnimationFrame(() => modal.classList.add('is-open'));
}

function closeModal() {
  modal.classList.remove('is-open');
  body.classList.remove('modal-open');
  setTimeout(() => { modal.hidden = true; }, 420);
}

document.getElementById('modalClose').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.hidden) closeModal();
});

/* ---------- sound ---------- */
const soundBtn = document.getElementById('sound');
soundBtn.addEventListener('click', () => {
  const on = toggleAudio();
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.querySelector('.sound-label').textContent = on ? 'Sound on' : 'Sound off';
});

/* ---------- navigation ---------- */
function maxScroll() {
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

let scrollAnim = null;
function stopScrollAnim() {
  if (scrollAnim) cancelAnimationFrame(scrollAnim);
  scrollAnim = null;
}

function scrollToP(value) {
  const target = Math.max(0, Math.min(1, value)) * maxScroll();
  if (reduced) {
    window.scrollTo(0, target);
    return;
  }
  stopScrollAnim();
  const start = window.scrollY;
  const dist = target - start;
  if (Math.abs(dist) < 3) return;
  const duration = Math.min(2400, Math.max(850, Math.abs(dist) * 0.45));
  const t0 = performance.now();
  const ease = (t) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2);
  const step = (now) => {
    const k = Math.min(1, (now - t0) / duration);
    window.scrollTo(0, start + dist * ease(k));
    scrollAnim = k < 1 ? requestAnimationFrame(step) : null;
  };
  scrollAnim = requestAnimationFrame(step);
}

window.addEventListener('wheel', stopScrollAnim, { passive: true });
window.addEventListener('touchstart', stopScrollAnim, { passive: true });
window.addEventListener('pointerdown', stopScrollAnim, { passive: true });
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) stopScrollAnim();
});

document.querySelectorAll('[data-goto]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const where = el.dataset.goto;
    scrollToP(where === 'top' ? 0 : where === 'work' ? 0.33 : 1);
  });
});
document.getElementById('toTop').addEventListener('click', () => scrollToP(0));

/* ---------- download ---------- */
const dl = document.getElementById('dl');
const dlStatus = document.getElementById('dlStatus');
dl?.addEventListener('click', () => {
  dl.classList.add('is-done');
  if (dlStatus) dlStatus.textContent = 'Download started — check your downloads folder.';
  setTimeout(() => dl.classList.remove('is-done'), 2800);
});

/* ---------- filters ---------- */
let activeCat = null;
const filterList = document.querySelector('.filter-list');
const askInput = document.getElementById('ask');

filterList.innerHTML = CATEGORIES.map(
  (cat) =>
    `<button class="filter" data-cat="${cat.name}"><span aria-hidden="true">→</span>${cat.name}<em>${cat.count}</em></button>`
).join('');

const filterButtons = [...document.querySelectorAll('.filter')];

function applyFilter() {
  const term = askInput.value.trim().toLowerCase();
  stage?.setFilter((cmd) => {
    const catOk = !activeCat || cmd.cat === activeCat;
    if (!catOk) return false;
    if (!term) return true;
    return cmd.c.toLowerCase().includes(term) || cmd.d.toLowerCase().includes(term) || cmd.cat.toLowerCase().includes(term);
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const cat = btn.dataset.cat;
    activeCat = activeCat === cat ? null : cat;
    filterButtons.forEach((b) => b.classList.toggle('is-on', b.dataset.cat === activeCat));
    askInput.value = '';
    applyFilter();
  });
});

let askTimer = null;
askInput.addEventListener('input', () => {
  clearTimeout(askTimer);
  askTimer = setTimeout(() => {
    activeCat = null;
    filterButtons.forEach((b) => b.classList.remove('is-on'));
    applyFilter();
  }, 120);
});

/* ---------- clock ---------- */
function tickClock() {
  const d = new Date();
  clock.textContent = d.toLocaleTimeString('en-GB', { hour12: false });
}
tickClock();
setInterval(tickClock, 1000);

/* ---------- scroll ---------- */
function onScroll() {
  targetP = Math.max(0, Math.min(1, window.scrollY / maxScroll()));
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => {
  stage?.setSize(window.innerWidth, window.innerHeight);
  onScroll();
});

/* ---------- screens ---------- */
function setScreen(name, on) {
  if (state[name] === on) return;
  state[name] = on;
  screens[name].classList.toggle('is-on', on);
}

function syncScreens(value) {
  setScreen('intro', value < 0.06);
  setScreen('statement', value >= 0.075 && value < 0.225);
  setScreen('work', value >= 0.228 && value < 0.885);
  setScreen('contact', value >= 0.885);
  body.classList.toggle('is-contact', value >= 0.885);

  progressBar.style.height = (value * 100).toFixed(2) + '%';

  navLinks[0].classList.toggle('is-active', value >= 0.075 && value < 0.885);
  navLinks[1].classList.toggle('is-active', value >= 0.885);
}

/* ---------- boot ---------- */
async function boot() {
  try {
    await Promise.all([
      document.fonts.load('600 96px Archivo'),
      document.fonts.load('400 22px "JetBrains Mono"'),
    ]);
    await document.fonts.ready;
  } catch (err) {
    /* fonts are best-effort */
  }

  stage = createStage(canvas);
  stage.setSize(window.innerWidth, window.innerHeight);
  window.addEventListener('resize', () => stage.setSize(window.innerWidth, window.innerHeight));

  onScroll();
  p = targetP;

  const finish = () => {
    loadValue = 100;
    loadNum.textContent = '100';
    loadBar.style.width = '100%';
    clearInterval(loadTimer);
    setTimeout(() => {
      loader.classList.add('is-done');
      body.classList.add('is-ready');
    }, 260);
  };

  setTimeout(finish, Math.max(0, 1400 - performance.now()));

  let pointerHover = -1;

  window.addEventListener('click', (e) => {
    if (pointerHover >= 0 && modal.hidden && e.target === canvas) openModal(pointerHover);
  });

  const clockStart = performance.now();
  let lastFrame = 0;
  const WORK_IN = 0.252;
  const WORK_OUT = 0.865;
  const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));

  function frame(now) {
    const time = (now - clockStart) / 1000;
    const dt = lastFrame ? Math.min(0.5, (now - lastFrame) / 1000) : 0.016;
    lastFrame = now;

    // Read scroll directly each frame so programmatic scrolls stay in sync
    // even when the browser coalesces scroll events.
    targetP = Math.max(0, Math.min(1, window.scrollY / maxScroll()));
    const easeK = reduced ? 1 : 1 - Math.exp(-dt * 8);
    p += (targetP - p) * easeK;
    if (Math.abs(targetP - p) < 0.0004) p = targetP;

    const q = Math.min(1, ramp(p, WORK_IN, WORK_OUT));
    const gate = ramp(p, 0.226, 0.262) * (1 - ramp(p, 0.846, 0.876));

    cx += (mx - cx) * 0.18;
    cy += (my - cy) * 0.18;
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;

    pointer.x = (mx / window.innerWidth) * 2 - 1;
    pointer.y = -(my / window.innerHeight) * 2 + 1;

    pointerHover = stage.update(p, q, time, pointer, reduced, gate);
    cursor.classList.toggle('is-card', pointerHover >= 0);

    if (Math.abs(p - lastP) > 0.0005) {
      syncScreens(p);
      lastP = p;
    }

    stage.render();
    requestAnimationFrame(frame);
  }

  syncScreens(p);
  window.__site = {
    stage,
    commands: COMMANDS,
    snap(value) {
      window.scrollTo({ top: value * maxScroll(), behavior: 'instant' });
      targetP = value;
      p = value;
      syncScreens(p);
      lastP = p;
    },
    get p() { return p; },
  };

  requestAnimationFrame(frame);
}

syncVersion();
boot();
