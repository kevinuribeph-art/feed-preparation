// Los archivos de la nube en la copia de fuera de casa (D-1082 a D-1088): bajar lo que aún no está, guardarlo cifrado, volver a leerlo
// de la caja y apuntarlo; comprobar unos al azar; y traerlos todos de vuelta. Lo usa tools/copia-fuera.mjs (`nube`, y `comprobar` y
// `restaurar` con --etiqueta=nube). `nube` corre en la máquina de la copia (fly-copia/), que tiene `psql`. Node 18+, sin dependencias.
//   · Qué falta lo dice la base: los archivos de los cuatro almacenes que no están en `mesa.espejo`, o que han cambiado desde entonces.
//   · Los bytes se bajan con enlaces de solo lectura que firma la función `copia-archivos` (D-1083). Este archivo solo sabe pedir esos
//     enlaces y bajar: ni sube, ni cambia, ni borra nada de la nube. Lo que devuelve archivos a un proyecto nuevo es otro archivo,
//     tools/copia-nube-vuelta.mjs, que la máquina no lleva.
//   · Va por tandas, porque el disco de la máquina es pequeño: cada tanda es una copia de restic con la etiqueta `nube` y, dentro, las
//     rutas de la nube tal cual (`/originales/<huella>.jpg`). Una tanda solo cuenta si, traída de vuelta de la caja, cada archivo tiene la
//     huella con la que se bajó; entonces deja su marca (`buena-nube`), con la lista entera de lo que lleva, que también se relee, y se
//     apunta en el espejo. Releer es con --no-cache: sin él, restic contesta con lo que se guardó aquí al copiar, y no con lo de la caja.
//   · Así la copia se entiende sola, sin la base: la vuelta junta todas las tandas y comprueba cada archivo contra esas listas.
//   · En `originales` y en `mesa` el nombre es la huella de los bytes: uno que no cuadra no se copia, se dice, y el día no cuenta como
//     bueno hasta que se mire (la guardia avisa a los 3 días de la última buena, D-1013; antes de la primera no hay de qué avisar).
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, statfsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { clave } from './web.mjs';
import { conPg, conexion, comilla, psql } from './copia-base.mjs';

export const ALMACENES = ['originales', 'mesa', 'facturas', 'finanzas'];   // los mismos que la función y `mesa.copia_espejo` (D-1082)
const DE_HUELLA = ['originales', 'mesa'];          // en estos, el nombre del archivo es la huella de sus bytes
const TANDA = () => +(process.env.COPIA_TANDA || 1.2e9), CUANTOS = 400;   // lo más que lleva una tanda
const HUECO = 1e9;                                 // lo que tiene que quedar libre en el disco además de la tanda
const JUNTOS = 4, FIRMA = 40, ESPEJO = 500;        // bajadas a la vez, enlaces por petición y archivos por apunte
const SEGUIDOS = 8;                                // tantos fallos seguidos no son de un archivo: se espera, y si siguen, el almacén no va
const ESPERA = () => +(process.env.COPIA_ESPERA_MS || 2000);
const dormir = ms => new Promise(ok => setTimeout(ok, ms));
const CORTE = 15 * 60000;                          // un archivo que tarda más, cortado

