'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js

  // ---- varios-aparatos · lote 2 ---- el motor de cambios (cambios.js, D-1002 a D-1007). Lo suyo, a fondo y sin red, en tests/cambios.mjs
  prueba('JT223', 'cambios.js llega con la Mesa, sin async y justo delante de nube.js, y vigia.js lo vigila (D-1002); movil.html no lo carga', async () => {
    const tx = async f => (await W.fetch(f + '?jt223=' + Date.now(), { cache: 'no-store' })).text();
    const mods = [...(await tx('index.html')).matchAll(/<script([^>]*)\ssrc="([^"?]+)/g)].map(m => [m[2], /\basync\b/.test(m[1])]), i = mods.findIndex(m => m[0] === 'cambios.js');
    igual([mods[i], mods[i + 1]], [['cambios.js', false], ['nube.js', false]], 'no va sin async justo delante de nube.js');
    ok(!/cambios\.js/.test(await tx('movil.html')), 'movil.html lo carga');
    const vg = await tx('vigia.js'); for (const l of ['CORRE', 'LLEGA']) ok(/\|cambios\|/.test(vg.split('\n').find(x => x.includes('var ' + l + ' ')) || ''), `vigia.js no lo lleva en ${l}`);
    igual([(W.MESA_CARGA || {}).cambios, Object.isFrozen(W.NubeCambios), ['diferencia', 'aplicar', 'fusionar', 'insistir'].map(k => typeof W.NubeCambios[k]).join()], ['ok', true, 'function,function,function,function'], 'no llega entero');
  });
  prueba('JT224', 'Un mes de verdad de la Mesa, como sube a la nube: lo que se cambia sale campo a campo, puesto encima da lo mismo, y lo que otro aparato cambió a la vez se queda (D-1003, D-1004)', async () => {
    const N = W.NubeCambios, igualN = W.NubeNucleo.igual, sube = async () => { await M.flush(); return (await W.NubeNucleo.serializar(await M._in.idbGet('boards', M.board().key))).valor; };
    await tablero([pub(1), pub(2), pub(3)]);
    const base = await sube(), s = M._in.S.slots.find(x => x.id === base.slots[0].id);
    s.tema = 'Otro tema JT224'; s.type = 'Carrusel'; M._in.save(); const v = await sube();
    const d = N.diferencia(base, v, 'boards'), mios = d.filter(c => !c.f);
    igual(mios.map(c => c.r[c.r.length - 1]).sort(), ['tema', 'type'], 'no sale justo lo que se cambió: ' + json(d));
    const r = N.aplicar(base, d); ok(igualN(r.valor, v) && !r.choques.length, 'puesto encima no da lo mismo: ' + json(r.choques));
    const otro = JSON.parse(JSON.stringify(base)); otro.slots[1].tema = 'Desde otro aparato'; otro.slots[0].tema = 'Lo mismo, distinto';
    const f = N.fusionar(base, v, otro, 'boards'), t = id => f.valor.slots.find(x => x.id === id);
    igual([t(base.slots[1].id).tema, t(base.slots[0].id).type, t(base.slots[0].id).tema], ['Desde otro aparato', 'Carrusel', 'Lo mismo, distinto'], 'se pierde algo de uno de los dos');
    igual(f.choques.map(c => [c.a, c.hay]), [['Otro tema JT224', 'Lo mismo, distinto']], 'lo que cambiaron los dos no pregunta con los dos valores');
  });
  // ---- /varios-aparatos · lote 2 ----

  // ---- varios-aparatos · lote 4 ---- las bases y la sombra (D-1022 a D-1027), con la base de datos de verdad. Lo suyo, a fondo, en tests/nube-simulada.mjs
  // un servidor de la Mesa de mentira: turno, bajar por páginas y escribir con versiones; `textos`, lo que se le manda tal cual
  const vaSrv = () => {
    const reg = new Map(), S = { mac: null, turno: 0, orden: 0, epoca: 'e-va4', bajar: [], textos: [] }, base = () => ({ ok: true, epoca: S.epoca, hora: new Date().toISOString() });
    const pon = (almacen, clave, valor) => { const k = almacen + '|' + clave, v = reg.get(k); const r = { almacen, clave, valor, version: (v ? v.version : 0) + 1, orden: ++S.orden, borrado: valor === null, dispositivo: 'otro-aparato-1234', turno: 0 }; reg.set(k, r); return r; };
    return { S, reg, pon, rpc: async (fn, a) => {
      a = JSON.parse(json(a || {}));
      if (fn === 'mesa_turno_ver') return { ...base(), turno: S.turno, orden: S.orden, libre: !S.mac, tuyo: S.mac === a.dispositivo, tiene: null, version_minima: '0.0' };
      if (fn === 'mesa_turno_reclamar') { S.mac = a.dispositivo; return { ...base(), turno: ++S.turno, orden: S.orden }; }
      if (fn === 'mesa_turno_latido' || fn === 'mesa_turno_soltar') return { ...base(), version_minima: '0.0' };
      if (fn === 'mesa_actividad') return { ...base(), filas: [], hasta: 0, mas: false };
      if (fn === 'mesa_bajar') { S.bajar.push(a); const l = [...reg.values()].filter(r => r.orden > a.desde).sort((x, y) => x.orden - y.orden), p = l.slice(0, a.limite), mas = p.length < l.length; return { ...base(), filas: JSON.parse(json(p)), hasta: mas ? p[p.length - 1].orden : S.orden, mas, orden: S.orden }; }
      if (fn === 'mesa_escribir') { S.textos.push(json(a.cambios)); return { ...base(), turno: S.turno, resultados: a.cambios.map(c => { const r = pon(c.almacen, c.clave, c.valor); r.dispositivo = a.dispositivo; return { almacen: c.almacen, clave: c.clave, estado: 'ok', version: r.version, orden: r.orden }; }) }; }
      return { ok: false, error: { codigo: 'forma', http: 400 } };
    } };
  };
  const VA_AL = { subir: async () => {}, archivo: async () => new Blob([]), listar: async () => [] }, vaBases = () => M._in.diario.sinDiario('bases', 'readonly', s => s.getAll());
  const vaLimpiar = async () => { await nbLimpiar(); await M._in.diario.sinDiario('bases', 'readwrite', s => s.clear()); for (const [a, k] of [['ubicaciones', 'ub-va1'], ['ubicaciones', 'ub-va2'], ['ubicaciones', 'ub-va3'], ['tfotos', 'tf-va1']]) await M._in.diario.sinDiario(a, 'readwrite', s => s.delete(k)); await M._in.diario.vaciar(); };
  const vaMesa = async (sv, fn) => {
    await vaLimpiar(); M._in.NUBE.activa = true;
    try { const n = M.nube._con(sv, VA_AL), r = await n.abrir(); igual(r.modo, 'turno', 'abrir con el turno'); M._in.NUBE.alDia = true; await fn(n); } finally { await vaLimpiar(); }
  };
  const vaSube = async n => { await n.subir({ todo: true }); await n._sombra.quieta(); };

  prueba('JT272', 'IndexedDB 45 (D-1022): el almacén «bases» está y es solo de este navegador: no viaja en «Exportar», importar no lo toca, no entra en el diario ni avisa a otras pestañas; y una Mesa de la 44 no puede abrir estos datos', async () => {
    await tablero([pub(1)]);
    const X0 = M._in.xfer; igual([X0.IDB, X0.NO_VIAJAN, X0.ALMACENES.length, X0.ALMACENES.includes('bases')], [45, ['diario', 'nube', 'bases'], 17, false], 'los almacenes');
    const e44 = await new Promise(res => { const r = W.indexedDB.open('mesa-feed', 44); r.onsuccess = () => { r.result.close(); res('abre'); }; r.onerror = () => res(r.error && r.error.name); }); igual(e44, 'VersionError', 'una Mesa anterior');
    const oido = [], bc = new W.BroadcastChannel('mesa-feed'); bc.onmessage = e => { if (e.data && e.data.t === 'piezas') oido.push(...e.data.p.map(x => x[0])); };
    try {
      await vaLimpiar(); const d0 = await M._in.diario.contar();
      await M._in.nubeAlmacen.ponerBases([{ a: 'ubicaciones', k: 'ub-va1', v: 3, b: false, e: 'e', valor: { id: 'ub-va1', nombre: 'SECRETO-JT272' } }]);
      let no = ''; try { await X0.tx('bases', 'readwrite', s => s.put({ v: 1 }, ['a', 'b'])); } catch (e) { no = String(e.message); } ok(/D-1022/.test(no), 'tx() deja escribir las bases con su nota en el diario: ' + no);
      igual(await M._in.diario.contar(), d0, 'entran en el diario');
      await M._in.idbPut('ubicaciones', 'ub-va2', { id: 'ub-va2', nombre: 'Control' }); await hasta(() => oido.includes('ubicaciones'), 3000, 'el aviso de un almacén de verdad'); ok(!oido.includes('bases'), 'avisa a las otras pestañas: ' + oido.join());
      const d = await (await M.exportAll({ returnBlob: true })).text(); ok(!d.includes('SECRETO-JT272') && !('bases' in JSON.parse(d)), 'viajan en «Exportar»');
      const r = await M.importData(new File([d], 'jt272.json', { type: 'application/json' }), { confirm: false }); ok(r && !r.cancelled, 'importar: ' + json(r).slice(0, 200));
      const b = await vaBases(); igual(b.map(x => [x.v, x.b, x.e, x.valor.nombre]), [[3, false, 'e', 'SECRETO-JT272']], 'importar las toca');
    } finally { bc.close(); await vaLimpiar(); }
  });
  prueba('JT273', 'La sombra con la base de datos de verdad (D-1022, D-1024, D-1025): lo que baja y lo que se confirma queda de base, las fotos solo con su referencia, y `MESA.nube.sombra()` da cuentas sin un desajuste y sin un solo dato', async () => {
    await tablero([pub(1)]); const sv = vaSrv(); sv.pon('ubicaciones', 'ub-va1', { id: 'ub-va1', nombre: 'Bajada JT273', at: '2026-11-01T09:00:00.000Z' });
    await vaMesa(sv, async n => {
      await n._sombra.quieta(); igual((await vaBases()).map(x => [x.v, x.valor.nombre]), [[1, 'Bajada JT273']], 'la base de lo que baja');
      await M._in.idbPut('ubicaciones', 'ub-va1', { id: 'ub-va1', nombre: 'Cambiada JT273', at: '2026-11-02T09:00:00.000Z' }); await M._in.idbPut('tfotos', 'tf-va1', { id: 'tf-va1', w: 1, h: 1, blob: new Blob([new Uint8Array(700)], { type: 'image/jpeg' }), mini: new Blob([new Uint8Array(70)], { type: 'image/jpeg' }) });
      await vaSube(n); igual(await M._in.diario.contar(), 0, 'queda algo sin subir');
      const b = (await vaBases()).sort((x, y) => x.v - y.v), f = b.find(x => x.valor.blob), u = b.find(x => x.valor.nombre); igual([b.length, u.v, u.valor.nombre, f.valor.blob.__blob, f.valor.blob.tam, /^[0-9a-f]{64}$/.test(f.valor.blob.sha256), f.valor.mini.tam], [2, 2, 'Cambiada JT273', 'pendiente', 700, true, 70], 'las bases');
      const hay = x => x instanceof W.Blob || x instanceof Blob || (!!x && typeof x === 'object' && Object.values(x).some(hay)); ok(!b.some(hay), 'una base guarda un archivo');
      const i = await M.nube.sombra(); igual([i.total.mirados, i.total.comprobados, i.total.altas, i.total.desajustes, i.total.errores, i.total.sinBase, i.perdidos, i.esperan, i.bases, i.dias, i.motor], [2, 1, 1, 0, 0, 0, 0, 0, 2, 1, W.NubeCambios.version], 'las cuentas: ' + json(i)); igual(i.almacenes.ubicaciones.rutas, { nombre: 1, at: 1 }, 'las rutas'); ok(/^\d{4}-\d\d-\d\dT/.test(i.desde), 'desde cuándo: ' + i.desde); ok(!/JT273|va1|jpeg/.test(json(i)), 'lleva un dato: ' + json(i));
      // lo mismo sin el motor: lo que recibe el servidor es idéntico
      const con = sv.S.textos.slice(), C0 = W.NubeCambios; await vaLimpiar(); M._in.NUBE.activa = true; const s2 = vaSrv(); s2.pon('ubicaciones', 'ub-va1', { id: 'ub-va1', nombre: 'Bajada JT273', at: '2026-11-01T09:00:00.000Z' });
      try { W.NubeCambios = undefined; const n2 = M.nube._con(s2, VA_AL); igual((await n2.abrir()).modo, 'turno', 'abrir sin el motor'); ok(!n2.sombra, 'hay sombra sin motor');
        await M._in.idbPut('ubicaciones', 'ub-va1', { id: 'ub-va1', nombre: 'Cambiada JT273', at: '2026-11-02T09:00:00.000Z' }); await M._in.idbPut('tfotos', 'tf-va1', { id: 'tf-va1', w: 1, h: 1, blob: new Blob([new Uint8Array(700)], { type: 'image/jpeg' }), mini: new Blob([new Uint8Array(70)], { type: 'image/jpeg' }) });
        await n2.subir({ todo: true }); igual(s2.S.textos, con, 'lo que sube con la sombra no es lo de siempre'); igual(await M.nube.sombra(), { error: 'aquí no se calcula: solo en el Mac' }, 'sombra() sin motor'); } finally { W.NubeCambios = C0; }
    });
  });
  prueba('JT274', 'Sin sitio para las bases (D-1022): la bajada y la subida acaban igual, el diario se vacía y las versiones quedan; la sombra lo dice sin contar qué', async () => {
    await tablero([pub(1)]); const sv = vaSrv(), put = W.IDBObjectStore.prototype.put; let roto = 0;
    sv.pon('ubicaciones', 'ub-va1', { id: 'ub-va1', nombre: 'Bajada JT274' });
    try {
      W.IDBObjectStore.prototype.put = function (v, k) { if (this.name === 'bases') { roto++; try { this.transaction.abort(); } catch (e) { /* ya */ } throw new W.DOMException('sin sitio JT274-secreto', 'QuotaExceededError'); } return arguments.length > 1 ? put.call(this, v, k) : put.call(this, v); };
      await vaMesa(sv, async n => {
        await n._sombra.quieta(); igual((await M._in.idbGet('ubicaciones', 'ub-va1')).nombre, 'Bajada JT274', 'lo bajado');
        await M._in.idbPut('ubicaciones', 'ub-va1', { id: 'ub-va1', nombre: 'Cambiada JT274' }); await vaSube(n);
        const [L] = await M._in.nubeAlmacen.leerVarios([['ubicaciones', 'ub-va1']]); igual([await M._in.diario.contar(), L.conocida.v, sv.reg.get('ubicaciones|ub-va1').valor.nombre], [0, 2, 'Cambiada JT274'], 'la subida y su confirmación');
        const i = await M.nube.sombra(); ok(roto >= 2 && i.total.sinBase === 1 && i.bases === 0 && i.fallos.QuotaExceededError >= 2 && !/JT274/.test(json(i)), 'la sombra: ' + json([roto, i]));
      });
    } finally { W.IDBObjectStore.prototype.put = put; }
  });
  prueba('JT275', 'La siembra con la base de datos de verdad (D-1023): medio minuto después de abrir con el turno, baja por páginas lo que este navegador ya tenía y guarda su base, sin tocar los registros, el cursor ni el diario', async () => {
    await tablero([pub(1)]); const sv = vaSrv(), N0 = 250, D = W.Date, ya = D.now; for (let i = 0; i < N0; i++) sv.pon('ubicaciones', 'ub-vs' + i, { id: 'ub-vs' + i, nombre: 'S' + i });
    let mas = 0;
    try {
      await vaMesa(sv, async n => {
        await n._sombra.quieta(); await M._in.diario.sinDiario('bases', 'readwrite', s => s.clear()); await M._in.diario.sinDiario('nube', 'readwrite', s => s.delete('sombra'));   // como una Mesa que ya había bajado antes de la 5.54
        const e0 = await M._in.nubeAlmacen.meta(), b0 = sv.S.bajar.length, nn = M.nube._con(sv, VA_AL); igual((await nn.abrir()).modo, 'turno', 'abrir'); const b1 = sv.S.bajar.length; D.now = () => ya.call(D) + mas;
        await nn.tic(); await nn._sombra.quieta(); igual([sv.S.bajar.length - b1, (await vaBases()).length], [0, 0], 'empieza nada más abrir');
        for (const s of [31, 34, 37]) { mas = s * 1000; await nn.tic(); await hasta(() => sv.S.bajar.length - b1 === Math.min((s - 28) / 3, 2), 3000, 'la página de los ' + s + ' s'); await espera(60); await nn._sombra.quieta(); }
        igual([sv.S.bajar.slice(b1).map(a => a.limite), (await vaBases()).length, (await M.nube.sombra()).siembra.puestas], [[200, 200], N0, N0], 'la siembra'); void b0;
        const e1 = await M._in.nubeAlmacen.meta(); igual([e1.cursor, await M._in.diario.contar(), (await M._in.idbGet('ubicaciones', 'ub-vs7')).nombre], [e0.cursor, 0, 'S7'], 'toca algo más');
      });
    } finally { D.now = ya; await M._in.diario.sinDiario('ubicaciones', 'readwrite', s => { for (let i = 0; i < N0; i++) s.delete('ub-vs' + i); }); }
  });
  prueba('JT276', 'La nube de verdad de la Mesa arranca con el motor de cambios: la sombra no va solo en las pruebas (D-1024)', async () => {
    await tablero([pub(1)]); const cr = W.NubeNucleo.crear; let con = null;
    await conWeb(async () => {
      wbSesion(); await espera(60); await nbLimpiar(); M._in.NUBE.activa = true;
      try { W.NubeNucleo.crear = o => { con = o; throw new Error('hasta aquí JT276'); }; await M.nube._abrir().catch(() => {}); } finally { W.NubeNucleo.crear = cr; await nbLimpiar(); }
    });
    ok(con && con.cambios === W.NubeCambios && con.movil === false && typeof con.almacen.leerBases === 'function' && typeof con.ceder === 'function', 'la nube de la Mesa no recibe el motor: ' + json(con && Object.keys(con)));
  });
  // ---- /varios-aparatos · lote 4 ----

  // ---- varios-aparatos · lote 8 ---- los originales (D-1062 a D-1068), con la base de datos de verdad. Lo suyo, a fondo y sin red, en tests/nube-simulada.mjs
  // la nube de mentira: el servidor de vaSrv, más `mesa_archivos_apuntar`, el almacén de las copias y el que recibe por partes. `puerta`: un trozo espera
  const voNube = () => {
    const sv = vaSrv(), rpc0 = sv.rpc, S = { mesa: new Map(), orig: new Map(), filas: new Map(), sub: new Map(), http: [], puerta: null, red: true, n: 0 }, de = 'https://prueba.supabase.co';
    sv.rpc = async (fn, a) => { if (fn === 'mesa_archivos_ver') { if (S.alVer) S.alVer(); if (!S.red) throw Object.assign(new Error('sin conexión'), { status: 0 }); return { ok: true, archivos: a.huellas.filter(h => S.filas.has(h)).map(h => { const x = S.filas.get(h); return { ...x, arriba: (x.almacen === 'mesa' ? S.mesa : S.orig).get(x.ruta) === x.tam }; }) }; } if (fn !== 'mesa_archivos_apuntar') return rpc0(fn, a); if (!S.red) throw Object.assign(new Error('sin conexión'), { status: 0 });
      const l = a.archivos.map(x => { const t = (x.almacen === 'mesa' ? S.mesa : S.orig).get(x.ruta); if (t == null) return { sha256: x.sha256, ok: false, codigo: 'no_esta' }; if (t !== x.tam) return { sha256: x.sha256, ok: false, codigo: 'peso' }; S.filas.set(x.sha256, JSON.parse(json(x))); return { sha256: x.sha256, ok: true }; }); return { ok: true, archivos: l }; };
    const red = async (url, op) => {
      S.http.push(op.method); if (!S.red) throw new TypeError('Failed to fetch'); const h = op.headers, R = (st, hs) => new W.Response(null, { status: st, headers: hs || {} });
      if (op.method === 'POST') { const m = Object.fromEntries(h['Upload-Metadata'].split(',').map(x => x.split(' ')).map(([k, v]) => [k, atob(v)])); if (m.bucketName !== 'originales') throw new Error('otro almacén: ' + m.bucketName); if (S.orig.has(m.objectName)) return R(409); const u = de + '/storage/v1/upload/resumable/o' + (++S.n); S.sub.set(u, { ruta: m.objectName, largo: +h['Upload-Length'], offset: 0 }); return R(201, { Location: u }); }
      const s = S.sub.get(url); if (!s) return R(404); if (op.method === 'HEAD') return R(200, { 'Upload-Offset': String(s.offset) });
      if (S.puerta) { const c = new Promise((q, no) => op.signal.addEventListener('abort', () => no(new DOMException('a', 'AbortError')))); await Promise.race([S.puerta, c]); }
      if (+h['Upload-Offset'] !== s.offset) return R(409); s.offset += op.body.byteLength; if (s.offset >= s.largo) S.orig.set(s.ruta, s.offset); return R(204, { 'Upload-Offset': String(s.offset) });
    };
    return { sv, S, al: { subir: async (b, ruta, c) => { S.mesa.set(ruta, c.size); }, archivo: async () => new Blob([]), listar: async () => [], proyecto: { url: de, publica: 'sb_publishable_de_prueba' }, trozo: 20000, red } };
  };
  const voCola = async () => (await M._in.nubeAlmacen.originales()).map(e => [e.k, e.g || 0]).sort();
  const voMesa = async (nv, fn) => {
    await vaLimpiar(); M._in.NUBE.activa = true;
    try { await hasta(() => W.MesaPartes, 8000, 'partes.js'); const n = M.nube._con(nv.sv, nv.al), r = await n.abrir(); igual(r.modo, 'turno', 'abrir con el turno'); M._in.NUBE.alDia = true; await fn(n); }
    finally { if (nv.S.suelta) nv.S.suelta(); nv.S.puerta = null; if (M.nube._originales && M.nube._originales()) { M.nube._originales().cortar(); await M.nube._originales().quieta(); } await vaLimpiar(); }
  };
  const voTic = async (v = 1) => { for (let i = 0; i < v; i++) { M.nube._ticOriginales(); await M.nube._originales().quieta(); await espera(5); } };
  const voSube = n => hasta(async () => { await n.subir({ todo: true }); return !(await M._in.diario.contar()) && !M.nube.fotos().enCola; }, 15000, 'que suba lo de siempre');
  const voGrande = (nom, c) => foto(nom, 2800, 1900, c), voChip = () => { const b = q('.appbar .nubest'); return b && !b.hidden ? b.textContent : ''; };
  const voFase = (fase, o = {}) => M.nube._estado({ fase, cola: 0, sinSubir: 0, ...o });

  prueba('JT353', 'Cada forma de entrar una foto deja la entrada de su original (D-1063): a la bandeja y a una publicación, a una carpeta y en el sitio de otra, de perfil, el original sobre su copia, de un archivo y de una copia; una copia de otra, un diseño, un logo, una reducida, una sesión y la nube apagada, no', async () => {
    await tablero([pub(1), pub(2)]); const nv = voNube(), L = [], mas = async (que, ids) => { const c = new Map(await voCola()); igual(ids.map(([id, g]) => [id, c.get(id)]), ids, que); L.push(...ids.map(x => x[0])); igual([...c.keys()].sort(), [...new Set(L)].sort(), que + ': la cola, entera'); };
    await voMesa(nv, async () => {
      const [a, b] = await M.addFiles([await voGrande('vo-a.jpg'), await foto('vo-b.jpg')]); await mas('a la bandeja: la grande va entera y la pequeña solo se apunta', [[a, 1], [b, 0]]);
      const [c] = await M.addFiles([await foto('vo-c.jpg')], 'r2'); await mas('a una publicación', [[c, 0]]);
      const sb0 = () => ({ client: CLIENTE, idx: new Map(), paso: Promise.resolve() }), e = (await M._in.entrarFoto(sb0(), null, await voGrande('vo-e.jpg'), 'image/jpeg')).id; await mas('subida a las carpetas', [[e, 1]]);
      const f = (await M._in.entrarFoto(sb0(), null, await foto('vo-f.jpg'), 'image/jpeg', { sustituye: b })).id; await mas('en el sitio de otra', [[f, 0]]);
      // lo que no entra: se escribe igual y no deja nada
      const B = await foto('vo-x.jpg'), base = { name: 'x.jpg', size: B.size, type: 'image/jpeg', w: 3000, h: 2000, blob: B, thumb: B, de: CLIENTE }, nada = [['vo-dis', { design: true }], ['vo-logo', { logo: true }], ['vo-red', { reduced: true }], ['vo-cop', { copia: { w: 1, h: 1, ref: {} } }], ['past:vo', {}], ['vo-ref', { blob: { __blob: 'pendiente', sha256: 'a'.repeat(64), tam: 3, tipo: 'image/jpeg' } }]];
      for (const [k, o] of nada) { ok(M._in.NUBE.original('files', k, { ...base, ...o }) === null, k + ' se da por original'); } ok(M._in.NUBE.original('tfotos', 'vo-t', base) === null, 'una de sesión se da por original');
      await M._in.idbPut('files', 'vo-escrita', base); await mas('escribir otra vez una que ya estaba', []); await M._in.idbDel('files', 'vo-escrita');
      const grande24 = new W.File([new Uint8Array(24000001)], 'g.jpg', { type: 'image/jpeg' }); igual(M._in.NUBE.original('files', 'z', { ...base, w: 900, h: 900, blob: grande24 }).g, 1, 'una de más de 24 MB y pocos píxeles también va entera');
      // el original otra vez, sobre su copia de trabajo
      const fo = await voGrande('vo-a.jpg'), ra = await M._in.idbGet('files', a), sha = await M._in.NUBE.huellaDe(fo); await M._in.diario.sinDiario('nube', 'readwrite', s => s.delete(['o', 'files', a])); L.splice(L.indexOf(a), 1);
      // su miniatura, nueva: WebKit falla a ratos («Error preparing Blob/File data») al guardar otra vez la que se acaba de leer y reescribir
      await M._in.diario.sinDiario('files', 'readwrite', s => s.put({ ...ra, thumb: new Blob([B], { type: 'image/jpeg' }), blob: new Blob([B], { type: 'image/jpeg' }), copia: { w: 2560, h: 1737, ref: { __blob: 'nube', sha256: sha, tam: fo.size, tipo: 'image/jpeg' } } }, a)); M.files[a].copia = true; delete M.blobs[a];
      await M.addFiles([fo]); ok(!(await M._in.idbGet('files', a)).copia, 'no volvió a ser el original'); await mas('el original sobre su copia', [[a, 1]]);
    });
    // la foto de perfil, por su ventana
    await voMesa(voNube(), async () => { await M._in.nubeAlmacen.olvidar(); M._in.NUBE.original('files', 'k', {}); const id = 'perfil-vo-' + Date.now().toString(36), B = await voGrande('vo-p.jpg'); await M._in.idbEntra('files', id, { name: 'Perfil', size: B.size, type: 'image/jpeg', w: 2800, h: 1900, blob: B, thumb: B }); igual(await voCola(), [[id, 1]], 'de perfil'); await M._in.idbDel('files', id); });
    // de un archivo (la grande viaja reducida a 1080: no es su original) y de una copia (las dos, enteras)
    await tablero([pub(1), pub(2)]); await poner('r1', [await foto('vo-i.jpg', 800, 1000)]); await poner('r2', [await voGrande('vo-j.jpg')]); await M.flush(); const txt = await (await M.exportAll({ returnBlob: true })).text(), id = slot('r1').photos[0], id2 = slot('r2').photos[0], ar = await cpExportar();
    for (const x of [id, id2]) { await M._in.idbDel('files', x); delete M.files[x]; }
    await voMesa(voNube(), async () => { const r = await M.importData(new W.File([txt], 'vo.json', { type: 'application/json' }), { confirm: false }); ok(r && r.photos === 2 && M.files[id2].reduced, 'importar: ' + json(r).slice(0, 200)); igual(await voCola(), [[id, 0]], 'de un archivo'); });
    await voMesa(voNube(), async () => { const r = await M.importData(cpArchivos(ar), { confirm: false }); ok(r && r.ok, 'importar la copia: ' + json(r).slice(0, 200)); igual(await voCola(), [[id2, 1]], 'de una copia: la que mejora la reducida; la que ya estaba, no'); });
    await M._test.vaciarTodo(); await voMesa(voNube(), async () => { const r = await M.importData(cpArchivos(ar), { confirm: false }); ok(r && r.ok, 'importar la copia en vacío: ' + json(r).slice(0, 200)); igual(await voCola(), [[id, 0], [id2, 1]].sort(), 'de una copia, en una Mesa vacía'); });
    // con la nube apagada, nada
    await vaLimpiar(); await tablero([pub(1)]); await M.addFiles([await voGrande('vo-q.jpg')]); igual(await voCola(), [], 'con la nube apagada');
    // en el código: cada escritura de una foto es una entrada o está en esta lista. Una nueva tiene que decidirlo
    const puestos = {}; for (const m of ['mesa.js', 'diseno.js', 'libre.js', 'carpetas.js', 'copia.js', 'movil.js', 'historias.js', 'personal.js', 'sesiones.js', 'web.js']) { const t = await (await W.fetch(m + '?vo=' + Date.now())).text(); puestos[m] = [(t.match(/(idbPut|\[entra \? 'idbEntra' : 'idbPut'\])\('files'/g) || []).length, (t.match(/idbEntra\('files'|txEntra\((\['files'|x\.n)/g) || []).length]; }
    igual(puestos, { 'mesa.js': [3, 6], 'diseno.js': [2, 0], 'libre.js': [2, 0], 'carpetas.js': [0, 0], 'copia.js': [0, 0], 'movil.js': [0, 0], 'historias.js': [0, 0], 'personal.js': [0, 0], 'sesiones.js': [0, 0], 'web.js': [0, 0] }, 'las escrituras de fotos [que no entran, que entran]: una nueva, con idbEntra si es una foto que entra (D-1063)');
  });
  prueba('JT354', 'La foto y su entrada, juntas (D-1063): si la foto no se guarda, tampoco su entrada; si la cola falla, la foto se guarda igual y sin un error', async () => {
    await tablero([pub(1)]); const P = W.IDBObjectStore.prototype, put = P.put; let roto = 0;
    await voMesa(voNube(), async () => {
      const B = await voGrande('vo-g.jpg'), rec = { name: 'g.jpg', size: B.size, type: 'image/jpeg', w: 2800, h: 1900, blob: B, thumb: B, de: CLIENTE };
      // la foto falla después de dejar su entrada
      await M._in.xfer.tx('ubicaciones', 'readonly', s => s.count()); let e = null;
      try { await M._in.txEntra('files', (st, entra) => { const r = st.put(rec, 'vo-g1'); entra('files', 'vo-g1', rec); r.onsuccess = () => { r.transaction.abort(); }; return null; }); } catch (x) { e = x; }
      ok(e, 'no falló'); igual([await voCola(), await M._in.idbGet('files', 'vo-g1')], [[], undefined], 'quedó su entrada sin la foto');
      for (const como of ['lanza', 'falla']) {
        P.put = function (v, k) { if (this.name === 'nube' && Array.isArray(k) && k[0] === 'o') { roto++; if (como === 'lanza') throw new W.DOMException('rota JT354', 'DataError'); return put.call(this, v, ['o', 'x', 'JT354']), this.add(v, ['o', 'x', 'JT354']); } return arguments.length > 1 ? put.call(this, v, k) : put.call(this, v); };
        try { const [id] = await M.addFiles([await voGrande(`vo-${como}.jpg`)]); ok(id && (await M._in.idbGet('files', id)).blob.size > 0 && M.files[id], como + ': la foto no se guardó'); ok((await M._in.diario.leer()).some(x => x.a === 'files' && x.k === id), como + ': la foto sin su nota'); igual((await voCola()).filter(x => x[0] !== 'JT354'), [], como + ': la cola'); } finally { P.put = put; await M._in.diario.sinDiario('nube', 'readwrite', s => s.delete(['o', 'x', 'JT354'])); }
      }
    });
    igual(roto, 2, 'la cola no se rompió');
  });
  prueba('JT355', 'Una foto grande sube como siempre sin esperar a su original, y su original detrás, entero y por partes (D-1064, D-1065): la referencia es la de siempre, el Mac conserva el suyo y el servidor sabe de quién es', async () => {
    await tablero([pub(1)]); const nv = voNube(), { S } = nv;
    await voMesa(nv, async n => {
      const fo = await voGrande('vo-h.jpg'), sha = await M._in.NUBE.huellaDe(fo), [id] = await M.addFiles([fo]); S.puerta = new Promise(r => { S.suelta = r; });
      await voSube(n); M.nube._ticOriginales(); await hasta(() => S.http.includes('PATCH'), 6000, 'que empiece el original');
      const ref = nv.sv.reg.get('files|' + id).valor.blob; igual(Object.keys(ref).sort(), ['__blob', 'fecha', 'nombre', 'ruta', 'sha256', 'tam', 'tipo', 'trabajo'], 'la referencia lleva algo más'); igual([ref.sha256, ref.tam, S.orig.size, M.nube.originales().faltan], [sha, fo.size, 0, 1], 'su registro no subió con el original a medias');
      // y otra foto, con el original parado
      const [id2] = await M.addFiles([await foto('vo-h2.jpg')]); await voSube(n); ok(nv.sv.reg.get('files|' + id2), 'otra foto espera al original');
      S.suelta(); S.puerta = null; await hasta(async () => { await voTic(); return !(await voCola()).length; }, 8000, 'que acaben');
      igual([[...S.orig], S.filas.get(sha)], [[[sha + '.jpg', fo.size]], { sha256: sha, tam: fo.size, almacen: 'originales', ruta: sha + '.jpg', clientes: [CLIENTE] }], 'el original arriba y apuntado');
      const s2 = await M._in.NUBE.huellaDe((await M._in.idbGet('files', id2)).blob); igual([S.filas.get(s2).almacen, S.filas.get(s2).ruta, S.http.filter(x => x === 'POST').length], ['mesa', `files/${s2}.jpg`, 1], 'la pequeña: apuntada donde subió, sin subir otra vez');
      // la misma foto en otro registro: ya está arriba, y su referencia sigue siendo la de siempre
      await M._in.idbPut('files', 'vo-h3', { ...(await M._in.idbGet('files', id)) }); await voSube(n); igual(nv.sv.reg.get('files|vo-h3').valor.blob, ref, 'la referencia de una que ya estaba arriba'); await M._in.idbDel('files', 'vo-h3'); await voSube(n);
      const r = await M._in.idbGet('files', id); ok(r.blob instanceof W.Blob && r.blob.size === fo.size && !r.copia, 'el Mac soltó su original'); igual(nv.sv.reg.get('files|' + id).valor.blob, ref, 'su registro cambió'); igual(await M._in.diario.contar(), 0, 'dejó algo en el diario');
      ok(S.http.filter(x => x === 'PATCH').length === Math.ceil(fo.size / 20000), 'por partes: ' + S.http.join());
    });
  });
  prueba('JT356', 'Solo lo que entra desde ahora (D-1066): con 30 fotos de antes y una nueva sube un original, también tras abrir otra vez; a la mudanza de las demás no la llama nadie (D-1072)', async () => {
    await tablero([pub(1)]); const nv = voNube(), B = await voGrande('vo-v.jpg'), viejas = []; for (let i = 0; i < 30; i++) { const b = new W.Blob([B, 'n' + i], { type: 'image/jpeg' }), id = 'vo-vieja' + i; viejas.push(id); await M._in.diario.sinDiario('files', 'readwrite', s => s.put({ name: id + '.jpg', size: b.size, type: 'image/jpeg', w: 2800, h: 1900, blob: b, thumb: b, de: CLIENTE }, id)); }
    try {
      await voMesa(nv, async n => {
        const [id] = await M.addFiles([await voGrande('vo-n.jpg')]); await voSube(n); await hasta(async () => { await voTic(); return !(await voCola()).length; }, 8000, 'la nueva');
        M.nube._con(nv.sv, nv.al); await M.nube._nucleo().abrir(); await voTic(5); igual([nv.S.orig.size, nv.S.filas.size, await voCola()], [1, 1, []], 'subió algo de antes'); ok(id, 'la nueva');
        igual(M.nube.mudanza(), null, 'hay una mudanza sin pedirla'); const de = f => W.fetch(f + '?vo=' + Date.now()).then(x => x.text());
        igual([((await de('nube.js')).match(/mudarOriginales/g) || []).length, ((await de('nube.js')).match(/OR\.mudar\(/g) || []).length], [3, 1], 'algo llama a la mudanza'); for (const m of ['mesa.js', 'arranque.js', 'portada.js', 'personal.js', 'copia.js', 'finanzas.js', 'solomira.js']) ok(!/mudarOriginales/.test(await de(m)), m + ' la llama');
      });
    } finally { await M._in.diario.sinDiario('files', 'readwrite', s => viejas.forEach(k => s.delete(k))); }
  });
  prueba('JT357', 'La línea de estado dice cuántos originales faltan (D-1067), detrás de las fotos y de los cambios, sin un botón nuevo; el panel, qué pasa con ellos; y el que se queda solo aquí, por qué, con un solo aviso', async () => {
    await tablero([pub(1)]); const nv = voNube(), { S } = nv;
    await voMesa(nv, async n => {
      voFase('guardado'); igual(voChip(), 'En la nube', 'sin originales'); await M.addFiles([await voGrande('vo-k1.jpg')]); await voSube(n); S.red = false; await voTic(); voFase('guardado'); igual(voChip(), 'Subiendo 1 original', 'uno'); igual(q('.appbar .nubest').dataset.k, 'sube', 'el icono');
      await M.addFiles([await voGrande('vo-k2.jpg'), await foto('vo-k3.jpg')]); S.red = true; await voSube(n); S.red = false; await voTic(); voFase('guardado'); igual(voChip(), 'Subiendo 2 originales', 'dos: la pequeña no cuenta'); voFase('subiendo'); igual(voChip(), 'Subiendo 2 originales', 'el mismo texto en las dos fases');
      voFase('guardado', { cola: 3 }); igual(voChip(), '3 cambios por subir', 'los cambios, delante'); voFase('subiendo', { cola: 3 }); igual(voChip(), 'Subiendo…', 'los cambios, delante (subiendo)'); voFase('guardado', { sinSubir: 1 }); igual(voChip(), 'Subiendo 2 originales · 1 sin subir', 'con algo sin subir');
      voFase('sin_conexion'); ok(/ · 2 originales en cola$/.test(voChip()), 'sin red: ' + voChip()); voFase('sin_conexion', { cola: 1 }); ok(/ · 1 cambio en cola$/.test(voChip()), 'sin red y con un cambio, delante los cambios: ' + voChip());
      voFase('guardado'); const nb = qa('.appbar button').length; await M.nube._panel(); const t = q('.detail[data-dlg="nube"] .card'); ok(/Cada foto que entra sube también entera: faltan 2 originales\. Si cierras la Mesa, siguen al volver\./.test(t.textContent), 'el panel: ' + t.textContent); igual([...t.querySelectorAll('button')].map(b => b.textContent), ['×', 'Cerrar'], 'un botón nuevo en el panel'); igual(qa('.appbar button').length, nb, 'un botón nuevo en la cabecera');
      q('.detail[data-dlg="nube"]').focus(); S.red = true; M.nube._originales().ya(); await hasta(async () => { await voTic(); return !(await voCola()).length; }, 8000, 'que suban'); voFase('guardado'); igual(voChip(), 'En la nube', 'al acabar'); ok(!/original/.test(q('.detail[data-dlg="nube"] .card').textContent), 'el panel abierto no se puso al día'); M._in.closeDetail();
      // el que no se admite: su archivo arriba con otro peso
      const fo = await voGrande('vo-k4.jpg'), sha = await M._in.NUBE.huellaDe(fo); S.orig.set(sha + '.jpg', 7); const av = []; const t0 = M._in.toast; void t0; qa('.toasts .toast').forEach(x => x.remove());
      await M.addFiles([fo]); await voSube(n); await voTic(3); av.push(...qa('.toasts .toast').map(x => x.textContent).filter(x => /original/.test(x))); ok(av.length === 1 && /«vo-k4\.jpg» se queda solo en este Mac: .+ La foto está en la nube\./.test(av[0]), 'el aviso: ' + json(av)); igual([voChip(), S.orig.get(sha + '.jpg'), M.nube.originales().quedan.map(x => x.codigo)], ['En la nube', 7, ['peso']], 'ni cuenta ni pisa');
      await M.nube._panel(); ok(/1 original se queda solo en este Mac: en la nube hay otro con su nombre y otro peso\. La foto está en la nube\./.test(q('.detail[data-dlg="nube"] .card').textContent), 'el panel no dice por qué'); M._in.closeDetail();
      qa('.toasts .toast').forEach(x => x.remove()); M.nube._con(nv.sv, nv.al); await M.nube._nucleo().abrir(); await voTic(3); igual(qa('.toasts .toast').filter(x => /original/.test(x.textContent)).length, 0, 'tras recargar, otra vez el aviso');
    });
  });
  prueba('JT358', 'Sube solo la ventana que tiene la Mesa (D-1065, D-555): si pasa a otra ventana o a otro aparato, se corta, lo dice y sigue por donde iba al volver; ceder la Mesa no espera a un original', async () => {
    await tablero([pub(1)]); const nv = voNube(), { S } = nv;
    await voMesa(nv, async n => {
      const fo = await voGrande('vo-m.jpg'); await M.addFiles([fo]); await voSube(n); let pasan = 0; S.puerta = { then: (si, no) => (++pasan <= 1 ? Promise.resolve() : new Promise(() => {})).then(si, no) };
      M.nube._ticOriginales(); await hasta(() => (M.nube.originales().subiendo || {}).enviado === 20000, 6000, 'a mitad'); const h0 = S.http.length;
      await vvOtra(); const t0 = Date.now(); M.nube._ticOriginales(); await M.nube._originales().quieta(); ok(Date.now() - t0 < 2000, 'no se corta al momento'); ok(M._in.mira, 'esta ventana no mira');
      S.puerta = null; await voTic(5); igual([S.http.length, S.orig.size, M.nube.originales().faltan], [h0, 0, 1], 'la ventana que mira sigue subiendo'); await voTic();
      voFase('pausada', { tiene: { dispositivo: 'mac-safari-0123456789abcdef' } }); igual([voChip(), q('.appbar .nubest').dataset.k], ['Falta 1 original', 'pausa'], 'no lo dice'); await M.nube._panel(); ok(/falta 1 original\. Siguen cuando la Mesa vuelva a este Mac\./.test(q('.detail[data-dlg="nube"] .card').textContent), 'el panel, con la Mesa en otro aparato'); M._in.closeDetail();
      voFase('pausada'); igual(voChip(), 'Mirando', 'con la Mesa en otra ventana de aquí, que sigue con los suyos, habla de ellos');
      await vvUsar(); voFase('guardado'); S.http.length = 0; await voTic(2); igual([S.http[0], S.http.includes('POST'), S.orig.size, await voCola()], ['HEAD', false, 1, []], 'al volver no sigue por donde iba');
    });
  });
  prueba('JT359', 'El iPhone no sube originales ni los apunta (D-1065); las dos páginas cargan partes.js delante de video.js y vigia.js lo vigila (D-1062)', async () => {
    const tx = async m => (await W.fetch(m + '?vo=' + Date.now())).text(), sc = async m => [...(await tx(m)).matchAll(/<script([^>]*)\ssrc="([^"?]+)\?v=/g)].map(x => [x[2], /\basync\b/.test(x[1])]);
    const ix = await sc('index.html'), mv = await sc('movil.html'), par = l => { const i = l.findIndex(x => x[0] === 'partes.js'); return [l[i], l[i + 1]]; }; igual([par(ix), par(mv)], [[['partes.js', true], ['video.js', true]], [['partes.js', false], ['video.js', false]]], 'el orden');
    const vg = await tx('vigia.js'); ok(['CORRE', 'LLEGA'].every(v => /\|partes\|/.test(vg.split('\n').find(l => l.includes('var ' + v)) || '')), 'vigia.js no lo vigila'); igual(W.MESA_CARGA.partes, 'ok', 'partes.js no dijo ok');
    await enMovilPagina(async () => { M._in.NUBE.activa = true; try { const B = new W.Blob([new Uint8Array(9)], { type: 'image/jpeg' }); igual([M._in.NUBE.original('files', 'x', { blob: B, w: 4000, h: 3000 }), M.nube.originales()], [null, { error: 'solo en el Mac' }], 'el iPhone'); } finally { M._in.NUBE.activa = false; } });
  });
  prueba('JT360', 'La cola de los originales sobrevive a una época nueva del servidor y a recargar, no viaja en «Exportar» y no cambia la de otra foto que llegó después (D-1063)', async () => {
    await tablero([pub(1)]); const nv = voNube(), { S } = nv;
    await voMesa(nv, async n => {
      const [id] = await M.addFiles([await voGrande('vo-o.jpg')]); await voSube(n); let p = 0; S.puerta = { then: (si, no) => (++p <= 1 ? Promise.resolve() : Promise.reject(new TypeError('Failed to fetch'))).then(si, no) }; await voTic(2);
      const A = M._in.nubeAlmacen, e0 = (await A.originales())[0]; ok(e0 && e0.k === id && /^https:/.test(e0.donde) && e0.sha && e0.g === 1, 'no guarda por dónde sigue: ' + json(e0)); await A.olvidar(); igual(await A.originales(), [e0], '«otra época» la vacía');
      const t = await (await M.exportAll({ returnBlob: true })).text(); ok(!t.includes(e0.donde) && !t.includes('upload/resumable'), 'viaja en «Exportar»');
      await A.ponerOriginal({ ...e0, t: 1 }, { donde: 'x' }); await A.quitarOriginal({ ...e0, t: 1 }); igual(await A.originales(), [e0], 'una respuesta que llega tarde toca la entrada nueva');
      S.puerta = null; M.nube._con(nv.sv, nv.al); await M.nube._nucleo().abrir(); S.http.length = 0; await voTic(3); igual([S.http[0], S.orig.size, await voCola()], ['HEAD', 1, []], 'tras recargar no sigue por donde iba');
      // borrada antes de que suba: sale de la cola sin subir
      const [x] = await M.addFiles([await voGrande('vo-borrada.jpg')]); await M._in.diario.sinDiario('files', 'readwrite', s => s.delete(x)); S.http.length = 0; await voTic(2); igual([await voCola(), S.http], [[], []], 'una foto borrada sigue en la cola');
    });
  });
  prueba('JT362', 'La foto va siempre delante de su original (D-1064); lo que mete otra ventana sube al volver la Mesa a esta (D-1065); y «La foto está en la nube» solo se dice si lo está (D-1067)', async () => {
    await tablero([pub(1)]); const nv = voNube(), { S } = nv;
    await voMesa(nv, async n => {
      await M.addFiles([await voGrande('vo-r1.jpg')]); await voTic(4); igual([S.http, S.orig.size, S.mesa.size, M.nube.originales().faltan], [[], 0, 0, 1], 'el original sale antes que su foto');
      await voSube(n); igual(S.orig.size, 0, 'la foto esperó a su original'); await hasta(async () => { await voTic(); return S.orig.size === 1; }, 8000, 'su original, detrás');
      // otra ventana, mientras esta mira: la foto y su entrada, directas en la base de datos
      await vvOtra(); await voTic(2); const B = await voGrande('vo-r2.jpg'), rec = { name: 'r2.jpg', size: B.size, type: 'image/jpeg', w: 2800, h: 1900, blob: new W.Blob([B], { type: 'image/jpeg' }), thumb: new W.Blob([B], { type: 'image/jpeg' }), de: CLIENTE };
      try {
        await M._in.diario.sinDiario('files', 'readwrite', s => s.put(rec, 'vo-otra')); await M._in.diario.sinDiario('nube', 'readwrite', s => s.put({ t: Date.now(), g: 1 }, ['o', 'files', 'vo-otra']));
        await vvUsar(); voFase('guardado'); await hasta(async () => { await voTic(); return S.orig.size === 2; }, 8000, 'lo que metió la otra ventana'); igual([await voCola(), M.nube.originales().faltan], [[], 0], 'sigue en la cola');
      } finally { await M._in.diario.sinDiario('files', 'readwrite', s => s.delete('vo-otra')); }
      // una foto que el almacén no admite: su original sube igual, y si tampoco puede, no se dice que la foto está
      const fo = await voGrande('vo-r3.jpg'), sha = await M._in.NUBE.huellaDe(fo), subir = nv.al.subir; S.orig.set(sha + '.jpg', 7); nv.al.subir = async () => { throw Object.assign(new Error('no'), { status: 415 }); };
      try { qa('.toasts .toast').forEach(x => x.remove()); await M.addFiles([fo]); await hasta(async () => { await n.subir({ todo: true }); await voTic(); return M.nube.originales().quedan.length; }, 15000, 'que se quede aquí'); } finally { nv.al.subir = subir; }
      const av = qa('.toasts .toast').map(x => x.textContent).filter(x => /original/.test(x)); ok(av.length === 1 && /se queda solo en este Mac/.test(av[0]) && !/La foto está en la nube/.test(av[0]), 'el aviso: ' + json(av)); await M.nube._panel(); ok(!/en la nube\.\s*$/.test(q('.detail[data-dlg="nube"] .nubep:last-of-type').textContent) && !/La foto está en la nube/.test(q('.detail[data-dlg="nube"] .card').textContent), 'el panel dice que la foto está'); M._in.closeDetail();
    });
  });
  // ---- /varios-aparatos · lote 8 ----

  // ---- varios-aparatos · lote 9 ---- la mudanza de los originales que ya estaban (D-1072 a D-1076), con la base de datos de verdad. Las cuentas, a fondo, en tests/nube-simulada.mjs
  // n fotos grandes de antes, dos pequeñas que subieron tal cual y una de cada clase sin su original; fn recibe {grandes, peso}. Al acabar, fuera
  const mvViejas = async (nv, n, fn) => {
    const B = await voGrande('mv.jpg'), P = await foto('mv-p.jpg'), ks = [], pon = (k, v) => { ks.push(k); return M._in.diario.sinDiario('files', 'readwrite', s => s.put({ name: k + '.jpg', type: 'image/jpeg', de: CLIENTE, ...v }, k)); }, ref = { nube: 1, sha256: 'a'.repeat(64), ruta: 'files/' + 'a'.repeat(64) + '.jpg', tam: 9, tipo: 'image/jpeg' };
    const grandes = []; let peso = 0;
    for (let i = 0; i < n; i++) { const b = new W.Blob([B, 'mv' + i], { type: 'image/jpeg' }); await pon('mv-g' + i, { size: b.size, w: 2800, h: 1900, blob: b, thumb: b }); grandes.push('mv-g' + i); peso += b.size; }
    for (let i = 0; i < 2; i++) { const b = new W.Blob([P, 'mvp' + i], { type: 'image/jpeg' }); await pon('mv-p' + i, { size: b.size, w: 800, h: 1000, blob: b, thumb: b }); nv.S.mesa.set(`files/${await M._in.NUBE.huellaDe(b)}.jpg`, b.size); }
    await pon('mv-red', { w: 1000, h: 1000, blob: P, thumb: P, reduced: true }); await pon('mv-cop', { w: 4000, h: 3000, blob: P, thumb: P, copia: { w: 2560, h: 1920, ref } }); await pon('mv-dis', { w: 3000, h: 3000, blob: B, thumb: B, design: { v: 1 } });
    try { await fn({ grandes, peso, ks }); } finally { await M._in.diario.sinDiario('files', 'readwrite', s => ks.forEach(k => s.delete(k))); }
  };
  const mvCab = () => M._in.nubeAlmacen.mudanza(), mvDlg = () => q('.detail[data-dlg="nube"] .card'), mvBot = () => mvDlg().querySelector('[data-nube^="originales-"]'), mvAvisos = () => qa('.toasts .toast').map(x => x.textContent).filter(x => /original/i.test(x));
  const mvAcaba = () => hasta(async () => { await voTic(); return ((await mvCab()) || {}).fin; }, 20000, 'que acabe la mudanza');
  prueba('JT368', 'La mudanza (D-1072 a D-1075): pedida, sube lo que ya había por detrás; la línea dice cuántos van, «Parar» y «Seguir» están en el panel, y al acabar lo cuenta una vez, sin tocar ni una foto de aquí', async () => {
    await tablero([pub(1)]); const nv = voNube(), { S } = nv;
    await mvViejas(nv, 5, async ({ grandes, peso, ks }) => voMesa(nv, async n => {
      voFase('guardado'); igual(voChip(), 'En la nube', 'antes'); const antes = json((await M._in.nubeAlmacen.fotosDe((k, v) => (ks.includes(k) ? { b: v.blob && v.blob.size, t: v.thumb && v.thumb.size, c: v.copia || 0 } : null))));
      qa('.toasts .toast').forEach(x => x.remove()); let pasan = 0; S.puerta = { then: (si, no) => (++pasan <= Math.ceil(peso / 5 / 20000) + 1 ? Promise.resolve() : new Promise(() => {})).then(si, no) };
      const r = await M.nube.mudarOriginales(); igual([r.total, r.encoladas, r.sin], [7, 7, { reducidas: 1, copias: 1, apartadas: 0, porBajar: 0 }], 'lo que encola'); M.nube._ticOriginales();
      await hasta(() => M.nube.mudanza().hechos === 3 && (M.nube.originales().subiendo || {}).enviado > 0, 15000, 'las dos pequeñas, una grande y otra a medias'); voFase('guardado'); igual([voChip(), q('.appbar .nubest').dataset.k], ['Originales: 3 de 7', 'sube'], 'la línea');
      voFase('guardado', { cola: 2 }); igual(voChip(), '2 cambios por subir', 'sus cambios, delante'); voFase('guardado');
      const nb = qa('.appbar button').length; await M.nube._panel(); ok(/^Las fotos que ya tenías suben también enteras: faltan 4 originales( \([\d,]+ MB\))?\. Van por detrás de tu trabajo y, si cierras la Mesa, siguen al volver\. Parar$/.test(mvDlg().querySelector('[data-mudanza]').textContent), 'el panel: ' + mvDlg().querySelector('[data-mudanza]').textContent); ok(!/Cada foto que entra/.test(mvDlg().textContent), 'lo dice dos veces'); igual(qa('.appbar button').length, nb, 'un botón nuevo en la cabecera');
      mvBot().focus(); mvBot().click(); await hasta(() => mvBot() && mvBot().textContent === 'Seguir', 6000, '«Parar»'); await M.nube._originales().quieta(); igual([voChip(), q('.appbar .nubest').dataset.k, !!(await mvCab()).parada], ['Originales en pausa: 3 de 7', 'pausa', true], 'parada'); ok(/faltan 4 originales.* Están en pausa\. Seguir$/.test(mvDlg().querySelector('[data-mudanza]').textContent), 'el panel, parada'); ok(mvBot() && D.activeElement === mvBot(), 'pierde el foco');
      S.puerta = null; const h0 = S.http.length; await voTic(4); igual([S.http.length, S.orig.size], [h0, 1], 'parada, sube'); mvBot().click(); await hasta(() => mvBot() && mvBot().textContent === 'Parar', 6000, '«Seguir»'); await voTic(); igual(S.http[h0], 'HEAD', 'no sigue por donde iba');
      await mvAcaba(); voFase('guardado'); igual([voChip(), S.orig.size, S.filas.size, await voCola()], ['En la nube', 5, 7, []], 'al acabar'); const m = M.nube.mudanza(); igual([m.subidos, m.tal, m.estaban, m.otras, m.fallan, m.peso, m.cuenta.verde, m.cuenta.aqui], [5, 2, 0, 0, 0, peso, true, 7], 'las cuentas');
      igual(mvAvisos(), ['Tus originales están en la nube: 5 subieron ahora y 2 ya estaban.'], 'el aviso'); await hasta(() => /^Tus originales están en la nube: 5 subieron ahora y 2 ya estaban\. De 2 fotos no hay original en este Mac: 1 entró ya reducida, 1 es solo la copia de trabajo\.$/.test((mvDlg().querySelector('[data-mudanza]') || {}).textContent || ''), 6000, 'el panel abierto, al acabar'); ok(!mvBot(), 'un botón al acabar'); M._in.closeDetail();
      igual(json((await M._in.nubeAlmacen.fotosDe((k, v) => (ks.includes(k) ? { b: v.blob && v.blob.size, t: v.thumb && v.thumb.size, c: v.copia || 0 } : null)))), antes, 'tocó una foto de aquí'); igual(await M._in.diario.contar(), 0, 'dejó algo en el diario'); ok(grandes.length === 5, '');
    }));
  });
  prueba('JT369', 'La mudanza sobrevive a recargar y a una época nueva, no viaja en «Exportar», y la foto que entra pasa delante (D-1072, D-1073)', async () => {
    await tablero([pub(1)]); const nv = voNube(), { S } = nv;
    await mvViejas(nv, 4, async () => voMesa(nv, async n => {
      await M._in.nubeAlmacen.encolarOriginales([{ k: 'mv-g0', g: 1, p: 9, t: 5 }], { total: 1 }); await M._in.nubeAlmacen.ponerOriginal({ a: 'files', k: 'mv-g0', t: 5 }, { donde: 'https://x/1', sha: 'z', dicho: 'peso' }); await M._in.nubeAlmacen.encolarOriginales([{ k: 'mv-g0', g: 1, p: 9, t: 6 }], { total: 1 });
      igual((await M._in.nubeAlmacen.originales()).find(e => e.k === 'mv-g0'), { t: 5, g: 1, m: 1, p: 9, donde: 'https://x/1', sha: 'z', a: 'files', k: 'mv-g0' }, 'la que iba a medias pierde por dónde iba'); await M._in.nubeAlmacen.quitarOriginal({ a: 'files', k: 'mv-g0', t: 5 }); await M._in.nubeAlmacen.ponerMudanza({ fin: 1 }); M.nube._originales().entra();
      const A = M._in.nubeAlmacen; await A.encolarOriginales([{ k: 'mv-g0', g: 1, p: 9, t: 7 }, { k: 'mv-g1', g: 1, p: 9, t: 8 }], { total: 2, desde: 7 }); await A.encolarOriginales([{ k: 'mv-g1', g: 1, p: 9, t: 9 }], { total: 1, desde: 9 }); const lc = await A.originales(); igual([lc.mudanza, lc.map(e => [e.k, e.t, e.m || 0, e.p || 0]).sort()], [{ total: 1, desde: 9 }, [['mv-g0', 7, 0, 0], ['mv-g1', 8, 1, 9]]], 'la cola y su cabecera, juntas; la que esta mudanza no lleva sigue como una más');
      for (const e of lc) await A.quitarOriginal(e); await A.ponerMudanza({ fin: 1 }); M.nube._originales().entra();
      let p = 0; S.puerta = { then: (si, no) => (++p <= 2 ? Promise.resolve() : Promise.reject(new TypeError('Failed to fetch'))).then(si, no) }; await M.nube.mudarOriginales(); await voTic(2); const c0 = await mvCab(); igual([c0.total, c0.tal, c0.subidos, c0.fin, (await voCola()).length], [6, 2, 0, 0, 4], 'a medias');
      await M._in.nubeAlmacen.olvidar(); igual(await mvCab(), c0, 'una época nueva la cambia'); M.nube._originales().cortar(); await M.nube._originales().quieta(); M.nube._con(nv.sv, nv.al); await M.nube._nucleo().abrir(); M._in.NUBE.alDia = true; M.nube._ticOriginales(); await M.nube._originales().quieta(); igual([M.nube.mudanza().hechos, M.nube.mudanza().quedan], [2, 4], 'tras recargar');
      const [id] = await M.addFiles([await voGrande('mv-nueva.jpg')]); await voSube(n); S.puerta = null; M.nube._originales().ya(); const sha = await M._in.NUBE.huellaDe((await M._in.idbGet('files', id)).blob); let prim = ''; const set = S.orig.set.bind(S.orig); S.orig.set = (k, v) => { prim = prim || k; return set(k, v); }; await mvAcaba(); igual(prim, sha + '.jpg', 'la nueva no pasa delante'); const m = M.nube.mudanza(); igual([m.total, m.subidos, m.tal, m.otras, S.orig.size], [6, 4, 2, 0, 5], 'las cuentas, con una nueva por medio');
      const t = await (await W.fetch('mesa.js?vo=' + Date.now())).text(); ok(/const ALMACENES = \[|ALMACENES = \[/.test(t) && !/ALMACENES = \[[^\]]*'nube'/.test(t), '«nube» viaja en «Exportar»');
    }));
  });
  prueba('JT370', 'La mudanza y quien mira (D-555, D-1075): desde una ventana que solo mira no se empieza, ni se para, ni se sigue; con la Mesa en otro aparato dice cuántos faltan, y al volver sigue', async () => {
    await tablero([pub(1)]); const nv = voNube(), { S } = nv;
    await mvViejas(nv, 3, async () => voMesa(nv, async () => {
      let p = 0; S.puerta = { then: (si, no) => (++p <= 1 ? Promise.resolve() : new Promise(() => {})).then(si, no) }; await M.nube.mudarOriginales(); M.nube._ticOriginales(); await hasta(() => (M.nube.originales().subiendo || {}).enviado === 20000, 8000, 'a mitad');
      await M.nube._panel(); ok(mvBot(), 'sin «Parar»'); const parar = mvBot(); await vvOtra(); M.nube._ticOriginales(); await M.nube._originales().quieta(); ok(M._in.mira, 'no mira'); S.puerta = null; const h0 = S.http.length;
      const no = { error: 'esta ventana solo mira: lo hace la ventana con el turno' }; igual([await M.nube.mudarOriginales(), await M.nube.pararOriginales(), (await M.nube.comprobarOriginales()).error], [no, no, no.error], 'desde la que mira'); D.body.appendChild(parar); parar.click(); parar.remove(); await voTic(3); igual([S.http.length, (await mvCab()).parada], [h0, 0], 'la que mira la para o la sigue');
      voFase('pausada', { tiene: { dispositivo: 'mac-safari-0123456789abcdef' } }); igual(voChip(), 'Faltan 3 originales', 'la línea, con la Mesa en otro'); await M.nube._panel(); ok(/faltan 3 originales.* Siguen cuando la Mesa vuelva a este Mac\.$/.test(mvDlg().querySelector('[data-mudanza]').textContent) && !mvBot(), 'el panel, con la Mesa en otro: ' + mvDlg().textContent); M._in.closeDetail();
      const so = await (await W.fetch('solomira.js?vo=' + Date.now())).text(); ok(/cambiar: '[^']*originales-parar originales-seguir'/.test(so), 'solomira.js no los tiene en «cambiar»'); await vvUsar(); voFase('guardado'); await mvAcaba(); igual([M.nube.mudanza().subidos, S.orig.size], [3, 3], 'al volver no sigue');
    }));
  });
  prueba('JT371', 'La comprobación (D-1076): `MESA.nube.comprobar()` dice también si cada original de aquí está entero arriba; uno que falta o pesa otra cosa se ve, y el que no pudo sale al acabar, todos en un solo aviso', async () => {
    await tablero([pub(1)]); const nv = voNube(), { S } = nv;
    await mvViejas(nv, 4, async ({ grandes }) => voMesa(nv, async () => {
      let c = await M.nube.comprobar(); igual([c.originales.verde, c.originales.aqui, c.originales.faltan, c.originales.porque, await voCola()], [false, 6, 6, { no_consta: 6 }, []], 'sin subir nada'); ok('registros' in c, 'pierde lo de antes');
      const sh = []; for (const k of grandes) sh.push(await M._in.NUBE.huellaDe((await M._in.idbGet('files', k)).blob)); S.orig.set(sh[0] + '.jpg', 7); S.orig.set(sh[1] + '.jpg', 8); qa('.toasts .toast').forEach(x => x.remove()); await M.nube.mudarOriginales(); await mvAcaba();
      igual(mvAvisos(), ['De tus originales, 2 subieron ahora y 2 ya estaban. 2 originales se quedan solo en este Mac: mira «Nube».'], 'un solo aviso'); let m = M.nube.mudanza(); igual([m.subidos, m.tal, m.fallan, m.otras, m.cuenta.porque], [2, 2, 2, 0, { peso: 2 }], 'las cuentas'); voFase('guardado'); igual(voChip(), 'En la nube', 'la línea');
      await M.nube._panel(); ok(/2 originales se quedan solo en este Mac: en la nube hay otro con su nombre y otro peso\./.test(mvDlg().textContent), 'el panel no dice por qué'); M._in.closeDetail(); S.orig.delete(sh[2] + '.jpg'); c = (await M.nube.comprobar()).originales; igual([c.verde, c.faltan, c.porque, c.aqui === c.originales + c.mesa + c.faltan], [false, 3, { peso: 3 }, true], 'uno que ya no está');
      S.orig.delete(sh[0] + '.jpg'); S.orig.delete(sh[1] + '.jpg'); igual((await M.nube.mudarOriginales()).encoladas, 3, 'pedida otra vez'); await mvAcaba(); m = M.nube.mudanza(); igual([m.subidos, m.fallan, m.cuenta.verde, S.orig.size], [3, 0, true, 4], 'y acaban arriba');
      // si al comprobarlo una ya no está arriba, ni el aviso ni el panel dicen que están todos en la nube
      S.orig.delete(sh[0] + '.jpg'); S.orig.delete(sh[1] + '.jpg'); qa('.toasts .toast').forEach(x => x.remove()); await M.nube.mudarOriginales(); S.alVer = () => { S.orig.delete(sh[0] + '.jpg'); }; await mvAcaba(); S.alVer = null; m = M.nube.mudanza(); igual([m.subidos, m.fallan, m.cuenta.sueltas, m.cuenta.verde], [2, 0, 1, false], 'una que desaparece');
      const dice = 'De tus originales, 2 subieron ahora y 4 ya estaban. Al comprobarlo, 1 no aparece arriba.'; igual(mvAvisos(), [dice], 'el aviso no lo dice'); voFase('guardado'); await M.nube._panel(); ok(mvDlg().querySelector('[data-mudanza]').textContent.startsWith(dice), 'ni el panel: ' + mvDlg().textContent); M._in.closeDetail();
    }));
  });
  prueba('JT372', 'La línea de la mudanza cabe y se entiende (D-1075): los miles con su punto, el tiempo en redondo y solo si se ha medido; en una ventana estrecha, sin el tiempo; sin red y con la mudanza, lo dice', async () => {
    const T = M.nube._tiempo; igual([null, 20, 60, 400, 1700, 3200, 3600, 5400, 7300, 12600, 25000].map(T), ['', 'queda menos de 1 min', 'queda 1 min', 'quedan unos 7 min', 'quedan unos 30 min', 'quedan unos 55 min', 'queda 1 h', 'queda 1 h y media', 'quedan unas 2 h', 'quedan unas 4 h', 'quedan unas 7 h'], 'el tiempo');
    await tablero([pub(1)]); const nv = voNube();
    await mvViejas(nv, 2, async () => voMesa(nv, async () => {
      await M.nube.mudarOriginales(); const O = M.nube._originales(), m0 = O.mudanza, an = M._in.anchura.util; let util = 1440; O.mudanza = () => ({ ...m0(), total: 1468, hechos: 812, quedan: 656, falta: 13.24e9, segundos: 7300 });
      try { M._in.anchura.util = () => util; voFase('guardado'); igual(voChip(), 'Originales: 812 de 1.468 · quedan unas 2 h', 'ancha'); const t = q('.appbar .nubest .nubest-t'); ok(t.scrollWidth <= t.clientWidth + 1, `se corta: ${t.scrollWidth} en ${t.clientWidth}`); util = 1100; voFase('subiendo'); igual(voChip(), 'Originales: 812 de 1.468', 'estrecha'); { const m1 = O.mudanza, f1 = O.faltan; O.mudanza = () => ({ ...m1(), parada: 1 }); O.faltan = () => 0; voFase('guardado'); igual(voChip(), 'En pausa: 812 de 1.468', 'estrecha y parada'); O.mudanza = m1; O.faltan = f1; }
        voFase('sin_conexion'); ok(/ · 4 originales en cola$/.test(voChip()), 'sin red: ' + voChip()); await M.nube._panel(); ok(/faltan 656 originales \(13,2 GB\)\. Siguen solos cuando vuelva la conexión\./.test(mvDlg().textContent), 'el panel sin red: ' + mvDlg().textContent); M._in.closeDetail();
        voFase('guardado'); await M.nube._panel(); const bot = mvBot(), frase = mvDlg().querySelector('[data-mudanza] > span'); O.mudanza = () => ({ ...m0(), total: 1468, hechos: 815, quedan: 653, falta: 13.1e9, segundos: 7300 }); voFase('guardado'); ok(/faltan 653 originales \(13,1 GB\)/.test(frase.textContent) && /815 de 1\.468/.test(mvDlg().querySelector('.nubep').textContent), 'los números del panel abierto no corren: ' + mvDlg().textContent); ok(mvBot() === bot && frase.isConnected, 'el panel se vuelve a pintar con cada una: un clic en «Parar» caería en el aire'); M._in.closeDetail(); } finally { O.mudanza = m0; M._in.anchura.util = an; }
    }));
  });
  // ---- /varios-aparatos · lote 9 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
