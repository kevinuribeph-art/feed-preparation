// Función `avisos` de la Mesa (Supabase Edge Function, Deno, sin dependencias). Lote 5 de «Mesa 6.0».
// Avisos nativos en el iPhone de Kevin: Web Push estándar (RFC 8030, cifrado `aes128gcm` de RFC 8291 y VAPID ES256 de RFC 8292,
// con WebCrypto, sin librerías) con el cuerpo declarativo de WebKit (iOS 18.4) a la app de la pantalla de inicio. Solo a
// `https://*.push.apple.com/` (en el proyecto de pruebas, también al servicio simulado `push-falso` de ese mismo proyecto):
// cualquier otro host ni se intenta. El contrato, en .claude/rediseno/mesa-60/scripts/lote-5/contrato.md (fuera de git).
//   POST /functions/v1/avisos/tic     la pasada de cada minuto (la tarea de `tools/web.mjs avisos-tarea`, o `mesa_avisos_probar`):
//                                     cabecera `x-avisos-tic` = AVISOS_TIC (una llave propia, en Vault). Manda lo que toca con `t`
//                                     en (ahora − 15 min, ahora] y aún no enviado, lo nuevo del portal (`auto.cliente`), el resumen
//                                     de las 21:00 (`auto.resumen`), los fallos de Zernio que no salieron al momento, lo que Zernio
//                                     publicó (`publicadas`, con `ppub` o `hpub`: «Publicado · <nombre>», D-648) y los «Probar
//                                     aviso» en cola. Más de 3 en una pasada: uno solo, «N avisos». En pruebas (AVISOS_PRUEBAS=1),
//                                     `{ "ahora": ISO }` en el cuerpo fija la hora; en el real, nunca.
//   POST /functions/v1/avisos/zernio  el aviso automático de Zernio: `X-Zernio-Signature` = HMAC-SHA256 en hex del cuerpo crudo con
//                                     AVISOS_ZERNIO_SECRETO (sin cabecera o sin secreto: 401; no coincide: 400). Solo `post.failed`,
//                                     `post.partial` y `post.published` (D-648; lo demás, 200 y nada); cada evento una vez; un fallo,
//                                     con su casilla, avisa al momento; una publicada solo se guarda (la avisa la pasada).
//                                     Contesta en menos de 5 s (los avisos al servicio, como mucho 2,5 s; si no, salen en la pasada).
// Se despliega sin JWT (`verify_jwt` false): a `tic` lo llama pg_net con su llave y a `zernio`, Zernio con su firma. Ni la clave
// pública de la Mesa ni una sesión abren nada aquí; la Mesa habla con el servidor por sus funciones `mesa_avisos_*`.
// La base, con la clave secreta nueva del proyecto (`sb_secret_…`, que Supabase pone en el entorno): `mesa_avisos_tic`,
// `mesa_avisos_hecho` y `mesa_zernio_guardar`, solo para `service_role`. Nunca las heredadas (D-280).
// Secretos (los pone `node tools/web.mjs avisos <pruebas|real>`): AVISOS_VAPID_PUBLICA (65 bytes, base64url), AVISOS_VAPID_PRIVADA
// (la `d`, 32 bytes, base64url), AVISOS_ZERNIO_SECRETO, AVISOS_TIC, AVISOS_BASE (en el real, https://mesa.uribevisuals.studio/movil.html)
// y AVISOS_PRUEBAS (1 solo en el proyecto de pruebas).
// Nunca, ni en un registro ni en una respuesta: una clave, un secreto, un `endpoint` entero, `p256dh` ni `auth` (un error de
// `fetch` lleva la dirección: ni se lee su mensaje).

const TE = new TextEncoder();
const env = (n: string): string => (typeof Deno !== 'undefined' ? (Deno.env.get(n) ?? '') : '').trim();
const nuevas = (n: string): string => { try { const v = JSON.parse(env(n) || '{}').default; return typeof v === 'string' ? v : ''; } catch { return ''; } };

export const VENTANA_MS = 15 * 60 * 1000;    // nunca un aviso más atrasado
export const SUB = 'https://mesa.uribevisuals.studio';
const MAX_ZERNIO = 256 * 1024;                // el cuerpo de un evento de Zernio
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})$/;
const APPLE = /^https:\/\/([a-z0-9-]+\.)+push\.apple\.com\/[A-Za-z0-9._~%+=/-]{1,1900}$/;