// La misma regla que la función: sin subir de carpeta, sin trozos vacíos y sin nada que no sea texto. Es un nombre de archivo de este disco.
export const rutaBuena = r => typeof r === 'string' && r.length > 0 && r.length <= 1024 && !/[\u0000-\u001f\u007f\\]/.test(r) && r.split('/').every(x => x !== '' && x !== '.' && x !== '..' && Buffer.byteLength(x) <= 255);
// La huella que dice el nombre, en los almacenes donde el nombre es la huella; '' si no la dice (y entonces no vale), null si no toca
const delNombre = (almacen, ruta) => (DE_HUELLA.includes(almacen) ? (ruta.split('/').pop().match(/^([0-9a-f]{64})\.[a-z]+$/) || [])[1] || '' : null);
// Cómo se nombra un archivo en lo que se imprime: el almacén y el principio de su huella. Donde el nombre no es una huella puede decir de quién es
// (una factura): entonces, el principio de la huella de su ruta (`#…`), que basta para encontrarlo en la base
const corta = (almacen, ruta) => { const h = delNombre(almacen, ruta); return h ? `${almacen}/${h.slice(0, 12)}…` : `${almacen}/#${createHash('sha256').update(ruta).digest('hex').slice(0, 12)}`; };
// Lo que dice restic, sin la ruta de ningún archivo: de la primera en adelante, fuera (la carpeta puede ser un cliente)
const sinRuta = t => String(t).replace(/\/?\b(originales|mesa|facturas|finanzas)\/[\s\S]*$/, '$1/…');
const huella = f => new Promise((ok, mal) => { const h = createHash('sha256'); let n = 0; createReadStream(f).on('data', d => { n += d.length; h.update(d); }).on('end', () => ok({ sha: h.digest('hex'), n })).on('error', mal); });
const archivos = (dir, de = '') => readdirSync(join(dir, de), { withFileTypes: true }).flatMap(x => (x.isDirectory() ? archivos(dir, join(de, x.name)) : [join(de, x.name)]));

// Lo que hay en la nube y lo que falta en la copia. Solo lee. `visto`, la hora del archivo: con ella se apunta, y no otra.
export const listaSql = (almacenes = ALMACENES) => {
  const de = `o.bucket_id in (${almacenes.map(comilla).join(', ')})`, pesa = `case when o.metadata ->> 'size' ~ '^[0-9]{1,15}$' then (o.metadata ->> 'size')::bigint end`;
  return `select json_build_object('ahora', clock_timestamp(),
  'hay', (select count(*) from storage.objects o where ${de}), 'espejo', (select count(*) from mesa.espejo),
  'faltan', (select coalesce(json_agg(json_build_object('almacen', x.almacen, 'ruta', x.ruta, 'tam', x.tam, 'visto', x.visto) order by x.visto, x.almacen, x.ruta), '[]'::json) from (
    select o.bucket_id as almacen, o.name as ruta, ${pesa} as tam, o.updated_at as visto
      from storage.objects o left join mesa.espejo e on e.almacen = o.bucket_id and e.ruta = o.name
     where ${de} and (e.ruta is null or e.tam is distinct from ${pesa} or o.updated_at > e.copiado)) x))`;
};

// De dónde se baja: la función del proyecto y su llave. Para las pruebas, COPIA_ALMACEN_LOCAL=http://127.0.0.1:puerto, y ningún otro sitio.
function puerta(cual, ref, Fallo) {
  const K = `COPIA_ARCHIVOS_${cual === 'real' ? 'REAL' : 'PRUEBAS'}_LLAVE`, llave = clave(K), local = process.env.COPIA_ALMACEN_LOCAL || '';
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(llave)) throw new Fallo(`falta ${K}: antes, node tools/web.mjs copia-archivos ${cual}`);
  if (local && !/^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(local)) throw new Fallo('un almacén local, solo en 127.0.0.1');
  return { llave, url: local || `https://${ref}.supabase.co` };
}
const pedirEnlaces = async (p, l) => {
  const r = await fetch(`${p.url}/functions/v1/copia-archivos`, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
    headers: { 'Content-Type': 'application/json', 'x-copia-llave': p.llave }, body: JSON.stringify({ archivos: l.map(({ almacen, ruta }) => ({ almacen, ruta })) }) });
  const d = await r.json().catch(() => null);
  return r.ok && d && d.ok === true && Array.isArray(d.urls) && d.urls.length === l.length ? { urls: d.urls } : { mal: r.status, codigo: d && d.error && d.error.codigo };
};
// Un archivo, a su sitio, con su huella sacada de los bytes que llegan. Nunca de otra dirección que la de su enlace, ni más de lo que pesa.
async function bajar(p, url, x, destino) {
  if (typeof url !== 'string' || !url.startsWith(`${p.url}/storage/v1/object/sign/${x.almacen}/`)) return { motivo: url === null ? 'ya no está' : 'enlace raro', no_esta: url === null };
  const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(CORTE), headers: { 'Accept-Encoding': 'identity' } });
  if (!r.ok || !r.body) { await r.body?.cancel().catch(() => {}); return { motivo: `el almacén contestó ${r.status}`, suyo: r.status >= 400 && r.status < 500 && ![401, 403, 408, 429].includes(r.status) }; }   // `suyo`: es de este archivo, el almacén va
  const h = createHash('sha256'); let n = 0;
  mkdirSync(dirname(destino), { recursive: true, mode: 0o700 });
  await pipeline(Readable.fromWeb(r.body), async function* (trozos) { for await (const t of trozos) { n += t.length; if (n > x.tam) throw new Error('llega de más'); h.update(t); yield t; } }, createWriteStream(destino, { mode: 0o600 }));
  return n === x.tam ? { sha: h.digest('hex') } : { motivo: 'llegó cortado' };
}

