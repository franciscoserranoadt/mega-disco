/* ===================== Catálogo (1): escenarios, pantallas, luces, láseres ===================== */
const ITEMS = {};
const CATS = [
  ['area', 'Salas', '🏛️'], ['escenario', 'Escenarios', '🎤'], ['pantalla', 'Pantallas', '📺'], ['luces', 'Luces', '💡'], ['laser', 'Láseres', '🟢'],
  ['efectos', 'Efectos', '💨'], ['piro', 'Pirotecnia', '🎆'], ['baile', 'Bailarines', '💃'], ['barra', 'Barras, VIP y servicios', '🍸'],
  ['deco', 'Decoración', '✨'], ['exterior', 'Exterior', '🌴'], ['estructura', 'Estructura', '🧱']
];
const TRUSS_TOP_SKIP = new Set(['fog_low', 'followspot', 'hazer']);
function def(id, o) { o.id = id; o.params = o.params || []; if (!o.hang && ['luces', 'laser', 'efectos'].includes(o.cat) && !TRUSS_TOP_SKIP.has(id) && !o.params.some(p => p.k === 'montaje')) { o.trussTop = true; o.params = [...o.params, { k: 'montaje', n: 'Dónde va', t: 'sel', o: [['suelo', 'En el suelo'], ['truss', 'Encima de una estructura truss (la más cercana)']], d: 'suelo' }]; } if (o.hang && !o.params.some(p => p.k === 'montaje')) o.params = [...o.params, P_MOUNT]; if (o.params.some(p => p.k === 'montaje') && !o.params.some(p => p.k === 'th')) o.params = [...o.params,
  { k: 'tpata', n: 'Dónde del truss', t: 'sel', o: [['', 'En la barra de arriba'], ['izq', 'En la pata izquierda'], ['der', 'En la pata derecha']], d: '', show: p => p.montaje === 'truss' },
  { k: 'tlado', n: 'Lado del truss', t: 'sel', o: o.hang ? [['abajo', 'Colgada debajo'], ['delante', 'Lateral delantero'], ['detras', 'Lateral trasero'], ['izq', 'Lateral izquierdo (torres y patas)'], ['der', 'Lateral derecho (torres y patas)']] : [['arriba', 'Encima'], ['delante', 'Lateral delantero'], ['detras', 'Lateral trasero'], ['izq', 'Lateral izquierdo (torres y patas)'], ['der', 'Lateral derecho (torres y patas)']], d: o.hang ? 'abajo' : 'arriba', show: p => p.montaje === 'truss' },
  { k: 'th', n: 'Altura en torre o pata (m)', t: 'range', min: 1, max: 20, step: 0.25, d: 4, show: p => p.montaje === 'truss' },
  { k: 'tvert', n: 'En patas y torres', t: 'sel', o: [['normal', 'Normal'], ['vertical', 'En vertical, a lo largo de la pata']], d: 'normal', show: p => p.montaje === 'truss' }]; ITEMS[id] = o; }
const _col = new THREE.Color(), _col2 = new THREE.Color(), _dir = [0, 0], _v = new V3(), _v2 = new V3();

// objeto con N cabezas móviles en fila
function headsItem(it, ctx, opt) {
  const g = new THREE.Group(), H = mountH(it, ctx, opt.defH || 7);
  const n = opt.n || 1, sp = opt.sp || 0.7;
  rig(g, it, ctx, H, n > 1 ? n * sp : 0);
  const heads = [];
  for (let i = 0; i < n; i++) heads.push(new Head(g, (i - (n - 1) / 2) * sp, H, 0, opt));
  return {
    g, update(S) {
      for (let i = 0; i < n; i++) {
        headMove(it, S, i, n, _dir); heads[i].aim(_dir[0], _dir[1]);
        fixtureColor(it, S, i, _col);
        heads[i].render(_col, fxInten(it, S, i) * (opt.k || 1), S, it.p);
      }
    }, dispose() { heads.forEach(h => h.dispose()); }
  };
}
def('mh_beam', { cat: 'luces', name: 'Cabeza móvil Beam', icon: '🔦', w: 1, d: 1, hang: true, params: P_LIGHT, build: (it, ctx) => headsItem(it, ctx, { spread: 0.022, soft: 1.3, k: 1.3 }) });
def('mh_beam4', { cat: 'luces', name: 'Barra de 4 Beams', icon: '🔦', w: 3, d: 1, hang: true, params: P_LIGHT, build: (it, ctx) => headsItem(it, ctx, { n: 4, sp: 0.75, spread: 0.022, soft: 1.3, k: 1.3 }) });
def('mh_spot', { cat: 'luces', name: 'Cabeza móvil Spot', icon: '🔆', w: 1, d: 1, hang: true, params: P_LIGHT, build: (it, ctx) => headsItem(it, ctx, { spread: 0.07, soft: 1.8, k: 1.1 }) });
def('mh_wash', { cat: 'luces', name: 'Cabeza móvil Wash', icon: '🌈', w: 1, d: 1, hang: true, params: P_LIGHT, build: (it, ctx) => headsItem(it, ctx, { spread: 0.2, soft: 2.4, k: 0.9, wash: true }) });

