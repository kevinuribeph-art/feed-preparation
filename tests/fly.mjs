#!/usr/bin/env node
// node tests/fly.mjs — el portal en Fly.io (D-468). Sin red:
// FL1 las cabeceras de fly/Caddyfile son las de portal/_headers (cada regla, con las que se juntan, como Pages) más
//     access-control-allow-origin: *, y tapa lo que Caddy añade (Last-Modified, Allow, Accept-Ranges, Server)
// FL2 fly/Dockerfile: Caddy fijado por su huella y solo copia fly/Caddyfile y portal/ (sin _headers), no se construye con un
//     archivo con punto dentro; la carpeta que sirve el Caddyfile es la que copia
// FL3 .dockerignore, sobre git ls-files (y un .env, CLAUDE.local.md y .claude/ inventados): solo entra portal/ y fly/Caddyfile
// FL4 la Action: acciones por su commit, flyctl con su huella y sin constructor de terceros, permisos de solo leer, sin
//     depuración, sin pull_request_target, el token solo en el paso de desplegar, en el entorno «produccion», solo desde main por
//     push o a mano (nunca por la vigilancia diaria), la prueba de los PR en todos los PR y la vigilancia diaria sin secretos
// FL5 fly/fly.toml: región, una máquina siempre y otra de reserva, https, bluegreen con check de salud con su Host, el puerto, y
//     nada que sirva sin pasar por Caddy ni guarde nada ([[statics]], [[services]], [mounts], [env], [processes])
// FL6 el Caddyfile: sin admin, sin HTTPS propio, sin registros de acceso, ETag por contenido, otros nombres → clientes.
// FL7 el portal: cada .html en la raíz (las 308 lo suponen), cada extensión con su tipo, nada de estilos ni manejadores en
//     línea en los .html (la CSP los apagaría solo en producción)
// FL8 cada fallo se ve: una cabecera de menos, otro valor, sin juntar /fuentes/*, FROM sin huella, un COPY de más, una
//     excepción de más en .dockerignore, una acción por etiqueta, el token en la prueba de los PR, depuración, otra región
// FL9 la comparación descomprime gzip, br y zstd (el proxy de Fly comprime por su cuenta), también sin el zstd de Node
// ---- mesa-100 · lote 0 ----
// JO1 ninguna página del portal sale con un hueco sin rellenar («[NIF]», «[30 días]»; D-727), y un hueco se ve
// Con red: --sirve URL [--host NOMBRE] [--sitio portal|mesa]: cada respuesta del sitio es la que daría Cloudflare Pages con
// estos archivos (código, Location, tipo, bytes también descomprimidos, cabeceras). Se valida contra el propio Pages.
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as zlib from 'node:zlib';
import { tabla, huella, VARIABLES, NOMBRES, descomprimir } from '../tools/comparar-sitio.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = f => readFileSync(join(RAIZ, f), 'utf8');
let fallos = 0, n = 0;
const ok = (c, t, x) => { n++; console.log((c ? '  ok    ' : '  FALLO ') + t + (c || x == null ? '' : ' · ' + x)); if (!c) fallos++; };

// Los tipos que da Pages hoy (medidos el 30/11/2026): el Caddyfile los fija uno a uno.
export const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

// _headers de Pages: [{ patron, cab: [[nombre, valor]] }]
export function reglas(texto) {
  const out = []; let r = null;
  for (const l of texto.split('\n')) {
    if (!l.trim() || l.trim().startsWith('#')) continue;
    if (!/^\s/.test(l)) { r = { patron: l.trim(), cab: [] }; out.push(r); continue; }
    const k = l.indexOf(':'); r.cab.push([l.slice(0, k).trim().toLowerCase(), l.slice(k + 1).trim()]);
  }
  return out;
}
const casa = (patron, p) => patron.endsWith('/*') ? p.startsWith(patron.slice(0, -1)) : patron === p;
// Las cabeceras que pone Pages a una ruta: cada regla que casa, en orden, juntando con ", " las repetidas; más su
// access-control-allow-origin: * y, en los 200 sin Cache-Control propio, el suyo de siempre.
export function cabecerasPages(rs, p, code) {
  const c = {};
  for (const r of rs) if (casa(r.patron, p)) for (const [k, v] of r.cab) c[k] = c[k] ? c[k] + ', ' + v : v;
  c['access-control-allow-origin'] = '*';
  if (code === 200 && !c['cache-control']) c['cache-control'] = 'public, max-age=0, must-revalidate';
  return c;
}

