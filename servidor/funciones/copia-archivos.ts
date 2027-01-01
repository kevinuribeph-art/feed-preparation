// Función `copia-archivos` de la Mesa (Supabase Edge Function, Deno, sin dependencias). Lote 10 de «Varios aparatos» (D-1083).
// La llama solo la máquina de la copia (tools/copia-nube.mjs, en Fly.io), una vez al día, para bajar lo que aún no está en la copia de
// fuera de casa. Da enlaces de lectura que caducan a los diez minutos y nada más: no sube, no cambia, no borra, no lista y no deja leer
// otro almacén que los cuatro que se copian. Así la clave secreta del proyecto, que sí puede borrar, no sale nunca de Supabase.
//   POST /functions/v1/copia-archivos   cabecera `x-copia-llave` = COPIA_ARCHIVOS_LLAVE (una llave propia: nunca la clave secreta).
//        Cuerpo, 256 KB como mucho: { "archivos": [ { "almacen": "originales", "ruta": "…" }, … ] }, hasta 100.
//        → { ok: true, urls: [ "https://…" o null, … ] }, en el mismo orden; null, ese no se pudo firmar (ya no está).
// Se despliega sin JWT (`verify_jwt` false): `node tools/web.mjs copia-archivos <pruebas|real>`. El almacén, con la clave secreta
// nueva del proyecto (`sb_secret_…`, que Supabase pone en el entorno), en `apikey` y nunca como Bearer (D-280). Nunca, ni en una
// respuesta ni en un registro: una clave, una ruta o el mensaje de un error. Sin CORS: ninguna página la llama.

const TE = new TextEncoder();
const env = (n: string): string => (typeof Deno !== 'undefined' ? (Deno.env.get(n) ?? '') : '').trim();
const nuevas = (n: string): string => { try { const v = JSON.parse(env(n) || '{}').default; return typeof v === 'string' ? v : ''; } catch { return ''; } };

export const ALMACENES = ['originales', 'mesa', 'facturas', 'finanzas'];   // los mismos que tools/copia-nube.mjs (D-1082)
export const CADUCA = 600;                       // segundos
export const CUANTOS = 100;
const MAX_CUERPO = 256 * 1024;
const LLAVE = /^[A-Za-z0-9_-]{32,128}$/;

export type Cfg = { url: string; secreta: string; llave: string };
export type Pedir = (url: string, init: RequestInit) => Promise<Response>;
type Archivo = { almacen: string; ruta: string };

// deno-lint-ignore no-explicit-any
const objeto = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);

