// Prueba de la copia de la base de datos (D-1015 a D-1018): tools/copia-base.mjs y las órdenes `base` y `volver-base` de
// tools/copia-fuera.mjs. Node 18+:
//   node tests/copia-base.mjs                 sin red: un restic, un pg_dump, un pg_restore y un psql inventados en una carpeta temporal
//                                             apuntan cada llamada. Comprueba que un volcado que falla o está cortado no deja copia
//                                             buena ni se apunta, que nada toca el disco, que ninguna contraseña sale en lo impreso
//                                             ni en los argumentos y que la vuelta se niega con algo dentro.
//   node tests/copia-base.mjs --con-postgres  con las herramientas de verdad y dos Postgres 17 en 127.0.0.1 (los de la Action, .github/
//                                             workflows/copia.yml): los esquemas de este repo, una copia, su lectura, la vuelta y la
//                                             comparación. PG_ORIGEN y PG_VACIO, sus puertos; PG_CLAVE, la de su `postgres`.
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CON = process.argv.includes('--con-postgres'), RAIZ = fileURLToPath(new URL('..', import.meta.url));
const GUION = process.env.COPIA_GUION || join(RAIZ, 'tools', 'copia-fuera.mjs');   // en la imagen, el que lleva dentro
process.env.COPIA_CERTIFICADO = process.env.COPIA_CERTIFICADO || join(RAIZ, 'fly-copia', 'supabase-raiz-2021.crt');
const { Lector, plana, vuelve, comparar, conexion, VOLCAR, cadena } = await import(pathToFileURL(join(dirname(GUION), 'copia-base.mjs')).href);
const { LLEVA } = CON ? {} : await import(pathToFileURL(join(RAIZ, 'tools', 'copia-maquina.mjs')).href);
const { scram } = await import(pathToFileURL(join(dirname(GUION), 'web.mjs')).href);
const DIR = realpathSync(mkdtempSync(join(tmpdir(), 'copia-base-')));
const azar = p => p + randomBytes(16).toString('hex');
const K = { nube: azar('nube-'), pruebas: azar('pruebas-'), real: azar('real-'), ensayo: azar('ensayo-'), archivos: azar('archivos-') };
const REF = { SUPABASE_REF: 'r'.repeat(20), SUPABASE_PRUEBAS_REF: 'p'.repeat(20), SUPABASE_ENSAYO_REF: 'e'.repeat(20) };
let n = 0, fallos = 0; const TODO = [];
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra ? ' · ' + String(extra).slice(0, 900) : '')); } };
const CFG = join(DIR, 'copia.json'), REPO = join(DIR, 'caja');
const claves = { COPIA_NUBE_CLAVE: K.nube, COPIA_BASE_PRUEBAS_CLAVE: K.pruebas, COPIA_BASE_REAL_CLAVE: K.real, SUPABASE_ENSAYO_CLAVE: K.ensayo, COPIA_ARCHIVOS_PRUEBAS_LLAVE: K.archivos, COPIA_ARCHIVOS_REAL_LLAVE: K.archivos, ...REF };
// Las órdenes se lanzan desde una copia sin ningún .env por encima (si no, lo que aquí falta saldría del de verdad), con su propio git
const SUELTO = CON ? GUION : join(DIR, 'suelto', 'tools', 'copia-fuera.mjs');
if (!CON) {
  for (const f of [...LLEVA, 'tools/copia-maquina.mjs']) { mkdirSync(join(DIR, 'suelto', dirname(f)), { recursive: true }); copyFileSync(join(RAIZ, f), join(DIR, 'suelto', f)); }
  for (const a of [['init', '-q'], ['add', '.'], ['-c', 'user.name=prueba', '-c', 'user.email=p@prueba.test', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'prueba']]) if (spawnSync('git', ['-C', join(DIR, 'suelto'), ...a]).status !== 0) throw new Error('git ' + a[0]);
}
const lanza = (args, env) => {
  const r = spawnSync(process.execPath, [SUELTO, ...args], { encoding: 'utf8', env: { ...process.env, COPIA_CERTIFICADO: '', HOME: DIR, COPIA_ARCHIVO: CFG, ...claves, ...env } });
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
  // Una regla con un paréntesis menos es la misma; con otro número, otro texto u otro sentido, no
  const R = (x, tipo = 'TABLE') => ['videos', tipo, 'public', 'CREATE TABLE public.videos (\n    t text,\n    CONSTRAINT v CHECK ' + x + ',\n    CONSTRAINT w CHECK ((t <> 1))\n);'], igu = (x, y, t) => comparar(con0(R(x, t)), con0(R(y, t)), [...LISTA, `9; 1 1 ${t || 'TABLE'} public videos postgres`]).igual, con0 = x => leer(sql(TABLAS, { cosas: [FN, ACL, x] }));
  const U = "((((char_length(t) >= 1) AND (char_length(t) <= 9)) AND (t !~ '[(\\r'::text)))", D = "(((char_length(t) >= 1) AND (char_length(t) <= 9) AND (t !~ '[(\\r'::text)))";
  const son = [[U, D], ['((((a) OR (b)) OR (c)))', '(((a) OR (b) OR (c)))'], ["((((a) AND (b)) AND ((c) AND (d))))", '(((a) AND (b) AND (c) AND (d)))'], [`(((v IS NULL) OR\nCASE\n    WHEN (((a) AND (b)) AND (c)) THEN false\n    ELSE true\nEND))`, `(((v IS NULL) OR\nCASE\n    WHEN ((a) AND (b) AND (c)) THEN false\n    ELSE true\nEND))`]];
  const noson = [[U, D.replace('9', '8')], [U, D.replace('[(', '[')], ['((((a) AND (b)) OR (c)))', '(((a) AND ((b) OR (c))))'], ['((((a) AND (b)) OR (c)))', '(((a) AND (b) OR (c)))'], ['(((NOT ((a) AND (b))) AND (c)))', '(((NOT (a) AND (b)) AND (c)))'], ['((f((a) AND (b)) AND (c)))', '((f(a) AND (b) AND (c)))'], ["((t = ' ((a) AND (b)) AND (c)'))", "((t = ' (a) AND (b) AND (c)'))"]];
  ok(son.every(x => igu(...x)) && !noson.some(x => igu(...x)) && !igu(U, D, 'FUNCTION') && plana('CREATE TABLE x (') === 'CREATE TABLE x (' && plana(U) === D, 'CB3 la misma regla con un paréntesis menos es igual; cualquier otro cambio, no', JSON.stringify([son.map(x => igu(...x)), noson.map(x => igu(...x)), plana(U)]));
  // Los permisos por omisión de `postgres` y los de Supabase se llaman igual: uno no tapa al otro
  const OM = (de, a) => ['DEFAULT PRIVILEGES FOR TABLES', 'DEFAULT ACL', 'public', `ALTER DEFAULT PRIVILEGES FOR ROLE ${de} IN SCHEMA public GRANT ALL ON TABLES TO ${a};`], LO = [...LISTA, '8; 826 1 DEFAULT ACL public DEFAULT PRIVILEGES FOR TABLES postgres'], con = (...x) => leer(sql(TABLAS, { cosas: [FN, ACL, ...x] }));
  c = [comparar(con(OM('postgres', 'a'), OM('supabase_admin', 'z')), con(OM('supabase_admin', 'y'), OM('postgres', 'a')), LO), comparar(con(OM('postgres', 'a'), OM('supabase_admin', 'z')), con(OM('postgres', 'web'), OM('supabase_admin', 'z')), LO), comparar(con(OM('supabase_admin', 'z')), con(OM('postgres', 'web'), OM('supabase_admin', 'z')), LISTA)];
  ok(c[0].igual && !c[1].igual && !c[2].igual && /distinto: DEFAULT ACL .* postgres/.test(c[1].diferencias[0]) && /de más: DEFAULT ACL .* postgres/.test(c[2].diferencias[0]), 'CB3 los permisos por omisión de postgres: distintos o de más, los ve; los de Supabase no cuentan', JSON.stringify(c));
  c = comparar(A, leer(sql({ ...TABLAS, 'auth.users': [['id', 'email'], [['1', 'uno@prueba.test']]] }, { cosas: [FN.map((x, i) => (i === 3 ? x.replace('void', 'text') : x)), ['g()', 'FUNCTION', 'mesa', 'CREATE FUNCTION mesa.g()']] })), LISTA);
  ok(!c.bien && c.cuantas === 4 && ['distinto: FUNCTION mesa f(text)', 'falta: ACL mesa TABLE registros', 'de más: FUNCTION mesa g()'].every(x => c.diferencias.includes(x)) && c.diferencias.some(x => /^auth\.users: 2 filas en la copia, 1 aquí/.test(x)), 'CB3 una función distinta, un permiso que falta, algo de más y una fila perdida: las cuatro', JSON.stringify(c));
  ok(!leer(sql(TABLAS, { fin: false })).entera && !leer(sql(TABLAS).slice(0, -200)).entera, 'CB4 un volcado cortado no cuenta como entero');
  const van = ['5; 2615 1 SCHEMA - mesa postgres', '6; 0 0 ACL - SCHEMA mesa postgres', '6; 0 0 ACL - SCHEMA public pg_database_owner', '7; 1259 1 TABLE mesa registros postgres', '7; 1259 1 TABLE DATA finanzas movimientos postgres', '8; 1259 2 SEQUENCE SET mesa historial_id_seq postgres',
    '9; 0 3 TABLE DATA auth users supabase_auth_admin', '9; 0 3 TABLE DATA auth mfa_factors supabase_auth_admin', '9; 0 3 TABLE DATA storage buckets supabase_storage_admin', '4; 2620 1 TRIGGER auth sessions mesa_portal_sesion supabase_auth_admin', '4; 3256 1 POLICY storage objects archivos_ver supabase_storage_admin',
    '4; 826 1 DEFAULT ACL public DEFAULT PRIVILEGES FOR TABLES postgres', '4; 2606 1 FK CONSTRAINT public duenos duenos_user_id_fkey postgres', '4; 0 1 ROW SECURITY mesa registros postgres', '4; 826 1 DEFAULT ACL - DEFAULT PRIVILEGES FOR FUNCTIONS postgres'];
  const quedan = ['; Archive created at 2027-01-01', '5; 2615 1 SCHEMA - auth supabase_admin', '5; 2615 1 SCHEMA - public pg_database_owner', '6; 0 0 ACL - SCHEMA auth supabase_admin', '7; 1259 1 TABLE auth users supabase_auth_admin', '9; 0 3 TABLE DATA auth schema_migrations supabase_auth_admin', '9; 0 3 TABLE DATA auth sessions supabase_auth_admin',
    '9; 0 3 TABLE DATA auth refresh_tokens supabase_auth_admin', '9; 0 3 TABLE DATA storage objects supabase_storage_admin', '9; 0 3 TABLE DATA vault secrets supabase_admin', '9; 0 3 TABLE DATA cron job supabase_admin', '3; 3079 1 EXTENSION - pgcrypto ', '4; 2620 1 TRIGGER storage objects update_objects_updated_at supabase_storage_admin',
    '4; 826 1 DEFAULT ACL public DEFAULT PRIVILEGES FOR TABLES supabase_admin', '4; 3466 1 EVENT TRIGGER - pgrst_ddl_watch supabase_admin', '4; 0 0 COMMENT - EXTENSION pgcrypto '];
  ok(van.every(vuelve) && !quedan.some(vuelve), 'CB5 qué se devuelve: lo propio, las cuentas, los almacenes, los disparadores de auth y las políticas; nada más', JSON.stringify([van.filter(x => !vuelve(x)), quedan.filter(vuelve)]));
  ok(!VOLCAR.some(x => /pass|clave|host|user/i.test(x) && x !== '--no-password') && VOLCAR.includes('--exclude-table-data=auth.sessions') && VOLCAR.includes('--exclude-table-data=vault.secrets'), 'CB6 el volcado no lleva sesiones ni Vault, y sus argumentos no llevan con qué se entra', VOLCAR.join(' '));
  // Una orden que acaba antes no deja a la anterior colgada, y una que falla lo dice
  const t0 = Date.now(), N = process.execPath, r = await cadena([[N, '-e', 'process.stdout.write(Buffer.alloc(3e6))'], [N, '-e', 'process.exit(0)']], { env: process.env }), r2 = await cadena([[N, '-e', 'process.stdout.write(Buffer.alloc(3e6));setTimeout(()=>{},60000)'], [N, '-e', 'process.stderr.write("mal");process.exit(3)']], { env: process.env }), r3 = await cadena([['no-existe-esta-orden']], { env: process.env });
  // Lo que cierra la transacción entra solo si todo lo de delante acabó bien, también si lo mata una señal después de darlo todo
  const eco = async x => { let t = ''; const v = await cadena([[N, '-e', x], [N, '-e', 'process.stdin.pipe(process.stdout)'], [N, '-e', 'process.stdin.pipe(process.stdout)']], { env: process.env, antes: 'A;', despues: 'Z;', ultimo: d => { t += d; } }); return [t, v.map(y => y.code)]; };
  const ec = [await eco('process.stdout.write("datos;")'), await eco('process.stdout.write("datos;",()=>process.exit(1))'), await eco('process.stdout.write("datos;",()=>process.kill(process.pid,"SIGKILL"))')];
  ok(ec[0][0] === 'A;datos;Z;' && ec[1][0] === 'A;datos;' && ec[2][0] === 'A;datos;' && ec[1][1][0] === 1 && ec[2][1][0] !== 0, 'CB7 el cierre entra solo si todo lo de antes acabó bien', JSON.stringify(ec));
  Object.assign(process.env, claves); const cx = conexion('pruebas', Error).env; for (const k of Object.keys(claves)) delete process.env[k];
  ok(cx.PGSSLMODE === 'verify-full' && cx.PGSSLROOTCERT === process.env.COPIA_CERTIFICADO && cx.PGHOST === 'db.' + REF.SUPABASE_PRUEBAS_REF + '.supabase.co', 'CB8 a una base de verdad, solo comprobando su certificado', JSON.stringify({ ...cx, PGPASSWORD: '' }));
  ok(r[1].code === 0 && r2[1].code === 3 && r2[1].err === 'mal' && r3[0].code !== 0 && /no está instalado/.test(r3[0].err) && Date.now() - t0 < 20000, 'CB7 la cadena de órdenes no se cuelga y dice qué falló', JSON.stringify([r, r2, r3]));
}

