#!/usr/bin/env node
// La copia fuera de casa (D-484): restic, que cifra en este Mac antes de que nada salga, a un repositorio que no está en esta casa
// (la Storage Box de Hetzner, por SFTP). Node 18+, sin dependencias; necesita `restic` instalado (con el OK de Kevin y su huella).
// Lo que copia y adónde, fuera de git (el repo es público): `.claude/copia.json` →
//   { "repositorio": "sftp:usuario@host:/carpeta", "rutas": ["/ruta/que/se/copia", …], "excluir": ["patrón de restic", …] }
// (COPIA_ARCHIVO en el entorno, otro archivo: para las pruebas). La contraseña del repositorio: COPIA_CLAVE en .env, nunca se
// imprime y llega a restic por RESTIC_PASSWORD. Sin ella la copia no se puede leer: Kevin la guarda también en su app Contraseñas.
// Órdenes:
//   node tools/copia-fuera.mjs estado              restic, el archivo, si está la clave y las tres últimas copias (solo lee)
//   node tools/copia-fuera.mjs iniciar --si        crea el repositorio cifrado (una sola vez)
//   node tools/copia-fuera.mjs copiar [--si]       sin --si, lo que copiaría (restic --dry-run); con --si, la copia. Una ruta que
//                                                  no está (el SSD sin conectar) se dice y se copia lo demás
//   node tools/copia-fuera.mjs comprobar [--n=3]   `restic check` y, de la última copia, N archivos al azar que siguen igual en este
//                                                  Mac: los baja del repositorio y compara su SHA-256 con el de aquí. Sale con 1 si algo
//                                                  no cuadra
// Nunca borra nada del repositorio (ni `forget` ni `prune`): eso, solo si Kevin lo pide y a mano. Su prueba: tests/copia-fuera.mjs.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { clave } from './web.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const TOPE = 200 * 1024 * 1024;                // un archivo de más de 200 MB no se baja para comprobarlo
export class Fallo extends Error {}

