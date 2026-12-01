#!/usr/bin/env node
// node tools/huellas.mjs <archivo.tar>...: comprueba una copia de «Exportar todo» (D-249) sin la Mesa, p. ej. la del mes en el SSD
// (D-484). Lee cada .tar (ustar) por trozos, su manifiesto.json, y que cada archivo del manifiesto (también datos.json) esté, con
// su tamaño y su SHA-256, y nada más. Después, por cliente: que estén todas sus partes (1…N) y que sean de la misma copia. Solo
// lee; no cambia nada. Sale con 0 si todo está entero y con 1 si no. Node 18+, sin dependencias. Su prueba: tests/huellas.mjs.
import fs from 'node:fs'; import crypto from 'node:crypto';
const TROZO = 8 << 20;
let mal = 0;
if (!process.argv.slice(2).length) { console.log('uso: node tools/huellas.mjs <archivo.tar>… (todas las partes de la copia)'); process.exit(2); }   // sin archivos no hay nada entero
const grupos = new Map();   // «copia|ámbito» → { nombre, partes, vistas: Set, archivos, registros }
for (const f of process.argv.slice(2)) {
  const fd = fs.openSync(f, 'r'), tamF = fs.fstatSync(fd).size, h = Buffer.alloc(512), ent = new Map();
  const leer = (buf, pos) => fs.readSync(fd, buf, 0, buf.length, pos);
  let off = 0;
  while (off + 512 <= tamF) {
    leer(h, off); if (h.every(x => x === 0)) break;
    const txt = (a, z) => h.subarray(a, z).toString('utf8').replace(/\0.*$/s, '');
    const nombre = (txt(345, 500) ? txt(345, 500) + '/' : '') + txt(0, 100), tam = parseInt(txt(124, 136).trim() || '0', 8);
    const suma = parseInt(txt(148, 156).trim(), 8), calc = [...h].reduce((s, x, i) => s + (i >= 148 && i < 156 ? 32 : x), 0);
    if (suma !== calc) { console.log(`  ✗ ${nombre}: cabecera dañada`); mal++; }
    if (off + 512 + tam > tamF) { console.log(`  ✗ ${nombre}: cortado`); mal++; break; }
    ent.set(nombre, { pos: off + 512, tam }); off += 512 + Math.ceil(tam / 512) * 512;
  }
  const huella = e => { const x = crypto.createHash('sha256'), b = Buffer.alloc(TROZO); for (let p = 0; p < e.tam; p += TROZO) { const n = Math.min(TROZO, e.tam - p); leer(b.subarray(0, n), e.pos + p); x.update(b.subarray(0, n)); } return x.digest('hex'); };
  const me = ent.get('manifiesto.json');
  if (!me) { console.log(`${f.split('/').pop()}: ✗ sin manifiesto`); mal++; fs.closeSync(fd); continue; }
  const mb = Buffer.alloc(me.tam); leer(mb, me.pos); const m = JSON.parse(mb.toString('utf8'));
  const lista = m.datos ? [m.datos, ...m.archivos] : m.archivos;
  let ok = 0;
  for (const a of lista) {
    const e = ent.get(a.nombre);
    if (!e) { console.log(`  ✗ falta ${a.nombre}`); mal++; continue; }
    if (e.tam !== a.tam || huella(e) !== a.sha256) { console.log(`  ✗ ${a.nombre}: no coincide`); mal++; } else ok++;
  }
  const sobran = [...ent.keys()].filter(n => n !== 'manifiesto.json' && !lista.some(a => a.nombre === n));
  if (sobran.length) { console.log(`  ✗ sobran ${sobran.join(', ')}`); mal++; }
  fs.closeSync(fd);
  const amb = (m.ambito && m.ambito.nombre) || 'General', k = m.copia + '|' + amb;
  const g = grupos.get(k) || { amb, partes: m.partes, vistas: new Set(), archivos: 0, bytes: 0, registros: 0, total: m.total };
  g.vistas.add(m.parte); g.archivos += m.archivos.length; g.bytes += m.archivos.reduce((s, a) => s + a.tam, 0);
  g.registros += Object.values(m.registros || {}).reduce((x, y) => x + y, 0); grupos.set(k, g);
  console.log(`${f.split('/').pop()}: parte ${m.parte}/${m.partes} de «${amb}», ${ok}/${lista.length} con su huella`);
}
console.log('');
const copias = new Set([...grupos.keys()].map(k => k.split('|')[0]));
if (copias.size > 1) { console.log(`✗ hay archivos de ${copias.size} copias distintas`); mal++; }
for (const g of grupos.values()) {
  const faltan = Array.from({ length: g.partes }, (_, i) => i + 1).filter(n => !g.vistas.has(n));
  if (faltan.length) { console.log(`✗ «${g.amb}»: faltan las partes ${faltan.join(', ')}`); mal++; }
  if (g.total && (g.total.archivos !== g.archivos || g.total.bytes !== g.bytes)) { console.log(`✗ «${g.amb}»: el total no cuadra`); mal++; }
  console.log(`«${g.amb}»: ${g.vistas.size}/${g.partes} partes, ${g.archivos} archivos (${(g.bytes / 1e9).toFixed(2)} GB), ${g.registros} registros`);
}
console.log(mal ? `\n${mal} problemas` : '\ntodo entero');
process.exit(mal ? 1 : 0);