// El Caddyfile: el bloque (cabeceras-portal) como [[nombre, valor]] y sus reglas con matcher de ruta.
function caddyCabeceras(cf) {
  const i = cf.indexOf('(cabeceras-portal) {'); if (i < 0) return null;
  const bloque = cf.slice(i, cf.indexOf('\n}\n', i)).split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
  const quita = v => v.trim().replace(/^"(.*)"$/, '$1');
  const general = [], porRuta = {};
  const h = /header \{\n([\s\S]*?)\n\t\}/.exec(bloque);
  for (const l of (h ? h[1] : '').split('\n')) { const m = /^\s*([A-Za-z-]+) (.+)$/.exec(l); if (m) general.push([m[1].toLowerCase(), quita(m[2])]); }
  // una regla de _headers «/x/*» va como «@n path_regexp ^/x/» (distingue mayúsculas, como Pages)
  // y una exacta «/x», como «@n path_regexp ^/x$»
  let resto = bloque.replace(/header \{\n[\s\S]*?\n\t\}/, '');
  for (const m of bloque.matchAll(/@(\S+) path_regexp \^(\/\S*?)(\$?)\n\s*header @\1 ([A-Za-z-]+) (.+)/g)) {
    const p = m[2].endsWith('/') && !m[3] ? m[2] + '*' : m[2]; (porRuta[p] ||= []).push([m[4].toLowerCase(), quita(m[5])]); resto = resto.replace(m[0], '');
  }
  if (/\bheader\b/.test(resto)) porRuta['(línea suelta)'] = [['x', 'x']];
  if (/@\S+ path \//.test(bloque)) porRuta['(path sin mayúsculas)'] = [['x', 'x']];
  return { general, porRuta };
}

// Las reglas de .dockerignore (como Docker: en orden, gana la última que casa; casa una ruta o una carpeta suya).
function dentro(lineas, ruta) {
  const glob = g => new RegExp('^' + g.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$');
  let fuera = false;
  for (let l of lineas) {
    l = l.trim(); if (!l || l.startsWith('#')) continue;
    const ex = l.startsWith('!'); if (ex) l = l.slice(1);
    const re = glob(l.replace(/^\/|\/$/g, '')), partes = ruta.split('/');
    let c = false; for (let k = 1; k <= partes.length; k++) if (re.test(partes.slice(0, k).join('/'))) { c = true; break; }
    if (c) fuera = !ex;
  }
  return !fuera;
}

// mesa-100 · lote 0 (D-727): lo que se lee de una página entre corchetes es un hueco sin rellenar (los selectores de un script no se leen)
const huecos = t => t.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->|<[^>]+>/g, ' ').match(/\[[^\]\n]{1,80}\]/g) || [];
export function revisar(f) {
  const mal = { FL1: [], FL2: [], FL3: [], FL4: [], FL5: [], FL6: [], FL7: [], JO1: [] };
  // FL1
  const rs = reglas(f.headers), cc = caddyCabeceras(f.caddy);
  if (!cc) mal.FL1.push('sin (cabeceras-portal)');
  else {
    const esperado = new Map(Object.entries(cabecerasPages(rs.filter(r => r.patron === '/*'), '/x', 0)));
    const tiene = new Map(cc.general);
    for (const [k, v] of esperado) if (tiene.get(k) !== v) mal.FL1.push(`${k}: «${tiene.get(k)}» en vez de «${v}»`);
    for (const k of tiene.keys()) if (!esperado.has(k)) mal.FL1.push('de más: ' + k);
    for (const r of rs.filter(r => r.patron !== '/*')) {
      const c = cabecerasPages(rs, r.patron.replace('*', 'x'), 0), dice = new Map(cc.porRuta[r.patron] || []);
      for (const [k] of r.cab) if (dice.get(k) !== c[k]) mal.FL1.push(`${r.patron} ${k}: «${dice.get(k)}» en vez de «${c[k]}»`);
    }
    for (const [p, cs] of Object.entries(cc.porRuta)) { const r = rs.find(x => x.patron === p); for (const [k] of cs) if (!r || !r.cab.some(([n]) => n === k)) mal.FL1.push(`de más en ${p}: ${k}`); }
    for (const k of ['Last-Modified', 'Allow', 'Accept-Ranges', 'Server']) if (!new RegExp('^\\s*-' + k + '$', 'm').test(f.caddy)) mal.FL1.push('no tapa ' + k);
    for (const k of ['Range', 'If-Range', 'If-Modified-Since', 'If-Unmodified-Since', 'If-Match']) if (!new RegExp('^\\trequest_header -' + k + '$', 'm').test(f.caddy)) mal.FL1.push('atiende ' + k + ' (Pages no)');
  }
  // FL2
  const from = /^FROM (\S+)/m.exec(f.docker);
  if (!from || !/^caddy:\d+\.\d+\.\d+-alpine@sha256:[0-9a-f]{64}$/.test(from[1])) mal.FL2.push('FROM sin versión y huella: ' + (from && from[1]));
  const copias = [...f.docker.matchAll(/^(COPY|ADD)\s+(.*)$/gm)].map(m => m[1] + ' ' + m[2].trim());
  const bien = ['COPY fly/Caddyfile /etc/caddy/Caddyfile', 'COPY portal /srv/portal'];
  if (copias.length !== 2 || !bien.every(b => copias.includes(b))) mal.FL2.push('copia: ' + copias.join(' · '));
  if (!/rm -f \/srv\/portal\/_headers/.test(f.docker)) mal.FL2.push('no quita _headers');
  if (!/caddy validate/.test(f.docker)) mal.FL2.push('no valida el Caddyfile');
  if (!/&& ! find \/srv -name '\.\*' \| grep \./.test(f.docker)) mal.FL2.push('se construye con archivos con punto');
  if (!/\{\$RAIZ:\/srv\}\/\{args\[0\]\}/.test(f.caddy) || !/import como-pages portal/.test(f.caddy)) mal.FL2.push('el Caddyfile no sirve /srv/portal');
  // FL3
  const lineas = f.dockerignore.split('\n');
  for (const r of [...f.ls, '.env', 'CLAUDE.local.md', '.claude/x/y.md', 'tools/web.mjs', 'portal/_headers']) {
    const entra = dentro(lineas, r), debe = (r.startsWith('portal/') && r !== 'portal/_headers') || r === 'fly/Caddyfile';
    if (entra !== debe) mal.FL3.push((entra ? 'entra ' : 'no entra ') + r);
  }
  // FL4
  const w = f.workflow;
  for (const m of w.matchAll(/uses:\s*(\S+)/g)) if (!/@[0-9a-f]{40}$/.test(m[1])) mal.FL4.push('acción sin su commit: ' + m[1]);
  if (!/^permissions:\n  contents: read$/m.test(w)) mal.FL4.push('permisos de más');
  if (/ACTIONS_(STEP|RUNNER)_DEBUG|pull_request_target|set -x/.test(w)) mal.FL4.push('depuración o pull_request_target');
  if ((w.match(/persist-credentials: false/g) || []).length !== (w.match(/actions\/checkout@/g) || []).length) mal.FL4.push('un checkout guarda credenciales');
  const secretos = [...w.matchAll(/secrets\.(\w+)/g)];
  const probar = w.slice(w.indexOf('  probar:'), w.indexOf('  desplegar:')), desplegar = w.slice(w.indexOf('  desplegar:'), w.indexOf('  vigilar:'));
  if (w.indexOf('  vigilar:') < w.indexOf('  desplegar:')) mal.FL4.push('los trabajos, en otro orden (probar, desplegar, vigilar)');
  if (/secrets\.|environment:/.test(w.slice(w.indexOf('  vigilar:')))) mal.FL4.push('la vigilancia diaria con secretos o con el entorno');
  if (!/git ls-remote origin refs\/heads\/main/.test(desplegar)) mal.FL4.push('puede desplegar un commit que ya no es el último de main');
  if (secretos.length !== 1 || secretos[0][1] !== 'FLY_API_TOKEN' || /secrets\./.test(probar)) mal.FL4.push('secretos: ' + secretos.map(s => s[1]).join(', '));
  if (!/environment: produccion/.test(desplegar) || !/if: github\.ref == 'refs\/heads\/main' && \(github\.event_name == 'push' \|\| github\.event_name == 'workflow_dispatch'\)\n/.test(desplegar)) mal.FL4.push('desplegar fuera de main, por otro evento o sin el entorno');
  if (!/  probar:\n    if: github\.event_name != 'schedule'\n/.test(w) || !/  vigilar:\n    if: github\.event_name == 'schedule'\n/.test(w)) mal.FL4.push('la vigilancia diaria o la prueba de los PR, en otro evento');
  if (!/--depot=false/.test(desplegar)) mal.FL4.push('construye con Depot (un tercero)');
  const paso = /- name: Desplegar\n(\s+if: .*\n)?\s+env:\n\s+FLY_API_TOKEN: \$\{\{ secrets\.FLY_API_TOKEN \}\}\n/.test(desplegar);
  if (!paso || /^env:[\s\S]*?FLY_API_TOKEN: \$/m.test(w.slice(0, w.indexOf('jobs:')))) mal.FL4.push('el token no está solo en el paso de desplegar');
  if (!/FLYCTL_SHA256: [0-9a-f]{64}/.test(w) || !/sha256sum -c/.test(w)) mal.FL4.push('flyctl sin su huella');
  const pr = w.slice(w.indexOf('  pull_request:'), w.indexOf('  push:'));
  if (/paths|branches/.test(pr)) mal.FL4.push('la prueba de los PR solo corre en algunos (no puede ser obligatoria)');
  if (!/    needs: probar\n/.test(desplegar)) mal.FL4.push('desplegar sin esperar a la prueba');
  if ((w.match(/permissions:/g) || []).length !== 1) mal.FL4.push('permisos por trabajo');
  // FL5
  const t = f.toml, v = k => (new RegExp('^\\s*' + k + ' = (.+)$', 'm').exec(t) || [])[1];
  const quiere = { app: '"uribevisuals"', primary_region: '"cdg"', internal_port: '8080', force_https: 'true', auto_stop_machines: '"stop"',
    auto_start_machines: 'true', min_machines_running: '1', strategy: '"bluegreen"', path: '"/"', Host: '"' + NOMBRES.portal + '"' };
  for (const [k, x] of Object.entries(quiere)) if (v(k) !== x) mal.FL5.push(`${k} = ${v(k)} (debe ${x})`);
  if (!/\[\[http_service\.checks\]\]/.test(t)) mal.FL5.push('sin check de salud (bluegreen lo pide)');
  if (!/^:\{\$PUERTO:8080\} \{/m.test(f.caddy) || !/^\tdefault_bind \{\$BIND\}$/m.test(f.caddy)) mal.FL5.push('el Caddyfile no escucha en 8080 en todas las interfaces de la imagen');
  for (const x of ['[[statics]]', '[[services]]', '[mounts]', '[[mounts]]', '[env]', '[processes]']) if (t.includes(x)) mal.FL5.push('lleva ' + x);
  // FL6
  for (const [re, x] of [[/^\tadmin off$/m, 'admin'], [/^\tauto_https off$/m, 'auto_https'], [/etag_file_extensions \.etag/, 'ETag por contenido'],
    [/@otro not host clientes\.uribevisuals\.studio\n\s*redir @otro https:\/\/clientes\.uribevisuals\.studio\{uri\} 308/, 'otros nombres a clientes.'],
    [/printf '"%s"' "\$\(sha256sum/, 'los .etag en la imagen']]) if (!re.test(x === 'los .etag en la imagen' ? f.docker : f.caddy)) mal.FL6.push('sin ' + x);
  if (/^\s*log\b/m.test(f.caddy)) mal.FL6.push('registros de acceso (guardarían IP)');
  // FL7
  for (const r of f.ls.filter(x => x.startsWith('portal/') && x !== 'portal/_headers')) {
    const e = extname(r);
    if (e === '.html' && !/^portal\/[a-z0-9-]+\.html$/.test(r)) mal.FL7.push('.html fuera de la raíz o con mayúsculas: ' + r);
    if (!TIPOS[e]) mal.FL7.push('sin tipo: ' + r);
    else if (!new RegExp(`path \\*\\${e}\\n\\s*header @\\S+ Content-Type "?${TIPOS[e].replace(/[.+?^${}()|[\]\\]/g, '\\$&')}"?\\n`).test(f.caddy)) mal.FL7.push('el Caddyfile no fija el tipo de ' + e);
    if (e === '.html' && /<style|\sstyle=|\son[a-z]+=/i.test(f.archivo(r))) mal.FL7.push('estilo o manejador en línea: ' + r);
    if (e === '.html') for (const h of huecos(f.archivo(r))) mal.JO1.push(r + ' ' + h);   // mesa-100 · lote 0 (D-727)
  }
  return mal;
}

function sinRed() {
  const g = spawnSync('git', ['-C', RAIZ, 'ls-files'], { encoding: 'utf8' });
  if (g.status || !g.stdout.trim()) throw new Error('git ls-files no funciona: tests/fly.mjs va dentro del repo');
  const ls = g.stdout.trim().split('\n');
  const base = { headers: leer('portal/_headers'), caddy: leer('fly/Caddyfile'), docker: leer('fly/Dockerfile'), dockerignore: leer('.dockerignore'),
    workflow: leer('.github/workflows/fly.yml'), toml: leer('fly/fly.toml'), ls, archivo: leer };
  const m = revisar(base);
  ok(!m.FL1.length, 'FL1 las cabeceras del Caddyfile son las de portal/_headers más lo que añade Pages, y tapa lo de Caddy', m.FL1.join(', '));
  ok(!m.FL2.length, 'FL2 fly/Dockerfile: Caddy por su huella y solo fly/Caddyfile y portal/ (sin _headers)', m.FL2.join(', '));
  ok(!m.FL3.length, 'FL3 .dockerignore: solo entra portal/ y fly/Caddyfile (nada de .env, tools/, .claude/)', m.FL3.slice(0, 6).join(', '));
  ok(!m.FL4.length, 'FL4 la Action: acciones y flyctl fijados, solo leer, el token solo al desplegar desde main en «produccion»', m.FL4.join(', '));
  ok(!m.FL5.length, 'FL5 fly.toml: cdg, una máquina siempre y otra de reserva, https, bluegreen con check y su Host', m.FL5.join(', '));
  ok(!m.FL6.length, 'FL6 el Caddyfile: sin admin, sin HTTPS propio, sin registros, ETag por contenido, otros nombres a clientes.', m.FL6.join(', '));
  ok(!m.FL7.length, 'FL7 el portal: los .html en la raíz, cada extensión con su tipo y nada en línea', m.FL7.join(', '));
  ok(!m.JO1.length, 'JO1 ninguna página del portal tiene un hueco sin rellenar', m.JO1.join(', '));   // mesa-100 · lote 0 (D-727)
  // FL8 cada fallo se ve
  const con = (k, a, b) => { const x = { ...base }; x[k] = typeof b === 'function' ? b(base[k]) : base[k].replace(a, b); if (x[k] === base[k]) throw new Error('FL8: la mutación no cambió ' + k + ' (' + a + ')'); return revisar(x); };
  const casos = [
    ['FL1', 'una cabecera de menos', con('caddy', /\t\tX-Frame-Options DENY\n/, '')],
    ['FL1', 'otro valor de la CSP', con('caddy', "frame-ancestors 'none'\"", "frame-ancestors *\"")],
    ['FL1', '/fuentes/* sin juntar con /*', con('caddy', '"no-cache, public, max-age=31536000, immutable"', '"public, max-age=31536000, immutable"')],
    ['FL1', 'sin tapar Last-Modified', con('caddy', /\t\t-Last-Modified\n/, '')],
    ['FL1', 'atender If-Match', con('caddy', /\trequest_header -If-Match\n/, '')],
    ['FL1', '/fuentes/* sin distinguir mayúsculas', con('caddy', '@fuentes path_regexp ^/fuentes/', '@fuentes path /fuentes/*')],
    ['FL1', 'una cabecera por ruta de más', con('caddy', '\theader @fuentes Cache-Control', '\theader @fuentes X-Otra uno\n\theader @fuentes Cache-Control')],
    ['FL1', 'una cabecera nueva en _headers que el Caddyfile no lleva', con('headers', '  Cache-Control: no-cache\n', '  Cache-Control: no-cache\n  Cross-Origin-Opener-Policy: same-origin\n')],
    ['FL2', 'FROM sin huella', con('docker', /@sha256:[0-9a-f]{64}/, '')],
    ['FL2', 'un COPY de todo', con('docker', 'COPY portal /srv/portal', 'COPY portal /srv/portal\nCOPY . /srv/todo')],
    ['FL3', 'una excepción de más en .dockerignore', con('dockerignore', '!portal\n', '!portal\n!tools\n')],
    ['FL3', '.dockerignore sin el *', con('dockerignore', /^\*$/m, '')],
    ['FL4', 'una acción por su etiqueta', con('workflow', /actions\/checkout@[0-9a-f]{40}/, 'actions/checkout@v7')],
    ['FL4', 'el token en la prueba de los PR', con('workflow', '      - name: Pruebas sin red\n', '      - name: Pruebas sin red\n        env:\n          T: ${{ secrets.FLY_API_TOKEN }}\n')],
    ['FL4', 'desplegar sin esperar a la prueba', con('workflow', '    needs: probar\n', '')],
    ['FL4', 'el token en la vigilancia diaria', con('workflow', /\n\s+- name: clientes\. sirve main como Pages\n/, '\n      - name: clientes. sirve main como Pages\n        env:\n          T: ${{ secrets.FLY_API_TOKEN }}\n')],
    ['FL4', 'desplegar un commit que ya no es el último', con('workflow', 'git ls-remote origin refs/heads/main', 'git ls-remote origin refs/heads/otra')],
    ['FL1', 'atender If-Match con su línea comentada', con('caddy', '\trequest_header -If-Match\n', '\t# request_header -If-Match\n')],
    ['FL1', 'una cabecera en una línea suelta', con('caddy', '\t@fuentes path_regexp', '\theader X-Otra uno\n\t@fuentes path_regexp')],
    ['FL4', 'la prueba de los PR solo en main', con('workflow', 'on:\n  pull_request:\n', 'on:\n  pull_request:\n    branches: [main]\n')],
    ['FL4', 'depuración', con('workflow', 'env:\n  FLYCTL_VERSION', 'env:\n  ACTIONS_STEP_DEBUG: true\n  FLYCTL_VERSION')],
    ['FL4', 'la prueba solo en los PR que tocan el portal', con('workflow', 'on:\n  pull_request:\n', "on:\n  pull_request:\n    paths: ['portal/**']\n")],
    ['FL5', 'otra región', con('toml', 'primary_region = "cdg"', 'primary_region = "iad"')],
    ['FL5', 'archivos servidos por Fly sin pasar por Caddy', con('toml', '[[vm]]', '[[statics]]\n  guest_path = "/srv/portal"\n  url_prefix = "/"\n\n[[vm]]')],
    ['FL2', 'una imagen que se construye con archivos con punto', con('docker', / && ! find \/srv -name '\.\*' \| grep \. \\\n/, '')],
    ['FL4', 'construir con Depot', con('workflow', ' --depot=false', '')],
    ['FL4', 'desplegar también en la vigilancia diaria', con('workflow', "(github.event_name == 'push' || github.event_name == 'workflow_dispatch')", "github.event_name != 'pull_request'")],
    ['FL5', 'sin máquina siempre encendida', con('toml', 'min_machines_running = 1', 'min_machines_running = 0')],
    ['FL6', 'registros de acceso', con('caddy', '\tauto_https off\n', '\tauto_https off\n\tlog\n')],
    ['FL6', 'sin ETag por contenido', con('caddy', /\t\tetag_file_extensions \.etag\n/, '')],
    ['FL7', 'un estilo en línea en una página', (() => { const x = { ...base, archivo: r => r === 'portal/privacidad.html' ? leer(r).replace('<body', '<body style="color:red"') : leer(r) }; return revisar(x); })()],
    ['JO1', 'un hueco en el aviso legal', (() => { const x = { ...base, archivo: r => r === 'portal/aviso-legal.html' ? leer(r).replace('</h1>', '</h1><p>NIF: [NIF].</p>') : leer(r) }; return revisar(x); })()],   // mesa-100 · lote 0
  ];
  for (const [k, t, m] of casos) ok(m[k].length > 0, 'FL8 ' + t + ', ' + k + ' lo dice', JSON.stringify(m));

  // FL9: el proxy de Fly comprime por su cuenta en br o zstd (visto en el primer despliegue, 30/11): la comparación tiene que
  // descomprimir las tres, también sin el zstd de Node (la Action), y nunca dar por buena una compresión que no conoce.
  const cuerpo = readFileSync(join(RAIZ, 'portal', 'index.html'));
  const zst = zlib.zstdCompressSync ? zlib.zstdCompressSync(cuerpo) : spawnSync('zstd', ['-cq'], { input: cuerpo }).stdout;
  const igual = (ce, b) => { try { return descomprimir(ce, b).equals(cuerpo); } catch { return false; } };
  ok(igual('gzip', zlib.gzipSync(cuerpo)) && igual('br', zlib.brotliCompressSync(cuerpo)), 'FL9 descomprime gzip y br');
  ok(zst?.length > 0 && igual('zstd', zst), 'FL9 descomprime zstd' + (zlib.zstdDecompressSync ? ' (Node)' : ' (programa zstd)'));
  ok(!igual('compress', zlib.gzipSync(cuerpo)), 'FL9 una compresión que no conoce no pasa');
}

// --sirve: lo que daría Pages con los archivos de esta carpeta, fila a fila.
export function modelo(sitio) {
  const dir = join(RAIZ, sitio), arch = new Map();
  const rec = (d, p = '') => { for (const f of readdirSync(d)) { const x = join(d, f), r = p ? p + '/' + f : f; if (statSync(x).isDirectory()) rec(x, r); else if (r !== '_headers') arch.set(r, huella(readFileSync(x))); } };
  rec(dir);
  const rs = reglas(readFileSync(join(dir, '_headers'), 'utf8'));
  return { arch, rs };
}
const limpiar = p => { const out = []; const partes = p.split('/'); for (let i = 1; i < partes.length; i++) { const s = partes[i]; if (s === '..') out.pop(); else if (s !== '.' && !(s === '' && i < partes.length - 1)) out.push(s); } return '/' + out.join('/'); };
export const rara = crudo => /%2f/i.test(crudo) || decodeURIComponent(crudo.replace(/%2f/gi, '')).split('/').includes('..');
export function esperado(m, fila) {
  if (fila.ruta.startsWith('http://')) return { code: 301 };
  const [crudo, q] = fila.ruta.split('?'), qs = q ? '?' + q : '';   // «?» vacío: Pages lo quita al redirigir
  // una ruta rara (un «..», escrito o con %2e, o una barra con %2f): Pages a veces da 400 y otras no; aquí solo cuenta que
  // nada salga de la carpeta (200 con un archivo del sitio, 308 a una ruta suya o 400)
  if (rara(crudo)) return { rara: true };
  const p = decodeURIComponent(limpiar(crudo)), a = fila.args, metodo = a.includes('-X') ? a[a.indexOf('-X') + 1] : 'GET';
  const conCab = code => ({ code, cab: cabecerasPages(m.rs, p, code) });
  if (!['GET', 'HEAD'].includes(metodo)) return conCab(405);
  if (['/index.html', '/index', '/index/'].includes(p)) return { ...conCab(308), location: '/' + qs };
  let x = /^\/([^/]+)\.html$/.exec(p); if (x && m.arch.has(x[1] + '.html')) return { ...conCab(308), location: '/' + x[1] + qs };
  x = /^\/([^/]+)\/$/.exec(p); if (x && m.arch.has(x[1] + '.html')) return { ...conCab(308), location: '/' + x[1] + qs };
  const rel = p.slice(1);
  const archivo = p === '/' ? 'index.html' : (!p.endsWith('/') && m.arch.has(rel)) ? rel : m.arch.has(rel + '.html') ? rel + '.html' : 'index.html';
  if (a.some(y => /^If-None-Match: (?!"otro")/.test(y))) return conCab(304);
  return { ...conCab(200), tipo: TIPOS[extname(archivo)], sha: m.arch.get(archivo), archivo };
}
export function comprobar(m, filas) {
  const mal = [];
  for (const f of filas) {
    const e = esperado(m, f), id = (f.ruta + ' ' + f.args.join(' ')).trim(), d = [];
    if (e.rara) {
      if (![200, 308, 400].includes(f.code)) d.push(`código ${f.code} en una ruta rara`);
      if (f.code === 200 && ![...m.arch.values()].includes(f.cab['content-encoding'] ? f.shaDec : f.sha)) d.push('sirve algo que no es del sitio');
      if (f.code === 308 && !/^\/(?!\/)/.test(f.cab.location || '')) d.push('redirige fuera: ' + f.cab.location);
      if (d.length) mal.push(id + ' · ' + d.join('; '));
      continue;
    }
    if (f.code !== e.code) d.push(`código ${f.code} (debe ${e.code})`);
    if (e.code === 301) { if (!/^https:\/\//.test(f.cab.location || '')) d.push('sin https'); }
    else if (e.code !== 400) {
      if (e.location != null && f.cab.location !== e.location) d.push(`Location ${f.cab.location} (debe ${e.location})`);
      if (e.code === 200 && f.cab['content-type'] !== e.tipo) d.push(`tipo ${f.cab['content-type']} (debe ${e.tipo})`);
      if (e.code === 200 && f.args[0] !== '-I') {
        const ce = f.cab['content-encoding'], pide = (f.args.find(y => /^Accept-Encoding:/.test(y)) || '').replace('Accept-Encoding:', '').split(',').map(s => s.trim()).filter(Boolean);
        if (ce && !pide.includes(ce)) d.push(`comprime en ${ce} sin que se pida`);
        if ((ce ? f.shaDec : f.sha) !== e.sha) d.push(`no es ${e.archivo} (${f.bytes} bytes, ${ce || 'sin comprimir'})`);
        if (!f.cab.etag) d.push('sin ETag');
      }
      const vistas = Object.fromEntries(Object.entries(f.cab).filter(([k]) => !VARIABLES.includes(k) && !['location', 'content-type', 'content-encoding', 'content-range'].includes(k)));
      if (vistas.vary && vistas.vary.toLowerCase() === 'accept-encoding') delete vistas.vary;
      // Pages no pone su Cache-Control de siempre a una petición con Range (lo de _headers, sí): da igual uno que otro
      if (f.args.some(y => /^Range:/.test(y)) && e.cab['cache-control'] === 'public, max-age=0, must-revalidate' && !vistas['cache-control']) vistas['cache-control'] = e.cab['cache-control'];
      for (const k of new Set([...Object.keys(vistas), ...Object.keys(e.cab)])) if (vistas[k] !== e.cab[k]) d.push(`${k}: «${vistas[k] ?? '—'}» (debe «${e.cab[k] ?? '—'}»)`);
      if (/caddy/i.test(f.cab.server || '')) d.push('dice que es Caddy');
      if (f.cab['last-modified']) d.push('con Last-Modified');
    }
    if (d.length) mal.push(id + ' · ' + d.join('; '));
  }
  return mal;
}

const args = process.argv.slice(2), i = args.indexOf('--sirve');
if (i < 0) sinRed();
else {
  const base = args[i + 1].replace(/\/$/, ''), host = args.includes('--host') ? args[args.indexOf('--host') + 1] : null;
  const sitio = args.includes('--sitio') ? args[args.indexOf('--sitio') + 1] : 'portal';
  const extra = []; for (let k = 0; k < args.length; k++) if (args[k] === '--resolve') extra.push('--resolve', args[k + 1]);
  const t = tabla(sitio, { base, host, extra, ref: 'HEAD' });
  if (args.includes('--guardar')) writeFileSync(args[args.indexOf('--guardar') + 1], JSON.stringify(t, null, 1));
  const mal = comprobar(modelo(sitio), t.filas);
  for (const x of mal) console.log('  FALLO ' + x);
  ok(!mal.length, `FS1 ${base}${host ? ' (Host ' + host + ')' : ''} sirve ${sitio}/ como Pages: ${t.filas.length} respuestas`, mal.length + ' distintas');
}
console.log(fallos ? `${fallos} fallos de ${n}` : `todo bien (${n})`);
process.exit(fallos ? 1 : 0);
