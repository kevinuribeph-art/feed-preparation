// Prueba de tools/bateria.mjs (D-897), sin red: el reparto con la batería de verdad (todas, una vez, en su orden y cortadas solo
// entre familias), lo que se repite, cómo se junta, el servidor (solo su carpeta) y las órdenes mal dadas. Y con Chrome, la orden
// entera contra una batería inventada en una carpeta temporal: en verde, un fallo de verdad, una que cae con carga y pasa al
// repetirla, una prueba que falta, una ventana colgada y una lista que no es la del archivo. Sin Chrome, esa parte se salta y
// se dice. Y qué Chrome usa (D-898): el pedido, el de pruebas más nuevo de la caché o Google Chrome; el que está en una carpeta
// protegida de macOS no arranca, y `--cual` lo dice sin pasar nada. Y que las pruebas estén en varios archivos (D-902): el índice
// frente a la carpeta, un archivo que falta o que no llega al final, una prueba repetida, fuera de local y una copia de una pieza.
// Node 22+: node tests/bateria.mjs
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { atrasado, chromeDePruebas, cualChrome, enCarpetaProtegida, familia, fuenteDe, indiceDe, juntar, listaDe, opciones, paraRepetir, repartir, saltaEnElDock, servidor, tramos, versionDePruebas } from '../tools/bateria.mjs';

const BATERIA = fileURLToPath(new URL('../tools/bateria.mjs', import.meta.url));
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const GOOGLE = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CHROME = cualChrome(process.env.CHROME || null);   // el que usará la orden: el de pruebas si está (D-898)
const DIR = realpathSync(mkdtempSync(join(tmpdir(), 'bateria-prueba-')));
let n = 0, fallos = 0;
const ok = (c, txt, extra) => { n++; if (c) console.log('  ok   ' + txt); else { fallos++; console.log('  FALLO ' + txt + (extra !== undefined ? ' · ' + String(extra).slice(0, 500) : '')); } };
const igual = (a, b, txt) => ok(JSON.stringify(a) === JSON.stringify(b), txt, JSON.stringify(a) + ' en vez de ' + JSON.stringify(b));
const lanza = (fn) => { try { fn(); return ''; } catch (e) { return String(e.message || e); } };

// La orden entera: su salida, su código y su resultado entero. Con su TMPDIR aparte, para ver que no deja nada.
function orden(args, { tmp = null, env = {} } = {}) {
  const salida = join(DIR, `res-${n}-${Math.random().toString(36).slice(2, 8)}.json`);
  const r = spawnSync(process.execPath, [BATERIA, ...args, '--salida', salida], { encoding: 'utf8', env: { ...process.env, ...(tmp ? { TMPDIR: tmp } : {}), ...env }, timeout: 180000 });
  let res = null;
  try { res = JSON.parse(readFileSync(salida, 'utf8')); } catch (e) { /* no llegó a escribirlo */ }
  return { code: r.status, out: (r.stdout || '') + (r.stderr || ''), res };
}

