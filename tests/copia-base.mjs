// Prueba de la copia de la base de datos (D-1015 a D-1018): tools/copia-base.mjs y las órdenes `base` y `volver-base` de
// tools/copia-fuera.mjs. Node 18+:
//   node tests/copia-base.mjs                 sin red: un restic, un pg_dump, un pg_restore y un psql inventados en una carpeta temporal
//                                             apuntan cada llamada. Comprueba que un volcado que falla o está cortado no deja copia
//                                             buena ni se apunta, que nada toca el disco, que ninguna contraseña sale en lo impreso
//                                             ni en los argumentos y que la vuelta se niega con algo dentro.
//   node tests/copia-base.mjs --con-postgres  con las herramientas de verdad y dos Postgres 17 en 127.0.0.1 (los de la Action, .github/
//                                             workflows/copia.yml): los esquemas de este repo, una copia, su lectura, la vuelta y la
//                                             comparación. PG_ORIGEN y PG_VACIO, sus puertos; PG_CLAVE, la de su `postgres`.
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CON = process.argv.includes('--con-postgres'), RAIZ = fileURLToPath(new URL('..', import.meta.url));
const GUION = process.env.COPIA_GUION || join(RAIZ, 'tools', 'copia-fuera.mjs');   // en la imagen, el que lleva dentro
const { Lector, vuelve, comparar, VOLCAR, cadena } = await import(pathToFileURL(join(dirname(GUION), 'copia-base.mjs')).href);
const { LLEVA } = CON ? {} : await import(pathToFileURL(join(RAIZ, 'tools', 'copia-maquina.mjs')).href);
const { scram } = await import(pathToFileURL(join(dirname(GUION), 'web.mjs')).href);
const DIR = realpathSync(mkdtempSync(join(tmpdir(), 'copia-base-')));
const azar = p => p + randomBytes(16).toString('hex');
const K = { nube: azar('nube-'), pruebas: azar('pruebas-'), real: azar('real-'), ensayo: azar('ensayo-') };
const REF = { SUPABASE_REF: 'r'.repeat(20), SUPABASE_PRUEBAS_REF: 'p'.repeat(20), SUPABASE_ENSAYO_REF: 'e'.repeat(20) };
let n = 0, fallos = 0; const TODO = [];
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra ? ' · ' + String(extra).slice(0, 900) : '')); } };
const CFG = join(DIR, 'copia.json'), REPO = join(DIR, 'caja');
const claves = { COPIA_NUBE_CLAVE: K.nube, COPIA_BASE_PRUEBAS_CLAVE: K.pruebas, COPIA_BASE_REAL_CLAVE: K.real, SUPABASE_ENSAYO_CLAVE: K.ensayo, ...REF };
const lanza = (args, env) => {
  const r = spawnSync(process.execPath, [GUION, ...args], { encoding: 'utf8', env: { ...process.env, HOME: DIR, COPIA_ARCHIVO: CFG, ...claves, ...env } });
  let j = null; try { j = JSON.parse(r.stdout); } catch { j = null; }
  TODO.push(r.stdout, r.stderr);
  return { code: r.status, out: (r.stdout || '') + (r.stderr || ''), j };
};
const acabar = () => { rmSync(DIR, { recursive: true, force: true }); console.log(fallos ? `\n${fallos} FALLO(S) de ${n}` : `\nTodo en orden: ${n} de ${n}`); process.exit(fallos ? 1 : 0); };

// ---- El lector y el filtro, sin ninguna orden ----
const sql = (tablas, { cosas = [], fin = true, azar: z = 'x1' } = {}) => ['--', '-- PostgreSQL database dump', '--', '', '\\restrict ' + z, 'SET statement_timeout = 0;', '',
  ...cosas.flatMap(([nombre, tipo, esquema, txt]) => ['--', `-- Name: ${nombre}; Type: ${tipo}; Schema: ${esquema}; Owner: -`, '--', '', txt, '', '']),
  ...Object.entries(tablas).flatMap(([t, [cols, filas]]) => ['--', `-- Data for Name: ${t.split('.')[1]}; Type: TABLE DATA; Schema: ${t.split('.')[0]}; Owner: -`, '--', '', `COPY ${t} (${cols.join(', ')}) FROM stdin;`, ...filas.map(f => f.join('\t')), '\\.', '', '']),
  ...(fin ? ['--', '-- PostgreSQL database dump complete', '--', '', '\\unrestrict ' + z, ''] : [])].join('\n');
