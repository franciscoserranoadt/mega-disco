/* ===================== Interfaz ===================== */
const CSS = `
:root{--bg:rgba(12,8,24,.82);--bg2:rgba(28,18,52,.92);--ln:rgba(255,255,255,.12);--neo:#ff2bd6;--cy:#00e5ff;--tx:#f4f0ff;--mu:#a99cc8}
*{box-sizing:border-box}
#ui{position:fixed;inset:0;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--tx);font-size:13px;-webkit-font-smoothing:antialiased}
#ui .p{pointer-events:auto}
.btn{pointer-events:auto;border:1px solid var(--ln);background:var(--bg);color:var(--tx);border-radius:12px;padding:8px 12px;font-weight:700;font-size:13px;display:inline-flex;align-items:center;gap:6px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);cursor:pointer;white-space:nowrap;user-select:none;transition:transform .08s,background .2s}
.btn:active{transform:scale(.94)}
.btn.on{background:linear-gradient(135deg,#ff2bd6,#7a2bff);border-color:transparent;box-shadow:0 0 18px rgba(255,43,214,.55)}
.btn.cy{background:linear-gradient(135deg,#00b4ff,#00e5c0);border-color:transparent;color:#001018}
.btn.red{background:linear-gradient(135deg,#ff3355,#b0002a);border-color:transparent}
.btn.sm{padding:6px 9px;font-size:12px;border-radius:10px}
.btn.ic{width:40px;height:40px;justify-content:center;padding:0;font-size:18px}
#top{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:6px;align-items:flex-start}
#top .sp{flex:1}
#name{font-weight:900;font-size:15px;letter-spacing:.5px;max-width:28vw;overflow:hidden;text-overflow:ellipsis;text-shadow:0 0 12px var(--neo)}
#now{font-size:12px;color:var(--mu)} #now b{color:var(--tx)}
#cats{position:absolute;left:8px;right:8px;bottom:8px;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
#cats::-webkit-scrollbar,#drawer .row::-webkit-scrollbar{display:none}
#cats .btn{flex:0 0 auto}
#drawer{position:absolute;left:8px;right:8px;bottom:58px;background:var(--bg2);border:1px solid var(--ln);border-radius:16px;padding:8px;display:none;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#drawer .row{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}
.card{flex:0 0 auto;width:92px;height:86px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid var(--ln);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center;font-size:11px;font-weight:600;padding:4px;cursor:pointer;line-height:1.15}
.card .e{font-size:28px;line-height:1}
.card:active{transform:scale(.95)} .card.sel{border-color:var(--neo);box-shadow:0 0 14px rgba(255,43,214,.6)}
#bar{position:absolute;left:50%;transform:translateX(-50%);bottom:58px;display:none;gap:6px;align-items:center;background:var(--bg2);border:1px solid var(--ln);border-radius:14px;padding:6px 8px}
#bar .t{font-weight:700;padding:0 6px;max-width:42vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#insp{position:absolute;top:56px;right:8px;bottom:8px;width:min(300px,44vw);background:var(--bg2);border:1px solid var(--ln);border-radius:16px;display:none;flex-direction:column;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#insp .hd{display:flex;align-items:center;gap:8px;padding:10px 10px 6px;font-weight:900;font-size:14px}
#insp .hd .e{font-size:22px} #insp .hd .x{margin-left:auto}
#insp .bd{flex:1;overflow-y:auto;padding:0 10px 10px}
#insp .ft{display:flex;gap:6px;padding:8px;border-top:1px solid var(--ln);flex-wrap:wrap}
.f{margin:8px 0} .f label{display:flex;justify-content:space-between;font-size:11px;color:var(--mu);font-weight:700;margin-bottom:4px;text-transform:uppercase;letter-spacing:.4px}
.f select,.f input[type=text]{width:100%;background:rgba(255,255,255,.08);color:var(--tx);border:1px solid var(--ln);border-radius:10px;padding:8px;font-size:14px;outline:none}
.f select option{background:#1a1030}
.f input[type=range]{width:100%;accent-color:var(--neo);height:26px}
.sw{display:flex;flex-wrap:wrap;gap:5px}
.sw i{width:24px;height:24px;border-radius:50%;border:2px solid rgba(255,255,255,.25);display:block;cursor:pointer}
.sw i.s{border-color:#fff;box-shadow:0 0 8px #fff}
.sw input{width:28px;height:28px;border:none;background:none;padding:0}
#fxcol{position:absolute;left:8px;top:58px;bottom:62px;display:none;flex-direction:column;gap:6px;justify-content:center}
#drop{width:62px;height:62px;border-radius:50%;font-size:15px;font-weight:900;justify-content:center;background:radial-gradient(circle at 30% 30%,#ff7ad9,#ff006a 60%,#7a0040);border:2px solid rgba(255,255,255,.5);box-shadow:0 0 24px rgba(255,0,120,.8);animation:pul 1s infinite}
@keyframes pul{50%{box-shadow:0 0 8px rgba(255,0,120,.4)}}
#toast{position:absolute;top:58px;left:50%;transform:translateX(-50%);background:var(--bg2);border:1px solid var(--neo);border-radius:12px;padding:8px 14px;font-weight:700;opacity:0;transition:opacity .3s;pointer-events:none;max-width:80vw;text-align:center}
.ov{position:absolute;inset:0;background:rgba(5,2,14,.55);display:flex;align-items:center;justify-content:center;pointer-events:auto;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
.dlg{background:var(--bg2);border:1px solid var(--ln);border-radius:18px;padding:14px;max-width:min(640px,94vw);max-height:92vh;overflow-y:auto;width:100%}
.dlg.wide{max-width:min(760px,96vw)} .dlg h2{margin:0 0 10px;font-size:18px} .dlg p{color:var(--mu);margin:6px 0}
.dlg .acts{display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap;position:sticky;bottom:-14px;background:linear-gradient(transparent,var(--bg2) 30%);padding:10px 0 4px}
#menu{position:absolute;inset:0;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 0%,rgba(5,2,14,.55) 70%)}
#menu h1{margin:0;font-size:min(13vw,74px);font-weight:900;letter-spacing:4px;line-height:1;font-style:italic;background:linear-gradient(90deg,#ff2bd6,#ffd000,#00e5ff,#ff2bd6);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 6s linear infinite;filter:drop-shadow(0 0 18px rgba(255,43,214,.7))}
@keyframes shine{to{background-position:300% 0}}
#menu .sub{color:#fff;opacity:.8;font-weight:700;letter-spacing:6px;font-size:12px;margin-top:-4px}
#menu .col{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:8px}
#menu .btn{font-size:15px;padding:12px 18px;border-radius:14px}
.slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
.slot{background:rgba(255,255,255,.06);border:1px solid var(--ln);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.slot img,.slot .ph{width:100%;aspect-ratio:16/9;object-fit:cover;background:#120a24;display:block}
.slot .ph{display:flex;align-items:center;justify-content:center;font-size:34px}
.slot .in{padding:8px} .slot .nm{font-weight:900;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.slot .mt{color:var(--mu);font-size:11px;margin:2px 0 6px}
.slot .bs{display:flex;gap:6px}
.opts{display:flex;gap:8px;flex-wrap:wrap} .opt{flex:1 1 140px;padding:8px!important;border:1px solid var(--ln);border-radius:12px;padding:10px;background:rgba(255,255,255,.05);cursor:pointer}
.opt.s{border-color:var(--neo);box-shadow:0 0 12px rgba(255,43,214,.5)} .opt b{display:block;font-size:14px} .opt small{color:var(--mu)}
#fps{position:absolute;bottom:62px;right:10px;font:11px monospace;color:#9f9;opacity:.8}
#joy{position:absolute;left:24px;bottom:70px;width:120px;height:120px;border-radius:50%;border:2px solid rgba(255,255,255,.3);background:rgba(255,255,255,.06);display:none;pointer-events:auto}
#joy i{position:absolute;left:40px;top:40px;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.5)}
.chip{pointer-events:auto;background:var(--bg);border:1px solid var(--ln);border-radius:12px;padding:4px 10px;font-size:12px;line-height:1.3;backdrop-filter:blur(8px)}
.help li{margin:6px 0;color:var(--tx)} .help b{color:var(--cy)}
`;
const LIVE_KEYS = new Set(['tbri', 'tanim', 'tfx', 'tcolor', 'patron', 'gvel', 'mov2', 'mvel', 'rec', 'pos', 'dim', 'fondo', 'fxp', 'dir', 'tam', 'pxm', 'strobo', 'amp', 'incl', 'fase', 'zoom', 'gobo', 'prisma', 'haz', 'ccol', 'unico', 'c1', 'c2', 'aper', 'gros', 'parp', 'puntos', 'barre', 'dots', 'tam', 'seg', 'fig', 'anim', 'tcol', 'tvel', 'tfondo', 'giro', 'gvel', 'ldim', 'lcm', 'lcol', 'lcol2', 'lmov', 'lvel', 'lfx', 'llc', 'lpat', 'lact', 'lvel2', 'ldim2', 'sco2', 'sfire', 'cmode', 'color2', 'mov', 'pan', 'tilt', 'vel', 'fx', 'dim', 'trig', 'lc', 'pat', 'act', 'dens', 'ang', 'cc', 'parp', 'luz', 'fxp', 'beng']);
const COLOR_REBUILD = new Set(['stilts', 'sofa', 'lamp', 'fairy', 'pergola', 'tree', 'balibed', 'umbrella', 'letters', 'dancers', 'led_dancers', 'gerb']);

