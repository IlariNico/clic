/* Sistema de archivos simulado: carpetas, archivos, papelera, ZIP y pendrive */
(function () {
  const TYPES = {
    txt: { t: 'Documento de texto', app: 'notepad', g: 'texto' },
    docx: { t: 'Documento de Word', app: 'doc', g: 'texto' },
    xlsx: { t: 'Hoja de cálculo de Excel', app: 'doc', g: 'planilla' },
    pptx: { t: 'Presentación de PowerPoint', app: 'doc', g: 'presentación' },
    pdf: { t: 'Documento PDF', app: 'doc', g: 'documento' },
    jpg: { t: 'Imagen JPG', app: 'photo', g: 'imagen' },
    png: { t: 'Imagen PNG', app: 'photo', g: 'imagen' },
    mp3: { t: 'Audio MP3', app: 'player', g: 'audio' },
    mp4: { t: 'Video MP4', app: 'player', g: 'video' },
    zip: { t: 'Carpeta comprimida (ZIP)', app: 'explorer', g: 'comprimido' },
    exe: { t: 'Aplicación', app: 'exe', g: 'programa' }
  };
  const ext = n => { const i = n.lastIndexOf('.'); return i > 0 ? n.slice(i + 1).toLowerCase() : ''; };
  const base = n => { const i = n.lastIndexOf('.'); return i > 0 ? n.slice(0, i) : n; };
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const BAD = /[\\/:*?"<>|]/;

  class FS {
    constructor() {
      this.n = {}; this.seq = 100; this.tick = 0; this.plugged = false;
      const root = (id, name, parent, x = {}) => { this.n[id] = Object.assign({ id, name, dir: true, parent, size: 0, date: FS.T0 - 9e9, sys: true }, x); };
      root('pc', 'Este equipo', null); root('bin', 'Papelera de reciclaje', null);
      root('C', 'Disco local (C:)', 'pc', { drive: 'C:', total: 256e9, used: 148e9 });
      root('D', 'PENDRIVE (D:)', 'pc', { drive: 'D:', total: 16e9, used: 3e9 });
      root('users', 'Usuarios', 'C'); root('progs', 'Archivos de programa', 'C'); root('win', 'Windows', 'C');
      root('home', '4B', 'users');
      FS.PLACES.forEach(([id, name]) => root(id, name, 'home'));
    }
    now() { this.tick += 60000; return FS.T0 + this.tick; }
    get(id) { return this.n[id]; }
    kids(id) { return Object.values(this.n).filter(x => x.parent === id && (x.id !== 'D' || this.plugged)); }
    child(pid, name) { const k = String(name).toLowerCase(); return this.kids(pid).find(x => x.name.toLowerCase() === k); }
    add(pid, name, o = {}) {
      const id = 'n' + (this.seq++);
      this.n[id] = Object.assign({ id, name, dir: false, parent: pid, size: o.dir ? 0 : 1200, date: this.now() }, o);
      return id;
    }
    /* 'Documentos/Anuario 4B/Fotos' · 'D:/Fotos' · '' = carpeta de la usuaria */
    find(path) {
      const ps = String(path).split('/').filter(Boolean); let cur = 'home';
      if (/^d:$/i.test(ps[0] || '')) { if (!this.plugged) return null; cur = 'D'; ps.shift(); }
      else if (/^c:$/i.test(ps[0] || '')) { cur = 'C'; ps.shift(); }
      for (const p of ps) { const k = this.child(cur, p); if (!k) return null; cur = k.id; }
      return this.n[cur];
    }
    has(path) { return !!this.find(path); }
    chain(id) { const out = []; let x = this.n[id]; while (x) { out.unshift(x); x = this.n[x.parent]; } return out; }
    path(id) {
      const ch = this.chain(id); if (ch[0] && ch[0].id !== 'pc') return ch.map(x => x.name).join('\\');
      const p = ch.slice(1).map(x => x.drive || x.name); return p.length ? (p.length === 1 ? p[0] + '\\' : p.join('\\')) : 'Este equipo';
    }
    root(id) { const ch = this.chain(id); return ch[0].id === 'pc' ? (ch[1] ? ch[1].id : 'pc') : ch[0].id; }
    inside(id, anc) { let x = this.n[id]; while (x) { if (x.id === anc) return true; x = this.n[x.parent]; } return false; }
    all(id) { const out = []; const go = p => this.kids(p).forEach(k => { out.push(k); go(k.id); }); go(id); return out; }
    size(id) {
      const x = this.n[id]; if (!x) return 0;
      if (ext(x.name) === 'zip' && !x.dir) return Math.round(this.kids(id).reduce((s, k) => s + this.size(k.id), 0) * 0.8) || x.size;
      return x.dir ? this.kids(id).reduce((s, k) => s + this.size(k.id), 0) : x.size;
    }
    type(x) {
      if (x.lnk || x.app) return 'Acceso directo'; if (x.drive) return 'Disco'; if (x.dir) return 'Carpeta de archivos';
      const e = ext(x.name); return TYPES[e] ? TYPES[e].t : e ? 'Archivo ' + e.toUpperCase() : 'Archivo';
    }
    isZip(id) { const x = this.n[id]; return !!x && !x.dir && ext(x.name) === 'zip'; }
    inZip(id) { let x = this.n[id]; while (x) { if (this.isZip(x.id)) return true; x = this.n[x.parent]; } return false; }
    uniq(pid, name, how = 'num') {
      if (!this.child(pid, name)) return name;
      const isF = ext(name) !== ''; const b = isF ? base(name) : name, e = isF ? name.slice(b.length) : '';
      if (how === 'copia') { let t = `${b} - copia${e}`, i = 2; while (this.child(pid, t)) t = `${b} - copia (${i++})${e}`; return t; }
      let i = 2, t; do { t = `${b} (${i++})${e}`; } while (this.child(pid, t)); return t;
    }
    clone(id, pid, name) {
      const x = this.n[id]; const nid = this.add(pid, name || x.name, { ...x, id: undefined, parent: undefined, name: undefined, sys: undefined, from: undefined });
      Object.assign(this.n[nid], { id: nid, parent: pid, name: name || x.name }); ['sys', 'from'].forEach(k => delete this.n[nid][k]);
      this.kids(id).filter(k => k.id !== nid).forEach(k => this.clone(k.id, nid)); return nid;
    }
    del(id) { this.kids(id).forEach(k => this.del(k.id)); delete this.n[id]; }
    conflicts(ids, dest) { return ids.filter(id => { const x = this.n[id]; return x && x.parent !== dest && this.child(dest, x.name); }); }
    /* mode: replace | skip | both */
    copy(ids, dest, mode = 'both') {
      const out = [];
      ids.forEach(id => {
        const x = this.n[id]; if (!x || (x.dir && this.inside(dest, id))) return;
        if (x.parent === dest) { out.push(this.clone(id, dest, this.uniq(dest, x.name, 'copia'))); return; }
        const c = this.child(dest, x.name);
        if (c && mode === 'skip') return;
        if (c && mode === 'replace') this.del(c.id);
        out.push(this.clone(id, dest, this.uniq(dest, x.name)));
      });
      return out;
    }
    move(ids, dest, mode = 'both') {
      const out = [];
      ids.forEach(id => {
        const x = this.n[id]; if (!x || x.sys || this.inside(dest, id) || x.parent === dest) return;
        const c = this.child(dest, x.name);
        if (c && mode === 'skip') return;
        if (c && mode === 'replace') this.del(c.id);
        x.name = this.uniq(dest, x.name); x.parent = dest; delete x.from; out.push(id);
      });
      return out;
    }
    trash(ids) { ids.forEach(id => { const x = this.n[id]; if (!x || x.sys) return; x.from = x.parent; x.parent = 'bin'; x.gone = this.now(); }); }
    restore(ids) {
      ids.forEach(id => { const x = this.n[id]; if (!x) return; const to = this.n[x.from] && !this.inside(x.from, 'bin') ? x.from : 'desk'; x.name = this.uniq(to, x.name); x.parent = to; delete x.from; delete x.gone; });
    }
    zip(ids) {
      const f = this.n[ids[0]]; const pid = f.parent; const name = this.uniq(pid, (f.dir ? f.name : base(f.name)) + '.zip');
      const z = this.add(pid, name, { size: 1000 }); ids.forEach(id => this.clone(id, z)); return z;
    }
    unzip(id) {
      const z = this.n[id]; const d = this.add(z.parent, this.uniq(z.parent, base(z.name)), { dir: true });
      this.kids(id).forEach(k => this.clone(k.id, d)); return d;
    }
    bad(name) { return BAD.test(name); }
    snap() { return JSON.stringify({ n: this.n, seq: this.seq, tick: this.tick, plugged: this.plugged }); }
    unsnap(s) { Object.assign(this, JSON.parse(s)); }
  }
  FS.T0 = new Date(2026, 11, 1, 10, 0).getTime();
  FS.PLACES = [['desk', 'Escritorio'], ['down', 'Descargas'], ['docs', 'Documentos'], ['pics', 'Imágenes'], ['music', 'Música'], ['vids', 'Videos']];
  FS.TYPES = TYPES; FS.ext = ext; FS.base = base; FS.norm = norm;
  FS.fmtSize = b => b >= 1e9 ? (b / 1e9).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' GB' : b >= 1e6 ? (b / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' MB' : b >= 1000 ? Math.round(b / 1000).toLocaleString('es-AR') + ' KB' : b + ' bytes';
  FS.fmtDate = d => new Date(d).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', '');
  window.FS = FS;
})();