const leer = (t, columnas, de = 7) => { const l = new Lector(columnas), b = Buffer.from(t); for (let i = 0; i < b.length; i += de) l.trozo(b.subarray(i, i + de)); return l.fin(); };
const FN = ['f(text)', 'FUNCTION', 'mesa', 'CREATE FUNCTION mesa.f(text) RETURNS void AS $$ begin end $$;'], ACL = ['TABLE registros', 'ACL', 'mesa', 'GRANT SELECT ON TABLE mesa.registros TO a;\nGRANT ALL ON TABLE mesa.registros TO b;'];
const TABLAS = { 'auth.users': [['id', 'email'], [['1', 'uno@prueba.test'], ['2', 'dos@prueba.test']]], 'mesa.historial': [['id'], []], 'mesa.registros': [['clave', 'valor'], [['a', '{"t": "ñ\\\\n"}'], ['b', '\\N'], ['b', '\\N']]], 'public.duenos': [['user_id'], [['1']]] };
const A = leer(sql(TABLAS, { cosas: [FN, ACL] }));
{
  ok(A.entera && A.tablas['mesa.registros'].filas === 3 && A.tablas['mesa.historial'].filas === 0 && A.cosas.has('FUNCTION mesa f(text)') && A.cosas.has('TABLE DATA auth users'), 'CB1 lee las cosas y las filas de cada tabla, llegue como llegue', JSON.stringify(A.tablas));
  const otra = { ...TABLAS, 'mesa.registros': [['valor', 'nueva', 'clave'], [['\\N', '9', 'b'], ['{"t": "ñ\\\\n"}', '8', 'a'], ['\\N', '7', 'b']]] };
  const B = leer(sql(otra, { cosas: [FN, [ACL[0], ACL[1], ACL[2], ACL[3].split('\n').reverse().join('\n')]], azar: 'x2' }), Object.fromEntries(Object.entries(A.tablas).map(([k, t]) => [k, t.columnas])));
  const LISTA = ['1; 1255 1 FUNCTION mesa f(text) postgres', '2; 0 0 ACL mesa TABLE registros postgres', ...Object.keys(TABLAS).map((t, i) => `${10 + i}; 0 ${i} TABLE DATA ${t.replace('.', ' ')} postgres`)];
  let c = comparar(A, B, LISTA);
  ok(c.igual && c.bien && c.comparado.tablas === 4 && c.comparado.filas === 6 && c.comparado.cosas === 2, 'CB2 otro orden de filas, de columnas y de permisos, y una columna de más: igual', JSON.stringify(c));
  c = comparar(A, leer(sql({ ...TABLAS, 'mesa.registros': [['clave', 'valor'], [['a', '{"t": "ñ\\\\n"}'], ['b', '\\N'], ['c', '\\N']]] }, { cosas: [FN, ACL] })), LISTA);
  ok(!c.igual && !c.bien && /mesa\.registros: 3 filas .* no son iguales/.test(c.diferencias[0]), 'CB3 una sola fila distinta: lo ve', JSON.stringify(c));
  c = comparar(A, leer(sql({ ...TABLAS, 'auth.users': [['id', 'email'], [['1', 'uno@prueba.test']]] }, { cosas: [FN.map((x, i) => (i === 3 ? x.replace('void', 'text') : x)), ['g()', 'FUNCTION', 'mesa', 'CREATE FUNCTION mesa.g()']] })), LISTA);
  ok(!c.bien && c.cuantas === 4 && ['distinto: FUNCTION mesa f(text)', 'falta: ACL mesa TABLE registros', 'de más: FUNCTION mesa g()'].every(x => c.diferencias.includes(x)) && c.diferencias.some(x => /^auth\.users: 2 filas en la copia, 1 aquí/.test(x)), 'CB3 una función distinta, un permiso que falta, algo de más y una fila perdida: las cuatro', JSON.stringify(c));
  ok(!leer(sql(TABLAS, { fin: false })).entera && !leer(sql(TABLAS).slice(0, -200)).entera, 'CB4 un volcado cortado no cuenta como entero');
  const van = ['5; 2615 1 SCHEMA - mesa postgres', '6; 0 0 ACL - SCHEMA mesa postgres', '6; 0 0 ACL - SCHEMA public pg_database_owner', '7; 1259 1 TABLE mesa registros postgres', '7; 1259 1 TABLE DATA finanzas movimientos postgres', '8; 1259 2 SEQUENCE SET mesa historial_id_seq postgres',
    '9; 0 3 TABLE DATA auth users supabase_auth_admin', '9; 0 3 TABLE DATA auth mfa_factors supabase_auth_admin', '9; 0 3 TABLE DATA storage buckets supabase_storage_admin', '4; 2620 1 TRIGGER auth sessions mesa_portal_sesion supabase_auth_admin', '4; 3256 1 POLICY storage objects archivos_ver supabase_storage_admin',
    '4; 826 1 DEFAULT ACL public DEFAULT PRIVILEGES FOR TABLES postgres', '4; 2606 1 FK CONSTRAINT public duenos duenos_user_id_fkey postgres', '4; 0 1 ROW SECURITY mesa registros postgres'];
  const quedan = ['; Archive created at 2027-01-01', '5; 2615 1 SCHEMA - auth supabase_admin', '5; 2615 1 SCHEMA - public pg_database_owner', '6; 0 0 ACL - SCHEMA auth supabase_admin', '7; 1259 1 TABLE auth users supabase_auth_admin', '9; 0 3 TABLE DATA auth schema_migrations supabase_auth_admin', '9; 0 3 TABLE DATA auth sessions supabase_auth_admin',
    '9; 0 3 TABLE DATA auth refresh_tokens supabase_auth_admin', '9; 0 3 TABLE DATA storage objects supabase_storage_admin', '9; 0 3 TABLE DATA vault secrets supabase_admin', '9; 0 3 TABLE DATA cron job supabase_admin', '3; 3079 1 EXTENSION - pgcrypto ', '4; 2620 1 TRIGGER storage objects update_objects_updated_at supabase_storage_admin',
    '4; 826 1 DEFAULT ACL public DEFAULT PRIVILEGES FOR TABLES supabase_admin', '4; 3466 1 EVENT TRIGGER - pgrst_ddl_watch supabase_admin', '4; 0 0 COMMENT - EXTENSION pgcrypto '];
  ok(van.every(vuelve) && !quedan.some(vuelve), 'CB5 qué se devuelve: lo propio, las cuentas, los almacenes, los disparadores de auth y las políticas; nada más', JSON.stringify([van.filter(x => !vuelve(x)), quedan.filter(vuelve)]));
  ok(!VOLCAR.some(x => /pass|clave|host|user/i.test(x) && x !== '--no-password') && VOLCAR.includes('--exclude-table-data=auth.sessions') && VOLCAR.includes('--exclude-table-data=vault.secrets'), 'CB6 el volcado no lleva sesiones ni Vault, y sus argumentos no llevan con qué se entra', VOLCAR.join(' '));
  // Una orden que acaba antes no deja a la anterior colgada, y una que falla lo dice
  const t0 = Date.now(), N = process.execPath, r = await cadena([[N, '-e', 'process.stdout.write(Buffer.alloc(3e6))'], [N, '-e', 'process.exit(0)']], { env: process.env }), r2 = await cadena([[N, '-e', 'process.stdout.write(Buffer.alloc(3e6));setTimeout(()=>{},60000)'], [N, '-e', 'process.stderr.write("mal");process.exit(3)']], { env: process.env }), r3 = await cadena([['no-existe-esta-orden']], { env: process.env });
  ok(r[1].code === 0 && r2[1].code === 3 && r2[1].err === 'mal' && r3[0].code !== 0 && /no está instalado/.test(r3[0].err) && Date.now() - t0 < 20000, 'CB7 la cadena de órdenes no se cuelga y dice qué falló', JSON.stringify([r, r2, r3]));
}

