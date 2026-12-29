/* ===================== Efectos: haces de luz, láseres, partículas, fuegos ===================== */
const FX = {
  root: null, gi: { r: 0, g: 0, b: 0, w: 0, focus: null },
  init(scene) {
    this.root = new THREE.Group(); scene.add(this.root);
    const q = QN();
    this.sparks = new Pool([1600, 2600, 4500, 7000][q], 'spark');
    this.smoke = new Pool([400, 800, 1400, 2000][q], 'smoke');
    this.confetti = new Pool([700, 1100, 1800, 2600][q], 'confetti');
    for (const p of [this.sparks, this.smoke, this.confetti]) this.root.add(p.points);
    Fireworks.pool = this.sparks;
  },
  update(dt) {
    const h = World.renderer.domElement.height, sc = h / (2 * Math.tan(World.camera.fov * DEG / 2));
    for (const p of [this.sparks, this.smoke, this.confetti]) { p.mat.uniforms.uScale.value = sc; p.update(dt); }
    Fireworks.update(dt);
    if (typeof Balloons !== 'undefined') Balloons.update(dt);
  },
  clear() { for (const p of [this.sparks, this.smoke, this.confetti]) p.clear(); Fireworks.shells.length = 0; if (typeof Balloons !== 'undefined') Balloons.clear(); }
};

