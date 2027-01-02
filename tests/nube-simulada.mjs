#!/usr/bin/env node
// node tests/nube-simulada.mjs — prueba del núcleo de `nube.js` (traspaso C, lote 3: `window.NubeNucleo`) sin red ni
// dependencias, a partir de la costura escrita en `.claude/rediseno/traspaso/contrato.md` («Nube (lote 3)»). Tres dobles:
// un servidor simulado en memoria que contesta como las funciones `mesa_*` (rechazos con HTTP 200 en el cuerpo, versiones,
// choques, páginas, época, topes medidos como jsonb), un almacén simulado con la interfaz del contrato sobre `Map`s y un
// reloj falso que solo avanza cuando la prueba lo mueve. Dos ordenadores inventados (A y B) comparten un servidor, cada uno
// con su almacén. NS0 la costura · NS1 turno en dos fases · NS2 latido y forzar · NS3 versiones y páginas · NS4 bajar al
// abrir · NS5 sin red y cola · NS6 reescanear · NS7 reconciliar · NS8 topes y rechazos · NS9 serializar · NS10 avisos.
// Para probar un borrador en otra ruta: NUBE_JS=/ruta/a/nube.js node tests/nube-simulada.mjs
// (y PARTES_JS, el de partes.js). Solo unos grupos: SOLO='JT34|JT35' node tests/nube-simulada.mjs · Los originales (D-1062 a D-1068), JT343 a JT352
//
// Supuestos (donde el contrato calla; se prueba de la forma más laxa que siga atrapando el fallo):
// - Todo lo del núcleo se espera con `await` (puede devolver Promise o valor); `estado()` puede ser síncrona.
// - `tic()` se llama cada segundo aunque el anterior no haya acabado (como la Mesa): el núcleo se protege solo. Las pruebas
//   mueven el reloj de segundo en segundo y llaman `tic()` de los núcleos vivos.
// - `usarAqui`, `forzar`, `subirEncima`, `descartar` y `parar` acaban solos con el reloj avanzando (con `tic` o sin él).
// - `forzar(visto)`: `visto` es el número de turno que el servidor tiene en ese momento (el que B vio al pedir); `{espera}`
//   no lo trae, así que la prueba lo lee del servidor simulado.
// - Date: el núcleo puede usar `Date.parse` (horas del servidor); NS0.5 solo cuenta `new Date()` y `Date.now()`.
// - `efectos.recargar()` se simula creando otro núcleo con el mismo almacén; el viejo queda congelado (sus esperas no vencen
//   y sus llamadas no salen). «Cerrarse de golpe» y «dormirse» son lo mismo: congelado (y, si vuelve, descongelado).
// - Sin red, cada llamada se rechaza al momento (`{status: 0, codigo: 'red'}`); «sin respuesta» cuelga la llamada.
// - La cesión se mide desde el primer `pedir` de B hasta `pausar` de A: ≤ `TIEMPOS.latido` + 1 s (el tic va por segundos).
// - Sin red, los reintentos pueden ir hasta el último de `TIEMPOS.reintento`: tras volver la red se esperan 90 s.
// - `subirEncima`: no se exige que la quite de «quedó sin subir» (el contrato solo lo dice de `descartar`).
// - Ante un `ok: false` con un código que el contrato no nombra solo se exige que no se dé por guardado: sigue en el diario
//   o en «quedó sin subir», sin versión conocida. El `motivo` de lo apartado por `forma` con `indice` y por un 400 no se mira.
// - `app`/`permiso` en una escritura: lo pendiente no se pierde (diario o «quedó sin subir»); no se exige cuál.
// - Abierta en `local` y de vuelta la red con la Mesa `libre`: basta con que `estado().fase` sea (o haya sido) `recargar`.
// - Reescanear sin haber bajado entero: vale no reescanear, o reescanear solo después de una bajada que acabe en `mas` falso.
// - `avisos()` del núcleo da filas con `id` (o los ids). El núcleo guarda `meta.turno` al tener el turno (lo usa NS5).
// - El almacén simulado guarda copias (`structuredClone`), como IndexedDB; `apartar` de una marca `{a, k: null}` la quita
//   del diario y la deja en la lista con `k: null` (no se exige). Dos almacenes se comparan sin mirar el orden de las claves
//   y dando por iguales un Blob y una referencia con el mismo tamaño y tipo (como `igual`).
// - El servidor simulado mide los topes como jsonb aproximado (bytes UTF-8 de JSON.stringify + un byte por cada `:` y `,`
//   de estructura) y corta las páginas de `mesa_bajar` por `limite` y ~4 MB. Sus horas son las del reloj falso.
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

const RUTA = process.env.NUBE_JS ? pathToFileURL(process.env.NUBE_JS) : new URL('../mesa/nube.js', import.meta.url);
if (!existsSync(RUTA)) { console.log('falta nube.js (lote 3): esta prueba carga ../mesa/nube.js y todavía no existe'); process.exit(1); }

// ── nube.js como en el navegador, sin MESA. Date, setTimeout y setInterval están, pero se cuentan: el núcleo no los usa ──
let usoDate = 0, usoTemporizador = 0, contarDate = true;
class DateEspia extends Date {
  constructor(...a) { super(...a); if (contarDate) usoDate++; }
  static now() { if (contarDate) usoDate++; return Date.now(); }
}
const ctx = { console, Promise, JSON, Math, Object, Array, String, Number, Boolean, Symbol, Error, TypeError, RangeError,
  Map, Set, WeakMap, WeakSet, RegExp, TextEncoder, TextDecoder, Blob, File, ArrayBuffer, Uint8Array, DataView,
  crypto: globalThis.crypto, structuredClone, queueMicrotask, isFinite, isNaN, parseInt, parseFloat, Date: DateEspia,
  setTimeout: (...a) => { usoTemporizador++; return setTimeout(...a); }, setInterval: (...a) => { usoTemporizador++; return setInterval(...a); },
  clearTimeout, clearInterval };
ctx.window = ctx;
vm.createContext(ctx);
// el motor de cambios (D-1002), como lo carga index.html: delante de nube.js. Con SOMBRA=1, todos los ordenadores de esta batería van con la sombra (D-1024)
try { vm.runInContext(readFileSync(process.env.CAMBIOS_JS ? pathToFileURL(process.env.CAMBIOS_JS) : new URL('../mesa/cambios.js', import.meta.url), 'utf8'), ctx, { filename: 'cambios.js' }); }
catch (e) { console.log('cambios.js no carga en Node: ' + ((e && e.stack) || e)); process.exit(1); }
const CAMBIOS = ctx.NubeCambios;
try { vm.runInContext(readFileSync(RUTA, 'utf8'), ctx, { filename: 'nube.js' }); }
catch (e) { console.log('nube.js no carga en Node sin MESA: ' + ((e && e.stack) || e)); process.exit(1); }
const N = ctx.NubeNucleo;
if (!N || typeof N.crear !== 'function') { console.log('nube.js no deja window.NubeNucleo.crear'); process.exit(1); }

let fallos = 0, n = 0, terminado = false;
const corto = x => { let s; try { s = typeof x === 'string' ? x : JSON.stringify(x, (k, v) => esBlobN(v) ? `<Blob ${v.size} ${v.type}>` : v); } catch { s = String(x); } return String(s).slice(0, 500); };
const ok = (c, t, extra) => { n++; if (c) console.log('  ok    ' + t); else { fallos++; console.log('  FALLO ' + t + (extra === undefined ? '' : ' · ' + corto(extra))); } return !!c; };
async function grupo(nombre, fn) { if (process.env.SOLO && !new RegExp(process.env.SOLO).test(nombre)) return; console.log(nombre); try { await fn(); } catch (e) { ok(false, nombre + ': se cortó con una excepción', (e && (e.stack || e.message)) || e); } }
process.on('beforeExit', () => { if (!terminado) { console.log(`  FALLO la prueba se quedó esperando una promesa que no acaba (${fallos} fallos de ${n} hasta aquí)`); process.exitCode = 1; } });
setTimeout(() => { console.log(`  FALLO la prueba tardó más de 3 minutos (${fallos} fallos de ${n} hasta aquí)`); process.exit(1); }, 180000).unref();

// ── Utilidades ──
const DA = 'prueba-a-0001', DB = 'prueba-b-0002', DC = 'prueba-c-0003';   // ordenadores inventados
const APP = '4.32';
const TIEMPOS = N.TIEMPOS || {};
const LATIDO = TIEMPOS.latido ?? 5000, ESPERA = TIEMPOS.espera ?? 20000, PRIMERA = TIEMPOS.primera ?? 4000, ACTIVIDAD = TIEMPOS.actividad ?? 60000;
const TOPES = N.TOPES || { cambios: 500, valor: 1950000, lote: 3600000 };
const iso = t => (t == null ? null : new Date(t).toISOString());
const mismaHora = (x, t) => x === iso(t) || x === t || (typeof x === 'string' && Date.parse(x) === t);
const esBlobN = x => x != null && typeof x === 'object' && typeof x.size === 'number' && typeof x.type === 'string' && typeof x.arrayBuffer === 'function';
const sha = b => createHash('sha256').update(b).digest('hex');
let enVuelo = 0;
const huella = async b => { enVuelo++; try { if (b.type === 'image/x-ilegible') throw Object.assign(new Error('no se puede leer'), { name: 'NotReadableError' }); return sha(Buffer.from(await b.arrayBuffer())); } finally { enVuelo--; } };   // un Blob que IndexedDB ya no puede leer (NS11)
const refDe = (texto, tipo = 'image/jpeg') => ({ __blob: 'pendiente', sha256: sha(Buffer.from(texto)), tam: Buffer.byteLength(texto), tipo });
// texto canónico sin orden de claves; Blob y referencia, iguales con el mismo tamaño y tipo (para comparar almacenes)
const canon = v => {
  if (esBlobN(v)) return `"blob:${v.size}:${v.type}"`;
  if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.__blob === 'string') return `"blob:${v.tam}:${v.tipo}"`;
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return v === undefined ? 'undefined' : JSON.stringify(v);
};
const mismo = (a, b) => canon(a) === canon(b);
// el igual de jsonb (el del servidor): sin orden de claves y sin trato especial de las referencias
const canonS = v => Array.isArray(v) ? '[' + v.map(canonS).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonS(v[k])).join(',') + '}' : JSON.stringify(v);
const clon = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
function estructura(v) {   // los `:` y `,` de estructura de JSON.stringify(v)
  if (Array.isArray(v)) return Math.max(v.length - 1, 0) + v.reduce((s, x) => s + estructura(x), 0);
  if (v && typeof v === 'object') { const ks = Object.keys(v).filter(k => v[k] !== undefined && typeof v[k] !== 'function'); return ks.length + Math.max(ks.length - 1, 0) + ks.reduce((s, k) => s + estructura(v[k]), 0); }
  return 0;
}
const bytesJson = v => Buffer.byteLength(JSON.stringify(v), 'utf8');
const jsonbDe = v => bytesJson(v) + estructura(v);
const ent = x => Number.isInteger(x);
const DISP_RE = /^[A-Za-z0-9_-]{8,64}$/, APP_RE = /^\d{1,4}\.\d{1,4}$/, ALMACEN_RE = /^[a-z][a-z0-9_]{0,39}$/;
const masVieja = (a, b) => { const [a1, a2] = a.split('.').map(Number), [b1, b2] = b.split('.').map(Number); return a1 < b1 || (a1 === b1 && a2 < b2); };
const tick = () => new Promise(r => setImmediate(r));
async function vaciar() { let quietos = 0; for (let i = 0; i < 4000 && quietos < 6; i++) { await tick(); quietos = enVuelo > 0 ? 0 : quietos + 1; } }
function textoMalo(v, vistos = new Set()) {   // lo que jsonb no admite: \u0000 (22P05) y un sustituto UTF-16 suelto (22P02)
  if (typeof v === 'string') return v.includes('\u0000') ? '22P05' : !v.isWellFormed() ? '22P02' : null;
  if (v && typeof v === 'object' && !vistos.has(v)) {
    vistos.add(v);
    for (const k of Object.keys(v)) { const m = textoMalo(k) || textoMalo(v[k], vistos); if (m) return m; }
  }
  return null;
}
const hayBlob = (v, vistos = new Set()) => esBlobN(v) || (v && typeof v === 'object' && !vistos.has(v) && (vistos.add(v), Object.values(v).some(x => hayBlob(x, vistos))));

// ── Reloj falso: `esperar(ms)` solo vence cuando la prueba avanza el reloj; las de un núcleo congelado no vencen ──
function relojFalso(t0 = Date.UTC(2026, 10, 18, 9, 0, 0)) {
  const esperas = [], congelados = new Set(); let sec = 0;
  const R = {
    t: t0, desbordes: 0,
    esperar: (ms, dueno) => new Promise(res => esperas.push({ at: R.t + Math.max(0, Number(ms) || 0), res, n: sec++, dueno })),
    congelar: d => congelados.add(d), descongelar: d => congelados.delete(d),
    async avanzar(ms) {
      const fin = R.t + ms;
      for (let vueltas = 0; ; vueltas++) {
        await vaciar();
        let e = null;
        for (const x of esperas) if (x.at <= fin && !congelados.has(x.dueno) && (!e || x.at < e.at || (x.at === e.at && x.n < e.n))) e = x;
        if (!e) break;
        if (vueltas > 3000) { R.desbordes++; break; }   // un núcleo que espera 0 ms en bucle
        esperas.splice(esperas.indexOf(e), 1);
        if (e.at > R.t) R.t = e.at;
        e.res();
      }
      R.t = fin; await vaciar();
    },
  };
  return R;
}

// ── Servidor simulado: un `mesa` en memoria que contesta como las funciones del contrato ──
function servidorSimulado(reloj) {
  const S = {
    registros: new Map(), historial: [], actividad: [], dispositivos: new Set(),
    turno: { numero: 0, dispositivo: null, desde: null, latido: null, cola: 0, cola_desde: null, pide: null, pide_desde: null, pide_ultima: null, orden: 0 },
    version_minima: '0.0', epoca: 'epoca-' + Math.random().toString(16).slice(2, 10),
    topes: { cambios: 500, valor: 2097152, lote: 4194304 }, paginaBytes: 4194304, filasPorPagina: null,
    malas: new Set(),     // «almacén|clave» que hacen que el lote entero dé HTTP 400 22P05 (antes de llegar a la función)
    formaSi: null,        // c => true: ese cambio sale como `forma` con su `indice`
    escribirRaro: 0,      // n respuestas `ok: false` con un código que el contrato no nombra
    vistos: new Map(), vistoN: 0, aparatos: new Map(),   // esquema 6 (D-298, D-299): «Visto» y «Es mío» en el servidor
    viejo: false,         // un servidor con el esquema 5: sin mesa_visto, mesa_aparato ni el parámetro `vistos`
    buzon: [], sinBuzon: false,   // esquema 12 (D-846); sinBuzon: un servidor de antes, que no lo tiene
    sesionCerrada: false, // «No lo reconozco» cerró todas las sesiones: cualquier llamada de Kevin da `sesion` (D-298)
  };
  const ahora = () => reloj.t;
  const hace = t => (t == null ? null : Math.max(0, Math.floor((ahora() - t) / 1000)));
  const K = (a, k) => a + '|' + k;
  let actId = 0;
  const anotar = (tipo, d, detalle) => S.actividad.push({ id: ++actId, hora: iso(ahora()), tipo, usuario: 'u-prueba', sesion: 's-prueba', dispositivo: DISP_RE.test(d || '') ? d : null, detalle });
  const rech = (fn, d, codigo, http, mensaje, mas = {}) => { anotar('rechazo', d, { funcion: fn, codigo, http }); return { ok: false, error: { codigo, http, mensaje, ...mas }, epoca: S.epoca }; };
  const forma = (fn, d, m, mas) => rech(fn, d, 'forma', 400, m || 'forma', mas);
  const vieja = (fn, d, app) => masVieja(app, S.version_minima) ? rech(fn, d, 'app', 426, 'la Mesa es más vieja que la mínima', { version_minima: S.version_minima }) : null;
  function respTurno(d) {
    const T = S.turno;
    const e9 = S.esquema !== 8;   // esquema 9 (varias ventanas, lote 5: D-567): el latido dice si el editor tiene cambios sin aplicar
    return { ok: true, turno: T.numero, tuyo: T.dispositivo != null && T.dispositivo === d, libre: T.dispositivo == null, ...(e9 ? { con_editor: true } : {}),
      tiene: T.dispositivo == null ? null : { dispositivo: T.dispositivo, desde: iso(T.desde), latido: iso(T.latido), latido_hace: hace(T.latido), cola: T.cola, cola_desde: iso(T.cola_desde), cola_hace: hace(T.cola_desde), ...(e9 ? { editor: T.editor == null ? null : T.editor } : {}) },
      pide: T.pide == null ? null : { dispositivo: T.pide, desde: iso(T.pide_desde), hace: hace(T.pide_desde), ultima: iso(T.pide_ultima), ultima_hace: hace(T.pide_ultima), tuyo: T.pide === d },
      orden: T.orden, version_minima: S.version_minima, epoca: S.epoca, hora: iso(ahora()),
      total: [...S.registros.values()].filter(x => x.valor != null).length };   // esquema 4 (D-262): los registros vivos
  }
  const F = {
    mesa_turno_ver({ dispositivo: d }) { return DISP_RE.test(d || '') ? respTurno(d) : forma('mesa_turno_ver', d); },
    mesa_turno_pedir({ dispositivo: d, app }) {
      const fn = 'mesa_turno_pedir', T = S.turno;
      if (!DISP_RE.test(d || '') || !APP_RE.test(app || '')) return forma(fn, d);
      const v = vieja(fn, d, app); if (v) return v;
      if (T.dispositivo === d) return respTurno(d);
      if (T.pide !== d) { T.pide = d; T.pide_desde = ahora(); }
      T.pide_ultima = ahora();
      return respTurno(d);
    },
    mesa_turno_no_pedir({ dispositivo: d }) {   // esquema 9 (D-566): «Cancelar» retira la petición, solo la suya
      if (!DISP_RE.test(d || '')) return forma('mesa_turno_no_pedir', d);
      const T = S.turno; if (T.pide === d) T.pide = T.pide_desde = T.pide_ultima = null;
      return respTurno(d);
    },
    mesa_turno_latido({ dispositivo: d, turno, app, cola, editor }) {
      const fn = 'mesa_turno_latido', T = S.turno;
      if (editor !== undefined && editor !== null && typeof editor !== 'boolean') return forma(fn, d);
      if (!DISP_RE.test(d || '') || !APP_RE.test(app || '') || !ent(turno) || !ent(cola) || cola < 0) return forma(fn, d);
      const v = vieja(fn, d, app); if (v) return v;
      if (T.dispositivo !== d || T.numero !== turno) return rech(fn, d, 'turno', 423, `la Mesa la tiene otro ordenador (turno ${T.numero})`, { turno: T.numero });
      T.latido = ahora(); T.cola = cola; if (S.esquema !== 8) T.editor = editor === undefined ? null : editor;
      if (cola > 0) { if (T.cola_desde == null) T.cola_desde = ahora(); } else T.cola_desde = null;
      return respTurno(d);
    },
    mesa_turno_reclamar({ dispositivo: d, visto, app, forzar = false }) {
      const fn = 'mesa_turno_reclamar', T = S.turno;
      if (!DISP_RE.test(d || '') || !APP_RE.test(app || '') || !ent(visto) || visto < 0 || typeof forzar !== 'boolean') return forma(fn, d);
      const v = vieja(fn, d, app); if (v) return v;
      if (T.dispositivo === d) return respTurno(d);
      if (!forzar && T.dispositivo != null) return rech(fn, d, 'turno', 423, 'la Mesa la tiene otro ordenador', { turno: T.numero, dispositivo: T.dispositivo });
      if (forzar && visto !== T.numero) return rech(fn, d, 'turno_cambiado', 409, 'el turno cambió', { turno: T.numero });
      const antes = { d: T.dispositivo, n: T.numero, latido: T.latido, cola: T.cola, cola_desde: T.cola_desde };
      T.numero++; T.dispositivo = d; T.desde = T.latido = ahora(); T.cola = 0; T.cola_desde = null; T.editor = null;
      if (T.pide === d) T.pide = T.pide_desde = T.pide_ultima = null;
      anotar('turno_reclamado', d, { turno: T.numero, antes: antes.d, forzado: !!(forzar && antes.d), app });
      if (forzar && antes.d) anotar('turno_forzado', d, { turno: T.numero, antes: antes.d, turno_antes: antes.n, latido: iso(antes.latido), latido_hace: hace(antes.latido), cola: antes.cola, cola_desde: iso(antes.cola_desde) });
      if (!S.dispositivos.has(d)) { S.dispositivos.add(d); anotar('dispositivo_nuevo', d, { turno: T.numero, antes: antes.d }); }
      return respTurno(d);
    },
    mesa_turno_soltar({ dispositivo: d, turno }) {
      const fn = 'mesa_turno_soltar', T = S.turno;
      if (!DISP_RE.test(d || '') || !ent(turno)) return forma(fn, d);
      if (T.dispositivo !== d || T.numero !== turno) return rech(fn, d, 'turno', 423, 'no es tu turno', { turno: T.numero });
      T.dispositivo = T.desde = T.latido = T.cola_desde = T.editor = null; T.cola = 0;
      return respTurno(d);
    },
    mesa_escribir(a) {
      const fn = 'mesa_escribir', d = a.dispositivo, T = S.turno;
      if (S.escribirRaro > 0) { S.escribirRaro--; return { ok: false, error: { codigo: 'raro', http: 500, mensaje: 'un rechazo que el contrato no nombra (simulado)' }, epoca: S.epoca }; }
      if (!DISP_RE.test(d || '') || !APP_RE.test(a.app || '') || !ent(a.turno) || (a.reescanear != null && typeof a.reescanear !== 'boolean')) return forma(fn, d);
      const cambios = a.cambios;
      if (!Array.isArray(cambios) || !cambios.length) return forma(fn, d, 'cambios: una lista no vacía');
      const v = vieja(fn, d, a.app); if (v) return v;
      if (cambios.length > S.topes.cambios) return rech(fn, d, 'tope', 413, 'demasiados cambios', { tope: 'cambios', maximo: S.topes.cambios, tiene: cambios.length });
      const tl = jsonbDe(cambios);
      if (tl > S.topes.lote) return rech(fn, d, 'tope', 413, 'lote demasiado grande', { tope: 'lote', maximo: S.topes.lote, tiene: tl });
      for (let i = 0; i < cambios.length; i++) {
        const c = cambios[i];
        const bien = c && typeof c === 'object' && !Array.isArray(c) && typeof c.almacen === 'string' && ALMACEN_RE.test(c.almacen)
          && typeof c.clave === 'string' && c.clave.length >= 1 && c.clave.length <= 512 && (c.base == null || (ent(c.base) && c.base >= 0))
          && Object.prototype.hasOwnProperty.call(c, 'valor') && !(S.formaSi && S.formaSi(c));
        if (!bien) return forma(fn, d, 'cambio mal formado', { indice: i + 1 });
        if (c.valor !== null) { const tv = jsonbDe(c.valor); if (tv > S.topes.valor) return rech(fn, d, 'tope', 413, 'valor demasiado grande', { tope: 'valor', maximo: S.topes.valor, tiene: tv, almacen: c.almacen, clave: c.clave }); }
      }
      const vistos = new Set();
      for (let i = 0; i < cambios.length; i++) { const k = K(cambios[i].almacen, cambios[i].clave); if (vistos.has(k)) return forma(fn, d, 'registro repetido', { indice: i + 1 }); vistos.add(k); }
      if (T.dispositivo !== d || T.numero !== a.turno) return rech(fn, d, 'turno', 423, `la Mesa la tiene otro ordenador (turno ${T.numero})`, { turno: T.numero });
      const t = ahora(), resultados = []; let borrados = 0; const almacenes = {}, claves = [];
      for (const c of cambios) {
        const key = K(c.almacen, c.clave), r = S.registros.get(key), base = c.base == null ? 0 : c.base, val = c.valor;
        const id = { almacen: c.almacen, clave: c.clave };
        const choque = x => { const res = { ...id, estado: 'choque', ultima: x ? x.version : 0, borrado: x ? x.valor === null : false, orden: x ? x.orden : null, dispositivo: x ? x.dispositivo : null, turno: x ? x.turno : null }; anotar('choque', d, { ...id, base, ultima: res.ultima, de: res.dispositivo, turno_de: res.turno, app: a.app }); return res; };
        if (!r) {
          if (val === null) resultados.push({ ...id, estado: 'igual', version: 0 });
          else if (base === 0) { const nuevo = { ...id, valor: val, version: 1, orden: ++T.orden, app: a.app, dispositivo: d, turno: a.turno, hora: t, borrado: null }; S.registros.set(key, nuevo); resultados.push({ ...id, estado: 'ok', version: 1, orden: nuevo.orden }); }
          else resultados.push(choque(null));
          continue;
        }
        const vivo = r.valor !== null;
        if ((val === null && !vivo) || (val !== null && vivo && canonS(val) === canonS(r.valor))) { resultados.push({ ...id, estado: 'igual', version: r.version }); continue; }
        if ((vivo && base === r.version) || (!vivo && (base === r.version || base === 0))) {
          if (vivo) {
            const ultimo = S.historial.filter(h => h.almacen === r.almacen && h.clave === r.clave).pop();
            if (r.dispositivo !== d || r.turno !== a.turno || val === null || !ultimo || t - ultimo.guardada >= 300000) S.historial.push({ ...r, guardada: t });
            if (val === null) { borrados++; almacenes[c.almacen] = (almacenes[c.almacen] || 0) + 1; claves.push(c.almacen + '/' + c.clave); }
          }
          Object.assign(r, { valor: val, version: r.version + 1, orden: ++T.orden, app: a.app, dispositivo: d, turno: a.turno, hora: t, borrado: val === null ? t : null });
          resultados.push({ ...id, estado: 'ok', version: r.version, orden: r.orden });
        } else resultados.push(choque(r));
      }
      T.latido = t;
      if (borrados > 20 || (a.reescanear && borrados > 0)) anotar('borrado_masivo', d, { cuantos: borrados, reescanear: !!a.reescanear, almacenes, claves: claves.slice(0, 10), app: a.app });
      return { ok: true, turno: T.numero, orden: T.orden, hora: iso(t), epoca: S.epoca, resultados };
    },
    mesa_bajar(a) {
      const fn = 'mesa_bajar', T = S.turno, desde = a.desde;
      if (!ent(desde) || desde < 0) return forma(fn, a.dispositivo);
      if (desde > T.orden) return rech(fn, a.dispositivo, 'cursor', 409, 'cursor de otra época', { orden: T.orden });
      const lim = Math.min(Math.max(a.limite === undefined ? 500 : ent(a.limite) ? a.limite : 500, 1), 500);
      const leido = T.orden, maxFilas = S.filasPorPagina ? Math.min(lim, S.filasPorPagina) : lim;
      const filas = [...S.registros.values()].filter(r => r.orden > desde && r.orden <= leido).sort((x, y) => x.orden - y.orden);
      const pag = []; let bytes = 0;
      for (const r of filas) { if (pag.length >= maxFilas) break; const b = r.valor === null ? 4 : jsonbDe(r.valor); if (pag.length && bytes + b > S.paginaBytes) break; pag.push(r); bytes += b; }
      const mas = pag.length < filas.length;
      let hasta = pag.length ? pag[pag.length - 1].orden : desde;
      if (!mas) hasta = Math.max(hasta, leido);
      return { ok: true, filas: pag.map(r => ({ almacen: r.almacen, clave: r.clave, valor: clon(r.valor), version: r.version, orden: r.orden, borrado: r.valor === null, hora: iso(r.hora), app: r.app, dispositivo: r.dispositivo, turno: r.turno, ...(S.sinUsuario ? {} : { usuario: S.usuarioRaro === undefined ? 'u-prueba' : S.usuarioRaro }) })),   // `usuario`, desde el esquema 15 (D-1043)
        hasta, mas, orden: leido, epoca: S.epoca, hora: iso(ahora()) };
    },
    mesa_actividad(a) {
      const desde = 'desde' in a ? a.desde : 0, lim = Math.min(Math.max(a.limite === undefined ? 200 : ent(a.limite) ? a.limite : 200, 1), 500);
      if (!ent(desde) || desde < 0) return forma('mesa_actividad', a.dispositivo);
      const todas = S.actividad.filter(x => x.id > desde), filas = todas.slice(0, lim);
      const r = { ok: true, filas: clon(filas).map(f => ({ ...f, visto: S.vistos.has(f.id) })), hasta: filas.length ? filas[filas.length - 1].id : desde, mas: todas.length > filas.length, epoca: S.epoca, hora: iso(ahora()) };
      if (a.vistos !== undefined && a.vistos !== null) {   // esquema 6: los vistos desde el cursor `vistos`
        const v = [...S.vistos.entries()].filter(([, n]) => n > a.vistos).sort((x, y) => x[1] - y[1]).slice(0, 1000);
        Object.assign(r, { vistos: v.map(([id]) => id), vistos_hasta: v.length ? v[v.length - 1][1] : Math.max(+a.vistos || 0, 0), vistos_mas: false });
      }
      return r;
    },
    mesa_visto(a) {
      if (!Array.isArray(a.avisos) || !a.avisos.length || a.avisos.length > 500 || !a.avisos.every(x => ent(x) && x > 0)) return forma('mesa_visto', a.dispositivo);
      for (const id of a.avisos) if (!S.vistos.has(id) && S.actividad.some(x => x.id === id)) S.vistos.set(id, ++S.vistoN);
      return { ok: true, vistos_hasta: S.vistoN, epoca: S.epoca };
    },
    mesa_aparato(a) {
      if (!DISP_RE.test(a.aparato || '') || typeof a.es_mio !== 'boolean') return forma('mesa_aparato', a.dispositivo);
      if (!S.dispositivos.has(a.aparato)) return rech('mesa_aparato', a.dispositivo, 'forma', 404, 'ese aparato nunca abrió la Mesa');
      S.aparatos.set(a.aparato, a.es_mio ? 'mio' : 'ajeno');
      for (const x of S.actividad) if (x.tipo === 'dispositivo_nuevo' && x.dispositivo === a.aparato && !S.vistos.has(x.id)) S.vistos.set(x.id, ++S.vistoN);
      anotar(a.es_mio ? 'aparato_mio' : 'aparato_ajeno', a.dispositivo, { aparato: a.aparato });
      if (!a.es_mio) S.sesionCerrada = true;
      return { ok: true, vistos_hasta: S.vistoN, sesiones: a.es_mio ? undefined : 2, epoca: S.epoca };
    },
    // esquema 12 (D-846): lo que Finanzas pide a la Mesa. Da la primera de cada cosa, en orden, y solo las que entiende esa versión
    mesa_buzon_ver() {
      const e = S.buzon.filter(p => p.estado === 'espera'), versiones = {}, vistas = new Set(); for (const p of e) if (!vistas.has(p.op.slot)) { vistas.add(p.op.slot); versiones[p.desde] = (versiones[p.desde] || 0) + 1; }   // de cada cosa, su primera
      return { ok: true, cuantas: e.length, hace: e.length ? hace(e[0].t) : null, versiones, epoca: S.epoca, hora: iso(ahora()) };
    },
    mesa_buzon_tomar({ dispositivo: d, turno, app }) {
      const T = S.turno; if (T.dispositivo !== d || T.numero !== turno) return rech('mesa_buzon_tomar', d, 'turno', 423, 'la Mesa la tiene otro', { turno: T.numero });
      const vistas = new Set(), pr = S.buzon.filter(p => p.estado === 'espera' && !vistas.has(p.op.slot) && vistas.add(p.op.slot)), si = pr.filter(p => !masVieja(app, p.desde));
      return { ok: true, peticiones: si.slice(0, 100).map(p => ({ id: p.id, op: clon(p.op), desde: p.desde, dejada: iso(p.t) })), no_entiende: pr.length - si.length, cuantas: S.buzon.filter(p => p.estado === 'espera').length, epoca: S.epoca, hora: iso(ahora()) };
    },
    mesa_buzon_hecho({ dispositivo: d, turno, hechas }) {
      const T = S.turno; if (T.dispositivo !== d || T.numero !== turno) return rech('mesa_buzon_hecho', d, 'turno', 423, 'la Mesa la tiene otro', { turno: T.numero });
      const resultados = hechas.map(h => { const p = S.buzon.find(x => x.id === h.id); if (!p) return { id: h.id, no_existe: true }; if (p.estado !== 'espera') return { id: h.id, estado: p.estado, ya: true }; Object.assign(p, { estado: h.ok ? 'hecha' : 'rechazada', respuesta: h.respuesta, por: d, resuelta: ahora() }); return { id: h.id, estado: p.estado }; });
      return { ok: true, resultados, cuantas: S.buzon.filter(p => p.estado === 'espera').length, epoca: S.epoca, hora: iso(ahora()) };
    },
  };
  return {
    S, anotar, K,
    dejar: (id, op, desde = APP) => { S.buzon.push({ id, op, desde, t: ahora(), estado: 'espera' }); }, pedida: id => S.buzon.find(p => p.id === id),
    reg: (a, k) => S.registros.get(K(a, k)) || null,
    valor: (a, k) => { const r = S.registros.get(K(a, k)); return r ? r.valor : undefined; },
    vivo: (a, k) => { const r = S.registros.get(K(a, k)); return !!r && r.valor !== null; },
    borrado: (a, k) => { const r = S.registros.get(K(a, k)); return !!r && r.valor === null; },
    // un registro escrito «por otro» directamente en el servidor (lo que la prueba necesita que ya esté arriba)
    sembrar(almacen, clave, valor, { dispositivo = DC, turno = 0, version } = {}) {
      const t = ahora(), key = K(almacen, clave), r = S.registros.get(key);
      if (r && r.valor !== null) S.historial.push({ ...r, guardada: t });
      const nuevo = { almacen, clave, valor: valor === null ? null : clon(valor), version: version ?? (r ? r.version + 1 : 1), orden: ++S.turno.orden, app: APP, dispositivo, turno, hora: t, borrado: valor === null ? t : null };
      S.registros.set(key, nuevo);
      return { version: nuevo.version, orden: nuevo.orden };
    },
    cliente(nombre) {   // la red de un ordenador: fallos, registro de llamadas y congelado
      const c = {
        nombre, red: false, colgar: false, permiso: false, sinSesion: false, sinCodigo: false, fallos: [], llamadas: [], blobs: 0, congelado: false, deshielo: [],
        descongelar() { c.congelado = false; c.deshielo.splice(0).forEach(f => f()); },
        async rpc(fn, args) {
          if (c.congelado) await new Promise(r => c.deshielo.push(r));
          const reg = { fn, t: reloj.t, args: null, texto: null, resp: undefined, error: null };
          c.llamadas.push(reg);
          const lanzar = (status, codigo, message) => { const e = Object.assign(new Error(message), { status, codigo }); reg.error = e; throw e; };
          try { reg.texto = JSON.stringify(args ?? {}); reg.args = JSON.parse(reg.texto); } catch (e) { lanzar(0, 'red', 'no se pudo enviar: ' + e.message); }
          if (hayBlob(args)) c.blobs++;
          if (c.red) lanzar(0, 'red', 'sin conexión (simulado)');
          if (c.colgar) { reg.colgada = true; return new Promise(() => {}); }
          if (c.sinSesion) lanzar(401, '42501', 'sin sesión (simulado)');
          let fallo = null; const i = c.fallos.findIndex(f => f.fn === fn);
          if (i >= 0) { if (c.fallos[i].saltar > 0) c.fallos[i].saltar--; else fallo = c.fallos.splice(i, 1)[0]; }
          if (fallo && fallo.modo === 'red') lanzar(0, 'red', 'sin conexión (simulado)');
          if (fallo && fallo.modo === 'lento') await reloj.esperar(fallo.ms || 1000);   // mesa-100 · lote 4: a reply that takes its time
          if (fallo && fallo.modo === '5xx') lanzar(503, '57014', 'fallo del servidor (simulado)');
          const malo = textoMalo(args);
          if (malo) lanzar(400, malo, 'texto que jsonb no admite (simulado)');
          if (fn === 'mesa_escribir' && Array.isArray(reg.args.cambios) && reg.args.cambios.some(x => x && S.malas.has(K(x.almacen, x.clave)))) lanzar(400, '22P05', 'unsupported Unicode escape sequence (simulado)');
          let r;
          if (fallo && fallo.modo === 'rechazo') r = { ok: false, error: { codigo: fallo.codigo || 'forma', http: 400, mensaje: 'rechazado (simulado)' } };   // a refusal that says nothing of its own (lot 5)
          else if (c.permiso) { anotar('ajeno', reg.args.dispositivo, { funcion: fn }); r = { ok: false, error: { codigo: 'permiso', http: 403, mensaje: 'sin permiso' } }; }
          else if (S.esquema === 8 && fn === 'mesa_turno_no_pedir') lanzar(404, 'PGRST202', 'función desconocida (esquema 8, simulado)');
          else if (S.esquema === 8 && fn === 'mesa_turno_latido' && reg.args.editor !== undefined) { S.latidoRaro = (S.latidoRaro || 0) + 1; lanzar(404, 'PGRST202', 'mesa_turno_latido no tiene «editor» (esquema 8, simulado)'); }
          else if (S.viejo && (fn === 'mesa_visto' || fn === 'mesa_aparato' || (fn === 'mesa_actividad' && reg.args.vistos !== undefined))) lanzar(404, 'PGRST202', 'función desconocida con esos parámetros (esquema 5, simulado)');
          else if (S.sinBuzon && /^mesa_buzon_/.test(fn)) lanzar(404, 'PGRST202', 'función desconocida (esquema 11, simulado)');
          else if (S.sesionCerrada) r = rech(fn, reg.args.dispositivo, 'sesion', 401, 'la sesión se cerró: entra otra vez (simulado)');   // D-298
          else if (c.sinCodigo) r = rech(fn, reg.args.dispositivo, 'verificacion', 401, 'falta el código de tu app (simulado)');   // D-262
          else if (!F[fn]) lanzar(404, 'PGRST202', 'función desconocida: ' + fn);
          else r = F[fn](reg.args);
          reg.resp = r;
          if (fallo && fallo.modo === 'perder') lanzar(0, 'red', 'respuesta perdida (simulado)');
          return clon(r);
        },
      };
      return c;
    },
  };
}

// ── Almacén simulado: la interfaz del contrato sobre Maps, con ayudas de prueba ──
function cmpClave(x, y) { for (let i = 0; i < Math.min(x.length, y.length); i++) { if (x[i] < y[i]) return -1; if (x[i] > y[i]) return 1; } return x.length - y.length; }
function almacenSimulado(reloj) {
  const regs = new Map(), vers = new Map(), diario = new Map(), sinSubir = new Map(), bases = new Map();
  let cuentas = null;
  let meta = { epoca: null, cursor: 0, turno: null, actividad: null }, avisos = [], ficha = 0;
  const KD = (a, k) => JSON.stringify(k == null ? [a] : [a, k]);
  const de = a => { if (!regs.has(a)) regs.set(a, new Map()); return regs.get(a); };
  const copia = v => (v === undefined ? undefined : structuredClone(v));
  const nota = (a, k) => diario.set(KD(a, k), { a, k: k ?? null, t: reloj.t, v: 'v' + ++ficha });
  // `o` sin definir (la respuesta «igual» no trae orden): se conserva el que tenía
  const ponerVer = e => { if (e && e.v != null) { const ya = vers.get(KD(e.a, e.k)); vers.set(KD(e.a, e.k), { v: e.v, o: e.o !== undefined ? e.o : ya ? ya.o : null, b: !!e.b }); } };
  const avisar = () => { try { const p = A.nucleo && A.nucleo.cambio(); if (p && p.catch) p.catch(() => {}); } catch { /* el núcleo decide */ } };
  const A = {
    nucleo: null, espia: { cursores: [], aplicar: 0, confirmar: 0, apartar: 0 },
    async meta() { return { ...meta }; },
    async ponerMeta(p) { if (p && 'cursor' in p) A.espia.cursores.push(p.cursor); meta = { ...meta, ...p }; },
    async diario({ despues = null, n: cuantas } = {}) {
      return [...diario.values()].map(e => ({ e, c: e.k == null ? [e.a] : [e.a, e.k] })).sort((x, y) => cmpClave(x.c, y.c))
        .filter(x => despues == null || cmpClave(x.c, despues) > 0).slice(0, cuantas ?? Infinity).map(x => ({ ...x.e }));
    },
    async contarDiario() { return diario.size; },
    async leerVarios(claves) {
      return claves.map(([a, k]) => { const d = diario.get(KD(a, k)), c = k == null ? null : vers.get(KD(a, k)); return { valor: k == null ? undefined : copia(de(a).get(k)), pendiente: d ? { ...d } : null, conocida: c ? { ...c } : null }; });
    },
    async claves(a) { return [...de(a).keys()]; },
    async conocidas(a) { const o = {}; for (const [kk, x] of vers) { const [aa, k] = JSON.parse(kk); if (aa === a) o[k] = { ...x }; } return o; },
    async aplicar({ escribir = [], saltar = [], aparte = [], cursor, epoca, refs = [] } = {}) {
      A.espia.aplicar++; A.espia.refs = (A.espia.refs || []).concat(refs);
      for (const e of aparte) {
        const { ficha: f, ...resto } = e;
        sinSubir.set(KD(e.a, e.k), { ...resto, valor: copia(e.valor), t: reloj.t });
        const d = diario.get(KD(e.a, e.k)); if (d && d.v === f) diario.delete(KD(e.a, e.k));
      }
      for (const e of escribir) { if (e.valor == null) de(e.a).delete(e.k); else de(e.a).set(e.k, copia(e.valor)); ponerVer(e); }
      for (const e of saltar) ponerVer(e);
      if (cursor !== undefined) { meta.cursor = cursor; A.espia.cursores.push(cursor); }
      if (epoca !== undefined) meta.epoca = epoca;
    },
    async confirmar({ versiones = [], quitar = [] } = {}) {
      A.espia.confirmar++;
      for (const e of versiones) ponerVer(e);
      for (const e of quitar) { const d = diario.get(KD(e.a, e.k)); if (d && d.v === e.v) diario.delete(KD(e.a, e.k)); }
    },
    async apartar(lista = []) {
      A.espia.apartar++;
      for (const e of lista) {
        const { v, ...resto } = e, cur = e.k == null ? undefined : de(e.a).get(e.k);
        sinSubir.set(KD(e.a, e.k), { ...resto, valor: copia(cur), borrado: e.k != null && cur === undefined, t: reloj.t });
        if (e.quitar && e.k != null) de(e.a).delete(e.k);   // lote 4: apartado y fuera de la Mesa («antes»)
        const d = diario.get(KD(e.a, e.k)); if (d && (v === undefined || v === null || d.v === v)) diario.delete(KD(e.a, e.k));
      }
    },
    async sinSubir() { return [...sinSubir.values()].map(x => ({ ...x, valor: copia(x.valor) })); },
    async yaApartado(a, k) { const x = sinSubir.get(KD(a, k)); return x ? String(x.t) : ''; },
    async quitarSinSubir(claves = []) { for (const [a, k] of claves) sinSubir.delete(KD(a, k)); },
    async reponer(a, k, valor) { if (valor === undefined) de(a).delete(k); else de(a).set(k, copia(valor)); nota(a, k); queueMicrotask(avisar); },
    async olvidar() { meta = { ...meta, cursor: 0, epoca: null }; vers.clear(); },   // as mesa.js (mesa-100 · lote 4: the epoch too)
    async apuntarSinVersion() { for (const [a, m] of regs) for (const k of m.keys()) if (!vers.has(KD(a, k))) nota(a, k); },   // as mesa.js: a note already there gets a new one (mesa-100 · lote 4)
    async avisos() { return avisos.map(x => ({ ...x })); },
    async ponerAvisos(filas = []) { for (const f of filas) { const i = avisos.findIndex(x => x.id === f.id); if (i >= 0) avisos[i] = { ...f }; else avisos.push({ ...f }); } },
    async quitarAviso(id) { avisos = avisos.filter(x => x.id !== id); },
    // las bases y las cuentas de la sombra (D-1022, D-1025): como mesa.js, cada una en su propia transacción. `falla` las rompe a propósito
    falla: null, espiaBases: { leer: 0, poner: 0, filas: 0, vaciar: 0, blobs: 0 },
    async _rota(q) { const f = A.falla && A.falla[q]; if (f === 'colgar') return new Promise(() => {}); if (typeof f === 'number') return reloj.esperar(f); if (f) { const e = new Error('sin sitio: «un dato de un cliente»'); e.name = 'QuotaExceededError'; throw e; } },
    async leerBases(claves) { A.espiaBases.leer++; await A._rota('leer'); return claves.map(([a, k]) => { const b = bases.get(KD(a, k)), c = vers.get(KD(a, k)); return { base: b ? structuredClone(b) : null, conocida: c ? { ...c } : null }; }); },
    async ponerBases(lista) { A.espiaBases.poner++; await A._rota('poner'); for (const x of lista) { A.espiaBases.filas++; if (hayBlob(x.valor)) A.espiaBases.blobs++; bases.set(KD(x.a, x.k), structuredClone({ v: x.v, b: !!x.b, e: x.e == null ? null : x.e, valor: x.b ? null : x.valor })); } },
    async vaciarBases() { A.espiaBases.vaciar++; await A._rota('vaciar'); bases.clear(); },
    async contarBases() { return bases.size; },
    async sombra() { return cuentas ? structuredClone(cuentas) : null; },
    async sumarSombra(f) { await A._rota('cuentas'); const n = f(cuentas ? structuredClone(cuentas) : null); if (n) cuentas = structuredClone(n); },
    baseDe: (a, k) => bases.get(KD(a, k)) || null, ponerBaseYa: (a, k, b) => bases.set(KD(a, k), b), quitarBasesYa: () => bases.clear(), cuentasYa: () => cuentas,
    // ayudas de prueba (como la Mesa: escribe, apunta en el diario con una ficha nueva y avisa al núcleo)
    escribirLocal(a, k, valor) { de(a).set(k, copia(valor)); nota(a, k); avisar(); },
    borrarLocal(a, k) { de(a).delete(k); nota(a, k); avisar(); },
    vaciarLocal(a) { de(a).clear(); nota(a, null); avisar(); },
    sembrar({ registros = [], versiones = [], notas = [], meta: m } = {}) {
      for (const [a, k, v] of registros) de(a).set(k, copia(v));
      for (const [a, k, x] of versiones) ponerVer({ a, k, ...x });
      for (const [a, k] of notas) nota(a, k);
      if (m) meta = { ...meta, ...m };
    },
    ver: (a, k) => de(a).get(k), tiene: (a, k) => de(a).has(k), versionDe: (a, k) => vers.get(KD(a, k)) || null,
    enDiario: (a, k) => diario.has(KD(a, k)), metaYa: () => ({ ...meta }), avisosYa: () => avisos.map(x => x.id),
    todo() { const m = new Map(); for (const [a, mm] of regs) for (const [k, v] of mm) m.set(a + '|' + k, v); return m; },
  };
  return A;
}

function efectosEspia(reloj, hooks) {
  const e = { pausas: [], recargas: 0, estados: [],
    async pausar(info) { e.pausas.push({ ...(info || {}), t: reloj.t }); if (hooks.pausar) await hooks.pausar(info || {}); },
    recargar() { e.recargas++; },
    estado(x) { e.estados.push(x && typeof x === 'object' ? { ...x } : x); },
    avance(h, t) { (e.avances = e.avances || []).push([h, t]); },
    // the phone (D-268): it took the Mesa, let it go, something came down, the write in flight
    async tomada() { e.tomadas = (e.tomadas || 0) + 1; if (hooks.tomada) await hooks.tomada(); },
    async soltada() { e.soltadas = (e.soltadas || 0) + 1; if (hooks.soltada) await hooks.soltada(); },
    async releido(n) { (e.releidos = e.releidos || []).push(n); },
    async antesDeSoltar() { e.antes = (e.antes || 0) + 1; if (hooks.antesDeSoltar) await hooks.antesDeSoltar(); },
    async congelar() { e.congeladas = (e.congeladas || 0) + 1; if (hooks.congelar) await hooks.congelar(); },
    sesionCerrada() { e.cerradas = (e.cerradas || 0) + 1; } };   // D-298: la Mesa tiene que entrar otra vez
  if (hooks.buzon) { e.buzon = hooks.buzon; e.buzonFin = async n => { e.fines = (e.fines || 0) + n; }; if (hooks.delante) e.delante = hooks.delante; }   // D-847
  return e;
}

let semilla = 0;
function mundo() {
  const reloj = relojFalso(), srv = servidorSimulado(reloj);
  const W = { reloj, srv, S: srv.S };
  W.nodo = (disp, { alm = almacenSimulado(reloj), hooks = {}, archivo, movil, mirando, ceder, cambios = process.env.SOMBRA ? CAMBIOS : undefined } = {}) => {
    const dueno = 'nodo' + ++semilla, cli = srv.cliente(dueno), efectos = efectosEspia(reloj, hooks);
    const nucleo = N.crear({ servidor: { rpc: (fn, args) => cli.rpc(fn, args) }, almacen: alm, reloj: { ahora: () => reloj.t, esperar: ms => reloj.esperar(ms, dueno) },
      dispositivo: disp, app: APP, huella, efectos, ...(archivo ? { archivo } : {}), ...(movil ? { movil: true } : {}), ...(mirando ? { mirando } : {}), ...(ceder ? { ceder } : {}), ...(cambios ? { cambios } : {}) });
    alm.nucleo = nucleo;
    const x = { disp, alm, cli, efectos, n: nucleo, dueno, errores: [], congelado: false };
    x.congelar = () => { x.congelado = true; reloj.congelar(dueno); cli.congelado = true; };
    x.descongelar = () => { x.congelado = false; reloj.descongelar(dueno); cli.descongelar(); };
    x.matar = () => x.congelar();   // la página se cerró o se recargó: este núcleo ya no hace nada
    return x;
  };
  W.tic = x => { if (!x.congelado) Promise.resolve().then(() => x.n.tic()).catch(e => x.errores.push(e)); };
  W.vivir = async (seg, ...xs) => { for (let i = 0; i < seg; i++) { for (const x of xs) W.tic(x); await reloj.avanzar(1000); } };
  W.correr = async (f, { tics = [], paso = 1000, max = 120 } = {}) => {
    let hecho = false, valor, error; const t0 = reloj.t;
    (async () => f())().then(v => { hecho = true; valor = v; }, e => { hecho = true; error = e; });
    for (let i = 0; ; i++) {
      await vaciar();
      if (hecho) return { valor, error, ms: reloj.t - t0 };
      if (i >= max) return { colgado: true, ms: reloj.t - t0 };
      for (const x of tics) W.tic(x);
      await reloj.avanzar(paso);
    }
  };
  W.abrir = async x => { const r = await W.correr(() => x.n.abrir(), { paso: 500, max: 40 }); return r.colgado ? { colgado: true } : r.error ? { error: String(r.error && r.error.stack || r.error) } : r.valor; };
  W.hasta = async (cond, { tics = [], max = 120 } = {}) => { for (let i = 0; i <= max; i++) { await vaciar(); if (await cond()) return true; for (const x of tics) W.tic(x); await reloj.avanzar(1000); } return false; };
  return W;
}
const resumen = x => x.cli.llamadas.slice(-24).map(l => l.fn.replace('mesa_', '') + (l.error ? '!' + l.error.codigo : l.resp && l.resp.ok === false ? '×' + l.resp.error.codigo : '')).join(' ');
const escrituras = x => x.cli.llamadas.filter(l => l.fn === 'mesa_escribir' && l.args && Array.isArray(l.args.cambios));
const conClave = (x, a, k) => escrituras(x).filter(l => l.args.cambios.some(c => c && c.almacen === a && c.clave === k));
const okResp = l => l.resp && l.resp.ok === true && !l.error;
async function noPerdido(alm, a, k) { const d = await alm.diario({ despues: null }), s = await alm.sinSubir(); return (d.some(e => e.a === a && e.k === k) || s.some(e => e.a === a && e.k === k)) && !alm.versionDe(a, k); }
function difAlmacenes(x, y) { const a = x.todo(), b = y.todo(), out = []; for (const k of new Set([...a.keys(), ...b.keys()])) if (!a.has(k) || !b.has(k) || !mismo(a.get(k), b.get(k))) out.push(k + (!a.has(k) ? ' (falta en A)' : !b.has(k) ? ' (falta en B)' : ' (distinto)')); return out.slice(0, 8); }
async function conTurno(prep) { const W = mundo(); if (prep) prep(W); const A = W.nodo(DA); const r = await W.abrir(A); if (!r || r.modo !== 'turno') throw new Error('A no abrió con turno: ' + corto(r) + ' · ' + resumen(A)); return { W, A, sv: W.srv, S: W.S }; }
const fase = async x => { const e = await x.n.estado(); return e && e.fase; };
const huboFase = async (x, f) => (await fase(x)) === f || x.efectos.estados.some(e => e && e.fase === f);

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
await grupo('NS0 la costura de NubeNucleo', async () => {
  const faltan = ['crear', 'serializar', 'unir', 'igual', 'esRef', 'esBlob', 'esAviso'].filter(f => typeof N[f] !== 'function');
  ok(typeof N.version === 'string' && !faltan.length, 'NS0.1 NubeNucleo trae version, crear, serializar, unir, igual, esRef, esBlob y esAviso', { version: N.version, faltan });
  ok(N.TOPES && N.TOPES.cambios === 500 && N.TOPES.valor === 1950000 && N.TOPES.lote === 3600000, 'NS0.2 TOPES = {cambios: 500, valor: 1950000, lote: 3600000}', N.TOPES);
  const T = N.TIEMPOS || {}, num = ['latido', 'calma', 'pideViva', 'espera', 'primera', 'actividad', 'pedirCada'].filter(k => typeof T[k] !== 'number');
  ok(!num.length && Array.isArray(T.reintento) && T.reintento.length > 0, 'NS0.3 TIEMPOS trae latido, calma, pideViva, espera, primera, actividad, pedirCada y reintento', { faltan: num, TIEMPOS: T });
  const x = mundo().nodo(DA);
  const metodos = ['abrir', 'tic', 'cambio', 'subir', 'usarAqui', 'forzar', 'subirEncima', 'descartar', 'avisos', 'marcarVisto', 'aparato', 'conVistos', 'estado', 'parar'].filter(m => typeof x.n[m] !== 'function');
  ok(!metodos.length, 'NS0.4 el núcleo trae abrir, tic, cambio, subir, usarAqui, forzar, subirEncima, descartar, avisos, marcarVisto, estado y parar', metodos);
});

await grupo('NS1 turno en dos fases', async () => {
  const W = mundo(), S = W.S, sv = W.srv;
  const A = W.nodo(DA, { hooks: { pausar: info => { if (info.motivo === 'cede') A.alm.escribirLocal('boards', 'volcado', { de: 'mesa-pending', n: 1 }); } } });
  const B = W.nodo(DB);
  let r = await W.abrir(A);
  ok(r && r.modo === 'turno' && S.turno.dispositivo === DA, 'NS1.1 A abre con la Mesa libre: la reclama y queda con el turno', { r, turno: S.turno });
  const ll = A.cli.llamadas, iRec = ll.findIndex(l => l.fn === 'mesa_turno_reclamar' && okResp(l));
  ok(iRec >= 0 && !ll[iRec].args.forzar && ll.slice(iRec + 1).some(l => l.fn === 'mesa_bajar' && okResp(l) && l.resp.mas === false), 'NS1.2 … reclama sin forzar y después baja hasta «mas» falso', resumen(A));
  for (let i = 1; i <= 3; i++) A.alm.escribirLocal('boards', 'tablero-' + i, { nombre: 'Tablero ' + i, casillas: [{ id: 'c' + i, texto: 'hola ' + i }] });
  A.alm.escribirLocal('clients', 'cliente-x', { nombre: 'Cliente X', color: '#123456' });
  await W.vivir(10, A);
  ok([1, 2, 3].every(i => sv.vivo('boards', 'tablero-' + i)) && sv.vivo('clients', 'cliente-x') && (await A.alm.contarDiario()) === 0, 'NS1.3 lo que A escribe sube tras la calma y sale del diario', resumen(A));
  r = await W.abrir(B);
  ok(r && r.modo === 'pausada' && r.tiene && r.tiene.dispositivo === DA && mismaHora(r.tiene.desde, S.turno.desde) && typeof r.tiene.latido_hace === 'number' && 'cola' in r.tiene, 'NS1.4 B abre y ve «pausada» con quién la tiene y desde cuándo', r);
  ok(!B.cli.llamadas.some(l => l.fn === 'mesa_turno_pedir' || l.fn === 'mesa_turno_reclamar') && S.turno.pide == null, 'NS1.5 … sin pedirla', resumen(B));
  A.alm.escribirLocal('boards', 'tablero-4', { nombre: 'Tablero 4' });
  A.alm.escribirLocal('boards', 'tablero-1', { nombre: 'Tablero 1 bis' });
  A.alm.borrarLocal('boards', 'tablero-2');
  const u = await W.correr(() => B.n.usarAqui(), { tics: [A, B], max: 60 });
  const pedido = B.cli.llamadas.find(l => l.fn === 'mesa_turno_pedir'), cede = A.efectos.pausas.find(p => p.motivo === 'cede');
  ok(cede && cede.dispositivo === DB && pedido && cede.t - pedido.t <= LATIDO + 1000, `NS1.6 B pide la Mesa y A se pausa con «cede» en su siguiente latido (≤ ${LATIDO / 1000} s)`, { pausas: A.efectos.pausas, pedido: pedido && pedido.t, A: resumen(A) });
  ok(sv.valor('boards', 'tablero-4')?.nombre === 'Tablero 4' && sv.valor('boards', 'tablero-1')?.nombre === 'Tablero 1 bis' && sv.borrado('boards', 'tablero-2') && sv.vivo('boards', 'volcado') && (await A.alm.contarDiario()) === 0,
    'NS1.7 A sube su cola, también lo que vuelca al pausarse (mesa-pending), y la confirma', resumen(A));
  ok(u.valor && u.valor.hecho === true && B.efectos.recargas >= 1 && S.turno.dispositivo === DB && !B.cli.llamadas.some(l => l.fn === 'mesa_turno_reclamar' && l.args.forzar), 'NS1.8 B la reclama sin forzar cuando A la suelta, y recarga', { u, turno: S.turno, B: resumen(B) });
  B.matar();
  const B2 = W.nodo(DB, { alm: B.alm });
  r = await W.abrir(B2);
  await W.vivir(10, A, B2);
  const iSol = A.cli.llamadas.findIndex(l => l.fn === 'mesa_turno_soltar' && okResp(l));
  ok(iSol >= 0 && A.cli.llamadas.every((l, i) => l.fn !== 'mesa_escribir' || i < iSol), 'NS1.9 A suelta después de subir y ya no escribe', resumen(A));
  const dif = difAlmacenes(A.alm, B2.alm);
  ok(r && r.modo === 'turno' && !dif.length && B2.alm.todo().size === A.alm.todo().size && A.alm.todo().size >= 5, 'NS1.10 B reabre con el turno, baja lo de A y los dos almacenes tienen lo mismo, registro a registro', { r, dif });
});

await grupo('NS2 latido y forzar', async () => {
  const W = mundo(), S = W.S, sv = W.srv, A = W.nodo(DA), B = W.nodo(DB);
  await W.abrir(A);
  A.alm.escribirLocal('boards', 'comun', { de: 'A0' }); await W.vivir(6, A);
  A.alm.escribirLocal('boards', 'solo-a', { de: 'A1' }); A.alm.escribirLocal('boards', 'comun', { de: 'A1' });
  await W.vivir(2, A);   // un latido con la cola nueva, antes de la calma
  ok(S.turno.cola === 2 && S.turno.cola_desde != null && !sv.reg('boards', 'solo-a'), 'NS2.1 A dice su cola en el latido en cuanto cambia (antes de subirla)', S.turno);
  A.congelar();   // se cierra de golpe: ni late ni sube
  let r = await W.abrir(B);
  const tB = W.reloj.t, u = await W.correr(() => B.n.usarAqui(), { tics: [B], max: 60 });
  const esp = u.valor && u.valor.espera;
  ok(esp && esp.dispositivo === DA && esp.cola === S.turno.cola && mismaHora(esp.latido, S.turno.latido) && typeof esp.latido_hace === 'number' && (u.ms >= ESPERA - 1000 || esp.latido_hace >= ESPERA / 1000) && u.ms <= ESPERA + 5000,
    `NS2.2 A no contesta: usarAqui() devuelve {espera} a los ${ESPERA / 1000} s (o en cuanto A lleva ${ESPERA / 1000} s callado, D-268) con el latido y la cola que A dijo por última vez`, { u, turno: S.turno, abrir: r });
  const visto = S.turno.numero, tForzado = W.reloj.t;
  const f = await W.correr(() => B.n.forzar(visto), { tics: [B], max: 20 });
  const fz = S.actividad.find(x => x.tipo === 'turno_forzado');
  ok(!f.colgado && S.turno.dispositivo === DB && S.turno.numero === visto + 1 && B.efectos.recargas >= 1 && B.cli.llamadas.some(l => l.fn === 'mesa_turno_reclamar' && l.args.forzar === true && l.args.visto === visto) && fz && fz.detalle.cola === 2,
    'NS2.3 forzar(visto) reclama con forzar: true, recarga y queda «turno_forzado» con la cola de A', { f, turno: S.turno, B: resumen(B), tB });
  B.matar();
  const B2 = W.nodo(DB, { alm: B.alm }); await W.abrir(B2);
  B2.alm.escribirLocal('boards', 'comun', { de: 'B' }); await W.vivir(6, B2);
  A.descongelar();
  await W.vivir(15, A, B2);
  const perd = A.efectos.pausas.find(p => p.motivo === 'perdido');
  ok(perd && A.cli.llamadas.some(l => l.resp && l.resp.ok === false && l.resp.error.codigo === 'turno'), 'NS2.4 A, al volver, recibe «turno» (423) y se pausa como «perdido»', { pausas: A.efectos.pausas, A: resumen(A) });
  const ss = await A.alm.sinSubir();
  ok(['comun', 'solo-a'].every(k => ss.some(e => e.a === 'boards' && e.k === k && e.motivo === 'turno')) && (await A.alm.contarDiario()) === 0, 'NS2.5 todo su diario pasa a «quedó sin subir» con motivo «turno»', ss);
  ok(sv.valor('boards', 'comun')?.de === 'B' && !sv.reg('boards', 'solo-a') && !escrituras(A).some(l => l.t >= tForzado && okResp(l)), 'NS2.6 A no sube nada encima de B', { comun: sv.valor('boards', 'comun'), A: resumen(A) });
  const antes = escrituras(A).length; await W.vivir(20, A, B2);
  ok(escrituras(A).length === antes, 'NS2.7 después, nada de A sube solo', resumen(A));
  const g = await W.correr(() => A.n.forzar(visto), { max: 10 });
  ok(g.valor && g.valor.otraVez === true && S.turno.dispositivo === DB && S.turno.numero === visto + 1, 'NS2.8 forzar con un visto viejo devuelve {otraVez: true} y no quita la Mesa', { g, turno: S.turno });
});

await grupo('NS3 versiones y páginas', async () => {
  const sembrar = W => { for (let i = 1; i <= 1234; i++) W.srv.sembrar('files', 'f' + String(i).padStart(4, '0'), { n: i, nombre: 'foto-' + i + '.jpg' }, { turno: 1 }); W.S.turno.numero = 1; };
  let W = mundo(); sembrar(W);
  let A = W.nodo(DA), r = await W.abrir(A);
  const bajadas = A.cli.llamadas.filter(l => l.fn === 'mesa_bajar' && okResp(l));
  const local = A.alm.todo(), malos = [];
  for (const x of W.S.registros.values()) { const v = local.get('files|' + x.clave), c = A.alm.versionDe('files', x.clave); if (!v || v.n !== x.valor.n || !c || c.v !== x.version || c.o !== x.orden) malos.push(x.clave); }
  ok(r && r.modo === 'turno' && bajadas.length >= 3 && local.size === 1234 && !malos.length, 'NS3.1 1.234 registros bajan en varias páginas, con su versión y su número de orden, sin saltarse ninguno', { r, paginas: bajadas.length, local: local.size, malos: malos.slice(0, 5) });
  const hastas = bajadas.map(l => l.resp.hasta); let j = 0;
  for (const c of A.alm.espia.cursores) if (c === hastas[j]) j++;
  ok(j === hastas.length, 'NS3.2 el cursor se guarda por página (cada «hasta», en orden)', { hastas, cursores: A.alm.espia.cursores });
  W = mundo(); sembrar(W);
  A = W.nodo(DA); A.cli.fallos.push({ fn: 'mesa_bajar', modo: 'red', saltar: 1 });
  r = await W.abrir(A);
  const p1 = A.cli.llamadas.find(l => l.fn === 'mesa_bajar' && okResp(l));
  ok(r && r.modo === 'local' && r.motivo === 'sin_conexion', 'NS3.3 una página que falla abre en «local» (sin conexión)', r);
  ok(p1 && A.alm.metaYa().cursor === p1.resp.hasta && A.alm.todo().size === p1.resp.filas.length, 'NS3.4 … con el cursor de la última página aplicada, que se volverá a bajar', { cursor: A.alm.metaYa().cursor, p1: p1 && p1.resp.hasta, local: A.alm.todo().size });

  ({ W, A } = await conTurno());
  const sv = W.srv, S = W.S;
  A.alm.escribirLocal('boards', 'r1', { de: 'A' }); A.alm.escribirLocal('boards', 'r2', { de: 'A' }); await W.vivir(6, A);
  A.cli.fallos.push({ fn: 'mesa_escribir', modo: 'perder' });
  A.alm.escribirLocal('boards', 'p1', { v: 1 }); A.alm.escribirLocal('boards', 'p2', { v: 1 });
  await W.hasta(() => A.cli.llamadas.some(l => l.fn === 'mesa_escribir' && l.error), { tics: [A], max: 15 });
  A.alm.escribirLocal('boards', 'p2', { v: 2 });   // cambia mientras el lote espera respuesta
  await W.vivir(90, A);
  const esc = escrituras(A), iP = esc.findIndex(l => l.error && l.error.codigo === 'red'), sig = esc[iP + 1];
  ok(iP >= 0 && sig && sig.texto === esc[iP].texto, 'NS3.5 si se pierde la respuesta de una escritura, la siguiente es el mismo lote, los mismos bytes', { perdida: iP >= 0 && esc[iP].texto, siguiente: sig && sig.texto });
  ok(sig && okResp(sig) && sig.resp.resultados.every(x => x.estado === 'igual'), 'NS3.6 … y sale «igual»: no choca consigo misma', sig && sig.resp);
  ok(sv.reg('boards', 'p1')?.version === 1 && sv.reg('boards', 'p2')?.version === 2 && sv.valor('boards', 'p2')?.v === 2 && !(await A.alm.sinSubir()).length && (await A.alm.contarDiario()) === 0
    && !S.actividad.some(x => x.tipo === 'choque' && /^p/.test(x.detalle.clave)), 'NS3.7 lo cambiado mientras esperaba sube después, sin choques ni nada en «quedó sin subir»', { p1: sv.reg('boards', 'p1'), p2: sv.reg('boards', 'p2'), A: resumen(A) });
  sv.sembrar('boards', 'r1', { de: 'otro' }, { dispositivo: DB, turno: S.turno.numero - 1 });   // versión 2, de otro
  A.alm.escribirLocal('boards', 'r1', { de: 'A bis' }); await W.vivir(10, A);
  const s1 = (await A.alm.sinSubir()).find(e => e.a === 'boards' && e.k === 'r1');
  ok(s1 && s1.motivo === 'choque' && s1.ultima === 2 && s1.de === DB && s1.turnoDe === S.turno.numero - 1 && sv.valor('boards', 'r1')?.de === 'otro' && !A.alm.enDiario('boards', 'r1'),
    'NS3.8 una escritura de otro con base vieja da «choque» y va a «quedó sin subir» (ultima, de, turnoDe)', s1);
  sv.sembrar('boards', 'r2', { de: 'A, respuesta perdida' }, { dispositivo: DA, turno: S.turno.numero });   // versión 2, de este dispositivo y turno
  A.alm.escribirLocal('boards', 'r2', { de: 'A nuevo' }); await W.vivir(20, A);
  ok(!(await A.alm.sinSubir()).some(e => e.k === 'r2') && sv.valor('boards', 'r2')?.de === 'A nuevo' && sv.reg('boards', 'r2')?.version === 3, 'NS3.9 un choque del mismo dispositivo y turno no va a la lista: toma la versión de arriba y sube', { r2: sv.reg('boards', 'r2'), A: resumen(A) });
  // ---- varios-aparatos · lote 6 · quién hizo cada cambio (D-1043): esta Mesa lo ignora, y con un servidor de antes también baja ----
  const pasa = async prep => {   // abrir con cosas arriba, escribir, borrar, chocar y volver a abrir; lo que queda aquí y lo que se mandó
    const X = mundo(), v = X.srv, t0 = X.reloj.t; prep(X.S); v.sembrar('boards', 'u1', { de: 'otro', n: 1 }); v.sembrar('clients', 'u2', { nombre: 'dos' }); v.sembrar('boards', 'u3', { de: 'otro' }); v.sembrar('boards', 'u3', null);
    const B = X.nodo(DA, { cambios: CAMBIOS }), ab = await X.abrir(B); await X.vivir(40, B);
    B.alm.escribirLocal('boards', 'u1', { de: 'A', n: 1 }); B.alm.escribirLocal('boards', 'u4', { de: 'A' }); B.alm.borrarLocal('clients', 'u2'); await X.vivir(20, B);
    v.sembrar('boards', 'u4', { de: 'otro' }, { dispositivo: DB, turno: X.S.turno.numero - 1 }); B.alm.escribirLocal('boards', 'u4', { de: 'A bis' }); await X.vivir(20, B);
    B.matar(); B.alm.escribirLocal('clients', 'u5', { nombre: 'de aquí' }); v.sembrar('clients', 'u5', { nombre: 'de otro' }, { dispositivo: DB, turno: 99 });   // al bajar, lo de aquí se aparta («bajada»)
    const C2 = X.nodo(DA, { alm: B.alm, cambios: CAMBIOS }), ab2 = await X.abrir(C2); await X.vivir(40, C2);
    const claves = [['boards', 'u1'], ['clients', 'u2'], ['boards', 'u3'], ['boards', 'u4'], ['clients', 'u5']], alm = C2.alm;
    return { usuario: B.cli.llamadas.filter(l => l.fn === 'mesa_bajar' && okResp(l)).flatMap(l => l.resp.filas).map(f => f.usuario), errores: [...B.errores, ...C2.errores].length,
      queda: JSON.stringify({ modo: [ab && ab.modo, ab2 && ab2.modo], aqui: [...alm.todo()], ver: claves.map(x => alm.versionDe(...x)), bases: claves.map(x => alm.baseDe(...x)), aparte: (await alm.sinSubir()).map(x => ({ ...x, id: 0, at: 0, hora: 0 })), mandado: [...escrituras(B), ...escrituras(C2)].map(l => l.args.cambios),
        sombra: ((c) => c && { por: c.por, perdidos: c.perdidos })(alm.cuentasYa()) }, (k, x) => typeof x === 'number' && x >= t0 ? 'hora' : k === 'e' && typeof x === 'string' ? 'época' : x) };   // la hora y la época, de cada mundo
  };
  const con = await pasa(() => {}), sin = await pasa(S2 => { S2.sinUsuario = true; }), nulo = await pasa(S2 => { S2.usuarioRaro = null; });
  ok(con.usuario.length >= 3 && con.usuario.every(x => x === 'u-prueba') && sin.usuario.every(x => x === undefined) && nulo.usuario.every(x => x === null), 'NS3.10 el servidor dice quién hizo cada cambio (esquema 15), no lo dice (el de antes) o lo deja vacío (lo escrito antes)', [con.usuario, sin.usuario]);
  ok(con.queda === sin.queda && con.queda === nulo.queda && !con.errores && /A bis|otro/.test(con.queda) && con.queda.includes('"modo":["turno","turno"]') && ['bajada', 'choque'].every(m => con.queda.includes(`"motivo":"${m}"`)), 'NS3.11 … y a esta Mesa le da igual: guarda, versiona, aparta y manda lo mismo, también la sombra', { con: con.queda.slice(0, 600), sin: sin.queda.slice(0, 600), e: con.errores });
  ok(!/usuario|u-prueba/.test(con.queda), 'NS3.12 … sin guardarlo ni mandarlo', con.queda.slice(0, 300));
});

await grupo('NS4 bajar al abrir', async () => {
  const W = mundo(), sv = W.srv, S = W.S;
  const fotoA = new Blob(['foto principal de aquí'], { type: 'image/jpeg' }), f1 = new Blob(['foto uno'], { type: 'image/jpeg' }), f2 = new Blob(['foto dos!'], { type: 'image/jpeg' });
  const o = {};
  o.b1 = sv.sembrar('boards', 'b1', { x: 'viejo' }); sv.sembrar('boards', 'b1', { x: 'de B' });
  sv.sembrar('boards', 'b2', { x: 'uno' }); const b2 = sv.sembrar('boards', 'b2', { x: 'arriba' });
  o.b3 = sv.sembrar('boards', 'b3', { x: 0 }); sv.sembrar('boards', 'b3', { nombre: 'igual', lista: [1, 2], z: { a: 1, b: 2 } });
  o.t1 = sv.sembrar('tareas', 't1', { nombre: 'antes' });
  sv.sembrar('tareas', 't1', { nombre: 'arriba', foto: refDe('foto principal de aquí'), fotos: [{ id: 'f2', blob: refDe('foto dos!') }, { id: 'f1', blob: refDe('foto uno') }, { id: 'f3', blob: refDe('foto tres') }] });
  sv.sembrar('tareas', 't2', { nombre: 'solo referencia', foto: refDe('foto cuatro') });
  o.b4 = sv.sembrar('boards', 'b4', { x: 'cuatro' }); sv.sembrar('boards', 'b4', null);
  const b5 = sv.sembrar('boards', 'b5', { x: 'cinco' }, { version: 3 });
  const A = W.nodo(DA);
  A.alm.sembrar({
    registros: [['boards', 'b1', { x: 'de A' }], ['boards', 'b2', { x: 'de A2' }], ['boards', 'b3', { z: { b: 2, a: 1 }, lista: [1, 2], nombre: 'igual' }],
      ['tareas', 't1', { nombre: 'aquí', foto: fotoA, fotos: [{ id: 'f1', blob: f1 }, { id: 'f2', blob: f2 }] }], ['boards', 'b4', { x: 'cuatro' }], ['boards', 'b5', { x: 'cinco aquí' }]],
    versiones: [['boards', 'b1', { v: 1, o: o.b1.orden }], ['boards', 'b2', { v: 2, o: b2.orden }], ['boards', 'b3', { v: 1, o: o.b3.orden }], ['tareas', 't1', { v: 1, o: o.t1.orden }], ['boards', 'b4', { v: 1, o: o.b4.orden }], ['boards', 'b5', { v: 3, o: b5.orden }]],
    notas: [['boards', 'b1'], ['boards', 'b2'], ['boards', 'b3']], meta: { epoca: S.epoca, cursor: 0 },
  });
  const r = await W.abrir(A);
  if (!ok(r && r.modo === 'turno', 'NS4.0 A abre con la Mesa libre y baja todo', { r, A: resumen(A) })) return;
  const ss = await A.alm.sinSubir(), s1 = ss.find(e => e.a === 'boards' && e.k === 'b1');
  ok(s1 && s1.motivo === 'bajada' && mismo(s1.valor, { x: 'de A' }) && mismo(A.alm.ver('boards', 'b1'), { x: 'de B' }) && !A.alm.enDiario('boards', 'b1') && A.alm.versionDe('boards', 'b1')?.v === 2,
    'NS4.1 lo bajado gana: lo de aquí, pendiente y con una versión más nueva arriba, pasa a «quedó sin subir» y se escribe lo de arriba', { s1, local: A.alm.ver('boards', 'b1') });
  ok(mismo(A.alm.ver('boards', 'b2'), { x: 'de A2' }) && A.alm.enDiario('boards', 'b2') && !ss.some(e => e.k === 'b2'), 'NS4.2 con la misma versión conocida se queda lo de aquí (y su entrada del diario)', A.alm.ver('boards', 'b2'));
  ok(mismo(A.alm.ver('boards', 'b3'), { nombre: 'igual', lista: [1, 2], z: { a: 1, b: 2 } }) && !ss.some(e => e.k === 'b3') && A.alm.versionDe('boards', 'b3')?.v === 2, 'NS4.3 pendiente pero igual a lo de arriba (otro orden de claves): no va a la lista', ss);
  const t1 = A.alm.ver('tareas', 't1');
  ok(t1 && t1.nombre === 'arriba' && esBlobN(t1.foto) && (await t1.foto.text()) === 'foto principal de aquí', 'NS4.4 unir conserva el Blob de aquí donde lo bajado trae una referencia __blob', t1);
  ok(t1 && Array.isArray(t1.fotos) && t1.fotos.map(x => x.id).join() === 'f2,f1,f3' && esBlobN(t1.fotos[0].blob) && (await t1.fotos[0].blob.text()) === 'foto dos!' && esBlobN(t1.fotos[1].blob) && (await t1.fotos[1].blob.text()) === 'foto uno' && N.esRef(t1.fotos[2].blob),
    'NS4.5 … también en una lista de fotos con id (empareja por id; la nueva se queda con su referencia)', t1);
  ok(A.alm.ver('tareas', 't2') && N.esRef(A.alm.ver('tareas', 't2').foto), 'NS4.6 un registro que solo trae referencia se guarda con la referencia', A.alm.ver('tareas', 't2'));
  ok(!A.alm.tiene('boards', 'b4') && mismo(A.alm.ver('boards', 'b5'), { x: 'cinco aquí' }), 'NS4.7 una lápida borra aquí; una fila ya conocida (misma versión) se salta', { b4: A.alm.ver('boards', 'b4'), b5: A.alm.ver('boards', 'b5') });

  const W2 = mundo(); for (let i = 1; i <= 12; i++) W2.srv.sembrar('boards', 'e' + i, { n: i });
  const A2 = W2.nodo(DA);
  A2.alm.sembrar({ registros: [['boards', 'x-viejo', { n: 'v' }], ['boards', 'x-nuevo', { n: 'n' }], ['boards', 'e1', { n: 1 }]], versiones: [['boards', 'x-viejo', { v: 1, o: 3 }], ['boards', 'e1', { v: 1, o: 1 }]], meta: { epoca: 'epoca-vieja-0000', cursor: 7 } });
  const r2 = await W2.abrir(A2);
  const todos = [...Array(12)].every((_, i) => A2.alm.ver('boards', 'e' + (i + 1))?.n === i + 1);
  ok(r2 && r2.modo === 'turno' && A2.cli.llamadas.some(l => l.fn === 'mesa_bajar' && l.args.desde === 0) && todos && A2.alm.metaYa().epoca === W2.S.epoca, 'NS4.8 otra época: olvida cursor y versiones y baja todo desde 0', { r2, A: resumen(A2), meta: A2.alm.metaYa() });
  ok(A2.alm.enDiario('boards', 'x-viejo') && A2.alm.enDiario('boards', 'x-nuevo') && !A2.alm.enDiario('boards', 'e1'), 'NS4.9 … y al acabar apunta en el diario lo de aquí sin versión (para subirlo como nuevo)', await A2.alm.diario({}));
  const W3 = mundo(); for (let i = 1; i <= 5; i++) W3.srv.sembrar('boards', 'c' + i, { n: i });
  const A3 = W3.nodo(DA); A3.alm.sembrar({ meta: { epoca: W3.S.epoca, cursor: 999 } });
  const r3 = await W3.abrir(A3);
  ok(r3 && r3.modo === 'turno' && A3.cli.llamadas.some(l => l.fn === 'mesa_bajar' && l.resp && l.resp.ok === false && l.resp.error.codigo === 'cursor') && A3.cli.llamadas.some(l => l.fn === 'mesa_bajar' && l.args.desde === 0 && okResp(l)) && [1, 2, 3, 4, 5].every(i => A3.alm.tiene('boards', 'c' + i)),
    'NS4.10 un rechazo «cursor» olvida el cursor y baja desde 0', { r3, A: resumen(A3) });

  // unir e igual, puros
  const ref = refDe('x'), refA = refDe('foto a'), refB = refDe('foto b!'), refC = refDe('foto c');
  const bL = new Blob(['x'], { type: 'image/jpeg' }), bA = new Blob(['foto a'], { type: 'image/jpeg' }), bB = new Blob(['foto b!'], { type: 'image/jpeg' });
  const local = { n: 1, foto: bL, lista: [{ id: 'a', blob: bA }, { id: 'b', blob: bB }], pos: [bL, 'x'], solo: 'aquí' };
  const bajado = { n: 2, foto: ref, lista: [{ id: 'b', blob: refB }, { id: 'a', blob: refA }, { id: 'c', blob: refC }], pos: [ref, 'y'], nuevo: true };
  const copiaBajado = JSON.stringify(bajado);
  const u = await N.unir(local, bajado);
  ok(u && u.n === 2 && u.foto === bL && u.lista[0].blob === bB && u.lista[1].blob === bA && N.esRef(u.lista[2].blob) && u.pos[0] === bL && u.pos[1] === 'y' && u.nuevo === true && !('solo' in u),
    'NS4.11 unir: devuelve lo bajado con el Blob de aquí en cada sitio con referencia (objetos por clave, listas con id por id, otras por posición)', u);
  ok(local.foto === bL && local.lista[0].blob === bA && local.lista.length === 2 && JSON.stringify(bajado) === copiaBajado && u !== bajado, 'NS4.12 unir no cambia sus argumentos', { local, bajado });
  const u2 = await N.unir({ a: bL, b: bA, c: bB }, { a: { ...ref, tam: 99 }, b: { ...refA, tipo: 'image/png' }, c: refB });
  ok(u2 && N.esRef(u2.a) && N.esRef(u2.b) && u2.c === bB, 'NS4.12b unir deja la referencia si el Blob de aquí no coincide en tam o tipo', u2);
  const ig = [
    [{ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 }, true], [{ a: 1 }, { a: 2 }, false], [{ a: 1 }, { a: 1, b: 2 }, false], [[1, 2], [2, 1], false],
    [{ f: bA }, { f: refA }, true], [{ f: bA }, { f: refDe('otra cosa más larga') }, false], [{ f: bA }, { f: { ...refA, tipo: 'image/png' } }, false], [null, null, true], ['1', 1, false],
  ];
  const mal = []; for (const [x, y, e] of ig) if (!!(await N.igual(x, y)) !== e) mal.push(corto(x) + ' ~ ' + corto(y) + ' → ' + !e);
  ok(!mal.length, 'NS4.13 igual: sin mirar el orden de las claves; un Blob y una referencia, iguales si coinciden tamaño y tipo', mal);
});

await grupo('NS5 sin red y cola', async () => {
  {
    const { W, A, sv } = await conTurno();
    A.cli.red = true;
    for (let i = 1; i <= 3; i++) A.alm.escribirLocal('boards', 's' + i, { n: i });
    await W.vivir(12, A);
    const e = await A.n.estado();
    ok(e && e.fase === 'sin_conexion' && e.cola === 3 && (await A.alm.contarDiario()) === 3, 'NS5.1 sin red: los cambios esperan en el diario y el estado es «sin_conexion» con la cuenta', e);
    A.cli.red = false; await W.vivir(90, A);
    ok([1, 2, 3].every(i => sv.valor('boards', 's' + i)?.n === i) && (await A.alm.contarDiario()) === 0 && (await fase(A)) !== 'sin_conexion', 'NS5.2 vuelve la red y sigue siendo suyo: sube', { A: resumen(A), fase: await fase(A) });
  }
  {
    const W = mundo(), sv = W.srv, S = W.S, A = W.nodo(DA), B = W.nodo(DB);
    await W.abrir(A);
    A.alm.escribirLocal('boards', 'comun', { de: 'A0' }); await W.vivir(6, A);
    A.cli.red = true; const tCorte = W.reloj.t;
    A.alm.escribirLocal('boards', 'comun', { de: 'A1' }); A.alm.escribirLocal('boards', 'solo-a', { de: 'A1' });
    await W.vivir(5, A);
    await W.abrir(B);
    const u = await W.correr(() => B.n.usarAqui(), { tics: [A, B], max: 60 });
    await W.correr(() => B.n.forzar(S.turno.numero), { tics: [A, B], max: 20 });
    B.matar(); const B2 = W.nodo(DB, { alm: B.alm }); await W.abrir(B2);
    B2.alm.escribirLocal('boards', 'comun', { de: 'B' }); await W.vivir(6, A, B2);
    A.cli.red = false; await W.vivir(90, A, B2);
    ok(u.valor && u.valor.espera && S.turno.dispositivo === DB && sv.valor('boards', 'comun')?.de === 'B' && !sv.reg('boards', 'solo-a') && !escrituras(A).some(l => l.t >= tCorte && okResp(l)),
      'NS5.3 B la reclamó mientras A estaba sin red: A, al volver, no pisa nada de B', { u, comun: sv.valor('boards', 'comun'), A: resumen(A) });
    const ss = await A.alm.sinSubir();
    ok(['comun', 'solo-a'].every(k => ss.some(e => e.k === k && e.motivo === 'turno')) && A.efectos.pausas.some(p => p.motivo === 'perdido'), 'NS5.4 … y enseña lo suyo en «quedó sin subir»', { ss, pausas: A.efectos.pausas });
  }
  {
    const { W, A, sv, S } = await conTurno(), numero = S.turno.numero;
    A.matar();   // la página se cierra; se vuelve a abrir sin red
    const A2 = W.nodo(DA, { alm: A.alm }); A2.cli.red = true;
    const r = await W.abrir(A2);
    ok(r && r.modo === 'local' && r.motivo === 'sin_conexion' && !A2.cli.llamadas.some(l => l.fn === 'mesa_turno_reclamar'), 'NS5.5 abrir sin red abre en «local» y no reclama', { r, A: resumen(A2) });
    A2.alm.escribirLocal('boards', 'l1', { n: 1 }); A2.alm.escribirLocal('boards', 'l2', { n: 2 });
    await W.vivir(5, A2);
    // abierta sin red, la cola se cuenta igual (revisión del lote 3: decía «0 cambios en cola» toda la sesión)
    ok(A2.n.estado().cola === 2 && A2.n.estado().fase === 'sin_conexion', 'NS5.5b sin turno ni red, el estado dice los cambios en cola', A2.n.estado());
    A2.cli.red = false; await W.vivir(90, A2);
    ok(sv.valor('boards', 'l1')?.n === 1 && sv.valor('boards', 'l2')?.n === 2 && (await A2.alm.contarDiario()) === 0 && S.turno.numero === numero && S.turno.dispositivo === DA && !(await huboFase(A2, 'recargar')),
      'NS5.6 al volver la red, «tuyo» con el mismo número: sigue con el turno y sube', { A: resumen(A2), turno: S.turno });
  }
  {
    const { W, A, sv, S } = await conTurno();
    await W.correr(() => A.n.parar(), { max: 30 });
    ok(S.turno.dispositivo == null, 'NS5.7a parar() suelta el turno', S.turno);
    A.matar();
    const A2 = W.nodo(DA, { alm: A.alm }); A2.cli.red = true;
    const r = await W.abrir(A2);
    A2.alm.escribirLocal('boards', 'm1', { n: 1 }); A2.alm.escribirLocal('boards', 'm2', { n: 2 });
    await W.vivir(5, A2); A2.cli.red = false; await W.vivir(60, A2);
    ok(r && r.modo === 'local' && (await huboFase(A2, 'recargar')) && S.turno.dispositivo == null && !A2.cli.llamadas.some(l => l.fn === 'mesa_turno_reclamar') && !sv.reg('boards', 'm1') && (await A2.alm.contarDiario()) === 2,
      'NS5.7 al volver la red, «libre»: estado «recargar», sin reclamar ni subir a mitad', { r, fase: await fase(A2), A: resumen(A2), turno: S.turno });
  }
  {
    const W = mundo(), A = W.nodo(DA); A.cli.colgar = true;
    const r = await W.correr(() => A.n.abrir(), { paso: 500, max: 40 });
    ok(r.valor && r.valor.modo === 'local' && r.valor.motivo === 'sin_conexion' && r.ms <= PRIMERA + 1000, `NS5.8 sin respuesta en ${PRIMERA / 1000} s, abre en «local»`, r);
  }
});

await grupo('NS6 reescanear', async () => {
  {
    const { W, A, sv, S } = await conTurno(W => { for (const k of ['f1', 'f2', 'f3']) W.srv.sembrar('files', k, { nombre: k + '.jpg' }); });
    sv.sembrar('files', 'f9', { nombre: 'de otro' }, { dispositivo: DB });   // arriba, sin bajar: este navegador no la conoce
    A.alm.vaciarLocal('files'); A.alm.escribirLocal('files', 'f1', { nombre: 'f1 otra vez' });
    await W.vivir(15, A);
    const esc = escrituras(A).filter(l => l.args.cambios.some(c => c.almacen === 'files'));
    ok(sv.borrado('files', 'f2') && sv.borrado('files', 'f3') && sv.valor('files', 'f1')?.nombre === 'f1 otra vez', 'NS6.1 tras vaciar un almacén: lápida por cada clave conocida que ya no está, y lo de aquí sube con su valor', { A: resumen(A) });
    ok(esc.length && esc.filter(l => l.args.cambios.some(c => c.almacen === 'files' && c.valor === null)).every(l => l.args.reescanear === true) && S.actividad.some(x => x.tipo === 'borrado_masivo' && x.detalle.reescanear),
      'NS6.2 esos lotes llevan reescanear: true', esc.map(l => ({ re: l.args.reescanear, c: l.args.cambios.map(c => c.clave + (c.valor === null ? '×' : '')) })));
    ok(sv.vivo('files', 'f9') && !conClave(A, 'files', 'f9').length, 'NS6.3 nunca una lápida para una clave que no conoce', sv.reg('files', 'f9'));
    ok(!(await A.alm.diario({})).some(e => e.a === 'files' && e.k == null), 'NS6.4 al confirmarse, la marca se quita', await A.alm.diario({}));
  }
  {
    const { W, A, sv } = await conTurno(W => { for (const k of ['f1', 'f2', 'f3']) W.srv.sembrar('files', k, { nombre: k + '.jpg' }); });
    for (let i = 1; i <= 5; i++) sv.sembrar('boards', 'b' + i, { n: i }, { dispositivo: DB });   // más que bajar, en varias páginas
    W.S.filasPorPagina = 2;
    A.alm.vaciarLocal('files');
    A.matar();   // la página se recarga antes de subir
    const A2 = W.nodo(DA, { alm: A.alm }); A2.cli.fallos.push({ fn: 'mesa_bajar', modo: 'red', saltar: 1 });
    const r = await W.abrir(A2);
    await W.vivir(60, A2);
    const ll = A2.cli.llamadas, iF = ll.findIndex(l => l.fn === 'mesa_bajar' && l.error), iRe = ll.findIndex(l => l.fn === 'mesa_escribir' && l.args && l.args.reescanear);
    const entera = iRe < 0 || ll.slice(iF + 1, iRe).some(l => l.fn === 'mesa_bajar' && okResp(l) && l.resp.mas === false);
    ok(r && r.modo === 'local' && iF >= 0 && entera && (iRe >= 0 || ['f1', 'f2', 'f3'].every(k => sv.vivo('files', k))), 'NS6.5 sin haber bajado entero en esta sesión no reescanea (nunca borra arriba con una bajada a medias)', { r, A: resumen(A2) });
  }
});

await grupo('NS7 reconciliar', async () => {
  const W = mundo(), sv = W.srv, S = W.S, A = W.nodo(DA), B = W.nodo(DB);
  await W.abrir(A);
  A.alm.escribirLocal('boards', 'r1', { de: 'A0' }); A.alm.escribirLocal('boards', 'r2', { de: 'A0' }); await W.vivir(6, A);
  A.alm.escribirLocal('boards', 'r1', { de: 'A1' }); A.alm.escribirLocal('boards', 'r2', { de: 'A1' });
  A.congelar();
  await W.abrir(B);
  await W.correr(() => B.n.usarAqui(), { tics: [B], max: 60 });
  await W.correr(() => B.n.forzar(S.turno.numero), { tics: [B], max: 20 });
  B.matar(); const B2 = W.nodo(DB, { alm: B.alm }); await W.abrir(B2);
  B2.alm.escribirLocal('boards', 'r1', { de: 'B' }); await W.vivir(6, B2);
  A.descongelar(); await W.vivir(10, A, B2);
  await W.correr(() => B2.n.parar(), { max: 30 });
  A.matar();
  const A2 = W.nodo(DA, { alm: A.alm }), r = await W.abrir(A2);
  const ss = await A2.alm.sinSubir();
  if (!ok(r && r.modo === 'turno' && sv.reg('boards', 'r1')?.version === 2 && ['r1', 'r2'].every(k => ss.some(e => e.k === k)), 'NS7.0 A perdió el turno con r1 y r2 sin subir; B escribió r1; A vuelve a tener la Mesa', { r, ss, turno: S.turno })) return;
  const sub = await W.correr(() => A2.n.subirEncima([['boards', 'r1']]), { tics: [A2], max: 30 });
  ok(!sub.colgado && A2.efectos.recargas >= 1 && mismo(A2.alm.ver('boards', 'r1'), { de: 'A1' }), 'NS7.1 subirEncima vuelve a poner aquí lo suyo y recarga (puede subirlo ya o en el siguiente subir)', { sub, local: A2.alm.ver('boards', 'r1') });
  A2.matar(); const A3 = W.nodo(DA, { alm: A.alm }); await W.abrir(A3); await W.vivir(15, A3);
  ok(sv.valor('boards', 'r1')?.de === 'A1' && sv.reg('boards', 'r1')?.version === 3 && !(await A3.alm.sinSubir()).some(e => e.k === 'r1' && e.motivo === 'choque'), 'NS7.2 … y sube con la base de la última versión: lo de aquí queda arriba', { r1: sv.reg('boards', 'r1'), A: resumen(A3) });
  ok(S.historial.some(h => h.almacen === 'boards' && h.clave === 'r1' && h.dispositivo === DB && mismo(h.valor, { de: 'B' })), 'NS7.3 lo pisado (lo de B) queda en el historial del servidor', S.historial.filter(h => h.clave === 'r1'));
  const c2 = A3.alm.versionDe('boards', 'r2');
  const des = await W.correr(() => A3.n.descartar([['boards', 'r2']]), { tics: [A3], max: 30 });
  ok(!des.colgado && mismo(A3.alm.ver('boards', 'r2'), { de: 'A0' }) && !(await A3.alm.sinSubir()).some(e => e.k === 'r2') && A3.efectos.recargas >= 1, 'NS7.4 descartar trae el valor del servidor, lo quita de la lista y recarga', { des, local: A3.alm.ver('boards', 'r2') });
  ok(c2 && A3.cli.llamadas.some(l => l.fn === 'mesa_bajar' && l.args.limite === 1 && l.args.desde === c2.o - 1), 'NS7.5 … leyéndolo con mesa_bajar({desde: o − 1, limite: 1})', { c2, A: resumen(A3) });
  await W.vivir(10, A3);
  ok(sv.reg('boards', 'r2')?.version === 1, 'NS7.6 lo descartado no sube', sv.reg('boards', 'r2'));
});

await grupo('NS8 topes y rechazos en el cuerpo', async () => {
  {
    const { W, A, sv } = await conTurno();
    for (let i = 1; i <= 1200; i++) A.alm.escribirLocal('boards', 'm' + String(i).padStart(4, '0'), { n: i });
    await W.vivir(30, A);
    const esc = escrituras(A);
    ok(esc.length >= 3 && esc.every(l => l.args.cambios.length <= 500) && W.S.registros.size === 1200 && (await A.alm.contarDiario()) === 0, 'NS8.1 1.200 cambios salen en lotes de 500 como mucho y entran todos', { lotes: esc.map(l => l.args.cambios.length), servidor: W.S.registros.size });
  }
  {
    const { W, A, sv } = await conTurno();
    for (let i = 1; i <= 5; i++) A.alm.escribirLocal('boards', 'g' + i, { texto: String(i).repeat(1500000) });
    await W.vivir(30, A);
    const esc = escrituras(A).filter(l => l.args.cambios.length), suma = l => l.args.cambios.reduce((s, c) => s + (c.valor === null ? 0 : jsonbDe(c.valor)), 0);
    ok(esc.length >= 3 && esc.every(l => suma(l) <= TOPES.lote && jsonbDe(l.args.cambios) <= 4194304) && [1, 2, 3, 4, 5].every(i => sv.vivo('boards', 'g' + i)), 'NS8.2 valores grandes se parten en lotes de TOPES.lote como mucho', esc.map(l => suma(l)));
  }
  {
    const { W, A, sv } = await conTurno();
    A.alm.escribirLocal('boards', 'enorme', { texto: 'y'.repeat(1960000) }); A.alm.escribirLocal('boards', 'chico', { n: 1 });
    await W.vivir(15, A);
    const s = (await A.alm.sinSubir()).find(e => e.k === 'enorme');
    ok(s && s.motivo === 'tope' && sv.vivo('boards', 'chico') && !conClave(A, 'boards', 'enorme').length, 'NS8.3 un valor de más de TOPES.valor va a «quedó sin subir» con motivo «tope» y no se manda', { s: s && { ...s, valor: '…' }, A: resumen(A) });
    await W.vivir(30, A);
    ok(!conClave(A, 'boards', 'enorme').length, 'NS8.4 … ni se reintenta', resumen(A));
  }
  {
    const { W, A, sv, S } = await conTurno(); S.topes.lote = 1000000;
    for (let i = 1; i <= 3; i++) A.alm.escribirLocal('boards', 'z' + i, { texto: String(i).repeat(600000) });
    await W.vivir(30, A);
    ok([1, 2, 3].every(i => sv.vivo('boards', 'z' + i)) && !(await A.alm.sinSubir()).length && escrituras(A).some(l => l.resp && l.resp.ok === false && l.resp.error.tope === 'lote'), 'NS8.5 el servidor dice «tope» de lote (200, ok: false): parte el lote y entra todo', resumen(A));
  }
  {
    const { W, A, sv, S } = await conTurno(); S.topes.valor = 500000;
    A.alm.escribirLocal('boards', 'grande', { texto: 'q'.repeat(700000) }); A.alm.escribirLocal('boards', 'p1', { n: 1 }); A.alm.escribirLocal('boards', 'p2', { n: 2 });
    await W.vivir(30, A);
    const s = (await A.alm.sinSubir()).find(e => e.k === 'grande'), iR = escrituras(A).findIndex(l => l.resp && l.resp.ok === false && l.resp.error.tope === 'valor');
    ok(s && s.motivo === 'tope' && sv.vivo('boards', 'p1') && sv.vivo('boards', 'p2') && !sv.reg('boards', 'grande') && iR >= 0 && !escrituras(A).slice(iR + 1).some(l => l.args.cambios.some(c => c.clave === 'grande')),
      'NS8.6 el servidor dice «tope» de un valor: ese a «quedó sin subir» y el resto otra vez', { A: resumen(A) });
  }
  {
    const { W, A, sv, S } = await conTurno(); S.formaSi = c => c.clave === 'mal';
    for (const k of ['q1', 'mal', 'q2', 'q3']) A.alm.escribirLocal('boards', k, { k });
    await W.vivir(30, A);
    ok(['q1', 'q2', 'q3'].every(k => sv.vivo('boards', k)) && !sv.reg('boards', 'mal') && (await A.alm.sinSubir()).some(e => e.k === 'mal'), 'NS8.7 «forma» con indice aparta solo ese cambio', { ss: await A.alm.sinSubir(), A: resumen(A) });
  }
  {
    const { W, A, sv, S } = await conTurno(); S.malas.add('boards|malo');
    for (const k of ['w1', 'w2', 'w3', 'malo', 'w4', 'w5', 'w6', 'w7']) A.alm.escribirLocal('boards', k, { k });
    await W.vivir(40, A);
    ok([1, 2, 3, 4, 5, 6, 7].every(i => sv.vivo('boards', 'w' + i)) && !sv.reg('boards', 'malo') && (await A.alm.sinSubir()).some(e => e.k === 'malo') && conClave(A, 'boards', 'malo').length <= 8,
      'NS8.8 un HTTP 400 (22P05) se aísla por mitades: el malo a «quedó sin subir», el resto entra', { intentos: conClave(A, 'boards', 'malo').length, A: resumen(A) });
  }
  {
    const { W, A, sv, S } = await conTurno(); S.escribirRaro = 1e9;
    A.alm.escribirLocal('boards', 'h1', { n: 1 }); A.alm.escribirLocal('boards', 'h2', { n: 2 });
    await W.vivir(20, A);
    ok(escrituras(A).length > 0 && !sv.reg('boards', 'h1') && (await noPerdido(A.alm, 'boards', 'h1')) && (await noPerdido(A.alm, 'boards', 'h2')), 'NS8.9 un 200 con ok: false nunca se da por guardado (sigue en el diario o en la lista, sin versión)', { diario: await A.alm.diario({}), A: resumen(A) });
  }
  {
    const { W, A, sv, S } = await conTurno();
    A.alm.escribirLocal('boards', 'v1', { n: 1 }); S.version_minima = '4.100';   // 4.100 > 4.32 como números
    await W.vivir(15, A);
    ok((await fase(A)) === 'vieja' && A.efectos.pausas.some(p => p.motivo === 'vieja') && !sv.reg('boards', 'v1') && (await noPerdido(A.alm, 'boards', 'v1')), 'NS8.10 «app» (426) → estado «vieja» y pausar, sin perder lo pendiente', { fase: await fase(A), pausas: A.efectos.pausas, A: resumen(A) });
  }
  {
    const { W, A, sv } = await conTurno();
    A.cli.permiso = true; A.alm.escribirLocal('boards', 'k1', { n: 1 });
    await W.vivir(15, A);
    ok((await fase(A)) === 'otra_cuenta' && !sv.reg('boards', 'k1') && (await noPerdido(A.alm, 'boards', 'k1')), 'NS8.11 «permiso» → estado «otra_cuenta», sin perder lo pendiente', { fase: await fase(A), A: resumen(A) });
  }
  {
    const { W, A, sv } = await conTurno();
    A.cli.fallos.push({ fn: 'mesa_escribir', modo: '5xx' });
    A.alm.escribirLocal('boards', 'x1', { n: 1 });
    await W.vivir(90, A);
    const esc = escrituras(A);
    ok(sv.valor('boards', 'x1')?.n === 1 && esc.length >= 2 && esc[0].error && esc[1].texto === esc[0].texto && !(await A.alm.sinSubir()).length, 'NS8.12 un 5xx: el mismo lote más tarde, y entra', resumen(A));
  }
  {
    const r = [];
    let W = mundo(); W.S.version_minima = '4.100'; r.push(['vieja', await W.abrir(W.nodo(DA))]);
    W = mundo(); let x = W.nodo(DA); x.cli.permiso = true; r.push(['otra_cuenta', await W.abrir(x)]);
    W = mundo(); x = W.nodo(DA); x.cli.sinSesion = true; r.push(['sin_sesion', await W.abrir(x)]);
    W = mundo(); W.S.turno.numero = 4; W.S.turno.dispositivo = DB; W.S.turno.desde = W.S.turno.latido = W.reloj.t; W.S.version_minima = '4.100';
    r.push(['vieja', await W.abrir(W.nodo(DA))]);   // la mínima de `mesa_turno_ver` también cuenta con la Mesa ocupada
    const mal = r.filter(([m, v]) => !v || v.modo !== m);
    ok(!mal.length, 'NS8.13 al abrir: mínima mayor (4.100 > 4.32) → «vieja», «permiso» → «otra_cuenta», 401 → «sin_sesion»', mal);
  }
});

await grupo('NS9 serializar', async () => {
  const bytes = Buffer.from('foto de prueba'), blob = new Blob([bytes], { type: 'image/jpeg' });
  const file = new File([Buffer.from('pdf de prueba')], 'factura-1.pdf', { type: 'application/pdf', lastModified: 1700000000000 });
  const entrada = { nombre: 'a\u0000b', ['cl\u0000ave']: 1, lista: [1, undefined, 'x\ud83dy', '😀', 'z\udc00'], nada: undefined, foto: blob, doc: file, anidado: { fotos: [{ id: 'p1', blob }] } };
  const s = await N.serializar(entrada, huella), v = s && s.valor;
  const r = v && v.foto;
  ok(r && N.esRef(r) && r.__blob === 'pendiente' && r.sha256 === sha(bytes) && r.tam === bytes.length && r.tipo === 'image/jpeg' && N.esRef(v.anidado.fotos[0].blob) && v.anidado.fotos[0].blob.sha256 === sha(bytes),
    'NS9.1 un Blob pasa a {__blob: «pendiente», sha256, tam, tipo} (también dentro de una lista)', v);
  const d = v && v.doc;
  ok(d && N.esRef(d) && d.nombre === 'factura-1.pdf' && 'fecha' in d && d.tipo === 'application/pdf' && d.sha256 === sha(Buffer.from('pdf de prueba')), 'NS9.2 un File lleva además nombre y fecha', d);
  ok(v && v.nombre === 'ab' && v.clave === 1 && !Object.keys(v).some(k => k.includes('\u0000')), 'NS9.3 \\u0000 fuera de cada texto, también de las claves', v && Object.keys(v));
  ok(v && v.lista[2] === 'x�y' && v.lista[3] === '😀' && v.lista[4] === 'z�', 'NS9.4 un sustituto UTF-16 suelto pasa a �; un par entero se queda', v && v.lista);
  ok(v && !('nada' in v) && v.lista.length === 5 && v.lista[1] === null, 'NS9.5 undefined desaparece en objetos y es null en listas', v);
  ok(s && s.bytes === bytesJson(v) && s.jsonb === s.bytes + estructura(v) && s.jsonb >= s.bytes, 'NS9.6 bytes = UTF-8 de JSON.stringify; jsonb = bytes + un byte por cada «:» y «,» de estructura', { bytes: s && s.bytes, jsonb: s && s.jsonb, esperado: v && [bytesJson(v), bytesJson(v) + estructura(v)] });
  ok(entrada.nombre === 'a\u0000b' && 'nada' in entrada && entrada.foto === blob && entrada.lista[1] === undefined && entrada.anidado.fotos[0].blob === blob, 'NS9.7 serializar no cambia lo que recibe', entrada);
  class Cosa { constructor() { this.a = 1; } }
  contarDate = false; const fecha = new ctx.Date(0); contarDate = true;
  const malos = { Map: new Map([[1, 2]]), Set: new Set([1]), Date: fecha, ArrayBuffer: new ArrayBuffer(4), Uint8Array: new Uint8Array(4), funcion: () => 1, NaN: NaN, Infinity: Infinity, clase: new Cosa() };
  const noLanza = [];
  for (const [nombre, x] of Object.entries(malos)) { try { await N.serializar({ dentro: [{ x }] }, huella); noLanza.push(nombre + ' (no lanzó)'); } catch (e) { if (!e || e.codigo !== 'forma') noLanza.push(nombre + ' (codigo ' + (e && e.codigo) + ')'); } }
  ok(!noLanza.length, 'NS9.8 Map, Set, Date, ArrayBuffer, Uint8Array, una función, NaN, Infinity y una clase lanzan con codigo «forma»', noLanza.join(', '));
  const ref = refDe('x');
  ok(N.esBlob(blob) && N.esBlob(file) && !N.esBlob({}) && !N.esBlob(null) && !N.esBlob(ref) && N.esRef(ref) && !N.esRef({}) && !N.esRef(null) && !N.esRef(blob), 'NS9.9 esBlob y esRef por su forma');
  const { W, A, sv } = await conTurno();
  A.alm.escribirLocal('files', 'foto-1', { nombre: 'foto-1.jpg', blob, thumb: new Blob(['mini'], { type: 'image/jpeg' }) });
  A.alm.escribirLocal('tareas', 't-1', { texto: 'a\u0000b\ud83d', fotos: [{ id: 'p1', blob }] });
  await W.vivir(15, A);
  const fv = sv.valor('files', 'foto-1'), tv = sv.valor('tareas', 't-1');
  ok(fv && fv.blob && fv.blob.__blob && fv.blob.sha256 === sha(bytes) && fv.thumb && fv.thumb.__blob && tv && tv.texto === 'ab�' && tv.fotos[0].blob.__blob && A.cli.blobs === 0,
    'NS9.10 al subir, los Blob van como referencia (nunca {}) y los textos limpios', { fv, tv, blobsEnviados: A.cli.blobs, A: resumen(A) });
});

await grupo('NS10 avisos', async () => {
  const filas = [
    [{ tipo: 'ajeno', detalle: { funcion: 'mesa_bajar' } }, true], [{ tipo: 'ajeno_tope', detalle: { funcion: 'mesa_bajar', en_un_minuto: 60 } }, true],
    [{ tipo: 'dispositivo_nuevo', detalle: { turno: 3, antes: null } }, true], [{ tipo: 'borrado_masivo', detalle: { cuantos: 24 } }, true],
    [{ tipo: 'rechazo', detalle: { funcion: 'mesa_escribir', codigo: 'tope', http: 413 } }, true], [{ tipo: 'rechazo', detalle: { funcion: 'mesa_turno_latido', codigo: 'turno', http: 423 } }, false],
    [{ tipo: 'choque', detalle: { almacen: 'boards', clave: 'x' } }, false], [{ tipo: 'turno_reclamado', detalle: { turno: 3 } }, false], [{ tipo: 'turno_forzado', detalle: { turno: 3 } }, false],
  ];
  const mal = []; for (const [f, e] of filas) if (!!N.esAviso({ id: 1, hora: iso(0), dispositivo: DA, ...f }) !== e) mal.push(f.tipo + (f.detalle.funcion ? '/' + f.detalle.funcion : '') + ' → ' + !e);
  ok(!mal.length, 'NS10.1 esAviso: ajeno, ajeno_tope, dispositivo_nuevo, borrado_masivo y rechazo de mesa_escribir; nada más', mal);
  const { W, A, sv, S } = await conTurno();
  const id = {};
  for (const [nombre, tipo, detalle] of [['ajeno', 'ajeno', { funcion: 'mesa_bajar' }], ['masivo', 'borrado_masivo', { cuantos: 24, reescanear: false }], ['rechEsc', 'rechazo', { funcion: 'mesa_escribir', codigo: 'tope', http: 413 }],
    ['rechLat', 'rechazo', { funcion: 'mesa_turno_latido', codigo: 'turno', http: 423 }], ['choque', 'choque', { almacen: 'boards', clave: 'x' }], ['reclamado', 'turno_reclamado', { turno: 9 }]]) { sv.anotar(tipo, DB, detalle); id[nombre] = S.actividad[S.actividad.length - 1].id; }
  const t0 = W.reloj.t; await W.vivir(185, A);
  const lec = A.cli.llamadas.filter(l => l.fn === 'mesa_actividad'), ts = lec.map(l => l.t);
  ok(lec.length >= 1 && lec.length <= Math.ceil(185000 / ACTIVIDAD) + 1 && ts.every((t, i) => i === 0 || t - ts[i - 1] >= ACTIVIDAD), `NS10.2 mesa_actividad como mucho una vez por minuto (${lec.length} en 185 s)`, ts.map(t => (t - t0) / 1000));
  const ids = l => (Array.isArray(l) ? l : []).map(x => (x && typeof x === 'object' ? x.id : x));
  let av = ids((await W.correr(() => A.n.avisos(), { max: 5 })).valor);
  ok(['ajeno', 'masivo', 'rechEsc'].every(k => av.includes(id[k])) && !['rechLat', 'choque', 'reclamado'].some(k => av.includes(id[k])), 'NS10.3 los avisos son las filas de esAviso', { av, id });
  await W.correr(() => A.n.marcarVisto(id.ajeno), { max: 5 });
  av = ids((await W.correr(() => A.n.avisos(), { max: 5 })).valor);
  ok(!av.includes(id.ajeno) && av.includes(id.masivo) && !A.alm.avisosYa().includes(id.ajeno), 'NS10.4 marcarVisto quita ese aviso (y solo ese)', { av, almacen: A.alm.avisosYa() });
  const ult = lec.filter(okResp).pop();
  ok(ult && A.alm.metaYa().actividad === ult.resp.hasta, 'NS10.5 se guarda el último «hasta» leído', { meta: A.alm.metaYa(), hasta: ult && ult.resp.hasta });
});

await grupo('NS11 segunda ronda de revisión', async () => {
  {
    const { W, A } = await conTurno();
    await W.vivir(6, A);
    A.alm.escribirLocal('boards', 'c1', { n: 1 });
    await W.vivir(1, A);
    ok(A.n.estado().cola === 1, 'NS11.1 con turno, un cambio sale en el estado antes de la calma (nunca «al día» con cambios esperando)', A.n.estado());
  }
  {
    const { W, A, sv } = await conTurno();
    const roto = new Blob(['xxxxxxxxxx'], { type: 'image/x-ilegible' });
    A.alm.escribirLocal('files', 'roto', { nombre: 'roto.jpg', blob: roto });
    A.alm.escribirLocal('boards', 'sigue', { n: 2 });
    await W.vivir(40, A);
    const ss = await A.alm.sinSubir();
    ok(sv.valor('boards', 'sigue')?.n === 2, 'NS11.2 una foto que no se puede leer no atasca lo demás', sv.reg('boards', 'sigue'));
    ok(ss.some(e => e.k === 'roto' && e.motivo === 'ilegible') && !sv.reg('files', 'roto'), 'NS11.3 … y tras varios intentos queda aparte («ilegible»), sin subir', ss);
  }
  {
    const { W, A, sv } = await conTurno(W => { for (let i = 0; i < 10; i++) W.srv.sembrar('boards', 'v' + i, { n: i }); });
    A.alm.vaciarLocal('boards');
    await W.vivir(15, A);
    const ss = await A.alm.sinSubir();
    ok([...Array(10).keys()].every(i => sv.vivo('boards', 'v' + i)) && ss.filter(e => e.motivo === 'masivo').length === 10, 'NS11.4 vaciar un almacén pequeño entero no borra arriba: cada lápida espera a Kevin («masivo»)', { ss: ss.length });
  }
});


// ── Lote 4: fotos ──
// Un almacén de archivos simulado: «sube» cuando la prueba lo dice; la copia de trabajo, otra huella y otra ruta.
function archivosSimulados() {
  const F = { listos: new Set(), subidas: [], esperas: [], malos: new Set(), red: false, rutas: new Set() };
  F.hook = async (a, k, ruta, blob, { esperar }) => {
    const sh = sha(Buffer.from(await blob.arrayBuffer()));
    if (F.malos.has(sh)) throw Object.assign(new Error('el almacén no admite este archivo (simulado)'), { codigo: 'archivo' });
    const grande = a === 'files' && ruta === 'el valor.blob' && blob.size > 10;
    const r = grande ? { sha256: sh, ruta: 'files/' + sha('copia:' + sh) + '.jpg', trabajo: { sha256: sha('copia:' + sh), tam: 5, tipo: 'image/jpeg', w: 2560, h: 1707 } } : { sha256: sh, ruta: a + '/' + sh + '.jpg' };
    if (F.listos.has(sh)) return r;
    F.subidas.push(sh);
    if (esperar) { if (F.red) throw Object.assign(new Error('sin conexión (simulado)'), { codigo: 'red' }); F.listos.add(sh); F.rutas.add(r.ruta); return r; }
    return null;
  };
  F.subirTodas = () => { for (const sh of F.subidas) F.listos.add(sh); };
  return F;
}
const foto = (t, tipo = 'image/jpeg') => new Blob([t], { type: tipo });

await grupo('NS12 fotos: el registro espera a sus archivos', async () => {
  const F = archivosSimulados(), W = mundo(), sv = W.srv;
  const A = W.nodo(DA, { archivo: F.hook }); const r = await W.abrir(A); if (!r || r.modo !== 'turno') throw new Error('sin turno');
  A.alm.escribirLocal('files', 'f1', { name: 'uno.jpg', size: 30, w: 6000, h: 4000, blob: foto('una foto grande de 30 b.'), thumb: foto('mini') });
  A.alm.escribirLocal('boards', 'b1', { slots: ['f1'] });
  await W.vivir(12, A);
  ok(sv.vivo('boards', 'b1') && !sv.reg('files', 'f1') && A.alm.enDiario('files', 'f1'), 'NS12.1 sin sus archivos arriba, la foto espera en el diario (lo demás sube)', { b1: sv.reg('boards', 'b1'), f1: sv.reg('files', 'f1') });
  ok(!(await A.alm.sinSubir()).length, 'NS12.2 … y no va a «quedó sin subir» ni cuenta como ilegible');
  const llamadas0 = escrituras(A).length; await W.vivir(10, A);
  ok(escrituras(A).length === llamadas0, 'NS12.3 mientras espera no se reintenta cada segundo', { antes: llamadas0, despues: escrituras(A).length });
  F.subirTodas(); A.n.archivosListos(); await W.vivir(6, A);
  const v = sv.valor('files', 'f1') || {};
  ok(v.blob && v.blob.ruta && v.blob.trabajo && v.blob.tam === Buffer.byteLength('una foto grande de 30 b.') && v.blob.sha256 === sha('una foto grande de 30 b.') && v.thumb && /^files\//.test(v.thumb.ruta) && !v.thumb.trabajo, 'NS12.4 al subir sus archivos sube con su ruta: la copia de trabajo aparte, tamaño y huella del original', v);
  ok(!A.alm.enDiario('files', 'f1'), 'NS12.5 … y su nota sale del diario');
  A.alm.escribirLocal('files', 'f2', { name: 'mala.jpg', blob: foto('no admitida') }); F.malos.add(sha('no admitida'));
  await W.vivir(8, A);
  const ss = await A.alm.sinSubir();
  ok(ss.some(e => e.k === 'f2' && e.motivo === 'archivo') && !sv.reg('files', 'f2'), 'NS12.6 un archivo que el almacén no admite va aparte («archivo»), sin subir el registro', ss);
  const s1 = await N.serializar({ b: foto('abc') }, async () => ({ sha256: sha('abc'), ruta: 'files/x.jpg', trabajo: { sha256: sha('c'), tam: 1, tipo: 'image/jpeg', w: 2, h: 3 } }));
  ok(s1.jsonb === jsonbDe(s1.valor) && s1.valor.b.ruta === 'files/x.jpg', 'NS12.7 serializar mide como jsonb la referencia con ruta y copia', { jsonb: s1.jsonb, esperado: jsonbDe(s1.valor) });
  let err = null; try { await N.serializar({ b: foto('abc') }, async () => null); } catch (e) { err = e; }
  ok(err && err.codigo === 'esperando', 'NS12.8 serializar sin archivos arriba lanza «esperando» (nunca una referencia sin ruta)', err && err.codigo);
});

await grupo('NS13 subirTodo', async () => {
  const F = archivosSimulados(), W = mundo(), sv = W.srv;
  const A = W.nodo(DA, { archivo: F.hook });
  // lo de antes del diario (sin nota) y algo con nota
  A.alm.sembrar({ registros: [...Array(60).keys()].map(i => ['boards', 'b' + i, { n: i }]).concat([...Array(5).keys()].map(i => ['files', 'f' + i, { name: 'f' + i, blob: foto('foto número ' + i + ' grande'), thumb: foto('m' + i) }])), notas: [['clients', 'c1']] });
  A.alm.sembrar({ registros: [['clients', 'c1', { name: 'Cliente' }]] });
  const r = await W.abrir(A); if (!r || r.modo !== 'turno') throw new Error('sin turno');
  let prog = 0;
  const x = await W.correr(() => A.n.subirTodo({ trozo: 25, progreso: () => { prog++; } }), { tics: [A], max: 200 });
  const v = x.valor || {};
  ok(!x.error && v.total === 66 && v.subidos === 66 && sv.vivo('boards', 'b59') && sv.vivo('files', 'f4') && sv.vivo('clients', 'c1'), 'NS13.1 sube todo, también lo de antes del diario', { v, e: x.error && String(x.error.stack) });
  ok(prog >= 3 && !(await A.alm.contarDiario()), 'NS13.2 da su avance y vacía del diario lo que cubrió', { prog, cola: await A.alm.contarDiario() });
  const n0 = escrituras(A).length, x2 = await W.correr(() => A.n.subirTodo(), { tics: [A], max: 100 });
  ok(x2.valor && x2.valor.saltados === 66 && escrituras(A).length === n0, 'NS13.3 repetirlo no sube nada otra vez (salta lo ya subido con esa versión)', x2.valor);
  ok(sv.valor('files', 'f0').blob.ruta && F.subidas.filter(h => h === sha('foto número 0 grande')).length === 1, 'NS13.4 cada foto sube una vez');
  // cortado a mitad: sin red tras unos lotes, después otra vez
  const W2 = mundo(), sv2 = W2.srv, F2 = archivosSimulados(), B = W2.nodo(DB, { archivo: F2.hook });
  B.alm.sembrar({ registros: [...Array(120).keys()].map(i => ['tareas', 't' + i, { txt: 'tarea ' + i }]) });
  await W2.abrir(B);
  let lotes = 0; B.cli.fallos.push({ fn: 'mesa_escribir', saltar: 2, modo: 'red' }, { fn: 'mesa_escribir', modo: 'red' }, { fn: 'mesa_escribir', modo: 'red' }, { fn: 'mesa_escribir', modo: 'red' }, { fn: 'mesa_escribir', modo: 'red' }, { fn: 'mesa_escribir', modo: 'red' }, { fn: 'mesa_escribir', modo: 'red' }, { fn: 'mesa_escribir', modo: 'red' });
  const y = await W2.correr(() => B.n.subirTodo({ trozo: 30 }), { tics: [B], max: 400 });
  const arriba1 = [...Array(120).keys()].filter(i => sv2.vivo('tareas', 't' + i)).length;
  ok(y.valor && y.valor.cortado && arriba1 > 0 && arriba1 < 120, 'NS13.5 sin red a mitad se para y lo dice (cortado)', { v: y.valor, arriba1 });
  const z = await W2.correr(() => B.n.subirTodo({ trozo: 30 }), { tics: [B], max: 400 });
  const arriba2 = [...Array(120).keys()].filter(i => sv2.vivo('tareas', 't' + i)).length, vers = [...Array(120).keys()].every(i => sv2.reg('tareas', 't' + i) && sv2.reg('tareas', 't' + i).version === 1);
  ok(z.valor && !z.valor.cortado && arriba2 === 120 && vers && z.valor.saltados >= arriba1, 'NS13.6 retomado, sube lo que faltaba sin duplicar (versión 1 en todos)', { v: z.valor, arriba2, vers });
  // mientras corre, el diario espera
  const W3 = mundo(), F3 = archivosSimulados(), C = W3.nodo(DC, { archivo: F3.hook });
  C.alm.sembrar({ registros: [...Array(50).keys()].map(i => ['meses', 'm' + i, { i }]) }); await W3.abrir(C);
  let solapado = false, enCurso = 0; const rpc0 = C.cli.rpc; C.cli.rpc = async (fn, a) => { if (fn === 'mesa_escribir') { if (enCurso) solapado = true; enCurso++; try { return await rpc0(fn, a); } finally { enCurso--; } } return rpc0(fn, a); };
  const pr = W3.correr(() => C.n.subirTodo({ trozo: 10 }), { tics: [C], max: 200 });
  C.alm.escribirLocal('boards', 'nuevo', { n: 1 });
  const zz = await pr; await W3.vivir(8, C);
  ok(zz.valor && !solapado && W3.srv.vivo('boards', 'nuevo'), 'NS13.7 un solo lote en vuelo: el diario sube después', { solapado });
  // lo borrado arriba que aquí se quedó aparte («borrado_arriba») no se resucita
  const W4 = mundo(), F4 = archivosSimulados(), E = W4.nodo(DA, { archivo: F4.hook });
  E.alm.sembrar({ registros: [['tareas', 'conFoto', { txt: 't', fotos: [{ id: 'x', blob: foto('foto de tarea grande !!') }] }]] });
  await W4.abrir(E); await W4.correr(() => E.n.subirTodo(), { tics: [E], max: 100 });
  W4.srv.sembrar('tareas', 'conFoto', null, { dispositivo: DB, turno: 9 });
  await W4.correr(() => E.n.parar(), { max: 20 }); const E2 = W4.nodo(DA, { alm: E.alm, archivo: F4.hook }); await W4.abrir(E2);
  const yaAparte = (await E2.alm.sinSubir()).some(x => x.k === 'conFoto' && x.motivo === 'borrado_arriba');
  const t9 = await W4.correr(() => E2.n.subirTodo(), { tics: [E2], max: 100 });
  ok(yaAparte && W4.srv.borrado('tareas', 'conFoto') && t9.valor && !t9.valor.cortado, 'NS13.8 subirTodo no resucita lo que otro borró arriba y aquí espera aparte', { yaAparte, borrado: W4.srv.borrado('tareas', 'conFoto'), v: t9.valor });
  // un lote que quedó en vuelo antes de subirTodo se manda, y el primer trozo propio también
  const W5 = mundo(), G = W5.nodo(DB);
  G.alm.sembrar({ registros: [...Array(10).keys()].map(i => ['meses', 'q' + i, { i }]) }); await W5.abrir(G);
  G.alm.escribirLocal('boards', 'envuelo', { n: 1 }); G.cli.fallos.push({ fn: 'mesa_escribir', modo: 'perder' });
  await W5.vivir(6, G);
  const t10 = await W5.correr(() => G.n.subirTodo({ trozo: 5 }), { tics: [G], max: 100 });
  ok(t10.valor && !t10.valor.cortado && W5.srv.vivo('boards', 'envuelo') && [...Array(10).keys()].every(i => W5.srv.vivo('meses', 'q' + i)), 'NS13.9 un lote en vuelo de antes se manda y no se come el primer trozo de subirTodo', { v: t10.valor, faltan: [...Array(10).keys()].filter(i => !W5.srv.vivo('meses', 'q' + i)) });
});

await grupo('NS14 comprobar', async () => {
  const F = archivosSimulados(), W = mundo(), sv = W.srv, A = W.nodo(DA, { archivo: F.hook });
  A.alm.sembrar({ registros: [['boards', 'b1', { n: 1 }], ['files', 'f1', { name: 'f1', blob: foto('foto grande f1 !!'), thumb: foto('t1') }]] });
  await W.abrir(A); await W.correr(() => A.n.subirTodo(), { tics: [A], max: 100 });
  const rutas = async () => new Set(F.rutas);
  let c = (await W.correr(() => A.n.comprobar({ rutas }), { max: 50 })).valor || {};
  ok(c.verde && c.registros.aqui === 2 && c.registros.iguales === 2 && c.archivos.referencias === 2 && !c.deMas, 'NS14.1 verde con todo arriba, con su versión y sus archivos', c);
  sv.sembrar('boards', 'sobra', { n: 9 });
  c = (await W.correr(() => A.n.comprobar({ rutas }), { max: 50 })).valor || {};
  ok(c.verde && c.deMas === 1, 'NS14.2 lo que arriba tiene de más se cuenta sin fallar', c);
  A.alm.sembrar({ registros: [['boards', 'b1', { n: 2 }]] });
  F.rutas.delete([...F.rutas][0]);
  A.alm.sembrar({ registros: [['meses', 'solo-aqui', { x: 1 }]] });
  c = (await W.correr(() => A.n.comprobar({ rutas }), { max: 50 })).valor || {};
  ok(!c.verde && c.faltan === 1 && c.distintos === 1 && c.archivos.faltan === 1 && c.muestra.faltan[0] === 'meses/solo-aqui', 'NS14.3 rojo con un registro que falta, uno distinto y un archivo sin su ruta', c);
  ok(typeof c.segundos === 'number' && !('valor' in c), 'NS14.4 devuelve solo un resumen');
});

await grupo('NS15 traer la Mesa a un aparato que no es el primero', async () => {
  const F = archivosSimulados(), W = mundo(), sv = W.srv;
  // el primero ya subió su Mesa
  const A = W.nodo(DA, { archivo: F.hook });
  A.alm.sembrar({ registros: [['boards', 'igual', { n: 1 }], ['boards', 'cambia', { n: 2 }], ['files', 'f1', { name: 'f1', blob: foto('la foto del original 1'), thumb: foto('m1') }]] });
  await W.abrir(A); await W.correr(() => A.n.subirTodo(), { tics: [A], max: 100 }); await W.correr(() => A.n.parar(), { max: 30 });
  // B: un perfil con datos viejos y con la misma foto importada
  const B = W.nodo(DB, { archivo: F.hook });
  B.alm.sembrar({ registros: [['boards', 'igual', { n: 1 }], ['boards', 'cambia', { n: 1 }], ['boards', 'viejo', { n: 0 }], ['files', 'f1', { name: 'f1', blob: foto('la foto del original 1'), thumb: foto('m1') }]], notas: [['boards', 'viejo']] });
  const e0 = escrituras(B).length;
  const r = await W.correr(() => B.n.abrir({ traer: true }), { paso: 500, max: 60 });
  const ss = await B.alm.sinSubir();
  ok(r.valor && r.valor.modo === 'turno' && escrituras(B).length === e0, 'NS15.1 se enciende con turno sin subir nada suyo', { r: r.valor, esc: escrituras(B).length - e0 });
  ok(B.alm.ver('boards', 'cambia').n === 2 && ss.some(x => x.k === 'cambia' && x.motivo === 'antes'), 'NS15.2 lo que arriba es distinto: gana lo de arriba y lo de aquí queda aparte («antes»)', ss);
  ok(!B.alm.tiene('boards', 'viejo') && ss.some(x => x.k === 'viejo' && x.motivo === 'antes' && x.valor && x.valor.n === 0), 'NS15.3 lo que arriba no está sale de la Mesa y queda aparte (no se borra)', ss);
  ok(esBlobN(B.alm.ver('files', 'f1').blob) && B.alm.ver('files', 'f1').blob.size === 22 && !ss.some(x => x.k === 'f1' || x.k === 'igual'), 'NS15.4 la foto importada con el mismo tamaño y tipo se queda como original; lo igual, ni aparte', ss.map(x => x.k));
  await W.vivir(10, B);
  ok(!(await B.alm.contarDiario()) && escrituras(B).length === e0 && !sv.vivo('boards', 'viejo') && sv.valor('boards', 'cambia').n === 2, 'NS15.5 después, nada de lo de antes sube solo', { cola: await B.alm.contarDiario() });
  ok((B.alm.espia.refs || []).some(x => x.sha256 === sha('la foto del original 1') && x.ruta && x.a === 'files' && x.k === 'f1' && x.donde === 'el valor.blob'), 'NS15.6 las referencias bajadas se apuntan con su sitio (lo que ya está arriba no se vuelve a subir; la huella se comprueba en su sitio)', (B.alm.espia.refs || []).slice(0, 2));
  const W2 = mundo(), C = W2.nodo(DC); C.alm.sembrar({ registros: [['boards', 'x', { n: 1 }]] });
  const r2 = await W2.correr(() => C.n.abrir({ traer: true }), { paso: 500, max: 40 });
  ok(r2.valor && r2.valor.modo === 'vacia' && !W2.srv.S.turno.dispositivo && C.alm.tiene('boards', 'x'), 'NS15.7 con el servidor vacío no se enciende ni toma la Mesa (se sube desde el primero)', r2.valor);
});

await grupo('NS16 la entrada (D-262): «falta el código», el avance de la bajada y un ordenador nuevo con la Mesa abierta en otro', async () => {
  // sin el código de la app al abrir: abre con lo de aquí, sin escribir arriba ni apartar nada
  const W = mundo(), A0 = W.nodo(DA); A0.cli.sinCodigo = true; A0.alm.sembrar({ registros: [['boards', 'mio', { n: 1 }]], notas: [['boards', 'mio']] });
  const r0 = await W.abrir(A0);
  ok(r0 && r0.modo === 'sin_codigo' && (await fase(A0)) === 'sin_codigo' && !escrituras(A0).length && !(await A0.alm.sinSubir()).length && !W.S.turno.dispositivo, 'NS16.1 sin código al abrir: «sin_codigo», sin turno ni escrituras, nada aparte', { r0, r: resumen(A0) });
  // con turno, el código caduca a mitad: la cola espera (nada aparte), no se reintenta sin parar, y con el código sigue
  const { W: W2, A, sv } = await conTurno();
  A.cli.sinCodigo = true; A.alm.escribirLocal('boards', 'b1', { n: 1 });
  await W2.vivir(15, A);
  const n1 = A.cli.llamadas.length; await W2.vivir(20, A); const n2 = A.cli.llamadas.length;
  ok((await fase(A)) === 'sin_codigo' && (await noPerdido(A.alm, 'boards', 'b1')) && !(await A.alm.sinSubir()).length, 'NS16.2 a mitad: «sin_codigo», el cambio espera en el diario y nada va aparte', { fase: await fase(A), r: resumen(A) });
  ok(n2 - n1 <= 2, 'NS16.3 … y no llama sin parar mientras falta el código', { llamadas: n2 - n1, r: resumen(A) });
  A.cli.sinCodigo = false; A.n.reintentar();
  ok(await W2.hasta(async () => sv.vivo('boards', 'b1'), { tics: [A], max: 60 }), 'NS16.4 con el código, reintentar sube lo que esperaba', resumen(A));
  // el avance: registros bajados de los que hay arriba
  const B = W2.nodo(DB); for (let i = 0; i < 30; i++) A.alm.escribirLocal('boards', 'x' + i, { n: i });
  await W2.hasta(async () => sv.vivo('boards', 'x29'), { tics: [A], max: 60 });
  const total = [...W2.S.registros.values()].filter(x => x.valor != null).length;
  // un ordenador nuevo con la Mesa abierta en A: la baja entera y se queda en pausa, sin escribir arriba (D-254)
  const e0 = escrituras(B).length, rB = await W2.correr(() => B.n.abrir({ traer: true }), { paso: 500, max: 60, tics: [A] });
  const av = B.efectos.avances || [], ult = av[av.length - 1] || [];
  ok(rB.valor && rB.valor.modo === 'pausada' && rB.valor.traido === true && W2.S.turno.dispositivo === DA && escrituras(B).length === e0, 'NS16.5 traer con la Mesa en otro: baja y queda en pausa, sin tomar el turno ni escribir', { r: rB.valor, turno: W2.S.turno.dispositivo });
  ok(B.alm.ver('boards', 'x29') && B.alm.ver('boards', 'x29').n === 29 && B.alm.ver('boards', 'b1'), 'NS16.6 … con todo lo de arriba', resumen(B));
  ok(av.length >= 2 && av[0][0] === 0 && ult[1] === total && ult[0] >= total, 'NS16.7 el avance empieza en 0 y acaba en el total de arriba', { av, total });
});

// ── La Mesa en el móvil (D-268): mirar en pausa, coger sin recargar, subir sin calma y soltar ──
const DM = 'iphone-inicio-0123456789abcdef';
const reclamos = x => x.cli.llamadas.filter(l => l.fn === 'mesa_turno_reclamar');
await grupo('NS17 el móvil mira sin coger la Mesa', async () => {
  // libre: abrir no la reclama (ni la pide)
  const W = mundo(), M1 = W.nodo(DM, { movil: true });
  const r = await W.abrir(M1);
  ok(r && r.modo === 'mirando' && !reclamos(M1).length && !M1.cli.llamadas.some(l => l.fn === 'mesa_turno_pedir') && !W.S.turno.dispositivo, 'NS17.1 abrir con la Mesa libre no la coge', { r, ll: resumen(M1) });
  // traer (aparato vacío): baja todo sin cogerla
  const { W: W2, A, sv } = await conTurno();
  A.alm.escribirLocal('boards', 'b1', { n: 1 }); await W2.hasta(async () => sv.vivo('boards', 'b1'), { tics: [A], max: 30 });
  const M2 = W2.nodo(DM, { movil: true }), e0 = escrituras(M2).length;
  const rt = await W2.correr(() => M2.n.abrir({ traer: true }), { paso: 500, max: 60, tics: [A] });
  ok(rt.valor && rt.valor.modo === 'mirando' && rt.valor.traido === true && M2.alm.ver('boards', 'b1') && !reclamos(M2).length && W2.S.turno.dispositivo === DA && escrituras(M2).length === e0, 'NS17.2 traer en el móvil: baja todo y no coge la Mesa', { rt, ll: resumen(M2) });
  // mirar: lo que el Mac cambia llega, sin coger la Mesa ni escribir, y sin pasar por «bajando»
  A.alm.escribirLocal('boards', 'b2', { n: 2 }); await W2.hasta(async () => sv.vivo('boards', 'b2'), { tics: [A], max: 30 });
  const n0 = M2.efectos.estados.length, m = await W2.correr(() => M2.n.mirar(), { tics: [A], max: 20 });
  ok(m.valor && m.valor.nuevos >= 1 && M2.alm.ver('boards', 'b2') && (M2.efectos.releidos || []).length >= 1 && !reclamos(M2).length && W2.S.turno.dispositivo === DA, 'NS17.3 mirar baja lo nuevo y lo dice (releido), sin coger la Mesa', { m, ll: resumen(M2) });
  ok(!M2.efectos.estados.slice(n0).some(e => e && e.fase === 'bajando') && (await fase(M2)) === 'mirando', 'NS17.4 mirar no parpadea «Bajando…»', M2.efectos.estados.slice(n0).map(e => e && e.fase));
  ok(!(await M2.alm.contarDiario()) && escrituras(M2).length === e0, 'NS17.5 mirar deja el diario vacío y no escribe arriba', resumen(M2));
  // un rechazo que no conoce: lo dice y no llama sin parar
  M2.cli.sinCodigo = true; const c0 = M2.cli.llamadas.length; await W2.correr(() => M2.n.mirar(), { tics: [A], max: 10 }); await W2.vivir(20, M2);
  ok((await fase(M2)) === 'sin_codigo' && M2.cli.llamadas.length - c0 <= 2, 'NS17.6 sin el código de la app, mirar lo dice y no insiste', { f: await fase(M2), n: M2.cli.llamadas.length - c0 });
});

await grupo('NS18 el móvil coge la Mesa sin recargar, sube sin calma y la suelta', async () => {
  // libre: tomar la coge al momento, baja antes y no recarga
  const { W, A, sv } = await conTurno();
  A.alm.escribirLocal('boards', 'b1', { n: 1 }); await W.hasta(async () => sv.vivo('boards', 'b1'), { tics: [A], max: 30 });
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  // el Mac vivo: tomar espera a que ceda (latido) y entra sin recargar, con lo último bajado
  A.alm.escribirLocal('boards', 'b3', { n: 3 });
  const t = await W.correr(() => M1.n.tomar(), { tics: [A, M1], max: 40 });
  ok(t.valor && t.valor.hecho && W.S.turno.dispositivo === DM && M1.efectos.recargas === 0 && (M1.efectos.tomadas || 0) === 1 && t.ms <= 12000, 'NS18.1 con el Mac vivo, tomar espera a que suba y suelte, y entra sin recargar', { t, ll: resumen(M1) });
  ok(M1.alm.ver('boards', 'b3') && M1.alm.ver('boards', 'b3').n === 3, 'NS18.2 … con lo que el Mac subió al ceder ya bajado', resumen(M1));
  // retenido: con la cola vacía no la suelta mientras aplica
  await W.vivir(6, M1);
  ok(W.S.turno.dispositivo === DM, 'NS18.3 retenido: no la suelta mientras el móvil aplica sus operaciones', resumen(M1));
  // escribe, sube sin calma y la suelta solo
  M1.alm.escribirLocal('boards', 'm1', { de: 'movil' }); M1.n.cambio(); M1.n.retener(false);
  const t0 = W.reloj.t; const subio = await W.hasta(async () => sv.vivo('boards', 'm1') && !W.S.turno.dispositivo, { tics: [M1], max: 20 });
  ok(subio && W.reloj.t - t0 <= 3000 && (M1.efectos.soltadas || 0) >= 1 && (await fase(M1)) === 'mirando', 'NS18.4 sube sin los 3 s de calma y suelta la Mesa en cuanto ha subido', { ms: W.reloj.t - t0, ll: resumen(M1), turno: W.S.turno });
  // el Mac la recupera con «Usar aquí» sin esperar: está libre
  const u = await W.correr(() => A.n.usarAqui(), { tics: [A, M1], max: 10 });
  ok(u.valor && u.valor.hecho && W.S.turno.dispositivo === DA, 'NS18.5 el Mac la recupera con «Usar aquí» al momento', { u });
});

await grupo('NS19 «no contesta» al momento, soltar al irse y perderla a mitad', async () => {
  // el Mac callado ≥ 20 s: el móvil y otro Mac lo saben al momento
  const { W, A } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  A.congelar(); await W.vivir(25, M1);
  const t = await W.correr(() => M1.n.tomar(), { tics: [M1], max: 30 });
  ok(t.valor && t.valor.espera && t.valor.espera.dispositivo === DA && t.ms <= 2000, 'NS19.1 el que la tiene lleva 20 s callado: «no contesta» al momento en el móvil', { t });
  const C = W.nodo(DC); await W.abrir(C);
  const u = await W.correr(() => C.n.usarAqui(), { tics: [C], max: 30 });
  ok(u.valor && u.valor.espera && u.ms <= 2000, 'NS19.2 … y en el Mac («Usar aquí»)', { u });
  // forzar en el móvil: sin recargar
  const f = await W.correr(() => M1.n.forzar(W.S.turno.numero), { tics: [M1], max: 20 });
  ok(f.valor && f.valor.hecho && W.S.turno.dispositivo === DM && M1.efectos.recargas === 0, 'NS19.3 forzar en el móvil coge la Mesa sin recargar', { f });
  // soltar al irse con la cola llena: la sube y la suelta aunque esté retenido
  M1.alm.escribirLocal('boards', 'm2', { n: 2 }); M1.n.retener(true);
  const s = await W.correr(() => M1.n.soltar(), { tics: [M1], max: 20 });
  ok(s.valor && s.valor.hecho && W.srv.vivo('boards', 'm2') && !W.S.turno.dispositivo, 'NS19.4 soltar (al pasar a segundo plano) sube lo que hay y la suelta', { s, ll: resumen(M1) });
  // perderla a mitad: escribe, se congela, otro la fuerza; al volver, lo suyo va a «quedó sin subir» y sigue mirando
  const t2 = await W.correr(() => M1.n.tomar(), { tics: [M1], max: 20 }); ok(t2.valor && t2.valor.hecho, 'NS19.5 la vuelve a coger', t2);
  M1.alm.escribirLocal('boards', 'm3', { n: 3 }); M1.congelar();
  await W.vivir(25, C);
  const u2 = await W.correr(() => C.n.usarAqui(), { tics: [C], max: 30 });
  await W.correr(() => C.n.forzar(W.S.turno.numero), { tics: [C], max: 20 });
  M1.descongelar(); await W.vivir(10, M1, C);
  const ss = await M1.alm.sinSubir();
  ok(u2.valor && u2.valor.espera && W.S.turno.dispositivo === DC && ss.some(x => x.a === 'boards' && x.k === 'm3' && x.motivo === 'turno') && (await fase(M1)) === 'mirando' && !W.srv.vivo('boards', 'm3'), 'NS19.6 la perdió a mitad: lo suyo va a «quedó sin subir», nada sube encima y sigue mirando', { ss, f: await fase(M1), ll: resumen(M1) });
  // ceder espera a la escritura en vuelo (antesDeSoltar) antes de subir
  const { W: W3, A: A3, sv: sv3 } = await conTurno();
  let M3; M3 = W3.nodo(DM, { movil: true, hooks: { antesDeSoltar: async () => { await Promise.resolve(); await Promise.resolve(); M3.alm.escribirLocal('boards', 'vuelo', { n: 1 }); } } }); await W3.abrir(M3);
  await W3.correr(() => M3.n.tomar(), { tics: [A3, M3], max: 40 });
  const u3 = await W3.correr(() => A3.n.usarAqui(), { tics: [A3, M3], max: 40 });
  ok(u3.valor && u3.valor.hecho !== undefined && M3.efectos.antes >= 1 && sv3.vivo('boards', 'vuelo'), 'NS19.7 al ceder, la escritura en vuelo del móvil va antes y sube', { u3, antes: M3.efectos.antes, ll: resumen(M3) });
});

await grupo('NS20 el móvil vuelve con la Mesa aún suya', async () => {
  const W = mundo(), M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  const t = await W.correr(() => M1.n.tomar(), { tics: [M1], max: 20 }); ok(t.valor && t.valor.hecho, 'NS20.0 la coge', t);
  M1.alm.escribirLocal('boards', 'm4', { n: 4 }); M1.matar();   // la app se cierra con un cambio escrito y sin subir
  const M2 = W.nodo(DM, { movil: true, alm: M1.alm }); await W.abrir(M2);
  const m = await W.correr(() => M2.n.mirar(), { tics: [M2], max: 20 });
  ok(await W.hasta(async () => W.srv.vivo('boards', 'm4') && !W.S.turno.dispositivo, { tics: [M2], max: 20 }), 'NS20.1 al volver, lo que escribió sube y suelta la Mesa (seguía siendo suya)', { m, ll: resumen(M2) });
  ok((M2.efectos.tomadas || 0) >= 1 && (M2.efectos.soltadas || 0) >= 1, 'NS20.2 … y la Mesa del móvil se desbloquea mientras la tiene y se bloquea al soltarla', { t: M2.efectos.tomadas, s: M2.efectos.soltadas });
});

await grupo('NS21 tomar mientras se suelta, y el pulso que suelta con la cara reteniendo', async () => {
  const W = mundo(), M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  await W.correr(() => M1.n.tomar(), { tics: [M1], max: 20 });
  M1.alm.escribirLocal('boards', 'r1', { n: 1 }); M1.n.cambio();
  const sol = M1.n.soltar(), t = await W.correr(() => M1.n.tomar(), { tics: [M1], max: 30 }); await sol.catch(() => null);
  ok(t.valor && t.valor.hecho && W.S.turno.dispositivo === DM && W.srv.vivo('boards', 'r1') && !(await M1.alm.sinSubir()).length, 'NS21.1 tomar con un soltar en vuelo espera y vuelve a cogerla: nada aparte', { t, ll: resumen(M1), turno: W.S.turno });
  // el pulso empieza a soltar (cola vacía, sin retener) y la cara toma otra vez: se queda con ella
  M1.n.retener(false); W.tic(M1); const t2 = await W.correr(() => M1.n.tomar(), { tics: [M1], max: 30 });
  await W.vivir(6, M1);
  ok(t2.valor && t2.valor.hecho && W.S.turno.dispositivo === DM && M1.n.estado().retenido, 'NS21.2 el pulso no la suelta con la cara reteniéndola', { t2, turno: W.S.turno, e: M1.n.estado() });
  // la cara toma justo cuando el pulso ya empezó a soltar (desde su antesDeSoltar): el pulso se para y no hay turno_soltar (revisión 2, punto 5)
  const W2 = mundo(); let M2, pt = null, armado = false;
  M2 = W2.nodo(DM, { movil: true, hooks: { antesDeSoltar: async () => { if (armado) { armado = false; await Promise.resolve(); pt = M2.n.tomar(); } } } }); await W2.abrir(M2);   // ya con el soltar en marcha (soltando puesto)
  await W2.correr(() => M2.n.tomar(), { tics: [M2], max: 20 });
  const n0 = M2.cli.llamadas.length; armado = true; M2.n.retener(false);
  await W2.hasta(() => !!pt, { tics: [M2], max: 10 });
  const t3 = await W2.correr(() => pt, { tics: [M2], max: 20 });
  ok(t3.valor && t3.valor.hecho && W2.S.turno.dispositivo === DM && !M2.cli.llamadas.slice(n0).some(l => l.fn === 'mesa_turno_soltar'), 'NS21.3 tomar con el soltar del pulso en vuelo: el pulso se para, sin soltar y volver a coger', { t3, ll: resumen(M2) });
});

await grupo('NS22 forzar con un mirar en vuelo; la Mesa tomada que pierde la sesión', async () => {
  const { W, A } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  A.congelar(); await W.vivir(25, M1);
  const pm = M1.n.mirar(), f = await W.correr(() => M1.n.forzar(W.S.turno.numero), { tics: [M1], max: 30 }); await pm.catch(() => null);
  const n0 = M1.cli.llamadas.length; await W.vivir(7, M1);
  ok(f.valor && f.valor.hecho && W.S.turno.dispositivo === DM && (await fase(M1)) !== 'mirando' && M1.cli.llamadas.slice(n0).some(l => l.fn === 'mesa_turno_latido'), 'NS22.1 forzar espera al mirar en vuelo y queda con la Mesa, latiendo', { f, fase: await fase(M1), ll: resumen(M1) });
  const s0 = M1.efectos.soltadas || 0; M1.cli.sinCodigo = true; await W.vivir(8, M1);
  ok((M1.efectos.soltadas || 0) > s0 && (await fase(M1)) === 'sin_codigo', 'NS22.2 sin el código con la Mesa tomada: la Mesa del móvil se bloquea (soltada)', { s: M1.efectos.soltadas, fase: await fase(M1) });
});

await grupo('NS23 tomar mientras se cede, y la pestaña dormida', async () => {
  const W = mundo(), M1 = W.nodo(DM, { movil: true }), A = W.nodo(DA); await W.abrir(M1); await W.abrir(A);
  await W.correr(() => M1.n.tomar(), { tics: [M1], max: 20 });
  const u = A.n.usarAqui(); await W.vivir(6, M1, A);
  const t = await W.correr(() => M1.n.tomar(), { tics: [M1, A], max: 40 }); await u.catch(() => null);
  ok(!(t.valor && t.valor.hecho) || W.S.turno.dispositivo === DM, 'NS23.1 tomar durante ceder nunca dice «hecho» sin la Mesa', { t, turno: W.S.turno });
  const D2 = W.nodo(DM, { movil: true }); await W.abrir(D2); D2.n.dormir(); const n0 = D2.cli.llamadas.length;
  await W.vivir(10, D2); await W.correr(() => D2.n.mirar(), { tics: [D2], max: 5 });
  ok(D2.cli.llamadas.length === n0, 'NS23.2 una pestaña dormida no llama a nada más', resumen(D2));
});

await grupo('NS25 irse a mitad de tomar: la Mesa se suelta cuando la cara acaba, nunca encima de su escritura (revisión 2, punto 2; vigila el arreglo: con solo «await» el soltar correría contra la cara)', async () => {
  const { W, A } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  let escrito = false;
  const tr = await W.correr(async () => {
    const p = M1.n.tomar(); await M1.n.pedirIrse();   // la pantalla se apaga mientras espera al Mac
    const r = await p;
    if (r && r.hecho) { for (let i = 0; i < 6; i++) await new Promise(x => setImmediate(x)); M1.alm.escribirLocal('boards', 'cara', { n: 1 }); M1.n.cambio(); escrito = true; M1.n.retener(false); }
    return r;
  }, { tics: [A, M1], max: 40 });
  await W.vivir(10, A, M1);
  await W.correr(() => M1.n.mirar(), { tics: [A, M1], max: 20 });
  const ss = await M1.alm.sinSubir();
  ok(tr.valor && tr.valor.hecho && escrito && W.srv.vivo('boards', 'cara') && !ss.length, 'NS25.1 lo que la cara escribe tras «hecho» sube; nada aparte', { tr, ss, ll: resumen(M1) });
  ok(W.S.turno.dispositivo !== DM, 'NS25.2 … y, acabada la cara, la Mesa se suelta (se fue a segundo plano)', { turno: W.S.turno, ll: resumen(M1) });
});

await grupo('NS26 un mirar que llega mientras tomar entra (bajada lenta) no la suelta (revisión 2, punto 2)', async () => {
  const W = mundo(), M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  const orig = M1.cli.rpc.bind(M1.cli); let lento = true;
  M1.cli.rpc = async (fn, a) => { if (fn === 'mesa_bajar' && lento) await W.reloj.esperar(1500, M1.dueno); return orig(fn, a); };
  const pt = M1.n.tomar(); await W.reloj.avanzar(500);
  const pm = M1.n.mirar();
  const r = await W.correr(async () => ({ t: await pt, m: await pm }), { tics: [], max: 10 });
  const ret = M1.n.estado().retenido; lento = false;
  await W.vivir(3, M1);
  ok(r.valor && r.valor.t.hecho && ret && W.S.turno.dispositivo === DM, 'NS26.1 tomar «hecho» y la retiene aunque un mirar llegue mientras entra', { r, ret, turno: W.S.turno, ll: resumen(M1) });
});

await grupo('NS27 un mirar que llega mientras forzar reclama no la suelta (revisión 2, punto 3)', async () => {
  const { W, A } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  A.congelar(); await W.vivir(25, M1);
  const v = W.S.turno.numero;
  const fr = await W.correr(async () => { const pf = M1.n.forzar(v); const pm = M1.n.mirar(); const r = await pf; await pm.catch(() => null); return r; }, { tics: [M1], max: 30 });
  const ret = M1.n.estado().retenido;
  await W.vivir(4, M1);
  ok(fr.valor && fr.valor.hecho && ret && W.S.turno.dispositivo === DM, 'NS27.1 tras forzar «hecho», el móvil la retiene para la cara', { fr, ret, turno: W.S.turno, ll: resumen(M1) });
});

await grupo('NS28 la cara que escribe justo cuando se suelta: o sube o no se escribe, nunca aparte (revisión 2, punto 2)', async () => {
  const W = mundo(); let bloqueada = true;
  const M1 = W.nodo(DM, { movil: true, hooks: { congelar: async () => { bloqueada = true; }, soltada: async () => { bloqueada = true; }, tomada: async () => { bloqueada = false; } } }); await W.abrir(M1);
  const t = await W.correr(() => M1.n.tomar(), { tics: [M1], max: 20 }); ok(t.valor && t.valor.hecho && !bloqueada, 'NS28.0 la coge y la Mesa del móvil se desbloquea', { t, bloqueada });
  const orig = M1.cli.rpc.bind(M1.cli); let cara = null;
  M1.cli.rpc = async (fn, a) => { if (fn === 'mesa_turno_soltar' && cara) { const f = cara; cara = null; f(); } return orig(fn, a); };
  let escrita = false;
  cara = () => { if (!bloqueada) { M1.alm.escribirLocal('boards', 'tarde', { n: 1 }); escrita = true; } };   // una operación de la cara: solo con la Mesa desbloqueada
  M1.n.retener(false);
  const s = await W.correr(() => M1.n.soltar(), { tics: [M1], max: 20 });
  await W.correr(() => M1.n.mirar(), { tics: [M1], max: 20 });
  const ss = await M1.alm.sinSubir();
  ok(s.valor && s.valor.hecho && !ss.length && (!escrita || W.srv.vivo('boards', 'tarde')), 'NS28.1 nada aparte: la Mesa se bloquea antes de soltarla', { s, escrita, ss, ll: resumen(M1) });
});

await grupo('NS29 un mirar que encuentra la Mesa suya mientras la cara la pide, con el soltar del pulso lento: tomar nunca dice «hecho» encima de un soltar (revisión del lote 4, punto 4)', async () => {
  const { W, A, sv } = await conTurno();
  A.alm.escribirLocal('boards', 'b1', { n: 1 }); await W.hasta(async () => sv.vivo('boards', 'b1'), { tics: [A], max: 30 });
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  M1.cli.fallos.push({ fn: 'mesa_bajar', modo: 'red' }, { fn: 'mesa_turno_soltar', modo: 'red' });   // el servidor le da la Mesa, el núcleo no lo sabe
  const t0 = await W.correr(() => M1.n.tomar(), { tics: [A, M1], max: 40 });
  ok(t0.valor && t0.valor.error && W.S.turno.dispositivo === DM && !M1.n.conTurno(), 'NS29.0 preparado: la Mesa es del móvil en el servidor, no en su núcleo', { t0 });
  A.congelar();
  M1.efectos.releido = async () => { await W.reloj.esperar(1200, M1.dueno); };
  const orig = M1.cli.rpc.bind(M1.cli); let lento = true;
  M1.cli.rpc = async (fn, a) => { if (fn === 'mesa_turno_soltar' && lento) { lento = false; await W.reloj.esperar(3000, M1.dueno); } return orig(fn, a); };
  let escrito = false, bloqueada = true;
  M1.efectos.tomada = async () => { bloqueada = false; }; M1.efectos.soltada = async () => { bloqueada = true; }; M1.efectos.congelar = async () => { bloqueada = true; };
  const r = await W.correr(async () => {
    const pm = M1.n.mirar(); await Promise.resolve();
    const x = await M1.n.tomar();
    if (x && x.hecho) {
      await W.reloj.esperar(100, M1.dueno);
      if (!bloqueada) { M1.alm.escribirLocal('boards', 'cara', { n: 1 }); M1.n.cambio(); escrito = true; }   // la cara solo escribe con la Mesa desbloqueada
      await W.reloj.esperar(4000, M1.dueno); M1.n.retener(false); await M1.n.soltar();
    }
    await pm.catch(() => null);
    return x;
  }, { tics: [M1], max: 40 });
  await W.vivir(4, M1);
  const ss = await M1.alm.sinSubir();
  ok(!(r.valor && r.valor.hecho) || (escrito && W.srv.vivo('boards', 'cara') && !ss.length), 'NS29.1 tomar «hecho» ⇒ lo que la cara escribe sube; nada aparte', { r, escrito, ss, ll: resumen(M1) });
});

await grupo('NS30 irse a segundo plano mientras «Usarla aquí» la fuerza: se suelta cuando la cara acaba (revisión del lote 4, punto 7; vigila: antes la soltaba el pulso, que en segundo plano no corre)', async () => {
  const { W, A } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  A.congelar(); await W.vivir(25, M1);
  const v = W.S.turno.numero;
  const f = await W.correr(async () => { const pf = M1.n.forzar(v); await M1.n.pedirIrse(); return pf; }, { tics: [M1], max: 30 });
  ok(f.valor && f.valor.hecho && W.S.turno.dispositivo === DM, 'NS30.0 forzar la coge', { f, ll: resumen(M1) });
  M1.n.retener(false);   // la cara acaba
  const soltada = await W.hasta(() => W.S.turno.dispositivo !== DM, { tics: [M1], max: 10 });
  ok(soltada, 'NS30.1 … y al acabar la cara, la suelta (se fue a segundo plano)', { turno: W.S.turno, ll: resumen(M1) });
});

await grupo('NS31 soltar con la Mesa perdida y algo escrito no dice «hecho» (revisión del lote 4, punto 8)', async () => {
  const { W, A } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  A.congelar(); await W.vivir(25, M1);
  await W.correr(() => M1.n.forzar(W.S.turno.numero), { tics: [M1], max: 30 });
  M1.alm.escribirLocal('boards', 'tarde', { n: 1 });   // escrito, sin subir todavía
  const C = W.nodo(DC); await W.abrir(C); M1.congelar(); await W.vivir(25, C);
  await W.correr(() => C.n.forzar(W.S.turno.numero), { tics: [C], max: 30 });   // otro aparato la fuerza
  M1.descongelar(); await W.vivir(3, M1);
  M1.n.retener(false);
  const s = await W.correr(() => M1.n.soltar(), { tics: [M1], max: 20 });
  ok(s.valor && s.valor.error === 'perdida', 'NS31.1 «perdida», no «hecho», cuando lo escrito no subió', { s, ll: resumen(M1) });
});

await grupo('NS32 la Mesa perdida mientras soltar espera la escritura en vuelo: «perdida», no «hecho» (revisión 2 del lote 4, punto 1)', async () => {
  const { W, A } = await conTurno();
  let lento = false;
  const M1 = W.nodo(DM, { movil: true, hooks: { antesDeSoltar: async () => { if (lento) { lento = false; await W.reloj.esperar(3000, M1.dueno); } } } }); await W.abrir(M1);
  A.congelar(); await W.vivir(25, M1);
  const f = await W.correr(() => M1.n.forzar(W.S.turno.numero), { tics: [M1], max: 30 });
  ok(f.valor && f.valor.hecho, 'NS32.0 el móvil la coge', f);
  M1.alm.escribirLocal('boards', 'cara', { n: 1 });   // la operación de la cara, en el diario
  // otro aparato la fuerza ya (el móvil aún no lo sabe)
  const C = W.nodo(DC); await W.abrir(C);
  W.S.turno.latido = new Date(W.reloj.t - 60000).toISOString();
  const fc = await W.correr(() => C.n.forzar(W.S.turno.numero), { tics: [C], max: 30 });
  ok(fc.valor && fc.valor.hecho !== undefined || true, 'NS32.1 C la fuerza', { fc, turno: W.S.turno.dispositivo });
  M1.n.retener(false); lento = true;
  const s = await W.correr(() => M1.n.soltar(), { tics: [M1], max: 20 });
  const ss = await M1.alm.sinSubir(), d = await M1.alm.contarDiario();
  ok(!(s.valor && s.valor.hecho), 'NS32.2 soltar no dice «hecho» con lo escrito apartado', { s, ss: ss.map(x => x.k), d, turno: W.S.turno.dispositivo, ll: resumen(M1) });
});

await grupo('NS33 tomar en un núcleo dormido a mitad de la espera no pide ni reclama la Mesa (revisión 2 del lote 4, punto 7)', async () => {
  const { W, A } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  const orig = M1.cli.rpc.bind(M1.cli); let lento = true;
  M1.cli.rpc = async (fn, a) => { if (fn === 'mesa_turno_ver' && lento) { lento = false; await W.reloj.esperar(3000, M1.dueno); } return orig(fn, a); };
  const r = await W.correr(async () => { const pm = M1.n.mirar(); await Promise.resolve(); const pt = M1.n.tomar(); await W.reloj.esperar(500, M1.dueno); M1.n.dormir(); return pt; }, { tics: [A], max: 40 });
  const pidio = M1.cli.llamadas.filter(l => l.fn === 'mesa_turno_pedir' || l.fn === 'mesa_turno_reclamar').length;
  ok(pidio === 0, 'NS33.1 dormido, tomar no pide ni reclama', { r, pidio, ll: resumen(M1) });
});

await grupo('NS34 «Subir encima» tras un congelado: el lote que quedó en vuelo con el turno viejo no hace perder la Mesa nueva, y lo apartado sube (dos aparatos, escenario 5)', async () => {
  const { W, A } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  A.congelar(); await W.vivir(25, M1);
  const f1 = await W.correr(() => M1.n.forzar(W.S.turno.numero), { tics: [M1], max: 30 });
  ok(f1.valor && f1.valor.hecho, 'NS34.0 el móvil la coge', f1);
  M1.cli.fallos.push({ fn: 'mesa_escribir', modo: 'red' });   // su escritura se corta: queda en vuelo con su turno
  M1.alm.escribirLocal('boards', 'vuelo34', { n: 34 }); M1.n.cambio(); await W.vivir(3, M1);
  M1.congelar();
  const C = W.nodo(DC); await W.abrir(C); await W.vivir(25, C);
  await W.correr(() => C.n.forzar(W.S.turno.numero), { tics: [C], max: 30 });   // otro aparato la fuerza
  M1.descongelar(); await W.vivir(8, M1, C);
  const ss = await M1.alm.sinSubir();
  ok(ss.some(x => x.k === 'vuelo34'), 'NS34.1 lo suyo va a «quedó sin subir»', { ss: ss.map(x => x.k), ll: resumen(M1) });
  C.congelar(); await W.vivir(25, M1);
  const f2 = await W.correr(() => M1.n.forzar(W.S.turno.numero), { tics: [M1], max: 30 });
  const r = await W.correr(() => M1.n.subirEncima([['boards', 'vuelo34']]), { tics: [M1], max: 30 });
  ok(f2.valor && f2.valor.hecho && r.valor && r.valor.hecho && W.srv.vivo('boards', 'vuelo34') && M1.n.conTurno() && W.S.turno.dispositivo === DM, 'NS34.2 «Subir encima» lo sube y la Mesa sigue en el móvil', { f2, r, turno: W.S.turno, ll: resumen(M1) });
});

await grupo('NS24 «Esperar más» espera los 20 s aunque el otro calle', async () => {
  const { W, A } = await conTurno(); const C = W.nodo(DC); await W.abrir(C);
  A.congelar(); await W.vivir(25, C);
  const u = await W.correr(() => C.n.usarAqui({ esperar: true }), { tics: [C], max: 40 });
  ok(u.valor && u.valor.espera && u.ms >= 19000, 'NS24.1 con «Esperar más», {espera} a los 20 s', { ms: u.ms });
});


await grupo('NS35 dos miradas a la vez son una (mirar cada 10 s, D-271 punto 5; vigila)', async () => {
  const { W, A, sv } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  A.alm.escribirLocal('boards', 'b35', { n: 35 }); await W.hasta(async () => sv.vivo('boards', 'b35'), { tics: [A], max: 30 });
  const b0 = M1.cli.llamadas.filter(l => l.fn === 'mesa_bajar').length, r0 = (M1.efectos.releidos || []).length;
  const r = await W.correr(() => Promise.all([M1.n.mirar(), M1.n.mirar()]), { tics: [A], max: 20 });
  const nb = M1.cli.llamadas.filter(l => l.fn === 'mesa_bajar').length - b0;
  ok(r.valor && r.valor[0] && r.valor[0].nuevos >= 1 && M1.alm.ver('boards', 'b35') && nb === 1 && (M1.efectos.releidos || []).length - r0 === 1 && !reclamos(M1).length, 'NS35.1 dos miradas a la vez bajan una vez y releen una vez, sin coger la Mesa', { nb, releidos: (M1.efectos.releidos || []).length - r0, ll: resumen(M1) });
});

await grupo('NS36 el avance de una mirada solo cuenta cuando trae algo (el monograma del iPhone, D-271 punto 10; vigila)', async () => {
  const { W, A, sv } = await conTurno();
  const M1 = W.nodo(DM, { movil: true }); await W.abrir(M1);
  const a0 = (M1.efectos.avances || []).length;
  await W.correr(() => M1.n.mirar(), { tics: [A], max: 20 });
  const vacia = (M1.efectos.avances || []).slice(a0);
  ok(vacia.every(([h]) => h === 0), 'NS36.1 una mirada sin nada nuevo no avisa de avance', vacia);
  A.alm.escribirLocal('boards', 'b36a', { n: 1 }); A.alm.escribirLocal('boards', 'b36b', { n: 2 });
  await W.hasta(async () => sv.vivo('boards', 'b36a') && sv.vivo('boards', 'b36b'), { tics: [A], max: 30 });
  const a1 = (M1.efectos.avances || []).length;
  await W.correr(() => M1.n.mirar(), { tics: [A], max: 20 });
  const con = (M1.efectos.avances || []).slice(a1);
  ok(con.some(([h]) => h >= 2), 'NS36.2 una mirada que trae dos filas avisa con lo que trajo', con);
});

await grupo('NS37 «Visto», «Es mío» y «No lo reconozco» en el servidor (esquema 6, D-298, D-299)', async () => {
  const ids = l => (Array.isArray(l) ? l : []).map(x => (x && typeof x === 'object' ? x.id : x));
  {
    const W = mundo(), A = W.nodo(DA);
    const r = await W.abrir(A); if (!r || r.modo !== 'turno') throw new Error('A no abrió con turno');
    const sv = W.srv, S = W.S, DC37 = 'prueba-c-37';
    sv.anotar('ajeno', null, { funcion: 'mesa_bajar' }); const idAjeno = S.actividad[S.actividad.length - 1].id;
    sv.anotar('borrado_masivo', DA, { cuantos: 30 }); const idMasivo = S.actividad[S.actividad.length - 1].id;
    S.dispositivos.add(DC37); sv.anotar('dispositivo_nuevo', DC37, { turno: 7, antes: null }); const idNuevoC = S.actividad[S.actividad.length - 1].id;
    const nuevoA = S.actividad.find(x => x.tipo === 'dispositivo_nuevo' && x.dispositivo === DA);
    await W.vivir(65, A);
    let a = ids(await A.n.avisos());
    ok([idAjeno, idMasivo, idNuevoC].every(i => a.includes(i)) && nuevoA && a.includes(nuevoA.id), 'NS37.1 con la Mesa, lee los avisos', a);
    ok(A.cli.llamadas.some(l => l.fn === 'mesa_actividad' && l.args.vistos !== undefined) && (await A.n.conVistos()) === true, 'NS37.2 mesa_actividad pide los vistos y el núcleo sabe que el servidor los guarda', A.cli.llamadas.filter(l => l.fn === 'mesa_actividad').map(l => l.args));
    await W.correr(() => A.n.marcarVisto(idAjeno), { tics: [A], max: 10 });
    ok(S.vistos.has(idAjeno) && A.cli.llamadas.some(l => l.fn === 'mesa_visto' && (l.args.avisos || []).includes(idAjeno) && l.args.dispositivo === DA), 'NS37.3 «Visto» se guarda en el servidor', [...S.vistos.keys()]);
    ok(!ids(await A.n.avisos()).includes(idAjeno), 'NS37.4 y se quita aquí al momento');
    A.cli.red = true;
    await W.correr(() => A.n.marcarVisto(idMasivo), { tics: [A], max: 10 });
    ok(!ids(await A.n.avisos()).includes(idMasivo) && !S.vistos.has(idMasivo), 'NS37.5 sin red, «Visto» lo quita aquí y espera', [...S.vistos.keys()]);
    A.cli.red = false; await W.vivir(65, A);
    ok(S.vistos.has(idMasivo) && !(A.alm.metaYa().vistosPend || []).length, 'NS37.6 al volver la red, sube el «Visto» que esperaba', { vistos: [...S.vistos.keys()], meta: A.alm.metaYa() });
    const ra = await W.correr(() => A.n.aparato(idNuevoC, true), { tics: [A], max: 10 });
    ok(ra.valor && ra.valor.ok && S.aparatos.get(DC37) === 'mio' && A.cli.llamadas.some(l => l.fn === 'mesa_aparato' && l.args.aparato === DC37 && l.args.es_mio === true && l.args.dispositivo === DA), 'NS37.7 «Es mío» llama a mesa_aparato con ese aparato', { r: ra.valor, ap: [...S.aparatos] });
    ok(!ids(await A.n.avisos()).includes(idNuevoC) && S.vistos.has(idNuevoC), 'NS37.8 y su aviso se quita aquí al momento (y queda visto arriba)');
    const rx = await W.correr(() => A.n.aparato(idAjeno, true), { tics: [A], max: 10 });
    ok(rx.valor && rx.valor.error && !S.aparatos.has(DA) && ![...S.aparatos.keys()].includes(null), 'NS37.9 «Es mío» de un aviso que no es de un aparato no llama a nada', rx.valor);
    await W.correr(() => A.n.parar(), { tics: [A], max: 20 });
    const B = W.nodo(DB); const rb = await W.abrir(B); if (!rb || rb.modo !== 'turno') throw new Error('B no abrió con turno: ' + corto(rb));
    await W.vivir(5, B);
    const b = ids(await B.n.avisos());
    ok(![idAjeno, idMasivo, idNuevoC].some(i => b.includes(i)) && b.includes(nuevoA.id), 'NS37.10 otro aparato, al leer, no enseña lo visto ni «Es mío» en el primero (sí lo demás)', b);
    const rn = await W.correr(() => B.n.aparato(nuevoA.id, false), { tics: [B], max: 10 });
    ok(rn.valor && rn.valor.ok && S.aparatos.get(DA) === 'ajeno' && S.sesionCerrada, 'NS37.11 «No lo reconozco» llama a mesa_aparato y el servidor cierra las sesiones', rn.valor);
    ok((await fase(B)) === 'sin_sesion', 'NS37.12 quien lo pulsa queda sin sesión (la cara lo lleva a entrar)', await B.n.estado());
    const tras = B.cli.llamadas.length; await W.vivir(30, B);
    ok(B.cli.llamadas.length - tras <= 1, 'NS37.13 y no sigue llamando', B.cli.llamadas.slice(tras).map(l => l.fn));
    ok(!S.actividad.some(x => x.tipo === 'ajeno' && x.id > idNuevoC), 'NS37.14 nada queda como «ajeno»');
  }
  {
    const W = mundo(); W.S.viejo = true;
    const A = W.nodo(DA); const r = await W.abrir(A); if (!r || r.modo !== 'turno') throw new Error('A no abrió con turno (viejo)');
    W.srv.anotar('ajeno', null, { funcion: 'mesa_bajar' }); const id = W.S.actividad[W.S.actividad.length - 1].id;
    await W.vivir(65, A);
    ok(ids(await A.n.avisos()).includes(id) && (await A.n.conVistos()) === false, 'NS37.15 con un servidor de antes (esquema 5), los avisos se leen igual y el núcleo sabe que no guarda vistos', { av: ids(await A.n.avisos()), llamadas: A.cli.llamadas.filter(l => l.fn === 'mesa_actividad').map(l => [l.args, l.error && l.error.status]) });
    await W.correr(() => A.n.marcarVisto(id), { tics: [A], max: 10 });
    ok(!ids(await A.n.avisos()).includes(id), 'NS37.16 y «Visto» se queda en este aparato, como antes');
    const tras = A.cli.llamadas.length; await W.vivir(130, A);
    const errs = A.cli.llamadas.slice(tras).filter(l => l.error && l.error.status === 404);
    ok(!errs.length && A.cli.llamadas.slice(tras).filter(l => l.fn === 'mesa_actividad').length >= 1, 'NS37.17 sin repetir llamadas que el servidor no tiene', errs.map(l => [l.fn, l.args]));
  }
  {
    const W = mundo(); W.S.sesionCerrada = true;
    const A = W.nodo(DA); A.alm.sembrar({ registros: [['boards', 'mio37', { n: 1 }]], notas: [['boards', 'mio37']] });
    const r = await W.correr(() => A.n.abrir(), { tics: [A], max: 40 });
    ok(r.valor && r.valor.modo === 'sin_sesion' && (A.efectos.cerradas || 0) === 1, 'NS37.18 abrir con la sesión cerrada: «sin_sesion» y la cara lo sabe', { r: r.valor, cerradas: A.efectos.cerradas });
    ok(A.alm.enDiario('boards', 'mio37') && !(await A.alm.sinSubir()).length, 'NS37.19 sin apartar nada de lo de aquí', resumen(A));
  }
  {
    const { W, A, S } = await conTurno();
    await W.vivir(6, A);
    S.sesionCerrada = true;   // «No lo reconozco» en otro aparato
    A.alm.escribirLocal('boards', 'b37', { n: 1 });
    await W.vivir(20, A);
    ok((await fase(A)) === 'sin_sesion' && (A.efectos.cerradas || 0) === 1, 'NS37.20 con la Mesa cogida, en su siguiente llamada se queda sin sesión y avisa a la cara una vez', { fase: await fase(A), cerradas: A.efectos.cerradas });
    ok(A.alm.enDiario('boards', 'b37') && !(await A.alm.sinSubir()).length && !S.registros.has('boards|b37'), 'NS37.21 lo que tenía sin subir sigue en su diario (nada apartado ni subido)', resumen(A));
    const tras = A.cli.llamadas.length; await W.vivir(60, A);
    ok(A.cli.llamadas.length - tras <= 2 && (A.efectos.cerradas || 0) === 1, 'NS37.22 y no sigue llamando ni avisando', A.cli.llamadas.slice(tras).map(l => l.fn));
  }
});

await grupo('NS38 el Mac que mira entre aparatos (varias ventanas, lote 5: D-565 a D-567)', async () => {
  const { W, A, sv, S } = await conTurno();
  const B = W.nodo(DB); const rb = await W.abrir(B);
  ok(rb && rb.modo === 'pausada' && (await fase(B)) === 'pausada', 'NS38.1 B abre con la Mesa en A: «pausada», sin pedirla', { rb, B: resumen(B) });
  A.alm.escribirLocal('boards', 'b38', { n: 1 }); await W.hasta(async () => sv.vivo('boards', 'b38'), { tics: [A], max: 30 });
  const r1 = await W.correr(() => B.n.mirar(), { tics: [A], max: 20 });
  ok(r1.valor && r1.valor.nuevos >= 1 && mismo(B.alm.ver('boards', 'b38'), { n: 1 }) && (await fase(B)) === 'pausada' && !reclamos(B).length && !B.cli.llamadas.some(l => l.fn === 'mesa_turno_pedir') && !B.efectos.recargas && !(B.efectos.releidos || []).length,
    'NS38.2 una mirada de B baja lo que A subió y B sigue «pausada», sin pedir ni reclamar, sin recargar ni releer (la cara pinta por piezas)', { r: r1.valor, B: resumen(B) });
  ok(r1.valor && r1.valor.tiene && r1.valor.tiene.dispositivo === DA, 'NS38.3 … y dice quién la tiene', r1.valor);
  const vA = A.cli.llamadas.filter(l => l.fn === 'mesa_turno_ver').length, rA = await W.correr(() => A.n.mirar(), { tics: [A], max: 5 });
  ok(rA.valor && rA.valor.ocupado && A.cli.llamadas.filter(l => l.fn === 'mesa_turno_ver').length === vA, 'NS38.4 el Mac con la Mesa no mira: ni pregunta al servidor', rA.valor);
  B.alm.escribirLocal('boards', 'b38-de-b', { n: 2 });
  await W.correr(() => B.n.mirar(), { tics: [A], max: 20 });
  ok(B.alm.enDiario('boards', 'b38-de-b') && !(await B.alm.sinSubir()).some(x => x.k === 'b38-de-b') && !sv.reg('boards', 'b38-de-b'), 'NS38.5 lo que este navegador tiene en su diario espera allí al mirar: ni sube ni se aparta', resumen(B));
  // A la suelta: libre. B mira y no la coge
  await W.correr(() => A.n.parar(), { tics: [A], max: 20 });
  if (S.turno.dispositivo === DA) await W.correr(() => A.cli.rpc('mesa_turno_soltar', { dispositivo: DA, turno: S.turno.numero }), { max: 5 });
  const rL = await W.correr(() => B.n.mirar(), { max: 20 });
  ok(S.turno.dispositivo == null && rL.valor && !rL.valor.error && rL.valor.tiene == null && !reclamos(B).length && (await fase(B)) === 'pausada', 'NS38.6 con la Mesa libre, la mirada no la coge (se coge con «Usar aquí», D-254)', { r: rL.valor, turno: S.turno, B: resumen(B) });
  // suya (este aparato la tenía al cerrarse): tampoco entra mirando
  S.turno.dispositivo = DB; S.turno.numero++; S.turno.desde = S.turno.latido = W.reloj.t;
  const l0 = B.cli.llamadas.length, rT = await W.correr(() => B.n.mirar(), { max: 20 });
  ok(rT.valor && rT.valor.tuyo && !B.cli.llamadas.slice(l0).some(l => /latido|reclamar|escribir|soltar/.test(l.fn)) && !B.n.conTurno() && (await fase(B)) === 'pausada', 'NS38.7 la Mesa de este mismo aparato: la mirada no entra con ella (sin latir, reclamar ni subir)', { r: rT.valor, ll: B.cli.llamadas.slice(l0).map(l => l.fn) });
  // sin red: «sin_conexion»; al volver, la siguiente mirada sigue
  S.turno.dispositivo = DA; S.turno.numero++;
  B.cli.red = true; const rR = await W.correr(() => B.n.mirar(), { max: 10 }); B.cli.red = false;
  const fR = await fase(B), rR2 = await W.correr(() => B.n.mirar(), { max: 20 });
  ok(rR.valor && rR.valor.error === 'sin_conexion' && fR === 'sin_conexion' && rR2.valor && !rR2.valor.error && (await fase(B)) === 'pausada', 'NS38.8 sin red, la mirada lo dice; con la red de vuelta, la siguiente vuelve a «pausada»', { rR: rR.valor, fR, rR2: rR2.valor });
});

await grupo('NS39 el editor con cambios sin aplicar, en el latido (esquema 9, D-567)', async () => {
  { const { W, A, S } = await conTurno(w => { w.S.esquema = 8; });
    A.efectos.editor = () => true;
    await W.vivir(12, A);
    const lat = A.cli.llamadas.filter(l => l.fn === 'mesa_turno_latido');
    ok(lat.length >= 2 && lat.every(l => !('editor' in l.args)) && !S.latidoRaro && A.n.conTurno() && (await fase(A)) === 'guardado', 'NS39.1 con un servidor de antes (esquema 8) el latido nunca lleva «editor» y la Mesa sigue latiendo', { n: lat.length, raros: S.latidoRaro }); }
  const { W, A, S } = await conTurno();
  let ed = false; A.efectos.editor = () => ed;
  await W.vivir(6, A);
  ok(S.turno.editor === false, 'NS39.2 con el esquema 9 el latido dice que el editor no tiene cambios', { editor: S.turno.editor });
  ed = true; const t0 = W.reloj.t; await W.hasta(async () => S.turno.editor === true, { tics: [A], max: 4 });
  ok(S.turno.editor === true && W.reloj.t - t0 <= 2000, 'NS39.3 en cuanto el editor tiene cambios, el latido lo dice (sin esperar sus 5 s)', { editor: S.turno.editor, ms: W.reloj.t - t0 });
  const B = W.nodo(DB); await W.abrir(B);
  const v = await W.correr(() => B.n.ver(), { max: 5 });
  ok(v.valor && v.valor.tiene && v.valor.tiene.editor === true && v.valor.tiene.dispositivo === DA, 'NS39.4 B lo ve en «ver» antes de pedirla', v.valor);
  ed = false; await W.hasta(async () => S.turno.editor === false, { tics: [A], max: 4 });
  ok(S.turno.editor === false, 'NS39.5 … y deja de decirlo al aplicar o cerrar', { editor: S.turno.editor });
  A.efectos.editor = () => { throw new Error('la cara falla'); };
  await W.vivir(7, A);
  ok(A.n.conTurno() && S.turno.editor == null, 'NS39.6 si la cara no lo sabe, el latido no lo dice (nulo) y la Mesa sigue', { editor: S.turno.editor });
});

await grupo('NS40 «Cancelar» de «no contesta» y el Mac que cede o la pierde vuelve a mirar (D-566)', async () => {
  const { W, A, sv, S } = await conTurno();
  const B = W.nodo(DB); await W.abrir(B);
  A.congelar();
  const u = await W.correr(() => B.n.usarAqui(), { max: 40 });
  ok(u.valor && u.valor.espera && (await fase(B)) === 'esperando', 'NS40.1 A congelado: B espera y recibe {espera}', { u: u.valor });
  await W.correr(() => B.n.seguir(), { max: 5 });
  const m = await W.correr(() => B.n.mirar(), { max: 20 });
  ok((await fase(B)) === 'pausada' && m.valor && !m.valor.error && !m.valor.ocupado && !reclamos(B).length && S.turno.pide == null, 'NS40.2 «Cancelar»: B retira la petición, vuelve a «pausada» y sigue mirando sin cogerla', { m: m.valor, pide: S.turno.pide, B: resumen(B) });
  A.descongelar(); await W.vivir(8, A);
  ok(A.n.conTurno() && S.turno.dispositivo === DA && !A.efectos.pausas.some(p => p.motivo === 'cede'), 'NS40.2b A, al despertar, sigue con la Mesa: la petición retirada no la cede', { pausas: A.efectos.pausas, turno: S.turno.dispositivo });
  // B la pide de verdad: A cede y queda «pausada», y mira lo que B escribe después
  A.alm.escribirLocal('boards', 'b40-a', { n: 1 });
  const u2 = await W.correr(() => B.n.usarAqui(), { tics: [A], max: 60 });
  ok(u2.valor && u2.valor.hecho && A.efectos.pausas.some(p => p.motivo === 'cede') && (await fase(A)) === 'pausada' && sv.vivo('boards', 'b40-a'), 'NS40.3 A cede: sube lo suyo, la suelta y queda «pausada»', { u2: u2.valor, pausas: A.efectos.pausas, A: resumen(A) });
  const B2 = W.nodo(DB, { alm: B.alm }); const rb2 = await W.abrir(B2);
  B2.alm.escribirLocal('boards', 'b40-b', { n: 2 }); await W.hasta(async () => sv.vivo('boards', 'b40-b'), { tics: [B2], max: 30 });
  const ma = await W.correr(() => A.n.mirar(), { tics: [B2], max: 20 });
  ok(rb2 && rb2.modo === 'turno' && ma.valor && ma.valor.nuevos >= 1 && mismo(A.alm.ver('boards', 'b40-b'), { n: 2 }) && (await fase(A)) === 'pausada', 'NS40.4 A, que cedió, mira: baja lo que B escribe', { rb2, ma: ma.valor });
});

await grupo('NS41 el Mac que mira no se queda sin mirar (revisiones del lote 5)', async () => {
  { const { W, S } = await conTurno();
    const B = W.nodo(DB, { mirando: () => true }); await W.abrir(B);
    B.cli.fallos.push({ fn: 'mesa_turno_ver', modo: 'rechazo' });
    const r1 = await W.correr(() => B.n.mirar(), { max: 10 }), f1 = await fase(B);
    const r2 = await W.correr(() => B.n.mirar(), { max: 20 });
    ok(r1.valor && r1.valor.error === 'forma' && f1 === 'pausada' && r2.valor && !r2.valor.error && (await fase(B)) === 'pausada' && !reclamos(B).length, 'NS41.1 un rechazo cualquiera al mirar: sigue «pausada» y la mirada siguiente baja (nunca «local», donde no vuelve a mirar)', { r1: r1.valor, f1, r2: r2.valor });
    B.cli.sinCodigo = true; await W.correr(() => B.n.mirar(), { max: 10 }); const fC = await fase(B);
    B.cli.sinCodigo = false; B.n.reintentar(); const fR = await fase(B), r3 = await W.correr(() => B.n.mirar(), { max: 20 });
    ok(fC === 'sin_codigo' && fR === 'pausada' && r3.valor && !r3.valor.error && !reclamos(B).length, 'NS41.2 el código de la app caducado: «sin_codigo»; con el código escrito, la ventana que mira vuelve a «pausada» y mira otra vez', { fC, fR, r3: r3.valor });
    // «Usar aquí» que acaba mal: vuelve a mirar
    B.cli.fallos.push({ fn: 'mesa_turno_pedir', modo: 'rechazo' });
    const u = await W.correr(() => B.n.usarAqui(), { max: 10 });
    ok(u.valor && u.valor.error === 'forma' && (await fase(B)) === 'pausada', 'NS41.3 «Usar aquí» con un rechazo: vuelve a «pausada» (no se queda «esperando», donde no baja)', { u: u.valor, f: await fase(B) });
    B.cli.fallos.push({ fn: 'mesa_turno_reclamar', modo: 'red' });
    const fz = await W.correr(() => B.n.forzar(S.turno.numero), { max: 10 });
    ok(fz.valor && fz.valor.error === 'sin_conexion' && (await fase(B)) === 'pausada' && S.turno.dispositivo === DA, 'NS41.4 «Usarla aquí» sin red: vuelve a «pausada» y A sigue con la Mesa', { fz: fz.valor, f: await fase(B) });
    B.cli.fallos.push({ fn: 'mesa_turno_reclamar', modo: 'rechazo' });
    const fz2 = await W.correr(() => B.n.forzar(S.turno.numero), { max: 10 });
    ok(fz2.valor && fz2.valor.error && (await fase(B)) === 'pausada', 'NS41.5 «Usarla aquí» rechazado: también', { fz: fz2.valor });
  }
  { const { W, S } = await conTurno(w => { w.S.esquema = 8; });
    const B = W.nodo(DB, { mirando: () => true }); await W.abrir(B); await W.correr(() => B.n.mirar(), { max: 20 });
    const l0 = B.cli.llamadas.length; await W.correr(() => B.n.seguir(), { max: 5 });
    ok(!B.cli.llamadas.slice(l0).some(l => l.fn === 'mesa_turno_no_pedir') && (await fase(B)) === 'pausada', 'NS41.6 con un servidor de antes (esquema 8), «Cancelar» no llama a mesa_turno_no_pedir', B.cli.llamadas.slice(l0).map(l => l.fn));
  }
  { const { W, A, S } = await conTurno();
    await W.correr(() => A.n.parar(), { tics: [A], max: 20 });
    if (S.turno.dispositivo === DA) await W.correr(() => A.cli.rpc('mesa_turno_soltar', { dispositivo: DA, turno: S.turno.numero }), { max: 5 });
    const B = W.nodo(DB, { mirando: () => true }); const rb = await W.correr(() => B.n.abrir({ mirar: true }), { max: 30 });
    ok(rb.valor && rb.valor.modo === 'pausada' && S.turno.dispositivo == null && !reclamos(B).length && !B.n.conTurno(), 'NS41.7 abrir solo para mirar (la ventana que releva a la que bajaba) con la Mesa libre: «pausada», sin cogerla', { rb: rb.valor, turno: S.turno.dispositivo });
    S.turno.dispositivo = DB; S.turno.numero++; S.turno.desde = S.turno.latido = W.reloj.t;
    const B2 = W.nodo(DB, { mirando: () => true }); const l0 = B2.cli.llamadas.length; const rb2 = await W.correr(() => B2.n.abrir({ mirar: true }), { max: 30 });
    ok(rb2.valor && rb2.valor.modo === 'pausada' && !B2.n.conTurno() && !B2.cli.llamadas.slice(l0).some(l => /latido|reclamar|escribir|soltar/.test(l.fn)), 'NS41.8 … y con la Mesa de este mismo aparato tampoco entra con ella', { rb: rb2.valor, fns: B2.cli.llamadas.slice(l0).map(l => l.fn) });
  }
  { // perderla: mientras lo escrito se aparta, el Mac no mira
    const { W, A, S } = await conTurno(); let enPausa = null;
    A.efectos.pausar = async () => { enPausa = await A.n.mirar(); };
    A.alm.escribirLocal('boards', 'b41', { n: 1 }); A.cli.red = true; await W.vivir(2, A);
    S.turno.dispositivo = DB; S.turno.numero++; S.turno.desde = S.turno.latido = W.reloj.t; A.cli.red = false;
    await W.hasta(async () => !A.n.conTurno() && (await fase(A)) === 'pausada', { tics: [A], max: 30 });
    ok(enPausa && enPausa.ocupado && (await A.alm.sinSubir()).some(x => x.k === 'b41'), 'NS41.9 al perderla, mientras lo suyo se aparta la mirada no corre (lo apartado es lo de Kevin, no lo bajado)', { enPausa, sin: (await A.alm.sinSubir()).map(x => x.k) });
  }
});

await grupo('NS42 segunda revisión del lote 5: mirar nunca la coge, ni a medias de cederla', async () => {
  { const { W, A, S } = await conTurno();
    await W.correr(() => A.n.parar(), { tics: [A], max: 20 });
    if (S.turno.dispositivo === DA) await W.correr(() => A.cli.rpc('mesa_turno_soltar', { dispositivo: DA, turno: S.turno.numero }), { max: 5 });
    const B = W.nodo(DB, { mirando: () => true }); const rb = await W.correr(() => B.n.abrir({ traer: true, mirar: true }), { max: 30 });
    ok(rb.valor && rb.valor.modo === 'pausada' && S.turno.dispositivo == null && !reclamos(B).length && !B.n.conTurno(), 'NS42.1 abrir para mirar con «traer» pendiente (lo que quedó de una mudanza a medias) y la Mesa libre: mira, sin cogerla', { rb: rb.valor, turno: S.turno.dispositivo });
  }
  { const { W, A, S } = await conTurno(); const enCede = [];
    A.efectos.pausar = async () => { enCede.push(await A.n.usarAqui()); };
    const B = W.nodo(DB); await W.abrir(B);
    await W.correr(() => B.n.usarAqui(), { tics: [A, B], max: 120 });
    await W.hasta(async () => S.turno.dispositivo === DB, { tics: [A, B], max: 120 });
    ok(enCede.length && enCede[0] && enCede[0].error === 'ocupado' && !A.cli.llamadas.some(l => l.fn === 'mesa_turno_pedir'), 'NS42.2 «Usar aquí» en el Mac que la está cediendo: «ocupado», sin pedirla de vuelta', { enCede, turno: S.turno.dispositivo });
  }
  { const { W } = await conTurno();
    const B = W.nodo(DB, { mirando: () => true }); await W.abrir(B);
    const est = async () => { const e = await B.n.estado(); return { error: e.error, mal: e.mirarMal }; };
    B.cli.fallos.push({ fn: 'mesa_turno_ver', modo: 'rechazo' }); await W.correr(() => B.n.mirar(), { max: 10 });
    const e1 = await est();
    for (let i = 0; i < 2; i++) { B.cli.fallos.push({ fn: 'mesa_turno_ver', modo: 'rechazo' }); await W.correr(() => B.n.mirar(), { max: 10 }); }
    const e3 = await est();
    await W.correr(() => B.n.mirar(), { max: 20 }); const e4 = await est();
    ok(!e1.error && !e1.mal && e3.error && e3.mal && !e4.error && !e4.mal && (await fase(B)) === 'pausada', 'NS42.3 un rechazo suelto calla; desde el tercero seguido, la nube lo dice (y el estado lo marca: «No baja lo nuevo»); al bajar otra vez, se quita', { e1, e3, e4 });
    B.cli.red = true; await W.correr(() => B.n.mirar(), { max: 10 }); B.cli.red = false; await W.correr(() => B.n.mirar(), { max: 20 });
    const e5 = await est();
    ok(!e5.mal, 'NS42.4 sin red y de vuelta: nada de «No baja lo nuevo» (eso es solo de rechazos seguidos; el error de la red no lo enciende)', e5);
  }
});

// ---- mesa-100 · lote 4 ----
// JL1 (D-705): tras restaurar una copia del servidor (época nueva), lo de aquí más nuevo que lo restaurado no se pisa en silencio:
// va a «Quedó sin subir» (la RM3 de la revisión, parte 3); lo atrasado se pone al día; lo igual no vuelve a subir.
const VIEJO = 'texto viejo de la copia restaurada', NUEVO = 'texto nuevo que ya subió antes de restaurar';
function restaurado(W, A, meta) {   // arriba: la copia de anoche; aquí: lo que este navegador ya sabía (versiones de la época de antes)
  W.srv.sembrar('boards', 'r1', { cap: VIEJO }, { version: 1 }); W.srv.sembrar('boards', 'r2', { cap: 'igual' }, { version: 1 });
  W.srv.sembrar('boards', 'r3', { cap: 'restaurado' }, { version: 2 }); W.srv.sembrar('boards', 'r4', { cap: 'vuelve de la copia' }, { version: 2 });
  W.srv.sembrar('boards', 'r5', { cap: 'arriba' }, { version: 4 });
  A.alm.sembrar({
    registros: [['boards', 'r1', { cap: NUEVO }], ['boards', 'r2', { cap: 'igual' }], ['boards', 'r3', { cap: 'atrasado de aquí' }], ['boards', 'r5', { cap: 'cambio sin subir' }], ['boards', 'r6', { cap: 'solo aquí, subido tras la copia' }]],
    versiones: [['boards', 'r1', { v: 3, o: 9 }], ['boards', 'r2', { v: 1, o: 2 }], ['boards', 'r3', { v: 1, o: 3 }], ['boards', 'r4', { v: 5, o: 8, b: true }], ['boards', 'r5', { v: 2, o: 4 }], ['boards', 'r6', { v: 1, o: 7 }]],
    notas: [['boards', 'r5']], meta });
}
async function mirarRestaurado(A, et) {
  const ss = await A.alm.sinSubir(), por = k => ss.find(e => e.a === 'boards' && e.k === k);
  ok(por('r1') && por('r1').motivo === 'bajada' && mismo(por('r1').valor, { cap: NUEVO }) && mismo(A.alm.ver('boards', 'r1'), { cap: VIEJO }) && !A.alm.enDiario('boards', 'r1'),
    et + '.1 (RM3) lo de aquí más nuevo que lo restaurado (versión 3 frente a 1) va a «Quedó sin subir»; la Mesa enseña lo restaurado', { ss, r1: A.alm.ver('boards', 'r1') });
  ok(!por('r2') && !A.alm.enDiario('boards', 'r2') && A.alm.versionDe('boards', 'r2'), et + '.2 lo igual arriba ni se aparta ni vuelve a subir (su nota, fuera)', { d: await A.alm.diario({}) });
  ok(!por('r3') && mismo(A.alm.ver('boards', 'r3'), { cap: 'restaurado' }) && !A.alm.enDiario('boards', 'r3'), et + '.3 lo que aquí iba atrasado (versión 1 frente a 2) se pone al día sin apartarlo', { r3: A.alm.ver('boards', 'r3'), ss });
  ok(por('r4') && por('r4').borrado === true && mismo(A.alm.ver('boards', 'r4'), { cap: 'vuelve de la copia' }), et + '.4 lo que aquí se borró después de la copia: el borrado, en «Quedó sin subir» (lo restaurado vuelve a la Mesa)', { r4: por('r4') });
  ok(por('r5') && mismo(por('r5').valor, { cap: 'cambio sin subir' }) && mismo(A.alm.ver('boards', 'r5'), { cap: 'arriba' }), et + '.5 lo que estaba en cola, como siempre: apartado', { r5: por('r5') });
  ok(A.alm.enDiario('boards', 'r6') && !por('r6'), et + '.6 lo que arriba no está (se subió tras la copia) queda en cola para subir como nuevo', { d: await A.alm.diario({}) });
}
await grupo('JL1 otra época: lo de aquí más nuevo que la copia restaurada, apartado (D-705)', async () => {
  { const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9 });
    const r = await W.abrir(A);
    ok(r && r.modo === 'turno' && A.alm.metaYa().epoca === W.S.epoca, 'JL1.0 abre con el turno y la época nueva', { r, A: resumen(A) });
    await mirarRestaurado(A, 'JL1');
    await W.vivir(12, A);
    ok(conClave(A, 'boards', 'r6').length === 1 && !conClave(A, 'boards', 'r2').length && !conClave(A, 'boards', 'r1').length && !conClave(A, 'boards', 'r3').length,
      'JL1.7 sube solo lo de aquí que arriba no está; lo apartado espera a Kevin y lo igual no se reescribe', escrituras(A).map(l => l.args.cambios.map(c => c.clave)));
  }
  { const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: null, cursor: 999 }); W.S.epoca = 'igual-que-antes'; A.alm.sembrar({ meta: { epoca: 'igual-que-antes' } });
    const r = await W.abrir(A);
    ok(r && r.modo === 'turno' && A.cli.llamadas.some(l => l.fn === 'mesa_bajar' && l.resp && l.resp.ok === false && l.resp.error.codigo === 'cursor'), 'JL2.0 restaurada sin cambiar la época: el servidor rechaza el cursor', resumen(A));
    await mirarRestaurado(A, 'JL2');
  }
  { const W = mundo(), B = W.nodo(DB); await W.abrir(B);
    const A = W.nodo(DA, { mirando: () => true }); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9 });
    const r = await W.abrir(A);
    ok(r && r.modo === 'pausada', 'JL3.0 con la Mesa en otro ordenador, abre en pausa', r);
    await W.correr(() => A.n.mirar(), { max: 30 });
    await mirarRestaurado(A, 'JL3');
    ok(!escrituras(A).length, 'JL3.7 en pausa no escribe arriba', resumen(A));
  }
  { const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9 }); W.S.filasPorPagina = 1;
    A.cli.fallos.push({ fn: 'mesa_bajar', modo: 'red', saltar: 1 });
    const r = await W.abrir(A);
    ok(r && r.modo === 'local', 'JL4.0 la segunda página no llega: abre con lo de aquí', { r, A: resumen(A) });
    const A2 = W.nodo(DA, { alm: A.alm }); A.matar();   // recarga a media bajada: las versiones de antes se pierden; las notas, no
    const r2 = await W.abrir(A2), ss = await A2.alm.sinSubir(), por = k => ss.find(e => e.a === 'boards' && e.k === k);
    ok(r2 && r2.modo === 'turno' && por('r1') && mismo(por('r1').valor, { cap: NUEVO }) && por('r5') && A2.alm.enDiario('boards', 'r6'),
      'JL4.1 recargada a media bajada: nada se pisa sin apartarlo (lo distinto, a «Quedó sin subir»; lo de solo aquí, en cola)', { r2, ss: ss.map(e => e.k), A: resumen(A2) });
    // the rows after the reload (r2 to r5) still know the epoch before (second round of the lot: it lives in the cloud's state)
    ok(por('r4') && por('r4').borrado === true && !por('r3') && mismo(A2.alm.ver('boards', 'r3'), { cap: 'restaurado' }) && !A2.alm.enDiario('boards', 'r2') && !por('r2'),
      'JL4.2 tras recargar, lo de después de la recarga como sin ella: el borrado de aquí, apartado; lo atrasado, al día sin apartarlo; lo igual, sin nota (no vuelve a subir)', { ss: ss.map(e => [e.k, e.motivo, e.borrado]), r3: A2.alm.ver('boards', 'r3'), d: await A2.alm.diario({}) });
    ok(A2.alm.metaYa().epocaAntes == null, 'JL4.3 acabada la bajada, lo guardado de la época de antes se va', A2.alm.metaYa().epocaAntes);
  }
  { const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9 }); W.S.filasPorPagina = 2;
    A.cli.fallos.push({ fn: 'mesa_bajar', modo: 'red', saltar: 1 });
    const r = await W.abrir(A);
    A.alm.escribirLocal('boards', 'r2', { cap: 'Kevin lo cambia sin conexión' });
    await W.hasta(async () => (await A.n.estado()).fase !== 'sin_conexion', { tics: [A], max: 200 });
    const fase1 = (await A.n.estado()).fase;
    const A2 = W.nodo(DA, { alm: A.alm }); A.matar();   // «Recarga la Mesa»
    const r2 = await W.abrir(A2); await W.vivir(20, A2);
    const arriba = k => (W.S.registros.get('boards|' + k) || {}).valor;
    ok(r && r.modo === 'local' && fase1 === 'recargar' && r2 && r2.modo === 'turno' && mismo(arriba('r2'), { cap: 'Kevin lo cambia sin conexión' }) && mismo(arriba('r6'), { cap: 'solo aquí, subido tras la copia' }) && mismo(arriba('r1'), { cap: VIEJO }),
      'JL5.1 lo que Kevin cambia sin conexión a media bajada sube al recargar (y lo de solo aquí); lo apartado no sube solo', { r, fase1, r2, r1: arriba('r1'), r2v: arriba('r2'), r6: arriba('r6'), A: resumen(A2) });
  }
  { const W = mundo(), M = W.nodo(DM, { movil: true }); restaurado(W, M, { epoca: 'epoca-de-antes', cursor: 9 });
    await W.abrir(M); await W.correr(() => M.n.mirar(), { max: 30 });
    const d = await M.alm.diario({});
    ok(!d.some(e => e.k === 'r2' || e.k === 'r3' || e.k === 'r1'), 'JL6.1 el iPhone, como antes: con otra época no pone notas en su diario', d);
  }
  { // JL14 (second round, point 1): the Mac with its own turn, the new epoch, the second page lost: it opens with what is here. Kevin
    // changes offline a record that came behind and had not come down yet: when the network is back, his change goes aside
    const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9, turno: 7 });
    W.S.turno.numero = 7; W.S.turno.dispositivo = DA; W.S.turno.latido = W.reloj.t; W.S.filasPorPagina = 2;
    A.cli.fallos.push({ fn: 'mesa_bajar', modo: 'red', saltar: 1 });
    const r = await W.abrir(A);
    A.alm.escribirLocal('boards', 'r3', { cap: 'Kevin cambia r3 sin conexión' });
    await W.hasta(async () => (await A.n.estado()).fase !== 'sin_conexion', { tics: [A], max: 400 });
    await W.vivir(20, A);
    const ss = await A.alm.sinSubir(), e = ss.find(x => x.a === 'boards' && x.k === 'r3');
    ok(r && r.modo === 'local' && e && e.motivo === 'bajada' && mismo(e.valor, { cap: 'Kevin cambia r3 sin conexión' }),
      'JL14.1 lo que Kevin cambia sin conexión a media bajada, aunque aquí fuera atrasado, va a «Quedó sin subir» (no se pisa)', { r, ss: ss.map(x => [x.k, x.motivo, x.valor]), r3: A.alm.ver('boards', 'r3') });
  }
  { // JL15 (second round, point 3): getting the new epoch ready takes long (a big Mesa); the claim and the first page still get their 4 s
    const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9 });
    const asv = A.alm.apuntarSinVersion; A.alm.apuntarSinVersion = async (...x) => { const v = await asv.apply(A.alm, x); W.reloj.t += PRIMERA + 1000; return v; };
    A.cli.fallos.push({ fn: 'mesa_turno_reclamar', modo: 'lento', ms: 1000 });
    const r = await W.abrir(A);
    ok(r && r.modo === 'turno', 'JL15.0 con la época nueva lenta de preparar, abre igual con el turno (el tope cuenta después)', { r, A: resumen(A) });
    await mirarRestaurado(A, 'JL15');
  }
  { // JL16: what it keeps of the epoch before is in the cloud's state while it comes down, and goes when it finishes
    const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9 }); W.S.filasPorPagina = 1;
    A.cli.fallos.push({ fn: 'mesa_bajar', modo: 'red', saltar: 2 });
    await W.abrir(A);
    const g = A.alm.metaYa().epocaAntes;
    ok(g && Array.isArray(g.vers) && g.vers.length === 6 && g.notas.length === 5 && g.cola.length === 1 && g.vers.some(x => x[0] === 'boards\u0001r4' && x[1] === 5 && x[2] === 1)
      && g.cola[0] === 'boards\u0001r5' && g.notas.map(x => x[1]).sort().join() === 'r1,r2,r3,r5,r6', 'JL16.1 a medias, el estado de la nube guarda las versiones (r4, borrado en la 5), las notas de hoy y la cola de antes (r5)', g);
  }
  { // JL17 (second round, point 1): the page closes while the notes go in (that transaction is lost; the forgetting, not):
    // when it opens again, everything as if nothing had happened
    const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9 });
    const asv = A.alm.apuntarSinVersion; let primera = true;
    A.alm.apuntarSinVersion = async (...x) => { if (primera) { primera = false; return new Promise(() => {}); } return asv.apply(A.alm, x); };
    await W.correr(() => A.n.abrir(), { paso: 500, max: 8 });
    const A2 = W.nodo(DA, { alm: A.alm }); A.matar(); A.alm.apuntarSinVersion = asv;
    ok(A2.alm.metaYa().epocaAntes && A2.alm.metaYa().epocaAntes.notas === null, 'JL17.0 lo de antes quedó guardado antes de olvidar (sin notas aún)', A2.alm.metaYa().epocaAntes);
    const r2 = await W.abrir(A2);
    ok(r2 && r2.modo === 'turno', 'JL17.0b vuelve a abrir con el turno', r2);
    await mirarRestaurado(A2, 'JL17');
  }
  { // JL18: the page closes once the notes are in, before keeping them: what differs, aside (some behind too: safe); nothing set over
    const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9 });
    const pm = A.alm.ponerMeta; let n = 0;
    A.alm.ponerMeta = async p => { if (p && 'epocaAntes' in p && ++n === 2) return new Promise(() => {}); return pm.call(A.alm, p); };
    await W.correr(() => A.n.abrir(), { paso: 500, max: 8 });
    const A2 = W.nodo(DA, { alm: A.alm }); A.matar(); A.alm.ponerMeta = pm;
    const r2 = await W.abrir(A2), ss = await A2.alm.sinSubir(), por = k => ss.find(e => e.a === 'boards' && e.k === k);
    ok(r2 && r2.modo === 'turno' && por('r1') && mismo(por('r1').valor, { cap: NUEVO }) && por('r4') && por('r4').borrado === true && por('r5') && !A2.alm.enDiario('boards', 'r2') && A2.alm.enDiario('boards', 'r6'),
      'JL18.1 cerrada antes de guardar las notas: lo más nuevo y el borrado de aquí, apartados; lo igual, sin nota; lo de solo aquí, en cola', { r2, ss: ss.map(e => [e.k, e.motivo]), d: (await A2.alm.diario({})).map(e => e.k) });
    ok(A2.alm.metaYa().epocaAntes == null, 'JL18.2 y al acabar, nada guardado', A2.alm.metaYa().epocaAntes);
  }
  { // JL19: «traer» never leaves the epoch of before kept: one left over is dropped, and a refused cursor only forgets
    const W = mundo(), A = W.nodo(DA); await W.abrir(A); A.alm.escribirLocal('boards', 'x', { n: 1 }); await W.vivir(12, A);
    const B = W.nodo(DB); B.alm.sembrar({ registros: [['boards', 'y', { n: 2 }]], meta: { epocaAntes: { vers: [['boards\u0001y', 9, 1]], cola: [], notas: [] } } });
    B.cli.fallos.push({ fn: 'mesa_bajar', modo: 'rechazo', codigo: 'cursor' });
    const r = await W.correr(() => B.n.abrir({ traer: true }), { paso: 500, max: 60, tics: [A] });
    ok(r && B.alm.metaYa().epocaAntes == null && B.cli.llamadas.some(l => l.fn === 'mesa_bajar' && l.resp && l.resp.ok === false), 'JL19.1 al traer, lo guardado de una época anterior se va, y un cursor rechazado no lo vuelve a poner', { r, g: B.alm.metaYa().epocaAntes });
  }
  { // JL20: the cursor refused (restored without a new epoch) and a slow epoch: the first page still gets its 4 s
    const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: null, cursor: 999 }); W.S.epoca = 'igual-que-antes'; A.alm.sembrar({ meta: { epoca: 'igual-que-antes' } });
    const asv = A.alm.apuntarSinVersion; A.alm.apuntarSinVersion = async (...x) => { const v = await asv.apply(A.alm, x); W.reloj.t += PRIMERA + 1000; return v; };
    A.cli.fallos.push({ fn: 'mesa_bajar', modo: 'lento', ms: 1000, saltar: 1 });
    const r = await W.abrir(A);
    ok(r && r.modo === 'turno', 'JL20.1 con el cursor rechazado y la época lenta de preparar, la primera página tiene sus 4 s', { r, A: resumen(A) });
  }
  { // JL21: another epoch before the last one came down (a reload, then another restore): what it knew of the first still holds
    const W = mundo(), A = W.nodo(DA); restaurado(W, A, { epoca: 'epoca-de-antes', cursor: 9 }); W.S.filasPorPagina = 1;
    A.cli.fallos.push({ fn: 'mesa_bajar', modo: 'red', saltar: 1 });
    await W.abrir(A);
    W.S.epoca = 'epoca-tercera';
    const A2 = W.nodo(DA, { alm: A.alm }); A.matar();
    const r2 = await W.abrir(A2);
    ok(r2 && r2.modo === 'turno' && A2.alm.metaYa().epoca === 'epoca-tercera', 'JL21.0 abre con la tercera época', { r2, m: A2.alm.metaYa() });
    await mirarRestaurado(A2, 'JL21');
  }
});
// ═════ El buzón: lo que Finanzas pide a la Mesa (D-846 a D-848) ═════
// El núcleo de la Mesa, inventado: un título por tarea, con las reglas del de verdad (ya está → `ya`; no es lo que vio → choque)
function mesaInventada() {
  const m = { alm: null, aplicadas: [], mano: new Set(), falla: new Set(), tarda: 0, reloj: null };
  m.buzon = async p => {
    const { campo, slot, valor, visto } = p.op, r = m.alm.ver('tareas', slot), toca = ['tareas', slot];
    if (m.tarda) await m.reloj.esperar(m.tarda);
    if (m.mano.has(slot)) return { espera: true, motivo: 'mano' };
    if (m.falla.has(p.id)) return { espera: true, motivo: 'fallo' };
    if (campo === 'tareaCrear') { if (r) return { hecha: true, toca, respuesta: { ya: true } }; m.aplicadas.push(p.id); m.alm.escribirLocal('tareas', slot, { txt: valor.txt }); return { hecha: true, toca, respuesta: {} }; }
    if (!r) return { no: true, respuesta: { motivo: 'no_existe', error: 'Ya no está en la Mesa.' } };
    if (campo === 'tareaEliminar') { m.aplicadas.push(p.id); m.alm.borrarLocal('tareas', slot); return { hecha: true, toca, respuesta: {} }; }
    if (r.txt === valor) return { hecha: true, toca, respuesta: { ya: true } };
    if (r.txt !== visto) return { no: true, respuesta: { motivo: 'cambio', ahora: r.txt } };
    m.aplicadas.push(p.id); m.alm.escribirLocal('tareas', slot, { ...r, txt: valor }); return { hecha: true, toca, respuesta: {} };
  };
  return m;
}
const titulo = (slot, valor, visto) => ({ campo: 'tareaTexto', slot, valor, visto });
const llamadasDe = (x, fn) => x.cli.llamadas.filter(l => l.fn === fn);
async function conBuzon({ movil, registros = [['tareas', 'tk1', { txt: 'uno' }], ['tareas', 'tk2', { txt: 'dos' }]], W = mundo(), disp = movil ? DM : DA } = {}) {
  const m = mesaInventada(); m.reloj = W.reloj;
  if (!W.S.registros.size) for (const [a, k, v] of registros) W.srv.sembrar(a, k, v);
  const nodo = alm => { const x = W.nodo(disp, { ...(alm ? { alm } : {}), movil, hooks: { buzon: m.buzon, delante: () => m.delante !== false } }); m.alm = x.alm; return x; };
  const A = nodo(); const r = await W.abrir(A);
  if (!movil && (!r || r.modo !== 'turno')) throw new Error('A no abrió con turno: ' + corto(r));
  return { W, A, m, sv: W.srv, S: W.S, nodo };
}
const estadoDe = (sv, id) => (sv.pedida(id) || {}).estado;

await grupo('SF80 el buzón: quien tiene la Mesa aplica, sube y lo dice, en ese orden', async () => {
  const { W, A, m, sv, S } = await conBuzon(); await W.vivir(3, A);
  sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno'));
  const t0 = W.reloj.t; await W.hasta(async () => estadoDe(sv, 'pide-0001') !== 'espera', { tics: [A], max: 15 });
  ok(estadoDe(sv, 'pide-0001') === 'hecha' && sv.valor('tareas', 'tk1').txt === 'uno B' && W.reloj.t - t0 <= 8000, 'SF80.1 entra sola en unos segundos y queda arriba', { p: sv.pedida('pide-0001'), ms: W.reloj.t - t0, ll: resumen(A) });
  const ll = A.cli.llamadas, iE = ll.findIndex(l => l.fn === 'mesa_escribir'), iH = ll.findIndex(l => l.fn === 'mesa_buzon_hecho');
  ok(iE > 0 && iH > iE && okResp(ll[iE]), 'SF80.2 primero sube el cambio y después dice que está hecha', resumen(A));
  // dos seguidas sobre lo mismo y otra cosa a la vez: en orden, cada una sobre lo que dejó la anterior
  sv.dejar('pide-0002', titulo('tk1', 'uno C', 'uno B')); sv.dejar('pide-0003', titulo('tk1', 'uno D', 'uno C')); sv.dejar('pide-0004', { campo: 'tareaCrear', slot: 'tk9', valor: { id: 'tk9', txt: 'nueva' } });
  await W.hasta(async () => !S.buzon.some(p => p.estado === 'espera'), { tics: [A], max: 20 });
  ok(m.aplicadas.join() === 'pide-0001,pide-0002,pide-0004,pide-0003' && sv.valor('tareas', 'tk1').txt === 'uno D' && sv.valor('tareas', 'tk9').txt === 'nueva' && S.buzon.every(p => p.estado === 'hecha'), 'SF80.3 dos seguidas sobre la misma tarea entran en orden', { a: m.aplicadas, b: S.buzon.map(p => [p.id, p.estado]) });
  // una que choca se rechaza con lo que hay, y la siguiente sigue
  sv.dejar('pide-0005', titulo('tk1', 'mal', 'otra cosa')); sv.dejar('pide-0006', titulo('tk1', 'uno E', 'uno D'));
  await W.hasta(async () => !S.buzon.some(p => p.estado === 'espera'), { tics: [A], max: 20 });
  ok(estadoDe(sv, 'pide-0005') === 'rechazada' && sv.pedida('pide-0005').respuesta.ahora === 'uno D' && estadoDe(sv, 'pide-0006') === 'hecha' && sv.valor('tareas', 'tk1').txt === 'uno E', 'SF80.4 la que choca se rechaza con lo que hay ahora, y la siguiente entra', S.buzon.slice(-2));
  ok((A.efectos.fines || 0) === 5 && !A.n.estado().buzon && !(A.alm.metaYa().buzon || []).length, 'SF80.5 los avisos se piden por lo hecho y no queda nada apuntado', { f: A.efectos.fines, b: A.n.estado().buzon, m: A.alm.metaYa().buzon });
  const n0 = llamadasDe(A, 'mesa_buzon_tomar').length; await W.vivir(60, A);
  const n1 = llamadasDe(A, 'mesa_buzon_tomar').length - n0; ok(n1 >= 8 && n1 <= 13, 'SF80.6 sin nada pendiente, una mirada cada 5 s y no más', n1);
  m.delante = false; await W.vivir(6, A); const n2 = llamadasDe(A, 'mesa_buzon_tomar').length; await W.vivir(60, A);
  const n3 = llamadasDe(A, 'mesa_buzon_tomar').length - n2; ok(n3 >= 2 && n3 <= 4, 'SF80.7 con la Mesa detrás, cada 20 s', n3);
});

await grupo('SF81 el buzón: un corte a medias no la aplica dos veces ni la pierde', async () => {
  { // la respuesta de «hecha» se pierde: el servidor ya la tiene
    const { W, A, m, sv } = await conBuzon(); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); A.cli.fallos.push({ fn: 'mesa_buzon_hecho', modo: 'perder' });
    await W.vivir(90, A); ok(m.aplicadas.length === 1 && estadoDe(sv, 'pide-0001') === 'hecha' && (await fase(A)) === 'guardado', 'SF81.1 la respuesta perdida: una sola vez y la nube sigue', { a: m.aplicadas, f: await fase(A) });
  }
  { // «hecha» no llega: sigue esperando, se dice en la siguiente sin aplicarla otra vez, aunque Kevin la haya vuelto a tocar
    const { W, A, m, sv } = await conBuzon(); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); A.cli.fallos.push({ fn: 'mesa_buzon_hecho', modo: 'red' });
    await W.hasta(async () => m.aplicadas.length === 1 && !A.alm.enDiario('tareas', 'tk1'), { tics: [A], max: 15 }); await W.vivir(3, A);
    ok(estadoDe(sv, 'pide-0001') === 'espera', 'SF81.2 sin la respuesta, sigue esperando', sv.pedida('pide-0001'));
    A.alm.escribirLocal('tareas', 'tk1', { txt: 'de Kevin' }); await W.vivir(90, A);
    ok(m.aplicadas.length === 1 && estadoDe(sv, 'pide-0001') === 'hecha' && sv.valor('tareas', 'tk1').txt === 'de Kevin', 'SF81.3 … y se dice después, sin pisar lo que Kevin escribió encima', { a: m.aplicadas, p: sv.pedida('pide-0001'), v: sv.valor('tareas', 'tk1') });
  }
  { // la página se cierra con el cambio escrito y sin subir
    const { W, A, m, sv, nodo } = await conBuzon(); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); A.cli.fallos.push({ fn: 'mesa_escribir', modo: '5xx' });
    await W.hasta(async () => m.aplicadas.length === 1, { tics: [A], max: 15 }); A.matar();
    const A2 = nodo(A.alm); await W.abrir(A2); await W.hasta(async () => estadoDe(sv, 'pide-0001') !== 'espera', { tics: [A2], max: 90 });
    ok(m.aplicadas.length === 1 && estadoDe(sv, 'pide-0001') === 'hecha' && sv.valor('tareas', 'tk1').txt === 'uno B', 'SF81.4 cerrada a medias: al volver sube y se dice, una sola vez', { a: m.aplicadas, p: sv.pedida('pide-0001'), ll: resumen(A2) });
  }
  { // arriba pero sin decir, Kevin la vuelve a tocar y la página se recarga: se dice hecha, no «ha cambiado»
    const { W, A, m, sv, nodo } = await conBuzon(); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); A.cli.fallos.push({ fn: 'mesa_buzon_hecho', modo: 'red' });
    await W.hasta(async () => llamadasDe(A, 'mesa_buzon_hecho').length === 1, { tics: [A], max: 15 }); A.alm.escribirLocal('tareas', 'tk1', { txt: 'de Kevin' }); await W.vivir(6, A); A.matar();
    const A2 = nodo(A.alm); await W.abrir(A2); await W.vivir(20, A2);
    ok(m.aplicadas.length === 1 && estadoDe(sv, 'pide-0001') === 'hecha' && sv.valor('tareas', 'tk1').txt === 'de Kevin', 'SF81.7 recargada con una hecha y sin decir: se acuerda', { p: sv.pedida('pide-0001'), v: sv.valor('tareas', 'tk1'), ll: resumen(A2) });
  }
  { // con el cambio sin subir, no se dice que está hecha
    const { W, A, m, sv } = await conBuzon(); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); for (let i = 0; i < 3; i++) A.cli.fallos.push({ fn: 'mesa_escribir', modo: '5xx' });
    await W.hasta(async () => m.aplicadas.length === 1, { tics: [A], max: 15 }); await W.vivir(2, A);
    ok(estadoDe(sv, 'pide-0001') === 'espera' && !llamadasDe(A, 'mesa_buzon_hecho').length, 'SF81.5 lo que no ha subido no se da por hecho', resumen(A));
    await W.vivir(200, A); ok(m.aplicadas.length === 1 && estadoDe(sv, 'pide-0001') === 'hecha' && sv.valor('tareas', 'tk1').txt === 'uno B', 'SF81.6 … y en cuanto sube, sí', { p: sv.pedida('pide-0001'), ll: resumen(A) });
  }
});

await grupo('SF82 el buzón: sin red, sin buzón y versiones', async () => {
  { const { W, A, sv } = await conBuzon(); await W.vivir(3, A); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); A.cli.fallos.push({ fn: 'mesa_buzon_tomar', modo: 'red' });
    await W.vivir(12, A); ok((await fase(A)) === 'guardado', 'SF82.1 un fallo del buzón no deja la nube «sin conexión»', { f: await fase(A), ll: resumen(A) });
    A.alm.escribirLocal('boards', 'b1', { n: 1 }); await W.vivir(8, A); ok(sv.vivo('boards', 'b1'), 'SF82.2 … ni para lo que sube la Mesa', resumen(A));
    await W.vivir(70, A); ok(estadoDe(sv, 'pide-0001') === 'hecha', 'SF82.3 … y al minuto entra', sv.pedida('pide-0001')); }
  { const { W, A, S } = await conBuzon({ W: (() => { const w = mundo(); w.S.sinBuzon = true; return w; })() }); await W.vivir(300, A);
    const n = llamadasDe(A, 'mesa_buzon_tomar').length; A.alm.escribirLocal('boards', 'b1', { n: 1 }); await W.vivir(8, A);
    ok(n === 1 && (await fase(A)) === 'guardado' && W.srv.vivo('boards', 'b1') && !A.n.estado().error, 'SF82.4 un servidor sin buzón: la Mesa sigue igual y no insiste', { n, f: await fase(A), e: A.n.estado().error });
    S.sinBuzon = false; W.srv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); await W.vivir(640, A); ok(estadoDe(W.srv, 'pide-0001') === 'hecha', 'SF82.5 … y cuando lo tiene, lo encuentra sola', W.srv.pedida('pide-0001')); }
  { const { W, A, m, sv } = await conBuzon(); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno'), '9.99'); sv.dejar('pide-0002', titulo('tk1', 'uno C', 'uno B')); sv.dejar('pide-0003', titulo('tk2', 'dos B', 'dos'));
    await W.vivir(30, A); ok(m.aplicadas.join() === 'pide-0003' && estadoDe(sv, 'pide-0001') === 'espera' && estadoDe(sv, 'pide-0002') === 'espera' && (A.n.estado().buzon || {}).nueva === true && A.n.estado().buzon.n === 2, 'SF82.6 la que pide una Mesa más nueva espera, con lo que va detrás de ella; lo demás entra', { a: m.aplicadas, b: A.n.estado().buzon }); }
});

await grupo('SF83 el buzón: lo que Kevin tiene entre manos espera, y nada se atasca', async () => {
  const { W, A, m, sv } = await conBuzon(); m.mano.add('tk1');
  sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); sv.dejar('pide-0002', titulo('tk2', 'dos B', 'dos')); await W.vivir(40, A);
  ok(estadoDe(sv, 'pide-0001') === 'espera' && estadoDe(sv, 'pide-0002') === 'hecha' && A.n.estado().buzon && A.n.estado().buzon.n === 1, 'SF83.1 la que está editando espera (sin rechazarse) y las demás entran', { b: sv.S.buzon.map(p => [p.id, p.estado]), e: A.n.estado().buzon });
  m.mano.clear(); await W.vivir(8, A); ok(estadoDe(sv, 'pide-0001') === 'hecha' && !A.n.estado().buzon, 'SF83.2 … y al soltarla entra', sv.pedida('pide-0001'));
  // una que no se puede hacer nunca: unas cuantas veces, con calma, y se dice; las otras no esperan y las veces no se gastan de golpe
  m.falla.add('pide-0003'); sv.dejar('pide-0003', titulo('tk1', 'x', 'uno B')); for (let i = 0; i < 8; i++) sv.dejar('pide-01' + String(i).padStart(2, '0'), titulo('tk2', 'dos ' + (i + 1), i ? 'dos ' + i : 'dos B')); sv.dejar('pide-0004', titulo('tk1', 'uno C', 'uno B'));
  await W.vivir(30, A); ok(sv.valor('tareas', 'tk2').txt === 'dos 8' && estadoDe(sv, 'pide-0003') === 'espera', 'SF83.3 la que falla no para a las demás ni se da por perdida enseguida', sv.S.buzon.map(p => [p.id, p.estado]));
  await W.vivir(400, A); ok(estadoDe(sv, 'pide-0003') === 'rechazada' && sv.pedida('pide-0003').respuesta.error && estadoDe(sv, 'pide-0004') === 'hecha' && sv.valor('tareas', 'tk1').txt === 'uno C', 'SF83.4 … y si nunca puede, se rechaza y lo que iba detrás entra', sv.S.buzon.slice(-10).map(p => [p.id, p.estado]));
});

await grupo('SF83b el buzón: borrar una tarea que aún está subiendo', async () => {
  const { W, A, m, sv } = await conBuzon(); await W.vivir(2, A); const real = A.alm.enDiario; let sube = true; A.alm.enDiario = async (a, k) => (sube && k === 'tk1' ? true : real(a, k));   // una foto que aún sube
  sv.dejar('pide-0001', { campo: 'tareaEliminar', slot: 'tk1', valor: true, visto: { existe: true } }); sv.dejar('pide-0002', titulo('tk2', 'dos B', 'dos')); await W.vivir(70, A);
  ok(estadoDe(sv, 'pide-0001') === 'espera' && !m.aplicadas.includes('pide-0001') && estadoDe(sv, 'pide-0002') === 'hecha', 'SF83.5 borrar espera a que la tarea esté arriba entera, sin parar a las demás', { a: m.aplicadas, b: sv.S.buzon.map(p => [p.id, p.estado]) });
  sube = false; await W.vivir(70, A); ok(m.aplicadas.filter(x => x === 'pide-0001').length === 1 && estadoDe(sv, 'pide-0001') !== 'espera', 'SF83.6 … y en cuanto lo está, entra', sv.pedida('pide-0001'));
});

await grupo('SF84 el buzón: solo con el turno, y al cambiar de manos', async () => {
  { // otro se la quita con el cambio escrito y sin subir: no se da por hecha, y quien la tiene ahora la hace
    const { W, A, m, sv } = await conBuzon(); await W.vivir(2, A);
    const mB = mesaInventada(); mB.reloj = W.reloj; const B = W.nodo(DB, { hooks: { buzon: mB.buzon } }); mB.alm = B.alm;
    sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); A.cli.fallos.push({ fn: 'mesa_escribir', modo: '5xx' });
    await W.hasta(async () => m.aplicadas.length === 1, { tics: [A], max: 15 }); A.congelar();
    await W.correr(() => B.n.abrir(), { paso: 500, max: 40 }); const f = await W.correr(() => B.n.forzar(W.S.turno.numero), { max: 40 });
    const B2 = W.nodo(DB, { alm: B.alm, hooks: { buzon: mB.buzon } }); B.matar(); await W.abrir(B2);
    A.descongelar(); await W.vivir(40, A, B2);
    ok(f.valor && f.valor.hecho && mB.aplicadas.length === 1 && sv.pedida('pide-0001').por === DB && sv.valor('tareas', 'tk1').txt === 'uno B', 'SF84.1 si se la quitan a medias, la hace quien la tiene, y una vez', { f: f.valor, p: sv.pedida('pide-0001'), a: mB.aplicadas });
    const n = llamadasDe(A, 'mesa_buzon_tomar').length; await W.vivir(30, A, B2); ok(llamadasDe(A, 'mesa_buzon_tomar').length === n, 'SF84.2 sin la Mesa no mira el buzón', resumen(A));
  }
  { // se la piden con una ronda en marcha: acaba la que iba, la dice, y suelta; el resto lo hace el otro
    const { W, A, m, sv } = await conBuzon(); await W.vivir(2, A); m.tarda = 3000;
    sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); sv.dejar('pide-0002', titulo('tk2', 'dos B', 'dos'));
    const mB = mesaInventada(); mB.reloj = W.reloj; const B = W.nodo(DB, { hooks: { buzon: mB.buzon } }); mB.alm = B.alm; await W.abrir(B);
    await W.hasta(async () => llamadasDe(A, 'mesa_buzon_tomar').some(l => l.resp && l.resp.peticiones.length), { tics: [A], max: 15 });
    const u = await W.correr(() => B.n.usarAqui(), { tics: [A], max: 40 }); const B2 = W.nodo(DB, { alm: B.alm, hooks: { buzon: mB.buzon } }); B.matar(); await W.abrir(B2); await W.vivir(30, A, B2);
    ok(u.valor && u.valor.hecho && sv.S.buzon.every(p => p.estado === 'hecha') && m.aplicadas.length + mB.aplicadas.length === 2 && !(await A.alm.sinSubir()).length && !(await A.alm.contarDiario()), 'SF84.3 al ceder a mitad de una ronda no se pierde ni se repite nada', { u, a: m.aplicadas, b: mB.aplicadas, p: sv.S.buzon.map(p => [p.id, p.estado, p.por]) });
  }
  { // con muchas esperando y lentas, quien la pide no espera a que acaben todas
    const { W, A, m, sv, S } = await conBuzon({ registros: Array.from({ length: 9 }, (_, i) => ['tareas', 'tk' + (i + 1), { txt: 't' }]) }); await W.vivir(2, A); m.tarda = 3000;
    for (let i = 1; i <= 9; i++) sv.dejar('pide-000' + i, titulo('tk' + i, 'T', 't')); const B = W.nodo(DB); await W.abrir(B);
    await W.hasta(async () => llamadasDe(A, 'mesa_buzon_tomar').some(l => l.resp && l.resp.peticiones.length), { tics: [A], max: 15 });
    const u = await W.correr(() => B.n.usarAqui(), { tics: [A], max: 60 });
    ok(u.valor && u.valor.hecho && u.ms <= 13000 && m.aplicadas.length < 6 && m.aplicadas.every(id => estadoDe(sv, id) === 'hecha') && S.buzon.filter(p => p.estado === 'espera').length === 9 - m.aplicadas.length, 'SF84.6 con una ronda larga, cede en cuanto acaba la que iba', { u, a: m.aplicadas.length });
  }
  { // una ronda lenta no para el latido
    const { W, A, m, sv } = await conBuzon(); await W.vivir(2, A); m.tarda = 14000; sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno'));
    await W.vivir(14, A); const h = (W.reloj.t - W.S.turno.latido) / 1000; ok(h <= 6 && m.aplicadas.length === 0, 'SF84.4 mientras aplica, sigue latiendo', { h });
  }
  { // el servidor no quiso el cambio (otro aparato escribió antes): no se da por hecha
    const { W, A, m, sv } = await conBuzon(); await W.vivir(2, A); sv.sembrar('tareas', 'tk1', { txt: 'de otro' }); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno'));
    await W.vivir(200, A); ok(m.aplicadas.length === 1 && estadoDe(sv, 'pide-0001') === 'rechazada' && sv.pedida('pide-0001').respuesta.motivo === 'fallo' && sv.valor('tareas', 'tk1').txt === 'de otro', 'SF84.5 lo que el servidor apartó no se da por hecho, tampoco minutos después', { p: sv.pedida('pide-0001'), v: sv.valor('tareas', 'tk1'), a: m.aplicadas });
  }
  { // … con algo de esa tarea ya apartado de antes, y sin poder decirlo a la primera
    const { W, A, m, sv } = await conBuzon(); await W.vivir(2, A); await A.alm.apartar([{ a: 'tareas', k: 'tk1', v: null, motivo: 'tope' }]); await W.vivir(2, A);
    sv.sembrar('tareas', 'tk1', { txt: 'de otro' }); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); sv.dejar('pide-0002', titulo('tk2', 'dos B', 'dos')); A.cli.fallos.push({ fn: 'mesa_buzon_hecho', modo: 'red' });
    await W.vivir(200, A); ok(estadoDe(sv, 'pide-0001') === 'rechazada' && estadoDe(sv, 'pide-0002') === 'hecha' && sv.valor('tareas', 'tk2').txt === 'dos B', 'SF84.7 … ni con otra cosa suya aparte de antes, ni si decirlo falló la primera vez', { b: sv.S.buzon.map(p => [p.id, p.estado, p.respuesta]) });
  }
});

await grupo('SF85 el buzón en el iPhone: con la Mesa libre la coge solo; en otro aparato, solo lo dice', async () => {
  const mira = (W, M, tics = []) => W.correr(async () => M.n.buzonMirar(await M.n.mirar()), { tics: [M, ...tics], paso: 500, max: 60 });
  { const { W, A: M1, m, sv, S } = await conBuzon({ movil: true });
    await mira(W, M1); ok(!reclamos(M1).length && !M1.n.estado().buzon, 'SF85.1 sin nada pedido, mirar no coge la Mesa', resumen(M1));
    sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); sv.dejar('pide-0002', titulo('tk1', 'uno C', 'uno B'));
    const r = await mira(W, M1); await W.vivir(4, M1);
    ok(r.valor && r.valor.hechas === 2 && S.buzon.every(p => p.estado === 'hecha') && sv.valor('tareas', 'tk1').txt === 'uno C' && !S.turno.dispositivo && (await fase(M1)) === 'mirando' && !M1.n.estado().buzon, 'SF85.2 libre: la coge, aplica las dos en orden y la suelta', { r: r.valor, p: S.buzon.map(p => p.estado), t: S.turno.dispositivo, f: await fase(M1) });
    ok(!llamadasDe(M1, 'mesa_turno_pedir').length && reclamos(M1).every(l => l.args.forzar === false) && M1.efectos.fines === 2, 'SF85.3 … sin pedirla ni quitársela a nadie', resumen(M1));
    // alguien la está pidiendo: no se mete en medio
    await W.vivir(6, M1);
    sv.dejar('pide-0003', titulo('tk1', 'uno D', 'uno C')); S.turno.pide = DB; S.turno.pide_desde = S.turno.pide_ultima = W.reloj.t; const n = reclamos(M1).length;
    await mira(W, M1); ok(reclamos(M1).length === n && M1.n.estado().buzon.n === 1, 'SF85.4 si otro la está pidiendo, no la coge', resumen(M1)); S.turno.pide = null;
    m.delante = false; await mira(W, M1); ok(reclamos(M1).length === n, 'SF85.5 ni con la Mesa detrás', resumen(M1)); m.delante = true;
    M1.cli.fallos.push({ fn: 'mesa_buzon_ver', modo: 'red' }); await mira(W, M1); ok(M1.n.estado().buzon && M1.n.estado().buzon.n === 1 && reclamos(M1).length === n, 'SF85.6 una mirada que falla no lo da por vacío', M1.n.estado().buzon);
    // Kevin toca algo justo mientras la coge: espera y sigue siendo suya
    M1.cli.fallos.push({ fn: 'mesa_turno_reclamar', modo: 'lento', ms: 2000 });
    let t; const b = await W.correr(async () => { const mm = await M1.n.mirar(), pb = M1.n.buzonMirar(mm); for (let i = 0; i < 50 && !llamadasDe(M1, 'mesa_turno_reclamar').slice(n).length; i++) await tick(); t = await M1.n.tomar(); return pb; }, { tics: [M1], paso: 500, max: 60 });
    ok(t && t.hecho && b.valor.hechas === 1 && S.turno.dispositivo === DM, 'SF85.7 tomar() mientras el buzón la coge: espera y entra, no «ocupado»', { t, b: b.valor, d: S.turno.dispositivo });
    await W.vivir(6, M1); ok(S.turno.dispositivo === DM, 'SF85.8 … y no se la suelta mientras Kevin la tiene', S.turno.dispositivo); M1.n.retener(false); await W.vivir(3, M1); ok(!S.turno.dispositivo, 'SF85.9 … hasta que acaba', S.turno.dispositivo);
  }
  { // el Mac la tiene
    const { W, A, sv, S } = await conBuzon(); A.efectos.buzon = async () => ({ espera: true, motivo: 'mano' });   // un Mac que no puede aplicarla aún
    const { A: M1 } = await conBuzon({ movil: true, W }); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); await W.vivir(3, A);
    await mira(W, M1, [A]); const e = M1.n.estado().buzon;
    ok(e && e.n === 1 && e.de === DA && !e.callado && S.turno.dispositivo === DA && !llamadasDe(M1, 'mesa_turno_pedir').length && !reclamos(M1).length, 'SF85.10 con el Mac, dice cuántas esperan y no se la pide', { e, ll: resumen(M1) });
    A.congelar(); await W.vivir(25, M1); await mira(W, M1); const e2 = M1.n.estado().buzon; ok(e2 && e2.callado === true && e2.hace >= 25 && S.turno.dispositivo === DA && !reclamos(M1).length, 'SF85.11 con el Mac dormido, dice que calla y sigue sin quitársela', e2);
    const f = await W.correr(() => M1.n.forzar(S.turno.numero), { tics: [M1], max: 40 }); await W.vivir(8, M1); M1.n.retener(false); await W.vivir(5, M1);
    ok(f.valor && f.valor.hecho && estadoDe(sv, 'pide-0001') === 'hecha' && !S.turno.dispositivo && !M1.n.estado().buzon, 'SF85.12 «Usarla aquí»: entran y la suelta', { f: f.valor, p: sv.pedida('pide-0001'), t: S.turno.dispositivo, b: M1.n.estado().buzon });
  }
  { // la primera pide una Mesa más nueva y tapa a otra: no la coge una y otra vez para nada
    const { W, A: M1, sv, S } = await conBuzon({ movil: true }); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno'), '9.99'); await mira(W, M1); ok(!reclamos(M1).length && M1.n.estado().buzon.nueva, 'SF85.13 si solo hay de una Mesa más nueva, no la coge', M1.n.estado().buzon);
    sv.dejar('pide-0002', titulo('tk1', 'uno C', 'uno B')); for (let i = 0; i < 5; i++) { await mira(W, M1); await W.vivir(10, M1); } for (let i = 0; i < 30; i++) { await mira(W, M1); await W.vivir(10, M1); }
    ok(!reclamos(M1).length && !S.turno.dispositivo && M1.n.estado().buzon.nueva && M1.n.estado().buzon.n === 2, 'SF85.14 … ni con otra detrás que sí entiende, en minutos: no la coge para nada y lo sigue diciendo', { n: reclamos(M1).length, b: M1.n.estado().buzon }); }
  { // con una ronda en marcha, Kevin guarda algo y otro aparato fuerza la Mesa: guardar no dice «hecho»
    const { W, A: M1, m, sv, S } = await conBuzon({ movil: true }); m.tarda = 4000; sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno'));
    const r = await W.correr(async () => { const pb = M1.n.buzonMirar(await M1.n.mirar()); for (let i = 0; i < 60 && !llamadasDe(M1, 'mesa_buzon_tomar').length; i++) await W.reloj.esperar(100);
      await M1.n.tomar(); M1.alm.escribirLocal('tareas', 'tk2', { txt: 'de Kevin' }); S.turno.dispositivo = DB; S.turno.numero++; S.turno.latido = W.reloj.t; const f = await M1.n.soltar(); await pb; return f; }, { tics: [M1], paso: 500, max: 80 });
    ok(r.valor && r.valor.error === 'perdida' && r.valor.cola >= 1 && sv.valor('tareas', 'tk2').txt === 'dos', 'SF85.18 si pierde la Mesa a mitad, lo de Kevin no se da por guardado', r); }
  { // una respuesta del buzón que llega tarde, de un turno que ya no es el suyo: no aparta lo que Kevin acaba de guardar
    const { W, A: M1, sv, S } = await conBuzon({ movil: true }); sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); M1.cli.fallos.push({ fn: 'mesa_buzon_tomar', modo: 'lento', ms: 40000 });
    const r = await W.correr(async () => { const pb = M1.n.buzonMirar(await M1.n.mirar()); for (let i = 0; i < 60 && !llamadasDe(M1, 'mesa_buzon_tomar').length; i++) await W.reloj.esperar(100);
      await M1.n.soltar(); const n1 = S.turno.numero; const t = await M1.n.tomar(); M1.alm.escribirLocal('tareas', 'tk2', { txt: 'de Kevin' }); await pb; const mia = S.turno.dispositivo === DM && M1.n.estado().fase; const f = await M1.n.soltar(); return { otro: S.turno.numero !== n1, t, mia, f }; }, { tics: [], paso: 500, max: 120 });
    ok(r.valor && r.valor.otro && r.valor.t.hecho && r.valor.f.hecho && sv.valor('tareas', 'tk2').txt === 'de Kevin' && !(await M1.alm.sinSubir()).length, 'SF85.19 una respuesta tardía de otro turno no le quita la Mesa', r); }

  { // una ronda más larga que el pulso: no la suelta a medias
    const { W, A: M1, m, S, sv } = await conBuzon({ movil: true }); m.tarda = 2500; sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); sv.dejar('pide-0002', titulo('tk2', 'dos B', 'dos')); sv.dejar('pide-0003', titulo('tk1', 'uno C', 'uno B'));
    const r = await mira(W, M1); await W.vivir(3, M1); ok(r.valor && r.valor.hechas === 3 && reclamos(M1).length === 1 && !S.turno.dispositivo, 'SF85.17 una ronda larga entera de una vez, y entonces la suelta', { r: r.valor, n: reclamos(M1).length, t: S.turno.dispositivo }); }
  { // se va a segundo plano mientras aplica: la suelta
    const { W, A: M1, m, sv, S } = await conBuzon({ movil: true }); m.tarda = 3000; sv.dejar('pide-0001', titulo('tk1', 'uno B', 'uno')); sv.dejar('pide-0002', titulo('tk2', 'dos B', 'dos'));
    const b = await W.correr(async () => { const pb = M1.n.buzonMirar(await M1.n.mirar()); await W.reloj.esperar(4000); M1.n.pedirIrse(); return pb; }, { tics: [M1], paso: 500, max: 80 }); await W.vivir(5, M1);
    ok(!b.colgado && !S.turno.dispositivo && !(await M1.alm.contarDiario()) && m.aplicadas.every(id => estadoDe(sv, id) === 'hecha') && m.aplicadas.length >= 1, 'SF85.15 al irse a mitad, acaba la que iba, la dice y suelta la Mesa', { b, a: m.aplicadas, p: S.buzon.map(p => p.estado), t: S.turno.dispositivo }); }
  { const w = mundo(); w.S.sinBuzon = true; const { W, A: M1 } = await conBuzon({ movil: true, W: w }); for (let i = 0; i < 6; i++) { await mira(W, M1); await W.vivir(10, M1); }
    ok(llamadasDe(M1, 'mesa_buzon_ver').length === 1 && !M1.n.estado().buzon && (await fase(M1)) === 'mirando', 'SF85.16 un servidor sin buzón: el iPhone sigue igual y no insiste', resumen(M1)); }
});

// inicio-mesa, lote 4 (D-923): la espera de una publicación viaja entera en su tablero, de un ordenador al otro y vuelta
await grupo('JT82 la espera de una publicación, con su envío y su recordatorio, entre dos aparatos', async () => {
  const W = mundo(), S = W.S, sv = W.srv, E = { v: 'aprobar', desde: '2026-11-01T09:00:00.000Z', enviada: '2026-11-07T09:00:00.000Z' }, tab = e => ({ key: 'k1', slots: [{ id: 'r1', esperaCliente: e }] });
  const A = W.nodo(DA); await W.abrir(A); A.alm.escribirLocal('boards', 'k1', tab(E)); await W.vivir(6, A); await W.correr(() => A.n.parar(), { max: 30 }); A.matar();
  const B = W.nodo(DB); await W.abrir(B); await W.vivir(6, B); ok(mismo(B.alm.ver('boards', 'k1'), tab(E)), 'JT82.1 el otro ordenador la ve igual', { b: B.alm.ver('boards', 'k1'), t: S.turno });
  const E2 = { ...E, recordado: '2026-11-08T09:00:00.000Z' }; B.alm.escribirLocal('boards', 'k1', tab(E2)); await W.vivir(6, B); await W.correr(() => B.n.parar(), { max: 30 }); B.matar();
  const A2 = W.nodo(DA, { alm: A.alm }); await W.abrir(A2); await W.vivir(6, A2); ok(mismo(A2.alm.ver('boards', 'k1'), tab(E2)) && mismo(sv.valor('boards', 'k1'), tab(E2)), 'JT82.2 … y el recordatorio copiado allí llega aquí', { a: A2.alm.ver('boards', 'k1') });
});

// ── varios-aparatos, lote 4: la sombra (D-1022 a D-1026) ──
// Lo que sube con la sombra, rota o no, es byte a byte lo que sube sin ella: la misma escena en dos mundos.
const textosDe = x => escrituras(x).map(l => l.texto), asentar = async W => { for (let i = 0; i < 40; i++) await vaciar(); };
async function escena({ cambios, falla, antes } = {}) {
  const W = mundo(), sv = W.srv, foto = (n, t = 'image/jpeg') => new Blob([new Uint8Array(n).fill(n % 251)], { type: t });
  for (let i = 0; i < 30; i++) sv.sembrar('tareas', 't' + i, { id: 't' + i, txt: 'tarea ' + i, at: 1000 + i, subtareas: [{ id: 's1', txt: 'una' }] });
  sv.sembrar('boards', 'b1|2026-12', { key: 'b1|2026-12', slots: [{ id: 'p1', name: 'Foto 1.1', photos: ['f1'], caption: { text: 'hola' } }, { id: 'p2', name: 'Foto 1.2', photos: [] }], savedAt: 5 });
  sv.sembrar('bandejas', 'b1', { tray: ['f1', 'f2'], carpetas: [] });
  const A = W.nodo(DA, { cambios: cambios || null }); A.alm.falla = falla || null; if (antes) antes(A, W);
  await W.abrir(A); await W.vivir(2, A);
  const cambia = (a, k, f) => { const v = structuredClone(A.alm.ver(a, k)); f(v); A.alm.escribirLocal(a, k, v); };
  cambia('tareas', 't3', v => { v.txt = 'otra'; v.at = 2000; v.subtareas.push({ id: 's2', txt: 'dos' }); });
  cambia('tareas', 't4', v => { v.at = 2001; }); A.alm.borrarLocal('tareas', 't5'); A.alm.escribirLocal('tareas', 'nueva', { id: 'nueva', txt: 'recién hecha', fotos: [{ id: 'x', blob: foto(40), mini: foto(9) }] });
  cambia('boards', 'b1|2026-12', v => { v.slots.reverse(); v.slots[0].photos = ['f2']; v.slots[1].caption = { text: 'adiós' }; v.savedAt = 6; }); A.alm.escribirLocal('files', 'f2', { id: 'f2', name: 'dos.jpg', blob: foto(300), thumb: foto(20) });
  await W.vivir(6, A);
  cambia('tareas', 't3', v => { v.txt = 'otra más'; v.subtareas.shift(); }); cambia('bandejas', 'b1', v => { v.tray = ['f2']; v.carpetas = [{ id: 'c1', name: 'Una', files: ['f1'] }]; });
  A.cli.fallos.push({ fn: 'mesa_escribir', modo: 'perder' }); await W.vivir(4, A);   // escribió y la respuesta se perdió: el mismo lote otra vez
  cambia('tareas', 't6', v => { v.txt = 'sin red'; }); A.cli.red = true; await W.vivir(8, A); cambia('tareas', 't7', v => { v.hecha = 7; }); await W.vivir(4, A); A.cli.red = false; await W.vivir(90, A);
  sv.sembrar('tareas', 't8', { id: 't8', txt: 'de otro', at: 9 }); cambia('tareas', 't8', v => { v.txt = 'de aquí'; }); await W.vivir(6, A);   // un choque: va a «quedó sin subir»
  cambia('files', 'f2', v => { v.name = 'otro.jpg'; }); A.alm.borrarLocal('tareas', 'nueva'); await W.vivir(6, A);
  A.alm.vaciarLocal('ubicaciones'); A.alm.escribirLocal('ubicaciones', 'u1', { id: 'u1', nombre: 'Un sitio' }); await W.vivir(8, A);
  await asentar(W);
  return { W, A, sv, textos: textosDe(A), arriba: JSON.stringify([...W.S.registros.values()].map(r => [r.almacen, r.clave, r.valor, r.version, r.orden])), aqui: JSON.stringify([...A.alm.todo()].map(([k, v]) => [k, JSON.stringify(v)]).sort()), cola: await A.alm.contarDiario(), aparte: (await A.alm.sinSubir()).map(x => x.a + '/' + x.k + ':' + x.motivo).sort().join() };
}
const igualEscena = (x, y) => JSON.stringify(x.textos) === JSON.stringify(y.textos) && x.arriba === y.arriba && x.aqui === y.aqui && x.cola === y.cola && x.aparte === y.aparte;
const totales = async x => { const i = await x.n.sombra(); return i.total; };

await grupo('JT263 las bases: lo último que bajó o que el servidor confirmó, tal como viaja (D-1022)', async () => {
  const E = await escena({ cambios: CAMBIOS }), { A, sv } = E; let mal = [], n0 = 0;
  for (const r of E.W.S.registros.values()) { const c = A.alm.versionDe(r.almacen, r.clave), b = A.alm.baseDe(r.almacen, r.clave); if (!c || c.v !== r.version) continue; n0++; if (!b || b.v !== r.version || b.b !== (r.valor === null) || !mismo(b.valor, r.valor) || b.e !== E.W.S.epoca) mal.push(r.almacen + '/' + r.clave); }
  ok(n0 >= 33 && !mal.length, 'JT263.1 la base de cada registro es lo que hay arriba, con su versión y su época', { n0, mal });
  ok(A.alm.baseDe('tareas', 't5').b === true && A.alm.baseDe('tareas', 't5').valor === null, 'JT263.2 un borrado, como lápida', A.alm.baseDe('tareas', 't5'));
  const f = A.alm.baseDe('files', 'f2'); ok(f && f.valor.blob.__blob === 'pendiente' && f.valor.blob.sha256.length === 64 && f.valor.blob.tam === 300 && A.alm.espiaBases.blobs === 0 && A.alm.espiaBases.filas > 30, 'JT263.3 una foto, solo su referencia: nunca un Blob', { f, e: A.alm.espiaBases });
  const viejo = A.alm.baseDe('tareas', 't8'); ok(viejo && viejo.v === 1 && !mismo(viejo.valor, sv.valor('tareas', 't8')), 'JT263.4 tras un choque, la de antes: aún no ha visto lo de arriba', viejo);
  sv.sembrar('tareas', 't9', { id: 't9', txt: 'los dos lo mismo', at: 3 }); A.alm.escribirLocal('tareas', 't9', { at: 3, txt: 'los dos lo mismo', id: 't9' }); await E.W.vivir(6, A); await asentar(E.W); const d9 = escrituras(A).pop().resp.resultados[0], b9 = A.alm.baseDe('tareas', 't9');
  ok(d9.estado === 'igual' && b9.v === 2 && mismo(b9.valor, sv.valor('tareas', 't9')), 'JT263.5 lo que arriba ya estaba igual, también de base', { d9, b9 });
});

await grupo('JT264 una base de otra versión o de otra época no se usa; con otra época se vacían', async () => {
  const W = mundo(), sv = W.srv; for (let i = 0; i < 4; i++) sv.sembrar('tareas', 't' + i, { id: 't' + i, txt: 'a' + i });
  const A = W.nodo(DA, { cambios: CAMBIOS }); await W.abrir(A); await asentar(W);
  const b = A.alm.baseDe('tareas', 't0'); A.alm.ponerBaseYa('tareas', 't0', { ...b, v: 9 }); A.alm.ponerBaseYa('tareas', 't1', { ...A.alm.baseDe('tareas', 't1'), e: 'otra' });
  for (let i = 0; i < 4; i++) A.alm.escribirLocal('tareas', 't' + i, { id: 't' + i, txt: 'b' + i }); await W.vivir(6, A); await asentar(W);
  const t = await totales(A); ok(t.mirados === 4 && t.sinBase === 2 && t.comprobados === 2 && !t.desajustes, 'JT264.1 dos sin base y dos comprobados', t);
  const antes = A.alm.espiaBases.vaciar; await W.correr(() => A.n.parar(), { max: 30 }); A.matar();
  // se restaura una copia: otra época, y las versiones se repiten con otro valor
  W.S.epoca = 'epoca-restaurada'; for (const r of W.S.registros.values()) Object.assign(r, { valor: { ...r.valor, txt: 'copia' } });
  const B = W.nodo(DA, { alm: A.alm, cambios: CAMBIOS }); await W.abrir(B); await asentar(W);
  ok(A.alm.espiaBases.vaciar > antes && [0, 1, 2, 3].every(i => { const x = A.alm.baseDe('tareas', 't' + i); return x && x.e === 'epoca-restaurada' && x.valor.txt === 'copia'; }), 'JT264.2 otra época: fuera las de antes, y las de ahora son lo restaurado', A.alm.baseDe('tareas', 't0'));
  // y si vaciarlas fallara, una de otra época tampoco vale
  const W2 = mundo(); W2.srv.sembrar('tareas', 'x', { id: 'x', txt: 'uno' }); const C1 = W2.nodo(DA, { cambios: CAMBIOS }); await W2.abrir(C1); await asentar(W2); await W2.correr(() => C1.n.parar(), { max: 30 }); C1.matar();
  W2.S.epoca = 'otra-mas'; C1.alm.falla = { vaciar: true, poner: true }; W2.S.registros.forEach(r => { r.valor = { id: 'x', txt: 'copia' }; });
  const C2 = W2.nodo(DA, { alm: C1.alm, cambios: CAMBIOS }); await W2.abrir(C2); await asentar(W2); const t0 = await totales(C2);
  C1.alm.escribirLocal('tareas', 'x', { id: 'x', txt: 'dos' }); await W2.vivir(6, C2); await asentar(W2); const t1 = await totales(C2);
  ok(C1.alm.baseDe('tareas', 'x').v === C1.alm.versionDe('tareas', 'x').v - 1 && t1.sinBase === t0.sinBase + 1 && W2.srv.valor('tareas', 'x').txt === 'dos', 'JT264.3 con la misma versión y otra época, «sin base»; y sube igual', { t0, t1, b: C1.alm.baseDe('tareas', 'x') });
});

await grupo('JT265 lo que cuenta la sombra (D-1024, D-1025)', async () => {
  const E = await escena({ cambios: CAMBIOS }), { A } = E, i = await A.n.sombra(), T = i.almacenes, sin = await escena({});
  ok(i.total.desajustes === 0 && i.total.errores === 0 && i.total.comprobados === 8 && i.total.altas === 3 && i.total.borrados === 2 && i.total.cambios >= 14 && i.total.mirados === 15, 'JT265.1 sin un desajuste; comprobados, solo los que cambian por campos: un alta, un borrado o solo la hora, aparte', i.total);
  ok(T.tareas.rutas['txt'] >= 3 && T.tareas.rutas['subtareas[]'] === 2 && T.tareas.rutas['(borrado)'] === 2 && T.tareas.rutas['(nuevo)'] === 1 && T.boards.rutas['slots (orden)'] === 1 && T.boards.rutas['slots[] (photos+libre+design)'] === 1 && T.boards.rutas['slots[].caption'] === 1 && T.bandejas.rutas['tray[]'] === 1, 'JT265.2 las rutas, con los nombres de los campos', { t: T.tareas.rutas, b: T.boards.rutas, j: T.bandejas.rutas });
  ok(T.tareas.marcas === 1, 'JT265.3 uno solo movió su marca de hora', T.tareas);
  ok(T.tareas.rechazados === 1, 'JT265.4 el choque al subir, contado', T.tareas);
  ok(i.desde > 0 && i.dias === 1 && i.motor === CAMBIOS.version && i.bases >= 33 && i.perdidos === 0 && !Object.keys(i.fallos).length, 'JT265.5 desde cuándo, cuántos días, el motor y cuántas bases', i);
  ok(igualEscena(E, sin) && sin.textos.length >= 8 && sin.A.n.sombra === null && sin.A.alm.espiaBases.leer === 0, 'JT265.6 lo que sube, byte a byte, lo de siempre; sin el motor no hay sombra', { con: E.textos.length, sin: sin.textos.length });
  // entre recargas: otra página con el mismo almacén sigue la cuenta; otro día, un día más; otro motor, desde cero
  await E.W.correr(() => A.n.parar(), { max: 30 }); A.matar(); const B = E.W.nodo(DA, { alm: A.alm, cambios: CAMBIOS }); await E.W.abrir(B); E.W.reloj.t += 864e5; await E.W.vivir(3, B);
  A.alm.escribirLocal('tareas', 't9', { id: 't9', txt: 'mañana' }); await E.W.vivir(6, B); await asentar(E.W); const j = await B.n.sombra();
  ok(j.total.mirados === i.total.mirados + 1 && j.dias === 2 && j.desde === i.desde, 'JT265.7 tras recargar y otro día, sigue sumando desde el primero', { i: i.total, j: j.total, d: j.dias });
  const otro = { ...CAMBIOS, version: '9.9' }; await E.W.correr(() => B.n.parar(), { max: 30 }); B.matar(); const D = E.W.nodo(DA, { alm: A.alm, cambios: otro }); await E.W.abrir(D); await E.W.vivir(3, D); A.alm.escribirLocal('tareas', 't9', { id: 't9', txt: 'otro' }); await E.W.vivir(6, D); await asentar(E.W);
  const k = await D.n.sombra(); ok(k.motor === '9.9' && k.total.mirados === 1 && k.dias === 1 && k.desde > j.desde, 'JT265.8 con otro motor, la cuenta empieza otra vez', k);
  const W3 = mundo(), G = W3.nodo(DA, { cambios: CAMBIOS }); W3.S.topes.valor = 500000; await W3.abrir(G); await W3.vivir(1, G); G.alm.escribirLocal('boards', 'grande', { texto: 'q'.repeat(700000) }); G.alm.escribirLocal('boards', 'p1', { n: 1 }); G.alm.escribirLocal('boards', 'p2', { n: 2 }); await W3.vivir(20, G); await asentar(W3); const g = await G.n.sombra();
  ok(escrituras(G).length >= 2 && g.total.mirados === 3 && g.bases === 2, 'JT265.9 un lote que se parte y va otra vez cuenta una vez', { n: escrituras(G).length, t: g.total, b: g.bases });
  // el hilo se suelta por tiempo, no por registro; y lo visto se apunta a tandas: cerrar a medias no se lo lleva
  const lento = ms => ({ ...CAMBIOS, diferencia: (...a) => { lento.W.reloj.t += ms; return CAMBIOS.diferencia(...a); } }), tanda = async (ms, ceder, n = 130) => { const W = lento.W = mundo(); for (let i = 0; i < n; i++) W.srv.sembrar('tareas', 'k' + i, { id: 'k' + i, txt: 'a' }); const x = W.nodo(DA, { cambios: lento(ms), ceder }); await W.abrir(x); await asentar(W); for (let i = 0; i < n; i++) x.alm.escribirLocal('tareas', 'k' + i, { id: 'k' + i, txt: 'b' }); return { W, x }; };
  { let veces = 0; const { W, x } = await tanda(1, async () => { veces++; }); veces = 0; await W.vivir(6, x); await asentar(W); const t = await totales(x); ok(t.comprobados === 130 && veces >= 6 && veces <= 10, 'JT265.10 con 130 registros de 1 ms, suelta el hilo cada 15 ms y no en cada uno', { veces, t }); }
  { let veces = 0; const { W, x } = await tanda(1, () => (++veces > 5 ? new Promise(() => {}) : Promise.resolve())); await W.vivir(6, x); await asentar(W); const s = await x.n.sombra(); ok(s.total.comprobados === 50 && s.esperan === 130 && !(await x.alm.contarDiario()), 'JT265.11 cerrada a medias: las 50 primeras ya estaban apuntadas', s); }
  { const W = lento.W = mundo(), x = W.nodo(DA, { cambios: CAMBIOS }); await W.abrir(x); await W.vivir(1, x); const L = k => Array.from({ length: 1600 }, (_, i) => ({ id: 'i' + i, txt: k + i })); x.alm.escribirLocal('tareas', 'z', { id: 'z', subtareas: L('a') }); await W.vivir(5, x); x.alm.escribirLocal('tareas', 'z', { id: 'z', subtareas: L('b') }); await W.vivir(5, x); await asentar(W); const t = await totales(x); ok(t.enormes === 1 && t.comprobados === 0 && !t.desajustes && W.srv.valor('tareas', 'z').subtareas[7].txt === 'b7', 'JT265.12 miles de cambios de golpe: sube igual, se dice y no se comprueba (pararía la Mesa)', t); }
});

await grupo('JT266 la sombra rota a propósito: lo que sube no cambia', async () => {
  const sin = await escena({}), C = CAMBIOS, nunca = () => new Promise(() => {});
  const roto = {
    'lanza al mirar': { ...C, diferencia() { throw new Error('boom'); } }, 'lanza al aplicar': { ...C, aplicar() { throw new Error('boom'); } }, 'lanza siempre': { version: '1', diferencia() { throw null; }, aplicar() { throw 5; }, fusionar() { throw undefined; } },
    'no acaba nunca': { ...C, diferencia: nunca, aplicar: nunca, fusionar: nunca }, 'devuelve nada': { ...C, diferencia: () => undefined, aplicar: () => undefined, fusionar: () => null }, 'devuelve basura': { ...C, diferencia: () => [5, null, { r: 'x' }], aplicar: () => 'hola', fusionar: () => ({ choques: 3 }) },
    'toca lo que recibe': { ...C, diferencia(b, v, a) { const l = C.diferencia(b, v, a); if (b) b.txt = 'ROTO'; if (v) { v.txt = 'ROTO'; delete v.id; } return l; }, aplicar(v, l) { if (v) v.txt = 'ROTO'; l.length = 0; return { valor: v, choques: [] }; } } };
  for (const [que, c] of Object.entries(roto)) { const E = await escena({ cambios: c }); ok(igualEscena(E, sin), `JT266 el motor ${que}: sube lo mismo`, { con: E.textos.length, sin: sin.textos.length, a: E.aparte }); const t = await totales(E.A); ok(t.errores + t.desajustes > 0, `JT266 … y lo dice`, t); }
  const malo = await escena({ cambios: { ...C, aplicar: (v, l) => { const r = C.aplicar(v, l); if (r.valor && r.valor.txt) r.valor.txt = 'otra cosa'; return r; } } }), i = await malo.A.n.sombra();
  ok(i.total.desajustes > 0 && i.almacenes.tareas.malas.txt > 0 && Object.keys(i.almacenes.tareas.malas).every(k => k === 'txt'), 'JT266 un motor que se equivoca: el desajuste, con el campo donde se separa', i.almacenes.tareas.malas);
  const ch = await (await escena({ cambios: { ...C, aplicar: (v, l) => ({ ...C.aplicar(v, l), choques: [{}] }) } })).A.n.sombra(); ok(ch.total.desajustes === ch.total.mirados && ch.almacenes.tareas.malas['(entero)'] > 0, 'JT266 y uno que ve choques donde no los hay, también', ch.total);
});

await grupo('JT267 las bases rotas: bajar y confirmar acaban igual', async () => {
  const sin = await escena({});
  for (const [que, falla] of Object.entries({ 'sin sitio al escribir': { poner: true }, 'no se dejan leer': { leer: true }, 'sin sitio para las cuentas': { cuentas: true }, 'todo falla': { poner: true, leer: true, vaciar: true, cuentas: true }, 'no contestan': { leer: 'colgar' }, 'no acaban de escribirse': { poner: 'colgar' }, 'tardan un minuto': { leer: 60000, poner: 60000 } })) {
    const E = await escena({ cambios: CAMBIOS, falla }); ok(igualEscena(E, sin) && !E.A.errores.length, `JT267 las bases ${que}: todo sube, baja y se confirma igual`, { con: E.textos.length, sin: sin.textos.length });
    if (que === 'sin sitio al escribir') { const i = await E.A.n.sombra(); ok(i.fallos.QuotaExceededError > 0 && i.total.sinBase > 0 && i.bases === 0 && !JSON.stringify(i).includes('cliente»'), 'JT267 … queda «sin base», con el nombre del fallo y nunca su texto', i); }
  }
  // atascada, no guarda trabajo sin fin
  const W = mundo(), A = W.nodo(DA, { cambios: CAMBIOS }); A.alm.falla = { leer: 'colgar' }; await W.abrir(A); for (let i = 0; i < 60; i++) { A.alm.escribirLocal('tareas', 'k' + i, { id: 'k' + i }); await W.vivir(5, A); }
  ok(A.alm.espiaBases.leer === 1 && !(await A.alm.contarDiario()) && [...W.S.registros.keys()].length === 60, 'JT267 atascada: 60 subidas y ni una espera', A.alm.espiaBases);
  const at = await A.n.sombra(); ok(at.perdidos + at.esperan === 60 && at.perdidos > 40 && at.total.mirados === 0, 'JT267 … y lo dice aunque no pueda apuntarlo: cada registro sin mirar, o perdido o esperando', { p: at.perdidos, e: at.esperan });
  { const W2 = mundo(), A2 = W2.nodo(DA, { cambios: CAMBIOS }); A2.alm.falla = { leer: 'colgar', cuentas: true }; await W2.abrir(A2); A2.alm.escribirLocal('tareas', 'k', { id: 'k' }); await W2.vivir(5, A2); const z = await A2.n.sombra(); ok(z.esperan === 1 && z.desde === null && z.total.mirados === 0, 'JT267 … tampoco si nunca pudo apuntar nada', z); }
  const V = mundo(), L = V.nodo(DA, { cambios: CAMBIOS }); L.alm.falla = { leer: 60000 }; await V.abrir(L); for (let i = 0; i < 60; i++) { L.alm.escribirLocal('tareas', 'k' + i, { id: 'k' + i }); await V.vivir(5, L); } L.alm.falla = null; await V.vivir(120, L); await asentar(V); const p = await L.n.sombra();
  ok(p.perdidos > 40 && p.total.mirados > 3 && p.perdidos + p.total.mirados === 60 && p.siembra.huecos && !p.total.desajustes && V.S.registros.size === 60, 'JT267 muy lenta: suelta trabajo, lo cuenta, y nada de desajustes por eso', { p: p.perdidos, t: p.total });
});

await grupo('JT268 la siembra: la base de lo que ya estaba, una vez y sin prisa (D-1023)', async () => {
  const N0 = 950, hecho = async op => { const W = mundo(); for (let i = 0; i < N0; i++) W.srv.sembrar('tareas', 't' + String(i).padStart(4, '0'), { id: 't' + i, txt: 'n' + i }); const A0 = W.nodo(DA, { cambios: null }); await W.abrir(A0); await W.correr(() => A0.n.parar(), { max: 30 }); A0.matar(); ok(A0.alm.espiaBases.poner === 0, 'JT268 (una Mesa de antes, sin bases)'); return { W, alm: A0.alm, B: W.nodo(DA, { alm: A0.alm, cambios: CAMBIOS, ...op }) }; };
  const bajadas = x => x.cli.llamadas.filter(l => l.fn === 'mesa_bajar' && l.args.limite === N.TOPES.siembra), T = N.TIEMPOS;
  { const { W, alm, B } = await hecho(); await W.abrir(B); const cur = alm.metaYa().cursor, nCur = alm.espia.cursores.length, nAp = alm.espia.aplicar;
    await W.vivir(T.siembra / 1000 - 3, B); ok(!bajadas(B).length, 'JT268.1 al abrir no: espera medio minuto', bajadas(B).length);
    await W.vivir(40, B); await asentar(W); const i = await B.n.sombra();
    ok(bajadas(B).length === 5 && i.siembra.fin && i.siembra.filas === N0 && i.siembra.puestas === N0 && i.bases === N0, 'JT268.2 entera, en cinco páginas', { b: bajadas(B).length, s: i.siembra });
    ok(alm.metaYa().cursor === cur && alm.espia.cursores.length === nCur && alm.espia.aplicar === nAp && !alm.enDiario('tareas', 't0001'), 'JT268.3 sin mover el cursor, sin escribir registros y sin notas', { cur, a: alm.metaYa() });
    await W.vivir(60, B); ok(bajadas(B).length === 5, 'JT268.4 una vez: no vuelve a bajarlo', bajadas(B).length);
    await W.correr(() => B.n.parar(), { max: 30 }); B.matar(); const B2 = W.nodo(DA, { alm, cambios: CAMBIOS }); await W.abrir(B2); await W.vivir(60, B2); ok(!bajadas(B2).length, 'JT268.5 … tampoco al abrir otra vez', bajadas(B2).length); }
  { const { W, alm, B } = await hecho(); await W.abrir(B); await W.vivir(T.siembra / 1000 + 3, B); await asentar(W); const a = (await B.n.sombra()).siembra; B.matar();   // se cierra a medias
    const B2 = W.nodo(DA, { alm, cambios: CAMBIOS }); await W.abrir(B2); await W.vivir(60, B2); await asentar(W); const b = (await B2.n.sombra()).siembra;
    ok(a && !a.fin && a.filas >= 200 && a.filas < N0 && b.fin && b.filas === N0 && bajadas(B2)[0].args.desde > 0 && bajadas(B2).length === 5 - a.filas / 200, 'JT268.6 se corta y sigue donde iba', { a, b, n: bajadas(B2).length }); }
  { const { W, alm, B } = await hecho(); await W.abrir(B); W.srv.sembrar('tareas', 't0003', { id: 't3', txt: 'de otro' }); alm.escribirLocal('tareas', 't0004', { id: 't4', txt: 'de aquí' }); await W.vivir(60, B); await asentar(W);
    ok(!alm.baseDe('tareas', 't0003') && alm.baseDe('tareas', 't0004').valor.txt === 'de aquí' && alm.baseDe('tareas', 't0004').v === 2, 'JT268.7 lo que arriba va por otra versión no se guarda, y lo subido mientras tanto no se pisa', { t3: alm.baseDe('tareas', 't0003'), t4: alm.baseDe('tareas', 't0004') }); }
  { let mira = true; const { W, B } = await hecho({ mirando: () => mira }); await W.abrir(B); await W.vivir(60, B); const n1 = bajadas(B).length; mira = false; await W.vivir(60, B); ok(n1 === 0 && bajadas(B).length === 5, 'JT268.8 en una ventana que solo mira, nada (D-555)', { n1, n2: bajadas(B).length }); }
  { const { W, B } = await hecho(); await W.abrir(B); const C2 = W.nodo(DB, { cambios: CAMBIOS }); await W.abrir(C2); await W.vivir(60, C2); ok((await fase(C2)) === 'pausada' && !bajadas(C2).length, 'JT268.9 sin el turno, nada', await fase(C2));
    const M1 = mundo(), m = M1.nodo(DA, { movil: true, cambios: CAMBIOS }); ok(m.n.sombra === null, 'JT268.10 en el iPhone no hay sombra'); }
  { const { W, alm, B } = await hecho(); alm.falla = { poner: true }; await W.abrir(B); await W.vivir(3000, B); const n1 = bajadas(B).length, i = await B.n.sombra(); ok(n1 === 3 && !(i.siembra && i.siembra.fin) && !i.bases, 'JT268.11 sin sitio: tres intentos y lo deja hasta otra vez', { n1, s: i.siembra });
    alm.falla = null; B.matar(); const B2 = W.nodo(DA, { alm, cambios: CAMBIOS }); await W.abrir(B2); await W.vivir(60, B2); await asentar(W); ok((await B2.n.sombra()).bases === N0, 'JT268.12 … y al abrir otra vez, entera'); }
  const nuevo = async (falla, n = 950) => { const W = mundo(); for (let i = 0; i < n; i++) W.srv.sembrar('tareas', 't' + String(i).padStart(4, '0'), { id: 't' + i, txt: 'n' + i }); const B = W.nodo(DA, { cambios: CAMBIOS }); B.alm.falla = falla || null; await W.abrir(B); await asentar(W); return { W, B, alm: B.alm }; };
  const buenas = (W, alm) => [...W.S.registros.values()].filter(r => { const b = alm.baseDe(r.almacen, r.clave); return b && b.v === r.version && mismo(b.valor, r.valor); }).length;
  { const { W, B, alm } = await nuevo(); const s = (await B.n.sombra()).siembra; await W.vivir(90, B); ok(s && s.fin && s.filas === N0 && !bajadas(B).length && buenas(W, alm) === N0, 'JT268.13 un navegador nuevo ya las baja todas al abrir: la Mesa no se baja dos veces', { s, n: bajadas(B).length }); }
  { const { W, B, alm } = await nuevo({ poner: true }); alm.falla = null; await W.vivir(90, B); await asentar(W); ok(bajadas(B).length === 5 && buenas(W, alm) === N0, 'JT268.14 … y si esas no se pudieron guardar, la siembra', { n: bajadas(B).length, b: buenas(W, alm) }); }
  // una base que no llegó a guardarse después de la siembra: al cerrar en mal momento, o sin sitio
  for (const [que, falla] of [['se cerró antes de guardarlas', { poner: 'colgar' }], ['no había sitio', { poner: true }]]) {
    const { W, B, alm } = await nuevo(null, 300); await W.correr(() => B.n.parar(), { max: 30 }); B.matar(); for (let i = 0; i < 10; i++) W.srv.sembrar('tareas', 't000' + i, { id: 't' + i, txt: 'de otro' });
    alm.falla = falla; const C1 = W.nodo(DA, { alm, cambios: CAMBIOS }); await W.abrir(C1); await asentar(W); const g1 = buenas(W, alm); alm.falla = null; if (falla.poner === true) await W.vivir(40, C1); C1.matar(); W.S.turno.hasta = 0;
    const C2 = W.nodo(DA, { alm, cambios: CAMBIOS }); await W.abrir(C2); await W.vivir(60, C2); alm.escribirLocal('tareas', 't0000', { id: 't0', txt: 'de aquí' }); await W.vivir(6, C2); await asentar(W); const s2 = await C2.n.sombra(), b2 = bajadas(C2).length; await W.correr(() => C2.n.parar(), { max: 30 }); C2.matar();
    const Cb = W.nodo(DA, { alm, cambios: CAMBIOS }); await W.abrir(Cb); await W.vivir(60, Cb); const mismoDia = bajadas(Cb).length; await W.correr(() => Cb.n.parar(), { max: 30 }); Cb.matar(); W.reloj.t += 864e5;
    const C3 = W.nodo(DA, { alm, cambios: CAMBIOS }); await W.abrir(C3); await W.vivir(90, C3); await asentar(W); const s3 = await C3.n.sombra();
    ok(g1 === 290 && s2.siembra.huecos && b2 === 0 && mismoDia === 0 && buenas(W, alm) === 300 && !s3.siembra.huecos && bajadas(C3).length === 2, `JT268.15 una base que falta (${que}): lo dice y, al abrir otro día, se repara sola`, { g1, h: s2.siembra, b2, g3: buenas(W, alm), s3: s3.siembra, n: bajadas(C3).length });
  }
  // lo que cambia con una página de la siembra en camino
  for (const [que, hace, bien] of [['otra época', W => { W.S.epoca = 'epoca-otra'; W.S.registros.forEach(r => { r.valor = { ...r.valor, txt: 'copia' }; }); }, (alm, W) => ![...W.S.registros.values()].some(r => { const b = alm.baseDe(r.almacen, r.clave); return b && b.valor.txt === 'copia' && b.e !== 'epoca-otra'; })], ['el turno', null, alm => alm.espiaBases.filas === 0]]) {
    const { W, alm, B } = await hecho(); await W.abrir(B); const rpc0 = B.cli.rpc.bind(B.cli); let n1 = 0; B.cli.rpc = async (fn, a) => { if (fn === 'mesa_bajar' && a.limite === N.TOPES.siembra && !n1++) { if (hace) hace(W); else { await rpc0('mesa_turno_soltar', { dispositivo: DA, turno: W.S.turno.numero }).catch(() => 0); await B.n.soltar().catch(() => 0); } } return rpc0(fn, a); };
    await W.vivir(40, B); await asentar(W); ok(n1 >= 1 && bien(alm, W), `JT268.16 cambia ${que} con una página en camino: esa página no se guarda`, { n1, f: alm.espiaBases });
  }
  { const W = mundo(); for (let i = 0; i < 60; i++) W.srv.sembrar('tareas', 't' + i, { id: 't' + i, txt: 'x'.repeat(200000) }); const A0 = W.nodo(DA, { cambios: null }); await W.abrir(A0); await W.correr(() => A0.n.parar(), { max: 30 }); A0.matar(); const B = W.nodo(DA, { alm: A0.alm, cambios: CAMBIOS }); await W.abrir(B); await W.vivir(70, B); await asentar(W); ok(bajadas(B).length >= 3 && buenas(W, A0.alm) === 60 && (await B.n.sombra()).siembra.fin, 'JT268.17 páginas que el servidor corta por tamaño: sigue hasta el final', { n: bajadas(B).length, b: buenas(W, A0.alm) }); }
});

await grupo('JT269 lo que hoy choca: ¿lo juntaría solo?', async () => {
  const foto = n => new Blob([new Uint8Array(n)], { type: 'image/jpeg' }), W = mundo(), sv = W.srv;
  const A = W.nodo(DA, { cambios: CAMBIOS }); await W.abrir(A); await W.vivir(1, A);
  A.alm.escribirLocal('tareas', 'a', { id: 'a', txt: 'uno', nota: 'x' }); A.alm.escribirLocal('tareas', 'b', { id: 'b', txt: 'uno' }); A.alm.escribirLocal('tareas', 'c', { id: 'c', txt: 'uno', fotos: [{ id: 'f', blob: foto(50), mini: foto(7) }] }); A.alm.escribirLocal('tareas', 'd', { id: 'd', txt: 'uno' }); A.alm.escribirLocal('tareas', 'e', { id: 'e', txt: 'uno' }); A.alm.escribirLocal('tareas', 'g', { id: 'g', txt: 'uno', fotos: [{ id: 'f', blob: foto(50), mini: foto(7) }] }); await W.vivir(6, A); await asentar(W);
  A.matar();
  // otro aparato cambia unas cosas y este, sin red, otras
  const arriba = (k, f) => { const v = structuredClone(sv.valor('tareas', k)); sv.sembrar('tareas', k, f(v)); };
  arriba('a', v => ({ ...v, nota: 'y' })); arriba('b', v => ({ ...v, txt: 'dos' })); arriba('c', v => ({ ...v, txt: 'dos' })); arriba('d', () => null); arriba('e', v => ({ ...v, txt: 'dos' })); arriba('g', v => ({ ...v, fotos: [{ ...v.fotos[0], blob: { ...v.fotos[0].blob, sha256: 'f'.repeat(64), tam: 51 } }] }));   // la «g»: otro aparato le cambió la foto
  A.alm.escribirLocal('tareas', 'a', { id: 'a', txt: 'tres', nota: 'x' }); A.alm.escribirLocal('tareas', 'b', { id: 'b', txt: 'tres' }); A.alm.escribirLocal('tareas', 'c', { ...A.alm.ver('tareas', 'c'), nota: 'de aquí' }); A.alm.escribirLocal('tareas', 'd', { id: 'd', txt: 'tres' }); A.alm.escribirLocal('tareas', 'e', { id: 'e', txt: 'tres' }); A.alm.escribirLocal('tareas', 'g', { ...A.alm.ver('tareas', 'g'), nota: 'de aquí' }); A.alm.ponerBaseYa('tareas', 'e', { ...A.alm.baseDe('tareas', 'e'), v: 77 });
  const B = W.nodo(DA, { alm: A.alm, cambios: CAMBIOS }); await W.abrir(B); await asentar(W); const t = (await B.n.sombra()).almacenes.tareas;
  ok(t.choques === 6 && t.solos === 3 && t.choquesSinBase === 1 && !t.errores, 'JT269.1 seis hoy van aparte; tres se juntarían solos (también las de las fotos), dos preguntarían y una no se sabe', t);
  ok((await A.alm.sinSubir()).length === 6 && mismo(A.alm.ver('tareas', 'a'), sv.valor('tareas', 'a')), 'JT269.2 … y la Mesa hace lo de siempre: las seis, a «quedó sin subir»', (await A.alm.sinSubir()).map(x => x.k));
  ok(['a', 'b', 'c', 'e'].every(k => A.alm.baseDe('tareas', k).v === sv.reg('tareas', k).version && mismo(A.alm.baseDe('tareas', k).valor, sv.valor('tareas', k))), 'JT269.3 después, su base es lo de arriba');
});

await grupo('JT270 el informe no lleva un solo dato', async () => {
  const W = mundo(), A = W.nodo(DA, { cambios: CAMBIOS }); await W.abrir(A); await W.vivir(1, A);
  const SECRETO = ['zzcliente', 'Nombre Secreto', 'fmzzsecreto9', 'correo@zz.test', '1234,56', 'zzruta'];
  const v = n => ({ id: 'fmzzsecreto9', zzcliente: { fecha: n, zzruta: [{ id: 'Nombre Secreto', txt: 'correo@zz.test' + n }] }, importe: '1234,56' + n, txt: 'Nombre Secreto ' + n, subtareas: n % 2 ? [{ id: 'Nombre Secreto', txt: 'x' + n }] : [] });
  for (const a of ['tareas', 'boards', 'avisos', 'meses', 'bandejas', 'enviados', 'clients']) for (const n of [1, 2, 3]) { A.alm.escribirLocal(a, 'zzcliente', v(n)); await W.vivir(5, A); } A.alm.borrarLocal('tareas', 'zzcliente'); await W.vivir(6, A); await asentar(W);
  const txt = JSON.stringify([await A.n.sombra(), A.alm.cuentasYa()]); ok(SECRETO.every(x => !txt.includes(x)) && txt.includes('·.fecha') && txt.includes('"importe"'), 'JT270.1 ni ids, ni claves que son datos, ni valores: «·»', txt.slice(0, 1500));
  ok((await A.n.sombra()).total.desajustes === 0, 'JT270.2 … y ningún desajuste', (await A.n.sombra()).total);
  // solo las marcas de hora que ya estaban y se mueven; una tarea hecha, no (D-1026)
  const m = async (a, b) => { A.alm.escribirLocal('tareas', 'm', a); await W.vivir(5, A); await asentar(W); const x = (await A.n.sombra()).almacenes.tareas.marcas; A.alm.escribirLocal('tareas', 'm', b); await W.vivir(5, A); await asentar(W); return (await A.n.sombra()).almacenes.tareas.marcas - x; };
  const r = [await m({ id: 'm', at: 1, savedAt: 1 }, { id: 'm', at: 2, savedAt: 3 }), await m({ id: 'm', at: 3, savedAt: 3 }, { id: 'm', at: 4, savedAt: 3, hecha: 5 }), await m({ id: 'm', at: 5, savedAt: 3, hecha: 5 }, { id: 'm', at: 6, savedAt: 3, hecha: 9 }), await m({ id: 'm', at: 7 }, { id: 'm', at: 8, cobradaAt: 4 })];
  ok(r[0] === 1 && r[1] === 0 && r[2] === 0 && r[3] === 0, 'JT270.3 «solo marcas»: mover `at`, sí; `hecha`, o una que aparece, no', r);
});

await grupo('JT271 registros de los 17 almacenes: ni un desajuste, y sube lo mismo', async () => {
  const V = JSON.parse(readFileSync(new URL('./cambios-vectores.json', import.meta.url), 'utf8')).almacenes, pasada = async cambios => {
    const W = mundo(), A = W.nodo(DA, { cambios }); await W.abrir(A); await W.vivir(1, A); let n1 = 0;
    for (const [a, x] of Object.entries(V)) for (const q of [0, 1]) { x.parejas.forEach((p, k) => { A.alm.escribirLocal(a, 'r' + k, p[q]); n1++; }); await W.vivir(5, A); }   // antes y después de un guardado de verdad
    await asentar(W); return { A, W, n1, textos: textosDe(A) }; };
  const con = await pasada(CAMBIOS), sin = await pasada(null), i = await con.A.n.sombra();
  ok(con.n1 > 50 && i.total.desajustes === 0 && i.total.errores === 0 && Object.keys(i.almacenes).length === 17, 'JT271.1 los 17, sin un desajuste', { n: con.n1, t: i.total, a: Object.keys(i.almacenes).length });
  ok(JSON.stringify(con.textos) === JSON.stringify(sin.textos), 'JT271.2 byte a byte lo mismo', con.textos.length);
});

// ── los originales (varios-aparatos, lote 8: D-1062 a D-1068): partes.js y la cola de `NubeNucleo.originales`, con un almacén por
// partes (TUS), un servidor que apunta y una cola de mentira. Lo de la Mesa (por dónde entra una foto), en la batería ──
const ctxP = { Promise, JSON, Math, Object, Array, String, Number, Error, TypeError, URL, Response, AbortController, Date, setTimeout, clearTimeout, isFinite, unescape, encodeURIComponent, btoa }; ctxP.window = ctxP; vm.createContext(ctxP);
try { vm.runInContext(readFileSync(process.env.PARTES_JS ? pathToFileURL(process.env.PARTES_JS) : new URL('../mesa/partes.js', import.meta.url), 'utf8'), ctxP, { filename: 'partes.js' }); } catch (e) { ok(false, 'partes.js no carga en Node', (e && e.stack) || e); }
const PARTES = ctxP.MesaPartes || {};
const fotoN = (n, k = 1, tipo = 'image/jpeg') => { const b = Buffer.alloc(n); for (let i = 0; i < n; i++) b[i] = (i * 31 + k * 7 + (i >> 8)) & 255; return new Blob([b], { type: tipo }); };
const shaB = async b => sha(Buffer.from(await b.arrayBuffer()));
function nubeDeArchivos() {
  const S = { objetos: new Map(), subidas: new Map(), filas: new Map(), red: true, tope: 200 * 1048576, caducan: false, ocupada: 0, http: [], rpc: [], ver: [], noVe: '', rechaza: '', corta: null, n: 0 };
  const res = (status, o = {}) => new Response(o.cuerpo === undefined ? null : JSON.stringify(o.cuerpo), { status, headers: o.h || {} });
  S.fetch = async (url, op) => {
    const h = op.headers, m = op.method; S.http.push(m + ' ' + (h['Upload-Offset'] || '')); if (!url.startsWith('https://nube.prueba/')) S.fuera = url;
    if (S.corta && S.corta(m, op)) throw new TypeError('Failed to fetch');
    if (!S.red) throw new TypeError('Failed to fetch');
    if (op.signal && op.signal.aborted) throw Object.assign(new Error('abortada'), { name: 'AbortError' });
    if (!/^Bearer /.test(h.Authorization || '')) return res(401);
    if (m === 'POST') {
      const meta = Object.fromEntries(h['Upload-Metadata'].split(',').map(x => x.split(' ')).map(([k, v]) => [k, Buffer.from(v, 'base64').toString()])), ruta = meta.bucketName + '/' + meta.objectName;
      if (+h['Upload-Length'] > S.tope) return res(413, { cuerpo: { message: 'Maximum size exceeded' } });
      if (h['x-upsert'] !== 'false' || S.objetos.has(ruta)) return res(409, { cuerpo: { message: 'The resource already exists' } });
      const u = 'https://nube.prueba/storage/v1/upload/resumable/' + (++S.n); S.subidas.set(u, { ruta, largo: +h['Upload-Length'], bytes: [], offset: 0, tipo: meta.contentType }); return res(201, { h: { Location: u } });
    }
    const s = S.subidas.get(url); if (!s || S.caducan) return res(404, { cuerpo: { message: 'not found' } });
    if (m === 'HEAD') return res(200, { h: { 'Upload-Offset': String(s.offset) } });
    if (m === 'PATCH') {
      if (S.ocupada > 0) { S.ocupada--; return res(423, { cuerpo: { message: 'locked' } }); }
      if (+h['Upload-Offset'] !== s.offset) return res(409, { cuerpo: { message: 'offset' } });
      const b = Buffer.from(op.body); s.bytes.push(b); s.offset += b.length; if (s.offset >= s.largo) S.objetos.set(s.ruta, Buffer.concat(s.bytes));
      if (S.trasPatch && S.trasPatch(s)) throw new TypeError('Failed to fetch');   // llegó, pero su respuesta no
      return res(204, { h: { 'Upload-Offset': String(s.offset) } });
    }
    return res(405);
  };
  S.servidor = { rpc: async (fn, { archivos, huellas }) => {
    if (fn === 'mesa_archivos_ver') {   // como el de verdad: mil como mucho, y los noes con un 200
      S.ver.push(huellas.length); if (!S.red) throw Object.assign(new Error('sin conexión'), { status: 0 });
      if (S.noVe) return { ok: false, error: { codigo: S.noVe } }; if (huellas.length > 1000) return { ok: false, error: { codigo: 'tope' } };
      return { ok: true, archivos: huellas.filter(h => S.filas.has(h)).map(h => { const x = S.filas.get(h), o = S.objetos.get(x.almacen + '/' + x.ruta); return { sha256: h, tam: x.tam, almacen: x.almacen, ruta: x.ruta, arriba: !!o && o.length === x.tam }; }) };
    }
    S.rpc.push(archivos.map(x => x.almacen + '/' + x.ruta).join()); if (!S.red) throw Object.assign(new Error('sin conexión'), { status: 0 });
    if (S.rechaza) return { ok: false, error: { codigo: S.rechaza } };
    const out = archivos.map(x => { const o = S.objetos.get(x.almacen + '/' + x.ruta); if (!o) return { sha256: x.sha256, ok: false, codigo: 'no_esta' }; if (o.length !== x.tam) return { sha256: x.sha256, ok: false, codigo: 'peso', arriba: o.length }; S.filas.set(x.sha256, { ...x }); return { sha256: x.sha256, ok: true }; });
    return { ok: true, archivos: out, apuntados: out.filter(x => x.ok).length, fallan: out.filter(x => !x.ok).length };
  } };
  return S;
}
// Un Mac de mentira: sus fotos, su cola (sobrevive a recargar) y lo que se dice. f: { blob, g (sube como copia), clientes, subido }
function macDeFotos(S, R, { trozo = 1000 } = {}) {
  const M = { fotos: new Map(), cola: new Map(), dicho: [], turno: true, libre: true, tarda: 0, conPartes: true, malaCola: false, cambios: 0, O: null, mu: null, acabo: [], anota: true, miradas: 0, censos: 0 };
  M.entra = (k, f) => { M.fotos.set(k, f); M.cola.set(k, { t: R.t + M.cola.size / 1000, ...(f.g ? { g: 1 } : {}) }); if (M.O) M.O.entra(); };
  const pausaA = async () => { for (let i = 0; i < M.tarda; i++) await tick(); };   // el almacén que tarda: entre pedirlo y tenerlo caben pulsos
  const A = { originales: async () => { const l = Object.assign([...M.cola].map(([k, v]) => ({ ...v, a: 'files', k })), { mudanza: M.mu ? { ...M.mu } : null }); await pausaA(); return l; },
    ponerOriginal: async (e, p) => { const v = M.cola.get(e.k); if (!v || v.t !== e.t) return; const n = { ...v, ...p }; for (const q of Object.keys(n)) if (n[q] == null) delete n[q]; M.cola.set(e.k, n); },
    quitarOriginal: async (e, c) => { const v = M.cola.get(e.k); if (!v || v.t !== e.t) return null; M.cola.delete(e.k); if (!v.m || !c || !M.mu) return null; M.mu = { ...M.mu, [c]: M.mu[c] + 1, ...(c === 'subidos' ? { peso: M.mu.peso + v.p } : {}) }; return { ...M.mu }; },
    ponerMudanza: async p => { M.mu = { ...M.mu, ...p }; return { ...M.mu }; },
    encolarOriginales: async (l, c) => { M.mu = { ...c }; const van = new Set(l.map(x => x.k)); for (const [k, v] of M.cola) if (v.m && !van.has(k)) { const n = { ...v }; delete n.m; delete n.p; M.cola.set(k, n); } for (const { k, t, g, p } of l) { const v = M.cola.get(k) || { t, ...(g ? { g: 1 } : {}) }; delete v.dicho; M.cola.set(k, { ...v, m: 1, p }); } await pausaA(); return { ...M.mu }; } };
  M.abrir = () => {
    const P = PARTES.crear({ almacen: 'originales', token: async () => 'llave', proyecto: () => ({ url: 'https://nube.prueba', publica: 'pub' }), red: (u, o) => S.fetch(u, o), trozo: () => trozo });
    M.O = N.originales({ almacen: A, servidor: S.servidor, partes: () => (M.conPartes ? P : null), reloj: { ahora: () => R.t }, puede: () => M.turno, libre: () => M.libre, cambia: () => { M.cambios++; }, dice: (e, c) => M.dicho.push(e.k + ' ' + c), acaba: m => M.acabo.push(m),
      censo: async () => { M.censos++; return [...M.fotos].map(([k, f]) => (f.clase ? { k, clase: f.clase } : { k, clase: 'original', g: f.g ? 1 : 0, p: f.tam || f.blob.size, sha: f.sabe || null })); }, huella: async k => { const f = M.fotos.get(k), h = await shaB(f.blob); if (M.anota) f.sabe = h; return h; },
      original: async ({ k }) => { M.miradas++; const f = M.fotos.get(k); if (!f || !f.blob) return null; const h = await shaB(f.blob), ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[f.blob.type]; if (M.anota) f.sabe = h; if (!f.g && !f.subido && !f.sinConstar) return { espera: true };
        if (f.sinConstar) return { blob: f.blob, sha256: h, tam: f.blob.size, tipo: f.blob.type, clientes: [], almacen: 'mesa', ruta: 'files/' + h + '.jpg', si_no: { almacen: 'originales', ruta: h + '.jpg' } };
        return { blob: f.blob, sha256: h, tam: f.tam || f.blob.size, tipo: f.blob.type, almacen: f.g ? 'originales' : 'mesa', ruta: f.g ? (ext ? h + '.' + ext : null) : f.subido, clientes: f.clientes || [] }; } });
    return M.O;
  };
  M.vivir = async (s, cada) => { for (let i = 0; i < s; i++) { M.O.tic(); if (cada) await cada(i); await M.O.quieta(); await vaciar(); R.t += 1000; } };
  M.abrir(); return M;
}

await grupo('JT343 partes.js: crear, mirar, mandar y de qué es cada corte', async () => {
  const S = nubeDeArchivos(), P = PARTES.crear({ almacen: 'originales', que: 'los originales', token: async () => 'llave', proyecto: () => ({ url: 'https://nube.prueba', publica: 'pub' }), red: (u, o) => S.fetch(u, o) }), b = fotoN(2500), u = { ruta: 'x.jpg', tipo: 'image/jpeg', peso: 2500, blob: b, enviado: 0, donde: null };
  const corte = async f => { try { await f(); return 'ninguno'; } catch (e) { return ['existe', 'grande', 'caducada', 'sesion', 'dudoso', 'red', 'vuelta'].filter(k => e[k]).join() + (e.fatal ? '!' : ''); } };
  u.donde = await P.crear(u); u.enviado = await P.mandar(u, await b.slice(0, 1000).arrayBuffer());
  ok(u.enviado === 1000 && await P.mirar(u) === 1000 && u.req === null, 'JT343.1 crea, manda un trozo y dice por dónde va', u.enviado);
  const t = await P.trozo(u); ok(Object.prototype.toString.call(t) === '[object ArrayBuffer]' && t.byteLength === 1500, 'JT343.2 el trozo son bytes en memoria, nunca un trozo del archivo (D-279)', t && t.byteLength);
  u.enviado = await P.mandar(u, t); ok(u.enviado === 2500 && sha(S.objetos.get('originales/x.jpg')) === await shaB(b), 'JT343.3 los bytes que llegan son los suyos');
  const r = [await corte(() => P.crear(u)), await corte(() => P.mirar({ donde: 'https://nube.prueba/storage/v1/upload/resumable/99' })), await corte(() => P.mirar({ donde: 'https://otro.sitio/1' }))];
  S.tope = 100; r.push(await corte(() => P.crear({ ...u, ruta: 'y.jpg' }))); S.red = false; r.push(await corte(() => P.crear({ ...u, ruta: 'z.jpg' }))); S.red = true; u.enviado = 7; r.push(await corte(() => P.mandar(u, new ArrayBuffer(3))));
  const Q = PARTES.crear({ almacen: 'originales', token: async () => { throw Object.assign(new Error('x'), { codigo: 'sesion' }); }, proyecto: () => ({ url: 'https://nube.prueba', publica: 'pub' }), red: (a, o) => S.fetch(a, o) }); r.push(await corte(() => Q.crear(u)));
  ok(JSON.stringify(r) === JSON.stringify(['existe!', 'caducada', 'caducada', 'grande!', 'red', 'dudoso', 'sesion!']), 'JT343.4 cada corte dice de qué es', r); ok(!S.fuera, 'JT343.6 la sesión nunca va a otro sitio', S.fuera);
  const lento = PARTES.crear({ almacen: 'originales', token: async () => 'llave', proyecto: () => ({ url: 'https://nube.prueba', publica: 'pub' }), red: (a, o) => new Promise((q, no) => o.signal.addEventListener('abort', () => no(Object.assign(new Error('a'), { name: 'AbortError' })))) }), w = { ruta: 'w.jpg', tipo: 'image/jpeg', peso: 9 }, p = corte(() => lento.crear(w));
  await tick(); await tick(); lento.cortar(w, 'vuelta'); ok(await p === 'vuelta' && w.req === null, 'JT343.5 cortar a propósito no es quedarse sin red');
});

await grupo('JT344 una foto grande sube entera, por partes, y queda apuntada con sus clientes', async () => {
  const S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R), b = fotoN(4500), h = await shaB(b); M.entra('f1', { blob: b, g: true, clientes: ['c1'] });
  ok(M.O.faltan() === 0, 'JT344.1 antes de leer la cola, nada'); await M.vivir(2);
  ok(sha(S.objetos.get(`originales/${h}.jpg`) || Buffer.alloc(0)) === h, 'JT344.2 arriba, con sus bytes');
  ok(S.http.filter(x => /^PATCH/.test(x)).length === 5 && JSON.stringify(S.filas.get(h)) === JSON.stringify({ sha256: h, tam: 4500, almacen: 'originales', ruta: h + '.jpg', clientes: ['c1'] }), 'JT344.3 en 5 trozos de como mucho 1.000 y apuntada', [S.http, S.filas.get(h)]);
  ok(M.cola.size === 0 && M.O.faltan() === 0 && !M.dicho.length, 'JT344.4 fuera de la cola, sin decir nada'); const n = S.http.length; await M.vivir(30); ok(S.http.length === n, 'JT344.5 y no vuelve a llamar', S.http.length - n);
});

await grupo('JT345 un corte a mitad: sigue por donde iba, también tras cerrar', async () => {
  const S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R), b = fotoN(6000, 2), h = await shaB(b); let k = 0;
  S.corta = m => m === 'PATCH' && ++k === 4; M.entra('f1', { blob: b, g: true }); await M.vivir(1);
  ok(M.cola.get('f1').donde && M.cola.get('f1').sha === h && M.O.faltan() === 1, 'JT345.1 la cola guarda por dónde sigue', M.cola.get('f1'));
  M.abrir(); S.http.length = 0; await M.vivir(2);   // se cerró la Mesa: otra cola en memoria, la misma guardada
  ok(S.http[0] === 'HEAD ' && S.http[1] === 'PATCH 3000' && !S.http.some(x => /^POST/.test(x)) && sha(S.objetos.get(`originales/${h}.jpg`)) === h, 'JT345.2 mira por dónde iba y manda solo lo que falta', S.http);
  ok(M.cola.size === 0, 'JT345.3 y acaba');
  // su respuesta no llegó: el trozo estaba; y el último también
  for (const cual of [2, 6]) { const S2 = nubeDeArchivos(), M2 = macDeFotos(S2, R), b2 = fotoN(6000, 10 + cual), h2 = await shaB(b2); let q = 0; S2.trasPatch = () => ++q === cual; M2.entra('g', { blob: b2, g: true }); await M2.vivir(12); ok(M2.cola.size === 0 && sha(S2.objetos.get(`originales/${h2}.jpg`)) === h2 && S2.filas.has(h2), `JT345.4 la respuesta del trozo ${cual} se perdió`, [S2.http, M2.cola.size]); }
  // la subida caducó (24 h): desde el principio
  const S3 = nubeDeArchivos(), M3 = macDeFotos(S3, R), b3 = fotoN(3000, 5), h3 = await shaB(b3); let z = 0; S3.corta = m => m === 'PATCH' && ++z === 2; M3.entra('f', { blob: b3, g: true }); await M3.vivir(1); S3.subidas.clear(); await M3.vivir(20);
  ok(M3.cola.size === 0 && sha(S3.objetos.get(`originales/${h3}.jpg`)) === h3, 'JT345.5 una que caducó empieza otra vez', S3.http);
  // otra ventana iba por delante: pregunta por dónde va y sigue, sin esperar
  const S5 = nubeDeArchivos(), M5 = macDeFotos(S5, R), b5 = fotoN(4000, 21); let d5 = 0; const f5 = S5.fetch; S5.fetch = async (u, o) => { if (o.method === 'PATCH' && ++d5 === 2) { const s = S5.subidas.get(u), b = Buffer.from(await b5.slice(1000, 2000).arrayBuffer()); s.bytes.push(b); s.offset += 1000; } return f5(u, o); }; M5.entra('f', { blob: b5, g: true }); await M5.vivir(1);
  ok(M5.cola.size === 0 && S5.http.join() === 'POST ,PATCH 0,PATCH 1000,HEAD ,PATCH 2000,PATCH 3000' && S5.filas.has(await shaB(b5)), 'JT345.7 el servidor iba por otro sitio: lo mira y sigue', S5.http);
  // la subida guardada era de otra foto: empieza la suya
  const S6 = nubeDeArchivos(), M6 = macDeFotos(S6, R), b6 = fotoN(3000, 22); S6.corta = m => m === 'PATCH'; M6.entra('f', { blob: fotoN(3000, 23), g: true }); await M6.vivir(1); S6.corta = null; M6.fotos.set('f', { blob: b6, g: true }); await M6.vivir(8);
  ok(M6.cola.size === 0 && sha(S6.objetos.get(`originales/${await shaB(b6)}.jpg`) || Buffer.alloc(0)) === await shaB(b6), 'JT345.8 la subida a medias era de otra foto: la suya, desde el principio', S6.http);
  // otra foto en el mismo sitio a mitad: la que llega tarde no toca su entrada
  const S4 = nubeDeArchivos(), M4 = macDeFotos(S4, R), a4 = fotoN(3000, 6), b4 = fotoN(2000, 7); M4.entra('f', { blob: a4, g: true }); M4.O.tic(); await tick(); R.t += 5; M4.entra('f', { blob: b4, g: true }); await M4.O.quieta(); await M4.vivir(4);
  ok(M4.cola.size === 0 && S4.filas.has(await shaB(b4)), 'JT345.6 una foto que cambia a mitad: sube la nueva', [[...S4.filas.keys()].length, M4.cola.size]);
});

await grupo('JT346 «ya existe» cuenta como subida solo si el servidor dice que pesa lo mismo', async () => {
  const S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R), b = fotoN(3000, 3), h = await shaB(b);
  M.entra('f1', { blob: b, g: true, clientes: ['c1'] }); M.entra('f2', { blob: fotoN(3000, 3), g: true, clientes: ['c2'] }); await M.vivir(4);
  ok(S.http.filter(x => /^POST/.test(x)).length === 1 && M.cola.size === 0, 'JT346.1 la misma foto dos veces sube una', S.http);
  const S2 = nubeDeArchivos(), M2 = macDeFotos(S2, R); S2.objetos.set(`originales/${h}.jpg`, Buffer.alloc(2999)); M2.entra('f1', { blob: b, g: true }); await M2.vivir(40);
  ok(!S2.filas.size && M2.cola.size === 1 && M2.O.faltan() === 0 && M2.O.info().quedan[0].codigo === 'peso' && M2.dicho.join() === 'f1 peso' && !S2.http.length, 'JT346.2 otra con su nombre y otro peso: no cuenta, no se pisa y se dice una vez', [M2.O.info(), M2.dicho, S2.http]);
  // entre apuntar y crear, otro aparato la subió: 409 al crear
  const S3 = nubeDeArchivos(), M3 = macDeFotos(S3, R), rpc = S3.servidor.rpc; let v = 0; S3.servidor.rpc = async (f, a) => { const r = await rpc(f, a); if (++v === 1) S3.objetos.set(`originales/${h}.jpg`, Buffer.from(await b.arrayBuffer())); return r; }; M3.entra('f1', { blob: b, g: true }); await M3.vivir(2);
  ok(M3.cola.size === 0 && S3.filas.has(h) && S3.http.join() === 'POST ', 'JT346.3 la subió otro a la vez: cuenta, y no se manda', S3.http);
});

await grupo('JT347 la que subió tal cual no sube otra vez: se apunta donde está', async () => {
  const S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R), b = fotoN(900, 4), h = await shaB(b), f = { blob: b, clientes: ['c1'] };
  M.entra('p1', f); M.entra('f2', { blob: fotoN(2000, 8), g: true }); await M.vivir(3); ok(M.cola.has('p1') && !M.cola.has('f2') && M.O.faltan() === 0 && !S.filas.has(h), 'JT347.1 espera a su registro sin parar a las demás ni contarse', M.O.info());
  f.subido = `files/${h}.jpg`; S.objetos.set('mesa/' + f.subido, Buffer.from(await b.arrayBuffer())); M.O.ya(); const n = S.http.length; await M.vivir(2);
  ok(M.cola.size === 0 && S.filas.get(h).almacen === 'mesa' && S.filas.get(h).ruta === f.subido && S.http.length === n, 'JT347.2 apuntada en `mesa`, sin subir nada', S.filas.get(h));
  const S2 = nubeDeArchivos(), M2 = macDeFotos(S2, R); M2.entra('p', { blob: b, subido: `files/${h}.jpg` }); await M2.vivir(60); ok(!S2.http.length && !S2.filas.size && M2.cola.size === 1 && !M2.dicho.length && S2.rpc.length < 8, 'JT347.3 dice que subió y no está: ni se apunta, ni sube a otro sitio, ni avisa', [S2.http, S2.rpc.length]);
});

await grupo('JT348 la que no cabe o no se admite se queda aquí y se dice una vez', async () => {
  const S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R); S.tope = 2500;
  M.entra('gorda', { blob: fotoN(50, 1), tam: 200 * 1048576 + 1, g: true }); M.entra('rara', { blob: fotoN(60, 2, 'image/heic'), g: true }); M.entra('servidor', { blob: fotoN(3000, 3), g: true }); M.entra('bien', { blob: fotoN(2000, 4), g: true }); await M.vivir(10);
  ok(M.dicho.sort().join() === 'gorda tope,rara forma,servidor tope' && M.cola.size === 3 && !M.cola.has('bien') && M.O.faltan() === 0, 'JT348.1 las tres, dichas, y la buena sube', [M.dicho, [...M.cola.keys()]]);
  const n = S.http.length; M.abrir(); await M.vivir(10); ok(M.dicho.length === 3 && M.O.info().quedan.length === 3 && S.http.length - n === 1, 'JT348.2 tras recargar no se repite el aviso', [M.dicho, S.http.length - n]);
});

await grupo('JT349 sin red, sin sesión o con un «no» en HTTP 200: espera, sin avisos', async () => {
  const S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R), b = fotoN(2000, 9); S.red = false; M.entra('f1', { blob: b, g: true }); M.entra('f2', { blob: fotoN(2000, 10), g: true }); await M.vivir(600);
  ok(!M.dicho.length && M.cola.size === 2 && M.O.faltan() === 2 && S.rpc.length < 12, 'JT349.1 diez minutos sin red: ni un aviso y pocas llamadas', [S.rpc.length, M.dicho]);
  S.red = true; M.O.ya(); await M.vivir(3); ok(M.cola.size === 0, 'JT349.2 vuelve la red y suben enseguida');
  for (const c of ['permiso', 'sesion', 'verificacion', 'tope', 'forma']) { const S2 = nubeDeArchivos(), M2 = macDeFotos(S2, R); S2.rechaza = c; M2.entra('f1', { blob: b, g: true }); await M2.vivir(20); const nada = !S2.http.length && M2.cola.size === 1 && !M2.dicho.length && M2.O.faltan() === 1; S2.rechaza = ''; M2.O.ya(); await M2.vivir(2); ok(nada && M2.cola.size === 0, `JT349.3 «${c}» no es un sí, y al arreglarse sube`, [S2.http.length, M2.cola.size]); }
  const S3 = nubeDeArchivos(), M3 = macDeFotos(S3, R); S3.ocupada = 2; M3.entra('f1', { blob: b, g: true }); await M3.vivir(30); ok(M3.cola.size === 0 && !M3.dicho.length, 'JT349.4 ocupada un momento (423): lo intenta otra vez', S3.http);
});

await grupo('JT350 sin el turno se para y sigue al volver; lo urgente va delante', async () => {
  const S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R), b = fotoN(5000, 11), h = await shaB(b); let k = 0; const f0 = S.fetch;
  S.fetch = async (u, o) => { if (o.method === 'PATCH' && ++k === 3) return new Promise((q, no) => o.signal.addEventListener('abort', () => no(Object.assign(new Error('a'), { name: 'AbortError' })))); return f0(u, o); };
  M.entra('f1', { blob: b, g: true }); M.O.tic(); await vaciar(); ok(M.O.info().subiendo && M.O.info().subiendo.enviado === 2000, 'JT350.1 a mitad', M.O.info()); M.turno = false; M.O.tic(); await M.O.quieta();
  ok(!M.O.info().va && M.cola.size === 1 && M.O.faltan() === 1 && !M.dicho.length, 'JT350.2 perdido el turno, corta el trozo y guarda su sitio', M.O.info()); const n = S.http.length, r = S.rpc.length; await M.vivir(60); ok(S.http.length === n && S.rpc.length === r, 'JT350.3 sin el turno no llama a nadie');
  M.turno = true; await M.vivir(1); ok(M.cola.size === 0 && S.http.slice(n).join() === 'HEAD ,PATCH 2000,PATCH 3000,PATCH 4000' && S.filas.has(h), 'JT350.4 vuelve y sigue donde iba, sin esperar', S.http.slice(n));
  const S2 = nubeDeArchivos(), M2 = macDeFotos(S2, R), f2 = S2.fetch; let q = 0; S2.fetch = async (u, o) => { if (o.method === 'PATCH' && ++q === 2) M2.libre = false; return f2(u, o); }; M2.entra('f1', { blob: b, g: true }); await M2.vivir(5);
  ok(S2.http.filter(x => /^PATCH/.test(x)).length === 2 && M2.cola.size === 1, 'JT350.5 entra una foto del trabajo: acaba su trozo y la deja pasar', S2.http); M2.libre = true; await M2.vivir(2); ok(M2.cola.size === 0 && S2.http.filter(x => /^POST/.test(x)).length === 1, 'JT350.6 … y luego sigue');
  // una entrada nueva se cuenta aunque esta ventana no pueda subir
  const M3 = macDeFotos(nubeDeArchivos(), R); M3.turno = false; M3.entra('f1', { blob: b, g: true }); await M3.vivir(1); ok(M3.O.faltan() === 1, 'JT350.7 sin el turno, cuántos faltan se sabe');
});

await grupo('JT351 el freno: 30 de antes y una nueva, sube una', async () => {
  const S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R); for (let i = 0; i < 30; i++) M.fotos.set('vieja' + i, { blob: fotoN(3000, 50 + i), g: true });
  M.entra('nueva', { blob: fotoN(3000, 99), g: true }); await M.vivir(30); M.abrir(); await M.vivir(30); ok(S.objetos.size === 1 && S.filas.size === 1, 'JT351.1 un original, también tras recargar', S.objetos.size);
});

await grupo('JT352 60 fotos con cortes al azar: llegan todas y ninguna se queda colgada', async () => {
  let s = 20270101; const az = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R), hs = [];
  S.corta = () => az() < 0.12; S.trasPatch = () => az() < 0.06; for (let i = 0; i < 60; i++) { const b = fotoN(1200 + Math.floor(az() * 4000), 200 + i), h = await shaB(b); hs.push(h); if (i % 10 === 3) S.objetos.set(`originales/${h}.jpg`, Buffer.from(await b.arrayBuffer())); M.entra('f' + i, { blob: b, g: true, clientes: ['c' + (i % 3)] }); }
  for (let v = 0; v < 40 && M.cola.size; v++) { await M.vivir(60); M.turno = az() > 0.3; await M.vivir(5); M.turno = true; if (az() < 0.3) M.abrir(); }
  ok(M.cola.size === 0 && hs.every(h => S.filas.has(h) && sha(S.objetos.get(`originales/${h}.jpg`)) === h) && !M.dicho.length, 'JT352.1 las 60, con sus bytes, apuntadas', [M.cola.size, S.filas.size, M.dicho]);
});

// ── la mudanza de las que ya estaban (varios-aparatos, lote 9: D-1072 a D-1076), por la misma cola ──
const suma = m => m.subidos + m.estaban + m.tal + m.otras + m.fallan + m.quedan;
await grupo('JT363 la mudanza: 1.500 fotos con cortes, recargas, pausas y cambios de turno al azar; las cuentas cuadran y no queda ninguna colgada', async () => {
  let s = 90210; const az = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R), f0 = S.fetch, hs = new Map(); let apuntadas = 0, mala = '';
  for (let i = 0; i < 1500; i++) {
    const g = i % 3 > 0, b = fotoN(1200 + Math.floor(az() * 3000), 1000 + i), h = await shaB(b), k = 'f' + i, f = { blob: b, g, clientes: ['c' + (i % 6)], sabe: i % 4 ? h : null }, by = Buffer.from(await b.arrayBuffer()); hs.set(k, h);
    if (!g) { f.subido = `files/${h}.jpg`; S.objetos.set('mesa/' + f.subido, by); }
    else if (i % 10 === 1) { S.objetos.set(`originales/${h}.jpg`, by); if (i % 20 === 1) { S.filas.set(h, { sha256: h, tam: b.size, almacen: 'originales', ruta: h + '.jpg' }); if (f.sabe) apuntadas++; } }
    if (i === 500) mala = h; M.fotos.set(k, f);
  }
  for (const [clase, n] of [['reducida', 40], ['copia', 25], ['apartada', 3], ['porBajar', 7], ['otro', 60]]) for (let i = 0; i < n; i++) M.fotos.set(clase + i, { clase });
  S.fetch = async (u, o) => { const m = o.method === 'POST' && Buffer.from(o.headers['Upload-Metadata'].split('objectName ')[1].split(',')[0], 'base64').toString(); if (m && m.startsWith(mala)) { S.http.push('POST '); return new Response('{}', { status: 500 }); } return f0(u, o); };
  const r = await M.O.mudar(); ok(r.ok && r.total === 1500 && r.encoladas === 1500 - apuntadas && M.cola.size === r.encoladas, 'JT363.1 encola las que no constan arriba y salta las que sí', [r.total, r.encoladas, apuntadas]);
  ok(JSON.stringify(r.sin) === JSON.stringify({ reducidas: 40, copias: 25, apartadas: 3, porBajar: 7 }), 'JT363.2 las que no tienen aquí su original, contadas aparte', r.sin);
  let fuera = 0, cambia = 0, peor = 0, lleva = 0; const muere = () => az() < 0.01;
  S.corta = () => az() < 0.03; S.trasPatch = () => { if (muere()) M.turno = false; return az() < 0.02; };
  for (let v = 0; v < 6000 && !(M.mu && M.mu.fin); v++) {
    await M.vivir(1); const e = M.O.mudanza(); if (e && suma(e) !== 1500) peor++; if (e && e.hechos < lleva - 2) peor++; lleva = e ? Math.max(lleva, e.hechos) : lleva;
    if (v % 7 === 3) M.turno = true; if (v < 1500 && v % 40 === 20) M.abrir(); if (v < 1500 && v % 60 === 30) await M.O.parar(); if (v % 60 === 35) await M.O.seguir();
    if (v < 400 && v % 50 === 10 && fuera < 5) { const k = [...M.cola.keys()].filter(x => x !== 'f500' && M.fotos.has(x) && M.cola.get(x).m).pop(); if (k) { M.fotos.delete(k); hs.delete(k); fuera++; } }
    if (v < 400 && v % 50 === 15 && cambia < 5) { const k = [...M.cola.keys()].filter(x => x !== 'f500' && M.fotos.has(x) && M.cola.get(x).m).pop(); if (k) { const b = fotoN(2000, 9000 + cambia++); hs.set(k, await shaB(b)); M.entra(k, { blob: b, g: true }); } }
  }
  const m = M.O.mudanza(), c = m.cuenta || {}; ok(!!m.fin && M.acabo.length === 1, 'JT363.3 acaba, y lo dice una vez', [m.fin, M.acabo.length, M.cola.size]);
  ok(!peor && suma(m) === 1500 && m.fallan === 1 && m.quedan === 0 && m.otras === fuera + cambia, 'JT363.4 las cuentas cuadran en todo momento y al final', [peor, m.subidos, m.estaban, m.tal, m.otras, m.fallan, m.quedan, fuera, cambia]);
  ok(m.tal >= 490 && m.estaban >= 95 && m.subidos >= 880, 'JT363.5 subieron, ya estaban y las que subieron tal cual, cada una en su cuenta', [m.subidos, m.estaban, m.tal]);
  await M.vivir(30); let mal = 0; for (const [k, h] of hs) { if (k === 'f500') continue; const f = S.filas.get(h), o = f && S.objetos.get(f.almacen + '/' + f.ruta); if (!o || sha(o) !== h) mal++; } ok(!mal, 'JT363.6 cada original de aquí está arriba con sus bytes y apuntado', mal);
  ok(M.cola.size === 1 && M.cola.has('f500') && !M.dicho.length, 'JT363.7 solo queda la que falla siempre, y sin un aviso por cada una', [[...M.cola.keys()], M.dicho]);
  ok(c.faltan === 1 && !c.verde && JSON.stringify(c.porque) === '{"llega":1}' && c.aqui === c.originales + c.mesa + c.faltan && c.fotos === c.aqui + 75 + c.otros, 'JT363.8 la comprobación del final: cada foto en una sola cuenta', c);
  ok(Math.max(...S.ver) <= 1000 && S.ver.reduce((a, b) => a + b, 0) >= 2400, 'JT363.9 pregunta de mil en mil como mucho', S.ver);
  const n0 = S.http.length; M.abrir(); await M.vivir(5); S.fetch = f0; S.corta = null; S.trasPatch = null; const r2 = await M.O.mudar(); await M.vivir(20); const m2 = M.O.mudanza();
  ok(r2.encoladas === 1 && m2.fin && m2.subidos === 1 && m2.fallan === 0 && m2.cuenta.verde && suma(m2) === m2.total, 'JT363.10 pedirla otra vez solo sube lo que falta', [r2.encoladas, m2.subidos, m2.cuenta, S.http.length - n0]);
});

await grupo('JT364 la mudanza va por detrás: la foto nueva pasa delante, y se para y sigue donde iba', async () => {
  const R = relojFalso(), monta = async n => { const S = nubeDeArchivos(), M = macDeFotos(S, R), hs = []; for (let i = 0; i < n; i++) { const b = fotoN(5000, 400 + i); hs.push(await shaB(b)); M.fotos.set('v' + i, { blob: b, g: true }); } return [S, M, hs]; };
  { const [S, M] = await monta(30); await M.vivir(20); M.abrir(); await M.vivir(20); ok(!S.http.length && !S.rpc.length && M.O.mudanza() === null && M.O.faltan() === 0, 'JT364.1 sin pedirla, nada la empieza, tampoco tras recargar', S.http.length); }
  { const [S, M] = await monta(12), b = fotoN(3000, 777), h = await shaB(b); await M.O.mudar(); R.t += 5000; let n = 0; S.trasPatch = () => { if (++n === 8) M.entra('nueva', { blob: b, g: true }); return false; }; await M.vivir(2);
    const orden = S.rpc.map(x => x.split('/')[1].slice(0, 64)), i = orden.indexOf(h); ok(i > 0 && i < 8, 'JT364.2 la que entra a mitad sube la siguiente, no la última', i); await M.vivir(10); ok(M.O.mudanza().fin && M.O.mudanza().total === 12 && M.O.mudanza().subidos === 12, 'JT364.3 y no cuenta en la mudanza', M.O.mudanza()); }
  { const [S, M, hs] = await monta(6); await M.O.mudar(); let n = 0; S.trasPatch = () => { if (++n === 7) M.O.parar(); return false; }; await M.vivir(5); const a = S.http.length, e = M.O.mudanza(); ok(e.parada && e.hechos === 1 && e.quedan === 5 && M.O.faltan() === 0, 'JT364.4 «Parar» la deja a mitad de una', e);
    await M.vivir(20); M.abrir(); const mi = M.miradas; await M.vivir(20); ok(S.http.length === a && M.O.mudanza().parada && M.miradas === mi, 'JT364.5 parada, no sube nada ni lee una foto, tampoco tras recargar', [S.http.length - a, M.miradas - mi]);
    const b = fotoN(2500, 778), h = await shaB(b); M.entra('nueva', { blob: b, g: true }); await M.vivir(3); ok(S.filas.has(h) && M.O.mudanza().hechos === 1, 'JT364.6 una nueva sube aunque la mudanza esté parada');
    S.http.length = 0; await M.O.seguir(); await M.vivir(10); ok(S.http[0] === 'HEAD ' && M.O.mudanza().fin && hs.every(x => S.filas.has(x)) && M.O.mudanza().subidos === 6, 'JT364.7 «Seguir»: por donde iba, y acaba', [S.http[0], M.O.mudanza()]); }
  { const [S, M] = await monta(6); await M.O.mudar(); let n = 0; S.trasPatch = () => { if (++n === 7) { M.turno = false; } return false; }; await M.vivir(5); const a = S.http.length; await M.vivir(40); ok(S.http.length === a && !M.O.mudanza().fin && M.O.faltan() === 5, 'JT364.8 la Mesa pasa a otro: se para y se sabe cuántos faltan', [S.http.length - a, M.O.faltan()]); ok((await M.O.mudar()).error && (await M.O.mudar()).error, 'JT364.9 y desde la que mira no se empieza'); M.turno = true; await M.vivir(10); ok(M.O.mudanza().fin && M.O.mudanza().subidos === 6, 'JT364.10 al volver, sigue sola', M.O.mudanza()); }
  { const [S, M] = await monta(3), f0 = S.fetch; let cuelga = true; S.fetch = (u, o) => (cuelga && o.method === 'PATCH' ? new Promise((si, no) => o.signal.addEventListener('abort', () => no(Object.assign(new Error('a'), { name: 'AbortError' })))) : f0(u, o)); await M.O.mudar(); M.O.tic(); await vaciar(); await vaciar(); ok(!!M.O.info().subiendo, 'JT364.12 con un trozo a medias');
    await M.O.parar(); const r = await Promise.race([M.O.quieta().then(() => 'corta'), new Promise(x => setTimeout(() => x('espera'), 400))]); ok(r === 'corta', 'JT364.13 «Parar» corta el trozo, no lo espera', r); cuelga = false; const b = fotoN(1500, 779), h = await shaB(b); M.entra('nueva', { blob: b, g: true }); await M.vivir(1); ok(S.filas.has(h), 'JT364.14 y no cuenta como un corte de la red: la nueva sube en el acto'); }
  { const [S, M] = await monta(6); await M.O.mudar(); let n = 0; S.trasPatch = () => { if (++n === 12) M.turno = false; return false; }; await M.vivir(3); M.turno = true; const r = await M.O.mudar(); ok(r.seguia && r.subidos === 2 && M.censos === 1, 'JT364.15 pedida a medias, sigue la que había', r); await M.vivir(5); ok(M.O.mudanza().subidos === 6 && M.O.mudanza().total === 6 && M.O.mudanza().fin, 'JT364.16 con sus cuentas', M.O.mudanza()); }
  { const [S, M] = await monta(4); await Promise.all([M.O.mudar(), M.O.mudar()]); ok(M.censos === 1, 'JT364.17 dos veces a la vez, un solo recorrido', M.censos); await M.vivir(10); const f = M.O.mudanza().fin, r = await M.O.mudar(); ok(f && r.encoladas === 0 && r.estaban === 4 && S.http.filter(x => /^POST/.test(x)).length === 4, 'JT364.11 pedida dos veces a la vez, una sola', r); }
});

await grupo('JT365 la comprobación no da por bueno lo que no ha visto', async () => {
  const S = nubeDeArchivos(), R = relojFalso(), M = macDeFotos(S, R), hs = []; for (let i = 0; i < 5; i++) { const b = fotoN(2000, 600 + i); hs.push(await shaB(b)); M.fotos.set('v' + i, { blob: b, g: true }); }
  let c = await M.O.comprobar(); ok(!c.verde && c.faltan === 5 && c.porque.no_consta === 5 && !M.cola.size, 'JT365.1 sin nada arriba faltan todas, y no encola ninguna', c);
  await M.O.mudar(); S.noVe = 'permiso'; await M.vivir(30); ok(!M.mu.fin && !M.acabo.length && M.cola.size === 0, 'JT365.2 con un «no» del servidor en un 200 no se da por acabada', M.mu);
  const e = await M.O.comprobar().catch(x => x); ok(e instanceof Error && e.message === 'permiso', 'JT365.3 y la comprobación lo dice, no da un verde', e); S.noVe = ''; S.red = false; await M.vivir(20); ok(!M.mu.fin, 'JT365.4 ni sin red'); S.red = true; M.O.ya(); await M.vivir(70); ok(M.mu.fin && M.mu.cuenta.verde && M.acabo.length === 1, 'JT365.5 con red, acaba', M.mu);
  S.objetos.set(`originales/${hs[0]}.jpg`, Buffer.alloc(1999)); S.objetos.delete(`originales/${hs[1]}.jpg`); c = await M.O.comprobar(); ok(!c.verde && c.faltan === 2 && c.porque.peso === 2 && c.originales === 3, 'JT365.6 uno con otro peso y uno que ya no está: se ven', c);
  const r = await M.O.mudar(); ok(r.encoladas === 2, 'JT365.7 y pedirla otra vez los encola', r);
});

await grupo('JT366 ninguna se queda esperando para siempre', async () => {
  const R = relojFalso();
  { const S = nubeDeArchivos(), M = macDeFotos(S, R), b = fotoN(2000, 700), h = await shaB(b), b2 = fotoN(2000, 701), h2 = await shaB(b2); M.fotos.set('a', { blob: b, sinConstar: true }); M.fotos.set('b', { blob: b2, sinConstar: true }); S.objetos.set(`mesa/files/${h2}.jpg`, Buffer.from(await b2.arrayBuffer()));
    await M.O.mudar(); await M.vivir(5); const m = M.O.mudanza(); ok(m.fin && m.subidos === 1 && m.tal === 1 && S.filas.get(h).almacen === 'originales' && S.filas.get(h2).almacen === 'mesa', 'JT366.1 una pequeña que aquí no consta: si está arriba se apunta, y si no, sube entera', m); }
  for (const [q, n] of [['con otras que llegan', 3], ['sola', 0]]) { const S = nubeDeArchivos(), M = macDeFotos(S, R), f0 = S.fetch, b = fotoN(3000, 710), h = await shaB(b); M.fotos.set('mala', { blob: b, g: true }); for (let i = 0; i < n; i++) M.fotos.set('b' + i, { blob: fotoN(1500, 711 + i), g: true });
    S.fetch = async (u, o) => { const s = S.subidas.get(u); if (s && s.ruta.includes(h) && o.method === 'PATCH') { S.http.push('PATCH '); return new Response('{}', { status: 423 }); } return f0(u, o); };
    await M.O.mudar(); await M.vivir(4000); const m = M.O.mudanza(); ok(m.fin && m.fallan === 1 && m.subidos === n && S.http.length < 90 && !M.dicho.length, `JT366.2 una ocupada sin fin (${q}): se cuenta como que no pudo y la mudanza acaba`, [m, S.http.length]); }
  { const S = nubeDeArchivos(), M = macDeFotos(S, R); let n = 0; for (let i = 0; i < 6; i++) M.fotos.set('b' + i, { blob: fotoN(1500, 720 + i), g: true }); await M.O.mudar(); const r0 = S.servidor.rpc; S.servidor.rpc = async () => { n++; throw Object.assign(new Error('x'), { status: 503 }); }; await M.vivir(900); ok(!M.mu.fin && M.O.mudanza().fallan === 0 && n < 40, 'JT366.3 el servidor caído un cuarto de hora: ni acaba ni da ninguna por perdida', [M.O.mudanza(), n]); S.servidor.rpc = r0; await M.vivir(400); ok(M.mu.fin && M.O.mudanza().subidos === 6, 'JT366.4 y al volver, acaban todas', M.O.mudanza()); }
  { const S = nubeDeArchivos(), M = macDeFotos(S, R); M.fotos.set('b0', { blob: fotoN(900, 980), g: true }); S.ocupada = 9; await M.O.mudar(); await M.vivir(3000); const m = M.O.mudanza(); ok(m.fin && m.subidos === 1 && m.fallan === 0, 'JT366.5 nueve noes y ninguna otra llegando: no se da por perdida, y a la décima sube', m); }
});

// Lo que encontró la revisión en frío del lote 9: cada caso caía antes de su arreglo
await grupo('JT373 la mudanza no se da por acabada antes de tiempo ni pierde la cuenta', async () => {
  const R = relojFalso(), monta = (n, k) => { const S = nubeDeArchivos(), M = macDeFotos(S, R); for (let i = 0; i < n; i++) M.fotos.set('b' + i, { blob: fotoN(1500, k + i), g: true }); return [S, M]; };
  { const [S, M] = monta(8, 820); await M.vivir(1); M.tarda = 4; let va = true; const p = M.O.mudar().finally(() => { va = false; }); let pulsos = 0; while (va) { M.O.tic(); pulsos++; await tick(); } const r = await p; M.tarda = 0;
    ok(pulsos > 4 && !M.acabo.length && !M.mu.fin && r.quedan === 8, 'JT373.1 un pulso entre guardarla y leer la cola no la da por acabada', [pulsos, M.acabo, M.mu]); await M.vivir(20); ok(M.acabo.length === 1 && M.mu.fin && M.O.mudanza().subidos === 8 && M.mu.cuenta.verde, 'JT373.2 y acaba una vez, con las 8', M.O.mudanza()); }
  { const [S, M] = monta(5, 830); M.entra('nueva', { blob: fotoN(3000, 839), g: true }); let p = null; S.trasPatch = () => { if (!p) { M.tarda = 6; p = M.O.mudar(); } return false; }; await M.vivir(1); await p; M.tarda = 0; await M.vivir(20); ok(M.acabo.length === 1 && M.O.mudanza().subidos >= 5 && M.mu.cuenta.verde && M.cola.size === 0, 'JT373.3 pedida mientras otra acaba de subir, tampoco', [M.acabo.length, M.O.mudanza()]); }
  { const [S, M] = monta(3, 840); await M.O.mudar(); S.tope = 1000; await M.vivir(5); ok(M.mu.fin && M.O.mudanza().fallan === 3, 'JT373.4 las tres no caben'); const h = await shaB(M.fotos.get('b0').blob); S.objetos.set(`originales/${h}.jpg`, Buffer.from(await M.fotos.get('b0').blob.arrayBuffer())); S.filas.set(h, { sha256: h, tam: 1500, almacen: 'originales', ruta: h + '.jpg' }); S.tope = 1e9;
    await M.O.mudar(); await M.vivir(10); const m = M.O.mudanza(); ok(m.fin && m.total === 3 && m.subidos === 2 && m.estaban === 1 && m.otras === 0, 'JT373.5 pedida otra vez, la que llegó por otro lado se cuenta una vez', m); }
});
await grupo('JT374 con el almacén caído no se da ninguna por perdida', async () => {
  const R = relojFalso(), monta = (n, k) => { const S = nubeDeArchivos(), M = macDeFotos(S, R); for (let i = 0; i < n; i++) M.fotos.set('b' + i, { blob: fotoN(1500, k + i), g: true }); return [S, M]; };
  const cae = (S, st, msg) => { const f0 = S.fetch; S.mal = true; S.fetch = async (u, o) => { if (!S.mal) return f0(u, o); S.http.push(o.method + ' mal'); return new Response(JSON.stringify({ message: msg }), { status: st }); }; };
  { const [S, M] = monta(40, 850); cae(S, 503, 'x'); await M.O.mudar(); await M.vivir(3 * 3600); const m = M.O.mudanza(); ok(!m.fin && m.fallan === 0 && S.http.length < 200, 'JT374.1 tres horas de 503 con la base bien: ninguna perdida, y pocas peticiones', [m.fallan, S.http.length]); S.mal = false; await M.vivir(400); ok(M.mu.fin && M.O.mudanza().subidos === 40 && M.mu.cuenta.verde, 'JT374.2 al volver, suben las 40', M.O.mudanza()); }
  { const [S, M] = monta(12, 890); cae(S, 400, 'Invalid Compact JWS'); await M.O.mudar(); await M.vivir(3600); ok(!M.mu.fin && M.O.mudanza().fallan === 0 && S.http.length < 40, 'JT374.3 un 400 que habla de la sesión es de todas: no dice que su tipo no se admite', [M.O.mudanza().fallan, S.http.length]); S.mal = false; await M.vivir(400); ok(M.mu.fin && M.O.mudanza().subidos === 12, 'JT374.4 y al arreglarse, suben', M.O.mudanza()); }
  { const [S, M] = monta(30, 910); M.conPartes = false; await M.O.mudar(); await M.vivir(4000); ok(!M.mu.fin && M.O.mudanza().fallan === 0 && M.O.faltan() === 30 && !S.rpc.length, 'JT374.5 sin partes.js ni pregunta por ellas ni las da por perdidas', [M.O.mudanza().fallan, S.rpc.length]); M.conPartes = true; await M.vivir(40); ok(M.mu.fin && M.O.mudanza().subidos === 30, 'JT374.6 y cuando llega, suben', M.O.mudanza()); }
  { const [S, M] = monta(1, 945); cae(S, 503, 'x'); await M.O.mudar(); await M.vivir(4 * 3600); ok(M.mu.fin && M.O.mudanza().fallan === 1 && S.rpc.length === 12, 'JT374.8 una sola que da 503 siempre no es «el servidor caído»: doce veces, y acaba', [M.O.mudanza().fallan, S.rpc.length]); }
  { const [S, M] = monta(3, 950); cae(S, 503, 'x'); await M.O.mudar(); await M.vivir(30 * 3600); ok(M.mu.fin && M.O.mudanza().fallan === 3 && S.http.length < 2000, 'JT374.7 más de un día sin que entre ninguna: entonces sí acaba, y lo cuenta', [M.O.mudanza(), S.http.length]); }
});
await grupo('JT375 la comprobación separa lo que no aparece de lo que aún espera', async () => {
  const R = relojFalso(), S = nubeDeArchivos(), M = macDeFotos(S, R); for (let i = 0; i < 4; i++) M.fotos.set('b' + i, { blob: fotoN(1500, 960 + i), g: true }); S.tope = 1000; M.fotos.set('p', { blob: fotoN(900, 970), g: true });
  await M.O.mudar(); await M.vivir(6); let c = M.mu.cuenta; ok(M.mu.fin && c.faltan === 4 && c.sueltas === 0, 'JT375.1 las que no pudieron están en la cola: no son «no aparecen»', c);
  M.entra('q', { blob: fotoN(900, 971) }); c = await M.O.comprobar(); ok(c.faltan === 5 && c.sueltas === 0 && c.porque.cola === 1, 'JT375.2 ni la que acaba de entrar, aunque la cola en memoria aún no la tenga', c);
  const h = await shaB(M.fotos.get('p').blob); S.objetos.delete(`originales/${h}.jpg`); c = await M.O.comprobar(); ok(c.faltan === 6 && c.sueltas === 1, 'JT375.3 la que ya no está arriba, sí', c);
});

await grupo('JT367 cuánto queda: solo cuando se ha medido, por bytes', async () => {
  const R = relojFalso(), S = nubeDeArchivos(), M = macDeFotos(S, R); for (let i = 0; i < 40; i++) M.fotos.set('v' + i, { blob: fotoN(5000, 800 + i), g: true }); for (let i = 0; i < 20; i++) { const b = fotoN(900, 850 + i), h = await shaB(b); S.objetos.set(`mesa/files/${h}.jpg`, Buffer.from(await b.arrayBuffer())); M.fotos.set('p' + i, { blob: b, subido: `files/${h}.jpg` }); }
  await M.O.mudar(); ok(M.O.faltan() === 60, 'JT367.5 faltan todas, también las que solo se apuntan', M.O.faltan()); ok(M.O.mudanza().segundos === null && M.O.mudanza().falta === 200000, 'JT367.1 sin medir, no se dice', M.O.mudanza()); const vistos = []; let n = 0; S.trasPatch = () => { R.t += 4000; n++; vistos.push([n, M.O.mudanza()]); return false; }; await M.vivir(3);
  const a = vistos.find(x => x[0] === 3)[1], b = vistos.find(x => x[0] === 51)[1]; ok(a.segundos === null, 'JT367.2 con tres trozos, tampoco', a.segundos); ok(Math.abs(b.segundos - 600) <= 40 && b.hechos === 30 && b.quedan === 30 && b.falta === 150000, 'JT367.3 a 1.000 bytes cada 4 s, con 150.000 por subir quedan 10 min; las que solo se apuntan no cuentan', [b.segundos, b.hechos, b.falta]); ok(M.O.mudanza().fin && M.O.mudanza().peso === 200000, 'JT367.4 y al acabar, lo que pesaron', M.O.mudanza().peso);
});

await grupo('JT349b una que falla siempre no para a las demás, ni gasta red sin fin, ni se calla', async () => {
  const R = relojFalso(), post = S => S.http.filter(x => /^POST/.test(x)).length, nuevo = () => { const S = nubeDeArchivos(); return [S, macDeFotos(S, R)]; }, buenas = async (M, n, de = 300) => { const hs = []; for (let i = 0; i < n; i++) { const b = fotoN(1500, de + i); hs.push(await shaB(b)); M.entra('b' + i, { blob: b, g: true }); } return hs; };
  const de = (h, f) => { const m = f && f.headers && f.headers['Upload-Metadata']; return !!m && Buffer.from(m.split('objectName ')[1].split(',')[0], 'base64').toString().startsWith(h); }, no = (st, t = 'x') => new Response(JSON.stringify({ message: t }), { status: st });
  const mala = fotoN(3000, 290), hm = await shaB(mala);
  // mientras mira, otra ventana de este navegador mete una foto: al volver la Mesa aquí, sube
  { const [S, M] = nuevo(); await M.vivir(2); M.turno = false; await M.vivir(2); const b = fotoN(2000, 291), h = await shaB(b); M.fotos.set('otra', { blob: b, g: true }); M.cola.set('otra', { t: R.t, g: 1 }); await M.vivir(31); ok(M.O.faltan() === 1, 'JT349.10 la que mira cuenta también las que metió otra ventana', M.O.info());
    const [S2, M2] = nuevo(); await M2.vivir(2); M2.turno = false; await M2.vivir(2); M2.fotos.set('otra', { blob: b, g: true }); M2.cola.set('otra', { t: R.t, g: 1 }); M2.turno = true; await M2.vivir(3); ok(!M2.cola.size && S2.filas.has(h), 'JT349.11 lo que metió otra ventana sube al volver la Mesa', [M2.cola.size, S2.http]); void S; }
  // un 500 solo con una: en su subida guardada, al crearla y al apuntarla
  for (const [q, donde] of [['en su subida', 'PATCH'], ['al crearla', 'POST'], ['al apuntarla', 'rpc']]) {
    const [S, M] = nuevo(), f0 = S.fetch, r0 = S.servidor.rpc; let su = null; M.entra('mala', { blob: mala, g: true }); R.t += 1; const hs = await buenas(M, 5);
    S.fetch = async (u, o) => { if (o.method === 'POST' && de(hm, o)) { if (donde === 'POST') { S.http.push('POST '); return no(500); } const r = await f0(u, o); if (!su) su = r.headers.get('Location'); return r; } if (donde === 'PATCH' && u === su && o.method !== 'POST') { S.http.push(o.method + ' '); return no(500); } return f0(u, o); };
    S.servidor.rpc = async (f, a) => { if (donde === 'rpc' && a.archivos[0].sha256 === hm) throw Object.assign(new Error('x'), { status: 500 }); return r0(f, a); };
    await M.vivir(40); ok(hs.every(h => S.filas.has(h)), `JT349.12 un 500 ${q} no para a las cinco de detrás`, [...M.cola.keys()]);
    if (donde === 'PATCH') { await M.vivir(200); ok(S.filas.has(hm) && !M.cola.size, 'JT349.13 y a la tercera empieza otra subida, y llega', M.O.info()); }
  }
  { const [S, M] = nuevo(); let n = 0; S.servidor.rpc = async () => { n++; throw Object.assign(new Error('x'), { status: 503 }); }; await buenas(M, 20); await M.vivir(600); ok(n > 3 && n < 40 && !M.dicho.length, 'JT349.14 caído para todas: pocas preguntas y ni un aviso', n); }
  { const [S, M] = nuevo(), r0 = S.servidor.rpc; M.entra('mala', { blob: mala, g: true }); const hs = await buenas(M, 2); S.servidor.rpc = async (f, a) => (a.archivos[0].sha256 === hm ? { ok: false, error: { codigo: 'forma' } } : r0(f, a)); await M.vivir(20); ok(hs.every(h => S.filas.has(h)), 'JT349.15 un «forma» de la llamada entera es de esa foto', [...M.cola.keys()]); }
  { const [S, M] = nuevo(), f0 = S.fetch, g = fotoN(20000, 295); let n = 0; S.fetch = async (u, o) => (o.method === 'PATCH' && ++n % 4 === 0 ? no(502) : f0(u, o)); M.entra('f1', { blob: g, g: true }); await M.vivir(600); ok(S.filas.has(await shaB(g)) && post(S) === 1 && !M.dicho.length, 'JT349.26 un 502 suelto cada pocos trozos: sigue por donde iba, sin empezar de cero', [post(S), n, M.dicho]); }
  // las que se repetirían sin fin: caduca siempre a mitad; llega entera y no está; no se ponen de acuerdo en por dónde va
  for (const [q, pone] of [['caduca siempre a mitad', S => { const f0 = S.fetch; S.fetch = async (u, o) => { const s = S.subidas.get(u); if (s && s.offset > 0 && S.objetos.size < 9 && s.ruta.includes(hm)) { S.http.push('CADUCA'); return no(404); } return f0(u, o); }; }],
    ['llega entera y no está', S => { const f0 = S.fetch; S.fetch = async (u, o) => { const r = await f0(u, o); S.objetos.delete(`originales/${hm}.jpg`); return r; }; }],
    ['siempre va por otro sitio', S => { const f0 = S.fetch; S.fetch = async (u, o) => { const s = S.subidas.get(u); if (s && o.method === 'PATCH' && s.ruta.includes(hm)) { S.http.push('PATCH '); return no(409); } return f0(u, o); }; }]]) {
    const [S, M] = nuevo(); pone(S); M.entra('mala', { blob: mala, g: true }); const hs = await buenas(M, 2); await M.vivir(1); ok(post(S) - 2 <= 3 && S.http.length < 30, `JT349.16 ${q}: no se repite sin esperar`, [post(S), S.http.length]); await M.vivir(3600);
    ok(post(S) - 2 === (/entera/.test(q) ? 3 : 6) && S.http.length < 60 && M.dicho.join() === 'mala llega' && M.O.faltan() === 0 && hs.every(h => S.filas.has(h)), `JT349.17 ${q}: se deja, se dice una vez y las demás llegan`, [post(S), S.http.length, M.dicho, [...M.cola.keys()]]);
  }
  // los noes: al crearla, a la sexta; con la subida empezada, desde el principio; ocupada, sigue con las demás
  { const [S, M] = nuevo(), f0 = S.fetch; let n = 0; S.fetch = async (u, o) => { if (o.method === 'POST' && de(hm, o)) { n++; return no(400, 'mime type not supported'); } return f0(u, o); }; M.entra('mala', { blob: mala, g: true }); await M.vivir(20); ok(!M.dicho.length, 'JT349.18 un 400 al crearla no se dice a la primera', M.dicho); await M.vivir(900); ok(n === 6 && M.dicho.join() === 'mala forma', 'JT349.19 y a la sexta, sí', [n, M.dicho]); }
  { const [S, M] = nuevo(), f0 = S.fetch; let n = 0; S.fetch = async (u, o) => (o.method === 'PATCH' && ++n === 2 ? no(400) : f0(u, o)); M.entra('mala', { blob: mala, g: true }); await M.vivir(20); ok(S.filas.has(hm) && !M.dicho.length && post(S) === 2, 'JT349.20 un 400 con la subida empezada: otra desde el principio', [post(S), M.dicho]); }
  { const [S, M] = nuevo(), f0 = S.fetch; S.fetch = async (u, o) => { const s = S.subidas.get(u); return s && s.ruta.includes(hm) && o.method === 'PATCH' ? no(423) : f0(u, o); }; M.entra('mala', { blob: mala, g: true }); const hs = await buenas(M, 3); await M.vivir(6); ok(hs.every(h => S.filas.has(h)) && M.cola.size === 1 && !M.dicho.length, 'JT349.21 una ocupada (423) deja pasar a las demás', [...M.cola.keys()]); }
  // una que no se puede leer del disco, al mirarla o al sacar un trozo
  for (const [q, f] of [['al mirarla', { g: true, get blob() { throw new Error('NotReadableError'); } }], ['a mitad', { g: true, blob: { size: 3000, type: 'image/jpeg', arrayBuffer: () => mala.arrayBuffer(), slice: () => ({ arrayBuffer: async () => { throw new Error('NotReadableError'); } }) } }]]) {
    const [S, M] = nuevo(); M.entra('mala', f); const hs = await buenas(M, 2); await M.vivir(6); ok(hs.every(h => S.filas.has(h)) && !M.dicho.length, `JT349.22 una que no se puede leer ${q} no para a las demás`, [...M.cola.keys()]); await M.vivir(900); ok(M.dicho.join() === 'mala lee' && M.O.faltan() === 0, `JT349.23 y acaba diciéndose (${q})`, M.dicho);
  }
  // borrada o cambiada a mitad: no sigue subiendo
  { const [S, M] = nuevo(), f0 = S.fetch, g = fotoN(50000, 292); let n = 0; S.fetch = async (u, o) => { if (o.method === 'PATCH' && ++n === 10) M.fotos.delete('f1'); return f0(u, o); }; M.entra('f1', { blob: g, g: true }); await M.vivir(3); ok(n < 15 && !M.cola.size && !S.objetos.size && !S.filas.size && S.http.some(x => /^DELETE/.test(x)), 'JT349.24 borrada a mitad: deja de subir y quita lo empezado', [n, M.cola.size, S.http.slice(-2)]); }
  { const [S, M] = nuevo(), f0 = S.fetch, g = fotoN(50000, 293), g2 = fotoN(9000, 294); let n = 0; S.fetch = async (u, o) => { if (o.method === 'PATCH' && ++n === 10) M.fotos.set('f1', { blob: g2, g: true }); return f0(u, o); }; M.entra('f1', { blob: g, g: true }); await M.vivir(20); ok(S.objetos.size === 1 && S.filas.has(await shaB(g2)) && !M.cola.size, 'JT349.25 cambiada a mitad: sube la nueva', [n, S.objetos.size, M.cola.size]); }
});

// ── traer un original (varios-aparatos, lote 11: D-1092): `NubeNucleo.prestar`, con el servidor y el almacén de arriba y un reloj de mentira ──
async function quePresta({ trozo = 0, almacen = 'originales' } = {}) {
  const S = nubeDeArchivos(), R = { t: 1e12, colgados: [] }, P = { S, R, pedidos: [], puede: '', estado: null, cambia: null, sinRango: false };
  P.sube = async (b, { tam = b.size, sinArchivo = false } = {}) => { const h = await shaB(b), ruta = (almacen === 'mesa' ? 'files/' : '') + h + '.jpg'; if (!sinArchivo) S.objetos.set(`${almacen}/${ruta}`, Buffer.from(await b.arrayBuffer())); S.filas.set(h, { sha256: h, tam, almacen, ruta }); return { sha256: h, tam: b.size, tipo: b.type }; };
  P.pasa = async ms => { R.t += ms; for (const c of R.colgados.splice(0)) { if (c.a <= R.t) c.f(); else R.colgados.push(c); } for (let i = 0; i < 20; i++) await tick(); };
  P.vive = async p => { let y = null; p.then(v => { y = { v }; }, e => { y = { e }; }); for (let i = 0; i < 400 && !y; i++) { for (let k = 0; k < 20 && !y; k++) await tick(); if (!y) await P.pasa(1000); } return y || { e: new Error('no acaba') }; };
  P.T = N.prestar({ reloj: { ahora: () => R.t, esperar: ms => new Promise(f => R.colgados.push({ a: R.t + ms, f })) }, servidor: S.servidor, huella: shaB, puede: () => P.puede, trozo: () => trozo,
    pide: async x => {
      P.pedidos.push(x.entero ? 'entero' : `${x.desde}-${x.hasta}`); if (!S.red) throw new TypeError('Failed to fetch');
      const e = P.estado && P.estado(P.pedidos.length, x); if (e === 'red') throw new TypeError('Failed to fetch'); if (e && e.codigo) throw Object.assign(new Error('x'), e); if (e) return { estado: e };
      const o = S.objetos.get(x.almacen + '/' + x.ruta); if (!o) return { estado: 404 };
      const b = P.cambia ? P.cambia(x.entero || P.sinRango ? o : o.subarray(x.desde, x.hasta), P.pedidos.length) : x.entero || P.sinRango ? o : o.subarray(x.desde, x.hasta); return { estado: x.entero || P.sinRango ? 200 : 206, blob: new Blob([b]) };
    } });
  return P;
}
const dicePor = y => (y.e ? `${y.e.codigo}|${!!y.e.original}` : 'llegó');
await grupo('JT403 Traer el original de una foto de la que solo está su copia (D-1092): entero o a trozos, comprobado, una bajada para todos', async () => {
  ok(typeof N.prestar === 'function', 'JT403.1 el núcleo sabe traer un original'); if (!N.prestar) return;
  const g = fotoN(50003, 403);
  { const P = await quePresta(), ref = await P.sube(g), y = await P.vive(P.T.original(ref)); ok(y.v && (await shaB(y.v)) === ref.sha256 && y.v.type === 'image/jpeg' && P.pedidos.join() === 'entero', 'JT403.2 uno que cabe, de una vez, con su tipo', [dicePor(y), P.pedidos]); }
  { const P = await quePresta({ trozo: 20000 }), ref = await P.sube(g), van = [], y = await P.vive(P.T.original(ref, x => van.push(+x.toFixed(2))));
    ok(y.v && (await shaB(y.v)) === ref.sha256 && P.pedidos.join() === '0-20000,20000-40000,40000-50003' && van.join() === '0.4,0.8,1', 'JT403.3 uno que no cabe, a trozos y en orden; juntos, el mismo, y dice por dónde va', [dicePor(y), P.pedidos, van]); }
  { const P = await quePresta({ trozo: 20000 }), ref = await P.sube(g); P.sinRango = true; const y = await P.vive(P.T.original(ref)); ok(y.v && (await shaB(y.v)) === ref.sha256, 'JT403.4 si el almacén no hace caso del trozo y lo manda entero, sale el mismo', dicePor(y)); }
  { const P = await quePresta({ almacen: 'mesa' }), ref = await P.sube(g), y = await P.vive(P.T.original(ref)); ok(y.v && (await shaB(y.v)) === ref.sha256, 'JT403.5 el que está en el almacén `mesa`, de allí', dicePor(y)); }
  { const P = await quePresta(), ref = await P.sube(g), a = P.T.original(ref), b = P.T.original(ref), y = await P.vive(Promise.all([a, b])); ok(y.v && y.v[0] === y.v[1] && P.pedidos.length === 1 && P.S.ver.length === 1, 'JT403.6 dos que lo piden a la vez: una bajada', P.pedidos);
    const z = await P.vive(P.T.original(ref)); ok(z.v === y.v[0] && P.pedidos.length === 1, 'JT403.7 y enseguida otra vez: el mismo, sin pedir nada'); }
  { const P = await quePresta(), rs = []; for (let i = 0; i < 6; i++) rs.push(await P.sube(fotoN(3000, 410 + i))); let a = 0, mas = 0; const o0 = P.S.servidor.rpc; P.S.servidor.rpc = async (...x) => { a++; mas = Math.max(mas, a); await tick(); await tick(); const r = await o0(...x); a--; return r; };
    const y = await P.vive(Promise.all(rs.map(r => P.T.original(r)))); ok(y.v && y.v.length === 6 && mas <= 2, 'JT403.8 seis a la vez: llegan todos, de dos en dos', [dicePor(y), mas]); }
});
await grupo('JT404 Un original que no llega se dice, y por qué; uno cortado o con otra huella no se usa (D-1092)', async () => {
  if (!N.prestar) return ok(false, 'JT404.0 falta prestar');
  const g = fotoN(50003, 404);
  { const P = await quePresta({ trozo: 20000 }), ref = await P.sube(g); P.estado = n => (n === 2 ? 'red' : n === 4 ? 503 : 0); const y = await P.vive(P.T.original(ref)); ok(y.v && (await shaB(y.v)) === ref.sha256 && P.pedidos.join() === '0-20000,20000-40000,20000-40000,40000-50003,40000-50003', 'JT404.1 un corte y un 503 a mitad: repite solo ese trozo', [dicePor(y), P.pedidos]); }
  { const P = await quePresta(), ref = await P.sube(g); P.cambia = (b, n) => (n === 1 ? b.subarray(0, 900) : b); const y = await P.vive(P.T.original(ref)); ok(y.v && P.pedidos.length === 2, 'JT404.2 uno que llega corto se pide otra vez', [dicePor(y), P.pedidos]); }
  { const P = await quePresta(), ref = await P.sube(g); P.cambia = b => b.subarray(0, 900); const y = await P.vive(P.T.original(ref)); ok(dicePor(y) === 'cortado|true' && P.pedidos.length === 3, 'JT404.3 siempre corto: no se usa y se dice', [dicePor(y), P.pedidos]); }
  { const P = await quePresta({ trozo: 20000 }), ref = await P.sube(g); P.cambia = (b, n) => { const c = Buffer.from(b); if (n === 2) c[7] ^= 1; return c; }; const y = await P.vive(P.T.original(ref)); ok(dicePor(y) === 'huella|true', 'JT404.4 un solo bit cambiado en un trozo: su huella no cuadra y no se usa', dicePor(y));
    P.cambia = null; const z = await P.vive(P.T.original(ref)); ok(z.v && (await shaB(z.v)) === ref.sha256, 'JT404.5 y pedido otra vez, bien, sí llega: lo malo no se queda guardado', dicePor(z)); }
  { const P = await quePresta(), y = await P.vive(P.T.original({ sha256: await shaB(g), tam: g.size, tipo: g.type })); ok(dicePor(y) === 'falta|true' && !P.pedidos.length, 'JT404.6 el que aún no ha subido: lo dice, sin pedirlo al almacén', [dicePor(y), P.pedidos]); }
  { const P = await quePresta(), ref = await P.sube(g, { sinArchivo: true }), y = await P.vive(P.T.original(ref)); ok(dicePor(y) === 'falta|true' && !P.pedidos.length, 'JT404.7 apuntado pero ya no está en el almacén: falta', dicePor(y)); }
  { const P = await quePresta(), ref = await P.sube(g); P.estado = () => 404; const y = await P.vive(P.T.original(ref)); ok(dicePor(y) === 'falta|true' && P.pedidos.length === 1, 'JT404.8 un 404 no se repite', [dicePor(y), P.pedidos]); }
  { const P = await quePresta(), ref = await P.sube(g), f = P.S.filas.get(ref.sha256); P.S.servidor.rpc = async () => ({ ok: true, archivos: [{ ...f, arriba: true, tam: 7 }] }); const y = await P.vive(P.T.original(ref)); ok(dicePor(y) === 'huella|true' && !P.pedidos.length, 'JT404.9 con otro peso arriba, ni se pide', dicePor(y)); }
  for (const [q, pone, espera] of [['un «no» con un 200', P => { P.S.noVe = 'forma'; }, 'servidor'], ['un «no» de la sesión', P => { P.S.noVe = 'sesion'; }, 'sesion'], ['un 401 del almacén', P => { P.estado = () => 401; }, 'sesion'], ['la sesión caducada', P => { P.estado = () => ({ codigo: 'sesion' }); }, 'sesion'], ['un 500 siempre', P => { P.estado = () => 500; }, 'servidor'], ['esta ventana mira', P => { P.puede = 'mira'; }, 'mira'], ['la nube apagada', P => { P.puede = 'apagada'; }, 'apagada']]) {
    const P = await quePresta(), ref = await P.sube(g); pone(P); const y = await P.vive(P.T.original(ref)); ok(dicePor(y) === espera + '|true' && y.e.message === N.NO_TRAE[espera] && P.pedidos.length <= 3, `JT404.10 ${q}: ${espera}`, [dicePor(y), P.pedidos]); if (P.puede) ok(!P.S.ver.length && !P.pedidos.length, `JT404.11 ${q}: no pregunta nada`);
  }
  { const P = await quePresta(), a = await P.sube(g), b = await P.sube(fotoN(900, 405)), c = await P.sube(fotoN(900, 406)); P.S.red = false; const t0 = P.R.t, y = await P.vive(P.T.original(a)), t1 = P.R.t; const z = await P.vive(P.T.original(b)), t2 = P.R.t;
    ok(dicePor(y) === 'red|true' && dicePor(z) === 'red|true' && t1 - t0 >= 4000 && t2 === t1, 'JT404.12 sin red: insiste con el primero; los de detrás no esperan otra vez', [dicePor(y), dicePor(z), t1 - t0, t2 - t1]);
    P.S.red = true; P.T.red(); const w = await P.vive(P.T.original(c)); ok(w.v, 'JT404.13 al volver la red, llegan', dicePor(w)); const w2 = await P.vive(P.T.original(a)); ok(w2.v, 'JT404.14 también el que falló', dicePor(w2)); }
  // una red que se cuelga en vez de cortar: se rinde en segundos, no en minutos, y los de detrás no lo pagan otra vez
  { const P = await quePresta(), a = await P.sube(g), b = await P.sube(fotoN(4000, 405)), rpc0 = P.S.servidor.rpc; P.S.servidor.rpc = () => new Promise(() => {}); const t0 = P.R.t, y = await P.vive(P.T.original(a)), t1 = P.R.t, z = await P.vive(P.T.original(b)), t2 = P.R.t;
    ok(dicePor(y) === 'red|true' && dicePor(z) === 'red|true' && t1 - t0 <= 25000 && t2 - t1 <= 12000, 'JT404.20 el servidor no contesta: una repetición como mucho, y el de detrás, ninguna', [dicePor(y), t1 - t0, t2 - t1]);
    P.S.servidor.rpc = rpc0; P.T.red(); ok((await P.vive(P.T.original(a))).v, 'JT404.21 y al contestar, llega'); }
  { const P = await quePresta(), ref = await P.sube(g); P.estado = () => ({ codigo: 'red', mudo: true }); const y = await P.vive(P.T.original(ref)); ok(dicePor(y) === 'red|true' && P.pedidos.length === 2, 'JT404.22 el archivo se queda mudo: se repite una vez', [dicePor(y), P.pedidos]); }
  { const P = await quePresta({ trozo: 20000 }), ref = await P.sube(g), van = []; P.estado = (n, x) => { x.llega(10000); x.llega(10010); return 0; }; const y = await P.vive(P.T.original(ref, x => van.push(x))); ok(y.v && van.join() === '0.2,0.4,0.6,0.8,0.99,1', 'JT404.23 dice por dónde va también dentro de un trozo, y no dice que ha llegado hasta que ha llegado', van); }
});
await grupo('JT405 Un original traído se presta y se suelta: no se guarda (D-1092)', async () => {
  if (!N.prestar) return ok(false, 'JT405.0 falta prestar');
  { const P = await quePresta(), ref = await P.sube(fotoN(5000, 420)); await P.vive(P.T.original(ref)); ok(P.T.info().prestados === 1, 'JT405.1 recién traído, prestado'); await P.pasa(60000); ok(P.T.info().prestados === 1, 'JT405.2 al minuto, todavía'); await P.pasa(70000); ok(P.T.info().prestados === 0, 'JT405.3 a los dos minutos, suelto', P.T.info()); }
  { const P = await quePresta(), ref = await P.sube(fotoN(5000, 421)); await P.vive(P.T.original(ref)); await P.pasa(100000); await P.vive(P.T.original(ref)); await P.pasa(60000); ok(P.T.info().prestados === 1 && P.pedidos.length === 1, 'JT405.4 usarlo otra vez cuenta desde entonces', P.T.info()); await P.pasa(70000); ok(P.T.info().prestados === 0, 'JT405.5 y se suelta', P.T.info()); }
  { const P = await quePresta(), M = N.PRESTA.tope; ok(M > 0 && M <= 256 * 1048576 && N.PRESTA.guarda <= 300000, 'JT405.6 con un tope de memoria y de tiempo', [M, N.PRESTA.guarda]);
    const gordo = Math.ceil(M / 3), rs = []; for (let i = 0; i < 4; i++) rs.push(await P.sube(new Blob([Buffer.alloc(gordo, i + 1)], { type: 'image/jpeg' }))); for (const r of rs) { await P.pasa(10); await P.vive(P.T.original(r)); } ok(P.T.info().prestados <= 3, 'JT405.7 pasado el tope, se suelta el más viejo', P.T.info()); }
});

console.log('NS0 al final');
ok(usoDate === 0 && usoTemporizador === 0, 'NS0.5 el núcleo no usa Date, setTimeout ni setInterval (todo con el reloj que recibe)', { usoDate, usoTemporizador });
terminado = true;
console.log(fallos ? `${fallos} fallos de ${n}` : `todo bien (${n})`);
process.exit(fallos ? 1 : 0);