// ---------- Ayudantes ----------
export const b64u = (b: Uint8Array): string => {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
export const deB64u = (t: string): Uint8Array => {
  if (!/^[A-Za-z0-9_-]*={0,2}$/.test(t)) throw new Error('base64url');
  const u = t.replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/');
  const s = atob(u + '==='.slice((u.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};
export const juntar = (...partes: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) { out.set(p, i); i += p.length; }
  return out;
};
const hex = (b: Uint8Array): string => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const sha256 = async (b: Uint8Array): Promise<Uint8Array> => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
// deno-lint-ignore no-explicit-any
const objeto = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
export const corta = (t: unknown, n: number): string => {
  const s = String(t ?? '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
};

// Igual en tiempo constante: las dos se resumen antes (mismo largo) y se comparan todos los bytes.
export async function igualSeguro(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([sha256(TE.encode(a)), sha256(TE.encode(b))]);
  let d = a.length === b.length ? 0 : 1;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

export async function hmacHex(secreto: string, datos: Uint8Array): Promise<string> {
  const k = await crypto.subtle.importKey('raw', TE.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', k, datos)));
}

// La firma del caption (§2 del contrato): los 12 primeros hex del SHA-256 (UTF-8) del texto sin espacios a los lados, con
// `\r\n` → `\n` y en NFC. La Mesa la calcula igual sobre su caption final (`capFinal`).
export async function firmaDe(texto: string): Promise<string> {
  const t = texto.trim().replace(/\r\n/g, '\n').normalize('NFC');
  return hex(await sha256(TE.encode(t))).slice(0, 12);
}

// ---------- Web Push: cifrado aes128gcm (RFC 8291) y VAPID (RFC 8292) ----------
async function hkdf(sal: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8));
}

// El cuerpo cifrado para una suscripción: cabecera (sal, rs = 4096, la clave pública efímera) y un solo registro con su
// delimitador 0x02. `efimera` y `sal`, solo para comprobarlo con valores fijos.
export async function cifrar(texto: string, p256dh: string, auth: string, o: { efimera?: CryptoKeyPair; sal?: Uint8Array } = {}): Promise<Uint8Array> {
  const ua = deB64u(p256dh), secreto = deB64u(auth);
  if (ua.length !== 65 || ua[0] !== 4 || secreto.length !== 16) throw new Error('claves de la suscripción');
  const claro = juntar(TE.encode(texto), new Uint8Array([2]));
  if (claro.length + 16 > 4096) throw new Error('aviso demasiado largo');
  const uaClave = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const par = o.efimera ?? (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaClave }, par.privateKey, 256));
  const ikm = await hkdf(secreto, ecdh, juntar(TE.encode('WebPush: info\u0000'), ua, as), 32);
  const sal = o.sal ?? crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, TE.encode('Content-Encoding: aes128gcm\u0000'), 16);
  const nonce = await hkdf(sal, ikm, TE.encode('Content-Encoding: nonce\u0000'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, k, claro));
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096);
  return juntar(sal, rs, new Uint8Array([as.length]), as, cifrado);
}

// La cabecera Authorization de VAPID: un JWT ES256 con `aud` = el origen del endpoint, `exp` a 1 h (≤ 12 h) y `sub` = la Mesa.
const CLAVES_VAPID = new Map<string, CryptoKey>();
export async function vapid(endpoint: string, publica: string, privada: string, ahoraS = Math.floor(Date.now() / 1000)): Promise<string> {
  let k = CLAVES_VAPID.get(publica);
  if (!k) {
    const pub = deB64u(publica);
    if (pub.length !== 65 || pub[0] !== 4 || deB64u(privada).length !== 32) throw new Error('claves VAPID');
    k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: privada.replace(/=+$/, ''), x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true },
      { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    CLAVES_VAPID.set(publica, k);
  }
  const cab = b64u(TE.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const cuerpo = b64u(TE.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: ahoraS + 3600, sub: SUB })));
  const firma = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, TE.encode(cab + '.' + cuerpo)));
  return `vapid t=${cab}.${cuerpo}.${b64u(firma)}, k=${publica.replace(/=+$/, '')}`;
}

