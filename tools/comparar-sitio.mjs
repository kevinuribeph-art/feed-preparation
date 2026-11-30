#!/usr/bin/env node
// node tools/comparar-sitio.mjs — cómo sirve un sitio (el portal o la Mesa) y si otro lo sirve igual (D-468). Node 18+, sin
// dependencias; usa curl. Solo lee: GET, HEAD y métodos sin cuerpo.
//
//   tabla <portal|mesa> <salida> [--base URL] [--host NOMBRE] [--resolve h:443:IP] [-4|-6] [--ref REF] [--nombre N]
//       pide cada ruta (cada archivo de portal/ o mesa/ en REF, por defecto HEAD, sus variantes de .html y barra, lo
//       desconocido y lo que nunca se sirve), los métodos, la compresión, el ETag y el 304, Range, CORS y http://, y escribe
//       <salida>/<N>.json (todo) y <N>.md (la tabla). --host manda ese Host (para un Caddy local en http://127.0.0.1).
//   comparar <a.json> <b.json>
//       compara dos tablas ruta a ruta (código, Location, tipo, cuerpo y cabeceras) y separa las diferencias esperadas de
//       las que no; sale con 1 si hay alguna que no se esperaba.
//   huellas <portal|mesa> --base URL [--host NOMBRE] [--resolve h:443:IP] [--intentos N] [--antes REF]
//       que cada archivo de la carpeta en el disco (salvo _headers) se sirve con los mismos bytes (una página, sin su .html);
//       con --antes, que lo que había en REF y ya no está se sirve como lo desconocido (index.html); sale con 1 si alguno no
//       (lo usa la Action tras desplegar). Repite hasta N veces (por defecto 1) los que fallan, con 20 s entre medias.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync, rmSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as zlib from 'node:zlib';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
export const NOMBRES = { portal: 'clientes.uribevisuals.studio', mesa: 'mesa.uribevisuals.studio' };
// Las cabeceras que cambian solas o que pone cada proveedor; no se comparan.
export const VARIABLES = ['date', 'cf-ray', 'report-to', 'nel', 'server-timing', 'alt-svc', 'fly-request-id', 'via', 'age',
  'server', 'cf-cache-status', 'speculation-rules', 'content-length', 'etag', 'last-modified', 'connection',
  'transfer-encoding', 'keep-alive'];

function opciones(resto) {
  const o = { extra: [], base: null, host: null, ref: 'HEAD', nombre: null, intentos: 1, antes: null };
  for (let i = 0; i < resto.length; i++) {
    const a = resto[i];
    if (a === '--resolve') o.extra.push('--resolve', resto[++i]);
    else if (a === '-4' || a === '-6') o.extra.push(a);
    else if (a === '--base') o.base = resto[++i].replace(/\/$/, '');
    else if (a === '--host') o.host = resto[++i];
    else if (a === '--ref') o.ref = resto[++i];
    else if (a === '--nombre') o.nombre = resto[++i];
    else if (a === '--intentos') o.intentos = Math.max(1, +resto[++i] || 1);
    else if (a === '--antes') o.antes = resto[++i];
    else throw new Error('opción desconocida: ' + a);
  }
  return o;
}

// Los archivos de la carpeta del sitio en REF (sin _headers), como rutas públicas.
export function archivos(sitio, ref = 'HEAD') {
  const r = spawnSync('git', ['-C', RAIZ, 'ls-tree', '-r', '--name-only', ref, sitio + '/'], { encoding: 'utf8' });
  if (r.status) throw new Error('git ls-tree: ' + r.stderr);
  return r.stdout.trim().split('\n').filter(Boolean).map(f => f.slice(sitio.length + 1)).filter(f => f !== '_headers');
}
const ruta = f => '/' + f.split('/').map(encodeURIComponent).join('/');
export const huella = b => createHash('sha256').update(b).digest('hex').slice(0, 16);
// gzip y br, de Node; zstd (el proxy de Fly comprime en br o zstd si se le pide, D-468), de Node 22.15 o más o, si no lo
// tiene, del programa `zstd` (está en los servidores de GitHub). Lanza si no sabe: la fila sale distinta, nunca en verde.
export function descomprimir(ce, b) {
  if (ce === 'gzip') return zlib.gunzipSync(b);
  if (ce === 'br') return zlib.brotliDecompressSync(b);
  if (ce === 'zstd') {
    if (zlib.zstdDecompressSync) return zlib.zstdDecompressSync(b);
    const r = spawnSync('zstd', ['-dcq'], { input: b, maxBuffer: 64 << 20 });
    if (r.status === 0) return r.stdout;
  }
  throw new Error('no sé descomprimir ' + ce);
}

