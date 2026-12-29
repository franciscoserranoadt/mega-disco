/* ===================== Kit de construcción de objetos: materiales, focos, pantallas ===================== */
const M = {};
function std(c, r, m, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m || 0 }, extra || {})); }
function initMaterials() {
  Object.assign(M, {
    black: std(0x0b0b0f, 0.55, 0.2), dark: std(0x1c1c24, 0.5, 0.5), metal: std(0x9aa0aa, 0.35, 0.9), truss: std(0xc4c8d0, 0.3, 0.9),
    chrome: std(0xffffff, 0.06, 1.0), gold: std(0xd4a640, 0.25, 1.0), white: std(0xeeeeee, 0.5, 0), wood: std(0xffffff, 0.7, 0, { map: Tex.get('wood') }),
    leather: std(0x3a1d14, 0.45, 0), velvet: std(0xffffff, 0.9, 0, { map: Tex.get('velvet') }), glass: std(0x88aacc, 0.05, 0.2, { transparent: true, opacity: 0.35 }),
    sofaW: std(0xf0ece4, 0.8, 0), plant: std(0x2f6a2a, 0.8, 0, { flatShading: true }), trunk: std(0x6a5038, 0.95, 0), stone: std(0xffffff, 0.85, 0, { map: Tex.get('stone') }),
    rope: std(0x8a0a1a, 0.7, 0), concrete: std(0xffffff, 0.9, 0, { map: Tex.get('concrete') }), sand: std(0xffffff, 1, 0, { map: Tex.get('sand') }),
    rubber: std(0x111111, 0.9, 0), canvas: std(0xf4efe4, 0.9, 0, { side: THREE.DoubleSide }), bottle: std(0x4a7a3a, 0.15, 0.3, { transparent: true, opacity: 0.85 })
  });
  pbrize(M.wood, 0.6); pbrize(M.stone, 0.9); pbrize(M.concrete, 0.7); pbrize(M.velvet, 0.4, false);
}
function glowMat(c, k) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k || 2.5), fog: false }); }
function mesh(geo, mat, parent, x, y, z, cast) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (cast !== false) { m.castShadow = true; m.receiveShadow = true; } if (parent) parent.add(m); return m; }
const AX = { x: new V3(1, 0, 0), y: new V3(0, 1, 0), z: new V3(0, 0, 1) };
function bx(gb, x, y, z, sx, sy, sz) { gb.box(new V3(x, y, z), AX.x, AX.y, AX.z, sx, sy, sz); }
// cercha (truss) cuadrada entre a y b
function trussGB(gb, a, b, s) {
  s = s || 0.3; const d = new V3().subVectors(b, a), L = d.length(); if (L < 0.01) return; d.normalize();
  const t = Math.abs(d.y) < 0.9 ? AX.y : AX.x, u = new V3().crossVectors(d, t).normalize(), v = new V3().crossVectors(d, u);
  const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(q => u.clone().multiplyScalar(q[0] * s / 2).addScaledVector(v, q[1] * s / 2));
  for (const o of c) gb.cyl(a.clone().add(o), b.clone().add(o), 0.025, 5);
  const n = Math.max(1, Math.round(L / s));
  for (let i = 0; i < n; i++) {
    const p0 = a.clone().addScaledVector(d, L * i / n), p1 = a.clone().addScaledVector(d, L * (i + 1) / n);
    for (let k = 0; k < 4; k++) gb.cyl(p0.clone().add(c[k]), p1.clone().add(c[(k + 1) % 4]), 0.012, 4);
  }
}
function trussMesh(parent, pts, s) { const gb = new GB(); for (let i = 0; i < pts.length - 1; i++) trussGB(gb, pts[i], pts[i + 1], s); const m = mesh(gb.build(), M.truss, parent); return m; }

