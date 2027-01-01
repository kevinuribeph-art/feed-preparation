#!/usr/bin/env node
// node tests/ordenes-real.mjs — las órdenes de tools/web.mjs que tocan el real sin vuelta atrás (D-707, «Mesa 10.0», lote 4), sin red:
// una copia de tools/, servidor/ y mesa/mesa.js con su propio .env inventado y un hijo con `fetch` falso, que apunta lo que se pide y
// contesta como la API de gestión, el almacén y el dominio de la Mesa. Fuera de lo inventado, nada (ni el .env del repo).
//   JL9   `borrar-cliente`: en el real, sin --si o sin su nombre repetido (o con otro), no pide nada que borre; con los dos, borra y lo
//         apunta en la actividad (`cliente_borrado`, también a medias); en pruebas, como antes.
//   JL10  `mesa-version`: en el real, sin --si no pide nada; nunca más alta que la Mesa publicada (la más baja de sus dos páginas) ni,
//         si no se puede leer, a ciegas; en pruebas, nunca más alta que la de este repo.
//   AO30  `mesa`: el tope de `originales` (D-1032) corta solo en el real y antes de aplicar nada; en pruebas se aplica y se dice.
//   JL12  `quitar` en el real, sin --si no pide nada; `entrada` pone los 90 días sin entrar (D-708) y dice si un plan gratis no los deja.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const FREF = { real: 'prueba' + '0'.repeat(10) + 'real', pruebas: 'prueba' + '0'.repeat(11) + 'pru' };
const STUB = `
  import { writeSync } from 'node:fs';
  const reg = [], R = JSON.parse(process.env.ORDENES_STUB || '{}');
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    const H = (t, s = 200) => new Response(t, { status: s }), J = (v, s = 200) => new Response(JSON.stringify(v), { status: s });
    if (/^https:\\/\\/mesa\\.uribevisuals\\.studio\\//.test(url)) {
      const pag = url.endsWith('/movil.html') ? 'movil' : 'index';
      reg.push({ url, metodo: 'GET', pagina: pag, tope: !!o.signal });
      const v = (R.pub || {})[pag];
      if (R.cuelga === pag) return new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('<!DOCTYPE html>')); const vivo = setInterval(() => {}, 1000); if (o.signal) o.signal.addEventListener('abort', () => { clearInterval(vivo); c.error(o.signal.reason); }); } }), { status: 200 });   // the open socket keeps the process alive
      return v ? H('<!DOCTYPE html><script src="mesa.js?v=' + v + '"></script>') : H('caído', 503);
    }
    if (!/^https:\\/\\/(api\\.supabase\\.com\\/v1\\/projects\\/(${FREF.real}|${FREF.pruebas})\\/|(${FREF.real}|${FREF.pruebas})\\.supabase\\.co\\/)/.test(url)) {
      reg.push({ fuera: url.slice(0, 80) }); throw new Error('fuera de lo inventado');
    }
    const e = { url, metodo: o.method || 'GET' };
    if (typeof o.body === 'string') { try { e.cuerpo = JSON.parse(o.body); } catch { e.cuerpo = o.body; } }
    reg.push(e);
    if (/\\/database\\/query$/.test(url)) {
      const q = String(e.cuerpo && e.cuerpo.query);
      e.q = q.slice(0, 300);
      if (q.includes("to_regclass('mesa.ajustes') is not null as hay")) return J([{ hay: true }]);
      if (q.includes("(to_jsonb(a) ->> 'esquema')::integer, 0) as v")) return J([{ v: 13 }]);
      if (q.includes('v_archivo constant integer')) { e.aplica = true; e.cuerpo = 'mesa.sql'; return J([]); }   // entero no: no cabe en lo que lee quien lanza la orden
      if (q.includes('from public.clientes where id')) return J(R.nombre ? [{ nombre: R.nombre }] : []);
      if (q.includes("to_regprocedure('mesa.apuntar")) return J([{ hay: true }]);
      if (q.includes('mesa.apuntar(')) return R.falla === 'apuntar' ? J({ message: 'fallo inventado' }, 500) : J([{}]);
      if (q.includes('storage.buckets')) return J([{ almacen: false, columna: false, registro: false }]);
      if (q.includes('update mesa.ajustes set version_minima')) return J([{ antes: '5.08', ahora: (q.match(/version_minima = '([0-9.]+)'/) || [])[1] }]);
      return J([]);
    }
    if (/\\/postgrest$/.test(url)) return J({ db_schema: 'public, storage' });
    if (/\\/config\\/storage$/.test(url)) return J({ fileSizeLimit: R.global });
    if (/\\/config\\/auth$/.test(url)) {
      if (e.metodo === 'PATCH') return e.cuerpo && 'sessions_inactivity_timeout' in e.cuerpo && R.plan === 'gratis'
        ? J({ message: 'This feature requires a paid plan', error: { code: 'entitlement_required' } }, 402) : J({});
      return J({ sessions_inactivity_timeout: R.ina ?? null, mfa_totp_enroll_enabled: true, mfa_totp_verify_enabled: true, password_min_length: 20 });
    }
    if (/\\/storage\\/v1\\/object\\/list\\//.test(url)) return R.falla === 'listar' ? J({ message: 'fallo inventado' }, 500) : J([]);
    if (/\\/rest\\/v1\\/clientes\\?id=eq\\./.test(url) && e.metodo === 'DELETE') return R.falla === 'clientes' ? J({ message: 'fallo inventado' }, 500) : J([], 200);
    return J([], 201);
  };
  process.on('exit', () => writeSync(1, '\\n@@REG@@' + JSON.stringify(reg) + '\\n'));`;

