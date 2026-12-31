'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- varias-ventanas · lote 2 ----
  // ---------- Varias ventanas · lote 2: el aviso por piezas, oírlo y repintar esa pieza, apagado (VB; D-546 a D-550) ----------
  // La batería tiene una sola Mesa: «la otra pestaña» escribe en IndexedDB por su cuenta (vbCruda: ni la memoria ni el diario de
  // la Mesa se enteran) y avisa por otro BroadcastChannel('mesa-feed'); la Mesa se pinta con el gancho MESA._test.piezas, que es
  // el único que llama a pintar y a aLaVista mientras están apagados.
  const VP = () => M._test.piezas;
  // lo que la Mesa manda por «mesa-feed» mientras corre fn: [{t: 'piezas', id, p}]
  async function vbOye(fn, ms = 120) {
    const bc = new W.BroadcastChannel('mesa-feed'), vistos = [];
    bc.onmessage = e => { if (e.data && e.data.t === 'piezas') vistos.push(e.data); };
    try { await fn(); await espera(ms); } finally { bc.close(); }
    return vistos;
  }
  const vbP = v => [...new Set(v.flatMap(m => m.p).map(x => x[0] + '|' + (x[1] === null ? '*' : x[1])))].sort();
  async function vbCruda(almacenes, fn) {
    const antes = djFugas.length;
    const dbx = await new Promise((res, rej) => { const r = W.indexedDB.open('mesa-feed'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    try { await new Promise((res, rej) => { const t = dbx.transaction(almacenes, 'readwrite'); fn(Object.fromEntries(almacenes.map(n => [n, t.objectStore(n)]))); t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abortada')); }); }
    finally { dbx.close(); }
    await espera(10);
    djFugas.length = antes;            // la guarda del diario las ve (escrituras sin su nota, a propósito): fuera de su cuenta
  }
  const vbPon = (almacen, clave, valor) => vbCruda([almacen], st => { st[almacen].put(valor, clave); });
  const vbQuita = (almacen, clave) => vbCruda([almacen], st => { st[almacen].delete(clave); });
  const vbMas = iso => new Date(Date.parse(iso || '2026-10-01T08:00:00.000Z') + 1000).toISOString();   // un guardado posterior
  // lo que se lee de IndexedDB mientras corre fn: ['get boards <clave>', 'getAll clients', …]
  async function vbLee(fn) {
    const l = [], orig = [], MS = ['get', 'getAll', 'getAllKeys', 'getKey', 'openCursor', 'openKeyCursor', 'count'];
    const tapa = (proto, m) => { const f = proto[m]; if (!f) return; orig.push([proto, m, f]); proto[m] = function (...a) { l.push(`${m} ${this.name}${typeof a[0] === 'string' ? ' ' + a[0] : ''}`); return f.apply(this, a); }; };
    MS.forEach(m => tapa(W.IDBObjectStore.prototype, m)); MS.forEach(m => tapa(W.IDBIndex.prototype, m));
    try { const r = await fn(); return { l, r }; } finally { orig.reverse().forEach(([p, m, f]) => { p[m] = f; }); }
  }
  // lo que cambia de verdad en los nodos de sel mientras corre fn: hijos puestos o quitados, texto y atributos con otro valor
  async function vbMuta(sel, fn) {
    await new Promise(r => W.requestAnimationFrame(() => W.requestAnimationFrame(r))); await espera(120);   // lo que la preparación dejó para luego (WebKit mide la columna después), ya hecho
    const nodos = (Array.isArray(sel) ? sel : [sel]).flatMap(s => qa(s)), recs = [];
    const mo = new W.MutationObserver(m => recs.push(...m));
    nodos.forEach(n => mo.observe(n, { childList: true, subtree: true, attributes: true, attributeOldValue: true, characterData: true }));
    try {
      const r = await fn(); await espera(80); recs.push(...mo.takeRecords());
      const de = recs.filter(x => x.type !== 'attributes' || x.oldValue !== x.target.getAttribute(x.attributeName));
      return { n: de.length, que: de.slice(0, 6).map(x => x.type + ' ' + ((x.target.className && String(x.target.className)) || x.target.nodeName) + (x.attributeName ? ' @' + x.attributeName : '')), r };
    } finally { mo.disconnect(); }
  }
  const vbPinta = l => fcContar(() => vbLee(() => VP().pintar(l)));   // {idb, ls, que, r: {l: lo leído, r: lo que dice pintar}}
  const vbSinEscribir = (e, que) => igual([e.idb, e.ls], [0, 0], `${que}: pintar escribió ` + json(e.que));

  prueba('VB1', 'Cada transacción que escribe avisa por «mesa-feed» de sus piezas, en un solo mensaje al completarse: el guardado de un tablero, un registro suelto y su borrado; una lectura o una transacción que aborta no avisan; nunca el diario ni la nube (D-546)', async () => {
    ok(VP() && VP().pintar && VP().oir && VP().aLaVista, 'no hay MESA._test.piezas');
    await tablero([pub(1), pub(2)]); await M.flush();
    const key = M.status().key;
    let v = await vbOye(async () => { M._test.setNote('r1', 'una nota'); await M.flush(); });
    ok(v.length >= 1, 'guardar el tablero no avisó');
    ok(v.every(m => m.t === 'piezas' && typeof m.id === 'string' && m.id && Array.isArray(m.p) && m.p.length && m.p.every(x => Array.isArray(x) && x.length === 2)), 'la forma del mensaje: ' + json(v));
    ok(vbP(v).includes('boards|' + key), 'el tablero guardado no va entre las piezas: ' + json(vbP(v)));
    ok(!vbP(v).some(x => /^(diario|nube)\|/.test(x)), 'el diario o la nube van entre las piezas: ' + json(vbP(v)));
    igual(new Set(v.map(m => m.id)).size, 1, 'la pestaña que avisa');
    v = await vbOye(() => M._in.idbPut('ubicaciones', 'ub-vb1', { id: 'ub-vb1', nombre: 'Uno' }));
    igual(v.map(m => m.p), [[['ubicaciones', 'ub-vb1']]], 'un registro suelto');
    v = await vbOye(() => M._in.xfer.tx(['ubicaciones', 'clients'], 'readwrite', st => { st.ubicaciones.put({ id: 'ub-vb2' }, 'ub-vb2'); st.ubicaciones.put({ id: 'ub-vb3' }, 'ub-vb3'); st.ubicaciones.put({ id: 'ub-vb2', nombre: 'otra vez' }, 'ub-vb2'); }));
    igual(v.length, 1, 'una transacción, un mensaje'); igual(vbP(v), ['ubicaciones|ub-vb2', 'ubicaciones|ub-vb3'], 'sus piezas, cada una una vez');
    v = await vbOye(async () => { await M._in.idbGet('ubicaciones', 'ub-vb1'); await M._in.idbAll('ubicaciones'); });
    igual(v, [], 'una lectura avisó');
    v = await vbOye(() => M._in.xfer.tx('ubicaciones', 'readwrite', st => { st.put({ id: 'ub-vb9' }, 'ub-vb9'); st.transaction.abort(); }).catch(() => null));
    igual(v, [], 'una transacción que aborta avisó'); ok(!(await M._in.idbGet('ubicaciones', 'ub-vb9')), 'la transacción no abortó');
    v = await vbOye(async () => { for (const k of ['ub-vb1', 'ub-vb2', 'ub-vb3']) await M._in.idbDel('ubicaciones', k); });
    igual(vbP(v), ['ubicaciones|ub-vb1', 'ubicaciones|ub-vb2', 'ubicaciones|ub-vb3'], 'los borrados');
  });

  prueba('VB2', 'El aviso sale también de lo que se escribe sin diario (lo que baja de la nube) y de los cursores; un borrado por rango con diario avisa de cada clave; sin diario, y un «clear», viajan como el almacén entero (D-546)', async () => {
    await tablero([pub(1)]); await M.flush();
    const sd = M._in.diario.sinDiario;
    try {
      let v = await vbOye(() => sd('ubicaciones', 'readwrite', st => { st.put({ id: 'ub-vc1' }, 'ub-vc1'); st.put({ id: 'ub-vc2' }, 'ub-vc2'); }));
      igual(v.length, 1, 'sin diario: un mensaje'); igual(vbP(v), ['ubicaciones|ub-vc1', 'ubicaciones|ub-vc2'], 'sin diario');
      v = await vbOye(() => sd('ubicaciones', 'readwrite', st => { const c = st.openCursor(); c.onsuccess = () => { const x = c.result; if (!x) return; if (x.key === 'ub-vc1') x.update({ id: 'ub-vc1', nombre: 'por cursor' }); else if (x.key === 'ub-vc2') x.delete(); x.continue(); }; }));
      igual(vbP(v), ['ubicaciones|ub-vc1', 'ubicaciones|ub-vc2'], 'los cursores sin diario');
      await M._in.idbPut('ubicaciones', 'ub-vc3', { id: 'ub-vc3' }); await M._in.idbPut('ubicaciones', 'ub-vc4', { id: 'ub-vc4' });
      v = await vbOye(() => M._in.xfer.tx('ubicaciones', 'readwrite', st => { st.delete(W.IDBKeyRange.bound('ub-vc3', 'ub-vc4')); }));
      igual(vbP(v), ['ubicaciones|ub-vc3', 'ubicaciones|ub-vc4'], 'un borrado por rango con diario: cada clave');
      await sd('ubicaciones', 'readwrite', st => { st.put({ id: 'ub-vc5' }, 'ub-vc5'); });
      v = await vbOye(() => sd('ubicaciones', 'readwrite', st => { st.delete(W.IDBKeyRange.bound('ub-vc0', 'ub-vc9')); }));
      igual(vbP(v), ['ubicaciones|*'], 'un borrado por rango sin diario: el almacén entero');
      const todas = (await M._in.idbAll('ubicaciones')) || [];
      v = await vbOye(() => M._in.xfer.tx('ubicaciones', 'readwrite', st => { st.clear(); todas.forEach(u => st.put(u, u.id)); }));
      igual(vbP(v), ['ubicaciones|*'], 'un «clear»: el almacén entero (y las claves puestas después van dentro de él)');
    } finally { await sd('ubicaciones', 'readwrite', st => { st.delete(W.IDBKeyRange.bound('ub-vc0', 'ub-vc9')); }); }
  });

  prueba('VB3', 'Más de 40 claves de un almacén en una transacción viajan como el almacén entero; 40, una a una (D-546)', async () => {
    await tablero([pub(1)]); await M.flush();
    igual(VP().tope, 40, 'el tope');
    const pon = n => M._in.xfer.tx('ubicaciones', 'readwrite', st => { for (let i = 0; i < n; i++) st.put({ id: 'ub-vt' + i }, 'ub-vt' + i); });
    try {
      let v = await vbOye(() => pon(40)); igual(v.length, 1, 'un mensaje'); igual(v[0].p.length, 40, '40 claves: una a una');
      v = await vbOye(() => pon(41)); igual(v.map(m => m.p), [[['ubicaciones', null]]], '41 claves: el almacén entero');
    } finally { await M._in.xfer.tx('ubicaciones', 'readwrite', st => { for (let i = 0; i < 41; i++) st.delete('ub-vt' + i); }); }
  });

  prueba('VB4', 'En el iPhone el núcleo avisa igual de lo que escribe, y allí piezas.pintar no dibuja nada: su cara lee por su cuenta (D-546, D-548)', async () => {
    await tablero([pub(1)]); await M.flush();
    await enMovil(async () => {
      ok(M._test.piezas, 'no hay piezas en el núcleo del móvil');
      const v = await vbOye(() => M._in.idbPut('ubicaciones', 'ub-vm1', { id: 'ub-vm1' }));
      igual(v.map(m => m.p), [[['ubicaciones', 'ub-vm1']]], 'el aviso en el móvil');
      const r = await vbLee(() => M._test.piezas.pintar([['ubicaciones', 'ub-vm1'], ['boards', 'no-hay']]));
      igual([r.r.pintado, r.r.igual, r.r.fallo, r.l], [[], [], [], []], 'pintar en el móvil');
      await M._in.idbDel('ubicaciones', 'ub-vm1');
    });
  });

  prueba('VB5', 'piezas.oir junta lo que llega seguido en una sola llamada (una ráfaga, una pasada), con cada pieza una vez; nunca llama con lo que escribe la propia pestaña ni con lo que no son piezas; no espera más de 0,4 s desde la primera, y deja de oír al soltarlo (D-547)', async () => {
    await tablero([pub(1)]); await M.flush();
    const otra = new W.BroadcastChannel('mesa-feed'), llamadas = [];
    const soltar = VP().oir(l => llamadas.push({ t: W.performance.now(), l }));
    try {
      for (let i = 0; i < 6; i++) otra.postMessage({ t: 'piezas', id: 'otra-vb5', p: [['boards', 'k' + (i % 3)], ['clients', 'c1']] });
      await hasta(() => llamadas.length, 2000, 'la llamada'); await espera(300);
      igual(llamadas.length, 1, 'una ráfaga, una llamada');
      igual(llamadas[0].l.map(x => x.join('|')).sort(), ['boards|k0', 'boards|k1', 'boards|k2', 'clients|c1'], 'lo que llegó, cada pieza una vez');
      llamadas.length = 0;
      await M._in.idbPut('ubicaciones', 'ub-vo1', { id: 'ub-vo1' }); M._test.setNote('r1', 'algo'); await M.flush(); await espera(350);
      igual(llamadas, [], 'lo que escribe la propia pestaña');
      { const propio = await new Promise(r => { otra.onmessage = e => { if (e.data && e.data.t === 'piezas') r(e.data.id); }; M._in.idbPut('ubicaciones', 'ub-vo2', { id: 'ub-vo2' }); });   // el id con que avisa esta pestaña
        otra.onmessage = null; await espera(150); llamadas.length = 0;
        otra.postMessage({ t: 'piezas', id: propio, p: [['boards', 'k0']] }); await espera(350);
        igual(llamadas, [], 'un aviso con el id de esta pestaña'); await M._in.idbDel('ubicaciones', 'ub-vo2'); await espera(150); llamadas.length = 0; }
      for (const m of [{ t: 'piezas', id: 'o', p: 'no' }, { t: 'piezas', id: 'o' }, { t: 'piezas', id: 'o', p: [['diario', 'k'], ['nube', 'k'], 'x', [3, 'k']] }, { t: 'otra', id: 'o', p: [['boards', 'k']] }, null, 'piezas']) otra.postMessage(m);
      await espera(350); igual(llamadas, [], 'mensajes que no son piezas');
      otra.postMessage({ t: 'piezas', id: 'o', p: Array.from({ length: 30 }, (_, i) => ['files', 'f' + i]) }); otra.postMessage({ t: 'piezas', id: 'o', p: Array.from({ length: 30 }, (_, i) => ['files', 'g' + i]) });
      await hasta(() => llamadas.length, 2000, 'la llamada de las 60 claves'); await espera(200);
      igual(llamadas.map(x => x.l), [[['files', null]]], 'más de 40 claves entre varios mensajes: el almacén entero');
      llamadas.length = 0;
      const t1 = W.performance.now(); let n = 0;
      const iv = setInterval(() => otra.postMessage({ t: 'piezas', id: 'o', p: [['boards', 'r' + n++]] }), 40);
      await espera(1000); clearInterval(iv); await espera(300);
      ok(llamadas.length >= 2 && llamadas.length <= 5, 'un goteo de 1 s sin calma: de 2 a 5 llamadas, y fueron ' + llamadas.length);
      ok(llamadas[0].t - t1 <= VP().max + 200, `la primera llamada tardó ${Math.round(llamadas[0].t - t1)} ms (máximo ${VP().max})`);
      igual(llamadas.reduce((a, x) => a + x.l.length, 0), n, 'entre todas las llamadas, cada pieza del goteo una vez');
      llamadas.length = 0; soltar();
      otra.postMessage({ t: 'piezas', id: 'o', p: [['boards', 'z']] }); await espera(350);
      igual(llamadas, [], 'tras soltarlo');
    } finally { soltar(); otra.close(); await M._in.idbDel('ubicaciones', 'ub-vo1'); }
  });

  prueba('VB6', 'El tablero abierto: lo que otra pestaña guardó se ve sin recargar, leyendo solo ese registro y sin escribir nada; lo que no es su vista (la bandeja, las pestañas de los clientes, la barra) no cambia ni un nodo, y la foto que no cambió conserva su dirección; leído otra vez igual, no cambia nada (D-548)', async () => {
    await tablero([pub(1), pub(2), pub(3)]); await poner('r1', [await foto('vb6a.jpg')]); await M.addFiles([await foto('vb6b.jpg')]); await M.flush();
    const key = M.status().key, rec = await M._in.idbGet('boards', key);
    const s = rec.slots.find(x => x.id === 'r2'); s.name = s.notionName = 'Foto 7.7'; rec.savedAt = vbMas(rec.savedAt);
    await vbPon('boards', key, rec);
    igual(slot('r2').name, 'Foto 1.2', 'la Mesa se enteró sola (nadie oye todavía)');
    await hasta(() => celda('r1').querySelector('img') && celda('r1').querySelector('img').naturalWidth, 4000, 'la foto de r1');
    const src0 = celda('r1').querySelector('img').getAttribute('src'), rotas0 = json(M.fotosRotas());
    const m = await vbMuta(['.tray', '.tabs', '.bar'], () => vbPinta([['boards', key]]));
    const e = m.r, out = e.r.r;
    igual([out.pintado, out.igual, out.fallo, out.fuera], [[['boards', key]], [], [], []], 'lo que dice pintar');
    igual(e.r.l, ['get boards ' + key], 'lo leído'); vbSinEscribir(e, 'el tablero abierto');
    igual(slot('r2').name, 'Foto 7.7', 'el nombre, en memoria');
    ok(/7\.7/.test(celda('r2').textContent), 'la casilla no enseña el nombre nuevo: ' + celda('r2').textContent);
    igual(m.n, 0, 'cambió algo fuera de su vista: ' + json(m.que));
    igual(celda('r1').querySelector('img').getAttribute('src'), src0, 'la foto que no cambió pidió otra dirección');
    await hasta(() => celda('r1').querySelector('img').naturalWidth, 4000, 'la foto de r1 tras pintar');
    igual(json(M.fotosRotas()), rotas0, 'fotos rotas');
    igual(M.status().key, key, 'el tablero abierto');
    const m2 = await vbMuta('#mesa', () => vbPinta([['boards', key]]));
    igual([m2.r.r.r.pintado, m2.r.r.r.igual], [[], [['boards', key]]], 'leído otra vez igual');
    igual(m2.n, 0, 'leído igual, cambió algún nodo: ' + json(m2.que)); igual(m2.r.r.l, ['get boards ' + key], 'lo leído la segunda vez'); vbSinEscribir(m2.r, 'leído igual');
    igual(VP().debe(), [], 'quedó algo a deber');
  });

  prueba('VB7', 'Otro mes del cliente, con su copia en memoria: se lee solo su registro y en el feed solo se dibuja otra vez su mes; el mes abierto y la bandeja no cambian ni un nodo, y la copia sigue en memoria (D-548)', async () => {
    await fdDos(); await M._in.feedCargar(); await hasta(() => VP().enMemoria(fdO), 4000, 'la copia de octubre');
    await hasta(() => q('.cell[data-slot="fd-o1"]'), 4000, 'octubre en el feed');
    const rec = await M._in.idbGet('boards', fdO), s = rec.slots.find(x => x.id === 'fd-o1'); s.name = s.notionName = 'Foto 8.8'; rec.savedAt = vbMas(rec.savedAt);
    await vbPon('boards', fdO, rec);
    ok(VP().enMemoria(fdO), 'la escritura de «la otra pestaña» soltó la copia');
    const wN = q(`.fmes[data-mes="${MES}"]`), hijos = [...wN.children];
    const m = await vbMuta([`.fmes[data-mes="${MES}"]`, '.tray', '.tabs'], () => vbPinta([['boards', fdO]]));
    const e = m.r, out = e.r.r;
    igual([out.pintado, out.fallo, out.fuera], [[['boards', fdO]], [], []], 'lo que dice pintar');
    igual(e.r.l, ['get boards ' + fdO], 'lo leído'); vbSinEscribir(e, 'otro mes');
    ok(/8\.8/.test(q('.cell[data-slot="fd-o1"]').textContent), 'octubre no enseña el nombre nuevo');
    igual(m.n, 0, 'cambió algo fuera de su mes: ' + json(m.que));
    ok(q(`.fmes[data-mes="${MES}"]`) === wN && hijos.every((n, i) => wN.children[i] === n), 'las casillas de noviembre son otras');
    ok(VP().enMemoria(fdO), 'la copia de octubre se soltó al pintarla');
    igual(M.status().key, fdN, 'el tablero abierto');
  });

  prueba('VB8', 'La bandeja del cliente: la foto que otra pestaña quitó y la carpeta que cambió se ven sin recargar, leyendo su registro y ninguna foto que ya estaba; el feed no cambia ni un nodo; leída igual, nada; la carpeta que se miraba y ya no está vuelve a la raíz, sin error (D-548)', async () => {
    await tablero([pub(1)]); const [a, b, c] = await M.addFiles([await foto('vb8a.jpg'), await foto('vb8b.jpg'), await foto('vb8c.jpg')]);
    const cp = M.crearCarpeta('Sesión VB').id; await M.flush();
    const rec = await M._in.idbGet('bandejas', CLIENTE);
    ok(rec && rec.tray.includes(a) && rec.carpetas.some(x => x.id === cp), 'la bandeja guardada: ' + json(rec && { t: rec.tray, c: rec.carpetas }));
    rec.tray = rec.tray.filter(f => f !== a); rec.carpetas.find(x => x.id === cp).name = 'Sesión de otra'; rec.carpetas.find(x => x.id === cp).files = [a]; rec.at = vbMas(rec.at);
    await vbPon('bandejas', CLIENTE, rec);
    const m = await vbMuta('.feed', () => vbPinta([['bandejas', CLIENTE]]));
    const e = m.r, out = e.r.r;
    igual([out.pintado, out.fallo], [[['bandejas', CLIENTE]], []], 'lo que dice pintar');
    igual(e.r.l, ['get bandejas ' + CLIENTE], 'lo leído'); vbSinEscribir(e, 'la bandeja');
    igual(qa('.tray .tgrid .titem').map(x => x.dataset.file).sort(), [b, c].sort(), 'las fotos de la bandeja');
    ok(/Sesión de otra/.test(q(`.tray .tcarpeta[data-id="${cp}"]`).textContent), 'el nombre de la carpeta');
    igual(m.n, 0, 'cambió el feed: ' + json(m.que));
    const m2 = await vbMuta('#mesa', () => vbPinta([['bandejas', CLIENTE]]));
    igual(m2.r.r.r.igual, [['bandejas', CLIENTE]], 'leída otra vez igual'); igual(m2.n, 0, 'leída igual, cambió algún nodo: ' + json(m2.que));
    // la carpeta que se mira deja de existir
    q(`.tray .tcarpeta[data-id="${cp}"]`).click(); await espera(60);
    igual(qa('.tray .tgrid .titem').map(x => x.dataset.file), [a], 'dentro de la carpeta');
    rec.carpetas = rec.carpetas.filter(x => x.id !== cp); rec.tray = [a, b, c]; rec.at = vbMas(rec.at);
    await vbPon('bandejas', CLIENTE, rec);
    const e3 = await vbPinta([['bandejas', CLIENTE]]);
    igual(e3.r.r.fuera, ['carpeta'], 'lo que dejó de existir'); vbSinEscribir(e3, 'la carpeta que ya no está');
    igual(qa('.tray .tgrid .titem').map(x => x.dataset.file).sort(), [a, b, c].sort(), 'la raíz de la bandeja');
    ok(!q(`.tray .tcarpeta[data-id="${cp}"]`), 'la carpeta sigue');
  });

  prueba('VB9', 'Los clientes y las ubicaciones: el nombre de un cliente que otra pestaña cambió se ve en su pestaña leyendo solo su registro, sin tocar el feed ni la bandeja; un lugar corregido se ve en la ventana de la publicación (D-548)', async () => {
    await tablero([pub(1)]); await M.flush();
    ok((await M.ubicaciones.cargar(CLIENTE, [LUG.a, LUG.b])).ok, 'los lugares de prueba');
    const c = await M._in.idbGet('clients', CLIENTE); c.name = 'Cliente con otro nombre';
    await vbPon('clients', CLIENTE, c);
    const m = await vbMuta(['.feed', '.tray'], () => vbPinta([['clients', CLIENTE]]));
    igual([m.r.r.r.pintado, m.r.r.r.fallo], [[['clients', CLIENTE]], []], 'lo que dice pintar');
    igual(m.r.r.l, ['get clients ' + CLIENTE], 'lo leído'); vbSinEscribir(m.r, 'el cliente');
    ok(/Cliente con otro nombre/.test(q('.tabs .tab.on').textContent), 'la pestaña no enseña el nombre nuevo');
    igual(m.n, 0, 'cambió el feed o la bandeja: ' + json(m.que));
    const m2 = await vbMuta('#mesa', () => vbPinta([['clients', CLIENTE]]));
    igual(m2.r.r.r.igual, [['clients', CLIENTE]], 'leído otra vez igual'); igual(m2.n, 0, 'leído igual, cambió algún nodo: ' + json(m2.que));
    // un lugar del catálogo, con la ventana de la publicación abierta
    const uid = (M.ubicaciones.ver().catalogo || []).find(u => u.nombre === 'Lugar Alfa').id;
    celda('r1').click(); await hasta(() => q('.detail:not([hidden])') && q('.detail').dataset.slot === 'r1', 4000, 'la ventana de la publicación');
    ok(/Lugar Alfa/.test(q('.detail').textContent), 'la ventana no enseña el lugar');
    const u = await M._in.idbGet('ubicaciones', uid); u.nombre = 'Lugar Alfa corregido';
    await vbPon('ubicaciones', uid, u);
    const e3 = await vbPinta([['ubicaciones', uid]]);
    igual(e3.r.r.pintado, [['ubicaciones', uid]], 'el lugar'); igual(e3.r.l, ['get ubicaciones ' + uid], 'lo leído del lugar'); vbSinEscribir(e3, 'el lugar');
    await hasta(() => /Lugar Alfa corregido/.test(q('.detail').textContent), 2000, 'el lugar corregido en la ventana');
    c.name = NOMBRE; await M._in.idbPut('clients', CLIENTE, c); await VP().pintar([['clients', CLIENTE]]);
  });

  prueba('VB10', 'Las fotos: la que llega con una publicación de otra pestaña se lee una vez y se ve; la que se lee otra vez igual conserva su dirección y no se pide de nuevo; la que se borró se suelta solo cuando ya nada la enseña, nunca con su imagen puesta; ninguna queda en gris (D-548)', async () => {
    await tablero([pub(1), pub(2)]); const [a] = await poner('r1', [await foto('vb10a.jpg')]); const [b] = await M.addFiles([await foto('vb10b.jpg')]); await M.flush();
    const key = M.status().key, rotas0 = json(M.fotosRotas());
    await hasta(() => celda('r1').querySelector('img') && celda('r1').querySelector('img').naturalWidth, 4000, 'la foto de r1');
    // una foto que esta pestaña no conoce, en una publicación
    const fa = await M._in.idbGet('files', a); await vbPon('files', 'vb10-nueva', { ...fa, name: 'vb10-nueva.jpg' });
    const rec = await M._in.idbGet('boards', key); rec.slots.find(x => x.id === 'r2').photos = ['vb10-nueva']; rec.savedAt = vbMas(rec.savedAt);
    await vbPon('boards', key, rec);
    let e = await vbPinta([['files', 'vb10-nueva'], ['boards', key]]);
    igual(e.r.l.slice().sort(), ['get boards ' + key, 'get files vb10-nueva'], 'lo leído: el tablero y la foto nueva, una vez'); vbSinEscribir(e, 'la foto nueva');
    await hasta(() => celda('r2').querySelector('img') && celda('r2').querySelector('img').naturalWidth, 4000, 'la foto nueva en su casilla');
    // leída otra vez igual
    const src0 = celda('r1').querySelector('img').getAttribute('src');
    await vbPon('files', a, fa);
    const m = await vbMuta('#mesa', () => vbPinta([['files', a]]));
    igual([m.r.r.r.igual, m.r.r.r.pintado], [[['files', a]], []], 'la misma foto leída otra vez');
    igual(m.n, 0, 'cambió algún nodo: ' + json(m.que)); igual(celda('r1').querySelector('img').getAttribute('src'), src0, 'su dirección');
    igual(m.r.r.l, ['get files ' + a], 'lo leído');
    // borrada, pero todavía a la vista: no se suelta
    await vbQuita('files', b);
    e = await vbPinta([['files', b]]);
    ok(M.files[b] && q(`.tray .titem[data-file="${b}"] img`).naturalWidth, 'se soltó una foto que la bandeja enseña');
    // y con su bandeja al día, sí
    const tr = await M._in.idbGet('bandejas', CLIENTE); tr.tray = tr.tray.filter(f => f !== b); tr.at = vbMas(tr.at); await vbPon('bandejas', CLIENTE, tr);
    e = await vbPinta([['files', b], ['bandejas', CLIENTE]]);
    ok(!M.files[b] && !q(`.tray .titem[data-file="${b}"]`), 'la foto borrada sigue en la Mesa'); vbSinEscribir(e, 'la foto borrada');
    await espera(120); igual(json(M.fotosRotas()), rotas0, 'fotos rotas');
    ok(qa('#mesa img').every(im => !/^data:image\/svg/.test(im.getAttribute('src') || '') || !im.closest('.cell')), 'una casilla quedó en gris');
    await vbQuita('files', 'vb10-nueva');
  });

  prueba('VB11', 'Lo que se miraba deja de existir: la ventana de una publicación que ya no está se cierra; el mes abierto que se borró deja paso a otro mes del cliente y, sin ninguno, a su aviso de siempre; el cliente borrado, a «sin cliente»; nunca un error (D-550)', async () => {
    await fdDos([pub(3)]); await M._in.feedCargar(); await hasta(() => VP().enMemoria(fdO), 4000, 'la copia de octubre');
    const c0 = await M._in.idbGet('clients', CLIENTE);
    const errores = []; const alErr = ev => errores.push(String(ev.message || (ev.reason && ev.reason.message) || ev.reason)); W.addEventListener('error', alErr); W.addEventListener('unhandledrejection', alErr);
    try {
      // la publicación
      celda('r3').click(); await hasta(() => q('.detail:not([hidden])') && q('.detail').dataset.slot === 'r3', 4000, 'la ventana de la publicación');
      let rec = await M._in.idbGet('boards', fdN); rec.slots = rec.slots.filter(x => x.id !== 'r3'); rec.savedAt = vbMas(rec.savedAt);
      await vbPon('boards', fdN, rec);
      let e = await vbPinta([['boards', fdN]]);
      igual(e.r.r.fuera, ['publicacion'], 'lo que dejó de existir'); ok(!q('.detail:not([hidden])'), 'la ventana sigue abierta'); ok(!celda('r3'), 'su casilla sigue'); vbSinEscribir(e, 'la publicación');
      // el mes abierto
      await vbQuita('boards', fdN);
      e = await vbPinta([['boards', fdN]]);
      ok(e.r.r.fuera.includes('mes'), 'no dice que el mes dejó de existir: ' + json(e.r.r)); vbSinEscribir(e, 'el mes');
      igual(M.status().key, fdO, 'el tablero abierto ahora'); ok(celda('fd-o1') && !celda('r1'), 'el feed no enseña el otro mes');
      ok(!e.r.l.some(x => /^getAll boards/.test(x)), 'leyó todos los tableros: ' + json(e.r.l));
      // sin ningún mes
      await vbQuita('boards', fdO);
      e = await vbPinta([['boards', fdO]]);
      ok(e.r.r.fuera.includes('mes') && !M.status().key, 'sigue con un tablero abierto: ' + json(M.status().key));
      ok(q('.main .empty') && /aún no hay ningún mes/.test(q('.main .empty').textContent), 'no sale el aviso del cliente sin meses'); vbSinEscribir(e, 'sin meses');
      // el cliente
      await vbQuita('clients', CLIENTE);
      e = await vbPinta([['clients', CLIENTE]]);
      igual(e.r.r.fuera, ['cliente'], 'el cliente'); ok(!q('.tabs .tab.on'), 'sigue una pestaña de cliente elegida'); vbSinEscribir(e, 'el cliente');
      await espera(150); igual(errores, [], 'errores');
    } finally { W.removeEventListener('error', alErr); W.removeEventListener('unhandledrejection', alErr); if (c0 && !(await M._in.idbGet('clients', CLIENTE))) await M._in.idbPut('clients', CLIENTE, c0); await M.boot().catch(() => null); }
  });

  prueba('VB12', 'Una lectura que falla no es «vacío»: no se dibuja nada, la pieza queda a deber y la siguiente pasada la lee; un cambio al tablero abierto mientras esta pestaña tiene algo sin guardar tampoco se pinta encima: queda a deber (D-548)', async () => {
    await tablero([pub(1), pub(2)]); await M.flush(); await espera(300);   // lo que dibujó la prueba de antes, ya en calma (WebKit lo deja para luego)
    const key = M.status().key, rec = await M._in.idbGet('boards', key);
    try {
    rec.slots.find(x => x.id === 'r1').name = rec.slots.find(x => x.id === 'r1').notionName = 'Foto 6.6'; rec.savedAt = vbMas(rec.savedAt);
    await vbPon('boards', key, rec);
    const get0 = W.IDBObjectStore.prototype.get;
    W.IDBObjectStore.prototype.get = function (...a) { if (this.name === 'boards') throw new Error('lectura rota a propósito'); return get0.apply(this, a); };
    let m;
    try { m = await vbMuta('#mesa', () => VP().pintar([['boards', key]])); } finally { W.IDBObjectStore.prototype.get = get0; }
    igual([m.r.pintado, m.r.fallo], [[], [['boards', key]]], 'con la lectura rota'); igual(m.n, 0, 'se dibujó algo: ' + json(m.que));
    igual(slot('r1').name, 'Foto 1.1', 'el tablero en memoria'); ok(celda('r1') && celda('r2'), 'el feed se vació');
    igual(VP().debe(), [['boards', key]], 'lo que queda a deber');
    let out = await VP().pintar([]);
    igual([out.pintado, out.fallo], [[['boards', key]], []], 'la pasada siguiente'); igual(slot('r1').name, 'Foto 6.6', 'el nombre, al fin'); igual(VP().debe(), [], 'sigue a deber');
    // con algo propio sin guardar
    rec.slots.find(x => x.id === 'r2').name = rec.slots.find(x => x.id === 'r2').notionName = 'Foto 5.5'; rec.savedAt = vbMas(rec.savedAt);
    await vbPon('boards', key, rec);
    M._test.setNote('r2', 'algo mío sin guardar');
    out = await VP().pintar([['boards', key]]);
    igual([out.pintado, out.fallo], [[], [['boards', key]]], 'con algo sin guardar');
    igual(slot('r2').note, 'algo mío sin guardar', 'lo que esta pestaña tenía sin guardar');
    await M.flush(); out = await VP().pintar([]); igual(VP().debe(), [], 'tras guardar, sigue a deber');
    } finally { if (VP().debe().length) await VP().pintar([]).catch(() => null); }   // nunca deja deudas a la prueba siguiente
  });

  prueba('VB13', 'Los almacenes que ya viajan por su canal no se pintan dos veces: piezas.pintar los deja a su canal sin leer ni dibujar nada; entre los del canal y los cinco que pinta están los 17 almacenes de la Mesa (D-549)', async () => {
    await tablero([pub(1)]); await M.flush();
    const canal = VP().canal(), suyos = ['boards', 'bandejas', 'clients', 'ubicaciones', 'files'];
    igual([...Object.keys(canal), ...suyos].sort(), M._in.xfer.ALMACENES.slice().sort(), 'los 17 almacenes');
    igual([...new Set(Object.values(canal))].sort(), ['mesa-avisos', 'mesa-campanas', 'mesa-cobros', 'mesa-entregas', 'mesa-estilos', 'mesa-meses', 'mesa-personal'], 'los canales');
    const l = Object.keys(canal).flatMap(n => [[n, 'una-clave'], [n, null]]);
    const m = await vbMuta('#mesa', () => vbPinta(l));
    igual(m.r.r.r.canal.slice().sort(), Object.keys(canal).sort(), 'los que deja a su canal');
    igual([m.r.r.r.pintado, m.r.r.r.igual, m.r.r.r.fallo, m.r.r.l], [[], [], [], []], 'nada leído ni pintado'); igual(m.n, 0, 'cambió algún nodo: ' + json(m.que)); vbSinEscribir(m.r, 'los del canal');
  });

  prueba('VB14', 'Una ráfaga de avisos seguidos es una sola pasada que lee cada registro una vez, sin tareas largas (D-547, D-548)', async () => {
    await tablero([pub(1), pub(2), pub(3), pub(4), pub(5), pub(6)]); await poner('r1', [await foto('vb14a.jpg')]); await M.flush();
    const key = M.status().key, otra = new W.BroadcastChannel('mesa-feed');
    let pasadas = 0, fin = null; const largas = [];
    const po = W.PerformanceObserver ? new W.PerformanceObserver(l => largas.push(...l.getEntries().map(x => Math.round(x.duration)))) : null;
    const soltar = VP().oir(l => { pasadas++; fin = VP().pintar(l); });
    try {
      const rec = await M._in.idbGet('boards', key);
      if (po) { try { po.observe({ entryTypes: ['longtask'] }); } catch (e) { /* sin longtask: se mide solo el número de pasadas */ } }
      await espera(120); largas.length = 0;
      const le = await vbLee(async () => {
        for (let i = 0; i < 30; i++) {
          rec.slots.find(x => x.id === 'r2').note = 'escribiendo ' + i; rec.savedAt = vbMas(rec.savedAt);
          await vbPon('boards', key, rec); otra.postMessage({ t: 'piezas', id: 'otra-vb14', p: [['boards', key], ['bandejas', CLIENTE]] });
        }
        await hasta(() => fin, 3000, 'la pasada'); await fin; await espera(300);
      });
      ok(pasadas >= 1 && pasadas <= 3, '30 avisos seguidos: de 1 a 3 pasadas, y fueron ' + pasadas);
      const lb = le.l.filter(x => x === 'get boards ' + key).length;
      ok(lb === pasadas, `leyó el tablero ${lb} veces en ${pasadas} pasadas`);
      igual(slot('r2').note, 'escribiendo 29', 'lo último que se guardó');
      igual(largas.filter(d => d > 50), [], 'tareas largas (ms)');
    } finally { soltar(); otra.close(); if (po) po.disconnect(); }
  });

  prueba('VB15', 'Solo mirando (D-551; encendido por el lote 4, D-559): en el código nadie llama a piezas.pintar, a piezas.aLaVista ni a piezas.oir fuera de MESA._test y del bloque del lote 4 de mesa.js, y los ganchos de la página personal solo los usa esa pasada (y ninguna función de mesa.js tapa a otra con su nombre); así, un aviso de otra pestaña no lee ni dibuja nada (D-551)', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    const mods = new Set();
    for (const pag of ['index.html', 'movil.html']) [...(await (await W.fetch(pag + '?vb=' + Date.now())).text()).matchAll(/<script[^>]*\ssrc="([^"?]+)/g)].forEach(x => mods.add(x[1]));
    ok(mods.has('mesa.js') && mods.has('personal.js') && mods.has('movil.js') && mods.size >= 18, 'los módulos de las dos páginas: ' + [...mods].join(', '));
    const usos = { pzPintar: [], pzALaVista: [], pzOir: [], pieza: [], piezasPintar: [] }, llaman = [];
    for (const m of mods) {
      const t = await (await W.fetch(m + '?vb=' + Date.now())).text();
      t.split('\n').forEach((l, i) => {
        const cod = l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1');   // a comment; never what follows an URL (https://…)
        if (/piezas\s*\.\s*(pintar|aLaVista|oir)\s*\(/.test(cod) || /\[\s*['"`](pintar|aLaVista)['"`]\s*\]/.test(cod)) llaman.push(`${m}:${i + 1}`);
        for (const k of ['pzPintar', 'pzALaVista', 'pzOir']) if (new RegExp('\\b' + k + '\\b').test(cod)) usos[k].push(m === 'mesa.js' ? cod.trim().slice(0, 40) : `${m}:${i + 1}`);
        if (/_p\s*\.\s*pieza\b/.test(cod)) usos.pieza.push(m); if (/_p\s*\.\s*piezasPintar\b/.test(cod)) usos.piezasPintar.push(m);
      });
    }
    igual(llaman, [], 'llamadas a piezas.pintar, aLaVista u oir');
    { const src = await (await W.fetch('mesa.js?vb=' + Date.now())).text(), n = {};   // dos funciones con el mismo nombre: la segunda tapa a la primera (lo que pasó con pzSoltar)
      for (const x of src.matchAll(/^  (?:async )?function (\w+)\s*\(/gm)) n[x[1]] = (n[x[1]] || 0) + 1;
      igual(Object.keys(n).filter(k => n[k] > 1), [], 'funciones de mesa.js con el mismo nombre');
      // lo que trabaja en una pasada solo se llama dentro de su bloque (y pzPinta y pzSiembra solo cambian allí); fuera, solo se mira
      const ls = src.split('\n'), i0 = ls.findIndex(l => /painting the pieces another tab wrote/.test(l)), i1 = ls.findIndex((l, i) => i > i0 && /the client's boards in memory \(feed continuo/.test(l));
      ok(i0 > 0 && i1 > i0, 'el bloque de la pasada: ' + i0 + '–' + i1);
      const fuera = [], j0 = ls.findIndex(l => /---- varias ventanas · lote 4 \(/.test(l)), j1 = ls.findIndex(l => /---- \/varias ventanas · lote 4 ----/.test(l));
      ok(j0 > 0 && j1 > j0, 'el bloque del lote 4: ' + j0 + '–' + j1);
      const k0 = ls.findIndex(l => /---- varias ventanas · lote 5 \(/.test(l)), k1 = ls.findIndex(l => /---- \/varias ventanas · lote 5 ----/.test(l));   // lot 5: what the cloud brought down is painted by pieces too (D-565)
      ok(k0 > 0 && k1 > k0, 'el bloque del lote 5: ' + k0 + '–' + k1);
      ls.forEach((l, i) => { if (i >= i0 && i <= i1) return; if (((i > j0 && i < j1) || (i > k0 && i < k1)) && /\bpz(Pintar|ALaVista|Oir)\(/.test(l)) return; const cod = l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1');
        if (/\bpz(Pasada|Tablero|Tableros|OtroMes|Bandeja|LeerBandeja|Clientes|Ubicaciones|Archivos|SoltarFotos|Armar|Previos|Todos|EnCola|Pintar|ALaVista)\b/.test(cod) && !/^  M\._(in|test)\.piezas = \{/.test(l)) fuera.push(i + 1);
        if (/\bpzMorfMes\b/.test(cod) && !/if \(pzPinta && !keep && pzMorfMes\(/.test(cod)) fuera.push(i + 1);
        if (/\bpz(Pinta|Siembra|Todas|Espera)\s*(\+\+|--|=(?!=))/.test(cod) || /(\+\+|--)\s*pzPinta\b/.test(cod)) fuera.push(i + 1); });
      igual(fuera, [], 'líneas de mesa.js fuera de la pasada que la llaman o cambian su estado'); }
    for (const k of ['pzPintar', 'pzALaVista', 'pzOir']) {
      igual(usos[k].length, k === 'pzPintar' ? 5 : 4, `${k}: su definición, lo que se exporta (MESA._in.piezas y MESA._test.piezas) y su uso en el bloque del lote 4 (pzPintar, también en el del lote 5: lo que bajó la nube, D-565), y son ` + json(usos[k]));
      ok(usos[k].some(x => x.startsWith('function ' + k + '(')) && usos[k].filter(x => /^M\._(in|test)\.piezas = \{/.test(x)).length === 2, `${k}: ` + json(usos[k]));
    }
    ok(usos.pieza.length && usos.pieza.every(m => m === 'mesa.js') && usos.piezasPintar.length && usos.piezasPintar.every(m => m === 'mesa.js'), 'los ganchos de la página personal: ' + json([usos.pieza, usos.piezasPintar]));
    ok(M._in.piezas && ['oir', 'pintar', 'aLaVista'].every(k => typeof M._in.piezas[k] === 'function') && !M.piezas, 'lo que queda para el lote 4: MESA._in.piezas');
    // en marcha: lo que otra pestaña escribe y avisa no se lee ni se dibuja
    const key = M.status().key, rec = await M._in.idbGet('boards', key);
    rec.slots.find(x => x.id === 'r1').name = rec.slots.find(x => x.id === 'r1').notionName = 'Foto 3.3'; rec.savedAt = vbMas(rec.savedAt);
    await vbPon('boards', key, rec);
    const otra = new W.BroadcastChannel('mesa-feed');
    try {
      const m = await vbMuta('#mesa', () => vbLee(async () => { otra.postMessage({ t: 'piezas', id: 'otra-vb15', p: [['boards', key], ['clients', CLIENTE], ['files', null]] }); await espera(600); }));
      igual(m.r.l.filter(x => /boards|clients|files|bandejas|ubicaciones/.test(x)), [], 'leyó algo por el aviso'); igual(m.n, 0, 'dibujó algo por el aviso: ' + json(m.que));
      igual(slot('r1').name, 'Foto 1.1', 'el tablero en memoria');
    } finally { otra.close(); }
    await VP().pintar([['boards', key]]);
  });

  prueba('VB16', 'piezas.aLaVista pone al día todo lo que hay a la vista de una vez: el tablero abierto, otro mes del cliente, su bandeja y sus clientes; un tablero que no cambió no se construye otra vez; no escribe nada (D-548)', async () => {
    await fdDos(); const [a, b] = await M.addFiles([await foto('vb16a.jpg'), await foto('vb16b.jpg')]); await M.flush();
    await M._in.feedCargar(); await hasta(() => VP().enMemoria(fdO), 4000, 'la copia de octubre');
    const rN = await M._in.idbGet('boards', fdN); rN.slots.find(x => x.id === 'r1').name = rN.slots.find(x => x.id === 'r1').notionName = 'Foto 2.2'; rN.savedAt = vbMas(rN.savedAt);
    const tr = await M._in.idbGet('bandejas', CLIENTE); tr.tray = tr.tray.filter(f => f !== a); tr.at = vbMas(tr.at);
    const c = await M._in.idbGet('clients', CLIENTE); c.name = 'Cliente al volver';
    await vbCruda(['boards', 'bandejas', 'clients'], st => { st.boards.put(rN, fdN); st.bandejas.put(tr, CLIENTE); st.clients.put(c, CLIENTE); });
    const wO = q(`.fmes[data-mes="${FD_OCT}"]`), hijos = [...wO.children];
    const e = await fcContar(() => VP().aLaVista());
    vbSinEscribir(e, 'aLaVista');
    igual(slot('r1').name, 'Foto 2.2', 'el tablero abierto'); ok(/2\.2/.test(celda('r1').textContent), 'su casilla');
    igual(qa('.tray .tgrid .titem').map(x => x.dataset.file), [b], 'la bandeja');
    ok(/Cliente al volver/.test(q('.tabs .tab.on').textContent), 'la pestaña del cliente');
    ok(e.r.igual.some(x => x[0] === 'boards' && x[1] === fdO) && e.r.pintado.some(x => x[0] === 'boards' && x[1] === fdN), 'lo que dice aLaVista: ' + json(e.r));
    ok(hijos.every((n, i) => wO.children[i] === n), 'octubre, que no cambió, se dibujó otra vez');
    igual(e.r.fallo, [], 'fallos');
    c.name = NOMBRE; await M._in.idbPut('clients', CLIENTE, c); await VP().pintar([['clients', CLIENTE]]);
  });

  prueba('VB17', 'La página personal abierta: el tablero de un cliente que otra pestaña cambió y el nombre de un cliente se ven en ella sin leer todos los tableros otra vez, por su propio dibujo (D-549)', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    const key = M.status().key;
    await paginaAbierta();
    try {
      const P = M.personal._p;
      ok(P.pieza && P.piezasPintar, 'no hay ganchos de piezas en la página personal');
      const antes = P.D.boards.find(x => x.key === key); ok(antes, 'la página no tiene el tablero');
      const rec = await M._in.idbGet('boards', key); rec.slots.find(x => x.id === 'r2').name = rec.slots.find(x => x.id === 'r2').notionName = 'Foto 4.4'; rec.savedAt = vbMas(rec.savedAt);
      const c = await M._in.idbGet('clients', CLIENTE); c.name = 'Cliente en la página';
      await vbCruda(['boards', 'clients'], st => { st.boards.put(rec, key); st.clients.put(c, CLIENTE); });
      const e = await vbPinta([['boards', key], ['clients', CLIENTE]]);
      igual(e.r.l.slice().sort(), ['get boards ' + key, 'get clients ' + CLIENTE], 'lo leído'); vbSinEscribir(e, 'la página personal');
      await hasta(() => /Cliente en la página/.test(q('.pp').textContent), 3000, 'el nombre nuevo en la página');
      igual(P.D.boards.find(x => x.key === key).slots.find(x => x.id === 'r2').name, 'Foto 4.4', 'el tablero que la página tiene');
      ok(P.D.boards.find(x => x.key === key) === M._in.S, 'el tablero abierto no es el del núcleo');
      c.name = NOMBRE; await M._in.idbPut('clients', CLIENTE, c); await VP().pintar([['clients', CLIENTE]]);
    } finally { paginaCerrada(); }
  });

  prueba('VB18', 'La tira del mes anterior nunca se rehace desde Notion: con la memoria vacía (una pestaña en pausa), la pieza del mes abierto lo construye con el tablero de su mes anterior, leído solo; la tira no cambia (D-548)', async () => {
    await fdDos(); await M._in.feedCargar(); await hasta(() => VP().enMemoria(fdO), 4000, 'la copia de octubre');
    const prev0 = json(M._in.S.prev);
    ok(M._in.S.prev.length === 2 && M._in.S.prev.every(p => p.src === 'mesa'), 'la tira de octubre: ' + prev0);
    M._in.tablerosMem.soltar(); ok(!VP().enMemoria(fdO), 'la memoria no se vació');
    const rec = await M._in.idbGet('boards', fdN); rec.slots.find(x => x.id === 'r1').name = rec.slots.find(x => x.id === 'r1').notionName = 'Foto 3.3'; rec.savedAt = vbMas(rec.savedAt);
    await vbPon('boards', fdN, rec);
    const e = await vbPinta([['boards', fdN]]), out = e.r.r;
    igual([out.pintado, out.fallo], [[['boards', fdN]], []], 'lo que dice pintar');
    igual(e.r.l.slice().sort(), ['get boards ' + fdN, 'get boards ' + fdO].sort(), 'lo leído'); vbSinEscribir(e, 'la tira');
    igual(slot('r1').name, 'Foto 3.3', 'el nombre nuevo');
    igual(json(M._in.S.prev), prev0, 'la tira de octubre');
  });

  prueba('VB19', 'Un mes dibujado en el feed cuya copia no está en memoria (una pestaña en pausa): su pieza lo dibuja leyendo su registro (y, por sus enlaces, los tableros una vez como mucho), nunca el resto del cliente uno a uno; solo la casilla que cambió es un nodo nuevo (D-548)', async () => {
    await fdDos([pub(3)]); await M._in.feedCargar(); await hasta(() => VP().enMemoria(fdO) && q('.cell[data-slot="fd-o1"]'), 4000, 'octubre');
    M._in.tablerosMem.soltar();
    const o2 = q('.cell[data-slot="fd-o2"]'), wN = q(`.fmes[data-mes="${MES}"]`), hN = [...wN.children];
    const rec = await M._in.idbGet('boards', fdO), s = rec.slots.find(x => x.id === 'fd-o1'); s.name = s.notionName = 'Foto 8.8'; rec.savedAt = vbMas(rec.savedAt);
    await vbPon('boards', fdO, rec);
    const e = await vbPinta([['boards', fdO]]), out = e.r.r, l = e.r.l;
    igual([out.pintado, out.fallo], [[['boards', fdO]], []], 'lo que dice pintar');
    ok(l.includes('get boards ' + fdO) && l.filter(x => x === 'getAll boards').length <= 1 && l.every(x => x === 'get boards ' + fdO || x === 'getAll boards'), 'lo leído: ' + json(l));
    vbSinEscribir(e, 'el mes dibujado');
    ok(/8\.8/.test(q('.cell[data-slot="fd-o1"]').textContent), 'octubre no enseña el nombre nuevo');
    ok(q('.cell[data-slot="fd-o2"]') === o2, 'la otra casilla de octubre es otro nodo');
    ok(q(`.fmes[data-mes="${MES}"]`) === wN && hN.every((n, i) => wN.children[i] === n), 'noviembre cambió');
  });

  prueba('VB20', 'Un registro con otro contenido y un guardado más viejo (una importación) se pinta igual; y con algo suyo sin guardar, el tablero o el cliente abiertos que otra pestaña quitó quedan a deber, sin cerrarse ni perder lo suyo (D-548, D-550)', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    const key = M.status().key, viejo = await M._in.idbGet('boards', key);
    M._test.setNote('r1', 'lo mío, más nuevo'); await M.flush();
    const v = JSON.parse(JSON.stringify(viejo)); v.slots.find(x => x.id === 'r2').name = v.slots.find(x => x.id === 'r2').notionName = 'Foto 9.9'; v.editedAt = vbMas(v.editedAt || v.savedAt);
    await vbPon('boards', key, v);   // otro contenido, con un guardado de antes que el de aquí (la importación elige por editedAt y conserva su savedAt)
    let out = await VP().pintar([['boards', key]]);
    igual([out.pintado, out.fallo], [[['boards', key]], []], 'un registro importado, más viejo que lo de aquí');
    igual([slot('r1').note, slot('r2').name], ['', 'Foto 9.9'], 'el tablero abierto, como el registro');
    M._test.setNote('r2', 'sin guardar');
    await vbQuita('boards', key);
    out = await VP().pintar([['boards', key]]);
    igual([out.pintado, out.fuera, out.fallo], [[], [], [['boards', key]]], 'el tablero abierto quitado, con algo sin guardar');
    igual([M.status().key, slot('r2').note], [key, 'sin guardar'], 'el tablero abierto y lo suyo');
    await M.flush(); out = await VP().pintar([]);
    igual(VP().debe(), [], 'tras guardar, sigue a deber'); ok(await M._in.idbGet('boards', key), 'el tablero, guardado');
    const c = await M._in.idbGet('clients', CLIENTE);
    M._test.setNote('r1', 'otra vez sin guardar');
    await vbQuita('clients', CLIENTE);
    out = await VP().pintar([['clients', CLIENTE]]);
    igual([out.fuera, out.fallo], [[], [['clients', CLIENTE]]], 'el cliente abierto quitado, con algo sin guardar');
    igual(M.status().key, key, 'sigue abierto'); ok(M._in.CL.some(x => x.id === CLIENTE), 'su cliente');
    await vbPon('clients', CLIENTE, c); await M.flush(); out = await VP().pintar([]);
    igual(VP().debe(), [], 'el cliente, a deber');
  });

  prueba('VB21', 'piezas.aLaVista ve también un cambio que solo pone editedAt (el de una collab desde otro tablero, pushShared): mismo savedAt, otro contenido (D-548)', async () => {
    await fdDos(); await M._in.feedCargar(); await hasta(() => VP().enMemoria(fdO) && q('.cell[data-slot="fd-o1"]'), 4000, 'octubre');
    await VP().aLaVista();
    const rec = await M._in.idbGet('boards', fdO), s = rec.slots.find(x => x.id === 'fd-o1'); s.name = s.notionName = 'Foto 8.7'; rec.editedAt = vbMas(rec.editedAt || rec.savedAt);
    await vbPon('boards', fdO, rec);
    const out = await VP().aLaVista();
    ok(out.pintado.some(([n, k]) => n === 'boards' && k === fdO), 'octubre: ' + json(out.pintado));
    ok(/8\.7/.test(q('.cell[data-slot="fd-o1"]').textContent), 'octubre no enseña el nombre nuevo');
    // otro contenido sin tocar ningún sello (la importación reescribe captions así): por su pieza y a la vista
    const r2 = await M._in.idbGet('boards', fdO), s2 = r2.slots.find(x => x.id === 'fd-o2'); s2.name = s2.notionName = 'Foto 8.6';
    await vbPon('boards', fdO, r2);
    const o2 = await VP().pintar([['boards', fdO]]);
    igual(o2.pintado, [['boards', fdO]], 'sin sellos nuevos, por su pieza');
    ok(/8\.6/.test(q('.cell[data-slot="fd-o2"]').textContent), 'octubre no enseña el otro nombre nuevo');
  });

  prueba('VB22', '⌘Z nunca deshace lo que escribió otra pestaña: tras pintar su cambio en el mes abierto, la historia empieza de nuevo (D-548)', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    const key = M.status().key;
    M._test.setDate('r1', '2026-11-09T12:00:00.000+01:00'); await M.flush();   // un paso de esta pestaña
    const rec = await M._in.idbGet('boards', key); rec.slots.find(x => x.id === 'r2').name = rec.slots.find(x => x.id === 'r2').notionName = 'Foto 7.7'; rec.savedAt = vbMas(rec.savedAt);
    await vbPon('boards', key, rec);
    const out = await VP().pintar([['boards', key]]); igual(out.pintado, [['boards', key]], 'pintado');
    M._test.undo(); await espera(80);
    igual([slot('r2').name, M._in.localDay(slot('r1').date)], ['Foto 7.7', '2026-11-09'], 'tras ⌘Z');
  });

  prueba('VB23', 'Una pasada: el panel de historias se dibuja una vez como mucho; en el mes abierto, solo es nuevo el nodo de la casilla que cambió (D-548)', async () => {
    await fdDos([pub(3)]); await M._in.feedCargar(); await hasta(() => VP().enMemoria(fdO) && q('.cell[data-slot="fd-o1"]') && M.hs, 4000, 'octubre e historias.js');
    const hr = M.hs.render; let nh = 0;
    M.hs.render = (...a) => { nh++; return hr.apply(M.hs, a); };
    try {
      const c2 = celda('r2'), c3 = celda('r3');
      const rec = await M._in.idbGet('boards', fdN); rec.slots.find(x => x.id === 'r1').name = rec.slots.find(x => x.id === 'r1').notionName = 'Foto 2.9'; rec.savedAt = vbMas(rec.savedAt);
      await vbPon('boards', fdN, rec);
      await VP().pintar([['boards', fdN]]);
      ok(nh <= 1, 'el panel de historias, ' + nh + ' veces (mes abierto)');
      ok(/2\.9/.test(celda('r1').textContent), 'el nombre nuevo');
      ok(celda('r2') === c2 && celda('r3') === c3, 'las casillas que no cambiaron son otros nodos');
      nh = 0;
      const ro = await M._in.idbGet('boards', fdO), so = ro.slots.find(x => x.id === 'fd-o2'); so.name = so.notionName = 'Foto 8.2'; ro.savedAt = vbMas(ro.savedAt);
      await vbPon('boards', fdO, ro);
      await VP().pintar([['boards', fdO]]);
      ok(nh <= 1, 'el panel de historias, ' + nh + ' veces (otro mes)');
    } finally { M.hs.render = hr; }
  });

  prueba('VB24', 'Las pasadas pedidas mientras otra espera se juntan en una; la nota de la nube sin su registro (apuntarSinVersion) no avisa de ninguna pieza (D-546, D-547)', async () => {
    await tablero([pub(1)]); await M.flush();
    const key = M.status().key;
    const { l, r } = await vbLee(async () => {
      const a = VP().pintar([['boards', key]]), b = VP().pintar([['clients', CLIENTE]]), c = VP().pintar([['ubicaciones', 'ub-vb24']]);
      ok(a === b && b === c, 'tres pasadas pedidas seguidas');
      return a; });
    igual(r.fallo, [], 'la pasada');
    ok(['get boards ' + key, 'get clients ' + CLIENTE, 'get ubicaciones ub-vb24'].every(x => l.includes(x)), 'lo que leyó la pasada juntada: ' + json(l));
    const v = await vbOye(() => M._in.nubeAlmacen.apuntarSinVersion());
    igual(vbP(v), [], 'avisos de apuntarSinVersion');
    await M._in.diario.vaciar();
  });

  prueba('VB25', 'Un mes nuevo que añade otra pestaña se dibuja en el feed con su registro (sin leer los otros meses uno a uno) y sale en la cabecera (D-548)', async () => {
    await fdDos(); await M._in.feedCargar(); await hasta(() => VP().enMemoria(fdO), 4000, 'la copia de octubre');
    const dic = CLIENTE + '-2026-12', rec = JSON.parse(JSON.stringify(await M._in.idbGet('boards', fdO)));
    Object.assign(rec, { key: dic, month: '2026-12', savedAt: vbMas(rec.savedAt), editedAt: vbMas(rec.savedAt) });
    rec.slots = [{ ...fcSlot('fd-d1', '5.1', 10, '2026-12'), photos: [], note: '' }]; ['prev', 'historias', 'pasos', 'previews', 'fillers', 'pins'].forEach(k => delete rec[k]);
    await vbPon('boards', dic, rec);
    try {
      const e = await vbPinta([['boards', dic]]), out = e.r.r, l = e.r.l;
      igual([out.pintado, out.fallo], [[['boards', dic]], []], 'lo que dice pintar');
      ok(l.includes('get boards ' + dic) && l.every(x => x === 'get boards ' + dic || x === 'getAll boards') && l.filter(x => x === 'getAll boards').length <= 1, 'lo leído: ' + json(l));
      vbSinEscribir(e, 'el mes nuevo');
      await hasta(() => q('.fmes[data-mes="2026-12"] .cell[data-slot="fd-d1"]'), 3000, 'diciembre en el feed');
      ok(VP().enMemoria(dic), 'su copia');
    } finally { await M._in.idbDel('boards', dic); await VP().pintar([['boards', dic]]); }
  });

  // =====================================================================================================
  // ---- varias-ventanas · lote 1 ---- la cara de «solo mira», apagada (solomira.js, D-541 a D-545)
  // =====================================================================================================
  const vaSM = () => M._in.soloMira;
  const vaOn = (quien = 'otra ventana') => M._test.soloMira(true, { quien });
  const vaOff = () => { try { if (M._test.soloMira) M._test.soloMira(false); } catch (e) { /* */ } };
  const vaVisible = el => el.getClientRects().length > 0 && W.getComputedStyle(el).visibility !== 'hidden';
  const VA_ATR = ['data-act', 'data-vd', 'data-pp', 'data-hj', 'data-cal', 'data-co', 'data-en', 'data-web', 'data-nube', 'data-hv', 'data-hv-c', 'data-dl', 'data-dlb', 'data-campo', 'data-est', 'data-cp', 'data-ns', 'data-ml', 'data-pql', 'data-pas', 'data-a', 'data-av-ref', 'data-av-op', 'data-av-modo', 'data-av-pz', 'data-tema'];
  const vaFirma = el => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '')
    + VA_ATR.filter(a => el.hasAttribute(a)).map(a => `[${a}="${el.getAttribute(a)}"]`).join('') + (el.getAttribute('role') ? `[role=${el.getAttribute('role')}]` : '') + ' «' + (el.innerText || el.value || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 28) + '»';
  // cada control a la vista (lo que casa con «control» o lleva un atributo de acción), con lo que dice de él la guarda
  function vaControles(raiz = q('#mesa')) {
    const SM = vaSM(), sel = SM.control + ', ' + VA_ATR.map(a => `[${a}]`).join(', ');
    return [...raiz.querySelectorAll(sel)].filter(vaVisible).map(el => ({ el, f: vaFirma(el), c: SM.clasificar(el, 'clic'), d: SM.clasificar(el, 'doble'), i: SM.clasificar(el, 'intro') }));
  }
  const VA = { sin: [], n: {} };
  function vaMira(pantalla, raiz) {
    const L = vaControles(raiz); VA.n[pantalla] = L.length;
    L.forEach(x => { if (x.c === '?' || x.d === '?' || x.i === '?') VA.sin.push(pantalla + ' · ' + x.f); });
    return L;
  }
  // un clic como el del ratón: puntero, ratón y clic, en el centro del elemento
  function vaClic(el, o = {}) {
    const r = el.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, o.dx ?? 1e9), y = r.top + Math.min(r.height / 2, o.dy ?? 1e9), b = { bubbles: true, cancelable: true, composed: true, view: W, clientX: x, clientY: y, button: 0, detail: o.detail || 1, metaKey: !!o.meta };
    const pa = el.dispatchEvent(new W.PointerEvent('pointerdown', { ...b, pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: 1 }));
    el.dispatchEvent(new W.MouseEvent('mousedown', { ...b, buttons: 1 }));
    el.dispatchEvent(new W.PointerEvent('pointerup', { ...b, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
    el.dispatchEvent(new W.MouseEvent('mouseup', b));
    const c = el.dispatchEvent(new W.MouseEvent('click', b));
    return { pa, c };
  }
  const vaDoble = el => { vaClic(el); vaClic(el, { detail: 2 }); const r = el.getBoundingClientRect(); return el.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true, composed: true, view: W, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, detail: 2 })); };
  const vaMenu = el => { const r = el.getBoundingClientRect(); el.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, view: W, button: 2, clientX: r.left + Math.min(r.width / 2, 12), clientY: r.top + Math.min(r.height / 2, 12) })); };
  const vaAviso = () => q('.toasts .toast[data-msg="vv-solo-mira"]');
  const vaSinAviso = () => { const a = vaAviso(); if (a) a.remove(); };
  // lo que se escribe mientras corre `fn`: los put, add, delete y clear nativos de IndexedDB (también los que van sin
  // diario), las notas nuevas del diario y lo que sale fuera (fetch que no es GET, sendBeacon)
  async function vaEscrituras(fn) {
    const n = { idb: [], fuera: [], diario: 0 }, P = W.IDBObjectStore.prototype, C = W.IDBCursor.prototype, antes = {}, f0 = W.fetch, b0 = W.navigator.sendBeacon;
    // lo pendiente de antes (abrir un mes guarda al acabar: «ver que hoy escribe de paso») se escribe antes de mirar; después,
    // lo que un clic hubiera dejado esperando (el tablero a los 250 ms, el contexto a los 400) tiene tiempo de llegar
    await M.flush(); await espera(80);
    const d0 = (await M._in.idbAll('diario').catch(() => [])).length;
    const ojo = (proto, k, ms, alm) => ms.forEach(m => { const f = proto[m]; antes[k + m] = [proto, m, f]; proto[m] = function (...a) { const st = alm(this); if (st.transaction.db.name === 'mesa-feed') n.idb.push(m + ' ' + st.name); return f.apply(this, a); }; });
    ojo(P, 'o', ['put', 'add', 'delete', 'clear'], o => o); ojo(C, 'c', ['update', 'delete'], c => c.source.objectStore || c.source);
    W.fetch = function (u, op) { const me = String((op && op.method) || (u && u.method) || 'GET').toUpperCase(); if (me !== 'GET' && me !== 'HEAD') n.fuera.push(me + ' ' + String((u && u.url) || u).slice(0, 80)); return f0.apply(this, arguments); };
    W.navigator.sendBeacon = function (u) { n.fuera.push('beacon ' + String(u).slice(0, 80)); return b0.apply(this, arguments); };
    try { await fn(); await espera(650); }
    finally { Object.values(antes).forEach(([proto, m, f]) => { proto[m] = f; }); W.fetch = f0; W.navigator.sendBeacon = b0; }
    n.diario = (await M._in.idbAll('diario').catch(() => [])).length - d0;
    return n;
  }
  const vaNada = (n, que) => ok(!n.idb.length && !n.fuera.length && !n.diario, `${que}: se escribió ${json(n.idb.slice(0, 6))}${n.fuera.length ? ' fuera ' + json(n.fuera.slice(0, 3)) : ''}${n.diario ? ' diario +' + n.diario : ''}`);
  // la escena: un mensual con feed, bandeja, carpeta, historias, tareas, una sesión, una campaña y un cobro; un esporádico; y un cliente de solo contenido
  async function vaEscena() {
    await tablero([pub(1), pub(2, 'Carrusel'), pub(3, 'Reel'), pub(4)]); await sinTareas(); await M._test.campBorrarTodo();
    await poner('r1', [await foto('va-a.jpg')]); await poner('r2', [await foto('va-b.jpg'), await foto('va-c.jpg', 1500, 1000)]);
    const sueltas = await M.addFiles([await foto('va-d.jpg'), await foto('va-e.jpg', 1500, 1000)]);
    await M.crearCarpeta('Carpeta VA');
    M._test.setMemo('r1', 'Nota VA'); M._test.setNote('r1', 'Contexto VA');
    await hasta(() => M.cargarHistorias && M.hs, 8000, 'historias.js');
    await M.cargarHistorias([{ date: '2026-11-05T10:00:00+01:00', note: 'Historia VA' }]);
    await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp && M.entregasUI && M.descargar, 8000, 'los módulos');
    const t = await M.personal.tarea({ txt: 'Tarea VA', fecha: '2026-10-02', cliente: CLIENTE }), n = await M.personal.tarea({ tipo: 'nota', txt: 'Nota suelta VA' });
    const s = await M.sesiones._test.crear({ txt: 'Sesión VA', clase: 'fotovideo', fecha: '2026-11-06', hora: '10:00', cliente: CLIENTE });
    const esp = await epCliente('vaesp', 'Esporádico VA');
    const camp = await cnCamp();
    await M.cobros.cargar([{ id: 'vac1', cliente: CLIENTE, periodo: '2026-10', importe: 605, base: 500, iva: 21, factura: 'VA-1', emitida: '2026-10-01', vence: '2026-10-16' }]);
    await M.flush(); paginaCerrada();
    return { key: `${CLIENTE}-${MES}`, sueltas, t, n, s, esp, camp };
  }
  async function vaFin() {
    vaOff(); try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } M._in.closeDetail(); qa('.cpmenu').forEach(m => m.remove()); paginaCerrada(); relojVuelve();
    const T = M.personal && M.personal._p; if (T && T.TK && T.TK.has('vaesp')) { try { await M._in.idbDel('tareas', 'vaesp'); } catch (e) { /* */ } }
    await M._test.campBorrarTodo(); await sinTareas(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo();
  }

  // una tecla como las de verdad: keydown (y, si no se frena, keypress) y keyup; devuelve el keydown
  function vaTecla(key, o = {}) {
    const en = o.en || D.activeElement || D.body, b = { key, code: o.code ?? (key.length === 1 ? 'Key' + key.toUpperCase() : key), metaKey: !!o.meta, ctrlKey: !!o.ctrl, shiftKey: !!o.shift, altKey: !!o.alt, bubbles: true, cancelable: true, composed: true, view: W };
    const kd = new W.KeyboardEvent('keydown', b); en.dispatchEvent(kd);
    if (key.length === 1 && !o.meta && !o.ctrl) en.dispatchEvent(new W.KeyboardEvent('keypress', b));
    en.dispatchEvent(new W.KeyboardEvent('keyup', b));
    return kd;
  }
  // lo que se ve de la Mesa sin el aviso de abajo: un clic frenado no cambia nada más
  const vaFoto = () => { const c = q('#mesa').cloneNode(true); const t = c.querySelector('.toasts'); if (t) { t.textContent = ''; t.removeAttribute('style'); } return c.innerHTML; };   // the notices aren't what is seen: neither their text nor where they go (D-616: over a post's buttons)
  function vaArrastre(de, a, o = {}) {
    const r0 = de.getBoundingClientRect(), r1 = a.getBoundingClientRect(), x0 = r0.left + Math.min(r0.width / 2, 20), y0 = r0.top + Math.min(r0.height / 2, 20), x1 = r1.left + r1.width / 2, y1 = r1.top + r1.height / 2;
    const P = (ty, el, x, y, bs) => el.dispatchEvent(new W.PointerEvent(ty, { bubbles: true, cancelable: true, composed: true, view: W, clientX: x, clientY: y, button: 0, buttons: bs, pointerId: 7, pointerType: 'mouse', isPrimary: true }));
    const Mo = (ty, el, x, y, bs) => el.dispatchEvent(new W.MouseEvent(ty, { bubbles: true, cancelable: true, composed: true, view: W, clientX: x, clientY: y, button: 0, buttons: bs }));
    P('pointerdown', de, x0, y0, 1); Mo('mousedown', de, x0, y0, 1);
    for (let i = 1; i <= 8; i++) { const x = x0 + (x1 - x0) * i / 8, y = y0 + (y1 - y0) * i / 8, t = D.elementFromPoint(x, y) || D.documentElement; P('pointermove', t, x, y, 1); Mo('mousemove', t, x, y, 1); }
    const t = D.elementFromPoint(x1, y1) || a; P('pointerup', t, x1, y1, 0); Mo('mouseup', t, x1, y1, 0);
    t.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: W, clientX: x1, clientY: y1, button: 0 }));
  }
  const vaQuieto = () => !q('.pdghost') && !q('.cghost') && !q('.hv-ghost') && !q('#mesa').classList.contains('grabbing') && !q('#mesa').classList.contains('calmv') && !q('.dragging') && !q('.cmoving');

  prueba('VA1', 'El modo «solo mira» (D-541): MESA._in.soloMira con poner, activo y alUsarAqui (vacía); apagado no frena nada; encendido frena lo que cambia y apagarlo lo deja como estaba; «Usar aquí», el de la cabecera y el del aviso, llaman a alUsarAqui', async () => {
    const E = await vaEscena();
    try {
      await M.open(E.key); await hasta(() => q('.feed .cell[data-slot="r2"]'), 4000, 'el tablero');
      const SM = vaSM(); ok(SM && /^1\.\d+$/.test(SM.version), 'sin MESA._in.soloMira 1.x');   // 1.1 desde el lote 3 (D-555): «Visto» de la nube, «cambiar»
      SM.olvidar();   // desde el lote 4 (D-558) otras pruebas miran de verdad: lo que frenó entonces no cuenta aquí
      igual([(W.MESA_CARGA || {}).solomira, SM.activo(), SM.alUsarAqui, typeof SM.poner, typeof M._test.soloMira], ['ok', false, null, 'function', 'function'], 'apagado al abrir (con el turno, sin «Usar aquí»)');
      // apagado, lo que cambia cambia: «Quitar» quita la foto de la publicación
      vaClic(q('.feed .cell[data-slot="r2"]')); await hasta(() => q('.detail:not([hidden]) [data-act="unpick"]'), 3000, '«Quitar»');
      const f0 = slot('r2').photos.slice(); vaClic(q('.detail:not([hidden]) [data-act="unpick"]')); await hasta(() => slot('r2').photos.length === f0.length - 1, 3000, '«Quitar»');
      ok(slot('r2').photos.length === f0.length - 1, 'apagado, «Quitar» no quitó: ' + json(slot('r2').photos));
      M._test.undo(); await hasta(() => slot('r2').photos.length === f0.length, 3000, '⌘Z'); igual(slot('r2').photos, f0, 'el ⌘Z no la devolvió'); igual(SM.frenados(), [], 'apagado, la guarda frenó algo');
      // encendido: no quita, avisa y lo apunta
      igual(vaOn(), true, 'poner(true) no dice que mira'); ok(SM.activo(), 'activo() no lo dice');
      vaSinAviso(); vaClic(q('.detail:not([hidden]) [data-act="unpick"]')); await espera(80);
      igual(slot('r2').photos, f0, 'encendido, «Quitar» quitó'); ok(vaAviso(), 'sin el aviso');
      igual(vaAviso().querySelector('span').textContent, 'Esta ventana solo mira: la Mesa se está usando en otra.', 'el texto del aviso');
      igual(vaAviso().querySelector('button').textContent, 'Usar aquí', 'el botón del aviso');
      ok(SM.frenados().some(x => x.v === 'cambiar' && /unpick/.test(x.f)), 'no lo apuntó: ' + json(SM.frenados()));
      // «Usar aquí» sin función: nada (el lote 4 la pone); con ella, la llaman el de la cabecera y el del aviso
      vaClic(q('.appbar .vv-usar')); ok(SM.activo(), '«Usar aquí» sin función hizo algo');
      let n = 0; SM.alUsarAqui = () => { n++; };
      vaClic(q('.appbar .vv-usar')); igual(n, 1, 'el de la cabecera');
      vaAviso().querySelector('button').click(); igual(n, 2, 'el del aviso'); ok(!vaAviso(), 'el aviso se queda tras pulsar «Usar aquí»');
      SM.alUsarAqui = null;
      // apagado otra vez: todo como antes
      igual(M._test.soloMira(false), false, 'poner(false)'); ok(!SM.activo(), 'sigue activo');
      ok(!q('.vv-est') && !D.getElementById('mesa-solomira-css') && !q('#mesa').classList.contains('vv-mira'), 'quedó algo suyo al apagar');
      vaClic(q('.detail:not([hidden]) [data-act="unpick"]')); await hasta(() => slot('r2').photos.length === f0.length - 1, 3000, '«Quitar»'); ok(slot('r2').photos.length === f0.length - 1, 'apagado otra vez, «Quitar» no quitó');
      M._test.undo(); await espera(80);
    } finally { await vaFin(); }
  });

  prueba('VA2', 'La guarda de «solo mira» (D-542): en cada pantalla, cada control a la vista está clasificado («ver», «cambiar» o un campo); uno nuevo sin clasificar hace fallar la prueba', async () => {
    const E = await vaEscena(); VA.sin = []; VA.n = {};
    try {
      await M.open(E.key); await hasta(() => q('.feed .cell[data-slot="r1"] img, .feed .cell[data-slot="r1"]'), 4000, 'el tablero');
      await hasta(() => q('.side > .cal .chip[data-slot]'), 6000, 'el calendario');
      vaOn();
      ok(vaSM().activo(), 'el modo no se enciende');
      vaMira('tablero');
      // la ventana de una publicación
      vaClic(q('.feed .cell[data-slot="r2"]')); await hasta(() => q('.detail:not([hidden]) .card.post'), 3000, 'la ventana de la publicación');
      await espera(150); vaMira('publicación', q('.detail')); M._in.closeDetail();
      // una foto de la bandeja en grande y una carpeta
      const ti = q('.tray .titem[data-file]'); ok(ti, 'sin fotos en la bandeja'); vaClic(ti); await hasta(() => dialogo(), 3000, 'la foto en grande'); vaMira('foto en grande', q('.detail')); M._in.closeDetail();
      const car = q('.tray .tcarpeta[data-id]'); ok(car, 'sin carpeta'); vaClic(car); await espera(200); vaMira('carpeta', q('.tray'));
      // el menú del símbolo, el del feed, el de la bandeja y el del calendario
      const m1 = mcAbrir(); ok(m1, 'el menú del símbolo no se abre'); vaMira('menú del símbolo', m1); mcCerrar(); await espera(60);
      vaMenu(q('.feed .cell[data-slot="r1"]')); await espera(80); if (q('.cpmenu')) { vaMira('menú del feed', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); }
      vaMenu(q('.tray .titem[data-file]') || q('.tray')); await espera(80); ok(q('.cpmenu'), 'el menú de la bandeja no se abre'); vaMira('menú de la bandeja', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); qa('.cpmenu').forEach(x => x.remove());
      vaMenu(q('.side > .cal .chip[data-slot]')); await espera(80); if (q('.cpmenu')) { vaMira('menú del calendario (chip)', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); } qa('.cpmenu').forEach(x => x.remove());
      const dia = qa('.side > .cal .cday[data-day]').find(d => !d.querySelector('.chip') && !d.classList.contains('off')); if (dia) { vaMenu(dia); await espera(80); if (q('.cpmenu')) vaMira('menú del calendario (día)', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); } qa('.cpmenu').forEach(x => x.remove());
      // «Revisar», «Descargar» y los avisos del calendario
      M.revisar.ver(); await hasta(() => dialogo(), 6000, 'la revisión'); vaMira('Revisar', q('.detail')); M._in.closeDetail();   // al día a propósito: sin el botón (D-572), su diálogo
      // historias
      const hv = q('[data-hv="ver"][data-v="1"]'); ok(hv, 'sin «Historias»'); vaClic(hv); await hasta(() => q('.main > section.hv .hv-card[data-h]'), 4000, 'las historias'); vaMira('historias', q('.main'));
      vaClic(q('.main > section.hv .hv-card[data-h]')); await hasta(() => dialogo(), 3000, 'la ventana de la historia'); await espera(120); vaMira('historia', q('.detail')); M._in.closeDetail();
      vaClic(q('[data-hv="ver"][data-v="0"]')); await espera(120);
      // «Vista cliente»
      const tg = q('.bar .clientToggle'); vaClic(tg); await hasta(() => q('#mesa').classList.contains('client'), 3000, '«Vista cliente»'); await espera(200); vaMira('vista cliente');
      vaClic(q('.feed .cell[data-slot="r2"]')); await hasta(() => dialogo(), 3000, 'la publicación en «Vista cliente»'); await espera(120); vaMira('vista cliente · publicación', q('.detail')); M._in.closeDetail();
      vaClic(q('.bar .clientToggle')); await hasta(() => !q('#mesa').classList.contains('client'), 3000, 'salir de «Vista cliente»');
      // la página personal: tareas, notas, una tarjeta, la hoja de una sesión
      vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal'); await M.personal.render(); await espera(80);
      const plg = q('.pp [data-pp="plegar"][data-p="tareas"]'); if (plg && !q(`.pp [data-tid="${E.t.id}"]`)) { vaClic(plg); await M.personal.render(); await espera(80); }
      vaMira('página personal', q('.pp'));
      vaClic(q('.pp [data-pp="pt-tar"]')); await hasta(() => q('.pt-v[data-t="tareas"]'), 3000, 'la ventana de tareas'); await espera(260);   // al día a propósito (D-938): Semana y Mes, en su ventana, con su filtro
      for (const v of ['semana', 'mes']) { vaClic(q(`.pt-v [data-pp="tvista"][data-v="${v}"]`)); await M.personal.render(); await espera(60); vaMira('tareas · ' + v, q('.pt-ven')); }
      vaClic(q('.pt-v [data-pp="pt-vfil"]')); await hasta(() => q('.pt-fil'), 3000, 'el filtro'); vaMira('tareas · filtro', q('.pt-fil')); M.personal._p.EXT.portada.globo.cerrar(); vaClic(q('.pt-v .pt-vx')); await M.personal.render(); await espera(200);
      const fila = q(`.pp [data-tid="${E.t.id}"]`); ok(fila, 'sin la fila de la tarea'); vaMenu(fila); await espera(80); if (q('.cpmenu')) { vaMira('menú de una tarea', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); } qa('.cpmenu').forEach(x => x.remove());
      vaClic(fila.querySelector('.pp-tx, .pp-tt') || fila); await hasta(() => ppCard(), 3000, 'la tarjeta de la tarea'); await espera(120); vaMira('tarjeta de una tarea', q('.pp-ov')); M.personal._p.cerrarCard(true); await espera(80);
      M.personal._p.abrirCard(E.s.id); await hasta(() => seHoja(), 3000, 'la hoja de la sesión'); await espera(200); vaMira('hoja de una sesión', q('.pp-ov'));
      for (const b of qa('.pp-ov [data-hj="ap-mas"], .pp-ov [data-hj="it-asa"]').slice(0, 2)) { vaClic(b); await espera(80); if (q('.cpmenu')) { vaMira('menú de la hoja', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); } qa('.cpmenu').forEach(x => x.remove()); }
      M.personal._p.cerrarCard(true); await espera(80);
      // un esporádico y su página
      vaClic(q('[data-pp="cvista"][data-v="esporadicos"]')); await espera(80); await M.personal.render();
      vaMira('esporádicos', q('.pp'));
      vaClic(q(`[data-pp="esp"][data-id="vaesp"]`)); await hasta(() => q('.pp .pp-ep[data-esp="vaesp"]'), 3000, 'la página del esporádico'); await espera(200); vaMira('página de un esporádico', q('.pp'));
      { const b = q('.pp-ep [data-pp="ep-mas"]'); if (b) { vaClic(b); await espera(80); if (q('.cpmenu')) vaMira('menú del esporádico', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); qa('.cpmenu').forEach(x => x.remove()); } }
      vaClic(q('.pp-ep [data-pp="ep-volver"]')); await espera(80); await M.personal.render();
      // una campaña
      await cnAbre(E.camp); await espera(200); vaMira('página de una campaña', q('.pp'));
      { const a = q('.pp-ep.cmp [data-acc]'); if (a) { vaMenu(a); await espera(80); if (q('.cpmenu')) vaMira('menú de una acción', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); qa('.cpmenu').forEach(x => x.remove()); } }
      { const a = q('.pp-ep.cmp [data-pp="cmp-ap"]'); if (a) { vaMenu(a); await espera(80); if (q('.cpmenu')) vaMira('menú de un apartado', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); qa('.cpmenu').forEach(x => x.remove()); } }
      { const b = q('.pp-ep.cmp [data-pp="cmp-mas"]'); if (b) { vaClic(b); await espera(80); if (q('.cpmenu')) vaMira('menú de la campaña', q('.cpmenu')); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); qa('.cpmenu').forEach(x => x.remove()); } }
      // la tarjeta de una nota y la ventana «Aviso» (se abre apagado: encendido, su fila no la abre)
      M.personal._p.abrirCard(E.n.id); await hasta(() => ppCard(), 3000, 'la tarjeta de la nota'); await espera(120); vaMira('tarjeta de una nota', q('.pp-ov'));
      M.personal._p.cerrarCard(true); await espera(80); M.personal._p.abrirCard(E.t.id); await hasta(() => ppCard(), 3000, 'la tarjeta de la tarea');
      vaOff(); { const f = q('.pp-ov .av-fila'); ok(f, 'sin la fila «Aviso» en la tarjeta'); f.click(); } await hasta(() => q('.av-pop'), 3000, 'la ventana «Aviso»'); vaOn();
      vaMira('ventana «Aviso»', q('.av-pop')); vaOff(); M.avisosUI.cerrar(false); vaOn();
      M.personal._p.cerrarCard(true); await espera(80); paginaCerrada(); await espera(80);
      // la ventana del día y los avisos del calendario (las publicaciones, ya vencidas)
      await M.open(E.key); await hasta(() => q('.side > .cal .cday[data-day="2026-11-06"]'), 4000, 'el calendario de noviembre');
      vaClic(q('.side > .cal .cday[data-day="2026-11-06"]')); await hasta(() => q('.dv'), 3000, 'la ventana del día'); await espera(80); vaMira('ventana del día', q('.dv')); M.diaVentana.cerrar(); await espera(60);
      vaOff(); relojEn('2026-11-10T10:00:00+01:00'); M._test.vencRevisar(false); await espera(80); M._in.render(); vaOn();
      const vb = await hasta(() => q('.side > .cal [data-cal="venc"]'), 4000, '«N avisos» en el calendario'); vaClic(vb); await hasta(() => q('.detail[data-dlg="venc"]:not([hidden])'), 3000, 'la ventana de los avisos');
      vaMira('avisos del calendario', q('.detail')); M._in.closeDetail();
      // un cliente de solo contenido
      vaOff(); await M.updateClient(CLIENTE, { servicio: 'contenido', entregasDia: 5, cycleDay: 1 }); M._in.render();
      await hasta(() => q('.main > .cont .cont-izq .en-h'), 8000, 'la página de solo contenido');
      q('.cont-izq [data-en="nueva"]').click(); await hasta(() => q('.cont-izq .en-ed'), 3000, 'una entrega abierta'); await espera(80); vaOn();
      vaMira('solo contenido', q('.main'));
      ok(Object.keys(VA.n).length >= 20, 'pantallas recorridas: ' + json(VA.n));
      igual(VA.sin, [], 'controles sin clasificar');
      // uno nuevo, de mentira: sin clasificar
      const falso = D.createElement('button'); falso.type = 'button'; falso.className = 'va-nuevo'; falso.textContent = 'Nuevo de mentira'; q('.main').append(falso);
      igual(vaSM().clasificar(falso), '?', 'un control nuevo');
      ok(vaControles(q('.main')).some(x => x.el === falso && x.c === '?'), 'el recorrido no lo ve');
      vaSM().olvidar(); vaSinAviso(); const n = { v: 0 }; falso.addEventListener('click', () => { n.v++; }); vaClic(falso);
      ok(n.v === 0 && !vaAviso() && vaSM().frenados().some(x => x.v === '?' && /va-nuevo/.test(x.f)), 'un control sin clasificar se frena sin aviso: ' + json([n.v, !!vaAviso(), vaSM().frenados()]));
      falso.remove();
    } finally { await vaFin(); }
  });

  prueba('VA3', '«Cambiar» con el modo encendido (D-542): en cada pantalla, cada control que cambia, pulsado (o con doble clic), no escribe nada (cero put/delete nativos, diario sin notas nuevas, nada fuera), no cambia lo que se ve, no abre ni cierra nada, no deja un paso de ⌘Z y saca el aviso; «ver» hace lo suyo', async () => {
    const E = await vaEscena(); const malos = [];
    try {
      await M.open(E.key); await hasta(() => q('.side > .cal .chip[data-slot]'), 6000, 'el calendario');
      vaOn(); vaSM().olvidar();
      // todos los «cambiar» de una pantalla: uno a uno, con lo que se ve, el ⌘Z y las escrituras vigilados
      const pulsa = async (pantalla, raiz) => {
        const L = vaControles(raiz()).filter(x => (x.c === 'cambiar' || x.d === 'cambiar') && x.c !== 'campo');
        ok(L.length, 'sin nada que cambie en ' + pantalla);
        const n = await vaEscrituras(async () => {
          for (const x of L) {
            if (!x.el.isConnected || !vaVisible(x.el)) continue;
            if (x.c !== 'cambiar') { vaClic(x.el); vaClic(x.el, { detail: 2 }); await espera(40); if (!x.el.isConnected) continue; }   // sus clics son de mirar: lo que se mide es el doble clic
            vaSinAviso(); vaSM().olvidar(); const h0 = json(M._test.hist()), v0 = vaFoto(), a0 = D.activeElement;
            if (x.c === 'cambiar') vaClic(x.el); else { const r = x.el.getBoundingClientRect(); x.el.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true, composed: true, view: W, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, detail: 2 })); }
            const que = pantalla + ' · ' + x.f;
            if (!vaAviso()) malos.push('sin aviso: ' + que);
            if (!vaSM().frenados().length) malos.push('sin frenar: ' + que);
            if (json(M._test.hist()) !== h0) malos.push('paso de ⌘Z: ' + que);
            if (vaFoto() !== v0) malos.push('cambió lo que se ve: ' + que);
            if (D.activeElement !== a0) malos.push('se llevó el foco: ' + que);
            if (M.controles && M.controles.abierto && M.controles.abierto()) { malos.push('abrió un desplegable: ' + que); M.controles.cerrar(); }
          }
        });
        if (n.idb.length || n.fuera.length || n.diario) malos.push(`${pantalla}: escribió ${json(n.idb.slice(0, 5))} ${json(n.fuera.slice(0, 3))} diario +${n.diario}`);
        return L.length;
      };
      const cuenta = {};
      cuenta.tablero = await pulsa('tablero', () => q('#mesa'));
      vaClic(q('.feed .cell[data-slot="r2"]')); await hasta(() => q('.detail:not([hidden]) .card.post'), 3000, 'la publicación'); await espera(120);
      cuenta.publicacion = await pulsa('publicación', () => q('.detail'));
      M._in.closeDetail(); await espera(60);
      // un menú abierto: pulsar lo que cambia no lo cierra
      vaMenu(q('.tray .titem[data-file]')); await hasta(() => q('.cpmenu'), 2000, 'el menú de la bandeja');
      cuenta.menuBandeja = await pulsa('menú de la bandeja', () => q('.cpmenu')); ok(q('.cpmenu'), 'un clic frenado cerró el menú');
      tecla('Escape', { en: D.activeElement || D.body }); await espera(60); qa('.cpmenu').forEach(x => x.remove());
      const m1 = mcAbrir(); cuenta.menuSimbolo = await pulsa('menú del símbolo', () => q('.cpmenu')); ok(q('.cpmenu.cp-copias'), 'cerró el menú del símbolo'); mcCerrar(); await espera(60);
      vaClic(q('[data-hv="ver"][data-v="1"]')); await hasta(() => q('.main > section.hv .hv-card[data-h]'), 4000, 'las historias');
      cuenta.historias = await pulsa('historias', () => q('.main'));
      vaClic(q('.main > section.hv .hv-card[data-h]')); await hasta(() => dialogo(), 3000, 'la historia'); await espera(100);
      cuenta.historia = await pulsa('historia', () => q('.detail')); M._in.closeDetail();
      vaClic(q('[data-hv="ver"][data-v="0"]')); await espera(100);
      // la página personal, una tarjeta, la hoja de una sesión, un esporádico y una campaña
      vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal'); await M.personal.render();
      const plg = q('.pp [data-pp="plegar"][data-p="tareas"]'); if (plg && !q(`.pp [data-tid="${E.t.id}"]`)) { vaClic(plg); await M.personal.render(); await espera(60); }
      cuenta.personal = await pulsa('página personal', () => q('.pp'));
      vaClic(q(`.pp [data-tid="${E.t.id}"] .pp-tt`) || q(`.pp [data-tid="${E.t.id}"]`)); await hasta(() => ppCard(), 3000, 'la tarjeta'); await espera(100);
      cuenta.tarjeta = await pulsa('tarjeta de una tarea', () => q('.pp-ov')); M.personal._p.cerrarCard(true); await espera(80);
      M.personal._p.abrirCard(E.s.id); await hasta(() => seHoja(), 3000, 'la hoja'); await espera(150);
      cuenta.hoja = await pulsa('hoja de una sesión', () => q('.pp-ov')); M.personal._p.cerrarCard(true); await espera(80);
      vaClic(q('[data-pp="cvista"][data-v="esporadicos"]')); await M.personal.render(); vaClic(q('[data-pp="esp"][data-id="vaesp"]')); await hasta(() => q('.pp .pp-ep[data-esp="vaesp"]'), 3000, 'el esporádico'); await espera(150);
      cuenta.esporadico = await pulsa('página de un esporádico', () => q('.pp'));
      vaClic(q('.pp-ep [data-pp="ep-volver"]')); await M.personal.render();
      await cnAbre(E.camp); await espera(150); cuenta.campana = await pulsa('página de una campaña', () => q('.pp'));
      paginaCerrada(); await espera(60);
      igual(malos, [], 'lo que no se frenó del todo');
      // «ver» hace lo suyo (y estos tampoco escriben)
      const nv = await vaEscrituras(async () => {
        vaClic(q('.side > .cal [data-cal="fold"]')); await hasta(() => q('.side > .cal.fold'), 3000, 'plegarlo'); ok(q('.side > .cal.fold'), '«Calendario» no se plegó');
        vaClic(q('.side > .cal [data-cal="fold"]')); await hasta(() => !q('.side > .cal.fold'), 3000, 'desplegarlo'); ok(!q('.side > .cal.fold'), '«Calendario» no se desplegó');
        vaClic(q('[data-act="tfil"]:not(.on)')); await espera(60); ok(qa('[data-act="tfil"].on').length === 1, 'el filtro de la bandeja');
        vaClic(q('[data-hv="ver"][data-v="1"]')); await hasta(() => M.hs.activo(), 3000, '«Historias»'); ok(M.hs.activo(), '«Historias» no se abrió'); vaClic(q('[data-hv="ver"][data-v="0"]')); await hasta(() => !M.hs.activo(), 3000, '«Feed»'); ok(!M.hs.activo(), '«Feed» no volvió');
        vaClic(q('.feed .cell[data-slot="r2"]')); await hasta(() => q('.detail:not([hidden]) .card.post'), 3000, 'abrir para mirar');
        vaTecla('ArrowRight'); await hasta(() => M._test.cur().idx === 1, 3000, 'la foto siguiente'); igual(M._test.cur().idx, 1, 'la flecha del visor'); vaTecla('Escape'); await hasta(() => !dialogo(), 3000, 'cerrar con Esc'); ok(!dialogo(), 'Esc no cerró');
      });
      vaNada(nv, '«ver»');
      ok(Object.values(cuenta).reduce((a, b) => a + b, 0) >= 100, 'pocos controles pulsados: ' + json(cuenta));
    } finally { await vaFin(); }
  });

  prueba('VA4', 'Los campos con el modo encendido (D-543): al entrar el foco (o el que ya lo tenía) quedan en solo lectura y una nota sin contenteditable; teclear, pegar, cortar, beforeinput y soltar texto se cancelan; seleccionar y ⌘C pasan; un filtro de mirar sigue escribiendo; al apagar, todo vuelve', async () => {
    const E = await vaEscena();
    try {
      await M.open(E.key);
      vaClic(q('.feed .cell[data-slot="r1"]')); await hasta(() => q('.detail:not([hidden]) textarea.note'), 3000, 'el contexto');
      const ta = q('.detail:not([hidden]) textarea.note'); ta.focus(); ta.setSelectionRange(0, 3);   // el que ya tiene el foco al encender
      const v0 = ta.value; vaOn();
      ok(ta.readOnly, 'el campo con el foco no quedó en solo lectura');
      const otro = qa('.detail:not([hidden]) textarea, .detail:not([hidden]) input[type="text"], .detail:not([hidden]) input.mx-in').find(x => x !== ta && vaVisible(x)); ok(otro, 'sin otro campo a la vista');
      otro.focus(); otro.dispatchEvent(new W.FocusEvent('focusin', { bubbles: true }));   // Chrome sin ventana no lanza focusin con focus() (como focusout, FL4)
      ok(D.activeElement === otro && otro.readOnly, 'el que coge el foco después, tampoco: ' + vaFirma(otro));
      // pulsar un campo de texto: en solo lectura antes de que el clic le dé el foco (la fecha y la hora propias ni lo cogen: no se abren)
      const tercero = qa('.detail:not([hidden]) textarea, .detail:not([hidden]) input[type="text"]:not(.mx-in)').find(x => x !== ta && x !== otro && vaVisible(x) && !x.readOnly);
      ok(tercero, 'sin un tercer campo'); vaClic(tercero); ok(tercero.readOnly, 'pulsar un campo no lo deja en solo lectura: ' + vaFirma(tercero));
      const fh = q('.detail:not([hidden]) .mx-f .mx-in'); if (fh) { const a0 = D.activeElement; vaClic(fh); ok(D.activeElement === a0 && !M.controles.abierto(), 'la fecha propia cogió el foco o se abrió'); }
      ta.focus();
      const bi = new W.InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: 'x' }); ta.dispatchEvent(bi); ok(bi.defaultPrevented, 'beforeinput no se cancela');
      const dt = new W.DataTransfer(); dt.setData('text/plain', 'pegado');
      const pe = new W.ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }); ta.dispatchEvent(pe); ok(pe.defaultPrevented, 'pegar no se cancela');
      const cu = new W.ClipboardEvent('cut', { bubbles: true, cancelable: true, clipboardData: new W.DataTransfer() }); ta.dispatchEvent(cu); ok(cu.defaultPrevented, 'cortar no se cancela');
      const dr = new W.DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }); ta.dispatchEvent(dr); ok(dr.defaultPrevented, 'soltar texto no se cancela');
      vaSinAviso(); const k = vaTecla('a', { en: ta }); ok(k.defaultPrevented, 'una letra no se frena'); ok(vaAviso(), 'teclear no avisa');
      ok(vaTecla('Backspace', { en: ta }).defaultPrevented && vaTecla('Enter', { en: ta }).defaultPrevented, 'Retroceso o Intro pasan');
      ok(!vaTecla('c', { en: ta, meta: true }).defaultPrevented && !vaTecla('a', { en: ta, meta: true }).defaultPrevented, '⌘C o ⌘A se frenan');
      ok(!vaTecla('ArrowLeft', { en: ta }).defaultPrevented && !vaTecla('Tab', { en: ta }).defaultPrevented, 'mover el cursor o Tab se frenan');
      igual(ta.value, v0, 'el campo cambió');
      M._in.closeDetail(); await espera(60);
      // una nota de la página personal que se estaba escribiendo: sin contenteditable mientras se mira
      vaOff(); vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal');
      M.personal._p.abrirCard(E.n.id); await hasta(() => ppCard(), 3000, 'la tarjeta de la nota');
      const cn = q('.pp-ov [data-pp="cn"]'); vaClic(cn); const ed = await hasta(() => q('.pp-ov [contenteditable="true"], .pp-ov [contenteditable=""], .pp-ov [contenteditable="plaintext-only"]'), 3000, 'la nota escribiéndose');
      const ce0 = ed.getAttribute('contenteditable'); ed.focus(); vaOn();
      igual(ed.getAttribute('contenteditable'), 'false', 'la nota sigue editable');
      const bi2 = new W.InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: 'x' }); ed.dispatchEvent(bi2); ok(bi2.defaultPrevented, 'beforeinput en la nota');
      vaOff(); igual(ed.getAttribute('contenteditable'), ce0, 'al apagar no vuelve a ser editable');
      M.personal._p.cerrarCard(true); await espera(80);
      // un campo de mirar (el del día de «Descargar»… o cualquiera de la tabla con «ver») sigue escribiendo
      vaOn(); const busca = D.createElement('input'); busca.type = 'search'; busca.setAttribute('data-dl', 'busca'); q('.pp').append(busca); busca.focus();
      ok(!busca.readOnly && !vaTecla('a', { en: busca }).defaultPrevented, 'un campo de mirar no deja escribir'); busca.remove();
      paginaCerrada();
      // al apagar, los campos vuelven
      vaOff(); vaClic(q('.feed .cell[data-slot="r1"]')); await hasta(() => q('.detail:not([hidden]) textarea.note'), 3000, 'el contexto otra vez');
      ok(!q('.detail:not([hidden]) textarea.note').readOnly, 'al apagar sigue en solo lectura');
    } finally { await vaFin(); }
  });

  prueba('VA5', 'Arrastres con el modo encendido (D-542): una foto de la bandeja a una casilla, una casilla a otra y una publicación del calendario a otro día no empiezan (sin fantasma, nada cambia ni se escribe, aviso); apagado sí; ningún dragstart; un archivo soltado desde el Finder no entra ni se lo lleva el navegador', async () => {
    const E = await vaEscena();
    try {
      await M.open(E.key); await hasta(() => q('.side > .cal .chip[data-slot="r1"]') && q('.tray .titem[data-file]'), 6000, 'el tablero');
      const foto = () => q(`.tray .titem[data-file="${E.sueltas[0]}"]`);
      // apagado, los tres gestos funcionan (la prueba no es de mentira)
      vaArrastre(foto(), q('.feed .cell[data-slot="r4"]')); await hasta(() => slot('r4').photos.includes(E.sueltas[0]), 3000, 'la foto en su casilla');
      ok(slot('r4').photos.includes(E.sueltas[0]), 'apagado, la foto no llegó a la casilla'); M._test.undo(); await hasta(() => !slot('r4').photos.includes(E.sueltas[0]), 3000, '⌘Z'); ok(!slot('r4').photos.includes(E.sueltas[0]), 'el ⌘Z no la quitó');
      const d0 = slot('r1').date;
      vaArrastre(q('.side > .cal .chip[data-slot="r1"]'), q('.side > .cal .cday[data-day="2026-11-12"]')); await hasta(() => slot('r1').date.slice(0, 10) === '2026-11-12', 3000, 'el día nuevo');
      ok(slot('r1').date.slice(0, 10) === '2026-11-12', 'apagado, el calendario no movió la publicación: ' + slot('r1').date); M._test.undo(); await hasta(() => slot('r1').date === d0, 3000, '⌘Z'); igual(slot('r1').date, d0, 'el ⌘Z no la devolvió');
      ok(vaQuieto(), 'quedó un arrastre a medias apagado');
      // encendido: ninguno empieza
      vaOn();
      const ord0 = M.board().slots.map(x => x.id + ':' + x.photos.join(',') + ':' + x.date).join('|');
      const n = await vaEscrituras(async () => {
        vaSinAviso(); vaArrastre(foto(), q('.feed .cell[data-slot="r4"]')); await espera(120); ok(vaAviso(), 'la foto: sin aviso'); ok(vaQuieto(), 'la foto: arrastre a medias');
        vaSinAviso(); vaArrastre(q('.feed .cell[data-slot="r1"]'), q('.feed .cell[data-slot="r3"]')); await espera(120); ok(vaAviso(), 'la casilla: sin aviso'); ok(vaQuieto(), 'la casilla: arrastre a medias'); ok(!dialogo(), 'soltar la casilla abrió su ventana');
        vaSinAviso(); vaArrastre(q('.side > .cal .chip[data-slot="r1"]'), q('.side > .cal .cday[data-day="2026-11-12"]')); await espera(120); ok(vaAviso(), 'el calendario: sin aviso'); ok(vaQuieto(), 'el calendario: arrastre a medias');
        const ds = new W.DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: new W.DataTransfer() }); q('.feed .cell[data-slot="r1"]').dispatchEvent(ds); ok(ds.defaultPrevented, 'un dragstart empieza');
        const dt = new W.DataTransfer(); dt.items.add(new W.File([FOTOS['va-a.jpg'] || new W.Blob(['x'])], 'finder.jpg', { type: 'image/jpeg' }));
        for (const [ty, en] of [['dragenter', q('.tray')], ['dragover', q('.tray')], ['drop', q('.tray')], ['dragover', q('.feed .cell[data-slot="r4"]')], ['drop', q('.feed .cell[data-slot="r4"]')]]) {
          const ev = new W.DragEvent(ty, { bubbles: true, cancelable: true, dataTransfer: dt }); en.dispatchEvent(ev);
          if (ty !== 'dragenter') ok(ev.defaultPrevented, `un archivo: ${ty} sin cancelar (el navegador lo abriría)`);
        }
        await espera(400);
      });
      vaNada(n, 'los arrastres');
      igual(M.board().slots.map(x => x.id + ':' + x.photos.join(',') + ':' + x.date).join('|'), ord0, 'algo se movió');
      ok(!M.board().tray.some(f => /finder/.test(String(f))) && !(await M._in.idbAll('files')).some(f => /finder/.test(f.name || '')), 'el archivo soltado entró');
      // y apagado de nuevo, la foto vuelve a llegar
      vaOff(); vaArrastre(foto(), q('.feed .cell[data-slot="r4"]')); await hasta(() => slot('r4').photos.includes(E.sueltas[0]), 3000, 'la foto en su casilla'); ok(slot('r4').photos.includes(E.sueltas[0]), 'apagado otra vez, no llegó'); M._test.undo(); await hasta(() => !slot('r4').photos.includes(E.sueltas[0]), 3000, '⌘Z');
    } finally { await vaFin(); }
  });

  prueba('VA6', 'El estado en la cabecera (D-544): hermano de .nubest sin tocarlo; el ojo, «Mirando · en uso en otra ventana», con su dispositivo o solo «Mirando»; «Usar aquí» con la forma de «Revisar»; lo de detrás de «Mirando» cede antes que las pestañas; estrecho, el ojo y el botón; la nube solo calla cuando dice que todo va bien; el estado de guardar, como siempre (también «Cargando…»); la región viva, solo el texto; nada en «Vista cliente»; el aviso no se apila', async () => {
    await tablero([pub(1), pub(2)]);
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      const nb = q('.appbar .nubest'), nb0 = nb.outerHTML;
      vaOn('otra ventana');
      const e = q('.appbar .vv-est'); ok(e, 'sin el estado');
      ok(e.previousElementSibling === nb && nb.outerHTML === nb0 && !nb.contains(e), 'no va justo detrás de .nubest o lo tocó');
      igual([e.getAttribute('role'), e.querySelector('.vv-txt').getAttribute('role')], [null, 'status'], 'la región viva no es solo el texto (el botón dentro)');
      igual([e.querySelector('.vv-txt').textContent, e.title], ['Mirando · en uso en otra ventana', 'Mirando · en uso en otra ventana'], 'su texto');
      const be = W.getComputedStyle(e, '::before'); ok(/url\(/.test(be.maskImage || be.webkitMaskImage || '') && be.width === '14px', 'sin el ojo');
      const b = e.querySelector('button.vv-usar'); ok(b && b.type === 'button' && b.textContent === 'Usar aquí' && b.matches('.mchip') && !b.matches('.rvbtn') && !!b.title, 'el botón (sin la clase de «Revisar», con su título)');
      { const a = W.getComputedStyle(b), tk = v => { const x = D.createElement('span'); x.style.color = `var(${v})`; q('#mesa').append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };   // al día a propósito: «Revisar» ya no está (D-572); la forma que tenía
        igual([a.borderRadius, a.fontWeight, a.borderTopWidth, a.borderTopColor, a.color, a.fontSize, a.height], [W.getComputedStyle(q('#mesa')).getPropertyValue('--r-pill').trim(), '600', '1px', tk('--line'), tk('--ink'), '12.5px', '32px'], 'no tiene la forma que tenía «Revisar»'); }
      { const pr = D.createElement('span'); pr.style.color = 'var(--ink-2)'; q('.appbar').append(pr); const c = W.getComputedStyle(pr).color; pr.remove(); igual(W.getComputedStyle(e).color, c, 'su color (el de las capturas)'); }
      vaOn('Mac de prueba · Safari'); igual(q('.appbar .vv-est .vv-txt').textContent, 'Mirando · en uso en Mac de prueba · Safari', 'con su dispositivo'); ok(qa('.appbar .vv-est').length === 1, 'dos estados');
      vaOn(''); igual(q('.appbar .vv-est .vv-txt').textContent, 'Mirando', 'sin nadie');
      vaOn('Un nombre de dispositivo larguísimo que no cabe en ningún sitio de la cabecera · Chrome'); const t = q('.appbar .vv-est .vv-q');
      ok(t.scrollWidth > t.clientWidth && W.getComputedStyle(t).textOverflow === 'ellipsis' && q('.appbar').scrollWidth <= q('.appbar').clientWidth + 1, 'un nombre largo no se corta con puntos o rompe la cabecera');
      ok(q('.appbar .vv-est .vv-t').scrollWidth <= q('.appbar .vv-est .vv-t').clientWidth + 1 && q('.appbar .vv-est .vv-t').getBoundingClientRect().width > 20, '«Mirando» se corta');
      // lo de detrás de «Mirando» cede antes que las pestañas; estrecho, el ojo y el botón (el texto, para lectores de pantalla y en su title)
      vaOn('Mac de prueba · Safari'); fr.style.width = '1000px'; W.dispatchEvent(new W.Event('resize')); await espera(120);
      { const tb = q('.appbar .tabs'), vq = q('.appbar .vv-est .vv-q'); ok(tb.scrollWidth <= tb.clientWidth + 1 || vq.getBoundingClientRect().width < 1, 'a 1000 px, las pestañas se desplazan sin que antes ceda lo de detrás de «Mirando»'); }
      { const tb = q('.appbar .tabs'); const extra = []; for (let i = 0; i < 8; i++) { const x = D.createElement('button'); x.className = 'tab'; x.textContent = 'Cliente inventado ' + i; tb.append(x); extra.push(x); } await espera(60);
        const vq = q('.appbar .vv-est .vv-q'), vt = q('.appbar .vv-est .vv-t');
        ok(vq.getBoundingClientRect().width < 1 && vt.getBoundingClientRect().width > 20 && vaVisible(q('.appbar .vv-usar')) && q('.appbar').scrollWidth <= q('.appbar').clientWidth + 1, 'con muchas pestañas no queda «Mirando» y el botón, o la cabecera se sale');
        extra.forEach(x => x.remove()); }
      fr.style.width = '720px'; W.dispatchEvent(new W.Event('resize')); await espera(120);
      ok(W.getComputedStyle(q('.appbar .vv-est .vv-txt')).position === 'absolute' && q('.appbar .vv-est .vv-txt').textContent && vaVisible(q('.appbar .vv-usar')), 'a 720 px, el ojo y «Usar aquí»');
      fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); await espera(80);
      // la nube: calla solo cuando dice que todo va bien
      M._in.NUBE.activa = true;
      M.nube._estado({ fase: 'sin_conexion', cola: 1 }); igual(W.getComputedStyle(q('.appbar .vv-est')).fontSize, W.getComputedStyle(nb).fontSize, 'la letra del estado de la nube');
      M.nube._estado({ fase: 'guardado' }); igual(W.getComputedStyle(nb).display, 'none', '«En la nube» sigue a la vista');
      for (const [x, txt] of [[{ fase: 'guardado', sinSubir: 2 }, 'En la nube'], [{ fase: 'guardado', cola: 3 }, '3 cambios por subir'], [{ fase: 'sin_conexion', cola: 1 }, 'El servidor no contesta'], [{ fase: 'recargar' }, 'Recarga para bajar lo último'], [{ fase: 'vieja' }, 'Versión vieja'], [{ fase: 'sin_sesion' }, 'Nube: entra']]) {
        M.nube._estado(x); ok(W.getComputedStyle(nb).display !== 'none' && nb.textContent.startsWith(txt), 'se ocultó «' + nb.textContent + '»');
      }
      M._test.soloMira(false); M.nube._estado({ fase: 'guardado' }); ok(W.getComputedStyle(nb).display !== 'none', 'apagado, «En la nube» no se ve'); vaOn();
      // el estado de guardar sigue como siempre (quien navega ve «Cargando…»; si algo guardara, se vería)
      const sv = q('.appbar .save'); for (const m of ['Cargando…', 'Guardado']) { sv.textContent = m; ok(W.getComputedStyle(sv).display !== 'none', '«' + m + '» oculto mientras se mira'); } sv.textContent = '';
      // «Vista cliente»: ni el estado ni el aviso de la nube; al salir, vuelve
      await vistaCliente(true); igual(W.getComputedStyle(q('.appbar .vv-est')).display, 'none', 'en «Vista cliente»'); await vistaCliente(false); ok(W.getComputedStyle(q('.appbar .vv-est')).display !== 'none', 'al salir de «Vista cliente» no vuelve');
      // el aviso no se apila y, sin nadie, dice solo que mira
      vaOn(''); vaSinAviso(); for (let i = 0; i < 3; i++) vaClic(q('.side > .cal .cpaso.sig') || q('[data-act="add"]')); igual(qa('.toasts .toast[data-msg="vv-solo-mira"]').length, 1, 'el aviso se apila');
      igual(vaAviso().querySelector('span').textContent, 'Esta ventana solo mira.', 'sin nadie con el turno');
      // redibujar no lo quita; una cabecera nueva lo vuelve a colgar (armar, desde buildShell)
      M._in.render(); await espera(60); ok(q('.appbar .vv-est'), 'tras redibujar no está');
      q('.appbar .vv-est').remove(); vaSM().armar(); ok(q('.appbar .nubest + .vv-est'), 'armar no lo cuelga');
    } finally { fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); vaOff(); await nbLimpiar(); M._in.render(); }
  });

  prueba('VA7', 'El teclado con el modo encendido (D-542): ⌘Z, ⇧⌘Z (también los de la página personal), ⌘E, ⌘V e Intro sobre lo que cambia se frenan, con su keypress y su keyup; las flechas del visor, Esc, Tab, ⌘C, ⇧F10 e Intro sobre lo que mira pasan', async () => {
    const E = await vaEscena();
    try {
      await M.open(E.key); await hasta(() => q('.feed .cell[data-slot="r2"]'), 4000, 'el tablero');
      M._test.place('r4', E.sueltas[0]); await espera(80); const u0 = M._test.hist().undo; ok(u0 > 0, 'sin nada que deshacer');
      vaOn(); const ups = []; const oye = ev => ups.push(ev.type + ' ' + ev.key); D.addEventListener('keyup', oye); D.addEventListener('keypress', oye);
      try {
        ok(vaTecla('z', { meta: true, en: D.body }).defaultPrevented, '⌘Z pasa'); await espera(80); ok(slot('r4').photos.includes(E.sueltas[0]) && M._test.hist().undo === u0, '⌘Z deshizo');
        ok(vaTecla('z', { meta: true, shift: true, en: D.body }).defaultPrevented, '⇧⌘Z pasa');
        igual(ups, [], 'el keyup de una tecla frenada llega');
        vaClic(q('.feed .cell[data-slot="r2"]')); await hasta(() => q('.detail:not([hidden]) .card.post'), 3000, 'la publicación');
        ok(vaTecla('e', { meta: true }).defaultPrevented, '⌘E pasa'); await espera(300); ok(!M.libre.abierto(), '⌘E abrió el editor');
        ok(!vaTecla('ArrowRight').defaultPrevented || M._test.cur().idx === 1, 'la flecha del visor se frena'); await hasta(() => M._test.cur().idx === 1, 3000, 'la foto siguiente'); igual(M._test.cur().idx, 1, 'la flecha del visor no pasó');
        ok(!vaTecla('Tab').defaultPrevented && !vaTecla('c', { meta: true }).defaultPrevented, 'Tab o ⌘C se frenan');
        vaTecla('Escape'); await hasta(() => !dialogo(), 3000, 'cerrar con Esc'); ok(!dialogo(), 'Esc no cerró');
        // ⌘V con una foto copiada en la bandeja (copiar es de mirar)
        vaMenu(q('.tray .titem[data-file]')); const cp = await hasta(() => qa('.cpmenu [role="menuitem"]').find(b => /^Copiar/.test(b.textContent)), 2000, '«Copiar»'); vaClic(cp); await espera(60);
        const t0 = M.board().tray.length; q('.tray').focus && q('.tray').focus();
        ok(vaTecla('v', { meta: true, en: q('.tray') }).defaultPrevented, '⌘V pasa'); await espera(200); igual(M.board().tray.length, t0, '⌘V pegó');
        // Intro sobre lo que cambia (el paso siguiente del calendario) se frena; sobre lo que mira, no
        const ps = q('.side > .cal .cpaso.sig'); ps.focus(); vaSinAviso(); ok(vaTecla('Enter', { en: ps }).defaultPrevented && vaAviso(), 'Intro sobre «cambiar» pasa o no avisa');
        const fo = q('.side > .cal [data-cal="fold"]'); fo.focus(); ok(!vaTecla('Enter', { en: fo }).defaultPrevented, 'Intro sobre «ver» se frena');
        // ⇧F10 en el feed: su menú (mirar)
        q('.feed > .grid').focus(); vaTecla('F10', { shift: true, en: q('.feed > .grid') }); await hasta(() => q('.cpmenu'), 3000, 'el menú del feed'); ok(q('.cpmenu'), '⇧F10 no abrió el menú del feed'); tecla('Escape', { en: D.activeElement || D.body }); await espera(60); qa('.cpmenu').forEach(x => x.remove());
        // la página personal: su ⌘Z
        vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal');
        ok(vaTecla('z', { meta: true, en: D.body }).defaultPrevented && vaTecla('z', { meta: true, shift: true, en: D.body }).defaultPrevented, 'el ⌘Z de la página personal pasa');
      } finally { D.removeEventListener('keyup', oye); D.removeEventListener('keypress', oye); }
    } finally { await vaFin(); }
  });

  prueba('VA8', '«Apagado» (D-541, D-545; encendido por el lote 4, D-559): solo mesa.js enciende el modo, en su bloque del lote 4, y cuelga el estado en el del lote 1; solomira.js va sin async justo detrás de mesa.js, en la lista de vigia.js y no en movil.html; al abrir no hay ningún nodo ni estilo suyo; la nube solo dice «ok» con «En la nube» sin nada pendiente y con «Mirando» si la Mesa está en otro aparato (lote 5)', async () => {
    const tx = async f => (await W.fetch(f + '?va=' + Date.now())).text();
    const ix = await tx('index.html'), mods = [...ix.matchAll(/<script([^>]*)\ssrc="([^"?]+)/g)].map(m => [m[2], /\basync\b/.test(m[1])]);
    const i = mods.findIndex(m => m[0] === 'mesa.js'); igual(mods[i + 1], ['solomira.js', false], 'solomira.js no va sin async justo detrás de mesa.js');
    ok(!/solomira/.test(await tx('movil.html')), 'movil.html carga solomira.js');
    const vg = await tx('vigia.js'); ok(/\|solomira\|/.test(vg.split('\n').find(l => /var CORRE/.test(l)) || '') && /\|solomira\|/.test(vg.split('\n').find(l => /var LLEGA/.test(l)) || ''), 'vigia.js no lo vigila');
    const malas = [];
    for (const [m] of mods) {
      if (m === 'solomira.js') continue;
      const t = await tx(m); let dentro = false, d4 = false;   // lote 4 (D-559): mesa.js lo enciende y lo apaga en su bloque
      t.split('\n').forEach((l, k) => {
        if (/---- varias-ventanas · lote 1 ----/.test(l)) { dentro = true; return; }
        if (/---- \/varias-ventanas · lote 1 ----/.test(l)) { dentro = false; return; }
        if (/---- varias ventanas · lote 4 \(/.test(l)) { d4 = true; return; }
        if (/---- \/varias ventanas · lote 4 ----/.test(l)) { d4 = false; return; }
        if (/soloMira|vv-mira|vv-est|vv-solo-mira/.test(l) && !(m === 'mesa.js' && ((dentro && /soloMira\.armar\(\)/.test(l)) || (d4 && /M\._in\.soloMira/.test(l))))) malas.push(`${m}:${k + 1}`);
      });
    }
    igual(malas, [], 'nombran el modo fuera de su sitio');
    const sm = await tx('solomira.js');
    igual(sm.split('\n').filter(l => /\bponer\(/.test(l) && !/^\s*\/\//.test(l) && !/function poner\(/.test(l)).length, 1, 'solomira.js se enciende en otro sitio que MESA._test.soloMira');
    ok(/if \(M\._test\) M\._test\.soloMira = function \(si, info\) \{ return poner\(!!si, info\); \};/.test(sm), 'el gancho de las pruebas');
    // al abrir, apagado: ni un nodo ni un estilo suyo
    await M.flush();
    await aMarco('../mesa/index.html', () => W.MESA && W.MESA.status && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 'la mesa recargada');
    await hasta(() => (W.MESA_CARGA || {}).solomira === 'ok', 4000, 'solomira.js cargado');
    ok(!D.querySelector('[class*="vv-"]') && !D.getElementById('mesa-solomira-css') && ![...D.styleSheets].some(s => { try { return [...s.cssRules].some(r => /vv-/.test(r.cssText)); } catch (e) { return false; } }), 'al abrir hay algo suyo');
    igual(M._in.soloMira.activo(), false, 'abre mirando');
    // la nube: «ok» solo en «guardado», con «En la nube», y algo sin subir pasa a «aviso»
    const nu = await tx('nube.js'), ct = nu.slice(nu.indexOf('function chipTexto'), nu.indexOf('let PINTADO'));
    igual((ct.match(/'ok'/g) || []).length, 2, 'más de dos «ok» en chipTexto');   // lot 5 (D-565): «Mirando», quiet, while the Mesa is on another device
    ok(/\['ok', 'Mirando', ''\]/.test(ct), 'el segundo «ok» no es el «Mirando» de la Mesa en otro aparato');
    ok(/case 'guardado': return \[e\.cola \|\| nf \? 'sube' : 'ok', nf \? .* : 'En la nube'/.test(ct), '«ok» no es «En la nube» sin nada pendiente');
    ok(/ESTADO\.sinSubir && X\(\)\.NUBE\.activa \? 'aviso'/.test(nu), 'lo que quedó sin subir no pasa a «aviso»');
  });

  prueba('VA9', 'Lo que encontró la revisión en frío del lote 1 (D-542, D-543): con el modo encendido, pulsar o arrastrar la foto grande y el doble clic en «Zoom» (también a su lado) no guardan; la tarjeta no se pone a escribir (clic en los detalles, doble clic, Intro); un campo redibujado vuelve a quedar en solo lectura (también con una tecla muerta) y al apagar solo se devuelve lo nuestro; un archivo encima no marca «suelta aquí»; las flechas recorren un menú y mueven el cursor por palabras; un texto que escribe al pulsarlo se deja seleccionar; ⌘D fuera de una historia no se frena; si la guarda falla, frena', async () => {
    const E = await vaEscena();
    try {
      await M.open(E.key); await hasta(() => q('.feed .cell[data-slot="r1"]'), 4000, 'el tablero');
      vaClic(q('.feed .cell[data-slot="r1"]')); const st = await hasta(() => q('.detail:not([hidden]) .stage[data-slot]'), 3000, 'la foto grande'); await espera(80);
      vaOn(); vaSinAviso();
      // la foto grande: un clic y un arrastre no reencuadran ni guardan
      let n = await vaEscrituras(async () => {
        vaClic(st); await espera(40);
        const r = st.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, b = { bubbles: true, cancelable: true, composed: true, view: W, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1 };
        st.dispatchEvent(new W.PointerEvent('pointerdown', { ...b, clientX: x, clientY: y }));
        for (let i = 1; i <= 6; i++) W.dispatchEvent(new W.PointerEvent('pointermove', { ...b, clientX: x + i * 6, clientY: y }));
        st.dispatchEvent(new W.PointerEvent('pointerup', { ...b, clientX: x + 36, clientY: y, buttons: 0 }));
      });
      vaNada(n, 'pulsar y arrastrar la foto grande'); ok(!st.classList.contains('panning'), 'la foto grande se quedó moviéndose'); ok(vaAviso(), 'la foto grande sin aviso');
      // «Zoom»: su doble clic, y el que cae a su lado
      vaSinAviso(); const zl = q('.detail:not([hidden]) .ptools .zoom'); ok(zl, 'sin «Zoom»');
      n = await vaEscrituras(async () => {
        vaDoble(zl); await espera(30);
        const r = zl.getBoundingClientRect(), x = r.left + 4, y = r.top + r.height / 2, al = D.elementFromPoint(r.right + 12, y) || q('.detail:not([hidden]) .ptools');
        zl.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, view: W, clientX: x, clientY: y, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
        al.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true, composed: true, view: W, clientX: x + 14, clientY: y, detail: 2 }));
      });
      vaNada(n, 'el doble clic de «Zoom»'); ok(vaAviso(), '«Zoom» sin aviso');
      // ⌘D con la ventana de una publicación (no es una historia): es del navegador
      ok(!vaTecla('d', { meta: true }).defaultPrevented, '⌘D frenado fuera de una historia');
      // un campo redibujado en su sitio (morfar le devuelve sus atributos): vuelve a quedar en solo lectura, también con una tecla muerta
      const ta = q('.detail:not([hidden]) textarea.note'); ta.dispatchEvent(new W.FocusEvent('focusin', { bubbles: true })); ok(ta.readOnly, 'el contexto no quedó en solo lectura');
      ta.removeAttribute('readonly'); ta.removeAttribute('data-vv-ro'); ok(!ta.readOnly, 'no se quitó');
      vaTecla('Dead', { en: ta, code: 'Quote' }); ok(ta.readOnly, 'tras redibujarse, una tecla muerta lo encuentra escribible');
      // al apagar solo se devuelve lo que puso la guarda: uno que se quedó en solo lectura por su cuenta, sigue así
      const tb = D.createElement('textarea'); q('.detail:not([hidden]) .card').append(tb); tb.dispatchEvent(new W.FocusEvent('focusin', { bubbles: true })); ok(tb.readOnly, 'el campo nuevo no quedó en solo lectura');
      tb.removeAttribute('data-vv-ro');   // como si un redibujo lo hubiera dejado en solo lectura por su cuenta
      vaOff(); ok(!ta.readOnly && !ta.hasAttribute('data-vv-ro'), 'al apagar el contexto no vuelve'); ok(tb.readOnly, 'al apagar se quitó un solo-lectura que no era suyo'); tb.remove(); vaOn();
      M._in.closeDetail(); await espera(60);
      // un archivo encima: dragenter y dragleave no llegan (la marca de «suelta aquí» no sale)
      { const dt = new W.DataTransfer(); dt.items.add(new W.File(['x'], 'va.jpg', { type: 'image/jpeg' })); let llega = 0; const f = () => { llega++; };
        D.addEventListener('dragenter', f, true); D.addEventListener('dragleave', f, true);
        const de = new W.DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }), dl = new W.DragEvent('dragleave', { bubbles: true, cancelable: true, dataTransfer: dt });
        q('.tray').dispatchEvent(de); q('.tray').dispatchEvent(dl); D.removeEventListener('dragenter', f, true); D.removeEventListener('dragleave', f, true);
        igual(llega, 0, 'dragenter o dragleave de un archivo llegan a la Mesa'); ok(de.defaultPrevented, 'dragenter sin cancelar'); }
      // un menú: las flechas van de entrada en entrada aunque la primera cambie
      { const m = mcAbrir(); const it = [...m.querySelectorAll('[role="menuitem"]')]; ok(vaSM().clasificar(it[0]) === 'cambiar', 'la primera del menú del símbolo no es de cambiar'); it[0].focus();
        const k = vaTecla('ArrowDown', { en: it[0] }); ok(!k.defaultPrevented || D.activeElement !== it[0], 'las flechas no recorren el menú'); ok(D.activeElement !== it[0], 'el foco no pasó a la siguiente entrada'); mcCerrar(); await espera(60); }
      // la tarjeta de una tarea: no se pone a escribir
      vaOff(); vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal'); vaOn();
      M.personal._p.abrirCard(E.t.id); const c = await hasta(() => ppCard(), 3000, 'la tarjeta de la tarea'); await espera(120); vaSinAviso();
      n = await vaEscrituras(async () => {
        const cd = q('.pp-ov .pp-cd'); ok(cd, 'sin detalles'); vaClic(cd); await espera(40); ok(!ppCard().classList.contains('ed'), 'un clic en los detalles la pone a escribir');
        vaDoble(ppCard()); await espera(40); ok(!ppCard().classList.contains('ed'), 'el doble clic la pone a escribir');
        ppCard().focus(); vaTecla('Enter', { en: ppCard() }); await espera(40); ok(!ppCard().classList.contains('ed'), 'Intro la pone a escribir');
        M.personal._p.cerrarCard(); await espera(160);
      });
      vaNada(n, 'la tarjeta de una tarea'); ok(vaAviso(), 'la tarjeta sin aviso');
      // un texto que escribe al pulsarlo se puede seleccionar (el pulsar no se cancela) sin llegar a la Mesa
      M.personal._p.abrirCard(E.t.id); await hasta(() => ppCard(), 3000, 'la tarjeta otra vez'); await espera(100); vaSinAviso();
      { const ct = q('.pp-ov [data-pp="ct"]'); let llega = 0; const f = () => { llega++; }; D.addEventListener('pointerdown', f, true);
        const r = ct.getBoundingClientRect(), pd = new W.PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, view: W, clientX: r.left + 4, clientY: r.top + 4, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true });
        if (D.activeElement && D.activeElement.blur) D.activeElement.blur(); ct.dispatchEvent(pd); D.removeEventListener('pointerdown', f, true);
        ok(!pd.defaultPrevented && !llega, 'pulsar el título: ' + (pd.defaultPrevented ? 'cancelado (no deja seleccionar)' : 'llega a la Mesa')); }
      M.personal._p.cerrarCard(true); await espera(80); paginaCerrada();
      // si la guarda falla dentro, frena (no deja pasar)
      { const r0 = M._in.root; let falla = false; M._in.root = () => { if (falla) throw new Error('VA9'); return r0(); };
        const b = q('.mescab button[data-mes]') || q('.appbar .brand'); falla = true;
        const ev = new W.MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: W }); let llega = 0; const f = () => { llega++; }; D.addEventListener('click', f, true);
        try { b.dispatchEvent(ev); } finally { falla = false; M._in.root = r0; D.removeEventListener('click', f, true); }
        ok(ev.defaultPrevented && !llega, 'con un fallo dentro, el clic pasó'); }
    } finally { await vaFin(); }
  });

  prueba('VA10', 'La segunda revisión en frío del lote 1 (D-541 a D-543): pasar a mirar con una hora escrita en el calendario de una tarea cierra sin guardarla ni escribir; el espacio en la tarjeta no se frena ni avisa; acabar una selección no avisa ni la pone a escribir; un campo en solo lectura con el foco cuenta como campo; al apagar, uno que su módulo ya dejó de escribir no vuelve a ser editable; en el contexto de una publicación ⌘D es del navegador, ⌘E sigue frenado y ⌥← mueve el cursor', async () => {
    const E = await vaEscena();
    const rec = async id => (await M.personal.tareas()).find(k => k.id === id);
    try {
      // la hora escrita y sin confirmar: pasar a mirar cierra el calendario sin guardarla
      vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal');
      M.personal._p.abrirCard(E.t.id); await hasta(() => ppCard(), 3000, 'la tarjeta'); await espera(120);
      const tt = ppCard().querySelector('[data-pp="ct"]'); ppRaton(tt, 'click', 1); ppRaton(tt, 'click', 2); ppRaton(tt, 'dblclick', 2); await espera(350);
      hrEscribe(await hrCal(ppCard().querySelector('.pp-cfecha')), '11:45');
      let n = await vaEscrituras(async () => { vaOn(); await espera(250); });
      vaNada(n, 'pasar a mirar con una hora escrita'); ok(!q('.mx-calpop.on:not(.fuera)'), 'el calendario sigue abierto');
      ok(!('hora' in (await rec(E.t.id))), 'se guardó la hora escrita');
      vaOff(); M.personal._p.cerrarCard(true); await espera(160);
      // la tarjeta leyendo: el espacio la desplaza (no se frena ni avisa)
      M.personal._p.abrirCard(E.t.id); await hasta(() => ppCard(), 3000, 'la tarjeta otra vez'); await espera(120);
      vaOn(); vaSinAviso(); ppCard().focus();
      ok(!vaTecla(' ', { en: ppCard(), code: 'Space' }).defaultPrevented, 'el espacio en la tarjeta se frena'); ok(!vaAviso(), 'el espacio en la tarjeta avisa');
      // acabar una selección en un texto que escribe al pulsarlo: se frena, sin aviso, y no se pone a escribir
      { const ct = q('.pp-ov [data-pp="ct"]'), g = W.getSelection(), rg = D.createRange(); rg.selectNodeContents(ct); g.removeAllRanges(); g.addRange(rg); vaSinAviso();
        const ev = new W.MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: W, detail: 1 }); ct.dispatchEvent(ev);
        ok(ev.defaultPrevented, 'el clic que acaba una selección pasó'); ok(!vaAviso(), 'acabar una selección avisa'); ok(!ppCard().classList.contains('ed'), 'acabar una selección la pone a escribir'); g.removeAllRanges(); }
      // un campo en solo lectura con el foco cuenta como campo: pulsar un texto que escribe al pulsarlo se cancela (el foco no sale)
      { const f = D.createElement('div'); f.setAttribute('contenteditable', 'true'); f.tabIndex = -1; f.textContent = 'Campo VA'; ppCard().append(f);
        f.focus(); f.dispatchEvent(new W.FocusEvent('focusin', { bubbles: true })); igual(f.getAttribute('contenteditable'), 'false', 'el campo no quedó en solo lectura');
        if (D.activeElement === f) {
          const cd = q('.pp-ov .pp-cd'), r = cd.getBoundingClientRect(), pd = new W.PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, view: W, clientX: r.left + 4, clientY: r.top + 4, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true });
          cd.dispatchEvent(pd); ok(pd.defaultPrevented, 'con un campo en solo lectura con el foco, pulsar los detalles no se cancela');
        }
        // al apagar: si su módulo ya le quitó lo editable (acabó de escribir), no vuelve
        f.removeAttribute('contenteditable'); vaOff(); ok(!f.hasAttribute('contenteditable') && !f.hasAttribute('data-vv-ro'), 'al apagar volvió a ser editable: ' + f.outerHTML.slice(0, 90)); f.remove(); vaOn(); }
      M.personal._p.cerrarCard(true); await espera(80); paginaCerrada(); vaOff();
      // el contexto de una publicación: ⌘D es del navegador, ⌘E sigue frenado, ⌥← mueve el cursor
      await M.open(E.key); await hasta(() => q('.feed .cell[data-slot="r1"]'), 4000, 'el tablero');
      vaClic(q('.feed .cell[data-slot="r1"]')); const ta = await hasta(() => q('.detail:not([hidden]) textarea.note'), 3000, 'el contexto'); await espera(80);
      vaOn(); ta.focus(); ta.dispatchEvent(new W.FocusEvent('focusin', { bubbles: true })); ok(ta.readOnly, 'el contexto no quedó en solo lectura');
      ok(!vaTecla('d', { meta: true, en: ta }).defaultPrevented, '⌘D en el contexto se frena');
      ok(vaTecla('e', { meta: true, en: ta }).defaultPrevented, '⌘E en el contexto no se frena');
      ok(!vaTecla('ArrowLeft', { alt: true, en: ta }).defaultPrevented, '⌥← en el contexto se frena');
      M._in.closeDetail(); await espera(60);
    } finally { await vaFin(); }
  });

  // =====================================================================================================
  // ---- varias-ventanas · lote 3 ---- el núcleo sabe mirar: abrir y navegar sin turno y sin escribir, apagado (D-552 a D-557)
  // =====================================================================================================
  // lo que se escribe mientras corre fn: lo de vaEscrituras (IndexedDB nativo, diario, fetch que escribe) más las claves de
  // localStorage que comparten todas las pestañas y lo que el cinturón de txCon rechazó (D-554)
  const VC_LS = /^mesa-(last|lastClient|lastByClient|pending|del)$|^mesa-web-(leido|pend):/;
  async function vcEscrituras(fn) {
    const ls = [], P = W.Storage.prototype, s0 = P.setItem, r0 = P.removeItem, c0 = M._test.cinturon ? M._test.cinturon().n : 0;
    P.setItem = function (k, v) { if (this === W.localStorage && VC_LS.test(String(k))) ls.push('set ' + k); return s0.apply(this, arguments); };
    P.removeItem = function (k) { if (this === W.localStorage && VC_LS.test(String(k))) ls.push('quita ' + k); return r0.apply(this, arguments); };
    let n; try { n = await vaEscrituras(fn); } finally { P.setItem = s0; P.removeItem = r0; }
    return { ...n, ls, cint: (M._test.cinturon ? M._test.cinturon().n : 0) - c0 };
  }
  const vcNada = (n, que) => ok(!n.idb.length && !n.fuera.length && !n.diario && !n.ls.length && !n.cint, `${que}: se escribió ${json(n.idb.slice(0, 6))}${n.fuera.length ? ' fuera ' + json(n.fuera.slice(0, 3)) : ''}${n.diario ? ' diario +' + n.diario : ''}${n.ls.length ? ' ' + json(n.ls.slice(0, 4)) : ''}${n.cint ? ' cinturón +' + n.cint : ''}`);
  const vcSale = async () => { try { if (M._in.mira) await M._test.sinTurno(false); } catch (e) { /* */ } };
  const vcEstado = () => [M._in.mira, M._in.tapada, M.status().locked];
  // cómo se ve el feed, el calendario y la barra del mes: lo mismo mirando que con el turno
  const vcFirma = () => json({
    celdas: qa('.feed .grid .cell').map(c => [c.dataset.slot || '', c.className.replace(/\s+/g, ' ').trim(), (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30)]),
    cab: ((q('.mescab') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
    cal: ((q('.side > .cal') || {}).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 400),
    bar: ((q('.bar') || {}).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300)
  });

  prueba('VC1', '«Mira» (D-552): MESA._test.sinTurno(true) deja la ventana sin turno y sin tapa —status().locked sigue en true para las skills, el tablero sigue a la vista, suelta el Web Lock, ⌘Z vacío y el «claim» de otra pestaña no la tapa—; pedir el turno (sinTurno(false) o MESA.open desde fuera) la devuelve y vuelve a escribir', async () => {
    await tablero([pub(1), pub(2)]); await poner('r1', [await foto('vc1.jpg')]); await M.flush();
    ok(typeof M._test.sinTurno === 'function' && typeof M._test.cinturon === 'function', 'sin MESA._test.sinTurno ni cinturon');
    igual(vcEstado(), [false, false, false], 'antes, con el turno');
    M._test.setNote('r1', 'VC1 antes'); await M.flush(); ok(M._test.hist().undo > 0, 'sin ⌘Z antes de mirar');
    try {
      ok(await M._test.sinTurno(true), 'no entró en «mira»');
      igual(vcEstado(), [true, false, true], 'en «mira» (mira, tapada, status().locked)');
      ok(!q('#mesa .lock'), 'se tapó');
      ok(celda('r1') && M.board() && M.board().key === `${CLIENTE}-${MES}`, 'el tablero no sigue a la vista');
      igual(M._test.hist().undo, 0, 'el ⌘Z no se vació');
      if (W.navigator.locks && W.navigator.locks.query) { const l = await W.navigator.locks.query(); ok(!(l.held || []).some(x => x.name === 'mesa-feed-tab'), 'no soltó el Web Lock'); }
      igual(await M._test.sinTurno(true), true, 'entrar dos veces');
      { const bc = new W.BroadcastChannel('mesa-feed'); bc.postMessage({ t: 'claim', id: 'vc1-otra' }); bc.close(); await espera(200); ok(!q('#mesa .lock'), 'el «claim» de otra pestaña la tapó mientras miraba'); igual(vcEstado(), [true, false, true], 'tras el «claim» de otra pestaña'); }
      ok(await M._test.sinTurno(false), 'no volvió');
      igual(vcEstado(), [false, false, false], 'de vuelta con el turno');
      M._test.setNote('r1', 'VC1 después'); await M.flush();
      igual((await M._in.idbGet('boards', `${CLIENTE}-${MES}`)).slots.find(s => s.id === 'r1').note, 'VC1 después', 'de vuelta no escribe');
      // MESA.open llamado desde fuera (una skill): coge el turno como siempre
      await M._test.sinTurno(true); const r = await W.MESA.open(`${CLIENTE}-${MES}`); ok(r && !r.error, 'MESA.open: ' + json(r));
      igual(vcEstado(), [false, false, false], 'MESA.open desde fuera no cogió el turno');
    } finally { await vcSale(); }
  });

  prueba('VC2', 'En «mira» se navega por todo sin pedir el turno y sin escribir nada (D-553): otro mes de la cabecera (otro tablero), otro cliente, uno de solo contenido, la página personal, un esporádico, una campaña, una sesión, «Vista cliente», ⌘+clic, una publicación y una historia; y el tablero se ve igual que con el turno', async () => {
    const E = await vaEscena();
    try {
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-12', slots: [pub(1, 'Foto', 3, '2026-12')], past: [], force: true });
      await M.addClient({ id: CLIENTE2, name: NOMBRE2, handle: '' }); await M.updateClient(CLIENTE2, { servicio: 'contenido', entregasDia: 5, cycleDay: 1 });
      await M.open(E.key); await hasta(() => celda('r2'), 4000, 'el tablero'); await M.flush();
      ok(await M._test.sinTurno(true), 'no entró en «mira»');
      const n = await vcEscrituras(async () => {
        // otro mes de la cabecera: el tablero de diciembre se activa (activar), sin pedir el turno
        M._in.cabecera.ir('2026-12'); await hasta(() => M.board() && M.board().key === `${CLIENTE}-2026-12`, 4000, 'el tablero de diciembre en la cabecera');
        M._in.cabecera.ir(MES); await hasta(() => M.board() && M.board().key === E.key, 4000, 'volver a noviembre');
        // otro cliente (de solo contenido) por su pestaña, y vuelta
        vaClic(q(`.appbar [data-act="client"][data-id="${CLIENTE2}"]`)); await hasta(() => M._in.curClient === CLIENTE2 && q('.main > .cont'), 6000, 'la página de solo contenido');
        vaClic(q(`.appbar [data-act="client"][data-id="${CLIENTE}"]`)); await hasta(() => M._in.curClient === CLIENTE && M.board(), 6000, 'volver al cliente');
        await hasta(() => !M._in.switching(), 4000, 'abrir el cliente'); await espera(200);
        ok(!/Cargando/.test((q('.appbar .save') || q('.save') || {}).textContent || ''), 'abrir otro cliente mirando deja «Cargando…» en la cabecera');
        if (M.board().key !== E.key) { await M._in.ir.open(E.key); await hasta(() => M.board().key === E.key, 4000, 'su noviembre'); }
        // la página personal, un esporádico, una campaña y una sesión
        vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal'); await M.personal.render(); await espera(80);
        vaClic(q('[data-pp="cvista"][data-v="esporadicos"]')); await M.personal.render(); await espera(60);
        vaClic(q(`[data-pp="esp"][data-id="vaesp"]`)); await hasta(() => q('.pp .pp-ep[data-esp="vaesp"]'), 3000, 'la página del esporádico');
        vaClic(q('.pp-ep [data-pp="ep-volver"]')); await espera(80); await M.personal.render();
        await cnAbre(E.camp); await espera(120);
        M.personal._p.abrirCard(E.s.id); await hasta(() => seHoja(), 3000, 'la hoja de la sesión'); await espera(150); M.personal._p.cerrarCard(true); await espera(80);
        paginaCerrada(); await hasta(() => !M.personal.abierta() && celda('r2'), 3000, 'el tablero otra vez');
        // «Vista cliente», ⌘+clic, una publicación y una historia
        vaClic(q('.bar .clientToggle')); await hasta(() => q('#mesa').classList.contains('client'), 3000, '«Vista cliente»'); await espera(120);
        vaClic(q('.bar .clientToggle')); await hasta(() => !q('#mesa').classList.contains('client'), 3000, 'salir de «Vista cliente»');
        vaClic(celda('r2'), { meta: true }); await espera(80); ok(celda('r2').classList.contains('dlsel'), '⌘+clic no elige para descargar');
        vaClic(celda('r2'), { meta: true }); await espera(60);
        vaClic(celda('r1')); await hasta(() => dialogo(), 3000, 'la publicación'); await espera(120); tecla('Escape', { en: D.activeElement || D.body }); await espera(80); M._in.closeDetail();
        vaClic(q('[data-hv="ver"][data-v="1"]')); await hasta(() => q('.main > section.hv .hv-card[data-h]'), 4000, 'las historias');
        vaClic(q('.main > section.hv .hv-card[data-h]')); await hasta(() => dialogo(), 3000, 'la ventana de la historia'); M._in.closeDetail();
        vaClic(q('[data-hv="ver"][data-v="0"]')); await espera(120);
      });
      vcNada(n, 'navegando en «mira»');
      igual(vcEstado(), [true, false, true], 'navegar pidió el turno o tapó la ventana');
      ok(!q('#mesa .lock'), 'se tapó');
      // diciembre, mirando y con el turno: se ve igual
      M._in.cabecera.ir('2026-12'); await hasta(() => M.board().key === `${CLIENTE}-2026-12`, 4000, 'diciembre mirando'); await espera(300);
      const mirando = vcFirma();
      await M._test.sinTurno(false); await M.open(`${CLIENTE}-2026-12`, { mes: '2026-12' }); await hasta(() => M.board().key === `${CLIENTE}-2026-12` && !M._in.switching(), 4000, 'diciembre con el turno'); await espera(300);
      igual(vcFirma(), mirando, 'diciembre mirando no se ve como con el turno');
    } finally { await vcSale(); await vaFin(); }
  });

  prueba('VC3', 'El cinturón de txCon (D-554): en «mira» una escritura con diario falla y lo dice (MesaMira, con su almacén, y la cuenta del cinturón), también borrar una foto; lo que va sin diario pasa; MESA.setEstado de una skill sigue diciendo «locked»', async () => {
    await tablero([pub(1)]); await M.flush();
    try {
      await M._test.sinTurno(true);
      const c0 = M._test.cinturon().n; let e = null;
      try { await M._in.idbPut('ubicaciones', 'vc3-x', { nombre: 'VC3' }); } catch (x) { e = x; }
      ok(e && e.name === 'MesaMira' && /ubicaciones/.test(e.message), 'escribir con diario en «mira» no falló: ' + (e && e.message));
      igual(await M._in.idbGet('ubicaciones', 'vc3-x'), undefined, 'se escribió');
      e = null; try { await M._in.idbDel('files', 'vc3-nada'); } catch (x) { e = x; }
      ok(e && e.name === 'MesaMira', 'borrar una foto en «mira» no falló');
      igual(M._test.cinturon().n - c0, 2, 'la cuenta del cinturón'); igual(M._test.cinturon().ult, 'files', 'el último almacén');
      await M._in.diario.sinDiario('nube', 'readwrite', s => s.put({ v: 1 }, 'vc3-sin-diario'));
      igual(await M._in.diario.sinDiario('nube', 'readonly', s => s.get('vc3-sin-diario')), { v: 1 }, 'lo que va sin diario no pasó');
      await M._in.diario.sinDiario('nube', 'readwrite', s => s.delete('vc3-sin-diario'));
      const r = W.MESA.setEstado('r1', 'aprobado'); ok(r && /^locked/.test(r.error || ''), 'setEstado de una skill en «mira»: ' + json(r));
      await M._test.sinTurno(false);
      await M._in.idbPut('ubicaciones', 'vc3-x', { nombre: 'VC3' }); igual((await M._in.idbGet('ubicaciones', 'vc3-x')).nombre, 'VC3', 'con el turno no escribe');
      await M._in.idbDel('ubicaciones', 'vc3-x');
    } finally { await vcSale(); }
  });

  prueba('VC4', 'Diez minutos de reloj en «mira», con una sesión, los cobros y una campaña abiertos (D-554): una Programada que vence no pasa sola a Publicado, nada escribe y el cinturón no ve ni un intento; con el turno, la misma pasa (el control)', async () => {
    await tablero([pub(1, 'Foto', 1, '2026-10'), pub(2, 'Foto', 2, '2026-10')], { mes: '2026-10' });
    const key = `${CLIENTE}-2026-10`, hora = slot('r1-2026-10').date;
    M._test.setSlot('r1-2026-10', { estado: { v: 'programado', fecha: hora } }); await M.flush();
    await epListo(); paginaCerrada();
    const s0 = await M.sesiones._test.crear({ txt: 'Sesión VC4', clase: 'fotovideo', fecha: '2026-10-01', hora: '10:00', cliente: CLIENTE }).catch(() => null);
    const camp = await cnCamp().catch(() => null);
    await M.cobros.cargar([{ id: 'vc4c', cliente: CLIENTE, periodo: '2026-10', importe: 605, base: 500, iva: 21, factura: 'VC4-1', emitida: '2026-09-01', vence: '2026-09-16' }]).catch(() => null);
    const t0 = Date.parse(hora) - 5 * 60e3;
    try {
      M._test.reloj(t0); M._test.solas(true);
      await M.open(key); await M.flush();
      await M._test.sinTurno(true);
      vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal');
      if (camp) await cnAbre(camp).catch(() => null);
      if (s0 && s0.id) { M.personal._p.abrirCard(s0.id); await espera(150); }
      const n = await vcEscrituras(async () => {
        for (let m = 1; m <= 10; m++) {
          M._test.reloj(t0 + m * 60e3);
          await M._test.vencRevisar(m === 1);
          try { D.dispatchEvent(new W.Event('visibilitychange')); } catch (e) { /* */ }
          if (M._in.cob && M._in.cob.solasPasar) await M._in.cob.solasPasar('prueba').catch(() => null);
          if (M._test.avSubir) await M._test.avSubir().catch(() => null);
          await espera(30);
        }
        await espera(400);
      });
      vcNada(n, 'diez minutos en «mira»');
      igual(slot('r1-2026-10') && slot('r1-2026-10').estado && slot('r1-2026-10').estado.v, 'programado', 'en «mira» pasó sola a Publicado');
      igual(((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1-2026-10').estado || {}).v, 'programado', 'guardada como Publicada');
      try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada();
      // el control: con el turno, la misma pasa
      await M._test.sinTurno(false); await M._test.vencRevisar(false);
      await hasta(() => slot('r1-2026-10') && slot('r1-2026-10').estado && slot('r1-2026-10').estado.v === 'publicado', 4000, 'con el turno no pasó a Publicado (la prueba no prueba nada)');
    } finally { await vcSale(); try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); M._test.solas(false); relojVuelve(); await M._test.campBorrarTodo(); await sinTareas(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); }
  });

  prueba('VC5', 'Con la nube encendida, «mira» no habla con ella (D-555): no pide miniaturas ni fotos que no han llegado, «Visto» no escribe ni llama, abrir desde la interfaz no la abre ni coge su turno; con el turno, «Visto» sí llama (el control); y «Visto» es «cambiar» para la guarda', async () => {
    await tablero([pub(1), pub(2)]);
    const F = ftMundo(), ids = []; let arch = 0; const a0 = F.al.archivo; F.al.archivo = async (...x) => { arch++; return a0(...x); };
    const bv = () => { const b = D.createElement('button'); b.type = 'button'; b.dataset.nube = 'visto'; b.dataset.id = '9701'; q('#mesa').append(b); return b; };
    try {
      await ftEncender(F); await M.flush();
      await ftBajada(F, 'vc5-foto'); ids.push('vc5-foto');
      // lo que traerResto y verificar harían con el turno: una miniatura pasada por bajar (como FT7) y un original con otra huella (como FT9)
      const mini = await ftJpeg(400, 500, '#4a6a3c'), sm = await ftHuella(mini); F.arch.set(`files/${sm}.jpg`, mini);
      M._in.S.past = [{ id: 'pvc5', name: 'Foto pasada', date: '2026-10-28T12:00:00.000+01:00', type: 'Foto' }]; M._in.changed(); await M.flush();
      const refP = { __blob: 'pendiente', sha256: sm, tam: mini.size, tipo: 'image/jpeg', ruta: `files/${sm}.jpg` };
      await M._in.nubeAlmacen.aplicar({ escribir: [{ a: 'files', k: 'past:pvc5', valor: { thumb: refP, w: 400, h: 500 }, v: 1, o: 901 }], refs: [refP] }); ids.push('past:pvc5'); delete M.pastThumbs.pvc5;
      const bueno = await foto('vc5.jpg', 1200, 900), malo = new W.File([new Uint8Array(bueno.size)], 'vc5.jpg', { type: 'image/jpeg', lastModified: 1 }), hb = await ftHuella(bueno); F.arch.set(`files/${hb}.jpg`, bueno);
      const refB = { __blob: 'pendiente', sha256: hb, tam: bueno.size, tipo: 'image/jpeg', nombre: 'vc5.jpg', fecha: 1, ruta: `files/${hb}.jpg` };
      const arribaB = { name: 'vc5.jpg', size: bueno.size, type: 'image/jpeg', w: 1200, h: 900, lastModified: 1, blob: refB, thumb: refP };
      F.reg.set('files|vc5-mala', { almacen: 'files', clave: 'vc5-mala', valor: arribaB, version: 1, orden: 902, borrado: false, dispositivo: 'mac-chrome-0000aaaabbbbcccc', turno: 1 });
      await M._in.nubeAlmacen.aplicar({ escribir: [{ a: 'files', k: 'vc5-mala', valor: { ...arribaB, blob: malo, thumb: mini }, v: 1, o: 902 }], refs: [{ ...refB, a: 'files', k: 'vc5-mala', donde: 'el valor.blob' }] }); ids.push('vc5-mala');
      await M._test.sinTurno(true);
      const l0 = F.llamadas.length;
      const n = await vcEscrituras(async () => {
        await M._in.loadThumbs(['vc5-foto']); await espera(300);
        let e = null; try { await M._in.getBlob('vc5-foto'); } catch (x) { e = x; }
        ok(e && /aún no ha llegado/.test(e.message), 'getBlob en «mira» trajo la foto de la nube: ' + (e && e.message));
        const b = bv(); b.click(); b.remove(); await espera(200);
        await M.nube._traerResto(); await M.nube._verificar();   // lo pequeño y la huella de los originales: solo con el turno
        await M._in.ir.boot(); await hasta(() => M.board() && !M._in.switching(), 4000, 'abrir desde la interfaz'); await espera(200);
      });
      igual(F.llamadas.slice(l0), [], 'mirando habló con la nube');
      igual(arch, 0, 'mirando bajó un archivo');
      ok(!M.pastThumbs.pvc5, 'mirando trajo la miniatura pasada');
      ok((await M._in.idbGet('files', 'vc5-mala')).blob instanceof W.Blob && !(await M._in.nubeAlmacen.sinSubir()).some(x => x.k === 'vc5-mala'), 'mirando comprobó la huella y apartó el original');
      vcNada(n, 'con la nube, en «mira»');
      igual(vcEstado(), [true, false, true], 'abrir desde la interfaz cogió el turno');
      ok(M._in.soloMira && M._in.soloMira.clasificar(Object.assign(D.createElement('button'), { type: 'button' }), 'clic') !== undefined, 'la guarda');
      { const b = bv(); igual(M._in.soloMira.clasificar(b, 'clic'), 'cambiar', '«Visto» de la nube no es «cambiar» para la guarda'); b.remove(); }
      // el control: con el turno, «Visto» llama al servidor
      await M._test.sinTurno(false); const l1 = F.llamadas.length;
      { const b = bv(); b.click(); b.remove(); await hasta(() => F.llamadas.length > l1, 3000, '«Visto» con el turno (la prueba no prueba nada)'); }
      // y con el turno, traerResto y verificar sí trabajan (si no, lo de arriba no prueba nada)
      await M.nube._traerResto(); await hasta(() => M.pastThumbs.pvc5, 8000, 'con el turno, la miniatura pasada (la prueba no prueba nada)');
      await M.nube._verificar(); ok(M._in.esRefNube((await M._in.idbGet('files', 'vc5-mala')).blob), 'con el turno, la huella del original no se comprobó (la prueba no prueba nada)');
    } finally { await vcSale(); await ftFin(ids); }
  });

  prueba('VC6', '«Apagado» (D-557): fuera de MESA._test nadie entra en «mira» (miraPoner, solo su definición y el gancho; sinTurno, solo en mesa.js); «mira» se enciende en un único sitio; y al abrir, la Mesa no mira', async () => {
    const tx = async f => (await W.fetch(f + '?vc=' + Date.now())).text();
    const ix = await tx('index.html'), mods = [...ix.matchAll(/<script[^>]*\ssrc="([^"?]+)/g)].map(m => m[1]).filter(m => /\.js$/.test(m));
    const malas = [];
    for (const m of mods) {
      const t = await tx(m);
      t.split('\n').forEach((l, k) => {
        if (/^\s*\/\//.test(l)) return;
        if (/\bmiraPoner\(/.test(l) && !(m === 'mesa.js' && (/async function miraPoner\(/.test(l) || /if \(si\) return miraPoner\(\);/.test(l)))) malas.push(`${m}:${k + 1} miraPoner`);
        if (/\bsinTurno\b/.test(l) && m !== 'mesa.js') malas.push(`${m}:${k + 1} sinTurno`);
      });
    }
    igual(malas, [], 'entran en «mira» fuera del gancho de las pruebas');
    const mj = await tx('mesa.js');
    { const ls = mj.split('\n'), en = [];   // lote 4 (D-558): también al abrir con la Mesa en uso (arrancar) y al perder el turno (vvPerder)
      ls.forEach((l, i) => { if (/\bmira = true\b/.test(l) && !/^\s*\/\//.test(l)) { let j = i; while (j > 0 && !/^  (async )?function (\w+)/.test(ls[j])) j--; en.push((ls[j].match(/function (\w+)/) || [])[1]); } });
      igual(en, ['miraPoner', 'arrancarYa', 'vvPerder', 'nubeMira'], '«mira» se enciende en otro sitio'); }   // lote 5 (D-565): y con la Mesa en otro aparato (nubeMira); arrancar abre con arrancarYa
    ok(/M\._test\.sinTurno = async si => \{/.test(mj), 'sin el gancho de las pruebas');
    ok(/if \(NUBE\.activa && !mira && Date\.now\(\) - zfLeido > 110e3\) await zfLeer\(\);/.test(mj), 'lo que dijo Zernio se lee también mirando');
    await M.flush();
    await aMarco('../mesa/index.html', () => W.MESA && W.MESA.status && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 'la mesa recargada');
    igual([M._in.mira, M._in.tapada, M.status().locked], [false, false, false], 'abre mirando o tapada');
  });

  prueba('VC7', 'La tapa de siempre ya no sale (D-552, cambiado en el lote 4, D-558): con el turno, el «claim» de otra ventana deja esta mirando, sin tapa, con su cara y navegando; «Usar aquí» la devuelve al mismo tablero', async () => {
    const k0 = (await tablero([pub(1), pub(2)])).key; await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-12', slots: [pub(1, 'Foto', 3, '2026-12')], past: [], force: true });
    await M.open(k0); await hasta(() => M.board() && M.board().key === k0 && celda('r1'), 4000, 'el tablero');
    try {
      await vvOtra('vc7-otra');
      igual(vcEstado(), [true, false, true], 'mirando');
      ok(!q('#mesa .lock') && M._in.soloMira.activo(), 'hay tapa o no está su cara');
      await M._in.cabecera.ir('2026-12'); await hasta(() => M.board() && M.board().key !== k0, 4000, 'mirando, la cabecera no cambia de tablero');
      await M._in.cabecera.ir(MES); await hasta(() => M.board() && M.board().key === k0 && celda('r1'), 4000, 'de vuelta al tablero');
      ok(M._in.mira, 'navegar pidió el turno');
      await M._test.vv.usar();
      await hasta(() => !q('#mesa .lock') && !M.status().locked && M.board() && M.board().key === k0 && celda('r1'), 6000, '«Usar aquí»');
      igual(vcEstado(), [false, false, false], 'de vuelta');
      ok(!M._in.soloMira.activo(), 'con el turno, su cara sigue');
    } finally { await vvUsar(); }
  });
  // las aperturas públicas (MESA.open / openClient / init) que no llevan la marca de la interfaz: en «mira» piden el turno
  function vcPublicas() {
    const l = [], o0 = M.open, c0 = M.openClient, i0 = M.init, marca = x => !!(x && typeof x === 'object' && Object.getOwnPropertySymbols(x).length);
    M.open = function (k, o) { if (!marca(o)) l.push('open ' + k); return o0.apply(this, arguments); };
    M.openClient = function (id, o) { if (!marca(o)) l.push('openClient ' + id); return c0.apply(this, arguments); };
    M.init = function (cfg) { if (!marca(cfg)) l.push('init ' + (cfg && cfg.client)); return i0.apply(this, arguments); };
    return { l, fin: () => { M.open = o0; M.openClient = c0; M.init = i0; } };
  }
  prueba('VC8', 'Los módulos navegan por MESA._in.ir (D-553): la página personal (un aviso, un cliente, una historia, volver de una campaña), una campaña (su tablero, una publicación) y el calendario (un aviso, una vencida) nunca llaman en su código a MESA.open/openClient/init; y en «mira», un aviso de la página personal, una publicación de una campaña y un aviso del calendario abren su tablero sin pedir el turno ni escribir', async () => {
    // en el código: fuera de su ayudante irOpen / irCliente, ninguna llamada a la apertura pública
    for (const [f, ayud] of [['personal.js', 2], ['campanas.js', 1], ['calendario.js', 1]]) {
      const t = await (await W.fetch(`../mesa/${f}?vc8=${Date.now()}`)).text(), lin = t.split('\n').filter(l => !/^\s*\/\//.test(l));
      const pub = lin.filter(l => /\bM\.(open|openClient|init)\(/.test(l) && !/const ir(Open|Cliente) = /.test(l));
      igual(pub.map(l => l.trim().slice(0, 90)), [], `${f} abre con la apertura pública`);
      igual((t.match(/\bir(Open|Cliente) = \(?[a-z, ]*\)? =>/g) || []).length, ayud, `${f}: sus ayudantes irOpen / irCliente`);
    }
    const E = await vaEscena(), K2 = `${CLIENTE}-2026-12`;
    let P = null;
    try {
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-12', slots: [pub(1, 'Foto', 3, '2026-12')], past: [], force: true });
      await M.open(E.key); await hasta(() => celda('r1'), 4000, 'el tablero'); await M.flush();
      ok(await M._test.sinTurno(true), 'no entró en «mira»');
      P = vcPublicas();
      const n = await vcEscrituras(async () => {
        // la página personal: un aviso (data-pp="abrir") de otro tablero
        vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal'); await M.personal.render(); await espera(60);
        const b1 = D.createElement('button'); b1.type = 'button'; b1.dataset.pp = 'abrir'; b1.dataset.key = K2; b1.dataset.slot = `r1-2026-12`; q('.pp').append(b1); vaClic(b1);
        await hasta(() => M.board() && M.board().key === K2 && !M.personal.abierta(), 4000, 'el aviso abre su tablero'); b1.remove();
        M._in.closeDetail(); await espera(60);
        // una campaña: una publicación (data-pp="cmp-pub") de su tablero
        vaClic(q('.appbar .brand')); await hasta(() => M.personal.abierta(), 3000, 'la página personal otra vez'); await M.personal.render();
        await cnAbre(E.camp); const pg = q(`.pp .pp-ep.cmp[data-cmp="${E.camp}"]`);
        const b2 = D.createElement('button'); b2.type = 'button'; b2.dataset.pp = 'cmp-pub'; b2.dataset.key = E.key; b2.dataset.slot = 'r1'; pg.append(b2); vaClic(b2);
        await hasta(() => M.board() && M.board().key === E.key && q('.detail:not([hidden])'), 4000, 'la publicación de la campaña'); b2.remove();
        M._in.closeDetail(); await espera(60);
        // el calendario: un aviso (data-cal="av-abrir") de otro tablero
        const dl = D.createElement('div'); dl.className = 'detail'; dl.dataset.dlg = 'venc'; dl.hidden = false;
        const b3 = D.createElement('button'); b3.type = 'button'; b3.dataset.cal = 'av-abrir'; b3.dataset.key = K2; b3.dataset.slot = 'r1-2026-12'; dl.append(b3); q('#mesa').append(dl); vaClic(b3);
        await hasta(() => M.board() && M.board().key === K2, 4000, 'el aviso del calendario abre su tablero'); dl.remove();
        M._in.closeDetail(); await espera(80);
      });
      igual(P.l, [], 'en «mira» se abrió con la apertura pública (pide el turno)');
      igual(vcEstado(), [true, false, true], 'se pidió el turno al navegar');
      vcNada(n, 'los módulos, en «mira»');
    } finally { if (P) P.fin(); await vcSale(); if (M.personal.abierta()) paginaCerrada(); }
  });

  prueba('VC9', '«Del cliente» en «mira» (D-556): con su web (servidor simulado), abrir una publicación con un comentario sin leer no pregunta al servidor ni lo da por leído ni quita lo pendiente de su web; una sesión de un esporádico tampoco se lee; con el turno, sí (el control)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('vc9.jpg')]);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: 'uno' }, { tone: 'b', text: 'dos' }, { tone: 'c', text: 'tres' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } }); M.setEstado('r1', 'aprobar');
    await conWeb(async sv => {
      wbSesion();
      const r0 = await M.web.enviar(); ok(r0.ok, 'no se envió: ' + json(r0));
      const p1 = sv.db.publicaciones.find(x => x.caption === 'uno');
      sv.db.comentarios.push({ id: 'vc9c', cliente_id: CLIENTE, pid: p1.pid, version: p1.version, diapositiva: null, texto: 'COMENTARIO-VC9', autor_nombre: 'Ana', de_kevin: false, hora: new Date(Date.now() + 1000).toISOString(), resuelto: null });
      await M.web.leer(); await espera(60); await M.flush();
      ok(q('.cell[data-slot="r1"] .webmk'), 'sin la marca del comentario sin leer');
      const PEND = 'mesa-web-pend:' + CLIENTE; W.localStorage.setItem(PEND, JSON.stringify([{ slot: 'r1', id: 'vc9-pend' }]));
      ok(await M._test.sinTurno(true), 'no entró en «mira»');
      const k0 = sv.pedidos.length;
      try {
        const n = await vcEscrituras(async () => {
          M._in.openDetail('r1'); await espera(150);
          const sec = q('.detail .webdel'); ok(sec && /COMENTARIO-VC9/.test(sec.textContent), 'mirando no se ve lo guardado de «Del cliente»');
          M._in.closeDetail(); await espera(80);
          igual(await M.web.leerSes(CLIENTE), null, 'mirando se leyeron las sesiones');
        });
        igual(sv.pedidos.slice(k0).map(x => x.met + ' ' + x.ruta.split('?')[0]), [], 'mirando se preguntó al servidor');
        vcNada(n, '«Del cliente», en «mira»');
        ok(!W.localStorage.getItem('mesa-web-leido:' + p1.pid), 'mirando se dio por leído');
        igual(JSON.parse(W.localStorage.getItem(PEND) || '[]').map(x => x.id), ['vc9-pend'], 'mirando se quitó lo pendiente de su web');
        ok(q('.cell[data-slot="r1"] .webmk'), 'mirando se quitó la marca de sin leer');
        // el control: con el turno, abrirla lo da por leído y quita lo pendiente
        await M._test.sinTurno(false); await hasta(() => !M._in.mira && M.board(), 4000, 'el turno');
        M._in.openDetail('r1'); await hasta(() => W.localStorage.getItem('mesa-web-leido:' + p1.pid), 3000, 'con el turno, leído (la prueba no prueba nada)');
        igual(JSON.parse(W.localStorage.getItem(PEND) || '[]').length, 0, 'con el turno no se quitó lo pendiente');
        M._in.closeDetail(); await espera(60);
      } finally { W.localStorage.removeItem(PEND); await vcSale(); }
    });
  });

  prueba('VC10', 'Salir de «mira» con una apertura a medias (revisión del lote 3): MESA.open de una skill mientras la interfaz abre otro cliente en «mira» espera a que acabe y abre lo suyo; el otro tablero no se pisa con lo leído antes', async () => {
    const K1 = (await tablero([pub(1), pub(2)])).key;
    await M.addClient({ id: CLIENTE2, name: NOMBRE2, handle: '' });
    const r2 = await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(5)], past: [], force: true });
    await M.open(K1); await hasta(() => M.board() && M.board().key === K1 && celda('r1'), 4000, 'el tablero'); await M.flush();
    const s2 = ((await M._in.idbGet('boards', r2.key)) || {}).savedAt;
    try {
      ok(await M._test.sinTurno(true), 'no entró en «mira»');
      const c0 = M._test.cinturon().n;
      const p = M._in.ir.openClient(CLIENTE2);   // se cuenta tras su envoltorio (que espera a fueraQ): la skill, detrás, la espera
      const q1 = M.open(K1);   // una skill: pide el turno
      await Promise.all([p, q1]); await hasta(() => !M._in.switching(), 4000, 'las aperturas'); await espera(300); await M.flush();
      igual(M.board() && M.board().key, K1, 'ganó la apertura de «mira»: el tablero abierto no es el que pidió la skill');
      igual(vcEstado(), [false, false, false], 'no quedó con el turno');
      igual(M._in.curClient, CLIENTE, 'el cliente abierto no es el de la skill');
      igual(((await M._in.idbGet('boards', r2.key)) || {}).savedAt, s2, 'el tablero del otro cliente se guardó con lo leído mirando');
      igual(M._test.cinturon().n, c0, 'el cinturón vio algo');
      igual(M._in.miraAbriendo, 0, 'quedó una apertura de «mira» contada');
    } finally { await vcSale(); }
  });
  // ---- /varias-ventanas · lote 3 ----

  // ---- varias-ventanas · lote 4 ---- encender: varias ventanas del mismo navegador (D-558 a D-562)
  // =====================================================================================================
  // otra ventana de mentira: coge el cerrojo de la Mesa desde la página de la batería (el mismo origen: el mismo cerrojo que el
  // marco), contesta o no a «¿tiene el editor cambios?» y suelta el cerrojo cuando esta ventana pide el turno, como una de verdad
  function veOtra(o = {}) {
    let soltar = null, cogido = false; const oido = [];
    const tiene = new Promise(r => { navigator.locks.request('mesa-feed-tab', () => { cogido = true; r(); return new Promise(s => { soltar = s; }); }); });
    const bc = new BroadcastChannel('mesa-feed');
    bc.onmessage = e => { const d = e.data; if (!d) return; oido.push(d.t);
      if (d.t === 'vv-ed?' && o.ed != null) bc.postMessage({ t: 'vv-ed', id: 've-otra', q: d.q, ed: o.ed });
      if (d.t === 'vv-nube?' && o.nube) bc.postMessage({ t: 'vv-nube', id: 've-otra', q: d.q, ...o.nube });   // lote 5: de quién es la Mesa
      if (d.t === 'claim' && soltar) { soltar(); soltar = null; } };
    const suelta = () => { if (soltar) { soltar(); soltar = null; } };
    return { tiene, oido, cogido: () => cogido, suelta, decir: m => bc.postMessage(m), fin: () => { suelta(); bc.close(); } };
  }
  const veEst = () => { const e = q('#mesa .vv-est'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
  const vePreg = () => q('#mesa .lock.vv-preg');
  async function veFin() { try { M.libre.cerrar(); } catch (e) { /* */ } M._in.closeDetail(); M._in.clearToasts(); paginaCerrada(); await vvUsar(); }

  prueba('VE1', 'Perder el turno (D-558): el «claim» de otra ventana deja esta mirando, sin la tapa de antes, con su cara («Mirando», nadie más tiene la Mesa) y en el mismo tablero; el ⌘Z del tablero y el de la página personal se vacían (D-560); mirando, nada se escribe', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    try {
      await poner('r1', [await foto('ve1.jpg')]); ok(M._test.hist().undo > 0, 'sin un paso de ⌘Z');
      await hasta(() => M.personal && M.personal._p && M.personal._p.H, 4000, 'el ⌘Z de la página'); M.personal._p.H.u.push({ ve1: true });
      const k = M.board().key;
      await vvOtra('ve1-otra');
      igual(vcEstado(), [true, false, true], 'no mira');
      ok(!q('#mesa .lock') && !/abierta en otra pestaña/.test(q('#mesa').textContent), 'la tapa de antes sigue');
      ok(M._in.soloMira.activo() && typeof M._in.soloMira.alUsarAqui === 'function', 'sin su cara o sin «Usar aquí»');
      await hasta(() => veEst().startsWith('Mirando') && !/en uso/.test(veEst()), 3000, '«Mirando» solo (nadie tiene la Mesa)');
      igual([M.board() && M.board().key, M._test.hist().undo, M._test.hist().redo, M.personal._p.H.u.length, M.personal._p.H.r.length], [k, 0, 0, 0, 0], 'otro tablero o queda ⌘Z');
      const n = await vcEscrituras(async () => { M._in.render(); await espera(300); });
      vcNada(n, 'mirando');
    } finally { await veFin(); }
  });

  prueba('VE2', 'Al perder el turno (D-559): «Editar cliente» y «Nuevo cliente» se cierran como con su ×; la ventana de una publicación sigue abierta para mirar; los avisos con «Deshacer» se van; el editor con cambios sin aplicar se cierra y lo dice, una vez', async () => {
    await tablero([pub(1), pub(2)]); await poner('r1', [await foto('ve2.jpg')]); await M.flush();
    const pulsa = act => { const b = D.createElement('button'); b.type = 'button'; b.hidden = true; b.dataset.act = act; M._in.root().append(b); b.click(); b.remove(); };
    try {
      pulsa('editclient'); await hasta(() => q('form[data-form="editclient"]'), 3000, '«Editar cliente»');
      await vvOtra('ve2-a'); ok(!q('form[data-form="editclient"]') && !dialogo(), '«Editar cliente» sigue abierto mirando');
      await vvUsar();
      pulsa('newclient'); await hasta(() => dialogo() && dialogo().dataset.dlg === 'newclient', 3000, '«Nuevo cliente»');
      await vvOtra('ve2-b'); ok(!dialogo(), '«Nuevo cliente» sigue abierto mirando');
      await vvUsar();
      M._in.openDetail('r2'); await hasta(() => dialogo() && dialogo().dataset.slot === 'r2', 3000, 'la publicación');
      M._in.toast('Quitada · ve2', { action: 'Deshacer', onAction: () => {} });
      await vvOtra('ve2-c');
      ok(dialogo() && dialogo().dataset.slot === 'r2' && !dialogo().dataset.dlg, 'la ventana de la publicación se cerró');
      ok(!/Quitada · ve2/.test(toasts()), 'el aviso con «Deshacer» de esta ventana sigue');
      await vvUsar(); M._in.closeDetail();
      await abrirEditor('r1'); accion('add-txt'); M._in.clearToasts();
      await vvOtra('ve2-d');
      ok(!ed(), 'el editor sigue abierto');
      igual(qa('.toasts .toast').filter(t => t.textContent.includes('El editor tenía cambios sin aplicar: se han perdido.')).length, 1, 'el aviso del editor, una vez');
      ok(q('.toasts .toast[data-msg="vv-ed"][data-queda="1"]'), 'el aviso del editor no se queda hasta cerrarlo');
      M._in.toast('Otro aviso · ve2'); M._in.toast('Y otro · ve2'); await espera(4500);   // ni el tiempo ni otros avisos lo echan (revisión estética, F1)
      const av = q('.toasts .toast[data-msg="vv-ed"]'), cb = av && av.querySelector('button');
      ok(av && cb && cb.textContent === 'Cerrar', 'el aviso del editor se fue solo o sin «Cerrar»');
      if (cb) cb.click(); ok(!q('.toasts .toast[data-msg="vv-ed"]'), '«Cerrar» no lo quita');
    } finally { await veFin(); }
  });

  prueba('VE3', 'Lo que se estaba escribiendo entra antes de soltar el turno (D-559): el título de una tarea a medio escribir se guarda y la tarjeta se cierra', async () => {
    await tablero([pub(1)]); await sinTareas(); await M.flush();
    try {
      const t = await M.personal.tarea({ txt: 'Tarea VE3' });
      await paginaAbierta(); M.personal._p.abrirCard(t.id, { ed: true }); await hasta(() => ppCard() && ppCard().querySelector('[data-pp="ct"]'), 3000, 'la tarjeta');
      const tt = ppCard().querySelector('[data-pp="ct"]'); tt.focus(); tt.textContent = 'Tarea VE3 escrita'; tt.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      await vvOtra('ve3-otra'); await espera(200);
      const r = (await M.personal.tareas()).find(x => x.id === t.id);
      igual(r && r.txt, 'Tarea VE3 escrita', 'lo escrito no se guardó');
      ok(!ppCard() || !ppCard().classList.contains('ed'), 'la tarjeta sigue escribiéndose');
    } finally { await veFin(); }
  });

  prueba('VE4', '«Usar aquí» (D-562): coge el turno sin recargar y deja la ventana donde estaba: el mismo tablero, la publicación abierta, el feed a la misma altura y la página personal abierta; lee otra vez lo que la otra ventana guardó', async () => {
    const ps = []; for (let i = 1; i <= 15; i++) ps.push(pub(i)); const k = (await tablero(ps)).key; await M.flush();
    try {
      const feed = q('.feed'); ok(feed.scrollHeight > feed.clientHeight + 120, 'el feed no se desliza');
      feed.scrollTop = 140; await espera(60); const y0 = feed.scrollTop;
      M._in.openDetail('r3'); await hasta(() => dialogo() && dialogo().dataset.slot === 'r3', 3000, 'la publicación');
      await vvOtra('ve4-otra');
      const rec = await M._in.idbGet('boards', k); rec.slots.find(x => x.id === 'r2').name = rec.slots.find(x => x.id === 'r2').notionName = 'Foto 9.9'; rec.savedAt = vbMas(rec.savedAt);
      await vbPon('boards', k, rec);   // lo que guardó la otra ventana mientras esta miraba
      await M._test.vv.usar();
      igual([M._in.mira, M.status().locked, M.board() && M.board().key], [false, false, k], 'no cogió el turno o cambió de tablero');
      ok(dialogo() && dialogo().dataset.slot === 'r3', 'la publicación no sigue abierta');
      ok(Math.abs(q('.feed').scrollTop - y0) <= 2, `el feed saltó: ${y0} → ${q('.feed').scrollTop}`);
      igual(slot('r2').name, 'Foto 9.9', 'no leyó lo que guardó la otra ventana');
      M._in.closeDetail();
      await paginaAbierta(); await vvOtra('ve4-pp'); ok(M.personal.abierta(), 'mirando, la página personal se cerró');
      await M._test.vv.usar(); ok(!M._in.mira && M.personal.abierta(), '«Usar aquí» cerró la página personal');
      ok(!M._in.soloMira.activo() && M._in.soloMira.alUsarAqui === null, 'con el turno, su cara sigue');
    } finally { await veFin(); }
  });

  prueba('VE5', '«Usar aquí» con el editor de la otra ventana con cambios sin aplicar (D-562): pregunta («La otra ventana tiene cambios sin aplicar»), con «Cancelar» delante; Esc y «Cancelar» no cogen el turno; «Usar aquí» sí, y la otra lo suelta', async () => {
    await tablero([pub(1)]); await M.flush();
    let f = null;
    try {
      await vvOtra('ve5-otra'); f = veOtra({ ed: true }); await f.tiene;
      let p = M._test.vv.usar(); const o = await hasta(() => vePreg(), 3000, 'la pregunta');
      igual([o.querySelector('h3').textContent, o.querySelector('p').textContent, [...o.querySelectorAll('button')].map(b => b.textContent)],
        ['La otra ventana tiene cambios sin aplicar', 'El editor está abierto allí con cambios sin aplicar. Si usas la Mesa aquí, se pierden.', ['Cancelar', 'Usar aquí']], 'la pregunta');
      ok(D.activeElement && D.activeElement.dataset.vv === 'no', 'el foco no está en «Cancelar»');
      D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await p;
      ok(!vePreg() && M._in.mira && f.cogido() && !f.oido.includes('claim'), 'Esc cogió el turno');
      p = M._test.vv.usar(); await hasta(() => vePreg(), 3000, 'la pregunta otra vez');
      vaClic(vePreg().querySelector('[data-vv="no"]')); await p;
      ok(!vePreg() && M._in.mira && !f.oido.includes('claim'), '«Cancelar» cogió el turno');
      p = M._test.vv.usar(); await hasta(() => vePreg(), 3000, 'la pregunta, la tercera');
      vaClic(vePreg().querySelector('[data-vv="si"]')); await p;
      ok(!vePreg() && !M._in.mira && !M.status().locked && f.oido.includes('claim'), '«Usar aquí» no cogió el turno');
    } finally { if (f) f.fin(); await veFin(); }
  });

  prueba('VE6', '«Usar aquí» con una ventana que no contesta (colgada, o una Mesa de antes): espera un segundo y coge el turno sin preguntar (D-562)', async () => {
    await tablero([pub(1)]); await M.flush();
    let f = null;
    try {
      await vvOtra('ve6-otra'); f = veOtra({}); await f.tiene;
      let vista = false; const t0 = performance.now(), p = M._test.vv.usar();
      while (M._in.mira && performance.now() - t0 < 5000) { if (vePreg()) vista = true; await espera(30); }
      await p; const ms = performance.now() - t0;
      ok(!vista, 'preguntó sin respuesta');
      ok(ms >= 900 && ms < 4000, 'no esperó un segundo: ' + Math.round(ms) + ' ms');
      ok(!M._in.mira && !M.status().locked && f.oido.includes('vv-ed?'), 'no cogió el turno o no preguntó por el editor: ' + json(f.oido));
    } finally { if (f) f.fin(); await veFin(); }
  });

  prueba('VE7', 'El estado (D-561): «Mirando · en uso en otra ventana» mientras otra ventana tiene la Mesa; «Mirando» solo si nadie la tiene (al cerrar o recargar la que trabajaba, que lo avisa)', async () => {
    await tablero([pub(1)]); await M.flush();
    let f = null;
    try {
      await vvOtra('ve7-otra');
      await hasta(() => veEst().startsWith('Mirando') && !/en uso/.test(veEst()), 3000, '«Mirando» solo');
      f = veOtra({}); await f.tiene;
      f.decir({ t: 'claim', id: 've7-otra' });   // la que coge la Mesa lo dice
      await hasta(() => /^Mirando · en uso en otra ventana/.test(veEst()), 3000, '«Mirando · en uso en otra ventana»');
      f.suelta(); f.decir({ t: 'vv-suelta', id: 've7-otra' });   // y al cerrarse lo suelta y lo avisa
      await hasta(() => veEst().startsWith('Mirando') && !/en uso/.test(veEst()), 3000, '«Mirando» solo, tras cerrarse la otra');
      await M._test.vv.alDia(); await espera(300); ok(!/en uso/.test(veEst()), 'al volver a la ventana dice que está en uso');
    } finally { if (f) f.fin(); await veFin(); }
  });

  prueba('VE8', 'La ventana que trabaja contesta si su editor tiene cambios sin aplicar (D-562); una que mira no contesta', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('ve8.jpg')]); await M.flush();
    const ch = new W.BroadcastChannel('mesa-feed'), resp = {};
    ch.onmessage = e => { const d = e.data; if (d && d.t === 'vv-ed') resp[d.q] = d.ed; };
    const pide = async qq => { ch.postMessage({ t: 'vv-ed?', id: 've8', q: qq }); await espera(250); return resp[qq]; };
    try {
      igual(await pide('a'), false, 'sin el editor');
      await abrirEditor('r1'); igual(await pide('b'), false, 'el editor sin cambios');
      accion('add-txt'); igual(await pide('c'), true, 'el editor con cambios');
      M.libre.cerrar();
      await vvOtra('ve8-otra'); igual(await pide('d'), undefined, 'mirando, contesta');
    } finally { ch.close(); await veFin(); }
  });

  prueba('VE9', 'Mirando (D-559): lo que la otra ventana escribe se pinta pieza a pieza si la ventana está delante; escondida, espera, y al volver delante se pone al día de una vez; no escribe', async () => {
    const k = (await tablero([pub(1), pub(2)])).key; await M.flush();
    const escondida = v => { if (v) Object.defineProperty(D, 'visibilityState', { configurable: true, get: () => 'hidden' }); else delete D.visibilityState; };
    const otra = new W.BroadcastChannel('mesa-feed');
    const escribe = async nombre => { const rec = await M._in.idbGet('boards', k); rec.slots.find(x => x.id === 'r1').name = rec.slots.find(x => x.id === 'r1').notionName = nombre; rec.savedAt = vbMas(rec.savedAt); await vbPon('boards', k, rec); otra.postMessage({ t: 'piezas', id: 've9-otra', p: [['boards', k]] }); };
    try {
      await vvOtra('ve9-otra');
      const n = await vcEscrituras(async () => {
        await escribe('Foto 7.1'); await hasta(() => slot('r1').name === 'Foto 7.1' && celda('r1'), 3000, 'delante, la pieza pintada');
        escondida(true); await escribe('Foto 7.2'); await espera(700);
        igual([slot('r1').name, M._test.vv.estado().debe], ['Foto 7.1', true], 'escondida, pintó o no lo dejó a deber');
        escondida(false); D.dispatchEvent(new W.Event('visibilitychange'));
        await hasta(() => slot('r1').name === 'Foto 7.2' && !M._test.vv.estado().debe, 3000, 'al volver, al día');
      });
      igual(n.idb, ['put boards', 'put boards'], 'mirando, se escribió algo más que lo de la otra ventana');   // las dos de vbPon, de la otra ventana
      vcNada({ ...n, idb: [] }, 'mirando');
    } finally { escondida(false); otra.close(); await veFin(); }
  });

  prueba('VE10', 'Al abrir (D-558): con la Mesa en uso en otra ventana de este navegador, la nueva abre mirando, con su cara y «en uso en otra ventana», sin quitarle el turno; libre, abre como siempre', async () => {
    await tablero([pub(1)]); await M.flush();
    const f = veOtra({});
    try {
      await aMarco('../mesa/index.html', () => W.MESA && W.MESA.status && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 'la mesa recargada');
      await f.tiene;
      await hasta(() => M._in.mira && M._in.soloMira.activo() && /^Mirando · en uso en otra ventana/.test(veEst()), 4000, 'abrir mirando');
      igual([M.status().locked, M._in.tapada, !!q('#mesa .lock')], [true, false, false], 'tapada o con el turno');
      ok(f.cogido() && !f.oido.includes('claim'), 'le quitó el turno a la otra');
    } finally { f.fin(); await veFin(); }
    await aMarco('../mesa/index.html', () => W.MESA && W.MESA.status && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 'la mesa recargada, libre');
    igual([M._in.mira, M.status().locked, M._in.soloMira.activo()], [false, false, false], 'libre, no abre como siempre');
  });

  prueba('VE11', 'Los avisos de los módulos (D-559): mirando, «La mesa está abierta en otra pestaña…» pasa al aviso único de «solo mira» con «Usar aquí»; con el turno, nada cambia', async () => {
    await tablero([pub(1)]); await M.flush();
    try {
      for (const f of ['calendario.js', 'campanas.js', 'historias.js', 'sesiones.js']) {
        const t = await (await W.fetch(f + '?ve=' + Date.now())).text();
        ok(/X\.avisoTurno/.test(t), f + ' no usa avisoTurno');
        igual(t.split('\n').filter(l => /toast\([^)]*abierta en otra pestaña/.test(l) && !/avisoTurno/.test(l)).length, 0, f + ': un aviso suelto de otra pestaña');
      }
      M._in.clearToasts(); M._in.avisoTurno('VE11 con turno'); ok(toasts().includes('VE11 con turno') && !vaAviso(), 'con el turno, no avisa como siempre');
      await vvOtra('ve11-otra'); M._in.clearToasts();
      M._in.avisoTurno('VE11 mirando'); ok(vaAviso() && !toasts().includes('VE11 mirando'), 'mirando, el aviso suelto');
      ok(/Usar aquí/.test(vaAviso().textContent), 'el aviso sin «Usar aquí»');
    } finally { await veFin(); }
  });

  prueba('VE12', 'Un arrastre a medias al perder el turno se cancela como cuando el navegador se lleva el gesto (pointercancel): al soltar después no mueve nada', async () => {
    await tablero([pub(1), pub(2), pub(3)]); await poner('r1', [await foto('ve12.jpg')]); await M.flush();
    try {
      const c = celda('r1'), d = celda('r3'), orden = () => json(M.board().slots.map(s => [s.id, s.photos]));
      const o0 = orden(); let cancel = 0; c.addEventListener('pointercancel', () => { cancel++; });
      const r = c.getBoundingClientRect(), b = { bubbles: true, cancelable: true, composed: true, view: W, pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: r.left + 20, clientY: r.top + 20, button: 0, buttons: 1 };
      c.dispatchEvent(new W.PointerEvent('pointerdown', b));
      c.dispatchEvent(new W.PointerEvent('pointermove', { ...b, clientX: b.clientX + 30, clientY: b.clientY + 30 }));
      await vvOtra('ve12-otra');
      igual(cancel, 1, 'sin pointercancel');
      const r2 = d.getBoundingClientRect();
      W.dispatchEvent(new W.PointerEvent('pointermove', { ...b, clientX: r2.left + 20, clientY: r2.top + 20 }));
      d.dispatchEvent(new W.PointerEvent('pointerup', { ...b, buttons: 0, clientX: r2.left + 20, clientY: r2.top + 20 })); await espera(200);
      igual(orden(), o0, 'el arrastre movió algo');
    } finally { await veFin(); }
  });

  prueba('VE13', 'Una skill que abre (MESA.open) desde una ventana que mira pide el turno: deja de mirar, sin su cara ni «Usar aquí» (D-553, D-558)', async () => {
    const k = (await tablero([pub(1)])).key; await M.flush();
    try {
      await vvOtra('ve13-otra');
      await M.open(k);
      igual([M._in.mira, M.status().locked, M._in.soloMira.activo(), M._in.soloMira.alUsarAqui, M.board() && M.board().key], [false, false, false, null, k], 'sigue mirando');
      ok(!q('#mesa .vv-est'), 'el estado sigue en la cabecera');
    } finally { await veFin(); }
  });

  // ---- la revisión en frío del lote 4 ----
  prueba('VE14', 'Una apertura de esta ventana (una skill, MESA.open) que pide el turno mientras lo suelta no lo pierde: espera a que acabe de soltarlo, sin la tapa de antes, y lo coge otra vez con el cerrojo (revisión en frío)', async () => {
    const k = (await tablero([pub(1)])).key; await M.flush();
    try {
      const t0 = performance.now(), p = M._test.vv.perder(), o = M.open(k);
      await p; await o;
      await hasta(() => !M._in.mira && !M.status().locked, 4000, 'que coja otra vez el turno');
      ok(performance.now() - t0 < 2500, 'esperó a su propia apertura: ' + Math.round(performance.now() - t0) + ' ms');
      const l = await navigator.locks.query();
      ok((l.held || []).some(x => x.name === 'mesa-feed-tab'), 'con el turno y sin el cerrojo: ' + json(l.held));
      igual([M._in.mira, M.status().locked, M.board() && M.board().key, !!q('#mesa .lock')], [false, false, k, false], 'otro estado');
    } finally { await veFin(); }
  });

  prueba('VE15', 'Una apertura de la interfaz a medias al perder el turno acaba antes de soltarlo (revisión en frío): después de soltarlo no se escribe nada ni frena el cinturón', async () => {
    const K1 = (await tablero([pub(1), pub(2)])).key;
    await M.addClient({ id: CLIENTE2, name: NOMBRE2, handle: '' });
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(5)], past: [], force: true });
    await M.open(K1); await hasta(() => M.board() && M.board().key === K1 && celda('r1'), 4000, 'el tablero'); await M.flush();
    try {
      const c0 = M._test.cinturon().n;
      const p = M._in.ir.openClient(CLIENTE2); ok(M._in.switching(), 'la apertura no está en marcha al soltar el turno');
      const pe = M._test.vv.perder();
      await pe; ok(M._in.mira, 'no mira');
      const n = await vcEscrituras(async () => { await p.catch(() => null); await hasta(() => !M._in.switching(), 4000, 'la apertura'); await espera(300); });
      vcNada(n, 'tras soltar el turno');
      igual(M._test.cinturon().n, c0, 'el cinturón frenó algo');
    } finally { await veFin(); }
  });

  prueba('VE16', '«Usar aquí» con la página personal cerrada vuelve a leer las tareas: una tarea que la otra ventana guardó mientras esta miraba está al coger el turno (revisión en frío)', async () => {
    await tablero([pub(1)]); await sinTareas(); await M.flush();
    try {
      const t0 = await M.personal.tarea({ txt: 'Tarea VE16' }); await M.personal._p.cargarTK();
      await vvOtra('ve16-otra');
      const t = new Date().toISOString(), id = 'tk-ve16';
      await vbPon('tareas', id, { id, tipo: 'tarea', txt: 'Tarea VE16 de la otra ventana', creada: t, at: t });
      const r0 = await M._in.idbGet('tareas', t0.id); await vbPon('tareas', t0.id, { ...r0, txt: 'Tarea VE16 cambiada allí', at: t });
      await M._test.vv.usar();
      ok(!M._in.mira && !M.status().locked, 'sigue mirando');
      ok(M.personal._p.TK.has(id), 'no leyó la tarea que guardó la otra ventana');
      igual(M.personal._p.TK.get(t0.id) && M.personal._p.TK.get(t0.id).txt, 'Tarea VE16 cambiada allí', 'no leyó la tarea que cambió la otra ventana');
    } finally { await veFin(); await sinTareas(); }
  });

  prueba('VE17', 'El nombre de un esporádico a medio escribir entra al perder el turno, como con un clic fuera (revisión en frío)', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e } = await epCliente('ve17esp', 'Esporádico VE17');
      await epAbre(e.id);
      const im = await hasta(() => q(`.pp-ep-cob [data-id="${e.id}c1"] [data-co="imp"]`) || q('.pp-ep-cob [data-co="imp"]'), 3000, 'el importe de su cobro');
      im.focus(); im.select(); D.execCommand('insertText', false, '800'); igual(im.value, '800', 'no se escribió el importe');   // como al teclear: «change» llega al salir del campo
      await vvOtra('ve17-imp'); await espera(300);
      igual(((await M._in.idbGet('cobros', e.id + 'c1')) || {}).base, 800, 'el importe a medio escribir no se guardó al salir del campo');
      await vvUsar(); await epAbre(e.id);
      ppRaton(q('.pp-ep-nom'), 'click', 1); await hasta(() => q('.pp-ep-nom') && q('.pp-ep-nom').isContentEditable, 2000, 'que se escriba');
      const n = q('.pp-ep-nom'); n.textContent = 'Esporádico VE17 nuevo'; n.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      await vvOtra('ve17-otra'); await espera(200);
      igual(((await M._in.idbGet('tareas', e.id)) || {}).txt, 'Esporádico VE17 nuevo', 'el nombre no se guardó');
      ok(!q('.pp-ep-nom') || !q('.pp-ep-nom').isContentEditable, 'sigue escribiéndose mirando');
    } finally { await veFin(); await epFin(); }
  });

  prueba('VE18', 'La pregunta de «Usar aquí» (revisión en frío): Tab y ⇧Tab no salen de sus dos botones; si una Mesa más nueva la tapa y se va, «Usar aquí» acaba sin coger el turno y el foco vuelve donde estaba', async () => {
    await tablero([pub(1)]); await M.flush();
    let f = null;
    try {
      await vvOtra('ve18-otra'); f = veOtra({ ed: true }); await f.tiene;
      const b0 = q('#mesa .vv-est button') || q('#mesa .bar button'); ok(b0, 'sin un botón en la cabecera'); b0.focus(); const a0 = D.activeElement;
      const p = M._test.vv.usar(), o = await hasta(() => vePreg(), 3000, 'la pregunta');
      const tab = sh => D.activeElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Tab', shiftKey: !!sh, bubbles: true, cancelable: true }));
      tab(); igual(D.activeElement.dataset.vv, 'si', 'Tab no va a «Usar aquí»');
      tab(); igual(D.activeElement.dataset.vv, 'no', 'Tab sale de la pregunta');
      tab(true); igual(D.activeElement.dataset.vv, 'si', '⇧Tab sale de la pregunta');
      o.remove();
      igual(await Promise.race([p.then(() => 'fin'), espera(2000).then(() => 'colgada')]), 'fin', '«Usar aquí» espera a una pregunta que ya no está');
      ok(M._in.mira && !f.oido.includes('claim'), 'cogió el turno sin contestar');
      ok(D.activeElement === a0, 'el foco no volvió a donde estaba');
    } finally { if (f) f.fin(); await veFin(); }
  });

  prueba('VE19', 'Al perder el turno (revisión en frío): un aviso con «Deshacer» que se queda (el del ojo) se va; una sesión eliminada cuyo «Deshacer» aún vivía sale de su web ya, antes de soltar el turno', async () => {
    await tablero([pub(1)]); await sinTareas(); await M.flush();
    await taSes('ss-ve19', { txt: 'Sesión VE19', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE] });
    const q0 = M.cfg.quitarMs, f0 = M.web.quitarSesion, van = [];
    M.cfg.quitarMs = 600000;
    M.web.quitarSesion = async a => { van.push([a && a.id, M._in.mira]); return { ok: true }; };
    try {
      await M.personal._p.cargarTK();
      ok(await M.personal.eliminar('ss-ve19'), 'no se eliminó');
      M._in.toast('Lo verá VE19 en su web', { action: 'Deshacer', key: 'web-ojo', queda: true, ms: 10000, onAction: () => {} });
      await vvOtra('ve19-otra');
      igual(van.map(x => x[0]), ['ss-ve19'], 'la sesión no salió de su web al perder el turno');
      ok(van.length === 1 && van[0][1] === false, 'salió ya mirando: ' + json(van));
      ok(!/Lo verá VE19/.test(toasts()) && !/Sesión eliminada/.test(toasts()), 'un aviso con «Deshacer» sigue: ' + toasts());
    } finally { M.cfg.quitarMs = q0; M.web.quitarSesion = f0; await veFin(); await sinTareas(); }
  });

  prueba('VE20', 'Una skill que abre (MESA.open) desde una ventana que mira, con la página personal cerrada, vuelve a leer las tareas que la otra ventana cambió (revisión en frío, segunda ronda)', async () => {
    const k = (await tablero([pub(1)])).key; await sinTareas(); await M.flush();
    try {
      const t0 = await M.personal.tarea({ txt: 'Tarea VE20' }); await M.personal._p.cargarTK();
      await vvOtra('ve20-otra');
      const r0 = await M._in.idbGet('tareas', t0.id); await vbPon('tareas', t0.id, { ...r0, txt: 'Tarea VE20 cambiada allí', at: new Date().toISOString() });
      await M.open(k);
      ok(!M._in.mira && !M.status().locked, 'sigue mirando');
      await hasta(() => M.personal._p.TK.get(t0.id) && M.personal._p.TK.get(t0.id).txt === 'Tarea VE20 cambiada allí', 3000, 'que lea la tarea que cambió la otra ventana');
    } finally { await veFin(); await sinTareas(); }
  });

  prueba('VE21', 'Un «Aplicar» del editor a medias al perder el turno acaba y se guarda antes de soltarlo, sin el aviso de cambios perdidos (revisión en frío, segunda ronda)', async () => {
    const k = (await tablero([pub(1), pub(2)])).key; await poner('r1', [await foto('ve21.jpg')]); await M.flush();
    try {
      const f0 = slot('r1').photos[0];
      await abrirEditor('r1'); accion('add-txt'); await espera(80);
      accion('aplicar'); ok(M.libre.aplicando(), '«Aplicar» no está en marcha');
      await M._test.vv.perder();
      ok(M._in.mira, 'no mira');
      const rec = await M._in.idbGet('boards', k), r1 = rec && rec.slots.find(x => x.id === 'r1');
      ok(r1 && r1.photos && r1.photos[0] && r1.photos[0] !== f0, 'lo aplicado no se guardó: ' + json(r1 && r1.photos));
      ok(!M.libre.abierto(), 'el editor sigue abierto mirando');
      ok(!q('.toasts .toast[data-msg="vv-ed"]'), 'dice que el editor tenía cambios sin aplicar');
    } finally { await veFin(); }
  });
  // ---- /varias-ventanas · lote 4 ----

  // ---- varias-ventanas · lote 5 ---- entre navegadores u ordenadores: la nube (D-565 a D-570)
  // =====================================================================================================
  // un servidor de mentira (nunca la red) con lo del esquema 9: quién tiene la Mesa, su petición, su editor, «Cancelar» y la bajada
  const VF_OTRO = 'mac-safari-a1b2c3d4e5f60718', VF_OTRO_N = 'Mac · Safari (a1b2)', VF_OTRO2 = 'win-edge-9f8e7d6c5b4a3210';
  function vfMundo(o = {}) {
    const llamadas = [], reg = new Map(); let orden = 0, turno = 1;
    const E = { tiene: o.tiene === undefined ? VF_OTRO : o.tiene, editor: o.editor == null ? null : o.editor, latidoHace: o.latidoHace || 0, pide: null, cola: 0, rechazo: null, alPedir: null };
    const base = () => ({ ok: true, epoca: 'e-vf', hora: new Date().toISOString(), version_minima: '0.0', con_editor: true });
    const T = d => ({ ...base(), turno, orden, tuyo: !!E.tiene && E.tiene === d, libre: !E.tiene, total: reg.size,
      tiene: E.tiene ? { dispositivo: E.tiene, desde: new Date(Date.now() - 3600e3).toISOString(), latido: new Date(Date.now() - E.latidoHace * 1000).toISOString(), latido_hace: E.latidoHace, cola: E.cola, editor: E.editor } : null,
      pide: E.pide ? { dispositivo: E.pide, hace: 0, ultima_hace: 0, tuyo: E.pide === d } : null });
    const sv = { rpc: async (fn, a) => {
      a = JSON.parse(JSON.stringify(a || {})); llamadas.push({ fn, a });
      if (fn === 'mesa_turno_ver') return T(a.dispositivo);
      if (fn === 'mesa_turno_pedir') { if (E.tiene !== a.dispositivo) E.pide = a.dispositivo; const r = T(a.dispositivo); if (E.alPedir) E.alPedir(E); return r; }
      if (fn === 'mesa_turno_no_pedir') { if (E.pide === a.dispositivo) E.pide = null; return T(a.dispositivo); }
      if (fn === 'mesa_turno_latido') { if (E.rechazo) return { ok: false, error: E.rechazo, epoca: 'e-vf' }; if (E.tiene !== a.dispositivo) return { ok: false, error: { codigo: 'turno', http: 423, dispositivo: E.tiene }, epoca: 'e-vf' }; E.editor = 'editor' in a ? a.editor : null; return T(a.dispositivo); }
      if (fn === 'mesa_turno_reclamar') { if (E.tiene && E.tiene !== a.dispositivo && !a.forzar) return { ok: false, error: { codigo: 'turno', http: 423, dispositivo: E.tiene }, epoca: 'e-vf' }; if (E.tiene !== a.dispositivo) { E.tiene = a.dispositivo; turno++; } E.pide = null; E.editor = null; return T(a.dispositivo); }
      if (fn === 'mesa_turno_soltar') { E.tiene = null; E.editor = null; return T(a.dispositivo); }
      if (fn === 'mesa_bajar') { const l = [...reg.values()].filter(x => x.orden > a.desde).sort((x, y) => x.orden - y.orden), p = l.slice(0, a.limite || 500); return { ...base(), filas: JSON.parse(JSON.stringify(p)), hasta: p.length ? p[p.length - 1].orden : orden, mas: l.length > p.length, orden }; }
      if (fn === 'mesa_actividad') return { ...base(), filas: [], hasta: a.desde, mas: false };
      if (fn === 'mesa_escribir') return { ...base(), turno, orden, resultados: a.cambios.map(c => { const k = c.almacen + '|' + c.clave, v = reg.get(k), nv = (v ? v.version : 0) + 1; orden++; reg.set(k, { almacen: c.almacen, clave: c.clave, valor: JSON.parse(JSON.stringify(c.valor)), version: nv, orden, borrado: c.valor === null, dispositivo: a.dispositivo, turno }); return { almacen: c.almacen, clave: c.clave, estado: 'ok', version: nv, orden }; }) };
      return { ok: false, error: { codigo: 'forma', http: 400 } };
    } };
    const al = { subir: async () => true, archivo: async () => { throw Object.assign(new Error('no está'), { status: 404 }); }, listar: async () => [] };
    const escribir = (a, k, valor) => { orden++; const v = reg.get(a + '|' + k); reg.set(a + '|' + k, { almacen: a, clave: k, valor: JSON.parse(JSON.stringify(valor)), version: (v ? v.version : 0) + 1, orden, borrado: valor == null, dispositivo: E.tiene || VF_OTRO, turno }); };
    return { sv, al, E, reg, llamadas, escribir, fns: () => llamadas.map(l => l.fn), latidos: () => llamadas.filter(l => l.fn === 'mesa_turno_latido'), valor: (a, k) => (reg.get(a + '|' + k) || {}).valor };
  }
  // la nube abierta como al arrancar (mesa.js, nubeAbrir) contra ese servidor
  async function vfAbrir(F) { M._in.NUBE.activa = true; await M._in.diario.vaciar(); M.nube._con(F.sv, F.al); await M._test.vv.nubeAbrir(); }
  async function vfFin() {   // cada paso aparte: un fallo no deja la nube encendida para la prueba siguiente
    for (const f of [() => M.libre.cerrar(), () => M._in.closeDetail(), () => M._in.clearToasts(), () => paginaCerrada(), () => M._test.vv.nubeFuera()]) { try { f(); } catch (e) { /* */ } }
    await nbLimpiar(); await vvUsar();
  }
  const vfToast = re => qa('#mesa .toasts .toast').some(t => re.test(t.textContent));

  prueba('VF1', 'La Mesa abierta en otro aparato no tapa (D-565): al abrir, esta ventana mira —sin tapa, en el mismo tablero, «Mirando · en uso en <aparato>» y «Usar aquí»—, el estado de la nube calla mientras todo va bien, «Mirando…» abre el panel de la nube y nada se escribe ni se pide; status().locked sigue en true', async () => {
    const k = (await tablero([pub(1), pub(2)])).key; await M.flush();
    const F = vfMundo();
    try {
      await vfAbrir(F);
      igual(vcEstado(), [true, false, true], 'no mira, o tapa');
      ok(!q('#mesa .lock'), 'queda una tapa: ' + ((q('#mesa .lock') || {}).textContent || '').slice(0, 120));
      igual(M.board() && M.board().key, k, 'otro tablero');
      await hasta(() => /^Mirando · en uso en Mac · Safari \(a1b2\)/.test(veEst()) && q('#mesa .vv-est .vv-usar'), 3000, 'el estado: ' + veEst());
      ok(M._test.vv.estado().baja, 'esta ventana, con el cerrojo, no es la que baja');
      const chip = q('.appbar .nubest');
      ok(chip && chip.textContent === 'Mirando' && W.getComputedStyle(chip).display === 'none', 'el estado de la nube se ve o dice otra cosa: ' + (chip && chip.textContent));
      const t = q('#mesa .vv-est .vv-txt');
      ok(t && t.dataset.nube === 'panel' && t.getAttribute('role') === 'button' && t.tabIndex === 0, '«Mirando…» no es la puerta del panel');
      t.click(); await hasta(() => q('.detail[data-dlg="nube"]:not([hidden])'), 3000, 'el panel de la nube'); M._in.closeDetail();
      const n = await vcEscrituras(async () => { M._in.render(); await espera(300); }); vcNada(n, 'mirando');
      ok(!F.fns().some(f => /pedir|reclamar|escribir|latido/.test(f)), 'habló de más con el servidor: ' + json(F.fns()));
    } finally { await vfFin(); }
  });

  prueba('VF2', 'Lo que cambia en el otro aparato llega sin recargar (D-565): una mirada baja el tablero que se ve y pinta solo esa pieza, las otras ventanas la oyen por el canal, y el estado dice quién tiene la Mesa (otro aparato, o «Mirando» solo si está libre)', async () => {
    const k = (await tablero([pub(1), pub(2)])).key; await M.flush();
    const F = vfMundo(), oido = [], bc = new BroadcastChannel('mesa-feed'); bc.onmessage = e => oido.push(e.data);
    try {
      await vfAbrir(F);
      const rec = JSON.parse(JSON.stringify(await M._in.idbGet('boards', k)));
      rec.slots.find(x => x.id === 'r1').memo = 'escrito en el otro'; rec.savedAt = new Date(Date.now() + 5000).toISOString();
      F.escribir('boards', k, rec);
      const c2 = celda('r2');
      const m = await M.nube._mirarMac();
      ok(m && m.nuevos >= 1, 'la mirada no bajó nada: ' + json(m));
      await hasta(() => slot('r1') && slot('r1').memo === 'escrito en el otro', 3000, 'el cambio pintado');
      ok(celda('r2') === c2, 'se rehízo el feed entero');
      await hasta(() => oido.some(d => d && d.t === 'piezas' && (d.p || []).some(x => x[0] === 'boards' && x[1] === k)), 2000, 'que las otras ventanas lo oigan');
      igual(M._in.mira, true, 'dejó de mirar');
      F.E.tiene = VF_OTRO2; await M.nube._mirarMac();
      await hasta(() => /^Mirando · en uso en Windows · Edge \(9f8e\)/.test(veEst()), 2000, 'quién la tiene ahora: ' + veEst());
      F.E.tiene = null; await M.nube._mirarMac();
      await hasta(() => /^Mirando(?! ·)/.test(veEst()), 2000, '«Mirando» solo, libre: ' + veEst());
      ok(!F.fns().some(f => /pedir|reclamar|escribir/.test(f)), 'con la Mesa libre, la cogió: ' + json(F.fns()));
    } finally { bc.close(); await vfFin(); }
  });

  prueba('VF3', '«Usar aquí» con el editor del otro aparato con cambios sin aplicar (D-567): pregunta «<aparato> tiene cambios sin aplicar», con «Cancelar» delante, y «Cancelar» no la pide; «Usar aquí» la pide (D-254) y, al cogerla, guarda dónde estaba para volver tras recargar (D-566)', async () => {
    const k = (await tablero([pub(1), pub(2)])).key; await M.flush();
    const F = vfMundo({ editor: true });
    try {
      await vfAbrir(F);
      await hasta(() => q('#mesa .vv-est .vv-usar'), 3000, '«Usar aquí»');
      q('#mesa .vv-est .vv-usar').click();
      const p = await hasta(() => vePreg(), 3000, 'la pregunta');
      igual(p.querySelector('h3').textContent, `${VF_OTRO_N} tiene cambios sin aplicar`, 'su título');
      igual(D.activeElement && D.activeElement.dataset.vv, 'no', '«Cancelar» no tiene el foco');
      p.querySelector('[data-vv="no"]').click(); await espera(150);
      ok(!vePreg() && !F.fns().includes('mesa_turno_pedir'), '«Cancelar» la pidió');
      ok(M._in.mira && M._test.vv.estado().baja, 'dejó de mirar');
      F.E.alPedir = E => { E.tiene = null; E.editor = null; };   // el otro sube y la suelta enseguida
      q('#mesa .vv-est .vv-usar').click();
      (await hasta(() => vePreg(), 3000, 'la pregunta otra vez')).querySelector('[data-vv="si"]').click();
      await hasta(() => M.nube._nucleo() && M.nube._nucleo()._recargas >= 1, 9000, 'que la coja y recargue');
      ok(F.fns().includes('mesa_turno_pedir') && F.fns().includes('mesa_turno_reclamar'), 'no la pidió ni reclamó: ' + json(F.fns()));
      const v = JSON.parse(W.sessionStorage.getItem('mesa-vv-volver') || 'null');
      ok(v && v.v && v.v.k === k && Date.now() - v.t < 15000, 'no guardó dónde estaba: ' + json(v));
    } finally { W.sessionStorage.removeItem('mesa-vv-volver'); await vfFin(); }
  });

  prueba('VF4', '«<aparato> no contesta» (D-254, D-566): sale encima de la ventana que mira con «Cancelar», «Esperar más» y «Usarla aquí»; «Cancelar» la quita, retira la petición (esquema 9) y la ventana sigue mirando', async () => {
    await tablero([pub(1)]); await M.flush();
    const F = vfMundo({ latidoHace: 40 });
    try {
      await vfAbrir(F);
      await hasta(() => q('#mesa .vv-est .vv-usar'), 3000, '«Usar aquí»');
      q('#mesa .vv-est .vv-usar').click();
      const c = await hasta(() => q('#mesa .nubelock [data-nube="cancelar"]'), 5000, '«no contesta»');
      const lk = q('#mesa .nubelock');
      ok(/Mac · Safari \(a1b2\) no contesta/.test(lk.textContent) && lk.querySelector('[data-nube="esperar"]') && lk.querySelector('[data-nube="forzar"]'), 'sin su título, «Esperar más» o «Usarla aquí»: ' + lk.textContent.slice(0, 200));
      ok(F.E.pide, 'no la pidió');
      c.click(); await hasta(() => !q('#mesa .nubelock'), 2000, 'que «Cancelar» la quite');
      await hasta(() => F.fns().includes('mesa_turno_no_pedir') && F.E.pide == null, 2000, 'que retire la petición');
      ok(M._in.mira && M._test.vv.estado().baja && /en uso en Mac · Safari \(a1b2\)/.test(veEst()), 'no sigue mirando: ' + veEst());
      igual(M.nube._nucleo().estado().fase, 'pausada', 'la nube no volvió a «pausada»');
      ok(!F.fns().includes('mesa_turno_reclamar'), 'la cogió');
    } finally { await vfFin(); }
  });

  prueba('VF5', 'El aparato que cede la Mesa mira, sin tapa (D-565): lo último (aún sin guardar) sube antes de soltarla, después esta ventana mira con «en uso en <aparato>», en el mismo tablero y con el ⌘Z vacío', async () => {
    const k = (await tablero([pub(1), pub(2)])).key; await M.flush();
    const F = vfMundo({ tiene: null });
    try {
      await vfAbrir(F);
      igual(vcEstado(), [false, false, false], 'no abrió con el turno');
      M._test.setMemo('r1', 'lo último de aquí');   // aún en su temporizador
      F.E.pide = VF_OTRO;
      await hasta(() => M._in.mira, 9000, 'que ceda y mire');
      await hasta(() => !q('#mesa .nubelock'), 4000, 'que quite el aviso de «pasa a»');
      ok(/en uso en Mac · Safari \(a1b2\)/.test(veEst()), 'el estado: ' + veEst());
      ok(!q('#mesa .lock'), 'queda una tapa');
      const r = F.valor('boards', k), fs = F.fns();
      ok(r && r.slots.find(x => x.id === 'r1').memo === 'lo último de aquí', 'lo último no subió: ' + json(r && r.slots.find(x => x.id === 'r1')));
      ok(fs.lastIndexOf('mesa_escribir') >= 0 && fs.lastIndexOf('mesa_escribir') < fs.indexOf('mesa_turno_soltar'), 'soltó antes de subir: ' + json(fs));
      igual([M.board() && M.board().key, M._test.hist().undo], [k, 0], 'otro tablero o queda ⌘Z');
    } finally { await vfFin(); }
  });

  prueba('VF6', 'La Mesa cogida en otro aparato (D-565): esta ventana deja de escribir y mira; el editor con cambios sin aplicar se cierra y lo dice, y un aviso dice dónde se abrió', async () => {
    await tablero([pub(1), pub(2)]); await poner('r1', [await foto('vf6.jpg')]); await M.flush();
    const F = vfMundo({ tiene: null });
    try {
      await vfAbrir(F);
      await abrirEditor('r1'); accion('add-txt'); await espera(80);
      ok(M._in.xfer.edPendiente(), 'el editor sin cambios');
      F.E.rechazo = { codigo: 'turno', http: 423, dispositivo: VF_OTRO }; F.E.tiene = VF_OTRO;
      await hasta(() => M._in.mira, 9000, 'que mire');
      ok(!M.libre.abierto(), 'el editor sigue abierto');
      await hasta(() => q('.toasts .toast[data-msg="vv-ed"]'), 2000, 'el aviso del editor');
      await hasta(() => vfToast(/La Mesa se abrió en Mac · Safari \(a1b2\): esta ventana mira/), 2000, 'el aviso de dónde se abrió');
      ok(!q('#mesa .lock') && /en uso en Mac · Safari \(a1b2\)/.test(veEst()), 'tapa, o el estado: ' + veEst());
    } finally { await vfFin(); }
  });

  prueba('VF7', 'Tras recargar por «Usar aquí» (D-566): la ventana abre donde estaba —su tablero y la publicación abierta—; lo guardado se usa una vez y uno de hace más de 2 minutos no', async () => {
    const k = (await tablero([pub(1), pub(2)])).key; await M.flush();
    try {
      W.sessionStorage.setItem('mesa-vv-volver', JSON.stringify({ t: Date.now(), v: { k, c: CLIENTE, pp: false, slot: 'r2', idx: 0, sc: [] } }));
      await M._test.vv.trasRecargar();
      await hasta(() => { const d = q('.detail:not([hidden])'); return d && d.dataset.slot === 'r2'; }, 3000, 'la publicación abierta');
      ok(!W.sessionStorage.getItem('mesa-vv-volver'), 'lo guardado sigue');
      M._in.closeDetail(); await espera(100);
      W.sessionStorage.setItem('mesa-vv-volver', JSON.stringify({ t: Date.now() - 180000, v: { k, c: CLIENTE, pp: false, slot: 'r1', idx: 0, sc: [] } }));
      await M._test.vv.trasRecargar(); await espera(250);
      ok(!q('.detail:not([hidden])'), 'abrió lo de hace 3 minutos');
    } finally { W.sessionStorage.removeItem('mesa-vv-volver'); M._in.closeDetail(); }
  });

  prueba('VF8', 'Una ventana sin el cerrojo pregunta a la que lo tiene de quién es la Mesa (D-565): «Mirando · en uso en <aparato>» si esa mira por la nube, «en uso en otra ventana» si trabaja; el aviso de «solo mira» nombra el aparato', async () => {
    await tablero([pub(1)]); await M.flush();
    const nube = { aqui: true, quien: VF_OTRO_N }, o = veOtra({ nube });   // lo que contesta se puede cambiar después
    try {
      M._in.NUBE.activa = true;
      await vvOtra('vf8-otra'); await o.tiene;
      await M._test.vv.quien();
      await hasta(() => /^Mirando · en uso en Mac · Safari \(a1b2\)/.test(veEst()), 2000, 'el estado: ' + veEst());
      M._in.soloMira.avisar(); await hasta(() => vfToast(/Esta ventana solo mira: la Mesa se está usando en Mac · Safari \(a1b2\)\./), 2000, 'el aviso de «solo mira»');
      nube.aqui = false; delete nube.quien;   // la que tiene el cerrojo trabaja
      await M._test.vv.quien();
      await hasta(() => /^Mirando · en uso en otra ventana/.test(veEst()), 3000, 'el estado: ' + veEst());
    } finally { o.fin(); M._in.NUBE.activa = false; await veFin(); }
  });

  prueba('VF9', 'El editor con cambios sin aplicar va en el latido (D-567): sin cambios, «false»; con cambios, «true» en el latido siguiente; al cerrarlo, «false» otra vez', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('vf9.jpg')]); await M.flush();
    const F = vfMundo({ tiene: null });
    try {
      await vfAbrir(F);
      await hasta(() => F.latidos().length, 4000, 'un latido');
      igual(F.latidos().pop().a.editor, false, 'sin el editor abierto');
      await abrirEditor('r1'); accion('add-txt'); await espera(80);
      await hasta(() => F.latidos().pop().a.editor === true, 4000, 'el latido con el editor con cambios');
      M.libre.cerrar(); await espera(50);
      await hasta(() => F.latidos().pop().a.editor === false, 4000, 'el latido al cerrarlo');
    } finally { await vfFin(); }
  });
  prueba('VF10', 'La ventana que baja pierde el cerrojo (revisión del lote 5): deja de bajar y mira como entre ventanas, sin la pausa de la nube (que decide al pedir el turno otra vez); lo que estaba pidiendo se retira y su capa se va', async () => {
    await tablero([pub(1)]); await M.flush();
    const F = vfMundo(); let o = null, p = null;
    try {
      await vfAbrir(F);
      ok(M._in.bajaAqui(), 'no es la que baja');
      p = M._test.vv.usar();
      await hasta(() => /Pidiendo la Mesa a/.test((q('#mesa .nubelock') || {}).textContent || ''), 3000, '«Pidiendo la Mesa a…»');
      await hasta(() => F.E.pide, 3000, 'que la pida');
      o = veOtra({ nube: { aqui: false } });
      await vvOtra('vf10-otra'); await o.tiene;
      await hasta(() => !M._in.bajaAqui() && !M._in.NUBE.pausa, 3000, 'sigue con la pausa de la nube');
      ok(M._in.mira && M._in.NUBE.modo == null && !q('#mesa .nubelock'), 'no mira, la nube sin decidir o la capa sigue');
      await hasta(() => F.E.pide == null && F.fns().includes('mesa_turno_no_pedir'), 4000, 'que retire la petición');
      await Promise.race([p, espera(5000)]);
      ok(!F.fns().some(f => f === 'mesa_turno_reclamar'), 'la cogió igualmente');
      await M._test.vv.quien();
      await hasta(() => /^Mirando · en uso en otra ventana/.test(veEst()), 3000, 'el estado: ' + veEst());
    } finally { if (o) o.fin(); await vfFin(); }
  });

  prueba('VF11', 'Se cierra la ventana que bajaba (revisión del lote 5): la primera que mira sin cerrojo lo coge y baja ella, solo para mirar (sin pedir ni coger la Mesa)', async () => {
    await tablero([pub(1)]); await M.flush();
    const F = vfMundo(), o = veOtra({ nube: { aqui: true, quien: VF_OTRO_N } });
    try {
      M._in.NUBE.activa = true; await M._in.diario.vaciar(); M.nube._con(F.sv, F.al);
      await vvOtra('vf11-otra'); await o.tiene;
      await hasta(() => M._in.mira && !M._in.bajaAqui(), 3000, 'que mire sin el cerrojo');
      await M._test.vv.quien();
      await hasta(() => /en uso en Mac · Safari \(a1b2\)/.test(veEst()), 3000, 'el estado: ' + veEst());
      const n0 = F.llamadas.length;
      o.decir({ t: 'vv-suelta', id: 've-otra', nube: VF_OTRO_N }); await espera(150); o.suelta();   // as a closing page: it says it before its lock goes (review 2)
      await hasta(() => M._in.bajaAqui(), 5000, 'que coja el cerrojo y baje ella');
      const fns = F.llamadas.slice(n0).map(l => l.fn);
      ok(fns.includes('mesa_turno_ver') && !fns.some(f => /pedir|reclamar|escribir|latido|soltar/.test(f)), 'habló de más con el servidor: ' + fns.join());
      ok(!q('#mesa .lock') && M.status().locked, 'una tapa, o trabaja');
      await hasta(() => /^Mirando · en uso en Mac · Safari \(a1b2\)/.test(veEst()), 3000, 'el estado: ' + veEst());
    } finally { o.fin(); await vfFin(); }
  });

  prueba('VF12', 'Una skill en una ventana que mira la Mesa de otro aparato (revisión del lote 5): MESA.open abre para mirar —sin escribir, sin «Cargando…» pegado— y MESA.init de un mes nuevo dice que pulse «Usar aquí»', async () => {
    const k1 = (await tablero([pub(1)])).key;
    const r2 = await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-12', slots: [pub(1, 'Foto', 3, '2026-12')], past: [], force: true });
    ok(r2 && r2.key, 'sin el segundo tablero: ' + json(r2));
    await M.open(k1); await M.flush();
    const F = vfMundo();
    try {
      await vfAbrir(F);
      ok(M._in.bajaAqui(), 'no mira la Mesa del otro');
      const n = await vcEscrituras(async () => { await M.open(r2.key); await espera(400); });
      vcNada(n, 'MESA.open mirando');
      ok(M.board() && M.board().key === r2.key && M._in.mira && M.status().locked, 'no abrió el otro tablero, o dejó de mirar: ' + (M.board() && M.board().key));
      ok(!/Cargando/.test((q('.save') || {}).textContent || ''), '«Cargando…» pegado');
      const r3 = await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2027-01', slots: [pub(1, 'Foto', 3, '2027-01')], past: [] });
      ok(r3 && /en uso en Mac · Safari \(a1b2\).*Usar aquí/.test(r3.error || ''), 'el mes nuevo: ' + json(r3));
      ok(M._in.mira && M._in.bajaAqui() && !F.fns().some(f => /pedir|reclamar|escribir/.test(f)), 'dejó de mirar o habló de más: ' + F.fns().join());
    } finally { await vfFin(); }
  });

  prueba('VF13', 'La capa de «no contesta» con el teclado y la puerta del panel (revisión del lote 5): es un diálogo con su título, Esc es «Cancelar»; «Mirando…» es la puerta solo en la ventana que abrió la nube', async () => {
    await tablero([pub(1)]); await M.flush();
    const F = vfMundo({ latidoHace: 40 });
    try {
      await vfAbrir(F);
      await hasta(() => q('#mesa .vv-est .vv-txt[data-nube="panel"]'), 3000, 'la puerta del panel');
      const t = q('#mesa .vv-est .vv-txt'); ok(t.getAttribute('role') === 'button' && t.tabIndex === 0 && t.querySelector('.vv-q').getAttribute('role') === 'status', 'la puerta sin su botón o sin región viva');
      M._test.vv.usar();
      await hasta(() => q('#mesa .nubelock [data-nube="cancelar"]'), 30000, '«no contesta»');
      const c = q('#mesa .nubelock'); ok(c.getAttribute('role') === 'alertdialog' && c.getAttribute('aria-labelledby') && W.document.getElementById(c.getAttribute('aria-labelledby')), 'la capa sin su papel o su título');
      ok(c.getAttribute('aria-modal') === 'true' && W.document.activeElement === c.querySelector('[data-nube="cancelar"]'), 'la capa no es modal o el foco no empieza en «Cancelar»: ' + (W.document.activeElement && W.document.activeElement.textContent));
      (W.document.activeElement || c).dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await hasta(() => !q('#mesa .nubelock') && F.E.pide == null, 4000, 'que Esc la cancele');
      ok(M._in.mira && M._in.bajaAqui(), 'dejó de mirar');
      // una ventana que no abrió la nube (sin el cerrojo): su «Mirando…» no es la puerta (el panel diría «Apagada»)
      M.nube._soltar();
      M._in.soloMira.poner(true, { quien: VF_OTRO_N });
      ok(!q('#mesa .vv-est .vv-txt[data-nube]'), 'la puerta sin la nube abierta');
    } finally { await vfFin(); }
  });
  prueba('VF14', 'Recién cedida la Mesa (prueba de dos ordenadores): libre un instante y con quien la pidió, la ventana que mira ya nombra a ese aparato; libre del todo, «Mirando»', async () => {
    await tablero([pub(1)]); await M.flush();
    const F = vfMundo();
    try {
      await vfAbrir(F);
      await hasta(() => /en uso en Mac · Safari \(a1b2\)/.test(veEst()), 3000, 'el estado: ' + veEst());
      F.E.tiene = null; F.E.pide = VF_OTRO; await M.nube._mirarMac(true);
      ok(/^Mirando · en uso en Mac · Safari \(a1b2\)/.test(veEst()), 'libre y pedida: perdió el nombre: ' + veEst());
      F.E.pide = null; await M.nube._mirarMac(true);
      await hasta(() => !/en uso en/.test(veEst()) && /Mirando/.test(veEst()), 3000, 'libre del todo: ' + veEst());
      ok(M._in.mira && M._in.bajaAqui() && !F.fns().some(f => /pedir|reclamar|escribir/.test(f)), 'dejó de mirar o habló de más: ' + F.fns().join());
    } finally { await vfFin(); }
  });
  // ---- /varias-ventanas · lote 5 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