/* --- Haz de luz volumétrico (falso) con mancha en el suelo --- */
const BEAM_GEO = (() => { const g = new THREE.CylinderGeometry(0.05, 1, 1, 22, 10, true); g.translate(0, -0.5, 0); return g; })();
const BEAM_VERT = `varying float vL; varying vec3 vN; varying vec3 vV; varying vec3 vW; varying float vA;
void main(){ vL = -position.y; vA = uv.x; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix*w; vV = -mv.xyz; vN = normalize(mat3(modelMatrix)*normal); vN = normalize((viewMatrix*vec4(vN,0.0)).xyz); gl_Position = projectionMatrix*mv; }`;
const BEAM_FRAG = NOISE_GLSL + `uniform vec3 color; uniform float intensity; uniform float haze; uniform float time; uniform float soft; uniform float gobo; uniform float dust;
varying float vL; varying vec3 vN; varying vec3 vV; varying vec3 vW; varying float vA;
void main(){
  float e = abs(dot(normalize(vN), normalize(vV)));
  e = pow(e, soft);
  float along = pow(max(1.0 - vL, 0.0), 1.15) * smoothstep(0.0, 0.03, vL);
  vec2 q = vW.xz*0.35 + vec2(vW.y*0.4, -vW.y*0.2); float n = 0.35 + 0.45*vnoise(q + vec2(time*0.12, time*0.07)) + 0.2*vnoise(q*2.7 - vec2(time*0.2, 0.0));
  float gm = 1.0; int G = int(gobo + 0.5);
  if (G == 1) gm = step(0.5, fract(vA * 10.0 + time * 0.15)) * step(0.35, fract(vL * 16.0 - time * 0.6)) * 1.6;
  else if (G == 2) gm = 0.15 + 1.2 * step(0.55, fract(vA * 6.0 + time * 0.25));
  else if (G == 3) gm = 0.25 + 1.1 * step(0.5, fract(vL * 9.0 - time * 1.2));
  else if (G == 4) gm = 0.1 + 1.5 * pow(abs(sin(vA * 15.708 + time * 0.6)), 6.0);
  else if (G == 5) gm = 0.3 + 1.1 * vnoise(vec2(vA * 14.0, vL * 7.0 - time * 1.5));
  float a = e * along * mix(1.0, n, 0.75) * intensity * haze * gm;
  a += smoothstep(0.06, 0.0, vL) * e * intensity * 2.0;
  if (dust > 0.0) {   // motas de polvo/humo que flotan dentro del haz
    vec3 dp = vW * 4.0 + vec3(time * 0.07, -time * 0.16, time * 0.05); vec3 ci = floor(dp); vec3 fr = fract(dp) - 0.5;
    float hh = fract(sin(dot(ci, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    a += step(0.9, hh) * smoothstep(0.2, 0.0, length(fr)) * (0.6 + 0.4 * sin(time * 3.0 + hh * 60.0)) * e * along * intensity * haze * 2.2 * dust;
  }
  gl_FragColor = vec4(color * a, 1.0);
}`;
const _WH = new THREE.Color(1, 1, 1), _bq = new THREE.Quaternion(), _down = new V3(0, -1, 0), _bv = new V3(), _bv2 = new V3();
// distancia hasta el suelo real (baja también al fondo de las pistas hundidas)
function floorT(o, d, fy, off) {
  if (d.y >= -0.01) return 1e9;
  fy = fy || 0; off = off || 0.01;
  let t = (o.y - fy - off) / -d.y;
  if (typeof Club !== 'undefined' && Club.groundAt) for (let k = 0; k < 4; k++) { const g = Club.groundAt(o.x + d.x * t, o.z + d.z * t); if (g < fy - 0.05) { fy = g; t = (o.y - fy - off) / -d.y; } else break; }
  floorT.y = fy; return t;
}
class Beam {
  constructor(opt) {
    opt = opt || {};
    this.spread = opt.spread || 0.03; this.maxLen = opt.maxLen || 30;
    this.k = 1; this.mat = new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color(1, 1, 1) }, intensity: { value: 1 }, haze: { value: 1 }, time: { value: 0 }, soft: { value: opt.soft || 1.6 }, gobo: { value: 0 }, dust: { value: QN() >= 2 ? 1 : 0 } }, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.Mesh(BEAM_GEO, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    FX.root.add(this.mesh);
    if (opt.floor !== false) {
      this.spotMat = new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color() }, gobo: { value: 0 }, time: { value: 0 } }, vertexShader: SCREEN_VERT, fragmentShader: SPOT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
      this.spot = new THREE.Mesh(SPOT_GEO, this.spotMat); this.spot.renderOrder = 4; FX.root.add(this.spot);
    }
    // destello de lente cuando el haz apunta a la cámara
    if (opt.flare !== false && QN() >= 1) { this.fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.get('flare'), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.fl.renderOrder = 6; this.fl.visible = false; this.fl.layers.set(3); World.camera.layers.enable(3); FX.root.add(this.fl); }   // capa 3: no sale en el reflejo del suelo
    this.floorY = 0;
  }
  // origen y dirección en el mundo; box: límites {x0,x1,z0,z1,h} o null
  set(o, dir, color, inten, haze, box, floorY) {
    const m = this.mesh;
    if (inten <= 0.002) { m.visible = false; if (this.spot) this.spot.visible = false; if (this.fl) this.fl.visible = false; return; }
    const G = FX.gi; if (G && G.focus) { const w = Math.min(2, inten) / (1 + o.distanceToSquared(G.focus) / 250); G.r += color.r * w; G.g += color.g * w; G.b += color.b * w; G.w += w; }
    if (this.fl && Settings.flares === 'no') this.fl.visible = false;
    else if (this.fl) {
      const cp = World.camera.position; _bv.copy(cp).sub(o); const dc = _bv.length(); _bv.multiplyScalar(1 / (dc || 1));
      const cosA = dir.dot(_bv), lim = Math.cos(Math.min(0.3, Math.atan(this.spread) * 1.1 + 0.025));
      if (cosA > lim && dc > 1) {
        const f = Math.pow((cosA - lim) / (1 - lim), 3), k = Math.min(0.9, f * Math.min(1.2, inten) * (0.5 + 0.3 * Math.min(1.5, haze)));
        this.fl.visible = k > 0.02; this.fl.position.copy(o).addScaledVector(_bv, 0.35);
        const sc = Math.min(dc * (0.012 + 0.03 * f), 1.2 + 2.5 * f); this.fl.scale.set(sc, sc, 1);
        this.fl.material.color.copy(color).lerp(_WH, 0.12 * f).multiplyScalar(k * 0.75);
      } else this.fl.visible = false;
    }
    m.visible = true;
    let L = this.maxLen;
    const fy = floorY != null ? floorY : 0;
    let hitFloor = false;
    let gy = fy; if (dir.y < -0.01) { const t = floorT(o, dir, fy, 0.01); gy = floorT.y; if (t < L) { L = t; hitFloor = true; } }
    if (box) { const t = rayBoxExit(o, dir, box); if (t < L) { L = Math.max(0.2, t); hitFloor = false; } }
    m.position.copy(o); _bq.setFromUnitVectors(_down, dir); m.quaternion.copy(_bq);
    const w = Math.max(0.03, L * this.spread);
    m.scale.set(w, L, w);
    this.mat.uniforms.color.value.copy(color);
    this.mat.uniforms.intensity.value = inten * 0.33 * this.k;
    this.mat.uniforms.haze.value = haze;
    this.mat.uniforms.time.value = World.t;
    if (this.spot) {
      const s = this.spot;
      if (hitFloor) {
        s.visible = true;
        s.position.set(o.x + dir.x * L, gy + 0.025, o.z + dir.z * L);
        const r = Math.max(0.15, L * this.spread * 1.1), el = 1 / Math.max(0.25, -dir.y);
        s.rotation.set(-Math.PI / 2, 0, -Math.atan2(dir.z, dir.x));
        s.scale.set(r * el, r, 1);
        const su = this.spotMat.uniforms; su.color.value.copy(color).multiplyScalar(Math.min(1.6, inten * 0.9 / (0.6 + r * 0.35))); su.gobo.value = this.mat.uniforms.gobo.value; su.time.value = World.t;
      } else s.visible = false;
    }
    this.len = L;
  }
  hide() { this.mesh.visible = false; if (this.spot) this.spot.visible = false; if (this.fl) this.fl.visible = false; }
  dispose() { FX.root.remove(this.mesh); this.mat.dispose(); if (this.spot) { FX.root.remove(this.spot); this.spotMat.dispose(); } if (this.fl) { FX.root.remove(this.fl); this.fl.material.dispose(); } }
}
const SPOT_GEO = new THREE.PlaneGeometry(2, 2);
// mancha de luz en el suelo con el mismo dibujo (gobo) que el haz
const SPOT_FRAG = `uniform vec3 color; uniform float gobo, time; varying vec2 vUv;
void main(){ vec2 p = vUv*2.0-1.0; float r = length(p); if (r > 1.0) discard;
  float a = atan(p.y, p.x)/6.2831853 + 0.5;
  float base = pow(max(0.0, 1.0 - r), 1.3) + 0.35*smoothstep(0.35, 0.0, r);
  float gm = 1.0; int G = int(gobo + 0.5);
  if (G == 1) { vec2 c = vec2(a*10.0 + time*0.15, r*4.0 - time*0.6); gm = smoothstep(0.38, 0.22, length(fract(c)-0.5)) * 2.2; }
  else if (G == 2) gm = 0.12 + 1.5 * step(0.55, fract(a*6.0 + time*0.25));
  else if (G == 3) gm = 0.2 + 1.4 * step(0.5, fract(r*4.5 - time*1.2));
  else if (G == 4) gm = 0.08 + 1.9 * pow(abs(sin(a*15.708 + time*0.6)), 6.0) * smoothstep(0.05, 0.25, r);
  else if (G == 5) gm = 0.25 + 1.3 * (0.5+0.5*sin(p.x*9.0 + time*1.5 + 2.0*sin(p.y*7.0 - time))) * (0.5+0.5*sin(p.y*8.0 - time*1.2 + 2.0*sin(p.x*6.0 + time*0.7)));
  gl_FragColor = vec4(color * base * gm, 1.0); }`;
