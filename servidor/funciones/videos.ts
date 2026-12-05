// Función `videos` de la Mesa (Supabase Edge Function, Deno, sin dependencias). Lote 7 de «Mesa 7.0» (D-597).
// El borrado de los vídeos de los reels (decisión de Kevin del 3/12/2026: «el mes actual y uno atrás»). La despierta cada día la
// tarea `mesa-videos` (servidor/videos-tarea.sql, pg_cron con pg_net) a las 02:00 y a las 03:00 UTC; solo hace algo a las 04:xx de
// Madrid (una de las dos, en invierno y en verano). Pregunta a la base qué borrar (`mesa_videos_pendientes`: los vídeos de un mes de
// dos meses atrás o antes, los quitados hace más de dos días que ya no nombra ninguna publicación y los archivos sin registro de más
// de dos días), los borra del almacén `videos` por la API de Storage con la clave secreta (nunca con SQL: no borraría el archivo) y
// le dice a la base lo que hizo (`mesa_videos_hecho`: el registro, la referencia del portal y la actividad, también si algo falló).
// Si un paso falla, lo que no se hizo vuelve a salir al día siguiente.
//   POST /functions/v1/videos/pasada   cabecera `x-videos-llave` = VIDEOS_LLAVE (una llave propia, en Vault: nunca la clave secreta
//                                      del proyecto, lección MS-8). Cuerpo, 2 KB como mucho: nada, `{}` o `{"ya": true}` (una pasada
//                                      ahora, a cualquier hora: `tools/web.mjs videos … probar`). En pruebas (VIDEOS_PRUEBAS=1),
//                                      también `"ahora": ISO` (la base solo la acepta si tiene `mesa.videos_pruebas`).
// Se despliega sin JWT (`verify_jwt` false). La base y el almacén, con la clave secreta nueva del proyecto (`sb_secret_…`, que
// Supabase pone en el entorno), en `apikey` y nunca como Bearer (D-280). Secretos (los pone `node tools/web.mjs videos`): VIDEOS_LLAVE
// y VIDEOS_PRUEBAS. Nunca, ni en una respuesta ni en un registro: una clave o el mensaje de un error (podría llevar una dirección).

const TE = new TextEncoder();
const env = (n: string): string => (typeof Deno !== 'undefined' ? (Deno.env.get(n) ?? '') : '').trim();
const nuevas = (n: string): string => { try { const v = JSON.parse(env(n) || '{}').default; return typeof v === 'string' ? v : ''; } catch { return ''; } };

export const BUCKET = 'videos';
export const HORA = 4;                          // las 04:xx de Madrid
export const TANDA = 100;                       // rutas por cada borrado del almacén
const MAX_CUERPO = 2 * 1024;
const LLAVE = /^[A-Za-z0-9_-]{32,128}$/;
const RUTA = /^[a-z0-9][a-z0-9-]{0,39}\/[a-z0-9][a-z0-9._-]{0,79}\/[a-z0-9][a-z0-9._-]{0,79}\.(mp4|mov)$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})$/;
const MOTIVOS = ['mes', 'quitado', 'huerfano'] as const;
type Motivo = typeof MOTIVOS[number];
export type Pendiente = { ruta: string; motivo: Motivo; peso: number | null };
export type Cfg = { url: string; secreta: string; llave: string; pruebas: boolean };
export type Pedir = (url: string, init: RequestInit) => Promise<Response>;

// deno-lint-ignore no-explicit-any
const objeto = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);

