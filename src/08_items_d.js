/* ---------- Truss 2.0: formas (barra, aro, triángulo, cuadrado), perfil, colgado del techo con motores y movimiento ---------- */
function trussGB3(gb, a, b, s) {   // perfil triangular (3 tubos)
  s = s || 0.3; const d = new V3().subVectors(b, a), L = d.length(); if (L < 0.01) return; d.normalize();
  const t = Math.abs(d.y) < 0.9 ? AX.y : AX.x, u = new V3().crossVectors(d, t).normalize(), v = new V3().crossVectors(d, u);
  const R = s * 0.6, c = [0, 1, 2].map(i => { const an = i * TAU / 3 + Math.PI / 2; return u.clone().multiplyScalar(Math.cos(an) * R).addScaledVector(v, Math.sin(an) * R); });
  for (const o of c) gb.cyl(a.clone().add(o), b.clone().add(o), 0.025, 5);
  const n = Math.max(1, Math.round(L / s));
  for (let i = 0; i < n; i++) {
    const p0 = a.clone().addScaledVector(d, L * i / n), p1 = a.clone().addScaledVector(d, L * (i + 1) / n);
    for (let k = 0; k < 3; k++) gb.cyl(p0.clone().add(c[k]), p1.clone().add(c[(k + 1) % 3]), 0.012, 4);
  }
}
function trussLine(gb, pts, s, perfil, closed) {
  const f = perfil === 'triangular' ? trussGB3 : trussGB;
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) f(gb, pts[i], pts[(i + 1) % pts.length], s);
}
const TRUSS_SUJ = q => q.p.suj && q.p.suj !== 'auto' ? q.p.suj : ((q.p.forma || 'portico') === 'portico' || q.p.forma === 'torre' ? 'suelo' : 'techo');
// geometría de un truss en coordenadas locales (sin el movimiento)
function trussG(q, ceil) {
  const p = q.p, f = p.forma || 'portico', L = p.len || 6, H = p.alto || 6, techo = TRUSS_SUJ(q) === 'techo';
  ceil = ceil || 30;
  const g = { f, L, H, techo, ceil };
  if (f === 'portico' && !techo) { g.kind = 'portico'; return g; }
  if (f === 'torre') { g.kind = 'torre'; g.y0 = techo ? clamp(H, 1, ceil - 1.5) : 0; g.y1 = techo ? ceil : H; return g; }
  g.kind = 'forma';
  let pts, closed = true;
  if (f === 'horizontal' || f === 'portico') { pts = [[-L / 2, 0], [L / 2, 0]]; closed = false; }
  else if (f === 'redondo') { pts = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; pts.push([Math.cos(a) * L / 2, Math.sin(a) * L / 2]); } }
  else if (f === 'triangulo') { const R = L / Math.sqrt(3); pts = [0, 1, 2].map(i => { const a = Math.PI / 2 + i * TAU / 3; return [Math.cos(a) * R, Math.sin(a) * R]; }); }
  else pts = [[-L / 2, -L / 2], [L / 2, -L / 2], [L / 2, L / 2], [-L / 2, L / 2]];
  const inc = (p.tinc || 0) * DEG, rot = new THREE.Matrix4().makeRotationAxis(closed ? AX.x : AX.z, closed ? -inc : inc);
  const P3 = pts.map(([x, z]) => new V3(x, 0, z).applyMatrix4(rot));
  const minY = Math.min(...P3.map(v => v.y)), maxY = Math.max(...P3.map(v => v.y));
  let Hc = H; if (Hc + minY < 2.4) Hc = 2.4 - minY; if (techo && Hc + maxY > ceil - 0.5) Hc = Math.max(2.4 - minY, ceil - 0.5 - maxY);
  for (const v of P3) v.y += Hc;
  g.Hc = Hc; g.closed = closed; g.pts = P3; g.low = Hc + minY; g.rot = rot;
  const seg = [], n = P3.length - (closed ? 0 : 1); let tot = 0;
  for (let i = 0; i < n; i++) { const a = P3[i], b = P3[(i + 1) % P3.length], l = a.distanceTo(b); seg.push([a, b, tot, l]); tot += l; }
  g.total = tot;
  const C = new V3(0, Hc, 0), front = new V3(0, 0, 1).applyMatrix4(rot);
  g.at = ts => {
    ts = closed ? ((ts % 1) + 1) % 1 : clamp(ts, 0.02, 0.98); const d = ts * tot;
    let s = seg[seg.length - 1]; for (const k of seg) if (d <= k[2] + k[3]) { s = k; break; }
    const pp = s[0].clone().lerp(s[1], clamp((d - s[2]) / (s[3] || 1), 0, 1));
    let r = closed ? pp.clone().sub(C) : front.clone(); r.y = 0; if (r.lengthSq() < 1e-4) r.set(0, 0, 1); r.normalize();
    return { p: pp, r };
  };
  // puntos de cuelgue para cables y motores
  g.hang = !closed ? [P3[0], P3[1]] : f === 'redondo' ? [4, 13, 22, 31].map(i => P3[i]) : P3.slice();
  return g;
}

// equipamiento propio de los truss con forma (barra, aro, triángulo, cuadrado): 3 capas a elegir
const KIT_TYPES = [['ninguna', 'Nada'], ['beam', 'Cabezas beam'], ['beam4', 'Barras de 4 beams'], ['spot', 'Cabezas spot'], ['wash', 'Cabezas wash'], ['estrobo', 'Estrobos'], ['tira', 'Tira LED pixel por todo el truss'], ['laser', 'Láseres'], ['co2', 'Chorros de CO2 / nitrógeno'], ['confeti', 'Cañones de confeti'], ['chispas', 'Cascada de chispas'], ['humo', 'Humo']];
const KIT_POS = [['abajo', 'Colgados debajo'], ['fuera', 'Hacia fuera'], ['dentro', 'Hacia dentro'], ['arriba', 'Encima (hacia arriba)']];
const isForma = p => ['horizontal', 'redondo', 'triangulo', 'cuadrado'].includes(p.forma || 'portico');
const KIT_PARAMS = [];
[['k1', 'beam'], ['k2', 'ninguna'], ['k3', 'ninguna']].forEach(([k, d], j) => {
  const on = p => isForma(p), act = p => on(p) && (p[k + 't'] || (j ? 'ninguna' : 'ninguna')) !== 'ninguna';
  KIT_PARAMS.push({ k: k + 't', n: `🎛 Equipamiento ${j + 1}: qué lleva`, t: 'sel', o: KIT_TYPES, d, show: on },
    { k: k + 'n', n: `🎛 Equipamiento ${j + 1}: cantidad (0 = automática)`, t: 'range', min: 0, max: 48, step: 1, d: 0, show: act },
    { k: k + 'p', n: `🎛 Equipamiento ${j + 1}: posición`, t: 'sel', o: KIT_POS, d: 'abajo', show: p => act(p) && p[k + 't'] !== 'tira' });
});
KIT_PARAMS.push(...P_STAGE_LIGHTS.map(p => Object.assign({}, p, { show: q => isForma(q) && (!p.show || p.show(q)) })),
  ...P_STAGE_FX.filter(p => ['llc', 'lpat', 'lact', 'lvel2', 'ldim2'].includes(p.k)).map(p => Object.assign({}, p, { show: isForma })),
  Object.assign({}, P_TRIG, { k: 'ktrig', n: '💥 CO2, confeti, chispas y humo: ¿cuándo?', show: isForma }));
