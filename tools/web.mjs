#!/usr/bin/env node
// Servidor del portal de clientes (Supabase) desde este Mac. Node 18+, sin dependencias.
// Las claves se leen del entorno o del `.env` del repo (sube carpetas hasta encontrarlo) y nunca se imprimen:
//   SUPABASE_ACCESS_TOKEN   token personal de la cuenta (aplicar el esquema y la configuración de la entrada)
//   SUPABASE_PRUEBAS_REF, SUPABASE_PRUEBAS_PUBLICA, SUPABASE_PRUEBAS_SECRETA   proyecto de pruebas
//   SUPABASE_REF, SUPABASE_PUBLICA, SUPABASE_SECRETA                           proyecto real
//   SUPABASE_REAL_TOKEN     token limitado al proyecto real (si falta, SUPABASE_ACCESS_TOKEN)
//   SMTP_USUARIO, SMTP_CLAVE   el buzón de Hostinger que envía los códigos (solo el proyecto real; smtp.hostinger.com:465)
// Órdenes:
//   node tools/web.mjs estado <pruebas|real>          comprueba que las claves llegan (sin enseñarlas)
//   node tools/web.mjs esquema <pruebas|real>         aplica servidor/esquema.sql
//   node tools/web.mjs entrada <pruebas|real>         solo por invitación, código de 6 cifras que vale 10 min; contraseñas de
//                                                     20 como mínimo y el código de app (TOTP) activado (D-262); 90 días sin entrar
//                                                     piden el código otra vez (D-708; pide un plan de pago: en pruebas, pendiente)
//   node tools/web.mjs codigo <pruebas|real> [si|no] [--si]   el interruptor que pide a Kevin el código de su app de los últimos
//                                                     30 días (D-262); sin si/no, enseña cómo está. En el real, cambiarlo solo con --si
//   node tools/web.mjs rescate <pruebas|real> <correo> [--si]   perdidos el iPhone y el Mac (o la contraseña y la app): quita los
//                                                     factores de esa cuenta, cierra todas sus sesiones y le pone una contraseña al
//                                                     azar que nadie ve; vuelve a entrar con un código por correo y hace el alta.
//                                                     En el real, solo con --si
//   node tools/web.mjs quitar <pruebas|real> <correo> [cliente] [--si]   le quita la web a una persona (D-708): borra su acceso
//                                                     (a ese cliente o a todos) y cierra todas sus sesiones; la cuenta sigue, sin ver
//                                                     nada, y `alta` se la vuelve a dar. Nunca la de Kevin. En el real, solo con --si
//   node tools/web.mjs dueno <pruebas|real> <correo>  marca ese usuario como Kevin (lo ve todo)
//   node tools/web.mjs observador <pruebas|real> <correo> [quitar] [--nombre=…, sin él «Ensayo»] [--si]   una cuenta de ensayo para Kevin (D-659): en la web ve cada cliente como él y prueba sin enviar nada
//                                                     (D-266): cada cliente, también los que vengan; lo que apruebe o comente se ve
//                                                     solo en su pantalla (el servidor se lo rechaza); entra con un código por correo.
//                                                     La crea si no existe (sin contraseña). «quitar» le quita lo que mira (la cuenta
//                                                     se queda). En el real, solo con --si. Antes, `esquema` con la columna `observa`
//   node tools/web.mjs alta <pruebas|real> <cliente[,cliente…]> <correo> --nombre=… [--reenviar] [--prueba-a=<correo>] [--si]
//                                                     da de alta una cuenta de cliente que decide (aprueba, pide cambios, comenta) y le
//                                                     manda la bienvenida (D-273). Antes de nada comprueba que cada cliente ya está en
//                                                     el portal (lo pone «Web del cliente» de la Mesa): si falta uno, no hace nada.
//                                                     Crea la cuenta sin contraseña (entra con un código por correo). La bienvenida va
//                                                     solo la primera vez (--reenviar, otra), desde el buzón de los códigos, con
//                                                     «Responder a» el correo de Kevin. --prueba-a: el mismo correo a otra dirección,
//                                                     sin crear nada. En el real, solo con --si; en pruebas nunca se envía: se guarda el
//                                                     .eml (--buzon=<carpeta>)
//   node tools/web.mjs funciones <pruebas|real>       despliega servidor/funciones/firmar.ts (URL firmadas de lo que se puede ver;
//                                                     desde D-596, también los vídeos de los reels)
//   node tools/web.mjs borrar-cliente <pruebas|real> <id> [--repite=<su nombre>] [--si]   borra sus archivos y todo lo suyo; el id no se vuelve a usar
//                                                     (en el real, solo con --si y su nombre repetido; queda en la actividad)
//   node tools/web.mjs mesa <pruebas|real> [--si]     aplica servidor/mesa.sql (la Mesa en el servidor; después de `esquema`).
//                                                     En el real, solo con --si. Nunca uno más viejo que el aplicado, ni si la
//                                                     API expone el esquema mesa, ni (en el real) si los 200 MB de `originales`
//                                                     no caben en el tope global del proyecto (D-1032)
//   node tools/web.mjs mesa-version <pruebas|real> <x.yy> [--si]   la versión mínima de la Mesa que puede escribir (4.9 < 4.10)
//                                                     (en el real, solo con --si; nunca más alta que la Mesa publicada)
//   node tools/web.mjs mesa-epoca <pruebas|real> [--si]     época nueva, tras restaurar una copia de la base: las Mesas vuelven a
//                                                     bajar todo desde 0 (en el real, solo con --si)
//   node tools/web.mjs actividad <pruebas|real> [días]   la actividad de la Mesa en el servidor (7 días si no se dice; hasta 90)
//   node tools/web.mjs cuentas <pruebas|real>         las cuentas del portal (D-363, solo lee): por cliente, correo, nombre, si
//                                                     decide o mira, su alta, su última entrada y si está bloqueada; y las cuentas
//                                                     sin cliente. Sustituye al registro de Notion «Alta de clientes en el portal»
//   node tools/web.mjs heredada <pruebas|real> [apagar|encender|revocar] [--si]   las claves heredadas de Supabase (D-280): sin
//                                                     nada, enseña cómo están (nunca un valor); «apagar» apaga anon y service_role
//                                                     («encender» lo deshace); «revocar» revoca el secreto JWT viejo, sin vuelta atrás
//                                                     y solo con las heredadas apagadas. En el real, cambiar algo solo con --si
//   node tools/web.mjs zernio <pruebas|real> [--si]   despliega servidor/funciones/zernio.ts (Zernio desde el servidor, solo Kevin) y
//                                                     pone sus secretos ZERNIO_API_KEY y ZERNIO_BASE. En el real, solo con --si: la
//                                                     clave de .env (ZERNIO_API_KEY, nunca se enseña) y la dirección real de Zernio.
//                                                     En pruebas NUNCA la clave real: una inventada (ZERNIO_PRUEBAS_CLAVE, que empieza
//                                                     por «falsa-», o una nueva) y el Zernio simulado servidor/funciones/zernio-falso.ts,
//                                                     que solo se despliega ahí, con su tabla de lo subido (servidor/zernio-pruebas.sql)
//                                                     Desde D-717 la función habla con la v2 de Zernio (ZERNIO_BASE_V2) y la v1
//                                                     (ZERNIO_BASE) queda de reserva: con --v1, ZERNIO_VERSION=1 y todo vuelve a la v1;
//                                                     sin él, ZERNIO_VERSION=2. Los avisos automáticos (avisos-zernio) siguen en la v1.
//   node tools/web.mjs avisos <pruebas|real> [--base=<url>] [--si]   los avisos del iPhone (lote 5 de «Mesa 6.0»): despliega
//                                                     servidor/funciones/avisos.ts (sin JWT: la llaman la tarea con su llave y Zernio
//                                                     con su firma), pone sus secretos (AVISOS_VAPID_PUBLICA, AVISOS_VAPID_PRIVADA,
//                                                     AVISOS_ZERNIO_SECRETO, AVISOS_TIC, AVISOS_BASE, AVISOS_PRUEBAS) y la clave pública
//                                                     en mesa.avisos_config. Las claves VAPID y los secretos se crean una sola vez y se
//                                                     guardan en .env (AVISOS_PRUEBAS_… o AVISOS_REAL_…, permisos 600): las suscripciones
//                                                     van atadas a la pública. En pruebas además servidor/avisos-pruebas.sql y el
//                                                     servicio push simulado (push-falso.ts); --base, la dirección de la Mesa del iPhone
//                                                     a la que llevan (por omisión, una copia en 127.0.0.1). En el real, sin --si solo
//                                                     dice lo que haría. Antes, `mesa` con el esquema 7
//   node tools/web.mjs avisos-tarea <pruebas|real> si|no [--si]   la pasada de cada minuto (servidor/avisos-tarea.sql): pg_cron y
//                                                     pg_net, la dirección y la llave AVISOS_TIC en Vault (nunca la clave secreta del
//                                                     proyecto) y la tarea `mesa-avisos`; «no» la quita. En el real, sin --si solo dice
//                                                     lo que haría. Antes, `avisos`
//   node tools/web.mjs avisos-zernio <pruebas|real> si|no [--si]   el aviso automático de Zernio a la función (post.failed,
//                                                     post.partial y post.published, D-648; firmado con AVISOS_ZERNIO_SECRETO): lo da de alta o de baja por su
//                                                     nombre, `mesa-avisos`. En pruebas, contra el Zernio simulado y la clave inventada
//                                                     ZERNIO_PRUEBAS_CLAVE (la de `zernio pruebas`), nunca Zernio de verdad. En el real,
//                                                     sin --si solo dice lo que haría. Antes, `avisos`
//   node tools/web.mjs guardia <pruebas|real> [ver|probar] [--si]   la guardia de LaLiga (lote 6 de «Mesa 6.0», D-481): despliega
//                                                     servidor/funciones/guardia.ts (sin JWT: la llama su tarea con su llave) con sus
//                                                     secretos GUARDIA_LLAVE (creada una vez en .env, GUARDIA_PRUEBAS_LLAVE o
//                                                     GUARDIA_REAL_LLAVE), GUARDIA_NOMBRES (los hosts que mira; el del almacén R2 de
//                                                     Zernio, de .claude/guardia.json, fuera de git), GUARDIA_PRUEBAS y, solo en el real,
//                                                     GUARDIA_SMTP_USUARIO y GUARDIA_SMTP_CLAVE (los SMTP_* de .env, el buzón de los
//                                                     códigos). En pruebas, servidor/guardia-pruebas.sql y nunca el buzón (no envía).
//                                                     «ver», cómo está (solo lee); «probar», un correo de prueba y una pasada ya. En el
//                                                     real, sin --si solo dice lo que haría. Antes, `mesa` con el esquema 8
//   node tools/web.mjs guardia-tarea <pruebas|real> si|no [--si]   la pasada de cada 30 min de la guardia
//                                                     (servidor/guardia-tarea.sql): su dirección y su llave en Vault y la tarea
//                                                     `mesa-guardia`; «no» la quita (las extensiones se quedan). Antes, `guardia` y la
//                                                     tarea de los avisos (enciende pg_cron y pg_net). En el real, sin --si solo dice lo que haría
//   node tools/web.mjs caducidades <pruebas|real> [poner] [--archivo=<json>] [--si]   lo que caduca (D-482): sin nada, la lista
//                                                     del servidor; con «poner» o --archivo, la deja igual a la del archivo (por
//                                                     omisión .claude/guardia.json, fuera de git): solo nombres y fechas, nunca una
//                                                     clave. En el real, solo con --si
//   node tools/web.mjs videos <pruebas|real> [ver|probar|quitar] [--si]   los vídeos de los reels (lote 7 de «Mesa 7.0», D-595 a
//                                                     D-597): aplica servidor/esquema.sql (el almacén `videos`, 500 MB por vídeo, solo MP4
//                                                     y MOV; el registro `videos`; la columna `publicaciones.video`; sus permisos), sube
//                                                     el tope global de archivos del proyecto a 500 MB si es menor (si el plan no lo deja:
//                                                     en el real, no sigue; en pruebas, lo dice y sigue), y despliega
//                                                     servidor/funciones/videos.ts (sin JWT: la llama su tarea con su llave) con sus
//                                                     secretos VIDEOS_LLAVE (creada una vez en .env, VIDEOS_PRUEBAS_LLAVE o
//                                                     VIDEOS_REAL_LLAVE) y VIDEOS_PRUEBAS. En pruebas, además servidor/videos-pruebas.sql.
//                                                     «ver», cómo está (solo lee); «probar», una pasada ya (a cualquier hora); «quitar», la
//                                                     función y sus secretos (antes, la tarea; el almacén, el registro y la columna se
//                                                     quedan). En el real, sin --si solo dice lo que haría. Antes, `mesa` con el esquema 10
//   node tools/web.mjs copia-rol <pruebas|real> [ver|quitar] [--si]   el usuario de la base con el que entra la máquina de la copia
//                                                     (D-1014): `copia_nube`, que lee todo y no escribe nada; lo único que puede llamar es
//                                                     mesa.copia_apuntar y mesa.copia_espejo (esquema 17). Su contraseña se crea una vez en .env
//                                                     (COPIA_BASE_PRUEBAS_CLAVE o COPIA_BASE_REAL_CLAVE) y a la base solo llega su huella
//                                                     (SCRAM). Mira lo que puede y, si puede de más, lo deja sin entrar. «ver», solo lee.
//                                                     En el real, sin --si solo dice lo que haría
//   node tools/web.mjs copia-archivos <pruebas|real> [ver|quitar] [--si]   la función con la que la máquina de la copia lee los
//                                                     archivos (D-1083): despliega servidor/funciones/copia-archivos.ts (sin JWT: la
//                                                     llama la máquina con su llave), que solo firma lecturas de los cuatro almacenes
//                                                     que se copian; ni borra, ni sube, ni lista. Su llave, creada una vez en .env
//                                                     (COPIA_ARCHIVOS_PRUEBAS_LLAVE o COPIA_ARCHIVOS_REAL_LLAVE), va como secreto
//                                                     COPIA_ARCHIVOS_LLAVE. «ver», si está y si rechaza a quien no la lleva (solo lee);
//                                                     «quitar», la función y su secreto. En el real, sin --si solo dice lo que haría
//   node tools/web.mjs videos-tarea <pruebas|real> si|no [--si]   el borrado de cada día (servidor/videos-tarea.sql): su dirección y
//                                                     su llave en Vault y la tarea `mesa-videos` (02:00 y 03:00 UTC; la función solo actúa
//                                                     a las 04:00 de Madrid); «no» la quita (las extensiones se quedan). Antes, `videos` y
//                                                     la tarea de los avisos (enciende pg_cron y pg_net). En el real, sin --si solo dice lo
//                                                     que haría
import { readFileSync, existsSync, mkdirSync, writeFileSync, appendFileSync, chmodSync } from 'node:fs';
import { randomBytes, generateKeyPairSync, createPrivateKey, createPublicKey, sign, verify, createHash, createHmac, pbkdf2Sync } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bienvenida, mensaje, enviarSmtp, CORREO_OK } from './correo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));

export class Fallo extends Error {}

let ENV = null, ENV_RUTA = null;
function leerEnv() {
  if (ENV) return ENV;
  ENV = {};
  let d = join(AQUI, '..');
  for (let i = 0; i < 5; i++) {
    const f = join(d, '.env');
    if (existsSync(f)) {
      ENV_RUTA = f;
      for (const l of readFileSync(f, 'utf8').split('\n')) {
        const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*["']?([^"'\s]+)["']?\s*$/);
        if (m) ENV[m[1]] = m[2];
      }
      break;
    }
    d = join(d, '..');
  }
  return ENV;
}
export const clave = n => (process.env[n] || leerEnv()[n] || '').trim();
// Leer .env otra vez (lo que otra orden acaba de guardar en él, p. ej. las claves de `avisos`): para las pruebas. No devuelve nada.
export function releerEnv() { ENV = null; ENV_RUTA = null; leerEnv(); }

const SECRETOS = () => ['SUPABASE_ACCESS_TOKEN', 'SUPABASE_REAL_TOKEN', 'SUPABASE_PRUEBAS_SECRETA', 'SUPABASE_SECRETA', 'SMTP_CLAVE', 'ZERNIO_API_KEY', 'ZERNIO_PRUEBAS_CLAVE',
  ...['PRUEBAS', 'REAL'].flatMap(p => ['VAPID_PRIVADA', 'ZERNIO_SECRETO', 'TIC'].map(k => `AVISOS_${p}_${k}`)), 'GUARDIA_PRUEBAS_LLAVE', 'GUARDIA_REAL_LLAVE',
  'VIDEOS_PRUEBAS_LLAVE', 'VIDEOS_REAL_LLAVE', 'COPIA_CLAVE', 'COPIA_NUBE_CLAVE', 'COPIA_BASE_PRUEBAS_CLAVE', 'COPIA_BASE_REAL_CLAVE', 'SUPABASE_ENSAYO_CLAVE',
  'COPIA_ARCHIVOS_PRUEBAS_LLAVE', 'COPIA_ARCHIVOS_REAL_LLAVE', 'SUPABASE_ENSAYO_SECRETA'].map(clave).filter(Boolean);
// El token de gestión de cada proyecto: el real puede tener el suyo (cada token, limitado a un proyecto).
const tokenDe = ref => (ref && ref === clave('SUPABASE_REF') && clave('SUPABASE_REAL_TOKEN')) || clave('SUPABASE_ACCESS_TOKEN');
// Toda salida pasa por aquí antes de recortarse (lección 121).
export const tapar = t => SECRETOS().reduce((s, k) => s.split(k).join('[clave]'), String(t));

export function proyecto(cual) {
  if (cual !== 'pruebas' && cual !== 'real') throw new Fallo('di «pruebas» o «real»');
  const p = cual === 'pruebas' ? 'SUPABASE_PRUEBAS_' : 'SUPABASE_';
  const ref = clave(p + 'REF'), publica = clave(p + 'PUBLICA'), secreta = clave(p + 'SECRETA');
  if (!ref) throw new Fallo(`falta ${p}REF en .env`);
  // Solo las claves nuevas (D-280): las heredadas (anon y service_role, JWT) están apagadas y su firma, revocada.
  if (/^eyJ/.test(publica)) throw new Fallo(`${p}PUBLICA es una clave heredada: pon la nueva (sb_publishable_…)`);
  if (/^eyJ/.test(secreta)) throw new Fallo(`${p}SECRETA es una clave heredada: pon la nueva (sb_secret_…)`);
  if (!/^[a-z0-9]{10,40}$/.test(ref)) throw new Fallo(`${p}REF no parece un id de proyecto`);
  return { cual, ref, url: `https://${ref}.supabase.co`, publica, secreta };
}

