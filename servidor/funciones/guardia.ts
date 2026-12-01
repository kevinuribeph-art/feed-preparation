// Función `guardia` de la Mesa (Supabase Edge Function, Deno, sin dependencias). Lote 6 de «Mesa 6.0» (D-481).
// La guardia de LaLiga: los fines de semana de partido las operadoras bloquean direcciones de Cloudflare y el portal, la Mesa, la
// nube (Supabase), el almacén de fotos de Zernio (R2) o zernio.com pueden dejar de abrir. Cada 30 minutos (la tarea de
// `tools/web.mjs guardia-tarea`, con pg_cron y pg_net) mira qué direcciones tiene cada uno (DNS, A y AAAA) y si hayahora.futbol
// las da por bloqueadas, y se lo dice a la base (`mesa_guardia_pasada`), que decide qué cambió y qué se avisa; después manda los
// correos que la base le da (al buzón de Kevin, por SMTP con TLS) y apunta cómo fue (`mesa_guardia_correos_hecho`). El contrato,
// en .claude/rediseno/mesa-60/scripts/lote-6/contrato.md (fuera de git).
//   POST /functions/v1/guardia/pasada   cabecera `x-guardia-llave` = GUARDIA_LLAVE (una llave propia, en Vault: nunca la clave
//                                       secreta del proyecto, lección MS-8). En el real, el cuerpo es `{}` o nada (2 KB como mucho)
//                                       y no se lee. En pruebas (GUARDIA_PRUEBAS=1), hasta 8 MB con lo que fija la pasada:
//                                       `{ "ahora": ISO, "datos": <lo de hayahora> | "caida" | "forma", "dns": { "<host>": ["ip", …] | "error" } }`;
//                                       lo que no venga se hace de verdad, y nunca se conecta a un servidor de correo.
// Se despliega sin JWT (`verify_jwt` false): la llama pg_net con su llave. La base, con la clave secreta nueva del proyecto
// (`sb_secret_…`, que Supabase pone en el entorno), nunca las heredadas (D-280). Secretos (los pone `node tools/web.mjs guardia`):
// GUARDIA_LLAVE, GUARDIA_NOMBRES (el host de cada servicio: {"portal": …, "mesa": …, "nube": …, "r2": …, "zernio": …}),
// GUARDIA_PRUEBAS (1 solo en el proyecto de pruebas) y, solo en el real, GUARDIA_SMTP_USUARIO y GUARDIA_SMTP_CLAVE.
// Nunca, ni en una respuesta ni en un registro: una IP, una dirección de correo, una clave o el mensaje de un error de red (lleva
// direcciones). A la base solo va el estado de cada servicio, sus operadoras y desde cuándo.

const TE = new TextEncoder();
const env = (n: string): string => (typeof Deno !== 'undefined' ? (Deno.env.get(n) ?? '') : '').trim();
const nuevas = (n: string): string => { try { const v = JSON.parse(env(n) || '{}').default; return typeof v === 'string' ? v : ''; } catch { return ''; } };

export const SERVICIOS = ['portal', 'mesa', 'nube', 'r2', 'zernio'] as const;
export type Servicio = typeof SERVICIOS[number];
export type Estado = 'libre' | 'bloqueado' | 'desconocido';
export type Fuente = 'ok' | 'caida' | 'forma';
export type Bloqueo = { estado: Estado; operadores: string[]; desde: string | null };

export const FUENTE = 'https://hayahora.futbol/estado/data.json';   // fija: no se cambia por secreto
const DOH = 'https://cloudflare-dns.com/dns-query';
const SMTP_HOST = 'smtp.hostinger.com', SMTP_PUERTO = 465;
const MAX_FUENTE = 15 * 1024 * 1024, MAX_REAL = 2 * 1024, MAX_PRUEBAS = 8 * 1024 * 1024;   // la fuente: hoy 5,2 MB (con 30, la memoria de la función no da)
const VIEJA_MS = 3 * 60 * 60 * 1000;      // lo de hayahora con más de 3 h: se quedó parado («No puedo mirar»)
const CORREOS_MS = 40 * 1000;             // pasados 40 s de pasada, los correos que quedan esperan a la siguiente (pg_net corta a los 60)
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})$/;
const LLAVE = /^[A-Za-z0-9_-]{32,128}$/;
const HOST = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
export const CORREO = /^[^@\s<>"',;()\\]+@[^@\s<>"',;()\\]+\.[^@\s<>"',;()\\]+$/;   // como CORREO_OK de tools/correo.mjs

