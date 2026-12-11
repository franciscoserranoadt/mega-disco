/* ===================== Catálogo (2): escenarios, pantallas, efectos, gente, barras, deco, exterior ===================== */
const STYLE_DANCE = [['gogo', 'Gogó'], ['club', 'Club'], ['shuffle', 'Shuffle'], ['robot', 'Robot'], ['latino', 'Latino'], ['manos', 'Manos arriba']];
function edgeStrip(parent, w, y, z, it) { // tira LED del borde
  const m = glowMat(0x00e5ff, 3); mesh(new THREE.BoxGeometry(w, 0.05, 0.03), m, parent, 0, y, z, false); return m;
}
function stairs(gb, x, z, w, h, dir) { const n = Math.max(2, Math.round(h / 0.2)); for (let i = 0; i < n; i++) { const hh = h * (i + 1) / n; bx(gb, x, hh / 2, z + dir * (n - i - 0.5) * 0.3, w, hh, 0.3); } }

/* ---------- Escenarios ---------- */
function stageBase(g, W, D, H, it) {
  const gb = new GB(); bx(gb, 0, H / 2, 0, W, H, D);
  mesh(gb.build(), M.black, g);
  const top = mesh(new THREE.PlaneGeometry(W - 0.05, D - 0.05).rotateX(-Math.PI / 2), std(0x111114, 0.25, 0.4), g, 0, H + 0.005, 0); top.receiveShadow = true;
  return edgeStrip(g, W, H - 0.05, D / 2 + 0.02, it);
}
const P_STAGE_LIGHTS = [
  { k: 'ldim', n: '💡 Luces del escenario: intensidad (0 = apagadas)', t: 'range', min: 0, max: 1.5, step: 0.05, d: 1 },
  { k: 'lcm', n: '💡 Luces: color', t: 'sel', o: [['paleta', 'Paleta de la sala'], ['fijo', 'Color fijo'], ['dos', 'Dos colores'], ['arcoiris', 'Arcoíris']], d: 'paleta' },
  { k: 'lcol', n: '💡 Luces: color 1', t: 'color', d: '#00e5ff', show: p => p.lcm === 'fijo' || p.lcm === 'dos' },
  { k: 'lcol2', n: '💡 Luces: color 2', t: 'color', d: '#ff1fd1', show: p => p.lcm === 'dos' },
  { k: 'lmov', n: '💡 Luces: movimiento', t: 'sel', o: MOVES, d: 'auto' },
  { k: 'lvel', n: '💡 Luces: velocidad', t: 'range', min: 0.2, max: 3, step: 0.1, d: 1 },
  { k: 'lfx', n: '💡 Luces: efecto', t: 'sel', o: [['auto', 'Auto (sigue la música)'], ['ninguno', 'Encendido fijo'], ['pulso', 'Pulso al ritmo'], ['estrobo', 'Estrobo'], ['chase', 'Persecución']], d: 'auto' }
];
const P_STAGE_FX = [
  { k: 'llc', n: '🟢 Láseres: color', t: 'sel', o: LASER_COLORS, d: 'rgb' },
  { k: 'lpat', n: '🟢 Láseres: figura', t: 'sel', o: LASER_PATS, d: 'auto' },
  { k: 'lact', n: '🟢 Láseres: cuándo', t: 'sel', o: [['auto', 'Auto (más en el drop)'], ['siempre', 'Siempre'], ['drop', 'Solo en el drop'], ['off', 'Apagados']], d: 'auto' },
  { k: 'lvel2', n: '🟢 Láseres: velocidad', t: 'range', min: 0.2, max: 3, step: 0.1, d: 1 },
  { k: 'ldim2', n: '🟢 Láseres: intensidad', t: 'range', min: 0, max: 1.5, step: 0.05, d: 1 },
  { k: 'sco2', n: '❄️ CO2 del escenario', t: 'sel', o: [['drop', 'Solo: en el drop'], ['manual', 'Solo con el botón'], ['off', 'Apagado']], d: 'drop' },
  { k: 'sfire', n: '🔥 Llamas del escenario', t: 'sel', o: [['drop', 'Solo: en el drop'], ['manual', 'Solo con el botón'], ['off', 'Apagadas']], d: 'drop' }
];
// objeto "falso" con los ajustes de las luces de serie, para reutilizar los mismos motores
function stageLightProxy(it, px) { px = px || { p: {}, idx: 0 }; const p = it.p; Object.assign(px.p, { cmode: p.lcm, color: p.lcol, color2: p.lcol2, mov: p.lmov, vel: p.lvel, fx: p.lfx, dim: p.ldim }); px.idx = it.idx || 0; return px; }
function stageLaserProxy(it, px) { px = px || { id: it.id, p: { n: 16 } }; const p = it.p; Object.assign(px.p, { lc: p.llc, pat: p.lpat, act: p.lact, vel: p.lvel2, dim: p.ldim2 }); return px; }
function stripUpd(m, it, S) { fixtureColor(it, S, 0, _col); m.color.copy(_col).multiplyScalar((1 + 2.5 * Math.pow(1 - fract(S.beat), 2)) * S.master); }
def('stage_s', {
  cat: 'escenario', name: 'Escenario', icon: '🎤', w: 8, d: 5, block: true, stage: true, desc: 'Plataforma de escenario a medida. Sin escalera: añádela tú desde Escenarios → Escalera para escenario.',
  params: [{ k: 'ancho', n: 'Largo', t: 'range', min: 2, max: 40, step: 0.5, d: 8 }, { k: 'fondo', n: 'Ancho (fondo)', t: 'range', min: 1.5, max: 20, step: 0.5, d: 5 }, { k: 'alto', n: 'Altura', t: 'range', min: 0.2, max: 3, step: 0.1, d: 0.8 }, ...P_COLOR],
  build(it, ctx) { const g = new THREE.Group(), W = it.p.ancho || 8, D = it.p.fondo || 5, H = it.p.alto || 0.8; it._w = W; it._d = D; const s = stageBase(g, W, D, H, it); return { g, top: H, update(S) { stripUpd(s, it, S); } }; }
});
def('stage_l', {
  cat: 'escenario', name: 'Escenario grande con truss', icon: '🎪', w: 14, d: 8, block: true, stage: true,
  params: [{ k: 'ancho', n: 'Largo', t: 'range', min: 6, max: 40, step: 0.5, d: 14 }, { k: 'fondo', n: 'Ancho (fondo)', t: 'range', min: 4, max: 20, step: 0.5, d: 8 }, { k: 'alto', n: 'Altura', t: 'range', min: 0.3, max: 3, step: 0.1, d: 1.2 }, ...P_COLOR, { k: 'luces', n: 'Luces en el truss', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], d: 'si' }, ...P_STAGE_LIGHTS],
  build(it, ctx) {
    const g = new THREE.Group(), W = it.p.ancho || 14, D = it.p.fondo || 8, H = it.p.alto || 1.2; it._w = W; it._d = D;
    const s = stageBase(g, W, D, H, it);
    const T = Math.min(ctx.interior ? ctx.ceil - 0.6 : H + 8, H + 8) - 0.2, X = W / 2 - 0.2, Z = D / 2 - 0.4;
    trussMesh(g, [new V3(-X, H, Z), new V3(-X, T, Z), new V3(X, T, Z), new V3(X, H, Z)], 0.4);
    trussMesh(g, [new V3(-X, H, -Z), new V3(-X, T, -Z), new V3(X, T, -Z), new V3(X, H, -Z)], 0.4);
    trussMesh(g, [new V3(-X, T, -Z), new V3(-X, T, Z)], 0.4); trussMesh(g, [new V3(X, T, -Z), new V3(X, T, Z)], 0.4);
    const heads = [], nh = Math.max(2, Math.round((W - 3) / 2));
    if (it.p.luces !== 'no') for (let i = 0; i < nh; i++) heads.push(new Head(g, -(W - 4) / 2 + i * (W - 4) / Math.max(1, nh - 1), T - 0.25, Z, { spread: 0.022, soft: 1.3 }));
    const sh = Math.min(5, T - H - 1.2), scr = new Screen(g, Math.max(2, W - 4), sh, 0, H + 0.6 + sh / 2, -Z - 0.2, 'auto'); let lp = null;
    return {
      g, top: H, update(S) {
        stripUpd(s, it, S); scr.update(S, it); lp = stageLightProxy(it, lp);
        heads.forEach((h, i) => { headMove(lp, S, i, nh, _dir); h.aim(_dir[0], _dir[1]); fixtureColor(lp, S, i, _col); h.render(_col, fxInten(lp, S, i) * 1.2, S); });
      }, dispose() { heads.forEach(h => h.dispose()); scr.dispose(); }
    };
  }
});
def('stage_mega', {
  test: 1, desc: 'Escenario de festival con pantallas, cabezas móviles, 2 láseres, CO2 y llamas. Tamaño y efectos se configuran abajo. ▶ Probar dispara el CO2 y las llamas.', cat: 'escenario', name: 'Megaescenario festival', icon: '🏟️', w: 26, d: 12, block: true, stage: true,
  params: [{ k: 'ancho', n: 'Largo', t: 'range', min: 16, max: 60, step: 1, d: 26 }, { k: 'fondo', n: 'Ancho (fondo)', t: 'range', min: 8, max: 25, step: 0.5, d: 12 }, { k: 'alto', n: 'Altura', t: 'range', min: 0.5, max: 4, step: 0.1, d: 1.8 }, ...P_COLOR, { k: 'scr', n: 'Pantallas', t: 'sel', o: SCREEN_MODES, d: 'auto' }, ...P_STAGE_LIGHTS, ...P_STAGE_FX],
  build(it, ctx) {
    const g = new THREE.Group(), H = it.p.alto || 1.8, W = it.p.ancho || 26, D = it.p.fondo || 12; it._w = W; it._d = D;
    const s = stageBase(g, W, D, H, it);
    const zb = -D / 2 + 0.2, zf = D / 2 - 0.5, X = W / 2 - 0.2;
    // tarima del DJ con cabina
    const djz = -D * 0.12; const gb = new GB(); bx(gb, 0, H + 0.6, djz - 1, 7, 1.2, 4); mesh(gb.build(), M.black, g);
    const desk = new GB(); bx(desk, 0, H + 1.75, djz + 0.1, 4, 1.1, 0.8); mesh(desk.build(), M.dark, g);
    const djF = new Screen(g, 4, 1.1, 0, H + 1.85, djz + 0.52, 'eq');
    const TH = Math.min(ctx.interior ? ctx.ceil - 0.5 : H + 14, H + 14);
    const side = TH - H - 1;
    const s1 = new Screen(g, 4, side, -(W / 2 - 2), H + 0.5 + side / 2, zb + 2, it.p.scr || 'auto'), s2 = new Screen(g, 4, side, W / 2 - 2, H + 0.5 + side / 2, zb + 2, it.p.scr || 'auto');
    const cw = Math.min(W - 12, 22), ch = Math.min(7, TH - H - 4);
    const s3 = new Screen(g, Math.max(4, cw), ch, 0, H + 2.6 + ch / 2, zb + 0.3, it.p.scr || 'auto');
    s1.mesh.rotation.y = 0.3; s2.mesh.rotation.y = -0.3; s1.seed = 2; s2.seed = 2; s3.seed = 0;
    trussMesh(g, [new V3(-X, H, zb), new V3(-X, TH, zb), new V3(X, TH, zb), new V3(X, H, zb)], 0.5);
    trussMesh(g, [new V3(-X, H, zf), new V3(-X, TH, zf), new V3(X, TH, zf), new V3(X, H, zf)], 0.5);
    trussMesh(g, [new V3(-X, TH, zb), new V3(-X, TH, zf)], 0.5); trussMesh(g, [new V3(X, TH, zb), new V3(X, TH, zf)], 0.5);
    trussMesh(g, [new V3(-X, H + (TH - H) * 0.62, zf), new V3(X, H + (TH - H) * 0.62, zf)], 0.4);
    const heads = [], nb = Math.max(6, Math.round(W / 2.6)), nw = Math.max(4, Math.round(W / 4.4));
    for (let i = 0; i < nb; i++) heads.push(new Head(g, -(W - 4) / 2 + i * (W - 4) / (nb - 1), TH - 0.3, zf, { spread: 0.02, soft: 1.3 }));
    for (let i = 0; i < nw; i++) heads.push(new Head(g, -(W - 6) / 2 + i * (W - 6) / (nw - 1), H + (TH - H) * 0.62 - 0.25, zf, { spread: 0.18, soft: 2.4, wash: true }));
    let lp = null; const lz = stageLaserProxy(it);
    const lasers = [-(W / 2 - 4), W / 2 - 4].map(x => { const L = laserItem(lz, { interior: false, ceil: 30 }, { floor: true, n: 16 }); L.g.position.set(x, H, D / 2 - 0.6); g.add(L.g); return L; });
    const fx = [];
    for (const f of [-0.46, -0.23, 0.23, 0.46]) fx.push({ x: f * W, k: 'co2' }); for (const f of [-0.35, -0.12, 0.12, 0.35]) fx.push({ x: f * W, k: 'flame' });
    const o = new V3();
    return {
      g, top: H, people: [{ x: 0, y: H + 1.2, z: djz - 0.4, yaw: 0, style: DANCE.dj, shirt: '#111111' }, { x: -W * 0.3, y: H, z: D / 2 - 3, yaw: 0, style: DANCE.gogo }, { x: W * 0.3, y: H, z: D / 2 - 3, yaw: 0, style: DANCE.gogo }],
      update(S, dt) {
        stripUpd(s, it, S); djF.update(S, it); s1.update(S, it); s2.update(S, it); s3.update(S, it);
        lp = stageLightProxy(it, lp); stageLaserProxy(it, lz);
        heads.forEach((h, i) => { const n = i < nb ? nb : nw; headMove(lp, S, i < nb ? i : i - nb, n, _dir); h.aim(_dir[0], _dir[1]); fixtureColor(lp, S, i, _col); h.render(_col, fxInten(lp, S, i) * (i < nb ? 1.3 : 0.9), S); });
        lasers.forEach(L => L.update(S));
        g.updateWorldMatrix(true, false);
        const c2m = it.p.sco2 || 'drop', fim = it.p.sfire || 'drop';
        if (c2m !== 'off' && (S.manual.co2 || it._test > 0 || (c2m === 'drop' && S.party && (S.ev.drop || (S.sec === 'drop' && S.ev.bar && S.secI % 8 === 4))))) { fx.filter(f => f.k === 'co2').forEach((f, k) => { o.set(f.x, H, D / 2 - 0.4).applyMatrix4(g.matrixWorld); Emit.co2(o.x, o.y, o.z, _up); if (!k) Sound.co2(); }); }
        if (fim !== 'off' && (S.manual.flame || (it._test > 0 && it._test--) || (fim === 'drop' && S.party && (S.ev.drop || (S.sec === 'drop' && S.ev.beat && Math.floor(S.beat) % 4 === 0 && S.secI < 8))))) { fx.filter(f => f.k === 'flame').forEach((f, k) => { f.t = 0.6; if (!k) Sound.flame(); }); }
        for (const f of fx) if (f.t > 0) { f.t -= dt; o.set(f.x, H, D / 2 - 0.4).applyMatrix4(g.matrixWorld); Emit.flame(o.x, o.y, o.z, 6, 1.3); S.fire = Math.max(S.fire, 1); }
      }, dispose() { heads.forEach(h => h.dispose()); lasers.forEach(L => L.dispose()); [djF, s1, s2, s3].forEach(x => x.dispose()); }
    };
  }
});
def('dj_booth', {
  cat: 'escenario', name: 'Cabina de DJ', icon: '🎧', w: 4, d: 3, block: true, stage: true, params: [{ k: 'front', n: 'Frontal', t: 'sel', o: [['led', 'Pantalla LED'], ['espejo', 'Espejo'], ['madera', 'Madera']], d: 'led' }, { k: 'alto', n: 'Altura tarima', t: 'range', min: 0, max: 2, step: 0.1, d: 0.6 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = it.p.alto != null ? it.p.alto : 0.6;
    const gb = new GB(); if (H > 0) bx(gb, 0, H / 2, 0, 4, H, 3); mesh(gb.build(), M.black, g);
    const fr = it.p.front || 'led';
    const deskG = new GB(); bx(deskG, 0, H + 0.5, 0.8, 3.4, 1.0, 0.9); const desk = mesh(deskG.build(), fr === 'madera' ? M.wood : fr === 'espejo' ? M.chrome : M.dark, g);
    let scr = null; if (fr === 'led') scr = new Screen(g, 3.3, 0.9, 0, H + 0.5, 1.26, 'eq');
    // platos y mesa
    const top = new GB(); bx(top, -0.95, H + 1.03, 0.75, 0.7, 0.06, 0.55); bx(top, 0.95, H + 1.03, 0.75, 0.7, 0.06, 0.55); bx(top, 0, H + 1.04, 0.75, 0.6, 0.08, 0.5);
    mesh(top.build(), M.metal, g);
    const jog = glowMat(0x00e5ff, 2); for (const x of [-0.95, 0.95]) mesh(new THREE.CircleGeometry(0.18, 20).rotateX(-Math.PI / 2), jog, g, x, H + 1.07, 0.75, false);
    const pads = glowMat(0xff1fd1, 2); for (let i = 0; i < 8; i++) mesh(new THREE.PlaneGeometry(0.05, 0.05).rotateX(-Math.PI / 2), pads, g, -0.21 + (i % 4) * 0.14, H + 1.09, 0.65 + Math.floor(i / 4) * 0.12, false);
    return {
      g, top: H, people: [{ x: 0, y: H, z: 0.1, yaw: 0, style: DANCE.dj, shirt: '#111111' }],
      update(S) { if (scr) scr.update(S, it); jog.color.set(palColor(S.pal, 1)).multiplyScalar(1 + 2 * Math.pow(1 - fract(S.beat), 2)); pads.color.set(palColor(S.pal, Math.floor(S.beat))).multiplyScalar(2.5); },
      dispose() { if (scr) scr.dispose(); }
    };
  }
});
def('catwalk', {
  cat: 'escenario', name: 'Pasarela', icon: '🛤️', w: 2, d: 10, block: true, stage: true, params: [...P_COLOR, { k: 'len', n: 'Largo', t: 'range', min: 2, max: 40, step: 0.5, d: 10 }, { k: 'ancho', n: 'Ancho', t: 'range', min: 1, max: 8, step: 0.5, d: 2 }, { k: 'alto', n: 'Altura', t: 'range', min: 0.2, max: 3, step: 0.1, d: 0.9 }],
  build(it, ctx) {
    const g = new THREE.Group(), L = it.p.len || 10, Wc = it.p.ancho || 2, Hc = it.p.alto || 0.9; it._d = L; it._w = Wc;
    const gb = new GB(); bx(gb, 0, Hc / 2, 0, Wc, Hc, L); mesh(gb.build(), M.black, g);
    mesh(new THREE.PlaneGeometry(Wc - 0.05, L).rotateX(-Math.PI / 2), std(0x0a0a0a, 0.15, 0.6), g, 0, Hc + 0.005, 0);
    const a = glowMat(0xffffff, 3), b2 = glowMat(0xffffff, 3);
    mesh(new THREE.BoxGeometry(0.04, 0.04, L), a, g, Wc / 2, Hc - 0.04, 0, false); mesh(new THREE.BoxGeometry(0.04, 0.04, L), b2, g, -Wc / 2, Hc - 0.04, 0, false);
    return { g, top: Hc, update(S) { fixtureColor(it, S, 0, _col); a.color.copy(_col).multiplyScalar(3 * S.master); fixtureColor(it, S, 1, _col); b2.color.copy(_col).multiplyScalar(3 * S.master); } };
  }
});
def('riser', {
  cat: 'escenario', name: 'Tarima elevada', icon: '⬜', w: 4, d: 4, block: true, params: [{ k: 'ancho', n: 'Largo', t: 'range', min: 1, max: 30, step: 0.5, d: 4 }, { k: 'fondo', n: 'Ancho (fondo)', t: 'range', min: 1, max: 30, step: 0.5, d: 4 }, { k: 'alto', n: 'Altura', t: 'range', min: 0.1, max: 3, step: 0.1, d: 0.5 }, { k: 'mat', n: 'Acabado', t: 'sel', o: [['negro', 'Negro brillo'], ['madera', 'Madera'], ['led', 'Suelo LED']], d: 'negro' }],
  build(it, ctx) {
    const g = new THREE.Group(), W = it.p.ancho || it.p.size || 4, Dd = it.p.fondo || it.p.size || 4, H = it.p.alto || 0.5; it._w = W; it._d = Dd;
    const gb = new GB(); bx(gb, 0, H / 2, 0, W, H, Dd); mesh(gb.build(), M.black, g);
    let led = null;
    if (it.p.mat === 'led') { led = ledFloorMat(Math.max(W, Dd)); mesh(new THREE.PlaneGeometry(W, Dd).rotateX(-Math.PI / 2), led, g, 0, H + 0.01, 0, false); }
    else mesh(new THREE.PlaneGeometry(W, Dd).rotateX(-Math.PI / 2), it.p.mat === 'madera' ? M.wood : std(0x0c0c0c, 0.12, 0.5), g, 0, H + 0.005, 0);
    return { g, top: H, crowd: [{ x0: -W / 2 + 0.4, x1: W / 2 - 0.4, z0: -Dd / 2 + 0.4, z1: Dd / 2 - 0.4, y: H, k: 0.6, yaw: null }], update(S) { if (led) ledFloorUpd(led, S); } };
  }
});
function ledFloorMat(s) {
  return new THREE.ShaderMaterial({ uniforms: { beat: { value: 0 }, t: { value: 0 }, n: { value: s }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, k: { value: 1 }, mode: { value: 0 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform float beat, t, n, k, mode; uniform vec3 c1, c2, c3; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec2 g = vUv*n; vec2 id = floor(g); vec2 f = fract(g);
      float r = h(id + floor(beat)); vec3 c = r < 0.33 ? c1 : r < 0.66 ? c2 : c3;
      float on = mode < 0.5 ? step(0.45, h(id*1.3 + floor(beat*0.5))) : step(0.5, fract(length(id - n*0.5)*0.25 - beat*0.5));
      float pulse = 0.5 + 0.5*pow(1.0 - fract(beat), 2.0);
      float tile = smoothstep(0.0,0.08,f.x)*smoothstep(1.0,0.92,f.x)*smoothstep(0.0,0.08,f.y)*smoothstep(1.0,0.92,f.y);
      vec3 col = c*(0.04 + on*pulse*1.6)*tile*k + vec3(0.02);
      gl_FragColor = vec4(col, 1.0); }`, fog: false });
}
function ledFloorUpd(m, S) { const u = m.uniforms; u.beat.value = S.beat; u.c1.value.set(palColor(S.pal, 0)); u.c2.value.set(palColor(S.pal, 1)); u.c3.value.set(palColor(S.pal, 2)); u.k.value = S.master * (S.party ? 1 : 0.5); u.mode.value = S.sec === 'drop' ? 1 : 0; }
def('stage_steps', {
  cat: 'escenario', name: 'Escalera para escenario', icon: '🪜', w: 1.5, d: 3, block: true, autoH: true, desc: 'Colócala pegada a un escenario, tarima o pasarela, con la flecha del holograma mirando hacia fuera. Si la altura está en «auto», sube justo hasta arriba.',
  params: [{ k: 'ancho', n: 'Ancho', t: 'range', min: 0.8, max: 8, step: 0.1, d: 1.5 }, { k: 'alto', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 4, step: 0.1, d: 0 }, { k: 'bar', n: 'Barandilla', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], d: 'si' }],
  build(it, ctx) {
    let H = it.p.alto || 0;
    if (!H) { const r = it.rot || 0; for (let d = 0.3; d < 8 && !H; d += 0.2) { const h = Club.baseAt(it.x - d * Math.sin(r), it.z - d * Math.cos(r), it); if (h > 0.05) H = h; } H = H || 1; }
    const Wd = it.p.ancho || 1.5, n = Math.max(2, Math.round(H / 0.19)), L = n * 0.28; it._w = Wd; it._d = L;
    const g = new THREE.Group(), gb = new GB();
    for (let i = 0; i < n; i++) { const h = H * (i + 1) / n; bx(gb, 0, h / 2, L / 2 - (i + 0.5) * L / n, Wd, h, L / n); }
    mesh(gb.build(), M.black, g);
    const ln = glowMat(0xffffff, 1.5), lg = new GB(); for (let i = 0; i < n; i++) { const h = H * (i + 1) / n; lg.box(new V3(0, h + 0.005, L / 2 - i * L / n - 0.02), AX.x, AX.y, AX.z, Wd, 0.01, 0.03); }
    mesh(lg.build(), ln, g, 0, 0, 0, false);
    if (it.p.bar !== 'no') { const rb = new GB(); for (const x of [-Wd / 2 + 0.05, Wd / 2 - 0.05]) { rb.cyl(new V3(x, 0.95, L / 2), new V3(x, H + 0.95, -L / 2), 0.03, 6); rb.cyl(new V3(x, 0, L / 2), new V3(x, 0.95, L / 2), 0.025, 6); rb.cyl(new V3(x, H, -L / 2), new V3(x, H + 0.95, -L / 2), 0.025, 6); } mesh(rb.build(), M.chrome, g); }
    return { g, surf(lx, lz) { return Math.abs(lx) < Wd / 2 && Math.abs(lz) <= L / 2 ? H * Math.min(1, Math.ceil((L / 2 - lz) / (L / n)) / n) : null; }, update(S) { ln.color.set(palColor(S.pal, 0)).multiplyScalar(1.2 * S.master); } };
  }
});
def('led_floor', {
  cat: 'escenario', name: 'Pista de baile LED', icon: '🟪', w: 8, d: 8, params: [{ k: 'size', n: 'Tamaño', t: 'range', min: 4, max: 24, step: 1, d: 8 }],
  build(it) { const g = new THREE.Group(), s = it.p.size || 8; it._w = it._d = s; const m = ledFloorMat(s); const p = mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), m, g, 0, 0.02, 0, false); p.renderOrder = 1; return { g, update(S) { ledFloorUpd(m, S); }, dispose() { m.dispose(); } }; }
});

/* ---------- Pantallas ---------- */
def('led_wall', {
  cat: 'pantalla', name: 'Pantalla LED', icon: '📺', w: 6, d: 1, block: true, params: [{ k: 'mode', n: 'Contenido', t: 'sel', o: SCREEN_MODES, d: 'auto' }, { k: 'sw', n: 'Ancho', t: 'range', min: 2, max: 30, step: 0.5, d: 6 }, { k: 'sh', n: 'Alto', t: 'range', min: 1, max: 14, step: 0.5, d: 3.5 }, { k: 'el', n: 'Elevación', t: 'range', min: 0, max: 10, step: 0.5, d: 1.5 }, { k: 'dim', n: 'Brillo', t: 'range', min: 0.2, max: 2, step: 0.1, d: 1 }],
  build(it, ctx) {
    const g = new THREE.Group(), W = it.p.sw || 6, H = it.p.sh || 3.5, E = it.p.el != null ? it.p.el : 1.5; it._w = W;
    mesh(new THREE.BoxGeometry(W + 0.2, H + 0.2, 0.25), M.black, g, 0, E + H / 2, -0.15);
    const s = new Screen(g, W, H, 0, E + H / 2, 0, it.p.mode || 'auto');
    if (E > 0) { const gb = new GB(); for (const x of [-W / 2 + 0.3, W / 2 - 0.3]) { bx(gb, x, E / 2, -0.15, 0.2, E, 0.2); bx(gb, x, 0.03, -0.15, 0.6, 0.06, 1.2); } mesh(gb.build(), M.dark, g); }
    return { g, update(S) { s.update(S, it); S.screen += W * H * 0.02; }, dispose() { s.dispose(); } };
  }
});
def('led_cube', {
  cat: 'pantalla', name: 'Cubo LED colgante', icon: '🧊', w: 3, d: 3, hang: true, params: [{ k: 'mode', n: 'Contenido', t: 'sel', o: SCREEN_MODES, d: 'auto' }, { k: 'size', n: 'Tamaño', t: 'range', min: 1.5, max: 6, step: 0.5, d: 3 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), s = it.p.size || 3, H = mountH(it, ctx, 8) - s / 2 - 0.4;
    const cube = new THREE.Group(); cube.position.y = H; g.add(cube);
    const scr = [];
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.rotation.y = i * Math.PI / 2; cube.add(p); const sc = new Screen(p, s, s, 0, 0, s / 2, it.p.mode || 'auto'); sc.seed = i; scr.push(sc); }
    mesh(new THREE.BoxGeometry(s * 0.99, 0.05, s * 0.99), M.black, cube, 0, -s / 2, 0); mesh(new THREE.BoxGeometry(s * 0.99, 0.05, s * 0.99), M.black, cube, 0, s / 2, 0);
    const gb = new GB(); gb.cyl(new V3(0, H + s / 2, 0), new V3(0, ctx.interior ? ctx.ceil : H + s / 2 + 3, 0), 0.03, 6); mesh(gb.build(), M.dark, g);
    if (!ctx.interior) trussMesh(g, [new V3(-s, 0, 0), new V3(-s, H + s / 2 + 3, 0), new V3(s, H + s / 2 + 3, 0), new V3(s, 0, 0)], 0.3);
    return { g, update(S, dt) { cube.rotation.y += dt * 0.25; scr.forEach(x => x.update(S, it)); S.screen += s * s * 0.08; }, dispose() { scr.forEach(x => x.dispose()); } };
  }
});
def('led_col', {
  cat: 'pantalla', name: 'Columna LED', icon: '🛢️', w: 2, d: 2, block: true, desc: 'Columna de pantalla LED. Puedes escribir un nombre en vertical y animarlo.',
  params: [{ k: 'txt', n: 'Texto en vertical (vacío = sin texto)', t: 'text', d: '' }, { k: 'anim', n: 'Animación del texto', t: 'sel', o: [['subir', 'Sube sin parar'], ['bajar', 'Baja sin parar'], ['fijo', 'Fijo'], ['latido', 'Late con la música'], ['parpadeo', 'Parpadea al ritmo'], ['letras', 'Letra a letra'], ['escaner', 'Barrido de luz'], ['ola', 'Ola de color'], ['arcoiris', 'Arcoíris'], ['glitch', 'Glitch']], d: 'subir' },
    { k: 'tcol', n: 'Color del texto', t: 'sel', o: [['paleta', 'Paleta de la sala'], ['fijo', 'Color a elegir'], ['blanco', 'Blanco'], ['arcoiris', 'Arcoíris']], d: 'paleta' }, { k: 'color', n: 'Color', t: 'color', d: '#ff1fd1', show: p => p.tcol === 'fijo' },
    { k: 'tvel', n: 'Velocidad de la animación', t: 'range', min: 0.1, max: 3, step: 0.1, d: 1 }, { k: 'veces', n: 'Repeticiones alrededor', t: 'range', min: 1, max: 4, step: 1, d: 2 },
    { k: 'tfondo', n: 'Fondo con texto', t: 'sel', o: [['tenue', 'Vídeo suave'], ['efecto', 'Vídeo a tope'], ['negro', 'Negro']], d: 'tenue' },
    { k: 'mode', n: 'Vídeo de fondo', t: 'sel', o: SCREEN_MODES, d: 'auto' }, { k: 'alto', n: 'Altura', t: 'range', min: 2, max: 14, step: 0.5, d: 4 }, { k: 'radio', n: 'Grosor', t: 'range', min: 0.3, max: 2, step: 0.05, d: 0.6 }, { k: 'dim', n: 'Brillo', t: 'range', min: 0.2, max: 2, step: 0.1, d: 1 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = Math.min(it.p.alto || 4, ctx.interior ? ctx.ceil - ctx.base : 99), R = it.p.radio || 0.6; it._w = it._d = Math.ceil(R * 2 + 0.6);
    const s = new Screen(g, 3.5, H, 0, H / 2, 0, it.p.mode || 'auto', new THREE.CylinderGeometry(R, R, H, 40, 1, true));
    s.mat.uniforms.aspect.value = TAU * R / H;
    mesh(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.1, 40), M.black, g, 0, 0.05, 0); mesh(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.1, 40), M.black, g, 0, H, 0);
    const txt = (it.p.txt || '').toUpperCase().replace(/\s+/g, ' ').trim().slice(0, 16);
    let tm = null;
    if (txt) {
      const n = txt.length, cv = document.createElement('canvas'); cv.width = 128; cv.height = 128 * n; const x = cv.getContext('2d');
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 104px "Arial Black", Arial';
      for (let i = 0; i < n; i++) x.fillText(txt[i], 64, 128 * i + 68);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.wrapT = THREE.RepeatWrapping;
      const circ = TAU * R / (it.p.veces || 2), cell = H / n;
      tm = new THREE.ShaderMaterial({ uniforms: { tx: { value: tex }, t: { value: 0 }, beat: { value: 0 }, m: { value: 0 }, c: { value: new THREE.Color() }, k: { value: 1 }, rep: { value: it.p.veces || 2 }, asp: { value: circ / cell }, n: { value: n }, rb: { value: 0 } }, vertexShader: SCREEN_VERT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
        fragmentShader: `uniform sampler2D tx; uniform float t, beat, m, k, rep, asp, n, rb; uniform vec3 c; varying vec2 vUv;
        vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0, 0.0, 1.0); }
        void main(){
          float u = fract(vUv.x * rep); u = (u - 0.5) * asp * 0.9 + 0.5; if (u < 0.0 || u > 1.0) discard;
          float v = vUv.y, sc = 0.0;
          if (m < 0.5) sc = -t*0.15; else if (m < 1.5) sc = t*0.15;
          float vv = fract(v + sc + (m > 8.5 ? step(0.92, fract(sin(floor(t*12.0)*7.3)*91.0)) * 0.03 : 0.0));
          float uu = u + (m > 8.5 ? (fract(sin(floor(t*20.0 + vv*30.0)*3.1)*55.0) - 0.5) * 0.08 * step(0.85, fract(t*0.7)) : 0.0);
          float a = texture2D(tx, vec2(uu, vv)).a;
          float li = floor((1.0 - vv) * n);
          float br = 1.0; vec3 col = c;
          if (m > 2.5 && m < 3.5) br = 0.5 + 1.2 * pow(1.0 - fract(beat), 2.0);
          else if (m > 3.5 && m < 4.5) br = fract(beat) < 0.5 ? 1.4 : 0.15;
          else if (m > 4.5 && m < 5.5) br = li <= mod(floor(beat), n + 3.0) ? 1.3 : 0.06;
          else if (m > 5.5 && m < 6.5) br = 0.35 + 1.4 * smoothstep(0.12, 0.0, abs(fract(t*0.4) - (1.0 - v)));
          else if (m > 6.5 && m < 7.5) col = mix(c, hue(fract(v*0.8 - t*0.3)), 0.6);
          if (rb > 0.5 || (m > 7.5 && m < 8.5)) col = hue(fract(li / n + t*0.15));
          gl_FragColor = vec4(col * a * br * k * 2.4, 1.0);
        }` });
      const ov = mesh(new THREE.CylinderGeometry(R + 0.01, R + 0.01, H, 40, 1, true), tm, g, 0, H / 2, 0, false); ov.renderOrder = 6; ov.rotation.y = -Math.PI / (it.p.veces || 2);
    }
    const AN = { subir: 0, bajar: 1, fijo: 2, latido: 3, parpadeo: 4, letras: 5, escaner: 6, ola: 7, arcoiris: 8, glitch: 9 };
    return {
      g, update(S) {
        s.update(S, it);
        if (tm) {
          const f = it.p.tfondo || 'tenue'; s.mat.uniforms.bright.value *= f === 'negro' ? 0 : f === 'tenue' ? 0.3 : 1;
          const u = tm.uniforms; u.t.value = S.t * (it.p.tvel || 1); u.beat.value = S.beat; u.m.value = AN[it.p.anim || 'subir'];
          const tc = it.p.tcol || 'paleta'; u.rb.value = tc === 'arcoiris' ? 1 : 0;
          if (tc === 'fijo') u.c.value.set(it.p.color || '#ff1fd1'); else if (tc === 'blanco') u.c.value.setRGB(1, 1, 1); else u.c.value.set(palColor(S.pal, Math.floor(S.beat / 4)));
          u.k.value = (it.p.dim || 1) * S.master;
        }
      }, dispose() { s.dispose(); if (tm) { tm.uniforms.tx.value.dispose(); tm.dispose(); } }
    };
  }
});

/* ---------- Efectos ---------- */
def('fog_low', { desc: 'Humo denso que se arrastra por el suelo, como hielo seco. Se tiñe con los colores de la sala.',
  cat: 'efectos', name: 'Humo bajo (hielo seco)', icon: '🌫️', w: 1, d: 1, params: [{ k: 'dens', n: 'Cantidad', t: 'range', min: 0.2, max: 2, step: 0.1, d: 1 }, { k: 'trig', n: 'Cuándo', t: 'sel', o: [['siempre', 'Siempre'], ['break', 'En los parones (break)'], ['drop', 'En el drop']], d: 'siempre' }],
  build(it, ctx) {
    const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.6, 0.35, 0.4), M.dark, g, 0, 0.18, 0); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8).rotateX(Math.PI / 2), M.metal, g, 0, 0.15, 0.28);
    let acc = 0; const o = new V3();
    return {
      g, update(S, dt) {
        const tr = it.p.trig || 'siempre'; const on = S.manual.co2 || (S.party && (tr === 'siempre' || (tr === 'break' && (S.sec === 'break' || S.sec === 'build')) || (tr === 'drop' && S.sec === 'drop')));
        if (!on) return; acc += dt * 10 * (it.p.dens || 1) * (QN() >= 2 ? 1 : 0.5);
        g.updateWorldMatrix(true, false); _v2.set(0, 0, 1).transformDirection(g.matrixWorld);
        while (acc > 1) { acc--; o.set(0, 0.2, 0.4).applyMatrix4(g.matrixWorld); const c = _col.set(palColor(S.pal, (Math.random() * 3) | 0)).lerp(_col2.setRGB(0.8, 0.8, 0.85), 0.6).multiplyScalar(0.55); FX.smoke.emit(o.x, 0.15, o.z, _v2.x * (2 + Math.random() * 2) + (Math.random() - 0.5) * 1.5, 0.05, _v2.z * (2 + Math.random() * 2) + (Math.random() - 0.5) * 1.5, c, 7 + Math.random() * 4, 1.2, -0.02, 0.35, 0.55, 0.32); }
      }
    };
  }
});
def('hazer', { desc: 'Llena la sala de una neblina fina que hace que los haces de luz y los láseres se vean mucho más.',
  cat: 'efectos', name: 'Máquina de haze', icon: '🌁', w: 1, d: 1, params: [{ k: 'dens', n: 'Densidad', t: 'range', min: 0.2, max: 2, step: 0.1, d: 1 }],
  build(it) { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.5, 0.4, 0.6), M.dark, g, 0, 0.2, 0); let acc = 0; const o = new V3(); return { g, update(S, dt) { S.hazeAdd += (it.p.dens || 1) * 0.35; if (!S.party) return; acc += dt * 1.5 * (it.p.dens || 1); g.updateWorldMatrix(true, false); while (acc > 1) { acc--; o.set(0, 0.5, 0).applyMatrix4(g.matrixWorld); FX.smoke.emit(o.x, o.y, o.z, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), _col.setRGB(0.25, 0.25, 0.3), 10, 3, -0.05, 0.3, 1.2, 0.12); } } }; }
});
def('co2', { desc: 'Chorro blanco de CO2 hacia arriba durante un segundo. Ponlos en fila delante del escenario.', test: 1,
  cat: 'efectos', name: 'Chorro de CO2', icon: '❄️', w: 1, d: 1, params: [P_TRIG, { k: 'ang', n: 'Ángulo', t: 'range', min: -60, max: 60, step: 5, d: 0 }],
  build(it) {
    const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.4, 12), M.dark, g, 0, 0.2, 0); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), M.metal, g, 0, 0.5, 0);
    let t = 0; const o = new V3(), d = new V3();
    return { g, update(S, dt) { if (trigFire(it, S, 'co2')) { if (t <= 0) Sound.co2(); t = it.p.trig === 'siempre' ? 0.05 : 0.9; } if (t > 0) { t -= dt; g.updateWorldMatrix(true, false); o.set(0, 0.65, 0).applyMatrix4(g.matrixWorld); d.set(Math.sin((it.p.ang || 0) * DEG), Math.cos((it.p.ang || 0) * DEG), 0).transformDirection(g.matrixWorld); if (Math.random() < 0.6) Emit.co2(o.x, o.y, o.z, d); } } };
  }
});
def('flame', { desc: 'Columna de fuego. Pruébalo con ▶ Probar o con 🔥 en el lateral.', test: 1,
  cat: 'efectos', name: 'Lanzallamas', icon: '🔥', w: 1, d: 1, params: [P_TRIG, { k: 'alto', n: 'Altura de llama', t: 'range', min: 2, max: 10, step: 0.5, d: 4 }],
  build(it) {
    const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), M.dark, g, 0, 0.25, 0); mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.4, 10), M.metal, g, 0, 0.7, 0);
    const pilot = glowMat(0x3a6aff, 2); mesh(new THREE.SphereGeometry(0.05, 8, 6), pilot, g, 0, 0.93, 0, false);
    let t = 0; const o = new V3();
    return { g, update(S, dt) { if (trigFire(it, S, 'flame')) { if (t <= 0.2) Sound.flame(); t = 0.55; } if (t > 0) { t -= dt; g.updateWorldMatrix(true, false); o.set(0, 0.95, 0).applyMatrix4(g.matrixWorld); Emit.flame(o.x, o.y, o.z, (it.p.alto || 5) * 1.1, 1.1); S.fire = Math.max(S.fire, 1); S.firePos = o; } } };
  }
});
def('sparkular', { desc: 'Fuente de chispas frías (sin calor) durante unos segundos.', test: 1,
  cat: 'efectos', name: 'Chispas frías', icon: '🎇', w: 1, d: 1, params: [P_TRIG, { k: 'alto', n: 'Altura', t: 'range', min: 1, max: 6, step: 0.5, d: 3 }, { k: 'dur', n: 'Duración (s)', t: 'range', min: 1, max: 10, step: 0.5, d: 4 }],
  build(it) {
    const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.4, 0.3, 0.4), M.dark, g, 0, 0.15, 0);
    let t = 0; const o = new V3();
    return { g, update(S, dt) { if (trigFire(it, S, 'pyro')) { if (t <= 0) Sound.sparkle(); t = it.p.trig === 'siempre' ? 0.1 : (it.p.dur || 4); } if (t > 0) { t -= dt; g.updateWorldMatrix(true, false); o.set(0, 0.32, 0).applyMatrix4(g.matrixWorld); Emit.sparkFountain(o.x, o.y, o.z, (it.p.alto || 3) * 2.2, _col.setRGB(1, 0.8, 0.45), QN() >= 2 ? 14 : 7); S.fire = Math.max(S.fire, 0.4); } } };
  }
});
def('confetti', { desc: 'Dispara una nube de confeti que cae despacio sobre el público.', test: 1,
  cat: 'efectos', name: 'Cañón de confeti', icon: '🎊', w: 1, d: 1, params: [P_TRIG, { k: 'cc', n: 'Colores', t: 'sel', o: [['paleta', 'Paleta de la sala'], ['multi', 'Multicolor'], ['oro', 'Dorado'], ['plata', 'Plateado']], d: 'multi' }, { k: 'ang', n: 'Ángulo', t: 'range', min: 0, max: 60, step: 5, d: 15 }],
  build(it) {
    const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), M.dark, g, 0, 0.2, 0);
    const tube = new THREE.Group(); tube.position.y = 0.4; g.add(tube); mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.9, 12), M.metal, tube, 0, 0.45, 0);
    const o = new V3(), d = new V3();
    return { g, update(S) { tube.rotation.x = (it.p.ang || 15) * DEG; if (trigFire(it, S, 'confetti') && it.p.trig !== 'siempre') { tube.updateWorldMatrix(true, false); o.set(0, 0.95, 0).applyMatrix4(tube.matrixWorld); d.set(0, 1, 0).transformDirection(tube.matrixWorld); const cc = it.p.cc || 'multi'; const n = QN() >= 2 ? 260 : 140; if (cc === 'oro' || cc === 'plata') { for (let i = 0; i < n; i++) { const s = 10 + Math.random() * 10; const c = cc === 'oro' ? _col.setHSL(0.12, 0.8, 0.45 + Math.random() * 0.3) : _col.setHSL(0.6, 0.1, 0.6 + Math.random() * 0.3); FX.confetti.emit(o.x, o.y, o.z, d.x * s + (Math.random() - 0.5) * 5, d.y * s + (Math.random() - 0.5) * 5, d.z * s + (Math.random() - 0.5) * 5, c, 7 + Math.random() * 5, 0.22, 1.2, 2.2, 0, 1, 3 + Math.random() * 6); } } else Emit.confetti(o.x, o.y, o.z, d, n, cc === 'paleta' ? S.pal : null); Sound.pop(); } } };
  }
});
def('bubbles', { desc: 'Suelta burbujas sin parar mientras hay fiesta.',
  cat: 'efectos', name: 'Máquina de burbujas', icon: '🫧', w: 1, d: 1, params: [{ k: 'dens', n: 'Cantidad', t: 'range', min: 0.2, max: 2, step: 0.1, d: 1 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = ctx.interior ? Math.min(ctx.ceil - 0.6, 4) : 3; trussMesh(g, [new V3(0, 0, 0), new V3(0, H, 0)], 0.25); mesh(new THREE.BoxGeometry(0.5, 0.35, 0.4), M.dark, g, 0, H + 0.15, 0);
    let acc = 0; const o = new V3();
    return { g, update(S, dt) { if (!S.party) return; acc += dt * 12 * (it.p.dens || 1); g.updateWorldMatrix(true, false); while (acc > 1) { acc--; o.set(0, H + 0.1, 0.3).applyMatrix4(g.matrixWorld); _v2.set((Math.random() - 0.5) * 2, 0.3 + Math.random(), 1.5 + Math.random() * 2).transformDirection(g.matrixWorld); FX.sparks.emit(o.x, o.y, o.z, _v2.x * 1.5, _v2.y * 1.5, _v2.z * 1.5, _col.set(palColor(S.pal, Math.random() * 4 | 0)).multiplyScalar(0.35), 6 + Math.random() * 4, 0.12 + Math.random() * 0.15, 0.08, 0.4, 0, 0.8); } } };
  }
});
/* ---------- Pirotecnia ---------- */
def('gerb', { desc: 'Volcán de chispas doradas hacia arriba.', test: 1,
  cat: 'piro', name: 'Volcán pirotécnico', icon: '🌋', w: 1, d: 1, params: [P_TRIG, { k: 'alto', n: 'Altura', t: 'range', min: 2, max: 15, step: 0.5, d: 6 }, { k: 'color', n: 'Color', t: 'color', d: '#ffc46b' }],
  build(it) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.3, 10), M.dark, g, 0, 0.15, 0); let t = 0; const o = new V3(); return { g, update(S, dt) { if (trigFire(it, S, 'pyro')) { if (t <= 0) Sound.sparkle(); t = it.p.trig === 'siempre' ? 0.1 : 2.5; } if (t > 0) { t -= dt; g.updateWorldMatrix(true, false); o.set(0, 0.3, 0).applyMatrix4(g.matrixWorld); Emit.sparkFountain(o.x, o.y, o.z, (it.p.alto || 6) * 1.6, _col.set(it.p.color || '#ffc46b'), QN() >= 2 ? 22 : 11); S.fire = Math.max(S.fire, 0.8); } } }; }
});
def('waterfall', { desc: 'Cortina de chispas que cae desde arriba durante unos segundos.', test: 1,
  cat: 'piro', name: 'Cascada de chispas', icon: '🌠', w: 6, d: 1, hang: true, params: [P_TRIG, { k: 'len', n: 'Ancho', t: 'range', min: 2, max: 20, step: 1, d: 6 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) { const g = new THREE.Group(), L = it.p.len || 6, H = mountH(it, ctx, 8); it._w = L; trussMesh(g, [new V3(-L / 2, H, 0), new V3(L / 2, H, 0)], 0.3); if (!ctx.interior) { trussMesh(g, [new V3(-L / 2, 0, 0), new V3(-L / 2, H, 0)], 0.3); trussMesh(g, [new V3(L / 2, 0, 0), new V3(L / 2, H, 0)], 0.3); } let t = 0; const o = new V3(); return { g, update(S, dt) { if (trigFire(it, S, 'pyro')) { if (t <= 0) Sound.sparkle(); t = it.p.trig === 'siempre' ? 0.1 : 6; } if (t > 0) { t -= dt; g.updateWorldMatrix(true, false); const n = Math.round(L * (QN() >= 2 ? 3 : 1.5)); for (let i = 0; i < n; i++) { o.set((Math.random() - 0.5) * L, H - 0.2, 0).applyMatrix4(g.matrixWorld); FX.sparks.emit(o.x, o.y, o.z, (Math.random() - 0.5) * 0.4, -Math.random() * 0.5, (Math.random() - 0.5) * 0.4, _col.setRGB(1, 0.75, 0.4), 1.5 + Math.random() * 1.2, 0.1 + Math.random() * 0.08, 6, 1.5, 0, 1); } S.fire = Math.max(S.fire, 0.6); } } }; }
});
def('mine', { desc: 'Explosión de estrellas de colores hacia arriba con estruendo.', test: 1,
  cat: 'piro', name: 'Mina de estrellas', icon: '💥', w: 1, d: 1, params: [P_TRIG, { k: 'cc', n: 'Colores', t: 'sel', o: [['paleta', 'Paleta de la sala'], ['multi', 'Multicolor'], ['oro', 'Dorado']], d: 'multi' }],
  build(it) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.4, 10), M.dark, g, 0, 0.2, 0); const o = new V3(); return { g, update(S) { if (trigFire(it, S, 'pyro') && it.p.trig !== 'siempre') { g.updateWorldMatrix(true, false); o.set(0, 0.4, 0).applyMatrix4(g.matrixWorld); const n = QN() >= 2 ? 90 : 50; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.random() * 0.35, sp = 14 + Math.random() * 10; const c = it.p.cc === 'oro' ? _col.setRGB(1, 0.75, 0.35) : it.p.cc === 'paleta' ? _col.set(palColor(S.pal, i)) : _col.setHSL(Math.random(), 1, 0.55); FX.sparks.emit(o.x, o.y, o.z, Math.cos(a) * r * sp, sp, Math.sin(a) * r * sp, c, 1.4 + Math.random() * 0.8, 0.35, 9.8, 0.8, 0, 1); } Sound.boom(40); S.fire = Math.max(S.fire, 1); } } }; }
});
def('fireworks', { desc: 'Lanza cohetes al cielo (mejor al aire libre). «Espectáculo continuo» los lanza durante toda la fiesta.', test: 1,
  cat: 'piro', name: 'Lanzador de fuegos artificiales', icon: '🎆', w: 2, d: 2, params: [{ k: 'trig', n: 'Disparo', t: 'sel', o: [['drop', 'En el drop'], ['c8', 'Cada 8 compases'], ['show', 'Espectáculo continuo'], ['manual', 'Solo con botón']], d: 'drop' }, { k: 'fw', n: 'Tipo', t: 'sel', o: FW_TYPES, d: 'mix' }, { k: 'color', n: 'Color', t: 'color', d: '#ff2d55' }, { k: 'n', n: 'Cohetes por disparo', t: 'range', min: 1, max: 12, step: 1, d: 5 }],
  build(it) {
    const g = new THREE.Group(); const gb = new GB(); for (let i = 0; i < 9; i++) gb.cyl(new V3((i % 3 - 1) * 0.4, 0, (Math.floor(i / 3) - 1) * 0.4), new V3((i % 3 - 1) * 0.4, 0.7, (Math.floor(i / 3) - 1) * 0.4), 0.12, 8); mesh(gb.build(), std(0x7a1a1a, 0.7), g);
    let q = 0, next = 0; const o = new V3();
    return { g, update(S, dt) { const tr = it.p.trig || 'drop'; if (it._test > 0 && it._test--) q += it.p.n || 5;
      if (S.manual.fw || (S.party && ((tr === 'drop' && (S.ev.drop || (S.sec === 'drop' && S.ev.bar && S.secI % 4 === 0))) || (tr === 'c8' && S.ev.bar && S.bar % 8 === 0)))) q += it.p.n || 5; if (tr === 'show' && S.party && Math.random() < dt * 0.8) q++; next -= dt; if (q > 0 && next <= 0) { q--; next = 0.25 + Math.random() * 0.3; g.updateWorldMatrix(true, false); o.set((Math.random() - 0.5), 0.8, (Math.random() - 0.5)).applyMatrix4(g.matrixWorld); Fireworks.launch(o.x, o.y, o.z, it.p.fw || 'mix', Math.random() < 0.5 ? it.p.color : null); } } };
  }
});
def('comet', { desc: 'Cinco cometas brillantes en abanico.', test: 1,
  cat: 'piro', name: 'Cometas', icon: '☄️', w: 1, d: 1, params: [P_TRIG, { k: 'color', n: 'Color', t: 'color', d: '#ffffff' }, { k: 'ang', n: 'Abertura', t: 'range', min: 0, max: 45, step: 5, d: 20 }],
  build(it) { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.6, 0.3, 0.3), M.dark, g, 0, 0.15, 0); const shots = []; const o = new V3(); return { g, update(S, dt) { if (trigFire(it, S, 'pyro') && it.p.trig !== 'siempre') { g.updateWorldMatrix(true, false); for (let i = 0; i < 5; i++) { const a = (i - 2) * (it.p.ang || 20) * DEG / 2; o.set(0, 0.3, 0).applyMatrix4(g.matrixWorld); _v2.set(Math.sin(a), Math.cos(a), 0).transformDirection(g.matrixWorld).multiplyScalar(26); shots.push({ p: o.clone(), v: _v2.clone(), t: 1.4 + i * 0.05 }); } Sound.sfxNoise(0.6, 'bandpass', 3000, 800, 0.2, 2); } for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t -= dt; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); for (let k = 0; k < 3; k++) FX.sparks.emit(s.p.x, s.p.y, s.p.z, (Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5), _col.set(it.p.color || '#ffffff'), 0.5, 0.3, 2, 1, 0, 1); if (s.t <= 0) shots.splice(i, 1); } } }; }
});

/* ---------- Bailarines ---------- */
def('podium', {
  cat: 'baile', name: 'Podio gogó', icon: '💃', w: 2, d: 2, block: true, params: [...P_COLOR, { k: 'estilo', n: 'Baile', t: 'sel', o: STYLE_DANCE, d: 'gogo' }, { k: 'alto', n: 'Altura', t: 'range', min: 0.4, max: 3, step: 0.1, d: 1.2 }],
  build(it) {
    const g = new THREE.Group(), H = it.p.alto || 1.2;
    mesh(new THREE.CylinderGeometry(0.85, 0.95, H, 24), M.black, g, 0, H / 2, 0);
    const m = glowMat(0xff1fd1, 3); mesh(new THREE.TorusGeometry(0.86, 0.03, 6, 40).rotateX(Math.PI / 2), m, g, 0, H - 0.04, 0, false); mesh(new THREE.TorusGeometry(0.96, 0.03, 6, 40).rotateX(Math.PI / 2), m, g, 0, 0.06, 0, false);
    const top = mesh(new THREE.CircleGeometry(0.84, 24).rotateX(-Math.PI / 2), glowMat(0xffffff, 0.4), g, 0, H + 0.005, 0, false);
    return { g, top: H, people: [{ x: 0, y: H, z: 0, yaw: 0, style: DANCE[it.p.estilo || 'gogo'], shirt: '#111111', pants: '#e8e8e8' }], update(S) { fixtureColor(it, S, 0, _col); m.color.copy(_col).multiplyScalar(3 * S.master); top.material.color.copy(_col).multiplyScalar(0.35 + 0.6 * Math.pow(1 - fract(S.beat), 2)); } };
  }
});
def('cage', {
  cat: 'baile', name: 'Jaula gogó', icon: '🪤', w: 2, d: 2, block: true, params: [{ k: 'estilo', n: 'Baile', t: 'sel', o: STYLE_DANCE, d: 'gogo' }, { k: 'h', n: 'Altura colgada', t: 'range', min: 0, max: 8, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), Y = it.p.h || 0;
    const gb = new GB(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; gb.cyl(new V3(Math.cos(a) * 0.9, Y + 0.15, Math.sin(a) * 0.9), new V3(Math.cos(a) * 0.9, Y + 2.6, Math.sin(a) * 0.9), 0.02, 4); }
    mesh(gb.build(), M.gold, g);
    mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.15, 24), M.black, g, 0, Y + 0.07, 0); mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 24), M.gold, g, 0, Y + 2.65, 0);
    if (Y > 0) { const c = new GB(); c.cyl(new V3(0, Y + 2.7, 0), new V3(0, ctx.interior ? ctx.ceil : Y + 6, 0), 0.03, 6); mesh(c.build(), M.dark, g); }
    return { g, top: Y + 0.15, people: [{ x: 0, y: Y + 0.15, z: 0, yaw: 0, style: DANCE[it.p.estilo || 'gogo'], shirt: '#b026ff' }] };
  }
});
def('dancers', {
  cat: 'baile', name: 'Cuerpo de baile', icon: '🕺', w: 5, d: 2, params: [{ k: 'estilo', n: 'Baile', t: 'sel', o: STYLE_DANCE, d: 'shuffle' }, { k: 'n', n: 'Bailarines', t: 'range', min: 2, max: 10, step: 1, d: 4 }, { k: 'ropa', n: 'Vestuario', t: 'color', d: '#ffffff' }, { k: 'sobre', n: 'Encima de', t: 'sel', o: [['suelo', 'El suelo'], ['auto', 'Escenario (auto)']], d: 'auto' }],
  build(it, ctx) { const g = new THREE.Group(), n = it.p.n || 4; it._w = n * 1.2; const y = 0; const ppl = []; for (let i = 0; i < n; i++) ppl.push({ x: (i - (n - 1) / 2) * 1.2, y, z: 0, yaw: 0, style: DANCE[it.p.estilo || 'shuffle'], shirt: it.p.ropa || '#ffffff', pants: '#111111', phase: 0 }); return { g, people: ppl }; }
});
def('led_dancers', {
  cat: 'baile', name: 'Bailarines LED', icon: '🧑‍🎤', w: 4, d: 2, params: [{ k: 'n', n: 'Bailarines', t: 'range', min: 1, max: 8, step: 1, d: 3 }, { k: 'color', n: 'Color del traje', t: 'color', d: '#00e5ff' }, { k: 'estilo', n: 'Baile', t: 'sel', o: STYLE_DANCE, d: 'robot' }],
  build(it, ctx) { const g = new THREE.Group(), n = it.p.n || 3; it._w = n * 1.3; const ppl = []; for (let i = 0; i < n; i++) ppl.push({ x: (i - (n - 1) / 2) * 1.3, y: 0, z: 0, yaw: 0, style: DANCE[it.p.estilo || 'robot'], shirt: it.p.color || '#00e5ff', pants: it.p.color || '#00e5ff', skin: '#222222', hair: '#111111', glow: 1, phase: 0 }); return { g, people: ppl }; }
});
def('aerial', {
  cat: 'baile', name: 'Acróbata en aro aéreo', icon: '🤸', w: 2, d: 2, hang: true, params: [{ k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 20, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 8) - 2.2;
    const hoop = new THREE.Group(); hoop.position.y = H; g.add(hoop);
    mesh(new THREE.TorusGeometry(0.85, 0.035, 8, 40), M.chrome, hoop, 0, 0, 0);
    const lm = glowMat(0xffffff, 2); mesh(new THREE.TorusGeometry(0.85, 0.015, 4, 60), lm, hoop, 0, 0, 0.04, false);
    const gb = new GB(); gb.cyl(new V3(0, H + 0.85, 0), new V3(0, ctx.interior ? ctx.ceil : H + 4, 0), 0.012, 4); mesh(gb.build(), M.dark, g);
    if (!ctx.interior) trussMesh(g, [new V3(-2, 0, 0), new V3(-2, H + 4, 0), new V3(2, H + 4, 0), new V3(2, 0, 0)], 0.3);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new V3(), sc = new V3(1, 1, 1); let idx = [];
    return {
      g, people: [{ x: 0, y: H - 0.85, z: 0, yaw: 0, style: DANCE.aereo, shirt: '#ffd000', pants: '#ffd000' }], onPeople(ix) { idx = ix; },
      update(S) { hoop.rotation.y = S.t * 0.6; lm.color.set(palColor(S.pal, Math.floor(S.beat / 4))).multiplyScalar(2.5); g.updateWorldMatrix(true, false); hoop.updateWorldMatrix(false, false); p.set(0, -0.85, 0).applyMatrix4(hoop.matrixWorld); hoop.getWorldQuaternion(q); m.compose(p, q, sc); if (idx[0] != null) People.setMatrix(idx[0], m); }
    };
  }
});
def('stilts', {
  cat: 'baile', name: 'Zancudo animador', icon: '🦩', w: 1, d: 1, params: [{ k: 'ropa', n: 'Vestuario', t: 'color', d: '#ff1fd1' }],
  build(it) { const g = new THREE.Group(); const gb = new GB(); gb.cyl(new V3(-0.1, 0, 0), new V3(-0.1, 1.2, 0), 0.03, 6); gb.cyl(new V3(0.1, 0, 0), new V3(0.1, 1.2, 0), 0.03, 6); mesh(gb.build(), M.metal, g); const pnt = mesh(new THREE.CylinderGeometry(0.16, 0.4, 1.25, 12, 1, true), std(it.p.ropa || '#ff1fd1', 0.5, 0.2, { side: THREE.DoubleSide }), g, 0, 0.65, 0); return { g, people: [{ x: 0, y: 1.2, z: 0, yaw: 0, style: DANCE.zancos, shirt: it.p.ropa || '#ff1fd1', pants: it.p.ropa || '#ff1fd1', scale: 1.05 }] }; }
});
def('firedancer', {
  cat: 'baile', name: 'Malabarista de fuego', icon: '🪔', w: 2, d: 2, params: [],
  build(it, ctx) { const g = new THREE.Group(), o = new V3(), y = 0; return { g, people: [{ x: 0, y, z: 0, yaw: 0, style: DANCE.latino, shirt: '#2a1a10' }], update(S) { g.updateWorldMatrix(true, false); for (const s of [-1, 1]) { const a = S.t * 7 * s; o.set(Math.cos(a) * 0.8 * s, y + 1.3 + Math.sin(a) * 0.8, 0.35).applyMatrix4(g.matrixWorld); for (let k = 0; k < 3; k++) FX.sparks.emit(o.x, o.y, o.z, (Math.random() - 0.5) * 0.4, 0.6, (Math.random() - 0.5) * 0.4, _col.setRGB(1, 0.45 + Math.random() * 0.3, 0.1), 0.35, 0.35, -1, 1, 0, 1); } S.fire = Math.max(S.fire, 0.3); } }; }
});

/* ---------- Barras y VIP ---------- */
function bottles(gb, x0, x1, y, z, r) { const rr = r || Math.random; for (let x = x0; x < x1; x += 0.16 + rr() * 0.06) { const h = 0.25 + rr() * 0.12; gb.cyl(new V3(x, y, z), new V3(x, y + h, z), 0.04, 6); gb.cyl(new V3(x, y + h, z), new V3(x, y + h + 0.1, z), 0.015, 4); } }
def('bar', { poi: true,
  cat: 'barra', name: 'Barra de bar', icon: '🍸', w: 8, d: 3, block: true, params: [...P_COLOR, { k: 'len', n: 'Largo', t: 'range', min: 3, max: 20, step: 1, d: 8 }, { k: 'mat', n: 'Acabado', t: 'sel', o: [['negro', 'Negro brillo'], ['madera', 'Madera'], ['marmol', 'Mármol'], ['led', 'Frontal LED']], d: 'negro' }],
  build(it, ctx) {
    const g = new THREE.Group(), L = it.p.len || 8; it._w = L;
    const fm = it.p.mat === 'madera' ? M.wood : it.p.mat === 'marmol' ? std(0xffffff, 0.15, 0, { map: Tex.get('marble') }) : std(0x0a0a0c, 0.15, 0.4);
    mesh(new THREE.BoxGeometry(L, 1.08, 0.6), fm, g, 0, 0.54, 0.6);
    mesh(new THREE.BoxGeometry(L + 0.1, 0.06, 0.8), std(0x101012, 0.08, 0.6), g, 0, 1.11, 0.55);
    let scr = null; const strip = glowMat(0xffffff, 3);
    if (it.p.mat === 'led') scr = new Screen(g, L - 0.1, 1.0, 0, 0.54, 0.905, 'ondas'); else mesh(new THREE.BoxGeometry(L, 0.03, 0.03), strip, g, 0, 0.05, 0.92, false);
    // estantería con botellas retroiluminadas
    const sh = new GB(); bx(sh, 0, 1.6, -1.05, L, 3.2, 0.1); for (const y of [1.05, 1.55, 2.05]) bx(sh, 0, y, -0.85, L - 0.2, 0.04, 0.35); bx(sh, 0, 0.45, -0.8, L, 0.9, 0.5); mesh(sh.build(), M.dark, g);
    const back = glowMat(0xffffff, 1); mesh(new THREE.PlaneGeometry(L - 0.2, 1.5), back, g, 0, 1.6, -0.99, false);
    const bt = new GB(); const r = rng(it.id); for (const y of [1.07, 1.57, 2.07]) bottles(bt, -L / 2 + 0.3, L / 2 - 0.3, y, -0.85, r); mesh(bt.build(), M.bottle, g);
    const ppl = []; const nb = Math.max(1, Math.floor(L / 3.5)); for (let i = 0; i < nb; i++) ppl.push({ x: (i - (nb - 1) / 2) * (L / nb), y: 0, z: -0.2, yaw: 0, style: DANCE.camarero, shirt: '#111111', pants: '#111111' });
    // clientes en la barra
    const nc = Math.floor(L / 1.1); for (let i = 0; i < nc; i++) if (r() < 0.75) ppl.push({ x: (i - (nc - 1) / 2) * 1.05 + (r() - 0.5) * 0.3, y: 0, z: 1.35 + r() * 0.2, yaw: Math.PI + (r() - 0.5) * 0.6, style: DANCE.charla });
    return { g, people: ppl, update(S) { fixtureColor(it, S, 0, _col); strip.color.copy(_col).multiplyScalar(3 * S.master); back.color.copy(_col).multiplyScalar(0.5 + 0.3 * Math.pow(1 - fract(S.beat), 2)); if (scr) scr.update(S, it); }, dispose() { if (scr) scr.dispose(); } };
  }
});
def('bar_round', { poi: true,
  cat: 'barra', name: 'Barra circular', icon: '🍹', w: 7, d: 7, block: true, params: [...P_COLOR],
  build(it, ctx) {
    const g = new THREE.Group(), R = 2.6;
    const ring = new THREE.LatheGeometry([new THREE.Vector2(R - 0.3, 0), new THREE.Vector2(R + 0.3, 0), new THREE.Vector2(R + 0.3, 1.08), new THREE.Vector2(R - 0.3, 1.08)], 64);
    mesh(ring, std(0x0a0a0c, 0.15, 0.4), g);
    mesh(new THREE.RingGeometry(R - 0.4, R + 0.42, 64).rotateX(-Math.PI / 2), std(0x15151a, 0.08, 0.6, { side: THREE.DoubleSide }), g, 0, 1.11, 0);
    const strip = glowMat(0xffffff, 3); mesh(new THREE.TorusGeometry(R + 0.31, 0.025, 6, 80).rotateX(Math.PI / 2), strip, g, 0, 0.06, 0, false);
    const Hc = ctx.interior ? ctx.ceil : 4.5;
    const tower = mesh(new THREE.CylinderGeometry(0.9, 0.9, Math.min(3.2, Hc), 24), M.dark, g, 0, Math.min(3.2, Hc) / 2, 0);
    const back = glowMat(0xffffff, 1); mesh(new THREE.CylinderGeometry(0.93, 0.93, 1.6, 24, 1, true), back, g, 0, 1.9, 0, false);
    if (ctx.interior) { const ro = new GB(); ro.cyl(new V3(0, Math.min(3.2, Hc), 0), new V3(0, Hc, 0), 0.5, 16); mesh(ro.build(), M.dark, g); }
    const ppl = [{ x: 1.6, y: 0, z: 0, yaw: Math.PI / 2, style: DANCE.camarero, shirt: '#111' }, { x: -1.6, y: 0, z: 0, yaw: -Math.PI / 2, style: DANCE.camarero, shirt: '#111' }];
    const r = rng(it.id + 5); for (let i = 0; i < 14; i++) { if (r() < 0.3) continue; const a = i / 14 * TAU; ppl.push({ x: Math.sin(a) * (R + 0.75), y: 0, z: Math.cos(a) * (R + 0.75), yaw: a + Math.PI, style: DANCE.charla }); }
    return { g, people: ppl, update(S) { fixtureColor(it, S, 0, _col); strip.color.copy(_col).multiplyScalar(3 * S.master); back.color.copy(_col).multiplyScalar(0.6); } };
  }
});
def('vip', {
  cat: 'barra', name: 'Reservado VIP', icon: '🍾', w: 5, d: 4, block: true, params: [{ k: 'tela', n: 'Tapicería', t: 'sel', o: [['blanco', 'Piel blanca'], ['terciopelo', 'Terciopelo rojo'], ['negro', 'Piel negra']], d: 'blanco' }, { k: 'beng', n: 'Bengalas en el drop', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], d: 'si' }],
  build(it) {
    const g = new THREE.Group(), mat = it.p.tela === 'terciopelo' ? M.velvet : it.p.tela === 'negro' ? std(0x0c0c0c, 0.35, 0) : M.sofaW;
    const gb = new GB(); bx(gb, 0, 0.22, -1.55, 4.6, 0.44, 0.8); bx(gb, 0, 0.75, -1.9, 4.6, 0.9, 0.2); bx(gb, -2.05, 0.22, -0.3, 0.6, 0.44, 1.9); bx(gb, 2.05, 0.22, -0.3, 0.6, 0.44, 1.9); bx(gb, -2.3, 0.6, -0.3, 0.12, 0.8, 1.9); bx(gb, 2.3, 0.6, -0.3, 0.12, 0.8, 1.9);
    mesh(gb.build(), mat, g);
    mesh(new THREE.CylinderGeometry(0.7, 0.6, 0.45, 24), M.black, g, 0, 0.23, -0.3); mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.03, 24), M.glass, g, 0, 0.47, -0.3);
    mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.25, 12), M.chrome, g, 0, 0.6, -0.3);
    const bt = new GB(); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; bt.cyl(new V3(Math.cos(a) * 0.4, 0.48, -0.3 + Math.sin(a) * 0.4), new V3(Math.cos(a) * 0.4, 0.82, -0.3 + Math.sin(a) * 0.4), 0.045, 6); } mesh(bt.build(), std(0x0a3a1a, 0.15, 0.4), g);
    // cordón
    const rp = new GB(); for (const x of [-2.4, -0.8, 0.8, 2.4]) { rp.cyl(new V3(x, 0, 1.3), new V3(x, 0.95, 1.3), 0.03, 8); } mesh(rp.build(), M.gold, g);
    for (const [a, b] of [[-2.4, -0.8], [0.8, 2.4]]) neonTube(g, [new V3(a, 0.85, 1.3), new V3((a + b) / 2, 0.6, 1.3), new V3(b, 0.85, 1.3)], 0.025, 0x8a0a1a, 0.4);
    const ppl = []; const r = rng(it.id * 3); for (let i = 0; i < 5; i++) ppl.push({ x: -1.6 + i * 0.8, y: 0, z: -1.45, yaw: 0, style: DANCE.sentado, r });
    ppl.push({ x: 0.5, y: 0, z: 0.6, yaw: Math.PI * 0.9, style: DANCE.club, r }); ppl.push({ x: -0.6, y: 0, z: 0.5, yaw: Math.PI * 1.1, style: DANCE.manos, r });
    const o = new V3();
    return { g, people: ppl, update(S) { if (it.p.beng !== 'no' && S.sec === 'drop' && S.secI < 2 && S.party) { g.updateWorldMatrix(true, false); for (let i = 0; i < 2; i++) { o.set(-0.3 + i * 0.6, 1.0, -0.3).applyMatrix4(g.matrixWorld); for (let k = 0; k < 3; k++) FX.sparks.emit(o.x, o.y, o.z, (Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2, _col.setRGB(1, 0.85, 0.6), 0.4, 0.12, 4, 0.5, 0, 1); } } } };
  }
});
def('sofa', { cat: 'barra', name: 'Sofá chester', icon: '🛋️', w: 3, d: 1, block: true, params: [{ k: 'color', n: 'Color', t: 'color', d: '#3a1d14' }], build(it) { const g = new THREE.Group(), m = std(it.p.color || '#3a1d14', 0.45); const gb = new GB(); bx(gb, 0, 0.22, 0, 2.6, 0.44, 0.9); bx(gb, 0, 0.7, -0.38, 2.6, 0.6, 0.18); bx(gb, -1.25, 0.55, 0, 0.18, 0.35, 0.9); bx(gb, 1.25, 0.55, 0, 0.18, 0.35, 0.9); mesh(gb.build(), m, g); return { g, people: [{ x: -0.6, y: 0, z: 0.05, yaw: 0, style: DANCE.sentado }, { x: 0.6, y: 0, z: 0.05, yaw: 0, style: DANCE.sentado }] }; } });
def('hightable', { cat: 'barra', name: 'Mesa alta con gente', icon: '🍻', w: 2, d: 2, block: true, params: [], build(it) { const g = new THREE.Group(); const gb = new GB(); gb.cyl(new V3(0, 0, 0), new V3(0, 1.05, 0), 0.05, 8); mesh(gb.build(), M.metal, g); mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 20), M.black, g, 0, 1.07, 0); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 16), M.metal, g, 0, 0.015, 0); const ppl = []; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; ppl.push({ x: Math.sin(a) * 0.75, y: 0, z: Math.cos(a) * 0.75, yaw: a + Math.PI, style: DANCE.charla }); } return { g, people: ppl }; } });
def('rope', { cat: 'barra', name: 'Cordón VIP', icon: '🎗️', w: 3, d: 1, params: [], build(it) { const g = new THREE.Group(); const gb = new GB(); for (const x of [-1.5, 0, 1.5]) { gb.cyl(new V3(x, 0, 0), new V3(x, 0.95, 0), 0.03, 8); gb.cyl(new V3(x, 0, 0), new V3(x, 0.03, 0), 0.17, 12); } mesh(gb.build(), M.gold, g); for (const [a, b] of [[-1.5, 0], [0, 1.5]]) neonTube(g, [new V3(a, 0.88, 0), new V3((a + b) / 2, 0.62, 0), new V3(b, 0.88, 0)], 0.025, 0x8a0a1a, 0.4); return { g }; } });
def('cloak', { poi: true, cat: 'barra', name: 'Guardarropa', icon: '🧥', w: 4, d: 2, block: true, params: [], build(it) { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(4, 1.05, 0.5), M.wood, g, 0, 0.52, 0.6); const gb = new GB(); gb.cyl(new V3(-1.8, 1.8, -0.5), new V3(1.8, 1.8, -0.5), 0.02, 6); mesh(gb.build(), M.metal, g); const cl = new GB(); const r = rng(it.id); for (let x = -1.7; x < 1.7; x += 0.18) { cl.box(new V3(x, 1.3, -0.5), AX.x, AX.y, AX.z, 0.08, 0.9, 0.5); } const cm = mesh(cl.build(), std(0x2a2a34, 0.9), g); const sign = mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshBasicMaterial({ map: Tex.text('GUARDARROPA', 512, 128, '900', '#ffffff', true), transparent: true }), g, 0, 2.6, -0.4, false); return { g, people: [{ x: 0, y: 0, z: 0.05, yaw: 0, style: DANCE.charla, shirt: '#111' }] }; } });
def('wc', { poi: true, cat: 'barra', name: 'Aseos', icon: '🚻', w: 5, d: 4, block: true, params: [], build(it, ctx) { const g = new THREE.Group(), H = Math.min(3, ctx.interior ? ctx.ceil : 3); mesh(new THREE.BoxGeometry(5, H, 4), std(0x22222a, 0.6), g, 0, H / 2, 0); const tiles = Tex.get('tiles'); mesh(new THREE.PlaneGeometry(4.8, H - 0.4), std(0xffffff, 0.3, 0, { map: tiles }), g, 0, H / 2, 2.01); mesh(new THREE.BoxGeometry(1, 2.1, 0.06), std(0x3a2a20, 0.6), g, -1.2, 1.05, 2.03); mesh(new THREE.BoxGeometry(1, 2.1, 0.06), std(0x3a2a20, 0.6), g, 1.2, 1.05, 2.03); mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: Tex.text('ASEOS 🚻', 512, 128, '900', '#00e5ff', true), transparent: true }), g, 0, H - 0.4, 2.05, false); return { g }; } });
def('ticket', {
  cat: 'barra', name: 'Taquilla y cola de entrada', icon: '🎟️', w: 3, d: 3, block: true, params: [{ k: 'cola', n: 'Gente en la cola', t: 'range', min: 0, max: 40, step: 1, d: 16 }],
  build(it) {
    const g = new THREE.Group();
    mesh(new THREE.BoxGeometry(2.6, 2.4, 2), std(0x111114, 0.4, 0.3), g, 0, 1.2, 0); mesh(new THREE.PlaneGeometry(1.6, 0.8), M.glass, g, 0, 1.45, 1.01, false);
    const sign = mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: Tex.text('TAQUILLA', 512, 100, '900', '#ffd000', true), transparent: true }), g, 0, 2.7, 1.0, false);
    const ppl = [{ x: 0, y: 0, z: -0.3, yaw: 0, style: DANCE.charla, shirt: '#111' }];
    const n = it.p.cola != null ? it.p.cola : 16; const r = rng(it.id * 11);
    for (let i = 0; i < n; i++) { const row = Math.floor(i / 10), k = i % 10; const x = 2.2 + k * 0.75 + (r() - 0.5) * 0.2; ppl.push({ x: row % 2 ? 2.2 + (9 - k) * 0.75 : x, y: 0, z: 1.8 + row * 1.2, yaw: -Math.PI / 2 + (r() - 0.5) * 0.5, style: DANCE.charla, r }); }
    // postes y cinta
    const gb = new GB(); for (let k = 0; k < 9; k++) { gb.cyl(new V3(2 + k * 0.85, 0, 1.2), new V3(2 + k * 0.85, 1, 1.2), 0.03, 6); } mesh(gb.build(), M.chrome, g);
    return { g, people: ppl };
  }
});

/* ---------- Decoración ---------- */
const FONT_OPTS = [['neon', 'Neón'], ['bulbs', 'Bombillas'], ['solido', 'Sólido luminoso']];
def('neon', {
  cat: 'deco', name: 'Letrero de neón', icon: '🔤', w: 4, d: 1, params: [{ k: 'txt', n: 'Texto', t: 'text', d: 'DANCE' }, { k: 'color', n: 'Color', t: 'color', d: '#ff1fd1' }, { k: 'size', n: 'Tamaño', t: 'range', min: 0.5, max: 6, step: 0.25, d: 1.5 }, { k: 'el', n: 'Elevación', t: 'range', min: 0, max: 12, step: 0.5, d: 2.5 }, { k: 'parp', n: 'Parpadeo', t: 'sel', o: [['no', 'No'], ['ritmo', 'Al ritmo'], ['fallo', 'Neón viejo']], d: 'no' }],
  build(it) {
    const g = new THREE.Group(), txt = (it.p.txt || 'DANCE').slice(0, 24), s = it.p.size || 1.5, E = it.p.el != null ? it.p.el : 2.5;
    const w = Math.max(1, txt.length * 0.62) * s; it._w = Math.ceil(w);
    const tex = Tex.text(txt, 1024, 256, '900', '#ffffff', false); tex.colorSpace = THREE.NoColorSpace;
    const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const halo = new THREE.MeshBasicMaterial({ map: Tex.text(txt, 512, 128, '900', '#ffffff', true), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    const H = w / 4;
    mesh(new THREE.PlaneGeometry(w, H), m, g, 0, E + H / 2, 0.03, false); mesh(new THREE.PlaneGeometry(w * 1.15, H * 1.4), halo, g, 0, E + H / 2, 0.02, false);
    if (E > 0.5) { const gb = new GB(); bx(gb, 0, E / 2, -0.05, 0.12, E, 0.12); bx(gb, 0, E + H / 2, -0.05, w * 0.9, 0.05, 0.05); mesh(gb.build(), M.dark, g); }
    return { g, update(S) { const p = it.p.parp; let k = 1; if (p === 'ritmo') k = 0.4 + 0.8 * Math.pow(1 - fract(S.beat), 2); else if (p === 'fallo') k = noise1(S.t * 9 + it.id) > 0.25 ? 1 : 0.1; _col.set(it.p.color || '#ff1fd1'); m.color.copy(_col).lerp(_c.setRGB(1, 1, 1), 0.35).multiplyScalar(2.2 * k); halo.color.copy(_col).multiplyScalar(0.9 * k); } };
  }
});
def('letters', {
  cat: 'deco', name: 'Letras gigantes con luces', icon: '🅰️', w: 8, d: 2, block: true, params: [{ k: 'txt', n: 'Texto', t: 'text', d: 'PARTY' }, { k: 'color', n: 'Color', t: 'color', d: '#ffd27a' }, { k: 'size', n: 'Altura', t: 'range', min: 1, max: 6, step: 0.5, d: 2.5 }],
  build(it) {
    const g = new THREE.Group(), txt = (it.p.txt || 'PARTY').toUpperCase().slice(0, 14), H = it.p.size || 2.5;
    // rasterizar el texto y colocar bombillas en los píxeles encendidos
    const cw = 64 * txt.length, ch = 64; const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '900 60px "Arial Black", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, cw / 2, ch / 2 + 3);
    const tw = x.measureText(txt).width, d = x.getImageData(0, 0, cw, ch).data, sc = H / ch, pts = [], gb = new GB();
    it._w = Math.ceil(tw * sc + 1);
    for (let j = 0; j < ch; j += 4) for (let i = 0; i < cw; i += 4) if (d[(j * cw + i) * 4 + 3] > 128) { const px = (i - cw / 2) * sc, py = (ch - j) * sc; bx(gb, px, py, 0, 4 * sc + 0.01, 4 * sc + 0.01, 0.35); if ((i / 4 + j / 4) % 2 === 0) pts.push(new V3(px, py, 0.2)); }
    mesh(gb.build(), std(0xf2f2f2, 0.5), g);
    const b = bulbs(g, pts, Math.max(0.25, sc * 9), it.p.color || '#ffd27a');
    return { g, update(S) { b.material.color.set(it.p.color || '#ffd27a').multiplyScalar(S.sec === 'drop' && fract(S.beat) > 0.5 ? 0.4 : 1.2); } };
  }
});
def('column', { cat: 'deco', name: 'Columna decorativa', icon: '🏛️', w: 1, d: 1, block: true, params: [{ k: 'mat', n: 'Acabado', t: 'sel', o: [['espejo', 'Espejo'], ['marmol', 'Mármol'], ['dorada', 'Dorada'], ['led', 'Anillos LED']], d: 'espejo' }], build(it, ctx) { const g = new THREE.Group(), H = ctx.interior ? ctx.ceil : 6, m = it.p.mat; const mat = m === 'marmol' ? std(0xffffff, 0.2, 0, { map: Tex.get('marble') }) : m === 'dorada' ? M.gold : m === 'led' ? M.black : M.chrome; mesh(new THREE.CylinderGeometry(0.45, 0.45, H, 24), mat, g, 0, H / 2, 0); const rings = []; if (m === 'led') for (let y = 0.5; y < H; y += 0.6) { const rm = glowMat(0xffffff, 2); mesh(new THREE.TorusGeometry(0.46, 0.025, 6, 32).rotateX(Math.PI / 2), rm, g, 0, y, 0, false); rings.push(rm); } return { g, update(S) { rings.forEach((r, i) => { r.color.set(palColor(S.pal, i)).multiplyScalar(fract(S.beat * 0.5 - i * 0.12) < 0.3 ? 3 : 0.3); }); } }; } });
def('plant', { cat: 'deco', name: 'Planta tropical', icon: '🪴', w: 1, d: 1, block: true, params: [], build(it) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.6, 12), M.black, g, 0, 0.3, 0); const gb = new GB(); const r = rng(it.id); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r(), L = 0.9 + r() * 0.6; const lg = new THREE.PlaneGeometry(0.35, L, 1, 3); const p = lg.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) + L / 2; p.setZ(k, -y * y * 0.35); } lg.translate(0, L / 2, 0); lg.applyMatrix4(new THREE.Matrix4().makeRotationX(-0.4 - r() * 0.5)); lg.applyMatrix4(new THREE.Matrix4().makeRotationY(a)); lg.translate(0, 0.55, 0); gb.geo(lg); } mesh(gb.build(), std(0x2f7a2a, 0.7, 0, { side: THREE.DoubleSide }), g); return { g }; } });
def('sculpture', { cat: 'deco', name: 'Escultura luminosa', icon: '🌀', w: 2, d: 2, block: true, params: [{ k: 'forma', n: 'Forma', t: 'sel', o: [['nudo', 'Nudo'], ['anillos', 'Anillos'], ['diamante', 'Diamante']], d: 'nudo' }], build(it) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.8, 6), M.black, g, 0, 0.4, 0); const m = glowMat(0xffffff, 2); const f = it.p.forma; let o; if (f === 'anillos') { o = new THREE.Group(); for (let i = 0; i < 3; i++) { const t = mesh(new THREE.TorusGeometry(0.9 - i * 0.2, 0.05, 8, 48), m, o, 0, 0, 0, false); t.rotation.x = i * 1.1; t.rotation.y = i * 0.7; } g.add(o); } else o = mesh(f === 'diamante' ? new THREE.OctahedronGeometry(0.9, 0) : new THREE.TorusKnotGeometry(0.6, 0.12, 120, 12), m, g, 0, 0, 0, false); o.position.y = 1.9; return { g, update(S, dt) { o.rotation.y += dt * 0.6; m.color.set(palColor(S.pal, Math.floor(S.beat / 4))).multiplyScalar(1.6 + Math.pow(1 - fract(S.beat), 2)); } }; } });
def('fairy', { cat: 'deco', name: 'Cortina de luces', icon: '🎇', w: 4, d: 1, params: [{ k: 'color', n: 'Color', t: 'color', d: '#ffd8a0' }, { k: 'len', n: 'Ancho', t: 'range', min: 2, max: 16, step: 1, d: 4 }, { k: 'alto', n: 'Alto', t: 'range', min: 1, max: 10, step: 0.5, d: 3 }], build(it) { const g = new THREE.Group(), L = it.p.len || 4, H = it.p.alto || 3; it._w = L; const pts = []; for (let x = -L / 2; x <= L / 2; x += 0.25) for (let y = 0.4; y < H; y += 0.2) pts.push(new V3(x + Math.sin(y * 3 + x) * 0.03, y, 0)); const gb = new GB(); bx(gb, 0, H + 0.05, 0, L, 0.06, 0.06); bx(gb, -L / 2, (H + 0.05) / 2, 0, 0.06, H + 0.05, 0.06); bx(gb, L / 2, (H + 0.05) / 2, 0, 0.06, H + 0.05, 0.06); mesh(gb.build(), M.dark, g); const b = bulbs(g, pts, 0.12, it.p.color || '#ffd8a0'); return { g, update(S) { b.material.opacity = 0.6 + 0.4 * Math.sin(S.t * 2); } }; } });
def('chandelier', { cat: 'deco', name: 'Lámpara de araña', icon: '🕯️', w: 2, d: 2, hang: true, params: [{ k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 20, step: 0.5, d: 0 }], build(it, ctx) { const g = new THREE.Group(), H = mountH(it, ctx, 6) - 1; const gb = new GB(); gb.cyl(new V3(0, H + 0.6, 0), new V3(0, ctx.interior ? ctx.ceil : H + 2, 0), 0.02, 6); for (let k = 0; k < 2; k++) { const R = 0.9 - k * 0.4, y = H + k * 0.45; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU; gb.cyl(new V3(Math.cos(a) * R, y, Math.sin(a) * R), new V3(Math.cos(b) * R, y, Math.sin(b) * R), 0.015, 4); } } mesh(gb.build(), M.gold, g); const cr = new GB(); const pts = []; const r = rng(it.id); for (let i = 0; i < 60; i++) { const a = r() * TAU, R = 0.3 + r() * 0.6, y = H - 0.2 - r() * 0.6 + (0.9 - R) * 0.4; cr.geo(new THREE.OctahedronGeometry(0.04 + r() * 0.03, 0).translate(Math.cos(a) * R, y, Math.sin(a) * R)); } mesh(cr.build(), std(0xffffff, 0.02, 0.5, { transparent: true, opacity: 0.8, envMapIntensity: 3 }), g); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pts.push(new V3(Math.cos(a) * 0.9, H + 0.1, Math.sin(a) * 0.9)); } bulbs(g, pts, 0.5, 0xffc880); return { g }; } });
def('sphere', { cat: 'deco', name: 'Esfera luminosa gigante', icon: '🔮', w: 3, d: 3, params: [{ k: 'size', n: 'Diámetro', t: 'range', min: 1, max: 8, step: 0.5, d: 3 }, { k: 'h', n: 'Altura', t: 'range', min: 0, max: 20, step: 0.5, d: 0 }], build(it, ctx) { const g = new THREE.Group(), R = (it.p.size || 3) / 2, Y = it.p.h ? it.p.h : R; const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new THREE.Color() }, c2: { value: new THREE.Color() } }, vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`, fragmentShader: NOISE_GLSL + `uniform float t; uniform vec3 c, c2; varying vec3 vN; varying vec3 vP; void main(){ float n = fbm(vP.xy*1.2 + vec2(t*0.3, vP.z)); float f = pow(1.0-abs(vN.z), 2.0); vec3 col = mix(c, c2, n)*(0.8+n) + f*c2*1.5; gl_FragColor = vec4(col*1.3, 1.0); }`, fog: false }); mesh(new THREE.SphereGeometry(R, 40, 24), m, g, 0, Y, 0, false); if (it.p.h) { const gb = new GB(); gb.cyl(new V3(0, Y + R, 0), new V3(0, ctx.interior ? ctx.ceil : Y + R + 3, 0), 0.02, 4); mesh(gb.build(), M.dark, g); } return { g, update(S) { m.uniforms.t.value = S.t; m.uniforms.c.value.set(palColor(S.pal, 0)); m.uniforms.c2.value.set(palColor(S.pal, 1 + Math.floor(S.beat / 8))); } }; } });