// Baja una tanda a `dir`, cuatro a la vez. Cada archivo lo intenta tres veces; uno que no baja no para a los demás, y los que un intento no llegó
// a pedir van los primeros en el siguiente (si no, unos pocos malos al principio tapaban a los de detrás). `corta`: ninguno de un grupo entero bajó, así que no es cosa de un archivo; lo que ya había bajado se guarda igual.
async function bajarTanda(h, p, tanda, dir) {
  const bien = [], mal = [];
  for (let i = 0; i < tanda.length; i += FIRMA) {
    let quedan = tanda.slice(i, i + FIRMA), seguidos = 0;
    const antes = bien.length;
    for (let v = 0; v < 3 && quedan.length; v++) {
      if (v) await dormir(ESPERA() * 4 ** (v - 1));
      const e = await pedirEnlaces(p, quedan).catch(() => ({ mal: 'sin conexión' }));
      if (e.mal) { if (e.codigo === 'llave' || e.codigo === 'config') throw new h.Fallo(`la función de la copia no acepta la llave (${e.codigo}): node tools/web.mjs copia-archivos`); quedan.forEach(x => { x.motivo = `no dio los enlaces (${e.mal})`; }); continue; }
      const cola = quedan.map((x, n) => ({ x, url: e.urls[n] })), otra = [], sin = [];
      seguidos = 0;
      await Promise.all(Array.from({ length: JUNTOS }, async () => {
        for (let t; (t = cola.shift());) {
          if (seguidos >= SEGUIDOS) { sin.push(t.x); continue; }
          const f = join(dir, t.x.almacen, t.x.ruta), r = await bajar(p, t.url, t.x, f).catch(() => ({ motivo: 'se cortó' })), dice = delNombre(t.x.almacen, t.x.ruta);
          if (r.sha && (dice === null || dice === r.sha)) { seguidos = 0; bien.push({ ...t.x, sha: r.sha }); continue; }
          rmSync(f, { force: true });
          if (r.no_esta) { seguidos = 0; continue; }   // se borró entre la lista y ahora: la lista del final dirá si sigue
          if (r.sha) { seguidos = 0; t.x.motivo = 'NO ES el archivo que dice su nombre'; t.x.huella = true; } else { seguidos = r.suyo ? 0 : seguidos + 1; t.x.motivo = r.motivo; t.x.suyo = !!r.suyo; }
          otra.push(t.x);
        }
      }));
      quedan = [...sin, ...otra];
    }
    mal.push(...quedan);
    if (bien.length === antes && quedan.length >= SEGUIDOS && !quedan.some(x => x.huella || x.suyo)) return { bien, mal, corta: `el almacén no contesta (${(quedan.find(x => x.motivo) || {}).motivo}): lo que falta, en la próxima` };
  }
  return { bien, mal };
}

