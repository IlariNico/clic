/* Datos centrales: los archivos del viaje y del anuario de 4°B */
(function () {
  const day = (d, h = 10) => new Date(2026, 10, d, h, 15).getTime();
  const TXT = {
    frases: 'Frases para el anuario\n\nSofi: "¿Ya llegamos?"\nMartina: "Cinco minutos más, porfa"\nValen: "Yo no fui"\nCami: "¿Alguien tiene cargador?"\nLu: "Sacame otra que salí mal"\nJuli: "Perdí la mochila (de nuevo)"',
    lista: 'Lista de 4°B\n\nCami\nJuli\nLu\nMartina\nSofi\nValen',
    ideas: 'Ideas para el anuario\n\n- Una foto grupal en la tapa\n- Frases graciosas\n- La canción del viaje',
    leeme: 'Hola!\n\nEste año te toca armar el anuario de 4°B.\nEn Descargas hay de todo mezclado: fotos, textos, música.\n\nSuerte!\nLa profe Laura'
  };
  const DOC = {
    carta: ['Carta de la profe', 'Queridas alumnas de 4°B:', 'Qué lindo fue compartir este viaje con ustedes. Me llevo las risas en el micro, la fogata y el mate frente al lago.', 'Gracias por todo. Las quiero mucho.', 'Laura'],
    auto: ['Autorización de viaje', 'Autorizo a mi hija a participar del viaje de egresadas a Bariloche del 9 al 15 de noviembre de 2026.', 'Firma del adulto responsable: ____________'],
    cuento: ['La mochila perdida', 'Juli buscó su mochila en el micro, en el hotel y hasta en la nieve. Siempre la había tenido puesta.'],
    histo: ['Trabajo de Historia', 'La Revolución de Mayo de 1810. Causas, hechos y consecuencias.']
  };
  const SHEET = [['Gasto', 'Monto'], ['Micro', '$ 900.000'], ['Hotel', '$ 1.200.000'], ['Excursiones', '$ 450.000'], ['Total', '$ 2.550.000']];

  function build(o = {}) {
    const f = new FS();
    const A = (p, name, x) => f.add(p, name, x);
    const img = (p, name, k, d, mb) => A(p, name, { k, date: day(d, 9 + d % 9), size: mb * 1e6 });
    // Descargas: el lío de siempre
    if (!o.emptyDown) {
      img('down', 'Foto grupal.jpg', 'grupo', 12, 3.4); img('down', 'Lago.jpg', 'lago', 10, 2.8); img('down', 'Fogata.jpg', 'fogata', 11, 2.1); img('down', 'Nieve.jpg', 'nieve', 13, 4.2);
      A('down', 'Autorización.pdf', { doc: DOC.auto, date: day(2), size: 240000 });
      A('down', 'Canción del viaje.mp3', { date: day(14), size: 5.2e6 });
      A('down', 'Carta de la profe.docx', { doc: DOC.carta, date: day(17), size: 38000 });
      A('down', 'Frases.txt', { c: TXT.frases, date: day(16), size: 900 });
      A('down', 'Presupuesto.xlsx', { sheet: SHEET, date: day(3), size: 21000 });
      A('down', 'Video del baile.mp4', { k: 'baile', date: day(15), size: 86e6 });
    }
    // Documentos
    const esc = A('docs', 'Escuela', { dir: true, date: day(1) });
    const hi = A(esc, 'Historia', { dir: true, date: day(1) }), le = A(esc, 'Lengua', { dir: true, date: day(1) });
    A(hi, 'Trabajo de Historia.docx', { doc: DOC.histo, date: day(5), size: 52000 }); A(le, 'Cuento.docx', { doc: DOC.cuento, date: day(6), size: 34000 });
    A('docs', 'Lista de 4B.txt', { c: TXT.lista, date: day(4), size: 400 }); A('docs', 'Ideas.txt', { c: TXT.ideas, date: day(7), size: 500 });
    // Imágenes, música, videos
    const vi = A('pics', 'Viaje', { dir: true, date: day(9) });
    img(vi, 'Cerro.jpg', 'cerro', 9, 3.1); img(vi, 'Chocolate.jpg', 'chocolate', 10, 1.9); img(vi, 'Micro.jpg', 'micro', 9, 2.2);
    img('pics', 'Gato.jpg', 'gato', 3, 1.4); A('music', 'Tema de la promo.mp3', { date: day(8), size: 4.8e6 });
    A('vids', 'Ensayo.mp4', { k: 'baile', date: day(6), size: 120e6 });
    // sistema
    A('progs', 'Navegador', { dir: true, sys: true }); A('win', 'System32', { dir: true, sys: true });
    // Pendrive
    const dj = A('D', 'Fotos de Juli', { dir: true, date: day(18) }); img(dj, 'Selfie.jpg', 'grupo2', 12, 2.4); img(dj, 'Atardecer.jpg', 'atardecer', 13, 2.6);
    // Escritorio
    A('desk', 'Leeme.txt', { c: TXT.leeme, date: day(20), size: 300 });
    if (o.f) o.f(f, A, img);
    f.tick = 0;
    return f;
  }
  /* carpeta del anuario ya organizada */
  function anuario(f) {
    const a = f.add('docs', 'Anuario 4B', { dir: true });
    const o = { a, fotos: f.add(a, 'Fotos', { dir: true }), textos: f.add(a, 'Textos', { dir: true }), musica: f.add(a, 'Música', { dir: true }) };
    return o;
  }
  /* correos de ejemplo (direcciones inventadas) */
  function mail() {
    return { folder: 'in', sel: null, draft: null, list: [
      { id: 'm1', f: 'in', from: 'Profe Laura', addr: 'laura@correo.red', sub: 'Textos para el anuario', body: ['Hola chicas:', 'Les mando las palabras de despedida para poner en el anuario. El archivo va adjunto.', 'Cuando lo tengan, ¿me mandan la foto grupal? Gracias!', 'Laura'], att: [{ name: 'Palabras de despedida.docx', size: 41000, x: { doc: ['Palabras de despedida', 'Crecer también es despedirse. Que el viaje siga.'] } }], read: false },
      { id: 'm2', f: 'in', from: 'SUPER PREMIOS', addr: 'ganaste@premi0s-gratis.click', sub: 'GANASTE un celular!!! Reclamalo YA', body: ['Felisitaciones!! Tu correo fue elejido entre 1.000.000.', 'Tenés 10 MINUTOS para reclamar tu celular o lo perdés. Entrá y poné tu contraseña.'], link: 'RECLAMAR MI PREMIO', read: false },
      { id: 'm3', f: 'in', from: 'Juli', addr: 'juli@correo.red', sub: '¿A qué hora nos juntamos?', body: ['Hola! ¿A qué hora nos juntamos para armar el anuario?', 'Yo puedo a las 17. Avisame!'], read: false },
      { id: 'm4', f: 'in', from: 'Biblioteca', addr: 'biblioteca@escuela12.red', sub: 'Horarios de impresión', body: ['La impresora de la biblioteca funciona de 8 a 16.'], read: true }
    ] };
  }
  window.DATA = { build, anuario, mail, TXT, DOC, SHEET, day };
})();