/* ---------- Estructura ---------- */
def('truss', { cat: 'estructura', name: 'Estructura truss', icon: '🏗️', w: 6, d: 1, params: [{ k: 'len', n: 'Largo', t: 'range', min: 2, max: 30, step: 1, d: 6 }, { k: 'alto', n: 'Altura', t: 'range', min: 2, max: 20, step: 0.5, d: 6 }, { k: 'forma', n: 'Forma', t: 'sel', o: [['portico', 'Pórtico'], ['torre', 'Torre'], ['horizontal', 'Horizontal colgado']], d: 'portico' }], build(it, ctx) { const g = new THREE.Group(), L = it.p.len || 6, H = it.p.alto || 6, f = it.p.forma || 'portico'; it._w = f === 'torre' ? 1 : L; if (f === 'portico') trussMesh(g, [new V3(-L / 2, 0, 0), new V3(-L / 2, H, 0), new V3(L / 2, H, 0), new V3(L / 2, 0, 0)], 0.4); else if (f === 'torre') trussMesh(g, [new V3(0, 0, 0), new V3(0, H, 0)], 0.4); else { trussMesh(g, [new V3(-L / 2, H, 0), new V3(L / 2, H, 0)], 0.4); if (ctx.interior) { const gb = new GB(); for (const x of [-L / 2, L / 2]) gb.cyl(new V3(x, H, 0), new V3(x, ctx.ceil, 0), 0.015, 4); mesh(gb.build(), M.dark, g); } } return { g }; } });
def('door', { cat: 'estructura', name: 'Puerta / paso entre salas', icon: '🚪', w: 3, d: 1, door: true, params: [{ k: 'ancho', n: 'Ancho del paso', t: 'range', min: 2, max: 12, step: 1, d: 3 }], build(it) { const g = new THREE.Group(); it._w = it.p.ancho || 3; const m = glowMat(0x00ff66, 2); const s = mesh(new THREE.PlaneGeometry(0.9, 0.3), new THREE.MeshBasicMaterial({ map: Tex.text('SALIDA', 256, 80, '900', '#00ff66', true), transparent: true }), g, 0, 2.7, 0.12, false); return { g }; } });
def('wall', { cat: 'estructura', name: 'Tabique', icon: '🧱', w: 6, d: 1, block: true, params: [{ k: 'len', n: 'Largo', t: 'range', min: 1, max: 30, step: 1, d: 6 }, { k: 'alto', n: 'Alto', t: 'range', min: 1, max: 12, step: 0.5, d: 3 }, { k: 'mat', n: 'Acabado', t: 'sel', o: [['negro', 'Negro'], ['ladrillo', 'Ladrillo'], ['espejo', 'Espejo'], ['cristal', 'Cristal'], ['led', 'Pantalla LED']], d: 'negro' }], build(it) { const g = new THREE.Group(), L = it.p.len || 6, H = it.p.alto || 3, m = it.p.mat; it._w = L; let scr = null; const mat = m === 'ladrillo' ? std(0xffffff, 0.9, 0, { map: (() => { const t = Tex.get('brick').clone(); t.needsUpdate = true; t.repeat.set(L / 4, H / 4); return t; })() }) : m === 'espejo' ? M.chrome : m === 'cristal' ? M.glass : M.black; mesh(new THREE.BoxGeometry(L, H, 0.2), mat, g, 0, H / 2, 0); if (m === 'led') { scr = new Screen(g, L - 0.1, H - 0.1, 0, H / 2, 0.105, 'auto'); const s2 = new Screen(g, L - 0.1, H - 0.1, 0, H / 2, -0.105, 'auto'); s2.mesh.rotation.y = Math.PI; return { g, update(S) { scr.update(S, it); s2.update(S, it); }, dispose() { scr.dispose(); s2.dispose(); } }; } return { g }; } });
def('stairs', { cat: 'estructura', name: 'Escalinata', icon: '🪜', w: 4, d: 3, block: true, params: [{ k: 'alto', n: 'Altura', t: 'range', min: 0.4, max: 3, step: 0.2, d: 1.2 }], build(it) { const g = new THREE.Group(), H = it.p.alto || 1.2; const gb = new GB(); const n = Math.round(H / 0.2); for (let i = 0; i < n; i++) bx(gb, 0, (i + 1) * 0.1, -1.5 + (i + 0.5) * 3 / n, 4, (i + 1) * 0.2, 3 / n); mesh(gb.build(), M.stone, g); return { g, top: H }; } });

