#!/usr/bin/env node
// Prueba del servidor de la Mesa (traspaso C, lote 2: servidor/mesa.sql; lecciones 89, 94, 120, 121, 136). Node 18+, sin
// dependencias. Solo contra el proyecto de PRUEBAS (se niega a correr contra el real, y también si la Mesa de pruebas la tiene
// un dispositivo que no es de prueba con un latido de hace menos de 2 minutos), con usuarios inventados: un Kevin (dueño), una
// clienta del portal y alguien con sesión que no es miembro de nada. Comprueba que `pedir` de tools/web.mjs tapa (sin red), el
// turno en dos fases (pedir, latido, soltar, reclamar y forzar, también a la vez), versiones y choques, la versión mínima, los
// topes, el borrado blando, el historial y su poda, las páginas y la época, el orden con lotes a la vez, el registro de
// actividad, que aplicar mesa.sql y esquema.sql otra vez no pierde nada (y que uno más viejo no entra), el catálogo, y que
// nadie más que Kevin usa las funciones, el esquema `mesa` ni los almacenes `mesa` y `originales` (AO1 a AO22, D-1032 a D-1036), y que la cola de la Mesa sube un original de verdad (JT361, D-1064). Al final, también si algo falla o con Ctrl-C,
// borra sus filas, archivos, usuarios y su fila de dueño, y deja el turno (sin bajar nunca su número), la mínima y la época
// como estaban.
//   node tests/mesa-servidor.mjs [--sin-red]
// Con `--sin-red`, solo la JP1 (qué políticas del almacén se admiten, con listas inventadas) y la PU1 (las funciones del archivo entran
// por una sola puerta, D-1042): sin claves y sin salir a la red.
// Necesita en .env: SUPABASE_ACCESS_TOKEN, SUPABASE_PRUEBAS_REF, SUPABASE_PRUEBAS_PUBLICA y SUPABASE_PRUEBAS_SECRETA, y el
// esquema del portal aplicado (`node tools/web.mjs esquema pruebas`). Aplica él mismo `node tools/web.mjs mesa pruebas`.
// Un rechazo de una función `mesa_*` llega con HTTP 200 y `{ok: false, error: {codigo, http, mensaje}}` (así su fila de
// actividad no se deshace); solo la clave pública sin sesión recibe un error HTTP (401), sin fila.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { proyecto, rest, cab, pedir, gestion, tapar, clave, usuarioPorCorreo, Fallo } from '../tools/web.mjs';
import { conCodigo, verificar } from './codigo-app.mjs';   // Kevin entra con el código de su app (D-262)
import { oyente } from './oyente.mjs';   // el que oye el timbre (D-1052 a D-1054)

const ARGS = process.argv.slice(2);
if (ARGS.some(a => !['pruebas', '--sin-red'].includes(a))) { console.error('esta prueba solo corre contra el proyecto de pruebas (o --sin-red)'); process.exit(1); }

let fallos = 0, n = 0;
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra ? ' · ' + tapar(extra).slice(0, 240) : '')); } };

// ---- Mesa y Finanzas · lote M1 ----
// Las políticas del almacén (`pg_policies` del esquema `storage`): qué sobra y qué falta; vacío, todo en orden. Solo las del
// portal (`archivos_`), la Mesa (`mesa_`), los vídeos (`videos_`, D-595) y Finanzas y Personal (`finanzas_`, otra app en el mismo
// proyecto, D-728): una con otro nombre no debería estar. En `mesa` y en `originales` (D-1032) nadie cambia ni borra, y las restrictivas
// tienen que seguir las tres.
const RESTRICTIVAS = ['mesa_solo_dueno', 'videos_solo_dueno', 'mesa_originales_solo_dueno'];
const DE_LA_MESA = ['mesa_ver', 'mesa_subir', 'mesa_solo_dueno', 'mesa_originales_ver', 'mesa_originales_subir', 'mesa_originales_solo_dueno'];
function politicasMal(pols) {
  const mal = pols.filter(y => !/^(archivos|mesa|videos|finanzas)_/.test(y.policyname) || (/^mesa_/.test(y.policyname) && !DE_LA_MESA.includes(y.policyname))).map(y => 'sobra ' + y.policyname);
  for (const x of RESTRICTIVAS)
    if (!pols.some(y => y.policyname === x && y.permissive === 'RESTRICTIVE')) mal.push(`falta ${x} (restrictiva)`);
  return mal;
}
// JP1, sin red: la misma función con listas inventadas.
function jp1() {
  console.log('JP1 · Las políticas del almacén, sin red (D-728)');
  const pol = (policyname, permissive = 'PERMISSIVE') => ({ policyname, permissive });
  const hoy = [...['archivos_ver', 'archivos_kevin_subir', 'archivos_kevin_cambiar', 'archivos_kevin_borrar', 'mesa_ver', 'mesa_subir', 'videos_ver', 'videos_subir', 'mesa_originales_ver', 'mesa_originales_subir'].map(x => pol(x)),
    ...RESTRICTIVAS.map(x => pol(x, 'RESTRICTIVE'))];
  const da = (txt, lista, espera = '') => { const r = politicasMal(lista).join(' · '); ok(r === espera, `JP1 ${txt}` + (r === espera ? '' : ` (dice «${r}»)`)); };
  da('las de hoy, en orden', hoy);
  da('con las de Finanzas (finanzas_ver, finanzas_subir y su restrictiva), en orden', [...hoy, pol('finanzas_ver'), pol('finanzas_subir'), pol('finanzas_solo_dueno', 'RESTRICTIVE')]);
  for (const x of ['otra_ver', 'finanzas', 'finanzasver', 'mis_finanzas_ver', 'Finanzas_ver', ' finanzas_ver', 'Enable read access for all users']) da(`«${x}» sobra`, [...hoy, pol(x)], 'sobra ' + x);
  for (const x of ['mesa_borrar', 'mesa_originales_borrar', 'mesa_originales_cambiar', 'mesa_otra']) da(`${x} sobra`, [...hoy, pol(x)], 'sobra ' + x);
  for (const x of RESTRICTIVAS) {
    da(`sin ${x}, falta`, hoy.filter(y => y.policyname !== x), `falta ${x} (restrictiva)`);
    da(`${x} que ya no restringe, falta`, hoy.map(y => y.policyname === x ? pol(x) : y), `falta ${x} (restrictiva)`);
  }
  da('la de `mesa` no vale por la de `originales`', hoy.filter(y => y.policyname !== 'mesa_originales_solo_dueno'), 'falta mesa_originales_solo_dueno (restrictiva)');
  da('la restrictiva de Finanzas no vale por la de la Mesa', [...hoy.filter(y => y.policyname !== 'mesa_solo_dueno'), pol('finanzas_solo_dueno', 'RESTRICTIVE')], 'falta mesa_solo_dueno (restrictiva)');
}
jp1();
// ---- varios-aparatos · lote 6 · una sola puerta (esquema 15, D-1042) ----
// Las funciones que se pueden llamar con una sesión entran por `mesa.puerta`, lo primero de todo, y nada más decide quién es Kevin.
// Las de las tareas (las llama una función del servidor con su llave, sin sesión) no pasan por ella. Fuera de aquí deciden solas
// las políticas del almacén y `mesa_yo` (esquema.sql).
const DE_LAS_TAREAS = ['mesa_avisos_tic', 'mesa_avisos_hecho', 'mesa_zernio_guardar', 'mesa_guardia_pasada', 'mesa_guardia_correos_hecho', 'mesa_videos_pendientes', 'mesa_videos_hecho'];
const DE_KEVIN = ['mesa_turno_pedir', 'mesa_turno_no_pedir', 'mesa_turno_ver', 'mesa_turno_latido', 'mesa_turno_reclamar', 'mesa_turno_soltar', 'mesa_escribir', 'mesa_bajar', 'mesa_actividad', 'mesa_visto', 'mesa_aparato',
  'mesa_avisos_aparato', 'mesa_avisos_poner', 'mesa_avisos_clave', 'mesa_avisos_probar', 'mesa_zernio_eventos', 'mesa_buzon_dejar', 'mesa_buzon_ver', 'mesa_buzon_tomar', 'mesa_buzon_hecho', 'mesa_archivos_apuntar', 'mesa_archivos_ver'];