function kitBuild(g, it, G, ctx) {
  const list = [], P = it.p;
  if (G.kind !== 'forma') return list;
  const up = new V3(0, 1, 0), down = new V3(0, -1, 0);
  for (let j = 0; j < 3; j++) {
    const k = 'k' + (j + 1), type = P[k + 't'] || 'ninguna'; if (type === 'ninguna') continue;
    if (type === 'tira') {   // tira por todo el perímetro
      const pts = G.pts.map(v => v.clone().add(new V3(0, -0.27 - j * 0.06, 0))); if (G.closed) pts.push(pts[0].clone());
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.01), len = curve.getLength();
      const mat = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, b: { value: 0 }, k: { value: 1 }, n: { value: len * 10 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform vec3 c, c2; uniform float b, k, n; varying vec2 vUv; void main(){ float px = floor(vUv.x*n); float on = step(fract(px/14.0 - b*0.5), 0.45) + 0.1; gl_FragColor = vec4(mix(c, c2, step(0.5, fract(px/28.0 - b*0.25)))*on*k, 1.0); }`, fog: false });
      mesh(new THREE.TubeGeometry(curve, Math.max(24, Math.round(len * 3)), 0.05, 5, false), mat, g, 0, 0, 0, false);
      list.push({ kind: 'strip', mat }); continue;
    }
    const auto = { beam: Math.round(G.total / 1.1), spot: Math.round(G.total / 1.4), wash: Math.round(G.total / 1.8), beam4: Math.round(G.total / 3), estrobo: Math.round(G.total / 2), laser: G.closed ? 4 : 2, co2: G.closed ? 4 : 2, confeti: G.closed ? 3 : 2, chispas: G.closed ? 6 : 3, humo: G.closed ? 3 : 2 }[type] || 4;
    const n = Math.min(48, Math.max(1, P[k + 'n'] || auto)), pos = P[k + 'p'] || 'abajo';
    for (let i = 0; i < n; i++) {
      const ts = G.closed ? (i + 0.5 + j * 0.33) / n : (n === 1 ? 0.5 : 0.06 + 0.88 * i / (n - 1)), A = G.at(ts);
      const h = new THREE.Group(); g.add(h);
      const dir = pos === 'fuera' ? A.r.clone() : pos === 'dentro' ? A.r.clone().negate() : pos === 'arriba' ? up : down;
      h.position.copy(A.p).addScaledVector(dir, pos === 'abajo' || pos === 'arriba' ? 0.35 : 0.4);
      h.quaternion.setFromUnitVectors(down, dir.clone().normalize());   // la «cara» de cada aparato mira hacia dir
      if (type === 'estrobo') { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); mesh(new THREE.BoxGeometry(0.5, 0.1, 0.22), M.dark, h, 0, 0.05, 0); mesh(new THREE.PlaneGeometry(0.45, 0.18).rotateX(Math.PI / 2), m, h, 0, -0.01, 0, false); list.push({ kind: 'strobe', mat: m }); continue; }
      if (type === 'beam4') { const bar = new GB(); bx(bar, 0, 0.12, 0, 2.1, 0.14, 0.2); const bm = mesh(bar.build(), M.black, h); const t = new V3().subVectors(G.at(ts + 0.01).p, A.p); h.rotateOnAxis(new V3(0, 1, 0), 0); bm.rotation.y = 0;
        const sub = new THREE.Group(); h.add(sub); const tl = t.clone().applyQuaternion(h.quaternion.clone().invert()); sub.rotation.y = -Math.atan2(tl.z, tl.x); bm.rotation.y = sub.rotation.y;
        for (let q = 0; q < 4; q++) list.push({ kind: 'head', h: new Head(sub, (q - 1.5) * 0.52, 0, 0, { spread: 0.018, soft: 1.3, hang: false }), k: 1.25 }); continue; }
      if (type === 'beam' || type === 'spot' || type === 'wash') { list.push({ kind: 'head', h: new Head(h, 0, 0, 0, { spread: { beam: 0.02, spot: 0.055, wash: 0.18 }[type], soft: type === 'wash' ? 2.4 : 1.3, wash: type === 'wash', hang: false }), k: type === 'wash' ? 0.9 : 1.3 }); continue; }
      if (type === 'laser') { const lz = { id: (it.id || 1) * 100 + i, p: { n: 16 } }; const L = laserItem(lz, { interior: false, ceil: 30 }, { floor: true, n: 16 }); h.add(L.g); L.g.rotation.x = Math.PI; list.push({ kind: 'laser', L, lz }); continue; }
      // efectos que se disparan: CO2, confeti, chispas, humo
      mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.35, 8), M.dark, h, 0, 0, 0);
      list.push({ kind: 'fx', type, h, t: 0 });
    }
  }
  return list;
}
const _ko = new V3(), _kd = new V3();
function kitUpdate(list, it, S, dt, st) {
  if (!list.length) return;
  st.lp = stageLightProxy(it, st.lp); st.lz = stageLaserProxy(it, st.lz);
  const heads = list.filter(f => f.kind === 'head'); let i = 0, si = 0;
  const fire = list.some(f => f.kind === 'fx') && trigFire({ p: { trig: it.p.ktrig || 'drop' }, _test: it._test }, S, 'co2');
  if (it._test > 0) it._test--;
  for (const f of list) {
    if (f.kind === 'head') { headMove(st.lp, S, i, heads.length, _dir); f.h.aim(_dir[0], _dir[1]); fixtureColor(st.lp, S, i, _col); f.h.render(_col, fxInten(st.lp, S, i) * f.k, S); i++; }
    else if (f.kind === 'strobe') { const on = S.party && (S.sec === 'drop' || (S.sec === 'build' && S.secI >= 6)) ? (fract(S.beat * 4 + si * 0.13) < 0.25 ? 3 : 0.02) : 0.02; f.mat.color.setScalar(on * S.master * (st.lp.p.dim != null ? st.lp.p.dim : 1)); si++; }
    else if (f.kind === 'strip') { fixtureColor(st.lp, S, 0, _col); fixtureColor(st.lp, S, 1, _col2); f.mat.uniforms.c.value.copy(_col); f.mat.uniforms.c2.value.copy(_col2); f.mat.uniforms.b.value = S.beat * (st.lp.p.vel || 1); f.mat.uniforms.k.value = 1.2 * S.master * (st.lp.p.dim != null ? st.lp.p.dim : 1); }
    else if (f.kind === 'laser') { Object.assign(f.lz.p, st.lz.p); f.L.update(S); }
    else if (f.kind === 'fx') {
      if (fire) { f.t = f.type === 'co2' ? 1.5 : f.type === 'humo' ? 2 : 0.1; if (f.type === 'co2' && !st.snd) { Sound.co2(); st.snd = 1; } }
      if (f.t > 0) {
        f.t -= dt; f.h.updateWorldMatrix(true, false); _ko.set(0, -0.25, 0).applyMatrix4(f.h.matrixWorld); _kd.set(0, -1, 0).transformDirection(f.h.matrixWorld);
        if (f.type === 'co2') Emit.n2(_ko.x, _ko.y, _ko.z, _kd);
        else if (f.type === 'confeti') { Emit.confetti(_ko.x, _ko.y, _ko.z, _kd.multiplyScalar(0.6), 60, S.pal); f.t = 0; }
        else if (f.type === 'chispas') { for (let q = 0; q < 6; q++) FX.sparks.emit(_ko.x, _ko.y, _ko.z, _kd.x * 2 + (Math.random() - 0.5) * 0.8, _kd.y * 2 - Math.random(), _kd.z * 2 + (Math.random() - 0.5) * 0.8, _col.setRGB(1, 0.75, 0.35), 1.6 + Math.random(), 0.06, 4, 0.4, 0, 1); f.t = Math.max(f.t, 0); if (fire) f.t = 2.5; }
        else if (f.type === 'humo') Emit.smoke(_ko.x, _ko.y, _ko.z, _col.setRGB(0.7, 0.72, 0.78), 1, 2, 0.6, 3, 5);
      }
    }
  }
  if (!fire) st.snd = 0;
}
const TRUSS_MOV = [['fijo', 'Quieto'], ['auto', 'Automático (sigue la música)'], ['ola', 'Ola (sube y baja en onda)'], ['drop', 'Baja en el DROP'], ['respira', 'Respira (lento)'], ['balanceo', 'Balanceo'], ['giro', 'Gira sobre sí mismo'], ['manual', 'Manual (a mi gusto)']];
const TRUSS_SCENES = [[null, 'Cada truss a su aire'], ['arriba', 'Todos ARRIBA'], ['abajo', 'Todos ABAJO'], ['ola', 'OLA'], ['auto', 'Automático con la música'], ['caos', 'Caos (cada uno distinto)']];
def('truss', {
  cat: 'estructura', name: 'Estructura truss', icon: '🏗️', w: 6, d: 1,
  desc: 'Pórtico, torre, barra, aro, triángulo o cuadrado. Se puede colgar del techo con motores y hacer que suba, baje, se balancee o gire con la música. Las luces que le pongas se mueven con él.',
  params: [
    { k: 'forma', n: 'Forma', t: 'sel', o: [['portico', 'Pórtico'], ['torre', 'Torre / columna'], ['horizontal', 'Barra recta'], ['redondo', 'Aro redondo'], ['triangulo', 'Triángulo'], ['cuadrado', 'Cuadrado']], d: 'portico' },
    { k: 'suj', n: 'Sujeción', t: 'sel', o: [['auto', 'Automática (pórtico y torre de pie, el resto colgado)'], ['suelo', 'De pie en el suelo (con torres)'], ['techo', 'Colgado del techo con motores']], d: 'auto' },
    { k: 'len', n: 'Largo / diámetro / lado (m)', t: 'range', min: 2, max: 30, step: 0.5, d: 6 },
    { k: 'alto', n: 'Altura (m)', t: 'range', min: 1, max: 20, step: 0.5, d: 6 },
    { k: 'tinc', n: 'Inclinación (0 tumbado · 90 de pie)', t: 'range', min: 0, max: 90, step: 5, d: 0, show: p => !['portico', 'torre'].includes(p.forma || 'portico') },
    { k: 'perfil', n: 'Perfil del truss', t: 'sel', o: [['cuadrado', 'Cuadrado (4 tubos)'], ['triangular', 'Triangular (3 tubos)']], d: 'cuadrado' },
    { k: 'grueso', n: 'Grosor del truss', t: 'range', min: 0.2, max: 0.8, step: 0.05, d: 0.4 },
    { k: 'tled', n: 'Tira LED en el truss', t: 'sel', o: [['no', 'No'], ['paleta', 'Sí, colores de la sala'], ['blanco', 'Sí, blanca'], ['ritmo', 'Sí, al ritmo']], d: 'no' },
    { k: 'mov', n: 'Movimiento (si cuelga del techo)', t: 'sel', o: TRUSS_MOV, d: 'fijo' },
    { k: 'rec', n: 'Cuánto baja (m)', t: 'range', min: 0.5, max: 10, step: 0.5, d: 3, show: p => (p.mov || 'fijo') !== 'fijo' },
    { k: 'vel', n: 'Velocidad del movimiento', t: 'range', min: 0.2, max: 3, step: 0.1, d: 1, show: p => (p.mov || 'fijo') !== 'fijo' },
    { k: 'pos', n: 'Posición manual (0 arriba · 1 abajo)', t: 'range', min: 0, max: 1, step: 0.05, d: 0, show: p => p.mov === 'manual' },
    ...KIT_PARAMS
  ],
  build(it, ctx) {
    const g = new THREE.Group(), G = trussG(it, ctx.ceil), s = it.p.grueso || 0.4, pf = it.p.perfil || 'cuadrado', gb = new GB();
    const lines = [];   // tramos (para la tira LED)
    if (G.kind === 'portico') { const P = [new V3(-G.L / 2, 0, 0), new V3(-G.L / 2, G.H, 0), new V3(G.L / 2, G.H, 0), new V3(G.L / 2, 0, 0)]; trussLine(gb, P, s, pf, false); lines.push([P[1], P[2]]); it._w = G.L; }
    else if (G.kind === 'torre') { const P = [new V3(0, G.y0, 0), new V3(0, G.y1, 0)]; trussLine(gb, P, s, pf, false); lines.push(P); it._w = 1; }
    else {
      trussLine(gb, G.pts, s, pf, G.closed);
      for (let i = 0; i < G.pts.length - (G.closed ? 0 : 1); i++) lines.push([G.pts[i], G.pts[(i + 1) % G.pts.length]]);
      it._w = G.f === 'horizontal' || G.f === 'portico' ? G.L : G.L; it._d = G.closed ? G.L : 1;
      if (!G.techo) for (const h of G.hang) trussLine(gb, [new V3(h.x, 0, h.z), new V3(h.x, h.y - s / 2, h.z)], s, pf, false);   // torres de apoyo
    }
    mesh(gb.build(), M.truss, g);
    // motores y cables al techo
    const cables = [], cableGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 4).translate(0, 0.5, 0);
    if (G.techo && ctx.interior) {
      const hp = G.kind === 'torre' ? [] : G.kind === 'forma' ? G.hang : [];
      const mg = new GB();
      for (const h of hp) {
        bx(mg, h.x, h.y + s / 2 + 0.2, h.z, 0.28, 0.4, 0.28);   // motor de cadena
        const c = mesh(cableGeo, M.dark, g, h.x, h.y + s / 2 + 0.4, h.z, false); c.userData.top = ctx.ceil; cables.push(c);
      }
      if (hp.length) mesh(mg.build(), M.black, g);
      for (const c of cables) c.scale.y = Math.max(0.01, ctx.ceil - c.position.y);
    }
    // tira LED
    const kit = kitBuild(g, it, G, ctx), kst = {};
    let ledMat = null;
    if ((it.p.tled || 'no') !== 'no') {
      ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); const lg = new GB();
      for (const [a, b] of lines) lg.cyl(a.clone().add(new V3(0, -s / 2 - 0.02, 0)), b.clone().add(new V3(0, -s / 2 - 0.02, 0)), 0.03, 6);
      mesh(lg.build(), ledMat, g, 0, 0, 0, false);
    }
    // movimiento
    const Mt = new THREE.Matrix4(), mS = new THREE.Matrix4(), T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4(), RR = new THREE.Matrix4(), RY = new THREE.Matrix4(), axis = new V3();
    let kids = [], kidsT = 99; it._u = it._u || 0; let spin = 0, sw = 0;
    const center = G.kind === 'torre' ? (G.y0 + G.y1) / 2 : G.kind === 'forma' ? G.Hc : G.H;
    const movable = G.techo && G.kind !== 'portico';
    return {
      g, update(S, dt) {
        dt = Math.min(0.1, dt || 0.016);
        if (ledMat) { const m = it.p.tled; if (m === 'blanco') ledMat.color.setScalar(1.6 * S.master); else { fixtureColor(it, S, 0, _col); ledMat.color.copy(_col).multiplyScalar((m === 'ritmo' ? 0.4 + 2.2 * Math.pow(1 - fract(S.beat), 2) : 1.6) * S.master); } }
        kitUpdate(kit, it, S, dt, kst);
        if (!movable) return;
        const sc = Club.data.trussScene || null; let mov = it.p.mov || 'fijo';
        if (sc) mov = sc === 'arriba' || sc === 'abajo' ? 'scene' : sc === 'caos' ? ['ola', 'auto', 'balanceo', 'giro', 'respira'][(it.idx || 0) % 5] : sc;
        const SY = SYNC(), v = (it.p.vel || 1) * (SY.vel || 1), t = S.t * v, ph = SY.mov === 'unisono' ? 0 : (it.x * 0.13 + it.z * 0.09) + (SY.mov === 'cadena' ? 0 : (it.idx || 0) * 0.9);
        let u = 0, tiltT = 0, spinV = 0;
        switch (mov) {
          case 'scene': u = sc === 'abajo' ? 1 : 0; break;
          case 'auto': u = !S.party ? 0 : S.sec === 'break' ? 0.95 : S.sec === 'build' ? 1 - S.secI / 8 : S.sec === 'drop' ? 0.05 + 0.08 * Math.pow(1 - fract(S.beat), 3) : S.sec === 'intro' ? 0.3 : 0.25 + 0.15 * Math.sin(S.beat * Math.PI / 8 + ph); break;
          case 'ola': u = 0.5 + 0.5 * Math.sin(t * 0.7 + ph); break;
          case 'drop': u = S.sec === 'drop' ? 1 : 0; break;
          case 'respira': u = 0.5 + 0.5 * Math.sin(t * 0.25 + ph); break;
          case 'balanceo': u = 0.3; tiltT = Math.sin(t * 0.6 + ph) * 0.3; break;
          case 'giro': u = 0.2; spinV = 0.35 * v; break;
          case 'manual': u = it.p.pos || 0; break;
          default: u = 0;
        }
        const k = Math.min(1, dt * 0.9 * (mov === 'drop' || mov === 'scene' ? 2 : 1) * Math.max(0.5, v));
        it._u += (u - it._u) * k; sw += (tiltT - sw) * Math.min(1, dt * 2); spin += spinV * dt; if (!spinV) spin *= Math.max(0, 1 - dt * 0.5);
        const lowest = G.kind === 'torre' ? G.y0 : G.kind === 'forma' ? G.low : G.H;
        const dy = -Math.min(it.p.rec || 3, Math.max(0, lowest - 2.3)) * it._u;
        // matriz de movimiento (alrededor del centro del truss)
        const r = it.rot || 0, cx = it.x, cz = it.z, cy = (Club.items.get(it.id) || { base: 0 }).base + center;
        axis.set(G.closed ? 1 : 0, 0, G.closed ? 0 : 1).applyAxisAngle(AX.y, r);
        T1.makeTranslation(cx, cy + dy, cz); RY.makeRotationY(spin); RR.makeRotationAxis(axis, sw); T2.makeTranslation(-cx, -cy, -cz);
        Mt.copy(T1).multiply(RY).multiply(RR).multiply(T2);
        const o = Club.items.get(it.id); if (!o || o.R.g !== g) return;
        mS.compose(g.position, g.quaternion, g.scale); g.matrixAutoUpdate = false; g.matrix.multiplyMatrices(Mt, mS);
        for (const c of cables) c.scale.y = Math.max(0.01, c.userData.top - c.position.y - dy);
        // las luces enganchadas se mueven con él
        if ((kidsT += dt) > 1) { kidsT = 0; kids = []; for (const [, q] of Club.items) if (q.it.p && q.it.p.montaje === 'truss' && q.it.p.truss === it.id) kids.push(q); }
        for (const q of kids) {
          if (!Club.items.has(q.it.id) || Club.items.get(q.it.id) !== q) continue;
          const R = q.R; if (!R.staticM) { if (R.g.matrixAutoUpdate) R.g.updateMatrix(); R.staticM = R.g.matrix.clone(); R.g.matrixAutoUpdate = false; }
          R.g.matrix.multiplyMatrices(Mt, R.staticM);
        }
      }, dispose() { if (ledMat) ledMat.dispose(); kit.forEach(f => { if (f.h && f.h.dispose) f.h.dispose(); if (f.mat) f.mat.dispose(); if (f.L && f.L.dispose) f.L.dispose(); }); }
    };
  }
});

/* ---------- Barra LED 2.0: grosor, ancho, vertical u horizontal, anclada a suelo, techo, pared o truss ---------- */
def('ledbar', {
  cat: 'luces', name: 'Barra LED pixel', icon: '📏', w: 2, d: 1, trussTop: true,
  desc: 'Barra de píxeles LED. Ajusta largo, ancho de la luz y grosor. Vertical, horizontal o tumbada, y anclada al suelo, al techo, a la pared más cercana o a un truss.',
  params: [...P_COLOR,
    { k: 'ori', n: 'Posición', t: 'sel', o: [['vertical', 'Vertical'], ['horizontal', 'Horizontal (de canto, mirando al frente)'], ['plano', 'Tumbada (mirando arriba o abajo)'], ['diagonal', 'Diagonal']], d: 'vertical' },
    { k: 'diag', n: 'Ángulo de la diagonal (°)', t: 'range', min: -85, max: 85, step: 5, d: 45, show: p => p.ori === 'diagonal' },
    { k: 'ladeo', n: 'Inclinar hacia delante / atrás (°)', t: 'range', min: -90, max: 90, step: 5, d: 0 },
    { k: 'montaje', n: 'Anclaje', t: 'sel', o: [['suelo', 'Suelo (o encima de lo que haya)'], ['techo', 'Colgada del techo'], ['pared', 'En la pared más cercana'], ['truss', 'En una estructura truss']], d: 'suelo' },
    { k: 'len', n: 'Largo (m)', t: 'range', min: 0.5, max: 20, step: 0.5, d: 2 },
    { k: 'ancho', n: 'Ancho de la luz (m)', t: 'range', min: 0.02, max: 1, step: 0.01, d: 0.05 },
    { k: 'grosor', n: 'Grosor de la barra (m)', t: 'range', min: 0.02, max: 0.5, step: 0.01, d: 0.08 },
    { k: 'h', n: 'Altura (m)', t: 'range', min: 0, max: 20, step: 0.25, d: 1.5, show: p => p.montaje !== 'truss' },
    { k: 'doble', n: 'Luz por las dos caras', t: 'sel', o: [['no', 'No'], ['si', 'Sí']], d: 'no' },
    { k: 'fxp', n: 'Efecto', t: 'sel', o: [['auto', 'Automático con la música (recomendado)'], ['chase', 'Persecución'], ['cometa', 'Cometa con estela'], ['barrido', 'Barrido (como un foco)'], ['pulso', 'Pulso a cada golpe'], ['bombo', 'Flash con el bombo'], ['vumetro', 'Vúmetro'], ['subida', 'Se llena (subida)'], ['ola', 'Ola'], ['centro', 'Ondas desde el centro'], ['alterno', 'Dos colores alternos'], ['respira', 'Respira'], ['arco', 'Arcoíris'], ['chispas', 'Píxeles al azar'], ['estrobo', 'Estrobo'], ['fijo', 'Fijo']], d: 'auto' },
    { k: 'dim', n: 'Brillo', t: 'range', min: 0.05, max: 1.5, step: 0.05, d: 0.45 },
    { k: 'fondo', n: 'Brillo de fondo (apagado)', t: 'range', min: 0, max: 0.3, step: 0.01, d: 0.03 },
    { k: 'vel', n: 'Velocidad', t: 'range', min: 0.25, max: 4, step: 0.25, d: 1 },
    { k: 'dir', n: 'Dirección', t: 'sel', o: [['arriba', 'Hacia arriba / derecha'], ['abajo', 'Hacia abajo / izquierda'], ['centro', 'Desde el centro'], ['vaiven', 'Va y viene']], d: 'arriba' },
    { k: 'tam', n: 'Tamaño de la luz / estela', t: 'range', min: 0.05, max: 1, step: 0.05, d: 0.25 },
    { k: 'pxm', n: 'Píxeles por metro', t: 'range', min: 4, max: 60, step: 2, d: 12 },
    { k: 'fase', n: 'Entre varias barras', t: 'sel', o: [['escalonado', 'Escalonado (en cadena)'], ['unisono', 'Todas a la vez'], ['espejo', 'En espejo'], ['aleatorio', 'Al azar']], d: 'escalonado' },
    { k: 'strobo', n: 'Estrobo en subidas y drops (modo automático)', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], d: 'si' }],
  build(it, ctx) {
    if (it.p.ori === 'techo') { it.p.ori = 'plano'; it.p.montaje = 'techo'; }   // partidas antiguas
    const g = new THREE.Group(), L = it.p.len || 2, W = it.p.ancho || 0.05, T = it.p.grosor || 0.08, ori = it.p.ori || 'vertical', mnt = it.p.montaje || 'suelo';
    const mat = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, b: { value: 0 }, m: { value: 0 }, n: { value: L * 12 }, k: { value: 0.5 }, bg: { value: 0.03 }, tam: { value: 0.25 }, fill: { value: 0 }, dir: { value: 0 }, sd: { value: (it.id || 1) * 0.37 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform vec3 c, c2; uniform float b, m, n, k, bg, tam, fill, dir, sd; varying vec2 vUv;
      float h1(float x){ return fract(sin(x*91.7+sd)*43758.5); }
      vec3 hsv(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0, 0.0, 1.0); }
      void main(){
        float x = vUv.x; if (dir > 1.5) x = abs(x*2.0-1.0); else if (dir > 0.5) x = 1.0 - x;   // 0 sube · 1 baja · 2 desde el centro
        float px = floor(x*n), xp = (px+0.5)/n, on = 0.0; vec3 cc = c; float fb = fract(b);
        if (m < 0.5) { on = step(fract(xp*(1.0/max(0.04,tam*0.5)) - b*0.5), 0.5); }                                  // persecución
        else if (m < 1.5) { float d = fract(b*0.25) - xp; d = d < 0.0 ? d + 1.0 : d; on = exp(-d/max(0.02,tam*0.35)); cc = mix(c2, c, on); }   // cometa
        else if (m < 2.5) { float h = 0.5+0.5*sin(b*0.785), q = (xp-h)/max(0.03,tam*0.4); on = exp(-q*q); }            // barrido
        else if (m < 3.5) { on = pow(1.0-fb, 2.5); }                                                               // pulso al ritmo
        else if (m < 4.5) { on = pow(1.0-fb, 7.0); cc = mix(c, vec3(1.0), on*0.5); }                                 // golpe de bombo
        else if (m < 5.5) { float lv = 0.12 + 0.88*pow(1.0-fb,1.6)*(0.75+0.25*h1(floor(b))); on = step(xp, lv); cc = mix(c, c2, xp); }   // vúmetro
        else if (m < 6.5) { on = step(xp, fill) + step(0.9, h1(px+floor(b*4.0)*7.0))*0.6*step(fill, xp); cc = mix(c, vec3(1.0), step(fill-0.04, xp)*step(xp, fill)); }   // subida
        else if (m < 7.5) { on = 0.12 + 0.88*(0.5+0.5*sin(b*0.4)); }                                                  // respira
        else if (m < 8.5) { on = 1.0; cc = hsv(fract(xp*0.8 - b*0.08)) * max(max(c.r,c.g),c.b); }                    // arcoíris
        else if (m < 9.5) { on = step(0.5, fract(b*2.0)); cc = vec3(1.0); }                                         // estrobo
        else if (m < 10.5) { on = step(0.86, h1(px + floor(b*4.0)*13.0)); }                                          // chispas
        else if (m < 11.5) { float d = abs(xp-0.5)*2.0, q = (d - fract(b*0.5))/max(0.03,tam*0.3); on = exp(-q*q); cc = mix(c, c2, d); }   // ondas desde el centro
        else if (m < 12.5) { on = 0.5+0.5*sin(xp*12.566 - b*1.571); on *= on; }                                       // ola
        else if (m < 13.5) { on = 1.0; cc = mod(px, 2.0) < 1.0 ? c : c2; if (mod(floor(b), 2.0) > 0.5) cc = mod(px, 2.0) < 1.0 ? c2 : c; }   // dos colores alternos
        else on = 1.0;                                                                                              // fijo
        float g = smoothstep(0.0,0.2,fract(vUv.x*n))*smoothstep(1.0,0.8,fract(vUv.x*n));
        gl_FragColor = vec4(cc*(bg + clamp(on,0.0,1.2)*k*1.6)*(0.65+0.35*g), 1.0); }`, fog: false });
    // barra a lo largo de x, luz mirando a +z
    const bar = new THREE.Group();
    mesh(new THREE.BoxGeometry(L, W + 0.02, T), M.dark, bar, 0, 0, 0);
    mesh(new THREE.PlaneGeometry(L, W), mat, bar, 0, 0, T / 2 + 0.003, false);
    if (it.p.doble === 'si') { const b2 = mesh(new THREE.PlaneGeometry(L, W), mat, bar, 0, 0, -T / 2 - 0.003, false); b2.rotation.y = Math.PI; }
    const hold = new THREE.Group(), piv = new THREE.Group(); g.add(hold); hold.add(piv); piv.add(bar); piv.rotation.x = (it.p.ladeo || 0) * DEG;
    const dA = (it.p.diag != null ? it.p.diag : 45) * DEG, dS = Math.abs(Math.sin(dA));
    const Hh = mnt === 'truss' ? 0 : (it.p.h != null ? it.p.h : 1.5);
    if (ori === 'vertical') { bar.rotation.z = Math.PI / 2; bar.position.y = L / 2; }
    else if (ori === 'diagonal') { bar.rotation.z = dA; bar.position.y = dS * L / 2 + W; }
    else if (ori === 'plano') { bar.rotation.x = mnt === 'techo' ? Math.PI / 2 : -Math.PI / 2; bar.position.y = T / 2; }
    else bar.position.y = (W + 0.02) / 2;
    if (mnt === 'techo') {
      const top = ctx.interior ? ctx.ceil : Math.max(Hh + 1, 8), y = Math.min(Hh, top - 0.3 - (ori === 'vertical' ? L : ori === 'diagonal' ? dS * L + W * 2 : W));
      hold.position.y = y; const hb = new THREE.Box3().setFromObject(piv), yTop = y + hb.max.y, gb = new GB();
      for (const x of ori === 'vertical' ? [0] : [-L * 0.4, L * 0.4]) gb.cyl(new V3(x, yTop, 0), new V3(x, top, 0), 0.008, 4);
      mesh(gb.build(), M.dark, g);
    } else if (mnt === 'pared' && typeof Club !== 'undefined' && Club.areaObjs) {
      let best = null, bd = 4;
      for (const [, o] of Club.areaObjs) for (const w of o.segs || []) {
        const ex = w[2] - w[0], ez = w[3] - w[1], l2 = ex * ex + ez * ez || 1, t = clamp(((it.x - w[0]) * ex + (it.z - w[1]) * ez) / l2, 0, 1), px = w[0] + ex * t, pz = w[1] + ez * t, d = Math.hypot(it.x - px, it.z - pz);
        if (d < bd) { bd = d; let nx = -ez, nz = ex; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl; if ((it.x - px) * nx + (it.z - pz) * nz < 0) { nx = -nx; nz = -nz; } best = { px, pz, nx, nz }; }
      }
      if (best) {
        const r = it.rot || 0, dx = best.px + best.nx * (T / 2 + 0.05) - it.x, dz = best.pz + best.nz * (T / 2 + 0.05) - it.z;
        hold.position.set(dx * Math.cos(r) - dz * Math.sin(r), Hh, dx * Math.sin(r) + dz * Math.cos(r));
        hold.rotation.y = Math.atan2(best.nx, best.nz) - r;
      } else hold.position.y = Hh;
    } else if (mnt === 'suelo') hold.position.y = ori === 'horizontal' || ori === 'plano' ? Hh : 0;
    if (mnt === 'suelo' && (ori === 'horizontal' || ori === 'plano') && Hh > 0.3) { const gb = new GB(); for (const x of [-L * 0.4, L * 0.4]) gb.cyl(new V3(x, 0, 0), new V3(x, Hh, 0), 0.02, 6); mesh(gb.build(), M.dark, g); }
    return {
      g, update(S) {
        fixtureColor(it, S, 0, _col); fixtureColor(it, S, 1, _col2);
        const u = mat.uniforms, p = it.p, idx = it.idx || 0; u.c.value.copy(_col); u.c2.value.copy(_col2);
        // desfase entre barras (como los focos): escalonado, unísono, espejo o al azar
        const fa = p.fase || 'escalonado', ph = fa === 'unisono' ? 0 : fa === 'aleatorio' ? fract(Math.sin(idx * 12.9898) * 43758.5) * 4 : idx * 0.25;
        const vel = p.vel || 1, dirMap = { arriba: 0, abajo: 1, centro: 2 };
        let dir = p.dir === 'vaiven' ? (Math.floor(S.beat / 8) % 2) : (dirMap[p.dir] || 0); if (fa === 'espejo' && idx % 2 && dir < 2) dir = 1 - dir;
        u.dir.value = dir; u.tam.value = p.tam != null ? p.tam : 0.25; u.n.value = L * (p.pxm || 12); u.bg.value = p.fondo != null ? p.fondo : 0.03;
        u.fill.value = S.sec === 'build' ? clamp((S.secI + fract(S.beat / 4)) / Math.max(1, S.secN), 0, 1) : 0;
        const MI = { chase: 0, cometa: 1, barrido: 2, pulso: 3, bombo: 4, vumetro: 5, subida: 6, respira: 7, arco: 8, estrobo: 9, chispas: 10, centro: 11, ola: 12, alterno: 13, fijo: 14 };
        let f = p.fxp || 'auto', speed = vel, kk = 1;
        if (f === 'auto') {   // con sentido musical: cada parte del tema tiene su efecto
          const bar = S.bar, ds = p.strobo !== 'no';
          if (!S.party) { f = 'respira'; kk = 0.5; speed = 0.5; }
          else if (S.sec === 'intro') { f = ['barrido', 'respira'][Math.floor(bar / 8) % 2]; kk = 0.55; speed = 0.5; }
          else if (S.sec === 'groove') { f = ['chase', 'ola', 'pulso', 'cometa', 'alterno'][(Math.floor(bar / 8) + (fa === 'unisono' ? 0 : 0)) % 5]; kk = 0.8; }
          else if (S.sec === 'break') { f = 'respira'; kk = 0.35; speed = 0.5; }
          else if (S.sec === 'build') { f = S.secI >= S.secN - 1 && ds ? 'estrobo' : 'subida'; kk = 0.6 + 0.4 * u.fill.value; speed = S.secI >= S.secN - 2 ? 2 : 1; }
          else if (S.sec === 'drop') { const k8 = S.secI % 8; f = S.secI === 0 ? 'bombo' : k8 === 7 && ds ? 'estrobo' : ['bombo', 'cometa', 'centro', 'vumetro'][Math.floor(S.secI / 2) % 4]; kk = 1; speed = f === 'cometa' || f === 'centro' ? 2 : 1; }
          else f = 'chase';
        }
        u.m.value = MI[f] != null ? MI[f] : 0;
        const SY = SYNC(); u.b.value = S.beat * speed * (SY.vel || 1) + (SY.mov === 'unisono' ? 0 : SY.mov === 'cadena' ? (it.x || 0) * 0.08 : ph);
        u.k.value = S.master * (p.dim != null ? p.dim : 0.45) * kk * (SY.dim != null ? SY.dim : 1);
      }, dispose() { mat.dispose(); }
    };
  }
});