// Igual en tiempo constante (como en videos.ts): las dos se resumen antes (mismo largo) y se comparan todos los bytes.
export async function igualSeguro(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', TE.encode(a)), crypto.subtle.digest('SHA-256', TE.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let d = a.length === b.length ? 0 : 1;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

// Una ruta de un almacén: sin subir de carpeta, sin trozos vacíos y sin nada que no sea texto.
export const rutaBuena = (r: unknown): r is string => typeof r === 'string' && r.length > 0 && r.length <= 1024
  // deno-lint-ignore no-control-regex
  && !/[\u0000-\u001f\u007f\\]/.test(r) && r.split('/').every((x) => x !== '' && x !== '.' && x !== '..');

// Lo pedido, comprobado entero: con uno solo que no vale, no se firma ninguno.
export function pedidoDe(texto: string): Archivo[] | string {
  let b: unknown;
  try { b = JSON.parse(texto); } catch { return 'el cuerpo no es JSON'; }
  if (!objeto(b) || Object.keys(b).some((k) => k !== 'archivos') || !Array.isArray(b.archivos)) return 'solo {archivos: [{almacen, ruta}]}';
  if (!b.archivos.length || b.archivos.length > CUANTOS) return `de 1 a ${CUANTOS} archivos`;
  const l: Archivo[] = [];
  for (const x of b.archivos) {
    if (!objeto(x) || !ALMACENES.includes(x.almacen) || !rutaBuena(x.ruta)) return 'un archivo de otro almacén o con una ruta rara';
    l.push({ almacen: x.almacen, ruta: x.ruta });
  }
  return l;
}

const json = (cuerpo: unknown, estado = 200) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const mal = (codigo: string, http: number, mensaje: string) => json({ ok: false, error: { codigo, http, mensaje } }, http);

// Los enlaces, un pedido por almacén. Lo único que esta función le pide al almacén es `object/sign`.
export async function firmar(cfg: Cfg, l: Archivo[], pedir: Pedir = fetch): Promise<Response> {
  const urls: (string | null)[] = l.map(() => null);
  for (const almacen of ALMACENES) {
    const suyos = l.map((x, i) => ({ ...x, i })).filter((x) => x.almacen === almacen);
    if (!suyos.length) continue;
    const r = await pedir(`${cfg.url}/storage/v1/object/sign/${almacen}`, { method: 'POST', headers: { apikey: cfg.secreta, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: CADUCA, paths: suyos.map((x) => x.ruta) }), signal: AbortSignal.timeout(20000) });
    if (!r.ok) { await r.body?.cancel().catch(() => {}); return mal('almacen', 502, 'el almacén no firmó'); }
    const d = await r.json().catch(() => null);
    if (!Array.isArray(d)) return mal('almacen', 502, 'el almacén no firmó');
    // Del almacén, solo el permiso (`token`): la dirección se escribe aquí con la ruta pedida, para que un «?» en un nombre no la parta
    const de = new Map<string, string>();
    for (const x of d) if (objeto(x) && typeof x.path === 'string' && typeof x.signedURL === 'string' && !x.error && x.signedURL.startsWith(`/object/sign/${almacen}/`)) { const t = x.signedURL.match(/[?&]token=([\w.-]+)$/); if (t) de.set(x.path, t[1]); }
    for (const x of suyos) { const t = de.get(x.ruta); if (t) urls[x.i] = `${cfg.url}/storage/v1/object/sign/${almacen}/${x.ruta.split('/').map(encodeURIComponent).join('/')}?token=${t}`; }
  }
  return json({ ok: true, urls });
}

export async function manejar(req: Request, pedir: Pedir = fetch): Promise<Response> {
  const cfg: Cfg = { url: env('SUPABASE_URL').replace(/\/+$/, ''), secreta: nuevas('SUPABASE_SECRET_KEYS'), llave: env('COPIA_ARCHIVOS_LLAVE') };
  const fuera = async (r: Response) => { await req.body?.cancel().catch(() => {}); return r; };
  try {
    if (req.method !== 'POST') return await fuera(mal('metodo', 405, 'solo POST'));
    if (!LLAVE.test(cfg.llave)) return await fuera(mal('config', 500, 'falta la llave de la copia (node tools/web.mjs copia-archivos …)'));
    if (!(await igualSeguro(req.headers.get('x-copia-llave') ?? '', cfg.llave))) return await fuera(mal('llave', 401, 'sin la llave de la copia'));
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg.url) || !cfg.secreta.startsWith('sb_secret_')) return await fuera(mal('config', 500, 'faltan las claves del proyecto'));
    if (+(req.headers.get('content-length') ?? 0) > MAX_CUERPO) return await fuera(mal('cuerpo', 413, 'demasiado grande'));
    const texto = await req.text();
    if (TE.encode(texto).length > MAX_CUERPO) return mal('cuerpo', 413, 'demasiado grande');
    const l = pedidoDe(texto);
    return typeof l === 'string' ? mal('cuerpo', 400, l) : await firmar(cfg, l, pedir);
  } catch {
    // Nunca el mensaje de un fallo: podría llevar una dirección o una clave.
    return mal('servidor', 500, 'fallo inesperado');
  }
}

if (typeof Deno !== 'undefined') Deno.serve((req) => manejar(req));