if (CON) await conPostgres(); else await inventado();
acabar();

async function inventado() {
  const BIN = join(DIR, 'bin'), LOG = join(DIR, 'llamadas.jsonl'), TMP = join(DIR, 'tmp'); mkdirSync(BIN); mkdirSync(TMP); mkdirSync(REPO); writeFileSync(join(REPO, 'indice.json'), '[]');
  writeFileSync(CFG, JSON.stringify({ repositorio: 'sftp:nadie@caja-pruebas.test:mac', rutas: ['/x'], nube: { repositorio: 'sftp:nadie@caja-pruebas.test:nube' } }));
  const guion = (nombre, txt) => { writeFileSync(join(BIN, nombre), `#!${process.execPath}\nconst fs = require('fs'), a = process.argv.slice(2), LOG = ${JSON.stringify(LOG)}, R = ${JSON.stringify(REPO)}, E = process.env;
const apunta = x => fs.appendFileSync(LOG, JSON.stringify({ que: '${nombre}', args: a, tmp: fs.readdirSync(${JSON.stringify(TMP)}), clave: E.RESTIC_PASSWORD === ${JSON.stringify(K.nube)}, repo: E.RESTIC_REPOSITORY, pg: [E.PGHOST, E.PGPORT, E.PGUSER, E.PGSSLMODE, ${JSON.stringify([K.pruebas, K.real, K.ensayo])}.indexOf(E.PGPASSWORD)].join(' '), ...x }) + '\\n');
${txt}`); chmodSync(join(BIN, nombre), 0o755); };
  guion('restic', `const cp = require('child_process'), idx = JSON.parse(fs.readFileSync(R + '/indice.json')), etiquetas = a.filter((x, i) => a[i - 1] === '--tag');
const mal = m => { process.stderr.write(JSON.stringify({ message_type: 'exit_error', code: 1, message: m }) + '\\n'); process.exit(1); };
const guarda = b => { const id = (idx.length + 1).toString(16).padStart(8, 'a') + 'c'.repeat(56); fs.writeFileSync(R + '/' + id, b); idx.push({ id, short_id: id.slice(0, 8), time: new Date(Date.now() + idx.length * 1000).toISOString(), tags: etiquetas, paths: ['/x'], f: a[a.indexOf('--stdin-filename') + 1] }); fs.writeFileSync(R + '/indice.json', JSON.stringify(idx)); process.stdout.write(JSON.stringify({ message_type: 'summary', snapshot_id: id, data_added_packed: 100 }) + '\\n'); };
if (a[0] === 'backup' && a.includes('--stdin-from-command')) { apunta(); const c = a.slice(a.indexOf('--') + 1), r = cp.spawnSync(c[0], c.slice(1), { maxBuffer: 1e8 }); if (r.status !== 0) { process.stderr.write(r.stderr); mal('command failed'); } guarda(E.CORTA ? r.stdout.subarray(0, r.stdout.length - 60) : r.stdout); }
else if (a[0] === 'backup') { const t = fs.readFileSync(0); apunta({ entrada: String(t) }); if (E.SIN_MARCA) mal('connection lost'); guarda(t); }
else { apunta(); if (a[0] === 'version') process.stdout.write('restic 0.20.0 inventado\\n'); else if (a[0] === 'snapshots') process.stdout.write(JSON.stringify(idx.filter(x => etiquetas.some(t => x.tags.includes(t)))));
else if (a[0] === 'dump') { const id = a.find(x => /^[0-9a-f]{64}$/.test(x)), b = fs.readFileSync(R + '/' + id); process.stdout.write(b); }
else if (a[0] === 'ls') { const x = idx.find(y => y.id === a[1]); process.stdout.write(JSON.stringify({ type: 'file', path: '/' + x.f, size: 1, mtime: x.time }) + '\\n'); }
else if (a[0] === 'check') process.stdout.write('no errors\\n'); else process.exit(2); }`);
  guion('pg_dump', `apunta(); if (E.CAE) { process.stdout.write('medio volcado'); process.stderr.write('pg_dump: error: connection to server at "' + E.PGHOST + '" failed: ' + E.PGPASSWORD); process.exit(1); }
process.stdout.write(fs.readFileSync(E.PGPORT === '5434' ? (fs.existsSync(R + '/vuelto') ? E.QUEDA : E.VACIO) : E.VUELCA));`);
  guion('pg_restore', `const t = fs.readFileSync(0, 'utf8'), l = a.includes('-L') ? fs.readFileSync(a[a.indexOf('-L') + 1], 'utf8') : undefined; apunta({ lista: l }); let j; try { j = JSON.parse(t); } catch { process.stderr.write('pg_restore: error: could not read from input file: end of file'); process.exit(1); }
process.stdout.write(a.includes('--list') ? j.toc : j.sql);`);
  guion('psql', `const t = fs.readFileSync(0, 'utf8'); apunta({ entrada: t }); if (E.PSQL_CAE) { process.stderr.write('FATAL: ' + E.PGPASSWORD); process.exit(2); }
if (t.includes('copia_apuntar')) process.stdout.write(E.NO_APUNTA ? '{"ok": false}\\n' : '{"ok": true}\\n'); else if (t.includes('json_build_object')) process.stdout.write(E.HAY || '{"tablas" : 0, "cuentas" : 0, "almacenes" : 0}\\n'); else if (t.includes('session_replication_role')) { if (E.NO_ENTRA) { process.stderr.write('ERROR: ya existe'); process.exit(3); } fs.writeFileSync(R + '/vuelto', '1'); }`);
  // El volcado inventado: su lista y su SQL, en JSON (pg_restore lo entiende; cortado, no)
  const toc = ['; Archive created', '1; 2615 1 SCHEMA - mesa postgres', '2; 1255 1 FUNCTION mesa f(text) postgres', '3; 1255 2 FUNCTION public rls_auto_enable() postgres', '9; 3079 1 EXTENSION - pgcrypto ', ...Object.keys(TABLAS).map((t, i) => `${10 + i}; 0 ${i} TABLE DATA ${t.replace('.', ' ')} postgres`), '20; 0 1 TABLE DATA vault secrets supabase_admin'].join('\n') + '\n';
  const RLS = ['rls_auto_enable()', 'FUNCTION', 'public', 'CREATE FUNCTION public.rls_auto_enable()'], MESA = ['mesa', 'SCHEMA', '-', 'CREATE SCHEMA mesa;'];
  const volcado = (nombre, tablas, cosas = [MESA, FN, RLS]) => { const f = join(DIR, nombre); writeFileSync(f, JSON.stringify({ toc, sql: sql(tablas, { cosas }) })); return f; };
  const BUENO = volcado('bueno.dump', TABLAS), VACIO = volcado('vacio.dump', { 'auth.users': [['id', 'email'], []] }, [RLS]);
  const env = { PATH: BIN + ':' + process.env.PATH, RESTIC: '', TMPDIR: TMP, VUELCA: BUENO, VACIO, QUEDA: BUENO, COPIA_PG_LOCAL_PRUEBAS: '127.0.0.1:5433', COPIA_PG_LOCAL_REAL: '127.0.0.1:5432', COPIA_PG_LOCAL_ENSAYO: '127.0.0.1:5434' };
  const va = (args, x = {}) => { rmSync(LOG, { force: true }); return lanza(args, { ...env, ...x }); };
  const L = que => (existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map(x => JSON.parse(x)) : []).filter(x => !que || x.que === que), HISTORIA = [];
  const guardadas = () => JSON.parse(readFileSync(join(REPO, 'indice.json'), 'utf8')), apuntadas = () => L('psql').filter(x => x.entrada.includes('copia_apuntar'));
  const medida = () => { HISTORIA.push(...L()); return { total: guardadas().length, marcas: guardadas().filter(x => x.tags.some(t => t.startsWith('buena-'))).length }; };

  let r = va(['base', 'real']);
  ok(r.code === 0 && /haria/.test(r.out) && !L().length, 'CB10 base sin --si: dice lo que haría y no llama a nadie', r.out);
  r = va(['base', 'otra', '--si']); ok(r.code === 1 && /di qué base/.test(r.out) && !L().length, 'CB10 otra base: no', r.out);
  r = va(['base', 'pruebas', '--si']);
  let l = L(), b = l.find(x => x.args.includes('--stdin-from-command')), m = medida(), marca = l.find(x => x.args.includes('--stdin')), apuntada = apuntadas()[0];
  ok(r.code === 0 && r.j.bien && r.j.copia.filas === 6 && r.j.copia.tablas === 4 && r.j.apuntada === 'sí' && m.total === 2 && m.marcas === 1, 'CB11 base pruebas --si: una copia, releída, con su marca y apuntada', r.out);
  ok(b.args.join(' ').includes('--stdin-filename base.dump --stdin-from-command -- pg_dump --format=custom') && b.args.includes('base-pruebas') && b.repo === 'sftp:nadie@caja-pruebas.test:nube' && l.filter(x => x.que === 'restic').every(x => x.clave && x.repo === b.repo), 'CB11 en el repositorio de la nube, con su clave y su etiqueta', JSON.stringify(b));
  ok(l.find(x => x.que === 'pg_dump').pg === '127.0.0.1 5433 copia_nube disable 0', 'CB11 entra con el usuario que solo lee y su contraseña por el entorno', l.find(x => x.que === 'pg_dump').pg);
  const j = JSON.parse(marca.entrada);
  ok(j.sha === createHash('sha256').update(readFileSync(BUENO)).digest('hex') && j.bytes === readFileSync(BUENO).length && j.tablas === 4 && l.indexOf(marca) > l.findIndex(x => x.que === 'pg_restore') && l.findIndex(x => x.que === 'psql' && x.entrada.includes('copia_apuntar')) > l.indexOf(marca), 'CB12 la marca lleva la huella de lo releído, va después de releer y antes de apuntar', marca.entrada);
  ok(/^begin read write;\nselect mesa\.copia_apuntar\('base', now\(\), '\{"id":"[0-9a-f]{8}","bytes":\d+,"tablas":4,"filas":6\}'::jsonb\);\ncommit;$/.test(apuntada.entrada), 'CB12 lo que se apunta: el identificador y los tamaños', apuntada.entrada);
  ok(l.every(x => !x.tmp.length) && !readdirSync(TMP).length, 'CB13 el volcado nunca está en un archivo, ni a medias');

  const mal = (x, re, txt, cual = 'pruebas', deja = 0) => { const antes = medida(), q = va(['base', cual, '--si'], x), d = medida(); ok(q.code === 1 && re.test(q.out) && d.marcas === antes.marcas && d.total === antes.total + deja && !apuntadas().length, txt, q.out + JSON.stringify([antes, d])); };
  mal({ CAE: '1' }, /no hay copia: el volcado de la base falló/, 'CB14 si el volcado falla: ni copia, ni marca, ni apuntada');
  mal({ CORTA: '1' }, /no se pudo releer lo guardado/, 'CB15 guardado cortado: al releer lo ve; sin marca y sin apuntar', 'pruebas', 1);
  mal({ VUELCA: volcado('sin.dump', Object.fromEntries(Object.entries(TABLAS).filter(([t]) => t !== 'mesa.registros'))) }, /no trae mesa\.registros/, 'CB15 sin una tabla que tiene que estar: no es buena', 'pruebas', 1);
  mal({ VUELCA: volcado('vacia.dump', { ...TABLAS, 'auth.users': [['id', 'email'], []] }) }, /viene vacía auth\.users/, 'CB15 la real sin ninguna cuenta: no es buena', 'real', 1);
  mal({ SIN_MARCA: '1' }, /no pude dejar su marca/, 'CB16 sin poder dejar la marca: no es buena ni se apunta', 'pruebas', 1);
  mal({ COPIA_PG_LOCAL_PRUEBAS: '' }, /falta el certificado de Supabase/, 'CB17 fuera de la máquina, sin el certificado: no entra en ninguna base');
  mal({ COPIA_PG_LOCAL_PRUEBAS: 'db.otra.test:5432' }, /solo en 127\.0\.0\.1/, 'CB17 una base «local» que no lo es: no');
  for (const x of [{ NO_APUNTA: '1' }, { PSQL_CAE: '1' }]) { const antes = medida(); r = va(['base', 'pruebas', '--si'], x); ok(r.code === 1 && r.j && r.j.copia && /^NO/.test(r.j.apuntada) && medida().marcas === antes.marcas + 1, 'CB18 si no se puede apuntar: la copia vale, y lo dice con un 1', r.out); }

  // Desde el Mac, sin herramientas de Postgres
  r = va(['estado', '--etiqueta=base-pruebas']); ok(r.code === 0 && r.j.archivo === 'el repositorio de la nube' && /^2027|^20/.test(r.j.ultima_buena) && r.j.copias.some(x => / A MEDIAS/.test(x)), 'CB20 estado --etiqueta: las de la nube, y las que salieron a medias', r.out);
  r = va(['comprobar', '--etiqueta=base-pruebas']); ok(r.code === 0 && r.j.archivos[0].igual === true && !L('pg_restore').length, 'CB21 comprobar --etiqueta: la baja entera y cuadra con su marca, sin Postgres', r.out);
  const ult = guardadas().filter(x => x.tags.includes('base-pruebas') && guardadas().some(y => y.tags.includes('de-' + x.id))).pop(), f = join(REPO, ult.id), bien = readFileSync(f), roto = Buffer.from(bien); roto[50] ^= 1; writeFileSync(f, roto);
  r = va(['comprobar', '--etiqueta=base-pruebas']); ok(r.code === 1 && r.j.archivos[0].igual === false, 'CB21 con un byte cambiado: lo ve y sale con 1', r.out); writeFileSync(f, bien);

  // La vuelta
  const V = ['volver-base', '--de=pruebas'], negada = (x, re, txt) => { rmSync(join(REPO, 'vuelto'), { force: true }); r = va([...V, '--si'], x); ok(r.code === 1 && re.test(r.out) && !L('psql').some(y => y.entrada.includes('replication')), txt, r.out); HISTORIA.push(...L()); };
  r = va(V); ok(r.code === 0 && /volveria/.test(r.out) && !L('psql').some(y => y.entrada.includes('replication')), 'CB30 volver-base sin --si: dice qué copia y no escribe', r.out);
  negada({ HAY: '{"tablas" : 0, "cuentas" : 1, "almacenes" : 0}' }, /no está vacío/, 'CB31 con una cuenta dentro: se niega');
  negada({ HAY: '{"tablas" : 3, "cuentas" : 0, "almacenes" : 0}' }, /no está vacío/, 'CB31 con tablas: se niega');
  negada({ SUPABASE_ENSAYO_REF: REF.SUPABASE_REF }, /es el real o el de pruebas/, 'CB32 al real: se niega');
  negada({ SUPABASE_ENSAYO_REF: REF.SUPABASE_PRUEBAS_REF }, /es el real o el de pruebas/, 'CB32 al de pruebas: se niega');
  negada({ SUPABASE_ENSAYO_CLAVE: 'corta' }, /falta SUPABASE_ENSAYO_CLAVE/, 'CB32 sin su contraseña: lo dice');
  r = va([...V, '--si']); l = L(); HISTORIA.push(...l);
  const mete = l.find(x => x.que === 'psql' && x.entrada.includes('replication')), lista = l.find(x => x.lista !== undefined).lista;
  ok(r.code === 0 && r.j.igual && r.j.comparado.tablas === 4 && r.j.comparado.filas === 6, 'CB33 la vuelta: devuelta y comparada, igual', r.out);
  ok(mete.args.includes('--single-transaction') && mete.args.includes('ON_ERROR_STOP=1') && /^do \$\$.*create role copia_nube nologin.*\nset session_replication_role = replica;\n/.test(mete.entrada) && mete.pg === '127.0.0.1 5434 postgres disable 2', 'CB33 en una sola transacción, sin que salten los disparadores', mete.entrada.slice(0, 300));
  ok(/FUNCTION mesa f/.test(lista) && !/rls_auto_enable|EXTENSION|vault/.test(lista) && /TABLE DATA auth users/.test(lista) && !readdirSync(TMP).length, 'CB34 no repite lo que el proyecto ya trae igual ni lo de Supabase, y no deja la lista en el disco', lista);
  rmSync(join(REPO, 'vuelto')); r = va([...V, '--si'], { QUEDA: volcado('mal.dump', { ...TABLAS, 'public.duenos': [['user_id'], []] }) });
  ok(r.code === 1 && r.j.igual === false && /public\.duenos: 1 filas en la copia, 0 aquí/.test(r.j.diferencias[0]), 'CB35 si al comparar falta una fila: lo dice y sale con 1', r.out);
  rmSync(join(REPO, 'vuelto')); r = va([...V, '--si'], { NO_ENTRA: '1' });
  ok(r.code === 1 && /no se devolvió nada/.test(r.out), 'CB35 si algo no entra: nada se queda', r.out);
  r = va(['volver-base', '--de=real', '--si']); ok(r.code === 1 && /ninguna copia buena/.test(r.out), 'CB36 sin una copia buena de esa base: no vuelve a otra', r.out);

  // ---- La máquina de Fly (D-1017), con un `fly` inventado ----
  guion('fly', `const t = fs.readFileSync(0, 'utf8'), F = R + '/fly.json', d = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : { app: false, m: [] }, ver = a.slice(0, 2).join(' ');
const i = a.indexOf('--dockerfile'), c = i > 0 ? require('path').join(a[i + 1], '..', '..') : '', trae = c ? cp(c) : undefined; function cp(x) { return fs.readdirSync(x, { recursive: true, withFileTypes: true }).filter(y => y.isFile()).map(y => require('path').relative(x, require('path').join(y.parentPath || y.path, y.name))).sort(); }
apunta({ entrada: t, trae }); if (E.SIN_SESION && ver === 'auth whoami') process.exit(1);
if (E.FLY_CAE === ver) { process.stderr.write('Error: no pude con ' + t); process.exit(1); }
if (ver === 'machine list') { if (!d.app) { process.stderr.write('Could not find App'); process.exit(1); } process.stdout.write(JSON.stringify(d.m)); }
if (ver === 'apps create') d.app = true;
if (ver === 'machine run' && a.includes('--schedule')) d.m.push({ id: 'm1', name: a[a.indexOf('--name') + 1], state: 'started', region: 'fra', config: { schedule: 'daily', init: { cmd: a.slice(a.indexOf('--') + 1) } } });
fs.writeFileSync(F, JSON.stringify(d));`);
  const LLAVE = join(DIR, 'llave-nube'), CONOCIDOS = join(DIR, 'conocidos'), NUBE = { repositorio: 'sftp:nadie@caja-pruebas.test:nube', app: 'copia-de-prueba', llave: LLAVE, conocidos: CONOCIDOS }, cfgM = q => writeFileSync(CFG, JSON.stringify({ repositorio: 'sftp:nadie@caja-pruebas.test:mac', rutas: ['/x'], nube: { ...NUBE, ...q } }));
  writeFileSync(LLAVE, 'LLAVE-SECRETA-DE-PRUEBA'); writeFileSync(CONOCIDOS, 'caja huella'); cfgM();
  const flys = que => L('fly').filter(x => x.args.slice(0, 2).join(' ') === que), MV = (args, x) => { r = va(['maquina', ...args], x); HISTORIA.push(...L()); return r; };
  MV(['ver']); ok(r.code === 0 && r.j.aplicacion === 'no está', 'CB50 maquina ver, sin aplicación: lo dice', r.out);
  MV(['poner', 'real']); ok(r.code === 0 && /haria/.test(r.out) && !flys('apps create').length && !flys('secrets import').length, 'CB51 maquina poner sin --si: dice lo que haría y no crea nada', r.out);
  for (const [args, x, re] of [[['poner'], {}, /maquina ver/], [['poner', 'ensayo', '--si'], {}, /maquina ver/], [['poner', 'real', '--sí'], {}, /maquina ver/], [['poner', 'real', '--si'], { SIN_SESION: '1' }, /fly auth login/], [['poner', 'real', '--si'], { COPIA_BASE_REAL_CLAVE: '' }, /falta COPIA_BASE_REAL_CLAVE/]]) {
    MV(args, x); ok(r.code === 1 && re.test(r.out) && !flys('apps create').length && !flys('machine run').length, 'CB51 maquina ' + args.join(' ') + ' ' + Object.keys(x).join() + ': no', r.out); }
  cfgM({ llave: '/no/esta' }); MV(['poner', 'real', '--si']); ok(r.code === 1 && /«nube\.llave»/.test(r.out) && !flys('apps create').length, 'CB51 sin la llave que solo añade: no', r.out); cfgM();
  MV(['poner', 'real', '--si'], { FLY_CAE: 'secrets import' }); ok(r.code === 1 && /secrets import falló/.test(r.out) && !r.out.includes('SECRETA') && !flys('machine run').length, 'CB52 si fly falla al recibir los secretos: no los repite y no sigue', r.out);
  rmSync(join(REPO, 'fly.json'), { force: true });
  MV(['poner', 'real', '--si']); const correm = flys('machine run')[0], sec = Object.fromEntries(((flys('secrets import')[0] || {}).entrada || '').trim().split('\n').map(x => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]));
  ok(r.code === 0 && flys('apps create').length === 1 && correm.args.slice(-4).join(' ') === '-- base real --si' && ['--schedule daily', '--restart no', '--region fra', '--build-depot=false', '--skip-dns-registration'].every(x => correm.args.join(' ').includes(x)) && !correm.args.some(x => /^(-p|--port|--env|-e)$/.test(x)), 'CB53 poner real: su aplicación y una máquina diaria, sin puertos', r.out + JSON.stringify(correm));
  ok(Object.keys(sec).sort().join() === 'COPIA_BASE_REAL_CLAVE,COPIA_CAJA,COPIA_CONOCIDOS_B64,COPIA_LLAVE_B64,COPIA_NUBE_CLAVE,SUPABASE_REF' && sec.COPIA_CAJA === 'nadie@caja-pruebas.test' && Buffer.from(sec.COPIA_LLAVE_B64, 'base64').toString() === 'LLAVE-SECRETA-DE-PRUEBA' && flys('secrets import')[0].args.includes('--stage'), 'CB53 solo sus seis secretos, por la entrada: ni la clave del repositorio del Mac ni la de Supabase', Object.keys(sec).join());
  ok(JSON.stringify(correm.trae) === JSON.stringify([...LLEVA].sort()), 'CB54 a la imagen va solo lo de la lista, sacado de git', JSON.stringify(correm.trae));
  MV(['poner', 'real', '--si']); ok(r.code === 0 && !flys('machine run').length && flys('machine update').length === 1 && flys('machine update')[0].args.join(' ').includes('m1 -a copia-de-prueba') && !flys('apps create').length, 'CB55 otra vez: la pone al día, no crea otra', r.out);
  MV(['volver', 'pruebas', '--si'], { SUPABASE_ENSAYO_REF: REF.SUPABASE_ENSAYO_REF }); const vu = flys('machine run')[0]; ok(r.code === 0 && vu.args.includes('--rm') && !vu.args.includes('--schedule') && vu.args.slice(-4).join(' ') === '-- volver-base --de=pruebas --si', 'CB56 volver: una máquina de un solo uso', r.out + JSON.stringify(vu && vu.args));
  MV(['ver']); ok(r.code === 0 && r.j.maquinas.length === 1 && r.j.maquinas[0].cada === 'daily' && r.j.maquinas[0].orden === 'base real --si', 'CB57 ver: la de cada día', r.out);
  ok(!TODO.join('\n').includes('LLAVE-SECRETA') && !JSON.stringify(HISTORIA.map(x => x.args)).includes(Buffer.from('LLAVE-SECRETA-DE-PRUEBA').toString('base64')) && !readdirSync(TMP).length, 'CB58 la llave no sale en nada, y no queda nada en la carpeta temporal');
  {
    const D = readFileSync(join(RAIZ, 'fly-copia', 'Dockerfile'), 'utf8'), lineas = D.split('\n').filter(x => /^[A-Z]+ /.test(x)), git = spawnSync('git', ['-C', RAIZ, 'ls-files', '--', 'fly-copia', ...LLEVA], { encoding: 'utf8' }).stdout.trim().split('\n').sort();
    ok(/^FROM node:[^\s]+@sha256:[0-9a-f]{64}$/.test(lineas[0]) && lineas.filter(x => x.startsWith('COPY')).join() === 'COPY tools /app/tools,COPY fly-copia /app/fly-copia' && !lineas.some(x => /^(EXPOSE|ENV|ARG|ADD)/.test(x)) && lineas.includes('USER node'), 'CB59 la imagen: fijada por su huella, sin puertos ni secretos, y no corre como root', lineas.join(' | '));
    ok(JSON.stringify(git) === JSON.stringify([...LLEVA].sort()), 'CB59 todo lo de fly-copia/ está en la lista, y todo lo de la lista en git', JSON.stringify(git));
    ok(createHash('sha256').update(Buffer.from(readFileSync(join(RAIZ, 'fly-copia', 'supabase-raiz-2021.crt'), 'utf8').replace(/-----[^-]+-----|\s/g, ''), 'base64')).digest('hex') === '807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa', 'CB59 el certificado de Supabase es el oficial');
    const w = readFileSync(join(RAIZ, '.github', 'workflows', 'copia.yml'), 'utf8');
    ok(!/secrets\.|pull_request_target|flyctl/.test(w) && (w.match(/uses: /g) || []).length === (w.match(/uses: [\w\/-]+@[0-9a-f]{40}/g) || []).length && /permissions:\n  contents: read\n/.test(w), 'CB59 la Action: sin secretos, sin desplegar y con las acciones por su commit');
  }

  HISTORIA.push(...L());
  ok(!HISTORIA.some(x => x.que === 'restic' && ['forget', 'prune', 'rewrite', 'unlock', 'tag'].includes(x.args[0])), 'CB40 nunca forget ni prune');
  const dicho = TODO.join('\n'), args = JSON.stringify(HISTORIA.map(x => x.args));
  ok(HISTORIA.length > 60 && !Object.values(K).some(k => dicho.includes(k) || args.includes(k)), 'CB41 ninguna contraseña sale en lo impreso ni en los argumentos de nadie');
  ok(!dicho.includes('caja-pruebas.test') && !Object.values(REF).some(k => args.includes(k)), 'CB41 ni la dirección de la caja');
}

