#!/usr/bin/env node
// node tests/cambios.mjs — prueba del motor de cambios (`mesa/cambios.js`, `window.NubeCambios`, D-1002 a D-1007), sin red ni
// dependencias. Los registros salen de `tests/cambios-vectores.json`: de los 17 almacenes, inventados, tal como los guarda la Mesa
// y como viajan (`NubeNucleo.serializar`), con parejas «antes y después» de guardados de verdad. El azar lleva semilla: da igual.
// CB0 la costura · CB1 los vectores · CB2 miles de cambios al azar · CB3 dos aparatos, cosas distintas · CB4 lo mismo · CB5 lo que
// nunca pregunta · CB6 borrar frente a cambiar · CB7 dos aparatos al azar · CB8 tres aparatos sin turno · CB9 un registro de casi 2 MB
// · CB10 las reglas y los almacenes de la Mesa
// Para probar otro: CAMBIOS_JS=/ruta/a/cambios.js node tests/cambios.mjs · con más vueltas: VUELTAS=10
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

const RUTA = process.env.CAMBIOS_JS ? pathToFileURL(process.env.CAMBIOS_JS) : new URL('../mesa/cambios.js', import.meta.url);
const VUELTAS = Math.max(1, +process.env.VUELTAS || 1), FUENTE = readFileSync(RUTA, 'utf8');
const VEC = JSON.parse(readFileSync(new URL('./cambios-vectores.json', import.meta.url), 'utf8')).almacenes;

// ── el motor, en un contexto sin nada: ni red, ni almacén, ni temporizadores; la hora y el azar del aparato, contados ──
let usos = 0;
class SinHora { constructor() { usos++; } static now() { usos++; return 0; } static parse(t) { return Date.parse(t); } }
const ctx = { Date: SinHora }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext('Math.random = () => { window.__azar = 1; return 0.5; }', ctx);
vm.runInContext(FUENTE, ctx, { filename: 'cambios.js' });
const N = ctx.NubeCambios;

// ── herramientas ──
let bien = 0; const fallos = [];
const corto = (x, n = 260) => { const t = typeof x === 'string' ? x : JSON.stringify(x) || 'nada'; return t.length > n ? t.slice(0, n) + '…' : t; };
function ok(c, que, det) { if (c) bien++; else { fallos.push(que); if (fallos.length <= 25) console.log('  MAL ' + que + (det === undefined ? '' : '\n      ' + corto(det, 900))); } return !!c; }
const canon = x => JSON.stringify(x === undefined ? null : x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v);
const es = (a, b) => canon(a) === canon(b);
const clon = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const helar = x => { if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(helar); } return x; };
const azar = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cual = (l, r) => l[Math.floor(r() * l.length)];
const desorden = (x, r) => Array.isArray(x) ? x.map(e => desorden(e, r)) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => [k, desorden(x[k], r)])) : x;
const viaja = c => JSON.parse(JSON.stringify(c));                 // un cambio es JSON: así llega al otro lado
const de = (base, x, alm) => viaja(N.diferencia(helar(clon(base)), helar(clon(x)), alm));
const pon = (v, cs) => { const q = N.aplicar(helar(clon(v)), helar(viaja(cs))); return { valor: clon(q.valor), choques: clon(q.choques) }; };
const junta = (b, l, r, alm) => { const q = N.fusionar(helar(clon(b)), helar(clon(l)), helar(clon(r)), alm); return { valor: clon(q.valor), choques: clon(q.choques) }; };
const llega = (v, r) => r.reduce((x, p) => x === undefined || x === null ? undefined : typeof p === 'object' ? (Array.isArray(x) ? x.find(e => 'id' in p ? e && e.id === p.id : e === p.v) : undefined) : x[p], v);
const con = (x, fn) => { const y = clon(x); const z = fn(y); return z === undefined ? y : z; };
const registros = Object.entries(VEC).flatMap(([alm, a]) => a.registros.map((v, i) => ({ alm, i, v }))), parejas = Object.entries(VEC).flatMap(([alm, a]) => (a.parejas || []).map(([x, y], i) => ({ alm, i, x, y })));

// un cambio cualquiera en un sitio cualquiera; `manso`, sin lo que la Mesa nunca hace: cambiar el id de algo o que un campo pase a ser otra cosa
let ficha = 0; const nueva = r => 'n' + (++ficha) + Math.floor(r() * 1e6).toString(36);
const ref = x => !!x && typeof x === 'object' && typeof x.__blob === 'string';
const conId = l => Array.isArray(l) && l.length > 0 && l.every(e => e && typeof e === 'object' && !Array.isArray(e) && e.id != null);
function toca(v, r, manso = false) {
  if (v === null || typeof v !== 'object') { const n = manso ? 1 : r(); return n < 0.06 ? null : n < 0.12 ? { id: nueva(r), x: 1 } : n < 0.16 ? [] : typeof v === 'number' ? v + 1 + Math.floor(r() * 9) : typeof v === 'boolean' ? !v : typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? new Date(Date.parse(v) + Math.floor(r() * 9e8) - 3e8).toISOString() : (v || '') + ' ' + nueva(r); }
  if (ref(v)) { v.sha256 = nueva(r).padEnd(64, 'a').replace(/[^0-9a-f]/g, 'b'); return v; }
  const n = r();
  if (Array.isArray(v)) {
    if (manso && !v.length) return v;                              // vacía no dice de qué es
    if (!v.length || n < 0.18) { v.splice(Math.floor(r() * (v.length + 1)), 0, conId(v) ? { id: nueva(r), txt: nueva(r) } : nueva(r)); return v; }
    if (n < 0.32) { v.splice(Math.floor(r() * v.length), 1); return v; }
    if (n < 0.44 && v.length > 1) { const [e] = v.splice(Math.floor(r() * v.length), 1); v.splice(Math.floor(r() * (v.length + 1)), 0, e); return v; }
    const i = Math.floor(r() * v.length); if (manso && (v[i] === null || typeof v[i] !== 'object')) { v[i] = nueva(r); return v; } v[i] = toca(v[i], r, manso); return v;
  }
  const ks = Object.keys(v).filter(k => !manso || !/^(id|sha256|borrado)$/.test(k));
  if (!ks.length || n < 0.1) { v[nueva(r)] = cual([nueva(r), 7, null, false, [], {}, [nueva(r)], { id: nueva(r) }, [{ id: nueva(r), t: 1 }]], r); return v; }
  if (n < 0.18) { delete v[cual(ks, r)]; return v; }
  const k = cual(ks, r); v[k] = /^at$|At$/.test(k) && typeof v[k] !== 'object' ? (typeof v[k] === 'number' ? v[k] + Math.floor(r() * 9e6) : new Date((Date.parse(v[k]) || 1.79e12) + Math.floor(r() * 9e8) - 3e8).toISOString()) : toca(v[k], r, manso); return v;
}

const pruebas = [];
const prueba = (id, que, fn) => pruebas.push([id, que, fn]);

prueba('CB0', 'la costura: puro, congelado y sin tocar lo que le dan', () => {
  ok(N && ['diferencia', 'aplicar', 'fusionar'].every(k => typeof N[k] === 'function') && /^\d+\.\d+$/.test(N.version), 'window.NubeCambios = { version, diferencia, aplicar, fusionar }');
  ok(Object.isFrozen(N), 'NubeCambios está congelado');
  ok(ctx.MESA_CARGA && ctx.MESA_CARGA.cambios === 'ok', 'dice que ha llegado al final (D-115)');
  const codigo = FUENTE.replace(/\/\/.*$/gm, '');
  for (const p of ['document', 'indexedDB', 'localStorage', 'fetch(', 'setTimeout', 'setInterval', 'Date.now', 'new Date', 'Math.random', 'MESA.', 'console']) ok(!codigo.includes(p), 'cambios.js no usa ' + p);
  ok(es(N.diferencia(null, null, 'boards'), []) && es(N.diferencia(undefined, undefined), []), 'nada frente a nada, nada');
  const c = [{ r: ['x'], a: { y: [1] } }, { r: ['l', { id: 'e' }], a: { id: 'e', z: {} }, tras: null, ante: null, m: 1 }, { r: ['n'], de: 1, a: { k: 1 } }], antes = canon(c), v = { n: { k: 2 } }, q = N.aplicar(v, c);
  q.valor.x.y.push(2); q.valor.l[0].z.t = 1; q.choques[0].a.k = 9; q.choques[0].hay.k = 9;
  ok(canon(c) === antes && v.n.k === 2 && q.valor.n.k === 2, 'lo que devuelve no comparte nada con lo que recibe');
  ok(N.aplicar(null, []).valor === null && es(N.aplicar({ a: 1 }, []), { valor: { a: 1 }, choques: [] }), 'aplicar nada');
});

