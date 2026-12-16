// Función `zernio` de la Mesa (Supabase Edge Function, Deno, sin dependencias). Traspaso C, lote 6; `subir`, `post`, `borrar` y
// `cuentas`, lote 7 de «Mesa 6.0».
// Lo de `presign`, `schedule`, `posts` y `update` de tools/zernio.mjs desde el servidor, para cuando la Mesa no está en el Mac que
// guarda la clave. La clave vive solo como secreto del proyecto (`ZERNIO_API_KEY`) y nunca sale: ni en una respuesta, ni en un
// error, ni en un registro (se tapa todo lo que llega de Zernio antes de recortarlo, lección 121, y otra vez al responder).
// Con `subir` la Mesa manda la foto en el cuerpo y la función la sube ella al almacén de Zernio, con una URL firmada que pide y que
// nunca sale; así la Mesa sube sin tools/zernio.mjs y sin almacén temporal.
// Solo Kevin: la sesión del que llama (la pasarela comprueba el JWT) y `public.es_dueno()`, preguntado con esa misma sesión.
// Las mismas guardas que el script, algo más estrictas: una fecha programada con menos de 10 minutos de margen se rechaza, y
// nada que publique ya (`publishNow` en cualquier sitio y a cualquier valor, ni otro campo «publicar ahora»); un post o un cambio
// solo con los campos que mandan las skills (lista blanca); y un `update` solo sobre un post programado o en borrador cuya hora,
// si el cambio no trae otra, tiene margen.
// La dirección de Zernio, del secreto `ZERNIO_BASE` (por omisión, la real); en el proyecto de pruebas apunta a `zernio-falso`.
// La aplica `node tools/web.mjs zernio <pruebas|real> [--si]`.
// Desde el lote 5 de «Mesa 10.0» (D-717), la API v2 de Zernio (`ZERNIO_BASE_V2`, por omisión https://api.zernio.com/v2), con las
// mismas órdenes y las mismas respuestas: lo que la v2 contesta distinto lo adapta la función (`slim`, `aV2`, `posts2`). La v1 de
// siempre (`ZERNIO_BASE`) queda de reserva: con el secreto `ZERNIO_VERSION=1` (`node tools/web.mjs zernio <p> --v1`) todo vuelve a
// ella. `presign`, el camino de antes, va siempre por la v1: en la v2 una subida pide un tercer paso que ese camino no da (D-719).
//   POST /functions/v1/zernio  { orden: 'presign', n }          → { ok: true, urls: [{ uploadUrl, publicUrl, expiresIn }] }
//                              { orden: 'schedule', post }      → { ok: true, post }
//                              { orden: 'posts', filtros? }     → { ok: true, posts }      filtros: account, status, platform, from, to
//                              { orden: 'post', id }            → { ok: true, post }       solo leer
//                              { orden: 'update', id, patch }   → { ok: true, post }
//                              { orden: 'borrar', id }          → { ok: true, borrado: true, id }   en borrador, fallido o programado con margen
//                              { orden: 'cuentas' }             → { ok: true, cuentas: [{ id, platform, username, displayName, isActive }] }
//   POST /functions/v1/zernio?orden=subir&huella=<sha256 en 64 hex minúsculas>, Content-Type: image/jpeg, el cuerpo = la foto
//                              (un JPEG de 8.000.000 bytes como mucho) → { ok: true, publicUrl, bytes, huella }
// Las órdenes JSON no llevan consulta; `subir` lleva solo `orden` y `huella` (otra cosa: `forma`).
// Un rechazo llega con HTTP 200 y { ok: false, error: { codigo, http, mensaje, … } }, como las funciones `mesa_*`: hay que mirar
// `ok` siempre. Solo lo que no llega a la función (sin sesión: lo para la pasarela) es un error HTTP.

const URL_P = Deno.env.get('SUPABASE_URL') ?? '';
// Solo la clave nueva publicable del proyecto (`sb_publishable_…`), que Supabase pone en el entorno; nunca la heredada (anon),
// apagada y revocada (D-280).
const nuevas = (n: string) => { try { const v = JSON.parse(Deno.env.get(n) ?? '{}').default; return typeof v === 'string' ? v : ''; } catch { return ''; } };
const PUBLICA = nuevas('SUPABASE_PUBLISHABLE_KEYS');
const CLAVE = (Deno.env.get('ZERNIO_API_KEY') ?? '').trim();
const BASE = ((Deno.env.get('ZERNIO_BASE') ?? '').trim() || 'https://zernio.com/api/v1').replace(/\/+$/, '');
const BASE2 = ((Deno.env.get('ZERNIO_BASE_V2') ?? '').trim() || 'https://api.zernio.com/v2').replace(/\/+$/, '');
const V1 = (Deno.env.get('ZERNIO_VERSION') ?? '').trim() === '1';   // la reserva (D-717): todo por la v1, como antes
const INCLUYE = 'metadata,platformOptions';   // en la v2, sin `include` un post no trae ni la marca de la Mesa ni sus opciones
const MARGEN_MS = 10 * 60 * 1000;   // un scheduledFor pasado lo publica Zernio en el acto: se deja margen (como tools/zernio.mjs)
const MAX_CUERPO = 200_000;         // caracteres del pedido: un carrusel de 20 fotos con su caption cabe de sobra
const MAX_PAGINAS = 50;             // `posts`: 5.000 como mucho; más, que se estrechen los filtros
const MAX_FOTO = 8_000_000;         // `subir`: el JPEG más grande que admite Instagram por la API (8 MB)
const HUELLA = /^[0-9a-f]{64}$/;    // `subir`: el SHA-256 de la foto, en minúsculas
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(Z|[+-](\d{2}):(\d{2}))$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;  // sin puntos ni barras: nunca otra ruta de Zernio
const SUBIDA = /^[A-Za-z0-9_-]{1,128}$/;   // el id de una subida de la v2, sin puntos ni barras (D-717)