// El cuerpo declarativo (§5): título, texto y adónde lleva (`AVISOS_BASE` + `#` + la ruta del iPhone). Siempre cabe en 4 KB.
export function carga(a: { titulo: string; cuerpo?: string; abrir?: string }, base: string): string {
  const abrir = /^[A-Za-z0-9][A-Za-z0-9/_.~:|%-]{0,299}$/.test(a.abrir || '') ? a.abrir : 'hoy';
  return JSON.stringify({ web_push: 8030, notification: { title: corta(a.titulo, 120) || 'Mesa', body: corta(a.cuerpo || '', 700),
    navigate: base + '#' + abrir, lang: 'es-ES', dir: 'ltr', silent: false } });
}

// ---------- Qué toca en una pasada (sin red: se comprueba en Node) ----------
export type Aviso = { titulo: string; cuerpo: string; abrir: string; urgente: boolean; ttl: number };
type Fila = Record<string, unknown>;

export const CATEGORIA: Record<string, string> = {
  auth_expired: 'la cuenta pidió volver a conectarse', user_content: 'Instagram no aceptó el contenido',
  platform_rate_limit: 'Instagram pidió esperar', quota_exhausted: 'se acabó el cupo de Zernio',
  platform_rejected: 'Instagram la rechazó', account_issue: 'problema con la cuenta',
};
const ruta = (...p: string[]): string => p.map((x) => encodeURIComponent(x)).join('/');
// La página de un cliente en el iPhone: un esporádico, la suya (D-386); uno de solo contenido, la suya (D-312); los demás, Clientes.
const rutaCliente = (id: string, servicio: string): string => (servicio === 'sesiones' ? ruta('esp', id) : servicio === 'contenido' ? ruta('cli', id) : 'clientes');

// Un fallo de Zernio (§4): «No se publicó: Aurora · Carta de invierno», cuerpo «Zernio: la cuenta pidió volver a conectarse.».
export function avisoFallo(z: Fila): Aviso {
  const que = z.evento === 'post.partial' ? 'Salió a medias' : 'No se publicó';
  const de = [str(z.cliente), str(z.nombre)].filter(Boolean).join(' · ');
  const cat = CATEGORIA[str(z.categoria)];
  const abrir = z.historia ? ruta('his', str(z.tablero), str(z.historia)) : z.slot ? ruta('pub', str(z.tablero), str(z.slot)) : 'hoy';
  return { titulo: de ? `${que}: ${de}` : `${que} una publicación`, cuerpo: cat ? `Zernio: ${cat}.` : 'Zernio no dijo por qué.', abrir, urgente: true, ttl: 86400 };
}

// Lo que Zernio publicó (D-648): «Publicado · F.A 2.1», debajo su cliente, abre la publicación; una historia, «Publicada · Historia»
// (en el servidor no se casa con su tablero: abre Hoy). Sin prisa: la pasada lo agrupa con lo demás (D-476).
export function avisoPublicado(z: Fila): Aviso {
  const cli = str(z.cliente);
  if (z.es_historia === true) return { titulo: 'Publicada · Historia', cuerpo: cli, abrir: 'hoy', urgente: false, ttl: 3600 };
  return { titulo: `Publicado · ${str(z.nombre) || 'una publicación'}`, cuerpo: cli, abrir: z.slot ? ruta('pub', str(z.tablero), str(z.slot)) : 'hoy', urgente: false, ttl: 3600 };
}
// Un fallo de una historia avisa con su casilla, `hfallo`; una lista de antes, sin ella, con la de las publicaciones (D-648)
const falloOn = (auto: Fila, z: Fila): boolean => (z.es_historia === true && typeof auto.hfallo === 'boolean' ? auto.hfallo : auto.fallo === true);
const FALLOS = new Set(['post.failed', 'post.partial']);

