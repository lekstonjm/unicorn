import { CFG, surfaceY, clamp, rand, mod, store } from './config.js';
import { World } from './world.js';
import { Unicorn } from './player.js';
import { Particles } from './particles.js';
import { buildSprites } from './sprites.js';
import { ShaderLayer, BG_FRAG, FX_FRAG } from './shaders.js';
import { Renderer } from './render.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const bgC = $('bg'), gameC = $('game'), fxC = $('fx');
const ctx = gameC.getContext('2d');

const bg = new ShaderLayer(bgC, BG_FRAG);
const fx = new ShaderLayer(fxC, FX_FRAG);
if (!bg.ok) bgC.style.display = 'none';
if (!fx.ok) fxC.style.display = 'none';

const sfx = new Sfx();
const world = new World();
const uni = new Unicorn();
const parts = new Particles();
const renderer = new Renderer(ctx, buildSprites());

const BEST_KEY = 'licorne-baroque-best';
const view = { W: 1, H: 1, dpr: 1, scale: 1, viewW: 1, viewH: 1, glRatio: 0.5, camX: 0, camY: 0, camCY: 0, shakeX: 0, shakeY: 0, shake: 0 };
const G = {
  state: 'title', time: 0, t: 0, front: -2000, corrLevel: 0, corrSpeed: CFG.CORR_START,
  gems: 0, smashes: 0, combo: 0, comboT: 0, best: +store.get(BEST_KEY, 0) || 0,
  arcs: [], flash: 0, pulse: 0, danger: 0, boostVis: 0, overT: 0, sparkT: 0,
};

/* ---------------- Redimensionnement ---------------- */
function resize() {
  const W = window.innerWidth, H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.W = W; view.H = H; view.dpr = dpr;
  const minW = W < H ? CFG.MIN_VIEW_W_PORTRAIT : CFG.MIN_VIEW_W;
  view.scale = Math.min(W / minW, H / CFG.MIN_VIEW_H);
  view.viewW = W / view.scale;
  view.viewH = H / view.scale;
  gameC.width = Math.round(W * dpr);
  gameC.height = Math.round(H * dpr);
  view.glRatio = dpr > 1.5 ? 0.75 : 0.6;
  bg.resize(W * view.glRatio, H * view.glRatio);
  fx.resize(W * view.glRatio, H * view.glRatio);
  camera(1, true);
}
window.addEventListener('resize', resize);

/* ---------------- Caméra ---------------- */
function camera(dt, snap = false) {
  const frac = 0.3;
  if (uni.alive) view.camX = uni.x - view.viewW * frac;
  const target = uni.y - 110;
  view.camCY = snap ? target : view.camCY + (target - view.camCY) * Math.min(1, dt * 4.5);
  const span = CFG.WORLD_BOTTOM - CFG.WORLD_TOP;
  if (view.viewH >= span) view.camY = CFG.WORLD_TOP - (view.viewH - span) / 2;
  else view.camY = clamp(view.camCY - view.viewH / 2, CFG.WORLD_TOP, CFG.WORLD_BOTTOM - view.viewH);
  view.shake = Math.max(0, view.shake - dt * 40);
  view.shakeX = (Math.random() - 0.5) * view.shake;
  view.shakeY = (Math.random() - 0.5) * view.shake;
}

