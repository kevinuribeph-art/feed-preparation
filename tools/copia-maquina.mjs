// La máquina de la copia en Fly.io (D-1017), desde este Mac: node tools/copia-fuera.mjs maquina [ver|poner|volver] …
// La crea y la pone al día con lo que hay en git (nunca con lo que hay en la carpeta) y le pasa sus secretos por la entrada de `fly`,
// sin enseñarlos ni ponerlos en un argumento; `poner` quita los que ya no toquen. Necesita la sesión de Fly de Kevin (`fly auth login`, y al acabar `fly auth logout`).
// En .claude/copia.json, dentro de «nube»: "app" (la aplicación), "llave" (la llave que solo añade) y "conocidos" (la huella del
// servidor de la caja, como en known_hosts). La usa solo tools/copia-fuera.mjs.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { clave } from './web.mjs';

// Todo lo que entra en la imagen, archivo a archivo
export const LLEVA = ['fly-copia/Dockerfile', 'fly-copia/entrar.sh', 'fly-copia/supabase-raiz-2021.crt', 'tools/copia-fuera.mjs', 'tools/copia-base.mjs', 'tools/copia-nube.mjs', 'tools/web.mjs', 'tools/correo.mjs'];
const DE_LA_VUELTA = ['SUPABASE_ENSAYO_REF', 'SUPABASE_ENSAYO_CLAVE'];
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), NOMBRE = 'copia-base', REGION = 'fra';