// La copia de los archivos. `h`: lo de tools/copia-fuera.mjs. Lo que se cortó a medias se queda sin apuntar y vuelve a salir en la siguiente.
export async function copiarNube(h, e0, cual, etiqueta) {
  const c = conexion(cual, h.Fallo), e = conPg(e0, c), p = puerta(cual, c.ref, h.Fallo);
  e.ocultar = [...e.ocultar, p.llave];
  const leer = () => { const x = JSON.parse(psql(h, e, listaSql()) || 'null'); if (!x || !Array.isArray(x.faltan) || !Number.isFinite(Date.parse(x.ahora))) throw new h.Fallo('la base no dio la lista de archivos'); return x; };
  const antes = leer(), empezo = Date.parse(antes.ahora);
  if (!antes.hay) throw new h.Fallo('en la nube no hay ni un archivo: no doy por buena una copia de nada');
  // Lo que el espejo da por copiado tiene que estar en la caja: si alguien la cambió o la vació, aquí se ve
  const guardados = h.copias(e, etiqueta).filter(x => x.buena).reduce((s, x) => s + ((x.summary || {}).total_files_processed || 0), 0);
  if (guardados < antes.espejo) throw new h.Fallo(`en la caja hay ${guardados} archivos y el servidor cree que hay ${antes.espejo}: no sigo. Hay que mirarlo antes`);
  const mal = antes.faltan.filter(x => !rutaBuena(x.ruta) || !Number.isInteger(x.tam)).map(x => ({ ...x, motivo: 'sin peso o con un nombre raro' }));
  const van = antes.faltan.filter(x => rutaBuena(x.ruta) && Number.isInteger(x.tam));
  const paso = mkdtempSync(join(process.env.COPIA_PASO || tmpdir(), 'copia-nube-')), hecho = { tandas: 0, archivos: 0, bytes: 0, subido: 0 };
  const fuera = s => { rmSync(paso, { recursive: true, force: true }); process.exit(s === 'SIGINT' ? 130 : 143); };
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, fuera);
  try {
    for (let i = 0; i < van.length;) {
      const f = statfsSync(paso), cabe = Math.min(TANDA(), f.bavail * f.bsize - HUECO), tanda = [];
      for (let b = 0; i < van.length && tanda.length < CUANTOS && (!tanda.length || b + van[i].tam <= cabe); i++) { tanda.push(van[i]); b += van[i].tam; }
      if (tanda[0].tam > f.bavail * f.bsize - HUECO) throw new h.Fallo('no queda sitio en el disco de paso para bajar un archivo');
      const baja = join(paso, 'baja'), vuelta = join(paso, 'vuelta');
      mkdirSync(baja, { mode: 0o700 });
      const r = await bajarTanda(h, p, tanda, baja);
      mal.push(...r.mal);
      if (r.bien.length) {
        const s = h.correr(e, ['backup', '--json', '--force', '--tag', etiqueta, '--host', 'nube', '--group-by', 'host,tags', '--', ...readdirSync(baja)], { cwd: baja });
        const id = String((s.resumen || {}).snapshot_id || '');
        if (s.code !== 0 || !/^[0-9a-f]{64}$/.test(id) || s.resumen.total_files_processed !== r.bien.length) throw new h.Fallo('la tanda no entró entera en la copia: ' + (sinRuta(h.motivo(s)) || 'restic no dijo cuánto guardó'));
        rmSync(baja, { recursive: true, force: true });
        // De la caja otra vez aquí, archivo a archivo: la huella tiene que ser la que se calculó al bajarlo
        const v = h.correr(e, ['restore', id, '--no-lock', '--no-cache', '--target', vuelta]);
        if (v.code !== 0) throw new h.Fallo('no se pudo releer lo guardado: ' + sinRuta(h.motivo(v)));
        for (const x of r.bien) { const y = await huella(join(vuelta, x.almacen, x.ruta)).catch(() => ({})); if (y.sha !== x.sha || y.n !== x.tam) throw new h.Fallo(`lo guardado no es lo que se bajó (${corta(x.almacen, x.ruta)}): la tanda no cuenta`); }
        const bytes = r.bien.reduce((n, x) => n + x.tam, 0), lista = r.bien.map(x => [`${x.almacen}/${x.ruta}`, x.tam, x.sha]);
        if (!h.marcar(e, etiqueta, id, { bytes, lista })) throw new h.Fallo('la tanda está en la caja, pero no pude dejar su marca: no cuenta');
        if (JSON.stringify(listaDe(h, e, etiqueta, id, ['--tag', `buena-${etiqueta},de-${id}`, 'latest'])) !== JSON.stringify(lista)) throw new h.Fallo('la tanda está en la caja, pero su marca no se lee bien: no cuenta');
        for (let n = 0; n < r.bien.length; n += ESPEJO) {
          const a = JSON.parse(psql(h, e, `begin read write;\nselect mesa.copia_espejo(${comilla(JSON.stringify(r.bien.slice(n, n + ESPEJO).map(({ almacen, ruta, tam, sha, visto }) => ({ almacen, ruta, tam, sha256: sha, visto }))))}::jsonb);\ncommit;`) || 'null');
          if (!a || a.ok !== true) throw new h.Fallo('el servidor no apuntó la tanda: se copiará otra vez');
          for (const x of a.no || []) if (!['no_esta', 'cambio'].includes(x.codigo)) mal.push({ ...x, motivo: `el servidor no lo apunta (${x.codigo})` });   // esos dos, los dirá la lista del final
        }
        hecho.tandas++; hecho.archivos += r.bien.length; hecho.bytes += bytes; hecho.subido += s.resumen.data_added_packed || 0;
        console.error(`tanda ${hecho.tandas}: ${r.bien.length} archivos, ${h.gb(bytes)} · van ${hecho.archivos} de ${van.length}`);
      }
      for (const d of [baja, vuelta]) rmSync(d, { recursive: true, force: true });
      if (r.corta) throw new h.Fallo(r.corta + (hecho.archivos ? ` (hoy sí han entrado ${hecho.archivos} archivos)` : ''));
    }
  } finally {
    for (const s of ['SIGINT', 'SIGTERM']) process.removeListener(s, fuera);
    rmSync(paso, { recursive: true, force: true });
  }
  // Buena: al volver a mirar no falta nada de lo que había al empezar. Lo que llegó mientras tanto entra en la siguiente
  const luego = leer(), quedan = luego.faltan.filter(x => !(Date.parse(x.visto) > empezo));
  const res = { copia: { etiqueta, tandas: hecho.tandas, archivos: hecho.archivos, ocupan: h.gb(hecho.bytes), subido: h.gb(hecho.subido) }, releida: hecho.tandas ? 'cada archivo, desde la caja' : 'nada nuevo que copiar', en_la_nube: luego.hay, en_la_copia: luego.espejo };
  if (quedan.length || mal.length) {
    const l = mal.length ? mal : quedan, otra = l.filter(x => x.huella).length;
    return { ...res, faltan: quedan.length, cuales: l.slice(0, 10).map(x => `${corta(x.almacen, x.ruta)}: ${x.motivo || 'sin copiar'}`), aviso: otra ? `${otra} archivos de la nube no son lo que dice su nombre: no se dan por copiados y hay que mirarlos` : `faltan ${quedan.length || mal.length} archivos por copiar`, apuntada: 'NO: faltan archivos', bien: false };
  }
  let a = null, y = null;
  for (let n = 0; n < 3 && !(a && a.ok); n++) try {
    if (n) await dormir(ESPERA() * 10);
    a = JSON.parse(psql(h, e, `begin read write;\nselect mesa.copia_apuntar('nube', ${comilla(new Date(empezo).toISOString())}::timestamptz, ${comilla(JSON.stringify({ archivos: luego.espejo, nuevos: hecho.archivos, bytes: hecho.bytes }))}::jsonb);\ncommit;`) || 'null');
  } catch (z) { y = z; }
  return a && a.ok ? { ...res, apuntada: 'sí', bien: true } : { ...res, apuntada: 'NO: ' + (a || !y ? 'la base no la aceptó' : y.message), bien: false, salida: 3 };
}