// Lo que se tapa en una respuesta JSON, además de los valores de .env: el valor de cualquier campo con uno de estos nombres
// (p. ej. el `jwt_secret` que devuelve la API de gestión, que .env no conoce).
const SENSIBLE = /secret|pass|token|key|jwt/i;
export function taparJson(v, dejar = []) {
  if (Array.isArray(v)) return v.map(x => taparJson(x, dejar));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) =>
    [k, SENSIBLE.test(k) && !dejar.includes(k) && x !== null && x !== '' ? '[clave]' : taparJson(x, dejar)]));
  if (typeof v === 'string') return tapar(v);
  if (typeof v === 'number' && tapar(String(v)) !== String(v)) return '[clave]';   // una clave solo de cifras, como número
  return v;
}

// Una petición. Su JSON y su texto salen siempre tapados (revisiones de los lotes 1 y 2): cada texto pasa por tapar() y el valor
// de un campo sensible por su nombre se sustituye, salvo los que pida quien llama con `dejar` (p. ej. el `access_token` de un
// usuario inventado de las pruebas). Nunca se devuelve el JSON sin tapar.
export async function pedir(url, { method = 'GET', headers = {}, body, dejar = [] } = {}) {
  let r;
  try {
    r = await fetch(url, { method, headers, body: body === undefined ? undefined : (typeof body === 'string' || body instanceof Uint8Array || body instanceof FormData ? body : JSON.stringify(body)) });
  } catch (e) { throw new Fallo('sin conexión: ' + tapar(e.message)); }
  const t = await r.text();
  let j, esJson = false; try { j = t ? JSON.parse(t) : null; esJson = !!t; } catch (e) { j = null; }
  const jt = esJson ? taparJson(j, dejar) : null;
  return { ok: r.ok, status: r.status, json: jt, text: (esJson ? JSON.stringify(jt) : tapar(t)).slice(0, 400) };
}

// Cabeceras de una clave: la clave nueva («sb_…») va solo en apikey; la sesión de un usuario, como Bearer (D-280).
export function cab(apikey, token) {
  const h = { apikey };
  if (token) h.Authorization = 'Bearer ' + token;
  return h;
}

export async function rest(P, ruta, { method = 'GET', apikey, token, body, prefer } = {}) {
  const h = { ...cab(apikey || P.publica, token), 'Content-Type': 'application/json' };
  if (prefer) h.Prefer = prefer;
  return pedir(`${P.url}/rest/v1/${ruta}`, { method, headers: h, body });
}

// La API de gestión limita las llamadas seguidas: un 429 («ThrottlerException») se rechaza antes de hacer nada, así que se espera y se
// repite, como mucho 4 veces (5, 10, 20 y 40 s). Visto el 01/12/2026 en las pruebas de la guardia.
export async function gestion(ruta, { method = 'GET', body, dejar } = {}) {
  const t = tokenDe((String(ruta).match(/^projects\/([a-z0-9]+)\//) || [])[1]);
  if (!t) throw new Fallo('falta SUPABASE_ACCESS_TOKEN en .env');
  let r;
  for (let i = 0; i < 5; i++) {
    r = await pedir(`https://api.supabase.com/v1/${ruta}`, { method, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body, dejar });
    if (r.status !== 429 || i === 4) break;
    await new Promise(f => setTimeout(f, 5000 * 2 ** i));
  }
  return r;
}

export async function usuarioPorCorreo(P, correo) {
  for (let page = 1; page < 20; page++) {
    const r = await pedir(`${P.url}/auth/v1/admin/users?page=${page}&per_page=100`, { headers: cab(P.secreta) });
    if (!r.ok) throw new Fallo('no se pudo leer usuarios: ' + r.status + ' ' + r.text);
    const us = (r.json && r.json.users) || [];
    const u = us.find(x => (x.email || '').toLowerCase() === correo.toLowerCase());
    if (u) return u;
    if (us.length < 100) return null;
  }
  return null;
}

// Despliega servidor/funciones/<slug>.ts con la API de gestión. `verify_jwt`: la pasarela rechaza lo que no trae un JWT del proyecto.
async function desplegar(P, slug, verifyJwt) {
  const archivo = slug + '.ts';
  const codigo = readFileSync(join(AQUI, '..', 'servidor', 'funciones', archivo));
  const fd = new FormData();
  fd.append('metadata', JSON.stringify({ name: slug, entrypoint_path: archivo, verify_jwt: verifyJwt }));
  fd.append('file', new Blob([codigo], { type: 'application/typescript' }), archivo);
  const t = tokenDe(P.ref); if (!t) throw new Fallo('falta SUPABASE_ACCESS_TOKEN en .env');
  const r = await pedir(`https://api.supabase.com/v1/projects/${P.ref}/functions/deploy?slug=${slug}`, { method: 'POST', headers: { Authorization: 'Bearer ' + t }, body: fd });
  if (!r.ok) throw new Fallo(`la función ${slug} no se desplegó (${r.status}): ${r.text}`);
}

// Zernio desde el servidor (traspaso C, lote 6).
const ZERNIO_REAL = 'https://zernio.com/api/v1';           // la de tools/zernio.mjs
const ZERNIO_REAL_V2 = 'https://api.zernio.com/v2';        // la v2 (D-717), la de tools/zernio.mjs desde el lote 5 de «Mesa 10.0»
const CLAVE_FALSA = /^falsa-[A-Za-z0-9_-]{16,}$/;          // la única forma de clave que va al proyecto de pruebas

// ---- mesa-100 · lote 4 (D-707) ----
const INACTIVIDAD_H = 90 * 24;   // D-708: las horas sin entrar tras las que una sesión pide el código otra vez
// La versión de la Mesa que corre: en el real, la que sirve su dominio (el `?v=` de mesa.js en sus dos páginas, la más baja);
// en pruebas, la de este repo (`M.version` de mesa/mesa.js). Como la compara el servidor (mesa.version_num): 4.9 < 4.10.
const MESA_PUBLICADA = 'https://mesa.uribevisuals.studio';
const versionNum = v => { const [a, b] = String(v).split('.').map(Number); return a * 10000 + b; };
async function mesaPublicada(cual) {
  if (cual !== 'real') {
    let t = ''; try { t = readFileSync(join(AQUI, '..', 'mesa', 'mesa.js'), 'utf8'); } catch (e) { /* below */ }
    const m = t.match(/M\.version = '([0-9]{1,4}\.[0-9]{1,4})'/);
    if (!m) throw new Fallo('no encuentro la versión de la Mesa (M.version) en mesa/mesa.js: no se ha cambiado nada');
    return { version: m[1], donde: 'de este repo' };
  }
  const vs = [], tope = AbortSignal.timeout(15000);   // the two pages, 15 s at most: a LaLiga block does not leave it hanging
  for (const pag of ['/', '/movil.html']) {
    let r = null, t = '';
    try { r = await fetch(MESA_PUBLICADA + pag, { headers: { 'Cache-Control': 'no-cache' }, signal: tope }); t = r.ok ? await r.text() : ''; } catch (e) { t = ''; }
    const m = t.match(/mesa\.js\?v=([0-9]{1,4}\.[0-9]{1,4})/);
    if (!m) throw new Fallo(`no pude leer la versión publicada en ${MESA_PUBLICADA}${pag} (${r ? r.status : 'sin conexión'}): no se ha cambiado nada; vuelve a probar (un fin de semana de partido, otro día)`);
    vs.push(m[1]);
  }
  return { version: vs.sort((a, b) => versionNum(a) - versionNum(b))[0], donde: 'publicada' };
}

export async function sqlDe(P, query) {
  const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query } });
  if (!r.ok || !Array.isArray(r.json)) throw new Fallo(`la consulta no entró (${r.status}): ${r.text}`);
  return r.json;
}

// Los avisos del iPhone (lote 5 de «Mesa 6.0»).
const AVISOS_BASE_REAL = 'https://mesa.uribevisuals.studio/movil.html';    // adónde lleva un aviso (+ # + la ruta del iPhone)
const AVISOS_BASE_PRUEBAS = 'http://127.0.0.1:8080/mesa/movil.html';       // una copia en este Mac (--base para otra)
const AVISOS_WEBHOOK = 'mesa-avisos';                                       // el nombre del aviso automático en Zernio
const preAvisos = cual => `AVISOS_${cual === 'real' ? 'REAL' : 'PRUEBAS'}_`;
const LLAVE = /^[A-Za-z0-9_-]{32,128}$/;

// Añade líneas a .env (nunca cambia ni quita una que ya está), con permisos 600, y las deja ya leídas. Nunca imprime un valor.
export function guardarEnv(pares) {
  leerEnv();
  if (!ENV_RUTA) throw new Fallo('no encuentro el .env del repo: créalo (permisos 600) antes de crear las claves de los avisos');
  const ya = readFileSync(ENV_RUTA, 'utf8');
  const lineas = Object.entries(pares).map(([k, v]) => {
    if (!/^[A-Z0-9_]+$/.test(k) || !/^[A-Za-z0-9_-]+$/.test(v)) throw new Fallo('un valor raro para .env: paro');
    if (new RegExp(`^\\s*${k}\\s*=`, 'm').test(ya)) throw new Fallo(`${k} ya está en .env: no se cambia`);
    return `${k}=${v}`;
  });
  appendFileSync(ENV_RUTA, (ya.length && !ya.endsWith('\n') ? '\n' : '') + lineas.join('\n') + '\n', { mode: 0o600 });
  chmodSync(ENV_RUTA, 0o600);
  Object.assign(ENV, pares);
}

// Las claves de los avisos de un proyecto, de .env (o del entorno). Las que falten se crean una sola vez y se guardan en .env
// (`crear`); sin `crear`, solo dice cuáles faltan. La pareja VAPID se comprueba firmando con una y verificando con la otra.
function clavesAvisos(cual, crear) {
  const pre = preAvisos(cual);
  const k = { publica: clave(pre + 'VAPID_PUBLICA'), privada: clave(pre + 'VAPID_PRIVADA'), zernio: clave(pre + 'ZERNIO_SECRETO'), tic: clave(pre + 'TIC') };
  if (!!k.publica !== !!k.privada)
    throw new Fallo(`en .env está ${k.publica ? 'VAPID_PUBLICA' : 'VAPID_PRIVADA'} (${pre}…) sin su pareja: no se crean otras (las suscripciones van atadas a la pública); arréglalo a mano`);
  const faltan = [...(k.publica ? [] : ['VAPID_PUBLICA', 'VAPID_PRIVADA']), ...(k.zernio ? [] : ['ZERNIO_SECRETO']), ...(k.tic ? [] : ['TIC'])].map(x => pre + x);
  if (!crear) return { ...k, faltan, nuevas: [] };
  const nuevas = {};
  if (!k.publica) {
    const j = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ format: 'jwk' });
    k.publica = Buffer.concat([Buffer.from([4]), Buffer.from(j.x, 'base64url'), Buffer.from(j.y, 'base64url')]).toString('base64url');
    k.privada = j.d;
    nuevas[pre + 'VAPID_PUBLICA'] = k.publica; nuevas[pre + 'VAPID_PRIVADA'] = k.privada;
  }
  if (!k.zernio) nuevas[pre + 'ZERNIO_SECRETO'] = k.zernio = randomBytes(32).toString('hex');
  if (!k.tic) nuevas[pre + 'TIC'] = k.tic = randomBytes(32).toString('base64url');
  const pub = Buffer.from(k.publica.replace(/=+$/, ''), 'base64url');
  if (!/^B[A-Za-z0-9_-]{86}$/.test(k.publica.replace(/=+$/, '')) || pub.length !== 65 || !/^[A-Za-z0-9_-]{43}$/.test(k.privada.replace(/=+$/, '')))
    throw new Fallo(`${pre}VAPID_PUBLICA y ${pre}VAPID_PRIVADA no tienen forma (65 y 32 bytes en base64url)`);
  const jwk = { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') };
  let pareja = false;
  try {
    const m = randomBytes(32);
    pareja = verify('sha256', m, createPublicKey({ key: jwk, format: 'jwk' }), sign('sha256', m, createPrivateKey({ key: { ...jwk, d: k.privada.replace(/=+$/, '') }, format: 'jwk' })));
  } catch { pareja = false; }
  if (!pareja) throw new Fallo(`${pre}VAPID_PUBLICA y ${pre}VAPID_PRIVADA no son pareja`);
  if (!LLAVE.test(k.zernio) || !LLAVE.test(k.tic)) throw new Fallo(`${pre}ZERNIO_SECRETO y ${pre}TIC: de 32 a 128 letras, cifras, - o _`);
  if (Object.keys(nuevas).length) guardarEnv(nuevas);
  return { ...k, publica: k.publica.replace(/=+$/, ''), privada: k.privada.replace(/=+$/, ''), faltan: [], nuevas: Object.keys(nuevas) };
}

// El correo de Kevin (el único dueño) para el «Responder a» de la bienvenida; con ninguno o varios, sin «Responder a».
async function correoDelDueno(P) {
  const d = await rest(P, 'duenos?select=user_id', { apikey: P.secreta });
  if (!d.ok || (d.json || []).length !== 1) return null;
  const r = await pedir(`${P.url}/auth/v1/admin/users/${d.json[0].user_id}`, { headers: cab(P.secreta) });
  const c = r.ok && r.json && r.json.email;
  return c && CORREO_OK.test(c) ? c : null;
}

