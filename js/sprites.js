// Sprites pré-rendus (canvas hors écran) : dalles baroques, obstacles, gemmes, décor.
import { CFG } from './config.js';

export const RES = 3; // pixels par unité monde dans les sprites

function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * RES);
  c.height = Math.ceil(h * RES);
  const g = c.getContext('2d');
  g.scale(RES, RES);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  return [c, g];
}

function goldGrad(g, x0, y0, x1, y1) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, '#fff4c9');
  gr.addColorStop(0.35, '#ffd27a');
  gr.addColorStop(0.7, '#c48a2c');
  gr.addColorStop(1, '#7a4a10');
  return gr;
}

function volute(g, x, y, r, dir = 1, turns = 1.6) {
  g.beginPath();
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2 * dir;
    const rr = r * (1 - t * 0.85);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.stroke();
}

/* Dalle : laque noire, filigrane d'or, perles roses et dentelle */
function floorTile() {
  const W = 240, T = CFG.THICK, H = T + CFG.LACE;
  const [c, g] = mk(W, H);
  const lg = g.createLinearGradient(0, 0, 0, T);
  lg.addColorStop(0, '#2b0d24');
  lg.addColorStop(0.2, '#0c040b');
  lg.addColorStop(0.85, '#050205');
  lg.addColorStop(1, '#1d0819');
  g.fillStyle = lg;
  g.fillRect(0, 0, W, T);
  g.fillStyle = goldGrad(g, 0, 0, 0, 5);
  g.fillRect(0, 0, W, 5);
  g.fillStyle = '#ff4fb4';
  g.fillRect(0, 5, W, 1.2);

  g.strokeStyle = goldGrad(g, 0, 8, 0, 20);
  g.lineWidth = 1.3;
  for (let k = 0; k < 4; k++) {
    const cx = k * 60 + 30, cy = 14;
    g.beginPath();
    g.moveTo(cx - 26, cy + 3);
    g.bezierCurveTo(cx - 18, cy - 9, cx - 5, cy - 6, cx, cy);
    g.bezierCurveTo(cx + 5, cy + 6, cx + 18, cy + 9, cx + 26, cy - 3);
    g.stroke();
    volute(g, cx - 24, cy + 0.5, 3.2, -1);
    volute(g, cx + 24, cy - 0.5, 3.2, 1);
    g.fillStyle = '#ff4fb4';
    g.beginPath();
    g.arc(cx, cy, 2.3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(cx - 0.6, cy - 0.6, 0.8, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#b8862b';
  g.fillRect(0, T - 3.5, W, 1);
  for (let x = 4; x < W; x += 8) {
    const pg = g.createRadialGradient(x - 0.5, T - 2, 0.2, x, T - 1.5, 2);
    pg.addColorStop(0, '#fff');
    pg.addColorStop(1, '#ff9fd2');
    g.fillStyle = pg;
    g.beginPath();
    g.arc(x, T - 1.2, 1.6, 0, Math.PI * 2);
    g.fill();
  }
  // dentelle festonnée
  for (let x = 0; x < W; x += 20) {
    g.fillStyle = 'rgba(255,232,246,0.92)';
    g.beginPath();
    g.arc(x + 10, T, 10, 0, Math.PI);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(x + 10, T + 4, 3.4, 0, Math.PI * 2);
    g.fill();
    for (let k = -1; k <= 1; k += 2) {
      g.beginPath();
      g.arc(x + 10 + k * 5.5, T + 3, 1.4, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#ff7cc4';
    g.beginPath();
    g.arc(x + 10, T + 9.5, 1.3, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

/* Volute dorée posée au bord des trous */
function holeCap() {
  const [c, g] = mk(22, 34);
  g.strokeStyle = goldGrad(g, 0, 0, 22, 34);
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(11, 34);
  g.bezierCurveTo(11, 22, 4, 16, 6, 8);
  g.stroke();
  volute(g, 11, 8, 6, 1, 1.5);
  g.fillStyle = '#ff4fb4';
  g.beginPath();
  g.arc(11, 8, 2, 0, Math.PI * 2);
  g.fill();
  return c;
}

function rose(g, x, y, r) {
  const rg = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  rg.addColorStop(0, '#ff9ad2');
  rg.addColorStop(0.6, '#ff1f8e');
  rg.addColorStop(1, '#8a0045');
  g.fillStyle = rg;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#5a0030';
  g.lineWidth = 1.1;
  volute(g, x, y, r * 0.8, 1, 2.2);
  g.strokeStyle = '#2a0018';
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}

function thornStem(g, pts) {
  g.strokeStyle = '#1a0614';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  g.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
  g.stroke();
  g.fillStyle = '#1a0614';
  for (let t = 0.2; t < 0.95; t += 0.18) {
    const it = 1 - t;
    const x = it * it * it * pts[0] + 3 * it * it * t * pts[2] + 3 * it * t * t * pts[4] + t * t * t * pts[6];
    const y = it * it * it * pts[1] + 3 * it * it * t * pts[3] + 3 * it * t * t * pts[5] + t * t * t * pts[7];
    const s = t * 10 % 2 > 1 ? 1 : -1;
    g.beginPath();
    g.moveTo(x - 1.5, y);
    g.lineTo(x + 5 * s, y - 3);
    g.lineTo(x + 1.5, y + 1);
    g.fill();
  }
}

function roseBush() {
  const [c, g] = mk(70, 58);
  g.fillStyle = '#12040f';
  g.beginPath();
  g.ellipse(35, 58, 34, 8, 0, Math.PI, Math.PI * 2);
  g.fill();
  thornStem(g, [35, 58, 20, 44, 10, 34, 14, 20]);
  thornStem(g, [35, 58, 34, 40, 44, 26, 40, 10]);
  thornStem(g, [35, 58, 50, 46, 62, 40, 58, 24]);
  thornStem(g, [35, 58, 26, 48, 4, 50, 2, 40]);
  thornStem(g, [35, 58, 46, 52, 66, 56, 68, 46]);
  g.fillStyle = '#3a0a30';
  for (const [x, y, a] of [[22, 40, -0.6], [48, 36, 0.5], [30, 30, -0.3], [56, 46, 0.8], [12, 46, -1]]) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  rose(g, 15, 21, 8.5);
  rose(g, 40, 11, 9.5);
  rose(g, 58, 26, 8);
  rose(g, 30, 36, 6);
  return c;
}

function shards() {
  const [c, g] = mk(56, 84);
  const crystal = (pts, hi) => {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    const gr = g.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
    gr.addColorStop(0, '#000');
    gr.addColorStop(0.55, '#24062b');
    gr.addColorStop(1, '#4a0c52');
    g.fillStyle = gr;
    g.fill();
    g.strokeStyle = '#ff4fb4';
    g.lineWidth = 1.5;
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(hi[0], hi[1]);
    g.lineTo(hi[2], hi[3]);
    g.stroke();
  };
  crystal([[4, 84], [2, 46], [12, 34], [20, 84]], [6, 74, 10, 44]);
  crystal([[38, 84], [44, 40], [54, 50], [54, 84]], [46, 76, 47, 50]);
  crystal([[14, 84], [20, 18], [29, 0], [36, 22], [42, 84]], [24, 76, 27, 12]);
  return c;
}

function gate() {
  const H = CFG.FLOOR_H - CFG.THICK;
  const [c, g] = mk(46, H);
  const iron = (lw) => {
    g.strokeStyle = '#ff4fb4';
    g.lineWidth = lw + 2;
    g.stroke();
    g.strokeStyle = '#0a0309';
    g.lineWidth = lw;
    g.stroke();
  };
  g.beginPath();
  g.moveTo(5, H); g.lineTo(5, 0);
  g.moveTo(41, H); g.lineTo(41, 0);
  g.moveTo(23, H); g.lineTo(23, 0);
  iron(4);
  g.beginPath();
  g.moveTo(5, 8); g.lineTo(41, 8);
  g.moveTo(5, H - 10); g.lineTo(41, H - 10);
  iron(3);
  for (let y = 24; y < H - 30; y += 44) {
    g.beginPath();
    g.moveTo(23, y);
    g.bezierCurveTo(10, y + 2, 8, y + 18, 14, y + 22);
    g.moveTo(23, y);
    g.bezierCurveTo(36, y + 2, 38, y + 18, 32, y + 22);
    iron(2.2);
    g.strokeStyle = '#0a0309';
    g.lineWidth = 2;
    volute(g, 14, y + 18, 4, -1);
    volute(g, 32, y + 18, 4, 1);
  }
  // vigne de ronces
  g.strokeStyle = '#1d0518';
  g.lineWidth = 2.5;
  g.beginPath();
  for (let y = 0; y <= H; y += 4) {
    const x = 23 + Math.sin(y * 0.07) * 18;
    y ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
  g.fillStyle = '#1d0518';
  for (let y = 10; y < H; y += 13) {
    const x = 23 + Math.sin(y * 0.07) * 18;
    g.beginPath();
    g.moveTo(x - 2, y);
    g.lineTo(x + (y % 26 ? 6 : -6), y - 4);
    g.lineTo(x + 2, y + 1);
    g.fill();
  }
  for (let y = 30; y < H - 10; y += 52) rose(g, 23 + Math.sin(y * 0.07) * 18, y, 6.5);
  // cœur baroque central
  const cy = H * 0.5;
  g.beginPath();
  g.moveTo(23, cy + 12);
  g.bezierCurveTo(4, cy - 2, 12, cy - 16, 23, cy - 6);
  g.bezierCurveTo(34, cy - 16, 42, cy - 2, 23, cy + 12);
  g.fillStyle = goldGrad(g, 10, cy - 14, 36, cy + 12);
  g.fill();
  g.strokeStyle = '#3d0c30';
  g.lineWidth = 1.5;
  g.stroke();
  for (const x of [5, 23, 41]) {
    g.fillStyle = goldGrad(g, x - 4, H - 8, x + 4, H);
    g.beginPath();
    g.arc(x, H - 4, 3.5, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

function tarBase() {
  const [c, g] = mk(140, 16);
  const gr = g.createLinearGradient(0, 2, 0, 16);
  gr.addColorStop(0, '#3b0b44');
  gr.addColorStop(0.4, '#0b020c');
  gr.addColorStop(1, '#000');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, 16);
  g.bezierCurveTo(8, 6, 30, 3, 60, 4);
  g.bezierCurveTo(90, 2, 128, 5, 140, 16);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(190,80,255,0.7)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(18, 8);
  g.bezierCurveTo(40, 4, 80, 4, 110, 7);
  g.stroke();
  return c;
}

function gem(hue) {
  const [c, g] = mk(26, 32);
  g.translate(13, 15);
  const L = (l) => (hue === 0 ? `hsl(330,15%,${Math.min(98, l + 15)}%)` : `hsl(${hue},95%,${l}%)`);
  const poly = (pts, col) => {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fillStyle = col;
    g.fill();
  };
  poly([-11, -4, -5, -12, 5, -12, 11, -4], L(80));
  poly([-5, -12, 0, -4, 5, -12], L(90));
  poly([-11, -4, 0, 15, -3, -4], L(62));
  poly([-3, -4, 0, 15, 3, -4], L(75));
  poly([3, -4, 0, 15, 11, -4], L(48));
  g.strokeStyle = '#3d0c30';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-11, -4); g.lineTo(-5, -12); g.lineTo(5, -12); g.lineTo(11, -4); g.lineTo(0, 15); g.closePath();
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-7, -5); g.lineTo(-3, -10);
  g.stroke();
  return c;
}

function star() {
  const [c, g] = mk(52, 52);
  g.translate(26, 26);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 9.5 : 21;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  let fill;
  if (g.createConicGradient) {
    fill = g.createConicGradient(0, 0, 0);
    ['#ff2fa0', '#ff9a3c', '#f6ff3a', '#5cff8a', '#3ff0ff', '#b04dff', '#ff2fa0'].forEach((col, i) => fill.addColorStop(i / 6, col));
  } else {
    fill = g.createLinearGradient(-20, -20, 20, 20);
    ['#ff2fa0', '#f6ff3a', '#3ff0ff', '#b04dff'].forEach((col, i) => fill.addColorStop(i / 3, col));
  }
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 2.4;
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath();
  g.arc(0, 0, 4, 0, Math.PI * 2);
  g.fill();
  return c;
}

/* Miroir ovale baroque (décor mural) */
function mirror() {
  const [c, g] = mk(96, 140);
  const cx = 48, cy = 74;
  const gl = g.createRadialGradient(cx - 8, cy - 14, 4, cx, cy, 46);
  gl.addColorStop(0, '#5a1a50');
  gl.addColorStop(0.6, '#200a1e');
  gl.addColorStop(1, '#0a0309');
  g.fillStyle = gl;
  g.beginPath();
  g.ellipse(cx, cy, 30, 44, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255,200,240,0.25)';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(cx - 14, cy + 10);
  g.lineTo(cx + 8, cy - 28);
  g.stroke();
  g.strokeStyle = goldGrad(g, 0, 20, 96, 130);
  g.lineWidth = 6;
  g.beginPath();
  g.ellipse(cx, cy, 33, 47, 0, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2.2;
  g.strokeStyle = goldGrad(g, 0, 0, 96, 140);
  volute(g, cx - 18, 20, 9, -1);
  volute(g, cx + 18, 20, 9, 1);
  volute(g, cx - 38, cy, 8, 1);
  volute(g, cx + 38, cy, 8, -1);
  volute(g, cx - 14, 128, 7, 1);
  volute(g, cx + 14, 128, 7, -1);
  // couronne
  g.fillStyle = goldGrad(g, cx - 12, 4, cx + 12, 22);
  g.beginPath();
  g.moveTo(cx - 12, 22);
  g.lineTo(cx - 13, 8); g.lineTo(cx - 6, 14); g.lineTo(cx, 3); g.lineTo(cx + 6, 14); g.lineTo(cx + 13, 8);
  g.lineTo(cx + 12, 22);
  g.closePath();
  g.fill();
  g.fillStyle = '#ff4fb4';
  g.beginPath();
  g.arc(cx, 16, 2.6, 0, Math.PI * 2);
  g.fill();
  return c;
}

/* Lustre (accroché au plafond) */
const CANDLES = [14, 39, 65, 91, 116];
function chandelier() {
  const [c, g] = mk(130, 96);
  g.strokeStyle = goldGrad(g, 60, 0, 70, 40);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(65, 0);
  g.lineTo(65, 30);
  g.stroke();
  g.strokeStyle = goldGrad(g, 0, 40, 130, 80);
  g.lineWidth = 3;
  for (const x of CANDLES) {
    g.beginPath();
    g.moveTo(65, 44);
    g.bezierCurveTo(65 + (x - 65) * 0.3, 70, x, 76, x, 64);
    g.stroke();
  }
  g.fillStyle = goldGrad(g, 52, 28, 78, 56);
  g.beginPath();
  g.moveTo(54, 30);
  g.bezierCurveTo(48, 44, 58, 54, 65, 56);
  g.bezierCurveTo(72, 54, 82, 44, 76, 30);
  g.closePath();
  g.fill();
  for (const x of CANDLES) {
    g.fillStyle = goldGrad(g, x - 6, 60, x + 6, 66);
    g.fillRect(x - 6, 62, 12, 3);
    g.fillStyle = '#fff3fa';
    g.fillRect(x - 2.5, 48, 5, 14);
  }
  // pampilles
  for (let i = 0; i < 8; i++) {
    const x = 22 + i * 12.3, y = 80 + (i % 2) * 6;
    g.fillStyle = i % 2 ? 'rgba(255,170,220,0.9)' : 'rgba(255,255,255,0.85)';
    g.beginPath();
    g.moveTo(x, y - 5); g.lineTo(x + 2.5, y); g.lineTo(x, y + 6); g.lineTo(x - 2.5, y);
    g.closePath();
    g.fill();
  }
  return c;
}

export function buildSprites() {
  return {
    floor: floorTile(),
    cap: holeCap(),
    rose: roseBush(),
    shard: shards(),
    gate: gate(),
    tar: tarBase(),
    gems: { 330: gem(330), 300: gem(300), 185: gem(185), 45: gem(45), 0: gem(0) },
    star: star(),
    mirror: mirror(),
    chandelier: chandelier(),
    candles: CANDLES,
  };
}
