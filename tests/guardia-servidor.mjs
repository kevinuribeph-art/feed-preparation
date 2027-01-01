#!/usr/bin/env node
// Prueba de la guardia de LaLiga y las caducidades (lote 6 de «Mesa 6.0», D-481, D-482: servidor/mesa.sql esquema 8,
// servidor/funciones/guardia.ts, servidor/guardia-tarea.sql y guardia-pruebas.sql, el cambio de mesa_avisos_tic y avisos.ts, y las
// órdenes `guardia`, `guardia-tarea` y `caducidades` de tools/web.mjs). Node 24 (importa el .ts con sus tipos borrados), sin
// dependencias. Todo inventado: hosts *.guardia-pruebas.test, direcciones de documentación (203.0.113.0/24, 198.51.100.0/24,
// 2001:db8::/32), «Operador A», «Operador B», «Operador C» y kevin@guardia-pruebas.test.
//   1. Sin red (`--sin-red`, no lee el .env del repo ni sale a la red): la función con un `fetch`, un Deno y un SMTP simulados en
//      127.0.0.1 (los bloqueos, la forma de la fuente, el DNS sobre HTTPS, el cuerpo de pruebas, el correo, el SMTP —orden, AUTH,
//      puntos doblados, corte tras el 250 = enviado, 535 = fallo con su paso, sin la clave en el error— y la pasada entera, en pruebas
//      y como en el real), `decidir` de avisos.ts con `urgente`, y las órdenes de tools/web.mjs con un .env inventado (en pruebas
//      nunca ponen el buzón).
//   2. Contra el proyecto de PRUEBAS (nunca el real; antes, `tools/web.mjs esquema pruebas`): aplica `mesa pruebas` y `guardia
//      pruebas`, y pasa la guardia con la hora fijada (marzo y abril de 2031, hora de Madrid): sin llave, 401 sin pasada; permisos
//      (anon, authenticated y service_role); los bloqueos del portal (empieza, igual, más operadoras, desconocido, termina), del
//      almacén de Zernio (solo actividad), el resumen de los lunes, ciega por `caida` y por `forma` y su vuelta, las caducidades (a 20,
//      14, 10, 3, 2 y 0 días; mañana; antes de las 09:00, nada) y la copia del mes (su día y hasta 2 después, una vez por mes, también
//      con el cambio de hora), `para`, `mesa_guardia_correos_hecho`, las podas, que nada lleva una IP, y la cola en `mesa_avisos_tic`
//      (solo con `auto.laliga` / `auto.caduca`, en su ventana, «3 h sin mirar» una vez y su vuelta, y que una guardia rota no la
//      para). Al final, `guardia pruebas ver` y `probar`, y la tarea (`guardia-tarea pruebas si|no`) si pruebas tiene pg_cron y pg_net.
// Al final, también si algo falla o con Ctrl-C, deja las tablas de la guardia, la lista de los avisos y la actividad como estaban y
// borra su usuario inventado. Se pasa sola (lección 283): no a la vez que otra prueba contra pruebas.
//   node tests/guardia-servidor.mjs [--sin-red]
import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { proyecto, rest, cab, pedir, gestion, tapar, clave, releerEnv, usuarioPorCorreo, copiaRolSql, Fallo } from '../tools/web.mjs';

const ARGS = process.argv.slice(2);
if (ARGS.some(a => !['pruebas', '--sin-red'].includes(a))) { console.error('esta prueba solo corre contra el proyecto de pruebas (o --sin-red)'); process.exit(1); }
const SIN_RED = ARGS.includes('--sin-red');
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const RUN = randomBytes(4).toString('hex');
const espera = ms => new Promise(f => setTimeout(f, ms));
const G = await import('../servidor/funciones/guardia.ts');
const A = await import('../servidor/funciones/avisos.ts');
const SERVICIOS = ['portal', 'mesa', 'nube', 'r2', 'zernio'];
const HOSTS = Object.fromEntries(SERVICIOS.map(s => [s, `${s}.guardia-pruebas.test`]));   // los de `tools/web.mjs guardia pruebas`
const IPS = { portal: ['203.0.113.10', '2001:db8::10'], mesa: ['203.0.113.20'], nube: ['203.0.113.30', '203.0.113.31'], r2: ['203.0.113.40'], zernio: ['203.0.113.50'] };
const CON_IP = /203\.0\.113\.|198\.51\.100\.|2001:db8/i;
const CORREO_K = 'kevin@guardia-pruebas.test';

let fallos = 0, n = 0;
const OCULTAR = [];   // valores inventados de esta pasada que no deben salir en lo impreso
const ver = t => { let s = String(t); for (const x of OCULTAR) if (x) s = s.split(x).join('[clave]'); return SIN_RED ? s : tapar(s); };
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra !== undefined ? ' · ' + ver(extra).slice(0, 400) : '')); } };

// Lo de hayahora, inventado: 120 filas de relleno (nunca bloqueadas) y las que se pidan.
const ts = iso => iso.replace('T', ' ').replace(/(\.\d+)?Z$/, 'Z');   // su forma: «AAAA-MM-DD hh:mm:ssZ»
const fila = (ip, isp, cambios) => ({ ip, isp, description: 'inventada', stateChanges: cambios.map(([t, s]) => ({ timestamp: ts(t), state: s })) });
const RELLENO = Array.from({ length: 120 }, (_, i) => fila(`198.51.100.${i + 1}`, 'Operador Relleno', [['2031-01-01T00:00:00Z', false]]));
const hace = (min, desde = Date.now()) => ts(new Date((typeof desde === 'string' ? Date.parse(desde) : desde) - min * 60000).toISOString());
const datos = (...filas) => ({ lastUpdate: hace(1), data: [...RELLENO, ...filas] });   // `lastUpdate`, de hace un minuto
const aLas = (d, iso) => ({ ...d, lastUpdate: hace(1, iso) });                             // y a la hora de una pasada fijada
const dnsDe = (cambios = {}) => Object.fromEntries(SERVICIOS.map(s => [HOSTS[s], cambios[s] ?? IPS[s]]));

// ---- 1a. La función, sin red ---------------------------------------------------------------------------------------------------
// Un servidor SMTP simulado en 127.0.0.1 (como el de tests/correo.mjs).
function servidorSmtp(guion = {}) {
  const vio = { lineas: [], datos: '', conexiones: 0 };
  const srv = net.createServer(s => {
    vio.conexiones++;
    if (guion.mudo) return;
    let buf = '', enDatos = false;
    s.on('error', () => {});
    s.write('220 simulado ESMTP\r\n');
    s.on('data', d => {
      buf += d.toString('utf8');
      if (enDatos) {
        const i = buf.indexOf('\r\n.\r\n'); if (i < 0) return;
        vio.datos = buf.slice(0, i + 2); buf = buf.slice(i + 5); enDatos = false;
        if (guion.rechazaDatos) { s.write('554 rechazado\r\n'); return; }
        s.write('250 2.0.0 Ok: en cola\r\n');
        if (guion.cortaTras250) { s.destroy(); return; }
      }
      for (let i; !enDatos && (i = buf.indexOf('\r\n')) >= 0;) {
        const l = buf.slice(0, i); buf = buf.slice(i + 2); vio.lineas.push(l);
        if (/^EHLO /.test(l)) s.write('250-simulado\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME\r\n');
        else if (/^AUTH PLAIN /.test(l)) { if (guion.cortaEnAuth) { s.destroy(); return; } s.write(guion.malaClave ? '535 5.7.8 Error: authentication failed for clave-que-no-debe-salir\r\n' : '235 2.7.0 Ok\r\n'); }
        else if (/^MAIL FROM/.test(l)) s.write('250 Ok\r\n');
        else if (/^RCPT TO/.test(l)) s.write('250 Ok\r\n');
        else if (l === 'DATA') { s.write('354 Adelante\r\n'); enDatos = true; }
        else if (l === 'QUIT') { if (guion.cortaEnQuit) { s.destroy(); return; } s.write('221 Adiós\r\n'); s.end(); }
      }
    });
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, vio, port: srv.address().port })));
}
// Una conexión de node:net con la forma de Deno.Conn (read, write, close): la que recibe smtp().
function conexion(port) {
  return new Promise((bien, mal) => {
    const s = net.connect(port, '127.0.0.1');
    const cola = []; let espera = null, fin = false;
    const dar = d => { if (espera) { const f = espera; espera = null; f(d); } else if (d) cola.push(d); };
    s.on('data', d => dar(d));
    s.on('close', () => { fin = true; dar(null); });
    s.on('error', e => { fin = true; dar(null); mal(e); });
    s.on('connect', () => bien({
      read: async b => {
        let d = cola.shift();
        if (!d) { if (fin) return null; d = await new Promise(f => { espera = f; }); if (!d) return null; }
        const k = Math.min(b.length, d.length); b.set(d.subarray(0, k)); if (k < d.length) cola.unshift(d.subarray(k));
        return k;
      },
      write: b => new Promise((ok2, mal2) => s.write(Buffer.from(b), e => (e ? mal2(e) : ok2(b.length)))),
      close: () => s.destroy(),
    }));
  });
}
const b64dec = t => Buffer.from(t, 'base64').toString('utf8');
const decodifica = h => h.replace(/\r\n /g, '').replace(/=\?UTF-8\?B\?([^?]*)\?=/g, (_, b) => b64dec(b));
function partes(raw) {
  const i = raw.indexOf('\r\n\r\n');
  return { cab: raw.slice(0, i), cuerpo: b64dec(raw.slice(i + 4).replace(/\s+/g, '')) };
}

