// Prueba de la copia de los archivos de la nube (D-1082 a D-1088): tools/copia-nube.mjs, tools/copia-nube-vuelta.mjs, la función
// servidor/funciones/copia-archivos.ts y las órdenes `nube`, `comprobar`, `restaurar` y `volver-archivos` de tools/copia-fuera.mjs.
// Node 22.18+ (lee el .ts), sin red:   node tests/copia-nube.mjs [JT385|JT390]
// El restic es de verdad (RESTIC, el del PATH o ~/.local/bin), con un repositorio en una carpeta temporal; el almacén, un servidor en
// 127.0.0.1 que firma con la función de verdad; y la base, un `psql` inventado que guarda los archivos y el espejo en un JSON. Con
// Postgres de verdad, la parte CP10 de tests/copia-base.mjs; con el proyecto de pruebas, AO24 y AO25 de tests/mesa-servidor.mjs.
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { appendFileSync, chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url)), SOLO = process.argv[2] ? new RegExp(`^(${process.argv[2]})$`) : null;
const DIR = realpathSync(mkdtempSync(join(tmpdir(), 'copia-nube-prueba-'))), TMP = join(DIR, 'tmp'), BIN = join(DIR, 'bin');
const RESTIC = process.env.RESTIC || [...(process.env.PATH || '').split(delimiter), join(homedir(), '.local', 'bin')].map(d => join(d, 'restic')).find(existsSync);
if (!RESTIC) { console.error('hace falta restic (en el PATH o en ~/.local/bin)'); process.exit(1); }
const azar = p => p + randomBytes(16).toString('hex'), sha = b => createHash('sha256').update(b).digest('hex');
const K = { nube: azar('nube-'), base: azar('base-'), llave: azar('llave-'), secreta: 'sb_secret_' + azar('s'), ensayo: 'sb_secret_' + azar('e') };
const REF = { SUPABASE_REF: 'r'.repeat(20), SUPABASE_PRUEBAS_REF: 'p'.repeat(20), SUPABASE_ENSAYO_REF: 'e'.repeat(20) };
let n = 0, fallos = 0, ahora = ''; const TODO = [];
const ok = (c, txt, extra) => { n++; if (c) console.log(`  ok   ${ahora} ${txt}`); else { fallos++; console.log(`  FALLO ${ahora} ${txt}${extra === undefined ? '' : ' · ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1200)}`); } };

// ---- Las órdenes, desde una copia sin ningún .env por encima ----
const { LLEVA } = await import('../tools/copia-maquina.mjs');
for (const f of [...LLEVA, 'tools/copia-maquina.mjs', 'tools/copia-nube-vuelta.mjs']) { mkdirSync(join(DIR, 'suelto', dirname(f)), { recursive: true }); copyFileSync(join(RAIZ, f), join(DIR, 'suelto', f)); }
for (const d of [TMP, BIN]) mkdirSync(d);
// restic: el de verdad, apuntando cada llamada, y con fallos a la carta
writeFileSync(join(BIN, 'restic'), `#!/bin/sh
printf '%s\\n' "$*" >> '${join(DIR, 'restic.log')}'
que=$1; destino=; ant=
for a in "$@"; do [ "$ant" = --target ] && destino=$a; ant=$a; done
case "$ROMPE:$que:$*" in
  marca:backup:*--stdin*) echo 'sin sitio' >&2; exit 1 ;;
  arbol:backup:*--stdin*|datos:backup:*--stdin*) ;;
  arbol:backup:*|datos:backup:*) '${RESTIC}' "$@"; c=$?
    find "$RESTIC_REPOSITORY/data" -type f -newer '${join(DIR, 'antes')}' | while read -r f; do
      if [ -n "$(find '${join(DIR, 'cache')}' -name "$(basename "$f")")" ]; then q=arbol; else q=datos; fi
      [ "$ROMPE" = $q ] && chmod u+w "$f" && dd if=/dev/zero of="$f" bs=1 count=64 conv=notrunc 2>/dev/null && echo $q >> '${join(DIR, 'rotos')}'
    done; exit $c ;;
  lista:backup:*--stdin*) '${RESTIC}' "$@"; c=$?; f=$(ls -t "$RESTIC_REPOSITORY/snapshots"/* | head -1); chmod u+w "$f"; : > "$f"; exit $c ;;
  tres:backup:*--stdin*) ;;
  tres:backup:*) '${RESTIC}' "$@"; exit 3 ;;
  relee:restore:*) '${RESTIC}' "$@"; c=$?; f=$(find "$destino" -type f | head -1); printf X >> "$f"; exit $c ;;
  corta:restore:*) echo x >> '${join(DIR, 'cortes')}'; [ "$(wc -l < '${join(DIR, 'cortes')}')" -ge 2 ] && exit 1; exec '${RESTIC}' "$@" ;;
  corta:cat:*) exit 1 ;;
  dump:dump:*/buena-*) ;;
  dump:dump:*) '${RESTIC}' "$@"; printf X; exit 0 ;;
esac
exec '${RESTIC}' "$@"
`);
// psql: los archivos de la nube y el espejo, en un JSON. Lo que escribe, solo dentro de un «begin read write»
const EST = join(DIR, 'estado.json');
writeFileSync(join(BIN, 'psql'), `#!/usr/bin/env node
const { readFileSync, writeFileSync } = require('fs'), q = readFileSync(0, 'utf8'), F = '${EST}', e = JSON.parse(readFileSync(F, 'utf8')), fin = x => { writeFileSync(F, JSON.stringify(e)); console.log(JSON.stringify(x)); };
e.consultas.push(q.slice(0, 60)); if (process.env.PSQL_CAE && q.includes(process.env.PSQL_CAE)) { console.error('ERROR: la base no quiso'); process.exit(3); }
const arg = f => JSON.parse(q.slice(q.indexOf(f)).match(/'((?:[^']|'')*)'::jsonb\\)/)[1].replace(/''/g, "'")), k = x => x.almacen + '/' + x.ruta;
if (q.includes("'faltan'")) { const solo = q.match(/bucket_id in \\(([^)]*)\\)/)[1]; const o = Object.values(e.objetos).filter(x => solo.includes("'" + x.almacen + "'"));
  fin({ ahora: new Date().toISOString(), hay: o.length, espejo: Object.keys(e.espejo).length, faltan: o.filter(x => { const s = e.espejo[k(x)]; return !s || s.tam !== x.tam || Date.parse(x.visto) > Date.parse(s.copiado); }).sort((a, b) => (a.visto < b.visto ? -1 : 1)) }); }
else if (!/^begin read write;/.test(q)) { console.error('ERROR: cannot execute in a read-only transaction'); process.exit(3); }
else if (q.includes('mesa.copia_espejo(')) { const no = []; let n = 0; for (const x of arg('mesa.copia_espejo(')) { const o = e.objetos[k(x)], c = !o ? 'no_esta' : o.visto !== x.visto ? 'cambio' : o.tam !== x.tam ? 'peso' : ''; if (c) no.push({ almacen: x.almacen, ruta: x.ruta, codigo: c }); else { e.espejo[k(x)] = { tam: x.tam, sha: x.sha256, copiado: new Date().toISOString() }; n++; } } fin({ ok: true, apuntados: n, no }); }
else if (q.includes('mesa.copia_apuntar(')) { e.apuntadas.push({ que: q.match(/copia_apuntar\\('(\\w+)'/)[1], at: q.match(/'([^']+)'::timestamptz/)[1], ...arg('mesa.copia_apuntar(') }); fin({ ok: true }); }
else process.exit(3);
`);
for (const f of ['restic', 'psql']) chmodSync(join(BIN, f), 0o755);
const estado = () => JSON.parse(readFileSync(EST, 'utf8')), cambia = f => { const e = estado(); f(e); writeFileSync(EST, JSON.stringify(e)); };

