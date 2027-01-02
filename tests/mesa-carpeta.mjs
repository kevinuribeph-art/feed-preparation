#!/usr/bin/env node
// node tests/mesa-carpeta.mjs — la carpeta mesa/ que publica Cloudflare Pages tal cual en https://mesa.uribevisuals.studio
// (D-276; antes, la copia de tools/publicar-mesa.sh, D-260), sin red:
// MC1 lleva todo lo que piden index.html, el worker de las fotos (lo crea nube.js), el logo de la entrada y el monograma
// MC2 y lo que piden movil.html y su manifiesto (D-269)
// MC3 nada ajeno: solo las dos páginas, el manifiesto, los .js, kits/, las copias del portal, _headers y el archivo de Apple (MC8);
//     cada .js de la raíz lo pide una página (o es el worker)
// MC4 sus cabeceras: la CSP del <meta> de index.html con el servidor del proyecto real (el de portal/config.js) en vez de
//     https://*.supabase.co, más frame-ancestors (D-277, S5); la de movil.html, la de index.html; las de seguridad para todo, con la
//     misma Permissions-Policy que el portal (S6); y ni mesa/_headers ni portal/_headers dejan ir a cualquier proyecto de Supabase
// MD51 el único marco que deja la CSP es el de Finanzas y sus «blob:» (D-816)
// MC5 las copias de lo que comparte con el portal (supa.js y 5 de marca/) son iguales byte a byte a las de portal/
// MC7 cada fallo se ve: falta el worker, un icono, algo de movil.html, entra algo ajeno, otra CSP en movil.html, una cabecera de
//     menos, el comodín de Supabase en una de las dos, sin Permissions-Policy, una copia distinta
// MC8 el archivo que lee Apple para que una publicación se abra en la app del iPhone (D-802): está, dice justo la app de Kevin y
//     movil.html#pub/… (ni otra dirección ni otro permiso) y va como application/json, solo él, con las demás cabeceras como todo y
//     sin caché larga. Sin él, el aviso del iPhone sale a Safari
// MC9 cada fallo de MC8 se ve: sin el archivo, roto, otra app, toda la Mesa, con webcredentials, sin su tipo, el tipo para todo,
//     con caché larga; y otra cosa en .well-known/ sigue siendo ajena (MC3)
// ---- mesa-100 · lote 7 ---- la caché larga (D-721): lo pedido con ?v= se guarda un año en el navegador
// JN1 _headers da `Cache-Control: public, max-age=31536000, immutable` justo a lo que se pide con ?v= (los .js de las dos páginas y el
//     worker de nube.js) y a nada más: las páginas, el manifiesto, los iconos, los kits y las fuentes siguen como los da Pages
// JN2 nada pide un .js sin ?v= (un <script> de las páginas, el worker, importScripts o import())
// JN3 un archivo que la rama cambió frente a origin/main (o MESA_BASE) sube su ?v= en cada página que lo pide (el worker, FOTOS_V): sube,
//     no basta con que cambie (un número ya usado puede estar guardado un año); lo que solo va por detrás de la base, no cuenta
// JN4 cada fallo se ve: sin la regla, la caché larga para todo, un .js sin ?v=, un archivo cambiado sin subir su ?v= o FOTOS_V
// ---- ruedas · lote 2 ---- rueda.js, la pieza de Finanzas y Personal (D-801)
// RU14 su primera línea lleva el sha256 de todo lo que va debajo: nadie la ha tocado a mano
// RU15 es igual, byte a byte, que la de Finanzas (origin/main), si su repo está al lado del nuestro; si no está, lo dice y sigue
// ---- movimientos-tarjeta-filtros · lote 4 ---- visto.js, la otra pieza de Finanzas y Personal (D-1202)
// JT622 lo mismo que RU14 y RU15, para visto.js; y las dos páginas la cargan, el iPhone antes que movil.js
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, existsSync, rmSync, cpSync, readdirSync, statSync, unlinkSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const MESA = join(RAIZ, 'mesa');
// Lo que la Mesa comparte con el portal: portal/ manda; mesa/portal/ lleva una copia en las mismas rutas públicas.
export const COMPARTIDOS = ['portal/supa.js', 'portal/marca/logo-ink.svg', 'portal/marca/logo-paper.svg', 'portal/marca/monograma.svg',
  'portal/marca/icono-32.png', 'portal/marca/icono-180.png'];
// Lo que Apple tiene que leer, sin su «comment» (D-802): la app del iPhone (repo app-uribe) y qué direcciones le tocan.
const APPLE = '.well-known/apple-app-site-association';
const APPLE_DICE = { applinks: { details: [{ appIDs: ['S74344KBDK.studio.uribevisuals.app'], components: [{ '/': '/movil.html', '#': 'pub/*' }] }] } };
const SEGURIDAD = ['X-Frame-Options: DENY', 'X-Content-Type-Options: nosniff', 'Referrer-Policy: no-referrer',
  'Strict-Transport-Security: max-age=31536000', 'X-Robots-Tag: noindex, nofollow'];