async function pruebaFuncion() {
  console.log('La función (servidor/funciones/guardia.ts), sin red');
  // GS1 · normIp
  ok(G.normIp('2001:DB8:0:0:0:0:0:10') === '2001:db8::10' && G.normIp(' 203.0.113.010 ') === '203.0.113.10' && G.normIp('::ffff:192.0.2.1') === '::ffff:c000:201'
    && G.normIp('1:0:0:2:0:0:0:3') === '1:0:0:2::3' && G.normIp('256.1.1.1') === null && G.normIp('1::2::3') === null && G.normIp(7) === null,
    'GS1 una IP se escribe siempre igual (IPv4 sin ceros; IPv6 en minúsculas y con «::», RFC 5952)');

  // GS2–GS9 · bloqueos()
  const B = (d, ips = IPS) => G.bloqueos(datos(...d), ips);
  let r = B([fila('203.0.113.10', 'Operador A', [['2031-03-01T10:00:00Z', true], ['2031-03-01T11:00:00Z', false]])]);
  ok(r.portal.estado === 'libre', 'GS2 manda el ÚLTIMO cambio: bloqueada y después libre = libre', JSON.stringify(r.portal));
  r = B([fila('203.0.113.10', 'Operador A', [['2031-03-01T12:00:00Z', true], ['2031-03-01T09:00:00Z', false], ['2031-03-01T11:00:00Z', true], ['2031-03-01T10:00:00Z', true]])]);
  ok(r.portal.estado === 'bloqueado' && r.portal.desde === '2031-03-01T10:00:00.000Z', 'GS3 por hora (aunque vengan desordenados) y los repetidos seguidos cuentan como uno: desde = el primero de la racha', JSON.stringify(r.portal));
  r = B([fila('203.0.113.99', 'Operador A', [['2031-03-01T10:00:00Z', true]])]);
  ok(SERVICIOS.every(s => r[s].estado === 'libre' && !r[s].operadores.length && r[s].desde === null), 'GS4 una IP que no está en la lista nunca se bloqueó: libre', JSON.stringify(r));
  r = B([fila('2001:DB8:0:0:0:0:0:10', 'Operador B', [['2031-03-01T10:00:00Z', true]])]);
  ok(r.portal.estado === 'bloqueado' && r.portal.operadores.join() === 'Operador B' && r.mesa.estado === 'libre', 'GS5 IPv6: escrita de otra forma en la fuente, es la misma', JSON.stringify(r.portal));
  r = B([fila('203.0.113.10', 'Operador B', [['2031-03-01T10:30:00Z', true]]), fila('203.0.113.10', '  Operador   A ', [['2031-03-01T10:10:00Z', true]]),
    fila('2001:db8::10', 'Operador B', [['2031-03-01T10:20:00Z', true]]), fila('203.0.113.10', 'Operador C', [['2031-03-01T10:00:00Z', true], ['2031-03-01T10:05:00Z', false]]),
    fila('203.0.113.10', 'Operador con un nombre larguísimo que no cabe en cuarenta letras', [['2031-03-01T10:40:00Z', true]])]);
  ok(r.portal.estado === 'bloqueado' && JSON.stringify(r.portal.operadores) === JSON.stringify(['Operador A', 'Operador B', 'Operador con un nombre larguísimo que no'])
    && r.portal.desde === '2031-03-01T10:10:00.000Z', 'GS6 varias operadoras: sin repetir, ordenadas, a 40 letras; las que ya no bloquean, fuera; desde = el inicio más antiguo de las que bloquean', JSON.stringify(r.portal));
  r = G.bloqueos(datos(fila('203.0.113.10', 'Operador A', [['2031-03-01T10:00:00Z', true]])), { ...IPS, portal: [], mesa: null, nube: ['no es una ip'] });
  ok(['portal', 'mesa', 'nube'].every(s => r[s].estado === 'desconocido' && !r[s].operadores.length && r[s].desde === null) && r.r2.estado === 'libre', 'GS7 sin IP (o ninguna válida): desconocido, nunca libre', JSON.stringify(r));
  r = B([fila('203.0.113.20', '', [['2031-03-01T10:00:00Z', true]])]);
  ok(r.mesa.estado === 'bloqueado' && !r.mesa.operadores.length, 'GS8 una operadora sin nombre también bloquea (sin nombre en la lista)', JSON.stringify(r.mesa));
  const once = Array.from({ length: 12 }, (_, i) => fila('203.0.113.50', `Operador ${String.fromCharCode(76 - i)}`, [['2031-03-01T10:00:00Z', true]]));
  r = B(once);
  ok(r.zernio.operadores.length === 10 && r.zernio.operadores[0] === 'Operador A', 'GS9 como mucho 10 operadoras', JSON.stringify(r.zernio.operadores));
  // GS77 · los nombres de operador vienen de fuera (seguridad B4): solo letras, cifras, espacio y .,&()'-; lo demás fuera; a 40
  r = B([fila('203.0.113.10', 'Operador <b>B</b>: llama al 600 000 000 · http://malo.example/x?y=1', [['2031-03-01T10:00:00Z', true]])]);
  ok(G.nombreOp("Telefónica · O'Neil & Co. (ES), 2-3") === "Telefónica O'Neil & Co. (ES), 2-3" && G.nombreOp('Operador\tA\n') === 'Operador A'
    && r.portal.operadores.length === 1 && !/[<>:/?=·]/.test(r.portal.operadores[0]) && r.portal.operadores[0].length <= 40,
    'GS77 nombres de operador: solo letras, cifras, espacio y .,&()\'-, a 40 letras', JSON.stringify(r.portal.operadores));
  { const n = G.nombreOp('𝔸'.repeat(45));   // ronda 2 (B7): 40 letras por puntos de código, nunca media letra suelta
    ok([...n].length === 40 && !/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(n), 'GS87 un nombre con letras de fuera del plano básico se corta a 40 sin media letra suelta', [...n].length); }

  // GS10 · la forma de la fuente
  const mal5 = { lastUpdate: hace(1), data: [...RELLENO.slice(0, 94), ...Array.from({ length: 6 }, () => ({ ip: 1, isp: 'x', stateChanges: [] }))] };
  const bien5 = { lastUpdate: hace(1), data: [...RELLENO.slice(0, 95), ...Array.from({ length: 5 }, () => ({ ip: '192.0.2.4' }))] };
  ok(G.formaDe(datos()) === 'ok' && G.formaDe({ data: RELLENO.slice(0, 99) }) === 'forma' && G.formaDe({ data: {} }) === 'forma' && G.formaDe([]) === 'forma'
    && G.formaDe(mal5) === 'forma' && G.formaDe(bien5) === 'ok', 'GS10 la forma: al menos 100, y de una muestra como mucho un 5 % sin ip, isp y stateChanges');

  // GS11 · leerFuente, con la red simulada
  const resp = (cuerpo, estado = 200) => new Response(typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), { status: estado });
  const vistas = [];
  const fuenteCon = h => G.leerFuente(async (url, o) => { vistas.push({ url, accept: o && o.headers && o.headers.accept, signal: !!(o && o.signal) }); return h(); });
  const lf = [await fuenteCon(() => { throw new Error('ECONNREFUSED 203.0.113.1'); }), await fuenteCon(() => resp('no', 503)), await fuenteCon(() => resp('<html>')),
    await fuenteCon(() => resp({ data: [] })), await fuenteCon(() => resp(datos())),
    await fuenteCon(() => new Response(new ReadableStream({ start(c) { for (let i = 0; i < 16; i++) c.enqueue(new Uint8Array(1024 * 1024)); c.close(); } })))];
  ok(lf.map(x => x.fuente).join() === 'caida,caida,caida,forma,ok,forma' && lf[4].datos && lf[4].datos.data.length === 120,
    'GS11 la fuente: no contesta, no es 200 o no es JSON = caida; poca o más de 15 MB = forma; bien = ok (nunca «libre» si no se leyó)', lf.map(x => x.fuente).join());
  ok(vistas.every(v => v.url === G.FUENTE && v.accept === 'application/json' && v.signal), 'GS11 siempre a la dirección fija de hayahora, con su tope');
  // GS74 · la forma de los cambios (revisión funcional M3): con `timestamp` en número o `state` en texto, todo saldría libre
  const conCambios = f => ({ lastUpdate: hace(1), data: RELLENO.map((x, i) => ({ ...x, stateChanges: x.stateChanges.map(c => f(c, i)) })) });
  ok(G.formaDe(conCambios(c => ({ ...c, timestamp: Date.parse(c.timestamp.replace(' ', 'T')) }))) === 'forma' && G.formaDe(conCambios(c => ({ ...c, state: String(c.state) }))) === 'forma'
    && G.formaDe(conCambios((c, i) => (i < 5 ? { ...c, state: 'x' } : c))) === 'ok' && G.formaDe(conCambios((c, i) => (i < 7 ? { ...c, state: 'x' } : c))) === 'forma'
    && G.formaDe({ lastUpdate: hace(1), data: RELLENO.map(x => ({ ...x, stateChanges: [] })) }) === 'forma',
    'GS74 la forma también mira los cambios: `timestamp` que no es una hora o `state` que no es sí/no (más de un 5 %), o ningún cambio = forma');
  // GS75 · `lastUpdate` (M4): sin él o ilegible, forma; de hace más de 3 h, caida (se quedó parado)
  const ahora75 = Date.now();
  ok(G.formaDe({ data: RELLENO }) === 'forma' && G.formaDe({ lastUpdate: 'ayer', data: RELLENO }) === 'forma' && G.fuenteDe({ ...datos(), lastUpdate: hace(181) }, ahora75) === 'caida'
    && G.fuenteDe({ ...datos(), lastUpdate: hace(170) }, ahora75) === 'ok' && G.fuenteDe({ ...datos(), lastUpdate: ahora75 - 60000 }, ahora75) === 'ok'
    && G.fuenteDe({ ...datos(), lastUpdate: Math.floor((ahora75 - 4 * 3600000) / 1000) }, ahora75) === 'caida',
    'GS75 lastUpdate: sin él o ilegible = forma; de más de 3 h = caida (también en milisegundos o segundos)');
  const lf75 = await fuenteCon(() => resp({ ...datos(), lastUpdate: hace(240) }));
  ok(lf75.fuente === 'caida' && !lf75.datos, 'GS75 leerFuente con lo de hayahora parado hace 4 h: caida (nunca «libre»)', JSON.stringify(lf75.fuente));

  // GS12 · direcciones: sin el resolvedor de Deno, DNS sobre HTTPS (solo tipos 1 y 28); «error» y fijas, en pruebas
  const doh = [];
  const pedirDoh = async (url, o) => {
    const u = new URL(url);
    doh.push({ host: u.host, name: u.searchParams.get('name'), type: u.searchParams.get('type'), accept: o.headers.accept });
    const nom = u.searchParams.get('name'), ty = u.searchParams.get('type');
    if (nom === 'portal.guardia-pruebas.test') return resp(ty === 'A' ? { Status: 0, Answer: [{ type: 5, data: 'otro.guardia-pruebas.test.' }, { type: 1, data: '203.0.113.10' }, { type: 1, data: '203.0.113.11' }] }
      : { Status: 0, Answer: [{ type: 28, data: '2001:DB8::10' }, { type: 1, data: '203.0.113.12' }] });
    if (nom === 'mesa.guardia-pruebas.test') return resp(ty === 'A' ? { Status: 0, Answer: [{ type: 1, data: '203.0.113.20' }] } : { Status: 0 });
    if (nom === 'nube.guardia-pruebas.test') return resp({ Status: 3 });
    if (nom === 'r2.guardia-pruebas.test') return resp('caído', 502);
    throw new Error('sin red');
  };
  const dir = await G.direcciones(HOSTS, { 'zernio.guardia-pruebas.test': ['203.0.113.50', 'x'] }, pedirDoh);
  ok(JSON.stringify(dir.portal) === JSON.stringify(['203.0.113.10', '203.0.113.11', '2001:db8::10']) && dir.mesa.join() === '203.0.113.20' && !dir.nube.length && !dir.r2.length
    && dir.zernio.join() === '203.0.113.50', 'GS12 DNS sobre HTTPS: A y AAAA (sin el CNAME ni otro tipo); NXDOMAIN o caído = ninguna IP; las fijas de pruebas, tal cual', JSON.stringify(dir));
  ok(doh.length === 8 && doh.every(x => x.host === 'cloudflare-dns.com' && x.accept === 'application/dns-json' && /^(A|AAAA)$/.test(x.type)), 'GS12 a cloudflare-dns.com, A y AAAA de cada host (el fijo, sin preguntar)', JSON.stringify(doh.slice(0, 2)));
  const dir2 = await G.direcciones({ portal: HOSTS.portal }, { 'portal.guardia-pruebas.test': 'error' }, pedirDoh);
  ok(Array.isArray(dir2.portal) && !dir2.portal.length && G.bloqueos(datos(), dir2).portal.estado === 'desconocido', 'GS12 «error» en pruebas: sin IP, desconocido');
  // GS73 · una mitad que falla (M2): A sin poder preguntar y AAAA bien = desconocido (si no, un bloqueo abierto terminaría en falso)
  const dir3 = await G.direcciones({ portal: 'medio.guardia-pruebas.test', mesa: 'sin-aaaa.guardia-pruebas.test' }, null, async (url) => {
    const u = new URL(url), nom = u.searchParams.get('name'), ty = u.searchParams.get('type');
    if (nom === 'medio.guardia-pruebas.test') return ty === 'A' ? resp('caído', 502) : resp({ Status: 0, Answer: [{ type: 28, data: '2001:db8::10' }] });
    return ty === 'A' ? resp({ Status: 0, Answer: [{ type: 1, data: '203.0.113.20' }] }) : resp({ Status: 0 });
  });
  ok(!dir3.portal.length && G.bloqueos(datos(), dir3).portal.estado === 'desconocido' && dir3.mesa.join() === '203.0.113.20',
    'GS73 si la consulta A o la AAAA falla (no «no tiene»), el servicio queda desconocido aunque la otra conteste; sin AAAA, la A vale', JSON.stringify(dir3));
  // GS88 · ronda 2 (B2): con el resolvedor de Deno, «no tiene» AAAA (NotFound) es «no tiene», sin depender del DNS sobre HTTPS
  { class NotFound extends Error {}
    const antes = Object.getOwnPropertyDescriptor(globalThis, 'Deno');
    globalThis.Deno = { errors: { NotFound }, resolveDns: async (h, ty) => { if (ty === 'AAAA') throw new NotFound('no record'); return ['203.0.113.30']; } };
    let pidioDoh = false, d4;
    try { d4 = await G.direcciones({ zernio: 'solo-a.guardia-pruebas.test' }, null, async () => { pidioDoh = true; return resp('caído', 502); }); }
    finally { if (antes) Object.defineProperty(globalThis, 'Deno', antes); else delete globalThis.Deno; }
    ok(d4.zernio.join() === '203.0.113.30' && !pidioDoh, 'GS88 un host sin AAAA (NotFound del resolvedor): su A vale y no pregunta al DNS sobre HTTPS', JSON.stringify(d4) + ' doh ' + pidioDoh); }

  // GS13 · el cuerpo de pruebas y GUARDIA_NOMBRES
  ok(!('error' in G.cuerpoPruebas({ ahora: '2031-03-01T10:00:00Z', datos: 'caida', dns: { 'A.Guardia-Pruebas.Test': ['192.0.2.5'], 'b.guardia-pruebas.test': 'error' } }))
    && 'error' in G.cuerpoPruebas({ ahora: 'ayer' }) && 'error' in G.cuerpoPruebas({ otra: 1 }) && 'error' in G.cuerpoPruebas({ datos: 3 }) && 'error' in G.cuerpoPruebas({ dns: { h: [1] } })
    && 'error' in G.cuerpoPruebas([]), 'GS13 el cuerpo de pruebas: {ahora (ISO), datos (objeto, caida o forma), dns}; lo demás, no');
  ok(JSON.stringify(G.nombresDe(JSON.stringify({ ...HOSTS, portal: 'PORTAL.guardia-pruebas.test' }))) === JSON.stringify(HOSTS) && G.nombresDe('{}') === null
    && G.nombresDe(JSON.stringify({ ...HOSTS, r2: 'no es un host' })) === null && G.nombresDe(JSON.stringify({ ...HOSTS, otro: 'x.test' })) === null && G.nombresDe('no') === null,
    'GS13 GUARDIA_NOMBRES: los cinco, cada uno un host DNS (en minúsculas); si no, null (config)');

  // GS14 · el mensaje
  const raw = G.mensaje({ de: 'buzon@guardia-pruebas.test', para: CORREO_K, asunto: 'Caduca mañana: Dominio de pruebas con tildes áéíóú y ñ', texto: 'Primera línea.\nSegunda, con ñ.\n.Una que empieza por punto', ahora: new Date('2031-03-01T10:00:00Z') });
  const p = partes(raw);
  ok(!/[^\r]\n/.test(raw) && raw.split('\r\n').every(l => l.length <= 998), 'GS14 el mensaje: todo con CRLF y líneas de menos de 998');
  ok(/^From: Mesa de trabajo <buzon@guardia-pruebas\.test>$/m.test(p.cab) && /^To: <kevin@guardia-pruebas\.test>$/m.test(p.cab) && /^Date: Sat, 01 Mar 2031 10:00:00 \+0000$/m.test(p.cab)
    && /^Message-ID: <[0-9a-f]{32}@guardia-pruebas\.test>$/m.test(p.cab), 'GS14 De «Mesa de trabajo», Para, fecha y Message-ID', p.cab);
  const asunto = decodifica((p.cab.match(/^Subject: ([\s\S]*?)\r\n(?=[A-Z])/m) || [])[1] || '');
  ok(asunto === 'Caduca mañana: Dominio de pruebas con tildes áéíóú y ñ' && /^Subject: =\?UTF-8\?B\?/m.test(p.cab), 'GS14 el asunto, en RFC 2047, vuelve igual', asunto);
  ok(/^Content-Type: text\/plain; charset=utf-8$/m.test(p.cab) && /^Content-Transfer-Encoding: base64$/m.test(p.cab) && !/html|multipart|<img/i.test(raw)
    && p.cuerpo === 'Primera línea.\r\nSegunda, con ñ.\r\n.Una que empieza por punto', 'GS14 texto plano UTF-8 en base64, sin HTML ni imágenes', p.cuerpo);
  let tiro = null;
  try { G.mensaje({ de: 'buzon@guardia-pruebas.test', para: 'a@b.test\r\nBcc: otro@x.test', asunto: 'x', texto: 'x' }); } catch (e) { tiro = e; }
  ok(tiro && !/Bcc/.test(String(tiro.message)), 'GS14 un destinatario con salto de línea no entra (sin cabeceras inyectadas)');
  tiro = null; try { G.cabecera('a\r\nBcc: x@y.test'); } catch (e) { tiro = e; }
  ok(!!tiro, 'GS14 ni un asunto con salto de línea');

  // GS15–GS20 · el SMTP, con su servidor simulado
  const CLAVE_B = 'clave-buzon-' + randomBytes(8).toString('hex');
  OCULTAR.push(CLAVE_B);
  const base = { usuario: 'buzon@guardia-pruebas.test', clave: CLAVE_B, de: 'buzon@guardia-pruebas.test', para: CORREO_K };
  let S = await servidorSmtp();
  let e = await G.smtp(() => conexion(S.port), { ...base, datos: raw + '.linea que empieza por punto\r\n' });
  const orden = S.vio.lineas.map(l => l.split(/[ :]/)[0]).join(' ');
  ok(e.ok === true && orden === 'EHLO AUTH MAIL RCPT DATA QUIT', 'GS15 lo entrega en orden: EHLO, AUTH PLAIN, MAIL FROM, RCPT TO, DATA, QUIT', JSON.stringify(e) + ' · ' + orden);
  const auth = (S.vio.lineas.find(l => /^AUTH PLAIN /.test(l)) || '').slice(11);
  ok(Buffer.from(auth, 'base64').toString('utf8') === `\0buzon@guardia-pruebas.test\0${CLAVE_B}` && S.vio.lineas.includes('EHLO guardia-pruebas.test')
    && S.vio.lineas.includes('MAIL FROM:<buzon@guardia-pruebas.test>') && S.vio.lineas.includes(`RCPT TO:<${CORREO_K}>`), 'GS16 AUTH PLAIN con usuario y clave; EHLO con el dominio del buzón; remitente y destinatario');
  ok(S.vio.datos.includes('\r\n..linea que empieza por punto\r\n') && decodifica((partes(S.vio.datos).cab.match(/^Subject: ([\s\S]*?)\r\n(?=[A-Z])/m) || [])[1] || '').startsWith('Caduca mañana'),
    'GS17 la línea con punto se dobla y el mensaje llega entero');
  S.srv.close();
  S = await servidorSmtp({ cortaEnQuit: true });
  e = await G.smtp(() => conexion(S.port), { ...base, datos: raw });
  const S2 = await servidorSmtp({ cortaTras250: true });
  const e2 = await G.smtp(() => conexion(S2.port), { ...base, datos: raw });
  ok(e.ok === true && e2.ok === true, 'GS18 aceptado (250) y cortado después, al despedirse o sin esperar el QUIT: salió, no es un fallo (lección 267)', JSON.stringify([e, e2]));
  S.srv.close(); S2.srv.close();
  S = await servidorSmtp({ malaClave: true });
  e = await G.smtp(() => conexion(S.port), { ...base, datos: raw });
  ok(e.ok === false && e.paso === 'usuario o clave del buzón' && !JSON.stringify(e).includes(CLAVE_B) && !JSON.stringify(e).includes('clave-que-no-debe-salir') && !S.vio.lineas.some(l => /^MAIL/.test(l)),
    'GS19 535: un fallo que dice su paso, sin la clave ni lo que contestó el servidor, y no sigue', JSON.stringify(e));
  S.srv.close();
  const fallo = async (guion, o = {}) => { const s = await servidorSmtp(guion); const x = await G.smtp(() => conexion(s.port), { ...base, datos: raw, ...o }); s.srv.close(); return x; };
  const f1 = await fallo({ cortaEnAuth: true }), f2 = await fallo({ rechazaDatos: true }), f3 = await fallo({ mudo: true }, { tope: 300 });
  const f4 = await G.smtp(() => Promise.reject(new Error('ECONNREFUSED 203.0.113.9:465')), { ...base, datos: raw });
  ok(f1.paso === 'usuario o clave del buzón' && f2.paso === 'envío' && f3.paso === 'saludo' && f4.paso === 'conexión' && [f1, f2, f3, f4].every(x => x.ok === false && !CON_IP.test(JSON.stringify(x))),
    'GS20 un corte antes del 250, un rechazo del mensaje, un servidor mudo (a su tope) o sin conexión: fallos, cada uno con su paso (sin direcciones)', JSON.stringify([f1, f2, f3, f4]));
  ok((await G.smtp(() => conexion(1), { ...base, clave: '', datos: raw })).paso === 'sin buzón', 'GS20 sin la clave del buzón, ni lo intenta');

  // GS21–GS27 · la pasada entera, con un Deno, un fetch y un SMTP simulados
  const URL_P = 'https://' + 'g'.repeat(20) + '.supabase.co', SECRETA = 'sb_secret_inventada_' + RUN, LLAVE_F = randomBytes(32).toString('base64url');
  OCULTAR.push(LLAVE_F, SECRETA);
  const FENV = { SUPABASE_URL: URL_P, SUPABASE_SECRET_KEYS: JSON.stringify({ default: SECRETA }), GUARDIA_LLAVE: LLAVE_F, GUARDIA_NOMBRES: JSON.stringify(HOSTS),
    GUARDIA_PRUEBAS: '1', GUARDIA_SMTP_USUARIO: '', GUARDIA_SMTP_CLAVE: '' };
  const pedidos = [], tls = [];
  const R = {};
  let SMTP = null;
  const fetchAntes = globalThis.fetch;
  globalThis.Deno = { env: { get: k => FENV[k] }, connectTls: async o => { tls.push(o); return conexion(SMTP.port); } };
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    const cuerpo = typeof o.body === 'string' ? o.body : '';
    pedidos.push({ url, cuerpo, apikey: o.headers && o.headers.apikey, auth: o.headers && (o.headers.Authorization || o.headers.authorization), t: performance.now() });
    if (url === `${URL_P}/rest/v1/rpc/mesa_guardia_pasada`) return R.pasada ? R.pasada() : resp({ ok: true, eventos: [{ tipo: 'empieza', k: 'laliga|portal|1|empieza', servicio: 'portal' }],
      correos: [{ k: 'c1', asunto: 'Bloqueo de LaLiga: el portal', texto: 'Desde las 16:10.\n.Con punto.' }, { k: 'c2', asunto: 'Terminó el bloqueo: el portal', texto: 'Duró 45 min.' }], para: CORREO_K });
    if (url === `${URL_P}/rest/v1/rpc/mesa_guardia_correos_hecho`) return resp({ ok: true });
    if (url === G.FUENTE) return R.fuente ? R.fuente() : resp(datos(fila('203.0.113.10', 'Operador A', [['2031-03-01T15:10:00Z', true]])));
    if (url.startsWith('https://cloudflare-dns.com/dns-query?')) {
      if (R.lento) await new Promise(f => setTimeout(f, R.lento));
      const u = new URL(url), h = u.searchParams.get('name'), s = SERVICIOS.find(x => HOSTS[x] === h);
      const ty = u.searchParams.get('type') === 'A' ? 1 : 28;
      return resp({ Status: 0, Answer: (s ? IPS[s] : []).filter(ip => (ip.includes(':') ? 28 : 1) === ty).map(data => ({ type: ty, data })) });
    }
    throw new Error('fuera de lo inventado: ' + url.slice(0, 60));
  };
  const req = (metodo, ruta, cuerpo, h = {}) => new Request('https://funciones.guardia-pruebas.test/guardia' + ruta,
    { method: metodo, headers: { 'Content-Type': 'application/json', ...h }, ...(cuerpo !== undefined ? { body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) } : {}) });
  const llamar = async (q) => { const r = await G.manejar(q); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* no es JSON */ } return { status: r.status, text: t, json: j }; };
  const conLlave = { 'x-guardia-llave': LLAVE_F };
  const cuerpoRpc = fn => pedidos.filter(x => x.url.endsWith('/rpc/' + fn)).map(x => JSON.parse(x.cuerpo));
  // lo apuntado de los correos, junto (la función lo apunta correo a correo)
  const apuntado = () => { const l = cuerpoRpc('mesa_guardia_correos_hecho').map(x => x.hecho); return l.length ? { enviados: l.flatMap(h => h.enviados || []), fallidos: l.flatMap(h => h.fallidos || []), pruebas: l.flatMap(h => h.pruebas || []), veces: l.length } : null; };
  try {
    let x = await llamar(req('GET', '/pasada'));
    const y = await llamar(req('POST', '/otra', {}, conLlave));
    ok(x.status === 405 && x.json.error.codigo === 'metodo' && y.status === 404 && y.json.error.codigo === 'ruta', 'GS21 otro método: 405; otra ruta: 404', x.text + ' ' + y.text);
    pedidos.length = 0;
    x = await llamar(req('POST', '/pasada', {}));
    const x2 = await llamar(req('POST', '/pasada', {}, { 'x-guardia-llave': LLAVE_F.slice(0, -2) + 'zz' }));
    ok(x.status === 401 && x.json.error.codigo === 'llave' && x2.status === 401 && !pedidos.length, 'GS21 sin la llave o con otra: 401, sin hacer nada (ni DNS, ni fuente, ni base)', x.text + ' · ' + pedidos.length);
    FENV.GUARDIA_LLAVE = 'corta';
    x = await llamar(req('POST', '/pasada', {}, { 'x-guardia-llave': 'corta' }));
    FENV.GUARDIA_LLAVE = LLAVE_F; FENV.GUARDIA_NOMBRES = '{"portal": "x"}';
    const x3 = await llamar(req('POST', '/pasada', {}, conLlave));
    FENV.GUARDIA_NOMBRES = JSON.stringify(HOSTS); FENV.SUPABASE_SECRET_KEYS = JSON.stringify({ default: 'eyJ.heredada' });
    const x4 = await llamar(req('POST', '/pasada', {}, conLlave));
    FENV.SUPABASE_SECRET_KEYS = JSON.stringify({ default: SECRETA });
    ok([x, x3, x4].every(z => z.status === 500 && z.json.error.codigo === 'config') && !pedidos.length, 'GS21 sin su llave bien puesta, sin GUARDIA_NOMBRES o con una clave heredada: 500 config, sin hacer nada', [x, x3, x4].map(z => z.text).join(' | '));

    // en pruebas: lo que fija la pasada, sin conectar a ningún correo
    pedidos.length = 0;
    const dPortal = datos(fila('203.0.113.10', 'Operador A', [['2031-03-01T15:10:00Z', true]]), fila('2001:DB8:0:0:0:0:0:10', 'Operador B', [['2031-03-01T15:20:00Z', true]]));
    x = await llamar(req('POST', '/pasada', { ahora: '2031-03-01T15:30:00Z', datos: aLas(dPortal, '2031-03-01T15:30:00Z'), dns: dnsDe({ nube: 'error' }) }, conLlave));
    let pas = cuerpoRpc('mesa_guardia_pasada')[0];
    ok(x.status === 200 && x.json.ok === true && x.json.fuente === 'ok' && x.json.servicios.portal === 'bloqueado' && x.json.servicios.nube === 'desconocido' && x.json.servicios.mesa === 'libre'
      && x.json.eventos === 1, 'GS22 en pruebas: la pasada con su hora, sus datos y su DNS; responde el estado de cada servicio y cuántas cosas pasaron', x.text);
    ok(pas && pas.pasada.ahora === '2031-03-01T15:30:00Z' && pas.pasada.fuente === 'ok' && JSON.stringify(pas.pasada.servicios.portal) === JSON.stringify({ estado: 'bloqueado', operadores: ['Operador A', 'Operador B'], desde: '2031-03-01T15:10:00.000Z' })
      && pas.pasada.servicios.nube.estado === 'desconocido' && Number.isInteger(pas.pasada.ms), 'GS22 a la base: ahora, fuente, el estado de cada servicio (operadoras y desde) y ms', JSON.stringify(pas));
    ok(!pedidos.some(q => CON_IP.test(q.cuerpo)) && !CON_IP.test(x.text), 'GS22 ni a la base ni en la respuesta va una IP', pedidos.map(q => q.cuerpo).join(' ').slice(0, 300));
    ok(pedidos.filter(q => q.url.includes('/rpc/')).every(q => q.apikey === SECRETA && !q.auth) && !pedidos.some(q => q.url === G.FUENTE || q.url.includes('dns-query')),
      'GS22 la base, con la clave secreta en apikey (nunca Bearer); en pruebas, sin DNS ni fuente de verdad si se fijan', JSON.stringify(pedidos.map(q => q.url.slice(0, 60))));
    const hecho = apuntado();
    ok(hecho && JSON.stringify(hecho) === JSON.stringify({ enviados: [], fallidos: [], pruebas: ['c1', 'c2'], veces: 1 }) && !tls.length && JSON.stringify(x.json.correos) === JSON.stringify({ enviados: 0, fallidos: 0, pruebas: 2 }),
      'GS22 en pruebas ningún correo sale: todos como «pruebas», sin conectar a nada', JSON.stringify(hecho));
    pedidos.length = 0;
    x = await llamar(req('POST', '/pasada', { ahora: '2031-03-01T16:00:00Z', datos: 'caida', dns: dnsDe() }, conLlave));
    pas = cuerpoRpc('mesa_guardia_pasada')[0];
    ok(x.status === 200 && x.json.fuente === 'caida' && pas.pasada.fuente === 'caida' && !('servicios' in pas.pasada) && SERVICIOS.every(s => x.json.servicios[s] === 'desconocido'),
      'GS23 «caida»: a la base sin servicios (nada se calcula) y todos desconocidos', x.text);
    pedidos.length = 0;
    x = await llamar(req('POST', '/pasada', { datos: { data: RELLENO.slice(0, 50) }, dns: dnsDe() }, conLlave));
    pas = cuerpoRpc('mesa_guardia_pasada')[0];
    ok(x.json && x.json.fuente === 'forma' && pas && pas.pasada.fuente === 'forma' && !('ahora' in pas.pasada), 'GS23 datos con otra forma: «forma»; sin ahora, la base pone la suya', x.text);
    const malos = [await llamar(req('POST', '/pasada', '{no', conLlave)), await llamar(req('POST', '/pasada', { ahora: 'ayer' }, conLlave)),
      await llamar(req('POST', '/pasada', { datos: 'x'.repeat(10) }, { ...conLlave, 'Content-Length': String(9 * 1024 * 1024) }))];
    ok(malos[0].status === 400 && malos[1].status === 400 && malos[2].status === 413, 'GS23 un cuerpo que no es JSON o mal formado: 400; más de 8 MB: 413', malos.map(z => z.status).join());
    R.pasada = () => resp({ ok: false, error: { codigo: 'forma', http: 400, mensaje: 'pasada.ahora: …' } });
    const m1 = await llamar(req('POST', '/pasada', { datos: 'caida', dns: dnsDe() }, conLlave));
    R.pasada = () => resp('caída', 503);
    const m2 = await llamar(req('POST', '/pasada', { datos: 'caida', dns: dnsDe() }, conLlave));
    R.pasada = () => { throw new Error(`connect ECONNREFUSED ${URL_P}`); };
    const m3 = await llamar(req('POST', '/pasada', { datos: 'caida', dns: dnsDe() }, conLlave));
    delete R.pasada;
    ok([m1, m2, m3].every(z => z.status === 500 && z.json.error.codigo === 'servidor' && !z.text.includes(URL_P) && !z.text.includes('supabase')), 'GS24 la base no contesta o no acepta la pasada: 500 servidor, sin direcciones', [m1, m2, m3].map(z => z.text).join(' | '));

    // como en el real: el cuerpo no se lee, DNS y fuente de verdad (simulados aquí) y los correos por SMTP con TLS
    FENV.GUARDIA_PRUEBAS = '0'; FENV.GUARDIA_SMTP_USUARIO = 'buzon@guardia-pruebas.test'; FENV.GUARDIA_SMTP_CLAVE = CLAVE_B;
    SMTP = await servidorSmtp();
    pedidos.length = 0; tls.length = 0;
    x = await llamar(req('POST', '/pasada', { ahora: '2001-01-01T00:00:00Z', datos: 'caida' }, conLlave));
    pas = cuerpoRpc('mesa_guardia_pasada')[0];
    ok(x.status === 200 && x.json.fuente === 'ok' && x.json.servicios.portal === 'bloqueado' && pas && !('ahora' in pas.pasada) && pas.pasada.fuente === 'ok',
      'GS25 en el real el cuerpo nunca se lee (ni la hora ni los datos): DNS y fuente de verdad', x.text + ' · ' + JSON.stringify(pas));
    ok(pedidos.filter(q => q.url.includes('dns-query')).length === 10 && pedidos.some(q => q.url === G.FUENTE), 'GS25 sin el resolvedor de Deno, A y AAAA por DNS sobre HTTPS de los cinco, y hayahora');
    const h2 = apuntado();
    ok(tls.length === 2 && tls.every(t => t.hostname === 'smtp.hostinger.com' && t.port === 465) && h2 && JSON.stringify(h2.enviados) === '["c1","c2"]' && h2.veces === 2 && !h2.pruebas.length
      && JSON.stringify(x.json.correos) === JSON.stringify({ enviados: 2, fallidos: 0 }), 'GS25 los correos, uno a uno, por TLS a smtp.hostinger.com:465; cada uno, apuntado en cuanto sale («enviados»)', JSON.stringify(h2) + ' · ' + JSON.stringify(tls));
    const dat = partes(SMTP.vio.datos);
    ok(SMTP.vio.lineas.includes(`RCPT TO:<${CORREO_K}>`) && /^From: Mesa de trabajo <buzon@guardia-pruebas\.test>$/m.test(SMTP.vio.datos) && /Subject: Terminó|Subject: =\?UTF-8/.test(SMTP.vio.datos)
      && !x.text.includes(CORREO_K) && !x.text.includes('buzon@'), 'GS25 de «Mesa de trabajo» <el buzón> a `para`; la respuesta no lleva ningún correo', dat.cab);
    SMTP.srv.close();
    SMTP = await servidorSmtp({ malaClave: true });
    pedidos.length = 0;
    x = await llamar(req('POST', '/pasada', {}, conLlave));
    const h3 = apuntado();
    ok(x.status === 200 && h3 && h3.fallidos.length === 2 && h3.fallidos.every(f => f.paso === 'usuario o clave del buzón') && !JSON.stringify(h3).includes(CLAVE_B)
      && JSON.stringify(x.json.correos) === JSON.stringify({ enviados: 0, fallidos: 2 }), 'GS26 un buzón que no acepta la clave: fallidos con su paso (la pasada sigue bien)', JSON.stringify(h3));
    ok(SMTP.vio.conexiones === 1 && h3 && h3.veces === 2, 'GS78 tras el primer «usuario o clave del buzón», los demás de la pasada fallan igual sin volver a conectar (no machacar el buzón)', `conexiones ${SMTP.vio.conexiones}`);
    SMTP.srv.close();
    tls.length = 0; pedidos.length = 0;
    R.pasada = () => resp({ ok: true, eventos: [], correos: [{ k: 'c3', asunto: 'x', texto: 'y' }], para: null });
    x = await llamar(req('POST', '/pasada', {}, conLlave));
    const sinPara = !tls.length && !cuerpoRpc('mesa_guardia_correos_hecho').length;
    FENV.GUARDIA_SMTP_CLAVE = '';
    R.pasada = () => resp({ ok: true, eventos: [], correos: [{ k: 'c4', asunto: 'x', texto: 'y' }], para: CORREO_K });
    pedidos.length = 0;
    const x5 = await llamar(req('POST', '/pasada', {}, conLlave));
    const h5 = apuntado();
    delete R.pasada;
    ok(x.status === 200 && sinPara && x5.status === 200 && !tls.length && h5 && JSON.stringify(h5.fallidos) === '[{"k":"c4","paso":"sin buzón"}]',
      'GS27 sin `para` (ningún dueño o varios) no se manda nada; sin la clave del buzón, fallidos «sin buzón» sin conectar', JSON.stringify(h5));
    R.fuente = () => resp('no', 500);
    x = await llamar(req('POST', '/pasada', {}, conLlave));
    pas = cuerpoRpc('mesa_guardia_pasada').pop();
    delete R.fuente;
    ok(x.status === 200 && x.json.fuente === 'caida' && pas.pasada.fuente === 'caida', 'GS27 hayahora caída: la pasada sigue y la base lo sabe («caida», nunca libre)', x.text);
    x = await llamar(req('POST', '/pasada', 'x'.repeat(3000), conLlave));
    ok(x.status === 413, 'GS27 en el real, un cuerpo de más de 2 KB: 413', x.text);
    // GS75 · por la función, en pruebas: lo de hayahora parado respecto a la hora fijada = caida
    FENV.GUARDIA_PRUEBAS = '1'; pedidos.length = 0;
    x = await llamar(req('POST', '/pasada', { ahora: '2031-03-01T15:30:00Z', datos: { ...datos(), lastUpdate: hace(200, '2031-03-01T15:30:00Z') }, dns: dnsDe() }, conLlave));
    pas = cuerpoRpc('mesa_guardia_pasada')[0];
    ok(x.json && x.json.fuente === 'caida' && pas && pas.pasada.fuente === 'caida' && !('servicios' in pas.pasada), 'GS75 en la función: hayahora parada (3 h 20 min antes de la pasada) = caida, sin servicios', x.text);
    // GS76 · tiempo (B7, B10): el DNS y la fuente a la vez; los correos, solo hasta los 40 s de pasada
    FENV.GUARDIA_PRUEBAS = '0'; FENV.GUARDIA_SMTP_CLAVE = CLAVE_B;
    SMTP = await servidorSmtp();
    let falso = 1e12;
    G.reloj.ahora = () => falso;
    const conectarAntes = globalThis.Deno.connectTls;
    globalThis.Deno.connectTls = async o => { falso += 30000; tls.push(o); return conexion(SMTP.port); };   // cada correo, 30 s
    R.pasada = () => resp({ ok: true, eventos: [], para: CORREO_K, correos: ['c5', 'c6', 'c7'].map(k => ({ k, asunto: 'Correo ' + k, texto: 'x' })) });
    R.lento = 100;
    pedidos.length = 0; tls.length = 0;
    try { x = await llamar(req('POST', '/pasada', {}, conLlave)); }
    finally { G.reloj.ahora = () => Date.now(); globalThis.Deno.connectTls = conectarAntes; delete R.pasada; delete R.lento; }
    const h6 = apuntado();
    ok(x.status === 200 && tls.length === 2 && h6 && JSON.stringify(h6.enviados) === '["c5","c6"]' && !h6.fallidos.length && JSON.stringify(x.json.correos) === JSON.stringify({ enviados: 2, fallidos: 0 }),
      'GS76 pasados 40 s, los correos que quedan no se intentan (siguen pendientes, sin sumar intento)', JSON.stringify(h6) + ' · ' + tls.length);
    const tDoh = pedidos.filter(q => q.url.includes('dns-query')).map(q => q.t), tFuente = (pedidos.find(q => q.url === G.FUENTE) || {}).t;
    ok(tDoh.length === 10 && tFuente !== undefined && tFuente - Math.min(...tDoh) < 50, 'GS76 el DNS y hayahora, a la vez (con el DNS a 100 ms, la fuente se pide sin esperarlo)', `${tFuente - Math.min(...tDoh)} ms`);
    SMTP.srv.close(); SMTP = null;
  } finally {
    globalThis.fetch = fetchAntes;
    delete globalThis.Deno;
    if (SMTP) SMTP.srv.close();
    G.reloj.ahora = () => Date.now();
  }

  // GS79 · lo del SQL que no se ve desde fuera (sin red, leyendo servidor/mesa.sql): el vigía cuenta las 3 h desde lo más reciente
  // (la última pasada o cuándo se encendió), se salta el minuto si una pasada tiene la fila, y su fallo queda en el registro de
  // Postgres sin romper la pasada de los avisos
  const SQLM = readFileSync(join(RAIZ, 'servidor', 'mesa.sql'), 'utf8');
  const cuerpoDe = nombre => { const i = SQLM.indexOf('create or replace function ' + nombre + '('); return i < 0 ? '' : SQLM.slice(i, SQLM.indexOf('end $$;', i)); };
  const vig = cuerpoDe('mesa.guardia_vigilar'), ticSql = cuerpoDe('public.mesa_avisos_tic');
  ok(/from mesa\.guardia_config g where g\.id for update skip locked;/.test(vig) && /v_ult := greatest\(c\.ultima, c\.encendida_desde\);/.test(vig) && !/coalesce\(c\.ultima, c\.encendida_desde\)/.test(vig)
    && /perform mesa\.guardia_vigilar\(v_ahora\);\s*exception when others then\s*raise warning 'guardia_vigilar: %', sqlerrm;/.test(ticSql),
    'GS79 el vigía: greatest(ultima, encendida_desde), «for update skip locked», y en mesa_avisos_tic su fallo con raise warning');

  // GS28 · avisos.ts: lo de la cola puede ser urgente; lo de la lista, como siempre
  const dd = A.decidir({ ahora: '2031-03-01T15:31:00Z', auto: {}, enviados: [], aparatos: [], avisos: [
    { k: 'tar|x', t: '2031-03-01T15:30:00Z', titulo: 'De la lista', cuerpo: '', abrir: 'tareas' },
    { k: 'laliga|portal|1|empieza', t: '2031-03-01T15:30:00+00:00', tipo: 'laliga', titulo: 'Bloqueo de LaLiga: el portal', cuerpo: 'x', abrir: 'hoy', urgente: true }] });
  ok(dd.envios.length === 2 && dd.envios[0].urgente === false && dd.envios[1].urgente === true && dd.claves.join() === 'tar|x,laliga|portal|1|empieza',
    'GS28 decidir: `urgente` solo si el aviso lo trae (los de la cola del servidor); los de la lista, como siempre', JSON.stringify(dd.envios.map(x => x.urgente)));
}

