import { CFG, surfaceY, rand } from './config.js';

// Obstacles : ils ralentissent la licorne (slow = perte de vitesse instantanée)
export const OBST = {
  rose:  { w: 70,  h: 58, slow: 0.45 },               // buisson de roses épineuses
  shard: { w: 56,  h: 84, slow: 0.55 },               // cristaux d'obsidienne
  tar:   { w: 140, h: 12, slow: 0.5 },                // flaque de goudron corrompu
  gate:  { w: 46,  h: CFG.FLOOR_H - CFG.THICK, slow: 0.72 }, // grille baroque : impossible à sauter
};

function pickType(d) {
  const weights = [
    ['rose', 1],
    ['shard', 0.5 + d],
    ['tar', 0.45 + 0.6 * d],
    ['gate', d > 0.12 ? 0.18 + 0.4 * d : 0],
  ];
  let total = 0;
  for (const [, w] of weights) total += w;
  let r = Math.random() * total;
  for (const [t, w] of weights) {
    if ((r -= w) <= 0) return t;
  }
  return 'rose';
}

export class World {
  constructor() {
    this.reset();
  }

  reset() {
    const F = CFG.FLOORS;
    this.floors = Array.from({ length: F }, () => ({ holes: [], obstacles: [], gems: [] }));
    this.nextHole = Array.from({ length: F }, () => rand(900, 1700));
    this.nextObs = Array.from({ length: F }, () => rand(1200, 1900));
    this.nextGem = Array.from({ length: F }, () => rand(450, 900));
  }

  surfaceY(i) {
    return surfaceY(i);
  }

  // Trou dans le sol de l'étage i (qui mène à l'étage i+1)
  holeAt(i, x, margin = 0) {
    if (i < 0 || i >= CFG.FLOORS - 1) return null;
    for (const h of this.floors[i].holes) {
      if (h.x - margin > x) break;
      if (x >= h.x - margin && x <= h.x + h.w + margin) return h;
    }
    return null;
  }

  holeOverlap(i, a, b) {
    if (i < 0 || i >= CFG.FLOORS - 1) return null;
    for (const h of this.floors[i].holes) {
      if (h.x > b) break;
      if (h.x + h.w >= a) return h;
    }
    return null;
  }

  // Une grille doit toujours avoir une échappatoire : un trou avant elle,
  // dans le sol (on descend) ou dans le plafond (on monte).
  hasEscape(i, x) {
    const ok = (fi) => {
      if (fi < 0 || fi >= CFG.FLOORS - 1) return false;
      for (const h of this.floors[fi].holes) {
        const end = h.x + h.w;
        if (end > x - 200) break;
        if (end >= x - 950) return true;
      }
      return false;
    };
    return ok(i) || ok(i - 1);
  }

  ensure(untilX, speed, d) {
    const F = CFG.FLOORS;
    // 1. trous (générés plus loin, pour pouvoir placer les grilles)
    for (let i = 0; i < F - 1; i++) {
      const fl = this.floors[i];
      while (this.nextHole[i] < untilX + 2200) {
        const w = 230 + speed * 0.17 + Math.random() * 40;
        fl.holes.push({ x: this.nextHole[i], w, seed: Math.random() * 100 });
        this.nextHole[i] += w + rand(420, 1300) * (1 - d * 0.25);
      }
    }
    // 2. obstacles
    for (let i = 0; i < F; i++) {
      const fl = this.floors[i];
      let guard = 0;
      while (this.nextObs[i] < untilX && guard++ < 50) {
        const x = this.nextObs[i];
        let type = pickType(d);
        if (type === 'gate' && !this.hasEscape(i, x)) type = 'rose';
        const dim = OBST[type];
        // pas d'obstacle sur un voile ni juste sous un trou du plafond (le saut ferait monter)
        const h = this.holeOverlap(i, x - 120, x + dim.w + 120) || this.holeOverlap(i - 1, x - 160, x + dim.w + 60);
        if (h) {
          this.nextObs[i] = h.x + h.w + 130;
          continue;
        }
        fl.obstacles.push({ type, x, w: dim.w, h: dim.h, slow: dim.slow, hit: false, broken: false, seed: Math.random() * 100 });
        this.nextObs[i] = x + dim.w + rand(380, 1050) * (1.2 - d * 0.5);
      }
    }
    // 3. paillettes
    for (let i = 0; i < F; i++) {
      let guard = 0;
      while (this.nextGem[i] < untilX && guard++ < 50) {
        const end = this.spawnGems(i, this.nextGem[i], d);
        this.nextGem[i] = end + rand(450, 1200);
      }
    }
  }

  spawnGems(i, x, d) {
    const fl = this.floors[i];
    const sy = surfaceY(i);
    const hues = [330, 300, 185, 45, 0];
    const hue = hues[(Math.random() * hues.length) | 0];
    const add = (gx, gh, kind = 'gem') => fl.gems.push({ x: gx, y: sy - gh, kind, hue, taken: false, seed: Math.random() * 10 });
    const r = Math.random();
    let end = x;

    // Étoile arc-en-ciel (boost)
    if (r < 0.05 + 0.04 * d) {
      add(x, 120, 'star');
      end = x + 40;
    } else {
      // Échelle de paillettes sous un trou du plafond : invite à monter
      const ceil = i > 0 ? this.holeOverlap(i - 1, x, x + 500) : null;
      if (ceil && r < 0.45) {
        const cx = ceil.x + ceil.w * 0.5;
        for (let k = 0; k < 4; k++) add(cx, 60 + k * 48);
        end = cx + 20;
      } else if (r < 0.75) {
        for (let k = 0; k < 5; k++) add(x + k * 58, 52);
        end = x + 5 * 58;
      } else {
        // arc : nécessite un saut
        for (let k = 0; k < 7; k++) {
          const t = k / 6;
          add(x + k * 52, 50 + Math.sin(t * Math.PI) * 120);
        }
        end = x + 7 * 52;
      }
    }
    fl.gems.sort((a, b) => a.x - b.x);
    return end;
  }

  prune(minX) {
    for (const fl of this.floors) {
      while (fl.holes.length && fl.holes[0].x + fl.holes[0].w < minX) fl.holes.shift();
      while (fl.obstacles.length && fl.obstacles[0].x + fl.obstacles[0].w < minX) fl.obstacles.shift();
      while (fl.gems.length && fl.gems[0].x < minX) fl.gems.shift();
    }
  }
}
