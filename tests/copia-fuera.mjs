// Prueba de tools/copia-fuera.mjs (D-484, D-992 a D-995), sin red ni restic de verdad: un `restic` inventado en una carpeta
// temporal (primero en el PATH) apunta cada llamada y contesta como el de verdad; `launchctl`, `osascript` y `caffeinate`, también
// inventados, y otra HOME: la prueba nunca toca la tarea de la noche, los avisos ni el registro de este Mac. Comprueba que la clave
// llega a restic por su entorno y nunca sale en lo que se imprime ni en el registro, que sin --si no se copia ni se crea nada, que
// una ruta sin conectar se dice, que «comprobar» compara de verdad (un byte cambiado en la copia da 1), que cada orden mira solo su
// etiqueta, que una copia a medias cuenta como fallo (también vista desde otro Mac), que «restaurar» nunca escribe encima de nada y
// que nunca se llama a `forget` ni a `prune`. Node 18+: node tests/copia-fuera.mjs
// Con un restic de verdad, además, una copia y una vuelta en un repositorio de una carpeta temporal (CR1 a CR11):
//   node tests/copia-fuera.mjs --con-restic[=/ruta/de/restic]
import { mkdtempSync, realpathSync, writeFileSync, readFileSync, mkdirSync, rmSync, chmodSync, existsSync, cpSync, readdirSync, utimesSync, statSync, statfsSync, symlinkSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const GUION = fileURLToPath(new URL('../tools/copia-fuera.mjs', import.meta.url));
const DIR = realpathSync(mkdtempSync(join(tmpdir(), 'copia-fuera-')));
const CLAVE = 'prueba-' + randomBytes(16).toString('hex'), REPO = 'sftp:nadie@copia-pruebas.test:/copias';
const CLAVE_NUBE = 'nube-' + randomBytes(16).toString('hex'), REPO_NUBE = 'sftp:nadie@copia-pruebas.test:/copias-nube';   // lo de la nube, en su repositorio y con su clave (D-1015)
let n = 0, fallos = 0;
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra ? ' · ' + String(extra).slice(0, 600) : '')); } };

// El restic inventado: apunta {args, clave: sí/no, repo} y contesta. Sus copias están en COPIAS (las escribe la prueba); los
// archivos de cada una, en su carpeta (la prueba puede estropearlos). Como el de verdad, sin --tag da todas las copias.
const BIN = join(DIR, 'bin'), CASA = join(DIR, 'casa'), RAIZ = join(DIR, 'raiz'), COPIA = join(DIR, 'copia'), LOG = join(DIR, 'llamadas.jsonl'), COPIAS = join(DIR, 'copias.json');
const LLAVE = join(DIR, 'llave');
mkdirSync(BIN); mkdirSync(CASA); mkdirSync(join(RAIZ, 'fotos'), { recursive: true }); writeFileSync(LLAVE, 'inventada');
const guion = (nombre, txt) => { writeFileSync(join(BIN, nombre), `#!${process.execPath}\n${txt}`); chmodSync(join(BIN, nombre), 0o755); };
guion('restic', `
const fs = require('fs'), path = require('path');
const crudo = process.argv.slice(2), LOG = ${JSON.stringify(LOG)}, RAIZ = ${JSON.stringify(RAIZ)};
const de = p => { const x = crudo.filter((a, i) => crudo[i - 1] === p); return x.length ? x[x.length - 1] : null; };
fs.appendFileSync(LOG, JSON.stringify({ que: 'restic', args: crudo, entrada: crudo.includes('--stdin') ? fs.readFileSync(0, 'utf8') : undefined, clave: process.env.CLAVE_LIBRE ? /^[\\w-]{43}$/.test(process.env.RESTIC_PASSWORD) : process.env.RESTIC_PASSWORD === (process.env.RESTIC_REPOSITORY === ${JSON.stringify(REPO_NUBE)} ? ${JSON.stringify(CLAVE_NUBE)} : ${JSON.stringify(CLAVE)}), repo: process.env.RESTIC_REPOSITORY }) + '\\n');
const a = crudo.filter((x, i) => x !== '-o' && crudo[i - 1] !== '-o');
const w = s => process.stdout.write(s), mal = (c, m) => { process.stderr.write(JSON.stringify({ message_type: 'exit_error', code: c, message: m }) + '\\n'); process.exit(c); };
const copias = JSON.parse(fs.readFileSync(${JSON.stringify(COPIAS)}, 'utf8'));
if (a[0] === 'version') { w('restic 0.20.0 compiled with go1.26 on darwin/arm64\\n'); process.exit(0); }
if (a[0] === 'forget' || a[0] === 'prune') { w('PROHIBIDO\\n'); process.exit(0); }
if (process.env.SIN_RED) mal(1, 'unable to open repository at ' + process.env.RESTIC_REPOSITORY + ': ssh: connect to host copia-pruebas.test port 22: Undefined error, Connection closed by 203.0.113.9 port 22, ' + process.env.RESTIC_PASSWORD);
if (process.env.CERRADA) mal(11, 'unable to create lock in backend: repository is already locked exclusively');
if (process.env.OTRA_CLAVE) mal(12, 'wrong password or no key found');
if (a[0] === 'cat') {
  const f = ${JSON.stringify(join(DIR, 'intentos'))}, van = fs.existsSync(f) ? +fs.readFileSync(f, 'utf8') : 0;
  if (van > 0) { fs.writeFileSync(f, String(van - 1)); mal(1, 'dial: network is unreachable'); }
  w('{}\\n'); process.exit(0);
}
if (a[0] === 'init') { w('created restic repository 1a2b3c4d at ' + process.env.RESTIC_REPOSITORY + '\\n'); process.exit(0); }
if (a[0] === 'snapshots') { const t = crudo.filter((x, i) => crudo[i - 1] === '--tag'); w(JSON.stringify(copias.filter(c => !t.length || t.some(x => c.tags.includes(x))).map(({ carpeta, ...c }) => c))); process.exit(0); }
if (a[0] === 'backup') {
  const f = ${JSON.stringify(join(DIR, 'a-medias'))}, van = fs.existsSync(f) ? +fs.readFileSync(f, 'utf8') : 0;
  if (a.includes('--stdin')) { if (process.env.SIN_MARCA) mal(1, 'connection lost'); w(JSON.stringify({ message_type: 'summary', total_files_processed: 1, snapshot_id: 'f'.repeat(64) }) + '\\n'); process.exit(0); }
  if (process.env.CORTE) mal(1, 'connection lost');
  if (process.env.MATADO) { process.kill(process.pid, 'SIGKILL'); while (1); }
  if (process.env.SIN_RESUMEN) process.exit(0);
  if (van > 0) { fs.writeFileSync(f, String(van - 1)); for (const x of ['uno.jpg', 'dos.jpg']) process.stderr.write(JSON.stringify({ message_type: 'error', error: { message: 'open: operation not permitted' }, during: 'archival', item: RAIZ + '/' + x }) + '\\n'); }
  w(JSON.stringify({ message_type: 'summary', dry_run: a.includes('--dry-run'), files_new: 2, files_changed: 1, total_files_processed: +(process.env.ARCHIVOS || 6), total_bytes_processed: 10026, data_added: 4000, data_added_packed: 3000, ...(a.includes('--dry-run') ? {} : { snapshot_id: '5e6f7a8b' + '0'.repeat(56) }) }) + '\\n');
  process.exit(van > 0 ? 3 : 0);
}
if (a[0] === 'check') { w(process.env.ROTO ? 'Fatal: repository contains errors\\n' : 'no errors were found\\n'); process.exit(process.env.ROTO ? 1 : 0); }
// «latest» sin etiqueta es la última de todas, sea de lo que sea: lo que hacía la orden antes de D-992
const una = () => { const id = a.slice(1).find(x => x === 'latest' || copias.some(c => c.id === x)); const c = id === 'latest' ? [...copias].sort((x, y) => (x.time < y.time ? 1 : -1))[0] : copias.find(c => c.id === id); if (!c) mal(1, 'no matching ID found'); return c; };
const ver = (c, fn) => { const ir = d => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n), s = fs.statSync(p), r = path.join(RAIZ, path.relative(c.carpeta, p)); fn(p, s, r); if (s.isDirectory()) ir(p); } }; ir(c.carpeta); };
if (a[0] === 'ls') {
  const c = una();
  w(JSON.stringify({ time: c.time, struct_type: 'snapshot' }) + '\\n');
  // la copia guardada es su carpeta (sus tamaños y horas), con las rutas de RAIZ, como restic con lo que copió
  ver(c, (p, s, r) => w(JSON.stringify(s.isDirectory() ? { type: 'dir', path: r } : { type: 'file', path: r, size: process.env.ENORME && r.endsWith('notas.txt') ? +process.env.ENORME : s.size, mtime: new Date(s.mtimeMs).toISOString() }) + '\\n'));
  process.exit(0);
}
if (a[0] === 'dump') { const c = una(); process.stdout.write(fs.readFileSync(path.join(c.carpeta, path.relative(RAIZ, a[a.length - 1])))); process.exit(0); }
if (a[0] === 'restore') {
  const c = una(), t = de('--target'), crudoSolo = de('--include') || '', solo = /(^|[^\\\\])[*?[]/.test(crudoSolo) ? 'un patrón, no esa carpeta' : crudoSolo.replace(/\\\\(.)/g, '$1'); let k = 0;
  ver(c, (p, s, r) => { if (s.isDirectory() || (solo && r !== solo && !r.startsWith(solo + '/'))) return; if (process.env.VUELTA_CORTA && k++) return; if (process.env.VUELTA_CORTADA && k++) mal(1, 'connection lost'); const f = path.join(t, r); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.copyFileSync(p, f); });
  w(JSON.stringify({ message_type: 'summary' }) + '\\n'); process.exit(0);
}
process.stderr.write('orden rara\\n'); process.exit(2);
`);
// launchctl: recuerda si la tarea está cargada; osascript y caffeinate: solo se apuntan
const CARGADA = join(DIR, 'cargada');
guion('launchctl', `const fs = require('fs'), a = process.argv.slice(2), F = ${JSON.stringify(CARGADA)};
fs.appendFileSync(${JSON.stringify(LOG)}, JSON.stringify({ que: 'launchctl', args: a }) + '\\n');
if (a[0] === 'print') process.exit(fs.existsSync(F) ? 0 : 113);
if (a[0] === 'bootstrap') { if (fs.existsSync(F)) { process.stderr.write('Bootstrap failed: 5'); process.exit(5); } fs.writeFileSync(F, a[2]); process.exit(0); }
if (a[0] === 'kickstart') { const P = ${JSON.stringify(join(DIR, 'permiso'))}, p = fs.existsSync(P) ? fs.readFileSync(P, 'utf8') : '[]'; if (p !== 'no arranca') fs.writeFileSync(process.env.HOME + '/Library/Logs/copia-fuera/arranque.json', JSON.stringify({ at: Date.now(), sin_permiso: JSON.parse(p) })); process.exit(0); }
if (a[0] === 'bootout') { fs.rmSync(F, { force: true }); process.exit(0); }
process.exit(64);`);
for (const x of ['osascript', 'caffeinate']) guion(x, `require('fs').appendFileSync(${JSON.stringify(LOG)}, JSON.stringify({ que: '${x}', args: process.argv.slice(2) }) + '\\n');`);