// La lista de una tanda, leída de su marca en la caja. null: no se lee, o no es la suya
function listaDe(h, e, etiqueta, id, marca) {
  let m = null; try { m = JSON.parse(h.correr(e, ['dump', '--no-lock', '--no-cache', ...marca, `/buena-${etiqueta}.json`]).out); } catch { m = null; }
  return m && m.id === id && Array.isArray(m.lista) && m.lista.length && m.lista.every(x => Array.isArray(x) && rutaBuena(x[0]) && Number.isInteger(x[1]) && /^[0-9a-f]{64}$/.test(x[2])) ? m.lista : null;
}
// ¿Contesta la caja? Para no tomar una caja caída por una tanda dañada
const contesta = (h, e) => h.correr(e, ['cat', 'config', '--no-lock']).code === 0;

// Todo lo que hay en la copia, de las listas de sus tandas buenas: de cada archivo, la más nueva. Sin la base. Una tanda cuya lista no se lee
// se dice (`ilegibles`) y no deja fuera a las demás.
function todo(h, e, etiqueta, { copia = '', solo = '' } = {}) {
  const l = h.copias(e, etiqueta), buenas = l.filter(x => x.buena && (!copia || x.id.startsWith(copia)));
  if (!buenas.length) throw new h.Fallo(copia ? 'no hay una tanda buena con ese identificador (los da `estado --todas`)' : `ninguna copia buena con la etiqueta «${etiqueta}»`);
  if (copia && buenas.length !== 1) throw new h.Fallo('ese identificador es de varias tandas: di más letras');
  const hay = new Map(), ilegibles = [];
  for (const c of buenas) {   // de la más nueva a la más vieja
    const l = listaDe(h, e, etiqueta, c.id, [c.marca]);
    if (!l) { if (!contesta(h, e)) throw new h.Fallo('la caja no contesta: prueba otra vez'); ilegibles.push(h.corto(c)); continue; }
    for (const [ruta, tam, sha] of l) if (!hay.has(ruta) && (!solo || ruta === solo || ruta.startsWith(solo + '/'))) hay.set(ruta, { ruta, tam, sha, copia: c });
  }
  if (ilegibles.length === buenas.length) throw new h.Fallo(`no pude leer la lista de ${ilegibles.length === 1 ? 'la tanda ' + ilegibles[0] : 'ninguna tanda'}`);
  return { hay: [...hay.values()], tandas: buenas.length, ilegibles };
}