// ---- El almacén: firma la función de verdad; aquí, solo lo que le pediría a Supabase y los bytes ----
const ENVF = { SUPABASE_URL: 'https://proyectodeprueba.supabase.co', SUPABASE_SECRET_KEYS: JSON.stringify({ default: K.secreta }), COPIA_ARCHIVOS_LLAVE: K.llave };
globalThis.Deno = { env: { get: x => ENVF[x] }, serve() {} };
const F = await import('../servidor/funciones/copia-archivos.ts');
const BYTES = new Map(), MAL = new Map(), pedidos = [], firmas = [];
const firma = async (url, init) => {
  firmas.push({ url, init });
  const b = url.match(/\/object\/sign\/([^/]+)$/)[1], { paths } = JSON.parse(init.body);
  if (MAL.get('firmar') === 'cae') return new Response('{"message":"' + K.secreta + '"}', { status: 500 });
  return Response.json(paths.map(p => (BYTES.has(`${b}/${p}`) ? { path: p, error: null, signedURL: `/object/sign/${b}/${p}?token=uno.dos_tres-4` } : { path: p, error: 'Either the object does not exist or you do not have access to it', signedURL: null })));
};
const colgadas = [], subidos = new Map();
const srv = createServer(async (q, r) => {
  const trozos = []; for await (const t of q) trozos.push(t);
  const cuerpo = Buffer.concat(trozos), ruta = decodeURIComponent(q.url.split('?')[0]), aqui = `http://127.0.0.1:${srv.address().port}`;
  pedidos.push({ m: q.method, ruta, de: q.headers.apikey ? 'secreta' : q.headers['x-copia-llave'] ? 'llave' : 'nada', upsert: q.headers['x-upsert'], tipo: q.headers['content-type'] });
  if (ruta === '/functions/v1/copia-archivos') {
    const x = await F.manejar(new Request(ENVF.SUPABASE_URL + q.url, { method: q.method, headers: q.headers, body: cuerpo }), firma);
    r.writeHead(x.status, { 'Content-Type': 'application/json' }); return r.end((await x.text()).split(ENVF.SUPABASE_URL).join(aqui));
  }
  if (q.method === 'POST' && ruta.startsWith('/storage/v1/object/')) {   // la vuelta a un proyecto nuevo
    const a = ruta.slice('/storage/v1/object/'.length), m = MAL.get('subir ' + a);
    if (m) { r.writeHead(m); return r.end('{}'); }
    if (subidos.has(a)) { r.writeHead(400, { 'Content-Type': 'application/json' }); return r.end('{"statusCode":"409","error":"Duplicate"}'); }
    subidos.set(a, sha(cuerpo)); r.writeHead(200); return r.end('{}');
  }
  const a = ruta.replace('/storage/v1/object/sign/', ''), b = BYTES.get(a), m = MAL.get(a);
  if (q.method !== 'GET' || !b || typeof m === 'number') { r.writeHead(typeof m === 'number' ? m : 404); return r.end(); }
  if (m === 'cuelga') { r.writeHead(200); r.write(b.subarray(0, 10)); colgadas.push(r); return; }
  r.writeHead(200); r.end(m === 'corto' ? b.subarray(0, 50) : m === 'largo' ? Buffer.concat([b, b]) : m === 'otro' ? randomBytes(b.length) : b);
});
await new Promise(f => srv.listen(0, '127.0.0.1', f));
const ALMACEN = `http://127.0.0.1:${srv.address().port}`;

