#!/usr/bin/env node
// Prueba de los avisos del iPhone (lote 5 de «Mesa 6.0»: servidor/mesa.sql esquema 7, servidor/funciones/avisos.ts, su servicio
// push simulado push-falso.ts, servidor/avisos-pruebas.sql y avisos-tarea.sql, y las órdenes `avisos`, `avisos-tarea` y
// `avisos-zernio` de tools/web.mjs). Node 18+, sin dependencias.
// Solo contra el proyecto de PRUEBAS (se niega con el real, si la Mesa de pruebas la usa un aparato que no es de prueba, y si en
// pruebas hay aparatos con avisos que no son del servicio simulado: nunca se manda nada a Apple), con usuarios inventados: un Kevin
// (dueño, con el código de su app), una clienta del portal de dos clientes inventados (Aurora Estudio, mensual; Bruma Café,
// esporádico) y alguien con sesión que no es de nada; y sin sesión.
//   1. Las órdenes, sin red: una copia de tools/ y servidor/ con un .env inventado en una carpeta temporal y un `fetch` falso.
//      Crean las claves una sola vez (.env con permisos 600), ponen los secretos que tocan, despliegan lo que toca (el simulado,
//      solo en pruebas), en el real sin --si no piden nada, nunca enseñan un secreto, y la tarea y el aviso de Zernio llevan la
//      llave y el secreto de .env. Solo esto: `node tests/avisos-servidor.mjs --sin-red` (no lee el .env del repo).
//   2. Contra pruebas: aplica mesa.sql y `avisos pruebas`; solo Kevin pone sus aparatos, su lista (con el turno), lee la clave y lo
//      de Zernio (los demás y una Mesa más vieja que la mínima, rechazados); topes; endpoints que no son de Apple, rechazados; la
//      pasada sin su llave, 401; manda al simulado lo que toca y nada más (la prueba DESCIFRA cada aviso con la clave privada de su
//      suscripción y comprueba el JSON declarativo y el JWT VAPID con la clave pública), no repite, la ventana de 15 min, un aviso
//      movido avisa otra vez, más de 3 se agrupan, 410 apaga el aparato, el resumen de las 21:00, el portal (aprobar, pedir
//      cambios, comentar; apagado no avisa pero el cursor avanza), «Probar aviso» y el aviso automático de Zernio (firma buena,
//      mala, sin cabecera, repetido, casado por mesaSlot y mesaClient y por hora y firma, una historia, «fallo» apagado, y lo que
//      la pasada recoge si no salió al momento); y `avisos-zernio` contra el Zernio simulado.
//   3. La tarea de cada minuto (`avisos-tarea pruebas si`): «Probar aviso» despierta a la función sin esperar a la pasada; y
//      `no` la quita. Se salta con --sin-tarea, o si la tarea ya estaba puesta antes de empezar (no se toca).
// Al final, también si algo falla o con Ctrl-C, borra sus filas, usuarios, clientes y aparatos, deja la lista, el turno y la mínima
// como estaban, y quita las funciones, los secretos, la tarea y el aviso de Zernio que no estaban antes de empezar. Las claves de los
// avisos de pruebas quedan en .env (AVISOS_PRUEBAS_…): se crean una sola vez.
//   node tests/avisos-servidor.mjs [--sin-tarea]
// Necesita en .env: SUPABASE_ACCESS_TOKEN, SUPABASE_PRUEBAS_REF, SUPABASE_PRUEBAS_PUBLICA y SUPABASE_PRUEBAS_SECRETA, y el esquema
// del portal aplicado en pruebas (`node tools/web.mjs esquema pruebas`). Aplica él mismo `mesa`, `avisos`, `zernio` (con una clave
// de Zernio inventada) y, salvo --sin-tarea, `avisos-tarea`.
import { createHash, createHmac, createPrivateKey, createPublicKey, randomBytes, sign, verify } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { proyecto, rest, cab, pedir, gestion, tapar, clave, releerEnv, usuarioPorCorreo, Fallo } from '../tools/web.mjs';
import { conCodigo } from './codigo-app.mjs';
import { suscripcion, descifrar, comprobarVapid } from './webpush.mjs';

const ARGS = process.argv.slice(2);
if (ARGS.some(a => !['pruebas', '--sin-red', '--sin-tarea'].includes(a))) { console.error('esta prueba solo corre contra el proyecto de pruebas (o --sin-red)'); process.exit(1); }
const SIN_RED = ARGS.includes('--sin-red');
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const RUN = randomBytes(4).toString('hex');
const sha = t => createHash('sha256').update(t).digest('hex');
const firmaDe = t => sha(String(t).trim().replace(/\r\n/g, '\n').normalize('NFC')).slice(0, 12);   // la del contrato (§2)
const espera = ms => new Promise(f => setTimeout(f, ms));

let fallos = 0, n = 0;
const OCULTAR = [];   // valores inventados de esta pasada que no deben salir en lo impreso
const ver = t => { let s = String(t); for (const x of OCULTAR) if (x) s = s.split(x).join('[clave]'); return SIN_RED ? s : tapar(s); };
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra !== undefined ? ' · ' + ver(extra).slice(0, 300) : '')); } };

// ---- 1. Las órdenes, sin red ---------------------------------------------------------------------------------------------------
// Una copia de tools/ y servidor/ con su propio .env inventado (así una clave creada nunca va al .env del repo) y un hijo con `fetch`
// falso: apunta lo que se pide y contesta como la API de gestión, la función y Zernio. Fuera de lo inventado, nada.
const FREF = { real: 'prueba' + '0'.repeat(10) + 'real', pruebas: 'prueba' + '0'.repeat(11) + 'pru' };
const STUB = `
  import { writeSync } from 'node:fs';
  const reg = [], R = JSON.parse(process.env.AVISOS_STUB || '{}');
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    if (!/^https:\\/\\/(api\\.supabase\\.com\\/v1\\/projects\\/(${FREF.real}|${FREF.pruebas})\\/|(${FREF.real}|${FREF.pruebas})\\.supabase\\.co\\/|zernio\\.com\\/api\\/v1\\/)/.test(url)) {
      reg.push({ fuera: url.slice(0, 80) }); throw new Error('fuera de lo inventado');
    }
    const h = o.headers || {};
    const e = { url, metodo: o.method || 'GET', auth: h.Authorization || h.authorization || null };
    if (o.body instanceof FormData) e.meta = JSON.parse(o.body.get('metadata'));
    else if (typeof o.body === 'string') { try { e.cuerpo = JSON.parse(o.body); } catch { e.cuerpo = o.body; } }
    reg.push(e);
    const J = (v, s = 200) => new Response(JSON.stringify(v), { status: s });
    if (/\\/database\\/query$/.test(url)) {
      const q = String(e.cuerpo && e.cuerpo.query);
      if (q.includes("to_regclass('mesa.avisos_config')")) return J([{ hay: R.hay !== false, pruebas: !!R.pruebas }]);
      if (q.includes('update mesa.avisos_config')) return J([{ antes: R.antes ?? null }]);
      if (q.includes('pg_extension')) return J([{ cron: true, net: true, secretos: 2 }]);
      if (q.includes('from cron.job')) return J([{ jobname: 'mesa-avisos', schedule: '* * * * *', active: true }]);
      return J([]);
    }
    if (/\\/functions\\/v1\\/avisos\\/tic$/.test(url)) return J({ ok: false, error: { codigo: 'llave', http: 401 } }, 401);
    if (/\\/webhooks\\/settings/.test(url)) {
      if (e.metodo === 'GET') return J({ webhooks: [{ _id: 'a'.repeat(24), name: 'mesa-avisos' }, { _id: 'b'.repeat(24), name: 'otro' }] });
      return J({ ok: true }, e.metodo === 'POST' ? 201 : 200);
    }
    return J({}, 201);
  };
  process.on('exit', () => writeSync(1, '\\n@@REG@@' + JSON.stringify(reg) + '\\n'));`;

