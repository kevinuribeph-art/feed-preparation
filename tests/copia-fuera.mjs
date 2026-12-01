// Prueba de tools/copia-fuera.mjs (D-484), sin red ni restic de verdad: un `restic` inventado en una carpeta temporal (primero en
// el PATH) apunta cada llamada y contesta como el de verdad. Comprueba que la clave llega a restic por su entorno y nunca sale en
// lo que se imprime, que sin --si no se copia ni se crea nada, que una ruta sin conectar se dice, que «comprobar» compara de
// verdad (un byte cambiado en la copia da 1) y que nunca se llama a `forget` ni a `prune`. Node 18+: node tests/copia-fuera.mjs
import { mkdtempSync, realpathSync, writeFileSync, readFileSync, mkdirSync, rmSync, chmodSync, existsSync, cpSync, utimesSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const GUION = fileURLToPath(new URL('../tools/copia-fuera.mjs', import.meta.url));
const DIR = realpathSync(mkdtempSync(join(tmpdir(), 'copia-fuera-')));
const CLAVE = 'prueba-' + randomBytes(16).toString('hex'), REPO = 'sftp:nadie@copia-pruebas.test:/copias';
let n = 0, fallos = 0;
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra ? ' · ' + String(extra).slice(0, 400) : '')); } };

// El restic inventado: apunta {args, clave: sí/no, repo} y contesta. `ls latest` lista RAIZ; `dump` da el archivo de COPIA (la
// «copia», que la prueba puede estropear).
const BIN = join(DIR, 'bin'), RAIZ = join(DIR, 'raiz'), COPIA = join(DIR, 'copia'), LOG = join(DIR, 'llamadas.jsonl');
mkdirSync(BIN); mkdirSync(join(RAIZ, 'fotos'), { recursive: true });
writeFileSync(join(BIN, 'restic'), `#!${process.execPath}
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), RAIZ = ${JSON.stringify(RAIZ)}, COPIA = ${JSON.stringify(COPIA)};
fs.appendFileSync(${JSON.stringify(LOG)}, JSON.stringify({ args: a, clave: process.env.RESTIC_PASSWORD === ${JSON.stringify(CLAVE)}, repo: process.env.RESTIC_REPOSITORY }) + '\\n');
const w = s => process.stdout.write(s);
if (a[0] === 'version') { w('restic 0.18.0 compiled with go1.24 on darwin/arm64\\n'); process.exit(0); }
if (a[0] === 'forget' || a[0] === 'prune') { w('PROHIBIDO\\n'); process.exit(0); }
if (a[0] === 'init') { w('created restic repository 1a2b3c4d at ' + process.env.RESTIC_REPOSITORY + '\\n'); process.exit(0); }
if (a[0] === 'snapshots') { w(JSON.stringify([{ time: '2026-12-01T10:00:00.123Z', short_id: '1a2b3c4d', paths: ['/a', '/b'] }])); process.exit(0); }
if (a[0] === 'backup') { w(a.includes('--dry-run') ? 'Would add to the repository: 2.000 KiB\\n' : 'snapshot 5e6f7a8b saved\\n'); process.exit(0); }
if (a[0] === 'check') { w(process.env.ROTO ? 'Fatal: repository contains errors\\n' : 'no errors were found\\n'); process.exit(process.env.ROTO ? 1 : 0); }
if (a[0] === 'ls') {
  w(JSON.stringify({ time: '2026-12-01T10:00:00Z', struct_type: 'snapshot' }) + '\\n');
  // la copia guardada es COPIA (sus tamaños y horas), con las rutas de RAIZ, como restic con lo que copió
  const ir = d => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n), s = fs.statSync(p), r = path.join(RAIZ, path.relative(COPIA, p));
    if (s.isDirectory()) { w(JSON.stringify({ type: 'dir', path: r }) + '\\n'); ir(p); }
    else w(JSON.stringify({ type: 'file', path: r, size: s.size, mtime: new Date(s.mtimeMs).toISOString() }) + '\\n'); } };
  ir(COPIA); process.exit(0);
}
if (a[0] === 'dump') { process.stdout.write(fs.readFileSync(path.join(COPIA, path.relative(RAIZ, a[2])))); process.exit(0); }
process.stderr.write('orden rara\\n'); process.exit(2);
`);
chmodSync(join(BIN, 'restic'), 0o755);
const FOTOS = Array.from({ length: 5 }, (_, i) => join(RAIZ, 'fotos', `f${i}.jpg`));
FOTOS.forEach((f, i) => writeFileSync(f, randomBytes(2000 + i)));
writeFileSync(join(RAIZ, 'notas.txt'), 'notas de prueba');
cpSync(RAIZ, COPIA, { recursive: true, preserveTimestamps: true });
const CFG = join(DIR, 'copia.json');
writeFileSync(CFG, JSON.stringify({ repositorio: REPO, rutas: [RAIZ, join(DIR, 'ssd-sin-conectar')], excluir: ['*.tmp', '.DS_Store'] }));
const correr = (args, extra = {}) => {
  const r = spawnSync(process.execPath, [GUION, ...args], { encoding: 'utf8',
    env: { ...process.env, PATH: BIN + ':' + process.env.PATH, COPIA_ARCHIVO: CFG, COPIA_CLAVE: CLAVE, RESTIC: '', ...extra } });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
};
const llamadas = () => existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];

