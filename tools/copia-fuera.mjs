#!/usr/bin/env node
// La copia fuera de casa (D-484, D-992 a D-995): restic, que cifra en este Mac antes de que nada salga, a un repositorio que no
// está en esta casa (la Storage Box de Hetzner, por SFTP). Node 18+, sin dependencias; necesita `restic` (con el OK de Kevin y su
// huella), en el PATH o en ~/.local/bin.
// Lo que copia y adónde, fuera de git (el repo es público): `.claude/copia.json` →
//   { "repositorio": "sftp:usuario@host:carpeta", "llave": "/ruta/de/la/llave/ssh", "rutas": ["/ruta/que/se/copia", …],
//     "excluir": ["patrón de restic", …] }
// (COPIA_ARCHIVO en el entorno, otro archivo: para las pruebas). La contraseña del repositorio: COPIA_CLAVE en .env, nunca se
// imprime y llega a restic por RESTIC_PASSWORD. Sin ella la copia no se puede leer: Kevin la guarda también en su app Contraseñas.
// Lo que vive en la nube va a otro repositorio de la misma caja, con otra clave (D-1015): quien hace esa copia, la máquina de la
// copia, no puede leer la de este Mac, que lleva `.env`. En el mismo archivo,
//   "nube": { "repositorio": "sftp:usuario@host:otra-carpeta" } y su clave, COPIA_NUBE_CLAVE.
// Y con "apunta": "real" (o "pruebas"), la copia de cada noche dice en el servidor cuándo fue la última buena de este Mac, y la guardia
// manda un correo si pasan más de 3 días (D-1012, D-1013). Sin «apunta», no escribe en ningún servidor.
// Cada origen lleva su etiqueta de restic (`mac`, lo de «rutas»; `base` y `nube`, las de otras órdenes), y todas las órdenes miran
// solo la suya: --etiqueta=…, y sin ella, `mac`. Una copia entera deja detrás su marca en el repositorio (otra copia, mínima, con las
// etiquetas `buena-mac` y `de-<id>`): así se sabe cuál salió a medias también desde un Mac nuevo, sin lo apuntado en este.
// Órdenes:
//   node tools/copia-fuera.mjs estado [--todas]    restic, el archivo, si está la clave, la tarea de la noche, la última copia buena, de
//                                                  cuándo es la de cada carpeta y las tres últimas copias, o todas (solo lee). Sale con 1 si
//                                                  la tarea está puesta y hace más de dos días de la última buena
//   node tools/copia-fuera.mjs iniciar --si        crea el repositorio cifrado (una sola vez); con --etiqueta=base, el de la nube
//                                                  (y su contraseña, COPIA_NUBE_CLAVE, en .env si aún no está)
//   node tools/copia-fuera.mjs copiar [--si]       sin --si, lo que copiaría (restic --dry-run); con --si, la copia. Una ruta que
//                                                  no está se dice y se copia lo demás: el SSD sin conectar (/Volumes) es normal;
//                                                  cualquier otra cuenta como fallo. Un archivo que no se pudo leer, también (lo
//                                                  intenta dos veces): sale con 1 y no se apunta como copia buena
//   node tools/copia-fuera.mjs comprobar [--n=3]   `restic check` y, de la última copia, N archivos al azar que siguen igual en este
//                                                  Mac: los baja del repositorio y compara su SHA-256 con el de aquí. Sale con 1 si algo
//                                                  no cuadra. Con --etiqueta=base, baja entera la última y la compara con su marca; con
//                                                  --etiqueta=nube, N archivos al azar de cualquier tanda, contra la huella con la que se bajaron
//   node tools/copia-fuera.mjs restaurar <destino> [--solo=/carpeta] [--copia=<id>] [--si]   trae la última copia buena, entera o una
//                                                  carpeta (de la última buena que la tenga), a una carpeta nueva o vacía, con su ruta
//                                                  entera dentro. Nunca encima de nada, y solo si cabe con holgura. Sin --si, lo que
//                                                  traería. Si se corta, la misma orden sigue donde iba. Con --etiqueta=nube junta todas las
//                                                  tandas y comprueba la huella de cada archivo (--solo=originales, un almacén)
//   node tools/copia-fuera.mjs programar [--hora=03:30] [--si]   la copia de cada noche, con launchd (si el Mac duerme, al despertar).
//                                                  Apunta a la carpeta base del repo, nunca a un worktree. Con --si la lanza ya una vez
//                                                  y espera a verla arrancar (si macOS no la deja leer, lo dice). Sin --si, lo que haría
//   node tools/copia-fuera.mjs desprogramar        quita esa tarea (las copias hechas se quedan)
//   node tools/copia-fuera.mjs noche               lo que lanza la tarea: espera a la red, copia, lo apunta en
//                                                  ~/Library/Logs/copia-fuera/ y, si falla, un aviso de macOS
// La base de datos (D-1015 a D-1018; tools/copia-base.mjs), en la máquina de la copia, con las herramientas de Postgres 17:
//   node tools/copia-fuera.mjs base <pruebas|real> [--si]   vuelca la base entera (solo lee) derecha a restic, la relee desde la caja,
//                                                  deja su marca y la apunta en el servidor. Si algo falla, sale con 1 y no la apunta;
//                                                  con 3, si la copia está bien y solo faltó apuntarla
//   node tools/copia-fuera.mjs volver-base [--de=real|pruebas] [--copia=<id>] [--si]   devuelve la última copia buena de la base a un
//                                                  proyecto de Supabase nuevo y vacío (SUPABASE_ENSAYO_REF y SUPABASE_ENSAYO_CLAVE), en una
//                                                  sola transacción, y compara cosa a cosa y fila a fila. Nunca al real, al de pruebas ni
//                                                  a uno con algo dentro. Lo que falta después, en docs/volver-a-trabajar.md
// Los archivos de la nube (D-1082 a D-1088; tools/copia-nube.mjs), en la máquina de la copia:
//   node tools/copia-fuera.mjs nube <pruebas|real> [--si]   baja lo que aún no está en la copia (solo lee de la nube), lo guarda cifrado en
//                                                  la caja, lo vuelve a leer de allí, archivo a archivo, y lo apunta. Va por tandas: si se
//                                                  corta, la siguiente sigue donde iba. Sale con 1 si queda algo por copiar; con 3, si solo
//                                                  faltó apuntar la fecha
//   node tools/copia-fuera.mjs volver-archivos <carpeta> [--si]   sube lo que trajo `restaurar --etiqueta=nube` a un proyecto de Supabase
//                                                  nuevo (SUPABASE_ENSAYO_REF y SUPABASE_ENSAYO_SECRETA), después de `volver-base`. Nunca al
//                                                  real ni al de pruebas, y nunca encima de otro archivo (tools/copia-nube-vuelta.mjs)
//   node tools/copia-fuera.mjs maquina [ver | poner <pruebas|real> [--si] | volver <pruebas|real> [--si]]   la máquina que hace esa
//                                                  copia cada día en Fly.io (tools/copia-maquina.mjs, desde este Mac): cómo está, crearla o
//                                                  ponerla al día, y una de un solo uso para `volver-base`
// Nunca borra nada del repositorio (ni `forget` ni `prune`): eso, solo si Kevin lo pide y a mano. Su prueba: tests/copia-fuera.mjs
// (con --con-restic, además, un restic de verdad contra un repositorio local).
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { accessSync, appendFileSync, constants, createReadStream, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, statfsSync, writeFileSync } from 'node:fs';
import { homedir, userInfo } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';
import { clave, guardarEnv, proyecto, sqlDe } from './web.mjs';
import { VOLCADO, copiarBase, volverBase } from './copia-base.mjs';
import { comprobarNube, copiarNube, restaurarNube } from './copia-nube.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const TOPE = 200 * 1024 * 1024;                // un archivo de más de 200 MB no se baja para comprobarlo
const HOLGURA = 5e9;                           // al restaurar, lo que tiene que quedar libre en el disco
const TAREA = 'studio.uribevisuals.copia-fuera';
const REGISTRO = () => join(homedir(), 'Library', 'Logs', 'copia-fuera');
const PLIST = () => join(homedir(), 'Library', 'LaunchAgents', TAREA + '.plist');
const ARRANQUE = () => +(process.env.COPIA_ARRANQUE_MS || 180000);   // lo que «programar» espera a verla arrancar (Kevin tiene que pulsar «Permitir»)
const VOLUMENES = process.env.COPIA_VOLUMENES || '/Volumes';
const MARCA = '.copia-fuera-a-medias.json';    // en el destino de una vuelta sin acabar
const VIEJA = 48 * 3600e3;                     // con la tarea puesta, más que esto sin una copia buena es un fallo
const ESPERA = () => +(process.env.COPIA_ESPERA_MS || 60000);   // entre intentos de la noche (las pruebas lo acortan)
export class Fallo extends Error {}