// La clave (y su forma dentro de un JSON) no sale nunca. Con menos de 16 caracteres la función no arranca (`config`).
const tapar = (t: string) => {
  if (CLAVE.length < 16) return t;
  const enJson = JSON.stringify(CLAVE).slice(1, -1);
  return t.split(CLAVE).join('[clave]').split(enJson).join('[clave]');
};

// La Mesa la llama desde su origen; una copia en este Mac, solo en el proyecto de pruebas (`ZERNIO_CORS_LOCAL`, que pone
// tools/web.mjs). Ni el portal de clientes (no la usa) ni `github.io`: ese origen lo comparte cualquier web de Pages de la cuenta.
const LOCAL = (Deno.env.get('ZERNIO_CORS_LOCAL') ?? '').trim() === '1';
const PERMITIDO = (o: string | null) => !!o && (o === 'https://mesa.uribevisuals.studio'
  || (LOCAL && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(o)));
const cors = (origen: string | null) => ({
  ...(PERMITIDO(origen) ? { 'Access-Control-Allow-Origin': origen as string } : {}),
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
});
const responder = (cuerpo: unknown, origen: string | null, estado = 200) =>
  new Response(tapar(JSON.stringify(cuerpo)), { status: estado, headers: { ...cors(origen), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
// Una clave nueva va solo en `apikey`; la sesión de quien llama, en Authorization.
const cab = (clave: string, token?: string) => {
  const h: Record<string, string> = { apikey: clave };
  if (token) h.Authorization = token;
  return h;
};

class Rechazo extends Error {
  codigo: string; http: number; extra: Record<string, unknown>;
  constructor(codigo: string, http: number, mensaje: string, extra: Record<string, unknown> = {}) {
    super(mensaje); this.codigo = codigo; this.http = http; this.extra = extra;
  }
}
const forma = (m: string) => new Rechazo('forma', 400, m);
// deno-lint-ignore no-explicit-any
const objeto = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const corto = (v: unknown) => String(v).slice(0, 40);

// Solo Kevin: `mesa_yo()` con la sesión de quien llama (D-262): la cuenta dueña y, con el interruptor encendido, un código de su
// app de los últimos 30 días (`valido`, lo mismo que `es_dueno()`). Kevin sin código: `verificacion`. Un cliente del portal,
// alguien sin cliente o sin sesión: `permiso` o `sesion`, sin datos.
async function soloKevin(auth: string) {
  if (!/^Bearer [A-Za-z0-9._-]+$/.test(auth)) throw new Rechazo('sesion', 401, 'sin sesión');
  let r: Response;
  try {
    r = await fetch(`${URL_P}/rest/v1/rpc/mesa_yo`, { method: 'POST', headers: { ...cab(PUBLICA, auth), 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(10000) });
  } catch { throw new Rechazo('servidor', 502, 'no se pudo comprobar la sesión'); }
  if (r.status === 401) throw new Rechazo('sesion', 401, 'sin sesión');
  if (r.status === 403) throw new Rechazo('permiso', 403, 'sin permiso');
  if (!r.ok) throw new Rechazo('servidor', 502, 'no se pudo comprobar la sesión');
  const yo = await r.json().catch(() => null);
  if (!objeto(yo) || yo.dueno !== true) throw new Rechazo('permiso', 403, 'sin permiso');
  if (yo.valido !== true) throw new Rechazo('verificacion', 401, 'falta el código de tu app: escríbelo para seguir');
}

// Una llamada a Zernio. Lo que contesta se tapa antes de leerlo o recortarlo.
// deno-lint-ignore no-explicit-any
async function zernio(metodo: string, ruta: string, o: { cuerpo?: unknown; consulta?: Record<string, unknown>; cabeceras?: Record<string, string>; cualquiera?: boolean; v2?: boolean } = {}): Promise<any> {
  const qs = o.consulta ? '?' + new URLSearchParams(Object.entries(o.consulta).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])) : '';
  let r: Response;
  try {
    r = await fetch((o.v2 ? BASE2 : BASE) + ruta + qs, {
      method: metodo,
      headers: { authorization: 'Bearer ' + CLAVE, ...(o.cuerpo !== undefined ? { 'content-type': 'application/json' } : {}), ...(o.cabeceras ?? {}) },
      body: o.cuerpo !== undefined ? JSON.stringify(o.cuerpo) : undefined,
      signal: AbortSignal.timeout(60000),
      redirect: 'manual',   // la clave no sigue a otra dirección
    });
  } catch { throw new Rechazo('red', 504, 'Zernio no contestó'); }
  const texto = tapar(await r.text());
  // deno-lint-ignore no-explicit-any
  let js: any = null; try { js = texto ? JSON.parse(texto) : {}; } catch { /* no es JSON */ }
  if (!r.ok) {
    // Lo leído del JSON se tapa otra vez antes de recortarlo: Zernio podría escribir la clave con escapes (\uXXXX), que el texto
    // crudo no deja ver y JSON.parse sí deshace.
    // En la v2 el error es un objeto: {error: {code, message, details, …}} (D-717); se dice su mensaje y su código.
    const e2 = js && objeto(js.error) ? js.error : null;
    const dice = tapar(e2 && typeof e2.message === 'string' ? e2.message + (typeof e2.code === 'string' ? ` (${e2.code})` : '')
      : js && typeof (js.error || js.message) === 'string' ? js.error || js.message : tapar(js ? JSON.stringify(js) : texto).slice(0, 300));   // releído sin escapes: tapar ve la clave
    // sus detalles: `details` o, si no lo trae (sus 400 de validación), `param` e `issues` (comprobado en lo real)
    const d2 = !e2 ? undefined : e2.details != null ? e2.details
      : e2.issues !== undefined || e2.param != null ? { ...(e2.param != null ? { param: e2.param } : {}), ...(e2.issues !== undefined ? { issues: e2.issues } : {}) } : undefined;
    const det = d2 !== undefined ? tapar(JSON.stringify(d2)) : js && js.details !== undefined ? tapar(JSON.stringify(js.details)) : '';
    const detalles = det && det.length <= 2000 ? { details: JSON.parse(det) } : {};
    throw new Rechazo('zernio', 502, `Zernio ${r.status}: ${dice}`.slice(0, 500), { zernio: r.status, ...detalles,
      ...(js && typeof js.existingPostId === 'string' ? { existingPostId: tapar(js.existingPostId).slice(0, 64) } : {}) });
  }
  if (!objeto(js) && !o.cualquiera) throw new Rechazo('zernio', 502, 'Zernio contestó algo que no se entiende');   // `cualquiera`: un DELETE puede contestar sin un objeto
  return js;
}

// Lo que publicaría ya: `publishNow` (a cualquier valor, también false) u otro campo «publicar/postear/enviar ahora», en cualquier
// sitio del JSON.
const PUBLICA_YA = /^(publish|post|send)[_-]?(now|immediately|immediate)$/i;
function publicaYa(v: unknown, prof = 0): string | null {
  if (prof > 32) throw forma('el JSON anida demasiado');
  if (Array.isArray(v)) { for (const x of v) { const k = publicaYa(x, prof + 1); if (k) return k; } return null; }
  if (objeto(v)) for (const [k, x] of Object.entries(v)) { if (PUBLICA_YA.test(k)) return k; const d = publicaYa(x, prof + 1); if (d) return d; }
  return null;
}

// El instante de una fecha ISO 8601 con Z o diferencia horaria, o NaN. Estricta: el lector de fechas de JavaScript acepta textos
// raros («mañana a las 10Z») y días que no existen (30 de febrero), y Zernio podría leerlos de otra forma.
function instante(t: string): number {
  const m = ISO.exec(t);
  if (!m) return NaN;
  const [a, me, d, h, mi, s] = [m[1], m[2], m[3], m[4], m[5], m[6] ?? '0'].map(Number);
  if (me < 1 || me > 12 || d < 1 || d > new Date(Date.UTC(a, me, 0)).getUTCDate() || h > 23 || mi > 59 || s > 59) return NaN;
  if (m[7] !== 'Z' && (+m[8] > 14 || +m[9] > 59)) return NaN;
  return Date.parse(t);
}

// Lista blanca: un post o un cambio solo lleva los campos que mandan las skills (feed-preparation y diseno-historias) y con su
// forma; cualquier otro (un `status`, una hora con otro nombre, un campo de cola…) se rechaza antes de llegar a Zernio, así nada
// que Zernio entienda como «publicar ya» pasa por un nombre que la función no conoce. Las horas y el borrador los mira
// comprobarTiempos.
type Regla = (v: unknown, donde: string) => void;
const libre: Regla = () => {};
const texto = (max: number, re?: RegExp): Regla => (v, d) => {
  if (typeof v !== 'string' || v.length > max || (re && !re.test(v))) throw forma(`${d} está mal escrito`);
};
const fraccion: Regla = (v, d) => { if (typeof v !== 'number' || !(v >= 0 && v <= 1)) throw forma(`${d}: un número de 0 a 1`); };
const indice: Regla = (v, d) => { if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > 19) throw forma(`${d}: la diapositiva, de 0 a 19`); };
const lista = (r: Regla, max: number): Regla => (v, d) => {
  if (!Array.isArray(v) || v.length > max) throw forma(`${d}: una lista (como mucho ${max})`);
  v.forEach((x, i) => r(x, `${d}[${i}]`));
};
const campos = (c: Record<string, Regla>): Regla => (v, d) => {
  if (!objeto(v)) throw forma(`${d}: un objeto`);
  for (const [k, x] of Object.entries(v)) {
    if (!Object.hasOwn(c, k)) throw forma(`«${corto(k)}» no va en ${d} (${Object.keys(c).join(', ')})`);
    c[k](x, `${d}.${k}`);
  }
};
const USUARIO = /^[A-Za-z0-9._]+$/;
const metadatos: Regla = (v, d) => {   // las marcas de la Mesa (mesaSlot, mesaStory, mesaClient), solo texto
  if (!objeto(v)) throw forma(`${d}: un objeto`);
  for (const [k, x] of Object.entries(v)) {
    if (!/^mesa[A-Za-z]{1,30}$/.test(k)) throw forma(`«${corto(k)}» no va en ${d} (mesaSlot, mesaStory, mesaClient)`);
    texto(200)(x, `${d}.${k}`);
  }
};
const POST = campos({
  content: texto(10000),
  mediaItems: lista(campos({ type: texto(10, /^(image|video)$/), url: texto(2000, /^https:\/\/[^\s]+$/) }), 20),
  platforms: lista(campos({
    platform: texto(30, /^[a-z_]+$/), accountId: texto(64, /^[A-Za-z0-9]+$/), scheduledFor: libre,
    platformSpecificData: campos({
      contentType: texto(10, /^story$/), locationId: texto(40, /^\d+$/),
      userTags: lista(campos({ username: texto(64, USUARIO), x: fraccion, y: fraccion, mediaIndex: indice }), 20),
      collaborators: lista(texto(64, USUARIO), 10),
    }),
  }), 5),
  scheduledFor: libre, timezone: texto(64, /^[A-Za-z0-9_+\-/]+$/), isDraft: libre, metadata: metadatos,
});

// La guarda que importa: nada sale ya por accidente (tools/zernio.mjs `checkTiming`, más estricta: también con isDraft se mira cada
// fecha que venga, un scheduledFor null o vacío no vale, la fecha es ISO estricta y un borrador solo deja de serlo con su fecha).
function comprobarTiempos(b: Record<string, unknown>, nuevo: boolean) {
  const campo = publicaYa(b);
  if (campo) throw new Rechazo('publicar_ya', 400, `${corto(campo)} no está permitido: esta función solo programa`);
  if (b.isDraft !== undefined && typeof b.isDraft !== 'boolean') throw forma('isDraft tiene que ser true o false');
  if (b.platforms !== undefined && !Array.isArray(b.platforms)) throw forma('platforms tiene que ser una lista: [{platform, accountId}]');
  const plataformas = (b.platforms as unknown[] | undefined) ?? [];
  if (plataformas.some((p) => !objeto(p))) throw forma('cada plataforma es un objeto: {platform, accountId}');
  if (nuevo && !b.isDraft && !b.scheduledFor) throw forma('falta scheduledFor (sin él Zernio lo guarda como borrador; para eso, isDraft: true)');
  if (!nuevo && b.isDraft === false && !b.scheduledFor) throw forma('para que deje de ser borrador hace falta scheduledFor, con margen');
  const horas = [b.scheduledFor, ...plataformas.map((p) => (p as Record<string, unknown>).scheduledFor)].filter((t) => t !== undefined);
  for (const t of horas) {
    if (typeof t !== 'string' || !ISO.test(t)) throw forma(`scheduledFor «${corto(t)}» tiene que ser una fecha ISO con Z o la diferencia horaria (p. ej. 2026-11-03T17:00:00Z)`);
    const ms = instante(t);
    if (!Number.isFinite(ms)) throw forma(`scheduledFor «${corto(t)}» no es una fecha que exista`);
    if (ms < Date.now() + MARGEN_MS) throw new Rechazo('margen', 400, `scheduledFor «${corto(t)}» es pasado o falta menos de ${MARGEN_MS / 60000} min: Zernio lo publicaría ya`);
  }
  if (nuevo && !b.isDraft && !plataformas.length) throw forma('falta platforms: [{platform, accountId}]');
}

// Lo mismo que enseña tools/zernio.mjs de cada post.
const errorDe = (e: unknown) => (typeof e === 'string' && e ? e : objeto(e) && typeof e.message === 'string' && e.message ? e.message : '');
// deno-lint-ignore no-explicit-any
const slim = (p: any) => p && ({
  id: p._id ?? p.id, status: p.status, scheduledFor: p.scheduledFor, timezone: p.timezone,   // en la v2, `id` (D-717)
  // deno-lint-ignore no-explicit-any
  content: p.content, media: (p.mediaItems || []).map((m: any) => m && m.url),
  // deno-lint-ignore no-explicit-any
  platforms: (p.platforms || []).map((x: any) => {
    const d = (x && (x.platformOptions || x.platformSpecificData)) || {};   // en la v2, `platformOptions` (D-717)
    return {
      platform: x.platform, accountId: x.accountId && (x.accountId._id || x.accountId), status: x.status,
      ...(d.locationId ? { locationId: d.locationId } : {}),
      // deno-lint-ignore no-explicit-any
      ...(Array.isArray(d.userTags) && d.userTags.length ? { userTags: d.userTags.map((t: any) => (t && typeof t === 'object' ? `${t.username}${t.mediaIndex ? ' #' + t.mediaIndex : ''}` : String(t))) } : {}),
      ...(Array.isArray(d.collaborators) && d.collaborators.length ? { collaborators: d.collaborators } : {}),
      ...(x.platformPostUrl ? { url: x.platformPostUrl } : {}), ...(x.errorMessage ? { error: x.errorMessage } : {}),
      ...(!x.errorMessage && errorDe(x.error) ? { error: errorDe(x.error) } : {}),   // en la v2, `error` (un texto o {message})
    };
  }),
  ...(p.metadata && typeof p.metadata === 'object' && Object.keys(p.metadata).length ? { metadata: p.metadata } : {}),
});

const hex = (d: ArrayBuffer) => Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (t: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));

