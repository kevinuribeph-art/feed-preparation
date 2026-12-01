// Prueba de tools/huellas.mjs (D-484), sin red: arma copias de «Exportar todo» inventadas (ustar con su manifiesto.json) en una
// carpeta temporal y comprueba que una entera da «todo entero» (y 0) y que un byte cambiado, un archivo de más, una parte que
// falta, dos copias mezcladas y una cabecera dañada dan su problema (y 1). Node 18+: node tests/huellas.mjs
import { createHash } from 'node:crypto';
import { mkdtempSync, realpathSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HUELLAS = fileURLToPath(new URL('../tools/huellas.mjs', import.meta.url));
const DIR = realpathSync(mkdtempSync(join(tmpdir(), 'huellas-')));
let n = 0, fallos = 0;
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra ? ' · ' + String(extra).slice(0, 400) : '')); } };
const sha = b => createHash('sha256').update(b).digest('hex');

// Una entrada ustar: cabecera de 512 con su suma y el contenido relleno hasta 512.
function entrada(nombre, datos, { danar = false } = {}) {
  const h = Buffer.alloc(512);
  h.write(nombre, 0, 100, 'utf8');
  h.write('0000644\0', 100); h.write('0000000\0', 108); h.write('0000000\0', 116);
  h.write(datos.length.toString(8).padStart(11, '0') + '\0', 124);
  h.write('14707362260\0', 136);
  h.fill(32, 148, 156); h.write('0', 156); h.write('ustar\0', 257); h.write('00', 263);
  const suma = [...h].reduce((s, x) => s + x, 0);
  h.write(suma.toString(8).padStart(6, '0') + '\0 ', 148);
  if (danar) h[0] ^= 1;
  return Buffer.concat([h, datos, Buffer.alloc((512 - (datos.length % 512)) % 512)]);
}
// Una parte de una copia: sus archivos y su manifiesto (como copia.js).
function parte(f, { copia = 'c-1', amb = 'Cliente Prueba', n: p = 1, partes = 1, archivos, extra = [], cambiar = null, danar = false }) {
  const datos = Buffer.from(JSON.stringify({ registros: 3 }));
  const lista = archivos.map(([nombre, b]) => ({ nombre, tam: b.length, sha256: sha(b) }));
  const man = { copia, parte: p, partes, ambito: { nombre: amb }, datos: { nombre: 'datos.json', tam: datos.length, sha256: sha(datos) },
    archivos: lista, registros: { files: lista.length }, total: { archivos: archivos.length, bytes: lista.reduce((s, a) => s + a.tam, 0) } };
  if (partes > 1) delete man.total;
  const ents = [entrada('manifiesto.json', Buffer.from(JSON.stringify(man)), { danar }), entrada('datos.json', datos),
    ...archivos.map(([nombre, b]) => entrada(nombre, cambiar === nombre ? Buffer.from(b.toString('latin1').replace(/^./, c => c === 'x' ? 'y' : 'x'), 'latin1') : b)),
    ...extra.map(([nombre, b]) => entrada(nombre, b))];
  writeFileSync(f, Buffer.concat([...ents, Buffer.alloc(1024)]));
  return f;
}
const correr = (...f) => { const r = spawnSync(process.execPath, [HUELLAS, ...f], { encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };

try {
  const A = [['files/a.jpg', Buffer.from('foto a ' + 'x'.repeat(700))], ['files/b.jpg', Buffer.from('foto b')]];
  let r = correr(parte(join(DIR, 'entera.tar'), { archivos: A }));
  ok(r.code === 0 && /todo entero/.test(r.out) && /2\/3 con su huella|3\/3 con su huella/.test(r.out), 'HU1 una copia entera: todo entero y 0', r.out);
  r = correr(parte(join(DIR, 'byte.tar'), { archivos: A, cambiar: 'files/b.jpg' }));
  ok(r.code === 1 && /files\/b\.jpg: no coincide/.test(r.out), 'HU2 un byte cambiado: «no coincide» y 1', r.out);
  r = correr(parte(join(DIR, 'sobra.tar'), { archivos: A, extra: [['files/c.jpg', Buffer.from('c')]] }));
  ok(r.code === 1 && /sobran files\/c\.jpg/.test(r.out), 'HU3 un archivo de más: «sobran» y 1', r.out);
  r = correr(parte(join(DIR, 'p1.tar'), { archivos: A, partes: 2 }));
  ok(r.code === 1 && /faltan las partes 2/.test(r.out), 'HU4 una parte que falta: «faltan las partes» y 1', r.out);
  r = correr(parte(join(DIR, 'q1.tar'), { archivos: A, partes: 2 }), parte(join(DIR, 'q2.tar'), { archivos: [A[1]], n: 2, partes: 2 }));
  ok(r.code === 0 && /2\/2 partes/.test(r.out), 'HU5 dos partes de la misma copia: enteras', r.out);
  r = correr(parte(join(DIR, 'x1.tar'), { archivos: A }), parte(join(DIR, 'x2.tar'), { archivos: A, copia: 'c-2', amb: 'Otro' }));
  ok(r.code === 1 && /2 copias distintas/.test(r.out), 'HU6 dos copias mezcladas: lo dice y 1', r.out);
  r = correr(parte(join(DIR, 'dan.tar'), { archivos: A, danar: true }));
  ok(r.code === 1 && /cabecera dañada/.test(r.out), 'HU7 una cabecera dañada: lo dice y 1', r.out);
  r = correr();
  ok(r.code === 2 && /uso:/.test(r.out) && !/todo entero/.test(r.out), 'HU8 sin archivos: dice cómo se usa y sale con 2 (nunca «todo entero»)', r.out);
} finally {
  rmSync(DIR, { recursive: true, force: true });
}
console.log(`\n${n - fallos}/${n} en verde`);
process.exit(fallos ? 1 : 0);