const SIN_APARATO = ['mesa_bajar', 'mesa_actividad', 'mesa_buzon_dejar', 'mesa_buzon_ver', 'mesa_archivos_apuntar', 'mesa_archivos_ver'];   // no dicen desde qué aparato: la puerta lo admite
const sinComentarios = c => c.replace(/--[^\n]*/g, '');
// `cuerpos`: [nombre («mesa.x» o «public.mesa_x»), cuerpo]; devuelve lo que está mal. Vale para el archivo y para lo que tiene puesto la base.
function puertaMal(cuerpos) {
  const mal = [], mira = /\b(dueno_cuenta|es_dueno|sesion_viva)\s*\(/;
  for (const [nombre, entero] of cuerpos) {
    const f = nombre.replace(/^public\./, ''), c = sinComentarios(entero);
    if (nombre === 'mesa.puerta' || nombre === 'public.mesa_yo') continue;
    if (nombre === 'mesa.sin_codigo') { if (/\b(dueno_cuenta|es_dueno)\s*\(/.test(c)) mal.push('mesa.sin_codigo decide por su cuenta'); continue; }   // solo elige cuál de los dos rechazos
    if (mira.test(c)) mal.push(`${nombre} decide por su cuenta`);
    if (!/^public\.mesa_/.test(nombre)) continue;
    const k = c.search(/^begin\b/m), antes = k < 0 ? c : c.slice(0, k);   // el primer `begin`: uno de dentro no vale
    const entra = k < 0 ? null : /^begin\s+v_err := mesa\.puerta\(('?)(\w+)\1, (\w+)\);\s+if v_err is not null then return v_err; end if;/.exec(c.slice(k));
    if (DE_LAS_TAREAS.includes(f)) { if (/mesa\.puerta/.test(c)) mal.push(`${f} es de las tareas y pasa por la puerta`); continue; }
    if (/\bduenos\b/.test(c)) mal.push(`${f} mira por su cuenta quién es dueño`);   // dos de las tareas sí la leen: de qué cuenta son las entradas que avisan
    if (!entra) { mal.push(`${f} no entra por la puerta`); continue; }
    // y lo que se declara tampoco hace nada antes: ni leer ni llamar a nada de la Mesa (`mesa.app_ok` solo mira la forma de un texto)
    if (/\b(select|insert|update|delete|perform|execute)\b/i.test(antes) || /\b(mesa|public|auth)\.(?!app_ok\()\w+\s*\(/.test(antes)) mal.push(`${f} hace algo antes de la puerta`);
    if (entra[1] ? entra[2] !== f : entra[2] !== 'v_fn' || !c.includes(`v_fn constant text := '${f}'`)) mal.push(`${f} entra con otro nombre`);
    if (entra[3] !== (SIN_APARATO.includes(f) ? 'null' : 'v_yo')) mal.push(`${f} no dice bien su aparato`);
  }
  return mal;
}
function delArchivo(texto) {   // las funciones de un .sql: [nombre, cuerpo]
  const out = []; for (const m of texto.matchAll(/create or replace function ((?:mesa|public)\.\w+)\([\s\S]*?\bas \$\$([\s\S]*?)\$\$;/g)) out.push([m[1], m[2]]);
  return out;
}
// Las funciones internas (`mesa.…`) que el archivo no cierra a todos. `create or replace` conserva los permisos de la que ya había: en una
// base donde es nueva nace abierta, y lo puesto en pruebas no lo enseñaría.
function sinCerrar(texto) {
  const cierres = [...sinComentarios(texto).matchAll(/revoke (?:all|execute) on function ([\s\S]*?) from ([^;]*);/g)].filter(m => ['public', 'anon', 'authenticated', 'service_role'].every(q => new RegExp(`\\b${q}\\b`).test(m[2]))).map(m => m[1]).join(' ');
  return delArchivo(texto).map(x => x[0]).filter(f => /^mesa\./.test(f) && !new RegExp(`\\b${f.replace('.', '\\.')}\\(`).test(cierres));
}
function pu1() {
  console.log('PU1 · Una sola puerta, sin red (D-1042)');
  const texto = readFileSync(new URL('../servidor/mesa.sql', import.meta.url), 'utf8'), hoy = delArchivo(texto), nombres = hoy.map(x => x[0]);
  ok(hoy.length === (texto.match(/create or replace function/g) || []).length, 'PU1 se leen todas las funciones del archivo', `${hoy.length}`);
  ok([...DE_KEVIN, ...DE_LAS_TAREAS].every(f => nombres.includes('public.' + f)) && nombres.filter(x => /^public\./.test(x)).length === 29, 'PU1 las 22 de Kevin y las 7 de las tareas, y ninguna más', nombres.filter(x => /^public\./.test(x) && ![...DE_KEVIN, ...DE_LAS_TAREAS].includes(x.slice(7))).join(', '));
  const m0 = puertaMal(hoy); ok(!m0.length, 'PU1 las 22 entran por la puerta, lo primero, con su nombre y su aparato; las 7, no; y nadie más decide', m0.join(' · '));
  const suelto = sinComentarios(texto).split('\n').filter(l => /\b(dueno_cuenta|es_dueno)\s*\(/.test(l) && !/to_regprocedure/.test(l)), enPoliticas = suelto.filter(l => /bucket_id/.test(l)), enTimbre = suelto.filter(l => /realtime\.topic\(\)/.test(l));
  ok(enPoliticas.length === 8 && enTimbre.length === 2 && suelto.length === 12, 'PU1 fuera de la puerta solo lo miran las políticas de los dos almacenes y dos de las del timbre', `${enPoliticas.length} y ${enTimbre.length} de ${suelto.length}`);
  const ab = sinCerrar(texto); ok(!ab.length, 'PU1 todas las funciones internas se cierran a todos en el archivo, también donde son nuevas', ab.join(', '));
  ok(sinCerrar(texto.replace(' mesa.puerta(text, text),', '')).join() === 'mesa.puerta', 'PU1 caza la puerta abierta');
  // y la regla caza lo que tiene que cazar
  const con = (f, cambia) => puertaMal(hoy.map(([a, c]) => [a, a === f ? cambia(c) : c])), linea = /  v_err := mesa\.puerta\([^\n]*\n  if v_err is not null then return v_err; end if;\n/;
  const caza = (txt, r, espera) => ok(r.length === 1 && r[0] === espera, `PU1 caza ${txt}`, r.join(' · ') || 'nada');
  caza('una sin puerta', con('public.mesa_escribir', c => c.replace(linea, '')), 'mesa_escribir no entra por la puerta');
  caza('una que mira la puerta y no hace caso', con('public.mesa_bajar', c => c.replace('if v_err is not null then return v_err; end if;', '')), 'mesa_bajar no entra por la puerta');
  caza('una que hace algo antes', con('public.mesa_visto', c => c.replace(/^begin\n/m, 'begin\n  perform 1;\n')), 'mesa_visto no entra por la puerta');
  caza('una que lee algo en lo que declara', con('public.mesa_bajar', c => c.replace('  v_cont bigint;\n', '  v_cont bigint := (select count(*) from mesa.registros);\n')), 'mesa_bajar hace algo antes de la puerta');
  caza('una que llama a otra en lo que declara', con('public.mesa_escribir', c => c.replace('  v_err jsonb;\n', "  v_err jsonb;\n  v_otra jsonb := mesa.rechazar('x', null, '{}');\n")), 'mesa_escribir hace algo antes de la puerta');
  caza('una con la puerta en un bloque de dentro', con('public.mesa_bajar', c => c.replace(/^begin\n/m, 'begin\n  delete from mesa.historial;\nbegin\n')), 'mesa_bajar no entra por la puerta');
  caza('una que mira la tabla de dueños', con('public.mesa_escribir', c => c.replace(/\nend $/, '\n  if exists (select 1 from public.duenos d where d.user_id = auth.uid()) then null; end if;\nend ')), 'mesa_escribir mira por su cuenta quién es dueño');
  caza('una con la puerta en un comentario', con('public.mesa_visto', c => c.replace('  v_err := mesa.puerta(', '  -- v_err := mesa.puerta(')), 'mesa_visto no entra por la puerta');
  caza('una con el nombre de otra', con('public.mesa_turno_ver', c => c.replace("puerta('mesa_turno_ver'", "puerta('mesa_bajar'")), 'mesa_turno_ver entra con otro nombre');
  caza('una con v_fn de otra', con('public.mesa_buzon_ver', c => c.replace("'mesa_buzon_ver'", "'mesa_buzon_dejar'")), 'mesa_buzon_ver entra con otro nombre');
  caza('una que calla su aparato', con('public.mesa_turno_ver', c => c.replace("puerta('mesa_turno_ver', v_yo)", "puerta('mesa_turno_ver', null)")), 'mesa_turno_ver no dice bien su aparato');
  caza('una que vuelve a decidir', con('public.mesa_escribir', c => c.replace(/\nend $/, '\n  if public.es_dueno() then null; end if;\nend ')), 'public.mesa_escribir decide por su cuenta');
  caza('una interna que decide', con('mesa.validar', c => c.replace(/^begin\n/m, 'begin\n  if public.dueno_cuenta() then return null; end if;\n')), 'mesa.validar decide por su cuenta');
  caza('una de las tareas que pasa por la puerta', con('public.mesa_videos_hecho', c => c.replace(/^begin\n/m, "begin\n  v_err := mesa.puerta('mesa_videos_hecho', null);\n")), 'mesa_videos_hecho es de las tareas y pasa por la puerta');
  caza('una nueva que se olvida', puertaMal([...hoy, ['public.mesa_nueva', 'begin\n  return null;\nend ']]), 'mesa_nueva no entra por la puerta');
}
pu1();
// ---- fin del lote 6 (sin red) ----
// ---- varios-aparatos · lote 7 · el que oye el timbre, sin red (D-1054) ----
async function ti1() {
  console.log('TI1 · El que oye el timbre, sin red: con una conexión inventada y los tiempos cortos');
  const pausa = ms => new Promise(f => setTimeout(f, ms));
  const hasta = async (f, ms = 3000) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await pausa(5); return !!f(); };
  const todas = [], TEMA = 'realtime:mesa', SI = { status: 'ok', response: {} }, NO = r => ({ status: 'error', response: { reason: r } });
  let responde = () => SI, late = true, elPase = 'pase-secreto';
  class Falsa {
    constructor(dir) { this.dir = dir; this.dijo = []; todas.push(this); setTimeout(() => this.onopen && this.onopen(), 1); }
    send(t) { const m = JSON.parse(t); this.dijo.push(m);
      if (m.event === 'phx_join') setTimeout(() => { const p = responde(); if (p) this.da({ topic: TEMA, event: 'phx_reply', ref: m.ref, payload: p }); }, 1);
      if (m.event === 'heartbeat' && late) setTimeout(() => this.da({ topic: 'phoenix', event: 'phx_reply', ref: m.ref, payload: SI }), 1); }
    close() { this.cerrada = true; }
    da(m) { this.onmessage && this.onmessage({ data: typeof m === 'string' ? m : JSON.stringify(m) }); }
    suena(orden, event = 'cambio', topic = TEMA) { this.da({ topic, event: 'broadcast', payload: { type: 'broadcast', event, payload: { id: 'x', orden } } }); }
  }
  const abre = (mas = {}) => { const a = { oyo: [], entro: 0, pasos: [] }; todas.length = 0;
    a.o = oyente({ url: 'https://prueba.invalid', publica: 'sb_publishable_x', pase: async () => elPase, oye: n => a.oyo.push(n), entra: () => a.entro++, estado: e => a.pasos.push(e), WS: Falsa, tiempos: { latido: 40, responde: 120, primera: 20, maxima: 900, asentada: 100000 }, ...mas }); return a; };
  const ult = () => todas[todas.length - 1], fuera = a => a.pasos.filter(x => x.que === 'fuera');

  let a = abre(); await hasta(() => a.entro === 1);
  const j = ult().dijo[0]; ok(a.entro === 1 && j.topic === TEMA && j.event === 'phx_join' && j.payload.config.private === true && j.payload.access_token === 'pase-secreto', 'TI1 entra en el canal privado con su pase', JSON.stringify(j));
  ok(/^wss:\/\/prueba\.invalid\/realtime\/v1\/websocket\?/.test(ult().dir) && !ult().dir.includes('pase-secreto'), 'TI1 el pase no va en la dirección', ult().dir);
  ult().suena(12); ult().suena(13); ult().suena(14, 'otro'); ult().suena(15, 'cambio', 'realtime:otro'); for (const x of [null, '16', 1.5, 0, -3, undefined]) ult().suena(x); ult().da('esto no es json'); ult().da({ topic: TEMA, event: 'broadcast' });
  ok(JSON.stringify(a.oyo) === '[12,13]', 'TI1 oye cada número y nada más: ni otro suceso, ni otro canal, ni algo que no es un número', JSON.stringify(a.oyo));
  await hasta(() => ult().dijo.filter(m => m.event === 'heartbeat').length >= 2); ok(a.entro === 1 && ult().dijo.filter(m => m.event === 'heartbeat').length >= 2, 'TI1 late mientras está dentro, y sigue');
  await pausa(200); ok(!fuera(a).length && a.entro === 1, 'TI1 y no se sale solo pasado el plazo de entrar', JSON.stringify(fuera(a)));
  elPase = 'pase-nuevo'; await a.o.renovar(); ok(ult().dijo.some(m => m.event === 'access_token' && m.payload.access_token === 'pase-nuevo'), 'TI1 `renovar` le da al canal el pase de ahora, no el de antes'); elPase = 'pase-secreto';
  const vieja = ult(); vieja.onclose(); await hasta(() => a.entro === 2); ok(a.entro === 2 && ult() !== vieja, 'TI1 si se corta, vuelve a entrar y lo dice (para bajar lo que se perdió)');
  vieja.suena(99); ult().suena(20); ok(JSON.stringify(a.oyo) === '[12,13,20]', 'TI1 lo que llegue tarde de la conexión vieja no cuenta', JSON.stringify(a.oyo));
  late = false; await hasta(() => a.entro === 3, 4000); late = true; ok(a.entro === 3 && fuera(a).some(x => /latido/.test(x.motivo)), 'TI1 si no contesta al latido, la da por muerta y vuelve a entrar', JSON.stringify(fuera(a)));
  for (const [que, m] of [['un error del canal', { topic: TEMA, event: 'system', payload: { status: 'error', message: 'Token has expired' } }], ['un canal que se cierra', { topic: TEMA, event: 'phx_close', payload: {} }], ['un canal que se cae', { topic: TEMA, event: 'phx_error', payload: {} }]]) { const e = a.entro; await hasta(() => a.pasos[a.pasos.length - 1].que === 'dentro'); ult().da(m); await hasta(() => a.entro === e + 1, 4000); ok(a.entro === e + 1, `TI1 ${que}: vuelve a entrar`); }
  const n0 = todas.length; a.o.cerrar(); ult().onclose && ult().onclose(); await pausa(150); ok(todas.length === n0 && ult().cerrada && a.pasos[a.pasos.length - 1].que === 'cerrado', 'TI1 cerrado es cerrado: no vuelve');

  let veces = 0; responde = () => (++veces === 1 ? NO('MissingPartition: Realtime was unable to find the expected messages partition') : SI);
  a = abre(); await hasta(() => a.entro === 1); ok(a.entro === 1 && fuera(a).length === 1 && fuera(a)[0].espera <= 20, 'TI1 el primero tras unos días sin nadie (`MissingPartition`): lo intenta enseguida y entra', JSON.stringify(fuera(a))); a.o.cerrar();
  for (const r of ['Unauthorized: You do not have permissions to read from this Channel topic: mesa', 'MalformedJWT: x', 'RealtimeDisabledForTenant: x']) { responde = () => NO(r); a = abre(); await hasta(() => fuera(a).length); ok(fuera(a)[0].espera >= 600 && !a.entro, `TI1 «${r.split(':')[0]}»: no insiste, espera lo máximo`, JSON.stringify(fuera(a))); a.o.cerrar(); }
  responde = () => null; a = abre({ tiempos: { latido: 40, responde: 30, primera: 10, maxima: 80, asentada: 100000 } }); await hasta(() => fuera(a).length >= 6, 4000); const es_ = fuera(a).map(x => x.espera);
  ok(es_.length >= 6 && es_[0] <= 10 && es_[1] > es_[0] && es_.slice(3).every(x => x >= 60 && x <= 80), 'TI1 si no contesta, espera cada vez más, hasta el tope', JSON.stringify(es_)); a.o.cerrar();
  responde = () => SI; a = abre({ pase: async () => null }); await hasta(() => fuera(a).length); ok(!todas.length && fuera(a)[0].motivo === 'sin sesión' && fuera(a)[0].espera >= 600, 'TI1 sin sesión ni lo intenta', JSON.stringify(fuera(a))); a.o.cerrar();
  responde = () => NO('InvalidJWTExpiration: Token has expired 300 seconds ago'); a = abre(); await hasta(() => fuera(a).length); ok(fuera(a)[0].espera <= 20, 'TI1 un pase caducado es pasajero: pide otro y entra enseguida', JSON.stringify(fuera(a))); a.o.cerrar();
  responde = () => SI; a = abre({ tiempos: { latido: 40, responde: 120, primera: 20, maxima: 900, asentada: 60 } });
  for (let i = 1; i <= 4; i++) { await hasta(() => a.entro === i); await pausa(80); ult().onclose(); } ok(fuera(a).length === 4 && fuera(a).every(x => x.espera <= 20), 'TI1 si aguantó dentro, el siguiente corte vuelve a esperar poco', JSON.stringify(fuera(a))); a.o.cerrar();
  // cerrar desde el propio aviso, y `renovar` fuera y a medio entrar
  for (const que of ['entrando', 'fuera', 'dentro']) { let pide = 0; responde = () => que === 'fuera' ? NO('Unauthorized: x') : SI; const z = { pasos: [], entro: 0 }; todas.length = 0;
    z.o = oyente({ url: 'https://prueba.invalid', publica: 'x', pase: async () => (pide++, 'p'), entra: () => z.entro++, WS: Falsa, tiempos: { latido: 40, responde: 60, primera: 10, maxima: 30, asentada: 1e5 }, estado: e => { z.pasos.push(e.que); if (e.que === que && (que !== 'entrando' || z.pasos.length > 1)) z.o.cerrar(); } });
    if (que === 'entrando') { await hasta(() => todas.length && z.pasos.includes('dentro')); ult().onclose(); } await hasta(() => z.pasos.includes('cerrado')); const p0 = pide, e0 = z.entro; await pausa(150);
    ok(z.pasos[z.pasos.length - 1] === 'cerrado' && pide === p0 && z.entro === e0 && (que !== 'dentro' || !z.entro), `TI1 cerrado desde el aviso de «${que}»: no hace nada más`, JSON.stringify([z.pasos, pide, z.entro])); }
  responde = () => NO('Unauthorized: x'); a = abre(); await hasta(() => fuera(a).length); responde = () => SI; a.o.renovar(); ok((await hasta(() => a.entro === 1, 400)), 'TI1 `renovar` mientras espera tras un «no»: entra ya, sin aguardar el minuto'); a.o.cerrar();
  responde = () => SI; a = abre(); elPase = 'pase-nuevo'; a.o.renovar(); await hasta(() => a.entro === 1); await pausa(20); ok(todas.length === 1 && ult().dijo.some(m => m.event === 'access_token' && m.payload.access_token === 'pase-nuevo'), 'TI1 `renovar` a medio entrar: se lo da nada más entrar'); elPase = 'pase-secreto'; a.o.cerrar();
  a = abre({ oye: () => { throw new Error('x'); }, entra: () => { throw new Error('x'); } }); await hasta(() => a.pasos.some(x => x.que === 'dentro')); ult().suena(1); await pausa(20); ok(!fuera(a).length, 'TI1 un fallo de quien escucha no lo tira'); a.o.cerrar();
}
await ti1();
// ---- fin del lote 7 (sin red) ----
// El almacén de pruebas da a veces un 500 suelto («InternalError», 1 de cada 30 el 01/01/2027) a lo que un momento después hace bien: eso se
// repite, tres veces como mucho, y al final se dice cuántos. Solo un 5xx del almacén; cualquier otra respuesta es la que se prueba.
const DE_RED = globalThis.fetch; let repetidos = 0;
globalThis.fetch = async (url, op = {}) => {
  for (let v = 0; ; v++) {
    const r = await DE_RED(url, op);
    if (r.status < 500 || v >= 3 || op.method === 'PATCH' || !/\.supabase\.co\/storage\/v1\//.test(String(url))) return r;
    await r.body?.cancel().catch(() => {}); repetidos++; await new Promise(f => setTimeout(f, 700 * (v + 1)));
  }
};
const final = () => { if (repetidos) console.log(`\nel almacén de pruebas dio ${repetidos} fallos suyos (5xx) y se repitió la petición`); console.log(fallos ? `\n${fallos} FALLO(S) de ${n}` : `\nTodo en orden: ${n} de ${n}`); process.exit(fallos ? 1 : 0); };
if (ARGS.includes('--sin-red')) final();
// ---- fin del lote M1 ----

const P = proyecto('pruebas');
if (!P.publica || !P.secreta) { console.error('faltan las claves pública y secreta del proyecto de pruebas en .env'); process.exit(1); }
if (clave('SUPABASE_REF') === P.ref) { console.error('el proyecto de pruebas es el real: esta prueba no corre ahí'); process.exit(1); }

const S = P.secreta;
const WEB = fileURLToPath(new URL('../tools/web.mjs', import.meta.url));
const SQLMESA = fileURLToPath(new URL('../servidor/mesa.sql', import.meta.url));
const sha = t => createHash('sha256').update(t).digest('hex');
const RUN = randomBytes(4).toString('hex');
const PRE = `prueba-${RUN}-`;                         // las claves de esta pasada (todas las de prueba empiezan por «prueba-»)
const DA = 'prueba-a-' + RUN, DB = 'prueba-b-' + RUN;  // dos ordenadores inventados
const CUANDO = '2001-01-01T03:00:00.123456+00:00';   // cuándo entró en la copia lo inventado: ninguna de verdad puede llevar esa hora, y así se limpia aunque su archivo ya no esté
const ALM = 'pruebas';                                 // un almacén inventado
const APP = '4.10';
const TOPE = { cambios: 500, valor: 2097152, lote: 4194304 };   // los de mesa_escribir
const CLI = { id: 'prueba-mesa', nombre: 'Cliente Prueba Mesa' };
const CORREO = { k: 'kevin@mesa-pruebas.test', a: 'ana@mesa-pruebas.test', n: 'nadie@mesa-pruebas.test', k2: 'kevin2@mesa-pruebas.test' };   // k2: otra cuenta de dueño, para saber quién hizo cada cambio (D-1043)
const CLAVE = 'Pr-' + randomBytes(16).toString('hex'); // solo para estos usuarios inventados; no se imprime
const JPG = Buffer.concat([Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64'), Buffer.from(RUN)]);
const RUTA = `${ALM}/${sha(JPG)}.jpg`;                 // por huella, como la Mesa
const NOHAY = `${ALM}/${sha('no-hay' + RUN)}.jpg`;     // una ruta que no existe
const SECRETO = 'secreto-' + RUN;                      // un valor de Kevin que nadie más debe ver

const es = (r, ...codigos) => codigos.includes(r.status);
const bien = r => r.ok && r.json && r.json.ok === true;
const rech = (r, codigo, http) => r.ok && r.json && r.json.ok === false && r.json.error && r.json.error.codigo === codigo && r.json.error.http === http;
const espera = ms => new Promise(f => setTimeout(f, ms));
const mediana = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const ajeno = [];   // todo lo que reciben la clienta, quien no es nadie y la clave pública, para buscar rastros de Kevin

async function sql(q) {
  const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: q } });
  if (!r.ok) throw new Fallo(`SQL de la prueba (${r.status}): ${r.text}`);
  return r.json || [];
}
const sqlIntento = async q => { const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: q } }); return { ok: r.ok, text: r.text }; };
function web(...a) {   // una orden de tools/web.mjs, siempre contra pruebas; su salida no se imprime
  try { return { ok: true, out: execFileSync(process.execPath, [WEB, a[0], 'pruebas', ...a.slice(1)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }; }
  catch (e) { return { ok: false, out: tapar(String(e.stderr || e.message)) }; }
}
async function usuario(correo) {
  const u = await usuarioPorCorreo(P, correo);
  if (u) {
    const r = await pedir(`${P.url}/auth/v1/admin/users/${u.id}`, { method: 'PUT', headers: { ...cab(S), 'Content-Type': 'application/json' }, body: { password: CLAVE } });
    if (!r.ok) throw new Fallo('no se pudo preparar ' + correo + ': ' + r.text);
    return u.id;
  }
  const r = await pedir(`${P.url}/auth/v1/admin/users`, { method: 'POST', headers: { ...cab(S), 'Content-Type': 'application/json' }, body: { email: correo, password: CLAVE, email_confirm: true } });
  if (!r.ok) throw new Fallo('no se pudo crear ' + correo + ': ' + r.text);
  return r.json.id;
}
async function entrar(correo) {
  const r = await pedir(`${P.url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { ...cab(P.publica), 'Content-Type': 'application/json' }, body: { email: correo, password: CLAVE }, dejar: ['access_token'] });
  if (!r.ok) throw new Fallo('no se pudo entrar como ' + correo + ': ' + r.text);
  return r.json.access_token;
}
async function entrarCon(correo, ua) {   // entrar con otro navegador (su cabecera User-Agent)
  const r = await pedir(`${P.url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { ...cab(P.publica), 'Content-Type': 'application/json', 'User-Agent': ua }, body: { email: correo, password: CLAVE }, dejar: ['access_token'] });
  return r;
}
const pedirCodigo = correo => pedir(`${P.url}/auth/v1/admin/generate_link`, { method: 'POST', headers: { ...cab(S), 'Content-Type': 'application/json' }, body: { type: 'magiclink', email: correo } });
const servicio = (ruta, o = {}) => rest(P, ruta, { ...o, apikey: S });
const rpcDe = (tk, guardar) => async (fn, args) => { const r = await rest(P, 'rpc/' + fn, { method: 'POST', token: tk || undefined, body: args || {} }); if (guardar) ajeno.push(r.text); return r; };
const almacen = (tk, guardar) => async (metodo, ruta, o = {}) => {
  const h = { ...cab(P.publica, tk || undefined), ...(o.h || {}) };
  if (o.tipo) h['Content-Type'] = o.tipo;
  if (o.upsert) h['x-upsert'] = 'true';
  const r = await pedir(`${P.url}/storage/v1/${ruta}`, { method: metodo, headers: h, body: o.body });
  if (guardar) ajeno.push(r.text);
  return r;
};
const contador = async () => +(await sql('select orden from mesa.turno where id'))[0].orden;
const fila = async c => (await sql(`select version, orden, valor, borrado, dispositivo, turno from mesa.registros where almacen = '${ALM}' and clave = '${PRE}${c}'`))[0] || null;
const porClave = r => Object.fromEntries(((r.json && r.json.resultados) || []).map(x => [x.clave.slice(PRE.length), x]));
const cambio = (c, base, valor) => ({ almacen: ALM, clave: PRE + c, base, valor });
let A0 = 0;   // la actividad de antes de esta pasada no cuenta
const act = cond => sql(`select id, tipo, usuario, sesion, dispositivo, detalle from mesa.actividad where id > ${A0} and ${cond} order by id`);
const ultimaAct = async cond => (await act(cond)).pop() || null;
const cuantasAct = async cond => (await act(cond)).length;

// Lo del almacén `originales` y sus tres tablas (D-1032). Sus archivos no llevan carpeta: son los que subieron los usuarios de estas pruebas.
async function limpiarOriginales() {
  await sql('drop policy if exists mesa_originales_prueba_abierta on storage.objects');   // la de AO23
  if (!(await sql(`select to_regclass('mesa.espejo') is not null as hay`))[0].hay) return;
  const mios = (await sql(`select o.name from storage.objects o join auth.users u on u.id::text = o.owner_id where o.bucket_id = 'originales' and u.email in (${Object.values(CORREO).map(c => `'${c}'`).join(', ')})`)).map(x => x.name);
  const lista = mios.length ? `(${mios.map(x => `'${x}'`).join(', ')})` : `('')`;
  await sql(`delete from mesa.espejo where copiado = '${CUANDO}' or almacen like 'prueba%' or ruta like '${ALM}/%' or (almacen = 'originales' and ruta in ${lista});
    delete from mesa.archivos a where a.ruta like '${ALM}/%' or (a.almacen = 'originales' and a.ruta in ${lista})
      or exists (select 1 from mesa.archivos_clientes c where c.sha256 = a.sha256 and c.cliente like 'prueba-%');`);
  const quita = async (b, rutas) => { const d = await pedir(`${P.url}/storage/v1/object/${b}`, { method: 'DELETE', headers: { ...cab(S), 'Content-Type': 'application/json' }, body: { prefixes: rutas } }); if (!d.ok) throw new Fallo(`no se pudieron borrar los archivos de ${b}: ${d.text}`); };
  if (mios.length) await quita('originales', mios);
  for (const { id } of await sql(`select id from storage.buckets where id like 'originales-tope-%'`)) {
    const l = (await sql(`select name from storage.objects where bucket_id = '${id}'`)).map(x => x.name);
    if (l.length) await quita(id, l);
    const d = await pedir(`${P.url}/storage/v1/bucket/${id}`, { method: 'DELETE', headers: cab(S) }); if (!d.ok) throw new Fallo(`no se pudo quitar el almacén ${id}: ${d.text}`);
  }
}
// Lo inventado de cualquier pasada (también de una que se cortó): filas, historial, actividad, ordenadores, archivos,
// clienta, usuarios y su dueño. La actividad solo se borra con la misma llave que su poda (`mesa.poda`); los archivos, con la
// clave secreta (en el almacén `mesa` no hay política de borrar).
const borrarAct = cond => sql(`select set_config('mesa.poda', '1', true); delete from mesa.actividad a where ${cond};`);
async function limpiarDatos() {
  await sql(`delete from mesa.registros where clave like 'prueba-%'; delete from mesa.historial where clave like 'prueba-%';
    delete from mesa.dispositivos where dispositivo like 'prueba-%';
    do $l$ begin if to_regclass('mesa.vistos') is not null then delete from mesa.vistos where dispositivo like 'prueba-%'; end if;
      if to_regclass('mesa.buzon') is not null then delete from mesa.buzon where id like 'prueba-%'; end if; end $l$;`);
  await borrarAct(`a.dispositivo like 'prueba-%' or a.detalle ->> 'clave' like 'prueba-%'`);
  for (;;) {
    const l = await pedir(`${P.url}/storage/v1/object/list/mesa`, { method: 'POST', headers: { ...cab(S), 'Content-Type': 'application/json' }, body: { prefix: ALM, limit: 1000, offset: 0 } });
    const rutas = ((l.ok && l.json) || []).filter(x => x && x.name && x.id).map(x => `${ALM}/${x.name}`);
    if (!rutas.length) break;
    const d = await pedir(`${P.url}/storage/v1/object/mesa`, { method: 'DELETE', headers: { ...cab(S), 'Content-Type': 'application/json' }, body: { prefixes: rutas } });
    if (!d.ok) throw new Fallo('no se pudieron borrar los archivos de prueba: ' + d.text);
  }
  await limpiarOriginales();
  await servicio(`clientes?id=eq.${CLI.id}`, { method: 'DELETE' });
  await servicio(`clientes_borrados?id=eq.${CLI.id}`, { method: 'DELETE' });   // la reserva del id inventado
  for (const c of Object.values(CORREO)) {
    const u = await usuarioPorCorreo(P, c).catch(() => null);
    if (u) {
      await borrarAct(`a.usuario = '${u.id}'`);
      await servicio(`duenos?user_id=eq.${u.id}`, { method: 'DELETE' }); await pedir(`${P.url}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: cab(S) });
    }
  }
  await borrarAct(`a.usuario is not null and not exists (select 1 from auth.users u where u.id = a.usuario)`);   // de usuarios ya borrados
  await sql(`delete from mesa.portal_aparatos a where not exists (select 1 from auth.users u where u.id = a.usuario);
    delete from mesa.portal_codigos c where not exists (select 1 from auth.users u where u.id = c.usuario);`);   // el registro del portal (D-278)
}
// El turno, la mínima y la época como estaban. El número de turno nunca baja (un dispositivo con el número viejo ya no
// escribe); el contador de orden tampoco.
let FOTO = null;
const exigir = si => sql(`update public.ajustes_entrada set exigir_codigo = ${si === true} where id and exigir_codigo <> ${si === true}`);   // el código de la app de Kevin (D-262)
async function restaurar() {
  if (!FOTO) return;
  const t = { ...FOTO.t };
  if (/^prueba-/.test(t.dispositivo || '')) Object.assign(t, { dispositivo: null, desde: null, latido: null, cola: null, cola_desde: null });
  if (/^prueba-/.test(t.pide || '')) Object.assign(t, { pide: null, pide_desde: null, pide_ultima: null });
  await sql(`update mesa.turno x set (numero, dispositivo, desde, latido, cola, cola_desde, pide, pide_desde, pide_ultima) =
    (select greatest(s.numero, x.numero), s.dispositivo, s.desde, s.latido, s.cola, s.cola_desde, s.pide, s.pide_desde, s.pide_ultima
       from jsonb_populate_record(null::mesa.turno, '${JSON.stringify(t).replace(/'/g, "''")}'::jsonb) s) where x.id`);
  if (/^[0-9]{1,4}\.[0-9]{1,4}$/.test(FOTO.v)) await sql(`update mesa.ajustes set version_minima = '${FOTO.v}' where id`);
  if (typeof FOTO.exige === 'boolean') await exigir(FOTO.exige);
  if (/^[0-9a-f-]{36}$/.test(FOTO.epoca || '')) await sql(`update mesa.ajustes set epoca = '${FOTO.epoca}' where id`);
}
let cerrando = null;
const cerrar = () => cerrando || (cerrando = (async () => {
  try { await limpiarDatos(); } catch (e) { fallos++; console.error('limpieza: ' + tapar(e.message)); }
  try { await restaurar(); } catch (e) { fallos++; console.error('restaurar el turno, la mínima y la época: ' + tapar(e.message)); }
})());
process.on('SIGINT', () => { console.log('\nCortado: limpiando el proyecto de pruebas…'); fallos++; cerrar().finally(() => process.exit(130)); });

// `pedir` de tools/web.mjs, sin red: un hijo con una clave inventada en el entorno y un `fetch` falso.
function taparSinRed() {
  const codigo = `
    import { pedir } from ${JSON.stringify(pathToFileURL(WEB).href)};
    let cuerpo = '';
    globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => cuerpo });
    const s = '4242424242', out = {};
    cuerpo = JSON.stringify({ jwt_secret: 'jwt-de-prueba', db_schema: 'public', anidado: { api_key: 'k-de-prueba', l: [{ password: 'p-de-prueba' }] }, access_token: 't-de-prueba', texto: 'la clave ' + s + ' aquí' });
    let r = await pedir('https://x.test');
    out.campos = r.json.jwt_secret === '[clave]' && r.json.anidado.api_key === '[clave]' && r.json.anidado.l[0].password === '[clave]' && r.json.access_token === '[clave]';
    out.resto = r.json.db_schema === 'public' && r.json.texto === 'la clave [clave] aquí';
    out.texto = !/de-prueba|4242424242/.test(r.text);
    r = await pedir('https://x.test', { dejar: ['access_token'] });
    out.dejar = r.json.access_token === 't-de-prueba' && r.json.jwt_secret === '[clave]';
    cuerpo = '{"n": ' + s + ', "m": 7}';   // tapar el texto lo deja sin ser JSON: antes se devolvía el JSON sin tapar
    r = await pedir('https://x.test');
    out.numero = r.json && r.json.n === '[clave]' && r.json.m === 7 && !r.text.includes(s);
    cuerpo = 'no es JSON ' + s;
    r = await pedir('https://x.test');
    out.noJson = r.json === null && !r.text.includes(s);
    console.log(JSON.stringify(out));`;
  try { return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', codigo], { encoding: 'utf8', env: { ...process.env, SMTP_CLAVE: '4242424242' }, stdio: ['ignore', 'pipe', 'pipe'] })); }
  catch (e) { return { error: tapar(String(e.stderr || e.message)).slice(0, 200) }; }
}

async function main() {
  console.log(`Servidor de la Mesa · proyecto de pruebas ${P.ref}`);
  if ((await sql(`select to_regclass('mesa.turno') is not null as hay`))[0].hay) {
    const t = (await sql(`select dispositivo, extract(epoch from now() - latido) as hace from mesa.turno where id`))[0];
    if (t && t.dispositivo && !/^prueba-/.test(t.dispositivo) && t.hace !== null && +t.hace < 120) {
      console.error('la Mesa de pruebas la está usando un dispositivo que no es de prueba (latido de hace menos de 2 minutos): no se toca');
      process.exit(1);
    }
  }

  console.log('tools/web.mjs: pedir tapa sin red');
  const tp = taparSinRed();
  ok(tp.campos, 'el valor de un campo sensible por su nombre (jwt_secret, api_key, password, access_token) sale tapado, también anidado', JSON.stringify(tp));
  ok(tp.resto && tp.texto, 'lo demás sale igual, el texto tapado y el texto de la respuesta sin nada sensible');
  ok(tp.dejar, 'solo lo que pide quien llama (`dejar`) sale tal cual');
  ok(tp.numero, 'si tapar deja el texto sin ser JSON, el JSON sale tapado igual (antes salía sin tapar)');
  ok(tp.noJson, 'y una respuesta que no es JSON, tapada');

  let w = web('mesa');
  ok(w.ok && /"ahora": \d+/.test(w.out), 'tools/web.mjs mesa pruebas aplica servidor/mesa.sql y dice su versión de esquema', w.out);
  if (!w.ok) throw new Fallo('sin mesa.sql no hay nada que probar');
  w = web('mesa'); ok(w.ok, 'y otra vez');
  FOTO = (await sql(`select to_jsonb(t) - 'orden' as t, (select version_minima from mesa.ajustes where id) as v,
    (select epoca from mesa.ajustes where id) as epoca, (select exigir_codigo from public.ajustes_entrada where id) as exige from mesa.turno t where id`))[0];
  await limpiarDatos();
  A0 = +(await sql('select coalesce(max(id), 0) as m from mesa.actividad'))[0].m;
  const uk = await usuario(CORREO.k), ua = await usuario(CORREO.a), un = await usuario(CORREO.n);
  for (const [t, filas] of [['clientes', [CLI]], ['miembros', [{ user_id: ua, cliente_id: CLI.id, nombre: 'Ana Prueba' }]], ['duenos?on_conflict=user_id', [{ user_id: uk }]]]) {
    const r = await servicio(t, { method: 'POST', body: filas, prefer: 'resolution=merge-duplicates' });
    if (!r.ok) throw new Fallo(`no se pudo sembrar ${t}: ${r.status} ${r.text}`);
  }
  const kkC = await conCodigo(P, await entrar(CORREO.k)), kk = kkC.access_token, ka = await entrar(CORREO.a), kn = await entrar(CORREO.n);
  const otraSesionK = async () => (await verificar(P, await entrar(CORREO.k), kkC.factor, kkC.secreto)).access_token;   // otro aparato, con el mismo código (conCodigo quitaría el factor y, con él, las sesiones que lo usaron)
  const K = rpcDe(kk), A = rpcDe(ka, true), NAD = rpcDe(kn, true), N = rpcDe(null, true);
  const esc = (d, t, cambios, app = APP, reescanear) => K('mesa_escribir', { dispositivo: d, turno: t, app, cambios, ...(reescanear === undefined ? {} : { reescanear }) });
  const reclamar = (d, visto, forzar) => K('mesa_turno_reclamar', { dispositivo: d, visto, app: APP, ...(forzar === undefined ? {} : { forzar }) });
  const EPOCA = FOTO.epoca;
  w = web('mesa-version', APP); ok(w.ok && /"ahora": "4\.10"/.test(w.out), 'tools/web.mjs mesa-version pone la mínima', w.out);

  console.log('Turno en dos fases');
  // ver (esquema 3, lote 3): la misma respuesta que pedir y sin apuntar nada (quien abre la Mesa pregunta antes de pedirla)
  const turnoAntes = (await sql('select numero, dispositivo, pide, pide_ultima from mesa.turno where id'))[0];
  let r = await K('mesa_turno_ver', { dispositivo: DB });
  ok(bien(r) && Number.isInteger(r.json.turno) && 'libre' in r.json && 'tiene' in r.json && 'pide' in r.json && r.json.epoca === EPOCA && r.json.version_minima, 'ver dice el turno, quién lo tiene, quién lo pide y la época', r.text);
  ok(JSON.stringify((await sql('select numero, dispositivo, pide, pide_ultima from mesa.turno where id'))[0]) === JSON.stringify(turnoAntes), 'ver no apunta nada en el turno');
  r = await K('mesa_turno_ver', { dispositivo: 'x' }); ok(rech(r, 'forma', 400), 'ver con un dispositivo mal escrito: rechazo «forma»', r.text);
  r = await K('mesa_turno_pedir', { dispositivo: DA, app: APP });
  const t0 = r.json && r.json.turno;
  ok(bien(r) && Number.isInteger(t0) && Math.abs(Date.parse(r.json.hora) - Date.now()) < 120000 && r.json.epoca === EPOCA, 'pedir dice el turno, la hora del servidor y la época', r.text);
  r = await reclamar(DA, t0, !r.json.libre);
  const n1 = r.json && r.json.turno;
  ok(bien(r) && r.json.tuyo && n1 === t0 + 1, 'A la reclama y el número sube', r.text);
  r = await esc(DA, n1, [cambio('k1', null, { t: 'uno' }), cambio('k2', null, { t: 'dos' }), cambio('k3', null, { t: 'tres', s: SECRETO })]);
  ok(bien(r) && Object.values(porClave(r)).every(x => x.estado === 'ok' && x.version === 1) && r.json.epoca === EPOCA, 'A escribe tres registros nuevos (versión 1)', r.text);
  ok(((await fila('k1')) || {}).turno == n1, 'cada registro guarda el turno con que se escribió');
  r = await K('mesa_turno_pedir', { dispositivo: DB, app: APP });
  ok(bien(r) && !r.json.tuyo && r.json.turno === n1 && r.json.tiene && r.json.tiene.dispositivo === DA && r.json.pide && r.json.pide.dispositivo === DB,
    'B la pide: le dice quién la tiene y queda apuntado que la pide', r.text);
  const pideDesde = r.json && r.json.pide && r.json.pide.desde;
  let s = (await sql('select dispositivo, numero from mesa.turno where id'))[0];
  ok(s.dispositivo === DA && +s.numero === n1, 'pedirla no cambia quién la tiene');
  await espera(1100);
  r = await K('mesa_turno_pedir', { dispositivo: DB, app: APP });
  ok(bien(r) && r.json.pide.desde === pideDesde && r.json.pide.hace >= 1, 'pedirla otra vez no cambia desde cuándo; la edad la cuenta el servidor', r.text);
  ok(bien(r) && r.json.pide.ultima !== pideDesde && r.json.pide.ultima_hace === 0, 'pero sí cuándo la pidió por última vez (sigue esperando)', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DA, turno: n1, app: APP, cola: 3 });
  ok(bien(r) && r.json.tuyo && r.json.pide && r.json.pide.dispositivo === DB && r.json.tiene.cola === 3 && r.json.tiene.cola_desde && r.json.tiene.latido_hace === 0,
    'el latido de A ve la petición de B y apunta su cola con la hora del servidor (edades nunca negativas)', r.text);
  const colaDesde = r.json && r.json.tiene && r.json.tiene.cola_desde;
  r = await K('mesa_turno_latido', { dispositivo: DA, turno: n1, app: APP, cola: 1 });
  ok(bien(r) && r.json.tiene.cola === 1 && r.json.tiene.cola_desde === colaDesde, 'con cola sin vaciar, «desde» sigue siendo el del primer latido con cola', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DA, turno: n1, app: APP, cola: 0 });
  ok(bien(r) && r.json.tiene.cola === 0 && r.json.tiene.cola_desde === null, 'con la cola vacía, sin «desde»', r.text);
  // esquema 9 (varias ventanas, lote 5, D-567): el latido dice si el editor tiene cambios sin aplicar, y quien la pide lo ve
  ok(bien(r) && r.json.con_editor === true && r.json.tiene.editor === null, 'esquema 9: la respuesta dice que el latido acepta «editor»; sin decirlo, null', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DA, turno: n1, app: APP, cola: 0, editor: true });
  ok(bien(r) && r.json.tiene.editor === true, 'A late con el editor con cambios sin aplicar: queda apuntado', r.text);
  r = await K('mesa_turno_ver', { dispositivo: DB });
  ok(bien(r) && r.json.tiene && r.json.tiene.editor === true && r.json.con_editor === true, 'B lo ve sin pedirla (para preguntar antes de quitársela)', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DA, turno: n1, app: APP, cola: 0 });
  ok(bien(r) && r.json.tiene.editor === null, 'un latido sin «editor» (una Mesa anterior, el iPhone) lo deja en null: no se sabe', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DA, turno: n1, app: APP, cola: 0, editor: false });
  ok(bien(r) && r.json.tiene.editor === false, 'y con el editor sin cambios, false', r.text);
  await K('mesa_turno_latido', { dispositivo: DA, turno: n1, app: APP, cola: 0, editor: true });
  // esquema 9 (D-566): «Cancelar» de «no contesta» retira la petición, solo la de quien la retira
  r = await K('mesa_turno_no_pedir', { dispositivo: DA });
  ok(bien(r) && r.json.pide && r.json.pide.dispositivo === DB, 'A no puede retirar la petición de B (solo quien la hizo)', r.text);
  r = await K('mesa_turno_no_pedir', { dispositivo: DB });
  ok(bien(r) && r.json.pide === null && r.json.tiene && r.json.tiene.dispositivo === DA, 'B retira su petición: ya no hay petición y A sigue con la Mesa', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DA, turno: n1, app: APP, cola: 0, editor: true });
  ok(bien(r) && r.json.pide === null, 'el latido de A ya no la ve (no cede por ella)', r.text);
  r = await K('mesa_turno_no_pedir', { dispositivo: 'x' }); ok(rech(r, 'forma', 400), 'retirarla con un dispositivo malo: «forma»', r.text);
  r = await K('mesa_turno_pedir', { dispositivo: DB, app: APP }); ok(bien(r) && r.json.pide && r.json.pide.dispositivo === DB, 'B la vuelve a pedir', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DB, turno: n1, app: APP, cola: 0 }); ok(rech(r, 'turno', 423) && r.json.epoca === EPOCA, 'B no late con un turno que no tiene: rechazo «turno» (423), con la época', r.text);
  r = await K('mesa_turno_soltar', { dispositivo: DB, turno: n1 }); ok(rech(r, 'turno', 423), 'B no suelta lo que no tiene', r.text);
  r = await esc(DB, n1, [cambio('k9', null, 1)]); ok(rech(r, 'turno', 423) && r.json.error.turno === n1 && !(await fila('k9')), 'B no escribe sin tenerla: rechazo «turno» y nada escrito', r.text);
  let a1 = await ultimaAct(`tipo = 'rechazo' and dispositivo = '${DB}' and detalle ->> 'funcion' = 'mesa_escribir'`);
  ok(a1 && a1.detalle.codigo === 'turno' && a1.detalle.http === 423 && a1.usuario === uk && a1.sesion, 'y ese lote rechazado deja su fila (código, quién, su sesión, qué ordenador)', JSON.stringify(a1));
  r = await reclamar(DB, n1); ok(rech(r, 'turno', 423) && r.json.error.dispositivo === DA, 'sin forzar, B no se la quita a A: rechazo «turno» que dice quién la tiene', r.text);
  r = await K('mesa_turno_soltar', { dispositivo: DA, turno: n1 }); ok(bien(r) && r.json.libre && r.json.turno === n1, 'A la suelta: queda libre con el mismo número', r.text);
  ok((await sql('select editor from mesa.turno where id'))[0].editor === null, 'al soltarla, el «editor» se olvida (esquema 9)');
  r = await esc(DA, n1, [cambio('k4', null, 1)]); ok(rech(r, 'turno', 423) && !(await fila('k4')), 'después de soltarla, A ya no escribe', r.text);
  r = await reclamar(DB, n1 - 1);
  const n2 = r.json && r.json.turno;
  ok(bien(r) && r.json.tuyo && n2 === n1 + 1 && r.json.pide === null && r.json.orden >= 3, 'libre, B la reclama (sin forzar, `visto` no importa): el número sube, su petición se borra y dice hasta dónde bajar', r.text);
  r = await esc(DA, n1, [cambio('k4', null, 1)]); ok(rech(r, 'turno', 423) && !(await fila('k4')), 'la escritura del turno viejo se rechaza entera', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DA, turno: n1, app: APP, cola: 2 }); ok(rech(r, 'turno', 423), 'y su latido también: así sabe que la ha perdido', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DB, turno: n2, app: APP, cola: 4, editor: true });
  ok(bien(r) && r.json.tiene.editor === true, 'B late con el editor con cambios (esquema 9)', r.text);
  r = await reclamar(DA, n2 - 1, true); ok(rech(r, 'turno_cambiado', 409) && r.json.error.turno === n2, 'forzar con un número viejo: «turno_cambiado» (409)', r.text);
  r = await reclamar(DA, n2, true);
  let T = r.json && r.json.turno;
  ok(bien(r) && T === n2 + 1 && r.json.tuyo, 'si B no contesta, Kevin decide: A la fuerza con el número que vio', r.text);
  ok(r.json.tiene && r.json.tiene.editor === null && (await sql('select editor from mesa.turno where id'))[0].editor === null, 'al forzarla, el «editor» de B se olvida (esquema 9: no es el de A)', r.text);
  a1 = await ultimaAct(`tipo = 'turno_forzado'`);
  ok(a1 && a1.dispositivo === DA && a1.detalle.antes === DB && +a1.detalle.turno_antes === n2 && +a1.detalle.cola === 4 && +a1.detalle.latido_hace >= 0,
    'y queda una fila «turno_forzado» con quién la tenía, la edad de su latido y su cola', JSON.stringify(a1));
  r = await esc(DB, n2, [cambio('k5', null, 1)]); ok(rech(r, 'turno', 423) && !(await fila('k5')), 'y desde ese momento B ya no escribe', r.text);
  r = await reclamar(DA, 0); ok(bien(r) && r.json.turno === T && r.json.tuyo, 'reclamar la que ya se tiene, con un número viejo y sin forzar: su turno, sin cambiar', r.text);
  const recl = await act(`tipo = 'turno_reclamado' and dispositivo in ('${DA}', '${DB}')`);
  ok(recl.length === 3 && recl.map(x => x.dispositivo).join() === [DA, DB, DA].join() && recl[2].detalle.forzado === true && recl[1].detalle.forzado === false,
    'cada cambio de dueño deja una fila «turno_reclamado» (y dice si fue forzado)', JSON.stringify(recl.map(x => [x.dispositivo, x.detalle.forzado])));
  const nuevos = await act(`tipo = 'dispositivo_nuevo' and dispositivo in ('${DA}', '${DB}')`);
  ok(nuevos.length === 2 && nuevos[0].dispositivo === DA && nuevos[1].dispositivo === DB, 'el primer reclamo de cada ordenador, además, una «dispositivo_nuevo»', JSON.stringify(nuevos.map(x => x.dispositivo)));
  s = (await sql(`select count(*) as n from mesa.dispositivos where dispositivo in ('${DA}', '${DB}')`))[0];
  ok(+s.n === 2, 'y quedan en mesa.dispositivos (no dependen del historial ni de ninguna poda)');

  console.log('Turno a la vez');
  r = await K('mesa_turno_soltar', { dispositivo: DA, turno: T });
  const dos = await Promise.all([DA, DB].map(d => reclamar(d, T)));
  const gana = dos.filter(bien), pierde = dos.filter(y => rech(y, 'turno', 423));
  ok(gana.length === 1 && pierde.length === 1 && gana[0].json.turno === T + 1, 'dos reclamos a la vez del mismo turno libre: uno gana, el otro «turno»', dos.map(y => y.text).join(' | '));
  T = T + 1;
  if (!bien(dos[0])) { r = await reclamar(DA, T, true); T = r.json.turno; }
  let vueltas = 0, consistentes = 0, entraron = 0, fuera = 0;
  for (let v = 0; v < 4; v++) {
    const lote = Array.from({ length: 60 }, (_, i) => cambio(`w${v}-${i}`, null, { v, i }));
    const [we, rc] = await Promise.all([esc(DA, T, lote), reclamar(DB, T, true)]);
    vueltas++;
    const escritos = +(await sql(`select count(*) as n from mesa.registros where clave like '${PRE}w${v}-%'`))[0].n;
    if (bien(we) && bien(rc)) { entraron++; if (escritos === 60 && rc.json.orden >= Math.max(...we.json.resultados.map(y => y.orden))) consistentes++; }
    else if (rech(we, 'turno', 423) && bien(rc)) { fuera++; if (escritos === 0) consistentes++; }
    r = await reclamar(DA, rc.json.turno, true); T = r.json.turno;
  }
  ok(consistentes === vueltas, `escribir mientras otro la fuerza (${vueltas} vueltas: ${entraron} entraron antes, ${fuera} rechazadas): nunca a medias`, `${consistentes}/${vueltas}`);

  console.log('Versiones y choques');
  r = await esc(DA, T, [cambio('k1', 1, { t: 'uno-b' }), cambio('k2', 0, { t: 'dos-b' }), cambio('k3', 1, { t: 'tres-b', s: SECRETO })]);
  let x = porClave(r);
  ok(bien(r) && x.k1.estado === 'ok' && x.k1.version === 2 && x.k3.estado === 'ok' && x.k3.version === 2, 'los cambios sobre la última versión entran (versión 2)', r.text);
  ok(x.k2 && x.k2.estado === 'choque' && x.k2.ultima === 1 && x.k2.borrado === false && x.k2.dispositivo === DA && x.k2.turno === n1,
    'uno con base vieja choca solo y dice cuál es la última, qué dispositivo y qué turno la escribieron', r.text);
  ok(((await fila('k2')) || {}).valor?.t === 'dos', 'y no se escribe');
  r = await K('mesa_bajar', { desde: x.k2.orden - 1, limite: 1 });
  ok(bien(r) && r.json.filas[0] && r.json.filas[0].clave === PRE + 'k2' && r.json.filas[0].version === 1 && r.json.filas[0].valor.t === 'dos',
    'la versión vigente tras un choque se lee con bajar(orden − 1, límite 1)', r.text);
  a1 = await ultimaAct(`tipo = 'choque' and detalle ->> 'clave' = '${PRE}k2'`);
  ok(a1 && a1.dispositivo === DA && +a1.detalle.base === 0 && +a1.detalle.ultima === 1 && a1.detalle.de === DA && !JSON.stringify(a1.detalle).includes('dos-b'),
    'el choque deja su fila (almacén, clave, base, última, de quién; nunca el valor)', JSON.stringify(a1));
  r = await esc(DA, T, [cambio('k1', null, { t: 'otro' })]); x = porClave(r);
  ok(bien(r) && x.k1.estado === 'choque' && x.k1.ultima === 2, 'un registro «nuevo» choca si ya hay uno vivo', r.text);
  r = await esc(DA, T, [cambio('k6', 7, { t: 'seis' })]); x = porClave(r);
  ok(bien(r) && x.k6.estado === 'choque' && x.k6.ultima === 0 && !(await fila('k6')), 'una base sobre un registro que no existe choca (última 0)', r.text);
  r = await esc(DA, T, [cambio('k1', 1, null)]); x = porClave(r);
  ok(bien(r) && x.k1.estado === 'choque' && x.k1.ultima === 2 && !((await fila('k1')).borrado), 'un borrado con base vieja choca y no borra', r.text);
  let c = await contador();
  r = await esc(DA, T, [cambio('k1', 2, { t: 'uno-b' })]); x = porClave(r);
  ok(bien(r) && x.k1.estado === 'igual' && x.k1.version === 2 && (await contador()) === c, 'el mismo valor: «igual», sin versión ni número nuevo', r.text);
  const repetido = [cambio('k1', 2, { t: 'uno-c' }), cambio('k6', null, { t: 'seis' })];
  r = await esc(DA, T, repetido); x = porClave(r);
  ok(bien(r) && x.k1.estado === 'ok' && x.k1.version === 3 && x.k6.estado === 'ok', 'un lote que entra…', r.text);
  c = await contador();
  r = await esc(DA, T, repetido); x = porClave(r);
  ok(bien(r) && x.k1.estado === 'igual' && x.k1.version === 3 && x.k6.estado === 'igual' && x.k6.version === 1 && (await contador()) === c,
    '…repetido porque su respuesta se perdió: «igual», no choca consigo mismo', r.text);

  console.log('Versión mínima');
  w = web('mesa-version', '4.9'); ok(w.ok, 'mínima 4.9', w.out);
  r = await esc(DA, T, [cambio('k7', null, 1)], '4.10'); ok(bien(r) && porClave(r).k7.estado === 'ok', 'con mínima 4.9, una Mesa 4.10 escribe (números, no texto)', r.text);
  w = web('mesa-version', '4.10'); ok(w.ok && /"antes": "4\.9"/.test(w.out), 'mínima 4.10 (dice la de antes)', w.out);
  r = await esc(DA, T, [cambio('k7', 1, 2)], '4.9');
  ok(rech(r, 'app', 426) && r.json.error.version_minima === '4.10' && (await fila('k7')).version === 1, 'una Mesa 4.9 no escribe: rechazo «app» (426) y el lote entero fuera', r.text);
  a1 = await ultimaAct(`tipo = 'rechazo' and detalle ->> 'codigo' = 'app' and detalle ->> 'funcion' = 'mesa_escribir'`);
  ok(a1 && a1.detalle.app === '4.9' && a1.dispositivo === DA, 'y deja su fila con la versión de la app', JSON.stringify(a1));
  r = await K('mesa_turno_pedir', { dispositivo: DA, app: '4.9' }); ok(rech(r, 'app', 426), 'ni pide la Mesa', r.text);
  r = await K('mesa_turno_reclamar', { dispositivo: DB, visto: T, app: '4.9', forzar: true });
  ok(rech(r, 'app', 426) && (await sql('select dispositivo from mesa.turno where id'))[0].dispositivo === DA, 'ni la reclama, tampoco forzando', r.text);
  r = await K('mesa_turno_latido', { dispositivo: DA, turno: T, app: '4.9', cola: 0 }); ok(rech(r, 'app', 426), 'ni late (así sabe que tiene que recargar)', r.text);
  r = await esc(DA, T, [cambio('k7', 1, 2)], '4.x<script>'); ok(rech(r, 'forma', 400), 'una versión de app mal escrita: rechazo «forma» (400)', r.text);
  a1 = await ultimaAct(`tipo = 'rechazo' and detalle ->> 'codigo' = 'forma' and detalle ->> 'funcion' = 'mesa_escribir'`);
  ok(a1 && !('app' in a1.detalle), 'y su fila no guarda esa app (solo una bien escrita)', JSON.stringify(a1));
  w = web('mesa-version', '4,11'); ok(!w.ok, 'mesa-version no acepta «4,11»');

  console.log('Lotes mal formados (fuera enteros)');
  const formaDA = () => cuantasAct(`tipo = 'rechazo' and dispositivo = '${DA}' and detalle ->> 'codigo' = 'forma' and detalle ->> 'funcion' = 'mesa_escribir'`);
  const f0 = await formaDA();
  r = await esc(DA, T, [cambio('k8', null, 1), { almacen: ALM, clave: PRE + 'k8b', base: null }]); ok(rech(r, 'forma', 400) && r.json.error.indice === 2 && !(await fila('k8')), 'un cambio sin «valor» no se toma por borrado: «forma», dice cuál, y nada escrito', r.text);
  r = await esc(DA, T, [cambio('k8', null, 1), cambio('k8', null, 2)]); ok(rech(r, 'forma', 400) && !(await fila('k8')), 'un registro repetido en el lote', r.text);
  r = await esc(DA, T, [cambio('k8', null, 1), { almacen: 'Mal!', clave: PRE + 'x', base: null, valor: 1 }]); ok(rech(r, 'forma', 400) && !(await fila('k8')), 'un almacén mal escrito', r.text);
  r = await esc(DA, T, [cambio('k8', -1, 1)]); ok(rech(r, 'forma', 400), 'una base negativa', r.text);
  r = await esc(DA, T, []); ok(rech(r, 'forma', 400), 'un lote vacío', r.text);
  ok((await formaDA()) === f0, 'el mismo rechazo del mismo ordenador en menos de un minuto no repite fila', `${f0} → ${await formaDA()}`);

  console.log(`Topes del lote: ${TOPE.cambios} cambios, 2 MB por valor, 4 MB el lote`);
  r = await esc(DA, T, Array.from({ length: TOPE.cambios + 1 }, (_, i) => cambio('m' + i, null, i)));
  ok(rech(r, 'tope', 413) && r.json.error.tope === 'cambios' && r.json.error.maximo === TOPE.cambios && r.json.error.tiene === TOPE.cambios + 1 && !(await fila('m0')),
    `${TOPE.cambios + 1} cambios: rechazo «tope» (413) que dice cuál, el máximo y lo que trae`, r.text);
  a1 = await ultimaAct(`tipo = 'rechazo' and detalle ->> 'tope' = 'cambios'`); ok(a1 && +a1.detalle.tiene === TOPE.cambios + 1, 'y su fila', JSON.stringify(a1));
  r = await esc(DA, T, [cambio('v1', null, 'x'.repeat(TOPE.valor))]);
  ok(rech(r, 'tope', 413) && r.json.error.tope === 'valor' && r.json.error.clave === PRE + 'v1' && !(await fila('v1')), 'un valor de más de 2 MB: «tope» con su almacén y su clave', r.text);
  a1 = await ultimaAct(`tipo = 'rechazo' and detalle ->> 'tope' = 'valor'`);
  ok(a1 && a1.detalle.clave === PRE + 'v1' && Buffer.byteLength(JSON.stringify(a1.detalle)) < 2048, 'y su fila, corta y sin el valor', JSON.stringify(a1).slice(0, 200));
  r = await esc(DA, T, [1, 2, 3].map(i => cambio('l' + i, null, 'y'.repeat(1500000))));
  ok(rech(r, 'tope', 413) && r.json.error.tope === 'lote' && !(await fila('l1')), 'tres valores de 1,5 MB en un lote (4,5 MB): «tope» del lote', r.text);
  a1 = await ultimaAct(`tipo = 'rechazo' and detalle ->> 'tope' = 'lote'`); ok(a1 && +a1.detalle.tiene > TOPE.lote, 'y su fila', JSON.stringify(a1));
  const maximo = [cambio('x1', null, { x: 'a'.repeat(1950000) }), cambio('x2', null, { x: 'b'.repeat(1950000) }),
    ...Array.from({ length: TOPE.cambios - 2 }, (_, i) => cambio('xs' + i, null, { i, n: 'archivo-' + i, w: 2560, h: 1707 }))];
  let t1 = Date.now();
  r = await esc(DA, T, maximo);
  const msMax = Date.now() - t1;
  ok(bien(r) && r.json.resultados.length === TOPE.cambios && r.json.resultados.every(y => y.estado === 'ok') && msMax < 8000,
    `un lote en los topes (500 cambios, dos valores de 1,9 MB, 3,9 MB) entra en ${msMax} ms, ida y vuelta: dentro de los 8 s del rol`, r.text);
  t1 = Date.now();
  r = await esc(DA, T, maximo.map((y, i) => ({ ...y, base: 1, valor: i < 2 ? { x: (i ? 'd' : 'c').repeat(1950000) } : { ...y.valor, otra: 1 } })));
  const msMax2 = Date.now() - t1;
  ok(bien(r) && r.json.resultados.every(y => y.estado === 'ok' && y.version === 2) && msMax2 < 8000, `y pisándolos todos, con su historial (${msMax2} ms)`, r.text);

  console.log('Borrado blando');
  r = await esc(DA, T, [cambio('k3', 2, null)]); x = porClave(r);
  ok(bien(r) && x.k3.estado === 'ok' && x.k3.version === 3, 'borrar es escribir un valor nulo: versión nueva', r.text);
  r = await K('mesa_bajar', { desde: x.k3.orden - 1, limite: 1 });
  const b3 = bien(r) && r.json.filas[0];
  ok(b3 && b3.clave === PRE + 'k3' && b3.borrado === true && b3.valor === null && b3.version === 3 && b3.turno === T, 'baja como borrado (valor nulo), con su turno', r.text);
  const h3 = await sql(`select valor from mesa.historial where almacen = '${ALM}' and clave = '${PRE}k3' order by id desc limit 1`);
  ok(h3[0] && h3[0].valor.t === 'tres-b', 'y su último valor queda en el historial');
  r = await esc(DA, T, [cambio('k3', 3, null)]); ok(bien(r) && porClave(r).k3.estado === 'igual', 'borrar lo ya borrado: «igual»', r.text);
  r = await esc(DA, T, [cambio('k3', 2, { t: 'tres-x' })]); x = porClave(r);
  ok(bien(r) && x.k3.estado === 'choque' && x.k3.ultima === 3 && x.k3.borrado === true && (await fila('k3')).borrado, 'una base vieja sobre una lápida choca (y dice que está borrado)', r.text);
  r = await esc(DA, T, [cambio('k9', null, null)]); ok(bien(r) && porClave(r).k9.estado === 'igual' && !(await fila('k9')), 'borrar lo que nunca existió: «igual», sin lápida', r.text);
  r = await esc(DA, T, [cambio('k3', null, { t: 'tres-c' })]); ok(bien(r) && porClave(r).k3.version === 4, 'sobre una lápida se vuelve a crear (base nula o la suya)', r.text);

  console.log('Borrados masivos');
  const masivos = () => cuantasAct(`tipo = 'borrado_masivo' and dispositivo = '${DA}'`);
  r = await esc(DA, T, Array.from({ length: 41 }, (_, i) => cambio('d' + i, null, { i })));
  let m0 = await masivos();
  r = await esc(DA, T, Array.from({ length: 20 }, (_, i) => cambio('d' + i, 1, null)));
  ok(bien(r) && r.json.resultados.every(y => y.estado === 'ok') && (await masivos()) === m0, 'un lote que borra 20: sin fila', r.text);
  r = await esc(DA, T, Array.from({ length: 21 }, (_, i) => cambio('d' + (20 + i), 1, null)));
  a1 = await ultimaAct(`tipo = 'borrado_masivo' and dispositivo = '${DA}'`);
  ok(bien(r) && (await masivos()) === m0 + 1 && +a1.detalle.cuantos === 21 && +a1.detalle.almacenes[ALM] === 21 && a1.detalle.reescanear === false
    && a1.detalle.claves.length === 10 && a1.detalle.claves[0] === `${ALM}/${PRE}d20`, 'uno que borra 21: fila «borrado_masivo» con cuántos, de qué almacén y las 10 primeras claves', JSON.stringify(a1));
  r = await esc(DA, T, [cambio('r1', null, 1), cambio('r2', null, 2)]);
  m0 = await masivos();
  r = await esc(DA, T, [cambio('r2', 1, 3)], APP, true); ok(bien(r) && (await masivos()) === m0, 'un lote «reescanear» sin borrados: sin fila', r.text);
  r = await esc(DA, T, [cambio('r1', 1, null), cambio('r2', 2, 4)], APP, true);
  a1 = await ultimaAct(`tipo = 'borrado_masivo' and dispositivo = '${DA}'`);
  ok(bien(r) && (await masivos()) === m0 + 1 && +a1.detalle.cuantos === 1 && a1.detalle.reescanear === true, 'un lote «reescanear» que borra uno: fila «borrado_masivo»', JSON.stringify(a1));

  console.log('Historial');
  const H = 'h';
  for (let v = 1; v <= 4; v++) { r = await esc(DA, T, [cambio(H, v === 1 ? null : v - 1, { v })]); if (!bien(r)) break; }
  let hs = await sql(`select valor from mesa.historial where clave = '${PRE}${H}' order by id`);
  ok(hs.length === 1 && hs[0].valor.v === 1, 'mismo ordenador y turno, cuatro escrituras seguidas: una sola versión anterior (la primera)', JSON.stringify(hs));
  await sql(`update mesa.historial set guardada = guardada - interval '6 minutes' where clave = '${PRE}${H}'`);
  r = await esc(DA, T, [cambio(H, 4, { v: 5 })]);
  hs = await sql(`select valor from mesa.historial where clave = '${PRE}${H}' order by id`);
  ok(hs.length === 2 && hs[1].valor.v === 4, 'pasados 5 minutos, la siguiente guarda otra', JSON.stringify(hs));
  const H2 = 'h2';
  r = await esc(DA, T, [cambio(H2, null, { v: 1 })]); r = await esc(DA, T, [cambio(H2, 1, { v: 2 })]);
  r = await reclamar(DB, T, true); const TB = r.json.turno;
  r = await esc(DB, TB, [cambio(H2, 2, { v: 3 })]); ok(bien(r), 'B escribe el mismo registro un momento después', r.text);
  r = await reclamar(DA, TB, true); T = r.json.turno;
  r = await esc(DA, T, [cambio(H2, 3, { v: 4 })]); r = await esc(DA, T, [cambio(H2, 4, { v: 5 })]);
  hs = await sql(`select valor, dispositivo, turno from mesa.historial where clave = '${PRE}${H2}' order by id`);
  ok(hs.map(y => y.valor.v).join() === '1,2,3' && hs[1].dispositivo === DA && hs[2].dispositivo === DB && +hs[2].turno === TB,
    'dos ordenadores en menos de 5 minutos: el historial guarda lo de cada uno (lo pisado por otro, siempre); lo del mismo, una vez', JSON.stringify(hs.map(y => [y.valor.v, y.dispositivo])));
  const base = [];
  for (let i = 0; i < 3; i++) { t1 = Date.now(); r = await esc(DA, T, [cambio(H, 5 + i, { v: 6 + i })]); base.push(Date.now() - t1); }
  await sql(`insert into mesa.historial (almacen, clave, valor, version, orden, app, dispositivo, hora, guardada)
    select '${ALM}', '${PRE}viejo-' || g, jsonb_build_object('x', repeat('h', 400000)), 1, 1, '4.10', '${DA}', now() - interval '31 days', now() - interval '31 days'
      from generate_series(1, 60) g;
    insert into mesa.historial (almacen, clave, valor, version, orden, app, dispositivo, hora, guardada) values
    ('${ALM}', '${PRE}reciente', '{}', 1, 1, '4.10', '${DA}', now() - interval '29 days', now() - interval '29 days');
    insert into mesa.actividad (hora, tipo, dispositivo, detalle)
    select now() - interval '91 days', 'prueba_vieja', '${DA}', '{}' from generate_series(1, 310);
    insert into mesa.actividad (hora, tipo, dispositivo, detalle) values (now() - interval '89 days', 'prueba_reciente', '${DA}', '{}');`);
  t1 = Date.now();
  r = await esc(DA, T, [cambio(H, 8, { v: 9 })]);
  const msPoda = Date.now() - t1;
  hs = (await sql(`select (select count(*) from mesa.historial where clave like '${PRE}viejo-%') as viejos, (select count(*) from mesa.historial where clave = '${PRE}reciente') as reciente,
    (select count(*) from mesa.actividad where dispositivo = '${DA}' and tipo = 'prueba_vieja') as av, (select count(*) from mesa.actividad where dispositivo = '${DA}' and tipo = 'prueba_reciente') as ar`))[0];
  ok(bien(r) && +hs.viejos === 10 && +hs.reciente === 1, `una escritura poda 50 filas del historial de más de 30 días (60 → 10) y deja la de 29: ${msPoda} ms con 50 valores de 400 KB, ${mediana(base)} ms sin poda`, JSON.stringify(hs));
  ok(+hs.av === 10 && +hs.ar === 1 && msPoda < 8000, 'y 300 de la actividad de más de 90 días (310 → 10), dejando la de 89', JSON.stringify(hs));
  r = await esc(DA, T, [cambio(H, 9, { v: 10 })]);
  hs = (await sql(`select (select count(*) from mesa.historial where clave like '${PRE}viejo-%') as viejos`))[0];
  ok(+hs.viejos === 0, 'la siguiente escritura poda lo que quedaba');

  console.log('Bajar por páginas');
  const c0 = await contador();
  const NP = 1150;
  for (let i = 0; i < NP; i += 500) {
    r = await esc(DA, T, Array.from({ length: Math.min(500, NP - i) }, (_, j) => cambio('p' + (i + j), null, { n: i + j })));
    if (!bien(r)) { ok(false, 'escribir 1.150 registros en lotes de 500', r.text); break; }
  }
  let paginas = 0, desde = c0, mal = 0, maxPag = 0; const vistas = new Map();
  for (;;) {
    r = await K('mesa_bajar', { desde }); if (!bien(r)) { mal++; break; }
    paginas++; maxPag = Math.max(maxPag, r.json.filas.length);
    let prev = desde;
    for (const f of r.json.filas) { if (f.orden <= prev) mal++; prev = f.orden; vistas.set(f.clave, (vistas.get(f.clave) || 0) + 1); }
    if (r.json.mas && r.json.hasta !== prev) mal++;
    if (!r.json.mas) break;
    desde = r.json.hasta;
  }
  const pv = [...vistas].filter(([k]) => k.startsWith(PRE + 'p'));
  ok(!mal && paginas >= 3 && maxPag <= 500 && pv.length === NP && pv.every(([, v]) => v === 1), `1.150 registros en ${paginas} páginas de 500 como mucho: ninguno saltado ni repetido`, `mal ${mal}, vistas ${pv.length}`);
  r = await K('mesa_bajar', { desde: c0, limite: 2000 }); ok(bien(r) && r.json.filas.length === 500 && r.json.mas, 'pedir 2.000 de golpe da 500 y dice que hay más', bien(r) ? String(r.json.filas.length) : r.text);
  r = await K('mesa_bajar', { desde: await contador() }); ok(bien(r) && r.json.filas.length === 0 && r.json.mas === false && r.json.hasta === r.json.orden, 'desde el último: nada, sin más', r.text);
  r = await esc(DA, T, [cambio('z', null, 1)]);
  const z = porClave(r).z.orden;
  await sql(`delete from mesa.registros where clave = '${PRE}z'`);   // una fila que falta (borrada a mano)
  r = await K('mesa_bajar', { desde: z - 1 });
  ok(bien(r) && r.json.filas.length === 0 && !r.json.mas && r.json.hasta >= r.json.orden && r.json.orden >= z,
    'si falta una fila (borrada a mano), «hasta» llega igual al contador: un bucle «hasta llegar a orden» termina', r.text);
  r = await K('mesa_bajar', { desde: -1 }); ok(rech(r, 'forma', 400), 'desde negativo: rechazo «forma»', r.text);
  c = await contador();
  r = await K('mesa_bajar', { desde: c + 1000 });
  ok(rech(r, 'cursor', 409) && r.json.error.orden === c, 'un cursor más allá del contador (de otra época): rechazo «cursor» (409)', r.text);
  a1 = await ultimaAct(`tipo = 'rechazo' and detalle ->> 'codigo' = 'cursor'`); ok(a1 && +a1.detalle.desde === c + 1000, 'y su fila', JSON.stringify(a1));
  const grande = i => ({ g: i, x: String(i).repeat(1500000) });
  const cg = await contador();
  for (const i of [1, 2, 3]) { r = await esc(DA, T, [cambio('g' + i, null, grande(i))]); if (!bien(r)) break; }
  ok(bien(r), 'tres valores de 1,5 MB, uno por lote', r.text);
  r = await K('mesa_bajar', { desde: cg });
  const g1 = bien(r) && r.json.filas;
  ok(g1 && g1.length === 2 && r.json.mas && g1.every(f => f.valor.x.length === 1500000), 'una página lleva unos 4 MB como mucho: dos y «hay más»', bien(r) ? String(g1.length) : r.text);
  r = bien(r) ? await K('mesa_bajar', { desde: r.json.hasta }) : r;
  ok(bien(r) && r.json.filas.length === 1 && r.json.filas[0].valor.g === 3 && !r.json.mas, 'y la siguiente, la tercera', r.text);

  console.log('Época');
  r = await K('mesa_bajar', { desde: await contador() }); ok(bien(r) && r.json.epoca === EPOCA, 'cada respuesta trae la época');
  w = web('mesa-epoca'); let we2 = null; try { we2 = JSON.parse(w.out).epoca; } catch (e) { /* */ }
  ok(w.ok && we2 && we2.antes === EPOCA && we2.ahora !== EPOCA, 'tools/web.mjs mesa-epoca pone una nueva (tras restaurar una copia)', w.out);
  r = await K('mesa_bajar', { desde: await contador() }); ok(bien(r) && we2 && r.json.epoca === we2.ahora, 'y las respuestas la traen: las Mesas bajan todo desde 0', r.text);

  console.log('Lotes a la vez');
  const c1 = await contador();
  const lotes = Array.from({ length: 8 }, (_, j) => Array.from({ length: 40 }, (_, i) => cambio(`c${j}-${i}`, null, { j, i })));
  let fin = false, cursor = c1, errorLector = null; const vistos = new Set(), pags = [];
  const lector = (async () => {
    for (;;) {
      const ultima = fin;
      const q = await K('mesa_bajar', { desde: cursor, limite: 25 });
      if (!bien(q)) { errorLector = q.text; return; }
      for (const f of q.json.filas) vistos.add(f.clave);
      cursor = q.json.hasta; pags.push({ hasta: cursor, vistos: new Set(vistos) });
      if (ultima && !q.json.mas) return;
    }
  })();
  const res = await Promise.all(lotes.map(l => esc(DA, T, l)));
  fin = true; await lector;
  const rangos = res.map(q => (q.json && q.json.resultados || []).map(y => y.orden)).map(o => [Math.min(...o), Math.max(...o), o.length]).sort((a, b) => a[0] - b[0]);
  ok(res.every(q => bien(q) && q.json.resultados.every(y => y.estado === 'ok')), '8 lotes de 40 lanzados a la vez entran todos', res.map(q => q.status).join(','));
  ok(rangos.every((g, i) => g[1] - g[0] === g[2] - 1 && (!i || g[0] > rangos[i - 1][1])), 'cada lote con sus números seguidos y sin mezclarse con otro');
  // Saltarse algo sería que, tras leer hasta H, faltara un registro con número ≤ H (con una secuencia, uno confirmado tarde).
  const finales = await sql(`select clave, orden from mesa.registros where clave like '${PRE}c%'`);
  const saltos = pags.reduce((m, p) => m + finales.filter(f => +f.orden <= p.hasta && !p.vistos.has(f.clave)).length, 0);
  ok(!errorLector && finales.length === 320 && !saltos && finales.every(f => vistos.has(f.clave)),
    `quien baja mientras tanto (${pags.length} páginas): tras cada página tiene todo lo que lleva un número hasta su «hasta», y al final los 320`, errorLector || `saltos ${saltos}`);

  console.log('Aplicar otra vez, con datos dentro');
  const huella = async () => JSON.stringify(await sql(`select (select count(*) from mesa.registros where clave like '${PRE}%') as n,
    (select sum(version) from mesa.registros where clave like '${PRE}%') as v, (select max(orden) from mesa.registros where clave like '${PRE}%') as o,
    (select md5(string_agg(clave || ':' || version || ':' || coalesce(valor::text, '-'), ',' order by clave)) from mesa.registros where clave like '${PRE}%') as m,
    (select count(*) from mesa.historial where clave like '${PRE}%') as h, (select numero || ':' || dispositivo from mesa.turno where id) as t,
    (select version_minima || ':' || epoca || ':' || esquema from mesa.ajustes where id) as aj, (select count(*) || ':' || max(id) from mesa.actividad where id > ${A0}) as a,
    (select count(*) from mesa.dispositivos where dispositivo like 'prueba-%') as d`));
  const antes = await huella();
  const w1 = web('mesa'), w2 = web('esquema'), w3 = web('mesa');
  ok(w1.ok && w2.ok && w3.ok, 'mesa.sql, esquema.sql y mesa.sql otra vez: entran', [w1, w2, w3].filter(v => !v.ok).map(v => v.out).join(' | '));
  ok((await huella()) === antes, 'registros, versiones, historial, turno, mínima, época, actividad y ordenadores siguen igual', antes);
  const viejo = readFileSync(SQLMESA, 'utf8').replace(/v_archivo constant integer := \d+;/, 'v_archivo constant integer := 1;');
  const yv = await sqlIntento(viejo);
  ok(!yv.ok && /más viejo que el aplicado/.test(yv.text) && (await huella()) === antes, 'un mesa.sql más viejo que el aplicado no entra (ni pegado a mano)', yv.text);
  r = await esc(DA, T, [cambio('k2', 1, { t: 'dos-c' })]); ok(bien(r) && porClave(r).k2.version === 2, 'y las funciones siguen escribiendo', r.text);

  console.log('Nadie más que Kevin: funciones');
  const llamadas = [
    ['mesa_turno_ver', { dispositivo: DB }],
    ['mesa_turno_pedir', { dispositivo: DB, app: APP }],
    ['mesa_turno_latido', { dispositivo: DA, turno: T, app: APP, cola: 0 }],
    ['mesa_turno_reclamar', { dispositivo: DB, visto: T, app: APP, forzar: true }],
    ['mesa_turno_soltar', { dispositivo: DA, turno: T }],
    ['mesa_escribir', { dispositivo: DA, turno: T, app: APP, cambios: [cambio('intruso', null, 1), cambio('k1', 3, { t: 'pisado' })] }],
    ['mesa_bajar', { desde: 0 }],
    ['mesa_actividad', { desde: 0 }],
    ['mesa_visto', { dispositivo: DA, avisos: [1] }],                      // esquema 6 (D-299)
    ['mesa_aparato', { dispositivo: DA, aparato: DB, es_mio: false }],     // esquema 6 (D-298): nunca cierra las sesiones de Kevin desde fuera
  ];
  for (const [fn, args] of llamadas) {
    r = await A(fn, args);
    ok(rech(r, 'permiso', 403) && Object.keys(r.json).length === 2 && Object.keys(r.json.error).length === 3, `la clienta: ${fn} da «permiso» (403) y nada más`, `${r.status} ${r.text}`);
  }
  s = await act(`tipo = 'ajeno' and usuario = '${ua}'`);
  ok(s.length === llamadas.length && llamadas.every(([fn]) => s.some(y => y.detalle.funcion === fn)) && s.every(y => y.sesion), 'y cada una de sus llamadas queda apuntada («ajeno», con la función y su sesión)', JSON.stringify(s.map(y => y.detalle.funcion)));
  for (let i = 0; i < 6; i++) await A('mesa_bajar', { desde: 0 });
  ok((await cuantasAct(`tipo = 'ajeno' and usuario = '${ua}'`)) === 10, 'pero como mucho 10 filas por minuto y usuario');
  const t9 = JSON.stringify((await sql('select dispositivo, pide, editor from mesa.turno where id'))[0]);
  for (const [fn, args] of [['mesa_turno_no_pedir', { dispositivo: DB }], ['mesa_turno_latido', { dispositivo: DA, turno: T, app: APP, cola: 0, editor: true }]]) {   // esquema 9 (D-566, D-567): nadie de fuera retira la petición de Kevin ni dice nada de su editor (ya sin fila: el tope)
    r = await A(fn, args);
    ok(rech(r, 'permiso', 403) && Object.keys(r.json).length === 2 && Object.keys(r.json.error).length === 3, `la clienta: ${fn}${args.editor ? ' con «editor»' : ''} da «permiso» (403) y nada más`, `${r.status} ${r.text}`);
  }
  ok(JSON.stringify((await sql('select dispositivo, pide, editor from mesa.turno where id'))[0]) === t9, 'y el turno queda igual (ni la petición ni el «editor» cambian)', t9);
  const enMin = +(await sql(`select count(*) as n from mesa.actividad where tipo = 'ajeno' and hora > now() - interval '1 minute'`))[0].n;
  await sql(`insert into mesa.actividad (tipo, usuario, dispositivo, detalle) select 'ajeno', gen_random_uuid(), 'prueba-falso-${RUN}', '{"funcion":"falsa"}'
    from generate_series(1, ${Math.max(0, 60 - enMin)})`);
  r = await NAD('mesa_bajar', { desde: 0 }); r = await NAD('mesa_bajar', { desde: 0 });
  ok(rech(r, 'permiso', 403) && (await cuantasAct(`tipo = 'ajeno' and usuario = '${un}'`)) === 0 && (await cuantasAct(`tipo = 'ajeno_tope'`)) === 1,
    'con 60 en el último minuto entre todos, ya no se apuntan más: una sola fila «ajeno_tope»', `${await cuantasAct(`tipo = 'ajeno_tope'`)}`);
  await borrarAct(`a.dispositivo = 'prueba-falso-${RUN}' or (a.tipo = 'ajeno_tope' and a.id > ${A0})`);
  r = await NAD('mesa_escribir', llamadas.find(x => x[0] === 'mesa_escribir')[1]);
  ok(rech(r, 'permiso', 403) && (await cuantasAct(`tipo = 'ajeno' and usuario = '${un}'`)) === 1, 'alguien con sesión que no es miembro de nada: «permiso» y su fila');
  const quince = await Promise.all(Array.from({ length: 15 }, () => NAD('mesa_bajar', { desde: 0 })));
  ok(quince.every(y => rech(y, 'permiso', 403)) && (await cuantasAct(`tipo = 'ajeno' and usuario = '${un}'`)) === 10, '15 llamadas a la vez: el tope de 10 por minuto se cumple igual');
  const antesN = +(await sql('select coalesce(max(id), 0) as m from mesa.actividad'))[0].m;
  for (const [fn, args] of llamadas) { r = await N(fn, args); ok(!r.ok && es(r, 401), `la clave pública: ${fn} no llega (401)`, `${r.status} ${r.text}`); }
  ok(+(await sql('select coalesce(max(id), 0) as m from mesa.actividad'))[0].m === antesN, 'sin sesión no llega a la función y no deja fila');
  s = (await sql('select dispositivo, numero from mesa.turno where id'))[0];
  ok(s.dispositivo === DA && +s.numero === T && !(await fila('intruso')) && (await fila('k1')).valor.t === 'uno-c', 'el turno y los registros siguen como estaban');
  for (const [quien, tk] of [['Kevin', kk], ['la clienta', ka], ['la clave pública', null]]) {
    r = await pedir(`${P.url}/rest/v1/rpc/apuntar`, { method: 'POST', headers: { ...cab(P.publica, tk || undefined), 'Content-Type': 'application/json', 'Content-Profile': 'mesa' }, body: { p_tipo: 'intruso', p_disp: null, p_det: {} } });
    if (tk !== kk) ajeno.push(r.text);
    const r2 = await pedir(`${P.url}/rest/v1/rpc/apuntar`, { method: 'POST', headers: { ...cab(P.publica, tk || undefined), 'Content-Type': 'application/json' }, body: { p_tipo: 'intruso', p_disp: null, p_det: {} } });
    ok(!r.ok && !r2.ok && !(await cuantasAct(`tipo = 'intruso'`)), `${quien}: las funciones internas del esquema mesa no se llaman por REST (ni con Content-Profile: mesa)`, `${r.status} ${r2.status}`);
  }
  for (const [quien, tk] of [['Kevin', kk], ['la clienta', ka]]) {
    r = await pedir(`${P.url}/graphql/v1`, { method: 'POST', headers: { ...cab(P.publica, tk), 'Content-Type': 'application/json' }, body: { query: '{ __schema { types { name } } }' } });
    ok(!/registros|historial|actividad|dispositivos|ajustes/i.test(JSON.stringify(r.json || r.text)), `${quien}: /graphql/v1 no enseña tablas de mesa`, `${r.status} ${r.text.slice(0, 120)}`);
  }

  console.log('La actividad: Kevin la lee, nadie la cambia');
  const todas = await act('true');
  let leidas = [], dA = A0, pgs = 0;
  for (;;) { r = await K('mesa_actividad', { desde: dA, limite: 10 }); if (!bien(r)) break; pgs++; leidas.push(...r.json.filas); if (!r.json.mas) break; dA = r.json.hasta; }
  ok(bien(r) && pgs >= 2 && todas.every(y => leidas.some(z => +z.id === +y.id)) && leidas.every((z, i) => !i || +z.id > +leidas[i - 1].id) && r.json.epoca,
    `Kevin la lee por páginas (${pgs}), en orden y sin saltarse ninguna`, r.text);
  r = await K('mesa_actividad', { desde: A0, limite: 5000 }); ok(bien(r) && r.json.filas.length <= 500, 'como mucho 500 de golpe', bien(r) ? String(r.json.filas.length) : r.text);
  r = await K('mesa_actividad', { desde: -1 }); ok(rech(r, 'forma', 400), 'desde negativo: rechazo «forma»', r.text);
  ok(leidas.every(z => !JSON.stringify(z.detalle).includes(SECRETO) && !JSON.stringify(z.detalle).includes('uno-c')), 'ninguna fila lleva valores de registros');
  await sql(`select mesa.apuntar('prueba_recorte', '${DA}', jsonb_build_object('funcion', 'mesa_escribir', 'cuantos', 30, 'almacenes', jsonb_build_object('${ALM}', 30),
    'claves', (select jsonb_agg('${ALM}/' || repeat('k', 300) || g) from generate_series(1, 10) g)))`);
  a1 = await ultimaAct(`tipo = 'prueba_recorte'`);
  ok(a1 && a1.detalle.recortado === true && a1.detalle.claves.length === 5 && +a1.detalle.almacenes[ALM] === 30 && +a1.detalle.cuantos === 30,
    'un detalle de más de 2 KB guarda menos claves de muestra, sin perder almacenes ni cuántos', JSON.stringify(a1 && { n: a1.detalle.claves && a1.detalle.claves.length, alm: a1.detalle.almacenes }));
  for (const [q, txt] of [[`update mesa.actividad set tipo = 'cambiada' where id > ${A0}`, 'cambiarla'], [`delete from mesa.actividad where id > ${A0}`, 'borrarla'],
    ['begin; truncate mesa.actividad; rollback;', 'vaciarla']]) { const y = await sqlIntento(q); ok(!y.ok && /solo se añaden|referenced in a foreign key/.test(y.text), `ni el dueño de la base puede ${txt} (solo se añaden filas; para vaciarla, además, la sujetan sus «vistos»)`, y.text); }

  console.log('Aparatos y «Visto» en el servidor (esquema 6, D-298, D-299)');
  const nuevoA = await ultimaAct(`tipo = 'dispositivo_nuevo' and dispositivo = '${DA}'`), nuevoB = await ultimaAct(`tipo = 'dispositivo_nuevo' and dispositivo = '${DB}'`);
  const masivo = await ultimaAct(`tipo = 'borrado_masivo' and dispositivo = '${DA}'`);
  ok(nuevoA && nuevoB && masivo, 'los dos ordenadores inventados dejaron su «dispositivo_nuevo» (y hay un «borrado_masivo»)');
  r = await K('mesa_actividad', { desde: A0, limite: 500 });   // lo que llama una Mesa de antes (4.48)
  ok(bien(r) && !('vistos' in r.json) && r.json.filas.length && r.json.filas.every(f => f.visto === false), 'una Mesa de antes (sin «vistos») lee como siempre; cada fila dice que nadie la ha visto', r.text);
  r = await K('mesa_actividad', { desde: A0, limite: 500, vistos: 0 });
  const v0 = bien(r) ? +r.json.vistos_hasta : NaN;
  ok(bien(r) && Array.isArray(r.json.vistos) && Number.isFinite(v0) && r.json.vistos_mas === false, 'con «vistos»: la lista de vistos, hasta dónde y si hay más', r.text);
  r = await K('mesa_visto', { dispositivo: DA, avisos: [+masivo.id] });
  const v1 = bien(r) ? +r.json.vistos_hasta : NaN;
  ok(bien(r) && v1 > v0, '«Visto» se guarda en el servidor', r.text);
  r = await K('mesa_actividad', { desde: A0, limite: 500, vistos: v0 });
  ok(bien(r) && r.json.vistos.map(Number).includes(+masivo.id) && +r.json.vistos_hasta === v1 && (r.json.filas.find(f => +f.id === +masivo.id) || {}).visto === true,
    'otro aparato lo lee: en «vistos» desde su cursor y marcado en su fila', r.text);
  r = await K('mesa_actividad', { desde: A0, limite: 500, vistos: v1 });
  ok(bien(r) && r.json.vistos.length === 0 && +r.json.vistos_hasta === v1, 'desde el último cursor, nada nuevo', r.text);
  r = await K('mesa_visto', { dispositivo: DB, avisos: [+masivo.id] });
  ok(bien(r) && +r.json.vistos_hasta === v1 && +(await sql(`select count(*) as n from mesa.vistos where aviso = ${+masivo.id}`))[0].n === 1, 'marcarlo otra vez (otro aparato) no repite nada', r.text);
  r = await K('mesa_visto', { dispositivo: DA, avisos: [999999999999] });
  ok(bien(r) && +r.json.vistos_hasta === v1, 'un aviso que no existe no se apunta (ni falla)', r.text);
  r = await K('mesa_visto', { dispositivo: DA, avisos: 5 }); ok(!r.ok && es(r, 400), 'mesa_visto con avisos que no son una lista: no llega a la función (400)', `${r.status} ${r.text}`);
  for (const [txt, args] of [['sin avisos', { dispositivo: DA, avisos: [] }],
    ['más de 500', { dispositivo: DA, avisos: Array.from({ length: 501 }, (_, i) => i + 1) }], ['un id negativo', { dispositivo: DA, avisos: [-1] }], ['un dispositivo mal escrito', { dispositivo: 'x', avisos: [+masivo.id] }]]) {
    r = await K('mesa_visto', args); ok(rech(r, 'forma', 400), `mesa_visto ${txt}: «forma»`, r.text);
  }
  r = await K('mesa_visto', { dispositivo: DA, avisos: [+nuevoB.id] });
  ok(bien(r) && !+(await sql(`select count(*) as n from mesa.vistos where aviso = ${+nuevoB.id}`))[0].n, '«Visto» no quita un aviso de aparato nuevo (eso, mesa_aparato)', r.text);
  r = await K('mesa_aparato', { dispositivo: DB, aparato: DB, es_mio: true });
  ok(rech(r, 'propio', 403), '«Es mío» de un aparato desde él mismo: «propio» (403)', r.text);
  r = await K('mesa_aparato', { dispositivo: DA, aparato: DB, es_mio: true });
  ok(rech(r, 'propio', 403), '«Es mío» desde la sesión que abrió ese aparato (aunque diga otro nombre): «propio»', r.text);
  ok(!(await sql(`select 1 from mesa.dispositivos where dispositivo = '${DB}' and reconocido is not null`)).length, 'y no se apunta nada');
  const kOtra = await otraSesionK();
  r = await rpcDe(kOtra)('mesa_aparato', { dispositivo: DA, aparato: DB, es_mio: true });
  ok(bien(r) && +r.json.vistos_hasta > v1, '«Es mío» (B) desde otra sesión de Kevin', r.text);
  s = (await sql(`select reconocido is not null as rec, rechazado is null as sin from mesa.dispositivos where dispositivo = '${DB}'`))[0];
  ok(s && s.rec && s.sin, 'se apunta en ese aparato (mesa.dispositivos.reconocido)', JSON.stringify(s));
  r = await rpcDe(kOtra)('mesa_actividad', { desde: A0, limite: 500, vistos: v1 });
  ok(bien(r) && r.json.vistos.map(Number).includes(+nuevoB.id) && (r.json.filas.find(f => +f.id === +nuevoB.id) || {}).visto === true && (r.json.filas.find(f => +f.id === +nuevoA.id) || {}).visto === false,
    'y su aviso «aparato nuevo» queda visto en todos (el de A, no)', r.text);
  a1 = await ultimaAct(`tipo = 'aparato_mio'`);
  ok(a1 && a1.detalle.aparato === DB && a1.dispositivo === DA && a1.usuario === uk, 'queda en la actividad («aparato_mio»: cuál, desde dónde y quién)', JSON.stringify(a1));
  for (const [txt, args, cod, http] of [['un aparato que nunca abrió la Mesa', { dispositivo: DA, aparato: 'prueba-nunca-' + RUN, es_mio: true }, 'forma', 404],
    ['es_mio vacío', { dispositivo: DA, aparato: DB, es_mio: null }, 'forma', 400], ['un aparato mal escrito', { dispositivo: DA, aparato: 'x', es_mio: true }, 'forma', 400]]) {
    r = await rpcDe(kOtra)('mesa_aparato', args); ok(rech(r, cod, http), `mesa_aparato con ${txt}: «${cod}» (${http})`, r.text);
  }
  r = await K('mesa_aparato', { dispositivo: DA, aparato: DB }); ok(!r.ok && es(r, 404), 'mesa_aparato sin decir si es suyo: no llega a ninguna función (404)', `${r.status} ${r.text}`);
  ok(+(await sql(`select count(*) as n from auth.sessions where user_id = '${uk}'`))[0].n >= 1, 'y nada de esto ha cerrado ninguna sesión');

  console.log('El portal en «Avisos» (D-278)');
  {
    const IPH = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
    const FFL = 'Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0';
    const sinRastro = f => !/@/.test(JSON.stringify(f.detalle)) && !/\b\d{1,3}(\.\d{1,3}){3}\b/.test(JSON.stringify(f.detalle));
    let l = await act(`tipo = 'portal_aparato_nuevo' and usuario = '${ua}'`);
    ok(l.length === 1 && l[0].detalle.primera === true && l[0].detalle.nombre === 'Ana Prueba' && (l[0].detalle.clientes || []).includes(CLI.nombre)
      && typeof l[0].detalle.aparato === 'string' && l[0].sesion && sinRastro(l[0]), 'la primera entrada de una clienta: su nombre, sus clientes y el aparato, sin correo ni IP', JSON.stringify(l));
    l = await act(`tipo = 'portal_no_miembro' and usuario = '${un}'`);
    ok(l.length >= 1 && l.every(x => x.detalle.aparato && sinRastro(x)), 'la entrada de una cuenta que no es de ningún cliente (una fila por entrada)', JSON.stringify(l));
    ok(await cuantasAct(`tipo like 'portal\_%' and usuario = '${uk}' and tipo <> 'portal_codigos'`) === 0, 'las entradas de Kevin no avisan aquí');
    await entrar(CORREO.a);
    ok(await cuantasAct(`tipo = 'portal_aparato_nuevo' and usuario = '${ua}'`) === 1, 'otra entrada con el mismo navegador no avisa');
    let e = await entrarCon(CORREO.a, IPH);
    l = await act(`tipo = 'portal_aparato_nuevo' and usuario = '${ua}'`);
    ok(e.ok && l.length === 2 && l[1].detalle.aparato === 'Safari · iPhone' && l[1].detalle.primera === false, 'desde un iPhone: «Safari · iPhone», aparato nuevo', JSON.stringify(l.map(x => x.detalle)));
    for (let i = 0; i < 5; i++) { const g = await pedirCodigo(CORREO.a); if (!g.ok) throw new Fallo('generate_link: ' + g.text); }
    l = await act(`tipo = 'portal_codigos' and usuario = '${ua}'`);
    ok(l.length === 1 && +l[0].detalle.n === 5 && l[0].detalle.nombre === 'Ana Prueba' && l[0].detalle.dueno === false && sinRastro(l[0]), '5 códigos pedidos en una hora para una clienta: un aviso', JSON.stringify(l.map(x => x.detalle)));
    for (let i = 0; i < 4; i++) await pedirCodigo(CORREO.a);
    ok(await cuantasAct(`tipo = 'portal_codigos' and usuario = '${ua}'`) === 1, 'y no otro hasta el décimo');
    await pedirCodigo(CORREO.a);
    l = await act(`tipo = 'portal_codigos' and usuario = '${ua}'`);
    ok(l.length === 2 && +l[1].detalle.n === 10, 'al décimo, otro', JSON.stringify(l.map(x => x.detalle)));
    for (let i = 0; i < 5; i++) await pedirCodigo(CORREO.k);
    l = await act(`tipo = 'portal_codigos' and usuario = '${uk}'`);
    ok(l.length === 1 && l[0].detalle.dueno === true, 'también avisa de los códigos pedidos para la cuenta de Kevin', JSON.stringify(l.map(x => x.detalle)));
    // un fallo dentro del disparador nunca para la entrada: queda apuntado
    await sql('alter table mesa.portal_aparatos rename to portal_aparatos_roto');
    try {
      e = await entrarCon(CORREO.a, FFL);
      ok(e.ok && e.json && e.json.access_token, 'con el registro roto, la clienta entra igual', e.text);
      l = await act(`tipo = 'portal_fallo' and usuario = '${ua}'`);
      ok(l.length === 1 && l[0].detalle.donde === 'entrada', 'y el fallo queda apuntado', JSON.stringify(l));
    } finally { await sql('alter table mesa.portal_aparatos_roto rename to portal_aparatos'); }
    const t = await sql(`select count(*)::int as n from pg_trigger where tgname in ('mesa_portal_sesion', 'mesa_portal_codigo') and not tgisinternal`);
    ok(+t[0].n === 2, 'los dos disparadores están puestos', JSON.stringify(t));
  }

  console.log('Nadie más que Kevin: esquema por REST');
  const g = await gestion(`projects/${P.ref}/postgrest`);   // su respuesta lleva secretos: solo se mira db_schema
  ok(g.ok && g.json && typeof g.json.db_schema === 'string' && !g.json.db_schema.split(',').map(v => v.trim()).includes('mesa') && g.json.jwt_secret === '[clave]',
    'el esquema mesa no está entre los de la API (y pedir tapa el jwt_secret de esa respuesta)', g.ok ? '' : String(g.status));
  for (const [quien, h, guardar] of [['la clienta', cab(P.publica, ka), true], ['la clave pública', cab(P.publica), true], ['la clave secreta', cab(S), false]])
    for (const t of ['registros', 'historial', 'turno', 'ajustes', 'actividad', 'dispositivos', 'buzon', 'archivos', 'archivos_clientes', 'espejo']) {
      r = await pedir(`${P.url}/rest/v1/${t}?select=*`, { headers: { ...h, 'Accept-Profile': 'mesa' } }); if (guardar) ajeno.push(r.text);
      ok(!r.ok, `${quien}: ${t} con Accept-Profile: mesa, no`, `${r.status} ${r.text}`);
      r = await pedir(`${P.url}/rest/v1/${t}?select=*`, { headers: h }); if (guardar) ajeno.push(r.text);
      ok(!r.ok, `${quien}: ${t} sin perfil, no`, `${r.status} ${r.text}`);
    }
  r = await pedir(`${P.url}/rest/v1/actividad`, { method: 'POST', headers: { ...cab(P.publica, ka), 'Content-Profile': 'mesa', 'Content-Type': 'application/json' }, body: { tipo: 'intruso' } });
  ajeno.push(r.text); ok(!r.ok && !(await cuantasAct(`tipo = 'intruso'`)), 'la clienta no escribe en actividad', `${r.status} ${r.text}`);

  // SF70 («Sin frontera», lote 4, D-846): el buzón. Finanzas deja y mira con la sesión de Kevin, sin aparato; toma y resuelve quien tiene la Mesa
  console.log('El buzón: lo que Finanzas pide a la Mesa (esquema 12, D-846)');
  {
    const V = '5.33', id = c => `prueba-bz-${RUN}-${c}`, TK = c => `prueba-tk${RUN}${c}`;
    const pet = (c, op, desde = V) => ({ id: id(c), desde, op });
    const dejar = (...l) => K('mesa_buzon_dejar', { peticiones: l }), ver = a => K('mesa_buzon_ver', a || {});
    const mias = l => (l || []).filter(x => x.id.startsWith(`prueba-bz-${RUN}-`)), de = (l, c) => (l || []).find(x => x.id === id(c));
    const coger = async (d, app = V) => { const n = +(await sql('select numero from mesa.turno where id'))[0].numero; const y = await K('mesa_turno_reclamar', { dispositivo: d, visto: n, app, forzar: true }); if (!bien(y) || !y.json.tuyo) throw new Fallo('no se pudo coger la Mesa: ' + y.text); return +y.json.turno; };
    const antes = await ver({ breve: true }), N0 = bien(antes) ? +antes.json.cuantas : NaN;
    ok(bien(antes) && Number.isFinite(N0) && antes.json.epoca === (await sql('select epoca from mesa.ajustes where id'))[0].epoca && !('esperan' in antes.json), 'mirar en breve: cuántas esperan, la época y nada más', antes.text);

    r = await dejar(pet('a1', { campo: 'tareaTexto', slot: TK('a'), valor: 'uno', visto: { v: 'cero' } }), pet('b1', { campo: 'tareaFecha', slot: TK('b'), valor: '2027-01-02' }), pet('a2', { campo: 'tareaTexto', slot: TK('a'), valor: 'dos' }));
    ok(bien(r) && +r.json.nuevas === 3 && r.json.peticiones.map(x => x.estado).join() === 'espera,espera,espera' && r.json.peticiones.every((x, i, l) => !i || +x.n > +l[i - 1].n) && r.json.peticiones[0].op.visto.v === 'cero' && +r.json.peticiones[0].hace >= 0,
      'Finanzas deja tres de una vez, sin decir aparato: esperan, en el orden de la lista y con su «op» tal cual', r.text);
    r = await dejar(pet('a1', { campo: 'tareaTexto', slot: TK('a'), valor: 'uno', visto: { v: 'cero' } }), pet('a3', { campo: 'avisoCosa', slot: 'tar|' + TK('a'), valor: { cuando: [] } }));
    ok(bien(r) && +r.json.nuevas === 1 && +(await sql(`select count(*) as n from mesa.buzon where id = '${id('a1')}'`))[0].n === 1, 'dejar otra vez una que ya estaba no la repite (entra solo la nueva)', r.text);
    r = await dejar(pet('nada', { campo: 'tareaTexto', slot: TK('n'), valor: 'x' }), pet('a1', { campo: 'tareaTexto', slot: TK('a'), valor: 'otra cosa' }));
    ok(rech(r, 'forma', 409) && !(await sql(`select 1 from mesa.buzon where id = '${id('nada')}'`)).length, 'el mismo id con otra cosa dentro: rechazo, y no entra ninguna de la lista', r.text);
    const masDe = c => ({ id: id(c), desde: V, op: { campo: 'tareaTexto', slot: TK('m'), valor: 'x' } });
    for (const [txt, l] of [['sin lista', null], ['un objeto', {}], ['la lista vacía', []], ['sin id', [{ desde: V, op: { campo: 'tarea', slot: 'x' } }]], ['un id corto', [{ ...masDe('m'), id: 'corto' }]], ['sin versión', [{ id: id('m'), op: masDe('m').op }]],
      ['una versión rara', [{ ...masDe('m'), desde: 'última' }]], ['sin op', [{ id: id('m'), desde: V }]], ['op que es una lista', [{ ...masDe('m'), op: [] }]], ['sin campo', [{ ...masDe('m'), op: { slot: 'x', valor: 1 } }]], ['un campo con símbolos', [{ ...masDe('m'), op: { campo: "x';--", slot: 'x' } }]],
      ['sin slot', [{ ...masDe('m'), op: { campo: 'tarea', valor: 1 } }]], ['un slot vacío', [{ ...masDe('m'), op: { campo: 'tarea', slot: '' } }]], ['un null en la lista', [null]], ['un id repetido en la lista', [masDe('m'), masDe('m')]]]) {
      r = await K('mesa_buzon_dejar', { peticiones: l }); ok(rech(r, 'forma', 400), `dejar ${txt}: «forma»`, `${r.status} ${r.text}`);
    }
    r = await dejar(...Array.from({ length: 201 }, (_, i) => masDe('t' + i))); ok(rech(r, 'tope', 413), 'más de 200 de una vez: «tope»', r.text);
    r = await dejar({ ...masDe('g'), op: { campo: 'tareaDetalles', slot: TK('m'), valor: 'x'.repeat(262200) } }); ok(rech(r, 'tope', 413), 'una de más de 256 KB: «tope»', r.text);
    ok(!(await sql(`select 1 from mesa.buzon where id like '${id('m')}%' or id like '${id('t')}%' or id like '${id('g')}%'`)).length, 'y de nada de eso queda nada');

    r = await ver({ ids: [id('b1'), id('nadie-la-dejo')] });
    ok(bien(r) && mias(r.json.esperan).map(x => x.id).join() === ['a1', 'b1', 'a2', 'a3'].map(id).join() && +r.json.cuantas === N0 + 4 && +r.json.hace >= 0 && +r.json.versiones[V] - (+antes.json.versiones[V] || 0) === 2 && r.json.pedidas.length === 1 && r.json.pedidas[0].id === id('b1') && !mias(r.json.rechazadas).length,
      'otro aparato las ve todas, en orden, con su hora, y cuántas cosas pide cada versión (de cada una, su primera); de las pedidas por id, solo la que existe', r.text);
    r = await ver({ ids: Array.from({ length: 501 }, () => 'x') }); ok(rech(r, 'tope', 413), 'más de 500 ids: «tope»', r.text);

    let TB = await coger(DB), TV = TB;
    const tomar = (d, t, app = V, limite) => K('mesa_buzon_tomar', { dispositivo: d, turno: t, app, ...(limite ? { limite } : {}) }), hecho = (d, t, l, app = V) => K('mesa_buzon_hecho', { dispositivo: d, turno: t, app, hechas: l });
    for (const [txt, d, t] of [['otro aparato', DA, TB], ['un turno de antes', DB, TB - 1]]) {
      r = await tomar(d, t); ok(rech(r, 'turno', 423) && +r.json.error.turno === TB, `tomar con ${txt}: «turno»`, r.text);
      r = await hecho(d, t, [{ id: id('a1'), ok: true }]); ok(rech(r, 'turno', 423) && de((await ver()).json.esperan, 'a1'), `y decir que está hecha, igual: sigue esperando`, r.text);
    }
    r = await tomar(DB, null); ok(rech(r, 'forma', 400), 'tomar sin turno: «forma»', r.text);
    r = await tomar(DB, TB, 'x'); ok(rech(r, 'forma', 400), 'ni con una versión mal escrita', r.text);
    r = await tomar(DB, TB);
    ok(bien(r) && mias(r.json.peticiones).map(x => x.id).join() === [id('a1'), id('b1')].join() && +r.json.cuantas === N0 + 4,
      'quien tiene la Mesa toma la primera de cada tarea; las de detrás de la misma (también su aviso) esperan', r.text);
    const r2 = await tomar(DB, TB); ok(bien(r2) && JSON.stringify(mias(r2.json.peticiones).map(x => x.id)) === JSON.stringify(mias(r.json.peticiones).map(x => x.id)), 'tomarlas no cambia nada: tomadas otra vez, son las mismas');
    r = await tomar(DB, TB, V, 1); ok(bien(r) && r.json.peticiones.length === 1, 'y de una en una, si se pide', r.text);
    for (const [txt, l] of [['nada', []], ['algo que no es una lista', 5], ['sin decir si entró', [{ id: id('a1') }]], ['«ok» que no es sí o no', [{ id: id('a1'), ok: 'sí' }]], ['una respuesta que es un texto', [{ id: id('a1'), ok: true, respuesta: 'bien' }]], ['un null', [null]]]) {
      r = await hecho(DB, TB, l); ok(rech(r, 'forma', 400), `decir cómo acabó con ${txt}: «forma»`, r.text);
    }
    r = await hecho(DB, TB, [{ id: id('a1'), ok: true, respuesta: { ok: true } }, { id: id('b1'), ok: false, respuesta: { error: 'Esa fecha no vale.' } }, { id: id('nadie-la-dejo'), ok: true }]);
    ok(bien(r) && r.json.resultados.map(x => x.estado).join() === 'hecha,rechazada,no_existe' && +r.json.cuantas === N0 + 2, 'una hecha, una rechazada con su frase y una que no existe', r.text);
    r = await hecho(DB, TB, [{ id: id('a1'), ok: false, respuesta: { error: 'tarde' } }]);
    ok(bien(r) && r.json.resultados[0].estado === 'hecha' && r.json.resultados[0].ya === true, 'decirlo otra vez no cambia cómo acabó', r.text);
    r = await ver({ ids: [id('a1'), id('b1')] });
    ok(bien(r) && de(r.json.pedidas, 'a1').respuesta.ok === true && de(r.json.pedidas, 'a1').resuelta && de(r.json.pedidas, 'b1').respuesta.error === 'Esa fecha no vale.' && mias(r.json.rechazadas).map(x => x.id).join() === id('b1') && de(r.json.rechazadas, 'b1').vista === false,
      'Finanzas ve cómo acabó cada una; la rechazada, sin ver', r.text);
    r = await dejar(pet('a1', { campo: 'tareaTexto', slot: TK('a'), valor: 'uno', visto: { v: 'cero' } }));
    ok(bien(r) && +r.json.nuevas === 0 && r.json.peticiones[0].estado === 'hecha', 'dejar otra vez una ya hecha dice que está hecha y no la repite', r.text);
    r = await ver({ vistas: [id('b1'), id('a2')], ids: [id('b1')] });
    ok(bien(r) && !mias(r.json.rechazadas).length && r.json.pedidas[0].vista === true && !(await sql(`select 1 from mesa.buzon where id = '${id('a2')}' and vista is not null`)).length, '«vista» una rechazada: ya no sale entre las que faltan por ver (una que espera no se marca)', r.text);
    r = await tomar(DB, TB); ok(bien(r) && mias(r.json.peticiones).map(x => x.id).join() === id('a2'), 'hecha la primera, sale la segunda de esa tarea', r.text);

    // una que pide una Mesa más nueva: ni ella ni las de detrás; lo demás sigue
    r = await dejar(pet('c1', { campo: 'tareaRara', slot: TK('c'), valor: 1 }, '9.10'), pet('c2', { campo: 'tareaTexto', slot: TK('c'), valor: 'detrás' }), pet('d1', { campo: 'tareaTexto', slot: TK('d'), valor: 'libre' }));
    r = await tomar(DB, TB);
    ok(bien(r) && mias(r.json.peticiones).map(x => x.id).join() === [id('a2'), id('d1')].join() && +r.json.no_entiende >= 1, 'una que pide una Mesa más nueva no se la lleva, ni la de detrás; las demás, sí', r.text);
    r = await ver({ breve: true }); ok(bien(r) && Object.values(r.json.versiones).reduce((t, x) => t + +x, 0) < +r.json.cuantas && Object.keys(r.json.versiones).some(v => v !== V), '`versiones` cuenta la que tapa y no la que va detrás: con solo esa, nadie coge la Mesa para nada', r.text);
    r = await tomar(DB, TB, '9.9'); ok(bien(r) && !de(r.json.peticiones, 'c1'), '9.9 es más vieja que 9.10 (no se comparan como texto)', r.text);
    r = await tomar(DB, TB, '9.10'); ok(bien(r) && de(r.json.peticiones, 'c1') && !de(r.json.peticiones, 'c2'), 'y la Mesa que la entiende la toma, en su orden', r.text);

    // otra Mesa la quitó a medias: la de antes ya no resuelve; la nueva la vuelve a tomar
    const TA = await coger(DA);
    r = await hecho(DB, TV, [{ id: id('a2'), ok: true }]); ok(rech(r, 'turno', 423), 'la Mesa pasó a otro aparato a medias: el de antes ya no puede decir que está hecha', r.text);
    r = await tomar(DA, TA); ok(bien(r) && de(r.json.peticiones, 'a2'), 'y el nuevo la vuelve a tomar', r.text);
    const dos = await Promise.all([hecho(DA, TA, [{ id: id('a2'), ok: true }]), hecho(DA, TA, [{ id: id('a2'), ok: true }])]);
    ok(dos.every(bien) && dos.filter(x => x.json.resultados[0].ya).length === 1, 'dicho dos veces a la vez, se resuelve una', dos.map(x => x.text).join(' '));
    const iguales = await Promise.all(Array.from({ length: 6 }, () => dejar(pet('e1', { campo: 'tareaTexto', slot: TK('e'), valor: 'a la vez' }))));
    ok(iguales.every(bien) && iguales.reduce((n, x) => n + +x.json.nuevas, 0) === 1, 'la misma, dejada seis veces a la vez: una sola', iguales.map(x => x.text.slice(0, 60)).join(' '));

    // borrar una tarea: la respuesta lleva el registro entero, como estaba arriba
    const rec = { id: TK('z'), txt: 'Para borrar', subs: [{ id: 'st1', txt: 'una' }], ficheros: [{ r: 'foto' }] };
    r = await K('mesa_escribir', { dispositivo: DA, turno: TA, app: V, cambios: [{ almacen: 'tareas', clave: TK('z'), base: null, valor: rec }] });
    const vz = bien(r) ? +r.json.resultados[0].version : null;
    r = await K('mesa_escribir', { dispositivo: DA, turno: TA, app: V, cambios: [{ almacen: 'tareas', clave: TK('z'), base: vz, valor: null }] }); ok(bien(r) && r.json.resultados[0].estado === 'ok', 'la Mesa borra una tarea que Finanzas pidió borrar', r.text);
    await dejar(pet('z1', { campo: 'tareaEliminar', slot: TK('z'), valor: null }), pet('z2', { campo: 'tareaEliminar', slot: TK('nohay'), valor: null }));
    r = await hecho(DA, TA, [{ id: id('z1'), ok: true, respuesta: { ok: true } }, { id: id('z2'), ok: true }]);
    r = await ver({ ids: [id('z1'), id('z2')] });
    ok(bien(r) && JSON.stringify(de(r.json.pedidas, 'z1').respuesta.rec) === JSON.stringify((await sql(`select valor from mesa.historial where almacen = 'tareas' and clave = '${TK('z')}' order by id desc limit 1`))[0].valor)
      && de(r.json.pedidas, 'z1').respuesta.rec.txt === 'Para borrar' && de(r.json.pedidas, 'z1').respuesta.ok === true && !('rec' in de(r.json.pedidas, 'z2').respuesta), 'al borrar, la respuesta trae la tarea entera para poder devolverla (y nada si nunca estuvo)', r.text);

    // lo resuelto, 30 días; lo que espera, siempre
    await sql(`update mesa.buzon set resuelta = now() - interval '31 days' where id = '${id('a1')}'; update mesa.buzon set dejada = now() - interval '90 days' where id = '${id('d1')}'`);
    r = await dejar(pet('f1', { campo: 'tareaTexto', slot: TK('f'), valor: 'poda' }));
    ok(bien(r) && !(await sql(`select 1 from mesa.buzon where id = '${id('a1')}'`)).length && (await sql(`select 1 from mesa.buzon where id = '${id('d1')}' and estado = 'espera'`)).length === 1, 'lo resuelto hace más de 30 días se quita al dejar otra; lo que espera, nunca', r.text);

    // nadie más que Kevin
    const n0 = +(await sql('select count(*) as n from mesa.buzon'))[0].n, foto0 = JSON.stringify(await sql(`select id, estado, vista is not null as v from mesa.buzon where id like 'prueba-bz-${RUN}-%' order by n`));
    for (const [fn, args] of [['mesa_buzon_dejar', { peticiones: [pet('intrusa', { campo: 'tareaTexto', slot: TK('i'), valor: 'x' })] }], ['mesa_buzon_ver', { ids: [id('b1')], vistas: [id('b1')] }], ['mesa_buzon_tomar', { dispositivo: DA, turno: TA, app: V }], ['mesa_buzon_hecho', { dispositivo: DA, turno: TA, app: V, hechas: [{ id: id('d1'), ok: false }] }]]) {
      r = await A(fn, args); ok(rech(r, 'permiso', 403) && Object.keys(r.json).length === 2 && Object.keys(r.json.error).length === 3, `la clienta: ${fn} da «permiso» (403) y nada más`, `${r.status} ${r.text}`);
      r = await NAD(fn, args); ok(rech(r, 'permiso', 403), `quien no es de nadie: ${fn}, igual`, `${r.status} ${r.text}`);
      r = await N(fn, args); ok(!r.ok && es(r, 401), `la clave pública: ${fn} no llega (401)`, `${r.status} ${r.text}`);
    }
    ok(+(await sql('select count(*) as n from mesa.buzon'))[0].n === n0 && JSON.stringify(await sql(`select id, estado, vista is not null as v from mesa.buzon where id like 'prueba-bz-${RUN}-%' order by n`)) === foto0, 'y el buzón sigue igual');
    const exige = (await sql('select exigir_codigo as e from public.ajustes_entrada where id'))[0];
    r = await rpcDe(await entrar(CORREO.k))('mesa_buzon_dejar', { peticiones: [pet('sincodigo', { campo: 'tareaTexto', slot: TK('i'), valor: 'x' })] });
    ok(exige && exige.e ? rech(r, 'verificacion', 401) && !(await sql(`select 1 from mesa.buzon where id = '${id('sincodigo')}'`)).length : bien(r), `Kevin sin el código de su app: ${exige && exige.e ? 'no deja nada' : 'este servidor no lo pide y deja'} (la misma puerta que la Mesa)`, r.text);
    await sql(`delete from mesa.buzon where id like 'prueba-bz-${RUN}-%'`);
    TB = await coger(DA, APP);   // la Mesa, en A y con la versión de estas pruebas, como estaba
  }

  // ---- varios-aparatos · lote 6 · la puerta y quién hizo cada cambio (esquema 15, D-1042, D-1043) ----
  console.log('Una sola puerta: las 22, una a una, para quien no puede');
  const T6 = +(await sql('select numero from mesa.turno where id'))[0].numero;
  {
    const arg = { mesa_turno_pedir: { dispositivo: DB, app: APP }, mesa_turno_no_pedir: { dispositivo: DB }, mesa_turno_ver: { dispositivo: DB }, mesa_turno_latido: { dispositivo: DA, turno: T6, app: APP, cola: 0 }, mesa_turno_reclamar: { dispositivo: DB, visto: T6, app: APP, forzar: true },
      mesa_turno_soltar: { dispositivo: DA, turno: T6 }, mesa_escribir: { dispositivo: DA, turno: T6, app: APP, cambios: [cambio('intruso6', null, 1)] }, mesa_bajar: { desde: 0 }, mesa_actividad: { desde: 0 }, mesa_visto: { dispositivo: DA, avisos: [1] }, mesa_aparato: { dispositivo: DA, aparato: DB, es_mio: false },
      mesa_avisos_aparato: { dispositivo: DA, app: APP, endpoint: null }, mesa_avisos_poner: { dispositivo: DA, turno: T6, app: APP, lista: {}, huella: 'a'.repeat(64) }, mesa_avisos_clave: { dispositivo: DA, app: APP }, mesa_avisos_probar: { dispositivo: DA, app: APP, endpoint: 'https://web.push.apple.com/x' },
      mesa_zernio_eventos: { dispositivo: DA, app: APP, desde: 0 }, mesa_buzon_dejar: { peticiones: [] }, mesa_buzon_ver: { ids: ['prueba-nada'] }, mesa_buzon_tomar: { dispositivo: DA, turno: T6, app: APP }, mesa_buzon_hecho: { dispositivo: DA, turno: T6, app: APP, hechas: [] },
      mesa_archivos_apuntar: { archivos: [] }, mesa_archivos_ver: { huellas: ['a'.repeat(64)] } };
    ok(DE_KEVIN.every(f => arg[f]) && Object.keys(arg).length === 22, 'PU3 las 22 tienen su llamada de prueba');
    const estado = async () => JSON.stringify(await sql(`select (select to_jsonb(t) from mesa.turno t where id) as t, (select count(*) from mesa.registros) as r, (select count(*) from mesa.historial) as h, (select count(*) from mesa.buzon) as b, (select count(*) from mesa.archivos) as a, (select count(*) from mesa.avisos_aparatos) as v,
      (select count(*) from auth.sessions where user_id in ('${uk}', '${ua}', '${un}')) as s`));
    await exigir(true);   // sin el interruptor, Kevin sin su código entra (VA-L5b)
    try {
      const kcer = await otraSesionK(), fuera = await pedir(`${P.url}/auth/v1/logout?scope=local`, { method: 'POST', headers: { ...cab(P.publica, kcer), 'Content-Type': 'application/json' }, body: {} });
      const ksin = await entrar(CORREO.k);   // la última: comprobar un código cierra las sesiones de la cuenta que no lo tienen
      if (!fuera.ok) throw new Fallo('no se pudo cerrar la sesión: ' + fuera.text);
      const e0 = await estado(), a0 = +(await sql('select coalesce(max(id), 0) as m from mesa.actividad'))[0].m;
      const justo = (r, e, mas) => r.status === 200 && r.json && JSON.stringify(Object.keys(r.json).sort()) === JSON.stringify(mas ? ['epoca', 'error', 'ok'] : ['error', 'ok']) && r.json.ok === false && JSON.stringify(Object.entries(r.json.error).sort()) === JSON.stringify(Object.entries(e).sort());
      const quien = [['la clienta', A, { codigo: 'permiso', http: 403, mensaje: 'sin permiso' }, false], ['alguien que no es miembro de nada', NAD, { codigo: 'permiso', http: 403, mensaje: 'sin permiso' }, false],
        ['Kevin sin el código de su app', rpcDe(ksin), { codigo: 'verificacion', http: 401, mensaje: 'falta el código de tu app: escríbelo para seguir' }, true], ['Kevin con la sesión cerrada', rpcDe(kcer), { codigo: 'sesion', http: 401, mensaje: 'la sesión se cerró: entra otra vez' }, true]];
      const todas = await Promise.all(quien.map(async ([, f, e, mas]) => { const mal = []; for (const fn of DE_KEVIN) { const q = await f(fn, arg[fn]); if (!justo(q, e, mas)) mal.push(`${fn} ${q.status} ${q.text.slice(0, 120)}`); } return mal; }));
      quien.forEach(([q, , e], i) => ok(!todas[i].length, `PU3 ${q}: las 22 dan «${e.codigo}», palabra por palabra`, todas[i].join(' · ')));
      const sinS = []; for (const fn of DE_KEVIN) { const q = await N(fn, arg[fn]); if (!(q.status === 401 && q.json && q.json.code === '42501')) sinS.push(`${fn} ${q.status}`); }
      ok(!sinS.length, 'PU3 sin sesión: las 22 no llegan (401)', sinS.join(' · '));
      ok((await estado()) === e0 && !(await fila('intruso6')), 'PU3 y nada ha cambiado: ni el turno, ni los registros, ni el buzón, ni los archivos, ni las sesiones');
      // uno por minuto, aparato, función y código: alguno puede venir de un apartado de justo antes
      const ap = await sql(`select id > ${a0} as nueva, detalle ->> 'codigo' as c, detalle ->> 'funcion' as f, dispositivo as d from mesa.actividad where hora > now() - interval '3 minutes' and tipo = 'rechazo' and usuario = '${uk}'`);
      for (const c of ['verificacion', 'sesion']) { const l = ap.filter(y => y.c === c);
        ok(DE_KEVIN.every(f => l.some(y => y.f === f && y.d === (arg[f].dispositivo || null))) && l.filter(y => y.nueva).length >= 20, `PU3 cada «${c}» queda apuntado con su función y su aparato (sin aparato, las seis que no lo dicen)`, JSON.stringify(l.map(y => y.f + ' ' + y.d)).slice(0, 200)); }
    } finally { await exigir(FOTO.exige === true); }
  }
  console.log('Quién hizo cada cambio');
  {
    const uk2 = await usuario(CORREO.k2); r = await servicio('duenos?on_conflict=user_id', { method: 'POST', body: [{ user_id: uk2 }], prefer: 'resolution=merge-duplicates' }); if (!r.ok) throw new Fallo('segundo dueño: ' + r.text);
    const K2b = rpcDe((await conCodigo(P, await entrar(CORREO.k2))).access_token), de = async (f, cs) => f('mesa_escribir', { dispositivo: DA, turno: T6, app: APP, cambios: cs });
    const reg = async c => (await sql(`select version, valor, usuario from mesa.registros where almacen = '${ALM}' and clave = '${PRE}${c}'`))[0] || null, his = c => sql(`select version, usuario from mesa.historial where almacen = '${ALM}' and clave = '${PRE}${c}' order by version`);
    const baja = async (c, f = K) => { const o = +(await sql(`select orden from mesa.registros where almacen = '${ALM}' and clave = '${PRE}${c}'`))[0].orden, q = await f('mesa_bajar', { desde: o - 1, limite: 1 }); return bien(q) ? q.json.filas[0] : { error: q.text }; };
    r = await de(K, [cambio('q1', null, { t: 'uno' })]); s = await reg('q1'); ok(bien(r) && s && s.usuario === uk, 'PU4 al crear: la cuenta que lo mandó', JSON.stringify(s));
    s = await baja('q1'); ok(s.usuario === uk && Object.keys(s).sort().join() === 'almacen,app,borrado,clave,dispositivo,hora,orden,turno,usuario,valor,version', 'PU4 mesa_bajar lo da, un campo más y los de siempre', JSON.stringify(s));
    r = await de(K2b, [cambio('q1', 1, { t: 'dos' })]); s = await reg('q1'); let hi = await his('q1');
    ok(bien(r) && +s.version === 2 && s.usuario === uk2 && hi.length === 1 && +hi[0].version === 1 && hi[0].usuario === uk, 'PU4 otra cuenta lo cambia: el registro dice la nueva y el historial, quién escribió la de antes', JSON.stringify([s, hi]));
    r = await de(K, [cambio('q1', 2, { t: 'dos' })]); s = await reg('q1'); ok(bien(r) && porClave(r).q1.estado === 'igual' && s.usuario === uk2, 'PU4 mandar lo mismo no cambia de quién es', JSON.stringify(s));
    r = await de(K, [cambio('q1', 1, { t: 'tarde' })]); s = await reg('q1'); ok(bien(r) && porClave(r).q1.estado === 'choque' && s.usuario === uk2, 'PU4 ni un choque', JSON.stringify(s));
    r = await de(K, [cambio('q1', 2, null)]); s = await baja('q1', K2b); ok(bien(r) && s.borrado === true && s.usuario === uk, 'PU4 al borrar: quién lo borró', JSON.stringify(s));
    // lo escrito antes de la columna: vacío, se baja igual y al cambiarlo pasa vacío al historial
    await de(K, [cambio('q2', null, { t: 'viejo' })]); await sql(`update mesa.registros set usuario = null where almacen = '${ALM}' and clave = '${PRE}q2'`);
    s = await baja('q2'); ok('usuario' in s && s.usuario === null && s.valor.t === 'viejo', 'PU4 lo de antes baja igual, sin decir quién', JSON.stringify(s));
    r = await de(K, [cambio('q2', 1, { t: 'nuevo' })]); s = await reg('q2'); hi = await his('q2'); ok(bien(r) && s.usuario === uk && hi.length === 1 && hi[0].usuario === null, 'PU4 y al cambiarlo, el historial no se lo inventa', JSON.stringify([s, hi]));
    r = await K('mesa_escribir', { dispositivo: DA, turno: T6, app: APP, cambios: [{ ...cambio('q3', null, 1), usuario: uk2 }] }); s = await reg('q3'); ok(bien(r) && s && s.usuario === uk, 'PU4 lo que diga quien manda no cuenta: sale de su sesión', JSON.stringify(s) + r.text.slice(0, 120));
    await servicio(`duenos?user_id=eq.${uk2}`, { method: 'DELETE' }); r = await de(K2b, [cambio('q4', null, 1)]); ok(rech(r, 'permiso', 403) && !(await reg('q4')), 'PU4 y si deja de ser dueño, no entra', r.text);
  }
  // ---- fin del lote 6 ----

  // ---- varios-aparatos · lote 7 · el timbre (esquema 16, D-1052, D-1053) ----
  console.log('El timbre: quién lo oye, cuándo suena y qué pasa si se rompe');
  {
    const T7 = +(await sql('select numero from mesa.turno where id'))[0].numero, abiertos = [], ABIERTA = 'mesa_prueba_abierta';
    const hasta = async (f, ms = 15000) => { const t = Date.now(); while (!(await f()) && Date.now() - t < ms) await espera(50); return !!(await f()); };
    const oir = tk => { const x = { oyo: [], entro: 0, no: [] }; x.o = oyente({ url: P.url, publica: P.publica, pase: async () => tk, oye: n => x.oyo.push(n), entra: () => x.entro++, estado: e => { if (e.que === 'fuera') x.no.push(e.motivo); } }); abiertos.push(x.o); return x; };
    const esc = (f, cs, mas = {}) => f('mesa_escribir', { dispositivo: DA, turno: T7, app: APP, cambios: cs, ...mas });
    const fallosT = async () => (await sql(`select detalle from mesa.actividad where tipo = 'timbre_fallo' and id > ${A0} order by id`)).map(x => x.detalle);
    const borraFallos = () => borrarAct(`a.tipo = 'timbre_fallo' and (a.id > ${A0} or a.hora > now() - interval '1 day')`);   // en pruebas; uno de hoy taparía los de aquí (uno al día)
    // el canal, a mano: entra (o no), manda algo y dice lo que le contestan
    const aMano = (tk, tema, { publico = false, manda = true, espera: ms = 0, yaDentro } = {}) => new Promise(fin => {
      const ws = new WebSocket(`${P.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(P.publica)}&vsn=1.0.0`), d = { entra: null, manda: null, oyo: [] }, ya = () => { clearTimeout(t); ws.close(); fin(d); }, t = setTimeout(ya, 8000);
      const di = (event, payload, ref) => ws.send(JSON.stringify({ topic: 'realtime:' + tema, event, payload, ref, join_ref: '1' }));
      ws.onerror = ya; ws.onopen = () => di('phx_join', { config: { private: !publico, broadcast: { self: true, ack: true }, presence: { enabled: false }, postgres_changes: [] }, ...(tk ? { access_token: tk } : {}) }, '1');
      ws.onmessage = e => { const m = JSON.parse(e.data), p = m.payload || {}; if (m.event === 'broadcast') d.oyo.push(p.payload);
        if (m.event !== 'phx_reply') return;
        if (m.ref === '1') { d.entra = p.status === 'ok' ? 'sí' : String((p.response || {}).reason || 'no'); if (manda) di('broadcast', { type: 'broadcast', event: 'cambio', payload: { orden: 999999 } }, '2'); else { if (yaDentro) yaDentro(); setTimeout(ya, ms); } }
        if (m.ref === '2') { d.manda = p.status === 'ok' ? 'sí' : JSON.stringify(p.response); setTimeout(ya, 300); } };
    });
    const porHttp = tk => pedir(`${P.url}/realtime/v1/api/broadcast`, { method: 'POST', headers: { ...cab(P.publica, tk || undefined), 'Content-Type': 'application/json' }, body: { messages: [{ topic: 'mesa', event: 'cambio', payload: { orden: 999998 }, private: true }] } });
    const EL_TIMBRE = (await sql(`select pg_get_functiondef('mesa.timbre(bigint)'::regprocedure) as d`))[0].d;
    const conOtro = async (cambia, f) => { const d = cambia(EL_TIMBRE); if (d === EL_TIMBRE) throw new Fallo('la rotura no cambia nada'); await sql(d); try { await f(); } finally { await sql(EL_TIMBRE); } };
    await borraFallos(); await exigir(true);
    try {
      const kcer = await otraSesionK(); await pedir(`${P.url}/auth/v1/logout?scope=local`, { method: 'POST', headers: { ...cab(P.publica, kcer), 'Content-Type': 'application/json' }, body: {} });
      const ksin = await entrar(CORREO.k);   // la última: comprobar un código cierra las sesiones de la cuenta que no lo tienen
      // dos de Kevin, y nadie más
      const k1 = oir(kk), k2 = oir(kk); ok(await hasta(() => k1.entro && k2.entro, 30000), 'TI2 Kevin, con su código, entra (dos aparatos a la vez)', k1.no.join(' · '));
      const otros = [['la clienta', ka], ['alguien que no es miembro de nada', kn], ['la clave pública, sin sesión', P.publica], ['Kevin sin el código de su app', ksin], ['Kevin con la sesión cerrada', kcer]].map(([q, tk]) => [q, oir(tk)]);
      await hasta(() => otros.every(([, x]) => x.no.length)); for (const [q, x] of otros) ok(!x.entro && /Unauthorized|JWT/.test(x.no[0] || ''), `TI2 ${q}: no entra`, x.entro ? 'ENTRA' : x.no[0]);

      // cuándo suena
      let c0 = await contador(), t0 = Date.now(); r = await esc(K, [cambio('ti1', null, { nombre: SECRETO })]); const t1 = Date.now(); await hasta(() => k1.oyo.length && k2.oyo.length);
      console.log(`   (suena ${Date.now() - t1} ms después de la respuesta; la escritura, ${t1 - t0} ms)`);
      ok(bien(r) && r.json.orden === c0 + 1 && JSON.stringify([k1.oyo, k2.oyo]) === JSON.stringify([[c0 + 1], [c0 + 1]]), 'TI3 una escritura: suena una vez en cada uno, con su número', JSON.stringify([k1.oyo, k2.oyo, r.json && r.json.orden]));
      const m = await sql(`select payload, private, event from realtime.messages where topic = 'mesa' and payload ->> 'orden' = '${c0 + 1}'`);
      ok(m.length === 1 && Object.keys(m[0].payload).sort().join() === 'id,orden' && m[0].private === true && m[0].event === 'cambio', 'TI3 lleva el número de orden y el id del mensaje (lo pone Supabase), y nada más', JSON.stringify(m));
      r = await esc(K, [cambio('ti1', 1, { nombre: SECRETO, v: 2 }), cambio('ti2', null, 1), cambio('ti3', null, 1)]); await hasta(() => k1.oyo.length >= 2); ok(bien(r) && JSON.stringify(k1.oyo.slice(1)) === JSON.stringify([c0 + 4]), 'TI3 un lote de tres (uno cambiado y dos nuevos): una vez, con el último número', JSON.stringify(k1.oyo));
      // lo que no suena
      r = await esc(K, [cambio('ti1', 2, { nombre: SECRETO, v: 2 })]); const rep = porClave(r).ti1.estado; r = await esc(K, [cambio('ti1', 99, 'otro')]); ok(rep === 'igual' && porClave(r).ti1.estado === 'choque', 'TI3 (preparado: uno repetido y un choque)');
      r = await esc(K, [cambio('ti5', null, 1)], { turno: T7 - 1 }); ok(r.json && r.json.ok === false, 'TI3 (y un rechazo)'); await esc(A, [cambio('ti5', null, 1)]);
      await K('mesa_turno_latido', { dispositivo: DA, turno: T7, app: APP, cola: 0 }); await K('mesa_turno_pedir', { dispositivo: DB, app: APP }); await K('mesa_turno_no_pedir', { dispositivo: DB }); await K('mesa_bajar', { desde: 0, limite: 1 });
      r = await K('mesa_buzon_ver', { ids: ['prueba-nada'] }); await K('mesa_buzon_tomar', { dispositivo: DA, turno: T7, app: APP }); await K('mesa_archivos_ver', { huellas: ['a'.repeat(64)] }); ok(bien(r), 'TI3 (y el buzón y los archivos)', r.text.slice(0, 200));
      await sqlIntento(`do $c$ begin perform mesa.timbre(${c0 + 777}); raise exception 'se deshace'; end $c$`);
      // desde fuera, con alguien oyendo
      const [mk, ma, mn, mp] = await Promise.all([aMano(kk, 'mesa'), aMano(ka, 'mesa'), aMano(null, 'mesa'), aMano(ka, 'mesa', { publico: true })]), h = await Promise.all([kk, ka, null].map(porHttp));
      ok(mk.entra === 'sí' && /unauthorized/.test(mk.manda || ''), 'TI4 ni Kevin lo toca desde fuera: solo la base', JSON.stringify(mk)); ok(ma.entra !== 'sí' && ma.manda !== 'sí' && mn.entra !== 'sí' && mn.manda !== 'sí', 'TI4 la clienta y quien no tiene sesión, tampoco', JSON.stringify([ma, mn]));
      // se cierra con una escritura de verdad: lo último que suena es ella, y entre medias no ha sonado nada
      c0 = await contador(); let pd; const enPub = new Promise(f => { pd = f; }), pub = aMano(ka, 'mesa', { publico: true, manda: false, espera: 4000, yaDentro: () => pd() }); await Promise.race([enPub, pub]); r = await esc(K, [cambio('ti6', null, 1)]); await hasta(() => k1.oyo.length >= 3); await espera(700);
      ok(bien(r) && JSON.stringify(k1.oyo.slice(2)) === JSON.stringify([c0 + 1]), 'TI3 no suenan un repetido, un choque, un rechazo, el turno, bajar, mirar el buzón ni los archivos, ni una escritura deshecha; TI4 ni lo que se mande desde fuera, por el canal, por uno abierto o por HTTP', JSON.stringify([k1.oyo, c0 + 1, h.map(x => x.status), mp]));
      const dp = await pub; ok(dp.entra === 'sí' && !dp.oyo.length && mp.entra === 'sí' && mp.manda === 'sí', 'TI4 un canal abierto con el mismo nombre es otro: quien esté en él no oye el timbre', JSON.stringify([dp, mp]));
      ok(otros.every(([, x]) => !x.entro && !x.oyo.length), 'TI2 y nadie más ha oído nada en todo el rato');

      // con una política abierta a todos al lado (la que alguien pondría en el panel, o la de otra app), sigue cerrado; y los demás canales, a lo suyo
      await sql(`drop policy if exists ${ABIERTA} on realtime.messages; create policy ${ABIERTA} on realtime.messages for all to public using (true) with check (true)`);
      try {
        const [a1, n1, s1, a2, n2, k3] = await Promise.all([aMano(ka, 'mesa'), aMano(null, 'mesa'), aMano(ksin, 'mesa'), aMano(ka, 'prueba-otro'), aMano(null, 'prueba-otro'), aMano(kk, 'mesa')]);
        ok([a1, n1, s1].every(x => /^Unauthorized/.test(x.entra || '') && x.manda !== 'sí') && k3.entra === 'sí' && k3.manda !== 'sí', 'TI4 con una política abierta a todos al lado: ni la clienta, ni sin sesión, ni Kevin sin su código entran; y nadie lo toca', JSON.stringify([a1, n1, s1, k3]));
        ok([a2, n2].every(x => x.entra === 'sí' && x.manda === 'sí'), 'TI4 y otro canal funciona como si esto no estuviera', JSON.stringify([a2, n2]));
      } finally { await sql(`drop policy if exists ${ABIERTA} on realtime.messages`); }

      // se corta y vuelve; lo perdido se baja
      c0 = await contador(); let e1 = k1.entro; const oy = k1.oyo.length; k1.o.cortar(); r = await esc(K, [cambio('ti7', null, { v: 'mientras no estaba' })]); ok(await hasta(() => k1.entro > e1), 'TI5 si se corta, vuelve a entrar solo', k1.no.join(' · '));
      r = await K('mesa_bajar', { desde: c0 }); ok(bien(r) && r.json.filas.some(x => x.clave === PRE + 'ti7'), 'TI5 y lo que se perdió está al bajar desde donde se quedó');
      c0 = await contador(); await esc(K, [cambio('ti8', null, 1)]); ok(await hasta(() => k1.oyo.includes(c0 + 1)), 'TI5 y vuelve a oír', JSON.stringify(k1.oyo.slice(oy)));
      await k1.o.renovar(); c0 = await contador(); await esc(K, [cambio('ti9', null, 1)]); ok(await hasta(() => k1.oyo.includes(c0 + 1)), 'TI5 y con el pase renovado, también');

      // roto, la escritura acaba bien y queda apuntado
      ok(!(await fallosT()).length, 'TI6 hasta aquí, ni un fallo apuntado', JSON.stringify(await fallosT()));
      const entera = async (c, txt) => { const o = await contador(), tt = Date.now(); r = await esc(K, [cambio(c, null, 1)]); const ms = Date.now() - tt, f = await fila(c); ok(bien(r) && r.json.orden === o + 1 && f && +f.orden === o + 1 && ms < 5000, `TI6 ${txt}: la escritura acaba bien (${ms} ms)`, r.text.slice(0, 200)); return o + 1; };
      const callo = async n7 => { await espera(700); return !k1.oyo.includes(n7); };
      const cerrojo = sql(`do $c$ begin lock table realtime.messages in access exclusive mode; perform pg_sleep(4); end $c$`); await espera(1200);
      let n7 = await entera('tir1', 'con la tabla de mensajes cogida por otro'); await cerrojo; let fl = await fallosT(); ok((await callo(n7)) && fl.length === 1 && fl[0].codigo, 'TI6 no suena, y queda apuntado una vez', JSON.stringify(fl));
      await conOtro(d => d.replace('realtime.send(', 'realtime.no_existe('), async () => { n7 = await entera('tir2', 'sin la función de Supabase'); ok((await callo(n7)) && (await fallosT()).length === 1, 'TI6 otro fallo el mismo día no llena la actividad'); await borraFallos(); await entera('tir3', 'igual, otro día'); fl = await fallosT(); ok(fl.length === 1 && fl[0].codigo === '42883', 'TI6 y dice qué pasó', JSON.stringify(fl)); });
      await borraFallos(); await conOtro(d => d.replace(`, 'mesa', true)`, `, null, null)`), async () => { await entera('tir4', 'si Supabase no deja el mensaje y se lo calla'); fl = await fallosT(); ok(fl.length === 1 && /no ha dejado el mensaje/.test(fl[0].error), 'TI6 se nota y queda apuntado', JSON.stringify(fl)); });
      await borraFallos(); await conOtro(d => d.replace('realtime.send(', 'realtime.no_existe(').replace('mesa.apuntar(', 'mesa.no_existe('), async () => { await entera('tir5', 'si tampoco se puede apuntar'); });
      await conOtro(d => d.replace(`timezone('utc', clock_timestamp())`, `'1999-01-01'`), async () => { n7 = await entera('tir6', 'sin el hueco de hoy (nadie conectado en días)'); ok((await callo(n7)) && !(await fallosT()).length, 'TI6 no suena, y no es un fallo'); });
      n7 = await entera('tir7', 'arreglado'); ok((await hasta(() => k1.oyo.includes(n7))) && !(await fallosT()).length, 'TI6 y vuelve a sonar');
    } finally { for (const o of abiertos) o.cerrar(); await exigir(FOTO.exige === true); await borraFallos(); }
  }
  // ---- fin del lote 7 ----

  console.log('Catálogo (solo lectura)');
  const fns = await sql(`select p.proname, p.prosecdef, coalesce(p.proconfig::text, '') as conf, coalesce(p.proacl::text, '') as acl, count(*) over (partition by p.proname) as firmas
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname like 'mesa\\_%'`);
  const siete = ['mesa_turno_ver', 'mesa_turno_pedir', 'mesa_turno_latido', 'mesa_turno_reclamar', 'mesa_turno_soltar', 'mesa_escribir', 'mesa_bajar', 'mesa_actividad'];   // ocho desde el esquema 3 (ver, lote 3)
  // y `mesa_yo`, de esquema.sql (D-262): quién eres para la Mesa y hasta cuándo vale tu código
  siete.push('mesa_visto', 'mesa_aparato');   // diez desde el esquema 6 (D-298, D-299)
  siete.push('mesa_turno_no_pedir');   // esquema 9 (varias ventanas, lote 5, D-566): «Cancelar» retira la petición
  // esquema 7 (los avisos del iPhone, lote 5 de «Mesa 6.0»): cinco de Kevin y tres solo de la función `avisos` (service_role)
  siete.push('mesa_avisos_aparato', 'mesa_avisos_poner', 'mesa_avisos_clave', 'mesa_avisos_probar', 'mesa_zernio_eventos');
  siete.push('mesa_buzon_dejar', 'mesa_buzon_ver', 'mesa_buzon_tomar', 'mesa_buzon_hecho');   // esquema 12 («Sin frontera», lote 4, D-846): el buzón
  siete.push('mesa_archivos_apuntar', 'mesa_archivos_ver');   // esquema 14 («Varios aparatos», lote 5, D-1034, D-1036): de quién es cada archivo
  const deLaFuncion = ['mesa_avisos_tic', 'mesa_avisos_hecho', 'mesa_zernio_guardar', 'mesa_guardia_pasada', 'mesa_guardia_correos_hecho'];   // las dos de la guardia, desde el esquema 8 (D-481)
  deLaFuncion.push('mesa_videos_pendientes', 'mesa_videos_hecho');   // esquema 10 (lote 7 de «Mesa 7.0», D-597): el borrado de los vídeos, solo la función `videos`
  ok(fns.length === 30 && [...siete, ...deLaFuncion, 'mesa_yo'].every(f => fns.some(y => y.proname === f)) && fns.every(y => +y.firmas === 1), 'las 29 funciones mesa_* y mesa_yo, una sola firma cada una', JSON.stringify(fns.map(y => y.proname)));
  ok(fns.every(y => y.prosecdef && y.conf === '{"search_path=\\"\\""}'), "todas security definer con search_path=''", JSON.stringify(fns.map(y => y.conf)));
  // ---- varios-aparatos · lote 6 · lo que tiene puesto la base, no solo el archivo (D-1042) ----
  const puestas = await sql(`select s.nspname || '.' || p.proname as f, p.prosrc as c, coalesce(p.proacl::text, '') as acl, p.prosecdef as definer from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'mesa' or (s.nspname = 'public' and p.proname like 'mesa\\_%') order by 1`);
  const malP = puertaMal(puestas.map(y => [y.f, y.c]));
  ok(!malP.length && DE_KEVIN.every(f => puestas.some(y => y.f === 'public.' + f)), 'PU2 en la base, las 22 entran por la puerta y nada más decide', malP.join(' · '));
  const pta = puestas.filter(y => y.f === 'mesa.puerta');
  ok(pta.length === 1 && !pta[0].definer && !/(^|[{,])(anon|authenticated|service_role)?=X/.test(pta[0].acl) && /postgres=X/.test(pta[0].acl), 'PU2 la puerta no la llama nadie desde fuera', JSON.stringify(pta.map(y => y.acl)));
  ok(fns.filter(y => /(^|[{,])authenticated=X/.test(y.acl)).map(y => y.proname).sort().join() === [...DE_KEVIN, 'mesa_yo'].sort().join(), 'PU2 con una sesión se llaman esas 22 y `mesa_yo`, y ninguna más');
  // ---- fin del lote 6 ----
  const deKevin = fns.filter(y => !deLaFuncion.includes(y.proname)), soloFuncion = fns.filter(y => deLaFuncion.includes(y.proname));
  ok(deKevin.every(y => !/(^|[{,])(anon)?=X/.test(y.acl) && /authenticated=X/.test(y.acl)), 'ninguna ejecutable por anon ni por PUBLIC; sí por authenticated', JSON.stringify(deKevin.map(y => y.acl)));
  ok(soloFuncion.length === 7 && soloFuncion.every(y => !/(^|[{,])(anon|authenticated)?=X/.test(y.acl) && /service_role=X/.test(y.acl)), 'las de la función: solo service_role (ni anon, ni PUBLIC, ni authenticated)', JSON.stringify(soloFuncion.map(y => y.acl)));
  const usos = await sql(`with roles(rol) as (values ('anon'), ('authenticated'), ('service_role'), ('authenticator')),
      t as (select c.oid, c.relname, c.relkind from pg_class c join pg_namespace s on s.oid = c.relnamespace where s.nspname = 'mesa' and c.relkind in ('r', 'p', 'S'))
    select r.rol || ' usa el esquema' as x from roles r where has_schema_privilege(r.rol, 'mesa', 'usage')
    union all select r.rol || ' ' || t.relname || ' ' || p.p from roles r cross join t
      cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) p(p)
      where t.relkind <> 'S' and has_table_privilege(r.rol, t.oid, p.p)
    union all select r.rol || ' ' || t.relname || ' ' || p.p from roles r cross join t cross join unnest(array['USAGE', 'SELECT', 'UPDATE']) p(p)
      where t.relkind = 'S' and has_sequence_privilege(r.rol, t.oid, p.p)`);
  ok(!usos.length, 'ningún rol de la API usa el esquema mesa ni tiene permisos en sus tablas', JSON.stringify(usos));
  const pols = await sql(`select policyname, permissive from pg_policies where schemaname = 'storage'`);
  const malPol = politicasMal(pols);
  ok(!malPol.length, 'en storage solo políticas archivos_*, mesa_*, videos_* (D-595) y finanzas_* (D-728), sin cambiar ni borrar en mesa ni en originales y con sus tres restrictivas', malPol.join(' · '));
  ok(!(await sql(`select 1 from pg_publication_tables where schemaname = 'mesa'`)).length, 'nada de mesa en las publicaciones de Realtime');
  const polT = await sql(`select policyname, permissive, cmd, roles::text as roles from pg_policies where schemaname = 'realtime' order by policyname`), dice = x => polT.some(y => JSON.stringify(y) === JSON.stringify(x));
  ok(dice({ policyname: 'mesa_timbre_oir', permissive: 'PERMISSIVE', cmd: 'SELECT', roles: '{authenticated}' }) && dice({ policyname: 'mesa_timbre_solo_dueno', permissive: 'RESTRICTIVE', cmd: 'ALL', roles: '{authenticated}' }) && dice({ policyname: 'mesa_timbre_cerrado', permissive: 'RESTRICTIVE', cmd: 'ALL', roles: '{public}' }) && polT.filter(y => /^mesa_/.test(y.policyname)).length === 3 && polT.every(y => /^(mesa|finanzas)_/.test(y.policyname)), 'TI7 las políticas del timbre son las tres, y en el tiempo real no hay otra sin nombre de nadie', JSON.stringify(polT));

  console.log('Almacén mesa');
  const SK = almacen(kk), SA = almacen(ka, true), SN = almacen(null, true);
  r = await SK('POST', `object/mesa/${RUTA}`, { tipo: 'image/jpeg', body: new Uint8Array(JPG) }); ok(r.ok, 'Kevin sube una foto por su huella', r.text);
  r = await SK('POST', `object/mesa/${RUTA}`, { tipo: 'image/jpeg', body: new Uint8Array(JPG) });
  ok(!r.ok && (es(r, 409) || /exist|duplicate/i.test(r.text)), 'subirla otra vez da «ya existe» (supa.subir lo cuenta como subida)', `${r.status} ${r.text}`);
  r = await SK('POST', `object/mesa/${RUTA}`, { tipo: 'image/jpeg', body: new Uint8Array(Buffer.from('otra cosa')), upsert: true }); ok(!r.ok, 'una ruta no se sobrescribe ni con x-upsert', `${r.status} ${r.text}`);
  r = await SK('POST', `object/mesa/${ALM}/foto-${RUN}.jpg`, { tipo: 'image/jpeg', body: new Uint8Array(JPG) }); ok(!r.ok, 'una ruta que no es una huella no entra', `${r.status} ${r.text}`);
  r = await SK('POST', `object/mesa/${sha('suelta' + RUN)}.jpg`, { tipo: 'image/jpeg', body: new Uint8Array(JPG) }); ok(!r.ok, 'ni una sin carpeta de almacén', `${r.status} ${r.text}`);
  r = await SK('POST', `object/mesa/${ALM}/${sha('texto' + RUN)}.pdf`, { tipo: 'text/plain', body: new Uint8Array(Buffer.from('hola')) }); ok(!r.ok, 'ni un tipo que no es foto ni PDF', `${r.status} ${r.text}`);
  r = await SK('GET', `object/authenticated/mesa/${RUTA}`); ok(r.ok, 'Kevin la lee', String(r.status));
  const listaK = async () => { const q = await SK('POST', 'object/list/mesa', { tipo: 'application/json', body: { prefix: ALM, limit: 100 } }); return q.ok && Array.isArray(q.json) ? q.json.map(y => `${ALM}/${y.name}`) : null; };
  ok(((await listaK()) || []).includes(RUTA), 'Kevin la ve al listar');
  r = await SK('DELETE', 'object/mesa', { tipo: 'application/json', body: { prefixes: [RUTA] } });
  ok(((await listaK()) || []).includes(RUTA), 'ni Kevin borra desde la Mesa (sin política de borrar: si hace falta, con la clave secreta)', `${r.status} ${r.text}`);
  // Nadie más que Kevin, en un almacén de la Mesa: ni leer, ni saber si existe, ni listar, ni subir, ni cambiar, ni copiar, ni mover, ni por partes.
  // `ruta0`, un archivo de Kevin; `nohay`, uno que no está; `en`, la carpeta (con su barra) o nada; `lista`, lo que ve Kevin.
  const nadieMas = async (B, { ruta0, nohay, en, lista, mas = [] }) => {
    const prefix = en.replace(/\/$/, ''), destino = `${en}${sha('copia' + RUN)}.jpg`;
    for (const [quien, f, tk] of [['la clienta', SA, ka], ['la clave pública', SN, null], ...mas]) {
      const a = await f('GET', `object/authenticated/${B}/${ruta0}`), b = await f('GET', `object/authenticated/${B}/${nohay}`);
      ok(!a.ok && a.status === b.status && a.text === b.text, `${quien}: no la lee, y una ruta que existe y una que no dan la misma respuesta`, `${a.status} ${b.status}`);
      r = await f('GET', `object/public/${B}/${ruta0}`); ok(!r.ok, `${quien}: ni por la URL pública`, String(r.status));
      r = await f('POST', `object/sign/${B}/${ruta0}`, { tipo: 'application/json', body: { expiresIn: 60 } }); ok(!r.ok, `${quien}: ni la firma`, `${r.status} ${r.text}`);
      r = await f('POST', `object/list/${B}`, { tipo: 'application/json', body: { prefix, limit: 100 } }); ok(!r.ok || (Array.isArray(r.json) && r.json.length === 0), `${quien}: al listar no ve nada`, r.text);
      r = await f('GET', `bucket/${B}`); ok(!r.ok, `${quien}: ni el almacén`, `${r.status} ${r.text}`);
      r = await f('GET', 'bucket'); ok(!r.ok || !(r.json || []).some(y => y && y.id === B), `${quien}: ni en la lista de almacenes`, r.text);
      r = await f('POST', `object/${B}/${en}${sha('intruso' + RUN + quien)}.jpg`, { tipo: 'image/jpeg', body: new Uint8Array(JPG) }); ok(!r.ok, `${quien}: no sube`, `${r.status} ${r.text}`);
      r = await f('DELETE', `object/${B}`, { tipo: 'application/json', body: { prefixes: [ruta0] } });
      ok(((await lista()) || []).includes(ruta0), `${quien}: no borra`, `${r.status} ${r.text}`);
      if (tk) { r = await pedir(`${P.url}/storage/v1/object/${B}/${ruta0}`, { method: 'PUT', headers: { ...cab(P.publica, tk), 'Content-Type': 'image/jpeg' }, body: new Uint8Array(JPG) }); ajeno.push(r.text); ok(!r.ok, `${quien}: no la cambia`, `${r.status} ${r.text}`); }
      for (const [nombre, metodo, ruta, cuerpo] of [
        ['copiarla', 'POST', 'object/copy', { bucketId: B, sourceKey: ruta0, destinationKey: destino }],
        ['copiarla a otro almacén', 'POST', 'object/copy', { bucketId: B, sourceKey: ruta0, destinationBucket: 'fotos', destinationKey: `${CLI.id}/${sha('fuera' + RUN)}.jpg` }],
        ['moverla', 'POST', 'object/move', { bucketId: B, sourceKey: ruta0, destinationKey: destino }],
        ['pedir una URL para subir', 'POST', `object/upload/sign/${B}/${destino}`, {}]]) {
        r = await f(metodo, ruta, { tipo: 'application/json', body: cuerpo }); ok(!r.ok, `${quien}: no puede ${nombre}`, `${r.status} ${r.text}`);
      }
      for (const ruta of [`object/info/${B}/${ruta0}`, `object/info/authenticated/${B}/${ruta0}`, `render/image/authenticated/${B}/${ruta0}`]) {
        r = await f('GET', ruta); ok(!r.ok, `${quien}: ${ruta.split(`/${B}/`)[0]}, no`, `${r.status} ${r.text}`);
      }
      const tus = await f('POST', 'upload/resumable', { h: { 'Tus-Resumable': '1.0.0', 'Upload-Length': String(JPG.length),
        'Upload-Metadata': `bucketName ${Buffer.from(B).toString('base64')},objectName ${Buffer.from(destino).toString('base64')},contentType ${Buffer.from('image/jpeg').toString('base64')}` } });
      let tusOk = tus.ok;
      if (tus.ok && tus.status === 201) {   // si deja empezar, que no deje terminar
        const loc = (await fetch(`${P.url}/storage/v1/upload/resumable`, { method: 'POST', headers: { ...cab(P.publica, tk || undefined), 'Tus-Resumable': '1.0.0', 'Upload-Length': String(JPG.length),
          'Upload-Metadata': `bucketName ${Buffer.from(B).toString('base64')},objectName ${Buffer.from(destino).toString('base64')}` } })).headers.get('location');
        const pt = loc ? await fetch(loc, { method: 'PATCH', headers: { ...cab(P.publica, tk || undefined), 'Tus-Resumable': '1.0.0', 'Upload-Offset': '0', 'Content-Type': 'application/offset+octet-stream' }, body: new Uint8Array(JPG) }) : { ok: false };
        tusOk = pt.ok;
      }
      ok(!tusOk && !((await lista()) || []).includes(destino), `${quien}: tampoco sube por TUS (subida por partes)`, `${tus.status} ${tus.text}`);
    }
  };
  await nadieMas('mesa', { ruta0: RUTA, nohay: NOHAY, en: ALM + '/', lista: listaK });
  ok(((await listaK()) || []).length === 1, 'y en el almacén sigue solo la de Kevin');

  // ---- varios-aparatos · lote 5 · el almacén de originales y de quién es cada archivo (esquema 14, D-1032 a D-1036) ----
  console.log('Almacén originales');
  {
    const SX = almacen(kn, true), B = 'originales', foto = c => Buffer.concat([JPG, Buffer.from(`original-${RUN}-${c}`)]), de = c => `${sha(foto(c))}.jpg`;
    const sube = (b, ruta, bytes, tipo = 'image/jpeg', o = {}) => SK('POST', `object/${b}/${ruta}`, { tipo, body: new Uint8Array(bytes), ...o });
    const lista = async () => { const q = await SK('POST', `object/list/${B}`, { tipo: 'application/json', body: { prefix: '', limit: 1000 } }); return q.ok && Array.isArray(q.json) ? q.json.map(y => y.name) : null; };
    // por partes (TUS), como los subirá la Mesa: cada parte de 6 MB menos la última. Da lo que contesta al empezar y a cada parte
    const porPartes = async (b, ruta, bytes, tipo = 'image/jpeg') => { let va; for (let v = 0; v < 3; v++) { va = await unaVez(b, ruta, bytes, tipo); if (va.at(-1) < 500) break; repetidos++; } return va; };   // una parte no se repite sola: se empieza otra vez
    const unaVez = async (b, ruta, bytes, tipo) => {
      const b64 = x => Buffer.from(x).toString('base64'), h = { ...cab(P.publica, kk), 'Tus-Resumable': '1.0.0' }, va = [];
      const c = await fetch(`${P.url}/storage/v1/upload/resumable`, { method: 'POST', headers: { ...h, 'Upload-Length': String(bytes.length), 'x-upsert': 'false', 'Upload-Metadata': `bucketName ${b64(b)},objectName ${b64(ruta)},contentType ${b64(tipo)}` } });
      await c.text(); va.push(c.status); const donde = c.headers.get('location');
      for (let i = 0; c.ok && donde && i < bytes.length; i += 6291456) {
        const p = await fetch(donde, { method: 'PATCH', headers: { ...h, 'Upload-Offset': String(i), 'Content-Type': 'application/offset+octet-stream' }, body: new Uint8Array(bytes.subarray(i, i + 6291456)) });
        await p.text(); va.push(p.status); if (!p.ok) break;
      }
      return va;
    };
    const O1 = de('uno'), T1 = foto('uno').length;
    const [bk] = await sql(`select public, file_size_limit, allowed_mime_types as tipos from storage.buckets where id = '${B}'`);
    ok(bk && bk.public === false && +bk.file_size_limit === 209715200 && JSON.stringify(bk.tipos) === '["image/jpeg","image/png","image/webp"]', 'AO1 privado, 200 MB por archivo y solo JPEG, PNG y WebP', JSON.stringify(bk));
    r = await sube(B, O1, foto('uno')); ok(r.ok, 'AO2 Kevin sube un original por su huella, sin carpeta', r.text);
    r = await sube(B, O1, foto('uno')); ok(!r.ok && (es(r, 409) || /exist|duplicate/i.test(r.text)), 'AO2 otra vez, «ya existe»', `${r.status} ${r.text}`);
    r = await sube(B, O1, Buffer.from('otra cosa'), 'image/jpeg', { upsert: true }); ok(!r.ok, 'AO2 no se sobrescribe ni con x-upsert', `${r.status} ${r.text}`);
    r = await pedir(`${P.url}/storage/v1/object/${B}/${O1}`, { method: 'PUT', headers: { ...cab(P.publica, kk), 'Content-Type': 'image/jpeg' }, body: new Uint8Array(JPG) }); ok(!r.ok, 'AO2 ni se cambia', `${r.status} ${r.text}`);
    r = await SK('POST', 'object/move', { tipo: 'application/json', body: { bucketId: B, sourceKey: O1, destinationKey: de('movida') } }); ok(!r.ok, 'AO2 ni se mueve', `${r.status} ${r.text}`);
    await SK('DELETE', `object/${B}`, { tipo: 'application/json', body: { prefixes: [O1] } });
    ok(((await lista()) || []).includes(O1), 'AO2 ni la borra Kevin desde la Mesa (y la ve al listar)');
    r = await SK('GET', `object/authenticated/${B}/${O1}`); ok(r.ok, 'AO2 Kevin lo lee', String(r.status));
    for (const [txt, ruta, tipo] of [['con carpeta', `files/${de('c')}`, 'image/jpeg'], ['que no es una huella', `foto-${RUN}.jpg`, 'image/jpeg'], ['en mayúsculas', de('m').toUpperCase().replace('.JPG', '.jpg'), 'image/jpeg'],
      ['de un carácter más', 'a' + de('l'), 'image/jpeg'], ['.heic', de('h').replace('.jpg', '.heic'), 'image/jpeg'], ['.pdf', de('p').replace('.jpg', '.pdf'), 'image/jpeg'], ['sin extensión', de('s').replace('.jpg', ''), 'image/jpeg'],
      ['de un tipo que no es una foto', de('t'), 'application/pdf'], ['HEIC', de('i'), 'image/heic']]) {
      r = await sube(B, ruta, foto(txt), tipo); ok(!r.ok, `AO3 uno ${txt} no entra`, `${r.status} ${r.text}`);
    }
    const grande = Buffer.concat([foto('grande'), Buffer.alloc(6291456 + 1000, 7)]), OG = `${sha(grande)}.png`;
    let va = await porPartes(B, OG, grande, 'image/png'); ok(va.join() === '201,204,204', 'AO4 Kevin sube uno por partes (6 MB y el resto)', va.join());
    va = await porPartes(B, `files/${OG}`, foto('x')); ok(va.at(-1) >= 400, 'AO4 por partes tampoco entra uno con carpeta', va.join());
    va = await porPartes(B, de('pdf'), foto('pdf'), 'application/pdf'); ok(va.at(-1) >= 400, 'AO4 ni uno que no es una foto', va.join());
    console.log('Nadie más, en originales');
    await nadieMas(B, { ruta0: O1, nohay: de('no-hay'), en: '', lista, mas: [['quien no es de nadie', SX, kn]] });
    ok(JSON.stringify(((await lista()) || []).filter(x => [O1, OG].includes(x) || [de('c'), de('t'), de('i'), de('pdf'), de('movida')].includes(x)).sort()) === JSON.stringify([O1, OG].sort()), 'AO4 y en el almacén solo están los dos de Kevin');
    // el tope: 200 MB no caben en el plan de pruebas, así que se ve con un almacén pequeño, igual y con 1 MB
    const PEQ = `originales-tope-${RUN}`, MB1 = 1048576, glob = +((await gestion(`projects/${P.ref}/config/storage`)).json || {}).fileSizeLimit;
    await sql(`insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('${PEQ}', '${PEQ}', false, ${MB1}, array['image/jpeg'])`);
    const conS = (ruta, n) => pedir(`${P.url}/storage/v1/object/${PEQ}/${ruta}`, { method: 'POST', headers: { ...cab(S), 'Content-Type': 'image/jpeg' }, body: new Uint8Array(Buffer.alloc(n, 1)) });
    r = await conS('justo.jpg', MB1); ok(r.ok, 'AO5 en el tope justo, entra (almacén pequeño)', r.text);
    r = await conS('mas.jpg', MB1 + 1); ok(!r.ok, 'AO5 un byte más, no, ni con la clave secreta', r.text);
    if (glob < 209715200) console.log(`  (sin probar aquí: uno de 200 MB de verdad; este proyecto deja ${Math.round(glob / 1048576)} MB por archivo)`);

    console.log('De quién es cada archivo (mesa_archivos_apuntar y mesa_archivos_ver)');
    const h = x => x.slice(0, 64).replace(/^.*\//, ''), C1 = 'prueba-c1', C2 = 'prueba-c2', sh = c => sha(foto(c));
    const ap = l => K('mesa_archivos_apuntar', { archivos: l }), ver = (...l) => K('mesa_archivos_ver', { huellas: l });
    const uno = (c, o = {}) => ({ sha256: sh(c), tam: foto(c).length, almacen: B, ruta: de(c), clientes: [C1], ...o });
    const filaA = async s => (await sql(`select a.*, (select jsonb_agg(c.cliente order by c.cliente) from mesa.archivos_clientes c where c.sha256 = a.sha256) as de from mesa.archivos a where a.sha256 = '${s}'`))[0] || null;
    const cuantos = async () => +(await sql('select count(*) as n from mesa.archivos'))[0].n;
    const fallo = (q, i, codigo) => bien(q) && q.json.archivos[i].ok === false && q.json.archivos[i].codigo === codigo && !!q.json.archivos[i].mensaje;
    const espejos = async () => +(await sql('select count(*) as n from mesa.espejo'))[0].n, esp0 = await espejos();
    const n0 = await cuantos(), objetos = async () => +(await sql(`select count(*) as n from storage.objects where bucket_id = '${B}'`))[0].n, obj0 = (await objetos()) - 2;   // menos los dos de arriba
    r = await ap([uno('falta')]); ok(fallo(r, 0, 'no_esta') && r.json.apuntados === 0 && r.json.fallan === 1 && !(await filaA(sh('falta'))), 'AO6 uno que no está arriba: «no_esta», y no se apunta', r.text);
    r = await ap([uno('uno', { tam: T1 + 1 })]); ok(fallo(r, 0, 'peso') && r.json.archivos[0].arriba === T1 && !(await filaA(sh('uno'))), 'AO6 uno que arriba pesa otra cosa: «peso», con lo que pesa, y no se apunta', r.text);
    r = await ap([uno('uno')]); let f = await filaA(sh('uno')); const llego1 = f && f.llego;
    ok(bien(r) && r.json.apuntados === 1 && r.json.fallan === 0 && r.json.archivos[0].ok === true && r.json.archivos[0].sha256 === sh('uno') && r.json.epoca === (await sql('select epoca from mesa.ajustes where id'))[0].epoca && r.json.hora, 'AO7 uno entero en `originales`: apuntado', r.text);
    ok(f && +f.tam === T1 && f.tipo === 'image/jpeg' && f.almacen === B && f.ruta === O1 && f.llego && f.borrado === null && JSON.stringify(f.de) === JSON.stringify([C1]), 'AO7 con su peso, su tipo, su sitio, cuándo llegó y de quién es', JSON.stringify(f));
    r = await ap([uno('uno', { clientes: [C2, C2] })]); f = await filaA(sh('uno'));
    ok(bien(r) && r.json.apuntados === 1 && JSON.stringify(f.de) === JSON.stringify([C1, C2]) && f.llego === llego1, 'AO8 apuntarlo otra vez con otro cliente lo suma (también repetido en la lista), y llegó cuando llegó', JSON.stringify(f));
    r = await ap([uno('uno', { clientes: [] })]); f = await filaA(sh('uno')); ok(bien(r) && f.de.length === 2, 'AO8 sin clientes, no quita a ninguno', JSON.stringify(f));
    r = await ap([{ sha256: h(OG), tam: grande.length, almacen: B, ruta: OG, clientes: [] }]); f = await filaA(h(OG));
    ok(bien(r) && r.json.apuntados === 1 && f && +f.tam === grande.length && f.tipo === 'image/png' && f.de === null, 'AO9 el que subió por partes, igual; y uno puede no ser de ningún cliente', r.text + JSON.stringify(f));
    // en `mesa`: lo que subió tal cual (una foto pequeña y un PDF); y lo que es solo su copia, no
    const pdf = Buffer.from(`%PDF-1.4 inventado ${RUN}`), RP = `${ALM}/${sha(pdf)}.pdf`, RC = `${ALM}/${sh('copia')}.jpg`, ori = sh('original-de-la-copia');
    await sube('mesa', RP, pdf, 'application/pdf'); await sube('mesa', RC, foto('copia'));
    r = await ap([{ sha256: sha(JPG), tam: JPG.length, almacen: 'mesa', ruta: RUTA, clientes: [C1] }, { sha256: sha(pdf), tam: pdf.length, almacen: 'mesa', ruta: RP, clientes: [C2] }]);
    ok(bien(r) && r.json.apuntados === 2 && (await filaA(sha(JPG))).almacen === 'mesa' && (await filaA(sha(pdf))).tipo === 'application/pdf', 'AO10 lo que subió tal cual se apunta en `mesa`, con su ruta (una foto y un PDF)', r.text);
    r = await ap([{ sha256: ori, tam: foto('copia').length, almacen: 'mesa', ruta: RC, clientes: [C1] }]);
    ok(fallo(r, 0, 'forma') && !(await filaA(ori)), 'AO10 la copia de 2.560 px no pasa por el original: su ruta lleva otra huella', r.text);
    await sube(B, `${sha(JPG)}.jpg`, JPG); await espera(20);
    const antes = await filaA(sha(JPG)); r = await ap([{ sha256: sha(JPG), tam: JPG.length, almacen: B, ruta: `${sha(JPG)}.jpg`, clientes: [C2] }]); f = await filaA(sha(JPG));
    ok(bien(r) && f.almacen === B && f.ruta === `${sha(JPG)}.jpg` && f.llego > antes.llego && JSON.stringify(f.de) === JSON.stringify([C1, C2]), 'AO10 si luego está en `originales`, su sitio es el último comprobado y sus clientes siguen', JSON.stringify(f));
    // uno malo no tira a los demás, y contesta en orden
    await sube(B, de('dos'), foto('dos'));
    r = await ap([uno('falta'), uno('dos'), { nada: 1 }, uno('uno', { tam: 5 })]);
    ok(bien(r) && r.json.apuntados === 1 && r.json.fallan === 3 && r.json.archivos.map(x => x.codigo || 'ok').join() === 'no_esta,ok,forma,peso' && r.json.archivos[2].sha256 === null && !!(await filaA(sh('dos'))), 'AO11 en una lista, cada uno con lo suyo y en su orden: uno malo no tira a los demás', r.text);
    const n1 = await cuantos(), cu = l => Array.from({ length: l }, (_, i) => `prueba-m${i}`);
    const malos = [['un texto', 'hola'], ['nulo', null], ['una lista', []], ['sin huella', uno('uno', { sha256: undefined })], ['la huella en mayúsculas', uno('uno', { sha256: sh('uno').toUpperCase() })], ['la huella con algo detrás', uno('uno', { sha256: sh('uno') + '\n' })], ['una huella que es un patrón', uno('uno', { sha256: '('.repeat(64) })],
      ['el peso en texto', uno('uno', { tam: String(T1) })], ['el peso con decimales', uno('uno', { tam: T1 + 0.5 })], ['el peso 0', uno('uno', { tam: 0 })], ['el peso negativo', uno('uno', { tam: -T1 })], ['un peso enorme', uno('uno', { tam: 1e30 })], ['sin peso', uno('uno', { tam: null })],
      ['otro almacén', uno('uno', { almacen: 'fotos' })], ['sin almacén', uno('uno', { almacen: undefined })], ['la ruta de otra huella', uno('uno', { ruta: de('dos') })], ['la ruta con carpeta en `originales`', uno('uno', { ruta: 'files/' + O1 })], ['la ruta sin carpeta en `mesa`', uno('uno', { almacen: 'mesa' })], ['un PDF en `originales`', uno('uno', { ruta: sh('uno') + '.pdf' })], ['sin ruta', uno('uno', { ruta: null })],
      ['sin decir los clientes', uno('uno', { clientes: undefined })], ['los clientes en texto', uno('uno', { clientes: C1 })], ['un cliente que es un número', uno('uno', { clientes: [7] })], ['un cliente nulo', uno('uno', { clientes: [null] })], ['un cliente vacío', uno('uno', { clientes: [''] })], ['un cliente de 81 letras', uno('uno', { clientes: ['prueba-' + 'a'.repeat(74)] })], ['un cliente con un salto de línea', uno('uno', { clientes: ['prueba-\n'] })], ['51 clientes', uno('uno', { clientes: cu(51) })]];
    r = await ap(malos.map(x => x[1])); const mal = bien(r) ? malos.filter((x, i) => !fallo(r, i, 'forma')).map(x => x[0]) : ['todo'];
    ok(!mal.length && r.json.fallan === malos.length && (await cuantos()) === n1 && (await filaA(sh('uno'))).de.length === 2, `AO12 ${malos.length} maneras de pedirlo mal: «forma» cada una y nada cambia`, mal.join(' · ') + r.text.slice(0, 120));
    r = await ap([uno('dos', { clientes: cu(50) })]); ok(bien(r) && r.json.apuntados === 1 && (await filaA(sh('dos'))).de.length === 51, 'AO12 50 clientes, sí', r.text);
    for (const [txt, v] of [['un objeto', {}], ['vacía', []], ['nula', null], ['un texto', 'x']]) { r = await ap(v); ok(rech(r, 'forma', 400), `AO13 una lista ${txt}: «forma»`, `${r.status} ${r.text}`); }
    const muchos = c => Array.from({ length: c }, (_, i) => uno('falta-' + i));
    r = await ap(muchos(201)); ok(rech(r, 'tope', 413) && r.json.error.maximo === 200 && r.json.error.tiene === 201, 'AO13 201 a la vez: «tope»', r.text.slice(0, 200));
    r = await ap(muchos(200)); ok(bien(r) && r.json.fallan === 200, 'AO13 200, sí', r.text.slice(0, 200));
    const dosV = await Promise.all([ap([uno('dos', { clientes: ['prueba-p1'] }), uno('uno', { clientes: ['prueba-p1'] })]), ap([uno('uno', { clientes: ['prueba-p2'] }), uno('dos', { clientes: ['prueba-p2'] })])]);
    const conP = async c => (await filaA(sh(c))).de.filter(x => /^prueba-p[12]$/.test(x)).length;
    ok(dosV.every(q => bien(q) && q.json.apuntados === 2) && (await conP('uno')) === 2 && (await conP('dos')) === 2, 'AO14 dos aparatos a la vez con las mismas fotos: los dos entran y no se pierde ningún cliente', dosV.map(q => q.text).join(' · '));
    // y de una en una: con otra llamada a medias (aquí, el mismo cerrojo cogido 4 s), la segunda espera; si no, dos listas cruzadas podrían pararse la una a la otra
    const aMedias = sql(`do $c$ begin perform pg_advisory_xact_lock(hashtextextended('mesa.archivos', 0)); perform pg_sleep(4); end $c$`); await espera(1200);
    const t0 = Date.now(); r = await ap([uno('uno')]); ok(bien(r) && Date.now() - t0 > 1500, 'AO14 una llamada espera a la que está a medias', `${Date.now() - t0} ms`); await aMedias;
    ok((await cuantos()) === n0 + 5, 'AO14 y solo están los cinco archivos que de verdad llegaron');

    // ver: lo que dice, y el espejo
    const V = async s => { const q = await ver(s); return bien(q) ? q.json.archivos[0] : { error: q.text }; };
    const espejo = (ruta, tam, s, al = B) => sql(`insert into mesa.espejo (almacen, ruta, tam, sha256, copiado) values ('${al}', '${ruta}', ${tam}, '${s}', '${CUANDO}') on conflict (almacen, ruta) do update set tam = excluded.tam, sha256 = excluded.sha256`);
    r = await ver(sh('uno'), sh('falta'), 'x', h(OG)); f = bien(r) && r.json.archivos.find(x => x.sha256 === sh('uno'));
    ok(bien(r) && r.json.archivos.length === 2 && f && f.tam === T1 && f.tipo === 'image/jpeg' && f.almacen === B && f.ruta === O1 && f.llego && f.borrado === null && f.clientes.length === 4 && f.arriba === true && f.copiado === null && f.copia_mal === false, 'AO15 ver: los apuntados con todo lo suyo; los que no han llegado no salen; sin copia, `copiado` nulo', r.text);
    ok(JSON.stringify(r.json.archivos.find(x => x.sha256 === h(OG)).clientes) === '[]', 'AO15 uno sin clientes, lista vacía');
    await espejo(O1, T1, sh('uno')); f = await V(sh('uno')); ok(Date.parse(f.copiado) === Date.parse(CUANDO) && f.copia_mal === false, 'AO16 en la copia, con su huella y su peso: `copiado` dice cuándo', JSON.stringify(f));
    await espejo(O1, T1, sh('otra')); f = await V(sh('uno')); ok(f.copiado === null && f.copia_mal === true, 'AO16 si lo que se bajó tenía otra huella: no está copiado, y lo dice', JSON.stringify(f));
    await espejo(O1, T1 - 1, sh('uno')); f = await V(sh('uno')); ok(f.copiado === null && f.copia_mal === true, 'AO16 con otro peso, igual', JSON.stringify(f));
    await espejo(RUTA, JPG.length, sha(JPG), 'mesa'); f = await V(sha(JPG)); ok(f.copiado === null && f.copia_mal === false, 'AO16 la copia de otro sitio no cuenta por la suya', JSON.stringify(f));
    await pedir(`${P.url}/storage/v1/object/${B}`, { method: 'DELETE', headers: { ...cab(S), 'Content-Type': 'application/json' }, body: { prefixes: [de('dos')] } });
    f = await V(sh('dos')); ok(f.arriba === false && f.llego, 'AO17 si alguien lo quita del almacén, `arriba` dice que ya no está', JSON.stringify(f));
    await sql(`update mesa.archivos set tam = tam + 1 where sha256 = '${sh('uno')}'`); f = await V(sh('uno')); await sql(`update mesa.archivos set tam = ${T1} where sha256 = '${sh('uno')}'`);
    ok(f.arriba === false, 'AO17 ni si arriba pesa otra cosa que la apuntada', JSON.stringify(f));
    await sql(`update mesa.archivos set borrado = now(), llego = '2026-01-01' where sha256 = '${sh('dos')}'`); await sube(B, de('dos'), foto('dos'));
    f = await V(sh('dos')); ok(!!f.borrado, 'AO17 cuándo se borró, si está puesto', JSON.stringify(f));
    await ap([uno('dos')]); f = await V(sh('dos')); ok(f.borrado === null && f.arriba === true && f.llego > '2026-06', 'AO17 y al volver a llegar, deja de estar borrado y llega otra vez', JSON.stringify(f));
    for (const [txt, v] of [['vacía', []], ['nula', null]]) { r = await K('mesa_archivos_ver', { huellas: v }); ok(rech(r, 'forma', 400), `AO18 ver una lista ${txt}: «forma»`, `${r.status} ${r.text}`); }
    r = await ver(...Array.from({ length: 1001 }, (_, i) => sha('v' + i))); ok(rech(r, 'tope', 413), 'AO18 ver 1.001: «tope»', r.text);
    r = await ver(...Array.from({ length: 999 }, (_, i) => sha('v' + i)), sh('uno')); ok(bien(r) && r.json.archivos.length === 1, 'AO18 ver 1.000, sí', r.text.slice(0, 200));

    // el espejo: nada que pueda llamar la Mesa lo escribe (D-1035)
    const espejo0 = JSON.stringify(await sql(`select * from mesa.espejo where almacen in ('${B}', 'mesa') order by almacen, ruta`));
    await ap([uno('uno'), uno('dos')]); await ver(sh('uno'), sh('dos'));
    ok(JSON.stringify(await sql(`select * from mesa.espejo where almacen in ('${B}', 'mesa') order by almacen, ruta`)) === espejo0, 'AO19 apuntar y ver no tocan el espejo');
    // las que lo nombran y las que llaman a esas: de las que se pueden llamar por la API, solo la que lo lee. Una de la copia, de su usuario y de nadie más, puede (lote 10)
    const nombran = await sql(`with f as (select p.oid, p.oid::regprocedure::text as f, p.proname, p.prosrc, p.pronamespace::regnamespace::text = 'public' or has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')
          or has_function_privilege('service_role', p.oid, 'execute') as api, p.prosrc ~* '(insert\\s+into|update|delete\\s+from|merge\\s+into|truncate)\\s+(only\\s+)?(table\\s+)?mesa\\.espejo' as escribe
        from pg_proc p where p.pronamespace::regnamespace::text !~ '^(pg_|information_schema)'), n as (select * from f where prosrc ~* 'espejo')
      select f, escribe from f where api and (prosrc ~* 'espejo' or exists (select 1 from n where n.oid <> f.oid and not n.api and f.prosrc ~ ('\\m' || n.proname || '\\M')))`);
    ok(nombran.length === 1 && nombran[0].f === 'mesa_archivos_ver(text[])' && nombran[0].escribe === false, 'AO19 nada que se pueda llamar por la API escribe en el espejo: solo lo nombra la que lo lee', JSON.stringify(nombran));
    ok(!(await sql(`select 1 from pg_trigger t where not t.tgisinternal and t.tgrelid in ('mesa.archivos'::regclass, 'mesa.archivos_clientes'::regclass, 'mesa.espejo'::regclass)`)).length, 'AO19 ni un disparador');
    for (const perfil of ['mesa', 'public']) { r = await pedir(`${P.url}/rest/v1/espejo`, { method: 'POST', headers: { ...cab(P.publica, kk), 'Content-Profile': perfil, 'Content-Type': 'application/json' }, body: { almacen: B, ruta: de('falsa'), tam: 1, sha256: sh('falsa'), copiado: CUANDO } }); ok(!r.ok, `AO19 ni Kevin, por la API (${perfil})`, `${r.status} ${r.text}`); }
    for (const [txt, q] of [['archivos: una huella que no lo es', `insert into mesa.archivos (sha256, tam, tipo, almacen, ruta) values ('x', 1, 'image/jpeg', 'originales', 'x.jpg')`], ['archivos: la ruta de otra huella', `insert into mesa.archivos (sha256, tam, tipo, almacen, ruta) values ('${sh('q')}', 1, 'image/jpeg', 'originales', '${de('w')}')`],
      ['archivos: otro almacén', `insert into mesa.archivos (sha256, tam, tipo, almacen, ruta) values ('${sh('q')}', 1, 'image/jpeg', 'videos', '${de('q')}')`], ['archivos: sin ruta', `insert into mesa.archivos (sha256, tam, tipo, almacen) values ('${sh('q')}', 1, 'image/jpeg', 'originales')`], ['clientes: de un archivo que no está', `insert into mesa.archivos_clientes (sha256, cliente) values ('${sh('q')}', 'prueba-x')`],
      ['espejo: sin su huella', `insert into mesa.espejo (almacen, ruta, tam, copiado) values ('prueba', 'x', 1, now())`], ['espejo: sin decir cuándo', `insert into mesa.espejo (almacen, ruta, tam, sha256) values ('prueba', 'x', 1, '${sh('q')}')`]]) ok(!(await sqlIntento(q)).ok, `AO20 ${txt}: la tabla no lo admite`);

    // nadie más que Kevin, y Kevin sin su código
    const todo = async () => JSON.stringify(await sql(`select (select jsonb_agg(a order by a.sha256) from mesa.archivos a) as a, (select jsonb_agg(c order by c.sha256, c.cliente) from mesa.archivos_clientes c) as c`)), todo0 = await todo();
    for (const [fn, args] of [['mesa_archivos_apuntar', { archivos: [uno('uno', { clientes: ['prueba-intruso'] })] }], ['mesa_archivos_ver', { huellas: [sh('uno')] }]]) {
      r = await A(fn, args); ok(rech(r, 'permiso', 403) && Object.keys(r.json).length === 2 && Object.keys(r.json.error).length === 3, `AO21 la clienta: ${fn} da «permiso» (403) y nada más`, `${r.status} ${r.text}`);
      r = await NAD(fn, args); ok(rech(r, 'permiso', 403), `AO21 quien no es de nadie: ${fn}, igual`, `${r.status} ${r.text}`);
      r = await N(fn, args); ok(!r.ok && es(r, 401), `AO21 la clave pública: ${fn} no llega (401)`, `${r.status} ${r.text}`);
      r = await rest(P, 'rpc/' + fn, { method: 'POST', apikey: S, body: args }); ok(!r.ok, `AO21 ni la clave secreta: ${fn}`, `${r.status} ${r.text}`);
    }
    // Kevin sin el código de su app, con el interruptor encendido como en el real (al acabar, como estaba)
    const sinC = await entrar(CORREO.k); await exigir(true);
    try {
      r = await K('mesa_archivos_ver', { huellas: [sh('uno')] }); ok(bien(r), 'AO21 con el código de su app, Kevin sigue entrando', r.text);
      r = await rpcDe(sinC)('mesa_archivos_apuntar', { archivos: [uno('uno', { clientes: ['prueba-sincodigo'] })] }); ok(rech(r, 'verificacion', 401), 'AO21 Kevin sin el código de su app no apunta', r.text);
      r = await rpcDe(sinC)('mesa_archivos_ver', { huellas: [sh('uno')] }); ok(rech(r, 'verificacion', 401), 'AO21 ni ve', r.text);
      r = await almacen(sinC)('GET', `object/authenticated/${B}/${O1}`); ok(!r.ok, 'AO21 ni lee un original', `${r.status} ${r.text}`);
      r = await almacen(sinC)('POST', `object/${B}/${de('sincodigo')}`, { tipo: 'image/jpeg', body: new Uint8Array(foto('sincodigo')) }); ok(!r.ok, 'AO21 ni sube', `${r.status} ${r.text}`);
      ok((await todo()) === todo0, 'AO21 y las tablas siguen igual');
    } finally { await exigir(FOTO.exige); }

    // la restrictiva cierra de verdad: con una política de más, abierta a todos, sigue sin entrar nadie (D-1032)
    await sql(`create policy mesa_originales_prueba_abierta on storage.objects for all to public using (bucket_id = '${B}') with check (bucket_id = '${B}')`);
    try {
      for (const [quien, f2] of [['la clienta', SA], ['quien no es de nadie', SX], ['la clave pública', SN]]) {
        r = await f2('GET', `object/authenticated/${B}/${O1}`); ok(!r.ok, `AO23 con una política abierta a todos, ${quien} sigue sin leer`, `${r.status} ${r.text}`);
        r = await f2('POST', `object/${B}/${de('colado' + quien)}`, { tipo: 'image/jpeg', body: new Uint8Array(foto('colado' + quien)) }); ok(!r.ok, `AO23 ni sube`, `${r.status} ${r.text}`);
        r = await f2('DELETE', `object/${B}`, { tipo: 'application/json', body: { prefixes: [O1] } }); ok(((await lista()) || []).includes(O1), 'AO23 ni borra', `${r.status} ${r.text}`);
      }
    } finally { await sql('drop policy if exists mesa_originales_prueba_abierta on storage.objects'); }

    // lo que apunta la máquina de la copia (esquema 17, D-1084), y la lista con la que sabe qué le falta (tools/copia-nube.mjs)
    {
      const { listaSql } = await import('../tools/copia-nube.mjs');
      const lista = async al => (await sql(`select (${listaSql(al)}) as l`))[0].l, FPDF = `prueba-copia-${RUN}/f.pdf`;
      try {
      for (const q of [[B, de('copia1'), foto('copia1')], ['facturas', FPDF, Buffer.from('%PDF-1.4 uno'), 'application/pdf']]) { r = await sube(...q); if (!r.ok) throw new Fallo(`el almacén de pruebas no guardó ${q[0]}: ${r.status} ${r.text}`); }
      const mios = new Set([de('copia1'), FPDF]), falta = async () => (await lista()).faltan.filter(x => mios.has(x.ruta));
      let l = await falta(); const x1 = l.find(x => x.ruta === de('copia1')), x2 = l.find(x => x.ruta === FPDF);
      ok(l.length === 2 && x1.almacen === B && x1.tam === foto('copia1').length && x2.almacen === 'facturas' && x2.tam === 12 && !(await lista(['mesa'])).faltan.some(x => mios.has(x.ruta)), 'AO25 la lista trae lo que no está en el espejo, con su almacén, su peso y su hora', JSON.stringify(l));
      const apu = async q => (await sql(`select mesa.copia_espejo('${JSON.stringify(q)}'::jsonb) as r`))[0].r, con = (x, s, o) => ({ ...x, sha256: s, ...o }), E1 = con(x1, sh('copia1')), E2 = con(x2, sha(Buffer.from('%PDF-1.4 uno')));
      let z = await apu([con(x1, sh('otra')), con(x1, sh('copia1'), { tam: 5 }), con(x1, sh('copia1'), { visto: '2026-01-01T00:00:00+00:00' }), con(x1, sh('copia1'), { ruta: 'no-esta.jpg' }), con(x1, 'ABC'), con(x1, sh('copia1'), { almacen: 'fotos' }), con(x1, sh('copia1'), { visto: '2026-13-45T00:00:00+00:00' }), con(x1, sh('copia1'), { visto: 'ayer' }), 7, E2]);
      ok(z.ok && z.apuntados === 1 && z.no.map(x => x.codigo).join() === 'huella,peso,cambio,no_esta,forma,forma,forma,forma,forma' && (await falta()).map(x => x.ruta).join() === de('copia1'), 'AO24 no se fía: otra huella, otro peso, otra hora, uno que no está o mal escrito no se apuntan, y no tiran al que va bien', JSON.stringify(z));
      z = await apu([E1]); f = (await sql(`select tam, sha256, copiado > '${x1.visto}'::timestamptz as despues, copiado <= now() as ya from mesa.espejo where almacen = '${B}' and ruta = '${de('copia1')}'`))[0];
      ok(z.apuntados === 1 && !z.no.length && f.sha256 === sh('copia1') && f.despues && f.ya && !(await falta()).length, 'AO24 el bueno queda en el espejo con su huella, y ya no sale en la lista', JSON.stringify([z, f]));
      f = await ap([uno('copia1')]) && await V(sh('copia1')); ok(f.copiado && f.copia_mal === false, 'AO24 y la Mesa lee que está en la copia, comprobado', JSON.stringify(f));
      await sql(`update storage.objects set updated_at = clock_timestamp() where bucket_id = 'facturas' and name = '${FPDF}'`); l = await falta();
      ok(l.length === 1 && l[0].ruta === FPDF && l[0].visto > x2.visto && (await apu([E2])).no[0].codigo === 'cambio' && (await apu([con(l[0], E2.sha256)])).apuntados === 1 && !(await falta()).length, 'AO25 uno que cambió después vuelve a salir, y con la hora vieja no se apunta', JSON.stringify(l));
      for (const [txt, q] of [['vacía', []], ['que no es lista', {}]]) { z = await apu(q); ok(z.ok === false && z.error.codigo === 'forma', `AO24 una lista ${txt}: «forma»`, JSON.stringify(z)); }
      z = await apu(Array.from({ length: 501 }, () => E1)); ok(z.ok === false && z.error.codigo === 'tope', 'AO24 más de 500 de una vez: «tope»', JSON.stringify(z).slice(0, 200));
      const q = (await sql(`select bool_or(has_function_privilege(r, 'mesa.copia_espejo(jsonb)', 'execute')) as alguien, (select prosecdef and proconfig @> array['search_path=""'] from pg_proc where oid = 'mesa.copia_espejo(jsonb)'::regprocedure) as cerrada from unnest(array['anon', 'authenticated', 'service_role']) r`))[0];
      ok(q.alguien === false && q.cerrada === true, 'AO24 no la puede llamar nadie por la API, ni con la clave secreta', JSON.stringify(q));
      } finally {
        for (let i = 0; i < 5; i++) { r = await SK('DELETE', 'object/facturas', { tipo: 'application/json', body: { prefixes: [FPDF] } }); if (r.ok) break; await espera(500); }
        await sql(`delete from mesa.espejo where (almacen = 'facturas' and ruta = '${FPDF}') or (almacen = '${B}' and ruta = '${de('copia1')}')`);
      }
    }

    // la cola de la Mesa de verdad (nube.js y partes.js, tal cual) contra este servidor: por partes, con dos cortes y «cerrando» en medio (D-1062, D-1064)
    console.log('La Mesa sube un original (JT361)');
    {
      const ctx = { console, crypto: globalThis.crypto, TextEncoder, TextDecoder, Promise, JSON, Math, Object, Array, String, Number, Error, TypeError, URL, Response, AbortController, AbortSignal, Date, Blob, File, setTimeout, clearTimeout, setInterval, clearInterval, isFinite, unescape, encodeURIComponent, btoa };
      ctx.window = ctx; vm.createContext(ctx); for (const f of ['cambios.js', 'nube.js', 'partes.js']) vm.runInContext(readFileSync(new URL('../mesa/' + f, import.meta.url), 'utf8'), ctx, { filename: f });
      const bytes = Buffer.concat([foto('mesa'), randomBytes(13 * 1048576)]), s0 = sha(bytes), ruta = `${s0}.jpg`, cola = new Map([['f1', { a: 'files', k: 'f1', t: 1, g: 1 }]]), http = []; let n = 0, ahora = 0;
      const copia = e => ({ ...e }), A = { originales: async () => [...cola.values()].map(copia), ponerOriginal: async (e, x) => { const v = cola.get(e.k); if (!v || v.t !== e.t) return; for (const [k, y] of Object.entries(x)) { if (y == null) delete v[k]; else v[k] = y; } }, quitarOriginal: async e => { const v = cola.get(e.k); if (v && v.t === e.t) cola.delete(e.k); } };
      const red = async (url, op) => { http.push(op.method); if (op.method === 'PATCH') { n++; if (n === 2) throw new TypeError('Failed to fetch'); const x = await fetch(url, op); if (n === 3) { await x.text(); throw new TypeError('Failed to fetch'); } return x; } return fetch(url, op); };   // la segunda parte no sale; de la tercera se pierde la respuesta
      const partes = ctx.MesaPartes.crear({ almacen: B, que: 'los originales', token: async () => kk, proyecto: () => ({ url: P.url, publica: P.publica }), red });
      const abre = () => ctx.NubeNucleo.originales({ almacen: A, reloj: { ahora: () => ahora }, servidor: { rpc: async (fn, x) => (await K(fn, x)).json }, partes: () => partes, puede: () => true, libre: () => true, cambia: () => {}, dice: () => {},
        original: async () => ({ blob: new Blob([bytes], { type: 'image/jpeg' }), sha256: s0, tam: bytes.length, tipo: 'image/jpeg', almacen: B, ruta, clientes: [C1] }) });
      let O = abre(); const vez = async () => { ahora += 3600000; O.tic(); await O.quieta(); };
      await vez(); ok(cola.size === 1 && /^https:/.test(cola.get('f1').donde || '') && http.join() === 'POST,PATCH,PATCH', 'JT361 con la red cortada a mitad, la cola guarda por dónde sigue', http.join());
      O = abre(); await vez(); ok(cola.size === 1 && http.slice(3).join() === 'HEAD,PATCH', 'JT361 al abrir otra vez pregunta por dónde iba; la respuesta de esa parte se pierde', http.join());
      for (let i = 0; i < 3 && cola.size; i++) await vez(); ok(!cola.size && http.filter(x => x === 'POST').length === 1, 'JT361 y acaba sin empezar de nuevo', http.join());
      r = await fetch(`${P.url}/storage/v1/object/authenticated/${B}/${ruta}`, { headers: cab(P.publica, kk) }); ok(r.ok && sha(Buffer.from(await r.arrayBuffer())) === s0, 'JT361 arriba está entero: la misma huella', String(r.status));
      const fl = await filaA(s0); ok(fl && +fl.tam === bytes.length && fl.almacen === B && fl.ruta === ruta && JSON.stringify(fl.de) === JSON.stringify([C1]), 'JT361 y apuntado, con su cliente', JSON.stringify(fl));
      http.length = 0; cola.set('f2', { a: 'files', k: 'f2', t: 2, g: 1 }); O = abre(); await vez(); ok(!cola.size && !http.length, 'JT361 la misma foto otra vez: ni un byte', http.join());
    }

    await limpiarOriginales();
    const queda = { archivos: (await cuantos()) - n0, objetos: (await objetos()) - obj0, espejo: (await espejos()) - esp0, almacen: (await sql(`select 1 from storage.buckets where id = '${PEQ}'`)).length };
    ok(Object.values(queda).every(x => x === 0), 'AO22 lo inventado, fuera: ni un archivo, ni una fila, ni el almacén pequeño', JSON.stringify(queda));
  }


  console.log('La orden de la terminal');
  await servicio('miembros', { method: 'POST', body: { user_id: uk, cliente_id: CLI.id, nombre: 'Kevin Prueba' } });
  w = web('actividad', '1'); let wj = null; try { wj = JSON.parse(w.out); } catch (e) { /* */ }
  await servicio(`miembros?user_id=eq.${uk}`, { method: 'DELETE' });
  ok(w.ok && wj && wj.filas > 0 && wj.actividad.some(l => l.includes(' · ajeno · ana@mesa-pruebas.test')) && wj.actividad.some(l => l.includes(' · rechazo · kevin@mesa-pruebas.test (dueño)')),
    'tools/web.mjs actividad pruebas 1 enseña las filas con la hora de Madrid y quién (también el correo del dueño)', w.out.slice(0, 200));
  ok(wj && (wj.avisos || []).some(l => l.includes('además miembro') && l.includes('kevin@mesa-pruebas.test → ' + CLI.id)), 'y avisa si un dueño es además miembro de un cliente', JSON.stringify(wj && wj.avisos));
  ok(!w.out.includes(SECRETO), 'sin valores de registros');
  w = web('actividad', '91'); ok(!w.ok, 'y no acepta más de 90 días');
  let wr = null; try { execFileSync(process.execPath, [WEB, 'mesa', 'real'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { wr = String(e.stderr || ''); }
  ok(wr && /--si/.test(wr), 'tools/web.mjs mesa real no aplica nada sin --si');
  wr = null; try { execFileSync(process.execPath, [WEB, 'mesa-epoca', 'real'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { wr = String(e.stderr || ''); }
  ok(wr && /--si/.test(wr), 'ni mesa-epoca real');

  console.log('Rastros de Kevin en lo que reciben la clienta, quien no es nadie y la clave pública');
  const todo = ajeno.join('\n');
  for (const v of [PRE, SECRETO, 'uno-c', DA, DB, EPOCA]) ok(!todo.includes(v), `nada de «${v.length > 20 ? v.slice(0, 12) + '…' : v}»`);

  console.log('«No lo reconozco»: todas las sesiones de Kevin se cierran al momento (D-298)');
  const kk2 = await otraSesionK(), K2 = rpcDe(kk2);
  r = await K2('mesa_turno_ver', { dispositivo: DB }); ok(bien(r), 'otra sesión de Kevin (otro aparato) entra', r.text);
  const tnB = +(await sql('select numero from mesa.turno where id'))[0].numero;
  r = await K2('mesa_turno_reclamar', { dispositivo: DB, visto: tnB, app: APP, forzar: true }); ok(bien(r) && r.json.tuyo, 'el aparato B coge la Mesa', r.text);
  const ses0 = +(await sql(`select count(*) as n from auth.sessions where user_id = '${uk}'`))[0].n;
  const sesA = +(await sql(`select count(*) as n from auth.sessions where user_id = '${ua}'`))[0].n;
  const ajenos0 = await cuantasAct(`tipo = 'ajeno' and usuario = '${uk}'`);
  r = await K('mesa_aparato', { dispositivo: DA, aparato: DB, es_mio: false });
  ok(bien(r) && +r.json.sesiones === ses0 && ses0 >= 2, `«No lo reconozco» cierra todas las sesiones de la cuenta (${ses0})`, r.text);
  ok(+(await sql(`select count(*) as n from auth.sessions where user_id = '${uk}'`))[0].n === 0, 'no queda ninguna en auth.sessions');
  ok(+(await sql(`select count(*) as n from auth.sessions where user_id = '${ua}'`))[0].n === sesA, 'las de la clienta siguen igual');
  s = (await sql(`select reconocido is null as sinrec, rechazado is not null as rech from mesa.dispositivos where dispositivo = '${DB}'`))[0];
  ok(s && s.sinrec && s.rech, 'se apunta en ese aparato (rechazado, ya no reconocido)', JSON.stringify(s));
  a1 = await ultimaAct(`tipo = 'aparato_ajeno'`);
  ok(a1 && a1.detalle.aparato === DB && +a1.detalle.sesiones === ses0 && a1.detalle.solto_mesa === true, 'y en la actividad («aparato_ajeno», con cuántas sesiones cerró y que le quitó la Mesa)', JSON.stringify(a1));
  ok(!(await sql('select dispositivo from mesa.turno where id'))[0].dispositivo, 'el aparato que no reconociste ya no tiene la Mesa (al volver, tendrá que reclamarla)');
  for (const [quien, f] of [['esta sesión', K], ['la del otro aparato', K2]]) {
    for (const [fn, args] of [['mesa_turno_ver', { dispositivo: DA }], ['mesa_bajar', { desde: 0, limite: 1 }], ['mesa_actividad', { desde: 0, limite: 1 }], ['mesa_visto', { dispositivo: DA, avisos: [+masivo.id] }]]) {
      r = await f(fn, args); ok(rech(r, 'sesion', 401), `${quien}, con su pase aún sin caducar: ${fn} da «sesion» al momento`, r.text);
    }
  }
  r = await rpcDe(kk2)('mesa_yo'); ok(r.ok && r.json.dueno === true && r.json.valido === false && r.json.sesion === false, 'mesa_yo: dueño, no válido, sesión cerrada', r.text);
  ok((await cuantasAct(`tipo = 'ajeno' and usuario = '${uk}'`)) === ajenos0, 'una sesión cerrada de Kevin nunca queda como «ajeno»');
  r = await rest(P, `clientes?id=eq.${CLI.id}&select=id`, { token: kk2 }); ok(r.ok && Array.isArray(r.json) && r.json.length === 0, 'el portal ya no le enseña nada', r.text);
  r = await almacen(kk2)('POST', 'object/list/mesa', { tipo: 'application/json', body: { prefix: ALM, limit: 100 } }); ok(!r.ok || (Array.isArray(r.json) && r.json.length === 0), 'ni el almacén mesa', r.text);
  r = await rest(P, `clientes?id=eq.${CLI.id}&select=id`, { token: ka }); ok(r.ok && r.json.length === 1, 'la clienta sigue viendo su cliente', r.text);
  const kk3 = await otraSesionK(), K3 = rpcDe(kk3);
  r = await K3('mesa_turno_ver', { dispositivo: DA }); ok(bien(r), 'al volver a entrar (contraseña y código), entra', r.text);
  // el aparato que no reconoció vuelve a coger la Mesa: otro aviso, una vez (D-298)
  const vuelta = async () => { const tn = +(await sql('select numero from mesa.turno where id'))[0].numero; return K3('mesa_turno_reclamar', { dispositivo: DB, visto: tn, app: APP, forzar: true }); };
  const nuevos0 = await cuantasAct(`tipo = 'dispositivo_nuevo' and dispositivo = '${DB}'`);
  r = await vuelta(); a1 = await ultimaAct(`tipo = 'dispositivo_nuevo' and dispositivo = '${DB}'`);
  ok(bien(r) && (await cuantasAct(`tipo = 'dispositivo_nuevo' and dispositivo = '${DB}'`)) === nuevos0 + 1 && a1.detalle.vuelve === true, 'el aparato que no reconociste vuelve: otro aviso «aparato nuevo» (vuelve)', JSON.stringify(a1 && a1.detalle));
  const tnA = +(await sql('select numero from mesa.turno where id'))[0].numero;
  r = await K3('mesa_turno_reclamar', { dispositivo: DA, visto: tnA, app: APP, forzar: true }); ok(bien(r) && r.json.tuyo, 'otro aparato coge la Mesa entre medias', r.text);
  r = await vuelta();
  ok(bien(r) && r.json.tuyo && (await cuantasAct(`tipo = 'dispositivo_nuevo' and dispositivo = '${DB}'`)) === nuevos0 + 1, 'y una sola vez por vuelta (Kevin decide otra vez)', r.text);
}

main().catch(e => { fallos++; console.error(tapar(e instanceof Fallo ? e.message : (e.stack || e))); })
  .finally(async () => {
    await cerrar();
    final();
  });