const idDe = (v: unknown) => {
  if (typeof v !== 'string' || !ID.test(v)) throw forma('id: el id del post en Zernio');
  return v;
};
const https = (v: unknown): v is string => typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v);

// ---- La v2 (D-717) ----------------------------------------------------------------------------------------------------------
// Un post o un cambio de las skills, como lo pide la v2: `platformSpecificData` se llama `platformOptions` (la v2 rechaza el nombre
// de antes); lo demás, igual. Ya pasó la lista blanca y la guarda de las horas.
// deno-lint-ignore no-explicit-any
function aV2(b: Record<string, any>) {
  if (!Array.isArray(b.platforms)) return { ...b };
  // deno-lint-ignore no-explicit-any
  return { ...b, platforms: b.platforms.map((p: Record<string, any>) => {
    if (!objeto(p) || !('platformSpecificData' in p)) return p;
    const { platformSpecificData, ...resto } = p;
    return { ...resto, platformOptions: platformSpecificData };
  }) };
}
// Un post de la v2 con su marca y sus opciones (sin `include` no las trae). Un id de trabajo (`job_post_<id>`, si la v2 contesta 202:
// toca publicarlo ya, lo que las guardas no dejan) se lee como el post que nombra. Un post que vuelve sin su marca (la v2 puede no
// dar `include` al crear o cambiar) se vuelve a leer con ella, para devolver lo mismo que la v1; si esa lectura falla, el post ya
// está hecho: se devuelve lo que dio (D-717).
const leer2 = (id: string) => zernio('GET', '/posts/' + encodeURIComponent(id), { v2: true, consulta: { include: INCLUYE } });
// deno-lint-ignore no-explicit-any
async function postDe2(r: any) {
  if (objeto(r) && typeof r.id === 'string' && /^job_post_[A-Za-z0-9_-]{1,64}$/.test(r.id)) return await leer2(r.id.slice(9));
  if (objeto(r) && !objeto(r.metadata) && typeof r.id === 'string' && ID.test(r.id)) { try { return await leer2(r.id); } catch { return r; } }
  return r;
}
// `posts` por la v2, con los filtros de siempre (account, status, platform, from, to en días): la v2 pide fechas con hora, pagina
// por cursor, no deja `status` con la cuenta sin una ventana de 31 días como mucho ni `platform` sin la cuenta: lo que no deja
// filtrar a Zernio se filtra aquí, sobre lo que da. Con 5.000 o más (su `total`), `tope` sin pedir el resto.
async function posts2(f: Record<string, string>) {
  const q: Record<string, string> = { limit: '100', include: INCLUYE + ',total' };
  // deno-lint-ignore no-explicit-any
  const aqui: ((p: any) => boolean)[] = [];
  if (f.accountId) q.accountId = f.accountId;
  if (f.status) { if (f.accountId) aqui.push((p) => objeto(p) && p.status === f.status); else q.status = f.status; }
  if (f.platform) {
    // deno-lint-ignore no-explicit-any
    if (f.accountId) q.platform = f.platform; else aqui.push((p) => objeto(p) && Array.isArray(p.platforms) && p.platforms.some((x: any) => objeto(x) && x.platform === f.platform));
  }
  if (f.dateFrom) q.fromDate = f.dateFrom + 'T00:00:00Z';   // el día entero, en UTC, como la v1 (comprobado en el real: los mismos)
  if (f.dateTo) q.toDate = f.dateTo + 'T23:59:59Z';
  const todos: unknown[] = [];
  const tope = new Rechazo('tope', 413, `más de ${MAX_PAGINAS * 100} posts: estrecha los filtros (account, status, from, to)`);
  let cursor = '';
  for (let pagina = 1; ; pagina++) {
    const r = await zernio('GET', '/posts', { v2: true, consulta: { ...q, ...(cursor ? { cursor } : {}) } });
    // una respuesta sin su lista no es «ninguno»: la skill daría por no programado lo que sí lo está
    if (!Array.isArray(r.data)) throw new Rechazo('zernio', 502, 'Zernio no dio la lista de posts');
    const pg = objeto(r.pagination) ? r.pagination : {};
    if (objeto(pg.total) && +pg.total.count > MAX_PAGINAS * 100) throw tope;   // en cuanto lo dice, sin pedir más páginas
    todos.push(...r.data);
    cursor = pg.hasMore === true && typeof pg.nextCursor === 'string' && pg.nextCursor ? pg.nextCursor : '';
    if (!cursor) break;
    if (pagina >= MAX_PAGINAS) throw tope;
  }
  return todos.filter((p) => aqui.every((x) => x(p)));
}