// Envía un correo del portal (D-273). Solo el proyecto real envía, desde el buzón de los códigos (SMTP_USUARIO, Hostinger, 465);
// en pruebas nunca: se guarda el .eml en `buzon` (o en la carpeta temporal) para comprobarlo.
async function mandarCorreo(P, para, m, responderA, buzon) {
  if (P.cual !== 'real' || P.ref !== clave('SUPABASE_REF')) {
    const dir = buzon || join(tmpdir(), 'portal-bienvenidas');
    mkdirSync(dir, { recursive: true });
    const f = join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}-${randomBytes(3).toString('hex')}-${para.replace(/[^a-z0-9.@-]/gi, '_')}.eml`);
    writeFileSync(f, mensaje({ de: 'portal@portal-pruebas.test', para, responderA, ...m }));
    return `guardada en ${f} (pruebas: no se envía)`;
  }
  const usuario = clave('SMTP_USUARIO'), k = clave('SMTP_CLAVE');
  if (!usuario || !k) throw new Fallo('faltan SMTP_USUARIO y SMTP_CLAVE en .env');
  const r = await enviarSmtp({ host: 'smtp.hostinger.com', port: 465, usuario, clave: k, de: usuario, para,
    datos: mensaje({ de: usuario, para, responderA, ...m }) });
  return `enviada a ${para} (el servidor dice: ${r.aceptado})`;
}

// La guardia de LaLiga y las caducidades (lote 6 de «Mesa 6.0», D-481, D-482).
const preGuardia = cual => `GUARDIA_${cual === 'real' ? 'REAL' : 'PRUEBAS'}_`;
// Los vídeos de los reels (lote 7 de «Mesa 7.0»): 500 MB por vídeo, la misma cifra en servidor/esquema.sql y en la Mesa.
export const VIDEO_TOPE = 524288000;
const preVideos = cual => `VIDEOS_${cual === 'real' ? 'REAL' : 'PRUEBAS'}_`;
const GUARDIA_SERVICIOS = ['portal', 'mesa', 'nube', 'r2', 'zernio'];
const GUARDIA_HOSTS = { portal: 'clientes.uribevisuals.studio', mesa: 'mesa.uribevisuals.studio', zernio: 'zernio.com' };
const HOST = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const GUARDIA_PRIVADO_NOMBRE = '.claude/guardia.json';
const RARO = /[\u0000-\u001f\u007f]/;
const PARECE_CLAVE = /sb_(secret|publishable)_|sbp_|\beyJ[A-Za-z0-9_-]{10,}|[A-Za-z0-9_+=]{32,}/;   // sin «/» ni «-»: una dirección web o un nombre con guiones pasan

// El archivo privado de la guardia, fuera de git (`.claude/` no va al repo, que es público): el host del almacén R2 de Zernio
// (`r2`) y las caducidades. Se busca subiendo carpetas desde el repo, como .env (así vale también desde un worktree).
function guardiaPrivado() {
  let d = join(AQUI, '..');
  for (let i = 0; i < 5; i++) {
    const f = join(d, '.claude', 'guardia.json');
    if (existsSync(f)) {
      try { return JSON.parse(readFileSync(f, 'utf8')); } catch { throw new Fallo(`${GUARDIA_PRIVADO_NOMBRE} no es JSON`); }
    }
    d = join(d, '..');
  }
  throw new Fallo(`falta ${GUARDIA_PRIVADO_NOMBRE} (fuera de git): {"r2": "<host del almacén de Zernio>", "caducidades": [{id, nombre, fecha, que?, cada?}]}`);
}

// La lista de caducidades de un archivo, comprobada como el esquema (`mesa.caducidades`): id corto en minúsculas, nombre de 1 a
// 80, fecha AAAA-MM-DD o null (no avisa), qué hacer hasta 200 y `cada: "mes"` (con su fecha: el día del mes en que avisa).
export function guardiaCaducidades(o) {
  const l = o && Array.isArray(o.caducidades) ? o.caducidades : null;
  if (!l) throw new Fallo('la lista va en «caducidades»: [{id, nombre, fecha, que?, cada?}]');
  if (l.length > 100) throw new Fallo('como mucho 100 caducidades');
  const ids = new Set();
  return l.map((c, i) => {
    const d = `caducidades[${i}]`;
    if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Fallo(`${d}: un objeto`);
    const otros = Object.keys(c).filter(k => !['id', 'nombre', 'fecha', 'que', 'cada'].includes(k));
    if (otros.length) throw new Fallo(`${d}: ${otros.join(', ')} no va (solo id, nombre, fecha, que y cada)`);
    if (typeof c.id !== 'string' || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(c.id)) throw new Fallo(`${d}.id: de 2 a 40 minúsculas, cifras o -`);
    if (ids.has(c.id)) throw new Fallo(`${d}.id: «${c.id}» está dos veces`);
    ids.add(c.id);
    const nombre = typeof c.nombre === 'string' ? c.nombre.trim() : '';
    if (!nombre || nombre.length > 80 || RARO.test(nombre)) throw new Fallo(`${d}.nombre: de 1 a 80 letras, sin saltos de línea`);
    let fecha = c.fecha ?? null;
    if (fecha !== null) {
      const t = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? Date.parse(fecha + 'T00:00:00Z') : NaN;
      const ok = Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === fecha;
      if (!ok) throw new Fallo(`${d}.fecha: AAAA-MM-DD (un día que existe) o null`);
    }
    const que = c.que == null ? null : typeof c.que === 'string' ? c.que.trim() : NaN;
    if (que !== null && (typeof que !== 'string' || que.length > 200 || RARO.test(que))) throw new Fallo(`${d}.que: hasta 200 letras, sin saltos de línea`);
    // va por correo y al iPhone: nunca algo con forma de clave (lección 121); solo nombres y fechas
    if ([nombre, que || ''].some(s => PARECE_CLAVE.test(s))) throw new Fallo(`${d}: el nombre o «que» parecen llevar una clave: aquí solo nombres y fechas`);
    const cada = c.cada ?? null;
    if (cada !== null && cada !== 'mes') throw new Fallo(`${d}.cada: «mes» o nada`);
    if (cada === 'mes' && !fecha) throw new Fallo(`${d}: «cada: mes» necesita su fecha (el día del mes en que avisa)`);
    return { id: c.id, nombre, fecha, que: que || null, cada };
  });
}

// La huella con la que Postgres guarda una contraseña (SCRAM-SHA-256): así la contraseña no viaja a la base ni queda en su registro,
// que apunta entera cada orden que crea o cambia un usuario (log_statement = ddl). Solo letras, cifras, «_» y «-»: nada que normalizar.
export function scram(c, sal = randomBytes(16), vueltas = 4096) {
  const h = (k, t) => createHmac('sha256', k).update(t).digest(), b = x => x.toString('base64');
  const salada = pbkdf2Sync(c, sal, vueltas, 32, 'sha256');
  return `SCRAM-SHA-256$${vueltas}:${b(sal)}$${b(createHash('sha256').update(h(salada, 'Client Key')).digest())}:${b(h(salada, 'Server Key'))}`;
}
const COPIA_ROL = 'copia_nube', COPIA_FN = 'mesa.copia_apuntar(text, timestamptz, jsonb)', COPIA_FN2 = 'mesa.copia_espejo(jsonb)';   // lo único que puede llamar (D-1014, D-1084)
// Lo que puede ese usuario, mirado en la base: si lee todo y, en `de_mas`, cualquier cosa que no sea leer (solo nombres). Las
// funciones de disparador no se pueden llamar. Aparte, en `de_supabase`, las tablas internas de sus extensiones (pg_cron, pg_net)
// que Supabase abre a cualquier usuario de la base y nadie más puede cerrar (D-1019): solo si son de una extensión, de Supabase, y el
// permiso no es de este usuario. En un proyecto sin esas extensiones no hay ninguna.
export const copiaRolSql = (rol = 'copia_nube') => {
  const suyos = `n.nspname !~ '^pg_' and n.nspname <> 'information_schema'`;
  const abierta = `(c.relowner = to_regrole('supabase_admin') and exists (select 1 from pg_depend d where d.classid = 'pg_class'::regclass and d.objid = c.oid and d.deptype = 'e')
        and not exists (select 1 from aclexplode(c.relacl) a where a.grantee = to_regrole('${rol}') and a.privilege_type <> 'SELECT'))`;
  const escribe = `select coalesce(jsonb_agg(c.oid::regclass::text order by c.oid::regclass::text), '[]') from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r', 'p', 'v', 'm', 'f') and ${suyos} and (has_table_privilege('${rol}', c.oid, 'insert, update, delete, truncate')
        or has_any_column_privilege('${rol}', c.oid, 'insert, update'))`;
  return `select
    (select coalesce(jsonb_agg(c.oid::regclass::text), '[]') from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r', 'p', 'S', 'm') and ${suyos} and not has_table_privilege('${rol}', c.oid, 'select')) as no_lee,
    (${escribe} and ${abierta} is not true) as escribe,
    (${escribe} and ${abierta}) as de_supabase,
    (select coalesce(jsonb_agg(n.nspname), '[]') from pg_namespace n where ${suyos} and has_schema_privilege('${rol}', n.oid, 'create')) as crea,
    (select coalesce(jsonb_agg(p.oid::regprocedure::text), '[]') from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where p.prosecdef and ${suyos} and p.prorettype not in ('trigger'::regtype, 'event_trigger'::regtype)
        and p.oid not in ('${COPIA_FN}'::regprocedure, '${COPIA_FN2}'::regprocedure) and has_function_privilege('${rol}', p.oid, 'execute')) as llama,
    (select coalesce(jsonb_agg(g.rolname), '[]') from pg_auth_members m join pg_roles g on g.oid = m.roleid join pg_roles u on u.oid = m.member
      where u.rolname = '${rol}' and g.rolname <> 'pg_read_all_data') as es_de,
    has_function_privilege('${rol}', '${COPIA_FN}', 'execute') and has_function_privilege('${rol}', '${COPIA_FN2}', 'execute') as apunta`;
};
async function copiaRolVer(P) {
  const [r] = await sqlDe(P, `select (select jsonb_build_object('entra', rolcanlogin, 'sin_filas', rolbypassrls, 'manda', rolsuper or rolcreaterole or rolcreatedb or rolreplication)
    from pg_roles where rolname = '${COPIA_ROL}') as rol`);
  if (!r || !r.rol) return { copia_nube: 'no existe' };
  const [v] = await sqlDe(P, copiaRolSql(COPIA_ROL));
  const de_mas = [...(r.rol.manda ? ['manda en la base'] : []), ...v.escribe.map(x => 'escribe en ' + x), ...v.crea.map(x => 'crea en ' + x),
    ...v.llama.map(x => 'llama a ' + x), ...v.es_de.map(x => 'es de ' + x)];
  return { copia_nube: r.rol.entra ? 'entra' : 'no entra', lee_todo: r.rol.sin_filas && !v.no_lee.length ? 'sí' : 'NO: ' + (v.no_lee.slice(0, 5).join(', ') || 'los permisos por fila le tapan'),
    apunta: v.apunta ? 'sí' : 'NO', de_mas: de_mas.length ? de_mas.slice(0, 10) : 'nada', ...(v.de_supabase && v.de_supabase.length ? { de_supabase: v.de_supabase } : {}) };
}

// Cómo está la guardia (solo lee). Nunca una IP ni un correo: lo que guarda el servidor ya no los lleva.
async function guardiaVer(P) {
  const [x] = await sqlDe(P, `select to_regclass('mesa.guardia_config') is not null as hay`);
  if (!x || !x.hay) return { guardia: 'sin el esquema 8 (node tools/web.mjs mesa …)' };
  const [v] = await sqlDe(P, `select
    (select jsonb_build_object('encendida', c.encendida, 'ultima', c.ultima, 'ultima_ok', c.ultima_ok, 'fallos', c.fallos,
       'ciega_desde', c.ciega_desde, 'parada_avisada', c.parada_avisada, 'semanal', c.semanal) from mesa.guardia_config c where c.id) as estado,
    (select coalesce(jsonb_agg(jsonb_build_object('hora', p.hora, 'fuente', p.fuente, 'servicios', p.detalle -> 'servicios') order by p.id desc), '[]'::jsonb)
       from (select * from mesa.guardia_pasadas order by id desc limit 5) p) as pasadas,
    (select coalesce(jsonb_agg(jsonb_build_object('servicio', b.servicio, 'operadores', b.operadores, 'desde', b.desde, 'visto', b.visto) order by b.desde), '[]'::jsonb)
       from mesa.guardia_bloqueos b where b.hasta is null) as abiertos,
    (select count(*) from mesa.guardia_correos where enviado is null and intentos < 5 and creado > now() - interval '24 hours')::int as correos_por_enviar,
    (select count(*) from mesa.guardia_correos where enviado is null and (intentos >= 5 or creado <= now() - interval '24 hours'))::int as correos_que_no_saldran,
    (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'nombre', d.nombre, 'fecha', to_char(d.fecha, 'YYYY-MM-DD'), 'cada', d.cada) order by d.fecha nulls last, d.id), '[]'::jsonb)
       from mesa.caducidades d) as caducidades`);
  const [c] = await sqlDe(P, `select exists (select 1 from pg_extension where extname = 'pg_cron') as cron`);
  const t = c && c.cron ? (await sqlDe(P, `select schedule, active from cron.job where jobname = 'mesa-guardia'`))[0] : null;
  const [k] = await sqlDe(P, `select to_regclass('mesa.copias') is not null as hay_copias`);
  const copias = k && k.hay_copias ? await sqlDe(P, `select origen, buena, floor(extract(epoch from now() - buena) / 86400)::int as dias from mesa.copias order by origen`) : 'sin el esquema 13';
  return { ...v, copias, tarea: t ? `mesa-guardia («${t.schedule}», ${t.active ? 'activa' : 'parada'})` : 'ninguna' };
}

// Cómo están los vídeos (solo lee): el almacén, el tope global, el registro, los archivos, la tarea y lo último que apuntó el borrado.
// Nunca una ruta (lleva el cliente) ni una clave.
async function videosVer(P, leerTope) {
  const [x] = await sqlDe(P, `select to_regclass('public.videos') is not null as registro,
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'publicaciones' and column_name = 'video') as columna,
    (select jsonb_build_object('tope', b.file_size_limit, 'tipos', b.allowed_mime_types, 'publico', b.public) from storage.buckets b where b.id = 'videos') as almacen`);
  if (!x || !x.registro) return { videos: 'sin el registro (node tools/web.mjs videos …)' };
  const [v] = await sqlDe(P, `select
    (select count(*) from public.videos where borrado is null and quitado is null)::int as vivos,
    (select count(*) from public.videos where borrado is null and quitado is not null)::int as quitados,
    (select count(*) from public.videos where borrado is not null)::int as borrados,
    (select count(*) from storage.objects where bucket_id = 'videos')::int as archivos,
    (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects where bucket_id = 'videos')::bigint as bytes,
    (select count(*) from public.publicaciones where video is not null)::int as referencias`);
  const ult = await sqlDe(P, `select to_char(a.hora at time zone 'Europe/Madrid', 'YYYY-MM-DD HH24:MI') as hora, a.tipo, a.detalle::text as detalle
    from mesa.actividad a where a.tipo in ('videos_borrados', 'videos_fallo') order by a.id desc limit 5`).catch(() => []);
  const [c] = await sqlDe(P, `select exists (select 1 from pg_extension where extname = 'pg_cron') as cron`);
  const t = c && c.cron ? (await sqlDe(P, `select schedule, active from cron.job where jobname = 'mesa-videos'`))[0] : null;
  const [hp] = await sqlDe(P, `select to_regclass('mesa.videos_pasada') is not null as hay`);
  const [pa] = hp && hp.hay ? await sqlDe(P, `select jsonb_build_object(
      'ultima', to_char(ultima at time zone 'Europe/Madrid', 'YYYY-MM-DD HH24:MI'), 'bien', to_char(bien at time zone 'Europe/Madrid', 'YYYY-MM-DD HH24:MI'),
      'sin_fallo', bien is not distinct from ultima) as p from mesa.videos_pasada where id`) : [{}];
  return { almacen: x.almacen, columna: x.columna ? 'sí' : 'no', tope_global: Math.round((await leerTope()) / 1048576) + ' MB',
    registro: { vivos: v.vivos, quitados: v.quitados, borrados: v.borrados }, archivos: v.archivos, peso: Math.round(+v.bytes / 1048576) + ' MB',
    referencias: v.referencias, tarea: t ? `mesa-videos («${t.schedule}», ${t.active ? 'activa' : 'parada'})` : 'ninguna',
    ultima_pasada: pa && pa.p ? `${pa.p.ultima}${pa.p.sin_fallo ? ' (bien)' : `; la última sin fallo, ${pa.p.bien || 'ninguna'}`}` : 'ninguna',
    ultimo: ult.map(f => [f.hora, f.tipo, f.detalle].join(' · ')) };
}

const ORDENES = {
  async estado(cual) {
    const P = proyecto(cual);
    const faltan = ['PUBLICA', 'SECRETA'].filter(k => !P[k.toLowerCase()]);
    const r = await pedir(`${P.url}/auth/v1/settings`, { headers: cab(P.publica || '') });
    return { proyecto: P.ref, claves: faltan.length ? `faltan ${faltan.join(', ')}` : 'pública y secreta', token: clave('SUPABASE_ACCESS_TOKEN') ? 'sí' : 'no', entrada: r.ok ? { altas_cerradas: !!(r.json && r.json.disable_signup) } : `no responde (${r.status})` };
  },
  async esquema(cual) {
    const P = proyecto(cual);
    const sql = readFileSync(join(AQUI, '..', 'servidor', 'esquema.sql'), 'utf8');
    const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: sql } });
    if (!r.ok) throw new Fallo(`el esquema no entró (${r.status}): ${r.text}`);
    return { proyecto: P.ref, esquema: 'aplicado' };
  },
  async entrada(cual) {
    const P = proyecto(cual);
    const plantilla = '<p>Tu código para entrar en tu calendario de Uribe Visuals:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">{{ .Token }}</p><p>Vale 10 minutos. Si no lo has pedido tú, ignora este correo.</p>';
    // Una contraseña puesta por un cliente sería una puerta más débil que el código: larga y con nueva verificación por correo.
    // 20 (D-262): las que genera Contraseñas de Apple. El código de app (TOTP) de la entrada de Kevin, activado de forma explícita.
    const base = { disable_signup: true, external_email_enabled: true, mailer_otp_exp: 600, mailer_otp_length: 6,
      password_min_length: 20, security_update_password_require_reauthentication: true,
      mfa_totp_enroll_enabled: true, mfa_totp_verify_enabled: true };
    // El proyecto real: su dirección, y el correo de los códigos desde el buzón de Hostinger del dominio.
    if (cual === 'real') {
      // Los límites (S8, D-278), solo en el real (las pruebas entran muchas veces desde una IP): un código por correo cada 3 min
      // (20 por hora como mucho: un solo correo de cliente ya no agota el tope), 60 correos por hora en todo el portal y 10
      // entradas y 10 verificaciones por IP cada 5 min. Y las contraseñas que aparecen en filtraciones, rechazadas (S9).
      Object.assign(base, { site_url: 'https://clientes.uribevisuals.studio', uri_allow_list: 'https://clientes.uribevisuals.studio/**',
        rate_limit_otp: 10, rate_limit_verify: 10, password_hibp_enabled: true });
      const u = clave('SMTP_USUARIO'), k = clave('SMTP_CLAVE');
      if (u && k) Object.assign(base, { smtp_host: 'smtp.hostinger.com', smtp_port: '465', smtp_user: u, smtp_pass: k, smtp_admin_email: u, smtp_sender_name: 'Uribe Visuals', smtp_max_frequency: 180, rate_limit_email_sent: 60 }); // 30 códigos por hora en todo el portal (D-247; por defecto, 2)
    }
    const r = await gestion(`projects/${P.ref}/config/auth`, { method: 'PATCH', body: base });
    if (!r.ok) throw new Fallo(`la configuración no entró (${r.status}): ${r.text}`);
    // La plantilla del correo solo se puede cambiar con un SMTP propio (en el proyecto real, el buzón de Hostinger).
    const t = await gestion(`projects/${P.ref}/config/auth`, { method: 'PATCH',
      body: { mailer_subjects_magic_link: 'Tu código para entrar', mailer_templates_magic_link_content: plantilla } });
    const correo = t.ok ? 'plantilla con el código puesta'
      : (t.json && t.json.error && t.json.error.code === 'entitlement_required') ? 'plantilla pendiente: necesita el SMTP propio' : `plantilla no entró (${t.status})`;
    // ---- mesa-100 · lote 4 (D-708): 90 días sin entrar piden el código otra vez (en horas; pide un plan de pago, aparte) ----
    const ina = await gestion(`projects/${P.ref}/config/auth`, { method: 'PATCH', body: { sessions_inactivity_timeout: INACTIVIDAD_H } });
    // Comprobado después, de la propia configuración (el PATCH puede contestar bien y no guardar un campo).
    const v = await fetch(`https://api.supabase.com/v1/projects/${P.ref}/config/auth`, { headers: { Authorization: 'Bearer ' + tokenDe(P.ref) } })
      .then(r => r.ok ? r.json() : null).catch(() => null);
    const app = v && v.mfa_totp_enroll_enabled === true && v.mfa_totp_verify_enabled === true ? 'activado' : 'SIN ACTIVAR: míralo';
    const minimo = v ? v.password_min_length : '?';
    const limites = v ? { codigo_cada_s: v.smtp_max_frequency, correos_hora: v.rate_limit_email_sent, entradas_ip_5min: v.rate_limit_otp,
      verificaciones_ip_5min: v.rate_limit_verify, contrasenas_filtradas: v.password_hibp_enabled === true ? 'rechazadas' : 'no' } : '?';
    const inactividad = v && +v.sessions_inactivity_timeout === INACTIVIDAD_H ? '90 días sin entrar piden el código otra vez'
      : !ina.ok && /entitlement|plan|upgrade/i.test(ina.text) ? 'pendiente: necesita un plan de pago' : `SIN PONER (${ina.status}): míralo`;
    return { proyecto: P.ref, entrada: 'solo por invitación, código de 6 cifras, 10 minutos', correo, codigo_app: app, contrasena_minima: minimo, limites, inactividad };
  },
  // El interruptor del código de la app (D-262). Apagado al aplicar el esquema; se enciende cuando Kevin ya tiene contraseña y
  // código (si no, se quedaría fuera). Apagarlo es la vuelta atrás: al momento, sin tocar datos.
  async codigo(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'si' || x === 'no');
    if (op.some(x => x !== 'si' && x !== 'no' && x !== '--si')) throw new Fallo('di «si», «no» o nada (para ver cómo está)');
    if (que && cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real, cambiarlo solo con --si (y con el OK de Kevin)');
    const sql = que
      ? `update public.ajustes_entrada set exigir_codigo = ${que === 'si'}, cambiado = now() where id returning exigir_codigo, cambiado;`
      : 'select exigir_codigo, cambiado from public.ajustes_entrada where id;';
    const f = await sqlDe(P, sql);
    if (!f.length) throw new Fallo('falta public.ajustes_entrada: aplica antes servidor/esquema.sql');
    return { proyecto: P.ref, exigir_codigo: f[0].exigir_codigo ? 'sí: Kevin necesita el código de su app de los últimos 30 días' : 'no', cambiado: f[0].cambiado };
  },
  // Rescate (D-262): sin factores, sin sesiones abiertas y con una contraseña al azar que nadie ve. Esa cuenta vuelve a entrar
  // con un código por correo y hace el alta (contraseña nueva y QR). Mientras, su correo basta para entrar: hacerlo enseguida.
  async rescate(cual, correo, ...op) {
    const P = proyecto(cual);
    if (!correo || !/^[^@\s]+@[^@\s]+$/.test(correo)) throw new Fallo('falta el correo de la cuenta');
    if (cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real, solo con --si (y con el OK de Kevin)');
    if (!P.secreta) throw new Fallo('falta la clave secreta de ese proyecto en .env');
    const u = await usuarioPorCorreo(P, correo);
    if (!u) throw new Fallo('ese correo no tiene usuario en el proyecto');
    if (!/^[0-9a-f-]{36}$/.test(u.id)) throw new Fallo('id de usuario raro: paro');
    const adm = (r, o = {}) => pedir(`${P.url}/auth/v1/admin/${r}`, { method: o.method || 'GET', headers: { ...cab(P.secreta), 'Content-Type': 'application/json' }, body: o.body });
    const factores = ((await adm(`users/${u.id}`)).json || {}).factors || [];
    for (const f of factores) {
      const r = await adm(`users/${u.id}/factors/${f.id}`, { method: 'DELETE' });
      if (!r.ok) throw new Fallo(`no se pudo quitar un factor (${r.status}): ${r.text}`);
    }
    const r = await adm(`users/${u.id}`, { method: 'PUT', body: { password: randomBytes(32).toString('base64url') } });   // nunca se imprime
    if (!r.ok) throw new Fallo(`no se pudo cambiar la contraseña (${r.status}): ${r.text}`);
    await sqlDe(P, `delete from auth.sessions where user_id = '${u.id}';`);
    const [q] = await sqlDe(P, `select (select count(*) from auth.sessions where user_id = '${u.id}')::int as sesiones,
      (select count(*) from auth.mfa_factors where user_id = '${u.id}')::int as factores,
      exists (select 1 from public.duenos where user_id = '${u.id}') as dueno;`);
    return { proyecto: P.ref, cuenta: correo, dueno: q.dueno ? 'sí' : 'no', factores_quitados: factores.length, factores_quedan: q.factores,
      sesiones_abiertas: q.sesiones, contrasena: 'una al azar que nadie ve', siguiente: 'entrar con un código por correo y hacer el alta' };
  },
  // ---- mesa-100 · lote 4 (D-708): quitarle la web a una persona ----
  // Borra su acceso (sus filas de `miembros`: a un cliente o a todos) y cierra todas sus sesiones (sus pases dejan de renovarse;
  // sin la fila, el servidor ya no le enseña nada de ese cliente). La cuenta sigue (`alta` se la vuelve a dar). Nunca la dueña.
  async quitar(cual, correo, ...op) {
    const P = proyecto(cual);
    if (!correo || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Fallo('falta el correo de la cuenta');
    const cli = op.filter(x => x !== '--si');
    if (cli.length > 1 || (cli.length && !/^[a-z0-9][a-z0-9-]{0,39}$/.test(cli[0]))) throw new Fallo('di, como mucho, el id de un cliente y --si');
    if (cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real, solo con --si (y con el OK de Kevin)');
    if (!P.secreta) throw new Fallo('falta la clave secreta de ese proyecto en .env');
    const u = await usuarioPorCorreo(P, correo);
    if (!u) throw new Fallo('ese correo no tiene usuario en el proyecto');
    if (!/^[0-9a-f-]{36}$/.test(u.id)) throw new Fallo('id de usuario raro: paro');
    const de = `from public.miembros where user_id = '${u.id}'`;
    const [a] = await sqlDe(P, `select exists (select 1 from public.duenos where user_id = '${u.id}') as dueno,
      (select coalesce(json_agg(cliente_id order by cliente_id), '[]'::json) ${de}) as clientes`);
    if (a.dueno) throw new Fallo('esa cuenta es la dueña (Kevin): no se quita (si ha perdido el acceso, `rescate`)');
    const antes = Array.isArray(a.clientes) ? a.clientes : JSON.parse(a.clientes || '[]');
    if (cli.length && !antes.includes(cli[0])) throw new Fallo(`esa cuenta no entra en «${cli[0]}»: no se ha quitado nada`);
    await sqlDe(P, `delete ${de}${cli.length ? ` and cliente_id = '${cli[0]}'` : ''};`);
    await sqlDe(P, `delete from auth.sessions where user_id = '${u.id}';`);
    const [q] = await sqlDe(P, `select (select count(*) from auth.sessions where user_id = '${u.id}')::int as sesiones,
      (select coalesce(json_agg(cliente_id order by cliente_id), '[]'::json) ${de}) as quedan`);
    const quedan = Array.isArray(q.quedan) ? q.quedan : JSON.parse(q.quedan || '[]');
    return { proyecto: P.ref, cuenta: correo, quitada_de: cli.length ? cli : antes, sigue_en: quedan, sesiones_abiertas: q.sesiones,
      siguiente: quedan.length ? 'entra con un código por correo y ve solo los que le quedan' : 'si vuelve a entrar con un código, no ve nada' };
  },
  // Una cuenta de ensayo, para Kevin y no para un cliente (D-266, D-659): en la web ve cada cliente como él y prueba sin enviar
  // nada; el servidor le rechaza escribir. Una fila de `miembros` con `observa` por cliente; las de los clientes nuevos las pone el servidor.
  async observador(cual, correo, ...op) {
    const P = proyecto(cual);
    if (!correo || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Fallo('falta el correo de la cuenta');
    if (op.some(x => x !== 'quitar' && x !== '--si' && !x.startsWith('--nombre='))) throw new Fallo('di «quitar», «--nombre=…», «--si» o nada');
    if (cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real, solo con --si (y con el OK de Kevin)');
    if (!P.secreta) throw new Fallo('falta la clave secreta de ese proyecto en .env');
    const nombre = ((op.find(x => x.startsWith('--nombre=')) || '').slice(9) || 'Ensayo').trim();   // sin --nombre (D-659): la cuenta ensaya; antes, «Solo mirar»
    if (nombre.length < 1 || nombre.length > 60) throw new Fallo('el nombre, de 1 a 60 letras');
    const servicio = (ruta, o = {}) => rest(P, ruta, { ...o, apikey: P.secreta });
    const col = await servicio('miembros?select=observa&limit=1');
    if (!col.ok) throw new Fallo(`el servidor aún no tiene «observa» (${col.status}): aplica antes \`node tools/web.mjs esquema ${cual}\``);
    let u = await usuarioPorCorreo(P, correo);
    if (op.includes('quitar')) {
      if (!u) throw new Fallo('ese correo no tiene usuario en el proyecto');
      if (!/^[0-9a-f-]{36}$/.test(u.id)) throw new Fallo('id de usuario raro: paro');
      const r = await servicio(`miembros?user_id=eq.${u.id}&observa=is.true`, { method: 'DELETE', prefer: 'return=representation' });
      if (!r.ok) throw new Fallo(`no se pudo quitar (${r.status}): ${r.text}`);
      return { proyecto: P.ref, cuenta: correo, quitados: (r.json || []).length, siguiente: 'ya no mira ningún cliente; la cuenta sigue (bórrala en Supabase si no se usa)' };
    }
    let creada = false;
    if (!u) {
      const r = await pedir(`${P.url}/auth/v1/admin/users`, { method: 'POST', headers: { ...cab(P.secreta), 'Content-Type': 'application/json' }, body: { email: correo, email_confirm: true } });
      if (!r.ok) throw new Fallo(`no se pudo crear la cuenta (${r.status}): ${r.text}`);
      u = r.json; creada = true;
    }
    if (!/^[0-9a-f-]{36}$/.test(u.id)) throw new Fallo('id de usuario raro: paro');
    const d = await servicio(`duenos?user_id=eq.${u.id}&select=user_id`);
    if (!d.ok || (d.json || []).length) throw new Fallo(d.ok ? 'esa cuenta es la de Kevin (dueño): ya lo ve todo y aprueba en su Mesa' : `no se pudo mirar si es dueño (${d.status})`);
    const cl = await servicio('clientes?select=id&order=id');
    if (!cl.ok) throw new Fallo(`no se pudieron leer los clientes (${cl.status}): ${cl.text}`);
    const ya = await servicio(`miembros?user_id=eq.${u.id}&select=cliente_id,observa`);
    const decide = (ya.json || []).filter(m => !m.observa).map(m => m.cliente_id);
    const filas = (cl.json || []).map(c => ({ user_id: u.id, cliente_id: c.id, nombre, observa: true }));
    if (filas.length) {
      const r = await servicio('miembros?on_conflict=user_id,cliente_id', { method: 'POST', body: filas, prefer: 'resolution=ignore-duplicates' });
      if (!r.ok) throw new Fallo(`no se pudo dar de alta (${r.status}): ${r.text}`);
    }
    const mira = await servicio(`miembros?user_id=eq.${u.id}&observa=is.true&select=cliente_id`);
    return { proyecto: P.ref, cuenta: correo, creada: creada ? 'sí, sin contraseña' : 'ya existía', mira: (mira.json || []).length, de: (cl.json || []).length,
      ...(decide.length ? { aviso: `en ${decide.join(', ')} es un miembro que decide: ahí no solo mira` } : {}),
      entrada: 'en el portal, con un código por correo, como los clientes', nuevos: 'cada cliente nuevo le llega solo' };
  },
  // Alta de una cuenta de cliente que decide, con su correo de bienvenida (D-273). Antes de nada, cada cliente tiene que estar ya
  // en el portal (lo pone el primer «Enviar» de «Web del cliente» en la Mesa): si falta uno, no se crea nada ni se envía nada.
  async alta(cual, clientes, correo, ...op) {
    const P = proyecto(cual);
    const ids = String(clientes || '').split(',').map(x => x.trim()).filter(Boolean);
    if (!ids.length || ids.some(x => !/^[a-z0-9][a-z0-9-]{0,39}$/.test(x)) || new Set(ids).size !== ids.length)
      throw new Fallo('di el id de cada cliente de la Mesa, separados por comas y sin repetir (p. ej. cliente-a,cliente-b)');
    correo = String(correo || '').trim().toLowerCase();
    if (!CORREO_OK.test(correo)) throw new Fallo('falta el correo de la cuenta');
    const valor = k => { const x = op.find(o => o.startsWith(k + '=')); return x === undefined ? null : x.slice(k.length + 1).trim(); };
    if (op.some(x => !['--si', '--reenviar'].includes(x) && !/^--(nombre|prueba-a|buzon)=/.test(x))) throw new Fallo('di «--nombre=…», «--reenviar», «--prueba-a=<correo>», «--buzon=<carpeta>», «--si» o nada más');
    if (cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real, solo con --si (y con el OK de Kevin)');
    if (cual === 'real' && valor('--buzon') !== null) throw new Fallo('--buzon es solo para pruebas: en el real el correo se envía');
    if (!P.secreta) throw new Fallo('falta la clave secreta de ese proyecto en .env');
    const nombre = valor('--nombre') || '';
    if (nombre.length < 1 || nombre.length > 60 || /[\r\n<>]/.test(nombre)) throw new Fallo('--nombre=… (de 1 a 60 letras): sale en el saludo del correo y como autor de sus comentarios');
    const pruebaA = valor('--prueba-a');
    if (pruebaA !== null && !CORREO_OK.test(pruebaA)) throw new Fallo('--prueba-a=<correo>: a quién va la prueba');
    const servicio = (ruta, o = {}) => rest(P, ruta, { ...o, apikey: P.secreta });

    // 1. Que cada cliente exista ya en el portal.
    const cl = await servicio(`clientes?select=id,nombre,servicio&id=in.(${ids.join(',')})`);
    if (!cl.ok) throw new Fallo(`no se pudieron leer los clientes (${cl.status}): ${cl.text}`);
    const faltan = ids.filter(x => !(cl.json || []).some(c => c.id === x));
    if (faltan.length) throw new Fallo(`${faltan.join(', ')} aún no ${faltan.length > 1 ? 'están' : 'está'} en el portal: envía antes su tablero desde la Mesa con «Web del cliente». No se ha dado de alta nada ni se ha enviado ningún correo`);
    const m = bienvenida({ nombre, correo, clientes: ids.map(x => cl.json.find(c => c.id === x).nombre), sesiones: ids.every(x => cl.json.find(c => c.id === x).servicio === 'sesiones') });   // un esporádico: sus sesiones (D-378)
    const responderA = await correoDelDueno(P);

    // Una prueba: el correo tal cual, a otra dirección (Kevin), sin crear nada.
    if (pruebaA !== null) {
      const envio = await mandarCorreo(P, pruebaA, { ...m, asunto: '[Prueba] ' + m.asunto }, responderA, valor('--buzon'));
      return { proyecto: P.ref, prueba: envio, asunto: '[Prueba] ' + m.asunto, alta: 'ninguna: es una prueba' };
    }

    // 2. La cuenta (sin contraseña: entra con un código por correo) y que no sea la de Kevin.
    let u = await usuarioPorCorreo(P, correo), creada = false;
    if (!u) {
      const r = await pedir(`${P.url}/auth/v1/admin/users`, { method: 'POST', headers: { ...cab(P.secreta), 'Content-Type': 'application/json' }, body: { email: correo, email_confirm: true } });
      if (!r.ok) throw new Fallo(`no se pudo crear la cuenta (${r.status}): ${r.text}`);
      u = r.json; creada = true;
    }
    if (!/^[0-9a-f-]{36}$/.test(u.id)) throw new Fallo('id de usuario raro: paro');
    const d = await servicio(`duenos?user_id=eq.${u.id}&select=user_id`);
    if (!d.ok || (d.json || []).length) throw new Fallo(d.ok ? 'esa cuenta es la de Kevin (dueño): ya lo ve todo y aprueba en su Mesa' : `no se pudo mirar si es dueño (${d.status})`);

    // 3. Miembro que decide de cada cliente. Una fila que ya existe no se toca; una que solo mira (D-266) no se convierte.
    const ya = await servicio(`miembros?user_id=eq.${u.id}&cliente_id=in.(${ids.join(',')})&select=cliente_id,observa`);
    if (!ya.ok) throw new Fallo(`no se pudo leer si ya era miembro (${ya.status}): ${ya.text}`);
    const mira = (ya.json || []).filter(x => x.observa).map(x => x.cliente_id);
    if (mira.length) throw new Fallo(`en ${mira.join(', ')} esa cuenta solo mira (D-266): no se convierte en una que decide`);
    const nuevos = ids.filter(x => !(ya.json || []).some(y => y.cliente_id === x));
    if (nuevos.length) {
      const r = await servicio('miembros', { method: 'POST', body: nuevos.map(c => ({ user_id: u.id, cliente_id: c, nombre, observa: false })) });
      if (!r.ok) throw new Fallo(`no se pudo dar de alta (${r.status}): ${r.text}`);
    }
    const hay = await servicio(`miembros?user_id=eq.${u.id}&cliente_id=in.(${ids.join(',')})&observa=is.false&select=cliente_id`);
    if (!hay.ok || (hay.json || []).length !== ids.length) throw new Fallo(`el alta no quedó entera (${hay.status}): míralo antes de enviar nada`);

    // 4. La bienvenida, solo con el alta hecha y solo la primera vez (o con --reenviar).
    let correoBienvenida;
    if (nuevos.length || op.includes('--reenviar')) {
      try { correoBienvenida = await mandarCorreo(P, correo, m, responderA, valor('--buzon')); }
      catch (e) { correoBienvenida = `NO enviada (${tapar(e.message)}): repite la orden con --reenviar`; }
    } else correoBienvenida = 'no: ya era miembro de todos (--reenviar para mandarla otra vez)';
    return { proyecto: P.ref, cuenta: correo, creada: creada ? 'sí, sin contraseña' : 'ya existía', nombre, clientes: ids,
      nuevos: nuevos.length ? nuevos : 'ninguno', bienvenida: correoBienvenida, asunto: m.asunto, responder_a: responderA || 'el buzón que envía' };
  },
  async funciones(cual) {
    const P = proyecto(cual);
    await desplegar(P, 'firmar', true);
    return { proyecto: P.ref, funcion: 'firmar desplegada' };
  },
  // Zernio desde el servidor (lote 6). Los secretos van antes que la función, para que la desplegada ya los lea. La clave no se
  // imprime nunca: ni aquí ni en un error (tapar() la conoce, y la inventada se quita a mano de lo que conteste la API).
  async zernio(cual, ...op) {
    const P = proyecto(cual);
    if (op.some(x => x !== '--si' && x !== '--v1')) throw new Fallo('di «--si», «--v1» o nada');
    if (cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real solo con --si (y con el OK de Kevin)');
    const version = op.includes('--v1') ? '1' : '2';   // D-717: la v2; con --v1, la reserva
    let k, base;
    if (cual === 'real') {
      if (P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: la clave de Zernio no va ahí');
      k = clave('ZERNIO_API_KEY');
      if (!k) throw new Fallo('falta ZERNIO_API_KEY en .env');
      if (CLAVE_FALSA.test(k)) throw new Fallo('ZERNIO_API_KEY es una clave inventada de pruebas: no va al real');
      base = ZERNIO_REAL;
    } else {
      if (P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no se despliega ahí el Zernio simulado');
      // Nunca la clave real: una inventada.
      const dada = clave('ZERNIO_PRUEBAS_CLAVE');
      if (dada && !CLAVE_FALSA.test(dada)) throw new Fallo('ZERNIO_PRUEBAS_CLAVE tiene que ser inventada: «falsa-» y al menos 16 letras o cifras');
      k = dada || 'falsa-' + randomBytes(16).toString('hex');
      base = `${P.url}/functions/v1/zernio-falso`;
    }
    const base2 = cual === 'real' ? ZERNIO_REAL_V2 : `${base}/v2`;   // en pruebas, la v2 del simulado (lo que empieza por /v2/)
    const sin = t => tapar(t).split(k).join('[clave]');
    // ZERNIO_CORS_LOCAL: una copia en 127.0.0.1 / localhost puede llamarla solo en pruebas.
    const s = await gestion(`projects/${P.ref}/secrets`, { method: 'POST', body: [{ name: 'ZERNIO_API_KEY', value: k }, { name: 'ZERNIO_BASE', value: base },
      { name: 'ZERNIO_BASE_V2', value: base2 }, { name: 'ZERNIO_VERSION', value: version },
      { name: 'ZERNIO_CORS_LOCAL', value: cual === 'pruebas' ? '1' : '0' }] });
    if (!s.ok) throw new Fallo(sin(`los secretos no entraron (${s.status}): ${s.text}`));
    if (cual === 'pruebas') {   // el simulado, solo aquí: lo llama la función por su secreto; antes, su tabla de lo subido (lote 7, D-487)
      await sqlDe(P, readFileSync(join(AQUI, '..', 'servidor', 'zernio-pruebas.sql'), 'utf8'));
      await desplegar(P, 'zernio-falso', false);
    }
    await desplegar(P, 'zernio', true);
    // Comprobación con la clave pública y sin sesión: la pasarela la deja pasar (la clave pública vale como JWT anónimo) y la
    // función contesta `sesion`. Recién desplegada puede tardar unos segundos en contestar.
    let r = null;
    for (let i = 0; i < 15; i++) {
      if (i) await new Promise(f => setTimeout(f, 2000));
      r = await pedir(`${P.url}/functions/v1/zernio`, { method: 'POST', headers: { ...cab(P.publica || ''), 'Content-Type': 'application/json' }, body: { orden: 'posts' } });
      if (r.status === 401 || (r.json && r.json.ok === false && r.json.error && r.json.error.codigo === 'sesion')) break;
    }
    const rechazada = r && (r.status === 401 || (r.json && r.json.error && r.json.error.codigo === 'sesion'));
    return { proyecto: P.ref, funcion: 'zernio desplegada', ...(cual === 'pruebas' ? { simulado: 'zernio-falso desplegada' } : {}),
      secretos: { ZERNIO_API_KEY: cual === 'real' ? 'la de .env (no se enseña)' : 'inventada (no se enseña)', ZERNIO_BASE: base, ZERNIO_BASE_V2: base2, ZERNIO_VERSION: version },
      sin_sesion: rechazada ? 'rechazada' : `contestó ${r && r.status}: mírala` };
  },
  // Los avisos del iPhone (lote 5): la función `avisos`, sus secretos y la clave pública en el servidor. Los secretos van antes que la
  // función, para que la desplegada ya los lea. Ninguno se imprime (tapar() los conoce).
  async avisos(cual, ...op) {
    const P = proyecto(cual);
    const valor = k => { const x = op.find(o => o.startsWith(k + '=')); return x === undefined ? null : x.slice(k.length + 1).trim(); };
    if (op.some(x => x !== '--si' && !x.startsWith('--base='))) throw new Fallo('di «--base=<url>», «--si» o nada');
    if (cual === 'real') {
      if (P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
      if (valor('--base') !== null) throw new Fallo('en el real, los avisos llevan a la Mesa de siempre: sin --base');
    } else if (P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no se despliega ahí el servicio simulado');
    const base = cual === 'real' ? AVISOS_BASE_REAL : (valor('--base') || AVISOS_BASE_PRUEBAS);
    if (!/^(https:\/\/[A-Za-z0-9.-]+(:\d+)?\/[^\s#?"'<>]*|http:\/\/(127\.0\.0\.1|localhost):\d+\/[^\s#?"'<>]*)$/.test(base))
      throw new Fallo('--base: la dirección de movil.html, https (o http en 127.0.0.1 / localhost), sin # ni ?');
    const k0 = clavesAvisos(cual, false);   // una pareja VAPID a medias en .env se ve aquí, antes de pedir nada
    if (cual === 'real' && !op.includes('--si')) {
      const k = k0;
      return { proyecto: P.ref, haria: [
        'comprobar que el real tiene mesa.sql con el esquema 7 y no tiene mesa.avisos_pruebas',
        k.faltan.length ? `crear y guardar en .env ${k.faltan.join(', ')} (una sola vez)` : 'usar las claves de .env (ya están todas)',
        `poner los secretos AVISOS_VAPID_PUBLICA, AVISOS_VAPID_PRIVADA, AVISOS_ZERNIO_SECRETO, AVISOS_TIC, AVISOS_BASE (${base}) y AVISOS_PRUEBAS=0`,
        'poner la clave pública en mesa.avisos_config', 'desplegar servidor/funciones/avisos.ts sin JWT (el servicio simulado, nunca)',
        'comprobar que …/avisos/tic sin la llave contesta 401'], siguiente: 'repite con --si (con el OK de Kevin)' };
    }
    const [e] = await sqlDe(P, `select to_regclass('mesa.avisos_config') is not null as hay, to_regclass('mesa.avisos_pruebas') is not null as pruebas`);
    if (!e || !e.hay) throw new Fallo(`antes, node tools/web.mjs mesa ${cual}${cual === 'real' ? ' --si' : ''}: hace falta mesa.sql con el esquema 7`);
    if (cual === 'real' && e.pruebas) throw new Fallo('el real tiene mesa.avisos_pruebas (es solo de pruebas: abre endpoints que no son de Apple): no sigo');
    const k = clavesAvisos(cual, true);
    const s = await gestion(`projects/${P.ref}/secrets`, { method: 'POST', body: [
      { name: 'AVISOS_VAPID_PUBLICA', value: k.publica }, { name: 'AVISOS_VAPID_PRIVADA', value: k.privada },
      { name: 'AVISOS_ZERNIO_SECRETO', value: k.zernio }, { name: 'AVISOS_TIC', value: k.tic }, { name: 'AVISOS_BASE', value: base },
      { name: 'AVISOS_PRUEBAS', value: cual === 'pruebas' ? '1' : '0' }] });
    if (!s.ok) throw new Fallo(`los secretos no entraron (${s.status}): ${s.text}`);
    if (cual === 'pruebas') {
      const q = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: readFileSync(join(AQUI, '..', 'servidor', 'avisos-pruebas.sql'), 'utf8') } });
      if (!q.ok) throw new Fallo(`avisos-pruebas.sql no entró (${q.status}): ${q.text}`);
      const prefijo = `${P.url}/functions/v1/push-falso/`;
      if (!/^https:\/\/[a-z0-9]{10,40}\.supabase\.co\/functions\/v1\/push-falso\/$/.test(prefijo)) throw new Fallo('la dirección del proyecto es rara: paro');
      await sqlDe(P, `insert into mesa.avisos_pruebas (id, prefijo) values (true, '${prefijo}') on conflict (id) do update set prefijo = excluded.prefijo returning id`);
    }
    const [c] = await sqlDe(P, `with a as (select vapid_publica from mesa.avisos_config where id)
      update mesa.avisos_config set vapid_publica = '${k.publica}', puesta = now() where id returning (select vapid_publica from a) as antes`);
    if (cual === 'pruebas') await desplegar(P, 'push-falso', false);   // el simulado, solo aquí
    await desplegar(P, 'avisos', false);
    // Sin la llave, la función contesta 401 (`llave`). Recién desplegada puede tardar unos segundos.
    let r = null;
    for (let i = 0; i < 15; i++) {
      if (i) await new Promise(f => setTimeout(f, 2000));
      r = await pedir(`${P.url}/functions/v1/avisos/tic`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: {} });
      if (r.status === 401 && r.json && r.json.error && r.json.error.codigo === 'llave') break;
    }
    return { proyecto: P.ref, funcion: 'avisos desplegada (sin JWT)', ...(cual === 'pruebas' ? { simulado: 'push-falso desplegada', pruebas: 'avisos-pruebas.sql aplicado' } : {}),
      secretos: { AVISOS_VAPID_PUBLICA: 'sí', AVISOS_VAPID_PRIVADA: 'sí (no se enseña)', AVISOS_ZERNIO_SECRETO: 'sí (no se enseña)', AVISOS_TIC: 'sí (no se enseña)',
        AVISOS_BASE: base, AVISOS_PRUEBAS: cual === 'pruebas' ? '1' : '0' },
      env: k.nuevas.length ? `nuevas en .env: ${k.nuevas.join(', ')}` : 'las de .env, sin cambios',
      clave_publica: c && c.antes && c.antes !== k.publica ? 'CAMBIÓ: cada aparato tiene que poner los avisos otra vez' : 'puesta',
      sin_llave: r && r.status === 401 ? 'rechazada (401)' : `contestó ${r && r.status}: mírala` };
  },
  // La pasada de cada minuto (servidor/avisos-tarea.sql). La llave (AVISOS_TIC de .env) solo va en el SQL que se manda, a Vault.
  async 'avisos-tarea'(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'si' || x === 'no');
    if (!que || op.some(x => x !== que && x !== '--si')) throw new Fallo('di «si» o «no»');
    if (cual === 'real' && P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
    if (cual === 'pruebas' && P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no sigo');
    const url = `${P.url}/functions/v1/avisos/tic`, llave = clave(preAvisos(cual) + 'TIC');
    if (que === 'si' && !LLAVE.test(llave)) throw new Fallo(`falta ${preAvisos(cual)}TIC en .env: antes, node tools/web.mjs avisos ${cual}`);
    if (cual === 'real' && !op.includes('--si')) {
      return { proyecto: P.ref, haria: que === 'si'
        ? ['encender pg_cron y pg_net si no lo están', `guardar en Vault mesa_avisos_url (${url}) y mesa_avisos_tic (${preAvisos(cual)}TIC)`, 'programar la tarea mesa-avisos cada minuto']
        : ['quitar la tarea mesa-avisos y sus dos secretos de Vault', 'apagar pg_cron y pg_net solo si los encendió «si» y nada más los usa'],
        siguiente: 'repite con --si (con el OK de Kevin)' };
    }
    let sql = readFileSync(join(AQUI, '..', 'servidor', 'avisos-tarea.sql'), 'utf8');
    for (const [marca, v] of [['__AVISOS_ACCION__', que], ['__AVISOS_URL__', que === 'si' ? url : ''], ['__AVISOS_LLAVE__', que === 'si' ? llave : '']]) {
      if (sql.split(`'${marca}'`).length !== 2) throw new Fallo(`servidor/avisos-tarea.sql: la marca ${marca}, una vez`);
      if (!/^[A-Za-z0-9_:/.-]*$/.test(v)) throw new Fallo('un valor raro para la tarea: paro');
      sql = sql.split(`'${marca}'`).join(`'${v}'`);
    }
    const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: sql } });
    if (!r.ok) throw new Fallo(`la tarea no entró (${r.status}): ${r.text}`);
    // Cómo quedó: solo nombres (nunca un valor de Vault).
    const [x] = await sqlDe(P, `select exists (select 1 from pg_extension where extname = 'pg_cron') as cron, exists (select 1 from pg_extension where extname = 'pg_net') as net,
      (select count(*) from vault.secrets where name in ('mesa_avisos_url', 'mesa_avisos_tic'))::int as en_vault`);   // un nombre con «secret» saldría tapado
    const t = x.cron ? (await sqlDe(P, `select jobname, schedule, active from cron.job where jobname = 'mesa-avisos'`))[0] : null;
    const g = x.cron ? (await sqlDe(P, `select 1 from cron.job where jobname = 'mesa-guardia'`)).length > 0 : false;
    return { proyecto: P.ref, tarea: t ? `${t.jobname} («${t.schedule}», ${t.active ? 'activa' : 'parada'})` : 'ninguna',
      extensiones: { pg_cron: x.cron ? 'encendida' : 'apagada', pg_net: x.net ? 'encendida' : 'apagada' }, vault: `${x.en_vault} de 2 secretos de la tarea`,
      ...(que === 'no' && g ? { ojo: 'la guardia sigue puesta (mesa-guardia): sin esta tarea sus avisos no llegan al iPhone ni sale «3 h sin mirar»; el correo y «Avisos» siguen' } : {}) };
  },
  // El aviso automático de Zernio a la función (§4). Se quitan los de antes con el mismo nombre y, con «si», se da de alta uno nuevo
  // (Zernio no enseña el secreto de uno ya puesto: así siempre lleva el de .env).
  async 'avisos-zernio'(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'si' || x === 'no');
    if (!que || op.some(x => x !== que && x !== '--si')) throw new Fallo('di «si» o «no»');
    const pre = preAvisos(cual), secreto = clave(pre + 'ZERNIO_SECRETO'), url = `${P.url}/functions/v1/avisos/zernio`;
    const EVENTOS = ['post.failed', 'post.partial', 'post.published'];   // D-648: también lo publicado («Publicado · <nombre>»)
    if (que === 'si' && !LLAVE.test(secreto)) throw new Fallo(`falta ${pre}ZERNIO_SECRETO en .env: antes, node tools/web.mjs avisos ${cual}`);
    let k, base;
    if (cual === 'real') {
      if (P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
      if (!op.includes('--si')) {
        return { proyecto: P.ref, haria: [`en Zernio (${ZERNIO_REAL}), quitar los avisos automáticos llamados «${AVISOS_WEBHOOK}»`,
          ...(que === 'si' ? [`dar de alta «${AVISOS_WEBHOOK}»: ${url}, ${EVENTOS.join(' y ')}, firmado con ${pre}ZERNIO_SECRETO`, 'pedir a Zernio su aviso de prueba (POST /webhooks/test)'] : [])],
          siguiente: 'repite con --si (con el OK de Kevin)' };
      }
      k = clave('ZERNIO_API_KEY');
      if (!k) throw new Fallo('falta ZERNIO_API_KEY en .env');
      if (CLAVE_FALSA.test(k)) throw new Fallo('ZERNIO_API_KEY es una clave inventada de pruebas: no va al real');
      base = ZERNIO_REAL;
    } else {
      if (P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no sigo');
      k = clave('ZERNIO_PRUEBAS_CLAVE');
      if (!CLAVE_FALSA.test(k)) throw new Fallo('en pruebas, la clave inventada ZERNIO_PRUEBAS_CLAVE («falsa-…», con la que se desplegó `zernio pruebas`): nunca Zernio de verdad');
      base = `${P.url}/functions/v1/zernio-falso`;
    }
    const sin = t => tapar(t).split(k).join('[clave]');
    const z = (method, ruta, body) => pedir(base + ruta, { method, headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' }, body });
    const l = await z('GET', '/webhooks/settings');
    if (!l.ok) throw new Fallo(sin(`Zernio no dio sus avisos automáticos (${l.status}): ${l.text}`));
    const lista = Array.isArray(l.json) ? l.json : (l.json && (l.json.webhooks || l.json.data)) || [];
    const mios = lista.filter(w => w && w.name === AVISOS_WEBHOOK);
    let prueba = '';
    for (const w of mios) {
      const id = String(w._id || w.id || '');
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new Fallo('un aviso automático con un id raro: paro');
      const d = await z('DELETE', `/webhooks/settings?webhookId=${encodeURIComponent(id)}`);   // its documentation (30/11/2026): `webhookId` in the query
      if (!d.ok) throw new Fallo(sin(`no se pudo quitar el de antes (${d.status}): ${d.text}`));
    }
    if (que === 'si') {
      const a = await z('POST', '/webhooks/settings', { name: AVISOS_WEBHOOK, url, events: EVENTOS, secret: secreto });
      if (!a.ok) throw new Fallo(sin(`Zernio no lo dio de alta (${a.status}): ${a.text}`));
      // in the real one, Zernio's own test event: it reaches the function only if the signature is right (2xx), else «falló»
      if (cual === 'real') { const wid = a.json && a.json.webhook && a.json.webhook._id; const t = wid ? await z('POST', '/webhooks/test', { webhookId: String(wid) }) : null; prueba = !t ? 'sin id del aviso: no se probó' : t.ok ? 'Zernio aceptó mandar su prueba: si llegó con la firma buena se ve en su registro de entregas (la función guarda post.failed, post.partial y post.published)' : `falló (${t.status}): mira la firma y la función`; }   // t.ok is Zernio taking the request, not the function's 2xx (segunda ronda, B1)
    }
    return { proyecto: P.ref, zernio: cual === 'real' ? ZERNIO_REAL : 'el simulado (zernio-falso)', quitados: mios.length, ...(prueba ? { prueba } : {}),
      alta: que === 'si' ? { nombre: AVISOS_WEBHOOK, url, eventos: EVENTOS, firma: `${pre}ZERNIO_SECRETO (no se enseña)` } : 'ninguna' };
  },
  // La guardia de LaLiga (lote 6 de «Mesa 6.0», D-481): la función `guardia`, sus secretos y, en pruebas, su marca. Los secretos
  // van antes que la función, para que la desplegada ya los lea. Ninguno se imprime (tapar() los conoce).
  //   guardia <p> [--si]          desplegar (en el real, sin --si solo dice lo que haría)
  //   guardia <p> ver             cómo está (solo lee; nunca una IP ni un correo)
  //   guardia <p> probar [--si]   un correo de prueba en la cola y una pasada ya (en el real, solo con --si)
  async guardia(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'ver' || x === 'probar' || x === 'quitar') || 'poner';
    if (op.some(x => x !== que && x !== '--si')) throw new Fallo('di «ver», «probar», «quitar», «--si» o nada');
    if (cual === 'real' && P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
    if (cual === 'pruebas' && P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no sigo');
    const pre = preGuardia(cual), url = `${P.url}/functions/v1/guardia/pasada`;
    if (que === 'ver') return { proyecto: P.ref, ...(await guardiaVer(P)) };
    if (que === 'quitar') {
      // la vuelta atrás de la función (las tablas del esquema 8 se quedan: vacías no estorban). Antes, la tarea.
      const [c] = await sqlDe(P, `select exists (select 1 from pg_extension where extname = 'pg_cron') as cron`);
      if (c && c.cron && (await sqlDe(P, `select 1 from cron.job where jobname = 'mesa-guardia'`)).length)
        throw new Fallo(`la tarea mesa-guardia sigue puesta: antes, node tools/web.mjs guardia-tarea ${cual} no${cual === 'real' ? ' --si' : ''}`);
      const nombres = ['GUARDIA_LLAVE', 'GUARDIA_NOMBRES', 'GUARDIA_PRUEBAS', 'GUARDIA_SMTP_USUARIO', 'GUARDIA_SMTP_CLAVE'];
      if (cual === 'real' && !op.includes('--si'))
        return { proyecto: P.ref, haria: ['borrar la función guardia', `quitar sus secretos ${nombres.join(', ')}`, `la llave de .env (${pre}LLAVE) se queda, por si vuelve`],
          siguiente: 'repite con --si (con el OK de Kevin)' };
      const f = await gestion(`projects/${P.ref}/functions/guardia`, { method: 'DELETE' });
      if (!f.ok && f.status !== 404) throw new Fallo(`la función no se borró (${f.status}): ${f.text}`);
      const l = await gestion(`projects/${P.ref}/secrets`);
      const hay = (Array.isArray(l.json) ? l.json : []).map(x => x && x.name).filter(n => nombres.includes(n));
      if (hay.length) { const d = await gestion(`projects/${P.ref}/secrets`, { method: 'DELETE', body: hay }); if (!d.ok) throw new Fallo(`los secretos no se quitaron (${d.status})`); }
      return { proyecto: P.ref, funcion: f.status === 404 ? 'no estaba' : 'borrada', secretos: hay.length ? `quitados: ${hay.join(', ')}` : 'ninguno' };
    }
    if (que === 'probar') {
      const llave = clave(pre + 'LLAVE');
      if (!LLAVE.test(llave)) throw new Fallo(`falta ${pre}LLAVE en .env: antes, node tools/web.mjs guardia ${cual}`);
      if (cual === 'real' && !op.includes('--si'))
        return { proyecto: P.ref, haria: ['poner en la cola un correo «Prueba de la guardia» para el correo de tu cuenta', `pedir una pasada a ${url} con ${pre}LLAVE`],
          siguiente: 'repite con --si (con el OK de Kevin)' };
      const k = 'prueba|' + new Date().toISOString();
      await sqlDe(P, `insert into mesa.guardia_correos (k, asunto, texto) values ('${k}', 'Prueba de la guardia',
        'Si te llega este correo, la guardia de la Mesa puede escribirte cuando LaLiga bloquee algo tuyo o algo vaya a caducar.' || chr(10) || chr(10) || '— La guardia de la Mesa, que mira cada 30 minutos.')
        on conflict (k) do nothing returning k`);
      const r = await pedir(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-guardia-llave': llave }, body: {} });
      const [c] = await sqlDe(P, `select enviado is not null as enviado, intentos, error as paso from mesa.guardia_correos where k = '${k}'`);
      return { proyecto: P.ref, pasada: r.ok ? r.json : `contestó ${r.status}: ${r.text}`,
        correo: !c ? 'no está' : c.enviado ? (c.paso === 'pruebas' ? 'pruebas: no se envía' : 'enviado') : `sin enviar (${c.intentos} intentos${c.paso ? ', en «' + c.paso + '»' : ''})` };
    }
    const nombres = cual === 'real'
      ? { portal: GUARDIA_HOSTS.portal, mesa: GUARDIA_HOSTS.mesa, nube: `${P.ref}.supabase.co`, r2: guardiaPrivado().r2, zernio: GUARDIA_HOSTS.zernio }
      : Object.fromEntries(GUARDIA_SERVICIOS.map(s => [s, `${s}.guardia-pruebas.test`]));
    for (const [s, h] of Object.entries(nombres)) if (!HOST.test(h || '')) throw new Fallo(`el host de «${s}» no tiene forma${s === 'r2' ? ` (r2, en ${GUARDIA_PRIVADO_NOMBRE})` : ''}`);
    if (cual === 'real' && !/\.r2\.cloudflarestorage\.com$/.test(nombres.r2)) throw new Fallo(`r2 (${GUARDIA_PRIVADO_NOMBRE}): el almacén de Zernio acaba en .r2.cloudflarestorage.com`);
    const smtpU = clave('SMTP_USUARIO'), smtpK = clave('SMTP_CLAVE');
    if (cual === 'real' && (!CORREO_OK.test(smtpU) || !smtpK)) throw new Fallo('faltan SMTP_USUARIO y SMTP_CLAVE en .env (el buzón de los códigos)');
    if (cual === 'real' && !op.includes('--si')) {
      return { proyecto: P.ref, haria: [
        'comprobar que el real tiene mesa.sql con el esquema 8 y no tiene mesa.guardia_pruebas',
        clave(pre + 'LLAVE') ? `usar ${pre}LLAVE de .env` : `crear y guardar en .env ${pre}LLAVE (una sola vez)`,
        `poner los secretos GUARDIA_LLAVE, GUARDIA_NOMBRES (${Object.keys(nombres).join(', ')}), GUARDIA_SMTP_USUARIO y GUARDIA_SMTP_CLAVE (los de SMTP_* de .env) y GUARDIA_PRUEBAS=0`,
        'desplegar servidor/funciones/guardia.ts sin JWT', 'comprobar que …/guardia/pasada sin la llave contesta 401'],
        siguiente: 'repite con --si (con el OK de Kevin); después, guardia-tarea real si --si' };
    }
    const [e] = await sqlDe(P, `select to_regclass('mesa.guardia_config') is not null as hay, to_regclass('mesa.guardia_pruebas') is not null as pruebas`);
    if (!e || !e.hay) throw new Fallo(`antes, node tools/web.mjs mesa ${cual}${cual === 'real' ? ' --si' : ''}: hace falta mesa.sql con el esquema 8`);
    if (cual === 'real' && e.pruebas) throw new Fallo('el real tiene mesa.guardia_pruebas (es solo de pruebas: deja fijar la hora de una pasada): no sigo');
    let llave = clave(pre + 'LLAVE'), nueva = false;
    if (!llave) { llave = randomBytes(32).toString('base64url'); guardarEnv({ [pre + 'LLAVE']: llave }); nueva = true; }
    if (!LLAVE.test(llave)) throw new Fallo(`${pre}LLAVE: de 32 a 128 letras, cifras, - o _`);
    const secretos = [{ name: 'GUARDIA_LLAVE', value: llave }, { name: 'GUARDIA_NOMBRES', value: JSON.stringify(nombres) },
      { name: 'GUARDIA_PRUEBAS', value: cual === 'pruebas' ? '1' : '0' },
      ...(cual === 'real' ? [{ name: 'GUARDIA_SMTP_USUARIO', value: smtpU }, { name: 'GUARDIA_SMTP_CLAVE', value: smtpK }] : [])];
    const s = await gestion(`projects/${P.ref}/secrets`, { method: 'POST', body: secretos });
    if (!s.ok) throw new Fallo(`los secretos no entraron (${s.status}): ${s.text}`);
    if (cual === 'pruebas') {
      // en pruebas nunca el buzón de verdad: si alguna vez se puso, se quita
      const l = await gestion(`projects/${P.ref}/secrets`);
      const hay = (Array.isArray(l.json) ? l.json : []).map(x => x && x.name).filter(n => n === 'GUARDIA_SMTP_USUARIO' || n === 'GUARDIA_SMTP_CLAVE');
      if (hay.length) { const d = await gestion(`projects/${P.ref}/secrets`, { method: 'DELETE', body: hay }); if (!d.ok) throw new Fallo(`no se pudo quitar ${hay.join(', ')} de pruebas (${d.status})`); }
      const q = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: readFileSync(join(AQUI, '..', 'servidor', 'guardia-pruebas.sql'), 'utf8') } });
      if (!q.ok) throw new Fallo(`guardia-pruebas.sql no entró (${q.status}): ${q.text}`);
    }
    await desplegar(P, 'guardia', false);
    let r = null;
    for (let i = 0; i < 15; i++) {
      if (i) await new Promise(f => setTimeout(f, 2000));
      r = await pedir(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: {} });
      if (r.status === 401 && r.json && r.json.error && r.json.error.codigo === 'llave') break;
    }
    return { proyecto: P.ref, funcion: 'guardia desplegada (sin JWT)', ...(cual === 'pruebas' ? { pruebas: 'guardia-pruebas.sql aplicado; sin buzón (nunca envía)' } : {}),
      secretos: { GUARDIA_LLAVE: 'sí (no se enseña)', GUARDIA_NOMBRES: Object.keys(nombres).join(', '), GUARDIA_PRUEBAS: cual === 'pruebas' ? '1' : '0',
        ...(cual === 'real' ? { GUARDIA_SMTP_USUARIO: 'el de SMTP_USUARIO', GUARDIA_SMTP_CLAVE: 'sí (no se enseña)' } : {}) },
      env: nueva ? `nueva en .env: ${pre}LLAVE` : 'la de .env, sin cambios',
      sin_llave: r && r.status === 401 ? 'rechazada (401)' : `contestó ${r && r.status}: mírala` };
  },
  // La pasada de cada 30 min de la guardia (servidor/guardia-tarea.sql). La llave solo va en el SQL que se manda, a Vault.
  async 'guardia-tarea'(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'si' || x === 'no');
    if (!que || op.some(x => x !== que && x !== '--si')) throw new Fallo('di «si» o «no»');
    if (cual === 'real' && P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
    if (cual === 'pruebas' && P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no sigo');
    const url = `${P.url}/functions/v1/guardia/pasada`, llave = clave(preGuardia(cual) + 'LLAVE');
    if (que === 'si' && !LLAVE.test(llave)) throw new Fallo(`falta ${preGuardia(cual)}LLAVE en .env: antes, node tools/web.mjs guardia ${cual}`);
    if (cual === 'real' && !op.includes('--si')) {
      return { proyecto: P.ref, haria: que === 'si'
        ? [`guardar en Vault mesa_guardia_url (${url}) y mesa_guardia_llave (${preGuardia(cual)}LLAVE)`, 'programar la tarea mesa-guardia cada 30 min (pg_cron y pg_net, ya encendidos por los avisos)']
        : ['quitar la tarea mesa-guardia y sus dos secretos de Vault (las extensiones se quedan)'],
        siguiente: 'repite con --si (con el OK de Kevin)' };
    }
    let sql = readFileSync(join(AQUI, '..', 'servidor', 'guardia-tarea.sql'), 'utf8');
    for (const [marca, v] of [['__GUARDIA_ACCION__', que], ['__GUARDIA_URL__', que === 'si' ? url : ''], ['__GUARDIA_LLAVE__', que === 'si' ? llave : '']]) {
      if (sql.split(`'${marca}'`).length !== 2) throw new Fallo(`servidor/guardia-tarea.sql: la marca ${marca}, una vez`);
      if (!/^[A-Za-z0-9_:/.-]*$/.test(v)) throw new Fallo('un valor raro para la tarea: paro');
      sql = sql.split(`'${marca}'`).join(`'${v}'`);
    }
    const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: sql } });
    if (!r.ok) throw new Fallo(`la tarea no entró (${r.status}): ${r.text}`);
    const [x] = await sqlDe(P, `select exists (select 1 from pg_extension where extname = 'pg_cron') as cron,
      (select count(*) from vault.secrets where name in ('mesa_guardia_url', 'mesa_guardia_llave'))::int as en_vault,
      (select encendida from mesa.guardia_config where id) as encendida`);   // un nombre con «secret» o «key» saldría tapado
    const t = x.cron ? (await sqlDe(P, `select jobname, schedule, active from cron.job where jobname = 'mesa-guardia'`))[0] : null;
    return { proyecto: P.ref, tarea: t ? `${t.jobname} («${t.schedule}», ${t.active ? 'activa' : 'parada'})` : 'ninguna',
      vault: `${x.en_vault} de 2 secretos de la tarea`, encendida: x.encendida ? 'sí' : 'no' };
  },
  // Los vídeos de los reels (lote 7 de «Mesa 7.0», D-595 a D-597). El esquema del portal lleva el almacén, el registro, la columna y
  // sus permisos (los permisos por columna de `publicaciones` se rehacen en cada `esquema`: no pueden ir en otro archivo). La llave
  // de la función solo va en sus secretos y, con `videos-tarea`, en Vault; nunca se imprime.
  async videos(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'ver' || x === 'probar' || x === 'quitar') || 'poner';
    if (op.some(x => x !== que && x !== '--si')) throw new Fallo('di «ver», «probar», «quitar», «--si» o nada');
    if (cual === 'real' && P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
    if (cual === 'pruebas' && P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no sigo');
    const pre = preVideos(cual), url = `${P.url}/functions/v1/videos/pasada`, mb = n => Math.round(n / 1048576) + ' MB';
    const leerTope = async () => {
      const g = await gestion(`projects/${P.ref}/config/storage`);
      const t = g.ok && g.json && +g.json.fileSizeLimit;
      if (!t) throw new Fallo(`no se pudo leer el tope global de archivos del proyecto (${g.status})`);
      return t;
    };
    if (que === 'ver') return { proyecto: P.ref, ...(await videosVer(P, leerTope)) };
    if (que === 'quitar') {
      // la vuelta atrás de la función (el almacén, el registro y la columna se quedan: los quita solo quien los borre a mano). Antes, la tarea.
      const nombres = ['VIDEOS_LLAVE', 'VIDEOS_PRUEBAS'];
      if (cual === 'real' && !op.includes('--si'))
        return { proyecto: P.ref, haria: ['comprobar que la tarea mesa-videos ya no está (si está, no sigo)', 'borrar la función videos', `quitar sus secretos ${nombres.join(', ')}`,
          `la llave de .env (${pre}LLAVE) se queda, por si vuelve`, 'el almacén videos, el registro y la columna publicaciones.video se quedan (sin la función, nada se borra solo)'],
          siguiente: 'repite con --si (con el OK de Kevin)' };
      const [c] = await sqlDe(P, `select exists (select 1 from pg_extension where extname = 'pg_cron') as cron`);
      if (c && c.cron && (await sqlDe(P, `select 1 from cron.job where jobname = 'mesa-videos'`)).length)
        throw new Fallo(`la tarea mesa-videos sigue puesta: antes, node tools/web.mjs videos-tarea ${cual} no${cual === 'real' ? ' --si' : ''}`);
      const f = await gestion(`projects/${P.ref}/functions/videos`, { method: 'DELETE' });
      if (!f.ok && f.status !== 404) throw new Fallo(`la función no se borró (${f.status}): ${f.text}`);
      const l = await gestion(`projects/${P.ref}/secrets`);
      const hay = (Array.isArray(l.json) ? l.json : []).map(x => x && x.name).filter(n => nombres.includes(n));
      if (hay.length) { const d = await gestion(`projects/${P.ref}/secrets`, { method: 'DELETE', body: hay }); if (!d.ok) throw new Fallo(`los secretos no se quitaron (${d.status})`); }
      return { proyecto: P.ref, funcion: f.status === 404 ? 'no estaba' : 'borrada', secretos: hay.length ? `quitados: ${hay.join(', ')}` : 'ninguno' };
    }
    if (que === 'probar') {
      const llave = clave(pre + 'LLAVE');
      if (cual === 'real' && !op.includes('--si'))
        return { proyecto: P.ref, haria: [`pedir una pasada ya a ${url} con ${pre}LLAVE: borra lo que toque hoy (la regla de cada día)`,
          ...(LLAVE.test(llave) ? [] : [`(falta ${pre}LLAVE en .env: antes, node tools/web.mjs videos ${cual} --si)`])], siguiente: 'repite con --si (con el OK de Kevin)' };
      if (!LLAVE.test(llave)) throw new Fallo(`falta ${pre}LLAVE en .env: antes, node tools/web.mjs videos ${cual}`);
      const r = await pedir(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-videos-llave': llave }, body: { ya: true } });
      return { proyecto: P.ref, pasada: r.json || `contestó ${r.status}: ${r.text}` };
    }
    if (cual === 'real' && !op.includes('--si')) {
      return { proyecto: P.ref, haria: [
        'comprobar que el real tiene mesa.sql con el esquema 10 y no tiene mesa.videos_pruebas',
        'aplicar servidor/esquema.sql: el almacén videos (500 MB, MP4 y MOV), el registro videos, la columna publicaciones.video y sus permisos',
        `leer el tope global de archivos del proyecto y, si es menor, subirlo a ${mb(VIDEO_TOPE)} (si el plan no lo deja, no sigo y no cambio nada)`,
        clave(pre + 'LLAVE') ? `usar ${pre}LLAVE de .env` : `crear y guardar en .env ${pre}LLAVE (una sola vez)`,
        'poner los secretos VIDEOS_LLAVE y VIDEOS_PRUEBAS=0', 'desplegar servidor/funciones/videos.ts sin JWT', 'comprobar que …/videos/pasada sin la llave contesta 401'],
        siguiente: 'repite con --si (con el OK de Kevin); después, funciones real (firmar con los vídeos) y videos-tarea real si --si' };
    }
    const [e] = await sqlDe(P, `select coalesce((select (to_jsonb(a) ->> 'esquema')::integer from mesa.ajustes a where a.id), 0) as esquema,
      to_regclass('mesa.videos_pruebas') is not null as pruebas, to_regprocedure('public.mesa_videos_pendientes(jsonb)') is not null as fn`);
    if (!e || +e.esquema < 10 || !e.fn) throw new Fallo(`antes, node tools/web.mjs mesa ${cual}${cual === 'real' ? ' --si' : ''}: hace falta mesa.sql con el esquema 10`);
    if (cual === 'real' && e.pruebas) throw new Fallo('el real tiene mesa.videos_pruebas (es solo de pruebas: deja fijar la hora de una pasada): no sigo');
    // El tope global: si es menor que el de un vídeo, se sube (un vídeo más grande que el global no entra aunque el almacén lo deje).
    const global = await leerTope();
    let tope = { antes: mb(global), ahora: mb(global) };
    if (global < VIDEO_TOPE) {
      const t = await gestion(`projects/${P.ref}/config/storage`, { method: 'PATCH', body: { fileSizeLimit: VIDEO_TOPE } });
      const ahora = t.ok ? await leerTope() : global;
      if (ahora < VIDEO_TOPE) {
        if (cual === 'real') throw new Fallo(`el plan del proyecto no deja ${mb(VIDEO_TOPE)} por archivo (se queda en ${mb(ahora)}${t.ok ? '' : `, ${t.status}`}): hace falta el plan Pro. No he cambiado nada`);
        tope = { antes: mb(global), ahora: mb(ahora), nota: `el plan de pruebas no deja ${mb(VIDEO_TOPE)}: el tope de los vídeos se prueba con un almacén pequeño` };
      } else tope = { antes: mb(global), ahora: mb(ahora) };
    }
    const q = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: readFileSync(join(AQUI, '..', 'servidor', 'esquema.sql'), 'utf8') } });
    if (!q.ok) throw new Fallo(`el esquema no entró (${q.status}): ${q.text}`);
    if (cual === 'pruebas') {
      const x = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: readFileSync(join(AQUI, '..', 'servidor', 'videos-pruebas.sql'), 'utf8') } });
      if (!x.ok) throw new Fallo(`videos-pruebas.sql no entró (${x.status}): ${x.text}`);
    }
    let llave = clave(pre + 'LLAVE'), nueva = false;
    if (!llave) { llave = randomBytes(32).toString('base64url'); guardarEnv({ [pre + 'LLAVE']: llave }); nueva = true; }
    if (!LLAVE.test(llave)) throw new Fallo(`${pre}LLAVE: de 32 a 128 letras, cifras, - o _`);
    const s = await gestion(`projects/${P.ref}/secrets`, { method: 'POST', body: [{ name: 'VIDEOS_LLAVE', value: llave }, { name: 'VIDEOS_PRUEBAS', value: cual === 'pruebas' ? '1' : '0' }] });
    if (!s.ok) throw new Fallo(`los secretos no entraron (${s.status}): ${s.text}`);
    await desplegar(P, 'videos', false);
    let r = null;
    for (let i = 0; i < 15; i++) {
      if (i) await new Promise(f => setTimeout(f, 2000));
      r = await pedir(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: {} });
      if (r.status === 401 && r.json && r.json.error && r.json.error.codigo === 'llave') break;
    }
    return { proyecto: P.ref, esquema: 'aplicado (almacén videos, registro, columna publicaciones.video, permisos)', tope_global: tope,
      funcion: 'videos desplegada (sin JWT)', ...(cual === 'pruebas' ? { pruebas: 'videos-pruebas.sql aplicado' } : {}),
      secretos: { VIDEOS_LLAVE: 'sí (no se enseña)', VIDEOS_PRUEBAS: cual === 'pruebas' ? '1' : '0' },
      env: nueva ? `nueva en .env: ${pre}LLAVE` : 'la de .env, sin cambios',
      sin_llave: r && r.status === 401 ? 'rechazada (401)' : `contestó ${r && r.status}: mírala` };
  },
  // El borrado de cada día (servidor/videos-tarea.sql). La llave solo va en el SQL que se manda, a Vault.
  async 'videos-tarea'(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'si' || x === 'no');
    if (!que || op.some(x => x !== que && x !== '--si')) throw new Fallo('di «si» o «no»');
    if (cual === 'real' && P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
    if (cual === 'pruebas' && P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no sigo');
    const url = `${P.url}/functions/v1/videos/pasada`, llave = clave(preVideos(cual) + 'LLAVE');
    if (que === 'si' && !LLAVE.test(llave)) throw new Fallo(`falta ${preVideos(cual)}LLAVE en .env: antes, node tools/web.mjs videos ${cual}`);
    if (cual === 'real' && !op.includes('--si')) {
      return { proyecto: P.ref, haria: que === 'si'
        ? [`guardar en Vault mesa_videos_url (${url}) y mesa_videos_llave (${preVideos(cual)}LLAVE)`, 'programar la tarea mesa-videos a las 02:00 y 03:00 UTC (la función solo actúa a las 04:00 de Madrid; pg_cron y pg_net, ya encendidos por los avisos)']
        : ['quitar la tarea mesa-videos y sus dos secretos de Vault (las extensiones se quedan)'],
        siguiente: 'repite con --si (con el OK de Kevin)' };
    }
    let sql = readFileSync(join(AQUI, '..', 'servidor', 'videos-tarea.sql'), 'utf8');
    for (const [marca, v] of [['__VIDEOS_ACCION__', que], ['__VIDEOS_URL__', que === 'si' ? url : ''], ['__VIDEOS_LLAVE__', que === 'si' ? llave : '']]) {
      if (sql.split(`'${marca}'`).length !== 2) throw new Fallo(`servidor/videos-tarea.sql: la marca ${marca}, una vez`);
      if (!/^[A-Za-z0-9_:/.-]*$/.test(v)) throw new Fallo('un valor raro para la tarea: paro');
      sql = sql.split(`'${marca}'`).join(`'${v}'`);
    }
    const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: sql } });
    if (!r.ok) throw new Fallo(`la tarea no entró (${r.status}): ${r.text}`);
    const [x] = await sqlDe(P, `select exists (select 1 from pg_extension where extname = 'pg_cron') as cron,
      (select count(*) from vault.secrets where name in ('mesa_videos_url', 'mesa_videos_llave'))::int as en_vault`);   // un nombre con «secret» o «key» saldría tapado
    const t = x.cron ? (await sqlDe(P, `select jobname, schedule, active from cron.job where jobname = 'mesa-videos'`))[0] : null;
    return { proyecto: P.ref, tarea: t ? `${t.jobname} («${t.schedule}», ${t.active ? 'activa' : 'parada'})` : 'ninguna',
      vault: `${x.en_vault} de 2 secretos de la tarea` };
  },
  // Las caducidades (D-482): solo nombres y fechas, nunca una clave. Sin --archivo ni «poner», la lista del servidor. Con ellos, la
  // tabla queda igual al archivo (fuera de git; por omisión .claude/guardia.json, su lista `caducidades`). En el real, solo con --si.
  async caducidades(cual, ...op) {
    const P = proyecto(cual);
    const arch = (op.find(x => x.startsWith('--archivo=')) || '').slice('--archivo='.length);
    const poner = op.includes('poner') || !!arch;
    if (op.some(x => x !== 'poner' && x !== '--si' && !x.startsWith('--archivo='))) throw new Fallo('di «poner», «--archivo=<json>», «--si» o nada (para ver la lista)');
    if (cual === 'real' && P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
    if (cual === 'pruebas' && P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no sigo');
    const leerLista = async () => sqlDe(P, `select id, nombre, to_char(fecha, 'YYYY-MM-DD') as fecha, que, cada from mesa.caducidades order by fecha nulls last, id`);
    if (!poner) return { proyecto: P.ref, caducidades: await leerLista() };
    const lista = guardiaCaducidades(arch ? JSON.parse(readFileSync(arch, 'utf8')) : guardiaPrivado());
    if (cual === 'real' && !op.includes('--si')) {
      const ya = await leerLista(), quita = ya.filter(x => !lista.some(c => c.id === x.id)).map(x => x.id);
      return { proyecto: P.ref, haria: [`dejar mesa.caducidades igual a estas ${lista.length}: ${lista.map(c => `${c.id} (${c.cada === 'mes' ? 'cada mes' : c.fecha || 'sin fecha'})`).join(', ')}`,
        quita.length ? `quitar las que no están en el archivo: ${quita.join(', ')}` : 'no quita ninguna'],
        siguiente: 'repite con --si (con el OK de Kevin)' };
    }
    const js = JSON.stringify(lista), tag = '$cad' + randomBytes(6).toString('hex') + '$';
    if (js.includes(tag)) throw new Fallo('una lista rara: paro');
    const [n] = await sqlDe(P, `with l as (select * from jsonb_to_recordset(${tag}${js}${tag}::jsonb) as x(id text, nombre text, fecha date, que text, cada text)),
      b as (delete from mesa.caducidades c where c.id not in (select id from l) returning c.id),
      p as (insert into mesa.caducidades (id, nombre, fecha, que, cada) select id, nombre, fecha, que, cada from l
            on conflict (id) do update set nombre = excluded.nombre, fecha = excluded.fecha, que = excluded.que, cada = excluded.cada, puesta = now()
            where (mesa.caducidades.nombre, mesa.caducidades.fecha, mesa.caducidades.que, mesa.caducidades.cada) is distinct from
                  (excluded.nombre, excluded.fecha, excluded.que, excluded.cada) returning id)
      select (select count(*) from b)::int as quitadas, (select count(*) from p)::int as puestas`);
    return { proyecto: P.ref, quitadas: n ? n.quitadas : 0, puestas_o_cambiadas: n ? n.puestas : 0, caducidades: await leerLista() };
  },
  // El usuario de la base con el que entra la máquina de la copia (D-1014).
  async 'copia-rol'(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'ver' || x === 'quitar') || 'poner', real = cual === 'real';
    if (op.some(x => x !== que && x !== '--si')) throw new Fallo('di «ver», «quitar», «--si» o nada');
    if (real && P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
    if (!real && P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no sigo');
    const K = `COPIA_BASE_${real ? 'REAL' : 'PRUEBAS'}_CLAVE`;
    if (que === 'ver') return { proyecto: P.ref, ...(await copiaRolVer(P)) };
    if (real && !op.includes('--si'))
      return { proyecto: P.ref, haria: que === 'quitar' ? [`quitar de la base el usuario ${COPIA_ROL}: la máquina de la copia deja de entrar`]
        : [`crear en la base el usuario ${COPIA_ROL}: lee todo, no escribe nada y solo puede llamar a ${COPIA_FN} y a ${COPIA_FN2}`, `su contraseña, en .env (${K}); a la base va solo su huella`],
      siguiente: 'repite con --si (con el OK de Kevin)' };
    if (que === 'quitar') {
      await sqlDe(P, `do $q$ begin if exists (select 1 from pg_roles where rolname = '${COPIA_ROL}') then
        revoke all on function ${COPIA_FN}, ${COPIA_FN2} from ${COPIA_ROL}; revoke pg_read_all_data from ${COPIA_ROL}; drop role ${COPIA_ROL}; end if; end $q$`);
      return { proyecto: P.ref, ...(await copiaRolVer(P)) };
    }
    const [h] = await sqlDe(P, `select to_regprocedure('${COPIA_FN}') is not null and to_regprocedure('${COPIA_FN2}') is not null as hay_fn`);
    if (!h || !h.hay_fn) throw new Fallo(`falta el esquema 17: antes, node tools/web.mjs mesa ${cual}${real ? ' --si' : ''}`);
    if (!clave(K)) guardarEnv({ [K]: randomBytes(32).toString('base64url') });
    if (!LLAVE.test(clave(K))) throw new Fallo(`${K} en .env no tiene buena forma (de 32 a 128 letras, cifras, _ o -)`);
    await sqlDe(P, `do $q$ begin if not exists (select 1 from pg_roles where rolname = '${COPIA_ROL}') then create role ${COPIA_ROL}; end if; end $q$;
      alter role ${COPIA_ROL} with login bypassrls connection limit 5 password '${scram(clave(K))}';
      alter role ${COPIA_ROL} set default_transaction_read_only = on;
      grant pg_read_all_data to ${COPIA_ROL};
      grant execute on function ${COPIA_FN}, ${COPIA_FN2} to ${COPIA_ROL};`);
    const v = await copiaRolVer(P);
    if (v.lee_todo !== 'sí' || v.apunta !== 'sí' || v.de_mas !== 'nada') {
      await sqlDe(P, `alter role ${COPIA_ROL} nologin`);
      throw new Fallo('ese usuario no puede justo lo que tiene que poder, y lo dejo sin entrar: ' + JSON.stringify(v));
    }
    return { proyecto: P.ref, ...v, clave: `en .env (${K}), no se enseña` };
  },
  // La función con la que la máquina de la copia lee los archivos (D-1083). Solo firma lecturas: la clave que puede borrar no sale de Supabase.
  async 'copia-archivos'(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'ver' || x === 'quitar') || 'poner', real = cual === 'real';
    if (op.some(x => x !== que && x !== '--si')) throw new Fallo('di «ver», «quitar», «--si» o nada');
    if (real && P.ref === clave('SUPABASE_PRUEBAS_REF')) throw new Fallo('el proyecto real es el de pruebas: no sigo');
    if (!real && P.ref === clave('SUPABASE_REF')) throw new Fallo('el proyecto de pruebas es el real: no sigo');
    const K = `COPIA_ARCHIVOS_${real ? 'REAL' : 'PRUEBAS'}_LLAVE`, S = 'COPIA_ARCHIVOS_LLAVE', slug = 'copia-archivos', url = `${P.url}/functions/v1/${slug}`;
    // Sin llave tiene que contestar 401 con su código: es que está, con su secreto puesto, y no le abre a cualquiera
    const sinLlave = async (veces = 1) => {
      let r = null;
      for (let i = 0; i < veces; i++) {
        if (i) await new Promise(f => setTimeout(f, 2000));
        r = await pedir(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: {} });
        if (r.status === 401 && r.json && r.json.error && r.json.error.codigo === 'llave') return 'rechazada (401)';
      }
      return r.status === 404 ? 'no está' : `contestó ${r.status}`;
    };
    if (que === 'ver') { const x = await sinLlave(); return { proyecto: P.ref, funcion: x === 'no está' ? x : 'está', sin_llave: x, llave: clave(K) ? `en .env (${K}), no se enseña` : `falta ${K} en .env` }; }
    if (real && !op.includes('--si'))
      return { proyecto: P.ref, haria: que === 'quitar' ? [`borrar la función ${slug} y su secreto ${S}: la máquina de la copia deja de leer archivos (lo copiado se queda)`]
        : [clave(K) ? `usar ${K} de .env` : `crear y guardar en .env ${K} (una sola vez)`, `poner el secreto ${S}`, `desplegar servidor/funciones/${slug}.ts sin JWT: solo firma lecturas`, 'comprobar que sin la llave contesta 401'],
      siguiente: 'repite con --si (con el OK de Kevin)' };
    if (que === 'quitar') {
      const f = await gestion(`projects/${P.ref}/functions/${slug}`, { method: 'DELETE' });
      if (!f.ok && f.status !== 404) throw new Fallo(`la función no se borró (${f.status}): ${f.text}`);
      const d = await gestion(`projects/${P.ref}/secrets`, { method: 'DELETE', body: [S] });
      if (!d.ok && d.status !== 404) throw new Fallo(`el secreto no se quitó (${d.status})`);
      return { proyecto: P.ref, funcion: f.status === 404 ? 'no estaba' : 'borrada', env: `${K} se queda en .env, por si vuelve` };
    }
    let nueva = false;
    if (!clave(K)) { guardarEnv({ [K]: randomBytes(32).toString('base64url') }); nueva = true; }
    if (!LLAVE.test(clave(K))) throw new Fallo(`${K} en .env no tiene buena forma (de 32 a 128 letras, cifras, _ o -)`);
    const s = await gestion(`projects/${P.ref}/secrets`, { method: 'POST', body: [{ name: S, value: clave(K) }] });
    if (!s.ok) throw new Fallo(`el secreto no entró (${s.status}): ${s.text}`);
    await desplegar(P, slug, false);
    const x = await sinLlave(15), bien = x === 'rechazada (401)';
    if (!bien) throw new Fallo(`la función está desplegada, pero sin llave ${x}: tenía que rechazarla. Repite la orden; si sigue igual, \`quitar\``);
    return { proyecto: P.ref, funcion: `${slug} desplegada (sin JWT)`, secreto: `${S}: sí (no se enseña)`, env: nueva ? `nueva en .env: ${K}` : 'la de .env, sin cambios', sin_llave: x };
  },
  // Las claves heredadas de Supabase (S10, D-280): las claves anon y service_role (JWT) y el secreto JWT viejo (HS256) que las
  // firma. Sin op, enseña cómo están (nunca un valor). `apagar` apaga anon y service_role (se puede deshacer con `encender`);
  // `revocar` revoca el secreto viejo: sin vuelta atrás, y solo con las heredadas ya apagadas y una firma nueva en uso. Antes,
  // `funciones` y `zernio` con las funciones que ya usan solo las claves nuevas. En el real, cambiar algo solo con --si.
  async heredada(cual, ...op) {
    const P = proyecto(cual), que = op.find(x => x === 'apagar' || x === 'encender' || x === 'revocar');
    if (op.some(x => x !== que && x !== '--si')) throw new Fallo('di «apagar», «encender», «revocar» o nada (para ver cómo está)');
    if (que && cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real, cambiarlo solo con --si (y con el OK de Kevin)');
    const ver = async () => {
      const [k, l, s, f] = await Promise.all([gestion(`projects/${P.ref}/api-keys?reveal=false`), gestion(`projects/${P.ref}/api-keys/legacy`),
        gestion(`projects/${P.ref}/config/auth/signing-keys`, { dejar: ['keys'] }), gestion(`projects/${P.ref}/functions`, { dejar: ['verify_jwt'] })]);
      for (const [r, que] of [[k, 'las claves'], [l, 'las heredadas'], [s, 'las firmas'], [f, 'las funciones']]) if (!r.ok) throw new Fallo(`no se pudo leer ${que} (${r.status}): ${r.text}`);
      const firmas = (Array.isArray(s.json) ? s.json : (s.json && s.json.keys) || []).map(x => ({ id: String(x.id || ''), algoritmo: x.algorithm, estado: x.status }));
      return {
        claves_nuevas: (k.json || []).filter(x => x.type === 'publishable' || x.type === 'secret').map(x => x.type),
        heredadas: l.json && l.json.enabled === false ? 'apagadas' : 'encendidas',
        firmas,
        funciones: (f.json || []).map(x => `${x.slug}${x.verify_jwt ? ' (pide sesión)' : ''}`),
      };
    };
    const antes = await ver();
    const mostrar = e => ({ claves_nuevas: e.claves_nuevas.join(' y ') || 'ninguna', heredadas: e.heredadas,
      firmas: e.firmas.map(x => `${x.algoritmo} ${x.estado === 'in_use' ? 'en uso' : x.estado === 'previously_used' ? 'usada antes (aún vale)' : x.estado === 'revoked' ? 'revocada' : x.estado}`),
      funciones: e.funciones });
    if (!que) return { proyecto: P.ref, ...mostrar(antes) };
    if (que === 'apagar' || que === 'encender') {
      if (que === 'apagar' && !(antes.claves_nuevas.includes('publishable') && antes.claves_nuevas.includes('secret')))
        throw new Fallo('el proyecto no tiene clave publicable y secreta nuevas: no se apagan las heredadas');
      const r = await gestion(`projects/${P.ref}/api-keys/legacy?enabled=${que === 'encender'}`, { method: 'PUT' });
      if (!r.ok) throw new Fallo(`no se pudo (${r.status}): ${r.text}`);
    } else {
      if (antes.heredadas !== 'apagadas') throw new Fallo('antes, «apagar»: anon y service_role van firmadas con el secreto viejo');
      if (!antes.firmas.some(x => x.estado === 'in_use' && x.algoritmo !== 'HS256')) throw new Fallo('no hay una firma nueva en uso: no se revoca la vieja');
      const viejas = antes.firmas.filter(x => x.algoritmo === 'HS256' && x.estado === 'previously_used');
      if (!viejas.length) return { proyecto: P.ref, revocada: 'nada que revocar', ...mostrar(antes) };
      for (const v of viejas) {
        const r = await gestion(`projects/${P.ref}/config/auth/signing-keys/${encodeURIComponent(v.id)}`, { method: 'PATCH', body: { status: 'revoked' } });
        if (!r.ok) throw new Fallo(`no se pudo revocar (${r.status}): ${r.text}`);
      }
    }
    return { proyecto: P.ref, hecho: que, antes: mostrar(antes), ahora: mostrar(await ver()) };
  },
  async 'borrar-cliente'(cual, id, ...op) {
    const P = proyecto(cual);
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id || '')) throw new Fallo('falta el id del cliente');
    // ---- mesa-100 · lote 4 (D-707): en el real, con --si y su nombre repetido; queda en la actividad ----
    if (op.some(x => x !== '--si' && !x.startsWith('--repite='))) throw new Fallo('di «--repite=<su nombre>», «--si» o nada');
    if (cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real solo con --si y --repite=<su nombre> (y con el OK de Kevin): no tiene vuelta atrás');
    if (!P.secreta) throw new Fallo('falta la clave secreta de ese proyecto en .env');
    const [fc] = await sqlDe(P, `select nombre from public.clientes where id = '${id}'`);
    if (cual === 'real') {
      const igual = (a, b) => String(a || '').normalize('NFC').trim().toLocaleLowerCase('es') === String(b || '').normalize('NFC').trim().toLocaleLowerCase('es');
      const rep = (op.find(x => x.startsWith('--repite=')) || '').slice(9);
      if (!rep) throw new Fallo(`repite su nombre, como está en el servidor, con --repite="…"${fc ? '' : ` (no hay ningún cliente «${id}» en el servidor: repite su id)`}`);
      if (!igual(rep, fc ? fc.nombre : id)) throw new Fallo(`ese no es el nombre de «${id}» en el servidor: no se ha borrado nada`);
    }
    const [hayAct] = await sqlDe(P, `select to_regprocedure('mesa.apuntar(text,text,jsonb)') is not null as hay`);
    // what it says: whether it stayed in the activity (the deletion goes on anyway)
    const apuntar = async det => {
      if (!(hayAct && hayAct.hay)) return 'sin apuntar: este proyecto no tiene mesa.apuntar';
      try { await sqlDe(P, `select mesa.apuntar('cliente_borrado', null, '${JSON.stringify({ cliente: id, ...det }).replace(/'/g, "''")}'::jsonb)`); return 'apuntado'; }
      catch (e) { return 'sin apuntar: ' + String((e && e.message) || e).slice(0, 200); }
    };
    let n = 0, hecho = false, empezado = false;   // empezado: something was already being deleted (only then is a failure «a medias»)
    try {
    const listar = async (b, prefijo) => {
      const l = await pedir(`${P.url}/storage/v1/object/list/${b}`, { method: 'POST', headers: { ...cab(P.secreta), 'Content-Type': 'application/json' }, body: { prefix: prefijo, limit: 1000, offset: 0 } });
      if (!l.ok) throw new Fallo(`no se pudo listar ${b} (${l.status}): ${l.text}`);
      return (l.json || []).filter(x => x && x.name);
    };
    const borrar = async (b, rutas) => {
      empezado = true;
      const d = await pedir(`${P.url}/storage/v1/object/${b}`, { method: 'DELETE', headers: { ...cab(P.secreta), 'Content-Type': 'application/json' }, body: { prefixes: rutas } });
      if (!d.ok) throw new Fallo(`no se pudieron borrar archivos de ${b} (${d.status}): ${d.text}`);
      n += rutas.length;
    };
    for (const b of ['fotos', 'facturas']) {
      for (;;) {
        const rutas = (await listar(b, id)).filter(x => x.id).map(x => `${id}/${x.name}`);
        if (!rutas.length) break;
        await borrar(b, rutas);
      }
    }
    // los vídeos (D-595): la lista, con SQL (exacta: el id no lleva `_` ni `%`); el borrado, por la API. Uno que nombra la fila de
    // otro cliente (una collab subida desde el tablero de este) se queda: sin registro, lo borra la regla de su mes (D-597).
    let collab = 0;
    const [hv] = await sqlDe(P, `select exists (select 1 from storage.buckets where id = 'videos') as almacen,
      exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'publicaciones' and column_name = 'video') as columna,
      to_regclass('public.videos') is not null as registro`);
    if (hv && hv.almacen) {
      const filas = await sqlDe(P, `select o.name, ${hv.columna ? `exists (select 1 from public.publicaciones pu where pu.cliente_id <> '${id}' and pu.video ->> 'ruta' = o.name)` : 'false'} as otro
        from storage.objects o where o.bucket_id = 'videos' and o.name like '${id}/%'`);
      collab = filas.filter(f => f.otro).length;
      const rutas = filas.filter(f => !f.otro).map(f => f.name);
      for (let i = 0; i < rutas.length; i += 100) await borrar('videos', rutas.slice(i, i + 100));
    }
    if (hv && hv.registro) {
      empezado = true;
      const reg = await rest(P, `videos?cliente_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', apikey: P.secreta });
      if (!reg.ok) throw new Fallo(`no se pudo borrar su registro de vídeos (${reg.status}): ${reg.text}`);
    }
    empezado = true;
    const lap = await rest(P, 'clientes_borrados?on_conflict=id', { method: 'POST', apikey: P.secreta, body: { id }, prefer: 'resolution=ignore-duplicates' });
    if (!lap.ok) throw new Fallo(`no se pudo apuntar el id (${lap.status}): ${lap.text}`);
    const r = await rest(P, `clientes?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', apikey: P.secreta });
    if (!r.ok) throw new Fallo(`no se pudo borrar el cliente (${r.status}): ${r.text}`);
    hecho = true;
    const actividad = await apuntar({ archivos: n, ...(collab ? { videos_collab: collab } : {}) });
    return { proyecto: P.ref, cliente: id, ...(fc ? { nombre: fc.nombre } : {}), archivos_borrados: n, ...(collab ? { videos_de_collab_que_se_quedan: collab } : {}), id_reservado: true, actividad };
    } catch (e) {   // a half-done one is also written down (a failure before deleting anything is not one), and the error says so
      if (!hecho && empezado) { const a = await apuntar({ archivos: n, a_medias: true }); if (e && typeof e.message === 'string') e.message += a === 'apuntado' ? ' (queda en la actividad, a medias)' : ` (${a})`; }
      throw e;
    }
  },
  // La Mesa en el servidor (traspaso C, lote 2). Antes de aplicar, que el límite por archivo de sus almacenes (`mesa` y, solo en el
  // real, `originales`) quepa en el global del proyecto (el global no se cambia desde aquí).
  async mesa(cual, ...op) {
    const P = proyecto(cual);
    if (cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real solo con --si (y con el OK de Kevin)');
    const sql = readFileSync(join(AQUI, '..', 'servidor', 'mesa.sql'), 'utf8');
    const ver = +((sql.match(/v_archivo constant integer := (\d+);/) || [])[1] || 0);
    if (!ver) throw new Fallo('no encuentro la versión del esquema (v_archivo) en servidor/mesa.sql');
    const lim = +((sql.match(/\('mesa', 'mesa', false, (\d+),/) || [])[1] || 0);
    if (!lim) throw new Fallo('no encuentro el límite del almacén mesa en servidor/mesa.sql');
    const limO = +((sql.match(/\('originales', 'originales', false, (\d+),/) || [])[1] || 0);
    if (!limO) throw new Fallo('no encuentro el límite del almacén originales en servidor/mesa.sql');
    // La API no puede exponer el esquema mesa. Su configuración lleva secretos: solo se mira db_schema y no se imprime.
    const pg = await gestion(`projects/${P.ref}/postgrest`);
    const expuestos = pg.ok && pg.json && typeof pg.json.db_schema === 'string' ? pg.json.db_schema.split(',').map(x => x.trim()) : null;
    if (!expuestos) throw new Fallo(`no se pudo leer qué esquemas expone la API (${pg.status})`);
    if (expuestos.includes('mesa')) throw new Fallo('la API expone el esquema mesa: quítalo de «Exposed schemas» antes de aplicar');
    // Nunca un mesa.sql más viejo que el aplicado (el propio archivo también se niega).
    let aplicada = 0;
    if ((await sqlDe(P, `select to_regclass('mesa.ajustes') is not null as hay`))[0].hay)
      aplicada = +(await sqlDe(P, `select coalesce((to_jsonb(a) ->> 'esquema')::integer, 0) as v from mesa.ajustes a where a.id`))[0].v || 0;
    if (aplicada > ver) throw new Fallo(`este mesa.sql (esquema ${ver}) es más viejo que el aplicado (${aplicada}): no se aplica`);
    const g = await gestion(`projects/${P.ref}/config/storage`);
    const global = g.ok && g.json && +g.json.fileSizeLimit;
    if (!global) throw new Fallo(`no se pudo leer el límite global de archivos del proyecto (${g.status})`);
    const mb = n => Math.round(n / 1048576) + ' MB';
    if (lim > global) throw new Fallo(`el almacén mesa pide ${mb(lim)} por archivo y el proyecto permite ${mb(global)}: baja el de mesa.sql o sube el global en el panel`);
    // `originales` (D-1032) no cabe en el plan gratis de pruebas: allí se aplica igual y se dice; en el real, no se aplica.
    if (limO > global && cual === 'real') throw new Fallo(`el almacén originales pide ${mb(limO)} por archivo y el proyecto permite ${mb(global)}: no se ha aplicado nada. Súbelo en el panel (Storage, el tope por archivo del proyecto; los vídeos piden ${mb(VIDEO_TOPE)})`);
    const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: sql } });
    if (!r.ok) throw new Fallo(`mesa.sql no entró (${r.status}): ${r.text}`);
    return { proyecto: P.ref, mesa: 'aplicado', esquema: { antes: aplicada, ahora: ver }, archivo_maximo: mb(lim),
      originales: mb(limO) + (limO > global ? ` (aquí el proyecto solo deja ${mb(global)} por archivo: uno más grande no entra)` : ''), global: mb(global) };
  },
  // Tras restaurar una copia de la base (Supabase), los cursores y las versiones que guarda cada Mesa ya no valen: una época
  // nueva hace que bajen todo desde 0.
  async 'mesa-epoca'(cual, ...op) {
    const P = proyecto(cual);
    if (cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real solo con --si (tras restaurar una copia)');
    const f = (await sqlDe(P, `with a as (select epoca from mesa.ajustes where id)
      update mesa.ajustes set epoca = gen_random_uuid() where id returning (select epoca from a) as antes, epoca as ahora`))[0];
    if (!f) throw new Fallo('no hay mesa.ajustes: aplica antes mesa.sql');
    return { proyecto: P.ref, epoca: { antes: f.antes, ahora: f.ahora } };
  },
  async 'mesa-version'(cual, v, ...op) {
    const P = proyecto(cual);
    if (!/^[0-9]{1,4}\.[0-9]{1,4}$/.test(v || '')) throw new Fallo('la versión mínima, como «4.31»');
    // ---- mesa-100 · lote 4 (D-707): en el real, con --si; nunca más alta que la Mesa publicada ----
    if (op.some(x => x !== '--si')) throw new Fallo('di «--si» o nada');
    if (cual === 'real' && !op.includes('--si')) throw new Fallo('en el proyecto real solo con --si (y con el OK de Kevin)');
    const pub = await mesaPublicada(cual);
    if (versionNum(v) > versionNum(pub.version)) throw new Fallo(`${v} es más alta que la Mesa ${pub.donde} (${pub.version}): ninguna Mesa podría bajar ni subir. No se ha cambiado nada`);
    const q = `with a as (select version_minima from mesa.ajustes where id)
      update mesa.ajustes set version_minima = '${v}', cambiada = now() where id
      returning (select version_minima from a) as antes, version_minima as ahora`;
    const r = await gestion(`projects/${P.ref}/database/query`, { method: 'POST', body: { query: q } });
    const f = r.ok && Array.isArray(r.json) && r.json[0];
    if (!f) throw new Fallo(`no se pudo poner (${r.status}): ${r.text}`);
    return { proyecto: P.ref, version_minima: { antes: f.antes, ahora: f.ahora } };
  },
  // Las cuentas del portal (D-363): quién entra en la web de cada cliente. Solo lee; nunca enseña una clave ni un token
  async cuentas(cual, ...op) {
    const P = proyecto(cual);
    if (op.length) throw new Fallo('cuentas <pruebas|real>, sin nada más');
    const dia = c => `coalesce(to_char(${c} at time zone 'Europe/Madrid', 'YYYY-MM-DD HH24:MI'), '')`;
    const cuentas = await sqlDe(P, `select m.cliente_id as cliente, c.nombre as cliente_nombre, u.email as correo, m.nombre,
        case when m.observa then 'mira' else 'decide' end as rol, ${dia('u.created_at')} as alta, ${dia('u.last_sign_in_at')} as ultima_entrada,
        (u.banned_until is not null and u.banned_until > now()) as bloqueada
      from public.miembros m join auth.users u on u.id = m.user_id join public.clientes c on c.id = m.cliente_id
      where u.deleted_at is null order by m.cliente_id, u.email`);
    const sinCliente = await sqlDe(P, `select u.email as correo, ${dia('u.created_at')} as alta, ${dia('u.last_sign_in_at')} as ultima_entrada,
        exists (select 1 from public.duenos d where d.user_id = u.id) as dueno
      from auth.users u where u.deleted_at is null and not exists (select 1 from public.miembros m where m.user_id = u.id) order by u.email`);
    const nunca = new Set(cuentas.filter(f => !f.ultima_entrada && !f.bloqueada).map(f => f.correo)).size;   // accounts, not memberships
    return { proyecto: P.ref, clientes: new Set(cuentas.map(f => f.cliente)).size, cuentas, sinCliente, nuncaEntraron: nunca,
      nota: 'Solo lee. Dar de alta: `alta`; una cuenta de ensayo (la de Kevin: ve como el cliente y no envía nada): `observador`; el procedimiento, en CLAUDE.local.md.' };
  },
  // Lo que apunta `mesa.actividad`: llamadas de quien no es Kevin, rechazos, choques, ordenadores nuevos y borrados masivos.
  // Las 500 más recientes de esos días, con la hora de Madrid y quién (Kevin, el correo de un cliente o nadie). Nunca valores.
  async actividad(cual, dias = '7') {
    const P = proyecto(cual);
    if (!/^[0-9]{1,2}$/.test(String(dias)) || +dias < 1 || +dias > 90) throw new Fallo('los días, de 1 a 90');
    const q = `select a.id, to_char(a.hora at time zone 'Europe/Madrid', 'YYYY-MM-DD HH24:MI:SS') as hora, a.tipo,
        case when a.usuario is null then ''
             else coalesce((select u.email from auth.users u where u.id = a.usuario), 'usuario ' || left(a.usuario::text, 8))
               || case when exists (select 1 from public.duenos d where d.user_id = a.usuario) then ' (dueño)' else '' end end as quien,
        coalesce(a.dispositivo, '') as dispositivo, a.detalle::text as detalle
      from mesa.actividad a where a.hora > now() - interval '${+dias} days' order by a.id desc limit 500`;
    const filas = await sqlDe(P, q);
    // Quién puede usar la Mesa: más de un dueño, o un dueño que además es miembro de un cliente, se avisa.
    const d = (await sqlDe(P, `select (select count(*) from public.duenos) as n,
        (select string_agg(coalesce(u.email, d.user_id::text), ', ' order by u.email) from public.duenos d left join auth.users u on u.id = d.user_id) as quienes,
        (select string_agg(distinct coalesce(u.email, d.user_id::text) || ' → ' || m.cliente_id, ', ') from public.duenos d
           join public.miembros m on m.user_id = d.user_id left join auth.users u on u.id = d.user_id) as mixtos`))[0];
    const avisos = [];
    if (+d.n > 1) avisos.push(`hay ${d.n} dueños (pueden usar la Mesa): ${d.quienes}`);
    if (d.mixtos) avisos.push(`un dueño es además miembro de un cliente: ${d.mixtos}`);
    return { proyecto: P.ref, dias: +dias, filas: filas.length, ...(avisos.length ? { avisos } : {}),
      actividad: filas.map(f => [f.hora, f.tipo, f.quien || '—', f.dispositivo, f.detalle].filter(Boolean).join(' · ')) };
  },
  async dueno(cual, correo) {
    const P = proyecto(cual);
    if (!correo) throw new Fallo('falta el correo');
    if (!P.secreta) throw new Fallo('falta la clave secreta de ese proyecto en .env');
    const u = await usuarioPorCorreo(P, correo);
    if (!u) throw new Fallo('ese correo no tiene usuario en el proyecto');
    const r = await rest(P, 'duenos?on_conflict=user_id', { method: 'POST', apikey: P.secreta, body: { user_id: u.id }, prefer: 'resolution=ignore-duplicates' });
    if (!r.ok) throw new Fallo(`no se pudo (${r.status}): ${r.text}`);
    return { proyecto: P.ref, dueno: 'hecho' };
  },
};

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [orden, ...args] = process.argv.slice(2);
  const f = ORDENES[orden];
  if (!f) { console.log('Órdenes: ' + Object.keys(ORDENES).join(', ') + ' (ver la cabecera de tools/web.mjs)'); process.exit(orden ? 1 : 0); }
  f(...args).then(r => console.log(tapar(JSON.stringify(r, null, 2))))
    .catch(e => { console.error(tapar(e instanceof Fallo ? e.message : (e.stack || e))); process.exit(1); });
}
