/* ===================== Cámara, controles y bucle principal ===================== */
const Cam = {
  mode: 'libre', target: new V3(0, 0, 0), goal: new V3(0, 0, 0), dist: 70, goalDist: 70, theta: 0.9, phi: 0.75, goalTheta: 0.9, goalPhi: 0.75,
  walk: { p: new V3(0, 1.7, 20), yaw: Math.PI, pitch: 0, mv: new V3() }, shot: null, shotBar: -99, shotT: 0,
  update(dt) {
    const c = World.camera;
    if (this.mode === 'cliente') {
      const w = this.walk, sp = 4.2;
      const f = new V3(-Math.sin(w.yaw), 0, -Math.cos(w.yaw)), r = new V3(-f.z, 0, f.x);
      const mx = (f.x * w.mv.y + r.x * w.mv.x) * sp * dt, mz = (f.z * w.mv.y + r.z * w.mv.x) * sp * dt;
      if (mx || mz) { // choca con barras, paredes, sofás… y resbala a lo largo
        const wy = w.y || 0, okH = (x, z) => { const h = Club.surfAt(x, z, wy); return !(h > wy + 0.7); };
        if (!Club.walkable(w.p.x, w.p.z, wy) || (Club.walkable(w.p.x + mx, w.p.z + mz, wy) && okH(w.p.x + mx, w.p.z + mz))) { w.p.x += mx; w.p.z += mz; }
        else if (Club.walkable(w.p.x + mx, w.p.z, wy) && okH(w.p.x + mx, w.p.z)) w.p.x += mx;
        else if (Club.walkable(w.p.x, w.p.z + mz, wy) && okH(w.p.x, w.p.z + mz)) w.p.z += mz;
      }
      const L = Club.data.lot; w.p.x = clamp(w.p.x, -L.w / 2 - 6, L.w / 2 + 6); w.p.z = clamp(w.p.z, -L.d / 2 - 6, L.d / 2 + 20);
      // altura: sube a escenarios/tarimas
      if (!isFinite(w.p.x) || !isFinite(w.p.z)) { const L2 = Club.data.lot; w.p.set(0, 1.7, L2.d / 2 - 4); }
      if (!isFinite(w.yaw)) w.yaw = 0; if (!isFinite(w.pitch)) w.pitch = 0.05; if (w.y != null && !isFinite(w.y)) w.y = 0;
      let gy = Club.surfAt(w.p.x, w.p.z, w.y || 0); if (!isFinite(gy)) gy = Club.groundAt(w.p.x, w.p.z) || 0;   // nunca NaN (pantalla negra)
      w.y = gy < (w.y || 0) - 0.7 ? lerp(w.y, gy, 1 - Math.exp(-dt * 5)) : lerp(w.y == null ? gy : w.y, gy, 1 - Math.exp(-dt * 8));
      const bob = (Math.abs(w.mv.x) + Math.abs(w.mv.y)) > 0.1 ? Math.sin(World.t * 9) * 0.03 : 0;
      c.position.set(w.p.x, 1.68 + w.y + bob, w.p.z);
      const d = new V3(-Math.sin(w.yaw) * Math.cos(w.pitch), Math.sin(w.pitch), -Math.cos(w.yaw) * Math.cos(w.pitch));
      c.up.set(0, 1, 0); c.lookAt(c.position.clone().add(d)); this.fov(72, dt);
      return;
    }
    if (this.mode === 'cine') return this.cine(dt);
    const k = 1 - Math.exp(-dt * 7);
    this.target.lerp(this.goal, k); this.dist += (this.goalDist - this.dist) * k;
    this.theta += (this.goalTheta - this.theta) * k; this.phi += (this.goalPhi - this.phi) * k;
    this.phi = clamp(this.phi, 0.08, 1.48); this.goalPhi = clamp(this.goalPhi, 0.08, 1.48);
    c.position.set(this.target.x + Math.cos(this.theta) * Math.cos(this.phi) * this.dist, this.target.y + Math.sin(this.phi) * this.dist, this.target.z + Math.sin(this.theta) * Math.cos(this.phi) * this.dist);
    if (c.position.y < 0.6) c.position.y = 0.6;
    c.up.set(0, 1, 0); c.lookAt(this.target); this.fov(55, dt);
  },
  fov(f, dt) { const c = World.camera; const n = c.fov + (f - c.fov) * Math.min(1, dt * 5); if (Math.abs(n - c.fov) > 0.01) { c.fov = n; c.updateProjectionMatrix(); } },
  pois() {
    const P = [];
    for (const [, o] of Club.items) { const d = ITEMS[o.it.type]; if (d.stage || d.cat === 'pantalla' || d.cat === 'laser' || d.cat === 'baile' || o.it.type === 'pool' || o.it.type === 'mirrorball') P.push({ p: new V3(o.it.x, (o.R.top || 0) + 2, o.it.z), big: d.stage || o.it.type === 'pool' }); }
    for (const a of Club.data.areas) P.push({ p: new V3(a.x + a.w / 2, 2, a.z + a.d / 2), big: true, a });
    if (!P.length) P.push({ p: new V3(0, 2, 0), big: true });
    return P;
  },
  cine(dt) {
    const c = World.camera, S = Show.stateFor(App.heardArea ? App.heardArea.id : 0);
    this.shotT += dt;
    const cut = !this.shot || (S.ev.bar && S.bar % 2 === 0 && this.shotT > 5) || this.shotT > 14 || (S.ev.drop);
    if (cut) {
      const P = this.pois(), r = Math.random;
      const poi = S.ev.drop ? P.filter(p => p.big)[0] || P[0] : P[Math.floor(r() * P.length)];
      const types = ['orbita', 'grua', 'dolly', 'bajo', 'cenital', 'publico'];
      this.shot = { poi, type: types[Math.floor(r() * types.length)], a: r() * TAU, d: poi.big ? 14 + r() * 18 : 6 + r() * 8, s: (r() < 0.5 ? -1 : 1) * (0.08 + r() * 0.12) };
      this.shotT = 0;
    }
    const s = this.shot, t = this.shotT, p = s.poi.p;
    let pos, look = p.clone(), fov = 55;
    switch (s.type) {
      case 'orbita': { const a = s.a + t * s.s; pos = new V3(p.x + Math.cos(a) * s.d, p.y + s.d * 0.35, p.z + Math.sin(a) * s.d); break; }
      case 'grua': { const a = s.a + t * s.s * 0.5; pos = new V3(p.x + Math.cos(a) * s.d, 1.5 + t * 1.2, p.z + Math.sin(a) * s.d); break; }
      case 'dolly': { const a = s.a; const d = s.d * (1.3 - Math.min(0.7, t * 0.06)); pos = new V3(p.x + Math.cos(a) * d, p.y + 1.5, p.z + Math.sin(a) * d); break; }
      case 'bajo': { const a = s.a + t * s.s * 0.4; pos = new V3(p.x + Math.cos(a) * s.d * 0.7, 0.6, p.z + Math.sin(a) * s.d * 0.7); look = p.clone().add(new V3(0, 4, 0)); fov = 68; break; }
      case 'cenital': { pos = new V3(p.x + 0.1, p.y + s.d * 1.6, p.z + 0.1); look = p; fov = 60; break; }
      default: { const a = s.a + t * s.s * 0.3; pos = new V3(p.x + Math.cos(a) * s.d, 1.6, p.z + Math.sin(a) * s.d); fov = 62; }
    }
    c.position.copy(pos); c.up.set(0, 1, 0); c.lookAt(look);
    if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
  },
  focusOn(x, z, d) { this.goal.set(x, 0, z); if (d) this.goalDist = d; }
};