export function rutas(sitio, ref = 'HEAD') {
  const fs = archivos(sitio, ref);
  const out = new Set(['/', '/index.html', '/index', '/index.html?x=1', '/index/', '/no-existe', '/no-existe.html', '/no-existe/',
    '/_headers', '/favicon.ico', '/robots.txt', '/README.md', '/CLAUDE.md', '/DECISIONES.md', '/.env', '/.git/config',
    '/tools/web.mjs', '/tests/regresion.html', '/servidor/esquema.sql', '/Dockerfile', '/fly.toml', '/.dockerignore',
    '/Caddyfile', '/fly/Caddyfile', '/srv/index.html', '/index.html.etag', '//', '/Index.html', '/%2e%2e/.env', '/a/../index.html']);
  const dirs = new Set();
  for (const f of fs) {
    const p = ruta(f);
    out.add(p);
    for (let d = dirname(f); d !== '.'; d = dirname(d)) dirs.add(d);
    if (/\.html$/.test(f)) {
      const sin = p.replace(/\.html$/, '');
      if (!/(^|\/)index\.html$/.test(f)) { out.add(sin); out.add(sin + '/'); out.add(p + '?x=1'); }
    } else if (/\.(js|css|svg)$/.test(f)) out.add(p + '/');
  }
  for (const d of dirs) { out.add(ruta(d)); out.add(ruta(d) + '/'); out.add(ruta(d) + '/no-existe.txt'); }
  const js = sitio === 'portal' ? '/portal.js' : '/mesa.js';
  out.add(js + '?v=1.5'); out.add(js + '.etag');
  out.add('/?x=%2e%2e'); out.add('/%2e./x'); out.add('/.%2e/x'); out.add('/?'); out.add('/../x'); out.add('/a/%2e%2e/x'); out.add('/%2e%2e%2fx'); out.add('/%2fx.html');
  if (sitio === 'portal') out.add('/FUENTES/SchibstedGrotesk-Regular.woff2');
  return [...out];
}

function hacer(o, ruta, args = [], tmp) {
  const base = o.base;
  rmSync(tmp, { force: true });
  const cab0 = o.host ? ['-H', 'Host: ' + o.host] : [];
  const r = spawnSync('curl', ['-sS', '--path-as-is', '--max-time', '20', '-o', tmp, '-D', '-', '-w', '\n@@%{http_code} %{remote_ip} %{http_version}',
    ...o.extra, ...cab0, ...args, base + ruta], { encoding: 'latin1', maxBuffer: 1 << 26 });
  const out = r.stdout || '';
  const fin = out.lastIndexOf('\n@@');
  const [code, ip, ver] = out.slice(fin + 3).trim().split(' ');
  const bloques = out.slice(0, fin).split(/\r?\n\r?\n/).filter(b => b.trim());
  const ult = bloques[bloques.length - 1] || '';
  const cab = {};
  for (const l of ult.split(/\r?\n/).slice(1)) {
    const k = l.indexOf(':'); if (k <= 0) continue;
    const n = l.slice(0, k).trim().toLowerCase(), v = l.slice(k + 1).trim();
    cab[n] = cab[n] ? cab[n] + ' | ' + v : v;
  }
  let sha = null, bytes = 0, shaDec;
  try {
    const b = readFileSync(tmp); bytes = b.length; sha = huella(b);
    const ce = cab['content-encoding'];   // lo comprimido, también descomprimido: tiene que ser el mismo archivo
    if (ce) shaDec = huella(descomprimir(ce, b));
  } catch {}
  return { ruta, args, code: +code, ip, ver, cab, bytes, sha, shaDec, err: r.stderr?.trim() || undefined };
}