// distancia hasta salir de una caja (interior de una sala)
function rayBoxExit(o, d, b) {
  let t = 1e9;
  if (d.x > 1e-4) t = Math.min(t, (b.x1 - o.x) / d.x); else if (d.x < -1e-4) t = Math.min(t, (b.x0 - o.x) / d.x);
  if (d.z > 1e-4) t = Math.min(t, (b.z1 - o.z) / d.z); else if (d.z < -1e-4) t = Math.min(t, (b.z0 - o.z) / d.z);
  if (b.h && d.y > 1e-4) t = Math.min(t, (b.h - o.y) / d.y);
  return Math.max(0, t);
}

/* --- Láser: N rayos finos orientados a cámara --- */
const LASER_VERT = `attribute float side; attribute float along; attribute vec3 lcol; varying float vS; varying float vA; varying vec3 vC;
void main(){ vS = side; vA = along; vC = lcol; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.0); }`;
const LASER_FRAG = `uniform float intensity; varying float vS; varying float vA; varying vec3 vC;
void main(){ float k = exp(-vS*vS*5.0); float a = k*(1.0 - vA*0.55)*intensity; gl_FragColor = vec4(vC*a*(1.0+3.0*exp(-vS*vS*40.0)), 1.0); }`;
class Laser {
  constructor(n) {
    this.n = n;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 4 * 3); this.colA = new Float32Array(n * 4 * 3);
    const side = new Float32Array(n * 4), along = new Float32Array(n * 4), idx = [];
    for (let i = 0; i < n; i++) { side.set([-1, 1, -1, 1], i * 4); along.set([0, 0, 1, 1], i * 4); const b = i * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('lcol', new THREE.BufferAttribute(this.colA, 3));
    g.setAttribute('side', new THREE.BufferAttribute(side, 1)); g.setAttribute('along', new THREE.BufferAttribute(along, 1));
    g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ uniforms: { intensity: { value: 1 } }, vertexShader: LASER_VERT, fragmentShader: LASER_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
    FX.root.add(this.mesh);
    // puntos de impacto
    const pg = new THREE.BufferGeometry(); this.hit = new Float32Array(n * 3); this.hitC = new Float32Array(n * 3);
    pg.setAttribute('position', new THREE.BufferAttribute(this.hit, 3)); pg.setAttribute('color', new THREE.BufferAttribute(this.hitC, 3));
    this.dots = new THREE.Points(pg, new THREE.PointsMaterial({ map: Tex.get('glow'), size: 0.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.dots.frustumCulled = false; FX.root.add(this.dots);
    this.count = 0;
  }
  begin() { this.count = 0; }
  // rayo de o a o+d*L
  add(o, d, L, c, w) {
    if (this.count >= this.n) return;
    const i = this.count++, cam = World.camera.position;
    const e = _bv.copy(o).addScaledVector(d, L);
    const mid = _bv2.copy(o).add(e).multiplyScalar(0.5).sub(cam);
    const sx = d.y * mid.z - d.z * mid.y, sy = d.z * mid.x - d.x * mid.z, sz = d.x * mid.y - d.y * mid.x;
    const sl = Math.hypot(sx, sy, sz) || 1;
    const w0 = (w || 0.035), w1 = w0 * 2.2;
    const P = this.pos, b = i * 12;
    P[b] = o.x - sx / sl * w0; P[b + 1] = o.y - sy / sl * w0; P[b + 2] = o.z - sz / sl * w0;
    P[b + 3] = o.x + sx / sl * w0; P[b + 4] = o.y + sy / sl * w0; P[b + 5] = o.z + sz / sl * w0;
    P[b + 6] = e.x - sx / sl * w1; P[b + 7] = e.y - sy / sl * w1; P[b + 8] = e.z - sz / sl * w1;
    P[b + 9] = e.x + sx / sl * w1; P[b + 10] = e.y + sy / sl * w1; P[b + 11] = e.z + sz / sl * w1;
    for (let k = 0; k < 4; k++) { this.colA[b + k * 3] = c.r; this.colA[b + k * 3 + 1] = c.g; this.colA[b + k * 3 + 2] = c.b; }
    this.hit[i * 3] = e.x; this.hit[i * 3 + 1] = e.y; this.hit[i * 3 + 2] = e.z;
    this.hitC[i * 3] = c.r; this.hitC[i * 3 + 1] = c.g; this.hitC[i * 3 + 2] = c.b;
  }
  end(inten) {
    const g = this.mesh.geometry;
    g.setDrawRange(0, this.count * 6); g.attributes.position.needsUpdate = true; g.attributes.lcol.needsUpdate = true;
    this.dots.geometry.setDrawRange(0, this.count); this.dots.geometry.attributes.position.needsUpdate = true; this.dots.geometry.attributes.color.needsUpdate = true;
    this.mat.uniforms.intensity.value = inten; this.mesh.visible = this.dots.visible = this.count > 0 && inten > 0.01;
    this.dots.material.opacity = Math.min(1, inten);
  }
  dispose() { FX.root.remove(this.mesh); FX.root.remove(this.dots); this.mesh.geometry.dispose(); this.dots.geometry.dispose(); this.mat.dispose(); }
}

/* --- Partículas (sistema por lotes) --- */
const PART_VERT = `attribute float size; attribute float alpha; attribute vec3 color; attribute float rot; uniform float uScale;
varying vec3 vC; varying float vA; varying float vR;
void main(){ vC = color; vA = alpha; vR = rot; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = min(size * uScale / max(0.5, -mv.z), 512.0); gl_Position = projectionMatrix*mv; }`;
const PART_FRAG = {
  spark: `varying vec3 vC; varying float vA; varying float vR; void main(){ vec2 d = gl_PointCoord-0.5; float r = dot(d,d)*4.0; if(r>1.0) discard; float k = exp(-r*5.0); gl_FragColor = vec4(vC*k*vA*(1.0+exp(-r*30.0)*2.0), 1.0); }`,
  smoke: NOISE_GLSL + `varying vec3 vC; varying float vA; varying float vR; void main(){ vec2 d = gl_PointCoord-0.5; float r = length(d)*2.0; if(r>1.0) discard; float n = vnoise(gl_PointCoord*3.0 + vR*7.0)*0.6+0.4; float a = (1.0-smoothstep(0.2,1.0,r))*n*vA; gl_FragColor = vec4(vC, a); }`,
  confetti: `varying vec3 vC; varying float vA; varying float vR; void main(){ vec2 d = gl_PointCoord-0.5; float c = cos(vR), s = sin(vR); vec2 q = vec2(c*d.x - s*d.y, s*d.x + c*d.y); float fl = abs(cos(vR*1.7))*0.9+0.1; if (abs(q.x) > 0.42 || abs(q.y) > 0.2*fl) discard; gl_FragColor = vec4(vC*(0.6+0.4*fl), vA); }`
};
class Pool {
  constructor(max, kind) {
    this.max = max; this.kind = kind;
    this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 3); this.sz = new Float32Array(max); this.a = new Float32Array(max); this.r = new Float32Array(max);
    this.v = new Float32Array(max * 3); this.life = new Float32Array(max); this.L = new Float32Array(max); this.g = new Float32Array(max); this.dr = new Float32Array(max); this.gr = new Float32Array(max); this.a0 = new Float32Array(max); this.spin = new Float32Array(max); this.fy = new Float32Array(max); this.fl = new Uint8Array(max); this.spawn = [];
    this.n = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(this.c, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(this.sz, 1)); geo.setAttribute('alpha', new THREE.BufferAttribute(this.a, 1)); geo.setAttribute('rot', new THREE.BufferAttribute(this.r, 1));
    this.mat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 800 } }, vertexShader: PART_VERT, fragmentShader: PART_FRAG[kind], transparent: true, depthWrite: false, blending: kind === 'spark' ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });
    this.points = new THREE.Points(geo, this.mat); this.points.frustumCulled = false; this.points.renderOrder = kind === 'smoke' ? 3 : 7;
  }
  emit(x, y, z, vx, vy, vz, color, life, size, grav, drag, grow, alpha, spin) {
    if (this.n >= this.max) return -1;
    const i = this.n++, i3 = i * 3;
    this.p[i3] = x; this.p[i3 + 1] = y; this.p[i3 + 2] = z; this.v[i3] = vx; this.v[i3 + 1] = vy; this.v[i3 + 2] = vz;
    this.c[i3] = color.r; this.c[i3 + 1] = color.g; this.c[i3 + 2] = color.b;
    this.life[i] = this.L[i] = life; this.sz[i] = size; this.g[i] = grav || 0; this.dr[i] = drag || 0; this.gr[i] = grow || 0; this.a0[i] = alpha == null ? 1 : alpha;
    this.r[i] = Math.random() * TAU; this.spin[i] = spin || 0; this.a[i] = this.a0[i]; this.fy[i] = 0; this.fl[i] = 0;
    return i;
  }
  update(dt) {
    let n = this.n; const P = this.p, V = this.v, k = this.kind; this.fr = (this.fr || 0) + 1;
    for (let i = 0; i < n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { // compactar
        n--; if (i !== n) this.copy(n, i); i--; continue;
      }
      const i3 = i * 3, d = Math.exp(-this.dr[i] * dt);
      V[i3] *= d; V[i3 + 1] = V[i3 + 1] * d - this.g[i] * dt; V[i3 + 2] *= d;
      P[i3] += V[i3] * dt; P[i3 + 1] += V[i3 + 1] * dt; P[i3 + 2] += V[i3 + 2] * dt;
      if (this.fl[i] === 1 && P[i3 + 1] < this.fy[i] + 0.25 && V[i3 + 1] < 0) {   // chorro de CO2 que toca el suelo: se abre y se esparce a ras de suelo
        const sp = Math.min(9, Math.abs(V[i3 + 1]) * 0.55 + 1.5 + Math.random() * 2.5), hx = V[i3], hz = V[i3 + 2], hl = Math.hypot(hx, hz);
        let ax = Math.random() - 0.5, az = Math.random() - 0.5; if (hl > 0.3) { ax = ax * 0.6 + hx / hl; az = az * 0.6 + hz / hl; } const al = Math.hypot(ax, az) || 1;
        V[i3] = ax / al * sp; V[i3 + 2] = az / al * sp; V[i3 + 1] = 0; P[i3 + 1] = this.fy[i] + 0.12 + Math.random() * 0.25;
        this.g[i] = 0.15; this.dr[i] = 0.45; this.gr[i] = 1.1 + Math.random() * 0.6; this.fl[i] = 2;
        this.life[i] = 3.5 + Math.random() * 3.5; this.L[i] = this.life[i] / 0.8; this.a0[i] = Math.min(0.55, this.a0[i] * 1.1); this.sz[i] = Math.max(this.sz[i], 0.9);   // se ve en cuanto toca el suelo
        if (this.spawn.length < 60) for (let q = 0; q < 2; q++) this.spawn.push(P[i3], this.fy[i], P[i3 + 2], this.c[i3], this.c[i3 + 1], this.c[i3 + 2]);   // más niebla a ras de suelo
      }
      if (this.fl[i] === 2 && (i & 3) === (this.fr & 3) && typeof Club !== 'undefined' && Club.groundAt) {   // niebla a ras de suelo: cae por los escalones y no atraviesa los muros de la pista
        const gy = Club.groundAt(P[i3], P[i3 + 2]);
        if (gy < this.fy[i] - 0.1) { this.fy[i] = gy; V[i3 + 1] = -1.5; }
        else if (gy > this.fy[i] + 0.1) { P[i3] -= V[i3] * dt * 4; P[i3 + 2] -= V[i3 + 2] * dt * 4; V[i3] *= -0.4; V[i3 + 2] *= -0.4; }
      }
      if (this.fl[i] === 2) { if (P[i3 + 1] < this.fy[i] + 0.08) { P[i3 + 1] = this.fy[i] + 0.08; V[i3 + 1] = Math.abs(V[i3 + 1]) * 0.1; } }
      else if (this.fl[i] === 0 && P[i3 + 1] < 0.05 && V[i3 + 1] < 0) { if (k === 'confetti') { P[i3 + 1] = 0.03; V[i3] = V[i3 + 1] = V[i3 + 2] = 0; this.spin[i] = 0; } else { P[i3 + 1] = 0.05; V[i3 + 1] *= -0.3; } }
      this.sz[i] += this.gr[i] * dt; this.r[i] += this.spin[i] * dt;
      const f = this.life[i] / this.L[i];
      this.a[i] = this.a0[i] * (k === 'smoke' ? Math.min(1, f * 2.5) * Math.min(1, (1 - f) * 6) : k === 'confetti' ? Math.min(1, f * 4) : f);
    }
    this.n = n;
    // nubes extra de la niebla que se abre por el suelo
    if (this.spawn.length) { const sp = this.spawn; this.spawn = [];
      for (let q = 0; q < sp.length; q += 6) { const a = Math.random() * TAU, v = 2 + Math.random() * 5, j = this.emit(sp[q], sp[q + 1] + 0.15 + Math.random() * 0.2, sp[q + 2], Math.cos(a) * v, 0, Math.sin(a) * v, _c.setRGB(sp[q + 3], sp[q + 4], sp[q + 5]), 4 + Math.random() * 3, 1 + Math.random() * 0.6, 0.15, 0.4, 1.3, 0.45);
        if (j >= 0) { this.fy[j] = sp[q + 1]; this.fl[j] = 2; this.L[j] = this.life[j] / 0.8; } } }
    const g = this.points.geometry; g.setDrawRange(0, n);
    if (n) for (const a of ['position', 'color', 'size', 'alpha', 'rot']) g.attributes[a].needsUpdate = true;
  }
  copy(s, d) {
    const s3 = s * 3, d3 = d * 3;
    for (let k = 0; k < 3; k++) { this.p[d3 + k] = this.p[s3 + k]; this.v[d3 + k] = this.v[s3 + k]; this.c[d3 + k] = this.c[s3 + k]; }
    this.sz[d] = this.sz[s]; this.a[d] = this.a[s]; this.r[d] = this.r[s]; this.life[d] = this.life[s]; this.L[d] = this.L[s]; this.g[d] = this.g[s]; this.dr[d] = this.dr[s]; this.gr[d] = this.gr[s]; this.a0[d] = this.a0[s]; this.spin[d] = this.spin[s]; this.fy[d] = this.fy[s]; this.fl[d] = this.fl[s];
  }
  clear() { this.n = 0; this.points.geometry.setDrawRange(0, 0); }
}

