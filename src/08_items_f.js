/* ---------- Kinéticos: matriz de esferas, barras, tubos, placas, triángulos o aros con motores ---------- */
const KIN_TIPOS = [['esferas', 'Esferas LED'], ['barras', 'Barras LED (cada extremo con su motor)'], ['tubos', 'Tubos LED verticales'], ['placas', 'Placas / píxeles cuadrados'], ['triangulos', 'Triángulos LED'], ['aros', 'Aros concéntricos']];
const KIN_PATS = [['auto', 'Automático con la música (recomendado)'], ['ola', 'Ola'], ['diagonal', 'Ola en diagonal'], ['ondas', 'Ondas desde el centro'], ['espiral', 'Espiral'], ['cupula', 'Cúpula que respira'], ['v', 'Uve'], ['damero', 'Damero'], ['lluvia', 'Lluvia (cada uno a su aire)'], ['caida', 'Arriba en la subida, caen en el drop'], ['plano', 'Todos a la vez']];
const KIN_LUZ = [['auto', 'Automática con la música'], ['altura', 'Más brillo cuanto más abajo'], ['color', 'Color fijo encendido'], ['ola', 'Ola de luz'], ['golpe', 'Flash a cada golpe'], ['arcoiris', 'Arcoíris'], ['blanco', 'Blanco frío']];
const KIN_AUTO = ['ola', 'diagonal', 'ondas', 'espiral', 'cupula', 'lluvia', 'v', 'damero'];
function kinF(pat, e, b, S) {
  const u = e.u, v = e.v, r = Math.hypot(u, v) / 1.42;
  switch (pat) {
    case 'ola': return 0.5 + 0.5 * Math.sin(u * 3.1 + b);
    case 'diagonal': return 0.5 + 0.5 * Math.sin((u + v) * 2.3 + b);
    case 'ondas': return 0.5 + 0.5 * Math.sin(r * 6.3 - b * 1.3);
    case 'espiral': return 0.5 + 0.5 * Math.sin(Math.atan2(v, u) * 2 + r * 5 - b);
    case 'cupula': return clamp(0.15 + r * (0.6 + 0.4 * Math.sin(b * 0.6)), 0, 1);
    case 'v': return clamp(Math.abs(u) * (0.55 + 0.45 * Math.sin(b * 0.6)) + 0.05, 0, 1);
    case 'damero': return 0.5 + 0.45 * Math.sin(b * 0.8) * (e.par ? 1 : -1);
    case 'lluvia': return 0.5 + 0.5 * Math.sin(b * (0.5 + e.h) + e.h * 40);
    case 'caida': return S.sec === 'drop' ? clamp(0.55 + 0.45 * Math.sin(b * 1.5 + e.h * 6), 0, 1) : S.sec === 'build' ? 0.02 : 0.35 + 0.1 * Math.sin(b * 0.5 + u);
    default: return 0.5 + 0.5 * Math.sin(b * 0.6);
  }
}
def('kinetic', {
  cat: 'luces', name: 'Kinético motorizado', icon: '🎐', w: 6, d: 6, hang: true,
  desc: 'Matriz de piezas de luz colgadas de motores (esferas, barras, tubos, placas, triángulos o aros) que suben y bajan formando olas, ondas y figuras con la música.',
  params: [
    { k: 'tipo', n: 'Piezas', t: 'sel', o: KIN_TIPOS, d: 'esferas' },
    { k: 'cols', n: 'Columnas', t: 'range', min: 1, max: 14, step: 1, d: 6, show: p => p.tipo !== 'aros' },
    { k: 'filas', n: 'Filas (en aros: número de aros)', t: 'range', min: 1, max: 14, step: 1, d: 6 },
    { k: 'sep', n: 'Separación entre piezas (m)', t: 'range', min: 0.4, max: 4, step: 0.1, d: 1 },
    { k: 'tam', n: 'Tamaño de cada pieza', t: 'range', min: 0.1, max: 3, step: 0.05, d: 0.4 },
    { k: 'carr', n: 'Recorrido de los motores (m)', t: 'range', min: 0.5, max: 12, step: 0.25, d: 3 },
    { k: 'baja', n: 'Distancia al techo arriba del todo (m)', t: 'range', min: 0.3, max: 10, step: 0.1, d: 1 },
    { k: 'hb', n: 'Altura del bastidor al aire libre (m)', t: 'range', min: 4, max: 25, step: 0.5, d: 10 },
    { k: 'pat', n: 'Movimiento', t: 'sel', o: KIN_PATS, d: 'auto' },
    { k: 'vel', n: 'Velocidad', t: 'range', min: 0.25, max: 3, step: 0.25, d: 1 },
    { k: 'luz', n: 'Luz', t: 'sel', o: KIN_LUZ, d: 'auto' },
    ...P_COLOR,
    { k: 'dim', n: 'Brillo', t: 'range', min: 0.1, max: 2, step: 0.05, d: 0.8 },
    { k: 'cables', n: 'Cables visibles', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], d: 'si' }],
  build(it, ctx) {
    const g = new THREE.Group(), P = it.p, tipo = P.tipo || 'esferas', aros = tipo === 'aros';
    const R = clamp(Math.round(P.filas || 6), 1, 14), C = aros ? 1 : clamp(Math.round(P.cols || 6), 1, 14), sep = P.sep || 1, sz = P.tam || 0.4;
    const top = ctx.interior ? ctx.ceil - 0.05 : (P.hb || 10);
    const W = aros ? 2 * R * sep + 0.6 : C * sep, D = aros ? W : R * sep; it._w = W; it._d = D;
    // bastidor de truss arriba (y patas si es al aire libre)
    const fy = top - 0.18, cx = W / 2 + 0.2, cz = D / 2 + 0.2;
    trussMesh(g, [new V3(-cx, fy, -cz), new V3(cx, fy, -cz), new V3(cx, fy, cz), new V3(-cx, fy, cz), new V3(-cx, fy, -cz)], 0.3);
    if (!ctx.interior) for (const [x, z] of [[-cx, -cz], [cx, -cz], [cx, cz], [-cx, cz]]) trussMesh(g, [new V3(x, 0, z), new V3(x, fy, z)], 0.34);
    const els = [];
    if (!aros) for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) els.push({ x: (i - (C - 1) / 2) * sep, z: (j - (R - 1) / 2) * sep, u: C > 1 ? i / (C - 1) * 2 - 1 : 0, v: R > 1 ? j / (R - 1) * 2 - 1 : 0, par: (i + j) % 2, h: fract(Math.sin((i * 7 + j * 13 + (it.id || 1)) * 12.9898) * 43758.5), y: [top - (P.baja || 1), top - (P.baja || 1)] });
    else for (let j = 0; j < R; j++) els.push({ x: 0, z: 0, r: (j + 1) * sep, u: R > 1 ? j / (R - 1) * 2 - 1 : 0, v: 0, par: j % 2, h: fract(Math.sin((j * 7 + (it.id || 1)) * 12.9898) * 43758.5), y: [top - (P.baja || 1), top - (P.baja || 1)], rx: 0 });
    const N = els.length, col = new THREE.Color();
    let im = null, rings = [], geo;
    if (aros) {
      for (const e of els) { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); const r = mesh(new THREE.TorusGeometry(e.r, Math.max(0.03, sz * 0.09), 6, Math.max(32, Math.round(e.r * 22))), m, g, 0, 0, 0, false); r.rotation.x = Math.PI / 2; rings.push(r); }
    } else {
      if (tipo === 'barras') geo = new THREE.BoxGeometry(1, Math.max(0.03, sz * 0.2), Math.max(0.03, sz * 0.2));
      else if (tipo === 'tubos') geo = new THREE.CylinderGeometry(Math.max(0.02, sz * 0.12), Math.max(0.02, sz * 0.12), sz * 3, 10).translate(0, -sz * 1.5, 0);
      else if (tipo === 'placas') geo = new THREE.BoxGeometry(sz, 0.04, sz);
      else if (tipo === 'triangulos') geo = new THREE.CylinderGeometry(sz * 0.6, sz * 0.6, 0.04, 3);
      else geo = new THREE.SphereGeometry(sz / 2, 14, 10);
      im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), N); im.frustumCulled = false;
      for (let i = 0; i < N; i++) im.setColorAt(i, col.setRGB(0, 0, 0));
      g.add(im);
    }
    // motores en el bastidor y cables
    const ends = aros ? 3 : tipo === 'barras' ? 2 : 1, NC = N * ends, cpos = new Float32Array(NC * 6), anchors = [];
    for (const e of els) for (let k = 0; k < ends; k++) {
      let ax = e.x, az = e.z;
      if (aros) { const a = k * TAU / 3 + e.r; ax = Math.cos(a) * e.r; az = Math.sin(a) * e.r; }
      else if (tipo === 'barras') ax = e.x + (k ? 0.45 : -0.45) * sep;
      anchors.push([ax, az]);
    }
    const mot = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), M.dark, NC), _m4 = new THREE.Matrix4();
    anchors.forEach(([x, z], i) => mot.setMatrixAt(i, _m4.makeTranslation(x, top - 0.38, z))); g.add(mot);
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cpos, 3));
    const cab = new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0x55555f, transparent: true, opacity: 0.55 })); cab.frustumCulled = false; cab.visible = P.cables !== 'no'; g.add(cab);
    const _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), _e = new THREE.Euler(), cA = new THREE.Color(), cB = new THREE.Color();
    let lastBar = -1, autoPat = 'ola';
    const upd = (S, dt) => {
      const pat0 = P.pat || 'auto', vel = P.vel || 1, carr = P.carr || 3, y0 = top - (P.baja || 1) - (tipo === 'tubos' ? 0 : sz * 0.5), b = S.beat * vel * 0.4;
      let pat = pat0;
      if (pat0 === 'auto') {
        const blk = Math.floor(S.bar / 16); if (blk !== lastBar) { lastBar = blk; autoPat = KIN_AUTO[(blk + (it.id || 0)) % KIN_AUTO.length]; }
        pat = S.sec === 'drop' ? (S.secI < 2 ? 'caida' : 'ondas') : S.sec === 'build' ? 'caida' : S.sec === 'break' ? 'cupula' : autoPat;
      }
      const vmax = 1.4 * vel * dt * Math.max(1, carr / 3), lz = P.luz || 'auto';
      fixtureColor(it, S, 0, cA); fixtureColor(it, S, 1, cB);
      const k0 = (P.dim != null ? P.dim : 0.8) * S.master * 2.2;
      let ci = 0;
      for (let i = 0; i < N; i++) {
        const e = els[i];
        for (let k = 0; k < (tipo === 'barras' ? 2 : 1); k++) {
          const f = clamp(kinF(pat, tipo === 'barras' ? { u: e.u + (k ? 0.12 : -0.12), v: e.v, par: e.par, h: e.h } : e, b, S), 0, 1), tg = y0 - carr * f;
          e.y[k] += clamp(tg - e.y[k], -vmax, vmax);
        }
        if (tipo !== 'barras') e.y[1] = e.y[0];
        const f = clamp((y0 - (e.y[0] + e.y[1]) / 2) / carr, 0, 1);
        // luz
        let L = lz === 'auto' ? (S.sec === 'drop' ? 'golpe' : S.sec === 'break' ? 'altura' : S.sec === 'build' ? 'ola' : 'altura') : lz, kk = 1;
        if (L === 'altura') kk = 0.22 + 0.78 * f;
        else if (L === 'ola') kk = 0.15 + 0.85 * Math.pow(0.5 + 0.5 * Math.sin(e.u * 3 - S.beat * 0.8), 2);
        else if (L === 'golpe') kk = 0.12 + 0.88 * Math.pow(1 - fract(S.beat + e.h * 0.15), 3);
        if (L === 'arcoiris') col.setHSL(fract(e.u * 0.3 + e.v * 0.2 + S.t * 0.05), 1, 0.5);
        else if (L === 'blanco') col.setRGB(0.85, 0.92, 1);
        else col.copy(e.par ? cB : cA);
        col.multiplyScalar(kk * k0);
        if (aros) {
          const r = rings[i]; r.material.color.copy(col);
          const tilt = pat === 'espiral' || pat === 'lluvia' ? Math.sin(b * 0.7 + i) * 0.22 : pat === 'damero' ? (e.par ? 0.15 : -0.15) * Math.sin(b * 0.8) : 0;
          e.rx += (tilt - e.rx) * Math.min(1, dt * 2); r.position.y = e.y[0]; r.rotation.set(Math.PI / 2 + e.rx, 0, 0);
          for (let k = 0; k < 3; k++) { const [ax, az] = anchors[ci]; const a = k * TAU / 3 + e.r; _p.set(Math.cos(a) * e.r, 0, Math.sin(a) * e.r).applyEuler(_e.set(e.rx, 0, 0)); cpos.set([ax, top - 0.45, az, ax, e.y[0] + _p.y, az], ci * 6); ci++; }
        } else {
          im.setColorAt(i, col);
          if (tipo === 'barras') {
            const dy = e.y[1] - e.y[0], len = sep * 0.9; _p.set(e.x, (e.y[0] + e.y[1]) / 2, e.z); _q.setFromEuler(_e.set(0, 0, Math.atan2(dy, len))); _s.set(Math.hypot(len, dy), 1, 1);
            for (let k = 0; k < 2; k++) { const [ax, az] = anchors[ci]; cpos.set([ax, top - 0.45, az, ax, e.y[k], az], ci * 6); ci++; }
          } else {
            _p.set(e.x, e.y[0], e.z); _s.set(1, 1, 1);
            if (tipo === 'placas' || tipo === 'triangulos') _q.setFromEuler(_e.set(Math.sin(b + e.u * 2) * 0.25 * (pat === 'plano' ? 0 : 1), e.h * 3, 0)); else _q.identity();
            const [ax, az] = anchors[ci]; cpos.set([ax, top - 0.45, az, ax, e.y[0] + (tipo === 'tubos' ? 0 : sz * (tipo === 'esferas' ? 0.5 : 0.05)), az], ci * 6); ci++;
          }
          im.setMatrixAt(i, _m4.compose(_p, _q, _s));
        }
      }
      if (im) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
      cg.attributes.position.needsUpdate = true;
    };
    upd({ beat: 0, bar: 0, sec: 'groove', secI: 0, t: 0, master: 0, pal: 'neon' }, 10);
    return {
      g, update: upd,
      dispose() { if (geo) geo.dispose(); if (im) im.material.dispose(); rings.forEach(r => { r.geometry.dispose(); r.material.dispose(); }); cg.dispose(); mot.geometry.dispose(); }
    };
  }
});