// Solo un post hecho desde la Mesa (con su marca: `metadata.mesaSlot` o `mesaStory`); uno que Kevin programó a mano, en zernio.com.
// deno-lint-ignore no-explicit-any
function deLaMesa(ya: Record<string, any>, donde = 'cámbialo en zernio.com') {
  const md = objeto(ya.metadata) ? ya.metadata : {};
  if (!(typeof md.mesaSlot === 'string' && md.mesaSlot) && !(typeof md.mesaStory === 'string' && md.mesaStory))
    throw new Rechazo('ajeno', 409, `este post no se hizo desde la Mesa: ${donde}`);
}

// Lo primero de una respuesta (hasta `max` bytes) como texto, sin leer el resto: el error del almacén puede ser de cualquier tamaño.
async function leerPoco(r: Response, max: number) {
  if (!r.body) return '';
  const l = r.body.getReader(), trozos: Uint8Array[] = [];
  let n = 0;
  try {
    while (n < max) { const x = await l.read(); if (x.done) break; trozos.push(x.value); n += x.value.byteLength; }
  } catch { /* lo leído vale */ }
  await l.cancel().catch(() => {});
  const b = new Uint8Array(Math.min(n, max)); let i = 0;
  for (const x of trozos) { const k = Math.min(x.byteLength, b.length - i); if (k <= 0) break; b.set(x.subarray(0, k), i); i += k; }
  return new TextDecoder().decode(b);
}

