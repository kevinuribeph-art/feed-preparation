// Los archivos de la nube, de una carpeta de este Mac a un proyecto de Supabase nuevo (D-1088): lo que trajo `restaurar --etiqueta=nube`,
// después de devolver la base (`volver-base`), que deja los almacenes puestos y vacíos. Lo usa tools/copia-fuera.mjs (`volver-archivos`).
// Es lo único de las copias que sabe subir, y por eso va aparte: la máquina de la copia no lo lleva (tools/copia-maquina.mjs).
//   · Solo al proyecto de SUPABASE_ENSAYO_REF, con su clave secreta (SUPABASE_ENSAYO_SECRETA): nunca al real ni al de pruebas.
//   · Nunca encima de nada: uno que ya está se queda como está, y así la misma orden sigue donde se cortó.
//   · En `originales` y en `mesa` el nombre es la huella: uno que no cuadra no sube. Lo que `restaurar` dejó dicho que no llegó bien, tampoco.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { clave } from './web.mjs';
import { ALMACENES, rutaBuena } from './copia-nube.mjs';

const TIPO = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf' };
const dormir = ms => new Promise(ok => setTimeout(ok, ms));
const archivos = (dir, de) => readdirSync(join(dir, de), { withFileTypes: true }).filter(x => x.name !== '.DS_Store').flatMap(x => (x.isDirectory() ? archivos(dir, `${de}/${x.name}`) : [`${de}/${x.name}`]));

export async function volverArchivos(h, dir, si) {
  const ref = clave('SUPABASE_ENSAYO_REF'), secreta = clave('SUPABASE_ENSAYO_SECRETA'), local = process.env.COPIA_ALMACEN_LOCAL || '';
  if (!/^[a-z0-9]{20}$/.test(ref)) throw new h.Fallo('falta SUPABASE_ENSAYO_REF en .env: el identificador del proyecto nuevo');
  if ([clave('SUPABASE_REF'), clave('SUPABASE_PRUEBAS_REF')].includes(ref)) throw new h.Fallo('SUPABASE_ENSAYO_REF es el real o el de pruebas: solo se vuelve a un proyecto nuevo');
  if (!/^sb_secret_[A-Za-z0-9_-]{10,}$/.test(secreta)) throw new h.Fallo('falta SUPABASE_ENSAYO_SECRETA en .env: la clave secreta (sb_secret_…) del proyecto nuevo');
  if (local && !/^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(local)) throw new h.Fallo('un almacén local, solo en 127.0.0.1');
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new h.Fallo('esa carpeta no está');
  const MARCA = '.copia-fuera-a-medias.json'; let m = { mal: [], ilegibles: [] };
  if (existsSync(join(dir, MARCA))) try { m = JSON.parse(readFileSync(join(dir, MARCA), 'utf8')); } catch { m = null; }
  if (!m || !Array.isArray(m.mal) || !Array.isArray(m.ilegibles)) throw new h.Fallo('esa carpeta está a medias: acaba antes `restaurar --etiqueta=nube`, que comprueba cada archivo');
  const no = new Set(m.mal), falta = m.mal.length || m.ilegibles.length ? { no_llegaron_de_la_copia: m.mal.length, ...(m.ilegibles.length ? { tandas_sin_lista: m.ilegibles.length } : {}) } : {};
  const l = ALMACENES.filter(a => existsSync(join(dir, a))).flatMap(a => archivos(dir, a)).filter(x => !no.has(x)), otras = readdirSync(dir).filter(x => ![MARCA, '.DS_Store'].includes(x) && !ALMACENES.includes(x));
  if (!l.length) throw new h.Fallo('en esa carpeta no hay archivos de la nube (originales, mesa, facturas o finanzas)');
  const res = { proyecto: ref, archivos: l.length, ocupan: h.gb(l.reduce((s, x) => s + statSync(join(dir, x)).size, 0)), ...(otras.length ? { no_suben: otras.slice(0, 10) } : {}), ...falta };
  if (!si) return { subiria: res, siguiente: 'repite con --si para subirlos (con el OK de Kevin)' };
  const hecho = { subidos: 0, ya_estaban: 0 }, mal = [], cola = [...l], url = local || `https://${ref}.supabase.co`;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let x; (x = cola.shift());) {
      const [almacen, ...r] = x.split('/'), ruta = r.join('/'), cuerpo = readFileSync(join(dir, x));
      const dice = ['originales', 'mesa'].includes(almacen) ? (r.at(-1).match(/^([0-9a-f]{64})\./) || [])[1] || '' : null;
      if (!rutaBuena(ruta) || (dice !== null && dice !== createHash('sha256').update(cuerpo).digest('hex'))) { mal.push(`${x}: no es el que dice su nombre`); continue; }
      let bien = false, motivo = '';
      for (let v = 0; v < 3 && !bien; v++) {
        if (v) await dormir(+(process.env.COPIA_ESPERA_MS || 2000) * v);
        try {
          const q = await fetch(`${url}/storage/v1/object/${almacen}/${r.map(encodeURIComponent).join('/')}`, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15 * 60000), body: cuerpo,
            headers: { apikey: secreta, 'Content-Type': TIPO[(ruta.match(/\.([a-z]+)$/i) || ['', ''])[1].toLowerCase()] || 'application/octet-stream', 'x-upsert': 'false' } });
          const d = await q.json().catch(() => ({}));
          if (q.ok) { hecho.subidos++; bien = true; } else if (q.status === 409 || String(d.statusCode) === '409') { hecho.ya_estaban++; bien = true; } else motivo = `el almacén contestó ${q.status}`;
        } catch { motivo = 'se cortó'; }
      }
      if (!bien) mal.push(`${x}: ${motivo}`);
      if (cola.length && !(cola.length % 100)) console.error(`quedan ${cola.length}`);
    }
  }));
  return { ...res, ...hecho, ...(mal.length ? { aviso: `${mal.length} no han subido: la misma orden sigue con ellos`, cuales: mal.slice(0, 10) } : {}), bien: !mal.length && !Object.keys(falta).length };
}
