/* App: pantallas, tutor paso a paso, ayudas, teclado en pantalla y progreso */
(function () {
  const $ = s => document.querySelector(s), esc = OS.esc;
  const KEY = 'clic-progreso-v1';
  const store = {
    load() { try { return Object.assign({ done: {}, name: '' }, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return { done: {}, name: '' }; } },
    save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* sin almacenamiento */ } }
  };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const CHEERS = ['¡Eso!', '¡Muy bien!', '¡Genial!', '¡Perfecto!', '¡Te salió!', '¡Excelente!', '¡Así se hace!', '¡Qué bien!'];

  /* ---------- Carpi, la carpincho ---------- */
  function carpi(mood = 'idle') {
    const O = '#3B2316';
    const eye = mood === 'happy' ? `<path d="M42 45q5-7 10 0M74 45q5-7 10 0" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`
      : `<circle cx="47" cy="44" r="${mood === 'oops' ? 5.5 : 4.6}" fill="${O}"/><circle cx="79" cy="44" r="${mood === 'oops' ? 5.5 : 4.6}" fill="${O}"/><circle cx="48.500" cy="42.300" r="1.600" fill="#fff"/><circle cx="80.500" cy="42.300" r="1.600" fill="#fff"/>${mood === 'oops' ? `<path d="M39 34l10 3M87 34l-10 3" stroke="${O}" stroke-width="3" stroke-linecap="round"/>` : mood === 'think' ? `<path d="M74 34l11-2" stroke="${O}" stroke-width="3" stroke-linecap="round"/>` : ''}`;
    const mouth = mood === 'happy' ? `<path d="M53 73q10 13 20 0z" fill="#8C2F2A"/>` : mood === 'oops' ? `<ellipse cx="63" cy="77" rx="5" ry="4" fill="#8C2F2A"/>` : `<path d="M55 74q8 6 16 0" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`;
    return `<svg class="carpi" viewBox="0 0 126 124" role="img" aria-label="Carpi, la carpincho"><path d="M18 122q-4-40 45-40t45 40z" fill="#A8693C"/><ellipse cx="33" cy="24" rx="9" ry="10" fill="#8A522C"/><ellipse cx="93" cy="24" rx="9" ry="10" fill="#8A522C"/><ellipse cx="33" cy="25" rx="4.500" ry="5.500" fill="#E9B48C"/><ellipse cx="93" cy="25" rx="4.500" ry="5.500" fill="#E9B48C"/><rect x="24" y="17" width="78" height="76" rx="34" fill="#C08350"/><rect x="36" y="50" width="54" height="40" rx="19" fill="#D9A273"/><ellipse cx="54" cy="59" rx="3.200" ry="4" fill="${O}"/><ellipse cx="72" cy="59" rx="3.200" ry="4" fill="${O}"/>${eye}${mouth}<path d="M24 92q39 15 78 0l3 12q-42 15-84 0z" fill="#E4572E"/><path d="M84 99l15 4-3 19-12-3z" fill="#C94420"/><circle cx="63" cy="12" r="10" fill="#FF9F2E"/><path d="M63 4q4-5 9-3-2 5-9 3z" fill="#3F8F4F"/></svg>`;
  }
  const star = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 2.500l2.900 6 6.600.800-4.900 4.600 1.300 6.500L12 17.200l-5.900 3.200 1.300-6.500L2.500 9.300l6.600-.800z" fill="${on ? '#FFC02E' : '#fff'}" stroke="${on ? '#B97F00' : '#93A5B5'}" stroke-width="1.300"/></svg>`;
  const stars = n => [1, 2, 3].map(i => star(i <= n)).join('');

  function confetti(n = 60) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cv = $('#confetti'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv); }
    const W = cv.width = innerWidth, H = cv.height = innerHeight, ctx = cv.getContext('2d'); const cols = ['#E4572E', '#FFCF4D', '#1F8A5B', '#1C6FB8', '#A9DDF3', '#C08350'];
    const ps = Array.from({ length: n }, () => ({ x: W * (0.25 + Math.random() * 0.5), y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: pick(cols) }));
    const t0 = performance.now(); cancelAnimationFrame(confetti.raf);
    const frame = t => {
      ctx.clearRect(0, 0, W, H); ps.forEach(p => { p.vy += 0.42; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); ctx.restore(); });
      if (t - t0 < 2000) confetti.raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
    };
    confetti.raf = requestAnimationFrame(frame);
  }

  const k = (...a) => a.map(x => `<kbd>${x}</kbd>`).join('+'); const tb = L => `<table>${L.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`;
  const CHEAT = `<h2>Machete de la compu</h2><p>Todo esto funciona igual en Windows 10 y 11.</p><div class="cg">
    <section><h3>Con archivos</h3>${tb([[k('Ctrl', 'C'), 'Copiar'], [k('Ctrl', 'X'), 'Cortar (para mover)'], [k('Ctrl', 'V'), 'Pegar'], [k('Ctrl', 'Z'), 'Deshacer'], [k('Ctrl', 'E') + ' o ' + k('Ctrl', 'A'), 'Seleccionar todo'], [k('Ctrl') + ' + clic', 'Elegir de a uno'], [k('Mayús') + ' + clic', 'Elegir una fila seguida'], [k('F2'), 'Cambiar el nombre'], [k('Supr'), 'Mandar a la papelera'], [k('Ctrl', 'Mayús', 'N'), 'Carpeta nueva']])}</section>
    <section><h3>Con ventanas</h3>${tb([[k('Alt', 'Tab'), 'Cambiar de programa'], [k('Alt', 'F4'), 'Cerrar el programa'], [k('Win', 'D'), 'Ver el escritorio'], [k('Win', '←') + ' ' + k('Win', '→'), 'Ventana a media pantalla'], [k('Win', 'E'), 'Abrir el Explorador'], [k('Win', 'I'), 'Abrir Configuración'], [k('Win', 'L'), 'Bloquear la compu'], [k('Win', 'V'), 'Historial de lo copiado'], [k('Win', '.'), 'Emojis'], [k('Win', 'Mayús', 'S'), 'Captura de una parte'], [k('Ctrl', 'Mayús', 'Esc'), 'Administrador de tareas']])}</section>
    <section><h3>Tipos de archivo</h3>${tb([['.jpg .png', 'Fotos e imágenes'], ['.mp3', 'Música y audios'], ['.mp4', 'Videos'], ['.docx', 'Texto de Word'], ['.xlsx', 'Planilla de Excel'], ['.pptx', 'Presentación de PowerPoint'], ['.pdf', 'Documento para leer o imprimir'], ['.txt', 'Texto simple'], ['.zip', 'Varios archivos comprimidos en uno'], ['.exe', 'Programa: abrilo solo si sabés de dónde viene']])}</section>
    <section><h3>¿Dónde está?</h3>${tb([['Lo que bajaste de internet', 'Descargas'], ['Tus trabajos', 'Documentos'], ['Capturas de pantalla', 'Imágenes → Capturas de pantalla'], ['Lo que borraste', 'Papelera de reciclaje'], ['El pendrive', 'Este equipo → D: (o E:, F:)'], ['No sé dónde lo guardé', 'Inicio y escribí el nombre']])}</section>
    <section><h3>Si algo falla</h3>${tb([['Un programa no responde', k('Ctrl', 'Mayús', 'Esc') + ' → Finalizar tarea'], ['No hay internet', 'Mirá el Wi-Fi y el modo avión'], ['No hay sonido', 'Ícono del parlante, abajo a la derecha'], ['Me equivoqué', k('Ctrl', 'Z')], ['Borré algo', 'Papelera → Restaurar'], ['Nada funciona', 'Guardá y reiniciá']])}</section>
    <section><h3>Reglas de oro</h3>${tb([['Guardá seguido', k('Ctrl', 'S') + ' o ' + k('Ctrl', 'G') + ', según el programa'], ['Copia de lo importante', 'En un pendrive o en la nube'], ['Tu contraseña', 'No se le da a nadie'], ['Premios y apuros', 'Si es demasiado bueno, es un engaño'], ['Expulsá el pendrive', 'Antes de sacarlo']])}</section></div>`;

  /* ---------- App ---------- */
  class App {
    constructor() {
      this.st = store.load(); this.os = new OS($('#osroot')); this.os.on(a => this.onAction(a));
      document.querySelectorAll('[data-ic]').forEach(e => { e.innerHTML = Icons[e.dataset.ic]; });
      this.T = { who: $('.celi-host'), bubble: $('.bubble'), count: $('.t-count'), dots: $('.dots'), title: $('.t-title'), text: $('.t-text'), quiz: $('.t-quiz'), tip: $('.t-tip'), fb: $('.t-fb'), hints: $('.t-hints'), hint: $('[data-t=hint]'), show: $('[data-t=show]'), demo: $('[data-t=demo]'), reset: $('[data-t=reset]'), next: $('[data-t=next]'), wait: $('.waitnote'), help: $('.t-help'), scroll: $('.t-scroll') };
      this.mods = {}; this.vkInit(); this.bind(); this.heroArt(); this.go('home');
    }
    bind() {
      document.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('[data-go]'); if (!b) return; const v = b.dataset.go;
        if (v === 'home') this.go('home'); else if (v === 'practice') this.practice(); else if (v === 'cheat') this.cheat(); else if (v === 'continue') this.start(this.nextLesson()); else this.start(+v);
      });
      $('.side').addEventListener('click', e => {
        const q = e.target.closest('[data-q]'); if (q) { this.answer(+q.dataset.q, q); return; } const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t;
        if (t === 'hint') this.hint(); else if (t === 'show') this.showMe(); else if (t === 'demo') this.demo(); else if (t === 'next') this.next(); else if (t === 'reset') this.reset();
      });
      // después de usar los botones de ayuda, el teclado vuelve al escritorio
      $('.side').addEventListener('click', () => { if (this.os.active && !this.demoRunning && !$('.ovl')) this.os.focusEl(); });
      $('[data-x=vk]').addEventListener('click', () => this.vkShow($('.vk').hidden));
      window.addEventListener('resize', () => { if (this.spotSels) this.drawSpot(); });
    }
    heroArt() {
      const t = kk => `<span class="thumb">${scene(kk)}</span>`;
      $('#hero-art').innerHTML = `<div class="mw mw1"><header>${Icons.folderFull}Anuario 4B<i>─☐✕</i></header><div class="mwg"><div>${Icons.folderFull}Textos</div><div>${Icons.folder}Música</div><div class="s">${t('grupo')}Foto grupal</div><div>${t('lago')}Lago</div><div>${t('fogata')}Fogata</div><div>${t('nieve')}Nieve</div><div>${Icons.mp3}Canción</div><div>${Icons.docx}Carta</div></div></div><div class="mw mw2"><span class="s">${Icons.copy}Copiar<em>Ctrl+C</em></span><span>${Icons.paste}Pegar<em>Ctrl+V</em></span><span>${Icons.ren}Cambiar nombre<em>F2</em></span><span>${Icons.zipi}Comprimir</span></div><div class="hero-carpi">${carpi('happy').replace('class="carpi"', 'style="width:100%;display:block"')}</div>`;
    }
    go(s) {
      document.querySelectorAll('.screen').forEach(x => x.classList.toggle('on', x.id === s)); this.os.active = s === 'play'; this.clearSpot(); clearTimeout(this.idleT);
      if (s === 'home') { this.L = null; this.mode = null; this.renderHome(); window.scrollTo(0, 0); }
    }
    nextLesson() { const i = LESSONS.findIndex(l => !this.st.done[l.id]); return i < 0 ? 0 : i; }
    renderHome() {
      const done = LESSONS.filter(l => this.st.done[l.id]).length, tot = LESSONS.reduce((s, l) => s + (this.st.done[l.id] || 0), 0), nx = this.nextLesson();
      $('#cta-main').textContent = done === 0 ? 'Empezar la primera lección' : done === LESSONS.length ? 'Repasar desde el principio' : `Seguir con la lección ${nx + 1}`;
      $('#prog-pill').innerHTML = `<span>${done} de ${LESSONS.length} lecciones</span><span class="bar"><i style="width:${done / LESSONS.length * 100}%"></i></span><span>${tot} ★</span>`;
      $('#mods').innerHTML = MODULES.map((M, mi) => `<section class="mod" style="--fc:${M.bg};--fc2:${M.tab}"><div class="mod-h"><h2>${M.name}</h2><p>${M.desc}</p></div><div class="lessons">${LESSONS.map((l, i) => ({ l, i })).filter(x => x.l.mod === mi).map(({ l, i }) => {
        const s = this.st.done[l.id], isN = !s && i === nx;
        return `<button class="lcard${s ? ' done' : ''}${isN ? ' next' : ''}" data-go="${i}"><span class="in2">${s ? '<span class="badge">Completada</span>' : isN ? '<span class="badge">Seguí acá</span>' : ''}<span class="num">Lección ${i + 1}</span><h3>${l.title}</h3><p>${l.desc}</p><span class="meta"><span>${l.steps.length} pasos · ${l.mins} min</span><span class="stars">${stars(s || 0)}</span></span></span></button>`;
      }).join('')}</div></section>`).join('');
    }

    /* ---------- teclado en pantalla ---------- */
    vkInit() {
      const K = [['win', 'Win', 1], ['ctrl', 'Ctrl', 1], ['alt', 'Alt', 1], ['shift', 'Mayús', 1], 0, ['Tab', 'Tab'], ['Escape', 'Esc'], ['Enter', 'Enter'], ['Delete', 'Supr'], ['F2', 'F2'], ['F4', 'F4'], 0, ['ArrowLeft', '←'], ['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowRight', '→'], 0, ...'acdefilnpsvxz'.split('').map(c => [c, c.toUpperCase()]), ['.', '.']];
      const V = $('.vk'); V.innerHTML = '<p></p>' + K.map(x => x ? `<button data-k="${x[0]}" class="${x[2] ? 'mod' : ''}">${x[1]}</button>` : '<span class="gap"></span>').join('');
      ['pointerdown', 'mousedown'].forEach(n => V.addEventListener(n, e => e.preventDefault())); V.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) this.vkPress(b.dataset.k); }); this.vkPaint();
    }
    vkPaint() {
      const m = this.mods, on = ['win', 'ctrl', 'alt', 'shift'].filter(x => m[x]); document.querySelectorAll('.vk .mod').forEach(b => b.classList.toggle('held', !!m[b.dataset.k])); const N = { win: 'Win', ctrl: 'Ctrl', alt: 'Alt', shift: 'Mayús' };
      $('.vk p').textContent = this.os && this.os.at ? 'Tocá Tab para avanzar y Alt para soltar y quedarte en esa ventana.' : on.length ? `Tenés apretada: ${on.map(x => N[x]).join(' + ')}. Ahora tocá la otra tecla${on.length === 1 && on[0] === 'win' ? ' (o Win de nuevo para usarla sola)' : ''}.` : 'Para una combinación, tocá las teclas una por una: las amarillas quedan apretadas.';
    }
    vkPress(x) {
      const m = this.mods, os = this.os; if (!os.active) return;
      if (['win', 'ctrl', 'alt', 'shift'].includes(x)) {
        if (x === 'alt' && m.alt && os.at) { m.alt = false; os.altUp(); } else if (x === 'win' && m.win && !m.shift && !m.ctrl && !m.alt) { m.win = false; os.startMenu(); os.emit({ type: 'combo', k: 'win' }); } else m[x] = !m[x];
      } else {
        const t = document.activeElement; const o = { key: x, win: m.win, ctrl: m.ctrl, alt: m.alt, shift: m.shift }; const keep = m.alt && x === 'Tab'; if (!keep) { this.mods = {}; if (os.at) os.altUp(); }
        if (!os.key(o, t) && t && t.matches('input,textarea') && !o.ctrl && !o.alt) this.vkType(t, x, o.shift);
      }
      this.vkPaint();
    }
    vkType(t, x, sh) {
      let a = t.selectionStart, b = t.selectionEnd, s = x.length === 1 ? (sh ? x.toUpperCase() : x) : x === 'Enter' && t.matches('textarea') ? '\n' : x === 'Delete' ? '' : null; if (s === null) return; if (x === 'Delete' && a === b) b++;
      t.value = t.value.slice(0, a) + s + t.value.slice(b); t.setSelectionRange(a + s.length, a + s.length); t.dispatchEvent(new Event('input', { bubbles: true }));
    }
    vkShow(on) { $('.vk').hidden = !on; $('[data-x=vk]').classList.toggle('on', on); this.mods = {}; this.os.at = null; if (this.os.fly === 'at') this.os.closeFly(); this.vkPaint(); this.os.relayout(); if (this.os.active) this.os.focusEl(); }

    /* ---------- lección ---------- */
    start(i) {
      const L = LESSONS[i]; if (!L) return; this.mode = 'lesson'; this.Li = i; this.L = L; this.i = 0; this.stats = { hints: 0, shows: 0, demos: 0, auto: 0 }; this.go('play');
      $('.phead .lt').innerHTML = `<small>Lección ${i + 1}</small>${esc(L.title)}`; this.vkShow(false); this.os.load(L.setup()); this.T.help.hidden = false; this.enterStep();
    }
    get step() { return this.L.steps[this.i]; }
    ctx(a) {
      const os = this.os, fs = os.fs;
      return {
        a: a || { type: 'none' }, os, fs, set: os.set, mail: os.mail, win: app => os.wins.find(w => w.app === app) || null, top: os.fw, find: p => fs.find(p), has: p => fs.has(p), names: p => { const x = fs.find(p); return x ? fs.kids(x.id).map(k2 => k2.name) : []; },
        cwd: () => { const w = os.fw; return w && w.app === 'explorer' ? w.s.cwd : null; }, at: p => { const x = fs.find(p); return !!x && os.wins.some(w => !w.min && w.app === 'explorer' && w.s.cwd === x.id); }, sel: () => os.cv.sel.map(i => (fs.get(i) || {}).name).filter(Boolean),
        text: () => { const w = os.wins.filter(w2 => w2.app === 'notepad').sort((p, q) => q.z - p.z)[0]; return w ? w.s.text : ''; }, url: () => { const w = os.wins.find(w2 => w2.app === 'browser'); if (!w) return ''; const t = w.s.tabs[w.s.cur]; return t.h[t.i]; }, files: ext => fs.all('C').filter(x => FS.ext(x.name) === ext && !x.dir)
      };
    }
    enterStep() {
      const st = this.step, T = this.T, n = this.L.steps.length; this.done = false; this.fails = 0; this.hintN = 0; this.clearSpot(); clearTimeout(this.idleT);
      T.who.innerHTML = carpi('idle'); T.bubble.textContent = st.say || pick(['¡Vamos!', 'Vos podés', 'Paso a paso', 'Dale que sale', 'Tranqui, te acompaño', 'Esta está buena']); T.count.textContent = `Paso ${this.i + 1} de ${n}`;
      T.dots.innerHTML = this.L.steps.map((_, j) => `<i class="${j < this.i ? 'ok' : j === this.i ? 'cur' : ''}"></i>`).join(''); T.title.textContent = st.title; T.text.innerHTML = st.text;
      T.quiz.innerHTML = st.type === 'quiz' ? shuffle(st.options.map((o, j) => [o, j])).map(([o, j], p) => `<button class="qopt" data-q="${j}"><span class="l">${'ABCD'[p]}</span><span>${esc(o)}</span></button>`).join('') : '';
      T.tip.hidden = !st.tip; if (st.tip) T.tip.querySelector('div').innerHTML = st.tip; T.fb.innerHTML = ''; T.hints.innerHTML = '';
      const hs = (st.hints || []).length > 0; T.hint.hidden = !hs; T.hint.disabled = false; T.hint.querySelector('.lbl').textContent = 'Pista'; T.show.hidden = !st.show; T.demo.hidden = T.reset.hidden = st.type !== 'do'; [T.hint, T.show, T.demo].forEach(b => b.classList.remove('pulse'));
      const last = this.i === n - 1;
      if (st.type === 'info') { T.next.hidden = false; T.next.textContent = last ? 'Terminar lección' : 'Entendido, sigamos'; T.wait.hidden = true; } else { T.next.hidden = true; T.wait.hidden = false; T.wait.textContent = st.type === 'quiz' ? 'Elegí una respuesta' : 'Hacelo en el escritorio: Carpi lo revisa sola'; }
      $('.phead .pbar i').style.width = this.i / n * 100 + '%'; T.scroll.scrollTop = 0; this.vkShow(!!st.vk);
      this.os.layers.innerHTML = ''; this.os.closeMenus(); if (st.enter) { this.done = true; st.enter(this.ctx(), this.os); this.done = false; } this.snap = this.os.save(); if (st.type === 'do') this.idle();
    }
    idle() { clearTimeout(this.idleT); this.idleT = setTimeout(() => { if (this.done || this.hintN || this.demoRunning) return; this.T.bubble.textContent = '¿Te trabaste? Tocá "Pista" y te ayudo.'; this.T.who.innerHTML = carpi('think'); (this.T.hint.hidden ? this.T.show : this.T.hint).classList.add('pulse'); }, 45000); }
    reset() { if (!this.L || this.demoRunning || this.step.type !== 'do' || this.done) return; this.clearSpot(); this.vkShow(!!this.step.vk); this.os.restore(this.snap); this.T.fb.innerHTML = ''; this.feedback('info', '<p>Listo, el escritorio volvió a como estaba al empezar este paso.</p>'); this.T.who.innerHTML = carpi('idle'); this.T.bubble.textContent = 'Probemos de nuevo'; }
    onAction(a) {
      if (this.mode === 'practice') { this.checkRetos(); return; } if (this.mode !== 'lesson' || !this.L || this.done) return; const st = this.step; if (st.type !== 'do') return;
      if (this.spotSels && !this.demoRunning) setTimeout(() => this.drawSpot(), 30);
      let r; try { r = st.check(this.ctx(a)); } catch (e) { console.error(e); r = false; }
      if (r === true) { this.success(); return; } if (this.demoRunning) return; if (typeof r === 'string') { this.fail(r); return; }
      const g = this.generic(a); if (g) this.fail(g); else if (!['ctx', 'fly', 'menu', 'dialog', 'dlgclose', 'sdsel', 'select'].includes(a.type) && this.T.fb.querySelector('.err')) this.T.fb.innerHTML = '';
    }
    generic(a) {
      if (a.type === 'select' && a.slow) return 'Fueron dos clics, pero muy separados. Para <b>abrir</b> tienen que ser bien seguiditos: clic-clic.';
      if (a.type === 'trap') return { dl: '¡Cuidado! Ese botón baja un programa desconocido. Tocá <b>Eliminar</b> en la lista de descargas.', keep: 'Ese archivo puede tener un virus. Mejor borralo: está en Descargas.', link: 'Ese enlace es una trampa para robar contraseñas. Volvé atrás con la flecha ←.' }[a.kind];
      if (a.type === 'smart') return a.run ? 'Nunca ejecutes un programa si no sabés de dónde viene. Acá no pasa nada porque es un simulador.' : '¡Bien cerrado! Un archivo <b>.exe</b> es un programa, no una foto ni un documento.';
      if (a.type === 'badname') return 'Los nombres no pueden llevar <code>\\ / : * ? " &lt; &gt; |</code>. Sacale ese símbolo.';
      if (a.type === 'hung') return 'Está colgado: la X no responde. Necesitás el <b>Administrador de tareas</b>.'; return null;
    }
    feedback(kind, html) { this.T.fb.innerHTML = `<div class="fb ${kind}"><span class="fi">${{ ok: '✓', err: '!', hint: '?', info: 'i' }[kind]}</span><div class="fb-in">${html}</div></div>`; this.T.fb.scrollIntoView({ block: 'nearest' }); }
    success(extra) {
      if (this.done) return; this.done = true; clearTimeout(this.idleT); const st = this.step, T = this.T, ch = pick(CHEERS); const ok = typeof st.ok === 'function' ? st.ok(this.ctx()) : st.ok;
      this.feedback('ok', `<p><b>${ch}</b></p>${ok ? `<p>${ok}</p>` : ''}${extra ? `<p>${extra}</p>` : ''}`); T.who.innerHTML = carpi('happy'); T.who.firstChild.classList.add('bounce'); T.bubble.textContent = ch; this.clearSpot(); [T.hint, T.demo, T.show].forEach(b => b.classList.remove('pulse'));
      T.reset.hidden = true; T.next.hidden = false; T.wait.hidden = true; T.next.textContent = this.i === this.L.steps.length - 1 ? 'Terminar lección' : 'Siguiente paso'; const dt = T.dots.children[this.i]; if (dt) dt.className = 'ok'; $('.phead .pbar i').style.width = (this.i + 1) / this.L.steps.length * 100 + '%'; confetti(30);
    }
    fail(msg) {
      this.fails++; const T = this.T; let extra = ''; const left = !T.hint.hidden && this.hintN < (this.step.hints || []).length, canS = !T.show.hidden;
      // ayudas automáticas: aparecen solas y no restan estrellas
      const auto = this.fails < 2 ? null : this.fails === 3 && canS ? 'show' : left ? 'hint' : canS ? 'show' : null; if (auto === 'hint') this.hint(true); else if (auto === 'show') this.showMe(true);
      if (auto) extra = `<p class="small">${auto === 'hint' ? 'Te dejo una pista acá abajo.' : 'Te marqué en naranja dónde es.'} Esta ayuda no te resta estrellas.</p>`;
      if (this.fails >= 4 && !T.demo.hidden) { T.demo.classList.add('pulse'); extra += '<p class="small">¿Querés que lo haga yo para que veas?</p><button class="fb-demo" data-t="demo">Sí, mostrame cómo</button>'; }
      this.feedback('err', `<p>${msg}</p>${extra}`); T.who.innerHTML = carpi('oops'); T.who.firstChild.classList.add('shake'); T.bubble.textContent = pick(['Casi casi', 'No pasa nada, probemos de nuevo', 'Uy, revisemos', 'Tranqui, se aprende así']);
    }
    hint(auto) {
      const hs = this.step.hints || []; if (this.hintN >= hs.length) return; this.hintN++; if (auto === true) this.stats.auto++; else this.stats.hints++; const T = this.T;
      T.hints.innerHTML = hs.slice(0, this.hintN).map(h => `<div class="fb hint"><span class="fi">?</span><div class="fb-in">${h}</div></div>`).join(''); T.hint.classList.remove('pulse'); const more = this.hintN < hs.length; T.hint.querySelector('.lbl').textContent = more ? 'Otra pista' : 'Pistas vistas'; T.hint.disabled = !more;
      T.who.innerHTML = carpi('think'); T.bubble.textContent = 'Te doy una ayudita'; T.hints.lastElementChild.scrollIntoView({ block: 'nearest' });
    }
    showMe(auto) { if (auto === true) this.stats.auto++; else this.stats.shows++; this.spot(this.step.show); this.T.bubble.textContent = 'Mirá lo que está marcado en naranja'; }
    spot(s) { this.clearSpot(); this.spotSels = s; this.drawSpot(); this.spotI = setInterval(() => this.drawSpot(), 350); this.spotEnd = setTimeout(() => this.clearSpot(), 25000); }
    /* marca el primer elemento de la lista que se vea de verdad (sin nada encima) */
    spotEls() {
      let L = this.spotSels; if (typeof L === 'function') L = L(this.ctx()); const seen = el => { const b = el.getBoundingClientRect(); if (!b.width || !b.height || el.disabled) return false; const h = document.elementsFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 60)).find(e => !e.closest('.demo-veil,.demo-banner,.fcur,.spot,.keyb,#confetti')); return !!h && (el.contains(h) || h.contains(el)); };
      for (const s of L || []) { const E = [...document.querySelectorAll(s)].filter(seen); if (E.length) return E; } return [];
    }
    drawSpot() {
      document.querySelectorAll('.spot').forEach(s => s.remove()); if (!this.spotSels) return;
      this.spotEls().slice(0, 6).forEach((el, j) => {
        const b = el.getBoundingClientRect(), d = document.createElement('div'); d.className = 'spot'; Object.assign(d.style, { left: b.left - 4 + 'px', top: b.top - 4 + 'px', width: b.width + 8 + 'px', height: b.height + 8 + 'px' });
        if (j === 0) { d.innerHTML = '<b>¡Acá!</b>'; if (b.top < 44) d.classList.add('below'); } document.body.appendChild(d);
      });
    }
    clearSpot() { clearInterval(this.spotI); clearTimeout(this.spotEnd); this.spotSels = null; document.querySelectorAll('.spot').forEach(s => s.remove()); }
    async demo() {
      const st = this.step; if (!st.solve || this.demoRunning || this.done) return; this.stats.demos++; this.demoRunning = true; this.clearSpot(); this.T.fb.innerHTML = ''; this.vkShow(!!st.vk); this.os.restore(this.snap);
      const v = document.createElement('div'); v.className = 'demo-veil'; const b = document.createElement('div'); b.className = 'demo-banner'; b.textContent = 'Mirá: Carpi lo hace paso a paso'; document.body.append(v, b); this.T.bubble.textContent = 'Mirá cómo lo hago'; this.T.who.innerHTML = carpi('happy');
      const d = new Driver(this.os, { demo: this.demoFast !== true }); try { await d.wait(500); await st.solve(d, this.ctx()); } catch (e) { console.warn(e); this.demoErr = e; } await d.wait(300); d.done(); v.remove(); b.remove(); this.demoRunning = false;
      if (!this.done && this.L) this.feedback('info', '<p>No me salió esta vez. Tocá <b>Reiniciar paso</b> y probá de nuevo.</p>'); else if (this.done && this.L) this.T.fb.querySelector('.fb-in').insertAdjacentHTML('beforeend', '<p>Ahora ya sabés cómo se hace. ¡En el próximo probá vos!</p>');
    }
    answer(j, b) {
      if (this.done) return; const st = this.step;
      if (j === st.answer) { b.classList.add('right'); this.T.quiz.querySelectorAll('.qopt').forEach(x => { x.disabled = true; }); this.success(st.why); } else { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); this.fail((st.wrong && st.wrong[j]) || 'Esa no es. Pensalo de nuevo y probá con otra.'); }
    }
    next() { if (this.mode === 'practice') { this.go('home'); return; } if (!this.L || (this.step.type !== 'info' && !this.done)) return; if (this.i >= this.L.steps.length - 1) { this.finish(); return; } this.i++; this.enterStep(); this.os.focusEl(); }
    finish() {
      const s = this.stats, sc = s.hints + s.shows + s.demos * 2, n = sc === 0 ? 3 : sc <= 4 ? 2 : 1, L = this.L; this.st.done[L.id] = Math.max(this.st.done[L.id] || 0, n); store.save(this.st); confetti(140); const nx = this.Li + 1;
      const msg = n === 3 ? (s.auto ? '¡Lo lograste! Te trabaste, insististe y te salió.' : '¡Sin ninguna ayuda! Sos una genia.') : n === 2 ? 'Muy bien. Usaste algunas ayudas, ¡y está perfecto!' : 'La terminaste. Si querés más estrellas, repetila sin ayudas.';
      this.overlay(`<div class="done-card">${carpi('happy')}<h2>¡Lección completa!</h2><p>${esc(L.title)}</p><div class="big-stars">${stars(n)}</div><p><b>${msg}</b></p><div class="learned"><h3>Lo que ya sabés hacer en cualquier compu:</h3><ul>${L.learned.map(x => `<li>${x}</li>`).join('')}</ul></div><div class="row-btns"><button class="btn2" data-ov="home">Volver al mapa</button><button class="btn2" data-ov="again">Repetir</button>${L.final ? '<button class="btn2 pri" data-ov="diploma">Ver mi diploma</button>' : nx < LESSONS.length ? `<button class="btn2 pri" data-ov="next">Siguiente: ${esc(LESSONS[nx].title)}</button>` : ''}</div></div>`,
        v => { if (v === 'home') this.go('home'); else if (v === 'again') this.start(this.Li); else if (v === 'next') this.start(nx); else if (v === 'diploma') this.diploma(); });
    }
    overlay(html, f, wide) {
      document.querySelectorAll('.ovl').forEach(o => o.remove()); const o = document.createElement('div'); o.className = 'ovl'; o.innerHTML = `<div class="card${wide ? ' wide' : ''}" role="dialog"><button class="x" data-ov="close" aria-label="Cerrar">✕</button>${html}</div>`; document.body.appendChild(o);
      const p = o.querySelector('.pri') || o.querySelector('.x'); p.focus({ preventScroll: true });
      o.addEventListener('click', e => { const b = e.target.closest('[data-ov]'); if (!b && e.target !== o) return; const v = b ? b.dataset.ov : 'close'; o.remove(); if (f && v !== 'close') f(v); else if (this.os.active && this.mode === 'lesson' && this.done && this.i === this.L.steps.length - 1) this.go('home'); else if (this.os.active) this.os.focusEl(); }); o.addEventListener('keydown', e => { if (e.key === 'Escape') o.querySelector('.x').click(); }); return o;
    }
    cheat() { this.overlay(`<div class="cheat">${CHEAT}</div>`, null, true); }
    diploma() {
      const tot = LESSONS.reduce((s, l) => s + (this.st.done[l.id] || 0), 0); const draw = n => `<div class="diploma">${carpi('happy')}<p>Este diploma certifica que</p><div class="who">${esc(n || 'Tu nombre')}</div><h2>se maneja sola con la compu</h2><p>Completó ${LESSONS.filter(l => this.st.done[l.id]).length} de ${LESSONS.length} lecciones y ganó ${tot} estrellas: ventanas, archivos y carpetas, copiar y mover, internet, correo, ajustes y seguridad.</p><p><b>Firmado: Carpi</b> · ${new Date().toLocaleDateString('es-AR')}</p></div>`;
      const o = this.overlay(`<div class="done-card"><h2>¡Felicitaciones!</h2><p>Escribí tu nombre para el diploma:</p><p><input class="namein" maxlength="40" placeholder="Tu nombre" value="${esc(this.st.name || '')}" aria-label="Tu nombre"></p><div class="dip">${draw(this.st.name)}</div><p>Ya sabés sacar una captura: probá <kbd>Win</kbd>+<kbd>Mayús</kbd>+<kbd>S</kbd> en tu compu y guardalo.</p><div class="row-btns"><button class="btn2 pri" data-ov="home">Volver al mapa</button></div></div>`, () => this.go('home'));
      const i = o.querySelector('.namein'); i.focus(); i.addEventListener('input', () => { this.st.name = i.value; store.save(this.st); o.querySelector('.dip').innerHTML = draw(i.value); }); confetti(120);
    }

    /* ---------- práctica libre ---------- */
    practice() {
      this.mode = 'practice'; this.L = null; this.ret = new Set(); this.go('play'); $('.phead .lt').innerHTML = '<small>Modo libre</small>Práctica libre'; this.vkShow(false); const T = this.T;
      T.who.innerHTML = carpi('happy'); T.bubble.textContent = 'Acá podés probar lo que quieras'; T.count.textContent = 'Sin pasos: vos elegís'; T.dots.innerHTML = ''; T.title.textContent = 'Retos libres'; T.text.innerHTML = '<p>Tocá, abrí y mové todo lo que quieras. Los retos se tachan solos, en cualquier orden.</p><ul class="retos"></ul>';
      T.quiz.innerHTML = T.fb.innerHTML = T.hints.innerHTML = ''; T.tip.hidden = true; T.help.hidden = true; T.next.hidden = false; T.next.textContent = 'Volver al mapa'; T.wait.hidden = true; const f = DATA.build({ f: () => 0 }); f.plugged = true; this.os.load({ fs: f }); this.checkRetos(true);
    }
    checkRetos(first) {
      let nw = false; const c = this.ctx(); RETOS.forEach((r, j) => { let ok = false; try { ok = r.ok(c); } catch (e) { /* todavía no */ } if (ok && !this.ret.has(j)) { this.ret.add(j); nw = !first; } }); const ul = this.T.text.querySelector('.retos');
      if (ul) ul.innerHTML = RETOS.map((r, j) => `<li class="${this.ret.has(j) ? 'ok' : ''}"><span class="ck">${this.ret.has(j) ? '✓' : ''}</span><span>${r.t}</span></li>`).join(''); $('.phead .pbar i').style.width = this.ret.size / RETOS.length * 100 + '%';
      if (nw) { confetti(40); this.T.who.innerHTML = carpi('happy'); this.T.bubble.textContent = this.ret.size === RETOS.length ? '¡Completaste todos los retos!' : pick(CHEERS) + ' Reto cumplido.'; }
    }
  }
  window.addEventListener('DOMContentLoaded', () => { window.APP = new App(); });
})();