prueba('CB1', 'cada vector y cada guardado de la Mesa: de uno a otro y vuelta', () => {
  for (const { alm, i, v } of registros) {
    ok(es(de(v, v, alm), []), `${alm} ${i}: igual que él mismo, ningún cambio`);
    ok(es(pon(null, de(null, v, alm)), { valor: v, choques: [] }), `${alm} ${i}: crearlo`);
    ok(es(pon(v, de(v, null, alm)), { valor: null, choques: [] }), `${alm} ${i}: borrarlo`);
  }
  for (const { alm, i, x, y } of parejas) for (const [a, b] of [[x, y], [y, x]]) { const c = de(a, b, alm), q = pon(a, c); ok(es(q, { valor: b, choques: [] }), `${alm} pareja ${i}: ida y vuelta`, { c, q }); }
});

prueba('CB2', 'miles de cambios al azar: ida y vuelta, repetir y las claves en otro orden', () => {
  let n = 0;
  for (const [j, { alm, i, v }] of registros.entries()) for (let k = 0; k < 40 * VUELTAS; k++) {
    const r = azar(j * 1000 + k); let x = clon(v); for (let t = 1 + Math.floor(r() * 6); t > 0; t--) x = toca(x, r);
    if (x === null || typeof x !== 'object' || Array.isArray(x)) continue; n++;
    const c = de(v, x, alm), q = pon(v, c);
    if (!ok(es(q, { valor: x, choques: [] }), `${alm} ${i} semilla ${j * 1000 + k}: aplicar(base, diferencia(base, x)) es x`, { c, choques: q.choques })) continue;
    ok(es(pon(q.valor, c), { valor: x, choques: [] }), `${alm} ${i} semilla ${j * 1000 + k}: repetir lo aplicado no cambia nada`, c);
    ok(es(pon(desorden(v, r), de(desorden(v, r), desorden(x, r), alm)), { valor: x, choques: [] }), `${alm} ${i} semilla ${j * 1000 + k}: con las claves en otro orden`);
    ok(es(de(v, desorden(v, r), alm), []), `${alm} ${i} semilla ${j * 1000 + k}: solo otro orden de claves no es un cambio`);
  }
  return n + ' cambios';
});

// ── un mes, una bandeja, una tarea, un cobro: pequeños y a mano, para leerlos ──
const hueco = (id, d, mas) => ({ id, name: 'Foto 1.' + d, type: 'Foto', date: `2027-01-${String(d).padStart(2, '0')}T12:00:00.000+01:00`, photos: ['f' + id], note: '', ...mas });
const MES = { key: 'c-2027-01', client: 'c', month: '2027-01', slots: [hueco('r3', 9, { at: 3000000000003 }), hueco('r2', 6), hueco('r1', 3)], crops: { fr1: { fmt: 'v45', cx: 0.5, cy: 0.5, z: 1 } }, historias: [{ id: 'h1', name: 'Historia 1', date: '2027-01-04T10:00:00Z', photos: [] }], savedAt: '2027-01-01T10:00:00.000Z', editedAt: '2027-01-01T10:00:00.000Z' };
const BAN = { client: 'c', tray: ['f1', 'f2', 'f3'], carpetas: [{ id: 'historias', name: 'Historias', parent: null, files: [] }, { id: 'k1', name: 'Terraza', parent: null, files: ['f4'] }, { id: 'k2', name: 'Cocina', parent: null, files: [] }], at: '2027-01-01T10:00:00.000Z' };
const TAR = { id: 't1', tipo: 'sesion', txt: 'Sesión', cliente: 'c', fecha: '2027-01-12', hora: '10:00', fin: { fecha: '2027-01-12', hora: '12:00' }, subtareas: [{ id: 's1', txt: 'Uno' }], sesion: { apartados: [{ id: 'mat', material: { lista: [{ id: 'm1', nombre: 'Cámara' }, { id: 'm2', nombre: 'Flash' }], hechos: [] } }] }, at: '2027-01-01T10:00:00.000Z' };
const COB = { id: 'co1', cliente: 'c', concepto: 'Enero', base: 500, iva: 21, importe: 605, factura: '', emitida: '2027-01-01', vence: '2027-01-15', cobrada: '', pdf: '', at: '2027-01-01T10:00:00.000Z' };
const S = (B, id) => B.slots.find(s => s.id === id), sella = (o, k, n) => { o[k] = `2027-01-01T1${n}:00:00.000Z`; };
// los dos órdenes; `sin`: lo que la Mesa vuelve a calcular y no se compara
function dos(alm, base, fa, fb, sin) {
  const A = con(base, fa), B = con(base, fb), ca = de(base, A, alm), cb = de(base, B, alm), a1 = pon(base, ca), ab = pon(a1.valor, cb), b1 = pon(base, cb), ba = pon(b1.valor, ca), f = x => sin ? con(x, sin) : x;
  ok(!a1.choques.length && !b1.choques.length, 'el primero nunca choca');
  ok(es(junta(base, B, A, alm).valor, ab.valor), 'fusionar es aplicar encima');
  return { A, B, ab, ba, igual: es(f(ab.valor), f(ba.valor)), fab: junta(base, B, A, alm).choques, fba: junta(base, A, B, alm).choques };
}

prueba('CB3', 'dos aparatos cambian cosas distintas del mismo registro: en los dos órdenes, lo mismo y sin preguntar', () => {
  const casos = [
    ['la nota de una publicación y la fecha de otra', 'boards', MES, b => { S(b, 'r1').note = 'A'; }, b => { S(b, 'r2').date = '2027-01-07T12:00:00.000+01:00'; }, v => S(v, 'r1').note === 'A' && S(v, 'r2').date.startsWith('2027-01-07')],
    ['la nota y las fotos de la misma', 'boards', MES, b => { S(b, 'r1').note = 'A'; }, b => { S(b, 'r1').photos = ['fx']; }, v => S(v, 'r1').note === 'A' && S(v, 'r1').photos[0] === 'fx'],
    ['cada uno añade una publicación', 'boards', MES, b => { b.slots.unshift(hueco('ra', 12)); }, b => { b.slots.unshift(hueco('rb', 14)); }, v => v.slots.length === 5],
    ['cada uno quita una', 'boards', MES, b => { b.slots.shift(); }, b => { b.slots.pop(); }, v => v.slots.length === 1 && v.slots[0].id === 'r2'],
    ['los dos quitan la misma', 'boards', MES, b => { b.slots.pop(); }, b => { b.slots.pop(); }, v => v.slots.length === 2],
    ['el encuadre de dos fotos', 'boards', MES, b => { b.crops.fr2 = { fmt: 'v45', cx: 0.1, cy: 0.5, z: 1 }; }, b => { b.crops.fr3 = { fmt: 'v45', cx: 0.2, cy: 0.5, z: 1 }; }, v => Object.keys(v.crops).length === 3],
    ['el encuadre, sin ninguno de antes', 'boards', con(MES, b => { delete b.crops; }), b => { b.crops = { fr2: { z: 1 } }; }, b => { b.crops = { fr3: { z: 2 } }; }, v => Object.keys(v.crops).length === 2],
    ['cada uno, una historia', 'boards', con(MES, b => { delete b.historias; }), b => { b.historias = [{ id: 'ha', note: 'A' }]; }, b => { b.historias = [{ id: 'hb', note: 'B' }]; }, v => v.historias.length === 2],
    ['cada uno sube fotos a la bandeja', 'bandejas', BAN, b => { b.tray.push('fa1', 'fa2'); }, b => { b.tray.push('fb1'); }, v => v.tray.length === 6],
    ['uno sube fotos y el otro gasta una', 'bandejas', BAN, b => { b.tray.push('fa1'); }, b => { b.tray.splice(1, 1); }, v => v.tray.join() === 'f1,f3,fa1'],
    ['cada uno mete fotos en la misma carpeta', 'bandejas', BAN, b => { b.carpetas[1].files.push('fa'); }, b => { b.carpetas[1].files.push('fb'); }, v => v.carpetas[1].files.length === 3],
    ['uno cambia el nombre de una carpeta y el otro mete una foto', 'bandejas', BAN, b => { b.carpetas[1].name = 'Azotea'; }, b => { b.carpetas[1].files.push('fb'); }, v => v.carpetas[1].name === 'Azotea' && v.carpetas[1].files.length === 2],
    ['la primera foto de un cliente, en los dos', 'bandejas', null, () => ({ client: 'c', tray: ['fa'], carpetas: [], at: '2027-01-01T10:00:00.000Z' }), () => ({ client: 'c', tray: ['fb'], carpetas: [], at: '2027-01-01T11:00:00.000Z' }), v => v.tray.length === 2],
    ['cada uno marca un material de la sesión', 'tareas', TAR, t => { t.sesion.apartados[0].material.hechos.push('m1'); }, t => { t.sesion.apartados[0].material.hechos.push('m2'); }, v => v.sesion.apartados[0].material.hechos.length === 2],
    ['uno marca una subtarea y el otro añade otra', 'tareas', TAR, t => { t.subtareas[0].hecha = true; }, t => { t.subtareas.push({ id: 's2', txt: 'Dos' }); }, v => v.subtareas[0].hecha && v.subtareas.length === 2],
    ['las primeras subtareas, en los dos', 'tareas', con(TAR, t => { delete t.subtareas; }), t => { t.subtareas = [{ id: 'sa', txt: 'A' }]; }, t => { t.subtareas = [{ id: 'sb', txt: 'B' }]; }, v => v.subtareas.length === 2],
    ['el texto y la fecha de una tarea', 'tareas', TAR, t => { t.txt = 'Otra'; }, t => { t.fecha = '2027-01-14'; }, v => v.txt === 'Otra' && v.fecha === '2027-01-14'],
    ['el día de entrega y que ya se entregó', 'tareas', TAR, t => { t.entrega = { fecha: '2027-01-20' }; }, t => { t.entrega = { entregada: '2027-01-18' }; }, v => v.entrega.fecha && v.entrega.entregada],
    ['uno cobra y el otro pone el PDF', 'cobros', COB, c => { c.cobrada = '2027-01-10'; }, c => { c.pdf = 'cf-1'; c.factura = '7'; }, v => v.cobrada && v.pdf && v.factura],
    ['uno quita una lista vacía y el otro la llena', 'boards', con(MES, b => { b.pins = []; }), b => { delete b.pins; }, b => { b.pins = ['r1']; }, v => v.pins && v.pins[0] === 'r1'],
    ['el porqué de un mes y cómo fue, sin nada antes', 'meses', null, () => ({ cliente: 'c', mes: '2027-01', porque: { partes: [] }, at: '2027-01-01T10:00:00.000Z' }), () => ({ cliente: 'c', mes: '2027-01', resumen: { frase: 'x' }, at: '2027-01-01T11:00:00.000Z' }), v => v.porque && v.resumen]
  ];
  for (const [que, alm, base, fa, fb, esta] of casos) { const d = dos(alm, base, fa, fb); ok(d.igual, que + ': igual en los dos órdenes', { ab: d.ab.valor, ba: d.ba.valor }); ok(!d.ab.choques.length && !d.ba.choques.length, que + ': sin choque', d.ab.choques.concat(d.ba.choques)); ok(esta(d.ab.valor), que + ': está lo de los dos', d.ab.valor); }
  return casos.length + ' casos, en los dos órdenes';
});