// Igual en tiempo constante (como en guardia.ts): las dos se resumen antes (mismo largo) y se comparan todos los bytes.
export async function igualSeguro(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', TE.encode(a)), crypto.subtle.digest('SHA-256', TE.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let d = a.length === b.length ? 0 : 1;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

// La hora (0 a 23) de Madrid en ese momento: pg_cron va en UTC.
export function horaMadrid(ms: number): number {
  const h = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', hourCycle: 'h23' }).format(new Date(ms));
  return Number(h);
}

// El cuerpo: en el real, solo `ya`; en pruebas, también `ahora`. Lo demás, un error de forma.
export function cuerpoDe(texto: string, pruebas: boolean): { ya: boolean; ahora?: string } | { error: string } {
  if (!texto.trim()) return { ya: false };
  let b: unknown;
  try { b = JSON.parse(texto); } catch { return { error: 'el cuerpo no es JSON' }; }
  if (!objeto(b)) return { error: 'el cuerpo es un objeto' };
  const deja = pruebas ? ['ya', 'ahora'] : ['ya'];
  const otras = Object.keys(b).filter((k) => !deja.includes(k));
  if (otras.length) return { error: `solo ${deja.join(' y ')}` };
  if (b.ya !== undefined && typeof b.ya !== 'boolean') return { error: 'ya: true o false' };
  if (b.ahora !== undefined && (typeof b.ahora !== 'string' || !ISO.test(b.ahora) || !Number.isFinite(Date.parse(b.ahora)))) return { error: 'ahora: una hora ISO' };
  return { ya: b.ya === true, ...(b.ahora ? { ahora: b.ahora as string } : {}) };
}

// Lo que da la base, comprobado: nada raro llega al almacén.
export function pendientesDe(d: unknown): { lista: Pendiente[]; mas: boolean } | null {
  if (!objeto(d) || d.ok !== true || !Array.isArray(d.lista)) return null;
  const lista: Pendiente[] = [];
  for (const x of d.lista) {
    if (!objeto(x) || typeof x.ruta !== 'string' || !RUTA.test(x.ruta) || !MOTIVOS.includes(x.motivo)) return null;
    lista.push({ ruta: x.ruta, motivo: x.motivo, peso: typeof x.peso === 'number' && Number.isFinite(x.peso) ? x.peso : null });
  }
  return { lista, mas: d.mas === true };
}

const json = (cuerpo: unknown, estado = 200) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const mal = (codigo: string, http: number, mensaje: string) => json({ ok: false, error: { codigo, http, mensaje } }, http);

// deno-lint-ignore no-explicit-any
async function rpc(cfg: Cfg, pedir: Pedir, fn: string, args: unknown): Promise<any> {
  const r = await pedir(`${cfg.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: cfg.secreta, 'Content-Type': 'application/json' },
    body: JSON.stringify(args), signal: AbortSignal.timeout(20000) });
  if (!r.ok) { await r.body?.cancel().catch(() => {}); throw new Error(`${fn}: ${r.status}`); }
  return await r.json();
}

// Borra una tanda del almacén. Un 200 es que ninguna de esas rutas queda; contesta con las que sí estaban (las que salieron ahora),
// para que la actividad sume el peso de lo borrado de verdad. Si no se puede leer esa lista, todas cuentan como borradas.
async function borrarTanda(cfg: Cfg, pedir: Pedir, rutas: string[]): Promise<Set<string> | null> {
  try {
    const r = await pedir(`${cfg.url}/storage/v1/object/${BUCKET}`, { method: 'DELETE',
      headers: { apikey: cfg.secreta, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: rutas }), signal: AbortSignal.timeout(30000) });
    if (!r.ok) { await r.body?.cancel().catch(() => {}); return null; }
    const d = await r.json().catch(() => null);
    const nombres = Array.isArray(d) ? d.map((x) => (objeto(x) && typeof x.name === 'string' ? x.name : '')).filter(Boolean) : [];
    // una lista vacía es que no estaba ninguna; otra forma (o sin nombres), que se borraron todas
    return Array.isArray(d) && (nombres.length || !d.length) ? new Set(nombres) : new Set(rutas);
  } catch { return null; }
}

// Una pasada. `ahoraMs` es la hora de la pasada (en pruebas, la que fija el cuerpo).
export async function pasada(cfg: Cfg, cuerpo: { ya: boolean; ahora?: string }, pedir: Pedir = fetch, ahoraMs = Date.now()): Promise<Response> {
  const ahora = cuerpo.ahora ? Date.parse(cuerpo.ahora) : ahoraMs;
  if (!cuerpo.ya && horaMadrid(ahora) !== HORA) return json({ ok: true, nada: 'no es la hora (las 04:00 de Madrid)' });
  const apuntar = (h: unknown) => rpc(cfg, pedir, 'mesa_videos_hecho', { hecho: h }).then((d) => !!d && d.ok === true).catch(() => false);

  let p: { lista: Pendiente[]; mas: boolean } | null = null;
  try { p = pendientesDe(await rpc(cfg, pedir, 'mesa_videos_pendientes', { pasada: cuerpo.ahora ? { ahora: cuerpo.ahora } : {} })); } catch { p = null; }
  if (!p) {
    await apuntar({ fallo: 'lista' });
    return mal('servidor', 500, 'la base no dio la lista de lo que hay que borrar');
  }
  if (!p.lista.length) {
    // sin nada que borrar, también se apunta la pasada (su hora: así se sabe que la tarea corre)
    if (!(await apuntar({ borrados: [] }))) return mal('servidor', 500, 'la base no apuntó la pasada');
    return json({ ok: true, borrados: { mes: 0, quitados: 0, huerfanos: 0 }, mas: false });
  }

  const hechos: (Pendiente & { archivo: boolean })[] = [];
  let fallo = '';
  for (let i = 0; i < p.lista.length; i += TANDA) {
    const tanda = p.lista.slice(i, i + TANDA);
    const fuera = await borrarTanda(cfg, pedir, tanda.map((x) => x.ruta));
    if (!fuera) { fallo = 'almacen'; break; }
    hechos.push(...tanda.map((x) => ({ ...x, archivo: fuera.has(x.ruta) })));
  }
  const quedan = p.lista.length - hechos.length;
  const ok = await apuntar({ borrados: hechos.map((x) => ({ ruta: x.ruta, motivo: x.motivo, archivo: x.archivo, ...(x.peso !== null ? { peso: x.peso } : {}) })),
    ...(fallo ? { fallo, pendientes: quedan } : {}) });
  const cuenta = (m: Motivo) => hechos.filter((x) => x.motivo === m).length;
  const borrados = { mes: cuenta('mes'), quitados: cuenta('quitado'), huerfanos: cuenta('huerfano') };
  if (!ok) {
    // lo borrado del almacén se queda borrado; la base lo apunta en la pasada de mañana (vuelve a salir y ya no está)
    await apuntar({ fallo: 'base' });
    return mal('servidor', 500, 'se borró del almacén, pero la base no lo apuntó: mañana se termina');
  }
  if (fallo) return json({ ok: false, error: { codigo: 'almacen', http: 502, mensaje: 'el almacén no borró: se intenta mañana' }, borrados, quedan }, 502);
  return json({ ok: true, borrados, mas: p.mas });
}

export async function manejar(req: Request, pedir: Pedir = fetch): Promise<Response> {
  const cfg: Cfg = { url: env('SUPABASE_URL').replace(/\/+$/, ''), secreta: nuevas('SUPABASE_SECRET_KEYS'), llave: env('VIDEOS_LLAVE'), pruebas: env('VIDEOS_PRUEBAS') === '1' };
  const que = new URL(req.url).pathname.replace(/^.*?\/videos(?=\/|$)/, '');
  try {
    if (req.method !== 'POST') { await req.body?.cancel().catch(() => {}); return mal('metodo', 405, 'solo POST'); }
    if (que !== '/pasada') { await req.body?.cancel().catch(() => {}); return mal('ruta', 404, 'solo /pasada'); }
    if (!LLAVE.test(cfg.llave)) { await req.body?.cancel().catch(() => {}); return mal('config', 500, 'faltan los secretos de los vídeos (node tools/web.mjs videos …)'); }
    if (!(await igualSeguro(req.headers.get('x-videos-llave') ?? '', cfg.llave))) {
      await req.body?.cancel().catch(() => {});
      return mal('llave', 401, 'sin la llave de los vídeos');
    }
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg.url) || !cfg.secreta.startsWith('sb_secret_')) {
      await req.body?.cancel().catch(() => {});
      return mal('config', 500, 'faltan los secretos de los vídeos (node tools/web.mjs videos …)');
    }
    if (+(req.headers.get('content-length') ?? 0) > MAX_CUERPO) { await req.body?.cancel().catch(() => {}); return mal('cuerpo', 413, 'demasiado grande'); }
    const texto = await req.text();
    if (TE.encode(texto).length > MAX_CUERPO) return mal('cuerpo', 413, 'demasiado grande');
    const c = cuerpoDe(texto, cfg.pruebas);
    if ('error' in c) return mal('cuerpo', 400, c.error);
    return await pasada(cfg, c, pedir);
  } catch {
    // Nunca el mensaje de un fallo: podría llevar una dirección o una clave.
    return mal('servidor', 500, 'fallo inesperado');
  }
}

if (typeof Deno !== 'undefined') Deno.serve((req) => manejar(req));