const UI = {
  init() {
    el('style', null, CSS, document.head);
    const u = this.root = el('div', null, null, document.body); u.id = 'ui';
    this.menuEl = el('div', null, null, u); this.menuEl.id = 'menu';
    // HUD
    const hud = this.hud = el('div', null, null, u); hud.style.display = 'none';
    const top = el('div', null, null, hud); top.id = 'top';
    this.btn(top, '☰', () => this.gameMenu(), 'ic');
    const nm = el('div', 'chip p', '', top); nm.style.cssText += 'display:flex;flex-direction:column;justify-content:center;min-height:40px;cursor:pointer';
    this.nameEl = el('div', null, '', nm); this.nameEl.id = 'name'; this.statsEl = el('div', null, '', nm); this.statsEl.id = 'now';
    nm.onclick = () => this.renameClub();
    this.undoBtn = this.btn(top, '↶', () => App.undo(), 'ic'); this.undoBtn.title = 'Deshacer'; this.undoBtn.style.opacity = 0.4;
    this.invBtn = this.btn(top, '📋', () => this.inventory(), 'ic'); this.invBtn.title = 'Todo lo instalado';
    el('div', 'sp', null, top);
    const nowc = el('div', 'chip p', '', top); nowc.style.cssText += 'display:flex;flex-direction:column;justify-content:center;min-height:40px'; this.nowEl = el('div', null, '', nowc); this.nowEl.id = 'now'; this.secEl = el('div', null, '', nowc); this.secEl.id = 'now'; nowc.style.cursor = 'pointer'; nowc.onclick = () => { if (!Show.party) return; if (Sound.nextTrack()) this.toast('⏭ El DJ pasa al siguiente tema (mezcla de 8 compases)'); else this.toast('🎧 Ya está mezclando, espera un momento'); };
    this.partyBtn = this.btn(top, '▶ FIESTA', () => { Show.setParty(!Show.party); this.refreshTop(); });
    this.camBtn = this.btn(top, '🎥', () => App.cycleCam(), 'ic');
    this.timeBtn = this.btn(top, '🌙', () => App.cycleTime(), 'ic');
    this.photoBtn = this.btn(top, '📷', () => this.photoMode(true), 'ic');
    this.roofBtn = this.btn(top, '🏠', () => { Club.showRoofs = !Club.showRoofs; this.roofBtn.classList.toggle('on', Club.showRoofs); this.toast(Club.showRoofs ? 'Tejados visibles' : 'Tejados ocultos'); }, 'ic');
    // efectos
    const fx = this.fxEl = el('div', null, null, hud); fx.id = 'fxcol';
    const d = this.btn(fx, 'DROP', () => Show.drop()); d.id = 'drop';
    for (const [k, ic, t] of [['pyro', '🎇', 'Pirotecnia'], ['flame', '🔥', 'Llamas'], ['co2', '❄️', 'CO2 y humo'], ['confetti', '🎊', 'Confeti'], ['fw', '🎆', 'Fuegos'], ['strobe', '⚡', 'Estrobos (mantén)']]) {
      const b = this.btn(fx, ic, () => { if (k !== 'strobe') Show.fire(k); }, 'ic'); b.title = t;
      if (k === 'strobe') { b.onpointerdown = () => { Show.held.strobe = Show.manual.strobe = true; }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { Show.held.strobe = false; }; }
    }
    // escenas de truss: todos arriba, abajo, ola, automático, caos
    const tb = this.btn(fx, '🏗️', () => {
      const i = TRUSS_SCENES.findIndex(x => x[0] === (Club.data.trussScene || null)), n = TRUSS_SCENES[(i + 1) % TRUSS_SCENES.length];
      Club.data.trussScene = n[0]; tb.classList.toggle('on', !!n[0]);
      const hung = Club.data.items.filter(q => q.type === 'truss' && TRUSS_SUJ(q) === 'techo').length;
      this.toast('Truss: ' + n[1] + (hung ? '' : ' · (pon algún truss colgado del techo)'));
    }, 'ic'); tb.title = 'Movimiento de los truss colgados';
    this.tbBtn = tb;
    const sy = this.btn(fx, '🎛️', () => this.syncPanel(), 'ic'); sy.title = 'Sincronizar toda la producción'; this.syBtn = sy;
    const pr = this.btn(fx, '🎬', () => this.productions(), 'ic'); pr.title = 'Producciones de un toque';
    // categorías
    const cats = this.catsEl = el('div', null, null, hud); cats.id = 'cats';
    this.catBtns = {};
    for (const [k, n, ic] of CATS) this.catBtns[k] = this.btn(cats, ic + ' ' + n, () => this.openCat(k), 'sm');
    const dr = this.drawer = el('div', 'p', null, hud); dr.id = 'drawer'; this.drawerRow = el('div', 'row', null, dr);
    const bar = this.bar = el('div', 'p', null, hud); bar.id = 'bar';
    this.barText = el('div', 't', '', bar); this.barBtns = el('div', null, null, bar); this.barBtns.style.cssText = 'display:flex;gap:6px';
    const ins = this.insp = el('div', 'p', null, hud); ins.id = 'insp';
    this.joy = el('div', null, '<i></i>', hud); this.joy.id = 'joy';
    this.toastEl = el('div', null, '', u); this.toastEl.id = 'toast';
    this.fpsEl = el('div', null, '', u); this.fpsEl.id = 'fps'; this.fpsEl.style.display = Settings.fps ? 'block' : 'none';
    window.onUpdateReady = (v) => this.confirm('Nueva versión disponible', 'Se ha descargado la versión ' + v + ' del juego. ¿Reiniciar ahora para usarla? (tu partida se guarda antes)', 'Reiniciar', () => { App.autosave(true); window.Android ? Android.reload() : location.reload(); });
  },
  btn(parent, html, fn, cls) { const b = el('button', 'btn ' + (cls || ''), html, parent); b.onclick = (e) => { e.stopPropagation(); Sound.init(); Sound.click(); fn(e); }; return b; },
  toast(msg, ms) { const t = this.toastEl; t.innerHTML = msg; t.style.opacity = 1; clearTimeout(this._tt); this._tt = setTimeout(() => t.style.opacity = 0, ms || 2200); },
  modal(html, cls) { const o = el('div', 'ov', null, this.root); const d = el('div', 'dlg ' + (cls || ''), html, o); o.onclick = (e) => { if (e.target === o && !o.sticky) o.remove(); }; return { o, d, close: () => o.remove() }; },
  confirm(title, msg, ok, fn, danger) {
    const m = this.modal(`<h2>${title}</h2><p>${msg}</p><div class="acts"></div>`);
    const a = m.d.querySelector('.acts');
    this.btn(a, 'Cancelar', () => m.close()); this.btn(a, ok, () => { m.close(); fn(); }, danger ? 'red' : 'on');
  },
  prompt(title, val, fn) {
    const m = this.modal(`<h2>${title}</h2><div class="f"><input type="text" maxlength="28"></div><div class="acts"></div>`);
    const i = m.d.querySelector('input'); i.value = val || ''; setTimeout(() => i.focus(), 50);
    const a = m.d.querySelector('.acts'); this.btn(a, 'Cancelar', () => m.close()); this.btn(a, 'Aceptar', () => { m.close(); fn(i.value.trim()); }, 'on');
    i.onkeydown = (e) => { if (e.key === 'Enter') { m.close(); fn(i.value.trim()); } };
  },
  /* ---------- menú principal ---------- */
  showMenu() {
    this.hud.style.display = 'none'; this.closeInsp(); this.closeDrawer();
    const m = this.menuEl; m.style.display = 'flex'; m.innerHTML = '';
    el('h1', null, 'MEGA DISCO', m); el('div', 'sub', 'CONSTRUYE TU MACRODISCOTECA', m);
    const c = el('div', 'col', null, m);
    const L = Saves.list();
    if (L.length) this.btn(c, '▶ Continuar', () => App.loadSlot(L[0].id), 'on');
    this.btn(c, '✨ Nueva discoteca', () => this.newGame(), L.length ? '' : 'on');
    this.btn(c, '📂 Partidas (' + L.length + ')', () => this.loadMenu());
    this.btn(c, '⚙️ Ajustes', () => this.settings());
    this.btn(c, '❓ Cómo se juega', () => this.help());
    const v = el('div', null, 'v' + (window.Android && Android.gameVersion ? Android.gameVersion() : '1'), m); v.style.cssText = 'position:absolute;bottom:8px;right:12px;color:#fff;opacity:.4;font-size:11px';
  },
  hideMenu() { this.menuEl.style.display = 'none'; this.hud.style.display = 'block'; this.refreshTop(); },
  newGame() {
    const m = this.modal(`<h2>✨ Nueva discoteca</h2><div class="f"><label>Nombre de la discoteca</label><input type="text" maxlength="24" value="MI MEGA DISCO"></div>
      <div class="f"><label>Tamaño de la parcela</label><div class="opts" id="sz"></div></div><div class="f"><label>Empezar con</label><div class="opts" id="tp"></div></div><div class="acts"></div>`);
    let size = 'grande', tpl = 'vacia';
    const sz = m.d.querySelector('#sz'), tp = m.d.querySelector('#tp');
    const opt = (parent, items, cur, set) => { parent.innerHTML = ''; for (const [k, b, s] of items) { const o = el('div', 'opt' + (k === cur ? ' s' : ''), `<b>${b}</b><small>${s}</small>`, parent); o.onclick = () => { set(k); opt(parent, items, k, set); }; } };
    const SZ = [['mediana', 'Mediana', '60 × 46 m'], ['grande', 'Grande', '90 × 70 m'], ['mega', 'Mega', '130 × 100 m']];
    opt(sz, SZ, size, k => size = k);
    opt(tp, [['vacia', '🧱 Parcela vacía', 'Empieza de cero'], ...TEMPLATES.map(t => [t.id, t.icon + ' ' + t.name, t.desc])], tpl, k => tpl = k);
    const a = m.d.querySelector('.acts'); this.btn(a, 'Cancelar', () => m.close());
    this.btn(a, '¡A construir!', () => {
      const name = m.d.querySelector('input').value.trim() || 'MEGA DISCO'; m.close();
      const dims = { mediana: [60, 46], grande: [90, 70], mega: [130, 100] }[size];
      let data;
      if (tpl === 'vacia') data = Club.blank(name, dims[0], dims[1]);
      else { const T = TEMPLATES.find(t => t.id === tpl); data = T.make(name); }
      App.startGame(data, Saves.newSlot());
    }, 'on');
  },
  loadMenu() {
    const m = this.modal('<h2>📂 Partidas guardadas</h2><div class="slots"></div><div class="acts"></div>');
    const g = m.d.querySelector('.slots');
    const draw = () => {
      g.innerHTML = ''; const L = Saves.list();
      if (!L.length) el('p', null, 'Aún no tienes partidas guardadas.', g);
      for (const s of L) {
        const c = el('div', 'slot', (s.thumb ? `<img src="${s.thumb}">` : '<div class="ph">🪩</div>') + `<div class="in"><div class="nm">${esc(s.name)}</div><div class="mt">${new Date(s.date).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })} · ${s.areas} salas · ${s.items} objetos · ⭐ ${s.score}</div><div class="bs"></div></div>`, g);
        const bs = c.querySelector('.bs');
        this.btn(bs, '▶ Jugar', () => { m.close(); App.loadSlot(s.id); }, 'sm on');
        this.btn(bs, '⧉', () => { const d = Saves.load(s.id); if (d) { d.name = d.name + ' (copia)'; const id = Saves.newSlot(); Store.set('slot_' + id, d); const L2 = Saves.list(); L2.unshift(Object.assign({}, s, { id, name: d.name, date: Date.now() })); Store.set('slots', L2); draw(); } }, 'sm');
        this.btn(bs, '🗑', () => this.confirm('Borrar partida', `¿Borrar «${esc(s.name)}»? Irá a la papelera y podrás recuperarla durante 30 días.`, 'Borrar', () => { Saves.remove(s.id); draw(); if (!App.playing) this.showMenu(); }, true), 'sm red');
      }
    };
    draw();
    const a = m.d.querySelector('.acts');
    this.btn(a, '♻️ Papelera (' + Saves.trash().length + ')', () => { m.close(); this.trashMenu(); });
    this.btn(a, 'Cerrar', () => m.close());
  },
  trashMenu() {
    const m = this.modal('<h2>♻️ Papelera</h2><p style="opacity:.75;margin:0 0 8px">Las partidas borradas se guardan aquí 30 días.</p><div class="slots"></div><div class="acts"></div>');
    const g = m.d.querySelector('.slots');
    const draw = () => {
      g.innerHTML = ''; const T = Saves.trash();
      if (!T.length) el('p', null, 'La papelera está vacía.', g);
      for (const s of T) {
        const c = el('div', 'slot', (s.thumb ? `<img src="${s.thumb}">` : '<div class="ph">🪩</div>') + `<div class="in"><div class="nm">${esc(s.name)}</div><div class="mt">Borrada el ${new Date(s.del).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</div><div class="bs"></div></div>`, g);
        const bs = c.querySelector('.bs');
        this.btn(bs, '↩ Recuperar', () => { if (Saves.restore(s.id)) this.toast('Partida «' + s.name + '» recuperada'); draw(); }, 'sm on');
        this.btn(bs, '✕', () => this.confirm('Borrar para siempre', `¿Borrar definitivamente «${esc(s.name)}»?`, 'Borrar', () => { Saves.purge(s.id); draw(); }, true), 'sm red');
      }
    };
    draw();
    const a = m.d.querySelector('.acts'); this.btn(a, '📂 Partidas', () => { m.close(); this.loadMenu(); }); this.btn(a, 'Cerrar', () => m.close());
  },
  settings() {
    const m = this.modal('<h2>⚙️ Ajustes</h2><div class="bd"></div><div class="acts"></div>');
    const bd = m.d.querySelector('.bd'), old = Settings.quality, oldK = Settings.pbr + Settings.clouds;
    const P = [
      { k: 'quality', n: 'Calidad gráfica', t: 'sel', o: [['baja', 'Baja (más rápido)'], ['media', 'Media'], ['alta', 'Alta'], ['ultra', 'Ultra (máxima)']] },
      { k: 'music', n: 'Volumen música', t: 'range', min: 0, max: 1, step: 0.05 },
      { k: 'sfx', n: 'Volumen efectos', t: 'range', min: 0, max: 1, step: 0.05 },
      { k: 'gi', n: 'Iluminación global (el color de las luces rebota)', t: 'sel', o: [['si', 'Sí'], ['no', 'No']] },
      { k: 'pbr', n: 'Relieve en suelos y paredes (normal maps)', t: 'sel', o: [['si', 'Sí'], ['no', 'No']] },
      { k: 'clouds', n: 'Nubes volumétricas (calidad alta y ultra)', t: 'sel', o: [['si', 'Sí'], ['no', 'No']] },
      { k: 'flares', n: 'Destellos de los focos (cuando apuntan a la cámara)', t: 'sel', o: [['si', 'Sí, suaves'], ['no', 'No']] },
      { k: 'crowd', n: 'Cantidad de público', t: 'range', min: 0.2, max: 1, step: 0.1 },
      { k: 'vibra', n: 'Vibración', t: 'sel', o: [[true, 'Sí'], [false, 'No']] },
      { k: 'fps', n: 'Mostrar FPS', t: 'sel', o: [[false, 'No'], [true, 'Sí']] }
    ];
    this.form(bd, Settings, P, (k) => { saveSettings(); Sound.applyVolumes(); this.fpsEl.style.display = Settings.fps ? 'block' : 'none'; if (k === 'crowd' && Club.data) Club.dirtyPeople = true; });
    const a = m.d.querySelector('.acts');
    this.btn(a, 'Listo', () => { m.close(); if (Settings.quality !== old || Settings.pbr + Settings.clouds !== oldK) this.confirm('Aplicar cambios gráficos', 'Hay que reiniciar el juego para aplicar los cambios gráficos (se guarda tu partida).', 'Reiniciar', () => { App.autosave(true); window.Android ? Android.reload() : location.reload(); }); }, 'on');
  },
  help() {
    const m = this.modal(`<h2>❓ Cómo se juega</h2><ul class="help">
      <li><b>Mover la cámara:</b> arrastra con un dedo. <b>Zoom y girar:</b> pellizca y gira con dos dedos. Arrastra dos dedos hacia arriba/abajo para inclinar.</li>
      <li><b>Crear salas:</b> pulsa <b>🏛️ Salas</b>, elige «Sala cubierta» o «Aire libre» y <b>arrastra</b> sobre el suelo. Toca una sala para cambiar música, suelo, paredes, altura, paleta de luces y público.</li>
      <li><b>Colocar cosas:</b> elige una categoría abajo, toca un objeto y <b>toca el suelo</b> donde lo quieras (puedes poner varios seguidos). ⟳ gira.</li>
      <li><b>Editar:</b> toca cualquier objeto para cambiar colores, movimientos, efectos… Arrástralo para moverlo. «Aplicar a todos» copia los ajustes a los iguales de la sala.</li>
      <li><b>▶ FIESTA:</b> enciende la música: una sesión de DJ continua, cada tema distinto y mezclado con el siguiente (toca el recuadro de la música para pasar de tema; cada sala tiene su estilo), el público baila y los efectos se disparan solos con la música. <b>DROP</b> lanza la subida y la explosión final con pirotecnia, CO2, confeti y láseres.</li>
      <li><b>🎥 Cámara:</b> libre, cine (vuelos automáticos) o cliente (pasea por dentro con el joystick).</li>
      <li><b>☰ Menú:</b> guarda, carga y gestiona varias partidas. Se autoguarda cada 2 minutos.</li></ul><div class="acts"></div>`);
    this.btn(m.d.querySelector('.acts'), '¡Entendido!', () => m.close(), 'on');
  },
  // inventario: lista de todo lo instalado, para editar, ir, duplicar o borrar de un vistazo
  inventory() {
    const st = this.invState = this.invState || { q: '', cat: '', area: '', sel: new Set() };
    st.sel = new Set([...st.sel].filter(id => Club.data.items.some(q => q.id === id)));
    const m = this.modal(`<h2>📋 Todo lo instalado</h2>
      <input class="inv-q" placeholder="🔎 Buscar (nombre, tipo…)" style="width:100%;box-sizing:border-box;padding:9px 12px;border-radius:12px;border:1px solid var(--ln);background:rgba(255,255,255,.06);color:inherit;font-size:15px;margin-bottom:8px">
      <div class="inv-cats" style="display:flex;gap:6px;overflow-x:auto;padding-bottom:6px"></div>
      <div class="inv-areas" style="display:flex;gap:6px;overflow-x:auto;padding-bottom:6px"></div>
      <div class="inv-bar" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0 6px"></div>
      <div class="inv-list" style="max-height:52vh;overflow-y:auto;display:flex;flex-direction:column;gap:5px"></div>
      <div class="acts"></div>`, 'wide');
    const D = m.d, list = D.querySelector('.inv-list'), q = D.querySelector('.inv-q'), bar = D.querySelector('.inv-bar');
    q.value = st.q; q.oninput = () => { st.q = q.value; draw(); };
    const chip = (parent, label, on, fn) => { const b = this.btn(parent, label, fn, 'sm' + (on ? ' on' : '')); b.style.whiteSpace = 'nowrap'; return b; };
    const areaName = it => { const a = Club.areaAt(it.x, it.z); return a ? a.name : 'Exterior'; };
    const filtered = () => {
      const t = st.q.trim().toLowerCase();
      return Club.data.items.filter(it => { const d = ITEMS[it.type]; if (!d) return false;
        if (st.cat && d.cat !== st.cat) return false;
        if (st.area && areaName(it) !== st.area) return false;
        return !t || (d.name + ' ' + it.type + ' ' + (it.p && (it.p.tema || it.p.txt || '')) + ' ' + areaName(it)).toLowerCase().includes(t); });
    };
    const draw = () => {
      // filtros
      const cats = D.querySelector('.inv-cats'); cats.innerHTML = '';
      const cnt = {}; for (const it of Club.data.items) { const d = ITEMS[it.type]; if (d) cnt[d.cat] = (cnt[d.cat] || 0) + 1; }
      chip(cats, `Todo (${Club.data.items.length})`, !st.cat, () => { st.cat = ''; draw(); });
      for (const [k, n, e] of CATS) if (cnt[k]) chip(cats, `${e} ${n} (${cnt[k]})`, st.cat === k, () => { st.cat = st.cat === k ? '' : k; draw(); });
      const ars = D.querySelector('.inv-areas'); ars.innerHTML = '';
      const names = [...new Set(Club.data.items.map(areaName))];
      if (names.length > 1) { chip(ars, '🏛️ Todas las salas', !st.area, () => { st.area = ''; draw(); }); for (const n of names) chip(ars, n, st.area === n, () => { st.area = st.area === n ? '' : n; draw(); }); }
      // lista
      const L = filtered(); list.innerHTML = '';
      if (!L.length) el('p', null, Club.data.items.length ? 'Nada coincide con el filtro.' : 'Todavía no has instalado nada.', list).style.opacity = 0.7;
      // agrupar iguales seguidos por tipo
      L.sort((a, b) => (ITEMS[a.type].cat + ITEMS[a.type].name).localeCompare(ITEMS[b.type].cat + ITEMS[b.type].name) || a.id - b.id);
      let lastT = null, n = 0;
      for (const it of L) {
        const d = ITEMS[it.type]; if (d.name !== lastT) { n = 0; lastT = d.name; } n++;
        const extra = it.p && it.p.tema && it.p.tema !== 'ninguna' ? ' · ' + ((TEMAS.find(t => t[0] === it.p.tema) || [0, it.p.tema])[1]) : it.p && it.p.txt ? ' · «' + esc(String(it.p.txt).slice(0, 18)) + '»' : '';
        const row = el('div', 'inv-row', `<label style="display:flex;align-items:center;gap:8px;flex:1;min-width:0;cursor:pointer"><input type="checkbox" ${st.sel.has(it.id) ? 'checked' : ''} style="width:20px;height:20px"><span style="font-size:22px">${d.icon}</span><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(d.name)} ${n}</b><span style="opacity:.65;font-size:12px"> · ${esc(areaName(it))}${extra}${it.p && it.p.montaje === 'truss' ? ' · en truss' : ''}</span></span></label><span class="bs" style="display:flex;gap:4px;flex-shrink:0"></span>`, list);
        row.style.cssText = 'display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:12px;background:rgba(255,255,255,.05)';
        row.querySelector('input').onchange = e => { if (e.target.checked) st.sel.add(it.id); else st.sel.delete(it.id); drawBar(); };
        const bs = row.querySelector('.bs');
        this.btn(bs, '⚙️', () => { m.close(); Cam.focusOn(it.x, it.z, Math.max(14, (it._w || 4) * 1.6)); App.select(it); }, 'sm').title = 'Editar';
        this.btn(bs, '📍', () => { m.close(); Cam.focusOn(it.x, it.z, Math.max(14, (it._w || 4) * 1.6)); App.select(it); UI.closeInsp && UI.closeInsp(); }, 'sm').title = 'Ir';
        this.btn(bs, '⧉', () => { App.pushUndo(); const c = JSON.parse(JSON.stringify(it.p || {})); delete c.truss; Club.addItem(it.type, it.x + 1.5, it.z + 1.5, it.rot || 0, c); this.refreshTop(); this.toast('Duplicado: ' + d.name); draw(); }, 'sm').title = 'Duplicar';
        this.btn(bs, '🗑', () => { if (App.sel === it) App.deselect(); Club.removeItem(it); st.sel.delete(it.id); this.refreshTop(); this.toast('Borrado: ' + d.name + ' (↶ para deshacer)'); draw(); }, 'sm red').title = 'Borrar';
      }
      drawBar();
    };
    const drawBar = () => {
      bar.innerHTML = ''; const L = filtered(), ns = st.sel.size;
      el('span', null, `${L.length} elemento${L.length === 1 ? '' : 's'}${ns ? ` · <b>${ns} marcado${ns === 1 ? '' : 's'}</b>` : ''}`, bar).style.cssText = 'opacity:.8;font-size:13px;margin-right:auto';
      this.btn(bar, '☑ Marcar todos', () => { for (const it of L) st.sel.add(it.id); draw(); }, 'sm');
      if (ns) {
        this.btn(bar, '☐ Ninguno', () => { st.sel.clear(); draw(); }, 'sm');
        this.btn(bar, `🗑 Borrar ${ns}`, () => this.confirm('Borrar marcados', `¿Borrar ${ns} elemento${ns === 1 ? '' : 's'}? Puedes deshacerlo con ↶.`, 'Borrar', () => {
          App.pushUndo(); App._noUndo = true;
          for (const id of [...st.sel]) { const it = Club.data.items.find(q => q.id === id); if (it) { if (App.sel === it) App.deselect(); Club.removeItem(it); } }
          App._noUndo = false; st.sel.clear(); this.refreshTop(); this.toast('Borrados (↶ para deshacer)'); draw();
        }, true), 'sm red');
      }
    };
    draw();
    const a = D.querySelector('.acts'); this.btn(a, 'Cerrar', () => m.close());
  },
  // monta de golpe una producción completa en la sala elegida (se puede deshacer con ↶)
  productions() {
    const areas = Club.data.areas; if (!areas.length) return this.toast('Primero crea una sala');
    let a = App.selArea || Club.areaAt(Cam.target.x, Cam.target.z) || areas.find(q => q.type === 'interior') || areas[0];
    const m = this.modal(`<h2>🎬 Producciones de un toque</h2><p style="opacity:.8;margin:0 0 6px">Se monta en el centro de la sala. Luego puedes tocar cada cosa para cambiarla, y ↶ lo deshace todo de una vez.</p>
      <div class="pr-areas" style="display:flex;gap:6px;overflow-x:auto;padding-bottom:6px"></div><div class="pr-list" style="display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow-y:auto"></div><div class="acts"></div>`, 'wide');
    const D = m.d, ar = D.querySelector('.pr-areas'), list = D.querySelector('.pr-list');
    const drawAreas = () => { ar.innerHTML = ''; for (const q of areas) this.btn(ar, (q.type === 'interior' ? '🏠 ' : '🌴 ') + esc(q.name || 'Sala'), () => { a = q; drawAreas(); }, 'sm' + (q === a ? ' on' : '')).style.whiteSpace = 'nowrap'; };
    drawAreas();
    for (const P of PRODUCCIONES) {
      const b = this.btn(list, `<b>${P.icon} ${P.name}</b><br><span style="opacity:.75;font-size:13px">${P.desc}</span>`, () => {
        m.close(); App.pushUndo(); App._noUndo = true; let n = 0;
        const cx = a.x + a.w / 2, cz = a.z + a.d / 2, S = Math.min(a.w, a.d);
        const add = (type, x, z, rot, p) => { if (!ITEMS[type]) return; x = clamp(x, a.x + 0.8, a.x + a.w - 0.8); z = clamp(z, a.z + 0.8, a.z + a.d - 0.8); try { Club.addItem(type, Math.round(x * 2) / 2, Math.round(z * 2) / 2, (rot || 0) * DEG, p); n++; } catch (e) { console.warn(e); } };
        try { P.make(a, add, cx, cz, S); } finally { App._noUndo = false; }
        this.toast('🎬 ' + P.name + ' montada en ' + esc(a.name || 'la sala') + ' (' + n + ' elementos)');
        if (!Show.party) Show.setParty(true); this.refreshTop && this.refreshTop();
      });
      b.style.textAlign = 'left'; b.style.padding = '10px 12px';
    }
    this.btn(D.querySelector('.acts'), 'Cerrar', () => m.close());
  },
  // modelos 3D hechos en Blender: importar .glb, colocar y borrar
  models() {
    const m = this.modal(`<h2>🧊 Modelos 3D propios</h2><p style="opacity:.8;margin:0 0 8px">Haz tu modelo en Blender y expórtalo en <b>Archivo → Exportar → glTF 2.0</b>, formato <b>glTF Binario (.glb)</b>, sin compresión Draco. Lleva sus materiales, texturas y normal maps.</p>
      <div class="ml" style="display:flex;flex-direction:column;gap:6px;max-height:45vh;overflow-y:auto"></div><div class="acts"></div>`, 'wide');
    const list = m.d.querySelector('.ml');
    const place = (k) => { const x = Math.round(Cam.target.x * 2) / 2, z = Math.round(Cam.target.z * 2) / 2; App.pushUndo(); Club.addItem('modelo3d', x, z, 0, { mod: k }); m.close(); this.toast('🧊 Modelo colocado donde mira la cámara. Tócalo para cambiar su tamaño.'); };
    const draw = () => {
      list.innerHTML = ''; const L = Models.idx();
      if (!L.length) el('div', null, '<span style="opacity:.7">Todavía no has importado ninguno.</span>', list);
      for (const q of L) {
        const r = el('div', null, `<b>${esc(q.n)}</b> <span style="opacity:.7;font-size:12px">${q.kb} KB · ${Math.round((q.tris || 0) / 1000)}k triángulos${q.tris > 150000 ? ' · ⚠️ muy pesado para el móvil' : ''}</span>`, list);
        r.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap';
        this.btn(r, '📍 Colocar', () => place(q.k), 'sm on');
        this.btn(r, '🗑', () => this.confirm('Borrar modelo', '¿Borrar «' + esc(q.n) + '» del móvil? Las copias colocadas se quedarán como un cubo.', 'Borrar', async () => { await Models.del(q.k); draw(); }, true), 'sm');
      }
    };
    draw();
    const inp = el('input', null, null, m.d); inp.type = 'file'; inp.accept = '.glb,.gltf,model/gltf-binary,application/octet-stream,*/*'; inp.style.display = 'none';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      if (!/\.(glb|gltf)$/i.test(f.name || '')) { this.toast('Elige un archivo .glb'); return; }
      this.toast('Importando ' + esc(f.name) + '…');
      try { const r = await Models.add(f); draw(); this.toast('✅ ' + esc(r.name) + ' importado (' + Math.round(r.tris / 1000) + 'k triángulos)'); }
      catch (e) { this.toast('❌ No se pudo leer: ' + esc(e.message || String(e))); }
      inp.value = '';
    };
    const a = m.d.querySelector('.acts');
    this.btn(a, '➕ Importar .glb', () => inp.click(), 'on'); this.btn(a, 'Cerrar', () => m.close());
  },
  gameMenu() {
    const m = this.modal('<h2>☰ Menú</h2><div class="opts" style="flex-direction:column"></div>');
    const c = m.d.querySelector('.opts');
    const it = (t, fn, cls) => this.btn(c, t, () => { m.close(); fn(); }, cls);
    it('💾 Guardar', () => App.save(), 'on');
    it('📄 Guardar como copia nueva', () => { App.slot = Saves.newSlot(); App.save(); });
    it('📂 Cargar partida', () => this.loadMenu());
    it('📋 Todo lo instalado (inventario)', () => this.inventory());
    it('🎬 Producciones de luces de un toque', () => this.productions());
    it('🧊 Modelos 3D propios (Blender .glb)', () => this.models());
    it('✏️ Cambiar nombre del club', () => this.renameClub());
    it('📐 Ampliar parcela', () => this.resizeLot());
    it('⚙️ Ajustes', () => this.settings());
    it('❓ Cómo se juega', () => this.help());
    it('🏠 Salir al menú principal', () => { App.autosave(true); App.toMenu(); });
  },
  resizeLot() {
    const L = Club.data.lot; const m = this.modal('<h2>📐 Tamaño de la parcela</h2><div class="opts"></div>');
    const c = m.d.querySelector('.opts');
    for (const [w, d, n] of [[60, 46, 'Mediana'], [90, 70, 'Grande'], [130, 100, 'Mega'], [170, 130, 'Gigante']]) {
      const ok = w >= L.w && d >= L.d;
      const o = el('div', 'opt' + (w === L.w ? ' s' : ''), `<b>${n}</b><small>${w} × ${d} m${ok ? '' : ' (más pequeña que la actual)'}</small>`, c);
      o.onclick = () => { if (!ok) return this.toast('Solo se puede ampliar'); m.close(); Club.data.lot = { w, d }; World.buildLot(w, d); App.buildGrid(); this.toast('Parcela ampliada a ' + w + ' × ' + d + ' m'); };
    }
  },
  renameClub() { this.prompt('Nombre de la discoteca', Club.data.name, (v) => { if (!v) return; Club.data.name = v; clubNameTex(); for (const it of Club.data.items) if (it.type === 'sign') Club.rebuildItem(it); this.refreshTop(); }); },
  photoMode(on) {
    this.hud.style.display = on ? 'none' : 'block';
    if (on) { App.deselect(); App.cancelTool(); this.toast('📷 Modo foto · toca la pantalla para volver', 2500); const back = () => { window.removeEventListener('pointerup', back, true); setTimeout(() => this.photoMode(false), 50); }; setTimeout(() => window.addEventListener('pointerup', back, true), 300); }
    else this.refreshTop();
  },
  refreshTop() {
    if (!Club.data) return;
    this.nameEl.textContent = Club.data.name;
    const s = Club.stats(); this.statsEl.innerHTML = `👥 <b>${s.people}</b> · 💡 ${(s.c.luces || 0) + (s.c.laser || 0)} · ⭐ <b>${s.score}</b>`;
    this.partyBtn.innerHTML = Show.party ? '🎉 EN FIESTA' : '▶ FIESTA'; this.partyBtn.classList.toggle('on', Show.party);
    this.fxEl.style.display = Show.party && App.mode === 'select' && !this.inspOpen ? 'flex' : 'none';
    this.camBtn.innerHTML = { libre: '🎥', cine: '🎬', cliente: '🚶' }[Cam.mode];
    this.timeBtn.innerHTML = { noche: '🌙', atardecer: '🌅', dia: '☀️' }[Club.data.time];
    this.joy.style.display = Cam.mode === 'cliente' ? 'block' : 'none';
  },
  updateNow(area, sec) {
    const st = area ? STYLES[area.style] : STYLES[Club.data.ext.style];
    const nm = area ? area.name : 'Exterior';
    const s = esc(nm) + ' · <b>' + st.name + '</b> ' + st.bpm + ' BPM';
    if (s !== this._now) { this._now = s; this.nowEl.innerHTML = '🎵 ' + s; }
    const SN = { intro: 'Intro', groove: 'Groove', break: 'Parón', build: '⬆ SUBIDA', drop: '💥 DROP' };
    const tn = Sound.ok && Sound.trackName && Show.party && (!area || area.style === Sound.style) ? ' · 🎧 ' + esc(Sound.trackName) + (Sound.mixing ? ' <span style="opacity:.7">(mezclando)</span>' : '') : '';
    const t = Show.party ? (SN[sec] || '') + tn : 'Música apagada · pulsa ▶ FIESTA';
    if (t !== this._sec) { this._sec = t; this.secEl.innerHTML = t; }
  },
  /* ---------- catálogo ---------- */
  openCat(k) {
    if (this.curCat === k && this.drawer.style.display === 'block') { this.closeDrawer(); return; }
    this.closeInsp(); App.cancelTool();
    this.curCat = k; for (const c in this.catBtns) this.catBtns[c].classList.toggle('on', c === k);
    const r = this.drawerRow; r.innerHTML = '';
    if (k === 'area') {
      const card = (e, n, fn) => { const c = el('div', 'card', `<div class="e">${e}</div>${n}`, r); c.onclick = () => { Sound.click(); fn(c); }; return c; };
      card('🏛️', 'Sala 20 × 15 m', () => App.quickArea(20, 15, 'interior'));
      card('🏟️', 'Sala grande 32 × 24 m', () => App.quickArea(32, 24, 'interior'));
      card('🏭', 'Nave 48 × 32 m', () => App.quickArea(48, 32, 'interior'));
      card('🌴', 'Terraza 20 × 15 m', () => App.quickArea(20, 15, 'exterior'));
      card('✏️', 'Dibujar sala a mano', (c) => { this.selCard(c); App.startArea('interior'); });
      card('✏️🌴', 'Dibujar terraza a mano', (c) => { this.selCard(c); App.startArea('exterior'); });
      card('🌐', 'Ajustes del exterior', () => this.inspectExterior());
      for (const a of Club.data.areas) card(a.type === 'interior' ? '🎵' : '🌙', esc(a.name), () => { this.closeDrawer(); App.selectArea(a); });
    } else {
      for (const id in ITEMS) {
        const d = ITEMS[id]; if (d.cat !== k || d.hidden) continue;
        const c = el('div', 'card', `<div class="e">${d.icon}</div>${d.name}`, r);
        c.onclick = () => { Sound.click(); this.selCard(c); App.startPlace(id); };
      }
    }
    this.drawer.style.display = 'block';
  },
  selCard(c) { for (const x of this.drawerRow.children) x.classList.toggle('sel', x === c); },
  closeDrawer() { this.drawer.style.display = 'none'; this.curCat = null; for (const c in this.catBtns) this.catBtns[c].classList.remove('on'); },
  showBar(text, btns) {
    this.bar.style.display = 'flex'; this.barText.innerHTML = text; this.barBtns.innerHTML = '';
    for (const [t, fn, cls] of btns) this.btn(this.barBtns, t, fn, 'sm ' + (cls || ''));
  },
  hideBar() { this.bar.style.display = 'none'; },
  /* ---------- inspector ---------- */
  // panel de sincronización: manda sobre todas las luces, barras LED, coronas y estructuras a la vez
  syncPanel() {
    const D = Club.data; D.sync = D.sync || {}; const SY = D.sync;
    SY.est = D.trussScene || '';
    const P = [
      { k: 'pat', n: 'Movimiento de todos los focos', t: 'sel', o: [['', 'Cada foco con el suyo'], ['auto', 'Automático con la música'], ['barrido', 'Barrido'], ['circulo', 'Círculos'], ['abanico', 'Abanico'], ['cruz', 'Cruzados'], ['ola', 'Ola'], ['publico', 'Al público'], ['cielo', 'Al cielo'], ['aleatorio', 'Aleatorio']], d: '' },
      { k: 'mov', n: 'Sincronización entre aparatos', t: 'sel', o: [['libre', 'Cada uno a su ritmo'], ['unisono', 'Todos a la vez (unísono)'], ['espejo', 'En espejo'], ['cadena', 'En cadena por la sala (ola de lado a lado)']], d: 'libre' },
      { k: 'col', n: 'Color de toda la producción', t: 'sel', o: [['libre', 'Cada aparato el suyo'], ['sala', 'Todos con la paleta de la sala, a la vez'], ['cadena', 'Paleta en cadena por la sala'], ['uno', 'Un solo color'], ['dos', 'Dos colores alternos al ritmo'], ['arcoiris', 'Arcoíris sincronizado']], d: 'libre' },
      { k: 'c1', n: 'Color 1', t: 'color', d: '#00e5ff', show: o => o.col === 'uno' || o.col === 'dos' },
      { k: 'c2', n: 'Color 2', t: 'color', d: '#ff1fd1', show: o => o.col === 'dos' },
      { k: 'fx', n: 'Efecto de intensidad para todos', t: 'sel', o: [['', 'Cada uno el suyo'], ['auto', 'Automático con la música'], ['ninguno', 'Encendidos'], ['pulso', 'Pulso al ritmo'], ['chase', 'Persecución'], ['estrobo', 'Estrobo'], ['respira', 'Respira']], d: '' },
      { k: 'flash', n: 'Golpe de luz con el bombo', t: 'sel', o: [['no', 'No'], ['drop', 'Solo en los drops'], ['siempre', 'Siempre']], d: 'no' },
      { k: 'vel', n: 'Velocidad general', t: 'range', min: 0.25, max: 3, step: 0.05, d: 1 },
      { k: 'dim', n: 'Brillo general', t: 'range', min: 0.1, max: 1.5, step: 0.05, d: 1 },
      { k: 'est', n: 'Estructuras colgadas y coronas', t: 'sel', o: TRUSS_SCENES.map(x => [x[0] || '', x[1]]), d: '' }
    ];
    const m = this.modal('<h2>🎛️ Sincronizar la producción</h2><p style="opacity:.75;margin:0 0 8px">Estos ajustes mandan sobre todas las luces, láseres de cabeza, barras LED, coronas y estructuras a la vez. Déjalos en «cada uno» para que cada aparato use su propia configuración.</p><div class="sf"></div><div class="row" style="margin-top:10px"></div>');
    const upd = () => { const any = Object.keys(SY).some(k => k !== 'est' && SY[k] && !['libre', 'no', ''].includes(SY[k]) && !(k === 'vel' && SY[k] === 1) && !(k === 'dim' && SY[k] === 1)) || !!D.trussScene; this.syBtn.classList.toggle('on', any); this.tbBtn.classList.toggle('on', !!D.trussScene); };
    this.form(m.d.querySelector('.sf'), SY, P, (k, v) => { if (k === 'est') D.trussScene = v || null; upd(); });
    const row = m.d.querySelector('.row');
    this.btn(row, '↺ Cada uno a su aire', () => { for (const k of Object.keys(SY)) delete SY[k]; D.trussScene = null; upd(); m.close(); this.toast('Sincronización quitada: cada aparato con su configuración'); }, 'sm');
    this.btn(row, '✓ Listo', () => m.close(), 'on');
    upd();
  },
  form(parent, obj, params, onChange) {
    const redraw = () => {
      parent.innerHTML = '';
      for (const p of params) {
        if (p.show && !p.show(obj)) continue;
        const f = el('div', 'f', `<label><span>${p.n}</span><span class="v"></span></label>`, parent);
        const vEl = f.querySelector('.v');
        const set = (v, rd) => { obj[p.k] = v; onChange(p.k, v); if (rd) redraw(); };
        const cur = obj[p.k] != null ? obj[p.k] : p.d;
        if (p.t === 'sel') {
          const PO = typeof p.o === 'function' ? p.o() : p.o; const s = el('select', null, PO.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join(''), f);
          s.value = String(cur);
          s.onchange = () => { const raw = s.value, o = PO.find(q => String(q[0]) === raw); set(o ? o[0] : raw, params.some(q => q.show)); };
        } else if (p.t === 'range') {
          const i = el('input', null, null, f); i.type = 'range'; i.min = p.min; i.max = p.max; i.step = p.step; i.value = cur;
          const fmtV = v => (p.k === 'h' && +v === 0) ? 'auto' : (p.step < 1 ? fmt(+v, p.step < 0.1 ? 2 : 1) : v) + (p.k === 'aforo' ? ' %' : ['h', 'sw', 'sh', 'el', 'len', 'size', 'alto', 'pw', 'pd', 'ancho'].includes(p.k) ? ' m' : ['pan', 'tilt', 'ang'].includes(p.k) ? '°' : '');
          vEl.textContent = fmtV(cur);
          i.oninput = () => { vEl.textContent = fmtV(i.value); set(+i.value); };
        } else if (p.t === 'color') {
          const w = el('div', 'sw', null, f);
          for (const c of SWATCHES) { const s = el('i', c.toLowerCase() === String(cur).toLowerCase() ? 's' : '', null, w); s.style.background = c; s.onclick = () => { for (const x of w.children) x.classList && x.classList.remove('s'); s.classList.add('s'); set(c); }; }
          const ci = el('input', null, null, w); ci.type = 'color'; ci.value = cur; ci.oninput = () => set(ci.value);
        } else if (p.t === 'text') {
          const i = el('input', null, null, f); i.type = 'text'; i.maxLength = 24; i.value = cur || ''; i.onchange = () => set(i.value);
        }
      }
    };
    redraw();
  },
  openInsp(title, icon, build, foot) {
    this.closeDrawer();
    const s = this.insp; s.innerHTML = ''; s.style.display = 'flex'; this.inspOpen = true;
    const hd = el('div', 'hd', `<span class="e">${icon}</span><span>${title}</span>`, s);
    this.btn(hd, '✕', () => { App.deselect(); }, 'sm x');
    const bd = el('div', 'bd', null, s); build(bd);
    if (foot) { const ft = el('div', 'ft', null, s); foot(ft); }
    this.refreshTop();
  },
  closeInsp() { this.insp.style.display = 'none'; this.inspOpen = false; this.refreshTop(); },
  inspectItem(it) {
    const d = ITEMS[it.type];
    let tmr = 0; const prev = JSON.parse(JSON.stringify(it.p));
    this.openInsp(d.name, d.icon, (bd) => {
      if (d.desc) el('p', null, d.desc, bd).style.cssText = 'color:var(--mu);margin:0 0 6px;font-size:12px;line-height:1.35';
      if (!d.params.length) el('p', null, 'Este objeto no tiene ajustes.', bd).style.color = 'var(--mu)';
      let pushed = false;
      const plist = (!d.hang && Club.overLevel(it.x, it.z, it)) ? [{ k: 'piso', n: '🏢 Planta', t: 'sel', o: [['abajo', '⬇ Abajo, debajo de la entreplanta'], ['arriba', '⬆ Arriba, encima de la entreplanta']], d: 'abajo' }, ...d.params] : d.params;
      this.form(el('div', null, null, bd), it.p, plist, (k) => {
        if (!pushed) { pushed = true; const v = it.p[k]; it.p[k] = prev[k]; App.pushUndo(); it.p[k] = v; }
        const live = LIVE_KEYS.has(k) || (k === 'color' && !COLOR_REBUILD.has(it.type)) || (k === 'color' && ['par', 'mh_beam'].includes(it.type));
        if (live && !(k === 'color' && COLOR_REBUILD.has(it.type))) return;
        clearTimeout(tmr); tmr = setTimeout(() => { Club.rebuildItem(it); App.markSel(); }, 220);
      });
    }, (ft) => {
      if (d.test) this.btn(ft, '▶ Probar', () => { it._test = d.test; }, 'sm cy');
      this.btn(ft, '✥ Mover', () => { App.startMove(it); }, 'sm');
      this.btn(ft, '⟳', () => { App.pushUndo(); it.rot = ((it.rot || 0) + Math.PI / 4) % TAU; Club.rebuildItem(it); App.markSel(); }, 'sm');
      this.btn(ft, '⧉ Duplicar', () => { const [w] = Club.footprint(it); const n = Club.addItem(it.type, it.x + Math.max(1, w) * Math.cos(it.rot || 0), it.z - Math.max(1, w) * Math.sin(it.rot || 0), it.rot, JSON.parse(JSON.stringify(it.p))); App.select(n); }, 'sm');
      this.btn(ft, '⇉ A todos', () => { App.pushUndo(); const a = Club.areaAt(it.x, it.z); let n = 0; for (const q of Club.data.items) if (q !== it && q.type === it.type && Club.areaAt(q.x, q.z) === a) { q.p = JSON.parse(JSON.stringify(it.p)); Club.rebuildItem(q); n++; } this.toast(n ? `Ajustes copiados a ${n} ${d.name.toLowerCase()}${n > 1 ? 's' : ''}` : 'No hay más iguales en esta sala'); }, 'sm');
      this.btn(ft, '🗑', () => { Club.removeItem(it); App.deselect(); this.refreshTop(); }, 'sm red');
    });
  },
  inspectArea(a) {
    let tmr = 0, pushed = false; const prev = JSON.parse(JSON.stringify(a));
    this.openInsp(a.name, a.type === 'interior' ? '🏛️' : '🌴', (bd) => {
      el('p', null, `${a.w} × ${a.d} m · ${a.w * a.d} m² · aforo máx. ${Math.round(a.w * a.d * 2.8)}`, bd).style.cssText = 'color:var(--mu);margin:0 0 4px;font-size:12px';
      this.form(el('div', null, null, bd), a, AREA_PARAMS, (k) => {
        if (!pushed) { pushed = true; const cur = Object.assign({}, a); Object.assign(a, prev); App.pushUndo(); Object.assign(a, cur); }
        if (['style', 'pal', 'haze'].includes(k)) { if (k === 'style') this.toast('🎵 ' + STYLES[a.style].name); return; }
        if (k === 'type') { if (a.type === 'exterior' && ['madera', 'marmol', 'moqueta', 'led', 'cristal'].includes(a.floor)) a.floor = 'tarima'; }
        clearTimeout(tmr); tmr = setTimeout(() => { Club.updateArea(a); App.markSel(); this.inspHeader(a.name); }, 250);
      });
    }, (ft) => {
      this.btn(ft, '↔ Redimensionar', () => App.startArea(a.type, a), 'sm');
      this.btn(ft, '🗑 Borrar sala', () => this.confirm('Borrar sala', `¿Borrar «${esc(a.name)}»? Los objetos que hay dentro se quedan en su sitio.`, 'Borrar', () => { Club.removeArea(a); App.deselect(); }, true), 'sm red');
    });
  },
  inspHeader(t) { const s = this.insp.querySelector('.hd span:nth-child(2)'); if (s) s.textContent = t; },
  inspectExterior() {
    const E = Club.data.ext;
    this.openInsp('Exterior y ambiente', '🌐', (bd) => {
      el('p', null, 'Música y luces de lo que pongas fuera de las salas. También el momento del día.', bd).style.color = 'var(--mu)';
      this.form(el('div', null, null, bd), E, [{ k: 'style', n: 'Música exterior', t: 'sel', o: STYLE_OPTS }, { k: 'pal', n: 'Paleta de luces', t: 'sel', o: PAL_OPTS }], () => { });
      const t = { time: Club.data.time };
      this.form(el('div', null, null, bd), t, [{ k: 'time', n: 'Momento del día', t: 'sel', o: [['noche', 'Noche'], ['atardecer', 'Atardecer'], ['dia', 'Día']] }], (k, v) => { Club.data.time = v; World.setTime(v); this.refreshTop(); });
    });
  }
};