prueba('CB4', 'dos aparatos cambian lo mismo: un solo choque, con los dos valores, y no se pisa nada', () => {
  const casos = [
    ['la nota', 'boards', MES, b => { S(b, 'r1').note = 'A'; }, b => { S(b, 'r1').note = 'B'; }, v => S(v, 'r1').note],
    ['las fotos de una publicación', 'boards', MES, b => { S(b, 'r1').photos = ['fa']; }, b => { S(b, 'r1').photos = ['fr1', 'fb']; }, v => S(v, 'r1').photos],
    ['el encuadre: uno lo mueve y el otro lo amplía', 'boards', MES, b => { b.crops.fr1.cx = 0.1; }, b => { b.crops.fr1.z = 2; }, v => v.crops.fr1],
    ['el estado', 'boards', MES, b => { S(b, 'r1').estado = { v: 'aprobado' }; }, b => { S(b, 'r1').estado = { v: 'cancelado', motivo: 'x' }; }, v => S(v, 'r1').estado],
    ['el caption: uno elige y el otro escribe', 'boards', con(MES, b => { S(b, 'r1').caption = { text: ['a', 'b', 'c'], pick: null }; }), b => { S(b, 'r1').caption.pick = 1; }, b => { S(b, 'r1').caption.text[2] = 'z'; }, v => S(v, 'r1').caption],
    ['la fecha de una historia', 'boards', MES, b => { b.historias[0].date = '2027-01-05T10:00:00Z'; }, b => { b.historias[0].date = '2027-01-06T10:00:00Z'; }, v => v.historias[0].date],
    ['el orden de las carpetas', 'bandejas', BAN, b => { b.carpetas.reverse(); }, b => { b.carpetas.push(b.carpetas.shift()); }, v => v.carpetas.map(k => k.id)],
    ['el dinero: uno la base y el otro el IVA', 'cobros', COB, c => { c.base = 600; c.importe = 726; }, c => { c.iva = 0; c.importe = 500; }, v => ({ base: v.base, iva: v.iva, importe: v.importe })],
    ['de quién es la tarea: uno, personal, y el otro, de dos clientes', 'tareas', TAR, t => { delete t.cliente; t.personal = true; }, t => { delete t.cliente; t.clientes = ['c', 'd']; }, v => Object.fromEntries(['cliente', 'clientes', 'personal'].filter(k => k in v).map(k => [k, v[k]]))],
    ['cuándo es: uno el día y el otro la hora', 'tareas', TAR, t => { t.fecha = '2027-01-14'; t.fin.fecha = '2027-01-14'; }, t => { t.hora = '16:00'; t.fin.hora = '18:00'; }, v => ({ fecha: v.fecha, hora: v.hora, fin: v.fin })],
    ['el mismo mes, creado en los dos', 'boards', null, () => con(MES, () => {}), () => con(MES, b => { b.slots.pop(); }), v => v]
  ];
  for (const [que, alm, base, fa, fb, lee] of casos) {
    const d = dos(alm, base, fa, fb);
    for (const [r, ch, pri, seg, fch] of [[d.ab, d.ab.choques, d.A, d.B, d.fab], [d.ba, d.ba.choques, d.B, d.A, d.fba]]) {
      ok(ch.length === 1 && fch.length === 1, que + ': un solo choque', ch);
      ok(es(lee(r.valor), lee(pri)), que + ': se queda lo primero que llegó', lee(r.valor));
      const c = ch[0] || {}, suyo = x => c.op === 'grupo' && x ? (Object.keys(x).length === 1 && c.k.length !== 3 || 'photos' in x ? Object.values(x)[0] : x) : x; ok(es(suyo(c.a), lee(seg)) && es(suyo(c.hay), lee(pri)), que + ': el choque lleva los dos valores', c);
      const mia = { ...c }; delete mia.hay; if (c.hay === undefined) delete mia.de; else mia.de = c.hay;   // «me quedo con la mía»
      delete mia.tras; const q = pon(r.valor, [mia]); ok(!q.choques.length && es(lee(q.valor), lee(seg)), que + ': y con él se puede poner lo otro', q.choques);
    }
  }
  return casos.length + ' casos, en los dos órdenes';
});