let fallos = 0, pasan = 0;
const ok = (c, msg, extra = '') => { if (c) { pasan++; console.log('  ✓ ' + msg); } else { fallos++; console.log('  ✗ ' + msg + (extra ? '\n      ' + String(extra).slice(0, 600) : '')); } };

const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ordenes-real-')));   // its real path: web.mjs only runs if argv[1] is its own path
try {
  cpSync(join(RAIZ, 'tools'), join(dir, 'tools'), { recursive: true });
  cpSync(join(RAIZ, 'servidor'), join(dir, 'servidor'), { recursive: true });
  mkdirSync(join(dir, 'mesa'));
  cpSync(join(RAIZ, 'mesa', 'mesa.js'), join(dir, 'mesa', 'mesa.js'));
  const ENV = join(dir, '.env');
  writeFileSync(ENV, '# .env inventado de la prueba de las órdenes\n'); chmodSync(ENV, 0o600);
  const base = { SUPABASE_REF: FREF.real, SUPABASE_PRUEBAS_REF: FREF.pruebas, SUPABASE_ACCESS_TOKEN: 'token-inventado', SUPABASE_REAL_TOKEN: 'token-inventado',
    SUPABASE_PUBLICA: 'sb_publishable_inventada', SUPABASE_PRUEBAS_PUBLICA: 'sb_publishable_inventada', SUPABASE_SECRETA: 'sb_secret_inventada', SUPABASE_PRUEBAS_SECRETA: 'sb_secret_inventada' };
  const todas = [];
  const orden = (args, stub = {}) => {
    let out = '', codigo = 0;
    try {
      out = execFileSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(STUB), join(dir, 'tools', 'web.mjs'), ...args],
        { encoding: 'utf8', cwd: dir, timeout: 90000, env: { PATH: process.env.PATH, HOME: dir, ...base, ORDENES_STUB: JSON.stringify(stub) }, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) { out = String(e.stdout || '') + String(e.stderr || ''); codigo = e.status || 1; }
    const m = out.match(/@@REG@@(.*)/), r = { out: out.replace(/\n?@@REG@@.*\n?/, '\n').trim(), codigo, reg: m ? JSON.parse(m[1]) : null };
    todas.push(r); return r;
  };
  const borra = o => (o.reg || []).filter(e => e.metodo === 'DELETE' || (e.metodo === 'POST' && /clientes_borrados/.test(e.url)));
  const apuntes = o => (o.reg || []).filter(e => e.q && e.q.includes("mesa.apuntar('cliente_borrado'")).map(e => e.q);
  const cambiaMinima = o => (o.reg || []).some(e => e.q && e.q.includes('update mesa.ajustes set version_minima'));
  const fuera = o => (o.reg || []).filter(e => e.fuera);

  console.log('JL9 · borrar-cliente');
  const NOM = 'Cliente de Prueba Ñ';
  let o = orden(['borrar-cliente', 'real', 'cli-prueba'], { nombre: NOM });
  ok(o.codigo !== 0 && /solo con --si/.test(o.out) && (o.reg || []).length === 0, 'JL9.1 en el real sin --si se niega sin pedir nada', o.out);
  o = orden(['borrar-cliente', 'real', 'cli-prueba', '--si'], { nombre: NOM });
  ok(o.codigo !== 0 && /repite su nombre/.test(o.out) && !borra(o).length && !apuntes(o).length, 'JL9.2 con --si pero sin su nombre repetido no borra nada', o.out);
  o = orden(['borrar-cliente', 'real', 'cli-prueba', '--si', '--repite=Otro cliente'], { nombre: NOM });
  ok(o.codigo !== 0 && /no es el nombre/.test(o.out) && !o.out.includes(NOM) && !borra(o).length, 'JL9.3 con otro nombre no borra nada (y no lo dice: hay que saberlo)', o.out);
  o = orden(['borrar-cliente', 'real', 'cli-prueba', '--si', '--repite=  cliente de prueba ñ '], { nombre: NOM });
  const ap = apuntes(o), iDel = (o.reg || []).findIndex(e => e.metodo === 'DELETE' && /clientes\?id=eq\.cli-prueba/.test(e.url)), iAp = (o.reg || []).findIndex(e => e.q && e.q.includes("'cliente_borrado'"));
  ok(o.codigo === 0 && iDel >= 0 && ap.length === 1 && /"cliente":"cli-prueba"/.test(ap[0]) && !/a_medias/.test(ap[0]) && iAp > iDel, 'JL9.4 con --si y su nombre (sin mayúsculas ni espacios de más) borra y lo apunta después en la actividad', o.out + ' · ' + JSON.stringify(ap));
  ok(/"nombre": "Cliente de Prueba Ñ"/.test(o.out), 'JL9.5 el resultado dice el nombre de lo borrado', o.out);
  o = orden(['borrar-cliente', 'real', 'cli-prueba', '--si', '--repite=' + NOM], { nombre: NOM, falla: 'clientes' });
  ok(o.codigo !== 0 && apuntes(o).length === 1 && /"a_medias":true/.test(apuntes(o)[0]) && /queda en la actividad, a medias/.test(o.out), 'JL9.6 si falla a medias, también queda en la actividad (a medias)', o.out + ' · ' + JSON.stringify(apuntes(o)));
  o = orden(['borrar-cliente', 'real', 'cli-sin-fila', '--si', '--repite=Lo que sea'], {});
  ok(o.codigo !== 0 && !borra(o).length, 'JL9.7 sin cliente en el servidor, un nombre cualquiera no vale', o.out);
  o = orden(['borrar-cliente', 'real', 'cli-sin-fila', '--si', '--repite=cli-sin-fila'], {});
  ok(o.codigo === 0 && borra(o).length >= 1, 'JL9.8 sin cliente en el servidor, se repite su id', o.out);
  o = orden(['borrar-cliente', 'pruebas', 'cli-prueba'], { nombre: NOM });
  ok(o.codigo === 0 && borra(o).length >= 1 && apuntes(o).length === 1, 'JL9.9 en pruebas, como antes (sin --si ni nombre) y también se apunta', o.out);
  o = orden(['borrar-cliente', 'real', 'cli-prueba', '--si', '--repite=' + NOM, '--otra'], { nombre: NOM });
  ok(o.codigo !== 0 && (o.reg || []).length === 0, 'JL9.10 una opción que no conoce, se niega sin pedir nada', o.out);
  o = orden(['borrar-cliente', 'real', 'cli-prueba', '--si', '--repite=' + NOM], { nombre: NOM, falla: 'apuntar' });
  ok(o.codigo === 0 && /"actividad": "sin apuntar: /.test(o.out), 'JL9.11 si no queda en la actividad, el resultado lo dice (y lo borrado, borrado)', o.out);
  o = orden(['borrar-cliente', 'real', 'cli-prueba', '--si', '--repite=' + NOM], { nombre: NOM });
  ok(o.codigo === 0 && /"actividad": "apuntado"/.test(o.out), 'JL9.12 y si queda, también lo dice', o.out);
  o = orden(['borrar-cliente', 'real', 'cli-prueba', '--si', '--repite=' + NOM], { nombre: NOM, falla: 'listar' });
  ok(o.codigo !== 0 && !borra(o).length && !apuntes(o).length, 'JL9.13 un fallo al leer, antes de borrar nada, no se apunta como «a medias»', o.out + ' · ' + JSON.stringify(apuntes(o)));

  console.log('JL10 · mesa-version');
  o = orden(['mesa-version', 'real', '5.10'], { pub: { index: '5.10', movil: '5.10' } });
  ok(o.codigo !== 0 && /solo con --si/.test(o.out) && (o.reg || []).length === 0, 'JL10.1 en el real sin --si se niega sin pedir nada', o.out);
  o = orden(['mesa-version', 'real', '5.90', '--si'], { pub: { index: '5.10', movil: '5.10' } });
  ok(o.codigo !== 0 && /más alta que la Mesa publicada \(5\.10\)/.test(o.out) && !cambiaMinima(o), 'JL10.2 «5.90» con la 5.10 publicada se niega y no cambia nada', o.out);
  o = orden(['mesa-version', 'real', '5.10', '--si'], { pub: { index: '5.10', movil: '5.10' } });
  ok(o.codigo === 0 && cambiaMinima(o) && /"ahora": "5\.10"/.test(o.out), 'JL10.3 la misma que la publicada, sí', o.out);
  ok((o.reg || []).filter(e => e.pagina).length === 2 && (o.reg || []).filter(e => e.pagina).every(e => e.tope), 'JL10.10 leer la Mesa publicada lleva tope de tiempo (un bloqueo no la deja colgada)', JSON.stringify((o.reg || []).filter(e => e.pagina)));
  { const t0 = Date.now(); o = orden(['mesa-version', 'real', '5.10', '--si'], { pub: { index: '5.10', movil: '5.10' }, cuelga: 'index' });
    ok(o.codigo !== 0 && /no pude leer la versión publicada/.test(o.out) && !/TimeoutError|at /.test(o.out) && !cambiaMinima(o) && Date.now() - t0 < 40000, 'JL10.11 una página que se cuelga a medias: a los 15 s dice que no pudo leerla, sin traza y sin cambiar nada', `${o.codigo} · ${Date.now() - t0} ms · ${o.out}`); }
  o = orden(['mesa-version', 'real', '5.9', '--si'], { pub: { index: '5.10', movil: '5.10' } });
  ok(o.codigo === 0 && cambiaMinima(o), 'JL10.4 4.9 < 4.10: «5.9» es más baja que la 5.10', o.out);
  o = orden(['mesa-version', 'real', '5.10', '--si'], { pub: { index: '5.10', movil: '5.09' } });
  ok(o.codigo !== 0 && /\(5\.09\)/.test(o.out) && !cambiaMinima(o), 'JL10.5 manda la más baja de sus dos páginas', o.out);
  o = orden(['mesa-version', 'real', '5.08', '--si'], { pub: { index: '5.10' } });
  ok(o.codigo !== 0 && /no pude leer la versión publicada/.test(o.out) && !cambiaMinima(o), 'JL10.6 sin poder leer la publicada, no cambia nada a ciegas', o.out);
  const repo = (String(execFileSync('grep', ['-o', "M.version = '[0-9.]*'", join(RAIZ, 'mesa', 'mesa.js')], { encoding: 'utf8' })).match(/'([0-9.]+)'/) || [])[1];
  o = orden(['mesa-version', 'pruebas', '99.0'], {});
  ok(o.codigo !== 0 && new RegExp(`más alta que la Mesa de este repo \\(${repo.replace('.', '\\.')}\\)`).test(o.out) && !cambiaMinima(o), 'JL10.7 en pruebas, nunca más alta que la de este repo (' + repo + ')', o.out);
  o = orden(['mesa-version', 'pruebas', '4.10'], {});
  ok(o.codigo === 0 && cambiaMinima(o) && !(o.reg || []).some(e => e.pagina), 'JL10.8 en pruebas, sin --si y sin mirar el dominio', o.out);
  o = orden(['mesa-version', 'real', '5.09', '--si', '--otra'], { pub: { index: '5.10', movil: '5.10' } });
  ok(o.codigo !== 0 && (o.reg || []).length === 0, 'JL10.9 una opción que no conoce, se niega sin pedir nada', o.out);
  console.log('JL12 · quitar y la inactividad de entrada (D-708)');
  o = orden(['quitar', 'real', 'alguien@prueba.test'], {});
  ok(o.codigo !== 0 && /solo con --si/.test(o.out) && (o.reg || []).length === 0, 'JL12.1 `quitar` en el real sin --si se niega sin pedir nada', o.out);
  o = orden(['quitar', 'real', 'alguien@prueba.test', 'cli-a', 'cli-b', '--si'], {});
  ok(o.codigo !== 0 && /como mucho/.test(o.out) && (o.reg || []).length === 0, 'JL12.2 ni con dos clientes', o.out);
  const ina = x => (x.reg || []).filter(e => e.metodo === 'PATCH' && /config\/auth$/.test(e.url) && e.cuerpo && 'sessions_inactivity_timeout' in e.cuerpo).map(e => e.cuerpo.sessions_inactivity_timeout);
  o = orden(['entrada', 'pruebas'], { plan: 'gratis' });
  ok(o.codigo === 0 && ina(o).join() === '2160' && /"inactividad": "pendiente: necesita un plan de pago"/.test(o.out), 'JL12.3 `entrada` pide 90 días (2160 h); con un plan gratis, «pendiente» y lo demás entra', o.out);
  o = orden(['entrada', 'real'], { ina: 2160 });
  ok(o.codigo === 0 && ina(o).join() === '2160' && /"inactividad": "90 días sin entrar piden el código otra vez"/.test(o.out), 'JL12.4 comprobado después en su configuración', o.out);
  o = orden(['entrada', 'real'], { ina: null });
  ok(o.codigo === 0 && /"inactividad": "SIN PONER/.test(o.out), 'JL12.5 si contesta bien pero no la guarda, lo dice', o.out);

  console.log('AO30 · mesa: el tope de `originales` (D-1032)');
  const aplica = x => (x.reg || []).filter(e => e.aplica).length, MB = 1048576;
  o = orden(['mesa', 'real'], { global: 500 * MB });
  ok(o.codigo !== 0 && /solo con --si/.test(o.out) && (o.reg || []).length === 0, 'AO30.1 en el real sin --si se niega sin pedir nada', o.out);
  o = orden(['mesa', 'real', '--si'], { global: 200 * MB });
  ok(o.codigo === 0 && aplica(o) === 1 && /"originales": "200 MB"/.test(o.out) && /"archivo_maximo": "25 MB"/.test(o.out), 'AO30.2 en el real, si caben los 200 MB justos, se aplica', o.out);
  o = orden(['mesa', 'real', '--si'], { global: 200 * MB - 1 });
  ok(o.codigo !== 0 && aplica(o) === 0 && /originales pide 200 MB/.test(o.out), 'AO30.3 en el real, si no caben, no se aplica nada y lo dice', o.out);
  o = orden(['mesa', 'pruebas'], { global: 50 * MB });
  ok(o.codigo === 0 && aplica(o) === 1 && /"originales": "200 MB \(aquí el proyecto solo deja 50 MB por archivo/.test(o.out), 'AO30.4 en pruebas (50 MB) se aplica igual y lo dice', o.out);
  for (const cual of [['mesa', 'real', '--si'], ['mesa', 'pruebas']]) {
    o = orden(cual, { global: 20 * MB });
    ok(o.codigo !== 0 && aplica(o) === 0 && /el almacén mesa pide 25 MB/.test(o.out), `AO30.5 el de «mesa» sigue cortando en los dos (${cual[1]})`, o.out);
  }
  ok(todas.every(r => Array.isArray(r.reg) && !fuera(r).length), 'JL12.6 ninguna orden pidió nada fuera de lo inventado');
} finally { rmSync(dir, { recursive: true, force: true }); }

console.log(`\n${pasan} pasan, ${fallos} fallan`);
process.exit(fallos ? 1 : 0);
