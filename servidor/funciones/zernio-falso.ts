// Zernio simulado, SOLO para el proyecto de pruebas (Supabase Edge Function, Deno, sin dependencias). Traspaso C, lote 6; lote 7
// de «Mesa 6.0» (subir, cuentas, borrar).
// Lo despliega `node tools/web.mjs zernio pruebas` (la orden nunca lo lleva al real) y la función `zernio` de pruebas lo llama
// por su secreto `ZERNIO_BASE`. Contesta como Zernio a lo que usa esa función (presign, crear, listar, leer, actualizar y borrar
// posts, y las cuentas) y deja ver lo que recibió: cada post lleva en `metadata.falso` el método, la ruta, la consulta, el cuerpo,
// si traía la clave inventada correcta y la clave de idempotencia; cada URL de subida, el nombre y el tipo que se pidieron.
// Solo funciona si la clave del proyecto es inventada (`falsa-…`): con otra no compara nada y contesta 500.
// Para probar que la función tapa la clave, un `content` con:
//   «repite-clave»  contesta un error 400 largo que la repite justo donde un recorte de 300 caracteres la partiría;
//   «eco-clave»     crea el post y lo devuelve con la cabecera recibida en `metadata.falso.auth`;
//   «duplicado»     contesta 409 con `existingPostId`, como Zernio con un post repetido;
//   «clave-escapada» contesta un error 400 con la clave escrita con escapes \uXXXX, donde el recorte de 500 la partiría;
//   «redirige»      contesta 302 a sí mismo (la función no sigue redirecciones).
// `GET /posts/<id>` da su estado por el principio del id (publicado…, publicando…, parcial…, fallido…, pronto… a 5 min,
// borrador…; si no, programado para mañana), y `GET /posts` con la cuenta «muchas», 999 páginas.
// Una clave equivocada recibe 401, como en Zernio.
// La subida de `subir` (lote 7): `POST /media/presign` con `size` da una URL de subida a este mismo simulado,
// `<SUPABASE_URL>/functions/v1/zernio-falso/subir/<nombre>`, y `PUT /subir/<nombre>` hace de almacén (como R2): no pide la clave y
// rechaza una que llegue (400), un Content-Type que no sea image/jpeg (400) y un cuerpo con el texto «falla-subida» (403, con un
// error XML como el de R2, que repite la ruta de la foto). Lo que recibe (el presign con su tamaño, cada subida con sus bytes y su
// SHA-256, y cada `DELETE /posts/<id>`, como `post/<id>`) se guarda en `mesa.zernio_falso_subidas` (servidor/zernio-pruebas.sql,
// solo en pruebas) por `zernio_falso_subidas`, con la clave secreta nueva del proyecto; sin ese archivo aplicado, 500.
// `GET /accounts`: dos cuentas inventadas, con campos que la función no debe dejar salir (accessToken, profileId, metadata).
// Los avisos automáticos (lote 5 de «Mesa 6.0», `tools/web.mjs avisos-zernio pruebas`): `GET /webhooks/settings` los lista,
// `POST /webhooks/settings` da uno de alta ({name, url, events, secret}) y `DELETE /webhooks/settings?webhookId=…` lo quita (como Zernio; también el `id` anticuado). Se
// guardan en `mesa.zernio_falso_webhooks` (servidor/avisos-pruebas.sql, solo en pruebas) por `zernio_falso_webhooks`, con la
// clave secreta nueva del proyecto; sin ese archivo aplicado, 500.
// La v2 (lote 5 de «Mesa 10.0», D-717): lo que empieza por `/v2/` contesta como la v2 de Zernio, con la forma que dio el real al
// leerlo el 16/12/2026 (con el OK de Kevin) y sus mismos rechazos: `{error: {code, type, message, param, …}}`; `idempotency-key`
// obligatoria al crear un post o una subida; `platformSpecificData` rechazado (en v2 es `platformOptions`); en `GET /v2/posts`,
// `page` rechazado, fechas solo con hora ISO, `status` con la cuenta solo en una ventana de 31 días como mucho y `platform` solo con
// la cuenta; los posts con `id`, la cuenta como texto, y `metadata` y `platformOptions` solo con `include`; listas `{data,
// pagination: {nextCursor, hasMore, total?}}`; `PATCH` en vez de `PUT`; `DELETE` da `{id, deleted}`; la subida en tres pasos
// (`POST /v2/media/uploads` → `PUT` al almacén → `POST /v2/media/uploads/<id>/complete`, que queda apuntada como `completa/<nombre>`).
// La v1 sigue igual, para la reserva (`ZERNIO_VERSION=1`) y para los avisos automáticos, que siguen en la v1 (D-719).

