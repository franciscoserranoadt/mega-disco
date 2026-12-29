/* ===================== El show: reloj musical por sala, eventos, luces de ambiente ===================== */
const Show = {
  party: false, master: 1, manual: {}, held: {}, states: new Map(), heardId: -1, dropQueued: 0,
  stateFor(id) {
    let S = this.states.get(id);
    if (!S) { S = { id, t: 0, beat: 0, bar: 0, sec: 'groove', secI: 0, energy: 0.7, drop: 0, flash: 0, pal: 'neon', haze: 1, box: null, master: 1, party: false, ev: {}, manual: this.manual, strobe: 0, blind: 0, fire: 0, uv: 0, hazeAdd: 0, screen: 0, lastBeat: -1, lastBar: -1, lastSec: '' }; this.states.set(id, S); }
    return S;
  },
  fire(kind) { this.manual[kind] = true; vibrate(30); },
  drop() {
    Sound.init();
    if (!this.party) this.setParty(true);
    if (Sound.ok && Sound.dropNow()) { UI.toast('🔊 ¡Prepárate! El drop llega en 4 compases…'); }
    else this.forceDrop = true;
  },
  setParty(on) {
    this.party = on; Sound.init(); Sound.setPlaying(on);
    if (on) Sound.cheer();
  },
  onDropScheduled() { },
  update(dt, focusArea) {
    const D = Club.data; if (!D) return;
    // música de la sala donde está la cámara
    const heard = focusArea || null;
    const hk = heard ? heard.style : D.ext.style;
    if (hk !== Sound.style) Sound.setStyle(hk, !Sound.ok || !this.party);
    const ab = Sound.beat(), asec = Sound.section();
    const t = World.t;
    const list = [[0, null], ...D.areas.map(a => [a.id, a])];
    for (const [id, a] of list) {
      const S = this.stateFor(id);
      const style = a ? a.style : D.ext.style;
      S.t = t; S.party = this.party; S.master = this.master * (this.party ? 1 : 0.75);
      S.pal = a ? a.pal : D.ext.pal; S.area = a;
      const o = a ? Club.areaObjs.get(a.id) : null; S.box = o ? o.box : null;
      if (style === Sound.style) { S.beat = ab; S.sec = asec.sec; S.secI = Math.floor(ab / 4 - asec.beat / 4) + asec.i; S.secN = asec.n; }
      else { const bpm = STYLES[style].bpm; S.beat = t * bpm / 60 + id * 3.7; const bar = Math.floor(S.beat / 4); const s = sectionOf(bar % SONG_LEN); S.sec = s.sec; S.secI = s.i; S.secN = s.n; }
      if (!this.party) { S.sec = S.sec === 'drop' || S.sec === 'build' ? 'groove' : S.sec; }
      if (this.forceDrop) { S.sec = 'drop'; S.secI = 0; }
      S.bar = Math.floor(S.beat / 4);
      const nb = Math.floor(S.beat);
      S.ev.beat = nb !== S.lastBeat && S.lastBeat >= 0; S.ev.bar = S.bar !== S.lastBar && S.lastBar >= 0;
      S.ev.drop = S.sec === 'drop' && S.lastSec !== 'drop' && S.lastSec !== '';
      if (this.forceDrop) S.ev.drop = true;
      S.lastBeat = nb; S.lastBar = S.bar; S.lastSec = S.sec;
      if (S.ev.drop) { S.dropT = 0; if (a && a === heard) { vibrate(80); } }
      S.dropT = (S.dropT == null ? 99 : S.dropT + dt);
      S.drop = S.sec === 'drop' ? Math.max(0.5, 1 - S.secI / 8) : 0;
      S.energy = this.party ? (S.sec === 'build' ? 0.4 + 0.6 * S.secI / 8 : SEC_ENERGY[S.sec]) : 0.3;
      S.haze = (a ? a.haze : 0.5) * (1 + S.hazeAdd) * (a && a.type === 'exterior' ? 0.6 : 1) + 0.15;
      S.strobe = 0; S.blind = 0; S.fire = 0; S.uv = 0; S.hazeAdd = 0; S.screen = 0;
      S.flash = 0;
    }
    this.forceDrop = false;
    // actualizar objetos
    for (const [, o] of Club.items) {
      if (!o.R.update) continue;
      const S = this.states.get(o.areaId) || this.stateFor(0);
      try { o.R.update(S, dt); } catch (e) { if (!o.err) { console.error(o.it.type, e); o.err = 1; } }
    }
    // luces de ambiente de cada sala
    for (const [id, o] of Club.areaObjs) {
      const S = this.states.get(id); if (!S || !o.light) continue;
      const a = o.a, inter = a.type === 'interior';
      const pulse = Math.pow(1 - fract(S.beat), 2);
      _col.set(palColor(S.pal, Math.floor(S.beat / (S.sec === 'drop' ? 1 : 4))));
      let I = (inter ? 30 : 18) * (0.45 + 0.55 * pulse * S.energy) * S.master * Math.sqrt(Math.max(a.w, a.d) / 20);
      if (S.uv > 0) { _col.lerp(_col2.setRGB(0.5, 0.1, 1), Math.min(0.8, S.uv * 0.4)); I *= 1.2; }
      if (S.strobe > 0) { _col.copy(S.strobeCol || _col2.setRGB(1, 1, 1)); I += 180; }
      if (S.blind > 0) { _col.lerp(_col2.setRGB(1, 0.6, 0.3), 0.7); I += 160 * S.blind; }
      if (S.fire > 0) { _col.lerp(_col2.setRGB(1, 0.45, 0.1), 0.6 * Math.min(1, S.fire)); I += 40 * Math.min(1, S.fire) * (0.85 + Math.random() * 0.15); }
      if (!this.party) { _col.lerp(_col2.setRGB(1, 0.92, 0.85), 0.6); I = I * 1.5 + 110 * Math.sqrt(Math.max(a.w, a.d) / 20); }
      o.light.color.copy(_col); o.light.intensity = I;
      if (o.floorLed) ledFloorUpd(o.floorLed, S);
      for (const sc of o.screens) sc.update(S, null);
      if (o.trims) for (let i = 0; i < o.trims.length; i++) { fixtureColor({ p: { cmode: 'paleta' }, idx: i }, S, i, _col); o.trims[i].color.copy(_col).multiplyScalar((0.6 + 2 * pulse * S.energy) * S.master); }
    }
    // uniformes del baile
    const U = People.uniforms;
    U.uBeat.value[0] = this.stateFor(0).beat; U.uEnergy.value[0] = this.party ? 0.8 : 0.3; U.uDrop.value[0] = 0;
    if (Club.areaIndex) for (const [id, k] of Club.areaIndex) {
      const S = this.states.get(id); if (!S) continue;
      U.uBeat.value[k] = S.beat; U.uEnergy.value[k] = S.energy;
      const target = S.sec === 'drop' ? (S.secI < 4 || S.secI % 4 === 0 ? 1 : 0.35) : (S.sec === 'build' && S.secI >= 6 ? 0.6 : 0);
      U.uDrop.value[k] += ((this.party ? target : 0) - U.uDrop.value[k]) * Math.min(1, dt * 4);
    }
    // destello global (estrobos de la sala en la que estás + fuegos)
    if (World.post) {
      const S = heard ? this.states.get(heard.id) : null;
      const f = (S ? S.strobe * 0.08 + S.blind * 0.06 : 0) + Fireworks.flash * 0.15;
      World.post.comp.uniforms.flash.value = Math.min(0.2, f); World.post.comp.uniforms.streak.value = Settings.flares === 'no' ? 0 : QN() >= 2 ? 0.07 : 0.035;
    }
    for (const k in this.manual) if (!this.held[k]) this.manual[k] = false;
  }
};
