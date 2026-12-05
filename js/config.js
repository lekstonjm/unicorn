// Réglages globaux du jeu (unités "monde" : 25 unités = 1 mètre)
export const CFG = {
  FLOOR_H: 240,        // hauteur d'un étage
  FLOORS: 6,           // nombre d'étages empilés
  THICK: 24,           // épaisseur d'une dalle
  LACE: 14,            // dentelle sous la dalle
  GRAVITY: 2900,
  JUMP_V: 1330,        // pic de saut ~305 > FLOOR_H : on peut traverser un trou du plafond
  HIT_HALF_W: 36,
  HIT_H: 76,
  HEAD_H: 92,
  START_SPEED: 340,
  SPEED_GAIN: 8.5,     // gain de vitesse par seconde
  MAX_SPEED: 1000,
  CORR_START: 260,     // vitesse initiale de la corruption
  CORR_MULT: 1.12,     // multiplicateur à chaque palier
  CORR_STEP: 10,       // secondes entre deux paliers
  CORR_MIN_RATIO: 0.92,
  START_FLOOR: 2,
  MIN_VIEW_W: 820,
  MIN_VIEW_W_PORTRAIT: 980,
  MIN_VIEW_H: 640,
  WORLD_TOP: -170,
  UNITS_PER_METER: 25,
};
CFG.WORLD_BOTTOM = CFG.FLOORS * CFG.FLOOR_H + CFG.THICK + 140;

export const surfaceY = (i) => (i + 1) * CFG.FLOOR_H;

export const PAL = {
  pink: '#ff4fb4',
  hot: '#ff1f8e',
  blush: '#ffc2e2',
  white: '#fff7fb',
  black: '#0b0510',
  plum: '#2a0a26',
  outline: '#3d0c30',
  gold: '#ffd27a',
};

// Arc-en-ciel acidulé
export const ACID = ['#ff2fa0', '#ff9a3c', '#f6ff3a', '#5cff8a', '#3ff0ff', '#b04dff'];

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const rand = (a, b) => a + Math.random() * (b - a);
export const lerp = (a, b, t) => a + (b - a) * t;
export const mod = (a, n) => ((a % n) + n) % n;
export const hash1 = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// localStorage peut être indisponible (navigation privée, iframe isolée)
export const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignoré */ } },
};