// Lo del portal, uno por cliente y pasada: «Aurora aprobó Carta de invierno», «… pidió cambios en …», «… comentó …»; varios del
// mismo cliente, «Aurora: 3 respuestas». Nada de lo que escribió Kevin ni las retiradas.
export function avisosPortal(p: { aprobaciones?: Fila[]; comentarios?: Fila[]; comentarios_sesion?: Fila[] }): Aviso[] {
  const porCli = new Map<string, { cliente: string; servicio: string; items: (Aviso & { linea: string; hora: string })[] }>();
  const poner = (f: Fila, a: Aviso, linea: string) => {
    const id = str(f.cliente_id);
    if (!porCli.has(id)) porCli.set(id, { cliente: str(f.cliente) || id, servicio: str(f.servicio), items: [] });
    porCli.get(id)!.items.push({ ...a, linea, hora: str(f.hora) });
  };
  const dondePub = (f: Fila) => (f.tablero && f.slot ? ruta('pub', str(f.tablero), str(f.slot)) : rutaCliente(str(f.cliente_id), str(f.servicio)));
  for (const f of p.aprobaciones || []) {
    if (f.kevin === true || (f.decision !== 'aprobada' && f.decision !== 'cambios')) continue;
    const cli = str(f.cliente) || str(f.cliente_id), nombre = str(f.nombre) || 'una publicación';
    if (f.decision === 'aprobada') poner(f, { titulo: `${cli} aprobó ${nombre}`, cuerpo: str(f.autor) || 'En su web', abrir: dondePub(f), urgente: true, ttl: 3600 }, `Aprobó ${nombre}`);
    else poner(f, { titulo: `${cli} pidió cambios en ${nombre}`, cuerpo: f.motivo ? `«${corta(f.motivo, 160)}»` : (str(f.autor) || 'En su web'), abrir: dondePub(f), urgente: true, ttl: 3600 }, `Pidió cambios en ${nombre}`);
  }
  for (const f of p.comentarios || []) {
    if (f.kevin === true) continue;
    const cli = str(f.cliente) || str(f.cliente_id), nombre = str(f.nombre) || 'una publicación';
    poner(f, { titulo: `${cli} comentó ${nombre}`, cuerpo: `«${corta(f.texto, 160)}»`, abrir: dondePub(f), urgente: true, ttl: 3600 }, `Comentó ${nombre}`);
  }
  for (const f of p.comentarios_sesion || []) {
    if (f.kevin === true) continue;
    const cli = str(f.cliente) || str(f.cliente_id), titulo = str(f.titulo) || 'una sesión';
    poner(f, { titulo: `${cli} comentó ${titulo}`, cuerpo: `«${corta(f.texto, 160)}»`, abrir: f.sesion ? ruta('ses', str(f.sesion)) : rutaCliente(str(f.cliente_id), str(f.servicio)), urgente: true, ttl: 3600 }, `Comentó ${titulo}`);
  }
  const out: Aviso[] = [];
  for (const [id, g] of porCli) {
    g.items.sort((a, b) => (a.hora < b.hora ? -1 : a.hora > b.hora ? 1 : 0));
    if (g.items.length === 1) { const { linea: _l, hora: _h, ...a } = g.items[0]; out.push(a); continue; }
    out.push({ titulo: `${g.cliente}: ${g.items.length} respuestas`, cuerpo: g.items.map((x) => x.linea).join(' · '), abrir: rutaCliente(id, g.servicio), urgente: true, ttl: 3600 });
  }
  return out;
}

// El resumen de las 21:00 (hora de la lista): «Hoy: 3 publicadas · 1 no se publicó», con los nombres en el cuerpo. Con las
// publicaciones del día programadas o publicadas que ya pasaron (no las que ni se programaron: revisión funcional, M3), y los fallos de Zernio del día. Sin nada que contar, no avisa.
export function avisoResumen(pubs: Fila[], fallos: Fila[], ahoraMs: number): Aviso | null {
  const no = fallos.filter((z) => z.evento === 'post.failed'), medias = fallos.filter((z) => z.evento === 'post.partial');
  const conFallo = new Set(fallos.map((z) => str(z.mesa)).filter(Boolean));
  const hechas = pubs.filter((p) => (p.estado === 'programado' || p.estado === 'publicado') && !conFallo.has(`${str(p.tablero)}|${str(p.id)}`)
    && (!ISO.test(str(p.t)) || Date.parse(str(p.t)) <= ahoraMs));
  if (!hechas.length && !fallos.length) return null;
  const n = (k: number, uno: string, varios: string) => `${k} ${k === 1 ? uno : varios}`;
  const partes = [hechas.length || !fallos.length ? n(hechas.length, 'publicada', 'publicadas') : '',
    no.length ? (no.length === 1 ? '1 no se publicó' : `${no.length} no se publicaron`) : '',
    medias.length ? (medias.length === 1 ? '1 salió a medias' : `${medias.length} salieron a medias`) : ''].filter(Boolean);
  const nombre = (x: Fila) => str(x.nombre) || str(x.cliente) || 'una publicación';
  const cuerpo = [hechas.length ? hechas.map((p) => [str(p.cliente), str(p.nombre)].filter(Boolean).join(' · ') || 'una publicación').join(', ') : '',
    no.length ? 'No se publicó: ' + no.map(nombre).join(', ') : '', medias.length ? 'A medias: ' + medias.map(nombre).join(', ') : ''].filter(Boolean).join('. ');
  return { titulo: 'Hoy: ' + partes.join(' · '), cuerpo, abrir: 'hoy', urgente: false, ttl: 3600 };
}