// Con Postgres de verdad: los esquemas de este repo en el origen, una copia, su lectura, la vuelta al vacío y la comparación.
async function conPostgres() {
  const de = p => ({ ...process.env, PGHOST: '127.0.0.1', PGPORT: p, PGUSER: 'postgres', PGPASSWORD: process.env.PG_CLAVE, PGDATABASE: 'postgres', PGSSLMODE: 'disable', PGOPTIONS: '-c prueba.sembrar=1' });
  const O = de(process.env.PG_ORIGEN), D = de(process.env.PG_VACIO);
  const p = (env, t) => { const r = spawnSync('psql', ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { env, encoding: 'utf8', input: t, maxBuffer: 1e8 }); if (r.status !== 0) throw new Error(r.stderr.slice(0, 1500)); return r.stdout.trim(); };
  const archivo = x => readFileSync(join(RAIZ, x), 'utf8');
  for (const x of [O, D]) p(x, archivo('tests/copia-base/supabase-mini.sql'));
  p(O, archivo('servidor/esquema.sql')); p(O, archivo('servidor/mesa.sql'));
  p(O, `insert into auth.users (id, email, raw_app_meta_data, email_confirmed_at) select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid, 'persona' || i || '@prueba.test', jsonb_build_object('n', i, 't', E'tab\\t, salto\\n, barra \\\\ y ñandú 🌊'), now() from generate_series(1, 40) i;
insert into auth.identities (user_id, provider, identity_data) select id, 'email', jsonb_build_object('email', email) from auth.users;
insert into auth.mfa_factors (id, user_id, factor_type, status, secret) select gen_random_uuid(), id, 'totp', 'verified', 'inventado' from auth.users limit 1;
insert into public.duenos select id from auth.users limit 1;
insert into auth.sessions (id, user_id, created_at, user_agent) select gen_random_uuid(), id, now(), 'prueba' from auth.users;
insert into public.clientes (id, nombre) select 'cliente-' || i, 'Cliente ' || i from generate_series(1, 5) i;
insert into mesa.registros (almacen, clave, valor, version, orden, app, dispositivo) select 'tareas', 'tk' || i, jsonb_build_object('t', repeat(E'línea \\\\. con\\ttab\\n', i % 50), 'n', i), 1, i, '5.53', 'aparato-de-prueba' from generate_series(1, 3000) i;
insert into mesa.historial (almacen, clave, valor, version, orden, app, dispositivo, hora) select almacen, clave, valor, version, orden, app, dispositivo, hora from mesa.registros limit 500;
insert into vault.secrets (name, secret) values ('llave', 'esto-no-sale-de-aqui');
create role copia_nube with login bypassrls connection limit 5 password '${scram(K.pruebas)}'; alter role copia_nube set default_transaction_read_only = on; grant pg_read_all_data to copia_nube; grant execute on function mesa.copia_apuntar(text, timestamptz, jsonb) to copia_nube;`);
  // En el vacío se entra como `postgres`, con su contraseña de siempre
  const env = { COPIA_PG_LOCAL_PRUEBAS: '127.0.0.1:' + process.env.PG_ORIGEN, COPIA_PG_LOCAL_ENSAYO: '127.0.0.1:' + process.env.PG_VACIO, SUPABASE_ENSAYO_CLAVE: process.env.PG_CLAVE, PGOPTIONS: '' };
  writeFileSync(CFG, JSON.stringify({ nube: { repositorio: REPO } }));
  let r = lanza(['iniciar', '--si', '--etiqueta=base'], env); ok(r.code === 0, 'CP1 el repositorio, creado', r.out);
  r = lanza(['base', 'pruebas', '--si'], { ...env, COPIA_BASE_PRUEBAS_CLAVE: azar('otra-') });
  ok(r.code === 1 && /no hay copia/.test(r.out) && /ninguna/.test(lanza(['estado', '--etiqueta=base-pruebas'], env).j.ultima_buena), 'CP2 con otra contraseña, el volcado falla y restic no guarda nada', r.out);
  r = lanza(['base', 'pruebas', '--si'], env);
  ok(r.code === 0 && r.j.bien && r.j.apuntada === 'sí' && r.j.copia.filas > 3500, 'CP3 volcada con el usuario que solo lee (su contraseña llegó a la base solo como huella), releída y apuntada', r.out);
  ok(p(O, `select count(*) from mesa.copias where origen = 'base' and buena > now() - interval '5 minutes'`) === '1' && !/esto-no-sale/.test(spawnSync('restic', ['dump', 'latest', '/base.dump', '--tag', 'base-pruebas'], { env: { ...process.env, RESTIC_REPOSITORY: REPO, RESTIC_PASSWORD: K.nube }, encoding: 'latin1', maxBuffer: 1e8 }).stdout), 'CP3 apuntada en su base, y sin los secretos de Vault dentro');
  r = lanza(['comprobar', '--etiqueta=base-pruebas'], env); ok(r.code === 0 && r.j.archivos[0].igual, 'CP4 comprobar: cuadra con su marca', r.out);
  r = lanza(['volver-base', '--de=pruebas', '--si'], env);
  ok(r.code === 0 && r.j.igual && r.j.comparado.cosas > 150 && r.j.comparado.tablas > 20, 'CP5 la vuelta a un proyecto vacío: igual cosa a cosa y fila a fila', r.out);
  const mira = `select json_build_object('u', (select count(*) from auth.users), 's', (select count(*) from auth.sessions), 'r', (select count(*) from mesa.registros), 'f', (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('mesa', 'public')), 'p', (select count(*) from pg_policies where schemaname in ('public', 'storage', 'mesa')), 't', (select count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid where not t.tgisinternal and c.relnamespace in ('auth'::regnamespace, 'mesa'::regnamespace, 'public'::regnamespace)), 'a', has_function_privilege('anon', 'mesa.copia_apuntar(text, timestamptz, jsonb)', 'execute'), 'b', (select count(*) from storage.buckets), 'h', (select max(id) from mesa.historial))`;
  const x = JSON.parse(p(O, mira)), y = JSON.parse(p(D, mira));
  ok(y.s === 0 && x.s === 40 && JSON.stringify({ ...x, s: 0 }) === JSON.stringify(y) && y.a === false && y.p > 10 && y.t >= 2, 'CP6 contado aparte en las dos bases: lo mismo, y sin sesiones abiertas', JSON.stringify([x, y]));
  ok(+p(D, `insert into mesa.historial (almacen, clave, valor, version, orden, app, dispositivo, hora) select almacen, clave, valor, version, orden, app, dispositivo, hora from mesa.registros limit 1 returning id`) > y.h, 'CP6 y la base devuelta sigue contando donde iba');
  r = lanza(['volver-base', '--de=pruebas', '--si'], env); ok(r.code === 1 && /no está vacío/.test(r.out), 'CP7 una segunda vuelta encima: se niega', r.out);
  // El mismo volcado, después de que alguien cambie una fila: la comparación tiene que verlo (si no, CP5 no diría nada)
  p(D, `update mesa.registros set valor = '{"n": 0}' where clave = 'tk7'; delete from auth.mfa_factors;`);
  const lee = async e => { const q = new Lector(), v = await cadena([VOLCAR, ['pg_restore', '--no-owner', '-f', '-']], { env: e, ultimo: d => q.trozo(d) }); return v.every(z => z.code === 0) ? q.fin() : null; };
  const [a, b] = [await lee({ ...O, PGOPTIONS: '' }), await lee({ ...D, PGOPTIONS: '' })], c = comparar(a, b, ['1; 0 1 TABLE DATA mesa registros postgres', '2; 0 1 TABLE DATA auth mfa_factors postgres', '3; 0 1 TABLE DATA auth users postgres', '4; 0 1 TABLE mesa registros postgres']);
  ok(!c.igual && c.diferencias.length === 2 && c.comparado.tablas === 3, 'CP8 una fila cambiada y otra borrada a propósito: las ve', JSON.stringify(c));
  ok(!Object.values(K).some(k => TODO.join('\n').includes(k)) && !TODO.join('\n').includes(process.env.PG_CLAVE), 'CP9 ninguna contraseña en lo impreso');
}