/* ---------- Exterior ---------- */
function palmGeo(r) {
  const gb = new GB(); const H = 5 + r() * 3, lean = (r() - 0.5) * 1.2; const pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new V3(lean * t * t, H * t, 0)); }
  for (let i = 0; i < 8; i++) gb.cyl(pts[i], pts[i + 1], 0.2 - i * 0.012, 7, 0.2 - (i + 1) * 0.012);
  const top = pts[8], leaves = new GB();
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * 0.3, L = 2.4 + r(); const lg = new THREE.PlaneGeometry(0.6, L, 1, 6); const p = lg.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) + L / 2, x = p.getX(k); p.setX(k, x * Math.sin(y / L * Math.PI) * 1.3); p.setZ(k, -y * y * 0.18); } lg.translate(0, L / 2, 0); lg.rotateX(-1.25); lg.rotateY(a); lg.translate(top.x, top.y, top.z); leaves.geo(lg); }
  return { trunk: gb.build(), leaves: leaves.build(), top };
}
def('palm', { cat: 'exterior', name: 'Palmera', icon: '🌴', w: 2, d: 2, block: true, params: [{ k: 'luz', n: 'Foco al tronco', t: 'color', d: '#ff8a3a' }], build(it) { const g = new THREE.Group(), r = rng(it.id * 13 + 1), P = palmGeo(r); mesh(P.trunk, std(0x7a6048, 0.95), g); mesh(P.leaves, std(0x3d7a2a, 0.7, 0, { side: THREE.DoubleSide }), g); const up = new Beam({ spread: 0.25, soft: 2.5, maxLen: P.top.y + 1, floor: false }); const o = new V3(), d = new V3(); return { g, update(S) { g.updateWorldMatrix(true, false); o.set(0.8, 0.1, 0.8).applyMatrix4(g.matrixWorld); d.set(P.top.x - 0.8, P.top.y, -0.8).normalize().transformDirection(g.matrixWorld); up.set(o, d, _col.set(it.p.luz || '#ff8a3a'), World.nightF > 0.5 || World.mode === 'atardecer' ? 0.8 : 0.1, 0.6, null, 0); }, dispose() { up.dispose(); } }; } });
def('pool', {
  cat: 'exterior', name: 'Piscina', icon: '🏊', w: 10, d: 6, block: true, params: [{ k: 'pw', n: 'Largo', t: 'range', min: 4, max: 30, step: 1, d: 10 }, { k: 'pd', n: 'Ancho', t: 'range', min: 3, max: 20, step: 1, d: 6 }, { k: 'luz', n: 'Luz del agua', t: 'sel', o: [['paleta', 'Paleta de la sala'], ['azul', 'Azul'], ['turquesa', 'Turquesa'], ['rosa', 'Rosa']], d: 'paleta' }],
  build(it) {
    const g = new THREE.Group(), W = it.p.pw || 10, D = it.p.pd || 6; it._w = W; it._d = D;
    const gb = new GB(); bx(gb, 0, 0.12, -D / 2 - 0.4, W + 1.6, 0.24, 0.8); bx(gb, 0, 0.12, D / 2 + 0.4, W + 1.6, 0.24, 0.8); bx(gb, -W / 2 - 0.4, 0.12, 0, 0.8, 0.24, D); bx(gb, W / 2 + 0.4, 0.12, 0, 0.8, 0.24, D);
    mesh(gb.build(), M.stone, g);
    const wm = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, sunDir: { value: World.sunDir }, night: { value: 1 }, dusk: { value: 0 }, deep: { value: new THREE.Color(0x003040) }, glowC: { value: new THREE.Color(0x00a0ff) }, glow: { value: 1 }, scale: { value: 0.5 } }, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, fog: false });
    mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), wm, g, 0, 0.12, 0, false);
    const ppl = []; const r = rng(it.id); for (let i = 0; i < Math.floor(W * D / 12); i++) ppl.push({ x: (r() - 0.5) * (W - 1), y: -0.95, z: (r() - 0.5) * (D - 1), yaw: r() * TAU, style: DANCE.manos, r });
    return { g, people: ppl, update(S) { const u = wm.uniforms; u.time.value = S.t; u.night.value = World.nightF; u.dusk.value = World.mode === 'atardecer' ? 1 : 0; const l = it.p.luz || 'paleta'; u.glowC.value.set(l === 'azul' ? '#0060ff' : l === 'turquesa' ? '#00ffd5' : l === 'rosa' ? '#ff2a8a' : palColor(S.pal, Math.floor(S.beat / 16))); u.glow.value = 0.6 + 0.3 * Math.pow(1 - fract(S.beat), 2); u.deep.value.copy(u.glowC.value).multiplyScalar(0.15); } };
  }
});
def('jacuzzi', { cat: 'exterior', name: 'Jacuzzi', icon: '🛁', w: 3, d: 3, block: true, params: [], build(it) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.7, 32, 1, true), M.stone, g, 0, 0.35, 0); mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 40).rotateX(Math.PI / 2), M.stone, g, 0, 0.7, 0); const wm = new THREE.MeshBasicMaterial({ color: 0x40c0ff }); mesh(new THREE.CircleGeometry(1.45, 32).rotateX(-Math.PI / 2), wm, g, 0, 0.6, 0, false); const o = new V3(); const ppl = []; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; ppl.push({ x: Math.sin(a) * 1.05, y: -0.5, z: Math.cos(a) * 1.05, yaw: a + Math.PI, style: DANCE.charla }); } return { g, people: ppl, update(S) { wm.color.set(palColor(S.pal, 2)).multiplyScalar(0.8); if (Math.random() < 0.5) { g.updateWorldMatrix(true, false); o.set((Math.random() - 0.5) * 2, 0.62, (Math.random() - 0.5) * 2).applyMatrix4(g.matrixWorld); FX.sparks.emit(o.x, o.y, o.z, 0, 0.3, 0, _col.setRGB(0.3, 0.4, 0.45), 0.8, 0.1, 0, 0, 0, 0.6); } } }; } });
def('balibed', { cat: 'exterior', name: 'Cama balinesa', icon: '🛏️', w: 3, d: 3, block: true, params: [{ k: 'color', n: 'Tela', t: 'color', d: '#f4efe4' }], build(it) { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(2.4, 0.45, 2.4), M.wood, g, 0, 0.22, 0); mesh(new THREE.BoxGeometry(2.3, 0.18, 2.3), M.sofaW, g, 0, 0.54, 0); const gb = new GB(); for (const [x, z] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]]) gb.cyl(new V3(x, 0, z), new V3(x, 2.5, z), 0.05, 6); bx(gb, 0, 2.5, 0, 2.4, 0.06, 2.4); mesh(gb.build(), M.wood, g); const cm = std(it.p.color || '#f4efe4', 0.9, 0, { side: THREE.DoubleSide, transparent: true, opacity: 0.8 }); for (const x of [-1.2, 1.2]) { const c = mesh(new THREE.PlaneGeometry(0.9, 2.3, 4, 1).rotateY(Math.PI / 2), cm, g, x, 1.3, -0.6, false); } mesh(new THREE.PlaneGeometry(2.5, 2.5).rotateX(-Math.PI / 2), cm, g, 0, 2.54, 0, false); return { g, people: [{ x: -0.4, y: 0.25, z: 0, yaw: 0, style: DANCE.sentado }, { x: 0.4, y: 0.25, z: 0, yaw: 0, style: DANCE.sentado }] }; } });
def('umbrella', { cat: 'exterior', name: 'Sombrilla con tumbonas', icon: '⛱️', w: 3, d: 3, block: true, params: [{ k: 'color', n: 'Color', t: 'color', d: '#ffffff' }], build(it) { const g = new THREE.Group(); const gb = new GB(); gb.cyl(new V3(0, 0, 0), new V3(0, 2.4, 0), 0.04, 6); mesh(gb.build(), M.wood, g); mesh(new THREE.ConeGeometry(1.6, 0.6, 12, 1, true), std(it.p.color || '#ffffff', 0.9, 0, { side: THREE.DoubleSide }), g, 0, 2.3, 0); const t = new GB(); for (const x of [-0.8, 0.8]) { bx(t, x, 0.3, 0.3, 0.65, 0.08, 1.8); t.box(new V3(x, 0.55, -0.6), AX.x, new V3(0, 0.7, -0.7).normalize(), new V3(0, 0.7, 0.7).normalize(), 0.65, 0.7, 0.08); } mesh(t.build(), M.sofaW, g); return { g }; } });
def('torch', { cat: 'exterior', name: 'Antorcha tiki', icon: '🔥', w: 1, d: 1, params: [], build(it) { const g = new THREE.Group(); const gb = new GB(); gb.cyl(new V3(0, 0, 0), new V3(0, 1.8, 0), 0.04, 6); mesh(gb.build(), std(0x5a3a1a, 0.9), g); mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.25, 8), M.dark, g, 0, 1.9, 0); const o = new V3(); return { g, update(S) { if (Math.random() < 0.7) { g.updateWorldMatrix(true, false); o.set(0, 2.05, 0).applyMatrix4(g.matrixWorld); FX.sparks.emit(o.x + (Math.random() - 0.5) * 0.06, o.y, o.z + (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.2, 1 + Math.random(), (Math.random() - 0.5) * 0.2, _col.setRGB(1, 0.45 + Math.random() * 0.25, 0.1), 0.35, 0.35, -0.5, 1, 0, 1); } } }; } });
def('pergola', { cat: 'exterior', name: 'Pérgola con guirnaldas', icon: '🏮', w: 6, d: 4, params: [{ k: 'color', n: 'Color bombillas', t: 'color', d: '#ffc870' }], build(it) { const g = new THREE.Group(), W = 6, D = 4, H = 3; const gb = new GB(); for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) bx(gb, x, H / 2, z, 0.16, H, 0.16); for (let x = -W / 2; x <= W / 2 + 0.01; x += 1) bx(gb, x, H + 0.08, 0, 0.08, 0.16, D + 0.4); bx(gb, 0, H, -D / 2, W, 0.16, 0.12); bx(gb, 0, H, D / 2, W, 0.16, 0.12); mesh(gb.build(), M.wood, g); const pts = []; for (let k = 0; k < 4; k++) { const z = -D / 2 + 0.5 + k * (D - 1) / 3; for (let i = 0; i <= 24; i++) { const t = i / 24, x = -W / 2 + W * t; pts.push(new V3(x, H - 0.1 - Math.sin(t * Math.PI) * 0.5, z)); } } bulbs(g, pts, 0.3, it.p.color || '#ffc870'); return { g }; } });
def('firepit', { cat: 'exterior', name: 'Hoguera con asientos', icon: '🪵', w: 4, d: 4, block: true, params: [], build(it) { const g = new THREE.Group(); mesh(new THREE.TorusGeometry(0.7, 0.18, 8, 20).rotateX(Math.PI / 2), M.stone, g, 0, 0.15, 0); const gb = new GB(); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; gb.cyl(new V3(Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4), new V3(-Math.cos(a) * 0.4, 0.25, -Math.sin(a) * 0.4), 0.07, 6); } mesh(gb.build(), std(0x3a2414, 1), g); const ppl = []; const s = new GB(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; s.cyl(new V3(Math.sin(a) * 1.8, 0, Math.cos(a) * 1.8), new V3(Math.sin(a) * 1.8, 0.45, Math.cos(a) * 1.8), 0.25, 10); ppl.push({ x: Math.sin(a) * 1.8, y: 0, z: Math.cos(a) * 1.8, yaw: a + Math.PI, style: DANCE.sentado }); } mesh(s.build(), M.wood, g); const o = new V3(); return { g, people: ppl, update(S) { g.updateWorldMatrix(true, false); o.set(0, 0.3, 0).applyMatrix4(g.matrixWorld); for (let k = 0; k < 2; k++) FX.sparks.emit(o.x + (Math.random() - 0.5) * 0.5, o.y, o.z + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3, 1.2 + Math.random() * 1.5, (Math.random() - 0.5) * 0.3, _col.setRGB(1, 0.4 + Math.random() * 0.3, 0.08), 0.6, 0.6, -0.5, 1, -0.3, 1); S.fire = Math.max(S.fire, 0.25); } }; } });
def('fountain', { cat: 'exterior', name: 'Fuente iluminada', icon: '⛲', w: 4, d: 4, block: true, params: [], build(it) { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(2, 2.1, 0.5, 32, 1, true), M.stone, g, 0, 0.25, 0); mesh(new THREE.TorusGeometry(2, 0.12, 8, 40).rotateX(Math.PI / 2), M.stone, g, 0, 0.5, 0); const wm = new THREE.MeshBasicMaterial({ color: 0x2080ff }); mesh(new THREE.CircleGeometry(1.98, 32).rotateX(-Math.PI / 2), wm, g, 0, 0.4, 0, false); mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.2, 12), M.stone, g, 0, 0.6, 0); const o = new V3(); return { g, update(S) { g.updateWorldMatrix(true, false); _col.set(palColor(S.pal, Math.floor(S.beat / 4))); wm.color.copy(_col).multiplyScalar(0.5); o.set(0, 1.25, 0).applyMatrix4(g.matrixWorld); for (let k = 0; k < 5; k++) { const a = Math.random() * TAU; FX.sparks.emit(o.x, o.y, o.z, Math.cos(a) * 1.2, 3.5 + Math.random(), Math.sin(a) * 1.2, _c.copy(_col).lerp(_col2.setRGB(1, 1, 1), 0.5).multiplyScalar(0.4), 1.0, 0.12, 9.8, 0.2, 0, 0.8); } } }; } });
def('hedge', { cat: 'exterior', name: 'Seto', icon: '🌳', w: 4, d: 1, block: true, params: [{ k: 'len', n: 'Largo', t: 'range', min: 1, max: 20, step: 1, d: 4 }], build(it) { const g = new THREE.Group(), L = it.p.len || 4; it._w = L; const gb = new GB(); const r = rng(it.id); for (let x = -L / 2 + 0.3; x < L / 2; x += 0.5) gb.geo(new THREE.IcosahedronGeometry(0.5 + r() * 0.15, 1).translate(x, 0.6 + r() * 0.2, (r() - 0.5) * 0.2)); mesh(gb.build(), std(0x2a5a22, 0.9, 0, { flatShading: true }), g); return { g }; } });
def('rocks', { cat: 'exterior', name: 'Rocas', icon: '🪨', w: 2, d: 2, block: true, params: [], build(it) { const g = new THREE.Group(), r = rng(it.id); const gb = new GB(); for (let i = 0; i < 4; i++) gb.geo(new THREE.DodecahedronGeometry(0.4 + r() * 0.5, 0).scale(1, 0.7, 1).translate((r() - 0.5) * 1.4, 0.2, (r() - 0.5) * 1.4)); mesh(gb.build(), std(0x7a7068, 0.95, 0, { flatShading: true }), g); return { g }; } });
def('lamp', { cat: 'exterior', name: 'Farola', icon: '🏮', w: 1, d: 1, params: [{ k: 'color', n: 'Color', t: 'color', d: '#ffd090' }], build(it) { const g = new THREE.Group(); const gb = new GB(); gb.cyl(new V3(0, 0, 0), new V3(0, 3.2, 0), 0.06, 8); mesh(gb.build(), M.dark, g); const lm = glowMat(it.p.color || '#ffd090', 3); mesh(new THREE.SphereGeometry(0.22, 14, 10), lm, g, 0, 3.4, 0, false); bulbs(g, [new V3(0, 3.4, 0)], 2.5, it.p.color || '#ffd090'); return { g }; } });
def('tree', { cat: 'exterior', name: 'Árbol con lucecitas', icon: '🌲', w: 3, d: 3, block: true, params: [{ k: 'color', n: 'Lucecitas', t: 'color', d: '#ffe0a0' }], build(it) { const g = new THREE.Group(), r = rng(it.id); const gb = new GB(); gb.cyl(new V3(0, 0, 0), new V3(0, 2.2, 0), 0.18, 7, 0.12); mesh(gb.build(), M.trunk, g); const cr = new GB(); const pts = []; for (let i = 0; i < 6; i++) { const p = new V3((r() - 0.5) * 1.6, 2.6 + r() * 1.6, (r() - 0.5) * 1.6); cr.geo(new THREE.IcosahedronGeometry(0.9 + r() * 0.4, 1).translate(p.x, p.y, p.z)); } mesh(cr.build(), std(0x3a6a30, 0.85, 0, { flatShading: true }), g); for (let i = 0; i < 90; i++) { const a = r() * TAU, y = 2 + r() * 2.8, R = 1.3 + r() * 0.3; pts.push(new V3(Math.cos(a) * R, y, Math.sin(a) * R)); } const b = bulbs(g, pts, 0.16, it.p.color || '#ffe0a0'); return { g, update(S) { b.material.opacity = 0.7 + 0.3 * Math.sin(S.t * 3 + it.id); } }; } });
def('sign', {
  cat: 'exterior', name: 'Cartel gigante del club', icon: '🪧', w: 10, d: 2, block: true, params: [{ k: 'color', n: 'Color', t: 'color', d: '#ff1fd1' }, { k: 'alto', n: 'Altura', t: 'range', min: 3, max: 20, step: 1, d: 8 }],
  build(it) {
    const g = new THREE.Group(), H = it.p.alto || 8, name = (Club.data && Club.data.name || 'MEGA DISCO').toUpperCase();
    const W = Math.max(6, Math.min(24, name.length * 1.2)); it._w = Math.ceil(W);
    trussMesh(g, [new V3(-W / 2 + 0.5, 0, 0), new V3(-W / 2 + 0.5, H, 0)], 0.4); trussMesh(g, [new V3(W / 2 - 0.5, 0, 0), new V3(W / 2 - 0.5, H, 0)], 0.4);
    mesh(new THREE.BoxGeometry(W, W / 4.5, 0.4), M.black, g, 0, H + W / 9, -0.25);
    const tex = Tex.text(name, 1024, 228, '900', '#ffffff', false); tex.colorSpace = THREE.NoColorSpace;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }); mesh(new THREE.PlaneGeometry(W * 0.95, W / 4.6), m, g, 0, H + W / 9, -0.04, false);
    const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new V3(-W / 2 + W * t, H + 0.05, 0), new V3(-W / 2 + W * t, H + W / 4.5 - 0.05, 0)); }
    const b = bulbs(g, pts, 0.35, 0xffd080);
    return { g, update(S) { m.color.set(it.p.color || '#ff1fd1').lerp(_c.setRGB(1, 1, 1), 0.3).multiplyScalar(2.2); b.material.color.setRGB(1, 0.8, 0.5).multiplyScalar(fract(S.t * 2) < 0.5 ? 1.2 : 0.7); } };
  }
});