// El archivo de la copia: COPIA_ARCHIVO o `.claude/copia.json`, subiendo carpetas desde el repo (vale desde un worktree).
export function configuracion() {
  let f = process.env.COPIA_ARCHIVO || '';
  if (!f) {
    let d = join(AQUI, '..');
    for (let i = 0; i < 5 && !f; i++) { const x = join(d, '.claude', 'copia.json'); if (existsSync(x)) f = x; d = join(d, '..'); }
  }
  if (!f || !existsSync(f)) throw new Fallo('falta .claude/copia.json (fuera de git): {"repositorio": "sftp:…", "rutas": [ … ], "excluir": [ … ]}');
  let c; try { c = JSON.parse(readFileSync(f, 'utf8')); } catch { throw new Fallo('.claude/copia.json no es JSON'); }
  if (typeof c.repositorio !== 'string' || !/^(sftp:|rest:|s3:|b2:|\/)[^\s'"`$;|&<>]{2,300}$/.test(c.repositorio))
    throw new Fallo('«repositorio»: una dirección de restic (sftp:usuario@host:/carpeta, …) sin espacios');
  const rutas = Array.isArray(c.rutas) ? c.rutas : [];
  if (!rutas.length || rutas.length > 50 || rutas.some(r => typeof r !== 'string' || !r.startsWith('/') || /[\r\n\0]/.test(r)))
    throw new Fallo('«rutas»: de 1 a 50 rutas absolutas');
  const excluir = Array.isArray(c.excluir) ? c.excluir : [];
  if (excluir.length > 100 || excluir.some(e => typeof e !== 'string' || !e || /[\r\n\0]/.test(e))) throw new Fallo('«excluir»: hasta 100 patrones');
  return { repositorio: c.repositorio, rutas, excluir };
}

const restic = () => process.env.RESTIC || 'restic';
function entorno(cfg) {
  const k = clave('COPIA_CLAVE');
  if (!k || k.length < 20) throw new Fallo('falta COPIA_CLAVE en .env (20 caracteres como mínimo; guárdala también en Contraseñas)');
  return { k, env: { ...process.env, RESTIC_REPOSITORY: cfg.repositorio, RESTIC_PASSWORD: k, RESTIC_PROGRESS_FPS: '0.2' } };
}
// Lo que dice restic, sin la clave (por si un día la repite) ni el repositorio entero.
const tapar = (t, e) => String(t || '').split(e.k).join('[clave]').split(e.env.RESTIC_REPOSITORY).join('[repositorio]');
function correr(e, args, { tope = 64 << 20 } = {}) {
  const r = spawnSync(restic(), args, { env: e.env, encoding: 'utf8', maxBuffer: tope });
  if (r.error) throw new Fallo(r.error.code === 'ENOENT' ? 'restic no está instalado' : 'restic no arrancó');
  return { code: r.status, out: tapar(r.stdout, e), err: tapar(r.stderr, e) };
}
const ultimas = s => s.split('\n').map(x => x.trim()).filter(Boolean).slice(-6);

const sha = f => new Promise((ok, mal) => { const h = createHash('sha256'); createReadStream(f).on('data', d => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', mal); });
// SHA-256 de lo que da `restic dump latest <ruta>`, sin guardarlo en el disco.
const shaDump = (e, ruta) => new Promise((ok, mal) => {
  const p = spawn(restic(), ['dump', 'latest', ruta], { env: e.env });
  const h = createHash('sha256'); let n = 0;
  p.stdout.on('data', d => { n += d.length; h.update(d); });
  p.on('error', () => mal(new Fallo('restic no arrancó')));
  p.on('close', c => (c === 0 ? ok({ sha: h.digest('hex'), n }) : mal(new Fallo(`restic dump terminó con ${c}`))));
});

export const ORDENES = {
  estado() {
    const v = spawnSync(restic(), ['version'], { encoding: 'utf8' });
    const instalado = !v.error && v.status === 0 ? v.stdout.trim().split('\n')[0] : 'no está instalado';
    let cfg = null, hay = 'falta .claude/copia.json';
    try { cfg = configuracion(); hay = `${cfg.rutas.length} rutas (${cfg.rutas.filter(r => !existsSync(r)).length} sin conectar), ${cfg.excluir.length} exclusiones`; } catch (x) { hay = x.message; }
    const k = clave('COPIA_CLAVE');
    const res = { restic: instalado, archivo: hay, clave: k && k.length >= 20 ? 'sí (no se enseña)' : 'falta COPIA_CLAVE en .env' };
    if (!cfg || !(k && k.length >= 20) || instalado === 'no está instalado') return res;
    const e = entorno(cfg), s = correr(e, ['snapshots', '--json', '--latest', '3']);
    if (s.code !== 0) return { ...res, copias: 'no se pudo leer el repositorio: ' + ultimas(s.err).join(' · ').slice(0, 300) };
    let l = []; try { l = JSON.parse(s.out || '[]'); } catch { l = []; }
    return { ...res, copias: l.length ? l.map(x => `${String(x.time || '').slice(0, 16).replace('T', ' ')} (${x.short_id || '?'}, ${(x.paths || []).length} rutas)`) : 'ninguna todavía' };
  },
  iniciar(...op) {
    if (!op.includes('--si')) throw new Fallo('crear el repositorio, solo con --si (y una sola vez)');
    const cfg = configuracion(), e = entorno(cfg), r = correr(e, ['init']);
    if (r.code !== 0) throw new Fallo('restic init: ' + ultimas(r.err).join(' · ').slice(0, 300));
    return { repositorio: 'creado y cifrado', dice: ultimas(r.out) };
  },
  copiar(...op) {
    const cfg = configuracion(), e = entorno(cfg), si = op.includes('--si');
    const estan = cfg.rutas.filter(r => existsSync(r)), faltan = cfg.rutas.filter(r => !existsSync(r));
    if (!estan.length) throw new Fallo('ninguna de las rutas está (¿el SSD sin conectar?): no copio nada');
    const args = ['backup', ...(si ? [] : ['--dry-run']), ...cfg.excluir.flatMap(x => ['--exclude', x]), '--', ...estan];
    const r = correr(e, args);
    if (r.code !== 0 && r.code !== 3) throw new Fallo(`restic backup terminó con ${r.code}: ` + ultimas(r.err).join(' · ').slice(0, 300));
    return { [si ? 'copia' : 'haria']: ultimas(r.out), ...(r.code === 3 ? { aviso: 'algún archivo no se pudo leer (restic lo dice arriba)' } : {}),
      ...(faltan.length ? { sin_conectar: faltan } : {}), ...(si ? {} : { siguiente: 'repite con --si para copiar' }) };
  },
  async comprobar(...op) {
    const n = Math.max(1, Math.min(20, +((op.find(x => x.startsWith('--n=')) || '--n=3').slice(4)) || 3));
    const cfg = configuracion(), e = entorno(cfg);
    const c = correr(e, ['check']);
    const res = { check: c.code === 0 ? 'sin errores' : 'CON ERRORES: ' + ultimas(c.err + '\n' + c.out).join(' · ').slice(0, 300) };
    const l = correr(e, ['ls', 'latest', '--json'], { tope: 512 << 20 });
    if (l.code !== 0) return { ...res, archivos: 'no se pudo leer la última copia', bien: false };
    const nodos = l.out.split('\n').map(x => { try { return JSON.parse(x); } catch { return null; } })
      .filter(x => x && x.type === 'file' && typeof x.path === 'string' && x.size <= TOPE);
    // solo los que siguen igual aquí (mismo tamaño y misma hora, al segundo): uno cambiado después no dice nada de la copia
    const iguales = nodos.filter(x => { try { const s = statSync(x.path); return s.isFile() && s.size === x.size && Math.abs(s.mtimeMs - Date.parse(x.mtime)) < 1000; } catch { return false; } });
    const elegidos = [];
    while (elegidos.length < n && iguales.length) elegidos.push(iguales.splice(Math.floor(Math.random() * iguales.length), 1)[0]);
    const vistos = [];
    for (const x of elegidos) {
      const [a, b] = await Promise.all([sha(x.path), shaDump(e, x.path).catch(err => ({ sha: null, error: err.message }))]);
      vistos.push({ archivo: x.path.split('/').slice(-2).join('/'), bytes: x.size, igual: b.sha === a && b.n === x.size });
    }
    const bien = c.code === 0 && vistos.length > 0 && vistos.every(v => v.igual);
    return { ...res, archivos: vistos.length ? vistos : 'ningún archivo de la última copia sigue igual en este Mac', bien };
  },
};

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [orden, ...args] = process.argv.slice(2);
  const f = ORDENES[orden];
  if (!f) { console.log('Órdenes: ' + Object.keys(ORDENES).join(', ') + ' (ver la cabecera de tools/copia-fuera.mjs)'); process.exit(orden ? 1 : 0); }
  Promise.resolve().then(() => f(...args)).then(r => { console.log(JSON.stringify(r, null, 2)); if (r && r.bien === false) process.exit(1); })
    .catch(e => { console.error(e instanceof Fallo || (e && e.constructor && e.constructor.name === 'Fallo') ? e.message : 'falló: ' + (e && e.message)); process.exit(1); });
}
