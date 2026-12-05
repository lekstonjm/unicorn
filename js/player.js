import { CFG, surfaceY, clamp, ACID } from './config.js';

export class Unicorn {
  constructor() {
    this.reset(0, CFG.START_FLOOR);
  }

  reset(x, floor) {
    this.x = x;
    this.floor = floor;
    this.y = surfaceY(floor);
    this.vy = 0;
    this.onGround = true;
    this.passingUp = false;
    this.penalty = 0;
    this.boost = 0;
    this.phase = 0;
    this.jumpBuf = 0;
    this.dropBuf = 0;
    this.stumble = 0;
    this.speed = CFG.START_SPEED;
    this.airT = 0;
    this.trail = [];
    this.alive = true;
    this.bob = 0;
  }

  requestUp() {
    this.jumpBuf = 0.16;
  }

  requestDown() {
    this.dropBuf = 0.38;
    if (!this.onGround && !this.passingUp) this.vy = Math.max(this.vy, 900); // piqué
  }

  update(dt, world, baseSpeed, ev) {
    const F = CFG.FLOORS;
    this.penalty = Math.max(0, this.penalty - dt * 0.42);
    this.boost = Math.max(0, this.boost - dt);
    this.stumble = Math.max(0, this.stumble - dt);

    const mult = (1 - this.penalty) * (this.boost > 0 ? 1.4 : 1);
    this.speed = this.alive ? baseSpeed * mult : 0;
    this.x += this.speed * dt;
    this.phase += (this.speed * dt) / 34;

    // Saut
    if (this.jumpBuf > 0 && this.onGround) {
      this.vy = -CFG.JUMP_V;
      this.onGround = false;
      this.jumpBuf = 0;
      ev.jump(this);
    }

    if (!this.onGround) {
      this.vy += CFG.GRAVITY * dt;
      this.airT += dt;
    }
    const prevY = this.y;
    this.y += this.vy * dt;

    // Plafond : trou -> on passe à l'étage du dessus, sinon on se cogne
    if (this.vy < 0 && !this.passingUp && this.floor > 0) {
      const ceil = surfaceY(this.floor - 1) + CFG.THICK;
      const head = this.y - CFG.HEAD_H;
      const prevHead = prevY - CFG.HEAD_H;
      if (head < ceil && prevHead >= ceil - 0.01) {
        const hole = world.holeAt(this.floor - 1, this.x, 30);
        if (hole) {
          this.passingUp = true;
          ev.passUp(this, hole);
        } else {
          this.y = ceil + CFG.HEAD_H;
          this.vy = 160;
          ev.bonk(this);
        }
      }
    }
    if (this.passingUp) {
      const s = surfaceY(this.floor - 1);
      if (this.y < s) {
        this.floor -= 1;
        this.passingUp = false;
        ev.floorChange(this, -1);
      } else if (this.vy > 0) {
        this.passingUp = false;
      }
    }

    // Sol (les trous sont fermés par un voile arc-en-ciel : on ne le traverse qu'en swipant vers le bas)
    const gy = surfaceY(this.floor);
    if (!this.passingUp && this.vy >= 0 && this.y >= gy) {
      const hole = this.floor < F - 1 ? world.holeAt(this.floor, this.x, -8) : null;
      if (hole && this.dropBuf > 0) {
        this.floor += 1;
        this.dropBuf = 0;
        this.onGround = false;
        this.vy = Math.max(this.vy, 380);
        ev.passDown(this, hole);
        ev.floorChange(this, +1);
      } else {
        if (!this.onGround) ev.land(this, this.airT);
        this.y = gy;
        this.vy = 0;
        this.onGround = true;
        this.airT = 0;
      }
    }

    // Collisions obstacles
    if (!this.passingUp && this.alive) {
      const sy = surfaceY(this.floor);
      const L = this.x - CFG.HIT_HALF_W, R = this.x + CFG.HIT_HALF_W;
      const T = this.y - CFG.HIT_H, B = this.y;
      for (const o of world.floors[this.floor].obstacles) {
        if (o.x > R) break;
        if (o.hit || o.x + o.w < L) continue;
        const top = sy - o.h;
        if (R > o.x + 6 && L < o.x + o.w - 6 && B > top + 4 && T < sy) {
          o.hit = true;
          if (this.boost > 0) {
            o.broken = o.type !== 'tar';
            ev.smash(this, o);
          } else {
            o.broken = o.type !== 'tar';
            this.penalty = Math.max(this.penalty, o.slow);
            this.stumble = 0.45;
            ev.hit(this, o);
          }
        }
      }
    }

    // Paillettes
    for (let f = Math.max(0, this.floor - 1); f <= Math.min(F - 1, this.floor + 1); f++) {
      for (const g of world.floors[f].gems) {
        if (g.x > this.x + 70) break;
        if (g.taken || g.x < this.x - 70) continue;
        const dx = g.x - (this.x + 12);
        const dy = g.y - (this.y - 50);
        if (dx * dx + dy * dy < 58 * 58) {
          g.taken = true;
          ev.gem(this, g);
        }
      }
    }

    this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    this.dropBuf = Math.max(0, this.dropBuf - dt);

    this.bob = this.onGround ? -Math.abs(Math.sin(this.phase)) * 5 : 0;
    this.trail.push({ x: this.x - 44, y: this.y - 62 + this.bob });
    if (this.trail.length > 28) this.trail.shift();
  }
}