// Lo que devuelve `mesa_avisos_tic`, decidido: qué avisos salen (ya agrupados), las claves que quedan como enviadas, los eventos
// de Zernio que quedan avisados, el cursor del portal y los aparatos con «Probar aviso».
// deno-lint-ignore no-explicit-any
export function decidir(d: any): { envios: Aviso[]; claves: string[]; zernio: string[]; cursor: Fila; probar: string[] } {
  const ahora = Date.parse(d.ahora);
  const auto = objeto(d.auto) ? d.auto : {};
  const ya = new Set<string>(Array.isArray(d.enviados) ? d.enviados : []);
  const items: Aviso[] = [], claves: string[] = [], zernio: string[] = [];
  for (const a of Array.isArray(d.avisos) ? d.avisos : []) {
    const t = Date.parse(str(a.t)), k = str(a.k);
    if (!k || !(t > ahora - VENTANA_MS && t <= ahora) || ya.has(k) || claves.includes(k)) continue;
    claves.push(k);
    // `urgente`: solo lo de la cola del servidor (el principio de un bloqueo de LaLiga, la guardia ciega o parada: lote 6); los de
    // la lista de la Mesa no lo llevan y siguen como siempre.
    items.push({ titulo: str(a.titulo), cuerpo: str(a.cuerpo), abrir: str(a.abrir) || 'hoy', urgente: a.urgente === true, ttl: 3600 });
  }
  const loc = objeto(d.local) ? d.local : {};
  const kr = 'resumen|' + str(loc.dia);
  if (auto.resumen === true && loc.dia && loc.h === 21 && typeof loc.m === 'number' && loc.m < 15 && !ya.has(kr)) {
    claves.push(kr);
    const r = avisoResumen(Array.isArray(d.pubs) ? d.pubs : [], (Array.isArray(d.zernio_dia) ? d.zernio_dia : []).filter((z: Fila) => FALLOS.has(str(z.evento))), ahora);   // only failures (D-648)
    if (r) items.push(r);
  }
  if (auto.cliente === true) items.push(...avisosPortal(objeto(d.portal) ? d.portal : {}));
  for (const z of Array.isArray(d.zernio) ? d.zernio : []) {
    zernio.push(str(z.id));
    if (!FALLOS.has(str(z.evento))) continue;   // a published one never as a failure (D-648)
    if (falloOn(auto, z)) items.push(avisoFallo(z));
  }
  for (const z of Array.isArray(d.publicadas) ? d.publicadas : []) {
    zernio.push(str(z.id));
    if (str(z.evento) === 'post.published' && (z.es_historia === true ? auto.hpub : auto.ppub) === true) items.push(avisoPublicado(z));
  }
  const envios = items.length > 3
    ? [{ titulo: `${items.length} avisos`, cuerpo: items.map((x) => x.titulo).join(' · '), abrir: 'hoy', urgente: items.some((x) => x.urgente), ttl: Math.max(...items.map((x) => x.ttl)) }]
    : items;
  const probar = (Array.isArray(d.aparatos) ? d.aparatos : []).filter((a: Fila) => a.probar === true).map((a: Fila) => str(a.endpoint));
  return { envios, claves, zernio, cursor: objeto(d.cursor) ? d.cursor : {}, probar };
}

