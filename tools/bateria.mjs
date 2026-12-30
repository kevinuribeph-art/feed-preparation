#!/usr/bin/env node
// La batería de regresión de la Mesa, de una orden (D-897). Copia `mesa/`, `portal/` y `tests/` a una carpeta temporal, la sirve
// en 127.0.0.1 en un puerto libre, la reparte entre varios Chrome sin ventana (cada uno con su perfil: su propio almacén) y junta
// el resultado. Nunca sirve la carpeta del repo. Sin dependencias: Node 22 o más nuevo y Chrome.
//
//   node tools/bateria.mjs                 entera, en 4 ventanas
//   node tools/bateria.mjs --solo=M3,E2    solo esas, en una ventana
//   node tools/bateria.mjs --ventanas 1    entera en una sola ventana, como el botón «Pasar la batería»
//   --sin-repetir      una prueba que cae no se repite: cuenta como fallo
//   --tiempos          tras una pasada entera en verde, apunta lo que tardó cada prueba en tests/bateria-tiempos.json
//   --raiz <carpeta>   otra copia del repo · --salida <archivo.json>   dónde dejar el resultado entero
//   --tope <min>       cuánto esperar a cada ventana (60) · --chrome <ruta>   otro Chrome (o la variable CHROME)
//   --cual             dice qué Chrome usaría y sale, para los guiones que lanzan el suyo
//
// Qué Chrome (D-898): el que se pida; si no, el Chrome de pruebas de Google (`chrome-headless-shell`, de «Chrome for Testing») más
// nuevo que haya en ~/.cache/puppeteer/ (o en PUPPETEER_CACHE_DIR), que no es una app: macOS no lo pone en el Dock ni un instante;
// si no está, Google Chrome, cuyo icono salta en el Dock cada vez que arranca. El de pruebas, nunca dentro de Documentos, Escritorio
// o Descargas: macOS pregunta si puede leer esa carpeta y, hasta que se contesta, sus páginas no arrancan. No se pone al día solo:
// cuando Google Chrome le saca una versión mayor, la orden lo dice. Se baja a mano, una vez y con el OK de Kevin, de
// https://storage.googleapis.com/chrome-for-testing-public/<versión>/mac-arm64/chrome-headless-shell-mac-arm64.zip (la versión
// estable, en https://googlechromelabs.github.io/chrome-for-testing/) y se descomprime en
// ~/.cache/puppeteer/chrome-headless-shell/mac_arm-<versión>/ (donde lo deja Puppeteer).
//
// El reparto: trozos seguidos, en el orden de siempre y cortados solo entre familias (M, E, JW…), para que cada prueba lleve
// delante las mismas de su familia que en la pasada entera. Lo que cae se repite después, sin carga, con las de su familia que van
// delante: si entonces pasa, cuenta como verde y se dice; si no, es un fallo. Cada ventana comprueba que las pruebas de la página
// (window.PRUEBAS) son las que se repartieron, y al juntar tiene que estar cada una, una sola vez.
// Las pruebas están en tests/regresion/, un archivo por zona, y su orden lo dice el índice de tests/regresion.js (D-902): si la
// carpeta y el índice no llevan lo mismo, no empieza. Con `--raiz` vale también una copia de antes, de una sola pieza.
// Sale con 0 (todo en verde), 1 (algo falla) o 2 (no se pudo pasar entera).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CACHE = () => process.env.PUPPETEER_CACHE_DIR || path.join(os.homedir(), '.cache', 'puppeteer');
const AQUI = fileURLToPath(import.meta.url);

export const familia = id => (/^[A-Za-z]+/.exec(id) || [id])[0];

