// Función `firmar` del portal de clientes (Supabase Edge Function, Deno, sin dependencias). Revisión del lote 1.
// Un cliente no lee el almacén de archivos: pide aquí las URL de lo que necesita. Solo se firman las rutas que usa algo que
// esa persona puede ver (lo decide la base con sus permisos por fila, preguntando con su propia sesión), y con caducidad
// fija: 10 minutos las fotos, 60 s las facturas y una hora los vídeos de los reels (D-596: el reproductor vuelve a firmar si
// caduca). La aplica `node tools/web.mjs funciones <pruebas|real>`.
//   POST /functions/v1/firmar  { bucket: 'fotos' | 'facturas' | 'videos', rutas: string[] }  →  { urls: { ruta: url } }
// Kevin no la usa: firma con su sesión (la Mesa no está en `PERMITIDO`).

const URL_P = Deno.env.get('SUPABASE_URL') ?? '';
// Solo las claves nuevas del proyecto (`sb_publishable_…` y `sb_secret_…`), que Supabase pone en el entorno de la función. Nunca
// las heredadas (anon y service_role, firmadas con el secreto JWT viejo), que están apagadas y revocadas (D-280).
const nuevas = (n: string) => { try { const v = JSON.parse(Deno.env.get(n) ?? '{}').default; return typeof v === 'string' ? v : ''; } catch { return ''; } };
const PUBLICA = nuevas('SUPABASE_PUBLISHABLE_KEYS');
const SECRETA = nuevas('SUPABASE_SECRET_KEYS');
const TTL: Record<string, number> = { fotos: 600, facturas: 60, videos: 3600 };
const RUTA = /^[a-z0-9-]+\/[a-z0-9._-]+$/;
// un vídeo (D-595): <cliente>/<publicación de la Mesa>/<nombre>.mp4|.mov
const RUTA_VIDEO = /^[a-z0-9][a-z0-9-]{0,39}\/[a-z0-9][a-z0-9._-]{0,79}\/[a-z0-9][a-z0-9._-]{0,79}\.(mp4|mov)$/;

// Solo el portal (y una copia de pruebas en este Mac) la llama desde un navegador; sin cabecera, el navegador no deja leerla.
const PERMITIDO = (o: string | null) => !!o && (o === 'https://clientes.uribevisuals.studio' || /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(o));
const cors = (origen: string | null) => ({
  ...(PERMITIDO(origen) ? { 'Access-Control-Allow-Origin': origen as string } : {}),
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
});
const responder = (cuerpo: unknown, estado: number, origen: string | null) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...cors(origen), 'Content-Type': 'application/json' } });
// Una clave nueva va solo en `apikey`; la sesión de quien llama, en Authorization.
const cab = (clave: string, token?: string) => {
  const h: Record<string, string> = { apikey: clave };
  if (token) h.Authorization = token;
  return h;
};

Deno.serve(async (req) => {
  const origen = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origen) });
  if (req.method !== 'POST') return responder({ error: 'método' }, 405, origen);
  if (!URL_P || !PUBLICA.startsWith('sb_publishable_') || !SECRETA.startsWith('sb_secret_')) return responder({ error: 'config' }, 500, origen);
  const auth = req.headers.get('authorization') ?? '';
  if (!/^Bearer \S+$/.test(auth)) return responder({ error: 'sin sesión' }, 401, origen);
  let pedido: { bucket?: unknown; rutas?: unknown };
  try { pedido = await req.json(); } catch { return responder({ error: 'cuerpo' }, 400, origen); }
  if (!pedido || typeof pedido !== 'object' || Array.isArray(pedido)) return responder({ error: 'cuerpo' }, 400, origen);
  const bucket = String(pedido.bucket ?? '');
  if (!Object.hasOwn(TTL, bucket) || !Array.isArray(pedido.rutas)) return responder({ error: 'pedido' }, 400, origen);
  if (pedido.rutas.length > 100) return responder({ error: 'como mucho 100 rutas por petición' }, 413, origen);
  const forma = bucket === 'videos' ? RUTA_VIDEO : RUTA;
  const rutas = pedido.rutas.filter((r): r is string => typeof r === 'string' && forma.test(r));
  if (!rutas.length) return responder({ error: 'pedido' }, 400, origen);

  // Lo que esta persona puede ver, preguntado con su sesión: los permisos por fila deciden. Por páginas de 1000 filas.
  const todas = async (ruta: string): Promise<Record<string, unknown>[] | number> => {
    const out: Record<string, unknown>[] = [];
    for (let desde = 0; ; desde += 1000) {
      const r = await fetch(`${URL_P}/rest/v1/${ruta}&limit=1000&offset=${desde}`, { headers: cab(PUBLICA, auth) });
      if (!r.ok) return r.status === 401 ? 401 : 403;
      const l = await r.json(); out.push(...l); if (l.length < 1000) return out;
    }
  };
  const puede = new Set<string>();
  try {
    if (bucket === 'fotos') {
      // y las fotos de lo que ve un esporádico de sus sesiones (D-378): las rutas que la Mesa apunta en `sesiones.fotos`
      const [p, c, s] = await Promise.all([todas('publicaciones?select=imagenes&visible=is.true'), todas('clientes?select=foto'), todas('sesiones?select=fotos&fotos=not.is.null')]);
      if (typeof p === 'number' || typeof c === 'number' || s === 401) return responder({ error: 'sin permiso' }, p === 401 || c === 401 || s === 401 ? 401 : 403, origen);
      // sin la columna (la función antes que el esquema), sin las de las sesiones: las demás fotos siguen
      for (const fila of typeof s === 'number' ? [] : s) for (const r of (fila.fotos as string[]) ?? []) if (typeof r === 'string') puede.add(r);
      for (const fila of p) for (const im of (fila.imagenes as { ruta?: string; mini?: string }[]) ?? []) { if (im?.ruta) puede.add(im.ruta); if (im?.mini) puede.add(im.mini); }
      for (const fila of c) if (fila.foto) puede.add(String(fila.foto));
    } else if (bucket === 'videos') {
      // el vídeo de un reel (D-596): el que nombra una fila visible de su cliente (en una collab, las dos)
      const p = await todas('publicaciones?select=video&visible=is.true&video=not.is.null');
      if (typeof p === 'number') return responder({ error: 'sin permiso' }, p === 401 ? 401 : 403, origen);
      for (const fila of p) { const v = fila.video as { ruta?: unknown } | null; if (v && typeof v.ruta === 'string') puede.add(v.ruta); }
    } else {
      const p = await todas('pagos?select=pdf');
      if (typeof p === 'number') return responder({ error: 'sin permiso' }, p === 401 ? 401 : 403, origen);
      for (const fila of p) if (fila.pdf) puede.add(String(fila.pdf));
    }
  } catch { return responder({ error: 'no se pudo comprobar' }, 502, origen); }

  const firmables = rutas.filter((r) => puede.has(r));
  if (!firmables.length) return responder({ urls: {} }, 200, origen);
  const r = await fetch(`${URL_P}/storage/v1/object/sign/${bucket}`, {
    method: 'POST', headers: { ...cab(SECRETA), 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn: TTL[bucket], paths: firmables }),
  });
  if (!r.ok) return responder({ error: 'no se pudo firmar' }, 502, origen);
  const urls: Record<string, string> = {};
  for (const x of await r.json()) if (x?.signedURL && !x.error) urls[x.path] = `${URL_P}/storage/v1${x.signedURL}`;
  return responder({ urls }, 200, origen);
});