/* ---------- Producciones de un toque (inspiradas en clubs y festivales reales) ---------- */
const PRODUCCIONES = [
  { id: 'mainstage', icon: '🏟️', name: 'Mainstage de festival', desc: 'Pórtico con beams, abanico de láseres desde el suelo, estrobos, CO2 y mucho haze.', make(a, add, cx, cz, S) {
    const zb = cz - S * 0.3, Wp = Math.min(a.w * 0.8, 24);
    add('truss', cx, zb, 0, { forma: 'portico', len: Wp, alto: Math.min(a.h ? a.h - 1 : 10, 10), tled: 'ritmo' });
    const n = Math.max(4, Math.round(Wp / 2.4));
    for (let i = 0; i < n; i++) add('mh_beam4', cx + (i - (n - 1) / 2) * (Wp / n), zb, 0, { montaje: 'truss', mov: 'auto' });
    for (let i = 0; i < 6; i++) add('laser_floor', cx + (i - 2.5) * (Wp / 6), zb + 1.5, 0, { lc: 'rgb', pat: 'abanico', act: 'auto' });
    for (const s of [-1, 1]) { add('co2', cx + s * Wp * 0.35, zb + 2, 0, { trig: 'drop' }); add('hazer', cx + s * Wp * 0.45, zb - 1, 0, { dens: 1.5 }); add('strobe', cx + s * Wp * 0.25, zb, 0, { montaje: 'truss' }); }
  } },
  { id: 'aro', icon: '⭕', name: 'Aro de techo estilo Ibiza', desc: 'Aro truss colgado que gira con beams, tira LED y CO2; corona de beams en el centro.', make(a, add, cx, cz, S) {
    add('truss', cx, cz, 0, { forma: 'redondo', suj: 'techo', len: Math.min(S * 0.6, 14), alto: Math.max(5, (a.h || 10) - 1.5), mov: 'giro', k1t: 'beam', k2t: 'tira', k3t: 'co2', ktrig: 'c16' });
    add('beam_ring', cx, cz, 0, { n: 12, radio: 1.6 });
    for (const [dx, dz] of [[-1, -1], [1, 1]]) add('hazer', cx + dx * S * 0.4, cz + dz * S * 0.4, 0, { dens: 1.2 });
  } },
  { id: 'kinetic', icon: '🎐', name: 'Techo kinético', desc: 'Matriz de barras LED con motores sobre la pista que forman olas, y esferas en las esquinas.', make(a, add, cx, cz, S) {
    const n = clamp(Math.round(S * 0.5 / 1.2), 4, 12);
    add('kinetic', cx, cz, 0, { tipo: 'barras', cols: n, filas: n, sep: 1.2, tam: 0.35, carr: Math.max(2, Math.min(5, (a.h || 10) * 0.4)) });
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add('kinetic', cx + dx * S * 0.38, cz + dz * S * 0.38, 0, { tipo: 'esferas', cols: 3, filas: 3, sep: 0.8, tam: 0.3, carr: 2.5 });
    add('hazer', cx - S * 0.45, cz, 0, {});
  } },
  { id: 'warehouse', icon: '🏭', name: 'Warehouse techno', desc: 'Oscuro y crudo: láseres rojos en abanico, estrobos blancos en un cuadrado truss, humo bajo y haze.', make(a, add, cx, cz, S) {
    add('truss', cx, cz, 0, { forma: 'cuadrado', suj: 'techo', len: Math.min(S * 0.5, 12), alto: Math.max(5, (a.h || 10) - 1.5), mov: 'drop', k1t: 'estrobo', k1p: 'abajo', k2t: 'beam', k2p: 'fuera', cmode: 'fijo', color: '#ffffff' });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add('laser_fan', cx + s * S * 0.42, cz + (i - 1) * S * 0.25, s > 0 ? -90 : 90, { lc: 'rojo', pat: 'abanico', h: 2.2, act: 'siempre' });
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) add('fog_low', cx + dx * S * 0.3, cz + dz * S * 0.3, 0, { dens: 1.4 });
    add('hazer', cx, cz - S * 0.45, 0, { dens: 1.8 });
  } },
  { id: 'pixel', icon: '📏', name: 'Escenario pixel', desc: 'Pared de barras LED en vertical y en diagonal formando una uve, con barridos sincronizados.', make(a, add, cx, cz, S) {
    const zb = cz - S * 0.38, n = 12, Wp = Math.min(a.w * 0.8, 22), H = Math.min((a.h || 10) - 1, 7);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) * 2 - 1;
      add('ledbar', cx + t * Wp / 2, zb, 0, { ori: i % 3 === 1 ? 'vertical' : 'diagonal', diag: t < 0 ? 60 : -60, len: H, ancho: 0.16, grosor: 0.12, dim: 0.9, fxp: 'barrido', fase: 'espejo', cmode: 'paleta' });
    }
    add('hazer', cx, zb - 1, 0, {});
  } },
  { id: 'rave', icon: '🌀', name: 'Túnel de láseres', desc: 'Láseres desde las cuatro esquinas en túnel y espiral sobre la pista, con haze denso.', make(a, add, cx, cz, S) {
    for (const [dx, dz, r] of [[-1, -1, 45], [1, -1, -45], [-1, 1, 135], [1, 1, -135]]) add('laser_rgb', cx + dx * S * 0.42, cz + dz * S * 0.42, r, { pat: 'tunel', lc: 'verde' });
    add('laser_sky', cx, cz, 0, { lc: 'azul' });
    add('hazer', cx, cz + S * 0.45, 0, { dens: 2 }); add('hazer', cx, cz - S * 0.45, 0, { dens: 2 });
  } }
];