let fallos = 0, n = 0;
const ok = (c, t, x) => { n++; console.log((c ? '  ok    ' : '  FALLO ') + t + (c || x == null ? '' : ' · ' + x)); if (!c) fallos++; };
const todos = d => { const out = []; for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) out.push(...todos(p).map(x => f + '/' + x)); else out.push(f); } return out; };
const leer = (d, f) => readFileSync(join(d, f), 'utf8');
const csp = h => (/Content-Security-Policy" content="([^"]*)/.exec(h) || [])[1];
const COMODIN = 'https://*.supabase.co';
const linea = (t, n) => (new RegExp('^\\s*' + n + ': (.*)$', 'm').exec(t) || [])[1];

// Los problemas de una carpeta de la Mesa (d) frente a su portal (p): una lista vacía es que está bien.
function revisar(d, p) {
  const mal = { MC1: [], MC2: [], MC3: [], MC4: [], MC5: [], MD51: [] };
  const html = leer(d, 'index.html');
  const iconos = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"?]+)/g)].map(m => m[1]);
  if (iconos.length !== 3) mal.MC1.push('index.html pide ' + iconos.length + ' iconos');
  const pide = [...html.matchAll(/src="([^"?]+)/g)].map(m => m[1]).concat(iconos, 'nube-fotos.js', 'portal/marca/logo-ink.svg',
    'portal/marca/logo-paper.svg', 'portal/marca/monograma.svg', 'kits/motor.js');
  for (const f of pide) if (!existsSync(join(d, f))) mal.MC1.push('falta ' + f);
  const mv = leer(d, 'movil.html');
  const man = (/<link rel="manifest" href="([^"?]+)/.exec(mv) || [])[1];
  if (!man || !existsSync(join(d, man))) mal.MC2.push('movil.html sin su manifiesto');
  const pideM = [...mv.matchAll(/src="([^"?]+)/g)].map(m => m[1])
    .concat([...mv.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"?]+)/g)].map(m => m[1]),
      man && existsSync(join(d, man)) ? JSON.parse(leer(d, man)).icons.map(i => i.src) : []);
  if (pideM.length < 12) mal.MC2.push('movil.html pide solo ' + pideM.length);
  for (const f of pideM) if (!existsSync(join(d, f))) mal.MC2.push('falta ' + f);
  const lista = todos(d), pedidos = new Set([...pide, ...pideM]);
  const permitido = f => /^(index|movil)\.html$/.test(f) || f === 'movil.webmanifest' || f === '_headers' || f === APPLE || COMPARTIDOS.includes(f)
    || (/^[a-z-]+\.js$/.test(f) && pedidos.has(f)) || (/^kits\//.test(f) && !/\.md$/.test(f));
  for (const f of lista) if (!permitido(f)) mal.MC3.push('ajeno: ' + f);
  const cab = existsSync(join(d, '_headers')) ? leer(d, '_headers') : '', c = csp(html);
  const pcab = existsSync(join(p, 'portal', '_headers')) ? leer(join(p, 'portal'), '_headers') : '';
  const real = (/url: "(https:\/\/[a-z0-9]{10,40}\.supabase\.co)"/.exec(existsSync(join(p, 'portal', 'config.js')) ? leer(join(p, 'portal'), 'config.js') : '') || [])[1];
  if (!real) mal.MC4.push('portal/config.js sin el servidor del proyecto real');
  if (!c || !c.includes(COMODIN) || linea(cab, 'Content-Security-Policy') !== c.split(COMODIN).join(real) + "; frame-ancestors 'none'") mal.MC4.push('la CSP de _headers no es la del <meta> con el servidor real en vez del comodín, más frame-ancestors');
  if (cab.includes('*.supabase.co')) mal.MC4.push('mesa/_headers deja ir a cualquier proyecto de Supabase');
  if (!pcab || pcab.includes('*.supabase.co') || !['img-src', 'connect-src'].every(k => new RegExp(k + " [^;]*" + (real || '-').replace(/\./g, '\\.')).test(linea(pcab, 'Content-Security-Policy') || ''))) mal.MC4.push('portal/_headers sin el servidor real en img-src y connect-src, o con el comodín');
  if (!linea(cab, 'Permissions-Policy') || linea(cab, 'Permissions-Policy') !== linea(pcab, 'Permissions-Policy')) mal.MC4.push('mesa/_headers sin la Permissions-Policy del portal');
  if (csp(mv) !== c) mal.MC4.push('la CSP de movil.html no es la de index.html');
  if (((c || '').match(/frame-src[^;]*/g) || []).join('|') !== 'frame-src https://personal.uribevisuals.studio blob:' || /127\.0\.0\.1|localhost/.test(cab + html + mv)) mal.MD51.push('la Mesa solo enmarca Finanzas y sus «blob:», y ninguna dirección de pruebas');
  if (!/^\/\*$/m.test(cab)) mal.MC4.push('_headers sin /*');
  for (const h of SEGURIDAD) if (!cab.includes(h)) mal.MC4.push('_headers sin ' + h);
  for (const f of COMPARTIDOS) if (!existsSync(join(d, f)) || !existsSync(join(p, f)) || !readFileSync(join(d, f)).equals(readFileSync(join(p, f)))) mal.MC5.push('copia distinta: ' + f);
  return mal;
}

// ---- mesa-100 · lote 7 ----
// Las cabeceras que daría Pages a una ruta con este _headers: cada regla que casa suma las suyas (dos con el mismo nombre se juntan
// con una coma, como en Pages; `! Nombre` la quita); `*` casa con cualquier cosa y `:nombre` con un trozo sin barra.
export const LARGA = 'public, max-age=31536000, immutable';
function reglas(cab) {
  const out = []; let r = null;
  for (const l of cab.split('\n')) {
    if (!l.trim() || /^\s*#/.test(l)) continue;
    if (!/^\s/.test(l)) { r = { patron: l.trim(), h: [] }; out.push(r); continue; }
    const m = /^\s+(!\s*)?([A-Za-z0-9-]+)\s*(?::\s*(.*))?$/.exec(l);
    if (r && m) r.h.push({ quita: !!m[1], n: m[2].toLowerCase(), v: (m[3] || '').trim() });
  }
  return out;
}
const casa = (patron, ruta) => new RegExp('^' + patron.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  .replace(/:[A-Za-z]\w*/g, '[^/]+') + '$').test(ruta);
export function cabeceras(cab, ruta) {
  const h = {};
  for (const r of reglas(cab)) if (casa(r.patron, ruta)) for (const x of r.h) { if (x.quita) delete h[x.n]; else h[x.n] = h[x.n] ? h[x.n] + ', ' + x.v : x.v; }
  return h;
}
// Lo que se pide con ?v=, con la versión de cada sitio que lo pide: {archivo: {'index.html': '1.3', 'movil.html': '1.3'}}. `lee(f)`
// da el texto de mesa/f (del disco o de otro commit) o null.
export function versiones(lee) {
  const v = {};
  for (const p of ['index.html', 'movil.html']) for (const m of (lee(p) || '').matchAll(/(?:src|href)="([^"?]+)\?v=([^"]+)"/g)) (v[m[1]] ||= {})[p] = m[2];
  const nube = lee('nube.js') || '', fv = (/\bFOTOS_V = '([^']+)'/.exec(nube) || [])[1];
  if (fv && nube.includes("new Worker('nube-fotos.js?v=' + FOTOS_V)")) (v['nube-fotos.js'] ||= {})['FOTOS_V de nube.js'] = fv;
  return v;
}
// MC8 sobre una carpeta: una lista vacía es que está bien.
function revisarApple(d) {
  const mal = [], cab = existsSync(join(d, '_headers')) ? leer(d, '_headers') : '';
  if (!existsSync(join(d, APPLE))) mal.push('falta ' + APPLE);
  else {
    let dice; try { dice = JSON.parse(leer(d, APPLE), (k, v) => k === 'comment' ? undefined : v); } catch { mal.push('no es JSON'); }
    if (dice !== undefined && !isDeepStrictEqual(dice, APPLE_DICE)) mal.push('no dice justo la app del iPhone y movil.html#pub/*');
  }
  const { 'content-type': tipo, ...suyas } = cabeceras(cab, '/' + APPLE);
  if (tipo !== 'application/json') mal.push('va como «' + (tipo || 'lo que diga Pages') + '» y no como application/json');
  if (!isDeepStrictEqual(suyas, cabeceras(cab, '/'))) mal.push('sus demás cabeceras no son las de todo');
  for (const f of ['', 'movil', ...todos(d)]) if (f !== '_headers' && f !== APPLE && cabeceras(cab, '/' + f)['content-type']) mal.push('/' + f + ' con un tipo puesto a mano');
  return mal;
}
// JN1 y JN2 sobre una carpeta: una lista vacía es que está bien.
function revisarCache(d) {
  const mal = { JN1: [], JN2: [] }, lee = f => existsSync(join(d, f)) ? leer(d, f) : null, v = versiones(lee);
  const cab = lee('_headers') || '';
  for (const f of [...todos(d).filter(f => f !== '_headers'), '', 'movil']) {
    const cc = cabeceras(cab, '/' + f)['cache-control'], larga = !!v[f];
    if (larga && cc !== LARGA) mal.JN1.push('/' + f + ' sin la caché larga (' + (cc || 'la de Pages') + ')');
    if (!larga && cc != null) mal.JN1.push('/' + f + ' con Cache-Control «' + cc + '» y se pide sin ?v=');
  }
  for (const f of todos(d).filter(f => /\.js$/.test(f))) if (!v[f]) mal.JN2.push(f + ' no se pide con ?v=');
  for (const p of ['index.html', 'movil.html']) for (const m of (lee(p) || '').matchAll(/(?:src|href)="([^"?]+\.js)"/g)) mal.JN2.push(p + ' pide ' + m[1] + ' sin ?v=');
  for (const f of todos(d).filter(f => /\.js$/.test(f)))
    for (const m of leer(d, f).matchAll(/(?:new (?:Shared)?Worker|importScripts|import)\(\s*(['"`])([^'"`]*)\1/g)) if (!m[2].includes('?v=')) mal.JN2.push(f + ' pide ' + m[2] + ' sin ?v=');
  return mal;
}
// ¿`b` es mayor que `a`? Por trozos numéricos (1.9 < 1.10); si alguno no es un número, basta con que cambie.
export function sube(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  if (x.some(isNaN) || y.some(isNaN)) return a !== b;
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const p = x[i] || 0, q = y[i] || 0; if (q !== p) return q > p; }
  return false;
}
// JN3: lo que cambió frente a `base(f)` (el texto o los bytes de otro commit, o null si allí no estaba) sin subir su ?v= en algún sitio.
// `ancestro(f)`, lo mismo en el punto de partida de la rama: si el archivo sigue como allí, la rama no lo tocó y solo va por detrás.
function olvidados(d, base, ancestro = base) {
  const txt = lee => f => { const x = lee(f); return x == null ? null : String(x); };
  const ahora = versiones(f => existsSync(join(d, f)) ? leer(d, f) : null), antes = versiones(txt(base)), deAnc = versiones(txt(ancestro));
  const mal = [];
  if (base('index.html') == null) return ['la base no tiene mesa/index.html'];
  for (const [f, sitios] of Object.entries(ahora)) {
    const b = base(f), a = ancestro(f);
    if (b == null || !existsSync(join(d, f))) continue;
    const cur = readFileSync(join(d, f));
    const tocado = !cur.equals(Buffer.from(b)) && !(a != null && cur.equals(Buffer.from(a)));
    for (const [s, ver] of Object.entries(sitios)) {
      const v0 = (antes[f] || {})[s];
      if (tocado && v0 === ver) mal.push(f + ' cambió y su versión en ' + s + ' sigue en ' + ver);
      // un ?v= que la rama movió (no es el de la base ni el de su punto de partida) nunca baja, cambie o no el archivo
      else if (v0 != null && v0 !== ver && (tocado || (deAnc[f] || {})[s] !== ver) && !sube(v0, ver)) mal.push(f + (tocado ? ' cambió y su' : ': su') + ' versión en ' + s + ' baja de ' + v0 + ' a ' + ver);
    }
  }
  return mal;
}
const BASE = process.env.MESA_BASE || 'origin/main';
const lectorGit = ref => f => { try { return execFileSync('git', ['-C', RAIZ, 'show', ref + ':mesa/' + f], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }); } catch { return null; } };
function baseGit() {
  try { execFileSync('git', ['-C', RAIZ, 'rev-parse', '--verify', '--quiet', BASE + '^{commit}'], { stdio: 'pipe' }); } catch { return null; }
  let mb = null; try { mb = String(execFileSync('git', ['-C', RAIZ, 'merge-base', 'HEAD', BASE], { stdio: ['ignore', 'pipe', 'ignore'] })).trim(); } catch {}
  return { base: lectorGit(BASE), ancestro: mb ? lectorGit(mb) : lectorGit(BASE) };
}

const tmp = mkdtempSync(join(tmpdir(), 'mesa-carpeta-'));
try {
  const m = revisar(MESA, RAIZ);
  ok(!m.MC1.length, 'MC1 mesa/ lleva todo lo que pide index.html, el worker de las fotos, el logo de la entrada, el monograma, los iconos y los kits', m.MC1.join(', '));
  ok(!m.MC2.length, 'MC2 y lo que piden movil.html y su manifiesto', m.MC2.join(', '));
  ok(!m.MC3.length, 'MC3 nada ajeno (herramientas, pruebas, servidor, notas, .env, el resto del portal, un .js que nadie pide)', m.MC3.slice(0, 5).join(', '));
  ok(!m.MC4.length, 'MC4 las cabeceras: la CSP del <meta> más frame-ancestors, la misma en movil.html y las de seguridad para todo', m.MC4.join(', '));
  ok(!m.MC5.length, 'MC5 las copias del portal (supa.js y 5 de marca/) son iguales byte a byte a las de portal/', m.MC5.join(', '));
  ok(!m.MD51.length, 'MD51 la Mesa solo enmarca Finanzas y sus «blob:», y no lleva ninguna dirección de pruebas (D-816)', m.MD51.join(', '));

  // MC7 cada fallo se ve, sobre copias de mesa/ y de portal/
  const copia = nombre => { const d = join(tmp, nombre); cpSync(MESA, d, { recursive: true }); return d; };
  const POR = join(tmp, 'raiz'); for (const f of [...COMPARTIDOS, 'portal/_headers', 'portal/config.js']) { mkdirSync(dirname(join(POR, f)), { recursive: true }); cpSync(join(RAIZ, f), join(POR, f)); }
  let d = copia('sin-worker'); unlinkSync(join(d, 'nube-fotos.js'));
  ok(revisar(d, POR).MC1.includes('falta nube-fotos.js'), 'MC7 sin el worker de las fotos, MC1 lo dice');
  d = copia('sin-icono'); unlinkSync(join(d, 'portal', 'marca', 'icono-180.png'));
  ok(revisar(d, POR).MC1.includes('falta portal/marca/icono-180.png'), 'MC7 sin un icono, MC1 lo dice');
  d = copia('sin-movil'); unlinkSync(join(d, 'movil.js'));
  ok(revisar(d, POR).MC2.includes('falta movil.js'), 'MC7 sin algo que pide movil.html, MC2 lo dice');
  d = copia('ajenos'); mkdirSync(join(d, 'tools')); writeFileSync(join(d, 'tools', 'web.mjs'), '//'); writeFileSync(join(d, 'notas.md'), '#');
  writeFileSync(join(d, '.env'), 'X=1'); writeFileSync(join(d, 'suelto.js'), '//'); cpSync(join(RAIZ, 'portal', 'index.html'), join(d, 'portal', 'index.html'));
  const aj = revisar(d, POR).MC3;
  ok(['tools/web.mjs', 'notas.md', '.env', 'suelto.js', 'portal/index.html'].every(f => aj.includes('ajeno: ' + f)), 'MC7 algo ajeno (herramientas, notas, .env, un .js que nadie pide, otra página del portal), MC3 lo dice', aj.join(', '));
  d = copia('otra-csp'); writeFileSync(join(d, 'movil.html'), leer(d, 'movil.html').replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"));
  ok(revisar(d, POR).MC4.includes('la CSP de movil.html no es la de index.html'), 'MC7 otra CSP en movil.html, MC4 lo dice');
  d = copia('sin-cabecera'); writeFileSync(join(d, '_headers'), leer(d, '_headers').replace('  X-Frame-Options: DENY\n', ''));
  ok(revisar(d, POR).MC4.includes('_headers sin X-Frame-Options: DENY'), 'MC7 una cabecera de menos, MC4 lo dice');
  d = copia('comodin'); writeFileSync(join(d, '_headers'), leer(d, '_headers').replace(/https:\/\/[a-z0-9]+\.supabase\.co/g, COMODIN));
  ok(revisar(d, POR).MC4.includes('mesa/_headers deja ir a cualquier proyecto de Supabase'), 'MC7 el comodín de Supabase en mesa/_headers, MC4 lo dice');
  d = copia('sin-permisos'); writeFileSync(join(d, '_headers'), leer(d, '_headers').replace(/^\s*Permissions-Policy: .*\n/m, ''));
  ok(revisar(d, POR).MC4.includes('mesa/_headers sin la Permissions-Policy del portal'), 'MC7 sin Permissions-Policy en mesa/_headers, MC4 lo dice');
  const POR2 = join(tmp, 'raiz2'); cpSync(POR, POR2, { recursive: true });
  writeFileSync(join(POR2, 'portal', '_headers'), leer(join(POR2, 'portal'), '_headers').replace(/https:\/\/[a-z0-9]+\.supabase\.co/g, COMODIN));
  ok(revisar(MESA, POR2).MC4.some(x => /^portal\/_headers/.test(x)), 'MC7 el comodín de Supabase en portal/_headers, MC4 lo dice');
  for (const f of ['portal/supa.js', 'portal/marca/monograma.svg']) {
    d = copia('copia-' + f.replace(/\W/g, '-')); const x = readFileSync(join(d, f)); x[x.length - 1] ^= 1; writeFileSync(join(d, f), x);
    ok(revisar(d, POR).MC5.includes('copia distinta: ' + f), 'MC7 una copia del portal con un byte cambiado (' + f + '), MC5 lo dice');
  }
  for (const [que, a, b] of [['otra dirección en el marco', 'frame-src https://personal.uribevisuals.studio blob:', 'frame-src https: blob:'], ['sin su frame-src', 'frame-src https://personal.uribevisuals.studio blob:; ', '']]) {
    const d = copia('marco-' + que.length); writeFileSync(join(d, 'index.html'), leer(d, 'index.html').replace(a, b)); ok(revisar(d, POR).MD51.length === 1, 'MD51 ' + que + ', lo dice');
  }

  // MC8 y MC9
  const ap = revisarApple(MESA);
  ok(!ap.length, 'MC8 el archivo de Apple está, dice justo la app del iPhone y movil.html#pub/*, y va como application/json, sin caché larga', ap.slice(0, 4).join(', '));
  const rotoApple = (que, dice, cambia) => { const d = copia('apple-' + que.replace(/\W/g, '-')); let r = null; try { cambia(d); r = revisarApple(d); } catch (e) { r = [String(e.message)]; } ok(r.includes(dice), 'MC9 ' + que + ', MC8 lo dice', r.slice(0, 3).join(', ')); };
  const otroApple = f => d => { const j = JSON.parse(leer(d, APPLE)); f(j); writeFileSync(join(d, APPLE), JSON.stringify(j)); };
  const otrasCab = (a, b) => d => { const t = leer(d, '_headers'); if (!a.test(t)) throw new Error('no hay nada que romper en _headers'); writeFileSync(join(d, '_headers'), t.replace(a, b)); };
  const noJusto = 'no dice justo la app del iPhone y movil.html#pub/*', suTipo = /^(\/\.well-known\/apple-app-site-association\n)  Content-Type: application\/json\n/m;
  rotoApple('sin el archivo', 'falta ' + APPLE, d => unlinkSync(join(d, APPLE)));
  rotoApple('con el JSON roto', 'no es JSON', d => writeFileSync(join(d, APPLE), leer(d, APPLE).slice(0, -4)));
  rotoApple('con un null', noJusto, d => writeFileSync(join(d, APPLE), 'null'));
  rotoApple('con otra app', noJusto, otroApple(j => { j.applinks.details[0].appIDs = ['XXXXXXXXXX.otra.app']; }));
  rotoApple('con toda la Mesa a la app', noJusto, otroApple(j => { j.applinks.details[0].components = [{ '/': '*' }]; }));
  rotoApple('con webcredentials', noJusto, otroApple(j => { j.webcredentials = { apps: APPLE_DICE.applinks.details[0].appIDs }; }));
  rotoApple('sin su tipo', 'va como «lo que diga Pages» y no como application/json', otrasCab(suTipo, ''));
  rotoApple('con su tipo para todo', '/index.html con un tipo puesto a mano', otrasCab(/^\/\*\n/m, '/*\n  Content-Type: application/json\n'));
  rotoApple('con caché larga', 'sus demás cabeceras no son las de todo', otrasCab(suTipo, '$&  Cache-Control: ' + LARGA + '\n'));
  d = copia('well-known'); mkdirSync(join(d, '.well-known'), { recursive: true }); writeFileSync(join(d, '.well-known', 'security.txt'), 'x');
  ok(revisar(d, POR).MC3.includes('ajeno: .well-known/security.txt'), 'MC9 otra cosa en .well-known/, MC3 lo dice');

  // ---- mesa-100 · lote 7 ----
  const c = revisarCache(MESA), base = baseGit();
  ok(!c.JN1.length, 'JN1 la caché larga (un año, immutable) justo para lo que se pide con ?v=; las páginas, el manifiesto, los iconos, los kits y las fuentes, sin ella', c.JN1.slice(0, 4).join(', '));
  ok(!c.JN2.length && Object.keys(versiones(f => existsSync(join(MESA, f)) ? leer(MESA, f) : null)).length >= 30, 'JN2 todo .js se pide con ?v= (las páginas, el worker, importScripts, import())', c.JN2.join(', '));
  if (!base) ok(false, 'JN3 no hay ' + BASE + ' con el que comparar', 'haz git fetch o pon MESA_BASE=<commit>');
  else { const o = olvidados(MESA, base.base, base.ancestro); ok(!o.length, 'JN3 lo que la rama cambió frente a ' + BASE + ' sube su ?v= en cada página que lo pide (y FOTOS_V el worker)', o.join(', ')); }
  // JN4 cada fallo se ve, sobre copias de mesa/ (la base de JN3, la carpeta de ahora)
  const disco = f => existsSync(join(MESA, f)) ? readFileSync(join(MESA, f)) : null;
  d = copia('sin-larga'); writeFileSync(join(d, '_headers'), leer(d, '_headers').replace(/^\/\*\.js\n(\s+.*\n?)+/m, ''));
  ok(revisarCache(d).JN1.includes('/mesa.js sin la caché larga (la de Pages)'), 'JN4 sin la regla de los .js, JN1 lo dice');
  d = copia('larga-todo'); writeFileSync(join(d, '_headers'), leer(d, '_headers').replace(/^\/\*\n/m, '/*\n  Cache-Control: ' + LARGA + '\n'));
  let j = revisarCache(d).JN1;
  ok(j.some(x => x.startsWith('/index.html con Cache-Control')) && j.some(x => x.startsWith('/ con Cache-Control')) && j.some(x => x.startsWith('/mesa.js sin la caché larga')), 'JN4 la caché larga para todo (/*), JN1 lo dice de la página y de los .js', j.slice(0, 3).join(', '));
  d = copia('js-sin-v'); writeFileSync(join(d, 'movil.html'), leer(d, 'movil.html').replace(/src="movil\.js\?v=[^"]+"/, 'src="movil.js"'));
  j = revisarCache(d).JN2;
  ok(j.includes('movil.html pide movil.js sin ?v=') && j.includes('movil.js no se pide con ?v='), 'JN4 un <script> sin ?v=, JN2 lo dice', j.join(', '));
  d = copia('worker-sin-v'); writeFileSync(join(d, 'nube.js'), leer(d, 'nube.js').replace("new Worker('nube-fotos.js?v=' + FOTOS_V)", "new Worker('nube-fotos.js')"));
  j = revisarCache(d).JN2;
  ok(j.includes('nube.js pide nube-fotos.js sin ?v=') && j.includes('nube-fotos.js no se pide con ?v='), 'JN4 el worker sin ?v=, JN2 lo dice', j.join(', '));
  d = copia('olvido'); writeFileSync(join(d, 'vigia.js'), leer(d, 'vigia.js') + '\n// cambio\n');
  j = olvidados(d, disco);
  ok(j.includes('vigia.js cambió y su versión en index.html sigue en ' + versiones(f => leer(MESA, f))['vigia.js']['index.html']) && j.some(x => x.startsWith('vigia.js cambió y su versión en movil.html')), 'JN4 un .js cambiado sin subir su ?v=, JN3 lo dice en las dos páginas', j.join(', '));
  const vv = versiones(f => leer(MESA, f))['vigia.js']['index.html'], vn = vv + '.1';
  writeFileSync(join(d, 'index.html'), leer(d, 'index.html').replace('vigia.js?v=' + vv + '"', 'vigia.js?v=' + vn + '"'));
  j = olvidados(d, disco);
  ok(!j.some(x => x.includes('en index.html')) && j.some(x => x.startsWith('vigia.js cambió y su versión en movil.html')), 'JN4 subida en una página y no en la otra, JN3 dice la que falta', j.join(', '));
  writeFileSync(join(d, 'movil.html'), leer(d, 'movil.html').replace('vigia.js?v=' + vv + '"', 'vigia.js?v=' + vn + '"'));
  ok(!olvidados(d, disco).length, 'JN4 cambiado y con su ?v= subido en las dos, JN3 no dice nada');
  d = copia('fotos-v'); writeFileSync(join(d, 'nube-fotos.js'), leer(d, 'nube-fotos.js') + '\n// cambio\n');
  j = olvidados(d, disco);
  ok(j.some(x => x.startsWith('nube-fotos.js cambió y su versión en FOTOS_V de nube.js')), 'JN4 el worker cambiado sin subir FOTOS_V, JN3 lo dice', j.join(', '));
  writeFileSync(join(d, 'nube.js'), leer(d, 'nube.js').replace(/\bFOTOS_V = '([^']+)'/, (_, x) => "FOTOS_V = '" + x + ".1'"));
  j = olvidados(d, disco);
  ok(!j.some(x => x.startsWith('nube-fotos.js')) && j.some(x => x.startsWith('nube.js cambió y su versión en index.html')), 'JN4 con FOTOS_V subido, JN3 pide subir el ?v= de nube.js (FOTOS_V está dentro)', j.join(', '));
  d = copia('baja'); writeFileSync(join(d, 'vigia.js'), leer(d, 'vigia.js') + '\n// cambio\n');
  const vb = vv.replace(/(\d+)$/, x => String(Math.max(0, +x - 1)));
  for (const p of ['index.html', 'movil.html']) writeFileSync(join(d, p), leer(d, p).replace('vigia.js?v=' + vv + '"', 'vigia.js?v=' + vb + '"'));
  j = olvidados(d, disco);
  ok(vb !== vv && j.includes('vigia.js cambió y su versión en index.html baja de ' + vv + ' a ' + vb), 'JN4 un .js cambiado con su ?v= a un número más bajo (un revert), JN3 lo dice', j.join(', '));
  d = copia('baja-sin-cambio');
  for (const p of ['index.html', 'movil.html']) writeFileSync(join(d, p), leer(d, p).replace('vigia.js?v=' + vv + '"', 'vigia.js?v=' + vb + '"'));
  j = olvidados(d, disco);
  ok(j.includes('vigia.js: su versión en index.html baja de ' + vv + ' a ' + vb), 'JN4 un ?v= bajado sin tocar el archivo, JN3 también lo dice', j.join(', '));
  ok(sube('1.9', '1.10') && !sube('1.10', '1.9') && !sube('5.13', '5.13') && sube('1.0', '1.0.1') && sube('a', 'b'), 'JN4 sube() compara por trozos numéricos (1.9 < 1.10)');
  const adelante = copia('adelante'); writeFileSync(join(adelante, 'vigia.js'), leer(adelante, 'vigia.js') + '\n// de main\n');
  for (const p of ['index.html', 'movil.html']) writeFileSync(join(adelante, p), leer(adelante, p).replace('vigia.js?v=' + vv + '"', 'vigia.js?v=' + vn + '"'));
  const deMain = f => existsSync(join(adelante, f)) ? readFileSync(join(adelante, f)) : null;
  ok(!olvidados(MESA, deMain, disco).length, 'JN4 una rama que va por detrás de la base en un archivo que no tocó, JN3 no dice nada', olvidados(MESA, deMain, disco).join(', '));
  ok(olvidados(MESA, deMain, deMain).some(x => x.startsWith('vigia.js cambió')), 'JN4 y si la rama lo cambió (su punto de partida es la base), JN3 sí lo dice');
  ok(olvidados(MESA, () => null)[0] === 'la base no tiene mesa/index.html', 'JN4 una base sin mesa/ (anterior a D-276), JN3 falla en vez de no comparar nada');
  // RU14 y RU15
  const huellaMal = b => { const t = b.toString('utf8'), k = t.indexOf('\n'), m = /^\/\/ v\d+ · ([0-9a-f]{64})$/.exec(t.slice(0, k)); return !m || m[1] !== createHash('sha256').update(t.slice(k + 1)).digest('hex'); };
  const pieza = readFileSync(join(MESA, 'rueda.js'));
  ok(!huellaMal(pieza), 'RU14 rueda.js lleva la huella de lo que trae: no se toca a mano, manda la de Finanzas');
  ok(huellaMal(Buffer.from(pieza.toString('utf8').replace('OPACIDAD = [1,', 'OPACIDAD = [.9,'))) && huellaMal(Buffer.from('(function () {})();\n')), 'RU14 y con un cambio dentro, o sin su huella, lo dice');
  let otra = null; try { const g = execFileSync('git', ['-C', RAIZ, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim(); otra = execFileSync('git', ['-C', join(dirname(g), '..', 'finanzas-personal'), 'show', 'origin/main:app/rueda.js'], { stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { /* no está al lado (la Action) */ }
  if (otra) ok(otra.equals(pieza), 'RU15 rueda.js es la de Finanzas, byte a byte'); else console.log('  --    RU15 sin comparar: el repo de Finanzas no está al lado');
  // JT622
  const visto = readFileSync(join(MESA, 'visto.js')), tv = visto.toString('utf8');
  ok(!huellaMal(visto), 'JT622 visto.js lleva la huella de lo que trae: no se toca a mano, manda la de Finanzas');
  ok(tv.includes('VistoComun') && huellaMal(Buffer.from(tv.replace('VistoComun', 'VistoComún'))), 'JT622 y con un cambio dentro lo dice');
  let suya = null; try { const g = execFileSync('git', ['-C', RAIZ, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim(); suya = execFileSync('git', ['-C', join(dirname(g), '..', 'finanzas-personal'), 'show', 'origin/main:app/visto.js'], { stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { /* no está al lado (la Action) */ }
  if (suya) ok(suya.equals(visto), 'JT622 visto.js es la de Finanzas, byte a byte'); else console.log('  --    JT622 sin comparar: el repo de Finanzas no está al lado');
  const mv = leer(MESA, 'movil.html'); ok(/<script async src="visto\.js\?v=/.test(leer(MESA, 'index.html')) && mv.indexOf('src="visto.js?v=') > 0 && mv.indexOf('src="visto.js?v=') < mv.indexOf('src="movil.js?v='), 'JT622 las dos páginas la cargan: el Mac sin esperarla, el iPhone antes que movil.js');
} catch (e) { ok(false, 'la prueba se cortó', (e && (e.stderr ? String(e.stderr) : e.stack)) || e); }
finally { rmSync(tmp, { recursive: true, force: true }); }
console.log(fallos ? `${fallos} fallos de ${n}` : `todo bien (${n})`);
process.exit(fallos ? 1 : 0);
