#!/usr/bin/env node
// Prueba de Zernio desde el servidor (traspaso C, lote 6: servidor/funciones/zernio.ts, su simulado zernio-falso.ts y la orden
// `zernio` de tools/web.mjs; lecciones 94, 121 y 136; lote 7 de «Mesa 6.0»: subir, post, borrar y cuentas). Node 18+, sin
// dependencias.
// Solo contra el proyecto de PRUEBAS (se niega con el real), con una clave de Zernio inventada (`falsa-…`, nueva en cada pasada) y
// el Zernio simulado: nunca la clave real ni Zernio de verdad. Con usuarios inventados: un Kevin (dueño), una clienta del portal y
// alguien con sesión que no es miembro de nada; y sin sesión.
//   1. La orden, sin red: con `fetch` falso y proyectos, tokens y claves inventados en el entorno, que en pruebas pone una clave
//      inventada (nunca ZERNIO_API_KEY) y el simulado, en el real la de ZERNIO_API_KEY y la dirección real (solo con --si) y nunca
//      el simulado, y que no enseña la clave ni en un error.
//   2. La orden de verdad contra pruebas (despliega las dos funciones y pone los secretos) y que el simulado tiene la inventada.
//   3. La función: Kevin puede presign, schedule (con margen), posts y update, y Zernio recibe lo mismo que mandó, con la clave y
//      sin `publishNow`; se rechaza una fecha sin margen, `publishNow` y cualquier campo que publique ya; los errores de Zernio
//      llegan con su código; ninguna respuesta lleva la clave; los demás reciben un rechazo sin datos; CORS.
//   4. Lo del lote 7: `post` y `cuentas` (solo leer: de cada cuenta, cinco campos), `borrar` (solo en borrador, fallido o
//      programado con margen; Zernio recibe el DELETE solo entonces) y `subir` (la foto en el cuerpo: la sube al almacén del
//      simulado sin la clave y con los mismos bytes; huella, tamaño, tipo y consulta mal, rechazados sin llegar a Zernio; un
//      fallo del almacén, sin su URL firmada). Kevin sin el código de su app, también rechazado: para eso enciende un momento el
//      interruptor `exigir_codigo` y lo deja como estaba. Lo que recibe el simulado lo lee de `mesa.zernio_falso_subidas`
//      (servidor/zernio-pruebas.sql, que aplica `zernio pruebas`) con la clave secreta de pruebas.
//   5. Lo del lote 5 de «Mesa 10.0» (D-717 a D-719; pruebas JM): todo lo anterior por la v2 de Zernio (lo que recibe el simulado,
//      con sus rutas, nombres y filtros; lo que la v2 no deja filtrar, aquí; el cursor; un trabajo 202; la subida confirmada) y,
//      al final, la reserva: con `zernio pruebas --v1` todo vuelve a la v1 de siempre; después, `zernio pruebas` la deja en la v2.
// Al final, también si algo falla o con Ctrl-C, borra sus usuarios, su clienta y su fila de dueño, lo suyo de
// `mesa.zernio_falso_subidas`, devuelve el interruptor del código como estaba y quita las funciones y los secretos de Zernio que no
// estaban antes de empezar (si estaban, quedan con esta pasada: una clave inventada y el simulado).
//   node tests/zernio-servidor.mjs
// Necesita en .env: SUPABASE_ACCESS_TOKEN, SUPABASE_PRUEBAS_REF, SUPABASE_PRUEBAS_PUBLICA y SUPABASE_PRUEBAS_SECRETA, y el esquema
// del portal aplicado en pruebas (`node tools/web.mjs esquema pruebas`). No usa ZERNIO_API_KEY (solo `tapar()` la conoce, para taparla).
import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, copyFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proyecto, rest, cab, pedir, gestion, tapar, clave, usuarioPorCorreo, Fallo } from '../tools/web.mjs';
import { conCodigo } from './codigo-app.mjs';   // Kevin entra con el código de su app (D-262)

if (process.argv.slice(2).some(a => a !== 'pruebas')) { console.error('esta prueba solo corre contra el proyecto de pruebas'); process.exit(1); }
const P = proyecto('pruebas');
if (!P.publica || !P.secreta) { console.error('faltan las claves pública y secreta del proyecto de pruebas en .env'); process.exit(1); }
if (clave('SUPABASE_REF') === P.ref) { console.error('el proyecto de pruebas es el real: esta prueba no corre ahí'); process.exit(1); }

const S = P.secreta;
const WEB = fileURLToPath(new URL('../tools/web.mjs', import.meta.url));
const FN = `${P.url}/functions/v1/zernio`, FALSO = `${P.url}/functions/v1/zernio-falso`;
const sha = t => createHash('sha256').update(t).digest('hex');
const RUN = randomBytes(4).toString('hex');
const CZ = 'falsa-' + randomBytes(16).toString('hex');            // la clave de Zernio inventada de esta pasada
const TROZOS = [CZ.slice(6, 18), CZ.slice(18, 30), CZ.slice(26)];  // una clave cortada a mitad también sería una fuga
const CLI = { id: 'prueba-zernio', nombre: 'Cliente Prueba Zernio' };
const CORREO = { k: 'kevin@zernio-pruebas.test', a: 'ana@zernio-pruebas.test', n: 'nadie@zernio-pruebas.test' };
const CLAVE = 'Pr-' + randomBytes(16).toString('hex');            // solo para estos usuarios inventados; no se imprime
const CUENTA = 'a'.repeat(24), OTRO = 'b'.repeat(24);             // ids de Zernio inventados
const SLUGS = ['zernio', 'zernio-falso'], SECRETOS = ['ZERNIO_API_KEY', 'ZERNIO_BASE', 'ZERNIO_BASE_V2', 'ZERNIO_VERSION', 'ZERNIO_CORS_LOCAL'];

let fallos = 0, n = 0;
const ver = t => tapar(String(t)).split(CZ).join('[clave]');
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra ? ' · ' + ver(extra).slice(0, 300) : '')); } };
const espera = ms => new Promise(f => setTimeout(f, ms));
const fugaDe = t => [CZ, ...TROZOS].some(x => String(t).includes(x));
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const igual = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const PUBLICA_YA = /^(publish|post|send)[_-]?(now|immediately|immediate)$/i;
const llevaPublicarYa = v => Array.isArray(v) ? v.some(llevaPublicarYa) : v && typeof v === 'object' ? Object.entries(v).some(([k, x]) => PUBLICA_YA.test(k) || llevaPublicarYa(x)) : false;
const enMin = m => new Date(Date.now() + m * 60000).toISOString();
// ---- mesa-100 · lote 5 ---- Un post como lo pide la v2 (D-717): `platformSpecificData` pasa a llamarse `platformOptions`.
const aV2 = b => !Array.isArray(b.platforms) ? b : { ...b, platforms: b.platforms.map(p => {
  if (!p || typeof p !== 'object' || !('platformSpecificData' in p)) return p;
  const { platformSpecificData, ...x } = p; return { ...x, platformOptions: platformSpecificData }; }) };
const deLista = r => (bien(r) && r.json.posts.map(p => (p.metadata && p.metadata.falso) || {})) || [];   // lo que recibió el simulado, post a post
const todas = [], ajeno = [];   // todo lo recibido de la función (para buscar la clave) y lo que reciben los demás (para buscar datos)
const MESA = 'https://mesa.uribevisuals.studio';
const MAX_FOTO = 8_000_000;
// Una foto JPEG inventada de n bytes (FF D8 FF E0 …, la pasada y una marca, relleno y FF D9), o con otra cabecera. Cada una es de
// esta pasada (lleva RUN): el principio de su huella está en el nombre que le da la función (mesa-<hora>-<huella 12>.jpg), y con él
// se encuentra y se borra lo que guardó el simulado.
const HUELLAS = new Set();
function foto(n, marca = '', cabeza = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]) {
  const b = Buffer.alloc(n, 0x41);
  Buffer.from(cabeza).copy(b, 0);
  Buffer.from(` ${RUN} ${marca} `).copy(b, cabeza.length);
  b[n - 2] = 0xff; b[n - 1] = 0xd9;
  HUELLAS.add(sha(b).slice(0, 12));
  return b;
}

// ---- 0. Solo las claves nuevas (D-280): la función no lee las heredadas (anon, service_role), apagadas y revocadas ---------------
{
  const f = readFileSync(new URL('../servidor/funciones/zernio.ts', import.meta.url), 'utf8');
  ok(!/SUPABASE_ANON_KEY|SUPABASE_SERVICE_ROLE_KEY|eyJ/.test(f) && /nuevas\('SUPABASE_PUBLISHABLE_KEYS'\)/.test(f), 'zernio.ts lee solo la clave publicable nueva, nunca las heredadas');
}