export function tabla(sitio, o) {
  const tmpd = mkdtempSync(join(tmpdir(), 'comparar-')), tmp = join(tmpd, 'cuerpo');
  const filas = [], c = (r, a) => { const f = hacer(o, r, a, tmp); filas.push(f); return f; };
  try {
    for (const r of rutas(sitio, o.ref)) c(r);
    for (const m of ['HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH']) c('/', m === 'HEAD' ? ['-I'] : ['-X', m]);
    const js = sitio === 'portal' ? '/portal.js' : '/mesa.js';
    c(js, ['-X', 'POST']);
    for (const p of ['/', js]) {
      for (const ae of ['br', 'gzip', 'zstd', 'br, gzip, zstd', 'identity']) c(p, ['-H', 'Accept-Encoding: ' + ae]);
      const prim = c(p, []);
      if (prim.cab.etag) c(p, ['-H', 'If-None-Match: ' + prim.cab.etag]);
      const gz = filas.find(f => f.ruta === p && f.args[1] === 'Accept-Encoding: gzip');
      if (gz?.cab.etag) c(p, ['-H', 'Accept-Encoding: gzip', '-H', 'If-None-Match: ' + gz.cab.etag]);
      c(p, ['-H', 'If-None-Match: "otro"']);
      c(p, ['-H', 'If-Modified-Since: Sat, 01 Jan 2000 00:00:00 GMT']);
    }
    c(js, ['-H', 'Range: bytes=0-9']);
    // lo que la tabla del 22/11 no pedía (revisión del 30/11): que lo decida Pages
    c('/', ['-H', 'If-Modified-Since: Fri, 01 Jan 2100 00:00:00 GMT']);
    c('/', ['-H', 'If-Match: "otro"']);
    c('/', ['-H', 'If-Unmodified-Since: Sat, 01 Jan 2000 00:00:00 GMT']);
    const pag = archivos(sitio, o.ref).find(f => /^[a-z0-9-]+\.html$/.test(f) && f !== 'index.html');
    if (pag) { const x = '/' + pag; c(x, ['-X', 'POST']); c(x.replace(/\.html$/, '/'), ['-X', 'POST']); c(x + '?'); c(x.replace(/\.html$/, '?')); c('/' + pag[0].toUpperCase() + pag.slice(1)); c(x.replace(/\.html$/, '').toUpperCase()); }
    c('/index.html', ['-X', 'OPTIONS']);
    const fuente = sitio === 'portal' ? '/fuentes/SchibstedGrotesk-Regular.woff2' : '/kits/uribe.json';
    c(fuente, ['-H', 'Origin: null']);
    c(fuente, ['-H', 'Origin: https://ejemplo.com']);
    c(fuente, ['-H', 'Origin: https://ejemplo.com', '-X', 'OPTIONS', '-H', 'Access-Control-Request-Method: GET']);
    c('/', ['--http1.1']);
    if (/^https:/.test(o.base)) {
      const host = new URL(o.base).host;
      const r = spawnSync('curl', ['-sS', '--max-time', '20', '-o', '/dev/null', '-D', '-', ...o.extra.filter(x => x === '-4' || x === '-6'),
        ...(o.extra.includes('--resolve') ? ['--resolve', o.extra[o.extra.indexOf('--resolve') + 1].replace(':443:', ':80:')] : []),
        ...(o.host ? ['-H', 'Host: ' + o.host] : []),   // por <app>.fly.dev, como el resto de la tabla: si no, Fly redirige a su nombre
        `http://${host}/privacidad?x=1`], { encoding: 'latin1' });
      const l = (r.stdout || '').split(/\r?\n/), cab = {};
      for (const x of l.slice(1)) { const k = x.indexOf(':'); if (k > 0) cab[x.slice(0, k).trim().toLowerCase()] = x.slice(k + 1).trim(); }
      filas.push({ ruta: 'http:///privacidad?x=1', args: [], code: +(l[0] || '').split(' ')[1], cab, bytes: 0, sha: null });
    }
  } finally { rmSync(tmpd, { recursive: true, force: true }); }
  return { sitio, base: o.base, host: o.host, extra: o.extra, ref: o.ref, cuando: new Date().toISOString(), filas };
}

function md(t) {
  const out = [`# ${t.sitio} · ${t.base}${t.host ? ' (Host ' + t.host + ')' : ''} ${t.extra.join(' ')} · ${t.cuando}`, '',
    '| Ruta | Extra | Código | Location | Tipo | Codif. | Bytes | Huella | ETag |', '|---|---|---|---|---|---|---|---|---|'];
  for (const f of t.filas) out.push(`| \`${f.ruta}\` | ${f.args.join(' ').replace(/\|/g, '/')} | ${f.code} | ${f.cab.location || ''} | ${f.cab['content-type'] || ''} | ${f.cab['content-encoding'] || ''} | ${f.bytes} | ${f.sha || ''} | ${(f.cab.etag || '').replace(/\|/g, '/')} |`);
  out.push('', '## Cabeceras (sin ' + VARIABLES.join(', ') + ', location, content-type, content-encoding, content-range, vary)', '');
  const grupos = new Map();
  for (const f of t.filas) {
    const k = Object.entries(f.cab).filter(([n]) => !VARIABLES.includes(n) && !['location', 'content-type', 'content-encoding', 'content-range', 'vary'].includes(n)).sort().map(([n, v]) => `${n}: ${v}`).join('\n');
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(`${f.code} ${f.ruta} ${f.args.join(' ')}`.trim());
  }
  for (const [k, rs] of grupos) out.push('```', k, '```', 'En: ' + rs.map(r => '`' + r + '`').join(', '), '');
  return out.join('\n');
}