const NUBE = ['base', 'base-pruebas', 'nube', 'nube-pruebas'], ARCHIVOS = t => t === 'nube' || t === 'nube-pruebas';   // lo que copia la máquina: en su repositorio y con su clave
const REPO_OK = /^(sftp:|rest:|s3:|b2:|\/)[^\s'"`$;|&<>]{2,300}$/;
// El archivo de la copia: COPIA_ARCHIVO o `.claude/copia.json`, subiendo carpetas desde el repo (vale desde un worktree).
export function configuracion(etiqueta = 'mac') {
  let f = process.env.COPIA_ARCHIVO || '';
  if (!f) {
    let d = join(AQUI, '..');
    for (let i = 0; i < 5 && !f; i++) { const x = join(d, '.claude', 'copia.json'); if (existsSync(x)) f = x; d = join(d, '..'); }
  }
  if (!f || !existsSync(f)) throw new Fallo('falta .claude/copia.json (fuera de git): {"repositorio": "sftp:…", "llave": "/…", "rutas": [ … ], "excluir": [ … ]}');
  let c; try { c = JSON.parse(readFileSync(f, 'utf8')); } catch { throw new Fallo('.claude/copia.json no es JSON'); }
  const llave = c.llave === undefined ? '' : c.llave;
  if (typeof llave !== 'string' || (llave && !/^\/[A-Za-z0-9._\/-]{1,300}$/.test(llave))) throw new Fallo('«llave»: la ruta absoluta de la llave SSH, sin espacios');
  if (NUBE.includes(etiqueta)) {
    // `programa`: en la máquina, el ssh con su llave; al otro lado contesta rclone, que solo la deja añadir (nunca borrar)
    const q = c.nube && typeof c.nube === 'object' ? c.nube : {}, programa = q.programa === undefined ? '' : q.programa;
    if (typeof programa !== 'string' || (programa && !/^ssh [A-Za-z0-9 =@._:\/-]{5,400}$/.test(programa))) throw new Fallo('«nube.programa»: una orden de ssh');
    if (typeof q.repositorio !== 'string' || !(programa ? q.repositorio === 'rclone:caja' : REPO_OK.test(q.repositorio))) throw new Fallo('falta «nube» en .claude/copia.json: {"repositorio": "sftp:usuario@host:carpeta"}');
    if (q.repositorio === c.repositorio) throw new Fallo('«nube.repositorio» es el de este Mac: tiene que ser otra carpeta');
    return { repositorio: q.repositorio, llave, programa, secreto: 'COPIA_NUBE_CLAVE', rutas: [], excluir: [], nube: q, caja: typeof q.caja === 'string' ? q.caja : '' };
  }
  if (typeof c.repositorio !== 'string' || !REPO_OK.test(c.repositorio)) throw new Fallo('«repositorio»: una dirección de restic (sftp:usuario@host:carpeta, …) sin espacios');
  if (c.apunta !== undefined && !['real', 'pruebas'].includes(c.apunta)) throw new Fallo('«apunta»: real o pruebas');
  const rutas = Array.isArray(c.rutas) ? c.rutas : [];
  if (!rutas.length || rutas.length > 50 || rutas.some(r => typeof r !== 'string' || !r.startsWith('/') || /[\r\n\0]/.test(r)))
    throw new Fallo('«rutas»: de 1 a 50 rutas absolutas');
  const excluir = Array.isArray(c.excluir) ? c.excluir : [];
  if (excluir.length > 100 || excluir.some(e => typeof e !== 'string' || !e || /[\r\n\0]/.test(e))) throw new Fallo('«excluir»: hasta 100 patrones');
  return { repositorio: c.repositorio, llave, programa: '', secreto: 'COPIA_CLAVE', rutas, excluir, apunta: c.apunta || '' };
}

// restic: RESTIC, el del PATH o el de ~/.local/bin (launchd no lleva el PATH de la terminal).
function restic() {
  if (process.env.RESTIC) return process.env.RESTIC;
  for (const d of [...(process.env.PATH || '').split(delimiter).filter(Boolean), join(homedir(), '.local', 'bin')]) {
    const f = join(d, 'restic');
    try { accessSync(f, constants.X_OK); if (statSync(f).isFile()) return f; } catch { /* no está ahí */ }
  }
  return 'restic';
}
export function entorno(cfg) {
  const n = cfg.secreto || 'COPIA_CLAVE', k = clave(n);
  if (!k || k.length < 20) throw new Fallo(`falta ${n} en .env (20 caracteres como mínimo; guárdala también en Contraseñas)`);
  // Con llave: solo esa, sin preguntar nada (de noche no hay nadie) y solo a un servidor cuya huella ya está en known_hosts.
  const ssh = cfg.llave && cfg.repositorio.startsWith('sftp:')
    ? ['-o', `sftp.args=-i ${cfg.llave} -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=20 -o ServerAliveInterval=60 -o ServerAliveCountMax=240`]
    : cfg.programa ? ['-o', 'rclone.program=' + cfg.programa] : [];
  const caja = String(cfg.caja || cfg.programa || '').match(/([^ @]+)@([^ ]+)/);
  return { k, ssh, ocultar: caja ? [caja[2], caja[1]] : [], env: { ...process.env, RESTIC_REPOSITORY: cfg.repositorio, RESTIC_PASSWORD: k, RESTIC_PROGRESS_FPS: '0.02' } };
}
// Lo que dice restic, sin la clave (por si un día la repite) ni la dirección del repositorio, entera o en trozos (ssh dice el servidor).
const tapar = (t, e) => {
  const repo = e.env.RESTIC_REPOSITORY, m = repo.match(/^sftp:(?:\/\/)?(?:([^@\/]+)@)?([^:\/]+)/);
  let s = String(t || '').split(e.k).join('[clave]').split(repo).join('[repositorio]');
  for (const x of [...(m ? [m[2], m[1]] : []), ...(e.ocultar || [])]) if (x && x.length > 3) s = s.split(x).join(x === m?.[1] || x === m?.[2] ? '[caja]' : '[…]');
  return s.replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, '[ip]').replace(/(?<![\w:])(?:[0-9a-f]{0,4}:){3,7}[0-9a-f]{0,4}(?![\w:])/gi, '[ip]');
};
// `out`, tal cual, para leerlo (una ruta puede llevar cualquier cosa); lo que se enseña, siempre `err` o `dice`, tapados.
function correr(e, args, { tope = 64 << 20, entrada, cwd } = {}) {
  const r = spawnSync(restic(), [args[0], ...e.ssh, ...args.slice(1)], { env: e.env, cwd, encoding: 'utf8', maxBuffer: tope, ...(entrada === undefined ? {} : { input: entrada }) });
  if (r.error) throw new Fallo(r.error.code === 'ENOENT' ? 'restic no está instalado' : r.error.code === 'ENOBUFS' ? 'restic dijo demasiado y no lo pude leer entero' : 'restic no arrancó');
  return { code: r.status === null ? 130 : r.status, out: r.stdout || '', err: tapar(r.stderr, e), get dice() { return tapar(r.stdout, e); },
    get resumen() { return jsons(r.stdout || '').filter(x => x.message_type === 'summary').pop() || {}; } };
}
const ultimas = s => s.split('\n').map(x => x.trim()).filter(Boolean).slice(-6);
const jsons = s => s.split('\n').map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(x => x && typeof x === 'object');
// Por qué falló, en una línea: con --json restic lo dice en {message_type: "exit_error", message}.
const motivo = r => (jsons(r.err).filter(x => x.message_type === 'exit_error').map(x => x.message).pop() || ultimas(r.err || r.dice).join(' · ')).slice(0, 300);
const gb = b => (b >= 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.ceil(b / 1e3) + ' KB');
const cuando = t => { const d = new Date(t); return isNaN(d) ? '?' : d.toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).slice(0, 16); };
const opcion = (op, n, si_no) => { const x = op.find(o => o.startsWith(`--${n}=`)); return x === undefined ? si_no : x.slice(n.length + 3); };
function etiquetaDe(op) {
  const t = opcion(op, 'etiqueta', 'mac');
  if (!/^[a-z][a-z0-9-]{0,20}$/.test(t) || t.startsWith('buena-')) throw new Fallo('«--etiqueta»: una palabra en minúsculas (mac, base, nube)');
  return t;
}
function soloOpciones(op, buenas) {
  const rara = op.find(o => !buenas.some(b => (b.endsWith('=') ? o.startsWith(b) : o === b)));
  if (rara !== undefined) throw new Fallo(`no conozco «${rara}» (ver la cabecera de tools/copia-fuera.mjs)`);
}

