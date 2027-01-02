// La base de datos en la copia de fuera de casa (D-1015 a D-1018): volcarla, releer lo guardado y devolverla a un proyecto vacío. Lo
// usa tools/copia-fuera.mjs (sus órdenes `base` y `volver-base`), que es la orden de siempre; corre donde haya herramientas de
// Postgres 17: la máquina de la copia (fly-copia/), no este Mac. Node 18+, sin dependencias.
//   · El volcado (pg_dump) va derecho a restic, que lo cifra: nunca toca el disco. Si pg_dump falla, restic no deja copia.
//   · La contraseña de la base llega por el entorno (PGPASSWORD), nunca en los argumentos, y nunca se imprime.
//   · Una copia es buena solo si, vuelta a leer entera desde la caja, está completa y trae lo que tiene que traer.
//   · No se vuelcan las sesiones ni los códigos de entrada (caducan solos y servirían para entrar), los secretos de Vault (no se
//     pueden leer en otro proyecto) ni las colas y los registros de las tareas. Todo lo demás, sí.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clave } from './web.mjs';

export const VOLCADO = 'base.dump';
const SIN_DATOS = ['auth.sessions', 'auth.refresh_tokens', 'auth.flow_state', 'auth.one_time_tokens', 'auth.mfa_challenges', 'auth.mfa_amr_claims', 'vault.secrets', 'net.*', 'cron.job_run_details'];
export const VOLCAR = ['pg_dump', '--format=custom', '--compress=0', '--no-password', '--lock-wait-timeout=60000', ...SIN_DATOS.map(t => '--exclude-table-data=' + t)];
const PROPIOS = ['mesa', 'public', 'nucleo', 'finanzas', 'personal'];   // los esquemas de la Mesa, del portal y de Finanzas y Personal
const TIENE_QUE_ESTAR = ['auth.users', 'public.duenos', 'mesa.registros', 'mesa.historial'];
const CERTIFICADO = process.env.COPIA_CERTIFICADO || '/app/fly-copia/supabase-raiz-2021.crt';

// Con qué se entra en cada base. `ensayo`: el proyecto vacío al que se vuelve (en un simulacro o de verdad). Para las pruebas,
// COPIA_PG_LOCAL_<CUÁL>=127.0.0.1:puerto, y a ningún otro sitio sin comprobar el certificado de Supabase.
export function conexion(cual, Fallo) {
  const C = { real: ['SUPABASE_REF', 'COPIA_BASE_REAL_CLAVE', 'copia_nube'], pruebas: ['SUPABASE_PRUEBAS_REF', 'COPIA_BASE_PRUEBAS_CLAVE', 'copia_nube'], ensayo: ['SUPABASE_ENSAYO_REF', 'SUPABASE_ENSAYO_CLAVE', 'postgres'] }[cual];
  if (!C) throw new Fallo('di qué base: pruebas o real');
  const ref = clave(C[0]), k = clave(C[1]), local = process.env['COPIA_PG_LOCAL_' + cual.toUpperCase()] || '';
  if (!/^[a-z0-9]{15,30}$/.test(ref)) throw new Fallo(`falta ${C[0]}`);
  if (k.length < 12) throw new Fallo(`falta ${C[1]}`);
  if (local && !/^127\.0\.0\.1:\d{2,5}$/.test(local)) throw new Fallo('una base local, solo en 127.0.0.1');
  if (!local && !existsSync(CERTIFICADO)) throw new Fallo('falta el certificado de Supabase: esta orden corre en la máquina de la copia');
  const [host, puerto] = local ? local.split(':') : [`db.${ref}.supabase.co`, '5432'];
  return { ref, ocultar: [k, ...(local ? [] : [host, ref])], env: { PGHOST: host, PGPORT: puerto, PGUSER: C[2], PGPASSWORD: k, PGDATABASE: 'postgres', PGCONNECT_TIMEOUT: '20', PGAPPNAME: 'copia-fuera',
    ...(local ? { PGSSLMODE: 'disable' } : { PGSSLMODE: 'verify-full', PGSSLROOTCERT: CERTIFICADO }) } };
}