def('par', {
  cat: 'luces', name: 'Barra de focos PAR', icon: '🎚️', w: 3, d: 1, hang: true, params: [...P_COLOR, { k: 'tilt', n: 'Inclinación', t: 'range', min: 0, max: 80, step: 5, d: 35 }, { k: 'barre', n: 'Barrido lateral', t: 'sel', o: [['no', 'Quietos'], ['si', 'Se mueven de lado a lado']], d: 'no' }, P_LIGHT.find(q => q.k === 'vel'), P_LIGHT.find(q => q.k === 'fx'), P_LIGHT.find(q => q.k === 'dim'), P_LIGHT.find(q => q.k === 'h'), P_LIGHT.find(q => q.k === 'zoom'), P_LIGHT.find(q => q.k === 'haz'), P_LIGHT.find(q => q.k === 'ccol'), P_LIGHT.find(q => q.k === 'unico')],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 6); rig(g, it, ctx, H, 2.6);
    const pars = []; const geo = new THREE.CylinderGeometry(0.13, 0.11, 0.3, 12);
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Group(); p.position.set(-0.9 + i * 0.6, H - 0.1, 0); g.add(p);
      const c = mesh(geo, M.black, p, 0, -0.12, 0); const lm = glowMat(0xffffff, 1);
      mesh(new THREE.CircleGeometry(0.11, 14).rotateX(Math.PI / 2), lm, c, 0, -0.151, 0, false);
      pars.push({ p, lm, beam: new Beam({ spread: 0.22, soft: 2.6 }) });
    }
    return {
      g, update(S) {
        pars.forEach((q, i) => {
          q.p.rotation.x = -(it.p.tilt || 35) * DEG; q.p.rotation.y = it.p.barre === 'si' ? Math.sin(S.t * 0.9 * (it.p.vel || 1) + i * 0.5) * 0.6 : 0; q.beam.spread = 0.22 * (it.p.zoom || 1); q.beam.k = it.p.haz != null ? it.p.haz : 1;
          fixtureColor(it, S, i, _col); const k = fxInten(it, S, i);
          q.lm.color.copy(_col).multiplyScalar(0.3 + k * 3);
          q.p.updateWorldMatrix(true, false); _v.set(0, -0.3, 0).applyMatrix4(q.p.matrixWorld);
          _v2.set(0, -1, 0).transformDirection(q.p.matrixWorld);
          q.beam.set(_v, _v2, _col, k * 0.7, S.haze, S.box, 0);
        });
      }, dispose() { pars.forEach(q => q.beam.dispose()); }
    };
  }
});
def('strobe', {
  cat: 'luces', name: 'Estrobo', icon: '⚡', w: 1, d: 1, hang: true, test: 90, desc: 'Destellos rápidos. También se encienden mientras mantienes pulsado ⚡ en el lateral.', params: [{ k: 'color', n: 'Color', t: 'color', d: '#ffffff' }, { k: 'trig', n: 'Cuándo destella', t: 'sel', o: [['auto', 'Auto (subidas y drop)'], ['siempre', 'Siempre'], ['drop', 'Solo en el drop']], d: 'auto' }, { k: 'vel', n: 'Velocidad', t: 'range', min: 0.3, max: 2, step: 0.1, d: 1 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 6); rig(g, it, ctx, H, 0.8);
    mesh(new THREE.BoxGeometry(0.7, 0.3, 0.25), M.dark, g, 0, H - 0.1, 0);
    const lm = glowMat(0xffffff, 1); const face = mesh(new THREE.PlaneGeometry(0.6, 0.2), lm, g, 0, H - 0.1, 0.13, false);
    const fl = new Beam({ spread: 0.9, soft: 3, maxLen: 14 }); const o = new V3(), d = new V3();
    return {
      g, update(S) {
        const m = it.p.trig || 'auto';
        const test = it._test > 0; if (test) it._test--;
        const on = test || S.manual.strobe || (S.party && (m === 'siempre' || (m === 'drop' && S.sec === 'drop') || (m === 'auto' && ((S.sec === 'build' && S.secI >= 4) || (S.sec === 'drop' && S.drop > 0.3)))));
        const f = on && fract(S.t * 12 * (it.p.vel || 1)) < 0.35 ? 1 : 0;
        const sc = _col2.set(it.p.color || '#ffffff');
        lm.color.copy(sc).multiplyScalar(0.05 + f * 8);
        if (f) { S.strobe = Math.max(S.strobe, 1); S.strobeCol = S.strobeCol || new THREE.Color(); S.strobeCol.copy(sc); }
        face.updateWorldMatrix(true, false); o.set(0, 0, 0.05).applyMatrix4(face.matrixWorld); d.set(0, -0.6, 1).normalize().transformDirection(face.matrixWorld);
        fl.set(o, d, sc, f * 0.6, S.haze, S.box, 0);
      }, dispose() { fl.dispose(); }
    };
  }
});
def('ledbar', {
  cat: 'luces', name: 'Barra LED pixel', icon: '📏', w: 2, d: 1, params: [...P_COLOR, { k: 'ori', n: 'Posición', t: 'sel', o: [['suelo', 'En el suelo'], ['vertical', 'Vertical'], ['techo', 'Colgada']], d: 'vertical' }, { k: 'len', n: 'Largo', t: 'range', min: 1, max: 8, step: 0.5, d: 2 }, { k: 'fxp', n: 'Efecto', t: 'sel', o: [['auto', 'Auto'], ['chase', 'Persecución'], ['vumetro', 'Vúmetro'], ['fijo', 'Fijo'], ['arco', 'Arcoíris']], d: 'auto' }],
  build(it, ctx) {
    const g = new THREE.Group(), L = it.p.len || 2, ori = it.p.ori || 'vertical';
    const H = ori === 'techo' ? mountH(it, ctx, 6) : 0;
    const mat = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, beat: { value: 0 }, m: { value: 0 }, n: { value: L * 12 }, k: { value: 1 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform vec3 c, c2; uniform float beat, m, n, k; varying vec2 vUv; void main(){ float x = vUv.x; float px = floor(x*n); float on = 1.0; vec3 cc = c;
      if (m < 0.5) on = step(0.6, fract(px/8.0 - beat*0.5));
      else if (m < 1.5) on = step(x, 0.2 + 0.8*pow(1.0-fract(beat),1.5));
      else if (m < 2.5) on = 1.0;
      else { cc = mix(c, c2, 0.5+0.5*sin(px*0.4 - beat*3.0)); }
      float g = smoothstep(0.0,0.25,fract(x*n))*smoothstep(1.0,0.75,fract(x*n));
      gl_FragColor = vec4(cc*(0.08 + on*k*3.0)*(0.6+0.4*g), 1.0); }`, fog: false });
    const bar = new THREE.Group(); g.add(bar);
    mesh(new THREE.BoxGeometry(L, 0.08, 0.08), M.dark, bar, 0, 0, -0.02);
    mesh(new THREE.PlaneGeometry(L, 0.05), mat, bar, 0, 0, 0.025, false);
    if (ori === 'vertical') { bar.rotation.z = Math.PI / 2; bar.position.y = L / 2; }
    else if (ori === 'techo') { bar.position.y = H; bar.rotation.x = Math.PI / 2; rig(g, it, ctx, H, 0); }
    else bar.position.y = 0.06, bar.rotation.x = -Math.PI / 2;
    return {
      g, update(S) {
        fixtureColor(it, S, 0, _col); fixtureColor(it, S, 1, _col2);
        const u = mat.uniforms; u.c.value.copy(_col); u.c2.value.copy(_col2); u.beat.value = S.beat + (it.idx || 0) * 0.25;
        const f = it.p.fxp || 'auto'; u.m.value = f === 'chase' ? 0 : f === 'vumetro' ? 1 : f === 'fijo' ? 2 : f === 'arco' ? 3 : (S.sec === 'drop' ? 1 : S.sec === 'build' ? 0 : S.sec === 'break' ? 2 : 3);
        u.k.value = S.master * (S.sec === 'break' ? 0.4 : 1);
      }, dispose() { mat.dispose(); }
    };
  }
});
def('blinder', {
  cat: 'luces', name: 'Cegadora (blinder)', icon: '🌟', w: 1, d: 1, hang: true, test: 1, desc: 'Fogonazo de luz cálida hacia el público en los momentos fuertes.', params: [{ k: 'color', n: 'Color', t: 'color', d: '#ffb37a' }, { k: 'dim', n: 'Intensidad', t: 'range', min: 0.2, max: 2, step: 0.1, d: 1 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 6); rig(g, it, ctx, H, 1);
    mesh(new THREE.BoxGeometry(0.8, 0.8, 0.2), M.dark, g, 0, H - 0.4, 0);
    const lm = glowMat(0xffb060, 1), pts = [];
    for (let i = 0; i < 4; i++) { const x = (i % 2 - 0.5) * 0.38, y = H - 0.4 + (Math.floor(i / 2) - 0.5) * 0.38; mesh(new THREE.CircleGeometry(0.15, 16), lm, g, x, y, 0.11, false); pts.push(new V3(x, y, 0.2)); }
    const fl = new Beam({ spread: 0.5, soft: 2.5, maxLen: 25 }); const o = new V3(), d = new V3(); let v = 0;
    return {
      g, update(S, dt) {
        if (it._test > 0 && it._test--) v = 1.6;
        if (S.ev.drop || S.manual.pyro || (S.sec === 'drop' && S.ev.bar && S.secI % 4 === 0)) v = 1.6;
        v = Math.max(0.03, v * Math.exp(-dt * 3));
        const bc = _col2.set(it.p.color || '#ffb37a'); v *= 1; lm.color.copy(bc).multiplyScalar((0.3 + v * 5) * (it.p.dim || 1));
        g.updateWorldMatrix(true, false); o.set(0, H - 0.4, 0.3).applyMatrix4(g.matrixWorld); d.set(0, -0.35, 1).normalize().transformDirection(g.matrixWorld);
        fl.set(o, d, bc, v * 0.8 * (it.p.dim || 1), S.haze, S.box, 0);
        if (v > 0.5) S.blind = Math.max(S.blind, v);
      }, dispose() { fl.dispose(); }
    };
  }
});
def('mirrorball', {
  cat: 'luces', name: 'Bola de espejos', icon: '🪩', w: 1, d: 1, hang: true, params: [{ k: 'dots', n: 'Color de los reflejos', t: 'sel', o: [['blanco', 'Blanco'], ['paleta', 'Paleta de la sala'], ['arcoiris', 'Arcoíris'], ['fijo', 'Color a elegir']], d: 'blanco' }, { k: 'color', n: 'Color', t: 'color', d: '#ffffff', show: p => p.dots === 'fijo' }, { k: 'tam', n: 'Tamaño de los reflejos', t: 'range', min: 0.3, max: 3, step: 0.1, d: 1 }, { k: 'size', n: 'Tamaño', t: 'range', min: 0.4, max: 3, step: 0.1, d: 0.9 }, { k: 'vel', n: 'Velocidad de giro', t: 'range', min: 0, max: 3, step: 0.1, d: 1 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 7) - 0.3, R = it.p.size || 0.9;
    const gb = new GB(); gb.cyl(new V3(0, H + R, 0), new V3(0, ctx.interior ? ctx.ceil : H + R + 1.5, 0), 0.02, 6); mesh(gb.build(), M.dark, g);
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12, flatShading: true, envMapIntensity: 2 });
    const ball = mesh(new THREE.SphereGeometry(R, 28, 18), ballMat, g, 0, H, 0);
    // reflejos: puntos que barren las paredes
    const N = QN() >= 2 ? 260 : 140, dirs = [], pos = new Float32Array(N * 3);
    const r = rng(it.id * 7 + 3); for (let i = 0; i < N; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); dirs.push(new V3(Math.cos(a) * s, u * 0.8 - 0.2, Math.sin(a) * s).normalize()); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ map: Tex.get('glow'), size: 0.35, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true });
    const dots = new THREE.Points(pg, pm); dots.frustumCulled = false; FX.root.add(dots);
    const pin = new Beam({ spread: 0.06, soft: 1.6, floor: false }), pin2 = new Beam({ spread: 0.06, soft: 1.6, floor: false });
    const c = new V3(), dd = new V3(), q = new THREE.Quaternion(); let ang = 0;
    return {
      g, update(S, dt) {
        ang += dt * 0.5 * (it.p.vel != null ? it.p.vel : 1); ball.rotation.y = ang;
        g.updateWorldMatrix(true, false); c.set(0, H, 0).applyMatrix4(g.matrixWorld);
        q.setFromAxisAngle(_up, ang);
        const k = S.master * (S.sec === 'break' || !S.party ? 1 : 0.6);
        const box = S.box || { x0: c.x - 25, x1: c.x + 25, z0: c.z - 25, z1: c.z + 25, h: 0 };
        for (let i = 0; i < N; i++) {
          dd.copy(dirs[i]).applyQuaternion(q);
          let t = rayBoxExit(c, dd, box); if (dd.y < -0.01) t = Math.min(t, (c.y - 0.05) / -dd.y); if (!S.box && dd.y > 0) t = Math.min(t, 18);
          pos[i * 3] = c.x + dd.x * t; pos[i * 3 + 1] = c.y + dd.y * t; pos[i * 3 + 2] = c.z + dd.z * t;
        }
        pg.attributes.position.needsUpdate = true;
        const dc = it.p.dots || 'blanco'; pm.opacity = Math.min(1, k); if (dc === 'paleta') pm.color.set(palColor(S.pal, Math.floor(S.beat / 4))); else if (dc === 'arcoiris') pm.color.setHSL(fract(S.t * 0.1), 1, 0.6); else if (dc === 'fijo') pm.color.set(it.p.color || '#ffffff'); else pm.color.setRGB(1, 1, 1).lerp(_col.set(palColor(S.pal, Math.floor(S.beat / 8))), 0.25); pm.size = 0.35 * (it.p.tam || 1);
        _v.set(c.x + 6, c.y - 4, c.z + 6); _v2.copy(c).sub(_v).normalize(); pin.set(_v, _v2, _col.setRGB(1, 1, 1), k * 0.6, S.haze, null, 0);
        _v.set(c.x - 6, c.y - 4, c.z - 6); _v2.copy(c).sub(_v).normalize(); pin2.set(_v, _v2, _col, k * 0.6, S.haze, null, 0);
        pin.mesh.scale.y = pin2.mesh.scale.y = Math.min(pin.mesh.scale.y, 8.5);
      }, dispose() { FX.root.remove(dots); pg.dispose(); pm.dispose(); pin.dispose(); pin2.dispose(); ballMat.dispose(); }
    };
  }
});
def('uv', {
  cat: 'luces', name: 'Luz negra UV', icon: '🟣', w: 2, d: 1, hang: true, params: [{ k: 'dim', n: 'Intensidad', t: 'range', min: 0, max: 1.5, step: 0.05, d: 1 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 5); rig(g, it, ctx, H, 1.4);
    mesh(new THREE.BoxGeometry(1.3, 0.12, 0.16), M.dark, g, 0, H - 0.06, 0);
    const lm = glowMat(0x7a2bff, 3); mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8).rotateZ(Math.PI / 2), lm, g, 0, H - 0.14, 0, false);
    const b = new Beam({ spread: 0.7, soft: 3, maxLen: 20 }); const o = new V3(), d = new V3(0, -1, 0);
    return { g, update(S) { g.updateWorldMatrix(true, false); o.set(0, H - 0.2, 0).applyMatrix4(g.matrixWorld); const k = (it.p.dim != null ? it.p.dim : 1) * S.master; lm.color.setRGB(0.48, 0.17, 1).multiplyScalar(1 + 2 * k); b.set(o, d, _col.setRGB(0.45, 0.1, 1), k * 0.5, S.haze, S.box, 0); S.uv += k; }, dispose() { b.dispose(); } };
  }
});
def('tubes', {
  cat: 'luces', name: 'Tubos LED colgantes', icon: '🎋', w: 4, d: 1, hang: true, params: [...P_COLOR, { k: 'n', n: 'Número de tubos', t: 'range', min: 3, max: 16, step: 1, d: 8 }, { k: 'len', n: 'Largo', t: 'range', min: 1, max: 4, step: 0.5, d: 2 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 6), n = it.p.n || 8, L = it.p.len || 2, W = 4;
    rig(g, it, ctx, H, W);
    const mats = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, f: { value: 0 }, k: { value: 1 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform vec3 c; uniform float f, k; varying vec2 vUv; void main(){ float d = abs(vUv.y - f); float on = smoothstep(0.25, 0.0, d); gl_FragColor = vec4(c*(0.1+on*3.0)*k, 1.0); }`, fog: false });
      mesh(new THREE.CylinderGeometry(0.035, 0.035, L, 8), m, g, (i - (n - 1) / 2) * W / n, H - L / 2 - 0.1, 0, false); mats.push(m);
      const gb = new GB(); gb.cyl(new V3((i - (n - 1) / 2) * W / n, H - 0.1, 0), new V3((i - (n - 1) / 2) * W / n, H + 0.1, 0), 0.008, 4); mesh(gb.build(), M.dark, g);
    }
    return {
      g, update(S) {
        mats.forEach((m, i) => {
          fixtureColor(it, S, i, _col); m.uniforms.c.value.copy(_col);
          const b = S.beat;
          m.uniforms.f.value = S.sec === 'drop' ? 1 - fract(b + i * 0.13) : S.sec === 'build' ? fract(b * 0.5) : 0.5 + 0.5 * Math.sin(S.t + i * 0.6);
          m.uniforms.k.value = S.master;
        });
      }, dispose() { mats.forEach(m => m.dispose()); }
    };
  }
});
def('followspot', {
  cat: 'luces', name: 'Cañón de seguimiento', icon: '🎯', w: 1, d: 1, params: [{ k: 'color', n: 'Color', t: 'color', d: '#ffffff' }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = Math.min(mountH(it, ctx, 6), 8); trussMesh(g, [new V3(0, 0, 0), new V3(0, H, 0)], 0.3);
    const head = new Head(g, 0, H + 0.45, 0, { spread: 0.05, soft: 1.6, hang: false });
    head.yoke.rotation.z = 0;
    const tgt = new V3(), mine = new V3();
    return {
      g, update(S) {
        g.updateWorldMatrix(true, false); mine.set(0, H, 0).applyMatrix4(g.matrixWorld);
        const T = Club.performerTarget(mine, S.t); tgt.copy(T || mine.clone().add(new V3(0, -H, 6)));
        // girar hacia el objetivo (en coordenadas locales)
        const loc = g.worldToLocal(tgt.clone()); loc.y -= H + 0.45;
        const pan = Math.atan2(loc.x, loc.z), tilt = Math.atan2(Math.hypot(loc.x, loc.z), -loc.y);
        head.aim(pan, tilt);
        head.render(_col.set(it.p.color || '#ffffff'), S.master * 1.2, S);
      }, dispose() { head.dispose(); }
    };
  }
});
def('searchlight', {
  cat: 'luces', name: 'Cañón al cielo', icon: '🔭', w: 2, d: 2, params: [{ k: 'color', n: 'Color', t: 'color', d: '#ffffff' }, { k: 'vel', n: 'Velocidad', t: 'range', min: 0.2, max: 3, step: 0.1, d: 1 }],
  build(it, ctx) {
    const g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.5, 16), M.dark, g, 0, 0.25, 0);
    const yoke = new THREE.Group(); yoke.position.y = 0.6; g.add(yoke);
    const gb = new GB(); bx(gb, -0.55, 0.3, 0, 0.08, 0.8, 0.2); bx(gb, 0.55, 0.3, 0, 0.08, 0.8, 0.2); mesh(gb.build(), M.metal, yoke);
    const drum = new THREE.Group(); drum.position.y = 0.55; yoke.add(drum);
    mesh(new THREE.CylinderGeometry(0.48, 0.42, 1.1, 20), M.metal, drum);
    const lm = glowMat(0xffffff, 4); mesh(new THREE.CircleGeometry(0.45, 20).rotateX(-Math.PI / 2), lm, drum, 0, 0.56, 0, false);
    const b = new Beam({ spread: 0.012, soft: 1.2, maxLen: 600, floor: false }); const o = new V3(), d = new V3(), q = new THREE.Quaternion();
    return {
      g, update(S) {
        const t = S.t * 0.35 * (it.p.vel || 1) + (it.id || 0) * 1.7;
        yoke.rotation.y = Math.sin(t) * 1.2 + t * 0.2; drum.rotation.x = 0.35 + 0.25 * Math.sin(t * 1.3);
        drum.updateWorldMatrix(true, false); o.set(0, 0.6, 0).applyMatrix4(drum.matrixWorld); drum.getWorldQuaternion(q); d.set(0, 1, 0).applyQuaternion(q);
        _col.set(it.p.color || '#ffffff');
        b.set(o, d, _col, S.master * (S.party ? 1.3 : 0.7), 0.9, null, 0); lm.color.copy(_col).multiplyScalar(4);
      }, dispose() { b.dispose(); }
    };
  }
});
def('matrix', {
  cat: 'luces', name: 'Matriz de lámparas', icon: '🔳', w: 3, d: 1, params: [{ k: 'pat', n: 'Patrón', t: 'sel', o: [['auto', 'Auto (sigue la música)'], ['ola', 'Ola'], ['anillos', 'Anillos'], ['aleatorio', 'Aleatorio'], ['chase', 'Persecución'], ['todas', 'Todas al ritmo'], ['fijo', 'Encendidas']], d: 'auto' }, { k: 'color', n: 'Color', t: 'color', d: '#ffb050' }, { k: 'ori', n: 'Posición', t: 'sel', o: [['pie', 'De pie'], ['techo', 'Colgada']], d: 'pie' }],
  build(it, ctx) {
    const g = new THREE.Group(), N = 5, S0 = 0.5, H = it.p.ori === 'techo' ? mountH(it, ctx, 6) : 1.5;
    if (it.p.ori === 'techo') rig(g, it, ctx, H + 1.4, 2.8); else trussMesh(g, [new V3(0, 0, 0), new V3(0, H - 1.3, 0)], 0.3);
    mesh(new THREE.BoxGeometry(N * S0 + 0.1, N * S0 + 0.1, 0.15), M.black, g, 0, H, -0.05);
    const mats = []; const geo = new THREE.CircleGeometry(0.17, 16);
    for (let i = 0; i < N * N; i++) { const m = glowMat(0xffb050, 1); mesh(geo, m, g, (i % N - 2) * S0, H + (Math.floor(i / N) - 2) * S0, 0.04, false); mats.push(m); }
    return {
      g, update(S) {
        const b = S.beat; _col.set(it.p.color || '#ffb050');
        mats.forEach((m, i) => {
          const x = i % N - 2, y = Math.floor(i / N) - 2, r = Math.hypot(x, y);
          const pt = it.p.pat || 'auto'; let v = pt === 'ola' ? 0.1 + 0.9 * Math.pow(0.5 + 0.5 * Math.sin(S.t * 3 - x * 0.9), 3) : pt === 'anillos' ? (fract(r * 0.25 - b * 0.5) < 0.3 ? 1 : 0.05) : pt === 'aleatorio' ? (noise1(S.t * 4 + i * 5.3) > 0.55 ? 1 : 0.06) : pt === 'chase' ? (Math.floor(b * 4) % 25 === i ? 1 : 0.1) : pt === 'todas' ? 0.15 + 0.85 * Math.pow(1 - fract(b), 2) : pt === 'fijo' ? 1 : S.sec === 'drop' ? (fract(r * 0.25 - b * 0.5) < 0.3 ? 1 : 0.05) : S.sec === 'build' ? (Math.floor(b * 4) % 25 === i ? 1 : 0.1) : 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(S.t * 2 + x * 0.8 + y * 0.5), 3);
          m.color.copy(_col).multiplyScalar(0.05 + v * 4 * S.master);
        });
      }
    };
  }
});
def('halo', {
  cat: 'luces', name: 'Aro LED gigante', icon: '⭕', w: 6, d: 6, hang: true, params: [{ k: 'vel', n: 'Velocidad', t: 'range', min: 0, max: 4, step: 0.1, d: 1 }, { k: 'seg', n: 'Segmentos', t: 'range', min: 2, max: 40, step: 1, d: 16 }, ...P_COLOR, { k: 'size', n: 'Diámetro', t: 'range', min: 2, max: 16, step: 0.5, d: 6 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }, { k: 'tilt', n: 'Inclinación', t: 'range', min: 0, max: 90, step: 5, d: 0 }],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 8) - 0.3, R = (it.p.size || 6) / 2;
    const ring = new THREE.Group(); ring.position.y = H; ring.rotation.x = (it.p.tilt || 0) * DEG; g.add(ring);
    mesh(new THREE.TorusGeometry(R, 0.1, 8, 64).rotateX(Math.PI / 2), M.dark, ring);
    const mat = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, beat: { value: 0 }, k: { value: 1 }, seg: { value: 16 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform vec3 c, c2; uniform float beat, k, seg; varying vec2 vUv; void main(){ float x = vUv.x; float on = step(0.5, fract(x*seg - beat*0.5)); vec3 cc = mix(c, c2, on); gl_FragColor = vec4(cc*(0.5+on*2.5)*k, 1.0); }`, fog: false });
    mesh(new THREE.TorusGeometry(R, 0.06, 6, 96).rotateX(Math.PI / 2), mat, ring, 0, -0.08, 0, false);
    if (!ctx.interior || H < ctx.ceil - 2) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const gb = new GB(); gb.cyl(new V3(Math.cos(a) * R, H, Math.sin(a) * R), new V3(0, H + R * 0.8, 0), 0.015, 4); mesh(gb.build(), M.dark, g); }
    else { const gb = new GB(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; gb.cyl(new V3(Math.cos(a) * R, H, Math.sin(a) * R), new V3(Math.cos(a) * R, ctx.ceil, Math.sin(a) * R), 0.015, 4); } mesh(gb.build(), M.dark, g); }
    return { g, update(S) { fixtureColor(it, S, 0, _col); fixtureColor(it, S, 1, _col2); mat.uniforms.c.value.copy(_col); mat.uniforms.c2.value.copy(_col2); mat.uniforms.beat.value = S.beat * (it.p.vel != null ? it.p.vel : 1); mat.uniforms.seg.value = it.p.seg || 16; mat.uniforms.k.value = S.master * (0.6 + 0.6 * Math.pow(1 - fract(S.beat), 2)); }, dispose() { mat.dispose(); } };
  }
});

/* ---------- Láseres ---------- */
const LASER_COLORS = [['verde', 'Verde'], ['rojo', 'Rojo'], ['azul', 'Azul'], ['rgb', 'RGB (multicolor)'], ['paleta', 'Paleta de la sala'], ['blanco', 'Blanco'], ['fijo', 'Color a elegir'], ['dos', 'Dos colores alternos']];
function laserColor(it, S, i, out) {
  const m = it.p.lc || 'verde';
  if (m === 'verde') return out.setRGB(0.1, 1, 0.15); if (m === 'rojo') return out.setRGB(1, 0.05, 0.05); if (m === 'azul') return out.setRGB(0.15, 0.3, 1); if (m === 'blanco') return out.setRGB(1, 1, 1);
  if (m === 'paleta') return out.set(palColor(S.pal, i + Math.floor(S.beat / 4)));
  if (m === 'fijo') return out.set(it.p.c1 || '#ff00ff');
  if (m === 'dos') return out.set((i + Math.floor(S.beat)) % 2 ? (it.p.c2 || '#00ffff') : (it.p.c1 || '#ff00ff'));
  return out.setHSL(fract(i * 0.11 + S.t * 0.1), 1, 0.5);
}
const LASER_PATS = [['auto', 'Auto (sigue la música)'], ['abanico', 'Abanico'], ['barrido', 'Barrido'], ['tunel', 'Túnel'], ['ondas', 'Ondas'], ['estrella', 'Estrella'], ['cruzados', 'Cruzados'], ['lluvia', 'Lluvia'], ['techo', 'Techo (por encima)'], ['tijera', 'Tijera'], ['espiral', 'Espiral'], ['pulso', 'Abanico que respira'], ['zigzag', 'Zigzag'], ['fijo', 'Abanico quieto']];
const P_LASER = [
  { k: 'lc', n: 'Color', t: 'sel', o: LASER_COLORS, d: 'verde' },
  { k: 'pat', n: 'Figura', t: 'sel', o: LASER_PATS, d: 'auto' },
  { k: 'n', n: 'Nº de rayos', t: 'range', min: 4, max: 32, step: 1, d: 14 },
  { k: 'vel', n: 'Velocidad', t: 'range', min: 0.2, max: 3, step: 0.1, d: 1 },
  { k: 'dim', n: 'Intensidad', t: 'range', min: 0, max: 1.5, step: 0.05, d: 1 },
  { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 },
  { k: 'act', n: 'Cuándo se enciende', t: 'sel', o: [['auto', 'Auto (más en el drop)'], ['siempre', 'Siempre'], ['drop', 'Solo en el drop']], d: 'auto' },
  { k: 'c1', n: 'Color 1', t: 'color', d: '#ff00ff', show: p => p.lc === 'fijo' || p.lc === 'dos' },
  { k: 'c2', n: 'Color 2', t: 'color', d: '#00ffff', show: p => p.lc === 'dos' },
  { k: 'aper', n: 'Apertura del abanico', t: 'range', min: 0.2, max: 2.5, step: 0.05, d: 1 },
  { k: 'incl', n: 'Inclinación', t: 'range', min: -50, max: 50, step: 5, d: 0 },
  { k: 'gros', n: 'Grosor de los rayos', t: 'range', min: 0.3, max: 4, step: 0.1, d: 1 },
  { k: 'parp', n: 'Parpadeo', t: 'sel', o: [['no', 'Sin parpadeo'], ['ritmo', 'Al ritmo'], ['rafaga', 'Ráfaga rápida'], ['chase', 'Persecución'], ['aleatorio', 'Aleatorio']], d: 'no' },
  { k: 'puntos', n: 'Puntos donde impacta', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], d: 'si' }
];
function laserItem(it, ctx, opt) {
  const g = new THREE.Group(), H = mountH(it, ctx, opt.defH || 6) - 0.2;
  if (!opt.floor && !opt.noRig) rig(g, it, ctx, H + 0.2, 0.7);
  const y = opt.floor ? 0.25 : H;
  mesh(new THREE.BoxGeometry(0.55, 0.22, 0.4), M.dark, g, 0, y, 0);
  const ap = glowMat(0x33ff55, 3); mesh(new THREE.PlaneGeometry(0.12, 0.06), ap, g, 0, y, 0.205, false);
  const n = Math.round(it.p.n || opt.n || 14), L = new Laser(Math.max(n, 32) + 8);
  const o = new V3(), d = new V3(), q = new THREE.Quaternion(), tmp = new V3();
  return {
    g, update(S) {
      const act = it.p.act || 'auto';
      let on = act === 'off' ? 0 : act === 'siempre' ? 1 : act === 'drop' ? (S.sec === 'drop' ? 1 : 0) : (S.sec === 'drop' ? 1 : S.sec === 'build' ? 0.7 : S.sec === 'break' ? 0.25 : 0.5);
      if (!S.party) on *= 0.35;
      on *= (it.p.dim != null ? it.p.dim : 1) * S.master;
      if (S.sec === 'drop' && (it.p.pat || 'auto') === 'auto') on *= fract(S.beat * 2) < 0.7 ? 1 : 0.15;
      g.updateWorldMatrix(true, false); o.set(0, y, 0.22).applyMatrix4(g.matrixWorld); g.getWorldQuaternion(q);
      laserColor(it, S, 0, _col2); ap.color.copy(_col2).multiplyScalar(2 + on * 3);
      L.begin();
      if (on > 0.01) {
        let pat = it.p.pat || opt.pat || 'auto';
        const v = it.p.vel || 1, t = S.t * v + (opt.off || 0), b = S.beat * v + (opt.off || 0);
        if (pat === 'auto') pat = S.sec === 'drop' ? ['abanico', 'tunel', 'cruzados', 'estrella'][Math.floor(S.bar / 4) % 4] : S.sec === 'build' ? 'barrido' : S.sec === 'break' ? 'techo' : ['ondas', 'abanico', 'lluvia'][Math.floor(S.bar / 8) % 3];
        const maxL = opt.long ? 400 : (S.box ? 45 : 60);
        for (let i = 0; i < n; i++) {
          const f = (n > 1 ? i / (n - 1) - 0.5 : 0) * (it.p.aper || 1);
          const pp = it.p.parp || 'no';
          if (pp === 'ritmo' && fract(b) > 0.5) continue;
          if (pp === 'rafaga' && fract(S.t * 14) > 0.5) continue;
          if (pp === 'chase' && Math.floor(b * 4) % 4 !== i % 4) continue;
          if (pp === 'aleatorio' && noise1(S.t * 6 + i * 3.7) < 0.45) continue;
          let pan = 0, tilt = 0.5;  // tilt: 0 abajo, PI/2 horizontal
          switch (pat) {
            case 'abanico': pan = f * 1.6 + 0.25 * Math.sin(t * 1.2); tilt = 1.2 + 0.25 * Math.sin(b * Math.PI / 2); break;
            case 'barrido': pan = f * 0.5 + Math.sin(t * 1.5) * 0.8; tilt = 1.0 + 0.4 * Math.sin(t * 2.3 + f * 3); break;
            case 'tunel': { const a = f * TAU + t * 1.8; pan = Math.cos(a) * 0.35; tilt = 1.25 + Math.sin(a) * 0.35; break; }
            case 'ondas': pan = f * 1.4; tilt = 1.15 + 0.3 * Math.sin(t * 3 + f * 8); break;
            case 'estrella': { const a = f * TAU + t * 0.6; pan = Math.cos(a) * 1.2; tilt = 1.3 + Math.sin(a) * 0.5 * Math.sin(b * Math.PI / 2); break; }
            case 'cruzados': pan = (i % 2 ? 1 : -1) * (0.2 + 0.6 * Math.abs(Math.sin(b * Math.PI / 4))) + f * 0.4; tilt = 1.1 + 0.2 * Math.sin(b * Math.PI); break;
            case 'lluvia': pan = f * 1.5 + Math.sin(t + i) * 0.05; tilt = 0.35 + 0.5 * fract(t * 0.3 + i * 0.37); break;
            case 'techo': pan = f * 1.8; tilt = 1.62 + 0.08 * Math.sin(t * 2 + f * 6); break;
            case 'cielo': pan = f * 1.2 + Math.sin(t * 0.7) * 0.5; tilt = 2.4 + 0.3 * Math.sin(t * 0.9 + f * 4); break;
            case 'tijera': pan = (i % 2 ? 1 : -1) * f * 1.6 * Math.sin(t * 1.4); tilt = 1.2; break;
            case 'espiral': { const a = i * 0.6 + t * 2.2; const r = 0.1 + 0.4 * (i / Math.max(1, n - 1)); pan = Math.cos(a) * r * 2; tilt = 1.25 + Math.sin(a) * r; break; }
            case 'pulso': pan = f * 1.6 * (0.4 + 0.6 * Math.abs(Math.sin(b * Math.PI / 2))); tilt = 1.2; break;
            case 'zigzag': pan = f * 1.5; tilt = 1.05 + (i % 2 ? 0.3 : -0.1) * Math.sin(t * 3); break;
            case 'fijo': pan = f * 1.5; tilt = 1.25; break;
            case 'cono': { pan = (i / n) * TAU + t * 1.2; tilt = (0.3 + 0.2 * Math.sin(b * Math.PI / 4)) * (it.p.aper || 1); break; }
            default: pan = f; tilt = 1.2;
          }
          tilt += (it.p.incl || 0) * DEG;
          if (opt.floor && tilt < 1.4) tilt = Math.PI - tilt;  // desde el suelo, hacia arriba
          const st = Math.sin(tilt);
          d.set(st * Math.sin(pan), -Math.cos(tilt), st * Math.cos(pan)).applyQuaternion(q);
          let len = maxL; if (d.y < -0.01) len = Math.min(len, floorT(o, d, 0, 0.03)); if (S.box) len = Math.min(len, rayBoxExit(o, d, S.box));
          laserColor(it, S, i, _col);
          L.add(o, d, Math.max(0.3, len), _col, (opt.w || 0.03) * (it.p.gros || 1));
        }
      }
      L.end(on * 1.4); L.dots.visible = L.dots.visible && it.p.puntos !== 'no';
    }, dispose() { L.dispose(); }
  };
}
def('laser_fan', { cat: 'laser', name: 'Láser abanico', icon: '🟩', w: 1, d: 1, hang: true, params: P_LASER, build: (it, ctx) => laserItem(it, ctx, { n: 14 }) });
def('laser_rgb', { cat: 'laser', name: 'Láser RGB de show', icon: '🌈', w: 1, d: 1, hang: true, params: P_LASER.map(p => p.k === 'lc' ? Object.assign({}, p, { d: 'rgb' }) : p.k === 'n' ? Object.assign({}, p, { d: 24 }) : p), build: (it, ctx) => laserItem(it, ctx, { n: 24 }) });
def('laser_floor', { cat: 'laser', name: 'Láser de suelo', icon: '🔺', w: 1, d: 1, params: P_LASER.filter(p => p.k !== 'h'), build: (it, ctx) => laserItem(it, ctx, { n: 10, floor: true }) });
def('laser_sky', { cat: 'laser', name: 'Láser al cielo', icon: '🚀', w: 1, d: 1, params: [P_LASER[0], P_LASER[2], P_LASER[3], P_LASER[4]], build: (it, ctx) => { it.p.pat = 'cielo'; return laserItem(it, ctx, { n: 8, floor: true, long: true, w: 0.08 }); } });
def('laser_curtain', {
  cat: 'laser', name: 'Cortina láser', icon: '🎐', w: 4, d: 1, hang: true, params: [P_LASER[0], { k: 'n', n: 'Nº de rayos', t: 'range', min: 8, max: 48, step: 1, d: 28 }, P_LASER[4], P_LASER[5], P_LASER[6]],
  build(it, ctx) {
    const g = new THREE.Group(), H = mountH(it, ctx, 6) - 0.2; rig(g, it, ctx, H + 0.2, 4);
    mesh(new THREE.BoxGeometry(4, 0.12, 0.15), M.dark, g, 0, H, 0);
    const n = it.p.n || 28, L = new Laser(n), o = new V3(), d = new V3();
    return {
      g, update(S) {
        const act = it.p.act || 'auto'; let on = act === 'siempre' ? 1 : act === 'drop' ? (S.sec === 'drop' ? 1 : 0) : (S.sec === 'drop' || S.sec === 'break' ? 1 : 0.4);
        on *= (it.p.dim != null ? it.p.dim : 1) * S.master * (S.party ? 1 : 0.4);
        g.updateWorldMatrix(true, false); L.begin();
        for (let i = 0; i < n; i++) {
          const x = (i / (n - 1) - 0.5) * 3.8, w = Math.sin(S.t * 2 + i * 0.4) * 0.12;
          o.set(x, H - 0.07, 0).applyMatrix4(g.matrixWorld); d.set(w, -1, Math.sin(S.beat * Math.PI / 2) * 0.25).normalize().transformDirection(g.matrixWorld);
          const show = S.sec !== 'drop' || fract(S.beat * 2 + i / n) < 0.6;
          if (show) { laserColor(it, S, i, _col); L.add(o, d, d.y < -0.2 ? floorT(o, d, 0, 0.03) : (o.y - 0.03) / 0.2, _col, 0.025); }
        }
        L.end(on * 1.3);
      }, dispose() { L.dispose(); }
    };
  }
});
def('liquidsky', {
  cat: 'laser', name: 'Techo de láser (liquid sky)', icon: '🌊', w: 6, d: 6, hang: true, params: [P_LASER[0], { k: 'size', n: 'Tamaño', t: 'range', min: 4, max: 30, step: 1, d: 12 }, { k: 'h', n: 'Altura (0 = auto)', t: 'range', min: 0, max: 25, step: 0.5, d: 0 }, P_LASER[4]],
  build(it, ctx) {
    const g = new THREE.Group(), H = Math.max(2.8, mountH(it, ctx, 5) - 1.5), S0 = it.p.size || 12;
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new THREE.Color() }, k: { value: 1 } }, vertexShader: SCREEN_VERT, fragmentShader: NOISE_GLSL + `uniform float t, k; uniform vec3 c; varying vec2 vUv; void main(){ vec2 p = vUv*10.0; float n = fbm(p*0.4 + vec2(t*0.15, t*0.1)); float v = fract(n*9.0 + t*0.2); float line = smoothstep(0.08, 0.0, abs(v-0.5)) ; float edge = smoothstep(0.0,0.15,vUv.x)*smoothstep(1.0,0.85,vUv.x)*smoothstep(0.0,0.15,vUv.y)*smoothstep(1.0,0.85,vUv.y); gl_FragColor = vec4(c*line*edge*k*1.4, 1.0); }`, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const pl = mesh(new THREE.PlaneGeometry(S0, S0).rotateX(-Math.PI / 2), mat, g, 0, H, 0, false); pl.renderOrder = 6;
    const sources = new Laser(2); const o = new V3(), tg = new V3(), d = new V3();
    const sx = ctx.interior ? 0 : 0; mesh(new THREE.BoxGeometry(0.4, 0.2, 0.3), M.dark, g, -S0 / 2 - 0.5, H, 0); mesh(new THREE.BoxGeometry(0.4, 0.2, 0.3), M.dark, g, S0 / 2 + 0.5, H, 0);
    trussMesh(g, [new V3(-S0 / 2 - 0.5, 0, 0), new V3(-S0 / 2 - 0.5, H - 0.1, 0)], 0.25); trussMesh(g, [new V3(S0 / 2 + 0.5, 0, 0), new V3(S0 / 2 + 0.5, H - 0.1, 0)], 0.25);
    return {
      g, update(S) {
        const on = (it.p.dim != null ? it.p.dim : 1) * S.master * (S.sec === 'break' || S.sec === 'build' ? 1.2 : S.sec === 'drop' ? 0.8 : 0.6) * (S.party ? 1 : 0.4);
        laserColor(it, S, 0, _col); mat.uniforms.c.value.copy(_col); mat.uniforms.t.value = S.t; mat.uniforms.k.value = on;
      }, dispose() { mat.dispose(); sources.dispose(); }
    };
  }
});
