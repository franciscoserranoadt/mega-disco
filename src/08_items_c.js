/* ===================== Catálogo (3): pistas hundidas, barandillas, más luces, láseres y efectos ===================== */

/* ---------- Barandillas (se usan sueltas y en las pistas) ---------- */
const RAIL_MODELS = [['cristal', 'Cristal con LED'], ['metal', 'Tubo cromado'], ['led', 'Tubo de neón'], ['cuerda', 'Cordón VIP dorado'], ['negro', 'Barrotes negros'], ['madera', 'Madera']];
// segs: [[x0,y0,z0,x1,y1,z1], ...] base de la barandilla; devuelve materiales LED para colorear
function railBuild(g, segs, model, h) {
  g.userData.rails = (g.userData.rails || []).concat(segs.map(s => s.slice()));   // para que la gente no las atraviese
  h = h || 1.05; const leds = [];
  const top = new GB(), post = new GB(), glassV = [];
  for (const s of segs) {
    const a = new V3(s[0], s[1], s[2]), b = new V3(s[3], s[4], s[5]), L = a.distanceTo(b); if (L < 0.05) continue;
    const n = Math.max(1, Math.round(L / 1.2));
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); post.cyl(p, p.clone().setY(p.y + h), model === 'negro' ? 0.025 : model === 'madera' ? 0.05 : 0.03, 6); }
    if (model === 'cristal') glassV.push(a.x, a.y + 0.06, a.z, b.x, b.y + 0.06, b.z, b.x, b.y + h, b.z, a.x, a.y + 0.06, a.z, b.x, b.y + h, b.z, a.x, a.y + h, a.z);
    if (model === 'negro') { const m = Math.max(2, Math.round(L / 0.12)); for (let i = 1; i < m; i++) { const p = a.clone().lerp(b, i / m); post.cyl(p, p.clone().setY(p.y + h), 0.012, 4); } }
    if (model === 'metal') { post.cyl(a.clone().setY(a.y + h * 0.5), b.clone().setY(b.y + h * 0.5), 0.02, 6); }
    if (model === 'madera') post.box(a.clone().add(b).multiplyScalar(0.5).setY((a.y + b.y) / 2 + h * 0.5), b.clone().sub(a).normalize(), AX.y, new V3().crossVectors(b.clone().sub(a).normalize(), AX.y), L, 0.08, 0.04);
    if (model === 'cuerda') { const pts = []; for (let i = 0; i <= 12; i++) { const p = a.clone().lerp(b, i / 12); p.y += h * 0.85 - Math.sin(i / 12 * Math.PI) * 0.18; pts.push(p); } leds.push(neonTube(g, pts, 0.025, 0x8a0a1a, 0.5).material); }
    else top.cyl(a.clone().setY(a.y + h), b.clone().setY(b.y + h), model === 'led' ? 0.045 : 0.03, 6);
  }
  mesh(post.build(), model === 'madera' ? M.wood : model === 'negro' ? M.black : model === 'cuerda' ? M.gold : M.chrome, g);
  if (model === 'cristal' || model === 'led') { const lm = glowMat(0xffffff, 2.5); mesh(top.build(), lm, g, 0, 0, 0, false); leds.push(lm); }
  else if (model !== 'cuerda') mesh(top.build(), model === 'madera' ? M.wood : model === 'negro' ? M.black : M.chrome, g);
  if (glassV.length) { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glassV, 3)); gg.computeVertexNormals(); mesh(gg, std(0x88aacc, 0.05, 0.2, { transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), g, 0, 0, 0, false); }
  return leds;
}
// huecos automáticos: corta los tramos de barandilla que pasan por encima de una escalera
function stairCut(it, segs) {
  if (typeof Club === 'undefined' || !Club.data || !Club.data.items) return segs;
  const S = Club.data.items.filter(q => q.type === 'stage_steps' && q !== it);
  if (!S.length) return segs;
  const r = it.rot || 0, c = Math.cos(r), s = Math.sin(r);
  const inStair = (lx, lz) => { const wx = it.x + lx * c + lz * s, wz = it.z - lx * s + lz * c; for (const q of S) { const [a, b] = Club.toLocal(q, wx, wz), w = q._w || (q.p.ancho || 1.6), d = q._d || 3; if (Math.abs(a) < w / 2 - 0.08 && Math.abs(b) < d / 2 + 0.45) return true; } return false; };
  const out = [];
  for (const g of segs) {
    const L = Math.hypot(g[3] - g[0], g[5] - g[2]), n = Math.max(2, Math.ceil(L / 0.08)), P = t => [lerp(g[0], g[3], t), lerp(g[1], g[4], t), lerp(g[2], g[5], t)];
    let st = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = P(t), inside = inStair(p[0], p[2]);
      if (!inside && st == null) st = t;
      if (st != null && (inside || i === n)) { const e = inside ? Math.max(st, (i - 1) / n) : t; if ((e - st) * L > 0.15) out.push([...P(st), ...P(e)]); st = null; }
    }
  }
  return out;
}
function railColor(leds, it, S, model) { if (!leds.length || model === 'cuerda') return; fixtureColor(it, S, 0, _col); for (const m of leds) m.color.copy(_col).multiplyScalar(2.2 * S.master); }
function railSegs(it) {
  const L = it.p.len || 4, F = it.p.fondo || 3, f = it.p.forma || 'recta';
  const z0 = f === 'recta' ? 0 : F / 2, dn = f === 'recta' ? (it.p.desn || 0) : 0, segs = [[-L / 2, 0, z0, L / 2, dn, z0]];
  if (f !== 'recta') segs.push([-L / 2, 0, z0, -L / 2, 0, -F / 2]);
  if (f === 'u' || f === 'caja') segs.push([L / 2, 0, z0, L / 2, 0, -F / 2]);
  if (f === 'caja') segs.push([-L / 2, 0, -F / 2, L / 2, 0, -F / 2]);
  return segs;
}
// extremos sueltos de una barandilla en el mundo: [{seg, end(3|0), p:[x,z], q:[x,z] (el otro extremo del tramo)}]
function railEnds(it) {
  const segs = railSegs(it), r = it.rot || 0, c = Math.cos(r), s = Math.sin(r), W = (x, z) => [it.x + x * c + z * s, it.z - x * s + z * c];
  const key = (x, z) => x.toFixed(2) + ',' + z.toFixed(2), cnt = new Map();
  for (const g of segs) for (const k of [key(g[0], g[2]), key(g[3], g[5])]) cnt.set(k, (cnt.get(k) || 0) + 1);
  const out = [];
  segs.forEach((g, i) => { if (cnt.get(key(g[3], g[5])) === 1) out.push({ i, e: 3, p: W(g[3], g[5]), q: W(g[0], g[2]) }); if (cnt.get(key(g[0], g[2])) === 1) out.push({ i, e: 0, p: W(g[0], g[2]), q: W(g[3], g[5]) }); });
  return out;
}
// une las esquinas: si el extremo de otra barandilla está cerca, las dos se alargan hasta cruzarse
function railJoin(it, segs) {
  if (typeof Club === 'undefined' || !Club.data || !Club.data.items) return;
  const mine0 = railEnds(it), done = new Set();
  // un extremo cerca de una pared se alarga hasta tocarla (sin huecos por los que colarse)
  const walls = []; if (Club.areaObjs) for (const [, o] of Club.areaObjs) if (o.segs) walls.push(...o.segs);
  // también cuentan las demás barandillas (uniones en T)
  for (const q of Club.data.items) if (q.type === 'railing' && q !== it && Math.hypot(q.x - it.x, q.z - it.z) < (q.p.len || 4) + (it.p.len || 4) + 8) {
    const r = q.rot || 0, c = Math.cos(r), s = Math.sin(r), W = (x, z) => [q.x + x * c + z * s, q.z - x * s + z * c];
    for (const g of railSegs(q)) { const a = W(g[0], g[2]), b = W(g[3], g[5]); walls.push([a[0], a[1], b[0], b[1]]); }
  }
  const toWall = m => {
    const dx = m.p[0] - m.q[0], dz = m.p[1] - m.q[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; let best = 1.6;
    for (const w of walls) { const ex = w[2] - w[0], ez = w[3] - w[1], den = ux * ez - uz * ex; if (Math.abs(den) < 1e-4) continue; const t = ((w[0] - m.p[0]) * ez - (w[1] - m.p[1]) * ex) / den, u = ((w[0] - m.p[0]) * uz - (w[1] - m.p[1]) * ux) / den; if (t > -0.3 && t < best && u >= -0.02 && u <= 1.02) best = t; }
    // o hasta el borde de una pista hundida que tenga delante
    const y0 = Club.groundAt(m.p[0], m.p[1]);
    for (let t = 0.1; t < Math.min(best, 1.6); t += 0.1) if (Club.groundAt(m.p[0] + ux * t, m.p[1] + uz * t) < y0 - 0.05) { best = Math.max(0, t - 0.08); break; }
    return best < 1.6 && best > 0.02 ? [m.p[0] + ux * best, m.p[1] + uz * best] : null;
  };
  const setEnd = (m, P) => { const [lx, lz] = Club.toLocal(it, P[0], P[1]), g = segs[m.i]; g[m.e] = lx; g[m.e + 2] = lz; };
  const others = Club.data.items.filter(q => q.type === 'railing' && q !== it && Math.hypot(q.x - it.x, q.z - it.z) < (q.p.len || 4) / 2 + (it.p.len || 4) / 2 + Math.max(q.p.fondo || 3, it.p.fondo || 3) + 1.5);
  const mine = others.length ? mine0 : [];
  for (const m of mine) {
    let best = null, bd = 0.9;
    for (const q of others) for (const o of railEnds(q)) {
      const dE = Math.hypot(m.p[0] - o.p[0], m.p[1] - o.p[1]); if (dE > 1.2) continue;
      const ax = m.p[0] - m.q[0], az = m.p[1] - m.q[1], bx2 = o.p[0] - o.q[0], bz = o.p[1] - o.q[1], cr = ax * bz - az * bx2;
      let I;
      if (Math.abs(cr) < 1e-3 * Math.hypot(ax, az) * Math.hypot(bx2, bz)) { if (dE > 0.8) continue; I = [(m.p[0] + o.p[0]) / 2, (m.p[1] + o.p[1]) / 2]; }   // en línea: se juntan a mitad
      else { const t = ((o.q[0] - m.q[0]) * bz - (o.q[1] - m.q[1]) * bx2) / cr; I = [m.q[0] + ax * t, m.q[1] + az * t]; }
      const d1 = Math.hypot(I[0] - m.p[0], I[1] - m.p[1]), d2 = Math.hypot(I[0] - o.p[0], I[1] - o.p[1]);
      if (Math.max(d1, d2) < bd) { bd = Math.max(d1, d2); best = I; }
    }
    if (best) { setEnd(m, best); done.add(m.i + ':' + m.e); }
  }
  for (const m of mine0) if (!done.has(m.i + ':' + m.e)) { const P = toWall(m); if (P) setEnd(m, P); }
}
def('railing', {
  cat: 'estructura', name: 'Barandilla', icon: '🚧', w: 4, d: 1, desc: 'Barandilla para bordes de pistas hundidas, escenarios, tarimas o para separar zonas. Ponla justo encima del borde: se queda en el nivel de arriba. Si acercas el extremo de otra barandilla, las esquinas se unen solas. La gente no la atraviesa.',
  params: [{ k: 'modelo', n: 'Modelo', t: 'sel', o: RAIL_MODELS, d: 'cristal' }, { k: 'len', n: 'Largo', t: 'range', min: 0.3, max: 30, step: 0.1, d: 4 }, { k: 'desn', n: 'Inclinación (sube de un extremo a otro, para ponerla junto a una escalera)', t: 'range', min: -5, max: 5, step: 0.05, d: 0, show: p => !p.forma || p.forma === 'recta' }, { k: 'nivel', n: 'En un borde, ponerla', t: 'sel', o: [['arriba', 'En el nivel de arriba'], ['abajo', 'En el nivel de abajo']], d: 'arriba' }, { k: 'hueco', n: 'Hueco automático en las escaleras', t: 'sel', o: [['si', 'Sí, se abre sola'], ['no', 'No, continua']], d: 'si' }, { k: 'alto', n: 'Altura', t: 'range', min: 0.6, max: 1.6, step: 0.05, d: 1.05 }, { k: 'forma', n: 'Forma', t: 'sel', o: [['recta', 'Recta'], ['l', 'En L (esquina)'], ['u', 'En U'], ['caja', 'Cerrada (4 lados)']], d: 'recta' }, { k: 'fondo', n: 'Fondo (L, U y cerrada)', t: 'range', min: 0.5, max: 20, step: 0.5, d: 3, show: p => p.forma && p.forma !== 'recta' }, ...P_COLOR],
  edge: true,
  build(it) {
    const g = new THREE.Group(), L = it.p.len || 4, F = it.p.fondo || 3, f = it.p.forma || 'recta'; it._w = L; it._d = f === 'recta' ? 1 : F;
    let segs = railSegs(it);
    railJoin(it, segs);
    if ((it.p.hueco || 'si') === 'si') segs = stairCut(it, segs);
    // la gente no la atraviesa
    const blocks = segs.map(s => [Math.min(s[0], s[3]) - 0.05, Math.min(s[2], s[5]) - 0.05, Math.max(s[0], s[3]) + 0.05, Math.max(s[2], s[5]) + 0.05]);
    const leds = railBuild(g, segs, it.p.modelo || 'cristal', it.p.alto || 1.05);
    return { g, railCut: (it.p.hueco || 'si') === 'si', railBlocks: blocks, update(S) { railColor(leds, it, S, it.p.modelo); } };
  }
});

const STEP_MODELS = [['moderna', 'Moderna negra con LED'], ['cristal', 'Cristal iluminado'], ['ledpanel', 'Peldaños LED animados'], ['flotante', 'Peldaños flotantes de metal'], ['marmol', 'Mármol blanco'], ['madera', 'Madera'], ['alfombra', 'Alfombra roja VIP'], ['hormigon', 'Hormigón industrial'], ['suelo', 'Igual que el suelo de la sala']];
def('stage_steps', {
  cat: 'escenario', name: 'Escalera', icon: '🪜', w: 1.5, d: 3, block: true, autoH: true,
  desc: 'Para subir a escenarios, tarimas, pasarelas o bajar a una pista hundida. Arrástrala pegada al borde: se gira sola hacia el desnivel y calcula la altura justa.',
  params: [{ k: 'modelo', n: 'Modelo', t: 'sel', o: STEP_MODELS, d: 'moderna' }, { k: 'ancho', n: 'Ancho', t: 'range', min: 0.8, max: 12, step: 0.1, d: 1.6 }, { k: 'alto', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 5, step: 0.1, d: 0 },
    { k: 'bar', n: 'Barandilla', t: 'sel', o: [['ninguna', 'Sin barandilla'], ...RAIL_MODELS], d: 'metal' }, { k: 'blargo', n: 'Largo de la barandilla (%)', t: 'range', min: 10, max: 100, step: 5, d: 100, show: p => p.bar !== 'ninguna' }, { k: 'barriba', n: 'Barandilla: prolongar arriba (m)', t: 'range', min: 0, max: 4, step: 0.1, d: 0, show: p => p.bar !== 'ninguna' }, { k: 'babajo', n: 'Barandilla: prolongar abajo (m)', t: 'range', min: 0, max: 4, step: 0.1, d: 0, show: p => p.bar !== 'ninguna' }, { k: 'blado', n: 'Barandilla en', t: 'sel', o: [['ambos', 'Los dos lados'], ['izq', 'Solo izquierda'], ['der', 'Solo derecha']], d: 'ambos', show: p => p.bar !== 'ninguna' }, { k: 'lados', n: 'Laterales', t: 'sel', o: [['cerrados', 'Cerrados (macizos)'], ['abiertos', 'Abiertos']], d: 'cerrados' }, { k: 'orient', n: 'Orientación', t: 'sel', o: [['auto', 'Automática (busca el desnivel)'], ['fija', 'Como yo la gire']], d: 'auto' }, ...P_COLOR],
  build(it, ctx) {
    const base = ctx.base || 0;
    // buscar el desnivel más cercano (en las 4 direcciones si es automática)
    const probe = (rot) => { for (let d = 0.3; d < 7; d += 0.2) { const h = Club.baseAt(it.x - d * Math.sin(rot), it.z - d * Math.cos(rot), it) - base; if (Math.abs(h) > 0.05) return { d, h }; } return null; };
    let H = it.p.alto || 0;
    if ((it.p.orient || 'auto') === 'auto') {
      let best = null; for (let k = 0; k < 4; k++) { const r = (it.rot || 0) + k * Math.PI / 2, p = probe(r); if (p && p.h > 0 && (!best || p.d < best.d)) best = { r, d: p.d, h: p.h }; }
      if (best) { it.rot = ((best.r % TAU) + TAU) % TAU; if (!H) H = best.h; }
    }
    if (!H) { const p = probe(it.rot || 0); H = p && p.h > 0 ? p.h : 1; }
    const Wd = it.p.ancho || 1.6, n = Math.max(2, Math.round(H / 0.18)), L = n * 0.3; it._w = Wd; it._d = L;
    const mod = it.p.modelo || 'moderna', g = new THREE.Group();
    // material de los peldaños
    let mat, led = null;
    const area = ctx.area;
    if (mod === 'suelo' && area) { mat = Club.floorMat(area); if (mat.isShaderMaterial) { led = mat; } }
    else if (mod === 'cristal') mat = std(0x9ad8ff, 0.05, 0.2, { transparent: true, opacity: 0.55, emissive: 0x2060ff, emissiveIntensity: 0.6 });
    else if (mod === 'ledpanel') { led = ledFloorMat(1); mat = led; }
    else if (mod === 'marmol') mat = std(0xffffff, 0.15, 0, { map: Tex.get('stone') });
    else if (mod === 'madera') mat = M.wood;
    else if (mod === 'alfombra') mat = std(0x8a0a1a, 0.95, 0);
    else if (mod === 'hormigon') mat = M.concrete;
    else if (mod === 'flotante') mat = std(0x30333a, 0.3, 0.9);
    else mat = std(0x0c0c0f, 0.25, 0.4);
    const st = new GB(), floating = mod === 'flotante' || mod === 'cristal';
    for (let i = 0; i < n; i++) {
      const h = H * (i + 1) / n, z = L / 2 - (i + 0.5) * L / n;
      if (floating) bx(st, 0, h - 0.04, z, Wd, 0.08, L / n - 0.02);
      else bx(st, 0, it.p.lados === 'abiertos' ? h - 0.09 : h / 2, z, Wd, it.p.lados === 'abiertos' ? 0.18 : h, L / n);
    }
    const sm = mesh(st.build(), mat, g);
    if (led) { const P = sm.geometry.attributes.position, uv = sm.geometry.attributes.uv; for (let k = 0; k < P.count; k++) uv.setXY(k, P.getX(k) * 2 + 10, P.getZ(k) * 3.3 + 10); }
    if (floating || it.p.lados === 'abiertos') { // zancas
      const zc = new GB(); for (const x of floating ? [0] : [-Wd / 2 + 0.05, Wd / 2 - 0.05]) zc.box(new V3(x, H / 2 - 0.12, 0), AX.x, new V3(0, L, H).normalize(), new V3(0, -H, L).normalize(), floating ? 0.25 : 0.1, 0.22, Math.hypot(L, H));
      mesh(zc.build(), M.dark, g);
    }
    // luz en el borde de cada peldaño
    const ln = glowMat(0xffffff, 1.5), lg = new GB();
    if (mod !== 'madera' && mod !== 'hormigon') for (let i = 0; i < n; i++) { const h = H * (i + 1) / n; lg.box(new V3(0, h + 0.005, L / 2 - i * L / n - 0.02), AX.x, AX.y, AX.z, Wd * (mod === 'alfombra' ? 0.98 : 1), 0.012, 0.03); }
    mesh(lg.build(), ln, g, 0, 0, 0, false);
    if (mod === 'alfombra') { const gb = new GB(); for (let i = 0; i < n; i++) { const h = H * (i + 1) / n; bx(gb, -Wd / 2 + 0.06, h + 0.01, L / 2 - (i + 0.5) * L / n, 0.04, 0.02, L / n); bx(gb, Wd / 2 - 0.06, h + 0.01, L / 2 - (i + 0.5) * L / n, 0.04, 0.02, L / n); } mesh(gb.build(), M.gold, g); }
    if (it.p.bar === 'si') it.p.bar = 'metal'; if (it.p.bar === 'no') it.p.bar = 'ninguna';
    let leds = [];
    if ((it.p.bar || 'metal') !== 'ninguna') {
      const fr = (it.p.blargo || 100) / 100, up = it.p.barriba || 0, dw = it.p.babajo || 0, segs = [], bl = it.p.blado || 'ambos';
      for (const x of bl === 'izq' ? [-1] : bl === 'der' ? [1] : [-1, 1]) {
        const X = x * (Wd / 2 - 0.05), zs = L / 2 - L * (1 - fr);   // empieza más arriba si se acorta
        if (dw > 0 && fr >= 0.999) segs.push([X, 0, L / 2 + dw, X, 0, L / 2]);
        segs.push([X, H * (1 - fr), zs, X, H, -L / 2]);
        if (up > 0) segs.push([X, H, -L / 2, X, H, -L / 2 - up]);
      }
      leds = railBuild(g, segs, it.p.bar || 'metal', 0.95);
    }
    return {
      g, stepH: H, stepL: L, surf(lx, lz) { return Math.abs(lx) < Wd / 2 && Math.abs(lz) <= L / 2 ? H * Math.min(1, Math.ceil((L / 2 - lz) / (L / n)) / n) : null; },
      update(S) { fixtureColor(it, S, 0, _col); ln.color.copy(_col).multiplyScalar(1.4 * S.master); if (led && led.uniforms) ledFloorUpd(led, S); railColor(leds, it, S, it.p.bar); }
    };
  }
});

/* ---------- Pistas hundidas (como una piscina, con varios niveles hacia abajo) ---------- */
def('pit', {
  cat: 'escenario', name: 'Pista hundida', icon: '🕳️', w: 12, d: 10, block: true, pit: true,
  desc: 'Pista de baile metida en el suelo, con uno o varios niveles hacia abajo. Puedes elegir el modelo, la profundidad, escaleras y barandilla. Lo que coloques dentro se pone en el fondo.',
  params: [
    { k: 'modelo', n: 'Modelo', t: 'sel', o: [['escalonada', 'Escalonada (como una piscina)'], ['redonda', 'Redonda tipo anfiteatro'], ['gradas', 'En gradas hacia un lado'], ['simple', 'Un solo nivel']], d: 'escalonada' },
    { k: 'ancho', n: 'Largo (o diámetro)', t: 'range', min: 4, max: 60, step: 0.5, d: 12 }, { k: 'fondo', n: 'Ancho', t: 'range', min: 4, max: 60, step: 0.5, d: 10, show: p => p.modelo !== 'redonda' },
    { k: 'niv', n: 'Niveles hacia abajo', t: 'range', min: 1, max: 6, step: 1, d: 3, show: p => p.modelo !== 'simple' }, { k: 'prof', n: 'Bajada de cada nivel', t: 'range', min: 0.2, max: 2, step: 0.05, d: 0.5 },
    { k: 'terr', n: 'Ancho de cada escalón', t: 'range', min: 0.8, max: 6, step: 0.1, d: 1.6, show: p => p.modelo !== 'simple' },
    { k: 'suelo', n: 'Suelo', t: 'sel', o: [['led', 'Pista LED'], ['cristal', 'Negro brillo'], ['madera', 'Madera'], ['marmol', 'Mármol negro']], d: 'led' },
    { k: 'esc', n: 'Escaleras', t: 'sel', o: [['una', 'Una (delante)'], ['dos', 'Dos (delante y detrás)'], ['cuatro', 'Cuatro (los 4 lados)'], ['ninguna', 'Ninguna (pongo yo las mías)']], d: 'una' },
    { k: 'barand', n: 'Barandilla en el borde', t: 'sel', o: [['ninguna', 'Sin barandilla'], ...RAIL_MODELS], d: 'cristal' },
    { k: 'aforo', n: 'Público dentro (%)', t: 'range', min: 0, max: 100, step: 5, d: 80 }, ...P_COLOR
  ],
  build(it, ctx) {
    const mod = it.p.modelo || 'escalonada', round = mod === 'redonda', grad = mod === 'gradas';
    let W = it.p.ancho || 12, D = round ? W : (it.p.fondo || 10);
    let n = mod === 'simple' ? 1 : (it.p.niv || 3);
    const dz = it.p.prof || 0.5, ns = Math.max(2, Math.ceil(dz / 0.19)), Ls = ns * 0.28;
    let t = Math.max(it.p.terr || 1.6, Ls + 0.3);
    const half = Math.min(W, D) / 2;
    if (!grad) while (n > 1 && half - (n - 1) * t < 1.2) n--; else while (n > 1 && D - n * t < 1) n--;
    it._w = W; it._d = D;
    const hx = i => W / 2 - i * t, hz = i => D / 2 - i * t, rr = i => W / 2 - i * t;
    const g = new THREE.Group();
    // suelos de cada nivel
    let fm; const sl = it.p.suelo || 'led';
    if (sl === 'led') fm = ledFloorMat(1); else if (sl === 'madera') fm = std(0xffffff, 0.5, 0, { map: (() => { const tx = Tex.get('wood').clone(); tx.needsUpdate = true; tx.repeat.set(0.2, 0.2); return tx; })() }); else if (sl === 'marmol') fm = std(0xffffff, 0.12, 0.1, { map: (() => { const tx = Tex.get('marble').clone(); tx.needsUpdate = true; tx.repeat.set(1 / 6, 1 / 6); return tx; })() }); else fm = std(0x050507, 0.05, 0.6);
    const circ = (r, seg) => { const p = []; for (let k = 0; k < (seg || 56); k++) { const a = k / (seg || 56) * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
    const rectP = (x, z) => [[-x, -z], [x, -z], [x, z], [-x, z]];
    const floorAt = (geo, y) => { const m = mesh(geo, fm, g, 0, y, 0, false); m.receiveShadow = true; };
    const wall = new GB(), led = new GB();
    for (let i = 0; i < n; i++) {
      const y = -(i + 1) * dz, last = i === n - 1;
      if (round) {
        const r0 = rr(i), r1 = rr(i + 1);
        const sh = new THREE.Shape(circ(r0).map(p => new THREE.Vector2(p[0], -p[1]))); if (!last) sh.holes.push(new THREE.Path(circ(r1).map(p => new THREE.Vector2(p[0], -p[1]))));
        const geo = new THREE.ShapeGeometry(sh, 2); geo.rotateX(-Math.PI / 2); { const P = geo.attributes.position, uv = geo.attributes.uv; for (let k = 0; k < P.count; k++) uv.setXY(k, P.getX(k) + W / 2, P.getZ(k) + D / 2); }
        floorAt(geo, y);
        const cyl = new THREE.CylinderGeometry(r0 + 0.05, r0 + 0.05, dz, 64, 1, true); cyl.translate(0, -i * dz - dz / 2, 0); wall.geo(cyl);
        const tor = new THREE.TorusGeometry(r0, 0.025, 4, 80).rotateX(Math.PI / 2).translate(0, -i * dz - 0.04, 0); led.geo(tor);
      } else if (grad) {
        const zA = D / 2 - i * t, zB = last ? -D / 2 : D / 2 - (i + 1) * t;
        floorAt(floorGeo(-W / 2, zB, W / 2, zA, [], true).translate(0, 0, 0), y);
        bx(wall, 0, -i * dz - dz / 2, zA + 0.05, W, dz, 0.1); led.box(new V3(0, -i * dz - 0.04, zA - 0.01), AX.x, AX.y, AX.z, W, 0.04, 0.03);
        for (const sx of [-1, 1]) bx(wall, sx * (W / 2 + 0.05), -(i + 1) * dz / 2, (zA + zB) / 2, 0.1, (i + 1) * dz, zA - zB);
        if (last) bx(wall, 0, -(i + 1) * dz / 2, -D / 2 - 0.05, W, (i + 1) * dz, 0.1);
      } else {
        const X = hx(i), Z = hz(i);
        floorAt(floorGeo(-X, -Z, X, Z, last ? [] : [rectP(hx(i + 1), hz(i + 1))], true), y);
        for (const [cx, cz, sx, sz] of [[0, Z + 0.05, 2 * X + 0.2, 0.1], [0, -Z - 0.05, 2 * X + 0.2, 0.1], [X + 0.05, 0, 0.1, 2 * Z], [-X - 0.05, 0, 0.1, 2 * Z]]) bx(wall, cx, -i * dz - dz / 2, cz, sx, dz, sz);
        for (const [cx, cz, sx, sz] of [[0, Z - 0.01, 2 * X, 0.03], [0, -Z + 0.01, 2 * X, 0.03], [X - 0.01, 0, 0.03, 2 * Z], [-X + 0.01, 0, 0.03, 2 * Z]]) led.box(new V3(cx, -i * dz - 0.04, cz), AX.x, AX.y, AX.z, sx, 0.04, sz);
      }
    }
    // la LED del suelo usa uv en metros
    if (sl === 'led') g.traverse(m => { if (m.isMesh && m.material === fm) { const P = m.geometry.attributes.position, uv = m.geometry.attributes.uv; for (let k = 0; k < P.count; k++) uv.setXY(k, P.getX(k) + W / 2, P.getZ(k) + D / 2); } });
    mesh(wall.build(), std(0x0b0b0e, 0.18, 0.4, { side: THREE.DoubleSide }), g, 0, 0, 0, false);
    const lm = glowMat(0xffffff, 3); mesh(led.build(), lm, g, 0, 0, 0, false);
    // remate del borde a pie de calle
    const rim = new GB();
    if (round) rim.geo(new THREE.TorusGeometry(W / 2 + 0.12, 0.12, 4, 72).rotateX(Math.PI / 2).scale(1, 0.25, 1));
    else for (const [cx, cz, sx, sz] of [[0, D / 2 + 0.15, W + 0.6, 0.3], [0, -D / 2 - 0.15, W + 0.6, 0.3], [W / 2 + 0.15, 0, 0.3, D], [-W / 2 - 0.15, 0, 0.3, D]]) bx(rim, cx, 0.02, cz, sx, 0.05, sz);
    mesh(rim.build(), std(0x1a1a20, 0.3, 0.5), g, 0, 0, 0, false);
    // escaleras para bajar (cortan los escalones)
    const ex = it.p.esc || 'una', sides = ex === 'ninguna' ? [] : ex === 'una' ? [0] : ex === 'dos' ? [0, 1] : [0, 1, 2, 3];
    if (grad) sides.splice(0, sides.length, ...(ex === 'ninguna' ? [] : [0]));
    const SW = 1.6, st = new GB();
    const sideXf = (sd, u, v) => { // (u a lo largo del borde, v hacia dentro) -> (x,z) local
      const ext = sd < 2 ? D / 2 : W / 2;
      if (sd === 0) return [u, ext - v]; if (sd === 1) return [-u, -ext + v]; if (sd === 2) return [ext - v, -u]; return [-ext + v, u];
    };
    const stairLevels = grad ? n : n;
    for (const sd of sides) {
      for (let i = 0; i < stairLevels; i++) {
        const v0 = i * t;
        for (let k = 0; k < ns; k++) {
          const v = v0 + (k + 0.5) * Ls / ns, hTop = -i * dz - dz * (k + 1) / ns, yb = -(i + 1) * dz;
          const [x, z] = sideXf(sd, 0, v), along = sd < 2;
          bx(st, x, (hTop + yb) / 2, z, along ? SW : Ls / ns, hTop - yb + 0.001, along ? Ls / ns : SW);
        }
      }
    }
    if (sides.length) mesh(st.build(), std(0x111114, 0.3, 0.3), g);
    // barandilla en el borde (con hueco en las escaleras)
    let leds = []; const bm = it.p.barand || 'cristal';
    if (bm !== 'ninguna') {
      const segs = [];
      if (round) { const N = 40, gap = SW / 2 + 0.2; for (let k = 0; k < N; k++) { const a0 = k / N * TAU, a1 = (k + 1) / N * TAU, R = W / 2 + 0.12; const x0 = Math.sin(a0) * R, z0 = Math.cos(a0) * R, x1 = Math.sin(a1) * R, z1 = Math.cos(a1) * R; const mid = [(x0 + x1) / 2, (z0 + z1) / 2]; let skip = false; for (const sd of sides) { const ax = sd === 0 ? [0, 1] : sd === 1 ? [0, -1] : sd === 2 ? [1, 0] : [-1, 0]; if (mid[0] * ax[0] + mid[1] * ax[1] > 0 && Math.abs(mid[0] * ax[1] - mid[1] * ax[0]) < gap) skip = true; } if (!skip) segs.push([x0, 0, z0, x1, 0, z1]); } }
      else {
        const X = W / 2 + 0.12, Z = D / 2 + 0.12, gap = SW / 2 + 0.15;
        const edge = (sd, a, b, fixed) => { const has = sides.includes(sd); const add = (p, q) => { if (q - p < 0.1) return; if (sd < 2) segs.push([p, 0, fixed, q, 0, fixed]); else segs.push([fixed, 0, p, fixed, 0, q]); }; if (has) { add(a, -gap); add(gap, b); } else add(a, b); };
        edge(0, -X, X, Z); edge(1, -X, X, -Z); edge(2, -Z, Z, X); edge(3, -Z, Z, -X);
      }
      leds = railBuild(g, stairCut(it, segs), bm, 1.05);
    }
    // altura del suelo en cada punto (incluye las escaleras)
    const levelAt = (lx, lz) => {
      if (round) { const r = Math.hypot(lx, lz); if (r > W / 2) return null; let i = 0; while (i < n - 1 && r < rr(i + 1)) i++; return -(i + 1) * dz; }
      if (Math.abs(lx) > W / 2 || Math.abs(lz) > D / 2) return null;
      if (grad) { const i = Math.min(n - 1, Math.floor((D / 2 - lz) / t)); return -(i + 1) * dz; }
      let i = 0; while (i < n - 1 && Math.abs(lx) < hx(i + 1) && Math.abs(lz) < hz(i + 1)) i++; return -(i + 1) * dz;
    };
    const pitSurf = (lx, lz) => {
      const base = levelAt(lx, lz); if (base == null) return null;
      for (const sd of sides) {
        let u, v; const ext = sd < 2 ? D / 2 : W / 2;
        if (sd === 0) { u = lx; v = ext - lz; } else if (sd === 1) { u = -lx; v = lz + ext; } else if (sd === 2) { u = -lz; v = ext - lx; } else { u = lz; v = lx + ext; }
        if (round) v = W / 2 - (sd < 2 ? Math.abs(lz) : Math.abs(lx));
        if (Math.abs(u) > SW / 2) continue;
        const i = Math.floor(v / t), k = (v - i * t) / Ls;
        if (i >= 0 && i < n && k >= 0 && k < 1) return Math.max(base, -i * dz - dz * Math.ceil(k * ns) / ns);
      }
      return base;
    };
    const hole = round ? circ(W / 2 + 0.02, 48) : rectP(W / 2 + 0.02, D / 2 + 0.02);
    // caminos para que la gente baje por la escalera a cada nivel
    const levels = [];
    if (sides.length) for (const sd of sides) {
      const ext = sd < 2 ? D / 2 : W / 2, P = (u, v, y) => { const [x, z] = sideXf(sd, u, round ? v : v); return { x, y, z }; };
      const chain = [P(0, -1.2, 0), P(0, 0.05, 0)];
      for (let j = 0; j < n; j++) {
        chain.push(P(0, j * t + 0.08, -j * dz), P(0, j * t + Ls + 0.12, -(j + 1) * dz));
        const y = -(j + 1) * dz, last = j === n - 1, up = chain.map(p => Object.assign({}, p));
        const sample = (r) => {
          for (let k = 0; k < 25; k++) {
            let x, z;
            if (last) { x = (r() - 0.5) * W; z = (r() - 0.5) * D; }
            else { const v0 = j * t + Ls + 0.3, v1 = Math.max(v0, (j + 1) * t - 0.35), v = v0 + r() * (v1 - v0), U = (grad ? W / 2 : sd < 2 ? hx(j) : hz(j)) - 0.8, u = (r() - 0.5) * 2 * Math.max(0.3, round ? Math.min(U, 2) : U); [x, z] = sideXf(sd, u, v); }
            const s = pitSurf(x, z); if (s != null && Math.abs(s - y) < 0.01) return [x, y, z];
          }
          return null;
        };
        levels.push({ y, up, sampleLocal: sample });
      }
    }
    return { railCut: true,
      g, pitSurf, surf: pitSurf, hole, levels,
      crowd: [{ area: round ? Math.PI * W * W / 4 : W * D, k: (it.p.aforo != null ? it.p.aforo : 80) / 100 * 0.9, yawTo: [0, 0], sample(r) { for (let t = 0; t < 6; t++) { const x = (r() - 0.5) * (W - 0.8), z = (r() - 0.5) * (D - 0.8); const lv = levelAt(x, z); if (lv == null) continue; const s = pitSurf(x, z); if (Math.abs(s - lv) > 0.01) continue; if (lv < -(n - 0.5) * dz || r() < 0.22) return [x, lv, z]; } return null; } }],   // casi todos en el nivel más bajo
      update(S) { fixtureColor(it, S, 0, _col); lm.color.copy(_col).multiplyScalar((0.8 + 2 * Math.pow(1 - fract(S.beat), 2)) * S.master); if (sl === 'led') ledFloorUpd(fm, S); railColor(leds, it, S, bm); },
      dispose() { if (fm.dispose) fm.dispose(); }
    };
  }
});

/* ---------- Más luces ---------- */
def('flower', {
  cat: 'luces', name: 'Efecto flor (derby)', icon: '🌼', w: 1, d: 1, hang: true, desc: 'El clásico efecto de discoteca: muchos rayos finos de colores que giran a la vez.',
  params: [...P_COLOR, { k: 'n', n: 'Número de rayos', t: 'range', min: 4, max: 24, step: 1, d: 12 }, { k: 'aper', n: 'Apertura', t: 'range', min: 0.2, max: 1.4, step: 0.05, d: 0.7 }, { k: 'vel', n: 'Velocidad de giro', t: 'range', min: 0, max: 4, step: 0.1, d: 1 }, P_LIGHT.find(q => q.k === 'fx'), P_LIGHT.find(q => q.k === 'dim'), P_LIGHT.find(q => q.k === 'gobo'), { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 6); rig(g, it, ctx, H, 0.6);
    mesh(new THREE.SphereGeometry(0.28, 16, 10), M.dark, g, 0, H - 0.2, 0);
    const n = it.p.n || 12, B = []; for (let i = 0; i < n; i++) B.push(new Beam({ spread: 0.012, soft: 1.2, maxLen: 30 }));
    const o = new V3(), d = new V3(), q = new THREE.Quaternion(); let ang = 0;
    return {
      g, update(S, dt) {
        ang += dt * (it.p.vel != null ? it.p.vel : 1) * (S.sec === 'drop' ? 1.6 : 1); g.updateWorldMatrix(true, false); o.set(0, H - 0.35, 0).applyMatrix4(g.matrixWorld); g.getWorldQuaternion(q);
        const k = fxInten(it, S, 0), ap = it.p.aper || 0.7;
        for (let i = 0; i < n; i++) {
          const a = ang + i * TAU * 0.382, r = ap * (0.4 + 0.6 * ((i * 7) % n) / n);
          d.set(Math.sin(r) * Math.cos(a), -Math.cos(r), Math.sin(r) * Math.sin(a)).applyQuaternion(q);
          fixtureColor(it, S, i, _col); B[i].mat.uniforms.gobo.value = GOBO_IDX[it.p.gobo || 'liso'] || 0; B[i].set(o, d, _col, k * 0.9, S.haze, S.box, 0);
        }
      }, dispose() { B.forEach(b => b.dispose()); }
    };
  }
});
def('scanner', {
  cat: 'luces', name: 'Scanner de espejo (años 80)', icon: '🪞', w: 1, d: 1, hang: true, desc: 'Un haz que rebota en un espejo y barre muy rápido, con dibujo.',
  params: [...P_COLOR, { k: 'fig', n: 'Figura', t: 'sel', o: [['ocho', 'Ocho'], ['circulo', 'Círculo'], ['barrido', 'Barrido'], ['aleatorio', 'Aleatorio']], d: 'ocho' }, { k: 'vel', n: 'Velocidad', t: 'range', min: 0.2, max: 4, step: 0.1, d: 1.5 }, P_LIGHT.find(q => q.k === 'gobo'), P_LIGHT.find(q => q.k === 'zoom'), P_LIGHT.find(q => q.k === 'fx'), P_LIGHT.find(q => q.k === 'dim'), { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 6); rig(g, it, ctx, H, 0.6);
    mesh(new THREE.BoxGeometry(0.3, 0.25, 0.7), M.dark, g, 0, H - 0.15, 0);
    const mir = mesh(new THREE.PlaneGeometry(0.2, 0.2), M.chrome, g, 0, H - 0.2, 0.4);
    const b = new Beam({ spread: 0.03, soft: 1.4, maxLen: 30 }); const o = new V3(), d = new V3(), q = new THREE.Quaternion();
    return {
      g, update(S) {
        const t = S.t * (it.p.vel || 1.5), f = it.p.fig || 'ocho'; let pan, tilt;
        if (f === 'circulo') { pan = Math.cos(t) * 0.7; tilt = 0.7 + Math.sin(t) * 0.35; } else if (f === 'barrido') { pan = Math.sin(t) * 0.9; tilt = 0.75; } else if (f === 'aleatorio') { pan = (noise1(t) - 0.5) * 2; tilt = 0.4 + noise1(t + 9) * 0.7; } else { pan = Math.sin(t) * 0.8; tilt = 0.7 + Math.sin(t * 2) * 0.3; }
        g.updateWorldMatrix(true, false); o.set(0, H - 0.2, 0.45).applyMatrix4(g.matrixWorld); g.getWorldQuaternion(q);
        d.set(Math.sin(tilt) * Math.sin(pan), -Math.cos(tilt), Math.sin(tilt) * Math.cos(pan)).applyQuaternion(q);
        mir.lookAt(o.clone().add(d)); fixtureColor(it, S, 0, _col); b.spread = 0.03 * (it.p.zoom || 1); b.mat.uniforms.gobo.value = GOBO_IDX[it.p.gobo || 'estrella'] || 0;
        b.set(o, d, _col, fxInten(it, S, 0) * 1.2, S.haze, S.box, 0);
      }, dispose() { b.dispose(); }
    };
  }
});
def('beam_ring', {
  cat: 'luces', name: 'Corona de beams', icon: '👑', w: 4, d: 4, hang: true, desc: 'Un aro con varios beams que giran y se abren y cierran como una corona.',
  params: [...P_COLOR, { k: 'n', n: 'Número de beams', t: 'range', min: 4, max: 16, step: 1, d: 8 }, { k: 'radio', n: 'Radio', t: 'range', min: 0.8, max: 6, step: 0.1, d: 2 }, { k: 'vel', n: 'Velocidad', t: 'range', min: 0, max: 3, step: 0.1, d: 1 }, { k: 'aper', n: 'Apertura', t: 'range', min: 0, max: 1.2, step: 0.05, d: 0.5 }, P_LIGHT.find(q => q.k === 'fx'), P_LIGHT.find(q => q.k === 'dim'), P_LIGHT.find(q => q.k === 'gobo'), P_LIGHT.find(q => q.k === 'zoom'), { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 7) - 0.3, R = it.p.radio || 2, n = it.p.n || 8; it._w = it._d = Math.ceil(R * 2 + 0.6);
    rig(g, it, ctx, H + 0.3, 0.6);
    const ring = new THREE.Group(); ring.position.y = H; g.add(ring);
    mesh(new THREE.TorusGeometry(R, 0.06, 6, 48).rotateX(Math.PI / 2), M.dark, ring);
    const heads = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; heads.push(new Head(ring, Math.cos(a) * R, 0, Math.sin(a) * R, { spread: 0.025, soft: 1.3, hang: false })); }
    return {
      g, update(S, dt) {
        ring.rotation.y += dt * 0.4 * (it.p.vel != null ? it.p.vel : 1);
        const op = (it.p.aper != null ? it.p.aper : 0.5) * (0.6 + 0.4 * Math.sin(S.beat * Math.PI / 4));
        heads.forEach((h, i) => { const a = i / n * TAU; h.yoke.rotation.y = -a + Math.PI / 2; h.aim(-a + Math.PI / 2, op); fixtureColor(it, S, i, _col); h.render(_col, fxInten(it, S, i) * 1.2, S, it.p); });
      }, dispose() { heads.forEach(h => h.dispose()); }
    };
  }
});
def('fresnel', { cat: 'luces', name: 'Foco cálido de escenario', icon: '🕯️', w: 1, d: 1, hang: true, desc: 'Foco ancho y fijo para iluminar el escenario o al DJ con luz cálida.', params: P_LIGHT.map(p => p.k === 'cmode' ? Object.assign({}, p, { d: 'fijo' }) : p.k === 'color' ? Object.assign({}, p, { d: '#ffc285' }) : p.k === 'mov' ? Object.assign({}, p, { d: 'fijo' }) : p.k === 'fx' ? Object.assign({}, p, { d: 'ninguno' }) : p.k === 'tilt' ? Object.assign({}, p, { d: 40 }) : p), build: (it, ctx) => headsItem(it, ctx, { spread: 0.16, soft: 2.4, k: 0.9, wash: true }) });
def('batten', {
  cat: 'luces', name: 'Panel de píxeles LED', icon: '🟥', w: 2, d: 1, desc: 'Panel de luces LED en rejilla con animaciones de color. De pie, colgado o en pared.',
  params: [{ k: 'pat', n: 'Animación', t: 'sel', o: [['auto', 'Auto'], ['ola', 'Ola'], ['chispas', 'Chispas'], ['barras', 'Barras al ritmo'], ['arco', 'Arcoíris'], ['flash', 'Flash']], d: 'auto' }, { k: 'pw', n: 'Ancho', t: 'range', min: 0.5, max: 8, step: 0.5, d: 2 }, { k: 'ph', n: 'Alto', t: 'range', min: 0.5, max: 6, step: 0.5, d: 1 }, { k: 'el', n: 'Elevación', t: 'range', min: 0, max: 15, step: 0.5, d: 2 }, { k: 'dim', n: 'Brillo', t: 'range', min: 0.2, max: 2, step: 0.1, d: 1 }],
  build(it) {
    const g = new THREE.Group(), W = it.p.pw || 2, H = it.p.ph || 1, E = it.p.el != null ? it.p.el : 2; it._w = W;
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, beat: { value: 0 }, m: { value: 0 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, k: { value: 1 }, nx: { value: W * 6 }, ny: { value: H * 6 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform float t, beat, m, k, nx, ny; uniform vec3 c1, c2; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 g = vUv*vec2(nx, ny); vec2 id = floor(g); vec2 f = fract(g); float d = length(f-0.5); float dot1 = smoothstep(0.45, 0.25, d);
        float v = 0.0; vec3 c = c1;
        if (m < 0.5) { v = 0.5+0.5*sin(id.x*0.5 - t*4.0 + id.y*0.3); c = mix(c1, c2, v); }
        else if (m < 1.5) { v = step(0.92, h(id + floor(t*10.0))); c = mix(c1, vec3(1.0), 0.4); }
        else if (m < 2.5) { float b = 1.0-fract(beat); v = step(id.y/ny, b*fract(sin(id.x*3.1)*91.0)+0.1); c = mix(c1, c2, id.y/ny); }
        else if (m < 3.5) { v = 1.0; float hu = fract(id.x/nx + t*0.2); c = clamp(abs(mod(hu*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0, 0.0, 1.0); }
        else { v = pow(1.0-fract(beat), 4.0); c = vec3(1.0); }
        gl_FragColor = vec4(c*(0.04 + v*2.5)*dot1*k, 1.0); }`, fog: false });
    mesh(new THREE.BoxGeometry(W + 0.1, H + 0.1, 0.12), M.black, g, 0, E + H / 2, -0.07);
    mesh(new THREE.PlaneGeometry(W, H), mat, g, 0, E + H / 2, 0, false);
    if (E > 0) { const gb = new GB(); bx(gb, 0, E / 2, -0.07, 0.1, E, 0.1); bx(gb, 0, 0.02, -0.07, 0.6, 0.04, 0.6); mesh(gb.build(), M.dark, g); }
    return { g, update(S) { const u = mat.uniforms, p = it.p.pat || 'auto'; u.t.value = S.t; u.beat.value = S.beat; u.m.value = { ola: 0, chispas: 1, barras: 2, arco: 3, flash: 4 }[p] != null ? { ola: 0, chispas: 1, barras: 2, arco: 3, flash: 4 }[p] : (S.sec === 'drop' ? (Math.floor(S.bar / 2) % 2 ? 4 : 2) : S.sec === 'build' ? 1 : 0); u.c1.value.set(palColor(S.pal, Math.floor(S.beat / 4))); u.c2.value.set(palColor(S.pal, Math.floor(S.beat / 4) + 1)); u.k.value = (it.p.dim || 1) * S.master; }, dispose() { mat.dispose(); } };
  }
});

/* ---------- Más láseres ---------- */
def('laser_cone', { cat: 'laser', name: 'Láser cono 360°', icon: '🔻', w: 1, d: 1, hang: true, desc: 'Rayos en círculo alrededor del proyector que forman un cono que gira sobre el público.', params: P_LASER.map(p => p.k === 'n' ? Object.assign({}, p, { d: 24 }) : p.k === 'lc' ? Object.assign({}, p, { d: 'rgb' }) : p).filter(p => p.k !== 'pat'), build: (it, ctx) => { it.p.pat = 'cono'; return laserItem(it, ctx, { n: 24, cone: true }); } });
def('laser_bar', {
  cat: 'laser', name: 'Barra de 6 láseres', icon: '🎼', w: 4, d: 1, hang: true, desc: 'Seis proyectores en fila que se mueven coordinados.', params: P_LASER.map(p => p.k === 'n' ? Object.assign({}, p, { d: 5, max: 12 }) : p),
  build(it, ctx) {
    const g = new THREE.Group(), L = []; const H = mountH(it, ctx, 6); rig(g, it, ctx, H, 4);
    for (let i = 0; i < 6; i++) { const sub = laserItem({ id: it.id, idx: i, p: it.p }, Object.assign({}, ctx, { interior: false }), { n: it.p.n || 5, noRig: true, defH: H + 0.2, off: i * 0.4 }); sub.g.position.x = (i - 2.5) * 0.7; g.add(sub.g); L.push(sub); }
    return { g, update(S) { L.forEach(l => l.update(S)); }, dispose() { L.forEach(l => l.dispose()); } };
  }
});
def('laser_grating', {
  cat: 'laser', name: 'Láser galaxia (lluvia de estrellas)', icon: '🌌', w: 1, d: 1, hang: true, desc: 'Proyecta cientos de puntitos de láser que se mueven por paredes, techo y suelo.',
  params: [P_LASER[0], { k: 'c1', n: 'Color 1', t: 'color', d: '#ff00ff', show: p => p.lc === 'fijo' || p.lc === 'dos' }, { k: 'c2', n: 'Color 2', t: 'color', d: '#00ffff', show: p => p.lc === 'dos' }, { k: 'n', n: 'Cantidad de estrellas', t: 'range', min: 50, max: 600, step: 10, d: 250 }, { k: 'vel', n: 'Velocidad', t: 'range', min: 0, max: 3, step: 0.1, d: 1 }, { k: 'tam', n: 'Tamaño de los puntos', t: 'range', min: 0.3, max: 3, step: 0.1, d: 1 }, P_LASER[4], { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 6) - 0.2; rig(g, it, ctx, H + 0.2, 0.6);
    mesh(new THREE.BoxGeometry(0.4, 0.2, 0.35), M.dark, g, 0, H, 0);
    const N = Math.min(it.p.n || 250, QN() >= 2 ? 600 : 300), dirs = [], pos = new Float32Array(N * 3), colA = new Float32Array(N * 3), r = rng(it.id * 3 + 1);
    for (let i = 0; i < N; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); dirs.push(new V3(Math.cos(a) * s, u * 0.9 - 0.1, Math.sin(a) * s).normalize()); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(colA, 3));
    const pm = new THREE.PointsMaterial({ map: Tex.get('glow'), size: 0.18, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const dots = new THREE.Points(pg, pm); dots.frustumCulled = false; FX.root.add(dots);
    const c = new V3(), dd = new V3(), q = new THREE.Quaternion(); let ang = 0;
    return {
      g, update(S, dt) {
        ang += dt * 0.3 * (it.p.vel != null ? it.p.vel : 1); g.updateWorldMatrix(true, false); c.set(0, H - 0.1, 0).applyMatrix4(g.matrixWorld);
        q.setFromAxisAngle(_up, ang); const q2 = new THREE.Quaternion().setFromAxisAngle(AX.x, Math.sin(ang * 0.7) * 0.4); q.multiply(q2);
        const box = S.box || { x0: c.x - 20, x1: c.x + 20, z0: c.z - 20, z1: c.z + 20, h: 0 };
        let on = (S.party ? 1 : 0.4) * (it.p.dim != null ? it.p.dim : 1) * S.master;
        for (let i = 0; i < N; i++) {
          dd.copy(dirs[i]).applyQuaternion(q);
          let t = rayBoxExit(c, dd, box); if (dd.y < -0.01) t = Math.min(t, (c.y - 0.05) / -dd.y); if (!S.box && dd.y > 0) t = Math.min(t, 15);
          pos[i * 3] = c.x + dd.x * t; pos[i * 3 + 1] = c.y + dd.y * t; pos[i * 3 + 2] = c.z + dd.z * t;
          laserColor(it, S, i, _col); const tw = 0.6 + 0.4 * Math.sin(S.t * 5 + i); colA[i * 3] = _col.r * tw; colA[i * 3 + 1] = _col.g * tw; colA[i * 3 + 2] = _col.b * tw;
        }
        pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true; pm.size = 0.18 * (it.p.tam || 1); pm.opacity = Math.min(1, on);
      }, dispose() { FX.root.remove(dots); pg.dispose(); pm.dispose(); }
    };
  }
});
def('laser_logo', {
  cat: 'laser', name: 'Láser con texto', icon: '🔠', w: 1, d: 1, hang: true, desc: 'Proyecta un texto de láser delante (por ejemplo sobre una pared o en el aire con humo).',
  params: [{ k: 'txt', n: 'Texto', t: 'text', d: '' }, P_LASER[0], { k: 'c1', n: 'Color 1', t: 'color', d: '#ff00ff', show: p => p.lc === 'fijo' || p.lc === 'dos' }, { k: 'c2', n: 'Color 2', t: 'color', d: '#00ffff', show: p => p.lc === 'dos' }, { k: 'dist', n: 'Distancia', t: 'range', min: 3, max: 40, step: 0.5, d: 12 }, { k: 'tsize', n: 'Tamaño', t: 'range', min: 1, max: 15, step: 0.5, d: 5 }, { k: 'anim', n: 'Animación', t: 'sel', o: [['fijo', 'Fijo'], ['parpadeo', 'Parpadeo al ritmo'], ['onda', 'Ondulante'], ['zoom', 'Zoom al ritmo'], ['giro', 'Girando']], d: 'onda' }, P_LASER[4], { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 6) - 0.2; rig(g, it, ctx, H + 0.2, 0.6);
    mesh(new THREE.BoxGeometry(0.45, 0.22, 0.4), M.dark, g, 0, H, 0);
    const txt = (it.p.txt || (Club.data && Club.data.name) || 'MEGA DISCO').toUpperCase().slice(0, 20);
    const cw = 1024, ch = 256, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const x = cv.getContext('2d');
    let fs = 180; x.font = `900 ${fs}px "Arial Black", Arial`; while (x.measureText(txt).width > cw * 0.9 && fs > 20) { fs -= 6; x.font = `900 ${fs}px "Arial Black", Arial`; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = '#fff'; x.strokeText(txt, cw / 2, ch / 2);
    const data = x.getImageData(0, 0, cw, ch).data, pts = []; for (let k = 0; k < 4000 && pts.length < 28; k++) { const px = Math.random() * cw | 0, py = Math.random() * ch | 0; if (data[(py * cw + px) * 4 + 3] > 128) pts.push([px / cw - 0.5, 0.5 - py / ch]); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace;
    const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const D = it.p.dist || 12, S0 = it.p.tsize || 5, plane = mesh(new THREE.PlaneGeometry(S0, S0 / 4), m, null, 0, 0, 0, false); FX.root.add(plane);
    const L = new Laser(28), o = new V3(), tp = new V3();
    return {
      g, update(S) {
        g.updateWorldMatrix(true, false); o.set(0, H, 0.22).applyMatrix4(g.matrixWorld);
        const a = it.p.anim || 'onda', on = (S.party ? 1 : 0.5) * (it.p.dim != null ? it.p.dim : 1) * S.master * (a === 'parpadeo' ? (fract(S.beat) < 0.6 ? 1 : 0.1) : 1);
        const sc = a === 'zoom' ? 0.7 + 0.4 * Math.pow(1 - fract(S.beat), 2) : 1;
        plane.position.set(0, Math.max(2.5, H * 0.55), D).applyMatrix4(g.matrixWorld); plane.quaternion.copy(g.getWorldQuaternion(new THREE.Quaternion())); plane.rotateY(Math.PI);
        if (a === 'giro') plane.rotateY(S.t * 0.8); if (a === 'onda') plane.rotateZ(Math.sin(S.t * 1.5) * 0.08);
        plane.scale.setScalar(sc);
        laserColor(it, S, 0, _col); m.color.copy(_col).multiplyScalar(1.6 * on);
        plane.updateMatrixWorld(); L.begin();
        for (let k = 0; k < pts.length; k++) { tp.set(pts[k][0] * S0, pts[k][1] * S0 / 4, 0).applyMatrix4(plane.matrixWorld); const d = tp.clone().sub(o); const len = d.length(); laserColor(it, S, k, _col); L.add(o, d.normalize(), len, _col, 0.02); }
        L.end(on * 0.5); L.dots.visible = false;
      }, dispose() { L.dispose(); FX.root.remove(plane); m.dispose(); tex.dispose(); }
    };
  }
});

/* ---------- Más efectos ---------- */
const Balloons = {
  max: 260, n: 0, list: [],
  init() {
    if (this.mesh) return;
    const geo = new THREE.SphereGeometry(0.28, 14, 10); geo.scale(1, 1.15, 1);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.1 }), this.max);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); World.scene.add(this.mesh);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new V3();
  },
  drop(x, y, z, n, pal) {
    this.init();
    for (let i = 0; i < n && this.list.length < this.max; i++) this.list.push({ p: new V3(x + (Math.random() - 0.5) * 4, y - Math.random() * 0.5, z + (Math.random() - 0.5) * 4), v: new V3((Math.random() - 0.5) * 0.6, -0.3, (Math.random() - 0.5) * 0.6), life: 25 + Math.random() * 15, c: new THREE.Color(pal ? palColor(pal, i) : SWATCHES[1 + (Math.random() * 12 | 0)]), ph: Math.random() * 10 });
  },
  update(dt) {
    if (!this.mesh) return;
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const b = L[i]; b.life -= dt; if (b.life <= 0) { L.splice(i, 1); continue; }
      b.v.y -= 0.9 * dt; b.v.multiplyScalar(Math.exp(-dt * 1.2)); b.v.x += Math.sin(World.t * 0.7 + b.ph) * 0.15 * dt; b.p.addScaledVector(b.v, dt);
      const fl = Club.groundAt ? Club.groundAt(b.p.x, b.p.z) : 0; const top = fl + 0.32 + (b.ph % 1) * 1.6;   // descansan sobre el suelo / la gente
      if (b.p.y < top) { b.p.y = top; if (b.v.y < 0) b.v.y = -b.v.y * 0.45 + (Math.random() < 0.02 ? 2 : 0); }
    }
    const n = Math.min(L.length, this.max);
    for (let i = 0; i < n; i++) { const b = L[i], s = Math.min(1, b.life * 0.5); this.s.set(s, s, s); this.m.compose(b.p, this.q, this.s); this.mesh.setMatrixAt(i, this.m); this.mesh.setColorAt(i, b.c); }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  },
  clear() { this.list.length = 0; if (this.mesh) this.mesh.count = 0; }
};
def('balloons', {
  cat: 'efectos', name: 'Lluvia de globos', icon: '🎈', w: 3, d: 3, hang: true, test: 1, desc: 'Red en el techo que suelta un montón de globos de colores sobre el público.',
  params: [P_TRIG, { k: 'n', n: 'Globos por suelta', t: 'range', min: 10, max: 150, step: 5, d: 60 }, { k: 'cc', n: 'Colores', t: 'sel', o: [['multi', 'Multicolor'], ['paleta', 'Paleta de la sala']], d: 'multi' }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 8) - 0.3; rig(g, it, ctx, H + 0.3, 3);
    const net = new GB(); for (let i = -4; i <= 4; i++) { net.cyl(new V3(i * 0.35, H, -1.4), new V3(i * 0.35, H, 1.4), 0.01, 3); net.cyl(new V3(-1.4, H, i * 0.35), new V3(1.4, H, i * 0.35), 0.01, 3); } mesh(net.build(), M.dark, g);
    const o = new V3();
    return { g, update(S) { if (trigFire(it, S, 'confetti') && it.p.trig !== 'siempre') { g.updateWorldMatrix(true, false); o.set(0, H - 0.4, 0).applyMatrix4(g.matrixWorld); Balloons.drop(o.x, o.y, o.z, it.p.n || 60, it.p.cc === 'paleta' ? S.pal : null); Sound.pop(); } } };
  }
});
def('snow', {
  cat: 'efectos', name: 'Cañón de nieve', icon: '☃️', w: 1, d: 1, hang: true, test: 1, desc: 'Lanza copos de nieve que caen despacio sobre la pista.',
  params: [P_TRIG, { k: 'dur', n: 'Duración (s)', t: 'range', min: 2, max: 20, step: 1, d: 8 }, { k: 'dens', n: 'Cantidad', t: 'range', min: 0.2, max: 2, step: 0.1, d: 1 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 7); rig(g, it, ctx, H, 0.6);
    mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.6, 12).rotateX(Math.PI / 2), M.metal, g, 0, H - 0.3, 0);
    let t = 0, acc = 0; const o = new V3();
    return { g, update(S, dt) { if (trigFire(it, S, 'confetti')) { t = it.p.trig === 'siempre' ? 0.1 : (it.p.dur || 8); } if (t > 0) { t -= dt; acc += dt * 60 * (it.p.dens || 1); g.updateWorldMatrix(true, false); while (acc > 1) { acc--; o.set((Math.random() - 0.5) * 0.3, H - 0.3, 0.35).applyMatrix4(g.matrixWorld); _v2.set((Math.random() - 0.5) * 3, 0.5, 2 + Math.random() * 3).transformDirection(g.matrixWorld).multiplyScalar(3); FX.confetti.emit(o.x, o.y, o.z, _v2.x, _v2.y, _v2.z, _col.setRGB(0.95, 0.97, 1), 9, 0.09 + Math.random() * 0.06, 0.6, 1.8, 0, 1, 1 + Math.random() * 2); } } } };
  }
});
def('geyser', {
  cat: 'efectos', name: 'Géiser de humo de colores', icon: '🌈', w: 1, d: 1, test: 1, desc: 'Chorro de CO2 iluminado con LED: el humo sale de colores.',
  params: [P_TRIG, { k: 'cc', n: 'Color', t: 'sel', o: [['paleta', 'Paleta de la sala'], ['arcoiris', 'Arcoíris'], ['fijo', 'Color a elegir']], d: 'paleta' }, { k: 'color', n: 'Color', t: 'color', d: '#ff1fd1', show: p => p.cc === 'fijo' }, { k: 'alto', n: 'Fuerza', t: 'range', min: 0.5, max: 2, step: 0.1, d: 1 }],
  build(it) {
    const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 12), M.dark, g, 0, 0.22, 0); const ring = glowMat(0xffffff, 3); mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 20).rotateX(Math.PI / 2), ring, g, 0, 0.46, 0, false);
    let t = 0; const o = new V3();
    return { g, update(S, dt) { const cc = it.p.cc || 'paleta'; if (cc === 'arcoiris') _col.setHSL(fract(S.t * 0.3), 1, 0.55); else if (cc === 'fijo') _col.set(it.p.color || '#ff1fd1'); else _col.set(palColor(S.pal, Math.floor(S.beat))); ring.color.copy(_col).multiplyScalar(3);
      if (trigFire(it, S, 'co2')) { if (t <= 0) Sound.co2(); t = it.p.trig === 'siempre' ? 0.06 : 1.2; }
      if (t > 0) { t -= dt; g.updateWorldMatrix(true, false); o.set(0, 0.5, 0).applyMatrix4(g.matrixWorld); const f = it.p.alto || 1; for (let i = 0; i < 16; i++) { const s = (9 + Math.random() * 7) * f; FX.smoke.emit(o.x, o.y, o.z, (Math.random() - 0.5) * 2, s, (Math.random() - 0.5) * 2, _c.copy(_col).multiplyScalar(0.9).lerp(_col2.setRGB(1, 1, 1), 0.25), 1.2 + Math.random() * 0.8, 0.6 + Math.random() * 0.4, -2, 2.2, 2.6, 0.75); } } } };
  }
});