// Un archivo en la nube. En `originales` y `mesa` su nombre es su huella
let reloj = Date.parse('2026-12-01T10:00:00Z');
const hora = t => new Date(t).toISOString().replace('Z', '123+00:00');
function pon(almacen, ruta, bytes = randomBytes(200 + Math.floor(Math.random() * 900)), visto = (reloj += 1000)) {
  if (!ruta) ruta = `${almacen === 'mesa' ? 'files/' : ''}${sha(bytes)}.jpg`;
  BYTES.set(`${almacen}/${ruta}`, bytes); cambia(e => { e.objetos[`${almacen}/${ruta}`] = { almacen, ruta, tam: bytes.length, visto: hora(visto) }; });
  return `${almacen}/${ruta}`;
}
let REPO = ''; const CFG = join(DIR, 'copia.json');
const lanza = (args, env = {}, alArrancar) => new Promise(fin => {
  const p = spawn(process.execPath, [join(DIR, 'suelto', 'tools', 'copia-fuera.mjs'), ...args], { env: { PATH: BIN + delimiter + process.env.PATH, HOME: DIR, TMPDIR: TMP, RESTIC: join(BIN, 'restic'), RESTIC_CACHE_DIR: join(DIR, 'cache'), COPIA_CERTIFICADO: join(RAIZ, 'fly-copia', 'supabase-raiz-2021.crt'),
    COPIA_ARCHIVO: CFG, COPIA_ESPERA_MS: '5', COPIA_ALMACEN_LOCAL: ALMACEN, COPIA_NUBE_CLAVE: K.nube, COPIA_BASE_PRUEBAS_CLAVE: K.base, COPIA_ARCHIVOS_PRUEBAS_LLAVE: K.llave, SUPABASE_ENSAYO_SECRETA: K.ensayo, ...REF, ...env } });
  let out = '', err = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; });
  p.on('close', (code, senal) => { TODO.push(out, err); let j = null; try { j = JSON.parse(out); } catch { j = null; } fin({ code, senal, out: out + err, j }); });
  if (alArrancar) alArrancar(p);
});
const nube = (env, f) => { pedidos.length = 0; return lanza(['nube', 'pruebas', '--si'], env, f); };
const bajados = () => pedidos.filter(x => x.m === 'GET').map(x => x.ruta.replace('/storage/v1/object/sign/', ''));
const directo = (...a) => spawnSync(RESTIC, a, { env: { ...process.env, RESTIC_REPOSITORY: REPO, RESTIC_PASSWORD: K.nube, RESTIC_CACHE_DIR: join(DIR, 'cache') }, encoding: 'utf8', maxBuffer: 1e8 });
const hay = (dir, de = '') => (existsSync(join(dir, de)) ? readdirSync(join(dir, de), { withFileTypes: true }).flatMap(x => (x.isDirectory() ? hay(dir, join(de, x.name)) : [join(de, x.name)])) : []);
async function caso(id, f) {
  if (SOLO && !SOLO.test(id)) return;
  ahora = id; REPO = join(DIR, 'caja-' + id); MAL.clear(); BYTES.clear(); subidos.clear(); firmas.length = 0;
  writeFileSync(EST, JSON.stringify({ objetos: {}, espejo: {}, apuntadas: [], consultas: [] }));
  writeFileSync(CFG, JSON.stringify({ nube: { repositorio: REPO } }));
  const i = directo('init'); if (i.status !== 0) throw new Error(i.stderr);
  try { await f(); } catch (x) { ok(false, 'se rompió', x && x.stack); }
}

