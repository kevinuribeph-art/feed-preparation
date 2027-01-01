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

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