// Unos al azar, de cualquier tanda: bajan de la caja sin tocar el disco y se comparan con su huella.
export async function comprobarNube(h, e, etiqueta, n) {
  const { hay, tandas, ilegibles } = todo(h, e, etiqueta), quedan = [...hay], vistos = [];
  while (vistos.length < n && quedan.length) {
    const [x] = quedan.splice(Math.floor(Math.random() * quedan.length), 1), [almacen, ...r] = x.ruta.split('/');
    const b = await h.shaDump(e, x.copia.id, '/' + x.ruta).catch(() => ({ sha: null, n: 0 })), dice = delNombre(almacen, r.join('/'));
    vistos.push({ archivo: corta(almacen, r.join('/')), bytes: x.tam, igual: b.sha === x.sha && b.n === x.tam && (dice === null || dice === b.sha) });
  }
  return { en_la_copia: `${hay.length} archivos (${h.gb(hay.reduce((s, x) => s + x.tam, 0))}) en ${tandas} tandas`, comprobados: vistos.length, iguales: vistos.filter(x => x.igual).length, archivos: vistos, ...(ilegibles.length ? { aviso: `no se lee la lista de ${ilegibles.length} tandas`, ilegibles } : {}), bien: !ilegibles.length && vistos.length > 0 && vistos.every(x => x.igual) };
}

