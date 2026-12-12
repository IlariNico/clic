/* Pruebas automáticas con eventos reales del DOM. En la consola: await TEST.all() */
(function () {
  const sleep = ms => new Promise(r => setTimeout(r, ms)); const $ = s => document.querySelector(s);
  const errs = []; window.addEventListener('error', e => errs.push(e.message)); window.addEventListener('unhandledrejection', e => errs.push(String(e.reason)));
  const ce = console.error; console.error = (...a) => { errs.push(a.map(String).join(' ')); ce(...a); };
  const wait = async (f, ms = 1500) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await sleep(10); return f(); };
  const solve = async st => { if (st.type === 'quiz') $(`.t-quiz [data-q="${st.answer}"]`).click(); else if (st.type === 'do') { APP.demoFast = true; APP.os.fast = true; const d = new Driver(APP.os); await st.solve(d, APP.ctx()); await wait(() => APP.done, 300); } };
  const next = async () => { $('[data-t=next]').click(); await sleep(6); };
  const TEST = {
    errs,
    /* recorre todas las lecciones: cada paso empieza sin aprobar, tiene algo para marcar, rechaza un quiz mal respondido y se puede resolver */
    async lessons(from = 0, to = LESSONS.length - 1) {
      const bad = []; let n = 0;
      for (let i = from; i <= to; i++) {
        APP.start(i); await sleep(15); const L = LESSONS[i];
        for (let k = 0; k < L.steps.length; k++) {
          const st = APP.step, id = `${i + 1}.${k + 1} ${st.title}`; n++;
          try {
            if (APP.done) bad.push(id + ': aprobado al entrar');
            if (st.type !== 'info' && !(st.hints || []).length) bad.push(id + ': sin pistas');
            if (st.type === 'do') { let r; try { r = st.check(APP.ctx({ type: 'none' })); } catch (e) { r = 'EXC ' + e.message; } if (r) bad.push(`${id}: check sin hacer nada = ${r}`); }
            if (st.show) { APP.spotSels = st.show; if (!APP.spotEls().length) bad.push(id + ': Mostrame dónde no marca nada'); APP.spotSels = null; }
            if (st.type === 'quiz') { const w = st.options.findIndex((_, j) => j !== st.answer); $(`.t-quiz [data-q="${w}"]`).click(); if (!$('.t-fb .err')) bad.push(id + ': quiz mal sin aviso'); }
            await solve(st); if (st.type !== 'info' && !APP.done) bad.push(id + ': no se resolvió. ' + $('.t-fb').innerText.replace(/\s+/g, ' ').slice(0, 160));
          } catch (e) { bad.push(id + ': ' + e.message); }
          if (st.type !== 'info' && !APP.done) APP.done = true; await next();
        }
        if (!$('.ovl .big-stars')) bad.push(`${i + 1}: no terminó`); document.querySelectorAll('.ovl').forEach(o => o.remove());
      }
      APP.go('home'); return { n, bad, errs: errs.slice() };
    },
    /* equivocarse hace aparecer ayuda sola, sin restar estrellas; y "Mostrame cómo" y "Reiniciar paso" funcionan aunque haya hecho lío */
    async help(from = 0, to = LESSONS.length - 1) {
      const bad = []; let n = 0; APP.demoFast = true; APP.os.fast = true;
      for (let i = from; i <= to; i++) {
        APP.start(i); await sleep(15);
        for (let k = 0; k < LESSONS[i].steps.length; k++) {
          const st = APP.step, id = `${i + 1}.${k + 1} ${st.title}`; if (st.type === 'info') { await next(); continue; } n++;
          const h = () => $('.t-hints').children.length + (APP.spotSels ? 1 : 0); APP.fail('x'); if (h()) bad.push(id + ': ayuda al primer error'); APP.fail('x'); if (!h()) bad.push(id + ': sin ayuda al segundo'); APP.fail('x'); APP.fail('x'); if (st.type === 'do' && !$('.fb-demo')) bad.push(id + ': no ofrece mostrarlo');
          if (APP.stats.hints + APP.stats.shows) bad.push(id + ': la ayuda automática restó estrellas');
          if (st.type === 'do') {
            // lío: cerrar ventanas, desordenar la selección y abrir menús
            const before = APP.os.fs.snap(); APP.mode = 'lio'; APP.os.wins.slice().forEach(w => APP.os.close(w, true)); APP.os.startMenu(); APP.os.set.dark = !APP.os.set.dark; APP.os.fs.kids('docs').forEach(x => APP.os.fs.del(x.id)); APP.os.render(); APP.mode = 'lesson';
            $('[data-t=reset]').click(); await sleep(5); if (APP.os.fs.snap() !== before) bad.push(id + ': Reiniciar paso no restauró los archivos');
            await APP.demo(); await wait(() => APP.done, 300); if (!APP.done) { bad.push(id + ': Mostrame cómo falló: ' + (APP.demoErr && APP.demoErr.message)); APP.done = true; }
          } else await solve(st);
          await next();
        }
        document.querySelectorAll('.ovl').forEach(o => o.remove());
      }
      APP.go('home'); return { n, bad, errs: errs.slice() };
    },
    /* errores típicos: el juego no aprueba y explica qué pasó */
    async mistakes() {
      const bad = []; APP.demoFast = true;
      const to = async (l, k) => { APP.start(l - 1); APP.os.fast = true; await sleep(10); for (let j = 1; j < k; j++) { await solve(APP.step); if (APP.step.type !== 'info' && !APP.done) throw new Error(`no llegó a ${l}.${k}`); await next(); } return new Driver(APP.os); };
      const C = [
        ['menú en el lugar equivocado', 1, 5, d => d.rcBlank(), /fondo vacío/],
        ['mover en vez de agrandar', 2, 5, d => d.dragBy('.win.notepad .tt', 40, 30), /esquina/],
        ['cerrar en vez de minimizar', 2, 6, d => d.click('.win.notepad [data-c=close]'), /rayita/],
        ['cuenta equivocada', 3, 4, async d => { for (const k of ['2', '4', '+', '6', '=']) await d.click(`.win.calc [data-c="ca:${k}"]`); }, /30/],
        ['minúsculas', 4, 2, d => d.type('anuario 4b'), /mayúsculas/],
        ['nombre equivocado', 6, 2, async d => { await d.cmd('m:new'); await d.menu('newdir'); await d.ren('Fotitos'); }, /Fotitos/],
        ['guardar en otro lugar', 6, 9, async d => { await d.key('s', { ctrl: true }); await d.click('.sav [data-go1=docs]'); await d.click('.sav .pri'); }, /Tapa/],
        ['archivo equivocado', 7, 4, d => d.openIt('Frases.txt'), /mp3/],
        ['cortar en vez de copiar', 9, 2, async d => { await d.item('Lago.jpg'); await d.key('x', { ctrl: true }); }, /copiar/],
        ['pegar en otra carpeta', 9, 3, async d => { await d.go('pics'); await d.key('v', { ctrl: true }); }, /Imágenes/],
        ['copiar en vez de cortar', 9, 5, async d => { await d.go('down'); await d.item('Nieve.jpg'); await d.key('c', { ctrl: true }); await d.go('docs', 'Anuario 4B', 'Fotos'); await d.key('v', { ctrl: true }); }, /cortar/],
        ['reemplazar en vez de conservar', 9, 8, async d => { await d.go('down'); await d.item('Lago.jpg'); await d.key('c', { ctrl: true }); await d.go('docs', 'Anuario 4B', 'Fotos'); await d.key('v', { ctrl: true }); await d.dlg('replace'); }, /Reemplazar/],
        ['borrar otra foto', 10, 2, async d => { await d.item('Lago.jpg'); await d.key('Delete'); }, /Ctrl \+ Z/],
        ['dirección inexistente', 13, 3, async d => { await d.click('.win.foc .baddr'); await d.type('anuario.com\n'); }, /otra página/],
        ['tocar el anuncio', 13, 6, d => d.click('.win.foc .sr a, .win.foc .sr button'), /anuncio/i],
        ['abrir otro correo', 14, 2, d => d.click('.ml[data-mail=m3]'), /Laura/]
      ];
      for (const [n, l, k, f, re] of C) try { const d = await to(l, k); await f(d); await sleep(120); const t = $('.t-fb').innerText; if (APP.done) bad.push(n + ': aprobó igual'); else if (!re.test(t)) bad.push(`${n}: mensaje "${t.slice(0, 120)}"`); } catch (e) { bad.push(n + ': ' + e.message); }
      APP.go('home'); return { n: C.length, bad };
    },
    /* clics y teclas al azar en la práctica libre: no tiene que romperse nada */
    async fuzz(n = 1500, seed = 7) {
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], e0 = errs.length; APP.practice(); APP.os.fast = true; await sleep(20); const os = APP.os, d = new Driver(os); const log = []; let hechos = 0;
      const KS = [['c', 1], ['v', 1], ['x', 1], ['z', 1], ['a', 1], ['s', 1], ['Delete'], ['Enter'], ['Escape'], ['F2'], ['Backspace'], ['ArrowRight'], ['Tab']];
      for (let i = 0; i < n; i++) {
        const r = rnd(); try {
          if (r < 0.62) { const L = [...os.root.querySelectorAll('button,[data-c],.it,input,.mi,.sd')].filter(x => x.offsetParent && !x.disabled); if (!L.length) continue; const x = pick(L); log.push((x.dataset.c || x.dataset.name || x.className) + ''); await (r < 0.4 ? d.click(x) : r < 0.5 ? d.dbl(x) : d.rc(x)); }
          else if (r < 0.75) { const L = [...os.root.querySelectorAll('.it')], x = pick(L); if (x) { log.push('drag ' + x.dataset.name); await d.drag(x, pick(L)); } }
          else if (r < 0.95) { const [k, c] = pick(KS); log.push('key ' + k); await d.key(k, { ctrl: !!c }); }
          else await d.type('ab '); hechos++;
        } catch (e) { if (!/Tapado|No encuentro|No hay dónde|deshabilitado|desactivado|visible/i.test(e.message)) errs.push('fuzz: ' + e.message + ' tras ' + log.slice(-4).join(' | ')); }
        if (errs.length > e0) { errs.push('fuzz log: ' + log.slice(-6).join(' | ')); break; }
        const F = os.fs; if (i % 50 === 0) for (const x of F.all('C')) if (!F.get(x.parent)) { errs.push('fuzz: huérfano ' + x.name); break; }
      }
      APP.go('home'); return { n, pasos: log.length, hechos, errs: errs.slice(e0) };
    },
    async all() { const a = await this.lessons(), b = await this.help(), m = await this.mistakes(), z = await this.fuzz(); const r = { pasos: a.n, conAyuda: b.n, errores: m.n, azar: z.hechos, lecciones: LESSONS.length, bad: [...a.bad, ...b.bad, ...m.bad], errs: errs.slice() }; r.ok = !r.bad.length && !r.errs.length; window.__res = r; return r; }
  };
  window.TEST = TEST;
})();
