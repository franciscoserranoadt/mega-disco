/* ===================== La discoteca: salas, objetos, gente, guardado ===================== */
const FLOORS = [['madera', 'Parquet'], ['marmol', 'Mármol negro'], ['hormigon', 'Hormigón'], ['led', 'Pista LED'], ['cristal', 'Negro espejo'], ['moqueta', 'Moqueta VIP'], ['baldosa', 'Baldosa blanca'], ['tarima', 'Tarima de madera'], ['piedra', 'Piedra ibicenca'], ['arena', 'Arena de playa'], ['cesped', 'Césped']];
const WALLS = [['negro', 'Negro mate'], ['ladrillo', 'Ladrillo industrial'], ['hormigon', 'Hormigón'], ['terciopelo', 'Terciopelo rojo'], ['madera', 'Madera'], ['espejo', 'Espejo'], ['piedra', 'Blanco ibicenco'], ['panel', 'Paneles acústicos'], ['led', 'Pantallas LED']];
const FENCES = [['ninguna', 'Sin valla'], ['seto', 'Seto'], ['cristal', 'Cristal'], ['madera', 'Madera'], ['muro', 'Muro blanco']];
const AREA_PARAMS = [
  { k: 'name', n: 'Nombre', t: 'text' },
  { k: 'type', n: 'Tipo', t: 'sel', o: [['interior', 'Sala cubierta'], ['exterior', 'Al aire libre']] },
  { k: 'style', n: 'Música', t: 'sel', o: STYLE_OPTS },
  { k: 'pal', n: 'Paleta de luces', t: 'sel', o: PAL_OPTS },
  { k: 'floor', n: 'Suelo', t: 'sel', o: FLOORS },
  { k: 'wall', n: 'Paredes', t: 'sel', o: WALLS, show: a => a.type === 'interior' },
  { k: 'fence', n: 'Cerramiento', t: 'sel', o: FENCES, show: a => a.type === 'exterior' },
  { k: 'h', n: 'Altura del techo', t: 'range', min: 3, max: 24, step: 0.5, show: a => a.type === 'interior' },
  { k: 'aforo', n: 'Público (% de aforo · más de 100 = lleno hasta la bandera)', t: 'range', min: 0, max: 200, step: 5 },
  { k: 'haze', n: 'Humo ambiente', t: 'range', min: 0, max: 2, step: 0.1 },
  { k: 'trim', n: 'LED en paredes', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], show: a => a.type === 'interior' }
];
function movePool(style) { return ['chill'].includes(style) ? 'chill' : ['latino', 'reggaeton'].includes(style) ? 'latino' : ['edm', 'hardstyle', 'techno', 'dnb', 'trance'].includes(style) ? 'fuerte' : 'normal'; }
const AREA_DEF = { type: 'interior', style: 'house', pal: 'neon', floor: 'madera', wall: 'negro', fence: 'ninguna', h: 8, aforo: 70, haze: 1, trim: 'si' };