// ---- 1. La orden, sin red ------------------------------------------------------------------------------------------------
// Un hijo con `fetch` falso (apunta lo que se pide y contesta como la API) y, por si el falso no entrara, proyectos y tokens
// inventados en el entorno: nada sale de este Mac. Devuelve la salida, el código y lo apuntado.
const FREF = { real: 'prueba' + '0'.repeat(10) + 'real', pruebas: 'prueba' + '0'.repeat(11) + 'pru' };
function ordenSinRed(args, env, falla = null) {
  const stub = `
    import { writeSync } from 'node:fs';
    const reg = [], FALLA = ${JSON.stringify(falla)};
    globalThis.fetch = async (url, o = {}) => {
      url = String(url);
      if (!/^https:\\/\\/(api\\.supabase\\.com\\/v1\\/projects\\/(${FREF.real}|${FREF.pruebas})\\/|(${FREF.real}|${FREF.pruebas})\\.supabase\\.co\\/)/.test(url)) {
        reg.push({ fuera: url.slice(0, 60) }); throw new Error('fuera de lo inventado');
      }
      const e = { url, metodo: o.method || 'GET' };
      if (o.body instanceof FormData) e.meta = JSON.parse(o.body.get('metadata'));
      else if (typeof o.body === 'string') { try { e.cuerpo = JSON.parse(o.body); } catch { e.cuerpo = o.body; } }
      reg.push(e);
      if (/\\/secrets$/.test(url) && FALLA) return new Response(JSON.stringify({ message: FALLA }), { status: 400 });
      if (/\\/functions\\/v1\\/zernio$/.test(url)) return new Response('{"ok":false,"error":{"codigo":"sesion","http":401,"mensaje":"sin sesión"}}', { status: 200 });
      if (/\\/database\\/query$/.test(url)) return new Response('[]', { status: 201 });   // la API de gestión da una lista (servidor/zernio-pruebas.sql)
      return new Response('{}', { status: 201 });
    };
    process.on('exit', () => writeSync(1, '\\n@@REG@@' + JSON.stringify(reg) + '\\n'));`;
  const entorno = { ...process.env, SUPABASE_REF: FREF.real, SUPABASE_PRUEBAS_REF: FREF.pruebas, SUPABASE_ACCESS_TOKEN: 'token-inventado-' + RUN,
    SUPABASE_REAL_TOKEN: 'token-inventado-' + RUN, SUPABASE_PUBLICA: 'sb_publishable_inventada', SUPABASE_PRUEBAS_PUBLICA: 'sb_publishable_inventada',
    ZERNIO_PRUEBAS_CLAVE: '', ...env };
  let out = '', codigo = 0;
  try { out = execFileSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(stub), WEB, 'zernio', ...args], { encoding: 'utf8', env: entorno, stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { out = String(e.stdout || '') + String(e.stderr || ''); codigo = e.status || 1; }
  const m = out.match(/@@REG@@(.*)/);   // en un fallo, la salida de error va detrás
  return { out: out.replace(/\n?@@REG@@.*\n?/, '\n'), codigo, reg: m ? JSON.parse(m[1]) : null };
}

function pruebaOrdenSinRed() {
  console.log('La orden de tools/web.mjs, sin red');
  const CEN = 'zk-centinela-' + randomBytes(16).toString('hex');   // hace de ZERNIO_API_KEY de .env
  let o = ordenSinRed(['pruebas'], { ZERNIO_API_KEY: CEN });
  let sec = (o.reg || []).find(e => /\/secrets$/.test(e.url));
  let dep = (o.reg || []).filter(e => /functions\/deploy/.test(e.url)).map(e => `${e.meta.name}:${e.meta.verify_jwt}`);
  const vk = sec && Array.isArray(sec.cuerpo) && (sec.cuerpo.find(x => x.name === 'ZERNIO_API_KEY') || {}).value;
  const vb = sec && Array.isArray(sec.cuerpo) && (sec.cuerpo.find(x => x.name === 'ZERNIO_BASE') || {}).value;
  ok(o.codigo === 0 && sec && vk !== CEN && /^falsa-[0-9a-f]{32}$/.test(vk || ''), 'pruebas: pone una clave inventada nueva, nunca ZERNIO_API_KEY', o.out);
  ok(vb === `https://${FREF.pruebas}.supabase.co/functions/v1/zernio-falso`, 'pruebas: ZERNIO_BASE apunta al Zernio simulado de ese proyecto', vb);
  const vb2 = sec && Array.isArray(sec.cuerpo) && (sec.cuerpo.find(x => x.name === 'ZERNIO_BASE_V2') || {}).value;
  const vv = sec && Array.isArray(sec.cuerpo) && (sec.cuerpo.find(x => x.name === 'ZERNIO_VERSION') || {}).value;
  ok(vb2 === `https://${FREF.pruebas}.supabase.co/functions/v1/zernio-falso/v2` && vv === '2', 'JM8 pruebas: ZERNIO_BASE_V2 apunta a la v2 del simulado y ZERNIO_VERSION es 2', `${vb2} ${vv}`);
  let o1 = ordenSinRed(['pruebas', '--v1'], { ZERNIO_API_KEY: CEN });
  const s1 = (o1.reg || []).find(e => /\/secrets$/.test(e.url));
  ok(o1.codigo === 0 && s1 && (s1.cuerpo.find(x => x.name === 'ZERNIO_VERSION') || {}).value === '1' && /"ZERNIO_VERSION": "1"/.test(o1.out), 'JM8 pruebas --v1: ZERNIO_VERSION 1 (la reserva)', o1.out);
  o1 = ordenSinRed(['pruebas', '--v3'], { ZERNIO_API_KEY: CEN });
  ok(o1.codigo !== 0 && /--v1/.test(o1.out) && o1.reg && o1.reg.length === 0, 'JM8 una opción desconocida se rechaza sin pedir nada', o1.out);
  const vl = sec && Array.isArray(sec.cuerpo) && (sec.cuerpo.find(x => x.name === 'ZERNIO_CORS_LOCAL') || {}).value;
  ok(vl === '1', 'pruebas: ZERNIO_CORS_LOCAL 1 (una copia en 127.0.0.1 o localhost puede llamarla)', vl);
  ok(dep.join() === 'zernio-falso:false,zernio:true', 'pruebas: despliega el simulado (sin JWT) y la función (con JWT), después de los secretos', dep.join());
  // servidor/zernio-pruebas.sql (lote 7): antes del simulado, que guarda en su tabla lo que recibe
  const conSql = r => (r || []).findIndex(e => /\/database\/query$/.test(e.url) && /zernio_falso_subidas/.test(JSON.stringify(e.cuerpo ?? '')));
  const iSql = conSql(o.reg), iFalso = (o.reg || []).findIndex(e => /functions\/deploy/.test(e.url) && e.meta && e.meta.name === 'zernio-falso');
  ok(iSql >= 0 && iFalso > iSql, 'pruebas: aplica servidor/zernio-pruebas.sql antes de desplegar el simulado', `sql ${iSql}, simulado ${iFalso}`);
  ok(!o.out.includes(vk || '@@') && !o.out.includes(CEN) && /"ZERNIO_BASE"/.test(o.out), 'y no enseña la clave');
  o = ordenSinRed(['pruebas'], { ZERNIO_PRUEBAS_CLAVE: CZ });
  sec = (o.reg || []).find(e => /\/secrets$/.test(e.url));
  ok(o.codigo === 0 && sec && sec.cuerpo.find(x => x.name === 'ZERNIO_API_KEY').value === CZ && !o.out.includes(CZ), 'pruebas: con ZERNIO_PRUEBAS_CLAVE inventada, pone esa (sin enseñarla)', o.out);
  const parece = 'sk_live_' + randomBytes(16).toString('hex');
  o = ordenSinRed(['pruebas'], { ZERNIO_PRUEBAS_CLAVE: parece });
  ok(o.codigo !== 0 && /inventada/.test(o.out) && o.reg && o.reg.length === 0 && !o.out.includes(parece), 'pruebas: una ZERNIO_PRUEBAS_CLAVE que no es «falsa-…» se rechaza sin pedir nada', o.out);
  o = ordenSinRed(['pruebas'], { SUPABASE_PRUEBAS_REF: FREF.real });
  ok(o.codigo !== 0 && /real/.test(o.out) && o.reg && o.reg.length === 0, 'pruebas: si el proyecto de pruebas es el real, no despliega el simulado ni pide nada', o.out);
  o = ordenSinRed(['real'], { ZERNIO_API_KEY: CEN });
  ok(o.codigo !== 0 && /--si/.test(o.out) && o.reg && o.reg.length === 0, 'real sin --si: no hace nada', o.out);
  o = ordenSinRed(['real', '--si'], { ZERNIO_API_KEY: CEN });
  sec = (o.reg || []).find(e => /\/secrets$/.test(e.url));
  dep = (o.reg || []).filter(e => /functions\/deploy/.test(e.url)).map(e => `${e.meta.name}:${e.meta.verify_jwt}`);
  ok(o.codigo === 0 && sec && igual(sec.cuerpo, [{ name: 'ZERNIO_API_KEY', value: CEN }, { name: 'ZERNIO_BASE', value: 'https://zernio.com/api/v1' }, { name: 'ZERNIO_BASE_V2', value: 'https://api.zernio.com/v2' }, { name: 'ZERNIO_VERSION', value: '2' }, { name: 'ZERNIO_CORS_LOCAL', value: '0' }]) && sec.url.includes(FREF.real),
    'real con --si: la clave de ZERNIO_API_KEY, las direcciones reales de Zernio (la v1 y la v2, JM8), la v2 encendida y sin CORS para 127.0.0.1 ni localhost', o.out);
  ok(dep.join() === 'zernio:true', 'real: solo la función, nunca el simulado', dep.join());
  ok(conSql(o.reg) < 0, 'real: nunca servidor/zernio-pruebas.sql');
  ok(!o.out.includes(CEN), 'real: no enseña la clave');
  o = ordenSinRed(['real', '--si'], { ZERNIO_API_KEY: 'falsa-' + randomBytes(16).toString('hex') });
  ok(o.codigo !== 0 && /inventada/.test(o.out) && o.reg && o.reg.length === 0, 'real: una clave inventada de pruebas no va al real', o.out);
  o = ordenSinRed(['real', '--si'], { ZERNIO_API_KEY: CEN, SUPABASE_REF: FREF.pruebas });
  ok(o.codigo !== 0 && /pruebas/.test(o.out) && o.reg && o.reg.length === 0 && !o.out.includes(CEN), 'real: si el proyecto real es el de pruebas, la clave no va ahí y no pide nada', o.out);
  o = ordenSinRed(['real'], {});
  ok(o.codigo !== 0 && o.reg && o.reg.length === 0, 'real sin --si, sin clave: tampoco');
  o = ordenSinRed(['real', '--si'], { ZERNIO_API_KEY: CEN }, 'la API repite la clave ' + CEN + ' en su error');
  ok(o.codigo !== 0 && /secretos no entraron/.test(o.out) && !o.out.includes(CEN) && o.out.includes('[clave]'), 'si la API falla repitiendo la clave, el error sale tapado', o.out);
  o = ordenSinRed(['pruebas'], { ZERNIO_PRUEBAS_CLAVE: CZ }, 'la API repite la clave ' + CZ + ' en su error');
  ok(o.codigo !== 0 && !o.out.includes(CZ) && o.out.includes('[clave]'), 'también la inventada', o.out);
}

// ---- Proyecto de pruebas ---------------------------------------------------------------------------------------------------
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
const servicio = (ruta, o = {}) => rest(P, ruta, { ...o, apikey: S });
async function sql(q) {
  const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: q } });
  if (!r.ok) throw new Fallo(`SQL de la prueba (${r.status}): ${r.text}`);
  return r.json || [];
}
// El interruptor del código de la app (D-262): se enciende solo para probar a Kevin sin código, y se deja como estaba.
let CODIGO_ANTES = null;
const interruptor = async si => (await sql(`update public.ajustes_entrada set exigir_codigo = ${!!si} where id returning exigir_codigo;`))[0];
// Lo que guardó el Zernio simulado (servidor/zernio-pruebas.sql), por su nombre o por partes de él: con la clave secreta de pruebas.
async function subidas(dato) {
  const r = await servicio('rpc/zernio_falso_subidas', { method: 'POST', body: { op: 'leer', dato } });
  if (!r.ok || !Array.isArray(r.json)) throw new Fallo(`no se pudo leer lo que guardó el simulado (${r.status}): ${r.text}`);
  return r.json;
}
const nombreDe = url => { try { return decodeURIComponent(String(url).split('/media/')[1] || ''); } catch { return ''; } };