/* ------------------------------------------------------------------ */
/*  Dessin de la licorne (sprite vectoriel animé, style girly)          */
/* ------------------------------------------------------------------ */

const OUT = '#3d0c30';

function legAngles(p, front, air) {
  if (air) return front ? [1.0, -1.7] : [-0.95, 0.5];
  const s = Math.sin(p);
  if (front) return [s * 0.75 + 0.12, -Math.max(0, Math.cos(p)) * 1.5];
  return [s * 0.7 - 0.12, Math.max(0, -Math.cos(p)) * 1.0];
}

function drawLeg(ctx, hx, hy, a, k, far) {
  const L1 = 24, L2 = 24;
  const kx = hx + Math.sin(a) * L1, ky = hy + Math.cos(a) * L1;
  const fx = kx + Math.sin(a + k) * L2, fy = ky + Math.cos(a + k) * L2;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(kx, ky);
  ctx.lineTo(fx, fy);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 12.5;
  ctx.stroke();
  ctx.strokeStyle = far ? '#efbcd9' : '#fff6fb';
  ctx.lineWidth = 8;
  ctx.stroke();
  // sabot doré
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(-(a + k));
  ctx.fillStyle = far ? '#c9962f' : '#ffd27a';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -3);
  ctx.lineTo(6, -3);
  ctx.lineTo(7, 5);
  ctx.lineTo(-7, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function strand(ctx, x0, y0, c1x, c1y, c2x, c2y, x1, y1, color, w) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = w + 3.5;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}