prueba('CB5', 'lo que cambia solo nunca pregunta: las horas, los nombres numerados, el orden del feed, lo ya hecho en los dos', () => {
  let d = dos('boards', MES, b => { sella(b, 'savedAt', 2); sella(b, 'editedAt', 2); S(b, 'r1').at = 3000000000009; }, b => { sella(b, 'savedAt', 3); sella(b, 'editedAt', 1); S(b, 'r1').at = 3000000000004; });
  ok(d.igual && !d.ab.choques.length && !d.ba.choques.length && d.ab.valor.savedAt.includes('T13') && d.ab.valor.editedAt.includes('T12') && S(d.ab.valor, 'r1').at === 3000000000009, 'de dos horas, la más nueva', d.ab);
  ok(de(MES, con(MES, b => { sella(b, 'savedAt', 2); }), 'boards').every(c => c.f === 'sello'), 'un guardado que solo mueve la hora se reconoce (todo «sello»)');
  // cada uno mete una publicación, renumera y ordena por su cuenta
  const orden = b => { b.slots.sort((x, y) => Date.parse(y.date) - Date.parse(x.date)); [...b.slots].reverse().forEach((s, i) => { s.name = 'Foto ' + (i + 1); }); };
  d = dos('boards', con(MES, orden), b => { b.slots.push(hueco('ra', 1)); S(b, 'r1').date = '2027-01-08T12:00:00.000+01:00'; orden(b); }, b => { b.slots.push(hueco('rb', 5)); S(b, 'r3').date = '2027-01-02T12:00:00.000+01:00'; orden(b); }, orden);
  ok(d.igual && !d.ab.choques.length && !d.ba.choques.length && d.ab.valor.slots.length === 5, 'los nombres y el orden que da la fecha no preguntan, y al recalcularlos sale lo mismo', { ab: d.ab, ba: d.ba });
  d = dos('tareas', TAR, t => { t.hecha = '2027-01-02T10:00:00.000Z'; }, t => { t.hecha = '2027-01-02T11:00:00.000Z'; });
  ok(d.igual && !d.ab.choques.length && !d.ba.choques.length && d.ab.valor.hecha.includes('T11'), 'la misma tarea hecha en los dos', d.ab);
  const ENV = { cliente: 'c', slot: 'r1', caption: 'uno', estado: 'por_aprobar', at: '2027-01-01T10:00:00.000Z' };
  d = dos('enviados', ENV, e => { e.caption = 'dos'; sella(e, 'at', 2); }, e => { e.estado = 'aprobada'; sella(e, 'at', 3); });
  ok(d.igual && !d.ab.choques.length && !d.ba.choques.length && d.ab.valor.caption === 'uno' && d.ab.valor.estado === 'aprobada', 'lo enviado: el último envío, entero', d.ab.valor);
  // quitar una publicación que el otro solo ha renumerado no pregunta; y si allí la han tocado de verdad, sí
  d = dos('boards', MES, b => { b.slots.splice(1, 1); }, b => { S(b, 'r2').name = 'Foto 9'; S(b, 'r2').at = 3000000000010; });
  ok(!d.ab.choques.length && !d.ba.choques.length && d.igual && d.ab.valor.slots.length === 2, 'quitar una que solo se ha renumerado', d);
  // el mismo archivo, con su copia de trabajo ya arriba
  const R = { __blob: 'pendiente', sha256: 'a'.repeat(64), tam: 9, tipo: 'image/jpeg' }, F = { name: 'x.jpg', w: 1, blob: R };
  d = dos('files', F, f => { f.blob.ruta = 'u/x'; }, f => { f.blob.trabajo = { sha256: 'b'.repeat(64), w: 3 }; });
  ok(d.igual && !d.ab.choques.length && d.ab.valor.blob.ruta && d.ab.valor.blob.trabajo, 'el mismo archivo con algo más dicho de él', d.ab);
  d = dos('files', F, f => { f.blob = { ...R, sha256: 'c'.repeat(64) }; }, f => { f.blob = { ...R, sha256: 'd'.repeat(64) }; });
  ok(d.ab.choques.length === 1 && d.ba.choques.length === 1, 'dos archivos distintos en el mismo sitio, sí pregunta', d.ab);
});

prueba('CB6', 'borrar en uno y cambiar en otro: siempre pregunta, en los dos órdenes, y no se pierde ni lo uno ni lo otro', () => {
  const casos = [
    ['una publicación', 'boards', MES, b => { b.slots.pop(); }, b => { S(b, 'r1').note = 'B'; S(b, 'r1').photos = ['fb']; S(b, 'r1').at = 3000000000011; }, v => S(v, 'r1')],
    ['una carpeta donde el otro mete una foto', 'bandejas', BAN, b => { b.carpetas.splice(1, 1); }, b => { b.carpetas[1].files.push('fb'); }, v => v.carpetas.find(k => k.id === 'k1')],
    ['el registro entero', 'tareas', TAR, () => null, t => { t.txt = 'B'; t.detalles = 'más'; }, v => v],
    ['el registro entero, por su lápida', 'cobros', COB, () => ({ id: 'co1', cliente: 'c', borrado: true, at: '2027-01-01T12:00:00.000Z' }), c => { c.cobrada = '2027-01-10'; c.concepto = 'Otro'; c.nuevo = 1; }, v => v],
    ['una bandeja que se borra entera', 'bandejas', BAN, () => null, b => { b.tray.push('fb'); }, v => v]
  ];
  for (const [que, alm, base, fa, fb, lee] of casos) {
    const d = dos(alm, base, fa, fb), A = lee(d.A || { slots: [], carpetas: [] }) ?? null, B = lee(d.B);
    ok(d.ab.choques.length >= 1 && d.ba.choques.length === 1, que + ': hay choque en los dos órdenes', { ab: d.ab.choques, ba: d.ba.choques });
    ok(es(d.ab.valor, d.A) , que + ': borrado antes, sigue borrado', d.ab.valor); ok(es(d.ba.valor, d.B), que + ': cambiado antes, sigue como estaba', d.ba.valor);
    ok(d.fab.length === 1 && 'falta' in d.fab[0] && es(d.fab[0].a, d.A === null || !lee(d.A) || d.A.borrado ? B : null), que + ': fusionar lo da en un solo choque, con lo de aquí entero', d.fab);
    ok(d.fba.length === 1 && es(d.fba[0].hay, B) && es(d.fba[0].a ?? null, d.A && d.A.borrado ? d.A : null), que + ': y al revés, con lo que hay', d.fba);
  }
  // al azar, en los 17 almacenes: uno borra el registro (del todo o con su lápida) y el otro lo cambia; un solo choque, con lo de aquí entero, y «la mía» lo devuelve
  let azares = 0; for (const [j, { alm, i, v }] of registros.entries()) for (let k = 0; !v.borrado && alm !== 'enviados' && k < 12 * VUELTAS; k++) {
    const r = azar(j * 131 + k), A = k % 2 ? null : { id: v.id || 'x', borrado: true, at: '2027-02-01T10:00:00.000Z' }; let B = clon(v); for (let t = 1 + Math.floor(r() * 3); t > 0; t--) B = toca(B, r, true);
    const f = junta(v, B, A, alm); if (!f.choques.length) { ok(!de(v, B, alm).some(c => !c.f && c.op !== 'hay' && !es(c.a, c.de)) || es(de(v, B, alm).filter(c => c.op !== 'grupo' && !c.f && c.op !== 'hay' && typeof (c.a ?? c.de) !== 'object'), []), `${alm} ${i} ${k}: borrado allí y cambiado aquí, sin preguntar`, de(v, B, alm)); continue; }
    azares++; const q = pon(f.valor, N.insistir(f.choques[0])); ok(f.choques.length === 1 && es(f.choques[0].a, B) && !q.choques.length && es(q.valor, B), `${alm} ${i} ${k}: borrado allí y cambiado aquí`, { f: f.choques, q: q.choques });
  }
  ok(azares > 200, 'el azar llega a borrar y cambiar', azares);
  // los dos lo borran
  let d = dos('cobros', COB, () => ({ id: 'co1', cliente: 'c', borrado: true, at: '2027-01-01T12:00:00.000Z' }), () => ({ id: 'co1', cliente: 'c', borrado: true, at: '2027-01-01T13:00:00.000Z' }));
  ok(!d.ab.choques.length && !d.ba.choques.length, 'borrado en los dos, no pregunta', d.ab.choques);
  // un plano que pasa de una pestaña a otra mientras el otro lo cambia: no acaba en las dos
  const P = { id: 't2', tipo: 'sesion', sesion: { apartados: [{ id: 'pl', pestanas: [{ id: 'p1', items: [{ id: 'i1', texto: 'x' }, { id: 'i2', texto: 'y' }] }, { id: 'p2', items: [] }] }] } }, pes = v => v.sesion.apartados[0].pestanas;
  d = dos('tareas', P, t => { const q = pes(t); q[1].items.push(q[0].items.shift()); }, t => { pes(t)[0].items[0].texto = 'B'; });
  for (const r of [d.ab, d.ba]) ok(r.choques.length >= 1 && pes(r.valor).flatMap(q => q.items).filter(i => i.id === 'i1').length === 1, 'movido en uno y cambiado en otro: una sola vez, y pregunta', r);
  d = dos('tareas', P, t => { const q = pes(t); q[1].items.push(q[0].items.shift()); }, t => { pes(t)[0].items.shift(); });
  ok(pes(d.ab.valor)[1].items.length === 1 && d.ba.choques.length === 1 && pes(d.ba.valor).flatMap(q => q.items).length === 1, 'movido en uno y quitado en otro: movido antes, se queda; quitado antes, no vuelve solo y pregunta', [d.ab, d.ba]);
  const P3 = con(P, t => { pes(t).push({ id: 'p3', items: [] }); }); d = dos('tareas', P3, t => { const q = pes(t); q[1].items.push(q[0].items.shift()); }, t => { const q = pes(t); q[2].items.push(q[0].items.shift()); });
  for (const r of [d.ab, d.ba]) ok(r.choques.length === 1 && pes(r.valor).flatMap(q => q.items).filter(i => i.id === 'i1').length === 1, 'movido a dos sitios distintos: en uno solo, y pregunta', r);
  return casos.length + 4 + ' casos';
});