const FOTOS = Array.from({ length: 5 }, (_, i) => join(RAIZ, 'fotos', `f${i}.jpg`));
FOTOS.forEach((f, i) => writeFileSync(f, randomBytes(2000 + i)));
writeFileSync(join(RAIZ, 'notas.txt'), 'notas de prueba');
cpSync(RAIZ, COPIA, { recursive: true, preserveTimestamps: true });
// La copia de la base, más nueva que la del Mac y con otra cosa dentro: ninguna orden de «mac» puede mirarla
const COPIA_BASE = join(DIR, 'copia-base'); mkdirSync(COPIA_BASE); writeFileSync(join(COPIA_BASE, 'volcado.sql'), 'volcado de la base');
const SSD = '/Volumes/ssd-inventado-' + randomBytes(4).toString('hex');
const id = c => c.repeat(64), MAC = { id: id('a'), short_id: id('a').slice(0, 8), time: '2026-12-02T10:00:00.123Z', tags: ['mac'], paths: [RAIZ], carpeta: COPIA };
const MAC_VIEJA = { ...MAC, id: id('c'), short_id: id('c').slice(0, 8), time: '2026-12-01T10:00:00Z', paths: [RAIZ, SSD] };
const BASE = { id: id('b'), short_id: id('b').slice(0, 8), time: '2026-12-03T10:00:00Z', tags: ['base'], paths: ['/tmp/base'], carpeta: COPIA_BASE };
// Otra con una carpeta de nombre raro: acentos como los guarda el Finder (NFD) y corchetes
const COPIA_RARA = join(DIR, 'copia-rara'), RARO = 'Fotografías ñ [1]'; mkdirSync(join(COPIA_RARA, RARO.normalize('NFD')), { recursive: true }); writeFileSync(join(COPIA_RARA, RARO.normalize('NFD'), 'x.jpg'), 'rara'); writeFileSync(join(COPIA_RARA, 'otra.txt'), 'otra');
const RARA = { id: id('9'), short_id: id('9').slice(0, 8), time: '2026-12-03T11:00:00Z', tags: ['rara'], paths: [RAIZ], carpeta: COPIA_RARA };
// Una a medias, más nueva que la buena, con un solo archivo y sin marca de entera
const COPIA_MEDIAS = join(DIR, 'copia-medias'); mkdirSync(COPIA_MEDIAS); cpSync(join(RAIZ, 'notas.txt'), join(COPIA_MEDIAS, 'notas.txt'), { preserveTimestamps: true });
const MEDIAS = { ...MAC, id: id('d'), short_id: id('d').slice(0, 8), time: '2026-12-04T10:00:00Z', carpeta: COPIA_MEDIAS };
let nm = 0; const marca = c => { const x = 'e' + String(++nm).padStart(63, '0'); return { id: x, short_id: x.slice(0, 8), time: c.time, tags: ['buena-' + c.tags[0], 'de-' + c.id], paths: ['/buena.json'], carpeta: COPIA_BASE }; };
const poner = (buenas, medias = []) => writeFileSync(COPIAS, JSON.stringify([...buenas, ...buenas.map(marca), ...medias]));
const TODAS = [MAC_VIEJA, MAC, BASE, RARA]; poner(TODAS);
const CFG = join(DIR, 'copia.json'), PERDIDA = join(DIR, 'ya-no-esta');
const cfg = x => writeFileSync(CFG, JSON.stringify({ repositorio: REPO, nube: { repositorio: REPO_NUBE }, rutas: [RAIZ, SSD], excluir: ['*.tmp', '.DS_Store'], ...x }));
cfg();
// Las órdenes en una carpeta sin `.env` encima: para probar qué pasa sin una clave (desde el repo encontraría la de verdad)
const HERMANOS = ['copia-fuera.mjs', 'copia-base.mjs', 'copia-nube.mjs', 'web.mjs', 'correo.mjs'], SUELTO = join(DIR, 'suelto', 'tools', 'copia-fuera.mjs');
mkdirSync(join(DIR, 'suelto', 'tools'), { recursive: true }); for (const x of HERMANOS) cpSync(join(GUION, '..', x), join(DIR, 'suelto', 'tools', x));
const correr = (args, extra = {}, g = GUION) => {
  const r = spawnSync(process.execPath, [g, ...args], { encoding: 'utf8',
    env: { ...process.env, HOME: CASA, PATH: BIN + ':' + process.env.PATH, COPIA_ARCHIVO: CFG, COPIA_CLAVE: CLAVE, COPIA_NUBE_CLAVE: CLAVE_NUBE, COPIA_ESPERA_MS: '1', COPIA_ARRANQUE_MS: '600', RESTIC: '', ...extra } });
  let j = null; try { j = JSON.parse(r.stdout); } catch { j = null; }
  TODO.push(r.stdout, r.stderr);
  return { code: r.status, out: (r.stdout || '') + (r.stderr || ''), j };
};
const TODO = [];
const llamadas = (que = 'restic') => existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(l => l.que === que) : [];
const ultima = orden => llamadas().filter(l => l.args[0] === orden && !l.args.includes('--stdin')).pop();
const tras = (a, x) => a.filter((_, i) => a[i - 1] === x);
const REG = join(CASA, 'Library', 'Logs', 'copia-fuera'), apuntado = () => { try { return JSON.parse(readFileSync(join(REG, 'estado.json'), 'utf8')); } catch { return null; } };

