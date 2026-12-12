// Abre el juego en un Chrome sin ventana y corre todas las pruebas. Uso: node tests/run.mjs [ruta de Chrome]
// No necesita instalar nada: habla con el navegador por su protocolo de depuración (Node 22 o más nuevo).
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const chrome = [process.argv[2], process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
if (!chrome) { console.error('No encontré Chrome. Pasá la ruta como argumento.'); process.exit(2); }

const server = createServer(async (q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); const f = normalize(join(ROOT, u === '/' ? 'index.html' : u));
  if (!f.startsWith(ROOT)) { r.writeHead(403).end(); return; }
  try { const b = await readFile(f); r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const dir = await mkdtemp(join(tmpdir(), 'clic-'));
const br = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1366,800', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let code = 1;
try {
  const ws = await new Promise((ok, no) => { let t = ''; const k = setTimeout(() => no(new Error('El navegador no arrancó: ' + t)), 30000); br.stderr.on('data', d => { t += d; const m = t.match(/ws:\/\/\S+/); if (m) { clearTimeout(k); ok(m[0]); } }); br.on('exit', c => no(new Error('El navegador se cerró: ' + c + ' ' + t))); });
  const s = new WebSocket(ws); await new Promise((ok, no) => { s.onopen = ok; s.onerror = no; });
  let id = 0; const wait = new Map(); s.onmessage = e => { const m = JSON.parse(e.data); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } };
  let sid; const send = (method, params = {}) => new Promise((ok, no) => { const i = ++id; wait.set(i, m => m.error ? no(new Error(m.error.message)) : ok(m.result)); s.send(JSON.stringify({ id: i, method, params, sessionId: sid })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); sid = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 800, deviceScaleFactor: 1, mobile: false }); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.navigate', { url });
  for (let i = 0; i < 100 && !(await ev('!!window.APP && !!window.APP.os').catch(() => false)); i++) await new Promise(r => setTimeout(r, 100));
  await ev(`new Promise((ok,no)=>{const s=document.createElement('script');s.src='tests/e2e.js';s.onload=()=>ok(1);s.onerror=no;document.head.appendChild(s)})`);
  await ev('TEST.all();1'); let res = null; const t0 = Date.now();
  while (!(res = await ev('window.__res||null'))) { if (Date.now() - t0 > 480000) throw new Error('Tardó demasiado. Iba por ' + await ev(`APP.L ? APP.L.id + ' paso ' + (APP.i+1) : 'práctica'`)); await new Promise(r => setTimeout(r, 1000)); }
  console.log(JSON.stringify(res, null, 2)); code = res.ok ? 0 : 1;
  console.log(res.ok ? `\n✔ ${res.lecciones} lecciones, ${res.pasos} pasos: todo bien.` : `\n✘ ${res.bad.length + res.errs.length} problemas.`);
} catch (e) { console.error(e); }
br.kill(); server.close(); await new Promise(r => setTimeout(r, 500)); await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
process.exit(code);