const clave = f => f.ruta + ' ' + f.args.filter(a => !/^If-None-Match: (?!"otro")/.test(a)).join(' ');
const encabezados = f => Object.fromEntries(Object.entries(f.cab).filter(([n]) => !VARIABLES.includes(n) && !['location', 'content-type', 'content-encoding', 'content-range', 'vary'].includes(n)));

// Las diferencias que se esperan entre Pages y Caddy (y las de un Caddy local sin Fly delante). Cada una dice por qué.
// Cada una mira solo sus campos: en esas filas, cualquier otra diferencia (el código, el tipo, una cabecera) cuenta.
const COMPRESIONES = ['', 'gzip', 'br', 'zstd'], claro = x => x.cab['content-encoding'] ? x.shaDec : x.sha;
export const ESPERADAS = [
  { clave: 'compresion', por: 'el mismo archivo con otra compresión (Caddy da gzip; delante, el proxy de Fly comprime en br o zstd si se le pide; otro compresor, otros bytes)',
    es: (a, b, campo) => ['codificación', 'cuerpo'].includes(campo) && a.code === b.code && claro(a) != null && claro(a) === claro(b)
      && [a, b].every(x => COMPRESIONES.includes(x.cab['content-encoding'] || '')) },
  { clave: 'rara', por: 'una ruta rara («..» o %2f): Pages a veces da 400; Caddy la limpia y nunca sale de la carpeta (tests/fly.mjs lo exige)',
    es: (a, b) => { const c = a.ruta.split('?')[0]; return (/%2f/i.test(c) || decodeURIComponent(c.replace(/%2f/gi, '')).split('/').includes('..')) && [a, b].every(x => [200, 308, 400].includes(x.code)); } },
  { clave: 'http', por: 'http:// solo se pide por https (un Caddy local no tiene la redirección de Fly)', es: (a, b, campo) => campo === 'fila' },
];