// Los archivos de la batería, en su orden: el índice de tests/regresion.js (D-902). `null` si no lleva índice: una de antes, de una pieza.
export function indiceDe(fuente) {
  const L = fuente.split('\n'), a = L.findIndex(l => l.trim() === '// ---- índice ----'), b = L.findIndex(l => l.trim() === '// ---- /índice ----');
  if (a < 0 && b < 0) return null;
  const dentro = L.slice(a + 1, b), archivos = [];
  if (a < 0 || b < a || dentro.length < 3 || dentro.shift().trim() !== 'const INDICE = [' || dentro.pop().trim() !== '];') throw new Error('no entiendo el índice de tests/regresion.js');
  for (const l of dentro) {
    const m = /^\s*'([a-z0-9-]+\.js)',\s*\/\/ \S/.exec(l);
    if (!m) throw new Error('no entiendo esta línea del índice de tests/regresion.js: ' + l.trim().slice(0, 80));
    if (archivos.includes(m[1])) throw new Error('dos veces en el índice de tests/regresion.js: ' + m[1]);
    archivos.push(m[1]);
  }
  return archivos;
}

// El texto de las pruebas de una carpeta `tests/`. El índice y la carpeta tests/regresion/ tienen que llevar lo mismo, en los dos
// sentidos: una página no puede saber qué hay en una carpeta, así que un archivo sin apuntar daría verde sin sus pruebas.
export function fuenteDe(tests) {
  const cargador = fs.readFileSync(path.join(tests, 'regresion.js'), 'utf8'), indice = indiceDe(cargador), dir = path.join(tests, 'regresion');
  const hay = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => !f.startsWith('.')).sort() : null;
  if (!indice && !hay) return cargador;                    // una copia de antes, de una pieza (--raiz)
  if (!indice) throw new Error('hay una carpeta tests/regresion/ y tests/regresion.js no lleva su índice');
  const faltan = indice.filter(f => !(hay || []).includes(f)), sueltos = (hay || []).filter(f => !indice.includes(f));
  if (faltan.length || sueltos.length) {
    throw new Error('el índice de tests/regresion.js y la carpeta tests/regresion/ no cuadran' + (faltan.length ? ` · en el índice y no en la carpeta: ${faltan.join(', ')}` : '')
      + (sueltos.length ? ` · en la carpeta y no en el índice: ${sueltos.join(', ')}` : ''));
  }
  const txt = indice.map(f => fs.readFileSync(path.join(dir, f), 'utf8')), dobles = nombresDobles(indice, txt);
  if (dobles.length) throw new Error('nombres de primer nivel en dos sitios de tests/regresion/ (el segundo tapa al primero): ' + dobles.slice(0, 5).join(', '));
  return txt.join('\n');
}

// Los nombres de primer nivel (dos espacios de sangría) que se declaran dos veces: los archivos los comparten, y una `function`
// repetida tapa a la otra sin decir nada, así que otras pruebas pasarían a usar una ayuda que no es la suya.
export function nombresDobles(archivos, txt) {
  const de = new Map(), dobles = [];
  txt.forEach((x, k) => {
    for (const m of x.matchAll(/^  (?:(?:async )?function\*? ?|const |let |class )([\w$]+)/gm)) {
      if (de.has(m[1])) dobles.push(`${m[1]} (${de.get(m[1])} y ${archivos[k]})`);
      de.set(m[1], archivos[k]);
    }
  });
  return dobles;
}