// Un evento de Zernio, en la forma que guarda `mesa_zernio_guardar`. Se lee con holgura (`event` o `type`; el post en `post`,
// `data.post` o `data`; el error y su categoría en la plataforma que falló o en el post). Sin id, uno de su contenido (sus
// reintentos son el mismo cuerpo). Null: un evento que no es un fallo ni una publicada (se ignora; también el de prueba de Zernio,
// `webhook.test`).
// deno-lint-ignore no-explicit-any
export async function normalizar(js: any, crudo: Uint8Array): Promise<Fila | null> {
  if (!objeto(js)) return null;
  const evento = str(js.event) || str(js.type);
  if (evento !== 'post.failed' && evento !== 'post.partial' && evento !== 'post.published') return null;
  if (js.test === true) return null;   // a test send of Zernio, never as if it were real (revisión de seguridad, B2)
  const data = objeto(js.data) ? js.data : {};
  const post = objeto(js.post) ? js.post : objeto(data.post) ? data.post : (data._id || data.id ? data : {});
  let id = str(js.id) || str(js.eventId) || str(data.eventId);
  if (!/^[A-Za-z0-9_.:-]{1,100}$/.test(id)) id = 'sin-id-' + hex(await sha256(crudo)).slice(0, 32);
  const pid = str(post._id) || str(post.id);
  const meta = objeto(post.metadata) ? post.metadata : objeto(js.metadata) ? js.metadata : {};
  const metadata = Object.fromEntries(Object.entries(meta).filter(([k, v]) => /^mesa[A-Za-z]{0,30}$/.test(k) && typeof v === 'string' && v.length <= 200).slice(0, 10));
  const plats = Array.isArray(post.platforms) ? post.platforms.filter(objeto) : [];
  const mala = plats.find((p: Fila) => p.status === 'failed' || p.errorMessage || p.error) || {};
  const textoDe = (v: unknown) => (typeof v === 'string' ? v : objeto(v) ? str(v.message) : '');
  const catDe = (v: unknown) => (objeto(v) ? str(v.category) || str(v.errorCategory) : '');
  const pub = evento === 'post.published';   // a published one: no error to read (D-648)
  const error = pub ? '' : textoDe(mala.errorMessage) || textoDe(mala.error) || textoDe(post.errorMessage) || textoDe(post.error) || textoDe(js.error);
  const categoria = pub ? '' : (str(mala.errorCategory) || catDe(mala.error) || str(post.errorCategory) || catDe(post.error) || str(js.errorCategory) || catDe(js.error)).toLowerCase();
  const contenido = typeof post.content === 'string' && post.content.trim() ? post.content : null;
  return {
    id, evento,
    post: /^[A-Za-z0-9_-]{1,64}$/.test(pid) ? pid : null,
    metadata: Object.keys(metadata).length ? metadata : null,
    programada: ISO.test(str(post.scheduledFor)) ? str(post.scheduledFor) : null,
    error: error ? corta(error, 500) : null,
    categoria: /^[a-z_]{1,60}$/.test(categoria) ? categoria : null,
    hora: [pub ? str(post.publishedAt) : '', str(js.timestamp), str(js.createdAt), str(js.occurredAt)].find((t) => ISO.test(t)) ?? null,   // a published one, when it went out (revisión de seguridad, B1)
    firma: contenido ? await firmaDe(contenido) : null,
  };
}

// ---------- Mandar ----------
type Cfg = { url: string; secreta: string; publica: string; privada: string; base: string; tic: string; zsec: string; pruebas: boolean; falso: string };
type Aparato = { endpoint: string; p256dh: string; auth: string; probar?: boolean };
type Estado = 'ok' | 'baja' | 'fallo';

// El destino: Apple, o en pruebas el simulado de este mismo proyecto. Cualquier otro, ni se intenta.
export const destinoOk = (e: string, pruebas: boolean, falso: string): boolean => APPLE.test(e)
  || (pruebas && !!falso && e.startsWith(falso) && /^[A-Za-z0-9_-]{1,40}\/[A-Za-z0-9_-]{1,100}$/.test(e.slice(falso.length)));