// El cuerpo de `subir`, por trozos y con tope: aunque Content-Length mintiera, nunca se guarda en memoria más de MAX_FOTO.
async function leerFoto(req: Request) {
  const trozos: Uint8Array[] = [];
  let n = 0;
  try {
    const lector = req.body ? req.body.getReader() : null;
    while (lector) {
      const t = await lector.read();
      if (t.done) break;
      n += t.value.byteLength;
      if (n > MAX_FOTO) { await lector.cancel().catch(() => {}); throw new Rechazo('cuerpo', 413, `la foto pasa de ${MAX_FOTO} bytes (8 MB)`); }
      trozos.push(t.value);
    }
  } catch (e) {
    if (e instanceof Rechazo) throw e;
    throw new Rechazo('cuerpo', 400, 'la foto no llegó entera');
  }
  if (!n) throw new Rechazo('cuerpo', 400, 'la foto llegó vacía');
  const foto = new Uint8Array(n);
  let i = 0;
  for (const t of trozos) { foto.set(t, i); i += t.byteLength; }
  return foto;
}

// `subir`: la foto llega en el cuerpo; la función pide a Zernio una URL firmada para ella y la sube con esa URL. La URL de subida
// nunca sale (solo la pública), y el PUT al almacén va sin la clave (es otra dirección: una URL firmada no la necesita).
async function subir(req: Request, q: URLSearchParams) {
  if ([...q.keys()].some((k) => k !== 'orden' && k !== 'huella') || q.getAll('orden').length !== 1 || q.getAll('huella').length !== 1)
    throw forma('subir lleva en la consulta solo orden=subir y huella=<sha256 de la foto>');
  const huella = q.get('huella') ?? '';
  if (!HUELLA.test(huella)) throw forma('huella: el SHA-256 de la foto, 64 cifras hexadecimales en minúscula');
  if (req.headers.get('content-type') !== 'image/jpeg') throw forma('subir va con la foto en el cuerpo y Content-Type: image/jpeg');
  // Antes de leer nada: el tamaño que dice la cabecera.
  // Sin la cabecera (una pasarela puede mandarla por trozos), el tope lo pone leerFoto mientras lee.
  const largo = req.headers.get('content-length');
  if (largo !== null && !/^\d{1,12}$/.test(largo)) throw new Rechazo('cuerpo', 400, 'el tamaño de la foto (Content-Length) está mal escrito');
  if (largo !== null && +largo > MAX_FOTO) throw new Rechazo('cuerpo', 413, `la foto pasa de ${MAX_FOTO} bytes (8 MB)`);
  const foto = await leerFoto(req);
  if (foto.byteLength < 3 || foto[0] !== 0xff || foto[1] !== 0xd8 || foto[2] !== 0xff) throw forma('no es un JPEG');
  if (hex(await crypto.subtle.digest('SHA-256', foto)) !== huella) throw new Rechazo('huella', 400, 'la foto no llegó entera: su huella no es la que dice');
  const nombre = `mesa-${Date.now()}-${huella.slice(0, 12)}.jpg`;
  // En la v2 (D-717): `POST /media/uploads`, con su clave de idempotencia (nueva en cada subida: una repetida daría la URL de antes,
  // quizá caducada), da `{id, uploadUrl, url}`; después del PUT, `POST /media/uploads/<id>/complete` la confirma y da su `url`.
  const r = V1 ? await zernio('POST', '/media/presign', { cuerpo: { filename: nombre, contentType: 'image/jpeg', size: foto.byteLength } })
    : await zernio('POST', '/media/uploads', { v2: true, cuerpo: { filename: nombre, contentType: 'image/jpeg', size: foto.byteLength }, cabeceras: { 'idempotency-key': crypto.randomUUID() } });
  if (!V1 && objeto(r)) r.publicUrl = r.url;
  if (!https(r.uploadUrl) || !https(r.publicUrl)) throw new Rechazo('zernio', 502, 'Zernio no dio las URL de subida');
  if (!V1 && !(typeof r.id === 'string' && SUBIDA.test(r.id))) throw new Rechazo('zernio', 502, 'Zernio no dio el id de la subida');
  let s: Response;
  try {
    s = await fetch(r.uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: foto, redirect: 'manual', signal: AbortSignal.timeout(60000) });
  } catch { throw new Rechazo('subida', 504, 'el almacén de Zernio no contestó'); }
  if (s.status < 200 || s.status > 299) {
    // Del error del almacén, solo su código (p. ej. <Code>AccessDenied</Code>), tapado: nunca su texto, que puede repetir la URL
    // firmada o la ruta de la foto.
    const t = tapar(await leerPoco(s, 16384));
    const cod = /<Code>([A-Za-z]{1,60})<\/Code>/.exec(t);
    throw new Rechazo('subida', 502, `el almacén de Zernio contestó ${s.status}${cod ? ` (${cod[1]})` : ''}`, { almacen: s.status });
  }
  await s.body?.cancel().catch(() => {});
  if (V1) return { publicUrl: r.publicUrl, bytes: foto.byteLength, huella };
  const c = await zernio('POST', '/media/uploads/' + encodeURIComponent(r.id) + '/complete', { v2: true });
  if (objeto(c) && (c.status === 'failed' || c.error)) throw new Rechazo('zernio', 502, 'Zernio no confirmó la subida');
  const url = https(c.url) ? c.url : r.publicUrl;
  return { publicUrl: url, bytes: foto.byteLength, huella };
}