// Los ids de las pruebas, en su orden, leídos de ese texto (cada una se apunta con `prueba('ID', …)` al principio de su línea).
export function listaDe(fuente) {
  const ids = [...fuente.matchAll(/^[ \t]*prueba\('([^']+)'/gm)].map(m => m[1]);
  const vistos = new Set(), dobles = [];
  for (const id of ids) { if (vistos.has(id)) dobles.push(id); vistos.add(id); }
  if (dobles.length) throw new Error('pruebas repetidas en la batería: ' + dobles.slice(0, 5).join(', '));
  return ids;
}

// Los tramos: las pruebas seguidas de una misma familia. Un tramo nunca se parte.
export function tramos(ids) {
  const t = [];
  for (const id of ids) { const u = t[t.length - 1]; if (u && familia(u[0]) === familia(id)) u.push(id); else t.push([id]); }
  return t;
}

// Lo que se calcula que tarda una prueba: lo apuntado; si no, la mediana de su familia; si no, la de todas.
function duracion(ids, ms) {
  const mediana = v => { const o = [...v].sort((a, b) => a - b); return o.length ? o[o.length >> 1] : 0; };
  const sabidas = ids.filter(i => ms[i] > 0), fam = {};
  for (const i of sabidas) (fam[familia(i)] ||= []).push(ms[i]);
  const todas = mediana(sabidas.map(i => ms[i])) || 1000;
  return id => (ms[id] > 0 ? ms[id] : (fam[familia(id)] ? mediana(fam[familia(id)]) : todas));
}

// Reparte las pruebas en `n` trozos seguidos de tiempo parecido, cortando solo entre tramos.
export function repartir(ids, ms = {}, n = 1) {
  const T = tramos(ids), d = duracion(ids, ms);
  n = Math.max(1, Math.min(n, T.length));
  const peso = T.map(t => t.reduce((s, i) => s + d(i), 0)), total = peso.reduce((a, b) => a + b, 0);
  const partes = [];
  let desde = 0, antes = 0;
  for (let k = 1; k <= n; k++) {
    let hasta = desde;                                   // el último tramo de esta parte
    if (k === n) hasta = T.length - 1;
    else {
      const meta = total * k / n, tope = T.length - 1 - (n - k);   // a cada parte que queda, un tramo como poco
      let s = antes + peso[desde];
      while (hasta < tope && Math.abs(s + peso[hasta + 1] - meta) <= Math.abs(s - meta)) { hasta++; s += peso[hasta]; }
    }
    for (let j = desde; j <= hasta; j++) antes += peso[j];
    partes.push(T.slice(desde, hasta + 1).flat());
    desde = hasta + 1;
  }
  return partes;
}

// Lo que se repite cuando algo cae: de cada tramo con una caída, desde su principio hasta la última que cayó.
export function paraRepetir(ids, caidas) {
  const c = new Set(caidas), out = [];
  for (const t of tramos(ids)) {
    let u = -1;
    t.forEach((id, i) => { if (c.has(id)) u = i; });
    if (u >= 0) out.push(...t.slice(0, u + 1));
  }
  return out;
}

// Junta lo de cada ventana ({ ids, res, error }) y lo de la repetición. `incompleta`: no se sabe cómo fue alguna prueba.
export function juntar(elegidas, partes, repe = null) {
  const errores = [], por = new Map(), veces = new Map();
  let incompleta = false;
  partes.forEach((p, k) => {
    const n = `ventana ${k + 1}`;
    if (!p.res) { incompleta = true; errores.push(`${n}: ${p.error || 'sin resultado'}`); return; }
    const dio = (p.res.pruebas || []).map(t => t.id);
    if (p.res.error) { incompleta = true; errores.push(`${n}: no se pudo pasar: ${p.res.error}`); }
    else if (dio.join() !== p.ids.join()) { incompleta = true; errores.push(`${n}: dio ${dio.length} pruebas y le tocaban ${p.ids.length}`); }
    if (p.res.limpieza) errores.push(`${n}: la limpieza falló: ${p.res.limpieza}`);
    for (const t of p.res.pruebas || []) { veces.set(t.id, (veces.get(t.id) || 0) + 1); por.set(t.id, { ...t, ventana: k + 1 }); }
  });
  const faltan = elegidas.filter(i => !por.has(i)), dobles = [...veces].filter(([, v]) => v > 1).map(([i]) => i);
  const deMas = [...por.keys()].filter(i => !elegidas.includes(i));
  const unas = (v) => v.slice(0, 8).join(', ') + (v.length > 8 ? '…' : '');
  if (faltan.length) { incompleta = true; errores.push(`faltan ${faltan.length} pruebas: ${unas(faltan)}`); }
  if (dobles.length) { incompleta = true; errores.push(`pasaron dos veces: ${unas(dobles)}`); }
  if (deMas.length) { incompleta = true; errores.push(`pasaron sin tocar: ${unas(deMas)}`); }
  const sola = new Map();
  if (repe) {
    if (!repe.res) errores.push('la repetición: ' + (repe.error || 'sin resultado'));
    else {
      if (repe.res.error) errores.push('la repetición: no se pudo pasar: ' + repe.res.error);
      if (repe.res.limpieza) errores.push('la repetición: la limpieza falló: ' + repe.res.limpieza);
      for (const t of repe.res.pruebas || []) sola.set(t.id, t);
    }
  }
  const pruebas = elegidas.filter(i => por.has(i)).map(i => {
    const t = por.get(i), s = sola.get(i);
    return !t.ok && s ? { ...t, repetida: { ok: s.ok, ms: s.ms, error: s.error } } : t;
  });
  const verde = t => t.ok || !!(t.repetida && t.repetida.ok);
  const fallos = pruebas.filter(t => !verde(t)), repetidas = pruebas.filter(t => !t.ok && verde(t));
  const raras = [...sola.values()].filter(t => !t.ok && por.has(t.id) && por.get(t.id).ok).map(t => t.id);
  return { ok: !errores.length && !fallos.length && elegidas.length > 0, incompleta, de: elegidas.length, pasan: pruebas.length - fallos.length,
    fallan: fallos.length, errores, fallos, repetidas, raras, pruebas };
}

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.pdf': 'application/pdf',
  '.mp4': 'video/mp4' };

