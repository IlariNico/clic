/* Escritorio simulado: ventanas, barra de tareas, inicio, explorador y operaciones con archivos.
   El mouse, el teclado y los paneles están en os-input.js; los programas, en apps.js */
(function () {
  const I = window.Icons, ext = FS.ext, base = FS.base, norm = FS.norm;
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const APPS = {
    explorer: { n: 'Explorador de archivos', kw: 'carpetas archivos' }, browser: { n: 'Navegador', kw: 'internet web chrome edge' }, notepad: { n: 'Bloc de notas', kw: 'texto escribir notas' },
    calc: { n: 'Calculadora', kw: 'cuentas sumar' }, settings: { n: 'Configuración', kw: 'ajustes fondo wifi volumen' }, snip: { n: 'Recortes', kw: 'captura pantalla' }, taskmgr: { n: 'Administrador de tareas', kw: 'cerrar programa' },
    photo: { n: 'Fotos', hide: true }, player: { n: 'Reproductor', hide: true }, doc: { n: 'Visor de documentos', hide: true }, game: { n: 'Juego pesado', hide: true }
  };
  const SIZE = { explorer: [690, 430], notepad: [520, 360], photo: [520, 400], player: [440, 330], doc: [470, 450], browser: [760, 500], settings: [700, 460], taskmgr: [560, 380], calc: [280, 400], game: [520, 360] };
  const Apps = window.Apps = {};

  class OS {
    constructor(root) {
      this.root = root; this.ls = []; this.active = false; this.fast = false;
      root.className = 'os'; root.tabIndex = -1;
      root.innerHTML = '<div class="desk fv" data-v="desk" data-drop="desk"></div><div class="wins"></div><div class="snapprev" hidden></div><div class="marq" hidden></div><div class="taskbar"></div><div class="flys"></div><div class="toasts"></div><div class="menus"></div><div class="layers"></div><div class="full" hidden></div>';
      const q = s => root.querySelector(s);
      Object.assign(this, { deskEl: q('.desk'), winsEl: q('.wins'), tb: q('.taskbar'), flys: q('.flys'), toastsEl: q('.toasts'), menusEl: q('.menus'), layers: q('.layers'), full: q('.full'), prev: q('.snapprev'), marq: q('.marq') });
      this.bindInput();
      this.load({ fs: new FS() });
      setInterval(() => { const c = root.querySelector('.tclock'); if (c) c.innerHTML = this.clock(); }, 20000);
    }
    on(f) { this.ls.push(f); }
    emit(a) { this.ls.forEach(f => f(a)); }
    after(ms, f) { const g = this.gen; setTimeout(() => { if (g === this.gen) f(); }, this.fast ? 4 : ms); }

    /* ---------- estado ---------- */
    load(o) {
      this.gen = (this.gen || 0) + 1;
      this.fs = o.fs; this.wins = []; this.zc = 10; this.wid = 1; this.focus = null; this.av = 'desk'; this.undoS = []; this.clip = null; this.hist = []; this.ren = null; this.cancelDrag(); this.mode = 'on'; this.at = null; this.lastC = null; this.endSnip();
      this.set = Object.assign({ wall: 0, wimg: null, vol: 60, mute: false, bri: 100, wifi: true, bt: true, plane: false, dark: false, ext: false, night: false, upd: 'pend', apps: ['Barra de ofertas', 'Juego pesado', 'Navegador'], pins: ['explorer', 'browser'] }, o.set);
      this.dv = { id: 'desk', cwd: 'desk', sel: [], view: 'icons', sort: { k: 'none' }, q: '' };
      this.mail = o.mail ? JSON.parse(JSON.stringify(o.mail)) : null;
      this.winsEl.innerHTML = this.layers.innerHTML = this.toastsEl.innerHTML = ''; this.closeMenus(); this.fly = null; this.flys.innerHTML = ''; this.full.hidden = true; this.full.innerHTML = '';
      this.render();
      (o.open || []).forEach(x => this.open(x[0], x[1] || {}, x[2]));
    }
    save() {
      return JSON.stringify({ fs: this.fs.snap(), set: this.set, clip: this.clip, hist: this.hist, mail: this.mail, desk: this.dv, focus: this.focus, av: this.av, zc: this.zc, wid: this.wid, undo: this.undoS.slice(-4), wins: this.wins.map(({ id, app, s, x, y, w, h, z, min, max, snap, hs }) => ({ id, app, s, x, y, w, h, z, min, max, snap, hs: hs && hs.slice(-8) })) });
    }
    restore(str) {
      const d = JSON.parse(str); this.load({ fs: new FS() }); this.fs.unsnap(d.fs);
      Object.assign(this, { set: d.set, clip: d.clip, hist: d.hist, mail: d.mail, dv: d.desk, focus: d.focus, av: d.av, zc: d.zc, wid: d.wid, undoS: d.undo });
      d.wins.forEach(w => { this.wins.push(w); this.mount(w); }); this.render(); this.focusEl();
    }
    get W() { return this.root.clientWidth; }
    get H() { return this.root.clientHeight - 48; }
    clock() { const d = new Date(); return `<span>${d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })}</span><span>${d.toLocaleDateString('es-AR')}</span>`; }

    /* ---------- vistas de archivos ---------- */
    view(id) { if (id === 'desk') return this.dv; const w = this.wins.find(w => w.id === id); return w && w.app === 'explorer' ? w.s : null; }
    get cv() { return this.view(this.av) || this.dv; }
    items(v) {
      const f = this.fs; let L;
      if (v.q) {
        const q = norm(v.q); const rx = q.includes('*') ? new RegExp('^' + q.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$') : null;
        L = f.all(v.cwd).filter(x => !x.sys && !f.inZip(x.parent) && (rx ? rx.test(norm(x.name)) : norm(x.name).includes(q)));
      } else L = f.kids(v.cwd);
      if (v.id === 'desk') return [f.get('bin'), ...L];
      if (v.cwd === 'pc') return L;
      const s = v.sort || { k: 'name' }; const sg = s.desc ? -1 : 1;
      const key = { date: x => x.date, type: x => norm(f.type(x)), size: x => f.size(x.id) }[s.k] || (x => norm(x.name));
      return L.sort((a, b) => (b.dir - a.dir) || (key(a) < key(b) ? -sg : key(a) > key(b) ? sg : norm(a.name) < norm(b.name) ? -1 : 1));
    }
    dname(x) { if (x.dir || x.app || x.lnk || this.set.ext || !FS.TYPES[ext(x.name)]) return x.name; return base(x.name); }
    icon(x) {
      if (x.id === 'bin') return this.fs.kids('bin').length ? I.binFull : I.bin;
      if (x.id === 'pc') return I.pc; if (x.id === 'D') return I.usb; if (x.drive) return I.drive;
      if (x.lnk) { const t = this.fs.get(x.lnk); return (t ? this.icon(t) : I.file) + '<i class="lk">↗</i>'; }
      if (x.app) return I[x.app] + '<i class="lk">↗</i>';
      if (FS.PLACES.some(p => p[0] === x.id)) return I[x.id];
      if (x.dir) return this.fs.kids(x.id).length ? I.folderFull : I.folder;
      const e = ext(x.name); if ((e === 'jpg' || e === 'png') && x.k) return `<span class="thumb">${scene(x.k)}</span>`;
      return I[e === 'png' ? 'jpg' : FS.TYPES[e] ? e : 'file'];
    }
    itemHtml(x, v) {
      const ren = this.ren && this.ren.v === v.id && this.ren.id === x.id; const cut = this.clip && this.clip.op === 'cut' && this.clip.ids.includes(x.id);
      const n = this.dname(x); const drop = (x.dir && !x.lnk) ? ` data-drop="${x.id}"` : '';
      const nm = ren ? `<input class="rin" value="${esc(n)}" aria-label="Nombre" spellcheck="false">` : `<span class="in">${esc(n)}</span>`;
      const at = `class="it${v.sel.includes(x.id) ? ' sel' : ''}${cut ? ' cut' : ''}" data-id="${x.id}" data-name="${esc(x.name)}"${drop}`;
      if (v.view === 'details' && v.id !== 'desk') return `<div ${at}><span class="ii">${this.icon(x)}</span><span class="c1">${nm}${v.q ? `<small>${esc(this.fs.path(x.parent))}</small>` : ''}</span><span class="c2">${x.drive ? '' : FS.fmtDate(x.date)}</span><span class="c3">${this.fs.type(x)}</span><span class="c4">${x.dir ? '' : FS.fmtSize(this.fs.size(x.id))}</span></div>`;
      const dr = x.drive ? `<span class="dbar"><i style="width:${this.used(x) / x.total * 100}%"></i></span><small>${FS.fmtSize(x.total - this.used(x))} libres de ${FS.fmtSize(x.total)}</small>` : '';
      return `<div ${at}><span class="ii">${this.icon(x)}</span>${nm}${dr}${v.q ? `<small>en ${esc(this.fs.get(x.parent).name)}</small>` : ''}</div>`;
    }
    used(x) { return x.used + this.fs.all(x.id).filter(k => !this.fs.isZip(k.parent)).reduce((s, k) => s + (k.dir ? 0 : this.fs.size(k.id)), 0); }

    /* ---------- dibujar ---------- */
    render() {
      const f = this.fs, R = this.root;
      R.style.setProperty('--bri', this.set.bri / 100); R.dataset.wall = this.set.wall; R.classList.toggle('dark', !!this.set.dark); R.classList.toggle('night', !!this.set.night);
      const ok = v => { v.sel = v.sel.filter(id => f.get(id) && (v.q || f.get(id).parent === v.cwd || (id === 'bin' && v.id === 'desk'))); };
      ok(this.dv);
      this.deskEl.innerHTML = (this.set.wimg ? `<div class="wimg">${scene(this.set.wimg)}</div>` : '') + this.items(this.dv).map(x => this.itemHtml(x, this.dv)).join('');
      this.wins.forEach(w => {
        if (w.app === 'explorer') {
          const v = w.s; if (!f.get(v.cwd) || (f.root(v.cwd) === 'D' && !f.plugged) || (v.cwd !== 'bin' && f.root(v.cwd) === 'bin')) { v.cwd = 'pc'; v.q = ''; v.back = []; v.fwd = []; }
          v.back = v.back.filter(i => f.get(i)); v.fwd = v.fwd.filter(i => f.get(i)); ok(v);
        }
        if (w.s.file && !f.get(w.s.file)) w.s.file = null;
        this.drawWin(w);
      });
      this.renderBar(); this.layout();
      if (this.ren) { const i = R.querySelector('.rin'); if (i) { i.focus({ preventScroll: true }); i.select(); i.scrollIntoView({ block: 'nearest' }); } }
    }
    layout() {
      const W = this.W, H = this.H;
      this.wins.forEach(w => {
        let g = [w.x, w.y, w.w, w.h];
        if (w.max) g = [0, 0, W, H]; else if (w.snap === 'left') g = [0, 0, W / 2, H]; else if (w.snap === 'right') g = [W / 2, 0, W / 2, H];
        Object.assign(w.el.style, { left: g[0] + 'px', top: g[1] + 'px', width: g[2] + 'px', height: g[3] + 'px', zIndex: w.z });
        w.el.hidden = !!w.min; w.el.classList.toggle('max', !!w.max); w.el.classList.toggle('snapd', !!w.snap); w.el.classList.toggle('foc', this.focus === w.id);
        const b = w.el.querySelector('[data-c=max]'); const tt = w.max ? 'Restaurar' : 'Maximizar'; if (b.title === tt && b.firstChild) return; b.title = tt; b.setAttribute('aria-label', tt); b.innerHTML = w.max ? '<svg viewBox="0 0 12 12"><path d="M3 3V1h8v8H9M1 3h8v8H1z"/></svg>' : '<svg viewBox="0 0 12 12"><path d="M1 1h10v10H1z"/></svg>';
      });
    }
    relayout() { this.wins.forEach(w => { w.w = Math.min(w.w, this.W - 8); w.h = Math.min(w.h, this.H - 8); w.x = clamp(w.x, 0, Math.max(0, this.W - w.w)); w.y = clamp(w.y, 0, Math.max(0, this.H - w.h)); }); this.layout(); }
    title(w) {
      if (w.app === 'explorer') return this.fs.get(w.s.cwd).name;
      if (w.app === 'notepad') return (w.s.dirty ? '*' : '') + (w.s.file ? this.dname(this.fs.get(w.s.file)) : 'Sin título') + ' - Bloc de notas';
      if (w.s.file) return this.dname(this.fs.get(w.s.file)) + ' - ' + APPS[w.app].n;
      if (w.app === 'game') return 'Juego pesado (No responde)';
      return APPS[w.app].n;
    }
    drawWin(w) {
      const t = this.title(w); w.el.querySelector('.tt').textContent = t; w.el.setAttribute('aria-label', t);
      w.el.querySelector('.tbar .ti').innerHTML = w.app === 'explorer' ? this.icon(this.fs.get(w.s.cwd)) : I[w.app];
      const b = w.el.querySelector('.wbody');
      if (w.app === 'explorer') {
        const ae = document.activeElement; const keep = ae && b.contains(ae) && ae.matches('.xq') ? ae.selectionStart : null; const fv = b.querySelector('.fv'); const st = fv ? fv.scrollTop : 0;
        b.innerHTML = this.xpHtml(w); if (keep !== null) { const q = b.querySelector('.xq'); q.focus({ preventScroll: true }); q.setSelectionRange(keep, keep); }
        b.querySelector('.fv').scrollTop = st;
      } else if (Apps[w.app]) Apps[w.app](this, w, b);
    }
    xpHtml(w) {
      const v = w.s, f = this.fs, c = f.get(v.cwd); const L = this.items(v); const inbin = v.cwd === 'bin', zip = f.inZip(v.cwd), pc = v.cwd === 'pc'; const n = v.sel.length; const can = !inbin && !zip && !pc;
      const b = (cmd, ic, t, on = true, lbl = '') => `<button data-c="${cmd}" title="${t}" aria-label="${t}"${on ? '' : ' disabled'}>${I[ic]}${lbl ? `<span>${lbl}</span>` : ''}</button>`;
      const ch = f.chain(v.cwd); const hi = ch.findIndex(x => x.id === 'home'); const cr = ch.slice(hi >= 0 && hi < ch.length - 1 ? hi + 1 : 0);
      const side = (id, n2, sub) => `<button class="sd${v.cwd === id ? ' on' : ''}${sub ? ' sub' : ''}" data-c="nav:${id}" data-drop="${id}" data-side="${id}">${this.icon(f.get(id))}<span>${n2}</span></button>`;
      return `<div class="xp"><div class="xnav">${b('back', 'back', 'Atrás', v.back.length)}${b('fwd', 'fwd', 'Adelante', v.fwd.length)}${b('up', 'up', 'Subir un nivel', !!c.parent)}
        <div class="crumb" data-c="addr" title="Barra de direcciones">${v.addr ? `<input class="addr" value="${esc(f.path(v.cwd))}" aria-label="Ruta" spellcheck="false">` : `<span class="cic">${this.icon(c)}</span>${cr.map(x => `<button data-c="nav:${x.id}" data-drop="${x.id}">${esc(x.name)}</button>`).join('<i>›</i>')}`}</div>
        <label class="xs">${I.search}<input class="xq" placeholder="Buscar en ${esc(c.name)}" value="${esc(v.q || '')}" aria-label="Buscar en esta carpeta" spellcheck="false"></label></div>
        <div class="xcmd">${b('m:new', 'plus', 'Nuevo', can, 'Nuevo')}<i></i>${b('cut', 'cut', 'Cortar', n && can)}${b('copy', 'copy', 'Copiar', n && !inbin && !pc)}${b('paste', 'paste', 'Pegar', can && this.clip && this.clip.ids)}${b('ren', 'ren', 'Cambiar nombre', n === 1 && can)}${b('del', 'del', 'Eliminar', n && !zip && !pc)}<i></i>${b('m:sort', 'sort', 'Ordenar', true, 'Ordenar')}${b('m:view', 'view', 'Ver', true, 'Ver')}
        ${zip ? '<i></i>' + b('unzip', 'zipi', 'Extraer todo', true, 'Extraer todo') : ''}${inbin ? '<i></i>' + b('empty', 'del', 'Vaciar papelera de reciclaje', L.length, 'Vaciar papelera') + b('restoreSel', 'restore', 'Restaurar los elementos seleccionados', n, 'Restaurar') : ''}</div>
        <div class="xbody"><div class="xside">${FS.PLACES.map(p => side(p[0], p[1])).join('')}<hr>${side('pc', 'Este equipo')}${side('C', 'Disco local (C:)', 1)}${f.plugged ? side('D', 'PENDRIVE (D:)', 1) : ''}${side('bin', 'Papelera')}</div>
        <div class="fv ${v.view}${pc ? ' pc' : ''}" data-v="${w.id}"${can ? ` data-drop="${v.cwd}"` : ''}>${v.view === 'details' ? `<div class="dh">${[['name', 'Nombre', 'c1'], ['date', 'Fecha de modificación', 'c2'], ['type', 'Tipo', 'c3'], ['size', 'Tamaño', 'c4']].map(h => `<button class="${h[2]}" data-c="sortk:${h[0]}">${h[1]}${v.sort.k === h[0] ? (v.sort.desc ? ' ˅' : ' ˄') : ''}</button>`).join('')}</div>` : ''}${L.map(x => this.itemHtml(x, v)).join('') || `<p class="none">${v.q ? 'No se encontró nada con ese nombre acá.' : inbin ? 'La papelera está vacía.' : 'Esta carpeta está vacía.'}</p>`}</div></div>
        <div class="xstat"><span class="st">${this.statText(v, L)}</span><span class="sp"></span>${f.root(v.cwd) === 'D' ? `<button data-c="eject" title="Expulsar" class="ej">${I.eject}<span>Expulsar</span></button>` : ''}<button data-c="vw:details" class="${v.view === 'details' ? 'on' : ''}" title="Detalles" aria-label="Detalles">${I.view}</button><button data-c="vw:icons" class="${v.view === 'icons' ? 'on' : ''}" title="Íconos grandes" aria-label="Íconos grandes"><svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></button></div></div>`;
    }
    statText(v, L) {
      L = L || this.items(v); const n = v.sel.length; const sz = v.sel.filter(i => !this.fs.get(i).dir).reduce((s, i) => s + this.fs.size(i), 0);
      return `${L.length} elemento${L.length === 1 ? '' : 's'}${n ? ` · ${n} seleccionado${n === 1 ? '' : 's'}${sz ? ' ' + FS.fmtSize(sz) : ''}` : ''}`;
    }
    paintSel(v) {
      const w = v.id === 'desk' ? null : this.wins.find(x => x.id === v.id); const el = w ? w.el.querySelector('.fv') : this.deskEl;
      el.querySelectorAll('.it').forEach(i => i.classList.toggle('sel', v.sel.includes(i.dataset.id)));
      if (w) { const tmp = document.createElement('div'); tmp.innerHTML = this.xpHtml(w); w.el.querySelector('.xcmd').replaceWith(tmp.querySelector('.xcmd')); w.el.querySelector('.st').textContent = this.statText(v); }
    }
    renderBar() {
      const ids = [...this.set.pins]; this.wins.forEach(w => { if (!ids.includes(w.app)) ids.push(w.app); });
      const s = this.set;
      this.tb.innerHTML = `<div class="tbc"><button data-c="start" class="tbb${this.fly === 'start' ? ' on' : ''}" title="Inicio" aria-label="Inicio">${I.start}</button><button data-c="search" class="tbs" title="Buscar">${I.search}<span>Buscar</span></button>${ids.map(a => {
        const ws = this.wins.filter(w => w.app === a); const on = ws.some(w => w.id === this.focus && !w.min);
        return `<button class="tbb${ws.length ? ' run' : ''}${on ? ' on' : ''}" data-c="app:${a}" data-app="${a}" title="${APPS[a].n}" aria-label="${APPS[a].n}">${I[a]}</button>`;
      }).join('')}</div>
        <div class="tbr">${this.fs.plugged ? `<button data-c="usb" class="tusb" title="Quitar hardware de forma segura" aria-label="Quitar hardware de forma segura">${I.eject}</button>` : ''}<button data-c="qs" class="tqs${this.fly === 'qs' ? ' on' : ''}" title="Red, sonido y batería" aria-label="Red, sonido y batería">${s.wifi && !s.plane ? I.wifi : I.wifiOff}${s.mute || !s.vol ? I.mute : I.vol}${I.bat}</button><button data-c="cal" class="tclock" title="Fecha y hora">${this.clock()}</button></div>`;
    }

    /* ---------- ventanas ---------- */
    open(app, s = {}, geo = {}) {
      if (app === 'snip') { this.snip(); return null; }
      const [w0, h0] = SIZE[app]; const W = this.W || 900, H = this.H || 600; const k = this.wins.length % 5;
      const w = Math.min(geo.w || w0, W - 12), h = Math.min(geo.h || h0, H - 10);
      const o = { id: 'w' + (this.wid++), app, s: {}, w, h, x: clamp(geo.x ?? (W < 620 ? 4 : Math.max(104, (W - w) / 2 - 20)) + k * 26, 0, W - w), y: clamp(geo.y ?? 18 + k * 26, 0, H - h), z: 0, min: false, max: !!geo.max, snap: geo.snap || null };
      const D = {
        explorer: () => ({ id: o.id, cwd: 'pc', sel: [], view: 'icons', sort: { k: 'name' }, q: '', back: [], fwd: [] }), notepad: () => ({ file: null, text: s.file ? this.plain(this.fs.get(s.file)) : '', dirty: false }),
        browser: () => ({ tabs: [{ h: ['inicio'], i: 0 }], cur: 0, dls: [], fav: ['buscador.red'] }), settings: () => ({ page: 'sistema' }), calc: () => ({ d: '0' }), photo: () => ({ file: null, zoom: 1, rot: 0 }), player: () => ({ file: null, play: true })
      };
      o.s = Object.assign(D[app] ? D[app]() : {}, s);
      this.wins.push(o); this.mount(o); this.drawWin(o); this.focusWin(o, true); this.renderBar(); this.layout(); this.focusEl();
      this.emit({ type: 'win', op: 'open', app, id: o.id }); return o;
    }
    plain(x) { return x.c !== undefined ? x.c : ext(x.name) === 'txt' ? '' : 'ÿØÿà JFIF  H H  ÿÛ C ¶§ÐÆ¤ºŸ‡™ ¿½×÷ƒ\n(Esto no es un texto: lo abriste con el programa equivocado.)'; }
    mount(w) {
      const el = document.createElement('section'); el.className = 'win ' + w.app; el.dataset.win = w.id; el.dataset.app = w.app; el.setAttribute('role', 'dialog');
      el.innerHTML = `<header class="tbar"><span class="ti"></span><span class="tt"></span><button data-c="min" title="Minimizar" aria-label="Minimizar"><svg viewBox="0 0 12 12"><path d="M1 6h10"/></svg></button><button data-c="max" title="" aria-label="Maximizar"></button><button data-c="close" class="cls" title="Cerrar" aria-label="Cerrar"><svg viewBox="0 0 12 12"><path d="M1 1l10 10M11 1 1 11"/></svg></button></header><div class="wbody"></div>${['e', 's', 'w', 'se'].map(d => `<i class="rz rz-${d}" data-rz="${d}"></i>`).join('')}`;
      w.el = el; this.winsEl.appendChild(el);
    }
    winOf(t) { const el = t && t.closest && t.closest('.win'); return el ? this.wins.find(w => w.id === el.dataset.win) : null; }
    get top() { return this.wins.filter(w => !w.min).sort((a, b) => b.z - a.z)[0] || null; }
    get fw() { return this.wins.find(w => w.id === this.focus) || null; }
    focusWin(w, silent) {
      const ch = this.focus !== w.id || w.min; w.min = false; w.z = ++this.zc; this.focus = w.id;
      if (w.app === 'explorer') this.av = w.id; else if (!this.view(this.av)) this.av = 'desk';
      if (ch) { this.renderBar(); this.layout(); if (!silent) this.emit({ type: 'win', op: 'focus', app: w.app, id: w.id }); } else w.el.style.zIndex = w.z;
    }
    focusEl() {
      if (this.layers.lastElementChild) return; if (this.fly === 'start') { this.flys.querySelector('.sq').focus({ preventScroll: true }); return; } const w = this.fw; const ta = w && w.app === 'notepad' && w.el.querySelector('textarea');
      (ta || this.root).focus({ preventScroll: true });
    }
    unfocus() { const t = this.top; this.focus = t ? t.id : null; this.av = t && t.app === 'explorer' ? t.id : 'desk'; }
    minimize(w) { w.min = true; this.unfocus(); this.renderBar(); this.layout(); this.focusEl(); this.emit({ type: 'win', op: 'min', app: w.app, id: w.id }); }
    toggleMax(w) { if (w.snap) { w.snap = null; w.max = true; } else w.max = !w.max; this.layout(); this.emit({ type: 'win', op: w.max ? 'max' : 'restore', app: w.app, id: w.id }); }
    snap(w, side) { w.max = side === 'max'; w.snap = side === 'max' ? null : side; this.layout(); this.emit({ type: 'win', op: side === 'max' ? 'max' : 'snap', side, app: w.app, id: w.id }); }
    close(w, force) {
      if (!force && w.app === 'notepad' && w.s.dirty) { this.askSave(w); return; }
      if (!force && w.app === 'game') { this.toast('El programa no responde y no se puede cerrar así.'); this.emit({ type: 'hung' }); return; }
      w.el.remove(); this.wins = this.wins.filter(x => x !== w); this.unfocus(); this.renderBar(); this.layout(); this.focusEl(); this.emit({ type: 'win', op: 'close', app: w.app, id: w.id, force });
    }
    appBtn(a) {
      const ws = this.wins.filter(w => w.app === a);
      if (!ws.length) { this.launch(a); return; }
      if (ws.length === 1) { const w = ws[0]; if (w.min || this.focus !== w.id) { this.focusWin(w); this.focusEl(); } else this.minimize(w); return; }
      this.setFly('wins', `<div class="fly fwins">${ws.map(w => `<button data-c="pick:${w.id}">${I[a]}<span>${esc(this.title(w))}</span></button>`).join('')}</div>`, a);
    }
    launch(a) { this.closeFly(); return this.open(a, a === 'explorer' ? { cwd: 'docs' } : {}); }

    /* ---------- abrir archivos ---------- */
    openNode(id, v) {
      const x = this.fs.get(id); if (!x) return;
      if (x.lnk) { if (this.fs.get(x.lnk)) { this.emit({ type: 'lnk', id }); this.openNode(x.lnk); } else this.toast('El archivo al que apunta este acceso directo ya no está.'); return; }
      if (x.app) { this.launch(x.app); this.emit({ type: 'open', id, name: x.name }); return; }
      if (id !== 'bin' && this.fs.root(id) === 'bin') { this.toast('Para usar este archivo, primero restauralo.'); this.emit({ type: 'binopen' }); return; }
      if (x.dir || this.fs.isZip(id)) {
        if (v && v.id !== 'desk') this.nav(v, id); else this.open('explorer', { cwd: id });
        this.emit({ type: 'open', id, name: x.name }); return;
      }
      const T = FS.TYPES[ext(x.name)];
      if (!T) { this.emit({ type: 'unknown', id }); this.openWith(id); return; }
      if (T.app === 'exe') { this.smart(x); this.emit({ type: 'exe', id, name: x.name }); return; }
      this.open(T.app, { file: id }); this.emit({ type: 'open', id, name: x.name, app: T.app });
    }
    openWith(id) {
      const x = this.fs.get(id); this.dlg({ t: '¿Cómo querés abrir este archivo?', h: `<p>${esc(x.name)}</p><div class="ow">${['notepad', 'photo', 'doc', 'player'].map(a => `<button data-d="${a}">${I[a]}<span>${APPS[a].n}</span></button>`).join('')}</div>`, b: [['', 'Cancelar']], f: a => { if (!a) return; this.open(a, { file: id }); this.emit({ type: 'open', id, name: x.name, app: a, with: true }); } });
    }
    smart(x) {
      this.dlg({ cls: 'smart', t: 'Se protegió tu PC', h: `<p>Se evitó que se abriera una aplicación desconocida. Abrirla puede poner en riesgo tu compu.</p><p><b>Aplicación:</b> ${esc(x.name)}<br><b>Editor:</b> desconocido</p>`, b: [['no', 'No ejecutar', 1], ['si', 'Ejecutar de todas formas']], f: r => this.emit({ type: 'smart', run: r === 'si', id: x.id }) });
    }
    nav(v, id, how) {
      if (v.id === 'desk') { this.open('explorer', { cwd: id }); this.emit({ type: 'nav', id, how: 'go' }); return; }
      if (id === v.cwd && !v.q) { v.addr = false; this.render(); return; }
      if (how === 'back') v.fwd.push(v.cwd); else { v.back.push(v.cwd); if (how !== 'fwd') v.fwd = []; }
      v.cwd = id; v.sel = []; v.q = ''; v.addr = false; this.ren = null; this.render(); this.emit({ type: 'nav', id, how: how || 'go' });
    }

    /* ---------- operaciones con archivos ---------- */
    pushUndo() { this.undoS.push(this.fs.snap()); if (this.undoS.length > 30) this.undoS.shift(); }
    undo() { if (!this.undoS.length) { this.toast('No hay nada para deshacer.'); return; } const pl = this.fs.plugged; this.fs.unsnap(this.undoS.pop()); this.fs.plugged = pl; this.ren = null; this.render(); this.emit({ type: 'undo' }); }
    can(v) { return v.cwd !== 'pc' && v.cwd !== 'bin' && !this.fs.inZip(v.cwd); }
    newItem(kind) {
      const v = this.cv; if (!this.can(v)) { this.toast('Acá no se pueden crear cosas. Entrá a una carpeta.'); return; }
      this.pushUndo(); const n = this.fs.uniq(v.cwd, kind === 'dir' ? 'Nueva carpeta' : 'Nuevo documento de texto.txt'); const id = this.fs.add(v.cwd, n, kind === 'dir' ? { dir: true } : { c: '', size: 0 });
      v.sel = [id]; v.q = ''; this.ren = { v: v.id, id, isNew: true }; this.render(); this.emit({ type: 'create', kind, id });
    }
    startRen() {
      const v = this.cv; const x = v.sel.length === 1 && this.fs.get(v.sel[0]); if (!x) { this.toast('Primero elegí un solo archivo o carpeta.'); return; }
      if (x.sys || v.cwd === 'bin' || this.fs.inZip(x.parent)) { this.toast('A este elemento no se le puede cambiar el nombre.'); return; }
      this.ren = { v: v.id, id: x.id }; this.render(); const i = this.root.querySelector('.rin'); if (i && this.set.ext && !x.dir) i.setSelectionRange(0, base(x.name).length); this.emit({ type: 'renstart', id: x.id });
    }
    commitRen() {
      const r = this.ren; if (!r) return true; const i = this.root.querySelector('.rin'); const x = this.fs.get(r.id); if (!i || !x) { this.ren = null; return true; }
      let n = i.value.trim(); if (!n) { this.ren = null; this.render(); return true; }
      if (this.fs.bad(n)) { this.toast('El nombre no puede tener estos símbolos: \\ / : * ? " < > |'); this.emit({ type: 'badname', name: n }); i.focus(); return false; }
      if (!x.dir && !x.app && !this.set.ext && FS.TYPES[ext(x.name)]) n += '.' + ext(x.name);
      if (n === x.name) { this.ren = null; this.render(); this.emit({ type: 'rename', id: x.id, name: n, same: true }); return true; }
      const dup = this.fs.child(x.parent, n);
      if (dup && dup.id !== x.id) { this.ren = null; this.render(); this.emit({ type: 'dup', name: n }); this.dlg({ t: 'Ya existe ese nombre', h: `<p>En esta ubicación ya hay algo que se llama <b>${esc(n)}</b>. Elegí otro nombre.</p>`, b: [['ok', 'Aceptar', 1]] }); return true; }
      const go = () => { this.pushUndo(); const old = x.name; x.name = n; this.ren = null; this.render(); this.emit({ type: 'rename', id: x.id, name: n, old }); };
      if (!x.dir && !x.app && ext(n) !== ext(x.name)) {
        this.ren = null; this.render(); this.emit({ type: 'extwarn', name: n });
        this.dlg({ t: 'Cambiar nombre', h: '<p>Si cambiás la extensión, puede que el archivo deje de funcionar.</p><p>¿Seguro que querés cambiarla?</p>', b: [['si', 'Sí'], ['no', 'No', 1]], f: a => { if (a === 'si') go(); else this.emit({ type: 'extkeep' }); } }); return true;
      }
      go(); return true;
    }
    doCopy(op) {
      const v = this.cv; const ids = v.sel.filter(i => !this.fs.get(i).sys); if (!ids.length) { this.toast('Primero seleccioná qué querés ' + (op === 'cut' ? 'cortar' : 'copiar') + '.'); return; }
      if (v.cwd === 'bin') { this.toast('Primero restaurá el archivo.'); return; }
      this.clip = { op, ids }; this.render(); this.emit({ type: op, ids });
    }
    doPaste(to) {
      const dest = to || this.cv.cwd; const c = this.clip;
      if (!c || !c.ids) { this.toast('No hay archivos copiados. Primero seleccioná algo y copialo.'); this.emit({ type: 'emptypaste' }); return; }
      if (dest === 'pc' || dest === 'bin' || this.fs.inZip(dest)) { this.toast('Acá no se puede pegar.'); return; }
      const ids = c.ids.filter(i => this.fs.get(i)); if (!ids.length) { this.toast('Lo que habías copiado ya no está.'); return; }
      this.transfer(ids, dest, c.op === 'cut' ? 'move' : 'copy', 'paste', () => { if (c.op === 'cut') this.clip = null; });
    }
    transfer(ids, dest, op, via, after) {
      if (ids.some(i => this.fs.get(i).dir && this.fs.inside(dest, i))) { this.toast('No se puede poner una carpeta adentro de sí misma.'); return; }
      const cf = this.fs.conflicts(ids, dest);
      const go = mode => {
        this.pushUndo(); const out = this.fs[op](ids, dest, mode); if (after) after();
        this.wins.filter(w => w.app === 'explorer' && w.s.cwd === dest).forEach(w => { w.s.sel = out.slice(); }); if (dest === 'desk') this.dv.sel = out.slice();
        this.render(); this.emit({ type: op, ids: out, dest, via, mode });
      };
      if (!cf.length) { go('both'); return; }
      this.emit({ type: 'conflict', ids: cf });
      this.dlg({ t: 'Reemplazar u omitir archivos', h: `<p>En <b>${esc(this.fs.get(dest).name)}</b> ya hay ${cf.length === 1 ? `un archivo llamado <b>${esc(this.fs.get(cf[0]).name)}</b>` : cf.length + ' archivos con el mismo nombre'}.</p><div class="opts"><button data-d="replace"><b>Reemplazar</b><span>El nuevo pisa al que ya estaba</span></button><button data-d="skip"><b>Omitir</b><span>Queda el que ya estaba</span></button><button data-d="both"><b>Conservar los dos</b><span>El nuevo se guarda con un (2)</span></button></div>`, f: m => { if (m) go(m); } });
    }
    doDel(perm) {
      const v = this.cv; const ids = v.sel.filter(i => !this.fs.get(i).sys); if (!ids.length) { this.toast(v.sel.length ? 'Esto es del sistema: no se puede eliminar.' : 'Primero seleccioná qué querés eliminar.'); return; }
      if (this.fs.inZip(v.cwd)) return;
      const isBin = v.cwd === 'bin', usb = this.fs.root(ids[0]) === 'D';
      if (perm || isBin || usb) {
        this.emit({ type: 'permask' });
        this.dlg({ t: ids.length === 1 ? 'Eliminar archivo' : 'Eliminar varios elementos', h: `<p>¿Seguro que querés eliminar ${ids.length === 1 ? `<b>${esc(this.fs.get(ids[0]).name)}</b>` : `estos ${ids.length} elementos`} <b>para siempre</b>?</p>${usb ? '<p>Lo que se borra de un pendrive no pasa por la papelera.</p>' : ''}`, b: [['si', 'Sí', 1], ['no', 'No']], f: a => { if (a !== 'si') { this.emit({ type: 'delcancel' }); return; } ids.forEach(i => this.fs.del(i)); this.undoS = []; this.render(); this.emit({ type: 'purge', n: ids.length, usb }); } }); return;
      }
      this.pushUndo(); this.fs.trash(ids); v.sel = []; this.render(); this.emit({ type: 'delete', ids });
    }
    doRestore(ids) { if (!ids.length) { this.toast('Primero seleccioná qué querés restaurar.'); return; } this.fs.restore(ids); this.render(); this.emit({ type: 'restore', ids }); }
    empty() {
      const n = this.fs.kids('bin').length; if (!n) { this.toast('La papelera ya está vacía.'); return; }
      this.dlg({ t: 'Vaciar papelera', h: `<p>¿Seguro que querés eliminar ${n === 1 ? 'este elemento' : `estos ${n} elementos`} <b>para siempre</b>?</p>`, b: [['si', 'Sí', 1], ['no', 'No']], f: a => { if (a !== 'si') return; this.fs.kids('bin').forEach(k => this.fs.del(k.id)); this.undoS = []; this.render(); this.emit({ type: 'empty' }); } });
    }
    doZip() { const v = this.cv; const ids = v.sel.filter(i => !this.fs.get(i).sys); if (!ids.length) { this.toast('Primero seleccioná qué querés comprimir.'); return; } this.pushUndo(); const z = this.fs.zip(ids); v.sel = [z]; this.ren = { v: v.id, id: z, isNew: true }; this.render(); this.emit({ type: 'zip', id: z, ids }); }
    doUnzip() {
      const v = this.cv; let z = v.sel.length === 1 && this.fs.isZip(v.sel[0]) && v.sel[0]; if (!z) { let x = this.fs.get(v.cwd); while (x && !this.fs.isZip(x.id)) x = this.fs.get(x.parent); z = x && x.id; } if (!z) return;
      const pid = this.fs.get(z).parent; this.emit({ type: 'dialog', name: 'unzip' });
      this.dlg({ t: 'Extraer carpetas comprimidas', h: `<p>Los archivos se van a extraer en esta carpeta:</p><p class="path">${esc(this.fs.path(pid))}\\${esc(base(this.fs.get(z).name))}</p>`, b: [['si', 'Extraer', 1], ['', 'Cancelar']], f: a => { if (a !== 'si') return; this.pushUndo(); const d = this.fs.unzip(z); if (v.id !== 'desk') { v.back.push(pid); v.cwd = d; v.sel = []; this.render(); } else { this.render(); this.open('explorer', { cwd: d }); } this.emit({ type: 'unzip', id: d }); } });
    }
    shortcut() { const v = this.cv; const x = this.fs.get(v.sel[0]); if (!x) return; this.pushUndo(); this.fs.add('desk', this.fs.uniq('desk', this.dname(x) + ' - Acceso directo'), { lnk: x.id, size: 1000 }); this.render(); this.toast('Se creó un acceso directo en el escritorio.'); this.emit({ type: 'shortcut', id: x.id }); }
    props(ids) {
      const f = this.fs, x = f.get(ids[0]); let h; if (!x) return;
      if (x.drive) { const u = this.used(x); h = `<table><tr><td>Espacio usado</td><td>${FS.fmtSize(u)}</td></tr><tr><td>Espacio libre</td><td><b>${FS.fmtSize(x.total - u)}</b></td></tr><tr><td>Capacidad</td><td>${FS.fmtSize(x.total)}</td></tr></table><span class="dbar big"><i style="width:${u / x.total * 100}%"></i></span>`; }
      else if (ids.length > 1) h = `<table><tr><td>Elementos</td><td>${ids.length}</td></tr><tr><td>Tamaño total</td><td><b>${FS.fmtSize(ids.reduce((s, i) => s + f.size(i), 0))}</b></td></tr></table>`;
      else h = `<table><tr><td>Tipo</td><td>${f.type(x)}${x.dir || x.app || x.lnk ? '' : ` (.${ext(x.name)})`}</td></tr><tr><td>Ubicación</td><td>${x.parent ? esc(f.path(x.parent)) : ''}</td></tr><tr><td>Tamaño</td><td><b>${FS.fmtSize(f.size(x.id))}</b></td></tr>${x.dir ? `<tr><td>Contiene</td><td>${f.all(x.id).filter(k => !k.dir).length} archivos, ${f.all(x.id).filter(k => k.dir).length} carpetas</td></tr>` : ''}<tr><td>Modificado</td><td>${FS.fmtDate(x.date)}</td></tr></table>`;
      this.emit({ type: 'props', ids, id: ids[0] });
      this.dlg({ cls: 'props', t: 'Propiedades' + (ids.length === 1 ? ': ' + this.dname(x) : ''), h: `<div class="ph"><span class="ii">${this.icon(x)}</span><b>${ids.length > 1 ? ids.length + ' elementos' : esc(x.name)}</b></div>${h}`, b: [['ok', 'Aceptar', 1]] });
    }
    plug(on) { this.fs.plugged = on; this.render(); if (on) this.toast('Se conectó un pendrive: PENDRIVE (D:)', I.usb); }
    eject() { if (!this.fs.plugged) return; this.fs.plugged = false; if (this.clip && this.clip.ids && this.clip.ids.some(i => this.fs.root(i) === 'D')) this.clip = null; this.render(); this.toast('Ya podés sacar el pendrive sin riesgo.', I.usb); this.emit({ type: 'eject' }); }

    /* ---------- diálogos ---------- */
    askSave(w) {
      this.emit({ type: 'asksave' });
      this.dlg({ t: 'Bloc de notas', h: `<p>¿Querés guardar los cambios de <b>${esc(w.s.file ? this.dname(this.fs.get(w.s.file)) : 'Sin título')}</b>?</p>`, b: [['si', 'Guardar', 1], ['no', 'No guardar'], ['', 'Cancelar']], f: a => { if (a === 'si') this.npSave(w, false, () => this.close(w, true)); else if (a === 'no') { this.close(w, true); this.emit({ type: 'lost' }); } } });
    }
    npSave(w, as, then) {
      const put = id => { const x = this.fs.get(id); x.c = w.s.text; x.size = Math.max(1, new Blob([w.s.text]).size); x.date = this.fs.now(); w.s.file = id; w.s.dirty = false; this.render(); this.emit({ type: 'save', id, name: x.name, as }); if (then) then(); };
      if (w.s.file && !as) { put(w.s.file); return; }
      this.fileDlg({ mode: 'save', name: w.s.file ? this.dname(this.fs.get(w.s.file)) : 'Sin título', ext: 'txt', cwd: w.s.file ? this.fs.get(w.s.file).parent : 'docs', f: (cwd, name) => { const c = this.fs.child(cwd, name); put(c ? c.id : this.fs.add(cwd, name, { c: '' })); } });
    }
    /* Guardar como / Abrir */
    fileDlg(o) {
      const d = { cwd: o.cwd || 'docs', sel: null, name: o.name || '' }; const el = document.createElement('div'); el.className = 'layer'; this.layers.appendChild(el); const save = o.mode === 'save'; const T = o.t || (save ? 'Guardar como' : 'Abrir');
      const draw = () => {
        const L = this.fs.kids(d.cwd).filter(x => x.dir || (!x.app && !x.lnk && (!save || ext(x.name) === o.ext))).sort((a, b) => b.dir - a.dir || (norm(a.name) < norm(b.name) ? -1 : 1)); const c = this.fs.get(d.cwd);
        el.innerHTML = `<div class="dlg sav" role="dialog" aria-label="${T}"><header><b>${T}</b><button data-s="x" aria-label="Cerrar">✕</button></header><div class="sdn"><button data-s="up" title="Subir un nivel" aria-label="Subir un nivel"${c.parent ? '' : ' disabled'}>${I.up}</button><span class="sdp">${esc(this.fs.path(d.cwd))}</span><button data-s="new">${I.plus}<span>Nueva carpeta</span></button></div>
          <div class="sdb"><div class="xside">${FS.PLACES.map(p => `<button class="sd2${d.cwd === p[0] ? ' on' : ''}" data-go1="${p[0]}">${I[p[0]]}<span>${p[1]}</span></button>`).join('')}${this.fs.plugged ? `<button class="sd2${d.cwd === 'D' ? ' on' : ''}" data-go1="D">${I.usb}<span>PENDRIVE (D:)</span></button>` : ''}</div><div class="sdl">${L.map(x => `<button class="sdi${d.sel === x.id ? ' sel' : ''}" data-f="${x.id}" data-name="${esc(x.name)}"><span class="ii">${this.icon(x)}</span>${esc(this.dname(x))}</button>`).join('') || '<p class="none">No hay nada de este tipo acá.</p>'}</div></div>
          <div class="sdf"><label><span>Nombre</span><input class="sdname" value="${esc(d.name)}" spellcheck="false"></label>${save ? `<label><span>Tipo</span><select><option>${o.ext === 'pdf' ? 'Documento PDF (*.pdf)' : 'Documentos de texto (*.txt)'}</option></select></label>` : ''}</div><footer><button class="pri" data-s="ok">${!save || (d.sel && this.fs.get(d.sel).dir) ? 'Abrir' : 'Guardar'}</button><button data-s="x">Cancelar</button></footer></div>`;
        const i = el.querySelector('.sdname'); i.addEventListener('input', () => { d.name = i.value; if (d.sel) { d.sel = null; el.querySelectorAll('.sdi.sel').forEach(b => b.classList.remove('sel')); el.querySelector('.pri').textContent = save ? 'Guardar' : 'Abrir'; } });
      };
      const end = () => { el.remove(); this.focusEl(); }; const go = id => { d.cwd = id; d.sel = null; draw(); this.emit({ type: 'sdnav', id }); };
      const cancel = () => { end(); this.emit({ type: 'sdcancel' }); };
      const ok = () => {
        if (d.sel && this.fs.get(d.sel).dir) { go(d.sel); return; }
        if (!save) { const x = (d.sel && this.fs.get(d.sel)) || this.fs.kids(d.cwd).find(k => !k.dir && (norm(k.name) === norm(d.name) || norm(this.dname(k)) === norm(d.name))); if (!x) { this.toast('Elegí un archivo de la lista.'); return; } end(); o.f(x.id); return; }
        let n = d.name.trim(); if (!n) { this.toast('Escribí un nombre para el archivo.'); return; } if (this.fs.bad(n)) { this.toast('El nombre no puede tener estos símbolos: \\ / : * ? " < > |'); return; }
        if (['pc', 'C', 'users', 'win', 'progs'].includes(d.cwd)) { this.toast('Elegí una carpeta tuya, como Documentos.'); return; }
        if (ext(n) !== o.ext) n += '.' + o.ext;
        if (this.fs.child(d.cwd, n)) { this.dlg({ t: 'Confirmar Guardar como', h: `<p><b>${esc(n)}</b> ya existe. ¿Querés reemplazarlo?</p>`, b: [['si', 'Sí'], ['no', 'No', 1]], f: a => { if (a === 'si') { end(); o.f(d.cwd, n); } } }); return; }
        end(); o.f(d.cwd, n);
      };
      let last = [0, null];
      el.addEventListener('click', e => {
        const s = e.target.closest('[data-s]'), g = e.target.closest('[data-go1]'), f = e.target.closest('[data-f]');
        if (g) { go(g.dataset.go1); return; }
        if (f) {
          const id = f.dataset.f, x = this.fs.get(id), t = Date.now(); if (last[1] === id && t - last[0] < 550) { last = [0, null]; d.sel = id; ok(); return; }
          last = [t, id]; d.sel = id; if (!x.dir) d.name = this.dname(x); draw(); this.emit({ type: 'sdsel', id }); return;
        }
        if (!s) return; const a = s.dataset.s; if (a === 'x') cancel(); else if (a === 'up') go(this.fs.get(d.cwd).parent); else if (a === 'ok') ok();
        else if (a === 'new') { const id = this.fs.add(d.cwd, this.fs.uniq(d.cwd, 'Nueva carpeta'), { dir: true }); d.sel = id; draw(); this.render(); }
      });
      el._key = k => { if (k === 'Enter') ok(); if (k === 'Escape') cancel(); };
      el._st = d; draw(); const i = el.querySelector('.sdname'); i.focus({ preventScroll: true }); i.select(); this.emit({ type: 'dialog', name: save ? 'save' : 'open' });
    }
    dlg({ t, h, b = [], f, cls = '' }) {
      const el = document.createElement('div'); el.className = 'layer'; el.innerHTML = `<div class="dlg ${cls}" role="dialog" aria-label="${esc(t)}"><header><b>${esc(t)}</b><button data-d="" aria-label="Cerrar">✕</button></header><div class="db">${h}</div>${b.length ? `<footer>${b.map(x => `<button data-d="${x[0]}"${x[2] ? ' class="pri"' : ''}>${x[1]}</button>`).join('')}</footer>` : ''}</div>`;
      this.layers.appendChild(el); const end = v => { el.remove(); this.focusEl(); if (f) f(v, el); this.emit({ type: 'dlgclose', v, t }); };
      el.addEventListener('click', e => { const x = e.target.closest('[data-d]'); if (x) end(x.dataset.d); });
      el._key = k => { if (k === 'Escape') end(''); if (k === 'Enter') { const p = el.querySelector('footer .pri'); if (p) end(p.dataset.d); } };
      const p = el.querySelector('footer .pri') || el.querySelector('button'); if (p) p.focus({ preventScroll: true }); return el;
    }
    print(w) {
      this.emit({ type: 'dialog', name: 'print' });
      this.dlg({ cls: 'print', t: 'Imprimir', h: '<label><span>Impresora</span><select class="prn"><option value="bib">Impresora de la biblioteca</option><option value="pdf">Guardar como PDF</option></select></label><label><span>Copias</span><input type="number" class="cop" value="1" min="1" max="20"></label><label><span>Orientación</span><select class="ori"><option>Vertical</option><option>Horizontal</option></select></label>', b: [['si', 'Imprimir', 1], ['', 'Cancelar']], f: (a, el) => {
        if (a !== 'si') return;
        if (el.querySelector('.prn').value === 'bib') { const c = +el.querySelector('.cop').value || 1; this.toast(`Imprimiendo ${c} ${c === 1 ? 'copia' : 'copias'}…`, I.print); this.emit({ type: 'print', copies: c }); return; }
        this.fileDlg({ mode: 'save', t: 'Guardar como PDF', name: w.s.file ? base(this.fs.get(w.s.file).name) : 'Sin título', ext: 'pdf', f: (cwd, n) => { const c = this.fs.child(cwd, n); if (c) this.fs.del(c.id); const id = this.fs.add(cwd, n, { doc: w.s.text.split('\n').filter(Boolean), size: 48000 }); this.render(); this.emit({ type: 'print', pdf: true, id }); } });
      } });
    }
    toast(t, ic) {
      const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.innerHTML = (ic ? `<span>${ic}</span>` : '') + `<p>${esc(t)}</p>`; this.toastsEl.appendChild(e);
      while (this.toastsEl.children.length > 2) this.toastsEl.firstChild.remove(); setTimeout(() => e.remove(), 4200);
    }
  }
  OS.APPS = APPS; OS.esc = esc; OS.clamp = clamp; window.OS = OS;
})();