// ---------- Ayudantes ----------
// deno-lint-ignore no-explicit-any
const objeto = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const tiene = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const hex = (b: Uint8Array): string => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const juntar = (partes: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) { out.set(p, i); i += p.length; }
  return out;
};
const b64 = (b: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};

// Igual en tiempo constante (como en avisos.ts): las dos se resumen antes (mismo largo) y se comparan todos los bytes.
export async function igualSeguro(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', TE.encode(a)), crypto.subtle.digest('SHA-256', TE.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let d = a.length === b.length ? 0 : 1;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

// Un cuerpo leído hasta `max` bytes (null: más grande). Para la fuente, el DNS sobre HTTPS y lo que llega.
export async function leerHasta(cuerpo: ReadableStream<Uint8Array> | null, max: number): Promise<Uint8Array | null> {
  if (!cuerpo) return new Uint8Array(0);
  const r = cuerpo.getReader();
  const trozos: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.length;
    if (n > max) { await r.cancel().catch(() => {}); return null; }
    trozos.push(value);
  }
  return juntar(trozos);
}

const conTope = <T>(p: Promise<T>, ms: number): Promise<T> => new Promise<T>((bien, mal) => {
  const t = setTimeout(() => mal(new Error('tope')), ms);
  p.then((v) => { clearTimeout(t); bien(v); }, (e) => { clearTimeout(t); mal(e); });
});

// Una IP escrita siempre igual (la del DNS y la de hayahora se comparan así): IPv4 sin ceros a la izquierda; IPv6 en minúsculas,
// sin ceros a la izquierda y con «::» en la racha de ceros más larga (RFC 5952). Null: no es una IP.
export function normIp(t: unknown): string | null {
  if (typeof t !== 'string') return null;
  const s = t.trim().toLowerCase();
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) {
    const p = s.split('.').map(Number);
    return p.every((x) => x <= 255) ? p.join('.') : null;
  }
  if (!s.includes(':') || !/^[0-9a-f:.]{2,45}$/.test(s)) return null;
  let cab = s;
  const m = s.match(/^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (m) {   // un IPv4 al final (::ffff:192.0.2.1): sus dos grupos
    const p = m[2].split('.').map(Number);
    if (p.some((x) => x > 255)) return null;
    cab = m[1] + ((p[0] << 8) | p[1]).toString(16) + ':' + ((p[2] << 8) | p[3]).toString(16);
  }
  const partes = cab.split('::');
  if (partes.length > 2) return null;
  const grupos = (x: string) => (x === '' ? [] : x.split(':'));
  const a = grupos(partes[0]), b = partes.length === 2 ? grupos(partes[1]) : [];
  if ([...a, ...b].some((x) => !/^[0-9a-f]{1,4}$/.test(x))) return null;
  const falta = 8 - a.length - b.length;
  if (partes.length === 2 ? falta < 1 : falta !== 0) return null;
  const todos = [...a, ...Array(partes.length === 2 ? falta : 0).fill('0'), ...b].map((x) => parseInt(x, 16));
  let ini = -1, largo = 0;
  for (let i = 0; i < 8;) {
    if (todos[i] !== 0) { i++; continue; }
    let j = i;
    while (j < 8 && todos[j] === 0) j++;
    if (j - i >= 2 && j - i > largo) { ini = i; largo = j - i; }
    i = j;
  }
  const hx = todos.map((x) => x.toString(16));
  return ini < 0 ? hx.join(':') : hx.slice(0, ini).join(':') + '::' + hx.slice(ini + largo).join(':');
}

