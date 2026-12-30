'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- mesa-80 · lote 6 ----
  // estados de cliente (D-637 a D-644): Lead · Activo · En pausa · Terminado · Cancelado, en un mensual y en un esporádico
  const hfE = () => M._in.estado;
  const hfPersonal = () => hasta(() => M.personal && M.personal._p && M.personal._p.estadoEsp && M.personal.nuevoEsporadico, 8000, 'personal.js con los estados');
  const hfEsp = async nombre => { const e = await M.personal.nuevoEsporadico(nombre); ok(e && e.ok, 'nuevoEsporadico: ' + json(e)); return e.id; };
  const hfCli2 = async (o = {}) => { if (!(await M.clients()).some(c => c.id === CLIENTE2)) await M.addClient({ id: CLIENTE2, name: NOMBRE2, ...o }); return CLIENTE2; };
  const hfQuitar2 = async () => { if ((await M.clients()).some(c => c.id === CLIENTE2)) { for (const b of await M.boards()) if (b.client === CLIENTE2) await M.purge(b.key); await M._test.borrarBandeja(CLIENTE2); await M.removeClient(CLIENTE2).catch(() => {}); } };

  prueba('HF1', 'Estados de cliente, la regla (D-637, D-638): cinco con sus nombres, en el orden del menú y en el del desplegable; sin campo (o uno desconocido) es «Activo»; qué ve cada uno; las cuentas del desplegable (solo los que tienen a alguien, en su orden) y a cuál pasa si el elegido se vacía; algo de varios clientes se ve si uno de ellos lo ve', async () => {
    const E = hfE(); ok(E && typeof E.ve === 'function' && typeof E.cuentas === 'function', 'sin M._in.estado');
    igual(E.ciclo, ['lead', 'activo', 'pausa', 'terminado', 'cancelado'], 'los cinco, en el orden del menú');
    igual(E.ciclo.map(E.nombre), ['Lead', 'Activo', 'En pausa', 'Terminado', 'Cancelado'], 'sus nombres');
    igual(E.filtro.map(E.plural), ['Activos', 'Leads', 'En pausa', 'Terminados', 'Cancelados'], 'en el desplegable, por su orden');
    igual([E.de({}), E.de({ estado: 'pausa' }), E.de({ estado: 'archivado' }), E.de(null)], ['activo', 'pausa', 'activo', 'activo'], 'sin campo, o uno desconocido: activo');
    const F = ['pub', 'tarea', 'cobro', 'entrega', 'campana', 'acuerdo', 'informe', 'solas'];
    igual(F.filter(f => E.ve('activo', f)), F, 'un activo lo ve todo');
    igual(F.filter(f => E.ve('lead', f)), ['tarea'], 'un lead, solo sus tareas, sesiones y reuniones');
    for (const k of ['pausa', 'terminado', 'cancelado']) igual(F.filter(f => E.ve(k, f)), ['cobro'], k + ': solo sus cobros');
    igual(E.cuentas(['activo', 'pausa', 'activo', 'cancelado']), [{ k: 'activo', t: 'Activos', n: 2 }, { k: 'pausa', t: 'En pausa', n: 1 }, { k: 'cancelado', t: 'Cancelados', n: 1 }], 'las cuentas: solo con alguien, en su orden');
    igual([E.elige(['activo', 'lead'], 'lead'), E.elige(['activo'], 'pausa'), E.elige(['lead', 'pausa'], 'activo'), E.elige([], 'pausa')], ['lead', 'activo', 'lead', 'activo'], 'el elegido; si se vacía, el primero con alguien');
    const esp = new Map([['xa', { tipo: 'esporadico', estado: 'pausa' }], ['xb', { tipo: 'esporadico', estado: 'lead' }]]);
    igual([E.veAlguno([], 'pub', esp), E.veAlguno(['xa', 'xb'], 'pub', esp), E.veAlguno(['xa', 'xb'], 'tarea', esp), E.veAlguno(['xa'], 'cobro', esp)], [true, false, true, true], 'algo de varios clientes: si uno lo ve; sin cliente, sí');
  });

  prueba('HF2', 'Cambiar el estado (D-637): MESA.estadoCliente(id, estado, {motivo}) en un mensual y en un esporádico; MESA.clients() da el estado (sin campo, «activo», y abrir no lo escribe); el motivo solo en «Cancelado»; un estado o un cliente desconocido, error; un cliente nuevo nace activo y un esporádico nuevo, lead; mirando, no se cambia', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await hfPersonal();
      igual((await M.clients()).find(c => c.id === CLIENTE).estado, 'activo', 'sin campo, activo');
      ok(!('estado' in (await M._in.idbGet('clients', CLIENTE))), 'abrir escribe el estado');
      ok((await M.estadoCliente(CLIENTE, 'archivado')).error, 'un estado desconocido entra');
      ok((await M.estadoCliente('nadie-hf2', 'pausa')).error, 'un cliente desconocido entra');
      let r = await M.estadoCliente(CLIENTE, 'pausa', { motivo: 'no va' }); ok(r && r.ok && r.antes === 'activo', 'a «En pausa»: ' + json(r));
      let c = await M._in.idbGet('clients', CLIENTE); ok(c.estado === 'pausa' && c.estadoAt && !('motivo' in c), '«En pausa» guarda un motivo: ' + json(c));
      igual((await M.clients()).find(x => x.id === CLIENTE).estado, 'pausa', 'MESA.clients() no da el estado');
      r = await M.estadoCliente(CLIENTE, 'cancelado', { motivo: '  Cerró la tienda  ' }); c = await M._in.idbGet('clients', CLIENTE);
      ok(r.ok && c.estado === 'cancelado' && c.motivo === 'Cerró la tienda', '«Cancelado» sin su motivo: ' + json(c));
      r = await M.estadoCliente(CLIENTE, 'activo'); c = await M._in.idbGet('clients', CLIENTE); ok(r.ok && c.estado === 'activo' && !('motivo' in c), 'de vuelta a «Activo» sigue el motivo: ' + json(c));
      await hfCli2(); ok(!('estado' in (await M._in.idbGet('clients', CLIENTE2))) && (await M.clients()).find(x => x.id === CLIENTE2).estado === 'activo', 'un cliente nuevo no nace activo');
      const e = await hfEsp('Esporádico HF2'); let t = await M._in.idbGet('tareas', e); ok(t.estado === 'lead' && t.estadoAt, 'un esporádico nuevo no nace lead: ' + json(t));
      r = await M.estadoCliente(e, 'terminado'); t = await M._in.idbGet('tareas', e); ok(r.ok && r.antes === 'lead' && t.estado === 'terminado' && t.at === t.estadoAt, 'el esporádico: ' + json([r, t]));
      await vvOtra();
      try { r = await M.estadoCliente(CLIENTE, 'lead'); ok(r.error && (await M._in.idbGet('clients', CLIENTE)).estado === 'activo', 'mirando se cambia: ' + json(r)); } finally { await vvUsar(); }
    } finally { paginaCerrada(); await sinTareas(); await hfQuitar2(); }
  });

  prueba('HF3', 'El estado viaja (D-637): «Exportar» (v34) lo lleva con su fecha y su motivo; importar sobre un cliente que ya existe funde el estado: el más nuevo gana en los dos sentidos, con su motivo (o sin él); un esporádico, por su registro; un estado o un motivo mal formado no entra; un archivo v35 es de una versión más nueva', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await hfPersonal();
      relojEn('2026-10-01T10:00:00+02:00'); await M.estadoCliente(CLIENTE, 'cancelado', { motivo: 'Se fue' });
      const e = await hfEsp('Esporádico HF3'); await M.estadoCliente(e, 'pausa');
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      const cd = d.clients.find(c => c.id === CLIENTE); ok(cd.estado === 'cancelado' && cd.motivo === 'Se fue' && cd.estadoAt, 'el archivo sin el estado del cliente: ' + json(cd));
      ok(d.tareas.find(t => t.id === e).estado === 'pausa', 'el archivo sin el del esporádico');
      relojEn('2026-10-02T10:00:00+02:00'); await M.estadoCliente(CLIENTE, 'activo');
      let x = await M.importData(d, { confirm: false }); ok(x && x.ok, 'importar: ' + json(x));
      let c = await M._in.idbGet('clients', CLIENTE); ok(c.estado === 'activo' && !('motivo' in c), 'lo más viejo pisa: ' + json(c));
      const n = JSON.parse(json(d)); n.clients.find(z => z.id === CLIENTE).estadoAt = '2026-10-03T08:00:00.000Z';
      x = await M.importData(n, { confirm: false }); c = await M._in.idbGet('clients', CLIENTE); ok(x.ok && c.estado === 'cancelado' && c.motivo === 'Se fue', 'lo más nuevo no gana, o sin su motivo: ' + json(c));
      const n2 = JSON.parse(json(d)), c2 = n2.clients.find(z => z.id === CLIENTE); c2.estado = 'activo'; delete c2.motivo; c2.estadoAt = '2026-10-04T08:00:00.000Z';
      x = await M.importData(n2, { confirm: false }); c = await M._in.idbGet('clients', CLIENTE); ok(x.ok && c.estado === 'activo' && !('motivo' in c), 'al revés, el motivo se queda: ' + json(c));
      const n3 = JSON.parse(json(d)), t3 = n3.tareas.find(t => t.id === e); t3.estado = 'lead'; t3.estadoAt = t3.at = '2026-10-05T08:00:00.000Z';
      x = await M.importData(n3, { confirm: false }); ok(x.ok && (await M._in.idbGet('tareas', e)).estado === 'lead', 'el esporádico más nuevo no entra');
      for (const [i, f] of [m => { m.clients.find(z => z.id === CLIENTE).estado = 'archivado'; }, m => { m.clients.find(z => z.id === CLIENTE).motivo = 'x'.repeat(201); }, m => { m.clients.find(z => z.id === CLIENTE).estadoAt = 'ayer'; }, m => { m.tareas.find(t => t.id === e).estado = 'archivado'; }].entries()) {
        const m = JSON.parse(json(d)); f(m); ok((await M.importData(m, { confirm: false })).error, `entra un estado mal formado (${i})`);
      }
      const v = await M.importData({ ...d, v: V_ARCHIVO + 1 }, { confirm: false }); ok(v && v.error && /versión/.test(v.error), 'un v35 entra: ' + json(v));
    } finally { relojVuelve(); paginaCerrada(); await sinTareas(); }
  });

  prueba('HF4', '«Pasar a mensual…» (D-637): el cliente mensual nace con el estado del esporádico, y un lead pasa a «Activo»; uno en pausa no tiene pestaña arriba y la ventana lo dice', async () => {
    await tablero([pub(1)]); await sinTareas();
    let nuevos = [];
    try {
      await hfPersonal(); const P = M.personal._p;
      for (const [nombre, est, sale] of [['Lead HF4', 'lead', 'activo'], ['Pausa HF4', 'pausa', 'pausa']]) {
        const e = await hfEsp(nombre); if (est !== 'lead') await M.estadoCliente(e, est);
        P.abrirCard(e); await espera(80); q('[data-pp="ep-mas"]').click(); await espera(40); q('.pp-menu button[data-a="pasar"]').click(); await espera(60);
        const txt = (q('.pp-pasf') || {}).textContent || '';
        ok(est === 'lead' ? /pestaña arriba/.test(txt) && !/Sigue/.test(txt) : /Sigue «En pausa»: sin pestaña arriba/.test(txt), 'la ventana de «Pasar a mensual»: ' + txt);
        q('[data-pp-pasar]').click();
        await hasta(() => M._in.CL.some(c => c.name === nombre), 4000, 'el cliente nuevo');
        const c = M._in.CL.find(x => x.name === nombre); nuevos.push(c.id); await espera(200);
        igual(hfE().de(c), sale, `«${nombre}» como mensual`);
      }
    } finally { paginaCerrada(); await sinTareas(); for (const id of nuevos) await M.removeClient(id).catch(() => {}); }
  });

  prueba('HF5', 'La fila de pestañas son los activos (D-638): uno lead, en pausa, terminado o cancelado no tiene pestaña; el cliente abierto que deja de ser activo la conserva mientras está abierto (en la página personal, ni eso); al abrir otro se va; ninguno activo, solo el abierto; un cambio que llega de otra ventana pone la fila al día', async () => {
    await tablero([pub(1)]); await sinTareas();
    const tabs = () => qa('.tabs .tab[data-act="client"]').map(b => b.dataset.id);
    try {
      await hfPersonal(); await hfCli2(); M._in.render(); await espera(30);
      ok(tabs().includes(CLIENTE) && tabs().includes(CLIENTE2), 'las dos pestañas: ' + json(tabs()));
      for (const k of ['lead', 'pausa', 'terminado', 'cancelado']) { await M.estadoCliente(CLIENTE2, k); await espera(20); ok(!tabs().includes(CLIENTE2), k + ': tiene pestaña'); }
      await M.estadoCliente(CLIENTE2, 'activo'); await espera(20); ok(tabs().includes(CLIENTE2), 'de vuelta a «Activo», sin pestaña');
      // el abierto deja de ser activo: la conserva mientras está abierto, «fuera»
      await M.estadoCliente(CLIENTE, 'pausa'); await espera(20);
      const t = q(`.tabs .tab[data-id="${CLIENTE}"]`); ok(t && t.classList.contains('on') && t.classList.contains('fuera'), 'el abierto sin su pestaña: ' + (t ? t.className : 'ninguna'));
      igual(W.getComputedStyle(t).display !== 'none', true, 'fuera de la página personal no se ve');
      await paginaAbierta(); igual(W.getComputedStyle(q(`.tabs .tab[data-id="${CLIENTE}"]`)).display, 'none', 'en la página personal se ve la pestaña de uno en pausa');
      paginaCerrada();
      await M.openClient(CLIENTE2); await hasta(() => M._in.curClient === CLIENTE2 && !M._in.switching(), 4000, 'abrir el otro');
      ok(!tabs().includes(CLIENTE), 'abierto otro, sigue la pestaña del que está en pausa');
      await M.estadoCliente(CLIENTE2, 'terminado'); await espera(20);
      ok(tabs().includes(CLIENTE2) && !tabs().includes(CLIENTE), 'ninguno de prueba activo: solo el abierto ' + json(tabs()));
      await M.openClient(CLIENTE); await hasta(() => M._in.curClient === CLIENTE && !M._in.switching(), 4000, 'volver');
      // de otra ventana: su registro cambia y llega como pieza
      await M.estadoCliente(CLIENTE2, 'activo'); await espera(20); ok(tabs().includes(CLIENTE2), 'activo otra vez');
      const r = await M._in.idbGet('clients', CLIENTE2); await M._in.idbPut('clients', CLIENTE2, { ...r, estado: 'pausa', estadoAt: '2026-10-01T09:00:00.000Z' });
      await M._test.piezas.pintar([['clients', CLIENTE2]]); await espera(30);
      ok(!tabs().includes(CLIENTE2), 'lo que llega de otra ventana no pone la fila al día: ' + json(tabs()));
    } finally { paginaCerrada(); await sinTareas(); await hfQuitar2(); }
  });

  prueba('HF6', 'Hoy y Avisos de cada estado (D-638): activo, todo; lead, solo sus tareas y sesiones; en pausa, terminado o cancelado, solo sus cobros con retraso; las cifras cuentan lo mismo; los avisos al iPhone (avLista) igual, y su lista para Zernio (pubs) sigue con todas sus publicaciones (al día a propósito con D-645: una publicación avisa con «Falta programar»)', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    await tablero([pub(1, 'Foto', 8), pub(2, 'Foto', 10), pub(3, 'Foto', 11), pub(4, 'Foto', 20)]); await sinTareas();
    try {
      await hfPersonal();
      await M.personal.tarea({ txt: 'Tarea HF6', fecha: '2026-11-10', cliente: CLIENTE });
      await M.personal.tarea({ txt: 'Tarea HF6 luego', fecha: '2026-11-21', cliente: CLIENTE });
      const c = await M.cobros.cargar([{ cliente: CLIENTE, periodo: '2026-10', importe: 100, emitida: '2026-10-01', vence: '2026-10-15' }, { cliente: CLIENTE, periodo: '2026-11', importe: 100, emitida: '2026-11-01', vence: '2026-11-25' }]);
      ok(c && c.ok, 'los cobros: ' + json(c));
      for (const k of ['pub', 'tar', 'cob']) ok((await M.avisos.tipo(k, { on: true })).ok, 'no se encendió ' + k);
      ok((await M.avisos.ajuste('pfalta', true)).ok, 'no se encendió «Falta programar»');
      const tipos = async () => [...new Set((await M.personal.datos({ avTareas: true })).items.filter(x => (x.clientes || []).includes(CLIENTE)).map(x => x.tipo))].sort();
      const av = async () => { const L = await M.avisos.lista(); return { t: [...new Set(L.avisos.filter(a => a.cuerpo === NOMBRE || (a.abrir || '').includes(CLIENTE)).map(a => a.tipo))].sort(), pubs: L.pubs.map(p => p.id).sort() }; };
      const todas = ['r1', 'r2', 'r3', 'r4'];
      const esperado = { activo: [['cobro', 'post', 'tarea'], ['cob', 'falta', 'tar']], lead: [['tarea'], ['tar']], pausa: [['cobro'], ['cob']], terminado: [['cobro'], ['cob']], cancelado: [['cobro'], ['cob']] };
      for (const [k, [hoy, iph]] of Object.entries(esperado)) {
        await M.estadoCliente(CLIENTE, k);
        igual(await tipos(), hoy, k + ': Hoy y Avisos');
        const a = await av(); igual(a.t, iph, k + ': los avisos al iPhone'); igual(a.pubs, todas, k + ': la lista para Zernio');
      }
      await M.estadoCliente(CLIENTE, 'pausa'); await paginaAbierta(); await M.personal.set({ avTareas: true }); await M.personal.render();
      const f = ppCifras(); igual([f.pasado, f.hoy, f.man], [1, 0, 0], 'en pausa, las cifras');
      await M.estadoCliente(CLIENTE, 'activo'); await M.personal.render(); await espera(30);
      const g = ppCifras(); ok(g.pasado >= 2 && g.hoy >= 2 && g.man >= 1, 'activo otra vez, las cifras: ' + json(g));
    } finally { relojVuelve(); paginaCerrada(); await sinTareas(); await M._test.avBorrarTodo(); await M._test.cobBorrarTodo(); }
  });

  prueba('HF7', 'Las facturas solas y «Renegociar el» solo de los activos (D-638): en pausa no se crea la de su mes, ni al pasar su día; al volver a «Activo» se crea la del mes en curso, con la fecha de su día aunque ya haya pasado, y nunca las de los meses que estuvo parado; un acuerdo por tramos de antes no recibe su fecha hasta volver', async () => {
    await jeBase({ reloj: '2026-12-04T10:00:00+01:00', cobros: [jeHecha('2026-10'), jeHecha('2026-11')] });
    try {
      for (const k of ['lead', 'pausa', 'terminado', 'cancelado']) {
        await M.estadoCliente(CLIENTE, k); relojEn('2026-12-06T10:00:00+01:00');
        igual((await M.cobros.solas()).facturas, [], k + ': MESA.cobros.solas'); igual(await jePasar(), [], k + ': la creó'); relojEn('2026-12-04T10:00:00+01:00');
      }
      await M.estadoCliente(CLIENTE, 'pausa'); relojEn('2027-01-08T10:00:00+01:00');
      igual(await jePasar(), [], 'en pausa, en enero');
      await M.estadoCliente(CLIENTE, 'activo');
      igual((await jePasar()).map(r => [r.periodo, r.emitida]), [['2027-01', '2027-01-05']], 'al volver, la de su mes con la fecha de su día');
      ok(!(await jeRec('2026-12')), 'la de diciembre, que estuvo parado');
    } finally { await jeFin(); }
    await jeBase({ acu: null }); jeOn(false);
    try {
      await jeAcus([{ id: 'je-acu-a', cliente: CLIENTE, ...JE_SEM, at: JE_VIEJO }]);
      await M.estadoCliente(CLIENTE, 'pausa'); jeOn(true);
      igual((await M.cobros.solas()).renegociar, [], 'en pausa, MESA.cobros.solas'); await jePasar();
      ok(!(await M._in.idbGet('acuerdos', 'je-acu-a')).renegociar, 'en pausa recibió «Renegociar el»');
      await M.estadoCliente(CLIENTE, 'activo'); await jePasar();
      igual((await M._in.idbGet('acuerdos', 'je-acu-a')).renegociar, '2027-05-31', 'activo otra vez, sin su fecha');
    } finally { await jeFin(); }
  });

  prueba('HF8', 'El aviso del «Cómo fue» solo de los activos (D-638): un cliente en pausa que publicó el mes pasado no sale; activo otra vez, sí', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    try {
      ok(!M.setEstado(['r1'], 'publicado')[0].error, 'no se marcó publicada'); await M.flush();
      relojEn('2026-12-03T10:00:00+01:00');
      const inf = async () => (await M.personal.datos()).items.filter(x => x.tipo === 'informe' && x.clientes.includes(CLIENTE));
      igual((await inf()).length, 1, 'activo, sin aviso');
      for (const k of ['lead', 'pausa', 'terminado', 'cancelado']) { await M.estadoCliente(CLIENTE, k); igual((await inf()).length, 0, k + ': con aviso'); }
      await M.estadoCliente(CLIENTE, 'activo'); igual((await inf()).length, 1, 'activo otra vez, sin aviso');
    } finally { relojVuelve(); paginaCerrada(); await limpiar(); }
  });
  prueba('HF9', 'A «Terminado» o «Cancelado» con publicaciones «Programado» de hoy en adelante (D-638): MESA.estadoCliente dice cuántas y no las toca (siguen en Zernio); las pasadas no cuentan; a «En pausa» no lo dice', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    try {
      ok(!M.setEstado(['r1', 'r2'], 'programado')[0].error, 'no se programaron'); await M.flush();
      let r = await M.estadoCliente(CLIENTE, 'pausa'); ok(r.ok && !('programadas' in r), 'a «En pausa» lo dice: ' + json(r));
      r = await M.estadoCliente(CLIENTE, 'terminado'); igual(r.programadas, 2, 'a «Terminado»: ' + json(r));
      igual(['r1', 'r2', 'r3'].map(id => M._in.estadoDe(slot(id), M.board())), ['programado', 'programado', 'empezar'], 'tocó las publicaciones');
      relojEn('2026-11-04T10:00:00+01:00'); r = await M.estadoCliente(CLIENTE, 'cancelado'); igual(r.programadas, 1, 'la pasada cuenta: ' + json(r));
      igual(await hfE().programadas(CLIENTE), 1, 'M._in.estado.programadas');
    } finally { relojVuelve(); await limpiar(); }
  });
  prueba('HF10', '«Activos 4 ⌄» en «Clientes» (D-640): el desplegable de la Mesa, siempre que haya alguien (al día a propósito, D-759: antes no salía con todos activos), con «Activos», «En pausa» y los demás que tengan a alguien, su cuenta y ✓; enseña solo los de su estado, y los totales en € cuentan solo esos; uno por lista (Mensuales y Esporádicos), recordado en la pestaña; si el elegido se queda sin nadie, el primero con alguien; ninguno activo; al crear, el filtro pasa a su estado', async () => {
    await tablero([pub(1)]); await sinTareas();
    const blq = () => qa('.pp-clientes .pp-bw[data-c]').map(b => b.dataset.c).filter(DE_PRUEBA_O_ESP);
    const esps0 = new Set(); const DE_PRUEBA_O_ESP = id => DE_PRUEBA(id) || esps0.has(id);
    const sel = () => q('.pp-clientes [data-pp="cest"]');
    const elegir = async v => { const s = sel(); ok(s, 'sin desplegable'); s.value = v; s.dispatchEvent(new W.Event('change', { bubbles: true })); await M.personal.render(); await espera(30); };
    try {
      await hfPersonal(); await hfCli2();
      ok(M._in.CL.every(c => hfE().de(c) === 'activo'), 'la batería empieza con algún cliente que no está activo');
      await paginaAbierta(); M.personal._p.cvistaPoner('mensuales'); await M.personal.render();
      ok(sel() && sel().value === 'activo', 'con todos activos no sale el desplegable');
      const c = await M.cobros.cargar([{ cliente: CLIENTE, periodo: '2026-10', importe: 200, emitida: '2026-10-01', vence: '2026-10-15' }, { cliente: CLIENTE2, periodo: '2026-10', importe: 100, emitida: '2026-10-01', vence: '2026-10-15' }]); ok(c && c.ok, 'los cobros');
      await M.personal.render(); ok(/300/.test(q('.pp-ing').textContent), 'los totales con los dos: ' + q('.pp-ing').textContent);
      await M.estadoCliente(CLIENTE2, 'pausa'); await M.personal.render(); await espera(30);
      const s = sel(); ok(s && s.hasAttribute('data-cuenta'), 'sin desplegable con uno en pausa');
      igual([...s.options].map(o => [o.value, o.textContent, o.dataset.nota]), [['activo', 'Activos', String(M._in.CL.filter(x => hfE().de(x) === 'activo').length)], ['pausa', 'En pausa', '1']], 'sus estados y cuentas');
      igual(s.value, 'activo', 'empieza en «Activos»');
      const g = s.nextElementSibling; ok(g && g.classList.contains('mx-sel') && /^Activos/.test(g.querySelector('.mx-t').textContent) && g.querySelector('.mx-t .mx-n'), 'el desplegable de la Mesa con su cuenta: ' + (g && g.outerHTML.slice(0, 200)));
      ok(blq().includes(CLIENTE) && !blq().includes(CLIENTE2), 'los bloques de «Activos»: ' + json(blq()));
      ok(/200/.test(q('.pp-ing').textContent) && !/300/.test(q('.pp-ing').textContent), 'los totales cuentan lo que no se ve: ' + q('.pp-ing').textContent);
      // su lista: cada estado con su cuenta a la derecha y ✓ en el elegido
      g.click(); await espera(60);
      const pop = q('.mx-pop.mx-cuentas') || D.querySelector('.mx-pop.mx-cuentas'); ok(pop, 'la lista no lleva sus cuentas');
      igual([...pop.querySelectorAll('.mx-o')].map(o => [o.firstChild.textContent.trim(), o.querySelector('.mx-precio').textContent, o.getAttribute('aria-selected')]), [['Activos', s.options[0].dataset.nota, 'true'], ['En pausa', '1', 'false']], 'la lista');
      pop.querySelectorAll('.mx-o')[1].click(); await M.personal.render(); await espera(30);
      igual(blq(), [CLIENTE2], 'los de «En pausa»'); ok(/100/.test(q('.pp-ing').textContent), 'los totales de «En pausa»: ' + q('.pp-ing').textContent);
      igual(JSON.parse(W.sessionStorage.getItem('mesa-pp-cest')).mensuales, 'pausa', 'la pestaña lo recuerda');
      // Esporádicos, el suyo: uno nuevo nace lead y el filtro pasa a «Leads»
      M.personal._p.cvistaPoner('esporadicos'); await M.personal.render();
      const e = await hfEsp('Esporádico HF10'); esps0.add(e); M.personal._p.salirEsp(); await M.personal.render(); await espera(30);
      igual(JSON.parse(W.sessionStorage.getItem('mesa-pp-cest')).esporadicos, 'lead', 'al crear un esporádico el filtro no pasa a «Leads»');
      ok(q(`.pp-clientes .pp-bw[data-c="${e}"]`), 'el esporádico recién creado no se ve');
      M.personal._p.cvistaPoner('mensuales'); await M.personal.render(); igual(sel().value, 'pausa', 'cada lista el suyo');
      // el elegido se queda sin nadie: el primero con alguien; todos activos otra vez: «En pausa», con 0
      await M.estadoCliente(CLIENTE2, 'activo'); await M.personal.render(); await espera(30);
      ok(sel().value === 'activo' && sel().options[1].disabled && blq().includes(CLIENTE2) && blq().includes(CLIENTE), 'vacío «En pausa», no pasó a «Activos»');
      // ninguno activo
      if (M._in.CL.length === 2) {
        await M.estadoCliente(CLIENTE, 'terminado'); await M.estadoCliente(CLIENTE2, 'lead'); await M.personal.render(); await espera(30);
        igual([...sel().options].map(o => o.value), ['activo', 'lead', 'pausa', 'terminado'], 'ninguno activo: sus estados'); igual(sel().value, 'lead', 'ninguno activo: el primero con alguien');
        igual(blq(), [CLIENTE2], 'ninguno activo: los leads');
        await M.estadoCliente(CLIENTE, 'activo'); await M.estadoCliente(CLIENTE2, 'activo');
      }
      // un cliente nuevo: el filtro pasa al suyo
      await M.estadoCliente(CLIENTE2, 'cancelado'); await M.personal.render(); await elegir('cancelado');
      await M._test.cobBorrarTodo(); await hfQuitar2(); ok(!M._in.CL.some(x => x.id === CLIENTE2), 'no se quitó el segundo cliente');
      await M.addClient({ id: CLIENTE2, name: NOMBRE2 }); await M.personal.render(); await espera(30);
      ok(!sel() || sel().value === 'activo', 'al crear un mensual el filtro no pasa a «Activos»'); ok(blq().includes(CLIENTE2), 'el recién creado no se ve');
    } finally { paginaCerrada(); await sinTareas(); await M._test.cobBorrarTodo(); await hfQuitar2(); }
  });
  prueba('HF11', 'Cambiar el estado en el Mac (D-641): el clic derecho del bloque de un mensual da «Abrir», «Editar cliente…» y «Estado» (con el suyo); «Estado» cambia el menú, en su sitio, a los cinco con ✓ en el suyo; elegir uno lo cambia y lo dice; «Cancelado» pregunta el motivo (vacío vale); con «Programado» por delante, Terminado lo pregunta diciendo cuántas y «No» lo deja; el menú de un esporádico suma «Estado»; el desplegable de «Editar cliente» y el de la página del esporádico, lo mismo', async () => {
    await tablero([pub(1), pub(2)]); await sinTareas();
    const menuTxt = () => qa('.pp-menu button').map(b => b.textContent.trim());
    const blq = id => q(`.pp-clientes :is(.pp-blq,.tj-b)[data-pp="cliente"][data-c="${id}"]`);
    try {
      await hfPersonal(); await hfCli2(); await paginaAbierta(); M.personal._p.cvistaPoner('mensuales'); await M.personal.render(); await espera(30);
      clicDerecho(blq(CLIENTE2)); await espera(40);
      igual(menuTxt(), ['Abrir', 'Editar cliente…', 'EstadoActivo'], 'el menú del bloque');
      const est = q('.pp-menu [data-a="estado"]'); ok(est.querySelector('.kb') && est.getAttribute('role') === 'menuitem', 'su «Activo» no va como atajo');
      const pos = q('.pp-menu').getBoundingClientRect(); est.click(); await espera(40);
      const m = q('.pp-menu.pp-mests'); ok(m, 'no cambió a los cinco');
      igual(qa('.pp-menu.pp-mests [role="menuitemradio"]').map(b => [b.textContent.trim(), b.getAttribute('aria-checked')]), [['Lead', 'false'], ['Activo', 'true'], ['En pausa', 'false'], ['Terminado', 'false'], ['Cancelado', 'false']], 'los cinco con su ✓');
      ok(Math.abs(m.getBoundingClientRect().left - pos.left) < 2 && Math.abs(m.getBoundingClientRect().top - pos.top) < 2, 'no se abrió en su sitio');
      igual(D.activeElement, q('.pp-menu.pp-mests [aria-checked="true"]'), 'el foco en el suyo');
      q('.pp-menu [data-a="est-pausa"]').click();
      await hasta(() => hfE().de(M._in.CL.find(c => c.id === CLIENTE2)) === 'pausa', 3000, 'a «En pausa»');
      ok(qa('.toasts .toast').some(t => /pasa a «En pausa»: sin pestaña arriba/.test(t.textContent)), 'no lo dice');
      // Cancelado: su motivo, en el sitio del menú
      await M.estadoCliente(CLIENTE2, 'activo'); await M.personal.render(); await espera(30);
      clicDerecho(blq(CLIENTE2)); await espera(30); q('.pp-menu [data-a="estado"]').click(); await espera(30); q('.pp-menu [data-a="est-cancelado"]').click();
      const qz = await hasta(() => q('.pp-estq'), 3000, 'la pregunta');
      ok(/Pasar «Otro cliente de prueba» a «Cancelado»/.test(qz.textContent) && !/Programado/.test(qz.textContent), 'la pregunta: ' + qz.textContent);
      const inp = qz.querySelector('.pp-estq-m'); igual(D.activeElement, inp, 'el foco en el motivo'); igual(inp.placeholder, 'Motivo (opcional)', 'su campo');
      inp.value = 'Cerró el local'; inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await hasta(() => hfE().de(M._in.CL.find(c => c.id === CLIENTE2)) === 'cancelado', 3000, 'a «Cancelado»');
      igual((await M._in.idbGet('clients', CLIENTE2)).motivo, 'Cerró el local', 'su motivo'); ok(!q('.pp-estq'), 'la pregunta sigue abierta');
      // Terminado con Programadas por delante: lo dice, y «No» lo deja
      ok(!M.setEstado(['r1', 'r2'], 'programado')[0].error, 'no se programaron'); await M.flush();
      clicDerecho(blq(CLIENTE)); await espera(30); q('.pp-menu [data-a="estado"]').click(); await espera(30); q('.pp-menu [data-a="est-terminado"]').click();
      const qt = await hasta(() => q('.pp-estq'), 3000, 'la pregunta de «Terminado»');
      ok(/Tiene 2 publicaciones «Programado» de hoy en adelante: siguen en Zernio y la Mesa no las toca\./.test(qt.textContent) && !qt.querySelector('.pp-estq-m'), 'la pregunta de «Terminado»: ' + qt.textContent);
      qt.querySelector('[data-q="no"]').click(); await espera(60);
      igual(hfE().de(M._in.CL.find(c => c.id === CLIENTE)), 'activo', '«No» lo cambió'); ok(!q('.pp-estq'), 'sigue la pregunta');
      clicDerecho(blq(CLIENTE)); await espera(30); q('.pp-menu [data-a="estado"]').click(); await espera(30); q('.pp-menu [data-a="est-terminado"]').click();
      (await hasta(() => q('.pp-estq [data-q="si"]'), 3000, 'otra vez')).click();
      await hasta(() => hfE().de(M._in.CL.find(c => c.id === CLIENTE)) === 'terminado', 3000, 'a «Terminado»');
      igual(['r1', 'r2'].map(id => M._in.estadoDe(slot(id), M.board())), ['programado', 'programado'], 'tocó las Programadas');
      await M.estadoCliente(CLIENTE, 'activo');
      // el menú de un esporádico
      const e = await hfEsp('Esporádico HF11'); M.personal._p.salirEsp(); M.personal._p.cvistaPoner('esporadicos'); await M.personal.render(); await espera(30);
      clicDerecho(q(`.pp-clientes [data-pp="esp"][data-id="${e}"]`)); await espera(30);
      ok(menuTxt()[0] === 'EstadoLead' && menuTxt().includes('Borrar esporádico'), 'el menú del esporádico: ' + json(menuTxt()));
      q('.pp-menu [data-a="estado"]').click(); await espera(30); q('.pp-menu [data-a="est-terminado"]').click();
      await hasta(async () => (await M._in.idbGet('tareas', e)).estado === 'terminado', 3000, 'el esporádico a «Terminado»');
      ok(!q('.pp-estq'), 'un esporádico preguntó sin motivo ni Programadas');
      // «Editar cliente»: su desplegable en la primera fila
      paginaCerrada(); await M._in.cob.dlgCliente(CLIENTE2, 'datos');
      const se = await hasta(() => q('.detail[data-dlg="editclient"] #ec-estado'), 3000, 'el desplegable de «Editar cliente»');
      igual(se.value, 'cancelado', 'su estado'); ok(se.nextElementSibling && se.nextElementSibling.classList.contains('mx-sel'), 'no es el de la Mesa');
      ok(se.closest('.ecnom') && se.closest('.ecnom').querySelector('#ec-name'), 'no va junto al nombre');
      se.value = 'pausa'; se.dispatchEvent(new W.Event('change', { bubbles: true }));
      await hasta(() => hfE().de(M._in.CL.find(c => c.id === CLIENTE2)) === 'pausa', 3000, 'desde «Editar cliente»'); igual(se.value, 'pausa', 'el desplegable');
      se.value = 'cancelado'; se.dispatchEvent(new W.Event('change', { bubbles: true }));
      await hasta(() => q('.pp-estq'), 3000, 'la pregunta en «Editar cliente»'); igual(se.value, 'pausa', 'cambió antes de contestar');
      D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await espera(60);
      igual([se.value, hfE().de(M._in.CL.find(c => c.id === CLIENTE2))], ['pausa', 'pausa'], 'Esc cambió el estado'); ok(q('.detail[data-dlg="editclient"]:not([hidden])'), 'Esc cerró «Editar cliente»');
      M._in.closeDetail();
      // la página del esporádico: su desplegable
      await paginaAbierta(); M.personal._p.abrirEsp(e); await M.personal.render(); await espera(60);
      const sp = await hasta(() => q('.pp-ep [data-pp="ep-est"]'), 3000, 'el desplegable de la página');
      igual(sp.value, 'terminado', 'el suyo'); sp.value = 'lead'; sp.dispatchEvent(new W.Event('change', { bubbles: true }));
      await hasta(async () => (await M._in.idbGet('tareas', e)).estado === 'lead', 3000, 'desde su página');
      await M.personal.render(); igual(q('.pp-ep [data-pp="ep-est"]').value, 'lead', 'la página no lo enseña');
    } finally { M._in.closeDetail(); paginaCerrada(); await sinTareas(); await hfQuitar2(); await limpiar(); }
  });
  prueba('HF12', 'El estado desde el iPhone, en el núcleo (D-642): cliEstado; lo visto es su estado y su motivo (el de un cancelado); aplica la regla de MESA.estadoCliente en un mensual y en un esporádico; lo mismo otra vez, ya; cambiado en el Mac, choque, salvo si el Mac hizo lo mismo; con «Programado» por delante lo dice; un estado no válido o un cliente que no está, error', async () => {
    const key = await tableroMovil(); await sinTareas();
    let e = null;
    try {
      await hfPersonal(); e = await hfEsp('Esporádico HF12');
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          const val = op => M._in.movil.valor(op), cli = () => M._in.idbGet('clients', CLIENTE);
          igual(await val({ slot: CLIENTE, campo: 'cliEstado' }), { v: { estado: 'activo', motivo: '' } }, 'lo visto de un mensual');
          igual(await val({ slot: e, campo: 'cliEstado' }), { v: { estado: 'lead', motivo: '' } }, 'lo visto de un esporádico');
          let y = await xfAplica({ slot: CLIENTE, campo: 'cliEstado', valor: { estado: 'pausa' }, visto: { estado: 'activo', motivo: '' } }); ok(y.ok && !y.ya, 'a «En pausa»: ' + json(y));
          igual((await cli()).estado, 'pausa', 'no cambió');
          y = await xfAplica({ slot: CLIENTE, campo: 'cliEstado', valor: { estado: 'pausa' }, visto: { estado: 'activo', motivo: '' } }); ok(y.ok && y.ya, 'lo mismo otra vez: ' + json(y));
          await M._in.idbPut('clients', CLIENTE, { ...(await cli()), estado: 'terminado', estadoAt: new Date(Date.now() + 1000).toISOString() }); await M._in.loadClients();   // cambiado en el Mac
          y = await xfAplica({ slot: CLIENTE, campo: 'cliEstado', valor: { estado: 'lead' }, visto: { estado: 'pausa', motivo: '' } });
          igual(y.choque && y.choque.ahora, { estado: 'terminado', motivo: '' }, 'lo del Mac no es un choque: ' + json(y)); igual((await cli()).estado, 'terminado', 'pisó lo del Mac');
          y = await xfAplica({ slot: CLIENTE, campo: 'cliEstado', valor: { estado: 'terminado' }, visto: { estado: 'pausa', motivo: '' } }); ok(y.ok && y.ya, 'el Mac hizo lo mismo: ' + json(y));
          y = await xfAplica({ slot: CLIENTE, campo: 'cliEstado', valor: { estado: 'cancelado', motivo: 'Cerró la tienda' }, visto: { estado: 'terminado', motivo: '' } });
          ok(y.ok && /1 publicación «Programado»: sigue en Zernio/.test((y.avisos || [])[0] || ''), 'sus Programadas: ' + json(y));
          igual([(await cli()).estado, (await cli()).motivo], ['cancelado', 'Cerró la tienda'], 'cancelado con su motivo');
          igual(await val({ slot: CLIENTE, campo: 'cliEstado' }), { v: { estado: 'cancelado', motivo: 'Cerró la tienda' } }, 'lo visto de un cancelado');
          { const B = await M._in.idbGet('boards', key); igual(M._in.estadoDe(B.slots.find(x => x.id === 'r3'), B), 'programado', 'tocó la Programada'); }
          y = await xfAplica({ slot: e, campo: 'cliEstado', valor: { estado: 'terminado' }, visto: { estado: 'lead', motivo: '' } }); ok(y.ok, 'el esporádico: ' + json(y));
          igual((await M._in.idbGet('tareas', e)).estado, 'terminado', 'el esporádico no cambió');
          igual((await xfAplica({ slot: e, campo: 'cliEstado', valor: { estado: 'archivado' }, visto: { estado: 'terminado', motivo: '' } })).error, 'estado no válido', 'un estado que no existe');
          igual((await xfAplica({ slot: 'nadie-hf12', campo: 'cliEstado', valor: { estado: 'pausa' }, visto: { estado: 'activo', motivo: '' } })).error, 'no existe', 'un cliente que no está');
        } finally { await C.fin(); }
      });
    } finally { await sinTareas(); await limpiar(); }
  });

  prueba('HF13', 'El estado en el iPhone (D-640, D-642): en «Clientes», «Activos N ⌄» junto al título, también con todos activos (al día a propósito, D-759), con su hoja (sus estados, su cuenta y ✓) que enseña solo los de su estado, recordado en la pestaña; la página de un esporádico (y la de uno de solo contenido) con su fila «Estado» y su hoja de cinco; «Cancelado», su pregunta con el motivo; se guarda en su cola, mesa-movil-ops10 (nunca en una de antes), y el núcleo lo aplica', async () => {
    const key = await tableroMovil(); await sinTareas();
    const cola = n => JSON.parse(W.localStorage.getItem('mesa-movil-ops' + n) || '[]');
    try {
      await hfPersonal(); await hfCli2(); const e = await hfEsp('Esporádico HF13');
      for (const k of ['mesa-movil-cest']) W.sessionStorage.removeItem(k); W.sessionStorage.setItem('mesa-movil-cvista', 'mensuales');
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          await M.movil.releer(); W.location.hash = '#clientes'; await hasta(() => W.document.querySelector('#movil .clis'), 6000, 'Clientes: ' + mvTxt(W.document.getElementById('movil')).slice(0, 300) + ' · ' + json((W.MESA_ERRORES || []).slice(0, 3)));
          const cn = () => [...W.document.querySelectorAll('#movil .clis .cli')].map(b => mvTxt(b));
          const n0 = mvTxt(W.document.querySelector('#movil [data-a="cest"]')); ok(/^Activos \d+$/.test(n0), 'con todos activos no sale la píldora: ' + n0);
          C.sv.escribirMac('clients', CLIENTE2, { ...(await M._in.idbGet('clients', CLIENTE2)), estado: 'pausa', estadoAt: new Date().toISOString() });   // el Mac lo pone en pausa
          const mm = await C.n.mirar(); ok(mm && mm.nuevos >= 1, 'no bajó lo del Mac: ' + json(mm));
          await hasta(() => mvTxt(W.document.querySelector('#movil [data-a="cest"]')) !== n0, 6000, 'la píldora con lo bajado del Mac');
          const p = W.document.querySelector('#movil [data-a="cest"]'); ok(p.closest('.mv-cest-h') && p.closest('.mv-cest-h').querySelector('h1'), 'la píldora no va junto al título');
          ok(/^Activos \d+$/.test(mvTxt(p)), 'la píldora: ' + mvTxt(p));
          ok(cn().some(t => t.includes(NOMBRE)) && !cn().some(t => t.includes(NOMBRE2)), 'enseña uno en pausa: ' + json(cn()));
          clicCara('#movil [data-a="cest"]'); let h = await hojaCara('[data-cest]', 'su hoja');
          igual([...h.querySelectorAll('[data-cest]')].map(b => [b.dataset.cest, mvTxt(b.querySelector('.mv-cest-n')), !!b.querySelector('.ck svg')]), [['activo', String(M._in.CL.filter(c => M._in.estado.de(c) === 'activo').length), true], ['pausa', '1', false]], 'su hoja');
          clicCara('#movil .hoja [data-cest="pausa"]'); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'que se cierre');
          await hasta(() => cn().some(t => t.includes(NOMBRE2)), 3000, 'los de «En pausa»'); ok(!cn().some(t => t.includes(NOMBRE)), 'sigue el activo');
          igual(JSON.parse(W.sessionStorage.getItem('mesa-movil-cest')).mensuales, 'pausa', 'la pestaña no lo recuerda');
          // Esporádicos: el suyo
          clicCara('#movil [data-a="cvista"][data-v="esporadicos"]'); await espera(120);
          igual(mvTxt(W.document.querySelector('#movil [data-a="cest"]')), 'Leads 1', 'la píldora de los esporádicos');
          // la página del esporádico: su fila «Estado» y su hoja
          await irMovil('#esp/' + e, '#movil .mv-estg [data-a="cliest"]');
          const f = W.document.querySelector('#movil .mv-estg [data-a="cliest"]'); igual(mvTxt(f), 'Estado Lead', 'su fila');
          clicCara('#movil .mv-estg [data-a="cliest"]'); h = await hojaCara('[data-est]', 'su hoja «Estado»');
          igual([...h.querySelectorAll('[data-est]')].map(b => [b.dataset.est, !!b.querySelector('.ck')]), [['lead', true], ['activo', false], ['pausa', false], ['terminado', false], ['cancelado', false]], 'los cinco');
          clicCara('#movil .hoja [data-est="cancelado"]'); h = await hojaCara('[data-mot]', 'la pregunta de «Cancelado»');
          ok(/¿Pasar «Esporádico HF13» a «Cancelado»\?/.test(mvTxt(h)) && !/Programado/.test(mvTxt(h)), 'la pregunta: ' + mvTxt(h));
          h.querySelector('[data-mot]').value = 'No siguió';
          C.corte.demora = 1500; clicCara('#movil .hoja [data-a2="si"]'); await espera(80);
          igual(cola(10).map(o => [o.campo, o.slot, o.valor, o.visto]), [['cliEstado', e, { estado: 'cancelado', motivo: 'No siguió' }, { estado: 'lead', motivo: '' }]], 'en su cola');
          ok(!['', '2', '3', '4', '5', '6', '7', '8', '9'].some(n => cola(n).some(o => o.campo === 'cliEstado')), 'en una cola que lee una Mesa anterior');
          C.corte.demora = 0;
          await hasta(async () => (await M._in.idbGet('tareas', e)).estado === 'cancelado', 15000, 'el núcleo no lo aplicó');
          igual((await M._in.idbGet('tareas', e)).motivo, 'No siguió', 'su motivo'); await hasta(() => !cola(10).length, 8000, 'quedó en la cola');
          // un cliente de solo contenido: su fila también
          await M._in.editarCliente(CLIENTE2, o => ({ ...o, servicio: 'contenido', servicioAt: new Date().toISOString() })); await M._in.loadClients(); await M.movil.releer();
          await irMovil('#cli/' + CLIENTE2, '#movil .mv-estg [data-a="cliest"]');
          igual(mvTxt(W.document.querySelector('#movil .mv-estg [data-a="cliest"]')), 'Estado En pausa', 'la fila de solo contenido');
        } finally { await C.fin(); }
      });
    } finally { W.sessionStorage.removeItem('mesa-movil-cest'); await sinTareas(); await hfQuitar2(); await limpiar(); }
  });
  prueba('HF14', 'Arreglos de la revisión del lote 6 (D-638, D-640 a D-642): un cliente que no está activo no tiene «Factura sin emitir» en lo urgente (su línea) y su acuerdo dice «no se crea sola mientras esté …»; «Pagos» dice lo que dice su acuerdo; «+ Esporádico» lleva la lista a «Leads»; «Pasar a mensual…» conserva el motivo y la fecha; un motivo largo del iPhone se recorta; en «Vista cliente» de un esporádico el interruptor no se mueve', async () => {
    // 1 · las facturas sin emitir de un cliente parado
    await jeBase({ reloj: '2026-12-06T10:00:00+01:00', cobros: [jeHecha('2026-10'), jeHecha('2026-11')] });
    try {
      const C0 = M._in.cob, lin = () => (C0.linea(CLIENTE) || {}).k, pill = () => (C0.pagosMes(CLIENTE, '2026-12') || []).map(x => x.e.k), acu = () => C0.resumen(M._in.CL.find(c => c.id === CLIENTE));
      igual([lin(), pill().includes('sinemitir')], ['sin', true], 'activo: su factura de diciembre, sin emitir');
      ok(C0.urgente(CLIENTE) && C0.urgente(CLIENTE).e.k === 'sinemitir', 'activo: lo urgente, su factura sin emitir');
      ok(/se crea sola el día/.test(acu()), 'activo, su acuerdo: ' + acu());
      await M.estadoCliente(CLIENTE, 'pausa');
      ok(lin() !== 'sin', 'en pausa, su línea dice «Factura sin emitir»');
      ok(!(C0.urgente(CLIENTE) && C0.urgente(CLIENTE).e.k === 'sinemitir'), 'en pausa, lo urgente es su factura sin emitir');
      ok(pill().includes('sinemitir'), '«Pagos» dice lo que dice su acuerdo, también en pausa: ' + json(pill()));
      ok(/no se crea sola mientras esté «En pausa»/.test(acu()) && !/se crea sola el día/.test(acu()), 'en pausa, su acuerdo: ' + acu());
      ok(!(C0.pagosMes(CLIENTE, '2026-11') || []).some(x => x.e.k === 'sinemitir'), 'noviembre, cobrada');
      await M.estadoCliente(CLIENTE, 'activo');
      igual(lin(), 'sin', 'activo otra vez, su línea');
    } finally { await jeFin(); }
    await tablero([pub(1)]); await sinTareas();
    const nuevos = [];
    try {
      await hfPersonal(); const P = M.personal._p;
      // 2 · «+ Esporádico» (su diálogo) lleva la lista a «Leads»
      const a = await hfEsp('Activo HF14'), b = await hfEsp('Pausa HF14'); await M.estadoCliente(a, 'activo'); await M.estadoCliente(b, 'pausa');
      await paginaAbierta(); P.cvistaPoner('esporadicos'); await M.personal.render(); await espera(30);
      const sel = () => q('.pp-clientes [data-pp="cest"]');
      igual(sel() && sel().value, 'activo', 'la lista empieza en «Activos»');
      q('[data-pp="esp-nuevo"]').click(); await hasta(() => q('#pp-esp-n'), 3000, 'su diálogo');
      q('#pp-esp-n').value = 'Nuevo HF14'; q('.pp-espf').requestSubmit();
      await hasta(() => P.esps().some(e => e.txt === 'Nuevo HF14'), 4000, 'el esporádico nuevo'); await espera(150);
      const n = P.esps().find(e => e.txt === 'Nuevo HF14'); nuevos.push(n.id);
      if (P.salirEsp) P.salirEsp(); await M.personal.render(); await espera(40);
      igual(sel() && sel().value, 'lead', 'la lista no pasó a «Leads»');
      ok(qa('.pp-clientes .pp-bw[data-c]').some(x => x.dataset.c === n.id), 'el nuevo no se ve');
      // 3 · «Pasar a mensual…» de un cancelado: su motivo y su fecha
      await M.estadoCliente(b, 'cancelado', { motivo: 'Cerró el local' }); const at0 = (await M._in.idbGet('tareas', b)).estadoAt;
      P.abrirCard(b); await espera(80); q('[data-pp="ep-mas"]').click(); await espera(40); q('.pp-menu button[data-a="pasar"]').click(); await espera(60);
      q('[data-pp-pasar]').click();
      await hasta(() => M._in.CL.some(c => c.name === 'Pausa HF14'), 4000, 'el mensual nuevo');
      const c = M._in.CL.find(x => x.name === 'Pausa HF14'); nuevos.push(c.id);
      igual([c.estado, c.motivo, c.estadoAt], ['cancelado', 'Cerró el local', at0], 'el mensual de un cancelado');
      for (const [i, at] of [['hf14-f', '2099-01-01T00:00:00.000Z'], ['hf14-r', '1']]) { await M.addClient({ id: i, name: 'Fecha ' + i, estado: 'pausa', estadoAt: at }); nuevos.push(i); const x = M._in.CL.find(y => y.id === i); ok(Date.parse(x.estadoAt) <= Date.now() && Date.parse(x.estadoAt) > Date.now() - 60000, `addClient con estadoAt «${at}»: ${x.estadoAt}`); }
      if (P.salirEsp) P.salirEsp(); paginaCerrada();
      // 5 · «Vista cliente» de un esporádico: el interruptor no se mueve con su desplegable de estado
      await paginaAbierta(); P.abrirEsp(a); await hasta(() => q('.pp-ep [data-pp="ep-vc"]'), 3000, 'su página');
      await espera(60); const x0 = q('.pp-ep-vcs').getBoundingClientRect();
      ok(q('.pp-ep-est .mx-sel'), 'su desplegable de estado');
      q('[data-pp="ep-vc"]').click(); await hasta(() => q('.pp-ep.vc'), 3000, 'su «Vista cliente»'); await espera(60);
      const x1 = q('.pp-ep-vcs').getBoundingClientRect();
      igual([Math.round(x1.left), Math.round(x1.top)], [Math.round(x0.left), Math.round(x0.top)], 'el interruptor se mueve');
      ok(!q('.pp-ep.vc [data-pp="ep-est"]'), 'en «Vista cliente», un desplegable de estado que responde');
      q('[data-pp="ep-vc"]').click(); await espera(60);
    } finally { if (M.personal._p.salirEsp) M.personal._p.salirEsp(); paginaCerrada(); await sinTareas(); for (const id of nuevos) await M.removeClient(id).catch(() => {}); }
    // 4 · un motivo de más de 200 del iPhone se recorta (como en el Mac); en «sin subir», «Estado del cliente» una vez
    const key = await tableroMovil(); await sinTareas();
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          const largo = 'x'.repeat(260);
          const y = await xfAplica({ slot: CLIENTE, campo: 'cliEstado', valor: { estado: 'cancelado', motivo: largo }, visto: { estado: 'activo', motivo: '' } }); ok(y.ok, 'un motivo largo: ' + json(y));
          igual(((await M._in.idbGet('clients', CLIENTE)).motivo || '').length, 200, 'su motivo, recortado');
        } finally { await C.fin(); }
      });
      const src = await (await W.fetch('../mesa/movil.js', { cache: 'no-store' })).text();
      ok(!/campo: 'cliEstado'[^\n]*etq: 'Estado'/.test(src), '«Estado del cliente · Estado» en «sin subir»');
    } finally { await sinTareas(); await limpiar(); }
  });

  prueba('HF15', 'Los estados en una ventana que solo mira (D-640, D-641, solomira 1.10): el desplegable «Activos N ⌄» es «ver» y filtra, y «Estado» del clic derecho, que abre los cinco con el suyo, también; los cinco, su pregunta, el desplegable de «Editar cliente» y el de la página de un esporádico son «cambiar» y se frenan con el aviso, sin cambiar nada', async () => {
    await tablero([pub(1)]); await sinTareas();
    let e = null;
    try {
      await hfPersonal(); await hfCli2(); await M.estadoCliente(CLIENTE2, 'pausa'); e = await hfEsp('Esporádico HF15');
      await paginaAbierta(); M.personal._p.cvistaPoner('mensuales'); await M.personal.render(); await espera(40);
      const SM = vaSM(), cl = el => SM.clasificar(el, 'clic');
      const cest = q('.pp-clientes .pp-cest .mx-sel'); ok(cest, 'sin el desplegable');
      igual(cl(cest), 'ver', 'el desplegable de los estados');
      // el clic derecho del bloque: «Abrir» y «Editar cliente…», ver; «Estado», cambiar
      const blq = q(`.pp-clientes .tj-b[data-pp="cliente"][data-c="${CLIENTE}"]`); ok(blq, 'sin la tarjeta');
      vaMenu(blq); await hasta(() => q('.cpmenu [role="menuitem"]'), 2000, 'su menú');
      const it = t => [...qa('.cpmenu [role="menuitem"]')].find(x => x.textContent.trim().startsWith(t));
      igual([cl(it('Abrir')), cl(it('Editar cliente')), cl(it('Estado'))], ['ver', 'ver', 'ver'], 'su menú (abrir los cinco es mirar el suyo)');
      // sus cinco y la pregunta, abiertos antes de mirar
      it('Estado').click(); await hasta(() => q('.cpmenu.pp-mests'), 2000, 'los cinco');
      igual([...qa('.cpmenu.pp-mests [role="menuitemradio"]')].map(cl), ['cambiar', 'cambiar', 'cambiar', 'cambiar', 'cambiar'], 'los cinco');
      [...qa('.cpmenu.pp-mests [role="menuitemradio"]')].find(x => x.textContent.includes('Cancelado')).click();
      await hasta(() => q('.pp-estq [data-q="si"]'), 3000, 'la pregunta');
      vaOn(); vaSinAviso();
      igual([cl(q('.pp-estq .pp-estq-m')), cl(q('.pp-estq [data-q="si"]'))], ['campo', 'cambiar'], 'la pregunta (el motivo, un campo: solo lectura)');
      vaClic(q('.pp-estq [data-q="si"]')); await espera(120);
      ok(vaAviso(), 'sin el aviso de abajo'); igual(hfE().de(M._in.CL.find(c => c.id === CLIENTE)), 'activo', 'lo cambió mirando');
      vaOff(); M.personal._p.cerrarMenu && M.personal._p.cerrarMenu(); D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(60);
      // mirando, el desplegable filtra
      vaOn(); vaSinAviso();
      const s = q('.pp-clientes [data-pp="cest"]'); s.value = 'pausa'; s.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(80);
      ok(qa('.pp-clientes .pp-bw[data-c]').some(b => b.dataset.c === CLIENTE2) && !qa('.pp-clientes .pp-bw[data-c]').some(b => b.dataset.c === CLIENTE), 'mirando, el desplegable no filtra');
      ok(!vaAviso(), 'filtrar da el aviso');
      vaOff(); s.value = 'activo'; s.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(60);
      // la página de un esporádico y «Editar cliente»
      M.personal._p.abrirEsp(e); await hasta(() => q('.pp-ep-est .mx-sel'), 3000, 'su desplegable');
      igual(cl(q('.pp-ep-est .mx-sel')), 'cambiar', 'el desplegable del esporádico');
      M.personal._p.salirEsp(); paginaCerrada();
      M._in.cob.dlgCliente(CLIENTE, 'datos'); await hasta(() => q('.ecest .mx-sel'), 3000, '«Editar cliente»');
      igual(cl(q('.ecest .mx-sel')), 'cambiar', 'el desplegable de «Editar cliente»');
      M._in.closeDetail();
    } finally { vaOff(); vaSinAviso(); try { M._in.closeDetail(); } catch (x) { /* */ } paginaCerrada(); await sinTareas(); await limpiar(); }
  });
  prueba('HF16', 'El estado de un mensual en el iPhone (D-643, la A de Kevin): en «Clientes» su tarjeta se desliza y da «Estado», que abre la hoja de la fila de un esporádico (los cinco, ✓ en el suyo); elegir uno lo guarda en su cola (-ops10) y la tarjeta sale de su lista al momento; mientras se guarda, no se desliza; la de un esporádico, igual; sin red, «Estado» no abre nada', async () => {
    const key = await tableroMovil(); await sinTareas();
    const cola = n => JSON.parse(W.localStorage.getItem('mesa-movil-ops' + n) || '[]');
    try {
      await hfPersonal(); await hfCli2(); const e = await hfEsp('Esporádico HF16');
      W.sessionStorage.removeItem('mesa-movil-cest'); W.sessionStorage.setItem('mesa-movil-cvista', 'mensuales');
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          await M.movil.releer(); W.location.hash = '#clientes'; await hasta(() => W.document.querySelector('#movil .clis'), 6000, 'Clientes');
          const dz = 'cli|' + CLIENTE2, cn = () => [...W.document.querySelectorAll('#movil .clis .cli')].map(b => mvTxt(b));
          await hasta(() => zaW(dz), 3000, 'la tarjeta del mensual, sin su envoltorio');
          ok(zaW(dz).querySelector(':scope > .cli, :scope > .mv-clw'), 'su tarjeta no va dentro');
          igual(zaBotones(dz), [['Estado', 'gris']], 'su botón');
          ok(zaW(dz).querySelector('.mv-dzb svg circle'), 'su botón sin su icono');
          // sin red: «Estado» no abre nada y lo dice
          zaDesliza(dz, -140); await espera(380); igual(zaDx(dz), -88, 'no se quedó abierta');
          { const w = zaW(dz); w.classList.add('dz-mueve'); const x = zaX(dz); w.classList.remove('dz-mueve'); ok(Math.abs(x + 88) < 1, 'la tarjeta no va con el dedo: ' + x); }   // su sitio sin la transición: sin depender de los fotogramas (el arnés de WebKit los retrasa)
          sinAviso(); M.movil._ST.red = false;
          try { zaToque(zaW(dz).querySelector('.mv-dzb')); await hasta(() => /Sin conexión/.test((W.document.querySelector('#movil .toast') || {}).textContent || ''), 2000, 'sin red no lo dice'); await espera(200); ok(!W.document.querySelector('#movil .hoja.on'), 'sin red abrió su hoja'); }
          finally { M.movil._ST.red = true; }
          await hasta(() => zaW(dz) && zaDx(dz) === 0, 3000, 'la tarjeta no se cerró');
          // con red: su hoja, la de la fila de un esporádico
          await espera(650); zaDesliza(dz, -140); await espera(380); igual(zaDx(dz), -88, 'no se abrió otra vez');
          zaToque(zaW(dz).querySelector('.mv-dzb'));
          let h = await hojaCara('[data-est]', 'su hoja «Estado»');
          ok(mvTxt(h).includes(NOMBRE2) && /ahora Activo/.test(mvTxt(h)), 'su hoja no dice de quién es: ' + mvTxt(h));
          igual([...h.querySelectorAll('[data-est]')].map(b => [b.dataset.est, !!b.querySelector('.ck')]), [['lead', false], ['activo', true], ['pausa', false], ['terminado', false], ['cancelado', false]], 'los cinco');
          ok(!zaW(dz) || zaDx(dz) === 0, 'la tarjeta sigue abierta debajo de la hoja');
          C.corte.demora = 4000; clicCara('#movil .hoja [data-est="pausa"]'); await espera(80);
          igual(cola(10).map(o => [o.campo, o.slot, o.valor && o.valor.estado]), [['cliEstado', CLIENTE2, 'pausa']], 'en su cola');
          await hasta(() => !cn().some(t => t.includes(NOMBRE2)), 3000, 'sigue en «Activos» mientras se guarda');
          await hasta(() => W.document.querySelector('#movil [data-a="cest"]'), 3000, 'sin la píldora');
          // mientras se guarda, en «En pausa», su tarjeta no se desliza
          clicCara('#movil [data-a="cest"]'); await hojaCara('[data-cest="pausa"]', 'la hoja de la píldora'); clicCara('#movil .hoja [data-cest="pausa"]');
          await hasta(() => cn().some(t => t.includes(NOMBRE2)), 3000, 'no está en «En pausa»');
          if (cola(10).length) ok(!zaW(dz), 'se desliza mientras se guarda');
          C.corte.demora = 0;
          await hasta(async () => M._in.estado.de(await M._in.idbGet('clients', CLIENTE2)) === 'pausa', 15000, 'el núcleo no lo aplicó');
          await hasta(() => !cola(10).length, 8000, 'quedó en la cola');
          await M.movil.releer(); await hasta(() => zaW(dz), 4000, 'guardado, no se desliza otra vez');
          // un esporádico, igual
          clicCara('#movil [data-a="cvista"][data-v="esporadicos"]'); await espera(120);
          const dze = 'cli|' + e; await hasta(() => zaW(dze), 3000, 'la tarjeta del esporádico, sin su envoltorio');
          igual(zaBotones(dze), [['Estado', 'gris']], 'el botón del esporádico');
          await espera(650); zaDesliza(dze, -140); await espera(380); zaToque(zaW(dze).querySelector('.mv-dzb'));
          h = await hojaCara('[data-est]', 'la hoja del esporádico');
          igual([...h.querySelectorAll('[data-est]')].filter(b => b.querySelector('.ck')).map(b => b.dataset.est), ['lead'], 'el suyo, con ✓');
          clicCara('#movil .hoja [data-est="lead"]'); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'el suyo no cierra');
          igual(cola(10).length, 0, 'el suyo guardó algo');
        } finally { C.corte.demora = 0; await C.fin(); }
      });
    } finally { W.sessionStorage.removeItem('mesa-movil-cest'); await sinTareas(); await hfQuitar2(); await limpiar(); }
  });

  // ---- /mesa-80 · lote 6 ----

  // ---- mesa-80 · lote 7b ----
  // Avisos por lo que son (D-645 a D-648): seis claves más en `ajustes.auto`, «Falta programar», «Publicado» de Zernio
  const hgRef = (id, t = 'pub') => `${t}|${CLIENTE}-${MES}|${id}`;
  const hgAuto = async () => ((await M._in.idbAll('avisos')).find(r => r.id === 'ajustes') || {}).auto || null;
  prueba('HG1', 'Lo de antes se lee con su sentido nuevo sin escribir nada: «N antes» de publicaciones e historias es su «Falta programar», «No se publicó» también el de las historias y «Cobros» el acuerdo; la primera escritura fija las seis y ya no siguen a las de antes (D-645)', async () => {
    await tablero([pub(1)]); await M._test.avBorrarTodo();
    try {
      await M._in.idbPut('avisos', 'ajustes', { id: 'ajustes', auto: { fallo: true, cliente: false }, tipos: { pub: { on: true, cuando: ['3h'] }, his: { on: true }, cob: { on: true } }, at: '2026-10-01T08:00:00.000Z' });
      await M.avisos.leer();
      const A = () => M.avisos.ajustes().auto, seis = () => ['pfalta', 'ppub', 'hfalta', 'hpub', 'hfallo', 'reneg'].map(k => A()[k]);
      igual(seis(), [true, false, true, false, true, true], 'lo leído de antes');
      igual(M.avisos.NUEVAS, ['pfalta', 'ppub', 'hfalta', 'hpub', 'hfallo', 'reneg'], 'las seis');
      igual(Object.keys(await hgAuto()).sort(), ['cliente', 'fallo'], 'leer escribió algo');
      ok((await M.avisos.ajuste('cliente', true)).ok, 'no se encendió «cliente»');
      igual(await hgAuto(), { fallo: true, cliente: true, pfalta: true, ppub: false, hfalta: true, hpub: false, hfallo: true, reneg: true }, 'la primera escritura no fijó las seis');
      ok((await M.avisos.tipo('pub', { on: false })).ok && (await M.avisos.auto('fallo', false)).ok && (await M.avisos.tipo('cob', { on: false })).ok, 'no se cambiaron las de antes');
      igual(seis(), [true, false, true, false, true, true], 'siguen a las de antes');
      ok((await M.avisos.ajuste('pfalta', false)).ok && (await M.avisos.ajuste('ses', true)).ok, 'avAjuste no cambió');
      igual([A().pfalta, M.avisos.ajustes().tipos.ses.on], [false, true], 'lo cambiado');
      ok((await M.avisos.ajuste('pub', true)).error, '«pub» no es una casilla de hoy');
    } finally { await M._test.avBorrarTodo(); }
  });
  prueba('HG2', '«Falta programar» de una publicación: 2 días y 2 h antes mientras no está programada; programada, ninguno; cambiada después (hora o caption), otra vez a su hora nueva; lo pasado no llega; «Ninguno» lo quita; publicada o cancelada, nada; un reel cuenta al marcarlo; su tipo ya no da «N antes» (D-645)', async () => {
    await tablero([pub(1, 'Foto', 12), pub(2, 'Reel', 13), pub(3, 'Foto', 14), pub(4, 'Foto', 30)]); await M._test.avBorrarTodo();
    relojEn('2026-11-05T09:00:00+01:00');
    try {
      const L = async () => (await M.avisos.lista()).avisos, fa = async id => (await L()).filter(a => a.tipo === 'falta' && a.k.startsWith(`falta|${id}|`));
      ok((await M.avisos.tipo('pub', { on: true, cuando: ['1h'] })).ok, 'no se encendió');
      igual((await L()).length, 0, 'su tipo encendido da «N antes» o «Falta programar» sin pfalta');
      ok((await M.avisos.ajuste('pfalta', true)).ok, 'no se encendió');
      let F = await fa('r1');
      igual(F.map(a => [a.k, a.titulo, a.cuerpo, a.abrir]), [
        [`falta|r1|2026-11-10T11:00:00.000Z`, 'Falta programar · Foto 1.1', `Sale el jueves a las 12:00 · ${NOMBRE}`, `pub/${CLIENTE}-${MES}/r1`],
        [`falta|r1|2026-11-12T09:00:00.000Z`, 'Falta programar · Foto 1.1', `Sale hoy a las 12:00 · ${NOMBRE}`, `pub/${CLIENTE}-${MES}/r1`]], 'sus dos avisos');
      igual((await fa('r2')).length, 2, 'un reel sin marcar no recibe los suyos');
      igual((await fa('r4')).length, 2, 'a 25 días, dentro de los 40 (segunda ronda, 1)');
      relojEn('2026-10-15T09:00:00+01:00'); igual((await fa('r4')).length, 0, 'más allá de 40 días'); relojEn('2026-11-05T09:00:00+01:00');
      const s1 = M._in.S.slots.find(x => x.id === 'r1');
      s1.caption = { orig: ['A', 'B', 'C'], text: ['A', 'B', 'C'], pick: 0 };
      M.setEstado('r1', 'programado'); M.setEstado('r2', 'programado');
      igual([(await fa('r1')).length, (await fa('r2')).length], [0, 0], 'programada avisa');
      s1.caption.text[0] = 'A retocado';
      igual((await fa('r1')).length, 2, 'con otro caption tras programarla no vuelve');
      s1.caption.text[0] = 'A'; igual((await fa('r1')).length, 0, 'con su caption de vuelta sigue avisando');
      s1.date = `${MES}-12T18:00:00.000+01:00`;
      igual((await fa('r1')).map(a => a.t), ['2026-11-10T17:00:00.000Z', '2026-11-12T15:00:00.000Z'], 'movida tras programarla, a su hora nueva');
      // «Ninguno» in its own row; its own at the same moment: one
      ok((await M.avisos.cosa(hgRef('r3'), [])).ok, 'sin «Ninguno»'); igual((await fa('r3')).length, 0, '«Ninguno» no quita «Falta programar»');
      ok((await M.avisos.cosa(hgRef('r3'), [{ n: 2, u: 'h' }, '1d'])).ok, 'sin su aviso');
      const r3 = (await L()).filter(a => a.abrir === `pub/${CLIENTE}-${MES}/r3`);
      igual(r3.map(a => a.tipo + ' ' + a.t), ['falta 2026-11-12T11:00:00.000Z', 'pub 2026-11-13T11:00:00.000Z', 'falta 2026-11-14T09:00:00.000Z'], 'su aviso y «Falta programar» a la vez, uno');
      M.setEstado('r3', 'publicado'); igual((await fa('r3')).length, 0, 'publicada avisa');
      M.setEstado('r3', null); M.setEstado('r3', 'cancelado'); igual((await fa('r3')).length, 0, 'cancelada avisa');
      // made with less than 2 days: only the one of 2 h
      M.setEstado('r2', null); relojEn('2026-11-11T13:00:00+01:00');
      igual((await fa('r2')).map(a => a.t), ['2026-11-13T09:00:00.000Z'], 'lo ya pasado llega');
    } finally { relojVuelve(); await M._test.avBorrarTodo(); }
  });
  prueba('HG3', '«Falta programar» de una historia: 2 días y 2 h antes mientras no está en Zernio; programada, ninguno; movida o con otra imagen, otra vez; cancelada, nada; «Al publicarse» solo con hfalta no (D-645)', async () => {
    await tablero([pub(1)]); await M._test.avBorrarTodo();
    relojEn('2026-11-05T09:00:00+01:00');
    try {
      const B = M._in.S; B.historias = [{ id: 'hg3a', date: '2026-11-12T18:00:00.000Z', name: 'Uno', photos: ['hg3f'] }];
      const fh = async () => (await M.avisos.lista()).avisos.filter(a => a.tipo === 'faltah');
      igual((await fh()).length, 0, 'apagado avisa');
      ok((await M.avisos.ajuste('hfalta', true)).ok, 'no se encendió');
      igual((await fh()).map(a => [a.k, a.titulo, a.cuerpo, a.abrir]), [
        ['faltah|hg3a|2026-11-10T18:00:00.000Z', 'Falta programar · Historia: Uno', `Sale el jueves a las 19:00 · ${NOMBRE}`, `his/${CLIENTE}-${MES}/hg3a`],
        ['faltah|hg3a|2026-11-12T16:00:00.000Z', 'Falta programar · Historia: Uno', `Sale hoy a las 19:00 · ${NOMBRE}`, `his/${CLIENTE}-${MES}/hg3a`]], 'sus dos avisos');
      const h = B.historias[0]; h.zernio = { id: 'z1', date: h.date, file: 'hg3f' };
      igual((await fh()).length, 0, 'programada avisa'); ok(M.avisos.programada(hgRef('hg3a', 'his')), 'no cuenta como programada');
      h.photos = ['otra']; igual((await fh()).length, 2, 'con otra imagen no vuelve'); h.photos = ['hg3f'];
      h.date = '2026-11-12T19:00:00.000Z'; igual((await fh()).length, 2, 'movida no vuelve');
      h.cancelada = true; igual((await fh()).length, 0, 'cancelada avisa');
    } finally { relojVuelve(); if (M._in.S) M._in.S.historias = []; await M._test.avBorrarTodo(); }
  });
  prueba('HG4', 'Zernio dice que la publicó (D-648): cuenta como hecha (ningún «Falta programar» aunque se moviera), quita el fallo de antes; un fallo después vuelve a contar; lo que lee la Mesa de Zernio admite «published»', async () => {
    await tablero([pub(1, 'Foto', 12)]); await M._test.avBorrarTodo();
    relojEn('2026-11-05T09:00:00+01:00');
    try {
      ok((await M.avisos.ajuste('pfalta', true)).ok, 'no se encendió');
      const fa = async () => (await M.avisos.lista()).avisos.filter(a => a.tipo === 'falta').length, s1 = M._in.S.slots.find(x => x.id === 'r1');
      M.setEstado('r1', 'programado'); s1.date = `${MES}-12T18:00:00.000+01:00`;
      igual(await fa(), 2, 'movida tras programarla no avisa');
      const ev = (evento, hora) => ({ mesa: `${CLIENTE}-${MES}|r1`, evento, categoria: 'auth_expired', programada: '2026-11-12T11:00:00.000Z', hora });
      igual(M._test.zfTomar([ev('post.failed', '2026-11-12T11:01:00.000Z'), ev('post.published', '2026-11-12T11:05:00.000Z'), { mesa: 'x', evento: 'post.scheduled', hora: '2026-11-12T11:06:00.000Z' }]), [true, true, false], 'lo que se toma de Zernio');
      igual(await fa(), 0, 'publicada por Zernio sigue pidiendo «Falta programar»');
      ok(M.avisos.programada(hgRef('r1')), 'publicada por Zernio no cuenta');
      s1.date = `${MES}-12T12:00:00.000+01:00`;
      ok(!M.avisos.fallo(`${CLIENTE}-${MES}`, 'r1'), 'el fallo de antes sigue contando');
      M._test.zfTomar([ev('post.partial', '2026-11-12T11:00:00.000Z')]);
      ok(!M.avisos.fallo(`${CLIENTE}-${MES}`, 'r1'), 'uno más viejo pisó al publicado');
      M._test.zfTomar([ev('post.failed', '2026-11-13T11:00:00.000Z')]);
      ok(M.avisos.fallo(`${CLIENTE}-${MES}`, 'r1'), 'un fallo después no cuenta');
      M._test.zfPoner([{ mesa: 'otro-tablero|r9', evento: 'post.published', hora: '2026-11-12T11:05:00.000Z' }]);
      igual(M.avisos.fallo('otro-tablero', 'r9'), null, 'de otro tablero da lo publicado como fallo');
    } finally { relojVuelve(); M._test.zfPoner([]); await M._test.avBorrarTodo(); }
  });
  prueba('HG5', 'Las casillas desde el iPhone, en el núcleo (D-646): avAjuste enciende y apaga cada una, también el sí o no de un tipo (su «cuándo» se queda), con lo visto (cambiada en otro aparato, un choque; lo mismo, hecho); una que no es, rechazada; la cola 6 de un iPhone sin recargar, con su sentido de antes (D-645): el «antes» de las publicaciones o de las historias es su «Falta programar»; «Cobros», también el acuerdo; «Si no se publica», también el de las historias; un «cuándo» de las publicaciones, hecho sin cambiar nada', async () => {
    await tablero([pub(1)]); await M._test.avBorrarTodo();
    try {
      await enMovil(async () => {
        const ap = async op => { M._in.movil.turno(true); try { return await M._in.movil.aplicar(op); } finally { M._in.movil.turno(false); } };
        const A = () => M.avisos.ajustes(), aj = (slot, on, visto) => ({ slot, campo: 'avAjuste', valor: { on }, visto: { on: visto } });
        let r = await ap(aj('ppub', true, false)); ok(r && r.ok && !r.ya, 'ppub: ' + json(r));
        igual(A().auto.ppub, true, '«Al publicarse»');
        r = await ap(aj('ses', true, false)); ok(r && r.ok, 'ses: ' + json(r));
        igual(A().tipos.ses, { on: true, cuando: [{ n: 1, u: 'd', h: '18:00' }, { n: 30, u: 'm' }] }, 'un tipo, con su «cuándo»');
        r = await ap(aj('ppub', true, false)); ok(r && r.ok && r.ya, 'lo mismo otra vez no es «hecho»: ' + json(r));
        r = await ap(aj('ppub', false, false)); ok(r && r.choque && r.choque.ahora.on === true, 'cambiada en otro aparato no es un choque: ' + json(r));
        igual(A().auto.ppub, true, 'el choque escribió');
        r = await ap(aj('pub', true, false)); igual(r && r.error, 'aviso no válido', 'el «antes» de las publicaciones por avAjuste');
        r = await ap(aj('nada', true, false)); igual(r && r.error, 'aviso no válido', 'una clave que no es');
        // la sexta, de un iPhone sin recargar
        const t0 = JSON.parse(JSON.stringify(A().tipos));
        r = await ap({ slot: 'pub', campo: 'avisoTipo', valor: { on: true }, visto: t0.pub }); ok(r && r.ok, 'avisoTipo pub: ' + json(r));
        igual([A().auto.pfalta, A().tipos.pub.on], [true, false], 'el «antes» de las publicaciones');
        r = await ap({ slot: 'his', campo: 'avisoTipo', valor: { on: true }, visto: t0.his }); ok(r && r.ok, 'avisoTipo his: ' + json(r));
        igual(A().auto.hfalta, true, 'el de las historias');
        r = await ap({ slot: 'pub', campo: 'avisoTipo', valor: { cuando: ['3h'] }, visto: t0.pub }); ok(r && r.ok, 'un «cuándo» de las publicaciones: ' + json(r));
        igual(A().tipos.pub.cuando, t0.pub.cuando, 'un «cuándo» de las publicaciones cambió algo');
        r = await ap({ slot: 'cob', campo: 'avisoTipo', valor: { on: true }, visto: A().tipos.cob }); ok(r && r.ok, 'avisoTipo cob: ' + json(r));
        igual([A().tipos.cob.on, A().auto.reneg], [true, true], '«Cobros» y su acuerdo');
        r = await ap({ slot: 'fallo', campo: 'avisoAuto', valor: { on: true }, visto: { on: false } }); ok(r && r.ok, 'avisoAuto fallo: ' + json(r));
        igual([A().auto.fallo, A().auto.hfallo], [true, true], '«Si no se publica», también de las historias');
        igual((await M._in.idbGet('avisos', 'ajustes')).auto.pfalta, true, 'en IndexedDB');
      });
    } finally { await M._test.avBorrarTodo(); }
  });

  prueba('HG6', 'La cola de las casillas (D-646): mesa-movil-ops11, que una Mesa anterior no lee; una que no se pudo aplicar cuenta en «sin subir» como las de las demás colas (también la décima, que se quedaba fuera)', async () => {
    await tableroMovil(); await M._test.avBorrarTodo();
    try {
      await enMovilPagina(async () => {
        const at = Date.now();
        W.localStorage.setItem('mesa-movil-ops11', JSON.stringify([{ id: 'ophg6a', at, estado: 'fallo', slot: 'ppub', campo: 'avAjuste', valor: { on: true }, visto: { on: false }, nombre: 'Al publicarse · publicaciones' }]));
        W.localStorage.setItem('mesa-movil-ops10', JSON.stringify([{ id: 'ophg6b', at: at + 1, estado: 'fallo', slot: CLIENTE, campo: 'cliEstado', valor: { estado: 'pausa' }, visto: { estado: 'activo' }, nombre: 'HG6' }]));
        M.movil.pintar(); await espera(150);
        await irMovil('#avisos/pub', '#movil [data-a="avaj"]');
        W.document.querySelector('#movil [data-a="avaj"][data-k="pfalta"]').click(); await espera(150);   // guardar vuelve a escribir las colas
        igual(JSON.parse(W.localStorage.getItem('mesa-movil-ops11') || '[]').map(o => o.slot), ['ppub', 'pfalta'], 'la undécima');
        igual(M.movil._ST.opsN, 3, 'en «sin subir», las dos que no se pudieron aplicar y la que espera sin nube');
        ok(!JSON.parse(W.localStorage.getItem('mesa-movil-ops6') || '[]').length, 'algo en la sexta');
      });
    } finally { try { W.localStorage.removeItem('mesa-movil-ops10'); } catch (e) { /* */ } await yeFin(); }
  });
  prueba('HG7', 'La fila «Aviso» del Mac (D-647): «Como las publicaciones» dice lo que le llegaría a esa: sin programar, «falta programar» (en su globo, «2 días y 2 h antes»); programada, «al publicarse» o «apagado»; se pone al día sola al encender; «las facturas» y «las campañas», como las páginas del iPhone; su propio aviso, igual que antes', async () => {
    await tablero([pub(1), pub(2)]); await M._test.avBorrarTodo();
    const q = sel => W.document.querySelector(sel), v = () => mvTxt(q('.detail .av-fila[data-av-ref] .av-v'));
    try {
      ok((await M.avisos.ajuste('pfalta', true)).ok, 'no se encendió «Falta programar»');
      M._in.openDetail('r1', 0); await hasta(() => q('.detail .av-fila[data-av-ref]'), 3000, 'su fila en la ventana');
      igual(v(), 'Como las publicaciones · falta programar', 'sin programar');
      q('.detail .av-fila[data-av-ref]').click(); await hasta(() => q('.av-pop'), 2000, 'su globo');
      igual(mvTxt(q('.av-pop [data-av-modo="tipo"] .av-cu')), 'Falta programar: 2 días y 2 h antes', 'en su globo');   // al día a propósito: en mayúscula, como los demás (revisión estética, B5)
      M.avisosUI.cerrar(); await espera(60);
      ok(!M.setEstado('r1', 'programado')[0].error, 'no se programó'); await M.flush();
      M._in.openDetail('r1', 0); await hasta(() => v() === 'Como las publicaciones · apagado', 3000, 'programada, sin «Al publicarse»: ' + v());
      ok((await M.avisos.ajuste('ppub', true)).ok, 'no se encendió «Al publicarse»');
      await hasta(() => v() === 'Como las publicaciones · al publicarse', 3000, 'al encender, sola: ' + v());
      igual(M.avisosUI.valor('cob|hg7', 'cob'), 'Como las facturas · apagado', 'las facturas');
      igual(M.avisosUI.valor(`cmp|c|hg7`, 'cmp'), 'Como las campañas · apagado', 'las campañas');
      ok((await M.avisos.cosa(`pub|${M.status().key}|r2`, ['1h'])).ok, 'su propio aviso');
      igual(M.avisosUI.valor(`pub|${M.status().key}|r2`, 'pub'), '1 h antes', 'su propio aviso, como antes');
    } finally { if (M.avisosUI) M.avisosUI.cerrar(); await M._test.avBorrarTodo(); }
  });
  prueba('HG8', 'Las seis casillas viajan (D-645; archivo v35): exportar las lleva y importar las trae; un archivo de antes (v34, sin ellas) se lee con su sentido nuevo, como lo de este navegador; una Mesa anterior que reescribe el registro sin ellas deja leer lo de antes otra vez, nunca las apaga a ciegas', async () => {
    await tablero([pub(1)]); await M._test.avBorrarTodo();
    try {
      ok((await M.avisos.ajuste('ppub', true)).ok && (await M.avisos.ajuste('hfalta', true)).ok, 'no se encendieron');
      await M.flush();
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      const aj = (d.avisos || []).find(r => r.id === 'ajustes'); ok(aj, 'sin sus ajustes');
      igual(['pfalta', 'ppub', 'hfalta', 'hpub', 'hfallo', 'reneg'].map(k => aj.auto[k]), [false, true, true, false, false, false], 'las seis en el archivo');
      await M._test.avBorrarTodo();
      ok(!(await M.importData(d, { confirm: false })).error, 'no se importa');
      igual([M.avisos.ajustes().auto.ppub, M.avisos.ajustes().auto.hfalta], [true, true], 'lo importado');
      // un v34: su registro, sin las seis
      await M._test.avBorrarTodo();
      const v34 = { ...d, v: 34, avisos: [{ id: 'ajustes', auto: { fallo: true, cliente: false, reel: false, resumen: false, laliga: false, caduca: false }, tipos: { ...aj.tipos, pub: { on: true, cuando: ['1h'] }, cob: { on: true, cuando: ['1d'] } }, at: new Date().toISOString() }] };
      ok(!(await M.importData(v34, { confirm: false })).error, 'un v34 no se importa');
      const A = M.avisos.ajustes().auto;
      igual([A.pfalta, A.hfallo, A.reneg, A.ppub], [true, true, true, false], 'un v34, con su sentido nuevo');
      // una 5.07 lo reescribe sin ellas: se vuelve a leer lo de antes
      await M._in.idbPut('avisos', 'ajustes', { id: 'ajustes', auto: { fallo: false }, tipos: { ...aj.tipos, pub: { on: false, cuando: ['1h'] } }, at: new Date().toISOString() });
      await M.avisos.leer();
      igual([M.avisos.ajustes().auto.pfalta, M.avisos.ajustes().auto.hfallo], [false, false], 'lo que dejó una 5.07');
    } finally { await M._test.avBorrarTodo(); }
  });
  prueba('HG9', 'Un reel en la fila «Aviso» (revisión estética, M1): sin marcar, «falta programar» y, con «Reels a su hora», «a su hora»; marcado, solo «a su hora» o «apagado», nunca «al publicarse» (se publica a mano, Zernio no lo confirma); el globo del Mac dice lo de su tipo en mayúscula, como los demás (B5)', async () => {
    await tablero([pub(1, 'Reel'), pub(2)]); await M._test.avBorrarTodo();
    const q = sel => W.document.querySelector(sel), v = () => mvTxt(q('.detail .av-fila[data-av-ref] .av-v')), ref = hgRef('r1');
    try {
      for (const k of ['pfalta', 'ppub', 'reel']) ok((await M.avisos.ajuste(k, true)).ok, 'no se encendió ' + k);
      igual(M.avisos.como('pub', false, { ref }).texto, 'falta programar · a su hora', 'sin marcar');
      igual(M.avisos.como('pub', false, { ref: hgRef('r2') }).texto, 'falta programar', 'una foto, como antes');
      igual(M.avisos.como('pub', true, { ref: hgRef('r2') }).texto, 'al publicarse', 'una foto programada, como antes');
      M._in.openDetail('r1', 0); await hasta(() => q('.detail .av-fila[data-av-ref]'), 3000, 'su fila en la ventana');
      igual(v(), 'Como las publicaciones · falta programar · a su hora', 'la fila del Mac, sin marcar');
      q('.detail .av-fila[data-av-ref]').click(); await hasta(() => q('.av-pop'), 2000, 'su globo');
      igual(mvTxt(q('.av-pop [data-av-modo="tipo"] .av-cu')), 'Falta programar: 2 días y 2 h antes · A su hora', 'en su globo, en mayúscula');
      M.avisosUI.cerrar(); await espera(60);
      ok(!M.setEstado('r1', 'programado')[0].error, 'no se marcó'); await M.flush();
      ok(M.avisos.programada(ref), 'marcado, no cuenta como programado');
      igual(M.avisos.como('pub', true, { ref }).texto, 'a su hora', 'marcado: nunca «al publicarse»');
      M._in.openDetail('r1', 0); await hasta(() => v() === 'Como las publicaciones · a su hora', 3000, 'la fila del Mac, marcado: ' + v());
      ok((await M.avisos.ajuste('reel', false)).ok, 'no se apagó «Reels a su hora»');
      await hasta(() => v() === 'Como las publicaciones · apagado', 3000, 'sin «Reels a su hora», apagado: ' + v());
      igual(M.avisos.como('pub', true, { ref }).on, false, 'apagado, sin encender');
    } finally { if (M.avisosUI) M.avisosUI.cerrar(); await M._test.avBorrarTodo(); }
  });
  prueba('HG10', '«Avisos» del iPhone tras la revisión estética: un reel marcado dice «A su hora» y su hoja «Ahora: a su hora» (M1); el resumen de un tipo, tres «cuándo» y «+N», sin «·» al principio de línea (M2); el botón del «cuándo» se llama como se ve (M3); guardando el sí o no de un tipo, el aro (B4)', async () => {
    const key = await tableroMovil(); await M._test.avBorrarTodo();
    for (const k of ['pfalta', 'ppub', 'reel']) ok((await M.avisos.ajuste(k, true)).ok, 'no se encendió ' + k);
    ok((await M.avisos.tipo('tar', { on: true, cuando: ['1h', '3h', '1d', '1s'] })).ok, 'no se pusieron los cuatro');
    try {   // «Aviso» va apagado mientras se guarda lo suyo (D-899): se pulsa cuando se enciende, que un clic en un botón apagado no abre nada
      await enMovilPagina(async () => {
        relojEn('2026-11-01T10:00:00+01:00'); await M.movil.releer();
        await irMovil(`#pub/${key}/r4`, '#movil [data-a="avcosa"]'); await espera(150);
        igual(mvTxt(W.document.querySelector('#movil [data-a="avcosa"] .v')), 'Falta programar Como las publicaciones', 'sin marcar, corto');
        (await hasta(() => { const b = W.document.querySelector('#movil [data-a="avcosa"]'); return b && !b.disabled && b; }, 3000, '«Aviso», encendido')).click(); let h = await hojaCara('[data-av-m]', 'su hoja');
        igual(mvTxt(h.querySelector('[data-av-m="tipo"]')), 'Como las publicaciones Ahora: falta programar, 2 días y 2 h antes · a su hora', 'su hoja, sin marcar');
      });
      ok(!M.setEstado('r4', 'programado')[0].error, 'no se marcó'); await M.flush();
      await enMovilPagina(async () => {
        relojEn('2026-11-01T10:00:00+01:00'); await M.movil.releer();
        await irMovil(`#pub/${key}/r4`, '#movil [data-a="avcosa"]'); await espera(150);
        igual(mvTxt(W.document.querySelector('#movil [data-a="avcosa"] .v')), 'A su hora Como las publicaciones', 'marcado, nunca «Al publicarse»');
        (await hasta(() => { const b = W.document.querySelector('#movil [data-a="avcosa"]'); return b && !b.disabled && b; }, 3000, '«Aviso», encendido')).click(); const h = await hojaCara('[data-av-m]', 'su hoja');
        igual(mvTxt(h.querySelector('[data-av-m="tipo"]')), 'Como las publicaciones Ahora: a su hora', 'su hoja, marcado');
        W.history.back(); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'la hoja cerrada');
        await irMovil('#avisos', '#movil [data-ir="avisos/tar"]');
        const res = W.document.querySelector('#movil [data-ir="avisos/tar"]').textContent;
        ok(/ \+1/.test(res) && !/ ·/.test(res) && (res.match(/·/g) || []).length === 2, 'el resumen de Tareas: tres, «+1» y «·» pegado a lo de antes: ' + JSON.stringify(res));
        await irMovil('#avisos/tar', '#movil .mv-av-tb[data-k="tar"]');
        const tb = W.document.querySelector('#movil .mv-av-tb[data-k="tar"]');
        ok(tb.getAttribute('aria-label').startsWith(mvTxt(tb.querySelector('.v')).split(' ')[0] + ' ') && tb.getAttribute('aria-label').startsWith('Antes o a su hora: '), 'el botón del «cuándo» sin el nombre que se ve: ' + tb.getAttribute('aria-label'));
        W.localStorage.setItem('mesa-movil-ops11', JSON.stringify([{ id: 'ophg10', at: Date.now(), estado: 'nueva', slot: 'tar', campo: 'avAjuste', valor: { on: false }, visto: { on: true }, nombre: 'Tareas' }]));
        M.movil.pintar(); await espera(60);
        ok(W.document.querySelector('#movil .mv-av-tb[data-k="tar"] .mv-gira'), 'guardando su sí o no, sin el aro en su «cuándo»');
      });
    } finally { await yeFin(); }
  });
  prueba('HG11', 'Tras la revisión funcional: una Programada con foto horizontal sigue programada aunque su foto no esté leída aquí (otro cliente, el iPhone): cuentan las fotos y el encuadre elegido, no lo que sale de su tamaño (A1); un encuadre cambiado, sí cuenta; la fila «Aviso» del Mac cambia sola al cambiar su caption (M3); la copia de una collab publicada en el otro tablero no recibe «Falta programar» (B3)', async () => {
    await tablero([pub(1), pub(2)]); await M._test.avBorrarTodo();
    const ref = hgRef('r1'), q = sel => W.document.querySelector(sel), v = () => mvTxt(q('.detail .av-fila[data-av-ref] .av-v'));
    const [fid] = await poner('r1', [await foto('hg11-h.jpg', 1600, 1000, '#7a4a3c')]);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'Cercano', text: 'uno' }, { tone: 'Profesional', text: 'dos' }, { tone: 'Poético', text: 'tres' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    let guardado = null;
    try {
      for (const k of ['pfalta', 'ppub']) ok((await M.avisos.ajuste(k, true)).ok, 'no se encendió ' + k);
      await hasta(() => M.files[fid], 3000, 'su foto, leída'); ok(M.files[fid].w > M.files[fid].h, 'su foto, horizontal: ' + JSON.stringify([M.files[fid].w, M.files[fid].h]));
      ok(!M.setEstado('r1', 'programado')[0].error, 'no se programó'); await M.flush();
      ok(M.avisos.programada(ref), 'recién programada, no cuenta');
      guardado = M.files[fid]; delete M.files[fid];   // como en el tablero de otro cliente o en el iPhone: su foto sin leer
      ok(M.avisos.programada(ref), 'sin su foto leída aquí, deja de contar como programada');
      ok(!(await M.avisos.lista()).avisos.some(a => a.k.startsWith('falta|r1')), 'sin su foto leída aquí, «Falta programar» en la lista');
      M.files[fid] = guardado; guardado = null;
      const S0 = M._in.S; S0.crops = S0.crops || {}; S0.crops[fid] = { fmt: 'h', cx: 0.3, cy: 0.5, z: 1 };
      ok(!M.avisos.programada(ref), 'con otro encuadre, sigue programada');
      delete S0.crops[fid]; ok(M.avisos.programada(ref), 'con su encuadre de vuelta, no cuenta');
      M._in.openDetail('r1', 0); await hasta(() => v() === 'Como las publicaciones · al publicarse', 3000, 'programada: ' + v());
      q('.detail .cappick[data-k="1"]').click();
      await hasta(() => v() === 'Como las publicaciones · falta programar', 3000, 'otro caption: la fila no se puso al día: ' + v());
      // la collab: la misma publicación en el tablero del otro cliente, publicada allí
      await hfCli2(); const key = M.status().key, s2 = slot('r2');
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [{ id: 'r2', name: s2.name, type: s2.type, date: s2.date }], force: true });
      relojEn('2026-10-30T09:00:00+01:00');   // r2 sale el 4 nov: sus dos «Falta programar», por delante
      ok((await M.avisos.lista()).avisos.some(a => a.k.startsWith('falta|r2')), 'control: sin publicar en ninguno, la collab tiene su «Falta programar» (segunda ronda, 8)');
      ok(!M.setEstado('r2', 'publicado')[0].error, 'no se publicó en el otro'); await M.flush();
      await M.open(key);
      ok(!(await M.avisos.lista()).avisos.some(a => a.k.startsWith('falta|r2')), 'la copia de una collab publicada, con «Falta programar»');
    } finally { relojVuelve(); if (guardado) M.files[fid] = guardado; await hfQuitar2(); await M._test.avBorrarTodo(); }
  });
  prueba('HG12', 'Tras la segunda ronda: un reel sin hora no dice «a su hora», como la lista, que solo manda «Reel para publicar» con su hora (D-647)', async () => {
    await tablero([pub(1, 'Reel')]); await M._test.avBorrarTodo();
    relojEn('2026-10-30T09:00:00+01:00');   // r1 sale el 3 nov
    try {
      for (const k of ['pfalta', 'ppub', 'reel']) ok((await M.avisos.ajuste(k, true)).ok, 'no se encendió ' + k);
      igual(M.avisos.como('pub', false, { ref: hgRef('r1') }).texto, 'falta programar · a su hora', 'control: un reel con hora');
      M._test.setSlot('r1', { date: '2026-11-03' });
      igual(M.avisos.como('pub', false, { ref: hgRef('r1') }).texto, 'falta programar', 'un reel sin hora, con «a su hora»');
      ok(!(await M.avisos.lista()).avisos.some(a => a.tipo === 'reel'), 'y la lista no lleva su «Reel para publicar»');
    } finally { relojVuelve(); await M._test.avBorrarTodo(); }
  });
  prueba('HG13', 'Tras la segunda ronda: un formato elegido a mano (1:1) al programarla que después se pierde cuenta como cambio, aunque el de ahora sea el de por defecto; de vuelta, no (D-645)', async () => {
    await tablero([pub(1), pub(2)]); await M._test.avBorrarTodo();
    try {
      for (const k of ['pfalta', 'ppub']) ok((await M.avisos.ajuste(k, true)).ok, 'no se encendió ' + k);
      const [fid] = await poner('r2', [await foto('hg13-v.jpg', 1000, 1600, '#3c4a7a')]);
      M.loadCaptions([{ slotId: 'r2', options: [{ tone: 'Cercano', text: 'uno' }, { tone: 'Profesional', text: 'dos' }, { tone: 'Poético', text: 'tres' }] }]);
      M._test.setSlot('r2', { caption: { ...slot('r2').caption, pick: 0 }, fmt: 'q11' }); await M.flush();
      await hasta(() => M.files[fid], 3000, 'su foto, leída');
      ok(!M.setEstado('r2', 'programado')[0].error, 'no se programó'); await M.flush();
      ok(/q11/.test(M._in.S.slots.find(x => x.id === 'r2').estado.firma.foto), 'programada con su 1:1: ' + M._in.S.slots.find(x => x.id === 'r2').estado.firma.foto);
      ok(M.avisos.programada(hgRef('r2')), 'control: recién programada, no cuenta');
      M._in.S.slots.find(x => x.id === 'r2').fmt = null;   // su 1:1, perdido: el formato vuelve al de por defecto (4:5, la foto es vertical)
      ok(!M.avisos.programada(hgRef('r2')), 'sin su 1:1 elegido a mano, sigue contando como programada');
      M._in.S.slots.find(x => x.id === 'r2').fmt = 'q11'; ok(M.avisos.programada(hgRef('r2')), 'con su 1:1 de vuelta, no cuenta');
    } finally { await M._test.avBorrarTodo(); }
  });
  prueba('HG14', 'Tras la segunda ronda: la copia de una collab programada en el tablero de un cliente en pausa deja a la otra sin «Falta programar» (D-645)', async () => {
    await tablero([pub(1), pub(2)]); await M._test.avBorrarTodo();
    relojEn('2026-10-30T09:00:00+01:00');   // r2 sale el 4 nov: sus «Falta programar», por delante
    try {
      ok((await M.avisos.ajuste('pfalta', true)).ok, 'no se encendió');
      await hfCli2(); const key = M.status().key, s2 = slot('r2');
      ok((await M.avisos.lista()).avisos.some(a => a.k.startsWith('falta|r2')), 'control: sin programar en ninguno, su «Falta programar»');
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [{ id: 'r2', name: s2.name, type: s2.type, date: s2.date }], force: true });
      ok(!M.setEstado('r2', 'programado')[0].error, 'no se programó en el otro'); await M.flush();
      ok(!(await M.avisos.lista()).avisos.some(a => a.k.startsWith('falta|r2')), 'control: programada en el otro (activo), sin «Falta programar»');
      const e = await M.estadoCliente(CLIENTE2, 'pausa'); ok(e && e.ok, 'no pasó a «En pausa»: ' + JSON.stringify(e));
      await M.open(key);
      ok(!(await M.avisos.lista()).avisos.some(a => a.k.startsWith('falta|r2')), 'programada en el tablero de un cliente en pausa: la otra copia, con «Falta programar»');
    } finally { relojVuelve(); await hfQuitar2(); await M._test.avBorrarTodo(); }
  });
  // ---- /mesa-80 · lote 7b ----

  // ---- mesa-90 · lote 1 ----
  // :active no se enciende desde la página: las reglas `:active` de #movil se copian con `.jf-act` en su lugar (las mismas reglas, con su
  // peso) y la fila «tocada» lleva esa clase. Devuelve con qué quitarlas
  function jfToque(pseudo = ':active', clase = '.jf-act') {   // cada copia, justo detrás de su original: con el mismo peso, gana lo mismo que la de verdad (al final, ganaba los empates)
    const puestas = [], re = new RegExp(pseudo, 'g'), quitar = () => { for (const [sh, r] of puestas) { const i = [...sh.cssRules].indexOf(r); if (i >= 0) sh.deleteRule(i); } };
    try {
      for (const sh of W.document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; }
        for (let i = rs.length - 1; i >= 0; i--) { const r = rs[i]; if (r.selectorText && /#movil/.test(r.selectorText) && r.selectorText.includes(pseudo)) { sh.insertRule(r.cssText.replace(re, clase), i + 1); puestas.push([sh, sh.cssRules[i + 1]]); } } }
    } catch (e) { quitar(); throw e; }
    return quitar;
  }
  // JF1 era de la tira de clientes de Tareas (D-649), que ya no está: lo que filtra y la barra de crear, en SF1 y SF4 (D-830)
  prueba('JF2', 'Las ruedas de la hora, cada una en su mitad (D-650): lo que se desliza ocupa su mitad hasta el borde de la caja (era solo lo que miden los números): a 20 px del borde izquierdo el dedo cae en las horas y del derecho en los minutos; los números, los dos puntos y la banda no se mueven; un toque en el lado vacío no cambia la hora; el aro del foco sigue rodeando la columna de los números', async () => {
    const key = await tableroMovil();
    M._test.setSlot('r1', { date: '2026-11-03T19:35:00.000+01:00' }); await M.flush();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('[data-rueda="m"]', 'las ruedas'); await espera(250);
        const R = W.document.querySelector('#movil .hoja .ruedas'), a = R.getBoundingClientRect(), dos = R.querySelector('.dos').getBoundingClientRect();
        const de = (x, y) => { const e = W.document.elementFromPoint(x, y), r = e && e.closest('.rueda-in'); return r ? r.closest('.rueda').dataset.rueda : (e ? e.className || e.tagName : '-'); };
        for (const y of [a.top + 20, a.top + a.height / 2, a.bottom - 20]) igual([de(a.left + 20, y), de(a.right - 20, y)], ['h', 'm'], 'a 20 px de los bordes, a ' + Math.round(y - a.top) + ' px');
        // los números, donde estaban: la columna de 84 px de cada rueda, a 4 px de los dos puntos
        const sel = n => R.querySelector(`[data-rueda="${n}"] .rueda-in span.sel`).getBoundingClientRect(), mid = r => r.left + r.width / 2;
        ok(Math.abs(mid(sel('h')) - (dos.left - 4 - 42)) < 0.6 && Math.abs(mid(sel('m')) - (dos.right + 4 + 42)) < 0.6, 'los números se movieron: ' + json({ h: mid(sel('h')), m: mid(sel('m')), dos: [dos.left, dos.right] }));
        // un toque en el lado vacío no cambia nada; en un número, va a él
        const h = R.querySelector('[data-rueda="h"]'), v0 = h.getAttribute('aria-valuetext');
        const tocar = (x, y) => { const e = W.document.elementFromPoint(x, y); e.dispatchEvent(new W.MouseEvent('click', { bubbles: true, clientX: x, clientY: y })); };
        tocar(a.left + 12, a.top + a.height / 2 + 32); await espera(700);
        igual(h.getAttribute('aria-valuetext'), v0, 'un toque en el lado vacío cambió la hora');
        const otro = h.querySelector(`.rueda-in span[data-v="${String(+v0 + 1).padStart(2, '0')}"]`).getBoundingClientRect();
        tocar(otro.left + otro.width / 2, otro.top + otro.height / 2);
        await hasta(() => h.getAttribute('aria-valuetext') === String(+v0 + 1).padStart(2, '0'), 3000, 'tocar un número no va a él');
        // el aro del foco: alrededor de la columna (88 px) y no de la mitad
        { const quitarFv = jfToque(':focus-visible', '.jf-fv'); h.classList.add('jf-fv');
          try { const aro = W.getComputedStyle(h, '::after');
            igual([W.getComputedStyle(h).boxShadow, aro.content !== 'none', aro.width, aro.right, aro.top, aro.bottom], ['none', true, '88px', '2px', '0px', '0px'], 'el aro rodea la mitad entera, no los números, o se corta arriba y abajo');
          } finally { h.classList.remove('jf-fv'); quitarFv(); } }
        h.blur();
      } finally { await C.fin(); }
    });
  });

  prueba('JF3', 'La fila tocada del iPhone (D-651): una marcada oscurece su tinte (una décima de su color) y no lleva contorno; una sin color se rellena; en las dos se esconden su raya de arriba y la de la fila de debajo, en la primera, la del medio, la última y la única; la hora, el estado y la línea de debajo del nombre no bajan de 4,5:1; abierta con sus botones (dz-on) o una que no hace nada (inf), no cambia; la franja sigue', async () => {
    const key = await tableroMovil(), h = M._in.hoy(), d = n => new W.Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1, +h.slice(8, 10) + n)).toISOString().slice(0, 10);
    const raiz0 = W.document.documentElement, tema0 = raiz0.dataset.theme; raiz0.dataset.theme = 'light';   // en claro, sea cual sea el tema del Mac; el oscuro, aparte
    try {
      for (const n of [1, 2, 3]) await M.personal.tarea({ txt: 'JF3 de hoy ' + n, fecha: d(0), cliente: CLIENTE });
      await M.personal.tarea({ txt: 'JF3 pasada', fecha: d(-2), cliente: CLIENTE });
      // un reel de hoy, aprobado: su hora y «publicar a mano» (los textos que se oscurecen al tocar); una publicada entre dos del mes
      await poner('r4', [await foto('jf3-r.jpg', 1080, 1920, '#5d7d4f')]); M.loadCaptions([{ slotId: 'r4', options: [{ tone: 'Cercano', text: 'jf3 uno' }, { tone: 'Profesional', text: 'jf3 dos' }, { tone: 'Poético', text: 'jf3 tres' }] }]);
      M._test.setSlot('r4', { date: d(0) + 'T11:00:00.000+02:00', caption: { ...slot('r4').caption, pick: 0 } });
      { const e = M.setEstado('r4', 'aprobado'); ok(!(e[0] || {}).error, 'no se aprobó el reel de hoy: ' + json(e)); }
      const orden = M.board().slots.filter(s => s.date && s.id !== 'r4').sort((a, b) => a.date < b.date ? -1 : 1), enMedio = orden[1];
      M._test.setSlot(enMedio.id, { date: orden[0].date.slice(0, 11) + '23:30:00.000' + orden[0].date.slice(23) });   // el mismo día que la primera, detrás
      ok(!(M.setEstado(enMedio.id, 'publicado')[0] || {}).error, 'no se publicó la del medio'); await M.flush();
      await enMovilPagina(async () => {
        await M.movil.releer();
        const sw = () => W.document.querySelector('#movil [data-a="avt"]');
        await hasta(() => sw() && W.document.querySelector('#movil .cifras'), 6000, 'Hoy'); sw().click();
        await hasta(() => W.document.getElementById('movil').innerText.includes('JF3 de hoy 3'), 4000, 'las tareas en Hoy');
        const quitar = jfToque();
        try {
          const cs = (e, p) => W.getComputedStyle(e, p), tok = n => cs(W.document.getElementById('movil')).getPropertyValue(n).trim();
          const caja = f => f.parentElement.matches('.mv-dzw') ? f.parentElement : f, raya = e => e && cs(e, '::before').content !== 'none' ? cs(e, '::before').backgroundColor : null, nada = 'rgba(0, 0, 0, 0)';
          const mezcla = (a, b) => rgbDe(a).map((x, i) => Math.round(x * 0.9 + rgbDe(b)[i] * 0.1));
          const toca = (f, que, { marca } = {}) => {
            const k = caja(f), arriba = k.previousElementSibling ? raya(k) : null, abajo = raya(k.nextElementSibling), bg0 = cs(f).backgroundColor;
            f.classList.add('jf-act');
            try {
              const bg = cs(f).backgroundColor;
              ok(!/0px 0px 0px 1px/.test(cs(f).boxShadow), que + ': lleva contorno: ' + cs(f).boxShadow);
              if (arriba && arriba !== nada) igual(raya(k), nada, que + ': su raya de arriba sigue');
              if (abajo && abajo !== nada) igual(raya(k.nextElementSibling), nada, que + ': la raya de abajo sigue');
              if (marca) {
                const esp = mezcla(tok(marca === 'pasado' ? '--red-soft' : '--chg-soft'), tok(marca === 'pasado' ? '--red' : '--chg'));
                ok(rgbDe(bg).every((x, i) => Math.abs(x - esp[i]) <= 2), que + ': el tinte tocado: ' + bg + ' (esperado ' + esp + ', en reposo ' + bg0 + ')');
                for (const e of f.querySelectorAll('.hr, .t2, .t2 .acc, .t2 .roja')) if (e.textContent.trim()) ok(contraste(cs(e).color, bg) >= 4.5, que + ': «' + e.textContent.trim().slice(0, 20) + '» a ' + contraste(cs(e).color, bg).toFixed(2));
              } else igual(rgbDe(bg).join(), rgbDe(tok('--bg-2')).join(), que + ': sin color no se rellena con --bg-2');
              if (k !== f && cs(k, '::after').content !== 'none') igual(cs(k, '::after').width, '3px', que + ': la franja se fue');
            } finally { f.classList.remove('jf-act'); }
          };
          const fila = txt => [...W.document.querySelectorAll('#movil .fila')].find(f => f.textContent.includes(txt));
          const hoyL = [1, 2, 3].map(n => fila('JF3 de hoy ' + n)); ok(hoyL.every(Boolean) && hoyL.every(f => f.classList.contains('mk-hoy')), 'las de hoy, sin su marca');
          const lista = caja(hoyL[0]).parentElement; ok([...lista.children].filter(x => x.matches('.fila, .mv-dzw')).length >= 3, 'la lista de hoy con menos de tres');
          toca(hoyL[0], 'hoy, la primera', { marca: 'hoy' }); toca(hoyL[1], 'hoy, la del medio', { marca: 'hoy' }); toca(hoyL[2], 'hoy, la última', { marca: 'hoy' });
          const pas = fila('JF3 pasada'); ok(pas && pas.classList.contains('mk-pasado'), 'la pasada, sin su marca'); toca(pas, 'pasada', { marca: 'pasado' });
          const reel = [...W.document.querySelectorAll('#movil .fila.mk-hoy')].find(f => f.querySelector('.hr') && f.querySelector('.t2 .acc'));
          ok(reel, 'sin el reel de hoy con su hora y «publicar a mano»'); if (reel) toca(reel, 'hoy, el reel a mano', { marca: 'hoy' });
          // en oscuro: el tinte y los textos (la hora, «publicar a mano», el rojo de lo pasado)
          const raizH = W.document.documentElement, t0 = raizH.dataset.theme;
          raizH.dataset.theme = 'dark';
          try {
            ok(tok('--chg-soft') !== '' && W.getComputedStyle(W.document.getElementById('movil')).colorScheme === 'dark', 'el iPhone no pasa a oscuro: ' + W.getComputedStyle(W.document.getElementById('movil')).colorScheme);
            toca(hoyL[1], 'oscuro, hoy, la del medio', { marca: 'hoy' }); toca(pas, 'oscuro, pasada', { marca: 'pasado' }); if (reel) toca(reel, 'oscuro, el reel a mano', { marca: 'hoy' });
          } finally { if (t0) raizH.dataset.theme = t0; else delete raizH.dataset.theme; }
          // abierta con sus botones: ni toque ni rayas escondidas
          const k1 = caja(hoyL[1]);
          if (k1 !== hoyL[1]) {
            const rArr = raya(k1), rAb = raya(k1.nextElementSibling), bg0 = cs(hoyL[1]).backgroundColor;
            k1.classList.add('dz-on'); hoyL[1].classList.add('jf-act');
            try { igual([cs(hoyL[1]).backgroundColor, raya(k1), raya(k1.nextElementSibling)], [bg0, rArr, rAb], 'abierta (dz-on), enseña el toque o esconde rayas'); }
            finally { hoyL[1].classList.remove('jf-act'); k1.classList.remove('dz-on'); }
          }
          // una que no hace nada
          const inf = W.document.createElement('div'); inf.className = 'fila inf mk-hoy'; inf.textContent = 'JF3 informativa';   // marcada: tampoco
          caja(hoyL[2]).after(inf); const bgI = cs(inf).backgroundColor, rI = raya(inf); inf.classList.add('jf-act');
          igual([cs(inf).backgroundColor, raya(inf)], [bgI, rI], 'una fila que no hace nada cambia al tocarla'); inf.remove();
        } finally { quitar(); }
        // sin color: la lista del mes (primera, del medio y última)
        await irMovil(`#mes/${key}/lista`, '#movil .lista .fila');
        const q2 = jfToque(), raizM = W.document.documentElement, tM = raizM.dataset.theme; raizM.dataset.theme = 'light';   // el Mac puede estar en oscuro
        try {
          const fs = [...W.document.querySelectorAll('#movil main .lista .fila')].filter(f => !/mk-/.test(f.className) && !f.classList.contains('inf'));
          ok(fs.length >= 3, 'la lista del mes con menos de tres sin color');
          const cs = (e, p) => W.getComputedStyle(e, p), caja = f => f.parentElement.matches('.mv-dzw') ? f.parentElement : f, raya = e => e && cs(e, '::before').content !== 'none' ? cs(e, '::before').backgroundColor : null;
          for (const [f, que] of [[fs[0], 'la primera'], [fs[1], 'la del medio'], [fs[fs.length - 1], 'la última']]) {
            const k = caja(f), arr = k.previousElementSibling ? raya(k) : null, ab = raya(k.nextElementSibling);
            f.classList.add('jf-act');
            try {
              igual(rgbDe(cs(f).backgroundColor).join(), rgbDe(cs(W.document.getElementById('movil')).getPropertyValue('--bg-2').trim()).join(), 'sin color, ' + que + ': no se rellena');
              if (arr) igual(raya(k), 'rgba(0, 0, 0, 0)', 'sin color, ' + que + ': su raya de arriba sigue');
              if (ab) igual(raya(k.nextElementSibling), 'rgba(0, 0, 0, 0)', 'sin color, ' + que + ': la raya de abajo sigue');
            } finally { f.classList.remove('jf-act'); }
          }
          // en oscuro, la sin color se aclara hacia la tinta (con --bg-2 apenas se veía: 1,08:1)
          { const raizH = W.document.documentElement, mv = W.document.getElementById('movil'), f = fs[1]; raizH.dataset.theme = 'dark';
            try { const tk = n => cs(mv).getPropertyValue(n).trim(), lista = cs(f.closest('.lista')).backgroundColor; f.classList.add('jf-act');
              try { const bg = cs(f).backgroundColor, esp = rgbDe(tk('--panel-2')).map((x, i) => Math.round(x * 0.9 + rgbDe(tk('--ink'))[i] * 0.1));
                ok(rgbDe(bg).every((x, i) => Math.abs(x - esp[i]) <= 2), 'oscuro, sin color: el toque: ' + bg + ' (esperado ' + esp + ')');
                ok(contraste(bg, lista) >= 1.15, 'oscuro, sin color: el toque casi no se ve: ' + contraste(bg, lista).toFixed(2)); } finally { f.classList.remove('jf-act'); }
            } finally { raizH.dataset.theme = 'light'; } }
          // una sin envoltorio (la publicada no se desliza) justo detrás de una que sí: su raya también se esconde (pesa como la de .mv-dzw.mv-dzf+.fila)
          const sola = [...W.document.querySelectorAll('#movil main .lista > .fila')].find(f => !f.classList.contains('inf') && f.previousElementSibling && f.previousElementSibling.matches('.mv-dzw.mv-dzf'));
          ok(sola, 'sin una fila sin envoltorio detrás de una que se desliza: ' + [...W.document.querySelectorAll('#movil main .lista')].map(l => [...l.children].map(c => c.className + (c.firstElementChild ? '>' + c.firstElementChild.className : '')).join(' / ')).join(' || '));
          if (sola) { ok(raya(sola) && raya(sola) !== 'rgba(0, 0, 0, 0)', 'en reposo, sin su raya'); sola.classList.add('jf-act');
            try { igual(raya(sola), 'rgba(0, 0, 0, 0)', 'una fila sin envoltorio detrás de una que se desliza: su raya sigue al tocarla'); } finally { sola.classList.remove('jf-act'); } }
        } finally { q2(); if (tM) raizM.dataset.theme = tM; else delete raizM.dataset.theme; }
      });
    } finally { if (tema0) raiz0.dataset.theme = tema0; else delete raiz0.dataset.theme; await sinTareas(); }
  });

  prueba('JF4', 'El play de un reel (D-652): un círculo de 44 × 44 en el Mac, en «Vista cliente» y en el iPhone (eran 56 y 64), con su triángulo de 32 px sin margen, centrado en el círculo, y el dibujo de Kevin', async () => {
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('portada-jf4.jpg', 1080, 1920)]);
    await conServidorFalso({}, async () => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner'); await M.flush();
      const mide = (b, que) => {
        ok(b, que + ': sin el ▶'); const r = b.getBoundingClientRect(), sv = b.querySelector('svg'), s = sv.getBoundingClientRect(), p = sv.querySelector('path'), cs = W.getComputedStyle(sv);
        igual([Math.round(r.width), Math.round(r.height), Math.round(s.width), Math.round(s.height), cs.marginLeft], [44, 44, 32, 32, '0px'], que + ': las medidas');
        ok(Math.abs(s.left + s.width / 2 - (r.left + r.width / 2)) < 0.5 && Math.abs(s.top + s.height / 2 - (r.top + r.height / 2)) < 0.5, que + ': el triángulo no va centrado');
        igual([p.getAttribute('d'), p.getAttribute('stroke-width'), p.getAttribute('stroke-linejoin'), W.getComputedStyle(p).vectorEffect], ['M8.5 5.8 19.3 12 8.5 18.2Z', '2', 'round', 'none'], que + ': el dibujo');
      };
      M._in.openDetail('r1', 0);
      mide(await hasta(() => q('.detail .stage .vd-play[data-vd="ver"]'), 3000, 'el ▶ del Mac'), 'el Mac');
      M._in.closeDetail();
      q('.clientToggle').click(); await espera(60); M._in.openDetail('r1', 0);
      try { mide(await hasta(() => q('.detail .vd-play[data-vd="ver"]'), 3000, 'el ▶ de «Vista cliente»'), '«Vista cliente»'); }
      finally { M._in.closeDetail(); if (q('.clientToggle').checked) q('.clientToggle').click(); await espera(60); }
      const key = M.status().key;
      await enMovilPagina(async () => {
        await irMovil(`#pub/${key}/r1`, '#movil .vd-play');
        mide(W.document.querySelector('#movil .vd-play'), 'el iPhone');
      });
    });
  });
  // ---- /mesa-90 · lote 1 ----

  // ---- mesa-90 · lote 2 ----
  // la web del cliente con su código y un servidor falso, como portalFalso, pero cada foto con el tamaño que dice su imagen
  // (portalFalso las da todas de 8 × 10) y el vídeo de un reel; `pub` cambia la publicación de fxPortal y `mas` añade otras
  const jgImg = (n, an, al) => ({ ruta: `c1/jg${n}.jpg`, mini: `c1/jg${n}-m.jpg`, an, al });
  async function jgPortal({ w, h, pub = {}, mas = [] }, fn) {
    const html = await (await fetch('../portal/index.html', { cache: 'no-store' })).text();
    const cuerpo = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
    const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;z-index:9999;background:#fff`;
    const x = Date.now(), previas = Object.keys(localStorage).filter(k => k.startsWith('portal-'));
    f.srcdoc = `<!doctype html><html lang="es"><meta charset="utf-8"><link rel="stylesheet" href="../portal/portal.css?fx=${x}"><link rel="stylesheet" href="../portal/feed-mov.css?fx=${x}"><body>${cuerpo}</body></html>`;
    await new Promise(r => { f.onload = r; document.body.append(f); });
    const V = f.contentWindow, d = V.document, T = fxPortal(); T.publicaciones = [{ ...T.publicaciones[0], ...pub }]; T.publicaciones.push(...mas.map(x => ({ ...T.publicaciones[0], video: undefined, ...x })));
    const tam = new Map(T.publicaciones[0].imagenes.map(im => [im.ruta, [im.an, im.al]]));
    const foto = r => { const [an, al] = tam.get(r) || [8, 10]; return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${an}" height="${al}"><rect width="${an}" height="${al}" fill="#6B8F71"/></svg>`); };
    V.PORTAL_CONFIG = { url: 'https://portal.invalid', publica: 'publica-de-prueba' };
    V.Supa = { crear: () => ({ usuario: () => ({ id: 'u-fx', email: 'ana@prueba.test' }), leer: async ruta => (T[ruta.split('?')[0]] || []).map(r => ({ ...r })), firmar: async (b, rs) => Object.fromEntries(rs.map(r => [r, b === 'videos' ? 'data:video/mp4;base64,AAAA' : foto(r)])), insertar: async () => {}, alCambiar: () => {}, pedirCodigo: async () => {}, verificarCodigo: async () => {}, salir: async () => {} }) };
    try {
      for (const src of ['../portal/feed-mov.js', '../portal/portal.js']) await new Promise((res, rej) => { const sc = d.createElement('script'); sc.src = `${src}?fx=${x}`; sc.async = false; sc.onload = res; sc.onerror = () => rej(new Error('no carga ' + src)); d.body.append(sc); });
      await hasta(() => d.querySelector('.pv .cols'), 8000, 'el portal pintado');
      await espera(200);
      return await fn(V, d);
    } finally { f.remove(); Object.keys(localStorage).filter(k => k.startsWith('portal-') && !previas.includes(k)).forEach(k => localStorage.removeItem(k)); }
  }
  // abre la publicación; da el tamaño de la caja de su foto antes de que llegue la imagen
  async function jgAbrir(V, d) {
    (d.querySelector('.feed .cel[data-pid="p1"]') || d.querySelector('.feed button')).click();
    const c0 = await hasta(() => d.querySelector('.hoja .car-l>div'), 4000, 'la ficha'), r0 = c0.getBoundingClientRect();
    await hasta(() => [...d.querySelectorAll('.hoja .car-l img')].every(i => i.complete && i.naturalWidth > 0), 4000, 'las imágenes'); await espera(150);
    return [r0.width, r0.height];
  }
  // lo que se ve de la foto: con «contain», la imagen dentro de su caja; con «cover», la caja entera
  const jgPintada = (V, img) => { const r = img.getBoundingClientRect(), ar = img.naturalWidth / img.naturalHeight; if (V.getComputedStyle(img).objectFit !== 'contain') return [r.width, r.height]; const w = Math.min(r.width, r.height * ar); return [w, w / ar]; };
  const jgColor = (d, v) => { const e = d.createElement('i'); e.style.color = `var(${v})`; d.body.append(e); const c = d.defaultView.getComputedStyle(e).color; e.remove(); return c; };

  prueba('JG1', 'La web del cliente en el móvil de pie (D-654): la foto a todo el ancho y a su proporción, sin el tope del 60 % (una 4:5, la portada de un reel y una horizontal), en un iPhone pequeño y en uno grande, también con el alto que deja Safari; su caja no cambia al llegar la imagen', async () => {
    const CASOS = [['una 4:5', { tipo: 'foto', imagenes: [jgImg(1, 1080, 1350)] }], ['un reel', { tipo: 'reel', imagenes: [jgImg(1, 1080, 1920)] }], ['una horizontal', { tipo: 'foto', imagenes: [jgImg(1, 1080, 566)] }]];
    for (const [w, h] of [[375, 550], [390, 664], [390, 844], [440, 956]]) for (const [n, pub] of CASOS) await jgPortal({ w, h, pub }, async (V, d) => {
      const [w0, h0] = await jgAbrir(V, d), W = d.querySelector('.hoja').clientWidth, im = pub.imagenes[0], r = Math.min(1.91, Math.max(0.5625, im.an / im.al)), donde = `${n} a ${w} × ${h}`;
      const caja = d.querySelector('.hoja .car-l>div').getBoundingClientRect(), [pw, ph] = jgPintada(V, d.querySelector('.hoja .car-l img'));
      ok(Math.abs(caja.width - W) < 0.6 && Math.abs(caja.height - W / r) < 1.1, `${donde}: la caja mide ${Math.round(caja.width)} × ${Math.round(caja.height)}, no ${W} × ${Math.round(W / r)}`);
      ok(Math.abs(pw - W) < 0.6 && Math.abs(ph - W / r) < 1.1, `${donde}: la foto pintada mide ${Math.round(pw)} × ${Math.round(ph)}: deja bandas`);
      ok(Math.abs(w0 - caja.width) < 0.6 && Math.abs(h0 - caja.height) < 0.6, `${donde}: la caja cambió al llegar la imagen (${Math.round(h0)} → ${Math.round(caja.height)})`);
    });
  });

  prueba('JG2', 'Un carrusel en el móvil de pie (D-654, decisión de Kevin): todas las fotos con el formato de la primera, recortadas al centro como en Instagram (una horizontal detrás de una 4:5, y una un píxel más baja), sin bandas y sin deformarse; tumbado, cada foto sigue entera', async () => {
    for (const [w, h] of [[390, 664], [440, 956]]) for (const [n, segunda] of [['una horizontal', jgImg(2, 1080, 566)], ['una un píxel más baja', jgImg(2, 1080, 1349)]]) await jgPortal({ w, h, pub: { imagenes: [jgImg(1, 1080, 1350), segunda] } }, async (V, d) => {
      await jgAbrir(V, d); const W = d.querySelector('.hoja').clientWidth, donde = `${n} a ${w} × ${h}`;
      const cajas = [...d.querySelectorAll('.hoja .car-l>div')].map(c => c.getBoundingClientRect()); igual(cajas.length, 2, 'las dos cajas');
      for (const c of cajas) ok(Math.abs(c.width - W) < 0.6 && Math.abs(c.height - W / 0.8) < 1.1, `${donde}: una caja mide ${Math.round(c.width)} × ${Math.round(c.height)}, no ${W} × ${Math.round(W / 0.8)}`);
      for (const img of d.querySelectorAll('.hoja .car-l img')) {
        const fit = V.getComputedStyle(img).objectFit, [pw, ph] = jgPintada(V, img);
        ok(fit === 'cover', `${donde}: «${fit}» deforma o deja bandas`); ok(Math.abs(pw - W) < 0.6 && Math.abs(ph - W / 0.8) < 1.1, `${donde}: la imagen pintada mide ${Math.round(pw)} × ${Math.round(ph)}`);
      }
    });
    await jgPortal({ w: 844, h: 390, pub: { imagenes: [jgImg(1, 1080, 1350), jgImg(2, 1080, 566)] } }, async (V, d) => {
      await jgAbrir(V, d); igual(V.getComputedStyle(d.querySelectorAll('.hoja .car-l img')[1]).objectFit, 'contain', 'tumbado, la segunda se recorta');
    });
  });

  prueba('JG3', 'Lo que no cambia (vigila, pasa antes y después de D-654 a D-657): tumbado sigue el tope del 60 %; en el ordenador, la ventana de dos columnas con los puntos blancos sobre la foto, las flechas de 30 px y el contador; de pie, la barra de aprobar sigue pegada abajo', async () => {
    await jgPortal({ w: 844, h: 390, pub: { tipo: 'foto', imagenes: [jgImg(1, 1080, 1350)] } }, async (V, d) => {
      await jgAbrir(V, d); const c = d.querySelector('.hoja .car-l>div').getBoundingClientRect();
      ok(Math.abs(c.height - 0.6 * V.innerHeight) < 1.1, `tumbado, la caja mide ${Math.round(c.height)} de alto, no el 60 % (${Math.round(0.6 * V.innerHeight)})`);
    });
    for (const [w, h] of [[1200, 900], [1440, 900]]) await jgPortal({ w, h, pub: {} }, async (V, d) => {
      await jgAbrir(V, d); const cs = e => V.getComputedStyle(e), hoja = d.querySelector('.hoja'), dots = d.querySelector('.hoja .ig-dots'), on = dots.querySelector('i.on'), sig = d.querySelector('.hoja .car-b.sig'), n = d.querySelector('.hoja .ig-n');
      igual([cs(hoja).display, cs(dots).position, cs(on).backgroundColor, Math.round(on.getBoundingClientRect().width)], ['grid', 'absolute', 'rgb(255, 255, 255)', 6], `a ${w}: la ventana o sus puntos`);
      const r = sig.getBoundingClientRect(); ok(Math.round(r.width) === 30 && cs(sig).display !== 'none' && cs(sig).clipPath === 'none', `a ${w}: la flecha mide ${Math.round(r.width)} o no se ve`);
      ok(n.getBoundingClientRect().width > 0, `a ${w}: sin contador`);
    });
    await jgPortal({ w: 390, h: 844, pub: {} }, async (V, d) => {
      await jgAbrir(V, d); const acc = d.querySelector('.hoja .acc'); igual(V.getComputedStyle(acc).position, 'sticky', 'la barra de aprobar no va pegada');
      ok(Math.abs(acc.getBoundingClientRect().bottom - V.innerHeight) < 1, 'la barra de aprobar no está abajo');
    });
  });

  prueba('JG4', 'Un reel por aprobar con su vídeo en el móvil de pie (D-654): la portada llena el ancho; con el vídeo abierto, su caja se ciñe a lo que se ve encima de la barra de aprobar y sus controles quedan a la vista; al volver, la portada llena otra vez', async () => {
    const otra = { pid: 'p2', orden: 2, tipo: 'foto', nombre: 'Foto 2.2', imagenes: [jgImg(9, 1080, 1350)], fecha: new Date(Date.now() + 9 * 864e5).toISOString() };   // con otra por aprobar, la barra crece al aprobar
    for (const [w, h] of [[375, 550], [440, 830]]) await jgPortal({ w, h, pub: { tipo: 'reel', nombre: 'Reel 3.1', imagenes: [jgImg(1, 1080, 1920)], video: { ruta: 'c1/p1/jg.mp4', duracion: 18 } }, mas: [otra] }, async (V, d) => {
      await jgAbrir(V, d); const W = d.querySelector('.hoja').clientWidth, alto0 = d.querySelector('.hoja .car-l>div').getBoundingClientRect().height;
      ok(Math.abs(alto0 - W / 0.5625) < 1.1, `${w} × ${h}: la portada mide ${Math.round(alto0)} de alto, no ${Math.round(W / 0.5625)}`);
      d.querySelector('.hoja .vd-play').click(); const v = await hasta(() => d.querySelector('.hoja .vd-ver video'), 3000, 'el vídeo'); await espera(150);
      const caja = d.querySelector('.hoja .vd-ver').getBoundingClientRect(), acc = d.querySelector('.hoja .acc').getBoundingClientRect(), hoja = d.querySelector('.hoja').getBoundingClientRect(), vr = v.getBoundingClientRect();
      ok(caja.top >= hoja.top - 0.5 && caja.bottom <= acc.top + 0.5, `${w} × ${h}: el vídeo va de ${Math.round(caja.top)} a ${Math.round(caja.bottom)} y la barra empieza en ${Math.round(acc.top)}`);
      ok(caja.height > 200 && Math.abs(vr.bottom - caja.bottom) < 0.6 && Math.abs(vr.width - W) < 0.6, `${w} × ${h}: el vídeo no ocupa su caja`);
      // aprobar con el vídeo abierto: la barra crece («Aprobada · Deshacer · Siguiente por aprobar») y el vídeo se vuelve a ceñir (revisión)
      [...d.querySelectorAll('.hoja .acc .btn')].find(x => /Aprobar/.test(x.textContent)).click(); await hasta(() => d.querySelector('.hoja .acc .hecho'), 3000, '«Aprobada»'); await espera(150);
      const c2 = d.querySelector('.hoja .vd-ver').getBoundingClientRect(), a2 = d.querySelector('.hoja .acc').getBoundingClientRect();
      ok(d.querySelector('.hoja .vd-ver video') === v && c2.bottom <= a2.top + 0.5 && c2.height > 120, `${w} × ${h}: aprobada con el vídeo abierto, el vídeo acaba en ${Math.round(c2.bottom)} y la barra empieza en ${Math.round(a2.top)}`);
      ok(a2.height > acc.height + 10, `${w} × ${h}: la barra no creció al aprobar (${Math.round(acc.height)} → ${Math.round(a2.height)}): la prueba no mira el arreglo`);
      // con la hoja bajada, «Deshacer»: el vídeo crece solo lo que encoge la barra, sin saltar lo de debajo (segunda revisión)
      const H = d.querySelector('.hoja'); H.scrollTop += 100; await espera(100);
      [...d.querySelectorAll('.hoja .acc .btn')].find(x => /Deshacer/.test(x.textContent)).click(); await hasta(() => !d.querySelector('.hoja .acc .hecho'), 3000, 'deshacer'); await espera(150);
      const c3 = d.querySelector('.hoja .vd-ver').getBoundingClientRect(), a3 = d.querySelector('.hoja .acc').getBoundingClientRect();
      ok(Math.abs((c3.height - c2.height) - (a2.height - a3.height)) < 1.5, `${w} × ${h}: con la hoja bajada, al deshacer el vídeo pasa de ${Math.round(c2.height)} a ${Math.round(c3.height)} y la barra de ${Math.round(a2.height)} a ${Math.round(a3.height)}`);
      H.scrollTop = 0; await espera(100);
      d.querySelector('.hoja .vd-cerrar').click(); await hasta(() => d.querySelector('.hoja .vd-play'), 3000, 'la portada');
      ok(Math.abs(d.querySelector('.hoja .car-l>div').getBoundingClientRect().height - alto0) < 0.6, `${w} × ${h}: al volver, la portada no llena otra vez`);
    });
    // una publicada (sin nada que decidir, la barra no se pega): el vídeo, hasta el pie de la pantalla; Esc vuelve a la portada, que llena otra vez
    await jgPortal({ w: 390, h: 664, pub: { tipo: 'reel', estado: 'publicada', nombre: 'Reel 3.2', imagenes: [jgImg(1, 1080, 1920)], video: { ruta: 'c1/p1/jg.mp4', duracion: 18 } } }, async (V, d) => {
      await jgAbrir(V, d); const alto0 = d.querySelector('.hoja .car-l>div').getBoundingClientRect().height;
      ok(d.querySelector('.hoja .acc.quieta'), 'una publicada pega su barra');
      d.querySelector('.hoja .vd-play').click(); const v = await hasta(() => d.querySelector('.hoja .vd-ver video'), 3000, 'el vídeo'); await espera(150);
      const c = d.querySelector('.hoja .vd-ver').getBoundingClientRect(); ok(c.bottom <= V.innerHeight + 0.5 && c.height > 300, `publicada: el vídeo va de ${Math.round(c.top)} a ${Math.round(c.bottom)} de ${V.innerHeight}`);
      v.dispatchEvent(new V.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await hasta(() => d.querySelector('.hoja .vd-play'), 3000, 'Esc');
      ok(Math.abs(d.querySelector('.hoja .car-l>div').getBoundingClientRect().height - alto0) < 0.6 && !d.querySelector('.hoja .car.vd-cenido'), 'tras Esc, la portada no llena otra vez');
    });
  });

  prueba('JG5', 'Los puntos del carrusel en el móvil, los de la app (D-655): de 6 px en --line-strong, separados 6 px; el de la foto que se ve, una píldora de 18 × 6 con 3 px de radio en --ink (ya no azul), que sigue a la foto al deslizar; su fila, del mismo alto', async () => {
    await jgPortal({ w: 390, h: 664, pub: {} }, async (V, d) => {
      await jgAbrir(V, d); const cs = e => V.getComputedStyle(e), dots = d.querySelector('.hoja .ig-dots'), ps = [...dots.children], r = ps.map(p => p.getBoundingClientRect());
      igual(ps.length, 3, 'tres puntos'); igual(Math.round(dots.getBoundingClientRect().height), 26, 'el alto de la fila');
      igual([Math.round(r[0].width), Math.round(r[0].height), cs(ps[0]).borderRadius, cs(ps[0]).backgroundColor], [18, 6, '3px', jgColor(d, '--ink')], 'el punto de la foto que se ve');
      igual([Math.round(r[1].width), Math.round(r[1].height), cs(ps[1]).backgroundColor], [6, 6, jgColor(d, '--line-strong')], 'un punto de otra foto');
      igual([Math.round(r[1].left - r[0].right), Math.round(r[2].left - r[1].right)], [6, 6], 'la separación');
      const l = d.querySelector('.hoja .car-l'); l.scrollLeft = l.clientWidth; await hasta(() => ps[1].classList.contains('on'), 2000, 'que siga a la foto'); await espera(400);
      igual([Math.round(ps[0].getBoundingClientRect().width), Math.round(ps[1].getBoundingClientRect().width)], [6, 18], 'la píldora no sigue a la foto');
    });
  });

  prueba('JG6', 'Sin flechas en el carrusel donde se usa el dedo (D-656): la regla que las esconde vive solo en una pantalla táctil, las deja para el lector de pantalla y el teclado (ni display:none ni aria-hidden) y se ven con el foco; allí el carrusel para en cada foto; con ratón, como antes', async () => {
    const css = await (await fetch('../portal/portal.css', { cache: 'no-store' })).text(), sh = new CSSStyleSheet(); sh.replaceSync(css);
    const todas = (rs, dentro) => [...rs].flatMap(r => r instanceof CSSMediaRule ? todas(r.cssRules, [...dentro, r.conditionText]) : [{ r, dentro }]);
    const R = todas(sh.cssRules, []), tactil = x => x.dentro.some(c => /hover:\s*none/.test(c) && /pointer:\s*coarse/.test(c));
    const esconde = R.filter(x => /\.car-b/.test(x.r.selectorText || '') && /clip-path|opacity:\s*0|display:\s*none|visibility/.test(x.r.style ? x.r.style.cssText : ''));
    const suya = esconde.filter(tactil); ok(suya.length, 'no hay regla que esconda las flechas en una pantalla táctil');
    ok(esconde.every(x => tactil(x) || /\[hidden\]/.test(x.r.selectorText)), 'una regla esconde las flechas fuera de la pantalla táctil: ' + esconde.filter(x => !tactil(x)).map(x => x.r.selectorText).join(' · '));
    for (const x of suya) { ok(/:not\(:focus-visible\)/.test(x.r.selectorText), 'con el foco del teclado, la flecha no se vería'); ok(!/display:\s*none|visibility:\s*hidden/.test(x.r.style.cssText), 'la regla las quita también al lector de pantalla'); }
    ok(R.some(x => tactil(x) && /\.car-l\s*>\s*div/.test(x.r.selectorText || '') && /scroll-snap-stop:\s*always/.test(x.r.style.cssText)), 'con el dedo, el carrusel no para en cada foto');
    await jgPortal({ w: 1200, h: 900, pub: {} }, async (V, d) => {
      await jgAbrir(V, d); const b = d.querySelector('.hoja .car-b.sig');
      ok(Math.round(b.getBoundingClientRect().width) === 30 && V.getComputedStyle(b).clipPath === 'none' && !b.closest('[aria-hidden="true"]') && b.getAttribute('aria-label') === 'Imagen siguiente', 'con ratón, la flecha cambió');
    });
  });

  prueba('JG7', 'El play de la web (D-657, opción C de Kevin, el mismo que la Mesa): círculo de 44 × 44 con su dibujo de 32 × 32, sin margen y centrado (±0,5 px), de pie y en el ordenador; el triángulo de «El play» (relleno y trazo de 2, esquinas redondeadas), en el sprite, donde no le llega el vector-effect de los iconos (lo pintado, medido aparte por CDP)', async () => {
    for (const [w, h] of [[390, 844], [1200, 900]]) await jgPortal({ w, h, pub: { tipo: 'reel', nombre: 'Reel 3.1', imagenes: [jgImg(1, 1080, 1920)], video: { ruta: 'c1/p1/jg.mp4', duracion: 18 } } }, async (V, d) => {
      await jgAbrir(V, d); const b = await hasta(() => d.querySelector('.hoja .vd-play'), 2000, 'el ▶'), s = b.querySelector('svg'), u = s.querySelector('use'), rb = b.getBoundingClientRect(), rs = s.getBoundingClientRect();
      igual([rb.width, rb.height, rs.width, rs.height, V.getComputedStyle(s).marginLeft], [44, 44, 32, 32, '0px'], `a ${w}: las medidas del ▶`);
      ok(Math.abs((rs.left + rs.width / 2) - (rb.left + rb.width / 2)) <= 0.5 && Math.abs((rs.top + rs.height / 2) - (rb.top + rb.height / 2)) <= 0.5, `a ${w}: el dibujo no va centrado en el círculo`);
      const p = d.querySelector('#i-play path');
      ok(!p.matches('svg.i *') && !p.hasAttribute('vector-effect') && V.getComputedStyle(p).vectorEffect === 'none' && u.getAttribute('href') === '#i-play', `a ${w}: al dibujo del ▶ le llegaría un vector-effect (${V.getComputedStyle(p).vectorEffect}): su trazo no crecería con él`);
      igual([p.getAttribute('d'), p.getAttribute('fill'), p.getAttribute('stroke'), p.getAttribute('stroke-width'), p.getAttribute('stroke-linejoin')], ['M8.5 5.8 19.3 12 8.5 18.2Z', 'currentColor', 'currentColor', '2', 'round'], 'el dibujo del ▶');
      igual(b.getAttribute('aria-label'), 'Ver el vídeo (0:18)', 'el nombre del ▶');
    });
  });
  // ---- /mesa-90 · lote 2 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