// ---- 1b. Las órdenes de tools/web.mjs, sin red ---------------------------------------------------------------------------------
// Una copia de tools/ y servidor/ con su propio .env inventado (una llave creada nunca va al .env del repo) y un hijo con `fetch` falso
// que contesta como la API de gestión y la función. Fuera de lo inventado, nada.
const FREF = { real: 'prueba' + '0'.repeat(10) + 'real', pruebas: 'prueba' + '0'.repeat(11) + 'pru' };
const STUB = `
  import { writeSync } from 'node:fs';
  const reg = [], R = JSON.parse(process.env.GUARDIA_STUB || '{}');
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    if (!/^https:\\/\\/(api\\.supabase\\.com\\/v1\\/projects\\/(${FREF.real}|${FREF.pruebas})\\/|(${FREF.real}|${FREF.pruebas})\\.supabase\\.co\\/)/.test(url)) {
      reg.push({ fuera: url.slice(0, 80) }); throw new Error('fuera de lo inventado');
    }
    const h = o.headers || {};
    const e = { url, metodo: o.method || 'GET', llave: h['x-guardia-llave'] || null };
    if (o.body instanceof FormData) e.meta = JSON.parse(o.body.get('metadata'));
    else if (typeof o.body === 'string') { try { e.cuerpo = JSON.parse(o.body); } catch { e.cuerpo = o.body; } }
    reg.push(e);
    const J = (v, s = 200) => new Response(JSON.stringify(v), { status: s });
    if (/\\/database\\/query$/.test(url)) {
      const q = String(e.cuerpo && e.cuerpo.query);
      if (q.includes("to_regclass('mesa.guardia_pruebas')")) return J([{ hay: R.hay !== false, pruebas: !!R.pruebas }]);
      if (q.includes('jsonb_to_recordset')) return J([{ quitadas: 1, puestas: 2 }]);
      if (q.includes('as hay_fn')) return J([{ hay_fn: !R.sinFn }]);
      if (R.rol && q.includes('as no_lee')) return J([R.rol]);
      if (R.rol && q.includes("where rolname = 'copia_nube') as rol")) return J([{ rol: R.rol.rol }]);
      if (q.includes('en_vault')) return J([{ cron: true, en_vault: 2, encendida: true }]);
      if (q.includes("select 1 from cron.job where jobname = 'mesa-guardia'")) return J(R.tareaGuardia ? [{ x: 1 }] : []);
      if (/^select exists \\(select 1 from pg_extension where extname = 'pg_cron'\\) as cron$/.test(q.trim())) return J([{ cron: !!R.cron }]);
      if (q.includes("from cron.job where jobname = 'mesa-guardia'")) return J([{ jobname: 'mesa-guardia', schedule: '*/30 * * * *', active: true }]);
      if (/^\\s*select\\b/i.test(q) && q.includes('from mesa.caducidades')) return J(R.cads || []);
      return J([]);
    }
    if (/\\/secrets$/.test(url) && e.metodo === 'GET') return J([{ name: 'GUARDIA_SMTP_USUARIO' }, { name: 'OTRO_SECRETO' }]);
    if (/\\/functions\\/v1\\/copia-archivos$/.test(url)) return R.sinCopia ? J({ code: 'NOT_FOUND' }, 404) : R.abre ? J({ ok: true }) : J({ ok: false, error: { codigo: 'llave', http: 401 } }, 401);
    if (/\\/functions\\/v1\\/guardia\\/pasada$/.test(url)) return e.llave ? J({ ok: true, fuente: 'ok' }) : J({ ok: false, error: { codigo: 'llave', http: 401 } }, 401);
    return J({}, 201);
  };
  process.on('exit', () => writeSync(1, '\\n@@REG@@' + JSON.stringify(reg) + '\\n'));`;