if (CON) await conPostgres(); else await inventado();
acabar();

async function inventado() {
  const BIN = join(DIR, 'bin'), LOG = join(DIR, 'llamadas.jsonl'), TMP = join(DIR, 'tmp'); mkdirSync(BIN); mkdirSync(TMP); mkdirSync(REPO); writeFileSync(join(REPO, 'indice.json'), '[]');
  writeFileSync(CFG, JSON.stringify({ repositorio: 'sftp:nadie@caja-pruebas.test:mac', rutas: ['/x'], llave: '/x/llave', nube: { repositorio: 'sftp:nadie@caja-pruebas.test:nube' } }));
  const guion = (nombre, txt) => { writeFileSync(join(BIN, nombre), `#!${process.execPath}\nconst fs = require('fs'), a = process.argv.slice(2), LOG = ${JSON.stringify(LOG)}, R = ${JSON.stringify(REPO)}, E = process.env;
const crudo = a.slice(), apunta = x => fs.appendFileSync(LOG, JSON.stringify({ que: '${nombre}', args: crudo, tmp: fs.readdirSync(${JSON.stringify(TMP)}), clave: E.RESTIC_PASSWORD === ${JSON.stringify(K.nube)}, repo: E.RESTIC_REPOSITORY, pg: [E.PGHOST, E.PGPORT, E.PGUSER, E.PGSSLMODE, ${JSON.stringify([K.pruebas, K.real, K.ensayo])}.indexOf(E.PGPASSWORD)].join(' '), ...x }) + '\\n');
${txt}`); chmodSync(join(BIN, nombre), 0o755); };
  guion('restic', `for (let i = 1; i < a.length;) { if (a[i] === '--') break; if (a[i] === '-o') a.splice(i, 2); else i++; }
const cp = require('child_process'), idx = JSON.parse(fs.readFileSync(R + '/indice.json')), etiquetas = a.filter((x, i) => a[i - 1] === '--tag');
const mal = m => { process.stderr.write(JSON.stringify({ message_type: 'exit_error', code: 1, message: m }) + '\\n'); process.exit(1); };
const guarda = b => { const id = (idx.length + 1).toString(16).padStart(8, 'a') + 'c'.repeat(56); fs.writeFileSync(R + '/' + id, b); idx.push({ id, short_id: id.slice(0, 8), time: new Date(Date.now() + idx.length * 1000).toISOString(), tags: etiquetas, paths: ['/x'], f: a[a.indexOf('--stdin-filename') + 1] }); fs.writeFileSync(R + '/indice.json', JSON.stringify(idx)); process.stdout.write(JSON.stringify({ message_type: 'summary', snapshot_id: id, data_added_packed: 100 }) + '\\n'); };
if (a[0] === 'backup' && a.includes('--stdin-from-command')) { apunta(); const c = a.slice(a.indexOf('--') + 1), r = cp.spawnSync(c[0], c.slice(1), { maxBuffer: 1e8 }); if (r.status !== 0) { process.stderr.write('subprocess pg_dump: ' + r.stderr + '\\n'); mal('command failed: exit status 1'); } guarda(E.CORTA ? r.stdout.subarray(0, r.stdout.length - 60) : r.stdout); }
else if (a[0] === 'backup') { const t = fs.readFileSync(0); apunta({ entrada: String(t) }); if (E.SIN_MARCA) mal('connection lost'); guarda(t); }
else { apunta(); if (a[0] === 'version') process.stdout.write('restic 0.20.0 inventado\\n'); else if (a[0] === 'snapshots') process.stdout.write(JSON.stringify(idx.filter(x => etiquetas.some(t => x.tags.includes(t)))));
else if (a[0] === 'dump') { const id = a.find(x => /^[0-9a-f]{64}$/.test(x)), b = fs.readFileSync(R + '/' + id), van = fs.readFileSync(LOG, 'utf8').split('\\n').filter(x => x.includes('"dump"')).length; process.stdout.write(b, () => process.exit(E.DUMP_CAE === String(van) ? 1 : 0)); }
else if (a[0] === 'ls') { const x = idx.find(y => y.id === a[1]); process.stdout.write(JSON.stringify({ type: 'file', path: '/' + x.f, size: 1, mtime: x.time }) + '\\n'); }
else if (a[0] === 'check') process.stdout.write('no errors\\n'); else process.exit(2); }`);
  guion('pg_dump', `apunta(); if (E.LEE_CAE && fs.existsSync(R + '/vuelto')) { process.stdout.write(fs.readFileSync(E.QUEDA)); process.stdout.write('', () => process.exit(1)); return; }
if (E.CAE) { process.stdout.write('medio volcado'); process.stderr.write('pg_dump: error: connection to server at "' + E.PGHOST + '" failed: ' + E.PGPASSWORD); process.exit(1); }
process.stdout.write(fs.readFileSync(E.PGPORT === '5434' ? (fs.existsSync(R + '/vuelto') ? E.QUEDA : E.VACIO) : E.VUELCA));`);
  guion('pg_restore', `const t = fs.readFileSync(0, 'utf8'), l = a.includes('-L') ? fs.readFileSync(a[a.indexOf('-L') + 1], 'utf8') : undefined; apunta({ lista: l }); let j; try { j = JSON.parse(t); } catch { process.stderr.write('pg_restore: error: could not read from input file: end of file'); process.exit(1); }
process.stdout.write(a.includes('--list') ? j.toc : j.sql);`);
  guion('psql', `const t = fs.readFileSync(0, 'utf8'); apunta({ entrada: t }); if (E.PSQL_CAE) { process.stderr.write('FATAL: ' + E.PGPASSWORD); process.exit(2); }
const veces = fs.readFileSync(LOG, 'utf8').split('\\n').filter(x => x.includes('copia_apuntar')).length;
if (t.includes('copia_apuntar') && veces < +(E.A_LA || 0)) { process.stderr.write('psql: error: se cortó'); process.exit(2); }
if (t.includes('copia_apuntar')) process.stdout.write(E.NO_APUNTA ? '{"ok": false}\\n' : '{"ok": true}\\n'); else if (t.includes('json_build_object')) process.stdout.write(E.HAY || '{"tablas" : 0, "cuentas" : 0, "almacenes" : 0}\\n'); else if (t.includes('session_replication_role')) { if (E.NO_ENTRA) { process.stderr.write('psql:<stdin>:9: ERROR:  invalid input syntax for type uuid: "DATO-DE-FILA"\\nDETAIL:  Key (email)=(DATO-DE-FILA) already exists.\\nCONTEXT:  COPY users, line 1: "DATO-DE-FILA"'); process.exit(3); } if (/^begin;/.test(t) && /\\ncommit;\\n$/.test(t)) fs.writeFileSync(R + '/vuelto', '1'); }`);
  // El volcado inventado: su lista y su SQL, en JSON (pg_restore lo entiende; cortado, no)
  const toc = ['; Archive created', '1; 2615 1 SCHEMA - mesa postgres', '2; 1255 1 FUNCTION mesa f(text) postgres', '3; 1255 2 FUNCTION public rls_auto_enable() postgres', '9; 3079 1 EXTENSION - pgcrypto ', ...Object.keys(TABLAS).map((t, i) => `${10 + i}; 0 ${i} TABLE DATA ${t.replace('.', ' ')} postgres`), '20; 0 1 TABLE DATA vault secrets supabase_admin'].join('\n') + '\n';
  const RLS = ['rls_auto_enable()', 'FUNCTION', 'public', 'CREATE FUNCTION public.rls_auto_enable()'], MESA = ['mesa', 'SCHEMA', '-', 'CREATE SCHEMA mesa;'];
  const volcado = (nombre, tablas, cosas = [MESA, FN, RLS], fin = true) => { const f = join(DIR, nombre); writeFileSync(f, JSON.stringify({ toc, sql: sql(tablas, { cosas, fin }) })); return f; };
  const BUENO = volcado('bueno.dump', TABLAS), VACIO = volcado('vacio.dump', { 'auth.users': [['id', 'email'], []] }, [RLS]);
  const env = { PATH: BIN + ':' + process.env.PATH, RESTIC: '', TMPDIR: TMP, VUELCA: BUENO, VACIO, QUEDA: BUENO, COPIA_PG_LOCAL_PRUEBAS: '127.0.0.1:5433', COPIA_PG_LOCAL_REAL: '127.0.0.1:5432', COPIA_PG_LOCAL_ENSAYO: '127.0.0.1:5434', COPIA_ESPERA_MS: '1' };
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
  ok(b.args.join(' ').includes('--stdin-filename base.dump --stdin-from-command -- pg_dump --format=custom') && b.args.includes('base-pruebas') && b.repo === 'sftp:nadie@caja-pruebas.test:nube' && l.filter(x => x.que === 'restic').every(x => x.clave && x.repo === b.repo && (x.args[0] === 'version' || x.args.some(y => y.startsWith('sftp.args=-i /x/llave ')))), 'CB11 en el repositorio de la nube, con su clave y su etiqueta', JSON.stringify(b));
  ok(l.find(x => x.que === 'pg_dump').pg === '127.0.0.1 5433 copia_nube disable 0', 'CB11 entra con el usuario que solo lee y su contraseña por el entorno', l.find(x => x.que === 'pg_dump').pg);
  const j = JSON.parse(marca.entrada);
  ok(j.sha === createHash('sha256').update(readFileSync(BUENO)).digest('hex') && j.bytes === readFileSync(BUENO).length && j.tablas === 4 && l.indexOf(marca) > l.findIndex(x => x.que === 'pg_restore') && l.findIndex(x => x.que === 'psql' && x.entrada.includes('copia_apuntar')) > l.indexOf(marca), 'CB12 la marca lleva la huella de lo releído, va después de releer y antes de apuntar', marca.entrada);
  ok(/^begin read write;\nselect mesa\.copia_apuntar\('base', now\(\), '\{"id":"[0-9a-f]{8}","bytes":\d+,"tablas":4,"filas":6\}'::jsonb\);\ncommit;$/.test(apuntada.entrada), 'CB12 lo que se apunta: el identificador y los tamaños', apuntada.entrada);
  ok(l.every(x => !x.tmp.length) && !readdirSync(TMP).length, 'CB13 el volcado nunca está en un archivo, ni a medias');

  const mal = (x, re, txt, cual = 'pruebas', deja = 0) => { const antes = medida(), q = va(['base', cual, '--si'], x), d = medida(); ok(q.code === 1 && re.test(q.out) && d.marcas === antes.marcas && d.total === antes.total + deja && !apuntadas().length, txt, q.out + JSON.stringify([antes, d])); };
  mal({ CAE: '1' }, /no hay copia: el volcado de la base falló: .*pg_dump: error: connection to server/, 'CB14 si el volcado falla: ni copia, ni marca, ni apuntada');
  ok(l.some(x => x.que === 'restic' && x.args[0] === 'dump' && x.args.includes('--no-cache')), 'CB15 relee de la caja, no de lo que restic se guardó aquí');
  mal({ CORTA: '1' }, /no se pudo releer lo guardado/, 'CB15 guardado cortado: al releer lo ve; sin marca y sin apuntar', 'pruebas', 1);
  for (const q of ['auth.users', 'public.duenos', 'mesa.registros', 'mesa.historial']) mal({ VUELCA: volcado('sin.dump', Object.fromEntries(Object.entries(TABLAS).filter(([t]) => t !== q))) }, new RegExp('no trae ' + q.replace('.', '\\.')), `CB15 sin ${q}, que tiene que estar: no es buena`, 'pruebas', 1);
  mal({ VUELCA: volcado('cortada.dump', TABLAS, undefined, false) }, /el volcado está cortado/, 'CB15 un volcado que no llega a su final: no es buena', 'pruebas', 1);
  mal({ VUELCA: volcado('vacia.dump', { ...TABLAS, 'auth.users': [['id', 'email'], []] }) }, /viene vacía auth\.users/, 'CB15 la real sin ninguna cuenta: no es buena', 'real', 1);
  mal({ SIN_MARCA: '1' }, /no pude dejar su marca/, 'CB16 sin poder dejar la marca: no es buena ni se apunta', 'pruebas', 1);
  mal({ COPIA_PG_LOCAL_PRUEBAS: '' }, /falta el certificado de Supabase/, 'CB17 fuera de la máquina, sin el certificado: no entra en ninguna base');
  mal({ COPIA_PG_LOCAL_PRUEBAS: 'db.otra.test:5432' }, /solo en 127\.0\.0\.1/, 'CB17 una base «local» que no lo es: no');
  for (const x of [{ NO_APUNTA: '1' }, { PSQL_CAE: '1' }]) { const antes = medida(); r = va(['base', 'pruebas', '--si'], x); ok(r.code === 3 && r.j && r.j.copia && /^NO/.test(r.j.apuntada) && apuntadas().length === (x.NO_APUNTA ? 1 : 3) && medida().marcas === antes.marcas + 1, 'CB18 si no se puede apuntar: la copia vale, y lo dice con un 3', r.out); }
  r = va(['base', 'pruebas', '--si'], { A_LA: '3' }); ok(r.code === 0 && r.j.apuntada === 'sí' && apuntadas().length === 3 && L('pg_dump').length === 1, 'CB18 si apuntar falla dos veces y a la tercera va: bien, con un solo volcado', r.out); medida();

  // Desde el Mac, sin herramientas de Postgres
  r = va(['estado', '--etiqueta=base-pruebas', '--todas']); ok(r.code === 0 && r.j.archivo === 'el repositorio de la nube' && /^2027|^20/.test(r.j.ultima_buena) && r.j.copias.some(x => / A MEDIAS/.test(x)), 'CB20 estado --etiqueta: las de la nube, y las que salieron a medias', r.out);
  r = va(['comprobar', '--etiqueta=base-pruebas']); ok(r.code === 0 && r.j.archivos[0].igual === true && !L('pg_restore').length, 'CB21 comprobar --etiqueta: la baja entera y cuadra con su marca, sin Postgres', r.out);
  const ult = guardadas().filter(x => x.tags.includes('base-pruebas') && guardadas().some(y => y.tags.includes('de-' + x.id))).pop(), f = join(REPO, ult.id), bien = readFileSync(f), roto = Buffer.from(bien); roto[50] ^= 1; writeFileSync(f, roto);
  r = va(['comprobar', '--etiqueta=base-pruebas']); ok(r.code === 1 && r.j.archivos[0].igual === false, 'CB21 con un byte cambiado: lo ve y sale con 1', r.out); writeFileSync(f, bien);

  // La vuelta
  const V = ['volver-base', '--de=pruebas'], negada = (x, re, txt) => { rmSync(join(REPO, 'vuelto'), { force: true }); r = va([...V, '--si'], x); ok(r.code === 1 && re.test(r.out) && !L('psql').some(y => y.entrada.includes('replication')), txt, r.out); HISTORIA.push(...L()); };
  r = va(V); ok(r.code === 0 && /volveria/.test(r.out) && !L('psql').some(y => y.entrada.includes('replication')), 'CB30 volver-base sin --si: dice qué copia y no escribe', r.out);
  negada({ HAY: '{"tablas" : 0, "cuentas" : 1, "almacenes" : 0}' }, /no está vacío/, 'CB31 con una cuenta dentro: se niega');
  negada({ HAY: '{"tablas" : 3, "cuentas" : 0, "almacenes" : 0}' }, /no está vacío/, 'CB31 con tablas: se niega');
  negada({ HAY: '{"tablas" : 0, "cuentas" : 0, "almacenes" : 1}' }, /no está vacío/, 'CB31 con un almacén: se niega');
  for (const k of ['SUPABASE_REF', 'SUPABASE_PRUEBAS_REF']) negada({ [k]: '' }, /sin saber cuáles son/, 'CB32 sin ' + k + ', no sabe a cuál no volver: se niega');
  negada({ SUPABASE_ENSAYO_REF: REF.SUPABASE_REF }, /es el real o el de pruebas/, 'CB32 al real: se niega');
  negada({ SUPABASE_ENSAYO_REF: REF.SUPABASE_PRUEBAS_REF }, /es el real o el de pruebas/, 'CB32 al de pruebas: se niega');
  negada({ SUPABASE_ENSAYO_CLAVE: 'corta' }, /falta SUPABASE_ENSAYO_CLAVE/, 'CB32 sin su contraseña: lo dice');
  r = va([...V, '--si']); l = L(); HISTORIA.push(...l);
  const mete = l.find(x => x.que === 'psql' && x.entrada.includes('replication')), lista = l.find(x => x.lista !== undefined).lista;
  ok(r.code === 0 && r.j.igual && r.j.comparado.tablas === 4 && r.j.comparado.filas === 6, 'CB33 la vuelta: devuelta y comparada, igual', r.out);
  ok(!mete.args.includes('--single-transaction') && mete.args.includes('ON_ERROR_STOP=1') && /^begin;\ndo \$\$[^]*create role copia_nube nologin[^]*alter default privileges for role postgres in schema %I revoke all[^]*\nset session_replication_role = replica;\n[^]*CREATE SCHEMA mesa;[^]*\ncommit;\n$/.test(mete.entrada) && mete.entrada.match(/commit;/g).length === 1 && mete.pg === '127.0.0.1 5434 postgres disable 2', 'CB33 en una sola transacción, sin que salten los disparadores', mete.entrada.slice(0, 300));
  ok(/FUNCTION mesa f/.test(lista) && !/rls_auto_enable|EXTENSION|vault/.test(lista) && /TABLE DATA auth users/.test(lista) && !readdirSync(TMP).length, 'CB34 no repite lo que el proyecto ya trae igual ni lo de Supabase, y no deja la lista en el disco', lista);
  rmSync(join(REPO, 'vuelto')); r = va([...V, '--si'], { QUEDA: volcado('mal.dump', { ...TABLAS, 'public.duenos': [['user_id'], []] }) });
  ok(r.code === 1 && r.j.igual === false && /public\.duenos: 1 filas en la copia, 0 aquí/.test(r.j.diferencias[0]), 'CB35 si al comparar falta una fila: lo dice y sale con 1', r.out);
  rmSync(join(REPO, 'vuelto')); r = va([...V, '--si'], { NO_ENTRA: '1' }); HISTORIA.push(...L());
  ok(r.code === 1 && /no se devolvió nada.*invalid input syntax for type uuid: \[…\]/.test(r.out) && !r.out.includes('DATO-DE-FILA'), 'CB35 si algo no entra: nada se queda, y el error no enseña la fila', r.out);
  r = va([...V, '--si'], { DUMP_CAE: '3' }); HISTORIA.push(...L()); const m3 = L('psql').find(x => x.entrada.includes('replication'));
  ok(r.code === 1 && /no se devolvió nada/.test(r.out) && m3 && !/commit/.test(m3.entrada) && !existsSync(join(REPO, 'vuelto')), 'CB37 si la copia se corta mientras vuelve, aunque haya llegado todo: sin «commit», no queda nada', r.out + (m3 && m3.entrada.slice(-80)));
  for (const k of ['1', '2']) { r = va([...V, '--si'], { DUMP_CAE: k }); ok(r.code === 1 && !L('psql').some(x => x.entrada.includes('replication')), 'CB37 y si se corta al leerla, ni empieza (' + k + ')', r.out); }
  r = va([...V, '--si'], { LEE_CAE: '1' }); HISTORIA.push(...L()); ok(r.code === 1 && /devuelta, pero no la pude comprobar/.test(r.out) && !/"igual": true/.test(r.out), 'CB37 si no se puede leer lo devuelto, no dice que es igual', r.out); rmSync(join(REPO, 'vuelto'));
  const RLS2 = [...RLS.slice(0, 3), 'CREATE FUNCTION public.rls_auto_enable() -- otra'];
  r = va([...V, '--si'], { VACIO: volcado('vacio2.dump', { 'auth.users': [['id', 'email'], []] }, [RLS2]), QUEDA: volcado('queda2.dump', TABLAS, [MESA, FN, RLS2]) }); HISTORIA.push(...L());
  ok(r.code === 0 && r.j.igual && /FUNCTION public rls_auto_enable\(\)/.test(r.j.de_supabase[0]) && !/rls_auto_enable/.test(L('pg_restore').find(x => x.lista !== undefined).lista), 'CB38 si la función que trae Supabase ha cambiado: se queda la suya, y se dice', r.out); rmSync(join(REPO, 'vuelto'));
  { const g = guardadas().filter(x => x.tags.includes('base-pruebas') && guardadas().some(y => y.tags.includes('de-' + x.id))).pop(), f2 = join(REPO, g.id), b2 = readFileSync(f2); writeFileSync(f2, readFileSync(volcado('cortada2.dump', TABLAS, undefined, false)));
    r = va([...V, '--si']); ok(r.code === 1 && /está cortada/.test(r.out) && !L('psql').some(x => x.entrada.includes('replication')), 'CB37 una copia sin su final no se devuelve', r.out); writeFileSync(f2, b2); }
  r = va(['volver-base', '--de=real', '--si']); ok(r.code === 1 && /ninguna copia buena/.test(r.out), 'CB36 sin una copia buena de esa base: no vuelve a otra', r.out);

  // ---- La máquina de Fly (D-1017), con un `fly` inventado ----
  guion('fly', `const t = fs.readFileSync(0, 'utf8'), F = R + '/fly.json', d = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : { app: false, m: [] }, ver = a.slice(0, 2).join(' ');
const i = a.indexOf('--dockerfile'), c = i > 0 ? process.cwd() : '', trae = c ? cp(c) : undefined; function cp(x) { return fs.readdirSync(x, { recursive: true, withFileTypes: true }).filter(y => y.isFile()).map(y => require('path').relative(x, require('path').join(y.parentPath || y.path, y.name))).sort(); }
apunta({ entrada: t, trae }); if (E.SIN_SESION && ver === 'auth whoami') process.exit(1);
if (E.FLY_CAE === ver) { process.stderr.write('Error: no pude con ' + t); process.exit(1); }
if (ver === 'machine list') { if (!d.app) { process.stderr.write('Could not find App'); process.exit(1); } process.stdout.write(JSON.stringify(d.m)); }
if (ver === 'apps create') d.app = true;
if (ver === 'secrets import') d.s = [...new Set([...(d.s || []), ...t.trim().split('\\n').map(x => x.split('=')[0])])];
if (ver === 'secrets unset') d.s = d.s.filter(x => !a.includes(x));
if (ver === 'secrets list') process.stdout.write(JSON.stringify((d.s || []).map(name => ({ name, digest: 'x' }))));
if (ver === 'machine update') d.m[0].state = 'stopped';   // el de verdad la deja parada
if (ver === 'machine start') d.m[0].state = 'started';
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
  ok(r.code === 0 && flys('apps create').length === 1 && correm.args.slice(-4).join(' ') === '-- dia real --si' && ['--schedule daily', '--restart no', '--region fra', '--build-depot=false', '--skip-dns-registration'].every(x => correm.args.join(' ').includes(x)) && !correm.args.some(x => /^(-p|--port|--env|-e)$/.test(x)), 'CB53 poner real: su aplicación y una máquina diaria, sin puertos', r.out + JSON.stringify(correm));
  ok(Object.keys(sec).sort().join() === 'COPIA_ARCHIVOS_REAL_LLAVE,COPIA_BASE_REAL_CLAVE,COPIA_CAJA,COPIA_CONOCIDOS_B64,COPIA_LLAVE_B64,COPIA_NUBE_CLAVE,SUPABASE_REF' && sec.COPIA_CAJA === 'nadie@caja-pruebas.test' && Buffer.from(sec.COPIA_LLAVE_B64, 'base64').toString() === 'LLAVE-SECRETA-DE-PRUEBA' && flys('secrets import')[0].args.includes('--stage'), 'CB53 solo sus siete secretos, por la entrada: ni la clave del repositorio del Mac ni la de Supabase', Object.keys(sec).join());
  ok(JSON.stringify(correm.trae) === JSON.stringify([...LLEVA].sort()), 'CB54 a la imagen va solo lo de la lista, sacado de git', JSON.stringify(correm.trae));
  MV(['poner', 'real', '--si']); ok(r.code === 0 && !flys('machine run').length && flys('machine update').length === 1 && flys('machine update')[0].args.join(' ').includes('m1 -a copia-de-prueba') && !flys('apps create').length && flys('machine start').length === 1 && flys('machine start')[0].args.includes('m1'), 'CB55 otra vez: la pone al día y la lanza, no crea otra', r.out);
  MV(['volver', 'pruebas', '--si'], { SUPABASE_ENSAYO_REF: REF.SUPABASE_ENSAYO_REF }); const vu = flys('machine run')[0], sv = flys('secrets import')[0].entrada; ok(r.code === 0 && /SUPABASE_REF=r/.test(sv) && /SUPABASE_PRUEBAS_REF=p/.test(sv) && vu.args.includes('--rm') && !vu.args.includes('--schedule') && vu.args.slice(-4).join(' ') === '-- volver-base --de=pruebas --si', 'CB56 volver: una máquina de un solo uso', r.out + JSON.stringify(vu && vu.args));
  const s6 = 'COPIA_ARCHIVOS_REAL_LLAVE,COPIA_BASE_REAL_CLAVE,COPIA_CAJA,COPIA_CONOCIDOS_B64,COPIA_LLAVE_B64,COPIA_NUBE_CLAVE,SUPABASE_REF', quedan = () => JSON.parse(readFileSync(join(REPO, 'fly.json'), 'utf8')).s.sort().join();
  const antes6 = quedan(); MV(['poner', 'real', '--si']); ok(antes6.includes('SUPABASE_ENSAYO_CLAVE') && antes6.includes('COPIA_BASE_PRUEBAS_CLAVE') && r.code === 0 && quedan() === s6, 'CB56 después, poner quita de Fly la contraseña del proyecto devuelto y la de la otra base', antes6 + ' → ' + quedan());
  for (const k of ['SUPABASE_REF', 'SUPABASE_PRUEBAS_REF']) { MV(['volver', 'real', '--si'], { SUPABASE_ENSAYO_REF: REF[k] }); ok(r.code === 1 && /es el real o el de pruebas/.test(r.out) && !flys('secrets import').length && !flys('machine run').length, 'CB56 volver a ' + k + ': se niega antes de mandar nada', r.out); }
  MV(['ver']); ok(r.code === 0 && r.j.maquinas.length === 1 && r.j.maquinas[0].cada === 'daily' && r.j.maquinas[0].orden === 'dia real --si', 'CB57 ver: la de cada día', r.out);
  ok(!TODO.join('\n').includes('LLAVE-SECRETA') && !JSON.stringify(HISTORIA.map(x => x.args)).includes(Buffer.from('LLAVE-SECRETA-DE-PRUEBA').toString('base64')) && !readdirSync(TMP).length, 'CB58 la llave no sale en nada, y no queda nada en la carpeta temporal');
  // ---- El arranque de la máquina, con un `node` que solo apunta y sale con lo que se le pide ----
  {
    const MEM = join(DIR, 'mem'), BN = join(DIR, 'bn'), VISTO = join(DIR, 'visto'); mkdirSync(MEM); mkdirSync(BN);
    writeFileSync(join(BN, 'node'), `#!/bin/sh\necho "$@" >> '${VISTO}'\nenv | grep -c '^COPIA_\\(CAJA\\|LLAVE_B64\\)' >> '${VISTO}.env'\nn=$(wc -l < '${VISTO}')\nexit $(echo $SALE | cut -d, -f$n)\n`); chmodSync(join(BN, 'node'), 0o755);
    const arranca = (sale, args = ['base', 'real', '--si']) => { rmSync(VISTO, { force: true }); rmSync(VISTO + '.env', { force: true }); const q = spawnSync('sh', [join(RAIZ, 'fly-copia', 'entrar.sh'), ...args], { encoding: 'utf8', env: { PATH: BN + ':' + process.env.PATH, SALE: sale, COPIA_MEMORIA: MEM, COPIA_APP: '/app', COPIA_OTRA_VEZ: '0', COPIA_CAJA: 'nadie@caja-pruebas.test', COPIA_LLAVE_B64: Buffer.from('LLAVE-SECRETA-DE-PRUEBA').toString('base64'), COPIA_CONOCIDOS_B64: Buffer.from('caja').toString('base64') } }); TODO.push(q.stdout, q.stderr); return [q.status, readFileSync(VISTO, 'utf8').trim().split('\n').length].join(); };
    const v = [arranca('0'), arranca('1,0'), arranca('1,1,1,0'), arranca('3,0'), arranca('1,0', ['volver-base', '--si'])];
    ok(v.join(' ') === '0,1 0,2 1,3 3,1 1,1', 'CB60 el arranque: repite `base` hasta tres veces, no si solo faltó apuntarla, y sale con lo que dijo', v.join(' '));
    const cj = JSON.parse(readFileSync(join(MEM, 'copia', 'copia.json'), 'utf8')).nube, G = spawnSync('ssh', ['-G', '-F', join(MEM, 'copia', 'ssh'), 'caja'], { encoding: 'utf8' }).stdout;
    ok(!cj.programa.includes('caja-pruebas') && ['hostname caja-pruebas.test', 'user nadie', 'port 23', 'batchmode yes', 'identitiesonly yes', 'stricthostkeychecking true'].every(x => G.includes(x)) && readFileSync(VISTO + '.env', 'utf8').trim() === '0', 'CB61 la dirección va en la configuración de ssh, no en los argumentos, y la llave no queda en el entorno', cj.programa + G.slice(0, 300));
    // Lo de cada día: la base y, salga como salga, los archivos; acaba con el primer fallo
    const dia = s => { const x = arranca(s, ['dia', 'real', '--si']); return x + ':' + readFileSync(VISTO, 'utf8').trim().split('\n').map(y => y.replace(/^\S+ (\w+) real --si$/, '$1')).join('>'); };
    const d = [dia('0,0'), dia('1,1,1,0'), dia('0,1,0'), dia('0,1,1,1'), dia('3,0'), dia('0,3'), dia('3,1,1,1')];
    ok(d.join(' ') === '0,2:base>nube 1,4:base>base>base>nube 0,3:base>nube>nube 1,4:base>nube>nube>nube 3,2:base>nube 3,2:base>nube 3,4:base>nube>nube>nube', 'CB62 `dia`: la base y después los archivos, cada uno con sus intentos, aunque la base falle; y sale con el primer fallo', d.join(' '));
    writeFileSync(CFG, readFileSync(join(MEM, 'copia', 'copia.json'))); r = va(['base', 'pruebas', '--si']); const rs = L('restic').filter(x => x.args[0] !== 'version'); HISTORIA.push(...L());
    ok(r.code === 0 && rs.length >= 3 && rs.every(x => x.args.some(y => /^rclone\.program=ssh -F \S+ caja$/.test(y)) && x.repo === 'rclone:caja'), 'CB61 y con ese archivo, la copia sale, siempre por ese ssh', r.out + JSON.stringify(rs.map(x => x.args)));
  }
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
  ok(!dicho.includes('caja-pruebas.test') && !args.includes('caja-pruebas.test') && !Object.values(REF).some(k => args.includes(k)), 'CB41 ni la dirección de la caja');
}

