import { rand, ACID } from './config.js';

const GLITTER = ['#ffffff', '#ff7cc4', '#ffd27a', '#ff2fa0', '#ffe3f2'];

export class Particles {
  constructor() {
    this.list = [];
  }

  clear() {
    this.list.length = 0;
  }

  add(p) {
    if (this.list.length > 650) this.list.splice(0, 50);
    p.max = p.life;
    p.rot = p.rot || 0;
    p.vr = p.vr || 0;
    p.g = p.g ?? 600;
    p.drag = p.drag ?? 0.98;
    this.list.push(p);
  }

  // Paillettes étoilées (rendu additif)
  glitter(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.angle ?? rand(0, Math.PI * 2);
      const spread = o.spread ?? Math.PI * 2;
      const ang = o.angle != null ? a + rand(-spread / 2, spread / 2) : a;
      const sp = rand(o.minSpeed ?? 60, o.speed ?? 260);
      const palette = o.rainbow ? ACID : GLITTER;
      this.add({
        type: 'spark',
        x: x + rand(-(o.jitter ?? 6), o.jitter ?? 6),
        y: y + rand(-(o.jitter ?? 6), o.jitter ?? 6),
        vx: Math.cos(ang) * sp + (o.vx ?? 0),
        vy: Math.sin(ang) * sp + (o.vy ?? 0),
        life: rand(0.35, o.life ?? 0.9),
        size: rand(o.minSize ?? 2.5, o.size ?? 7),
        color: palette[(Math.random() * palette.length) | 0],
        g: o.g ?? 300,
        drag: 0.96,
      });
    }
  }

  shards(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.add({
        type: 'shard',
        x: x + rand(-15, 15), y: y + rand(-20, 10),
        vx: rand(-80, 420), vy: rand(-520, -120),
        life: rand(0.6, 1.1), size: rand(4, 10),
        color: Math.random() < 0.7 ? '#12030f' : '#ff4fb4',
        rot: rand(0, 6), vr: rand(-12, 12), g: 1500, drag: 0.99,
      });
    }
  }

  smoke(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.add({
        type: 'smoke',
        x: x + rand(-20, 20), y: y + rand(-20, 20),
        vx: rand(-60, 60), vy: rand(-80, -10),
        life: rand(0.6, 1.3), size: rand(14, 34),
        color: Math.random() < 0.5 ? '#14021a' : '#2b0636',
        g: -40, drag: 0.97,
      });
    }
  }

  update(dt) {
    const L = this.list;
    let j = 0;
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      p.vy += p.g * dt;
      const d = Math.pow(p.drag, dt * 60);
      p.vx *= d;
      p.vy *= d;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      L[j++] = p;
    }
    L.length = j;
  }

  draw(ctx) {
    const L = this.list;
    // fumée et éclats (normal)
    for (const p of L) {
      const a = p.life / p.max;
      if (p.type === 'smoke') {
        ctx.globalAlpha = a * 0.55;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'shard') {
        ctx.globalAlpha = Math.min(1, a * 2);
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.5, p.size * 0.6);
        ctx.lineTo(-p.size * 0.5, p.size * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    // paillettes (additif)
    ctx.globalCompositeOperation = 'lighter';
    for (const p of L) {
      if (p.type !== 'spark') continue;
      const a = p.life / p.max;
      const s = p.size * (0.4 + a * 0.6) * (0.75 + 0.25 * Math.sin(p.life * 30));
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - s);
      ctx.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
      ctx.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
}