prueba('CB7', 'dos aparatos al azar: lo del primero queda intacto, lo del segundo entra o se dice', () => {
  let n = 0, choca = 0, mismoOrden = 0, sinChoque = 0;
  const llenar = x => Array.isArray(x) ? x.map(llenar) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, llenar(v)]).filter(([, v]) => !(v && typeof v === 'object' && !Object.keys(v).length))) : x;
  const silencio = c => c.f || c.op === 'hay' || (!c.op && es(llenar([c.de ?? []]), llenar([c.a ?? []]))), lista = c => c.op === 'orden' || 'tras' in c;
  for (const [j, { alm, i, v }] of registros.entries()) for (let k = 0; !v.borrado && k < 30 * VUELTAS; k++) {   // una lápida no se cambia
    const sem = j * 7919 + k, r = azar(sem), mueve = () => { let x = clon(v); for (let t = 1 + Math.floor(r() * 4); t > 0; t--) x = toca(x, r, true); if (alm === 'enviados' && !es(x, v)) x.at = new Date(1.79e12 + Math.floor(r() * 9e9)).toISOString(); return x; };
    const A = mueve(), B = mueve(); if ([A, B].some(x => x === null || typeof x !== 'object' || Array.isArray(x))) continue; n++;
    const ca = de(v, A, alm), cb = de(v, B, alm), a1 = pon(v, ca).valor, ab = pon(a1, cb), ba = pon(pon(v, cb).valor, ca), que = `${alm} ${i} semilla ${sem}`;
    // lo de A, intacto: volver a pasarlo encima del resultado ni choca ni cambia nada (salvo lo que nunca pregunta)
    const otra = pon(ab.valor, ca.filter(c => !silencio(c))); ok(!otra.choques.length && es(otra.valor, ab.valor), que + ': lo del primero queda intacto', { ca, cb, ch: otra.choques });
    // lo de B, dentro o en un choque: volver a pasar lo que no chocó tampoco cambia nada
    const fuera = new Set(ab.choques.map(c => canon([c.r, c.op || '', c.k || '']))), otraB = pon(ab.valor, cb.filter(c => !silencio(c) && !fuera.has(canon([c.r, c.op || '', c.k || '']))));
    ok(!otraB.choques.length && es(otraB.valor, ab.valor), que + ': lo del segundo está o se dice', { cb, ch: ab.choques, otra: otraB.choques });
    ok(!!ab.choques.length === !!ba.choques.length, que + ': pregunta en los dos órdenes o en ninguno', { ca, cb, ab: ab.choques, ba: ba.choques });
    // lo que chocó sale en `fusionar`, sin callarse ninguno, y «me quedo la mía» lo pone, uno a uno, sin volver a chocar
    const f = junta(v, B, a1, alm), ruta = c => c.r.map(canon), cubre = (o, c) => ruta(o).every((x, z) => x === ruta(c)[z]);
    ok(ab.choques.every(c => f.choques.some(o => cubre(o, c))) && es(f.valor, ab.valor), que + ': fusionar calla un choque', { ab: ab.choques, f: f.choques });
    let y = f.valor; for (const o of f.choques) {
      const q = pon(y, N.insistir(o)); y = q.valor; const mio = llega(y, o.r);
      const bien = o.op === 'grupo' ? o.k.every(z => es(mio && mio[z], o.a[z])) : o.op === 'orden' ? es((mio || []).map(e => (e && e.id) || e).filter(e => o.a.includes(e)), o.a.filter(e => (mio || []).some(z => ((z && z.id) || z) === e))) : es(mio, o.a);
      ok(!q.choques.length && bien, que + ': «me quedo la mía» no la pone', { o, con: N.insistir(o), ch: q.choques });
    }
    if (ab.choques.length) { choca++; continue; } sinChoque++;
    const callados = ca.some(c => c.f === 'sola') && cb.some(c => c.f === 'sola'), igual = es(ab.valor, ba.valor); if (igual) mismoOrden++;
    if (!callados && !(ca.some(lista) && cb.some(lista))) ok(igual, que + ': sin choque, lo mismo en los dos órdenes', { ca, cb });
  }
  return `${n} parejas · ${choca} preguntan · ${mismoOrden} de ${sinChoque} sin choque, iguales en los dos órdenes`;
});