try {
  let r = correr(['estado']);
  ok(r.code === 0 && /restic 0\.18\.0/.test(r.out) && /2 rutas \(1 sin conectar\), 2 exclusiones/.test(r.out) && /sí \(no se enseña\)/.test(r.out) && /2026-12-01 10:00 \(1a2b3c4d, 2 rutas\)/.test(r.out), 'CF1 estado: restic, el archivo, la clave y la última copia', r.out);
  r = correr(['estado'], { COPIA_CLAVE: '' });
  ok(/falta COPIA_CLAVE/.test(r.out) && !llamadas().some(l => l.args[0] === 'snapshots' && !l.clave), 'CF2 sin la clave, lo dice y no llama al repositorio sin ella', r.out);
  r = correr(['iniciar']);
  ok(r.code === 1 && /solo con --si/.test(r.out) && !llamadas().some(l => l.args[0] === 'init'), 'CF3 iniciar sin --si no crea nada', r.out);
  r = correr(['iniciar', '--si']);
  ok(r.code === 0 && /creado y cifrado/.test(r.out) && !r.out.includes('copia-pruebas.test'), 'CF4 iniciar --si crea el repositorio (sin enseñar su dirección)', r.out);
  r = correr(['copiar']);
  let b = llamadas().filter(l => l.args[0] === 'backup').pop();
  ok(r.code === 0 && b && b.args.includes('--dry-run') && /Would add/.test(r.out) && /ssd-sin-conectar/.test(r.out) && /--si/.test(r.out), 'CF5 copiar sin --si: solo lo que copiaría y la ruta sin conectar', r.out);
  ok(b && b.args.join(' ').includes('--exclude *.tmp --exclude .DS_Store -- ' + RAIZ) && !b.args.includes(join(DIR, 'ssd-sin-conectar')), 'CF6 sus exclusiones y solo las rutas que están', b && b.args.join(' '));
  r = correr(['copiar', '--si']);
  b = llamadas().filter(l => l.args[0] === 'backup').pop();
  ok(r.code === 0 && b && !b.args.includes('--dry-run') && /snapshot 5e6f7a8b saved/.test(r.out), 'CF7 copiar --si: la copia', r.out);
  r = correr(['comprobar', '--n=4']);
  let j = null; try { j = JSON.parse(r.out); } catch { j = null; }
  ok(r.code === 0 && j && j.check === 'sin errores' && Array.isArray(j.archivos) && j.archivos.length === 4 && j.archivos.every(a => a.igual) && j.bien === true, 'CF8 comprobar: check y 4 archivos al azar iguales', r.out);
  // un byte cambiado en la copia: «comprobar» lo ve (con --n=6 los mira todos)
  const malo = join(COPIA, 'fotos', 'f2.jpg'), bytes = readFileSync(malo); bytes[10] ^= 0xff; writeFileSync(malo, bytes);
  { const s = statSync(FOTOS[2]); utimesSync(malo, s.atime, s.mtime); }   // mismo tamaño y hora: solo cambian los bytes
  r = correr(['comprobar', '--n=6']);
  try { j = JSON.parse(r.out); } catch { j = null; }
  ok(r.code === 1 && j && j.bien === false && j.archivos.some(a => a.archivo === 'fotos/f2.jpg' && !a.igual), 'CF9 un byte cambiado en la copia: lo ve y sale con 1', r.out);
  // un archivo que cambió aquí después de la copia no cuenta (no dice nada de la copia)
  const t = new Date(Date.now() + 60000); utimesSync(FOTOS[0], t, t);
  r = correr(['comprobar', '--n=6']); try { j = JSON.parse(r.out); } catch { j = null; }
  ok(j && Array.isArray(j.archivos) && !j.archivos.some(a => a.archivo === 'fotos/f0.jpg'), 'CF10 lo que cambió aquí después no se compara', r.out);
  r = correr(['comprobar'], { ROTO: '1' }); try { j = JSON.parse(r.out); } catch { j = null; }
  ok(r.code === 1 && j && /CON ERRORES/.test(j.check), 'CF11 un repositorio con errores: lo dice y sale con 1', r.out);
  const L = llamadas();
  ok(L.length > 5 && L.filter(l => l.args[0] !== 'version').every(l => l.clave && l.repo === REPO), 'CF12 la clave y el repositorio llegan a restic por su entorno', JSON.stringify(L.filter(l => !l.clave).map(l => l.args[0])));
  ok(!L.some(l => l.args[0] === 'forget' || l.args[0] === 'prune'), 'CF13 nunca forget ni prune');
  const todo = [correr(['estado']), correr(['copiar']), correr(['comprobar'])].map(x => x.out).join('\n');
  ok(!todo.includes(CLAVE) && !readFileSync(GUION, 'utf8').includes(CLAVE), 'CF14 la clave no sale en nada de lo impreso');
  writeFileSync(CFG, JSON.stringify({ repositorio: 'sftp:x@y:/z; echo hola', rutas: [RAIZ] }));
  r = correr(['estado']);
  ok(/«repositorio»/.test(r.out), 'CF15 un repositorio raro (con ; o espacios) no se acepta', r.out);
} finally {
  rmSync(DIR, { recursive: true, force: true });
}
console.log(`\n${n - fallos}/${n} en verde`);
process.exit(fallos ? 1 : 0);
