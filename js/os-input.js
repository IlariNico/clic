/* Escritorio simulado, parte 2: mouse, teclado, menús contextuales, paneles, bloqueo y capturas */
(function () {
  const I = window.Icons, ext = FS.ext, norm = FS.norm, { esc, clamp, APPS } = OS;
  const now = () => new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
  const M = {
    bindInput() {
      const root = this.root;
      root.addEventListener('pointerdown', e => this.onDown(e));
      document.addEventListener('pointermove', e => this.onMove(e));
      document.addEventListener('pointerup', e => this.onUp(e));
      document.addEventListener('pointercancel', () => this.cancelDrag());
      root.addEventListener('click', e => this.onClick(e));
      root.addEventListener('contextmenu', e => this.onCtx(e));
      root.addEventListener('input', e => this.onInput(e));
      root.addEventListener('dblclick', e => { if (e.target.closest('.tbar') && !e.target.closest('button')) { const w = this.winOf(e.target); if (w) this.toggleMax(w); } });
      root.addEventListener('dragstart', e => e.preventDefault());
      document.addEventListener('keydown', e => this.onKey(e));
      // copiar, cortar y pegar con el menú del navegador o del celular dentro del Bloc de notas
      ['copy', 'cut', 'paste'].forEach(n => root.addEventListener(n, e => { if (e.target.matches && e.target.matches('.np textarea')) { e.preventDefault(); this.np(n); } }));
      window.addEventListener('resize', () => { if (this.fs) this.relayout(); });
    },

    /* ---------- menús contextuales ---------- */
    closeMenus() { this.menusEl.innerHTML = ''; },
    menu(x, y, L) {
      this.closeMenus(); const R = this.root.getBoundingClientRect(); const el = document.createElement('div'); el.className = 'menu'; el.innerHTML = this.menuHtml(L); this.menusEl.appendChild(el);
      const w = el.offsetWidth, h = el.offsetHeight; el.style.left = clamp(x - R.left, 4, Math.max(4, this.W - w - 4)) + 'px'; el.style.top = clamp(y - R.top, 4, Math.max(4, this.root.clientHeight - h - 4)) + 'px';
      if (el.offsetLeft + w + 215 > this.W) el.classList.add('lft'); if (this.W < w + 225) el.classList.add('stk');
    },
    menuHtml(L) {
      return L.map(m => m === '-' ? '<hr>' : m.row ? `<div class="mrow">${m.row.map(b => `<button data-c="${b[0]}" title="${b[2]}"${b[3] === false ? ' disabled' : ''}>${I[b[1]]}<span>${b[2]}</span></button>`).join('')}</div>` : m.sub ? `<div class="msub"><button class="mi" data-c="sub">${m.ic ? I[m.ic] : '<i></i>'}<span>${m.t}</span><em>›</em></button><div class="menu in">${this.menuHtml(m.sub)}</div></div>` : `<button class="mi" data-c="${m.c}"${m.on === false ? ' disabled' : ''}>${m.chk ? '<i class="ck">✓</i>' : m.ic ? I[m.ic] : '<i></i>'}<span>${m.t}</span>${m.k ? `<em>${m.k}</em>` : ''}</button>`).join('');
    },
    subNew() { return [{ c: 'newdir', t: 'Carpeta', ic: 'folder' }, { c: 'newtxt', t: 'Documento de texto', ic: 'txt' }]; },
    subSort(v) { return [...[['name', 'Nombre'], ['date', 'Fecha de modificación'], ['type', 'Tipo'], ['size', 'Tamaño']].map(x => ({ c: 'sort:' + x[0], t: x[1], chk: v.sort.k === x[0] })), '-', { c: 'sortd:0', t: 'Ascendente', chk: !v.sort.desc }, { c: 'sortd:1', t: 'Descendente', chk: !!v.sort.desc }]; },
    subView(v) { return [{ c: 'vw:icons', t: 'Íconos grandes', chk: v.view === 'icons' }, { c: 'vw:details', t: 'Detalles', chk: v.view === 'details' }, '-', { c: 'togext', t: 'Extensiones de nombre de archivo', chk: this.set.ext }]; },
    onCtx(e) {
      e.preventDefault(); if (e.target.closest('.layer,.menus,.full,.flys,.snip')) return; this.closeFly(); const X = e.clientX, Y = e.clientY;
      const ta = e.target.closest('.np textarea');
      if (ta) { const s = ta.selectionStart !== ta.selectionEnd; this.menu(X, Y, [{ c: 'np:undo', t: 'Deshacer', ic: 'undo', k: 'Ctrl+Z' }, '-', { c: 'np:cut', t: 'Cortar', ic: 'cut', k: 'Ctrl+X', on: s }, { c: 'np:copy', t: 'Copiar', ic: 'copy', k: 'Ctrl+C', on: s }, { c: 'np:paste', t: 'Pegar', ic: 'paste', k: 'Ctrl+V', on: !!this.hist[0] }, '-', { c: 'np:all', t: 'Seleccionar todo', ic: 'view', k: 'Ctrl+A' }]); return; }
      const tb = e.target.closest('.tbb[data-app]');
      if (tb) { const a = tb.dataset.app, p = this.set.pins.includes(a); this.menu(X, Y - 130, [{ c: 'launch:' + a, t: APPS[a].n, ic: a }, { c: 'pin:' + a, t: p ? 'Desanclar de la barra de tareas' : 'Anclar a la barra de tareas', ic: 'pin' }, ...(this.wins.some(w => w.app === a) ? [{ c: 'closeall:' + a, t: 'Cerrar ventana', ic: 'del' }] : [])]); return; }
      const sd = e.target.closest('[data-side=D]'); if (sd) { this.menu(X, Y, [{ c: 'nav:D', t: 'Abrir', ic: 'open' }, { c: 'eject', t: 'Expulsar', ic: 'eject' }, '-', { c: 'propsof:D', t: 'Propiedades', ic: 'props' }]); return; }
      const fv = e.target.closest('.fv'); const v = fv && this.view(fv.dataset.v); if (!v || e.target.closest('.rin')) return;
      this.av = v.id; if (v.id === 'desk') { this.focus = null; this.renderBar(); this.layout(); }
      const it = e.target.closest('.it');
      if (it) {
        const id = it.dataset.id, x = this.fs.get(id); if (!v.sel.includes(id)) { v.sel = [id]; this.paintSel(v); } const one = v.sel.length === 1;
        const zip = this.fs.isZip(id), z = this.fs.inZip(x.parent), img = /^(jpg|png)$/.test(ext(x.name)); let L;
        if (id === 'bin') L = [{ c: 'open', t: 'Abrir', ic: 'open' }, { c: 'empty', t: 'Vaciar papelera de reciclaje', ic: 'del', on: this.fs.kids('bin').length > 0 }];
        else if (x.drive) L = [{ c: 'open', t: 'Abrir', ic: 'open' }, ...(id === 'D' ? [{ c: 'eject', t: 'Expulsar', ic: 'eject' }] : []), '-', { c: 'props', t: 'Propiedades', ic: 'props' }];
        else if (v.cwd === 'bin') L = [{ c: 'restoreSel', t: 'Restaurar', ic: 'restore' }, '-', { c: 'del', t: 'Eliminar para siempre', ic: 'del' }, { c: 'props', t: 'Propiedades', ic: 'props' }];
        else L = [{ row: [['cut', 'cut', 'Cortar', !z && !x.sys], ['copy', 'copy', 'Copiar', !x.sys], ['ren', 'ren', 'Cambiar nombre', one && !z && !x.sys], ['del', 'del', 'Eliminar', !z && !x.sys]] }, '-', { c: 'open', t: 'Abrir', ic: 'open', k: 'Enter' },
          ...(!x.dir && !x.app && !x.lnk && one && !zip ? [{ c: 'openwith', t: 'Abrir con…', ic: 'view' }] : []), ...(x.dir && one ? [{ c: 'opennew', t: 'Abrir en una ventana nueva', ic: 'link' }] : []), ...(img && one ? [{ c: 'setwall', t: 'Establecer como fondo de escritorio', ic: 'star' }] : []),
          '-', ...(zip && one ? [{ c: 'unzip', t: 'Extraer todo…', ic: 'zipi' }] : []), ...(!x.app && !x.lnk && !z && !x.sys ? [{ c: 'zip', t: 'Comprimir en archivo ZIP', ic: 'zipi' }] : []), ...(one && !x.app && !x.lnk && !z ? [{ c: 'shortcut', t: 'Crear acceso directo en el escritorio', ic: 'link' }] : []), '-', { c: 'props', t: 'Propiedades', ic: 'props', k: 'Alt+Enter' }];
        this.menu(X, Y, L); this.emit({ type: 'ctx', id }); return;
      }
      v.sel = []; this.paintSel(v); const can = this.can(v);
      if (v.cwd === 'bin') this.menu(X, Y, [{ c: 'empty', t: 'Vaciar papelera de reciclaje', ic: 'del', on: this.fs.kids('bin').length > 0 }]);
      else this.menu(X, Y, [...(v.id !== 'desk' ? [{ t: 'Ver', ic: 'view', sub: this.subView(v) }, { t: 'Ordenar por', ic: 'sort', sub: this.subSort(v) }, '-'] : []), { c: 'paste', t: 'Pegar', ic: 'paste', k: 'Ctrl+V', on: can && !!(this.clip && this.clip.ids) }, { c: 'undo', t: 'Deshacer', ic: 'undo', k: 'Ctrl+Z', on: this.undoS.length > 0 }, '-', ...(can ? [{ t: 'Nuevo', ic: 'plus', sub: this.subNew() }, '-'] : []), ...(v.id === 'desk' ? [{ c: 'wall', t: 'Personalizar', ic: 'star' }] : [{ c: 'propscwd', t: 'Propiedades', ic: 'props' }])]);
      this.emit({ type: 'ctx', id: null });
    },

    /* ---------- paneles de la barra de tareas ---------- */
    closeFly() { if (!this.fly) return; this.fly = null; this.flys.innerHTML = ''; this.renderBar(); },
    setFly(n, html, app) {
      const was = this.fly; this.closeFly(); if (was === n) { this.focusEl(); return false; } this.closeMenus(); this.fly = n; this.flys.innerHTML = html; this.renderBar();
      if (app) { const a = this.tb.querySelector(`[data-app="${app}"]`).getBoundingClientRect(), R = this.root.getBoundingClientRect(), el = this.flys.firstElementChild; el.style.left = clamp(a.left - R.left - el.offsetWidth / 2 + 20, 4, this.W - el.offsetWidth - 4) + 'px'; }
      return true;
    },
    startMenu(q) {
      const open = this.setFly('start', `<div class="fly start"><label class="xs">${I.search}<input class="sq" placeholder="Buscar programas, archivos y ajustes" aria-label="Buscar" spellcheck="false"></label><div class="sres"></div><footer><span class="usr"><b>4B</b> Cuenta de 4°B</span><button data-c="power" title="Inicio/Apagado" aria-label="Inicio/Apagado">${I.power}</button></footer></div>`);
      if (!open) return; this.startRes(''); this.flys.querySelector('.sq').focus({ preventScroll: true }); this.emit({ type: 'fly', name: q ? 'search' : 'start' });
    },
    find(q) {
      q = norm(q).trim(); const apps = Object.entries(APPS).filter(([, x]) => !x.hide && (norm(x.n).includes(q) || (q.length > 2 && norm(x.kw).includes(q)))).map(([a, x]) => ({ c: 'launch:' + a, n: x.n, ic: I[a], s: 'Aplicación' }));
      const cf = [['Fondo de pantalla', 'personal'], ['Wi-Fi', 'red'], ['Volumen', 'sistema'], ['Brillo', 'sistema'], ['Desinstalar programas', 'apps'], ['Actualizaciones', 'upd']].filter(x => norm(x[0]).includes(q)).map(x => ({ c: 'conf:' + x[1], n: x[0], ic: I.settings, s: 'Configuración' }));
      const fl = this.fs.all('home').filter(x => !x.sys && !x.app && !this.fs.inZip(x.parent) && norm(x.name).includes(q)).slice(0, 6).map(x => ({ c: 'openid:' + x.id, n: this.dname(x), ic: this.icon(x), s: 'en ' + this.fs.get(x.parent).name }));
      return [...apps, ...fl, ...cf];
    },
    startRes(q) {
      const r = this.flys.querySelector('.sres'); if (!r) return;
      if (!q.trim()) {
        const rec = this.fs.all('home').filter(x => !x.dir && !x.sys && !x.app && !x.lnk && !this.fs.inZip(x.parent)).sort((a, b) => b.date - a.date).slice(0, 4);
        r.innerHTML = `<h4>Programas</h4><div class="pin">${Object.entries(APPS).filter(x => !x[1].hide).map(([a, x]) => `<button data-c="launch:${a}" data-appi="${a}">${I[a]}<span>${x.n}</span></button>`).join('')}</div><h4>Recientes</h4><div class="rec">${rec.map(x => `<button data-c="openid:${x.id}"><span class="ii">${this.icon(x)}</span><span>${esc(this.dname(x))}</span></button>`).join('')}</div>`; return;
      }
      const L = this.find(q); r.innerHTML = L.length ? `<h4>Mejor coincidencia</h4><div class="res">${L.map((x, i) => `<button data-c="${x.c}" class="${i ? '' : 'best'}"><span class="ii">${x.ic}</span><span><b>${esc(x.n)}</b><small>${esc(x.s)}</small></span></button>`).join('')}</div>` : '<p class="none">No hay resultados. Revisá cómo lo escribiste.</p>';
    },
    quick() {
      const s = this.set; const t = (k, ic, n) => `<button class="qt${s[k] ? ' on' : ''}" data-c="tog:${k}" aria-pressed="${!!s[k]}">${I[ic]}<span>${n}</span></button>`;
      this.flys.innerHTML = `<div class="fly qs"><div class="qg">${t('wifi', s.wifi ? 'wifi' : 'wifiOff', 'Wi-Fi')}${t('bt', 'bt', 'Bluetooth')}${t('plane', 'plane', 'Modo avión')}${t('night', 'sun', 'Luz nocturna')}</div><label class="rg"><span title="Brillo">${I.sun}</span><input type="range" min="10" max="100" value="${s.bri}" data-r="bri" aria-label="Brillo"><b>${s.bri}</b></label><div class="rg"><button data-c="tog:mute" title="Silenciar" aria-label="Silenciar">${s.mute ? I.mute : I.vol}</button><input type="range" min="0" max="100" value="${s.vol}" data-r="vol" aria-label="Volumen"><b>${s.vol}</b></div></div>`;
    },
    calendar() {
      const d = new Date(), y = d.getFullYear(), m = d.getMonth(), s = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
      if (this.setFly('cal', `<div class="fly cal"><b>${d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}</b><div class="cg7">${['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'].map(x => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(s)}${Array.from({ length: n }, (_, i) => `<span class="${i + 1 === d.getDate() ? 'hoy' : ''}">${i + 1}</span>`).join('')}</div></div>`)) this.emit({ type: 'fly', name: 'cal' });
    },
    clipPanel() { if (this.setFly('clip', `<div class="fly clipf"><b>Portapapeles</b>${this.hist.length ? this.hist.map((t, i) => `<button data-c="hist:${i}">${esc(t.slice(0, 90))}</button>`).join('') : '<p class="none">Todavía no copiaste ningún texto.</p>'}</div>`)) this.emit({ type: 'fly', name: 'clip' }); },
    emoji() { if (this.setFly('emo', `<div class="fly emof"><b>Emojis</b><div>${'😀 😂 🥰 😎 🤔 😴 🎉 ❤️ 👍 👏 🔥 ⭐ 🏔️ 🚌 📸 🎵 🍫 🧉'.split(' ').map(x => `<button data-c="emo:${x}">${x}</button>`).join('')}</div></div>`)) this.emit({ type: 'fly', name: 'emo' }); },

    onInput(e) {
      const t = e.target;
      if (t.dataset.r) {
        const k = t.dataset.r; this.set[k] = +t.value; if (k === 'vol' && +t.value) this.set.mute = false; this.root.style.setProperty('--bri', this.set.bri / 100); const b = t.parentElement.querySelector('b'); if (b) b.textContent = t.value;
        this.renderBar(); clearTimeout(this.rt); this.rt = setTimeout(() => this.emit({ type: 'set', k }), this.fast ? 0 : 350); return;
      }
      if (t.matches('.sq')) { this.startRes(t.value); this.emit({ type: 'startq', q: t.value }); return; }
      if (t.matches('.xq')) { const w = this.winOf(t); w.s.q = t.value; w.s.sel = []; this.av = w.id; this.render(); this.emit({ type: 'xsearch', q: t.value }); return; }
      if (t.matches('.np textarea')) {
        const w = this.winOf(t); const n = Date.now(); w.hs = w.hs || []; if (!w.lt || n - w.lt > 900 || w.forceH) w.hs.push(w.s.text); w.lt = n; w.forceH = false;
        w.s.text = t.value; w.s.dirty = true; w.el.querySelector('.tt').textContent = this.title(w); Apps.npStat(w); this.emit({ type: 'type', id: w.id }); return;
      }
      if (t.dataset.mf && this.mail && this.mail.draft) { this.mail.draft[t.dataset.mf] = t.value; this.emit({ type: 'mtype', f: t.dataset.mf }); }
    },

    /* ---------- Bloc de notas ---------- */
    npTa() { const w = this.fw && this.fw.app === 'notepad' ? this.fw : this.wins.filter(x => x.app === 'notepad' && !x.min).sort((a, b) => b.z - a.z)[0]; return w ? w.el.querySelector('textarea') : null; },
    addHist(t) { if (!t) return; this.hist = [t, ...this.hist.filter(x => x !== t)].slice(0, 8); this.clip = { op: 'text', text: t }; },
    insert(ta, t) { const w = this.winOf(ta); w.forceH = true; const a = ta.selectionStart, b = ta.selectionEnd; ta.value = ta.value.slice(0, a) + t + ta.value.slice(b); ta.setSelectionRange(a + t.length, a + t.length); ta.dispatchEvent(new Event('input', { bubbles: true })); w.forceH = true; },
    np(op) {
      const ta = this.npTa(); if (!ta) return; const w = this.winOf(ta); ta.focus({ preventScroll: true }); const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
      if (op === 'all') { ta.select(); this.emit({ type: 'tsel' }); }
      else if (op === 'copy') { if (!sel) { this.toast('Primero seleccioná el texto.'); return; } this.addHist(sel); this.emit({ type: 'tcopy', text: sel }); }
      else if (op === 'cut') { if (!sel) { this.toast('Primero seleccioná el texto.'); return; } this.addHist(sel); this.insert(ta, ''); this.emit({ type: 'tcut', text: sel }); }
      else if (op === 'paste') { const t = this.hist[0]; if (!t) { this.toast('No hay texto copiado.'); return; } this.insert(ta, t); this.emit({ type: 'tpaste', text: t }); }
      else if (op === 'undo') { if (!w.hs || !w.hs.length) { this.toast('No hay nada para deshacer.'); return; } w.s.text = w.hs.pop(); w.s.dirty = true; w.lt = 0; this.drawWin(w); this.emit({ type: 'tundo' }); }
      else if (op === 'save') this.npSave(w); else if (op === 'saveas') this.npSave(w, true); else if (op === 'print') this.print(w); else if (op === 'exit') this.close(w); else if (op === 'new') this.open('notepad');
      else if (op === 'open') this.fileDlg({ mode: 'open', ext: 'txt', f: id => this.openNode(id) });
    },

    /* ---------- mouse ---------- */
    onDown(e) {
      const t = e.target; if (t.closest('.layer,.full,.snip')) return;
      if (!t.closest('.menus')) this.closeMenus();
      if (this.fly && !t.closest('.flys') && !t.closest('.taskbar')) this.closeFly();
      if (this.ren && !t.closest('.rin') && !t.closest('.menus') && !t.closest('[data-c]')) {
        const it = t.closest('.it'), fv = t.closest('.fv'); const id = it && it.dataset.id, vid = fv && fv.dataset.v; if (!this.commitRen()) { e.preventDefault(); return; }
        if (fv) { if (!this.layers.lastElementChild) { const v = this.view(vid); if (v) { v.sel = id ? [id] : []; this.av = vid; this.paintSel(v); this.focusEl(); } } e.preventDefault(); return; }
      }
      const w = this.winOf(t); if (w) this.focusWin(w);
      if (w && w.s.dp && t.closest('.bpage')) { w.s.dp = false; const p = w.el.querySelector('.bdp'); if (p) p.remove(); }
      if (e.button === 2 || (t.closest('input,textarea,select,button') && !t.closest('.it'))) return;
      const rz = t.closest('[data-rz]'), P = { x0: e.clientX, y0: e.clientY };
      if (rz) { e.preventDefault(); if (!w.max && !w.snap) this.drag = { k: 'rz', d: rz.dataset.rz, w, o: { x: w.x, y: w.y, w: w.w, h: w.h }, ...P }; return; }
      if (t.closest('.tbar')) { e.preventDefault(); this.drag = { k: 'win', w, ox: w.x, oy: w.y, ...P }; this.focusEl(); return; }
      const fv = t.closest('.fv'); if (!fv || t.closest('.rin')) return; const v = this.view(fv.dataset.v); if (!v) return; e.preventDefault();
      if (v.id === 'desk') { this.focus = null; this.renderBar(); this.layout(); } this.av = v.id; this.root.focus({ preventScroll: true });
      const it = t.closest('.it'); const ctrl = e.ctrlKey || e.metaKey;
      if (it) {
        const id = it.dataset.id; let red = false;
        if (e.shiftKey && v.anchor) { const L = this.items(v).map(x => x.id); const a = L.indexOf(v.anchor), b = L.indexOf(id); v.sel = a < 0 ? [id] : L.slice(Math.min(a, b), Math.max(a, b) + 1); }
        else if (ctrl) { if (v.sel.includes(id)) { v.sel = v.sel.filter(x => x !== id); } else v.sel.push(id); v.anchor = id; }
        else { if (v.sel.includes(id)) red = v.sel.length > 1; else v.sel = [id]; v.anchor = id; }
        this.paintSel(v); this.drag = { k: 'it', v, id, red, ctrl, shift: e.shiftKey, ...P };
        if (e.pointerType === 'touch') { const d = this.drag; setTimeout(() => { if (this.drag === d && !d.moved) { this.drag = null; this.onCtx({ preventDefault() {}, target: it, clientX: P.x0, clientY: P.y0 }); } }, 600); }
      } else { if (!ctrl) v.sel = []; this.paintSel(v); this.drag = { k: 'mq', v, fv, base: v.sel.slice(), ...P }; }
    },
    onMove(e) {
      const d = this.drag; if (!d) { if (this.sn && this.sn.x0 !== undefined) this.snMove(e); return; }
      const dx = e.clientX - d.x0, dy = e.clientY - d.y0; if (!d.moved && Math.hypot(dx, dy) < 5) return;
      const first = !d.moved; d.moved = true; const R = this.root.getBoundingClientRect(); const px = e.clientX - R.left, py = e.clientY - R.top;
      if (d.k === 'win') {
        const w = d.w; if (first && (w.max || w.snap)) { w.max = false; w.snap = null; d.ox = clamp(px - w.w / 2, 0, Math.max(0, this.W - w.w)); d.oy = 0; d.x0 = e.clientX; d.y0 = e.clientY; }
        w.x = clamp(d.ox + e.clientX - d.x0, -w.w + 90, this.W - 60); w.y = clamp(d.oy + e.clientY - d.y0, 0, this.H - 34); this.layout();
        d.snap = px <= 8 ? 'left' : px >= this.W - 8 ? 'right' : py <= 3 ? 'max' : null; this.prev.hidden = !d.snap; this.prev.className = 'snapprev ' + (d.snap || '');
      } else if (d.k === 'rz') {
        const o = d.o, w = d.w; if (d.d.includes('e')) w.w = clamp(o.w + dx, 240, this.W - o.x); if (d.d.includes('s')) w.h = clamp(o.h + dy, 160, this.H - o.y); if (d.d === 'w') { w.w = clamp(o.w - dx, 240, o.x + o.w); w.x = o.x + o.w - w.w; } this.layout();
      } else if (d.k === 'mq') {
        const b = [Math.min(d.x0, e.clientX), Math.min(d.y0, e.clientY), Math.max(d.x0, e.clientX), Math.max(d.y0, e.clientY)]; this.marq.hidden = false; Object.assign(this.marq.style, { left: b[0] - R.left + 'px', top: b[1] - R.top + 'px', width: b[2] - b[0] + 'px', height: b[3] - b[1] + 'px' });
        const fv = d.v.id === 'desk' ? this.deskEl : this.wins.find(w => w.id === d.v.id).el.querySelector('.fv');
        const hit = [...fv.querySelectorAll('.it')].filter(i => { const r = i.getBoundingClientRect(); return r.left < b[2] && r.right > b[0] && r.top < b[3] && r.bottom > b[1]; }).map(i => i.dataset.id); d.v.sel = [...new Set([...d.base, ...hit])]; this.paintSel(d.v);
      } else {
        const x = this.fs.get(d.id); if (!x || x.sys || x.drive || d.v.cwd === 'pc' || this.fs.inZip(x.parent)) { this.drag = null; return; }
        if (!d.v.sel.includes(d.id)) { d.v.sel = [d.id]; this.paintSel(d.v); } const ids = d.v.sel.filter(i => !this.fs.get(i).sys);
        if (!d.g) { d.g = document.createElement('div'); d.g.className = 'dghost'; d.g.innerHTML = `<span class="ii">${this.icon(x)}</span>${ids.length > 1 ? `<b>${ids.length}</b>` : ''}<em></em>`; this.root.appendChild(d.g); }
        d.g.style.left = px + 'px'; d.g.style.top = py + 'px'; const to = this.dropAt(e.clientX, e.clientY); this.root.querySelectorAll('.dropon').forEach(i => i.classList.remove('dropon')); d.to = null; let tx = '';
        const D = to && to.dataset.drop; if (D && !ids.includes(D) && D !== 'pc' && D !== 'C' && x.parent !== D) { d.to = D; to.classList.add('dropon'); tx = D === 'bin' ? 'Mover a Papelera' : (this.dropOp(ids, D, e.ctrlKey || e.metaKey) === 'copy' ? '+ Copiar en ' : '→ Mover a ') + this.fs.get(D).name; }
        d.g.querySelector('em').textContent = tx;
      }
    },
    dropAt(x, y) { const el = document.elementsFromPoint(x, y).find(n => this.root.contains(n) && !n.closest('.dghost,.spot,.fcur,.keyb')); return el ? el.closest('[data-drop]') : null; },
    dropOp(ids, to, ctrl) { return ctrl || this.fs.root(ids[0]) !== this.fs.root(to) ? 'copy' : 'move'; },
    cancelDrag() { const d = this.drag; this.drag = null; this.prev.hidden = true; this.marq.hidden = true; if (d && d.g) d.g.remove(); this.root.querySelectorAll('.dropon').forEach(i => i.classList.remove('dropon')); },
    onUp(e) {
      const d = this.drag; if (!d) { if (this.sn && this.sn.x0 !== undefined) this.snUp(); return; } this.cancelDrag();
      if (d.k === 'win') { if (d.moved) { if (d.snap) this.snap(d.w, d.snap); else this.emit({ type: 'win', op: 'move', app: d.w.app, id: d.w.id }); } return; }
      if (d.k === 'rz') { if (d.moved) this.emit({ type: 'win', op: 'resize', app: d.w.app, id: d.w.id }); return; }
      if (d.k === 'mq') { this.emit({ type: 'select', how: d.moved ? 'marquee' : 'none' }); return; }
      if (d.moved) {
        const ids = d.v.sel.filter(i => !this.fs.get(i).sys); if (!d.to) { this.emit({ type: 'dropnone' }); return; }
        if (d.v.cwd === 'bin') { this.toast('Para sacarlo de la papelera usá Restaurar.'); return; }
        if (d.to === 'bin') { if (this.fs.root(ids[0]) === 'D') { this.doDel(true); return; } this.pushUndo(); this.fs.trash(ids); this.render(); this.emit({ type: 'delete', ids, via: 'drag' }); return; }
        this.transfer(ids, d.to, this.dropOp(ids, d.to, e.ctrlKey || e.metaKey), 'drag'); return;
      }
      if (d.red) { d.v.sel = [d.id]; this.paintSel(d.v); }
      const t = Date.now(), L = this.lastC || {}; const same = L.id === d.id && L.v === d.v.id && !d.ctrl && !d.shift;
      if (same && t - L.t < 550) { this.lastC = null; this.openNode(d.id, d.v); return; }
      this.lastC = { id: d.id, v: d.v.id, t }; this.emit({ type: 'select', how: d.ctrl ? 'ctrl' : d.shift ? 'shift' : 'click', id: d.id, slow: same && t - L.t < 1800 });
    },
    onClick(e) {
      const t = e.target; if (t.closest('.layer,.snip')) return; if (t.closest('.full')) { this.fullClick(t); return; }
      const m = t.closest('[data-c]'); if (!m || m.disabled || t.matches('.addr')) return; const i = m.dataset.c.indexOf(':'); const c = i < 0 ? m.dataset.c : m.dataset.c.slice(0, i), a = i < 0 ? '' : m.dataset.c.slice(i + 1);
      if (c === 'sub') { const s = m.parentElement, on = s.classList.contains('op'); s.parentElement.querySelectorAll('.msub').forEach(x => x.classList.remove('op')); s.classList.toggle('op', !on); this.emit({ type: 'menu', name: 'sub' }); return; }
      const w = this.winOf(t), r = m.getBoundingClientRect(); const inM = t.closest('.menus'), inF = t.closest('.flys');
      if (this.ren && !inM) { if (!this.commitRen() || this.layers.lastElementChild) return; }
      if (inM) this.closeMenus(); if (inF && /^(launch|openid|pick|conf)$/.test(c)) this.closeFly();
      this.cmd(c, a, w, r);
    },
    cmd(c, a, w, r) {
      const v = w && w.app === 'explorer' ? w.s : this.cv;
      const K = {
        start: () => this.startMenu(), search: () => this.startMenu(true), app: () => { const f = this.fly; if (f && f !== 'wins') this.closeFly(); this.appBtn(a); }, launch: () => this.launch(a), openid: () => this.openNode(a), pick: () => { this.focusWin(this.wins.find(x => x.id === a)); this.focusEl(); },
        conf: () => this.open('settings', { page: a }), qs: () => { if (this.setFly('qs', '')) { this.quick(); this.emit({ type: 'fly', name: 'qs' }); } }, cal: () => this.calendar(), usb: () => this.menu(r.left - 120, r.top - 56, [{ c: 'eject', t: 'Expulsar PENDRIVE (D:)', ic: 'eject' }]), eject: () => this.eject(),
        tog: () => { const s = this.set; s[a] = !s[a]; if (a === 'plane' && s.plane) s.wifi = s.bt = false; if (a === 'plane' && !s.plane) s.wifi = true; if (a === 'wifi' && s.wifi) s.plane = false; this.render(); if (this.fly === 'qs') this.quick(); this.emit({ type: 'set', k: a }); },
        power: () => { this.menu(r.left - 90, r.top - 150, [{ c: 'pw:lock', t: 'Bloquear', ic: 'lock' }, { c: 'pw:sleep', t: 'Suspender', ic: 'sleep' }, { c: 'pw:off', t: 'Apagar', ic: 'power' }, { c: 'pw:restart', t: 'Reiniciar', ic: 'restore' }]); this.emit({ type: 'menu', name: 'power' }); }, pw: () => this.power(a),
        min: () => this.minimize(w), max: () => this.toggleMax(w), close: () => this.close(w), closeall: () => { const x = this.wins.find(x => x.app === a); if (x) this.close(x); }, pin: () => { const p = this.set.pins; this.set.pins = p.includes(a) ? p.filter(x => x !== a) : [...p, a]; this.renderBar(); this.emit({ type: 'pin', app: a, on: this.set.pins.includes(a) }); },
        back: () => { if (v.back && v.back.length) this.nav(v, v.back.pop(), 'back'); }, fwd: () => { if (v.fwd && v.fwd.length) this.nav(v, v.fwd.pop(), 'fwd'); }, up: () => { const p = this.fs.get(v.cwd).parent; if (p && v.id !== 'desk') this.nav(v, p, 'up'); }, nav: () => this.nav(v, a),
        addr: () => { if (!v.addr) { v.addr = true; this.render(); const i = this.root.querySelector('.addr'); if (i) { i.focus(); i.select(); } this.emit({ type: 'addr' }); } },
        m: () => { this.menu(r.left, r.bottom + 3, a === 'new' ? this.subNew() : a === 'sort' ? this.subSort(v) : this.subView(v)); this.emit({ type: 'menu', name: a }); },
        sort: () => { v.sort = { k: a, desc: v.sort.desc }; this.render(); this.emit({ type: 'sort', k: a }); }, sortk: () => { v.sort = { k: a, desc: v.sort.k === a ? !v.sort.desc : false }; this.render(); this.emit({ type: 'sort', k: a }); }, sortd: () => { v.sort = { k: v.sort.k, desc: a === '1' }; this.render(); this.emit({ type: 'sort', k: v.sort.k }); },
        vw: () => { v.view = a; this.render(); this.emit({ type: 'view', v: a }); }, togext: () => { this.set.ext = !this.set.ext; this.render(); this.emit({ type: 'ext', on: this.set.ext }); },
        newdir: () => this.newItem('dir'), newtxt: () => this.newItem('txt'), cut: () => this.doCopy('cut'), copy: () => this.doCopy('copy'), paste: () => this.doPaste(), ren: () => this.startRen(), del: () => this.doDel(), undo: () => this.undo(),
        open: () => { const s = v.sel.slice(0, 5); s.forEach(i => this.openNode(i, s.length === 1 ? v : null)); }, opennew: () => this.open('explorer', { cwd: v.sel[0] }), openwith: () => this.openWith(v.sel[0]), zip: () => this.doZip(), unzip: () => this.doUnzip(), shortcut: () => this.shortcut(), props: () => this.props(v.sel), propscwd: () => this.props([v.cwd]), propsof: () => this.props([a]),
        empty: () => this.empty(), restoreSel: () => this.doRestore(v.sel.slice()), setwall: () => { this.set.wimg = this.fs.get(v.sel[0]).k; this.render(); this.toast('¡Listo! Esa foto ahora es tu fondo de escritorio.'); this.emit({ type: 'set', k: 'wall' }); }, wall: () => this.open('settings', { page: 'personal' }),
        np: () => this.np(a), npm: () => {
          const ta = w.el.querySelector('textarea'), s = ta.selectionStart !== ta.selectionEnd;
          this.menu(r.left, r.bottom + 2, a === 'file' ? [{ c: 'np:new', t: 'Nueva ventana' }, { c: 'np:open', t: 'Abrir…' }, { c: 'np:save', t: 'Guardar', k: 'Ctrl+S' }, { c: 'np:saveas', t: 'Guardar como…', k: 'Ctrl+Mayús+S' }, { c: 'np:print', t: 'Imprimir…', k: 'Ctrl+P' }, '-', { c: 'np:exit', t: 'Salir' }] : [{ c: 'np:undo', t: 'Deshacer', k: 'Ctrl+Z' }, '-', { c: 'np:cut', t: 'Cortar', k: 'Ctrl+X', on: s }, { c: 'np:copy', t: 'Copiar', k: 'Ctrl+C', on: s }, { c: 'np:paste', t: 'Pegar', k: 'Ctrl+V', on: !!this.hist[0] }, '-', { c: 'np:all', t: 'Seleccionar todo', k: 'Ctrl+A' }]); this.emit({ type: 'menu', name: 'np' + a });
        },
        hist: () => { const t = this.hist[+a]; this.closeFly(); this.addHist(t); const ta = this.npTa(); if (ta) { this.insert(ta, t); ta.focus(); this.emit({ type: 'tpaste', text: t, hist: true }); } }, emo: () => { const ta = this.npTa(); if (ta) { this.insert(ta, a); this.emit({ type: 'emoji', e: a }); } else this.toast('Abrí un programa para escribir primero.'); }
      };
      if (K[c]) K[c](); else Apps.cmd(this, c, a, w, r);
    },

    /* ---------- teclado ---------- */
    onKey(e) {
      if (!this.active || document.querySelector('.ovl')) return; const t = e.target;
      if (t.closest && t.closest('.side,.phead') && ['Enter', ' ', 'Tab'].includes(e.key)) return;
      if (['Control', 'Shift', 'Alt', 'AltGraph', 'Meta', 'Dead', 'CapsLock'].includes(e.key) || e.isComposing) return;
      const gr = e.getModifierState && e.getModifierState('AltGraph');
      if (this.key({ key: e.key, ctrl: (e.ctrlKey || e.metaKey) && !gr, shift: e.shiftKey, alt: e.altKey && !gr }, t)) e.preventDefault();
    },
    key(k, t) {
      t = t || document.activeElement; const K = k.key.length === 1 ? k.key.toLowerCase() : k.key; const w = this.fw;
      if (this.mode !== 'on') { if (K === 'Enter' || K === ' ') this.fullClick(this.full); return true; }
      if (this.sn) { if (K === 'Escape') this.endSnip(); return true; }
      const L = this.layers.lastElementChild;
      if (L) { if (K === 'Escape') { L._key(K); return true; } if (K === 'Enter' && !(t && t.matches && t.matches('button') && L.contains(t))) { L._key(K); return true; } return !!(k.ctrl && 'sp'.includes(K)); }
      if (k.alt && K === 'Tab') { this.altTab(k.shift ? -1 : 1); return true; }
      if (k.win) {
        const m = {
          e: () => { this.closeFly(); this.open('explorer', { cwd: 'pc' }); }, d: () => this.showDesk(), m: () => this.showDesk(), l: () => this.power('lock'), i: () => this.open('settings'), v: () => this.clipPanel(), '.': () => this.emoji(), s: () => k.shift ? this.snip() : this.startMenu(true), x: () => this.startMenu(),
          ArrowLeft: () => w && this.snap(w, 'left'), ArrowRight: () => w && this.snap(w, 'right'), ArrowUp: () => w && this.snap(w, 'max'), ArrowDown: () => { if (!w) return; if (w.max || w.snap) { w.max = false; w.snap = null; this.layout(); this.emit({ type: 'win', op: 'restore', app: w.app, id: w.id }); } else this.minimize(w); }
        };
        if (m[K]) m[K](); this.emit({ type: 'combo', k: 'win+' + (k.shift ? 'shift+' : '') + K }); return true;
      }
      if (k.alt && K === 'F4') { if (w) this.close(w); this.emit({ type: 'combo', k: 'alt+F4' }); return true; }
      if (k.ctrl && k.shift && K === 'Escape') { const x = this.wins.find(x => x.app === 'taskmgr'); if (x) this.focusWin(x); else this.open('taskmgr'); return true; }
      if (this.menusEl.firstChild && K === 'Escape') { this.closeMenus(); return true; }
      if (this.fly) {
        if (K === 'Escape') { this.closeFly(); this.focusEl(); return true; }
        if (this.fly === 'start') { if (K === 'Enter') { const b = this.flys.querySelector('.best'); if (b) b.click(); return true; } return false; }
      }
      const T = t && t.matches ? t : this.root;
      if (T.matches('.rin')) { if (K === 'Enter') { this.commitRen(); this.focusEl(); return true; } if (K === 'Escape') { this.ren = null; this.render(); this.focusEl(); return true; } return false; }
      if (T.matches('.xq')) { if (K === 'Escape') { this.winOf(T).s.q = ''; this.render(); this.focusEl(); return true; } if (K === 'Enter') { this.emit({ type: 'xsearch', q: T.value, enter: true }); return true; } return false; }
      if (T.matches('.addr')) {
        const s = this.winOf(T).s; if (K === 'Escape') { s.addr = false; this.render(); return true; } if (K !== 'Enter') return false;
        const cl = x => norm(x).replace(/\//g, '\\').replace(/\\+$/, ''); const want = cl(T.value); const all = ['pc', 'C', ...this.fs.all('C').map(x => x.id), ...(this.fs.plugged ? ['D', ...this.fs.all('D').map(x => x.id)] : [])]; const x = all.find(i => this.fs.get(i).dir && cl(this.fs.path(i)) === want);
        if (x) this.nav(s, x); else { this.toast('No se encuentra esa ruta. Revisá cómo está escrita.'); this.emit({ type: 'badaddr' }); } return true;
      }
      if (T.matches('.baddr,.bq')) { if (K !== 'Enter') return false; Apps.goUrl(this, this.winOf(T), T.value); return true; }
      if (w && w.app === 'notepad') {
        if (k.ctrl && k.shift && K === 's') { this.np('saveas'); return true; } const m = { s: 'save', p: 'print', a: 'all', c: 'copy', x: 'cut', v: 'paste', z: 'undo', n: 'new' }; if (k.ctrl && m[K]) { this.np(m[K]); return true; }
        if (!T.matches('textarea') && K.length === 1 && !k.ctrl && !k.alt) { const ta = this.npTa(); ta.focus(); this.insert(ta, k.key); return true; } return false;
      }
      if (T.matches('input,textarea,select')) return !!(k.ctrl && 'sp'.includes(K));
      if (w && w.app === 'photo' && (K === 'ArrowRight' || K === 'ArrowLeft')) { Apps.cmd(this, 'ph', K === 'ArrowRight' ? 'next' : 'prev', w); return true; }
      if (w && w.app === 'calc' && /^([0-9.,+\-*/=c]|Enter|Backspace|Escape)$/.test(K) && !k.ctrl) { Apps.cmd(this, 'ca', { Enter: '=', ',': '.', '*': '×', '/': '÷', '-': '−', Escape: 'C', c: 'C', Backspace: '⌫' }[K] || K, w); return true; }
      if (w && w.app !== 'explorer') return !!(k.ctrl && 'spf'.includes(K));
      const v = this.cv;
      if (k.ctrl) {
        if (k.shift && K === 'n') { this.newItem('dir'); return true; } const nop = () => 0;
        const m = { c: () => this.doCopy('copy'), x: () => this.doCopy('cut'), v: () => this.doPaste(), z: () => this.undo(), a: () => { v.sel = this.items(v).map(x => x.id).filter(i => i !== 'bin'); this.paintSel(v); this.emit({ type: 'select', how: 'all' }); }, f: () => { const q = w && w.el.querySelector('.xq'); if (q) q.focus(); }, e: () => { const q = w && w.el.querySelector('.xq'); if (q) q.focus(); }, s: nop, p: nop, d: () => this.doDel() }; if (m[K]) { m[K](); return true; } return false;
      }
      if (k.alt) { if (K === 'ArrowLeft') this.cmd('back'); else if (K === 'ArrowRight') this.cmd('fwd'); else if (K === 'ArrowUp') this.cmd('up'); else if (K === 'Enter' && v.sel.length) this.props(v.sel); else return false; return true; }
      if (K === 'F2') this.startRen(); else if (K === 'Delete') this.doDel(k.shift); else if (K === 'Enter') { if (v.sel.length) this.cmd('open'); else return false; } else if (K === 'Backspace') this.cmd('back');
      else if (K === 'Escape') { v.sel = []; if (this.clip && this.clip.op === 'cut') this.clip = null; this.render(); }
      else if (K.startsWith('Arrow')) {
        const L2 = this.items(v).map(x => x.id); if (!L2.length) return true; const i = L2.indexOf(v.sel[v.sel.length - 1]); const el = v.id === 'desk' ? this.deskEl : w.el.querySelector('.fv'); const its = [...el.querySelectorAll('.it')];
        const per = v.id === 'desk' || v.view === 'details' ? 1 : Math.max(1, its.filter(x => x.offsetTop === its[0].offsetTop).length); const n = clamp(i < 0 ? 0 : i + (K === 'ArrowRight' ? 1 : K === 'ArrowLeft' ? -1 : K === 'ArrowDown' ? per : -per), 0, L2.length - 1);
        if (k.shift && v.anchor) { const a = L2.indexOf(v.anchor); v.sel = L2.slice(Math.min(a, n), Math.max(a, n) + 1); if (n < a) v.sel.reverse(); } else { v.sel = [L2[n]]; v.anchor = L2[n]; } this.paintSel(v); const ni = el.querySelector(`.it[data-id="${L2[n]}"]`); if (ni) ni.scrollIntoView({ block: 'nearest' }); this.emit({ type: 'select', how: 'key' });
      } else return false;
      return true;
    },
    showDesk() {
      const any = this.wins.some(x => !x.min);
      if (any) { this.dm = this.wins.filter(x => !x.min).map(x => x.id); this.wins.forEach(x => { x.min = true; }); this.focus = null; this.av = 'desk'; } else this.wins.filter(x => (this.dm || []).includes(x.id)).sort((a, b) => a.z - b.z).forEach(x => this.focusWin(x, true));
      this.closeFly(); this.renderBar(); this.layout(); this.focusEl(); this.emit({ type: 'win', op: any ? 'desk' : 'undesk' });
    },
    altTab(d) {
      const L = this.wins.slice().sort((a, b) => b.z - a.z); if (!L.length) { this.toast('No hay ventanas abiertas para cambiar.'); return; } if (!this.at) this.at = { L: L.map(w => w.id), i: 0 };
      this.at.i = (this.at.i + d + this.at.L.length) % this.at.L.length; this.fly = 'at'; this.flys.innerHTML = `<div class="fly atab">${this.at.L.map((id, i) => { const w = this.wins.find(w => w.id === id); return `<div class="${i === this.at.i ? 'on' : ''}" data-at="${w.app}">${I[w.app]}<span>${esc(this.title(w))}</span></div>`; }).join('')}</div>`; this.emit({ type: 'alttab' });
    },
    altUp() { if (!this.at) return; const w = this.wins.find(x => x.id === this.at.L[this.at.i]); this.at = null; this.closeFly(); if (w) { this.focusWin(w, true); this.renderBar(); this.layout(); this.focusEl(); this.emit({ type: 'win', op: 'focus', app: w.app, id: w.id, via: 'alttab' }); } },

    /* ---------- bloqueo, suspensión, apagado ---------- */
    power(a) {
      this.closeFly(); this.closeMenus(); const F = this.full; F.hidden = false;
      if (a === 'lock') { this.mode = 'lock'; F.className = 'full lock'; F.innerHTML = `<div><h1>${now()}</h1><p>Cuenta de 4°B</p><button data-f="in">Iniciar sesión</button><small>En tu compu acá te pediría la contraseña o el PIN.</small></div>`; }
      else if (a === 'sleep') { this.mode = 'sleep'; F.className = 'full black'; F.innerHTML = '<p>La compu está suspendida.<br>Hacé clic o apretá una tecla para despertarla.</p>'; }
      else {
        this.mode = a; F.className = 'full black'; F.innerHTML = `<div class="spin"></div><p>${a === 'off' ? 'Apagando…' : 'Reiniciando…'}</p>`;
        this.after(1300, () => {
          this.wins.forEach(w => w.el.remove()); this.wins = []; this.focus = null; this.av = 'desk'; this.clip = null; if (this.set.upd === 'reboot') this.set.upd = 'ok'; this.render();
          if (a === 'off') { this.mode = 'offd'; F.innerHTML = `<button class="pwb" data-f="on" aria-label="Encender">${I.power}</button><p>La compu está apagada. Apretá el botón para encenderla.</p>`; this.emit({ type: 'off' }); } else { this.power('lock'); this.emit({ type: 'restarted' }); }
        });
      }
      const ae = document.activeElement; if (ae && this.root.contains(ae)) ae.blur(); this.emit({ type: 'power', a });
    },
    fullClick(t) {
      if (this.mode === 'sleep') { this.power('lock'); this.emit({ type: 'wake' }); }
      else if (this.mode === 'lock') { this.mode = 'on'; this.full.hidden = true; this.full.innerHTML = ''; this.focusEl(); this.emit({ type: 'unlock' }); }
      else if (this.mode === 'offd' && (t === this.full || t.closest('[data-f=on]'))) { this.power('lock'); this.emit({ type: 'poweron' }); }
    },

    /* ---------- recortes ---------- */
    snip() {
      this.closeFly(); this.closeMenus(); this.endSnip(); const e = document.createElement('div'); e.className = 'snip'; e.innerHTML = '<div class="snb"><span>Arrastrá para marcar lo que querés capturar</span><button data-sn="all">Pantalla completa</button><button data-sn="x" aria-label="Cancelar">✕</button></div><i></i>'; this.root.appendChild(e); this.sn = { el: e };
      e.addEventListener('pointerdown', ev => { if (ev.target.closest('[data-sn]')) return; ev.preventDefault(); this.sn.x0 = ev.clientX; this.sn.y0 = ev.clientY; this.sn.m = null; });
      e.addEventListener('click', ev => { const b = ev.target.closest('[data-sn]'); if (b) { if (b.dataset.sn === 'all') this.shot(); else { this.endSnip(); this.emit({ type: 'snipx' }); } } }); this.emit({ type: 'snip' });
    },
    snMove(e) { const R = this.root.getBoundingClientRect(), s = this.sn, i = s.el.lastElementChild; s.m = [Math.abs(e.clientX - s.x0), Math.abs(e.clientY - s.y0)]; Object.assign(i.style, { left: Math.min(s.x0, e.clientX) - R.left + 'px', top: Math.min(s.y0, e.clientY) - R.top + 'px', width: s.m[0] + 'px', height: s.m[1] + 'px' }); },
    snUp() { const s = this.sn; if (s.m && s.m[0] > 20 && s.m[1] > 20) this.shot(); else { delete s.x0; this.toast('Arrastrá un poco más para marcar un rectángulo.'); this.emit({ type: 'snipsmall' }); } },
    endSnip() { if (this.sn) this.sn.el.remove(); this.sn = null; },
    shot() {
      this.endSnip(); const d = this.fs.child('pics', 'Capturas de pantalla'); const pid = d ? d.id : this.fs.add('pics', 'Capturas de pantalla', { dir: true }); const id = this.fs.add(pid, this.fs.uniq(pid, 'Captura.png'), { k: 'captura', size: 340000 });
      this.render(); this.toast('Captura copiada y guardada en Imágenes › Capturas de pantalla', I.snip); this.emit({ type: 'shot', id });
    }
  };
  Object.assign(OS.prototype, M);
})();