prueba('CB11', 'lo que encontró la revisión en frío: nada escondido, nada a medias, y «me quedo la mía» siempre entra', () => {
  // dos cosas borradas a la vez, las dos cambiadas aquí: dos preguntas
  const T = { id: 't3', txt: 'x', sesion: { apartados: [{ id: 'o', texto: 'a' }] }, subtareas: [{ id: 's1', txt: 'y' }] };
  let d = dos('tareas', T, t => { delete t.sesion; delete t.subtareas; }, t => { t.sesion.apartados[0].texto = 'B'; t.subtareas[0].hecha = true; });
  ok(d.fab.length === 2 && d.fab.some(c => c.a.apartados && c.a.apartados[0].texto === 'B') && d.fab.some(c => Array.isArray(c.a) ? c.a[0].hecha : c.a.hecha), 'dos cosas borradas a la vez salen las dos', d.fab);
  // una carpeta dentro de otra que se borra: vuelve a la raíz, a la vista, y en los dos órdenes igual
  const casa = v => v.carpetas.filter(c => c.parent !== null && !v.carpetas.some(x => x.id === c.parent)).length;
  d = dos('bandejas', BAN, b => { b.carpetas.splice(1, 1); }, b => { b.carpetas.push({ id: 'kS', name: 'Noche', parent: 'k1', files: ['f1'] }); });
  for (const q of [d.ab, d.ba]) ok(!q.choques.length && !casa(q.valor) && q.valor.carpetas.some(c => c.id === 'kS' && c.parent === null && c.files[0] === 'f1'), 'una carpeta nueva dentro de una borrada, a la raíz', q);
  d = dos('bandejas', BAN, b => { b.carpetas.splice(1, 1); }, b => { b.carpetas[2].parent = 'k1'; });
  for (const q of [d.ab, d.ba]) ok(!casa(q.valor) && q.valor.carpetas.some(c => c.id === 'k2' && c.parent === null), 'una carpeta metida en una borrada, a la raíz', q);
  // A en B y B en A: ni un círculo ni en silencio
  const gira = v => v.carpetas.some(c => { let e = c, n = 0; while (e && n < 9) { e = v.carpetas.find(x => x.id === e.parent); n++; } return n >= 9; });
  d = dos('bandejas', BAN, b => { b.carpetas[1].parent = 'k2'; }, b => { b.carpetas[2].parent = 'k1'; });
  for (const q of [d.ab, d.ba]) {
    ok(q.choques.length === 1 && !gira(q.valor), 'una carpeta dentro de la otra y al revés: pregunta y no hay círculo', q);
    const m = pon(q.valor, N.insistir(q.choques[0])); ok(!m.choques.length && !gira(m.valor) && !casa(m.valor) && es(m.valor.carpetas.find(c => c.id === q.choques[0].r[1].id).parent, q.choques[0].a), 'y «la mía» la mete, sacando la otra', m);
  }
  const gira2 = con(BAN, b => { b.carpetas[2].parent = 'k1'; }), dado = con(gira2, b => { b.carpetas[2].parent = null; b.carpetas[1].parent = 'k2'; });
  ok(es(pon(gira2, de(gira2, dado, 'bandejas')), { valor: dado, choques: [] }), 'darles la vuelta en un solo aparato no pregunta');
  // carpetas al azar, como las mueve la Mesa: nunca una huérfana ni un círculo, en ningún orden, y «la mía» tampoco los hace
  const CAR = { client: 'c', tray: [], carpetas: [1, 2, 3, 4, 5].map(n => ({ id: 'c' + n, name: 'C' + n, parent: n > 3 ? 'c' + (n - 3) : null, files: [] })) };
  const baja = (l, id) => { const x = new Set([id]); for (let n = -1; n !== x.size;) { n = x.size; for (const c of l) if (x.has(c.parent)) x.add(c.id); } return x; };
  const juega = r => b => { for (let n = 1 + Math.floor(r() * 3); n > 0; n--) { const l = b.carpetas, c = l.length && cual(l, r); if (!c || r() < 0.2) l.push({ id: nueva(r), name: 'N', parent: c ? c.id : null, files: [] }); else if (r() < 0.3) { const x = baja(l, c.id); b.carpetas = l.filter(e => !x.has(e.id)); } else { const x = baja(l, c.id), d = cual([null, ...l.filter(e => !x.has(e.id)).map(e => e.id)], r); c.parent = d; } } };
  // borradas las dos aquí mientras allí una pasa dentro de la otra: el choque enseña lo que ha quedado, y «la mía» entra a la primera
  d = dos('bandejas', BAN, b => { b.carpetas[2].parent = 'k1'; }, b => { b.carpetas.splice(1, 2); });
  ok(d.fab.length === 1 && d.fab[0].hay.parent === null && !pon(d.ab.valor, N.insistir(d.fab[0])).choques.length, 'lo que hay, tal como ha quedado', d.fab);
  // un círculo que pasa por una carpeta nueva también pregunta; y si la otra ya no está, «la mía» calla y entra
  d = dos('bandejas', BAN, b => { b.carpetas[2].parent = 'k1'; }, b => { b.carpetas.push({ id: 'kN', name: 'N', parent: 'k2', files: [] }); b.carpetas[1].parent = 'kN'; });
  ok(d.ab.choques.length === 1 && d.ab.choques[0].otra && !gira(d.ab.valor), 'un círculo por una carpeta nueva pregunta', d.ab);
  { const sin = con(d.ab.valor, b => { const o = d.ab.choques[0].otra.r[1].id; b.carpetas = b.carpetas.filter(c => c.id !== o); b.carpetas.forEach(c => { if (c.parent === o) c.parent = null; }); }), q = pon(sin, N.insistir(d.ab.choques[0])); ok(!q.choques.length && !gira(q.valor) && !casa(q.valor), 'y si la otra ya no está, entra sin más', q); }
  let giros = 0; for (let k = 0; k < 1500 * VUELTAS; k++) {
    const r = azar(77000 + k); d = dos('bandejas', CAR, juega(r), juega(r)); if (d.ab.choques.some(c => c.otra)) giros++;
    ok(![d.ab, d.ba].some(q => casa(q.valor) || gira(q.valor)), 'carpetas al azar ' + k + ': ni huérfanas ni círculos', [d.A, d.B, d.ab, d.ba]);
    let z = d.ab.valor; for (const c of d.fab) z = pon(z, N.insistir(c)).valor; ok(!casa(z) && !gira(z), 'carpetas al azar ' + k + ': «la mía» tampoco', { A: d.A, B: d.B, f: d.fab, z });
  }
  ok(giros > 5, 'el azar llega a hacer círculos', giros);
  // el día de una historia y el de su publicación, juntos: `alinearH` hace la cuenta con los dos
  const H = con(MES, b => { Object.assign(b.historias[0], { slotId: 'r1', date: '2027-01-03T12:00:00.000+01:00', postDate: '2027-01-03T12:00:00.000+01:00' }); }), va = n => b => { const f = `2027-01-${n}T12:00:00.000+01:00`; S(b, 'r1').date = f; Object.assign(b.historias[0], { date: f, postDate: f }); };
  d = dos('boards', H, va('05'), va('10'));
  for (const q of [d.ab, d.ba]) ok(q.valor.historias[0].date === q.valor.historias[0].postDate && S(q.valor, 'r1').date === q.valor.historias[0].postDate && q.choques.length === 2, 'la historia y su publicación, en el mismo día las dos', q);
  // la espera de un cliente: lo enviado de uno y lo recordado del otro se suman; si cambió la espera, lo de la vieja no vuelve
  const E = con(MES, b => { S(b, 'r1').esperaCliente = { v: 'aprobar', desde: '2027-01-01T08:00:00.000Z' }; }), h = n => `2027-01-02T0${n}:00:00.000Z`, esp = v => S(v, 'r1').esperaCliente;
  d = dos('boards', E, b => { esp(b).recordado = h(1); }, b => { esp(b).enviada = h(2); });
  for (const q of [d.ab, d.ba]) ok(!q.choques.length && esp(q.valor).recordado === h(1) && esp(q.valor).enviada === h(2), 'recordado en uno y enviada en el otro: los dos', q);
  d = dos('boards', E, b => { S(b, 'r1').esperaCliente = { v: 'cambios', desde: h(3) }; }, b => { esp(b).recordado = h(1); });
  for (const q of [d.ab, d.ba]) ok(!q.choques.length && es(esp(q.valor), { v: 'cambios', desde: h(3) }), 'lo recordado de una espera que ya pasó no vale para la nueva', q);
  d = dos('boards', MES, b => { S(b, 'r1').esperaCliente = { v: 'aprobar', desde: h(1), enviada: h(2) }; }, b => { S(b, 'r1').esperaCliente = { v: 'aprobar', desde: h(1), recordado: h(3) }; });
  for (const q of [d.ab, d.ba]) ok(!q.choques.length && esp(q.valor).enviada === h(2) && esp(q.valor).recordado === h(3), 'la misma espera, nacida en los dos', q);
  d = dos('boards', MES, b => { S(b, 'r1').esperaCliente = { v: 'aprobar', desde: h(1), enviada: h(4), recordado: h(5) }; }, b => { S(b, 'r1').esperaCliente = { v: 'aprobar', desde: h(2), enviada: h(3), recordado: h(6) }; });
  for (const q of [d.ab, d.ba]) ok(!q.choques.length && es(esp(q.valor), { v: 'aprobar', desde: h(1), enviada: h(3), recordado: h(6) }), 'desde y enviada, los primeros; recordado, el último', q);
  d = dos('boards', E, b => { S(b, 'r1').esperaCliente = { v: 'cambios', desde: h(3) }; }, b => { S(b, 'r1').esperaCliente = { v: 'fotos', desde: h(4) }; });
  ok(esp(d.ab.valor).v === 'cambios' && esp(d.ba.valor).v === 'fotos', 'dos esperas distintas: se queda la del primero, como su estado', [d.ab, d.ba]);
  ok(es(pon(null, de(null, {}, 'meses')), { valor: {}, choques: [] }), 'un mes vacío, vacío');
  // las fotos de una publicación y sus diapositivas: o las de uno o las del otro, y las dos enteras en la pregunta
  const comp = t => ({ bg: '#fff', velo: null, els: [{ id: 'e1', t: 'texto', txt: t }] }), L = con(MES, b => { Object.assign(S(b, 'r1'), { photos: ['k1', 'f2'], libre: { v: 1, slides: { k1: comp('de antes') } } }); });
  d = dos('boards', L, b => { S(b, 'r1').photos.push('f3'); }, b => { S(b, 'r1').photos[0] = 'k2'; S(b, 'r1').libre.slides = { k2: comp('retocada') }; });
  for (const q of [d.ab, d.ba]) { const s = S(q.valor, 'r1'), c = q.choques[0]; ok(q.choques.length === 1 && Object.keys(s.libre.slides).every(z => s.photos.includes(z)) && [c.a, c.hay].every(z => Object.keys(z.libre.slides).every(y => z.photos.includes(y))), 'cada diapositiva con su foto, en lo que queda y en lo que se pregunta', q); }
  d = dos('boards', L, b => { S(b, 'r1').photos.push('f3'); }, b => { S(b, 'r1').note = 'B'; S(b, 'r1').fmt = 'v45'; });
  for (const q of [d.ab, d.ba]) ok(!q.choques.length && S(q.valor, 'r1').photos.length === 3 && S(q.valor, 'r1').note === 'B', 'una foto en uno y la nota en el otro: sin preguntar', q);
  // lo que sale de un diseño no pregunta, pero nunca se queda con la foto de otro
  const Z = con(MES, b => { S(b, 'r1').design = { kit: 'u', slides: [{ t: 'a' }], out: ['o1'], sig: 's1', at: 1 }; });
  d = dos('boards', Z, b => { S(b, 'r1').design.slides[0].t = 'A'; S(b, 'r1').design.out = ['oA']; S(b, 'r1').photos = ['oA']; }, b => { S(b, 'r1').design.sig = 's2'; S(b, 'r1').design.out = ['oB']; });
  for (const q of [d.ab, d.ba]) { const s = S(q.valor, 'r1'); ok(!q.choques.length && s.design.slides[0].t === 'A' && s.photos[0] === 'oA' && s.design.out[0] === 'oA', 'el diseño de uno, con lo que salió de él', q); }
  // cancelada a mano en uno y por su publicación en el otro: no revive sola
  const X = con(MES, b => { b.historias[0].slotId = 'r1'; }); d = dos('boards', X, b => { b.historias[0].cancelada = true; }, b => { b.historias[0].cancelada = true; b.historias[0].porPost = true; });
  for (const q of [d.ab, d.ba]) ok(q.choques.length === 1, 'cancelada por dos motivos: pregunta', q);
  // el estado de un cliente y su motivo
  d = dos('clients', { id: 'c1', name: 'C' }, c => { Object.assign(c, { estado: 'pausa', estadoAt: h(1) }); }, c => { Object.assign(c, { estado: 'cancelado', motivo: 'Cerró', estadoAt: h(2) }); });
  for (const q of [d.ab, d.ba]) ok(q.choques.length === 1 && (q.valor.estado === 'cancelado') === ('motivo' in q.valor), 'el motivo, con su estado', q);
  // «me quedo la mía», caso a caso
  const mia = (alm, base, fa, fb, lee) => { const A = con(base, fa), B = con(base, fb), f = junta(base, B, A, alm); let y = f.valor; for (const c of f.choques) { const q = pon(y, N.insistir(c)); ok(!q.choques.length, 'la mía vuelve a chocar', { c, q: q.choques }); y = q.valor; } ok(f.choques.length > 0 && es(lee(y), lee(B)), 'la mía no queda', { y: lee(y), B: lee(B) }); return y; };
  let y = mia('boards', MES, b => { b.slots.pop(); }, b => { S(b, 'r1').note = 'B'; }, v => S(v, 'r1')); ok(y.slots.length === 3 && y.slots[2].id === 'r1', 'y vuelve a su sitio', y.slots.map(s => s.id));
  mia('bandejas', BAN, b => { b.carpetas.splice(1, 1); }, b => { b.carpetas[1].files.push('fb'); }, v => v.carpetas.find(c => c.id === 'k1'));
  mia('boards', MES, b => { b.slots.push(hueco('rn', 8, { note: 'A' })); }, b => { b.slots.push(hueco('rn', 8, { note: 'B' })); }, v => S(v, 'rn'));
  mia('boards', MES, b => { S(b, 'r1').note = 'A'; }, b => { b.slots.pop(); }, v => v.slots.length);
  mia('cobros', COB, () => ({ id: 'co1', cliente: 'c', borrado: true, at: h(1) }), c => { c.concepto = 'B'; }, v => v.concepto);
  mia('tareas', T, t => { delete t.sesion; delete t.subtareas; }, t => { t.sesion.apartados[0].texto = 'B'; t.subtareas[0].hecha = true; }, v => [v.sesion, v.subtareas]);
  { const A = con(MES, b => { S(b, 'r1').note = 'A'; }), f = junta(MES, con(MES, b => { S(b, 'r1').note = 'B'; }), A, 'boards'), despues = con(f.valor, b => { S(b, 'r1').note = 'C'; }), q = pon(despues, N.insistir(f.choques[0])); ok(q.choques.length === 1 && q.choques[0].hay === 'C' && S(q.valor, 'r1').note === 'C', 'si vuelve a cambiar mientras contesta, pregunta otra vez', q); }
  // lo que se recibe es de quien lo recibe: tocarlo no cambia el motor
  const c1 = N.diferencia(MES, con(MES, b => { b.slots.pop(); }), 'boards'), antes = canon(c1); for (const c of c1) if (c.x) c.x.push('note'); ok(canon(de(MES, con(MES, b => { b.slots.pop(); }), 'boards')) === antes, 'las listas del motor no salen fuera');
});

