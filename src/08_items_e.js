/* ---------- Temáticas de escenario (estilo festival): castillo, bosque, templo, nave, océano, dragón, libro, ciudad, volcán, hielo ---------- */
const TEMAS = [['ninguna', 'Sin temática'], ['castillo', '🏰 Castillo de cuento'], ['bosque', '🌳 Bosque mágico'], ['templo', '🗿 Templo maya'], ['futuro', '🚀 Nave del futuro'], ['oceano', '🐚 Océano / Atlántida'], ['dragon', '🐉 Dragón'], ['libro', '📖 Libro de cuentos'], ['ciudad', '🌃 Ciudad neón'], ['volcan', '🌋 Volcán'], ['hielo', '❄️ Reino de hielo']];
const TEMA_TONO = { castillo: '#b9b2a6', bosque: '#5a4632', templo: '#9c8a6a', futuro: '#c9d0dc', oceano: '#d8c6b0', dragon: '#3a2e2a', libro: '#efe6d2', ciudad: '#2a2d3a', volcan: '#3b2a24', hielo: '#cfe6ff' };
const P_TEMA = [
  { k: 'tono', n: 'Color de la estructura', t: 'color', d: '' },
  { k: 'tbri', n: 'Brillo de las luces del decorado', t: 'range', min: 0.1, max: 2, step: 0.05, d: 1 },
  { k: 'tcol', n: 'Color de las luces del decorado', t: 'sel', o: [['paleta', 'Paleta de la sala (cambia con la música)'], ['fijo', 'Un color fijo'], ['arcoiris', 'Arcoíris']], d: 'paleta' },
  { k: 'tcolor', n: 'Color fijo', t: 'color', d: '#ffb040', show: p => p.tcol === 'fijo' },
  { k: 'tanim', n: 'Animación al ritmo', t: 'sel', o: [['si', 'Sí'], ['suave', 'Suave'], ['no', 'Quieto']], d: 'si' },
  { k: 'tfx', n: 'Efectos especiales en el drop (fuego, chispas, humo…)', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], d: 'si' }
];
function buildTheme(g, tema, W, H, D, it) {
  const T = new THREE.Group(); g.add(T);
  const tono = it.p.tono || TEMA_TONO[tema] || '#999999';
  const matS = std(new THREE.Color(tono), tema === 'futuro' || tema === 'hielo' ? 0.25 : 0.85, tema === 'futuro' ? 0.7 : 0, tema === 'hielo' ? { transparent: true, opacity: 0.8 } : {});
  const matD = std(new THREE.Color(tono).multiplyScalar(0.55), 0.9, 0);
  const matV = std(0x2f5a2a, 0.85, 0, { flatShading: true });   // vegetación
  const glows = [];   // { m, k, i, mode }
  const G = (k, i, mode) => { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); glows.push({ m, k: k || 1, i: i || 0, mode: mode || 'pulse' }); return m; };
  const gbS = new GB(), gbD = new GB(), gbV = new GB();
  const add = (geo, mat, x, y, z, ry, rx, rz) => { const m = mesh(geo, mat, T, x, y, z); if (ry) m.rotation.y = ry; if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; return m; };
  const fxPts = [];   // puntos donde salen los efectos del drop [x,y,z,tipo]
  let pts = null, ptsBase = null, ptsAnim = null;   // partículas propias (luciérnagas, burbujas, farolillos)
  const R = (a, b) => a + Math.random() * (b - a);
  const zb = -D / 2;   // fondo del decorado
  switch (tema) {
    case 'castillo': {
      const ww = W * 0.62, wh = H * 0.5;
      bx(gbS, 0, wh / 2, zb + 0.8, ww, wh, 1.6);
      for (let x = -ww / 2 + 0.4; x <= ww / 2 - 0.3; x += 0.9) bx(gbS, x, wh + 0.3, zb + 0.8, 0.5, 0.6, 1.6);
      const tw = [[-W * 0.33, H * 0.75, W * 0.055], [W * 0.33, H * 0.75, W * 0.055], [-W * 0.47, H * 0.55, W * 0.045], [W * 0.47, H * 0.55, W * 0.045], [0, H * 0.9, W * 0.07]];
      tw.forEach(([x, h, r], k) => {
        const z = k === 4 ? zb + 0.6 : zb + 1.2;
        gbS.cyl(new V3(x, 0, z), new V3(x, h, z), r, 16);
        add(new THREE.ConeGeometry(r * 1.35, h * 0.35, 16), std(0x2a3a8a, 0.6, 0.1), x, h + h * 0.175, z);
        add(new THREE.TorusGeometry(r * 1.36, 0.06, 6, 24).rotateX(Math.PI / 2), G(1.4, k, 'pal'), x, h + 0.02, z);
        for (let j = 0; j < 3; j++) add(new THREE.PlaneGeometry(r * 0.4, r * 0.7), G(0.9, k + j, 'flick'), x, h * (0.35 + j * 0.2), z + r + 0.02);
        add(new THREE.PlaneGeometry(0.9, 0.55), G(1, k, 'pal'), x + 0.45, h + h * 0.38, z).userData.flag = 1;
        add(new THREE.CylinderGeometry(0.03, 0.03, 1.2), M.metal, x, h + h * 0.33, z);
      });
      add(new THREE.TorusGeometry(ww * 0.14, 0.18, 8, 32, Math.PI), G(1.6, 0, 'pal'), 0, wh * 0.45, zb + 1.65);
      add(new THREE.PlaneGeometry(ww * 0.26, wh * 0.5), G(0.5, 1, 'pulse'), 0, wh * 0.25, zb + 1.62);
      fxPts.push([-W * 0.33, H * 1.05, zb + 1.2, 'chispas'], [W * 0.33, H * 1.05, zb + 1.2, 'chispas'], [0, H * 1.2, zb + 0.6, 'chispas']);
      break;
    }
    case 'bosque': {
      for (let k = 0; k < 9; k++) {
        const side = k % 2 ? 1 : -1, x = side * R(W * 0.12, W * 0.5), z = zb + R(0.5, D * 0.8), h = R(H * 0.55, H * 1.05), r = R(0.35, 0.8);
        gbD.cyl(new V3(x, 0, z), new V3(x + R(-0.6, 0.6), h * 0.75, z), r, 8, r * 0.45);
        for (let j = 0; j < 4; j++) { const s = R(1.4, 2.6) * (h / H) * 2; const c = add(new THREE.IcosahedronGeometry(s, 0), matV, x + R(-1.5, 1.5), h * R(0.65, 1), z + R(-1, 1)); c.scale.y = 0.7; }
        for (let j = 0; j < 3; j++) add(new THREE.SphereGeometry(0.12, 8, 6), G(1.8, k + j, 'flick'), x + R(-1.5, 1.5), h * R(0.6, 0.9), z + R(0.5, 1.5));
      }
      for (let k = 0; k < 7; k++) {
        const x = R(-W * 0.5, W * 0.5), z = zb + R(0.8, D), h = R(1.2, H * 0.35), r = h * R(0.5, 0.8);
        if (Math.abs(x) < W * 0.15 && z > zb + D * 0.5) continue;
        gbS.cyl(new V3(x, 0, z), new V3(x, h, z), r * 0.18, 10, r * 0.24);
        const cap = add(new THREE.SphereGeometry(r, 18, 10, 0, TAU, 0, Math.PI / 2), G(0.9, k, 'pal'), x, h, z); cap.scale.y = 0.55;
        for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; add(new THREE.SphereGeometry(r * 0.09, 6, 4), M.white, x + Math.cos(a) * r * 0.6, h + r * 0.3, z + Math.sin(a) * r * 0.6); }
      }
      const P = []; for (let i = 0; i < 160; i++) P.push(new V3(R(-W * 0.55, W * 0.55), R(0.5, H), zb + R(0, D + 2)));
      pts = bulbs(T, P, 0.35, 0xffee88); ptsBase = P.map(p => p.clone()); ptsAnim = 'luciernagas';
      fxPts.push([-W * 0.3, 0.3, zb + D * 0.7, 'humo'], [W * 0.3, 0.3, zb + D * 0.7, 'humo']);
      break;
    }
    case 'templo': {
      const tiers = 6, bw = W * 0.5, th = H * 0.7 / tiers;
      for (let k = 0; k < tiers; k++) { const f = 1 - k / tiers * 0.75; bx(gbS, 0, th * k + th / 2, zb + D * 0.4, bw * f, th, D * 0.8 * f); add(new THREE.BoxGeometry(bw * f + 0.02, 0.08, 0.05), G(1.2, k, 'chase'), 0, th * (k + 1) - 0.05, zb + D * 0.4 + D * 0.4 * f + 0.03); }
      bx(gbS, 0, H * 0.7 + th * 0.8, zb + D * 0.4, bw * 0.28, th * 1.6, D * 0.25);
      add(new THREE.PlaneGeometry(bw * 0.12, th * 1.1), G(1.6, 0, 'pal'), 0, H * 0.7 + th * 0.65, zb + D * 0.4 + D * 0.126);
      add(new THREE.BoxGeometry(bw * 0.08, H * 0.7, 0.05), G(0.8, 1, 'pulse'), 0, H * 0.35, zb + D * 0.4 + D * 0.4 * (1 - 0.75 * 0.5) + 0.5);
      for (const s of [-1, 1]) {
        const x = s * W * 0.42, z = zb + 1.5, hh = H * 0.55;
        bx(gbS, x, hh / 2, z, 2.4, hh, 2); bx(gbD, x, hh * 0.78, z + 1.05, 2.0, 0.35, 0.2); bx(gbD, x, hh * 0.42, z + 1.05, 1.0, 0.5, 0.25);
        for (const e of [-0.5, 0.5]) add(new THREE.BoxGeometry(0.4, 0.25, 0.05), G(2.2, 0, 'eyes'), x + e, hh * 0.62, z + 1.04);
        gbD.cyl(new V3(x + s * 2, 0, z + 1.5), new V3(x + s * 2, 2.2, z + 1.5), 0.15, 8);
        fxPts.push([x + s * 2, 2.3, z + 1.5, 'fuego']);
      }
      fxPts.push([0, H * 0.7 + th * 1.7, zb + D * 0.4, 'fuego']);
      break;
    }
    case 'futuro': {
      for (let k = 0; k < 6; k++) { const z = zb + k * D / 5, r = W * 0.5 * (1 - k * 0.07); const a = add(new THREE.TorusGeometry(r, 0.22, 8, 48, Math.PI), matS, 0, 0, z); add(new THREE.TorusGeometry(r - 0.25, 0.05, 6, 48, Math.PI), G(1.5, k, 'chase'), 0, 0, z + 0.05); a.scale.y = H / r * 0.95; T.children[T.children.length - 1].scale.y = H / r * 0.95; }
      const pr = Math.min(W * 0.16, H * 0.3);
      add(new THREE.TorusGeometry(pr, 0.35, 12, 64), matS, 0, H * 0.55, zb + 0.4);
      add(new THREE.TorusGeometry(pr * 0.92, 0.08, 8, 64), G(2, 0, 'pal'), 0, H * 0.55, zb + 0.6);
      const portal = add(new THREE.CircleGeometry(pr * 0.88, 48), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new THREE.Color() }, k: { value: 1 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform float t, k; uniform vec3 c; varying vec2 vUv; void main(){ vec2 p = vUv*2.0-1.0; float r = length(p), a = atan(p.y,p.x); float s = 0.5+0.5*sin(a*6.0 + r*14.0 - t*4.0); float v = s*smoothstep(1.0,0.2,r) + smoothstep(0.25,0.0,r)*1.5; gl_FragColor = vec4(c*v*k, 1.0); }`, fog: false }), 0, H * 0.55, zb + 0.45);
      glows.push({ portal: portal.material });
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { bx(gbS, s * (W * 0.32 + j * 1.2), H * (0.25 + j * 0.06), zb + 1 + j * 0.6, 0.6, H * (0.5 + j * 0.12), 0.6); add(new THREE.BoxGeometry(0.08, H * (0.5 + j * 0.12), 0.05), G(1.4, j, 'chase'), s * (W * 0.32 + j * 1.2), H * (0.25 + j * 0.06), zb + 1.31 + j * 0.6); }
      fxPts.push([-W * 0.35, 0.2, zb + 2, 'co2'], [W * 0.35, 0.2, zb + 2, 'co2']);
      break;
    }
    case 'oceano': {
      const sr = Math.min(W * 0.32, H * 0.75), n = 13;
      for (let k = 0; k < n; k++) { const a = Math.PI * (0.05 + 0.9 * k / (n - 1)); gbS.cyl(new V3(0, 0, zb + 0.6), new V3(Math.cos(a) * sr, Math.sin(a) * sr, zb + 0.6 + Math.sin(a) * 0.8), 0.25, 8, 0.9); }
      add(new THREE.TorusGeometry(sr * 0.98, 0.12, 6, 48, Math.PI), G(1.4, 0, 'wave'), 0, 0, zb + 0.9);
      for (let k = 0; k < 10; k++) {
        const s = k % 2 ? 1 : -1, x = s * R(W * 0.3, W * 0.52), z = zb + R(0.5, D), h = R(2, H * 0.55);
        const base = new V3(x, 0, z), top = new V3(x + R(-1, 1), h, z); gbV.cyl(base, top, 0.35, 7, 0.15);
        for (let j = 0; j < 3; j++) { const m = base.clone().lerp(top, R(0.3, 0.8)); gbV.cyl(m, m.clone().add(new V3(R(-1.5, 1.5), R(0.8, 1.8), R(-0.5, 0.5))), 0.14, 6, 0.06); }
        add(new THREE.SphereGeometry(0.2, 8, 6), G(1.6, k, 'pal'), top.x, top.y, top.z);
      }
      matV.color.set(0xd2507a);
      const P = []; for (let i = 0; i < 200; i++) P.push(new V3(R(-W * 0.5, W * 0.5), R(0, H), zb + R(0, D + 2)));
      pts = bulbs(T, P, 0.28, 0x9fe8ff); ptsBase = P.map(p => p.clone()); ptsAnim = 'burbujas';
      fxPts.push([0, 0.3, zb + 1.5, 'humo']);
      break;
    }
    case 'dragon': {
      const hy = H * 0.72, hz = zb + 1.6;
      bx(gbS, 0, hy, hz, 3.2, 2.4, 3); bx(gbS, 0, hy - 0.7, hz + 2.2, 2.4, 1.2, 2.2); bx(gbD, 0, hy - 1.45, hz + 2.1, 2.2, 0.35, 2);
      gbS.cyl(new V3(0, 0, zb), new V3(0, hy - 0.8, hz - 0.6), 1.3, 10, 1.0);
      for (const s of [-1, 1]) {
        gbD.cyl(new V3(s * 1.1, hy + 1.1, hz - 0.6), new V3(s * 1.9, hy + 2.9, hz - 1.8), 0.32, 6, 0.02);
        add(new THREE.BoxGeometry(0.55, 0.3, 0.06), G(2.5, 0, 'eyes'), s * 0.85, hy + 0.35, hz + 1.52);
        const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.lineTo(s * W * 0.45, H * 0.45); wing.lineTo(s * W * 0.42, H * 0.1); wing.lineTo(s * W * 0.3, H * 0.22); wing.lineTo(s * W * 0.25, -H * 0.05); wing.lineTo(s * W * 0.12, H * 0.1); wing.lineTo(0, -0.5);
        const wm = add(new THREE.ShapeGeometry(wing), std(new THREE.Color(tono).multiplyScalar(0.8), 0.8, 0, { side: THREE.DoubleSide }), s * 1.2, hy - 1, zb + 0.5); wm.userData.wing = s;
        for (let j = 1; j <= 3; j++) add(new THREE.CylinderGeometry(0.05, 0.05, 1).translate(0, 0.5, 0), G(1.3, j, 'pal'), s * 1.2, hy - 1, zb + 0.55).userData.rib = [s, j];
      }
      fxPts.push([0, hy - 1.3, hz + 3.3, 'aliento']);
      break;
    }
    case 'libro': {
      const pw = W * 0.38, ph = H * 0.8;
      for (const s of [-1, 1]) {
        const pg = new THREE.PlaneGeometry(pw, ph, 16, 1); const pa = pg.attributes.position;
        for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + pw / 2, u = x / pw; pa.setX(i, s * x * Math.cos(0.25)); pa.setZ(i, Math.sin(u * Math.PI) * 0.8 + u * 1.5); }
        pg.computeVertexNormals(); add(pg, std(0xf3ead6, 0.9, 0, { side: THREE.DoubleSide }), 0, ph / 2 + 0.3, zb + 0.5);
        for (let j = 0; j < 9; j++) { const ln = add(new THREE.PlaneGeometry(pw * R(0.45, 0.75), 0.12), G(1.2, j, 'chase'), s * pw * 0.48, ph * (0.85 - j * 0.08) + 0.3, zb + 1.5 + 0.9); ln.rotation.y = -s * 0.35; }
        bx(gbD, s * pw * 0.5, 0.15, zb + 1.2, pw * 1.02, 0.3, 2.6);
      }
      const P = []; for (let i = 0; i < 60; i++) P.push(new V3(R(-W * 0.55, W * 0.55), R(2, H * 1.1), zb + R(1, D + 3)));
      pts = bulbs(T, P, 0.7, 0xffb050); ptsBase = P.map(p => p.clone()); ptsAnim = 'farolillos';
      fxPts.push([-pw, ph + 0.5, zb + 1, 'confeti'], [pw, ph + 0.5, zb + 1, 'confeti']);
      break;
    }
    case 'ciudad': {
      const winTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 128); for (let i = 0; i < 8; i++) for (let j = 0; j < 16; j++) if (Math.random() < 0.55) { x.fillStyle = '#fff'; x.fillRect(i * 8 + 2, j * 8 + 2, 4, 5); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
      for (let k = 0; k < 16; k++) {
        const x = -W * 0.55 + k * W * 1.1 / 15, h = Math.abs(x) < W * 0.12 ? R(H * 0.35, H * 0.5) : R(H * 0.45, H * 1.1), w = R(1.4, 2.8), d = R(1.5, 3), z = zb + R(0, D * 0.4);
        bx(gbS, x, h / 2, z, w, h, d);
        const wm = new THREE.MeshBasicMaterial({ map: winTex.clone(), color: 0xffffff, fog: false }); wm.map.needsUpdate = true; wm.map.repeat.set(w / 2, h / 4); glows.push({ m: wm, k: 0.55, i: k, mode: 'win' });
        add(new THREE.PlaneGeometry(w * 0.9, h * 0.92), wm, x, h / 2, z + d / 2 + 0.02);
        add(new THREE.BoxGeometry(w + 0.05, 0.07, 0.07), G(1.8, k, 'pal'), x, h, z + d / 2 + 0.04);
        if (k % 3 === 0) add(new THREE.CylinderGeometry(0.03, 0.03, 2).translate(0, 1, 0), G(1.5, k, 'blink'), x, h, z);
      }
      fxPts.push([-W * 0.2, H * 0.6, zb, 'chispas'], [W * 0.2, H * 0.6, zb, 'chispas']);
      break;
    }
    case 'volcan': {
      const vr = Math.min(W * 0.42, H * 0.9);
      gbS.cyl(new V3(0, 0, zb + D * 0.3), new V3(0, H * 0.85, zb + D * 0.3), vr, 20, vr * 0.18);
      for (const s of [-1, 1]) gbS.cyl(new V3(s * W * 0.45, 0, zb + 1), new V3(s * W * 0.45, H * 0.4, zb + 1), vr * 0.45, 14, vr * 0.08);
      add(new THREE.CircleGeometry(vr * 0.16, 24).rotateX(-Math.PI / 2), G(2.5, 0, 'lava'), 0, H * 0.85 + 0.02, zb + D * 0.3);
      for (let k = 0; k < 7; k++) {   // ríos de lava
        const a = -Math.PI / 2 + (k - 3) * 0.28, P = []; for (let j = 0; j <= 6; j++) { const u = j / 6, r = vr * (0.18 + 0.82 * u), y = H * 0.85 * (1 - u); P.push(new V3(Math.sin(a + Math.sin(j * 1.7 + k) * 0.08) * r, y + 0.1, zb + D * 0.3 - Math.cos(a) * r + 0.1)); }
        const tm = neonTube(T, P, 0.18, 0xff5010, 2); glows.push({ m: tm.material, k: 2, i: k, mode: 'lava' });
      }
      fxPts.push([0, H * 0.86, zb + D * 0.3, 'erupcion']);
      break;
    }
    case 'hielo': {
      const ice = std(0xbfe4ff, 0.08, 0.1, { transparent: true, opacity: 0.72, emissive: new THREE.Color(0x1a4a7a), emissiveIntensity: 0.6 });
      for (let k = 0; k < 26; k++) {
        const s = k % 2 ? 1 : -1, x = k < 4 ? R(-W * 0.12, W * 0.12) : s * R(W * 0.1, W * 0.55), z = zb + R(0, D), h = k < 4 ? R(H * 0.8, H * 1.1) : R(1.5, H * 0.75), r = h * R(0.08, 0.16);
        const c = add(new THREE.ConeGeometry(r, h, 5), ice, x, h / 2, z); c.rotation.z = R(-0.2, 0.2); c.rotation.x = R(-0.15, 0.15);
        if (k % 3 === 0) add(new THREE.ConeGeometry(r * 0.35, h * 0.9, 5), G(1.2, k, 'pal'), x, h * 0.45, z + r * 0.3).rotation.copy(c.rotation);
      }
      add(new THREE.TorusGeometry(Math.min(W * 0.22, H * 0.5), 0.5, 6, 32, Math.PI), ice, 0, 0, zb + D * 0.6);
      add(new THREE.TorusGeometry(Math.min(W * 0.22, H * 0.5) - 0.3, 0.08, 6, 32, Math.PI), G(1.6, 0, 'pal'), 0, 0, zb + D * 0.6 + 0.3);
      const P = []; for (let i = 0; i < 150; i++) P.push(new V3(R(-W * 0.55, W * 0.55), R(0, H * 1.2), zb + R(0, D + 3)));
      pts = bulbs(T, P, 0.2, 0xffffff); ptsBase = P.map(p => p.clone()); ptsAnim = 'nieve';
      fxPts.push([-W * 0.3, 0.3, zb + 2, 'co2'], [W * 0.3, 0.3, zb + 2, 'co2']);
      break;
    }
  }
  if (gbS.pos.length) mesh(gbS.build(), matS, T);
  if (gbD.pos.length) mesh(gbD.build(), matD, T);
  if (gbV.pos.length) mesh(gbV.build(), matV, T);
  const _w = new V3(); let lastDrop = false, lastB = -1;
  return {
    T, update(S, dt) {
      dt = Math.min(0.1, dt || 0.016);
      const an = it.p.tanim || 'si', amp = an === 'no' ? 0 : an === 'suave' ? 0.4 : 1, bri = (it.p.tbri != null ? it.p.tbri : 1) * S.master * (S.party ? 1 : 0.45);
      const fb = fract(S.beat), pulse = 1 - amp * 0.6 * (1 - Math.pow(1 - fb, 2)), cm = it.p.tcol || 'paleta';
      for (const q of glows) {
        if (q.portal) { q.portal.uniforms.t.value = S.t * (0.5 + amp); q.portal.uniforms.c.value.set(palColor(S.pal, Math.floor(S.beat / 4))); q.portal.uniforms.k.value = bri * 1.6; continue; }
        if (cm === 'fijo') _col.set(it.p.tcolor || '#ffb040'); else if (cm === 'arcoiris') _col.setHSL(fract(S.t * 0.05 + q.i * 0.07), 1, 0.5); else _col.set(palColor(S.pal, q.i + Math.floor(S.beat / (S.sec === 'drop' ? 1 : 4))));
        let v = 1;
        switch (q.mode) {
          case 'pulse': v = pulse; break;
          case 'pal': v = 0.75 + 0.25 * pulse; break;
          case 'flick': v = 0.6 + 0.4 * noise1(S.t * 3 + q.i * 7); _col.lerp(_col2.setRGB(1, 0.8, 0.45), 0.6); break;
          case 'chase': v = amp ? ((Math.floor(S.beat * 2) + q.i) % 4 === 0 ? 1.3 : 0.35) : 1; break;
          case 'eyes': v = S.sec === 'drop' ? 0.6 + 0.8 * Math.pow(1 - fb, 2) : 0.5; _col.set(S.sec === 'drop' ? '#ff2a00' : '#ff9a20'); break;
          case 'wave': v = 0.6 + 0.4 * Math.sin(S.t * 2); break;
          case 'win': v = 0.7 + 0.3 * pulse; _col.lerp(_col2.setRGB(1, 0.85, 0.6), 0.65); break;
          case 'blink': v = fract(S.t * 0.8 + q.i * 0.3) < 0.15 ? 1.5 : 0.15; _col.setRGB(1, 0.1, 0.1); break;
          case 'lava': v = 0.65 + 0.35 * noise1(S.t * 1.5 + q.i * 3) + (S.sec === 'drop' ? 0.4 * Math.pow(1 - fb, 2) : 0); _col.setRGB(1, 0.32, 0.05); break;
        }
        q.m.color.copy(_col).multiplyScalar(q.k * v * bri * 1.6);
      }
      // partículas propias
      if (pts) {
        const pa = pts.geometry.attributes.position, t = S.t;
        for (let i = 0; i < ptsBase.length; i++) {
          const b = ptsBase[i];
          if (ptsAnim === 'luciernagas') pa.setXYZ(i, b.x + Math.sin(t * 0.5 + i) * 0.8, b.y + Math.sin(t * 0.7 + i * 1.3) * 0.5, b.z + Math.cos(t * 0.4 + i) * 0.8);
          else if (ptsAnim === 'burbujas') pa.setXYZ(i, b.x + Math.sin(t + i) * 0.2, (b.y + t * (0.4 + (i % 7) * 0.1)) % H, b.z);
          else if (ptsAnim === 'farolillos') pa.setXYZ(i, b.x + Math.sin(t * 0.2 + i) * 0.5, b.y + Math.sin(t * 0.3 + i * 2) * 0.6, b.z);
          else if (ptsAnim === 'nieve') pa.setXYZ(i, b.x + Math.sin(t * 0.5 + i) * 0.4, H * 1.2 - ((H * 1.2 - b.y + t * (0.3 + (i % 5) * 0.08)) % (H * 1.2)), b.z);
        }
        pa.needsUpdate = true; pts.material.opacity = Math.min(1, bri);
      }
      // alas del dragón y banderas
      for (const c of T.children) {
        if (c.userData.wing) c.rotation.y = c.userData.wing * (0.15 + amp * 0.12 * Math.sin(S.t * 1.2 + (S.sec === 'drop' ? S.beat * Math.PI : 0)));
        else if (c.userData.flag) c.rotation.y = Math.sin(S.t * 3 + c.position.x) * 0.3;
        else if (c.userData.rib) { const [s, j] = c.userData.rib; c.rotation.z = -s * (0.4 + j * 0.3); c.scale.y = W * 0.12 * j; }
      }
      // efectos del drop
      const drop = S.party && S.sec === 'drop' && (it.p.tfx || 'si') === 'si';
      if (drop && fxPts.length) {
        const bi = Math.floor(S.beat), kick = !lastDrop || bi !== lastB; lastB = bi;
        for (const [x, y, z, k] of fxPts) {
          _w.set(x, y, z); T.localToWorld(_w);
          if (k === 'fuego') Emit.flame(_w.x, _w.y, _w.z, 2.5, 1);
          else if (k === 'aliento') { if (fract(S.beat / 4) < 0.5) for (let i = 0; i < 3; i++) Emit.flame(_w.x, _w.y, _w.z, 1.5, 1.4); }
          else if (k === 'erupcion') { if (kick) Emit.sparkFountain(_w.x, _w.y, _w.z, 9, _col.setRGB(1, 0.45, 0.1), 60); if (Math.random() < 0.3) Emit.smoke(_w.x, _w.y, _w.z, _col.setRGB(0.15, 0.12, 0.1), 2, 2, 3, 3, 6); }
          else if (kick && k === 'chispas') Emit.sparkFountain(_w.x, _w.y, _w.z, 5, _col.set(palColor(S.pal, 1)), 40);
          else if (kick && k === 'co2' && Math.floor(S.beat) % 4 === 0) Emit.co2(_w.x, _w.y, _w.z, _v2.set(0, 1, 0));
          else if (kick && k === 'confeti' && Math.floor(S.beat) % 8 === 0) Emit.confetti(_w.x, _w.y, _w.z, _v2.set(0, 1, 0.3), 40, S.pal);
          else if (k === 'humo' && Math.random() < 0.15) Emit.smoke(_w.x, _w.y, _w.z, _col.setRGB(0.6, 0.65, 0.7), 2, 3, 0.4, 4, 7);
        }
      }
      lastDrop = drop;
    }
  };
}

// decorado temático suelto (para poner detrás de cualquier escenario o en el exterior)
def('tematica', {
  cat: 'escenario', name: 'Decorado temático (festival)', icon: '🏰', w: 20, d: 6, block: true,
  desc: 'Escenografía gigante tipo festival: castillo, bosque mágico, templo maya, nave del futuro, océano, dragón, libro de cuentos, ciudad neón, volcán o reino de hielo. Ponlo detrás de un escenario. Sus luces van con la música y en el drop lanza fuego, chispas o humo.',
  params: [{ k: 'tema', n: 'Temática', t: 'sel', o: TEMAS.slice(1), d: 'castillo' },
    { k: 'ancho', n: 'Ancho (m)', t: 'range', min: 8, max: 80, step: 1, d: 24 },
    { k: 'alto', n: 'Alto (m)', t: 'range', min: 4, max: 40, step: 0.5, d: 12 },
    { k: 'fondo', n: 'Fondo (m)', t: 'range', min: 2, max: 20, step: 0.5, d: 6 }, ...P_TEMA],
  build(it, ctx) {
    const g = new THREE.Group(), W = it.p.ancho || 24, H = Math.min(it.p.alto || 12, ctx.interior ? ctx.ceil - 0.3 : 99), D = it.p.fondo || 6; it._w = W; it._d = D;
    const th = buildTheme(g, it.p.tema || 'castillo', W, H, D, it);
    return { g, update: th.update };
  }
});
// las tres plataformas de escenario también pueden llevar temática integrada
for (const id of ['stage_s', 'stage_l', 'stage_mega']) {
  const d = ITEMS[id]; if (!d || d.params.some(p => p.k === 'tema')) continue;
  d.params = [...d.params, { k: 'tema', n: '🎪 Temática del escenario', t: 'sel', o: TEMAS, d: 'ninguna' },
    { k: 'tw', n: 'Ancho del decorado (× escenario)', t: 'range', min: 1, max: 3, step: 0.1, d: 1.6, show: p => (p.tema || 'ninguna') !== 'ninguna' },
    { k: 'th2', n: 'Alto del decorado (m)', t: 'range', min: 4, max: 40, step: 0.5, d: 12, show: p => (p.tema || 'ninguna') !== 'ninguna' },
    { k: 'tf', n: 'Fondo del decorado (m)', t: 'range', min: 2, max: 16, step: 0.5, d: 5, show: p => (p.tema || 'ninguna') !== 'ninguna' },
    ...P_TEMA.map(p => Object.assign({}, p, { show: q => (q.tema || 'ninguna') !== 'ninguna' && (!p.show || p.show(q)) }))];
  const b0 = d.build;
  d.build = function (it, ctx) {
    const R = b0.call(this, it, ctx), tema = it.p.tema || 'ninguna';
    if (tema === 'ninguna') return R;
    const W = (it.p.ancho || it._w || 10) * (it.p.tw || 1.6), D = it.p.tf || 5, Hs = Math.min(it.p.th2 || 12, ctx.interior ? ctx.ceil - 0.3 : 99), SD = it.p.fondo || it._d || 5;
    const holder = new THREE.Group(); holder.position.z = -SD / 2 - D / 2 + 0.3; R.g.add(holder);
    const th = buildTheme(holder, tema, W, Hs, D, it), u0 = R.update;
    R.blocks = (R.blocks || []).concat([[-W / 2, -SD / 2 - D - 0.3, W / 2, -SD / 2 + 0.2]]);   // nadie pasa por detrás del escenario ni por el decorado
    R.update = function (S, dt) { if (u0) u0.call(this, S, dt); th.update(S, dt); };
    return R;
  };
}

/* ---------- Iluminación configurable del megaescenario: cualquier tipo de aparato en cada barra y columna ---------- */
const RIG_TYPES = [['ninguna', 'Nada'], ['beam', 'Cabezas beam'], ['beam4', 'Barras de 4 beams'], ['spot', 'Cabezas spot'], ['wash', 'Cabezas wash'], ['estrobo', 'Estrobos'], ['ledbar', 'Barra LED pixel corrida'], ['mix', 'Mezcla beam + wash']];
const RIG_SETS = [
  ['top', '⬆ Barra superior delantera'], ['mid', '➖ Barra media delantera'], ['back', '⬆ Barra superior trasera'],
  ['side', '↔ Barras laterales de arriba'], ['colf', '▮ Columnas delanteras'], ['colb', '▮ Columnas traseras'], ['extra', '➕ Barras extra delante']
];
const RIG_PRESETS = [['personal', 'Personalizado (lo que elijas abajo)'], ['maxbeam', '🔥 Máximo de barras de 4 beams (barras y patas)'], ['maxcab', '🔥 Máximo de cabezas beam (barras y patas)'], ['maxmix', '🔥 Máximo mezcla (4 beams en barras, beams en patas)']];
function rigParams(defs, withTruss) {
  const L = [];
  if (withTruss) L.push({ k: 'rtruss', n: '🏗 Estructura truss sobre el escenario', t: 'sel', o: [['no', 'No'], ['si', 'Sí']], d: 'no' }, { k: 'ralt', n: '🏗 Altura de la estructura (m)', t: 'range', min: 3, max: 16, step: 0.5, d: 6, show: p => p.rtruss === 'si' });
  const on = p => !withTruss || p.rtruss === 'si';
  L.push({ k: 'rpre', n: '🎛 Montaje de luces', t: 'sel', o: RIG_PRESETS, d: 'personal', show: on });
  for (const [k, n] of RIG_SETS) {
    const d = defs[k] || 'ninguna';
    L.push({ k: 'r' + k, n: '🎛 ' + n + ': aparatos', t: 'sel', o: RIG_TYPES, d, show: p => on(p) && (p.rpre || 'personal') === 'personal' });
    L.push({ k: 'n' + k, n: '🎛 ' + n + ': cantidad (0 = automática)', t: 'range', min: 0, max: k.startsWith('col') ? 12 : 40, step: 1, d: 0, show: p => on(p) && (p.rpre || 'personal') === 'personal' && (p['r' + k] || d) !== 'ninguna' });
  }
  L.find(p => p.k === 'nextra').n = '🎛 Barras extra: aparatos por barra (0 = automática)';
  L.push({ k: 'bextra', n: '🎛 Número de barras extra', t: 'range', min: 1, max: 4, step: 1, d: 2, show: p => on(p) && (p.rpre || 'personal') === 'personal' && (p.rextra || defs.extra || 'ninguna') !== 'ninguna' });
  return L;
}
const RIG_DEF_MEGA = { top: 'beam', mid: 'wash' }, RIG_DEF_L = { top: 'beam' }, RIG_DEF_S = {};
// monta los aparatos de un tramo a → b. vert: el tramo es una columna (miran al frente)
function rigBuild(g, type, n, a, b, vert, list) {
  if (type === 'ninguna' || n <= 0) return;
  const L = a.distanceTo(b), dir = new V3().subVectors(b, a).normalize();
  const strip = type === 'ledbar';
  if (strip) {   // barra LED a lo largo de todo el tramo
    const mat = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, b: { value: 0 }, k: { value: 1 }, n: { value: L * 10 } }, vertexShader: SCREEN_VERT, fragmentShader: `uniform vec3 c, c2; uniform float b, k, n; varying vec2 vUv; void main(){ float px = floor(vUv.x*n); float on = step(fract(px/12.0 - b*0.5), 0.45) + 0.12; gl_FragColor = vec4(mix(c, c2, step(0.5, fract(px/24.0 - b*0.25)))*on*k, 1.0); }`, fog: false });
    const m = mesh(new THREE.BoxGeometry(L, 0.12, 0.12), mat, g, (a.x + b.x) / 2, (a.y + b.y) / 2 - (vert ? 0 : 0.32), (a.z + b.z) / 2 + (vert ? 0.32 : 0.0), false);
    m.lookAt(m.position.clone().add(new V3(dir.z, 0, -dir.x).lengthSq() > 0.01 ? new V3(-dir.z, 0, dir.x) : new V3(0, 0, 1))); if (vert) { m.rotation.set(0, 0, Math.PI / 2); }
    list.push({ kind: 'strip', mat }); return;
  }
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : (i + 0.5) / n, p = a.clone().lerp(b, u);
    const holder = new THREE.Group(); holder.position.copy(p); g.add(holder);
    if (vert) { holder.position.z += 0.35; holder.rotation.x = -Math.PI / 2; } else holder.position.y -= 0.3;
    const t = type === 'mix' ? (i % 2 ? 'wash' : 'beam') : type;
    if (t === 'estrobo') { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); mesh(new THREE.BoxGeometry(0.55, 0.12, 0.22), M.dark, holder, 0, 0.05, 0); mesh(new THREE.PlaneGeometry(0.5, 0.18).rotateX(-Math.PI / 2 * (vert ? 0 : 1)), m, holder, 0, -0.02, 0, false); list.push({ kind: 'strobe', mat: m }); continue; }
    if (t === 'beam4') {   // barra con 4 cabezas
      const along = vert ? 'y' : 'x', bar = new GB(); bx(bar, 0, 0.12, 0, vert ? 0.2 : 2.1, 0.14, vert ? 2.1 : 0.2); mesh(bar.build(), M.black, holder);
      for (let j = 0; j < 4; j++) { const off = (j - 1.5) * 0.52; const h = new Head(holder, vert ? 0 : off, 0, vert ? off : 0, { spread: 0.018, soft: 1.3, hang: false }); list.push({ kind: 'head', h, k: 1.25 }); }
      continue;
    }
    const sp = { beam: 0.02, spot: 0.055, wash: 0.18 }[t];
    list.push({ kind: 'head', h: new Head(holder, 0, 0, 0, { spread: sp, soft: t === 'wash' ? 2.4 : 1.3, wash: t === 'wash' }), k: t === 'wash' ? 0.9 : 1.3 });
  }
}
function rigAuto(k, W, Hc) { return { top: Math.round(W / 2.6), mid: Math.round(W / 4.4), back: Math.round(W / 3.5), side: 4, colf: Math.max(2, Math.round(Hc / 2.2)), colb: Math.max(2, Math.round(Hc / 2.2)), extra: Math.round(W / 3.2) }[k]; }
// opt: { defs, midTruss (dibujar la barra media si se usa), legacyOff (escenario grande con «luces: no») }
function stageRig(g, it, W, D, H, TH, zb, zf, X, opt) {
  opt = opt || {}; const list = [], P = it.p, defs = opt.defs || RIG_DEF_MEGA, pre = P.rpre || 'personal';
  const colH = TH - H - 2, barL = 2 * X - 3;
  let ty = k => P['r' + k] || (opt.legacyOff && k === 'top' ? 'ninguna' : defs[k] || 'ninguna'), cnt = k => P['n' + k] || 0;
  if (pre !== 'personal') {   // de serie: lo máximo que cabe en barras y patas
    const T = { maxbeam: { bar: 'beam4', col: 'beam4' }, maxcab: { bar: 'beam', col: 'beam' }, maxmix: { bar: 'beam4', col: 'beam' } }[pre];
    const fit = (t, len) => Math.max(1, Math.floor(len / (t === 'beam4' ? 2.35 : 0.85)));
    const M = { top: [T.bar, barL], mid: [T.bar, barL - 2], colf: [T.col, colH], colb: [T.col, colH] };
    ty = k => M[k] ? M[k][0] : 'ninguna'; cnt = k => M[k] ? fit(M[k][0], M[k][1]) : 0;
  }
  const n = (k, max) => Math.min(max, cnt(k) || rigAuto(k, W, TH - H));
  const factor = (t, k) => t === 'beam4' && !cnt(k) ? 0.45 : 1;   // en automático, las barras de 4 ocupan más
  const N = (k, max) => Math.round(n(k, max) * factor(ty(k), k));
  const yMid = H + (TH - H) * 0.62;
  rigBuild(g, ty('top'), N('top', 40), new V3(-X + 1.5, TH, zf), new V3(X - 1.5, TH, zf), false, list);
  if (ty('mid') !== 'ninguna' && opt.midTruss) trussMesh(g, [new V3(-X, yMid, zf), new V3(X, yMid, zf)], 0.35);
  rigBuild(g, ty('mid'), N('mid', 40), new V3(-X + 2.5, yMid, zf), new V3(X - 2.5, yMid, zf), false, list);
  rigBuild(g, ty('back'), N('back', 40), new V3(-X + 1.5, TH, zb), new V3(X - 1.5, TH, zb), false, list);
  for (const x of [-X, X]) rigBuild(g, ty('side'), N('side', 20), new V3(x, TH, zb + 1), new V3(x, TH, zf - 1), false, list);
  for (const x of [-X, X]) rigBuild(g, ty('colf'), N('colf', 12), new V3(x, H + 1, zf), new V3(x, TH - 1, zf), true, list);
  for (const x of [-X, X]) rigBuild(g, ty('colb'), N('colb', 12), new V3(x, H + 1, zb), new V3(x, TH - 1, zb), true, list);
  if (ty('extra') !== 'ninguna') { const nb = P.bextra || 2; for (let j = 1; j <= nb; j++) { const y = yMid + (TH - yMid) * j / (nb + 1); trussMesh(g, [new V3(-X, y, zf), new V3(X, y, zf)], 0.35); rigBuild(g, ty('extra'), N('extra', 40), new V3(-X + 2, y, zf), new V3(X - 2, y, zf), false, list); } }
  return list;
}
function stageRigUpdate(list, lp, S) {
  const heads = list.filter(f => f.kind === 'head'), n = heads.length;
  let i = 0, si = 0;
  for (const f of list) {
    if (f.kind === 'head') { headMove(lp, S, i, n, _dir); f.h.aim(_dir[0], _dir[1]); fixtureColor(lp, S, i, _col); f.h.render(_col, fxInten(lp, S, i) * f.k, S); i++; }
    else if (f.kind === 'strobe') { const on = S.party && (S.sec === 'drop' || (S.sec === 'build' && S.secI >= 6)) ? (fract(S.beat * 4 + si * 0.13) < 0.25 ? 3 : 0.02) : 0.02; f.mat.color.setScalar(on * S.master * (lp.p.dim != null ? lp.p.dim : 1)); si++; }
    else if (f.kind === 'strip') { fixtureColor(lp, S, 0, _col); fixtureColor(lp, S, 1, _col2); f.mat.uniforms.c.value.copy(_col); f.mat.uniforms.c2.value.copy(_col2); f.mat.uniforms.b.value = S.beat * (lp.p.vel || 1); f.mat.uniforms.k.value = 1.2 * S.master * (lp.p.dim != null ? lp.p.dim : 1); }
  }
}

// los tres escenarios con montaje de luces configurable
if (ITEMS.stage_mega && !ITEMS.stage_mega.params.some(p => p.k === 'rtop')) ITEMS.stage_mega.params.push(...rigParams(RIG_DEF_MEGA, false));
if (ITEMS.stage_l && !ITEMS.stage_l.params.some(p => p.k === 'rtop')) { ITEMS.stage_l.params = ITEMS.stage_l.params.filter(p => p.k !== 'luces'); ITEMS.stage_l.params.push(...rigParams(RIG_DEF_L, false)); }
if (ITEMS.stage_s && !ITEMS.stage_s.params.some(p => p.k === 'rtop')) ITEMS.stage_s.params.push(...P_STAGE_LIGHTS, ...rigParams(RIG_DEF_S, true));