export function maquina({ Fallo, nube, op }) {
  const que = op.find(x => !x.startsWith('--')) || 'ver', cual = op.filter(x => !x.startsWith('--'))[1] || '', si = op.includes('--si');
  if (!['ver', 'poner', 'volver'].includes(que) || (que !== 'ver' && !['pruebas', 'real'].includes(cual)) || op.some(x => x.startsWith('--') && x !== '--si')) throw new Fallo('maquina ver · maquina poner <pruebas|real> [--si] · maquina volver <pruebas|real> [--si]');
  const m = String(nube.repositorio || '').match(/^sftp:([^@:\/\s]+@[^:\/\s]+):/), falta = [];
  if (!m) falta.push('«nube.repositorio» (sftp:usuario@host:carpeta)');
  if (!/^[a-z][a-z0-9-]{2,40}$/.test(nube.app || '')) falta.push('«nube.app»');
  if (falta.length) throw new Fallo('falta en .claude/copia.json: ' + falta.join(', '));
  const secreto = n => { const v = clave(n); if (!v) throw new Fallo(`falta ${n} en .env`); return v; };
  const b64 = (n, f) => { if (typeof f !== 'string' || !f.startsWith('/') || !existsSync(f)) throw new Fallo(`falta «nube.${n}» en .claude/copia.json, o su archivo`); return readFileSync(f).toString('base64'); };
  const P = cual === 'real' ? ['SUPABASE_REF', 'COPIA_BASE_REAL_CLAVE'] : ['SUPABASE_PRUEBAS_REF', 'COPIA_BASE_PRUEBAS_CLAVE'];
  if (que === 'poner') P.push(cual === 'real' ? 'COPIA_ARCHIVOS_REAL_LLAVE' : 'COPIA_ARCHIVOS_PRUEBAS_LLAVE');   // con la que se leen los archivos (D-1083)
  const dentro = () => ({ COPIA_NUBE_CLAVE: secreto('COPIA_NUBE_CLAVE'), COPIA_CAJA: m[1], COPIA_LLAVE_B64: b64('llave', nube.llave), COPIA_CONOCIDOS_B64: b64('conocidos', nube.conocidos), ...Object.fromEntries(P.map(k => [k, secreto(k)])),
    ...(que === 'volver' ? Object.fromEntries(['SUPABASE_REF', 'SUPABASE_PRUEBAS_REF', ...DE_LA_VUELTA].map(k => [k, secreto(k)])) : {}) });
  let tapo = [];
  const tapar = t => tapo.reduce((s, x) => (x.length > 5 ? s.split(x).join('[…]') : s), String(t || ''));
  const fly = [...(process.env.PATH || '').split(delimiter), join(homedir(), '.local', 'bin')].filter(Boolean).map(d => join(d, 'fly')).find(existsSync);
  if (!fly) throw new Fallo('fly no está instalado');
  const corre = (args, { entrada, puede = false, cwd } = {}) => {
    const r = spawnSync(fly, args, { encoding: 'utf8', cwd, input: entrada === undefined ? '' : entrada, maxBuffer: 32 << 20, timeout: 15 * 60000 });
    if (r.status !== 0 && !puede) throw new Fallo(`fly ${args.slice(0, 2).join(' ')} falló: ` + tapar((r.stderr || '') + (r.error ? r.error.message : '')).trim().split('\n').slice(-4).join(' · ').slice(0, 500));
    return r;
  };
  const lista = () => { const r = corre(['machine', 'list', '-a', nube.app, '--json'], { puede: true }); if (r.status !== 0) return null; try { return JSON.parse(r.stdout || '[]') || []; } catch { return null; } };
  if (corre(['auth', 'whoami'], { puede: true }).status !== 0) throw new Fallo('sin sesión de Fly: Kevin tiene que hacer `fly auth login` en la Terminal');
  if (que === 'ver') {
    const l = lista();
    return { aplicacion: l ? 'está' : 'no está', maquinas: (l || []).map(x => ({ nombre: x.name, estado: x.state, cada: (x.config || {}).schedule || 'nunca', orden: (((x.config || {}).init || {}).cmd || []).join(' '), region: x.region, puertos: ((x.config || {}).services || []).length })) };
  }
  if (!si) return { haria: [`en Fly, en la aplicación «${nube.app}» (${REGION}), sin puertos ni dirección pública`, que === 'poner' ? `una máquina que cada día copia la base y los archivos de ${cual} y se apaga (se lanza ya una vez)` : `una máquina de un solo uso que devuelve la última copia de ${cual} al proyecto vacío de SUPABASE_ENSAYO_REF y se borra sola`,
    'sus secretos: la clave del repositorio de la nube, la llave que solo añade y la contraseña del usuario que solo lee' + (que === 'volver' ? ', y la del proyecto vacío' : ', y la llave con la que se leen los archivos')], siguiente: 'repite con --si (con el OK de Kevin)' };
  const S = dentro();
  if (que === 'volver' && [S.SUPABASE_REF, S.SUPABASE_PRUEBAS_REF].includes(S.SUPABASE_ENSAYO_REF)) throw new Fallo('SUPABASE_ENSAYO_REF es el real o el de pruebas: solo se vuelve a un proyecto nuevo y vacío');
  tapo = [...Object.values(S), ...m[1].split('@')];
  const dir = mkdtempSync(join(tmpdir(), 'maquina-'));
  try {
    const a = spawnSync('git', ['-C', RAIZ, 'archive', '--format=tar', 'HEAD', ...LLEVA], { maxBuffer: 32 << 20 });
    if (a.status !== 0) throw new Fallo('git archive falló: ¿está todo en un commit?');
    mkdirSync(join(dir, 'c')); if (spawnSync('tar', ['-x', '-C', join(dir, 'c')], { input: a.stdout }).status !== 0) throw new Fallo('no pude preparar lo que va en la imagen');
    if (!lista()) corre(['apps', 'create', nube.app, ...(nube.org ? ['--org', nube.org] : ['--org', 'personal'])]);
    corre(['secrets', 'import', '--stage', '-a', nube.app], { entrada: Object.entries(S).map(([k, v]) => `${k}=${v}`).join('\n') + '\n' });
    // Lo que sobre de otra vez (la contraseña del proyecto devuelto, la de la otra base) no se queda en la máquina de cada día
    if (que === 'poner') {
      const hay = JSON.parse(corre(['secrets', 'list', '-a', nube.app, '--json']).stdout || '[]') || [], sobran = hay.map(x => x.name || x.Name || '').filter(k => /^[A-Z0-9_]+$/.test(k) && !Object.hasOwn(S, k));
      if (sobran.length) corre(['secrets', 'unset', '--stage', '-a', nube.app, ...sobran]);
    }
    // `fly` construye con lo que hay en la carpeta desde la que se le llama, no con la del Dockerfile: se le llama desde la preparada
    const desde = { cwd: join(dir, 'c') };
    const imagen = ['--dockerfile', join(dir, 'c', 'fly-copia', 'Dockerfile'), '--build-depot=false'], talla = ['--region', REGION, '--vm-size', 'shared-cpu-1x', '--vm-memory', '512', '--restart', 'no', '--skip-dns-registration', '--detach'];
    const orden = que === 'poner' ? ['dia', cual, '--si'] : ['volver-base', '--de=' + cual, '--si'], ya = que === 'poner' ? (lista() || []).find(x => x.name === NOMBRE) : null;
    if (ya) {
      corre(['machine', 'update', ya.id, '-a', nube.app, ...imagen, '--command', orden.join(' '), '--schedule', 'daily', '--yes'], desde);
      // A una máquina parada, `update` la deja parada hasta mañana: se lanza ya, que es cuando se ve si va bien
      const va = (lista() || []).find(x => x.id === ya.id); if (!va || !/^start/.test(va.state)) corre(['machine', 'start', ya.id, '-a', nube.app]);
    }
    else corre(['machine', 'run', '.', '-a', nube.app, '--name', que === 'poner' ? NOMBRE : 'vuelta', ...(que === 'poner' ? ['--schedule', 'daily'] : ['--rm']), ...talla, ...imagen, '--', ...orden], desde);
    // Va lo que hay en el commit, no lo que haya sin guardar en la carpeta: se dice cuál es y si había algo a medias
    const g = (...x) => String(spawnSync('git', ['-C', RAIZ, ...x], { encoding: 'utf8' }).stdout || '').trim();
    return { [que === 'poner' ? 'puesta' : 'lanzada']: orden.join(' '), aplicacion: nube.app, commit: g('rev-parse', '--short', 'HEAD') + (g('status', '--porcelain', '--', ...LLEVA) ? ' (hay cambios sin guardar que NO van)' : ''), siguiente: `mira cómo acaba: fly logs -a ${nube.app} --no-tail` + (que === 'volver' ? '; al acabar, «maquina poner» quita de Fly la contraseña de ese proyecto' : '') };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
