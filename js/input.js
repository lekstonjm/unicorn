// Swipes haut/bas au pouce (ou à l'index), tap = saut, clavier sur ordinateur.
const TH = 22; // seuil en pixels CSS

export class Input {
  constructor(el, h) {
    this.h = h;
    this.id = null;
    el.addEventListener('pointerdown', (e) => {
      if (this.id !== null) return;
      this.id = e.pointerId;
      this.sx = e.clientX;
      this.sy = e.clientY;
      this.refY = e.clientY;
      this.t = performance.now();
      this.dir = 0;
      this.fired = false;
      h.any && h.any();
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.id) return;
      const y = e.clientY;
      if (!this.fired) {
        const dy = y - this.sy, dx = e.clientX - this.sx;
        if (Math.abs(dy) > TH && Math.abs(dy) > Math.abs(dx) * 0.7) {
          this.fired = true;
          this.dir = Math.sign(dy);
          this.refY = y;
          this.dir < 0 ? h.up() : h.down();
        }
      } else {
        // on peut enchaîner haut puis bas sans lever le doigt
        if ((y - this.refY) * this.dir > 0) this.refY = y;
        else if ((y - this.refY) * this.dir < -TH * 1.3) {
          this.dir = -this.dir;
          this.refY = y;
          this.dir < 0 ? h.up() : h.down();
        }
      }
    });
    const end = (e) => {
      if (e.pointerId !== this.id) return;
      const dt = performance.now() - this.t;
      const dist = Math.hypot(e.clientX - this.sx, e.clientY - this.sy);
      if (!this.fired && dt < 280 && dist < 16 && e.type === 'pointerup') h.tap();
      this.id = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'z' || k === 'Z' || k === ' ') { h.up(); e.preventDefault(); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { h.down(); e.preventDefault(); }
      else if (k === 'Escape' || k === 'p' || k === 'P') h.pause();
      else if (k === 'Enter') h.enter && h.enter();
    });
  }
}