const FILTROS: Record<string, [RegExp, string]> = {
  account: [/^[A-Za-z0-9]{1,64}$/, 'accountId'], status: [/^[a-z_]{1,30}$/, 'status'], platform: [/^[a-z_]{1,30}$/, 'platform'],
  from: [DIA, 'dateFrom'], to: [DIA, 'dateTo'],
};

const ORDENES: Record<string, { campos: string[]; hacer: (p: Record<string, unknown>) => Promise<Record<string, unknown>> }> = {
  // El camino de antes (MESA.startZernio): siempre por la v1, también sin la reserva (D-719).
  presign: { campos: ['n'], async hacer(p) {
    const k = p.n === undefined ? 1 : p.n;
    if (typeof k !== 'number' || !Number.isInteger(k) || k < 1 || k > 20) throw forma('n: entre 1 y 20 (un carrusel de Instagram admite hasta 20)');
    const urls = [];
    for (let i = 0; i < k; i++) {
      const r = await zernio('POST', '/media/presign', { cuerpo: { filename: `mesa-${Date.now()}-${i + 1}.jpg`, contentType: 'image/jpeg' } });
      if (typeof r.uploadUrl !== 'string' || typeof r.publicUrl !== 'string') throw new Rechazo('zernio', 502, 'Zernio no dio las URL de subida');
      urls.push({ uploadUrl: r.uploadUrl, publicUrl: r.publicUrl, expiresIn: r.expiresIn });
    }
    return { urls };
  } },
  schedule: { campos: ['post'], async hacer(p) {
    const b = p.post;
    if (!objeto(b)) throw forma('post: el JSON del post, como el de tools/zernio.mjs schedule');
    POST(b, 'post');
    comprobarTiempos(b, true);
    // el mismo cuerpo, la misma clave: un reintento tras un corte devuelve el post ya creado en vez de uno segundo
    const clave = await sha256(JSON.stringify(b));
    if (!V1) return { post: slim(await postDe2(await zernio('POST', '/posts', { v2: true, cuerpo: aV2(b), cabeceras: { 'idempotency-key': clave } }))) };
    const r = await zernio('POST', '/posts', { cuerpo: b, cabeceras: { 'idempotency-key': clave } });
    return { post: slim(r.post || r) };
  } },
  posts: { campos: ['filtros'], async hacer(p) {
    const f = p.filtros === undefined ? {} : p.filtros;
    if (!objeto(f)) throw forma('filtros: {account, status, platform, from, to}');
    const consulta: Record<string, string> = {};
    for (const [k, v] of Object.entries(f)) {
      if (!Object.hasOwn(FILTROS, k)) throw forma(`filtro desconocido «${corto(k)}»: account, status, platform, from o to`);
      if (v === undefined || v === null || v === '') continue;
      if (typeof v !== 'string' || !FILTROS[k][0].test(v)) throw forma(`el filtro ${k} está mal escrito`);
      consulta[FILTROS[k][1]] = v;
    }
    if (!V1) return { posts: (await posts2(consulta)).map(slim) };
    const todos: unknown[] = [];
    for (let page = 1; ; page++) {
      const r = await zernio('GET', '/posts', { consulta: { page, limit: 100, ...consulta } });
      todos.push(...(Array.isArray(r.posts) ? r.posts : []));
      const paginas = r.pagination ? (+r.pagination.pages || 1) : 1;
      // en cuanto Zernio dice que hay más de 50 páginas, sin pedirlas: estrechar los filtros
      if (paginas > MAX_PAGINAS) throw new Rechazo('tope', 413, `más de ${MAX_PAGINAS * 100} posts: estrecha los filtros (account, status, from, to)`);
      if (page >= paginas) break;
    }
    return { posts: todos.map(slim) };
  } },
  update: { campos: ['id', 'patch'], async hacer(p) {
    if (typeof p.id !== 'string' || !ID.test(p.id)) throw forma('id: el id del post en Zernio');
    const b = p.patch;
    if (!objeto(b)) throw forma('patch: lo que cambia del post');
    POST(b, 'patch');
    if (b.metadata !== undefined) throw forma('metadata no se cambia: la marca de la Mesa la pone el post al crearse');   // nadie se la pone a uno hecho a mano
    comprobarTiempos(b, false);
    // Solo un post programado o en borrador; y uno que se queda con su hora (el cambio no trae otra ni lo deja en borrador),
    // solo si esa hora tiene margen: editar uno fallido, a punto de salir o ya pasado podría publicarlo en el acto.
    const actual = V1 ? await zernio('GET', '/posts/' + encodeURIComponent(p.id)) : await leer2(p.id);
    const ya = objeto(actual.post) ? actual.post : actual;
    const estado = typeof ya.status === 'string' ? ya.status : '';
    deLaMesa(ya);
    if (estado !== 'scheduled' && estado !== 'draft') throw new Rechazo('estado', 409, `el post está «${corto(estado || '?')}»: solo se cambia uno programado o en borrador`);
    const borrador = b.isDraft === true || (estado === 'draft' && b.isDraft === undefined);
    if (!b.scheduledFor && !borrador) {
      const ms = typeof ya.scheduledFor === 'string' ? Date.parse(ya.scheduledFor) : NaN;   // la de Zernio: su formato
      if (!(ms >= Date.now() + MARGEN_MS)) throw new Rechazo('margen', 400, `el post sale «${corto(ya.scheduledFor)}»: falta menos de ${MARGEN_MS / 60000} min o ya pasó; manda también un scheduledFor con margen`);
    }
    // en la v2, PATCH (lo que no viene se queda como estaba, como el PUT de la v1)
    if (!V1) return { post: slim(await postDe2(await zernio('PATCH', '/posts/' + encodeURIComponent(p.id), { v2: true, cuerpo: aV2(b) }))) };
    const r = await zernio('PUT', '/posts/' + encodeURIComponent(p.id), { cuerpo: b });
    return { post: slim(r.post || r) };
  } },
  // Solo leer: un post por su id, resumido como en `posts`.
  post: { campos: ['id'], async hacer(p) {
    if (!V1) return { post: slim(await leer2(idDe(p.id))) };
    const r = await zernio('GET', '/posts/' + encodeURIComponent(idDe(p.id)));
    return { post: slim(r.post || r) };
  } },
  // Borrar un post: antes, el post. Solo uno en borrador o fallido, o programado con margen: uno a punto de salir, publicándose o ya
  // publicado (también a medias) no se toca desde aquí.
  borrar: { campos: ['id'], async hacer(p) {
    const id = idDe(p.id);
    const actual = V1 ? await zernio('GET', '/posts/' + encodeURIComponent(id)) : await leer2(id);
    const ya = objeto(actual.post) ? actual.post : actual;
    const estado = typeof ya.status === 'string' ? ya.status : '';
    deLaMesa(ya, 'bórralo en zernio.com');
    // Cada plataforma también: solo las que aún no salieron (pendiente, programada, borrador o fallida, sin dirección publicada), y
    // ninguna con su propia hora sin margen.
    // deno-lint-ignore no-explicit-any
    const plats: Record<string, any>[] = Array.isArray(ya.platforms) ? ya.platforms.filter(objeto) : [];
    const salio = plats.find((x) => !/^(pending|scheduled|draft|failed)?$/.test(String(x.status ?? '')) || x.platformPostUrl);
    if (salio) throw new Rechazo('estado', 409, `una de sus plataformas está «${corto(salio.status ?? '?')}»: no se borra desde aquí`);
    if (estado === 'scheduled') {
      const horas = [ya.scheduledFor, ...plats.map((x) => x.scheduledFor)].filter((v) => typeof v === 'string').map((v) => [v, Date.parse(v)] as [string, number]);
      const primera = horas.length ? horas.reduce((a, x) => (Number.isNaN(x[1]) || x[1] < a[1] ? x : a)) : null;   // la más próxima (una ilegible, la primera)
      if (!primera || !(primera[1] >= Date.now() + MARGEN_MS)) throw new Rechazo('margen', 400, `el post sale «${corto(primera ? primera[0] : '?')}»: falta menos de ${MARGEN_MS / 60000} min o ya pasó, y no se borra desde aquí`);
    } else if (estado !== 'draft' && estado !== 'failed') {
      throw new Rechazo('estado', 409, `el post está «${corto(estado || '?')}»: solo se borra uno en borrador, fallido o programado con margen`);
    }
    await zernio('DELETE', '/posts/' + encodeURIComponent(id), { cualquiera: true, v2: !V1 });
    return { borrado: true, id };
  } },
  // Solo leer: las cuentas conectadas, con lo que enseña tools/zernio.mjs accounts y nada más (ni sus tokens, ni su perfil, ni sus
  // metadatos).
  cuentas: { campos: [], async hacer() {
    // en la v2, {data, pagination} por cursor (D-717): como mucho 10 páginas, de las que da Zernio
    // deno-lint-ignore no-explicit-any
    const r: any = V1 ? await zernio('GET', '/accounts') : { accounts: [] };
    for (let pagina = 1, cursor = ''; !V1 && pagina <= 10; pagina++) {
      const l = await zernio('GET', '/accounts', { v2: true, ...(cursor ? { consulta: { cursor } } : {}) });
      if (!Array.isArray(l.data)) throw new Rechazo('zernio', 502, 'Zernio no dio la lista de cuentas');
      r.accounts.push(...l.data);
      const pg = objeto(l.pagination) ? l.pagination : {};
      cursor = pg.hasMore === true && typeof pg.nextCursor === 'string' ? pg.nextCursor : '';
      if (!cursor) break;
    }
    if (!Array.isArray(r.accounts)) throw new Rechazo('zernio', 502, 'Zernio no dio la lista de cuentas');
    const simple = (v: unknown) => (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? v : null);
    // deno-lint-ignore no-explicit-any
    const cuentas = r.accounts.filter(objeto).map((a: Record<string, any>) => ({
      id: simple(a._id || a.id), platform: simple(a.platform), username: simple(a.username), displayName: simple(a.displayName), isActive: simple(a.isActive),
    }));
    return { cuentas };
  } },
};

