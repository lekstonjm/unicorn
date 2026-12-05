import { store } from './config.js';
// Petits sons synthétisés (WebAudio) + boîte à musique baroque en arpèges.
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// La mineur : Am F C G Dm Am E E
const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [50, 53, 57], [57, 60, 64], [52, 56, 59], [52, 56, 59]];
const PATTERN = [0, 1, 2, 3, 2, 1, 2, 1];

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = store.get('licorne-muted') === '1';
    this.music = false;
    this.step = 0;
    this.nextT = 0;
    this.tempo = 1;
  }

  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.7;
        this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 0.5;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        setInterval(() => this.schedule(), 60);
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
    store.set('licorne-muted', m ? '1' : '0');
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.05);
  }

  tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, slideTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, vol, freq = 800, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  jump() { this.tone(620, 0.14, 'triangle', 0.14, 0, 1050); }
  bonk() { this.tone(260, 0.09, 'square', 0.05, 0, 180); }
  up() { [72, 76, 79, 84, 88].forEach((n, i) => this.tone(NOTE(n), 0.18, 'triangle', 0.1, i * 0.04)); }
  down() { this.tone(1200, 0.35, 'sine', 0.12, 0, 260); this.noise(0.25, 0.08, 3000); }
  gem(i) { const f = NOTE(84 + [0, 3, 7, 10, 12, 15][i % 6]); this.tone(f, 0.16, 'sine', 0.1); this.tone(f * 2, 0.08, 'triangle', 0.04, 0.02); }
  star() { [76, 79, 83, 88, 91, 95].forEach((n, i) => this.tone(NOTE(n), 0.25, 'sine', 0.1, i * 0.05)); }
  hit() { this.noise(0.25, 0.35, 700); this.tone(130, 0.3, 'sawtooth', 0.12, 0, 50); }
  smash() { this.noise(0.2, 0.25, 4000); this.tone(880, 0.2, 'triangle', 0.1, 0, 1760); }
  warn() { this.tone(55, 1.0, 'sawtooth', 0.12, 0, 41); this.tone(58.3, 1.0, 'sawtooth', 0.08, 0, 43); }
  death() { this.tone(220, 1.4, 'sawtooth', 0.14, 0, 40); this.noise(1.2, 0.2, 400); }

  startMusic() { this.music = true; if (this.ctx) this.nextT = this.ctx.currentTime + 0.1; }
  stopMusic() { this.music = false; }

  schedule() {
    if (!this.ctx || !this.music || this.muted) return;
    const now = this.ctx.currentTime;
    if (this.nextT < now) this.nextT = now + 0.05;
    const dur = 0.2 / this.tempo;
    while (this.nextT < now + 0.25) {
      const bar = Math.floor(this.step / 8) % PROG.length;
      const chord = PROG[bar];
      const k = PATTERN[this.step % 8];
      const n = k === 3 ? chord[0] + 12 : chord[k];
      const delay = this.nextT - now;
      this.tone(NOTE(n + 12), dur * 1.6, 'square', 0.022, delay);
      this.tone(NOTE(n + 24), dur * 0.8, 'triangle', 0.018, delay);
      if (this.step % 8 === 0) this.tone(NOTE(chord[0] - 12), dur * 7, 'triangle', 0.06, delay);
      this.step++;
      this.nextT += dur;
    }
  }
}