// ---------- Paso 3 · los bloqueos (sin red: se comprueba en Node) ----------
const horaDe = (t: unknown): number => {
  if (typeof t !== 'string') return NaN;
  const s = t.trim();
  if (!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})$/.test(s)) return NaN;
  return Date.parse(s.replace(' ', 'T'));
};
// El nombre de una operadora viene de fuera (llega al correo, al iPhone y a «Avisos»): solo letras, cifras, espacio y .,&()'-;
// lo demás, fuera; a 40 letras.
export const nombreOp = (t: unknown): string => (typeof t === 'string'
  // 40 letras por puntos de código (no por unidades UTF-16: nunca media letra suelta, que la base rechazaría)
  ? Array.from(t.normalize('NFC').replace(/[^\p{L}\p{N} .,&()'-]+/gu, ' ').replace(/ {2,}/g, ' ').trim()).slice(0, 40).join('').trim() : '');

// El estado de cada servicio con lo de hayahora y sus direcciones (`ips`: servicio → IP). Por cada IP y operadora manda su ÚLTIMO
// cambio (por hora; los repetidos seguidos cuentan como uno); `state: true` = bloqueada. Un servicio está bloqueado si alguna de
// sus IP lo está con alguna operadora: `operadores`, sus nombres (40 letras, ordenados, como mucho 10) y `desde`, el inicio del
// bloqueo en curso más antiguo (el primer `true` de la última racha). Una IP que no está en la lista nunca se bloqueó: libre. Sin
// IP: desconocido.
export function bloqueos(datos: unknown, ips: Record<string, string[] | null | undefined>): Record<string, Bloqueo> {
  const quiero = new Set<string>();
  for (const l of Object.values(ips)) for (const ip of l || []) { const n = normIp(ip); if (n) quiero.add(n); }
  const por = new Map<string, Map<string, { t: number; s: boolean }[]>>();
  const filas = objeto(datos) && Array.isArray(datos.data) ? datos.data : [];
  for (const f of filas) {
    if (!objeto(f)) continue;
    const ip = normIp(f.ip);
    if (!ip || !quiero.has(ip)) continue;
    const op = nombreOp(f.isp);
    if (!por.has(ip)) por.set(ip, new Map());
    const m = por.get(ip)!;
    if (!m.has(op)) m.set(op, []);
    for (const c of Array.isArray(f.stateChanges) ? f.stateChanges : []) {
      if (!objeto(c) || typeof c.state !== 'boolean') continue;
      const t = horaDe(c.timestamp);
      if (Number.isFinite(t)) m.get(op)!.push({ t, s: c.state });
    }
  }
  // El inicio del bloqueo en curso de una IP con una operadora (null: libre).
  const inicio = (cs: { t: number; s: boolean }[]): number | null => {
    if (!cs.length) return null;
    const o = [...cs].sort((a, b) => a.t - b.t);
    if (!o[o.length - 1].s) return null;
    let i = o.length - 1;
    while (i > 0 && o[i - 1].s) i--;
    return o[i].t;
  };
  const out: Record<string, Bloqueo> = {};
  for (const [srv, l] of Object.entries(ips)) {
    const mias = [...new Set((l || []).map(normIp).filter((x): x is string => !!x))];
    if (!mias.length) { out[srv] = { estado: 'desconocido', operadores: [], desde: null }; continue; }
    const ops = new Set<string>();
    let desde = Infinity;
    for (const ip of mias) {
      for (const [op, cs] of por.get(ip) || []) {
        const d = inicio(cs);
        if (d === null) continue;
        if (op) ops.add(op);
        desde = Math.min(desde, d);
      }
    }
    out[srv] = desde === Infinity ? { estado: 'libre', operadores: [], desde: null }
      : { estado: 'bloqueado', operadores: [...ops].sort((a, b) => a.localeCompare(b, 'es')).slice(0, 10), desde: new Date(desde).toISOString() };
  }
  return out;
}

// La forma de lo de hayahora: `data`, una lista de al menos 100; de una muestra (las 200 primeras), como mucho un 5 % sin `ip` e
// `isp` de texto y `stateChanges` en lista, y como mucho un 5 % de sus cambios sin `state` booleano o sin un `timestamp` que se
// lea como hora (y alguno tiene que haber); y `lastUpdate`, una hora. Si no: `forma` (cambió su forma; nunca «libre», lección 94).
export function formaDe(js: unknown): 'ok' | 'forma' {
  if (!objeto(js) || !Array.isArray(js.data) || js.data.length < 100 || !Number.isFinite(horaFuente(js.lastUpdate))) return 'forma';
  const muestra = js.data.slice(0, 200);
  const malas = muestra.filter((f: unknown) => !objeto(f) || typeof f.ip !== 'string' || typeof f.isp !== 'string' || !Array.isArray(f.stateChanges)).length;
  if (malas > muestra.length * 0.05) return 'forma';
  const cambios = muestra.flatMap((f: { stateChanges?: unknown }) => (objeto(f) && Array.isArray(f.stateChanges) ? f.stateChanges : []));
  const malos = cambios.filter((c: unknown) => !objeto(c) || typeof c.state !== 'boolean' || !Number.isFinite(horaDe(c.timestamp))).length;
  return !cambios.length || malos > cambios.length * 0.05 ? 'forma' : 'ok';
}

// `lastUpdate`: la hora como en `stateChanges` o en milisegundos (o segundos) desde 1970. NaN: no se lee.
const horaFuente = (t: unknown): number => (typeof t === 'number' && Number.isFinite(t) && t > 1e9 ? (t > 1e12 ? t : t * 1000) : horaDe(t));

// Lo de hayahora, para una pasada a la hora `ahoraMs`: su forma (`formaDe`) y, con ella bien, si se quedó parado (`lastUpdate` de
// hace más de 3 h: `caida`, como si no contestara).
export function fuenteDe(js: unknown, ahoraMs: number): Fuente {
  if (formaDe(js) !== 'ok') return 'forma';
  return ahoraMs - horaFuente((js as { lastUpdate: unknown }).lastUpdate) > VIEJA_MS ? 'caida' : 'ok';
}

// ---------- Pasos 1 y 2 · las direcciones y la fuente (la red, inyectable para probarlo sin ella) ----------
type Pedir = (url: string, o?: RequestInit) => Promise<Response>;

// Las IP de un host de un tipo: con el resolvedor de Deno y, si falla, con DNS sobre HTTPS (solo respuestas A = 1 o AAAA = 28).
// 5 s como mucho cada intento. []: no tiene; null: no se pudo preguntar.
async function dnsUno(host: string, tipo: 'A' | 'AAAA', pedir: Pedir): Promise<string[] | null> {
  try {
    // deno-lint-ignore no-explicit-any
    const D = (globalThis as any).Deno;
    if (D && typeof D.resolveDns === 'function') {
      const ctl = new AbortController();
      try {
        const l = await conTope(D.resolveDns(host, tipo, { signal: ctl.signal }) as Promise<unknown>, 5000);
        if (Array.isArray(l)) return l.map(normIp).filter((x): x is string => !!x);
      } catch (e) {
        // «no tiene» (p. ej. un host sin AAAA): no es un fallo, y no depende del DNS sobre HTTPS (revisión del lote 6, ronda 2)
        if (D.errors && D.errors.NotFound && e instanceof D.errors.NotFound) return [];
        throw e;
      } finally { ctl.abort(); }
    }
  } catch { /* al DNS sobre HTTPS */ }
  try {
    const r = await pedir(`${DOH}?name=${encodeURIComponent(host)}&type=${tipo}`, { headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(5000) });
    if (r.status !== 200) { await r.body?.cancel().catch(() => {}); return null; }
    const b = await leerHasta(r.body, 64 * 1024);
    if (!b) return null;
    const js = JSON.parse(new TextDecoder().decode(b));
    if (!objeto(js) || (js.Status !== 0 && js.Status !== 3)) return null;   // 3: el nombre no existe (no tiene)
    const quiero = tipo === 'A' ? 1 : 28;
    return (Array.isArray(js.Answer) ? js.Answer : []).filter((a: unknown) => objeto(a) && a.type === quiero)
      .map((a: { data: unknown }) => normIp(a.data)).filter((x: string | null): x is string => !!x);
  } catch { return null; }
}

// Las IP de cada servicio, todas a la vez (A y AAAA). `fijas` (solo en pruebas): las de un host, o «error» (ninguna).
export async function direcciones(nombres: Record<string, string>, fijas: Record<string, unknown> | null, pedir: Pedir = fetch): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {};
  await Promise.all(Object.entries(nombres).map(async ([srv, host]) => {
    if (fijas && tiene(fijas, host)) {
      const v = fijas[host];
      out[srv] = Array.isArray(v) ? [...new Set(v.map(normIp).filter((x): x is string => !!x))] : [];
      return;
    }
    const [a, aaaa] = await Promise.all([dnsUno(host, 'A', pedir), dnsUno(host, 'AAAA', pedir)]);
    // Si una de las dos no se pudo preguntar (null, no «no tiene»), el servicio queda sin IP (desconocido): con solo la otra mitad,
    // un bloqueo abierto se daría por terminado en falso (lección 94).
    out[srv] = a === null || aaaa === null ? [] : [...new Set([...a, ...aaaa])];
  }));
  return out;
}

// Lo de hayahora: 20 s y 15 MB como mucho. No contesta, no es 200, no es JSON o se quedó parado: `caida`; más grande o con otra
// forma: `forma`.
export async function leerFuente(pedir: Pedir = fetch, ahoraMs = Date.now()): Promise<{ fuente: Fuente; datos?: unknown }> {
  let r: Response;
  try { r = await pedir(FUENTE, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(20000) }); }
  catch { return { fuente: 'caida' }; }
  if (r.status !== 200) { await r.body?.cancel().catch(() => {}); return { fuente: 'caida' }; }
  let b: Uint8Array | null;
  try { b = await leerHasta(r.body, MAX_FUENTE); } catch { return { fuente: 'caida' }; }
  if (!b) return { fuente: 'forma' };
  let js: unknown;
  try { js = JSON.parse(new TextDecoder().decode(b)); } catch { return { fuente: 'caida' }; }
  const f = fuenteDe(js, ahoraMs);
  return f === 'ok' ? { fuente: 'ok', datos: js } : { fuente: f };
}

// ---------- Paso 5 · el correo (sin red: el SMTP con la conexión inyectable) ----------
// Una cabecera con letras fuera de ASCII va en «encoded-words» de UTF-8 (RFC 2047), en trozos cortos y doblada (como tools/correo.mjs).
export function cabecera(s: string): string {
  if (/[\r\n]/.test(s)) throw new Error('una cabecera no lleva saltos de línea');
  if (/^[\x20-\x7e]*$/.test(s)) return s;
  const trozos: string[] = [];
  let t = '';
  for (const c of s) { if (TE.encode(t + c).length > 39) { trozos.push(t); t = ''; } t += c; }
  if (t) trozos.push(t);
  return trozos.map((x) => `=?UTF-8?B?${b64(TE.encode(x))}?=`).join('\r\n ');
}

// El correo entero (RFC 5322): texto plano UTF-8 en base64, sin HTML ni imágenes. De: «Mesa de trabajo» <el buzón>.
export function mensaje(c: { de: string; para: string; asunto: string; texto: string; nombreDe?: string; ahora?: Date }): string {
  if (!CORREO.test(c.de) || !CORREO.test(c.para)) throw new Error('un correo raro en el mensaje');
  if (!c.asunto) throw new Error('sin asunto');
  const id = new Uint8Array(16);
  crypto.getRandomValues(id);
  const cuerpo = b64(TE.encode(c.texto.replace(/\r?\n/g, '\r\n'))).replace(/.{76}/g, '$&\r\n');
  return [
    `From: ${cabecera(c.nombreDe ?? 'Mesa de trabajo')} <${c.de}>`,
    `To: <${c.para}>`,
    `Subject: ${cabecera(c.asunto)}`,
    `Date: ${(c.ahora ?? new Date()).toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${hex(id)}@${c.de.split('@')[1]}>`,
    'MIME-Version: 1.0',
    'Content-Language: es',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    cuerpo,
    '',
  ].join('\r\n');
}

export type Conexion = { read(b: Uint8Array): Promise<number | null>; write(b: Uint8Array): Promise<number>; close(): void };
export type Envio = { ok: true } | { ok: false; paso: string };

// SMTP mínimo: saludo 220, EHLO 250, AUTH PLAIN 235, MAIL FROM 250, RCPT TO 250/251, DATA 354, el mensaje (las líneas que empiezan
// por «.» se doblan) y «.» 250; después QUIT sin esperar más de `adios` ms. Un corte o un silencio tras el 250 cuenta como enviado
// (lección 267); antes, es un fallo y dice en qué paso (nunca lo que contestó el servidor, ni la clave). `tope` (20 s): todo.
export async function smtp(conectar: () => Promise<Conexion>, o: { usuario: string; clave: string; de: string; para: string; datos: string; tope?: number; adios?: number }): Promise<Envio> {
  if (!o.usuario || !o.clave) return { ok: false, paso: 'sin buzón' };
  if (!CORREO.test(o.de) || !CORREO.test(o.para)) return { ok: false, paso: 'correo raro' };
  let paso = 'conexión', con: Conexion | null = null, cerrada = false;
  const cerrar = () => { if (cerrada) return; cerrada = true; try { con?.close(); } catch { /* ya cerrada */ } };
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const vence = new Promise<never>((_, mal) => { reloj = setTimeout(() => { cerrar(); mal(new Error('tope')); }, o.tope ?? 20000); });
  vence.catch(() => {});
  const dec = new TextDecoder();
  let buf = '';
  const linea = async (): Promise<string> => {
    for (;;) {
      const i = buf.indexOf('\n');
      if (i >= 0) { const l = buf.slice(0, i).replace(/\r$/, ''); buf = buf.slice(i + 1); return l; }
      if (buf.length > 65536) throw new Error('línea larga');
      const b = new Uint8Array(4096);
      const n = await con!.read(b);
      if (n === null) throw new Error('cerrada');
      buf += dec.decode(b.subarray(0, n), { stream: true });
    }
  };
  const respuesta = async (): Promise<number> => {
    for (;;) {
      const l = await linea();
      if (/^\d{3}(?: |$)/.test(l)) return +l.slice(0, 3);   // la última línea de una respuesta (las de antes llevan «250-»)
      if (!/^\d{3}-/.test(l)) throw new Error('respuesta rara');
    }
  };
  const escribir = async (t: string) => {
    const b = TE.encode(t);
    for (let i = 0; i < b.length;) {
      const n = await con!.write(b.subarray(i));
      if (!(n > 0)) throw new Error('no escribe');
      i += n;
    }
  };
  const pasoSmtp = async (l: string | null, vale: number[], que: string) => {
    paso = que;
    if (l !== null) await escribir(l + '\r\n');
    if (!vale.includes(await respuesta())) throw new Error('rechazo');
  };
  try {
    await Promise.race([vence, (async () => {
      con = await conectar();
      if (cerrada) { try { con.close(); } catch { /* ya */ } throw new Error('tope'); }
      await pasoSmtp(null, [220], 'saludo');
      await pasoSmtp('EHLO ' + o.de.split('@')[1], [250], 'EHLO');
      await pasoSmtp('AUTH PLAIN ' + b64(TE.encode(`\0${o.usuario}\0${o.clave}`)), [235], 'usuario o clave del buzón');
      await pasoSmtp(`MAIL FROM:<${o.de}>`, [250], 'remitente');
      await pasoSmtp(`RCPT TO:<${o.para}>`, [250, 251], 'destinatario');
      await pasoSmtp('DATA', [354], 'DATA');
      const cuerpo = o.datos.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
      await pasoSmtp(cuerpo + (cuerpo.endsWith('\r\n') ? '' : '\r\n') + '.', [250], 'envío');
    })()]);
  } catch {
    clearTimeout(reloj);
    cerrar();
    return { ok: false, paso };   // antes del 250: no salió
  }
  clearTimeout(reloj);
  // Ya salió (el 250 es lo último de arriba): QUIT y su 221 con un tope corto; un corte o un silencio aquí no lo cambia (lección 267).
  let t: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([(async () => { await escribir('QUIT\r\n'); await respuesta(); })(), new Promise((ya) => { t = setTimeout(ya, o.adios ?? 2000); })]);
  } catch { /* ya salió */ }
  clearTimeout(t);
  cerrar();
  return { ok: true };
}

// ---------- La pasada ----------
// El reloj de la pasada (para el presupuesto de los correos): se cambia solo en la prueba sin red.
export const reloj = { ahora: (): number => Date.now() };
type Cfg = { url: string; secreta: string; llave: string; nombres: Record<Servicio, string> | null; smtpU: string; smtpK: string; pruebas: boolean };
type Fijo = { ahora?: string; datos?: unknown; dns?: Record<string, string[] | 'error'> };

// GUARDIA_NOMBRES: los cinco servicios, cada uno con un host DNS válido. Null: falta o está mal.
export function nombresDe(t: string): Record<Servicio, string> | null {
  let o: unknown;
  try { o = JSON.parse(t); } catch { return null; }
  if (!objeto(o) || Object.keys(o).length !== SERVICIOS.length) return null;
  const out = {} as Record<Servicio, string>;
  for (const s of SERVICIOS) {
    const h = typeof o[s] === 'string' ? o[s].trim().toLowerCase() : '';
    if (!HOST.test(h)) return null;
    out[s] = h;
  }
  return out;
}

// El cuerpo de una pasada en pruebas: `{ahora?, datos?, dns?}`, comprobado.
export function cuerpoPruebas(b: unknown): Fijo | { error: string } {
  if (!objeto(b)) return { error: 'el cuerpo es un objeto {ahora?, datos?, dns?}' };
  if (Object.keys(b).some((k) => !['ahora', 'datos', 'dns'].includes(k))) return { error: 'el cuerpo lleva solo ahora, datos y dns' };
  const r: Fijo = {};
  if (b.ahora !== undefined) {
    if (typeof b.ahora !== 'string' || !ISO.test(b.ahora) || !Number.isFinite(Date.parse(b.ahora))) return { error: 'ahora: una hora ISO' };
    r.ahora = b.ahora;
  }
  if (b.datos !== undefined) {
    if (b.datos !== 'caida' && b.datos !== 'forma' && !objeto(b.datos)) return { error: 'datos: lo de hayahora (un objeto), «caida» o «forma»' };
    r.datos = b.datos;
  }
  if (b.dns !== undefined) {
    if (!objeto(b.dns)) return { error: 'dns: {"<host>": ["ip", …] | "error"}' };
    const dns: Record<string, string[] | 'error'> = {};
    for (const [h, v] of Object.entries(b.dns)) {
      if (v === 'error') dns[h.toLowerCase()] = 'error';
      else if (Array.isArray(v) && v.length <= 20 && v.every((x) => typeof x === 'string')) dns[h.toLowerCase()] = v as string[];
      else return { error: 'dns: {"<host>": ["ip", …] | "error"}' };
    }
    r.dns = dns;
  }
  return r;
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

async function pasada(req: Request, cfg: Cfg, nombres: Record<Servicio, string>): Promise<Response> {
  const t0 = reloj.ahora();
  const max = cfg.pruebas ? MAX_PRUEBAS : MAX_REAL;
  if (+(req.headers.get('content-length') ?? 0) > max) { await req.body?.cancel().catch(() => {}); return mal('cuerpo', 413, 'demasiado grande'); }
  const crudo = await leerHasta(req.body, max);
  if (!crudo) return mal('cuerpo', 413, 'demasiado grande');
  let fijo: Fijo = {};
  if (cfg.pruebas && crudo.length) {   // en el real, el cuerpo nunca se lee
    let b: unknown;
    try { b = JSON.parse(new TextDecoder().decode(crudo)); } catch { return mal('cuerpo', 400, 'el cuerpo no es JSON'); }
    const r = cuerpoPruebas(b);
    if ('error' in r) return mal('cuerpo', 400, r.error);
    fijo = r;
  }

  // El DNS y la fuente, a la vez (lo más lento, hasta 10 y 20 s).
  const ahoraMs = fijo.ahora ? Date.parse(fijo.ahora) : Date.now();
  const [ips, leida] = await Promise.all([direcciones(nombres, fijo.dns ?? null),
    fijo.datos === 'caida' || fijo.datos === 'forma' ? Promise.resolve({ fuente: fijo.datos as Fuente })
      : fijo.datos !== undefined ? Promise.resolve({ fuente: fuenteDe(fijo.datos, ahoraMs), datos: fijo.datos })
      : leerFuente(fetch, ahoraMs)]);
  const fuente: Fuente = leida.fuente, datos: unknown = leida.fuente === 'ok' ? leida.datos : undefined;
  const servicios = fuente === 'ok' ? bloqueos(datos, ips) : null;

  // deno-lint-ignore no-explicit-any
  let d: any;
  try {
    d = await rpc(cfg, 'mesa_guardia_pasada', { pasada: { ...(fijo.ahora ? { ahora: fijo.ahora } : {}), fuente, ...(servicios ? { servicios } : {}), ms: Math.max(0, reloj.ahora() - t0) } });
  } catch { return mal('servidor', 500, 'la base no contesta'); }
  if (!d || d.ok !== true) return mal('servidor', 500, `la base no aceptó la pasada${d && d.error && typeof d.error.codigo === 'string' ? ' (' + d.error.codigo + ')' : ''}`);

  // Los correos que da la base, uno a uno (como mucho 10). Cada uno se apunta en cuanto se sabe cómo fue: si pg_net corta la
  // llamada a medias (60 s), los que ya salieron no salen otra vez (lección 267). En pruebas, ninguno sale: quedan como «pruebas».
  const correos = (Array.isArray(d.correos) ? d.correos : []).filter(objeto).filter((c: { k: unknown }) => str(c.k)).slice(0, 10);
  const hecho = { enviados: [] as string[], fallidos: [] as { k: string; paso: string }[], pruebas: [] as string[] };
  const apuntar = (h: Partial<typeof hecho>) => rpc(cfg, 'mesa_guardia_correos_hecho', { hecho: h }).catch(() => {});
  const para = str(d.para);
  if (cfg.pruebas) {
    hecho.pruebas = correos.map((c: { k: string }) => c.k);
    if (hecho.pruebas.length) await apuntar({ pruebas: hecho.pruebas });
  } else if (correos.length && CORREO.test(para)) {
    if (!CORREO.test(cfg.smtpU) || !cfg.smtpK) {
      hecho.fallidos = correos.map((c: { k: string }) => ({ k: c.k, paso: 'sin buzón' }));
      await apuntar({ fallidos: hecho.fallidos });
    } else {
      // Tras un «usuario o clave del buzón» (un 535), los demás de esta pasada fallan igual sin volver a conectar (no machacar el
      // buzón). Pasados 40 s de pasada, los que quedan no se intentan: siguen pendientes, sin sumar intento.
      let malBuzon = '';
      for (const c of correos) {
        if (reloj.ahora() - t0 > CORREOS_MS) break;
        let datosCorreo = '';
        let paso = malBuzon;
        if (!paso) {
          try { datosCorreo = mensaje({ de: cfg.smtpU, para, asunto: str(c.asunto), texto: str(c.texto) }); }
          catch { paso = 'mensaje'; }
        }
        if (!paso) {
          const r = await smtp(() => Deno.connectTls({ hostname: SMTP_HOST, port: SMTP_PUERTO }), { usuario: cfg.smtpU, clave: cfg.smtpK, de: cfg.smtpU, para, datos: datosCorreo });
          if (!r.ok) { paso = r.paso; if (r.paso === 'usuario o clave del buzón') malBuzon = r.paso; }
        }
        if (paso) { hecho.fallidos.push({ k: c.k, paso }); await apuntar({ fallidos: [{ k: c.k, paso }] }); }
        else { hecho.enviados.push(c.k); await apuntar({ enviados: [c.k] }); }
      }
    }
  }   // sin `para` (ningún dueño o varios), no se manda: quedan pendientes (24 h como mucho)

  return json({ ok: true, fuente, servicios: Object.fromEntries(SERVICIOS.map((s) => [s, servicios && servicios[s] ? servicios[s].estado : 'desconocido'])),
    eventos: Array.isArray(d.eventos) ? d.eventos.length : 0,
    correos: { enviados: hecho.enviados.length, fallidos: hecho.fallidos.length, ...(cfg.pruebas ? { pruebas: hecho.pruebas.length } : {}) } });
}

export async function manejar(req: Request): Promise<Response> {
  const cfg: Cfg = {
    url: env('SUPABASE_URL').replace(/\/+$/, ''), secreta: nuevas('SUPABASE_SECRET_KEYS'), llave: env('GUARDIA_LLAVE'),
    nombres: nombresDe(env('GUARDIA_NOMBRES')), smtpU: env('GUARDIA_SMTP_USUARIO'), smtpK: env('GUARDIA_SMTP_CLAVE'),
    pruebas: env('GUARDIA_PRUEBAS') === '1',
  };
  const que = new URL(req.url).pathname.replace(/^.*?\/guardia(?=\/|$)/, '');
  try {
    if (req.method !== 'POST') { await req.body?.cancel().catch(() => {}); return mal('metodo', 405, 'solo POST'); }
    if (que !== '/pasada') { await req.body?.cancel().catch(() => {}); return mal('ruta', 404, 'solo /pasada'); }
    if (!LLAVE.test(cfg.llave)) { await req.body?.cancel().catch(() => {}); return mal('config', 500, 'faltan los secretos de la guardia (node tools/web.mjs guardia …)'); }
    if (!(await igualSeguro(req.headers.get('x-guardia-llave') ?? '', cfg.llave))) {
      await req.body?.cancel().catch(() => {});
      return mal('llave', 401, 'sin la llave de la guardia');
    }
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg.url) || !cfg.secreta.startsWith('sb_secret_') || !cfg.nombres) {
      await req.body?.cancel().catch(() => {});
      return mal('config', 500, 'faltan los secretos de la guardia (node tools/web.mjs guardia …)');
    }
    return await pasada(req, cfg, cfg.nombres);
  } catch {
    // Nunca el mensaje de un fallo: podría llevar una dirección o una clave.
    return mal('servidor', 500, 'fallo inesperado');
  }
}

if (typeof Deno !== 'undefined') Deno.serve(manejar);