async function leerPedido(req: Request) {
  const t = await req.text();
  if (t.length > MAX_CUERPO) throw new Rechazo('cuerpo', 413, `el pedido pasa de ${MAX_CUERPO / 1000} KB`);
  let p: unknown;
  try { p = JSON.parse(t); } catch { throw new Rechazo('cuerpo', 400, 'el pedido no es JSON'); }
  if (!objeto(p)) throw new Rechazo('cuerpo', 400, 'el pedido es un objeto: {orden, …}');
  if (p.orden === 'subir') throw forma('subir va con la foto en el cuerpo: ?orden=subir&huella=<sha256>, con Content-Type: image/jpeg');
  if (typeof p.orden !== 'string' || !Object.hasOwn(ORDENES, p.orden)) throw new Rechazo('orden', 400, 'orden: presign, subir, schedule, posts, post, update, borrar o cuentas');
  const campo = publicaYa(p);   // en cualquier sitio del pedido, también fuera del post
  if (campo) throw new Rechazo('publicar_ya', 400, `${corto(campo)} no está permitido: esta función solo programa`);
  const sobra = Object.keys(p).find((k) => k !== 'orden' && !ORDENES[p.orden].campos.includes(k));
  if (sobra) throw forma(`«${corto(sobra)}» no va en ${p.orden} (${ORDENES[p.orden].campos.join(', ')})`);
  return p;
}