const CLAVE = (Deno.env.get('ZERNIO_API_KEY') ?? '').trim();
const INVENTADA = /^falsa-[A-Za-z0-9_-]{16,}$/.test(CLAVE);
const json = (c: unknown, s = 200) => new Response(JSON.stringify(c), { status: s, headers: { 'Content-Type': 'application/json' } });
const id24 = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const URL_P = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/+$/, '');
// La clave secreta nueva del proyecto (`sb_secret_…`), que Supabase pone en el entorno: con ella llama a las funciones de pruebas.
const secreta = () => { try { const v = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default; return typeof v === 'string' ? v : ''; } catch { return ''; } };
// Apunta en `mesa.zernio_falso_subidas` lo que recibió (servidor/zernio-pruebas.sql). false si no se pudo.
async function apuntar(dato: Record<string, unknown>) {
  const sec = secreta();
  if (!URL_P || !sec.startsWith('sb_secret_')) return false;
  const r = await fetch(`${URL_P}/rest/v1/rpc/zernio_falso_subidas`, { method: 'POST', headers: { apikey: sec, 'Content-Type': 'application/json' },
    body: JSON.stringify({ op: 'poner', dato }) }).catch(() => null);
  if (!r) return false;
  await r.body?.cancel().catch(() => {});
  return r.ok;
}
const FALTA_SQL = () => json({ error: 'falta servidor/zernio-pruebas.sql' }, 500);
const hex = (d: ArrayBuffer) => Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
const FALLA = new TextEncoder().encode('falla-subida');
const contiene = (b: Uint8Array, t: Uint8Array) => {
  for (let i = b.indexOf(t[0]); i >= 0 && i + t.length <= b.length; i = b.indexOf(t[0], i + 1)) {
    let j = 1;
    while (j < t.length && b[i + j] === t[j]) j++;
    if (j === t.length) return true;
  }
  return false;
};