/* --- Fuegos artificiales --- */
const FW_TYPES = [['peonia', 'Peonía'], ['crisantemo', 'Crisantemo'], ['palmera', 'Palmera dorada'], ['anillo', 'Anillo'], ['corazon', 'Corazón'], ['sauce', 'Sauce'], ['estrobo', 'Destellos'], ['mix', 'Variado']];
const Fireworks = {
  shells: [], pool: null, flash: 0,
  launch(x, y0, z, type, col1, h) {
    if (type === 'mix' || !type) type = FW_TYPES[Math.random() * 7 | 0][0];
    const H = h || 45 + Math.random() * 30;
    this.shells.push({ x, y: y0, z, vx: (Math.random() - 0.5) * 3, vy: Math.sqrt(2 * 9.8 * H), vz: (Math.random() - 0.5) * 3, type, col: col(col1 || SWATCHES[1 + Math.random() * 12 | 0]), col2: hsl(Math.random(), 1, 0.6) });
    Sound.sfxNoise(0.9, 'bandpass', 600, 2400, 0.12, 2);
  },
  burst(s) {
    const P = this.pool, R = Math.random, sp = 15 + R() * 9, gold = col('#ffc46b');
    const E = (vx, vy, vz, c, life, size, drag, grav) => P.emit(s.x, s.y, s.z, vx, vy, vz, c, life, size, grav, drag, 0, 1);
    const sph = (n, f) => { for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * TAU, r = Math.sqrt(1 - u * u); f(Math.cos(a) * r, u, Math.sin(a) * r, i); } };
    const k = QN() >= 2 ? 1 : 0.6;
    switch (s.type) {
      case 'peonia': sph(150 * k, (x, y, z, i) => E(x * sp, y * sp, z * sp, i % 2 ? s.col : s.col2, 1.7 + R() * 0.6, 1.1, 1.5, 3)); break;
      case 'crisantemo': sph(130 * k, (x, y, z) => E(x * sp, y * sp, z * sp, s.col, 2.3 + R() * 0.5, 0.9, 1.3, 3)); break;
      case 'palmera': for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; for (let j = 0; j < 12 * k; j++) E(Math.cos(a) * sp * (0.6 + j * 0.03), sp * 0.5 + j * 0.4, Math.sin(a) * sp * (0.6 + j * 0.03), gold, 3.0, 1.3, 0.9, 5); } break;
      case 'anillo': { const ax = new V3(R() - 0.5, R(), R() - 0.5).normalize(), b1 = new V3().crossVectors(ax, new V3(1, 0, 0)).normalize(), b2 = new V3().crossVectors(ax, b1); for (let i = 0; i < 90 * k; i++) { const a = i / (90 * k) * TAU; const d = b1.clone().multiplyScalar(Math.cos(a)).addScaledVector(b2, Math.sin(a)); E(d.x * sp, d.y * sp, d.z * sp, s.col, 1.8, 1.0, 1.2, 2.5); } break; }
      case 'corazon': { const yaw = R() * TAU, c = col('#ff2d75'); for (let i = 0; i < 110 * k; i++) { const t = i / (110 * k) * TAU; const hx = Math.pow(Math.sin(t), 3), hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16; E(Math.cos(yaw) * hx * sp, hy * sp, Math.sin(yaw) * hx * sp, c, 2.0, 1.1, 1.5, 1.5); } break; }
      case 'sauce': sph(140 * k, (x, y, z) => E(x * sp * 0.8, y * sp * 0.8 + 3, z * sp * 0.8, gold, 4.5 + R(), 0.9, 1.0, 6)); break;
      default: sph(120 * k, (x, y, z) => E(x * sp, y * sp, z * sp, col('#ffffff'), 2.2, 0.8, 1.5, 3));
    }
    this.flash = Math.min(0.5, this.flash + 0.15);
    Sound.boom(Math.hypot(s.x - World.camera.position.x, s.z - World.camera.position.z));
  },
  update(dt) {
    const P = this.pool;
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      if (Math.random() < 0.8) P.emit(s.x, s.y, s.z, (Math.random() - 0.5), -1, (Math.random() - 0.5), _c.set(0xffb060), 0.5, 0.45, 2, 1, 0, 0.8);
      if (s.vy <= 2) { this.burst(s); this.shells.splice(i, 1); }
    }
    this.flash *= Math.exp(-dt * 4);
  }
};

