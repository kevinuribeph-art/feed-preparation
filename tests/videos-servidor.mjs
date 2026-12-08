#!/usr/bin/env node
// Prueba de los vídeos de los reels en el servidor (lote 7 de «Mesa 7.0», D-595 a D-597: el almacén `videos`, el registro `videos`,
// la columna `publicaciones.video` y sus permisos en servidor/esquema.sql; `firmar` con los vídeos; servidor/mesa.sql esquema 10;
// servidor/funciones/videos.ts; servidor/videos-tarea.sql y videos-pruebas.sql; y las órdenes `videos` y `videos-tarea` de
// tools/web.mjs). Node 24 (importa el .ts con sus tipos borrados), sin dependencias. Todo inventado: clientes `video-norte` y
// `video-sur`, cuentas *@videos-pruebas.test, vídeos de unos pocos bytes.
//   1. Sin red (`--sin-red`): la función con un `fetch` simulado (la hora de Madrid, el cuerpo, lo que da la base, la pasada entera:
//      tandas, fallos, que nunca sale una clave) y las órdenes de tools/web.mjs con un .env inventado y la red cortada (en el real,
//      sin --si, solo dicen lo que harían), y lo que dicen los archivos (el tope igual en todos, nunca un borrado con SQL…).
//   2. Contra el proyecto de PRUEBAS (nunca el real; antes, `tools/web.mjs esquema`, `mesa`, `videos` y `funciones` en pruebas):
//      quién sube, cambia, borra, firma y ve cada vídeo (un miembro solo el de una fila visible de su cliente; la cuenta que solo
//      mira, los de los dos; el socio de una collab, el suyo; Kevin, todo con su sesión, también por partes con TUS; nadie más
//      cambia ni borra), el registro y la columna con sus comprobaciones, el tope (con un almacén pequeño si el plan no deja
//      500 MB), la regla del borrado con el «hoy» movido (meses, quitados, huérfanos, el cambio de mes de Madrid, 500 por pasada) y
//      la función de verdad, la tarea (si pruebas puede encender pg_cron y pg_net) y `videos pruebas ver|probar|quitar`.
// Al final, también si algo falla o con Ctrl-C, borra sus clientes, cuentas, archivos, registros, su almacén pequeño, sus filas de
// la actividad y su tarea, y deja pg_cron y pg_net como estaban. Se pasa sola (lección 283): no a la vez que otra prueba contra
// pruebas (cerrojo `supabase`).
//   node tests/videos-servidor.mjs [--sin-red]
import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { proyecto, rest, cab, pedir, gestion, tapar, clave, usuarioPorCorreo, Fallo, VIDEO_TOPE } from '../tools/web.mjs';

const ARGS = process.argv.slice(2);
if (ARGS.some(a => !['pruebas', '--sin-red'].includes(a))) { console.error('esta prueba solo corre contra el proyecto de pruebas (o --sin-red)'); process.exit(1); }
const SIN_RED = ARGS.includes('--sin-red');
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const WEB = join(RAIZ, 'tools', 'web.mjs');
const RUN = randomBytes(4).toString('hex');
const espera = ms => new Promise(f => setTimeout(f, ms));
const V = await import('../servidor/funciones/videos.ts');

let fallos = 0, n = 0;
const OCULTAR = [];   // valores de esta pasada que no deben salir en lo impreso
const ver = t => { let s = String(t); for (const x of OCULTAR) if (x) s = s.split(x).join('[clave]'); return SIN_RED ? s : tapar(s); };
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra !== undefined ? ' · ' + ver(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 400) : '')); } };
const leerArchivo = r => readFileSync(join(RAIZ, r), 'utf8');

// La hora de Madrid a la que la función actúa, un día dado (a las 02:00 o a las 03:00 UTC, según el cambio de hora).
const aLas4 = dia => { for (const h of ['02', '03']) { const t = `${dia}T${h}:00:00Z`; if (V.horaMadrid(Date.parse(t)) === V.HORA) return t; } throw new Error('sin hora'); };
const mesMenos = (mes, k) => { const [a, m] = mes.split('-').map(Number); const d = new Date(Date.UTC(a, m - 1 - k, 1)); return d.toISOString().slice(0, 7); };
const mesMadrid = iso => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit' }).format(new Date(iso)).slice(0, 7);
const MES_HOY = mesMadrid(new Date().toISOString()), MES_CORTE = mesMenos(MES_HOY, 2);
const saltadas = [];   // lo que no se pudo probar en esta pasada (lo dice al final)