function pruebaOrdenes() {
  console.log('Las órdenes de tools/web.mjs, sin red');
  if (!/async guardia\(/.test(readFileSync(join(RAIZ, 'tools', 'web.mjs'), 'utf8'))) { ok(false, 'GS30 tools/web.mjs tiene las órdenes guardia, guardia-tarea y caducidades'); return; }
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'guardia-sin-red-')));   // su ruta real: en el Mac /var es /private/var (lección M6-31)
  try {
    cpSync(join(RAIZ, 'tools'), join(dir, 'tools'), { recursive: true });
    cpSync(join(RAIZ, 'servidor'), join(dir, 'servidor'), { recursive: true });
    const ENV = join(dir, '.env');
    writeFileSync(ENV, '# .env inventado de la prueba de la guardia\n');
    chmodSync(ENV, 0o644);
    mkdirSync(join(dir, '.claude'));
    const R2 = 'cuenta-inventada.r2.cloudflarestorage.com';
    writeFileSync(join(dir, '.claude', 'guardia.json'), JSON.stringify({ r2: R2, caducidades: [{ id: 'gs-dominio', nombre: 'Dominio de pruebas', fecha: '2031-03-24' }] }));
    const leer = () => Object.fromEntries(readFileSync(ENV, 'utf8').split('\n').map(l => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map(m => [m[1], m[2]]));
    const CEN = 'centinela-buzon-' + randomBytes(16).toString('hex');
    OCULTAR.push(CEN);
    const base = { SUPABASE_REF: FREF.real, SUPABASE_PRUEBAS_REF: FREF.pruebas, SUPABASE_ACCESS_TOKEN: 'token-inventado-' + RUN, SUPABASE_REAL_TOKEN: 'token-inventado-' + RUN,
      SUPABASE_PUBLICA: 'sb_publishable_inventada', SUPABASE_PRUEBAS_PUBLICA: 'sb_publishable_inventada', SUPABASE_SECRETA: 'sb_secret_inventada', SUPABASE_PRUEBAS_SECRETA: 'sb_secret_inventada',
      SMTP_USUARIO: 'buzon@guardia-pruebas.test', SMTP_CLAVE: CEN, GUARDIA_PRUEBAS_LLAVE: '', GUARDIA_REAL_LLAVE: '' };
    const orden = (args, env = {}, stub = {}) => {
      let out = '', codigo = 0;
      try {
        out = execFileSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(STUB), join(dir, 'tools', 'web.mjs'), ...args],
          { encoding: 'utf8', env: { ...process.env, ...base, ...env, GUARDIA_STUB: JSON.stringify(stub) }, stdio: ['ignore', 'pipe', 'pipe'] });
      } catch (e) { out = String(e.stdout || '') + String(e.stderr || ''); codigo = e.status || 1; }
      const m = out.match(/@@REG@@(.*)/);
      return { out: out.replace(/\n?@@REG@@.*\n?/, '\n'), codigo, reg: m ? JSON.parse(m[1]) : null };
    };
    const secretos = o => { const s = (o.reg || []).find(e => /\/secrets$/.test(e.url) && e.metodo === 'POST'); return s && Array.isArray(s.cuerpo) ? Object.fromEntries(s.cuerpo.map(x => [x.name, x.value])) : null; };
    const despliegues = o => (o.reg || []).filter(e => /functions\/deploy/.test(e.url)).map(e => `${e.meta.name}:${e.meta.verify_jwt}`).join();
    const consultas = o => (o.reg || []).filter(e => /\/database\/query$/.test(e.url)).map(e => String(e.cuerpo.query));
    const nada = o => o.reg && o.reg.length === 0;
    const fuga = (o, e) => [e.GUARDIA_PRUEBAS_LLAVE, e.GUARDIA_REAL_LLAVE, CEN].some(x => x && o.out.includes(x));

    let o = orden(['guardia', 'real']);
    ok(o.codigo === 0 && /haria/.test(o.out) && nada(o) && !Object.keys(leer()).length, 'GS30 guardia real sin --si: dice lo que haría, sin pedir nada ni crear la llave', o.out);
    o = orden(['guardia', 'pruebas']);
    let e = leer();
    OCULTAR.push(e.GUARDIA_PRUEBAS_LLAVE);
    let s = secretos(o);
    ok(o.codigo === 0 && /^[A-Za-z0-9_-]{32,128}$/.test(e.GUARDIA_PRUEBAS_LLAVE || '') && Object.keys(e).length === 1 && (statSync(ENV).mode & 0o777) === 0o600,
      'GS31 guardia pruebas: crea GUARDIA_PRUEBAS_LLAVE en .env, una vez y con permisos 600', o.out);
    ok(s && s.GUARDIA_LLAVE === e.GUARDIA_PRUEBAS_LLAVE && s.GUARDIA_PRUEBAS === '1' && JSON.stringify(JSON.parse(s.GUARDIA_NOMBRES)) === JSON.stringify(HOSTS)
      && !('GUARDIA_SMTP_USUARIO' in s) && !('GUARDIA_SMTP_CLAVE' in s), 'GS31 sus secretos: la llave, los cinco hosts inventados y GUARDIA_PRUEBAS=1; nunca el buzón', JSON.stringify(Object.keys(s || {})));
    const borrado = (o.reg || []).find(x => /\/secrets$/.test(x.url) && x.metodo === 'DELETE');
    ok(borrado && JSON.stringify(borrado.cuerpo) === '["GUARDIA_SMTP_USUARIO"]', 'GS31 y si pruebas tenía el buzón de antes, lo quita (solo eso)', JSON.stringify(borrado && borrado.cuerpo));
    ok(consultas(o).some(q => q.includes('create table if not exists mesa.guardia_pruebas')) && despliegues(o) === 'guardia:false' && /"sin_llave": "rechazada \(401\)"/.test(o.out) && !fuga(o, e),
      'GS31 aplica guardia-pruebas.sql, despliega la función sin JWT, sin llave contesta 401 y no enseña ningún secreto', o.out);
    const antes = readFileSync(ENV, 'utf8');
    o = orden(['guardia', 'pruebas']);
    ok(o.codigo === 0 && readFileSync(ENV, 'utf8') === antes && secretos(o).GUARDIA_LLAVE === e.GUARDIA_PRUEBAS_LLAVE, 'GS31 otra vez: la misma llave de .env, sin tocarlo');
    o = orden(['guardia', 'real', '--si'], {}, { pruebas: true });
    ok(o.codigo !== 0 && /guardia_pruebas/.test(o.out) && !secretos(o) && !despliegues(o) && !leer().GUARDIA_REAL_LLAVE, 'GS32 guardia real --si, si el real tiene mesa.guardia_pruebas: no sigue', o.out);
    o = orden(['guardia', 'real', '--si']);
    e = leer();
    OCULTAR.push(e.GUARDIA_REAL_LLAVE);
    s = secretos(o);
    const nom = s && JSON.parse(s.GUARDIA_NOMBRES || '{}');
    ok(o.codigo === 0 && e.GUARDIA_REAL_LLAVE && e.GUARDIA_REAL_LLAVE !== e.GUARDIA_PRUEBAS_LLAVE && s.GUARDIA_LLAVE === e.GUARDIA_REAL_LLAVE && s.GUARDIA_PRUEBAS === '0'
      && s.GUARDIA_SMTP_USUARIO === 'buzon@guardia-pruebas.test' && s.GUARDIA_SMTP_CLAVE === CEN && nom.r2 === R2 && nom.nube === `${FREF.real}.supabase.co`,
      'GS32 guardia real --si: su propia llave, el buzón de SMTP_*, el R2 del archivo privado y su nube', JSON.stringify(Object.keys(s || {})));
    ok(despliegues(o) === 'guardia:false' && !consultas(o).some(q => q.includes('mesa.guardia_pruebas (')) && !fuga(o, e), 'GS32 en el real, sin guardia-pruebas.sql ni enseñar la llave o la clave del buzón', o.out);
    o = orden(['guardia-tarea', 'pruebas', 'si']);
    let q = consultas(o).find(x => x.includes('cron.schedule')) || '';
    ok(o.codigo === 0 && q.includes(`v_acc text := 'si'`) && q.includes(`v_url text := 'https://${FREF.pruebas}.supabase.co/functions/v1/guardia/pasada'`)
      && q.includes(`v_llave text := '${e.GUARDIA_PRUEBAS_LLAVE}'`) && !/'__GUARDIA_[A-Z]+__'/.test(q) && q.includes("'*/30 * * * *'"),
      'GS33 guardia-tarea pruebas si: la dirección de la pasada y GUARDIA_PRUEBAS_LLAVE en el SQL que va a Vault, cada 30 min', o.out);
    ok(!q.includes('sb_secret_') && !q.includes(e.GUARDIA_REAL_LLAVE) && !fuga(o, e), 'GS33 nunca la clave secreta del proyecto ni la otra llave, y no la enseña');
    o = orden(['guardia-tarea', 'pruebas', 'no']);
    q = consultas(o).find(x => x.includes('cron.unschedule')) || '';
    ok(o.codigo === 0 && q.includes(`v_acc text := 'no'`) && q.includes(`v_llave text := ''`) && !q.includes('drop extension'), 'GS33 guardia-tarea pruebas no: la quita (sin la llave ni tocar extensiones)', o.out);
    o = orden(['guardia-tarea', 'real', 'si']);
    ok(o.codigo === 0 && /haria/.test(o.out) && nada(o), 'GS33 guardia-tarea real sin --si: dice lo que haría, sin pedir nada', o.out);
    const arch = join(dir, 'cad.json');
    writeFileSync(arch, JSON.stringify({ caducidades: [{ id: 'gs-dominio', nombre: 'Dominio de pruebas', fecha: '2031-03-24', que: 'Renovarlo.' }, { id: 'gs-copia', nombre: 'Copia de pruebas', fecha: '2031-01-01', cada: 'mes' }] }));
    o = orden(['caducidades', 'pruebas', `--archivo=${arch}`]);
    q = consultas(o).find(x => x.includes('jsonb_to_recordset')) || '';
    ok(o.codigo === 0 && q.includes('"gs-dominio"') && q.includes('"gs-copia"') && q.includes('"cada":"mes"'), 'GS34 caducidades pruebas --archivo: la tabla igual a la lista', o.out);
    for (const [txt, l] of [['«cada: mes» sin fecha', [{ id: 'gs-copia', nombre: 'Copia', fecha: null, cada: 'mes' }]], ['un id con mayúsculas', [{ id: 'GS-X', nombre: 'X', fecha: null }]],
      ['una fecha que no existe', [{ id: 'gs-x', nombre: 'X', fecha: '2031-02-30' }]], ['un nombre con salto de línea', [{ id: 'gs-x', nombre: 'X\nY', fecha: null }]]]) {
      writeFileSync(arch, JSON.stringify({ caducidades: l }));
      o = orden(['caducidades', 'pruebas', `--archivo=${arch}`]);
      ok(o.codigo !== 0 && !consultas(o).some(x => x.includes('jsonb_to_recordset')), `GS34 ${txt}: no entra (como el esquema)`, o.out);
    }
    writeFileSync(arch, JSON.stringify({ caducidades: [{ id: 'gs-dominio', nombre: 'Dominio de pruebas', fecha: '2031-03-24' }] }));
    // sin --si solo lee (un select a mesa.caducidades, para decir qué quitaría): ninguna escritura ni otra llamada
    const soloLee = o => o.reg && o.reg.length > 0 && o.reg.every(e => /\/database\/query$/.test(e.url) && /^\s*select\b/i.test(String(e.cuerpo && e.cuerpo.query))
      && String(e.cuerpo.query).includes('from mesa.caducidades') && !/\b(insert|update|delete|truncate|drop|alter)\b/i.test(String(e.cuerpo.query)));
    o = orden(['caducidades', 'real', `--archivo=${arch}`]);
    ok(o.codigo === 0 && /haria/.test(o.out) && soloLee(o) && /no quita ninguna/.test(o.out), 'GS34 caducidades real sin --si: dice lo que haría y que no quita ninguna, solo leyendo', o.out);
    o = orden(['caducidades', 'real', `--archivo=${arch}`], {}, { cads: [{ id: 'gs-dominio', nombre: 'Dominio de pruebas', fecha: '2031-03-24', que: null, cada: null }, { id: 'gs-viejo', nombre: 'Viejo', fecha: null, que: null, cada: null }] });
    ok(o.codigo === 0 && soloLee(o) && /quitar las que no están en el archivo: gs-viejo/.test(o.out), 'GS34 y, si el servidor tiene otras, cuáles quitaría', o.out);

    // GS80 · guardia quitar: se niega con la tarea puesta; en pruebas borra la función y solo sus secretos GUARDIA_*; en el real, sin --si, solo lee
    const borrados = o => (o.reg || []).filter(x => x.metodo === 'DELETE');
    o = orden(['guardia', 'pruebas', 'quitar'], {}, { cron: true, tareaGuardia: true });
    ok(o.codigo !== 0 && /mesa-guardia sigue puesta/.test(o.out) && !borrados(o).length, 'GS80 guardia quitar con la tarea mesa-guardia puesta: no borra nada y dice qué hacer antes', o.out);
    o = orden(['guardia', 'pruebas', 'quitar']);
    const bf = borrados(o).find(x => /\/functions\/guardia$/.test(x.url)), bs = borrados(o).find(x => /\/secrets$/.test(x.url));
    ok(o.codigo === 0 && bf && bs && JSON.stringify(bs.cuerpo) === '["GUARDIA_SMTP_USUARIO"]' && borrados(o).length === 2 && /"funcion": "borrada"/.test(o.out),
      'GS80 guardia pruebas quitar: borra la función guardia y sus secretos GUARDIA_* (no los de otros)', o.out);
    o = orden(['guardia', 'real', 'quitar'], {}, { cron: true });
    ok(o.codigo === 0 && /haria/.test(o.out) && !borrados(o).length && (o.reg || []).every(x => /\/database\/query$/.test(x.url) && /^\s*select\b/i.test(String(x.cuerpo && x.cuerpo.query))),
      'GS80 guardia real quitar sin --si: dice lo que haría, solo leyendo', o.out);

    // GS81 · avisos-tarea no con la guardia puesta: lo dice («ojo»); el SQL no apaga las extensiones mientras quede una tarea
    o = orden(['avisos-tarea', 'pruebas', 'no'], {}, { tareaGuardia: true });
    q = consultas(o).find(x => x.includes('cron.unschedule')) || '';
    ok(o.codigo === 0 && /"ojo": "la guardia sigue puesta/.test(o.out) && /v_tareas := exists \(select 1 from cron\.job\)/.test(q) && /if coalesce\(v_net, false\) and not v_tareas then/.test(q),
      'GS81 avisos-tarea no con mesa-guardia puesta: «ojo», y su SQL no apaga pg_net ni pg_cron mientras quede una tarea', o.out);
    o = orden(['avisos-tarea', 'pruebas', 'no']);
    ok(o.codigo === 0 && !/"ojo"/.test(o.out), 'GS81 sin la guardia, sin «ojo»', o.out);
    // GS96 · copia-rol (D-1014): su contraseña, una vez en .env; a la base, solo su huella
    o = orden(['copia-rol', 'real']);
    ok(o.codigo === 0 && /haria/.test(o.out) && nada(o) && !leer().COPIA_BASE_REAL_CLAVE, 'GS96 copia-rol real sin --si: dice lo que haría, sin pedir nada ni crear la contraseña', o.out);
    o = orden(['copia-rol', 'pruebas'], {}, { rol: { rol: { entra: true, sin_filas: true, manda: false }, no_lee: [], escribe: [], crea: [], llama: [], es_de: [], apunta: true } });
    const kr = leer().COPIA_BASE_PRUEBAS_CLAVE || '';
    OCULTAR.push(kr);
    q = consultas(o).find(x => x.includes('with login')) || '';
    ok(o.codigo === 0 && /^[A-Za-z0-9_-]{43}$/.test(kr) && /password 'SCRAM-SHA-256\$4096:[A-Za-z0-9+/=]{24}\$[A-Za-z0-9+/=]{44}:[A-Za-z0-9+/=]{44}'/.test(q) && !(o.reg || []).some(x => JSON.stringify(x).includes(kr)) && !o.out.includes(kr),
      'GS96 copia-rol pruebas: la contraseña se crea en .env, y ni sale a la base (va su huella) ni se enseña', o.out);
    o = orden(['copia-rol', 'pruebas'], {}, { rol: { rol: { entra: true, sin_filas: true, manda: false }, no_lee: [], escribe: [], de_supabase: ['net.http_request_queue'], crea: [], llama: [], es_de: [], apunta: true } });
    ok(o.codigo === 0 && /"de_mas": "nada"/.test(o.out) && /net\.http_request_queue/.test(o.out) && !consultas(o).some(x => /nologin/.test(x)), 'GS96 lo que Supabase abre a cualquiera no frena, pero lo dice (D-1019)', o.out);
    o = orden(['copia-rol', 'pruebas'], {}, { rol: { rol: { entra: true, sin_filas: true, manda: false }, no_lee: [], escribe: ['mesa.registros'], de_supabase: ['net.http_request_queue'], crea: [], llama: [], es_de: [], apunta: true } });
    ok(o.codigo === 1 && /escribe en mesa\.registros/.test(o.out) && consultas(o).some(x => x === 'alter role copia_nube nologin') && leer().COPIA_BASE_PRUEBAS_CLAVE === kr, 'GS96 si puede escribir, falla y lo deja sin entrar; la contraseña es la misma', o.out);
    // GS97 · el usuario de la copia apunta también los archivos (D-1084)
    ok(consultas(o).some(x => /grant execute on function mesa\.copia_apuntar\(text, timestamptz, jsonb\), mesa\.copia_espejo\(jsonb\) to copia_nube;/.test(x)) && consultas(o).some(x => /p\.oid not in \('mesa\.copia_apuntar\(text, timestamptz, jsonb\)'::regprocedure, 'mesa\.copia_espejo\(jsonb\)'::regprocedure\)/.test(x)), 'GS97 copia-rol le da esas dos funciones, y mira que no pueda llamar a ninguna más');
    o = orden(['copia-rol', 'pruebas'], {}, { sinFn: true });
    ok(o.codigo === 1 && /falta el esquema 17/.test(o.out) && !consultas(o).some(x => /grant|create role/.test(x)), 'GS97 sin el esquema 17, lo dice y no toca nada', o.out);
    // GS98 · copia-archivos (D-1083): su llave, una vez en .env; la función, sin JWT y solo si rechaza a quien no la lleva
    o = orden(['copia-archivos', 'real']);
    ok(o.codigo === 0 && /haria/.test(o.out) && nada(o) && !leer().COPIA_ARCHIVOS_REAL_LLAVE, 'GS98 copia-archivos real sin --si: dice lo que haría, sin pedir nada ni crear la llave', o.out);
    o = orden(['copia-archivos', 'pruebas']);
    const ka = leer().COPIA_ARCHIVOS_PRUEBAS_LLAVE || ''; OCULTAR.push(ka);
    const puestos = (o.reg || []).filter(x => /\/secrets$/.test(x.url)), sube = (o.reg || []).filter(x => /functions\/deploy/.test(x.url));
    ok(o.codigo === 0 && /^[A-Za-z0-9_-]{43}$/.test(ka) && puestos.length === 1 && JSON.stringify(puestos[0].cuerpo) === JSON.stringify([{ name: 'COPIA_ARCHIVOS_LLAVE', value: ka }]) && sube.length === 1 && sube[0].meta.name === 'copia-archivos' && sube[0].meta.verify_jwt === false && !o.out.includes(ka) && /rechazada \(401\)/.test(o.out),
      'GS98 copia-archivos pruebas: crea la llave en .env, la pone de secreto, despliega y comprueba que sin ella no abre; no la enseña', o.out);
    o = orden(['copia-archivos', 'pruebas']); ok(o.codigo === 0 && leer().COPIA_ARCHIVOS_PRUEBAS_LLAVE === ka && /sin cambios/.test(o.out), 'GS98 otra vez: la misma llave', o.out);
    o = orden(['copia-archivos', 'pruebas', 'ver']); ok(o.codigo === 0 && /"funcion": "está"/.test(o.out) && (o.reg || []).length === 1 && !o.out.includes(ka), 'GS98 ver: está y rechaza; no cambia nada', o.out);
    o = orden(['copia-archivos', 'real', 'quitar']); ok(o.codigo === 0 && /haria/.test(o.out) && nada(o), 'GS98 quitar en el real sin --si: solo lo dice', o.out);
    o = orden(['copia-archivos', 'pruebas', 'quitar']);
    ok(o.codigo === 0 && borrados(o).map(x => x.url.split('/').slice(-1)[0]).join() === 'copia-archivos,secrets' && JSON.stringify(borrados(o)[1].cuerpo) === '["COPIA_ARCHIVOS_LLAVE"]' && leer().COPIA_ARCHIVOS_PRUEBAS_LLAVE === ka, 'GS98 quitar: la función y su secreto, nada más; la llave se queda en .env', o.out);
    o = orden(['copia-archivos', 'real', '--otra']); ok(o.codigo === 1 && nada(o), 'GS98 una opción que no conoce: no hace nada', o.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (SIN_RED) {
  try { await pruebaFuncion(); } catch (e) { fallos++; console.error(ver(e.stack || e)); }
  try { pruebaOrdenes(); } catch (e) { fallos++; console.error(ver(e.stack || e)); }
  console.log(fallos ? `\n${fallos} FALLO(S) de ${n}` : `\nTodo en orden: ${n} de ${n}`);
  process.exit(fallos ? 1 : 0);
}

// ---- 2. Contra el proyecto de pruebas ------------------------------------------------------------------------------------------
const P = proyecto('pruebas');
if (!P.publica || !P.secreta) { console.error('faltan las claves pública y secreta del proyecto de pruebas en .env'); process.exit(1); }
if (clave('SUPABASE_REF') === P.ref) { console.error('el proyecto de pruebas es el real: esta prueba no corre ahí'); process.exit(1); }
const S = P.secreta;
const WEB = fileURLToPath(new URL('../tools/web.mjs', import.meta.url));
const FN = `${P.url}/functions/v1/guardia/pasada`;
const TABLAS = ['guardia_config', 'guardia_bloqueos', 'guardia_pasadas', 'guardia_hechos', 'guardia_correos', 'caducidades', 'avisos_cola', 'copias'];
const TIPOS = ['laliga', 'laliga_fin', 'guardia_ciega', 'guardia_vuelve', 'guardia_parada', 'guardia_correo'];
const PREFIJOS = /^(laliga|ciega|vuelve|parada|caduca|copia|semana|correo|sin_copia)\|/;
const CLAVE_U = 'Gs-' + randomBytes(16).toString('hex');
const TAG = '$gs' + RUN + '$';
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];