// Las copias de una etiqueta, de la más nueva a la más vieja, cada una con `buena`: si tiene su marca de entera. Un repositorio que no contesta es un fallo, nunca «ninguna».
export function copias(e, etiqueta) {
  const s = correr(e, ['snapshots', '--json', '--tag', etiqueta, '--tag', 'buena-' + etiqueta]);
  if (s.code !== 0) throw new Fallo('no se pudo leer el repositorio: ' + motivo(s));
  let l; try { l = JSON.parse(s.out || 'null'); } catch { l = undefined; }
  if (l === null) l = [];
  if (!Array.isArray(l)) throw new Fallo('no se pudo leer el repositorio: respuesta rara de restic');
  const lleva = (x, t) => (x.tags || []).includes(t);
  const enteras = new Map(l.filter(x => x && lleva(x, 'buena-' + etiqueta)).flatMap(x => x.tags.filter(t => t.startsWith('de-')).map(t => [t.slice(3), x.id])));
  return l.filter(x => x && x.id && lleva(x, etiqueta)).map(x => ({ ...x, buena: enteras.has(x.id), marca: enteras.get(x.id) })).sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
}
const archivosDe = (e, id) => {
  const l = correr(e, ['ls', id, '--json'], { tope: 1 << 30 });
  if (l.code !== 0) throw new Fallo('no se pudo leer esa copia: ' + motivo(l));
  return jsons(l.out).filter(x => typeof x.path === 'string' && x.type);
};
// El Finder guarda los acentos de una forma y el teclado los escribe de otra: se comparan igualados
const nfc = s => s.normalize('NFC');
const dentro = (ruta, de) => { const a = nfc(ruta), b = nfc(de); return a === b || b === '/' || a.startsWith(b + '/'); };
const corto = c => c.short_id || c.id.slice(0, 8);
// Una carpeta de `/Volumes` que no es un disco montado (la que queda vacía al sacarlo mal) no es el SSD.
const montado = r => { try { return statSync(join(VOLUMENES, r.slice(VOLUMENES.length).split('/').filter(Boolean)[0])).dev !== statSync(VOLUMENES).dev; } catch { return false; } };
function comoEsta(r) {
  if (r.startsWith(VOLUMENES.replace(/\/?$/, '/')) && !montado(r)) return 'sin conectar';
  try { return lstatSync(r).isSymbolicLink() ? 'enlace' : 'está'; } catch { return 'no está'; }
}
// Que el Mac no se duerma solo mientras dura (cerrar la tapa sí lo duerme).
const despierto = () => { try { spawn('caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch { /* sin él, igual */ } };
const avisar = txt => spawnSync('osascript', ['-e', 'on run a', '-e', 'display notification (item 1 of a) with title "La copia fuera de casa"', '-e', 'end run', txt], { stdio: 'ignore', timeout: 20000 });

// Lo apuntado de cada etiqueta en este Mac: su última copia buena y su último intento (con lo que no se pudo leer).
const leerApuntado = () => { try { const x = JSON.parse(readFileSync(join(REGISTRO(), 'estado.json'), 'utf8')); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };
function apuntar(etiqueta, intento, buena) {
  mkdirSync(REGISTRO(), { recursive: true, mode: 0o700 });
  const todo = leerApuntado(), f = join(REGISTRO(), 'estado.json');
  todo[etiqueta] = { buena: buena || (todo[etiqueta] || {}).buena || null, intento };
  writeFileSync(f + '.tmp', JSON.stringify(todo, null, 1), { mode: 0o600 });
  renameSync(f + '.tmp', f);
}

// La marca de una copia entera: otra copia, mínima, al lado (con --stdin, sin archivo). `mas`: lo que diga de ella su origen.
const marcar = (e, etiqueta, id, mas = {}) => correr(e, ['backup', '--json', '--stdin', '--stdin-filename', `buena-${etiqueta}.json`, '--tag', 'buena-' + etiqueta, '--tag', 'de-' + id],
  { entrada: JSON.stringify({ etiqueta, id, at: new Date().toISOString(), ...mas }) }).code === 0;

// Una copia de carpetas con su etiqueta. bien: false si falta algo.
export function respaldar(e, { etiqueta, rutas, excluir = [], si = false }) {
  const de = que => rutas.filter(r => comoEsta(r) === que), estan = de('está'), sin_conectar = de('sin conectar');
  // restic guarda un enlace como enlace, sin lo que hay detrás: no sirve de copia
  const perdidas = [...de('no está'), ...de('enlace').map(r => r + ' (es un enlace: pon la carpeta de verdad)')];
  if (!estan.length) throw new Fallo('ninguna de las rutas está (¿el SSD sin conectar?): no copio nada');
  // --group-by: la copia anterior con la que compara es la última de la etiqueta, aunque hoy falte el SSD
  const args = ['backup', '--json', ...(si ? [] : ['--dry-run']), '--tag', etiqueta, '--group-by', 'host,tags', ...excluir.flatMap(x => ['--exclude', x]), '--', ...estan];
  let r = correr(e, args);
  if (r.code === 3 && si) r = correr(e, args);   // un archivo que se fue mientras copiaba: la segunda pasada ya no lo busca
  const at = new Date().toISOString();
  if (r.code !== 0 && r.code !== 3) {
    const m = `restic backup terminó con ${r.code}: ` + motivo(r);
    if (si) apuntar(etiqueta, { at, bien: false, motivo: m });
    throw new Fallo(m);
  }
  const s = r.resumen;
  const sin_leer = r.code === 3 ? [...new Set(jsons(r.err).filter(x => x.message_type === 'error').map(x => String(x.item || (x.error || {}).message || '?')))] : [];
  const id = String(s.snapshot_id || ''), n = s.total_files_processed || 0;
  const nada = !n || (si && !id);
  let marcada = true;
  if (si && r.code === 0 && !perdidas.length && !nada) marcada = marcar(e, etiqueta, id);
  const bien = r.code === 0 && !perdidas.length && !nada && marcada;
  const res = { [si ? 'copia' : 'haria']: { ...(si ? { id: id.slice(0, 8) || '?' } : {}), etiqueta, archivos: n, ocupan: gb(s.total_bytes_processed || 0),
    nuevos: (s.files_new || 0) + (s.files_changed || 0), [si ? 'subido' : 'subiria']: gb(s.data_added_packed || s.data_added || 0) },
  ...(sin_conectar.length ? { sin_conectar } : {}),
  ...(perdidas.length ? { no_estan: perdidas } : {}),
  ...(r.code === 3 ? { sin_leer: sin_leer.length > 10 ? [...sin_leer.slice(0, 10), `y ${sin_leer.length - 10} más`] : sin_leer, cuantos_sin_leer: sin_leer.length } : {}) };
  if (!bien) res.aviso = 'copia a medias: ' + [r.code === 3 ? `no se pudieron leer ${sin_leer.length || 'algunos'} archivos` : '', perdidas.length ? `no están ${perdidas.length} de las carpetas` : '', nada ? 'restic no guardó ningún archivo' : '', marcada ? '' : 'no pude dejar su marca de entera'].filter(Boolean).join(' y ');
  // Con las mismas carpetas y menos de la mitad de archivos: la copia vale (las de antes siguen), pero algo se vació o cambió de sitio
  const antes = (leerApuntado()[etiqueta] || {}).buena;
  if (bien && antes && JSON.stringify(antes.rutas) === JSON.stringify(estan) && n < antes.archivos / 2) res.aviso = `esta copia lleva menos de la mitad de archivos que la anterior (${n} de ${antes.archivos})`;
  if (si) {
    const hecho = { at, id, archivos: n, bytes: s.total_bytes_processed || 0, rutas: estan, sin_conectar };
    if (bien) apuntar(etiqueta, { at, bien: true }, hecho);
    else apuntar(etiqueta, { at, bien: false, motivo: res.aviso, sin_leer: sin_leer.slice(0, 500), no_estan: perdidas, id });
  } else res.siguiente = 'repite con --si para copiar';
  return { ...res, bien };
}

const sha = f => new Promise((ok, mal) => { const h = createHash('sha256'); createReadStream(f).on('data', d => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', mal); });
// SHA-256 de lo que da `restic dump <copia> <ruta>`, sin guardarlo en el disco.
const shaDump = (e, id, ruta) => new Promise((ok, mal) => {
  const p = spawn(restic(), ['dump', ...e.ssh, id, ruta], { env: e.env, stdio: ['ignore', 'pipe', 'ignore'] });
  const h = createHash('sha256'); let n = 0;
  p.stdout.on('data', d => { n += d.length; h.update(d); });
  p.on('error', () => mal(new Fallo('restic no arrancó')));
  p.on('close', c => (c === 0 ? ok({ sha: h.digest('hex'), n }) : mal(new Fallo(`restic dump terminó con ${c}`))));
});

// La carpeta base del repo, también desde un worktree: la de su .git común.
function base() {
  const r = spawnSync('git', ['-C', AQUI, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' });
  const d = r.status === 0 ? r.stdout.trim() : '';
  if (!d.endsWith('/.git')) throw new Fallo('no encuentro la carpeta base del repo');
  return dirname(d);
}
const dominio = () => `gui/${userInfo().uid}`;
const launchctl = (...a) => { const r = spawnSync('launchctl', a, { encoding: 'utf8' }); if (r.error) throw new Fallo('launchctl no arrancó'); return r; };
// Fuera de un Mac (la máquina de la copia, la Action) no hay launchd: no está puesta
const programada = () => { const r = spawnSync('launchctl', ['print', `${dominio()}/${TAREA}`], { encoding: 'utf8' }); if (r.error && r.error.code !== 'ENOENT') throw new Fallo('launchctl no arrancó'); return r.status === 0; };
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plist = (guion, h, m) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${TAREA}</string>
<key>ProgramArguments</key><array><string>${xml(process.execPath)}</string><string>${xml(guion)}</string><string>noche</string></array>
<key>StartCalendarInterval</key><dict><key>Hour</key><integer>${h}</integer><key>Minute</key><integer>${m}</integer></dict>
<key>ProcessType</key><string>Background</string>
<key>StandardOutPath</key><string>${xml(join(REGISTRO(), 'tarea.log'))}</string>
<key>StandardErrorPath</key><string>${xml(join(REGISTRO(), 'tarea.log'))}</string>
</dict></plist>
`;
const dormir = ms => new Promise(ok => setTimeout(ok, ms));
const HERRAMIENTAS = { Fallo, correr, restic, tapar, motivo, marcar, gb, cuando, corto, copias, shaDump };   // lo que usan tools/copia-base.mjs y tools/copia-nube.mjs

// Dice en el servidor cuándo fue la última copia buena de este Mac (D-1012), con lo apuntado aquí: si una noche no llega, lo dice la
// siguiente. Solo la fecha, el identificador y los tamaños: ni una ruta. Nunca estropea la copia.
async function apuntarServidor(cual) {
  const b = (leerApuntado().mac || {}).buena;
  if (!b) return 'nada que apuntar';
  const datos = JSON.stringify({ id: String(b.id).slice(0, 8), archivos: +b.archivos || 0, bytes: +b.bytes || 0 });
  try {
    const [r] = await sqlDe(proyecto(cual), `select mesa.copia_apuntar('mac', '${new Date(b.at).toISOString()}'::timestamptz, '${datos}'::jsonb) as r`);
    return r && r.r && r.r.ok ? 'sí' : 'NO: la base no la aceptó';
  } catch (x) { return 'NO: ' + String(x && x.message).slice(0, 200); }
}

export const ORDENES = {
  estado(...op) {
    soloOpciones(op, ['--etiqueta=', '--todas']);
    const t = etiquetaDe(op), v = spawnSync(restic(), ['version'], { encoding: 'utf8' });
    const instalado = !v.error && v.status === 0 ? v.stdout.trim().split('\n')[0] : 'no está instalado';
    let cfg = null, hay = 'falta .claude/copia.json';
    try { cfg = configuracion(t); hay = NUBE.includes(t) ? 'el repositorio de la nube' : `${cfg.rutas.length} rutas (${cfg.rutas.filter(r => comoEsta(r) !== 'está').length} sin conectar), ${cfg.excluir.length} exclusiones`; } catch (x) { hay = x.message; }
    const secreto = NUBE.includes(t) ? 'COPIA_NUBE_CLAVE' : 'COPIA_CLAVE', k = clave(secreto), ap = leerApuntado()[t] || {}, puesta = programada();
    const res = { restic: instalado, archivo: hay, clave: k && k.length >= 20 ? 'sí (no se enseña)' : `falta ${secreto} en .env`, etiqueta: t,
      ...(cfg && cfg.llave ? { llave: existsSync(cfg.llave) ? 'sí' : 'falta la llave de la caja' } : {}),
      cada_noche: puesta ? 'puesta' : 'sin poner',
      ultima_buena: ap.buena ? `${cuando(ap.buena.at)} (${ap.buena.archivos} archivos, ${gb(ap.buena.bytes)}), según lo apuntado en este Mac` : 'ninguna apuntada en este Mac',
      ...(ap.intento && !ap.intento.bien ? { ultimo_intento: `${cuando(ap.intento.at)}: ${ap.intento.motivo}` } : {}) };
    if (!cfg || !(k && k.length >= 20) || instalado === 'no está instalado') return res;
    let l; try { l = copias(entorno(cfg), t); } catch (x) { return { ...res, copias: x.message, bien: false }; }
    const buenas = l.filter(x => x.buena), rutas = ARCHIVOS(t) ? [] : [...new Set([...(t === 'mac' ? cfg.rutas : []), ...l.flatMap(x => x.paths || [])])];   // las de la nube son carpetas de paso: no dicen nada
    const vieja = t === 'mac' && puesta && !(buenas[0] && Date.now() - Date.parse(buenas[0].time) < VIEJA);
    return { ...res, ultima_buena: buenas[0] ? `${cuando(buenas[0].time)} (${corto(buenas[0])})` : l.length ? 'ninguna: las que hay salieron a medias' : 'ninguna',
      copias: l.length ? (op.includes('--todas') ? l : l.slice(0, 3)).map(x => `${cuando(x.time)} (${corto(x)}, ${ARCHIVOS(t) ? ((x.summary || {}).total_files_processed || 0) + ' archivos' : (x.paths || []).length + ' rutas'})${x.buena ? '' : ' · A MEDIAS'}`) : `ninguna todavía con la etiqueta «${t}»`,
      ...(rutas.length ? { carpetas: rutas.map(p => { const c = buenas.find(x => (x.paths || []).some(q => nfc(q) === nfc(p))); return `${p} · ${c ? cuando(c.time) : 'nunca'}`; }) } : {}),
      ...(vieja ? { aviso: 'la tarea de cada noche está puesta, pero hace más de dos días de la última copia buena: mira ' + REGISTRO(), bien: false } : {}) };
  },
  iniciar(...op) {
    soloOpciones(op, ['--si', '--etiqueta=']);
    if (!op.includes('--si')) throw new Fallo('crear el repositorio, solo con --si (y una sola vez)');
    const cfg = configuracion(etiquetaDe(op));
    // La del repositorio de la nube no la escribe nadie a mano: se crea aquí una vez, en .env, que va en la copia de este Mac
    const nueva = cfg.secreto === 'COPIA_NUBE_CLAVE' && !clave(cfg.secreto);
    if (nueva) guardarEnv({ [cfg.secreto]: randomBytes(32).toString('base64url') });
    const e = entorno(cfg), r = correr(e, ['init']);
    if (r.code !== 0) throw new Fallo('restic init: ' + motivo(r));
    return { repositorio: 'creado y cifrado', ...(nueva ? { clave: `nueva, en .env (${cfg.secreto}), no se enseña` } : {}), dice: ultimas(r.dice) };
  },
  copiar(...op) {
    soloOpciones(op, ['--si', '--etiqueta=']);
    if (etiquetaDe(op) !== 'mac') throw new Fallo('`copiar` copia lo de este Mac (etiqueta «mac»); cada otro origen tiene su orden');
    const cfg = configuracion();
    if (op.includes('--si')) despierto();
    return respaldar(entorno(cfg), { etiqueta: 'mac', rutas: cfg.rutas, excluir: cfg.excluir, si: op.includes('--si') });
  },
  async comprobar(...op) {
    soloOpciones(op, ['--n=', '--etiqueta=']);
    const n = Math.max(1, Math.min(20, +opcion(op, 'n', '3') || 3)), t = etiquetaDe(op);
    const cfg = configuracion(t), e = entorno(cfg);
    // --no-lock: `check` cierra el repositorio entero y, si se corta, deja sin copia todas las noches siguientes
    const c = correr(e, ['check', '--no-lock']);
    const res = { check: c.code === 0 ? 'sin errores' : 'CON ERRORES: ' + ultimas(c.err + '\n' + c.dice).join(' · ').slice(0, 300), etiqueta: t };
    if (ARCHIVOS(t)) try { const v = await comprobarNube(HERRAMIENTAS, e, t, n); return { ...res, ...v, bien: c.code === 0 && v.bien }; } catch (x) { return { ...res, archivos: x.message, bien: false }; }
    let ultima, todos;
    try { ultima = copias(e, t).find(x => x.buena); if (!ultima) return { ...res, archivos: `ninguna copia buena con la etiqueta «${t}»`, bien: false }; todos = archivosDe(e, ultima.id); }
    catch (x) { return { ...res, archivos: x.message, bien: false }; }
    if (todos.some(x => x.path === '/' + VOLCADO)) {   // la base: entera, contra la huella que dejó al releerla
      let igual = false; try { const m = JSON.parse(correr(e, ['dump', '--no-lock', ultima.marca, `/buena-${t}.json`]).out), b = await shaDump(e, ultima.id, '/' + VOLCADO); igual = /^[0-9a-f]{64}$/.test(m.sha) && b.sha === m.sha && b.n === m.bytes; } catch { igual = false; }
      return { ...res, copia: cuando(ultima.time), archivos: [{ archivo: VOLCADO, igual }], bien: c.code === 0 && igual };
    }
    const nodos = todos.filter(x => x.type === 'file' && x.size <= TOPE);
    // solo los que siguen igual aquí (mismo tamaño y misma hora, al segundo): uno cambiado después no dice nada de la copia
    const iguales = nodos.filter(x => { try { const s = statSync(x.path); return s.isFile() && s.size === x.size && Math.abs(s.mtimeMs - Date.parse(x.mtime)) < 1000; } catch { return false; } });
    const elegidos = [];
    while (elegidos.length < n && iguales.length) elegidos.push(iguales.splice(Math.floor(Math.random() * iguales.length), 1)[0]);
    const vistos = [];
    for (const x of elegidos) {
      const [a, b] = await Promise.all([sha(x.path), shaDump(e, ultima.id, x.path).catch(err => ({ sha: null, error: err.message }))]);
      vistos.push({ archivo: x.path.split('/').slice(-2).join('/'), bytes: x.size, igual: b.sha === a && b.n === x.size });
    }
    const bien = c.code === 0 && vistos.length > 0 && vistos.every(v => v.igual);
    return { ...res, copia: cuando(ultima.time), archivos: vistos.length ? vistos : 'ningún archivo de la última copia sigue igual en este Mac', bien };
  },
  async restaurar(...op) {
    const [dest, ...mas] = op.filter(o => !o.startsWith('--')), si = op.includes('--si');
    soloOpciones(op.filter(o => o.startsWith('--')), ['--si', '--solo=', '--etiqueta=', '--copia=']);
    if (!dest || mas.length) throw new Fallo('di una carpeta de destino, nueva o vacía: restaurar <destino> [--solo=/carpeta] [--copia=<id>] [--si]');
    const destino = resolve(dest), t = etiquetaDe(op), pedida = opcion(op, 'copia', '');
    let solo = opcion(op, 'solo', '');
    if (op.some(o => o === '--solo=') || (solo && !ARCHIVOS(t) && !solo.startsWith('/'))) throw new Fallo('«--solo»: la ruta entera de una carpeta de la copia, como estaba en el Mac');
    if (op.some(o => o.startsWith('--copia=')) && !/^[0-9a-f]{8,64}$/.test(pedida)) throw new Fallo('«--copia»: el identificador de una copia (los da `estado --todas`)');
    solo = solo.length > 1 ? solo.replace(/\/+$/, '') : '';
    if (ARCHIVOS(t)) { if (si) despierto(); return restaurarNube(HERRAMIENTAS, entorno(configuracion(t)), { destino, etiqueta: t, solo, copia: pedida, si, MARCA, HOLGURA }); }
    let hay = null; try { hay = lstatSync(destino); } catch { /* nueva */ }
    if (hay && !hay.isDirectory()) throw new Fallo('el destino ya existe y no es una carpeta: no escribo encima');
    // Con algo dentro, solo si es esta misma vuelta, que se cortó: su marca dice de qué copia era
    let sigue = null;
    if (hay && readdirSync(destino).length) {
      try { sigue = JSON.parse(readFileSync(join(destino, MARCA), 'utf8')); } catch { sigue = null; }
      if (!sigue || typeof sigue.id !== 'string' || sigue.etiqueta !== t || sigue.solo !== nfc(solo) || (pedida && !sigue.id.startsWith(pedida))) throw new Fallo('el destino ya tiene algo dentro: no escribo encima. Di una carpeta nueva o vacía');
    }
    const cfg = configuracion(t), e = entorno(cfg), todas = copias(e, t), cual = sigue ? sigue.id : pedida;
    if (!todas.length) throw new Fallo(`ninguna copia con la etiqueta «${t}»`);
    // La última buena; con --solo, la última buena con archivos ahí: la de anoche puede ser sin el SSD, o de después de borrarla
    const van = cual ? todas.filter(c => c.id.startsWith(cual)) : todas.filter(c => c.buena && (!solo || (c.paths || []).some(p => dentro(solo, p) || dentro(p, solo))));
    if (cual && van.length !== 1) throw new Fallo('no hay una copia con ese identificador (los da `estado --todas`)');
    if (!cual && !todas.some(c => c.buena)) throw new Fallo('todas las copias salieron a medias: si aun así quieres una, --copia=<id> (los da `estado --todas`)');
    let una = null, nodos = [], raiz = solo;
    for (const c of van) {
      const l = archivosDe(e, c.id), n = l.filter(x => x.type === 'file' && (!solo || dentro(x.path, solo)));
      if (n.length) { una = c; nodos = n; if (solo) raiz = (l.find(x => nfc(x.path) === nfc(solo)) || { path: solo }).path; break; }   // la ruta como la guarda la copia
    }
    if (!una) throw new Fallo(solo ? 'ninguna copia buena tiene archivos en esa carpeta' : 'esa copia no tiene archivos');
    const bytes = nodos.reduce((s, x) => s + (x.size || 0), 0);
    const esta = x => { try { return statSync(join(destino, x.path)).size === x.size; } catch { return false; } };
    const quedan = sigue ? nodos.filter(x => !esta(x)).reduce((s, x) => s + (x.size || 0), 0) : bytes;
    let disco = destino; while (!existsSync(disco)) disco = dirname(disco);
    const f = statfsSync(disco), libre = f.bavail * f.bsize;
    const res = { copia: `${cuando(una.time)} (${corto(una)})`, etiqueta: t, archivos: nodos.length, ocupan: gb(bytes), libre: gb(libre), ...(sigue ? { sigue: `la vuelta que se cortó: faltan ${gb(quedan)}` } : {}) };
    if (!una.buena) res.aviso = 'esa copia salió a medias: le puede faltar algo';
    else if (!todas[0].buena) res.aviso = `hay una más nueva, del ${cuando(todas[0].time)} (${corto(todas[0])}), pero salió a medias`;
    const otras = [...new Set(todas.filter(c => c.buena).flatMap(c => c.paths || []))].filter(p => !(una.paths || []).includes(p));
    if (!solo && otras.length) res.no_lleva = otras.map(p => `${p} (la última, del ${cuando(todas.find(c => c.buena && (c.paths || []).includes(p)).time)}): tráela con --solo`);
    if (libre - quedan < HOLGURA) throw new Fallo(`no cabe con holgura: son ${gb(quedan)} y hay ${gb(libre)} libres (tienen que quedar ${gb(HOLGURA)})`);
    if (!si) return { traeria: res, siguiente: 'repite con --si para traerla' };
    despierto();
    mkdirSync(destino, { recursive: true, mode: 0o700 });
    writeFileSync(join(destino, MARCA), JSON.stringify({ id: una.id, etiqueta: t, solo: nfc(solo) }), { mode: 0o600 });
    const r = correr(e, ['restore', una.id, '--json', '--target', destino, '--verify', ...(solo ? ['--include', raiz.replace(/[\\*?[]/g, '\\$&')] : [])]);
    if (r.code !== 0) throw new Fallo(`restic restore terminó con ${r.code}; lo que haya bajado está en el destino y la misma orden sigue donde iba: ` + motivo(r));
    const faltan = nodos.filter(x => !esta(x)).length;
    if (!faltan) rmSync(join(destino, MARCA), { force: true });
    return { traido: res, en: destino, ...(faltan ? { aviso: `faltan ${faltan} archivos o no miden lo mismo` } : {}), bien: !faltan };
  },
  async programar(...op) {
    soloOpciones(op, ['--si', '--hora=']);
    const h = opcion(op, 'hora', '03:30').match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
    if (!h) throw new Fallo('«--hora»: de 00:00 a 23:59');
    entorno(configuracion());
    const guion = join(base(), 'tools', 'copia-fuera.mjs');
    if (!existsSync(guion) || !/^ {2}async noche\(/m.test(readFileSync(guion, 'utf8'))) throw new Fallo('la carpeta base del repo aún no lleva esta orden: primero, fusionar y ponerla al día');
    const res = { cada_noche: `${h[1].padStart(2, '0')}:${h[2]} (si el Mac duerme, al despertar)`, lanza: guion + ' noche', registro: REGISTRO() };
    if (!op.includes('--si')) return { haria: res, siguiente: 'repite con --si para dejarla puesta' };
    mkdirSync(REGISTRO(), { recursive: true, mode: 0o700 });
    mkdirSync(dirname(PLIST()), { recursive: true });
    if (programada()) launchctl('bootout', `${dominio()}/${TAREA}`);
    writeFileSync(PLIST(), plist(guion, +h[1], +h[2]), { mode: 0o644 });
    const r = launchctl('bootstrap', dominio(), PLIST());
    if (r.status !== 0 || !programada()) throw new Fallo('launchd no la aceptó: ' + String(r.stderr || '').trim().slice(0, 200));
    // Verla arrancar: si macOS no deja a node leer Documentos, muere antes de poder avisar de nada
    const f = join(REGISTRO(), 'arranque.json'), desde = Date.now(), leer = () => { try { const x = JSON.parse(readFileSync(f, 'utf8')); return x.at >= desde ? x : null; } catch { return null; } };
    launchctl('kickstart', `${dominio()}/${TAREA}`);
    let a = null; while (!(a = leer()) && Date.now() - desde < ARRANQUE()) await dormir(Math.min(500, ARRANQUE() / 4));
    avisar('Así te avisaré si una noche falla.');
    const permiso = 'Ajustes del Sistema → Privacidad y seguridad → Archivos y carpetas → node';
    if (!a) return { puesta: res, aviso: `la tarea no arrancó: lo más seguro, que macOS no deja a node leer Documentos (${permiso}). Lo que diga, en ${join(REGISTRO(), 'tarea.log')}`, bien: false };
    if (a.sin_permiso.length) return { puesta: res, aviso: `arrancó, pero macOS no la deja leer ${a.sin_permiso.join(', ')} (${permiso})`, bien: false };
    return { puesta: res, arranco: 'sí: ya está copiando', aviso_de_prueba: 'enviado: si no se ve, faltan los avisos de Editor de Scripts en Ajustes del Sistema → Notificaciones', bien: true };
  },
  desprogramar(...op) {
    soloOpciones(op, []);
    const estaba = programada() || existsSync(PLIST());
    if (programada()) launchctl('bootout', `${dominio()}/${TAREA}`);
    rmSync(PLIST(), { force: true });
    if (programada()) throw new Fallo('launchd no la soltó: sigue puesta');
    return { cada_noche: estaba ? 'quitada (las copias hechas se quedan)' : 'no estaba puesta' };
  },
  async noche(...op) {
    soloOpciones(op, []);
    mkdirSync(REGISTRO(), { recursive: true, mode: 0o700 });
    despierto();
    let r, mal = '', detalle = '', apunta = '';
    try {
      const cfg = configuracion(), e = entorno(cfg);
      apunta = cfg.apunta;
      // Para `programar`: que arrancó, y qué carpetas no la deja leer macOS (al mirarlas sale su ventana para permitirlo)
      const sin_permiso = cfg.rutas.filter(r => { if (comoEsta(r) !== 'está') return false; try { readdirSync(r); return false; } catch (x) { return x.code === 'EPERM' || x.code === 'EACCES'; } });
      writeFileSync(join(REGISTRO(), 'arranque.json'), JSON.stringify({ at: Date.now(), sin_permiso }), { mode: 0o600 });
      // Al despertar, la red tarda: hasta 15 intentos, uno por minuto. Sin repositorio (10), cerrado (11) o con otra clave (12), esperar no arregla nada
      let c; for (let i = 0; i < 15; i++) { if (i) await dormir(ESPERA()); c = correr(e, ['cat', 'config']); if ([0, 10, 11, 12].includes(c.code)) break; }
      if (c.code !== 0) { mal = c.code === 12 ? 'la clave no es la de la caja' : c.code === 10 ? 'no hay repositorio en la caja' : c.code === 11 ? 'la caja está cerrada por otra orden' : 'no llego a la caja (¿sin conexión?)'; detalle = motivo(c); }
      else { r = respaldar(e, { etiqueta: 'mac', rutas: cfg.rutas, excluir: cfg.excluir, si: true }); if (!r.bien) mal = r.aviso; }
    } catch (x) { mal = x instanceof Fallo ? x.message : 'falló: ' + (x && x.message); }
    if (mal && !r) apuntar('mac', { at: new Date().toISOString(), bien: false, motivo: mal });
    const apuntada = apunta ? await apuntarServidor(apunta) : '';
    appendFileSync(join(REGISTRO(), 'copia.log'), `${cuando(Date.now())} ${mal ? 'FALLO · ' + mal : 'bien'}${detalle ? ' · ' + detalle : ''}${apuntada ? ' · en el servidor: ' + apuntada : ''}${r ? ' · ' + JSON.stringify(r) : ''}\n`, { mode: 0o600 });
    // El aviso no lleva ni nombres de archivos ni lo que dice restic: eso, en el registro
    const di = mal || (r && r.aviso) || '';
    if (di) avisar(/^(copia a medias|esta copia lleva|no llego|la clave|la caja|no hay repo)/.test(di) ? di : 'No se ha hecho. Díselo a Claude.');
    return { noche: mal ? 'FALLO: ' + mal : 'bien', ...(apuntada ? { apuntada } : {}), ...(r || {}), bien: !mal };
  },
  async base(cual, ...op) {
    soloOpciones(op, ['--si']);
    if (!['pruebas', 'real'].includes(cual)) throw new Fallo('di qué base: base <pruebas|real> [--si]');
    const etiqueta = cual === 'real' ? 'base' : 'base-pruebas';
    if (!op.includes('--si')) return { haria: `volcar entera la base de ${cual} (solo lee), guardarla en la caja con la etiqueta «${etiqueta}», releerla y apuntarla en su servidor`, siguiente: 'repite con --si' };
    return copiarBase(HERRAMIENTAS, entorno(configuracion(etiqueta)), cual, etiqueta);
  },
  async 'volver-base'(...op) {
    soloOpciones(op, ['--si', '--copia=', '--de=']);
    const de = opcion(op, 'de', 'real'), pedida = opcion(op, 'copia', '');
    if (!['pruebas', 'real'].includes(de)) throw new Fallo('«--de»: real o pruebas');
    if (op.some(o => o.startsWith('--copia=')) && !/^[0-9a-f]{8,64}$/.test(pedida)) throw new Fallo('«--copia»: el identificador de una copia (los da `estado --etiqueta=base --todas`)');
    const etiqueta = de === 'real' ? 'base' : 'base-pruebas', e = entorno(configuracion(etiqueta));
    const van = copias(e, etiqueta).filter(c => c.buena && (!pedida || c.id.startsWith(pedida)));
    if (!van.length || (pedida && van.length !== 1)) throw new Fallo(pedida ? 'no hay una copia buena con ese identificador' : `ninguna copia buena con la etiqueta «${etiqueta}»`);
    return volverBase(HERRAMIENTAS, e, { copia: { ...van[0], etiqueta }, si: op.includes('--si') });
  },
  async nube(cual, ...op) {
    soloOpciones(op, ['--si']);
    if (!['pruebas', 'real'].includes(cual)) throw new Fallo('di de qué nube: nube <pruebas|real> [--si]');
    const etiqueta = cual === 'real' ? 'nube' : 'nube-pruebas';
    if (!op.includes('--si')) return { haria: `bajar los archivos de la nube de ${cual} que aún no están en la copia (solo lee), guardarlos en la caja con la etiqueta «${etiqueta}», releerlos de allí uno a uno y apuntarlos en su servidor`, siguiente: 'repite con --si' };
    return copiarNube(HERRAMIENTAS, entorno(configuracion(etiqueta)), cual, etiqueta);
  },
  async 'volver-archivos'(...op) {
    const [dir, ...mas] = op.filter(o => !o.startsWith('--'));
    soloOpciones(op.filter(o => o.startsWith('--')), ['--si']);
    if (!dir || mas.length) throw new Fallo('di la carpeta que trajo `restaurar --etiqueta=nube`: volver-archivos <carpeta> [--si]');
    if (op.includes('--si')) despierto();
    const { volverArchivos } = await import('./copia-nube-vuelta.mjs');
    return volverArchivos({ Fallo, gb }, resolve(dir), op.includes('--si'));
  },
  async maquina(...op) {
    const cfg = configuracion('base');   // comprueba el archivo; la máquina necesita además lo suyo
    const { maquina } = await import('./copia-maquina.mjs');
    return maquina({ Fallo, nube: { ...cfg.nube, repositorio: cfg.repositorio }, op });
  },
};

const lanzado = () => { try { return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href; } catch { return false; } };   // también por un enlace
if (lanzado()) {
  const [orden, ...args] = process.argv.slice(2);
  const f = Object.hasOwn(ORDENES, orden || '') ? ORDENES[orden] : null;
  if (!f) { console.log('Órdenes: ' + Object.keys(ORDENES).join(', ') + ' (ver la cabecera de tools/copia-fuera.mjs)'); process.exit(orden ? 1 : 0); }
  Promise.resolve().then(() => f(...args)).then(r => { console.log(JSON.stringify(r, null, 2)); if (r && r.bien === false) process.exit(r.salida || 1); })
    .catch(e => { console.error(e instanceof Fallo || (e && e.constructor && e.constructor.name === 'Fallo') ? e.message : 'falló: ' + (e && e.message)); process.exit(1); });
}