/* ---------------- Événements de la licorne ---------------- */
const ev = {
  jump(u) {
    sfx.jump();
    // arc-en-ciel pailleté qui suit la trajectoire du saut
    if (G.arcs.length > 5) G.arcs.shift();
    G.arcs.push({ pts: [], active: true, life: 1, seed: Math.random() * 100 });
    parts.glitter(u.x, u.y, 10, { angle: Math.PI * 0.75, spread: 1.4, speed: 260 });
  },
  passUp(u, hole) {
    sfx.up();
    G.flash = 0.6;
    parts.glitter(u.x, surfaceY(u.floor - 1) + 10, 34, { rainbow: true, speed: 420, size: 9, jitter: 30 });
  },
  passDown(u, hole) {
    sfx.down();
    G.flash = 0.5;
    parts.glitter(u.x, surfaceY(u.floor) + 6, 34, { rainbow: true, speed: 380, size: 9, jitter: 30, g: 200 });
  },
  floorChange() {
    updateFloorsHud();
  },
  bonk(u) {
    sfx.bonk();
    parts.glitter(u.x + 30, u.y - CFG.HEAD_H, 8, { speed: 180, angle: Math.PI / 2, spread: 2 });
  },
  land(u, airT) {
    if (airT > 0.2) parts.glitter(u.x, u.y, 8, { angle: -Math.PI / 2, spread: 2.6, speed: 200, size: 5 });
  },
  hit(u, o) {
    sfx.hit();
    if (navigator.vibrate) navigator.vibrate(o.type === 'gate' ? 90 : 40);
    view.shake = o.type === 'gate' ? 22 : 12;
    G.combo = 0;
    const sy = surfaceY(u.floor);
    if (o.type === 'tar') parts.smoke(o.x + o.w / 2, sy - 10, 10);
    else {
      parts.shards(o.x + o.w / 2, sy - o.h / 2, o.type === 'gate' ? 30 : 16);
      parts.glitter(o.x + o.w / 2, sy - o.h / 2, 10, { speed: 300 });
    }
    toast(o.type === 'gate' ? 'Aïe ! La grille t’a freinée' : '', 0.9);
  },
  smash(u, o) {
    sfx.smash();
    G.smashes++;
    view.shake = 8;
    const sy = surfaceY(u.floor);
    parts.glitter(o.x + o.w / 2, sy - o.h / 2, 26, { rainbow: true, speed: 450, size: 9 });
  },
  gem(u, g) {
    if (g.kind === 'star') {
      sfx.star();
      u.boost = 3.5;
      u.penalty = 0;
      G.flash = 1;
      toast('Boost arc-en-ciel !', 1.4);
      parts.glitter(g.x, g.y, 40, { rainbow: true, speed: 500, size: 10 });
    } else {
      G.gems++;
      G.combo = G.comboT > 0 ? G.combo + 1 : 0;
      G.comboT = 0.6;
      sfx.gem(G.combo);
      parts.glitter(g.x, g.y, 7, { speed: 180, size: 6 });
    }
  },
};

/* ---------------- HUD ---------------- */
const hud = { dist: $('dist'), score: $('score'), danger: $('danger-fill'), floors: $('floors'), toast: $('toast'), speed: $('speed') };
let toastTimer = 0;
function toast(msg, dur = 1.6) {
  if (!msg) return;
  hud.toast.textContent = msg;
  hud.toast.classList.add('show');
  toastTimer = dur;
}
for (let i = 0; i < CFG.FLOORS; i++) hud.floors.appendChild(document.createElement('i'));
function updateFloorsHud() {
  [...hud.floors.children].forEach((el, i) => el.classList.toggle('on', i === uni.floor));
}
const meters = () => Math.max(0, Math.floor(uni.x / CFG.UNITS_PER_METER));
const score = () => meters() + G.gems * 10 + G.smashes * 25;
let lastHud = '';
function updateHud(dt) {
  const s = `${meters()}|${score()}`;
  if (s !== lastHud) {
    lastHud = s;
    hud.dist.textContent = `${meters()} m`;
    hud.score.textContent = `✦ ${score()}`;
  }
  hud.speed.textContent = `${Math.round(uni.speed / CFG.UNITS_PER_METER * 3.6)} km/h`;
  hud.danger.style.transform = `scaleX(${G.danger.toFixed(3)})`;
  stage.classList.toggle('danger', G.danger > 0.7 && G.state === 'playing');
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) hud.toast.classList.remove('show');
  }
}

/* ---------------- États ---------------- */
function resetRun(demo) {
  world.reset();
  parts.clear();
  uni.reset(0, CFG.START_FLOOR);
  G.t = 0;
  G.front = demo ? -5000 : -560;
  G.corrLevel = 0;
  G.corrSpeed = CFG.CORR_START;
  G.gems = 0;
  G.smashes = 0;
  G.combo = 0;
  G.danger = 0;
  G.overT = 0;
  G.arcs.length = 0;
  camera(1, true);
  updateFloorsHud();
}

function showScreen(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('show', s.id === id);
  document.body.classList.toggle('in-game', !id);
}

