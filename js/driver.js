/* Maneja el escritorio con eventos reales del DOM.
   Lo usan "Mostrame cómo" (con cursor animado) y las pruebas automáticas. */
(function () {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const KN = { ctrl: 'Ctrl', shift: 'Mayús', alt: 'Alt', win: 'Win', Enter: 'Enter', Delete: 'Supr', Escape: 'Esc', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Backspace: '⌫' };
  class Driver {
    constructor(os, o = {}) { this.os = os; this.demo = !!o.demo; }
    async wait(ms) { await sleep(this.demo ? ms : 3); }
    q(s) {
      if (typeof s !== 'string') return s; const L = [...document.querySelectorAll(s)].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.height; });
      const z = e => { const w = e.closest('.win'); return w ? +w.style.zIndex : 0; }; return L.sort((a, b) => z(b) - z(a))[0];
    }
    at(x, y) { return document.elementsFromPoint(x, y).find(e => !e.closest('.demo-veil,.demo-banner,.fcur,.spot,.keyb,#confetti,.dghost')); }
    async move(x, y) {
      if (!this.demo) return; if (!this.cur) { this.cur = document.createElement('div'); this.cur.className = 'fcur'; this.cur.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 2l7 19 2.600-7.400L20 11z" fill="#fff" stroke="#14304A" stroke-width="1.6" stroke-linejoin="round"/></svg>'; this.cur.style.left = innerWidth / 2 + 'px'; this.cur.style.top = innerHeight / 2 + 'px'; document.body.appendChild(this.cur); await sleep(40); }
      this.cur.style.left = x - 3 + 'px'; this.cur.style.top = y - 2 + 'px'; await sleep(560);
    }
    async point(s, o = {}) {
      const el = this.q(s); if (!el) throw new Error('No encuentro ' + (typeof s === 'string' ? s : 'el elemento'));
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const b = el.getBoundingClientRect(); const x = b.left + b.width * (o.fx ?? 0.5), y = b.top + b.height * (o.fy ?? 0.5); await this.move(x, y);
      const h = this.at(x, y); if (!h || !(el.contains(h) || h.contains(el))) throw new Error('Tapado: ' + (typeof s === 'string' ? s : el.className) + ' por ' + (h && (h.className || h.tagName))); return { el: el.contains(h) ? h : el, x, y };
    }
    fire(el, t, x, y, o = {}) { const C = t.startsWith('pointer') ? PointerEvent : MouseEvent; return el.dispatchEvent(new C(t, { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0, buttons: t.endsWith('up') ? 0 : 1, pointerType: 'mouse', isPrimary: true, ctrlKey: !!o.ctrl, shiftKey: !!o.shift, ...(o.button ? { button: o.button } : {}) })); }
    ripple() { if (this.cur) { this.cur.classList.remove('click'); void this.cur.offsetWidth; this.cur.classList.add('click'); } }
    press(p, o) {
      const btn = p.el.closest('button'); if (btn && btn.disabled) throw new Error('Botón desactivado: ' + (btn.title || btn.textContent)); this.ripple();
      const ok = this.fire(p.el, 'pointerdown', p.x, p.y, o); const f = p.el.closest('input,textarea,select,button,[tabindex]'); if (ok && f && f !== document.activeElement) f.focus({ preventScroll: true });
      this.fire(p.el, 'pointerup', p.x, p.y, o); (p.el.isConnected ? p.el : this.at(p.x, p.y)).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: p.x, clientY: p.y, ctrlKey: !!o.ctrl, shiftKey: !!o.shift }));
    }
    async click(s, o = {}) { const p = await this.point(s, o); if (o.ctrl || o.shift) this.keys([o.ctrl && 'ctrl', o.shift && 'shift', 'clic']); this.press(p, o); await this.wait(380); }
    async dbl(s, o = {}) { const p = await this.point(s, o); this.press(p, o); await this.wait(120); this.press({ ...p, el: this.at(p.x, p.y) }, o); await this.wait(650); }
    async rc(s, o = {}) { const p = await this.point(s, o); this.ripple(); this.fire(p.el, 'pointerdown', p.x, p.y, { button: 2 }); this.fire(p.el, 'contextmenu', p.x, p.y, { button: 2 }); await this.wait(650); }
    /* clic derecho en un lugar vacío de la vista actual */
    blank() { const v = this.os.cv; const el = v.id === 'desk' ? this.os.deskEl : this.os.wins.find(w => w.id === v.id).el.querySelector('.fv'); const b = el.getBoundingClientRect(); for (let y = b.bottom - 14; y > b.top; y -= 16) for (let x = b.right - 30; x > b.left; x -= 24) { const h = this.at(x, y); if (h === el) return { el, x, y }; } throw new Error('Sin lugar vacío'); }
    async rcBlank() { const p = this.blank(); await this.move(p.x, p.y); this.ripple(); this.fire(p.el, 'pointerdown', p.x, p.y, { button: 2 }); this.fire(p.el, 'contextmenu', p.x, p.y, { button: 2 }); await this.wait(650); }
    async clickBlank() { const p = this.blank(); await this.move(p.x, p.y); this.press(p, {}); await this.wait(300); }
    async dragTo(p, x, y, o = {}) {
      this.ripple(); this.fire(p.el, 'pointerdown', p.x, p.y, o); const n = this.demo ? 34 : 4; if (this.cur) this.cur.classList.add('drag');
      for (let i = 1; i <= n; i++) { const X = p.x + (x - p.x) * i / n, Y = p.y + (y - p.y) * i / n; if (this.cur) { this.cur.style.left = X - 3 + 'px'; this.cur.style.top = Y - 2 + 'px'; } this.fire(document.body, 'pointermove', X, Y, o); await sleep(this.demo ? 24 : 1); }
      await this.wait(420); this.fire(document.body, 'pointerup', x, y, o); if (this.cur) this.cur.classList.remove('drag'); await this.wait(500);
    }
    async drag(s, t, o = {}) { const el = this.q(t); if (!el) throw new Error('No encuentro destino ' + t); const b = el.getBoundingClientRect(); await this.dragTo(await this.point(s, { fy: 0.35 }), b.left + b.width * (o.tx ?? 0.5), b.top + b.height * (o.ty ?? 0.5), o); }
    async dragBy(s, dx, dy, o = {}) { const p = await this.point(s, o); await this.dragTo(p, p.x + dx, p.y + dy, o); }
    /* accesos por nombre, en la vista con foco */
    it(name) { const v = this.os.cv; const root = v.id === 'desk' ? this.os.deskEl : this.os.wins.find(w => w.id === v.id).el; const e = root.querySelector(`.fv .it[data-name="${name}"], .desk > .it[data-name="${name}"]`) || [...root.querySelectorAll('.it')].find(i => i.dataset.name === name); if (!e) throw new Error('No veo "' + name + '"'); return e; }
    item(n, o) { return this.click(this.it(n), { fy: 0.4, ...o }); }
    openIt(n) { return this.dbl(this.it(n), { fy: 0.4 }); }
    rcItem(n) { return this.rc(this.it(n), { fy: 0.4 }); }
    menu(c) { return this.click(`.menus [data-c="${c}"]`); }
    async sub(t) { const e = [...document.querySelectorAll('.menus .msub > .mi')].find(x => x.querySelector('span').textContent === t); await this.click(e); }
    cmd(c) { return this.click(`.win.foc [data-c="${c}"]`); }
    side(id) { return this.click(`.win.foc .sd[data-side="${id}"]`); }
    app(a) { return this.click(`.taskbar [data-app="${a}"]`); }
    dlg(v) { return this.click(`.layer:last-child footer [data-d="${v}"], .layer:last-child .db [data-d="${v}"]`); }
    async start(q, pick) { if (this.os.fly !== 'start') await this.click('.taskbar [data-c=start]'); else this.os.focusEl(); if (q) { await this.type(q); await this.wait(500); await this.click(pick || '.start .best'); } }
    /* ir a una carpeta: abre el Explorador si hace falta */
    async go(id, ...path) { const os = this.os; let w = os.fw; if (!w || w.app !== 'explorer') { w = os.wins.find(x => x.app === 'explorer'); if (w && !w.min) await this.click(w.el.querySelector('.tt')); else await this.app('explorer'); } if (os.cv.cwd !== id) await this.side(id); for (const p of path) await this.openIt(p); }
    keys(a) { if (!this.demo) return; a = a.filter(Boolean); document.querySelectorAll('.keyb').forEach(e => e.remove()); const e = document.createElement('div'); e.className = 'keyb'; e.innerHTML = a.map(k => `<kbd>${KN[k] || (k.length === 1 ? k.toUpperCase() : k)}</kbd>`).join('+'); document.body.appendChild(e); setTimeout(() => e.remove(), 1300); }
    async key(k, o = {}) {
      this.keys([o.ctrl && 'ctrl', o.shift && 'shift', o.alt && 'alt', k]); await this.wait(750); const t = document.activeElement || document.body;
      t.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ctrlKey: !!o.ctrl, shiftKey: !!o.shift, altKey: !!o.alt })); await this.wait(350);
    }
    /* teclado en pantalla: d.vk('win', 'e') */
    async vk(...ks) { if (document.querySelector('.vk').hidden) await this.click('[data-x=vk]'); for (const k of ks) await this.click(`.vk [data-k="${k}"]`); await this.wait(300); }
    async type(txt) {
      for (const ch of txt) {
        const t = document.activeElement; if (!t || !t.matches('input,textarea')) throw new Error('No hay dónde escribir'); const a = t.selectionStart, b = t.selectionEnd;
        if (ch === '\n' && t.matches('input')) { await this.key('Enter'); continue; }
        if (!t.dispatchEvent(new KeyboardEvent('keydown', { key: ch === '\n' ? 'Enter' : ch, bubbles: true, cancelable: true }))) continue;
        t.value = t.value.slice(0, a) + ch + t.value.slice(b); t.setSelectionRange(a + 1, a + 1); t.dispatchEvent(new Event('input', { bubbles: true })); if (this.demo) await sleep(45);
      }
      await this.wait(250);
    }
    async ren(name) { const i = document.querySelector('.rin'); if (!i || document.activeElement !== i) throw new Error('El nombre no quedó listo para escribir'); await this.type(name); await this.key('Enter'); }
    async set(s, v) { const p = await this.point(s); const e = p.el.closest('input,select'); e.value = v; e.dispatchEvent(new Event(e.matches('select') ? 'change' : 'input', { bubbles: true })); await this.wait(450); }
    done() { if (this.cur) this.cur.remove(); this.cur = null; document.querySelectorAll('.keyb').forEach(e => e.remove()); }
  }
  window.Driver = Driver;
})();
