// Servicio de avisos (Web Push) simulado, SOLO para el proyecto de pruebas (Supabase Edge Function, Deno, sin dependencias).
// Lote 5 de «Mesa 6.0». Lo despliega `node tools/web.mjs avisos pruebas` (nunca en el real: la orden no lo lleva allí y, sin
// AVISOS_PRUEBAS=1, contesta 500 a todo) y la función `avisos` de pruebas le manda lo que en el real iría a Apple: sus
// `endpoint` son `…/functions/v1/push-falso/<qué>/<id>`, que `mesa.avisos_endpoint_ok` acepta solo con `mesa.avisos_pruebas`
// (servidor/avisos-pruebas.sql). Guarda cada petición (el cuerpo cifrado en base64 y sus cabeceras) en `mesa.avisos_falso`, que
// la prueba lee para descifrarla y comprobar su VAPID, y contesta según `<qué>`:
//   ok   201, como Apple con un aviso aceptado
//   404  404 · 410  410 (el aparato ya no existe: la función lo apaga) · 500  500 (un fallo del servicio: uno más)
// Sin verificar el JWT (verify_jwt false): la función manda `Authorization: vapid …`, que la pasarela no entiende.

const env = (n: string): string => (Deno.env.get(n) ?? '').trim();
const nuevas = (n: string): string => { try { const v = JSON.parse(env(n) || '{}').default; return typeof v === 'string' ? v : ''; } catch { return ''; } };
const CABECERAS = ['authorization', 'content-encoding', 'content-type', 'ttl', 'urgency', 'content-length'];

const b64 = (b: Uint8Array): string => {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
};

Deno.serve(async (req) => {
  if (env('AVISOS_PRUEBAS') !== '1') return new Response('solo en el proyecto de pruebas', { status: 500 });
  const url = env('SUPABASE_URL').replace(/\/+$/, ''), secreta = nuevas('SUPABASE_SECRET_KEYS');
  if (!url || !secreta.startsWith('sb_secret_')) return new Response('config', { status: 500 });
  const ruta = new URL(req.url).pathname.replace(/^.*?\/push-falso(?=\/|$)/, '');
  const m = /^\/(ok|404|410|500)\/([A-Za-z0-9_-]{1,100})$/.exec(ruta);
  if (req.method !== 'POST' || !m) { await req.body?.cancel().catch(() => {}); return new Response(null, { status: 404 }); }
  const datos = new Uint8Array(await req.arrayBuffer());
  if (datos.length > 8192) return new Response(null, { status: 413 });
  const cab: Record<string, string | null> = {};
  for (const k of CABECERAS) cab[k] = req.headers.get(k);
  const r = await fetch(`${url}/rest/v1/rpc/avisos_falso_guardar`, {
    method: 'POST', headers: { apikey: secreta, 'Content-Type': 'application/json' },
    body: JSON.stringify({ que: 'push', ruta: m[1] + '/' + m[2], cabeceras: cab, cuerpo: b64(datos) }), signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  await r?.body?.cancel().catch(() => {});
  if (!r || !r.ok) return new Response('no se guardó', { status: 502 });
  return new Response(null, { status: m[1] === 'ok' ? 201 : +m[1] });
});
