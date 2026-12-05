import { CFG, surfaceY, hash1, ACID } from './config.js';
import { RES } from './sprites.js';
import { drawUnicorn } from './player.js';

const SLAB_H = CFG.THICK + CFG.LACE;

export class Renderer {
  constructor(ctx, sprites) {
    this.ctx = ctx;
    this.sp = sprites;
    this.floorPat = ctx.createPattern(sprites.floor, 'repeat-x');
  }

  draw(view, world, uni, parts, G, time, glBg, glFx) {
    const ctx = this.ctx;
    const { dpr, scale, camX, camY, viewW, viewH } = view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    if (!glBg) {
      const g = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
      g.addColorStop(0, '#0d0210');
      g.addColorStop(1, '#2a0626');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    const k = dpr * scale;
    ctx.setTransform(k, 0, 0, k, (-camX + view.shakeX) * k, (-camY + view.shakeY) * k);

    const x0 = camX - 60, x1 = camX + viewW + 60;
    const y0 = camY, y1 = camY + viewH;
    const F = CFG.FLOORS;
    const visible = [];
    for (let i = 0; i < F; i++) {
      const sy = surfaceY(i);
      if (sy + SLAB_H >= y0 - 40 && sy - CFG.FLOOR_H <= y1 + 40) visible.push(i);
    }

    this.decor(visible, world, x0, x1, time);

    // socle sous le dernier étage
    const bottom = surfaceY(F - 1) + CFG.THICK;
    if (bottom < y1) {
      const g = ctx.createLinearGradient(0, bottom, 0, bottom + 300);
      g.addColorStop(0, '#12040f');
      g.addColorStop(1, '#040104');
      ctx.fillStyle = g;
      ctx.fillRect(x0, bottom, x1 - x0, y1 - bottom + 400);
    }

    for (const i of visible) this.slab(i, world, x0, x1, time, uni);

    for (const i of visible) this.obstacles(i, world, x0, x1, time);
    for (const i of visible) this.gems(i, world, x0, x1, time);

    // ombre
    if (uni.alive || G.state !== 'over') {
      const sy = surfaceY(uni.floor);
      const hgt = Math.max(0, sy - uni.y);
      if (hgt < 260 && !uni.passingUp) {
        ctx.fillStyle = `rgba(0,0,0,${0.35 * (1 - hgt / 260)})`;
        ctx.beginPath();
        ctx.ellipse(uni.x, sy + 1, 42 * (1 - hgt / 520), 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.arcs(G.arcs, time);
    this.trail(uni, G);
    drawUnicorn(ctx, uni, time);
    parts.draw(ctx);

    if (!glFx) this.fallbackCorruption(G, view);
  }

  decor(visible, world, x0, x1, time) {
    const ctx = this.ctx;
    const D = 650;
    ctx.globalAlpha = 0.8;
    for (const i of visible) {
      const sy = surfaceY(i);
      for (let k = Math.floor(x0 / D) - 1; k <= Math.floor(x1 / D); k++) {
        const hv = hash1(k * 7.3 + i * 13.1);
        const x = k * D + 80 + hv * 420;
        if (hv < 0.38) {
          ctx.drawImage(this.sp.mirror, x - 48, sy - 190, 96, 140);
        } else if (hv < 0.66 && i > 0 && !world.holeOverlap(i - 1, x - 70, x + 70)) {
          const top = surfaceY(i - 1) + SLAB_H - 4;
          const sway = Math.sin(time * 1.3 + k) * 0.03;
          ctx.save();
          ctx.translate(x, top);
          ctx.rotate(sway);
          ctx.drawImage(this.sp.chandelier, -65, 0, 130, 96);
          ctx.globalCompositeOperation = 'lighter';
          for (const cx of this.sp.candles) {
            const fl = 1 + Math.sin(time * 14 + cx + k) * 0.15;
            const gx = cx - 65, gy = 44;
            const rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 16 * fl);
            rg.addColorStop(0, 'rgba(255,230,180,0.9)');
            rg.addColorStop(0.3, 'rgba(255,120,190,0.35)');
            rg.addColorStop(1, 'rgba(255,80,180,0)');
            ctx.fillStyle = rg;
            ctx.fillRect(gx - 18, gy - 18, 36, 36);
          }
          ctx.globalCompositeOperation = 'source-over';
          ctx.restore();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  slab(i, world, x0, x1, time, uni) {
    const ctx = this.ctx;
    const sy = surfaceY(i);
    const holes = i < CFG.FLOORS - 1 ? world.floors[i].holes : [];
    this.floorPat.setTransform(new DOMMatrix([1 / RES, 0, 0, 1 / RES, 0, sy]));
    ctx.fillStyle = this.floorPat;
    let cur = x0;
    const vis = [];
    for (const h of holes) {
      if (h.x + h.w < x0) continue;
      if (h.x > x1) break;
      vis.push(h);
      if (h.x > cur) ctx.fillRect(cur, sy, h.x - cur, SLAB_H);
      cur = Math.max(cur, h.x + h.w);
    }
    if (cur < x1) ctx.fillRect(cur, sy, x1 - cur, SLAB_H);

    for (const h of vis) {
      // voile arc-en-ciel
      const g = ctx.createLinearGradient(h.x, 0, h.x + h.w, 0);
      for (let s = 0; s <= 6; s++) {
        const hue = (time * 70 + s * 55 + h.seed * 30) % 360;
        g.addColorStop(s / 6, `hsla(${hue},100%,66%,0.42)`);
      }
      ctx.fillStyle = g;
      ctx.fillRect(h.x, sy + 1, h.w, CFG.THICK - 4);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.25 * Math.sin(time * 5 + h.seed)})`;
      ctx.fillRect(h.x, sy, h.w, 1.6);
      // reflets
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 4; s++) {
        const px = h.x + ((time * 90 + s * h.w * 0.27 + h.seed * 40) % h.w);
        ctx.fillStyle = ACID[(s + (h.seed | 0)) % ACID.length];
        ctx.globalAlpha = 0.6;
        ctx.fillRect(px, sy + 3 + (s % 2) * 8, 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      // volutes aux bords
      ctx.drawImage(this.sp.cap, h.x - 11, sy - 12, 22, 34);
      ctx.save();
      ctx.translate(h.x + h.w, sy - 12);
      ctx.scale(-1, 1);
      ctx.drawImage(this.sp.cap, -11, 0, 22, 34);
      ctx.restore();

      // indications ▼ / ▲ quand le trou est utile à la licorne
      const ahead = h.x + h.w * 0.5 - uni.x;
      if (ahead > -h.w * 0.5 && ahead < 950) {
        const near = 1 - Math.max(0, ahead) / 950;
        const cx = h.x + h.w * 0.5;
        const b = Math.sin(time * 7) * 5;
        if (uni.floor === i) this.chevrons(cx, sy - 34 + b, 1, near, time);
        else if (uni.floor === i + 1) this.chevrons(cx, sy + SLAB_H + 26 - b, -1, near, time);
      }
    }
  }

  chevrons(x, y, dir, a, time) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.55 * a;
    for (let n = 0; n < 2; n++) {
      const yy = y + n * 13 * dir;
      ctx.beginPath();
      ctx.moveTo(x - 14, yy - 6 * dir);
      ctx.lineTo(x, yy + 6 * dir);
      ctx.lineTo(x + 14, yy - 6 * dir);
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(255,79,180,0.35)';
      ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = n ? '#ffd27a' : '#fff';
      ctx.stroke();
    }
    ctx.restore();
  }

  obstacles(i, world, x0, x1, time) {
    const ctx = this.ctx;
    const sy = surfaceY(i);
    for (const o of world.floors[i].obstacles) {
      if (o.x + o.w < x0) continue;
      if (o.x > x1) break;
      if (o.broken) continue;
      if (o.type === 'tar') {
        ctx.drawImage(this.sp.tar, o.x, sy - 14, 140, 16);
        // bulles
        for (let b = 0; b < 4; b++) {
          const ph = (time * 0.8 + b * 0.27 + o.seed) % 1;
          const bx = o.x + 20 + ((b * 37 + o.seed * 13) % 100);
          ctx.strokeStyle = `rgba(200,90,255,${0.8 * (1 - ph)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bx, sy - 8 - ph * 6, 1.5 + ph * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        const img = this.sp[o.type];
        const glow = 0.5 + 0.5 * Math.sin(time * 4 + o.seed);
        if (o.type === 'gate') {
          ctx.fillStyle = `rgba(120,0,90,${0.15 + 0.12 * glow})`;
          ctx.fillRect(o.x - 8, sy - o.h, o.w + 16, o.h);
        }
        ctx.drawImage(img, o.x, sy - o.h, o.w, o.h);
      }
    }
  }

  gems(i, world, x0, x1, time) {
    const ctx = this.ctx;
    for (const g of world.floors[i].gems) {
      if (g.x < x0) continue;
      if (g.x > x1) break;
      if (g.taken) continue;
      const bob = Math.sin(time * 4 + g.seed) * 4;
      if (g.kind === 'star') {
        const s = 1 + Math.sin(time * 6) * 0.08;
        ctx.save();
        ctx.translate(g.x, g.y + bob);
        ctx.globalCompositeOperation = 'lighter';
        const rg = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
        rg.addColorStop(0, 'rgba(255,255,255,0.7)');
        rg.addColorStop(0.4, `hsla(${(time * 120) % 360},100%,60%,0.35)`);
        rg.addColorStop(1, 'rgba(255,0,150,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(-46, -46, 92, 92);
        ctx.globalCompositeOperation = 'source-over';
        ctx.rotate(time * 1.5);
        ctx.scale(s, s);
        ctx.drawImage(this.sp.star, -26, -26, 52, 52);
        ctx.restore();
      } else {
        const spin = Math.cos(time * 3 + g.seed);
        ctx.save();
        ctx.translate(g.x, g.y + bob);
        ctx.scale(0.35 + 0.65 * Math.abs(spin), 1);
        ctx.drawImage(this.sp.gems[g.hue], -13, -15, 26, 32);
        ctx.restore();
        if (Math.sin(time * 5 + g.seed * 3) > 0.85) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = '#fff';
          const s = 7;
          const px = g.x + 6, py = g.y + bob - 10;
          ctx.beginPath();
          ctx.moveTo(px, py - s);
          ctx.quadraticCurveTo(px, py, px + s, py);
          ctx.quadraticCurveTo(px, py, px, py + s);
          ctx.quadraticCurveTo(px, py, px - s, py);
          ctx.quadraticCurveTo(px, py, px, py - s);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
        }
      }
    }
  }

  trail(uni, G) {
    const T = uni.trail;
    if (T.length < 3) return;
    const ctx = this.ctx;
    const first = T[0], last = T[T.length - 1];
    const boost = uni.boost > 0;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let b = 0; b < 6; b++) {
      const off = (b - 2.5) * (boost ? 5 : 3.2);
      const g = ctx.createLinearGradient(first.x, 0, last.x, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, ACID[b]);
      ctx.strokeStyle = g;
      ctx.lineWidth = boost ? 5 : 3.2;
      ctx.globalAlpha = boost ? 0.85 : 0.5;
      ctx.beginPath();
      for (let n = 0; n < T.length; n++) {
        const p = T[n];
        const wave = Math.sin(n * 0.5 + G.time * 10) * (T.length - n) * 0.12;
        n ? ctx.lineTo(p.x, p.y + off + wave) : ctx.moveTo(p.x, p.y + off + wave);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // Arc-en-ciel de saut : 6 bandes acidulées, halo additif, cœur blanc et paillettes
  arcs(arcs, time) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const a of arcs) {
      const P = a.pts;
      if (P.length < 3) continue;
      const fade = a.active ? 1 : Math.max(0, a.life);
      const grow = Math.min(1, P.length / 8);
      // normales lissées
      const N = P.map((p, i) => {
        const q0 = P[Math.max(0, i - 2)], q1 = P[Math.min(P.length - 1, i + 2)];
        const dx = q1.x - q0.x, dy = q1.y - q0.y;
        const l = Math.hypot(dx, dy) || 1;
        return [-dy / l, dx / l];
      });
      const path = (off) => {
        ctx.beginPath();
        for (let i = 0; i < P.length; i++) {
          const w = off * (0.35 + 0.65 * Math.sin(Math.min(1, i / 10) * Math.PI / 2)) * grow;
          const x = P[i].x + N[i][0] * w, y = P[i].y + N[i][1] * w;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      };
      // halo
      ctx.globalAlpha = 0.22 * fade;
      ctx.lineWidth = 64;
      ctx.strokeStyle = `hsl(${(time * 90 + a.seed) % 360},100%,65%)`;
      path(0);
      ctx.stroke();
      // bandes
      for (let b = 0; b < 6; b++) {
        const off = (b - 2.5) * 7.5;
        path(off);
        ctx.strokeStyle = ACID[b];
        ctx.globalAlpha = 0.35 * fade;
        ctx.lineWidth = 15;
        ctx.stroke();
        ctx.globalAlpha = 0.95 * fade;
        ctx.lineWidth = 6.5;
        ctx.stroke();
      }
      // cœur blanc éclatant
      path(0);
      ctx.strokeStyle = '#fff';
      ctx.globalAlpha = 0.8 * fade;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // paillettes scintillantes posées sur l'arc
      ctx.fillStyle = '#fff';
      for (let i = 1; i < P.length; i += 3) {
        const tw = Math.sin(time * 14 + i * 1.7 + a.seed);
        if (tw < 0.3) continue;
        const off = (((i * 37 + a.seed * 13) % 6) - 2.5) * 7.5 * grow;
        const x = P[i].x + N[i][0] * off, y = P[i].y + N[i][1] * off;
        const s = 3 + tw * 6;
        ctx.globalAlpha = fade * tw;
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.quadraticCurveTo(x, y, x + s, y);
        ctx.quadraticCurveTo(x, y, x, y + s);
        ctx.quadraticCurveTo(x, y, x - s, y);
        ctx.quadraticCurveTo(x, y, x, y - s);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  fallbackCorruption(G, view) {
    const ctx = this.ctx;
    const fx = G.front;
    if (fx + 120 < view.camX - 200) return;
    const g = ctx.createLinearGradient(fx - 300, 0, fx + 120, 0);
    g.addColorStop(0, 'rgba(5,0,8,1)');
    g.addColorStop(0.7, 'rgba(30,0,40,0.9)');
    g.addColorStop(1, 'rgba(120,0,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(view.camX - 200, view.camY - 50, fx + 120 - (view.camX - 200), view.viewH + 100);
  }
}