// altura de montaje para objetos colgados
function mountH(it, ctx, def) { if (it.p.montaje === 'truss' && typeof Club !== 'undefined' && Club.trussFor) { const t = Club.trussFor(it); if (t) return t.y - (ctx.base || 0); } if (it.p.h) return Math.min(it.p.h, ctx.interior ? ctx.ceil - 0.25 : 99); if (ctx.interior) return Math.max(2.5, ctx.ceil - (it.p.montaje === 'colgado' ? 0.8 : 0.27)); return def || 7; }
const P_MOUNT = { k: 'montaje', n: 'Montaje', t: 'sel', o: [['techo', 'Empotrado en el techo (sin estructura)'], ['colgado', 'Colgado con estructura'], ['truss', 'En una estructura truss (la más cercana)']], d: 'techo' };
// soporte: varilla desde el techo (interior) o torre truss desde el suelo (exterior)
function rig(g, it, ctx, H, wide) {
  if (it.p.montaje === 'truss' && typeof Club !== 'undefined' && Club.trussFor && Club.trussFor(it)) {   // abrazadera a la barra del truss
    const t = Club.trussFor(it), gb = new GB();
    if (t.vert && it.p.tvert === 'vertical') return;   // la pone Club.trussVertical
    if (t.side === 'lat') {   // brazo lateral hasta el truss
      const r = it.rot || 0, dx = t.cx - it.x, dz = t.cz - it.z, lx = dx * Math.cos(r) - dz * Math.sin(r), lz = dx * Math.sin(r) + dz * Math.cos(r), y = H + 0.28;
      gb.cyl(new V3(0, H, 0), new V3(0, y, 0), 0.025, 6); gb.cyl(new V3(0, y, 0), new V3(lx * 0.75, y, lz * 0.75), 0.03, 6); bx(gb, lx * 0.75, y, lz * 0.75, 0.14, 0.18, 0.14);
    } else { gb.cyl(new V3(0, H, 0), new V3(0, H + 0.3, 0), 0.025, 6); bx(gb, 0, H + 0.3, 0, 0.12, 0.08, 0.5); }
    mesh(gb.build(), M.black, g); return;
  }
  if (ctx.interior && (it.p.montaje || 'techo') === 'techo') { // pegado al techo: sólo una placa discreta
    const gb = new GB(); bx(gb, 0, ctx.ceil - 0.02, 0, Math.max(0.5, wide || 0.5), 0.04, 0.5);
    if (H < ctx.ceil - 0.6) gb.cyl(new V3(0, H, 0), new V3(0, ctx.ceil, 0), 0.012, 4);
    mesh(gb.build(), M.black, g); return;
  }
  if (ctx.interior && H > ctx.ceil - 2.5) { const gb = new GB(); gb.cyl(new V3(0, H, 0), new V3(0, ctx.ceil, 0), 0.03, 6); if (wide) bx(gb, 0, H + 0.12, 0, wide, 0.1, 0.1); mesh(gb.build(), M.dark, g); }
  else { trussMesh(g, [new V3(0, 0, 0), new V3(0, H + 0.15, 0)], 0.3); const gb = new GB(); bx(gb, 0, 0.03, 0, 0.8, 0.06, 0.8); if (wide) bx(gb, 0, H + 0.25, 0, wide, 0.1, 0.12); mesh(gb.build(), M.dark, g); }
}