const Club = {
  data: null, root: null, items: new Map(), areaObjs: new Map(), dirtyPeople: false,
  init(scene) { this.root = new THREE.Group(); scene.add(this.root); },
  blank(name, lotW, lotD) { return { v: 1, name: name || 'MEGA DISCO', time: 'noche', lot: { w: lotW || 90, d: lotD || 70 }, areas: [], items: [], nextId: 1, ext: { style: 'chill', pal: 'ibiza' } }; },
  load(data) {
    this.clear();
    this.data = data;
    data.ext = data.ext || { style: 'chill', pal: 'ibiza' };
    World.buildLot(data.lot.w, data.lot.d);
    World.setTime(data.time || 'noche');
    clubNameTex();
    for (const a of data.areas) this.buildArea(a);
    for (const it of data.items) this.buildItem(it);
    this.rebuildFloors();
    for (const it of data.items) if (ITEMS[it.type] && ITEMS[it.type].autoH && !it.p.alto) this.rebuildItem(it);
    for (const it of data.items) { const o = this.items.get(it.id), d = ITEMS[it.type]; if (o && d && (!d.hang || !o.R.g) && Math.abs(this.itemBase(it) - o.base) > 0.01 && it.p.montaje !== 'truss' && !(d.hang && this.ctxFor(it).interior) && it.p.sobre !== 'suelo') this.rebuildItem(it); }
    this.rebuildWalls();
    this.railPass();
    this.dirtyPeople = true;
  },
  clear() {
    for (const [id, o] of this.items) this.disposeItem(o);
    this.items.clear();
    for (const [id, o] of this.areaObjs) this.disposeArea(o);
    this.areaObjs.clear();
    World.freeLights(); FX.clear(); People.clear();
  },
  newId() { return this.data.nextId++; },
  /* ---------- salas ---------- */
  areaAt(x, z) { for (const a of this.data.areas) if (x >= a.x && x <= a.x + a.w && z >= a.z && z <= a.z + a.d) return a; return null; },
  areaById(id) { return this.data.areas.find(a => a.id === id); },
  canPlaceArea(r, ignore) {
    const L = this.data.lot;
    if (r.w < 4 || r.d < 4) return false;
    if (r.x < -L.w / 2 || r.z < -L.d / 2 || r.x + r.w > L.w / 2 || r.z + r.d > L.d / 2) return false;
    for (const a of this.data.areas) if (a !== ignore && r.x < a.x + a.w - 0.01 && r.x + r.w > a.x + 0.01 && r.z < a.z + a.d - 0.01 && r.z + r.d > a.z + 0.01) return false;
    return true;
  },
  addArea(r, opts) { App.pushUndo();
    const n = this.data.areas.length + 1;
    const a = Object.assign({ id: this.newId(), name: 'Sala ' + n }, AREA_DEF, { x: r.x, z: r.z, w: r.w, d: r.d }, opts || {});
    if (a.type === 'exterior' && !opts) Object.assign(a, { floor: 'tarima', style: 'chill', pal: 'ibiza', name: 'Terraza ' + n, haze: 0.4 });
    this.data.areas.push(a); this.buildArea(a); this.rebuildWalls(); this.refreshAreaItems(a); this.dirtyPeople = true;
    return a;
  },
  updateArea(a) { this.disposeArea(this.areaObjs.get(a.id)); this.buildArea(a); this.rebuildWalls(); this.refreshAreaItems(a); this.dirtyPeople = true; },
  removeArea(a) { App.pushUndo();
    this.disposeArea(this.areaObjs.get(a.id)); this.areaObjs.delete(a.id);
    this.data.areas.splice(this.data.areas.indexOf(a), 1);
    this.rebuildWalls();
    for (const it of this.data.items.slice()) { const o = this.items.get(it.id); if (o && o.areaId === a.id) this.rebuildItem(it); }
    this.dirtyPeople = true;
  },
  refreshAreaItems(a) { for (const it of this.data.items) { const inA = it.x >= a.x && it.x <= a.x + a.w && it.z >= a.z && it.z <= a.z + a.d; const o = this.items.get(it.id); if (inA || (o && o.areaId === a.id)) this.rebuildItem(it); } },
  floorMat(a) { return pbrize(this._floorMat(a), { madera: 0.55, marmol: 0.2, hormigon: 0.7, moqueta: 0.5, baldosa: 0.9, tarima: 0.8, piedra: 1.0, arena: 0.7, cesped: 0.6 }[a.floor] || 0.55, a.floor !== 'marmol'); },
  wallMat(a, len, h) { return pbrize(this._wallMat(a, len, h), { ladrillo: 1.3, hormigon: 0.8, terciopelo: 0.45, madera: 0.6, piedra: 1.1, panel: 0.9 }[a.wall] || 0.6); },
  _floorMat(a) {
    const f = a.floor, rep = (t, s) => { const c = Tex.get(t).clone(); c.needsUpdate = true; c.repeat.set(a.w / s, a.d / s); return c; };
    switch (f) {
      case 'marmol': return std(0xffffff, 0.12, 0.1, { map: rep('marble', 6) });
      case 'hormigon': return std(0x9a9aa0, 0.75, 0, { map: rep('concrete', 6) });
      case 'led': return ledFloorMat(Math.max(a.w, a.d)); // se ajusta por uv
      case 'cristal': return std(0x050507, 0.04, 0.6);
      case 'moqueta': return std(0xffffff, 0.95, 0, { map: rep('carpet', 3) });
      case 'baldosa': return std(0xffffff, 0.25, 0, { map: rep('tiles', 3) });
      case 'tarima': return std(0xffffff, 0.75, 0, { map: rep('deck', 4) });
      case 'piedra': return std(0xffffff, 0.85, 0, { map: rep('stone', 5) });
      case 'arena': return std(0xffffff, 1, 0, { map: rep('sand', 5) });
      case 'cesped': return std(0xffffff, 1, 0, { map: rep('grass', 6) });
      default: return std(0xffffff, 0.45, 0, { map: rep('wood', 5) });
    }
  },
  _wallMat(a, len, h) {
    const rep = (t, s) => { const c = Tex.get(t).clone(); c.needsUpdate = true; c.repeat.set(len / s, h / s); return c; };
    switch (a.wall) {
      case 'ladrillo': return std(0xffffff, 0.9, 0, { map: rep('brick', 4) });
      case 'hormigon': return std(0xb0b0b4, 0.85, 0, { map: rep('concrete', 5) });
      case 'terciopelo': return std(0xffffff, 0.95, 0, { map: rep('velvet', 2) });
      case 'madera': return std(0xffffff, 0.6, 0, { map: rep('wood', 4) });
      case 'espejo': return std(0xffffff, 0.04, 1);
      case 'piedra': return std(0xffffff, 0.9, 0, { map: rep('stone', 5) });
      case 'panel': return std(0xffffff, 0.9, 0, { map: rep('panel', 2) });
      case 'led': return std(0x050507, 0.4, 0.3);
      default: return std(0x0d0d10, 0.85, 0);
    }
  },
  buildArea(a) {
    const g = new THREE.Group(); this.root.add(g);
    const o = { a, g, walls: [], screens: [], mats: [] };
    const fm = this.floorMat(a); o.mats.push(fm);
    const RK = { cristal: [0.85, 1], marmol: [0.55, 2], led: [0.45, 1.5], baldosa: [0.3, 2.5], madera: [0.22, 3], moqueta: [0, 0], hormigon: [0.12, 4], tarima: [0.1, 4], piedra: [0.12, 4] }[a.floor];
    if (RK && RK[0] > 0) addReflection(fm, RK[0], RK[1]); o.floorLed = a.floor === 'led' ? fm : null;
    if (o.floorLed) fm.uniforms.n.value = 1; // pista LED: losetas de 1 m (uv en metros)
    const fg = floorGeo(a.x, a.z, a.x + a.w, a.z + a.d, this.pitHoles(a), !!o.floorLed);
    const fl = mesh(fg, fm, g, 0, 0.01, 0, false); fl.receiveShadow = true; fl.renderOrder = 0; o.floor = fl;
    if (World.mirror) World.mirror.hide.push(fl);
    o.walls = new THREE.Group(); g.add(o.walls);
    // techo (sólo se ve en vista cliente)
    if (a.type === 'interior') {
      const rm = std(0x08080a, 0.9, 0, { side: THREE.DoubleSide }); o.mats.push(rm);
      o.roof = mesh(new THREE.PlaneGeometry(a.w + 0.6, a.d + 0.6).rotateX(Math.PI / 2), rm, g, a.x + a.w / 2, a.h, a.z + a.d / 2, false); o.roof.visible = false;
      // cubierta exterior visible desde fuera (techos)
      const cm = std(0x2a2a30, 0.8, 0.2); o.mats.push(cm);
      o.cover = mesh(new THREE.BoxGeometry(a.w + 0.6, 0.3, a.d + 0.6), cm, g, a.x + a.w / 2, a.h + 0.15, a.z + a.d / 2); o.cover.visible = false;
    }
    // etiqueta con el nombre
    const lt = Tex.text(a.name, 512, 96, '900', '#ffffff', true);
    o.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, transparent: true, depthTest: false, fog: false }));
    o.label.scale.set(8, 1.5, 1); o.label.position.set(a.x + a.w / 2, (a.type === 'interior' ? a.h : 4) + 2, a.z + a.d / 2); o.label.renderOrder = 20; g.add(o.label);
    // luz de ambiente
    o.light = World.takeLight();
    if (o.light) { o.light.position.set(a.x + a.w / 2, (a.type === 'interior' ? a.h * 0.7 : 6), a.z + a.d / 2); o.light.distance = Math.max(a.w, a.d) * 1.1 + 10; }
    o.box = a.type === 'interior' ? { x0: a.x, x1: a.x + a.w, z0: a.z, z1: a.z + a.d, h: a.h } : null;
    this.areaObjs.set(a.id, o);
    return o;
  },
  disposeArea(o) {
    if (!o) return;
    if (World.mirror && o.floor) World.mirror.hide = World.mirror.hide.filter(m => m !== o.floor);
    this.root.remove(o.g);
    o.g.traverse(m => { if (m.geometry) m.geometry.dispose(); });
    o.mats.forEach(m => m.dispose()); o.screens.forEach(s => s.dispose());
    if (o.light) { o.light.intensity = 0; const p = World.pool.find(q => q.l === o.light); if (p) p.used = false; }
  },
  // huecos de las pistas hundidas (en coordenadas del mundo)
  pitHoles(a) {
    const H = [];
    for (const [, o] of this.items) {
      if (!o.R.hole) continue;
      const pts = o.R.hole.map(p => { const c = Math.cos(o.it.rot || 0), s = Math.sin(o.it.rot || 0); return [o.it.x + p[0] * c + p[1] * s, o.it.z - p[0] * s + p[1] * c]; });
      if (a) { const cx = pts.reduce((q, p) => q + p[0], 0) / pts.length, cz = pts.reduce((q, p) => q + p[1], 0) / pts.length; if (!(cx > a.x && cx < a.x + a.w && cz > a.z && cz < a.z + a.d)) continue; }
      H.push(pts);
    }
    return H;
  },
  rebuildFloors() {
    World.setLotHoles(this.pitHoles(null));
    for (const [, o] of this.areaObjs) { const a = o.a; if (!o.floor) continue; o.floor.geometry.dispose(); o.floor.geometry = floorGeo(a.x, a.z, a.x + a.w, a.z + a.d, this.pitHoles(a), !!o.floorLed); }
  },
  // aberturas por las que pasa la gente (entre salas y hacia la calle)
  computeNav() {
    const A = this.data.areas, doors = this.data.items.filter(it => ITEMS[it.type] && ITEMS[it.type].door), O = [];
    const inOther = (x, z, a) => { for (const b of A) if (b !== a && x > b.x && x < b.x + b.w && z > b.z && z < b.z + b.d) return b; return null; };
    for (const a of A) {
      const sides = [[a.x, a.z, 1, 0, a.w, 0, -1], [a.x, a.z + a.d, 1, 0, a.w, 0, 1], [a.x, a.z, 0, 1, a.d, -1, 0], [a.x + a.w, a.z, 0, 1, a.d, 1, 0]];
      for (const [x0, z0, dx, dz, L, nx, nz] of sides) {
        // vecinas
        for (const b of A) {
          if (b.id <= a.id) continue;
          const bl = dx ? [b.x, b.x + b.w] : [b.z, b.z + b.d], bc = dx ? [b.z, b.z + b.d] : [b.x, b.x + b.w], line = dx ? z0 : x0, c0 = dx ? x0 : z0;
          if (Math.abs(bc[0] - line) < 0.05 || Math.abs(bc[1] - line) < 0.05) { const lo = Math.max(c0, bl[0]), hi = Math.min(c0 + L, bl[1]); if (hi - lo > 0.5) { const m = (lo + hi) / 2; O.push({ a: a.id, b: b.id, x: dx ? m : x0, z: dx ? z0 : m, nx, nz }); } }
        }
        // puertas hacia fuera o hacia otra sala
        for (const d of doors) {
          const pa = dx ? d.x : d.z, pc = dx ? d.z : d.x, line = dx ? z0 : x0, c0 = dx ? x0 : z0;
          if (Math.abs(pc - line) < 1.2 && pa > c0 && pa < c0 + L) { const x = dx ? pa : x0, z = dx ? z0 : pa; const b = inOther(x + nx, z + nz, a); if (!b) O.push({ a: a.id, b: 0, x, z, nx, nz }); }
        }
        // terrazas sin valla: se entra por cualquier lado
        if (a.type === 'exterior' && a.fence === 'ninguna') { const x = x0 + dx * L / 2, z = z0 + dz * L / 2; if (!inOther(x + nx, z + nz, a)) O.push({ a: a.id, b: 0, x, z, nx, nz }); }
      }
    }
    // si no hay ninguna entrada desde la calle, se abre una automática en la sala más cercana a la calle
    this.autoEntrance = null;
    if (A.length && !O.some(o => o.b === 0)) {
      const a = A.slice().sort((p, q) => (q.z + q.d) - (p.z + p.d))[0];
      for (const f of [0.5, 0.3, 0.7, 0.15, 0.85]) { const x = Math.round(a.x + a.w * f), z = a.z + a.d; if (!inOther(x, z + 1, a)) { this.autoEntrance = { id: a.id, x, z }; O.push({ a: a.id, b: 0, x, z, nx: 0, nz: 1 }); break; } }
    }
    this.openings = O;
  },
  // paredes de todas las salas (dependen de vecinas y puertas)
  rebuildWalls() {
    this.computeNav();
    const doors = this.data.items.filter(it => ITEMS[it.type] && ITEMS[it.type].door);
    for (const a of this.data.areas) {
      const o = this.areaObjs.get(a.id); if (!o) continue;
      o.walls.traverse(m => { if (m.geometry) m.geometry.dispose(); });
      o.walls.clear(); o.screens.forEach(s => s.dispose()); o.screens = []; o.sides = []; o.segs = [];
      const sides = [
        { a: new V3(a.x, 0, a.z), dir: AX.x, L: a.w, n: new V3(0, 0, -1) },
        { a: new V3(a.x, 0, a.z + a.d), dir: AX.x, L: a.w, n: new V3(0, 0, 1) },
        { a: new V3(a.x, 0, a.z), dir: AX.z, L: a.d, n: new V3(-1, 0, 0) },
        { a: new V3(a.x + a.w, 0, a.z), dir: AX.z, L: a.d, n: new V3(1, 0, 0) }
      ];
      const ext = a.type === 'exterior';
      if (ext && a.fence === 'ninguna') continue;
      const H = ext ? (a.fence === 'seto' ? 1.3 : a.fence === 'muro' ? 2.2 : 1.1) : a.h;
      for (const s of sides) {
        const holes = [];
        const along = s.dir === AX.x ? 'x' : 'z', across = along === 'x' ? 'z' : 'x', c0 = s.a[along], line = s.a[across];
        // vecinas
        for (const b of this.data.areas) {
          if (b === a) continue;
          const bl = along === 'x' ? [b.x, b.x + b.w] : [b.z, b.z + b.d], bc = along === 'x' ? [b.z, b.z + b.d] : [b.x, b.x + b.w];
          if (Math.abs(bc[0] - line) < 0.05 || Math.abs(bc[1] - line) < 0.05) {
            const lo = Math.max(c0, bl[0]), hi = Math.min(c0 + s.L, bl[1]);
            if (hi - lo > 0.5) { const mid = (lo + hi) / 2, half = Math.min((hi - lo) / 2, b.type === 'exterior' || ext ? 3 : 2); holes.push([mid - half - c0, mid + half - c0]); }
          }
        }
        // puertas
        for (const d of doors) {
          const pa = d[along], pc = d[across], w = (d.p.ancho || 3);
          if (Math.abs(pc - line) < 1.2 && pa > c0 - 0.5 && pa < c0 + s.L + 0.5) holes.push([pa - w / 2 - c0, pa + w / 2 - c0]);
        }
        const AE = this.autoEntrance; if (AE && AE.id === a.id && s.n.z === 1) holes.push([AE.x - 2.5 - c0, AE.x + 2.5 - c0]);
        holes.sort((p, q) => p[0] - q[0]);
        const segs = []; let cur = 0;
        for (const h of holes) { const h0 = clamp(h[0], 0, s.L), h1 = clamp(h[1], 0, s.L); if (h0 > cur + 0.05) segs.push([cur, h0, 0]); if (!ext && H > 3.6) segs.push([Math.max(cur, h0), h1, 1]); cur = Math.max(cur, h1); }
        if (cur < s.L - 0.05) segs.push([cur, s.L, 0]);
        const sg = new THREE.Group(); o.walls.add(sg); o.sides.push({ g: sg, n: s.n, h: H, k: 1 });
        if (AE && AE.id === a.id && s.n.z === 1) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.text('ENTRADA', 512, 128, '900', '#00ff88', true), transparent: true, fog: false })); sp.scale.set(3.2, 0.8, 1); sp.position.set(AE.x, Math.min(H, 3.6) + 0.2, AE.z + 0.4); sg.add(sp); }
        const mat = ext ? (a.fence === 'seto' ? std(0x2a5a22, 0.9, 0, { flatShading: true }) : a.fence === 'cristal' ? M.glass : a.fence === 'madera' ? M.wood : std(0xf2efe8, 0.9)) : this.wallMat(a, s.L, H);
        o.mats.push(mat);
        for (const sgm of segs) {
          const L = sgm[1] - sgm[0]; if (L < 0.05) continue;
          const y0 = sgm[2] ? 3.2 : 0, hh = H - y0;
          const c = s.a.clone().addScaledVector(s.dir, (sgm[0] + sgm[1]) / 2).addScaledVector(s.n, 0.15); c.y = y0 + hh / 2;
          const geo = new THREE.BoxGeometry(along === 'x' ? L + (sgm[2] ? 0 : 0.3) : 0.3, hh, along === 'x' ? 0.3 : L + (sgm[2] ? 0 : 0.3));
          const w = mesh(geo, mat, sg, c.x, c.y, c.z); w.userData.y0 = y0;
          if (!y0 && !(ext && a.fence === 'seto' && false)) { const p0 = s.a.clone().addScaledVector(s.dir, sgm[0]).addScaledVector(s.n, 0.15), p1 = s.a.clone().addScaledVector(s.dir, sgm[1]).addScaledVector(s.n, 0.15); o.segs.push([p0.x, p0.z, p1.x, p1.z]); }
          // pantallas LED en pared
          if (!ext && a.wall === 'led' && !sgm[2] && L > 2 && hh > 2) {
            const sc = new Screen(sg, L - 0.4, Math.min(hh - 1.5, 6), c.x - s.n.x * 0.16, 1 + Math.min(hh - 1.5, 6) / 2, c.z - s.n.z * 0.16, 'auto');
            sc.mesh.rotation.y = Math.atan2(-s.n.x, -s.n.z); sc.seed = o.screens.length; o.screens.push(sc);
          }
        }
        // tira LED en la parte alta
        if (!ext && a.trim !== 'no') {
          const tm = glowMat(0xff00ff, 2); o.mats.push(tm); (o.trims = o.trims || []).push(tm);
          for (const sgm of segs) { if (sgm[2]) continue; const L = sgm[1] - sgm[0]; if (L < 0.2) continue; const c = s.a.clone().addScaledVector(s.dir, (sgm[0] + sgm[1]) / 2).addScaledVector(s.n, -0.02); mesh(new THREE.BoxGeometry(along === 'x' ? L : 0.04, 0.06, along === 'x' ? 0.04 : L), tm, sg, c.x, 0.5, c.z, false).userData.trim = true; }
        }
      }
    }
  },
  // paredes recortadas según la cámara (como en los juegos de construcción)
  cutaway(camPos, full) {
    for (const [, o] of this.areaObjs) {
      if (!o.sides) continue;
      const a = o.a, cx = a.x + a.w / 2, cz = a.z + a.d / 2;
      const inside = camPos.x > a.x - 0.4 && camPos.x < a.x + a.w + 0.4 && camPos.z > a.z - 0.4 && camPos.z < a.z + a.d + 0.4 && camPos.y < (a.type === 'interior' ? a.h : 3);
      o.inside = inside;
      for (const s of o.sides) {
        let want = 1;
        if (!full && !inside && a.type === 'interior') { const dx = camPos.x - cx, dz = camPos.z - cz, L = Math.hypot(dx, dz) || 1; const f = (dx * s.n.x + dz * s.n.z) / L; if (f > 0.25) want = Math.min(1, 1.1 / s.h); }
        s.k += (want - s.k) * 0.15;
        for (const m of s.g.children) { if (m.userData.trim) { m.position.y = Math.max(0.5, s.h * s.k - 0.15); continue; } if (m.userData.y0 == null) continue; const y0 = m.userData.y0; if (y0 > 0) { m.visible = s.k > 0.6; continue; } m.scale.y = Math.max(0.02, s.k); m.position.y = s.h * s.k / 2; }
      }
      if (o.label) o.label.visible = Cam.mode === 'libre';
      if (o.roof) { o.roof.visible = !!full || inside; o.cover.visible = !!this.showRoofs && !full && !inside; }
    }
  },
  /* ---------- objetos ---------- */
  // estructuras truss: dónde se engancha una luz
  // estructuras truss: dónde se engancha una luz. a = { tx, th, tlado, tpata }
  //  barra (pórtico u horizontal): abajo (colgada), arriba, delante, detrás
  //  pata del pórtico (izq/der) o torre: delante, detrás, izquierda, derecha · a la altura th
  trussGeo(q) { const o = this.items.get(q.id); if (!o) return null; return { o, G: trussG(q, this.ctxFor(q).ceil) }; },
  trussInfo(q, a) {
    const T = this.trussGeo(q); if (!T) return null; const { o, G } = T; a = a || {};
    const r = q.rot || 0, c = Math.cos(r), s = Math.sin(r), W = (x, z) => [q.x + x * c + z * s, q.z - x * s + z * c];
    const L = G.L, OFF = 0.4;
    if (G.kind === 'forma') {
      const ts = a.ts != null ? a.ts : G.closed ? 0 : ((a.tx || 0) + L / 2) / L, A = G.at(ts);
      let lado = a.tlado || 'abajo'; if (lado === 'izq' || lado === 'der') lado = 'delante';
      let lx = A.p.x, ly = A.p.y, lz = A.p.z;
      if (lado === 'abajo') ly -= 0.35; else if (lado === 'arriba') ly += 0.22; else { const k = lado === 'delante' ? OFF : -OFF; lx += A.r.x * k; lz += A.r.z * k; ly -= 0.15; }
      const P = W(lx, lz), C = W(A.p.x, A.p.z);
      return { q, ts, tx: G.closed ? 0 : ts * L - L / 2, tlado: lado, tpata: '', x: P[0], z: P[1], cx: C[0], cz: C[1], y: o.base + ly, rot: r, torre: false, vert: false, side: lado === 'abajo' || lado === 'arriba' ? lado : 'lat' };
    }
    const torre = G.kind === 'torre', pata = !torre && (a.tpata === 'izq' || a.tpata === 'der') ? a.tpata : '';
    const vert = torre || !!pata;
    let lado = a.tlado || (vert ? 'delante' : 'abajo');
    if (vert && (lado === 'abajo' || lado === 'arriba')) lado = 'delante';
    if (!vert && (lado === 'izq' || lado === 'der')) lado = 'delante';
    const cx = torre ? 0 : pata ? (pata === 'izq' ? -L / 2 : L / 2) : clamp(a.tx || 0, -L / 2 + 0.3, L / 2 - 0.3);
    const off = { delante: [0, OFF], detras: [0, -OFF], izq: [-OFF, 0], der: [OFF, 0], abajo: [0, 0], arriba: [0, 0] }[lado] || [0, 0];
    const lx = cx + off[0], lz = off[1], beamY = o.base + G.H;
    const y0 = torre ? o.base + G.y0 : o.base, y1 = torre ? o.base + G.y1 : o.base + G.H;
    const y = vert ? clamp(a.th != null ? a.th : (y0 + y1) / 2, y0 + 0.6, y1 - 0.4)
      : lado === 'abajo' ? beamY - 0.35 : lado === 'arriba' ? beamY + 0.22 : beamY - 0.15;
    const P = W(lx, lz), C = W(cx, 0);
    return { q, tx: vert ? 0 : cx, tlado: lado, tpata: pata, x: P[0], z: P[1], cx: C[0], cz: C[1], y, rot: r, torre, vert, side: lado === 'abajo' || lado === 'arriba' ? lado : 'lat' };
  },
  // elegir el truss con el rayo del dedo (en 3D): sirve para columnas colgadas del techo y barras altas,
  // donde el punto del suelo bajo el dedo queda lejos de lo que se ve en pantalla
  trussNearRay(ray, mode) {
    const o = ray.o, d = ray.d, _v = new V3(), _r = new V3();
    let best = null, bs = 1;
    const thrAt = (P) => Math.max(0.9, 0.05 * o.distanceTo(P));
    const onRay = (P) => { _v.copy(P).sub(o); const t = Math.max(0, _v.dot(d)); return _r.copy(o).addScaledVector(d, t); };
    // columna vertical en (x,z) de y0 a y1: punto más cercano entre el rayo y el segmento
    const vertical = (x, z, y0, y1) => {
      const wx = o.x - x, wy = o.y, wz = o.z - z, b = d.y, dd = d.x * wx + d.y * wy + d.z * wz, den = Math.max(1e-6, 1 - b * b);
      let sy = clamp((wy - b * dd) / den, y0, y1); const t = Math.max(0, sy * b - dd);
      const R = new V3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); sy = clamp(R.y, y0, y1);
      const P = new V3(x, sy, z); return { P, R, dist: R.distanceTo(P) };
    };
    for (const q of this.data.items) { if (q.type !== 'truss' || !this.items.has(q.id)) continue;
      const T = this.trussGeo(q); if (!T) continue; const G = T.G, base = T.o.base, L = G.L, rr = q.rot || 0, c = Math.cos(rr), sn = Math.sin(rr);
      const Wp = (lx, ly, lz) => new V3(q.x + lx * c + lz * sn, base + ly, q.z - lx * sn + lz * c);
      const sideOf = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'der' : 'izq') : (dz < 0 ? 'detras' : 'delante');
      const tryVert = (lx, y0, y1, pata) => {
        const C = Wp(lx, 0, 0), v = vertical(C.x, C.z, base + y0 + 0.6, base + y1 - 0.4), sc = v.dist / thrAt(v.P);
        if (sc < bs) { bs = sc; const [rx, rz] = this.toLocal(q, v.R.x, v.R.z); best = this.trussInfo(q, { tpata: pata, tlado: sideOf(rx - lx, rz), th: mode.th != null ? mode.th : Math.round(v.P.y * 4) / 4 }); }
      };
      if (G.kind === 'torre') { tryVert(0, G.y0, G.y1, ''); continue; }
      if (G.kind === 'portico') {
        if (mode.pata) { tryVert(-L / 2, 0, G.H, 'izq'); tryVert(L / 2, 0, G.H, 'der'); continue; }
        for (let lx = -L / 2 + 0.3; lx <= L / 2 - 0.3 + 1e-6; lx += 0.25) {
          const P = Wp(lx, G.H, 0), R = onRay(P), sc = R.distanceTo(P) / thrAt(P);
          if (sc < bs) { bs = sc; const [, rz] = this.toLocal(q, R.x, R.z), dz = rz, up = R.y > P.y + 0.25;
            const lado = mode.top || up ? 'arriba' : dz > 0.3 ? 'delante' : dz < -0.3 ? 'detras' : (mode.lado && !['izq', 'der'].includes(mode.lado) ? mode.lado : 'abajo');
            best = this.trussInfo(q, { tx: Math.round(lx * 4) / 4, tlado: lado }); }
        }
        continue;
      }
      const N = Math.max(24, Math.round(G.total / 0.25));
      for (let i = 0; i <= N; i++) {
        const A = G.at(i / N), P = Wp(A.p.x, A.p.y, A.p.z), R = onRay(P), sc = R.distanceTo(P) / thrAt(P);
        if (sc < bs) { bs = sc; const ts = G.closed ? i / N : Math.round((i / N) * L * 4) / (L * 4), B = G.at(ts), [rx, rz] = this.toLocal(q, R.x, R.z), dr = (rx - B.p.x) * B.r.x + (rz - B.p.z) * B.r.z;
          const lado = mode.top ? 'arriba' : dr > 0.3 ? 'delante' : dr < -0.3 ? 'detras' : (mode.lado && !['izq', 'der'].includes(mode.lado) ? mode.lado : 'abajo');
          best = this.trussInfo(q, { ts, tlado: lado }); }
      }
    }
    return best;
  },
  trussNear(x, z, maxD = 1.2, mode) {
    let best = null, bd = maxD; mode = mode || {};
    if (mode.ray) { const r = this.trussNearRay(mode.ray, mode); if (r) return r; }
    for (const q of this.data.items) { if (q.type !== 'truss' || !this.items.has(q.id)) continue;
      const T = this.trussGeo(q); if (!T) continue; const G = T.G;
      const [lx, lz] = this.toLocal(q, x, z), L = G.L;
      const sideOf = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'der' : 'izq') : (dz < 0 ? 'detras' : 'delante');
      if (G.kind === 'torre') { const d = Math.hypot(lx, lz); if (d < bd) { bd = d; best = this.trussInfo(q, { tlado: sideOf(lx, lz), th: mode.th }); } continue; }
      if (G.kind === 'portico') {
        if (mode.pata) { for (const side of ['izq', 'der']) { const px = side === 'izq' ? -L / 2 : L / 2, d = Math.hypot(lx - px, lz); if (d < bd) { bd = d; best = this.trussInfo(q, { tpata: side, tlado: sideOf(lx - px, lz), th: mode.th }); } } continue; }
        const d = Math.abs(lx) <= L / 2 + 0.3 ? Math.abs(lz) : 1e9;
        if (d < bd) { bd = d; const lado = mode.top ? 'arriba' : lz > 0.3 ? 'delante' : lz < -0.3 ? 'detras' : (mode.lado && !['izq', 'der'].includes(mode.lado) ? mode.lado : 'abajo'); best = this.trussInfo(q, { tx: Math.round(lx * 4) / 4, tlado: lado }); }
        continue;
      }
      // barras, aros, triángulos, cuadrados (también inclinados)
      const N = Math.max(24, Math.round(G.total / 0.25));
      let bi = -1, bdd = bd;
      for (let i = 0; i <= N; i++) { const A = G.at(i / N), d = Math.hypot(A.p.x - lx, A.p.z - lz); if (d < bdd) { bdd = d; bi = i; } }
      if (bi >= 0) {
        bd = bdd; const ts = G.closed ? bi / N : Math.round((bi / N) * L * 4) / (L * 4), A = G.at(ts), dr = (lx - A.p.x) * A.r.x + (lz - A.p.z) * A.r.z;
        const lado = mode.top ? 'arriba' : dr > 0.3 ? 'delante' : dr < -0.3 ? 'detras' : (mode.lado && !['izq', 'der'].includes(mode.lado) ? mode.lado : 'abajo');
        best = this.trussInfo(q, { ts, tlado: lado });
      }
    }
    return best;
  },
  // en patas y torres: el aparato se pone en vertical, a lo largo del truss, mirando hacia fuera
  trussVertical(it, R, ctx, ghost) {
    if (!it.p || it.p.montaje !== 'truss' || it.p.tvert !== 'vertical' || it.p.ori === 'vertical') return false;
    const t = this.trussFor(it); if (!t || !t.vert) return false;
    const d = ITEMS[it.type], r = it.rot || 0, dx = t.x - t.cx, dz = t.z - t.cz, L = Math.hypot(dx, dz) || 1;
    const ox = (dx * Math.cos(r) - dz * Math.sin(r)) / L, oz = (dx * Math.sin(r) + dz * Math.cos(r)) / L;
    const out = new V3(ox, 0, oz), X = new V3(0, 1, 0), Y = d.hang ? out.clone().negate() : out.clone(), Z = new V3().crossVectors(X, Y);
    const py = d.hang ? t.y - ctx.base : 0;
    const P = new THREE.Matrix4().makeTranslation(0, py, 0).multiply(new THREE.Matrix4().makeBasis(X, Y, Z)).multiply(new THREE.Matrix4().makeTranslation(0, -py, 0));
    // abrazadera: del centro del aparato a la pata
    const gb = new GB(), a = new V3(0, py, 0), b = new V3(-ox * 0.35, py, -oz * 0.35);
    gb.cyl(a, b, 0.035, 6); bx(gb, b.x, py, b.z, 0.16, 0.5, 0.16);
    const cm = mesh(gb.build(), M.black, R.g); cm.geometry.applyMatrix4(P.clone().invert());
    R.g.matrixAutoUpdate = false;
    if (ghost) R.g.matrix.copy(P);
    else R.g.matrix.compose(R.g.position, R.g.quaternion, R.g.scale).multiply(P);
    return true;
  },
  trussAtt(p, n) { p.truss = n.q.id; p.tx = n.tx; p.tlado = n.tlado; p.tpata = n.tpata; if (n.ts != null) p.ts = +n.ts.toFixed(4); else delete p.ts; if (n.vert) p.th = +n.y.toFixed(2); },
  trussFor(it) {
    if (it.p.montaje !== 'truss') return null;
    let q = it.p.truss != null && this.data.items.find(t => t.id === it.p.truss && t.type === 'truss');
    if (!q || !this.items.has(q.id)) { const n = this.trussNear(it.x, it.z, 3, { top: ITEMS[it.type] && ITEMS[it.type].trussTop }); if (!n) return null; q = n.q; this.trussAtt(it.p, n); }
    return this.trussInfo(q, it.p);
  },
  // al mover, girar o cambiar un truss, sus luces van con él
  trussPass(tr) {
    if (this._trussPass) return; this._trussPass = true;
    for (const q of this.data.items.slice()) if (q.p && q.p.montaje === 'truss' && q.p.truss === tr.id && this.items.has(q.id)) { const t = this.trussInfo(tr, q.p); if (t) { q.x = t.x; q.z = t.z; } this.rebuildItem(q); }
    this._trussPass = false;
  },
  ctxFor(it) {
    const a = this.areaAt(it.x, it.z);
    const ctx = { area: a, interior: !!(a && a.type === 'interior'), ceil: a && a.type === 'interior' ? a.h : 30, topAt: 0, base: 0 };
    const d = ITEMS[it.type]; if (!d.hang || !ctx.interior) ctx.base = it.p && it.p.sobre === 'suelo' ? 0 : this.itemBase(it);
    if (d.trussTop && it.p && it.p.montaje === 'truss') { const t = this.trussFor(it); if (t) ctx.base = t.side === 'arriba' ? t.y + 0.35 : t.y - 0.1; }   // encima de la barra del truss
    // altura de lo que haya debajo (escenario, tarima…)
    for (const [, o] of this.items) { if (o.it === it || o.R.top == null) continue; if (this.inFootprint(o.it, it.x, it.z, 0)) ctx.topAt = Math.max(ctx.topAt, o.R.top); }
    return ctx;
  },
  overLevel(x, z, self) { for (const [, o] of this.items) { if (!o.R.levels || o.it === self || !o.R.levels[0] || !o.R.levels[0].rect) continue; const [lx, lz] = this.toLocal(o.it, x, z); const r = o.R.levels[0].rect; if (lx > r[0] - 0.7 && lx < r[2] + 0.7 && lz > r[1] - 0.7 && lz < r[3] + 0.7) return true; } return false; },
  areaOf(it) { const d = ITEMS[it.type]; if (!d) return 0; const w = it._w || d.w, dd = it._d || d.d; return w * dd; },
  isHost(o) { return o && (o.R.top != null || !!o.R.surf); },
  // piso: 'arriba' = encima de una entreplanta; si no, se queda debajo (pero sí sube a escenarios, tarimas y gradas)
  groundAt(x, z, self) {
    let g = 0;
    for (const [, o] of this.items) { if (!o.R.pitSurf || o.it === self) continue; const [lx, lz] = this.toLocal(o.it, x, z); const h = o.R.pitSurf(lx, lz); if (h != null) g = Math.min(g, o.base + h); }
    return g;
  },
  baseAt(x, z, self, piso) {
    let b = this.groundAt(x, z, self);
    for (const [, o] of this.items) {
      if (o.it === self || ITEMS[o.it.type].hang) continue;
      if (o.R.levels && !o.R.pitSurf && piso !== 'arriba') continue;
      if (o.R.pitSurf) continue;
      if (self && self.type && this.areaOf(o.it) <= this.areaOf(self)) continue;
      if (o.R.top != null && this.inFootprint(o.it, x, z, 0)) b = Math.max(b, o.base + o.R.top);
      if (o.R.surf) { const [lx, lz] = this.toLocal(o.it, x, z); const h = o.R.surf(lx, lz, 99); if (h != null) b = Math.max(b, o.base + h); }
    }
    return b;
  },
  // barandillas en el borde de un desnivel: se quedan en el nivel de arriba (o abajo si se pide)
  itemBase(it) {
    const d = ITEMS[it.type], b = this.baseAt(it.x, it.z, it, it.p && it.p.piso);
    if (!d || !d.edge) return b;
    const r = it.rot || 0, px = Math.sin(r), pz = Math.cos(r), hs = [b];
    for (const k of [-0.45, 0.45]) hs.push(this.baseAt(it.x + px * k, it.z + pz * k, it, it.p && it.p.piso));
    return (it.p.nivel || 'arriba') === 'abajo' ? Math.min(...hs) : Math.max(...hs);
  },
  footprint(it) { const d = ITEMS[it.type]; return [it._w || d.w, it._d || d.d]; },
  toLocal(it, x, z) { const dx = x - it.x, dz = z - it.z, c = Math.cos(-it.rot || 0), s = Math.sin(-it.rot || 0); return [dx * c + dz * s, -dx * s + dz * c]; },
  // altura del suelo pisable en (x,z) para la vista cliente (escaleras, gradas, entreplantas)
  surfAt(x, z, curY) {
    let gy = this.groundAt(x, z);
    for (const [, o] of this.items) {
      if (!isFinite(o.base)) continue;
      if (o.R.top != null && isFinite(o.R.top) && this.inFootprint(o.it, x, z, 0)) gy = Math.max(gy, o.base + o.R.top);
      if (o.R.surf && !o.R.pitSurf) { const [lx, lz] = this.toLocal(o.it, x, z); const h0 = o.R.surf(lx, lz, curY - o.base); if (h0 != null && isFinite(h0)) { const h = h0 + o.base; if (h <= curY + 0.65) gy = Math.max(gy, h); } }
    }
    return gy;
  },
  inFootprint(it, x, z, m) { const [w, d] = this.footprint(it); const dx = x - it.x, dz = z - it.z, c = Math.cos(-it.rot), s = Math.sin(-it.rot); const lx = dx * c + dz * s, lz = -dx * s + dz * c; return Math.abs(lx) <= w / 2 + m && Math.abs(lz) <= d / 2 + m; },
  buildItem(it) {
    const d = ITEMS[it.type]; if (!d) return null;
    for (const p of d.params) if (it.p[p.k] === undefined && p.d !== undefined) it.p[p.k] = p.d;
    const ctx = this.ctxFor(it);
    if (!isFinite(ctx.base)) ctx.base = 0;
    it.idx = this.data.items.filter(o => o.type === it.type && o.id < it.id && this.areaAt(o.x, o.z) === ctx.area).length;
    let R;
    try { R = d.build(it, ctx); } catch (e) { console.error('build', it.type, e); R = { g: new THREE.Group() }; }
    R.g.position.set(it.x, ctx.base, it.z); R.g.rotation.y = it.rot || 0;
    this.trussVertical(it, R, ctx, false);
    R.g.traverse(m => { if (m.isMesh && m.material && m.material.isMeshStandardMaterial) { m.castShadow = m.castShadow && QN() >= 2; } });
    this.root.add(R.g); R.g.updateMatrixWorld(true);
    const o = { it, R, base: ctx.base, areaId: ctx.area ? ctx.area.id : 0, box: new THREE.Box3().setFromObject(R.g) };
    if (o.box.isEmpty()) o.box.setFromCenterAndSize(new V3(it.x, 0.5, it.z), new V3(1, 1, 1));
    o.box.expandByScalar(0.15);
    this.items.set(it.id, o);
    if (d.door) this._wallsDirty = true;
    return o;
  },
  disposeItem(o) {
    if (!o) return;
    try { o.R.dispose && o.R.dispose(); } catch (e) { }
    this.root.remove(o.R.g);
    o.R.g.traverse(m => { if (m.geometry && !Object.values(HEAD_GEO).includes(m.geometry) && m.geometry !== BEAM_GEO && m.geometry !== SPOT_GEO) m.geometry.dispose(); if (m.material && m.material.isMeshBasicMaterial && m.material.map == null) m.material.dispose(); });
  },
  rebuildItem(it) {
    if (it.p && it.p.montaje === 'truss') { const t = this.trussFor(it); if (t) { it.x = t.x; it.z = t.z; } }
    const old = this.items.get(it.id), was = this.isHost(old) ? this.dependents(it) : [];
    this.disposeItem(old); this.items.delete(it.id); const o = this.buildItem(it); this.dirtyPeople = true; if (ITEMS[it.type].door) this.rebuildWalls(); if (ITEMS[it.type].pit) this.rebuildFloors();
    if (!this._cascade && (was.length || this.isHost(o))) { this._cascade = true; const set = new Set([...was, ...(this.isHost(o) ? [...this.dependents(it), ...this.stepsNear(it)] : [])]); for (const q of set) if (this.items.has(q.id)) this.rebuildItem(q); this._cascade = false; }
    if (it.type === 'stage_steps' && !this._cascade) this.railPass(it);
    if (it.type === 'railing') this.railJoinPass(it);
    if (it.type === 'truss') this.trussPass(it);
    return o;
  },
  // al poner, mover o cambiar una escalera, las barandillas cercanas abren o cierran su hueco
  railPass(stair) {
    if (this._railPass) return; this._railPass = true;
    for (const q of this.data.items.slice()) { const o = this.items.get(q.id); if (!o || q === stair || !(o.R.railCut || (!stair && q.type === 'railing'))) continue; if (stair && Math.hypot(q.x - stair.x, q.z - stair.z) > Math.max(...this.footprint(q)) / 2 + 8) continue; this.rebuildItem(q); }
    this._railPass = false;
  },
  railJoinPass(rail) {
    if (this._joinPass) return; this._joinPass = true;
    for (const q of this.data.items.slice()) if (q.type === 'railing' && q !== rail && this.items.has(q.id) && Math.hypot(q.x - rail.x, q.z - rail.z) < (q.p.len || 4) / 2 + (rail.p.len || 4) / 2 + Math.max(q.p.fondo || 3, rail.p.fondo || 3) + 6) this.rebuildItem(q);
    this._joinPass = false;
  },
  dependents(host) { const A = this.areaOf(host); return this.data.items.filter(q => q !== host && !(ITEMS[q.type] || {}).hang && this.areaOf(q) < A && this.inFootprint(host, q.x, q.z, 0.3)); },
  stepsNear(host) { return this.data.items.filter(q => q !== host && ITEMS[q.type] && ITEMS[q.type].autoH && Math.hypot(q.x - host.x, q.z - host.z) < Math.max(this.footprint(host)[0], this.footprint(host)[1]) / 2 + 8); },
  onTop(host) { return this.dependents(host).filter(q => { const o = this.items.get(q.id); return o && o.base > 0.01; }); },
  addItem(type, x, z, rot, p) { App.pushUndo();
    const it = { id: this.newId(), type, x, z, rot: rot || 0, p: Object.assign({}, p || {}) };
    this.data.items.push(it); const o = this.buildItem(it); this.dirtyPeople = true; if (ITEMS[type].pit) this.rebuildFloors();
    if (ITEMS[type].door) this.rebuildWalls();
    // lo que esté encima (bailarines en escenario) se reajusta
    if (this.isHost(o)) { this._cascade = true; for (const q of this.dependents(it)) this.rebuildItem(q); this._cascade = false; }
    if (type === 'stage_steps') this.railPass(it);
    if (type === 'railing') this.railJoinPass(it);
    return it;
  },
  removeItem(it) { App.pushUndo(); const deps = this.isHost(this.items.get(it.id)) ? this.dependents(it) : [];
    const o = this.items.get(it.id); this.disposeItem(o); this.items.delete(it.id);
    this.data.items.splice(this.data.items.indexOf(it), 1); this.dirtyPeople = true;
    if (ITEMS[it.type].door) this.rebuildWalls();
    if (ITEMS[it.type].pit) this.rebuildFloors();
    for (const q of deps) if (this.items.has(q.id)) this.rebuildItem(q);
    if (it.type === 'stage_steps') this.railPass(it);
    if (it.type === 'railing') this.railJoinPass(it);
    if (it.type === 'truss') for (const q of this.data.items.slice()) if (q.p && q.p.truss === it.id && this.items.has(q.id)) { delete q.p.truss; this.rebuildItem(q); }
  },
  moveItem(it, x, z) {
    if (it.p && it.p.montaje === 'truss') { const n = this.trussNear(x, z, 1.6, { pata: !!it.p.tpata, th: it.p.th, top: ITEMS[it.type].trussTop && it.p.tlado === 'arriba', lado: it.p.tlado }); if (n) { this.trussAtt(it.p, n); x = n.x; z = n.z; } }
    const o = this.items.get(it.id);
    if (this.isHost(o)) { const dx = x - it.x, dz = z - it.z; for (const q of this.onTop(it)) { q.x += dx; q.z += dz; } }
    it.x = x; it.z = z; return this.rebuildItem(it);
  },
  pick(ray) {
    let best = null, bv = 1e9; const p = new V3();
    for (const [, o] of this.items) {
      if (!ray.intersectBox(o.box, p)) continue;
      const s = o.box.getSize(_v); const vol = s.x * s.y * s.z;
      if (vol < bv) { bv = vol; best = o; }
    }
    return best;
  },
  /* ---------- gente ---------- */
  rebuildPeople() {
    this.dirtyPeople = false;
    People.clear(); People.crowd = []; People.patrol = [];
    const perf = this.performers = [];
    const aIdx = this.areaIndex = new Map(); let k = 1; for (const a of this.data.areas) aIdx.set(a.id, Math.min(15, k++));
    // gente de los objetos (DJ, gogós, camareros, clientes de barra…)
    for (const [, o] of this.items) {
      const ppl = o.R.people; if (!ppl || !ppl.length) continue;
      const g = o.R.g, ix = [], ai = aIdx.get(o.areaId) || 0;
      for (const p of ppl) {
        _v.set(p.x, p.y || 0, p.z).applyMatrix4(g.matrixWorld);
        const i = People.add(Object.assign({}, p, { x: _v.x, y: _v.y, z: _v.z, yaw: (p.yaw || 0) + (o.it.rot || 0), area: ai }));
        ix.push(i);
        if (p.patrol && i >= 0) People.patrol.push({ i, x: _v.x, z: _v.z, areaId: o.areaId });
        if (p.cust && i >= 0 && Math.abs(_v.y - (o.base || 0)) < 0.1 && (o.base || 0) === 0) { const ar = this.areaById(o.areaId); People.crowd.push({ i, x: _v.x, z: _v.z, y: 0, yaw: (p.yaw || 0) + (o.it.rot || 0), areaId: o.areaId, pool: movePool(ar ? ar.style : 'house'), cust: true }); }
        if (p.style === DANCE.dj || p.style === DANCE.gogo || p.style === DANCE.aereo || p.style === DANCE.robot && p.glow) perf.push(new V3(_v.x, _v.y + 1.3, _v.z));
      }
      if (o.R.onPeople) o.R.onPeople(ix);
    }
    // público
    const budget = Math.round((People.max - People.n) * clamp(Settings.crowd, 0.2, 1));
    const occ = this.occupancy();
    const want = []; let total = 0;
    for (const a of this.data.areas) { const n = Math.round(a.w * a.d * 1.4 * (a.aforo / 100)); want.push(n); total += n; }
    // demanda de público de pistas hundidas, entreplantas y gradas (se reparte antes que el suelo, para que nunca se queden vacías)
    let itemWant = 0;
    for (const [, o] of this.items) { const cr = o.R.crowd; if (!cr) continue; const a = this.areaById(o.areaId), af = a ? a.aforo / 100 : 0.6; for (const c of cr) itemWant += (c.sample ? c.area : (c.x1 - c.x0) * (c.z1 - c.z0)) * 1.4 * c.k * Math.max(0.3, af); }
    const scale = total + itemWant > budget ? budget / Math.max(1, total + itemWant) : 1, iscale = Math.min(1, scale * 1.15);
    // público en entreplantas, gradas y tarimas
    const occ2 = this.occupancy();
    for (const [, o] of this.items) {
      const cr = o.R.crowd; if (!cr) continue;
      const a = this.areaById(o.areaId), r = rng(o.it.id * 31 + 7), pool = movePool(a ? a.style : this.data.ext.style), af = a ? a.aforo / 100 : 0.6;
      for (const c of cr) {
        if (c.sample) {
          const n = Math.floor(c.area * 1.4 * c.k * Math.max(0.3, af) * iscale);
          for (let k = 0; k < n; k++) {
            const s = c.sample(r); if (!s) continue;
            _v.set(s[0], s[1], s[2]).applyMatrix4(o.R.g.matrixWorld);
            if (occ2(_v.x, _v.z, _v.y, o.it)) continue;
            const yaw = (c.yawTo ? Math.atan2(c.yawTo[0] - s[0], c.yawTo[1] - s[2]) + (r() - 0.5) * 1.2 : r() * TAU) + (o.it.rot || 0);
            const st = CROWD_MOVES[pool][Math.floor(r() * CROWD_MOVES[pool].length)];
            const i = People.add({ x: _v.x, y: _v.y, z: _v.z, yaw, style: st, area: aIdx.get(o.areaId) || 0, r });
            if (i >= 0) People.crowd.push({ i, x: _v.x, z: _v.z, y: _v.y, yaw, areaId: o.areaId, pool, up: true });
          }
          continue;
        }
        const n = Math.floor((c.x1 - c.x0) * (c.z1 - c.z0) * 1.4 * c.k * Math.max(0.3, af) * iscale);
        for (let k = 0; k < n; k++) {
          _v.set(c.x0 + r() * (c.x1 - c.x0), c.y, c.z0 + r() * (c.z1 - c.z0)).applyMatrix4(o.R.g.matrixWorld);
          if (occ2(_v.x, _v.z, _v.y, o.it)) continue;
          const yaw = (c.yaw == null ? r() * TAU : c.yaw + (r() - 0.5) * 0.8) + (o.it.rot || 0);
          const st = CROWD_MOVES[pool][Math.floor(r() * CROWD_MOVES[pool].length)];
          const i = People.add({ x: _v.x, y: _v.y, z: _v.z, yaw, style: st, area: aIdx.get(o.areaId) || 0, r });
          if (i >= 0) People.crowd.push({ i, x: _v.x, z: _v.z, y: _v.y, yaw, areaId: o.areaId, pool, up: true });
        }
      }
    }
    this.data.areas.forEach((a, ai) => {
      const N = Math.floor(want[ai] * scale); if (!N) return;
      const stages = []; for (const [, o] of this.items) if (o.areaId === a.id && ITEMS[o.it.type].stage) stages.push(o.it);
      const r = rng(a.id * 101 + a.w * 7 + a.d);
      const S = STYLES[a.style], chill = a.style === 'chill' || a.style === 'latino';
      const size = Math.max(a.w, a.d);
      let placed = 0, tries = 0;
      while (placed < N && tries < N * 30) {
        tries++;
        const x = a.x + 0.6 + r() * (a.w - 1.2), z = a.z + 0.6 + r() * (a.d - 1.2);
        if (occ(x, z)) continue;
        let yaw = r() * TAU, w = 1;
        if (stages.length) {
          let best = null, bd = 1e9; for (const s of stages) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
          w = 0.2 + 0.8 * Math.exp(-bd / (size * 0.35));
          yaw = Math.atan2(best.x - x, best.z - z) + (r() - 0.5) * 0.6;
        }
        if (r() > w) continue;
        const pool = CROWD_MOVES[movePool(a.style)], st = pool[Math.floor(r() * pool.length)];
        const i = People.add({ x, z, yaw, style: st, area: aIdx.get(a.id), r });
        if (i >= 0) People.crowd.push({ i, x, z, y: 0, yaw, areaId: a.id, pool: movePool(a.style) });
        placed++;
      }
    });
    People.commit();
    if (typeof Agents !== 'undefined') Agents.reset();
  },
  occupancy() {
    const blocks = [];
    const rects = [];
    for (const [, o] of this.items) {
      const d = ITEMS[o.it.type]; if (d.block || d.stage) blocks.push({ it: o.it, y: o.base, pit: !!d.pit });
      if (o.R.blocks) for (const b of o.R.blocks) rects.push({ it: o.it, b, y: o.base });
      if (o.R.railBlocks) for (const b of o.R.railBlocks) rects.push({ it: o.it, b, y: o.base, rail: true });
    }
    return (x, z, y, ignore) => {
      y = y || 0;
      for (const q of blocks) if (q.it !== ignore && (q.pit ? y > q.y - 0.05 && y < q.y + 1.2 : Math.abs(q.y - y) < 1.2) && this.inFootprint(q.it, x, z, 0.35)) return true;
      for (const q of rects) { if (q.it === ignore || Math.abs(q.y - y) > 1.2) continue; const [lx, lz] = this.toLocal(q.it, x, z); if (lx > q.b[0] - 0.3 && lx < q.b[2] + 0.3 && lz > q.b[1] - 0.3 && lz < q.b[3] + 0.3) return true; }
      return false;
    };
  },
  // ¿se puede estar en (x,z)? (vista cliente)
  walkable(x, z, y) {
    y = y || 0;
    for (const [, o] of this.items) {
      const d = ITEMS[o.it.type]; if (!d || !d.block || d.stage || o.R.surf || (o.R.top != null && o.R.top <= 1.3)) continue;
      if (Math.abs(o.base - y) < 1.2 && this.inFootprint(o.it, x, z, 0.25)) return false;
    }
    for (const [, o] of this.areaObjs) {
      if (!o.segs) continue;
      for (const s of o.segs) {
        const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1;
        const t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / L2, 0, 1);
        if (Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) < 0.45) return false;
      }
    }
    return true;
  },
  performerTarget(from, t) {
    const P = (this.performers || []).filter(p => p.distanceTo(from) < 45);
    if (!P.length) return null;
    return P[Math.floor(t / 6) % P.length];
  },
  /* ---------- estadísticas ---------- */
  stats() {
    const c = {}; for (const it of this.data.items) { const k = ITEMS[it.type] ? ITEMS[it.type].cat : '?'; c[k] = (c[k] || 0) + 1; }
    let cap = 0, m2 = 0; for (const a of this.data.areas) { cap += Math.round(a.w * a.d * 1.2); m2 += a.w * a.d; }
    const v = (k, w, cap) => Math.min(cap, (c[k] || 0) * w);
    const score = Math.min(100, v('luces', 3, 25) + v('laser', 4, 15) + v('efectos', 3, 12) + v('piro', 3, 12) + v('pantalla', 4, 10) + v('escenario', 6, 10) + v('baile', 3, 8) + v('barra', 2, 4) + v('deco', 1, 4) + Math.min(10, this.data.areas.length * 3 + Object.keys(c).length));
    return { c, cap, m2, score, people: People.n, areas: this.data.areas.length, items: this.data.items.length };
  },
  serialize() {
    return JSON.parse(JSON.stringify({ v: 1, name: this.data.name, time: this.data.time, lot: this.data.lot, ext: this.data.ext, nextId: this.data.nextId, areas: this.data.areas, items: this.data.items.map(it => ({ id: it.id, type: it.type, x: it.x, z: it.z, rot: it.rot, p: it.p })) }));
  }
};