// ── tres aparatos y un servidor, sin turno (el protocolo, en `.claude/rediseno/varios-aparatos/notas/lote-2.md`) ──
// El servidor aplica cada lote en el orden en que llega y contesta con lo que tiene; un lote lleva su número: repetido, la misma respuesta
class Servidor {
  constructor(v) { this.valor = clon(v); this.version = 1; this.lotes = new Map(); this.repetidos = 0; }
  manda(l) {
    if (l && this.lotes.has(l.id)) this.repetidos++;
    else if (l) { const q = pon(this.valor, l.cambios); if (!es(q.valor, this.valor)) { this.valor = q.valor; this.version++; } this.lotes.set(l.id, q.choques); }
    return viaja({ version: this.version, valor: this.valor, choques: l ? this.lotes.get(l.id) : [] });
  }
}
// El aparato guarda lo último que bajó (`base`), lo suyo (`valor`) y el lote en camino, que no cambia hasta que le contestan
class Aparato {
  constructor(n, v, alm) { Object.assign(this, { n, alm, base: clon(v), valor: clon(v), camino: null, num: 0, choques: [], red: true }); }
  cambia(f) { const q = f(clon(this.valor)); if (q && typeof q === 'object' && !Array.isArray(q)) this.valor = q; }
  sinc(S, pierde) {                                                    // pierde: 0 nada · 1 no sale · 2 sale y se pierde la respuesta
    if (!this.red) return false;
    if (!this.camino) { const c = de(this.base, this.valor, this.alm); if (c.length) this.camino = { id: this.n + '-' + (++this.num), cambios: c, foto: clon(this.valor) }; }
    if (pierde === 1) return false;
    const r = S.manda(this.camino && viaja({ id: this.camino.id, cambios: this.camino.cambios })); if (pierde === 2) return false;
    const vio = this.camino ? this.camino.foto : this.base;
    this.choques.push(...r.choques);
    const q = junta(vio, this.valor, r.valor, this.alm);               // lo escrito mientras tanto, encima de lo que llega
    this.choques.push(...q.choques); this.valor = q.valor; this.base = r.valor; this.camino = null; return true;
  }
  get limpio() { return !this.camino && es(this.base, this.valor); }
}

prueba('CB8', 'tres aparatos sin turno, uno un buen rato sin red, con envíos y respuestas perdidos: acaban iguales y nada se pierde en silencio', () => {
  // 1. cada texto que se escribe lleva su ficha: al final está, o en un choque, o alguien que la tenía delante la cambió
  let choques = 0, repetidos = 0, partidas = 0;
  for (let sem = 1; sem <= 150 * VUELTAS; sem++) {
    const r = azar(sem * 31), S0 = new Servidor(MES), ap = ['A', 'B', 'C'].map(n => new Aparato(n, MES, 'boards')), escritas = new Map(), cambiadas = new Set(); partidas++;
    const escribe = (a, f) => { const t = '«' + a.n + nueva(r) + '»', antes = canon(a.valor); a.cambia(v => f(v, t) || v); if (canon(a.valor).includes(t)) escritas.set(t, a.n); for (const x of antes.match(/«[^»]+»/g) || []) if (!canon(a.valor).includes(x)) cambiadas.add(x); };
    const gestos = [
      (v, t) => { const s = cual(v.slots, r); if (s) s.note = t; }, (v, t) => { const s = cual(v.slots, r); if (s) s.photos = r() < 0.5 ? [...s.photos, t] : [t]; },
      (v, t) => { v.slots.splice(Math.floor(r() * (v.slots.length + 1)), 0, hueco('n' + nueva(r), 1 + Math.floor(r() * 28), { note: t })); }, (v) => { if (v.slots.length > 1) v.slots.splice(Math.floor(r() * v.slots.length), 1); },
      (v, t) => { const s = cual(v.slots, r); if (s) s.caption = { text: [t, 'b', 'c'], pick: null, at: new Date(1.8e12 + sem).toISOString() }; }, (v, t) => { (v.crops = v.crops || {})['f' + Math.floor(r() * 4)] = { z: t }; },
      (v, t) => { (v.historias = v.historias || []).push({ id: 'h' + nueva(r), note: t, photos: [] }); }, (v, t) => { const h = cual(v.historias || [], r); if (h) h.note = t; }
    ];
    for (let paso = 0; paso < 60; paso++) {
      if (paso === 10) ap[2].red = false; if (paso === 45) ap[2].red = true;
      const a = cual(ap, r); if (r() < 0.55) escribe(a, cual(gestos, r)); else a.sinc(S0, r() < 0.15 ? 1 : r() < 0.3 ? 2 : 0);
    }
    for (let v = 0; v < 12 && !(ap.every(a => a.limpio) && ap.every(a => es(a.valor, S0.valor))); v++) ap.forEach(a => a.sinc(S0, 0));
    ok(ap.every(a => es(a.valor, S0.valor)), `partida ${sem}: los tres y el servidor, iguales`);
    const dichos = canon(ap.map(a => a.choques)), fin = canon(S0.valor); choques += ap.reduce((n, a) => n + a.choques.length, 0); repetidos += S0.repetidos;
    for (const [t, n] of escritas) if (!fin.includes(t) && !dichos.includes(t) && !cambiadas.has(t)) ok(false, `partida ${sem}: lo escrito en ${n} se ha perdido sin decirlo`, t);
    ok(new Set(S0.valor.slots.map(s => s.id)).size === S0.valor.slots.length, `partida ${sem}: ninguna publicación dos veces`);
  }
  ok(choques > 0 && repetidos > 0, 'hubo choques y envíos repetidos (si no, esto no prueba nada)', { choques, repetidos });
  // 2. y con cualquier registro de cualquier almacén: acaban iguales
  let otras = 0;
  for (const [j, { alm, i, v }] of registros.entries()) for (let k = 0; k < 3 * VUELTAS; k++) {
    const r = azar(j * 131 + k + 5), S0 = new Servidor(v), ap = ['A', 'B', 'C'].map(n => new Aparato(n, v, alm)); otras++;
    for (let paso = 0; paso < 24; paso++) { if (paso === 4) ap[2].red = false; if (paso === 18) ap[2].red = true; const a = cual(ap, r); if (r() < 0.5) a.cambia(x => toca(x, r)); else a.sinc(S0, r() < 0.15 ? 1 : r() < 0.3 ? 2 : 0); }
    for (let q = 0; q < 12 && !ap.every(a => a.limpio && es(a.valor, S0.valor)); q++) ap.forEach(a => a.sinc(S0, 0));
    ok(ap.every(a => a.limpio && es(a.valor, S0.valor)), `${alm} ${i} partida ${k}: los tres y el servidor, iguales`, { S: S0.valor, A: ap.map(a => de(S0.valor, a.valor, alm)) });
  }
  // 3. por qué el lote lleva su número: sin él, un envío repetido deshace lo que otro hizo después
  const S1 = new Servidor(MES), ida = de(MES, con(MES, b => { S(b, 'r1').note = 'A'; }), 'boards'), vuelta = de(con(MES, b => { S(b, 'r1').note = 'A'; }), MES, 'boards');
  S1.manda({ id: 'A-1', cambios: ida }); S1.manda({ id: 'B-1', cambios: vuelta }); S1.manda({ id: 'A-1', cambios: ida }); ok(S(S1.valor, 'r1').note === '', 'un lote repetido, con su número, no vuelve a entrar');
  return `${partidas} partidas de un mes (${choques} choques, ${repetidos} envíos repetidos) y ${otras} de los demás`;
});