/* --- Cabeza móvil --- */
const HEAD_GEO = {};
function headGeos() {
  if (HEAD_GEO.yoke) return HEAD_GEO;
  const y = new GB(); bx(y, 0, 0.06, 0, 0.36, 0.12, 0.3); bx(y, -0.19, -0.14, 0, 0.05, 0.36, 0.14); bx(y, 0.19, -0.14, 0, 0.05, 0.36, 0.14);
  HEAD_GEO.base = new THREE.BoxGeometry(0.42, 0.18, 0.36).translate(0, 0.17, 0);
  HEAD_GEO.yoke = y.build();
  HEAD_GEO.head = new THREE.CylinderGeometry(0.15, 0.13, 0.42, 14).translate(0, -0.03, 0);
  HEAD_GEO.lens = new THREE.CircleGeometry(0.11, 18).rotateX(Math.PI / 2).translate(0, -0.245, 0);
  HEAD_GEO.wash = new THREE.CircleGeometry(0.15, 18).rotateX(Math.PI / 2).translate(0, -0.245, 0);
  return HEAD_GEO;
}
const _hd = new V3();
const GOBOS = [['liso', 'Liso'], ['puntos', 'Puntos'], ['rayas', 'Rayos'], ['anillos', 'Anillos'], ['estrella', 'Estrella'], ['agua', 'Efecto agua']];
const GOBO_IDX = { liso: 0, puntos: 1, rayas: 2, anillos: 3, estrella: 4, agua: 5 };
class Head {
  constructor(parent, x, y, z, opt) {
    const G = headGeos(); opt = opt || {};
    this.root = new THREE.Group(); this.root.position.set(x, y, z); parent.add(this.root);
    if (opt.hang !== false) { const b = mesh(G.base, M.dark, this.root); b.position.y = 0; }
    this.yoke = mesh(G.yoke, M.dark, this.root); this.yoke.position.y = 0;
    this.head = mesh(G.head, M.black, this.yoke); this.head.position.y = -0.18;
    this.lensMat = glowMat(0xffffff, 1);
    this.lens = mesh(opt.wash ? G.wash : G.lens, this.lensMat, this.head, 0, 0, 0, false);
    this.beam = new Beam({ spread: opt.spread || 0.03, soft: opt.soft || 1.6, maxLen: opt.maxLen || 40, floor: opt.floor });
    this.glareMat = new THREE.SpriteMaterial({ map: Tex.get('glow'), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.glare = new THREE.Sprite(this.glareMat); this.glare.position.y = -0.3; this.head.add(this.glare); this.wash = !!opt.wash;
    this.o = new V3(); this.d = new V3(); this.q = new THREE.Quaternion();
  }
  aim(pan, tilt) { this.yoke.rotation.y = pan; this.head.rotation.x = -tilt; }
  render(color, inten, S, p) {
    p = p || {};
    const zoom = p.zoom || 1, nP = +(p.prisma || 1), gob = GOBO_IDX[p.gobo || 'liso'] || 0;
    if (this.baseSpread == null) this.baseSpread = this.beam.spread;
    this.extra = this.extra || [];
    while (this.extra.length < nP - 1) this.extra.push(new Beam({ spread: this.baseSpread, soft: this.beam.mat.uniforms.soft.value, maxLen: this.beam.maxLen, floor: true }));
    const all = [this.beam, ...this.extra];
    for (let k = 0; k < all.length; k++) { const b = all[k]; b.spread = this.baseSpread * zoom; b.k = p.haz != null ? p.haz : 1; b.mat.uniforms.gobo.value = gob; if (k >= nP) b.hide(); }
    this.lensMat.color.copy(color).multiplyScalar(0.3 + inten * 3);
    const gs = (this.wash ? 1.1 : 0.75) * Math.min(1.6, inten); this.glare.scale.set(gs, gs, 1); this.glareMat.color.copy(color).multiplyScalar(Math.min(1.2, inten * 0.8)); this.glare.visible = inten > 0.05;
    this.head.updateWorldMatrix(true, false);
    this.o.set(0, -0.25, 0).applyMatrix4(this.head.matrixWorld);
    this.head.getWorldQuaternion(this.q); this.d.set(0, -1, 0).applyQuaternion(this.q);
    this.beam.set(this.o, this.d, color, inten / Math.sqrt(nP), S.haze, S.box, 0);
    if (nP > 1) { // prisma: abre el haz en varios
      const a = 0.12 * zoom, rot = S.t * 0.8;
      for (let k = 0; k < nP - 1; k++) { const ph = rot + k * TAU / (nP - 1); _hd.set(Math.sin(a) * Math.cos(ph), -Math.cos(a), Math.sin(a) * Math.sin(ph)).applyQuaternion(this.q); this.extra[k].set(this.o, _hd, color, inten / Math.sqrt(nP), S.haze, S.box, 0); }
    }
  }
  dispose() { this.beam.dispose(); (this.extra || []).forEach(b => b.dispose()); this.lensMat.dispose(); this.glareMat.dispose(); }
}

// patrones de movimiento: devuelve [pan, tilt] (pan 0 = hacia delante del objeto)
const MOVES = [['auto', 'Auto (sigue la música)'], ['barrido', 'Barrido'], ['circulo', 'Círculos'], ['abanico', 'Abanico'], ['cruz', 'Cruzados'], ['ola', 'Ola'], ['aleatorio', 'Aleatorio'], ['publico', 'Al público'], ['cielo', 'Al cielo'], ['fijo', 'Fijo']];
function headMove(it, S, i, n, out) {
  const SY = SYNC();
  let m = SY.pat ? SY.pat : it.p.mov || 'auto';
  const v = (it.p.vel || 1) * (SY.vel || 1), b = S.beat * v, t = S.t * v, k = it.idx || 0;
  const fs = SY.mov && SY.mov !== 'libre' && SY.mov !== 'cadena' ? SY.mov : it.p.fase || 'escalonado';
  const I = fs === 'unisono' ? 0 : SY.mov === 'cadena' ? i + Math.round((it.x || 0) * 0.35 + (it.z || 0) * 0.12) : i + k * n;
  if (m === 'auto') m = S.sec === 'drop' ? (Math.floor(S.bar / 4) % 2 ? 'abanico' : 'cruz') : S.sec === 'build' ? 'circulo' : S.sec === 'break' ? 'publico' : S.sec === 'intro' ? 'ola' : 'barrido';
  const off = (I - (n - 1) / 2) * 0.22;
  switch (m) {
    case 'barrido': out[0] = Math.sin(t * 0.6 + I * 0.15) * 1.1; out[1] = 0.55 + 0.25 * Math.sin(t * 0.37 + I * 0.4); break;
    case 'circulo': { const a = b * Math.PI / 2 * (S.sec === 'build' ? 1 + S.secI * 0.25 : 1) + I * 0.5; out[0] = a; out[1] = 0.45 + 0.08 * Math.sin(a * 0.5); break; }
    case 'abanico': { const s = Math.sin(b * Math.PI / 4); out[0] = off * 3 * s; out[1] = 0.35 + 0.45 * (0.5 + 0.5 * Math.cos(b * Math.PI / 2)); break; }
    case 'cruz': { const s = I % 2 ? 1 : -1; out[0] = s * (0.5 + 0.45 * Math.sin(b * Math.PI / 2)); out[1] = 0.6 + 0.2 * Math.sin(b * Math.PI); break; }
    case 'ola': out[0] = off; out[1] = 0.5 + 0.35 * Math.sin(t * 1.4 - I * 0.6); break;
    case 'aleatorio': out[0] = (noise1(t * 0.5 + I * 7.1) - 0.5) * 4; out[1] = 0.2 + noise1(t * 0.6 + I * 3.3 + 50) * 0.9; break;
    case 'publico': out[0] = off * 0.6 + Math.sin(t * 0.3 + I) * 0.15; out[1] = 0.25 + 0.08 * Math.sin(t * 0.5 + I); break;
    case 'cielo': out[0] = Math.sin(t * 0.4 + I * 0.7) * 0.7 + off; out[1] = Math.PI - 0.35 - 0.3 * Math.abs(Math.sin(t * 0.3 + I)); break;
    default: out[0] = (it.p.pan || 0) * DEG; out[1] = (it.p.tilt != null ? it.p.tilt : 30) * DEG;
  }
  if (m !== 'fijo') {
    const amp = it.p.amp != null ? it.p.amp : 1;
    if (amp !== 1) { if (m === 'circulo') out[1] *= amp; else { out[0] *= amp; out[1] = 0.55 + (out[1] - 0.55) * amp; } }
    if (fs === 'espejo' && (i + k) % 2 === 1) out[0] = -out[0];
    out[1] = clamp(out[1] + (it.p.incl || 0) * DEG, 0, 3.05);
  }
  return out;
}
// intensidad según efecto
function fxInten(it, S, i) {
  const SY = SYNC();
  let f = SY.fx || it.p.fx || 'auto';
  if (SY.flash === 'drop' && S.party && S.sec === 'drop') f = 'pulso';
  else if (SY.flash === 'siempre' && S.party) f = 'pulso';
  const b = S.beat, k = (it.idx || 0) + i;
  if (f === 'auto') f = S.sec === 'drop' ? (S.drop > 0.5 ? 'estrobo' : 'pulso') : S.sec === 'build' ? (S.secI >= 6 ? 'estrobo' : 'chase') : S.sec === 'break' ? 'respira' : 'ninguno';
  let v = 1;
  if (f === 'pulso') v = 0.35 + 0.65 * Math.pow(1 - fract(b), 2);
  else if (f === 'estrobo') v = fract(b * 4) < 0.3 ? 1.2 : 0.05;
  else if (f === 'chase') v = (Math.floor(b * 2) % 4) === (k % 4) ? 1.1 : 0.15;
  else if (f === 'respira') v = 0.45 + 0.35 * Math.sin(S.t * 1.2 + k);
  return v * (it.p.dim != null ? it.p.dim : 1) * S.master * (SY.dim != null ? SY.dim : 1);
}
const P_COLOR = [
  { k: 'cmode', n: 'Color', t: 'sel', o: [['paleta', 'Paleta de la sala'], ['fijo', 'Color fijo'], ['dos', 'Dos colores'], ['arcoiris', 'Arcoíris']], d: 'paleta' },
  { k: 'color', n: 'Color 1', t: 'color', d: '#00e5ff', show: p => p.cmode === 'fijo' || p.cmode === 'dos' },
  { k: 'color2', n: 'Color 2', t: 'color', d: '#ff1fd1', show: p => p.cmode === 'dos' }
];
const P_LIGHT = [...P_COLOR,
  { k: 'mov', n: 'Movimiento', t: 'sel', o: MOVES, d: 'auto' },
  { k: 'pan', n: 'Giro (fijo)', t: 'range', min: -180, max: 180, step: 5, d: 0, show: p => p.mov === 'fijo' },
  { k: 'tilt', n: 'Inclinación (fijo)', t: 'range', min: 0, max: 170, step: 5, d: 30, show: p => p.mov === 'fijo' },
  { k: 'vel', n: 'Velocidad', t: 'range', min: 0.2, max: 3, step: 0.1, d: 1 },
  { k: 'fx', n: 'Efecto', t: 'sel', o: [['auto', 'Auto (sigue la música)'], ['ninguno', 'Encendido fijo'], ['pulso', 'Pulso al ritmo'], ['estrobo', 'Estrobo'], ['chase', 'Persecución']], d: 'auto' },
  { k: 'dim', n: 'Intensidad', t: 'range', min: 0, max: 1.5, step: 0.05, d: 1 },
  { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 },
  { k: 'amp', n: 'Amplitud del movimiento', t: 'range', min: 0.1, max: 2, step: 0.05, d: 1, show: p => p.mov !== 'fijo' },
  { k: 'incl', n: 'Inclinación extra', t: 'range', min: -60, max: 60, step: 5, d: 0, show: p => p.mov !== 'fijo' },
  { k: 'fase', n: 'Sincronía entre focos', t: 'sel', o: [['escalonado', 'Escalonados (ola)'], ['unisono', 'Todos a la vez'], ['espejo', 'En espejo']], d: 'escalonado' },
  { k: 'zoom', n: 'Zoom (ancho del haz)', t: 'range', min: 0.3, max: 4, step: 0.1, d: 1 },
  { k: 'gobo', n: 'Gobo (dibujo del haz)', t: 'sel', o: GOBOS, d: 'liso' },
  { k: 'prisma', n: 'Prisma (multiplica el haz)', t: 'sel', o: [['1', 'Sin prisma'], ['3', '3 haces'], ['5', '5 haces'], ['8', '8 haces']], d: '1' },
  { k: 'haz', n: 'Visibilidad del haz en el humo', t: 'range', min: 0, max: 2.5, step: 0.1, d: 1 },
  { k: 'ccol', n: 'Cambio de color', t: 'sel', o: [['auto', 'Auto (más rápido en el drop)'], ['tiempo', 'Cada golpe'], ['compas', 'Cada compás'], ['lento', 'Lento'], ['fijo', 'No cambia']], d: 'auto', show: p => (p.cmode || 'paleta') === 'paleta' },
  { k: 'unico', n: 'Todos del mismo color', t: 'sel', o: [['no', 'No, alternados'], ['si', 'Sí']], d: 'no', show: p => (p.cmode || 'paleta') === 'paleta' }
];
const P_TRIG = { k: 'trig', n: '¿Cuándo se dispara?', t: 'sel', o: [['drop', 'Solo: en el momento fuerte (drop)'], ['c8', 'Solo: cada 8 compases (a menudo)'], ['c16', 'Solo: cada 16 compases'], ['beat', 'Solo: a cada golpe durante el drop'], ['siempre', 'Sin parar'], ['manual', 'Solo cuando yo pulse el botón']], d: 'drop' };
// ¿debe dispararse un efecto este frame?
function trigFire(it, S, kind) {
  const m = it.p.trig || 'drop';
  if (it._test > 0) { it._test--; return true; }
  if (S.manual[kind]) return true;
  if (!S.party) return false;
  if (m === 'drop') return S.ev.drop || (S.sec === 'drop' && S.ev.bar && S.secI % 4 === 0);
  if (m === 'c8') return S.ev.bar && S.bar % 8 === 0;
  if (m === 'c16') return S.ev.bar && S.bar % 16 === 0;
  if (m === 'beat') return S.sec === 'drop' && S.ev.beat && Math.floor(S.beat) % 2 === 0;
  if (m === 'siempre') return true;
  return false;
}

/* --- Pantalla LED (shader) --- */
const SCREEN_MODES = [['auto', 'Auto (cambia con la música)'], ['tunel', 'Túnel'], ['ondas', 'Ondas'], ['eq', 'Ecualizador'], ['calei', 'Caleidoscopio'], ['texto', 'Nombre del club'], ['fuego', 'Fuego'], ['lluvia', 'Lluvia digital'], ['plasma', 'Plasma'], ['anillos', 'Anillos'], ['estrellas', 'Hiperespacio']];
const SCREEN_IDX = Object.fromEntries(SCREEN_MODES.map((m, i) => [m[0], i - 1]));
const SCREEN_FRAG = NOISE_GLSL + `
uniform float time, beat, mode, energy, aspect, bright, res; uniform vec3 c1, c2, c3; uniform sampler2D txt; varying vec2 vUv;
vec3 pal(float t){ t = fract(t)*3.0; return t<1.0 ? mix(c1,c2,t) : t<2.0 ? mix(c2,c3,t-1.0) : mix(c3,c1,t-2.0); }
void main(){
  vec2 uv = vUv; vec2 p = (uv-0.5)*vec2(aspect,1.0);
  float pulse = pow(1.0-fract(beat), 3.0);
  vec3 col = vec3(0.0); int m = int(mode+0.5);
  float r = length(p), a = atan(p.y, p.x);
  if (m==0){ float z = 0.35/(r+0.02) + time*0.9; float s = step(0.5, fract(z*1.5)); float w = step(0.5, fract(a/6.2832*10.0 + z*0.3)); col = pal(z*0.08)*(0.25+0.75*abs(s-w))*smoothstep(0.0,0.35,r)*1.6*(0.7+0.5*pulse); }
  else if (m==1){ float v = sin(p.x*6.0+time*2.0)+sin(p.y*7.0-time*1.5)+sin((p.x+p.y)*5.0+beat*1.57); col = pal(v*0.2+time*0.05)*(0.4+0.6*sin(v*3.0))*(0.8+0.6*pulse); }
  else if (m==2){ float bars = 28.0; float i = floor(uv.x*bars); float h = 0.12+0.8*energy*fract(sin(i*12.7+floor(beat*2.0)*3.1)*43758.5)*(0.55+0.45*pulse); float on = step(uv.y,h)*step(0.18,fract(uv.x*bars))*step(0.25,fract(uv.y*32.0)); col = mix(c1, c3, uv.y/max(h,0.01))*on*1.8; }
  else if (m==3){ float aa = mod(a, 6.2832/8.0); aa = abs(aa-6.2832/16.0); vec2 q = vec2(cos(aa),sin(aa))*r; float v = sin(q.x*10.0+time*2.0)*cos(q.y*12.0-time)+sin(r*8.0-beat*3.14); col = pal(v*0.3+r)*smoothstep(-0.2,1.0,v)*1.6; }
  else if (m==4){ vec4 t = texture2D(txt, uv); float sc = step(0.5, fract(uv.y*60.0))*0.25+0.75; col = t.a*pal(time*0.1+uv.x*0.4)*(1.2+pulse)*sc + pal(time*0.1)*0.08*(1.0-t.a); }
  else if (m==5){ float n = fbm(vec2(p.x*3.0, p.y*2.2-time*2.5)); float f = smoothstep(0.0,1.0, n*1.7 - uv.y*1.25 + 0.25); col = mix(vec3(0.7,0.05,0.0), vec3(1.0,0.85,0.3), f)*f*2.2; }
  else if (m==6){ float gx = floor(uv.x*36.0); float sp = fract(sin(gx*7.1)*91.0)*0.6+0.4; float y = fract(uv.y + time*sp*0.45 + fract(sin(gx)*55.0)); col = mix(c2, vec3(1.0), pow(y,30.0))*pow(y,6.0)*step(0.25,fract(uv.x*36.0))*step(0.3,fract(uv.y*48.0))*2.2; }
  else if (m==7){ float v = sin(p.x*4.0+time)+sin(p.y*3.0+time*1.3)+sin(r*6.0-time*2.0)+sin(a*3.0+time*0.7); col = pal(v*0.15+time*0.03)*(0.9+0.5*pulse); }
  else if (m==8){ float k = fract(r*3.0 - beat*0.5); col = pal(floor(beat)/4.0 + r)*smoothstep(0.35,0.0,abs(k-0.5)-0.1)*(0.6+pulse)*1.5; }
  else { vec3 s = vec3(0.0); for (int i=0;i<3;i++){ float fi = float(i); vec2 q = p*(1.0+fi*0.6); float z = fract(time*0.3*(1.0+fi*0.3)); vec2 cell = floor(q*12.0/(z+0.2)); float h = hash(cell+fi*7.0); s += step(0.96,h)*pal(h*3.0)*(1.0-z)*2.0; } col = s + pal(time*0.05)*0.05; }
  vec2 g = fract(uv*vec2(res*aspect, res)); float pix = smoothstep(0.0,0.2,g.x)*smoothstep(0.0,0.2,g.y)*smoothstep(1.0,0.8,g.x)*smoothstep(1.0,0.8,g.y);
  col *= 0.5+0.5*pix;
  gl_FragColor = vec4(col*bright, 1.0);
}`;
const SCREEN_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
let _clubTex = null, _clubTexName = '';
function clubNameTex() {
  const n = (Club.data && Club.data.name) || 'MEGA DISCO';
  if (_clubTex && _clubTexName === n) return _clubTex;
  if (_clubTex) _clubTex.dispose();
  _clubTexName = n;
  const t = Tex.canvas(1024, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; let fs = 170; x.font = `900 ${fs}px "Arial Black", Arial`; while (x.measureText(n.toUpperCase()).width > w * 0.9 && fs > 20) { fs -= 6; x.font = `900 ${fs}px "Arial Black", Arial`; } x.fillStyle = '#fff'; x.fillText(n.toUpperCase(), w / 2, h / 2); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace;
  _clubTex = t; return t;
}
class Screen {
  constructor(parent, w, h, x, y, z, mode, geo) {
    this.mat = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, beat: { value: 0 }, mode: { value: 0 }, energy: { value: 0.7 }, aspect: { value: w / h }, bright: { value: 1.4 }, res: { value: Math.max(16, h * 9) }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, txt: { value: clubNameTex() } }, vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG, fog: false });
    this.mesh = mesh(geo || new THREE.PlaneGeometry(w, h), this.mat, parent, x, y, z, false);
    this.mode = mode || 'auto'; this.seed = Math.random() * 10 | 0;
  }
  update(S, it) {
    const u = this.mat.uniforms;
    u.time.value = S.t; u.beat.value = S.beat; u.energy.value = S.energy;
    let m = this.mode;
    if (m === 'auto') { const L = ['tunel', 'ondas', 'eq', 'calei', 'texto', 'plasma', 'anillos', 'estrellas', 'fuego', 'lluvia']; m = S.sec === 'drop' ? L[(Math.floor(S.bar / 4) + this.seed) % 4] : S.sec === 'break' ? 'texto' : L[(Math.floor(S.bar / 8) + this.seed) % L.length]; }
    u.mode.value = SCREEN_IDX[m] || 0;
    u.c1.value.set(palColor(S.pal, 0)); u.c2.value.set(palColor(S.pal, 1)); u.c3.value.set(palColor(S.pal, 2));
    u.bright.value = (it && it.p.dim != null ? it.p.dim : 1) * 1.4 * (S.party ? 1 : 0.6) * (1 + S.flash * 0.5);
    if (u.txt.value !== _clubTex && _clubTex) u.txt.value = _clubTex;
  }
  dispose() { this.mat.dispose(); }
}

/* --- Bombillas / puntos de luz instanciados --- */
function bulbs(parent, pts, size, c) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(p => [p.x, p.y, p.z]), 3));
  const m = new THREE.PointsMaterial({ map: Tex.get('glow'), size: size || 0.4, color: new THREE.Color(c || 0xffc070), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const p = new THREE.Points(g, m); parent.add(p); return p;
}
// tubo de neón a lo largo de una polilínea
function neonTube(parent, pts, r, c, k) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
  const mat = glowMat(c, k || 3);
  return mesh(new THREE.TubeGeometry(curve, Math.max(8, pts.length * 6), r || 0.04, 6, false), mat, parent, 0, 0, 0, false);
}