// ---- 1. Sin red -------------------------------------------------------------------------------------------------------------
async function sinRed() {
  console.log('La función, sin red');
  ok(V.horaMadrid(Date.parse('2026-12-08T03:00:00Z')) === 4 && V.horaMadrid(Date.parse('2026-12-08T02:00:00Z')) === 3
    && V.horaMadrid(Date.parse('2027-07-08T02:00:00Z')) === 4 && V.horaMadrid(Date.parse('2027-07-08T03:00:00Z')) === 5,
    'GG1 la tarea a las 02:00 y 03:00 UTC: una de las dos es las 04:00 de Madrid, en invierno y en verano');
  ok(V.horaMadrid(Date.parse('2026-12-31T23:30:00Z')) === 0 && V.horaMadrid(Date.parse('2027-03-28T01:30:00Z')) === 3,
    'GG1 la hora de Madrid cruza la medianoche y el cambio de hora');

  let c = V.cuerpoDe('', false); ok(!('error' in c) && c.ya === false, 'GG2 sin cuerpo: una pasada normal');
  c = V.cuerpoDe('{"ya":true}', false); ok(!('error' in c) && c.ya === true, 'GG2 «ya»: una pasada a cualquier hora');
  c = V.cuerpoDe('{"ahora":"2031-03-01T03:00:00Z"}', false); ok('error' in c, 'GG2 en el real, «ahora» no se acepta');
  c = V.cuerpoDe('{"ahora":"2031-03-01T03:00:00Z"}', true); ok(!('error' in c) && c.ahora === '2031-03-01T03:00:00Z', 'GG2 en pruebas, «ahora» sí');
  for (const t of ['[]', '{"ya":"si"}', '{"ahora":"ayer"}', '{"ahora":"2031-13-01T03:00:00Z"}', 'no', '{"otra":1}'])
    ok('error' in V.cuerpoDe(t, true), `GG2 cuerpo raro (${t}): error de forma`);

  const R = 'video-norte/abc/x1.mp4';
  ok(V.pendientesDe({ ok: true, lista: [{ ruta: R, motivo: 'mes', peso: 10 }], mas: false })?.lista.length === 1, 'GG3 la lista de la base, comprobada');
  for (const d of [null, { ok: false }, { ok: true, lista: [{ ruta: '../x.mp4', motivo: 'mes' }] }, { ok: true, lista: [{ ruta: R, motivo: 'otro' }] },
    { ok: true, lista: [{ ruta: 'video-norte/x.mp4', motivo: 'mes' }] }, { ok: true, lista: [{ ruta: 'video-norte/a/b.jpg', motivo: 'mes' }] }])
    ok(V.pendientesDe(d) === null, `GG3 una lista rara no llega al almacén (${JSON.stringify(d).slice(0, 60)})`);

  // La pasada entera, con un fetch simulado: la base y el almacén.
  const LL = 'llave-' + randomBytes(24).toString('hex'), SEC = 'sb_secret_' + randomBytes(16).toString('hex');
  OCULTAR.push(LL, SEC);
  const cfg = { url: 'https://abcdefghij0123456789.supabase.co', secreta: SEC, llave: LL, pruebas: false };
  const simular = (o = {}) => {
    const reg = [];
    const f = async (url, init) => {
      const cuerpo = init && init.body ? JSON.parse(init.body) : null;
      reg.push({ url, metodo: init.method, cuerpo, apikey: init.headers.apikey, auth: init.headers.Authorization });
      if (url.endsWith('/rpc/mesa_videos_pendientes')) {
        if (o.lista === 'cae') return new Response('x', { status: 500 });
        return Response.json({ ok: true, lista: o.lista || [], mas: !!o.mas });
      }
      if (url.endsWith('/rpc/mesa_videos_hecho')) return o.hecho === 'cae' ? new Response('x', { status: 500 }) : Response.json({ ok: true });
      if (url.endsWith('/storage/v1/object/videos') && init.method === 'DELETE') {
        const k = reg.filter(r => r.metodo === 'DELETE').length;
        // el almacén contesta con lo que estaba (con `faltan`, esas ya no estaban)
        return o.almacenCae === k ? new Response('{"error":"x"}', { status: 500 }) : Response.json(cuerpo.prefixes.filter(p => !(o.faltan || []).includes(p)).map(p => ({ name: p })));
      }
      return new Response('no', { status: 404 });
    };
    return { f, reg };
  };
  const lista = k => Array.from({ length: k }, (_, i) => ({ ruta: `video-norte/p${i}/v${i}.mp4`, motivo: i % 3 === 0 ? 'mes' : i % 3 === 1 ? 'quitado' : 'huerfano', peso: 1000 + i }));
  let s = simular({ lista: lista(3) });
  let r = await V.pasada(cfg, { ya: false }, s.f, Date.parse('2026-12-08T02:00:00Z'));
  ok(r.status === 200 && (await r.json()).nada && s.reg.length === 0, 'GG4 a las 03:00 de Madrid no hace nada (ni pregunta a la base)');
  s = simular({ lista: [] });
  r = await V.pasada(cfg, { ya: false }, s.f, Date.parse('2026-12-08T03:00:00Z'));
  let j = await r.json();
  ok(r.status === 200 && j.ok && j.borrados.mes === 0 && s.reg.length === 2 && !s.reg.some(x => x.metodo === 'DELETE')
    && JSON.stringify(s.reg[1].cuerpo) === '{"hecho":{"borrados":[]}}', 'GG4 a las 04:00 pregunta; sin nada que borrar, no toca el almacén, pero apunta la pasada (su hora)', s.reg.map(x => x.url));
  s = simular({ lista: [], hecho: 'cae' });
  r = await V.pasada(cfg, { ya: true }, s.f);
  ok(r.status === 500, 'GG4 y si no la puede apuntar, lo dice (500): la tarea no queda muda');
  ok(s.reg.every(x => x.apikey === SEC && !x.auth), 'GG4 la clave secreta va en apikey, nunca como Bearer');
  s = simular({ lista: lista(250), faltan: ['video-norte/p3/v3.mp4'] });
  r = await V.pasada(cfg, { ya: true }, s.f, Date.parse('2026-12-08T12:00:00Z'));
  j = await r.json();
  const borr = s.reg.filter(x => x.metodo === 'DELETE'), hecho = s.reg.find(x => x.url.endsWith('mesa_videos_hecho'));
  ok(r.status === 200 && j.ok && borr.length === 3 && borr.map(x => x.cuerpo.prefixes.length).join() === '100,100,50', 'GG4 «ya» a las 12:00 actúa, y borra en tandas de 100', borr.map(x => x.cuerpo.prefixes.length));
  ok(hecho && hecho.cuerpo.hecho.borrados.length === 250 && !hecho.cuerpo.hecho.fallo && j.borrados.mes + j.borrados.quitados + j.borrados.huerfanos === 250
    && hecho.cuerpo.hecho.borrados[0].peso === 1000, 'GG4 y apunta las 250, cada una con su motivo y su peso', hecho && hecho.cuerpo);
  ok(hecho && hecho.cuerpo.hecho.borrados[3].archivo === false && hecho.cuerpo.hecho.borrados.filter(x => x.archivo === true).length === 249,
    'GG4 y dice cuál salió de verdad del almacén (una que ya no estaba no suma su peso)', hecho && hecho.cuerpo.hecho.borrados.slice(0, 4));
  s = simular({ lista: lista(250), almacenCae: 2 });
  r = await V.pasada(cfg, { ya: true }, s.f);
  j = await r.json();
  const h2 = s.reg.find(x => x.url.endsWith('mesa_videos_hecho'));
  ok(r.status === 502 && j.error.codigo === 'almacen' && h2 && h2.cuerpo.hecho.borrados.length === 100 && h2.cuerpo.hecho.fallo === 'almacen'
    && h2.cuerpo.hecho.pendientes === 150 && s.reg.filter(x => x.metodo === 'DELETE').length === 2,
    'GG5 si el almacén falla a mitad: para, apunta lo borrado y el fallo con lo que queda', h2 && h2.cuerpo);
  s = simular({ lista: 'cae' });
  r = await V.pasada(cfg, { ya: true }, s.f);
  const h3 = s.reg.find(x => x.url.endsWith('mesa_videos_hecho'));
  ok(r.status === 500 && h3 && h3.cuerpo.hecho.fallo === 'lista' && !s.reg.some(x => x.metodo === 'DELETE'), 'GG5 sin la lista: no borra nada y apunta el fallo «lista»');
  s = simular({ lista: lista(2), hecho: 'cae' });
  r = await V.pasada(cfg, { ya: true }, s.f);
  ok(r.status === 500 && /mañana/.test((await r.json()).error.mensaje), 'GG5 si la base no apunta lo borrado: lo dice (mañana se termina)');

  // manejar: la llave, el método, la ruta, el tamaño; sin la clave ni la llave en ninguna respuesta.
  const ENV0 = { ...process.env };
  globalThis.Deno = { env: { get: k => ({ SUPABASE_URL: cfg.url, SUPABASE_SECRET_KEYS: JSON.stringify({ default: SEC }), VIDEOS_LLAVE: LL, VIDEOS_PRUEBAS: '0' })[k] } };
  try {
    s = simular({ lista: [] });
    const llamar = (ruta, init = {}) => V.manejar(new Request(cfg.url + '/functions/v1/videos' + ruta, { method: 'POST', ...init }), s.f);
    const textos = [];
    const t = async p => { const x = await p; const b = await x.text(); textos.push(b); return { status: x.status, b }; };
    let x = await t(llamar('/pasada'));
    ok(x.status === 401 && /llave/.test(x.b), 'GG6 sin la llave: 401');
    x = await t(llamar('/pasada', { headers: { 'x-videos-llave': LL + 'x' } }));
    ok(x.status === 401, 'GG6 con otra llave: 401');
    x = await t(V.manejar(new Request(cfg.url + '/functions/v1/videos/pasada', { method: 'GET' }), s.f));
    ok(x.status === 405, 'GG6 GET: 405');
    x = await t(llamar('/otra', { headers: { 'x-videos-llave': LL } }));
    ok(x.status === 404, 'GG6 otra ruta: 404');
    x = await t(llamar('/pasada', { headers: { 'x-videos-llave': LL }, body: JSON.stringify({ ya: true, relleno: 'x'.repeat(3000) }) }));
    ok(x.status === 413, 'GG6 un cuerpo de más de 2 KB: 413');
    x = await t(llamar('/pasada', { headers: { 'x-videos-llave': LL }, body: '{"ahora":"2031-03-01T03:00:00Z"}' }));
    ok(x.status === 400, 'GG6 en el real, «ahora» en el cuerpo: 400');
    x = await t(llamar('/pasada', { headers: { 'x-videos-llave': LL }, body: '{"ya":true}' }));
    ok(x.status === 200 && JSON.parse(x.b).ok, 'GG6 con la llave y «ya»: una pasada', x.b);
    ok(textos.every(b => !b.includes(LL) && !b.includes(SEC)), 'GG6 ninguna respuesta lleva la llave ni la clave');
  } finally { delete globalThis.Deno; Object.assign(process.env, ENV0); }

  console.log('Los archivos');
  const esq = leerArchivo('servidor/esquema.sql'), msql = leerArchivo('servidor/mesa.sql'), fir = leerArchivo('servidor/funciones/firmar.ts');
  const vid = leerArchivo('servidor/funciones/videos.ts'), tar = leerArchivo('servidor/videos-tarea.sql');
  ok(VIDEO_TOPE === 524288000 && esq.includes(`('videos', 'videos', false, ${VIDEO_TOPE},`) && (esq.match(/524288000/g) || []).length >= 3 && msql.includes('524288000'),
    'GG7 el tope de un vídeo, 500 MB (524 288 000 bytes), el mismo en el almacén, la columna, el registro y tools/web.mjs');
  ok(/grant select \(video\) on public\.publicaciones to authenticated/.test(esq) && !/publicaciones/.test(leerArchivo('servidor/videos-pruebas.sql')),
    'GG7 la columna y su permiso van en esquema.sql (cada `esquema` rehace los permisos por columna)');
  ok(!/delete\s+from\s+storage\.objects/i.test(esq + msql + vid + tar + leerArchivo('tools/web.mjs')), 'GG7 nunca se borra un archivo con SQL (no borraría el archivo): solo por la API de Storage');
  ok(/videos: 3600/.test(fir) && /RUTA_VIDEO/.test(fir) && /publicaciones\?select=video&visible=is\.true/.test(fir) && /PERMITIDO = \(o: string \| null\) => !!o && \(o === 'https:\/\/clientes\.uribevisuals\.studio'/.test(fir),
    'GG7 firmar: los vídeos una hora, su ruta de tres partes, solo lo de una fila visible, y solo para el portal (Kevin firma con su sesión)');
  ok(/v_archivo constant integer := (1[0-9]|[2-9][0-9]);/.test(msql) && /grant execute on function public\.mesa_videos_pendientes\(jsonb\), public\.mesa_videos_hecho\(jsonb\) to service_role;/.test(msql)
    && /revoke all on function public\.mesa_videos_pendientes\(jsonb\), public\.mesa_videos_hecho\(jsonb\) from public, anon, authenticated, service_role;/.test(msql),
    'GG7 mesa.sql esquema 10 o posterior (11 desde D-648): las dos funciones del borrado, solo para la función (service_role)');
  ok(!/x-videos-llave', '[A-Za-z0-9_-]{32}/.test(tar) && /vault\.decrypted_secrets/.test(tar) && /'0 2,3 \* \* \*'/.test(tar), 'GG7 la tarea: a las 02:00 y 03:00 UTC, la llave leída de Vault (nunca en la orden)');
  ordenesSinRed();
}

// Las órdenes con un .env inventado y la red cortada: en el real, sin --si, solo dicen lo que harían, sin pedir nada.
const STUB = `let n = 0; globalThis.fetch = async () => { n++; throw new Error('sin red en esta prueba'); };
  process.on('exit', () => process.stdout.write('\\n@@RED@@' + n + '\\n'));`;
function ordenesSinRed() {
  console.log('Las órdenes de tools/web.mjs, sin red');
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'videos-sin-red-')));   // su ruta real: en el Mac /var es /private/var (lección M6-31)
  try {
    cpSync(join(RAIZ, 'tools'), join(dir, 'tools'), { recursive: true });
    cpSync(join(RAIZ, 'servidor'), join(dir, 'servidor'), { recursive: true });
    const ENV = join(dir, '.env');
    writeFileSync(ENV, '# .env inventado de la prueba de los vídeos\n');
    chmodSync(ENV, 0o600);
    const base = { SUPABASE_REF: 'realinventado0001', SUPABASE_PRUEBAS_REF: 'pruebasinventado01', SUPABASE_ACCESS_TOKEN: 'token-inventado-' + RUN, SUPABASE_REAL_TOKEN: 'token-inventado-' + RUN,
      SUPABASE_PUBLICA: 'sb_publishable_inventada', SUPABASE_PRUEBAS_PUBLICA: 'sb_publishable_inventada', SUPABASE_SECRETA: 'sb_secret_inventada', SUPABASE_PRUEBAS_SECRETA: 'sb_secret_inventada',
      VIDEOS_PRUEBAS_LLAVE: '', VIDEOS_REAL_LLAVE: '' };
    const orden = (args, env = {}) => {
      let out = '', codigo = 0;
      try { out = execFileSync(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(STUB), join(dir, 'tools', 'web.mjs'), ...args], { encoding: 'utf8', env: { ...process.env, ...base, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); }
      catch (e) { out = String(e.stdout || '') + String(e.stderr || ''); codigo = e.status || 1; }
      const m = out.match(/@@RED@@(\d+)/);
      return { out: out.replace(/\n?@@RED@@\d+\n?/, '\n'), codigo, red: m ? +m[1] : -1 };
    };
    let o = orden(['videos', 'real']);
    ok(o.codigo === 0 && /haria/.test(o.out) && /500 MB/.test(o.out) && /esquema 10/.test(o.out) && o.red === 0 && !/VIDEOS_REAL_LLAVE=/.test(readFileSync(ENV, 'utf8')),
      'GG8 videos real sin --si: dice lo que haría (también el tope global), sin red y sin crear la llave', o.out);
    o = orden(['videos', 'real', 'probar']);
    ok(o.codigo === 0 && /haria/.test(o.out) && o.red === 0, 'GG8 videos real probar sin --si: solo lo dice', o.out);
    o = orden(['videos', 'real', 'quitar']);
    ok(o.codigo === 0 && /haria/.test(o.out) && /tarea mesa-videos/.test(o.out) && o.red === 0, 'GG8 videos real quitar sin --si: solo lo dice (también que antes mira la tarea), sin red', o.out);
    o = orden(['videos-tarea', 'real', 'si']);
    ok(o.codigo !== 0 && /falta VIDEOS_REAL_LLAVE/.test(o.out) && o.red === 0, 'GG8 videos-tarea real si sin la llave: no sigue y dice qué falta', o.out);
    const LL = 'Ll' + randomBytes(24).toString('base64url');
    OCULTAR.push(LL);
    o = orden(['videos-tarea', 'real', 'si'], { VIDEOS_REAL_LLAVE: LL });
    ok(o.codigo === 0 && /haria/.test(o.out) && /02:00 y 03:00 UTC/.test(o.out) && !o.out.includes(LL) && o.red === 0, 'GG8 videos-tarea real si sin --si: lo dice, sin la llave en la salida', o.out);
    o = orden(['videos-tarea', 'real']);
    ok(o.codigo !== 0 && /«si» o «no»/.test(o.out), 'GG8 videos-tarea sin si/no: no sigue');
    o = orden(['videos', 'real', 'raro']);
    ok(o.codigo !== 0 && o.red === 0, 'GG8 videos con algo raro: no sigue');
    o = orden(['videos', 'pruebas'], { SUPABASE_PRUEBAS_REF: 'realinventado0001' });
    ok(o.codigo !== 0 && /es el real/.test(o.out) && o.red === 0, 'GG8 si el de pruebas es el real: no sigue');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// ---- 2. Contra el proyecto de pruebas --------------------------------------------------------------------------------------
let P, S, T0;
const A = { id: 'video-norte', nombre: 'Cliente Video Norte', handle: 'video.norte' };
const B = { id: 'video-sur', nombre: 'Cliente Video Sur', handle: 'video.sur' };
const CORREO = { a: 'ana@videos-pruebas.test', b: 'bea@videos-pruebas.test', o: 'mira@videos-pruebas.test', k: 'kevin@videos-pruebas.test' };
const CLAVE = 'Vp-' + randomBytes(16).toString('hex');
const sha = t => createHash('sha256').update(t).digest('hex');
const pid = t => sha(t + RUN).slice(0, 16);
const nombre = (p, ext = 'mp4') => `${p}/${RUN}-${randomBytes(3).toString('hex')}.${ext}`;
const MP4 = n => { const b = Buffer.alloc(n, 7); b.write('\0\0\0\x18ftypisom', 0, 'latin1'); return b; };
const TOPE_PEQ = 1048576;
const BUCKET_PEQ = 'videos-tope-' + RUN;
let TAREA = false, EXT_PUESTAS = false, AVISOS_TAREA = false, PRUEBAS_MARCA_QUITADA = false, QUITADA_FN = false;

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
function web(args, env = {}) {
  try { return { ok: true, out: execFileSync(process.execPath, [WEB, args[0], 'pruebas', ...args.slice(1)], { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }) }; }
  catch (e) { return { ok: false, out: tapar(String(e.stdout || '') + String(e.stderr || e.message)) }; }
}
const lit = v => "'" + String(v).replace(/'/g, "''") + "'";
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
// Storage, con una sesión (o sin ella, con la clave pública) o con la clave secreta.
const hdr = tk => tk === 'secreta' ? cab(S) : cab(P.publica, tk || undefined);
const subir = (tk, ruta, bytes, tipo = 'video/mp4', upsert = false, bucket = 'videos') =>
  pedir(`${P.url}/storage/v1/object/${bucket}/${ruta}`, { method: 'POST', headers: { ...hdr(tk), 'Content-Type': tipo, 'x-upsert': upsert ? 'true' : 'false' }, body: new Uint8Array(bytes) });
const borrarCon = (tk, rutas, bucket = 'videos') => pedir(`${P.url}/storage/v1/object/${bucket}`, { method: 'DELETE', headers: { ...hdr(tk), 'Content-Type': 'application/json' }, body: { prefixes: rutas } });
const firmarSesion = (tk, ruta) => pedir(`${P.url}/storage/v1/object/sign/videos/${ruta}`, { method: 'POST', headers: { ...hdr(tk), 'Content-Type': 'application/json' }, body: { expiresIn: 600 } });
const firmarFn = (tk, bucket, rutas) => pedir(`${P.url}/functions/v1/firmar`, { method: 'POST', headers: { ...cab(P.publica, tk || undefined), 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:10541' }, body: { bucket, rutas } });
const existen = async rutas => new Set((await sql(`select name from storage.objects where bucket_id = 'videos' and name in (${rutas.map(lit).join(', ') || "''"})`)).map(x => x.name));
const b64 = t => Buffer.from(t).toString('base64');
// TUS (subir por partes): crear y, si se pide, mandar los bytes (de una vez: son pocos).
async function tusCrear(tk, bucket, ruta, largo, tipo = 'video/mp4') {
  const r = await fetch(`${P.url}/storage/v1/upload/resumable`, { method: 'POST', headers: { ...hdr(tk), 'Tus-Resumable': '1.0.0', 'Upload-Length': String(largo), 'x-upsert': 'false',
    'Upload-Metadata': `bucketName ${b64(bucket)},objectName ${b64(ruta)},contentType ${b64(tipo)}` } });
  const t = await r.text();
  return { status: r.status, donde: r.headers.get('location'), text: t };
}
async function tusMandar(tk, donde, bytes) {
  const r = await fetch(donde, { method: 'PATCH', headers: { ...hdr(tk), 'Tus-Resumable': '1.0.0', 'Upload-Offset': '0', 'Content-Type': 'application/offset+octet-stream' }, body: bytes });
  await r.text();
  return r.status;
}
const tusQuitar = (tk, donde) => fetch(donde, { method: 'DELETE', headers: { ...hdr(tk), 'Tus-Resumable': '1.0.0' } }).then(r => r.text().then(() => r.status)).catch(() => 0);

const pub = (c, p, o) => ({ cliente_id: c, pid: p, mes: o.mes || '2026-12', orden: o.orden || 0, tipo: o.tipo || 'reel', nombre: o.nombre || 'Reel de prueba', fecha: '2026-12-10T12:00:00Z',
  caption: '', imagenes: [], estado: o.estado || 'por_aprobar', version: sha(p + (o.v || '')), visible: o.visible !== false, ...(o.video !== undefined ? { video: o.video } : {}) });
const ref = (ruta, extra = {}) => ({ ruta, peso: 64, tipo: ruta.endsWith('.mov') ? 'video/quicktime' : 'video/mp4', duracion: 12.5, ancho: 1080, alto: 1920, ...extra });

async function limpiar() {
  // archivos de los clientes inventados (de esta pasada y de una anterior que no terminara)
  const quedan = (await sql(`select name from storage.objects where bucket_id = 'videos' and (name like 'video-norte/%' or name like 'video-sur/%')`)).map(x => x.name);
  for (let i = 0; i < quedan.length; i += 100) await borrarCon('secreta', quedan.slice(i, i + 100));
  await sql(`select set_config('portal.desde_videos', '1', true); delete from public.videos where cliente_id in ('video-norte', 'video-sur');`);
  const peq = (await sql(`select id from storage.buckets where id like 'videos-tope-%'`)).map(x => x.id);
  for (const b of peq) {
    const l = (await sql(`select name from storage.objects where bucket_id = ${lit(b)}`)).map(x => x.name);
    if (l.length) await borrarCon('secreta', l, b);
    await pedir(`${P.url}/storage/v1/bucket/${b}`, { method: 'DELETE', headers: cab(S) });
  }
  await rest(P, `clientes?id=in.(${A.id},${B.id})`, { method: 'DELETE', apikey: S });
  await rest(P, `clientes_borrados?id=in.(${A.id},${B.id})`, { method: 'DELETE', apikey: S });
  for (const c of Object.values(CORREO)) {
    const u = await usuarioPorCorreo(P, c).catch(() => null);
    if (u) { await rest(P, `duenos?user_id=eq.${u.id}`, { method: 'DELETE', apikey: S }); await pedir(`${P.url}/auth/v1/admin/users/${u.id}`, { method: 'DELETE', headers: cab(S) }); }
  }
}

async function conRed() {
  P = proyecto('pruebas');
  S = P.secreta;
  if (!P.publica || !S) throw new Fallo('faltan las claves pública y secreta del proyecto de pruebas en .env');
  const { conCodigo } = await import('./codigo-app.mjs');
  console.log(`Los vídeos contra el proyecto de pruebas ${P.ref}`);
  const [pre] = await sql(`select coalesce((select (to_jsonb(a) ->> 'esquema')::integer from mesa.ajustes a where a.id), 0) as esquema, to_regclass('public.videos') is not null as registro,
    to_regclass('mesa.videos_pruebas') is not null as marca, (select id from mesa.actividad order by id desc limit 1) as act,
    exists (select 1 from pg_extension where extname = 'pg_cron') as cron, exists (select 1 from pg_extension where extname = 'pg_net') as net`);
  if (+pre.esquema < 10 || !pre.registro || !pre.marca) throw new Fallo('antes: node tools/web.mjs mesa pruebas, videos pruebas y funciones pruebas');
  T0 = pre.act || 0;
  const LLAVE = clave('VIDEOS_PRUEBAS_LLAVE');
  if (!LLAVE) throw new Fallo('falta VIDEOS_PRUEBAS_LLAVE en .env: antes, node tools/web.mjs videos pruebas');
  OCULTAR.push(LLAVE);
  await limpiar();

  const ua = await usuario(CORREO.a), ub = await usuario(CORREO.b), uo = await usuario(CORREO.o), uk = await usuario(CORREO.k);
  for (const [t, filas] of [['clientes', [A, B]], ['duenos?on_conflict=user_id', [{ user_id: uk }]],
    ['miembros', [{ user_id: ua, cliente_id: A.id, nombre: 'Ana Norte', observa: false }, { user_id: ub, cliente_id: B.id, nombre: 'Bea Sur', observa: false },
      { user_id: uo, cliente_id: A.id, nombre: 'Mira', observa: true }, { user_id: uo, cliente_id: B.id, nombre: 'Mira', observa: true }]]]) {
    const r = await rest(P, t, { method: 'POST', apikey: S, body: filas, prefer: t.startsWith('duenos') ? 'resolution=ignore-duplicates' : undefined });
    if (!r.ok) throw new Fallo(`no se pudo sembrar ${t}: ${r.text}`);
  }
  const ka = await entrar(CORREO.a), kb = await entrar(CORREO.b), ko = await entrar(CORREO.o), kk = (await conCodigo(P, await entrar(CORREO.k))).access_token;
  OCULTAR.push(ka, kb, ko, kk);
  const KV = (ruta, o = {}) => rest(P, 'videos', { method: 'POST', token: kk, body: { ruta, cliente_id: ruta.split('/')[0], pub: o.pub || 'pub-' + ruta.split('/')[1], mes: o.mes || MES_HOY, ...(o.peso !== undefined ? { peso: o.peso } : { peso: 64 }) }, prefer: 'return=representation' });
  const KP = filas => rest(P, 'publicaciones?on_conflict=cliente_id,pid', { method: 'POST', token: kk, body: filas, prefer: 'resolution=merge-duplicates,return=minimal' });

  // ---- El almacén: quién sube, cambia y borra (D-595)
  console.log('El almacén');
  const VA = nombre('video-norte/pa1'), VAH = nombre('video-norte/pah'), VS = nombre('video-norte/ps'), VC = nombre('video-norte/pc', 'mov'), VB = nombre('video-sur/pb1');
  let r = await subir(kk, VA, MP4(64));
  ok(r.ok, 'GG10 Kevin sube un vídeo con su sesión', r.text);
  for (const [ruta, tipo] of [[VAH, 'video/mp4'], [VS, 'video/mp4'], [VC, 'video/quicktime'], [VB, 'video/mp4']]) { r = await subir(kk, ruta, MP4(64), tipo); if (!r.ok) throw new Fallo('no se pudo subir ' + ruta + ': ' + r.text); }
  r = await subir(kk, VA, MP4(80), 'video/mp4', true);
  ok(!r.ok && (await existen([VA])).has(VA), 'GG10 ni Kevin cambia un vídeo ya subido (cambiar es subir otro, con otro nombre)', r.text);
  r = await subir(kk, `video-norte/${RUN}.mp4`, MP4(64));
  ok(!r.ok, 'GG10 ni sube con una ruta que no es <cliente>/<publicación>/<nombre>', r.text);
  r = await subir(kk, `video-norte/PA1/${RUN}.mp4`, MP4(64));
  ok(!r.ok, 'GG10 ni con mayúsculas en la ruta', r.text);
  r = await subir(kk, nombre('video-norte/pt'), MP4(64), 'text/plain');
  ok(!r.ok, 'GG10 ni algo que no es MP4 ni MOV', r.text);
  r = await subir(kk, `video-norte/pj/${RUN}.jpg`, MP4(64), 'video/mp4');
  ok(!r.ok, 'GG10 ni un nombre que no acaba en .mp4 o .mov', r.text);
  r = await borrarCon(kk, [VA]);
  ok((await existen([VA])).has(VA), 'GG10 Kevin no borra con su sesión (lo borra el servidor)', r.text);
  for (const [tk, quien] of [[ka, 'un miembro'], [ko, 'la cuenta que solo mira'], ['', 'sin sesión']]) {
    r = await subir(tk, nombre('video-norte/px'), MP4(64));
    ok(!r.ok, `GG11 ${quien} no sube`, r.text);
    r = await subir(tk, VA, MP4(80), 'video/mp4', true);
    ok(!r.ok, `GG11 ${quien} no cambia uno que hay`, r.text);
    r = await borrarCon(tk, [VA, VB]);
    const e = await existen([VA, VB]);
    ok(e.has(VA) && e.has(VB), `GG11 ${quien} no borra`, r.text);
    r = await pedir(`${P.url}/storage/v1/object/list/videos`, { method: 'POST', headers: { ...hdr(tk), 'Content-Type': 'application/json' }, body: { prefix: 'video-norte/pa1', limit: 100 } });
    ok(!r.ok || (Array.isArray(r.json) && r.json.length === 0), `GG11 ${quien} no lista el almacén`, r.text);
    r = await firmarSesion(tk, VA);
    ok(!r.ok || !(r.json && r.json.signedURL), `GG11 ${quien} no firma por su cuenta (solo por \`firmar\`)`, r.text);
    r = await fetch(`${P.url}/storage/v1/object/authenticated/videos/${VA}`, { headers: hdr(tk) });
    ok(!r.ok, `GG11 ${quien} no lo baja`, String(r.status)); await r.body?.cancel();
  }
  // TUS: Kevin sube por partes; un miembro, no
  const VT = nombre('video-norte/pt');
  let t = await tusCrear(kk, 'videos', VT, 64);
  let st = t.donde ? await tusMandar(kk, t.donde, MP4(64)) : 0;
  ok(t.status === 201 && st === 204 && (await existen([VT])).has(VT), 'GG12 Kevin sube por partes (TUS, como lo hará la Mesa)', `${t.status} ${st} ${t.text}`);
  t = await tusCrear(ka, 'videos', nombre('video-norte/pu'), 64);
  st = t.donde ? await tusMandar(ka, t.donde, MP4(64)) : 0;
  ok(!(t.status === 201 && st === 204), 'GG12 un miembro no sube por partes', `${t.status} ${st}`);
  t = await tusCrear(kk, 'videos', nombre('video-norte/pt'), 64, 'text/plain');
  st = t.donde ? await tusMandar(kk, t.donde, Buffer.alloc(64)) : 0;
  ok(!(t.status === 201 && st === 204), 'GG12 ni por partes algo que no es MP4 ni MOV', `${t.status} ${st}`);

  // ---- El tope (D-595): el almacén, 500 MB; con un almacén pequeño se prueba que el límite manda (el plan de pruebas no deja 500 MB)
  console.log('El tope');
  const [bk] = await sql(`select file_size_limit, allowed_mime_types, public from storage.buckets where id = 'videos'`);
  ok(bk && +bk.file_size_limit === VIDEO_TOPE && JSON.stringify(bk.allowed_mime_types) === '["video/mp4","video/quicktime"]' && bk.public === false,
    'GG13 el almacén videos: privado, 500 MB, solo MP4 y MOV', bk);
  await sql(`insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values (${lit(BUCKET_PEQ)}, ${lit(BUCKET_PEQ)}, false, ${TOPE_PEQ}, array['video/mp4', 'video/quicktime'])`);
  r = await subir('secreta', `video-norte/tope/${RUN}-justo.mp4`, MP4(TOPE_PEQ), 'video/mp4', false, BUCKET_PEQ);
  ok(r.ok, 'GG13 en el tope justo, entra', r.text);
  r = await subir('secreta', `video-norte/tope/${RUN}-mas.mp4`, MP4(TOPE_PEQ + 1), 'video/mp4', false, BUCKET_PEQ);
  ok(!r.ok, 'GG13 un byte más, no (ni con la clave secreta)', r.text);
  t = await tusCrear('secreta', BUCKET_PEQ, `video-norte/tope/${RUN}-tus.mp4`, TOPE_PEQ + 1);
  ok(t.status >= 400, 'GG13 por partes, uno que dice pesar un byte más no se empieza (sin mandar nada)', `${t.status} ${t.text}`);
  if (t.donde) await tusQuitar('secreta', t.donde);
  const g = await gestion(`projects/${P.ref}/config/storage`);
  const global = g.ok && g.json && +g.json.fileSizeLimit;
  if (global >= VIDEO_TOPE) {
    t = await tusCrear(kk, 'videos', nombre('video-norte/pg'), VIDEO_TOPE);
    ok(t.status === 201, 'GG13 un vídeo de 500 MB justos se empieza', `${t.status} ${t.text}`);
    if (t.donde) await tusQuitar(kk, t.donde);
    t = await tusCrear(kk, 'videos', nombre('video-norte/pg'), VIDEO_TOPE + 1);
    ok(t.status >= 400, 'GG13 uno de 500 MB y un byte, no', `${t.status} ${t.text}`);
    if (t.donde) await tusQuitar(kk, t.donde);
  } else saltadas.push(`los 500 MB de verdad (el tope global de pruebas es ${Math.round(global / 1048576)} MB: el límite se probó con el almacén pequeño)`);

  // ---- El registro (D-596)
  console.log('El registro');
  r = await KV(VA, { pub: 'pa1' });
  const fila = Array.isArray(r.json) ? r.json[0] : null;
  ok(r.ok && fila && fila.subido && Math.abs(Date.parse(fila.subido) - Date.now()) < 120000 && fila.quitado === null && fila.borrado === null, 'GG14 Kevin apunta un vídeo: la hora la pone el servidor', r.text);
  for (const ruta of [VAH, VS, VC, VB, VT]) { r = await KV(ruta); if (!r.ok) throw new Fallo('no se pudo apuntar ' + ruta + ': ' + r.text); }
  r = await rest(P, 'videos', { method: 'POST', token: kk, body: { ruta: nombre('video-norte/pz'), cliente_id: 'video-norte', pub: 'pz', mes: '2026-12', subido: '2001-01-01T00:00:00Z' } });
  ok(!r.ok, 'GG14 ni la hora de subida ni el borrado los pone Kevin', r.text);
  r = await rest(P, `videos?ruta=eq.${encodeURIComponent(VA)}`, { method: 'PATCH', token: kk, body: { borrado: '2001-01-01T00:00:00Z' } });
  ok(!r.ok, 'GG14 Kevin no marca un vídeo como borrado', r.text);
  const VX = nombre('video-norte/px'), VXS = nombre('video-sur/px');
  for (const ruta of [VX, VXS]) { r = await subir(kk, ruta, MP4(64)); if (!r.ok) throw new Fallo('no se pudo subir ' + ruta + ': ' + r.text); }
  for (const [cambio, que, motivo] of [[{ ruta: VXS, cliente_id: 'video-norte' }, 'una ruta de otro cliente', /23514/], [{ mes: '2026-13' }, 'un mes que no existe', /23514/],
    [{ peso: VIDEO_TOPE + 1 }, 'más de 500 MB', /23514/], [{ ruta: 'video-norte/pa1/x.webm' }, 'otro tipo de archivo', /23514/],
    [{ ruta: 'video-norte/./x.mp4' }, 'un trozo «.» en la ruta', /23514/], [{ ruta: 'video-norte/../x.mp4' }, 'un trozo «..» en la ruta', /23514/],
    [{ mes: MES_CORTE }, `un mes que la regla ya borra (${MES_CORTE})`, /ya no guarda vídeos/], [{ ruta: nombre('video-norte/pn') }, 'un vídeo que no está en el almacén', /no está en el almacén/]]) {
    r = await rest(P, 'videos', { method: 'POST', token: kk, body: { ruta: VX, cliente_id: 'video-norte', pub: 'px', mes: MES_HOY, peso: 64, ...cambio } });
    ok(!r.ok && motivo.test(r.text || ''), `GG14 el registro no acepta ${que}`, r.text);
  }
  r = await KV(VX, { pub: 'px' });
  ok(r.ok, 'GG14 y el mismo, bien, sí', r.text);
  r = await rest(P, `videos?ruta=eq.${encodeURIComponent(VX)}`, { method: 'PATCH', token: kk, body: { mes: MES_CORTE }, prefer: 'return=representation' });
  ok(!r.ok && /ya no guarda vídeos/.test(r.text || ''), 'GG14 ni se mueve a un mes que la regla ya borra (con una sesión no se hace que se borre)', r.text);
  r = await rest(P, `videos?ruta=eq.${encodeURIComponent(VX)}`, { method: 'PATCH', token: kk, body: { mes: mesMenos(MES_HOY, 1) }, prefer: 'return=representation' });
  ok(r.ok && r.json[0].mes === mesMenos(MES_HOY, 1), 'GG14 a un mes que se queda, sí (la Mesa mueve un reel)', r.text);
  await borrarCon('secreta', [VX, VXS]);
  await sql(`select set_config('portal.desde_videos', '1', true); delete from public.videos where ruta in (${lit(VX)}, ${lit(VXS)});`);
  const patchQ = (ruta, quitado) => rest(P, `videos?ruta=eq.${encodeURIComponent(ruta)}`, { method: 'PATCH', token: kk, body: { quitado }, prefer: 'return=representation' });
  r = await patchQ(VS, '2001-01-01T00:00:00Z');
  const q1 = r.json && r.json[0] && r.json[0].quitado;
  ok(r.ok && q1 && Math.abs(Date.parse(q1) - Date.now()) < 120000, 'GG15 quitar un vídeo: la hora es la del servidor', r.text);
  await espera(1100);
  r = await patchQ(VS, '2002-01-01T00:00:00Z');
  ok(r.ok && r.json[0].quitado === q1, 'GG15 quitarlo otra vez no mueve su hora (los dos días cuentan desde la primera)', r.text);
  r = await patchQ(VS, null);
  ok(r.ok && r.json[0].quitado === null, 'GG15 vaciarlo lo devuelve (un «Deshacer»)', r.text);
  for (const [tk, quien] of [[ka, 'un miembro'], [ko, 'la cuenta que solo mira']]) {
    r = await rest(P, 'videos?select=ruta', { token: tk });
    ok(!r.ok || (Array.isArray(r.json) && r.json.length === 0), `GG16 ${quien} no ve el registro`, r.text);
    r = await rest(P, 'videos', { method: 'POST', token: tk, body: { ruta: nombre('video-norte/pw'), cliente_id: 'video-norte', pub: 'pw', mes: '2026-12' } });
    ok(!r.ok, `GG16 ${quien} no apunta`, r.text);
    r = await rest(P, `videos?ruta=eq.${encodeURIComponent(VA)}`, { method: 'PATCH', token: tk, body: { quitado: '2026-12-01T00:00:00Z' }, prefer: 'return=representation' });
    ok(!r.ok || (Array.isArray(r.json) && r.json.length === 0), `GG16 ${quien} no quita`, r.text);
  }

  // ---- La columna y quién ve qué (D-596)
  console.log('La columna y firmar');
  const PA1 = pid('a1'), PAH = pid('ah'), PCA = pid('ca'), PCB = pid('cb'), PB1 = pid('b1'), PF = pid('f');
  r = await KP([pub(A.id, PA1, { video: ref(VA) }), pub(A.id, PAH, { orden: 1, visible: false, video: ref(VAH) }), pub(A.id, PCA, { orden: 2, tipo: 'collab_reel', video: ref(VC) }),
    pub(A.id, PF, { orden: 3, tipo: 'foto', video: null })]);
  ok(r.ok, 'GG17 Kevin envía reels con su vídeo (una collab nombra el archivo de su cliente)', r.text);
  r = await KP([pub(B.id, PB1, { video: ref(VB) }), pub(B.id, PCB, { orden: 1, tipo: 'collab_reel', video: ref(VC) })]);
  if (!r.ok) throw new Fallo('no se pudieron enviar los de Sur: ' + r.text);
  for (const [v, que] of [[{ ...ref(VA), otra: 1 }, 'una clave de más'], [{ ...ref(VA), peso: 0 }, 'peso 0'], [{ ...ref(VA), peso: VIDEO_TOPE + 1 }, 'más de 500 MB'],
    [{ ...ref(VA), peso: 1.5 }, 'un peso con decimales'], [{ ...ref(VA), tipo: 'image/jpeg' }, 'otro tipo'], [{ ...ref(VA), ruta: 'video-norte/x.mp4' }, 'una ruta de dos partes'],
    [{ ...ref(VA), ruta: 'video-norte/a/b.webm' }, 'otro archivo'], [{ ...ref(VA), duracion: 'larga' }, 'una duración que no es un número'], [{ ...ref(VA), ancho: 0 }, 'ancho 0'],
    [{ ...ref(VA), alto: 1.5 }, 'un alto con decimales'], [[VA], 'una lista'], [{ peso: 64, tipo: 'video/mp4' }, 'sin ruta']]) {
    r = await KP([pub(A.id, PA1, { video: v })]);
    ok(!r.ok && /23514/.test(r.text || ''), `GG17 la columna no acepta ${que}`, r.text);
  }
  r = await KP([pub(A.id, PA1, { video: { ruta: VA, peso: 64, tipo: 'video/mp4', duracion: null, ancho: null, alto: null } })]);
  ok(r.ok, 'GG17 sin duración, ancho ni alto (la Mesa no supo leerlos), sí', r.text);
  r = await KP([pub(A.id, PA1, { video: ref(VA) })]);
  r = await rest(P, `publicaciones?select=pid,video&cliente_id=eq.${A.id}`, { token: ka });
  const vistas = r.ok && Array.isArray(r.json) ? Object.fromEntries(r.json.map(x => [x.pid, x.video && x.video.ruta])) : {};
  ok(r.ok && vistas[PA1] === VA && vistas[PCA] === VC && !(PAH in vistas), 'GG18 el cliente lee el vídeo de sus reels visibles (y nada de uno oculto)', r.text);
  const firmadas = async (tk, rutas = [VA, VAH, VS, VC, VB, VT]) => { const x = await firmarFn(tk, 'videos', rutas); return { r: x, u: (x.ok && x.json && x.json.urls) || {} }; };
  let f = await firmadas(ka);
  ok(f.r.ok && f.u[VA] && f.u[VC] && Object.keys(f.u).length === 2, 'GG18 firmar: Ana, solo lo de sus filas visibles (no el oculto, ni el sin enviar, ni el de Sur)', Object.keys(f.u));
  f = await firmadas(kb);
  ok(f.r.ok && f.u[VB] && f.u[VC] && Object.keys(f.u).length === 2, 'GG18 firmar: Bea, el suyo y el de la collab (que se subió desde Norte)', Object.keys(f.u));
  f = await firmadas(ko);
  ok(f.r.ok && f.u[VA] && f.u[VB] && f.u[VC] && Object.keys(f.u).length === 3, 'GG18 firmar: la cuenta que solo mira, los de los dos (nada oculto ni sin enviar)', Object.keys(f.u));
  f = await firmadas('');
  ok(f.r.status === 401, 'GG18 firmar sin sesión: 401', f.r.text);
  r = await firmarFn(ka, 'videos', ['video-norte/x.mp4']);
  ok(r.status === 400, 'GG18 firmar no acepta una ruta de vídeo con otra forma', r.text);
  r = await firmarFn(ka, 'fotos', [VA]);
  ok(r.status === 400, 'GG18 ni la ruta de un vídeo como foto', r.text);
  f = await firmadas(ka, [VA]);
  const url = f.u[VA];
  const tok = url && new URL(url).searchParams.get('token');
  const cl = tok ? JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString()) : {};
  ok(cl.exp - cl.iat === 3600, 'GG19 la dirección del cliente vale una hora', cl);
  r = url ? await fetch(url, { headers: { Range: 'bytes=0-15' } }) : null;
  const trozo = r ? Buffer.from(await r.arrayBuffer()) : Buffer.alloc(0);
  ok(r && r.status === 206 && trozo.length === 16 && trozo.equals(MP4(64).subarray(0, 16)), 'GG19 y se pide por trozos (el vídeo empieza sin bajarse entero)', r && r.status);
  r = await firmarSesion(kk, VS);
  const urlK = r.ok && r.json && r.json.signedURL ? `${P.url}/storage/v1${r.json.signedURL}` : '';
  const bytesK = urlK ? Buffer.from(await (await fetch(urlK)).arrayBuffer()) : Buffer.alloc(0);
  ok(urlK && bytesK.equals(MP4(64)), 'GG19 Kevin firma con su sesión, también uno sin enviar (para verlo en la Mesa)', r.text);
  r = await firmarFn(kk, 'videos', [VS]);
  ok(r.ok && !(r.json.urls || {})[VS], 'GG19 `firmar` no le da a Kevin lo que no ve un cliente (él firma con su sesión)', r.text);
  r = await rest(P, 'publicaciones?select=pid,enviada&pid=eq.' + PA1, { apikey: S });
  const env0 = r.json && r.json[0] && r.json[0].enviada;

  // ---- El borrado (D-597): la regla con el «hoy» movido, por la base (solo lee) y por la función
  console.log('El borrado');
  const pend = (ahora) => rest(P, 'rpc/mesa_videos_pendientes', { method: 'POST', apikey: S, body: { pasada: ahora ? { ahora } : {} } });
  const rutasDe = r => new Set(((r.json && r.json.lista) || []).map(x => x.ruta));
  const motivoDe = (r, ruta) => (((r.json && r.json.lista) || []).find(x => x.ruta === ruta) || {}).motivo;
  for (const [tk, quien] of [[ka, 'un miembro'], [kk, 'Kevin'], ['', 'sin sesión']]) {
    r = await rest(P, 'rpc/mesa_videos_pendientes', { method: 'POST', token: tk || undefined, body: { pasada: {} } });
    const r2 = await rest(P, 'rpc/mesa_videos_hecho', { method: 'POST', token: tk || undefined, body: { hecho: { fallo: 'otro' } } });
    ok(!r.ok && !r2.ok, `GG20 ${quien} no llama a las funciones del borrado (solo la función, con la clave secreta)`, r.text + ' · ' + r2.text);
  }
  const hoy = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const D0 = aLas4(hoy), M0 = mesMadrid(D0);
  const M1 = mesMenos(M0, 1), M2 = mesMenos(M0, 2), M3 = mesMenos(M0, 3);
  // los de antes (VA…VT) son del mes de su pasada: se quedan
  await sql(`select set_config('portal.desde_videos', '1', true); update public.videos set mes = ${lit(M0)} where cliente_id in ('video-norte', 'video-sur');`);
  const RM2 = nombre('video-norte/pm2'), RM3 = nombre('video-norte/pm3'), RM1 = nombre('video-norte/pm1'), RQ = nombre('video-norte/pq'), RQN = nombre('video-norte/pqn'), O1 = nombre('video-norte/po');
  const regSQL = (filas) => sql(`select set_config('portal.desde_videos', '1', true); insert into public.videos (ruta, cliente_id, pub, mes, peso) values ${filas.map(([ruta, mes]) =>
    `(${lit(ruta)}, ${lit(ruta.split('/')[0])}, ${lit('pub-' + ruta.split('/')[1])}, ${lit(mes)}, 64)`).join(', ')};`);
  const RM2B = nombre('video-norte/pm2b'), O2 = nombre('video-norte/po2'), O3 = nombre('video-norte/po3'), RARO = `video-norte/raro/IMG_${RUN}.MP4`;
  for (const ruta of [RM2, RM2B, RM1, RQ, RQN, O1, O2, O3]) { r = await subir(kk, ruta, MP4(100)); if (!r.ok) throw new Fallo('no se pudo subir ' + ruta + ': ' + r.text); }
  r = await subir('secreta', RARO, MP4(10));   // uno subido a mano desde el panel de Supabase (otro nombre, solo con la clave secreta)
  if (!r.ok) throw new Fallo('no se pudo subir el de nombre raro: ' + r.text);
  await regSQL([[RM2, M2], [RM2B, M2], [RM3, M3]]);
  for (const [ruta, mes] of [[RM1, M1], [RQ, M0], [RQN, M0]]) { r = await KV(ruta, { mes }); if (!r.ok) throw new Fallo('no se pudo apuntar ' + ruta + ': ' + r.text); }
  for (const ruta of [RQ, RQN]) await patchQ(ruta, '2026-01-01T00:00:00Z');
  const PM2 = pid('m2'), PQN = pid('qn'), PM2B = pid('m2b'), PO2 = pid('o2'), PO3 = pid('o3');
  r = await KP([pub(A.id, PM2, { orden: 4, mes: M2, video: ref(RM2) }), pub(A.id, PQN, { orden: 5, visible: false, video: ref(RQN) }),
    pub(A.id, PM2B, { orden: 6, mes: M0, video: ref(RM2B) }), pub(A.id, PO2, { orden: 7, video: ref(O2) }),
    pub(A.id, PO3, { orden: 8, mes: M2, video: ref(O3) })]);
  if (!r.ok) throw new Fallo('no se pudieron enviar los del borrado: ' + r.text);
  const envM2 = (await rest(P, 'publicaciones?select=enviada&pid=eq.' + PM2, { apikey: S })).json[0].enviada;
  // mañana: ni los quitados ni el huérfano tienen aún dos días
  r = await pend(new Date(Date.now() + 86400000).toISOString());
  let lr = rutasDe(r);
  ok(r.ok && r.json.ok && !lr.has(RQ) && !lr.has(O1) && !lr.has(VS) && !lr.has(VA), 'GG21 con menos de dos días, ni el quitado ni el huérfano', r.text);
  r = await pend(D0);
  lr = rutasDe(r);
  ok(r.ok && r.json.corte === M2 && motivoDe(r, RM2) === 'mes' && motivoDe(r, RM3) === 'mes', `GG21 a los tres días: los de ${M2} y antes (dos meses atrás), estén como estén y aunque no tengan archivo`, r.text);
  ok(!lr.has(RM1) && !lr.has(VA) && !lr.has(VS) && !lr.has(VC), `GG21 los de ${M1} y ${M0} se quedan (también lo no enviado)`, [...lr]);
  ok(motivoDe(r, RQ) === 'quitado' && !lr.has(RQN), 'GG21 el quitado que ya no nombra nadie, sí; el que nombra una fila (aunque oculta), no', r.text);
  ok(motivoDe(r, O1) === 'huerfano' && !lr.has(VT), 'GG21 el archivo sin registro, sí (huérfano); con registro, no', r.text);
  ok(!lr.has(RM2B), `GG21 uno de ${M2} que nombra una publicación de ${M0} se queda (la Mesa movió el reel sin cambiar su registro)`, [...lr]);
  ok(!lr.has(O2), 'GG21 uno sin registro que nombra una publicación de un mes que vale está en uso: se queda', [...lr]);
  ok(motivoDe(r, O3) === 'huerfano', `GG21 uno sin registro que solo nombra una publicación de ${M2} (ya no vale): sí`, r.text);
  ok(r.json.ok && !lr.has(RARO), 'GG21 un archivo con otro nombre (el del panel) ni sale ni para la lista', [...lr]);
  // una subida por partes a medias no está en el almacén: nunca sale como huérfana
  const VMED = nombre('video-norte/pmed');
  let tm = await tusCrear(kk, 'videos', VMED, 128);
  const stm = tm.donde ? await tusMandar(kk, tm.donde, MP4(128).subarray(0, 64)) : 0;
  const rm = await pend(D0);
  ok(tm.status === 201 && stm === 204 && !(await existen([VMED])).has(VMED) && rm.ok && !rutasDe(rm).has(VMED), 'GG21 una subida por partes a medias no está en el almacén ni sale en la lista', `${tm.status} ${stm}`);
  if (tm.donde) await tusQuitar(kk, tm.donde);
  // el cambio de mes de Madrid, y el tope de 500 por pasada
  const RB1 = nombre('video-norte/pb1'), RB2 = nombre('video-norte/pb2');
  await regSQL([[RB1, '2026-11'], [RB2, '2026-10']]);
  r = await pend('2026-12-31T22:30:00Z');
  ok(r.ok && r.json.corte === '2026-10' && rutasDe(r).has(RB2) && !rutasDe(r).has(RB1), 'GG22 el 31 de diciembre a las 23:30 de Madrid: aún se queda noviembre', r.text);
  r = await pend('2026-12-31T23:30:00Z');
  ok(r.ok && r.json.corte === '2026-11' && rutasDe(r).has(RB1), 'GG22 a las 00:30 del 1 de enero de Madrid (aún 31 en UTC): ya no (diciembre y enero se quedan)', r.text);
  await sql(`select set_config('portal.desde_videos', '1', true); delete from public.videos where ruta in (${lit(RB1)}, ${lit(RB2)});
    insert into public.videos (ruta, cliente_id, pub, mes) select 'video-norte/tope' || g || '/${RUN}.mp4', 'video-norte', 'tope' || g, ${lit(M3)} from generate_series(1, 520) g;`);
  r = await pend(D0);
  ok(r.ok && r.json.lista.length === 500 && r.json.mas === true, 'GG22 como mucho 500 por pasada (y dice que quedan más)', r.ok && { n: r.json.lista.length, mas: r.json.mas });
  await sql(`select set_config('portal.desde_videos', '1', true); delete from public.videos where ruta like 'video-norte/tope%';`);
  // en el real, la base no deja mover el «hoy»
  await sql(`drop table mesa.videos_pruebas;`);
  PRUEBAS_MARCA_QUITADA = true;
  r = await pend(D0);
  const r2 = await pend(new Date(Date.now() + 60000).toISOString());
  await sql(leerArchivo('servidor/videos-pruebas.sql'));
  PRUEBAS_MARCA_QUITADA = false;
  ok(r.ok && r.json.ok === false && r.json.error.codigo === 'forma' && r2.ok && r2.json.ok === true, 'GG23 sin la marca de pruebas, la pasada no mueve el «hoy» (un minuto, sí)', r.text);
  r = await rest(P, 'rpc/mesa_videos_hecho', { method: 'POST', apikey: S, body: { hecho: { borrados: [{ ruta: '../x.mp4', motivo: 'mes' }] } } });
  ok(r.ok && r.json.ok === false && r.json.error.codigo === 'forma', 'GG23 lo hecho con una ruta rara: no apunta nada', r.text);

  // La función de verdad: con la llave, a las 04:00 de Madrid del día movido
  const FN = `${P.url}/functions/v1/videos/pasada`;
  const llamar = async (cuerpo, h = {}) => { const x = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(cuerpo) }); const tx = await x.text(); let j = null; try { j = JSON.parse(tx); } catch { /* no */ } return { status: x.status, text: tx, json: j }; };
  let x = await llamar({ ahora: D0 });
  ok(x.status === 401, 'GG24 la función sin la llave: 401');
  const D0menos = new Date(Date.parse(D0) - 3600000).toISOString();
  x = await llamar({ ahora: D0menos }, { 'x-videos-llave': LLAVE });
  ok(x.status === 200 && x.json.nada && (await existen([RM2, RQ, O1])).size === 3, 'GG24 a las 03:00 de Madrid no borra nada', x.text);
  const [antes] = await sql(`select now() as t`);
  x = await llamar({ ahora: D0 }, { 'x-videos-llave': LLAVE });
  ok(x.status === 200 && x.json.ok && x.json.borrados.mes === 2 && x.json.borrados.quitados === 1 && x.json.borrados.huerfanos === 2, 'GG24 a las 04:00: 2 del mes, 1 quitado y 2 huérfanos', x.text);
  const quedanA = await existen([RM2, RQ, O1, RM1, RQN, VA, VAH, VS, VC, VB, VT, RM2B, O2, RARO]);
  ok(!quedanA.has(RM2) && !quedanA.has(RQ) && !quedanA.has(O1) && !(await existen([O3])).has(O3), 'GG24 fuera del almacén (por la API de Storage)', [...quedanA]);
  ok([RM1, RQN, VA, VAH, VS, VC, VB, VT, RM2B, O2, RARO].every(z => quedanA.has(z)), 'GG24 lo demás sigue: nada en uso se borra (ni el de otro nombre)', [...quedanA]);
  const [pas] = await sql(`select ultima >= ${lit(antes.t)}::timestamptz as nueva, bien = ultima as bien from mesa.videos_pasada where id`);
  ok(pas && pas.nueva === true && pas.bien === true, 'GG24 y deja la hora de la pasada (sin fallo, también «bien»)', pas);
  const reg = Object.fromEntries((await sql(`select ruta, borrado is not null as b from public.videos where ruta in (${[RM2, RM3, RQ, RM1, RQN, VS].map(lit).join(', ')})`)).map(z => [z.ruta, z.b]));
  ok(reg[RM2] && reg[RM3] && reg[RQ] && !reg[RM1] && !reg[RQN] && !reg[VS], 'GG25 el registro dice cuáles se borraron', reg);
  r = await rest(P, 'publicaciones?select=pid,video,enviada&pid=in.(' + PM2 + ',' + PA1 + ',' + PO3 + ')', { apikey: S });
  const pm = Object.fromEntries((r.json || []).map(z => [z.pid, z]));
  ok(pm[PM2] && pm[PM2].video === null && pm[PM2].enviada === envM2 && pm[PO3] && pm[PO3].video === null && pm[PA1] && pm[PA1].video && pm[PA1].enviada === env0,
    'GG25 la publicación de un vídeo borrado se queda sin él, sin contar como un envío (y las demás, igual)', pm);
  const act = await sql(`select tipo, detalle from mesa.actividad where id > ${T0} and tipo like 'videos_%' order by id`);
  const ab = act.find(z => z.tipo === 'videos_borrados');
  ok(ab && ab.detalle.mes === 2 && ab.detalle.quitados === 1 && ab.detalle.huerfanos === 2 && ab.detalle.referencias === 2 && ab.detalle.bytes === 400 && !JSON.stringify(ab.detalle).includes('video-norte'),
    'GG25 y deja su fila en la actividad (cuántos y cuánto pesaban los que salieron de verdad, no el registro sin archivo; nunca una ruta, que lleva el cliente)', act);
  x = await llamar({ ahora: D0 }, { 'x-videos-llave': LLAVE });
  ok(x.status === 200 && x.json.ok && x.json.borrados.mes + x.json.borrados.quitados + x.json.borrados.huerfanos === 0, 'GG25 la pasada siguiente ya no tiene nada que borrar', x.text);
  r = await rest(P, `videos?ruta=eq.${encodeURIComponent(RM2)}`, { method: 'PATCH', token: kk, body: { quitado: null } });
  ok(!r.ok, 'GG25 uno ya borrado no se toca', r.text);
  r = await rest(P, 'rpc/mesa_videos_hecho', { method: 'POST', apikey: S, body: { hecho: { fallo: 'almacen', pendientes: 3 } } });
  const af = (await sql(`select detalle from mesa.actividad where id > ${T0} and tipo = 'videos_fallo' order by id desc limit 1`))[0];
  ok(r.ok && r.json.ok && af && af.detalle.paso === 'almacen' && af.detalle.pendientes === 3, 'GG26 un fallo se apunta en la actividad (`videos_fallo`, para «Avisos» en el lote 8)', af);
  const [pf] = await sql(`select extract(epoch from now() - ultima)::int as hace, bien < ultima as bien_antes from mesa.videos_pasada where id`);
  ok(pf && pf.hace < 60 && pf.bien_antes === true, 'GG26 y su hora: «ultima» al día, «bien» se queda en la última sin fallo', pf);

  // ---- La tarea y las órdenes
  console.log('La tarea y las órdenes');
  let w = web(['videos', 'ver']);
  ok(w.ok && /"tope": 524288000/.test(w.out) && /"registro"/.test(w.out) && /"ultima_pasada": "\d{4}-\d\d-\d\d \d\d:\d\d; la última sin fallo/.test(w.out)
    && !w.out.includes('video-norte') && !w.out.includes(LLAVE), 'GG27 videos pruebas ver: cómo está y su última pasada, sin rutas ni llaves', w.out);
  w = web(['videos', 'probar']);
  ok(w.ok && /"ok": true/.test(w.out) && !w.out.includes(LLAVE), 'GG27 videos pruebas probar: una pasada ya, con «ya»', w.out);
  const tareaSi = () => {
    TAREA = true;
    w = web(['videos-tarea', 'si']);
    return sql(`select schedule, command from cron.job where jobname = 'mesa-videos'`).then(([job]) => {
      ok(w.ok && job && job.schedule === '0 2,3 * * *' && !job.command.includes(LLAVE) && !job.command.includes('sb_secret_') && /vault\.decrypted_secrets/.test(job.command) && /x-videos-llave/.test(job.command)
        && /2 de 2 secretos/.test(w.out), 'GG28 videos-tarea pruebas si: a las 02:00 y 03:00 UTC, la llave leída de Vault (no en la orden)', w.out);
    });
  };
  const tareaNo = async () => {
    w = web(['videos-tarea', 'no']);
    const [q] = await sql(`select (select count(*) from cron.job where jobname = 'mesa-videos')::int as job, (select count(*) from vault.secrets where name in ('mesa_videos_url', 'mesa_videos_llave'))::int as v`);
    ok(w.ok && q.job === 0 && q.v === 0, 'GG28 videos-tarea pruebas no: sin la tarea ni sus secretos', q);
    if (w.ok && q.job === 0) TAREA = false;
  };
  const ext = async () => (await sql(`select exists (select 1 from pg_extension where extname = 'pg_cron') as cron, exists (select 1 from pg_extension where extname = 'pg_net') as net`))[0];
  if (pre.cron && pre.net) {
    await tareaSi();
    w = web(['videos', 'quitar']);
    ok(!w.ok && /sigue puesta/.test(w.out), 'GG29 videos quitar con la tarea puesta: no sigue', w.out);
    await tareaNo();
    console.log('  (pruebas ya tenía pg_cron y pg_net)');
  } else if (!pre.cron && !pre.net) {
    w = web(['videos-tarea', 'si']);
    ok(!w.ok && /enciende antes la tarea de los avisos/.test(w.out), 'GG28 videos-tarea pruebas si sin pg_cron y pg_net: no hace nada y dice qué falta', w.out);
    TAREA = false;
    const deVerdad = (await sql(`select count(*)::int as n from mesa.avisos_aparatos where activo and endpoint not like '%/functions/v1/push-falso/%'`))[0].n;
    if (deVerdad) saltadas.push(`la tarea (pruebas tiene ${deVerdad} aparato(s) con avisos de verdad: no se enciende la tarea de los avisos, que les mandaría)`);
    else {
      w = web(['avisos']);
      ok(w.ok, 'GG28 antes, avisos pruebas (la función de los avisos y su llave)', w.out);
      AVISOS_TAREA = true; EXT_PUESTAS = true;
      w = web(['avisos-tarea', 'si']);
      const e1 = await ext();
      ok(w.ok && e1.cron && e1.net, 'GG28 avisos-tarea pruebas si: enciende pg_cron y pg_net', w.out);
      await tareaSi();
      w = web(['videos', 'quitar']);
      ok(!w.ok && /sigue puesta/.test(w.out), 'GG29 videos quitar con la tarea puesta: no sigue', w.out);
      await tareaNo();
      w = web(['avisos-tarea', 'no']);
      const e3 = await ext();
      ok(w.ok && !e3.cron && !e3.net, 'GG28 y, ya sin tareas, avisos-tarea no las apaga: pruebas, como estaba', e3);
      if (w.ok) AVISOS_TAREA = false;
      if (w.ok && !e3.cron && !e3.net) EXT_PUESTAS = false;
    }
  } else saltadas.push('la tarea (pruebas tiene solo una de pg_cron y pg_net)');
  w = web(['videos', 'quitar']);
  QUITADA_FN = true;
  x = await llamar({ ahora: D0 }, { 'x-videos-llave': LLAVE });
  ok(w.ok && /borrada/.test(w.out) && x.status === 404, 'GG29 videos pruebas quitar: la función y sus secretos fuera (el almacén y el registro se quedan)', w.out + ' · ' + x.status);
  w = web(['videos']);
  if (w.ok) QUITADA_FN = false;
  ok(w.ok && /rechazada \(401\)/.test(w.out) && /la de \.env, sin cambios/.test(w.out), 'GG29 y videos pruebas la vuelve a poner, con la misma llave de .env', w.out);

  // ---- Borrar un cliente borra también sus vídeos y su registro; el de una collab que nombra el otro cliente se queda
  w = web(['borrar-cliente', A.id]);
  const [bc] = await sql(`select array(select name from storage.objects where bucket_id = 'videos' and name like 'video-norte/%') as archivos,
    (select count(*) from public.videos where cliente_id = 'video-norte')::int as registro, (select count(*) from public.clientes where id = 'video-norte')::int as cliente,
    (select video ->> 'ruta' from public.publicaciones where cliente_id = 'video-sur' and pid = ${lit(PCB)}) as collab`);
  ok(w.ok && bc.archivos.length === 1 && bc.archivos[0] === VC && bc.collab === VC && bc.registro === 0 && bc.cliente === 0 && /"videos_de_collab_que_se_quedan": 1/.test(w.out),
    'GG30 borrar-cliente borra sus vídeos y su registro; el de una collab que nombra el otro cliente se queda (sin registro, lo borra su mes)', w.out + ' · ' + JSON.stringify(bc));
  const sur = await existen([VB]);
  ok(sur.has(VB), 'GG30 y los del otro cliente, intactos', [...sur]);
}

async function cerrar() {
  if (SIN_RED || !P) return;
  const paso = async (txt, f) => { try { await f(); } catch (e) { console.log(`  (al cerrar, ${txt}: ${ver(e.message || e)})`); } };
  if (PRUEBAS_MARCA_QUITADA) await paso('la marca de pruebas', () => sql(leerArchivo('servidor/videos-pruebas.sql')));
  if (TAREA) await paso('la tarea', async () => { web(['videos-tarea', 'no']); });
  if (AVISOS_TAREA) await paso('la tarea de los avisos', async () => { web(['avisos-tarea', 'no']); });
  if (EXT_PUESTAS) console.log('  (ojo: pg_cron y pg_net pueden haberse quedado encendidas en pruebas: node tools/web.mjs avisos-tarea pruebas no)');
  if (QUITADA_FN) await paso('la función', async () => { web(['videos']); });
  await paso('los datos inventados', limpiar);
  if (T0 !== undefined) await paso('la actividad', () => sql(`select set_config('mesa.poda', '1', true); delete from mesa.actividad a where a.id > ${T0} and a.usuario is null and a.tipo in ('videos_borrados', 'videos_fallo');`));
}

let cerrado = false;
const final = async () => { if (cerrado) return; cerrado = true; await cerrar(); console.log((saltadas.length ? `\nSin probar en esta pasada: ${saltadas.join('; ')}.` : '') + (fallos ? `\n${fallos} FALLO(S) de ${n}` : `\nTodo en orden: ${n} de ${n}`)); process.exit(fallos ? 1 : 0); };
process.on('SIGINT', () => { fallos++; console.log('\n(cortada: dejo pruebas como estaba)'); final(); });
(SIN_RED ? sinRed() : conRed())
  .catch(e => { fallos++; console.error(ver(e instanceof Fallo ? e.message : (e.stack || e))); })
  .finally(final);