// Sirve una carpeta, y solo esa, en 127.0.0.1 en un puerto libre: ni sube por «..» ni sigue un enlace que salga de ella.
export function servidor(raiz) {
  const base = fs.realpathSync(raiz), dentro = f => f === base || f.startsWith(base + path.sep);
  const sv = http.createServer((req, res) => {
    const fin = (c, t, h = {}) => { res.writeHead(c, { 'Content-Type': 'text/plain; charset=utf-8', ...h }); res.end(req.method === 'HEAD' ? undefined : t); };
    if (req.method !== 'GET' && req.method !== 'HEAD') return fin(405, 'solo GET');
    const [cruda, ...resto] = req.url.split('?');
    let ruta;
    try { ruta = decodeURIComponent(cruda); } catch (e) { return fin(400, 'ruta rara'); }
    if (ruta.includes('\0')) return fin(400, 'ruta rara');
    let f = path.join(base, path.normalize('/' + ruta)), st;
    if (!dentro(f)) return fin(403, 'fuera de la copia');
    try { f = fs.realpathSync(f); st = fs.statSync(f); } catch (e) { return fin(404, 'no está'); }
    if (!dentro(f)) return fin(403, 'fuera de la copia');
    if (st.isDirectory()) {
      if (!ruta.endsWith('/')) return fin(301, '', { Location: cruda + '/' + (resto.length ? '?' + resto.join('?') : '') });
      try { f = fs.realpathSync(path.join(f, 'index.html')); st = fs.statSync(f); } catch (e) { return fin(404, 'no está'); }
      if (!dentro(f)) return fin(403, 'fuera de la copia');
    }
    const cambio = new Date(Math.floor(st.mtimeMs / 1000) * 1000), visto = req.headers['if-modified-since'];
    if (visto && new Date(visto) >= cambio) { res.writeHead(304); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size,
      'Last-Modified': cambio.toUTCString() });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
  });
  return new Promise((ok, no) => {
    sv.once('error', no);
    sv.listen(0, '127.0.0.1', () => ok({ puerto: sv.address().port, cerrar: () => new Promise(r => { sv.closeAllConnections(); sv.close(() => r()); }) }));
  });
}

