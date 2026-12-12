/* Programas del escritorio simulado: notas, fotos, reproductor, visor, calculadora, administrador de tareas, configuración, navegador y correo */
(function () {
  const I = window.Icons, A = window.Apps, { esc, clamp } = OS, ext = FS.ext, norm = FS.norm;
  const isImg = x => x && /^(jpg|png)$/.test(ext(x.name));
  const nope = x => `<div class="nope"><p><b>No se puede mostrar este archivo.</b></p><p>${x ? `"${esc(x.name)}" es de otro tipo: este programa no lo entiende.` : 'El archivo ya no está en su lugar.'}</p></div>`;

  /* ---------- Bloc de notas ---------- */
  A.notepad = (os, w, b) => {
    let ta = b.querySelector('textarea');
    if (!ta) {
      b.innerHTML = '<div class="np"><div class="npm"><button data-c="npm:file">Archivo</button><button data-c="npm:edit">Edición</button></div><textarea spellcheck="false" aria-label="Texto"></textarea><div class="nps"></div></div>'; ta = b.querySelector('textarea');
      ['keyup', 'click', 'select'].forEach(n => ta.addEventListener(n, () => A.npStat(w)));
    }
    if (ta.value !== w.s.text) ta.value = w.s.text; A.npStat(w);
  };
  A.npStat = w => { const ta = w.el.querySelector('textarea'); const u = ta.value.slice(0, ta.selectionStart).split('\n'); w.el.querySelector('.nps').textContent = `Línea ${u.length}, columna ${u[u.length - 1].length + 1}   ·   ${ta.value.length} caracteres`; };

  /* ---------- Fotos ---------- */
  A.photo = (os, w, b) => {
    const x = os.fs.get(w.s.file); const ok = isImg(x);
    b.innerHTML = `<div class="ph2"><div class="phb"><button data-c="ph:prev" title="Anterior" aria-label="Anterior">${I.back}</button><button data-c="ph:next" title="Siguiente" aria-label="Siguiente">${I.fwd}</button><i></i><button data-c="ph:out" title="Alejar">−</button><span>${Math.round(w.s.zoom * 100)}%</span><button data-c="ph:in" title="Acercar">+</button><button data-c="ph:rot" title="Girar">${I.restore}</button></div><div class="phv">${ok ? `<div style="transform:scale(${w.s.zoom}) rotate(${w.s.rot}deg)">${scene(x.k)}</div>` : nope(x)}</div></div>`;
  };

  /* ---------- Reproductor ---------- */
  A.player = (os, w, b) => {
    const x = os.fs.get(w.s.file), e = x && ext(x.name); const ok = e === 'mp3' || e === 'mp4'; const mute = os.set.mute || !os.set.vol;
    b.innerHTML = `<div class="pl ${w.s.play ? 'on' : ''}"><div class="plv">${!ok ? nope(x) : e === 'mp4' ? scene(x.k || 'baile') : `<div class="wave">${'<i></i>'.repeat(18)}</div><b>${esc(FS.base(x.name))}</b>`}</div><div class="plc"><button data-c="pl" title="${w.s.play ? 'Pausar' : 'Reproducir'}" aria-label="${w.s.play ? 'Pausar' : 'Reproducir'}">${w.s.play ? '❚❚' : '►'}</button><span class="plb"><i></i></span><button data-c="tog:mute" title="Silenciar">${mute ? I.mute : I.vol}</button></div></div>`;
  };

  /* ---------- Visor de documentos ---------- */
  A.doc = (os, w, b) => {
    const x = os.fs.get(w.s.file); const e = x && ext(x.name);
    b.innerHTML = `<div class="dv"><div class="dvp ${e || ''}">${x && x.sheet ? `<table>${x.sheet.map((r, i) => `<tr>${r.map(c => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table>` : x && x.doc ? x.doc.map((p, i) => i ? `<p>${esc(p)}</p>` : `<h3>${esc(p)}</h3>`).join('') : x && e === 'txt' ? `<pre>${esc(x.c || '')}</pre>` : nope(x)}</div></div>`;
  };

  A.game = (os, w, b) => { b.innerHTML = `<div class="gm"><div class="spin"></div><p>Cargando nivel 1…</p></div>`; };

  /* ---------- Calculadora ---------- */
  A.calc = (os, w, b) => { b.innerHTML = `<div class="cal2"><output>${esc(w.s.d)}</output><div>${['C', '⌫', '(', ')', '7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', ',', '=', '+'].map(k => `<button data-c="ca:${k === ',' ? '.' : k}" class="${/[0-9,]/.test(k) ? '' : k === '=' ? 'eq' : 'op'}">${k}</button>`).join('')}</div></div>`; };
  A.eval = s => {
    const t = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').match(/\d+\.?\d*|\.\d+|[-+*/()]/g) || []; let i = 0;
    const prim = () => { if (t[i] === '-') { i++; return -prim(); } if (t[i] === '(') { i++; const v = add(); i++; return v; } return parseFloat(t[i++]); };
    const mul = () => { let v = prim(); while (t[i] === '*' || t[i] === '/') v = t[i++] === '*' ? v * prim() : v / prim(); return v; };
    const add = () => { let v = mul(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + mul() : v - mul(); return v; };
    const v = add(); return Number.isFinite(v) ? String(+v.toFixed(10)) : 'Error';
  };

  /* ---------- Administrador de tareas ---------- */
  A.taskmgr = (os, w, b) => {
    const rows = os.wins.filter(x => x !== w).map(x => ({ id: x.id, app: x.app, n: OS.APPS[x.app].n, st: x.app === 'game' ? 'No responde' : 'En ejecución', cpu: x.app === 'game' ? '94%' : '2%', mem: x.app === 'game' ? '3.900 MB' : x.app === 'browser' ? '420 MB' : '60 MB' }));
    if (!rows.some(r => r.id === w.s.sel)) w.s.sel = null;
    b.innerHTML = `<div class="tm"><p>Programas abiertos (${rows.length})</p><div class="tmh"><span>Nombre</span><span>Estado</span><span>CPU</span><span>Memoria</span></div><div class="tml">${rows.map(r => `<button data-c="tm:${r.id}" data-row="${r.app}" class="${w.s.sel === r.id ? 'on' : ''}${r.app === 'game' ? ' bad' : ''}"><span>${I[r.app]}${r.n}</span><span>${r.st}</span><span>${r.cpu}</span><span>${r.mem}</span></button>`).join('') || '<p class="none">No hay otros programas abiertos.</p>'}</div><footer><button class="pri" data-c="tmkill"${w.s.sel ? '' : ' disabled'}>Finalizar tarea</button></footer></div>`;
  };

  /* ---------- Configuración ---------- */
  const PAGES = [['sistema', 'Sistema', 'pc'], ['red', 'Red e internet', 'wifi'], ['personal', 'Personalización', 'star'], ['apps', 'Aplicaciones', 'explorer'], ['seg', 'Seguridad', 'lock'], ['upd', 'Actualizaciones', 'restore']];
  A.settings = (os, w, b) => {
    const s = os.set, p = w.s.page; const sw = (k, n, d) => `<div class="row"><div><b>${n}</b><small>${d}</small></div><button class="sw${s[k] ? ' on' : ''}" role="switch" aria-checked="${!!s[k]}" aria-label="${n}" data-c="tog:${k}"><i></i></button></div>`;
    const rg = (k, n, min) => `<label class="row"><div><b>${n}</b></div><input type="range" min="${min}" max="100" value="${s[k]}" data-r="${k}" aria-label="${n}"><b>${s[k]}</b></label>`;
    const C = os.fs.get('C'); const used = os.used(C);
    const H = {
      sistema: () => rg('bri', 'Brillo', 10) + rg('vol', 'Volumen', 0) + sw('mute', 'Silenciar', 'Corta todo el sonido') + sw('night', 'Luz nocturna', 'Colores más cálidos para descansar la vista') + `<div class="row"><div><b>Almacenamiento</b><small>${FS.fmtSize(C.total - used)} libres de ${FS.fmtSize(C.total)}</small></div><span class="dbar big"><i style="width:${used / C.total * 100}%"></i></span></div>`,
      red: () => sw('wifi', 'Wi-Fi', s.wifi && !s.plane ? 'Conectada a "Escuela-4B"' : 'Desconectada') + sw('plane', 'Modo avión', 'Apaga el Wi-Fi y el Bluetooth') + sw('bt', 'Bluetooth', 'Para auriculares, mouse y parlantes'),
      personal: () => `<h4>Elegí un fondo</h4><div class="wpg">${[0, 1, 2, 3, 4, 5].map(i => `<button class="wp w${i}${!s.wimg && s.wall === i ? ' on' : ''}" data-c="wp:${i}" aria-label="Fondo ${i + 1}" title="Fondo ${i + 1}"></button>`).join('')}</div>` + sw('dark', 'Modo oscuro', 'Ventanas oscuras, más cómodas de noche'),
      apps: () => `<h4>Aplicaciones instaladas</h4>${s.apps.map(n => `<div class="row"><div><b>${n}</b><small>${{ 'Juego pesado': '42 GB', 'Barra de ofertas': '95 MB · editor desconocido', Navegador: '310 MB' }[n]}</small></div><button class="pb" data-c="unin:${n}" data-un="${n}">Desinstalar</button></div>`).join('')}`,
      seg: () => `<div class="row"><div><b>Antivirus</b><small>${{ run: 'Analizando los archivos…', ok: 'Último análisis: recién. No se encontraron amenazas.' }[s.scan] || 'Activado. Todavía no hiciste un análisis hoy.'}</small></div><button class="pb" data-c="scan"${s.scan === 'run' ? ' disabled' : ''}>Examen rápido</button></div>`,
      upd: () => `<div class="row"><div><b>${{ pend: 'Hay actualizaciones disponibles', run: 'Instalando…', reboot: 'Hace falta reiniciar', ok: 'Todo está actualizado' }[s.upd]}</b><small>${{ pend: 'Mejoran la seguridad y arreglan errores.', run: 'No apagues la compu.', reboot: 'Guardá tus cosas antes de reiniciar.', ok: 'Última búsqueda: recién.' }[s.upd]}</small></div>${s.upd === 'pend' ? '<button class="pb pri" data-c="upd">Instalar ahora</button>' : s.upd === 'reboot' ? '<button class="pb pri" data-c="pw:restart">Reiniciar ahora</button>' : ''}</div>`
    };
    b.innerHTML = `<div class="cf"><nav>${PAGES.map(x => `<button data-c="cfp:${x[0]}" class="${x[0] === p ? 'on' : ''}">${I[x[2]]}<span>${x[1]}</span></button>`).join('')}</nav><div class="cfm"><h2>${PAGES.find(x => x[0] === p)[1]}</h2>${H[p]()}</div></div>`;
  };

  /* ---------- Navegador ---------- */
  const DL = {
    plantilla: { name: 'Plantilla del anuario.zip', size: 3.2e6, kids: [['Tapa.pdf', { doc: ['Anuario 4°B', 'Acá va la foto grupal'], size: 900000 }], ['Stickers.png', { k: 'chocolate', size: 700000 }]] },
    himno: { name: 'Himno de la escuela.mp3', size: 4.1e6 },
    trampa: { name: 'Plantilla_anuario_GRATIS.exe', size: 1.1e6, bad: true }
  };
  A.DL = DL;
  const RES = [['anuario4b.escuela', 'Anuario 4°B: materiales oficiales', 'Plantilla del anuario y música para descargar. Página de la escuela.'], ['bariloche.guia', 'Bariloche: qué ver y qué hacer', 'Lagos, cerros y chocolate. Guía para viajes de egresadas.'], ['recetas.casa', 'Brownies fáciles en 30 minutos', 'La receta que nunca falla para vender en el recreo.']];
  const AD = ['super-descargas-gratis.click', 'PLANTILLAS GRATIS 100% !!! Descargá YA', 'Miles de plantillas. Sin límites. Apurate, termina hoy.'];
  const PAGE = {
    'anuario4b.escuela': () => ['Anuario 4°B', `<div class="pg esc"><header><b>Escuela N.º 12</b><span>Materiales para el anuario</span></header><h1>Anuario 4°B</h1><p>Acá está todo lo que necesitan para armarlo.</p><div class="dlr"><span>${I.zip}</span><div><b>Plantilla del anuario</b><small>Archivo ZIP · 3,2 MB</small></div><button data-c="bdl:plantilla">Descargar</button></div><div class="dlr"><span>${I.mp3}</span><div><b>Himno de la escuela</b><small>Audio MP3 · 4,1 MB</small></div><button data-c="bdl:himno">Descargar</button></div></div>`],
    'bariloche.guia': () => ['Guía de Bariloche', `<div class="pg"><h1>Bariloche</h1><div class="pim">${scene('cerro')}</div><p>El lago Nahuel Huapi tiene más de 500 km² y en algunos lugares supera los 400 metros de profundidad.</p><p>El cerro Catedral es uno de los centros de esquí más grandes de Sudamérica.</p></div>`],
    'recetas.casa': () => ['Brownies fáciles', '<div class="pg"><h1>Brownies fáciles</h1><p>Chocolate, manteca, azúcar, huevos y harina. Mezclar, 25 minutos de horno y listo.</p></div>'],
    'super-descargas-gratis.click': () => ['DESCARGÁ GRATIS!!!', '<div class="pg trap"><h1>¡¡PLANTILLAS GRATIS!!</h1><p>¡FELICITACIONES! Sos la visitante 1.000.000</p><button data-c="bdl:trampa">DESCARGAR AHORA</button><button data-c="bdl:trampa">CLIC ACÁ PARA TU PREMIO</button><p class="tiny">Al descargar instalás también otros programas.</p></div>'],
    'premio-celular.click': () => ['¡GANASTE!', '<div class="pg trap"><h1>¡GANASTE UN CELULAR!</h1><p>Escribí tu contraseña del correo para recibirlo.</p><input type="text" placeholder="Contraseña" disabled><p class="tiny">(Esto es un ejemplo de engaño: nunca escribas tu contraseña en un lugar así.)</p></div>']
  };
  const cur = w => { const t = w.s.tabs[w.s.cur]; return t.h[t.i]; };
  const info = (os, u) => {
    if (u === 'inicio') return ['Nueva pestaña', `<div class="pg nt"><h1>Buscador</h1><label class="bqb">${I.search}<input class="bq" placeholder="Buscá algo o escribí una dirección" aria-label="Buscar en internet" spellcheck="false"></label><div class="sc"><button data-c="bgo:correo.red">${I.docs}<span>Correo</span></button><button data-c="bgo:anuario4b.escuela">${I.zip}<span>Anuario 4°B</span></button><button data-c="bgo:bariloche.guia">${I.photo}<span>Bariloche</span></button></div></div>`];
    if (!os.set.wifi || os.set.plane) return ['Sin conexión', `<div class="pg off">${I.wifiOff}<h1>No hay conexión a internet</h1><p>Revisá que el Wi-Fi esté prendido y que no esté puesto el modo avión.</p><button data-c="breload">Reintentar</button></div>`];
    if (u.startsWith('buscador.red/?q=')) {
      const q = u.slice(16), n = norm(q); const L = RES.slice().sort((a, b) => hits(b, n) - hits(a, n));
      return [q + ' - Buscador', `<div class="pg sr"><label class="bqb">${I.search}<input class="bq" value="${esc(q)}" aria-label="Buscar en internet" spellcheck="false"></label><article class="ad"><small><b>Anuncio</b> · ${AD[0]}</small><button data-c="bgo:${AD[0]}">${AD[1]}</button><p>${AD[2]}</p></article>${L.map(r => `<article><small>${r[0]}</small><button data-c="bgo:${r[0]}">${r[1]}</button><p>${r[2]}</p></article>`).join('')}</div>`];
    }
    if (u === 'correo.red') return ['Correo', mailHtml(os)];
    return PAGE[u] ? PAGE[u]() : ['No se encontró', `<div class="pg off"><h1>No se puede acceder a este sitio</h1><p>Revisá si la dirección <b>${esc(u)}</b> está bien escrita.</p></div>`];
  };
  const hits = (r, n) => n.split(/\s+/).filter(x => x.length > 2 && norm(r.join(' ')).includes(x)).length;
  A.browser = (os, w, b) => {
    const s = w.s, t = s.tabs[s.cur], u = cur(w), [, html] = info(os, u); const pg = b.querySelector('.bpage'); const st = pg && w.lastU === u ? pg.scrollTop : 0; w.lastU = u; const show = u === 'inicio' ? '' : u;
    b.innerHTML = `<div class="bw"><div class="btabs">${s.tabs.map((x, i) => `<div class="btab${i === s.cur ? ' on' : ''}"><button data-c="btsel:${i}">${esc(info(os, x.h[x.i])[0])}</button><button data-c="btx:${i}" aria-label="Cerrar pestaña" title="Cerrar pestaña">✕</button></div>`).join('')}<button class="bnew" data-c="btnew" title="Nueva pestaña" aria-label="Nueva pestaña">${I.plus}</button></div>
      <div class="bnav"><button data-c="bback" title="Atrás" aria-label="Página anterior"${t.i ? '' : ' disabled'}>${I.back}</button><button data-c="bfwd" title="Adelante" aria-label="Página siguiente"${t.i < t.h.length - 1 ? '' : ' disabled'}>${I.fwd}</button><button data-c="breload" title="Actualizar" aria-label="Actualizar">${I.restore}</button><div class="bab">${show ? (/\.click$/.test(u) ? '<i class="uns" title="No es seguro">⚠ No seguro</i>' : I.lock) : I.search}<input class="baddr" value="${esc(show)}" placeholder="Buscá o escribí una dirección" aria-label="Barra de direcciones" spellcheck="false"><button data-c="bfav" title="Agregar a favoritos" aria-label="Agregar a favoritos" class="${s.fav.includes(u) ? 'on' : ''}"${show ? '' : ' disabled'}>${I.star}</button></div><button data-c="bdls" title="Descargas" aria-label="Descargas" class="bdl${s.dls.length ? ' has' : ''}">${I.dl}</button></div>
      ${s.fav.length > 1 ? `<div class="bfavs">${s.fav.filter(f => f !== 'buscador.red').map(f => `<button data-c="bgo:${esc(f)}">★ ${esc(info(os, f)[0])}</button>`).join('')}</div>` : ''}
      ${s.dp ? `<div class="bdp"><b>Descargas</b>${s.dls.length ? s.dls.map((d, i) => d.bad ? `<div class="dli bad"><p>⚠ <b>${d.n}</b> puede dañar tu dispositivo.</p><button data-c="bdrop:${i}">Eliminar</button><button data-c="bkeep:${i}">Conservar igual</button></div>` : `<div class="dli"><button data-c="bopen:${d.id}">${esc(d.n)}</button><button data-c="bshow:${d.id}" class="shw">${I.folder}Mostrar en carpeta</button></div>`).join('') : '<p class="none">Nada por ahora.</p>'}</div>` : ''}<div class="bpage">${html}</div></div>`;
    b.querySelector('.bpage').scrollTop = st;
  };
  const go = (os, w, u) => { const t = w.s.tabs[w.s.cur]; t.h = t.h.slice(0, t.i + 1); if (t.h[t.i] !== u) { t.h.push(u); t.i++; } w.s.dp = false; os.drawWin(w); os.root.focus({ preventScroll: true }); os.emit({ type: 'web', url: u }); };
  A.goUrl = (os, w, v) => {
    v = v.trim(); if (!v) return; const u = norm(v).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
    go(os, w, /^[\w-]+(\.[\w-]+)+$/.test(u) ? (u === 'buscador.red' ? 'inicio' : u) : 'buscador.red/?q=' + v);
  };

  /* ---------- Correo ---------- */
  const FOL = [['in', 'Recibidos'], ['sent', 'Enviados'], ['spam', 'Spam'], ['trash', 'Papelera']];
  function mailHtml(os) {
    if (!os.mail) os.mail = DATA.mail(); const m = os.mail, L = m.list.filter(x => x.f === m.folder), o = m.list.find(x => x.id === m.sel && x.f === m.folder);
    const att = (a, i, x) => `<div class="att">${I[FS.ext(a.name)] || I.file}<span>${esc(a.name)}<small>${FS.fmtSize(a.size)}</small></span>${x ? `<button data-c="mattx:${i}" aria-label="Quitar" title="Quitar">✕</button>` : `<button data-c="mdl:${i}" title="Descargar" aria-label="Descargar ${esc(a.name)}">${I.dl}</button>`}</div>`;
    const list = L.length ? L.map(x => `<button class="ml${x.read ? '' : ' nr'}" data-c="mo:${x.id}" data-mail="${x.id}"><b>${esc(m.folder === 'sent' ? 'Para: ' + x.to : x.from)}</b><span><em>${esc(x.sub)}</em> ${esc(x.body[0].slice(0, 60))}</span>${(x.att || []).length ? I.clip : ''}</button>`).join('') : '<p class="none">No hay correos acá.</p>';
    const read = o && `<div class="mr"><div class="mrb"><button data-c="mf:${m.folder}" title="Volver" aria-label="Volver a la lista">${I.back}</button><button data-c="mreply">Responder</button><button data-c="mfwd">Reenviar</button><button data-c="mspam">Marcar como spam</button><button data-c="mdel">Eliminar</button></div><h2>${esc(o.sub)}</h2><p class="mfr"><b>${esc(o.from)}</b> &lt;${esc(o.addr)}&gt;</p>${o.body.map(p => `<p>${esc(p)}</p>`).join('')}${o.link ? `<button class="lnk" data-c="mlink">${esc(o.link)}</button>` : ''}${(o.att || []).map((a, i) => att(a, i)).join('')}</div>`;
    const d = m.draft; const comp = d && `<div class="mc"><header><b>Mensaje nuevo</b><button data-c="mx" aria-label="Descartar" title="Descartar">✕</button></header><label>Para<input data-mf="to" value="${esc(d.to)}" spellcheck="false" aria-label="Para"></label><label>CC<input data-mf="cc" value="${esc(d.cc)}" spellcheck="false" aria-label="CC"></label><label>Asunto<input data-mf="sub" value="${esc(d.sub)}" aria-label="Asunto"></label><textarea data-mf="body" aria-label="Mensaje" placeholder="Escribí tu mensaje">${esc(d.body)}</textarea>${d.att.map((a, i) => att(a, i, true)).join('')}<footer><button class="pri" data-c="msend">Enviar</button><button data-c="matt" title="Adjuntar archivo" aria-label="Adjuntar archivo">${I.clip}<span>Adjuntar</span></button></footer></div>`;
    return `<div class="mail"><nav><button class="pri" data-c="mnew">Redactar</button>${FOL.map(f => { const n = f[0] === 'in' ? m.list.filter(x => x.f === 'in' && !x.read).length : 0; return `<button data-c="mf:${f[0]}" class="${m.folder === f[0] ? 'on' : ''}">${f[1]}${n ? `<i>${n}</i>` : ''}</button>`; }).join('')}<small>4b@correo.red</small></nav><div class="mm">${read || list}</div>${comp || ''}</div>`;
  }

  /* ---------- comandos ---------- */
  A.cmd = (os, c, a, w) => {
    if (!w) return; const s = w.s, f = os.fs, m = os.mail; if (s.dp && /^m/.test(c) && c !== 'mdl') s.dp = false; const dr = () => os.drawWin(w); const t = s.tabs && s.tabs[s.cur]; const o = m && m.list.find(x => x.id === m.sel);
    const draft = x => { m.draft = Object.assign({ to: '', cc: '', sub: '', body: '', att: [] }, x); dr(); const i = w.el.querySelector(m.draft.to ? '.mc textarea' : '[data-mf=to]'); i.focus(); if (i.matches('textarea')) i.setSelectionRange(0, 0); };
    const dl = (d, via) => { const id = f.add('down', f.uniq('down', d.name), { size: d.size, ...(d.x || {}) }); (d.kids || []).forEach(k => f.add(id, k[0], { ...k[1] })); s.dls.unshift({ id, n: f.get(id).name }); s.dp = true; os.render(); os.emit({ type: 'download', id, name: d.name, via }); };
    const K = {
      ph: () => {
        const x = f.get(s.file); if (!x) return;
        if (a === 'next' || a === 'prev') { const v = { cwd: x.parent, sort: { k: 'name' } }; const L = os.items(v).filter(isImg); const i = L.findIndex(y => y.id === x.id); const n = L[(i + (a === 'next' ? 1 : -1) + L.length) % L.length]; if (n) { s.file = n.id; s.zoom = 1; s.rot = 0; } } else if (a === 'in') s.zoom = clamp(s.zoom + 0.25, 0.5, 3); else if (a === 'out') s.zoom = clamp(s.zoom - 0.25, 0.5, 3); else if (a === 'rot') s.rot = (s.rot + 90) % 360;
        dr(); os.emit({ type: 'photo', op: a });
      },
      pl: () => { s.play = !s.play; dr(); os.emit({ type: 'play', on: s.play }); },
      ca: () => { if (a === 'C') s.d = '0'; else if (a === '⌫') s.d = s.d.length > 1 ? s.d.slice(0, -1) : '0'; else if (a === '=') { s.d = A.eval(s.d); s.r = true; } else { const num = /[\d.]/.test(a); s.d = (s.d === '0' && a !== '.' && (num || a === '(')) || s.d === 'Error' || (s.r && num) ? a : s.d + a; s.r = false; } dr(); os.emit({ type: 'calc', d: s.d, eq: a === '=' }); },
      tm: () => { s.sel = a; dr(); os.emit({ type: 'tmsel', app: os.wins.find(x => x.id === a).app }); }, tmkill: () => { const x = os.wins.find(y => y.id === s.sel); if (x) { const app = x.app; os.close(x, true); os.focusWin(w, true); dr(); os.renderBar(); os.layout(); os.emit({ type: 'kill', app }); } },
      cfp: () => { s.page = a; dr(); os.emit({ type: 'page', p: a }); }, wp: () => { os.set.wall = +a; os.set.wimg = null; os.render(); os.emit({ type: 'set', k: 'wall' }); },
      unin: () => os.dlg({ t: 'Desinstalar aplicación', h: `<p>Se va a desinstalar <b>${esc(a)}</b> y toda su información.</p>`, b: [['si', 'Desinstalar', 1], ['', 'Cancelar']], f: r => { if (r !== 'si') return; os.set.apps = os.set.apps.filter(x => x !== a); os.render(); os.toast(`${a} se desinstaló.`); os.emit({ type: 'uninstall', n: a }); } }),
      scan: () => { os.set.scan = 'run'; dr(); os.after(1200, () => { os.set.scan = 'ok'; os.render(); os.emit({ type: 'scan' }); }); },
      upd: () => { os.set.upd = 'run'; dr(); os.after(1200, () => { os.set.upd = 'reboot'; os.render(); os.emit({ type: 'upd' }); }); },
      // navegador
      btnew: () => { s.tabs.push({ h: ['inicio'], i: 0 }); s.cur = s.tabs.length - 1; s.dp = false; dr(); const q = w.el.querySelector('.baddr'); if (q) q.focus(); os.emit({ type: 'tab', op: 'new' }); }, btsel: () => { s.cur = +a; s.dp = false; dr(); os.emit({ type: 'tab', op: 'sel' }); }, btx: () => { s.tabs.splice(+a, 1); if (!s.tabs.length) { os.close(w); return; } if (s.cur > +a || s.cur >= s.tabs.length) s.cur = Math.max(0, s.cur - 1); dr(); os.emit({ type: 'tab', op: 'close' }); },
      bback: () => { t.i--; dr(); os.emit({ type: 'web', url: cur(w), how: 'back' }); }, bfwd: () => { t.i++; dr(); os.emit({ type: 'web', url: cur(w), how: 'fwd' }); }, breload: () => { dr(); os.emit({ type: 'web', url: cur(w), how: 'reload' }); }, bgo: () => go(os, w, a),
      bfav: () => { const u = cur(w); s.fav = s.fav.includes(u) ? s.fav.filter(x => x !== u) : [...s.fav, u]; dr(); os.emit({ type: 'fav', url: u, on: s.fav.includes(u) }); }, bdls: () => { s.dp = !s.dp; dr(); os.emit({ type: 'dls' }); },
      bdl: () => { const d = DL[a]; if (d.bad) { s.dls.unshift({ n: d.name, bad: true }); s.dp = true; dr(); os.emit({ type: 'trap', kind: 'dl' }); } else dl(d, 'web'); },
      bdrop: () => { s.dls.splice(+a, 1); dr(); os.emit({ type: 'trapdrop' }); }, bkeep: () => { s.dls.splice(+a, 1); dl({ name: DL.trampa.name, size: DL.trampa.size }, 'trap'); os.emit({ type: 'trap', kind: 'keep' }); },
      bopen: () => { if (f.get(a)) os.openNode(a); else os.toast('Ese archivo ya no está en Descargas.'); }, bshow: () => { if (!f.get(a)) { os.toast('Ese archivo ya no está en Descargas.'); return; } s.dp = false; dr(); os.open('explorer', { cwd: f.get(a).parent, sel: [a] }); os.emit({ type: 'showin', id: a }); },
      // correo
      mf: () => { m.folder = a; m.sel = null; dr(); os.emit({ type: 'mail', op: 'folder', f: a }); }, mo: () => { m.sel = a; m.list.find(x => x.id === a).read = true; dr(); os.emit({ type: 'mail', op: 'open', id: a }); },
      mnew: () => { draft({}); os.emit({ type: 'mail', op: 'new' }); }, mreply: () => { draft({ to: o.addr, sub: /^Re:/.test(o.sub) ? o.sub : 'Re: ' + o.sub, re: o.id }); os.emit({ type: 'mail', op: 'reply', id: o.id }); },
      mfwd: () => { draft({ sub: 'Fwd: ' + o.sub, body: '\n\n--- Mensaje reenviado ---\n' + o.body.join('\n'), att: (o.att || []).slice() }); os.emit({ type: 'mail', op: 'fwd', id: o.id }); },
      mx: () => { m.draft = null; dr(); os.emit({ type: 'mail', op: 'discard' }); }, mattx: () => { m.draft.att.splice(+a, 1); dr(); os.emit({ type: 'mail', op: 'unattach' }); },
      matt: () => os.fileDlg({ mode: 'open', t: 'Adjuntar archivo', f: id => { const x = f.get(id); m.draft.att.push({ name: x.name, size: f.size(id), src: id }); dr(); os.emit({ type: 'mail', op: 'attach', id, name: x.name }); } }),
      msend: () => {
        const d = m.draft; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.to.trim())) { os.toast('La dirección en "Para" no es válida. Tiene que ser como nombre@correo.red'); os.emit({ type: 'mail', op: 'badto', to: d.to }); return; }
        const id = 's' + (m.list.length + 1); m.list.unshift({ id, f: 'sent', from: '4°B', addr: '4b@correo.red', to: d.to.trim(), cc: d.cc, sub: d.sub || '(sin asunto)', body: (d.body || ' ').split('\n').filter(Boolean).length ? d.body.split('\n').filter(Boolean) : [' '], att: d.att, read: true, re: d.re }); m.draft = null; dr(); os.toast('Mensaje enviado.'); os.emit({ type: 'mail', op: 'send', id });
      },
      mdel: () => { o.f = 'trash'; m.sel = null; dr(); os.toast('El correo pasó a la papelera.'); os.emit({ type: 'mail', op: 'del', id: o.id }); }, mspam: () => { o.f = 'spam'; m.sel = null; dr(); os.toast('Marcado como spam.'); os.emit({ type: 'mail', op: 'spam', id: o.id }); },
      mdl: () => { const x = o.att[+a]; dl({ name: x.name, size: x.size, x: x.x }, 'mail'); }, mlink: () => { go(os, w, 'premio-celular.click'); os.emit({ type: 'trap', kind: 'link' }); }
    };
    if (K[c]) K[c]();
  };
})();
