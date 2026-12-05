// Couches WebGL : fond baroque (damas + rubans arc-en-ciel acidulés + étoiles)
// et premier plan (corruption fumeuse, paillettes, vignettage).

const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}
vec3 hsv(float h, float s, float v){
  vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return v * mix(vec3(1.0), k, s);
}
float starShape(vec2 d, float s){
  float c = max(0.0, 1.0 - length(d) / s);
  float x = max(0.0, 1.0 - abs(d.x) / (s * 0.12)) * max(0.0, 1.0 - abs(d.y) / (s * 2.2));
  float y = max(0.0, 1.0 - abs(d.y) / (s * 0.12)) * max(0.0, 1.0 - abs(d.x) / (s * 2.2));
  return c * c + x + y;
}
`;

export const BG_FRAG = HEAD + `
uniform vec2 uRes;
uniform float uScale;
uniform vec2 uOff;
uniform vec2 uOff2;
uniform float uTime;
uniform float uDanger;
uniform float uBoost;
void main(){
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 sp = fc / uRes;
  vec2 w = fc / uScale;
  vec3 col = mix(vec3(0.05, 0.008, 0.06), vec3(0.15, 0.02, 0.12), sp.y);

  // Damas baroque (motif miroir)
  vec2 p = (w + uOff) / 150.0;
  vec2 cell = floor(p);
  vec2 q = fract(p + vec2(mod(cell.y, 2.0) * 0.5, 0.0)) - 0.5;
  q.x = abs(q.x);
  float r = length(q);
  float a = atan(q.y, q.x);
  float petal = 0.21 + 0.07 * cos(a * 5.0 + 1.57);
  float m = smoothstep(0.018, 0.0, abs(r - petal) - 0.005);
  float curl = smoothstep(0.018, 0.0, abs(length(q - vec2(0.32, 0.28)) - 0.11) - 0.004)
             + smoothstep(0.018, 0.0, abs(length(q - vec2(0.32, -0.28)) - 0.11) - 0.004);
  float leaf = smoothstep(0.02, 0.0, abs(q.y - 0.18 * sin(q.x * 9.0)) - 0.004) * step(0.36, q.x);
  float motif = clamp(m + curl * 0.8 + leaf * 0.5 + smoothstep(0.05, 0.03, r), 0.0, 1.0);
  col += motif * vec3(0.42, 0.13, 0.26) * 0.38;

  // Rubans arc-en-ciel acidulés
  for (int i = 0; i < 3; i++){
    float fi = float(i);
    float yw = 0.22 + fi * 0.27 + 0.08 * sin(sp.x * 4.0 + uTime * 0.4 + fi * 2.1) + 0.03 * sin(sp.x * 11.0 - uTime * 0.9 + fi);
    float d = sp.y - yw;
    float band = smoothstep(0.04, 0.0, abs(d));
    vec3 rc = hsv(fract(sp.x * 0.5 + uTime * 0.06 + fi * 0.33 + d * 5.0), 0.8, 1.0);
    col += rc * band * (0.07 + 0.16 * uBoost);
  }

  // Étoiles scintillantes lointaines
  vec2 sg = (w + uOff2) / 30.0;
  vec2 sc = floor(sg);
  vec2 sf = fract(sg) - 0.5;
  float h = hash(sc);
  if (h > 0.84){
    vec2 o = vec2(hash(sc + 1.3), hash(sc + 7.1)) - 0.5;
    float tw = 0.5 + 0.5 * sin(uTime * (1.5 + h * 4.0) + h * 40.0);
    float s = starShape(sf - o * 0.6, 0.09 + 0.06 * h);
    col += s * tw * mix(vec3(1.0, 0.55, 0.85), vec3(1.0, 0.9, 0.6), fract(h * 13.0)) * 0.55;
  }
  col = mix(col, col * vec3(0.55, 0.35, 0.65), uDanger * 0.55);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const FX_FRAG = HEAD + `
uniform vec2 uRes;
uniform float uScale;
uniform float uFront;
uniform float uCamY;
uniform float uTime;
uniform float uDanger;
uniform float uBoost;
uniform vec2 uUni;
uniform float uFlash;
uniform float uPulse;
uniform vec2 uGOff;
void main(){
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float wy = fc.y / uScale + uCamY;
  float rel = (fc.x - uFront) / uScale;
  float t = uTime;

  // Front de corruption : lisière bruitée, tentacules, fumée
  float n1 = fbm(vec2(wy * 0.004, t * 0.25));
  float edge = (n1 - 0.5) * 220.0 + sin(wy * 0.02 + t * 1.7) * 26.0 + sin(wy * 0.051 - t * 2.3) * 14.0;
  edge += uPulse * 60.0 * sin(wy * 0.03 + t * 8.0);
  float d = rel - edge;
  vec2 sp = vec2(rel * 0.006 + t * 0.15, wy * 0.006 - t * 0.08);
  float n2 = fbm(sp + vec2(fbm(sp * 2.0 + t * 0.1)));
  float inside = smoothstep(40.0, -170.0, d);
  float wisp = smoothstep(260.0, 0.0, d) * smoothstep(0.45, 0.85, n2);
  float a = clamp(inside * (0.84 + 0.16 * n2) + wisp * 0.55, 0.0, 1.0);
  vec3 c = mix(vec3(0.015, 0.0, 0.025), vec3(0.14, 0.0, 0.18), n2);
  float vein = smoothstep(0.035, 0.0, abs(fbm(vec2(rel * 0.012, wy * 0.012) + t * 0.05) - 0.5)) * inside;
  c += vein * vec3(0.32, 0.0, 0.2);
  float glow = exp(-abs(d) / 28.0) * (0.45 + 0.55 * n2);
  c += glow * vec3(0.6, 0.04, 0.42);
  a = max(a, glow * 0.6);
  // yeux luisants dans les ténèbres
  vec2 eg = vec2(rel, wy) / 90.0;
  vec2 ec = floor(eg);
  float eh = hash(ec + 3.7);
  if (eh > 0.9 && d < -80.0){
    vec2 ef = fract(eg) - 0.5;
    float blink = step(0.15, fract(t * 0.3 + eh * 7.0));
    float e = smoothstep(0.09, 0.03, length(vec2((ef.x - 0.08) * 1.0, ef.y * 2.4))) +
              smoothstep(0.09, 0.03, length(vec2((ef.x + 0.08) * 1.0, ef.y * 2.4)));
    c += e * blink * vec3(1.0, 0.1, 0.6) * inside;
  }

  vec3 outc = c * a;
  float outa = a;

  // Fumée permanente sur le bord gauche
  float sx = fc.x / uRes.x;
  float lv = smoothstep(0.2, 0.0, sx) * (0.2 + 0.55 * uDanger) * (0.55 + 0.45 * n2);
  outc = outc * (1.0 - lv) + vec3(0.03, 0.0, 0.04) * lv;
  outa = outa + lv * (1.0 - outa);

  // Vignettage prune
  vec2 vq = (fc / uRes - 0.5) * vec2(1.25, 1.0);
  float vg = smoothstep(0.45, 0.95, length(vq)) * (0.45 + 0.3 * uDanger);
  outc = outc * (1.0 - vg) + vec3(0.04, 0.0, 0.05) * vg;
  outa = outa + vg * (1.0 - outa);

  // Paillettes en surimpression
  vec3 add = vec3(0.0);
  vec2 g = (fc / uScale + uGOff) / 26.0;
  vec2 gc = floor(g);
  float gh = hash(gc + 11.0);
  if (gh > 0.93){
    vec2 o = vec2(hash(gc + 2.1), hash(gc + 5.3)) - 0.5;
    float tw = pow(max(0.0, sin(t * (2.0 + gh * 6.0) + gh * 60.0)), 6.0);
    vec3 sc = gh > 0.975 ? vec3(1.0, 0.85, 0.5) : (gh > 0.955 ? vec3(1.0, 0.5, 0.8) : vec3(1.0));
    add += starShape(fract(g) - 0.5 - o * 0.5, 0.16) * tw * sc * 0.8 * (1.0 - inside);
  }

  // Aura acide autour de la licorne pendant le boost
  vec2 du = (fc - uUni) / uScale;
  float rr = length(du * vec2(0.75, 1.0));
  add += hsv(fract(rr * 0.012 - t * 0.9), 0.85, 1.0) * smoothstep(140.0, 70.0, rr) * smoothstep(25.0, 75.0, rr) * uBoost * 0.4;

  add += vec3(1.0, 0.25, 0.7) * uFlash * 0.25;
  float am = max(add.r, max(add.g, add.b));
  gl_FragColor = vec4(outc + add, clamp(outa + am * 0.7, 0.0, 1.0));
}
`;

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

export class ShaderLayer {
  constructor(canvas, frag) {
    this.canvas = canvas;
    this.ok = false;
    this.locs = {};
    let gl = null;
    try {
      gl = canvas.getContext('webgl', {
        alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
        powerPreference: 'low-power',
      });
    } catch (e) { /* pas de WebGL */ }
    if (!gl) return;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn(gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT);
    const fs = sh(gl.FRAGMENT_SHADER, frag);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'p');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn(gl.getProgramInfoLog(prog));
      return;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    this.gl = gl;
    this.prog = prog;
    this.ok = true;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.ok = false;
      canvas.style.display = 'none';
    });
  }

  resize(w, h) {
    this.canvas.width = Math.max(1, Math.round(w));
    this.canvas.height = Math.max(1, Math.round(h));
    if (this.ok) this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  render(uniforms) {
    if (!this.ok) return;
    const gl = this.gl;
    for (const k in uniforms) {
      let loc = this.locs[k];
      if (loc === undefined) loc = this.locs[k] = gl.getUniformLocation(this.prog, k);
      if (loc === null) continue;
      const v = uniforms[k];
      if (typeof v === 'number') gl.uniform1f(loc, v);
      else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