async function mandar(cfg: Cfg, ap: Aparato, a: Aviso, espera: number): Promise<Estado | null> {
  if (!destinoOk(ap.endpoint, cfg.pruebas, cfg.falso)) return null;
  try {
    const datos = await cifrar(carga(a, cfg.base), ap.p256dh, ap.auth);
    const r = await fetch(ap.endpoint, {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(espera), body: datos,
      headers: { Authorization: await vapid(ap.endpoint, cfg.publica, cfg.privada), 'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream', TTL: String(a.ttl), Urgency: a.urgente ? 'high' : 'normal' },
    });
    await r.body?.cancel().catch(() => {});
    if (r.status === 404 || r.status === 410) return 'baja';
    return r.status >= 200 && r.status < 300 ? 'ok' : 'fallo';
  } catch { return 'fallo'; }
}

// Cada aviso a cada aparato, a la vez; por aparato, lo peor que contestó el servicio manda (`baja` > `fallo` > `ok`).
async function mandarTodos(cfg: Cfg, pares: [Aparato, Aviso][], espera: number) {
  const res = await Promise.all(pares.map(([ap, a]) => mandar(cfg, ap, a, espera).then((e) => [ap.endpoint, e] as const)));
  const por = new Map<string, Estado>();
  const peso = { ok: 0, fallo: 1, baja: 2 };
  for (const [e, s] of res) if (s && (!por.has(e) || peso[s] > peso[por.get(e)!])) por.set(e, s);
  return [...por].map(([endpoint, estado]) => ({ endpoint, estado }));
}

// deno-lint-ignore no-explicit-any
async function rpc(cfg: Cfg, fn: string, args: unknown): Promise<any> {
  const r = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: cfg.secreta, 'Content-Type': 'application/json' },
    body: JSON.stringify(args), signal: AbortSignal.timeout(15000) });
  if (!r.ok) { await r.body?.cancel().catch(() => {}); throw new Error(`${fn}: ${r.status}`); }
  return await r.json();
}

const json = (cuerpo: unknown, estado = 200) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const mal = (codigo: string, http: number, mensaje: string) => json({ ok: false, error: { codigo, http, mensaje } }, http);

async function tic(req: Request, cfg: Cfg): Promise<Response> {
  if (cfg.tic.length < 32 || !(await igualSeguro(req.headers.get('x-avisos-tic') ?? '', cfg.tic))) {
    await req.body?.cancel().catch(() => {});
    return mal('llave', 401, 'sin la llave de la pasada');
  }
  let ahora: string | null = null;
  const t = await req.text();
  if (cfg.pruebas && t.length) {
    if (t.length > 2000) return mal('cuerpo', 413, 'el cuerpo es solo { "ahora": ISO }');
    let b: unknown; try { b = JSON.parse(t); } catch { return mal('cuerpo', 400, 'el cuerpo no es JSON'); }
    if (objeto(b) && b.ahora !== undefined) {
      if (typeof b.ahora !== 'string' || !ISO.test(b.ahora) || !Number.isFinite(Date.parse(b.ahora))) return mal('cuerpo', 400, 'ahora: una hora ISO');
      ahora = b.ahora;
    }
  }
  const d = await rpc(cfg, 'mesa_avisos_tic', { ahora });
  if (!d || d.ok !== true) return mal('servidor', 500, 'la pasada no empezó');
  if (d.ocupado) return json({ ok: true, ocupado: true });
  let hecho: Record<string, unknown> = { soltar: true };
  try {
    const plan = decidir(d);
    const aps: Aparato[] = Array.isArray(d.aparatos) ? d.aparatos : [];
    const pares: [Aparato, Aviso][] = [];
    for (const a of plan.envios) for (const ap of aps) pares.push([ap, a]);
    const prueba: Aviso = { titulo: 'Probar aviso', cuerpo: 'Así te llegarán los avisos de la Mesa.', abrir: 'hoy', urgente: true, ttl: 600 };
    for (const e of plan.probar) { const ap = aps.find((x) => x.endpoint === e); if (ap) pares.push([ap, prueba]); }
    const estados = await mandarTodos(cfg, pares, 8000);
    hecho = { enviados: plan.claves, zernio: plan.zernio, cursor: plan.cursor, aparatos: estados, probados: plan.probar, soltar: true };
    return json({ ok: true, avisos: plan.envios.length, aparatos: aps.length, probados: plan.probar.length,
      bajas: estados.filter((x) => x.estado === 'baja').length, fallos: estados.filter((x) => x.estado === 'fallo').length });
  } finally {
    // Lo hecho (y soltar la pasada) siempre: un fallo a medias no deja la pasada tomada 50 s.
    await rpc(cfg, 'mesa_avisos_hecho', { hecho }).catch(() => {});
  }
}