/* ---------- Alturas: entreplantas y gradas ---------- */
def('mezzanine', {
  cat: 'estructura', name: 'Entreplanta / balcón', icon: '🏢', w: 10, d: 10, desc: 'Un segundo nivel con barandilla y escalera. La escalera de caracol ocupa muy poco; la lateral va pegada al costado. El público sube y baila arriba; debajo también cabe gente.',
  params: [{ k: 'ancho', n: 'Ancho', t: 'range', min: 4, max: 40, step: 1, d: 10 }, { k: 'fondo', n: 'Fondo', t: 'range', min: 3, max: 20, step: 1, d: 5 }, { k: 'alto', n: 'Altura', t: 'range', min: 2.5, max: 10, step: 0.5, d: 3.5 },
    { k: 'tipo', n: 'Tipo de escalera', t: 'sel', o: [['caracol', 'De caracol (ocupa muy poco)'], ['lateral', 'Recta pegada al costado'], ['frontal', 'Recta hacia la pista']], d: 'caracol' },
    { k: 'esc', n: 'Lado de la escalera', t: 'sel', o: [['der', 'Derecha'], ['izq', 'Izquierda']], d: 'der' }, { k: 'suelo', n: 'Suelo', t: 'sel', o: [['cristal', 'Negro brillo'], ['madera', 'Madera'], ['led', 'Suelo LED']], d: 'cristal' }, { k: 'aforo', n: 'Público arriba (%)', t: 'range', min: 0, max: 100, step: 5, d: 70 }, ...P_COLOR],
  build(it, ctx) {
    const W = it.p.ancho || 10, D = it.p.fondo || 5, H = Math.min(it.p.alto || 3.5, ctx.interior ? ctx.ceil - 2.2 : 20);
    const tipo = it.p.tipo || 'caracol', sx = it.p.esc === 'izq' ? -1 : 1;
    const nSt = Math.max(8, Math.round(H / 0.19)), Ls = nSt * 0.27;
    const T = tipo === 'frontal' ? D + Ls : tipo === 'lateral' ? Math.max(D, Ls) : D;
    const z0 = -T / 2, zF = z0 + D;
    it._w = W + (tipo === 'frontal' ? 0 : 5); it._d = T;
    const g = new THREE.Group();
    // losa
    mesh(new THREE.BoxGeometry(W, 0.3, D), M.dark, g, 0, H - 0.15, z0 + D / 2);
    let led = null;
    if (it.p.suelo === 'led') { led = ledFloorMat(Math.max(W, D)); mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), led, g, 0, H + 0.006, z0 + D / 2, false); }
    else mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), it.p.suelo === 'madera' ? M.wood : std(0x060608, 0.08, 0.6), g, 0, H + 0.005, z0 + D / 2);
    // pilares
    const col = new GB(); const nc = Math.max(1, Math.round(W / 5));
    for (let k = 0; k <= nc; k++) { const x = -W / 2 + 0.25 + (W - 0.5) * k / nc; col.cyl(new V3(x, 0, zF - 0.25), new V3(x, H - 0.3, zF - 0.25), 0.14, 10); col.cyl(new V3(x, 0, z0 + 0.25), new V3(x, H - 0.3, z0 + 0.25), 0.14, 10); }
    mesh(col.build(), M.chrome, g);
    // barandillas: paneles de cristal verticales (también inclinados en la escalera) con LED arriba
    const glass = [], ledL = new GB();
    const panel = (a, b, hgt) => { // a,b: puntos de la base; panel vertical de altura hgt
      glass.push(a.x, a.y, a.z, b.x, b.y, b.z, b.x, b.y + hgt, b.z, a.x, a.y, a.z, b.x, b.y + hgt, b.z, a.x, a.y + hgt, a.z);
      ledL.cyl(new V3(a.x, a.y + hgt, a.z), new V3(b.x, b.y + hgt, b.z), 0.03, 5);
    };
    const rail = (x0, za, x1, zb) => panel(new V3(x0, H, za), new V3(x1, H, zb), 1.05);
    const hole = (lo, hi, from, to, fn) => { if (lo > from) fn(from, lo); if (hi < to) fn(hi, to); };
    const xs = sx * (W / 2 - 0.75);
    // frente
    if (tipo === 'frontal') hole(Math.min(xs - sx * 0.7, xs + sx * 0.7), Math.max(xs - sx * 0.7, xs + sx * 0.7), -W / 2, W / 2, (a, b) => rail(a, zF, b, zF));
    else rail(-W / 2, zF, W / 2, zF);
    // laterales (con hueco donde llega la escalera)
    for (const side of [-1, 1]) {
      const x = side * W / 2;
      if (side === sx && tipo === 'caracol') hole(zF - 2.1, zF - 0.3, z0, zF, (a, b) => rail(x, a, x, b));
      else if (side === sx && tipo === 'lateral') hole(z0, z0 + 1.3, z0, zF, (a, b) => rail(x, a, x, b));
      else rail(x, z0, x, zF);
    }
    const stairs = new GB(); let surfSt = null, block = null, upPath = null;
    if (tipo === 'frontal' || tipo === 'lateral') {
      // tramo recto: frontal baja hacia la pista; lateral va pegado al costado de la entreplanta
      const X = tipo === 'frontal' ? xs : sx * (W / 2 + 0.75), zTop = tipo === 'frontal' ? zF : z0, dir = 1;
      for (let i = 0; i < nSt; i++) { const h = H * (nSt - i) / nSt; bx(stairs, X, h - 0.08, zTop + (i + 0.5) * Ls / nSt * dir, 1.4, 0.16, Ls / nSt); }
      // zanca inclinada
      stairs.box(new V3(X, H / 2 - 0.25, zTop + Ls / 2), AX.x, new V3(0, Ls, H).normalize(), new V3(0, -H, Ls).normalize(), 1.4, 0.3, Math.hypot(Ls, H));
      // barandillas inclinadas a los dos lados, siguiendo la escalera
      for (const e of [-0.72, 0.72]) {
        if (tipo === 'lateral' && Math.sign(e) === -sx) { // lado pegado a la entreplanta: sólo donde ya no hay losa
          if (Ls > D) panel(new V3(X + e, H * (1 - D / Ls), zTop + D), new V3(X + e, 0, zTop + Ls), 1.0);
          continue;
        }
        panel(new V3(X + e, H, zTop), new V3(X + e, 0, zTop + Ls), 1.0);
      }
      surfSt = (lx, lz) => (Math.abs(lx - X) < 0.7 && lz >= zTop && lz <= zTop + Ls) ? H * (1 - (lz - zTop) / Ls) : null;
      upPath = [{ x: X, y: 0, z: zTop + Ls + 0.9 }, { x: X, y: 0, z: zTop + Ls - 0.1 }, { x: X, y: H, z: zTop + 0.25 }, tipo === 'frontal' ? { x: X, y: H, z: zF - 0.9 } : { x: sx * (W / 2 - 0.9), y: H, z: z0 + 0.65 }];
      block = [X - 0.75, zTop, X + 0.75, zTop + Ls];
    } else {
      // caracol junto al costado: sale a la entreplanta mirando hacia dentro
      const R = 1.15, cx = sx * (W / 2 + R + 0.05), cz = zF - 1.2, dA = TAU / 13;
      const aEnd = sx > 0 ? Math.PI : 0, aStart = aEnd - (nSt - 1) * dA;
      for (let i = 0; i < nSt; i++) {
        const a = aStart + i * dA + dA / 2, h = H * (i + 1) / nSt, rd = new V3(Math.cos(a), 0, Math.sin(a)), tg = new V3(-rd.z, 0, rd.x);
        stairs.box(new V3(cx + rd.x * 0.62, h - 0.05, cz + rd.z * 0.62), rd, AX.y, tg, 1.05, 0.1, 0.62);
      }
      stairs.cyl(new V3(cx, 0, cz), new V3(cx, H + 1.1, cz), 0.09, 12);
      // pasamanos en hélice + LED
      const hp = []; for (let k = 0; k <= nSt * 3; k++) { const f = k / (nSt * 3), a = aStart + f * nSt * dA; hp.push(new V3(cx + Math.cos(a) * R, H * Math.min(1, (f * nSt + 0.5) / nSt) + 0.95, cz + Math.sin(a) * R)); }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), nSt * 6, 0.035, 6, false), M.chrome, g);
      const balu = new GB(); for (let i = 0; i < nSt; i += 1) { const a = aStart + (i + 0.5) * dA, h = H * (i + 1) / nSt; balu.cyl(new V3(cx + Math.cos(a) * R, h, cz + Math.sin(a) * R), new V3(cx + Math.cos(a) * R, h + 0.95, cz + Math.sin(a) * R), 0.012, 4); }
      mesh(balu.build(), M.chrome, g);
      neonTube(g, hp.map(p => p.clone().add(new V3(0, -0.06, 0))), 0.02, 0xffffff, 2).userData.led = true;
      surfSt = (lx, lz, cy) => {
        const dx = lx - cx, dz = lz - cz, r = Math.hypot(dx, dz); if (r > R + 0.05 || r < 0.15) return null;
        let t = (Math.atan2(dz, dx) - aStart) / dA; t = ((t % 13) + 13) % 13;
        let best = null; for (let k = 0; k < 6; k++) { const i = Math.floor(t + k * 13); if (i >= nSt) break; const h = H * (i + 1) / nSt; if (h <= (cy == null ? 0 : cy) + 0.65 && (best == null || h > best)) best = h; }
        return best == null ? 0 : best;
      };
      block = [cx - R - 0.1, cz - R - 0.1, cx + R + 0.1, cz + R + 0.1];
      { const a0 = aStart - dA * 0.6; upPath = [{ x: cx + Math.cos(a0) * 1.9, y: 0, z: cz + Math.sin(a0) * 1.9 }, { x: cx + Math.cos(a0) * 0.75, y: 0, z: cz + Math.sin(a0) * 0.75 }]; for (let i = 0; i < nSt; i += 2) { const a = aStart + (i + 0.5) * dA; upPath.push({ x: cx + Math.cos(a) * 0.72, y: H * (i + 1) / nSt, z: cz + Math.sin(a) * 0.72 }); } const al = aStart + (nSt - 0.5) * dA; upPath.push({ x: cx + Math.cos(al) * 0.72, y: H, z: cz + Math.sin(al) * 0.72 }, { x: sx * (W / 2 - 0.9), y: H, z: cz }); }
    }
    mesh(stairs.build(), M.dark, g);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glass, 3)); gg.computeVertexNormals();
    mesh(gg, std(0x88aacc, 0.05, 0.2, { transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), g, 0, 0, 0, false);
    const lm = glowMat(0xffffff, 3); mesh(ledL.build(), lm, g, 0, 0, 0, false);
    const tubes = []; g.traverse(m => { if (m.userData.led) tubes.push(m.material); });
    // focos bajo la losa
    const pts = []; for (let x = -W / 2 + 1; x < W / 2; x += 2) for (let z = z0 + 1; z < zF; z += 2) pts.push(new V3(x, H - 0.32, z));
    bulbs(g, pts, 0.35, 0xffd8a8);
    return {
      g, top: null,
      surf(lx, lz, cy) { if (lx > -W / 2 && lx < W / 2 && lz > z0 && lz < zF && (cy == null || cy > H - 0.7)) return H; return surfSt(lx, lz, cy); },
      blocks: [block],
      levels: [{ y: H, rect: [-W / 2 + 0.7, z0 + 0.7, W / 2 - 0.7, zF - 0.7], up: upPath }],
      crowd: [{ x0: -W / 2 + 0.5, x1: W / 2 - 0.5, z0: z0 + 0.6, z1: zF - 0.5, y: H, k: (it.p.aforo != null ? it.p.aforo : 70) / 100, yaw: 0 }],
      update(S) { fixtureColor(it, S, 0, _col); lm.color.copy(_col).multiplyScalar(2.5 * S.master); for (const t of tubes) t.color.copy(_col).multiplyScalar(2.5 * S.master); if (led) ledFloorUpd(led, S); }
    };
  }
});
def('tiers', {
  cat: 'estructura', name: 'Gradas de baile (varias alturas)', icon: '📶', w: 10, d: 5, desc: 'Plataformas escalonadas para que el público baile a varias alturas mirando al escenario.',
  params: [{ k: 'ancho', n: 'Ancho', t: 'range', min: 4, max: 40, step: 1, d: 10 }, { k: 'n', n: 'Niveles', t: 'range', min: 2, max: 6, step: 1, d: 3 }, { k: 'paso', n: 'Altura de cada nivel', t: 'range', min: 0.3, max: 1.2, step: 0.1, d: 0.5 }, { k: 'aforo', n: 'Público (%)', t: 'range', min: 0, max: 100, step: 5, d: 80 }, ...P_COLOR],
  build(it) {
    const W = it.p.ancho || 10, n = it.p.n || 3, P = it.p.paso || 0.5, Dp = 1.8, T = n * Dp; it._w = W; it._d = T;
    const g = new THREE.Group(), gb = new GB(), lg = new GB();
    for (let i = 0; i < n; i++) { const h = (i + 1) * P, zc = T / 2 - (i + 0.5) * Dp; bx(gb, 0, h / 2, zc, W, h, Dp); lg.box(new V3(0, h - 0.04, zc + Dp / 2 + 0.01), AX.x, AX.y, AX.z, W, 0.04, 0.02); }
    mesh(gb.build(), std(0x0b0b0e, 0.2, 0.4), g);
    const lm = glowMat(0xffffff, 3); mesh(lg.build(), lm, g, 0, 0, 0, false);
    const crowd = []; for (let i = 0; i < n; i++) crowd.push({ x0: -W / 2 + 0.4, x1: W / 2 - 0.4, z0: T / 2 - (i + 1) * Dp + 0.4, z1: T / 2 - i * Dp - 0.4, y: (i + 1) * P, k: (it.p.aforo != null ? it.p.aforo : 80) / 100, yaw: 0 });
    return {
      g, crowd, surf(lx, lz) { if (Math.abs(lx) > W / 2 || Math.abs(lz) > T / 2) return null; const i = Math.min(n - 1, Math.floor((T / 2 - lz) / Dp)); return (i + 1) * P; },
      update(S) { fixtureColor(it, S, 0, _col); lm.color.copy(_col).multiplyScalar((1 + 2 * Math.pow(1 - fract(S.beat), 2)) * S.master); }
    };
  }
});
/* ---------- Techo ---------- */
def('n2', {
  cat: 'efectos', name: 'Cañón de nitrógeno (techo)', icon: '🌨️', w: 1, d: 1, hang: true, test: 1, desc: 'Va en el techo y dispara un chorro helado de nitrógeno hacia abajo que se esparce por la pista.',
  params: [P_TRIG, { k: 'dur', n: 'Duración (s)', t: 'range', min: 0.5, max: 4, step: 0.5, d: 1.5 }, { k: 'ang', n: 'Ángulo', t: 'range', min: -45, max: 45, step: 5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 7); rig(g, it, ctx, H, 0.5);
    const nz = new THREE.Group(); nz.position.y = H - 0.1; nz.rotation.z = (it.p.ang || 0) * DEG; g.add(nz);
    mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.35, 12), M.metal, nz, 0, 0, 0); mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.35, 10), M.chrome, nz, 0, -0.33, 0);
    let t = 0; const o = new V3(), d = new V3();
    return { g, update(S, dt) { if (trigFire(it, S, 'co2')) { if (t <= 0) Sound.co2(); t = it.p.trig === 'siempre' ? 0.06 : (it.p.dur || 1.5); } if (t > 0) { t -= dt; nz.updateWorldMatrix(true, false); o.set(0, -0.5, 0).applyMatrix4(nz.matrixWorld); d.set(0, -1, 0).transformDirection(nz.matrixWorld); Emit.n2(o.x, o.y, o.z, d); } } };
  }
});
def('led_ceiling', {
  cat: 'pantalla', name: 'Techo LED', icon: '🟦', w: 10, d: 8, hang: true, desc: 'Pantalla gigante en el techo mirando hacia la pista.',
  params: [{ k: 'mode', n: 'Contenido', t: 'sel', o: SCREEN_MODES, d: 'auto' }, { k: 'sw', n: 'Ancho', t: 'range', min: 2, max: 40, step: 1, d: 10 }, { k: 'sd', n: 'Fondo', t: 'range', min: 2, max: 40, step: 1, d: 8 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }, { k: 'dim', n: 'Brillo', t: 'range', min: 0.2, max: 2, step: 0.1, d: 0.8 }],
  build(it, ctx) {
    const g = new THREE.Group(), W = it.p.sw || 10, D = it.p.sd || 8, H = ctx.interior && !it.p.h ? ctx.ceil - 0.06 : mountH(it, ctx, 8); it._w = W; it._d = D;
    const s = new Screen(g, W, D, 0, H, 0, it.p.mode || 'auto'); s.mesh.rotation.x = Math.PI / 2;
    mesh(new THREE.BoxGeometry(W + 0.2, 0.1, D + 0.2), M.black, g, 0, H + 0.06, 0);
    if (!ctx.interior) { for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) trussMesh(g, [new V3(x, 0, z), new V3(x, H + 0.1, z)], 0.3); }
    return { g, update(S) { s.update(S, it); }, dispose() { s.dispose(); } };
  }
});
/* ---------- Servicios ---------- */
def('security', {
  cat: 'barra', name: 'Seguridad', icon: '👮', w: 2, d: 1, desc: 'Personal de seguridad. Pueden quedarse fijos (en la puerta, por ejemplo) o patrullar la sala.',
  params: [{ k: 'n', n: 'Número de vigilantes', t: 'range', min: 1, max: 6, step: 1, d: 2 }, { k: 'patrulla', n: 'Qué hacen', t: 'sel', o: [['no', 'Vigilar en su sitio'], ['si', 'Patrullar la sala']], d: 'no' }],
  build(it) { const g = new THREE.Group(), n = it.p.n || 2; it._w = Math.max(1, n * 1.1); const ppl = []; for (let i = 0; i < n; i++) ppl.push({ x: (i - (n - 1) / 2) * 1.1, y: 0, z: 0, yaw: 0, style: DANCE.guardia, shirt: '#0b0b0e', pants: '#0b0b0e', hair: '#0b0b0e', scale: 1.1, patrol: it.p.patrulla === 'si' }); return { g, people: ppl }; }
});
def('cashier', {
  cat: 'barra', name: 'Caja de cobro (cajero/a)', icon: '🧾', w: 3, d: 2, block: true, poi: true, desc: 'Mostrador con caja registradora y datáfono. La gente viene a pagar de vez en cuando.',
  params: [{ k: 'color', n: 'Color del frontal', t: 'color', d: '#ff1fd1' }],
  build(it) {
    const g = new THREE.Group();
    mesh(new THREE.BoxGeometry(2.4, 1.1, 0.7), std(0x111114, 0.3, 0.4), g, 0, 0.55, 0.2);
    const fm = glowMat(it.p.color || '#ff1fd1', 2); mesh(new THREE.BoxGeometry(2.4, 0.04, 0.02), fm, g, 0, 0.9, 0.56, false);
    mesh(new THREE.BoxGeometry(0.45, 0.2, 0.35), M.dark, g, -0.4, 1.2, 0.15);
    const scr = glowMat(0x40c0ff, 1.5); const sm = mesh(new THREE.PlaneGeometry(0.38, 0.24), scr, g, -0.4, 1.45, 0.05, false); sm.rotation.x = -0.3;
    mesh(new THREE.BoxGeometry(0.1, 0.18, 0.06), M.black, g, 0.5, 1.2, 0.3); mesh(new THREE.PlaneGeometry(0.07, 0.05), glowMat(0x30ff80, 2), g, 0.5, 1.25, 0.335, false);
    mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: Tex.text('CAJA', 512, 128, '900', '#ffffff', true), transparent: true }), g, 0, 2.4, -0.2, false);
    return { g, people: [{ x: 0, y: 0, z: -0.5, yaw: 0, style: DANCE.camarero, shirt: '#222' }, { x: 0.2, y: 0, z: 1.3, yaw: Math.PI, style: DANCE.charla }] };
  }
});
def('atm', {
  cat: 'barra', name: 'Cajero automático', icon: '🏧', w: 1, d: 1, block: true, poi: true, desc: 'Cajero para sacar dinero. La gente se acerca de vez en cuando.', params: [],
  build(it) {
    const g = new THREE.Group();
    mesh(new THREE.BoxGeometry(0.85, 1.75, 0.65), std(0x2a2e36, 0.35, 0.7), g, 0, 0.875, 0);
    const sm = glowMat(0x3aa0ff, 1.6); const s = mesh(new THREE.PlaneGeometry(0.42, 0.3), sm, g, 0, 1.35, 0.33, false); s.rotation.x = -0.25;
    mesh(new THREE.BoxGeometry(0.4, 0.04, 0.25), M.metal, g, 0, 1.05, 0.38);
    mesh(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshBasicMaterial({ map: Tex.text('CAJERO 24H', 256, 64, '900', '#9fd8ff', true), transparent: true }), g, 0, 1.66, 0.33, false);
    return { g };
  }
});
def('tobacco', {
  cat: 'barra', name: 'Máquina de tabaco', icon: '🚬', w: 1, d: 1, block: true, poi: true, desc: 'Máquina expendedora iluminada. Algunos clientes van a usarla.', params: [],
  build(it) {
    const g = new THREE.Group();
    mesh(new THREE.BoxGeometry(0.9, 1.8, 0.55), std(0x101014, 0.35, 0.5), g, 0, 0.9, 0);
    const tx = Tex.canvas(256, 384, (x, w, h) => { x.fillStyle = '#e8e8f0'; x.fillRect(0, 0, w, h); const r = rng(7); const cols = ['#c8102e', '#1d3b8f', '#f2c200', '#ffffff', '#0a7a3a', '#6a2b8a', '#e85d04', '#222']; for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { x.fillStyle = cols[r() * cols.length | 0]; x.fillRect(10 + i * 48, 12 + j * 52, 40, 30); x.fillStyle = '#555'; x.fillRect(10 + i * 48, 46 + j * 52, 40, 8); } });
    const panel = new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(1.3, 1.3, 1.3) });
    mesh(new THREE.PlaneGeometry(0.72, 1.08), panel, g, 0, 1.12, 0.28, false);
    mesh(new THREE.PlaneGeometry(0.8, 0.18), new THREE.MeshBasicMaterial({ map: Tex.text('TABACO', 256, 64, '900', '#ffd27a', true), transparent: true }), g, 0, 1.72, 0.28, false);
    mesh(new THREE.BoxGeometry(0.5, 0.12, 0.1), M.metal, g, 0, 0.38, 0.3);
    return { g };
  }
});