// El Chrome de pruebas más nuevo de una caché como la de Puppeteer (D-898):
// <caché>/chrome-headless-shell/<plataforma>-<versión>/chrome-headless-shell-<plataforma>/chrome-headless-shell
const versionDe = d => { const m = /-(\d+(?:\.\d+)*)$/.exec(d); return m ? m[1].split('.').map(Number) : null; };
const masNueva = (a, b) => { for (let k = 0; k < Math.max(a.length, b.length); k++) { const d = (b[k] || 0) - (a[k] || 0); if (d) return d; } return 0; };
export function chromeDePruebas(cache = CACHE()) {
  const base = path.join(cache, 'chrome-headless-shell');
  let dirs = [];
  try { dirs = fs.readdirSync(base); } catch (e) { return null; }
  for (const d of dirs.filter(versionDe).sort((x, y) => masNueva(versionDe(x), versionDe(y)))) {
    let dentro = [];
    try { dentro = fs.readdirSync(path.join(base, d)); } catch (e) { continue; }
    for (const s of dentro.filter(s => s.startsWith('chrome-headless-shell-')).sort()) {
      for (const exe of ['chrome-headless-shell', 'chrome-headless-shell.exe']) {
        const f = path.join(base, d, s, exe);
        try { if (fs.statSync(f).isFile()) return f; } catch (e) { /* esa versión está a medias: la siguiente */ }
      }
    }
  }
  return null;
}
export const cualChrome = (pedido, cache) => pedido || chromeDePruebas(cache) || CHROME;
const esApp = exe => /\.app\/Contents\/MacOS\//.test(exe);
// En macOS, una app que arranca sin ventana asoma un instante en el Dock (nace como app normal y se esconde a los 40 ms).
export const saltaEnElDock = (exe, plataforma = process.platform) => plataforma === 'darwin' && esApp(exe);
// El Chrome de pruebas no se pone al día solo: va atrasado cuando Google Chrome le saca una versión mayor.
export const versionDePruebas = exe => (/chrome-headless-shell[\\/][^\\/]*-(\d+(?:\.\d+)+)[\\/]/.exec(exe || '') || [])[1] || null;
export const atrasado = (dePruebas, deGoogle) => { const a = /^(\d+)\./.exec(dePruebas || ''), b = /^(\d+)\./.exec(deGoogle || ''); return !!(a && b && +a[1] < +b[1]); };
function versionDeGoogle() {                              // sin arrancarlo: las carpetas de sus versiones
  try {
    const vs = fs.readdirSync(path.join(path.dirname(path.dirname(CHROME)), 'Frameworks', 'Google Chrome Framework.framework', 'Versions')).filter(v => /^\d+(\.\d+)+$/.test(v));
    return vs.sort((x, y) => masNueva(x.split('.').map(Number), y.split('.').map(Number)))[0] || null;
  } catch (e) { return null; }
}
const real = f => { try { return fs.realpathSync(f); } catch (e) { return f; } };
// En macOS, un programa suelto dentro de Documentos, Escritorio o Descargas hace que el sistema pregunte si puede leer esa
// carpeta; hasta que alguien contesta, las páginas de ese Chrome no arrancan y la batería se queda esperando (29/12/2026).
export function enCarpetaProtegida(exe, casa = os.homedir(), plataforma = process.platform) {
  if (plataforma !== 'darwin' || esApp(exe)) return null;
  const f = path.resolve(exe);
  return ['Documents', 'Desktop', 'Downloads'].find(c => f.startsWith(path.join(casa, c) + path.sep)) || null;
}

export function opciones(argv) {
  const o = { ventanas: null, solo: [], raiz: path.resolve(path.dirname(AQUI), '..'), salida: null, tope: 60, repetir: true, tiempos: false,
    chrome: process.env.CHROME || null, cual: false };
  const a = [...argv];
  while (a.length) {
    let [k, v] = a.shift().split(/=(.*)/s);
    const val = () => {                                   // `--clave=valor` o `--clave valor`; otra opción no es un valor
      if (v === undefined && a.length && !a[0].startsWith('--')) v = a.shift();
      if (v === undefined || v === '') throw new Error(`${k} pide un valor`);
      return v;
    };
    if (k === '--ventanas') { o.ventanas = +val(); if (!Number.isInteger(o.ventanas) || o.ventanas < 1 || o.ventanas > 8) throw new Error('--ventanas: de 1 a 8'); }
    else if (k === '--solo') o.solo = val().split(',').map(s => s.trim()).filter(Boolean);
    else if (k === '--raiz') o.raiz = path.resolve(val());
    else if (k === '--salida') o.salida = path.resolve(val());
    else if (k === '--tope') { o.tope = +val(); if (!(o.tope > 0)) throw new Error('--tope: los minutos que se espera a cada ventana'); }
    else if (k === '--chrome') o.chrome = val();
    else if (k === '--sin-repetir') o.repetir = false;
    else if (k === '--tiempos') o.tiempos = true;
    else if (k === '--cual') o.cual = true;
    else throw new Error('no conozco ' + k);
  }
  if (o.tiempos && o.solo.length) throw new Error('--tiempos va con la batería entera');
  o.chrome = cualChrome(o.chrome);
  return o;
}

