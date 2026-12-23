/* ===================== Gente: público, bailarines, DJ, camareros (instanciados + baile en GPU) ===================== */
// estilos de baile
const DANCE = { club: 0, manos: 1, gogo: 2, robot: 3, shuffle: 4, latino: 5, dj: 6, camarero: 7, charla: 8, aereo: 9, zancos: 10, sentado: 11, andar: 12, saltar: 13, giro: 14, ola: 15, pogo: 16, guardia: 17, pareja: 18, puno: 19, brazos: 20 };
// estilos con los que baila el público (se van cambiando solos)
const CROWD_MOVES = { normal: [0, 0, 0, 13, 15, 19, 20, 14, 1], fuerte: [0, 13, 16, 19, 1, 4, 15, 20], latino: [5, 5, 18, 14, 0, 8], chill: [8, 8, 5, 18, 0, 20] };
const PEOPLE_VERT_HEAD = `
attribute vec3 iShirt; attribute vec3 iPants; attribute vec3 iSkin; attribute vec3 iHair; attribute vec4 iMisc;
attribute float aPart; attribute float aSlot;
uniform float uTime; uniform vec3 uCam; uniform float uBeat[16]; uniform float uEnergy[16]; uniform float uDrop[16];
varying vec3 vCol; varying float vGlow;
mat3 rX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 rY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
vec3 animP; vec3 animN;
void animate(vec3 p, vec3 n){
  int ai = int(iMisc.z + 0.5);
  float ph = iMisc.x, st = iMisc.y;
  float b = 0.0, e = 0.7, dr = 0.0;
  for (int k=0;k<16;k++){ if (k==ai){ b = uBeat[k]; e = uEnergy[k]; dr = uDrop[k]; } }
  b += ph * 0.12;
  float Pq = 3.14159265;
  float bb = abs(sin(Pq*b));            // rebote en cada tiempo
  float hb = sin(Pq*b*0.5);              // vaivén cada 2 tiempos
  float side = aPart > 2.5 && aPart < 3.5 || aPart > 4.5 && aPart < 5.5 ? 1.0 : -1.0;
  float dip = 0.0, jump = 0.0, swayZ = 0.0, twist = 0.0, nod = 0.0;
  vec2 armA = vec2(-0.15, 0.12); // (rot X adelante, rot Z abrir)
  float legA = 0.0;
  float handsUp = 0.0, spin = 0.0, drift = 1.0;
  if (st > 11.5) {
    drift = 0.0;
    if (st < 12.5) {           // andar
      float w = uTime * 7.0 + ph * 20.0; legA = 0.5 * sin(w) * side; armA = vec2(0.35 * sin(w) * side - 0.05, 0.1); dip = 0.03 * abs(cos(w)); nod = 0.03 * sin(w * 2.0);
    } else if (st < 13.5) {    // saltar
      jump = 0.32 * pow(max(sin(Pq*b), 0.0), 2.0) * e; armA = vec2(-2.6 - 0.3*bb, 0.3 + 0.2*hb*side); legA = -0.25*bb; drift = 1.0;
    } else if (st < 14.5) {    // giro
      spin = Pq*b*0.25 + ph*6.28; armA = vec2(-0.9, 1.1 + 0.3*bb); dip = 0.05*bb; drift = 1.0;
    } else if (st < 15.5) {    // ola (brazos arriba de lado a lado)
      armA = vec2(-2.8, 0.35 + 0.45*sin(Pq*b*0.5 + side*0.3)); swayZ = 0.16*sin(Pq*b*0.5); dip = 0.04*bb; drift = 1.0;
    } else if (st < 16.5) {    // pogo
      jump = 0.4 * pow(max(sin(Pq*b), 0.0), 3.0); nod = 0.35*bb; armA = vec2(-0.4 - 0.5*bb, 0.25); drift = 1.0;
    } else if (st < 17.5) {    // guardia de seguridad
      armA = vec2(0.28, 0.05); twist = 0.5*sin(uTime*0.35 + ph*10.0); nod = 0.05*sin(uTime*0.5);
    } else if (st < 18.5) {    // pareja
      armA = vec2(-1.0, -0.15 + 0.05*hb); swayZ = 0.1*sin(Pq*b*0.5); twist = 0.25*sin(Pq*b*0.25); dip = 0.04*bb; drift = 1.0;
    } else if (st < 19.5) {    // puño al aire
      armA = side > 0.0 ? vec2(-2.7 + 0.5*bb, 0.2) : vec2(-0.3, 0.15); dip = 0.06*bb; nod = 0.15*bb; drift = 1.0;
    } else {                   // brazos (balanceo libre)
      armA = vec2(-0.8 - 0.7*(0.5+0.5*sin(Pq*b + side*1.6)), 0.5 + 0.4*sin(Pq*b*0.5 - side)); swayZ = 0.1*hb; twist = 0.3*sin(Pq*b*0.25 + ph*5.0); dip = 0.06*bb; drift = 1.0;
    }
  } else if (st < 0.5) {               // club
    dip = 0.05*bb*e; swayZ = 0.06*hb*e; twist = 0.25*sin(Pq*b*0.25+ph*6.0)*e; nod = 0.12*bb*e;
    armA = vec2(-0.5 - 0.35*bb*e + side*0.2*hb, 0.18 + 0.1*hb*side);
    handsUp = dr;
  } else if (st < 1.5) {        // manos arriba
    handsUp = 1.0; dip = 0.06*bb; nod = 0.1*bb;
  } else if (st < 2.5) {        // gogó
    dip = 0.08*bb; swayZ = 0.16*sin(Pq*b); twist = 0.35*sin(Pq*b*0.5);
    armA = vec2(-1.2 - 1.6*(0.5+0.5*sin(Pq*b*0.5 + side)), 0.4 + 0.5*(0.5+0.5*sin(Pq*b + side*1.5)));
    nod = 0.1*bb;
  } else if (st < 3.5) {        // robot
    float s4 = floor(b*2.0); float r = fract(sin(s4*12.9+ph)*437.5);
    armA = vec2(-1.57*step(0.5, fract(r*3.0+ (side>0.0?0.5:0.0))), 0.1 + 1.4*step(0.6, fract(r*7.0 + (side>0.0?0.3:0.0))));
    twist = (r-0.5)*0.8; dip = 0.04*bb;
  } else if (st < 4.5) {        // shuffle
    legA = 0.45*sin(Pq*b*2.0 + side*1.57); dip = 0.06*bb; armA = vec2(-0.6 + 0.4*sin(Pq*b + side*1.57), 0.25); twist = 0.2*sin(Pq*b);
  } else if (st < 5.5) {        // latino
    swayZ = 0.12*sin(Pq*b); twist = 0.25*sin(Pq*b*0.5); dip = 0.05*bb; armA = vec2(-0.9 + 0.3*sin(Pq*b + side), 0.5 + 0.2*sin(Pq*b*0.5)); legA = 0.18*sin(Pq*b + side*1.57);
  } else if (st < 6.5) {        // DJ
    nod = 0.22*bb; dip = 0.03*bb;
    armA = vec2(-1.1, 0.2);
    if (side > 0.0 && fract(b/8.0) > 0.75) armA = vec2(-2.8 + 0.3*bb, 0.3);
    twist = 0.15*sin(Pq*b*0.25);
  } else if (st < 7.5) {        // camarero
    armA = vec2(-1.3 + 0.35*sin(uTime*14.0)*step(0.0, side), 0.15); twist = 0.3*sin(uTime*0.6+ph*9.0); nod = 0.05*bb;
  } else if (st < 8.5) {        // charla
    swayZ = 0.03*sin(uTime*0.8+ph*7.0); nod = 0.06*sin(uTime*1.7+ph*5.0); armA = vec2(-0.2 - 0.3*max(0.0,sin(uTime*1.3+ph*11.0))*step(0.0,side), 0.1); dip = 0.02*bb*e;
  } else if (st < 9.5) {        // aéreo
    armA = vec2(-2.9, 0.25 + 0.2*sin(uTime*1.5)); legA = 0.5*sin(uTime*1.2 + side);
    swayZ = 0.2*sin(uTime*0.9);
  } else if (st < 10.5) {       // zancos
    swayZ = 0.1*sin(Pq*b*0.5); armA = vec2(-0.4, 0.9 + 0.6*sin(Pq*b + side)); nod = 0.1*bb;
  } else {                      // sentado
    legA = -1.45; nod = 0.08*bb*e; armA = vec2(-0.5 - 0.2*bb*e*step(0.0, side), 0.15);
    dip = 0.45;
  }
  if (handsUp > 0.0) {
    vec2 up = vec2(-2.75 - 0.25*bb, 0.25 + 0.15*sin(Pq*b*0.5 + side));
    armA = mix(armA, up, handsUp);
    jump += handsUp * 0.22 * pow(max(sin(Pq*b), 0.0), 1.5) * step(0.4, fract(ph*7.31));
  }
  vec3 q = p, m = n;
  if (aPart > 1.5 && aPart < 3.5) { // brazos
    vec3 piv = vec3(0.21*side, 1.41, 0.0);
    mat3 R = rZ(armA.y*side) * rX(armA.x);
    q = R*(q - piv) + piv; m = R*m;
  } else if (aPart > 3.5 && aPart < 5.5) { // piernas
    vec3 piv = vec3(0.1*side, 0.9, 0.0);
    mat3 R = rX(legA); q = R*(q - piv) + piv; m = R*m;
  } else if (aPart > 0.5 && aPart < 1.5 || aPart > 5.5) { // cabeza
    vec3 piv = vec3(0.0, 1.5, 0.0); mat3 R = rX(nod); q = R*(q - piv) + piv; m = R*m;
  }
  if (aPart < 3.5 || aPart > 5.5) { // tronco completo
    vec3 piv = vec3(0.0, 0.92, 0.0); mat3 R = rY(twist) * rZ(swayZ); q = R*(q - piv) + piv; m = R*m;
    q.y -= dip;
  } else {
    q.y = q.y * (1.0 - dip/0.92);
  }
  q.y += jump;
  if (spin != 0.0) { mat3 RS = rY(spin); q = RS * q; m = RS * m; }
  if (drift > 0.0 && st < 5.5 || drift > 0.5 && st > 12.5) { q.x += sin(uTime*0.31 + ph*21.0) * 0.14 * e; q.z += cos(uTime*0.27 + ph*13.0) * 0.14 * e; }
  vec3 io = (instanceMatrix * vec4(0.0,0.0,0.0,1.0)).xyz;
  if (length(io.xz - uCam.xz) < 0.9 && abs(io.y + 1.6 - uCam.y) < 1.5) q *= 0.0;
  animP = q; animN = m;
  vCol = aSlot < 0.5 ? iShirt : aSlot < 1.5 ? iPants : aSlot < 2.5 ? iSkin : aSlot < 3.5 ? iHair : vec3(0.06);
  vGlow = iMisc.w * (aSlot < 1.5 ? 1.0 : 0.0) * (0.6 + 0.4*bb);
}
`;
const People = {
  max: 0, n: 0,
  init(scene) {
    this.max = [450, 1400, 2600, 3800][QN()];
    const geo = this.buildGeo();
    const n = this.max; this.sc = new Float32Array(n);
    this.aShirt = new Float32Array(n * 3); this.aPants = new Float32Array(n * 3); this.aSkin = new Float32Array(n * 3); this.aHair = new Float32Array(n * 3); this.aMisc = new Float32Array(n * 4);
    geo.setAttribute('iShirt', new THREE.InstancedBufferAttribute(this.aShirt, 3)); geo.setAttribute('iPants', new THREE.InstancedBufferAttribute(this.aPants, 3));
    geo.setAttribute('iSkin', new THREE.InstancedBufferAttribute(this.aSkin, 3)); geo.setAttribute('iHair', new THREE.InstancedBufferAttribute(this.aHair, 3));
    geo.setAttribute('iMisc', new THREE.InstancedBufferAttribute(this.aMisc, 4));
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.0 });
    this.uniforms = { uTime: { value: 0 }, uCam: { value: new V3(0, -99, 0) }, uBeat: { value: new Array(16).fill(0) }, uEnergy: { value: new Array(16).fill(0.7) }, uDrop: { value: new Array(16).fill(0) } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uniforms);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PEOPLE_VERT_HEAD)
        .replace('#include <beginnormal_vertex>', 'animate(position, normal);\nvec3 objectNormal = animN;')
        .replace('#include <begin_vertex>', 'vec3 transformed = animP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying float vGlow;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= vCol;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vCol * vGlow * 2.5;');
    };
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = QN() >= 3;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
    // sombra suave bajo cada persona (comparte las matrices)
    this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2).translate(0, 0.02, 0), new THREE.MeshBasicMaterial({ map: Tex.get('glow'), color: 0x000000, transparent: true, opacity: 0.6, depthWrite: false }), n);
    this.blob.instanceMatrix = this.mesh.instanceMatrix; this.blob.count = 0; this.blob.frustumCulled = false; this.blob.renderOrder = 1;
    scene.add(this.blob);
  },
  buildGeo() {
    const parts = [];
    const add = (g, part, slot, m) => { if (m) g.applyMatrix4(m); g = g.index ? g.toNonIndexed() : g; const c = g.attributes.position.count; g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(c).fill(part), 1)); g.setAttribute('aSlot', new THREE.Float32BufferAttribute(new Float32Array(c).fill(slot), 1)); g.deleteAttribute('uv'); parts.push(g); };
    const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
    const S = (x, y, z) => new THREE.Matrix4().makeScale(x, y, z);
    const lo = QN() <= 1;
    const cs = lo ? 4 : QN() >= 3 ? 6 : 5, rs = lo ? 2 : QN() >= 3 ? 3 : 2;
    // piernas
    for (const s of [-1, 1]) {
      add(new THREE.CapsuleGeometry(0.075, 0.68, rs, cs), s < 0 ? 4 : 5, 1, T(0.1 * s, 0.52, 0));
      add(new THREE.BoxGeometry(0.11, 0.08, 0.25), s < 0 ? 4 : 5, 4, T(0.1 * s, 0.04, 0.04));
    }
    // tronco
    add(new THREE.CapsuleGeometry(0.15, 0.36, rs, lo ? 5 : 8), 0, 0, S(1.2, 1, 0.72).premultiply(T(0, 1.18, 0)));
    add(new THREE.CylinderGeometry(0.17, 0.15, 0.16, lo ? 5 : 8), 0, 1, S(1.05, 1, 0.75).premultiply(T(0, 0.93, 0)));
    // brazos y manos
    for (const s of [-1, 1]) {
      add(new THREE.CapsuleGeometry(0.052, 0.46, rs, cs), s < 0 ? 2 : 3, 0, T(0.235 * s, 1.14, 0));
      add(new THREE.SphereGeometry(0.055, cs, rs + 1), s < 0 ? 2 : 3, 2, T(0.235 * s, 0.84, 0));
    }
    // cuello, cabeza y pelo
    add(new THREE.CylinderGeometry(0.05, 0.055, 0.1, cs), 1, 2, T(0, 1.5, 0));
    add(new THREE.SphereGeometry(0.11, lo ? 7 : 10, lo ? 5 : 8), 1, 2, S(0.9, 1.08, 1).premultiply(T(0, 1.64, 0.01)));
    add(new THREE.SphereGeometry(0.118, lo ? 7 : 10, 5, 0, TAU, 0, Math.PI * 0.55), 6, 3, S(0.95, 1.05, 1.05).premultiply(T(0, 1.655, -0.01)));
    // fusionar
    let total = 0; for (const g of parts) total += g.attributes.position.count;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), pa = new Float32Array(total), sl = new Float32Array(total);
    let o = 0;
    for (const g of parts) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); pa.set(g.attributes.aPart.array, o); sl.set(g.attributes.aSlot.array, o); o += c; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('aPart', new THREE.BufferAttribute(pa, 1)); geo.setAttribute('aSlot', new THREE.BufferAttribute(sl, 1));
    geo.computeBoundingSphere();
    return geo;
  },
  clear() { this.n = 0; this.mesh.count = 0; if (this.blob) this.blob.count = 0; },
  _m: new THREE.Matrix4(), _q: new THREE.Quaternion(), _p: new V3(), _s: new V3(),
  SKINS: ['#f1c6a5', '#e0ac85', '#c68863', '#8d5a3c', '#5c3a28', '#f6d7c0'],
  HAIRS: ['#1a1410', '#3b2414', '#6b4a2a', '#c9a35e', '#d8d0c4', '#8a1f2a', '#101010', '#e85a9a'],
  SHIRTS: ['#ffffff', '#111111', '#e8e8e8', '#202030', '#ff2d55', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2', '#ff9f0a', '#64d2ff', '#d0ff00', '#ff1fd1', '#c0c0c8', '#b8860b'],
  PANTS: ['#1c2333', '#0f0f12', '#2d3a55', '#d8d0c0', '#5a4a3a', '#3a3a40', '#16253d', '#6a0d1a'],
  // añade una persona; devuelve índice o -1
  add(o) {
    if (this.n >= this.max) return -1;
    const i = this.n++, r = o.r || Math.random;
    const pick = a => a[r() * a.length | 0];
    _c.set(o.shirt || pick(this.SHIRTS)).toArray(this.aShirt, i * 3);
    _c.set(o.pants || pick(this.PANTS)).toArray(this.aPants, i * 3);
    _c.set(o.skin || pick(this.SKINS)).toArray(this.aSkin, i * 3);
    _c.set(o.hair || pick(this.HAIRS)).toArray(this.aHair, i * 3);
    this.aMisc[i * 4] = o.phase != null ? o.phase : r(); this.aMisc[i * 4 + 1] = o.style || 0; this.aMisc[i * 4 + 2] = o.area || 0; this.aMisc[i * 4 + 3] = o.glow || 0;
    this.place(i, o.x, o.y || 0, o.z, o.yaw || 0, o.scale || (0.92 + r() * 0.16));
    return i;
  },
  place(i, x, y, z, yaw, s) {
    if (s == null) s = this.sc[i] || 1; else this.sc[i] = s;
    this._p.set(x, y, z); this._q.setFromAxisAngle(_up, yaw); this._s.set(s, s, s);
    this._m.compose(this._p, this._q, this._s); this.mesh.setMatrixAt(i, this._m);
  },
  setMatrix(i, m) { if (i >= 0 && i < this.n) { this.mesh.setMatrixAt(i, m); this.dirty = true; } },
  setStyle(i, s) { if (i >= 0 && i < this.n && this.aMisc[i * 4 + 1] !== s) { this.aMisc[i * 4 + 1] = s; this.dirtyAttr = true; } },
  styleOf(i) { return this.aMisc[i * 4 + 1]; },
  commit() {
    this.mesh.count = this.n; this.blob.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    for (const a of ['iShirt', 'iPants', 'iSkin', 'iHair', 'iMisc']) this.mesh.geometry.attributes[a].needsUpdate = true;
  },
  update(dt) {
    this.uniforms.uTime.value = World.t;
    if (Cam.mode === 'cliente') this.uniforms.uCam.value.copy(World.camera.position); else this.uniforms.uCam.value.set(0, -99, 0);
    if (this.dirty) { this.mesh.instanceMatrix.needsUpdate = true; this.dirty = false; }
    if (this.dirtyAttr) { this.mesh.geometry.attributes.iMisc.needsUpdate = true; this.dirtyAttr = false; }
  }
};
const _up = new V3(0, 1, 0);