// Una batería inventada: cuatro familias de cinco pruebas y un guion que dice cuál cae y cuándo.
const FAMILIAS = ['A', 'B', 'C', 'D'], IDS = FAMILIAS.flatMap(f => [1, 2, 3, 4, 5].map(i => f + i));
// `partida`: repartida en archivos, con el cargador de verdad y un índice inventado (D-902); `rompe(tests)`, para estropearla.
const TROZOS = ['01-herramientas.js', '02-a.js', '03-b-c.js', '04-d.js', '99-pasar.js'];
function falsa(guion = {}, { fuera = false, partida = false, rompe = null } = {}) {
  const dir = realpathSync(mkdtempSync(join(DIR, 'falsa-')));
  for (const d of ['mesa', 'portal', 'tests']) mkdirSync(join(dir, d));
  writeFileSync(join(dir, 'mesa', 'index.html'), '<!doctype html><title>mesa inventada</title>');
  writeFileSync(join(dir, 'portal', 'supa.js'), '// nada\n');
  writeFileSync(join(dir, 'tests', 'guion.json'), JSON.stringify(guion));
  writeFileSync(join(dir, 'tests', 'regresion.html'), '<!doctype html><meta charset="utf-8"><p id="resumen">Cargando…</p><script src="regresion.js"></script>');
  writeFileSync(join(dir, 'tests', 'regresion.js'), `(() => {
  const T = [];
  const prueba = (id) => T.push({ id });
${IDS.map(i => `  prueba('${i}', 'inventada', async () => {});`).join('\n')}
${fuera ? "  T.push({ id: 'Z9' });   // una que no se apunta con prueba('…'): la orden no la conoce\n" : ''}  window.PRUEBAS = T.map(t => t.id);
  const q = new URLSearchParams(location.search);
  if (!q.has('auto')) return;
  (async () => {
    const g = await (await fetch('guion.json')).json();
    const solo = (q.get('solo') || '').split(',').filter(Boolean);
    const lista = solo.length ? T.filter(t => solo.includes(t.id)) : T;
    document.getElementById('resumen').textContent = 'Pasando ' + lista[0].id + '…';
    if (g.cuelga) return;
    const res = { ok: false, version: 'inventada 1', pasan: 0, fallan: 0, pruebas: [] };
    if (g.error) res.error = g.error;
    else lista.forEach((t, k) => {
      if ((g.omite || []).includes(t.id)) return;
      const i = +t.id.slice(1), antes = k ? lista[k - 1].id : '';
      let error = null;
      if ((g.siempre || []).includes(t.id)) error = 'rota a propósito';
      else if ((g.conCarga || []).includes(t.id) && lista.length > 4) error = 'cae con carga';
      else if (g.enOrden && i > 1 && antes !== t.id[0] + (i - 1)) error = 'le falta delante ' + t.id[0] + (i - 1) + ' (iba ' + (antes || 'la primera') + ')';
      res.pruebas.push({ id: t.id, ok: !error, ms: 3 + k, error });
      res[error ? 'fallan' : 'pasan']++;
    });
    if (g.limpieza) res.limpieza = g.limpieza;
    res.ok = !res.error && !res.limpieza && !res.fallan;
    window.RESULTADO = res;
  })();
})();
`);
  if (partida) partir(join(dir, 'tests'));
  if (rompe) rompe(join(dir, 'tests'));
  return dir;
}
// De la batería inventada de una pieza a la partida: mismo corredor, mismas pruebas, y el cargador que se publica.
function partir(tests) {
  const una = readFileSync(join(tests, 'regresion.js'), 'utf8').split('\n').slice(1, -2), i = una.findIndex(l => /^  prueba\(/.test(l)), pr = una.filter(l => /^  prueba\(/.test(l));
  const de = (...f) => pr.filter(l => f.includes(/'([A-Z])/.exec(l)[1])), dir = join(tests, 'regresion'), fin = 'BATERIA.llega();';
  mkdirSync(dir);
  const pon = (n, L) => writeFileSync(join(dir, TROZOS[n]), ["'use strict';", ...L, ''].join('\n'));
  pon(0, [una[0], "  const prueba = (id) => { if (T.some(t => t.id === id)) BATERIA.repetida(id); T.push({ id }); };", fin]);
  pon(1, [...de('A'), fin]); pon(2, [...de('B', 'C'), fin]); pon(3, [...de('D'), fin]);
  pon(4, [fin, '  (() => {', ...una.slice(i + pr.length), '  })();']);
  const real = readFileSync(join(RAIZ, 'tests', 'regresion.js'), 'utf8').split('\n'), a = real.findIndex(l => l.trim() === 'const INDICE = ['), b = real.findIndex((l, k) => k > a && l.trim() === '];');
  writeFileSync(join(tests, 'regresion.js'), [...real.slice(0, a + 1), ...TROZOS.map(t => `    '${t}',   // inventado`), ...real.slice(b)].join('\n'));
  writeFileSync(join(tests, 'regresion.html'), '<!doctype html><meta charset="utf-8"><main><button id="go"></button><p id="resumen">Cargando…</p></main><script src="regresion.js"></script>');
}
const cambia = (tests, archivo, fn) => writeFileSync(join(tests, archivo), fn(readFileSync(join(tests, archivo), 'utf8')));

const pide = (puerto, ruta, method = 'GET', headers = {}) => new Promise((ok_, no) => {
  const r = http.request({ host: '127.0.0.1', port: puerto, path: ruta, method, headers }, res => {
    const t = []; res.on('data', d => t.push(d)); res.on('end', () => ok_({ code: res.statusCode, h: res.headers, txt: Buffer.concat(t).toString('utf8') }));
  });
  r.on('error', no); r.end();
});

try {
  // ---- JT16: la lista y los tramos ----
  igual(listaDe("  prueba('M1', 'a', async () => {\n  });\n// prueba('M9', 'comentada'\n  prueba('M2', 'b', f);\n\tprueba('E1', 'c', f);\n  x.prueba('NO1')\n"), ['M1', 'M2', 'E1'],
    'JT16 la lista: las que se apuntan al principio de su línea, en su orden (ni la comentada ni la de otro objeto)');
  ok(/repetidas.*M1/.test(lanza(() => listaDe("prueba('M1', 1)\nprueba('M1', 2)\n"))), 'JT16 dos pruebas con el mismo nombre: se dice y no sigue');
  igual(tramos(['M1', 'M2', 'E1', 'M3', 'JW1', 'JW2']), [['M1', 'M2'], ['E1'], ['M3'], ['JW1', 'JW2']], 'JT16 los tramos: las seguidas de una misma familia');
  igual(['M1', 'JW12', 'x'].map(familia), ['M', 'JW', 'x'], 'JT16 la familia: las letras del principio');
  const fuente = fuenteDe(join(RAIZ, 'tests')), LISTA = listaDe(fuente);
  ok(LISTA.length > 1600 && new Set(LISTA).size === LISTA.length, 'JT16 la batería de verdad: ' + LISTA.length + ' pruebas, ninguna repetida');
  const iP = fuente.indexOf('window.PRUEBAS = T.map(t => t.id);'), iA = fuente.lastIndexOf(".has('auto')) pasar();");
  ok(iP > 0 && iA > iP, 'JT16 la batería dice sus pruebas (window.PRUEBAS) antes de lanzarse sola');
  ok(LISTA.every(i => /^[A-Za-z]+[0-9]/.test(i)), 'JT16 cada prueba se llama familia y número', LISTA.filter(i => !/^[A-Za-z]+[0-9]/.test(i)).slice(0, 5));

  // ---- JT29: una espera de la batería no se rinde antes de 6 s (D-899) ----
  {
    const a = fuente.indexOf('  const HASTA_MIN = '), b = fuente.indexOf('\n  function ok(', a);
    ok(a > 0 && b > a, 'JT29 la batería lleva su espera (`hasta`) con su mínimo');
    let reloj = 0; const real = Date.now;   // la espera de verdad, con un reloj inventado: 50 ms por vuelta, sin esperar nada
    const H = a > 0 && b > a ? new Function('espera', fuente.slice(a, b) + '\n  return { hasta, HASTA_MIN };')(ms => { reloj += ms; return Promise.resolve(); }) : null;
    const cuando = async (llega, ...args) => { reloj = 0; Date.now = () => reloj; try { await H.hasta(() => reloj >= llega, ...args); return ['llega', reloj]; } catch (e) { return ['cae', reloj, e.message]; } finally { Date.now = real; } };
    if (H) {
      igual(H.HASTA_MIN, 6000, 'JT29 el mínimo: 6 s');
      igual(await cuando(0, 1000, 'x'), ['llega', 0], 'JT29 lo que ya está: sale en el momento');
      igual(await cuando(4000, 1000, 'x'), ['llega', 4000], 'JT29 lo que llega a los 4 s con una espera de 1 s: pasa, y sale en cuanto llega');
      const c = await cuando(Infinity, 1000, 'la lista');
      ok(c[0] === 'cae' && c[1] > 6000 && c[1] <= 6100 && c[2] === 'no se cumplió la lista en 6000 ms', 'JT29 lo que no llega nunca: cae pasados los 6 s, y lo dice', JSON.stringify(c));
      const l = await cuando(Infinity, 15000, 'x');
      ok(l[0] === 'cae' && l[1] > 15000 && l[1] <= 15100, 'JT29 una espera más larga que el mínimo se respeta', JSON.stringify(l));
      const j = await cuando(Infinity, 400, 'x', true);
      ok(j[0] === 'cae' && j[1] > 400 && j[1] <= 500 && / en 400 ms$/.test(j[2]), 'JT29 `justo`: el plazo es lo que se prueba, y se respeta', JSON.stringify(j));
    }
  }

  // ---- JT17: el reparto ----
  const MS = JSON.parse(readFileSync(join(RAIZ, 'tests', 'bateria-tiempos.json'), 'utf8'));
  const conTiempo = LISTA.filter(i => MS[i] > 0).length;
  ok(conTiempo >= LISTA.length * 0.8, 'JT17 tests/bateria-tiempos.json conoce al menos 8 de cada 10 pruebas (si no: node tools/bateria.mjs --tiempos)', conTiempo + ' de ' + LISTA.length);
  const total = LISTA.reduce((s, i) => s + (MS[i] || 0), 0);
  let enteras = true, cortes = true, parejas = true, cuantas = true, peor = '';
  for (let v = 1; v <= 8; v++) {
    const p = repartir(LISTA, MS, v);
    if (p.length !== v) { cuantas = false; peor = v + ' ventanas: ' + p.length + ' partes'; }
    if (p.flat().join() !== LISTA.join()) { enteras = false; peor = v + ' ventanas'; }
    for (let k = 1; k < p.length; k++) if (familia(p[k - 1][p[k - 1].length - 1]) === familia(p[k][0])) { cortes = false; peor = v + ' ventanas: corta ' + p[k][0]; }
    const mayor = Math.max(...p.map(x => x.reduce((s, i) => s + (MS[i] || 0), 0)));
    if (mayor > 1.25 * total / v) { parejas = false; peor = v + ' ventanas: la mayor, ' + Math.round(mayor / 1000) + ' s de ' + Math.round(total / 1000); }
  }
  ok(cuantas, 'JT17 de 1 a 8 ventanas: tantas partes como ventanas', peor);
  ok(enteras, 'JT17 de 1 a 8 ventanas: están todas, una vez y en el orden de siempre', peor);
  ok(cortes, 'JT17 de 1 a 8 ventanas: ningún corte parte una familia', peor);
  ok(parejas, 'JT17 de 1 a 8 ventanas: ninguna parte pasa de un cuarto más que la media', peor);
  const sin = repartir(LISTA, {}, 4);
  ok(sin.length === 4 && sin.flat().join() === LISTA.join(), 'JT17 sin tiempos apuntados reparte igual: cuatro partes y están todas');
  igual(repartir(['A1', 'A2', 'A3'], {}, 4), [['A1', 'A2', 'A3']], 'JT17 una sola familia no se parte, se pidan las ventanas que se pidan');
  igual(repartir(['A1', 'B1', 'C1'], {}, 8), [['A1'], ['B1'], ['C1']], 'JT17 más ventanas que familias: una por familia');
  igual(repartir(['A1', 'A2', 'B1', 'C1', 'C2', 'D1'], { A1: 10, A2: 10, B1: 100, C1: 10, C2: 10, D1: 100 }, 2), [['A1', 'A2', 'B1'], ['C1', 'C2', 'D1']],
    'JT17 el corte va donde las dos partes tardan parecido, no donde llevan las mismas pruebas');
  igual(repartir(['A1', 'A2', 'B1', 'B2'], { A1: 500 }, 2), [['A1', 'A2'], ['B1', 'B2']], 'JT17 una prueba sin tiempo cuenta como las de su familia');

  // ---- JT18: lo que se repite ----
  igual(paraRepetir(['A1', 'A2', 'A3', 'B1', 'B2', 'C1', 'A4'], ['A2', 'B2']), ['A1', 'A2', 'B1', 'B2'], 'JT18 de cada familia con una caída, desde su principio hasta la que cayó');
  igual(paraRepetir(['A1', 'A2', 'A3', 'B1', 'A4', 'A5'], ['A5']), ['A4', 'A5'], 'JT18 una familia en dos tramos: solo el tramo de la caída');
  igual(paraRepetir(['A1', 'A2', 'A3', 'A4'], ['A1', 'A3']), ['A1', 'A2', 'A3'], 'JT18 dos caídas en un tramo: hasta la última, una sola vez');
  igual(paraRepetir(['A1', 'B1'], []), [], 'JT18 sin caídas no se repite nada');

  // ---- JT19: juntar ----
  const p = (id, bien = true) => ({ id, ok: bien, ms: 5, error: bien ? null : 'mal' });
  const v = (ids, malas = [], mas = {}) => ({ ids, res: { ok: !malas.length, version: 'x', pruebas: ids.map(i => p(i, !malas.includes(i))), ...mas } });
  let j = juntar(['A1', 'A2', 'B1'], [v(['A1', 'A2']), v(['B1'])]);
  igual([j.ok, j.incompleta, j.pasan, j.fallan, j.de, j.errores], [true, false, 3, 0, 3, []], 'JT19 dos ventanas en verde');
  igual(j.pruebas.map(t => [t.id, t.ventana]), [['A1', 1], ['A2', 1], ['B1', 2]], 'JT19 cada prueba, en su orden y con su ventana');
  j = juntar(['A1', 'A2', 'B1'], [v(['A1', 'A2'], ['A2']), v(['B1'])]);
  igual([j.ok, j.incompleta, j.fallan, j.fallos.map(t => t.id)], [false, false, 1, ['A2']], 'JT19 una caída sin repetir es un fallo');
  j = juntar(['A1', 'A2', 'B1'], [v(['A1', 'A2'], ['A2']), v(['B1'])], v(['A1', 'A2']));
  igual([j.ok, j.fallan, j.pasan, j.repetidas.map(t => t.id), j.pruebas[1].ok, j.pruebas[1].repetida.ok], [true, 0, 3, ['A2'], false, true],
    'JT19 cae y pasa al repetirla: verde, y queda dicho que cayó');
  j = juntar(['A1', 'A2', 'B1'], [v(['A1', 'A2'], ['A2']), v(['B1'])], v(['A1', 'A2'], ['A2']));
  igual([j.ok, j.fallan, j.fallos.map(t => t.id), j.repetidas], [false, 1, ['A2'], []], 'JT19 cae y vuelve a caer: fallo');
  j = juntar(['A1', 'A2', 'B1'], [v(['A1', 'A2'], ['A2']), v(['B1'])], v(['A1', 'A2'], ['A1']));
  igual([j.ok, j.raras], [true, ['A1']], 'JT19 una que había pasado y cae en la repetición: se dice, sin contarla como fallo');
  j = juntar(['A1', 'A2', 'B1'], [v(['A1', 'A2']), { ids: ['B1'], res: v([]).res }]);
  ok(!j.ok && j.incompleta && j.errores.some(e => /faltan 1 pruebas: B1/.test(e)) && j.errores.some(e => /ventana 2: dio 0 pruebas y le tocaban 1/.test(e)), 'JT19 una prueba que falta: no es verde y se dice cuál', j.errores);
  j = juntar(['A1', 'B1'], [v(['A1']), v(['A1'])]);
  ok(!j.ok && j.incompleta && j.errores.some(e => /dos veces: A1/.test(e)) && j.errores.some(e => /faltan 1 pruebas: B1/.test(e)), 'JT19 una prueba pasada dos veces y otra ninguna: no es verde', j.errores);
  j = juntar(['A1'], [v(['A1', 'B1'])]);
  ok(!j.ok && j.incompleta && j.errores.some(e => /sin tocar: B1/.test(e)), 'JT19 una prueba que nadie pidió: no es verde', j.errores);
  j = juntar(['A1', 'B1'], [v(['A1']), { ids: ['B1'], res: null, error: 'Chrome se cerró' }]);
  ok(!j.ok && j.incompleta && j.errores.some(e => /ventana 2: Chrome se cerró/.test(e)), 'JT19 una ventana sin resultado: no es verde', j.errores);
  j = juntar(['A1'], [v(['A1'], [], { limpieza: 'quedó un cliente' })]);
  igual([j.ok, j.incompleta, j.fallan], [false, false, 0], 'JT19 la limpieza falla: no es verde, aunque pasen todas');
  j = juntar(['A1'], [{ ids: ['A1'], res: { ok: false, pruebas: [], error: 'hay datos' } }]);
  ok(!j.ok && j.incompleta && j.errores.some(e => /no se pudo pasar: hay datos/.test(e)), 'JT19 la batería no arranca: no es verde', j.errores);
  j = juntar(['A1', 'A2'], [v(['A1', 'A2'], ['A2'])], { ids: ['A1', 'A2'], res: null, error: 'sin terminar' });
  ok(!j.ok && j.fallan === 1 && j.errores.some(e => /la repetición: sin terminar/.test(e)), 'JT19 la repetición no acaba: la caída sigue siendo un fallo', j.errores);
  igual(juntar([], []).ok, false, 'JT19 ninguna prueba no es verde');

  // ---- JT20: el servidor ----
  const web = join(DIR, 'web'), secreto = join(DIR, 'secreto.txt');
  mkdirSync(join(web, 'mesa', 'kits'), { recursive: true });
  writeFileSync(secreto, 'CLAVE=no-se-sirve');
  writeFileSync(join(web, 'mesa', 'index.html'), '<p>mesa</p>');
  writeFileSync(join(web, 'mesa', 'mesa.js'), 'var a = 1;');
  writeFileSync(join(web, 'mesa', 'kits', 'k.json'), '{}');
  writeFileSync(join(web, 'mesa', 'raro.xyz'), 'x');
  symlinkSync(secreto, join(web, 'mesa', 'enlace.txt'));
  const sv = await servidor(web);
  try {
    let r = await pide(sv.puerto, '/mesa/mesa.js?v=5.40');
    igual([r.code, r.txt, r.h['content-type'], r.h['content-length']], [200, 'var a = 1;', 'text/javascript; charset=utf-8', '10'], 'JT20 un archivo, con su ?v=, su tipo y su tamaño');
    r = await pide(sv.puerto, '/mesa/');
    igual([r.code, r.txt, r.h['content-type']], [200, '<p>mesa</p>', 'text/html; charset=utf-8'], 'JT20 una carpeta sirve su index.html');
    r = await pide(sv.puerto, '/mesa?x=1');
    igual([r.code, r.h.location], [301, '/mesa/?x=1'], 'JT20 una carpeta sin barra lleva a la de la barra');
    igual([(await pide(sv.puerto, '/mesa/kits/k.json')).h['content-type'], (await pide(sv.puerto, '/mesa/raro.xyz')).h['content-type']], ['application/json', 'application/octet-stream'], 'JT20 los tipos: un .json y uno que no conoce');
    igual([(await pide(sv.puerto, '/mesa/no.js')).code, (await pide(sv.puerto, '/mesa/kits/')).code], [404, 404], 'JT20 lo que no está y una carpeta sin index.html: 404');
    const fuera = [];
    for (const ruta of ['/../secreto.txt', '/mesa/../../secreto.txt', '/%2e%2e/secreto.txt', '/mesa/%2e%2e/%2e%2e/secreto.txt', '/..%2fsecreto.txt', '/mesa/enlace.txt']) {
      r = await pide(sv.puerto, ruta); if (r.code === 200 || /CLAVE/.test(r.txt)) fuera.push(ruta + ' → ' + r.code);
    }
    igual(fuera, [], 'JT20 nada de fuera de su carpeta: ni subiendo por «..» ni por un enlace');
    r = await pide(sv.puerto, '/mesa/mesa.js', 'HEAD');
    igual([r.code, r.txt, r.h['content-length']], [200, '', '10'], 'JT20 HEAD: las cabeceras sin el archivo');
    igual((await pide(sv.puerto, '/mesa/mesa.js', 'POST')).code, 405, 'JT20 solo se lee: un POST no entra');
    r = await pide(sv.puerto, '/mesa/mesa.js', 'GET', { 'If-Modified-Since': (await pide(sv.puerto, '/mesa/mesa.js')).h['last-modified'] });
    igual([r.code, r.txt], [304, ''], 'JT20 lo que ya se tiene no se manda otra vez');
    const dir = await new Promise(res => { const s = http.get({ host: '127.0.0.1', port: sv.puerto, path: '/mesa/' }, x => { res(x.socket.localAddress); x.resume(); }); s.on('error', () => res('?')); });
    igual(dir, '127.0.0.1', 'JT20 solo escucha en 127.0.0.1');
  } finally { await sv.cerrar(); }

  // ---- JT21: las opciones y las órdenes mal dadas ----
  let o = opciones(['--ventanas', '3', '--solo=M3, E2', '--sin-repetir', '--tope=5', '--salida', '/tmp/x.json']);
  igual([o.ventanas, o.solo, o.repetir, o.tope, o.salida, o.tiempos], [3, ['M3', 'E2'], false, 5, '/tmp/x.json', false], 'JT21 las opciones, con espacio o con =');
  o = opciones([]);
  igual([o.ventanas, o.solo, o.repetir, o.tope, realpathSync(o.raiz)], [null, [], true, 60, realpathSync(RAIZ)], 'JT21 sin opciones: el repo de la orden, repitiendo lo que cae');
  igual(['--ventanas=0', '--ventanas=9', '--ventanas=dos', '--solo', '--tope=0', '--otra', 'suelto'].map(a => !!lanza(() => opciones([a]))), [true, true, true, true, true, true, true], 'JT21 una opción rara o sin su valor no entra');
  ok(/entera/.test(lanza(() => opciones(['--tiempos', '--solo=M1']))), 'JT21 --tiempos no va con --solo');
  let r = orden(['--solo=M1,NOESTA1']);
  ok(r.code === 2 && /no existen las pruebas NOESTA1/.test(r.out) && !r.res, 'JT21 una prueba que no existe: lo dice y sale con 2, sin pasar nada', r.out);
  r = orden(['--raiz', join(DIR, 'no-hay')]);
  ok(r.code === 2 && /no encuentro mesa\//.test(r.out), 'JT21 una carpeta que no es el repo: sale con 2', r.out);
  r = orden(['--chrome', join(DIR, 'no-hay-chrome')]);
  ok(r.code === 2 && /no encuentro Chrome/.test(r.out), 'JT21 sin Chrome: lo dice y sale con 2', r.out);
  r = orden(['--ventanas']);
  ok(r.code === 2 && /pide un valor/.test(r.out), 'JT21 una opción sin su valor: sale con 2', r.out);

  // ---- JT26: qué Chrome (D-898): el pedido; si no, el de pruebas más nuevo de la caché; si no, Google Chrome ----
  const cache = join(DIR, 'cache'), pon = (ver, exe = 'chrome-headless-shell') => {
    const d = join(cache, 'chrome-headless-shell', 'mac_arm-' + ver, 'chrome-headless-shell-mac-arm64');
    mkdirSync(d, { recursive: true });
    if (exe) writeFileSync(join(d, exe), '');
    return join(d, exe || '');
  };
  igual(chromeDePruebas(join(DIR, 'no-hay-cache')), null, 'JT26 sin caché no hay Chrome de pruebas');
  mkdirSync(join(cache, 'chrome-headless-shell'), { recursive: true });
  igual(chromeDePruebas(cache), null, 'JT26 con la caché vacía, tampoco');
  pon('158.0.99.1');
  const v9 = pon('159.0.9.100');
  igual(chromeDePruebas(cache), v9, 'JT26 de dos versiones, la más nueva');
  const v10 = pon('159.0.10.3');
  igual(chromeDePruebas(cache), v10, 'JT26 la más nueva por número, no por letra: 159.0.10 va después de 159.0.9');
  pon('160.0.1.1', null);                                 // a medias: la carpeta, sin el programa
  mkdirSync(join(cache, 'chrome-headless-shell', 'apuntes'), { recursive: true });
  igual(chromeDePruebas(cache), v10, 'JT26 una versión a medias y una carpeta que no es una versión no cuentan');
  igual([cualChrome('/el/pedido', cache), cualChrome(null, cache), cualChrome(null, join(DIR, 'no-hay-cache'))], ['/el/pedido', v10, GOOGLE],
    'JT26 manda el pedido; si no, el de pruebas; si no, Google Chrome');
  igual([opciones(['--chrome', '/el/pedido']).chrome, opciones(['--cual']).cual, opciones([]).cual], ['/el/pedido', true, false], 'JT26 --chrome y --cual entran en las opciones');
  igual([saltaEnElDock(GOOGLE, 'darwin'), saltaEnElDock(v10, 'darwin'), saltaEnElDock(GOOGLE, 'linux')], [true, false, false], 'JT26 solo una app de macOS asoma en el Dock');
  igual([versionDePruebas(v10), versionDePruebas(GOOGLE)], ['159.0.10.3', null], 'JT26 la versión del Chrome de pruebas sale de su carpeta');
  igual([atrasado('159.0.1.2', '159.0.9.9'), atrasado('159.0.1.2', '160.0.0.1'), atrasado('161.0.0.0', '160.0.0.1'), atrasado(null, '160.0.0.1'), atrasado('159.0.1.2', null)],
    [false, true, false, false, false], 'JT26 va atrasado solo cuando Google Chrome le saca una versión mayor');

  // ---- JT27: un Chrome suelto dentro de Documentos, Escritorio o Descargas no arranca en macOS: se dice antes de lanzarlo ----
  const casa = '/Users/alguien';
  igual(['Documents', 'Desktop', 'Downloads'].map(c => enCarpetaProtegida(`${casa}/${c}/x/chrome-headless-shell`, casa, 'darwin')), ['Documents', 'Desktop', 'Downloads'],
    'JT27 dentro de una carpeta protegida de macOS: dice cuál');
  igual([`${casa}/.cache/puppeteer/chrome-headless-shell/mac_arm-1.2/x/chrome-headless-shell`, `${casa}/Documents/Google Chrome.app/Contents/MacOS/Google Chrome`,
    `${casa}/Documentsx/chrome-headless-shell`, '/Users/otra/Documents/chrome-headless-shell'].map(f => enCarpetaProtegida(f, casa, 'darwin')), [null, null, null, null],
    'JT27 fuera de ellas, una app o la carpeta de otra persona: no');
  igual(enCarpetaProtegida(`${casa}/Documents/x/chrome-headless-shell`, casa, 'linux'), null, 'JT27 en otro sistema, tampoco');
  if (process.platform !== 'darwin') console.log('  --   no es macOS: me salto la orden con un Chrome en Documentos (JT27)');
  else {
    const hogar = realpathSync(mkdtempSync(join(DIR, 'casa-'))), suelto = join(hogar, 'Documents', 'pruebas', 'chrome-headless-shell');
    mkdirSync(join(hogar, 'Documents', 'pruebas'), { recursive: true });
    writeFileSync(suelto, '');
    r = orden(['--solo=M1', '--chrome', suelto], { env: { HOME: hogar } });
    ok(r.code === 2 && /dentro de Documents/.test(r.out) && /\.cache\/puppeteer/.test(r.out) && !r.res, 'JT27 la orden con un Chrome suelto en Documentos: lo dice y sale con 2, sin lanzarlo', r.out);
  }

  // ---- JT28: --cual dice qué Chrome usaría y sale, sin pasar nada ----
  r = orden(['--cual'], { env: { PUPPETEER_CACHE_DIR: cache, CHROME: '' } });
  ok(r.code === 0 && r.out.trim() === v10 && !r.res, 'JT28 --cual: el de pruebas de la caché, y nada más', r.out);
  r = orden(['--cual'], { env: { PUPPETEER_CACHE_DIR: cache, CHROME: v9 } });
  ok(r.code === 0 && r.out.trim() === v9, 'JT28 --cual: la variable CHROME manda sobre la caché', r.out);
  r = orden(['--cual', '--chrome', join(DIR, 'no-hay-chrome')], { env: { PUPPETEER_CACHE_DIR: cache } });
  ok(r.code === 2 && /no encuentro Chrome/.test(r.out), 'JT28 --cual con un Chrome que no está: sale con 2', r.out);
  r = orden(['--cual', '--raiz', join(DIR, 'no-hay')], { env: { PUPPETEER_CACHE_DIR: cache, CHROME: '' } });
  ok(r.code === 0 && r.out.trim() === v10, 'JT28 --cual no pide el repo: vale desde cualquier carpeta', r.out);

  // ---- JT33: el índice de tests/regresion.js y la carpeta tests/regresion/ llevan lo mismo, en los dos sentidos (D-902) ----
  const ind = (...L) => ['(() => {', '  // ---- índice ----', '  const INDICE = [', ...L, '  ];', '  // ---- /índice ----', '})();'].join('\n');
  igual(indiceDe(ind("    '01-a.js',   // una", "    '02-b.js',   // otra")), ['01-a.js', '02-b.js'], 'JT33 el índice: sus archivos, en su orden');
  igual(indiceDe("(() => {\n  prueba('A1');\n})();"), null, 'JT33 una batería de una pieza no lleva índice');
  const malos = { vacío: ind(), 'una línea tachada': ind("    '01-a.js',   // una", "    // '02-b.js',   // otra"), 'dos en una línea': ind("    '01-a.js', '02-b.js',   // las dos"), 'sin decir qué lleva': ind("    '01-a.js',"),
    'otra carpeta': ind("    '../01-a.js',   // una"), repetido: ind("    '01-a.js',   // una", "    '01-a.js',   // otra"), 'sin cierre': ind("    '01-a.js',   // una").replace('// ---- /índice ----', '') };
  igual(Object.keys(malos).filter(k => !/índice de tests\/regresion\.js/.test(lanza(() => indiceDe(malos[k])))), [], 'JT33 un índice que no se entiende se dice: no se lee a medias');
  const ordenSin = (rompe, mas = []) => orden(['--raiz', falsa({}, { partida: true, rompe }), '--chrome', process.execPath, ...mas]);   // no llega a lanzar ningún Chrome
  for (const [que, rompe, dice] of [
    ['un archivo de en medio borrado', t => rmSync(join(t, 'regresion', '03-b-c.js')), /en el índice y no en la carpeta: 03-b-c\.js/],
    ['el primero borrado', t => rmSync(join(t, 'regresion', '01-herramientas.js')), /en el índice y no en la carpeta: 01-herramientas\.js/],
    ['el último borrado', t => rmSync(join(t, 'regresion', '99-pasar.js')), /en el índice y no en la carpeta: 99-pasar\.js/],
    ['una línea del índice que falta', t => cambia(t, 'regresion.js', x => x.replace("    '03-b-c.js',   // inventado\n", '')), /en la carpeta y no en el índice: 03-b-c\.js/],
    ['un archivo nuevo sin apuntar', t => writeFileSync(join(t, 'regresion', '05-e.js'), "'use strict';\n  prueba('E1');\nBATERIA.llega();\n"), /en la carpeta y no en el índice: 05-e\.js/],
    ['la carpeta entera borrada', t => rmSync(join(t, 'regresion'), { recursive: true }), /en el índice y no en la carpeta: 01-herramientas\.js, 02-a\.js/],
    ['el índice perdido', t => cambia(t, 'regresion.js', x => x.replace(/ *\/\/ ---- índice[^]*\/índice ----/, '')), /no lleva su índice/],
  ]) {
    r = ordenSin(rompe);
    ok(r.code === 2 && dice.test(r.out) && !r.res, `JT33 ${que}: la orden lo dice, sale con 2 y no pasa nada`, r.out);
  }
  r = ordenSin(t => rmSync(join(t, 'regresion', '03-b-c.js')), ['--solo=A1']);
  ok(r.code === 2 && /03-b-c\.js/.test(r.out) && !r.res, 'JT33 también con --solo de una prueba de otro archivo', r.out);
  {
    const t = join(falsa({}, { partida: true, rompe: t => writeFileSync(join(t, 'regresion', '.DS_Store'), 'x') }), 'tests');
    igual(listaDe(fuenteDe(t)), IDS, 'JT33 cuando cuadran, la lista sale de los archivos en su orden (un .DS_Store no cuenta)');
    const una = join(falsa(), 'tests');
    igual(fuenteDe(una), readFileSync(join(una, 'regresion.js'), 'utf8'), 'JT38 una copia de una pieza, de antes: se lee tests/regresion.js como siempre');
  }

  // ---- JT39: los archivos de la batería de verdad (D-902) ----
  {
    const T = join(RAIZ, 'tests'), archivos = indiceDe(readFileSync(join(T, 'regresion.js'), 'utf8')), txt = archivos.map(a => readFileSync(join(T, 'regresion', a), 'utf8'));
    igual([archivos[0], archivos[archivos.length - 1]], ['01-herramientas.js', '99-pasar.js'], 'JT39 lo común va el primero y lo que pasa las pruebas, el último');
    igual(archivos.filter((a, k) => !txt[k].startsWith("'use strict';")), [], "JT39 cada archivo empieza por 'use strict'");
    igual(archivos.slice(0, -1).filter((a, k) => !/^BATERIA\.llega\(\);/.test(txt[k].trimEnd().split('\n').pop())), [], 'JT39 y acaba apuntando que ha llegado: es su última línea');
    ok(/\nBATERIA\.llega\(\);[^\n]*\n  if \(new URLSearchParams\(location\.search\)\.has\('auto'\)\) pasar\(\);\n$/.test(txt[txt.length - 1]), 'JT39 el último se apunta justo antes de `?auto`');
    igual(archivos.slice(1, -1).filter((a, k) => !listaDe(txt[k + 1]).length), [], 'JT39 ningún archivo sin pruebas, salvo el primero y el último');
    // un nombre de primer nivel en dos archivos: con const no carga el segundo; con function, uno tapa al otro sin decir nada
    const de = new Map(), dobles = [];
    txt.forEach((x, k) => { for (const m of x.matchAll(/^  (?:(?:async )?function\*? ?|const |let |class )([\w$]+)/gm)) { if (de.has(m[1])) dobles.push(`${m[1]} (${de.get(m[1])} y ${archivos[k]})`); de.set(m[1], archivos[k]); } });
    ok(de.size > 1000 && !dobles.length, 'JT39 ningún nombre de primer nivel está dos veces (' + de.size + ' nombres)', dobles.slice(0, 5).join(', '));
    const junto = join(DIR, 'junto.js'); writeFileSync(junto, txt.join('\n'));
    const c = spawnSync(process.execPath, ['--check', junto], { encoding: 'utf8' });
    ok(c.status === 0, 'JT39 todos juntos, sin errores de escritura ni nombres que choquen', c.stderr);
  }

  // Una página con su resumen y su botón, tal como quedan: con un Chrome sin ventana que la escribe y se cierra.
  const pagina = (url, mas = []) => new Promise(res => {
    const perfil = mkdtempSync(join(DIR, 'perfil-')), h = spawn(CHROME, ['--headless=new', '--dump-dom', '--virtual-time-budget=3000', '--timeout=30000', '--no-first-run', '--user-data-dir=' + perfil, ...mas, url], { stdio: ['ignore', 'pipe', 'ignore'] });
    let o = ''; const fin = setTimeout(() => h.kill(), 60000);
    h.stdout.on('data', d => { o += d; }); h.on('error', () => {});
    h.on('close', () => { clearTimeout(fin); res({ dom: o, resumen: (/<p id="resumen">([^]*?)<\/p>/.exec(o) || [])[1] || '', apagado: /<button id="go" disabled/.test(o), empezo: /<iframe id="mesa"[^>]* src=/.test(o) }); });
  });

  // ---- JT22 a JT25: la orden entera, con Chrome y una batería inventada ----
  if (!existsSync(CHROME)) console.log('  --   sin Chrome en ' + CHROME + ': me salto JT22 a JT25 (la orden entera) y JT34 a JT37 (la página)');
  else {
    const tmp = realpathSync(mkdtempSync(join(DIR, 'tmp-')));
    r = orden(['--raiz', falsa({ enOrden: true }), '--ventanas', '3'], { tmp });
    ok(r.code === 0 && /20 de 20 pasan\./.test(r.out) && /inventada 1 · 3 ventanas/.test(r.out), 'JT22 en verde, en tres ventanas: sale con 0 y lo dice', r.out);
    ok(r.res && r.res.chrome === CHROME && /salta en el Dock/.test(r.out) === saltaEnElDock(CHROME), 'JT22 apunta con qué Chrome pasó, y lo del Dock solo lo dice con Google Chrome', r.out);
    ok(r.res && r.res.ok && r.res.ventanas.length === 3 && r.res.pruebas.map(t => t.id).join() === IDS.join() && r.res.pruebas.every(t => t.ok) && !r.res.repeticion,
      'JT22 cada prueba lleva delante la de su familia: ninguna cae por el reparto, y no se repite nada', r.out);
    igual(readdirSync(tmp), [], 'JT22 al acabar no deja ni la copia ni los perfiles de Chrome');
    r = orden(['--raiz', falsa({ enOrden: true }), '--ventanas', '1']);
    ok(r.code === 0 && /una ventana/.test(r.out) && r.res.ventanas.length === 1 && r.res.ventanas[0].pruebas === 20, 'JT22 en una ventana: la batería entera, sin repartir', r.out);

    r = orden(['--raiz', falsa({ enOrden: true, siempre: ['B3'] }), '--ventanas', '3']);
    ok(r.code === 1 && /19 pasan y 1 fallan, de 20\./.test(r.out) && / ✗ B3: rota a propósito/.test(r.out), 'JT23 un fallo de verdad: sale con 1 y dice cuál', r.out);
    igual(r.res && [r.res.ok, r.res.incompleta, r.res.repeticion.pruebas, r.res.fallos.map(t => t.id)], [false, false, ['B1', 'B2', 'B3'], ['B3']], 'JT23 se repitió con las de su familia que van delante, y volvió a caer');
    r = orden(['--raiz', falsa({ enOrden: true, conCarga: ['C4'] }), '--ventanas', '4']);
    ok(r.code === 0 && /20 de 20 pasan\./.test(r.out) && /Cayeron y pasaron al repetirlas sin carga, con su familia: C4\./.test(r.out) && /C4: cae con carga/.test(r.out), 'JT23 cae con carga y pasa al repetirla: sale con 0 y dice cuál cayó', r.out);
    igual(r.res && [r.res.repeticion.pruebas, r.res.repetidas.map(t => t.id), r.res.pruebas.find(t => t.id === 'C4').ok], [['C1', 'C2', 'C3', 'C4'], ['C4'], false], 'JT23 en el resultado entero queda que cayó y que pasó al repetirla');
    r = orden(['--raiz', falsa({ enOrden: true, conCarga: ['C4'] }), '--ventanas', '4', '--sin-repetir']);
    ok(r.code === 1 && / ✗ C4: cae con carga/.test(r.out) && !r.res.repeticion, 'JT23 con --sin-repetir, la misma caída es un fallo', r.out);

    r = orden(['--raiz', falsa({ omite: ['D2'] }), '--ventanas', '2']);
    ok(r.code === 2 && /faltan 1 pruebas: D2/.test(r.out) && !/20 de 20 pasan/.test(r.out), 'JT24 una prueba que no se pasó: sale con 2 y dice cuál falta (nunca verde)', r.out);
    r = orden(['--raiz', falsa({ cuelga: true }), '--ventanas', '2', '--tope', '0.08']);
    ok(r.code === 2 && /ventana 1: sin terminar/.test(r.out) && /Pasando A1/.test(r.out), 'JT24 una ventana que no acaba: sale con 2 y dice por dónde iba', r.out);
    r = orden(['--raiz', falsa({}, { fuera: true }), '--ventanas', '2']);
    ok(r.code === 2 && /las pruebas de la página no son las que se leen en sus archivos/.test(r.out), 'JT24 la página tiene una prueba que el archivo no nombra: sale con 2, no la deja sin pasar', r.out);
    r = orden(['--raiz', falsa({ limpieza: 'quedó un cliente de prueba' }), '--ventanas', '1']);
    ok(r.code === 1 && /la limpieza falló: quedó un cliente de prueba/.test(r.out), 'JT24 la limpieza falla: sale con 1', r.out);
    r = orden(['--raiz', falsa({ error: 'hay datos de otro cliente' }), '--ventanas', '1']);
    ok(r.code === 2 && /no se pudo pasar: hay datos de otro cliente/.test(r.out), 'JT24 la batería no arranca: sale con 2', r.out);

    r = orden(['--raiz', falsa({ enOrden: true }), '--solo=B2,A1,B1']);
    ok(r.code === 0 && /3 de 3 pasan\./.test(r.out) && r.res.ventanas.length === 1 && r.res.pruebas.map(t => t.id).join() === 'A1,B1,B2', 'JT25 --solo: solo esas, en una ventana y en el orden de siempre', r.out);
    const conT = falsa({ enOrden: true });
    r = orden(['--raiz', conT, '--ventanas', '2', '--tiempos']);
    let t = null; try { t = JSON.parse(readFileSync(join(conT, 'tests', 'bateria-tiempos.json'), 'utf8')); } catch (e) { /* */ }
    ok(r.code === 0 && /Tiempos apuntados/.test(r.out) && t && Object.keys(t).join() === IDS.join() && Object.values(t).every(x => x > 0), 'JT25 --tiempos: tras pasar entera en verde apunta lo que tardó cada una', r.out);
    const sinT = falsa({ siempre: ['A1'] });
    r = orden(['--raiz', sinT, '--ventanas', '2', '--tiempos']);
    ok(r.code === 1 && /No apunto los tiempos/.test(r.out) && !existsSync(join(sinT, 'tests', 'bateria-tiempos.json')), 'JT25 --tiempos con un fallo: no apunta nada', r.out);

    // ---- JT34: repartida en archivos, la orden pasa igual; con uno a medias, no es verde y dice cuál y por qué (D-902) ----
    const partida = (rompe = null, mas = [], guion = { enOrden: true }) => orden(['--raiz', falsa(guion, { partida: true, rompe }), '--ventanas', '3', ...mas]);
    r = partida();
    ok(r.code === 0 && /20 de 20 pasan\./.test(r.out) && r.res.pruebas.map(t => t.id).join() === IDS.join(), 'JT34 repartida en cinco archivos: las mismas pruebas, en su orden y en verde', r.out);
    r = partida(null, [], { enOrden: true, siempre: ['B3'] });
    ok(r.code === 1 && / ✗ B3: rota a propósito/.test(r.out), 'JT34 repartida, un fallo de verdad sigue siendo un fallo', r.out);
    const cola = 'BATERIA.llega();\n';
    for (const [que, archivo, fn, dice, mas] of [
      ['un error de escritura', '03-b-c.js', x => x + 'const = 1;\n', /03-b-c\.js \(.*SyntaxError.*línea \d+\)/],
      ['un error de escritura, con --solo de otro archivo', '03-b-c.js', x => x + 'const = 1;\n', /03-b-c\.js/, ['--solo=A1']],
      ['uno que falla a medias', '03-b-c.js', x => x.replace(cola, 'noExiste();\n' + cola), /03-b-c\.js \(.*noExiste is not defined.*\)/],
      ['uno cortado', '04-d.js', x => x.replace(cola, ''), /04-d\.js/],
      ['el primero, roto', '01-herramientas.js', x => x + 'const = 1;\n', /01-herramientas\.js \(.*SyntaxError/],
      ['el último, roto', '99-pasar.js', x => x + 'const = 1;\n', /99-pasar\.js \(.*SyntaxError/],
    ]) {
      r = partida(t => cambia(t, join('regresion', archivo), fn), mas);
      ok(r.code === 2 && /archivos que faltan o no llegan a su última línea/.test(r.out) && dice.test(r.out) && !/ de \d+ pasan\./.test(r.out), `JT34 ${que}: sale con 2 y dice cuál`, r.out);
    }

    // ---- JT35: una prueba repetida en dos archivos ----
    r = partida(t => cambia(t, 'regresion/04-d.js', x => x.replace(cola, "  prueba('A2');\n" + cola)));
    ok(r.code === 2 && /pruebas repetidas en la batería: A2/.test(r.out) && !r.res, 'JT35 una prueba en dos archivos: la orden lo dice y no empieza', r.out);
    r = partida(t => cambia(t, 'regresion/04-d.js', x => x.replace(cola, "  if (T) prueba('A2');\n" + cola)));
    ok(r.code === 2 && /pruebas repetidas: A2/.test(r.out) && !/ de 20 pasan\./.test(r.out), 'JT35 una que solo se ve al cargar: lo dice la página, y no es verde', r.out);

    // ---- JT36: la página de verdad, sin la orden: al abrirla, con `?auto` y con `?solo=` de otro archivo ----
    const web2 = join(DIR, 'pagina'), T2 = join(web2, 'tests'), limpia = () => { rmSync(web2, { recursive: true, force: true }); mkdirSync(web2); cpSync(join(RAIZ, 'tests'), T2, { recursive: true }); };
    limpia();
    const sv2 = await servidor(web2);
    try {
      const u = (q = '', host = '127.0.0.1') => `http://${host}:${sv2.puerto}/tests/regresion.html${q}`;
      let g = await pagina(u());
      ok(g.resumen === LISTA.length + ' pruebas listas.' && !g.apagado, 'JT36 con todo en su sitio: las ' + LISTA.length + ' listas y el botón encendido', g.resumen);
      for (const [que, archivo, fn] of [
        ['borrado, el primero', '01-herramientas.js'], ['borrado, uno de en medio', '19-feed-continuo.js'], ['borrado, el último', '99-pasar.js'],
        ['con un error de escritura', '19-feed-continuo.js', x => x.replace('BATERIA.llega();', 'const = 1;\nBATERIA.llega();')],
        ['cortado, el último', '99-pasar.js', x => x.slice(0, x.length >> 1)],
        ['con una prueba de otro', '19-feed-continuo.js', x => x.replace('BATERIA.llega();', "prueba('M1', 'otra', async () => {});\nBATERIA.llega();")],
      ]) {
        limpia();
        if (fn) cambia(T2, join('regresion', archivo), fn); else rmSync(join(T2, 'regresion', archivo));
        const dice = /otro/.test(que) ? /^No se pudo pasar la batería: pruebas repetidas: M1$/ : new RegExp('^No se pudo pasar la batería: archivos que faltan o no llegan a su última línea: ' + archivo.replace('.', '\\.') + (fn ? ' \\(.*(SyntaxError)' : ' \\(no está'));
        const v = await Promise.all(['', '?auto', '?auto&solo=M1'].map(q => pagina(u(q))));
        ok(v.every(g => dice.test(g.resumen) && g.apagado && !g.empezo), `JT36 ${archivo} ${que}: lo dice y no empieza (al abrir, con ?auto y con ?solo=)`, JSON.stringify(v.map(g => [g.resumen.slice(0, 200), g.apagado, g.empezo])));
      }

      // ---- JT37: fuera de 127.0.0.1 no corre ninguno de los archivos ----
      limpia();
      g = await pagina(u('?auto', 'mesa-publicada.test'), ['--host-resolver-rules=MAP mesa-publicada.test 127.0.0.1']);
      ok(/<main><p class="no"><b>Esta batería solo corre en 127\.0\.0\.1 o localhost<\/b>, sobre una copia de la mesa\. Aquí trabajaría con los datos reales de este navegador\. Ver CLAUDE\.md, «Probar»\.<\/p><\/main>/.test(g.dom)
        && !/regresion\/\d\d-/.test(g.dom), 'JT37 en otro sitio: el aviso de siempre y ningún archivo de pruebas', g.dom.slice(-600));
    } finally { await sv2.cerrar(); }
  }
} finally {
  rmSync(DIR, { recursive: true, force: true });
}
console.log(`\n${n - fallos}/${n} en verde`);
process.exit(fallos ? 1 : 0);
