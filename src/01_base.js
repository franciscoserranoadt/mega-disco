'use strict';
/* ===================== MEGA DISCO — base ===================== */
const GAME_ID = 'MegaDisco';
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fract = x => x - Math.floor(x);
const V3 = THREE.Vector3;
const isTouch = 'ontouchstart' in window;

function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, y) { let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function noise1(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash2(i, 0.5), hash2(i + 1, 0.5), u); }

const Store = {
  get(k, def) {
    try {
      const v = window.Android ? window.Android.load(k) : localStorage.getItem('md_' + k);
      return v ? JSON.parse(v) : def;
    } catch (e) { return def; }
  },
  set(k, v) {
    const s = v == null ? '' : JSON.stringify(v);
    try { if (window.Android) window.Android.save(k, s); else if (v == null) localStorage.removeItem('md_' + k); else localStorage.setItem('md_' + k, s); } catch (e) { console.warn(e); }
  }
};
function vibrate(ms) { try { if (Settings.vibra) window.Android && window.Android.vibrate(ms | 0); } catch (e) { } }

const Settings = Object.assign({ quality: 'alta', music: 0.8, sfx: 0.8, vibra: true, fps: false, crowd: 1, flares: 'si', gi: 'si', pbr: 'si', clouds: 'si' }, Store.get('settings', {}));
function saveSettings() { Store.set('settings', Settings); }
const Q = () => Settings.quality; // baja | media | alta | ultra
const QN = () => ({ baja: 0, media: 1, alta: 2, ultra: 3 })[Settings.quality] || 2;

function el(tag, cls, html, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
function fmt(n, d) { return (d ? n.toFixed(d) : Math.round(n).toString()).replace('.', ','); }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
const _c = new THREE.Color();
function col(hex) { return new THREE.Color(hex); }
function hsl(h, s, l) { return new THREE.Color().setHSL(fract(h), s, l); }

/* Paletas de color para las áreas (las luces en modo "paleta" las usan) */
const PALETTES = {
  neon: { name: 'Neón', c: ['#ff1fd1', '#00e5ff', '#7a2bff', '#39ff14'] },
  fuego: { name: 'Fuego', c: ['#ff2a00', '#ff8a00', '#ffd000', '#ff0055'] },
  hielo: { name: 'Hielo', c: ['#00b4ff', '#ffffff', '#4d6bff', '#00ffd5'] },
  ibiza: { name: 'Atardecer Ibiza', c: ['#ff5e3a', '#ff2a8a', '#ffb347', '#a020f0'] },
  acido: { name: 'Ácido', c: ['#aaff00', '#00ff88', '#ffee00', '#00ffcc'] },
  royal: { name: 'Royal VIP', c: ['#ffcc33', '#b026ff', '#ffffff', '#ff3366'] },
  techno: { name: 'Techno blanco/rojo', c: ['#ffffff', '#ff0018', '#ffffff', '#ff3300'] },
  arcoiris: { name: 'Arcoíris', c: ['#ff0040', '#ffcc00', '#00ff66', '#0088ff', '#aa00ff'] },
  oceano: { name: 'Océano', c: ['#0066ff', '#00ffee', '#22ccff', '#6633ff'] },
  latino: { name: 'Tropical', c: ['#ff0066', '#ffcc00', '#00ffaa', '#ff6600'] }
};
const PAL_OPTS = Object.keys(PALETTES).map(k => [k, PALETTES[k].name]);
const SWATCHES = ['#ffffff', '#ff0018', '#ff6a00', '#ffd000', '#aaff00', '#00ff55', '#00ffd5', '#00b4ff', '#0040ff', '#7a2bff', '#d000ff', '#ff1fd1', '#ff3377', '#ffb37a'];

function palColor(pal, i) { const p = (PALETTES[pal] || PALETTES.neon).c; return p[((i % p.length) + p.length) % p.length]; }
// color en función del modo de la luz
// sincronización global de toda la producción (panel 🎛️)
function SYNC() { return (typeof Club !== 'undefined' && Club.data && Club.data.sync) || {}; }
function fixtureColor(it, S, idx, out) {
  const SY = SYNC();
  if (SY.col === 'uno') return out.set(SY.c1 || '#00e5ff');
  if (SY.col === 'dos') return out.set(Math.floor(S.beat / 2) % 2 ? (SY.c2 || '#ff00aa') : (SY.c1 || '#00e5ff'));
  if (SY.col === 'arcoiris') return out.setHSL(fract(S.t * 0.06), 1, 0.5);
  if (SY.col === 'sala') { const st = S.sec === 'drop' ? Math.floor(S.beat) : Math.floor(S.beat / 4); return out.set(palColor(S.pal, st + (idx % 2 && SY.alt ? 1 : 0))); }
  if (SY.col === 'cadena') return out.set(palColor(S.pal, Math.floor(S.beat) + Math.round((it.x || 0) * 0.2) + idx));
  const m = it.p.cmode || 'paleta';
  if (m === 'fijo') return out.set(it.p.color || '#ffffff');
  if (m === 'arcoiris') return out.setHSL(fract(S.t * 0.08 + idx * 0.07), 1, 0.5);
  if (m === 'dos') { const k = Math.floor(S.beat / 2 + idx * 0.5) % 2; return out.set(k ? (it.p.color2 || '#ff00aa') : (it.p.color || '#00e5ff')); }
  // paleta del área: cambia cada 4 tiempos (cada compás), o cada tiempo en el drop
  const cc = it.p.ccol || 'auto';
  const step = cc === 'tiempo' ? Math.floor(S.beat) : cc === 'compas' ? Math.floor(S.beat / 4) : cc === 'lento' ? Math.floor(S.beat / 16) : cc === 'fijo' ? 0 : S.sec === 'drop' ? Math.floor(S.beat) : Math.floor(S.beat / 4);
  return out.set(palColor(S.pal, step + (it.p.unico === 'si' ? 0 : idx)));
}