function sparkle(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

const BODY_GLITTER = [
  [-20, -62], [-4, -70], [12, -58], [-30, -50], [26, -64], [2, -48], [40, -92], [34, -76],
];

export function drawUnicorn(ctx, u, time) {
  const air = !u.onGround;
  ctx.save();
  ctx.translate(u.x, u.y + u.bob);

  let tilt = air ? clamp(u.vy / 2600, -0.28, 0.32) : 0;
  if (u.stumble > 0) tilt += Math.sin(u.stumble * 38) * 0.09;
  ctx.translate(0, -46);
  ctx.rotate(tilt);
  ctx.translate(0, 46);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const p = u.phase;
  const flow = Math.min(1.6, 0.6 + u.speed / 700);

  // Queue arc-en-ciel
  for (let j = 0; j < 6; j++) {
    const w = Math.sin(time * 9 + j * 0.8 + p * 0.3) * 7;
    const len = 52 * flow + j * 3;
    strand(ctx, -44, -60 + j * 1.5,
      -60, -72 + j * 3 + w * 0.5,
      -44 - len * 0.6, -40 + j * 4 - w,
      -44 - len, -50 + j * 5 + w,
      ACID[j], 6.5);
  }

  // Jambes du fond
  let la = legAngles(p + 0.6, false, air);
  drawLeg(ctx, -32, -47, la[0], la[1], true);
  la = legAngles(p + 2.6, true, air);
  drawLeg(ctx, 24, -46, la[0], la[1], true);

  // Corps
  ctx.beginPath();
  ctx.moveTo(-46, -56);
  ctx.bezierCurveTo(-48, -80, -10, -80, 20, -74);
  ctx.bezierCurveTo(42, -72, 52, -58, 44, -44);
  ctx.bezierCurveTo(36, -30, -20, -30, -36, -36);
  ctx.bezierCurveTo(-48, -40, -50, -48, -46, -56);
  const bg = ctx.createRadialGradient(-2, -66, 6, 0, -56, 58);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.6, '#ffe6f3');
  bg.addColorStop(1, '#f5b3d8');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Cou + tête
  ctx.beginPath();
  ctx.moveTo(12, -70);
  ctx.bezierCurveTo(24, -88, 34, -104, 50, -114);
  ctx.bezierCurveTo(58, -120, 70, -117, 76, -107);
  ctx.bezierCurveTo(82, -99, 90, -93, 88, -86);
  ctx.bezierCurveTo(86, -79, 76, -79, 68, -83);
  ctx.bezierCurveTo(60, -86, 56, -84, 50, -78);
  ctx.bezierCurveTo(46, -66, 44, -56, 40, -48);
  ctx.lineTo(12, -70);
  const hg = ctx.createLinearGradient(30, -120, 70, -70);
  hg.addColorStop(0, '#ffffff');
  hg.addColorStop(1, '#ffd9ee');
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Jambes de devant
  la = legAngles(p, false, air);
  drawLeg(ctx, -28, -48, la[0], la[1], false);
  la = legAngles(p + 2.0, true, air);
  drawLeg(ctx, 28, -47, la[0], la[1], false);

  // Crinière
  for (let j = 0; j < 6; j++) {
    const t = j / 5;
    const bx = 52 - t * 36, by = -116 + t * 42;
    const w = Math.sin(time * 10 + j * 0.9 + p * 0.4) * 6;
    const len = 30 * flow + 6;
    strand(ctx, bx, by,
      bx - 12, by - 8 + w * 0.3,
      bx - len * 0.7, by + 4 - w,
      bx - len, by + 14 + w,
      ACID[j], 7);
  }

  // Oreille
  ctx.beginPath();
  ctx.moveTo(54, -114);
  ctx.lineTo(53, -131);
  ctx.lineTo(64, -117);
  ctx.closePath();
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(56, -117);
  ctx.lineTo(55, -126);
  ctx.lineTo(60, -118);
  ctx.fillStyle = '#ff8fcb';
  ctx.fill();

  // Corne dorée torsadée
  ctx.beginPath();
  ctx.moveTo(63, -116);
  ctx.lineTo(82, -150);
  ctx.lineTo(72, -112);
  ctx.closePath();
  const cg = ctx.createLinearGradient(62, -112, 82, -150);
  cg.addColorStop(0, '#c48a2c');
  cg.addColorStop(0.4, '#ffe9a8');
  cg.addColorStop(0.7, '#ffd27a');
  cg.addColorStop(1, '#fff8e0');
  ctx.fillStyle = cg;
  ctx.fill();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,90,20,0.8)';
  ctx.lineWidth = 1.4;
  for (let k = 1; k < 5; k++) {
    const t = k / 5;
    const cx = 67.5 + (82 - 67.5) * t, cy = -114 + (-150 + 114) * t, hw = 4.5 * (1 - t);
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy + 1.5);
    ctx.lineTo(cx + hw, cy - 2.5);
    ctx.stroke();
  }

  // Mèche
  const fw = Math.sin(time * 9) * 3;
  strand(ctx, 62, -116, 70, -112, 74, -104 + fw, 70, -98 + fw, '#ff2fa0', 6);

  // Œil + cils
  ctx.fillStyle = '#12020f';
  ctx.beginPath();
  ctx.ellipse(67, -103, 4.6, 5.8, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(68.4, -105.2, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#12020f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(63.5, -106); ctx.lineTo(59.5, -110);
  ctx.moveTo(65, -108.5); ctx.lineTo(62.5, -113.5);
  ctx.moveTo(67.5, -109); ctx.lineTo(67, -114.5);
  ctx.stroke();

  // Joue rose + naseau
  ctx.fillStyle = 'rgba(255,90,170,0.45)';
  ctx.beginPath();
  ctx.arc(75, -93, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(84.5, -89, 1.8, 0.5, 3.6);
  ctx.stroke();

  // Paillettes sur la robe
  for (let k = 0; k < BODY_GLITTER.length; k++) {
    const tw = Math.sin(time * 6 + k * 2.3);
    if (tw > 0.2) sparkle(ctx, BODY_GLITTER[k][0], BODY_GLITTER[k][1], 2.5 * tw + 0.8, k % 2 ? '#ffd27a' : '#ff7cc4');
  }
  // Étincelle au bout de la corne
  const ts = 4 + Math.sin(time * 7) * 2.5;
  sparkle(ctx, 82, -150, ts + 3, 'rgba(255,255,255,0.95)');

  ctx.restore();
}
