/* ===================== Audio: motor musical procedural + efectos ===================== */
const CHORDS = { m: [0, 3, 7], M: [0, 4, 7], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], s4: [0, 5, 7] };
const STYLES = {
  house: { name: 'House', bpm: 124, swing: 0.08, root: 45, prog: [[0, 'm7'], [-4, 'M7'], [3, 'M7'], [-2, 'M']],
    kick: 'x...x...x...x...', kt: 'house', clap: '....x.......x...', ct: 'clap', hat: '..x...x...x...x.', ohat: '', shk: 'x.xxx.xxx.xxx.xx',
    bass: '..x...x..xx...x.', bt: 'saw', chord: 'x..x..x...x..x..', cht: 'piano', lead: '..x.x..x..x.x...', lt: 'pluck', col: '#ff1fd1' },
  techno: { name: 'Techno', bpm: 132, swing: 0, root: 43, prog: [[0, 'm'], [0, 'm'], [1, 'm'], [0, 'm']],
    kick: 'x...x...x...x...', kt: 'techno', clap: '....x.......x...', ct: 'clap', hat: 'xxxxxxxxxxxxxxxx', ohat: '..x...x...x...x.', shk: '',
    bass: '.xx.xxx..xx.xx.x', bt: 'acid', chord: 'x.....x.....x...', cht: 'stab', lead: null, rumble: true, col: '#ff0018' },
  reggaeton: { name: 'Reguetón', bpm: 96, swing: 0, root: 45, prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']],
    kick: 'x...x...x...x...', kt: '808s', clap: '...x..x....x..x.', ct: 'snare', hat: 'x.x.x.x.x.x.x.x.', ohat: '', shk: '..x...x...x...x.',
    bass: 'x...x...x...x...', bt: 'sub', chord: 'x..x..x.x..x..x.', cht: 'pluck', lead: 'x..x..x...x.x...', lt: 'bell', col: '#ffcc00' },
  edm: { name: 'EDM Big Room', bpm: 128, swing: 0, root: 46, prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']],
    kick: 'x...x...x...x...', kt: 'big', clap: '....x.......x...', ct: 'clap', hat: '..x...x...x...x.', ohat: '..x...x...x...x.', shk: '',
    bass: '..x...x...x...x.', bt: 'saw', chord: 'x.......x.......', cht: 'supersaw', lead: 'x..x..x.x..x..x.', lt: 'saw', col: '#00e5ff' },
  trance: { name: 'Trance', bpm: 138, swing: 0, root: 44, prog: [[0, 'm'], [-4, 'M'], [-7, 'M'], [-2, 'M']],
    kick: 'x...x...x...x...', kt: 'big', clap: '....x.......x...', ct: 'clap', hat: '..x...x...x...x.', ohat: '', shk: 'xxxxxxxxxxxxxxxx',
    bass: '.xxx.xxx.xxx.xxx', bt: 'saw', chord: 'x...............', cht: 'supersaw', lead: 'xxxxxxxxxxxxxxxx', lt: 'pluck', arp: true, col: '#7a2bff' },
  hiphop: { name: 'Hip-Hop / Trap', bpm: 90, swing: 0.18, root: 41, prog: [[0, 'm7'], [0, 'm7'], [-4, 'M7'], [-2, 'M']],
    kick: 'x.....x...x.....', kt: '808', clap: '....x.......x...', ct: 'snare', hat: 'x.x.x.x.x.x.xxxx', ohat: '', shk: '',
    bass: 'x.....x...x.....', bt: '808', chord: 'x.......x.......', cht: 'keys', lead: null, col: '#ff6a00' },
  disco: { name: 'Disco / Funk', bpm: 118, swing: 0.05, root: 45, prog: [[0, 'm7'], [5, 'M7'], [3, 'M7'], [-2, 'M']],
    kick: 'x...x...x...x...', kt: 'soft', clap: '....x.......x...', ct: 'clap', hat: 'x.x.x.x.x.x.x.x.', ohat: '..x...x...x...x.', shk: '',
    bass: 'x.xxx.x.x.xxx.x.', bt: 'octave', chord: '..x...x...x...x.', cht: 'stab', lead: 'x...x.x...x.x.x.', lt: 'bell', col: '#ffd000' },
  dnb: { name: 'Drum & Bass', bpm: 174, swing: 0, root: 43, prog: [[0, 'm'], [0, 'm'], [-4, 'M'], [-2, 'M']],
    kick: 'x.........x.....', kt: 'dnb', clap: '....x.......x...', ct: 'snare', hat: 'x.x.x.x.x.x.x.x.', ohat: '', shk: '',
    bass: 'x.....x.x.....x.', bt: 'reese', chord: 'x...............', cht: 'pad', lead: null, col: '#00ff55' },
  hardstyle: { name: 'Hardstyle', bpm: 150, swing: 0, root: 44, prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']],
    kick: 'x...x...x...x...', kt: 'hard', clap: '....x.......x...', ct: 'clap', hat: '..x...x...x...x.', ohat: '', shk: '',
    bass: '', bt: 'none', chord: 'x.......x.......', cht: 'supersaw', lead: '..x...x...x...x.', lt: 'screech', col: '#ff0040' },
  chill: { name: 'Chill / Lounge', bpm: 102, swing: 0.12, root: 48, prog: [[0, 'M7'], [5, 'm7'], [-3, 'm7'], [2, 'M7']],
    kick: 'x.....x...x.....', kt: 'soft', clap: '....x.......x...', ct: 'rim', hat: '', ohat: '', shk: 'xxxxxxxxxxxxxxxx',
    bass: 'x.....x...x.....', bt: 'sub', chord: 'x.......x.......', cht: 'pad', lead: '..x.....x..x....', lt: 'bell', col: '#ffb37a' },
  latino: { name: 'Latino / Salsa', bpm: 108, swing: 0.04, root: 45, prog: [[0, 'm'], [5, 'm'], [7, 'M'], [0, 'm']],
    kick: 'x.......x.......', kt: 'soft', clap: '..x..x....x..x..', ct: 'rim', hat: 'x.xxx.xxx.xxx.xx', ohat: '', shk: 'xxxxxxxxxxxxxxxx',
    bass: 'x..x....x..x....', bt: 'sub', chord: '.x..x..x.x..x..x', cht: 'piano', lead: 'x.x..x.x..x.x...', lt: 'bell', col: '#ff0066' }
};
const STYLE_OPTS = Object.keys(STYLES).map(k => [k, STYLES[k].name]);
// estructura de la canción (en compases)
const SONG = [['intro', 8], ['groove', 16], ['break', 8], ['build', 8], ['drop', 16], ['groove', 8]];
const SONG_LEN = 64, SONG_LOOP = 8;
function sectionOf(bar) {
  let b = bar; if (b >= SONG_LEN) b = SONG_LOOP + (b - SONG_LOOP) % (SONG_LEN - SONG_LOOP);
  let a = 0; for (const s of SONG) { if (b < a + s[1]) return { sec: s[0], i: b - a, n: s[1] }; a += s[1]; }
  return { sec: 'groove', i: 0, n: 8 };
}
const SEC_ENERGY = { intro: 0.45, groove: 0.7, break: 0.25, build: 0.55, drop: 1 };