/* ---------- Partidas guardadas ---------- */
const Saves = {
  MAX: 12,
  list() { return Store.get('slots', []).sort((a, b) => b.date - a.date); },
  save(slot, data, thumb) {
    const L = this.list(); const st = Club.stats();
    const meta = { id: slot, name: data.name, date: Date.now(), thumb: thumb || '', areas: st.areas, items: st.items, cap: st.cap, score: st.score };
    const i = L.findIndex(s => s.id === slot); if (i >= 0) L[i] = meta; else L.unshift(meta);
    Store.set('slot_' + slot, data); Store.set('slots', L);
    return meta;
  },
  load(slot) { return Store.get('slot_' + slot, null); },
  // borrar = mandar a la papelera (se puede recuperar durante 30 días)
  remove(slot) {
    const L0 = this.list(), meta = L0.find(s => s.id === slot), data = Store.get('slot_' + slot, null);
    if (meta && data) { const T = this.trash(); T.unshift(Object.assign({}, meta, { del: Date.now() })); Store.set('trash_' + slot, data); while (T.length > 15) { const o = T.pop(); Store.set('trash_' + o.id, null); } Store.set('trash', T); }
    Store.set('slots', L0.filter(s => s.id !== slot)); Store.set('slot_' + slot, null);
  },
  trash() { const T = Store.get('trash', []), now = Date.now(), keep = T.filter(t => now - t.del < 30 * 864e5); if (keep.length !== T.length) { for (const t of T) if (!keep.includes(t)) Store.set('trash_' + t.id, null); Store.set('trash', keep); } return keep; },
  restore(slot) { const T = this.trash(), t = T.find(x => x.id === slot), d = Store.get('trash_' + slot, null); if (!t || !d) return false; Store.set('slot_' + slot, d); const L = this.list(); const m = Object.assign({}, t); delete m.del; L.unshift(m); Store.set('slots', L); Store.set('trash', T.filter(x => x.id !== slot)); Store.set('trash_' + slot, null); return true; },
  purge(slot) { Store.set('trash', this.trash().filter(x => x.id !== slot)); Store.set('trash_' + slot, null); },
  newSlot() { return 's' + Date.now().toString(36); }
};