function start() {
  sfx.unlock();
  sfx.startMusic();
  if (matchMedia('(pointer: coarse)').matches && document.documentElement.requestFullscreen && !document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
  resetRun(false);
  G.state = 'playing';
  showScreen(null);
  toast('Galope !', 1.2);
}

function die() {
  uni.alive = false;
  G.state = 'dying';
  G.overT = 0;
  sfx.death();
  sfx.stopMusic();
  if (navigator.vibrate) navigator.vibrate([60, 40, 160]);
  parts.smoke(uni.x, uni.y - 50, 30);
  parts.glitter(uni.x, uni.y - 50, 40, { rainbow: true, speed: 400 });
}

function gameOver() {
  G.state = 'over';
  const sc = score();
  const record = sc > G.best;
  if (record) {
    G.best = sc;
    store.set(BEST_KEY, String(sc));
  }
  $('o-dist').textContent = `${meters()} m`;
  $('o-gems').textContent = G.gems;
  $('o-score').textContent = sc;
  $('o-best').textContent = G.best;
  $('o-record').style.display = record ? 'block' : 'none';
  showScreen('over');
}

function pause(on) {
  if (on && G.state === 'playing') {
    G.state = 'paused';
    sfx.stopMusic();
    showScreen('pause');
  } else if (!on && G.state === 'paused') {
    G.state = 'playing';
    sfx.startMusic();
    showScreen(null);
  }
}

/* ---------------- Mise à jour ---------------- */
function autopilot() {
  if (!uni.onGround) return;
  for (const o of world.floors[uni.floor].obstacles) {
    if (o.hit || o.x + o.w < uni.x) continue;
    const dx = o.x - uni.x;
    if (dx < 90 + uni.speed * 0.12 && o.type !== 'gate') uni.requestUp();
    break;
  }
  if (world.holeAt(uni.floor, uni.x, -30) && uni.floor < 4 && Math.random() < 0.03) uni.requestDown();
  if (uni.floor > 1 && world.holeAt(uni.floor - 1, uni.x + 60, -20) && Math.random() < 0.08) uni.requestUp();
}

function update(dt) {
  const playing = G.state === 'playing';
  const demo = G.state === 'title';
  G.t += dt;
  const base = demo ? 320 : Math.min(CFG.MAX_SPEED, CFG.START_SPEED + CFG.SPEED_GAIN * G.t);
  const d = demo ? 0.15 : Math.min(1, G.t / 140);
  world.ensure(uni.x + view.viewW * 1.3 + 400, base, d);

  if (demo) autopilot();
  uni.update(dt, world, base, ev);
  sfx.tempo = 1 + (uni.speed - CFG.START_SPEED) / 1400;

  // paillettes de galop
  if (uni.onGround && uni.speed > 0) {
    G.sparkT += dt * uni.speed / 260;
    while (G.sparkT > 1) {
      G.sparkT -= 1;
      parts.glitter(uni.x - 18 + rand(-14, 14), uni.y - 2, 1, { angle: -Math.PI * 0.85, spread: 0.8, speed: 160, minSpeed: 40, size: 5, life: 0.7, rainbow: uni.boost > 0 });
    }
  }

  // Corruption
  if (playing || G.state === 'dying') {
    const k = Math.floor(G.t / CFG.CORR_STEP);
    if (playing && k > G.corrLevel) {
      G.corrLevel = k;
      toast('La corruption accélère !', 1.8);
      sfx.warn();
      G.pulse = 1;
      view.shake = Math.max(view.shake, 6);
    }
    // la corruption suit au moins 92 % de la vitesse de base : chaque choc coûte du terrain
    G.corrSpeed = Math.max(CFG.CORR_START * Math.pow(CFG.CORR_MULT, G.corrLevel), base * CFG.CORR_MIN_RATIO);
    G.front += G.corrSpeed * dt * (G.state === 'dying' ? 1.6 : 1);
    const maxGap = view.viewW * 0.3 + 30; // la corruption reste visible à gauche
    if (G.front < uni.x - maxGap) G.front = uni.x - maxGap;
    G.danger = clamp(1 - (uni.x - G.front - 40) / (maxGap - 40), 0, 1);
    if (playing && uni.x - 30 < G.front) die();
    if (G.state === 'dying' && Math.random() < 0.5) parts.smoke(G.front + rand(0, 60), view.camY + rand(0, view.viewH), 1);
  } else {
    G.front = uni.x - 5000;
    G.danger = 0;
  }
  if (G.state === 'dying') {
    G.overT += dt;
    if (G.overT > 1.4) gameOver();
  }

  G.comboT = Math.max(0, G.comboT - dt);
  world.prune(Math.min(G.front, uni.x - view.viewW) - 500);
}

function updateArcs(dt) {
  for (const a of G.arcs) {
    if (a.active) {
      a.pts.push({ x: uni.x - 30, y: uni.y - 58 });
      if (a.pts.length > 90) a.pts.shift();
      // paillettes qui tombent de l'arc
      parts.glitter(uni.x - 30, uni.y - 58, 3, { rainbow: true, speed: 140, minSpeed: 20, size: 8, jitter: 18, g: 260, life: 1.1 });
      if (uni.onGround || !uni.alive) a.active = false;
    } else {
      a.life -= dt * 0.9;
      if (Math.random() < 0.5 && a.pts.length) {
        const p = a.pts[(Math.random() * a.pts.length) | 0];
        parts.glitter(p.x, p.y, 1, { rainbow: true, speed: 60, minSpeed: 10, size: 7, jitter: 14, g: 120 });
      }
    }
  }
  while (G.arcs.length && G.arcs[0].life <= 0) G.arcs.shift();
}

/* ---------------- Boucle ---------------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  const running = G.state !== 'paused';
  if (running) {
    G.time += dt;
    if (G.state !== 'over') update(dt);
    updateArcs(dt);
    parts.update(dt);
    camera(dt);
  }
  G.flash = Math.max(0, G.flash - dt * 2.5);
  G.pulse = Math.max(0, G.pulse - dt * 0.8);
  G.boostVis += ((uni.boost > 0 ? 1 : 0) - G.boostVis) * Math.min(1, dt * 6);
  updateHud(dt);
  render();
}

function render() {
  const s = view.scale * view.glRatio;
  const t = G.time % 600;
  bg.render({
    uRes: [bgC.width, bgC.height], uScale: s,
    uOff: [mod(view.camX * 0.4, 300), view.camY * 0.6],
    uOff2: [mod(view.camX * 0.15, 30 * 400), view.camY * 0.25],
    uTime: t, uDanger: G.danger, uBoost: G.boostVis,
  });
  renderer.draw(view, world, uni, parts, G, G.time, bg.ok, fx.ok);
  fx.render({
    uRes: [fxC.width, fxC.height], uScale: s,
    uFront: (G.front - view.camX) * s, uCamY: view.camY,
    uTime: t, uDanger: G.danger, uBoost: G.boostVis,
    uUni: [(uni.x - view.camX) * s, (uni.y - 55 - view.camY) * s],
    uFlash: G.flash, uPulse: G.pulse,
    uGOff: [mod(view.camX * 0.85, 26 * 400), view.camY * 0.85],
  });
}

/* ---------------- Entrées ---------------- */
new Input(stage, {
  up: () => {
    if (G.state === 'playing') uni.requestUp();
  },
  down: () => {
    if (G.state === 'playing') uni.requestDown();
  },
  tap: () => {
    if (G.state === 'playing') uni.requestUp();
  },
  pause: () => pause(G.state === 'playing'),
  enter: () => {
    if (G.state === 'title' || G.state === 'over') start();
    else if (G.state === 'paused') pause(false);
  },
  any: () => sfx.unlock(),
});
window.addEventListener('keydown', (e) => {
  if ((e.key === ' ' || e.key === 'ArrowUp') && (G.state === 'title' || G.state === 'over')) start();
});

const btn = (id, fn) => $(id).addEventListener('click', (e) => { e.stopPropagation(); fn(); });
btn('btn-play', start);
btn('btn-again', start);
btn('btn-resume', () => pause(false));
btn('btn-quit', () => { G.state = 'title'; resetRun(true); showScreen('title'); refreshBest(); });
btn('btn-pause', () => pause(true));
const muteBtn = $('btn-mute');
const refreshMute = () => muteBtn.classList.toggle('off', sfx.muted);
btn('btn-mute', () => { sfx.unlock(); sfx.setMuted(!sfx.muted); refreshMute(); });
for (const b of document.querySelectorAll('#hud button')) b.addEventListener('pointerdown', (e) => e.stopPropagation());
refreshMute();

function refreshBest() {
  $('best-title').textContent = G.best;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(true);
});

resize();
resetRun(true);
refreshBest();
showScreen('title');
requestAnimationFrame(frame);

// Accès debug pour les tests
window.__licorne = { G, uni, world, view, start };
