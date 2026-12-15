/* ===================== Gente que se mueve: pasea, va a la barra, cambia de sala, entra y sale ===================== */
const Agents = {
  list: [], shuffleT: 0,
  reset() {
    this.list = [];
    if (!Club.data || !People.crowd) return;
    this.occ = Club.occupancy();
    this.pois = [];
    for (const [, o] of Club.items) {
      const d = ITEMS[o.it.type]; if (!d.poi) continue;
      const [ww, dd] = Club.footprint(o.it);
      if (o.it.type === 'bar_round') { for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; _v.set(Math.sin(a) * 3.6, 0, Math.cos(a) * 3.6).applyMatrix4(o.R.g.matrixWorld); this.pois.push({ x: _v.x, z: _v.z, areaId: o.areaId, yaw: a + Math.PI + (o.it.rot || 0) }); } continue; }
      _v.set(0, 0, dd / 2 + 0.8).applyMatrix4(o.R.g.matrixWorld);
      const rr = o.it.rot || 0; this.pois.push({ x: _v.x, z: _v.z, areaId: o.areaId, yaw: Math.PI + rr, ax: Math.cos(rr), az: -Math.sin(rr), hw: Math.max(0, ww / 2 - 0.5) });
    }
    // plantas altas (entreplantas) con su camino de escalera
    this.levels = [];
    for (const [, o] of Club.items) {
      if (!o.R.levels) continue;
      for (const lv of o.R.levels) {
        if (!lv.up) continue;
        const up = lv.up.map(p => { _v.set(p.x, p.y, p.z).applyMatrix4(o.R.g.matrixWorld); return { x: _v.x, y: _v.y, z: _v.z }; });
        this.levels.push({ o, y: o.base + lv.y, rect: lv.rect, sampleLocal: lv.sampleLocal, up, areaId: o.areaId });
      }
    }
    // escaleras sueltas que bajan a pistas hundidas o a otros niveles: se encadenan
    const stairs = [];
    for (const [, o] of Club.items) {
      if (!o.R.stepH) continue;
      const H = o.R.stepH, L = o.R.stepL, W = o.R.g.matrixWorld, P = (x, y, z) => { _v.set(x, y, z).applyMatrix4(W); return { x: _v.x, y: _v.y, z: _v.z }; };
      const reach = (sgn, y, z0, dMax) => { let d = 0.25; for (let k = 0.25; k <= dMax + 1e-6; k += 0.15) { const q = P(0, 0, z0 + sgn * k); if (Math.abs(Club.groundAt(q.x, q.z) - (o.base + y)) > 0.05 && Math.abs(Club.baseAt(q.x, q.z) - (o.base + y)) > 0.05) break; d = k; } return d; };
      const dOut = reach(-1, H, -L / 2, 0.9), dFoot = reach(1, 0, L / 2, 1.4);   // sin pasarse al siguiente nivel
      const out = P(0, H, -L / 2 - dOut), top = P(0, H, -L / 2 + 0.1), mid = P(0, H / 2, 0), foot = P(0, 0, L / 2 + Math.min(0.5, dFoot * 0.5)), foot2 = P(0, 0, L / 2 + dFoot);
      if (Math.abs(Club.groundAt(out.x, out.z) - out.y) > 0.25 && Math.abs(Club.baseAt(out.x, out.z) - out.y) > 0.25) continue;   // arriba no hay suelo
      const o0 = P(0, 0, 0), o1 = P(1, 0, 0), hw = Math.max(0, (o.it._w || 1.6) / 2 - 0.35), sid = o.it.id;
      for (const q of [out, top, mid, foot, foot2]) { q.ax = o1.x - o0.x; q.az = o1.z - o0.z; q.hw = hw; q.sid = sid; }
      stairs.push({ o, topY: out.y, footY: foot.y, path: [out, top, mid, foot, foot2], used: false });
    }
    const sameLevel = (a, b, y) => { for (let k = 1; k < 6; k++) { const x = lerp(a.x, b.x, k / 6), z = lerp(a.z, b.z, k / 6); if (Math.abs(Club.groundAt(x, z) - y) > 0.08) return false; } return true; };
    const zoneFrom = (st, chain) => {
      const y = st.footY, f = st.path[4], o = st.o;
      return { o, y, up: chain, areaId: o.areaId, world: true, sampleWorld: () => { for (let k = 0; k < 40; k++) { const R = k < 20 ? 10 : 22, x = f.x + (Math.random() - 0.5) * R, z = f.z + (Math.random() - 0.5) * R; if (Math.abs(Club.groundAt(x, z) - y) < 0.03 && sameLevel(f, { x, z }, y) && !this.occ(x, z, y)) return { x, y, z, flat: true }; } return null; } };
    };
    const zones = [];
    for (const st of stairs) if (Math.abs(st.topY) < 0.2 && st.footY < st.topY - 0.2) { const ch = st.path.map(p => Object.assign({}, p)); ch[0].y = 0; zones.push({ st, chain: ch }); st.used = true; }
    for (let pass = 0; pass < 5; pass++) for (const st of stairs) {
      if (st.used || st.footY >= st.topY - 0.2) continue;
      const z0 = zones.find(z => Math.abs(z.st.footY - st.topY) < 0.15 && sameLevel(z.st.path[4], st.path[0], st.topY));
      if (z0) { zones.push({ st, chain: [...z0.chain, ...st.path.map(p => Object.assign({}, p))] }); st.used = true; }
    }
    for (const z of zones) this.levels.push(zoneFrom(z.st, z.chain));
    // barandillas (sueltas, de escaleras y de pistas hundidas) como líneas que nadie cruza
    this.rails = [];
    for (const [, o] of Club.items) { const rl = o.R.g.userData.rails; if (!rl) continue; o.R.g.updateMatrixWorld(true); const W = o.R.g.matrixWorld;
      for (const s of rl) { const a = new V3(s[0], s[1], s[2]).applyMatrix4(W), b = new V3(s[3], s[4], s[5]).applyMatrix4(W);
        this.rails.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y), x0: Math.min(a.x, b.x) - 0.4, x1: Math.max(a.x, b.x) + 0.4, z0: Math.min(a.z, b.z) - 0.4, z1: Math.max(a.z, b.z) + 0.4 }); } }
    const cap = [70, 150, 260, 380][QN()];
    const ground = People.crowd.filter(c => !c.up && !c.cust);
    const M = Math.min(cap, Math.round(ground.length * 0.45));
    for (const c of People.crowd) if (c.cust) this.list.push({ i: c.i, x: c.x, y: 0, level: -1, z: c.z, yaw: c.yaw, areaId: c.areaId, pool: c.pool, state: 'stay', t: 4 + Math.random() * 40, path: [], speed: 1.0 + Math.random() * 0.4, stuck: 0, goal: { kind: 'poi' } });
    const r = rng(Club.data.items.length * 7 + Club.data.areas.length);
    for (let k = 0; k < M && ground.length; k++) {
      const c = ground.splice(Math.floor(r() * ground.length), 1)[0];
      this.list.push({ i: c.i, x: c.x, y: 0, level: -1, z: c.z, yaw: c.yaw, areaId: c.areaId, pool: c.pool, state: 'stay', t: 1 + r() * 25, path: [], speed: 1.0 + r() * 0.5, stuck: 0 });
    }
    for (const p of People.patrol) this.list.push({ i: p.i, x: p.x, z: p.z, yaw: 0, areaId: p.areaId, pool: 'guardia', patrol: true, y: 0, level: -1, state: 'stay', t: 2 + r() * 6, path: [], speed: 0.8, stuck: 0 });
  },
  area(id) { return id ? Club.areaById(id) : null; },
  // ¿se puede ir en línea recta sin cruzar el hueco de una pista hundida?
  clearLine(f, t, y) { const L = Math.hypot(t.x - f.x, t.z - f.z), n = Math.ceil(L / 0.6); for (let i = 1; i < n; i++) if (Math.abs(Club.groundAt(lerp(f.x, t.x, i / n), lerp(f.z, t.z, i / n)) - y) > 0.25) return false; return true; },
  freePoint(a, near, from) {
    for (let k = 0; k < 30; k++) {
      let x, z;
      if (near && k < 15) { x = near.x + (Math.random() - 0.5) * 6; z = near.z + (Math.random() - 0.5) * 6; }
      else { x = a.x + 0.8 + Math.random() * (a.w - 1.6); z = a.z + 0.8 + Math.random() * (a.d - 1.6); }
      if (x < a.x + 0.6 || x > a.x + a.w - 0.6 || z < a.z + 0.6 || z > a.z + a.d - 0.6) continue;
      if (this.occ(x, z) || Math.abs(Club.groundAt(x, z)) > 0.05) continue;
      if (from && k < 24 && !this.clearLine(from, { x, z }, 0)) continue;
      return { x, z };
    }
    return { x: a.x + a.w / 2, z: a.z + a.d / 2 };
  },
  // camino de sala en sala por las aberturas (búsqueda en anchura)
  route(fromId, toId) {
    if (fromId === toId) return [];
    const O = Club.openings || [], prev = new Map([[fromId, null]]), q = [fromId];
    while (q.length) {
      const c = q.shift(); if (c === toId) break;
      for (const o of O) {
        let n = null, dir = 1; if (o.a === c) n = o.b; else if (o.b === c) { n = o.a; dir = -1; } else continue;
        if (prev.has(n)) continue; prev.set(n, { from: c, o, dir }); q.push(n);
      }
    }
    if (!prev.has(toId)) return null;
    const pts = []; let c = toId;
    while (prev.get(c)) {
      const { from, o, dir } = prev.get(c);
      const nx = o.nx * dir, nz = o.nz * dir;   // de "from" hacia "c"
      pts.unshift({ x: o.x + nx * 1.4, z: o.z + nz * 1.4 }); pts.unshift({ x: o.x, z: o.z }); pts.unshift({ x: o.x - nx * 1.2, z: o.z - nz * 1.2 });
      c = from;
    }
    return pts;
  },
  levelPoint(lv) {
    if (lv.sampleWorld) return lv.sampleWorld();
    if (lv.sampleLocal) {
      for (let k = 0; k < 6; k++) { const s = lv.sampleLocal(Math.random); if (!s) continue; _v.set(s[0], s[1], s[2]).applyMatrix4(lv.o.R.g.matrixWorld); if (!this.occ(_v.x, _v.z, _v.y, lv.o.it)) return { x: _v.x, y: _v.y, z: _v.z }; }
      return null;
    }
    const r = lv.rect;
    for (let k = 0; k < 20; k++) { _v.set(r[0] + Math.random() * (r[2] - r[0]), 0, r[1] + Math.random() * (r[3] - r[1])).applyMatrix4(lv.o.R.g.matrixWorld); if (!this.occ(_v.x, _v.z, lv.y, lv.o.it)) return { x: _v.x, y: lv.y, z: _v.z }; }
    _v.set((r[0] + r[2]) / 2, 0, (r[1] + r[3]) / 2).applyMatrix4(lv.o.R.g.matrixWorld); return { x: _v.x, y: lv.y, z: _v.z };
  },
  // copia del camino de escalera, desplazada a un lado al azar (cada uno baja por su sitio, no en fila india)
  stairPath(up) {
    const off = new Map();
    return up.map(p => { const q = { x: p.x, y: p.y, z: p.z }; if (p.sid != null) { if (!off.has(p.sid)) off.set(p.sid, (Math.random() * 2 - 1) * p.hw); const o = off.get(p.sid); q.x += p.ax * o; q.z += p.az * o; } return q; });
  },
  stageNear(a) { let best = null; for (const [, o] of Club.items) if (o.areaId === a.id && ITEMS[o.it.type].stage) { best = o.it; break; } return best; },
  decide(ag) {
    const A = Club.data.areas; if (!A.length) return;
    const cur = this.area(ag.areaId) || A[0];
    if (ag.patrol) { const p = this.freePoint(cur, null, ag); ag.path = [p]; ag.goal = { kind: 'patrol' }; ag.state = 'walk'; return; }
    const r = Math.random();
    // en una planta alta: pasear por ella o bajar por la escalera
    if (ag.level >= 0) {
      const lv = this.levels[ag.level]; if (!lv) { ag.level = -1; ag.y = 0; return this.stay(ag, 1); }
      const lp = r < (lv.y < -0.1 ? 0.6 : 0.45) ? this.levelPoint(lv) : null;
      if (lp) { ag.path = [lp]; ag.goal = { kind: 'baile', level: ag.level }; }
      else { const down = this.stairPath(lv.up).reverse(); if (down[0] && lv.sampleWorld) down[0].flat = true; down.push(this.freePoint(cur)); ag.path = down; ag.goal = { kind: 'baile', leaveLevel: true }; }
      ag.state = 'walk'; return;
    }
    // subir a una entreplanta de esta sala
    const L = this.levels ? this.levels.map((l, k) => [l, k]).filter(([l]) => l.areaId === cur.id) : [];
    if (L.length && r < 0.45) { let tw = 0; const wts = L.map(([l]) => { const w = Math.pow(0.5 - Math.min(0, l.y), 2); tw += w; return w; }); let pk = Math.random() * tw, ix = 0; while (ix < L.length - 1 && (pk -= wts[ix]) > 0) ix++; const [lv, k] = L[ix], lp = this.levelPoint(lv); if (lp) { const up = this.stairPath(lv.up); delete up[0].y; ag.path = [...up, lp]; ag.goal = { kind: 'baile', level: k }; ag.state = 'walk'; return; } }
    let tgtArea = cur, pt = null, kind = 'baile';
    const hasOut = (Club.openings || []).some(o => o.b === 0);
    if (r < 0.33) { const st = this.stageNear(cur); pt = this.freePoint(cur, st && Math.random() < 0.7 ? { x: st.x, z: st.z + 6 } : null, ag); }
    else if (r < 0.66 && this.pois.length) { const P = this.pois.filter(p => p.areaId === cur.id); const L = P.length && Math.random() < 0.7 ? P : this.pois; const p = L[Math.floor(Math.random() * L.length)]; tgtArea = this.area(p.areaId) || cur; const o = (Math.random() * 2 - 1) * (p.hw || 0.4); pt = { x: p.x + (p.ax || 1) * o + (Math.random() - 0.5) * 0.3, z: p.z + (p.az || 0) * o + (Math.random() - 0.5) * 0.3, yaw: p.yaw }; kind = 'poi'; }
    else if (r < 0.8 || !hasOut) { tgtArea = A[Math.floor(Math.random() * A.length)]; pt = this.freePoint(tgtArea); }
    else { kind = 'salir'; tgtArea = null; }
    if (kind === 'salir') {
      const outs = (Club.openings || []).filter(o => o.b === 0); const o = outs[Math.floor(Math.random() * outs.length)];
      const path = this.route(cur.id, o.a); if (!path) return this.stay(ag, 5);
      const L = Club.data.lot;
      path.push({ x: o.x - o.nx * 1.2, z: o.z - o.nz * 1.2 }, { x: o.x, z: o.z }, { x: o.x + o.nx * 2.5, z: o.z + o.nz * 2.5 }, { x: clamp(o.x, -5, 5), z: L.d / 2 + 0.5 }, { x: (Math.random() < 0.5 ? -1 : 1) * (L.w / 2 + 20 + Math.random() * 20), z: L.d / 2 + 6 + Math.random() * 3 });
      ag.path = path; ag.goal = { kind }; ag.state = 'walk'; ag.areaTo = 0; return;
    }
    const path = tgtArea.id === cur.id ? [] : this.route(cur.id, tgtArea.id);
    if (path == null) { pt = this.freePoint(cur, null, ag); tgtArea = cur; ag.path = [pt]; }
    else { path.push(pt); ag.path = path; }
    ag.goal = { kind, yaw: pt.yaw, areaTo: tgtArea.id }; ag.state = 'walk';
  },
  // nuevo cliente que llega desde la calle
  arrive(ag) {
    const outs = (Club.openings || []).filter(o => o.b === 0); if (!outs.length || !Club.data.areas.length) return this.stay(ag, 10);
    const o = outs[Math.floor(Math.random() * outs.length)], L = Club.data.lot, a = this.area(o.a);
    ag.x = (Math.random() < 0.5 ? -1 : 1) * (L.w / 2 + 15 + Math.random() * 20); ag.z = L.d / 2 + 6 + Math.random() * 3; ag.areaId = 0; ag.y = 0; ag.level = -1;
    const pt = this.freePoint(a);
    ag.path = [{ x: clamp(o.x, -5, 5), z: L.d / 2 + 0.5 }, { x: o.x + o.nx * 2.5, z: o.z + o.nz * 2.5 }, { x: o.x, z: o.z }, { x: o.x - o.nx * 1.4, z: o.z - o.nz * 1.4 }, pt];
    ag.goal = { kind: 'baile', areaTo: a.id }; ag.state = 'walk'; ag.hidden = false; ag.entering = true;
  },
  // ¿el paso de (x,z) a (nx,nz) cruza una barandilla o se mete encima de ella?
  railHit(x, z, nx, nz, y) {
    for (const r of this.rails) {
      if (y < r.y0 - 0.4 || y > r.y1 + 0.4) continue;
      if (Math.max(x, nx) < r.x0 || Math.min(x, nx) > r.x1 || Math.max(z, nz) < r.z0 || Math.min(z, nz) > r.z1) continue;
      const ex = r.bx - r.ax, ez = r.bz - r.az, L2 = ex * ex + ez * ez || 1e-6;
      const s1 = ex * (z - r.az) - ez * (x - r.ax), s2 = ex * (nz - r.az) - ez * (nx - r.ax);
      if ((s1 > 0) !== (s2 > 0)) { const dx = nx - x, dz = nz - z, den = dx * ez - dz * ex; if (Math.abs(den) > 1e-9) { const u = ((r.ax - x) * dz - (r.az - z) * dx) / den; if (u > -0.08 && u < 1.08) return true; } }
      const t = clamp(((nx - r.ax) * ex + (nz - r.az) * ez) / L2, 0, 1), dn = Math.hypot(nx - r.ax - ex * t, nz - r.az - ez * t);
      if (dn < 0.22) { const t0 = clamp(((x - r.ax) * ex + (z - r.az) * ez) / L2, 0, 1), d0 = Math.hypot(x - r.ax - ex * t0, z - r.az - ez * t0); if (dn < d0) return true; }
    }
    return false;
  },
  stay(ag, t) { ag.state = 'stay'; ag.t = t; },
  update(dt) {
    if (!this.list.length) return this.shuffle(dt);
    const occ = this.occ, k = Club.areaIndex;
    for (const ag of this.list) {
      if (ag.state === 'stay') {
        ag.t -= dt;
        if (ag.t <= 0) { if (ag.hidden) this.arrive(ag); else this.decide(ag); if (ag.state === 'walk') People.setStyle(ag.i, DANCE.andar); }
        continue;
      }
      if (ag.state !== 'walk') continue;
      const p = ag.path[0]; if (!p) { this.arrived(ag); continue; }
      let dx = p.x - ag.x, dz = p.z - ag.z; const d = Math.hypot(dx, dz);
      if (d < 0.35) { ag.path.shift(); if (!ag.path.length) this.arrived(ag); continue; }
      dx /= d; dz /= d;
      const step = Math.min(d, ag.speed * dt);
      // esquivar barras, escenarios…
      let ok = false, nx = ag.x + dx * step, nz = ag.z + dz * step;
      const inside = Club.areaAt(ag.x, ag.z);
      if (p.y != null && !p.flat) { ag.y += (p.y - ag.y) * Math.min(1, step / d); ok = true; }       // escaleras y plantas altas
      else {
        // andando por su nivel: no se cruzan objetos ni bordes de pistas hundidas (nadie flota)
        const y0 = p.flat ? p.y : (ag.y || 0); if (p.flat) ag.y = y0;
        const gnd = (x, z) => Math.abs(Club.groundAt(x, z) - y0) <= 0.25 && !this.railHit(ag.x, ag.z, x, z, y0), bad = (x, z) => !gnd(x, z) || (inside && occ(x, z, y0));
        if (!bad(nx, nz) || (gnd(nx, nz) && bad(ag.x, ag.z))) { ok = true; if (ag.side && !bad(ag.x + dx * 0.8, ag.z + dz * 0.8)) ag.side = 0; }
        else {   // rodear el obstáculo siempre por el mismo lado (no se quedan atascados en el borde)
          if (!ag.side) ag.side = Math.random() < 0.5 ? 1 : -1;
          for (const a0 of [0.5, 1.0, 1.5, 2.0, 2.5]) { const a = a0 * ag.side, c = Math.cos(a), s = Math.sin(a), ex = dx * c - dz * s, ez = dx * s + dz * c; nx = ag.x + ex * step; nz = ag.z + ez * step; if (!bad(nx, nz)) { ok = true; dx = ex; dz = ez; break; } }
        }
      }
      if (ok) { ag.x = nx; ag.z = nz; ag.stuck = 0; } else ag.stuck += dt;
      if (d < (ag.bestD ?? 1e9) - 0.3 || ag.bestP !== p) { ag.bestD = d; ag.bestP = p; ag.prog = 0; } else if ((ag.prog = (ag.prog || 0) + dt) > 10) { ag.prog = 0; ag.stuck = 9; }
      if (ag.stuck > 1.2 && ag.path.length > 1 && ag.path[1].y == null && d < 2.2) { ag.path.shift(); ag.stuck = 0; ag.side = 0; continue; }   // punto de paso tapado: sigue con el siguiente
      if (ag.stuck > 2 && ag.path.length > 1 && ag.path[1].y == null) { ag.path.shift(); ag.stuck = 0; ag.side = 0; continue; }
      if (ag.stuck > 2) { ag.side = 0; ag.path = []; ag.stuck = 0; if (ag.goal) delete ag.goal.level; this.arrived(ag); continue; }
      const ty = Math.atan2(dx, dz); let dy = ty - ag.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); ag.yaw += dy * Math.min(1, dt * 8);
      People.place(ag.i, ag.x, ag.y || 0, ag.z, ag.yaw); People.dirty = true;
      // sala en la que está ahora (para bailar al ritmo de su música)
      const a = inside; const ai = a ? (k && k.get(a.id)) || 0 : 0;
      if (People.aMisc[ag.i * 4 + 2] !== ai) { People.aMisc[ag.i * 4 + 2] = ai; People.dirtyAttr = true; }
      if (a) ag.areaId = a.id;
    }
    this.shuffle(dt);
  },
  arrived(ag) {
    const g = ag.goal || {};
    if (g.kind === 'salir') { ag.hidden = true; People.place(ag.i, 0, -60, 0, 0); People.dirty = true; return this.stay(ag, 2 + Math.random() * 10); }
    if (g.areaTo) ag.areaId = g.areaTo;
    if (g.level != null) { ag.level = g.level; const lv = this.levels[g.level]; if (lv) ag.y = lv.y; }
    if (g.leaveLevel && Math.abs(Club.groundAt(ag.x, ag.z)) < 0.25 && Math.abs(ag.y || 0) < 0.3) { ag.level = -1; ag.y = 0; }   // solo si de verdad ha subido
    if (g.yaw != null) { ag.yaw = g.yaw; People.place(ag.i, ag.x, ag.y || 0, ag.z, ag.yaw); People.dirty = true; }
    else { const a = this.area(ag.areaId), st = a && this.stageNear(a); if (st) { ag.yaw = Math.atan2(st.x - ag.x, st.z - ag.z) + (Math.random() - 0.5) * 0.6; People.place(ag.i, ag.x, ag.y || 0, ag.z, ag.yaw); People.dirty = true; } }
    let s;
    if (ag.patrol) s = DANCE.guardia;
    else if (g.kind === 'poi') s = DANCE.charla;
    else { const a = this.area(ag.areaId), pool = CROWD_MOVES[movePool(a ? a.style : 'house')]; s = pool[Math.floor(Math.random() * pool.length)]; }
    People.setStyle(ag.i, s);
    this.stay(ag, ag.patrol ? 3 + Math.random() * 6 : g.kind === 'poi' ? 5 + Math.random() * 10 : ag.level >= 0 && ag.y < -0.1 ? 14 + Math.random() * 30 : 7 + Math.random() * 20);
  },
  // el público cambia de forma de bailar de vez en cuando
  shuffle(dt) {
    this.shuffleT -= dt; if (this.shuffleT > 0 || !People.crowd) return; this.shuffleT = 1.2;
    const C = People.crowd; if (!C.length) return;
    const n = Math.max(1, Math.round(C.length * 0.05));
    for (let k = 0; k < n; k++) {
      const c = C[Math.floor(Math.random() * C.length)];
      if (People.styleOf(c.i) === DANCE.andar) continue;
      const pool = CROWD_MOVES[c.pool]; People.setStyle(c.i, pool[Math.floor(Math.random() * pool.length)]);
    }
  }
};