// Lo que había antes (solo nombres: nunca valores de secretos) y la limpieza.
let ANTES = null;
async function nombres() {
  const f = await gestion(`projects/${P.ref}/functions`), s = await gestion(`projects/${P.ref}/secrets`);
  if (!f.ok || !Array.isArray(f.json) || !s.ok || !Array.isArray(s.json)) throw new Fallo(`no se pudo leer funciones y secretos de pruebas (${f.status}, ${s.status})`);
  return { funciones: f.json.map(x => x.slug).filter(x => SLUGS.includes(x)), secretos: s.json.map(x => x.name).filter(x => SECRETOS.includes(x)) };
}
async function limpiarUsuarios() {
  await servicio(`clientes?id=eq.${CLI.id}`, { method: 'DELETE' });
  await servicio(`clientes_borrados?id=eq.${CLI.id}`, { method: 'DELETE' });   // la reserva del id inventado
  for (const c of Object.values(CORREO)) {
    const u = await usuarioPorCorreo(P, c).catch(() => null);
    if (u) { await servicio(`duenos?user_id=eq.${u.id}`, { method: 'DELETE' }); await pedir(`${P.url}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: cab(S) }); }
  }
}
async function quitarLoNuevo() {
  if (!ANTES) return;
  const ahora = await nombres();   // solo los que hay: borrar un secreto que no existe hace fallar el borrado entero
  const sobra = SECRETOS.filter(x => !ANTES.secretos.includes(x) && ahora.secretos.includes(x));
  if (sobra.length) { const r = await gestion(`projects/${P.ref}/secrets`, { method: 'DELETE', body: sobra }); if (!r.ok) throw new Fallo(`no se pudieron quitar los secretos (${r.status}): ${r.text}`); }
  for (const slug of SLUGS.filter(x => !ANTES.funciones.includes(x))) {
    const r = await gestion(`projects/${P.ref}/functions/${slug}`, { method: 'DELETE' });
    if (!r.ok && r.status !== 404) throw new Fallo(`no se pudo quitar la función ${slug} (${r.status}): ${r.text}`);
  }
}
// Lo suyo de mesa.zernio_falso_subidas: lo que lleva la pasada (los borrados, `post/<…-RUN>`) o la huella de una de sus fotos.
let VACIAR = false;
async function vaciarSubidas() {
  if (!VACIAR) return;
  const partes = [RUN, ...HUELLAS];
  const r = await servicio('rpc/zernio_falso_subidas', { method: 'POST', body: { op: 'vaciar', dato: { partes } } });
  if (!r.ok) throw new Fallo(`no se pudo vaciar lo suyo de mesa.zernio_falso_subidas (${r.status}): ${r.text}`);
  const quedan = await subidas({ partes });
  ok(quedan.length === 0, 'al terminar, nada de esta pasada en mesa.zernio_falso_subidas', JSON.stringify(quedan).slice(0, 200));
}
let cerrando = null;
const cerrar = () => cerrando || (cerrando = (async () => {
  try { if (CODIGO_ANTES !== null) await interruptor(CODIGO_ANTES); } catch (e) { fallos++; console.error('interruptor del código: ' + ver(e.message)); }
  try { await vaciarSubidas(); } catch (e) { fallos++; console.error('subidas del simulado: ' + ver(e.message)); }
  try { await limpiarUsuarios(); } catch (e) { fallos++; console.error('limpieza: ' + ver(e.message)); }
  try { await quitarLoNuevo(); } catch (e) { fallos++; console.error('funciones y secretos: ' + ver(e.message)); }
  if (ANTES) {
    try {
      const d = await nombres();
      ok(igual(d.funciones.sort(), [...ANTES.funciones].sort()) && igual(d.secretos.sort(), [...ANTES.secretos].sort()), 'al terminar, las funciones y los secretos de Zernio de pruebas, como estaban', JSON.stringify(d));
    } catch (e) { fallos++; console.error(ver(e.message)); }
  }
})());
process.on('SIGINT', () => { console.log('\nCortado: limpiando el proyecto de pruebas…'); fallos++; cerrar().finally(() => process.exit(130)); });

// Una llamada a la función: el texto tal cual (para buscar la clave, sin pasar por ningún tapado) y su JSON.
async function llamar(tk, cuerpo, o = {}) {
  const h = { ...(o.sinApikey ? {} : { apikey: P.publica }), ...(tk ? { Authorization: 'Bearer ' + tk } : {}), 'Content-Type': 'application/json', ...(o.origen ? { Origin: o.origen } : {}) };
  let r;
  try { r = await fetch(FN + (o.consulta ? '?' + o.consulta : ''), { method: o.metodo || 'POST', headers: h, body: (o.metodo || 'POST') === 'POST' ? (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) : undefined, signal: AbortSignal.timeout(90000) }); }
  catch (e) { return { status: 0, text: 'sin conexión o 90 s sin respuesta: ' + e.message, json: null, acao: null }; }
  return respuesta(r, o);
}
async function respuesta(r, o) {
  const text = await r.text().catch(e => 'respuesta cortada: ' + e.message);
  let json = null; try { json = JSON.parse(text); } catch (e) { /* no es JSON */ }
  todas.push(text); if (o.ajeno) ajeno.push(text);
  return { status: r.status, text, json, acao: r.headers.get('access-control-allow-origin') };
}
// `subir`: la foto tal cual en el cuerpo, con Content-Type image/jpeg y su huella en la consulta (o lo que diga `o`).
async function llamarFoto(tk, bytes, o = {}) {
  const consulta = o.consulta ?? `orden=subir&huella=${o.huella ?? sha(bytes)}`;
  const h = { apikey: P.publica, ...(tk ? { Authorization: 'Bearer ' + tk } : {}), 'Content-Type': o.tipo ?? 'image/jpeg', ...(o.origen ? { Origin: o.origen } : {}) };
  let r;
  try { r = await fetch(`${FN}?${consulta}`, { method: 'POST', headers: h, body: bytes, signal: AbortSignal.timeout(180000) }); }
  catch (e) { return { status: 0, text: 'sin conexión o 180 s sin respuesta: ' + e.message, json: null, acao: null }; }
  return respuesta(r, o);
}
const bien = r => r.status === 200 && r.json && r.json.ok === true;
const rech = (r, codigo, http) => r.status === 200 && r.json && r.json.ok === false && r.json.error && r.json.error.codigo === codigo && (http === undefined || r.json.error.http === http);
const falso = r => (r.json && r.json.post && r.json.post.metadata && r.json.post.metadata.falso) || {};

function web(args, env = {}) {   // la orden de verdad, contra pruebas; su salida no se imprime sin tapar
  try { return { ok: true, out: execFileSync(process.execPath, [WEB, 'zernio', ...args], { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }) }; }
  catch (e) { return { ok: false, out: String(e.stdout || '') + String(e.stderr || e.message) }; }
}

// La función, sin red (mesa-100 · lote 5): cargada en Node con su `Deno` y su `fetch` simulados, para lo que el proyecto de pruebas no
// deja hacer (50 llamadas seguidas de una función a otra del mismo proyecto: a las pocas, la red las corta).
async function pruebaFuncionSinRed() {
  console.log('\nLa función, sin red');
  if (!process.features.typescript) { console.log('  —    sin Node con tipos (23.6 o más): no se prueba aquí'); return; }
  const dir = mkdtempSync(join(tmpdir(), 'zernio-fn-')), mts = join(dir, 'zernio.mts');
  copyFileSync(fileURLToPath(new URL('../servidor/funciones/zernio.ts', import.meta.url)), mts);
  const ENV = { SUPABASE_URL: 'https://inventado.supabase.co', SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: 'sb_publishable_inventada' }),
    ZERNIO_API_KEY: 'k-' + randomBytes(16).toString('hex'), ZERNIO_BASE: 'https://z.inventado/api/v1', ZERNIO_BASE_V2: 'https://z.inventado/v2' };
  let atiende = null, pedidas = 0, sinFin = true;
  const antes = { Deno: globalThis.Deno, fetch: globalThis.fetch };
  globalThis.Deno = { env: { get: (k) => ENV[k] }, serve: (f) => { atiende = f; } };
  globalThis.fetch = async (url) => {
    const u = new URL(String(url));
    if (u.pathname === '/rest/v1/rpc/mesa_yo') return Response.json({ dueno: true, valido: true });
    if (u.host === 'z.inventado' && u.pathname === '/v2/posts') {
      pedidas++;
      // sin `total` y siempre con otra página, o la última a la 3.ª
      const mas = sinFin || pedidas < 3;
      return Response.json({ data: [{ id: randomBytes(12).toString('hex'), status: 'scheduled' }], pagination: { nextCursor: mas ? 'c' + pedidas : null, hasMore: mas } });
    }
    return new Response('no', { status: 599 });
  };
  try {
    await import(pathToFileURL(mts).href);
    const pide = async () => (await atiende(new Request('https://f.inventado/zernio', { method: 'POST', headers: { authorization: 'Bearer abc', 'content-type': 'application/json' },
      body: JSON.stringify({ orden: 'posts', filtros: { account: 'a1' } }) }))).json();
    let j = await pide();
    ok(j.ok === false && j.error.codigo === 'tope' && pedidas === 50, 'JM3 sin el total de la v2 y siempre con otra página: «tope» a las 50 páginas, ni una más (nunca un bucle)', `${pedidas} · ${JSON.stringify(j)}`);
    pedidas = 0; sinFin = false; j = await pide();
    ok(j.ok === true && j.posts.length === 3 && pedidas === 3, 'JM3 y con tres páginas, las tres, hasta que no hay más', `${pedidas} · ${JSON.stringify(j).slice(0, 200)}`);
  } finally { globalThis.Deno = antes.Deno; globalThis.fetch = antes.fetch; rmSync(dir, { recursive: true, force: true }); }
}

async function main() {
  pruebaOrdenSinRed();
  await pruebaFuncionSinRed();

  console.log(`\nLa orden contra el proyecto de pruebas ${P.ref}`);
  ANTES = await nombres();
  await limpiarUsuarios();
  const w = web(['pruebas'], { ZERNIO_PRUEBAS_CLAVE: CZ });
  todas.push(w.out);
  ok(w.ok && /zernio desplegada/.test(w.out) && /zernio-falso desplegada/.test(w.out) && /"sin_sesion": "rechazada"/.test(w.out), 'tools/web.mjs zernio pruebas despliega la función y el simulado, y la función rechaza sin sesión', w.out);
  ok(!fugaDe(w.out), 'y no enseña la clave inventada');
  if (!w.ok) throw new Fallo('sin la función no hay nada que probar');
  // El simulado con la clave inventada de esta pasada (no otra): así se sabe que el secreto de pruebas es esa y que ya está puesto.
  let r = null;
  for (let i = 0; i < 45; i++) {
    if (i) await espera(2000);
    r = await fetch(`${FALSO}/posts?page=1`, { headers: { Authorization: 'Bearer ' + CZ } }).catch(() => null);
    if (r && r.status === 200) break;
  }
  ok(r && r.status === 200, 'el simulado acepta la clave inventada de esta pasada: es el secreto de pruebas', r && String(r.status));
  const mala = await fetch(`${FALSO}/posts?page=1`, { headers: { Authorization: 'Bearer falsa-' + 'f'.repeat(32) } });
  ok(mala.status === 401, 'y rechaza otra (401, como Zernio)', String(mala.status));
  // Lo que apunta el simulado (servidor/zernio-pruebas.sql): solo con la clave secreta, nunca con la pública ni con una sesión.
  const ex = await servicio('rpc/zernio_falso_subidas', { method: 'POST', body: { op: 'leer', dato: { partes: [RUN] } } });
  ok(ex.ok && Array.isArray(ex.json), 'servidor/zernio-pruebas.sql aplicado: zernio_falso_subidas contesta a la clave secreta', `${ex.status} ${ex.text}`);
  VACIAR = ex.ok;
  const exPub = await rest(P, 'rpc/zernio_falso_subidas', { method: 'POST', body: { op: 'leer', dato: { partes: [RUN] } } });
  ok(!exPub.ok, 'y no a la clave pública', `${exPub.status} ${exPub.text}`);

  const uk = await usuario(CORREO.k), ua = await usuario(CORREO.a); await usuario(CORREO.n);
  for (const [t, filas] of [['clientes', [CLI]], ['miembros', [{ user_id: ua, cliente_id: CLI.id, nombre: 'Ana Prueba' }]], ['duenos?on_conflict=user_id', [{ user_id: uk }]]]) {
    const s = await servicio(t, { method: 'POST', body: filas, prefer: 'resolution=merge-duplicates' });
    if (!s.ok) throw new Fallo(`no se pudo sembrar ${t}: ${s.status} ${s.text}`);
  }
  const kk = (await conCodigo(P, await entrar(CORREO.k))).access_token, ka = await entrar(CORREO.a), kn = await entrar(CORREO.n);
  const K = (c, o) => llamar(kk, c, o);
  const exSes = await rest(P, 'rpc/zernio_falso_subidas', { method: 'POST', token: ka, body: { op: 'leer', dato: { partes: [RUN] } } });
  ok(!exSes.ok, 'ni a una sesión del portal', `${exSes.status} ${exSes.text}`);
  // La función recién desplegada puede tardar en leer los secretos nuevos: se espera a que Kevin pida una URL.
  for (let i = 0; i < 30; i++) { r = await K({ orden: 'presign' }); if (bien(r)) break; await espera(2000); }

  console.log('Kevin: presign');
  ok(bien(r) && r.json.urls.length === 1, 'presign sin n: una URL', r.text);
  r = await K({ orden: 'presign', n: 2 });
  const us = (r.json && r.json.urls) || [];
  ok(bien(r) && us.length === 2 && us.every(u => typeof u.uploadUrl === 'string' && typeof u.publicUrl === 'string' && u.expiresIn === 3600), 'presign 2: dos URL de subida, cada una con su URL pública y caducidad', r.text);
  ok(/\/subir\/mesa-\d+-1\.jpg\?tipo=image%2Fjpeg$/.test(us[0] && us[0].uploadUrl) && /mesa-\d+-2\.jpg/.test(us[1] && us[1].uploadUrl), 'Zernio recibió un nombre mesa-<hora>-<n>.jpg y el tipo image/jpeg, como tools/zernio.mjs', us[0] && us[0].uploadUrl);
  for (const v of [0, 21, 1.5, '2', -1]) { r = await K({ orden: 'presign', n: v }); ok(rech(r, 'forma', 400), `presign ${JSON.stringify(v)}: rechazo «forma» (de 1 a 20)`, r.text); }

  console.log('Kevin: schedule');
  const post = { content: 'Prueba del lote 6 ' + RUN, scheduledFor: enMin(60), timezone: 'Europe/Madrid',
    mediaItems: [{ url: 'https://falso.invalid/media/a.jpg', type: 'image' }],
    platforms: [{ platform: 'instagram', accountId: CUENTA, platformSpecificData: { locationId: '123456', userTags: [{ username: 'prueba.uno', x: 0.5, y: 0.5 }], collaborators: ['prueba.dos'] } }] };
  r = await K({ orden: 'schedule', post });
  let f = falso(r);
  ok(bien(r) && /^[0-9a-f]{24}$/.test(r.json.post.id) && r.json.post.status === 'scheduled' && r.json.post.scheduledFor === post.scheduledFor, 'schedule con margen: crea el post y devuelve su id, estado y hora', r.text);
  const pl = bien(r) && r.json.post.platforms[0];
  ok(pl && pl.accountId === CUENTA && pl.locationId === '123456' && igual(pl.userTags, ['prueba.uno']) && igual(pl.collaborators, ['prueba.dos']) && igual(r.json.post.media, ['https://falso.invalid/media/a.jpg']),
    'lo devuelve resumido como tools/zernio.mjs (cuenta, ubicación, etiquetas, colaboradores, fotos)', r.text);
  ok(f.metodo === 'POST' && f.ruta === '/v2/posts' && f.clave === true, 'Zernio recibió POST /v2/posts con la clave inventada (JM2)', JSON.stringify(f));
  ok(igual(f.cuerpo, aV2(post)) && !JSON.stringify(f.cuerpo).includes('platformSpecificData') && !llevaPublicarYa(f.cuerpo), 'y el post como lo pide la v2 (platformOptions en vez de platformSpecificData), sin publishNow ni nada que publique ya (JM2)', JSON.stringify(f.cuerpo));
  ok(f.idempotencia === sha(JSON.stringify(post)), 'con la clave de idempotencia de tools/zernio.mjs (sha256 del post)', String(f.idempotencia));
  const conHora = { ...post, scheduledFor: new Date(Date.now() + 90 * 60000 + 3600000).toISOString().replace('Z', '+01:00'), platforms: [{ ...post.platforms[0], scheduledFor: enMin(120) }] };
  r = await K({ orden: 'schedule', post: conHora });
  ok(bien(r) && igual(falso(r).cuerpo, aV2(conHora)), 'con la diferencia horaria (+01:00) y una hora por plataforma, también', r.text);
  r = await K({ orden: 'schedule', post: { content: 'borrador ' + RUN, isDraft: true, platforms: post.platforms } });
  ok(bien(r) && falso(r).cuerpo.isDraft === true && !('scheduledFor' in falso(r).cuerpo), 'un borrador (isDraft: true) sin fecha, como tools/zernio.mjs', r.text);

  console.log('Kevin: lo que se rechaza al programar (y no llega a Zernio)');
  const casos = [
    ['margen', 'a 5 minutos', { scheduledFor: enMin(5) }],
    ['margen', 'en el pasado', { scheduledFor: enMin(-60) }],
    ['margen', 'una plataforma a 5 minutos', { platforms: [{ ...post.platforms[0], scheduledFor: enMin(5) }] }],
    ['margen', 'un borrador con una fecha pasada', { isDraft: true, scheduledFor: enMin(-5) }],
    ['forma', 'sin Z ni diferencia horaria', { scheduledFor: '2026-12-01T10:00:00' }],
    ['forma', 'un texto que JavaScript lee como fecha', { scheduledFor: 'mañana a las 10Z' }],
    ['forma', 'un 30 de febrero', { scheduledFor: (new Date().getUTCFullYear() + 1) + '-02-30T10:00:00Z' }],
    ['forma', 'las 24:00', { scheduledFor: (new Date().getUTCFullYear() + 1) + '-01-10T24:00:00Z' }],
    ['forma', 'una fecha sin la T', { scheduledFor: (new Date().getUTCFullYear() + 1) + '-01-10 10:00:00Z' }],
    ['forma', 'scheduledFor null', { scheduledFor: null }],
    ['forma', 'sin scheduledFor (ni isDraft)', { scheduledFor: undefined }],
    ['forma', 'sin platforms', { platforms: [] }],
    ['forma', 'platforms que no es una lista', { platforms: { platform: 'instagram' } }],
    ['forma', 'isDraft como texto', { isDraft: 'false' }],
    ['publicar_ya', 'publishNow: true', { publishNow: true }],
    ['publicar_ya', 'publishNow: false (no se admite en ningún caso)', { publishNow: false }],
    ['publicar_ya', 'publishNow en una plataforma', { platforms: [{ ...post.platforms[0], publishNow: true }] }],
    ['publicar_ya', 'publish_now dentro de platformSpecificData', { platforms: [{ ...post.platforms[0], platformSpecificData: { publish_now: 1 } }] }],
    ['publicar_ya', 'postNow', { postNow: true }],
    ['publicar_ya', 'sendImmediately', { sendImmediately: true }],
    ['publicar_ya', 'publishNow con una fecha con margen', { publishNow: true, scheduledFor: enMin(120) }],
    ['forma', 'un campo que no está en la lista blanca (status)', { status: 'published' }],
    ['forma', 'una hora con otro nombre dentro de platformSpecificData', { platforms: [{ ...post.platforms[0], platformSpecificData: { scheduledAt: enMin(120) } }] }],
    ['forma', 'un campo desconocido en una plataforma', { platforms: [{ ...post.platforms[0], queue: true }] }],
    ['forma', 'otro tipo de contenido que historia', { platforms: [{ ...post.platforms[0], platformSpecificData: { contentType: 'reels' } }] }],
    ['forma', 'metadata con otra clave', { metadata: { cola: 'x' } }],
    ['forma', 'metadata con un objeto dentro', { metadata: { mesaSlot: { a: 1 } } }],
    ['forma', 'una foto por http', { mediaItems: [{ type: 'image', url: 'http://falso.invalid/a.jpg' }] }],
    ['forma', 'una foto con un campo de más', { mediaItems: [{ type: 'image', url: 'https://falso.invalid/a.jpg', publish: 'now' }] }],
    ['forma', 'una etiqueta fuera de la foto', { platforms: [{ ...post.platforms[0], platformSpecificData: { userTags: [{ username: 'prueba.uno', x: 2, y: 0.5 }] } }] }],
  ];
  for (const [codigo, txt, cambio] of casos) {
    const b = { ...post, content: 'rechazo ' + RUN, ...cambio };
    for (const k of Object.keys(cambio)) if (cambio[k] === undefined) delete b[k];
    r = await K({ orden: 'schedule', post: b });
    ok(rech(r, codigo, 400) && !r.json.post && typeof r.json.error.mensaje === 'string', `${txt}: rechazo «${codigo}»`, r.text);
  }
  r = await K({ orden: 'schedule', post, publishNow: true });
  ok(rech(r, 'publicar_ya', 400), 'publishNow fuera del post (en el pedido): rechazo «publicar_ya»', r.text);
  const historia = { mediaItems: [{ type: 'image', url: 'https://falso.invalid/media/h.jpg' }], scheduledFor: enMin(90), timezone: 'Europe/Madrid',
    platforms: [{ platform: 'instagram', accountId: CUENTA, platformSpecificData: { contentType: 'story' } }], metadata: { mesaStory: 'h-' + RUN, mesaClient: CLI.id } };
  r = await K({ orden: 'schedule', post: historia });
  ok(bien(r) && igual(falso(r).cuerpo, aV2(historia)), 'una historia como la manda diseno-historias (contentType story, sin content, con metadata): pasa tal cual', r.text);
  const conMarca = { ...post, metadata: { mesaSlot: 's-' + RUN, mesaClient: CLI.id } };
  r = await K({ orden: 'schedule', post: conMarca });
  ok(bien(r) && igual(falso(r).cuerpo, aV2(conMarca)), 'un post con metadata.mesaSlot, como lo manda feed-preparation: pasa tal cual', r.text);
  r = await K({ orden: 'schedule', post: [post] });
  ok(rech(r, 'forma', 400), 'un post que no es un objeto: rechazo «forma»', r.text);

  console.log('Kevin: posts');
  r = await K({ orden: 'posts', filtros: { account: CUENTA, status: 'scheduled', platform: 'instagram', from: '2026-11-01', to: '2026-12-31' } });
  let fs = deLista(r); f = fs[0] || {};
  ok(bien(r) && r.json.posts.length === 1 && r.json.posts[0].id.slice(-1) === '1' && r.json.posts[0].status === 'scheduled',
    'JM3 posts con la cuenta y el estado: el estado lo filtra la función (la v2 no lo deja con la cuenta y más de 31 días); el publicado de la otra página no sale', r.text);
  ok(f.metodo === 'GET' && f.ruta === '/v2/posts' && f.clave === true && igual(f.consulta, { limit: '100', include: 'metadata,platformOptions,total', accountId: CUENTA, platform: 'instagram', fromDate: '2026-11-01T00:00:00Z', toDate: '2026-12-31T23:59:59Z' }),
    'JM3 Zernio recibió GET /v2/posts con la cuenta, la plataforma y los días enteros con hora (fromDate, toDate), de 100 en 100, sin status ni page', JSON.stringify(f));
  r = await K({ orden: 'posts' });
  fs = deLista(r);
  ok(bien(r) && r.json.posts.length === 2 && r.json.posts.map(p => p.id.slice(-1)).join() === '1,2', 'posts sin filtros junta todas las páginas (dos en el simulado)', r.text);
  ok(fs.length === 2 && !('cursor' in fs[0].consulta) && fs[1].consulta.cursor === 'c2' && !('page' in fs[1].consulta), 'JM3 la segunda página, con el cursor que dio la primera', JSON.stringify(fs));
  r = await K({ orden: 'posts', filtros: { platform: 'tiktok' } });
  fs = deLista(r);
  ok(bien(r) && r.json.posts.length === 1 && r.json.posts[0].platforms[0].platform === 'tiktok' && fs.length === 1 && !('platform' in fs[0].consulta),
    'JM3 posts con la plataforma y sin la cuenta: la filtra la función (la v2 la pide con la cuenta)', r.text);
  r = await K({ orden: 'posts', filtros: { status: 'published', from: '2026-12-01' } });
  fs = deLista(r);
  ok(bien(r) && fs.length === 2 && fs.every(x => x.consulta.status === 'published' && x.consulta.fromDate === '2026-12-01T00:00:00Z' && !('toDate' in x.consulta)),
    'JM3 posts con el estado y sin la cuenta: se lo pide a Zernio (y un día de inicio solo, con su hora)', r.text);
  for (const [txt, filtros] of [['una fecha mal escrita', { from: 'ayer' }], ['un filtro desconocido', { desconocido: 'x' }], ['un nombre del prototipo', { constructor: 'x' }],
    ['una cuenta con barras', { account: '../x' }], ['filtros que no son un objeto', ['x']]]) {
    r = await K({ orden: 'posts', filtros }); ok(rech(r, 'forma', 400), `posts con ${txt}: rechazo «forma»`, r.text);
  }

  console.log('Kevin: update');
  const patch = { scheduledFor: enMin(150), content: 'cambio ' + RUN };
  r = await K({ orden: 'update', id: OTRO, patch });
  f = falso(r);
  ok(bien(r) && r.json.post.id === OTRO && r.json.post.scheduledFor === patch.scheduledFor, 'update con margen: devuelve el post cambiado', r.text);
  ok(f.metodo === 'PATCH' && f.ruta === '/v2/posts/' + OTRO && f.clave === true && igual(f.cuerpo, aV2(patch)) && !llevaPublicarYa(f.cuerpo), 'JM4 Zernio recibió PATCH /v2/posts/<id> con el cambio tal cual y la clave', JSON.stringify(f));
  const conOpc = { platforms: [{ platform: 'instagram', accountId: CUENTA, platformSpecificData: { locationId: '654321' } }] };
  r = await K({ orden: 'update', id: OTRO, patch: conOpc });
  ok(bien(r) && igual(falso(r).cuerpo, aV2(conOpc)) && r.json.post.platforms[0].locationId === '654321', 'JM4 un cambio con platformSpecificData llega como platformOptions y vuelve resumido como antes', r.text);
  r = await K({ orden: 'update', id: OTRO, patch: { content: 'trabajo ' + RUN } });
  f = falso(r);
  ok(bien(r) && r.json.post.id === OTRO && f.metodo === 'GET' && f.ruta === '/v2/posts/' + OTRO && f.consulta.include === 'metadata,platformOptions',
    'JM4 si la v2 contesta con un trabajo (202), la función lee el post que nombra y lo devuelve como siempre', r.text);
  r = await K({ orden: 'update', id: OTRO, patch: { content: 'solo el texto ' + RUN } });
  ok(bien(r) && igual(falso(r).cuerpo, { content: 'solo el texto ' + RUN }), 'update sin fecha (solo el texto), como tools/zernio.mjs', r.text);
  for (const [codigo, txt, pedido] of [
    ['margen', 'una fecha a 5 minutos', { id: OTRO, patch: { scheduledFor: enMin(5) } }],
    ['margen', 'una plataforma en el pasado', { id: OTRO, patch: { platforms: [{ platform: 'instagram', accountId: CUENTA, scheduledFor: enMin(-1) }] } }],
    ['publicar_ya', 'publishNow', { id: OTRO, patch: { publishNow: true } }],
    ['publicar_ya', 'publishNow: false', { id: OTRO, patch: { publishNow: false, content: 'x' } }],
    ['forma', 'quitar el borrador sin fecha (isDraft: false)', { id: OTRO, patch: { isDraft: false } }],
    ['forma', 'un id con «..»', { id: '..', patch: { content: 'x' } }],
    ['forma', 'un id con barras', { id: OTRO + '/retry', patch: { content: 'x' } }],
    ['forma', 'sin id', { patch: { content: 'x' } }],
    ['forma', 'sin patch', { id: OTRO }],
    ['forma', 'un campo que no está en la lista blanca (status)', { id: OTRO, patch: { status: 'scheduled' } }],
  ]) { r = await K({ orden: 'update', ...pedido }); ok(rech(r, codigo, 400), `update con ${txt}: rechazo «${codigo}»`, r.text); }
  // Antes de cambiar, el post: solo uno programado o en borrador, y con margen si se queda con su hora.
  for (const id of ['publicado1', 'fallido1']) {
    r = await K({ orden: 'update', id, patch: { content: 'x ' + RUN } });
    ok(rech(r, 'estado', 409) && !r.json.post, `update de un post ${id.replace(/1$/, '')} (no programado ni borrador): rechazo «estado»`, r.text);
  }
  r = await K({ orden: 'update', id: 'pronto1', patch: { content: 'x ' + RUN } });
  ok(rech(r, 'margen', 400), 'update sin fecha de un post que sale en 5 minutos: rechazo «margen»', r.text);
  r = await K({ orden: 'update', id: 'pronto1', patch: { content: 'x ' + RUN, scheduledFor: enMin(60) } });
  ok(bien(r) && falso(r).metodo === 'PATCH', 'el mismo con una hora nueva con margen: pasa', r.text);
  r = await K({ orden: 'update', id: 'pronto1', patch: { isDraft: true } });
  ok(bien(r) && igual(falso(r).cuerpo, { isDraft: true }), 'o pasándolo a borrador: pasa', r.text);
  r = await K({ orden: 'update', id: OTRO, patch: { metadata: { mesaSlot: 'otra-' + RUN } } });
  ok(rech(r, 'forma', 400), 'update con metadata (la marca de la Mesa no se pone después): rechazo «forma»', r.text);
  r = await K({ orden: 'update', id: 'ajeno-upd-' + RUN, patch: { content: 'x ' + RUN } });
  ok(rech(r, 'ajeno', 409), 'update de uno que no se hizo desde la Mesa: rechazo «ajeno»', r.text);
  r = await K({ orden: 'update', id: 'borrador1', patch: { content: 'x ' + RUN } });
  ok(bien(r) && falso(r).metodo === 'PATCH', 'update del texto de un borrador sin hora: pasa (sigue en borrador)', r.text);

  console.log('Kevin: errores de Zernio y la clave');
  r = await K({ orden: 'schedule', post: { ...post, content: 'duplicado ' + RUN } });
  ok(rech(r, 'zernio', 502) && r.json.error.zernio === 409 && /^Zernio 409: The same content .*\(duplicate_content\)$/.test(r.json.error.mensaje) && !('existingPostId' in r.json.error),
    'JM5 un error de la v2 (un objeto) llega como «zernio» con su código, su mensaje y su código de Zernio (la v2 no da existingPostId)', r.text);
  r = await K({ orden: 'schedule', post: { ...post, content: 'trabajo ' + RUN } });
  f = falso(r);
  ok(bien(r) && /^[0-9a-f]{24}$/.test(r.json.post.id) && f.metodo === 'GET' && /^\/v2\/posts\/[0-9a-f]{24}$/.test(f.ruta), 'JM2 un post nuevo que la v2 contesta con un trabajo (202): la función lee el post que nombra', r.text);
  r = await K({ orden: 'schedule', post: { ...post, content: 'sin-meta ' + RUN } });
  f = falso(r);
  ok(bien(r) && /^[0-9a-f]{24}$/.test(r.json.post.id) && f.metodo === 'GET' && f.ruta === '/v2/posts/' + r.json.post.id && f.consulta.include === 'metadata,platformOptions',
    'JM2 un post nuevo que vuelve sin su marca: la función lo vuelve a leer con ella (devuelve lo mismo que la v1)', r.text);
  r = await K({ orden: 'schedule', post: { ...post, content: 'repite-clave ' + RUN } });
  ok(rech(r, 'zernio', 502) && r.json.error.zernio === 400 && r.json.error.mensaje.includes('[clave]'), 'un error de Zernio que repite la clave llega tapado', r.text);
  ok(!fugaDe(r.text), 'tapada antes de recortar: ni entera ni cortada a mitad (lección 121)');
  r = await K({ orden: 'schedule', post: { ...post, content: 'eco-clave ' + RUN } });
  ok(bien(r) && falso(r).auth === 'Bearer [clave]' && !fugaDe(r.text), 'una respuesta de Zernio que trae la clave (aquí, su eco) llega tapada', r.text);
  r = await K({ orden: 'schedule', post: { ...post, content: 'clave-escapada ' + RUN } });
  ok(rech(r, 'zernio', 502) && r.json.error.mensaje.includes('[clave]') && !fugaDe(r.text), 'un error con la clave escrita con escapes (\\uXXXX), donde el recorte la partiría: tapada, ni a trozos', r.text);
  r = await K({ orden: 'schedule', post: { ...post, content: 'redirige ' + RUN } });
  ok(rech(r, 'zernio', 502) && !r.json.post, 'una redirección de Zernio no se sigue (la clave no va a otra dirección): rechazo «zernio»', r.text);
  r = await K({ orden: 'posts', filtros: { account: 'muchas' } });
  ok(rech(r, 'tope', 413), 'posts con más de 50 páginas: rechazo «tope»', r.text);
  r = await K({ orden: 'posts', filtros: { account: 'sindata' } });
  ok(rech(r, 'zernio', 502) && !r.json.posts, 'JM3 una respuesta de la v2 sin su lista: «zernio», no una lista vacía (la skill daría por no programado lo que sí lo está)', r.text);
  r = await K({ orden: 'schedule', post: { ...post, content: 'invalida-v2 ' + RUN } });
  ok(rech(r, 'zernio', 502) && r.json.error.zernio === 400 && igual(r.json.error.details, { param: 'platforms', issues: [{ path: 'platforms.0.accountId', code: 'invalid_field_value', message: 'Required' }] }),
    'JM5 un 400 de validación de la v2 (param e issues, sin details): llegan como details, como los de la v1', r.text);

  console.log('Kevin: pedidos mal hechos');
  for (const [codigo, txt, cuerpo] of [['cuerpo', 'un cuerpo que no es JSON', 'hola'], ['cuerpo', 'una lista', '[1]'], ['orden', 'sin orden', {}], ['orden', 'una orden desconocida', { orden: 'delete', id: OTRO }],
    ['orden', '«__proto__»', { orden: '__proto__' }], ['orden', '«accounts» (no está)', { orden: 'accounts' }], ['forma', 'un campo de más', { orden: 'presign', n: 1, extra: 1 }],
    ['cuerpo', 'más de 200 KB', { orden: 'schedule', post: { ...post, content: 'x'.repeat(210000) } }],
    ['forma', 'cuentas con un campo de más', { orden: 'cuentas', filtros: {} }], ['forma', 'post con un campo de más', { orden: 'post', id: OTRO, patch: {} }],
    ['forma', 'borrar con un campo de más', { orden: 'borrar', id: 'borrador-' + RUN, forzar: true }]]) {
    r = await K(cuerpo); ok(rech(r, codigo), `${txt}: rechazo «${codigo}»`, r.text);
  }
  r = await K({ orden: 'nada' });
  ok(rech(r, 'orden', 400) && r.json.error.mensaje === 'orden: presign, subir, schedule, posts, post, update, borrar o cuentas', 'una orden desconocida dice las ocho', r.text);
  for (const [txt, cuerpo] of [['subir', { orden: 'subir' }], ['subir con su huella', { orden: 'subir', huella: '0'.repeat(64) }]]) {
    r = await K(cuerpo);
    ok(rech(r, 'forma', 400) && /foto en el cuerpo/.test(r.json.error.mensaje), `${txt} en JSON: rechazo «forma» (subir va con la foto en el cuerpo)`, r.text);
  }
  for (const [txt, consulta, cuerpo] of [['otro parámetro', 'x=1', { orden: 'cuentas' }], ['la orden en la consulta', 'orden=presign', { orden: 'presign' }],
    ['una huella', 'huella=' + '0'.repeat(64), { orden: 'posts' }]]) {
    r = await K(cuerpo, { consulta });
    ok(rech(r, 'forma', 400), `una orden JSON con ${txt} en la consulta: rechazo «forma» (nadie mezcla las dos formas)`, r.text);
  }
  r = await K(null, { metodo: 'GET' });
  ok(rech(r, 'metodo', 405), 'GET: rechazo «metodo»', r.text);

  console.log('Kevin: post y cuentas (solo leer)');
  r = await K({ orden: 'post', id: OTRO });
  f = falso(r);
  ok(bien(r) && r.json.post.id === OTRO && r.json.post.status === 'scheduled' && typeof r.json.post.scheduledFor === 'string', 'post: el post por su id, resumido como en posts', r.text);
  ok(f.metodo === 'GET' && f.ruta === '/v2/posts/' + OTRO && f.clave === true && f.cuerpo === null && igual(f.consulta, { include: 'metadata,platformOptions' }), 'JM6 Zernio recibió GET /v2/posts/<id> con la clave, con su marca y sus opciones (include)', JSON.stringify(f));
  r = await K({ orden: 'post', id: 'conplat-' + RUN });
  const cp = bien(r) && r.json.post.platforms[0];
  ok(cp && cp.locationId === '123456' && igual(cp.userTags, ['prueba.uno #1']) && igual(cp.collaborators, ['prueba.dos']) && cp.error === 'error-del-simulado' && r.json.post.id === 'conplat-' + RUN,
    'JM6 lo de la v2 se resume como antes: el id (id), las opciones (platformOptions) y el error de la plataforma (error.message)', r.text);
  r = await K({ orden: 'post', id: 'noexiste-' + RUN });
  ok(rech(r, 'zernio', 502) && r.json.error.zernio === 404 && /\(post_not_found\)/.test(r.json.error.mensaje), 'JM6 uno que no existe: «zernio» 404 con su código', r.text);
  r = await K({ orden: 'post', id: 'publicado1' });
  ok(bien(r) && r.json.post.status === 'published', 'post de uno publicado: lo da tal cual (solo leer)', r.text);
  for (const [txt, pedido] of [['sin id', {}], ['un id con «..»', { id: '..' }], ['un id con barras', { id: OTRO + '/retry' }], ['un id que no es texto', { id: 7 }]]) {
    r = await K({ orden: 'post', ...pedido }); ok(rech(r, 'forma', 400), `post ${txt}: rechazo «forma»`, r.text);
  }
  const CUENTAS = [{ id: 'c'.repeat(24), platform: 'instagram', username: 'cuenta.inventada', displayName: 'Cuenta Inventada', isActive: true },
    { id: 'd'.repeat(24), platform: 'tiktok', username: 'otra.inventada', displayName: 'Otra Inventada', isActive: false }];
  r = await K({ orden: 'cuentas' });
  ok(bien(r) && igual(r.json.cuentas, CUENTAS) && r.json.cuentas.every(c => igual(Object.keys(c).sort(), ['displayName', 'id', 'isActive', 'platform', 'username'])),
    'cuentas: las del simulado, cada una con id (de _id o de id), platform, username, displayName e isActive', r.text);
  ok(bien(r) && !/accessToken|profileId|metadata|token-del-simulado|perfil-del-simulado|metadatos-del-simulado|e{24}|f{24}/.test(r.text),
    'y nada más de Zernio: ni accessToken, ni profileId, ni metadata', r.text);

  console.log('Kevin: borrar');
  // El estado sale del principio del id (zernio-falso.ts); cada id lleva la pasada, así se sabe qué DELETE recibió Zernio.
  const borrado = async id => (await subidas({ nombre: 'post/' + id })).filter(x => x.que === 'borrado');
  for (const [pre, txt] of [['borrador', 'en borrador'], ['fallido', 'fallido'], ['prog', 'programado para mañana']]) {
    const id = `${pre}-${RUN}`;
    r = await K({ orden: 'borrar', id });
    const d = await borrado(id);
    ok(bien(r) && r.json.borrado === true && r.json.id === id && igual(Object.keys(r.json).sort(), ['borrado', 'id', 'ok']), `borrar uno ${txt}: { ok, borrado, id }`, r.text);
    ok(d.length === 1 && d[0].auth === true, `y Zernio recibió un DELETE /posts/<id> (con la clave)`, JSON.stringify(d));
  }
  for (const [pre, codigo, http, txt] of [['pronto', 'margen', 400, 'que sale en 5 minutos'], ['publicado', 'estado', 409, 'publicado'],
    ['publicando', 'estado', 409, 'publicándose'], ['parcial', 'estado', 409, 'publicado a medias (partial)'],
    ['ajeno', 'ajeno', 409, 'que no se hizo desde la Mesa (sin su marca)'], ['mixto', 'estado', 409, 'programado, con una plataforma ya publicada'],
    ['horaplat', 'margen', 400, 'programado para mañana, con una plataforma que sale en 5 minutos']]) {
    const id = `${pre}-${RUN}`;
    r = await K({ orden: 'borrar', id });
    const d = await borrado(id);
    ok(rech(r, codigo, http) && !r.json.borrado, `borrar uno ${txt}: rechazo «${codigo}»`, r.text);
    ok(d.length === 0, `y Zernio no recibió ningún DELETE`, JSON.stringify(d));
  }
  for (const [txt, pedido] of [['sin id', {}], ['un id con «..»', { id: '..' }], ['un id con barras', { id: `borrador-${RUN}/x` }], ['un id de 65', { id: 'b'.repeat(65) }]]) {
    r = await K({ orden: 'borrar', ...pedido }); ok(rech(r, 'forma', 400), `borrar ${txt}: rechazo «forma»`, r.text);
  }

  console.log('Kevin: subir');
  const F = (b, o) => llamarFoto(kk, b, o);
  const f1 = foto(2048, 'bien'), h1 = sha(f1);
  r = await F(f1);
  const n1 = bien(r) ? nombreDe(r.json.publicUrl) : '';
  ok(bien(r) && r.json.bytes === 2048 && r.json.huella === h1 && new RegExp(`^https://falso\\.invalid/media/mesa-\\d{13}-${h1.slice(0, 12)}\\.jpg$`).test(r.json.publicUrl),
    'subir: sube la foto y devuelve su URL pública (mesa-<hora>-<huella 12>.jpg), sus bytes y su huella', r.text);
  ok(bien(r) && igual(Object.keys(r.json).sort(), ['bytes', 'huella', 'ok', 'publicUrl']) && !/uploadUrl|\/subir\/|zernio-falso|supabase/.test(r.text), 'y nunca la URL firmada de subida', r.text);
  let d = n1 ? await subidas({ nombre: n1 }) : [];
  const pre1 = d.filter(x => x.que === 'presign'), sub1 = d.filter(x => x.que === 'subida');
  ok(pre1.length === 1 && pre1[0].n === 2048 && pre1[0].tipo === 'image/jpeg', 'Zernio recibió un presign con ese nombre, image/jpeg y el tamaño de la foto', JSON.stringify(d));
  ok(sub1.length === 1 && sub1[0].n === 2048 && sub1[0].sha256 === h1 && sub1[0].tipo === 'image/jpeg' && sub1[0].auth === false,
    'y el almacén, los mismos bytes (n y sha256 iguales), con Content-Type image/jpeg y sin Authorization (sin la clave)', JSON.stringify(d));
  ok(!fugaDe(r.text), 'la respuesta de subir no lleva la clave');
  const com1 = n1 ? await subidas({ nombre: 'completa/' + n1 }) : [];
  ok(com1.length === 1 && com1[0].auth === true, 'JM1 y la v2 recibió después la confirmación de la subida (POST /v2/media/uploads/<id>/complete, con la clave)', JSON.stringify(com1));
  r = await F(foto(1777, 'nocompleta'));
  ok(rech(r, 'zernio', 502) && !r.json.publicUrl && /no confirmó/.test(r.json.error.mensaje), 'JM1 si la v2 no confirma la subida («failed»): «zernio», sin URL', r.text);
  const f8 = foto(MAX_FOTO, 'tope'), h8 = sha(f8);
  r = await F(f8);
  d = bien(r) ? (await subidas({ nombre: nombreDe(r.json.publicUrl) })).filter(x => x.que === 'subida') : [];
  ok(bien(r) && r.json.bytes === MAX_FOTO && d.length === 1 && d[0].n === MAX_FOTO && d[0].sha256 === h8, 'una de 8.000.000 bytes justos: sube entera (la pasarela la deja pasar)', `${r.status} ${r.text}`);

  // Lo que se rechaza al subir: ni presign en Zernio ni nada en el almacén.
  const nada = async (b, txt) => { const x = await subidas({ partes: [sha(b).slice(0, 12)] }); ok(x.length === 0, `${txt}: y no llegó nada a Zernio ni al almacén`, JSON.stringify(x)); };
  const f2 = foto(1024, 'huella'), otra = foto(1024, 'otra');
  r = await F(f2, { huella: sha(otra) });
  ok(rech(r, 'huella', 400) && !r.json.publicUrl && /no llegó entera/.test(r.json.error.mensaje), 'una huella que no es la de la foto: rechazo «huella» (la foto no llegó entera)', r.text);
  await nada(f2, 'huella mal'); await nada(otra, 'ni con la huella que decía');
  for (const [txt, h] of [['en mayúsculas', sha(f2).toUpperCase()], ['de 63 cifras', sha(f2).slice(1)], ['vacía', '']]) {
    r = await F(f2, { huella: h }); ok(rech(r, 'forma', 400), `una huella ${txt}: rechazo «forma»`, r.text);
  }
  const png = foto(1024, 'png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  r = await F(png);
  ok(rech(r, 'forma', 400) && /no es un JPEG/.test(r.json.error.mensaje), 'una foto que no es JPEG (un PNG): rechazo «forma» (no es un JPEG)', r.text);
  await nada(png, 'no JPEG');
  const grande = foto(MAX_FOTO + 1, 'grande');
  r = await F(grande);
  ok(rech(r, 'cuerpo', 413) && !r.json.publicUrl, 'una de 8.000.001 bytes: rechazo «cuerpo» (413)', `${r.status} ${r.text.slice(0, 300)}`);
  await nada(grande, 'más de 8 MB');
  r = await F(Buffer.alloc(0));
  ok(rech(r, 'cuerpo'), 'una foto vacía (0 bytes): rechazo «cuerpo»', r.text);
  const f3 = foto(1024, 'tipo');
  for (const tipo of ['application/json', 'image/png', 'image/jpeg; charset=binary', 'IMAGE/JPEG']) {
    r = await F(f3, { tipo }); ok(rech(r, 'forma', 400), `Content-Type ${tipo} con orden=subir: rechazo «forma» (solo image/jpeg, exacto)`, r.text);
  }
  await nada(f3, 'otro Content-Type');
  for (const [txt, consulta] of [['otro parámetro', `orden=subir&huella=${sha(f3)}&x=1`], ['la huella dos veces', `orden=subir&huella=${sha(f3)}&huella=${sha(f3)}`],
    ['la orden dos veces', `orden=subir&orden=subir&huella=${sha(f3)}`], ['sin huella', 'orden=subir']]) {
    r = await F(f3, { consulta }); ok(rech(r, 'forma', 400), `subir con ${txt} en la consulta: rechazo «forma»`, r.text);
  }
  await nada(f3, 'consulta mal');
  const fx = foto(1536, 'falla-subida'), hx = sha(fx).slice(0, 12);
  r = await F(fx);
  d = await subidas({ partes: [hx] });
  ok(rech(r, 'subida', 502) && !r.json.publicUrl && /contestó 403/.test(r.json.error.mensaje), 'si el almacén de Zernio la rechaza (403): rechazo «subida», sin URL pública', r.text);
  ok(r.json && r.json.error && !new RegExp(`/subir|zernio-falso|supabase|falso\\.invalid|${hx}`).test(r.text), 'y el mensaje no lleva la URL firmada ni la ruta de la foto (el almacén las repite en su error)', r.text);
  ok(d.some(x => x.que === 'presign') && !d.some(x => x.que === 'subida'), 'Zernio dio la URL, y el almacén no guardó nada', JSON.stringify(d));
  ok(!todas.slice(-40).some(fugaDe), 'ninguna respuesta de subir lleva la clave');

  console.log('CORS');
  const pre = async o => (await fetch(FN, { method: 'OPTIONS', headers: { Origin: o, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization, apikey, content-type' } })).headers.get('access-control-allow-origin');
  for (const o of ['https://mesa.uribevisuals.studio', 'http://127.0.0.1:9999', 'http://localhost:8080'])
    ok((await pre(o)) === o, `deja llamarla desde ${o}${/^http:/.test(o) ? ' (en pruebas)' : ''}`);
  for (const o of ['https://kevinuribeph-art.github.io', 'https://clientes.uribevisuals.studio', 'https://malo.example', 'http://127.0.0.1.malo.example:80', 'https://mesa.uribevisuals.studio.malo.example'])
    ok((await pre(o)) === null, `no desde ${o}`);
  r = await K({ orden: 'presign' }, { origen: 'https://mesa.uribevisuals.studio' });
  ok(bien(r) && r.acao === 'https://mesa.uribevisuals.studio', 'y la respuesta de verdad lleva su permiso', String(r.acao));
  // subir, con la foto: la Mesa manda Content-Type image/jpeg (no es «simple»: el navegador pregunta antes).
  const preSubir = async o => fetch(`${FN}?orden=subir&huella=${'0'.repeat(64)}`, { method: 'OPTIONS', headers: { Origin: o, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization, apikey, content-type' } });
  let ps = await preSubir(MESA);
  ok(ps.headers.get('access-control-allow-origin') === MESA && /POST/.test(ps.headers.get('access-control-allow-methods') || '') && /content-type/i.test(ps.headers.get('access-control-allow-headers') || ''),
    'subir: deja a la Mesa mandar la foto (POST con Content-Type, desde su origen)', `${ps.status} ${ps.headers.get('access-control-allow-origin')}`);
  ps = await preSubir('https://clientes.uribevisuals.studio');
  ok(ps.headers.get('access-control-allow-origin') === null, 'subir: no desde el portal de clientes');
  r = await llamarFoto(kk, foto(600, 'cors'), { origen: MESA });
  ok(bien(r) && r.acao === MESA, 'y la subida de verdad lleva su permiso', `${r.acao} ${r.text}`);

  console.log('Los demás: un rechazo sin datos');
  const SIN_PERMISO = { ok: false, error: { codigo: 'permiso', http: 403, mensaje: 'sin permiso' } };
  const SIN_SESION = { ok: false, error: { codigo: 'sesion', http: 401, mensaje: 'sin sesión' } };
  const SIN_CODIGO = { ok: false, error: { codigo: 'verificacion', http: 401, mensaje: 'falta el código de tu app: escríbelo para seguir' } };
  const pedidos = [{ orden: 'presign', n: 2 }, { orden: 'schedule', post }, { orden: 'posts' }, { orden: 'update', id: OTRO, patch },
    { orden: 'post', id: OTRO }, { orden: 'cuentas' }, { orden: 'borrar', id: 'prog-otros-' + RUN },
    { orden: 'schedule', post: { ...post, publishNow: true } }, { orden: 'nada' }, 'no es JSON'];
  const fa = foto(900, 'ajeno');
  // Kevin con sesión pero sin el código de su app (solo la contraseña): con el interruptor encendido, como en el real.
  const fila = (await sql('select exigir_codigo from public.ajustes_entrada where id;'))[0];
  if (!fila) throw new Fallo('falta public.ajustes_entrada: node tools/web.mjs esquema pruebas');
  CODIGO_ANTES = fila.exigir_codigo === true;
  if ((await interruptor(true))?.exigir_codigo !== true) throw new Fallo('no se pudo encender el interruptor del código');
  const ks = await entrar(CORREO.k);
  for (const [quien, tk, espera] of [['la clienta del portal', ka, SIN_PERMISO], ['alguien sin cliente', kn, SIN_PERMISO], ['la clave pública sin sesión', null, SIN_SESION],
    ['Kevin sin el código de su app', ks, SIN_CODIGO]]) {
    const rs = [];
    for (const p of pedidos) rs.push(await llamar(tk, p, { ajeno: true }));
    rs.push(await llamarFoto(tk, fa, { ajeno: true }));
    rs.push(await llamarFoto(tk, fa, { ajeno: true, tipo: 'application/json', consulta: 'orden=subir&huella=x' }));
    ok(rs.every(x => x.status === 200 && igual(x.json, espera)), `${quien}: ${espera.error.codigo} en las ocho órdenes (también subir, con la foto o mal hecha), con publishNow, una orden mala o sin JSON, y nada más`, rs.filter(x => !(x.status === 200 && igual(x.json, espera))).map(x => x.status + ' ' + x.text.slice(0, 120)).join(' | '));
  }
  await interruptor(CODIGO_ANTES); CODIGO_ANTES = null;
  await nada(fa, 'los demás no suben');
  ok((await borrado('prog-otros-' + RUN)).length === 0, 'ni borran: Zernio no recibió su DELETE (de uno que Kevin sí podría borrar)');
  r = await llamar(null, { orden: 'presign' }, { sinApikey: true, ajeno: true });
  ok(r.status === 401 && !(r.json && r.json.ok), 'sin nada: la pasarela la para (401)', r.text);
  // Un token que no vale lo para la pasarela (401) o, si pasara, la función (`sesion`): nunca llega a Zernio.
  const parado = x => (x.status === 401 && !(x.json && x.json.ok)) || (x.status === 200 && igual(x.json, SIN_SESION));
  r = await llamar('no-es-un-token', { orden: 'presign' }, { ajeno: true });
  ok(parado(r), 'con un token que no lo es: sin sesión', r.text);
  r = await llamar(kk.slice(0, -4) + (kk.endsWith('AAAA') ? 'BBBB' : 'AAAA'), { orden: 'presign' }, { ajeno: true });
  ok(parado(r), 'con el token de Kevin alterado: sin sesión', r.text);
  const juntos = ajeno.join('\n');
  for (const v of ['falso.invalid', 'mesa-', CUENTA, OTRO, 'metadata', '[clave]', RUN, 'Zernio', 'cuenta.inventada', 'publicUrl', 'borrado'])
    ok(!juntos.includes(v), `en lo que reciben los demás, nada de «${v.length > 20 ? v.slice(0, 8) + '…' : v}»`);

  // ---- mesa-100 · lote 5 ---- La reserva (D-717): con `zernio pruebas --v1`, todo vuelve a la v1 de siempre; sin él, a la v2.
  console.log('JM7 La reserva: zernio pruebas --v1');
  let w1 = web(['pruebas', '--v1'], { ZERNIO_PRUEBAS_CLAVE: CZ });
  todas.push(w1.out);
  ok(w1.ok && /"ZERNIO_VERSION": "1"/.test(w1.out) && !fugaDe(w1.out), 'JM7 zernio pruebas --v1 despliega la función con ZERNIO_VERSION 1', w1.out);
  const rutaDe = async () => { const x = await K({ orden: 'post', id: OTRO }); return bien(x) ? falso(x).ruta : ''; };
  // Tres seguidas por la misma: mientras se despliega puede contestar una copia de antes.
  const hasta = async quiere => { let seguidas = 0, rv = ''; for (let i = 0; i < 60 && seguidas < 3; i++) { rv = await rutaDe(); seguidas = rv === quiere ? seguidas + 1 : 0; if (seguidas < 3) await espera(1500); } return seguidas >= 3 ? quiere : rv; };
  let rv = await hasta('/posts/' + OTRO);
  ok(rv === '/posts/' + OTRO, 'JM7 la función ya va por la reserva: GET /posts/<id> de la v1', rv);
  const pv1 = { ...post, content: 'reserva ' + RUN };
  r = await K({ orden: 'schedule', post: pv1 });
  f = falso(r);
  ok(bien(r) && f.metodo === 'POST' && f.ruta === '/posts' && igual(f.cuerpo, pv1) && f.idempotencia === sha(JSON.stringify(pv1)), 'JM7 schedule por la v1: POST /posts, con platformSpecificData y la misma clave de idempotencia, como antes', r.text);
  r = await K({ orden: 'posts', filtros: { account: CUENTA, status: 'scheduled', from: '2026-11-01', to: '2026-12-31' } });
  f = deLista(r)[0] || {};
  ok(bien(r) && r.json.posts.length === 2 && f.ruta === '/posts' && igual(f.consulta, { page: '1', limit: '100', accountId: CUENTA, status: 'scheduled', dateFrom: '2026-11-01', dateTo: '2026-12-31' }),
    'JM7 posts por la v1: page, status y dateFrom, como antes', r.text);
  r = await K({ orden: 'update', id: OTRO, patch: { content: 'reserva ' + RUN } });
  ok(bien(r) && falso(r).metodo === 'PUT' && falso(r).ruta === '/posts/' + OTRO, 'JM7 update por la v1: PUT /posts/<id>', r.text);
  r = await K({ orden: 'cuentas' });
  ok(bien(r) && igual(r.json.cuentas, CUENTAS), 'JM7 cuentas por la v1: las mismas que por la v2', r.text);
  r = await K({ orden: 'schedule', post: { ...post, content: 'duplicado ' + RUN } });
  ok(rech(r, 'zernio', 502) && r.json.error.zernio === 409 && r.json.error.existingPostId === 'f'.repeat(24), 'JM7 y el 409 de la v1, con su existingPostId', r.text);
  const idv1 = 'borrador-v1-' + RUN;
  r = await K({ orden: 'borrar', id: idv1 });
  ok(bien(r) && (await borrado(idv1)).length === 1, 'JM7 borrar por la v1: Zernio recibió su DELETE', r.text);
  const fv = foto(1500, 'reserva'), hv = sha(fv);
  r = await F(fv);
  d = bien(r) ? await subidas({ partes: [hv.slice(0, 12)] }) : [];
  ok(bien(r) && d.some(x => x.que === 'presign') && d.some(x => x.que === 'subida' && x.sha256 === hv) && !d.some(x => x.que === 'completa'),
    'JM7 subir por la v1: presign y la subida, sin el tercer paso de la v2', JSON.stringify(d));
  console.log('JM7 Y otra vez la v2: zernio pruebas');
  w1 = web(['pruebas'], { ZERNIO_PRUEBAS_CLAVE: CZ });
  todas.push(w1.out);
  rv = await hasta('/v2/posts/' + OTRO);
  ok(w1.ok && /"ZERNIO_VERSION": "2"/.test(w1.out) && rv === '/v2/posts/' + OTRO, 'JM7 sin --v1, la función vuelve a la v2', rv);

  console.log('La clave');
  ok(todas.length > 70 && !todas.some(fugaDe), `ninguna de las ${todas.length} respuestas lleva la clave inventada, ni entera ni a trozos`);
}

main().catch(e => { fallos++; console.error(ver(e instanceof Fallo ? e.message : (e.stack || e))); })
  .finally(async () => {
    await cerrar();
    console.log(fallos ? `\n${fallos} FALLO(S) de ${n}` : `\nTodo en orden: ${n} de ${n}`);
    process.exit(fallos ? 1 : 0);
  });