// Lo que quede del cuerpo se lee y se tira antes de contestar (hasta 16 MB y 10 s): si la función contesta mientras la foto aún sube, la
// pasarela corta la conexión y quien llama recibe un 503 en vez de su rechazo.
// Solo en `subir` y solo tras `soloKevin` (nadie más ocupa la función), hasta 2 × 8 MB y 10 s.
async function descartar(req: Request) {
  if (!req.body || req.bodyUsed) return;
  const largo = req.headers.get('content-length');
  if (largo !== null && !(+largo <= 2 * MAX_FOTO)) { await req.body.cancel().catch(() => {}); return; }
  const fin = Date.now() + 10000;
  try {
    const l = req.body.getReader();
    for (let n = 0; ;) {
      const queda = fin - Date.now();
      let reloj = 0;
      // deno-lint-ignore no-explicit-any
      const t: any = queda > 0 ? await Promise.race([l.read(), new Promise((f) => { reloj = setTimeout(() => f(null), queda); })]) : null;
      clearTimeout(reloj);
      if (!t || n > 2 * MAX_FOTO) { await l.cancel().catch(() => {}); break; }
      if (t.done) break;
      n += t.value.byteLength;
    }
  } catch { /* ya no queda nada que leer */ }
}

Deno.serve(async (req) => {
  const origen = req.headers.get('origin');
  let drenar = false;
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origen) });
  try {
    if (req.method !== 'POST') throw new Rechazo('metodo', 405, 'solo POST');
    if (!URL_P || !PUBLICA.startsWith('sb_publishable_')) throw new Rechazo('config', 500, 'falta la clave publicable del proyecto en el servidor');
    await soloKevin(req.headers.get('authorization') ?? '');
    drenar = new URL(req.url).searchParams.get('orden') === 'subir';
    if (CLAVE.length < 16 || !/^https:\/\/[^/]+/.test(BASE) || !/^https:\/\/[^/]+/.test(BASE2)) throw new Rechazo('config', 500, 'falta la clave o la dirección de Zernio en el servidor (node tools/web.mjs zernio …)');
    // `subir`, por la consulta (la foto va en el cuerpo); las demás, en JSON y sin consulta: así nadie mezcla las dos formas.
    const q = new URL(req.url).searchParams;
    if (q.get('orden') === 'subir') return responder({ ok: true, ...(await subir(req, q)) }, origen);
    if ([...q.keys()].length) throw forma('la consulta solo va con orden=subir: las demás órdenes, en JSON y sin consulta');
    const p = await leerPedido(req);
    return responder({ ok: true, ...(await ORDENES[p.orden as string].hacer(p)) }, origen);
  } catch (e) {
    // Nunca el mensaje de un fallo inesperado: podría llevar cualquier cosa.
    const r = e instanceof Rechazo ? e : new Rechazo('servidor', 500, 'fallo inesperado');
    // también a Kevin sin el código de su app (es su cuenta: `mesa_yo()` ya dijo que es el dueño)
    if (drenar || (r.codigo === 'verificacion' && new URL(req.url).searchParams.get('orden') === 'subir')) await descartar(req);
    return responder({ ok: false, error: { codigo: r.codigo, http: r.http, mensaje: r.message, ...r.extra } }, origen);
  }
});