// Un Chrome sin ventana con su perfil temporal, y cómo hablarle.
async function abrirChrome(exe, ctx) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mesa-bateria-chrome-'));
  ctx.carpetas.push(dir);
  const ch = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--window-size=1400,1000', '--no-first-run',
    '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  ch.on('error', () => {});
  ctx.hijos.push(ch);
  let puerto = 0, pag = null;
  for (let i = 0; i < 150 && !puerto; i++) {
    try { puerto = +fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { /* aún no */ }
    if (!puerto) await sleep(200);
  }
  if (!puerto) throw new Error('Chrome no arrancó');
  for (let i = 0; i < 50 && !pag; i++) {
    try { pag = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find(t => t.type === 'page'); } catch (e) { /* aún no */ }
    if (!pag) await sleep(200);
  }
  if (!pag) throw new Error('Chrome no abrió su página');
  const ws = new WebSocket(pag.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no pude hablar con Chrome')); });
  let n = 0, muerto = false;
  const pend = new Map(), CERRADO = { error: { message: 'Chrome se cerró' } };
  ws.onmessage = m => { const d = JSON.parse(m.data), p = pend.get(d.id); if (p) { pend.delete(d.id); p(d); } };
  ws.onclose = () => { muerto = true; for (const p of pend.values()) p(CERRADO); pend.clear(); };
  const cdp = (method, params = {}) => new Promise(r => { if (muerto) return r(CERRADO); const i = ++n; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  return { cdp, cerrar: () => { try { ws.onclose = null; ws.close(); } catch (e) { /* */ } try { ch.kill(); } catch (e) { /* */ } } };
}

// Una ventana: abre la batería en `url` y espera su resultado. Devuelve { res, pared } o { res: null, error, pared }.
async function ventana(exe, url, lista, topeMs, ctx) {
  const t0 = Date.now(), pared = () => Math.round((Date.now() - t0) / 1000);
  let c;
  const mira = async expression => {
    const r = await c.cdp('Runtime.evaluate', { expression, returnByValue: true });
    if (r.error) throw new Error(r.error.message);
    return (r.result && r.result.result && r.result.result.value) || '';
  };
  try {
    c = await abrirChrome(exe, ctx);
    const nav = await c.cdp('Page.navigate', { url });
    if (nav.error || (nav.result && nav.result.errorText)) throw new Error('no se pudo abrir la batería: ' + (nav.error ? nav.error.message : nav.result.errorText));
    let vista = false;
    while (Date.now() - t0 < topeMs) {
      await sleep(1000);
      if (!vista) {                                      // primero, que estén todos sus archivos (D-902) y que sus pruebas sean las repartidas
        const quejas = await mira('window.BATERIA && (window.PRUEBAS || document.readyState === "complete") ? BATERIA.quejas() : ""');
        if (quejas) throw new Error(quejas);
        const p = await mira('window.PRUEBAS ? JSON.stringify(window.PRUEBAS) : ""');
        if (p) { vista = true; if (JSON.parse(p).join() !== lista.join()) throw new Error('las pruebas de la página no son las que se leen en sus archivos'); }
        else if (Date.now() - t0 > 60000) throw new Error('la página no dice sus pruebas (window.PRUEBAS) tras un minuto');
        continue;
      }
      const v = await mira('window.RESULTADO ? JSON.stringify(window.RESULTADO) : ""');
      if (v) return { res: JSON.parse(v), pared: pared() };
    }
    const iba = await mira('(document.getElementById("resumen") || {}).textContent || ""').catch(() => '');
    throw new Error(`sin terminar en ${Math.round(topeMs / 60000)} min` + (iba ? ` (${String(iba).slice(0, 80)})` : ''));
  } catch (e) {
    return { res: null, error: String((e && e.message) || e), pared: pared() };
  } finally { if (c) c.cerrar(); }
}

const dura = s => (s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s` : `${s} s`);

async function principal(argv) {
  const o = opciones(argv);
  const miraChrome = () => {
    if (!fs.existsSync(o.chrome)) throw new Error(`no encuentro Chrome en ${o.chrome} (--chrome <ruta> o la variable CHROME)`);
    const protegida = enCarpetaProtegida(real(o.chrome), real(os.homedir()));
    if (protegida) throw new Error(`ese Chrome está dentro de ${protegida}: macOS preguntaría si puede leer esa carpeta y, hasta que alguien conteste, sus páginas no arrancan. Muévelo a ~/.cache/puppeteer/chrome-headless-shell/`);
  };
  if (o.cual) { miraChrome(); console.log(o.chrome); return 0; }
  for (const d of ['mesa', 'portal', 'tests']) {
    if (!fs.existsSync(path.join(o.raiz, d)) || !fs.statSync(path.join(o.raiz, d)).isDirectory()) throw new Error(`no encuentro ${d}/ en ${o.raiz}`);
  }
  miraChrome();
  const ctx = { hijos: [], carpetas: [] };
  process.on('exit', () => {                             // solo lo que creó esta orden: sus Chrome y sus carpetas temporales
    for (const h of ctx.hijos) { try { h.kill(); } catch (e) { /* */ } }
    for (const c of ctx.carpetas) { try { fs.rmSync(c, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* */ } }
  });
  process.on('SIGINT', () => process.exit(130));
  process.on('SIGTERM', () => process.exit(143));

  const copia = fs.mkdtempSync(path.join(os.tmpdir(), 'mesa-bateria-'));
  ctx.carpetas.push(copia);
  for (const d of ['mesa', 'portal', 'tests']) fs.cpSync(path.join(o.raiz, d), path.join(copia, d), { recursive: true });
  const lista = listaDe(fuenteDe(path.join(copia, 'tests')));
  if (!lista.length) throw new Error('no encuentro ninguna prueba en tests/regresion.js ni en tests/regresion/');
  const raras = o.solo.filter(i => !lista.includes(i));
  if (raras.length) throw new Error('no existen las pruebas ' + raras.join(', '));
  const elegidas = o.solo.length ? lista.filter(i => o.solo.includes(i)) : lista;
  let ms = {};
  try { ms = JSON.parse(fs.readFileSync(path.join(o.raiz, 'tests', 'bateria-tiempos.json'), 'utf8')); } catch (e) { /* sin tiempos: a partes iguales */ }
  const partes = repartir(elegidas, ms, o.ventanas || (o.solo.length ? 1 : 4));
  const sv = await servidor(copia);
  const url = ids => `http://127.0.0.1:${sv.puerto}/tests/regresion.html?auto` + (ids.length === lista.length ? '' : '&solo=' + ids.join(','));
  if (process.platform === 'darwin') {                   // que el Mac no se duerma mientras pasa
    try { const c = spawn('caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore' }); c.on('error', () => {}); ctx.hijos.push(c); } catch (e) { /* */ }
  }

  const t0 = Date.now();
  const corridas = await Promise.all(partes.map(async (ids, k) => {
    await sleep(k * 500);
    return { ids, ...(await ventana(o.chrome, url(ids), lista, o.tope * 60000, ctx)) };
  }));
  const caidas = corridas.flatMap(c => (c.res ? (c.res.pruebas || []).filter(t => !t.ok).map(t => t.id) : []));
  let repe = null;
  if (o.repetir && caidas.length && corridas.every(c => c.res && !c.res.error)) {
    const ids = paraRepetir(elegidas, caidas);
    repe = { ids, ...(await ventana(o.chrome, url(ids), lista, o.tope * 60000, ctx)) };
  }
  const j = juntar(elegidas, corridas, repe), total = Math.round((Date.now() - t0) / 1000);
  const version = (corridas.find(c => c.res && c.res.version) || { res: {} }).res.version || '?';

  const L = [`Mesa ${version} · ${partes.length === 1 ? 'una ventana' : partes.length + ' ventanas'} · ${dura(total)}`];
  corridas.forEach((c, k) => L.push(`  ventana ${k + 1}: ${c.ids[0]} a ${c.ids[c.ids.length - 1]} · ${c.ids.length} pruebas · ${dura(c.pared)}`));
  if (repe) L.push(`  repetición sin carga: ${repe.ids.length} pruebas · ${dura(repe.pared)}`);
  L.push(j.fallan || j.incompleta ? `${j.pasan} pasan y ${j.fallan} fallan, de ${j.de}.` : `${j.pasan} de ${j.de} pasan.`);
  for (const e of j.errores) L.push(' ! ' + e);
  for (const t of j.fallos.slice(0, 20)) L.push(` ✗ ${t.id}: ${String((t.repetida && t.repetida.error) || t.error).replace(/\s+/g, ' ').slice(0, 300)}`);
  if (j.fallos.length > 20) L.push(` … y ${j.fallos.length - 20} más, en el resultado entero`);
  if (j.repetidas.length) {
    L.push(`Cayeron y pasaron al repetirlas sin carga, con su familia: ${j.repetidas.map(t => t.id).join(', ')}.`);
    for (const t of j.repetidas.slice(0, 10)) L.push(`   ${t.id}: ${String(t.error).replace(/\s+/g, ' ').slice(0, 160)}`);
  }
  if (j.raras.length) L.push(`En la repetición cayeron, y antes habían pasado (míralas): ${j.raras.join(', ')}.`);

  const paredes = corridas.map(c => c.pared), sinTiempo = elegidas.filter(i => !(ms[i] > 0)).length;
  if (o.tiempos) {
    if (!j.ok) L.push('No apunto los tiempos: la batería no pasó entera en verde.');
    else {
      const m = new Map(j.pruebas.map(t => [t.id, (t.repetida || t).ms]));
      const txt = '{\n' + tramos(lista).map(t => t.map(i => `${JSON.stringify(i)}:${m.get(i) || 0}`).join(',')).join(',\n') + '\n}\n';
      fs.writeFileSync(path.join(o.raiz, 'tests', 'bateria-tiempos.json'), txt);
      L.push('Tiempos apuntados en tests/bateria-tiempos.json.');
    }
  } else if (partes.length > 1 && !o.solo.length && (sinTiempo > elegidas.length / 10
    || Math.max(...paredes) > 1.4 * paredes.reduce((a, b) => a + b, 0) / paredes.length)) {
    L.push(`El reparto se ha quedado viejo (${sinTiempo} pruebas sin tiempo apuntado): pásala una vez con --tiempos.`);
  }
  if (saltaEnElDock(o.chrome)) L.push('Con Google Chrome, su icono salta en el Dock cada vez que arranca; con el Chrome de pruebas, no (CLAUDE.md, «Probar»).');
  const vp = versionDePruebas(o.chrome), vg = vp && versionDeGoogle();
  if (atrasado(vp, vg)) L.push(`El Chrome de pruebas (${vp}) va por detrás de Google Chrome (${vg}): baja el nuevo (cómo, en la cabecera de tools/bateria.mjs).`);
  const salida = o.salida || path.join(os.tmpdir(), `mesa-bateria-${process.pid}.json`);
  fs.writeFileSync(salida, JSON.stringify({ fecha: new Date().toISOString(), version, segundos: total, chrome: o.chrome,
    ventanas: corridas.map(c => ({ de: c.ids[0], a: c.ids[c.ids.length - 1], pruebas: c.ids.length, segundos: c.pared, error: c.error || null })),
    repeticion: repe ? { pruebas: repe.ids, segundos: repe.pared, error: repe.error || null } : null, ...j }));
  L.push('Todo: ' + salida);
  console.log(L.join('\n'));
  await sv.cerrar();
  return j.ok ? 0 : (j.incompleta ? 2 : 1);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(AQUI)) {
  principal(process.argv.slice(2)).then(c => process.exit(c), e => { console.log('No se pudo pasar la batería: ' + ((e && e.message) || e)); process.exit(2); });
}