// La API de gestión limita las consultas seguidas (429 «ThrottlerException»): se espera y se repite, como mucho 6 veces (10, 20 … 60 s).
// Visto el 01/12/2026: sin esto la prueba se cortaba a media pasada y no podía dejar pruebas como estaba.
async function sql(q) {
  let r;
  for (let i = 0; i < 7; i++) {
    r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: q } });
    if (r.status !== 429 || i === 6) break;
    await espera(10000 * (i + 1));
  }
  if (!r.ok) throw new Fallo(`SQL de la prueba (${r.status}) en «${String(q).replace(/\s+/g, ' ').slice(0, 90)}…»: ${r.text}`);
  return r.json || [];
}
function web(args, env = {}) {   // una orden de tools/web.mjs contra pruebas; su salida no se imprime sin tapar
  try { return { ok: true, out: execFileSync(process.execPath, [WEB, args[0], 'pruebas', ...args.slice(1)], { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }) }; }
  catch (e) { return { ok: false, out: tapar(String(e.stdout || '') + String(e.stderr || e.message)) }; }
}
const servicio = (fn, args) => rest(P, 'rpc/' + fn, { method: 'POST', apikey: S, body: args });
const lit = v => TAG + JSON.stringify(v) + TAG;   // un JSON dentro del SQL, entre dólares con una etiqueta de esta pasada
const txt = v => TAG + String(v) + TAG;            // un texto, igual

// La función, con su llave y lo que fija la pasada.
let LLAVE = '';
async function llamar(cuerpo, h = {}) {
  let r;
  try { r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(60000) }); }
  catch (e) { return { status: 0, text: 'sin conexión: ' + e.message, json: null }; }
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* no es JSON */ }
  return { status: r.status, text, json };
}
// Los datos de hayahora, con su `lastUpdate` de un minuto antes de la pasada (si no, se darían por parados: «caida»).
const pasar = (ahora, d = datos(), dns = dnsDe()) => llamar({ ...(ahora ? { ahora } : {}), datos: d && typeof d === 'object' ? aLas(d, ahora || new Date().toISOString()) : d, dns }, { 'x-guardia-llave': LLAVE });

// Lo que hay (para comparar antes y después de cada pasada) y lo último de cada cosa.
let ACT0 = 0;
async function cuenta() {
  return (await sql(`select
    (select count(*) from mesa.actividad a where a.id > ${ACT0} and a.usuario is null and a.tipo in (${TIPOS.map(t => `'${t}'`).join(', ')}))::int as act,
    (select count(*) from mesa.avisos_cola)::int as cola, (select count(*) from mesa.guardia_correos)::int as correos,
    (select count(*) from mesa.guardia_hechos)::int as hechos, (select count(*) from mesa.guardia_bloqueos where hasta is null)::int as abiertos,
    (select count(*) from mesa.guardia_correos where enviado is null)::int as sin_enviar`))[0];
}
const dif = (a, b) => JSON.stringify(Object.fromEntries(Object.keys(b).map(k => [k, b[k] - a[k]])));
const cambio = (o = {}) => JSON.stringify({ act: 0, cola: 0, correos: 0, hechos: 0, abiertos: 0, sin_enviar: 0, ...o });
const ultimaAct = async () => (await sql(`select tipo, detalle from mesa.actividad a where a.id > ${ACT0} and a.usuario is null and a.tipo in (${TIPOS.map(t => `'${t}'`).join(', ')}) order by a.id desc limit 1`))[0];
const colaUlt = async () => (await sql(`select k, tipo, titulo, cuerpo, urgente from mesa.avisos_cola order by t desc, k desc limit 1`))[0];
const correoDe = async k => (await sql(`select k, asunto, texto, enviado is not null as enviado, error from mesa.guardia_correos where k = ${txt(k)}`))[0];
const PIE = '\n\n— La guardia de la Mesa, que mira cada 30 minutos.';

// La hora de Madrid como la escribe la base: «las 16:00» el mismo día; si no, «el 29 nov a las 16:00».
const madrid = t => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  .formatToParts(new Date(t)).map(x => [x.type, x.value]));
const cuando = (t, ahora) => { const a = madrid(t), b = madrid(ahora); return (a.year + a.month + a.day === b.year + b.month + b.day) ? `las ${a.hour}:${a.minute}` : `el ${+a.day} ${MESES[+a.month - 1]} a las ${a.hour}:${a.minute}`; };