export function comparar(A, B) {
  const ib = new Map(B.filas.map(f => [clave(f), f]));
  const malas = [], esperadas = [], faltan = [];
  for (const a of A.filas) {
    const b = ib.get(clave(a));
    if (!b) { faltan.push(clave(a)); continue; }
    const dif = [];
    if (a.code !== b.code) dif.push(['código', a.code, b.code]);
    if ((a.cab.location || '') !== (b.cab.location || '')) dif.push(['location', a.cab.location, b.cab.location]);
    if ((a.cab['content-type'] || '') !== (b.cab['content-type'] || '') && a.code < 300) dif.push(['tipo', a.cab['content-type'], b.cab['content-type']]);
    if ((a.cab['content-encoding'] || '') !== (b.cab['content-encoding'] || '')) dif.push(['codificación', a.cab['content-encoding'], b.cab['content-encoding']]);
    if (a.sha !== b.sha && !(a.code >= 300 && a.code < 400) && a.args[0] !== '-I') dif.push(['cuerpo', a.bytes + ' ' + a.sha, b.bytes + ' ' + b.sha]);
    const ca = encabezados(a), cb = encabezados(b);
    for (const n of new Set([...Object.keys(ca), ...Object.keys(cb)])) if (ca[n] !== cb[n]) dif.push(['cabecera ' + n, ca[n], cb[n]]);
    for (const d of dif) {
      const e = ESPERADAS.find(x => x.es(a, b, d[0]));
      if (e) esperadas.push({ ruta: clave(a), campo: d[0], a: d[1], b: d[2], por: e.por });
      else malas.push({ ruta: clave(a), campo: d[0], a: d[1], b: d[2] });
    }
  }
  for (const b of B.filas) if (!A.filas.some(a => clave(a) === clave(b))) faltan.push('(solo en B) ' + clave(b));
  // la fila de http:// solo existe si se pidió por https: que falte en un Caddy local es lo esperado
  for (let k = faltan.length - 1; k >= 0; k--) if (/^http:\/\//.test(faltan[k]) && !/^https:/.test(B.base)) { esperadas.push({ ruta: faltan[k], campo: 'fila', por: ESPERADAS.find(x => x.clave === 'http').por }); faltan.splice(k, 1); }
  return { malas, esperadas, faltan };
}

// Cada archivo del disco frente a lo servido.
export function huellas(sitio, o) {
  const dir = join(RAIZ, sitio), lista = [];
  const recorrer = (d, p = '') => { for (const f of readdirSync(d)) { const x = join(d, f), r = p ? p + '/' + f : f; if (statSync(x).isDirectory()) recorrer(x, r); else if (r !== '_headers') lista.push(r); } };
  recorrer(dir);
  const tmpd = mkdtempSync(join(tmpdir(), 'huellas-')), tmp = join(tmpd, 'cuerpo');
  let pend = [];
  for (const f of lista) {
    const sha = huella(readFileSync(join(dir, f)));
    // una página se pide sin su .html (con él, Pages y Caddy contestan 308); index.html, como /
    const p = !/\.html$/.test(f) ? ruta(f) : /(^|\/)index\.html$/.test(f) ? ruta(f).replace(/index\.html$/, '') : ruta(f).replace(/\.html$/, '');
    pend.push({ f, p, sha });
  }
  // lo que se borró desde --antes: se sirve como cualquier ruta desconocida, con index.html
  if (o.antes) {
    const ind = huella(readFileSync(join(dir, 'index.html')));
    for (const f of archivos(sitio, o.antes)) if (!lista.includes(f)) pend.push({ f: f + ' (borrado)', p: /\.html$/.test(f) ? ruta(f).replace(/\.html$/, '') : ruta(f), sha: ind });
  }
  const total = pend.length;
  try {
    for (let i = 0; i < o.intentos && pend.length; i++) {
      if (i) spawnSync('sleep', ['20']);
      pend = pend.filter(x => { const r = hacer(o, x.p, ['-H', 'Accept-Encoding: identity'], tmp); x.vio = r.code + ' ' + r.sha; return !(r.code === 200 && r.sha === x.sha); });
    }
  } finally { rmSync(tmpd, { recursive: true, force: true }); }
  return { total, mal: pend };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [orden, ...resto] = process.argv.slice(2);
  try {
    if (orden === 'tabla') {
      const [sitio, salida, ...r] = resto;
      if (!NOMBRES[sitio] || !salida) throw new Error('uso: tabla <portal|mesa> <salida> [opciones]');
      const o = opciones(r); o.base ||= 'https://' + NOMBRES[sitio];
      const t = tabla(sitio, o), n = o.nombre || sitio;
      mkdirSync(salida, { recursive: true });
      writeFileSync(join(salida, n + '.json'), JSON.stringify(t, null, 1));
      writeFileSync(join(salida, n + '.md'), md(t));
      console.log(`${t.filas.length} respuestas → ${join(salida, n)}.{json,md}`);
    } else if (orden === 'comparar') {
      const [a, b] = resto;
      const r = comparar(JSON.parse(readFileSync(a, 'utf8')), JSON.parse(readFileSync(b, 'utf8')));
      for (const x of r.malas) console.log(`DISTINTO  ${x.ruta} · ${x.campo}: ${x.a ?? '—'}  ≠  ${x.b ?? '—'}`);
      const porMotivo = {}; for (const x of r.esperadas) (porMotivo[x.por] ||= []).push(x.ruta + ' (' + x.campo + ')');
      for (const [m, rs] of Object.entries(porMotivo)) console.log(`esperado  ${m}: ${rs.length} · ${[...new Set(rs)].slice(0, 6).join(', ')}${rs.length > 6 ? '…' : ''}`);
      for (const x of r.faltan) console.log('FALTA     ' + x);
      console.log(r.malas.length || r.faltan.length ? `${r.malas.length} diferencias sin esperar, ${r.faltan.length} rutas sin pareja` : `iguales (salvo ${r.esperadas.length} diferencias esperadas)`);
      process.exit(r.malas.length || r.faltan.length ? 1 : 0);
    } else if (orden === 'huellas') {
      const [sitio, ...r] = resto;
      if (!NOMBRES[sitio]) throw new Error('uso: huellas <portal|mesa> --base URL [opciones]');
      const o = opciones(r); if (!o.base) throw new Error('falta --base');
      const h = huellas(sitio, o);
      for (const x of h.mal) console.log(`DISTINTO  ${x.p} (${x.f}): espera ${x.sha}, sirve ${x.vio}`);
      console.log(h.mal.length ? `${h.mal.length} de ${h.total} distintos` : `todo igual (${h.total})`);
      process.exit(h.mal.length ? 1 : 0);
    } else throw new Error('uso: comparar-sitio.mjs tabla|comparar|huellas …');
  } catch (e) { console.error(e.message || e); process.exit(2); }
}