try {
  let r = correr(['estado']);
  ok(r.code === 0 && /restic 0\.20\.0/.test(r.out) && /2 rutas \(1 sin conectar\), 2 exclusiones/.test(r.out) && /sí \(no se enseña\)/.test(r.out) && r.j.copias[0] === '2026-12-02 11:00 (aaaaaaaa, 1 rutas)', 'CF1 estado: restic, el archivo, la clave y la última copia', r.out);
  r = correr(['estado'], { COPIA_CLAVE: '' }, SUELTO);
  ok(/falta COPIA_CLAVE/.test(r.out) && !llamadas().some(l => l.args[0] === 'snapshots' && !l.clave), 'CF2 sin la clave, lo dice y no llama al repositorio sin ella', r.out);
  r = correr(['iniciar']);
  ok(r.code === 1 && /solo con --si/.test(r.out) && !llamadas().some(l => l.args[0] === 'init'), 'CF3 iniciar sin --si no crea nada', r.out);
  r = correr(['iniciar', '--si']);
  ok(r.code === 0 && /creado y cifrado/.test(r.out) && !r.out.includes('copia-pruebas.test'), 'CF4 iniciar --si crea el repositorio (sin enseñar su dirección)', r.out);
  r = correr(['copiar']);
  let b = ultima('backup');
  ok(r.code === 0 && b && b.args.includes('--dry-run') && r.j.haria.archivos === 6 && r.j.haria.nuevos === 3 && r.j.sin_conectar[0] === SSD && /--si/.test(r.out) && !apuntado(), 'CF5 copiar sin --si: solo lo que copiaría y la ruta sin conectar, sin apuntar nada', r.out);
  ok(b && b.args.join(' ').includes('--exclude *.tmp --exclude .DS_Store -- ' + RAIZ) && !b.args.includes(SSD), 'CF6 sus exclusiones y solo las rutas que están', b && b.args.join(' '));
  r = correr(['copiar', '--si']);
  b = ultima('backup');
  ok(r.code === 0 && b && !b.args.includes('--dry-run') && r.j.copia.id === '5e6f7a8b' && r.j.bien === true, 'CF7 copiar --si: la copia', r.out);
  r = correr(['comprobar', '--n=4']);
  let j = r.j;
  ok(r.code === 0 && j && j.check === 'sin errores' && Array.isArray(j.archivos) && j.archivos.length === 4 && j.archivos.every(a => a.igual) && j.bien === true, 'CF8 comprobar: check y 4 archivos al azar iguales', r.out);
  // un byte cambiado en la copia: «comprobar» lo ve (con --n=6 los mira todos)
  const malo = join(COPIA, 'fotos', 'f2.jpg'), bytes = readFileSync(malo); bytes[10] ^= 0xff; writeFileSync(malo, bytes);
  { const s = statSync(FOTOS[2]); utimesSync(malo, s.atime, s.mtime); }   // mismo tamaño y hora: solo cambian los bytes
  r = correr(['comprobar', '--n=6']); j = r.j;
  ok(r.code === 1 && j && j.bien === false && Array.isArray(j.archivos) && j.archivos.some(a => a.archivo === 'fotos/f2.jpg' && !a.igual), 'CF9 un byte cambiado en la copia: lo ve y sale con 1', r.out);
  // un archivo que cambió aquí después de la copia no cuenta (no dice nada de la copia)
  const t = new Date(Date.now() + 60000); utimesSync(FOTOS[0], t, t);
  r = correr(['comprobar', '--n=6']); j = r.j;
  ok(j && Array.isArray(j.archivos) && j.archivos.length === 5 && !j.archivos.some(a => a.archivo === 'fotos/f0.jpg'), 'CF10 lo que cambió aquí después no se compara', r.out);
  r = correr(['comprobar'], { ROTO: '1' }); j = r.j;
  ok(r.code === 1 && j && /CON ERRORES/.test(j.check), 'CF11 un repositorio con errores: lo dice y sale con 1', r.out);

  // --- Lote 1 de «varios aparatos» ---
  // Cada orden, con su etiqueta: en el repositorio hay una copia de «base» más nueva
  r = correr(['copiar', '--si']); b = ultima('backup');
  ok(tras(b.args, '--tag').join() === 'mac' && tras(b.args, '--group-by').join() === 'host,tags', 'CF16 la copia lleva la etiqueta «mac» y se compara con la última de «mac»', b.args.join(' '));
  r = correr(['comprobar', '--n=6']);
  ok(tras(ultima('snapshots').args, '--tag').join() === 'mac,buena-mac' && ultima('ls').args.includes(MAC.id) && !llamadas().some(l => l.args.includes('latest') || l.args.includes(BASE.id)), 'CF17 comprobar «mac» mira su última copia, nunca la de «base» ni «latest»', r.out);
  r = correr(['estado', '--etiqueta=base']);
  ok(r.code === 0 && r.j.copias.length === 1 && /bbbbbbbb/.test(r.j.copias[0]), 'CF18 estado de «base»: solo las suyas', r.out);
  r = correr(['estado', '--etiqueta=nube']);
  ok(r.code === 0 && /ninguna todavía con la etiqueta «nube»/.test(r.out), 'CF19 una etiqueta sin copias lo dice', r.out);
  r = correr(['estado'], { SIN_RED: '1' });
  ok(r.code === 1 && /no se pudo leer el repositorio/.test(r.out) && !/ninguna todavía/.test(r.out) && !r.out.includes('copia-pruebas.test') && !r.out.includes(CLAVE), 'CF20 un repositorio que no contesta no es «ninguna copia», y no enseña ni la caja ni la clave', r.out);
  r = correr(['copiar', '--si', '--etiqueta=base']);
  ok(r.code === 1 && /etiqueta «mac»/.test(r.out), 'CF21 `copiar` no copia lo del Mac con otra etiqueta', r.out);

  // Una copia a medias no es una copia buena
  rmSync(REG, { recursive: true, force: true });
  correr(['copiar', '--si']); const buena = apuntado().mac.buena;
  ok(buena && buena.archivos === 6 && apuntado().mac.intento.bien === true && buena.sin_conectar[0] === SSD, 'CF22 una copia buena queda apuntada, con lo que no estaba conectado', JSON.stringify(apuntado()));
  let antes = llamadas().filter(l => l.args[0] === 'backup').length, marcas = llamadas().filter(l => l.args.includes('--stdin')).length;
  writeFileSync(join(DIR, 'a-medias'), '9'); r = correr(['copiar', '--si']); rmSync(join(DIR, 'a-medias'));
  ok(r.code === 1 && r.j.bien === false && /a medias/.test(r.j.aviso) && r.j.sin_leer.includes(RAIZ + '/uno.jpg') && r.j.cuantos_sin_leer === 2, 'CF23 archivos sin leer (salida 3): sale con 1 y dice cuáles', r.out);
  ok(JSON.stringify(apuntado().mac.buena) === JSON.stringify(buena) && apuntado().mac.intento.bien === false && apuntado().mac.intento.sin_leer.length === 2, 'CF24 la copia a medias no se apunta como buena: sigue la de antes', JSON.stringify(apuntado()));
  ok(llamadas().filter(l => l.args[0] === 'backup').length === antes + 2 && llamadas().filter(l => l.args.includes('--stdin')).length === marcas, 'CF25 a medias, lo intenta dos veces y no más, y no deja la marca de entera');
  writeFileSync(join(DIR, 'a-medias'), '1'); r = correr(['copiar', '--si']); rmSync(join(DIR, 'a-medias'));
  ok(r.code === 0 && r.j.bien === true && apuntado().mac.intento.bien === true, 'CF26 un archivo que se fue mientras copiaba: la segunda pasada es buena', r.out);
  cfg({ rutas: [RAIZ, SSD, PERDIDA] }); r = correr(['copiar', '--si']); b = ultima('backup');
  ok(r.code === 1 && r.j.no_estan[0] === PERDIDA && r.j.sin_conectar[0] === SSD && b.args.includes(RAIZ) && apuntado().mac.intento.bien === false, 'CF27 una carpeta que ya no está (y no es del SSD): copia lo demás y cuenta como fallo', r.out);
  cfg(); r = correr(['copiar', '--si'], { CORTE: '1' });
  ok(r.code === 1 && /terminó con 1: connection lost/.test(r.out) && /connection lost/.test(apuntado().mac.intento.motivo), 'CF28 una copia cortada: fallo, con su motivo apuntado', r.out);

  // Restaurar: nunca encima de nada
  copiaSana();
  const D = join(DIR, 'vuelta');
  r = correr(['restaurar', D]);
  ok(r.code === 0 && r.j.traeria.archivos === 6 && !existsSync(D) && !ultima('restore') && r.j.traeria.no_lleva.length === 1 && r.j.traeria.no_lleva[0].startsWith(SSD), 'CF29 restaurar sin --si: lo que traería y lo que esa copia no lleva, sin crear nada', r.out);
  mkdirSync(D); writeFileSync(join(D, 'mio.txt'), 'no me pises');
  r = correr(['restaurar', D, '--si']);
  ok(r.code === 1 && /no escribo encima/.test(r.out) && !ultima('restore') && readFileSync(join(D, 'mio.txt'), 'utf8') === 'no me pises' && readdirSync(D).length === 1, 'CF30 restaurar se niega sobre una carpeta con algo', r.out);
  r = correr(['restaurar', join(D, 'mio.txt'), '--si']);
  ok(r.code === 1 && /no es una carpeta/.test(r.out) && !ultima('restore'), 'CF31 y sobre un archivo', r.out);
  r = correr(['restaurar', join(DIR, 'gigante'), '--si'], { ENORME: '9e15' });
  ok(r.code === 1 && /no cabe con holgura/.test(r.out) && !ultima('restore') && !existsSync(join(DIR, 'gigante')), 'CF32 y cuando no cabe en el disco', r.out);
  const D2 = join(DIR, 'vuelta-2'); r = correr(['restaurar', D2, '--si']); b = ultima('restore');
  ok(r.code === 0 && r.j.bien === true && b.args.includes(MAC.id) && b.args.includes('--verify') && tras(b.args, '--target')[0] === D2 && FOTOS.concat(join(RAIZ, 'notas.txt')).every(f => readFileSync(join(D2, f)).equals(readFileSync(f))), 'CF33 restaurar --si en una carpeta nueva: la última de «mac», entera y con los mismos bytes', r.out);
  ok((statSync(D2).mode & 0o777) === 0o700, 'CF34 la carpeta de la vuelta solo la abre Kevin (lleva las claves)');
  const D3 = join(DIR, 'vuelta-3'); r = correr(['restaurar', D3, '--solo=' + join(RAIZ, 'fotos') + '/', '--si']);
  ok(r.code === 0 && r.j.traido.archivos === 5 && existsSync(join(D3, FOTOS[1])) && !existsSync(join(D3, RAIZ, 'notas.txt')), 'CF35 con --solo, solo esa carpeta', r.out);
  r = correr(['restaurar', join(DIR, 'v4'), '--solo=' + SSD]);
  ok(ultima('ls').args.includes(MAC_VIEJA.id), 'CF36 --solo de algo del SSD: mira la última copia que lo llevaba, no la de anoche', ultima('ls').args.join(' '));
  r = correr(['restaurar', join(DIR, 'v4'), '--solo=' + join(RAIZ, 'nada'), '--si']);
  ok(r.code === 1 && /ninguna copia buena tiene archivos en esa carpeta/.test(r.out) && !existsSync(join(DIR, 'v4')), 'CF37 una carpeta que la copia no lleva: lo dice y no crea nada', r.out);
  r = correr(['restaurar', join(DIR, 'v5'), '--si'], { VUELTA_CORTA: '1' });
  ok(r.code === 1 && r.j.bien === false && /faltan 5 archivos/.test(r.j.aviso), 'CF38 una vuelta a la que le faltan archivos no se da por buena', r.out);
  r = correr(['restaurar', join(DIR, 'v6'), '--etiqueta=base', '--si']);
  ok(r.code === 0 && r.j.traido.archivos === 1 && ultima('restore').args.includes(BASE.id), 'CF39 restaurar «base»: la suya', r.out);
  r = [correr(['restaurar']), correr(['restaurar', 'a', 'b']), correr(['restaurar', join(DIR, 'v7'), '--delete']), correr(['restaurar', join(DIR, 'v7'), '--solo=']), correr(['copiar', '--sí'])];
  ok(r.every(x => x.code === 1) && !existsSync(join(DIR, 'v7')), 'CF40 sin destino, con dos, con una opción que no conoce o con --solo vacío: se niega', r.map(x => x.out).join(' '));

  // De la revisión: lo que salió a medias se sabe por el repositorio, también en un Mac nuevo (sin lo apuntado aquí)
  rmSync(REG, { recursive: true, force: true }); poner(TODAS, [MEDIAS]);
  r = correr(['estado']);
  ok(/dddddddd, 1 rutas\) · A MEDIAS/.test(r.j.copias[0]) && !/MEDIAS/.test(r.j.copias[1]) && /aaaaaaaa/.test(r.j.ultima_buena), 'CF58 estado marca la que salió a medias y dice cuál es la última buena', r.out);
  r = correr(['restaurar', join(DIR, 'm1'), '--si']);
  ok(r.code === 0 && r.j.traido.archivos === 6 && ultima('restore').args.includes(MAC.id) && /más nueva.*a medias/.test(r.j.traido.aviso), 'CF59 restaurar trae la última buena, no la de a medias, y lo dice', r.out);
  r = correr(['restaurar', join(DIR, 'm2'), '--copia=dddddddd', '--si']);
  ok(r.code === 0 && ultima('restore').args.includes(MEDIAS.id) && /a medias: le puede faltar/.test(r.j.traido.aviso), 'CF60 la de a medias, solo si se pide, y avisa', r.out);
  r = correr(['comprobar', '--n=1']); ok(ultima('ls').args.includes(MAC.id), 'CF61 comprobar mira la última buena', r.out);
  poner([BASE], [MEDIAS]); r = [correr(['restaurar', join(DIR, 'm3'), '--si']), correr(['comprobar']), correr(['estado'])];
  ok(r[0].code === 1 && /todas las copias salieron a medias/.test(r[0].out) && r[1].code === 1 && /ninguna: las que hay salieron a medias/.test(r[2].j.ultima_buena), 'CF62 si todas salieron a medias, lo dicen las tres', r.map(x => x.out).join(' '));
  r = [correr(['restaurar', join(DIR, 'm4'), '--copia=12345678', '--si']), correr(['restaurar', join(DIR, 'm4'), '--copia=', '--si'])];
  ok(r.every(x => x.code === 1) && !existsSync(join(DIR, 'm4')), 'CF63 una copia que no existe, o vacía: se niega');
  // La carpeta se borró aquí hace días: la última buena ya no la lleva
  poner([...TODAS, { ...MAC, id: id('7'), short_id: id('7').slice(0, 8), time: '2026-12-05T10:00:00Z', carpeta: COPIA_MEDIAS }]);
  r = correr(['restaurar', join(DIR, 'm5'), '--solo=' + join(RAIZ, 'fotos'), '--si']);
  ok(r.code === 0 && r.j.traido.archivos === 5 && ultima('restore').args.includes(MAC.id), 'CF64 --solo de lo que se borró hace días: de la última copia buena que lo tenía', r.out);
  poner(TODAS);
  r = correr(['restaurar', join(DIR, 'm6'), '--etiqueta=rara', '--solo=' + join(RAIZ, RARO.normalize('NFC')), '--si']);
  ok(r.code === 0 && r.j.traido.archivos === 1 && ultima('restore').args.includes(join(RAIZ, RARO.normalize('NFD')).replace('[', '\\[')), 'CF65 --solo con acentos escritos de otra forma y corchetes', r.out);
  { const f = statfsSync(DIR), casi = Math.floor(f.bavail * f.bsize - 2e9); r = correr(['restaurar', join(DIR, 'm7'), '--si'], { ENORME: String(casi) }); }
  ok(r.code === 1 && /no cabe con holgura/.test(r.out) && !existsSync(join(DIR, 'm7')), 'CF66 cabe por poco: tampoco (tienen que quedar 5 GB)', r.out);
  // Una vuelta que se corta sigue donde iba, y solo ella
  const M8 = join(DIR, 'm8'); r = correr(['restaurar', M8, '--si'], { VUELTA_CORTADA: '1' });
  let r2 = correr(['restaurar', M8, '--solo=' + join(RAIZ, 'fotos'), '--si']), r3 = correr(['restaurar', M8, '--copia=' + MAC_VIEJA.id, '--si']);
  ok(r.code === 1 && /sigue donde iba/.test(r.out) && r2.code === 1 && /no escribo encima/.test(r2.out) && r3.code === 1 && /no escribo encima/.test(r3.out), 'CF67 una vuelta cortada: otra vuelta distinta no escribe ahí', r.out + r2.out + r3.out);
  poner([...TODAS, { ...MAC, id: id('8'), short_id: id('8').slice(0, 8), time: '2026-12-06T10:00:00Z' }]);
  r = correr(['restaurar', M8, '--si']);
  ok(r.code === 0 && /la vuelta que se cortó/.test(r.j.traido.sigue) && ultima('restore').args.includes(MAC.id) && FOTOS.every(f => existsSync(join(M8, f))) && !readdirSync(M8).some(f => f.startsWith('.copia-fuera')), 'CF68 la misma orden la acaba, de la misma copia aunque haya otra más nueva, y quita su marca', r.out);
  ok(correr(['restaurar', M8, '--si']).code === 1, 'CF69 acabada, ya no escribe encima');
  poner(TODAS);
  // Lo que se copia de verdad
  correr(['copiar', '--si']); const mk = llamadas().filter(l => l.args.includes('--stdin')).pop();
  ok(mk && tras(mk.args, '--tag').join() === 'buena-mac,de-5e6f7a8b' + '0'.repeat(56) && JSON.parse(mk.entrada).etiqueta === 'mac', 'CF70 una copia entera deja su marca en el repositorio', mk && mk.args.join(' '));
  const mal1 = (extra, re) => { const x = correr(['copiar', '--si'], extra); return x.code === 1 && re.test(x.out) && apuntado().mac.intento.bien === false; };
  ok(mal1({ SIN_MARCA: '1' }, /no pude dejar su marca/) && mal1({ ARCHIVOS: '0' }, /no guardó ningún archivo/) && mal1({ SIN_RESUMEN: '1' }, /no guardó ningún archivo/) && mal1({ MATADO: '1' }, /terminó con 130/), 'CF71 sin su marca, con cero archivos, sin resumen o con restic matado: no es una copia buena', TODO.slice(-8).join(' '));
  correr(['copiar', '--si']); r = correr(['copiar', '--si'], { ARCHIVOS: '2' });
  ok(r.code === 0 && /menos de la mitad de archivos/.test(r.j.aviso), 'CF72 de golpe, menos de la mitad de archivos: vale, pero lo dice', r.out);
  const ENL = join(DIR, 'enlace'); symlinkSync(RAIZ, ENL); cfg({ rutas: [RAIZ, ENL] }); r = correr(['copiar', '--si']);
  ok(r.code === 1 && /es un enlace/.test(r.j.no_estan[0]) && !ultima('backup').args.includes(ENL), 'CF73 una carpeta que es un enlace: restic no copiaría lo de detrás, así que es un fallo', r.out);
  const VOL = join(DIR, 'vol'); mkdirSync(join(VOL, 'SSD'), { recursive: true }); cfg({ rutas: [RAIZ, join(VOL, 'SSD')] }); r = correr(['copiar', '--si'], { COPIA_VOLUMENES: VOL });
  ok(r.code === 0 && r.j.sin_conectar[0] === join(VOL, 'SSD') && !ultima('backup').args.includes(join(VOL, 'SSD')), 'CF74 la carpeta vacía que deja un disco mal sacado no es el SSD', r.out);
  cfg({ rutas: ['/dev', '/dev/no-esta'] }); r = correr(['copiar', '--si'], { COPIA_VOLUMENES: '/' });
  ok(r.code === 1 && ultima('backup').args.includes('/dev') && r.j.no_estan[0] === '/dev/no-esta', 'CF75 con el disco conectado se copia, y si le falta la carpeta es un fallo', r.out);
  cfg(); r = correr(['estado']);
  ok(r.j.carpetas.length === 2 && r.j.carpetas[0] === RAIZ + ' · 2026-12-02 11:00' && r.j.carpetas[1] === SSD + ' · 2026-12-01 11:00', 'CF76 estado dice de cuándo es la copia de cada carpeta', r.out);
  r = correr(['comprobar', '--etiqueta=base']);
  ok(r.code === 1 && /ningún archivo/.test(r.out), 'CF77 comprobar sin nada que comparar no dice «bien»', r.out);
  ok(llamadas().filter(l => l.args[0] === 'check').every(l => l.args.includes('--no-lock')), 'CF78 comprobar no cierra el repositorio (cortado, dejaría sin copia las noches siguientes)');
  symlinkSync(join(GUION, '..'), join(DIR, 'tools-enlace')); r = correr(['estado'], {}, join(DIR, 'tools-enlace', 'copia-fuera.mjs'));
  ok(r.j && r.j.etiqueta === 'mac', 'CF79 lanzada por un enlace, hace lo mismo', r.out);

  // La llave de la caja
  cfg({ llave: LLAVE }); correr(['estado']); b = ultima('snapshots');
  const o = tras(b.args, '-o')[0] || '';
  ok(o.startsWith('sftp.args=-i ' + LLAVE + ' ') && ['IdentitiesOnly=yes', 'BatchMode=yes', 'StrictHostKeyChecking=yes'].every(x => o.includes(x)), 'CF41 con llave: solo esa, sin preguntar y solo a un servidor conocido', o);
  cfg({ llave: '/x; rm -rf' }); r = correr(['estado']);
  ok(/«llave»/.test(r.out), 'CF42 una llave rara no se acepta', r.out);
  cfg();

  // La tarea de la noche: en un repo inventado con su worktree
  const REPO_G = join(DIR, 'repo'), WT = join(REPO_G, '.claude', 'worktrees', 'otro'), git = (...a) => spawnSync('git', ['-C', REPO_G, '-c', 'user.name=p', '-c', 'user.email=p@ejemplo.test', ...a], { encoding: 'utf8' });
  mkdirSync(join(REPO_G, 'tools'), { recursive: true });
  for (const x of HERMANOS) cpSync(join(GUION, '..', x), join(REPO_G, 'tools', x));
  git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'x'); git('worktree', 'add', '-q', WT);
  const GW = join(WT, 'tools', 'copia-fuera.mjs'), PL = join(CASA, 'Library', 'LaunchAgents', 'studio.uribevisuals.copia-fuera.plist');
  r = correr(['programar'], {}, GW);
  ok(r.code === 0 && r.j.haria.lanza === join(REPO_G, 'tools', 'copia-fuera.mjs') + ' noche' && /03:30/.test(r.j.haria.cada_noche) && !existsSync(PL) && !llamadas('launchctl').some(l => l.args[0] === 'bootstrap'), 'CF43 programar sin --si solo dice lo que haría, y apunta a la carpeta base también desde un worktree', r.out);
  r = correr(['programar', '--si', '--hora=4:05'], {}, GW); let p = existsSync(PL) ? readFileSync(PL, 'utf8') : '';
  ok(r.code === 0 && existsSync(CARGADA) && p.includes(`<string>${join(REPO_G, 'tools', 'copia-fuera.mjs')}</string><string>noche</string>`) && !p.includes('worktrees') && /<key>Hour<\/key><integer>4<\/integer><key>Minute<\/key><integer>5<\/integer>/.test(p) && !p.includes(CLAVE), 'CF44 programar --si: la tarea, a su hora, a la carpeta base y sin la clave dentro', r.out + p);
  ok(process.platform !== 'darwin' || spawnSync('/usr/bin/plutil', ['-lint', PL]).status === 0, 'CF45 macOS entiende su archivo');
  r = correr(['programar', '--si'], {}, GW);
  ok(r.code === 0 && /<integer>3<\/integer>/.test(readFileSync(PL, 'utf8')) && /puesta/.test(correr(['estado']).j.cada_noche), 'CF46 programar otra vez cambia la hora sin dejar dos', r.out);
  // Puesta no es lo mismo que en marcha
  r = correr(['estado']); poner([...TODAS, { ...MAC, id: id('6'), short_id: id('6').slice(0, 8), time: new Date().toISOString() }]); r2 = correr(['estado']); poner(TODAS);
  ok(r.code === 1 && /más de dos días/.test(r.j.aviso) && r2.code === 0 && !r2.j.aviso, 'CF80 con la tarea puesta y sin copia buena en dos días, estado sale con 1', r.out + r2.out);
  const avp = () => llamadas('osascript').filter(l => /si una noche falla/.test(l.args.join(' '))).length; let v0 = avp();
  r = correr(['programar', '--si'], {}, GW);
  ok(r.code === 0 && /ya está copiando/.test(r.j.arranco) && llamadas('launchctl').some(l => l.args[0] === 'kickstart') && avp() === v0 + 1, 'CF81 programar la lanza una vez, la ve arrancar y manda un aviso de prueba', r.out);
  writeFileSync(join(DIR, 'permiso'), 'no arranca'); r = correr(['programar', '--si'], {}, GW);
  writeFileSync(join(DIR, 'permiso'), JSON.stringify([RAIZ])); r2 = correr(['programar', '--si'], {}, GW); rmSync(join(DIR, 'permiso'));
  ok(r.code === 1 && /no arrancó/.test(r.j.aviso) && /Privacidad y seguridad/.test(r.j.aviso) && r2.code === 1 && r2.j.aviso.includes(RAIZ), 'CF82 si macOS no la deja arrancar o leer una carpeta, lo dice y dónde se arregla', r.out + r2.out);
  writeFileSync(join(REPO_G, 'tools', 'copia-fuera.mjs'), '// una de antes\n'); r = correr(['programar', '--si'], {}, GW);
  ok(r.code === 1 && /primero, fusionar/.test(r.out), 'CF47 si la carpeta base aún no lleva la orden, no la programa', r.out);
  r = correr(['desprogramar'], {}, GW);
  ok(r.code === 0 && !existsSync(PL) && !existsSync(CARGADA) && /quitada/.test(r.out), 'CF48 desprogramar la quita', r.out);
  r = correr(['programar', '--hora=25:00'], {}, GW);
  ok(r.code === 1 && /--hora/.test(r.out), 'CF49 una hora que no existe', r.out);

  // Lo que lanza la tarea
  const avisos = () => llamadas('osascript').length;
  rmSync(REG, { recursive: true, force: true }); let va = avisos(); const cafes = () => llamadas('caffeinate').length;
  // caffeinate va suelto: puede apuntarse después
  const despierta = (...a) => { spawnSync('sleep', ['0.3']); const x = cafes(), q = correr(...a); for (let i = 0; i < 100 && cafes() === x; i++) spawnSync('sleep', ['0.05']); return { q, bien: cafes() === x + 1 }; };
  let dd = despierta(['noche']); r = dd.q;
  ok(r.code === 0 && avisos() === va && /bien/.test(readFileSync(join(REG, 'copia.log'), 'utf8')) && apuntado().mac.buena && !ultima('backup').args.includes('--dry-run') && ultima('backup').args.join(' ').includes('--exclude *.tmp --exclude .DS_Store') && dd.bien, 'CF50 la noche: copia con sus exclusiones y el Mac despierto, lo apunta y no avisa', r.out);
  writeFileSync(join(DIR, 'intentos'), '3'); r = correr(['noche']);
  ok(r.code === 0 && avisos() === va, 'CF51 al despertar sin red espera y luego copia', r.out);
  writeFileSync(join(DIR, 'a-medias'), '9'); r = correr(['noche']); rmSync(join(DIR, 'a-medias'));
  let av = llamadas('osascript').pop();
  ok(r.code === 1 && avisos() === va + 1 && /a medias: no se pudieron leer 2/.test(av.args.join(' ')) && !av.args.join(' ').includes('uno.jpg') && /uno\.jpg/.test(readFileSync(join(REG, 'copia.log'), 'utf8')), 'CF52 a medias: avisa sin nombres y deja cuáles en el registro', r.out);
  antes = llamadas().filter(l => l.args[0] === 'cat').length; r = correr(['noche'], { SIN_RED: '1' });
  ok(r.code === 1 && llamadas().filter(l => l.args[0] === 'cat').length === antes + 15 && avisos() === va + 2 && /no llego a la caja/.test(apuntado().mac.intento.motivo) && apuntado().mac.buena, 'CF53 sin red: 15 intentos, avisa y no borra cuál fue la última buena', r.out);
  antes = llamadas().filter(l => l.args[0] === 'cat').length; r = correr(['noche'], { OTRA_CLAVE: '1' });
  ok(r.code === 1 && llamadas().filter(l => l.args[0] === 'cat').length === antes + 1 && /la clave no es/.test(r.out), 'CF54 con otra clave no se queda esperando', r.out);
  antes = llamadas().filter(l => l.args[0] === 'cat').length; r = correr(['noche'], { CERRADA: '1' });
  ok(r.code === 1 && llamadas().filter(l => l.args[0] === 'cat').length === antes + 1 && /cerrada por otra orden/.test(r.out) && !/sin conexión/.test(r.out), 'CF83 con la caja cerrada no espera ni dice que falta la red', r.out);
  rmSync(join(REG, 'arranque.json')); chmodSync(join(RAIZ, 'fotos'), 0); cfg({ rutas: [RAIZ, join(RAIZ, 'fotos')] }); r = correr(['noche']); chmodSync(join(RAIZ, 'fotos'), 0o755); cfg();
  { let x = {}; try { x = JSON.parse(readFileSync(join(REG, 'arranque.json'), 'utf8')); } catch { /* no está */ } ok(x.at > 0 && x.sin_permiso.join() === join(RAIZ, 'fotos'), 'CF84 la noche deja dicho que arrancó y qué carpetas no puede leer', JSON.stringify(x)); }
  va = avisos(); correr(['noche']); r = correr(['noche'], { ARCHIVOS: '2' });
  ok(r.code === 0 && avisos() === va + 1 && /menos de la mitad/.test(llamadas('osascript').pop().args.join(' ')), 'CF85 de golpe, menos de la mitad de archivos: avisa', r.out);
  va = avisos() - 3; r = correr(['noche'], { COPIA_CLAVE: '' }, SUELTO);
  ok(r.code === 1 && avisos() === va + 4 && /falta COPIA_CLAVE/.test(apuntado().mac.intento.motivo), 'CF55 sin clave: avisa y lo apunta', r.out);
  ok((statSync(REG).mode & 0o777) === 0o700 && (statSync(join(REG, 'estado.json')).mode & 0o777) === 0o600, 'CF56 el registro solo lo lee Kevin');

  // --- De siempre, y ahora también para lo nuevo ---
  // ---- varios-aparatos · lote 3 · el repositorio de la nube y lo que se apunta en el servidor (D-1012, D-1015) ----
  cfg({ nube: undefined }); r = correr(['estado', '--etiqueta=base']); ok(/falta «nube»/.test(r.out) && !r.j.copias, 'CF86 sin «nube» en el archivo, lo de la base no se busca en el repositorio de este Mac', r.out);
  cfg({ nube: { repositorio: REPO } }); r = correr(['comprobar', '--etiqueta=base']); ok(r.code === 1 && /tiene que ser otra carpeta/.test(r.out), 'CF86 ni puede ser el mismo', r.out);
  cfg({ nube: { repositorio: 'rclone:caja', programa: 'ssh -i /x; rm nadie@caja' } }); r = correr(['comprobar', '--etiqueta=base']); ok(r.code === 1 && /una orden de ssh/.test(r.out), 'CF86 el programa de la nube, solo un ssh', r.out);
  cfg(); r = correr(['estado', '--etiqueta=base'], { COPIA_NUBE_CLAVE: '' }, SUELTO); ok(/falta COPIA_NUBE_CLAVE/.test(r.out), 'CF87 sin la clave de la nube, lo dice y no prueba con la otra', r.out);
  const ENV_S = join(DIR, 'suelto', '.env'); writeFileSync(ENV_S, 'OTRA=1\n'); r = correr(['iniciar', '--si', '--etiqueta=base'], { COPIA_NUBE_CLAVE: '', CLAVE_LIBRE: '1' }, SUELTO); const env1 = readFileSync(ENV_S, 'utf8');
  ok(r.code === 0 && /^OTRA=1\nCOPIA_NUBE_CLAVE=[A-Za-z0-9_-]{43}\n$/.test(env1) && !r.out.includes(env1.split('COPIA_NUBE_CLAVE=')[1].trim()), 'CF91 iniciar el de la nube: crea su contraseña en .env una vez, y no la enseña', r.out);
  correr(['iniciar', '--si', '--etiqueta=base'], { COPIA_NUBE_CLAVE: '', CLAVE_LIBRE: '1' }, SUELTO); ok(readFileSync(ENV_S, 'utf8') === env1, 'CF91 otra vez: usa la que hay');
  writeFileSync(ENV_S, 'OTRA=1\n'); r = correr(['iniciar', '--si'], { COPIA_CLAVE: '' }, SUELTO); ok(r.code === 1 && /COPIA_CLAVE/.test(r.out) && readFileSync(ENV_S, 'utf8') === 'OTRA=1\n', 'CF91 la del Mac no se inventa: esa la pone Kevin', r.out); rmSync(ENV_S);
  // La API de gestión, inventada: apunta lo que se le pide y contesta (o se cae)
  const PEDIDO = join(DIR, 'pedido.jsonl'), RED = 'data:text/javascript,' + encodeURIComponent(`import { appendFileSync } from 'node:fs';
globalThis.fetch = async (u, o) => { appendFileSync(${JSON.stringify(PEDIDO)}, JSON.stringify({ u: String(u), b: JSON.parse(o.body) }) + '\\n'); if (process.env.API_CAE) throw new Error('fetch failed');
  return new Response(JSON.stringify([{ r: { ok: !process.env.API_NO } }]), { status: 201, headers: { 'content-type': 'application/json' } }); };`);
  const conRed = { NODE_OPTIONS: '--import ' + RED, SUPABASE_PRUEBAS_REF: 'p'.repeat(20), SUPABASE_PRUEBAS_URL: 'https://' + 'p'.repeat(20) + '.supabase.co', SUPABASE_PRUEBAS_PUBLICA: 'sb_publishable_x', SUPABASE_PRUEBAS_SECRETA: 'sb_secret_x', SUPABASE_ACCESS_TOKEN: 'sbp_inventado_para_la_prueba' }, pedido = () => (existsSync(PEDIDO) ? readFileSync(PEDIDO, 'utf8').trim().split('\n').map(x => JSON.parse(x)) : []);
  r = correr(['noche'], conRed, SUELTO); ok(r.code === 0 && !pedido().length && r.j.apuntada === undefined, 'CF88 sin «apunta», la noche no escribe en ningún servidor', r.out);
  cfg({ apunta: 'pruebas' }); r = correr(['noche'], conRed, SUELTO);
  const q0 = pedido().map(x => x.b.query).join(' ');
  ok(r.code === 0 && r.j.apuntada === 'sí' && /select mesa\.copia_apuntar\('mac', '20[^']+Z'::timestamptz, '\{"id":"5e6f7a8b","archivos":6,"bytes":10026\}'::jsonb\)/.test(q0) && !q0.includes(RAIZ), 'CF88 con «apunta»: dice cuándo fue la última buena, sin una sola ruta', r.out + q0);
  r = correr(['noche'], { ...conRed, API_CAE: '1' }, SUELTO); ok(r.code === 0 && r.j.bien && /^NO/.test(r.j.apuntada), 'CF89 si el servidor no contesta, la copia vale igual y se dice', r.out);
  r = correr(['noche'], { ...conRed, API_NO: '1' }, SUELTO); ok(r.code === 0 && /^NO/.test(r.j.apuntada), 'CF89 un rechazo no se da por apuntado', r.out);
  const van0 = pedido().length; r = correr(['noche'], { ...conRed, CORTE: '1' }, SUELTO); ok(r.code === 1 && pedido().length === van0 + 1, 'CF89 una noche que falla vuelve a decir la última buena, no la de hoy', r.out);
  cfg({ apunta: 'otra' }); r = correr(['copiar']); ok(r.code === 1 && /«apunta»: real o pruebas/.test(r.out), 'CF90 «apunta», solo a uno de los dos', r.out); cfg();

  const L = llamadas();
  ok(L.length > 5 && L.filter(l => l.args[0] !== 'version').every(l => l.clave && (l.repo === REPO || (l.repo === REPO_NUBE && !l.args.includes('mac')))) && !L.some(l => l.repo === REPO && l.args.includes('base')), 'CF12 la clave y el repositorio llegan a restic por su entorno', JSON.stringify(L.filter(l => !l.clave).map(l => l.args[0])));
  ok(!L.some(l => ['forget', 'prune', 'rewrite', 'unlock', 'tag'].includes(l.args[0]) || l.args.includes('--delete') || l.args.includes('--prune')) && !/\[?'(forget|prune|rewrite)'/.test(readFileSync(GUION, 'utf8')), 'CF13 nunca forget ni prune, ni nada que borre');
  const reg = readdirSync(REG).map(f => readFileSync(join(REG, f), 'utf8')).join('\n');
  ok(TODO.length > 80 && !TODO.concat(reg, JSON.stringify([...L, ...llamadas('osascript'), ...llamadas('launchctl')].map(l => l.args))).join('\n').includes(CLAVE), 'CF14 la clave no sale en nada de lo impreso, ni en el registro, ni en los argumentos de nadie');
  ok(!reg.includes('copia-pruebas.test') && /\[ip\]/.test(reg) && !TODO.concat(reg).join('\n').includes('203.0.113.9'), 'CF57 ni la dirección de la caja en el registro, ni su IP');
  cfg({ repositorio: 'sftp:x@y:/z; echo hola', rutas: [RAIZ] });
  r = correr(['estado']);
  ok(/«repositorio»/.test(r.out), 'CF15 un repositorio raro (con ; o espacios) no se acepta', r.out);

  // --- Con un restic de verdad, en un repositorio de una carpeta temporal ---
  const con = process.argv.find(a => a.startsWith('--con-restic'));
  if (con) {
    const RV = con.split('=')[1] || join(homedir(), '.local', 'bin', 'restic'), RL = join(DIR, 'repo-restic'), O = join(DIR, 'de verdad [1]');
    mkdirSync(join(O, 'fotos ñ', 'dentro'), { recursive: true }); mkdirSync(join(O, 'otras'));
    const fs2 = [['fotos ñ/a.jpg', 3e6], ['fotos ñ/dentro/b*.jpg', 5000], ['otras/c.txt', 10], ['vacio.txt', 0]].map(([f, t]) => { writeFileSync(join(O, f), randomBytes(t)); return join(O, f); });
    writeFileSync(CFG, JSON.stringify({ repositorio: RL, rutas: [O], excluir: ['.DS_Store'] }));
    const real = (...a) => correr(a, { RESTIC: RV, RESTIC_CACHE_DIR: join(DIR, 'cache-restic') });
    r = real('estado'); ok(/restic 0\./.test(r.out) && r.code === 1 && !/ninguna todavía/.test(r.out), 'CR1 restic de verdad; sin repositorio no dice «ninguna copia»', r.out);
    r = real('iniciar', '--si'); ok(r.code === 0, 'CR2 crea el repositorio', r.out);
    r = real('copiar'); ok(r.code === 0 && r.j.haria.archivos === 4 && /ninguna todavía/.test(real('estado').out), 'CR3 sin --si, nada en el repositorio', r.out);
    r = real('copiar', '--si'); ok(r.code === 0 && r.j.copia.archivos === 4 && r.j.copia.nuevos === 4, 'CR4 la copia', r.out);
    r = real('comprobar', '--n=9'); ok(r.code === 0 && r.j.archivos.length === 4, 'CR5 comprobar: los cuatro, iguales', r.out);
    const V = join(DIR, 'vuelta-real'); r = real('restaurar', V, '--si');
    ok(r.code === 0 && fs2.every(f => readFileSync(join(V, f)).equals(readFileSync(f))), 'CR6 la vuelta entera, byte a byte', r.out);
    const V2 = join(DIR, 'vuelta-real-2'); r = real('restaurar', V2, '--solo=' + join(O, 'fotos ñ'), '--si');
    ok(r.code === 0 && r.j.traido.archivos === 2 && readFileSync(join(V2, fs2[1])).equals(readFileSync(fs2[1])) && !existsSync(join(V2, fs2[2])), 'CR7 y la de una carpeta con corchetes, espacios y ñ en su ruta', r.out);
    chmodSync(fs2[2], 0); r = real('copiar', '--si'); chmodSync(fs2[2], 0o644);
    ok(r.code === 1 && r.j.sin_leer.length === 1 && r.j.sin_leer[0] === fs2[2], 'CR8 un archivo que no se deja leer: a medias, y dice cuál', r.out);
    r = real('estado', '--todas'); const V3 = join(DIR, 'vuelta-real-3'), r2 = real('restaurar', V3, '--si');
    ok(r.j.copias.map(x => /A MEDIAS/.test(x)).join() === 'true,true,false' && /* dos: lo intenta dos veces */ r2.code === 0 && /a medias/.test(r2.j.traido.aviso) && existsSync(join(V3, fs2[2])), 'CR10 la de a medias se ve en el repositorio, y la vuelta trae la buena', r.out + r2.out);
    // media vuelta: se quita un archivo y se estropea otro, con la marca de la vuelta sin acabar; la misma orden la completa
    const V4 = join(DIR, 'vuelta-real-4'), idb = (r.j.ultima_buena.match(/\(([0-9a-f]{8})/) || [])[1]; cpSync(V, V4, { recursive: true }); rmSync(join(V4, fs2[0])); writeFileSync(join(V4, fs2[1]), 'roto');
    const larga = JSON.parse(spawnSync(RV, ['snapshots', '--json', '--no-lock'], { encoding: 'utf8', env: { ...process.env, RESTIC_REPOSITORY: RL, RESTIC_PASSWORD: CLAVE, RESTIC_CACHE_DIR: join(DIR, 'cache-restic') } }).stdout).find(c => c.id.startsWith(idb));
    writeFileSync(join(V4, '.copia-fuera-a-medias.json'), JSON.stringify({ id: larga.id, etiqueta: 'mac', solo: '' })); const r4 = real('restaurar', V4, '--si');
    ok(r4.code === 0 && fs2.every(f => readFileSync(join(V4, f)).equals(readFileSync(f))), 'CR11 una vuelta cortada se acaba con la misma orden, byte a byte', r4.out);
    const pack = spawnSync('find', [join(RL, 'data'), '-type', 'f', '-size', '+500k'], { encoding: 'utf8' }).stdout.trim().split('\n')[0];
    { const x = readFileSync(pack); x[Math.floor(x.length / 2)] ^= 0xff; chmodSync(pack, 0o600); writeFileSync(pack, x); }
    r = real('copiar', '--si'); r = real('comprobar', '--n=9'); ok(r.code === 1 && r.j.bien === false, 'CR9 un byte cambiado en el repositorio: comprobar sale con 1', r.out);
  } else console.log('  (sin --con-restic: CR1 a CR11, no pasadas)');
} finally {
  rmSync(DIR, { recursive: true, force: true });
}
// La copia guardada, otra vez igual que lo de aquí (CF9 le cambió un byte y CF10 movió una hora)
function copiaSana() { rmSync(COPIA, { recursive: true }); cpSync(RAIZ, COPIA, { recursive: true, preserveTimestamps: true }); }
console.log(`\n${n - fallos}/${n} en verde`);
process.exit(fallos ? 1 : 0);