/* --- Emisores reutilizables --- */
const Emit = {
  smoke(x, y, z, c, n, spread, up, size, life) {
    for (let i = 0; i < n; i++) FX.smoke.emit(x + (Math.random() - 0.5) * spread, y, z + (Math.random() - 0.5) * spread, (Math.random() - 0.5) * 1.2, up * (0.6 + Math.random() * 0.6), (Math.random() - 0.5) * 1.2, c, life * (0.7 + Math.random() * 0.6), size * (0.7 + Math.random() * 0.6), 0, 0.6, size * 0.5, 0.35);
  },
  co2(x, y, z, dir) {
    const c = _c.setRGB(0.9, 0.93, 1);
    for (let i = 0; i < 26; i++) { const s = 9 + Math.random() * 7; FX.smoke.emit(x, y, z, dir.x * s + (Math.random() - 0.5) * 2, dir.y * s + (Math.random() - 0.5) * 2, dir.z * s + (Math.random() - 0.5) * 2, c, 1.1 + Math.random() * 0.8, 0.6 + Math.random() * 0.5, -2, 2.2, 2.6, 0.7); }
  },
  n2(x, y, z, dir) {
    const c = _c.setRGB(0.92, 0.95, 1);
    const fy = typeof Club !== 'undefined' && Club.groundAt ? Club.groundAt(x + dir.x * 2, z + dir.z * 2) : 0;
    const H = Math.max(1, y - fy), life = 1.5 + H / Math.max(0.3, -dir.y) / 8;   // vive hasta llegar al suelo, sea cual sea la altura del techo
    for (let i = 0; i < 6; i++) { const s = 12 + Math.random() * 7, j = FX.smoke.emit(x, y, z, dir.x * s + (Math.random() - 0.5) * 2, dir.y * s + (Math.random() - 0.5) * 1.2, dir.z * s + (Math.random() - 0.5) * 2, c, life * (0.95 + Math.random() * 0.3), 0.3 + Math.random() * 0.25, 7, 0.3, 0.75, 0.45);
      if (j >= 0) { FX.smoke.fy[j] = fy; FX.smoke.fl[j] = 1; } }
  },
  flame(x, y, z, h, scale) {
    for (let i = 0; i < 11; i++) {
      const t = Math.random(), k = 0.32 + Math.random() * 0.12;
      FX.sparks.emit(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 1.2, h * (1.2 + Math.random()), (Math.random() - 0.5) * 1.2, _c.setRGB(k, k * (0.3 + t * 0.35), k * 0.06), 0.45 + Math.random() * 0.4, (0.6 + Math.random() * 0.6) * (scale || 1), -1, 1.5, 0.9, 1);
    }
    if (Math.random() < 0.5) FX.smoke.emit(x, y + h * 0.8, z, (Math.random() - 0.5), 2 + Math.random() * 2, (Math.random() - 0.5), _c.setRGB(0.08, 0.06, 0.05), 2.5, 1.2, -0.3, 0.8, 1.5, 0.4);
  },
  sparkFountain(x, y, z, h, c, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.random() * 0.6; FX.sparks.emit(x, y, z, Math.cos(a) * r * h * 0.3, h * (0.8 + Math.random() * 0.4), Math.sin(a) * r * h * 0.3, c, 0.7 + Math.random() * 0.8, 0.12 + Math.random() * 0.1, 9.8, 0.3, 0, 1); }
  },
  confetti(x, y, z, dir, n, pal) {
    for (let i = 0; i < n; i++) {
      const s = 10 + Math.random() * 10;
      FX.confetti.emit(x, y, z, dir.x * s + (Math.random() - 0.5) * 5, dir.y * s + (Math.random() - 0.5) * 5, dir.z * s + (Math.random() - 0.5) * 5, _c.set(pal ? palColor(pal, i) : SWATCHES[1 + (Math.random() * 12 | 0)]), 7 + Math.random() * 5, 0.2 + Math.random() * 0.08, 1.2, 2.2, 0, 1, 3 + Math.random() * 6);
    }
  }
};