const Sound = {
  ctx: null, ok: false, style: 'house', pending: null, muffle: 0,
  anchor: { time: 0, beat: 0, bpm: 124 }, songBar: 0, nextStep: 0, nextTime: 0, hist: [], forceBar: null, lead: null,
  pt0: performance.now() / 1000,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); } catch (e) { return; }
    const c = this.ctx;
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -10; this.out.ratio.value = 6; this.out.attack.value = 0.004; this.out.release.value = 0.2;
    this.master = c.createGain(); this.master.gain.value = 0.8; this.out.connect(this.master); this.master.connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = 0.7;
    this.muff = c.createBiquadFilter(); this.muff.type = 'lowpass'; this.muff.frequency.value = 20000;
    this.music.connect(this.lp); this.lp.connect(this.muff); this.muff.connect(this.out);
    this.sfx = c.createGain(); this.sfx.gain.value = Settings.sfx; this.sfx.connect(this.out);
    this.drums = c.createGain(); this.drums.gain.value = 1; this.drums.connect(this.music);
    this.synth = c.createGain(); this.synth.gain.value = 1; this.synth.connect(this.music);  // con "sidechain"
    // reverb
    const len = c.sampleRate * 2.4, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; this.revIn = c.createGain(); this.revIn.gain.value = 0.32; this.revIn.connect(this.rev); this.rev.connect(this.music);
    // delay
    this.dl = c.createDelay(2); this.dlFb = c.createGain(); this.dlFb.gain.value = 0.35; this.dlIn = c.createGain(); this.dlIn.gain.value = 0.25;
    const dlf = c.createBiquadFilter(); dlf.type = 'highpass'; dlf.frequency.value = 500;
    this.dlIn.connect(this.dl); this.dl.connect(dlf); dlf.connect(this.dlFb); this.dlFb.connect(this.dl); dlf.connect(this.music);
    // ruido
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    // distorsión
    this.dist = c.createWaveShaper(); const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 6) * 0.8; } this.dist.curve = cv; this.dist.connect(this.drums);
    this.ok = true;
    this.setStyle(this.style, true);
    this.timer = setInterval(() => this.schedule(), 25);
    this.applyVolumes();
  },
  applyVolumes() { if (!this.ok) return; this.musicVol = Settings.music; this.sfx.gain.value = Settings.sfx; this.music.gain.setTargetAtTime(this.playing ? this.musicVol * 0.8 : 0, this.ctx.currentTime, 0.3); },
  setPlaying(p) { this.playing = p; this.applyVolumes(); },
  setStyle(k, now) {
    if (!STYLES[k]) k = 'house';
    if (!this.ok) { this.style = k; this.anchor.bpm = STYLES[k].bpm; return; }
    if (now) {
      this.style = k; const t = this.ctx.currentTime + 0.1;
      this.anchor = { time: t, beat: Math.ceil(this.beatAt(t) / 4) * 4, bpm: STYLES[k].bpm };
      this.nextTime = t; this.nextStep = this.anchor.beat * 4; this.makeLead();
    } else if (k !== this.style) this.pending = k;
  },
  makeLead() {
    const r = rng(this.style.length * 977 + 13), S = STYLES[this.style];
    this.lead = []; for (let i = 0; i < 32; i++) this.lead.push([r() * 3 | 0, r() < 0.25 ? 12 : 0]);
    this.leadPat2 = S.lead ? S.lead.split('').map((c, i) => c === 'x' || (r() < 0.15 && i % 2 === 0) ? 'x' : '.').join('') : null;
  },
  now() { return this.ok ? this.ctx.currentTime : performance.now() / 1000 - this.pt0; },
  beatAt(t) { const a = this.anchor; return a.beat + (t - a.time) * a.bpm / 60; },
  // tiempo musical actual (para sincronizar luces)
  beat() { return this.ok ? this.beatAt(this.ctx.currentTime - (this.ctx.outputLatency || 0.03)) : (performance.now() / 1000 - this.pt0) * STYLES[this.style].bpm / 60; },
  section() {
    const b = this.beat();
    if (this.ok) { for (let i = this.hist.length - 1; i >= 0; i--) if (this.hist[i].beat <= b + 0.001) return this.hist[i]; }
    const sb = Math.floor(b / 4); const s = sectionOf(sb % SONG_LEN); return { beat: sb * 4, sec: s.sec, i: s.i, n: s.n };
  },
  dropNow() { // salta al final del "build": 4 compases de subida y ¡drop!
    const s = this.section();
    if (s.sec === 'drop' || (s.sec === 'build' && s.i >= 4)) return false;
    this.forceBar = 36; return true;
  },
  schedule() {
    if (!this.ok) return;
    const c = this.ctx, ahead = c.currentTime + 0.25;
    if (this.nextTime < c.currentTime - 0.5) { this.nextTime = c.currentTime + 0.05; this.nextStep = Math.ceil(this.beatAt(this.nextTime) * 4); }
    while (this.nextTime < ahead) {
      const step = this.nextStep, st = step & 15;
      if (st === 0) {
        if (this.pending) { const k = this.pending; this.pending = null; this.style = k; this.anchor = { time: this.nextTime, beat: step / 4, bpm: STYLES[k].bpm }; this.makeLead(); }
        if (this.forceBar != null) { this.songBar = this.forceBar; this.forceBar = null; }
        else this.songBar++;
        if (this.songBar >= SONG_LEN) this.songBar = SONG_LOOP;
        const s = sectionOf(this.songBar);
        this.cur = { beat: step / 4, sec: s.sec, i: s.i, n: s.n, bar: this.songBar };
        this.hist.push(this.cur); if (this.hist.length > 8) this.hist.shift();
        this.barStart(this.nextTime, s);
      }
      if (this.playing) this.playStep(this.nextTime, st, step);
      const spb = 60 / this.anchor.bpm / 4;
      this.nextStep++; this.nextTime = this.anchor.time + (this.nextStep / 4 - this.anchor.beat) * spb * 4;
    }
  },
  barStart(t, s) {
    const lp = this.lp.frequency;
    lp.cancelScheduledValues(t);
    if (s.sec === 'break') lp.setTargetAtTime(1200, t, 0.4);
    else if (s.sec === 'build') { lp.setValueAtTime(Math.max(800, 800 + s.i * 2400), t); lp.linearRampToValueAtTime(800 + (s.i + 1) * 2400, t + 60 / this.anchor.bpm * 4); }
    else lp.setTargetAtTime(20000, t, 0.05);
    if (this.playing && s.sec === 'build' && s.i === 4) this.riser(t, 60 / this.anchor.bpm * 16);
    if (this.playing && s.sec === 'drop' && s.i === 0) { this.impact(t); if (typeof Show !== 'undefined') Show.onDropScheduled(t); }
  },
  playStep(t, st, step) {
    const S = STYLES[this.style], s = this.cur || { sec: 'groove', i: 0 }, sec = s.sec;
    const spb = 60 / this.anchor.bpm, bar = Math.floor(step / 16), chord = S.prog[((bar % 4) + 4) % 4];
    const swing = (st % 2) ? S.swing * spb / 2 : 0, ts = t + swing;
    const on = (p) => p && p[st] === 'x';
    const kickOn = sec !== 'break' && !(sec === 'build' && s.i >= 6);
    if (kickOn && on(S.kick)) { this.kick(t, S.kt, sec === 'intro' ? 0.8 : 1); this.duck(t, spb); }
    if (sec !== 'intro' && sec !== 'break' && sec !== 'build' && on(S.clap)) this.clap(ts, S.ct);
    if (sec !== 'break' && on(S.hat)) this.hat(ts, false, sec === 'intro' ? 0.5 : 0.8);
    if ((sec === 'drop' || sec === 'groove') && on(S.ohat)) this.hat(ts, true, 0.6);
    if (sec !== 'break' && on(S.shk)) this.shaker(ts);
    if (S.rumble && kickOn && st % 4 === 0) this.rumble(t + spb * 0.25, chord[0]);
    // redoble en la subida
    if (sec === 'build') {
      const dens = s.i < 2 ? 4 : s.i < 4 ? 2 : s.i < 6 ? 1 : 1;
      if (st % dens === 0) this.snare(t, 0.25 + 0.6 * (s.i * 16 + st) / 128);
    }
    // bajo
    if (sec !== 'break' && S.bt !== 'none' && on(S.bass)) {
      let n = S.root - 12 + chord[0];
      if (S.bt === 'octave' && st % 4 === 2) n += 12;
      if (S.bt === 'acid') n += [0, 0, 12, 3, 0, 7, 0, 10][(step * 5) % 8];
      this.bass(t, n, spb / 4 * (S.bt === '808' ? 6 : S.bt === 'sub' ? 3 : 1.6), S.bt, sec === 'build' ? 0.6 : 1);
    }
    // acordes
    const notes = CHORDS[chord[1]].map(x => S.root + 12 + chord[0] + x);
    if (sec === 'break' || (sec === 'build' && st === 0)) { if (st === 0) this.pad(t, notes, spb * 4, S.cht === 'supersaw' ? 'supersaw' : 'pad'); }
    else if (on(S.chord) && sec !== 'intro') this.chord(t, notes, S.cht, S.cht === 'supersaw' || S.cht === 'pad' ? spb * 3.5 : spb * 0.35);
    // melodía
    if (S.lead && (sec === 'drop' || (sec === 'groove' && bar % 8 >= 4)) && on(this.leadPat2)) {
      const L = this.lead[(step % 32)];
      const ct = CHORDS[chord[1]];
      let n = S.root + 24 + chord[0] + ct[L[0] % ct.length] + (S.arp ? [0, 12, 7, 12][st % 4] - L[1] : L[1]);
      this.leadNote(ts, n, S.arp ? spb / 4 : spb / 2.2, S.lt, sec === 'drop' ? 1 : 0.6);
    }
  },
  /* ---------- instrumentos ---------- */
  env(g, t, a, peak, dec, sus, rel, dur) {
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    if (dur != null) { g.gain.setTargetAtTime(peak * sus, t + a, dec); g.gain.setTargetAtTime(0.0001, t + dur, rel); }
    else g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  },
  osc(type, f, t, end, dest, detune) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.value = detune; o.connect(dest); o.start(t); o.stop(end); return o; },
  noise(t, dur, dest) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.connect(dest); s.start(t, Math.random() * 1.5, dur + 0.05); return s; },
  mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); },
  duck(t, spb) { const g = this.synth.gain; g.cancelScheduledValues(t); g.setValueAtTime(0.3, t); g.linearRampToValueAtTime(1, t + spb * 0.55); },
  kick(t, type, v) {
    const c = this.ctx, g = c.createGain();
    const P = { house: [170, 48, 0.32], techno: [190, 45, 0.42], big: [210, 48, 0.42], soft: [140, 50, 0.25], '808': [110, 40, 0.9], '808s': [120, 42, 0.55], dnb: [180, 52, 0.3], hard: [330, 55, 0.5] }[type] || [170, 48, 0.32];
    const o = this.osc('sine', P[0], t, t + P[2] + 0.1, g);
    o.frequency.exponentialRampToValueAtTime(P[1], t + (type === 'hard' ? 0.1 : 0.07));
    if (type === 'hard') { o.frequency.setValueAtTime(P[1] * 1.2, t + 0.1); o.frequency.exponentialRampToValueAtTime(P[1] * 0.85, t + 0.45); }
    g.gain.setValueAtTime(v * (type === 'hard' ? 0.9 : 1.1), t); g.gain.exponentialRampToValueAtTime(0.001, t + P[2]);
    g.connect(type === 'hard' || type === 'big' ? this.dist : this.drums);
    if (type === 'big') { const g2 = c.createGain(); g2.gain.value = 0.25; g.connect(g2); g2.connect(this.drums); }
    // clic
    const cg = c.createGain(), hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
    cg.gain.setValueAtTime(v * 0.25, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
    this.noise(t, 0.02, hp); hp.connect(cg); cg.connect(this.drums);
  },
  rumble(t, deg) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160;
    this.osc('sawtooth', this.mtof(STYLES[this.style].root - 12 + deg), t, t + 0.3, f); f.connect(g); g.connect(this.revIn);
    g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  },
  clap(t, type) {
    const c = this.ctx;
    if (type === 'snare') return this.snare(t, 0.7);
    if (type === 'rim') { const g = c.createGain(); this.osc('triangle', 1700, t, t + 0.05, g); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04); g.connect(this.drums); return; }
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.9;
    const g = c.createGain(); bp.connect(g); g.connect(this.drums); g.connect(this.revIn);
    g.gain.setValueAtTime(0.0001, t);
    for (let k = 0; k < 3; k++) { g.gain.setValueAtTime(0.55, t + k * 0.011); g.gain.exponentialRampToValueAtTime(0.08, t + k * 0.011 + 0.01); }
    g.gain.setValueAtTime(0.5, t + 0.033); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    this.noise(t, 0.25, bp);
  },
  snare(t, v) {
    const c = this.ctx, bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.6;
    const g = c.createGain(); bp.connect(g); g.connect(this.drums); g.connect(this.revIn);
    g.gain.setValueAtTime(v * 0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    this.noise(t, 0.18, bp);
    const g2 = c.createGain(); this.osc('triangle', 190, t, t + 0.12, g2); g2.gain.setValueAtTime(v * 0.35, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.1); g2.connect(this.drums);
  },
  hat(t, open, v) {
    const c = this.ctx, hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = open ? 7000 : 8500;
    const g = c.createGain(); hp.connect(g); g.connect(this.drums);
    const d = open ? 0.22 : 0.045;
    g.gain.setValueAtTime(v * (open ? 0.22 : 0.2), t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    this.noise(t, d + 0.02, hp);
  },
  shaker(t) {
    const c = this.ctx, hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 6000; hp.Q.value = 1.5;
    const g = c.createGain(); hp.connect(g); g.connect(this.drums);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    this.noise(t, 0.08, hp);
  },
  bass(t, n, dur, type, v) {
    const c = this.ctx, f = this.mtof(n), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass';
    lp.connect(g); g.connect(this.synth);
    const end = t + dur + 0.1;
    if (type === 'sub' || type === '808') {
      const o = this.osc('sine', f, t, end + 0.3, lp); lp.frequency.value = 400;
      if (type === '808') { o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); const sh = c.createWaveShaper(); sh.curve = this.dist.curve; }
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.6 * v, t + 0.01); g.gain.setTargetAtTime(0.0001, t + dur, 0.08);
      return;
    }
    if (type === 'reese') { this.osc('sawtooth', f, t, end, lp, -14); this.osc('sawtooth', f, t, end, lp, 14); lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1100, t + dur); this.osc('sine', f / 2, t, end, g); }
    else if (type === 'acid') { this.osc('sawtooth', f, t, end, lp); lp.Q.value = 14; lp.frequency.setValueAtTime(300 + 2400 * (0.5 + 0.5 * Math.sin(t * 0.7)), t); lp.frequency.exponentialRampToValueAtTime(220, t + dur * 0.9); }
    else { this.osc('sawtooth', f, t, end, lp); this.osc('square', f / 2, t, end, lp); lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(260, t + dur); lp.Q.value = 3; }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32 * v, t + 0.006); g.gain.setTargetAtTime(0.0001, t + dur * 0.8, 0.05);
  },
  chord(t, notes, type, dur) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.connect(g); g.connect(this.synth); g.connect(this.revIn);
    const end = t + dur + 0.6;
    for (const n of notes) {
      const f = this.mtof(n);
      if (type === 'piano') { this.osc('triangle', f, t, end, lp); this.osc('sine', f * 2, t, end, lp); lp.frequency.value = 3200; }
      else if (type === 'keys') { this.osc('sine', f, t, end, lp); this.osc('triangle', f * 2.001, t, end, lp); lp.frequency.value = 1800; }
      else if (type === 'organ') { this.osc('square', f, t, end, lp); lp.frequency.value = 2000; }
      else if (type === 'pluck') { this.osc('sawtooth', f, t, end, lp); lp.frequency.setValueAtTime(5000, t); lp.frequency.exponentialRampToValueAtTime(400, t + 0.25); }
      else if (type === 'supersaw') { for (const d of [-18, -7, 0, 7, 18]) this.osc('sawtooth', f, t, end, lp, d); lp.frequency.value = 5500; }
      else { this.osc('sawtooth', f, t, end, lp, -6); this.osc('square', f, t, end, lp, 6); lp.frequency.setValueAtTime(3500, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.2); }
    }
    const pk = (type === 'supersaw' ? 0.05 : 0.09) / Math.sqrt(notes.length);
    if (type === 'supersaw') { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + 0.02); g.gain.setTargetAtTime(0.0001, t + dur, 0.15); }
    else { g.gain.setValueAtTime(pk * 1.6, t); g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(0.25, dur * 2.5)); }
  },
  pad(t, notes, dur, type) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = type === 'supersaw' ? 3000 : 1600;
    lp.connect(g); g.connect(this.synth); g.connect(this.revIn);
    const end = t + dur + 1.2;
    for (const n of notes) { const f = this.mtof(n); this.osc('sawtooth', f, t, end, lp, -9); this.osc('sawtooth', f, t, end, lp, 9); if (type === 'supersaw') this.osc('sawtooth', f * 2, t, end, lp, 3); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045 / Math.sqrt(notes.length), t + dur * 0.3); g.gain.setTargetAtTime(0.0001, t + dur, 0.35);
  },
  leadNote(t, n, dur, type, v) {
    const c = this.ctx, f = this.mtof(n), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass';
    lp.connect(g); g.connect(this.synth); g.connect(this.dlIn); g.connect(this.revIn);
    const end = t + dur + 0.5;
    if (type === 'bell') { this.osc('sine', f, t, end + 0.6, lp); this.osc('sine', f * 3.01, t, end, lp); lp.frequency.value = 6000; g.gain.setValueAtTime(0.11 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9); return; }
    if (type === 'screech') { const o = this.osc('sawtooth', f, t, end, lp); this.osc('square', f * 1.005, t, end, lp); o.frequency.setValueAtTime(f * 0.8, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); lp.Q.value = 8; lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(1500, t + dur); }
    else if (type === 'pluck') { this.osc('sawtooth', f, t, end, lp); this.osc('sawtooth', f, t, end, lp, 10); lp.frequency.setValueAtTime(7000, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.18); }
    else { for (const d of [-10, 0, 10]) this.osc('sawtooth', f, t, end, lp, d); lp.frequency.value = 4500; }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07 * v, t + 0.005); g.gain.setTargetAtTime(0.0001, t + dur, 0.06);
  },
  riser(t, dur) {
    const c = this.ctx, bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2; bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(9000, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + dur); g.gain.setValueAtTime(0.0001, t + dur + 0.01);
    this.noise(t, dur, bp); bp.connect(g); g.connect(this.music); g.connect(this.revIn);
    const g2 = c.createGain(), o = this.osc('sawtooth', 110, t, t + dur, g2); o.frequency.exponentialRampToValueAtTime(880, t + dur);
    g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.05, t + dur); g2.gain.setValueAtTime(0.0001, t + dur + 0.01); g2.connect(this.music);
  },
  impact(t) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000;
    this.noise(t, 2.2, lp); lp.connect(g); g.connect(this.music); g.connect(this.revIn);
    g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
    const g2 = c.createGain(), o = this.osc('sine', 90, t, t + 1.5, g2); o.frequency.exponentialRampToValueAtTime(30, t + 1.2);
    g2.gain.setValueAtTime(0.7, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 1.3); g2.connect(this.music);
  },
  setMuffle(m) { if (!this.ok) return; m = clamp(m, 0, 1); if (Math.abs(m - this.muffle) < 0.02) return; this.muffle = m; this.muff.frequency.setTargetAtTime(20000 * Math.pow(0.02, m), this.ctx.currentTime, 0.2); },
  /* ---------- efectos de sonido ---------- */
  sfxNoise(dur, type, f0, f1, v, q) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime;
    const bp = c.createBiquadFilter(); bp.type = type; bp.Q.value = q || 1; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    this.noise(t, dur, bp); bp.connect(g); g.connect(this.sfx); g.connect(this.revIn);
  },
  click() { if (!this.ok) return; const c = this.ctx, t = c.currentTime, g = c.createGain(); this.osc('sine', 1200, t, t + 0.06, g); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); g.connect(this.sfx); },
  co2() { this.sfxNoise(1.4, 'highpass', 2500, 5000, 0.3); },
  flame() { this.sfxNoise(0.9, 'lowpass', 900, 200, 0.45); },
  boom(dist) { if (!this.ok) return; const v = clamp(1.2 - (dist || 50) / 300, 0.1, 1); this.sfxNoise(1.6, 'lowpass', 1500, 80, 0.6 * v); const c = this.ctx, t = c.currentTime + 0.01, g = c.createGain(), o = this.osc('sine', 70, t, t + 0.8, g); o.frequency.exponentialRampToValueAtTime(30, t + 0.6); g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); g.connect(this.sfx); },
  sparkle() { this.sfxNoise(1.2, 'highpass', 6000, 9000, 0.12); },
  pop() { this.sfxNoise(0.25, 'bandpass', 1200, 300, 0.4, 2); },
  cheer() { if (!this.ok) return; for (let i = 0; i < 3; i++) setTimeout(() => this.sfxNoise(2.2, 'bandpass', 700 + i * 400, 1100 + i * 300, 0.12, 3), i * 120); },
  suspend() { if (this.ok && this.ctx.state === 'running') this.ctx.suspend(); },
  resume() { if (this.ok && this.ctx.state === 'suspended') this.ctx.resume(); }
};