async function zernio(req: Request, cfg: Cfg): Promise<Response> {
  const largo = +(req.headers.get('content-length') ?? 0);
  if (largo > MAX_ZERNIO) { await req.body?.cancel().catch(() => {}); return mal('cuerpo', 413, 'demasiado grande'); }
  const crudo = new Uint8Array(await req.arrayBuffer());
  if (crudo.length > MAX_ZERNIO) return mal('cuerpo', 413, 'demasiado grande');
  const firma = (req.headers.get('x-zernio-signature') ?? '').trim().toLowerCase().replace(/^sha256=/, '');
  if (cfg.zsec.length < 16 || !firma) return mal('firma', 401, 'sin firma');
  if (!(await igualSeguro(firma, await hmacHex(cfg.zsec, crudo)))) return mal('firma', 400, 'la firma no coincide');
  let js: unknown;
  try { js = JSON.parse(new TextDecoder().decode(crudo)); } catch { return mal('cuerpo', 400, 'no es JSON'); }
  const ev = await normalizar(js, crudo);
  if (!ev) return json({ ok: true, ignorado: true });
  const g = await rpc(cfg, 'mesa_zernio_guardar', { evento: ev });
  if (!g || g.ok !== true) return mal('servidor', 500, 'no se guardó');
  if (g.nuevo && g.avisar && FALLOS.has(str(ev.evento))) {   // a published one, by the pass (D-648)
    // Al momento, con poco margen: lo que no salga aquí, lo recoge la pasada (lo que lleva más de 30 s sin avisar).
    const aps: Aparato[] = Array.isArray(g.aparatos) ? g.aparatos : [];
    const a = avisoFallo(g);
    const estados = await mandarTodos(cfg, aps.map((ap) => [ap, a] as [Aparato, Aviso]), 2500);
    const ok = !aps.length || estados.some((x) => x.estado === 'ok');
    await rpc(cfg, 'mesa_avisos_hecho', { hecho: { zernio: ok ? [ev.id] : [], aparatos: estados } }).catch(() => {});
  }
  return json({ ok: true });
}

export async function manejar(req: Request): Promise<Response> {
  const url = env('SUPABASE_URL').replace(/\/+$/, '');
  const cfg: Cfg = {
    url, secreta: nuevas('SUPABASE_SECRET_KEYS'), publica: env('AVISOS_VAPID_PUBLICA'), privada: env('AVISOS_VAPID_PRIVADA'),
    base: env('AVISOS_BASE'), tic: env('AVISOS_TIC'), zsec: env('AVISOS_ZERNIO_SECRETO'), pruebas: env('AVISOS_PRUEBAS') === '1',
    falso: url ? `${url}/functions/v1/push-falso/` : '',
  };
  const que = new URL(req.url).pathname.replace(/^.*?\/avisos(?=\/|$)/, '');
  try {
    if (req.method !== 'POST') { await req.body?.cancel().catch(() => {}); return mal('metodo', 405, 'solo POST'); }
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !cfg.secreta.startsWith('sb_secret_') || !/^https?:\/\/[^\s#?]+$/.test(cfg.base)
        || !cfg.publica || !cfg.privada) {
      await req.body?.cancel().catch(() => {});
      return mal('config', 500, 'faltan los secretos de los avisos (node tools/web.mjs avisos …)');
    }
    if (que === '/tic') return await tic(req, cfg);
    if (que === '/zernio') return await zernio(req, cfg);
    await req.body?.cancel().catch(() => {});
    return mal('ruta', 404, 'tic o zernio');
  } catch {
    // Nunca el mensaje de un fallo: podría llevar un endpoint o una clave.
    return mal('servidor', 500, 'fallo inesperado');
  }
}

if (typeof Deno !== 'undefined') Deno.serve(manejar);
