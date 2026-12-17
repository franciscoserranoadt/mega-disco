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
    { k: 'pos', n: 'Posición manual (0 arriba · 1 abajo)', t: 'range', min: 0, max: 1, step: 0.05, d: 0, show: p => p.mov === 'manual' }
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
        if (!movable) return;
        const sc = Club.data.trussScene || null; let mov = it.p.mov || 'fijo';
        if (sc) mov = sc === 'arriba' || sc === 'abajo' ? 'scene' : sc === 'caos' ? ['ola', 'auto', 'balanceo', 'giro', 'respira'][(it.idx || 0) % 5] : sc;
        const v = it.p.vel || 1, t = S.t * v, ph = (it.x * 0.13 + it.z * 0.09) + (it.idx || 0) * 0.9;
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
      }, dispose() { if (ledMat) ledMat.dispose(); }
    };
  }
});

/* ---------- Barra LED 2.0: grosor, ancho, vertical u horizontal, anclada a suelo, techo, pared o truss ---------- */
def('ledbar', {
  cat: 'luces', name: 'Barra LED pixel', icon: '📏', w: 2, d: 1, trussTop: true,
  desc: 'Barra de píxeles LED. Ajusta largo, ancho de la luz y grosor. Vertical, horizontal o tumbada, y anclada al suelo, al techo, a la pared más cercana o a un truss.',
  params: [...P_COLOR,
    { k: 'ori', n: 'Posición', t: 'sel', o: [['vertical', 'Vertical'], ['horizontal', 'Horizontal (de canto, mirando al frente)'], ['plano', 'Tumbada (mirando arriba o abajo)'], ['diagonal', 'Diagonal']], d: 'vertical' },
    { k: 'montaje', n: 'Anclaje', t: 'sel', o: [['suelo', 'Suelo (o encima de lo que haya)'], ['techo', 'Colgada del techo'], ['pared', 'En la pared más cercana'], ['truss', 'En una estructura truss']], d: 'suelo' },
    { k: 'len', n: 'Largo (m)', t: 'range', min: 0.5, max: 20, step: 0.5, d: 2 },
    { k: 'ancho', n: 'Ancho de la luz (m)', t: 'range', min: 0.02, max: 1, step: 0.01, d: 0.05 },
    { k: 'grosor', n: 'Grosor de la barra (m)', t: 'range', min: 0.02, max: 0.5, step: 0.01, d: 0.08 },
    { k: 'h', n: 'Altura (m)', t: 'range', min: 0, max: 20, step: 0.25, d: 1.5, show: p => p.montaje !== 'truss' },
    { k: 'doble', n: 'Luz por las dos caras', t: 'sel', o: [['no', 'No'], ['si', 'Sí']], d: 'no' },
    { k: 'fxp', n: 'Efecto', t: 'sel', o: [['auto', 'Auto'], ['chase', 'Persecución'], ['vumetro', 'Vúmetro'], ['fijo', 'Fijo'], ['arco', 'Arcoíris'], ['estrobo', 'Estrobo'], ['respira', 'Respira'], ['chispas', 'Píxeles al azar'], ['centro', 'Desde el centro']], d: 'auto' }],
  build(it, ctx) {
    if (it.p.ori === 'techo') { it.p.ori = 'plano'; it.p.montaje = 'techo'; }   // partidas antiguas
    const g = new THREE.Group(), L = it.p.len || 2, W = it.p.ancho || 0.05, T = it.p.grosor || 0.08, ori = it.p.ori || 'vertical', mnt = it.p.montaje || 'suelo';
    const mat = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, beat: { value: 0 }, m: { value: 0 }, n: { value: L * 12 }, k: { value: 1 }, sd: { value: (it.id || 1) * 0.37 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform vec3 c, c2; uniform float beat, m, n, k, sd; varying vec2 vUv; float h1(float x){ return fract(sin(x*91.7+sd)*43758.5); } void main(){ float x = vUv.x; float px = floor(x*n); float on = 1.0; vec3 cc = c;
      if (m < 0.5) on = step(0.6, fract(px/8.0 - beat*0.5));
      else if (m < 1.5) on = step(x, 0.2 + 0.8*pow(1.0-fract(beat),1.5));
      else if (m < 2.5) on = 1.0;
      else if (m < 3.5) { cc = mix(c, c2, 0.5+0.5*sin(px*0.4 - beat*3.0)); }
      else if (m < 4.5) on = step(0.5, fract(beat*4.0));
      else if (m < 5.5) on = 0.15 + 0.85*(0.5+0.5*sin(beat*0.8));
      else if (m < 6.5) on = step(0.82, h1(px + floor(beat*4.0)*13.0));
      else { float d = abs(x-0.5)*2.0; on = step(abs(d - fract(beat*0.5)), 0.12); cc = mix(c, c2, d); }
      float g = smoothstep(0.0,0.25,fract(x*n))*smoothstep(1.0,0.75,fract(x*n));
      gl_FragColor = vec4(cc*(0.08 + on*k*3.0)*(0.6+0.4*g), 1.0); }`, fog: false });
    // barra a lo largo de x, luz mirando a +z
    const bar = new THREE.Group();
    mesh(new THREE.BoxGeometry(L, W + 0.02, T), M.dark, bar, 0, 0, 0);
    mesh(new THREE.PlaneGeometry(L, W), mat, bar, 0, 0, T / 2 + 0.003, false);
    if (it.p.doble === 'si') { const b2 = mesh(new THREE.PlaneGeometry(L, W), mat, bar, 0, 0, -T / 2 - 0.003, false); b2.rotation.y = Math.PI; }
    const hold = new THREE.Group(); g.add(hold); hold.add(bar);
    const Hh = mnt === 'truss' ? 0 : (it.p.h != null ? it.p.h : 1.5);
    if (ori === 'vertical') { bar.rotation.z = Math.PI / 2; bar.position.y = L / 2; }
    else if (ori === 'diagonal') { bar.rotation.z = Math.PI / 4; bar.position.y = L * 0.36; }
    else if (ori === 'plano') { bar.rotation.x = mnt === 'techo' ? Math.PI / 2 : -Math.PI / 2; bar.position.y = T / 2; }
    else bar.position.y = (W + 0.02) / 2;
    if (mnt === 'techo') {
      const top = ctx.interior ? ctx.ceil : Math.max(Hh + 1, 8), y = Math.min(Hh, top - 0.3 - (ori === 'vertical' ? L : ori === 'diagonal' ? L * 0.72 : W));
      hold.position.y = y; const hb = new THREE.Box3().setFromObject(bar), yTop = y + hb.max.y, gb = new GB();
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
        const u = mat.uniforms; u.c.value.copy(_col); u.c2.value.copy(_col2); u.beat.value = S.beat + (it.idx || 0) * 0.25;
        const f = it.p.fxp || 'auto', MI = { chase: 0, vumetro: 1, fijo: 2, arco: 3, estrobo: 4, respira: 5, chispas: 6, centro: 7 };
        u.m.value = f !== 'auto' ? MI[f] : (S.sec === 'drop' ? [1, 4, 7][Math.floor(S.bar / 2) % 3] : S.sec === 'build' ? 0 : S.sec === 'break' ? 5 : [3, 6][Math.floor(S.bar / 8) % 2]);
        u.k.value = S.master * (S.sec === 'break' ? 0.4 : 1);
      }, dispose() { mat.dispose(); }
    };
  }
});