// Todos de vuelta, a una carpeta nueva o vacía: junta todas las tandas y comprueba la huella de cada archivo. Si se corta, la misma orden sigue.
export async function restaurarNube(h, e, { destino, etiqueta, solo, copia, si, MARCA, HOLGURA }) {
  solo = solo.replace(/^\/+|\/+$/g, '');
  let hay = null; try { hay = lstatSync(destino); } catch { /* nueva */ }
  if (hay && !hay.isDirectory()) throw new h.Fallo('el destino ya existe y no es una carpeta: no escribo encima');
  const suya = { etiqueta, solo, copia, nube: true };
  if (hay && readdirSync(destino).length) {
    let m = null; try { m = JSON.parse(readFileSync(join(destino, MARCA), 'utf8')); } catch { m = null; }
    if (m) { delete m.mal; delete m.ilegibles; }
    if (JSON.stringify(m) !== JSON.stringify(suya)) throw new h.Fallo('el destino ya tiene algo dentro: no escribo encima. Di una carpeta nueva o vacía');
  }
  const t = todo(h, e, etiqueta, { copia, solo }), bytes = t.hay.reduce((s, x) => s + x.tam, 0);
  if (!t.hay.length) throw new h.Fallo('ninguna copia buena tiene archivos en esa carpeta');
  const esta = x => { try { return statSync(join(destino, x.ruta)).size === x.tam; } catch { return false; } };
  const faltan = t.hay.filter(x => !esta(x)).reduce((s, x) => s + x.tam, 0);
  let disco = destino; while (!existsSync(disco)) disco = dirname(disco);
  const f = statfsSync(disco), libre = f.bavail * f.bsize;
  const por = {}; for (const x of t.hay) { const a = x.ruta.split('/')[0]; por[a] = (por[a] || 0) + 1; }
  const res = { etiqueta, tandas: t.tandas, archivos: t.hay.length, por_almacen: por, ocupan: h.gb(bytes), libre: h.gb(libre), ...(faltan < bytes ? { sigue: `faltan ${h.gb(faltan)}` } : {}) };
  if (libre - faltan < HOLGURA) throw new h.Fallo(`no cabe con holgura: son ${h.gb(faltan)} y hay ${h.gb(libre)} libres (tienen que quedar ${h.gb(HOLGURA)})`);
  if (!si) return { traeria: res, siguiente: 'repite con --si para traerla' };
  mkdirSync(destino, { recursive: true, mode: 0o700 });
  writeFileSync(join(destino, MARCA), JSON.stringify(suya), { mode: 0o600 });
  // De la más vieja a la más nueva: de un archivo que está en dos, se queda la última
  const de = [...new Set(t.hay.map(x => x.copia))].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
  const danadas = [];
  for (const c of de) {
    const r = h.correr(e, ['restore', c.id, '--json', '--target', destino, ...(solo ? ['--include', '/' + solo.replace(/[\\*?[]/g, '\\$&')] : [])]);
    if (r.code === 0) continue;
    // Una tanda dañada no deja fuera a las demás: se sigue, y al final las huellas dicen qué falta. Si lo que no contesta es la caja, aquí se para
    if (!contesta(h, e)) throw new h.Fallo(`la caja no contesta; lo que haya bajado está en el destino y la misma orden sigue donde iba: ` + h.motivo(r));
    danadas.push(h.corto(c));
  }
  const mal = [];
  for (const x of t.hay) { const y = await huella(join(destino, x.ruta)).catch(() => ({})); if (y.sha !== x.sha || y.n !== x.tam) mal.push(x.ruta); }
  const suyos = new Set(t.hay.map(x => x.ruta)), sobran = archivos(destino).filter(x => x !== MARCA && !suyos.has(x)).length;
  // Con todo mirado y algo que no llegó, la carpeta lo lleva escrito: `volver-archivos` sube lo demás y no sube eso
  if (!mal.length && !t.ilegibles.length) rmSync(join(destino, MARCA), { force: true }); else writeFileSync(join(destino, MARCA), JSON.stringify({ ...suya, mal, ilegibles: t.ilegibles }), { mode: 0o600 });
  return { traido: res, en: destino, comprobados: t.hay.length, iguales: t.hay.length - mal.length, ...(sobran > 0 ? { de_mas: sobran } : {}), ...(mal.length ? { aviso: `${mal.length} archivos no han llegado o no son los que se copiaron`, cuales: mal.slice(0, 10) } : {}), ...(danadas.length ? { tandas_con_fallos: danadas } : {}), ...(t.ilegibles.length ? { sin_lista: `de ${t.ilegibles.length} tandas no se lee qué llevan: lo suyo no ha vuelto`, ilegibles: t.ilegibles } : {}), bien: !mal.length && !t.ilegibles.length };
}