await caso('JT383', async () => {   // La función: qué firma y qué no
  const a = pon('originales'), b = pon('facturas', 'cliente/2026/F-1.pdf'), ruta = a.split('/')[1];
  const pide = (archivos, { llave = K.llave, metodo = 'POST', cuerpo } = {}) => F.manejar(new Request(ENVF.SUPABASE_URL + '/functions/v1/copia-archivos', { method: metodo, headers: llave ? { 'x-copia-llave': llave } : {}, ...(metodo === 'POST' ? { body: cuerpo ?? JSON.stringify({ archivos }) } : {}) }), firma);
  let r = await pide([{ almacen: 'originales', ruta }, { almacen: 'facturas', ruta: 'cliente/2026/F-1.pdf' }, { almacen: 'mesa', ruta: 'files/no-esta.jpg' }]), d = await r.json();
  ok(r.status === 200 && d.urls.length === 3 && d.urls[0].startsWith(`${ENVF.SUPABASE_URL}/storage/v1/object/sign/originales/${ruta}?`) && d.urls[1].includes('/facturas/cliente/2026/F-1.pdf?') && d.urls[2] === null, 'da un enlace por archivo, en su orden, y null para el que no está', d);
  ok(firmas.length === 3 && firmas.every(x => /\/storage\/v1\/object\/sign\/(originales|facturas|mesa)$/.test(x.url) && x.init.method === 'POST' && JSON.parse(x.init.body).expiresIn === 600 && x.init.headers.apikey === K.secreta && !x.init.headers.Authorization), 'lo único que le pide al almacén es firmar lecturas, que caducan a los 10 minutos', firmas.map(x => x.url));
  firmas.length = 0;
  for (const [que, x, o, codigo] of [['sin llave', [{ almacen: 'originales', ruta }], { llave: '' }, 401], ['con otra llave', [{ almacen: 'originales', ruta }], { llave: azar('otra-') }, 401], ['con la clave secreta como llave', [{ almacen: 'originales', ruta }], { llave: K.secreta }, 401], ['con GET', null, { metodo: 'GET' }, 405],
    ['de «fotos»', [{ almacen: 'fotos', ruta: 'x.jpg' }], {}, 400], ['de «videos»', [{ almacen: 'videos', ruta: 'x.mp4' }], {}, 400], ['saliendo de la carpeta', [{ almacen: 'mesa', ruta: '../originales/x.jpg' }], {}, 400], ['con un trozo vacío', [{ almacen: 'mesa', ruta: 'a//b.jpg' }], {}, 400],
    ['ninguno', [], {}, 400], ['101 a la vez', Array.from({ length: 101 }, () => ({ almacen: 'mesa', ruta: 'x.jpg' })), {}, 400], ['uno bueno y uno de otro almacén', [{ almacen: 'originales', ruta }, { almacen: 'fotos', ruta: 'x.jpg' }], {}, 400], ['algo de más', null, { cuerpo: JSON.stringify({ archivos: [{ almacen: 'originales', ruta }], borrar: true }) }, 400], ['sin JSON', null, { cuerpo: 'hola' }, 400]]) {
    r = await pide(x, o); d = await r.json(); ok(r.status === codigo && d.ok === false && !firmas.length, `${que}: ${codigo}, sin llegar al almacén`, [r.status, d]);
  }
  MAL.set('firmar', 'cae'); r = await pide([{ almacen: 'originales', ruta }]); const t = await r.text(); ok(r.status === 502 && !t.includes('sb_secret_'), 'si el almacén falla, lo dice sin repetir su mensaje', t);
  const antes = ENVF.COPIA_ARCHIVOS_LLAVE; ENVF.COPIA_ARCHIVOS_LLAVE = ''; r = await pide([{ almacen: 'originales', ruta }], { llave: '' }); ENVF.COPIA_ARCHIVOS_LLAVE = antes; ok(r.status === 500, 'sin llave puesta en el servidor no abre a nadie', r.status);
  const f = readFileSync(join(RAIZ, 'servidor', 'funciones', 'copia-archivos.ts'), 'utf8').replace(/^\s*\/\/.*$/gm, ''), c = readFileSync(join(RAIZ, 'tools', 'copia-nube.mjs'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  ok((f.match(/\/storage\/v1[^`'"]*/g) || []).every(x => x.startsWith('/storage/v1/object/sign/') || x === '/storage/v1${u}') && !/DELETE|PUT|PATCH/.test(f) && !/DELETE|PUT|PATCH|apikey|sb_secret/.test(c) && (c.match(/method: '/g) || []).length === 1 && (c.match(/fetch\(/g) || []).length === 2, 'ni la función ni la orden llevan nada que suba, cambie o borre; y la orden no conoce la clave secreta');
  ok(!LLEVA.some(x => /vuelta/.test(x)) && LLEVA.includes('tools/copia-nube.mjs'), 'la máquina no lleva lo que sabe subir');
  void b;
});

await caso('JT384', async () => {   // Una pasada entera, por tandas, y la siguiente
  const t = [...Array.from({ length: 30 }, () => pon('originales')), ...Array.from({ length: 12 }, () => pon('mesa')), pon('facturas', 'cliente uno/2026/F-1 (año).pdf'), pon('finanzas', 'tiques/a b.webp')];
  pon('fotos', 'web/1.jpg'); pon('videos', 'v.mp4');
  let r = await lanza(['nube', 'pruebas']); ok(r.code === 0 && /haria/.test(r.out) && !pedidos.length && !estado().consultas.length, 'sin --si, dice lo que haría y no toca nada', r.out);
  rmSync(join(DIR, 'restic.log'), { force: true });
  r = await nube({ COPIA_TANDA: '8000' }); const e = estado();
  ok(r.code === 0 && r.j.bien && r.j.copia.archivos === 44 && r.j.copia.tandas > 2 && r.j.apuntada === 'sí' && r.j.en_la_copia === 44, 'entran los 44 de los cuatro almacenes, en varias tandas, y se apunta', r.out);
  ok(Object.keys(e.espejo).sort().join() === [...t].sort().join() && t.every(x => e.espejo[x].sha === sha(BYTES.get(x))), 'el espejo lleva los suyos, cada uno con su huella, y nada de las fotos de la web ni de los vídeos', Object.keys(e.espejo).length);
  ok(e.apuntadas.length === 1 && e.apuntadas[0].que === 'nube' && e.apuntadas[0].archivos === 44 && !JSON.stringify(e.apuntadas).includes('cliente'), 'la fecha se apunta una vez, con cuántos hay y sin un nombre', e.apuntadas);
  const l = JSON.parse(directo('snapshots', '--json', '--tag', 'nube-pruebas').stdout);
  ok(l.length === r.j.copia.tandas && l.reduce((s, x) => s + x.summary.total_files_processed, 0) === 44, 'en la caja, una copia por tanda y entre todas los 44', l.length);
  const log = readFileSync(join(DIR, 'restic.log'), 'utf8'); ok(!/\b(forget|prune|rewrite|unlock)\b/.test(log) && /backup/.test(log), 'restic nunca olvida ni poda nada', log.slice(0, 300));
  ok(!readdirSync(TMP).length, 'la carpeta de paso se queda vacía', readdirSync(TMP));
  ok(pedidos.every(x => x.m === 'GET' ? x.de === 'nada' : x.m === 'POST' && x.ruta === '/functions/v1/copia-archivos' && x.de === 'llave') && pedidos.length > 44, 'a la nube solo se le piden enlaces y lecturas', [...new Set(pedidos.map(x => x.m + x.ruta.slice(0, 30)))]);
  r = await nube(); ok(r.code === 0 && r.j.copia.archivos === 0 && r.j.releida === 'nada nuevo que copiar' && !pedidos.length && estado().apuntadas.length === 2 && JSON.parse(directo('snapshots', '--json', '--tag', 'nube-pruebas').stdout).length === l.length, 'al día siguiente, sin nada nuevo: no baja nada, no suma copias y cuenta como buena', r.out);
  const nuevo = pon('originales'), cambiado = 'facturas/cliente uno/2026/F-1 (año).pdf'; pon('facturas', cambiado.slice(9), randomBytes(700), Date.now() + 5);
  await new Promise(f => setTimeout(f, 20)); r = await nube();
  ok(r.code === 0 && bajados().sort().join() === [nuevo, cambiado].sort().join() && estado().espejo[cambiado].sha === sha(BYTES.get(cambiado)), 'solo baja el nuevo y el que cambió', bajados());
});

await caso('JT385', async () => {   // Un archivo malo no para a los demás, y el día no cuenta como bueno
  const t = Array.from({ length: 20 }, () => pon('originales')), cae = t[7], otro = t[11], corto = t[13], largo = t[15];
  MAL.set(cae, 500); MAL.set(otro, 'otro'); MAL.set(corto, 'corto'); MAL.set(largo, 'largo');
  let r = await nube(); const e = estado();
  ok(r.code === 1 && r.j.bien === false && Object.keys(e.espejo).length === 16 && ![cae, otro, corto, largo].some(x => e.espejo[x]), 'entran los otros 16; los cuatro malos, no', r.out);
  ok(!e.apuntadas.length && /NO/.test(r.j.apuntada), 'y no se apunta como copia buena: si sigue así, la guardia avisa a los 3 días', r.j.apuntada);
  ok(r.j.cuales.some(x => /NO ES el archivo que dice su nombre/.test(x)) && /no son lo que dice su nombre/.test(r.j.aviso) && r.j.faltan === 4 && !r.out.includes(otro.split('/')[1]), 'dice cuál no es el que dice su nombre, sin el nombre entero', r.j);
  const ids = JSON.parse(directo('snapshots', '--json', '--tag', 'nube-pruebas').stdout).map(x => directo('ls', x.id).stdout).join(''); ok(!ids.includes(otro.split('/')[1]) && ids.includes(t[0].split('/')[1]), 'en la caja no entra ninguno de los malos');
  ok(bajados().filter(x => x === cae).length === 3, 'cada uno lo intenta tres veces', bajados().filter(x => x === cae).length);
  MAL.clear(); r = await nube(); ok(r.code === 0 && bajados().length === 4 && estado().apuntadas.length === 1, 'la noche siguiente, ya sanos: baja solo esos cuatro y cuenta como buena', r.out);
  const raro = pon('mesa', 'files/sin-huella.jpg'); r = await nube(); ok(r.code === 1 && !estado().espejo[raro] && !r.out.includes('sin-huella'), 'uno de «mesa» cuyo nombre no es una huella no se da por copiado', r.out);
  const fac = pon('facturas', 'cliente uno/Cliente Uno enero.pdf'); MAL.set(fac, 500); r = await nube(); ok(r.code === 1 && r.j.cuales.some(x => /^facturas\/#[0-9a-f]{12}: /.test(x)) && !/cliente uno/i.test(r.out), 'una factura que falla se nombra sin decir de quién es', r.out);
  const f2 = pon('facturas', 'c/F-2.pdf', randomBytes(900)), f3 = pon('finanzas', 'tiques/3.webp', randomBytes(900)); MAL.clear(); MAL.set(f2, 'corto'); MAL.set(f3, 'largo'); r = await nube();
  ok(r.code === 1 && estado().espejo[fac] && !estado().espejo[f2] && !estado().espejo[f3] && r.j.cuales.some(x => /^facturas\/.*llegó cortado/.test(x)), 'donde el nombre no es la huella, uno que llega cortado o de más tampoco entra', r.out);
});

await caso('JT386', async () => {   // Tres malos en el mismo grupo no son «el almacén no va»; todos, sí
  const t = Array.from({ length: 12 }, () => pon('originales')); for (const x of t.slice(0, 4)) MAL.set(x, 503);
  let r = await nube(); ok(r.code === 1 && Object.keys(estado().espejo).length === 8, 'cuatro seguidos que fallan: entran los otros ocho', r.out);
  for (const x of t) MAL.set(x, 503); const mas = Array.from({ length: 100 }, () => pon('originales')); for (const x of mas) MAL.set(x, 503);
  r = await nube(); ok(r.code === 1 && /el almacén no contesta/.test(r.out) && bajados().length < 60 && !readdirSync(TMP).length, 'si no contesta a ninguno, se corta sin pedirlos todos', [bajados().length, r.out]);
  MAL.clear(); MAL.set('firmar', 'cae'); r = await nube(); ok(r.code === 1 && !bajados().length && !r.out.includes('sb_secret_'), 'y si no da los enlaces, también', r.out);
  MAL.clear(); for (const x of mas.slice(60)) MAL.set(x, 503); r = await nube(); ok(r.code === 1 && Object.keys(estado().espejo).length > 60 && /hoy sí han entrado/.test(r.out), 'si se cae a media tanda, lo que ya había bajado se guarda', [Object.keys(estado().espejo).length, r.out]);
  MAL.clear(); r = await nube(); ok(r.code === 0 && Object.keys(estado().espejo).length === 112, 'y al volver sigue donde iba', r.out);
  r = await nube({ COPIA_ARCHIVOS_PRUEBAS_LLAVE: azar('otra-') }); ok(r.code === 0, 'sin nada que bajar, la llave no hace falta', r.out);
  pon('originales'); r = await nube({ COPIA_ARCHIVOS_PRUEBAS_LLAVE: azar('otra-') }); ok(r.code === 1 && /no acepta la llave/.test(r.out) && pedidos.length === 1, 'con otra llave, lo dice a la primera', r.out);
  r = await nube({ COPIA_ARCHIVOS_PRUEBAS_LLAVE: '' }); ok(r.code === 1 && /falta COPIA_ARCHIVOS_PRUEBAS_LLAVE/.test(r.out), 'sin llave, no empieza', r.out);
  r = await nube({ COPIA_ALMACEN_LOCAL: 'http://ejemplo.test:80' }); ok(r.code === 1 && /solo en 127\.0\.0\.1/.test(r.out), 'un almacén que no es de este aparato, nunca', r.out);
});

await caso('JT387', async () => {   // Un corte a mitad: nada se queda en el disco y la siguiente sigue
  const t = Array.from({ length: 20 }, () => pon('originales', '', randomBytes(1000))); MAL.set(t[15], 'cuelga');
  const r = await nube({ COPIA_TANDA: '5000' }, p => { const i = setInterval(() => { if (colgadas.length) { clearInterval(i); p.kill('SIGTERM'); } }, 20); }); const van = Object.keys(estado().espejo).length;
  ok(r.code === 143 && van === 15 && !readdirSync(TMP).length, 'cortada en la cuarta tanda: las tres primeras quedan apuntadas y la carpeta de paso, vacía', [r.code, r.senal, van, readdirSync(TMP)]);
  ok(!estado().apuntadas.length, 'y no cuenta como buena'); colgadas.splice(0).forEach(x => x.destroy()); MAL.clear();
  const s = await nube({ COPIA_TANDA: '5000' }); ok(s.code === 0 && bajados().length === 5 && Object.keys(estado().espejo).length === 20, 'la siguiente baja solo las cinco que faltaban', [bajados().length, s.out]);
});

await caso('JT388', async () => {   // Lo que pasa dentro de la caja
  for (let i = 0; i < 6; i++) pon('originales');
  let r = await nube({ ROMPE: 'tres' }); ok(r.code === 1 && !Object.keys(estado().espejo).length && !estado().apuntadas.length, 'restic que acaba en 3 (no pudo leer algo): no cuenta', r.out);
  r = await nube({ ROMPE: 'relee' }); ok(r.code === 1 && /lo guardado no es lo que se bajó/.test(r.out) && !Object.keys(estado().espejo).length && !readdirSync(TMP).length, 'lo que vuelve de la caja no es lo que se bajó: no cuenta', r.out);
  r = await nube({ ROMPE: 'marca' }); ok(r.code === 1 && /no pude dejar su marca/.test(r.out) && !Object.keys(estado().espejo).length, 'sin su marca, tampoco', r.out);
  r = await lanza(['restaurar', join(DIR, 'v388'), '--etiqueta=nube-pruebas', '--si']); ok(r.code === 1 && /ninguna copia buena/.test(r.out), 'y esas tandas sin marca no se ofrecen para volver', r.out);
  r = await nube({ PSQL_CAE: 'copia_espejo' }); ok(r.code === 1 && !Object.keys(estado().espejo).length, 'si el servidor no las apunta, se dice', r.out);
  r = await nube({ PSQL_CAE: 'copia_apuntar' }); ok(r.code === 3 && Object.keys(estado().espejo).length === 6, 'si solo falta apuntar la fecha, sale con 3: la copia está', [r.code, r.out]);
  r = await nube(); ok(r.code === 0 && !bajados().length, 'y no se vuelve a bajar nada');
  const antes = REPO; REPO = join(DIR, 'caja-vacia'); directo('init'); writeFileSync(CFG, JSON.stringify({ nube: { repositorio: REPO } })); pon('originales');
  r = await nube(); ok(r.code === 1 && /en la caja hay 0 archivos y el servidor cree que hay 6/.test(r.out) && !pedidos.length, 'una caja vacía o cambiada: lo ve y no sigue como si nada', r.out); REPO = antes;
});

await caso('JT393', async () => {   // La caja, rota de verdad entre guardar y releer: lo que restic guarda en este aparato no vale como prueba
  const marca = () => writeFileSync(join(DIR, 'antes'), ''), rotos = () => (existsSync(join(DIR, 'rotos')) ? readFileSync(join(DIR, 'rotos'), 'utf8') : ''), espera = () => new Promise(f => setTimeout(f, 1100));
  for (let i = 0; i < 6; i++) pon('originales'); pon('facturas', 'cliente uno/F-1.pdf', randomBytes(3000));
  marca(); await espera(); let r = await nube({ ROMPE: 'arbol' });
  ok(/arbol/.test(rotos()) && r.code === 1 && !Object.keys(estado().espejo).length && !estado().apuntadas.length, 'las carpetas de la tanda, rotas en la caja y enteras aquí: no cuenta', [rotos(), r.out]);
  cambia(e => { e.objetos = {}; }); pon('facturas', 'cliente uno/F-2.pdf', randomBytes(3000)); marca(); await espera(); r = await nube({ ROMPE: 'datos' });
  ok(/datos/.test(rotos()) && r.code === 1 && /no se pudo releer/.test(r.out) && !Object.keys(estado().espejo).length, 'los archivos, rotos en la caja: no cuenta', [rotos(), r.out]);
  ok(!/cliente uno/.test(r.out), 'y lo que dice restic no enseña la carpeta de un cliente', r.out);
});

await caso('JT394', async () => {   // Una marca que no se lee no cuenta, y no deja fuera a las demás
  const a = Array.from({ length: 3 }, () => pon('originales')); await nube(); const b = pon('originales');
  let r = await nube({ ROMPE: 'lista' }); ok(r.code === 1 && !estado().espejo[b], 'la marca se escribió y en la caja no se lee: la tanda no cuenta', r.out);
  for (const f of readdirSync(join(REPO, 'snapshots'))) if (!statSync(join(REPO, 'snapshots', f)).size) rmSync(join(REPO, 'snapshots', f), { force: true });
  r = await nube(); ok(r.code === 0 && estado().espejo[b] && a.every(x => estado().espejo[x]), 'quitado el resto, la siguiente la hace', r.out);
});

await caso('JT395', async () => {   // Una tanda dañada en la caja: las demás vuelven, y se sube lo que sí llegó
  const t = []; for (let d = 0; d < 3; d++) { for (let i = 0; i < 4; i++) t.push(d ? pon('originales', '', randomBytes(3000)) : pon('facturas', `c/F-${i}.pdf`, randomBytes(3000))); await nube(); }
  const packs = hay(join(REPO, 'data')).map(f => join(REPO, 'data', f)).filter(f => statSync(f).size > 9000).sort((x, y) => statSync(x).mtimeMs - statSync(y).mtimeMs);
  chmodSync(packs[0], 0o600); const b = readFileSync(packs[0]); b.fill(0, 0, 64); writeFileSync(packs[0], b);
  const V = join(DIR, 'v395'); let r = await lanza(['restaurar', V, '--etiqueta=nube-pruebas', '--si']); const bien = t.filter(x => existsSync(join(V, x)) && sha(readFileSync(join(V, x))) === sha(BYTES.get(x)));
  ok(packs.length === 3 && r.code === 1 && r.j.bien === false && r.j.tandas_con_fallos.length === 1 && bien.length >= 8 && bien.length < 12 && t.slice(4).every(x => bien.includes(x)) && r.j.iguales === bien.length, 'las dos tandas sanas vuelven enteras, y dice qué falta', [bien.length, r.out]);
  for (const x of t.filter(y => !bien.includes(y))) { mkdirSync(dirname(join(V, x)), { recursive: true }); writeFileSync(join(V, x), 'a medias'); }   // restic a veces lo deja cortado, y una factura no dice su huella
  pedidos.length = 0; r = await lanza(['volver-archivos', V, '--si']); ok(r.code === 1 && r.j.subidos === bien.length && r.j.no_llegaron_de_la_copia === 12 - bien.length && [...subidos.keys()].sort().join() === [...bien].sort().join() && bien.every(x => subidos.get(x) === sha(BYTES.get(x))), 'sube lo que llegó bien, y solo eso, y dice cuántos no llegaron', r.out);
  r = await lanza(['restaurar', V, '--etiqueta=nube-pruebas', '--si']); ok(r.code === 1 && r.j.iguales === bien.length, 'la misma orden se puede repetir', r.out);
  // La lista de la última tanda, cambiada por otra cosa: las demás siguen, y se dice
  const m = JSON.parse(directo('snapshots', '--json', '--tag', 'buena-nube-pruebas').stdout).sort((x, y) => Date.parse(x.time) - Date.parse(y.time)).pop(), W = join(DIR, 'w395');
  rmSync(join(REPO, 'snapshots', m.id), { force: true }); spawnSync(RESTIC, ['backup', '--stdin', '--stdin-filename', 'buena-nube-pruebas.json', ...m.tags.flatMap(x => ['--tag', x])], { env: { ...process.env, RESTIC_REPOSITORY: REPO, RESTIC_PASSWORD: K.nube }, input: 'otra cosa' });
  r = await lanza(['comprobar', '--etiqueta=nube-pruebas', '--n=20']); ok(r.code === 1 && r.j.bien === false && r.j.comprobados === 8 && r.j.ilegibles.length === 1, 'sin la lista de una tanda, comprobar mira las otras y no lo da por bueno', r.out);
  r = await lanza(['restaurar', W, '--etiqueta=nube-pruebas', '--si']); ok(r.code === 1 && r.j.bien === false && r.j.ilegibles.length === 1 && t.slice(4, 8).every(x => existsSync(join(W, x))), 'y restaurar trae las otras y dice que de esa no', r.out);
});

await caso('JT396', async () => {   // Archivos que no bajan nunca no tapan a los de detrás
  for (const [n, que, c] of [[45, 'que ya no tienen sus bytes (404)', 404], [20, 'que dan un fallo del almacén (500)', 500]]) {
    cambia(e => { e.objetos = {}; e.espejo = {}; }); BYTES.clear(); MAL.clear(); REPO = join(DIR, 'caja-JT396-' + c); directo('init'); writeFileSync(CFG, JSON.stringify({ nube: { repositorio: REPO } }));
    for (let i = 0; i < n; i++) MAL.set(pon('originales'), c); const sanos = Array.from({ length: 60 }, () => pon('originales'));
    const r = await nube(); ok(r.code === 1 && sanos.every(x => estado().espejo[x]) && r.j && r.j.faltan === n, `${n} ${que}, los primeros de la lista: los 60 de detrás entran`, r.out);
  }
  const f = [pon('facturas', 'c/F 1?.pdf', randomBytes(500)), pon('facturas', 'c/50%25.pdf', randomBytes(500)), pon('facturas', 'c/a#b ñ.pdf', randomBytes(500))]; MAL.clear();
  const r = await nube(); ok(r.code === 0 && f.every(x => estado().espejo[x] && estado().espejo[x].sha === sha(BYTES.get(x))), 'un nombre con «?», «%», «#» o «ñ» también baja', r.out);
});

await caso('JT389', async () => {   // Lo que se mueve mientras tanto
  const t = Array.from({ length: 6 }, () => pon('facturas', `c/${randomBytes(4).toString('hex')}.pdf`, randomBytes(1000))); MAL.set(t[3], 'cuelga'); let tarde = '';
  const r = await nube({}, () => { const i = setInterval(() => { if (!colgadas.length) return; clearInterval(i); tarde = pon('facturas', 'c/tarde.pdf', randomBytes(900), Date.now() + 5); pon('facturas', t[0].slice(9), randomBytes(800), Date.now() + 5); cambia(e => { delete e.objetos[t[1]]; });
    const c = colgadas.splice(0)[0]; c.end(BYTES.get(t[3]).subarray(10)); }, 20); });
  ok(r.code === 0 && r.j.bien && estado().apuntadas.length === 1, 'uno nuevo, uno cambiado y uno borrado mientras copia: la pasada es buena', r.out);
  ok(!estado().espejo[t[0]] && !estado().espejo[tarde] && !estado().espejo[t[1]] && estado().espejo[t[2]], 'pero ninguno de los tres se da por copiado', Object.keys(estado().espejo));
  MAL.clear(); await new Promise(f => setTimeout(f, 20)); await nube(); ok(bajados().sort().join() === [t[0], tarde].sort().join() && estado().espejo[t[0]].sha === sha(BYTES.get(t[0])), 'la siguiente trae el nuevo y el cambiado', bajados());
});

await caso('JT390', async () => {   // La vuelta: junta todas las noches, sin la base
  const a = Array.from({ length: 8 }, () => pon('originales')), f = pon('facturas', 'c/F-1.pdf', Buffer.from('la primera')); await nube({ COPIA_TANDA: '3000' });
  const b = Array.from({ length: 4 }, () => pon('mesa')); pon('facturas', 'c/F-1.pdf', Buffer.from('la segunda!'), Date.now() + 5); await new Promise(x => setTimeout(x, 20)); await nube();
  pon('finanzas', 'tiques/a b.webp'); await nube(); const todos = [...a, ...b, f, 'finanzas/tiques/a b.webp'], V = join(DIR, 'vuelta');
  writeFileSync(EST, '{}');   // la vuelta no mira la base
  let r = await lanza(['restaurar', V, '--etiqueta=nube-pruebas']); ok(r.code === 0 && r.j.traeria.archivos === 14 && r.j.traeria.por_almacen.originales === 8 && !existsSync(V), 'sin --si, lo que traería de todas las tandas, sin traer nada', r.out);
  r = await lanza(['restaurar', V, '--etiqueta=nube-pruebas', '--si']);
  ok(r.code === 0 && r.j.bien && r.j.iguales === 14 && hay(V).sort().join() === [...todos].sort().join() && todos.every(x => sha(readFileSync(join(V, x))) === sha(BYTES.get(x))), 'vuelven los 14 de tres noches, cada uno con su huella, y del que cambió, el último', [r.out, hay(V)]);
  r = await lanza(['restaurar', V, '--etiqueta=nube-pruebas', '--si']); ok(r.code === 1 && /ya tiene algo dentro/.test(r.out), 'nunca encima de otra carpeta con cosas', r.out);
  r = await lanza(['restaurar', join(DIR, 'v-solo'), '--etiqueta=nube-pruebas', '--solo=facturas', '--si']); ok(r.code === 0 && hay(join(DIR, 'v-solo')).join() === 'facturas/c/F-1.pdf' && readFileSync(join(DIR, 'v-solo', f), 'utf8') === 'la segunda!', 'un solo almacén, con --solo', hay(join(DIR, 'v-solo')));
  r = await lanza(['restaurar', join(DIR, 'v-uno'), '--etiqueta=nube-pruebas', '--solo=/' + a[2], '--si']); ok(r.code === 0 && hay(join(DIR, 'v-uno')).join() === a[2], 'o un solo archivo', r.out);
  const C = join(DIR, 'v-corte'); r = await lanza(['restaurar', C, '--etiqueta=nube-pruebas', '--si'], { ROMPE: 'corta' }); const medias = hay(C).length;
  ok(r.code === 1 && /la caja no contesta/.test(r.out) && existsSync(join(C, '.copia-fuera-a-medias.json')) && medias < 15, 'si se corta, lo dice y deja dicho que está a medias', [medias, r.out]);
  r = await lanza(['volver-archivos', C]); ok(r.code === 1 && /a medias/.test(r.out), 'y así no se sube', r.out);
  r = await lanza(['restaurar', C, '--etiqueta=nube-pruebas', '--si']); ok(r.code === 0 && r.j.bien && r.j.traido.sigue && hay(C).sort().join() === [...todos].sort().join(), 'y la misma orden sigue hasta el final', r.out);
  r = await lanza(['restaurar', join(DIR, 'v-mal'), '--etiqueta=nube-pruebas', '--si'], { ROMPE: 'relee' }); ok(r.code === 1 && r.j.bien === false && r.j.cuales.length >= 1, 'un archivo que vuelve cambiado: lo dice y no da la vuelta por buena', r.out);
  r = await lanza(['comprobar', '--etiqueta=nube-pruebas', '--n=20']); ok(r.code === 0 && r.j.bien && r.j.comprobados === 14 && r.j.iguales === 14 && r.j.check === 'sin errores', 'comprobar: todos los que hay hasta 20, de cualquier noche, iguales', r.out);
  r = await lanza(['comprobar', '--etiqueta=nube-pruebas', '--n=3'], { ROMPE: 'dump' }); ok(r.code === 1 && r.j.iguales === 0 && r.j.comprobados === 3, 'y si lo que baja no es lo que era, lo ve', r.out);
  r = await lanza(['estado', '--etiqueta=nube-pruebas']); ok(r.code === 0 && !/copia-nube-|carpetas/.test(r.out) && /archivos\)/.test(r.out), 'estado: cuántos archivos en cada tanda, sin las carpetas de paso', r.out);
  // A un proyecto nuevo
  const sube = (d, env) => { pedidos.length = 0; return lanza(['volver-archivos', d, '--si'], env); };
  for (const k of ['SUPABASE_REF', 'SUPABASE_PRUEBAS_REF']) { r = await sube(V, { SUPABASE_ENSAYO_REF: REF[k] }); ok(r.code === 1 && /es el real o el de pruebas/.test(r.out) && !pedidos.length, 'volver-archivos a ' + k + ': se niega', r.out); }
  pedidos.length = 0; r = await lanza(['volver-archivos', V]); ok(r.code === 0 && r.j.subiria.archivos === 14 && !pedidos.length, 'sin --si no sube nada', r.out);
  MAL.set('subir ' + a[3], 500); r = await sube(V); ok(r.code === 1 && r.j.subidos === 13 && r.j.cuales.length === 1, 'uno que no sube no para a los demás', r.out);
  MAL.clear(); r = await sube(V); ok(r.code === 0 && r.j.subidos === 1 && r.j.ya_estaban === 13 && todos.every(x => subidos.get(x) === sha(BYTES.get(x))) && pedidos.every(x => x.upsert === 'false' && x.de === 'secreta') && pedidos.some(x => x.tipo === 'application/pdf'), 'la misma orden acaba: están todos, iguales, y nunca encima de otro', r.out);
  writeFileSync(join(V, a[0]), 'otra cosa'); subidos.clear(); r = await sube(V); ok(r.code === 1 && !subidos.has(a[0]) && /no es el que dice su nombre/.test(r.out), 'uno que no es el que dice su nombre no sube', r.out);
  writeFileSync(join(V, '.copia-fuera-a-medias.json'), '{}'); r = await sube(V); ok(r.code === 1 && /a medias/.test(r.out) && !pedidos.length, 'una vuelta a medias no se sube', r.out);
});

await caso('JT391', async () => {   // Muchos
  const e = estado(); for (let i = 0; i < 1500; i++) { const b = randomBytes(60), r = sha(b) + '.jpg'; BYTES.set('originales/' + r, b); e.objetos['originales/' + r] = { almacen: 'originales', ruta: r, tam: 60, visto: hora(reloj += 1000) }; } writeFileSync(EST, JSON.stringify(e));
  const r = await nube(); ok(r.code === 0 && r.j.copia.archivos === 1500 && Object.keys(estado().espejo).length === 1500 && r.j.copia.tandas === 4, '1.500 archivos: ninguno se queda fuera', r.out);
});

ahora = 'JT392'; if (!SOLO) {   // Lo que no sale nunca
  const t = TODO.join('\n') + (existsSync(join(DIR, 'restic.log')) ? readFileSync(join(DIR, 'restic.log'), 'utf8') : '');
  ok(!Object.values(K).some(k => t.includes(k)), 'ninguna clave en lo impreso ni en lo que recibe restic'); ok(!/cliente uno|token=/i.test(TODO.join('\n')), 'ni la carpeta de un cliente, ni un enlace');
}
srv.close(); srv.closeAllConnections(); rmSync(DIR, { recursive: true, force: true }); void appendFileSync; void statSync;
console.log(fallos ? `\n${fallos} FALLO(S) de ${n}` : `\nTodo en orden: ${n} de ${n}`); process.exit(fallos ? 1 : 0);