// Lee el SQL que da pg_restore, según llega: qué cosas trae (con la huella de cada una) y, de cada tabla, sus columnas, cuántas filas
// y una huella que no depende del orden de las filas ni del de las columnas. Con `columnas` (las de otra lectura), solo esas: un
// proyecto más nuevo puede tener columnas de más en `auth`.
// Postgres escribe «((a AND b) AND c)» y, al volver a leerlo, «(a AND b AND c)»: es la misma regla con un paréntesis menos. Se quitan
// solo los de un grupo de AND dentro de otro de AND (o de OR dentro de OR), que no cambian nada; todo lo demás se queda letra a letra.
export function plana(texto) {   // la orden entera: una regla con un CASE ocupa varias líneas
  const t = texto.match(/'(?:[^']|'')*'|"(?:[^"]|"")*"|[()]|[^'"()]+|['"]/g) || []; let i = 0, mal = false;
  const grupo = dentro => {
    const p = [];
    for (; i < t.length && t[i] !== ')'; i++) if (t[i] === '(') { i++; p.push(grupo(true)); if (t[i] !== ')') mal = true; } else p.push(t[i]);
    if (!dentro && i < t.length) mal = true;
    const suelto = p.filter(x => typeof x === 'string' && !/^['"]/.test(x)).join('\0'), y = / AND /.test(suelto), o = / OR /.test(suelto), op = y === o ? '' : y ? ' AND ' : ' OR ';
    return { op, texto: p.map((x, n) => (typeof x === 'string' ? x
      : op && x.op === op && (n === 0 ? dentro : typeof p[n - 1] === 'string' && p[n - 1].endsWith(op)) && (n === p.length - 1 ? dentro : typeof p[n + 1] === 'string' && p[n + 1].startsWith(op)) ? x.texto : `(${x.texto})`)).join('') };
  };
  const g = grupo(false);
  return mal ? texto : g.texto;
}

export class Lector {
  constructor(columnas = {}) { this.pedidas = columnas; this.cosas = new Map(); this.tablas = new Map(); this.entera = false; this.resto = ''; this.cosa = null; this.tabla = null; }
  trozo(b) {
    const l = (this.resto + b.toString('latin1')).split('\n');
    this.resto = l.pop();
    for (const x of l) this.linea(x);
  }
  linea(x) {
    if (this.tabla) {
      if (x === '\\.') { this.tabla = null; return; }
      const t = this.tabla, c = x.split('\t');
      t.filas++;
      t.suma = (t.suma + BigInt('0x' + createHash('sha256').update(t.orden.map(i => (i < 0 ? '?' : c[i])).join('\t'), 'latin1').digest('hex'))) % (1n << 256n);
      return;
    }
    let m = x.match(/^-- (?:Data for )?Name: (.*); Type: ([A-Z ]+); Schema: (.*?); Owner: ?.*$/);
    if (m) { this.cerrar(); this.cosa = { k: `${m[2]} ${m[3]} ${m[1]}`, lineas: [] }; return; }
    if (x === '-- PostgreSQL database dump complete') { this.cerrar(); this.entera = true; return; }
    if (/^\\(un)?restrict /.test(x)) return;   // una palabra al azar en cada lectura
    m = x.match(/^COPY (\S+|"[^"]+"\S*|\S+"[^"]+") \((.*)\) FROM stdin;$/);
    if (m) {
      const nombre = m[1], hay = m[2].split(', '), columnas = this.pedidas[nombre] || [...hay].sort();
      this.tabla = { columnas, orden: columnas.map(q => hay.indexOf(q)), filas: 0, suma: 0n };
      this.tablas.set(nombre, this.tabla);
      return;
    }
    if (this.cosa && x && x !== '--' && !/^SET default_(tablespace|table_access_method) = /.test(x)) this.cosa.lineas.push(x);   // esos dos salen donde toque
  }
  cerrar() {
    if (!this.cosa) return;
    const { lineas } = this.cosa, l = / ?ACL /.test(this.cosa.k) ? lineas.sort() : /^(FUNCTION|PROCEDURE) /.test(this.cosa.k) ? lineas : [plana(lineas.join('\n'))];   // los permisos, en cualquier orden
    // Los permisos por omisión son de un usuario, y el nombre no lo dice: sin él, los de Supabase taparían los nuestros
    const de = this.cosa.k.startsWith('DEFAULT ACL ') ? (lineas.join('\n').match(/^ALTER DEFAULT PRIVILEGES FOR ROLE ("[^"]+"|\S+)/m) || [])[1] : '';
    const k = this.cosa.k + (de ? ' ' + de.replace(/"/g, '') : ''), s = createHash('sha256').update(l.join('\n'), 'latin1').digest('hex');
    this.cosas.set(k, this.cosas.has(k) ? createHash('sha256').update(this.cosas.get(k) + s).digest('hex') : s);
    this.cosa = null;
  }
  fin() {
    if (this.resto) this.linea(this.resto);
    this.resto = '';
    return { entera: this.entera && !this.tabla, cosas: this.cosas,
      tablas: Object.fromEntries([...this.tablas].map(([k, t]) => [k, { columnas: t.columnas, filas: t.filas, huella: t.suma.toString(16) }])) };
  }
}

// Encadena órdenes (la salida de una entra en la siguiente) sin guardar nada en el disco. `pasa` ve los bytes de la primera; `ultimo`,
// los de la última. `antes` entra en la última al empezar y `despues` al final, solo si todas las de delante acabaron bien: si no, la
// última ve el final sin él. Devuelve cómo acabó cada una y lo que dijo.
export function cadena(ordenes, { env, pasa, ultimo, antes, despues }) {
  return new Promise(ok => {
    const p = ordenes.map(o => spawn(o[0], o.slice(1), { env, stdio: ['pipe', 'pipe', 'pipe'] })), res = p.map((_, i) => ({ orden: ordenes[i][0].split('/').pop(), code: null, err: '' }));
    let quedan = p.length;
    p.forEach((q, i) => {
      q.on('error', e => { res[i].err += e.code === 'ENOENT' ? 'error: no está instalado' : 'error: no arrancó'; });
      q.stderr.on('data', d => { if (res[i].err.length < 20000) res[i].err += d; });
      q.stdin.on('error', () => { /* la siguiente se fue antes: su código lo dice */ });
      if (i === 0) q.stdin.end();
      if (i === 0 && pasa) q.stdout.on('data', pasa);
      if (i < p.length - 1) { if (i === p.length - 2 && antes) p[i + 1].stdin.write(antes); q.stdout.pipe(p[i + 1].stdin, { end: despues === undefined || i < p.length - 2 }); } else if (ultimo) q.stdout.on('data', ultimo); else q.stdout.resume();
      // Si una se va antes de tiempo, la de delante no se queda esperando: con un fallo se corta; si acabó bien, se vacía
      q.on('close', c => { res[i].code = c === null ? 130 : c; if (i > 0) { p[i - 1].stdout.unpipe(q.stdin); if (c !== 0) p[i - 1].kill(); else p[i - 1].stdout.resume(); }
        if (despues !== undefined && i < p.length - 1 && res.slice(0, -1).every(x => x.code !== null)) p[p.length - 1].stdin.end(res.slice(0, -1).every(x => x.code === 0) ? despues : '');
        if (!--quedan) ok(res); });
    });
  });
}

// Todo lo que hace falta de tools/copia-fuera.mjs llega en `h`: { Fallo, correr, restic, tapar, motivo, marcar, copias, gb, cuando, corto }.
export const conPg = (e, c) => ({ ...e, ocultar: [...(e.ocultar || []), ...c.ocultar], env: { ...e.env, ...c.env } });
// De lo que dice Postgres, solo la línea del error y sin el valor: las de al lado (CONTEXT, DETAIL) llevan la fila entera, y esto acaba en un registro
const soloError = t => String(t || '').split('\n').filter(x => /\b(error|fatal|panic):/i.test(x)).map(x => x.trim().replace(/: "[^]*$/, ': […]')).slice(-3).join(' · ');
const fallo = (h, e, r) => r.filter(x => x.code !== 0).map(x => `${x.orden}: ${soloError(h.tapar(x.err, e)) || 'terminó con ' + x.code}`).join(' / ').slice(0, 400);

// Una copia guardada, leída entera desde la caja (--no-cache: lo que restic se guardó aquí al copiar no vale como prueba): su huella, su tamaño y lo que trae.
export async function releer(h, e, id) {
  const s = createHash('sha256'), l = new Lector(); let bytes = 0;
  const r = await cadena([[h.restic(), 'dump', ...e.ssh, '--no-lock', '--no-cache', id, '/' + VOLCADO], ['pg_restore', '--no-owner', '-f', '-']], { env: e.env, pasa: d => { bytes += d.length; s.update(d); }, ultimo: d => l.trozo(d) });
  if (r.some(x => x.code !== 0)) throw new h.Fallo('no se pudo releer lo guardado: ' + fallo(h, e, r));
  return { ...l.fin(), sha: s.digest('hex'), bytes };
}
export function psql(h, e, sql) {
  const r = spawnSync('psql', ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { env: e.env, encoding: 'utf8', input: sql, maxBuffer: 16 << 20 });
  if (r.error) throw new h.Fallo('psql no está instalado: esta orden corre en la máquina de la copia');
  if (r.status !== 0) throw new h.Fallo('la base no contestó bien: ' + (soloError(h.tapar(r.stderr, e)) || 'terminó con ' + r.status).slice(0, 300));
  return r.stdout.trim();
}
export const comilla = t => `'${String(t).replace(/'/g, "''")}'`;

export async function copiarBase(h, e0, cual, etiqueta) {
  const c = conexion(cual, h.Fallo), e = conPg(e0, c);
  const r = h.correr(e, ['backup', '--json', '--tag', etiqueta, '--host', 'nube', '--group-by', 'host,tags', '--stdin-filename', VOLCADO, '--stdin-from-command', '--', ...VOLCAR]);
  if (r.code !== 0) throw new h.Fallo('no hay copia: el volcado de la base falló: ' + [h.motivo(r), soloError(r.err.split('\n').filter(x => /^subprocess /.test(x)).join('\n'))].filter(Boolean).join(' · '));
  const id = String((r.resumen || {}).snapshot_id || '');
  if (!/^[0-9a-f]{64}$/.test(id)) throw new h.Fallo('restic no dijo qué copia guardó: no la doy por buena');
  const x = await releer(h, e, id), nombres = Object.keys(x.tablas), filas = Object.values(x.tablas).reduce((s, t) => s + t.filas, 0);
  const faltan = TIENE_QUE_ESTAR.filter(t => !x.tablas[t]), vacias = cual === 'real' ? ['auth.users', 'public.duenos', 'mesa.registros'].filter(t => x.tablas[t] && !x.tablas[t].filas) : [];
  if (!x.entera || faltan.length || vacias.length)
    throw new h.Fallo('la copia no se da por buena: ' + [x.entera ? '' : 'el volcado está cortado', faltan.length ? 'no trae ' + faltan.join(', ') : '', vacias.length ? 'viene vacía ' + vacias.join(', ') : ''].filter(Boolean).join(' y '));
  if (!h.marcar(e, etiqueta, id, { sha: x.sha, bytes: x.bytes, tablas: nombres.length, filas })) throw new h.Fallo('la copia está, pero no pude dejar su marca de entera: no la doy por buena');
  const res = { copia: { id: id.slice(0, 8), etiqueta, tablas: nombres.length, filas, ocupa: h.gb(x.bytes), subido: h.gb((r.resumen || {}).data_added_packed || 0) }, releida: 'entera, desde la caja' };
  // Se apunta al final: si esto falla, la copia vale igual y el aviso de los 3 días saltará
  let a = null, y = null;
  for (let n = 0; n < 3 && !a; n++) try {
    if (n) await new Promise(ok => setTimeout(ok, +(process.env.COPIA_ESPERA_MS || 20000)));
    a = JSON.parse(psql(h, e, `begin read write;\nselect mesa.copia_apuntar('base', now(), ${comilla(JSON.stringify({ id: id.slice(0, 8), bytes: x.bytes, tablas: nombres.length, filas }))}::jsonb);\ncommit;`) || 'null');
  } catch (z) { y = z; }
  return a && a.ok ? { ...res, apuntada: 'sí', bien: true } : { ...res, apuntada: 'NO: ' + (a || !y ? 'la base no la aceptó' : y.message), bien: false, salida: 3 };
}

// De la lista de lo que trae el volcado, lo que se devuelve: lo propio entero, y de lo de Supabase solo los datos de las cuentas y de
// los almacenes, los disparadores puestos en `auth` y las políticas de `storage`. Lo demás ya viene en un proyecto nuevo o lo pone
// tools/web.mjs (funciones, secretos, tareas).
const TIPOS = ['ACCESS METHOD', 'ACL', 'AGGREGATE', 'CAST', 'CHECK CONSTRAINT', 'COLLATION', 'COMMENT', 'CONSTRAINT', 'DATABASE PROPERTIES', 'DATABASE', 'DEFAULT ACL', 'DEFAULT', 'DOMAIN', 'EVENT TRIGGER', 'EXTENSION', 'FK CONSTRAINT',
  'FOREIGN DATA WRAPPER', 'FOREIGN TABLE', 'FUNCTION', 'INDEX ATTACH', 'INDEX', 'MATERIALIZED VIEW DATA', 'MATERIALIZED VIEW', 'OPERATOR CLASS', 'OPERATOR FAMILY', 'OPERATOR', 'POLICY', 'PROCEDURE', 'PUBLICATION TABLES IN SCHEMA', 'PUBLICATION TABLE',
  'PUBLICATION', 'ROW SECURITY', 'RULE', 'SCHEMA', 'SECURITY LABEL', 'SEQUENCE OWNED BY', 'SEQUENCE SET', 'SEQUENCE', 'SERVER', 'STATISTICS', 'TABLE ATTACH', 'TABLE DATA', 'TABLE', 'TRIGGER', 'TYPE', 'USER MAPPING', 'VIEW'];
export function vuelve(linea) {
  const m = linea.match(/^\d+; \d+ \d+ (.+)$/);
  if (!m) return false;
  const tipo = TIPOS.filter(t => m[1].startsWith(t + ' ')).sort((a, b) => b.length - a.length)[0];
  if (!tipo) return false;
  const [esquema, ...mas] = m[1].slice(tipo.length + 1).split(' '), nombre = mas.join(' ');
  if (tipo === 'DEFAULT ACL' && esquema === '-') return / postgres$/.test(nombre);
  if (esquema === '-') {   // un esquema, sus permisos o su comentario: «- mesa postgres», «- SCHEMA mesa postgres»
    const de = (tipo === 'SCHEMA' ? nombre : nombre.replace(/^SCHEMA /, '')).split(' ')[0];
    return PROPIOS.includes(de) && (tipo === 'SCHEMA' ? de !== 'public' : ['ACL', 'COMMENT'].includes(tipo) && nombre.startsWith('SCHEMA '));
  }
  if (tipo === 'DEFAULT ACL') return PROPIOS.includes(esquema) && / postgres$/.test(nombre);
  if (PROPIOS.includes(esquema)) return true;
  const cual = nombre.split(' ')[0];
  if (tipo === 'TABLE DATA') return (esquema === 'auth' && !['schema_migrations', 'instances', ...SIN_DATOS.map(t => t.replace('auth.', ''))].includes(cual)) || (esquema === 'storage' && cual === 'buckets');
  return (tipo === 'TRIGGER' && esquema === 'auth') || (tipo === 'POLICY' && esquema === 'storage');
}

// «235; 1255 16543 FUNCTION mesa f(text) postgres» → «FUNCTION mesa f(text)», como la nombra Lector
const claveDe = x => (x.match(/^\d+; \d+ \d+ (DEFAULT ACL .+)$/) || x.match(/^\d+; \d+ \d+ (.+) \S+$/) || [])[1] || '';   // los permisos por omisión, con su usuario
// Lo que crea `postgres` en un proyecto nuevo nace con permisos para la web (los que Supabase da por omisión) y el volcado no los
// quita, porque no sabe que están: se quitan antes de crear nada y al final vuelven los de la copia.
const SIN_PERMISOS = `do $$ declare r record; begin
  for r in select n.nspname, d.defaclobjtype as t, a.grantee from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace cross join lateral aclexplode(d.defaclacl) a
    where d.defaclrole = 'postgres'::regrole and n.nspname in (${PROPIOS.map(x => `'${x}'`).join(', ')}) group by 1, 2, 3 loop
    execute format('alter default privileges for role postgres in schema %I revoke all on %s from %s', r.nspname, case r.t when 'r' then 'tables' when 'S' then 'sequences' when 'f' then 'functions' else 'types' end, case when r.grantee = 0 then 'public' else r.grantee::regrole::text end);
  end loop; end $$;`;

export async function volverBase(h, e0, { copia, si }) {
  const c = conexion('ensayo', h.Fallo), e = conPg(e0, c);
  if (!clave('SUPABASE_REF') || !clave('SUPABASE_PRUEBAS_REF')) throw new h.Fallo('falta SUPABASE_REF o SUPABASE_PRUEBAS_REF: sin saber cuáles son, no vuelvo a ninguno');
  if ([clave('SUPABASE_REF'), clave('SUPABASE_PRUEBAS_REF')].includes(c.ref)) throw new h.Fallo('ese proyecto es el real o el de pruebas: solo se vuelve a uno nuevo y vacío');
  const hay = JSON.parse(psql(h, e, `select json_build_object('tablas', (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p', 'v', 'm') and n.nspname in (${PROPIOS.map(comilla).join(', ')})),
    'cuentas', (select count(*) from auth.users), 'almacenes', (select count(*) from storage.buckets));`) || '{}');
  if (hay.tablas !== 0 || hay.cuentas !== 0 || hay.almacenes !== 0) throw new h.Fallo(`el proyecto no está vacío (${hay.tablas} tablas, ${hay.cuentas} cuentas, ${hay.almacenes} almacenes): no escribo encima`);
  const trae = `la copia «${copia.etiqueta}» del ${h.cuando(copia.time)} (${h.corto(copia)})`;
  if (!si) return { volveria: trae, a: 'un proyecto vacío', siguiente: 'repite con --si para devolverla' };
  const o = await releer(h, e, copia.id);
  if (!o.entera) throw new h.Fallo('esa copia está cortada: no la devuelvo');
  const dir = mkdtempSync(join(tmpdir(), 'vuelta-'));   // solo la lista de nombres; ningún dato
  try {
    let toc = '';
    const dump = [h.restic(), 'dump', ...e.ssh, '--no-lock', copia.id, '/' + VOLCADO], l = await cadena([dump, ['pg_restore', '--list']], { env: e.env, ultimo: d => { toc += d; } });
    if (l.some(x => x.code !== 0)) throw new h.Fallo('no se pudo leer la lista del volcado: ' + fallo(h, e, l));
    const lista = toc.split('\n').filter(vuelve), f = join(dir, 'lista');
    if (!lista.length) throw new h.Fallo('el volcado no trae nada que devolver');
    // Lo que un proyecto nuevo ya trae igual (los permisos de `public`, la función que enciende los permisos por fila) no se repite
    const columnas = Object.fromEntries(Object.entries(o.tablas).map(([k, t]) => [k, t.columnas]));
    const leerlo = async () => { const d = new Lector(columnas), v = await cadena([VOLCAR, ['pg_restore', '--no-owner', '-f', '-']], { env: e.env, ultimo: x => d.trozo(x) }); if (v.some(x => x.code !== 0)) throw new h.Fallo('no pude leer el proyecto: ' + fallo(h, e, v)); return d.fin(); };
    const ya = (await leerlo()).cosas;
    // Una función que el proyecto ya trae es de Supabase: si la suya es otra (la cambian), se queda la suya, y se dice
    const suyas = lista.map(claveDe).filter(k => k.startsWith('FUNCTION ') && ya.has(k) && ya.get(k) !== o.cosas.get(k));
    const pon = lista.filter(x => { const k = claveDe(x); return !suyas.includes(k) && (/^(TABLE DATA|SEQUENCE SET|DEFAULT ACL) /.test(k) || !ya.has(k) || ya.get(k) !== o.cosas.get(k)); });
    writeFileSync(f, pon.join('\n') + '\n', { mode: 0o600 });
    // Todo o nada: una sola transacción, sin que salten los disparadores al meter los datos. El «commit» lo pone `cadena`, y solo si la
    // copia llegó entera: con --single-transaction, psql daría por bueno lo que hubiera llegado antes de un corte
    const r = await cadena([dump, ['pg_restore', '--no-owner', '-L', f, '-f', '-'], ['psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-o', '/dev/null', '-f', '-']], { env: e.env,
      antes: `begin;\ndo $$ begin if not exists (select 1 from pg_roles where rolname = 'copia_nube') then create role copia_nube nologin; end if; end $$;\n${SIN_PERMISOS}\nset session_replication_role = replica;\n`, despues: '\ncommit;\n' });
    if (r.some(x => x.code !== 0)) throw new h.Fallo('no se devolvió nada (una sola transacción): ' + fallo(h, e, r));
    psql(h, e, `notify pgrst, 'reload schema';`);
    // Y se comprueba: el proyecto devuelto, volcado y leído igual, tiene lo mismo cosa a cosa y fila a fila
    let d; try { d = await leerlo(); } catch (x) { throw new h.Fallo('devuelta, pero no la pude comprobar: ' + x.message); }
    return { devuelta: trae, ...comparar(o, d, lista.filter(x => !suyas.includes(claveDe(x)))), ...(suyas.length ? { de_supabase: suyas.map(k => k + ' (se queda la del proyecto nuevo, que es otra)') } : {}) };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// Lo devuelto frente a la copia: cada cosa de la lista con su misma huella, cada tabla con sus mismas filas y nada de más en lo propio.
export function comparar(origen, destino, lista) {
  const van = new Set(lista.map(claveDe)), mal = [];
  const cosas = [...origen.cosas].filter(([k]) => van.has(k) && !k.startsWith('TABLE DATA '));
  for (const [k, s] of cosas) if (destino.cosas.get(k) !== s) mal.push(destino.cosas.has(k) ? 'distinto: ' + k : 'falta: ' + k);
  for (const k of destino.cosas.keys()) if (PROPIOS.includes((k.match(/^[A-Z ]+ (\S+) /) || [])[1]) && !origen.cosas.has(k) && (!k.startsWith('DEFAULT ACL ') || k.endsWith(' postgres'))) mal.push('de más: ' + k);
  let filas = 0, tablas = 0;
  for (const [t, x] of Object.entries(origen.tablas)) {
    const [esq, nom] = t.replace(/"/g, '').split('.');
    if (!van.has(`TABLE DATA ${esq} ${nom}`)) continue;
    const y = destino.tablas[t]; tablas++; filas += x.filas;
    if (!y || y.filas !== x.filas || y.huella !== x.huella) mal.push(`${t}: ${x.filas} filas en la copia, ${y ? y.filas : 'ninguna'} aquí${y && y.filas === x.filas ? ', y no son iguales' : ''}`);
  }
  return { comparado: { cosas: cosas.length, tablas, filas }, igual: !mal.length, ...(mal.length ? { diferencias: mal.slice(0, 40), cuantas: mal.length } : {}), bien: !mal.length && cosas.length > 0 && tablas > 0 };
}