prueba('CB9', 'un registro de casi 2 MB, a tiempo', () => {
  const g = clon(MES), letra = 'Texto de prueba con acentos: cómo, qué, año. '; let n = 0;
  while (JSON.stringify(g).length < 1.88e6) { n++; g.slots.push(hueco('g' + n, 1 + n % 28, { note: letra.repeat(6), caption: { text: [letra.repeat(9), letra.repeat(9), letra.repeat(9)], pick: 1 }, libre: { v: 1, slides: { ['f' + n]: { bg: '#fff', els: Array.from({ length: 12 }, (_, i) => ({ id: 'e' + i, t: 'texto', txt: letra, x: i / 10, y: 0.1, w: 0.5, h: 0.1 })) } } } })); }
  const x = clon(g); x.slots.forEach((s, i) => { if (i % 3 === 0) { s.note += ' x'; s.libre && (s.libre.slides['f' + i] = { bg: '#000', els: [] }); } }); x.slots.splice(5, 1); x.slots.push(hueco('fin', 3)); sella(x, 'savedAt', 4);
  const y = clon(g); y.slots[7].memo = 'B'; const t = f => { const m = []; let q; for (let i = 0; i < 5; i++) { const t0 = performance.now(); q = f(); m.push(performance.now() - t0); } return [q, m.sort((a, b) => a - b)[2]]; };
  const [c, td] = t(() => N.diferencia(g, x, 'boards')), [q, ta] = t(() => N.aplicar(g, c)), [f, tf] = t(() => N.fusionar(g, x, y, 'boards')), [nada, t0] = t(() => N.diferencia(g, clon(g), 'boards'));
  ok(es(q.valor, x) && !q.choques.length && !f.choques.length && f.valor.slots[6].memo === 'B' && !nada.length, 'vuelve igual');
  ok(td < 400 && ta < 400 && tf < 800, 'cada paso, en menos de medio segundo', { td, ta, tf });
  const L = { client: 'c', tray: Array.from({ length: 5000 }, (_, i) => 'f' + i), carpetas: [] }, [, tl] = t(() => N.aplicar(L, N.diferencia(L, { ...L, tray: [...L.tray.slice(300), ...Array.from({ length: 500 }, (_, i) => 'g' + i)] }, 'bandejas')));
  ok(tl < 400, 'una bandeja de 5.000 fotos, 800 cambios', tl);
  return `${(JSON.stringify(g).length / 1e6).toFixed(2)} MB, ${g.slots.length} publicaciones, ${c.length} cambios: diferencia ${td.toFixed(0)} ms (sin nada que decir, ${t0.toFixed(0)}), aplicar ${ta.toFixed(0)} ms, fusionar ${tf.toFixed(0)} ms · bandeja de 5.000, ${tl.toFixed(0)} ms`;
});

prueba('CB10', 'las reglas: cada almacén de la Mesa tiene vectores y cada regla toca algo de verdad', () => {
  const m = /ALMACENES = \[([^\]]+)\]/.exec(readFileSync(new URL('../mesa/mesa.js', import.meta.url), 'utf8')), deMesa = m ? m[1].match(/'([^']+)'/g).map(x => x.slice(1, -1)) : [];
  ok(deMesa.length >= 17 && es(deMesa.slice().sort(), Object.keys(VEC).sort()), 'los almacenes de mesa.js y los de los vectores son los mismos (uno nuevo: sus vectores y sus reglas en cambios.js)', { deMesa, hay: Object.keys(VEC) });
  const vistas = {}; const anda = (alm, v, r) => { (vistas[alm] = vistas[alm] || new Set()).add(r); if (Array.isArray(v)) v.forEach(e => anda(alm, e, r + '[]')); else if (v && typeof v === 'object' && !ref(v)) for (const k of Object.keys(v)) anda(alm, v[k], r ? r + '.' + k : k); };
  for (const { alm, v } of registros) anda(alm, v, ''); for (const { alm, x, y } of parejas) { anda(alm, x, ''); anda(alm, y, ''); }
  const muertas = []; for (const [alm, o] of Object.entries(clon(N.reglas))) for (const p of Object.keys(o)) { const re = new RegExp('^' + p.replace(/[.[\]]/g, '\\$&').replace(/\*/g, '[^.[\\]]+') + '$'); if (![...(vistas[alm] || [])].some(q => re.test(q))) muertas.push(alm + ' · ' + p); }
  for (const [alm, o] of Object.entries(clon(N.grupos))) for (const [p, gs] of Object.entries(o)) for (const k of gs.flat()) if (!(vistas[alm] || new Set()).has((p ? p + '.' : '') + k)) muertas.push(alm + ' · ' + p + ' · ' + k);
  ok(!muertas.length, 'ninguna regla sin nada a lo que aplicarse', muertas);
  // y las marcas de hora: todo lo que se llama «…At» en los vectores es una hora (si un día es otra cosa, no puede ganar «la más nueva» sin mirarlo)
  const raras = []; for (const { alm, v } of registros) (function mira(x, r) { if (Array.isArray(x)) x.forEach(e => mira(e, r + '[]')); else if (x && typeof x === 'object') for (const k of Object.keys(x)) { if (/^at$|[a-z]At$/.test(k) && x[k] !== null && x[k] !== '' && !(typeof x[k] === 'number' || !Number.isNaN(Date.parse(x[k])))) raras.push(alm + r + '.' + k); mira(x[k], r + '.' + k); } })(v, '');
  ok(!raras.length, 'cada «at» y cada «…At» es una hora', [...new Set(raras)]);
});

for (const [id, que, fn] of pruebas) { const t0 = performance.now(), antes = fallos.length; let d; try { d = fn(); } catch (e) { ok(false, id + ' ha lanzado', (e && e.stack) || e); } console.log(`${fallos.length > antes ? 'MAL ' : 'bien'} ${id} ${que}${d ? ' · ' + d : ''} (${Math.round(performance.now() - t0)} ms)`); }
ok(usos === 0 && !ctx.__azar, 'el motor no mira la hora ni tira de azar', { usos, azar: ctx.__azar });
console.log(fallos.length ? `\n${fallos.length} fallos y ${bien} comprobaciones bien` : `\nTodo en verde: ${bien} comprobaciones (cambios.js ${N.version})`);
process.exit(fallos.length ? 1 : 0);