/* ---------- movimiento de cosas colgadas (subir, bajar, inclinar, girar) — compartido ---------- */
function hangMove(it, S, dt, st, G) {
  // st: estado { u, sw, spin } · G: { cy (centro en mundo), low (punto más bajo), axisX (inclinar sobre x) }
  const SY = SYNC(), sc = Club.data.trussScene || null; let mov = it.p.mov2 || 'fijo';
  if (sc) mov = sc === 'arriba' || sc === 'abajo' ? 'scene' : sc === 'caos' ? ['ola', 'auto', 'balanceo', 'giro', 'respira'][(it.idx || 0) % 5] : sc;
  const v = (it.p.mvel || 1) * (SY.vel || 1), t = S.t * v, ph = SY.mov === 'unisono' ? 0 : (it.x * 0.13 + it.z * 0.09) + (it.idx || 0) * 0.9;
  let u = 0, tiltT = 0, spinV = 0;
  switch (mov) {
    case 'scene': u = sc === 'abajo' ? 1 : 0; break;
    case 'auto': u = !S.party ? 0 : S.sec === 'break' ? 0.95 : S.sec === 'build' ? 1 - S.secI / 8 : S.sec === 'drop' ? 0.05 + 0.08 * Math.pow(1 - fract(S.beat), 3) : S.sec === 'intro' ? 0.3 : 0.25 + 0.15 * Math.sin(S.beat * Math.PI / 8 + ph); break;
    case 'ola': u = 0.5 + 0.5 * Math.sin(t * 0.7 + ph); break;
    case 'drop': u = S.sec === 'drop' ? 1 : 0; break;
    case 'respira': u = 0.5 + 0.5 * Math.sin(t * 0.25 + ph); break;
    case 'balanceo': u = 0.3; tiltT = Math.sin(t * 0.6 + ph) * 0.3; break;
    case 'giro': u = 0.2; spinV = 0.35 * v; break;
    case 'manual': u = it.p.pos || 0; break;
  }
  const k = Math.min(1, dt * 0.9 * (mov === 'drop' || mov === 'scene' ? 2 : 1) * Math.max(0.5, v));
  st.u += (u - st.u) * k; st.sw += (tiltT - st.sw) * Math.min(1, dt * 2); st.spin += spinV * dt; if (!spinV) st.spin *= Math.max(0, 1 - dt * 0.5);
  const dy = -Math.min(it.p.rec || 3, Math.max(0, G.low - 2.3)) * st.u;
  const r = it.rot || 0, ax = new V3(G.axisX ? 1 : 0, 0, G.axisX ? 0 : 1).applyAxisAngle(AX.y, r);
  st.Mt = st.Mt || new THREE.Matrix4();
  st.Mt.makeTranslation(it.x, G.cy + dy, it.z).multiply(new THREE.Matrix4().makeRotationY(st.spin)).multiply(new THREE.Matrix4().makeRotationAxis(ax, st.sw)).multiply(new THREE.Matrix4().makeTranslation(-it.x, -G.cy, -it.z));
  return dy;
}