// El almacén de las subidas (como R2): una URL firmada no lleva la clave de Zernio, y el almacén real no acepta Authorization.
async function almacen(req: Request, nombre: string) {
  if (req.method !== 'PUT') return json({ error: 'Method not allowed' }, 405);
  if (req.headers.get('authorization') !== null) return json({ error: 'Only one auth mechanism allowed: the signed URL' }, 400);
  const tipo = req.headers.get('content-type');
  if (tipo !== 'image/jpeg') return json({ error: 'Content-Type must be image/jpeg (the one signed)' }, 400);
  const largo = +(req.headers.get('content-length') ?? NaN);
  if (!(largo <= 9_000_000)) return json({ error: 'EntityTooLarge or no Content-Length' }, 400);   // como mucho una foto de 8 MB, también en pruebas
  const b = new Uint8Array(await req.arrayBuffer());
  if (b.byteLength > 9_000_000) return json({ error: 'EntityTooLarge' }, 400);
  if (contiene(b, FALLA)) {
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><Error><Code>AccessDenied</Code><Message>Access Denied</Message><Resource>/subir/${nombre}</Resource></Error>`,
      { status: 403, headers: { 'Content-Type': 'application/xml' } });
  }
  const sha256 = hex(await crypto.subtle.digest('SHA-256', b));
  if (!(await apuntar({ que: 'subida', nombre, n: b.byteLength, sha256, tipo, auth: req.headers.get('authorization') !== null }))) return FALTA_SQL();
  return new Response(null, { status: 200, headers: { ETag: `"${sha256.slice(0, 32)}"` } });
}

// Las cuentas: lo que la función deja salir (id, platform, username, displayName, isActive) y lo que no.
const CUENTAS = [
  { _id: 'c'.repeat(24), platform: 'instagram', username: 'cuenta.inventada', displayName: 'Cuenta Inventada', isActive: true,
    accessToken: 'token-del-simulado-' + 'x'.repeat(16), profileId: { _id: 'e'.repeat(24), name: 'perfil-del-simulado' }, metadata: { nota: 'metadatos-del-simulado' } },
  { id: 'd'.repeat(24), platform: 'tiktok', username: 'otra.inventada', displayName: 'Otra Inventada', isActive: false,
    accessToken: 'token-del-simulado-' + 'y'.repeat(16), profileId: 'f'.repeat(24) },
];

// ---- La v2 (D-717) ----------------------------------------------------------------------------------------------------------
const err2 = (s: number, code: string, message: string, extra: Record<string, unknown> = {}) =>
  json({ error: { code, type: s === 401 ? 'authentication_error' : 'invalid_request_error', message, param: null, ...extra, requestId: crypto.randomUUID(), retryable: false } }, s);
const CUENTAS2 = [
  { id: 'c'.repeat(24), platform: 'instagram', profileId: 'e'.repeat(24), username: 'cuenta.inventada', displayName: 'Cuenta Inventada', status: 'connected',
    isActive: true, isEnabled: true, profileUrl: 'https://falso.invalid/perfil', accessToken: 'token-del-simulado-' + 'x'.repeat(16), metadata: { nota: 'metadatos-del-simulado' } },
  { id: 'd'.repeat(24), platform: 'tiktok', profileId: 'f'.repeat(24), username: 'otra.inventada', displayName: 'Otra Inventada', status: 'disconnected',
    isActive: false, isEnabled: true, accessToken: 'token-del-simulado-' + 'y'.repeat(16) },
];
const ISO2 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;
// deno-lint-ignore no-explicit-any
const conOpciones = (b: any) => Array.isArray(b?.platforms) && b.platforms.some((p: any) => p && typeof p === 'object' && 'platformSpecificData' in p);
async function v2(req: Request, ruta: string, u: URL, auth: string, recibido: Record<string, unknown>): Promise<Response> {
  // deno-lint-ignore no-explicit-any
  const cuerpo: any = recibido.cuerpo;
  const inc = new Set((u.searchParams.get('include') ?? '').split(',').filter(Boolean));
  const contenido = cuerpo && typeof cuerpo.content === 'string' ? cuerpo.content : '';
  if (contenido.includes('repite-clave')) return err2(400, 'invalid_field_value', 'x'.repeat(290) + ' ' + auth + ' ' + 'y'.repeat(200));
  if (contenido.includes('clave-escapada')) {
    const esc = [...auth].map((c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
    return new Response(`{"error":{"code":"invalid_field_value","message":"${'x'.repeat(460)} ${esc} ${'y'.repeat(100)}"}}`, { status: 400, headers: { 'Content-Type': 'application/json' } });
  }
  if (contenido.includes('redirige')) return new Response(null, { status: 302, headers: { Location: '?redirigido=1' } });
  if (contenido.includes('duplicado')) return err2(409, 'duplicate_content', 'The same content and media were sent to this account in the last 24 hours');
  if (contenido.includes('eco-clave')) recibido.auth = auth;
  // deno-lint-ignore no-explicit-any
  const post = (id: string, b: any, o: { meta?: boolean; opc?: boolean } = {}) => ({
    id, status: 'scheduled', title: '', content: b?.content ?? '', profileId: null, scheduledFor: b?.scheduledFor ?? null, timezone: b?.timezone ?? 'UTC',
    // deno-lint-ignore no-explicit-any
    mediaItems: (Array.isArray(b?.mediaItems) ? b.mediaItems : []).map((m: any) => ({ id: id24(), type: m?.type ?? 'image', url: m?.url ?? null, filename: null })),
    // deno-lint-ignore no-explicit-any
    platforms: (Array.isArray(b?.platforms) ? b.platforms : []).map((p: any) => ({
      id: id24(), platform: p?.platform, accountId: p?.accountId, profileId: 'e'.repeat(24), status: 'pending', scheduledFor: p?.scheduledFor ?? b?.scheduledFor ?? null,
      publishedAt: null, platformPostId: null, platformPostUrl: null, error: null, ...(o.opc ? { platformOptions: p?.platformOptions ?? null } : {}),
    })),
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    ...(o.meta ? { metadata: { ...(b?.metadata ?? {}), falso: recibido } } : {}),
  });
  if (req.method === 'POST' && ruta === '/v2/media/uploads') {
    if (!recibido.idempotencia) return err2(400, 'missing_required_field', 'Idempotency-Key header is required', { param: 'idempotency-key' });
    const n = cuerpo?.size, nombre = String(cuerpo?.filename ?? '');
    if (!/^[A-Za-z0-9._-]{1,120}$/.test(nombre) || cuerpo?.contentType !== 'image/jpeg' || typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 8_000_000)
      return err2(400, 'invalid_field_value', 'filename, contentType image/jpeg and size (1 to 8000000) are required');
    if (!URL_P) return json({ error: 'config' }, 500);
    if (!(await apuntar({ que: 'presign', nombre, n, tipo: cuerpo.contentType, auth: true }))) return FALTA_SQL();
    // una foto de 1.777 bytes: su confirmación dirá «failed»
    return json({ id: (n === 1777 ? 'upl_falla-' : 'upl_') + nombre.replace(/\.jpg$/, ''), uploadUrl: `${URL_P}/functions/v1/zernio-falso/subir/${encodeURIComponent(nombre)}`,
      url: `https://falso.invalid/media/${encodeURIComponent(nombre)}`, expiresIn: 3600 }, 201);
  }
  const fin = ruta.match(/^\/v2\/media\/uploads\/(upl_[A-Za-z0-9._-]{1,120})\/complete$/);
  if (req.method === 'POST' && fin) {
    if (fin[1].startsWith('upl_falla-')) return json({ id: fin[1], url: null, status: 'failed' });
    const nombre = fin[1].slice(4) + '.jpg';
    if (!(await apuntar({ que: 'completa', nombre: 'completa/' + nombre, auth: true }))) return FALTA_SQL();
    return json({ id: fin[1], url: `https://falso.invalid/media/${encodeURIComponent(nombre)}`, status: 'completed' });
  }
  if (req.method === 'GET' && ruta === '/v2/accounts') {
    if (u.searchParams.has('page')) return err2(400, 'unknown_field', 'Unknown field "page".', { param: 'page' });
    const i = u.searchParams.get('cursor') === 'a2' ? 1 : 0;   // una cuenta por página: hay que seguir el cursor
    return json({ data: [CUENTAS2[i]], pagination: { nextCursor: i ? null : 'a2', hasMore: !i }, meta: {} });
  }
  if (req.method === 'POST' && ruta === '/v2/posts') {
    if (!recibido.idempotencia) return err2(400, 'missing_required_field', 'Idempotency-Key header is required', { param: 'idempotency-key' });
    if (conOpciones(cuerpo)) return err2(400, 'unknown_field', 'platformSpecificData is refused: use platformOptions', { param: 'platforms[0].platformSpecificData' });
    // «trabajo»: como si tocara publicarlo ya, un trabajo (202) en vez del post; su id nombra el post
    if (contenido.includes('trabajo')) return json({ id: 'job_post_' + id24(), status: 'queued' }, 202);
    // «invalida-v2»: un 400 de validación como los de la v2 de verdad, con param e issues y sin details
    if (contenido.includes('invalida-v2')) return err2(400, 'validation_error', 'Invalid request', { param: 'platforms', issues: [{ path: 'platforms.0.accountId', code: 'invalid_field_value', message: 'Required' }] });
    // «sin-meta»: el post creado, sin su marca ni sus opciones (como si la v2 no las diera al crear)
    if (contenido.includes('sin-meta')) return json(post(id24(), cuerpo), 201);
    return json(post(id24(), cuerpo, { meta: true, opc: true }), 201);
  }
  if (req.method === 'GET' && ruta === '/v2/posts') {   // dos páginas por cursor, un post en cada una; la cuenta «muchas», 99.900
    const q = u.searchParams;
    for (const k of q.keys()) if (!['limit', 'cursor', 'status', 'profileId', 'accountId', 'fromDate', 'toDate', 'externalId', 'platform', 'sort', 'include'].includes(k))
      return err2(400, 'unknown_field', `Unknown field "${k}".`, { param: k });
    for (const k of ['fromDate', 'toDate']) if (q.has(k) && !ISO2.test(q.get(k) ?? '')) return err2(400, 'invalid_field_value', 'Invalid ISO datetime', { param: k });
    const ventana = q.has('fromDate') && q.has('toDate') && Date.parse(q.get('toDate') ?? '') - Date.parse(q.get('fromDate') ?? '') <= 31 * 864e5;
    if (q.has('status') && q.has('accountId') && !ventana) return err2(400, 'unsupported_filter_combination', 'status with accountId and no window of at most 31 days is not supported.', { param: 'status' });
    if (q.has('platform') && !q.has('accountId')) return err2(400, 'unsupported_filter_combination', 'platform needs accountId.', { param: 'accountId' });
    if (q.get('accountId') === 'sindata') return json({ posts: [] });   // una respuesta sin su lista
    if (q.get('accountId') === 'muchas') return json({ data: [post(id24(), {}, { meta: inc.has('metadata') })], pagination: { nextCursor: 'c-muchas', hasMore: true, ...(inc.has('total') ? { total: { count: 99900, precision: 'exact' } } : {}) } });
    const pag = q.get('cursor') === 'c2' ? 2 : 1;
    // cada post, con su estado y su plataforma: el primero programado en instagram, el segundo publicado en tiktok (para filtrar aquí)
    const b = pag === 1 ? { content: 'falso 1', platforms: [{ platform: 'instagram', accountId: 'a'.repeat(24) }] } : { content: 'falso 2', platforms: [{ platform: 'tiktok', accountId: 'b'.repeat(24) }] };
    const p = { ...post('0'.repeat(23) + pag, b, { meta: inc.has('metadata'), opc: inc.has('platformOptions') }), status: pag === 1 ? 'scheduled' : 'published' };
    return json({ data: [p], pagination: { nextCursor: pag === 1 ? 'c2' : null, hasMore: pag === 1, ...(inc.has('total') ? { total: { count: 2, precision: 'exact' } } : {}) } });
  }
  const m = ruta.match(/^\/v2\/posts\/([^/]+)$/);
  if (req.method === 'GET' && m) {   // como en la v1: el estado y la hora por el principio del id
    const id = decodeURIComponent(m[1]);
    if (id.startsWith('noexiste')) return err2(404, 'post_not_found', 'Post not found', { param: 'postId' });
    const meta = inc.has('metadata'), b = post(id, {}, { meta });
    const marca = (x: Record<string, unknown>) => (meta ? { ...x, metadata: { ...(x.metadata as Record<string, unknown>), mesaSlot: 'falso' } } : x);
    if (id.startsWith('horaplat')) return json(marca({ ...b, scheduledFor: new Date(Date.now() + 24 * 3600000).toISOString(),
      platforms: [{ id: id24(), platform: 'instagram', accountId: 'a'.repeat(24), status: 'pending', scheduledFor: new Date(Date.now() + 5 * 60000).toISOString(), platformPostUrl: null }] }));
    if (id.startsWith('mixto')) return json(marca({ ...b, scheduledFor: new Date(Date.now() + 24 * 3600000).toISOString(),
      platforms: [{ id: id24(), platform: 'instagram', accountId: 'a'.repeat(24), status: 'published', platformPostUrl: null }] }));
    const [status, cuando] = id.startsWith('publicado') ? ['published', -60] : id.startsWith('publicando') ? ['publishing', -1]
      : id.startsWith('parcial') ? ['partial', -60] : id.startsWith('fallido') ? ['failed', -60]
      : id.startsWith('pronto') ? ['scheduled', 5] : id.startsWith('borrador') ? ['draft', null] : ['scheduled', 24 * 60];
    const conPlat = id.startsWith('conplat')   // con su plataforma, sus opciones y su enlace (para ver lo que resume la función)
      ? { platforms: [{ id: id24(), platform: 'instagram', accountId: 'a'.repeat(24), status: 'pending', platformPostUrl: null, error: { message: 'error-del-simulado' },
        ...(inc.has('platformOptions') ? { platformOptions: { locationId: '123456', userTags: [{ username: 'prueba.uno', x: 0.5, y: 0.5, mediaIndex: 1 }], collaborators: ['prueba.dos'] } } : {}) }] } : {};
    const sale = { ...b, ...conPlat, status, scheduledFor: cuando === null ? null : new Date(Date.now() + cuando * 60000).toISOString() };
    return json(id.startsWith('ajeno') ? sale : marca(sale));
  }
  if (req.method === 'PATCH' && m) {
    if (conOpciones(cuerpo)) return err2(400, 'unknown_field', 'platformSpecificData is refused: use platformOptions', { param: 'platforms[0].platformSpecificData' });
    if (contenido.includes('trabajo')) return json({ id: 'job_post_' + decodeURIComponent(m[1]), status: 'queued' }, 202);
    return json(post(decodeURIComponent(m[1]), cuerpo, { meta: true, opc: true }));
  }
  if (req.method === 'PUT' && m) return err2(405, 'method_not_allowed', 'Use PATCH /v2/posts/{postId}');
  if (req.method === 'DELETE' && m) {
    if (!(await apuntar({ que: 'borrado', nombre: 'post/' + decodeURIComponent(m[1]), auth: true }))) return FALTA_SQL();
    return json({ id: decodeURIComponent(m[1]), deleted: true });
  }
  return err2(404, 'not_found', 'Not found');
}

