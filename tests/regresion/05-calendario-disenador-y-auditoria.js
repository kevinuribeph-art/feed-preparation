'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- el calendario en hoy, Publicado solo y las vencidas (D-120) ----------
  const madrid = (dia, hora = '12:00') => Date.parse(M._in.madridISO(dia, hora));
  // el reloj de la mesa (M._test.reloj); en una mesa anterior a la 3.92, el Date.now de su página, para que la prueba falle por lo que mira
  const DATE_NOW = Date.now;
  const reloj = (dia, hora) => { const t = madrid(dia, hora); if (M._test.reloj) M._test.reloj(t); else W.Date.now = () => t; };
  const volverReloj = () => { if (M._test.reloj) M._test.reloj(RELOJ_PRUEBAS); else W.Date.now = DATE_NOW; };
  const revisarV = abrir => M._test.vencRevisar ? M._test.vencRevisar(abrir) : espera(80);
  const vencidasV = () => M._in.vencidas ? M._in.vencidas() : [];
  const abrirV = () => { if (M.calendario && M.calendario.vencidas) M.calendario.vencidas(); };
  const ventanaV = () => q('.detail:not([hidden])[data-dlg="venc"]');
  const filaV = id => q(`.detail[data-dlg="venc"] .vlist li[data-k$="|${id}"]`);
  const enFilaV = (id, cal) => { const b = filaV(id) && filaV(id).querySelector(`[data-cal="${cal}"]`); ok(b, `falta ${cal} en la fila de ${id}`); b.click(); };
  const otroTablero = () => M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [{ id: 'v-otro', name: 'Foto 1.1', type: 'Foto', date: '2026-11-10T12:00:00.000+01:00' }], past: [], force: true });
  const histDe = id => M._in.hsDe(M._in.S).find(h => h.id === id);

  prueba('V1', 'Al abrir un cliente se abre su tablero que contiene hoy (Madrid), aunque el último usado sea otro, y el calendario en el mes de hoy, con hoy marcado; sin tablero con hoy, el último usado (D-121)', async () => {
    try {
      await limpiar();
      reloj('2026-11-04', '12:00');
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1, 'Foto', 20)], past: [], force: true });
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-10', slots: [pub(1, 'Foto', 20, '2026-10')], past: [], force: true });   // el último usado
      await otroTablero();
      await M.openClient(CLIENTE);
      igual(M.status().key, `${CLIENTE}-${MES}`, 'no abrió el tablero que contiene hoy');
      await hasta(() => calMes() === 'Noviembre 2026', 3000, 'el calendario en el mes de hoy');
      ok(q('.side > .cal .cday.today[data-day="2026-11-04"]'), 'hoy no está marcado');
      await M.open(`${CLIENTE}-2026-10`); await otroTablero();
      reloj('2027-03-01', '12:00');   // ningún tablero contiene hoy: el último usado
      await M.openClient(CLIENTE);
      igual(M.status().key, `${CLIENTE}-2026-10`, 'sin tablero con hoy no abrió el último usado');
    } finally { volverReloj(); }
  });

  prueba('V2', 'El calendario abre en el mes de hoy; si hoy no cae en el tablero, en su mes más cercano; ‹ › se respeta hasta que se cambia de tablero (D-121)', async () => {
    try {
      reloj('2026-12-10', '12:00');
      const { key } = await tableroDos();
      await hasta(() => calMes() === 'Diciembre 2026', 3000, 'el calendario en el mes de hoy');
      ok(q('.side > .cal .cday.today[data-day="2026-12-10"]'), 'hoy no está marcado');
      await irMes('Noviembre 2026'); M._in.render(); await espera(30);
      igual(calMes(), 'Noviembre 2026', 'al redibujar no se respetó ‹');
      await M.open(key); await espera(30);
      igual(calMes(), 'Noviembre 2026', 'volver a abrir el mismo tablero no respetó ‹');
      await otroTablero(); await M.open(key);
      await hasta(() => calMes() === 'Diciembre 2026', 3000, 'al volver de otro tablero, el mes de hoy');
      reloj('2026-10-02', '12:00'); await otroTablero(); await M.open(key);
      await hasta(() => calMes() === 'Noviembre 2026', 3000, 'antes del tablero, su mes más cercano');
      reloj('2027-02-01', '12:00'); await otroTablero(); await M.open(key);
      await hasta(() => calMes() === 'Diciembre 2026', 3000, 'después del tablero, su mes más cercano');
    } finally { volverReloj(); }
  });

  prueba('V3', 'Una Programada pasa sola a Publicado a su hora (sin hora, al acabar su día), también un reel marcado a mano; una movida después de programarla no pasa y es vencida; un aviso lo dice, ⌘Z las devuelve en un paso y ya no vuelven a pasar solas (D-120, D-103)', async () => {
    try {
      reloj('2026-11-01', '09:00');
      await tablero([pub(1, 'Foto', 3), pub(2, 'Reel', 4), { id: 'r3', name: 'Foto 1.3', type: 'Foto', date: '2026-11-05' }, pub(4, 'Foto', 3)]);
      await porAprobar(['r1', 'r2', 'r3', 'r4'], 'v3');
      M.setEstado(['r1', 'r2', 'r3', 'r4'], 'programado');
      igual(slot('r1').estado.fecha, slot('r1').date, 'la Programada no guarda la fecha con la que se programó');
      M._test.setDate('r4', M._in.madridISO('2026-11-04', '10:00'));   // movida después de programarla: Zernio sigue con la de antes (D-103)
      await M.flush();
      reloj('2026-11-04', '19:00'); M._in.clearToasts();
      const u0 = M._test.hist().undo;
      await revisarV();
      igual(est(['r1', 'r2', 'r3', 'r4']), ['publicado', 'publicado', 'programado', 'programado'], 'lo que pasó a Publicado');
      ok(toastCon(/^2 publicaciones pasan a Publicado/), 'sin el aviso: ' + qa('.toasts .toast').map(t => t.textContent).join(' | '));
      igual(M._test.hist().undo, u0 + 1, 'no es un solo paso de ⌘Z');
      igual(vencidasV().map(v => [v.id, v.movida]), [['r4', true]], 'la movida no es la única vencida');
      ok(celda('r4').querySelector('.vdate') && !celda('r3').querySelector('.vdate') && !celda('r1').querySelector('.vdate'), 'la marca de vencida en la casilla');
      ok(q('.side > .cal .chip.venc[data-slot="r4"]') && !q('.side > .cal .chip.venc[data-slot="r1"]'), 'la marca de vencida en el calendario');
      M._test.undo();
      igual(est(['r1', 'r2']), ['programado', 'programado'], '⌘Z no las devolvió');
      await revisarV();
      igual(est(['r1', 'r2']), ['programado', 'programado'], 'devueltas con ⌘Z, volvieron a pasar solas');
      igual(vencidasV().map(v => v.id).sort(), ['r1', 'r2', 'r4'], 'devueltas con ⌘Z no son vencidas');
      M._test.redo(); igual(est(['r1', 'r2']), ['publicado', 'publicado'], '⇧⌘Z no lo rehízo');
      reloj('2026-11-05', '23:00'); await revisarV();
      igual(est(['r3']), ['programado'], 'la de sin hora pasó antes de acabar su día');
      reloj('2026-11-06', '00:30'); await revisarV();
      igual(est(['r3']), ['publicado'], 'la de sin hora no pasó al acabar su día');
      M.setEstado('r3', 'programado');   // devuelta a mano porque Zernio no la publicó: ya no pasa sola
      await revisarV();
      igual(est(['r3']), ['programado'], 'devuelta a mano, volvió a pasar sola');
      ok(vencidasV().some(v => v.id === 'r3'), 'devuelta a mano no es vencida');
    } finally { volverReloj(); }
  });

  prueba('V4', '«N vencidas» abre la lista por fecha: «Ya se publicó», «Reprogramar» y «Cancelar» con su motivo, cada uno un paso de ⌘Z; Reprogramar una Programada avisa de Zernio y mueve sus historias; sin días por delante no se reprograma (D-120, D-103, D-057, D-082)', async () => {
    try {
      reloj('2026-11-01', '09:00');
      await tablero([pub(1, 'Foto', 2), pub(2, 'Reel', 3), pub(3, 'Carrusel', 4), pub(4, 'Foto', 20)]);
      await hasta(() => M.calendario && M.hs, 4000, 'calendario.js e historias.js');
      await porAprobar(['r1', 'r2', 'r3'], 'v4');
      M.setEstado('r1', 'programado'); M._test.setDate('r1', M._in.madridISO('2026-11-02', '18:00'));
      M.setEstado(['r2', 'r3'], 'aprobado');
      const h = M.hs.anadir('2026-11-04', { slotId: 'r3' });   // una historia que apoya a r3
      await M.flush();
      reloj('2026-11-05', '10:00'); await revisarV();
      const cab = await hasta(() => q('.side > .cal .cvenc'), 3000, '«N vencidas» en la cabecera');
      igual([+cab.textContent.trim(), M.calendario.avisos().filas.venc.length], [M.calendario.avisos().n, 3], 'la cuenta de la cabecera');   // al día a propósito: el total de avisos y, en su lista, las tres vencidas (D-372)
      cab.click();
      await hasta(() => ventanaV(), 3000, 'la ventana de las vencidas');
      igual(qa('.detail[data-dlg="venc"] .vlist li').map(li => li.dataset.k.split('|')[1]), ['r1', 'r2', 'r3'], 'la lista no va por fecha');
      ok(/movida después de programarla/.test(filaV('r1').textContent), 'la Programada movida no lo dice');
      let u = M._test.hist().undo;
      enFilaV('r2', 'v-pub');
      igual([est(['r2'])[0], M._test.hist().undo], ['publicado', u + 1], '«Ya se publicó» no es un paso de ⌘Z');
      ok(!filaV('r2'), 'sigue en la lista');
      tecla('z', { meta: true, code: 'KeyZ' }); await espera(30);   // con la ventana abierta: sus acciones son pasos (D-120)
      igual(est(['r2']), ['aprobado'], '⌘Z con la ventana abierta no devolvió «Ya se publicó»');
      ok(filaV('r2'), 'tras ⌘Z no vuelve a la lista');
      enFilaV('r2', 'v-can');
      const mi = await hasta(() => filaV('r2').querySelector('input[data-v="motivo"]'), 2000, 'el campo del motivo');
      ok(D.activeElement === mi, 'el motivo no coge el foco');
      mi.value = 'Lo pidió el cliente'; u = M._test.hist().undo;
      enFilaV('r2', 'v-can-ok');
      igual([est(['r2'])[0], M._in.motivoDe(slot('r2')), M._test.hist().undo], ['cancelado', 'Lo pidió el cliente', u + 1], 'cancelar con su motivo');
      M._in.clearToasts();
      enFilaV('r1', 'v-rep');
      const di = await hasta(() => filaV('r1').querySelector('input[data-v="dia"]'), 2000, 'el día de Reprogramar');
      di.value = '2026-11-05'; filaV('r1').querySelector('input[data-v="hora"]').value = '09:00';
      enFilaV('r1', 'v-rep-ok');
      igual(M._in.localDay(slot('r1').date), '2026-11-02', 'se reprogramó a una hora que ya pasó');
      di.value = '2026-11-12'; filaV('r1').querySelector('input[data-v="hora"]').value = '19:30';
      u = M._test.hist().undo;
      enFilaV('r1', 'v-rep-ok');
      igual([M._in.localDay(slot('r1').date), M._in.localTime(slot('r1').date), M._test.hist().undo], ['2026-11-12', '19:30', u + 1], 'Reprogramar');
      ok(toastCon(/Zernio/), 'reprogramar una Programada no avisó de Zernio');
      const dh = M._in.localDay(histDe(h).date);
      enFilaV('r3', 'v-rep');
      await hasta(() => filaV('r3').querySelector('input[data-v="dia"]'), 2000, 'el día de Reprogramar');
      filaV('r3').querySelector('input[data-v="dia"]').value = '2026-11-14';
      enFilaV('r3', 'v-rep-ok');
      igual([M._in.localDay(slot('r3').date), M._in.localDay(histDe(h).date)], ['2026-11-14', '2026-11-14'], `su historia no la siguió (estaba el ${dh})`);
      ok(!vencidasV().length, 'quedan vencidas: ' + json(vencidasV().map(v => v.id)));
      await hasta(() => !M.calendario.avisos() || !M.calendario.avisos().filas.venc.length, 2000, 'la cabecera sin vencidas');   // al día a propósito: el indicador sigue con los demás avisos (D-372)
      M._in.closeDetail();
      // sin días por delante en su tablero, no se reprograma
      reloj('2026-12-01', '09:00');
      abrirV();
      await hasta(() => filaV('r4'), 3000, 'r4 vencida');
      ok(filaV('r4').querySelector('[data-cal="v-rep"]').disabled, 'se puede reprogramar sin días por delante');
      M._in.closeDetail();
    } finally { volverReloj(); }
  });

  prueba('V5', 'Al abrir un tablero con vencidas no sale aviso: «N vencidas» del calendario abre la ventana (D-160); en «Vista cliente» no sale nada ni pasa nada solo (D-120, D-095)', async () => {
    try {
      reloj('2026-11-10', '12:00');
      const r = await tablero([pub(1, 'Foto', 2), pub(2, 'Foto', 20)]);
      await revisarV(true); await espera(200);
      ok(!toastCon(/vencida/), 'sale el aviso al abrir');
      (await hasta(() => q('.side > .cal .cvenc'), 3000, '«1 vencida» del calendario')).click();
      await hasta(() => ventanaV(), 3000, '«1 vencida» no abrió la ventana');
      M._in.closeDetail(); M._in.clearToasts();
      await M.open(r.key); await revisarV(true);
      ok(!toastCon(/vencida/), 'sale el aviso al volver a abrirlo');
      // «Vista cliente»: ni marcas, ni cabecera, ni aviso, ni nada que pase solo
      await porAprobar(['r2'], 'v5'); M.setEstado('r2', 'programado'); await M.flush();
      M._in.root().classList.add('client'); M._in.render();
      reloj('2026-11-21', '12:00'); await revisarV(true);
      igual(est(['r2']), ['programado'], 'en «Vista cliente» pasó a Publicado');
      ok(!q('.side > .cal .cvenc') && !q('.side > .cal .chip.venc') && !toastCon(/vencida|Publicado/), 'en «Vista cliente» sale lo de las vencidas');
      M._in.root().classList.remove('client'); M._in.render();
      await revisarV();
      igual(est(['r2']), ['publicado'], 'quitada la vista, no pasó a Publicado');
    } finally { M._in.root().classList.remove('client'); volverReloj(); }
  });

  prueba('V6', 'Mira también los tableros anteriores del cliente: una Programada de octubre pasa sola y las vencidas de octubre salen con su mes; «Ya se publicó» y «Cancelar» las cambian desde aquí, también la copia de su collab, y ⌘Z lo devuelve; «Reprogramar» no tiene días por delante y el nombre abre su tablero (D-120)', async () => {
    const OCT = '2026-10', okey = `${CLIENTE}-${OCT}`, okey2 = `${CLIENTE2}-${OCT}`, de = async (k, id) => { await (M._test.fueraListo ? M._test.fueraListo() : null); const b = await M._in.idbGet('boards', k); const s = b.slots.find(x => x.id === id); return s.estado || null; };
    try {
      await limpiar();
      reloj('2026-10-01', '09:00');
      const o = (id, n, dia) => ({ id, name: `Foto 4.${n}`, type: 'Foto', date: `${OCT}-${dia}T12:00:00.000+02:00` });
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: OCT, slots: [o('o1', 1, 20), o('o2', 2, 22), o('o3', 3, 24)], past: [], force: true });
      await porAprobar(['o1', 'o2', 'o3'], 'v6'); M.setEstado('o1', 'programado'); M.setEstado(['o2', 'o3'], 'aprobado'); await M.flush();
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: OCT, slots: [o('o3', 3, 24)], past: [], force: true }); await M.flush();   // o3, collab con el otro cliente
      reloj('2026-11-04', '12:00');
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1, 'Foto', 20)], past: [], force: true });
      await revisarV();
      igual((await de(okey, 'o1')).v, 'publicado', 'la Programada de octubre no pasó sola');
      igual(vencidasV().map(v => [v.id, v.aqui]), [['o2', false], ['o3', false]], 'las vencidas de octubre');
      abrirV();
      await hasta(() => filaV('o2'), 3000, 'la fila de o2');
      ok(/Octubre 2026, otro tablero/.test(filaV('o2').textContent), 'no dice su mes');
      ok(filaV('o2').querySelector('[data-cal="v-rep"]').disabled, 'se puede reprogramar sin días por delante');
      const u = M._test.hist().undo;
      enFilaV('o3', 'v-pub');
      igual([(await de(okey, 'o3')).v, (await de(okey2, 'o3')).v, M._test.hist().undo], ['publicado', 'publicado', u + 1], '«Ya se publicó» en octubre y en su collab');
      enFilaV('o2', 'v-can');
      (await hasta(() => filaV('o2').querySelector('input[data-v="motivo"]'), 2000, 'el motivo')).value = 'Se quedó sin hacer';
      enFilaV('o2', 'v-can-ok');
      igual(await de(okey, 'o2'), { v: 'cancelado', motivo: 'Se quedó sin hacer' }, 'cancelar la de octubre');
      // ⌘Z de un paso de octubre lleva a octubre (D-317, feed continuo): se deshace allí y se guarda con su guardado
      const zz = async () => { M._test.undo(); if (M._test.histListo) await M._test.histListo(); await M.flush(); };
      await zz(); await zz();
      if (M._test.histListo) igual(M.status().key, okey, '⌘Z de octubre no llevó a octubre');
      igual([(await de(okey, 'o2')).v, (await de(okey, 'o3')).v, (await de(okey2, 'o3')).v], ['aprobado', 'aprobado', 'aprobado'], '⌘Z no devolvió octubre');
      await zz();
      const e1 = await de(okey, 'o1');
      igual([e1.v, !!e1.tarde], ['programado', true], '⌘Z no devolvió la que pasó sola, como vencida');
      await revisarV(); await M.flush();
      igual((await de(okey, 'o1')).v, 'programado', 'devuelta con ⌘Z volvió a pasar sola');
      if (M._in.vencRefrescar) await M._in.vencRefrescar(); abrirV();
      await hasta(() => filaV('o3'), 3000, 'la fila de o3');
      enFilaV('o3', 'v-abrir');
      await hasta(() => M.status().key === okey && dialogo() && dialogo().dataset.slot === 'o3', 4000, 'su tablero y su publicación');
      M._in.closeDetail();
    } finally { volverReloj(); }
  });

  prueba('V7', 'La fecha con la que se programó viaja en «⇅ Exportar» (v9); una Programada de antes, sin fecha, toma la que tiene al abrir su tablero; IndexedDB 11 (D-120, D-060, D-017)', async () => {
    reloj('2026-11-01', '09:00');
    try {
      const r = await tablero([pub(1, 'Foto', 20), pub(2, 'Foto', 21)]);
      await porAprobar(['r1', 'r2'], 'v7'); M.setEstado(['r1', 'r2'], 'programado'); await M.flush();
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      { const e = d.boards.find(b => b.key === r.key).slots.find(s => s.id === 'r1').estado; igual({ v: e.v, fecha: e.fecha }, { v: 'programado', fecha: slot('r1').date }, 'la fecha en el archivo'); ok(e.firma, 'no viaja lo programado (D-184)'); }   // desde la 4.17 lleva también su firma (D-184)
      const v8 = JSON.parse(JSON.stringify(d)); v8.v = 8; v8.boards.forEach(b => (b.slots || []).forEach(s => { if (s.estado) delete s.estado.fecha; }));
      await sinMes(r.key);
      const ri = await M.importData(v8, { confirm: false }); ok(ri && !ri.error, 'el archivo v8 no entró: ' + json(ri));
      await M.open(r.key);
      { const e = slot('r2').estado; igual({ v: e.v, fecha: e.fecha }, { v: 'programado', fecha: slot('r2').date }, 'una Programada de antes no tomó su fecha al abrir'); }
      const dbs = W.indexedDB.databases ? await W.indexedDB.databases() : [];
      if (dbs.length) igual((dbs.find(x => x.name === 'mesa-feed') || {}).version, V_IDB, 'la versión de IndexedDB');
    } finally { volverReloj(); }
  });

  prueba('V8', 'Con el tablero abierto se vuelve a mirar sola: al volver a la pestaña, una Programada cuya hora llegó pasa a Publicado sin hacer nada (D-120)', async () => {
    reloj('2026-11-01', '09:00');
    try {
      await tablero([pub(1, 'Foto', 3)]);
      await porAprobar(['r1'], 'v8'); M.setEstado('r1', 'programado'); await M.flush();
      reloj('2026-11-03', '12:05');
      D.dispatchEvent(new W.Event('visibilitychange'));
      await hasta(() => est(['r1'])[0] === 'publicado', 3000, 'que pase sola a Publicado');
    } finally { volverReloj(); }
  });

  // ---------- «N cambiadas» y «N con fecha nueva», pulsables (mesa 3.97, calendario 1.12, D-126) ----------
  prueba('V9', 'Sin «N cambiadas» ni su lista (D-357; antes D-126): un contexto y una fecha cambiados tras subirlos a Notion no sacan nada en la barra; la lista es la de «Web: N cambios» (D-355)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await poner('r1', [await foto('v9-r1.jpg')]); M._test.setNote('r1', 'Contexto r1'); subidoViejo('r1');
    M._test.setNote('r1', 'Otro contexto'); M._test.setDate('r2', '2026-11-20T18:00:00.000+01:00'); await espera(200); M._in.renderBar(); await espera(60);
    igual(qa('.bar .stats button[data-act="cambios"]').length, 0, 'sale «N cambiadas»');
    ok(!/cambiadas|con fecha nueva/.test(q('.bar').textContent), 'la barra habla de cambiadas');
  });

  // =====================================================================================================
  // Sin «Diseñar» (D-089): el diseñador sigue cargado y respondiendo, solo sin botón en la ventana
  // =====================================================================================================
  // el cliente de prueba toma prestado el kit de kits/uribe.json solo durante fn (el diseñador lo pide como
  // kits/prueba-regresion.json); al salir lo olvida, para que las demás pruebas sigan sin kit
  async function conKitPrueba(fn, kit = 'uribe') {
    await hasta(() => M.diseno && M.diseno.cargar && M.libre, 6000, 'diseno.js y libre.js');
    const f0 = W.fetch, mio = `kits/${CLIENTE}.json`;
    W.fetch = function (u, o) { const s = typeof u === 'string' ? u : u && u.url; return f0.call(W, s && s.includes(mio) ? s.replace(mio, `kits/${kit}.json`) : u, o); };
    try { return await fn(); }
    finally { W.fetch = f0; await M.diseno.kit(CLIENTE); }   // lo vuelve a pedir y no está: sin kit otra vez
  }
  // una publicación diseñada como la deja Claude: sus fotos, sus textos con cargar() y, si aplicar, «Aplicar»
  async function disenada(id, fotos, slides, aplicar = true) {
    await poner(id, fotos);
    const c = await M.diseno.cargar(id, { slides }); ok(c && !c.error, 'cargar() falló: ' + json(c));
    if (aplicar) { const r = await M.diseno.aplicar(id); ok(r && r.ok, 'aplicar() falló: ' + json(r)); }
    return slot(id);
  }
  const estadoDz = id => M.diseno.estadoDe(slot(id));
  const salida = id => ((slot(id).design || {}).out || []).filter(Boolean);
  const textoVentana = () => (dialogo() || {}).textContent || '';
  // los botones de diseño de la ventana, por lo que hacen: EDITAR en la cabecera (D-142) y nada más en la fila de Ubicación
  const edBotones = () => [...qa('.detail .pdz button:not(.mx-sel)'), ...qa('.detail [data-act="editar"]')].map(b => b.getAttribute('aria-label') || b.textContent);
  // la ventana abierta, sin botón ni texto que mande a «Diseñar»
  function sinDisenar(que) {
    const d = dialogo(); ok(d, 'sin ventana: ' + que);
    ok(!d.querySelector('[data-act="disenar"]'), 'la ventana tiene «Diseñar»: ' + que);
    const t = d.textContent, i = t.indexOf('Diseñar');
    ok(i < 0, `la ventana manda a «Diseñar» (${que}): …${t.slice(Math.max(0, i - 80), i + 20)}`);
  }
  const huella = async f => { const b = await M._in.getBlob(f), h = await W.crypto.subtle.digest('SHA-256', await b.arrayBuffer()); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); };
  const abierto = (ms = 20000) => hasta(() => ed() && ed().el && ed().el.isConnected, ms, 'el editor abierto');
  const cerrarEd = async () => { M.libre.cerrar(); await hasta(() => !ed(), 2000, 'cerrar el editor'); };
  const DOS = ['portada', 'ficha'];
  const textos = (n, ...t) => t.map((titulo, i) => ({ tipo: DOS[i] || 'ficha', titulo: `${titulo} ${n}` }));

  prueba('D1', '«Editar diapositivas» con un diseño con cambios sin aplicar lo abre en capas como está, sin aplicarlo (D-193, que sustituye eso de D-089): la casilla no cambia hasta «Aplicar»; cerrar sin aplicar no deja paso de ⌘Z, aplicar deja uno; sin kit, el editor no abre y dice por qué', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d1a.jpg', 1080, 1350), await foto('d1b.jpg', 1080, 1350)], textos('D1', 'Portada', 'Ficha'), false);
      const crudas = slot('r1').photos.slice();
      igual(estadoDz('r1'), 'chg', 'el diseño cargado sin aplicar');
      M._in.openDetail('r1', 0); sinDisenar('carrusel con cambios sin aplicar');
      ok(textoVentana().includes('Diseño con cambios sin aplicar · se aplica en «Editar»'), 'la ventana no dice que se aplica en «Editar»');
      const h0 = M._test.hist().undo;
      await pulsar('.detail [data-act="editar"]');
      await abierto();
      igual(estadoDz('r1'), 'chg', 'abrir lo aplicó');
      igual(slot('r1').photos, crudas, 'abrir cambió la casilla');
      igual(compDe(0).els.map(e => e.t), ['foto', 'diseno'], 'no abrió en capas');
      ok(ed().el.querySelector('.lb-state.chg') && !ed().el.querySelector('.lb-state').hidden, 'sin «Cambios sin aplicar»');
      ok(!toastCon(/ya está aplicado/), 'dice que lo aplicó');
      await cerrarEd();
      igual(M._test.hist().undo, h0, 'cerrar sin aplicar dejó un paso de ⌘Z');
      igual([slot('r1').photos, estadoDz('r1')], [crudas, 'chg'], 'cerrar sin aplicar cambió algo');
      await abrirEditor('r1', 0);
      await aplicarEd();                                   // sin tocar nada: «Aplicar» lo aplica
      igual(estadoDz('r1'), 'ok', 'el diseño no quedó aplicado');
      igual(slot('r1').photos, salida('r1'), 'la casilla no lleva sus imágenes');
      ok(salida('r1').length === 2 && salida('r1').every(f => M.files[f] && M.files[f].design), 'sus imágenes no son de diseño');
      igual(M._test.hist().undo, h0 + 1, 'abrir y aplicar no son un solo paso de ⌘Z');
      M._test.undo();
      igual(slot('r1').photos, crudas, '⌘Z no devolvió sus fotos');
      igual(estadoDz('r1'), 'chg', '⌘Z no dejó el diseño sin aplicar');
      await disenada('r2', [await foto('d1c.jpg', 1080, 1350)], textos('D1', 'Sin kit'), false);
    });
    // sin kit no hay nada que dibujar: el editor no abre y el aviso dice por qué, sin mandar a «Diseñar»
    const r = await M.libre.abrir('r2', 0);
    ok(r && r.error && /kit/.test(r.error) && !r.error.includes('Diseñar'), 'el error: ' + json(r));
    ok(!ed(), 'el editor abrió sin kit');
    igual(estadoDz('r2'), 'chg', 'el diseño cambió');
  });

  prueba('D2', 'Un reel sin foto no tiene botón de diseño y ⌘E no hace nada; con su foto, «Editar portada» abre su portada (D-089, D-088)', async () => {
    await tablero([pub(1, 'Reel')]);
    await hasta(() => M.libre, 4000, 'libre.js');
    M._in.openDetail('r1', 0); sinDisenar('reel sin foto');
    ok(!q('.detail [data-act="editar"]') && !q('.detail .pdz button:not(.mx-sel)'), 'el reel sin foto tiene un botón de diseño');   // su fila puede llevar solo la ubicación (D-124), cuyo desplegable de la mesa es un botón (D-135)
    ok(textoVentana().includes('Sin foto todavía'), 'la ventana no dice cómo ponerle foto');
    tecla('e', { meta: true }); await espera(80);
    ok(!ed(), '⌘E abrió el editor de un reel sin foto');
    await poner('r1', [await foto('d2.jpg', 1080, 1920)]);
    M._in.openDetail('r1', 0); sinDisenar('reel con foto');
    igual(edBotones(), ['Editar portada'], 'los botones de diseño del reel');
    await pulsar('.detail [data-act="editar"]');
    await abierto(4000);
    ok(ed().reel && ed().slotId === 'r1', 'no abrió la portada del reel');
    await cerrarEd();
  });

  prueba('D3', 'Un reel diseñado con la casilla vaciada conserva «Editar portada», que le devuelve su diseño aplicado; ni el aviso de vaciarla ni la ventana mandan a «Diseñar» (D-089)', async () => {
    await tablero([pub(1, 'Reel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d3.jpg', 1080, 1920)], [{ titulo: 'Portada D3' }]);
      igual(estadoDz('r1'), 'ok', 'el reel diseñado');
      M._test.unassign('r1', null, true);
      igual(slot('r1').photos, [], 'la casilla no se vació');
      ok(toastCon(/Imágenes del diseño quitadas de la casilla: vuelven al aplicarlo en «Editar»/), 'el aviso de vaciarla');
      M._in.openDetail('r1', 0); sinDisenar('reel diseñado vacío');
      ok(textoVentana().includes('se aplica en «Editar»'), 'la ventana no dice que se aplica en «Editar»');
      await pulsar('.detail [data-act="editar"]');
      await abierto();
      ok(ed().reel, 'no abrió la portada');
      igual(slot('r1').photos, [], 'abrir le devolvió la imagen sin aplicar (D-193)');
      await aplicarEd();
      igual(estadoDz('r1'), 'ok', 'su diseño no volvió');
      igual([slot('r1').photos.length, slot('r1').photos], [1, salida('r1')], 'la casilla no lleva su imagen');
      igual(slot('r1').design.slides[0].titulo, 'Portada D3', 'la portada perdió su título');
    });
  });

  prueba('D4', 'La portada de un carrusel diseñado cambia sin «Diseñar»: intercambiada con otra publicación se redibuja sola; sin diapositiva de portada, el aviso manda a «Editar diapositivas» (D-089)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2), pub(3, 'Carrusel'), pub(4)]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d4a.jpg', 1080, 1350), await foto('d4b.jpg', 1080, 1350)], textos('D4', 'Portada', 'Ficha'));
      const [nueva] = await poner('r2', [await foto('d4c.jpg', 1080, 1350)]);
      const vieja = M.diseno._portada(slot('r1')), out0 = salida('r1');
      M._test.swap('r1', 'r2');
      await hasta(() => M.diseno._portada(slot('r1')) === nueva && estadoDz('r1') === 'ok' && !M.diseno.aplicando() && salida('r1')[0] !== out0[0], 20000, 'que se redibuje con la portada nueva');
      igual(slot('r2').photos, [vieja], 'la otra publicación no se quedó con la portada vieja');
      igual(slot('r1').photos, salida('r1'), 'la casilla no lleva sus imágenes');
      await disenada('r3', [await foto('d4d.jpg', 1080, 1350)], [{ tipo: 'final', titulo: 'Solo el final D4' }], false);   // su portada es su primera diapositiva que no es el final
      await poner('r4', [await foto('d4e.jpg', 1080, 1350)]);
      M._test.swap('r3', 'r4');
      ok(toastCon(/su diseño no tiene diapositiva de portada; cámbiala en «Editar»/), 'el aviso sin diapositiva de portada');
    });
  });

  prueba('D5', 'En la ventana, un carrusel diseñado se reencuadra en vivo y cambia de formato sin «Diseñar»; con textos nuevos sin aplicar, la ventana manda a «Editar diapositivas», que los aplica (D-089)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      const sl = textos('D5', 'Portada', 'Ficha');
      await disenada('r1', [await foto('d5a.jpg', 1080, 1350), await foto('d5b.jpg', 1080, 1350)], sl);
      M._in.openDetail('r1', 0); sinDisenar('carrusel diseñado al día');
      ok(textoVentana().includes('Diseño aplicado · se sube tal cual'), 'la ventana no dice que está aplicado');
      const cv = await hasta(() => q('.detail .stage[data-live="1"] canvas.dzv'), 4000, 'el lienzo del reencuadre en vivo');
      ok(await M.diseno.vista(cv, 'r1', 0), 'el reencuadre en vivo no se prepara');
      await pulsar('.detail [data-act="fmt"][data-fmt="v34"]');
      await hasta(() => slot('r1').design.fmt === 'v34' && estadoDz('r1') === 'ok' && !M.diseno.aplicando() && M.files[salida('r1')[0]], 20000, 'el diseño redibujado en 3:4');
      const f0 = M.files[salida('r1')[0]]; cerca(f0.w / f0.h, 3 / 4, 0.01, 'la imagen no salió en 3:4');
      const c = await M.diseno.cargar('r1', { slides: [{ tipo: 'portada', titulo: 'Portada nueva' }, sl[1]] }); ok(c && !c.error, 'cargar(): ' + json(c));
      igual(estadoDz('r1'), 'chg', 'los textos nuevos sin aplicar');
      M._in.openDetail('r1', 0); sinDisenar('carrusel con textos nuevos');
      ok(textoVentana().includes('Diseño con cambios sin aplicar: se aplica en «Editar»'), 'las herramientas no mandan a «Editar»');
      ok(textoVentana().includes('Las demás diapositivas se cambian en «Editar»'), 'las miniaturas no mandan a «Editar»');
      await pulsar('.detail [data-act="editar"]');
      await abierto();
      igual(estadoDz('r1'), 'chg', 'abrir aplicó los textos nuevos (D-193: se abre como está)');
      igual(dzEl(0).titulo, 'Portada nueva', 'el editor no abrió con los textos nuevos');
      await aplicarEd();
      igual([estadoDz('r1'), slot('r1').design.slides[0].titulo], ['ok', 'Portada nueva'], 'no aplicó los textos nuevos');
    });
  });

  prueba('D6', 'Un carrusel diseñado que pasa a reel queda pendiente y «Editar portada» lo aplica; el tipo cambiado en Notion avisa sin mandar a «Diseñar» (D-089)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d6a.jpg', 1080, 1350), await foto('d6b.jpg', 1080, 1350)], textos('D6', 'Portada', 'Ficha'));
      M._test.setType('r1', 'Reel');
      igual([slot('r1').type, estadoDz('r1')], ['Reel', 'chg'], 'el diseño convertido no quedó pendiente');
      M._in.openDetail('r1', 0); sinDisenar('reel convertido');
      ok(textoVentana().includes('se aplica en «Editar»'), 'la ventana no dice que se aplica en «Editar»');
      await pulsar('.detail [data-act="editar"]');
      await abierto();
      ok(ed().reel, 'no abrió la portada');
      igual([compDe(0).els.map(e => e.t), dzEl(0).titulo], [['foto', 'diseno'], 'Portada D6'], 'no abrió en capas su portada');
      await aplicarEd();
      igual([estadoDz('r1'), salida('r1').length, slot('r1').design.slides[0].titulo], ['ok', 1, 'Portada D6'], 'no aplicó su portada');
      igual(slot('r1').photos, salida('r1'), 'la casilla no lleva su imagen');
      // desde Notion: un carrusel diseñado que llega como reel
      await tablero([pub(2, 'Carrusel')]);
      await disenada('r2', [await foto('d6c.jpg', 1080, 1350)], textos('D6', 'Notion'));
      await M.flush();
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [{ ...pub(2, 'Carrusel'), type: 'Reel' }], past: [], force: true });
      await hasta(() => toastCon(/ambió el tipo de Carrusel 1\.2: su diseño se ha convertido y se aplica en su «Editar …»/), 4000, 'el aviso del tipo cambiado al cargar el mes');
      igual(estadoDz('r2'), 'chg', 'el diseño de Notion no quedó pendiente');
    });
  });

  prueba('D7', 'Una collab enlazada con un diseño pendiente: «Editar» lo aplica y la copia del otro cliente recibe el mismo diseño y las mismas imágenes (D-089, D-008)', async () => {
    await limpiar();
    const col = { id: 'colab-d7', name: 'COLLAB Carrusel D7', type: 'Carrusel', date: `${MES}-10T12:00:00.000+01:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col], past: [], force: true });
    igual(M._test.shared('colab-d7').length, 1, 'la collab no quedó enlazada');
    await conKitPrueba(async () => {
      await disenada('colab-d7', [await foto('d7a.jpg', 1080, 1350), await foto('d7b.jpg', 1080, 1350)], textos('D7', 'Collab', 'Ficha'), false);
      const r = await M.libre.abrir('colab-d7', 0); ok(r && r.ok, 'no abrió: ' + json(r));
      await aplicarEd();
      igual(estadoDz('colab-d7'), 'ok', 'no se aplicó');
    });
    await M.flush();
    const s = slot('colab-d7');
    const otra = await hasta(async () => { const b = await M._in.idbGet('boards', `${CLIENTE2}-${MES}`), x = b && b.slots.find(y => y.id === 'colab-d7'); return x && x.design && x.design.sig === s.design.sig && x; }, 6000, 'que el diseño llegue a la copia del otro cliente');
    igual([otra.photos, otra.design.out, otra.design.slides.map(x => x.titulo)], [s.photos, s.design.out, ['Collab D7', 'Ficha D7']], 'la copia del otro cliente no es igual');
  });

  prueba('D8', 'Exportar e importar un carrusel diseñado lo devuelve igual: su diseño, sus imágenes de diseño y al día (D-089, D-017)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d8a.jpg', 1080, 1350), await foto('d8b.jpg', 1080, 1350)], textos('D8', 'Portada', 'Ficha'));
      await M.flush();
      const antes = json({ photos: slot('r1').photos, design: slot('r1').design });
      const blob = await M.exportAll({ returnBlob: true }); ok(blob && blob.size > 1000, 'la exportación salió vacía');
      await sinMes(`${CLIENTE}-${MES}`);
      const r = await M.importData(blob, { confirm: false }); ok(r && !r.error, 'importar falló: ' + json(r));
      await M.open(`${CLIENTE}-${MES}`);
      igual(json({ photos: slot('r1').photos, design: slot('r1').design }), antes, 'el diseño importado no es igual');
      ok(salida('r1').length === 2 && salida('r1').every(f => M.files[f] && M.files[f].design), 'sus imágenes no llegaron como de diseño');
      igual(estadoDz('r1'), 'ok', 'el diseño importado no está al día');
    });
  });

  prueba('D9', 'Descargar y «Revisar» leen un carrusel diseñado como antes: «Solo la foto» da su foto y «Con textos» su imagen, y «Revisar» no lo marca (D-089, D-083, D-040)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d9a.jpg', 1080, 1350), await foto('d9b.jpg', 1080, 1350)], [{ tipo: 'portada', titulo: 'UN TITULAR GRANDE D9' }, { tipo: 'ficha', titulo: 'Ficha D9' }]);
      await hasta(() => M.descargar && M.descargar._pieza && M.revisar, 6000, 'descargar.js y revisar.js');
      const s = slot('r1'), fid = salida('r1')[0];
      const px = async b => { const bm = await W.createImageBitmap(b), c = D.createElement('canvas'); c.width = 108; c.height = Math.round(108 * bm.height / bm.width); const x = c.getContext('2d'); x.drawImage(bm, 0, 0, c.width, c.height); const w = bm.width; bm.close(); return { w, d: x.getImageData(0, 0, c.width, c.height).data }; };
      const dif = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return n / (a.length / 4); };
      const con = await px((await M.descargar._pieza(s, fid, { textos: true, ancho: '1080' })).blob), sin = await px((await M.descargar._pieza(s, fid, { textos: false, ancho: '1080' })).blob);
      const foto0 = await px(await M._in.getBlob(s.design.slides[0].src));
      igual([con.w, sin.w], [1080, 1080], 'el ancho de las piezas');
      ok(dif(sin.d, foto0.d) < 3, '«Solo la foto» no es su foto: ' + dif(sin.d, foto0.d).toFixed(2));
      ok(dif(con.d, sin.d) > 2, '«Con textos» sale sin sus textos: ' + dif(con.d, sin.d).toFixed(2));
      const r = await M.revisar();
      igual(r.puntos.filter(p => p.slotId === 'r1'), [], '«Revisar» marca el carrusel diseñado');
    });
  });

  prueba('D10', 'Todas las funciones de M.diseno siguen y responden: estado, ver, kit, estadoDe, aplicando, abierto, y abrir y cerrar el diseñador por la API (D-089)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await hasta(() => M.diseno && M.diseno.cargar, 6000, 'diseno.js');
    const NOMBRES = ['cargar', 'estado', 'aplicar', 'ver', 'kit', 'ajustarKit', 'fijarFinal', 'abrir', 'cerrar', 'estadoDe', 'prepararKits', 'sync', 'volcar', 'aplicando', '_retipo', '_portada', '_ponerPortada', 'reaplicar', 'vista', 'vistaEmpezar', 'vistaMover', 'vistaZoom', 'vistaCentrar', 'vistaSoltar', 'vistaLibre', 'formato', '_srcVista', '_tienePortada', 'abierto'];
    igual(NOMBRES.filter(k => typeof M.diseno[k] !== 'function'), [], 'funciones de M.diseno que faltan');
    ok(typeof M.diseno.version === 'string', 'M.diseno sin versión');
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d10a.jpg', 1080, 1350), await foto('d10b.jpg', 1080, 1350)], textos('D10', 'Portada', 'Ficha'));
      const e = await M.diseno.estado('r1'); ok(e && e.aplicado === true && e.slides.length === 2, 'estado(): ' + json(e).slice(0, 300));
      const v = await M.diseno.ver('r1', 1); ok(v && v.n === 1 && M.out.diseno && M.out.diseno.size > 0, 'ver(): ' + json(v));
      const k = await M.diseno.kit(CLIENTE); ok(k && !k.error && k.lienzo, 'kit(): ' + json(k).slice(0, 200));
      igual([M.diseno.estadoDe(slot('r1')), M.diseno.aplicando(), M.diseno.abierto(), M.diseno._tienePortada(slot('r1'))], ['ok', false, null, true], 'estadoDe, aplicando, abierto y _tienePortada');
      M.diseno.abrir('r1');
      await hasta(() => M.diseno.abierto(), 6000, 'el diseñador abierto por la API');
      igual(M.diseno.abierto().slot, 'r1', 'el diseñador abrió otra publicación');
      M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar el diseñador');
    });
  });

  prueba('D11', 'Un carrusel diseñado y al día se ve igual: la casilla, la ventana y el editor enseñan sus mismas imágenes, con los mismos bytes, y abrir y cerrar el editor no lo redibuja (D-089)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d11a.jpg', 1080, 1350), await foto('d11b.jpg', 1080, 1350)], textos('D11', 'Portada', 'Ficha'));
      const out = salida('r1'), h0 = await Promise.all(out.map(huella)), n0 = Object.keys(M.files).length, sig0 = slot('r1').design.sig;
      igual(slot('r1').photos, out, 'la casilla no lleva sus imágenes');
      const img = () => celda('r1').querySelector('img.crop'), vista0 = [img().getAttribute('src'), img().getAttribute('style')];
      igual(vista0[0], M.files[out[0]].thumbUrl, 'la casilla no enseña su imagen');
      M._in.openDetail('r1', 1);
      igual(q('.detail .stage').dataset.file, out[1], 'la ventana no enseña su imagen');
      await pulsar('.detail [data-act="editar"]');
      await abierto(6000);
      igual([ed().sl.map(x => x.key), ed().i], [out, 1], 'el editor no abrió sus imágenes en la diapositiva que se ve');
      ok(ed().sl.every(x => x.out && x.comp && x.comp.els.some(e => e.t === 'diseno')), 'el editor no las abrió en capas (D-193)');
      await cerrarEd();
      igual([slot('r1').photos, salida('r1'), slot('r1').design.sig, Object.keys(M.files).length], [out, out, sig0, n0], 'abrir el editor lo redibujó');
      igual(await Promise.all(out.map(huella)), h0, 'sus imágenes cambiaron de bytes');
      igual([img().getAttribute('src'), img().getAttribute('style')], vista0, 'la casilla cambió');
      igual(estadoDz('r1'), 'ok', 'dejó de estar al día');
    });
  });

  prueba('D12', 'Ningún botón ni texto manda a «Diseñar»: ni el código de la mesa, el editor y el diseñador, ni la ventana de un carrusel, una Foto o un reel sin diseño (D-089)', async () => {
    for (const a of ['mesa.js', 'libre.js', 'diseno.js']) {
      const t = await (await fetch(`../mesa/${a}?v=${Date.now()}`, { cache: 'no-store' })).text();
      ok(t.length > 1000 && !t.includes('«Diseñar»') && !t.includes('data-act="disenar"'), `${a} todavía manda a «Diseñar»`);
    }
    await tablero([pub(1, 'Carrusel'), pub(2), pub(3, 'Reel')]);
    await hasta(() => M.libre, 4000, 'libre.js');
    await poner('r1', [await foto('d12a.jpg'), await foto('d12b.jpg')]);
    await poner('r2', [await foto('d12c.jpg')]);
    await poner('r3', [await foto('d12d.jpg', 1080, 1920)]);
    for (const [id, et] of [['r1', 'Editar diapositivas'], ['r2', 'Editar foto'], ['r3', 'Editar portada']]) {
      M._in.openDetail(id, 0); sinDisenar(id);
      igual(edBotones(), [et], 'los botones de diseño de ' + id);
    }
  });

  prueba('D13', 'Un diseño vacío que nunca se aplicó (abrir el diseñador y cerrarlo sin hacer nada) desaparece al abrir el tablero: sin «cambios sin aplicar», con su foto y su recorte; uno con textos sin aplicar se queda (D-090)', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Carrusel')]);
    const key = `${CLIENTE}-${MES}`;
    await conKitPrueba(async () => {
      const [f1] = await poner('r1', [await foto('d13a.jpg', 1080, 1920)]);
      M.diseno.abrir('r1');
      await hasta(() => M.diseno.abierto(), 6000, 'el diseñador abierto');
      M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar el diseñador');
      ok(slot('r1').design && !salida('r1').length, 'abrir y cerrar el diseñador no dejó su diseño vacío (el caso a arreglar)');
      igual(estadoDz('r1'), 'chg', 'el diseño vacío no salía como «cambios sin aplicar»');
      await disenada('r2', [await foto('d13b.jpg', 1080, 1350)], textos('D13', 'Con texto'), false);
      const recorte = M._test.cropSig('r1');
      await M.flush();
      await M.open(key);
      ok(!slot('r1').design, 'el diseño vacío sigue al abrir el tablero');
      igual([slot('r1').photos, M._test.cropSig('r1')], [[f1], recorte], 'el reel cambió de foto o de recorte');
      igual(estadoDz('r1'), null, 'el reel sigue con estado de diseño');
      M._in.openDetail('r1', 0); sinDisenar('reel sin su diseño vacío');
      ok(!textoVentana().includes('cambios sin aplicar'), 'la ventana sigue diciendo «cambios sin aplicar»');
      igual(edBotones(), ['Editar portada'], 'los botones de diseño del reel');
      ok(slot('r2').design && slot('r2').design.slides[0].titulo === 'Con texto D13' && estadoDz('r2') === 'chg', 'el diseño con textos sin aplicar no se quedó');
      await M.flush();
      const g = await M._in.idbGet('boards', key);
      ok(!g.slots.find(x => x.id === 'r1').design && g.slots.find(x => x.id === 'r2').design, 'lo guardado no es lo que se ve');
    });
  });

  // =====================================================================================================
  // Tamaño de las fotos de la bandeja (D-091)
  // =====================================================================================================
  const LS_TAM = 'mesa-bandeja-tamano', LS_TAM_ED = 'mesa-lb-bandeja-tamano';
  const barra = () => q('.trayhead .ttam'), barraEd = () => ed() && ed().el.querySelector('.lb-foot .ttam');
  const visto = el => !!el && !el.closest('[hidden]') && W.getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
  // la barra de tamaño a v, como al soltarla (no es la deslizar del panel del editor)
  function aTam(b, v) { const r = b.querySelector('input'); r.value = v; r.dispatchEvent(new W.Event('input', { bubbles: true })); r.dispatchEvent(new W.Event('change', { bubbles: true })); }
  const dobleClic = b => b.querySelector('input').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true }));
  const columnas = () => W.getComputedStyle(q('.tray .tgrid')).gridTemplateColumns.split(' ').length;
  const tw = () => q('.tray').style.getPropertyValue('--tw');
  const cajas = sel => qa(sel).map(e => e.getBoundingClientRect());
  // un mes con fotos en la bandeja: una horizontal (H), dos en un carrusel (✓ con «Todas») y una en una carpeta
  async function bandejaTam(n = 12) {
    W.localStorage.removeItem(LS_TAM); W.localStorage.removeItem(LS_TAM_ED);
    await tablero([pub(1, 'Carrusel'), pub(2), pub(3)]);
    const fs = []; for (let i = 0; i < n; i++) fs.push(await foto(`t${i}.jpg`, i === 2 ? 1600 : 900, i === 2 ? 1000 : 1200));
    const ids = await M.addFiles(fs);
    ok(ids.length === n, 'no entraron las fotos');
    M._test.place('r1', ids[0]); M._test.place('r1', ids[1]);
    const c = M.crearCarpeta('Carpeta T');
    M._in.trayMover({ files: [ids[n - 1]] }, c.id, null);
    await M.flush(); M._in.trayAbrir(null); M._in.renderTray();
    q('.tray').scrollTop = 0;
    await hasta(() => visto(barra()), 3000, 'la barra en la cabecera de la bandeja');
    return { ids, c };
  }
  // la bandeja y el editor vuelven al tamaño de siempre, sin nada guardado
  function sinTam() {
    if (barra()) aTam(barra(), 50);
    if (barraEd()) aTam(barraEd(), 50);
    W.localStorage.removeItem(LS_TAM); W.localStorage.removeItem(LS_TAM_ED);
    M._in.trayFiltro('sin'); M._in.traySoltar();
  }
  async function editorConBandeja(slotId = 'r1') {
    await abrirEditor(slotId);
    if (!ed().trOpen) accion('bandeja');
    await hasta(() => visto(ed().el.querySelector('.lb-trs')), 3000, 'la bandeja del editor abierta');
  }

  prueba('T1', 'Sin nada guardado la barra sale en el centro y todo es como siempre: columnas de 92 px con nombre y «N fotos», 72 px en el editor; la barra no mueve ni tapa nada (D-091)', async () => {
    const { c } = await bandejaTam();
    try {
      igual(+barra().querySelector('input').value, 50, 'la barra de la mesa no sale en el centro');
      ok(!tw() && !q('.tray').classList.contains('tam-on'), 'la bandeja lleva un tamaño');
      const g = q('.tray .tgrid'), w = g.clientWidth;
      igual(columnas(), Math.floor((w + 6) / 98), 'las columnas no son las de 92 px');
      const cs = cajas('.tray .tgrid > *');
      ok(cs.every(b => b.width >= 92 && Math.abs(b.width - cs[0].width) < 0.6 && Math.abs(b.height - cs[0].height) < 0.6), 'fotos y carpetas no miden lo mismo');
      ok(visto(q('.tray .titem .tname')) && visto(q(`.tcarpeta[data-id="${c.id}"] .cf`)), 'falta el nombre o el «N fotos»');
      // la barra, entre «Sin usar / Todas» y «Añadir fotos»; quitarla no mueve nada de la cabecera
      const h = q('.trayhead'), pos = () => [...h.children].filter(e => !e.classList.contains('ttam')).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
      const b = barra().getBoundingClientRect(), f = h.querySelector('.tfil').getBoundingClientRect(), a = h.querySelector('.btn').getBoundingClientRect();
      ok(b.left > f.right && b.right < a.left, 'la barra pisa «Sin usar / Todas» o «Añadir fotos»');
      const con = pos(); barra().hidden = true; const sin = pos(); barra().hidden = false;
      igual(con, sin, 'la barra mueve la cabecera');
      await editorConBandeja();
      ok(visto(barraEd()) && +barraEd().querySelector('input').value === 50, 'la barra del editor no sale en el centro');
      const es = cajas('.lb-tray .lb-tph, .lb-tray .lb-tcarp');
      ok(es.length > 3 && es.every(x => Math.abs(x.width - 72) < 0.6 && Math.abs(x.height - 72) < 0.6), 'las fotos del editor no miden 72 px: ' + json(es.map(x => x.width)));
      ok(!ed().el.querySelector('.lb-tray').classList.contains('tam-on'), 'la bandeja del editor lleva un tamaño');
      const be = barraEd().getBoundingClientRect(), t = q('.lb-trb').getBoundingClientRect(), hp = q('.lb-help').getBoundingClientRect();
      ok(be.left > t.right && be.right < hp.left, 'la barra del editor pisa «Bandeja» o «?»');
      accion('bandeja'); ok(!visto(barraEd()), 'la barra del editor sigue con la bandeja cerrada');
      accion('bandeja'); ok(visto(barraEd()), 'la barra del editor no vuelve con la bandeja');
      M.libre.cerrar();
    } finally { sinTam(); }
  });

  prueba('T2', 'Mesa: a la izquierda 46 px, sin nombre ni «N fotos» y con H, ✓, selección y ×; a la derecha 3 por fila, también al cambiar el ancho; dos tramos rectos; las carpetas cambian con las fotos (D-091)', async () => {
    const { ids, c } = await bandejaTam();
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      M._in.trayFiltro('todas');
      aTam(barra(), 0);
      igual(W.localStorage.getItem(LS_TAM), '0', 'no se guardó');
      const w = q('.tray .tgrid').clientWidth;
      igual([tw(), columnas()], ['46px', Math.floor((w + 6) / 52)], 'a la izquierda');
      let cs = cajas('.tray .tgrid > *');
      ok(cs.every(b => b.width >= 46 && b.width < 52.5 && Math.abs(b.height - cs[0].height) < 0.6), 'fotos o carpetas fuera de 46 px: ' + json(cs.map(b => Math.round(b.width))));
      ok(!visto(q('.tray .titem .tname')) && !visto(q(`.tcarpeta[data-id="${c.id}"] .cf`)), 'siguen el nombre o el «N fotos»');
      const t = tile(c.id); ok(t.scrollHeight <= t.clientHeight + 1 && visto(t.querySelector('svg')) && visto(t.querySelector('.cn')), 'la carpeta no cabe en su casilla');
      ok(visto(q('.tray .titem .hb')), 'falta la H');
      { const u = q('.tray .titem.uso'); ok(/M20 6 9 17l-5-5/.test(decodeURIComponent(W.getComputedStyle(u, '::before').webkitMaskImage)) && W.getComputedStyle(u, '::after').content === '""', 'falta el ✓'); }   // desde la 4.13 el ✓ es el icono check en ::before y el círculo sigue en ::after (D-169)
      conCmd(titem(ids[3]));
      ok(titem(ids[3]).classList.contains('elegida') && W.getComputedStyle(titem(ids[3])).outlineStyle === 'solid', 'no se marca lo elegido');
      M._in.traySoltar();
      const x = titem(ids[3]).querySelector('.x'); x.style.display = 'block';
      const xr = x.getBoundingClientRect(), tr = titem(ids[3]).getBoundingClientRect(); x.style.display = '';
      ok(xr.width >= 20 && xr.right <= tr.right && xr.top >= tr.top, 'la × no está o se sale');
      ok(xr.bottom < tr.top + tr.height / 2 && xr.left > tr.left + tr.width / 2 - 1, 'la × tapa el centro de la foto: un clic la quitaría en vez de abrirla');
      aTam(barra(), 25); igual(tw(), '69px', 'el tramo de la izquierda no es recto');
      aTam(barra(), 100);
      const tope = Math.floor((w - 12) / 3);
      igual([tw(), columnas()], [tope + 'px', 3], 'a la derecha');
      cs = cajas('.tray .tgrid > *');
      ok(cs.every(b => Math.abs(b.width - cs[0].width) < 0.6 && Math.abs(b.height - cs[0].height) < 0.6), 'fotos y carpetas no miden lo mismo a la derecha');
      ok(visto(q('.tray .titem .tname')) && visto(q(`.tcarpeta[data-id="${c.id}"] .cf`)), 'a la derecha falta el nombre o el «N fotos»');
      aTam(barra(), 75); igual(tw(), Math.floor(92 + (tope - 92) / 2) + 'px', 'el tramo de la derecha no es recto');
      aTam(barra(), 100);
      fr.style.width = '1000px';
      await hasta(() => q('.tray .tgrid').clientWidth < w - 100 && tw() === Math.floor((q('.tray .tgrid').clientWidth - 12) / 3) + 'px', 3000, 'el tope de 3 por fila con el ancho nuevo');
      igual(columnas(), 3, '3 por fila con el ancho nuevo');
      fr.style.width = w0;
      await hasta(() => tw() === tope + 'px', 3000, 'el tope al volver al ancho');
    } finally { fr.style.width = w0; sinTam(); }
  });

  prueba('T3', 'Editor: a la izquierda 36 px y a la derecha 144 px, siempre una fila, las carpetas con las fotos; se guarda aparte de la mesa (D-091)', async () => {
    const { c } = await bandejaTam();
    try {
      await editorConBandeja();
      for (const [v, px] of [[0, 36], [25, 54], [100, 144], [75, 108]]) {
        aTam(barraEd(), v);
        const es = cajas('.lb-tray .lb-tph, .lb-tray .lb-tcarp');
        ok(es.every(x => Math.abs(x.width - px) < 0.6 && Math.abs(x.height - px) < 0.6), `en ${v} no miden ${px} px: ${json(es.map(x => Math.round(x.width)))}`);
        ok(es.every(x => Math.abs(x.top - es[0].top) < 0.6), `en ${v} no es una fila`);
        const k = ed().el.querySelector(`.lb-tcarp[data-id="${c.id}"]`); ok(k && visto(k.querySelector('svg')), `en ${v} la carpeta no se ve`);
      }
      igual([W.localStorage.getItem(LS_TAM_ED), W.localStorage.getItem(LS_TAM)], ['75', null], 'lo guardado');
      aTam(barraEd(), 0);
      ok(visto(ed().el.querySelector('.lb-tph .hb')), 'falta la H en el editor');
      await espera(100); await dibujado();
      const k0 = ed().k; aTam(barraEd(), 100);
      await hasta(() => { M.libre._dibujar(); return ed().k < k0 - 0.005; }, 3000, 'que la diapositiva deje sitio a la bandeja más alta');
      M.libre.cerrar();
      ok(!tw(), 'el editor cambió la bandeja de la mesa');
    } finally { if (M.libre.abierto()) M.libre.cerrar(); sinTam(); }
  });

  prueba('T4', 'El tamaño se recuerda al recargar, uno en la mesa y otro en el editor, en este navegador: ni en el tablero ni en «Exportar» (D-091)', async () => {
    await bandejaTam();
    try {
      aTam(barra(), 20);
      await editorConBandeja(); aTam(barraEd(), 80); M.libre.cerrar();
      await M.flush();
      const g = await M._in.idbGet('boards', `${CLIENTE}-${MES}`);
      ok(!/tama|"--tw"/.test(json(g)), 'el tamaño entró en el tablero');
      const blob = await M.exportAll({ returnBlob: true });
      ok(!/bandeja-tamano/.test(await blob.text()), 'el tamaño entró en la exportación');
      await preparar();                              // recargar la mesa
      if (!M.board() || M.board().key !== `${CLIENTE}-${MES}`) await M.open(`${CLIENTE}-${MES}`);
      await hasta(() => barra(), 3000, 'la barra tras recargar');
      igual([+barra().querySelector('input').value, tw()], [20, '64px'], 'la mesa no lo recuerda');
      await editorConBandeja();
      igual(+barraEd().querySelector('input').value, 80, 'el editor no lo recuerda');
      const es = cajas('.lb-tray .lb-tph'); ok(es.every(x => Math.abs(x.width - 115) < 0.6), 'el editor no lo aplica: ' + json(es.map(x => x.width)));
      M.libre.cerrar();
    } finally { if (M.libre.abierto()) M.libre.cerrar(); sinTam(); }
  });

  prueba('T5', 'Doble clic en la barra vuelve al centro, en la mesa y en el editor; tocar la barra no suelta lo elegido (D-091)', async () => {
    const { ids } = await bandejaTam();
    try {
      conCmd(titem(ids[3])); conCmd(titem(ids[4]));
      aTam(barra(), 10);
      barra().querySelector('input').dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
      igual(M._in.trayLote().files, [ids[3], ids[4]], 'la barra soltó lo elegido');
      dobleClic(barra());
      igual([+barra().querySelector('input').value, W.localStorage.getItem(LS_TAM), tw(), q('.tray').classList.contains('tam-on')], [50, '50', '', false], 'el doble clic no vuelve al centro');
      igual(columnas(), Math.floor((q('.tray .tgrid').clientWidth + 6) / 98), 'las columnas no son las de siempre');
      igual(M._in.trayLote().files, [ids[3], ids[4]], 'el doble clic soltó lo elegido');
      M._in.traySoltar();
      await editorConBandeja();
      aTam(barraEd(), 90); dobleClic(barraEd());
      igual([+barraEd().querySelector('input').value, W.localStorage.getItem(LS_TAM_ED)], [50, '50'], 'el doble clic del editor no vuelve al centro');
      ok(cajas('.lb-tray .lb-tph').every(x => Math.abs(x.width - 72) < 0.6), 'el editor no vuelve a 72 px');
      M.libre.cerrar();
    } finally { if (M.libre.abierto()) M.libre.cerrar(); sinTam(); }
  });

  prueba('T6', 'En los dos extremos funcionan el clic con ← →, ⌘+clic, arrastrar a casilla, carpeta y pestaña, ⌘Z y soltar del ordenador, en la mesa y en el editor (D-091)', async () => {
    const enEl = (el, fy = 0.5) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + Math.min(r.height * fy, 30)]; };
    const arrastrar = (de, a) => {                   // con el ratón, de una foto de la bandeja a un punto de la mesa
      const [x0, y0] = enEl(de); puntero('pointerdown', de, x0, y0);
      puntero('pointermove', D, x0 + 8, y0 + 8); puntero('pointermove', D, a[0], a[1]); puntero('pointerup', D, a[0], a[1]);
    };
    const soltarArchivo = async (en, nombre) => { const dt = new W.DataTransfer(); dt.items.add(await foto(nombre, 900, 1200)); en.dispatchEvent(new W.DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); };
    const conNombre = (fs, n) => fs.some(x => M.files[x] && M.files[x].name === n);
    try {
      for (const v of [0, 100]) {
        // ---- la mesa ----
        const { ids, c: k } = await bandejaTam(), f = ids.slice(2, -1);
        aTam(barra(), v); q('.tray').scrollTop = 0;
        ok(v ? columnas() === 3 : tw() === '46px', `la bandeja no está en ${v}`);
        titem(f[0]).click();
        await hasta(() => dialogo() && dialogo().dataset.dlg === 'trayview', 2000, `en ${v}, la foto en grande`);
        const n0 = dialogo().dataset.file; tecla('ArrowRight'); await espera(30);
        ok(dialogo().dataset.file !== n0, `en ${v}, → no pasa a la siguiente`);
        tecla('ArrowLeft'); await espera(30); igual(dialogo().dataset.file, n0, `en ${v}, ← no vuelve`);
        M._in.closeDetail();
        conCmd(titem(f[1])); conCmd(titem(f[2])); conCmd(tile('historias'));
        igual(M._in.trayLote(), { files: [f[1], f[2]], carpetas: ['historias'] }, `en ${v}, ⌘+clic`);
        M._in.traySoltar();
        conCmd(titem(f[1])); conCmd(titem(f[2]));
        arrastrar(titem(f[1]), enEl(tile(k.id), 0.2));
        await hasta(() => carp(k.id).files.includes(f[1]) && carp(k.id).files.includes(f[2]), 3000, `en ${v}, arrastrar las elegidas a la carpeta`);
        M._test.undo(); await hasta(() => !carp(k.id).files.includes(f[1]) && !carp(k.id).files.includes(f[2]), 2000, `en ${v}, ⌘Z`);
        M._in.traySoltar();
        arrastrar(titem(f[3]), enEl(celda('r2')));
        await hasta(() => slot('r2').photos.includes(f[3]), 3000, `en ${v}, arrastrar a la casilla`);
        M._in.pestNueva(k.id); M._in.pestIr('fija'); M._in.renderTray();
        arrastrar(titem(f[4]), enEl(q('.cptab:not(.fija) button')));
        await hasta(() => carp(k.id).files.includes(f[4]), 3000, `en ${v}, arrastrar a la pestaña`);
        await soltarArchivo(q('.tray .tgrid'), `t6-${v}a.jpg`);
        await hasta(() => conNombre(M._in.bandejaVista({ carpeta: null }).map(x => x.f), `t6-${v}a.jpg`), 4000, `en ${v}, soltar del ordenador en la bandeja`);
        await soltarArchivo(tile(k.id), `t6-${v}b.jpg`);
        await hasta(() => conNombre(carp(k.id).files, `t6-${v}b.jpg`), 4000, `en ${v}, soltar del ordenador en la carpeta`);
        M._in.clearToasts(); sinTam();
        // ---- el editor ----
        const [a, b, e3, e4] = await conHuecos([HV('v1'), HV('v2', 0.5)], [V(`t6${v}a.jpg`), V(`t6${v}b.jpg`), V(`t6${v}c.jpg`), V(`t6${v}d.jpg`)]);
        const cid = M.crearCarpeta('Carpeta E').id;
        await hasta(() => visto(barraEd()), 2000, `en ${v}, la barra del editor`);
        aTam(barraEd(), v); await dibujado();
        ok(Math.abs(miniatura(a).getBoundingClientRect().width - (v ? 144 : 36)) < 0.6, `el editor no está en ${v}`);
        conMeta(a); conMeta(b);
        igual(elegidas(), [a, b], `en ${v}, ⌘+clic en el editor`);
        arrastrarDeBandeja(a, 0.2, 0.5);
        await hasta(() => (enCapa('v1', a) || enCapa('v2', a)) && (enCapa('v1', b) || enCapa('v2', b)), 4000, `en ${v}, las dos elegidas a sus huecos`);
        miniatura(e3).click();
        await hasta(() => compDe(1).els.some(x => x.src === e3), 4000, `en ${v}, clic: a la diapositiva`);
        await hasta(() => miniatura(e4) && ed().el.querySelector(`.lb-tcarp[data-id="${cid}"]`), 2000, `en ${v}, la carpeta en el cajón`);
        { const m = miniatura(e4), r = m.getBoundingClientRect(), [x1, y1] = enEl(ed().el.querySelector(`.lb-tcarp[data-id="${cid}"]`));
          puntero('pointerdown', m, r.left + 5, r.top + 5); puntero('pointermove', D, x1, y1); puntero('pointerup', D, x1, y1); }
        await hasta(() => carp(cid).files.includes(e4), 3000, `en ${v}, arrastrar a una carpeta del cajón`);
        await soltarArchivo(ed().el.querySelector('.lb-trs'), `t6-${v}c.jpg`);
        await hasta(() => [...ed().el.querySelectorAll('.lb-tph')].some(x => M.files[x.dataset.f] && M.files[x.dataset.f].name === `t6-${v}c.jpg`), 4000, `en ${v}, soltar del ordenador en la bandeja del editor`);
        M.libre.cerrar(); M._in.clearToasts(); sinTam();
      }
    } finally { if (M.libre.abierto()) M.libre.cerrar(); sinTam(); }
  });

  prueba('T7', 'Con la ventana a 720 px o menos no hay barra y la tira sigue de 48 × 64, aunque haya un tamaño guardado; la rueda la sigue desplazando (D-091)', async () => {
    await bandejaTam(30);
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      aTam(barra(), 0); await editorConBandeja(); aTam(barraEd(), 100); M.libre.cerrar();
      fr.style.width = '700px';
      await hasta(() => W.innerWidth <= 720 && !visto(barra()) && !tw(), 3000, 'sin barra en la ventana estrecha');
      const cs = cajas('.tray .tgrid > *'); ok(cs.every(b => Math.abs(b.width - 48) < 0.6 && Math.abs(b.height - 64) < 0.6), 'la tira no es de 48 × 64: ' + json(cs.map(b => [b.width, b.height])));
      ok(visto(q('.tray .titem .tname')), 'la tira perdió el nombre');
      const tb = q('.tray .tbody'), x0 = tb.scrollLeft, r = tb.getBoundingClientRect();
      rueda(tb, r.left + 20, r.top + 20, 120); ok(tb.scrollLeft > x0, 'la rueda no desplaza la tira');
      await editorConBandeja();
      await hasta(() => !visto(barraEd()), 2000, 'sin barra en el editor estrecho');
      ok(cajas('.lb-tray .lb-tph').every(x => Math.abs(x.width - 72) < 0.6), 'el editor estrecho no usa 72 px');
      M.libre.cerrar();
      fr.style.width = w0;
      await hasta(() => visto(barra()) && tw() === '46px', 3000, 'la barra y el tamaño al volver a ensanchar');
    } finally { fr.style.width = w0; if (M.libre.abierto()) M.libre.cerrar(); sinTam(); }
  });

  // ---------- el pellizco sobre la bandeja mueve su barra (D-118) ----------
  // Chrome y la app: rueda con ctrlKey; Safari: gesturestart / gesturechange / gestureend con su scale
  const pellizco = (en, dy, x, y) => { const r = en.getBoundingClientRect(); return rueda(en, x ?? r.left + r.width / 2, y ?? r.top + r.height / 2, dy, { ctrl: true }); };
  function gesto(en, tipo, scale, x, y) {
    const e = new W.UIEvent(tipo, { bubbles: true, cancelable: true });
    Object.defineProperties(e, { scale: { value: scale }, clientX: { value: x }, clientY: { value: y } });
    en.dispatchEvent(e); return e;
  }
  // una foto de la bandeja de la mesa que se ve entera en el centro de su vista
  function fotoEnMedio() {
    const t = q('.tray'), r = t.getBoundingClientRect(), y = (r.top + r.bottom) / 2;
    return qa('.tray .tgrid > .titem').find(e => { const b = e.getBoundingClientRect(); return b.top < y && b.bottom > y && b.left > r.left; });
  }

  prueba('T8', 'Mesa: el pellizco sobre la bandeja mueve su barra, con sus tramos y lo guardado, y la foto bajo el puntero se queda a su altura; también con «Historias»; fuera de la bandeja no cambia nada (D-118)', async () => {
    await bandejaTam(60);
    try {
      const t = q('.tray'); t.scrollTop = Math.round((t.scrollHeight - t.clientHeight) / 2);
      for (const hv of [false, true]) {
        if (hv) { q('.hvsw [data-v="1"]').click(); await hasta(() => q('section.hv'), 3000, 'la vista «Historias»'); aTam(barra(), 50); t.scrollTop = Math.round((t.scrollHeight - t.clientHeight) / 2); }
        const f = fotoEnMedio(); ok(f, 'ninguna foto en el centro de la bandeja');
        const r0 = f.getBoundingClientRect(), x = r0.left + r0.width * 0.3, y = r0.top + r0.height * 0.6, fy = (y - r0.top) / r0.height;
        let e = null; for (let i = 0; i < 6; i++) e = pellizco(f, -12, x, y);
        ok(e.defaultPrevented, 'el pellizco sobre la bandeja haría zoom de la página');
        const v = +barra().querySelector('input').value;
        ok(v > 50 && W.localStorage.getItem(LS_TAM) === String(v), `la barra no se movió con el pellizco (${v}, ${W.localStorage.getItem(LS_TAM)})`);
        const r1 = f.getBoundingClientRect();
        ok(Math.abs(r1.top + fy * r1.height - y) < 1.5, `la foto bajo el puntero se movió ${Math.round(r1.top + fy * r1.height - y)} px en vertical`);
        const conP = tw(); aTam(barra(), v); igual(tw(), conP, 'el pellizco no da el mismo tamaño que la barra');
        for (let i = 0; i < 30; i++) pellizco(fotoEnMedio() || f, 15);
        const v2 = +barra().querySelector('input').value; ok(v2 < 50 && tw() && parseFloat(tw()) < 92, `cerrar los dedos no achica (${v2}, ${tw()})`);
        for (let i = 0; i < 80; i++) pellizco(q('.tray .tgrid > .titem'), 40);
        igual(+barra().querySelector('input').value, 0, 'no se para en el extremo izquierdo'); igual(tw(), '46px', 'el extremo izquierdo no es 46 px');
        aTam(barra(), 50);
      }
      q('.hvsw [data-v="0"]').click();
      const c = q('.feed .grid .cell'), e = pellizco(c, -60);
      igual(+barra().querySelector('input').value, 50, 'un pellizco sobre la cuadrícula movió la barra'); ok(!e.defaultPrevented, 'fuera de la bandeja el pellizco ya no es del navegador');
      const ru = rueda(q('.tray .tgrid > .titem'), 10, 10, 120); ok(!ru.defaultPrevented && !tw(), 'la rueda sin pellizco cambió el tamaño');
      aTam(barra(), 80); pellizco(q('.tray .tgrid > .titem'), -1); ok(+barra().querySelector('input').value >= 80, 'el pellizco no sigue desde donde se dejó la barra');
    } finally { if (q('section.hv')) q('.hvsw [data-v="0"]').click(); sinTam(); }
  });

  prueba('T9', 'Editor: el pellizco sobre su bandeja mueve su barra y la foto bajo el puntero no se mueve; sobre el área gris sigue siendo el zoom del editor; se guarda aparte de la mesa (D-118, D-031)', async () => {
    await bandejaTam(40);
    try {
      await editorConBandeja();
      const tr = ed().el.querySelector('.lb-trs'); tr.scrollLeft = Math.round((tr.scrollWidth - tr.clientWidth) / 2);
      const rr = tr.getBoundingClientRect(), f = [...tr.querySelectorAll('.lb-tph')].find(e => { const b = e.getBoundingClientRect(); return b.left > rr.left + rr.width * 0.4 && b.right < rr.right; });
      ok(f, 'ninguna foto en el centro de la tira');
      const r0 = f.getBoundingClientRect(), x = r0.left + r0.width * 0.7, y = r0.top + r0.height / 2, fx = (x - r0.left) / r0.width, z0 = ed().zoom;
      let e = null; for (let i = 0; i < 6; i++) e = pellizco(f, -12, x, y);
      ok(e.defaultPrevented, 'el pellizco sobre la bandeja del editor haría zoom de la página');
      const v = +barraEd().querySelector('input').value;
      ok(v > 50 && W.localStorage.getItem(LS_TAM_ED) === String(v) && W.localStorage.getItem(LS_TAM) == null, `la barra del editor no se movió sola (${v})`);
      const r1 = f.getBoundingClientRect();
      ok(Math.abs(r1.left + fx * r1.width - x) < 1.5, `la foto bajo el puntero se movió ${Math.round(r1.left + fx * r1.width - x)} px en horizontal`);
      igual(ed().zoom, z0, 'el pellizco en la bandeja cambió el zoom del editor');
      const px = parseFloat(ed().el.querySelector('.lb-tray').style.getPropertyValue('--tw')); aTam(barraEd(), v);
      igual(parseFloat(ed().el.querySelector('.lb-tray').style.getPropertyValue('--tw')), px, 'el pellizco no da el mismo tamaño que la barra');
      const [gx, gy] = enGris(); pellizco(gris(), -40, gx, gy);
      ok(ed().zoom > z0 && +barraEd().querySelector('input').value === v, 'sobre el área gris el pellizco no es el zoom del editor');
      M.libre.cerrar();
    } finally { if (M.libre.abierto()) M.libre.cerrar(); sinTam(); }
  });

  prueba('T10', 'Safari: gesturestart y gesturechange sobre la bandeja mueven su barra, en la mesa y en el editor, sin zoom de la página; en el editor, sobre la diapositiva siguen haciendo su zoom (D-118)', async () => {
    await bandejaTam(30);
    try {
      const f = q('.tray .tgrid > .titem'), r = f.getBoundingClientRect(), x = r.left + 10, y = r.top + 10;
      const es = [gesto(f, 'gesturestart', 1, x, y), gesto(f, 'gesturechange', 1.4, x, y), gesto(f, 'gesturechange', 1.8, x, y), gesto(f, 'gestureend', 1.8, x, y)];
      ok(es.every(e => e.defaultPrevented), 'un gesto sobre la bandeja haría zoom de la página');
      const v = +barra().querySelector('input').value; ok(v > 50 && W.localStorage.getItem(LS_TAM) === String(v), 'el gesto no movió la barra de la mesa: ' + v);
      gesto(f, 'gesturestart', 1, x, y); gesto(f, 'gesturechange', 0.5, x, y); gesto(f, 'gestureend', 0.5, x, y);
      ok(+barra().querySelector('input').value < v, 'cerrar los dedos no achica en la mesa');
      await editorConBandeja();
      const g = ed().el.querySelector('.lb-tph'), b = g.getBoundingClientRect(), z0 = ed().zoom;
      gesto(g, 'gesturestart', 1, b.left + 5, b.top + 5); gesto(g, 'gesturechange', 1.6, b.left + 5, b.top + 5); gesto(g, 'gestureend', 1.6, b.left + 5, b.top + 5);
      ok(+barraEd().querySelector('input').value > 50 && ed().zoom === z0, 'el gesto no movió la barra del editor o cambió su zoom');
      const [gx, gy] = enGris(); gesto(gris(), 'gesturestart', 1, gx, gy); gesto(gris(), 'gesturechange', 1.5, gx, gy); gesto(gris(), 'gestureend', 1.5, gx, gy);
      ok(ed().zoom > z0, 'el gesto sobre el área gris ya no es el zoom del editor');
      M.libre.cerrar();
    } finally { if (M.libre.abierto()) M.libre.cerrar(); sinTam(); }
  });

  prueba('T11', 'Con la ventana a 720 px o menos el pellizco no hace nada en la bandeja, tampoco zoom de la página, en la mesa y en el editor (D-118)', async () => {
    await bandejaTam(30);
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      fr.style.width = '700px';
      await hasta(() => W.innerWidth <= 720 && !visto(barra()), 3000, 'sin barra en la ventana estrecha');
      const f = q('.tray .tgrid > .titem'), r = f.getBoundingClientRect();
      const e = pellizco(f, -60), g = [gesto(f, 'gesturestart', 1, r.left + 5, r.top + 5), gesto(f, 'gesturechange', 2, r.left + 5, r.top + 5)];
      ok(e.defaultPrevented && g.every(x => x.defaultPrevented), 'en la ventana estrecha el pellizco haría zoom de la página');
      ok(W.localStorage.getItem(LS_TAM) == null && !tw(), 'en la ventana estrecha el pellizco cambió el tamaño');
      gesto(f, 'gestureend', 2, r.left + 5, r.top + 5);
      await editorConBandeja();
      const h = ed().el.querySelector('.lb-tph'); pellizco(h, -60);
      ok(W.localStorage.getItem(LS_TAM_ED) == null && !ed().el.querySelector('.lb-tray').classList.contains('tam-on'), 'en el editor estrecho el pellizco cambió el tamaño');
      M.libre.cerrar();
    } finally { fr.style.width = w0; if (M.libre.abierto()) M.libre.cerrar(); sinTam(); }
  });

  // =====================================================================================================
  // Pestañas a la vista, cada carpeta donde se dejó y pestañas en el orden que se quiera (D-092)
  // =====================================================================================================
  // una bandeja larga: 90 fotos en la raíz (más de 80: miniaturas perezosas), «Uno» con 40 y su «Hija» con 30, «Dos» con 40
  // y «Tres» con 4; una pestaña para cada una de las tres, la fija en uso y en la raíz
  async function bandejaLarga() {
    W.localStorage.removeItem(LS_TAM); W.localStorage.removeItem(LS_TAM_ED);
    await tablero([pub(1, 'Carrusel'), pub(2), pub(3)]);
    const mk = async (pre, n) => { const fs = []; for (let i = 0; i < n; i++) fs.push(await foto(`${pre}${i}.jpg`, 240, 300, `hsl(${(i * 47) % 360} 40% 45%)`)); const ids = await M.addFiles(fs); ok(ids.length === n, 'no entraron las fotos ' + pre); return ids; };
    const raiz = await mk('k-r', 90), fu = await mk('k-u', 40), fh = await mk('k-h', 30), fd = await mk('k-d', 40), ft = await mk('k-t', 4);
    const uno = M.crearCarpeta('Uno'), dos = M.crearCarpeta('Dos'), tres = M.crearCarpeta('Tres'), hija = M.crearCarpeta('Hija', uno.id);
    M._in.trayMover({ files: fu }, uno.id, null); M._in.trayMover({ files: fh }, hija.id, null); M._in.trayMover({ files: fd }, dos.id, null); M._in.trayMover({ files: ft }, tres.id, null);
    M._in.trayAbrir(null); M._in.pestNueva(uno.id); M._in.pestNueva(dos.id); M._in.pestNueva(tres.id); M._in.pestIr('fija');
    await M.flush(); M._in.clearToasts();
    if (M._test.olvidarDonde) M._test.olvidarDonde();
    q('.tray').scrollTop = 0;
    return { raiz, fu, fh, fd, ft, uno, dos, tres, hija };
  }
  const navK = () => q('.tray .cpnav'), bordeK = () => navK().getBoundingClientRect().bottom;
  const idK = t => t ? (t.dataset.file ? 'f:' + t.dataset.file : 'c:' + t.dataset.id) : null;
  const tileK = id => id.startsWith('f:') ? titem(id.slice(2)) : tile(id.slice(2));
  // la primera foto o carpeta a la vista bajo lo fijo (más de media por debajo de las pestañas y la ruta), como la recuerda la mesa
  const primeraK = () => qa('.tray .tgrid > *').find(t => { const r = t.getBoundingClientRect(); return r.top + r.height / 2 > bordeK(); });
  // la bandeja de la mesa deslizada hasta la foto f, con un tercio de ella tapado por lo fijo
  function aFotoK(f) { const r = titem(f).getBoundingClientRect(); q('.tray').scrollTop += r.top - bordeK() + r.height / 3; }
  const pulsarPest = n => { const b = qa('.tray .cptab button[data-act="cp-pest"]').find(x => x.textContent === n); ok(b, 'no está la pestaña ' + n); b.click(); };
  // de vuelta en una carpeta: la recordada en la primera fila a la vista, justo bajo lo fijo, sin quedar tapada
  function dondeK(id, que) {
    const t = tileK(id); ok(t, `${que}: la recordada no está`);
    cerca(t.getBoundingClientRect().top, bordeK(), 1.5, `${que}: la recordada no queda justo bajo lo fijo`);
    igual(primeraK().getBoundingClientRect().top, t.getBoundingClientRect().top, `${que}: la recordada no está en la primera fila a la vista`);
  }
  const tabK = (n, en = D) => [...en.querySelectorAll('.cptab')].find(t => t.querySelector('button').textContent === n);
  const mitadK = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  // con el ratón: la pestaña n hasta el sitio de la pestaña a, a su izquierda (su borde izquierdo 4 px antes del de a), o el
  // puntero hasta x, en la mesa o en el editor; al soltar, el clic que daría el navegador en lo que quede debajo (dónde: la
  // pestaña en su sitio nuevo o la fila)
  function llevarK(n, a, { soltar = true, x, en = D, clic = 'pestana' } = {}) {
    const b = tabK(n, en).querySelector('button'), [x0, y0] = mitadK(b), x1 = a ? x0 + tabK(a, en).getBoundingClientRect().left - tabK(n, en).getBoundingClientRect().left - 4 : x;
    puntero('pointerdown', b, x0, y0);
    for (let i = 1; i <= 6; i++) puntero('pointermove', D, x0 + (x1 - x0) * i / 6, y0 + 1);
    if (!soltar) return () => llevarK.soltar(n, x1, y0, en, clic);
    llevarK.soltar(n, x1, y0, en, clic);
  }
  llevarK.soltar = (n, x, y, en, clic) => {
    puntero('pointerup', D, x, y + 1);
    const t = clic === 'pestana' ? tabK(n, en).querySelector('button') : en.querySelector('.cpfila, .lb-trh');
    t.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
  };
  async function dondeYa(id, que) { try { await hasta(() => { try { dondeK(id, que); return true; } catch (e) { return false; } }, 2000); } catch (e) { dondeK(id, que); } }
  const txK = n => parseFloat((tabK(n).style.transform.match(/-?[\d.]+/) || [0])[0]);
  const lsK = () => JSON.parse(W.localStorage.getItem('mesa-pestanas:' + CLIENTE));

  prueba('K1', 'Al deslizar la bandeja, las pestañas y la ruta se quedan pegadas bajo su cabecera, con fondo opaco, también con «Historias» y con el calendario abierto o plegado; a 720 px o menos y en el editor siguen como estaban (D-092)', async () => {
    const k = await bandejaLarga(), fr = $('mesa'), w0 = fr.style.width, plegar = () => q('.side > .cal [data-cal="fold"]').click();
    const pegadas = que => {
      const t = q('.tray'), h = q('.trayhead').getBoundingClientRect(), n = navK().getBoundingClientRect();
      ok(t.scrollTop > 150, `${que}: la bandeja no se desliza (${t.scrollTop})`);
      cerca(h.top, t.getBoundingClientRect().top, 1, `${que}: la cabecera no sigue arriba`);
      cerca(n.top, h.bottom, 1, `${que}: las pestañas no están pegadas bajo la cabecera`);
      ok(qa('.tray .cptab, .tray .cpvolver').every(x => { const r = x.getBoundingClientRect(); return r.top >= h.bottom - 0.5 && r.bottom <= n.bottom + 0.5; }), `${que}: una pestaña o ← no se ve`);
      const bg = W.getComputedStyle(navK()).backgroundColor; ok(bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent', `${que}: su fondo no es opaco (${bg})`);
      const e = D.elementFromPoint(n.left + n.width / 2, n.bottom - 2); ok(e && navK().contains(e), `${que}: una foto asoma por encima de las pestañas`);
    };
    try {
      q('.tray').scrollTop = 1e5; pegadas('en la raíz');
      M._in.trayAbrir(k.uno.id); q('.tray').scrollTop = 1e5; pegadas('en «Uno», con ←');
      ok(navK().querySelector('.cpvolver') && !navK().querySelector('.cpruta'), 'en «Uno» no está ← o sigue la ruta en texto (D-151)');
      M.hs.ver(true); await espera(60); q('.tray').scrollTop = 1e5; pegadas('con «Historias»'); M.hs.ver(false); await espera(30);
      ok(visto(q('.side > .cal')), 'el calendario no sale');
      plegar(); await espera(60); q('.tray').scrollTop = 1e5; pegadas('con el calendario plegado o abierto');
      plegar(); await espera(60); q('.tray').scrollTop = 1e5; pegadas('con el calendario abierto o plegado');
      // a 720 px o menos, la tira: sus pestañas se ven y nada cambia
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha');
      igual([W.getComputedStyle(navK()).position, W.getComputedStyle(q('.trayhead')).position], ['static', 'static'], 'a 720 px o menos cambia la tira');
      ok(qa('.tray .cptab').length === 4 && qa('.tray .cptab').every(visto), 'a 720 px o menos no se ven las pestañas');
      fr.style.width = w0; await hasta(() => W.innerWidth > 720, 3000, 'la ventana ancha');
      // el editor: sus pestañas ya se ven, como estaban
      M._test.place('r1', k.raiz[0]); await editorConBandeja('r1');
      const et = [...ed().el.querySelectorAll('.lb-trt .cptab')];
      ok(et.length === 4 && et.every(visto), 'en el editor no se ven las pestañas');
      igual(W.getComputedStyle(ed().el.querySelector('.lb-trt')).position, 'static', 'en el editor cambian las pestañas');
      M.libre.cerrar();
    } finally { fr.style.width = w0; if (M.libre.abierto()) M.libre.cerrar(); if (M.hs.activo()) M.hs.ver(false); }
  });

  prueba('K2', 'Cada carpeta vuelve a donde se dejó, por su pestaña, con ← o por la ruta: su primera foto a la vista, justo bajo lo fijo; una no visitada empieza arriba, y la que se dejó arriba vuelve arriba (D-092)', async () => {
    const k = await bandejaLarga();
    aFotoK(k.raiz[45]); const r0 = idK(primeraK());
    ok(r0 && r0 !== idK(q('.tray .tgrid > *')), 'la raíz no quedó a media altura');
    pulsarPest('Uno'); igual(q('.tray').scrollTop, 0, '«Uno», sin visitar, no empieza arriba');
    aFotoK(k.fu[22]); const u0 = idK(primeraK());
    pulsarPest('Bandeja'); dondeK(r0, 'la raíz por su pestaña');
    pulsarPest('Uno'); dondeK(u0, '«Uno» por su pestaña');
    pulsarPest('Dos'); igual(q('.tray').scrollTop, 0, '«Dos», sin visitar, no empieza arriba');
    pulsarPest('Tres'); pulsarPest('Dos'); igual(q('.tray').scrollTop, 0, '«Dos», dejada arriba, no vuelve arriba');
    // en la fija: «Uno» (abierta también en otra pestaña: se recuerda por carpeta), «Hija», ← y la ruta
    pulsarPest('Bandeja'); tile(k.uno.id).click(); dondeK(u0, '«Uno» entrando desde la raíz');
    tile(k.hija.id).click(); igual(q('.tray').scrollTop, 0, '«Hija», sin visitar, no empieza arriba');
    aFotoK(k.fh[15]); const h0 = idK(primeraK());
    q('.tray .cpvolver').click(); dondeK(u0, '«Uno» con ←');
    tile(k.hija.id).click(); dondeK(h0, '«Hija» al volver a entrar');
    q('.tray .cpvolver').click(); dondeK(u0, '«Uno» con ← desde «Hija»');   // sin la ruta en texto, ← (D-151)
    q('.tray .cpvolver').click(); dondeK(r0, 'la raíz con ←');
    // la raíz otra vez arriba: vuelve arriba
    q('.tray').scrollTop = 0; pulsarPest('Uno'); pulsarPest('Bandeja'); igual(q('.tray').scrollTop, 0, 'la raíz, dejada arriba, no vuelve arriba');
  });

  prueba('K3', 'Lo recordado aguanta otro tamaño (D-091) y fotos que entran o salen; si la recordada ya no está (colocada, con «Sin usar»), vale la siguiente; las miniaturas perezosas de allí se cargan (D-075); por cliente y también al cambiar de mes (D-092)', async () => {
    const k = await bandejaLarga();
    try {
      aFotoK(k.raiz[45]); let r0 = idK(primeraK());
      pulsarPest('Dos'); aTam(barra(), 100);
      pulsarPest('Bandeja'); dondeK(r0, 'con otro tamaño');
      await hasta(() => tileK(r0).querySelector('img').getAttribute('src'), 3000, 'la miniatura de la recordada');
      ok(qa('.tray .tgrid img[src]').length < 90, 'se cargaron todas las miniaturas: ya no son perezosas');
      aTam(barra(), 0); aFotoK(k.raiz[45]); r0 = idK(primeraK());
      pulsarPest('Dos');
      M._test.removeFile(k.raiz[2]); M._test.removeFile(k.raiz[3]);   // salen dos de antes
      M._in.trayMover({ files: [k.fd[0], k.fd[1]] }, null, k.dos.id);  // y entran dos en la raíz
      M._in.clearToasts();
      pulsarPest('Bandeja'); dondeK(r0, 'con fotos que entran y salen');
      const lista = qa('.tray .tgrid > *').map(idK), sig = lista[lista.indexOf(r0) + 1];
      pulsarPest('Dos'); M._test.place('r2', r0.slice(2)); pulsarPest('Bandeja');
      ok(!tileK(r0), 'la colocada sigue en «Sin usar»'); dondeK(sig, 'sin la recordada');
      // por cliente: el otro empieza arriba y el primero vuelve donde estaba, también tras abrir otro mes
      const clave = `${CLIENTE}-${MES}`;
      await M.flush();
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(1)], past: [], force: true });
      await M.addFiles(await Promise.all(Array.from({ length: 40 }, (_, i) => foto(`k3-b${i}.jpg`, 240, 300))));
      await hasta(() => qa('.tray .tgrid .titem').length >= 40, 3000, 'las fotos del otro cliente');
      igual(q('.tray').scrollTop, 0, 'otro cliente no empieza arriba');
      q('.tray').scrollTop = 200;
      await M.open(clave); await dondeYa(sig, 'al volver al cliente');
      await M.init({ client: CLIENTE, month: '2026-12', slots: [pub(9, 'Foto', 9, '2026-12')], past: [], force: true });
      await dondeYa(sig, 'en otro mes del cliente');
      await M.open(clave); await dondeYa(sig, 'de vuelta en el mes');
    } finally { sinTam(); }
  });

  prueba('K4', 'En la tira de 720 px o menos y en la del editor, cada carpeta vuelve a donde se dejó en horizontal, cada tira aparte y aparte de la mesa (D-092)', async () => {
    const k = await bandejaLarga(), fr = $('mesa'), w0 = fr.style.width;
    const izq = sc => sc.getBoundingClientRect().left + parseFloat(W.getComputedStyle(sc).paddingLeft);
    const primeraX = (sc, sel) => [...sc.querySelectorAll(sel)].find(t => { const r = t.getBoundingClientRect(); return r.left + r.width / 2 > izq(sc); });
    const aFotoX = (sc, t) => { const r = t.getBoundingClientRect(); sc.scrollLeft += r.left - izq(sc) + r.width / 3; };
    const dondeX = (sc, t, que) => { ok(t, `${que}: la recordada no está`); cerca(t.getBoundingClientRect().left, izq(sc), 1.5, `${que}: la recordada no queda a la izquierda de la tira`); };
    try {
      M._test.place('r1', k.raiz[0]);
      aFotoK(k.raiz[45]); const v0 = idK(primeraK());
      pulsarPest('Uno'); pulsarPest('Bandeja'); dondeK(v0, 'la mesa');
      // la tira estrecha
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720 && W.getComputedStyle(navK()).position === 'static', 3000, 'la tira estrecha');
      const tb = q('.tray .tbody');
      aFotoX(tb, titem(k.raiz[50])); const h0 = primeraX(tb, '.tgrid > *');
      pulsarPest('Uno'); igual(tb.scrollLeft, 0, 'en la tira, «Uno» sin visitar no empieza a la izquierda');
      aFotoX(tb, titem(k.fu[20])); const hu = idK(primeraX(tb, '.tgrid > *'));
      pulsarPest('Bandeja'); dondeX(tb, titem(h0.dataset.file), 'la tira, la raíz');
      pulsarPest('Uno'); dondeX(tb, tileK(hu), 'la tira, «Uno»');
      fr.style.width = w0; await hasta(() => W.innerWidth > 720 && W.getComputedStyle(navK()).position === 'sticky', 3000, 'la ventana ancha');
      pulsarPest('Bandeja'); dondeK(v0, 'la mesa, tras la tira');
      // el editor
      await editorConBandeja('r1');
      const ts = () => ed().el.querySelector('.lb-trs'), edPest = n => M._in.pestLista().find(p => p.nombre === n).id;
      const fotoE = f => ed().el.querySelector(`.lb-trs [data-f="${f}"]`);
      igual(ts().scrollLeft, 0, 'el editor, sin visitar, no empieza a la izquierda');
      aFotoX(ts(), fotoE(k.raiz[30])); const e0 = primeraX(ts(), '.lb-tph, .lb-tcarp').dataset.f;
      accion('tr-pest', { id: edPest('Uno') }); igual(ts().scrollLeft, 0, 'el editor, «Uno» sin visitar no empieza a la izquierda');
      aFotoX(ts(), fotoE(k.fu[25])); const eu = primeraX(ts(), '.lb-tph, .lb-tcarp').dataset.f;
      accion('tr-pest', { id: 'fija' }); dondeX(ts(), fotoE(e0), 'el editor, la raíz');
      accion('tr-pest', { id: edPest('Uno') }); dondeX(ts(), fotoE(eu), 'el editor, «Uno»');
      accion('bandeja'); accion('bandeja'); dondeX(ts(), fotoE(eu), 'el editor, al cerrar y abrir su bandeja');
      M.libre.cerrar(); await editorConBandeja('r1'); dondeX(ts(), fotoE(eu), 'el editor, al volver a abrirlo');
      M.libre.cerrar();
      pulsarPest('Bandeja'); dondeK(v0, 'la mesa, tras el editor');
    } finally { fr.style.width = w0; if (M.libre.abierto()) M.libre.cerrar(); }
  });

  prueba('K5', 'Las pestañas se ordenan arrastrándolas: las demás se apartan y queda donde se suelta; «Bandeja» va siempre la primera y no se arrastra; el orden se guarda como siempre y es el mismo en el editor, donde también se ordena; un clic sin mover cambia de pestaña y la × cierra y pasa a la de su izquierda en el orden nuevo; no es un paso de ⌘Z ni toca el tablero (D-092)', async () => {
    const k = await bandejaLarga(), clave = `${CLIENTE}-${MES}`;
    M._test.place('r1', k.raiz[0]); await M.flush();   // para abrir el editor más abajo
    const sin = r => json(Object.assign({}, r, { savedAt: 0, at: 0 }));   // sin la hora de guardado
    const bd0 = sin(await M._in.idbGet('bandejas', CLIENTE)), tb0 = sin(await M._in.idbGet('boards', clave)), h0 = json(M._test.hist());
    const ls0 = Object.keys(W.localStorage).filter(x => x !== 'mesa-pestanas:' + CLIENTE).sort();
    igual(tabsTxt(), ['*Bandeja', 'Uno', 'Dos', 'Tres'], 'de entrada');
    // «Tres» hasta «Uno»: mientras va, «Uno» y «Dos» se apartan lo que mide «Tres»
    const soltar = llevarK('Tres', 'Uno', { soltar: false }), w3 = tabK('Tres').getBoundingClientRect().width;
    ok(tabK('Tres').classList.contains('arrastrada') && txK('Tres') < 0, 'la pestaña no va con el ratón');
    cerca(txK('Uno'), w3 + 4, 1, '«Uno» no se aparta'); cerca(txK('Dos'), w3 + 4, 1, '«Dos» no se aparta'); igual(txK('Bandeja'), 0, '«Bandeja» se mueve');
    igual(tabsTxt(), ['*Bandeja', 'Uno', 'Dos', 'Tres'], 'el orden cambia antes de soltar');
    soltar();
    igual(tabsTxt(), ['*Bandeja', 'Tres', 'Uno', 'Dos'], 'no queda donde se suelta (o el clic del final cambió de pestaña)');
    ok(!qa('.tray .cptab').some(t => t.style.transform || t.classList.contains('arrastrada')), 'quedan pestañas apartadas');
    // guardado donde siempre y con el mismo formato
    const d = lsK(); igual(Object.keys(d), ['tabs', 'act'], 'otro formato'); igual(d.tabs.map(t => Object.keys(t)), [['id', 'carpeta'], ['id', 'carpeta'], ['id', 'carpeta'], ['id', 'carpeta']], 'otro formato en las pestañas');
    igual(d.tabs.map(t => t.carpeta), [null, k.tres.id, k.uno.id, k.dos.id], 'no se guarda el orden');
    // antes de «Bandeja» no se puede: queda la segunda
    llevarK('Dos', null, { x: tabK('Bandeja').getBoundingClientRect().left - 30 });
    igual(tabsTxt(), ['*Bandeja', 'Dos', 'Tres', 'Uno'], 'antes de la fija');
    // la fija no se arrastra
    llevarK('Bandeja', 'Uno'); igual(tabsTxt(), ['*Bandeja', 'Dos', 'Tres', 'Uno'], 'la fija se arrastra');
    // un clic sin mover (y con menos de 5 px) cambia de pestaña
    { const b = tabK('Uno').querySelector('button'), [x, y] = mitadK(b); puntero('pointerdown', b, x, y); puntero('pointermove', D, x + 3, y); puntero('pointerup', D, x + 3, y); b.click(); }
    igual(tabsTxt(), ['Bandeja', 'Dos', 'Tres', '*Uno'], 'un clic sin mover no cambia de pestaña');
    // la ×: no arrastra y cierra; pasa a la de su izquierda en el orden nuevo
    { const x = tabK('Uno').querySelector('.cpx'), [x0, y0] = mitadK(x); puntero('pointerdown', x, x0, y0); puntero('pointermove', D, x0 - 60, y0); puntero('pointerup', D, x0 - 60, y0); ok(!tabK('Uno').style.transform, 'la × arrastra'); x.click(); }
    igual(tabsTxt(), ['Bandeja', 'Dos', '*Tres'], 'la × no pasa a la de su izquierda en el orden nuevo');
    M._in.pestNueva(k.uno.id); igual(tabsTxt(), ['Bandeja', 'Dos', 'Tres', '*Uno'], 'otra vez «Uno»');
    llevarK('Uno', 'Dos'); igual(tabsTxt(), ['Bandeja', '*Uno', 'Dos', 'Tres'], 'otra vez a la segunda');
    // «Abrir en una pestaña nueva» con la carpeta ya abierta va a esa pestaña
    M._in.pestIr('fija'); M._in.pestNueva(k.dos.id); igual(tabsTxt(), ['Bandeja', 'Uno', '*Dos', 'Tres'], 'una carpeta abierta abre otra pestaña');
    // el editor: el mismo orden, y se ordena igual
    await editorConBandeja('r1');
    const edTabs = () => [...ed().el.querySelectorAll('.lb-trt .cptab button[data-lb="tr-pest"]')].map(b => b.textContent);
    igual(edTabs(), ['Bandeja', 'Uno', 'Dos', 'Tres'], 'el editor tiene otro orden');
    const soltarE = llevarK('Tres', 'Uno', { soltar: false, en: ed().el });
    ok(tabK('Tres', ed().el).classList.contains('arrastrada'), 'en el editor la pestaña no va con el ratón');
    soltarE();
    igual([edTabs(), M._in.pestLista().map(p => p.nombre)], [['Bandeja', 'Tres', 'Uno', 'Dos'], ['Bandeja', 'Tres', 'Uno', 'Dos']], 'ordenar en el editor');
    igual(M._in.pestLista().find(p => p.activa).nombre, 'Dos', 'el clic del final cambió de pestaña en el editor');
    { const b = tabK('Uno', ed().el).querySelector('button'); b.click(); } igual(M._in.pestLista().find(p => p.activa).nombre, 'Uno', 'en el editor, un clic no cambia de pestaña');
    M.libre.cerrar();
    igual(qa('.tray .cptab button[data-act="cp-pest"]').map(b => b.textContent), ['Bandeja', 'Tres', 'Uno', 'Dos'], 'la mesa no sigue el orden del editor');
    // ni ⌘Z, ni el tablero, ni otras cosas del navegador
    igual(json(M._test.hist()), h0, 'ordenar es un paso de ⌘Z');
    await M.flush();
    igual(sin(await M._in.idbGet('bandejas', CLIENTE)), bd0, 'cambió la bandeja guardada');
    igual(sin(await M._in.idbGet('boards', clave)), tb0, 'cambió el tablero guardado');
    igual(Object.keys(W.localStorage).filter(x => x !== 'mesa-pestanas:' + CLIENTE).sort(), ls0, 'algo nuevo en el navegador');
    M._test.undo(); igual(M._in.pestLista().map(p => p.nombre), ['Bandeja', 'Tres', 'Uno', 'Dos'], '⌘Z deshace el orden');
  });

  prueba('K6', 'Arrastrar una pestaña no mueve fotos ni enciende destinos, la zona de soltar archivos ni las casillas, y no suelta lo elegido con ⌘+clic; con la bandeja deslizada, soltar fotos en una pestaña, en la ruta o en ← las mueve allí con su marco y sin desplazar la vista; la barra de tamaño sale igual (D-092, D-077, D-091)', async () => {
    const k = await bandejaLarga();
    const llevarFoto = async (f, a, que) => {      // con el ratón, de una foto de la bandeja a a: marco discontinuo y la vista quieta
      const t = titem(f), [x0, y0] = mitadK(t), [x1, y1] = mitadK(a), st = q('.tray').scrollTop;
      puntero('pointerdown', t, x0, y0); puntero('pointermove', D, x0 + 8, y0 + 8); puntero('pointermove', D, x1, y1);
      ok(a.classList.contains('over'), `${que}: sin su marco discontinuo`);
      await espera(500); puntero('pointermove', D, x1, y1 + 1);
      igual(q('.tray').scrollTop, st, `${que}: la bandeja se desliza mientras la foto está encima`);
      puntero('pointerup', D, x1, y1 + 1);
    };
    // ⌘+clic: dos fotos y una carpeta
    conCmd(titem(k.raiz[5])); conCmd(titem(k.raiz[6])); conCmd(tile(k.dos.id));
    const lote = M._in.trayLote(), c0 = json(M.board().carpetas), cell0 = json(M.board().slots.map(s => s.photos));
    igual(lote, { files: [k.raiz[5], k.raiz[6]], carpetas: [k.dos.id] }, '⌘+clic');
    const soltar = llevarK('Tres', 'Uno', { soltar: false, clic: 'fila' });
    ok(!qa('.over, .dragging').length && !q('.tray').classList.contains('over'), 'arrastrar una pestaña enciende algo: ' + qa('.over, .dragging').map(e => e.className).join(' · '));
    ok(!q('.pdghost') || !visto(q('.pdghost')), 'arrastrar una pestaña lleva una foto');
    soltar();
    igual(M._in.trayLote(), lote, 'arrastrar una pestaña suelta lo elegido');
    igual([json(M.board().carpetas), json(M.board().slots.map(s => s.photos))], [c0, cell0], 'arrastrar una pestaña mueve fotos');
    igual(tabsTxt(), ['*Bandeja', 'Tres', 'Uno', 'Dos'], 'el orden');
    M._in.traySoltar();
    // la barra de tamaño: igual arriba y deslizada
    const pos = () => { const b = barra(); return [b.hidden, ...['left', 'top', 'width'].map(p => Math.round(b.getBoundingClientRect()[p]))]; };
    q('.tray').scrollTop = 0; const b0 = pos(); q('.tray').scrollTop = 1e5;
    igual(pos(), b0, 'la barra de tamaño cambia al deslizar');
    ok(!b0[0], 'la barra de tamaño no sale');
    // soltar en una pestaña con la bandeja deslizada
    await llevarFoto(k.raiz[85], tabK('Dos'), 'en la pestaña');
    await hasta(() => M.board().carpetas.find(c => c.id === k.dos.id).files.includes(k.raiz[85]), 3000, 'soltada en la pestaña no se mueve');
    // en ←, dentro de «Hija» y de «Uno» (a la raíz), deslizada; sin la ruta en texto (D-151)
    M._in.trayAbrir(k.hija.id); q('.tray').scrollTop = 1e5; ok(q('.tray').scrollTop > 100, '«Hija» no se desliza');
    await llevarFoto(k.fh[28], q('.tray .cpvolver'), 'en ←');
    await hasta(() => M.board().carpetas.find(c => c.id === k.uno.id).files.includes(k.fh[28]), 3000, 'soltada en ← no se mueve');
    M._in.trayAbrir(k.uno.id); q('.tray').scrollTop = 1e5;
    await llevarFoto(k.fh[28], q('.tray .cpvolver'), 'en ←, a la raíz');
    await hasta(() => !M.board().carpetas.some(c => c.files.includes(k.fh[28])), 3000, 'soltada en ← de «Uno» no va a la raíz');
    M._in.clearToasts();
  });

  prueba('K7', 'Las pestañas guardadas antes cargan igual; borrar una carpeta cierra sus pestañas y la en uso pasa a la de su izquierda en el orden nuevo; nada se guarda en el navegador por deslizar (D-092, D-076)', async () => {
    const k = await bandejaLarga(), clave = `${CLIENTE}-${MES}`;
    // guardadas por una mesa de antes: el orden de la lista
    W.localStorage.setItem('mesa-pestanas:' + CLIENTE, json({ tabs: [{ id: 'fija', carpeta: null }, { id: 'b', carpeta: k.dos.id }, { id: 'a', carpeta: k.uno.id }, { id: 'c', carpeta: k.tres.id }], act: 'a' }));
    await M.open(clave);
    igual(tabsTxt(), ['Bandeja', 'Dos', '*Uno', 'Tres'], 'las guardadas antes');
    llevarK('Tres', 'Dos'); igual(tabsTxt(), ['Bandeja', 'Tres', 'Dos', '*Uno'], 'ordenar las de antes');
    // borrar la carpeta de la pestaña en uso: pasa a la de su izquierda
    const r = await M.borrarCarpeta(k.uno.id); ok(r && r.ok, json(r));
    igual(tabsTxt(), ['Bandeja', 'Tres', '*Dos'], 'borrar la carpeta en uso');
    igual(lsK().tabs.map(t => t.id), ['fija', 'c', 'b'], 'lo guardado');
    // deslizar y cambiar de carpeta no guarda nada en el navegador
    const otras = () => json(Object.keys(W.localStorage).filter(x => x !== 'mesa-pestanas:' + CLIENTE).sort().map(x => [x, W.localStorage.getItem(x)]));
    const ls0 = otras(), ss0 = json(Object.keys(W.sessionStorage).sort());
    pulsarPest('Bandeja'); aFotoK(k.raiz[45]); pulsarPest('Dos'); pulsarPest('Bandeja');
    igual(otras(), ls0, 'deslizar guarda algo en el navegador');
    igual([Object.keys(lsK()), lsK().tabs.map(t => t.id)], [['tabs', 'act'], ['fija', 'c', 'b']], 'las pestañas guardadas');
    igual(json(Object.keys(W.sessionStorage).sort()), ss0, 'deslizar guarda algo en la sesión');
  });

  prueba('K8', 'Con «Vista cliente» la bandeja no sale: si mientras tanto se abre otro mes, al quitarla vuelve a donde se dejó (D-092)', async () => {
    const k = await bandejaLarga(), plegado = W.localStorage.getItem('mesa-cal-plegado');
    const cli = on => { const t = q('.clientToggle'); if (t.checked === on) return; t.checked = on; t.dispatchEvent(new W.Event('change', { bubbles: true })); };
    try {
      W.localStorage.setItem('mesa-cal-plegado', '1'); M._in.render();   // con el calendario plegado, «Vista cliente» quita la bandeja
      aFotoK(k.raiz[45]); const r0 = idK(primeraK());
      await espera(300);                             // lo que guarda deslizar, un momento después
      cli(true); await hasta(() => !visto(q('.tray')), 2000, 'la bandeja oculta en «Vista cliente»');
      await M.init({ client: CLIENTE, month: '2026-12', slots: [pub(9, 'Foto', 9, '2026-12')], past: [], force: true });
      cli(false); await hasta(() => visto(q('.tray')), 2000, 'la bandeja otra vez');
      await dondeYa(r0, 'al quitar «Vista cliente» en otro mes');
    } finally { cli(false); if (plegado == null) W.localStorage.removeItem('mesa-cal-plegado'); else W.localStorage.setItem('mesa-cal-plegado', plegado); M._in.render(); }
  });

  // ---------- auditoría, lote 1 (libre 1.39): arreglos del editor ----------
  prueba('E55', 'Una foto de un hueco que cruza diapositivas: «Solo esta» no deja huecos fantasma en las otras (D-014, D-052)', async () => {
    const [v] = await conHuecos([HV('h55', 0.3)], [V('e55a.jpg')]);
    const e = await enHueco(1, 'h55', v);
    ok(e.hueco, 'la foto no lleva su hueco');
    elegir(e); accion('cruzar', { v: 2 });
    await hasta(() => ed().sl.length >= 3 && compDe(2).els.some(q => q.pan && q.src === v), 4000, 'la foto cruzando a la diapositiva 3');
    accion('cruzar', { v: 1 });
    await espera(30);
    ok(!compDe(2).els.some(q => q.t === 'hueco' || (q.t === 'foto' && !q.src)), 'quedó un hueco fantasma en la diapositiva 3: ' + json(compDe(2).els.map(q => q.t)));
    ok(compDe(1).els.some(q => q.src === v && q.hueco), 'la foto perdió su hueco');
    M.libre.cerrar();
  });

  prueba('E56', 'Un logo que se sube mientras se cierra el editor queda en la lista de logos del cliente', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('e56.jpg')]);
    await abrirEditor('r1');
    const logos = async () => { const c = await M._in.idbGet('clients', CLIENTE); return ((c && c.libre) || {}).logos || []; };
    const antes = await logos(), inp = ed().el.querySelector('.lb-logoin'), dt = new W.DataTransfer();
    dt.items.add(await foto('e56-logo.jpg', 400, 200, '#c0392b'));
    inp.files = dt.files; inp.dispatchEvent(new W.Event('change'));
    M.libre.cerrar();
    const l = await hasta(async () => { const x = await logos(); return x.length > antes.length && x; }, 6000, 'el logo en la lista del cliente');
    ok(l.some(id => id.startsWith(`kit-${CLIENTE}-logo-`) && !antes.includes(id)), 'el logo nuevo no está en la lista: ' + json(l));
  });

  prueba('E57', '«Ver todas» se pone al día con ⌘Z', async () => {
    await tablero([pub(1, 'Carrusel')]); await poner('r1', [await foto('e57a.jpg'), await foto('e57b.jpg')]);
    await abrirEditor('r1');
    ed().sel = null; ed().mas = [];
    accion('todas');
    const n = () => ed().allEl.querySelectorAll('.lb-allit').length;
    await hasta(() => !ed().allEl.hidden && n() === 2, 2000, 'las dos diapositivas en «Ver todas»');
    tecla('d', { meta: true });
    await hasta(() => ed().sl.length === 3 && n() === 3, 2000, 'la copia en «Ver todas»');
    tecla('z', { meta: true });
    await espera(30);
    igual(ed().sl.length, 2, '⌘Z no quitó la copia');
    igual(n(), 2, '«Ver todas» sigue enseñando la copia');
    M.libre.cerrar();
  });

  prueba('E58', 'Los ids de los elementos del editor no se repiten aunque se creen en el mismo milisegundo', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('e58.jpg')]);
    await abrirEditor('r1');
    const now = W.Date.now, rnd = W.Math.random;
    try { W.Date.now = () => 1767225600000; W.Math.random = () => 0.123456; accion('add-txt'); accion('add-txt'); accion('add-txt'); }
    finally { W.Date.now = now; W.Math.random = rnd; }
    const ids = compDe(0).els.filter(e => e.t === 'texto').map(e => e.id);
    igual(ids.length, 3, 'no entraron los tres textos');
    igual(new Set(ids).size, 3, 'se repitió un id: ' + json(ids));
    M.libre.cerrar();
  });

  prueba('E59', 'En el editor, con el foco en la barra de tamaño de la bandeja, las flechas son de la barra (D-091)', async () => {
    await tablero([pub(1, 'Carrusel')]); await poner('r1', [await foto('e59a.jpg'), await foto('e59b.jpg')]);
    await abrirEditor('r1');
    if (!ed().trOpen) accion('bandeja');
    const r = await hasta(() => ed().el.querySelector('.lb-foot .ttam input'), 2000, 'la barra de tamaño del editor');
    ed().sel = null; ed().mas = [];
    const i0 = ed().i; r.focus();
    const ev = new W.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }); r.dispatchEvent(ev);
    ok(!ev.defaultPrevented, 'el editor se quedó la flecha');
    igual(ed().i, i0, 'la flecha cambió de diapositiva');
    M.libre.cerrar();
  });

  prueba('E60', 'En la bandeja del editor, un clic sin ⌘ en una foto suelta también las carpetas elegidas (D-077)', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('e60a.jpg')]);
    const [f] = await M.addFiles([await foto('e60b.jpg')]), c = M.crearCarpeta('E60').id;
    await abrirEditor('r1');
    if (!ed().trOpen) accion('bandeja');
    ed().trCar = [c];
    accion('tr-add', { f });
    await espera(30);
    igual(ed().trCar, [], 'la carpeta sigue elegida');
    M.libre.cerrar();
  });

  prueba('E61', '«Reemplazar» en una foto suelta: la que sale vuelve a la bandeja del editor en el momento', async () => {
    await tablero([pub(1)]); const [a] = await poner('r1', [await foto('e61a.jpg')]);
    const [b] = await M.addFiles([await foto('e61b.jpg')]);
    await abrirEditor('r1');
    const el = compDe(0).els.find(e => e.t === 'foto' && e.src === a); ok(el && !el.hueco, 'la foto de la diapositiva');
    ed().pick = { modo: 'rep', id: el.id }; accion('pickf', { f: b });
    await hasta(() => compDe(0).els.some(e => e.src === b), 4000, 'la foto nueva');
    ok(ed().vuelven.has(a), 'la foto que sale no vuelve a la bandeja del editor');
    M.libre.cerrar();
  });

  prueba('E62', 'Una foto soltada en la casilla con «Sustituir»: el marco vacío de la portada cuenta como hueco y se llena (D-050)', async () => {
    await tablero([pub(1, 'Carrusel')]); const [a] = await poner('r1', [await foto('e62a.jpg'), await foto('e62b.jpg')]);
    await abrirEditor('r1');
    accion('add-txt'); compDe(0).els.push(marcoEl('m62', 0.55, 0.1, 0.4, 0.8));
    await aplicarEditor();
    const s0 = slot('r1'), c0 = s0.libre && s0.libre.slides[s0.photos[0]];
    ok(c0 && c0.els.some(e => e.id === 'm62' && !e.src), 'la portada no quedó con el marco vacío: ' + json(c0 && c0.els.map(e => e.t)));
    const [nueva] = await M.addFiles([await foto('e62c.jpg')]);
    M._test.setSel(nueva);
    celda('r1').click();
    await pulsar('[data-act="addmode"][data-m="replace"]');
    const c1 = await hasta(() => { const s = slot('r1'), c = s.libre && s.libre.slides[s.photos[0]]; return c && c.els.some(e => e.src === nueva) && c; }, 15000, 'la portada con la foto nueva');
    igual(c1.els.find(e => e.id === 'm62').src, nueva, 'el marco vacío no se llenó');
    ok(c1.els.some(e => e.src === a), 'cambió la otra foto en vez del marco');
  });

  // ---------- auditoría, lote 2 (libre 1.40): más arreglos del editor ----------
  prueba('E63', 'Con el menú de una carpeta abierto en el editor, Esc cierra el menú y no el editor (D-076)', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('e63.jpg')]);
    const c = M.crearCarpeta('E63').id;
    await abrirEditor('r1');
    if (!ed().trOpen) accion('bandeja');
    M.carpetasUI.abrirMenu(200, 200, c);
    const menu = await hasta(() => q('.cpmenu'), 2000, 'el menú de la carpeta');
    tecla('Escape', { en: menu.querySelector('button') || D.body });
    await espera(30);
    ok(M.libre.abierto(), 'Esc cerró el editor');
    ok(!q('.cpmenu'), 'el menú sigue abierto');
    M.libre.cerrar();
  });

  prueba('E64', 'Con una pregunta del editor abierta, Enter o espacio no pulsan el botón que tenía el foco detrás', async () => {
    const [a] = await conHuecos([HV('h64')], [A('e64.jpg')]);
    arrastrarDeBandeja(a, 0.2, 0.5);
    await hasta(() => preguntaHueco(), 4000, 'la pregunta 1 / 2');
    const b = [...ed().el.querySelectorAll('button[data-lb]')].find(x => !ed().ask.contains(x) && x.offsetParent);
    ok(b, 'no hay un botón del editor detrás de la pregunta');
    for (const key of ['Enter', ' ']) {
      b.focus();
      const ev = new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); b.dispatchEvent(ev);
      ok(ev.defaultPrevented, `«${key === ' ' ? 'espacio' : key}» puede pulsar el botón de detrás`);
    }
    ok(preguntaHueco(), 'la pregunta se cerró');
    tecla('Escape');
    M.libre.cerrar();
  });

  prueba('E65', 'Los logos que usan las plantillas del cliente se cargan con el editor, aunque ya no estén en su lista de logos', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('e65.jpg')]);
    const png = await new Promise(r => { const c = D.createElement('canvas'); c.width = 120; c.height = 60; c.getContext('2d').fillRect(0, 0, 120, 60); c.toBlob(r, 'image/png'); });
    const id = `kit-${CLIENTE}-logo-e65`;
    await M._in.idbPut('files', id, { name: 'e65-logo.png', size: png.size, type: 'image/png', w: 120, h: 60, lastModified: Date.now(), blob: png, thumb: png, logo: true });
    delete M.files[id];   // como en una mesa recién abierta: el logo no está en memoria
    const c0 = await M._in.idbGet('clients', CLIENTE); ok(c0, 'no está el cliente de prueba');
    const t = { id: 't-e65', nombre: 'Plantilla E65', comp: { bg: '#ffffff', velo: null, els: [{ id: 'l65', t: 'logo', src: id, x: 0.1, y: 0.1, w: 0.2, h: 0.1, rot: 0, op: 1 }] }, fmt: '4:5', rat: 0.8, at: new Date().toISOString() };
    await M._in.idbPut('clients', CLIENTE, { ...c0, libre: { ...(c0.libre || {}), plantillas: [...(((c0.libre || {}).plantillas) || []), t] } });
    try {
      await abrirEditor('r1');
      await hasta(() => ed().plant.some(x => x.id === 't-e65'), 4000, 'la plantilla en el editor');
      await hasta(() => M.files[id], 4000, 'el logo de la plantilla en el editor');
    } finally { M.libre.cerrar(); const c1 = await M._in.idbGet('clients', CLIENTE); await M._in.idbPut('clients', CLIENTE, { ...c1, libre: { ...(c1.libre || {}), plantillas: ((c1.libre || {}).plantillas || []).filter(x => x.id !== 't-e65') } }); }
  });

  prueba('E66', '«Rejilla» no saca a la vista las fotos ocultas ni mueve las bloqueadas', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('e66a.jpg')]);
    const [b, c] = await M.addFiles([await foto('e66b.jpg'), await foto('e66c.jpg')]);
    await abrirEditor('r1');
    accion('add-txt');
    compDe(0).els.push({ ...marcoEl('o66', 0.6, 0.6, 0.3, 0.3), src: b, oculto: true }, { ...marcoEl('k66', 0.05, 0.6, 0.3, 0.3), src: c, lock: true });
    accion('grid', { v: '2h' });
    await espera(30);
    const o = compDe(0).els.find(e => e.src === b), k = compDe(0).els.find(e => e.src === c);
    ok(o && o.oculto, 'la foto oculta salió a la vista');
    ok(k && k.lock, 'la foto bloqueada perdió el bloqueo');
    igual(k && [k.x, k.y, k.w, k.h], [0.05, 0.6, 0.3, 0.3], 'la foto bloqueada se movió');
    M.libre.cerrar();
  });

  prueba('E67', 'Una fuente que no cargó se vuelve a pedir al dibujar la diapositiva', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('e67.jpg')]);
    await abrirEditor('r1');
    const f0 = W.fetch; let n = 0;
    W.fetch = (u, o) => { if (String(u).endsWith('fonts/E67.ttf')) { n++; return n === 1 ? Promise.reject(new TypeError('sin red')) : f0.call(W, 'kits/fonts/LibreFranklin-Light.ttf', o); } return f0.call(W, u, o); };
    try {
      accion('add-txt');
      const t = compDe(0).els.find(e => e.t === 'texto'); t.font = { n: 'E67', file: 'fonts/E67.ttf', w: 300 };
      await dibujado(); await espera(100);
      ok(n >= 1, 'el editor no pidió la fuente');
      await M.libre.pieza(compDe(0), 200, 250);
      ok([...W.document.fonts].some(x => x.family.replace(/"/g, '') === 'LB E67' && x.status === 'loaded'), 'la fuente no se volvió a pedir: sigue sin cargar');
    } finally { W.fetch = f0; M.libre.cerrar(); }
  });

  prueba('E68', 'Una foto que llena un hueco agrupado sigue en el grupo del hueco', async () => {
    const [v] = await conHuecos([{ ...HV('h68'), g: 'g68' }, { ...HH('h68b'), g: 'g68' }], [V('e68.jpg')]);
    const e = await enHueco(1, 'h68', v);
    igual(e.g, 'g68', 'la foto salió del grupo del hueco');
    M.libre.cerrar();
  });

  // ---------- auditoría, lote 3: historias, revisar, descargar y calendario ----------
  const diaH = d => M.board().historias.filter(x => !x.cancelada && M._in.localDay(x.date) === d).sort((x, y) => M._in.ts(x.date) - M._in.ts(y.date)).map(x => x.id);
  const deH = id => M.board().historias.find(x => x.id === id);
  prueba('H29', 'Una historia soltada en otro día entre dos a un minuto queda donde se soltó; una duplicada, justo detrás de la suya (D-054)', async () => {
    await tablero([pub(1)]);
    const a = M.hs.anadir(DIA(5), { time: '10:00' }), b = M.hs.anadir(DIA(5), { time: '10:01' }), h = M.hs.anadir(DIA(6), { time: '18:00' });
    M.hs.mover(h, DIA(5), 1);
    igual(diaH(DIA(5)), [a, h, b], 'la soltada entre las dos no quedó en su sitio');
    const c = M.hs.duplicar(a);
    igual(diaH(DIA(5)), [a, c, h, b], 'la copia no quedó justo detrás de la suya');
  });

  prueba('H30', 'Poner a una historia la hora de otra mueve la que se cambia, no la otra (D-054)', async () => {
    await tablero([pub(1)]);
    const a = M.hs.anadir(DIA(5), { time: '09:00' }), b = M.hs.anadir(DIA(5), { time: '10:00' });
    M.hs.setFecha(a, DIA(5), '10:00');
    igual(M._in.localTime(deH(b).date), '10:00', 'se movió la que no se tocó');
    igual(M._in.localTime(deH(a).date), '10:01', 'la cambiada no quedó detrás');
  });

  prueba('H31', 'Añadir o duplicar detrás de una historia de las 23:59 la deja en su día', async () => {
    await tablero([pub(1)]);
    const a = M.hs.anadir(DIA(5), { time: '23:59' }), n = M.hs.anadir(DIA(5)), c = M.hs.duplicar(a);
    igual([M._in.localDay(deH(n).date), M._in.localDay(deH(c).date)], [DIA(5), DIA(5)], 'se fue al día siguiente');
  });

  prueba('M34', '«Revisar» ordena por la hora de la publicación aunque una fecha venga con +01:00 y otra con Z (D-040)', async () => {
    await tablero([{ id: 'r1', name: 'Foto 1.1', type: 'Foto', date: '2026-11-10T12:30:00.000+01:00' }, { id: 'r2', name: 'Foto 1.2', type: 'Foto', date: '2026-11-10T11:45:00.000Z' }]);
    await poner('r1', [await foto('m34a.jpg', 800, 1000)]); await poner('r2', [await foto('m34b.jpg', 700, 900)]);
    const r = await M.revisar();
    igual([...new Set(r.puntos.map(p => p.slotId))], ['r1', 'r2'], 'el orden no sigue la hora (12:30 antes que 12:45 en Madrid)');
  });

  prueba('M35', '«sube» por lotes: el lote siguiente, con la revisión del anterior abierta, se suma a ella (D-040)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('m35a.jpg', 800, 1000)]); await poner('r2', [await foto('m35b.jpg', 700, 900)]);
    M._in.closeDetail();
    M.revisar.auto('sube', ['r1']);
    await hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 6000, 'la revisión del primer lote');
    M.revisar.auto('sube', ['r2']);
    await espera(1700); await M.revisar.ultima;
    const d = await hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 4000, 'la revisión');
    ok(d.textContent.includes('Foto 1.1') && d.textContent.includes('Foto 1.2'), 'la revisión del segundo lote tapó la del primero: ' + d.textContent.slice(0, 160));
    M._in.closeDetail();
  });

  prueba('B7', 'Con el menú de una carpeta abierto, Esc lo cierra y no vacía lo elegido para descargar (D-083, D-076)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.descargar, 4000, 'descargar.js');
    await poner('r1', [await foto('b7-a.jpg')]);
    const c = M.crearCarpeta('B7').id;
    clicCelda('r1', true);
    igual(M.descargar.elegidas().length, 1, 'no se eligió la casilla');
    M.carpetasUI.abrirMenu(200, 200, c);
    const menu = await hasta(() => q('.cpmenu'), 2000, 'el menú de la carpeta');
    tecla('Escape', { en: menu.querySelector('button') || D.body });
    await espera(30);
    ok(!q('.cpmenu'), 'el menú sigue abierto');
    igual(M.descargar.elegidas().length, 1, 'Esc vació lo elegido');
    M.descargar.vaciar();
  });

  prueba('P15', 'El calendario ya no lleva las ramas para una mesa anterior a la 3.68 (código muerto)', async () => {
    const src = await (await W.fetch('calendario.js?v=' + Date.now())).text();
    ok(!/X\.PASOS \?|X\.PASO_DE \?|X\.retenida \?/.test(src), 'siguen las ramas para una mesa anterior a la 3.68');
  });

  // ---------- auditoría, lote 4 (mesa 3.80): datos de la mesa ----------
  prueba('M37', 'Abrir un mes no borra la copia de una recarga (mesa-pending) hasta haber guardado el tablero', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('m37.jpg')]);
    await M.flush();
    const b = M.board(), key = b.key;
    b.savedAt = new Date(Date.now() + 60000).toISOString();
    W.localStorage.setItem('mesa-pending', JSON.stringify({ key, board: b, v: 5 }));
    const mig = M.libre.migrar; M.libre.migrar = () => { throw new Error('fallo de prueba'); };
    try { await M.open(key).catch(() => {}); } finally { M.libre.migrar = mig; }
    const p = JSON.parse(W.localStorage.getItem('mesa-pending') || 'null');
    ok(p && p.key === key, 'la copia de la recarga se borró antes de guardar el tablero');
    W.localStorage.removeItem('mesa-pending');
    await M.open(key);
  });

  prueba('M38', 'El motivo de una cancelación escrito justo antes de cerrar o recargar la pestaña se guarda (D-082)', async () => {
    await tablero([pub(1)]);
    M._in.openDetail('r1', 0);
    const sel = await hasta(() => q('.detail .essel'), 3000, 'el estado en la publicación');
    sel.value = 'cancelado'; sel.dispatchEvent(new W.Event('change', { bubbles: true }));
    const mi = await hasta(() => q('.detail .esmot'), 3000, 'el campo «Motivo»');
    await M.flush(); W.localStorage.removeItem('mesa-pending');
    mi.value = 'Motivo de prueba M38'; mi.dispatchEvent(new W.Event('input', { bubbles: true }));
    M._onHide({ type: 'pagehide' });
    const p = JSON.parse(W.localStorage.getItem('mesa-pending') || 'null'), s = p && p.board && p.board.slots.find(x => x.id === 'r1');
    igual(s && s.estado && s.estado.motivo, 'Motivo de prueba M38', 'la copia de la recarga no lleva el motivo');
    W.localStorage.removeItem('mesa-pending');
    M._in.closeDetail();
  });

  prueba('M39', 'Quitar la foto de perfil de un cliente suelta también su URL de objeto (D-071)', async () => {
    await tablero([pub(1)]);
    const b = FOTOS['m39.jpg'] || (await foto('m39.jpg', 300, 300), FOTOS['m39.jpg']), id = 'perfil-m39-' + Date.now().toString(36);
    await M._in.idbPut('files', id, { name: 'Perfil · m39.jpg', size: b.size, type: 'image/jpeg', w: 300, h: 300, lastModified: Date.now(), blob: b, thumb: b });
    await M._in.loadThumbs([id]);
    const url = M.files[id] && M.files[id].thumbUrl; ok(url, 'la foto de perfil no tiene miniatura');
    await M.updateClient(CLIENTE, { foto: id });
    const rv = W.URL.revokeObjectURL, sueltas = [];
    W.URL.revokeObjectURL = u => { sueltas.push(u); return rv.call(W.URL, u); };
    try { await M.updateClient(CLIENTE, { foto: null }); } finally { W.URL.revokeObjectURL = rv; }
    ok(!M.files[id], 'la foto de perfil sigue en memoria');
    ok(sueltas.includes(url), 'su URL de objeto no se soltó');
  });

  prueba('M40', 'La mesa ya no copia su código entero en localStorage (mesa-code y mesa-version, que nadie lee)', async () => {
    ok(W.localStorage.getItem('mesa-code') === null, 'sigue guardando su código en localStorage («mesa-code»)');
    ok(W.localStorage.getItem('mesa-version') === null, 'sigue guardando «mesa-version»');
  });

  prueba('P16', 'M.setEstado con el estado que dan sus datos no la deja «retrasada a mano», como la ventana (D-085)', async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('p16.jpg')]);
    const s = () => M._in.S.slots.find(x => x.id === 'r1');
    igual(M._in.estadoDe(s()), 'captions', 'con foto y sin caption no está en Captions');
    const r = M.setEstado('r1', 'captions');
    ok(!r[0].error, 'M.setEstado dio error: ' + json(r));
    ok(!M._in.retrasada(s()), 'quedó «retrasada a mano»');
  });

  // ---------- auditoría, lote 5 (mesa 3.81): interfaz de la mesa ----------
  prueba('M41', '⌘Z deshace «+ Hueco» y «Fijar en el perfil» como pasos propios, sin deshacer el cambio de antes (D-095)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('m41.jpg')]);
    await M.flush();
    const fotos = () => slot('r1').photos.length;
    await huecoMas(); await M.flush();
    igual(M.board().fillers, 1, 'no se añadió el hueco');
    M._test.undo(); await M.flush();
    ok(!M.board().fillers, '⌘Z no quitó el hueco');
    igual(fotos(), 1, '⌘Z deshizo la foto puesta antes en vez del hueco');
    M._in.openDetail('r2', 0);
    const pin = await hasta(() => q('.detail .pinToggle'), 3000, 'el interruptor «Fijar»');
    pin.click(); await M.flush(); M._in.closeDetail();
    igual(M.board().pins, ['r2'], 'no se fijó');
    M._test.undo(); await M.flush();
    ok(!(M.board().pins || []).length, '⌘Z no quitó la fijación');
    igual(fotos(), 1, '⌘Z deshizo la foto en vez de la fijación');
  });

  prueba('M42', '«Vista cliente» es de solo mirar: ni ⌘Z, ni soltar fotos, ni arrastrar casillas (D-095)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('m42a.jpg')]); await poner('r2', [await foto('m42b.jpg')]);
    await M.flush();
    const orden = () => M.board().slots.map(s => s.id + ':' + s.photos.length).join(' ');
    const antes = orden();
    q('.clientToggle').click();
    try {
      tecla('z', { meta: true }); await M.flush();
      igual(orden(), antes, '⌘Z deshizo en «Vista cliente»');
      const dt = new W.DataTransfer(); dt.items.add(await foto('m42c.jpg'));
      celda('r1').dispatchEvent(new W.DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
      await espera(300); await M.flush();
      igual(orden(), antes, 'una foto soltada en «Vista cliente» entró en la casilla');
      const a = celda('r1').getBoundingClientRect(), b = celda('r2').getBoundingClientRect();
      const pe = (t, el, x, y, bt) => el.dispatchEvent(new W.PointerEvent(t, { clientX: x, clientY: y, button: 0, buttons: bt, pointerType: 'mouse', pointerId: 1, isPrimary: true, bubbles: true, cancelable: true }));
      pe('pointerdown', celda('r1'), a.left + 20, a.top + 20, 1);
      pe('pointermove', celda('r1'), a.left + 40, a.top + 40, 1); pe('pointermove', celda('r2'), b.left + 20, b.top + 20, 1);
      pe('pointerup', celda('r2'), b.left + 20, b.top + 20, 0);
      await espera(100); await M.flush();
      ok(slot('r1').photos[0] && M.files[slot('r1').photos[0]].name === 'm42a.jpg', 'arrastrar en «Vista cliente» intercambió las casillas');
    } finally { q('.clientToggle').click(); }
  });

  prueba('M43', 'La tira de miniaturas de la publicación: si su soltar se pierde, el clic siguiente no reordena el carrusel', async () => {
    await tablero([pub(1, 'Carrusel')]);
    const ids = await poner('r1', [await foto('m43a.jpg'), await foto('m43b.jpg'), await foto('m43c.jpg')]);
    M._in.openDetail('r1', 0);
    const ths = await hasta(() => { const t = qa('.detail .card.post .strip .th[data-act="pick"]'); return t.length === 3 && t; }, 3000, 'las tres miniaturas');
    const r0 = ths[0].getBoundingClientRect(), r2 = ths[2].getBoundingClientRect();
    const pe = (t, el, x, y, bt) => el.dispatchEvent(new W.PointerEvent(t, { clientX: x, clientY: y, button: 0, buttons: bt, pointerType: 'mouse', pointerId: 1, isPrimary: true, bubbles: true, cancelable: true }));
    pe('pointerdown', ths[0], r0.left + 5, r0.top + 5, 1);
    pe('pointermove', ths[1], r2.left + r2.width - 2, r2.top + 5, 1);    // arrastrando
    pe('pointermove', ths[1], r2.left + r2.width - 2, r2.top + 5, 0);    // el botón ya no está pulsado: su soltar se perdió
    pe('pointerup', D.body, r2.left + r2.width - 2, r2.top + 5, 0);      // el clic siguiente, en otra parte
    await espera(50);
    igual(slot('r1').photos, ids, 'el carrusel cambió de orden con el clic siguiente');
    M._in.closeDetail();
  });

  // ---------- auditoría, lote 6 (diseño 1.8, motor 1.4): diseñador y motor ----------
  prueba('D14', 'Sin conexión, el diseñador sigue con el kit ya leído en vez de decir que el cliente no tiene kit', async () => {
    await tablero([pub(1)]);
    await conKitPrueba(async () => {
      const k1 = await M.diseno.kit(CLIENTE); ok(k1 && !k1.error, 'no se leyó el kit: ' + json(k1));
      const f1 = W.fetch, mio = `kits/${CLIENTE}.json`;
      W.fetch = function (u, o) { const s = typeof u === 'string' ? u : u && u.url; return s && s.includes(mio) ? Promise.reject(new TypeError('sin red (prueba)')) : f1.call(W, u, o); };
      try {
        const k2 = await M.diseno.kit(CLIENTE);
        ok(k2 && !k2.error, 'sin red dice: ' + json(k2 && k2.error));
      } finally { W.fetch = f1; }
    });
  });

  prueba('D15', 'Una pestaña pausada no cambia el kit del cliente: ajustarKit se niega, como cargar y aplicar', async () => {
    await tablero([pub(1)]);
    await conKitPrueba(async () => {
      const c0 = await M._in.idbGet('clients', CLIENTE);
      const bc = new W.BroadcastChannel('mesa-feed'); bc.postMessage({ t: 'claim', id: 'otra-pestana-de-prueba' });
      try {
        await hasta(() => M._in.locked, 3000, 'la mesa pausada');
        const r = await M.diseno.ajustarKit(CLIENTE, { lienzo: { margen: 99 } });
        ok(r && r.error, 'ajustarKit escribió desde una pestaña pausada');
        const c1 = await M._in.idbGet('clients', CLIENTE);
        igual(json((c1 && c1.kit) || null), json((c0 && c0.kit) || null), 'cambió el kit guardado');
      } finally { bc.close(); await M._test.claim(); await hasta(() => !M._in.locked, 3000, 'la mesa activa otra vez'); }
    });
  });

  prueba('D16', 'Motor: ©, ® y ™ nunca empiezan una línea', async () => {
    const X = W.DisenoMotor._interno;
    for (const t of ['Travel®', 'Cup™', 'Marca©']) { const s = X.segmentosSinEspacio(t); ok(!s || !s.some(x => /^[©®™]/.test(x)), `«${t}» se puede partir antes del signo: ${json(s)}`); }
  });

  prueba('D17', 'Motor: las sílabas del catalán (à, è, ò, ï) se cortan bien y las del castellano no cambian', async () => {
    const X = W.DisenoMotor._interno;
    const guion = w => { const g = X.grafemas(w), k = [...X.cortesSilabicos(g)].sort((a, b) => a - b); let o = '', p = 0; for (const i of k) { o += g.slice(p, i).join('') + '-'; p = i; } return o + g.slice(p).join(''); };
    igual(guion('València'), 'Va-lèn-cia', 'València');
    igual(guion('història'), 'his-tò-ria', 'història');
    igual(guion('construcción'), 'cons-truc-ción', 'el castellano cambió');
  });

  // ---------- fallos delicados de la 3.82 ----------
  prueba('H32', '⌘Z no quita la marca de Zernio: la programada sigue programada, sin papelera y sin que cargarHistorias la pise; deshacer su creación no la quita (D-097)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.libre && M.hs && M.historias, 4000, 'libre.js e historias.js');
    const [f] = await M.addFiles([await foto('h32.jpg')]);
    const id = M.hs.anadir(DIA(10));               // un paso: crearla
    await historiaConFoto(id, f);                  // otro: diseñarla
    await M.flush();
    igual(M.marcarHistoriasProgramadas([{ id, zernioId: 'z-h32' }]), [{ id, state: 'programada' }], 'al marcar');
    await M.flush();
    const programada = que => { const h = M.historias(id)[0]; ok(h, `${que}: la historia desapareció`); igual([h.state, h.zernioId], ['programada', 'z-h32'], `${que}: perdió la marca de Zernio`); };
    M._test.undo(); await M.flush();
    programada('tras un ⌘Z');
    M.hs.borrar(id);
    ok(hDe(id), 'una programada se pudo borrar tras ⌘Z');
    const r = await M.cargarHistorias([{ date: hDe(id).date, order: 1, note: 'Pisada' }], { replace: true });
    igual(r[0].result, 'programada', 'cargarHistorias con replace la pisó tras ⌘Z');
    for (let i = 0; i < 3; i++) { M._test.undo(); await M.flush(); }   // hasta antes de crearla
    programada('tras deshacer su creación');
    M._test.redo(); await M.flush();
    programada('tras ⇧⌘Z');
    // y al revés: quitada la marca (zernioId: null), ⌘Z no la devuelve
    M.marcarHistoriasProgramadas([{ id, zernioId: null }]); await M.flush();
    ok(!M.historias(id)[0].zernioId, 'no se quitó la marca');
    M._test.undo(); await M.flush();
    ok(!M.historias(id)[0].zernioId, '⌘Z devolvió una marca de Zernio quitada');
  });

  prueba('H33', 'Un post que no tenía hora, o que la pierde, mueve sus historias por días enteros y cada una conserva su hora (D-057, D-098)', async () => {
    const k = id => M._in.localDay(hDe(id).date) + ' ' + M._in.localTime(hDe(id).date);
    const notion = async date => { await M.flush(); await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [{ ...pub(1), date }], past: [], force: true }); await M.flush(); };
    // sin hora → llega de Notion con hora
    await tablero([{ ...pub(1), date: DIA(5) }]);
    await hasta(() => M.hs, 4000, 'historias.js');
    const a = M.hs.anadir(DIA(5), { slotId: 'r1', time: '20:00' });
    await notion(`${DIA(5)}T19:00:00.000+01:00`);
    igual(k(a), `${DIA(5)} 20:00`, 'al recibir hora, la historia no conservó la suya');
    // con hora → pierde la hora
    await tablero([{ ...pub(1), date: `${DIA(5)}T10:00:00.000+01:00` }]);
    const b = M.hs.anadir(DIA(5), { slotId: 'r1', time: '23:30' });
    await notion(DIA(5));
    igual(k(b), `${DIA(5)} 23:30`, 'al perder la hora, la historia cambió de día u hora');
    // sin hora, a otro día con hora: los mismos días, la misma hora
    await notion(`${DIA(7)}T09:00:00.000+01:00`);
    igual(k(b), `${DIA(7)} 23:30`, 'no se movió por días enteros');
    // con hora a con hora: a la misma distancia, como siempre (D-057)
    await notion(`${DIA(8)}T11:00:00.000+01:00`);
    igual(k(b), `${DIA(9)} 01:30`, 'con hora a con hora no conservó la distancia');
  });

  prueba('M44', 'Con cambios sin aplicar en el editor: al perder el turno se cierra y lo dice («se han perdido»), sin cambios se cierra callado; el aviso de versión nueva lo dice; recargar o cerrar pregunta; sin cambios o mirando, no (D-099; lote 4 de «Varias ventanas», D-558)', async () => {
    await tablero([pub(1)]);
    await poner('r1', [await foto('m44.jpg')]);
    const aviso = () => { const l = q('.lock'); return l ? l.textContent : ''; };
    const recargaPregunta = () => { const e = new W.Event('beforeunload', { cancelable: true }); W.dispatchEvent(e); return e.defaultPrevented; };
    const activa = async () => { qa('.lock').forEach(x => x.remove()); await M._test.claim(); await hasta(() => !M._in.locked, 3000, 'la mesa activa otra vez'); };
    const usar = async () => { await M._test.vv.usar(); await hasta(() => !M._in.locked && !M._in.mira && M.board() && celda('r1'), 4000, '«Usar aquí»'); };
    const bc = new W.BroadcastChannel('mesa-feed'), otra = async () => { bc.postMessage({ t: 'claim', id: 'otra-pestana-de-prueba' }); await hasta(() => M._in.mira, 4000, 'la mesa mirando'); };
    try {
      await abrirEditor('r1');                     // sin cambios: se cierra y no dice nada del editor
      M._in.clearToasts();
      await otra();
      ok(!ed() && !q('.lock'), 'mirando, el editor sigue abierto o hay tapa');
      ok(!/editor/i.test(toasts()), 'sin cambios, el aviso nombra el editor: ' + toasts());
      ok(!recargaPregunta(), 'mirando, recargar pregunta');
      await usar();
      await abrirEditor('r1');
      ok(!recargaPregunta(), 'sin cambios, recargar pregunta');
      accion('add-txt');                           // un cambio sin aplicar
      ok(recargaPregunta(), 'con cambios sin aplicar, recargar o cerrar no pregunta');
      await otra();
      ok(toasts().includes('El editor tenía cambios sin aplicar: se han perdido.'), 'al perder el turno, el aviso no nombra el editor: ' + toasts());
      ok(!ed() && !q('.lock'), 'el editor sigue abierto o hay tapa');
      ok(!recargaPregunta(), 'mirando, recargar pregunta');
      await usar();
      await abrirEditor('r1'); accion('add-txt');
      M._test.versionNueva();
      ok(/El editor tenía cambios sin aplicar: se perderán al recargar/.test(aviso()), 'el aviso de versión nueva no nombra el editor: ' + aviso());
      ok(!recargaPregunta(), 'tapada, recargar pregunta otra vez (el aviso ya lo dijo)');
      await activa();
      ok(recargaPregunta(), 'con cambios sin aplicar, recargar o cerrar no pregunta');
    } finally { bc.close(); M._in.clearToasts(); if (M._in.mira) await usar(); else if (M._in.locked) await activa(); }
    if (M.libre.abierto()) M.libre.cerrar();
    ok(!recargaPregunta(), 'con el editor cerrado, recargar pregunta');
  });

  prueba('M45', 'Importar un mes más reciente devuelve a la bandeja las fotos que solo usaba este Mac, con un aviso; nunca una imagen del editor ni una foto que sigue en uso (D-100)', async () => {
    await tablero([pub(1), pub(2)]);
    const [f] = await poner('r1', [await foto('m45-f.jpg')]);
    const [g] = await poner('r2', [await foto('m45-g.jpg')]);
    await abrirEditor('r2'); accion('add-txt'); await aplicarEditor();   // r2 lleva una imagen del editor hecha con g
    const img = slot('r2').photos[0];
    ok(img !== g && M.files[img] && M.files[img].design, 'el editor no dejó su imagen en la publicación');
    await M.flush();
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    const b = d.boards.find(x => x.key === `${CLIENTE}-${MES}`);
    b.slots.find(s => s.id === 'r1').photos = [];  // en el otro Mac, F salió de su publicación (y de su bandeja)
    const s2 = b.slots.find(s => s.id === 'r2'); s2.photos = [g]; delete s2.libre;   // y la imagen del editor se quitó
    delete d.files[f]; delete d.files[img];
    (d.bandejas || []).forEach(r => { r.tray = r.tray.filter(x => x !== f && x !== img); });
    b.editedAt = b.savedAt = new Date(Date.now() + 60000).toISOString();
    M._in.clearToasts();
    const r = await M.importData(d, { confirm: false });
    ok(r && r.ok && r.boards.updated.includes(`${CLIENTE}-${MES}`), 'no se importó el mes: ' + json(r));
    await hasta(() => M.board() && M.board().key === `${CLIENTE}-${MES}`, 4000, 'el mes abierto otra vez');
    igual([slot('r1').photos, slot('r2').photos], [[], [g]], 'no ganó el mes del archivo');
    ok(M.board().tray.includes(f), 'la foto que solo usaba este Mac no volvió a la bandeja');
    ok(!M.board().tray.includes(img), 'la imagen del editor entró en la bandeja');
    ok(!M.board().tray.includes(g), 'una foto que sigue en su publicación entró en la bandeja');
    ok(toastCon(/1 foto que solo usaba este Mac ha vuelto a la bandeja/), 'sin aviso: ' + qa('.toasts .toast').map(t => t.textContent).join(' | '));
    igual(r.vueltas, 1, 'lo que devuelve importData');
  });

  prueba('M46', 'La imagen de «Editar portada» de un reel nunca entra en la bandeja: al cambiar la portada o quitarla, su foto vuelve sin ✓, «Deshacer» la devuelve y al reabrir no hay aviso de fotos quitadas (D-101)', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Reel')]);
    const key = `${CLIENTE}-${MES}`;
    const disenos = () => M.board().tray.filter(f => M.files[f] && M.files[f].design);
    const vista = () => M._in.bandejaVista({ carpeta: null, todas: true }).map(x => M.files[x.f].name + (x.u ? ' ✓' : ''));
    const conEditor = async id => { await abrirEditor(id); accion('add-txt'); await aplicarEditor(); const img = slot(id).photos[0]; ok(M.files[img] && M.files[img].design && slot(id).libre && !slot(id).design, 'el reel no lleva la imagen del editor'); return img; };
    // cambiar su portada por otra foto
    const [p] = await poner('r1', [await foto('m46-p.jpg')]);
    await conEditor('r1');
    const [q] = await M.addFiles([await foto('m46-q.jpg')]);
    M._test.place('r1', q); await M.flush();
    igual(slot('r1').photos, [q], 'la portada nueva');
    igual(disenos(), [], 'al cambiar la portada, la imagen del editor entró en la bandeja');
    ok(M.board().tray.includes(p) && vista().includes('m46-p.jpg'), 'la foto de la portada del editor no volvió sin ✓: ' + json(vista()));
    // quitarla de la casilla: su foto vuelve, el aviso la cuenta y «Deshacer» devuelve la portada con su composición
    const [r] = await poner('r2', [await foto('m46-r.jpg')]);
    const img2 = await conEditor('r2');
    M._in.clearToasts();
    M._test.unassign('r2', null, true); await M.flush();
    igual(disenos(), [], 'al quitarla, la imagen del editor entró en la bandeja');
    ok(M.board().tray.includes(r) && vista().includes('m46-r.jpg'), 'al quitarla, su foto no volvió sin ✓: ' + json(vista()));
    ok(toastCon(/^La foto vuelve a la bandeja/), 'el aviso: ' + qa('.toasts .toast').map(t => t.textContent).join(' | '));
    (await hasta(() => qa('.toast button, .toasts button').find(x => /Deshacer/.test(x.textContent)), 2000, 'el botón Deshacer')).click();
    await M.flush();
    igual(slot('r2').photos, [img2], '«Deshacer» no devolvió la portada');
    ok(slot('r2').libre && slot('r2').libre.slides[img2] && !M.board().tray.includes(r), '«Deshacer» no devolvió su composición');
    // con otro cliente abierto se limpian las imágenes que nada usa: al volver, ningún aviso de fotos quitadas
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(9)], past: [], force: true });
    await M._in.sweepDesigns(true); await M.flush();
    M._in.clearToasts();
    await M.open(key);
    ok(!toastCon(/se han quitado/), 'al reabrir, aviso de fotos quitadas: ' + qa('.toasts .toast').map(t => t.textContent).join(' | '));
    igual(slot('r2').photos, [img2], 'la portada del editor no sigue en su reel');
  });

  // ---------- cierre de la auditoría, lote 1 (mesa 3.84): decisiones de Kevin ----------
  prueba('E69', 'La plantilla 25: sin preguntar, el aviso nombra la que sale (la más antigua) y «Deshacer» la devuelve; el tope sigue en 24 y no cuenta las de historia (D-033, D-102)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('e69-a.jpg')]);
    const c0 = await M._in.idbGet('clients', CLIENTE), antes = c0.libre ? JSON.parse(json(c0.libre)) : null;
    const ps = Array.from({ length: 24 }, (_, i) => ({ id: 'e69-' + i, nombre: `Vieja ${i + 1}`, comp: { bg: '#ffffff', els: [] }, fmt: '4:5', rat: 0.8, at: '2026-11-01T00:00:00.000Z' }));
    const hist = { id: 'e69-h', nombre: 'Historia del kit', historia: true, comp: { bg: '#ffffff', els: [] }, fmt: '9:16', rat: 0.5625 };
    try {
      await M._in.idbPut('clients', CLIENTE, { ...c0, libre: { ...(c0.libre || {}), plantillas: [hist, ...ps] } });
      await M._in.loadClients();
      await abrirEditor('r1');
      M._in.clearToasts();
      const t = await guardarPlant();
      ok(!q('.lb-ask'), 'preguntó algo');
      const propias = () => ed().plant.filter(x => !x.historia).map(x => x.id);
      igual(propias().length, 24, 'el tope de 24');
      ok(!propias().includes('e69-0') && propias().includes(t.id), 'no salió la más antigua: ' + json(propias()));
      ok(ed().plant.some(x => x.id === 'e69-h'), 'se fue la plantilla de historia');
      const aviso = await hasta(() => qa('.toasts .toast').find(x => /«Vieja 1»/.test(x.textContent)), 4000, 'el aviso que nombra la plantilla que sale');
      const b = [...aviso.querySelectorAll('button')].find(x => /Deshacer/.test(x.textContent)); ok(b, 'el aviso no lleva «Deshacer»: ' + aviso.textContent);
      b.click();
      await hasta(() => propias()[0] === 'e69-0' && !propias().includes(t.id), 4000, '«Deshacer» devolviendo la plantilla');
      const c1 = await M._in.idbGet('clients', CLIENTE);
      igual(c1.libre.plantillas.filter(x => !x.historia).map(x => x.id), ps.map(x => x.id), 'la ficha del cliente tras «Deshacer»');
      ok(c1.libre.plantillas.some(x => x.id === 'e69-h'), 'la ficha perdió la plantilla de historia');
    } finally {
      if (M.libre.abierto()) M.libre.cerrar();
      const c2 = await M._in.idbGet('clients', CLIENTE);
      if (c2) { if (antes) c2.libre = antes; else delete c2.libre; await M._in.idbPut('clients', CLIENTE, c2); await M._in.loadClients(); }
    }
  });

  prueba('P17', 'Mover una Programada, en el calendario o en su ventana, avisa de que Zernio sigue con la fecha y hora de antes; una Publicada no se mueve ni en el calendario ni en su ventana (D-103)', async () => {
    await tablero([pub(1, 'Foto', 24), pub(2, 'Foto', 25)]);
    await porAprobar(['r1', 'r2'], 'p17');
    M.setEstado('r1', 'programado'); M.setEstado('r2', 'publicado'); await espera(60);
    if (q('.side > .cal.fold')) { q('.side > .cal [data-cal="fold"]').click(); await espera(60); }
    const fecha = id => M._in.localDay(slot(id).date), avisos = () => qa('.toasts .toast').map(t => t.textContent).join(' | ');
    async function arrastra(id, dia) {
      const ch = await hasta(() => q(`.side > .cal .chip[data-slot="${id}"]`), 3000, 'el chip de ' + id);
      const d = await hasta(() => q(`.side > .cal .cday[data-day="${dia}"]`), 3000, 'el día ' + dia);
      d.scrollIntoView({ block: 'center' }); await espera(30);
      const r = ch.getBoundingClientRect(), rd = d.getBoundingClientRect(), x = rd.left + rd.width / 2, y = rd.top + rd.height / 2;
      puntero('pointerdown', ch, r.left + 4, r.top + 4);
      puntero('pointermove', D, (r.left + x) / 2, (r.top + y) / 2); puntero('pointermove', D, x, y); puntero('pointerup', D, x, y);
      await espera(80);
    }
    M._in.clearToasts();
    await arrastra('r1', '2026-11-27');
    igual(fecha('r1'), '2026-11-27', 'la Programada no se movió en el calendario');
    ok(toastCon(/programada en Zernio/), 'mover la Programada no avisó: ' + avisos());
    M._in.clearToasts();
    await arrastra('r2', '2026-11-28');
    igual(fecha('r2'), '2026-11-25', 'la Publicada se movió en el calendario');
    ok(toastCon(/Ya está publicada/), 'sin aviso al soltar la Publicada: ' + avisos());
    // la ventana: la Publicada no deja cambiar fecha ni hora; la Programada sí, con el aviso
    M._in.openDetail('r2', 0);
    const d2 = await hasta(() => dialogo() && dialogo().querySelector('.dtin'), 3000, 'la ventana de la Publicada');
    ok(d2.disabled && dialogo().querySelector('.tmin').disabled, 'la fecha y la hora de la Publicada se pueden cambiar');
    igual(M._in.setDate('r2', '2026-11-28'), 'publicada', 'setDate movió la Publicada');
    igual(fecha('r2'), '2026-11-25', 'la Publicada se movió por setDate');
    M._in.closeDetail(); M._in.clearToasts();
    M._in.openDetail('r1', 0);
    const d1 = await hasta(() => dialogo() && dialogo().querySelector('.dtin'), 3000, 'la ventana de la Programada');
    ok(!d1.disabled, 'la fecha de la Programada no se puede cambiar');
    d1.value = '2026-11-29'; d1.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(60);
    igual(fecha('r1'), '2026-11-29', 'la Programada no se movió desde su ventana');
    ok(toastCon(/programada en Zernio/), 'mover la Programada desde su ventana no avisó: ' + avisos());
    M._in.closeDetail();
  });

  prueba('M47', '«Eliminar cliente» borra sus logos (también los quitados de su lista) y su foto final, salvo los que use otro cliente o un mes; los de otro cliente no se tocan (D-104)', async () => {
    await tablero([pub(1)]);
    const id = 'prueba-regresion-k', otro = CLIENTE;
    await M._in.idbDel('clients', id).catch(() => {});
    const r0 = await M.addClient({ id, name: 'Cliente de prueba K' });
    ok(r0 && !r0.error, 'no se creó el cliente: ' + json(r0));
    const blob = await foto('m47.jpg', 64, 64);
    const fichero = async fid => M._in.idbPut('files', fid, { name: fid + '.png', size: blob.size, type: 'image/png', w: 64, h: 64, lastModified: 1, blob, thumb: blob, logo: true });
    const k = n => `kit-${id}-${n}`, ajeno = `kit-${otro}-logo-m47zz`;
    for (const f of [k('logo-m47a'), k('logo-m47b'), k('logo-m47c'), k('final'), ajeno]) await fichero(f);
    const c = await M._in.idbGet('clients', id);
    await M._in.idbPut('clients', id, { ...c, libre: { logos: [k('logo-m47a'), k('logo-m47b')] }, kit: { final: { foto: k('final') } } });   // m47c: quitado de su lista
    const co = await M._in.idbGet('clients', otro), antes = co.libre ? JSON.parse(json(co.libre)) : null;
    try {
      await M._in.idbPut('clients', otro, { ...co, libre: { ...(co.libre || {}), logos: [...((co.libre && co.libre.logos) || []), k('logo-m47b')] } });   // otro cliente usa uno suyo
      await M._in.loadClients();
      igual(await M.removeClient(id), true, 'no se eliminó el cliente');
      const hay = async f => !!(await M._in.idbGet('files', f));
      igual([await hay(k('logo-m47a')), await hay(k('logo-m47c')), await hay(k('final'))], [false, false, false], 'quedan logos o la foto final del cliente eliminado');
      ok(await hay(k('logo-m47b')), 'se borró el logo que usa otro cliente');
      ok(await hay(ajeno), 'se borró un logo de otro cliente');
    } finally {
      const c2 = await M._in.idbGet('clients', otro); if (c2) { if (antes) c2.libre = antes; else delete c2.libre; await M._in.idbPut('clients', otro, c2); }
      for (const f of [k('logo-m47a'), k('logo-m47b'), k('logo-m47c'), k('final'), ajeno]) await M._in.idbDel('files', f).catch(() => {});
      await M._in.idbDel('clients', id).catch(() => {}); await M._in.loadClients();
    }
  });

  prueba('E70', 'La foto que llena un hueco hereda su grupo, sus esquinas y su sombra; al borrarla vuelve el hueco tal cual (D-105)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('e70-a.jpg')]);
    const [f] = await M.addFiles([await foto('e70-b.jpg')], null, { tray: true });
    await abrirEditor('r1');
    accion('sl-add'); const i = ed().i;
    const h = { ...huecoEl('h70', 0.1, 0.1, 0.8, 0.5), g: 'G70', r: 0.2, sh: 0.5 };
    compDe(i).els.push(h, { id: 'x70', t: 'texto', txt: 'Pie', x: 0.1, y: 0.7, w: 0.8, h: 0.08, size: 0.04, color: '#000000', al: 'izq', g: 'G70' });
    const el = await enHueco(i, 'h70', f, '2');
    igual([el.g, el.r, el.sh], ['G70', 0.2, 0.5], 'la foto del hueco no heredó grupo, esquinas y sombra');
    elegir(el); accion('del');
    const vuelto = await hasta(() => compDe(i).els.find(e => e.t === 'hueco' && e.id === 'h70'), 3000, 'el hueco de vuelta');
    igual([vuelto.g, vuelto.r, vuelto.sh], ['G70', 0.2, 0.5], 'el hueco no volvió tal cual');
  });

  // ---------- cierre de la auditoría, lote 2 (mesa 3.85): datos ----------
  prueba('M48', 'El registro del cliente se cambia en una sola transacción: dos cambios a la vez desde la mesa y el editor quedan los dos, y un doble «Guardar como plantilla» guarda dos con nombres distintos (D-106)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('m48-a.jpg')]);
    const c0 = await M._in.idbGet('clients', CLIENTE), antes = { name: c0.name, handle: c0.handle || '', libre: c0.libre ? JSON.parse(json(c0.libre)) : null };
    try {
      await Promise.all([M.updateClient(CLIENTE, { handle: 'm48' }), M.updateClient(CLIENTE, { name: 'Nombre M48' })]);
      let c = await M._in.idbGet('clients', CLIENTE);
      igual([c.handle, c.name], ['@m48', 'Nombre M48'], 'dos updateClient a la vez: se perdió uno');
      await abrirEditor('r1');
      ed().sel = null; ed().mas = [];
      const ids0 = new Set(((c.libre && c.libre.plantillas) || []).map(t => t.id));
      accion('tpl-save'); accion('tpl-save');
      const p1 = M.updateClient(CLIENTE, { handle: 'm48b' });
      await p1;
      const nuevas = await hasta(async () => { const x = await M._in.idbGet('clients', CLIENTE), l = ((x.libre && x.libre.plantillas) || []).filter(t => !ids0.has(t.id)); return l.length >= 2 && l; }, 4000, 'las dos plantillas guardadas');
      igual(nuevas.length, 2, 'las plantillas nuevas');
      ok(nuevas[0].nombre !== nuevas[1].nombre, 'las dos plantillas se llaman igual: ' + nuevas[0].nombre);
      c = await M._in.idbGet('clients', CLIENTE);
      igual(c.handle, '@m48b', 'el cambio de la mesa a la vez que el editor se perdió');
      igual(ed().plant.filter(t => !ids0.has(t.id)).length, 2, 'el editor no ve las dos plantillas');
    } finally {
      if (M.libre.abierto()) M.libre.cerrar();
      const c2 = await M._in.idbGet('clients', CLIENTE);
      Object.assign(c2, { name: antes.name, handle: antes.handle }); if (antes.libre) c2.libre = antes.libre; else delete c2.libre;
      await M._in.idbPut('clients', CLIENTE, c2); await M._in.loadClients();
    }
  });

  prueba('H34', 'Con una versión nueva del kit, las plantillas de historia borradas no vuelven; entran solo las nuevas y las que siguen se redibujan; IndexedDB 9 (D-062, D-107, D-060)', async () => {
    await tablero([pub(1)]);
    const { kit, salir } = await conPlantillas();
    try {
      let c = await M._in.idbGet('clients', CLIENTE);
      igual(M.plantillasHistoria().length, 8, 'las 8 del kit');
      c.libre.plantillas = c.libre.plantillas.filter(t => t.nombre !== 'Historia · Foto a sangre');
      await M._in.idbPut('clients', CLIENTE, c); await M._in.loadClients();
      const p0 = kit.historias.plantillas[0];
      kit.historias = { ...kit.historias, v: (kit.historias.v || 1) + 1, plantillas: [...kit.historias.plantillas, { ...p0, id: 'h34-nueva', nombre: 'Nueva H34' }] };
      await M.hs.asegurar(CLIENTE); await M._in.loadClients();
      const nombres = M.plantillasHistoria().map(t => t.nombre.replace('Historia · ', ''));
      ok(!nombres.includes('Foto a sangre'), 'la borrada ha vuelto con la versión nueva del kit: ' + json(nombres));
      ok(nombres.includes('Nueva H34'), 'la nueva del kit no entró: ' + json(nombres));
      igual(nombres.length, 8, 'las plantillas de historia');
      c = await M._in.idbGet('clients', CLIENTE);
      igual(c.libre.historiasKit, kit.historias.v, 'la versión sembrada');
      const dbs = W.indexedDB.databases ? await W.indexedDB.databases() : [];
      if (dbs.length) igual((dbs.find(x => x.name === 'mesa-feed') || {}).version, V_IDB, 'la versión de IndexedDB');
    } finally { await salir(); }
  });

  prueba('D18', 'Un tipo cambiado en Notion con el diseñador aún sin cargar: al llegar el diseñador, el diseño se convierte, queda pendiente y avisa (D-089, D-108)', async () => {
    await tablero([pub(2, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r2', [await foto('d18a.jpg', 1080, 1350), await foto('d18b.jpg', 1080, 1350)], textos('D18', 'Portada', 'Ficha'));
      await M.flush();
      const rt = M.diseno._retipo, sy = M.diseno.sync;
      M.diseno._retipo = undefined; M.diseno.sync = undefined;   // como si diseno.js aún no hubiera llegado
      try { await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [{ ...pub(2, 'Carrusel'), type: 'Reel' }], past: [], force: true }); await espera(50); }
      finally { M.diseno._retipo = rt; M.diseno.sync = sy; }
      igual(slot('r2').design.slides[0].tipo, 'portada', 'sin el diseñador ya se convirtió');
      igual(slot('r2').type, 'Reel', 'el tipo de Notion');
      M._in.clearToasts();
      M.diseno.sync();
      await hasta(() => slot('r2').design.slides[0].tipo === 'reel', 3000, 'el diseño convertido a reel');
      igual(slot('r2').design.slides.length, 1, 'el reel lleva más de una diapositiva');
      igual(estadoDz('r2'), 'chg', 'el diseño convertido no quedó pendiente');
      ok(toastCon(/ambió el tipo de .*su diseño se ha convertido/) && !toastCon(/Notion/), 'sin aviso del tipo cambiado: ' + qa('.toasts .toast').map(t => t.textContent).join(' | '));
      const antes = json(slot('r2').design); M.diseno.sync(); await espera(50);
      igual(json(slot('r2').design), antes, 'un segundo sync volvió a convertirlo');
    });
  });

  prueba('H35', 'cargarHistorias lee una fecha sin zona como hora de Madrid, también en un navegador en otro huso; con Z o su diferencia, como dice (D-109)', async () => {
    await tablero([pub(1)]);
    const D0 = W.Date, sz = /T\d\d:\d\d(:\d\d(\.\d+)?)?$/;
    class Londres extends D0 {                     // un navegador en Londres: en noviembre, una fecha sin zona es UTC
      constructor(...a) { if (a.length === 1 && typeof a[0] === 'string' && sz.test(a[0])) super(a[0] + 'Z'); else super(...a); }
      static parse(x) { return typeof x === 'string' && sz.test(x) ? D0.parse(x + 'Z') : D0.parse(x); }
    }
    let r;
    W.Date = Londres;
    try { r = await M.cargarHistorias([{ date: '2026-11-20T10:00', order: 1, note: 'H35 sin zona' }, { date: '2026-11-21T10:00:00+01:00', order: 1, note: 'H35 con zona' }, { date: '2026-11-22T09:00:00Z', order: 1, note: 'H35 con Z' }]); }
    finally { W.Date = D0; }
    ok(Array.isArray(r) && r.every(x => x.result === 'creada'), 'no se crearon: ' + json(r));
    const h = n => M.historias().find(x => x.note === n);
    igual([h('H35 sin zona').dateMadrid, h('H35 con zona').dateMadrid, h('H35 con Z').dateMadrid], ['2026-11-20 10:00', '2026-11-21 10:00', '2026-11-22 10:00'], 'las horas de Madrid');
    const mal = await M.cargarHistorias([{ date: '2026-11-20', order: 1, note: 'H35 sin hora' }]);
    ok(mal[0] && /fecha no válida/.test(mal[0].error || ''), 'una fecha sin hora no se rechazó: ' + json(mal));
  });

  // ---------- cierre de la auditoría, lote 3 (mesa 3.86): historias y edición ----------
  prueba('H36', 'Ordenar las historias del día nunca mueve una que está en Zernio ni hace cruzar el día: se mueve la otra, y al final del día hacia atrás (D-054, D-094, D-110)', async () => {
    await tablero([pub(1)]);
    const hora = id => M._in.localDay(viva(id).date) + ' ' + M._in.localTime(viva(id).date);
    const zer = id => { viva(id).zernio = { id: 'z-' + id, date: viva(id).date, file: null }; };
    // dos a un minuto, la segunda programada: una soltada entre ellas no mueve a la programada
    const a = M.hs.anadir(DIA(20), { time: '10:00' }), b = M.hs.anadir(DIA(20), { time: '10:01' });
    zer(b); M._in.changed();
    const h = M.hs.anadir(DIA(21), { time: '09:00' });
    M.hs.mover(h, DIA(20), 1);
    igual(hora(b), DIA(20) + ' 10:01', 'la programada cambió de hora');
    igual(hora(a), DIA(20) + ' 10:00', 'la primera cambió de hora');
    ok(hora(h) !== hora(b) && M._in.localDay(viva(h).date) === DIA(20), 'la soltada quedó a la hora de la programada o en otro día: ' + hora(h));
    // al final del día: la programada a las 23:59 no se mueve y la que choca con ella no pasa al día siguiente
    const c = M.hs.anadir(DIA(22), { time: '23:58' }), d = M.hs.anadir(DIA(22), { time: '23:59' });
    zer(d); M._in.changed();
    const e = M.hs.anadir(DIA(23), { time: '09:00' });
    M.hs.setFecha(e, DIA(22), '23:59');
    igual(hora(d), DIA(22) + ' 23:59', 'la programada de las 23:59 cambió');
    igual(M._in.localDay(viva(e).date), DIA(22), 'la que chocaba con ella pasó a otro día: ' + hora(e));
    const hs = M.hs.lista().filter(x => M._in.localDay(x.date) === DIA(22)).map(x => M._in.localTime(x.date));
    igual(new Set(hs).size, hs.length, 'dos historias del 22 a la misma hora: ' + json(hs));
    igual(hora(c), DIA(22) + ' 23:58', 'la de las 23:58 cambió');
  });

  prueba('D19', 'Cambiar el acento del kit deja pendiente un diseño con pie o final; uno sin ellos sigue al día, y uno aplicado antes de la 3.86 también, hasta su siguiente «Aplicar» (D-021, D-089, D-111)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    await conKitPrueba(async () => {
      await poner('r1', [await foto('d19a.jpg', 1080, 1350), await foto('d19b.jpg', 1080, 1350)]);
      const c = await M.diseno.cargar('r1', { slides: textos('D19', 'Portada', 'Ficha'), serie: 'SERIE D19' }); ok(c && !c.error, 'cargar() falló: ' + json(c));
      const a = await M.diseno.aplicar('r1'); ok(a && a.ok, 'aplicar() falló: ' + json(a));
      await disenada('r2', [await foto('d19c.jpg', 1080, 1350), await foto('d19d.jpg', 1080, 1350)], textos('D19b', 'Portada', 'Ficha'));
      igual([estadoDz('r1'), estadoDz('r2')], ['ok', 'ok'], 'recién aplicados');
      try {
        await M.diseno.ajustarKit(CLIENTE, { colores: { terracotta_light: '#ff0000', terracotta_dark: '#ff0000' } });
        igual(estadoDz('r1'), 'chg', 'con otro acento, el diseño con pie sigue al día');
        igual(estadoDz('r2'), 'ok', 'el diseño sin pie ni final quedó pendiente');
        const r = await M.diseno.aplicar('r1'); ok(r && r.ok, 'volver a aplicar falló: ' + json(r));
        igual(estadoDz('r1'), 'ok', 'aplicado con el acento nuevo');
        delete M._in.slot('r1').design.acc;          // como uno aplicado antes de la 3.86 (en el tablero vivo)
        await M.diseno.ajustarKit(CLIENTE, { colores: { terracotta_light: '#00ff00', terracotta_dark: '#00ff00' } });
        igual(estadoDz('r1'), 'ok', 'un diseño aplicado antes de la 3.86 quedó pendiente');
      } finally { await M.diseno.ajustarKit(CLIENTE, null); }
    });
  });

  prueba('M49', 'Un cambio desde fuera con un campo de la ventana en uso no rehace ese campo: el estado se pone al día y la ventana se redibuja al dejarlo (D-112)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('m49-a.jpg')]);
    M._in.openDetail('r1', 0);
    const ta = await hasta(() => dialogo() && dialogo().querySelector('textarea.note'), 3000, 'el campo de contexto');
    ta.focus(); ta.value = 'Escribiendo'; ta._marca = 1;
    M.setEstado('r1', 'cancelado'); M.setEstado('r2', 'cancelado'); await espera(60);
    const ta2 = dialogo().querySelector('textarea.note');
    ok(ta2 === ta && ta2._marca === 1, 'el campo en el que se escribe se ha rehecho');
    ok(D.activeElement === ta, 'el campo perdió el foco');
    const sel = dialogo().querySelector('.phead .pest select'), elegido = sel && sel.selectedOptions[0];
    ok(elegido && /Cancelad/.test(elegido.textContent), 'el estado de la ventana no se puso al día: ' + (elegido ? elegido.textContent : 'sin selector'));
    ta.blur();
    await hasta(() => dialogo().querySelector('textarea.note') !== ta, 2000, 'que la ventana se redibuje al dejar el campo');
    M._in.closeDetail();
  });

  // ---------- cierre de la auditoría, lote 4 (mesa 3.87): baratos ----------
  prueba('M50', 'Un botón o un formulario que fallan lo dicen: «Editar cliente» con la escritura rechazada enseña el error en el diálogo, y un botón que falla avisa «No se pudo» (D-113)', async () => {
    await tablero([pub(1)]);
    const u0 = M.updateClient;
    const pulsa = (act, ds = {}) => { const b = D.createElement('button'); b.type = 'button'; b.hidden = true; b.dataset.act = act; Object.assign(b.dataset, ds); M._in.root().append(b); b.click(); b.remove(); };
    try {
      pulsa('editclient');
      const f = await hasta(() => q('form[data-form="editclient"]'), 3000, 'el diálogo de «Editar cliente»');
      M.updateClient = async () => { throw new Error('QuotaExceededError simulado'); };
      f.requestSubmit();
      await hasta(() => { const e = f.querySelector('.ferr'); return e && !e.hidden && /No se pudo/.test(e.textContent); }, 3000, 'el error en el diálogo');
      M._in.closeDetail(); M._in.clearToasts();
      const r0 = M.removeClient;
      M.removeClient = async () => { throw new Error('fallo M50'); };   // «Eliminar cliente» ya confirmado
      try { pulsa('delclient', { confirm: '1' }); await hasta(() => toastCon(/No se pudo: .*fallo M50/), 3000, 'el aviso del botón que falla'); }
      finally { M.removeClient = r0; }
    } finally { M.updateClient = u0; M._in.closeDetail(); }
  });

  prueba('M51', 'La pregunta «Sustituir / Añadir» de la mesa no se contesta con ⌘1 / ⌘2, Ctrl, ⌥ ni con la tecla mantenida; con 1 o 2 a secas, sí (D-078, D-114)', async () => {
    await tablero([pub(1)]);
    let r;
    M._in.askModoHistoria(v => { r = v; });
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'addmode', 3000, 'la pregunta');
    for (const o of [{ meta: true }, { ctrl: true }, { alt: true }]) { tecla('2', o); await espera(20); }
    D.body.dispatchEvent(new W.KeyboardEvent('keydown', { key: '1', repeat: true, bubbles: true, cancelable: true })); await espera(20);
    ok(r === undefined && dialogo() && dialogo().dataset.dlg === 'addmode', 'la pregunta se contestó con un atajo: ' + r);
    tecla('2'); await hasta(() => r !== undefined, 1000, 'la respuesta (el elegido en terracota, D-194)');
    igual(r, 'anadir', 'el 2 a secas no contestó «Añadir»');
  });

  prueba('M52', 'Cada módulo dice que cargó entero (MESA_CARGA «ok»), y uno que lanza un error al ejecutarse queda en «fallo» y no en «Cargando…» (D-115)', async () => {
    await tablero([pub(1)]);
    const C = () => W.MESA_CARGA || {};
    await hasta(() => ['motor', 'diseno', 'libre', 'calendario', 'revisar', 'historias', 'carpetas', 'descargar', 'controles', 'escritura', 'sesiones', 'web'].every(k => C()[k] === 'ok'), 6000, 'todos los módulos en «ok»: ' + json(C()));
    // un módulo que llega pero falla al ejecutarse: el aviso de la mesa (index.html) lo marca «fallo»
    W.dispatchEvent(new W.ErrorEvent('error', { message: 'roto', filename: location.origin + '/revisar.js?v=9', error: new Error('roto') }));
    igual(C().revisar, 'ok', 'un error después de cargar marcó «fallo» a un módulo que ya estaba');
    delete C().revisar;
    W.dispatchEvent(new W.ErrorEvent('error', { message: 'roto', filename: location.origin + '/revisar.js?v=9', error: new Error('roto') }));
    igual(C().revisar, 'fallo', 'un error al ejecutarse no marcó el módulo');
    C().revisar = 'ok';
  });

  prueba('D20', 'El zoom de una diapositiva diseñada movido antes de que su vista esté lista no se queda marcando un zoom que la foto no tiene (E12)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d20a.jpg', 4000, 5000), await foto('d20b.jpg', 1080, 1350)], textos('D20', 'Portada', 'Ficha'));
      const f = slot('r1').design.slides[0].src;
      M._in.openDetail('r1', 0);
      const z = q('.detail .zoomr'), st = q('.detail .stage');
      ok(z && st && st.dataset.live, 'la ventana no tiene la vista en vivo del diseño');
      z.value = '2'; z.dispatchEvent(new W.Event('input', { bubbles: true }));   // en el mismo instante: la vista aún se prepara
      const zc = (((M._in.S.crops || {})[f]) || {}).z || 1;
      cerca(+z.value, zc, 0.001, 'el control marca un zoom que la foto no tiene');
      M._in.closeDetail();
    });
  });

  // ---------- «Editar …» con una foto que falta (mesa 3.94, D-123) ----------
  const dzAbierto = (ms = 8000) => hasta(() => M.diseno.abierto() && q('.dz'), ms, 'el diseñador abierto');
  const dzCerrar = async () => { M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar el diseñador'); };
  const sinPideClaude = m => ok(!/pídele a Claude que elija/.test(m || ''), 'el aviso todavía manda a Claude: ' + m);

  prueba('D21', '«Editar diapositivas» con una diapositiva sin foto abre el editor en capas con su «Foto» vacía y el aviso; la casilla sigue con sus imágenes; al ponerle la foto y aplicar, la casilla se actualiza y todo es un paso de ⌘Z (D-193, que sustituye D-123)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d21a.jpg', 1080, 1350), await foto('d21b.jpg', 1080, 1350)], textos('D21', 'Portada', 'Ficha'));
      const viejas = slot('r1').photos.slice();
      const c = await M.diseno.cargar('r1', { slides: textos('D21', 'Portada', 'Ficha', 'Nueva') }); ok(c && !c.error, 'cargar() falló: ' + json(c));
      igual(estadoDz('r1'), 'chg', 'los textos nuevos sin aplicar');
      const ap = await M.diseno.aplicar('r1');
      igual([ap.error, ap.diapositiva, ap.faltan], ['Falta la foto de la diapositiva 3: añádela y pulsa «Aplicar a la casilla».', 3, [3]], 'el error de aplicar() por la API (no cambia)');
      const [nueva] = await M.addFiles([await foto('d21c.jpg', 1080, 1350)]);
      const h0 = M._test.hist().undo;
      M._in.openDetail('r1', 0);
      await pulsar('.detail [data-act="editar"]');
      await abierto();
      ok(!M.diseno.abierto(), 'abrió el diseñador');
      ok(toastCon(/^Falta la foto de la diapositiva 3: suéltala en ella o elígela en la bandeja\./), 'sin el aviso de la foto que falta');
      igual([dzFoto(2).src, compDe(2).els.map(e => e.t)], [null, ['foto', 'diseno']], 'la diapositiva 3 no abrió con su «Foto» vacía');
      igual(slot('r1').photos, viejas, 'la casilla cambió sin aplicar');
      accion('sl', { i: '2' }); await espera(30);
      ed().pick = { modo: 'fill', id: dzFoto(2).id }; accion('pickf', { f: nueva });
      await hasta(() => dzFoto(2).src === nueva, 3000, 'la foto en su capa');
      igual(slot('r1').photos, viejas, 'la casilla cambió al elegir la foto');
      await aplicarEd();
      igual(estadoDz('r1'), 'ok', 'no se aplicó');
      igual(slot('r1').design.slides[2].src, nueva, 'la foto no fue a la diapositiva 3');
      igual(slot('r1').photos, salida('r1'), 'la casilla no lleva las imágenes nuevas');
      igual(salida('r1').length, 3, 'las 3 imágenes');
      igual(M._test.hist().undo, h0 + 1, 'abrir, ponerle la foto y aplicar no son un paso de ⌘Z');
      M._test.undo();
      igual(slot('r1').photos, viejas, '⌘Z no devolvió las imágenes de antes');
      igual(estadoDz('r1'), 'chg', '⌘Z no dejó el diseño pendiente');
      M._in.closeDetail();
    });
  });

  prueba('D22', 'Con varias diapositivas sin foto, el aviso las nombra todas y el editor abre en capas; cerrar sin aplicar deja la casilla como estaba; ⌘E lo abre igual; aplicar() por la API sigue diciendo cuáles faltan (D-193, D-123)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d22a.jpg', 1080, 1350)], textos('D22', 'Portada', 'Dos', 'Tres', 'Cuatro'), false);
      const crudas = slot('r1').photos.slice();
      const r = await M.libre.abrir('r1', 0);
      ok(r && r.ok && !r.disenador, 'abrir() no abrió el editor: ' + json(r));
      await abierto();
      ok(toastCon(/Faltan las fotos de las diapositivas 2, 3 y 4: suéltalas en ellas o elígelas en la bandeja\./), 'el aviso no las nombra todas');
      igual([1, 2, 3].map(i => dzFoto(i).src), [null, null, null], 'sus «Foto» no están vacías');
      await cerrarEd();
      igual(slot('r1').photos, crudas, 'la casilla cambió');
      M._in.openDetail('r1', 0); tecla('e', { meta: true });
      await abierto();
      ok(!M.diseno.abierto(), '⌘E abrió el diseñador');
      await cerrarEd(); M._in.closeDetail();
      const e = await M.diseno.aplicar('r1');
      igual([e.diapositiva, e.faltan], [2, [2, 3, 4]], 'aplicar() por la API');
      sinPideClaude(e.error);
    });
  });

  prueba('D23', 'La portada de un reel diseñado sin foto: «Editar portada» abre el editor en capas con «Falta la foto de la portada»; al ponerla y aplicar, el reel tiene su portada (D-193, D-123)', async () => {
    await tablero([pub(1, 'Reel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [], [{ titulo: 'Reel D23' }], false);
      igual([slot('r1').photos.length, slot('r1').design.slides[0].src || null], [0, null], 'el reel sin foto');
      const [nueva] = await M.addFiles([await foto('d23a.jpg', 1080, 1920)]);
      M._in.openDetail('r1', 0);
      await pulsar('.detail [data-act="editar"]');
      await abierto();
      ok(!M.diseno.abierto(), 'abrió el diseñador');
      ok(toastCon(/^Falta la foto de la portada: suéltala en ella o elígela en la bandeja\./), 'sin el aviso de la portada');
      igual(slot('r1').photos.length, 0, 'la casilla del reel cambió sin aplicar');
      accion('tr-add', { f: nueva });                       // un clic en la foto de la bandeja: va a su «Foto»
      await hasta(() => dzFoto(0).src === nueva, 3000, 'la foto en la portada');
      await aplicarEd();
      igual(estadoDz('r1'), 'ok', 'no se aplicó la portada');
      igual(slot('r1').photos, salida('r1'), 'la casilla no lleva la portada');
      igual(salida('r1').length, 1, 'una portada');
      M._in.closeDetail();
    });
  });

  prueba('D24', 'Una diapositiva cuya foto ya no está en la mesa cuenta como foto que falta: su «Foto» abre vacía y el aviso la nombra; ver() por la API sigue diciendo que falta (D-193, D-123)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d24a.jpg', 1080, 1350), await foto('d24b.jpg', 1080, 1350)], textos('D24', 'Portada', 'Ficha'), false);
      const f = slot('r1').design.slides[1].src;
      await M._in.idbDel('files', f); delete M.files[f];
      const r = await M.libre.abrir('r1', 0);
      ok(r && r.ok && !r.disenador, 'no abrió el editor: ' + json(r));
      await abierto();
      ok(toastCon(/Falta la foto de la diapositiva 2: suéltala en ella o elígela en la bandeja\./), 'el aviso no la nombra');
      igual(dzFoto(1).src, null, 'su «Foto» no abre vacía');
      await cerrarEd();
      const v = await M.diseno.ver('r1', 2); ok(v && v.error && v.faltan, 'ver() de la diapositiva sin foto: ' + json(v)); sinPideClaude(v.error);
    });
  });

  prueba('D25', 'Sin la foto final del cliente, «Editar diapositivas» sigue sin abrir nada y dice por qué (D-089, D-193)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d25a.jpg', 1080, 1350), await foto('d25b.jpg', 1080, 1350)], [...textos('D25', 'Portada', 'Ficha'), { tipo: 'final', titulo: 'Final D25' }], false);
      const crudas = slot('r1').photos.slice();
      const r = await M.libre.abrir('r1', 0);
      igual(r && r.error, 'Falta la foto final del cliente: pídele a Claude que la fije.', 'el error');
      ok(!ed() && !M.diseno.abierto(), 'abrió el editor o el diseñador');
      igual(slot('r1').photos, crudas, 'la casilla cambió');
    });
  });

  prueba('D26', 'Con la mesa en otra ventana (mirando, D-558), «Editar diapositivas» de un diseño sin foto no abre nada y dice lo de siempre (D-123)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    try {
      await conKitPrueba(async () => {
        await disenada('r1', [await foto('d26a.jpg', 1080, 1350)], textos('D26', 'Portada', 'Ficha'), false);
        await vvOtra();
        const r = await M.libre.abrir('r1', 0);
        igual(r && r.error, 'La mesa está abierta en otra pestaña: pulsa «Usar aquí» antes de editar.', 'el error');
        ok(!ed() && !M.diseno.abierto(), 'abrió el editor o el diseñador');
        const a = await M.diseno.abrir('r1', { faltaFoto: true });
        ok(a && a.error && /otra pestaña/.test(a.error) && !M.diseno.abierto(), 'el diseñador abrió en una pestaña pausada: ' + json(a));
      });
    } finally { await vvUsar(); }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
