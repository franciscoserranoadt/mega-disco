/* ===================== Plantillas de discotecas ===================== */
function T_area(D, o) { const a = Object.assign({ id: D.nextId++ }, AREA_DEF, o); D.areas.push(a); return a; }
function T_item(D, type, x, z, rot, p) { D.items.push({ id: D.nextId++, type, x, z, rot: (rot || 0) * DEG, p: p || {} }); }
function T_row(D, type, x0, x1, z, n, rot, p) { for (let i = 0; i < n; i++) T_item(D, type, n > 1 ? lerp(x0, x1, i / (n - 1)) : (x0 + x1) / 2, z, rot, Object.assign({}, p)); }
const TEMPLATES = [
  {
    id: 'arena', icon: '🏟️', name: 'Mega Arena EDM', desc: 'Nave gigante con megaescenario, láseres, pirotecnia y terraza',
    make(name) {
      const D = Club.blank(name, 90, 70); D.time = 'noche'; D.ext = { style: 'chill', pal: 'ibiza' };
      // nave principal
      const m = T_area(D, { name: 'Main Room', x: -40, z: -32, w: 56, d: 42, type: 'interior', style: 'edm', pal: 'neon', floor: 'cristal', wall: 'led', h: 18, aforo: 85, haze: 1.3 });
      T_item(D, 'stage_mega', -12, -24, 0);
      T_row(D, 'mh_beam4', -34, 10, -6, 4, 0, { h: 15 });
      T_row(D, 'mh_beam4', -34, 10, 4, 4, 180, { h: 15 });
      T_row(D, 'mh_wash', -32, 8, -12, 5, 0, { h: 16 });
      T_item(D, 'laser_rgb', -30, -12, 30, { h: 12 }); T_item(D, 'laser_rgb', 6, -12, -30, { h: 12 });
      T_item(D, 'laser_fan', -12, 6, 180, { h: 14 });
      T_item(D, 'liquidsky', -12, -2, 0, { size: 22, h: 9 });
      T_item(D, 'mirrorball', -12, 0, 0, { size: 1.6, h: 14 });
      T_row(D, 'strobe', -34, 10, -10, 5, 0, { h: 16 });
      T_row(D, 'blinder', -24, 0, -17, 4, 0, { h: 14 });
      T_row(D, 'co2', -30, 6, -14, 6, 0);
      T_row(D, 'confetti', -26, 2, -16, 3, 0, { ang: 20 });
      T_row(D, 'waterfall', -12, -12, -10.5, 1, 0, { len: 18, h: 15 });
      T_item(D, 'podium', -34, -6, 45); T_item(D, 'podium', 10, -6, -45);
      T_item(D, 'bar', -12, 8, 180, { len: 14, mat: 'led' });
      T_item(D, 'led_cube', -12, 0, 0, { size: 4, h: 11 });
      T_item(D, 'fog_low', -24, -16, 0); T_item(D, 'fog_low', 0, -16, 0);
      T_item(D, 'hazer', -38, 0, 90); T_item(D, 'hazer', 14, 0, -90);
      T_item(D, 'vip', -34, 6, 90); T_item(D, 'vip', 10, 6, -90);
      T_item(D, 'door', -12, 10, 0, { ancho: 6 }); T_item(D, 'door', 16, -6, 90, { ancho: 4 });
      // terraza
      const t = T_area(D, { name: 'Sunset Terrace', x: 16, z: -32, w: 28, d: 42, type: 'exterior', style: 'chill', pal: 'ibiza', floor: 'tarima', fence: 'cristal', aforo: 45, haze: 0.4 });
      T_item(D, 'pool', 30, -16, 0, { pw: 14, pd: 7 });
      T_item(D, 'dj_booth', 30, -28, 0, { front: 'madera', alto: 0.4 });
      T_row(D, 'palm', 19, 41, -30, 4, 0); T_row(D, 'palm', 19, 41, 7, 4, 0);
      T_item(D, 'balibed', 20, -6, 90); T_item(D, 'balibed', 40, -6, -90);
      T_item(D, 'pergola', 30, 2, 0);
      T_row(D, 'torch', 18, 42, -22, 5, 0);
      T_item(D, 'bar_round', 30, -4, 0);
      T_item(D, 'searchlight', 41, 6, 0); T_item(D, 'searchlight', 19, 6, 0, { color: '#aee4ff' });
      T_item(D, 'fireworks', 30, 8, 0, { trig: 'drop' });
      T_item(D, 'mh_wash', 22, -24, 0, { h: 6 }); T_item(D, 'mh_wash', 38, -24, 0, { h: 6 });
      // entrada
      T_item(D, 'sign', -12, 27, 0, { alto: 7 });
      T_item(D, 'ticket', -24, 22, 0, { cola: 24 });
      T_item(D, 'laser_sky', 0, 30, 0); T_item(D, 'laser_sky', -24, 30, 0, { lc: 'rgb' });
      T_row(D, 'lamp', -40, 40, 33, 6, 0);
      return D;
    }
  },
  {
    id: 'bunker', icon: '🏭', name: 'Bunker Techno', desc: 'Nave industrial oscura, estrobos, haze y beams blanco/rojo',
    make(name) {
      const D = Club.blank(name, 60, 46); D.ext = { style: 'techno', pal: 'techno' };
      T_area(D, { name: 'Bunker', x: -26, z: -20, w: 40, d: 30, type: 'interior', style: 'techno', pal: 'techno', floor: 'hormigon', wall: 'hormigon', h: 10, aforo: 90, haze: 1.8, trim: 'no' });
      T_item(D, 'dj_booth', -6, -16, 0, { front: 'madera', alto: 1 });
      T_row(D, 'mh_beam4', -22, 10, -10, 5, 0, { cmode: 'paleta', h: 9 });
      T_row(D, 'mh_beam4', -22, 10, 0, 5, 180, { h: 9 });
      T_row(D, 'strobe', -22, 10, -5, 6, 0, { trig: 'auto', h: 9 });
      T_row(D, 'tubes', -18, 6, 4, 3, 0, { n: 10, len: 3, cmode: 'fijo', color: '#ff0018' });
      T_item(D, 'laser_fan', -6, -12, 0, { lc: 'rojo', h: 8 });
      T_row(D, 'hazer', -24, 12, 6, 2, 0, { dens: 1.6 });
      T_item(D, 'bar', -6, 7, 180, { len: 12, mat: 'negro' });
      T_item(D, 'neon', 12, -6, -90, { txt: 'NO PHOTOS', color: '#ff0018', size: 1.2, el: 4, parp: 'fallo' });
      T_item(D, 'door', -6, 10, 0, { ancho: 4 });
      T_item(D, 'sign', -6, 18, 0, { color: '#ff0018', alto: 5 });
      T_item(D, 'ticket', -18, 16, 0, { cola: 14 });
      return D;
    }
  },
  {
    id: 'ibiza', icon: '🌅', name: 'Ibiza Beach Club', desc: 'Al atardecer: piscina, palmeras, house y dos ambientes',
    make(name) {
      const D = Club.blank(name, 90, 70); D.time = 'atardecer'; D.ext = { style: 'chill', pal: 'ibiza' };
      T_area(D, { name: 'Pool Party', x: -40, z: -30, w: 50, d: 44, type: 'exterior', style: 'house', pal: 'ibiza', floor: 'piedra', fence: 'seto', aforo: 60, haze: 0.5 });
      T_item(D, 'stage_l', -15, -24, 0, { alto: 1 });
      T_item(D, 'dj_booth', -15, -23, 0, { alto: 0, front: 'madera' });
      T_item(D, 'pool', -15, -4, 0, { pw: 22, pd: 10 });
      T_row(D, 'palm', -38, 8, -28, 6, 0); T_row(D, 'palm', -38, 8, 12, 6, 0);
      T_row(D, 'umbrella', -34, 4, 6, 4, 0);
      T_row(D, 'balibed', -36, 6, -14, 2, 0);
      T_item(D, 'bar_round', -32, -2, 0);
      T_item(D, 'confetti', -24, -19, 0, { cc: 'oro' }); T_item(D, 'confetti', -6, -19, 0, { cc: 'oro' });
      T_item(D, 'sparkular', -20, -19.5, 0); T_item(D, 'sparkular', -10, -19.5, 0);
      T_item(D, 'bubbles', -28, -18, 30); T_item(D, 'bubbles', -2, -18, -30);
      T_item(D, 'fireworks', 0, -28, 0, { trig: 'drop', fw: 'mix' });
      // club interior
      T_area(D, { name: 'The Cave', x: 10, z: -30, w: 30, d: 26, type: 'interior', style: 'house', pal: 'neon', floor: 'led', wall: 'piedra', h: 7, aforo: 75, haze: 1.2 });
      T_item(D, 'dj_booth', 25, -27, 0);
      T_item(D, 'mirrorball', 25, -16, 0, { size: 1.2 });
      T_row(D, 'mh_spot', 14, 36, -24, 4, 0); T_row(D, 'mh_beam', 14, 36, -8, 4, 180);
      T_item(D, 'laser_rgb', 25, -20, 0, { h: 6.5 });
      T_item(D, 'cage', 14, -12, 0); T_item(D, 'cage', 36, -12, 0);
      T_item(D, 'fog_low', 20, -24, 0); T_item(D, 'fog_low', 30, -24, 0);
      T_item(D, 'door', 10, -16, 90, { ancho: 4 }); T_item(D, 'door', 25, -4, 0, { ancho: 4 });
      T_area(D, { name: 'Chill Out', x: 10, z: -4, w: 30, d: 18, type: 'exterior', style: 'chill', pal: 'ibiza', floor: 'arena', fence: 'madera', aforo: 30, haze: 0.2 });
      T_item(D, 'pergola', 18, 5, 0); T_item(D, 'pergola', 32, 5, 0);
      T_item(D, 'firepit', 25, 8, 0); T_row(D, 'torch', 12, 38, 12, 5, 0);
      T_item(D, 'sign', -15, 24, 0, { color: '#ff7a2a', alto: 6 });
      T_item(D, 'ticket', 0, 20, 0);
      return D;
    }
  },
  {
    id: 'latino', icon: '💃', name: 'Fiesta Latina', desc: 'Reguetón en la sala principal, salsa en la segunda y zona VIP',
    make(name) {
      const D = Club.blank(name, 60, 46); D.ext = { style: 'reggaeton', pal: 'latino' };
      T_area(D, { name: 'Sala Perreo', x: -28, z: -21, w: 30, d: 26, type: 'interior', style: 'reggaeton', pal: 'latino', floor: 'marmol', wall: 'terciopelo', h: 8, aforo: 80, haze: 1 });
      T_item(D, 'stage_s', -13, -17.5, 0, { alto: 0.9 });
      T_item(D, 'dj_booth', -13, -17, 0, { alto: 0 });
      T_item(D, 'podium', -24, -10, 45, { estilo: 'latino' }); T_item(D, 'podium', -2, -10, -45, { estilo: 'latino' });
      T_row(D, 'mh_wash', -24, -2, -12, 4, 0); T_row(D, 'par', -24, -2, -2, 3, 180, { tilt: 40 });
      T_item(D, 'mirrorball', -13, -6, 0);
      T_item(D, 'led_wall', -13, -20, 0, { sw: 8, sh: 3, el: 4 });
      T_item(D, 'vip', -23, 0, 90); T_item(D, 'vip', -3, 0, -90);
      T_item(D, 'confetti', -18, -15, 0, { cc: 'paleta' }); T_item(D, 'confetti', -8, -15, 0, { cc: 'paleta' });
      T_item(D, 'neon', -27, -10, 90, { txt: 'DALE', color: '#ffcc00', size: 2, el: 3 });
      T_area(D, { name: 'Salsa Room', x: 2, z: -21, w: 24, d: 20, type: 'interior', style: 'latino', pal: 'fuego', floor: 'madera', wall: 'ladrillo', h: 6, aforo: 70, haze: 0.6 });
      T_item(D, 'stage_s', 14, -18.5, 0, { alto: 0.6 });
      T_item(D, 'dancers', 14, -18, 0, { estilo: 'latino', n: 4, ropa: '#ff2a00' });
      T_item(D, 'chandelier', 14, -10, 0); T_item(D, 'matrix', 4, -14, 90);
      T_item(D, 'bar', 14, -4, 180, { len: 10, mat: 'madera' });
      T_item(D, 'door', 2, -10, 90, { ancho: 4 }); T_item(D, 'door', -13, 5, 0, { ancho: 4 });
      T_area(D, { name: 'Patio', x: 2, z: -1, w: 24, d: 14, type: 'exterior', style: 'reggaeton', pal: 'latino', floor: 'baldosa', fence: 'muro', aforo: 40, haze: 0.3 });
      T_row(D, 'palm', 4, 24, 10, 3, 0); T_item(D, 'fountain', 14, 6, 0);
      T_item(D, 'sign', -13, 17, 0, { color: '#ffcc00', alto: 5 }); T_item(D, 'ticket', -26, 14, 0);
      return D;
    }
  }
];