Deno.serve(async (req) => {
  if (!INVENTADA) return json({ error: 'este Zernio simulado solo funciona con una clave inventada' }, 500);
  const u = new URL(req.url);
  const ruta = u.pathname.replace(/^.*?\/zernio-falso(?=\/|$)/, '') || '/';
  const sube = ruta.match(/^\/subir\/([^/]+)$/);
  if (sube) return await almacen(req, decodeURIComponent(sube[1]));   // antes de mirar la clave: la subida no la lleva
  const auth = req.headers.get('authorization') ?? '';
  const esV2 = ruta.startsWith('/v2/');
  if (auth !== 'Bearer ' + CLAVE) return esV2 ? err2(401, 'unauthorized', 'Unauthorized') : json({ error: 'Unauthorized' }, 401);
  // deno-lint-ignore no-explicit-any
  let cuerpo: any = null;
  const t = await req.text();
  if (t) { try { cuerpo = JSON.parse(t); } catch { return esV2 ? err2(400, 'invalid_json_body', 'Invalid JSON') : json({ error: 'Invalid JSON' }, 400); } }
  const recibido: Record<string, unknown> = { metodo: req.method, ruta, consulta: Object.fromEntries(u.searchParams), cuerpo, clave: true,
    idempotencia: req.headers.get('idempotency-key') };
  if (esV2) return await v2(req, ruta, u, auth, recibido);
  const contenido = cuerpo && typeof cuerpo.content === 'string' ? cuerpo.content : '';
  if (contenido.includes('repite-clave')) return json({ error: 'x'.repeat(290) + ' ' + auth + ' ' + 'y'.repeat(200) }, 400);
  // la clave escrita con escapes \uXXXX (el texto crudo no la deja ver; JSON.parse sí), justo donde el recorte de 500 la partiría
  if (contenido.includes('clave-escapada')) {
    const esc = [...auth].map((c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
    return new Response(`{"error":"${'x'.repeat(460)} ${esc} ${'y'.repeat(100)}"}`, { status: 400, headers: { 'Content-Type': 'application/json' } });
  }
  // una redirección a esta misma dirección: si la función la siguiera, llegaría a GET /posts y contestaría bien
  if (contenido.includes('redirige')) return new Response(null, { status: 302, headers: { Location: '?redirigido=1' } });
  if (contenido.includes('duplicado')) return json({ error: 'A post with this content already exists', existingPostId: 'f'.repeat(24) }, 409);
  if (contenido.includes('eco-clave')) recibido.auth = auth;

  // deno-lint-ignore no-explicit-any
  const post = (id: string, b: any) => ({
    _id: id, status: 'scheduled', scheduledFor: b?.scheduledFor ?? null, timezone: b?.timezone ?? 'UTC', content: b?.content ?? '',
    mediaItems: b?.mediaItems ?? [],
    // deno-lint-ignore no-explicit-any
    platforms: (Array.isArray(b?.platforms) ? b.platforms : []).map((p: any) => ({ ...p, status: 'pending' })),
    metadata: { falso: recibido },
  });
  if (ruta === '/webhooks/settings') {
    const sec = secreta(), url = URL_P;
    const op = req.method === 'GET' ? 'listar' : req.method === 'POST' ? 'alta' : req.method === 'DELETE' ? 'baja' : '';
    if (!op) return json({ error: 'Method not allowed' }, 405);
    if (op === 'alta' && !(cuerpo && typeof cuerpo.name === 'string' && typeof cuerpo.url === 'string' && Array.isArray(cuerpo.events) && typeof cuerpo.secret === 'string'))
      return json({ error: 'name, url, events and secret are required' }, 400);
    const wid = u.searchParams.get('webhookId') || u.searchParams.get('id');
    if (op === 'baja' && !wid) return json({ error: 'webhookId is required' }, 400);
    if (!url || !sec.startsWith('sb_secret_')) return json({ error: 'config' }, 500);
    const r = await fetch(`${url}/rest/v1/rpc/zernio_falso_webhooks`, { method: 'POST', headers: { apikey: sec, 'Content-Type': 'application/json' },
      body: JSON.stringify({ op, dato: op === 'baja' ? { id: wid } : op === 'alta' ? cuerpo : {} }) }).catch(() => null);
    if (!r || !r.ok) return json({ error: 'falta servidor/avisos-pruebas.sql' }, 500);
    const d = await r.json();
    if (op === 'listar') return json({ webhooks: d });
    if (op === 'alta') return json({ webhook: d }, 201);
    return d && d.borrado ? json({ success: true }) : json({ error: 'Not found' }, 404);
  }
  if (req.method === 'POST' && ruta === '/media/presign') {
    const nombre = encodeURIComponent(String(cuerpo?.filename ?? ''));
    // Con `size` (la orden `subir`): la URL de subida es la de este simulado, y lo pedido queda apuntado.
    if (cuerpo && cuerpo.size !== undefined) {
      const n = cuerpo.size;
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 8_000_000 || cuerpo.contentType !== 'image/jpeg' || !nombre)
        return json({ error: 'filename, contentType image/jpeg and size (1 to 8000000) are required' }, 400);
      if (!URL_P) return json({ error: 'config' }, 500);
      if (!(await apuntar({ que: 'presign', nombre: String(cuerpo.filename), n, tipo: cuerpo.contentType, auth: true }))) return FALTA_SQL();
      return json({ uploadUrl: `${URL_P}/functions/v1/zernio-falso/subir/${nombre}`, publicUrl: `https://falso.invalid/media/${nombre}`, expiresIn: 3600 });
    }
    return json({ uploadUrl: `https://falso.invalid/subir/${nombre}?tipo=${encodeURIComponent(String(cuerpo?.contentType ?? ''))}`,
      publicUrl: `https://falso.invalid/media/${nombre}`, expiresIn: 3600 });
  }
  if (req.method === 'GET' && ruta === '/accounts') return json({ accounts: CUENTAS });
  if (req.method === 'POST' && ruta === '/posts') return json({ post: post(id24(), cuerpo) }, 201);
  if (req.method === 'GET' && ruta === '/posts') {   // dos páginas, un post en cada una; la cuenta «muchas», 999 páginas
    const page = Math.max(1, +(u.searchParams.get('page') ?? 1) || 1);
    if (u.searchParams.get('accountId') === 'muchas') return json({ posts: [], pagination: { page, pages: 999, total: 99900 } });
    return json({ posts: page <= 2 ? [post('0'.repeat(23) + page, { content: 'falso ' + page })] : [], pagination: { page, pages: 2, total: 2 } });
  }
  const m = ruta.match(/^\/posts\/([^/]+)$/);
  // Un post por su id: el estado y la hora salen del principio del id (publicado…, publicando…, parcial…, fallido…, pronto… a 5
  // minutos, borrador…); cualquier otro, programado para mañana. Lleva la marca de la Mesa (`metadata.mesaSlot`) salvo `ajeno…`
  // (programado a mano); `mixto…` está programado para mañana pero una de sus plataformas ya salió, y `horaplat…`, para mañana con
  // una plataforma que sale en 5 minutos (lote 7).
  if (req.method === 'GET' && m) {
    const id = decodeURIComponent(m[1]);
    if (id.startsWith('horaplat')) {   // programado para mañana, pero su entrada de Instagram sale en 5 minutos
      const b = post(id, {});
      return json({ post: { ...b, metadata: { ...b.metadata, mesaSlot: 'falso' }, scheduledFor: new Date(Date.now() + 24 * 3600000).toISOString(),
        platforms: [{ platform: 'instagram', accountId: 'a'.repeat(24), status: 'pending', scheduledFor: new Date(Date.now() + 5 * 60000).toISOString() }] } });
    }
    if (id.startsWith('mixto')) {
      const b = post(id, {});
      return json({ post: { ...b, metadata: { ...b.metadata, mesaSlot: 'falso' }, scheduledFor: new Date(Date.now() + 24 * 3600000).toISOString(),
        platforms: [{ platform: 'instagram', accountId: 'a'.repeat(24), status: 'published' }] } });
    }
    const [status, cuando] = id.startsWith('publicado') ? ['published', -60] : id.startsWith('publicando') ? ['publishing', -1]
      : id.startsWith('parcial') ? ['partial', -60] : id.startsWith('fallido') ? ['failed', -60]
      : id.startsWith('pronto') ? ['scheduled', 5] : id.startsWith('borrador') ? ['draft', null] : ['scheduled', 24 * 60];
    const b = post(id, {});
    return json({ post: { ...b, metadata: id.startsWith('ajeno') ? b.metadata : { ...b.metadata, mesaSlot: 'falso' }, status, scheduledFor: cuando === null ? null : new Date(Date.now() + cuando * 60000).toISOString() } });
  }
  if (req.method === 'PUT' && m) return json({ post: post(decodeURIComponent(m[1]), cuerpo) });
  // Borrar: queda apuntado (`post/<id>`), para que la prueba vea qué borrados llegaron a Zernio.
  if (req.method === 'DELETE' && m) {
    if (!(await apuntar({ que: 'borrado', nombre: 'post/' + decodeURIComponent(m[1]), auth: true }))) return FALTA_SQL();
    return json({ message: 'Post deleted' });
  }
  return json({ error: 'Not found' }, 404);
});