/* ---------- Corona de beams 2.0 ---------- */
const RING_PATS = [['auto', 'Automático con la música'], ['corona', 'Corona (abre y cierra)'], ['flor', 'Flor (alternos)'], ['ola', 'Ola alrededor del aro'], ['tornado', 'Tornado (se retuercen)'], ['cruzados', 'Cruzados por el centro'], ['abanico', 'Abanico dentro y fuera'], ['giro', 'Giro rápido'], ['cielo', 'Al cielo'], ['aleatorio', 'Aleatorio'], ['fijo', 'Fijos']];
def('beam_ring', {
  cat: 'luces', name: 'Corona de beams', icon: '👑', w: 4, d: 4, hang: true,
  desc: 'Aro de beams con muchas figuras (corona, flor, tornado, cruzados…). Se puede colgar con motores para que suba, baje, se incline y gire con la música, o ponerlo en un truss.',
  params: [...P_COLOR,
    { k: 'n', n: 'Número de beams', t: 'range', min: 4, max: 24, step: 1, d: 8 },
    { k: 'radio', n: 'Radio del aro (m)', t: 'range', min: 0.8, max: 8, step: 0.1, d: 2 },
    { k: 'tipo', n: 'Tipo de foco', t: 'sel', o: [['beam', 'Beam (haz fino)'], ['spot', 'Spot (medio)'], ['wash', 'Wash (ancho)']], d: 'beam' },
    { k: 'patron', n: 'Figura', t: 'sel', o: RING_PATS, d: 'auto' },
    { k: 'aper', n: 'Apertura máxima', t: 'range', min: 0, max: 1.4, step: 0.05, d: 0.6 },
    { k: 'vel', n: 'Velocidad de las figuras', t: 'range', min: 0.1, max: 3, step: 0.1, d: 1 },
    { k: 'gvel', n: 'Giro del aro (− izquierda · + derecha)', t: 'range', min: -3, max: 3, step: 0.1, d: 0.6 },
    { k: 'fx', n: 'Efecto de intensidad', t: 'sel', o: [['auto', 'Auto'], ['ninguno', 'Ninguno'], ['pulso', 'Pulso'], ['estrobo', 'Estrobo'], ['chase', 'Persecución'], ['respira', 'Respira']], d: 'auto' },
    { k: 'dim', n: 'Brillo', t: 'range', min: 0.1, max: 1.5, step: 0.05, d: 1 },
    { k: 'gobo', n: 'Gobo (dibujo del haz)', t: 'sel', o: GOBOS, d: 'liso' },
    { k: 'prisma', n: 'Prisma (haces por foco)', t: 'sel', o: [['1', '1'], ['3', '3'], ['5', '5']], d: '1' },
    { k: 'haz', n: 'Intensidad del haz en el aire', t: 'range', min: 0.2, max: 2, step: 0.1, d: 1 },
    { k: 'tinc', n: 'Inclinación del aro (°)', t: 'range', min: 0, max: 90, step: 5, d: 0 },
    { k: 'cables', n: 'Colgado con motores y cables', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], d: 'si' },
    { k: 'mov2', n: 'Movimiento del aro', t: 'sel', o: TRUSS_MOV, d: 'fijo' },
    { k: 'rec', n: 'Cuánto baja (m)', t: 'range', min: 0.5, max: 10, step: 0.5, d: 3, show: p => (p.mov2 || 'fijo') !== 'fijo' },
    { k: 'mvel', n: 'Velocidad del movimiento', t: 'range', min: 0.2, max: 3, step: 0.1, d: 1, show: p => (p.mov2 || 'fijo') !== 'fijo' },
    { k: 'pos', n: 'Posición manual (0 arriba · 1 abajo)', t: 'range', min: 0, max: 1, step: 0.05, d: 0, show: p => p.mov2 === 'manual' }],
  build(it, ctx) {
    const g = new THREE.Group(), R = it.p.radio || 2, n = it.p.n || 8, onTruss = it.p.montaje === 'truss';
    const H = mountH(it, ctx, 7) - 0.3; it._w = it._d = Math.ceil(R * 2 + 0.6);
    if (onTruss) rig(g, it, ctx, H + 0.3, 0.6);
    const tilt = new THREE.Group(); tilt.position.y = H; tilt.rotation.x = -(it.p.tinc || 0) * DEG; g.add(tilt);
    const ring = new THREE.Group(); tilt.add(ring);
    mesh(new THREE.TorusGeometry(R, 0.07, 6, 64).rotateX(Math.PI / 2), M.dark, ring);
    const sp = { beam: 0.025, spot: 0.05, wash: 0.12 }[it.p.tipo || 'beam'];
    const heads = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; heads.push(new Head(ring, Math.cos(a) * R, 0, Math.sin(a) * R, { spread: sp, soft: it.p.tipo === 'wash' ? 0.8 : 1.3, hang: false, wash: it.p.tipo === 'wash' })); }
    // motores y cables al techo
    const cables = [], cableGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 4).translate(0, 0.5, 0);
    if (!onTruss && (it.p.cables || 'si') === 'si' && ctx.interior) {
      const mg = new GB(); const inc = (it.p.tinc || 0) * DEG;
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3, x = Math.cos(a) * R, z0 = Math.sin(a) * R, y = H + 0.1 - z0 * Math.sin(inc), z = z0 * Math.cos(inc);
        bx(mg, x, y + 0.2, z, 0.22, 0.32, 0.22); const c = mesh(cableGeo, M.dark, g, x, y + 0.36, z, false); c.userData.top = ctx.ceil; cables.push(c); }
      mesh(mg.build(), M.black, g); for (const c of cables) c.scale.y = Math.max(0.01, ctx.ceil - c.position.y);
    }
    const st = { u: 0, sw: 0, spin: 0 }, mS = new THREE.Matrix4(); let spin = 0;
    return {
      g, update(S, dt) {
        dt = Math.min(0.1, dt || 0.016);
        const SY = SYNC(), v = (it.p.vel || 1) * (SY.vel || 1), b = S.beat * v;
        let pat = it.p.patron || 'auto';
        if (pat === 'auto') pat = !S.party ? 'fijo' : S.sec === 'intro' ? 'ola' : S.sec === 'break' ? 'corona' : S.sec === 'build' ? 'tornado' : S.sec === 'drop' ? ['flor', 'cruzados', 'abanico', 'giro'][Math.floor(S.secI / 4) % 4] : ['corona', 'ola'][Math.floor(S.bar / 8) % 2];
        const ap = it.p.aper != null ? it.p.aper : 0.6, gv = it.p.gvel != null ? it.p.gvel : 0.6;
        spin += dt * 0.4 * gv * (pat === 'giro' ? 4 : S.sec === 'build' && it.p.patron === 'auto' ? 1 + S.secI * 0.3 : 1);
        ring.rotation.y = spin;
        heads.forEach((h, i) => {
          const a = i / n * TAU, base = -a + Math.PI / 2, I = SY.mov === 'unisono' ? 0 : i;
          let pan = base, tl = ap;
          switch (pat) {
            case 'corona': tl = ap * (0.55 + 0.45 * Math.sin(b * Math.PI / 4)); break;
            case 'flor': tl = ap * ((I + Math.floor(b / 2)) % 2 ? 1 : 0.25); break;
            case 'ola': tl = ap * (0.5 + 0.5 * Math.sin(b * Math.PI / 2 - a * 2)); break;
            case 'tornado': pan = base + 0.9 * Math.sin(b * Math.PI / 4); tl = ap * 0.85; break;
            case 'cruzados': pan = base + Math.PI; tl = ap * (0.5 + 0.35 * Math.sin(b * Math.PI / 2)); break;
            case 'abanico': pan = (I % 2) ? base : base + Math.PI; tl = ap * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(b * Math.PI / 2))); break;
            case 'giro': tl = ap * 0.75; break;
            case 'cielo': tl = Math.PI - 0.3 - ap * 0.3 * (0.5 + 0.5 * Math.sin(b * Math.PI / 4 + a)); break;
            case 'aleatorio': pan = base + (noise1(S.t * 0.5 * v + I * 7.1) - 0.5) * 2; tl = ap * noise1(S.t * 0.6 * v + I * 3.3 + 50) * 1.3; break;
            default: tl = ap;
          }
          h.aim(pan, tl); fixtureColor(it, S, i, _col); h.render(_col, fxInten(it, S, i) * 1.2, S, it.p);
        });
        for (const c of cables) c.scale.y = Math.max(0.01, c.userData.top - c.position.y);
        if (onTruss) return;
        const mv = (it.p.mov2 || 'fijo') !== 'fijo' || Club.data.trussScene;
        if (!mv && !g.matrixAutoUpdate && st.u < 0.001) { g.matrixAutoUpdate = true; return; }
        if (!mv && g.matrixAutoUpdate) return;
        const o = Club.items.get(it.id); if (!o || o.R.g !== g) return;
        const dy = hangMove(it, S, dt, st, { cy: o.base + H, low: o.base + H - R * Math.sin((it.p.tinc || 0) * DEG), axisX: true });
        mS.compose(g.position, g.quaternion, g.scale); g.matrixAutoUpdate = false; g.matrix.multiplyMatrices(st.Mt, mS);
        for (const c of cables) c.scale.y = Math.max(0.01, c.userData.top - c.position.y - dy);
      }, dispose() { heads.forEach(h => h.dispose()); }
    };
  }
});