function pruebaSinRed() {
  console.log('Las órdenes de tools/web.mjs, sin red');
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'avisos-sin-red-')));   // its real path: in the Mac /var is /private/var, and web.mjs only runs if argv[1] is its own path
  try {
    cpSync(join(RAIZ, 'tools'), join(dir, 'tools'), { recursive: true });
    cpSync(join(RAIZ, 'servidor'), join(dir, 'servidor'), { recursive: true });
    const ENV = join(dir, '.env');
    writeFileSync(ENV, '# .env inventado de la prueba de los avisos\n');
    chmodSync(ENV, 0o644);
    const leer = () => Object.fromEntries(readFileSync(ENV, 'utf8').split('\n').map(l => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map(m => [m[1], m[2]]));
    const CEN = 'zk-centinela-' + randomBytes(16).toString('hex'), FALSA = 'falsa-' + randomBytes(16).toString('hex');
    OCULTAR.push(CEN, FALSA);
    const base = { SUPABASE_REF: FREF.real, SUPABASE_PRUEBAS_REF: FREF.pruebas, SUPABASE_ACCESS_TOKEN: 'token-inventado-' + RUN, SUPABASE_REAL_TOKEN: 'token-inventado-' + RUN,
      SUPABASE_PUBLICA: 'sb_publishable_inventada', SUPABASE_PRUEBAS_PUBLICA: 'sb_publishable_inventada', SUPABASE_SECRETA: 'sb_secret_inventada', SUPABASE_PRUEBAS_SECRETA: 'sb_secret_inventada',
      ZERNIO_API_KEY: '', ZERNIO_PRUEBAS_CLAVE: '', SMTP_USUARIO: '', SMTP_CLAVE: '',
      ...Object.fromEntries(['PRUEBAS', 'REAL'].flatMap(p => ['VAPID_PUBLICA', 'VAPID_PRIVADA', 'ZERNIO_SECRETO', 'TIC'].map(k => [`AVISOS_${p}_${k}`, '']))) };
    const orden = (args, env = {}, stub = {}) => {
      let out = '', codigo = 0;
      try {
        out = execFileSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(STUB), join(dir, 'tools', 'web.mjs'), ...args],
          { encoding: 'utf8', env: { ...process.env, ...base, ...env, AVISOS_STUB: JSON.stringify(stub) }, stdio: ['ignore', 'pipe', 'pipe'] });
      } catch (e) { out = String(e.stdout || '') + String(e.stderr || ''); codigo = e.status || 1; }
      const m = out.match(/@@REG@@(.*)/);
      return { out: out.replace(/\n?@@REG@@.*\n?/, '\n'), codigo, reg: m ? JSON.parse(m[1]) : null };
    };
    const secretos = o => { const s = (o.reg || []).find(e => /\/secrets$/.test(e.url)); return s && Array.isArray(s.cuerpo) ? Object.fromEntries(s.cuerpo.map(x => [x.name, x.value])) : null; };
    const despliegues = o => (o.reg || []).filter(e => /functions\/deploy/.test(e.url)).map(e => `${e.meta.name}:${e.meta.verify_jwt}`).join();
    const consultas = o => (o.reg || []).filter(e => /\/database\/query$/.test(e.url)).map(e => String(e.cuerpo.query));
    const nada = o => o.reg && o.reg.length === 0;
    const fuga = (o, e) => [e.AVISOS_PRUEBAS_VAPID_PRIVADA, e.AVISOS_PRUEBAS_ZERNIO_SECRETO, e.AVISOS_PRUEBAS_TIC, e.AVISOS_REAL_VAPID_PRIVADA, e.AVISOS_REAL_ZERNIO_SECRETO, e.AVISOS_REAL_TIC, CEN, FALSA]
      .some(x => x && o.out.includes(x));

    let o = orden(['avisos-tarea', 'pruebas', 'si']);
    ok(o.codigo !== 0 && /antes, node tools\/web\.mjs avisos pruebas/.test(o.out) && nada(o), 'avisos-tarea antes de avisos: no hace nada y dice qué falta', o.out);
    o = orden(['avisos', 'real']);
    ok(o.codigo === 0 && /haria/.test(o.out) && nada(o) && !Object.keys(leer()).length, 'avisos real sin --si: dice lo que haría, sin pedir nada ni crear claves', o.out);
    o = orden(['avisos', 'pruebas', '--base=javascript:alert(1)']);
    ok(o.codigo !== 0 && nada(o) && !Object.keys(leer()).length, 'avisos con una --base que no es una dirección: no hace nada', o.out);
    o = orden(['avisos', 'pruebas'], { SUPABASE_PRUEBAS_REF: FREF.real });
    ok(o.codigo !== 0 && /real/.test(o.out) && nada(o), 'avisos pruebas, si pruebas es el real: no hace nada', o.out);

    o = orden(['avisos', 'pruebas']);
    let e = leer();
    OCULTAR.push(e.AVISOS_PRUEBAS_VAPID_PRIVADA, e.AVISOS_PRUEBAS_ZERNIO_SECRETO, e.AVISOS_PRUEBAS_TIC);
    const nuevas = ['AVISOS_PRUEBAS_VAPID_PUBLICA', 'AVISOS_PRUEBAS_VAPID_PRIVADA', 'AVISOS_PRUEBAS_ZERNIO_SECRETO', 'AVISOS_PRUEBAS_TIC'];
    ok(o.codigo === 0 && nuevas.every(k => e[k]) && Object.keys(e).length === 4 && (statSync(ENV).mode & 0o777) === 0o600, 'avisos pruebas: crea las cuatro claves en .env, con permisos 600', o.out);
    let par = false;
    try {
      const pub = Buffer.from(e.AVISOS_PRUEBAS_VAPID_PUBLICA, 'base64url'), m = randomBytes(16);
      const jwk = { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') };
      par = pub.length === 65 && pub[0] === 4 && verify('sha256', m, createPublicKey({ key: jwk, format: 'jwk' }), sign('sha256', m, createPrivateKey({ key: { ...jwk, d: e.AVISOS_PRUEBAS_VAPID_PRIVADA }, format: 'jwk' })));
    } catch { par = false; }
    ok(par, 'la clave VAPID es un par P-256 (la pública de 65 bytes firma con la privada)');
    let s = secretos(o);
    ok(s && s.AVISOS_VAPID_PUBLICA === e.AVISOS_PRUEBAS_VAPID_PUBLICA && s.AVISOS_VAPID_PRIVADA === e.AVISOS_PRUEBAS_VAPID_PRIVADA && s.AVISOS_ZERNIO_SECRETO === e.AVISOS_PRUEBAS_ZERNIO_SECRETO
      && s.AVISOS_TIC === e.AVISOS_PRUEBAS_TIC && s.AVISOS_PRUEBAS === '1' && s.AVISOS_BASE === 'http://127.0.0.1:8080/mesa/movil.html' && Object.keys(s).length === 6,
      'pone los seis secretos de la función, con AVISOS_PRUEBAS=1 y la dirección de una copia', JSON.stringify(Object.keys(s || {})));
    ok(despliegues(o) === 'push-falso:false,avisos:false', 'despliega el simulado y la función, los dos sin JWT, después de los secretos', despliegues(o));
    const qs = consultas(o);
    ok(qs.some(q => q.includes('create table if not exists mesa.avisos_pruebas')) && qs.some(q => q.includes(`'https://${FREF.pruebas}.supabase.co/functions/v1/push-falso/'`))
      && qs.some(q => q.includes(`vapid_publica = '${e.AVISOS_PRUEBAS_VAPID_PUBLICA}'`)), 'aplica avisos-pruebas.sql, abre el simulado de ese proyecto y pone la clave pública');
    ok(!fuga(o, e) && /"sin_llave": "rechazada \(401\)"/.test(o.out), 'no enseña ningún secreto y la función sin llave contesta 401', o.out);
    const antes = readFileSync(ENV, 'utf8');
    o = orden(['avisos', 'pruebas', '--base=https://pruebas.example/mesa/movil.html']);
    s = secretos(o);
    ok(o.codigo === 0 && readFileSync(ENV, 'utf8') === antes && s && s.AVISOS_VAPID_PUBLICA === e.AVISOS_PRUEBAS_VAPID_PUBLICA && s.AVISOS_TIC === e.AVISOS_PRUEBAS_TIC
      && s.AVISOS_BASE === 'https://pruebas.example/mesa/movil.html', 'otra vez: las mismas claves de .env (sin tocarlo) y la --base nueva', o.out);
    writeFileSync(ENV, antes.replace(/^AVISOS_PRUEBAS_VAPID_PRIVADA=.*\n/m, ''));
    o = orden(['avisos', 'pruebas']);
    ok(o.codigo !== 0 && /sin su pareja/.test(o.out) && nada(o), 'con la pública sin la privada en .env: no crea otras (las suscripciones van atadas a ella)', o.out);
    writeFileSync(ENV, antes);

    o = orden(['avisos', 'real', '--si'], {}, { pruebas: true });
    ok(o.codigo !== 0 && /avisos_pruebas/.test(o.out) && !secretos(o) && !despliegues(o) && !leer().AVISOS_REAL_TIC, 'avisos real --si, si el real tiene mesa.avisos_pruebas: no sigue ni crea claves', o.out);
    o = orden(['avisos', 'real', '--si', '--base=https://otra.example/movil.html']);
    ok(o.codigo !== 0 && nada(o), 'avisos real con --base: no', o.out);
    o = orden(['avisos', 'real', '--si']);
    e = leer();
    OCULTAR.push(e.AVISOS_REAL_VAPID_PRIVADA, e.AVISOS_REAL_ZERNIO_SECRETO, e.AVISOS_REAL_TIC);
    s = secretos(o);
    ok(o.codigo === 0 && e.AVISOS_REAL_TIC && e.AVISOS_REAL_TIC !== e.AVISOS_PRUEBAS_TIC && s && s.AVISOS_PRUEBAS === '0' && s.AVISOS_BASE === 'https://mesa.uribevisuals.studio/movil.html'
      && s.AVISOS_TIC === e.AVISOS_REAL_TIC, 'avisos real --si: sus propias claves, AVISOS_PRUEBAS=0 y la Mesa de siempre', o.out);
    ok(despliegues(o) === 'avisos:false' && !consultas(o).some(q => q.includes('avisos_pruebas (id, prefijo)') || q.includes('create table if not exists mesa.avisos_pruebas')), 'en el real, solo la función: ni el simulado ni avisos-pruebas.sql', despliegues(o));
    ok(!fuga(o, e), 'y no enseña ningún secreto');

    o = orden(['avisos-tarea', 'pruebas', 'si']);
    let q = consultas(o).find(x => x.includes('cron.schedule')) || '';
    ok(o.codigo === 0 && q.includes(`v_acc text := 'si'`) && q.includes(`v_url text := 'https://${FREF.pruebas}.supabase.co/functions/v1/avisos/tic'`) && q.includes(`v_llave text := '${e.AVISOS_PRUEBAS_TIC}'`)
      && !/'__AVISOS_[A-Z]+__'/.test(q), 'avisos-tarea pruebas si: la dirección de la pasada y la llave AVISOS_PRUEBAS_TIC, en el SQL que va a Vault', o.out);
    ok(!q.includes('sb_secret_') && !q.includes(e.AVISOS_REAL_TIC) && !fuga(o, e), 'nunca la clave secreta del proyecto ni otra llave, y no la enseña');
    o = orden(['avisos-tarea', 'pruebas', 'no']);
    q = consultas(o).find(x => x.includes('cron.unschedule')) || '';
    ok(o.codigo === 0 && q.includes(`v_acc text := 'no'`) && q.includes(`v_llave text := ''`), 'avisos-tarea pruebas no: la quita (sin la llave)', o.out);
    o = orden(['avisos-tarea', 'real', 'si']);
    ok(o.codigo === 0 && /haria/.test(o.out) && nada(o), 'avisos-tarea real sin --si: dice lo que haría, sin pedir nada', o.out);

    o = orden(['avisos-zernio', 'pruebas', 'si']);
    ok(o.codigo !== 0 && /ZERNIO_PRUEBAS_CLAVE/.test(o.out) && nada(o), 'avisos-zernio pruebas sin clave inventada: no hace nada', o.out);
    o = orden(['avisos-zernio', 'pruebas', 'si'], { ZERNIO_PRUEBAS_CLAVE: CEN });
    ok(o.codigo !== 0 && nada(o), 'con una clave que no es «falsa-…»: tampoco (nunca Zernio de verdad)', o.out);
    o = orden(['avisos-zernio', 'pruebas', 'si'], { ZERNIO_PRUEBAS_CLAVE: FALSA });
    const zr = (o.reg || []).filter(x => /webhooks\/settings/.test(x.url));
    const alta = zr.find(x => x.metodo === 'POST');
    ok(o.codigo === 0 && zr.every(x => x.url.startsWith(`https://${FREF.pruebas}.supabase.co/functions/v1/zernio-falso/`) && x.auth === 'Bearer ' + FALSA)
      && zr.map(x => x.metodo).join() === 'GET,DELETE,POST' && /[?&]webhookId=a{24}$/.test(zr[1].url), 'avisos-zernio pruebas si: contra el simulado, quita el suyo de antes (no el otro) y da de alta uno', o.out);
    ok(alta && alta.cuerpo.name === 'mesa-avisos' && alta.cuerpo.url === `https://${FREF.pruebas}.supabase.co/functions/v1/avisos/zernio` && alta.cuerpo.events.join() === 'post.failed,post.partial,post.published'
      && alta.cuerpo.secret === e.AVISOS_PRUEBAS_ZERNIO_SECRETO, 'con la dirección de la función, post.failed, post.partial y post.published (D-648) y el secreto de .env', JSON.stringify(alta && { ...alta.cuerpo, secret: '…' }));
    ok(!fuga(o, e), 'y no enseña ni la clave ni el secreto');
    o = orden(['avisos-zernio', 'pruebas', 'no'], { ZERNIO_PRUEBAS_CLAVE: FALSA });
    ok(o.codigo === 0 && (o.reg || []).map(x => x.metodo).join() === 'GET,DELETE', 'avisos-zernio pruebas no: solo lo quita', o.out);
    o = orden(['avisos-zernio', 'real', 'si'], { ZERNIO_API_KEY: CEN });
    ok(o.codigo === 0 && /haria/.test(o.out) && nada(o), 'avisos-zernio real sin --si: dice lo que haría, sin pedir nada', o.out);
    o = orden(['avisos-zernio', 'real', 'si', '--si'], { ZERNIO_API_KEY: FALSA });
    ok(o.codigo !== 0 && nada(o), 'avisos-zernio real con una clave inventada: no', o.out);
    o = orden(['avisos-zernio', 'real', 'si', '--si'], { ZERNIO_API_KEY: CEN });
    const zreal = (o.reg || []).filter(x => /webhooks\/settings/.test(x.url));
    ok(o.codigo === 0 && zreal.length === 3 && zreal.every(x => x.url.startsWith('https://zernio.com/api/v1/') && x.auth === 'Bearer ' + CEN)
      && zreal[2].cuerpo.secret === e.AVISOS_REAL_ZERNIO_SECRETO && zreal[2].cuerpo.url === `https://${FREF.real}.supabase.co/functions/v1/avisos/zernio`, 'avisos-zernio real --si: a Zernio, con ZERNIO_API_KEY y el secreto del real', o.out);
    ok(!fuga(o, e), 'y no enseña ni la clave ni el secreto');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// Lo publicado en la función (esquema 11, D-648), sin red: normalizar y decidir
async function pruebaFuncionSinRed() {
  console.log('Lo publicado, en la función (sin red)');
  const A = await import('../servidor/funciones/avisos.ts');
  const ev = { id: 'e1', event: 'post.published', timestamp: '2031-01-15T10:00:40.000Z', post: { _id: 'p1', scheduledFor: '2031-01-15T10:00:00.000Z', metadata: { mesaSlot: 's1', mesaClient: 'aurora' }, platforms: [{ platform: 'instagram', status: 'published' }] } };
  const f = await A.normalizar(ev, new TextEncoder().encode(JSON.stringify(ev)));
  ok(f && f.evento === 'post.published' && f.error === null && f.categoria === null && f.post === 'p1', 'normalizar: post.published, sin error ni categoría', JSON.stringify(f));
  ok((await A.normalizar({ event: 'webhook.test', test: true }, new Uint8Array())) === null, 'normalizar: el de prueba de Zernio, ignorado');
  ok((await A.normalizar({ event: 'post.published', test: true, id: 'evt-t', post: { _id: 'p1', metadata: { mesaSlot: 's1', mesaClient: 'aurora' } } }, new Uint8Array())) === null, 'normalizar: una prueba de Zernio con un evento de verdad, ignorada (revisión de seguridad, B2)');
  const f2 = await A.normalizar({ event: 'post.published', id: 'evt-h', timestamp: '2031-01-15T12:00:00.000Z', post: { _id: 'p1', publishedAt: '2031-01-15T10:00:00.000Z' } }, new Uint8Array());
  ok(f2 && f2.hora === '2031-01-15T10:00:00.000Z', 'normalizar: la hora de una publicada, cuando salió (publishedAt), no la del envío (B1)', JSON.stringify(f2));
  const base = { ahora: '2031-01-15T10:01:00Z', enviados: [], aparatos: [], avisos: [], local: { dia: '2031-01-15', h: 10, m: 1 } };
  const publ = { id: 'z1', evento: 'post.published', es_historia: false, tablero: 'aurora-2031-01', slot: 's1', nombre: 'Carta de invierno', cliente: 'Aurora Estudio' };
  const his = { id: 'z2', evento: 'post.published', es_historia: true, cliente: 'Aurora Estudio', nombre: 'Historia' };
  let d = A.decidir({ ...base, auto: { ppub: true, hpub: false }, publicadas: [publ, his], zernio: [] });
  ok(d.envios.length === 1 && d.envios[0].titulo === 'Publicado · Carta de invierno' && d.envios[0].cuerpo === 'Aurora Estudio' && d.envios[0].abrir === 'pub/aurora-2031-01/s1' && d.envios[0].urgente === false && d.zernio.join() === 'z1,z2',
    'decidir: «Publicado · <nombre>» con «Al publicarse»; la historia, sin el suyo; las dos quedan avisadas', JSON.stringify(d));
  d = A.decidir({ ...base, auto: { ppub: false, hpub: true }, publicadas: [publ, his] });
  ok(d.envios.length === 1 && d.envios[0].titulo === 'Publicada · Historia' && d.envios[0].abrir === 'hoy', 'decidir: «Publicada · Historia», a Hoy', JSON.stringify(d.envios));
  d = A.decidir({ ...base, auto: { fallo: true }, zernio: [{ ...publ, id: 'z3' }] });
  ok(!d.envios.length && d.zernio.join() === 'z3', 'decidir: una publicada en `zernio` nunca como fallo', JSON.stringify(d.envios));
  const fh = { id: 'z4', evento: 'post.failed', es_historia: true, cliente: 'Aurora Estudio', nombre: 'Historia' };
  ok(!A.decidir({ ...base, auto: { fallo: true, hfallo: false }, zernio: [fh] }).envios.length, 'decidir: el fallo de una historia con «hfallo» apagado, sin aviso');
  ok(A.decidir({ ...base, auto: { fallo: true }, zernio: [fh] }).envios.length === 1, 'decidir: una lista de antes (sin «hfallo»), con «fallo»');
  ok(A.decidir({ ...base, auto: { fallo: false, hfallo: true }, zernio: [fh] }).envios.length === 1, 'decidir: con «hfallo», aunque «fallo» esté apagado');
  d = A.decidir({ ...base, auto: { resumen: true }, local: { dia: '2031-01-15', h: 21, m: 0 }, pubs: [{ tablero: 'a', id: 's1', estado: 'programado', t: '2031-01-15T10:00:00Z', nombre: 'Carta', cliente: 'Aurora' }], zernio_dia: [{ ...publ, mesa: 'a|s1' }] });
  ok(d.envios.length === 1 && d.envios[0].titulo === 'Hoy: 1 publicada', 'decidir: el resumen no cuenta una publicada como fallo', JSON.stringify(d.envios));
}

if (SIN_RED) {
  try { pruebaSinRed(); await pruebaFuncionSinRed(); } catch (e) { fallos++; console.error(ver(e.stack || e)); }
  console.log(fallos ? `\n${fallos} FALLO(S) de ${n}` : `\nTodo en orden: ${n} de ${n}`);
  process.exit(fallos ? 1 : 0);
}

// ---- 2. Contra el proyecto de pruebas ------------------------------------------------------------------------------------------
const P = proyecto('pruebas');
if (!P.publica || !P.secreta) { console.error('faltan las claves pública y secreta del proyecto de pruebas en .env'); process.exit(1); }
if (clave('SUPABASE_REF') === P.ref) { console.error('el proyecto de pruebas es el real: esta prueba no corre ahí'); process.exit(1); }
const S = P.secreta;
const WEB = fileURLToPath(new URL('../tools/web.mjs', import.meta.url));
const FN = `${P.url}/functions/v1/avisos`, FALSO = `${P.url}/functions/v1/push-falso/`;
const BASE = 'http://127.0.0.1:9999/mesa/movil.html';
const APP = '4.76', VIEJA = '4.9', MINIMA = '4.10';
const DK = 'prueba-avk-' + RUN, DK2 = 'prueba-av2-' + RUN;     // dos aparatos inventados de Kevin
const CORREO = { k: 'kevin@avisos-pruebas.test', a: 'ana@avisos-pruebas.test', n: 'nadie@avisos-pruebas.test' };
const CLAVE = 'Pr-' + randomBytes(16).toString('hex');
const AUR = { id: 'prueba-aurora', nombre: 'Aurora Estudio', servicio: 'redes' }, BRU = { id: 'prueba-bruma', nombre: 'Bruma Café', servicio: 'sesiones' };
const TAB = 'prueba-aurora-2031-01', TAB2 = 'prueba-aurora-2031-02', TABR = 'prueba-aurora-2031-03';
const SL = k => `${k}-${RUN}`;
const pidDe = (cli, id) => sha(cli + '|' + id).slice(0, 16);   // web.js `pidDe`
const SES = SL('tk');
const CZ = 'falsa-' + randomBytes(16).toString('hex');           // la clave de Zernio inventada de esta pasada
const SLUGS = ['avisos', 'push-falso', 'zernio', 'zernio-falso'];
const SECRETOS_F = ['AVISOS_VAPID_PUBLICA', 'AVISOS_VAPID_PRIVADA', 'AVISOS_ZERNIO_SECRETO', 'AVISOS_TIC', 'AVISOS_BASE', 'AVISOS_PRUEBAS', 'ZERNIO_API_KEY', 'ZERNIO_BASE', 'ZERNIO_CORS_LOCAL', 'ZERNIO_BASE_V2', 'ZERNIO_VERSION'];   // mesa-100 · lote 5: los dos de la v2 (D-717)
const CAP1 = 'Carta de invierno ' + RUN, CAP2 = 'Detrás de la barra\r\nCafé de olla ' + RUN;
const PUBS = [
  { tablero: TAB, id: SL('s1'), pid: pidDe(AUR.id, SL('s1')), t: '2031-01-15T10:00:00.000Z', cliente: AUR.nombre, nombre: 'Carta de invierno', tipo: 'Foto', estado: 'programado', firma: firmaDe(CAP1) },
  { tablero: TAB, id: SL('s2'), pid: pidDe(AUR.id, SL('s2')), t: '2031-01-15T12:00:00.000Z', cliente: AUR.nombre, nombre: 'Detrás de la barra', tipo: 'Carrusel', estado: 'programado', firma: firmaDe(CAP2) },
  { tablero: TAB2, id: SL('s1'), pid: pidDe(AUR.id, SL('s1') + '-feb'), t: '2031-02-20T10:00:00.000Z', cliente: AUR.nombre, nombre: 'Carta de febrero', tipo: 'Foto', estado: 'programado', firma: null },
  // el día del resumen (20 de marzo, hora de Madrid +01:00): dos que salen, una cancelada, una que falla y una de después de las 21:00
  { tablero: TABR, id: SL('r1'), pid: pidDe(AUR.id, SL('r1')), t: '2031-03-20T09:00:00.000Z', cliente: AUR.nombre, nombre: 'Primavera', tipo: 'Foto', estado: 'programado', firma: null },
  { tablero: TABR, id: SL('r2'), pid: pidDe(AUR.id, SL('r2')), t: '2031-03-20T11:00:00.000Z', cliente: AUR.nombre, nombre: 'Terraza', tipo: 'Foto', estado: 'publicado', firma: null },
  { tablero: TABR, id: SL('r3'), pid: pidDe(AUR.id, SL('r3')), t: '2031-03-20T12:00:00.000Z', cliente: AUR.nombre, nombre: 'Cancelada', tipo: 'Foto', estado: 'cancelado', firma: null },
  { tablero: TABR, id: SL('r4'), pid: pidDe(AUR.id, SL('r4')), t: '2031-03-20T13:00:00.000Z', cliente: AUR.nombre, nombre: 'Fallida', tipo: 'Foto', estado: 'programado', firma: null },
  { tablero: TABR, id: SL('r5'), pid: pidDe(AUR.id, SL('r5')), t: '2031-03-20T22:00:00.000Z', cliente: AUR.nombre, nombre: 'Noche', tipo: 'Foto', estado: 'programado', firma: null },
];
const VER1 = sha('v1' + RUN), VER2 = sha('v2' + RUN);
const SUS = { ok: suscripcion(), b410: suscripcion(), c500: suscripcion(), d2: suscripcion() };
const EP = { ok: `${FALSO}ok/${SL('a')}`, b410: `${FALSO}410/${SL('b')}`, c500: `${FALSO}500/${SL('c')}`, d2: `${FALSO}ok/${SL('d')}` };
const RUTA_SUS = Object.fromEntries(Object.entries(EP).map(([k, e]) => [e.slice(FALSO.length), SUS[k]]));

async function sql(q) {
  const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: q } });
  if (!r.ok) throw new Fallo(`SQL de la prueba (${r.status}) en «${String(q).replace(/\s+/g, ' ').slice(0, 90)}…»: ${r.text}`);
  return r.json || [];
}
function web(args, env = {}) {   // una orden de tools/web.mjs contra pruebas; su salida no se imprime sin tapar
  try { return { ok: true, out: execFileSync(process.execPath, [WEB, args[0], 'pruebas', ...args.slice(1)], { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }) }; }
  catch (e) { return { ok: false, out: tapar(String(e.stdout || '') + String(e.stderr || e.message)) }; }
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
const servicio = (ruta, o = {}) => rest(P, ruta, { ...o, apikey: S });
const rpcDe = tk => (fn, args) => rest(P, 'rpc/' + fn, { method: 'POST', token: tk || undefined, body: args || {} });
const bien = r => r.ok && r.json && r.json.ok === true;
const rech = (r, codigo, http) => r.ok && r.json && r.json.ok === false && r.json.error && r.json.error.codigo === codigo && (http === undefined || r.json.error.http === http);

// Lo de antes (solo nombres, nunca valores de secretos) y la limpieza.
let ANTES = null, FOTO = null, TAREA_ANTES = null, TAREA_PUESTA = false, WEBHOOK_PUESTO = false;
async function nombres() {
  const f = await gestion(`projects/${P.ref}/functions`), s = await gestion(`projects/${P.ref}/secrets`);
  if (!f.ok || !Array.isArray(f.json) || !s.ok || !Array.isArray(s.json)) throw new Fallo(`no se pudo leer funciones y secretos de pruebas (${f.status}, ${s.status})`);
  return { funciones: f.json.map(x => x.slug).filter(x => SLUGS.includes(x)).sort(), secretos: s.json.map(x => x.name).filter(x => SECRETOS_F.includes(x)).sort() };
}
const borrarAct = cond => sql(`select set_config('mesa.poda', '1', true); delete from mesa.actividad a where ${cond};`);
async function limpiarDatos() {
  const hay = (await sql(`select to_regclass('mesa.avisos_config') is not null as hay, to_regclass('mesa.avisos_falso') is not null as falso,
    to_regclass('mesa.zernio_falso_webhooks') is not null as zf`))[0];
  if (hay.hay) {
    await sql(`delete from mesa.avisos_aparatos where endpoint like '${FALSO}%' and (dispositivo like 'prueba-%' or endpoint like '%${RUN}%');
      delete from mesa.avisos_enviados where k like '%${RUN}%' or k in ('resumen|2031-03-20');
      delete from mesa.zernio_eventos where id like 'evt-${RUN}-%';`);
  }
  if (hay.falso) await sql(`delete from mesa.avisos_falso where ruta like '%${RUN}%'`);
  await sql(`delete from mesa.dispositivos where dispositivo like 'prueba-%'`);
  await borrarAct(`a.dispositivo like 'prueba-%'`);
  for (const c of [AUR, BRU]) {
    await servicio(`clientes?id=eq.${c.id}`, { method: 'DELETE' });
    await servicio(`clientes_borrados?id=eq.${c.id}`, { method: 'DELETE' });   // la reserva del id inventado
  }
  for (const c of Object.values(CORREO)) {
    const u = await usuarioPorCorreo(P, c).catch(() => null);
    if (u) {
      await borrarAct(`a.usuario = '${u.id}'`);
      await servicio(`duenos?user_id=eq.${u.id}`, { method: 'DELETE' }); await pedir(`${P.url}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: cab(S) });
    }
  }
  await sql(`delete from mesa.portal_aparatos a where not exists (select 1 from auth.users u where u.id = a.usuario);
    delete from mesa.portal_codigos c where not exists (select 1 from auth.users u where u.id = c.usuario);`);
}
async function restaurar() {
  if (!FOTO) return;
  const t = { ...FOTO.t };
  if (/^prueba-/.test(t.dispositivo || '')) Object.assign(t, { dispositivo: null, desde: null, latido: null, cola: null, cola_desde: null });
  if (/^prueba-/.test(t.pide || '')) Object.assign(t, { pide: null, pide_desde: null, pide_ultima: null });
  await sql(`update mesa.turno x set (numero, dispositivo, desde, latido, cola, cola_desde, pide, pide_desde, pide_ultima) =
    (select greatest(s.numero, x.numero), s.dispositivo, s.desde, s.latido, s.cola, s.cola_desde, s.pide, s.pide_desde, s.pide_ultima
       from jsonb_populate_record(null::mesa.turno, '${JSON.stringify(t).replace(/'/g, "''")}'::jsonb) s) where x.id`);
  if (/^[0-9]{1,4}\.[0-9]{1,4}$/.test(FOTO.v)) await sql(`update mesa.ajustes set version_minima = '${FOTO.v}' where id`);
  if (FOTO.lista) await sql(`insert into mesa.avisos_lista (id, valor, huella, puesta, dispositivo)
      select true, s.valor, s.huella, s.puesta, s.dispositivo from jsonb_populate_record(null::mesa.avisos_lista, '${JSON.stringify(FOTO.lista).replace(/'/g, "''")}'::jsonb) s
      on conflict (id) do update set valor = excluded.valor, huella = excluded.huella, puesta = excluded.puesta, dispositivo = excluded.dispositivo`);
  else await sql(`delete from mesa.avisos_lista where id`);
}
async function quitarLoNuevo() {
  if (!ANTES) return;
  const ahora = await nombres();
  const sobra = SECRETOS_F.filter(x => !ANTES.secretos.includes(x) && ahora.secretos.includes(x));
  if (sobra.length) { const r = await gestion(`projects/${P.ref}/secrets`, { method: 'DELETE', body: sobra }); if (!r.ok) throw new Fallo(`no se pudieron quitar los secretos (${r.status}): ${r.text}`); }
  for (const slug of SLUGS.filter(x => !ANTES.funciones.includes(x) && ahora.funciones.includes(x))) {
    const r = await gestion(`projects/${P.ref}/functions/${slug}`, { method: 'DELETE' });
    if (!r.ok && r.status !== 404) throw new Fallo(`no se pudo quitar la función ${slug} (${r.status}): ${r.text}`);
  }
}
let cerrando = null;
const cerrar = () => cerrando || (cerrando = (async () => {
  if (TAREA_PUESTA) { const w = web(['avisos-tarea', 'no']); if (!w.ok) { fallos++; console.error('quitar la tarea: ' + ver(w.out)); } }
  if (WEBHOOK_PUESTO) { const w = web(['avisos-zernio', 'no'], { ZERNIO_PRUEBAS_CLAVE: CZ }); if (!w.ok) { fallos++; console.error('quitar el aviso de Zernio: ' + ver(w.out)); } }
  try { await limpiarDatos(); } catch (e) { fallos++; console.error('limpieza: ' + ver(e.message)); }
  try { await restaurar(); } catch (e) { fallos++; console.error('restaurar el turno, la mínima y la lista: ' + ver(e.message)); }
  try { await quitarLoNuevo(); } catch (e) { fallos++; console.error('funciones y secretos: ' + ver(e.message)); }
  if (ANTES) {
    try {
      const d = await nombres();
      ok(JSON.stringify(d) === JSON.stringify(ANTES), 'al terminar, las funciones y los secretos de pruebas, como estaban', JSON.stringify(d));
      if (TAREA_ANTES) {
        const x = (await sql(`select (select array_agg(extname order by extname) from pg_extension where extname in ('pg_cron', 'pg_net')) as ext`))[0];
        ok(JSON.stringify(x.ext || []) === JSON.stringify(TAREA_ANTES.ext || []), 'y pg_cron y pg_net, como estaban', JSON.stringify(x.ext));
      }
    } catch (e) { fallos++; console.error(ver(e.message)); }
  }
})());
process.on('SIGINT', () => { console.log('\nCortado: limpiando el proyecto de pruebas…'); fallos++; cerrar().finally(() => process.exit(130)); });

// La función: la pasada (con su llave y la hora fijada) y el aviso de Zernio (firmado). El texto tal cual.
async function llamar(ruta, cuerpo, h = {}) {
  let r;
  try { r = await fetch(FN + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), signal: AbortSignal.timeout(60000) }); }
  catch (e) { return { status: 0, text: 'sin conexión: ' + e.message, json: null }; }
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* no es JSON */ }
  return { status: r.status, text, json };
}
let TIC = '', ZSEC = '', VPUB = '';
async function tic(ahora) {   // si otra pasada está en marcha (la tarea), se espera a que acabe
  for (let i = 0; i < 20; i++) {
    const r = await llamar('/tic', ahora ? { ahora } : {}, { 'x-avisos-tic': TIC });
    if (!(r.json && r.json.ocupado)) return r;
    await espera(3000);
  }
  return { status: 0, text: 'ocupada siempre', json: null };
}
const firmar = t => createHmac('sha256', ZSEC).update(t).digest('hex');
const zernio = (ev, h) => { const t = JSON.stringify(ev); return llamar('/zernio', t, h === undefined ? { 'X-Zernio-Signature': firmar(t) } : h); };

// Lo que recibió el servicio simulado desde la última marca, descifrado con la suscripción de su ruta.
let NF = 0;
const marcar = async () => { NF = +(await sql('select coalesce(max(n), 0) as m from mesa.avisos_falso'))[0].m; };
async function llegados() {
  const f = await sql(`select n, ruta, cabeceras, cuerpo from mesa.avisos_falso where n > ${NF} and que = 'push' and ruta like '%${RUN}%' order by n`);
  return f.map(x => {
    let aviso = null, error = null;
    try { aviso = JSON.parse(descifrar(Buffer.from(x.cuerpo, 'base64'), RUTA_SUS[x.ruta])); } catch (e) { error = e.message; }
    return { ruta: x.ruta, endpoint: FALSO + x.ruta, h: x.cabeceras || {}, aviso, error, titulo: aviso && aviso.notification && aviso.notification.title };
  });
}
const al = (l, k) => l.filter(x => x.ruta === EP[k].slice(FALSO.length));
const titulos = l => l.map(x => x.titulo).join(' | ');

let TURNO = 0;
function lista({ auto = {}, avisos = [], pubs = PUBS, ...mas } = {}) {
  const l = { v: 1, hecha: new Date().toISOString(), tz: 'Europe/Madrid',
    auto: { fallo: false, cliente: false, reel: false, resumen: false, laliga: false, caduca: false, ...auto }, avisos, pubs, ...mas };
  return { ...l, huella: sha(JSON.stringify(l) + Math.random()) };   // cada lista, su huella (la de verdad la calcula la Mesa)
}
const av = (k, t, titulo, abrir = 'tareas') => ({ k: `tar|${SL(k)}|${t}`, t, tipo: 'tar', titulo, cuerpo: 'Bruma Café', abrir });

async function main() {
  console.log(`Avisos del iPhone · proyecto de pruebas ${P.ref}`);
  if ((await sql(`select to_regclass('mesa.turno') is not null as hay`))[0].hay) {
    const t = (await sql(`select dispositivo, extract(epoch from now() - latido) as hace from mesa.turno where id`))[0];
    if (t && t.dispositivo && !/^prueba-/.test(t.dispositivo) && t.hace !== null && +t.hace < 120) {
      console.error('la Mesa de pruebas la está usando un aparato que no es de prueba (latido de hace menos de 2 minutos): no se toca');
      process.exit(1);
    }
  }
  ANTES = await nombres();
  const CK0 = await sql(`select oid::text as o, pg_get_constraintdef(oid) as d from pg_constraint where conrelid = to_regclass('mesa.zernio_eventos') and conname = 'zernio_eventos_evento_check'`);   // para ver que aplicarlo otra vez no lo toca (segunda ronda, 7)
  let w = web(['mesa']);
  ok(w.ok && /"ahora": ([7-9]|[1-9]\d)\b/.test(w.out), 'tools/web.mjs mesa pruebas aplica mesa.sql con el esquema 7 o posterior (8: la guardia, D-481; 9: el editor del otro aparato, D-567)', w.out);
  if (!w.ok) throw new Fallo('sin mesa.sql no hay nada que probar');
  const deVerdad = (await sql(`select count(*)::int as n from mesa.avisos_aparatos where activo and endpoint not like '%/functions/v1/push-falso/%'`))[0].n;
  if (deVerdad) { console.error(`en pruebas hay ${deVerdad} aparato(s) con avisos de verdad: la prueba les mandaría avisos inventados; quítalos antes`); ANTES = null; process.exit(1); }
  const lt = (await sql(`select to_jsonb(l) as l from mesa.avisos_lista l where l.id`))[0];
  FOTO = (await sql(`select to_jsonb(t) - 'orden' as t, (select version_minima from mesa.ajustes where id) as v from mesa.turno t where id`))[0];
  FOTO.lista = lt ? lt.l : null;
  TAREA_ANTES = (await sql(`select (select array_agg(extname order by extname) from pg_extension where extname in ('pg_cron', 'pg_net')) as ext,
    exists (select 1 from pg_extension where extname = 'pg_cron') as cron`))[0];
  if (TAREA_ANTES.cron) TAREA_ANTES.tarea = !!(await sql(`select 1 from cron.job where jobname = 'mesa-avisos'`)).length;
  await limpiarDatos();

  console.log('La orden avisos');
  w = web(['avisos', `--base=${BASE}`]);
  ok(w.ok && /avisos desplegada/.test(w.out) && /push-falso desplegada/.test(w.out) && /"sin_llave": "rechazada \(401\)"/.test(w.out), 'tools/web.mjs avisos pruebas despliega la función y el simulado; sin llave, 401', w.out);
  if (!w.ok) throw new Fallo('sin la función no hay nada que probar');
  releerEnv();
  TIC = clave('AVISOS_PRUEBAS_TIC'); ZSEC = clave('AVISOS_PRUEBAS_ZERNIO_SECRETO'); VPUB = clave('AVISOS_PRUEBAS_VAPID_PUBLICA');
  ok(TIC && ZSEC && /^B[A-Za-z0-9_-]{86}$/.test(VPUB), 'y las claves quedan en .env (AVISOS_PRUEBAS_…)');
  ok(!/AVISOS_PRUEBAS_TIC=|AVISOS_PRUEBAS_VAPID_PRIVADA=/.test(w.out) && !w.out.includes(TIC) && !w.out.includes(ZSEC), 'sin enseñar ningún secreto');
  const cfg = (await sql(`select vapid_publica, (select prefijo from mesa.avisos_pruebas where id) as prefijo from mesa.avisos_config where id`))[0];
  ok(cfg.vapid_publica === VPUB && cfg.prefijo === FALSO, 'la clave pública en mesa.avisos_config y el simulado de este proyecto abierto en mesa.avisos_pruebas');
  const ep = (await sql(`select mesa.avisos_endpoint_ok('https://web.push.apple.com/QGv${RUN}') as apple, mesa.avisos_endpoint_ok('${EP.ok}') as falso,
    mesa.avisos_endpoint_ok('https://malo.example/push') as malo, mesa.avisos_endpoint_ok('http://web.push.apple.com/x') as http,
    mesa.avisos_endpoint_ok('https://web.push.apple.com.malo.example/x') as imita, mesa.avisos_endpoint_ok('${FALSO.replace(P.ref, 'abcdefghijklmnopqrst')}ok/x') as otro`))[0];
  ok(ep.apple && ep.falso && !ep.malo && !ep.http && !ep.imita && !ep.otro, 'endpoints: Apple sí, el simulado de este proyecto sí; otro host, http, uno que imita a Apple u otro proyecto, no', JSON.stringify(ep));

  // Sembrar: usuarios, clientes, publicaciones y una sesión del portal.
  const uk = await usuario(CORREO.k), ua = await usuario(CORREO.a); await usuario(CORREO.n);
  for (const [t, filas] of [['clientes', [AUR, BRU]], ['miembros', [{ user_id: ua, cliente_id: AUR.id, nombre: 'Ana Prueba' }, { user_id: ua, cliente_id: BRU.id, nombre: 'Ana Prueba' }]],
    ['duenos?on_conflict=user_id', [{ user_id: uk }]],
    ['publicaciones', [{ cliente_id: AUR.id, pid: PUBS[0].pid, mes: '2031-01', orden: 1, tipo: 'foto', nombre: 'Carta de invierno', estado: 'por_aprobar', version: VER1 },
      { cliente_id: AUR.id, pid: PUBS[1].pid, mes: '2031-01', orden: 2, tipo: 'carrusel', nombre: 'Detrás de la barra', estado: 'por_aprobar', version: VER2 }]],
    ['sesiones', [{ cliente_id: BRU.id, id: SES, mes: '2031-01', nombre: 'Sesión de fotos', inicio: '2031-01-16T09:00:00Z' }]]]) {
    const s = await servicio(t, { method: 'POST', body: filas, prefer: 'resolution=merge-duplicates' });
    if (!s.ok) throw new Fallo(`no se pudo sembrar ${t}: ${s.status} ${s.text}`);
  }
  const kk = (await conCodigo(P, await entrar(CORREO.k))).access_token, ka = await entrar(CORREO.a), kn = await entrar(CORREO.n);
  const K = rpcDe(kk), A = rpcDe(ka), NAD = rpcDe(kn), N = rpcDe(null);
  w = web(['mesa-version', MINIMA]); ok(w.ok, 'la mínima de pruebas a ' + MINIMA, w.out);
  let r = await K('mesa_turno_ver', { dispositivo: DK });
  r = await K('mesa_turno_reclamar', { dispositivo: DK, visto: r.json.turno, app: APP, forzar: !r.json.libre });
  ok(bien(r) && r.json.tuyo, 'Kevin coge la Mesa con su aparato inventado', r.text);
  TURNO = r.json.turno;

  console.log('Solo Kevin');
  r = await K('mesa_avisos_clave', { dispositivo: DK, app: APP });
  ok(bien(r) && r.json.clave === VPUB, 'mesa_avisos_clave: la clave pública VAPID', r.text);
  const alta = (f, k, d = DK, app = APP) => f('mesa_avisos_aparato', { dispositivo: d, app, endpoint: EP[k], p256dh: SUS[k].p256dh, auth: SUS[k].auth });
  for (const k of ['ok', 'b410', 'c500']) { r = await alta(K, k); ok(bien(r) && r.json.nuevo === true && r.json.activo, `Kevin da de alta su aparato ${k}`, r.text); }
  r = await alta(K, 'd2', DK2); ok(bien(r), 'y otro desde otro aparato suyo', r.text);
  await sql(`insert into mesa.dispositivos (dispositivo) values ('${DK2}') on conflict do nothing`);   // como si hubiera tenido la Mesa
  r = await alta(K, 'ok'); ok(bien(r) && r.json.nuevo === false, 'darlo de alta otra vez: no es nuevo', r.text);
  const act = await sql(`select count(*)::int as n from mesa.actividad where tipo = 'avisos_aparato' and dispositivo = '${DK}'`);
  ok(act[0].n === 3, 'cada aparato nuevo deja su fila en la actividad (sin el endpoint ni las claves)', JSON.stringify(act));
  const sinFuga = (await sql(`select count(*)::int as n from mesa.actividad where dispositivo = '${DK}' and (detalle::text like '%push-falso%' or detalle::text like '%${SUS.ok.p256dh.slice(0, 20)}%')`))[0].n;
  ok(sinFuga === 0, 'la actividad no lleva endpoints ni claves');
  for (const [f, quien, cod] of [[A, 'la clienta', 'permiso'], [NAD, 'alguien sin cliente', 'permiso']]) {
    const rs = [await alta(f, 'ok'), await f('mesa_avisos_clave', { dispositivo: DK, app: APP }), await f('mesa_zernio_eventos', { dispositivo: DK, app: APP }),
      await f('mesa_avisos_probar', { dispositivo: DK, app: APP, endpoint: EP.ok }), await f('mesa_avisos_poner', { dispositivo: DK, turno: TURNO, app: APP, lista: lista(), huella: 'a'.repeat(64) })];
    ok(rs.every(x => rech(x, cod, 403) && !x.text.includes('push-falso') && !x.text.includes(VPUB)), `${quien}: «${cod}» en las cinco, sin datos`, rs.map(x => x.text.slice(0, 80)).join(' | '));
  }
  const rsN = [await alta(N, 'ok'), await N('mesa_avisos_clave', { dispositivo: DK, app: APP }), await N('mesa_zernio_eventos', { dispositivo: DK, app: APP })];
  ok(rsN.every(x => x.status === 401 || x.status === 403), 'sin sesión: 401 sin llegar a la función', rsN.map(x => x.status).join());
  for (const [fn, args] of [['mesa_avisos_tic', { ahora: null }], ['mesa_avisos_hecho', { hecho: { soltar: true } }], ['mesa_zernio_guardar', { evento: { id: 'x', evento: 'post.failed' } }]]) {
    const rk = await K(fn, args), rn = await N(fn, args);
    ok(!rk.ok && !rn.ok && !(rk.json && rk.json.ok), `${fn}: ni Kevin ni anon (solo la función, con la clave secreta)`, rk.status + ' ' + rn.status);
  }
  r = await alta(K, 'ok', DK, VIEJA);
  ok(rech(r, 'app', 426), 'una Mesa más vieja que la mínima: «app» (426)', r.text);
  r = await K('mesa_avisos_clave', { dispositivo: DK, app: VIEJA }); ok(rech(r, 'app', 426), 'también para la clave', r.text);
  for (const [txt, args] of [['un endpoint que no es de Apple', { endpoint: 'https://malo.example/push/' + RUN }], ['uno http', { endpoint: 'http://web.push.apple.com/' + RUN }],
    ['uno que imita a Apple', { endpoint: 'https://web.push.apple.com.malo.example/' + RUN }], ['un p256dh que no es un punto', { p256dh: 'A'.repeat(87) }], ['un auth corto', { auth: 'abc' }],
    ['un dispositivo mal escrito', { dispositivo: 'x' }]]) {
    r = await K('mesa_avisos_aparato', { dispositivo: DK, app: APP, endpoint: EP.ok, p256dh: SUS.ok.p256dh, auth: SUS.ok.auth, ...args });
    ok(rech(r, 'forma', 400), `${txt}: «forma»`, r.text);
  }
  const extra = [], activos = +(await sql(`select count(*) as n from mesa.avisos_aparatos where activo`))[0].n;
  for (let i = 0; i < 20 - activos; i++) { const s = suscripcion(); extra.push(`${FALSO}ok/${SL('x' + i)}`); await K('mesa_avisos_aparato', { dispositivo: DK2, app: APP, endpoint: extra[i], p256dh: s.p256dh, auth: s.auth }); }
  const s21 = suscripcion();
  r = await K('mesa_avisos_aparato', { dispositivo: DK2, app: APP, endpoint: `${FALSO}ok/${SL('x21')}`, p256dh: s21.p256dh, auth: s21.auth });
  ok(rech(r, 'tope', 413), 'el aparato 21: «tope» (como mucho 20 activos)', r.text);
  for (const e of extra) await K('mesa_avisos_aparato', { dispositivo: DK2, app: APP, endpoint: e, quitar: true });
  ok(+(await sql(`select count(*) as n from mesa.avisos_aparatos where endpoint like '%/x%${RUN}'`))[0].n === 0, 'quitar: se borran');

  console.log('La lista');
  let L = lista();
  r = await K('mesa_avisos_poner', { dispositivo: DK2, turno: TURNO, app: APP, lista: L, huella: L.huella });
  ok(rech(r, 'turno', 423), 'un aparato sin la Mesa no pone la lista: «turno» (423)', r.text);
  r = await K('mesa_avisos_poner', { dispositivo: DK, turno: TURNO - 1, app: APP, lista: L, huella: L.huella });
  ok(rech(r, 'turno', 423), 'ni con un turno viejo', r.text);
  r = await K('mesa_avisos_poner', { dispositivo: DK, turno: TURNO, app: VIEJA, lista: L, huella: L.huella });
  ok(rech(r, 'app', 426), 'ni una Mesa más vieja que la mínima', r.text);
  r = await K('mesa_avisos_poner', { dispositivo: DK, turno: TURNO, app: APP, lista: L, huella: L.huella });
  ok(bien(r) && r.json.igual === false, 'Kevin, con la Mesa: la pone', r.text);
  r = await K('mesa_avisos_poner', { dispositivo: DK, turno: TURNO, app: APP, lista: L, huella: L.huella });
  ok(bien(r) && r.json.igual === true, 'la misma huella: «igual», sin escribir', r.text);
  const poner = async l => { const x = await K('mesa_avisos_poner', { dispositivo: DK, turno: TURNO, app: APP, lista: l, huella: l.huella }); if (!bien(x)) throw new Fallo('no se pudo poner la lista: ' + x.text); return x; };
  const T0 = '2031-01-10T09:00:00.000Z';
  for (const [txt, l, cod] of [
    ['2001 avisos', lista({ avisos: Array.from({ length: 2001 }, (_, i) => av('m' + i, T0, 'x')) }), 'tope'],
    ['más de 2 MB', lista({ relleno: 'x'.repeat(2200000) }), 'tope'],
    ['un aviso sin hora', lista({ avisos: [{ k: 'a', tipo: 'tar', titulo: 'x' }] }), 'forma'],
    ['un aviso con una ruta rara', lista({ avisos: [{ ...av('r', T0, 'x'), abrir: 'javascript:alert(1)' }] }), 'forma'],
    ['dos avisos con la misma clave', lista({ avisos: [av('d', T0, 'x'), av('d', T0, 'y')] }), 'forma'],
    ['una publicación con un pid malo', lista({ pubs: [{ ...PUBS[0], pid: 'xyz' }] }), 'forma'],
    ['auto con algo que no es sí o no', lista({ auto: { fallo: 'si' } }), 'forma']]) {
    r = await K('mesa_avisos_poner', { dispositivo: DK, turno: TURNO, app: APP, lista: l, huella: l.huella });
    ok(rech(r, cod), `${txt}: «${cod}»`, r.text.slice(0, 200));
  }
  L = lista();
  r = await K('mesa_avisos_poner', { dispositivo: DK, turno: TURNO, app: APP, lista: L, huella: 'f'.repeat(64) });
  ok(rech(r, 'forma', 400), 'una huella que no es la de la lista: «forma»', r.text);

  console.log('La pasada');
  r = await llamar('/tic', {});
  ok(r.status === 401 && r.json && r.json.error.codigo === 'llave', 'sin su llave: 401', r.text);
  r = await llamar('/tic', {}, { 'x-avisos-tic': TIC.slice(0, -2) + 'zz' });
  ok(r.status === 401, 'con otra llave: 401', r.text);
  const B = Date.parse('2031-01-15T09:00:00.000Z'), M = m => new Date(B + m * 60000).toISOString();
  await poner(lista({ avisos: [av('a', M(0), 'Mañana 10:00 · Sesión de fotos en el estudio', `ses/${SES}`), av('c', M(-20), 'Hace 20 min'), av('f', M(30), 'Dentro de media hora')] }));
  await marcar();
  r = await tic(M(1));
  let l = await llegados();
  const okA = al(l, 'ok');
  ok(r.status === 200 && r.json && r.json.ok && okA.length === 1 && okA[0].titulo === 'Mañana 10:00 · Sesión de fotos en el estudio', 'a las 9:01 manda el de las 9:00, ni el de hace 20 min ni el de dentro de media hora', r.text + ' · ' + titulos(l));
  ok(okA[0] && !okA[0].error && okA[0].aviso.web_push === 8030 && okA[0].aviso.notification.navigate === `${BASE}#ses/${SES}` && okA[0].aviso.notification.body === 'Bruma Café'
    && okA[0].aviso.notification.lang === 'es-ES' && okA[0].aviso.notification.dir === 'ltr' && okA[0].aviso.notification.silent === false, 'descifrado con la clave privada de la suscripción: el JSON declarativo, con navigate a la Mesa del iPhone', JSON.stringify(okA[0] && (okA[0].aviso || okA[0].error)));
  let jwt = null; try { jwt = okA[0] && comprobarVapid(okA[0].h.authorization, VPUB, okA[0].endpoint); } catch (e) { jwt = e.message; }
  ok(jwt && jwt.aud === new URL(P.url).origin && jwt.sub === 'https://mesa.uribevisuals.studio', 'el JWT VAPID valida con la clave pública (ES256), aud = el origen del servicio, exp en menos de 12 h', JSON.stringify(jwt));
  ok(okA[0] && okA[0].h['content-encoding'] === 'aes128gcm' && okA[0].h.ttl === '3600' && okA[0].h.urgency === 'normal', 'cabeceras: aes128gcm, TTL 3600 y Urgency normal', JSON.stringify(okA[0] && okA[0].h));
  ok(al(l, 'b410').length === 1 && al(l, 'c500').length === 1 && al(l, 'd2').length === 1, 'a cada aparato activo, una vez');
  const est = Object.fromEntries((await sql(`select split_part(substr(endpoint, ${FALSO.length + 1}), '/', 1) as que, activo, fallos, ultimo_ok is not null as ok
    from mesa.avisos_aparatos where endpoint like '%${RUN}%' and dispositivo = '${DK}'`)).map(x => [x.que, x]));
  ok(est.ok && est.ok.activo && est.ok.ok && est['410'] && !est['410'].activo && est['500'] && est['500'].activo && est['500'].fallos === 1, '201: al día; 410: apagado; 500: un fallo más', JSON.stringify(est));
  await marcar();
  r = await tic(M(2));
  ok(r.status === 200 && !(await llegados()).length, 'la pasada siguiente: nada (no repite)', r.text);
  await poner(lista({ avisos: [av('a', M(5), 'Mañana 10:00 · Sesión movida', `ses/${SES}`)] }));
  await marcar(); r = await tic(M(6)); l = al(await llegados(), 'ok');
  ok(l.length === 1 && l[0].titulo === 'Mañana 10:00 · Sesión movida', 'un aviso movido (su clave cambia con su hora): avisa otra vez a la hora nueva', titulos(l));
  ok(!al(await llegados(), 'b410').length, 'y ya no al aparato apagado por el 410');
  // un acuerdo que renegociar (D-538): bajo «Cobros», con su clave «acu|<acuerdo>|<hora>», sin importes, a «Clientes»; el servidor
  // lo acepta sin tocarlo (solo mira su forma) y lo manda como cualquier otro
  await poner(lista({ avisos: [{ k: `acu|ac-${RUN}|${M(40)}`, t: M(40), tipo: 'cob', titulo: 'Su semestre se cumple en 7 días (31 may)', cuerpo: 'Bruma Café', abrir: 'clientes' }] }));
  await marcar(); r = await tic(M(41)); l = al(await llegados(), 'ok');
  ok(l.length === 1 && l[0].titulo === 'Su semestre se cumple en 7 días (31 may)' && l[0].aviso.notification.body === 'Bruma Café' && l[0].aviso.notification.navigate === `${BASE}#clientes`, 'el aviso de un acuerdo (D-538), con su forma de la Mesa', titulos(l));
  await poner(lista({ avisos: [1, 2, 3, 4].map(i => av('g' + i, M(10 + i), `Aviso ${i}`)) }));
  await marcar(); r = await tic(M(15)); l = al(await llegados(), 'ok');
  ok(l.length === 1 && l[0].titulo === '4 avisos' && l[0].aviso.notification.navigate === `${BASE}#hoy` && /Aviso 1 · Aviso 2 · Aviso 3 · Aviso 4/.test(l[0].aviso.notification.body), 'cuatro en la misma pasada: uno, «4 avisos», con sus títulos y a #hoy', JSON.stringify(l.map(x => x.aviso)));
  await sql(`update mesa.dispositivos set rechazado = now() where dispositivo = '${DK2}'`);
  await poner(lista({ avisos: [av('rz', M(20), 'Tras «No lo reconozco»')] }));
  await marcar(); await tic(M(21)); l = await llegados();
  ok(al(l, 'ok').length === 1 && !al(l, 'd2').length, 'un aparato que Kevin no reconoció (D-298) ya no recibe avisos', titulos(l));
  await sql(`update mesa.dispositivos set rechazado = null where dispositivo = '${DK2}'`);

  console.log('El resumen de las 21:00');
  const RES = '2031-03-20T20:05:00.000Z';   // 21:05 en Madrid
  await poner(lista({ auto: { resumen: true } }));
  const evR4 = { id: `evt-${RUN}-r4`, event: 'post.failed', timestamp: '2031-03-20T13:00:30.000Z', post: { _id: 'r4' + RUN, scheduledFor: PUBS[6].t, metadata: { mesaSlot: SL('r4'), mesaClient: AUR.id },
    platforms: [{ platform: 'instagram', status: 'failed', errorMessage: 'Rate limit', errorCategory: 'platform_rate_limit' }] } };
  r = await zernio(evR4);   // con «fallo» apagado: no avisa, pero cuenta en el resumen
  ok(r.status === 200, 'un fallo de ese día, guardado', r.text);
  await marcar(); r = await tic(RES); l = al(await llegados(), 'ok');
  ok(l.length === 1 && l[0].titulo === 'Hoy: 2 publicadas · 1 no se publicó' && /Primavera/.test(l[0].aviso.notification.body) && /Terraza/.test(l[0].aviso.notification.body)
    && /No se publicó: Fallida/.test(l[0].aviso.notification.body) && !/Cancelada|Noche/.test(l[0].aviso.notification.body) && l[0].aviso.notification.navigate === `${BASE}#hoy`,
    'a las 21:05: «Hoy: 2 publicadas · 1 no se publicó», con los nombres (sin la cancelada ni la de después)', JSON.stringify(l.map(x => x.aviso)));
  await marcar(); await tic('2031-03-20T20:09:00.000Z');
  ok(!al(await llegados(), 'ok').length, 'una vez al día');
  await poner(lista({ auto: { resumen: true } }));
  await marcar(); await tic('2031-03-21T20:20:00.000Z');
  ok(!al(await llegados(), 'ok').length, 'a las 21:20 ya no (nunca más atrasado)');

  console.log('El portal');
  await poner(lista({ auto: { cliente: true } }));
  await marcar(); await tic(M(100));   // lo de antes de esta parte, ya leído
  const apr = (d, pid, ver, motivo) => rest(P, 'aprobaciones', { method: 'POST', token: ka, body: { cliente_id: AUR.id, pid, version: ver, decision: d, ...(motivo ? { motivo } : {}) }, prefer: 'return=minimal' });
  const com = (pid, ver, texto, tk = ka) => rest(P, 'comentarios', { method: 'POST', token: tk, body: { cliente_id: AUR.id, pid, version: ver, texto }, prefer: 'return=minimal' });
  r = await apr('aprobada', PUBS[0].pid, VER1); ok(r.ok, 'Ana aprueba Carta de invierno en su web', r.text);
  r = await com(PUBS[0].pid, VER1, 'Un comentario de Kevin', kk); ok(r.ok, 'y Kevin comenta en el portal (no avisa)', r.text);
  await espera(6500);
  await marcar(); r = await tic(M(101)); l = al(await llegados(), 'ok');
  ok(l.length === 1 && l[0].titulo === 'Aurora Estudio aprobó Carta de invierno' && l[0].aviso.notification.navigate === `${BASE}#pub/${TAB}/${SL('s1')}` && l[0].h.urgency === 'high',
    'la aprobación: «Aurora Estudio aprobó Carta de invierno», a su publicación, high; lo de Kevin no', JSON.stringify(l.map(x => x.aviso)));
  r = await apr('cambios', PUBS[1].pid, VER2, 'Más luz en la segunda'); ok(r.ok, 'Ana pide cambios en Detrás de la barra', r.text);
  r = await com(PUBS[1].pid, VER2, 'Y cambiad el texto'); ok(r.ok, 'y comenta', r.text);
  r = await rest(P, 'comentarios_sesion', { method: 'POST', token: ka, body: { cliente_id: BRU.id, sesion: SES, texto: '¿A qué hora llegáis?' }, prefer: 'return=minimal' });
  ok(r.ok, 'y comenta la sesión de Bruma Café', r.text);
  await espera(6500);
  await marcar(); r = await tic(M(102)); l = al(await llegados(), 'ok');
  const tAur = l.find(x => x.titulo === 'Aurora Estudio: 2 respuestas'), tBru = l.find(x => x.titulo === 'Bruma Café comentó Sesión de fotos');
  ok(l.length === 2 && tAur && tBru, 'uno por cliente y pasada: «Aurora Estudio: 2 respuestas» y «Bruma Café comentó Sesión de fotos»', titulos(l));
  ok(tAur && /Pidió cambios en Detrás de la barra · Comentó Detrás de la barra/.test(tAur.aviso.notification.body) && tAur.aviso.notification.navigate === `${BASE}#clientes`
    && tBru && tBru.aviso.notification.body === '«¿A qué hora llegáis?»' && tBru.aviso.notification.navigate === `${BASE}#ses/${SES}`, 'con sus líneas, y la sesión con su texto, a su página', JSON.stringify(l.map(x => x.aviso)));
  await poner(lista({ auto: { cliente: false } }));
  r = await com(PUBS[1].pid, VER2, 'Con los avisos del cliente apagados'); ok(r.ok, 'Ana comenta con «cliente» apagado', r.text);
  await espera(6500);
  await marcar(); await tic(M(103));
  ok(!al(await llegados(), 'ok').length, 'apagado: no avisa');
  const cur = (await sql(`select c.comentarios >= (select max(m.hora) from public.comentarios m where m.cliente_id = '${AUR.id}') as al_dia from mesa.avisos_cursor c where c.id`))[0];
  ok(cur && cur.al_dia, 'pero el cursor avanza');
  await poner(lista({ auto: { cliente: true } }));
  await marcar(); await tic(M(104));
  ok(!al(await llegados(), 'ok').length, 'y al encenderlo no llega lo de mientras estaba apagado');

  console.log('La sesión de cada aparato (revisión de seguridad del lote 5, M1)');
  const ses0 = (await sql(`select count(*) filter (where sesion is not null)::int as con, count(*)::int as todos from mesa.avisos_aparatos where endpoint like '%${RUN}%'`))[0];
  ok(ses0 && ses0.todos > 0 && ses0.con === ses0.todos, 'cada aparato guarda la sesión con que se dio de alta', JSON.stringify(ses0));
  const sOk = (await sql(`select sesion::text as s from mesa.avisos_aparatos where endpoint = '${EP.ok}'`))[0];
  await sql(`update mesa.avisos_aparatos set sesion = gen_random_uuid() where endpoint = '${EP.ok}' returning endpoint`);
  const dest = (await sql(`select mesa.avisos_destinos()::text as d`))[0].d;
  ok(sOk && sOk.s && !dest.includes(EP.ok), 'un aparato cuya sesión ya no está abierta no recibe', dest.length + ' bytes');
  await sql(`update mesa.avisos_aparatos set sesion = '${sOk.s}'::uuid where endpoint = '${EP.ok}' returning endpoint`);
  ok((await sql(`select mesa.avisos_destinos()::text as d`))[0].d.includes(EP.ok), 'y con su sesión, otra vez sí');

  console.log('Probar aviso');
  await marcar();
  r = await K('mesa_avisos_probar', { dispositivo: DK, app: APP, endpoint: EP.ok });
  ok(bien(r) && r.json.igual === false, 'Kevin pide «Probar aviso» para su aparato', r.text);
  const despierta = r.json && r.json.despertada;
  r = await K('mesa_avisos_probar', { dispositivo: DK, app: APP, endpoint: EP.ok });
  ok(bien(r) && r.json.igual === true, 'otra vez en 10 s: «igual»', r.text);
  r = await K('mesa_avisos_probar', { dispositivo: DK2, app: APP, endpoint: EP.ok });
  ok(rech(r, 'aparato', 404), 'desde otro aparato: «aparato» (solo el suyo)', r.text);
  r = await K('mesa_avisos_probar', { dispositivo: DK, app: APP, endpoint: EP.b410 });
  ok(rech(r, 'aparato', 409), 'uno apagado por el 410: «aparato» (409)', r.text);
  if (!despierta) await tic(M(105));
  for (let i = 0; i < 15 && !al(await llegados(), 'ok').some(x => x.titulo === 'Probar aviso'); i++) await espera(2000);
  l = await llegados();
  ok(al(l, 'ok').filter(x => x.titulo === 'Probar aviso').length === 1 && !al(l, 'd2').some(x => x.titulo === 'Probar aviso') && !al(l, 'c500').some(x => x.titulo === 'Probar aviso'),
    '«Probar aviso» solo a ese aparato', titulos(l));

  console.log('El aviso automático de Zernio');
  const evento = (id, extra = {}, post = {}) => ({ id: `evt-${RUN}-${id}`, event: 'post.failed', timestamp: '2031-01-15T10:00:40.000Z',
    post: { _id: 'p' + id + RUN, content: CAP1, scheduledFor: PUBS[0].t, metadata: { mesaSlot: SL('s1'), mesaClient: AUR.id },
      platforms: [{ platform: 'instagram', status: 'failed', errorMessage: 'Token expired', errorCategory: 'auth_expired' }], ...post }, ...extra });
  await poner(lista({ auto: { fallo: true } }));
  const cuantos = async id => +(await sql(`select count(*) as n from mesa.zernio_eventos where id = 'evt-${RUN}-${id}'`))[0].n;
  let fila;
  r = await zernio(evento('sin'), {});
  ok(r.status === 401 && !(await cuantos('sin')), 'sin X-Zernio-Signature: 401, nada guardado', r.text);
  r = await zernio(evento('mala'), { 'X-Zernio-Signature': firmar('otro cuerpo') });
  ok(r.status === 400 && !(await cuantos('mala')), 'con la firma mal: 400, nada guardado', r.text);
  r = await zernio(evento('pub', { event: 'post.published' }));
  fila = (await sql(`select omitido, avisado is not null as avisado, error, categoria from mesa.zernio_eventos where id = 'evt-${RUN}-pub'`))[0];
  ok(r.status === 200 && r.json && !r.json.ignorado && (await cuantos('pub')) === 1 && fila.omitido && fila.avisado && fila.error === null && fila.categoria === null,
    'post.published (esquema 11, D-648): 200 y guardado; sin «Al publicarse», sin avisar (omitido), sin error ni categoría', r.text + ' · ' + JSON.stringify(fila));
  await marcar();
  let t0 = Date.now();
  r = await zernio(evento('e1'));
  ok(r.status === 200 && Date.now() - t0 < 5000, `un post.failed con su firma: 200 en menos de 5 s (${Date.now() - t0} ms)`, r.text);
  l = al(await llegados(), 'ok');
  ok(l.length === 1 && l[0].titulo === 'No se publicó: Aurora Estudio · Carta de invierno' && l[0].aviso.notification.body === 'Zernio: la cuenta pidió volver a conectarse.'
    && l[0].aviso.notification.navigate === `${BASE}#pub/${TAB}/${SL('s1')}` && l[0].h.urgency === 'high' && l[0].h.ttl === '86400', 'avisa al momento: título, categoría en español, a su publicación, high, TTL 86400', JSON.stringify(l.map(x => [x.aviso, x.h.urgency, x.h.ttl])));
  fila = (await sql(`select mesa, avisado is not null as avisado, categoria, error from mesa.zernio_eventos where id = 'evt-${RUN}-e1'`))[0];
  ok(fila && fila.mesa === `${TAB}|${SL('s1')}` && fila.avisado && fila.categoria === 'auth_expired' && fila.error === 'Token expired', 'casado por mesaSlot y mesaClient (el de enero: el de hora más cercana) y apuntado como avisado', JSON.stringify(fila));
  await marcar();
  r = await zernio(evento('e1'));
  ok(r.status === 200 && !(await llegados()).length && (await cuantos('e1')) === 1, 'el mismo evento otra vez (un reintento): 200, guardado una vez, sin avisar', r.text);
  r = await zernio(evento('e2', { event: 'post.partial' }, { metadata: undefined, content: CAP2.replace('\r\n', '\n') + '  ', scheduledFor: new Date(Date.parse(PUBS[1].t) + 30000).toISOString() }));
  fila = (await sql(`select mesa from mesa.zernio_eventos where id = 'evt-${RUN}-e2'`))[0];
  l = al(await llegados(), 'ok');
  ok(fila && fila.mesa === `${TAB}|${SL('s2')}` && l.some(x => x.titulo === 'Salió a medias: Aurora Estudio · Detrás de la barra'), 'sin metadata: casado por la hora (±60 s) y la firma del caption', JSON.stringify(fila) + ' · ' + titulos(l));
  r = await zernio(evento('e3', {}, { metadata: undefined, content: 'Otro caption', scheduledFor: PUBS[1].t }));
  fila = (await sql(`select mesa from mesa.zernio_eventos where id = 'evt-${RUN}-e3'`))[0];
  ok(fila && fila.mesa === null, 'sin metadata y con otro caption: sin casar', JSON.stringify(fila));
  r = await zernio(evento('e3b', {}, { metadata: undefined, content: undefined, scheduledFor: PUBS[0].t }));
  fila = (await sql(`select mesa from mesa.zernio_eventos where id = 'evt-${RUN}-e3b'`))[0];
  ok(fila && fila.mesa === null, 'sin metadata ni caption (contentNotRetained): sin casar', JSON.stringify(fila));
  r = await zernio(evento('e3c', {}, { metadata: { mesaSlot: SL('s1'), mesaClient: BRU.id }, content: undefined }));
  fila = (await sql(`select mesa from mesa.zernio_eventos where id = 'evt-${RUN}-e3c'`))[0];
  ok(fila && fila.mesa === null, 'mesaSlot con otro cliente (mesaClient): no se casa con el de Aurora', JSON.stringify(fila));
  await marcar();
  r = await zernio(evento('e4', {}, { metadata: { mesaStory: 'h-' + RUN, mesaClient: AUR.id }, content: undefined }));
  fila = (await sql(`select mesa from mesa.zernio_eventos where id = 'evt-${RUN}-e4'`))[0];
  l = al(await llegados(), 'ok');
  ok(fila && fila.mesa === null && l.length === 1 && l[0].titulo === 'No se publicó: Aurora Estudio · Historia' && l[0].aviso.notification.navigate === `${BASE}#hoy`, 'una historia (mesaStory): sin casar, «Historia» con su cliente', JSON.stringify(fila) + ' · ' + titulos(l));
  await poner(lista({ auto: { fallo: false } }));
  await marcar();
  r = await zernio(evento('e5'));
  fila = (await sql(`select omitido, avisado is not null as avisado from mesa.zernio_eventos where id = 'evt-${RUN}-e5'`))[0];
  ok(r.status === 200 && !(await llegados()).length && fila && fila.omitido && fila.avisado, 'con «fallo» apagado: guardado, sin avisar (omitido)', JSON.stringify(fila));
  await poner(lista({ auto: { fallo: true } }));
  await sql(`insert into mesa.zernio_eventos (id, evento, metadata, programada, categoria, recibido) values
    ('evt-${RUN}-tarde', 'post.failed', '{"mesaSlot": "${SL('s2')}", "mesaClient": "${AUR.id}"}', '${PUBS[1].t}', 'quota_exhausted', now() - interval '1 minute'),
    ('evt-${RUN}-viejo', 'post.failed', null, null, null, now() - interval '20 minutes')`);
  await sql(`update mesa.zernio_eventos set mesa = '${TAB}|${SL('s2')}' where id = 'evt-${RUN}-tarde'`);
  await marcar(); await tic(M(200)); l = al(await llegados(), 'ok');
  fila = (await sql(`select id, avisado is not null as avisado, omitido from mesa.zernio_eventos where id in ('evt-${RUN}-tarde', 'evt-${RUN}-viejo') order by id`));
  ok(l.length === 1 && l[0].titulo === 'No se publicó: Aurora Estudio · Detrás de la barra' && l[0].aviso.notification.body === 'Zernio: se acabó el cupo de Zernio.'
    && fila.every(x => x.avisado) && fila.find(x => x.id.endsWith('viejo')).omitido, 'la pasada recoge un fallo que no salió al momento; uno de hace más de 15 min, ya no', titulos(l) + ' · ' + JSON.stringify(fila));
  await marcar(); await tic(M(201));
  ok(!al(await llegados(), 'ok').length, 'y no lo repite');
  r = await K('mesa_zernio_eventos', { dispositivo: DK, app: APP, desde: 0, limite: 500 });
  const mios = ((r.json && r.json.eventos) || []).filter(x => x.id.startsWith(`evt-${RUN}-`));
  const e1 = mios.find(x => x.id.endsWith('-e1'));
  ok(bien(r) && mios.length >= 9 && e1 && e1.mesa === `${TAB}|${SL('s1')}` && e1.evento === 'post.failed' && e1.programada && e1.categoria === 'auth_expired' && e1.error === 'Token expired' && e1.hora && e1.n,
    'Kevin lee lo que dijo Zernio (§4): id, evento, post, mesa, programada, categoría, error, hora', JSON.stringify(e1));
  r = await K('mesa_zernio_eventos', { dispositivo: DK, app: APP, desde: e1 ? e1.n : 0 });
  ok(bien(r) && !r.json.eventos.some(x => x.id === e1.id), 'desde un número: solo lo de después');

  console.log('Lo que Zernio publicó (esquema 11, D-648)');
  const atras = async (...ids) => sql(`update mesa.zernio_eventos set recibido = now() - interval '1 minute' where id in (${ids.map(i => `'evt-${RUN}-${i}'`).join(', ')})`);
  const pubEv = (id, extra = {}, post = {}) => evento(id, { event: 'post.published', timestamp: new Date().toISOString(), ...extra }, { platforms: [{ platform: 'instagram', status: 'published' }], ...post });
  const estado = async id => (await sql(`select mesa, omitido, avisado is not null as avisado from mesa.zernio_eventos where id = 'evt-${RUN}-${id}'`))[0];
  await poner(lista({ auto: { fallo: true, ppub: true, hpub: true, hfallo: false } }));
  await marcar(); t0 = Date.now();
  r = await zernio(pubEv('pu1'));
  ok(r.status === 200 && Date.now() - t0 < 5000 && !(await llegados()).length, `uno publicado: 200 (${Date.now() - t0} ms) y no avisa al momento (lo avisa la pasada)`, r.text + ' · ' + titulos(await llegados()));
  fila = await estado('pu1');
  ok(fila && fila.mesa === `${TAB}|${SL('s1')}` && !fila.avisado && !fila.omitido, 'casado y por avisar', JSON.stringify(fila));
  r = await zernio(pubEv('pu2', {}, { metadata: undefined, content: 'Otro caption' }));
  fila = await estado('pu2');
  ok(fila && fila.mesa === null && fila.avisado && fila.omitido, 'sin casar (también una cancelada en la Mesa): guardado, sin avisar', JSON.stringify(fila));
  r = await zernio(pubEv('pu3', { timestamp: new Date(Date.now() - 20 * 60000).toISOString() }));
  fila = await estado('pu3');
  ok(fila && fila.avisado && fila.omitido, 'uno de hace más de 15 min (un reintento de Zernio): nunca un «Publicado» atrasado', JSON.stringify(fila));
  r = await zernio(pubEv('pu4', {}, { metadata: { mesaStory: 'h-' + RUN, mesaClient: AUR.id }, content: undefined }));
  fila = await estado('pu4');
  ok(fila && fila.mesa === null && !fila.avisado, 'una historia, con su cliente: por avisar', JSON.stringify(fila));
  r = await zernio(evento('pu5', {}, { metadata: { mesaStory: 'h2-' + RUN, mesaClient: AUR.id }, content: undefined }));
  fila = await estado('pu5');
  ok(fila && fila.avisado && fila.omitido && !(await llegados()).length, 'el fallo de una historia con «hfallo» apagado: sin avisar, aunque «fallo» esté encendido', JSON.stringify(fila));
  await atras('pu1', 'pu4'); await marcar(); await tic(M(300)); l = al(await llegados(), 'ok');
  const pu1 = l.find(x => x.titulo === 'Publicado · Carta de invierno'), pu4 = l.find(x => x.titulo === 'Publicada · Historia');
  ok(l.length === 2 && pu1 && pu1.aviso.notification.body === 'Aurora Estudio' && pu1.aviso.notification.navigate === `${BASE}#pub/${TAB}/${SL('s1')}` && pu1.h.urgency !== 'high'
    && pu4 && pu4.aviso.notification.navigate === `${BASE}#hoy`, 'la pasada: «Publicado · <nombre>» a su publicación y «Publicada · Historia» a Hoy, sin prisa', titulos(l) + ' · ' + JSON.stringify(l.map(x => [x.aviso && x.aviso.notification, x.h.urgency])));
  ok((await estado('pu1')).avisado && (await estado('pu4')).avisado, 'y quedan avisadas');
  await marcar(); await tic(M(301));
  ok(!al(await llegados(), 'ok').length, 'y no las repite');
  // con «Al publicarse» apagado al llegar, no; un fallo después de publicada, sí (el plan B: Zernio dice publicado y luego falla)
  await poner(lista({ auto: { fallo: true, ppub: false } }));
  r = await zernio(pubEv('pu6')); fila = await estado('pu6');
  ok(fila && fila.omitido, 'sin «Al publicarse»: sin avisar', JSON.stringify(fila));
  await marcar(); r = await zernio(evento('pu7'));
  ok(al(await llegados(), 'ok').some(x => x.titulo === 'No se publicó: Aurora Estudio · Carta de invierno'), 'un fallo después de publicada: avisa', titulos(await llegados()));
  r = await K('mesa_zernio_eventos', { dispositivo: DK, app: APP, desde: 0, limite: 500 });
  ok(bien(r) && r.json.eventos.some(x => x.id === `evt-${RUN}-pu1` && x.evento === 'post.published'), 'la Mesa lee también lo publicado');
  // un fallo que Zernio publicó después (un reintento): no cuenta en el resumen de las 21:00 como «no se publicó»; uno solo, sí (revisión funcional, M2)
  r = await zernio(evento('pu8')); r = await zernio(pubEv('pu9', {}, { _id: 'ppu8' + RUN })); r = await zernio(evento('pu10'));
  const zdia = (await sql(`select public.mesa_avisos_tic('${M(720)}') -> 'zernio_dia' as z`))[0].z || [];
  await sql(`update mesa.avisos_cursor set tic_hasta = null where id`);   // la pasada que se abrió para leer, suelta
  const zid = zdia.map(x => x.id);
  ok(!zid.includes(`evt-${RUN}-pu8`) && zid.includes(`evt-${RUN}-pu10`), 'el resumen del día: sin el fallo que después se publicó; con el que no', JSON.stringify(zid));
  // la pasada tampoco avisa de un fallo que después se publicó (revisión de seguridad, F1)
  await sql(`update mesa.zernio_eventos set avisado = null, omitido = false, recibido = now() - interval '1 minute' where id in ('evt-${RUN}-pu8', 'evt-${RUN}-pu10')`);
  const zer = ((await sql(`select public.mesa_avisos_tic('${M(720)}') -> 'zernio' as z`))[0].z || []).map(x => x.id);
  await sql(`update mesa.avisos_cursor set tic_hasta = null where id`);
  ok(!zer.includes(`evt-${RUN}-pu8`) && zer.includes(`evt-${RUN}-pu10`), 'la pasada: sin el fallo que después se publicó; con el que no', JSON.stringify(zer));
  await sql(`update mesa.zernio_eventos set avisado = now(), omitido = true where id in ('evt-${RUN}-pu8', 'evt-${RUN}-pu10')`);
  // un fallo de un post rehecho con «programa» (otro post, la misma publicación de la Mesa) que después se publicó, y uno que Zernio
  // reenvió tarde (llega después de la publicada, con su hora de antes): tampoco cuentan, como en la Mesa (segunda ronda, 2)
  r = await zernio(evento('pu15')); r = await zernio(pubEv('pu16'));
  r = await zernio(pubEv('pu17')); r = await zernio(evento('pu18', { timestamp: new Date(Date.now() - 10 * 60e3).toISOString() }, { _id: 'ppu17' + RUN }));
  r = await zernio(evento('pu19', {}, { content: CAP2, scheduledFor: PUBS[1].t, metadata: { mesaSlot: SL('s2'), mesaClient: AUR.id } }));   // el control: otra publicación, sin publicar
  const zdia2 = ((await sql(`select public.mesa_avisos_tic('${M(720)}') -> 'zernio_dia' as z`))[0].z || []).map(x => x.id);
  await sql(`update mesa.avisos_cursor set tic_hasta = null where id`);
  ok(!zdia2.includes(`evt-${RUN}-pu15`) && !zdia2.includes(`evt-${RUN}-pu18`) && !zdia2.includes(`evt-${RUN}-pu10`) && zdia2.includes(`evt-${RUN}-pu19`), 'el resumen del día: sin el fallo de un post rehecho que se publicó, ni el reenviado tarde, ni uno de su misma publicación que después se publicó; con el de otra', JSON.stringify(zdia2));
  fila = await estado('pu18');
  ok(fila && fila.omitido, 'y el reenviado tarde no avisa al llegar (con «Si no se publica» encendido)', JSON.stringify(fila));
  await sql(`update mesa.zernio_eventos set avisado = now(), omitido = true where id in ('evt-${RUN}-pu15', 'evt-${RUN}-pu16', 'evt-${RUN}-pu17', 'evt-${RUN}-pu18', 'evt-${RUN}-pu19')`);
  // lo que no se avisa de una publicada (revisión de seguridad): sin su hora (B1), de hace horas aunque el envío sea de ahora (B1), sin su cliente (B3)
  await poner(lista({ auto: { fallo: true, ppub: true } }));
  r = await zernio(pubEv('pu11', { timestamp: undefined })); fila = await estado('pu11');
  ok(fila && fila.mesa && fila.omitido, 'una publicada sin hora: guardada, sin avisar', JSON.stringify(fila));
  r = await zernio(pubEv('pu12', {}, { publishedAt: new Date(Date.now() - 2 * 3600e3).toISOString() })); fila = await estado('pu12');
  ok(fila && fila.omitido, 'una publicada hace dos horas que llega ahora: sin avisar', JSON.stringify(fila));
  r = await zernio(pubEv('pu13', {}, { metadata: { mesaSlot: SL('s1') }, content: 'Otro caption' })); fila = await estado('pu13');
  ok(fila && fila.mesa === null && fila.omitido, 'una publicada con su publicación y sin su cliente (y otro caption): sin casar y sin avisar', JSON.stringify(fila));
  const g = (await sql(`select public.mesa_zernio_guardar('${JSON.stringify({ id: `evt-${RUN}-pu14`, evento: 'post.published', post: 'ppu14' + RUN, metadata: { mesaSlot: SL('s1'), mesaClient: AUR.id }, programada: PUBS[0].t, hora: new Date().toISOString() }).replace(/'/g, "''")}'::jsonb) as r`))[0].r;
  ok(g && g.avisar === true && Array.isArray(g.aparatos) && g.aparatos.length === 0, 'una publicada que se avisará: sin las claves de los aparatos en su respuesta (B5)', JSON.stringify({ avisar: g && g.avisar, aparatos: g && g.aparatos && g.aparatos.length }));
  await sql(`update mesa.zernio_eventos set avisado = now(), omitido = true where id = 'evt-${RUN}-pu14'`);
  const ck = await sql(`select oid::text as o, pg_get_constraintdef(oid) as d from pg_constraint where conrelid = 'mesa.zernio_eventos'::regclass and conname = 'zernio_eventos_evento_check'`);
  ok(ck.length === 1 && /post\.published/.test(ck[0].d), 'el CHECK de los eventos, uno y con los tres', JSON.stringify(ck));
  if (CK0.length && /post\.published/.test(CK0[0].d)) ok(ck[0].o === CK0[0].o, 'aplicado otra vez, el CHECK que ya admitía los tres no se toca (el mismo, B4)', JSON.stringify([CK0, ck]));
  else console.log('  (el CHECK no admitía aún los tres antes de aplicar mesa.sql: la comprobación de «no se toca» va en la pasada siguiente)');

  console.log('avisos-zernio contra el Zernio simulado');
  w = web(['zernio'], { ZERNIO_PRUEBAS_CLAVE: CZ });
  ok(w.ok && /zernio-falso desplegada/.test(w.out), 'tools/web.mjs zernio pruebas, con una clave inventada', w.out);
  for (let i = 0; i < 30; i++) { const x = await fetch(`${P.url}/functions/v1/zernio-falso/webhooks/settings`, { headers: { Authorization: 'Bearer ' + CZ } }).catch(() => null); if (x && x.status === 200) break; await espera(2000); }
  WEBHOOK_PUESTO = true;
  w = web(['avisos-zernio', 'si'], { ZERNIO_PRUEBAS_CLAVE: CZ });
  w = web(['avisos-zernio', 'si'], { ZERNIO_PRUEBAS_CLAVE: CZ });
  let wh = await sql(`select nombre, url, eventos, secreto = '${ZSEC}' as coincide from mesa.zernio_falso_webhooks where nombre = 'mesa-avisos'`);   // un nombre con «secret» saldría tapado
  ok(w.ok && wh.length === 1 && wh[0].url === `${FN}/zernio` && JSON.stringify(wh[0].eventos) === '["post.failed","post.partial","post.published"]' && wh[0].coincide === true && !w.out.includes(ZSEC) && !w.out.includes(CZ),
    'avisos-zernio pruebas si (dos veces): uno solo, con la dirección de la función, sus tres eventos (D-648) y el secreto de .env, sin enseñarlo', w.out + ' · ' + JSON.stringify(wh.map(x => ({ ...x }))));
  w = web(['avisos-zernio', 'no'], { ZERNIO_PRUEBAS_CLAVE: CZ });
  wh = await sql(`select 1 from mesa.zernio_falso_webhooks where nombre = 'mesa-avisos'`);
  ok(w.ok && !wh.length, 'avisos-zernio pruebas no: lo quita', w.out);
  WEBHOOK_PUESTO = false;

  console.log('La tarea de cada minuto');
  if (ARGS.includes('--sin-tarea')) console.log('  (saltada con --sin-tarea)');
  else if (TAREA_ANTES.tarea) console.log('  (la tarea ya estaba puesta en pruebas: no se toca)');
  else {
    await poner(lista());   // nada que avisar mientras la tarea pasa de verdad
    TAREA_PUESTA = true;
    w = web(['avisos-tarea', 'si']);
    ok(w.ok && /mesa-avisos/.test(w.out) && /2 de 2 secretos/.test(w.out) && !w.out.includes(TIC), 'avisos-tarea pruebas si: la tarea, sus dos secretos en Vault y pg_net, sin enseñar la llave', w.out);
    const cmd = (await sql(`select command from cron.job where jobname = 'mesa-avisos'`))[0];
    ok(cmd && !cmd.command.includes(TIC) && !cmd.command.includes('sb_secret_') && /vault\.decrypted_secrets/.test(cmd.command), 'la orden de la tarea lee la llave de Vault: no la lleva', cmd && cmd.command.slice(0, 120));
    await marcar();
    r = await K('mesa_avisos_probar', { dispositivo: DK, app: APP, endpoint: EP.ok });
    ok(bien(r) && r.json.despertada === true, '«Probar aviso» con la tarea puesta: despierta a la función', r.text);
    let llego = false;
    for (let i = 0; i < 20 && !llego; i++) { await espera(2000); llego = al(await llegados(), 'ok').some(x => x.titulo === 'Probar aviso'); }
    ok(llego, 'y llega sin llamar a la pasada');
    w = web(['avisos-tarea', 'no']);
    const quedan = (await sql(`select exists (select 1 from pg_extension where extname = 'pg_cron') as cron, (select count(*)::int from vault.secrets where name in ('mesa_avisos_url', 'mesa_avisos_tic')) as v`))[0];
    const tarea = quedan.cron ? (await sql(`select 1 from cron.job where jobname = 'mesa-avisos'`)).length : 0;
    ok(w.ok && !tarea && quedan.v === 0, 'avisos-tarea pruebas no: sin la tarea ni sus secretos', w.out);
    TAREA_PUESTA = false;
  }
}

main().catch(e => { fallos++; console.error(ver(e instanceof Fallo ? e.message : (e.stack || e))); })
  .finally(async () => {
    await cerrar();
    console.log(fallos ? `\n${fallos} FALLO(S) de ${n}` : `\nTodo en orden: ${n} de ${n}`);
    process.exit(fallos ? 1 : 0);
  });