// Lo de antes y la limpieza.
let FOTO = null, LISTA = undefined, ENV0 = null, UK = null, RENOMBRADA = null, TAREA_PUESTA = false, SOLTAR = false;
let AVISOS_TAREA = false, EXT_PUESTAS = false, ANTES_F = null;
// El usuario de la copia (GS95): si aún no está en pruebas, la prueba lo crea con una contraseña de usar y tirar que solo vive aquí
// (nunca escribe en .env) y al acabar lo quita; si ya está, usa la de .env y lo deja.
let ROL_MIO = false;
const CLAVE_ROL = SIN_RED ? '' : clave('COPIA_BASE_PRUEBAS_CLAVE') || randomBytes(32).toString('base64url');
OCULTAR.push(CLAVE_ROL);
const copiaRol = (...op) => web(['copia-rol', ...op], { COPIA_BASE_PRUEBAS_CLAVE: CLAVE_ROL });
// Las funciones y los secretos que la prueba puede poner (`guardia pruebas`, y para GS86 `avisos pruebas`): al acabar, los que no
// estaban se quitan (solo nombres; nunca un valor).
const SLUGS = ['guardia', 'avisos', 'push-falso'];
const SECRETOS_F = ['GUARDIA_LLAVE', 'GUARDIA_NOMBRES', 'GUARDIA_PRUEBAS', 'AVISOS_VAPID_PUBLICA', 'AVISOS_VAPID_PRIVADA', 'AVISOS_ZERNIO_SECRETO', 'AVISOS_TIC', 'AVISOS_BASE', 'AVISOS_PRUEBAS'];
async function nombres() {
  const f = await gestion(`projects/${P.ref}/functions`), s = await gestion(`projects/${P.ref}/secrets`);
  if (!f.ok || !Array.isArray(f.json) || !s.ok || !Array.isArray(s.json)) throw new Fallo(`no se pudo leer funciones y secretos de pruebas (${f.status}, ${s.status})`);
  return { funciones: f.json.map(x => x.slug).filter(x => SLUGS.includes(x)).sort(), secretos: s.json.map(x => x.name).filter(x => SECRETOS_F.includes(x)).sort() };
}
async function quitarLoNuevo() {
  if (!ANTES_F) return;
  const ahora = await nombres();
  const sobra = SECRETOS_F.filter(x => !ANTES_F.secretos.includes(x) && ahora.secretos.includes(x));
  if (sobra.length) { const r = await gestion(`projects/${P.ref}/secrets`, { method: 'DELETE', body: sobra }); if (!r.ok) throw new Fallo(`no se pudieron quitar los secretos (${r.status})`); }
  for (const slug of SLUGS.filter(x => !ANTES_F.funciones.includes(x) && ahora.funciones.includes(x))) {
    const r = await gestion(`projects/${P.ref}/functions/${slug}`, { method: 'DELETE' });
    if (!r.ok && r.status !== 404) throw new Fallo(`no se pudo quitar la función ${slug} (${r.status})`);
  }
}
async function vaciar() {
  await sql(TABLAS.map(t => `delete from mesa.${t};`).join('\n') + `\ninsert into mesa.guardia_config (id) values (true) on conflict (id) do nothing;`);
}
async function restaurar() {
  if (!FOTO) return;
  const ins = t => {
    const identidad = t === 'guardia_bloqueos' || t === 'guardia_pasadas';
    return `insert into mesa.${t} ${identidad ? 'overriding system value ' : ''}select * from jsonb_populate_recordset(null::mesa.${t}, ${lit(FOTO[t])}::jsonb);`;
  };
  await sql(TABLAS.map(t => `delete from mesa.${t};`).join('\n') + '\n' + TABLAS.map(ins).join('\n'));
}
let cerrando = null;
const cerrar = () => cerrando || (cerrando = (async () => {
  if (SOLTAR) await servicio('mesa_avisos_hecho', { hecho: { soltar: true } }).catch(() => {});
  if (RENOMBRADA) { try { await sql(`alter table if exists mesa.${RENOMBRADA}_gs${RUN} rename to ${RENOMBRADA}`); RENOMBRADA = null; } catch (e) { fallos++; console.error('devolver el nombre de una tabla: ' + ver(e.message)); } }
  if (AVISOS_TAREA) { const w = web(['avisos-tarea', 'no']); if (!w.ok) { fallos++; console.error('quitar la tarea de los avisos: ' + ver(w.out)); } }
  if (TAREA_PUESTA) { const w = web(['guardia-tarea', 'no']); if (!w.ok) { fallos++; console.error('quitar la tarea: ' + ver(w.out)); } }
  if (EXT_PUESTAS) { const w = web(['avisos-tarea', 'no']); if (!w.ok) { fallos++; console.error('apagar pg_cron y pg_net: ' + ver(w.out)); } }   // sin tareas, apaga lo que encendió «si»
  if (ROL_MIO) { const w = copiaRol('quitar'); if (!w.ok || !/"copia_nube": "no existe"/.test(w.out)) { fallos++; console.error('quitar el usuario de la copia: ' + ver(w.out)); } }
  try { await quitarLoNuevo(); } catch (e) { fallos++; console.error('funciones y secretos: ' + ver(e.message)); }
  try { await restaurar(); } catch (e) { fallos++; console.error('restaurar las tablas de la guardia: ' + ver(e.message)); }
  try {
    if (LISTA !== undefined) {
      if (LISTA) await sql(`insert into mesa.avisos_lista (id, valor, huella, puesta, dispositivo)
          select true, s.valor, s.huella, s.puesta, s.dispositivo from jsonb_populate_record(null::mesa.avisos_lista, ${lit(LISTA)}::jsonb) s
          on conflict (id) do update set valor = excluded.valor, huella = excluded.huella, puesta = excluded.puesta, dispositivo = excluded.dispositivo`);
      else await sql(`delete from mesa.avisos_lista where id`);
    }
    if (ENV0) {
      const quitar = (await sql(`select k from mesa.avisos_enviados`)).map(x => x.k).filter(k => PREFIJOS.test(k) && !ENV0.includes(k));
      if (quitar.length) await sql(`delete from mesa.avisos_enviados where k in (select jsonb_array_elements_text(${lit(quitar)}::jsonb))`);
    }
    if (ACT0) await sql(`select set_config('mesa.poda', '1', true); delete from mesa.actividad a where a.id > ${ACT0} and a.usuario is null and a.tipo in (${TIPOS.map(t => `'${t}'`).join(', ')});`);
  } catch (e) { fallos++; console.error('la lista, los enviados y la actividad: ' + ver(e.message)); }
  try {
    const u = UK || await usuarioPorCorreo(P, CORREO_K).catch(() => null);
    if (u) {
      await rest(P, `duenos?user_id=eq.${u.id}`, { method: 'DELETE', apikey: S });
      await pedir(`${P.url}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: cab(S) });
    }
  } catch (e) { fallos++; console.error('el usuario inventado: ' + ver(e.message)); }
  if (FOTO) {
    try {
      const d = (await sql(`select ${TABLAS.map(t => `(select count(*) from mesa.${t})::int as ${t}`).join(', ')}`))[0];
      ok(TABLAS.every(t => d[t] === FOTO[t].length), 'al terminar, las tablas de la guardia como estaban', JSON.stringify(d));
    } catch (e) { fallos++; console.error(ver(e.message)); }
  }
})());
process.on('SIGINT', () => { console.log('\nCortado: limpiando el proyecto de pruebas…'); fallos++; cerrar().finally(() => process.exit(130)); });

async function tic() {   // la pasada de los avisos (la RPC, sin la función: no manda nada) y soltarla
  for (let i = 0; i < 20; i++) {
    const r = await servicio('mesa_avisos_tic', { ahora: null });
    if (r.json && r.json.ocupado) { await espera(3000); continue; }
    SOLTAR = true;
    await servicio('mesa_avisos_hecho', { hecho: { soltar: true } });
    SOLTAR = false;
    return r;
  }
  return { ok: false, text: 'ocupada siempre', json: null };
}
async function lista(auto) {
  const valor = { v: 1, hecha: new Date().toISOString(), tz: 'Europe/Madrid', auto: { fallo: false, cliente: false, reel: false, resumen: false, laliga: false, caduca: false, ...auto }, avisos: [], pubs: [] };
  await sql(`insert into mesa.avisos_lista (id, valor, huella, puesta, dispositivo) values (true, ${lit(valor)}::jsonb, '${createHash('sha256').update(RUN + Math.random()).digest('hex')}', now(), null)
    on conflict (id) do update set valor = excluded.valor, huella = excluded.huella, puesta = excluded.puesta, dispositivo = excluded.dispositivo`);
}

async function main() {
  console.log(`La guardia de LaLiga y las caducidades · proyecto de pruebas ${P.ref}`);
  let w = web(['mesa']);
  ok(w.ok && /"ahora": ([89]|[1-9]\d)\b/.test(w.out), 'GS40 tools/web.mjs mesa pruebas aplica mesa.sql con el esquema 8 o posterior (9: el editor del otro aparato, D-567)', w.out);
  if (!w.ok) throw new Fallo('sin mesa.sql no hay nada que probar');
  ANTES_F = await nombres();
  const pre = (await sql(`select exists (select 1 from pg_extension where extname = 'pg_cron') as cron, exists (select 1 from pg_extension where extname = 'pg_net') as net,
    (select count(*) from public.duenos)::int as duenos`))[0];
  if (pre.cron && (await sql(`select 1 from cron.job where jobname in ('mesa-guardia', 'mesa-avisos') and active`)).length) {
    console.error('en pruebas hay una tarea de la guardia o de los avisos puesta: sus pasadas cambiarían lo que se prueba; quítala antes (guardia-tarea / avisos-tarea pruebas no)');
    process.exit(1);
  }
  w = web(['guardia']);
  ok(w.ok && /guardia desplegada/.test(w.out) && /"sin_llave": "rechazada \(401\)"/.test(w.out), 'GS40 tools/web.mjs guardia pruebas despliega la función; sin llave, 401', w.out);
  if (!w.ok) throw new Fallo('sin la función no hay nada que probar');
  releerEnv();
  LLAVE = clave('GUARDIA_PRUEBAS_LLAVE');
  OCULTAR.push(LLAVE);
  ok(/^[A-Za-z0-9_-]{32,128}$/.test(LLAVE) && !w.out.includes(LLAVE), 'GS40 la llave queda en .env (GUARDIA_PRUEBAS_LLAVE), sin enseñarla');
  ok((await sql(`select to_regclass('mesa.guardia_pruebas') is not null as m`))[0].m, 'GS40 y la marca de pruebas (mesa.guardia_pruebas)');

  // Lo de antes: las tablas, la lista y los enviados; desde aquí se trabaja con ellas vacías.
  FOTO = (await sql(`select ${TABLAS.map(t => `(select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from mesa.${t} x) as ${t}`).join(', ')}`))[0];
  const lt = (await sql(`select to_jsonb(l) as l from mesa.avisos_lista l where l.id`))[0];
  LISTA = lt ? lt.l : null;
  ENV0 = (await sql(`select k from mesa.avisos_enviados`)).map(x => x.k).filter(k => PREFIJOS.test(k));
  ACT0 = +(await sql(`select coalesce(max(id), 0) as m from mesa.actividad`))[0].m;
  await vaciar();

  console.log('Permisos');
  const per = (await sql(`select
    bool_or(has_function_privilege(r, p.oid, 'execute')) filter (where n.nspname = 'mesa' and p.proname like 'guardia_%') as helpers,
    bool_or(has_function_privilege(r, p.oid, 'execute')) filter (where n.nspname = 'public' and p.proname like 'mesa_guardia_%' and r <> 'service_role') as publicas,
    bool_and(has_function_privilege(r, p.oid, 'execute')) filter (where n.nspname = 'public' and p.proname like 'mesa_guardia_%' and r = 'service_role') as servicio
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace, unnest(array['anon', 'authenticated', 'service_role']) r
    where (n.nspname = 'mesa' and p.proname like 'guardia_%') or (n.nspname = 'public' and p.proname like 'mesa_guardia_%')`))[0];
  const tab = (await sql(`select bool_or(has_table_privilege(r, c.oid, 'select') or has_table_privilege(r, c.oid, 'insert')) as alguno, bool_and(c.relrowsecurity) as rls
    from pg_class c join pg_namespace n on n.oid = c.relnamespace, unnest(array['anon', 'authenticated', 'service_role']) r
    where n.nspname = 'mesa' and c.relname in (${TABLAS.map(t => `'${t}'`).join(', ')})`))[0];
  ok(per.helpers === false && per.publicas === false && per.servicio === true, 'GS41 mesa.guardia_*, para nadie; mesa_guardia_pasada y _correos_hecho, solo service_role (lección 258)', JSON.stringify(per));
  ok(tab.alguno === false && tab.rls === true, 'GS41 sus tablas, sin permisos para nadie y con RLS', JSON.stringify(tab));
  const nada = await cuenta();
  const anon = await rest(P, 'rpc/mesa_guardia_pasada', { method: 'POST', body: { pasada: { fuente: 'caida' } } });
  const anon2 = await rest(P, 'rpc/mesa_guardia_correos_hecho', { method: 'POST', body: { hecho: {} } });
  let tk = null;
  if (pre.duenos === 0) {
    const r0 = await servicio('mesa_guardia_pasada', { pasada: { fuente: 'ok', servicios: {} } });
    ok(r0.ok && r0.json.ok && r0.json.para === null, 'GS42 sin dueño en pruebas, `para` es null (la función no manda)', r0.text);
  }
  UK = await usuarioPorCorreo(P, CORREO_K);   // de una pasada anterior que no limpió: su clave, la de esta
  if (UK) await pedir(`${P.url}/auth/v1/admin/users/${UK.id}`, { method: 'PUT', headers: { ...cab(S), 'Content-Type': 'application/json' }, body: { password: CLAVE_U } });
  else {
    const cu = await pedir(`${P.url}/auth/v1/admin/users`, { method: 'POST', headers: { ...cab(S), 'Content-Type': 'application/json' }, body: { email: CORREO_K, password: CLAVE_U, email_confirm: true } });
    UK = cu.ok ? cu.json : null;
  }
  if (UK) {
    await rest(P, 'duenos?on_conflict=user_id', { method: 'POST', apikey: S, body: { user_id: UK.id }, prefer: 'resolution=ignore-duplicates' });
    const en = await pedir(`${P.url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { ...cab(P.publica), 'Content-Type': 'application/json' }, body: { email: CORREO_K, password: CLAVE_U }, dejar: ['access_token'] });
    tk = en.ok ? en.json.access_token : null;
  }
  const aut = tk ? await rest(P, 'rpc/mesa_guardia_pasada', { method: 'POST', token: tk, body: { pasada: { fuente: 'caida' } } }) : null;
  ok(!anon.ok && !anon2.ok && aut && !aut.ok && !(aut.json && aut.json.ok) && (await sql(`select fallos from mesa.guardia_config where id`))[0].fallos === 0 && dif(await cuenta(), nada) === cambio(),
    'GS41 ni anon ni una sesión (la de Kevin inventado) llaman a mesa_guardia_*', `${anon.status} ${anon2.status} ${aut && aut.status}`);
  if (pre.duenos === 0) {
    const r1 = await servicio('mesa_guardia_pasada', { pasada: { fuente: 'ok', servicios: {} } });
    ok(r1.ok && r1.json.para === CORREO_K, 'GS42 con un dueño, `para` es su correo', r1.text);
  } else console.log(`  (pruebas ya tenía ${pre.duenos} dueño(s): \`para\` no se comprueba)`);
  await vaciar();

  console.log('La llave y la forma');
  let c0 = await cuenta();
  const p0 = +(await sql(`select count(*) as n from mesa.guardia_pasadas`))[0].n;
  let r = await llamar({ ahora: '2031-03-01T15:00:00Z', datos: 'caida' });
  const r2 = await llamar({ ahora: '2031-03-01T15:00:00Z', datos: 'caida' }, { 'x-guardia-llave': LLAVE.slice(0, -2) + (LLAVE.endsWith('zz') ? 'yy' : 'zz') });
  ok(r.status === 401 && r.json.error.codigo === 'llave' && r2.status === 401 && +(await sql(`select count(*) as n from mesa.guardia_pasadas`))[0].n === p0, 'GS43 sin llave u otra llave: 401 y ninguna pasada', r.text);
  for (const [txt, pa] of [['una clave que no va', { fuente: 'ok', servicios: {}, otra: 1 }], ['una fuente que no existe', { fuente: 'rara' }], ['«ok» sin servicios', { fuente: 'ok' }],
    ['un servicio que no existe', { fuente: 'ok', servicios: { otro: { estado: 'libre' } } }], ['un estado raro', { fuente: 'ok', servicios: { portal: { estado: 'quizá' } } }],
    ['operadoras que no son una lista', { fuente: 'ok', servicios: { portal: { estado: 'bloqueado', operadores: 'A' } } }], ['un desde raro', { fuente: 'ok', servicios: { portal: { estado: 'bloqueado', desde: 'ayer' } } }],
    ['una hora que no es ISO', { fuente: 'caida', ahora: 'mañana' }], ['ms negativo', { fuente: 'caida', ms: -1 }]]) {
    r = await servicio('mesa_guardia_pasada', { pasada: pa });
    ok(r.ok && r.json.ok === false && r.json.error.codigo === 'forma', `GS44 ${txt}: «forma» (HTTP 200)`, r.text);
  }
  ok(dif(c0, await cuenta()) === cambio() && (await sql(`select fallos from mesa.guardia_config where id`))[0].fallos === 0, 'GS44 y no toca nada');
  try {
    await sql(`alter table mesa.guardia_pruebas rename to guardia_pruebas_gs${RUN}`); RENOMBRADA = 'guardia_pruebas';
    r = await servicio('mesa_guardia_pasada', { pasada: { fuente: 'caida', ahora: '2031-03-01T15:00:00Z' } });
    const ra = await servicio('mesa_guardia_pasada', { pasada: { fuente: 'caida', ahora: new Date(Date.now() + 60000).toISOString() } });
    const rp = await servicio('mesa_guardia_correos_hecho', { hecho: { pruebas: ['x'] } });
    ok(r.json && r.json.ok === false && r.json.error.codigo === 'forma' && ra.json && ra.json.ok === true && rp.json && rp.json.ok === false,
      'GS45 sin la marca de pruebas (como en el real): una hora de más de 5 min de diferencia, «forma»; una de 1 min, vale; «pruebas» en los correos, no', `${r.text} · ${ra.text} · ${rp.text}`);
  } finally { await sql(`alter table if exists mesa.guardia_pruebas_gs${RUN} rename to guardia_pruebas`); RENOMBRADA = null; }
  await vaciar();

  console.log('Bloqueos (sábado 1 de marzo de 2031, hora de Madrid = UTC+1)');
  const LIBRE = datos(...SERVICIOS.flatMap(s => IPS[s].map(ip => fila(ip, 'Operador A', [['2031-02-01T10:00:00Z', false]]))));
  c0 = await cuenta();
  r = await pasar('2031-03-01T15:00:00Z', LIBRE);
  const cfg0 = (await sql(`select fallos, mesa.guardia_iso(ultima_ok) as ultima_ok from mesa.guardia_config where id`))[0];
  ok(r.status === 200 && r.json.ok && SERVICIOS.every(s => r.json.servicios[s] === 'libre') && dif(c0, await cuenta()) === cambio() && cfg0.fallos === 0 && /^2031-03-01T15:00:00/.test(cfg0.ultima_ok),
    'GS46 la primera pasada, todo libre: nada que avisar', r.text);
  const pPortal = [['2031-03-01T14:00:00Z', false], ['2031-03-01T15:10:00Z', true]];
  const pPortal6 = [['2031-03-01T15:20:00Z', true], ['2031-03-01T15:25:00Z', true]];
  const bloqP = (...mas) => datos(fila('203.0.113.10', 'Operador A', pPortal), fila('2001:DB8:0:0:0:0:0:10', 'Operador B', pPortal6), ...mas);
  c0 = await cuenta();
  r = await pasar('2031-03-01T15:30:00Z', bloqP());
  const b1 = (await sql(`select id, operadores, desde, visto from mesa.guardia_bloqueos where servicio = 'portal' and hasta is null`))[0];
  const kEmp = b1 && `laliga|portal|${b1.id}|empieza`;
  let a = await ultimaAct(), q = await colaUlt(), co = kEmp && await correoDe(kEmp);
  ok(r.json && r.json.servicios.portal === 'bloqueado' && r.json.eventos === 1 && dif(c0, await cuenta()) === cambio({ act: 1, cola: 1, correos: 1, hechos: 1, abiertos: 1 }),
    'GS47 el portal, bloqueado: 1 actividad, 1 aviso en la cola, 1 correo (y ninguno sin marcar: en pruebas, «pruebas»)', dif(c0, await cuenta()));
  ok(a && a.tipo === 'laliga' && a.detalle.servicio === 'portal' && JSON.stringify(a.detalle.operadores) === '["Operador A","Operador B"]' && /^2031-03-01T15:10:00/.test(a.detalle.desde),
    'GS47 actividad «laliga» {servicio, operadores, desde}', JSON.stringify(a));
  ok(q && q.k === kEmp && q.tipo === 'laliga' && q.urgente === true && q.titulo === 'Bloqueo de LaLiga: el portal' && q.cuerpo === 'Tus clientes no abren su web. Operador A y Operador B, desde las 16:10.',
    'GS47 en la cola, urgente: «Bloqueo de LaLiga: el portal» / «… Operador A y Operador B, desde las 16:10.»', JSON.stringify(q));
  ok(co && co.asunto === 'Bloqueo de LaLiga: el portal' && co.texto === 'Desde las 16:10, Operador A y Operador B bloquean la dirección del portal: tus clientes no abren su web.\n\nTe escribo otra vez cuando termine.' + PIE
    && co.enviado && co.error === 'pruebas', 'GS47 el correo, con su texto y su pie; en pruebas, marcado «pruebas» sin salir', JSON.stringify(co));
  c0 = await cuenta();
  r = await pasar('2031-03-01T16:00:00Z', bloqP());
  ok(r.json && r.json.eventos === 0 && dif(c0, await cuenta()) === cambio(), 'GS48 el mismo bloqueo otra vez: nada nuevo', r.text);
  r = await pasar('2031-03-01T16:30:00Z', bloqP(fila('203.0.113.10', 'Operador C', [['2031-03-01T16:20:00Z', true]])));
  const b2 = (await sql(`select operadores, mesa.guardia_iso(visto) as visto from mesa.guardia_bloqueos where id = ${b1.id}`))[0];
  ok(r.json && r.json.eventos === 0 && dif(c0, await cuenta()) === cambio() && JSON.stringify(b2.operadores) === '["Operador A","Operador B","Operador C"]' && /^2031-03-01T16:30/.test(b2.visto),
    'GS49 más operadoras: nada nuevo; las operadoras (las de todo el bloqueo) y «visto», al día', JSON.stringify(b2));
  r = await pasar('2031-03-01T16:45:00Z', bloqP(), dnsDe({ portal: 'error' }));
  ok(r.json && r.json.servicios.portal === 'desconocido' && dif(c0, await cuenta()) === cambio() && (await sql(`select count(*)::int as n from mesa.guardia_bloqueos where id = ${b1.id} and hasta is null`))[0].n === 1,
    'GS50 sin direcciones (desconocido) no cambia nada: el bloqueo sigue abierto', r.text);
  r = await pasar('2031-03-01T16:50:00Z', 'caida');
  ok(r.json && r.json.fuente === 'caida' && dif(c0, await cuenta()) === cambio(), 'GS50 con la fuente caída, tampoco (nunca «libre»)', r.text);
  const libP = datos(fila('203.0.113.10', 'Operador A', [...pPortal, ['2031-03-01T16:55:00Z', false]]), fila('2001:db8::10', 'Operador B', [...pPortal6, ['2031-03-01T16:55:00Z', false]]),
    fila('203.0.113.10', 'Operador C', [['2031-03-01T16:20:00Z', true], ['2031-03-01T16:55:00Z', false]]));
  r = await pasar('2031-03-01T17:00:00Z', libP);
  const kFin = `laliga|portal|${b1.id}|termina`;
  a = await ultimaAct(); q = await colaUlt(); co = await correoDe(kFin);
  ok(r.json && r.json.servicios.portal === 'libre' && dif(c0, await cuenta()) === cambio({ act: 1, cola: 1, correos: 1, hechos: 1, abiertos: -1 }), 'GS51 libre otra vez: termina (1 actividad, 1 aviso, 1 correo)', dif(c0, await cuenta()));
  ok(a && a.tipo === 'laliga_fin' && JSON.stringify(a.detalle.operadores) === '["Operador A","Operador B","Operador C"]' && /^2031-03-01T15:10/.test(a.detalle.desde) && /^2031-03-01T17:00/.test(a.detalle.hasta),
    'GS51 actividad «laliga_fin» {servicio, operadores, desde, hasta}', JSON.stringify(a));
  ok(q && q.k === kFin && q.urgente === false && q.titulo === 'Terminó el bloqueo: el portal' && q.cuerpo === 'Tus clientes vuelven a abrir su web. Duró 1 h 50 min.', 'GS51 en la cola: «Terminó el bloqueo: el portal» / «… Duró 1 h 50 min.» (no urgente)', JSON.stringify(q));
  ok(co && co.texto === 'Terminó el bloqueo de la dirección del portal (Operador A, Operador B y Operador C). Tus clientes vuelven a abrir su web.\n\nDuró 1 h 50 min: desde las 16:10 hasta las 18:00.' + PIE,
    'GS51 el correo, en frases', JSON.stringify(co));
  c0 = await cuenta();
  r = await pasar('2031-03-01T17:30:00Z', datos(fila('203.0.113.40', 'Operador A', [['2031-03-01T17:25:00Z', true]])));
  a = await ultimaAct();
  ok(r.json && r.json.servicios.r2 === 'bloqueado' && dif(c0, await cuenta()) === cambio({ act: 1, hechos: 1, abiertos: 1 }) && a.tipo === 'laliga' && a.detalle.servicio === 'r2',
    'GS52 el almacén de Zernio, bloqueado: solo la actividad (ni cola ni correo)', dif(c0, await cuenta()));
  r = await pasar('2031-03-01T18:00:00Z', datos(fila('203.0.113.40', 'Operador A', [['2031-03-01T17:25:00Z', true], ['2031-03-01T17:55:00Z', false]])));
  a = await ultimaAct();
  ok(r.json && dif(c0, await cuenta()) === cambio({ act: 2, hechos: 2 }) && a.tipo === 'laliga_fin' && a.detalle.servicio === 'r2', 'GS52 y al terminar, igual: solo la actividad', dif(c0, await cuenta()));
  c0 = await cuenta();
  r = await pasar('2031-03-01T18:30:00Z', datos(fila('203.0.113.20', 'Operador B', [['2031-03-01T18:20:00Z', true]])));
  q = await colaUlt();
  ok(r.json && dif(c0, await cuenta()) === cambio({ act: 1, cola: 1, correos: 1, hechos: 1, abiertos: 1 }) && q.titulo === 'Bloqueo de LaLiga: la Mesa' && q.cuerpo === 'La Mesa no abre en el navegador. Operador B, desde las 19:20.',
    'GS53 la Mesa, con una operadora: «… Operador B, desde las 19:20.»', JSON.stringify(q));
  co = await correoDe(q.k);
  ok(co && co.texto.startsWith('Desde las 19:20, Operador B bloquea la dirección de la Mesa: la Mesa no abre en el navegador.'), 'GS53 el correo, en singular («bloquea»)', co && co.texto);
  r = await pasar('2031-03-01T19:00:00Z', LIBRE);
  ok(r.json && (await sql(`select count(*)::int as n from mesa.guardia_bloqueos where hasta is null`))[0].n === 0, 'GS53 y termina', r.text);
  const sinIp = (await sql(`select (select count(*) from mesa.guardia_pasadas where detalle::text ~ '203\\.0\\.113|198\\.51\\.100|2001:db8')::int as pasadas,
      (select count(*) from mesa.actividad a where a.id > ${ACT0} and a.detalle::text ~* '203\\.0\\.113|198\\.51\\.100|2001:db8')::int as act,
      (select count(*) from mesa.avisos_cola where (titulo || coalesce(cuerpo, '')) ~* '203\\.0\\.113|2001:db8')::int as cola,
      (select count(*) from mesa.guardia_correos where (asunto || texto) ~* '203\\.0\\.113|2001:db8')::int as correos,
      (select detalle from mesa.guardia_pasadas order by id desc limit 1) as ultima`))[0];
  ok(sinIp.pasadas + sinIp.act + sinIp.cola + sinIp.correos === 0 && sinIp.ultima && sinIp.ultima.servicios && sinIp.ultima.servicios.portal === 'libre' && Number.isInteger(sinIp.ultima.ms),
    'GS54 ninguna IP en las pasadas, la actividad, la cola ni los correos; cada pasada, {fuente, servicios, ms}', JSON.stringify(sinIp));

  console.log('El resumen de los lunes (lunes 3 de marzo)');
  // GS85 · zernio.com, bloqueado del domingo 2 a las 22:00 al lunes 3 a la 01:00 (Madrid): sale en el resumen del 3 y no en el del 10
  await sql(`insert into mesa.guardia_bloqueos (servicio, operadores, desde, visto, hasta) values ('zernio', array['Operador B'], '2031-03-02T21:00:00Z', '2031-03-03T00:00:00Z', '2031-03-03T00:00:00Z')`);
  c0 = await cuenta();
  r = await pasar('2031-03-03T07:50:00Z', LIBRE);   // 08:50 en Madrid
  ok(r.json && dif(c0, await cuenta()) === cambio(), 'GS55 el lunes antes de las 09:00 (hora de Madrid), nada', r.text);
  r = await pasar('2031-03-03T08:05:00Z', LIBRE);   // 09:05 en Madrid (en UTC, aún las 08:05)
  co = await correoDe('semana|2031-03-03');
  ok(r.json && dif(c0, await cuenta()) === cambio({ correos: 1, hechos: 1 }) && co && co.asunto === 'Bloqueos de la semana'
    && co.texto.includes('· sáb 1 mar, 18:25–19:00 (35 min): el almacén de fotos de Zernio · Operador A') && co.texto.endsWith(PIE),
    'GS55 a las 09:05 de Madrid, el resumen (solo correo): «· sáb 1 mar, 18:25–19:00 (35 min): el almacén de fotos de Zernio · Operador A» (termina a la hora de la pasada)', co && co.texto);
  ok(co && co.texto.includes('· dom 2 mar, 22:00 – lun 3 mar, 01:00 (3 h): zernio.com · Operador B'), 'GS85 un bloqueo que cruza el lunes a las 00:00 sale en el resumen de la semana en que empezó', co && co.texto);
  r = await pasar('2031-03-03T08:35:00Z', LIBRE);
  ok(r.json && dif(c0, await cuenta()) === cambio({ correos: 1, hechos: 1 }), 'GS55 una vez por semana', r.text);

  console.log('La fuente caída y con otra forma');
  c0 = await cuenta();
  for (const t of ['2031-03-03T09:00:00Z', '2031-03-03T09:30:00Z']) await pasar(t, 'caida');
  const cf = (await sql(`select fallos, mesa.guardia_iso(primer_fallo) as primer_fallo, ciega_desde from mesa.guardia_config where id`))[0];
  ok(dif(c0, await cuenta()) === cambio() && cf.fallos === 2 && /^2031-03-03T09:00/.test(cf.primer_fallo) && cf.ciega_desde === null, 'GS56 dos pasadas sin leer la fuente: aún nada (fallos 2)', JSON.stringify(cf));
  r = await pasar('2031-03-03T10:00:00Z', 'caida');
  a = await ultimaAct(); q = await colaUlt();
  ok(r.json && r.json.fuente === 'caida' && dif(c0, await cuenta()) === cambio({ act: 1, cola: 1, correos: 1, hechos: 1 }) && a.tipo === 'guardia_ciega' && a.detalle.fuente === 'caida' && /^2031-03-03T09:00/.test(a.detalle.desde)
    && q.urgente === true && q.titulo === 'No puedo mirar los bloqueos de LaLiga' && q.cuerpo === 'hayahora no contesta desde las 10:00.', 'GS56 la tercera: ciega (urgente) «hayahora no contesta desde las 10:00.»', JSON.stringify(q));
  await pasar('2031-03-03T10:30:00Z', 'caida');
  ok(dif(c0, await cuenta()) === cambio({ act: 1, cola: 1, correos: 1, hechos: 1 }), 'GS56 la cuarta no lo repite');
  r = await pasar('2031-03-03T11:00:00Z', LIBRE);
  a = await ultimaAct(); q = await colaUlt();
  const cf2 = (await sql(`select fallos, primer_fallo, ciega_desde from mesa.guardia_config where id`))[0];
  ok(dif(c0, await cuenta()) === cambio({ act: 2, cola: 2, correos: 2, hechos: 2 }) && a.tipo === 'guardia_vuelve' && q.titulo === 'Vuelvo a mirar los bloqueos de LaLiga' && q.cuerpo === 'Estuve sin mirar desde las 10:00.'
    && q.urgente === false && cf2.fallos === 0 && cf2.primer_fallo === null && cf2.ciega_desde === null, 'GS57 la fuente otra vez bien: «Vuelvo a mirar» (una vez) y todo a cero', JSON.stringify(q) + JSON.stringify(cf2));
  await pasar('2031-03-03T11:30:00Z', LIBRE);
  ok(dif(c0, await cuenta()) === cambio({ act: 2, cola: 2, correos: 2, hechos: 2 }), 'GS57 y la siguiente, nada');
  c0 = await cuenta();
  await pasar('2031-03-03T12:00:00Z', 'forma'); await pasar('2031-03-03T12:30:00Z', 'forma');
  r = await pasar('2031-03-03T13:00:00Z', { data: RELLENO.slice(0, 50) });
  q = await colaUlt(); a = await ultimaAct();
  ok(r.json && r.json.fuente === 'forma' && dif(c0, await cuenta()) === cambio({ act: 1, cola: 1, correos: 1, hechos: 1 }) && a.detalle.fuente === 'forma' && q.cuerpo === 'hayahora cambió la forma de sus datos desde las 13:00.',
    'GS58 con otra forma (también datos de verdad con poca lista): ciega «hayahora cambió la forma de sus datos desde las 13:00.»', JSON.stringify(q));
  await pasar('2031-03-03T13:30:00Z', LIBRE);
  q = await colaUlt();
  ok(dif(c0, await cuenta()) === cambio({ act: 2, cola: 2, correos: 2, hechos: 2 }) && q.cuerpo === 'Estuve sin mirar desde las 13:00.', 'GS58 y su vuelta', JSON.stringify(q));

  console.log('Las caducidades y la copia del mes');
  const dirc = realpathSync(mkdtempSync(join(tmpdir(), 'guardia-cad-')));
  try {
    writeFileSync(join(dirc, 'cad.json'), JSON.stringify({ caducidades: [
      { id: 'gs-dominio', nombre: 'Dominio de pruebas', fecha: '2031-03-24', que: 'Renovarlo en el registrador de pruebas.' },
      { id: 'gs-token', nombre: 'Token de pruebas', fecha: '2031-03-04', que: 'Crear uno nuevo en el panel de pruebas.' },
      { id: 'gs-copia', nombre: 'Copia de pruebas', fecha: '2031-01-01', cada: 'mes', que: 'Exportar todo y comprobar las huellas.' },
      { id: 'gs-sin-fecha', nombre: 'Sin fecha de pruebas', fecha: null }] }));
    w = web(['caducidades', `--archivo=${join(dirc, 'cad.json')}`]);
  } finally { rmSync(dirc, { recursive: true, force: true }); }
  const cads = await sql(`select id, to_char(fecha, 'YYYY-MM-DD') as fecha, cada from mesa.caducidades order by id`);
  ok(w.ok && cads.map(x => x.id).join() === 'gs-copia,gs-dominio,gs-sin-fecha,gs-token', 'GS59 caducidades pruebas --archivo: la tabla igual a la lista', w.out);
  c0 = await cuenta();
  r = await pasar('2031-03-03T14:00:00Z', LIBRE);   // 15:00 del lunes 3: la copia (su día 1, hasta el 3) y el token, mañana
  const qc = await sql(`select k, tipo, titulo, cuerpo, urgente from mesa.avisos_cola where tipo = 'caduca' order by k`);
  ok(r.json && dif(c0, await cuenta()) === cambio({ cola: 2, correos: 2, hechos: 2 }) && JSON.stringify(qc.map(x => x.k)) === '["caduca|gs-token|2031-03-04|3","copia|gs-copia|2031-03"]',
    'GS60 el día 3 (su día 1 + 2): la copia de marzo; y lo que caduca mañana (en la cola de «caduca» y en el correo, sin actividad)', JSON.stringify(qc));
  const qt = qc.find(x => x.k.startsWith('caduca|')), qcp = qc.find(x => x.k.startsWith('copia|'));
  ok(qt && qt.titulo === 'Caduca mañana: Token de pruebas' && qt.cuerpo === 'El 4 mar. Crear uno nuevo en el panel de pruebas.' && qt.urgente === false
    && qcp && qcp.titulo === 'Toca la copia del mes' && qcp.cuerpo === 'Copia de pruebas. Exportar todo y comprobar las huellas.', 'GS60 «Caduca mañana: Token de pruebas» / «El 4 mar. …»; «Toca la copia del mes» / «Copia de pruebas. …»', JSON.stringify(qc));
  co = await correoDe('caduca|gs-token|2031-03-04|3');
  ok(co && co.texto === 'Token de pruebas caduca el 04/03/2031, mañana.\n\nQué hacer: Crear uno nuevo en el panel de pruebas.' + PIE, 'GS60 su correo', co && co.texto);
  const paso = async (t, txt, o = {}) => {
    const antes = await cuenta();
    const x = await pasar(t, LIBRE);
    const d = dif(antes, await cuenta());
    ok(x.json && x.json.ok && d === cambio(o), txt, d + ' ' + x.text.slice(0, 120));
  };
  await paso('2031-03-04T09:00:00Z', 'GS61 a 20 días (y el token, hoy; la copia, fuera de sus 3 días): nada');
  await paso('2031-03-10T07:30:00Z', 'GS61 a 14 días, antes de las 09:00 de Madrid: nada');
  await paso('2031-03-10T09:00:00Z', 'GS61 a 14 días, a las 10:00: «Caduca en 14 días»', { cola: 1, correos: 1, hechos: 1 });
  ok(!(await correoDe('semana|2031-03-10')), 'GS85 y el lunes siguiente ya no (ni otro resumen: nada empezó esa semana)');
  q = await colaUlt(); co = await correoDe('caduca|gs-dominio|2031-03-24|14');
  ok(q.titulo === 'Caduca en 14 días: Dominio de pruebas' && q.cuerpo === 'El 24 mar. Renovarlo en el registrador de pruebas.'
    && co && co.texto === 'Dominio de pruebas caduca el 24/03/2031, dentro de 14 días.\n\nQué hacer: Renovarlo en el registrador de pruebas.' + PIE, 'GS61 con su texto y su correo', JSON.stringify(q));
  await paso('2031-03-14T09:00:00Z', 'GS61 a 10 días: nada (el de 14 ya salió)');
  await paso('2031-03-21T07:30:00Z', 'GS61 a 3 días, antes de las 09:00: nada');
  await paso('2031-03-21T09:00:00Z', 'GS61 a 3 días: «Caduca en 3 días»', { cola: 1, correos: 1, hechos: 1 });
  q = await colaUlt();
  ok(q.k === 'caduca|gs-dominio|2031-03-24|3' && q.titulo === 'Caduca en 3 días: Dominio de pruebas', 'GS61 su clave y su título', JSON.stringify(q));
  await paso('2031-03-22T09:00:00Z', 'GS61 a 2 días: nada');
  await paso('2031-03-24T09:00:00Z', 'GS61 el mismo día: nada más');
  await paso('2031-04-01T06:30:00Z', 'GS62 el 1 de abril a las 08:30 de Madrid (ya en horario de verano, UTC+2): nada');
  await paso('2031-04-01T07:30:00Z', 'GS62 a las 09:30 de Madrid (en UTC, las 07:30): la copia de abril', { cola: 1, correos: 1, hechos: 1 });
  ok((await colaUlt()).k === 'copia|gs-copia|2031-04', 'GS62 con su mes en la clave');
  await paso('2031-04-02T07:30:00Z', 'GS62 el día 2: no se repite');
  await paso('2031-04-04T07:30:00Z', 'GS62 el día 4: nada');

  // ---- varios-aparatos · lote 3 · la copia fuera de casa (esquema 13, D-1012, D-1013) ----
  console.log('La copia fuera de casa que lleva días sin hacerse');
  const copiada = (o, t) => sql(`insert into mesa.copias (origen, buena) values ('${o}', '${t}') on conflict (origen) do update set buena = excluded.buena`);
  const pcop = (await sql(`select coalesce(bool_or(has_function_privilege(r, p.oid, 'execute')), true) as alguien, count(distinct p.oid)::int as fns
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace, unnest(array['anon', 'authenticated', 'service_role']) r where n.nspname = 'mesa' and p.proname in ('copia_apuntar', 'copia_aviso')`))[0];
  ok(pcop.fns === 2 && pcop.alguien === false, 'GS89 mesa.copia_apuntar y mesa.copia_aviso: ni anon, ni authenticated, ni service_role (lección 258)', JSON.stringify(pcop));
  await paso('2031-04-10T09:00:00Z', 'GS89 sin ninguna copia apuntada: nada (un origen cuenta desde su primera copia)');
  await copiada('mac', '2031-04-10T01:31:00Z');
  await paso('2031-04-12T09:00:00Z', 'GS89 a 2 días de la última buena: nada');
  await paso('2031-04-13T06:30:00Z', 'GS89 a más de 3 días, a las 08:30 de Madrid: nada todavía');
  await paso('2031-04-13T07:30:00Z', 'GS89 a más de 3 días, a las 09:30: un correo (ni iPhone ni actividad)', { correos: 1, hechos: 1 });
  co = await correoDe('sin_copia|2031-04-13');
  ok(co && co.asunto === 'La copia de tu Mac lleva 3 días sin hacerse' && co.texto === 'La copia de tu Mac lleva 3 días sin hacerse. La última buena es del 10 abr a las 03:31.\n'
    + 'Qué hacer: deja el Mac encendido o dormido esta noche, con internet. Si mañana te vuelvo a escribir, díselo a Claude.\n\n'
    + 'Lo que ya estaba copiado sigue guardado. Te escribo una vez al día hasta que vuelva a hacerse.' + PIE, 'GS89 su asunto y su texto', JSON.stringify(co));
  await paso('2031-04-13T16:00:00Z', 'GS90 el mismo día, más tarde: no se repite');
  await paso('2031-04-14T07:30:00Z', 'GS90 al día siguiente: otro, y solo uno', { correos: 1, hechos: 1 });
  co = await correoDe('sin_copia|2031-04-14');
  ok(co && co.asunto === 'La copia de tu Mac lleva 4 días sin hacerse', 'GS90 con los días de hoy', co && co.asunto);
  await copiada('base', '2031-04-09T04:00:00Z'); await copiada('nube', '2031-04-15T04:00:00Z');
  await paso('2031-04-15T07:30:00Z', 'GS91 dos que faltan y una al día: un solo correo', { correos: 1, hechos: 1 });
  co = await correoDe('sin_copia|2031-04-15');
  ok(co && co.asunto === '2 copias llevan días sin hacerse' && /^La copia de tu Mac lleva 5 días sin hacerse\. .*\n.*\n\nLa copia de la base de datos lleva 6 días sin hacerse\. La última buena es del 9 abr a las 06:00\.\nQué hacer: díselo a Claude\./.test(co.texto)
    && !/fotos de la nube/.test(co.texto), 'GS91 nombra las dos que faltan y no la que está al día', JSON.stringify(co));
  await copiada('mac', '2031-04-16T01:31:00Z'); await copiada('base', '2031-04-16T04:00:00Z');
  await paso('2031-04-16T07:30:00Z', 'GS92 con copias buenas otra vez: calla');
  await copiada('mac', '2031-04-01T01:31:00Z');
  try {
    await sql(`alter table mesa.copias rename to copias_gs${RUN}`); RENOMBRADA = 'copias';
    const x = await pasar('2031-04-17T07:30:00Z', LIBRE);
    ok(x.json && x.json.ok && x.json.fuente === 'ok', 'GS93 con la tabla de las copias rota, la guardia hace su pasada igual (lección 257)', x.text);
  } finally { await sql(`alter table if exists mesa.copias_gs${RUN} rename to copias`); RENOMBRADA = null; }
  // Apuntar: nunca hacia atrás ni del futuro
  const apunta = async (o, t, d = `'{}'`) => (await sql(`select mesa.copia_apuntar(${o}, ${t}, ${d}) as r`))[0].r;
  await sql('delete from mesa.copias');
  const ap1 = await apunta(`'mac'`, `now() - interval '1 hour'`, `'{"id": "abcd1234", "archivos": 6}'`), ap2 = await apunta(`'mac'`, `now() - interval '2 days'`, `'{"id": "vieja000"}'`);
  const fa = (await sql(`select datos ->> 'id' as copia, buena > now() - interval '2 hours' as nueva from mesa.copias where origen = 'mac'`))[0];
  ok(ap1.ok && ap2.ok && fa.copia === 'abcd1234' && fa.nueva, 'GS94 una copia de antes no pisa a la de ahora', JSON.stringify(fa));
  const malas = [await apunta(`'mac'`, `now() + interval '1 day'`), await apunta(`'otra'`, 'now()'), await apunta('null', 'now()'), await apunta(`'base'`, 'null'), await apunta(`'base'`, 'now()', `'[]'`), await apunta(`'base'`, 'now()', `jsonb_build_object('x', repeat('x', 1100))`)];
  ok(malas.every(x => x.ok === false && x.error.http === 400) && +(await sql('select count(*)::int as cuantas from mesa.copias'))[0].cuantas === 1, 'GS94 del futuro, de otro origen, sin hora o con datos raros: rechazada y sin apuntar', JSON.stringify(malas.map(x => x.ok)));
  // El usuario de la máquina de la copia (D-1014)
  const habia = (await sql(`select exists (select 1 from pg_roles where rolname = 'copia_nube') as esta`))[0].esta;
  if (habia && !clave('COPIA_BASE_PRUEBAS_CLAVE')) throw new Fallo('el usuario copia_nube ya está en pruebas y su contraseña no está en .env: no la cambio');
  ROL_MIO = !habia;
  w = copiaRol();
  ok(w.ok && /"copia_nube": "entra"/.test(w.out) && /"lee_todo": "sí"/.test(w.out) && /"apunta": "sí"/.test(w.out) && /"de_mas": "nada"/.test(w.out), 'GS95 copia-rol pruebas: lee todo, solo puede apuntar su copia y nada más', w.out);
  await sql('grant insert on mesa.caducidades to copia_nube');
  try {
    w = copiaRol();
    const sigue = (await sql(`select rolcanlogin as entra from pg_roles where rolname = 'copia_nube'`))[0];
    ok(!w.ok && /escribe en mesa\.caducidades/.test(w.out) && sigue.entra === false, 'GS95 si puede de más, lo dice y lo deja sin entrar', w.out);
  } finally { await sql('revoke insert on mesa.caducidades from copia_nube'); }
  w = copiaRol();
  ok(w.ok && /"de_mas": "nada"/.test(w.out), 'GS95 arreglado, vuelve a entrar', w.out);
  // Las extensiones que el real tiene y pruebas no: se crean, se mira y se deshace, todo en la misma orden
  const con = async x => (await sql(`begin; ${x}; ${copiaRolSql()}; rollback;`))[0];
  const e1 = await con('create extension pg_net; create extension pg_cron'), e2 = await con('create extension pg_net; grant insert on mesa.caducidades to public');
  ok(e1.de_supabase.join() === 'cron.job_run_details,net._http_response,net.http_request_queue' && !e1.escribe.length && !e1.crea.length && !e1.llama.length, 'GS95 con pg_net y pg_cron, como en el real: sus tablas, aparte; lo demás, nada de más (D-1019)', JSON.stringify(e1));
  ok(e2.escribe.join() === 'mesa.caducidades' && !e2.de_supabase.includes('mesa.caducidades'), 'GS95 una tabla nuestra abierta a cualquiera sí cuenta como de más', JSON.stringify(e2));
  ok((await sql(`select count(*)::int as n from pg_extension where extname in ('pg_net', 'pg_cron')`))[0].n === 0, 'GS95 y no queda ninguna puesta');

  console.log('Los textos (hora de Madrid, duraciones, meses)');
  const tx = (await sql(`select mesa.guardia_cuando('2031-11-29T15:00:00Z', '2031-11-30T10:00:00Z') as otro, mesa.guardia_cuando('2031-11-29T15:00:00Z', '2031-11-29T22:59:00Z') as hoy,
    mesa.guardia_cuando('2031-11-29T23:30:00Z', '2031-11-29T22:00:00Z') as medianoche,
    mesa.guardia_dia('2031-09-05', true) as sept, mesa.guardia_lista(array['A', 'B', 'C']) as tres, mesa.guardia_lista(array['A', 'B']) as dos, mesa.guardia_lista('{}') as nada,
    mesa.guardia_duracion('2031-01-01T10:00:00Z', '2031-01-01T10:45:00Z') as d45, mesa.guardia_duracion('2031-01-01T10:00:00Z', '2031-01-01T12:30:00Z') as d230,
    mesa.guardia_duracion('2031-01-01T10:00:00Z', '2031-01-02T13:10:00Z') as d1d, mesa.guardia_duracion('2031-01-01T10:00:00Z', '2031-01-03T10:20:00Z') as d2d,
    mesa.guardia_duracion('2031-01-01T10:00:00Z', '2031-01-01T10:00:20Z') as d0, mesa.guardia_duracion('2031-01-01T10:00:00Z', '2031-01-01T12:00:00Z') as d2h`))[0];
  ok(tx.otro === 'el 29 nov a las 16:00' && tx.hoy === 'las 16:00' && tx.medianoche === 'el 30 nov a las 00:30' && tx.sept === 'vie 5 sept' && tx.tres === 'A, B y C' && tx.dos === 'A y B' && tx.nada === ''
    && tx.d45 === '45 min' && tx.d230 === '2 h 30 min' && tx.d1d === '1 día y 3 h' && tx.d2d === '2 días' && tx.d0 === 'menos de 1 min' && tx.d2h === '2 h',
    'GS63 «las 16:00» / «el 29 nov a las 16:00» (por el día de Madrid), «sept», «A, B y C», «45 min», «2 h 30 min», «1 día y 3 h»', JSON.stringify(tx));

  console.log('Los correos y las podas');
  await sql(`insert into mesa.guardia_correos (k, asunto, texto) values ('gs-c1', 'Uno', 'x'), ('gs-c2', 'Dos', 'x'), ('gs-c3', 'Tres', 'x'), ('gs-c4', 'Cuatro', 'x')`);
  r = await servicio('mesa_guardia_correos_hecho', { hecho: { enviados: ['gs-c1'], fallidos: [{ k: 'gs-c2', paso: 'usuario o clave del buzón' }], pruebas: ['gs-c3'] } });
  let cs = Object.fromEntries((await sql(`select k, enviado is not null as enviado, intentos, error from mesa.guardia_correos where k like 'gs-c%'`)).map(x => [x.k, x]));
  ok(r.json && r.json.ok && r.json.enviados === 1 && r.json.fallidos === 1 && r.json.pruebas === 1 && cs['gs-c1'].enviado && cs['gs-c1'].error === null
    && !cs['gs-c2'].enviado && cs['gs-c2'].intentos === 1 && cs['gs-c2'].error === 'usuario o clave del buzón' && cs['gs-c3'].enviado && cs['gs-c3'].error === 'pruebas',
    'GS64 correos_hecho: enviados, fallidos (un intento más y su paso) y pruebas', JSON.stringify(cs));
  for (let i = 0; i < 4; i++) await servicio('mesa_guardia_correos_hecho', { hecho: { fallidos: [{ k: 'gs-c2', paso: 'envío' }] } });
  r = await servicio('mesa_guardia_pasada', { pasada: { fuente: 'ok', servicios: {}, ahora: '2031-04-04T08:00:00Z' } });
  const ks = (r.json && r.json.correos || []).map(x => x.k);
  ok(r.json && r.json.ok && ks.includes('gs-c4') && !ks.includes('gs-c2') && !ks.includes('gs-c1') && !ks.includes('gs-c3'), 'GS64 la pasada da los pendientes: sin los enviados ni los que ya fallaron 5 veces', JSON.stringify(ks));
  // GS83 · un correo que llega a 5 intentos no queda en silencio: actividad `guardia_correo` {paso} y el iPhone, una vez al día, nunca correo
  const actCorreo = async () => sql(`select detalle from mesa.actividad a where a.id > ${ACT0} and a.tipo = 'guardia_correo' and a.usuario is null`);
  let ac = await actCorreo(), qcor = await sql(`select k, tipo, titulo, cuerpo, urgente from mesa.avisos_cola where k like 'correo|%'`);
  const hoyM = madrid(Date.now());
  ok(ac.length === 1 && ac[0].detalle.paso === 'envío' && qcor.length === 1 && qcor[0].k === `correo|${hoyM.year}-${hoyM.month}-${hoyM.day}` && qcor[0].tipo === 'laliga' && qcor[0].urgente === false
    && qcor[0].titulo === 'No puedo mandarte los correos de la guardia' && qcor[0].cuerpo === 'El buzón falla en «envío». Si cambiaste su contraseña, vuelve a poner la guardia (guardia real --si).'
    && !(await correoDe(qcor[0].k)), 'GS83 a los 5 intentos: actividad guardia_correo {paso} y el aviso (no urgente) «No puedo mandarte los correos de la guardia», sin correo', JSON.stringify([ac, qcor]));
  // GS84 · dos pasadas a la vez no dan los mismos correos: el que se dio queda reservado 5 min
  r = await servicio('mesa_guardia_pasada', { pasada: { fuente: 'ok', servicios: {}, ahora: '2031-04-04T08:01:00Z' } });
  const ks2 = (r.json && r.json.correos || []).map(x => x.k);
  await sql(`update mesa.guardia_correos set reservado = now() - interval '6 minutes' where k = 'gs-c4'`);
  r = await servicio('mesa_guardia_pasada', { pasada: { fuente: 'ok', servicios: {}, ahora: '2031-04-04T08:02:00Z' } });
  const ks3 = (r.json && r.json.correos || []).map(x => x.k);
  ok(r.json && r.json.ok && !ks2.includes('gs-c4') && ks3.includes('gs-c4'), 'GS84 un correo dado a una pasada no lo da otra en los 5 min siguientes; pasados, sí', JSON.stringify([ks2, ks3]));
  for (let i = 0; i < 5; i++) await servicio('mesa_guardia_correos_hecho', { hecho: { fallidos: [{ k: 'gs-c4', paso: 'conexión' }] } });
  ac = await actCorreo(); qcor = await sql(`select k from mesa.avisos_cola where k like 'correo|%'`);
  ok(ac.length === 1 && qcor.length === 1, 'GS83 otro que llega a 5 el mismo día: no se repite', JSON.stringify([ac.length, qcor.length]));
  const rh = await servicio('mesa_guardia_correos_hecho', { hecho: 'no' });
  ok(rh.json && rh.json.ok === false && rh.json.error.codigo === 'forma', 'GS64 un hecho mal formado: «forma»', rh.text);
  await sql(`insert into mesa.guardia_pasadas (hora, fuente) values (now() - interval '31 days', 'ok'), (now() - interval '29 days', 'ok');
    insert into mesa.guardia_correos (k, asunto, texto, creado) values ('gs-viejo', 'x', 'x', now() - interval '61 days'), ('gs-reciente', 'x', 'x', now() - interval '59 days');
    insert into mesa.avisos_cola (k, tipo, t, titulo) values ('gs-viejo', 'laliga', now() - interval '61 days', 'x'), ('gs-reciente', 'laliga', now() - interval '59 days', 'x');
    insert into mesa.guardia_hechos (k, hora) values ('gs-viejo', now() - interval '401 days'), ('gs-reciente', now() - interval '399 days');
    insert into mesa.guardia_bloqueos (servicio, desde, visto, hasta) values ('zernio', now() - interval '402 days', now() - interval '402 days', now() - interval '401 days'),
      ('zernio', now() - interval '399 days', now() - interval '399 days', now() - interval '398 days')`);
  await servicio('mesa_guardia_pasada', { pasada: { fuente: 'ok', servicios: {}, ahora: '2031-04-04T08:30:00Z' } });
  const po = (await sql(`select (select count(*) from mesa.guardia_pasadas where hora < now() - interval '30 days')::int as pasadas,
      (select count(*) from mesa.guardia_pasadas where hora between now() - interval '30 days' and now() - interval '28 days')::int as pasadas_quedan,
      (select string_agg(k, ',' order by k) from mesa.guardia_correos where k in ('gs-viejo', 'gs-reciente')) as correos,
      (select string_agg(k, ',' order by k) from mesa.avisos_cola where k in ('gs-viejo', 'gs-reciente')) as cola,
      (select string_agg(k, ',' order by k) from mesa.guardia_hechos where k in ('gs-viejo', 'gs-reciente')) as hechos,
      (select count(*) from mesa.guardia_bloqueos where servicio = 'zernio' and hasta < now() - interval '397 days')::int as bloqueos`))[0];
  ok(po.pasadas === 0 && po.pasadas_quedan === 1 && po.correos === 'gs-reciente' && po.cola === 'gs-reciente' && po.hechos === 'gs-reciente' && po.bloqueos === 1,
    'GS65 las podas: pasadas de más de 30 días, correos y cola de más de 60, hechos y bloqueos cerrados de más de 400 (y lo de menos, se queda)', JSON.stringify(po));

  console.log('La cola en la pasada de los avisos (mesa_avisos_tic, a la hora de ahora)');
  await vaciar();
  await lista({});
  r = await llamar({ datos: datos(fila('203.0.113.10', 'Operador A', [[new Date(Date.now() - 10 * 60000).toISOString(), true]])), dns: dnsDe() }, { 'x-guardia-llave': LLAVE });
  const kNow = (await sql(`select k from mesa.avisos_cola where k like 'laliga|portal|%|empieza'`))[0];
  ok(r.json && r.json.ok && kNow, 'GS66 una pasada sin hora fijada (la del servidor): el portal, bloqueado, en la cola', r.text);
  const enTic = async k => { const x = await tic(); return { x, a: x.json && Array.isArray(x.json.avisos) ? x.json.avisos.find(y => y.k === k) : null }; };
  let t1 = await enTic(kNow && kNow.k);
  ok(t1.x.json && t1.x.json.ok && !t1.a, 'GS66 con auto.laliga apagado, la pasada de los avisos no lo da', t1.x.text.slice(0, 200));
  await lista({ laliga: true });
  t1 = await enTic(kNow && kNow.k);
  ok(t1.a && t1.a.urgente === true && t1.a.abrir === 'hoy' && t1.a.titulo === 'Bloqueo de LaLiga: el portal' && /^Tus clientes no abren su web\. Operador A, desde /.test(t1.a.cuerpo) && t1.a.tipo === 'laliga',
    'GS66 con auto.laliga encendido, sí: {k, t, titulo, cuerpo, abrir: hoy, urgente}', JSON.stringify(t1.a));
  await sql(`update mesa.avisos_cola set t = now() - interval '16 minutes' where k = ${txt(kNow.k)}`);
  t1 = await enTic(kNow.k);
  ok(t1.x.json && t1.x.json.ok && !t1.a, 'GS66 fuera de su ventana (hace más de 15 min): no');
  await sql(`update mesa.avisos_cola set t = now() - interval '1 minute' where k = ${txt(kNow.k)}`);
  await servicio('mesa_avisos_hecho', { hecho: { enviados: [kNow.k] } });
  t1 = await enTic(kNow.k);
  ok(t1.a && t1.x.json.enviados.includes(kNow.k) && A.decidir(t1.x.json).envios.length === 0, 'GS66 ya enviado: sale en `enviados` y decidir no lo manda otra vez', JSON.stringify(t1.x.json.enviados));
  await sql(`insert into mesa.avisos_cola (k, tipo, t, titulo, cuerpo) values ('caduca|gs-tic|2031-01-01|3', 'caduca', now() - interval '1 minute', 'Caduca en 3 días: Tic de pruebas', 'El 1 ene.')`);
  t1 = await enTic('caduca|gs-tic|2031-01-01|3');
  const sinCad = !t1.a;
  await lista({ laliga: true, caduca: true });
  t1 = await enTic('caduca|gs-tic|2031-01-01|3');
  ok(sinCad && t1.a && t1.a.urgente === false && t1.a.titulo === 'Caduca en 3 días: Tic de pruebas', 'GS67 lo de «caduca», solo con auto.caduca', JSON.stringify(t1.a));

  console.log('«3 h sin mirar» (mesa.guardia_vigilar, desde mesa_avisos_tic)');
  await sql(`update mesa.guardia_config set encendida = true, encendida_desde = now() - interval '5 hours', ultima = now() - interval '4 hours', ultima_ok = now() - interval '4 hours',
    parada_avisada = null where id`);
  const ult = (await sql(`select mesa.guardia_iso(ultima) as iso from mesa.guardia_config where id`))[0];
  ult.ultima = ult.iso;
  c0 = await cuenta();
  t1 = await enTic('parada|' + ult.iso);
  a = await ultimaAct();
  const ahoraT = Date.now();
  const esperado = 'La última vez, ' + (cuando(ult.ultima, ahoraT).startsWith('las') ? 'a ' : '') + cuando(ult.ultima, ahoraT) + '.';
  ok(t1.a && t1.a.urgente === true && t1.a.titulo === 'La guardia de LaLiga lleva 3 h sin mirar' && t1.a.cuerpo === esperado && a.tipo === 'guardia_parada'
    && dif(c0, await cuenta()) === cambio({ act: 1, cola: 1, hechos: 1 }), `GS68 encendida y 3 h sin pasada: la pasada de los avisos lo da (urgente, «${esperado}») y deja su actividad; nunca correo`, JSON.stringify(t1.a) + ' ' + dif(c0, await cuenta()));
  await tic();
  ok(dif(c0, await cuenta()) === cambio({ act: 1, cola: 1, hechos: 1 }), 'GS68 una vez');
  const idAntes = (await sql(`select coalesce(max(id), 0)::bigint as m from mesa.actividad`))[0].m;   // GS57 ya dejó un «vuelve»: solo los de esta pasada
  r = await llamar({ datos: { ...LIBRE, lastUpdate: hace(1) }, dns: dnsDe() }, { 'x-guardia-llave': LLAVE });
  const vu = (await sql(`select count(*)::int as n from mesa.actividad a where a.id > ${idAntes} and a.tipo = 'guardia_vuelve'`))[0].n;
  const pa = (await sql(`select parada_avisada from mesa.guardia_config where id`))[0];
  ok(r.json && r.json.ok && vu === 1 && pa.parada_avisada === null && dif(c0, await cuenta()) === cambio({ act: 3, cola: 3, correos: 2, hechos: 3, abiertos: -1 }),
    'GS69 y la pasada siguiente: «Vuelvo a mirar» (y el portal termina): cola y correo de los dos', `vuelve ${vu}, parada ${pa.parada_avisada}, ok ${r.json && r.json.ok}, ` + dif(c0, await cuenta()));
  q = (await sql(`select k, cuerpo, urgente from mesa.avisos_cola where k like 'vuelve|%'`))[0];
  ok(q && q.urgente === false && q.cuerpo === `Estuve sin mirar desde ${cuando(ult.ultima, Date.now())}.`, 'GS69 desde su última pasada buena', JSON.stringify(q));
  await sql(`update mesa.guardia_config set encendida = false, ultima = now() - interval '4 hours', parada_avisada = null where id`);
  c0 = await cuenta();
  await tic();
  ok(dif(c0, await cuenta()) === cambio(), 'GS70 con la guardia apagada, nada');
  // GS82 · encendida hace 1 h con una pasada de hace 4 h (p. ej. un `probar` antes de poner la tarea): nada (revisión M5)
  await sql(`update mesa.guardia_config set encendida = true, encendida_desde = now() - interval '1 hour', ultima = now() - interval '4 hours',
    ultima_ok = now() - interval '4 hours', parada_avisada = null where id`);
  c0 = await cuenta();
  await tic();
  const pa82 = (await sql(`select parada_avisada from mesa.guardia_config where id`))[0];
  ok(dif(c0, await cuenta()) === cambio() && pa82.parada_avisada === null, 'GS82 encendida hace 1 h y la última pasada hace 4 h: no es «3 h sin mirar» (cuenta desde lo más reciente)', dif(c0, await cuenta()));
  await sql(`update mesa.guardia_config set encendida = false, parada_avisada = null where id`);
  try {
    await sql(`alter table mesa.guardia_config rename to guardia_config_gs${RUN}`); RENOMBRADA = 'guardia_config';
    const rt = await tic();
    ok(rt.json && rt.json.ok === true && Array.isArray(rt.json.avisos), 'GS70 con la guardia rota (su tabla, sin nombre), la pasada de los avisos sigue (lección 257)', (rt.text || '').slice(0, 200));
  } finally { await sql(`alter table if exists mesa.guardia_config_gs${RUN} rename to guardia_config`); RENOMBRADA = null; }

  console.log('Las órdenes ver y probar, y la tarea');
  w = web(['guardia', 'ver']);
  ok(w.ok && /"estado"/.test(w.out) && /"caducidades"/.test(w.out) && !CON_IP.test(w.out) && !w.out.includes(CORREO_K), 'GS71 guardia pruebas ver: cómo está, sin IP ni correos', w.out);
  w = web(['guardia', 'probar']);
  ok(w.ok && /pruebas: no se envía/.test(w.out) && !w.out.includes(LLAVE), 'GS71 guardia pruebas probar: un correo de prueba y una pasada; en pruebas, no sale', w.out);
  // La tarea (GS72) y que quitar la de los avisos no apague pg_net mientras la guardia sigue (GS86, revisión M1). Pruebas no suele
  // tener pg_cron ni pg_net: se encienden con la tarea de los avisos y, al acabar, se apagan con ella (`avisos-tarea no` sin tareas).
  const tareaSi = async () => {
    TAREA_PUESTA = true;
    w = web(['guardia-tarea', 'si']);
    const job = (await sql(`select schedule, command from cron.job where jobname = 'mesa-guardia'`))[0];
    const en = (await sql(`select encendida, encendida_desde is not null as desde from mesa.guardia_config where id`))[0];
    ok(w.ok && job && job.schedule === '*/30 * * * *' && !job.command.includes(LLAVE) && !job.command.includes('sb_secret_') && /vault\.decrypted_secrets/.test(job.command) && /guardia/.test(job.command)
      && en.encendida && en.desde && /2 de 2 secretos/.test(w.out), 'GS72 guardia-tarea pruebas si: cada 30 min, la llave leída de Vault (no en la orden) y la guardia encendida', w.out);
  };
  const tareaNo = async () => {
    w = web(['guardia-tarea', 'no']);
    const quedan = (await sql(`select (select count(*) from cron.job where jobname = 'mesa-guardia')::int as job, (select count(*) from vault.secrets where name in ('mesa_guardia_url', 'mesa_guardia_llave'))::int as v,
      (select encendida from mesa.guardia_config where id) as encendida, exists (select 1 from pg_extension where extname = 'pg_cron') as cron, exists (select 1 from pg_extension where extname = 'pg_net') as net`))[0];
    ok(w.ok && quedan.job === 0 && quedan.v === 0 && quedan.encendida === false && quedan.cron && quedan.net, 'GS72 guardia-tarea pruebas no: sin la tarea ni sus secretos, apagada, y las extensiones se quedan', JSON.stringify(quedan));
    if (w.ok) TAREA_PUESTA = false;
  };
  const ext = async () => (await sql(`select exists (select 1 from pg_extension where extname = 'pg_cron') as cron, exists (select 1 from pg_extension where extname = 'pg_net') as net`))[0];
  if (pre.cron && pre.net) {
    await tareaSi();
    await tareaNo();
    console.log('  (pruebas ya tenía pg_cron y pg_net: GS86 no se pasa, no se sabría dejarlas como estaban)');
  } else if (!pre.cron && !pre.net) {
    w = web(['guardia-tarea', 'si']);
    ok(!w.ok && /enciende antes la tarea de los avisos/.test(w.out), 'GS72 guardia-tarea pruebas si sin pg_cron y pg_net: no hace nada y dice qué falta', w.out);
    const deVerdad = (await sql(`select count(*)::int as n from mesa.avisos_aparatos where activo and endpoint not like '%/functions/v1/push-falso/%'`))[0].n;
    if (deVerdad) console.log(`  (pruebas tiene ${deVerdad} aparato(s) con avisos de verdad: GS86 no enciende la tarea de los avisos, que les mandaría)`);
    else {
      await lista({});   // nada que avisar mientras la tarea de los avisos pasa de verdad
      w = web(['avisos']);
      ok(w.ok && /avisos desplegada/.test(w.out), 'GS86 antes, avisos pruebas (la función de los avisos y su llave)', w.out);
      AVISOS_TAREA = true; EXT_PUESTAS = true;
      w = web(['avisos-tarea', 'si']);
      const e1 = await ext();
      ok(w.ok && e1.cron && e1.net, 'GS86 avisos-tarea pruebas si: enciende pg_cron y pg_net', w.out);
      await tareaSi();
      w = web(['avisos-tarea', 'no']);
      const e2 = (await sql(`select exists (select 1 from pg_extension where extname = 'pg_cron') as cron, exists (select 1 from pg_extension where extname = 'pg_net') as net,
        (select count(*) from cron.job where jobname = 'mesa-guardia')::int as guardia, (select count(*) from cron.job where jobname = 'mesa-avisos')::int as avisos`))[0];
      ok(w.ok && e2.cron && e2.net && e2.guardia === 1 && e2.avisos === 0 && /"ojo"/.test(w.out), 'GS86 avisos-tarea pruebas no con la guardia puesta: quita la suya, pero pg_net y pg_cron se quedan (y la guardia sigue)', JSON.stringify(e2) + ' ' + w.out);
      if (w.ok) AVISOS_TAREA = false;
      await tareaNo();
      w = web(['avisos-tarea', 'no']);
      const e3 = await ext();
      ok(w.ok && !e3.cron && !e3.net, 'GS86 y, ya sin tareas, avisos-tarea no las apaga: pruebas, como estaba', JSON.stringify(e3));
      if (w.ok && !e3.cron && !e3.net) EXT_PUESTAS = false;
    }
  } else console.log('  (pruebas tiene solo una de pg_cron y pg_net: la tarea no se prueba)');
  console.log('  (falta, aparte y de una en una: mesa-servidor, avisos-servidor, portal-aislamiento y entrada-servidor, que nada de antes cambió)');
}

main().catch(e => { fallos++; console.error(ver(e instanceof Fallo ? e.message : (e.stack || e))); })
  .finally(async () => {
    await cerrar();
    console.log(fallos ? `\n${fallos} FALLO(S) de ${n}` : `\nTodo en orden: ${n} de ${n}`);
    process.exit(fallos ? 1 : 0);
  });