const App = {
  mode: 'select', playing: false, slot: null, sel: null, selArea: null, heardArea: null,
  init() {
    window.MD = { Agents, App, Club, Show, Cam, World, UI, People, FX, Sound, ITEMS, TEMPLATES, Saves, Fireworks, Models, GLB };
    const canvas = document.getElementById('gl');
    initMaterials();
    World.init(canvas); FX.init(World.scene); People.init(World.scene); Club.init(World.scene);
    UI.init();
    this.helpers();
    this.bindInput(canvas);
    window.addEventListener('resize', () => World.resize());
    window.onBack = () => this.back();
    window.onAppPause = () => { this.autosave(true); Sound.suspend(); this.paused = true; };
    window.onAppResume = () => { this.paused = false; if (Show.party) Sound.resume(); this.last = performance.now(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) window.onAppPause(); else window.onAppResume(); });
    // fondo del menú: una discoteca de ejemplo
    Club.load(TEMPLATES[0].make('MEGA DISCO'));
    Show.party = true; Cam.mode = 'cine';
    UI.showMenu();
    this.last = performance.now(); this.fpsT = 0; this.fpsN = 0; this.slowT = 0;
    requestAnimationFrame(() => this.loop());
    setInterval(() => this.autosave(), 120000);
    if (!Store.get('helped', false)) { Store.set('helped', true); setTimeout(() => UI.help(), 800); }
  },
  helpers() {
    const s = World.scene;
    // fantasma de colocación
    this.ghost = new THREE.Group(); s.add(this.ghost); this.ghost.visible = false;
    this.ghostFill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.25, depthWrite: false, fog: false }));
    this.ghostFill.position.y = 0.05; this.ghost.add(this.ghostFill);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 0], 3));
    this.ghostLine = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x00ff88, fog: false }));
    this.ghost.add(this.ghostLine);
    this.ghostArrow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x00ff88, fog: false })); this.ghostArrow.position.y = 0.1; this.ghost.add(this.ghostArrow);
    // selección
    this.selBox = new THREE.Box3Helper(new THREE.Box3(), 0x00e5ff); this.selBox.visible = false; s.add(this.selBox);
    // rectángulo de sala
    this.rect = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2bd6, transparent: true, opacity: 0.25, depthWrite: false, fog: false }));
    this.rectLine = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), new THREE.LineBasicMaterial({ color: 0xff2bd6, fog: false }));
    s.add(this.rect); s.add(this.rectLine); this.rect.visible = this.rectLine.visible = false;
    // rejilla de la parcela en modo construcción
    this.grid = new THREE.Group(); s.add(this.grid); this.grid.visible = false;
  },
  /* ---------- deshacer ---------- */
  undoStack: [],
  pushUndo() { if (!this.playing || !Club.data || this._noUndo) return; this.undoStack.push(JSON.stringify(Club.serialize())); if (this.undoStack.length > 25) this.undoStack.shift(); UI.undoBtn.style.opacity = 1; },
  undo() {
    const s = this.undoStack.pop(); if (!s) return UI.toast('Nada que deshacer');
    this.cancelTool(); this.deselect(); Club.load(JSON.parse(s)); UI.refreshTop(); UI.toast('↶ Deshecho');
    UI.undoBtn.style.opacity = this.undoStack.length ? 1 : 0.4;
  },
  /* ---------- partida ---------- */
  buildGrid() {
    this.grid.clear(); const L = Club.data.lot, P = [], C = [];
    for (let x = -L.w / 2; x <= L.w / 2 + 0.01; x++) { const k = x % 5 === 0 ? 0.4 : 0.12; P.push(x, 0.03, -L.d / 2, x, 0.03, L.d / 2); C.push(0, k, k * 1.2, 0, k, k * 1.2); }
    for (let z = -L.d / 2; z <= L.d / 2 + 0.01; z++) { const k = z % 5 === 0 ? 0.4 : 0.12; P.push(-L.w / 2, 0.03, z, L.w / 2, 0.03, z); C.push(0, k, k * 1.2, 0, k, k * 1.2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    this.grid.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })));
  },
  // sala rápida: crea una sala de tamaño fijo cerca del centro de la pantalla
  quickArea(w, d, type) {
    const L = Club.data.lot; const cx = Math.round(Cam.target.x), cz = Math.round(Cam.target.z);
    for (let r = 0; r < 60; r++) for (let k = 0; k < Math.max(1, r * 8); k++) {
      const a = k / Math.max(1, r * 8) * TAU, x = Math.round(cx + Math.cos(a) * r - w / 2), z = Math.round(cz + Math.sin(a) * r - d / 2);
      const R = { x: clamp(x, -L.w / 2, L.w / 2 - w), z: clamp(z, -L.d / 2, L.d / 2 - d), w, d };
      if (Club.canPlaceArea(R)) { const ar = Club.addArea(R, type === 'exterior' ? { type: 'exterior', floor: 'tarima', style: 'chill', pal: 'ibiza', name: 'Terraza ' + (Club.data.areas.length + 1), haze: 0.4 } : null); UI.closeDrawer(); this.selectArea(ar); Cam.goalDist = Math.max(w, d) * 1.6; UI.toast('✅ ' + esc(ar.name) + ' creada (' + w + ' × ' + d + ' m) · ahora elige música, suelo y paredes'); UI.refreshTop(); return ar; }
    }
    UI.toast('⛔ No cabe: amplía la parcela (☰ → Ampliar parcela) o haz la sala más pequeña'); return null;
  },
  startGame(data, slot) {
    this.slot = slot; Club.load(data); this.buildGrid(); this.playing = true; this.undoStack = []; UI.undoBtn.style.opacity = 0.4;
    Show.party = false; Sound.setPlaying(false);
    Cam.mode = 'libre'; const L = data.lot; Cam.goal.set(0, 0, 0); Cam.target.set(0, 0, 0); Cam.goalDist = Cam.dist = Math.max(L.w, L.d) * 0.85; Cam.goalPhi = Cam.phi = 0.8; Cam.goalTheta = Cam.theta = 1.1;
    UI.hideMenu(); this.cancelTool(); this.deselect();
    if (!data.areas.length) { this.grid.visible = true; setTimeout(() => { if (Club.data.areas.length) return; UI.openCat('area'); UI.toast('👉 Paso 1: crea tu primera sala. Elige un tamaño rápido o dibújala con el dedo', 6000); }, 500); }
    this.save(true);
  },
  loadSlot(id) { const d = Saves.load(id); if (!d) return UI.toast('No se pudo cargar la partida'); this.startGame(d, id); UI.toast('📂 ' + esc(d.name)); },
  toMenu() { this.playing = false; this.cancelTool(); this.deselect(); Show.party = true; Sound.setPlaying(false); Cam.mode = 'cine'; Cam.shot = null; UI.showMenu(); },
  snap() {
    try {
      World.render();
      const src = World.renderer.domElement, c = document.createElement('canvas'); c.width = 320; c.height = 180;
      const x = c.getContext('2d'), r = src.width / src.height; let sw = src.width, sh = src.height;
      if (r > 16 / 9) sw = sh * 16 / 9; else sh = sw * 9 / 16;
      x.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, 320, 180);
      return c.toDataURL('image/jpeg', 0.6);
    } catch (e) { return ''; }
  },
  save(quiet) {
    if (!this.playing || !Club.data) return;
    if (!this.slot) this.slot = Saves.newSlot();
    try { Saves.save(this.slot, Club.serialize(), this.snap()); if (!quiet) UI.toast('💾 Partida guardada'); } catch (e) { UI.toast('⚠️ No se pudo guardar'); }
  },
  autosave(force) { if (this.playing && (force || !this.paused)) this.save(true); },
  cycleCam() {
    const m = ['libre', 'cine', 'cliente']; Cam.mode = m[(m.indexOf(Cam.mode) + 1) % 3]; Cam.shot = null;
    if (Cam.mode === 'cliente') { const w = Cam.walk; w.p.set(Cam.target.x, 1.7, Cam.target.z); const L = Club.data.lot; if (!Club.areaAt(w.p.x, w.p.z)) w.p.set(0, 1.7, L.d / 2 - 4); w.yaw = Cam.theta - Math.PI / 2 + Math.PI; w.yaw = Math.atan2(Cam.target.x - World.camera.position.x, Cam.target.z - World.camera.position.z) + Math.PI; w.pitch = 0.05; }
    this.cancelTool(); this.deselect();
    UI.toast({ libre: '🎥 Cámara libre', cine: '🎬 Modo cine: vuelos automáticos al ritmo', cliente: '🚶 Vista cliente: joystick para andar, arrastra para mirar' }[Cam.mode]);
    UI.refreshTop();
  },
  cycleTime() { const m = ['noche', 'atardecer', 'dia']; const t = m[(m.indexOf(Club.data.time) + 1) % 3]; Club.data.time = t; World.setTime(t); UI.refreshTop(); UI.toast({ noche: '🌙 Noche', atardecer: '🌅 Atardecer', dia: '☀️ Día' }[t]); },
  back() {
    const ov = UI.root.querySelector('.ov'); if (ov) { ov.remove(); return; }
    if (this.mode !== 'select') { this.cancelTool(); return; }
    if (UI.inspOpen) { this.deselect(); return; }
    if (UI.drawer.style.display === 'block') { UI.closeDrawer(); return; }
    if (Cam.mode !== 'libre' && this.playing) { Cam.mode = 'libre'; UI.refreshTop(); return; }
    if (this.playing) UI.gameMenu();
    else UI.confirm('Salir', '¿Salir de Mega Disco?', 'Salir', () => window.Android && Android.exit());
  },
  /* ---------- herramientas ---------- */
  startPlace(type) {
    if (Cam.mode !== 'libre') { Cam.mode = 'libre'; UI.refreshTop(); }
    this.deselect(); this.mode = 'place'; this.placeType = type; this.placeRot = this.placeRot || 0; this.placeP = {};
    const d = ITEMS[type];
    this.grid.visible = true; this.ghostKey = null; UI.closeDrawer();
    if (Cam.goalDist > 45) Cam.goalDist = 38;
    // el holograma aparece en el centro de la pantalla
    const L = Club.data.lot; this.updateGhost(new V3(clamp(Cam.target.x, -L.w / 2 + 1, L.w / 2 - 1), 0, clamp(Cam.target.z, -L.d / 2 + 1, L.d / 2 - 1)));
    this.placeBar();
  },
  placeBar() {
    const d = ITEMS[this.placeType], B = [['⟳', () => { this.placeRot = (this.placeRot + Math.PI / 4) % TAU; this.updateGhost(); }]];
    if (d.hang || d.params.some(p => p.k === 'h') || (this.ghostTruss && this.ghostTruss.vert)) {
      const gh = () => this.ghostTruss && this.ghostTruss.vert ? this.ghostTruss.y : this.ghostH;
      B.push(['▲', () => { this.placeP.h = Math.min(25, gh() + 0.5); this.hLock = true; this.updateGhost(); this.placeBar(); }], ['▼', () => { this.placeP.h = Math.max(1.5, gh() - 0.5); this.hLock = true; this.updateGhost(); this.placeBar(); }]);
    }
    if (this.ghostP && !d.hang && Club.overLevel(this.ghostP.x, this.ghostP.z)) {
      const up = this.placeP.piso === 'arriba';
      B.push([up ? '⬆ ARRIBA' : '⬇ ABAJO', () => { this.placeP.piso = up ? 'abajo' : 'arriba'; this.ghostKey = null; this.updateGhost(); this.placeBar(); }, 'cy']);
    }
    if (this.canTruss(this.placeType)) {
      B.push([this.placeP.noTruss ? '🏗️ TRUSS: NO' : '🏗️ TRUSS: SÍ', () => { this.placeP.noTruss = !this.placeP.noTruss; this.ghostKey = null; this.updateGhost(); this.placeBar(); }, this.placeP.noTruss ? '' : 'cy']);
      if (!this.placeP.noTruss && this.ghostTruss && this.ghostTruss.vert) B.push([this.placeP.tvert === 'vertical' ? '⇅ VERTICAL' : '⇆ NORMAL', () => { this.placeP.tvert = this.placeP.tvert === 'vertical' ? 'normal' : 'vertical'; this.ghostKey = null; this.updateGhost(); this.placeBar(); }, 'cy']);
      if (!this.placeP.noTruss && Club.data.items.some(q => q.type === 'truss' && (q.p.forma || 'portico') === 'portico')) B.push([this.placeP.tpataMode ? '↕ EN PATAS' : '↔ EN BARRA', () => { this.placeP.tpataMode = !this.placeP.tpataMode; this.ghostKey = null; this.updateGhost(); this.placeBar(); }, 'cy']);
    }
    B.push(['✓ COLOCAR', () => this.placeHere(), 'on'], ['✕', () => this.cancelTool()]);
    const LADO = { abajo: 'colgado debajo', arriba: 'encima', delante: 'lateral delantero', detras: 'lateral trasero', izq: 'lateral izquierdo', der: 'lateral derecho' };
    const h = this.ghostTruss ? ` · <b>truss: ${this.ghostTruss.tpata ? 'pata ' + (this.ghostTruss.tpata === 'izq' ? 'izquierda, ' : 'derecha, ') : ''}${LADO[this.ghostTruss.tlado]}</b> a ${fmt(this.ghostTruss.y, 1)} m` : d.hang ? ` · altura <b>${fmt(this.ghostH || 0, 1)} m</b>` : (this.ghostP && Club.overLevel(this.ghostP.x, this.ghostP.z) ? ` · <b>${this.placeP.piso === 'arriba' ? 'encima de' : 'debajo de'}</b> la entreplanta` : '');
    UI.showBar(`${d.icon} <b>${d.name}</b>${h}<br><small style="color:var(--mu)">Arrastra el holograma con el dedo y pulsa COLOCAR</small>`, B);
  },
  placeHere() {
    if (!this.ghostOk) return UI.toast('⛔ Fuera de la parcela: muévelo dentro');
    const p = this.ghostP, [x, z] = this.snapXZ(p);
    const pp = Object.assign({}, this.placeP); delete pp.noTruss; if (ITEMS[this.placeType].hang || !Club.overLevel(x, z)) delete pp.piso;
    delete pp.tpataMode; if (this.ghostTruss) { pp.montaje = 'truss'; Club.trussAtt(pp, this.ghostTruss); delete pp.h; }
    if (ITEMS[this.placeType].autoH && this.ghostAutoRot != null) pp.orient = 'fija';
    const it = Club.addItem(this.placeType, x, z, this.ghostAutoRot != null ? this.ghostAutoRot : this.placeRot, pp);
    Sound.pop(); vibrate(20); this.lastPlaced = it; UI.refreshTop();
    UI.toast('✅ Colocado · arrastra el holograma para poner otro, o ✕ para terminar', 2600);
    this.ghostKey = null; this.updateGhost();
  },
  // holograma 3D del objeto a colocar (con su altura real)
  buildGhostModel(x, z) {
    if (this.ghostModel) { this.ghost.remove(this.ghostModel); this.ghostModel.traverse(m => { if (m.geometry && m.geometry !== BEAM_GEO && m.geometry !== SPOT_GEO && !Object.values(HEAD_GEO).includes(m.geometry)) m.geometry.dispose(); }); this.ghostModel = null; }
    const d = ITEMS[this.placeType], it = { id: -1, type: this.placeType, x, z, rot: this.ghostTruss && this.trussRot != null ? this.trussRot : this.placeRot, p: Object.assign({}, this.placeP) };
    if (this.ghostTruss) { it.p.montaje = 'truss'; Club.trussAtt(it.p, this.ghostTruss); delete it.p.h; }
    for (const p of d.params) if (it.p[p.k] === undefined && p.d !== undefined) it.p[p.k] = p.d;
    const ctx = Club.ctxFor(it);
    this.ghostH = d.hang ? mountH(it, ctx, 7) : 0;
    let R; try { R = d.build(it, ctx); } catch (e) { R = { g: new THREE.Group() }; }
    this.ghostAutoRot = it.rot !== this.placeRot ? it.rot : null; R.g.rotation.y = this.ghostAutoRot != null ? it.rot - this.placeRot : 0;
    if (this.ghostTruss) Club.trussVertical(it, R, ctx, true);
    try { R.dispose && R.dispose(); } catch (e) { }
    if (!this.holoMat) { this.holoMat = new THREE.MeshBasicMaterial({ color: 0x00ffaa, transparent: true, opacity: 0.4, depthWrite: false, fog: false }); this.holoPts = new THREE.PointsMaterial({ color: 0x00ffaa, size: 0.2, transparent: true, opacity: 0.6, fog: false }); }
    R.g.traverse(m => { if (m.isMesh) { m.material = this.holoMat; m.castShadow = m.receiveShadow = false; } else if (m.isPoints) m.material = this.holoPts; else if (m.isSprite) m.visible = false; });
    this.ghostModel = R.g; this.ghost.add(R.g);
    // línea de altura para lo que va colgado
    this.ghostLine.visible = !!d.hang; if (d.hang) { this.ghostLine.scale.set(1, Math.max(0.1, this.ghostH), 1); }
  },
  startArea(type, existing) {
    if (Cam.mode !== 'libre') { Cam.mode = 'libre'; UI.refreshTop(); }
    const ex = existing || null; this.deselect(); this.mode = 'area'; this.areaType = type; this.areaEdit = ex; this.grid.visible = true;
    if (Cam.phi < 0.9) Cam.goalPhi = 1.1;
    UI.closeDrawer();
    UI.showBar(ex ? `↔ Arrastra para dibujar el nuevo tamaño de <b>${esc(ex.name)}</b>` : `${type === 'interior' ? '🏛️' : '🌴'} <b>Arrastra con un dedo</b> sobre el suelo para dibujar la ${type === 'interior' ? 'sala' : 'zona exterior'}`, [['✕ Cancelar', () => this.cancelTool()]]);
  },
  startMove(it) { this.mode = 'move'; this.moving = it; UI.closeInsp(); this.grid.visible = true; UI.showBar(`✥ Toca o arrastra para mover: <b>${ITEMS[it.type].name}</b>`, [['⟳', () => { it.rot = ((it.rot || 0) + Math.PI / 4) % TAU; Club.rebuildItem(it); }], ['✓ Hecho', () => { const m = this.moving; this.cancelTool(); this.select(m); }, 'on']]); },
  cancelTool() { if (this.ghostModel) { this.ghost.remove(this.ghostModel); this.ghostModel = null; } this.ghostKey = null; this.mode = 'select'; this.ghost.visible = false; this.rect.visible = this.rectLine.visible = false; this.grid.visible = false; this.moving = null; UI.hideBar(); if (UI.drawer && UI.curCat) for (const x of UI.drawerRow.children) x.classList.remove('sel'); UI.refreshTop(); },
  select(it) { this.sel = it; this.selArea = null; this.markSel(); UI.inspectItem(it); },
  selectArea(a) { this.sel = null; this.selArea = a; this.markSel(); UI.inspectArea(a); Cam.focusOn(a.x + a.w / 2, a.z + a.d / 2); },
  deselect() { this.sel = null; this.selArea = null; this.selBox.visible = false; UI.closeInsp(); },
  markSel() {
    if (this.sel) { const o = Club.items.get(this.sel.id); if (o) { this.selBox.box.copy(o.box); this.selBox.material.color.set(0x00e5ff); this.selBox.visible = true; } }
    else if (this.selArea) { const a = this.selArea; this.selBox.box.set(new V3(a.x, 0, a.z), new V3(a.x + a.w, a.type === 'interior' ? a.h : 3, a.z + a.d)); this.selBox.material.color.set(0xff2bd6); this.selBox.visible = true; }
    else this.selBox.visible = false;
  },
  canTruss(type) { const d = ITEMS[type]; return !!(d && d.params.some(p => p.k === 'montaje')) && Club.data.items.some(q => q.type === 'truss'); },
  snapXZ(p, it) {
    const x = Math.round(p.x * 2) / 2, z = Math.round(p.z * 2) / 2;
    if (!it && this.mode === 'place' && this.canTruss(this.placeType) && !this.placeP.noTruss) {   // cerca de un truss: se engancha a la barra
      // rayo desde la cámara hasta el punto del suelo: así se engancha a lo que tocas en pantalla, aunque esté en alto
      const co = World.camera.position, ray = p.y != null ? { o: co.clone(), d: new V3(p.x - co.x, (p.y || 0) - co.y, p.z - co.z).normalize() } : null;
      const n = Club.trussNear(p.x, p.z, 1.4, { pata: !!this.placeP.tpataMode, th: this.hLock ? this.placeP.h : undefined, top: !!ITEMS[this.placeType].trussTop, ray }); this.ghostTruss = n;
      // en columnas y patas, el aparato se orienta solo mirando hacia fuera (⟳ añade giro extra)
      this.trussRot = n && n.vert ? n.rot + ({ delante: 0, detras: Math.PI, izq: -Math.PI / 2, der: Math.PI / 2 }[n.tlado] || 0) + this.placeRot : null;
      if (n) return [n.x, n.z];
    } else if (!it) this.ghostTruss = null;
    return [x, z];
  },
  inLot(x, z) { const L = Club.data.lot; return Math.abs(x) <= L.w / 2 && Math.abs(z) <= L.d / 2; },
  updateGhost(p) {
    if (p) { this.ghostP = p; this.hLock = false; } p = this.ghostP; if (!p) return;
    const d = ITEMS[this.placeType]; const [x, z] = this.snapXZ(p);
    const ov = !ITEMS[this.placeType].hang && Club.overLevel(x, z);
    if (ov && this.placeP.piso == null) this.placeP.piso = 'arriba';
    const a = Club.areaAt(x, z), key = (a ? a.id : 0) + '|' + ov + '|' + JSON.stringify(this.placeP) + (this.ghostTruss ? '|T' + this.ghostTruss.q.id + ':' + this.ghostTruss.tx + this.ghostTruss.tlado + this.ghostTruss.tpata + this.ghostTruss.y + ':' + this.trussRot : '') + (ITEMS[this.placeType].autoH ? '|' + x + ',' + z + ',' + this.placeRot : '');
    if (key !== this.ghostKey) { this.ghostKey = key; this.buildGhostModel(x, z); if (this.mode === 'place' && UI.bar.style.display !== 'none') this.placeBar(); }
    const w = d.w, dd = d.d;
    const gctx = Club.ctxFor({ id: -1, type: this.placeType, x, z, p: Object.assign({}, this.placeP, { piso: ov ? this.placeP.piso : undefined }, this.ghostTruss ? (() => { const q = { montaje: 'truss' }; Club.trussAtt(q, this.ghostTruss); return q; })() : {}) });
    this.ghost.position.set(x, gctx.base, z); this.ghost.rotation.y = this.placeRot;
    this.ghostFill.scale.set(w, 1, dd); this.ghostArrow.position.set(0, 0.1, dd / 2 + 0.5);
    const ok = this.ghostOk = this.inLot(x, z); const c = ok ? 0x00ffaa : 0xff3355;
    this.ghostFill.material.color.set(c); this.ghostLine.material.color.set(c); this.ghostArrow.material.color.set(c);
    if (this.holoMat) { this.holoMat.color.set(c); this.holoMat.opacity = 0.3 + 0.15 * Math.sin(World.t * 5); }
    this.ghost.visible = true; return ok;
  },
  updateRect(a, b) {
    const x0 = Math.floor(Math.min(a.x, b.x)), x1 = Math.ceil(Math.max(a.x, b.x)), z0 = Math.floor(Math.min(a.z, b.z)), z1 = Math.ceil(Math.max(a.z, b.z));
    const r = { x: x0, z: z0, w: Math.max(1, x1 - x0), d: Math.max(1, z1 - z0) };
    const ok = Club.canPlaceArea(r, this.areaEdit);
    const h = this.areaType === 'interior' ? (this.areaEdit ? this.areaEdit.h : 8) : 0.3;
    this.rect.position.set(r.x + r.w / 2, 0.06, r.z + r.d / 2); this.rect.scale.set(r.w, 1, r.d);
    this.rectLine.position.set(r.x + r.w / 2, 0, r.z + r.d / 2); this.rectLine.scale.set(r.w, h, r.d);
    const c = ok ? 0xff2bd6 : 0xff3355; this.rect.material.color.set(c); this.rectLine.material.color.set(c);
    this.rect.visible = this.rectLine.visible = true;
    UI.barText.innerHTML = `${ok ? '✅' : '⛔'} <b>${r.w} × ${r.d} m</b> ${ok ? '· suelta para crear' : (r.w < 4 || r.d < 4 ? '· mínimo 4 × 4 m' : '· choca con otra sala o se sale')}`;
    return ok ? r : null;
  },
  /* ---------- entrada ---------- */
  ground(cx, cy, y) {
    const r = World.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
    this.ray = this.ray || new THREE.Raycaster(); this.ray.setFromCamera(v, World.camera);
    const R = this.ray.ray; const yy = y || 0; if (Math.abs(R.direction.y) < 1e-4) return null;
    const t = (yy - R.origin.y) / R.direction.y; if (t < 0) return null;
    return R.origin.clone().addScaledVector(R.direction, t);
  },
  bindInput(cv) {
    const P = new Map(); let g = null;
    const pt = e => ({ x: e.clientX, y: e.clientY });
    cv.addEventListener('pointerdown', e => {
      Sound.init(); try { cv.setPointerCapture(e.pointerId); } catch (er) { } P.set(e.pointerId, pt(e));
      if (P.size === 1) {
        const p0 = pt(e); g = { p0, last: p0, moved: 0, t: performance.now(), btn: e.button };
        if (Cam.mode === 'cliente') { g.look = true; return; }
        const gp = this.ground(p0.x, p0.y);
        if (this.mode === 'area' && gp) g.areaStart = gp;
        else if (this.mode === 'place' && gp) { this.updateGhost(gp); g.placing = true; }
        else if (this.mode === 'move' && gp) { g.moveItem = this.moving; }
        else if (this.mode === 'select' && this.sel && gp && e.button === 0) {
          const o = Club.items.get(this.sel.id); const ray = this.ray.ray;
          if (o && (ray.intersectsBox(o.box) || Club.inFootprint(this.sel, gp.x, gp.z, 0.5))) g.dragSel = this.sel;
        }
      } else if (P.size === 2) { g = null; const [a, b] = [...P.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), my: (a.y + b.y) / 2, dist: Cam.goalDist, th: Cam.goalTheta, ph: Cam.goalPhi }; this.rect.visible = this.rectLine.visible = false; }
    });
    cv.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) {
        if (this.mode === 'place' && e.pointerType === 'mouse') { const gp = this.ground(e.clientX, e.clientY); if (gp) this.updateGhost(gp); }
        return;
      }
      P.set(e.pointerId, pt(e));
      if (P.size === 2 && this.pinch) {
        const [a, b] = [...P.values()], pc = this.pinch;
        const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x), my = (a.y + b.y) / 2;
        if (Cam.mode === 'libre') { Cam.goalDist = clamp(pc.dist * pc.d / Math.max(20, d), 6, 260); Cam.goalTheta = pc.th + (ang - pc.ang); Cam.goalPhi = clamp(pc.ph + (my - pc.my) * 0.006, 0.08, 1.48); }
        return;
      }
      if (!g) return;
      const p = pt(e), dx = p.x - g.last.x, dy = p.y - g.last.y; g.last = p; g.moved += Math.abs(dx) + Math.abs(dy);
      if (g.look) { const w = Cam.walk; w.yaw -= dx * 0.005; w.pitch = clamp(w.pitch - dy * 0.004, -1.2, 1.2); return; }
      if (Cam.mode === 'cine') return;
      if (g.areaStart) { const gp = this.ground(p.x, p.y); if (gp) g.rect = this.updateRect(g.areaStart, gp); return; }
      if (g.placing) { const gp = this.ground(p.x, p.y); if (gp) this.updateGhost(gp); return; }
      if ((g.moveItem || g.dragSel) && g.moved > 6) {
        const it = g.moveItem || g.dragSel, gp = this.ground(p.x, p.y);
        if (gp) { const [x, z] = this.snapXZ(gp); if (this.inLot(x, z) && (x !== it.x || z !== it.z)) { if (!g.undone) { this.pushUndo(); g.undone = true; } Club.moveItem(it, x, z); this.markSel(); } }
        return;
      }
      if (g.btn === 2 || e.shiftKey) { Cam.goalTheta += dx * 0.006; Cam.goalPhi = clamp(Cam.goalPhi + dy * 0.005, 0.08, 1.48); return; }
      // desplazar (pan) en el plano del suelo
      const k = Cam.dist * 0.0018 * (isTouch ? 1.25 : 1);
      const fx = Math.cos(Cam.theta), fz = Math.sin(Cam.theta);
      // adelante = (-cos, -sin), derecha = (sin, -cos)
      Cam.goal.x += (-fx * dy - fz * dx) * k; Cam.goal.z += (-fz * dy + fx * dx) * k;
      const L = Club.data.lot; Cam.goal.x = clamp(Cam.goal.x, -L.w / 2 - 30, L.w / 2 + 30); Cam.goal.z = clamp(Cam.goal.z, -L.d / 2 - 30, L.d / 2 + 40);
    });
    const up = e => {
      if (!P.has(e.pointerId)) return; P.delete(e.pointerId);
      if (P.size < 2) this.pinch = null;
      if (!g || P.size) { if (!P.size) g = null; return; }
      const tap = g.moved < 10 && performance.now() - g.t < 600;
      const p = g.last;
      if (g.areaStart) {
        if (g.rect) {
          if (this.areaEdit) { const a = this.areaEdit; this.pushUndo(); Object.assign(a, g.rect); Club.updateArea(a); this.cancelTool(); this.selectArea(a); UI.toast('↔ Sala redimensionada'); }
          else { const a = Club.addArea(g.rect, null); if (this.areaType === 'exterior') { Object.assign(a, { type: 'exterior', floor: 'tarima', style: 'chill', pal: 'ibiza', name: 'Terraza ' + Club.data.areas.length, haze: 0.4 }); Club.updateArea(a); } this.cancelTool(); this.selectArea(a); UI.toast('✅ ' + esc(a.name) + ' creada · elige su música y su estilo'); }
          UI.refreshTop();
        } else { this.rect.visible = this.rectLine.visible = false; }
      } else if (g.placing) {
        const gp = this.ground(p.x, p.y); if (gp) this.updateGhost(gp);
      } else if (g.moveItem && tap) {
        const gp = this.ground(p.x, p.y); if (gp) { const [x, z] = this.snapXZ(gp); if (this.inLot(x, z)) { this.pushUndo(); Club.moveItem(g.moveItem, x, z); } }
      } else if (this.mode === 'select' && tap && Cam.mode === 'libre') {
        const v = new THREE.Vector2(); const r = cv.getBoundingClientRect(); v.set((p.x - r.left) / r.width * 2 - 1, -(p.y - r.top) / r.height * 2 + 1);
        this.ray = this.ray || new THREE.Raycaster(); this.ray.setFromCamera(v, World.camera);
        const o = Club.pick(this.ray.ray);
        if (o) { this.select(o.it); Sound.click(); }
        else { const gp = this.ground(p.x, p.y); const a = gp && Club.areaAt(gp.x, gp.z); if (a && a !== this.selArea) this.selectArea(a); else this.deselect(); }
      } else if (g.dragSel && g.moved > 6) { this.markSel(); Club.rebuildItem(g.dragSel); }
      g = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); Cam.goalDist = clamp(Cam.goalDist * Math.pow(1.0015, e.deltaY), 6, 260); }, { passive: false });
    // joystick (vista cliente)
    const J = UI.joy, knob = J.firstChild; let jid = null;
    const jm = e => { const r = J.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } Cam.walk.mv.set(x, -y, 0); knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
    J.addEventListener('pointerdown', e => { jid = e.pointerId; try { J.setPointerCapture(jid); } catch (er) { } jm(e); e.stopPropagation(); });
    J.addEventListener('pointermove', e => { if (e.pointerId === jid) jm(e); });
    const je = e => { if (e.pointerId !== jid) return; jid = null; Cam.walk.mv.set(0, 0, 0); knob.style.transform = ''; };
    J.addEventListener('pointerup', je); J.addEventListener('pointercancel', je);
    // teclado (ordenador)
    const keys = {}; window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key === 'Escape') this.back(); if (e.key === 'r' && this.mode === 'place') { this.placeRot = (this.placeRot + Math.PI / 4) % TAU; this.updateGhost(); } });
    window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
    this.keys = keys;
  },
  /* ---------- bucle ---------- */
  loop() {
    requestAnimationFrame(() => this.loop());
    const now = performance.now(); let dt = (now - this.last) / 1000; this.last = now;
    if (this.paused) return;
    dt = Math.min(dt, 0.05);
    // FPS y resolución adaptativa
    this.fpsT += dt; this.fpsN++;
    if (this.fpsT > 1) {
      const fps = this.fpsN / this.fpsT; this.fpsT = 0; this.fpsN = 0;
      if (Settings.fps) UI.fpsEl.textContent = Math.round(fps) + ' FPS · ' + People.n + ' pers.';
      this.slowT = fps < 24 ? this.slowT + 1 : Math.max(0, this.slowT - 1);
      if (this.slowT >= 4 && World.mirror && World.mirror.enabled) { World.mirror.enabled = false; this.slowT = 0; }
      if (this.slowT >= 4) { const r = World.renderer, pr = r.getPixelRatio(); if (pr > 0.8) { r.setPixelRatio(Math.max(0.8, pr * 0.85)); World.resize(); } this.slowT = 0; }
    }
    if (Cam.mode === 'cliente' && this.keys) { const k = this.keys; const mv = Cam.walk.mv; if (k.w || k.s || k.a || k.d) mv.set((k.d ? 1 : 0) - (k.a ? 1 : 0), (k.w ? 1 : 0) - (k.s ? 1 : 0), 0); }
    Cam.update(dt);
    // sala que se escucha
    let fp = Cam.mode === 'libre' ? Cam.target : World.camera.position;
    if (Cam.mode === 'cine' && Cam.shot) fp = Cam.shot.poi.p;
    this.heardArea = Club.data ? Club.areaAt(fp.x, fp.z) : null;
    Sound.setMuffle(Cam.mode === 'libre' ? clamp((Cam.dist - 90) / 200, 0, 0.5) : (Cam.mode === 'cliente' && !this.heardArea ? 0.4 : 0));
    if (Club.dirtyPeople) { Club.rebuildPeople(); if (this.playing) UI.refreshTop(); }
    World.update(dt, fp);
    { const base = { dia: 0.9, atardecer: 0.7, noche: 0.6 }[World.mode] || 0.6; const want = base * (Show.party ? 1 : 1.7); World.hemi.intensity += (want - World.hemi.intensity) * Math.min(1, dt * 3); }
    if (this.playing) this.grid.visible = this.mode !== 'select' || Club.data.areas.length === 0;
    if (this.mode === 'place' && this.holoMat) this.holoMat.opacity = 0.3 + 0.15 * Math.sin(World.t * 5);
    Show.update(dt, this.heardArea);
    Agents.update(dt);
    People.update(dt);
    FX.update(dt);
    Club.cutaway(World.camera.position, Cam.mode === 'cliente');
    if (this.playing) { const s = Show.stateFor(this.heardArea ? this.heardArea.id : 0); UI.updateNow(this.heardArea, s.sec); }
    World.render();
  }
};
window.addEventListener('load', () => { try { App.init(); } catch (e) { document.body.innerHTML = '<pre style="color:#fff;padding:20px;white-space:pre-wrap">Error al iniciar: ' + e.message + '\n' + e.stack + '</pre>'; } });