// Con Postgres de verdad: los esquemas de este repo en el origen, una copia, su lectura, la vuelta al vacío y la comparación.
async function conPostgres() {
  const de = p => ({ ...process.env, PGHOST: '127.0.0.1', PGPORT: p, PGUSER: 'postgres', PGPASSWORD: process.env.PG_CLAVE, PGDATABASE: 'postgres', PGSSLMODE: 'disable', PGOPTIONS: '-c prueba.sembrar=1' });
  const O = de(process.env.PG_ORIGEN), D = de(process.env.PG_VACIO);
  const p = (env, t) => { const r = spawnSync('psql', ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { env, encoding: 'utf8', input: t, maxBuffer: 1e8 }); if (r.status !== 0) throw new Error(r.stderr.slice(0, 1500)); return r.stdout.trim(); };
  const archivo = x => readFileSync(join(RAIZ, x), 'utf8');
  for (const x of [O, D]) p(x, archivo('tests/copia-base/supabase-mini.sql'));
  // cada archivo, en una transacción, como los aplica la API de Supabase
  for (const x of ['esquema', 'mesa']) p(O, 'begin;\n' + archivo(`servidor/${x}.sql`) + '\ncommit;');
  p(O, `insert into auth.users (id, email, raw_app_meta_data, email_confirmed_at) select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid, 'persona' || i || '@prueba.test', jsonb_build_object('n', i, 't', E'tab\\t, salto\\n, barra \\\\ y ñandú 🌊'), now() from generate_series(1, 40) i;
insert into auth.identities (user_id, provider, identity_data) select id, 'email', jsonb_build_object('email', email) from auth.users;
insert into auth.mfa_factors (id, user_id, factor_type, status, secret) select gen_random_uuid(), id, 'totp', 'verified', 'inventado' from auth.users limit 1;
insert into public.duenos select id from auth.users limit 1;
insert into auth.sessions (id, user_id, created_at, user_agent) select gen_random_uuid(), id, now(), 'prueba' from auth.users;
insert into public.clientes (id, nombre) select 'cliente-' || i, 'Cliente ' || i from generate_series(1, 5) i;
insert into mesa.registros (almacen, clave, valor, version, orden, app, dispositivo) select 'tareas', 'tk' || i, jsonb_build_object('t', repeat(E'línea \\\\. con\\ttab\\n', i % 50), 'n', i), 1, i, '5.53', 'aparato-de-prueba' from generate_series(1, 3000) i;
insert into mesa.historial (almacen, clave, valor, version, orden, app, dispositivo, hora) select almacen, clave, valor, version, orden, app, dispositivo, hora from mesa.registros limit 500;
insert into vault.secrets (name, secret) values ('llave', 'esto-no-sale-de-aqui');
create role copia_nube with login bypassrls connection limit 5 password '${scram(K.pruebas)}'; alter role copia_nube set default_transaction_read_only = on; grant pg_read_all_data to copia_nube; grant execute on function mesa.copia_apuntar(text, timestamptz, jsonb), mesa.copia_espejo(jsonb) to copia_nube;`);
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
  const mira = `select json_build_object('u', (select count(*) from auth.users), 's', (select count(*) from auth.sessions), 'r', (select count(*) from mesa.registros), 'f', (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('mesa', 'public')), 'p', (select count(*) from pg_policies where schemaname in ('public', 'storage', 'mesa')), 't', (select count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid where not t.tgisinternal and c.relnamespace in ('auth'::regnamespace, 'mesa'::regnamespace, 'public'::regnamespace)), 'a', has_function_privilege('anon', 'mesa.copia_apuntar(text, timestamptz, jsonb)', 'execute'), 'b', (select count(*) from storage.buckets), 'permisos', (select json_agg(t order by t) from (select c.relname || ' ' || a.grantee::regrole || ' ' || a.privilege_type as t from pg_class c cross join lateral aclexplode(coalesce(c.relacl, acldefault(case c.relkind when 'S' then 's'::"char" else 'r'::"char" end, c.relowner))) a where c.relkind in ('r', 'v', 'S', 'p', 'm') and c.relnamespace in ('mesa'::regnamespace, 'public'::regnamespace) union all select p.oid::regprocedure || ' ' || a.grantee::regrole || ' ' || a.privilege_type from pg_proc p cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a where p.pronamespace in ('mesa'::regnamespace, 'public'::regnamespace)) q), 'web', (select count(*) from pg_class c where c.relnamespace = 'mesa'::regnamespace and c.relkind = 'r' and has_table_privilege('anon', c.oid, 'select')), 'h', (select max(id) from mesa.historial))`;
  const x = JSON.parse(p(O, mira)), y = JSON.parse(p(D, mira)), px = x.permisos, py = y.permisos; x.permisos = px.length; y.permisos = py.length;
  const solo = [px.filter(z => !py.includes(z)), py.filter(z => !px.includes(z))];
  ok(y.s === 0 && x.s === 40 && JSON.stringify({ ...x, s: 0 }) === JSON.stringify(y) && x.permisos > 100 && !solo[0].length && !solo[1].length && y.a === false && y.web === 0 && y.p > 10 && y.t >= 2, 'CP6 contado aparte en las dos bases: lo mismo, también quién puede qué, y sin sesiones abiertas', JSON.stringify([x, y, solo.map(z => z.slice(0, 30))]));
  ok(+p(D, `insert into mesa.historial (almacen, clave, valor, version, orden, app, dispositivo, hora) select almacen, clave, valor, version, orden, app, dispositivo, hora from mesa.registros limit 1 returning id`) > y.h, 'CP6 y la base devuelta sigue contando donde iba');
  r = lanza(['volver-base', '--de=pruebas', '--si'], env); ok(r.code === 1 && /no está vacío/.test(r.out), 'CP7 una segunda vuelta encima: se niega', r.out);
  // El mismo volcado, después de que alguien cambie una fila: la comparación tiene que verlo (si no, CP5 no diría nada)
  p(D, `update mesa.registros set valor = '{"n": 0}' where clave = 'tk7'; delete from auth.mfa_factors;`);
  const lee = async e => { const q = new Lector(), v = await cadena([VOLCAR, ['pg_restore', '--no-owner', '-f', '-']], { env: e, ultimo: d => q.trozo(d) }); return v.every(z => z.code === 0) ? q.fin() : null; };
  const [a, b] = [await lee({ ...O, PGOPTIONS: '' }), await lee({ ...D, PGOPTIONS: '' })], c = comparar(a, b, ['1; 0 1 TABLE DATA mesa registros postgres', '2; 0 1 TABLE DATA auth mfa_factors postgres', '3; 0 1 TABLE DATA auth users postgres', '4; 0 1 TABLE mesa registros postgres']);
  ok(!c.igual && c.diferencias.length === 2 && c.comparado.tablas === 3, 'CP8 una fila cambiada y otra borrada a propósito: las ve', JSON.stringify(c));
  // Los archivos de la nube (tools/copia-nube.mjs; lo demás, en tests/copia-nube.mjs), con el usuario de la copia y un almacén de mentira en este aparato
  const H = b => createHash('sha256').update(b).digest('hex'), fotos = [1, 2, 3].map(() => randomBytes(5000)), F = new Map([...fotos.map(b => [`originales/${H(b)}.jpg`, b]), [`facturas/c/F-1.pdf`, randomBytes(900)]]); let pedidos = 0;
  const srv = createServer(async (q, x) => {
    const t = []; for await (const y of q) t.push(y);
    const aqui = `http://127.0.0.1:${srv.address().port}`; if (q.method === 'GET') { pedidos++; const b = F.get(q.url.split('?')[0].replace('/storage/v1/object/sign/', '')); x.writeHead(b ? 200 : 404); return x.end(b); }
    x.writeHead(q.headers['x-copia-llave'] === K.archivos ? 200 : 401); x.end(JSON.stringify({ ok: true, urls: JSON.parse(Buffer.concat(t)).archivos.map(y => `${aqui}/storage/v1/object/sign/${y.almacen}/${y.ruta}?token=x`) }));
  });
  await new Promise(f => srv.listen(0, '127.0.0.1', f));
  const nube = () => new Promise(f => { const h = spawn(process.execPath, [SUELTO, 'nube', 'pruebas', '--si'], { env: { ...process.env, COPIA_CERTIFICADO: '', HOME: DIR, COPIA_ARCHIVO: CFG, ...claves, ...env, COPIA_ALMACEN_LOCAL: `http://127.0.0.1:${srv.address().port}`, COPIA_ESPERA_MS: '5' } }); let o = ''; for (const z of [h.stdout, h.stderr]) z.on('data', d => { o += d; }); h.on('close', code => { TODO.push(o); f({ code, out: o }); }); });
  p(O, [...F].map(([k, b]) => `insert into storage.objects (bucket_id, name, metadata) values ('${k.split('/')[0]}', '${k.slice(k.indexOf('/') + 1)}', '{"size": ${b.length}}');`).join('\n') + ` insert into storage.objects (bucket_id, name, metadata) values ('fotos', 'web.jpg', '{"size": 9}');`);
  r = await nube(); const esp = () => p(O, `select string_agg(almacen || '/' || ruta || ' ' || sha256, ',' order by almacen, ruta) from mesa.espejo`), debe = [...F].map(([k, b]) => `${k} ${H(b)}`).sort().join();
  ok(r.code === 0 && esp() === debe && p(O, `select datos ->> 'archivos' from mesa.copias where origen = 'nube'`) === '4', 'CP10 los archivos de la nube: con el usuario que solo lee, listados, copiados, releídos y apuntados en la base de verdad', r.out + esp());
  pedidos = 0; r = await nube(); ok(r.code === 0 && !pedidos, 'CP10 otra vez: no baja ninguno', r.out);
  p(O, `update storage.objects set updated_at = clock_timestamp() where bucket_id = 'facturas'`); r = await nube(); ok(r.code === 0 && pedidos === 1, 'CP10 uno que cambió: solo ese', r.out); srv.close();
  const sin = spawnSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-c', `begin read write; insert into mesa.espejo (almacen, ruta, tam, sha256, copiado) values ('mesa', 'x', 1, '${'0'.repeat(64)}', now()); commit;`], { env: { ...O, PGUSER: 'copia_nube', PGPASSWORD: K.pruebas, PGOPTIONS: '' }, encoding: 'utf8' });
  ok(sin.status !== 0 && /permission denied for (table|schema)/.test(sin.stderr), 'CP10 y ese usuario no puede escribir en el espejo por su cuenta', sin.stderr);
  ok(!Object.values(K).some(k => TODO.join('\n').includes(k)) && !TODO.join('\n').includes(process.env.PG_CLAVE), 'CP9 ninguna contraseña en lo impreso');
}
