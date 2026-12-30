'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- Las campañas (D-391): sus datos (IndexedDB 33, archivo v28) ----------
  const cmEsp = async (id, txt) => { const P = M.personal._p; await P.hacer([{ id, despues: { id, tipo: 'esporadico', txt, creada: '2026-09-01T09:00:00.000Z', at: new Date().toISOString() } }]); };
  prueba('CM1', 'Las campañas (D-391): MESA.campanas.cargar lo comprueba todo antes de escribir (una mala, un cliente desconocido o una fecha mal no dejan nada); ver da sus fechas del primer al último hito, lo oculto de serie y un id de 16 hex por entregable; vale también para un esporádico', async () => {
    await tablero([pub(1)]); await sinTareas(); await M._test.campBorrarTodo();
    try {
      const mal = await M.campanas.cargar([{ cliente: CLIENTE, nombre: 'Buena', ancla: { fecha: '2026-12-10' } }, { cliente: CLIENTE, nombre: 'Mala', ancla: { fecha: '2026-12-10' }, entregables: [{ nombre: 'x', estado: 'raro' }] }]);
      ok(mal && mal.error, 'una lista con una mala se carga: ' + json(mal));
      igual((await M.campanas.ver()).length, 0, 'de una lista mala se escribió algo');
      const sin = await M.campanas.cargar([{ cliente: 'cliente-que-no-existe', nombre: 'X', ancla: { fecha: '2026-12-10' } }]);
      ok(sin && sin.error && /desconocido/.test(sin.error), 'un cliente desconocido: ' + json(sin));
      const sinF = await M.campanas.cargar([{ cliente: CLIENTE, nombre: 'X', ancla: { fecha: '10/12/2026' } }]); ok(sinF && sinF.error, 'una fecha mal: ' + json(sinF));
      const r = await M.campanas.cargar([{ cliente: CLIENTE, nombre: 'Apertura de prueba', ancla: { fecha: '2026-12-10', aprox: true }, hitos: [{ nombre: 'Preventa', d: -30 }, { nombre: 'Apertura', d: 0, ancla: true }, { nombre: 'Torneo', d: 5, dias: 2 }], entregables: [{ nombre: 'Anuncio', tipo: 'Anuncio', d: -20, estado: 'aprobar' }] }]);
      ok(r && r.ok, 'no se carga: ' + json(r));
      const v = await M.campanas.ver(CLIENTE);
      igual([v.length, v[0].nombre, v[0].fechas, v[0].ocultos, /^[0-9a-f]{16}$/.test(v[0].entregables[0].id), v[0].hitos.length, v[0].ancla], [1, 'Apertura de prueba', ['2026-11-10', '2026-12-16'], { brief: true, creadores: true, anuncio: true }, true, 3, { fecha: '2026-12-10', aprox: true }], 'lo cargado');
      igual(M._in.camp.fecha(v[0], v[0].entregables[0]), '2026-11-20', 'la fecha D−20 de un entregable');
      await cmEsp('espcm1', 'Esporádico de campaña');
      const re = await M.campanas.cargar([{ cliente: 'espcm1', nombre: 'Del esporádico', diaClave: 'Inauguración', ancla: { fecha: '2027-01-15' } }]);
      ok(re && re.ok, 'un esporádico no puede tener campaña: ' + json(re));
      const ve = await M.campanas.ver('espcm1');
      igual([ve.length, ve[0].hitos[0].nombre, ve[0].hitos[0].d, ve[0].hitos[0].ancla, ve[0].fechas], [1, 'Inauguración', 0, true, ['2027-01-15', '2027-01-15']], 'la campaña del esporádico, con su día clave');
    } finally { await M._test.campBorrarTodo(); await sinTareas(); }
  });
  prueba('CM2', 'Las campañas viajan (D-391; archivo v28): exportar lleva cada campaña, su lápida, las fotos de sus entregables y el campo `campana` de una sesión y de un cobro, e importar lo trae; lo de aquí más nuevo gana; un archivo v27 se sigue importando y uno con una campaña rota no', async () => {
    await tablero([pub(1)]); await sinTareas(); await M._test.campBorrarTodo();
    try {
      const r = await M.campanas.cargar([{ id: 'ca-cm2a', cliente: CLIENTE, nombre: 'Con foto', ancla: { fecha: '2026-12-10' }, entregables: [{ id: '00112233aabbccdd', nombre: 'Fotos del día', tipo: 'Fotos', d: 1, fotos: [{ id: 'tfcm2a', w: 40, h: 50 }] }] }, { id: 'ca-cm2b', cliente: CLIENTE, nombre: 'Borrada', ancla: { fecha: '2026-12-10' } }]);
      ok(r && r.ok, json(r));
      const fb = await foto('cm2', 40, 50);
      await M._in.idbPut('tfotos', 'tfcm2a', { id: 'tfcm2a', w: 40, h: 50, blob: fb, campana: 'ca-cm2a', t: Date.now() });
      ok(await M._in.camp.borrar('ca-cm2b'), 'no se borra');
      const s = await M.sesiones._test.crear({ txt: 'Sesión de la campaña', clase: 'foto', fecha: '2026-12-05', cliente: CLIENTE });
      const s0 = await M._in.idbGet('tareas', s.id); await M._in.idbPut('tareas', s.id, { ...s0, campana: 'ca-cm2a' });
      await M._in.idbPut('cobros', 'cocm2', { id: 'cocm2', cliente: CLIENTE, periodo: '', concepto: 'Campaña de prueba', creada: '2026-11-01', importe: 1200, emitida: '', vence: '', cobrada: '', campana: 'ca-cm2a', at: new Date().toISOString() });
      await M.flush();
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      const ca = (d.campanas || []).find(x => x.id === 'ca-cm2a'), cb = (d.campanas || []).find(x => x.id === 'ca-cm2b');
      ok(ca && cb && cb.borrado === true, 'no viajan la campaña o su lápida: ' + json(d.campanas));
      ok(ca.entregables[0].fotos[0] && typeof ca.entregables[0].fotos[0].data === 'string' && ca.entregables[0].fotos[0].data.length > 50, 'la foto del entregable no viaja');
      igual([(d.tareas.find(x => x.id === s.id) || {}).campana, (d.cobros.find(x => x.id === 'cocm2') || {}).campana], ['ca-cm2a', 'ca-cm2a'], 'la campaña de la sesión o del cobro');
      await M._test.campBorrarTodo(); await sinTareas(); await M._test.cobBorrarTodo();
      const im = await M.importData(d, { confirm: false }); ok(im && !im.error, 'no se importa: ' + json(im));
      const v = await M.campanas.ver(CLIENTE), f = await M._in.idbGet('tfotos', 'tfcm2a');
      igual([v.length, v[0] && v[0].id, v[0] && v[0].entregables[0].fotos[0]], [1, 'ca-cm2a', { id: 'tfcm2a', w: 40, h: 50 }], 'lo importado');
      ok(f && f.campana === 'ca-cm2a' && f.blob && f.blob.size > 50, 'la foto del entregable no llega a tfotos: ' + json(f && { c: f.campana, t: f.blob && f.blob.size }));
      igual((await M._in.idbGet('campanas', 'ca-cm2b') || {}).borrado, true, 'la lápida no llega');
      igual([((await M._in.idbGet('tareas', s.id)) || {}).campana, ((await M._in.idbGet('cobros', 'cocm2')) || {}).campana], ['ca-cm2a', 'ca-cm2a'], 'la campaña de la sesión o del cobro importados');
      // lo de aquí, más nuevo, gana
      await M._in.camp.cambiar('ca-cm2a', { nombre: 'Cambiada aquí' });
      const im2 = await M.importData(d, { confirm: false }); ok(im2 && !im2.error, json(im2));
      igual((await M.campanas.ver(CLIENTE))[0].nombre, 'Cambiada aquí', 'el archivo viejo pisó lo de aquí');
      // un archivo v27 se importa; una campaña rota, no
      const v27 = { ...d, v: 27 }; delete v27.campanas;
      const i27 = await M.importData(v27, { confirm: false }); ok(i27 && !i27.error, 'un archivo v27 no se importa: ' + json(i27));
      const roto = { ...d, campanas: [{ id: 'ca-rota', cliente: CLIENTE, nombre: 'Rota', at: 'nunca' }] };
      const ir = await M.importData(roto, { confirm: false }); ok(ir && ir.error && /dañado/.test(ir.error), 'una campaña rota se importa: ' + json(ir));
    } finally { await M._test.campBorrarTodo(); await sinTareas(); await M._test.cobBorrarTodo(); }
  });
  prueba('CM3', 'La limpieza de las fotos de las sesiones cuenta las de los entregables (D-391): suelta desde hace días, la de un entregable sigue y se recupera tras dos arranques; una de nadie se va', async () => {
    await tablero([pub(1)]); await sinTareas(); await M._test.campBorrarTodo();
    try {
      await M.campanas.cargar([{ id: 'ca-cm3', cliente: CLIENTE, nombre: 'Limpieza', ancla: { fecha: '2026-12-10' }, entregables: [{ id: 'aabbccddeeff0011', nombre: 'Con foto', fotos: [{ id: 'tfcm3a', w: 4, h: 5 }] }] }]);
      const viejo = Date.now() - 3 * 864e5, b = await foto('cm3', 4, 5);
      await M._in.idbPut('tfotos', 'tfcm3a', { id: 'tfcm3a', w: 4, h: 5, blob: b, campana: 'ca-cm3', t: viejo, suelta: viejo });
      await M._in.idbPut('tfotos', 'tfcm3b', { id: 'tfcm3b', w: 4, h: 5, blob: b, t: viejo, suelta: viejo });
      await M.sesiones._test.limpiar(); await M.sesiones._test.limpiar();
      const a = await M._in.idbGet('tfotos', 'tfcm3a'), z = await M._in.idbGet('tfotos', 'tfcm3b');
      ok(a && !a.suelta, 'la foto del entregable se borró o sigue suelta'); ok(!z, 'la de nadie no se borró');
    } finally { await M._test.campBorrarTodo(); await sinTareas(); }
  });
  prueba('CM4', 'Un cliente con campañas no se elimina (D-391): lo dice; sin ellas, sí', async () => {
    await tablero([pub(1)]); await M._test.campBorrarTodo();
    const nuevo = 'prueba-cm4';
    try {
      await M.addClient({ id: nuevo, name: 'Cliente CM4' });
      await M.campanas.cargar([{ id: 'ca-cm4', cliente: nuevo, nombre: 'La suya', ancla: { fecha: '2026-12-10' } }]);
      const r = await M.removeClient(nuevo); ok(typeof r === 'string' && /campaña/.test(r), 'se elimina con su campaña: ' + json(r));
      ok((await M.clients()).some(c => c.id === nuevo), 'el cliente ya no está');
      await M._in.camp.borrar('ca-cm4');
      const r2 = await M.removeClient(nuevo); ok(r2 === true || !(typeof r2 === 'string' && /No se puede/.test(r2)), 'sin campaña no se elimina: ' + json(r2));
    } finally { await M._test.campBorrarTodo(); if ((await M.clients()).some(c => c.id === nuevo)) await M.removeClient(nuevo); }
  });
  prueba('CM5', 'Mover el día clave de una campaña (D-391): lo que va por D±n se mueve con él; un entregable hecho y un hito ya pasado se quedan en su día, ahora fijo; lo que tiene fecha fija no se mueve', async () => {
    await tablero([pub(1)]); await M._test.campBorrarTodo();
    try {
      relojEn('2026-11-20T10:00:00+01:00');
      await M.campanas.cargar([{ id: 'ca-cm5', cliente: CLIENTE, nombre: 'Ancla', ancla: { fecha: '2026-12-10' }, hitos: [{ id: 'h-pasado', nombre: 'Primer contenido', d: -30 }, { id: 'h-pre', nombre: 'Preventa', d: -10 }, { id: 'h-ap', nombre: 'Apertura', d: 0, ancla: true }],
        entregables: [{ id: '1111111111111111', nombre: 'Hecho', d: -15, estado: 'hecho' }, { id: '2222222222222222', nombre: 'Por hacer', d: 2 }, { id: '3333333333333333', nombre: 'Fijo', fecha: '2026-12-01' }] }]);
      await M._in.camp.ancla('ca-cm5', '2026-12-20');
      const c = (await M.campanas.ver(CLIENTE))[0], F = x => M._in.camp.fecha(c, x), h = id => c.hitos.find(x => x.id === id), e = id => c.entregables.find(x => x.id === id);
      igual([F(h('h-pasado')), F(h('h-pre')), F(h('h-ap')), F(e('1111111111111111')), F(e('2222222222222222')), F(e('3333333333333333'))], ['2026-11-10', '2026-12-10', '2026-12-20', '2026-11-25', '2026-12-22', '2026-12-01'], 'las fechas tras mover el día clave');
      igual([h('h-pasado').fecha, e('1111111111111111').fecha], ['2026-11-10', '2026-11-25'], 'lo hecho o pasado no se quedó fijo');
    } finally { relojVuelve(); await M._test.campBorrarTodo(); }
  });

  prueba('CM6', 'La página de un esporádico con campañas (D-391): un solo «+ Nuevo» (Campaña · Sesión · Reunión · Tarea · Nota); «Campaña» pide nombre, día clave y fecha, y crea la campaña; arriba, una línea por campaña con su nombre, sus fechas y lo que falta; la de otro cliente no sale', async () => {
    await tablero([pub(1)]); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e } = await epCliente('cm6esp', 'Esporádico CM6');
      await M.campanas.cargar([{ cliente: CLIENTE, nombre: 'La de otro', ancla: { fecha: '2026-12-10' } }]);
      await epAbre(e.id);
      ok(!q('.pp-ep .cmp-linea'), 'sin campañas sale una línea');
      q('[data-pp="ep-nuevo"]').click();
      const menu = await hasta(() => q('.pp-menu'), 3000, 'el menú de «+ Nuevo»');
      igual([...menu.querySelectorAll('button')].map(b => b.dataset.a), ['ep-campana', 'ep-sesion', 'ep-reunion', 'ep-tarea', 'ep-nota'], 'lo que ofrece «+ Nuevo»');
      igual(menu.querySelectorAll('hr').length, 2, 'sus separaciones');
      menu.querySelector('[data-a="ep-campana"]').click();
      const f = await hasta(() => q('.detail[data-dlg="cmp-nueva"] form.cmp-nf'), 3000, 'el diálogo «Nueva campaña»');
      f.querySelector('#cmp-nf-nom').value = 'Apertura del local';
      const fe = f.querySelector('#cmp-nf-fecha'); fe.value = '2027-01-20'; fe.dispatchEvent(new W.Event('change', { bubbles: true }));
      f.querySelector('#cmp-nf-aprox').checked = true;
      f.requestSubmit();
      await hasta(() => q('.pp-ep.cmp'), 4000, 'crear no abre la página de la campaña');   // its page, empty (D-392); «‹» back to its client's
      igual(q('.pp-ep.cmp [data-pp="cmp-volver"]').textContent.trim(), 'Esporádico CM6', 'su vuelta');
      q('.pp-ep.cmp [data-pp="cmp-volver"]').click();
      const l = await hasta(() => q(`.pp-ep[data-esp="${e.id}"] .cmp-linea`), 4000, 'la línea de la campaña');
      const v = await M.campanas.ver(e.id);
      igual([v.length, v[0].nombre, v[0].ancla, v[0].hitos[0].nombre, v[0].hitos[0].ancla], [1, 'Apertura del local', { fecha: '2027-01-20', aprox: true }, 'Apertura', true], 'la campaña creada');
      ok(/Apertura del local/.test(l.textContent) && /20 ene/.test(l.textContent) && /faltan 62 días/.test(l.textContent), 'su línea: ' + l.textContent);
      igual(qa(`.pp-ep[data-esp="${e.id}"] .cmp-linea`).length, 1, 'sale también la de otro cliente');
      { const d = l.querySelector('.cmp-dato'), t = D.createElement('i'); t.style.color = 'var(--acc-ink)'; l.append(t); const ac = W.getComputedStyle(t).color; t.remove(); ok(d && W.getComputedStyle(d).color === ac && ac !== W.getComputedStyle(l).color, 'lo que falta no va acentuado'); }   // al día a propósito (D-740): el acento lo da la terracota, no el peso
    } finally { relojVuelve(); await M._test.campBorrarTodo(); await epFin(); }
  });

  // ---------- la página de una campaña (D-392): el tablero A1, en el sitio de la página personal ----------
  // un cliente mensual con tres meses (dic publicado, ene a medias, feb por hacer) y su campaña con todo lo del dibujo
  async function cnTableros() {
    await tablero([pub(1, 'Foto', 3, '2026-12'), pub(2, 'Carrusel', 8, '2026-12')], { mes: '2026-12' });
    for (const id of ['r1-2026-12', 'r2-2026-12']) M.setEstado(id, 'publicado');
    await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2027-01', slots: [pub(1, 'Foto', 2, '2027-01'), pub(2, 'Foto', 19, '2027-01')], past: [], force: true });
    M.setEstado('r1-2027-01', 'publicado'); await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2027-02', slots: [pub(1, 'Reel', 4, '2027-02')], past: [], force: true });
    await M.flush();
  }
  async function cnCamp(o = {}) {
    const r = await M.campanas.cargar([{ cliente: o.cliente || CLIENTE, nombre: 'Campaña de prueba', objetivo: 'Socios nuevos', ancla: { fecha: '2027-02-01', aprox: true },
      hitos: [{ id: 'h-pc', nombre: 'Primer contenido', d: -60 }, { id: 'h-pv', nombre: 'Preventa', d: -30 }, { id: 'h-ap', nombre: 'Apertura', d: 0, ancla: true }, { id: 'h-to', nombre: 'Torneo', d: 5, dias: 2 }, { id: 'h-ci', nombre: 'Cierre', d: 14 }],
      grupos: [{ id: 'g-1', nombre: 'Antes de abrir', hasta: 'h-pv' }, { id: 'g-2', nombre: 'Preventa', hasta: 'h-ap' }, { id: 'g-3', nombre: 'Después', hasta: '' }],
      entregables: [{ id: 'e000000000000001', nombre: 'Fotos de obra', tipo: 'Fotos', fecha: '2026-12-10', estado: 'hecho' }, { id: 'e000000000000002', nombre: 'Anuncio de preventa', tipo: 'Anuncio', fecha: '2027-01-12', estado: 'aprobar' },
        { id: 'e000000000000003', nombre: 'Cuenta atrás', tipo: 'Historias', d: -7 }, { id: 'e000000000000004', nombre: 'Cartel', tipo: 'Otro', fecha: '2027-01-05' }],
      acciones: [{ id: 'a-1', txt: 'Torneo inaugural', estado: 'si', cuando: '6–7 feb' }, { id: 'a-2', txt: 'Concurso', estado: 'idea' }],
      creadores: o.sinCreadores ? [] : [{ id: 'k-1', quien: '@cn.ejemplo', entrega: '2 reels', recibe: 'Un mes', estado: 'confirmado', derechos: true }],
      numeros: { leads: { meta: 300, real: 84 }, anuncio: { nombre: 'Anuncio', eur: 600, desde: '2027-01-02', hasta: '2027-01-31' } } }]);
    ok(r && r.ok, 'no se cargó la campaña: ' + json(r));
    return r.campanas[0].id;
  }
  async function cnAbre(id, de) { ok(M.campanasUI.abrir(id, de || { t: 'pp' }), 'no se abre su página'); await M.personal.render(); return hasta(() => q(`.pp .pp-ep.cmp[data-cmp="${id}"]`), 3000, 'la página de la campaña'); }
  const cnGet = async id => (await M.campanas.ver()).find(c => c.id === id);
  const cnFin = async () => { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } M._in.closeDetail(); paginaCerrada(); relojVuelve(); await M._test.campBorrarTodo(); await sinTareas(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); };
  const cnZ = async sh => { D.body.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'z', metaKey: true, shiftKey: !!sh, bubbles: true, cancelable: true })); await espera(150); await M.personal.render(); };
  const cnTxt = el => (el ? el.innerText : '').replace(/\s+/g, ' ').trim();

  prueba('CN1', 'La página de una campaña (D-392): en el sitio de la página personal; «‹ <cliente>», su nombre, sus fechas, cuánto falta y su objetivo; la línea de tiempo con sus hitos (el día clave con ≈ y D), «Hoy» y sus sesiones; tres columnas (Entregables · Brief y Calendario · Acciones y Números); «‹» vuelve a donde se abrió (la página del esporádico o la personal) y la pestaña lo recuerda', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      const s = await M.sesiones._test.crear({ txt: 'Gimnasio', clase: 'fotovideo', fecha: '2027-01-14', hora: '10:00', cliente: CLIENTE });
      await M.personal._p.cambiar(s.id, x => { x.campana = id; return x; });
      const ep = await cnAbre(id);
      ok(M.personal.abierta() && q('.pp').classList.contains('pp-cmp-on') && !dialogo(), 'no está en el sitio de la página');
      igual(cnTxt(ep.querySelector('[data-pp="cmp-volver"]')), NOMBRE, 'la vuelta');
      igual(cnTxt(ep.querySelector('.cmp-nom')), 'Campaña de prueba', 'su nombre');
      const p = cnTxt(ep.querySelector('.cmp-t p'));
      ok(/3 dic – 15 feb/.test(p) && /faltan 22 días/.test(p) && /Socios nuevos/.test(p), 'la línea bajo el nombre: ' + p);
      const hs = qa('.cmp-tl [data-pp="cmp-hito"]').map(h => h.querySelector('b').textContent + ' ' + h.querySelector('.cmp-sub').textContent);   // its date even when the label is short (D-392)
      igual(hs.length, 5, 'sus hitos: ' + json(hs));
      ok(hs.some(t => /^Apertura ≈ 1 feb · D$/.test(t)) && hs.some(t => /^Torneo 6–7 feb · D\+5$/.test(t)) && hs.some(t => /^Preventa 2 ene · D−30$/.test(t)), 'los hitos y su D: ' + json(hs));
      ok(/Hoy 10 ene · D−22/.test(cnTxt(q('.cmp-tl .cmp-hoyl'))), '«Hoy»: ' + cnTxt(q('.cmp-tl .cmp-hoyl')));
      ok(/Gimnasio 14 ene · 10:00/.test(cnTxt(q(`.cmp-tl [data-pp="cmp-cita"][data-id="${s.id}"]`))), 'su sesión en la línea');
      igual(qa('.cmp-cols > .cmp-col').map(c => [...c.querySelectorAll(':scope > .cmp-k')].map(k => k.dataset.ap).join('+')), ['entregables', 'brief+calendario', 'acciones+numeros'], 'sus columnas');
      igual(JSON.parse(W.sessionStorage.getItem('mesa-pp-camp')).id, id, 'la pestaña no la recuerda');
      q('[data-pp="cmp-volver"]').click(); await espera(60);
      ok(M.personal.abierta() && !q('.pp-ep.cmp') && !q('.pp').classList.contains('pp-cmp-on'), '«‹» no vuelve a la página personal');
      ok(!W.sessionStorage.getItem('mesa-pp-camp'), 'la pestaña sigue recordándola');
      // from a sporadic client's line: back to its page
      const { e } = await epCliente('cn1esp', 'Esporádico CN1', { sinCobro: true });
      const id2 = (await M.campanas.cargar([{ cliente: e.id, nombre: 'La del esporádico', ancla: { fecha: '2027-01-20' } }])).campanas[0].id;
      await epAbre(e.id); const l = await hasta(() => q(`.pp-ep[data-esp="${e.id}"] .cmp-linea[data-cmp="${id2}"]`), 3000, 'su línea');
      l.click(); await hasta(() => q(`.pp-ep.cmp[data-cmp="${id2}"]`), 3000, 'la campaña del esporádico');
      igual(cnTxt(q('[data-pp="cmp-volver"]')), 'Esporádico CN1', 'su vuelta');
      q('[data-pp="cmp-volver"]').click(); await hasta(() => q(`.pp-ep[data-esp="${e.id}"]`), 3000, 'la vuelta a su página');
    } finally { await cnFin(); }
  });

  prueba('CN2', 'Entregables de una campaña (D-392): por grupos que acaban en un hito; las publicaciones de su tablero entre sus fechas salen solas con su icono y cuentan («N de M»); un grupo hecho, plegado; «En el feed» con su cuenta; marcar uno hecho es un paso de ⌘Z, que no alcanza el tablero', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(); const ep = await cnAbre(id);
      const E = ep.querySelector('[data-ap="entregables"]');
      igual(cnTxt(E.querySelector('.cmp-kh .cmp-n')), '4 de 9', 'su cuenta (4 escritos y 5 del tablero; 1 hecho y 3 publicados)');
      const pl = E.querySelector('[data-pp="cmp-plg"][data-k="g:g-1"]');
      ok(pl && /Antes de abrir/.test(cnTxt(pl)) && /3 de 3/.test(cnTxt(pl)), 'el grupo hecho no está plegado: ' + cnTxt(pl));
      ok(E.querySelector('.cmp-g[data-g="g-2"]') && /Preventa/.test(cnTxt(E.querySelector('.cmp-g[data-g="g-2"]'))), 'el grupo de la preventa');
      const pubs = qa('[data-ap="entregables"] [data-pp="cmp-pub"].cmp-r').map(b => b.dataset.slot);
      ok(pubs.includes('r2-2027-01') && pubs.includes('r1-2027-02') && !pubs.includes('r1-2026-12'), 'las publicaciones que no están hechas, de su tablero: ' + json(pubs));
      ok(E.querySelector('[data-pp="cmp-pub"][data-slot="r2-2027-01"] .cmp-tb svg'), 'sin el icono del tablero');
      ok(/En el feed 5 · 3 publicadas/.test(cnTxt(E.querySelector('.cmp-feed .cmp-fh'))), '«En el feed»: ' + cnTxt(E.querySelector('.cmp-feed .cmp-fh')));
      igual(qa('.cmp-feed .cmp-tira [data-pp="cmp-pub"]').length, 5, 'su tira');
      pl.click(); await hasta(() => q('[data-ap="entregables"] .cmp-g[data-g="g-1"]'), 2000, 'el grupo desplegado');
      // marcar uno hecho: un paso de ⌘Z
      q('[data-pp="cmp-ehecho"][data-id="e000000000000004"]').click();
      await hasta(async () => (await cnGet(id)).entregables.find(x => x.id === 'e000000000000004').estado === 'hecho', 3000, 'marcado');
      await hasta(() => /5 de 9/.test(cnTxt(q('[data-ap="entregables"] .cmp-kh .cmp-n'))), 2000, 'la cuenta al día');
      await cnZ(); await hasta(async () => (await cnGet(id)).entregables.find(x => x.id === 'e000000000000004').estado === 'pendiente', 3000, '⌘Z no lo deshace');
      await cnZ(true); await hasta(async () => (await cnGet(id)).entregables.find(x => x.id === 'e000000000000004').estado === 'hecho', 3000, '⇧⌘Z no lo rehace');
      igual(M.personal.ultimo(false, CLIENTE), 0, 'el ⌘Z del tablero alcanza el paso de la campaña');
    } finally { await cnFin(); }
  });

  prueba('CN3', '«+ Nuevo» de una campaña (D-392): Entregable · Hito · Acción · Creador · Sesión · Reunión · Anuncio · Cobro; un entregable «Desde la apertura» guarda D−n y uno nuevo de un grupo nuevo; un hito dura días; un creador sin correo ni teléfono; nada que nombre a otro cliente', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: '2027-01', slots: [pub(9, 'Foto', 9, '2027-01')], past: [], force: true }); await M.flush();
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2027-01', slots: [pub(1, 'Foto', 2, '2027-01'), pub(2, 'Foto', 19, '2027-01')], past: [], force: true }); await M.flush();
      const id = await cnCamp(); await cnAbre(id);
      const menu = async () => { q('[data-pp="cmp-nuevo"]').click(); return hasta(() => q('.pp-menu'), 3000, 'su menú'); };
      let m = await menu();
      igual([...m.querySelectorAll('button')].map(b => b.dataset.a), ['ent', 'hito', 'acc', 'cre', 'ses', 'reu', 'anu', 'cob'], 'lo que ofrece');
      m.querySelector('[data-a="ent"]').click();
      let f = await hasta(() => q('.detail[data-dlg="cmp-ent"] form.cmp-dlg'), 3000, 'el diálogo del entregable');
      f.querySelector('#ce-n').value = 'Vídeo de ' + NOMBRE2; f.querySelector('#ce-d').value = 'D-20'; f.requestSubmit(); await espera(80);
      ok(/nombra a otro cliente/.test(cnTxt(f.querySelector('.ferr'))), 'deja nombrar a otro cliente: ' + cnTxt(f.querySelector('.ferr')));
      f.querySelector('#ce-n').value = 'Vídeo resumen';
      const g = f.querySelector('#ce-g'); g.value = '_nuevo'; g.dispatchEvent(new W.Event('change', { bubbles: true }));
      f.querySelector('#ce-gn').value = 'Lanzamiento'; f.requestSubmit();
      await hasta(() => !dialogo(), 3000, 'el diálogo sigue abierto');
      let c = await cnGet(id), x = c.entregables.find(y => y.nombre === 'Vídeo resumen'), gr = c.grupos.find(y => y.nombre === 'Lanzamiento');
      ok(x && x.d === -20 && x.fecha === undefined && gr && x.grupo === gr.id && /^[0-9a-f]{16}$/.test(x.id), 'el entregable: ' + json(x));
      m = await menu(); m.querySelector('[data-a="hito"]').click();
      f = await hasta(() => q('.detail[data-dlg="cmp-hito"] form.cmp-dlg'), 3000, 'el diálogo del hito');
      f.querySelector('#ch-n').value = 'Fiesta'; f.querySelector('#ch-d').value = 'D+3'; f.querySelector('#ch-u').value = '2'; f.requestSubmit();
      await hasta(() => !dialogo(), 3000, 'el diálogo del hito sigue abierto');
      c = await cnGet(id); x = c.hitos.find(y => y.nombre === 'Fiesta');
      ok(x && x.d === 3 && x.dias === 2, 'el hito: ' + json(x));
      m = await menu(); m.querySelector('[data-a="cre"]').click();
      f = await hasta(() => q('.detail[data-dlg="cmp-cre"] form.cmp-dlg'), 3000, 'el diálogo del creador');
      f.querySelector('#cc-q').value = 'ana@correo.com'; f.requestSubmit(); await espera(60);
      ok(/ni correo ni teléfono/.test(cnTxt(f.querySelector('.ferr'))), 'deja guardar un correo');
      f.querySelector('#cc-q').value = '@ana.ejemplo'; f.querySelector('#cc-e').value = 'Un reel'; f.requestSubmit();
      await hasta(() => !dialogo(), 3000, 'el diálogo del creador sigue abierto');
      c = await cnGet(id); ok(c.creadores.some(k => k.quien === '@ana.ejemplo' && k.estado === 'propuesto'), 'el creador');
      ok(q('.cmp-tab.cmp-on[data-k="creadores"]'), 'tras crear un creador no se ve su pestaña');
      // ⌘Z: the creator goes, then the hito
      await cnZ(); c = await cnGet(id); ok(!c.creadores.some(k => k.quien === '@ana.ejemplo'), '⌘Z no quita el creador');
      await cnZ(); c = await cnGet(id); ok(!c.hitos.some(h => h.nombre === 'Fiesta'), '⌘Z no quita el hito');
    } finally { await cnFin(); }
  });

  prueba('CN4', 'Brief y Calendario de una campaña (D-392): el brief son las preguntas de su reunión (su cuenta, las que faltan con su grupo y en una línea los grupos respondidos) y su ojo es el de «Preguntas»; el calendario recorre solo sus meses, con sus hitos, su anuncio y sus cosas, y un clic en un día abre su ventana', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      const r = await M.sesiones._test.crear({ txt: 'Reunión CN4', clase: 'reunion', fecha: '2026-11-27', hora: '17:30', cliente: CLIENTE });
      await M.personal._p.cambiar(r.id, x => { x.campana = id; const a = x.sesion.apartados.find(y => y.id === 'preguntas'); a.grupos = [{ id: 'g1', nombre: 'Fechas', items: [{ id: 'i1', p: '¿Cuándo?', r: 'Febrero', hecha: true }] }, { id: 'g2', nombre: 'Decisiones', items: [{ id: 'i2', p: '¿Precio?', r: '', hecha: false }, { id: 'i3', p: '¿Logo?', r: 'No', hecha: true }] }]; return x; });
      const ep = await cnAbre(id), B = ep.querySelector('[data-ap="brief"]');
      igual(cnTxt(B.querySelector('.cmp-kh .cmp-n')), '2 de 3', 'su cuenta');
      igual(qa('[data-ap="brief"] button.cmp-q').map(cnTxt), ['¿Precio? Decisiones'], 'las que faltan');
      ok(/Fechas · 1 de 1/.test(cnTxt(B.querySelector('.cmp-q.cmp-hecho'))), 'los grupos respondidos');
      ok(/Reunión del 27 nov/.test(cnTxt(B.querySelector('.cmp-lk'))), 'el enlace a su reunión');
      const ojo = B.querySelector('[data-pp="cmp-ojob"]'); ok(ojo && ojo.classList.contains('on'), 'el brief no sale oculto (su reunión lo oculta de serie)');
      ojo.click(); await hasta(() => { const k = M.personal._p.TK.get(r.id); return k && k.sesion.apartados.find(a => a.id === 'preguntas').visible === true; }, 3000, 'el ojo no es el de «Preguntas»');
      // the calendar: January (today), its arrows within its months
      const C = ep.querySelector('[data-ap="calendario"]');
      igual(cnTxt(C.querySelector('.cmp-mes')), 'enero', 'el mes de hoy');
      ok(C.querySelector('.cmp-dd[data-day="2027-01-02"] .cmp-dia'), 'sin el rombo del hito');
      ok(C.querySelector('.cmp-dd[data-day="2027-01-15"]').classList.contains('cmp-ad'), 'sin el anuncio');
      ok(C.querySelector('.cmp-dd[data-day="2027-01-12"] .cmp-ce.cmp-apr'), 'sin lo que espera aprobación');
      ok(C.querySelector('.cmp-dd[data-day="2027-01-10"]').classList.contains('cmp-hoy'), 'sin hoy');
      q('[data-pp="cmp-mes"][data-d="1"]').click(); await espera(60);
      igual(cnTxt(q('[data-ap="calendario"] .cmp-mes')), 'febrero', 'la flecha');
      ok(q('[data-pp="cmp-mes"][data-d="1"]').disabled, 'pasa de su último mes');
      q('[data-pp="cmp-mes"][data-d="-1"]').click(); await espera(60); q('[data-pp="cmp-mes"][data-d="-1"]').click(); await espera(60);
      igual(cnTxt(q('[data-ap="calendario"] .cmp-mes')), 'diciembre', 'su primer mes');
      ok(q('[data-pp="cmp-mes"][data-d="-1"]').disabled, 'va antes de su primer mes');
      q('[data-pp="cmp-mes"][data-d="1"]').click(); await espera(60);
      const d = q('[data-ap="calendario"] .cmp-dd[data-day="2027-01-12"]');
      d.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
      await hasta(() => M.diaVentana && M.diaVentana.abierta(), 2000, 'su ventana del día');
      M.diaVentana.cerrar();
    } finally { await cnFin(); }
  });

  prueba('CN5', 'Acciones, Creadores y Números de una campaña (D-392): dos pestañas, sin creadores sin la suya; una acción y los leads se escriben en su sitio (Enter guarda, Esc lo deja); el anuncio con su coste por lead; un cobro libre de su cliente, marcado con ella, y su total', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp({ sinCreadores: true }); let ep = await cnAbre(id);
      igual(qa('.cmp-tabs .cmp-tab').map(t => t.dataset.k), ['acciones'], 'sin creadores, su pestaña');
      ok(/Ideas · 1/.test(cnTxt(q('[data-ap="acciones"] [data-k="a:ideas"]'))), 'sus ideas en una línea');
      // its leads in their place
      const edita = async (el, que) => { el.click(); await hasta(() => el.isContentEditable, 3000, que); };   // con el Mac cargado tarda más de 30 ms
      const lr = q('[data-pp="cmp-leads"][data-k="real"]'); await edita(lr, 'los leads no se escriben en su sitio');
      lr.textContent = '90'; lr.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await hasta(async () => (await cnGet(id)).numeros.leads.real === 90, 3000, 'Enter no guarda los leads');
      const lm = q('[data-pp="cmp-leads"][data-k="meta"]'); await edita(lm, 'la meta de leads no se escribe en su sitio');
      lm.textContent = '999'; lm.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await espera(80);
      igual((await cnGet(id)).numeros.leads.meta, 300, 'Esc guarda');
      ok(/6,67 € por lead/.test(cnTxt(q('[data-ap="numeros"] [data-pp="cmp-anuncio"]'))), 'el coste por lead: ' + cnTxt(q('[data-ap="numeros"] [data-pp="cmp-anuncio"]')));
      // an action written in its place
      const at = q('[data-pp="cmp-atxt"][data-id="a-1"]'); await edita(at, 'la acción no se escribe en su sitio'); at.textContent = 'Torneo de apertura';
      at.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await hasta(async () => (await cnGet(id)).acciones.find(a => a.id === 'a-1').txt === 'Torneo de apertura', 3000, 'la acción no se guarda');
      // a payment
      q('[data-pp="cmp-nuevo"]').click(); (await hasta(() => q('.pp-menu [data-a="cob"]'), 3000, 'Cobro')).click();
      const f = await hasta(() => q('.detail[data-dlg="cmp-cob"] form.cmp-dlg'), 3000, 'el diálogo del cobro');
      f.querySelector('#co-c').value = 'Al firmar'; f.querySelector('#co-i').value = '1000'; f.querySelector('#co-ok').checked = true; f.requestSubmit();
      await hasta(() => !dialogo(), 3000, 'el diálogo del cobro sigue abierto');
      const cb = M._in.cob.vivos().find(x => x.campana === id);
      ok(cb && cb.cliente === CLIENTE && cb.periodo === '' && cb.base === 1000 && cb.importe === 1210 && cb.cobrada, 'el cobro: ' + json(cb));
      await M.personal.render();
      ok(/1210 € de 1210 € cobrados|1\.210 € de 1\.210 € cobrados/.test(cnTxt(q('[data-ap="numeros"] [data-ln="cobro"] .cmp-v'))), 'su total: ' + cnTxt(q('[data-ap="numeros"] [data-ln="cobro"] .cmp-v')));
      ok(q('[data-ap="numeros"] [data-pp="cmp-cobro"] .cmp-es.cmp-ok'), 'su estado');
    } finally { await cnFin(); }
  });

  prueba('CN6', 'El nombre de un apartado de una campaña (D-392, como las pestañas de una sesión, D-206): doble clic en su título, Enter guarda y Esc lo deja; vacío vuelve al de serie; el clic derecho «Cambiar el nombre» y «Volver a «…»»; nunca el nombre de otro cliente', async () => {
    await cnTableros(); await hfCli2(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');   // el otro cliente, cuyo nombre no se puede guardar: sola, sin él, caía siempre
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(); await cnAbre(id);
      const h = () => q('[data-pp="cmp-ap"][data-k="entregables"]');
      const dbl = async () => { h().dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true })); await hasta(() => h().isContentEditable, 3000, 'el doble clic no lo escribe'); };   // con el Mac cargado tarda más de 30 ms
      await dbl();
      h().textContent = 'Piezas'; h().dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await hasta(async () => (await cnGet(id)).nombres.entregables === 'Piezas', 3000, 'Enter no guarda');
      await hasta(() => cnTxt(h()) === 'Piezas', 2000, 'el título nuevo');
      await dbl();
      h().textContent = 'Otra cosa'; h().dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await espera(80);
      igual((await cnGet(id)).nombres.entregables, 'Piezas', 'Esc guarda');
      await dbl();
      h().textContent = NOMBRE2; h().dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(120);
      igual((await cnGet(id)).nombres.entregables, 'Piezas', 'guarda el nombre de otro cliente');
      const r = h().getBoundingClientRect();
      h().dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.x + 4, clientY: r.y + 4 }));
      const m = await hasta(() => q('.pp-menu'), 2000, 'su clic derecho');
      igual([...m.querySelectorAll('button')].map(cnTxt), ['Cambiar el nombre', 'Volver a «Entregables»'], 'lo que ofrece');
      m.querySelector('[data-a="serie"]').click();
      await hasta(async () => !(await cnGet(id)).nombres.entregables, 3000, '«Volver a…» no vuelve');
      await hasta(() => cnTxt(h()) === 'Entregables', 2000, 'el de serie');
      await dbl();
      h().textContent = '  '; h().dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(120);
      ok(!(await cnGet(id)).nombres.entregables && cnTxt(h()) === 'Entregables', 'vacío no vuelve al de serie');
    } finally { await cnFin(); }
  });

  prueba('CN7', '«⋯» de una campaña (D-392): «Cambiar la fecha de la apertura…» y «Eliminar campaña», que no pregunta: vuelve a donde se abrió y su aviso con «Deshacer» la devuelve entera; sus sesiones y cobros se quedan', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(), antes = await cnGet(id);
      const s = await M.sesiones._test.crear({ txt: 'Sesión CN7', clase: 'foto', fecha: '2027-01-14', cliente: CLIENTE });
      await M.personal._p.cambiar(s.id, x => { x.campana = id; return x; });
      await cnAbre(id);
      q('[data-pp="cmp-mas"]').click(); const m = await hasta(() => q('.pp-menu'), 2000, 'su menú');
      igual([...m.querySelectorAll('button')].map(cnTxt), ['Cambiar la fecha de la apertura…', 'Eliminar campaña'], 'lo que ofrece');
      m.querySelector('[data-a="del"]').click();
      await hasta(async () => !(await cnGet(id)), 3000, 'no se elimina');
      await hasta(() => !q('.pp-ep.cmp'), 2000, 'sigue su página');
      ok(M.personal._p.TK.get(s.id) && M.personal._p.TK.get(s.id).campana === id, 'su sesión se fue o perdió la campaña');
      const t = await hasta(() => qa('.toast').find(x => /Campaña eliminada/.test(x.textContent)), 2000, 'el aviso');
      const b = [...t.querySelectorAll('button')].find(x => /Deshacer/.test(x.textContent)); ok(b, 'sin «Deshacer»'); b.click();
      await hasta(async () => !!(await cnGet(id)), 3000, '«Deshacer» no la devuelve');
      const c = await cnGet(id);
      igual([c.nombre, c.hitos.length, c.entregables.length, c.acciones.length, c.creadores.length, c.numeros.leads.real], [antes.nombre, antes.hitos.length, antes.entregables.length, antes.acciones.length, antes.creadores.length, 84], 'no vuelve entera');
    } finally { await cnFin(); }
  });

  prueba('CN8', 'Una campaña de un cliente mensual (D-392): su pastilla a la izquierda de la barra de su tablero; sus hitos en su calendario, que abren la campaña y no se arrastran; «‹ <cliente>» vuelve a su tablero; su línea bajo su bloque de la página personal; en Avisos, un entregable pasado en «Se ha pasado» y uno por aprobar en «Esperando al cliente»', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-15T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      paginaCerrada(); await M.open(`${CLIENTE}-2027-01`); await espera(80); M._in.renderBar();
      const p = await hasta(() => q('.bar > .cmp-campa:first-child .cmp-pill'), 3000, 'su pastilla');
      ok(/Campaña de prueba/.test(cnTxt(p)) && /faltan 17 días/.test(cnTxt(p)), 'la pastilla: ' + cnTxt(p));
      ok(q('.bar > .cmp-campa').nextElementSibling === q('.bar .cab, .bar > :nth-child(2)'), 'no va antes de los meses');
      if (q('.side > .cal').classList.contains('fold')) { q('.side > .cal [data-cal="fold"]').click(); await espera(300); }
      M.calendario.render();
      const ch = await hasta(() => q('.side > .cal .cday[data-day="2027-01-02"] .chip[data-hito]'), 3000, 'el hito en su calendario');
      ok(/Preventa/.test(cnTxt(ch)) && ch.classList.contains('ty-ses') && ch.querySelector('svg'), 'el chip del hito');
      ok(!ch.closest('.chip[data-slot], .chip[data-ses], .chip[data-ent]'), 'el hito se arrastra como otra cosa');
      ch.click(); await hasta(() => q(`.pp-ep.cmp[data-cmp="${id}"]`), 3000, 'el hito no abre la campaña');
      igual(M.personal._p.st.campDe && M.personal._p.st.campDe.t, 'tablero', 'de dónde se abrió');
      q('[data-pp="cmp-volver"]').click();
      await hasta(() => !M.personal.abierta() && M._in.S && M._in.S.key === `${CLIENTE}-2027-01`, 3000, '«‹» no vuelve a su tablero');
      // its line under its block, and Avisos
      await paginaAbierta(); M.personal._p.cvistaPoner('mensuales'); await M.personal.render();
      const l = await hasta(() => q(`.pp-bw[data-c="${CLIENTE}"] .cmp-bl[data-cmp="${id}"]`), 3000, 'su línea bajo el bloque').catch(e => { throw new Error(e.message + ' · ' + json([qa('.pp-bw').map(b => b.dataset.c), M.personal._p.st.cvista, M.campanasUI.bloqueHTML(CLIENTE).length, !!q('.pp-ep'), qa('.pp-plg').map(x => x.dataset.panel + (x.classList.contains('fold') ? ':fold' : ''))])); });
      ok(/Campaña de prueba/.test(cnTxt(l)) && /faltan 17 días/.test(cnTxt(l)), 'su línea: ' + cnTxt(l));
      ok(ppLineas('pasado').includes('campana'), 'un entregable pasado no está en «Se ha pasado»: ' + json(ppLineas('pasado')));
      ok(ppLineas('espera').includes('campana'), 'el que espera aprobación no está en «Esperando al cliente»: ' + json(ppLineas('espera')));
      l.click(); await hasta(() => q(`.pp-ep.cmp[data-cmp="${id}"]`), 3000, 'la línea no la abre');
    } finally { await cnFin(); }
  });

  prueba('CN9', '«y N más» en tres columnas (D-392): lo que no cabe en una lista se va de verdad (aunque su fila tenga su propio display) y «y N más», con su texto, cabe en ella y cuenta lo que se fue; lo abre entero en una hoja', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    const fr = $('mesa'), h0 = fr.style.height;
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(); fr.style.height = '640px'; await espera(120);
      await cnAbre(id); await M.personal.render(); await espera(120);
      ok(W.innerWidth > 1180, 'la ventana de la batería no da tres columnas: ' + W.innerWidth);
      const l = q('[data-fit="entregables"]'), b = l.querySelector('.cmp-mas');
      ok(b, 'a 640 de alto no sale «y N más» en Entregables');
      const fuera = [...l.querySelectorAll(':scope > [data-cmp-oc]')];
      ok(fuera.length && fuera.every(x => W.getComputedStyle(x).display === 'none'), 'lo que no cabe sigue a la vista');
      ok(b.getBoundingClientRect().bottom <= l.getBoundingClientRect().bottom + 0.5, '«y N más» no cabe en su lista');
      const n = fuera.filter(x => x.matches('.cmp-r, .cmp-q, .cmp-pl')).length;
      igual(b.textContent, `y ${n} más`, 'su cuenta');
      b.click(); const h = await hasta(() => q('.detail[data-dlg="cmp-mas"] .cmp-hoja'), 2000, 'la hoja');
      igual(h.querySelectorAll('.cmp-r, .cmp-pl').length, l.querySelectorAll(':scope > .cmp-r, :scope > .cmp-pl').length, 'la hoja no lo lleva entero');
    } finally { fr.style.height = h0; await cnFin(); }
  });

  prueba('CN10', 'La línea de tiempo de una campaña (D-392) con sesiones antes de su primer hito: caben en la línea, cada una en su día, sin pisarse en su borde; y su línea bajo la tarjeta de la página personal, solo en la suya, sin dejar un hueco en las otras (D-768; antes lo dejaba, D-235)', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      for (const [txt, f] of [['Antes A', '2026-11-10'], ['Antes B', '2026-11-20']]) { const s = await M.sesiones._test.crear({ txt, clase: 'foto', fecha: f, cliente: CLIENTE }); await M.personal._p.cambiar(s.id, x => { x.campana = id; return x; }); }
      const ep = await cnAbre(id), tl = ep.querySelector('.cmp-tl'), eje = tl.querySelector('.cmp-eje').getBoundingClientRect();
      const ic = [...tl.querySelectorAll('.cmp-ic')].map(x => x.getBoundingClientRect()).sort((a, b) => a.left - b.left);
      igual(ic.length, 2, 'sus dos sesiones');
      ok(ic[1].left - ic[0].left > 8, 'se pisan en el borde: ' + json(ic.map(r => Math.round(r.left))));
      ok(ic[0].left + ic[0].width / 2 >= eje.left - 1, 'la primera, fuera de la línea');
      ok(tl.querySelector('.cmp-pt').getBoundingClientRect().left > ic[1].right, 'su primer hito no va después de ellas');
      paginaCerrada();
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: '2027-01', slots: [pub(1, 'Foto', 5, '2027-01')], past: [], force: true }); await M.flush();
      await paginaAbierta(); M.personal._p.cvistaPoner('mensuales'); await M.personal.render();
      const b1 = await hasta(() => q(`.pp-bw[data-c="${CLIENTE}"]`), 3000, 'su bloque'), b2 = await hasta(() => q(`.pp-bw[data-c="${CLIENTE2}"]`), 3000, 'el bloque del otro cliente');
      igual([b1.querySelectorAll('.cmp-bl').length, b1.querySelectorAll('.cmp-bl[data-cmp]').length, b2.querySelectorAll('.cmp-bl').length], [1, 1, 0], 'su línea, o un hueco en la otra');   // al día a propósito (D-768)
      if (Math.round(b1.getBoundingClientRect().top) === Math.round(b2.getBoundingClientRect().top)) igual(Math.round(b2.getBoundingClientRect().height), Math.round(b1.getBoundingClientRect().height), 'en la misma fila, de otra altura');
    } finally { await cnFin(); paginaCerrada(); if ((await M.clients()).some(c => c.id === CLIENTE2)) await M.removeClient(CLIENTE2); }
  });

  prueba('CN11', '⌘Z de un paso de una campaña (D-392) deshace solo lo que cambió ese paso: lo que llegó después (importar, otra pestaña, el iPhone) se queda, también dentro del mismo entregable, y ⇧⌘Z lo rehace igual; borrada mientras, ⌘Z no la devuelve; una lista movida vuelve a su orden', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(); await cnAbre(id);
      await M.campanasUI._test.cambiar(id, r => { r.nombre = 'Nombre nuevo'; r.entregables.find(x => x.id === 'e000000000000004').nombre = 'Cartel nuevo'; return r; });
      await M._in.camp.cambiar(id, r => { r.objetivo = 'Llegó después'; r.entregables.find(x => x.id === 'e000000000000004').estado = 'hecho'; r.entregables.push({ id: 'e00000000000000a', nombre: 'Importado', tipo: 'Otro', fecha: '2027-01-20' }); return r; });   // not a step: as an import, another tab or the iPhone
      await cnZ();
      let c = await cnGet(id), e4 = c.entregables.find(x => x.id === 'e000000000000004');
      igual([c.nombre, e4.nombre, e4.estado, c.objetivo, c.entregables.some(x => x.id === 'e00000000000000a')], ['Campaña de prueba', 'Cartel', 'hecho', 'Llegó después', true], '⌘Z pisa lo que llegó después');
      await cnZ(true);
      c = await cnGet(id); e4 = c.entregables.find(x => x.id === 'e000000000000004');
      igual([c.nombre, e4.nombre, e4.estado, c.objetivo, c.entregables.some(x => x.id === 'e00000000000000a')], ['Nombre nuevo', 'Cartel nuevo', 'hecho', 'Llegó después', true], '⇧⌘Z pisa lo que llegó después');
      await M.campanasUI._test.cambiar(id, r => { r.objetivo = 'Otro paso'; return r; });
      await M._in.camp.borrar(id); await M.personal.render();
      await cnZ(); await espera(100);
      ok(!(await cnGet(id)), '⌘Z de un cambio devuelve la campaña borrada');
      const S = M._in.camp.sobre, L = (...ids) => ids.map(x => ({ id: x }));
      igual(S(L('a', 'b', 'c'), L('a', 'b'), L('b', 'a')).map(x => x.id), ['b', 'a', 'c'], 'una lista movida');
      igual(S({ n: 1, l: L('a') }, { n: 1, l: L('a', 'b') }, { n: 1, l: L('a') }), { n: 1, l: L('a') }, 'lo que el paso quitó sigue');
      igual(S({ l: [] }, { l: [{ id: 'b', n: 2 }] }, { l: [{ id: 'b', n: 1 }] }), { l: [] }, 'uno que el paso cambió, borrado después, vuelve');
      igual(S({ l: [] }, { l: [] }, { l: [{ id: 'b', n: 1 }] }), { l: [{ id: 'b', n: 1 }] }, 'uno que el paso quitó no vuelve con ⌘Z');
    } finally { await cnFin(); }
  });

  prueba('CN12', 'Arreglos de la revisión de una campaña (D-391, D-392): «Deshacer» de «Cobro eliminado» lo devuelve; un esporádico con campañas no se borra; el aviso del día clave dice su nombre tal cual; «Crear campaña» sin fecha dice la suya; «Nueva campaña…» del logo, de otro cliente, vuelve con «‹» a su tablero', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    const P0 = M.personal._p, pf = P0.pedirFecha;
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(), C = M._in.cob, co = C.nuevoId();
      await C.guardar({ id: co, cliente: CLIENTE, periodo: '', concepto: 'Al firmar', base: 1000, importe: 1210, iva: 21, factura: '', emitida: '', vence: '2027-01-20', cobrada: '', pdf: '', creada: '2027-01-01', campana: id });
      await cnAbre(id);
      (await hasta(() => q(`[data-pp="cmp-cobro"][data-id="${co}"]`), 3000, 'su cobro')).click();
      (await hasta(() => q('.detail [data-cmp-del]'), 2000, '«Eliminar» del cobro')).click();
      await hasta(() => !C.vivos(CLIENTE).some(r => r.id === co), 3000, 'no se elimina');
      (await hasta(() => qa('.toast').find(x => /Cobro eliminado/.test(x.textContent)), 2000, 'su aviso')).querySelector('button').click();
      await hasta(() => C.vivos(CLIENTE).some(r => r.id === co && r.concepto === 'Al firmar'), 3000, '«Deshacer» no lo devuelve');
      // the key day's notice, its name as it is
      await M.campanasUI._test.cambiar(id, r => { r.hitos.find(x => x.ancla).nombre = 'Apertura & fiesta'; return r; });
      P0.pedirFecha = (r0, o, cb) => cb('2027-02-08');
      (await hasta(() => q('[data-pp="cmp-hito"][data-id="h-ap"]'), 2000, 'su día clave')).click();
      const t = await hasta(() => qa('.toast').find(x => /Apertura/.test(x.textContent) && /D±n/.test(x.textContent)), 3000, 'el aviso del día clave');
      ok(/^Apertura & fiesta: /.test(t.textContent) && !/&amp;/.test(t.textContent), 'su aviso: ' + t.textContent);
      P0.pedirFecha = pf;
      // a sporadic client with only a campaign
      const e = { id: 'es-cn12', tipo: 'esporadico', txt: 'Esporádico CN12', creada: '2026-10-14T09:00:00.000Z', at: new Date().toISOString() };
      await P0.hacer([{ id: e.id, despues: e }]);
      await M.campanas.cargar([{ cliente: e.id, nombre: 'Sola', ancla: { fecha: '2027-01-20' } }]);
      P0.salirCamp(false); P0.cvistaPoner('esporadicos'); await M.personal.render();
      (await hasta(() => q(`[data-pp="esp"][data-id="${e.id}"]`), 3000, 'su bloque')).dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 60 })); await espera(40);
      ok(q('.pp-menu [data-a="borrar"]').disabled, '«Borrar esporádico» encendido con una campaña'); P0.cerrarMenu();
      // «Crear campaña» without its date
      M.campanasUI.nueva(CLIENTE);
      const f = await hasta(() => q('.detail[data-dlg="cmp-nueva"] form.cmp-nf'), 3000, 'el diálogo');
      f.querySelector('#cmp-nf-nom').value = 'Sin fecha'; f.requestSubmit(); await espera(60);
      ok(!f.querySelector('.ferr').hidden && /Elige la fecha de su día clave/.test(f.querySelector('.ferr').textContent), 'sin fecha no dice la suya');
      M._in.closeDetail();
      // from the logo, another client than the board's: back to that client's board
      paginaCerrada();
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: '2027-01', slots: [pub(1, 'Foto', 5, '2027-01')], past: [], force: true }); await M.flush();
      await M.open(`${CLIENTE2}-2027-01`); await espera(60);
      M.campanasUI.nueva(null, { elegir: true });
      const g = await hasta(() => q('.detail[data-dlg="cmp-nueva"] form.cmp-nf'), 3000, 'el diálogo del logo');
      const sel = g.querySelector('#cmp-nf-cli'); sel.value = CLIENTE; sel.dispatchEvent(new W.Event('change', { bubbles: true }));
      g.querySelector('#cmp-nf-nom').value = 'Del logo';
      const fe = g.querySelector('#cmp-nf-fecha'); fe.value = '2027-01-25'; fe.dispatchEvent(new W.Event('change', { bubbles: true }));
      g.requestSubmit();
      const ep = await hasta(() => q('.pp-ep.cmp'), 4000, 'crear no abre su página');
      igual(cnTxt(ep.querySelector('[data-pp="cmp-volver"]')), NOMBRE, 'su vuelta');
      ep.querySelector('[data-pp="cmp-volver"]').click();
      await hasta(() => !M.personal.abierta() && M._in.S && M._in.S.client === CLIENTE, 4000, '«‹» no vuelve al tablero de su cliente: ' + (M._in.S && M._in.S.key));
    } finally { P0.pedirFecha = pf; await cnFin(); paginaCerrada(); if ((await M.clients()).some(c => c.id === CLIENTE2)) await M.removeClient(CLIENTE2); await sinTareas(); }
  });

  prueba('CN13', 'Más arreglos de la revisión de una campaña (D-392, D-393): en su «Vista cliente», el día de un entregable por aprobar no da un error; un clic dentro del nombre que se escribe de una pestaña no lo cierra; borrada en otra pestaña, vuelve a su tablero; su barra no se redibuja cada minuto si su pastilla dice lo mismo; el tablero de un día va por su ciclo; en «y N más» el texto de una acción se escribe allí', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    const fr = $('mesa'), h0 = fr.style.height;
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      await M._in.camp.cambiar(id, r => { for (let i = 0; i < 10; i++) r.acciones.push({ id: 'a-x' + i, txt: 'Acción ' + i, estado: 'si' }); return r; });
      await cnAbre(id);
      // a tab's name being written: a click inside it keeps it
      const tab = q('[data-pp="cmp-tab"][data-k="acciones"]');
      tab.click(); await espera(30); tab.click(); await espera(40);   // its double click: two clicks on the tab in use (D-206)
      const tn = await hasta(() => q('[data-pp="cmp-tab"][data-k="acciones"] [contenteditable]'), 2000, 'el doble clic no escribe su nombre');
      tn.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true })); await espera(60);
      ok(tn.isConnected && tn.isContentEditable, 'un clic dentro de su nombre lo cierra');
      tn.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await espera(60);
      // «y N más» of Acciones: its text written in the sheet
      fr.style.height = '640px'; await espera(120); await M.personal.render(); await espera(120);
      const mas = await hasta(() => q('[data-fit="acciones"] .cmp-mas'), 3000, '«y N más» en Acciones');
      mas.click(); const h = await hasta(() => q('.detail[data-dlg="cmp-mas"] .cmp-hoja'), 2000, 'la hoja');
      const at = h.querySelector('[data-pp="cmp-atxt"][data-id="a-x9"]'); ok(at, 'la acción de abajo en la hoja');
      at.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true })); await espera(60);
      ok(at.isConnected && at.isContentEditable, 'su texto no se escribe en la hoja');
      at.textContent = 'Acción cambiada';
      at.dispatchEvent(new W.FocusEvent('focusout', { bubbles: true, relatedTarget: D.body }));
      await hasta(async () => (await cnGet(id)).acciones.find(x => x.id === 'a-x9').txt === 'Acción cambiada', 3000, 'no se guarda');
      await espera(80); ok(at.isConnected && !at.isContentEditable && at.textContent === 'Acción cambiada' && !M.campanasUI._v.ed, 'la hoja no se queda con lo escrito: ' + at.textContent);
      M._in.closeDetail();
      fr.style.height = h0; await espera(120);
      // its «Vista cliente»: the day of one to approve opens nothing, without an error
      const sw = q(`.pp-ep.cmp[data-cmp="${id}"] [data-pp="cmp-vc"]`); if (!sw.checked) sw.click();
      await hasta(() => q(`.pp-ep.cmp.cmp-vc[data-cmp="${id}"]`), 3000, 'su «Vista cliente»');
      const ch = await hasta(() => q('[data-pp="cmp-dchip"][data-day="2027-01-12"]'), 3000, 'el día del entregable por aprobar');
      const errs = [], fe = ev => errs.push(String(ev.message || ev.error)); W.addEventListener('error', fe);
      try { ch.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true })); await espera(80); } finally { W.removeEventListener('error', fe); }
      igual(errs, [], 'un error');
      q(`.pp-ep.cmp[data-cmp="${id}"] [data-pp="cmp-vc"]`).click(); await espera(60);
      // its board's day by its cycle (a board from the 22nd)
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: '2026-11', cycleDay: 22, slots: [pub(1, 'Foto', 25, '2026-11')], past: [], force: true });
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: '2026-12', cycleDay: 22, slots: [pub(1, 'Foto', 23, '2026-12')], past: [], force: true }); await M.flush();
      const tb = await M.campanasUI._test.tableroDe({ cliente: CLIENTE2, hitos: [] }, '2026-12-05');
      igual(tb && tb.key, `${CLIENTE2}-2026-11`, 'el tablero del 5 dic, con su ciclo del 22');
      // gone in another tab, opened from its board: back to its board
      paginaCerrada(); await M.open(`${CLIENTE}-2027-01`); await espera(80); M._in.renderBar();
      (await hasta(() => q('.bar .cmp-pill'), 3000, 'su pastilla')).click();
      await hasta(() => q(`.pp-ep.cmp[data-cmp="${id}"]`), 3000, 'la pastilla no la abre');
      await M._in.camp.borrar(id); await M.personal.render();
      await hasta(() => !M.personal.abierta() && M._in.S && M._in.S.key === `${CLIENTE}-2027-01`, 3000, 'borrada en otra pestaña no vuelve a su tablero');
      // its bar each minute: only if its pill says something else
      const id2 = await cnCamp(); M._in.renderBar();
      const t = await hasta(() => q('.bar .clientToggle'), 2000, 'el interruptor');
      M.campanasUI._test.barraMin(); const n0 = q('.bar .clientToggle');
      M.campanasUI._test.barraMin();
      ok(q('.bar .clientToggle') === n0, 'la barra se redibuja sin cambiar su pastilla');
      await M._in.camp.borrar(id2); M._in.renderBar(); await espera(40);
      ok(!q('.bar .cmp-pill'), 'sigue su pastilla'); const n1 = q('.bar .clientToggle'); M.campanasUI._test.barraMin();
      ok(q('.bar .clientToggle') === n1, 'sin su pastilla, la barra se redibuja cada minuto');
      ok(id2 && t, 'la segunda campaña');
    } finally { fr.style.height = h0; await cnFin(); paginaCerrada(); if ((await M.clients()).some(c => c.id === CLIENTE2)) await M.removeClient(CLIENTE2); }
  });

  prueba('CN14', 'El dibujo de la página de una campaña (D-392, revisión estética del lote 4): las etiquetas de su línea de tiempo con su letra, también las que son botón; el punto del día clave no pisa su fecha ni el icono de debajo; su cifra junto a su título; los nombres de sus entregables empiezan en la misma vertical; en su calendario un nombre largo se corta con «…»; el «·» de su línea es un punto; el vistazo de su feed con su cuenta bajo su título', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      const s = await M.sesiones._test.crear({ txt: 'Inauguración', clase: 'foto', fecha: '2027-02-01', hora: '18:00', cliente: CLIENTE }); await M.personal._p.cambiar(s.id, x => { x.campana = id; return x; });
      const ep = await cnAbre(id), tl = ep.querySelector('.cmp-tl');
      for (const h of [tl.querySelector('button.cmp-h[data-id="h-pv"]'), tl.querySelector('button.cmp-s')]) {
        const cs = W.getComputedStyle(h.querySelector('.cmp-sub'));
        ok(parseFloat(cs.fontSize) === 12 && cs.color !== W.getComputedStyle(h.querySelector('b')).color, 'su fecha, con la letra del botón: ' + cs.fontSize + ' ' + cs.color);
      }
      const dot = tl.querySelector('.cmp-pt.cmp-ancla').getBoundingClientRect(), lab = tl.querySelector('.cmp-h.cmp-ancl').getBoundingClientRect(), ic = [...tl.querySelectorAll('.cmp-ic')].map(x => x.getBoundingClientRect()).find(r => Math.abs(r.left + r.width / 2 - (dot.left + dot.width / 2)) < 12);
      ok(lab.bottom <= dot.top - 3 + 2.5, 'el punto del día clave pisa su fecha: ' + json([lab.bottom, dot.top]));
      ok(ic && ic.top >= dot.bottom + 3 - 0.5, 'el punto del día clave pisa el icono de debajo: ' + json([ic && ic.top, dot.bottom]));
      const kh = ep.querySelector('.cmp-k[data-ap="entregables"] .cmp-kh');
      ok(kh.querySelector('.cmp-n').getBoundingClientRect().left - kh.querySelector('h2').getBoundingClientRect().right <= 10, 'un hueco entre su título y su cifra');
      const kx = sel => ep.querySelector(sel).getBoundingClientRect().left;
      ok(Math.abs(kx('.cmp-r[data-ent] .cmp-kx') - kx('.cmp-r[data-pp="cmp-pub"] .cmp-kx')) <= 1.5, 'sus nombres no empiezan en la misma vertical: ' + json([kx('.cmp-r[data-ent] .cmp-kx'), kx('.cmp-r[data-pp="cmp-pub"] .cmp-kx')]));
      igual(W.getComputedStyle(ep.querySelector('.cmp-ce')).flexShrink, '1', 'un nombre del calendario no se corta con «…»');
      const t = D.createElement('div'); t.innerHTML = M.campanasUI.lineasHTML(CLIENTE); ep.appendChild(t);
      const pto = t.querySelector('.cmp-linea .cmp-pto');
      ok(pto && !t.querySelector('.cmp-linea .cmp-sep, .cmp-linea .cmp-sp'), 'el «·» de su línea es la raya entre bloques o el espaciador');
      igual([W.getComputedStyle(pto).flexGrow, W.getComputedStyle(pto).height !== '1px'], ['0', true], 'el «·» de su línea se estira'); t.remove();
      const iz = tl.querySelector('.cmp-h.cmp-izq'), de = tl.querySelector('.cmp-der');
      ok(iz && W.getComputedStyle(iz).transform === 'none', 'la etiqueta del borde izquierdo, centrada en su punto');
      ok(!de || /matrix\(1, 0, 0, 1, -\d/.test(W.getComputedStyle(de).transform) && de.getBoundingClientRect().right <= tl.getBoundingClientRect().right + 0.5, 'la etiqueta del borde derecho, fuera de la línea');
      const sw = ep.querySelector('[data-pp="cmp-vc"]'); if (!sw.checked) sw.click();
      (await hasta(() => q(`.pp-ep.cmp.cmp-vc[data-cmp="${id}"] [data-pp="cmp-vistazo"]`), 3000, '«Ver el feed»')).click();
      const vz = await hasta(() => q('.cmp-vz .cmp-vzh'), 3000, 'el vistazo');
      igual(W.getComputedStyle(vz).flexDirection, 'column', 'su cuenta junto a su título');
      ok(vz.querySelector('b').getBoundingClientRect().height < 24, 'su título en dos líneas');
      cvEsc(); await espera(80);
    } finally { await cnFin(); }
  });

  // ---------- la «Vista cliente» de una campaña (D-393): lo que ve su cliente, el vistazo de su feed y por dónde llega ----------
  const cvEsc = () => (D.activeElement || D.body).dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  const cvCols = () => qa('.cmp-cols > .cmp-col').map(c => [...c.querySelectorAll(':scope > .cmp-k')].map(k => k.dataset.ap).join('+'));
  async function cvVc(id) { const sw = await hasta(() => q(`.pp-ep.cmp[data-cmp="${id}"] [data-pp="cmp-vc"]`), 3000, 'su interruptor «Vista cliente»'); if (!sw.checked) sw.click(); return hasta(() => q(`.pp-ep.cmp.cmp-vc[data-cmp="${id}"]`), 3000, 'su «Vista cliente»'); }
  const cvSinCliente = () => { const t = q('.bar .clientToggle'); if (t && t.checked) t.click(); };

  prueba('CV1', 'La «Vista cliente» de una campaña (D-393): su interruptor en la cabecera, sin moverse; la misma página sin lo oculto (de serie el brief, los creadores y el anuncio) y sin nada que escribir (ni «+ Nuevo», ni «⋯», ni ojos, ni títulos que cambian); solo las sesiones que su cliente ve; los estados como los llama él; el cobro como «Tus pagos»; apagada, la de Kevin; al salir se apaga', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      const s1 = await M.sesiones._test.crear({ txt: 'Gimnasio', clase: 'fotovideo', fecha: '2027-01-14', hora: '10:00', cliente: CLIENTE });
      const s2 = await M.sesiones._test.crear({ txt: 'Oculta CV1', clase: 'foto', fecha: '2027-01-21', hora: '10:00', cliente: CLIENTE });
      for (const s of [s1, s2]) await M.personal._p.cambiar(s.id, x => { x.campana = id; if (x.id === s2.id) x.sesion.visible = false; return x; });
      const C = M._in.cob; await C.guardar({ id: C.nuevoId(), cliente: CLIENTE, periodo: '', concepto: 'Al firmar', base: 1000, importe: 1210, iva: 21, factura: '', emitida: '2026-12-01', vence: '2026-12-15', cobrada: '2026-12-02', pdf: '', creada: '2026-12-01', campana: id });
      const ep = await cnAbre(id);
      const sw = ep.querySelector('[data-pp="cmp-vc"]'); ok(sw && !sw.checked && ep.querySelector('[data-pp="cmp-nuevo"]'), 'su interruptor, apagado, junto a «+ Nuevo»');
      const x0 = sw.closest('label').getBoundingClientRect().right;
      const v = await cvVc(id);
      ok(Math.abs(v.querySelector('[data-pp="cmp-vc"]').closest('label').getBoundingClientRect().right - x0) < 1.5, 'el interruptor se mueve');
      for (const sel of ['[data-pp="cmp-nuevo"]', '[data-pp="cmp-mas"]', '.cmp-oc', '[data-pp="cmp-ap"]', '[data-pp="cmp-nom"]', '[data-pp="cmp-obj"]', '[data-pp="cmp-hito"]', '[data-pp="cmp-ent"]', '[data-pp="cmp-ehecho"]', '[data-pp="cmp-cre"]', '[data-pp="cmp-leads"]', '[data-pp="cmp-anuncio"]', '[data-pp="cmp-cobro"]', '[data-pp="cmp-tablero"]', '[data-pp="cmp-cita"]', '[data-pp="cmp-pub"]', '[data-acc]', '[data-pp="cmp-grupo"]']) ok(!v.querySelector(sel), 'en su «Vista cliente» sigue ' + sel);
      igual(cvCols(), ['entregables', 'calendario', 'acciones+numeros'], 'sus columnas (sin el brief)');
      const t = cnTxt(v);
      ok(!/@cn\.ejemplo|Creadores|del cliente|Brief/.test(t), 'enseña lo oculto: ' + t.slice(0, 300));
      ok(/Gimnasio/.test(cnTxt(q('.cmp-tl'))) && !/Oculta CV1/.test(t), 'las sesiones que ve su cliente');
      const E = cnTxt(q('[data-ap="entregables"]'));
      ok(/En preparación/.test(E) && !/Por empezar|Por programar|D−7/.test(E), 'los estados y las fechas como los dice su cliente: ' + E);
      ok(/Ver el feed/.test(cnTxt(q('[data-ap="entregables"] .cmp-feed'))), '«Ver el feed»');
      const N = cnTxt(q('[data-ap="numeros"]'));
      ok(/84 de 300 leads/.test(N) && /Pagada/.test(N) && /pagados/.test(N) && !/Cobrada|cobrados/.test(N), 'sus números como «Tus pagos»: ' + N);
      // a double click on a section's title writes nothing
      q('[data-ap="calendario"] h2').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true })); await espera(60);
      ok(!M.campanasUI._v.ed, 'un doble clic en un título lo escribe');
      // off: Kevin's again; leaving it turns it off
      v.querySelector('[data-pp="cmp-vc"]').click(); await hasta(() => q(`.pp-ep.cmp[data-cmp="${id}"]:not(.cmp-vc) [data-pp="cmp-nuevo"]`), 3000, 'apagada, la de Kevin');
      await cvVc(id); q('[data-pp="cmp-volver"]').click(); await espera(60);
      igual(M.personal._p.st.campVc, null, 'al salir sigue encendida');
      await cnAbre(id); ok(!q('.pp-ep.cmp-vc') && q('[data-pp="cmp-nuevo"]'), 'vuelve en la «Vista cliente»');
    } finally { await cnFin(); }
  });

  prueba('CV2', 'Lo que su cliente ve de una campaña (D-393): un bloque con el ojo cerrado sale de su «Vista cliente» y una columna sin nada se va; el brief, solo con «Preguntas» de su reunión a la vista, sin nada que pulsar salvo la reunión; con su ojo abierto, los creadores y el anuncio', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      const r = await M.sesiones._test.crear({ txt: 'Reunión CV2', clase: 'reunion', fecha: '2026-11-27', hora: '17:30', cliente: CLIENTE });
      await M.personal._p.cambiar(r.id, x => { x.campana = id; const a = x.sesion.apartados.find(y => y.id === 'preguntas'); a.visible = true; a.grupos = [{ id: 'g1', nombre: 'Fechas', items: [{ id: 'i1', p: '¿Cuándo abrís?', r: '', hecha: false }, { id: 'i2', p: '¿Hay obras?', r: 'Sí', hecha: true }] }]; return x; });
      await M.campanasUI._test.cambiar(id, c => { c.ocultos = {}; return c; });
      await cnAbre(id); await cvVc(id);
      igual(cvCols(), ['entregables', 'brief+calendario', 'acciones+numeros'], 'sus columnas con el brief a la vista');
      const B = q('[data-ap="brief"]');
      ok(/¿Cuándo abrís\?/.test(cnTxt(B)) && !B.querySelector('button.cmp-q, [data-pp="cmp-reu"], .cmp-oc') && B.querySelector(`[data-pp="cmp-vcita"][data-id="${r.id}"]`), 'el brief, solo para leer y con su reunión');
      ok(q('[data-pp="cmp-tab"][data-k="creadores"]'), 'con su ojo abierto, sin creadores');
      ok(/Anuncio · 600/.test(cnTxt(q('[data-ap="numeros"]'))) && !/del cliente/.test(cnTxt(q('[data-ap="numeros"]'))), 'con su ojo abierto, sin el anuncio: ' + cnTxt(q('[data-ap="numeros"]')));
      q(`[data-pp="cmp-vcita"][data-id="${r.id}"]`).click();
      await hasta(() => M.personal._p.CARD && M.personal._p.CARD.id === r.id && M.personal._p.CARD.vc, 3000, 'su reunión no se abre como la ve su cliente');
      M.personal._p.cerrarCard(true); await espera(60);
      await M.campanasUI._test.cambiar(id, c => { c.ocultos = { entregables: true, acciones: true, creadores: true, numeros: true }; return c; });
      await M.personal.render();
      igual(cvCols(), ['brief+calendario'], 'con sus ojos cerrados');
      ok(q('.cmp-cols').classList.contains('cmp-c1'), 'una columna sin nada sigue');
    } finally { await cnFin(); }
  });

  prueba('CV3', '«Ver el feed» en su «Vista cliente» (P1, D-393): un vistazo junto al enlace, dentro de la ventana, con sus publicaciones (la más nueva primero) y su cuenta; una se abre en su ventana de siempre, solo para mirar, aunque sea de otro tablero (el abierto sigue y nada se escribe); Esc cierra primero la ventana y después el vistazo, con el foco de vuelta en el enlace; un clic fuera lo cierra', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      paginaCerrada(); await M.open(`${CLIENTE}-2027-01`); await espera(60);
      const id = await cnCamp(); await cnAbre(id, { t: 'tablero', key: `${CLIENTE}-2027-01`, cli: CLIENTE }); await cvVc(id);
      const k0 = M._in.S.key, lk = q('[data-pp="cmp-vistazo"]');
      lk.click(); const vz = await hasta(() => q('.cmp-vz'), 2000, 'el vistazo');
      igual([...vz.querySelectorAll('[data-vz]')].map(b => b.dataset.slot), ['r1-2027-02', 'r2-2027-01', 'r1-2027-01', 'r2-2026-12', 'r1-2026-12'], 'sus publicaciones, la más nueva primero');
      ok(/5 · 3 publicadas/.test(cnTxt(vz)), 'su cuenta: ' + cnTxt(vz));
      igual(lk.getAttribute('aria-expanded'), 'true', 'el enlace no lo dice');
      ok(D.activeElement && D.activeElement.matches('.cmp-vz [data-vz]'), 'el foco no va al vistazo');
      const rv = vz.getBoundingClientRect(); ok(rv.left >= 0 && rv.right <= W.innerWidth && rv.top >= 0 && rv.bottom <= W.innerHeight, 'se sale de la ventana: ' + json([rv.left, rv.top, rv.right, rv.bottom]));
      const rl = lk.getBoundingClientRect(); ok(rv.bottom <= rl.top + 0.5 || rv.top >= rl.bottom - 0.5, 'tapa su enlace: ' + json([rv.top, rv.bottom, rl.top, rl.bottom]));
      const n = contarEscrituras();
      vz.querySelector('[data-slot="r1-2026-12"]').click();
      const d = await hasta(() => q('.detail[data-dlg="ig"]:not([hidden])'), 3000, 'su ventana');
      ok(!d.querySelector('.igedit') && /3 dic/.test(cnTxt(d.querySelector('.igf'))) && /Publicada/.test(cnTxt(d.querySelector('.igest'))), 'su ventana, la de diciembre y solo para mirar: ' + cnTxt(d.querySelector('.ighd')));
      igual(M._in.S.key, k0, 'cambió el tablero abierto');
      await espera(200); igual(n.total, 0, 'mirar escribe: ' + json(n.de));
      cvEsc(); await espera(80);
      ok(q('.detail').hidden && q('.cmp-vz') && M.campanasUI._vz.el, 'Esc no cierra solo la ventana');
      cvEsc(); await espera(80);
      ok(!M.campanasUI._vz.el && D.activeElement === q('[data-pp="cmp-vistazo"]') && q('.pp-ep.cmp-vc'), 'Esc no cierra el vistazo y vuelve al enlace');
      igual(q('[data-pp="cmp-vistazo"]').getAttribute('aria-expanded'), 'false', 'el enlace sigue diciéndolo abierto');
      q('[data-pp="cmp-vistazo"]').click(); await hasta(() => M.campanasUI._vz.el, 2000, 'el vistazo otra vez');
      q('.cmp-tl').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, cancelable: true })); await espera(40);
      ok(!M.campanasUI._vz.el, 'un clic fuera no lo cierra');
    } finally { await cnFin(); }
  });

  prueba('CV4', 'Por dónde llega su cliente a su campaña (D-393): en la «Vista cliente» de su tablero, una pestaña con su nombre junto a «Calendario» y sus hitos en su calendario, que la abren como la ve; «‹» vuelve a esa «Vista cliente», donde la pastilla de Kevin no sale (apagada, vuelve); en la de un esporádico y en la página de «Solo contenido», su línea, y «‹» vuelve a ella', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      paginaCerrada(); await M.open(`${CLIENTE}-2027-01`); await espera(80); M._in.renderBar();
      await hasta(() => q('.bar .cmp-pill'), 3000, 'su pastilla');
      q('.bar .clientToggle').click(); await espera(150);
      ok(M._in.root().classList.contains('client') && !q('.bar .cmp-pill'), 'la pastilla sale en la «Vista cliente»');
      M.calendario.render();
      const tab = await hasta(() => q('.side > .cal .vcp-tab[data-cal="vcir"]'), 3000, 'su pestaña');
      igual(cnTxt(tab), 'Campaña de prueba', 'el nombre de su pestaña');
      igual(qa('.side > .cal .vcp-tab').map(t => t.dataset.cal), ['vctab', 'vcir'], 'junto a «Calendario»');
      ok(q('.side > .cal .chip[data-hito]'), 'sus hitos no salen en su calendario');
      tab.click(); await hasta(() => q(`.pp-ep.cmp-vc[data-cmp="${id}"]`), 3000, 'la pestaña no la abre como la ve su cliente');
      q('[data-pp="cmp-volver"]').click();
      await hasta(() => !M.personal.abierta() && M._in.root().classList.contains('client') && q('.bar .clientToggle') && q('.bar .clientToggle').checked, 3000, '«‹» no vuelve a la «Vista cliente» de su tablero');
      ok(!q('.bar .cmp-pill'), 'vuelve con la pastilla');
      M.calendario.render(); (await hasta(() => q('.side > .cal .chip[data-hito]'), 3000, 'su hito')).click();
      await hasta(() => q(`.pp-ep.cmp-vc[data-cmp="${id}"]`), 3000, 'el hito no la abre como la ve su cliente');
      q('[data-pp="cmp-volver"]').click(); await hasta(() => !M.personal.abierta() && M._in.root().classList.contains('client'), 3000, 'la vuelta desde el hito');
      q('.bar .clientToggle').click(); await espera(150);
      ok(q('.bar > .cmp-campa:first-child .cmp-pill'), 'apagada, la pastilla no vuelve');
      // a sporadic client's «Vista cliente»
      await paginaAbierta();
      const { e } = await epCliente('cv4esp', 'Esporádico CV4', { sinCobro: true });
      const id2 = (await M.campanas.cargar([{ cliente: e.id, nombre: 'La del esporádico', ancla: { fecha: '2027-01-20' } }])).campanas[0].id;
      await epAbre(e.id); q(`.pp-ep[data-esp="${e.id}"] [data-pp="ep-vc"]`).click();
      const l = await hasta(() => q(`.pp-ep.vc[data-esp="${e.id}"] .cmp-linea[data-cmp="${id2}"]`), 3000, 'su línea en su «Vista cliente»');
      l.click(); await hasta(() => q(`.pp-ep.cmp-vc[data-cmp="${id2}"]`), 3000, 'su línea no la abre como la ve');
      q('[data-pp="cmp-volver"]').click(); await hasta(() => q(`.pp-ep.vc[data-esp="${e.id}"]`), 3000, '«‹» no vuelve a su «Vista cliente»');
      // a «Solo contenido» client's page: its line at the top, for Kevin and in its «Vista cliente»
      paginaCerrada(); await M._test.campBorrarTodo(); await tableroContenido();
      const id3 = (await M.campanas.cargar([{ cliente: CLIENTE, nombre: 'La de contenido', ancla: { fecha: '2027-01-20' } }])).campanas[0].id;
      M.entregasUI.pintar();
      (await hasta(() => q(`.cont-izq .cmp-linea[data-cmp-abrir="${id3}"]`), 3000, 'su línea en su página')).click();
      await hasta(() => q(`.pp-ep.cmp[data-cmp="${id3}"]:not(.cmp-vc)`), 3000, 'su línea no la abre');
      q('[data-pp="cmp-volver"]').click(); await hasta(() => !M.personal.abierta() && M._in.contCli() === CLIENTE, 3000, '«‹» no vuelve a su página');
      q('.bar .clientToggle').click(); await espera(150); M.entregasUI.pintar();
      (await hasta(() => q(`.cont-izq .cmp-linea[data-cmp-abrir="${id3}"]`), 3000, 'su línea en su «Vista cliente»')).click();
      await hasta(() => q(`.pp-ep.cmp-vc[data-cmp="${id3}"]`), 3000, 'su línea no la abre como la ve');
      q('[data-pp="cmp-volver"]').click(); await hasta(() => !M.personal.abierta() && M._in.contCli() === CLIENTE && M._in.root().classList.contains('client'), 3000, '«‹» no vuelve a su «Vista cliente»');
    } finally { cvSinCliente(); await cnFin(); }
  });

  // ---------- La hora de una tarea (D-384) ----------
  const hrCal = async nat => { const g = M.controles.gemelo(nat); ok(g, 'el campo de fecha no es el de la Mesa'); const i = g.querySelector('input'); i.focus(); i.click(); return hasta(() => q('.mx-calpop.on:not(.fuera)'), 3000, 'el calendario de la fecha'); };
  const hrIn = pop => { const i = pop.querySelector('.mx-hin'); ok(i, 'el calendario no lleva la hora'); return i; };
  const hrEscribe = (pop, v) => { const i = hrIn(pop); i.focus(); i.value = v; i.dispatchEvent(new W.Event('input', { bubbles: true })); return i; };
  const hrTecla = (el, key, o = {}) => el.dispatchEvent(new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }));
  prueba('HR1', 'La hora de una tarea (D-384): una fila al pie del calendario de su fecha, en «Nueva tarea» y en su tarjeta: escrita antes de elegir el día va con él y después, con Enter; ↑ ↓ de 15 min; «Sin hora» la quita; sin fecha, sin hora; Esc la deja como estaba; elegir un día sigue cerrando el calendario; «Reprogramar» y la fecha de una publicación no la llevan', async () => {
    await tablero([pub(1)]); await sinTareas();
    const rec = async id => (await M.personal.tareas()).find(k => k.id === id);
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      // «Nueva tarea»: la hora antes del día
      q('[data-pp="nfecha"]').click(); let pop = await hasta(() => q('.mx-calpop.on:not(.fuera)'), 3000, 'el calendario de «Nueva tarea»');
      ok(pop.querySelector('.mx-sinh').disabled, '«Sin hora» se pulsa sin hora');
      hrEscribe(pop, '1030'); ok(!pop.querySelector('.mx-sinh').disabled, '«Sin hora» no se enciende al escribir');
      pop.querySelector('.mx-d[data-v="2026-10-05"]').click(); await espera(250);
      ok(!q('.mx-calpop.on'), 'elegir el día no cierra el calendario');
      igual([M.personal.estado().nueva.fecha, M.personal.estado().nueva.hora], ['2026-10-05', '10:30'], 'la hora escrita antes del día');
      igual(q('.pp-ncampo[data-k="fecha"] .pp-hsuf').textContent, '· 10:30', 'la hora junto a la fecha');
      const nin = q('[data-pp="nueva"]'); nin.value = 'Llamar al proveedor'; hrTecla(nin, 'Enter'); await dqTrabajo(); await espera(250);
      const t = (await M.personal.tareas()).find(k => k.txt === 'Llamar al proveedor');
      igual([t.fecha, t.hora], ['2026-10-05', '10:30'], 'la tarea nueva con su hora');
      igual([M.personal.estado().nueva.fecha, M.personal.estado().nueva.hora], ['', ''], 'la fila de «Nueva tarea» se queda con la hora');
      // sin día: Enter en la hora toma el día marcado; «Sin fecha» quita las dos
      q('[data-pp="nfecha"]').click(); pop = await hasta(() => q('.mx-calpop.on:not(.fuera)'), 3000, 'el calendario otra vez');
      hrTecla(hrEscribe(pop, '9'), 'Enter'); await espera(250);
      igual([M.personal.estado().nueva.fecha, M.personal.estado().nueva.hora], ['2026-10-01', '09:00'], 'Enter en la hora sin día');
      q('[data-pp="nfecha"]').click(); pop = await hasta(() => q('.mx-calpop.on:not(.fuera)'), 3000, 'el calendario otra vez');
      igual(hrIn(pop).value, '09:00', 'el calendario no enseña la hora puesta');
      pop.querySelector('.mx-sinf').click(); await espera(250);
      igual([M.personal.estado().nueva.fecha, M.personal.estado().nueva.hora, q('.pp-ncampo[data-k="fecha"] .pp-hsuf').textContent], ['', '', ''], '«Sin fecha» deja la hora');
      // la tarjeta: después del día, con Enter; ↑; Esc; «Sin hora»
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(400);
      ok(/10:30/.test(ppCard().querySelector('[data-pp="lfecha"]').textContent), 'la tarjeta no dice la hora: ' + ppCard().querySelector('[data-pp="lfecha"]').textContent);
      const tt = ppCard().querySelector('[data-pp="ct"]'); ppRaton(tt, 'click', 1); ppRaton(tt, 'click', 2); ppRaton(tt, 'dblclick', 2); await espera(350);
      pop = await hrCal(ppCard().querySelector('.pp-cfecha')); igual(hrIn(pop).value, '10:30', 'el calendario de la tarjeta sin su hora');
      let i = hrEscribe(pop, '11:00'); hrTecla(i, 'ArrowUp'); igual(i.value, '11:15', '↑ no suma 15 min');
      hrTecla(i, 'Escape'); await espera(250);
      igual((await rec(t.id)).hora, '10:30', 'Esc guardó la hora');
      pop = await hrCal(ppCard().querySelector('.pp-cfecha')); hrTecla(hrEscribe(pop, '18:45'), 'Enter'); await hasta(async () => (await rec(t.id)).hora === '18:45', 3000, 'la hora con Enter en la tarjeta');
      igual(ppCard().querySelector('.pp-hsuf').textContent, '· 18:45', 'la tarjeta no enseña la hora nueva');
      pop = await hrCal(ppCard().querySelector('.pp-cfecha')); pop.querySelector('.mx-d[data-v="2026-10-07"]').click();
      await hasta(async () => (await rec(t.id)).fecha === '2026-10-07', 3000, 'otro día');
      igual((await rec(t.id)).hora, '18:45', 'otro día pierde la hora');
      pop = await hrCal(ppCard().querySelector('.pp-cfecha')); pop.querySelector('.mx-sinh').click();
      await hasta(async () => !('hora' in (await rec(t.id))), 3000, '«Sin hora»'); igual((await rec(t.id)).fecha, '2026-10-07', '«Sin hora» quitó la fecha');
      // una sin fecha: la hora escrita antes del día va con él
      pop = await hrCal(ppCard().querySelector('.pp-cfecha')); pop.querySelector('.mx-sinf').click(); await hasta(async () => !('fecha' in (await rec(t.id))), 3000, 'sin fecha');
      pop = await hrCal(ppCard().querySelector('.pp-cfecha')); hrEscribe(pop, '8.15'); pop.querySelector('.mx-d[data-v="2026-10-09"]').click();
      await hasta(async () => { const k = await rec(t.id); return k.fecha === '2026-10-09' && k.hora === '08:15'; }, 3000, 'la hora escrita antes del día en la tarjeta');
      ppTecla('Escape'); await espera(40); ppTecla('Escape'); await espera(80);
      // «Reprogramar» (pedirFecha) y una publicación: sin hora
      M.personal._p.pedirFecha({ left: 200, top: 200, height: 18 }, { valor: '2026-10-09' }, () => {}); const pr = await hasta(() => q('.mx-calpop.on:not(.fuera)'), 3000, 'el calendario de «Reprogramar»');
      ok(!pr.querySelector('.mx-hr'), '«Reprogramar» lleva la hora'); ppTecla('Escape'); await espera(250);
      paginaCerrada(); M._in.openDetail('r1', 0); await espera(200);
      pop = await hrCal(q('.detail input[type="date"]')); ok(!pop.querySelector('.mx-hr'), 'la fecha de una publicación lleva la hora');
      ppTecla('Escape'); await espera(250); M._in.closeDetail();
    } finally { if (q('.mx-calpop')) { ppTecla('Escape'); await espera(250); } paginaCerrada(); await sinTareas(); }
  });
  prueba('HR2', 'La hora de una tarea se ve y ordena (D-384): en la Lista, Semana, Avisos (con «Tareas») y el iPhone, ordenada dentro de su día; arrastrarla a otro día la conserva; su marca de hoy no cambia con la hora (D-300); el cliente no la ve; un archivo con una hora que no es una hora no se importa', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-10-05T12:00:00+02:00');
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      const t1 = await M.personal.tarea({ txt: 'Tarde', fecha: '2026-10-05', hora: '18:00' }), t2 = await M.personal.tarea({ txt: 'Mañana pronto', fecha: '2026-10-05', hora: '09:00' }), t3 = await M.personal.tarea({ txt: 'Sin hora', fecha: '2026-10-05' });
      ok(!('hora' in (await M.personal.tarea({ txt: 'Hora sin día', hora: '10:00' }))), 'una tarea sin fecha guarda la hora');
      await M.personal.render();
      const orden = sel => qa(sel).map(e => e.dataset.tid).filter(x => [t1.id, t2.id, t3.id].includes(x));
      igual(orden('.pp-tk[data-tid]'), [t3.id, t2.id, t1.id], 'el orden del día en la Lista');
      ok(/09:00/.test(q(`.pp-tk[data-tid="${t2.id}"]`).textContent), 'la Lista no enseña la hora');
      igual(q(`.pp-tk[data-tid="${t2.id}"]`).className.includes('mk-hoy'), q(`.pp-tk[data-tid="${t3.id}"]`).className.includes('mk-hoy'), 'la hora pasada cambia la marca de hoy');
      await ppClic('[data-pp="tvista"][data-v="semana"]');
      ok(q(`.pp-fi[data-tid="${t2.id}"] em`) && q(`.pp-fi[data-tid="${t2.id}"] em`).textContent === '09:00', 'Semana no enseña la hora');
      await ppClic('[data-pp="tvista"][data-v="lista"]');
      const sw = q('[data-pp="avtareas"]'); if (!sw.checked) { sw.click(); await espera(40); await M.personal.render(); }
      ok(/09:00/.test(q(`.pp-av[data-tid="${t2.id}"] .pp-cu`).textContent), 'Avisos no enseña la hora');
      igual(qa('.pp-av[data-tid]').map(e => e.dataset.tid).filter(x => [t1.id, t2.id].includes(x)), [t2.id, t1.id], 'Avisos no ordena por la hora');
      const L = await M.personal.lista();
      igual([t2.id, t1.id, t3.id].map(id => L.find(x => x.id === id).hora), ['09:00', '18:00', ''], 'el iPhone no recibe la hora');
      ok(L.findIndex(x => x.id === t2.id) < L.findIndex(x => x.id === t1.id), 'el iPhone no ordena por la hora');
      await M.personal.mover(t2.id, '2026-10-08', '2026-10-05');
      const k = (await M.personal.tareas()).find(x => x.id === t2.id); igual([k.fecha, k.hora], ['2026-10-08', '09:00'], 'arrastrar pierde la hora');
      // importar: una hora que no es una hora
      const bad = { format: 'mesa-feed', v: V_ARCHIVO, app: M.version, clients: [], boards: [], files: {}, tareas: [{ id: 'tkhr2x', tipo: 'tarea', txt: 'x', fecha: '2026-10-05', hora: 'mañana' }] };
      const im = await M.importData(bad, { confirm: false }); ok(im && im.error && /dañado/.test(im.error), 'una hora que no es una hora se importa: ' + json(im));
    } finally { if (q('[data-pp="avtareas"]') && q('[data-pp="avtareas"]').checked) q('[data-pp="avtareas"]').click(); relojVuelve(); paginaCerrada(); await sinTareas(); }
  });

  // ---------- Notas «Hechas» y eliminar con «Deshacer» (D-385) ----------
  const nhMenu = () => qa('.pp-menu button').map(b => b.textContent);
  const nhCtx = el => el.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: 20, clientY: 20 }));
  const nhElige = t => { const b = qa('.pp-menu button').find(x => x.textContent === t); ok(b, 'el menú no tiene «' + t + '»: ' + json(nhMenu())); b.click(); };
  const nhAviso = () => qa('.toast').find(t => t.dataset.msg === 'pp-eliminada');
  prueba('NH1', 'Una nota «Hecha» (D-385), en la página de un esporádico (al día a propósito, D-760: Tareas ya no tiene notas): con el clic derecho, «Hecha» y «Eliminar»; hecha no se borra: baja plegada a «Hechas · N» al final de las notas, fuera de su cuenta; desplegada se ve atenuada y su clic derecho la devuelve con «Volver a notas»; ⌘Z deshace', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await epListo(); await M.personal._p.hacer([{ id: 'esnh1', despues: { id: 'esnh1', tipo: 'esporadico', txt: 'Esporádico NH1', creada: '2026-10-01T09:00:00.000Z', at: new Date().toISOString() } }]);
      const n1 = await M.personal.tarea({ tipo: 'nota', txt: 'Ideas para la carta', cliente: 'esnh1' }), n2 = await M.personal.tarea({ tipo: 'nota', txt: 'Proveedores', cliente: 'esnh1' }); await epAbre('esnh1');
      nhCtx(q(`.pp-pt[data-nid="${n1.id}"]`)); igual(nhMenu(), ['Hecha', 'Eliminar'], 'el menú de una nota'); nhElige('Hecha'); await espera(200); await M.personal.render();
      const k = (await M.personal.tareas()).find(x => x.id === n1.id); ok(k && k.hecha, 'la nota hecha se borró o no se marcó: ' + json(k));
      ok(!q(`.pp-pt[data-nid="${n1.id}"]`) && q(`.pp-pt[data-nid="${n2.id}"]`), 'la nota hecha sigue entre las notas');
      const b = q('[data-pp="nhechas"]'); ok(b && /Hechas\s*1/.test(b.textContent) && b.getAttribute('aria-expanded') === 'false', '«Hechas · 1» plegada: ' + (b && b.textContent));
      ok(b.closest('.pp-pn') && b.closest('.pp-pn').lastElementChild === b, '«Hechas» no va al final de las notas');
      b.click(); await espera(120);
      const h = q(`.pp-pt.hecha[data-nid="${n1.id}"]`); ok(h && q('[data-pp="nhechas"]').getAttribute('aria-expanded') === 'true', 'desplegada no enseña la nota hecha');
      ok(W.getComputedStyle(h).color !== W.getComputedStyle(q(`.pp-pt[data-nid="${n2.id}"]`)).color, 'la nota hecha no se ve atenuada');
      nhCtx(h); igual(nhMenu(), ['Volver a notas', 'Eliminar'], 'el menú de una nota hecha'); nhElige('Volver a notas'); await espera(200); await M.personal.render();
      ok(!(await M.personal.tareas()).find(x => x.id === n1.id).hecha && q(`.pp-pt:not(.hecha)[data-nid="${n1.id}"]`) && !q('[data-pp="nhechas"]'), '«Volver a notas»');
      ppTecla('z', { metaKey: true }); await espera(200); await M.personal.render();
      ok((await M.personal.tareas()).find(x => x.id === n1.id).hecha, '⌘Z no la deja hecha otra vez');
      igual((await M.personal.lista()).filter(x => x.tipo === 'nota').map(x => x.id), [n2.id], 'el iPhone ve la nota hecha');
    } finally { st0(); try { M.personal._p.salirEsp(false); } catch (e) { /* */ } paginaCerrada(); await sinTareas(); }
  });
  const st0 = () => { try { if (M.personal.estado().nHechas) q('[data-pp="nhechas"]').click(); } catch (e) { /* */ } };
  prueba('NH2', 'Eliminar una nota, una tarea o una sesión (D-385): no pregunta; sale «Nota eliminada.», «Tarea eliminada.», «Sesión eliminada.» o «Reunión eliminada.» con «Deshacer» unos segundos, que la devuelve entera (y es su paso de ⌘Z); ⌘Z la devuelve también; una nota vacía se sigue borrando sola (D-182)', async () => {
    await tablero([pub(1)]); await sinTareas();
    const hay = async id => !!(await M.personal.tareas()).find(x => x.id === id);
    try {
      await paginaAbierta(); await seListo(); await ppClic('.pp-tabs [data-p="tareas"]'); await ppClic('[data-pp="tvista"][data-v="lista"]');
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Una nota' }), t = await M.personal.tarea({ txt: 'Una tarea', fecha: '2026-10-03', hora: '10:00' });
      await M.personal._p.cambiar(t.id, x => { x.subtareas = [{ id: 'stnh2a', txt: 'Paso' }]; x.detalles = 'Con detalles'; return x; }); await M.personal.render();   // su subtarea sin hacer: hecha, cerraría la tarea (D-380) y la llevaría a «Hechas hoy» (al día a propósito, D-411)
      nhCtx(q(`.pp-tareas [data-nid="${n.id}"]`)); nhElige('Eliminar'); await espera(150);
      ok(!(await hay(n.id)) && !dialogo(), 'eliminar una nota pregunta o no la elimina');
      let a = await hasta(nhAviso, 2000, 'el aviso de la nota'); ok(/^Nota eliminada\./.test(a.textContent) && /Deshacer/.test(a.textContent), 'el aviso: ' + a.textContent);
      a.querySelector('button').click(); await espera(200); ok(await hay(n.id), '«Deshacer» no devuelve la nota');
      ppTecla('z', { metaKey: true, shiftKey: true }); await espera(200); ok(!(await hay(n.id)), '«Deshacer» no era el paso de ⌘Z (⇧⌘Z no la elimina otra vez)');
      ppTecla('z', { metaKey: true }); await espera(200); ok(await hay(n.id), '⌘Z no la devuelve');
      // una tarea: el menú, el aviso y ⌘Z, que la devuelve entera
      await M.personal.render(); nhCtx(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`)); ok(nhMenu().includes('Eliminar tarea') && !nhMenu().some(x => /Borrar/.test(x)), 'el menú de una tarea: ' + json(nhMenu()));
      nhElige('Eliminar tarea'); await espera(150); ok(!(await hay(t.id)), 'no se elimina la tarea');
      a = await hasta(nhAviso, 2000, 'el aviso de la tarea'); ok(/^Tarea eliminada\./.test(a.textContent), 'el aviso: ' + a.textContent);
      ppTecla('z', { metaKey: true }); await espera(200);
      const k = (await M.personal.tareas()).find(x => x.id === t.id); igual([k && k.txt, k && k.hora, k && k.detalles, k && k.subtareas.length], ['Una tarea', '10:00', 'Con detalles', 1], '⌘Z no la devuelve entera');
      // «Deshacer» cuando ya no es el último paso: la devuelve igual
      await M.personal.eliminar(t.id); a = await hasta(nhAviso, 2000, 'el aviso otra vez');
      await M.personal.tarea({ txt: 'Otra cosa' }); a.querySelector('button').click(); await espera(200);
      ok(await hay(t.id), '«Deshacer» tras otro cambio no la devuelve');
      // una sesión y una reunión
      const s1 = await M.sesiones._test.crear({ txt: 'Rodaje', clase: 'foto', fecha: '2026-10-04', cliente: CLIENTE }), s2 = await M.sesiones._test.crear({ txt: 'Reunión NH2', clase: 'reunion', fecha: '2026-10-04', cliente: CLIENTE });
      await M.personal.render(); nhCtx(q(`.pp-tk[data-tid="${s1.id}"] .pp-tt`)); nhElige('Eliminar sesión'); await espera(150);
      a = await hasta(nhAviso, 2000, 'el aviso de la sesión'); ok(/^Sesión eliminada\./.test(a.textContent) && !(await hay(s1.id)), 'el aviso: ' + a.textContent);
      ok(await M.personal.eliminar(s2.id), 'eliminar la reunión'); a = await hasta(() => { const x = nhAviso(); return x && /Reunión/.test(x.textContent) && x; }, 2000, 'el aviso de la reunión'); ok(/^Reunión eliminada\./.test(a.textContent), 'el aviso: ' + a.textContent);
    } finally { paginaCerrada(); await sinTareas(); }
  });
  prueba('NH3', 'Una nota hecha de un esporádico (D-385): no va a su web aunque tenga el ojo abierto (y cambia lo que viaja: cambio sin enviar), no cuenta en sus notas, y su página la enseña plegada en «Hechas · N»', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, n } = await epCliente('nh3esp', 'Esporádico NH3');
      await M.personal._p.cambiar(n.id, x => { x.visible = true; return x; });
      await epAbre(e.id);
      await conWeb(async () => {
        wbSesion(); await espera(60);
        let P = await M.web.paquete(); ok((P.tareasNotas || []).some(x => x.id === n.id), 'la nota visible no viaja');
        await M.personal.notaHecha(n.id, true); await M.personal.render();
        P = await M.web.paquete(); ok(!(P.tareasNotas || []).some(x => x.id === n.id), 'la nota hecha viaja');
      });
      const pg = q(`.pp-ep[data-esp="${e.id}"]`); ok(pg && !pg.querySelector(`.pp-pt:not(.hecha)[data-nid="${n.id}"]`), 'la nota hecha sigue entre sus notas');
      const b = pg.querySelector('[data-pp="nhechas"]'); ok(b && /Hechas\s*1/.test(b.textContent), 'su página sin «Hechas · 1»');
      b.click(); await espera(120); ok(q(`.pp-ep .pp-pt.hecha[data-nid="${n.id}"]`), 'su página no enseña la nota hecha desplegada');
      ok(!q(`.pp-ep .pp-pt.hecha[data-nid="${n.id}"] .pp-tn-ojo`), 'una nota hecha lleva su ojo');
    } finally { st0(); await epFin(); }
  });

  prueba('RV1', 'Arreglos de la revisión del lote 2 en las preguntas (D-383): una lista mal escrita no borra la guardada; la casilla de otra pregunta, mientras se escribe una respuesta, se marca al primer clic; «Duplicar sesión» copia las preguntas sin sus respuestas; en el iPhone, el texto libre de antes se puede escribir', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      await M.preguntas.cargar([{ grupo: 'Carta', preguntas: ['¿Cuántos platos nuevos?'] }]);
      const mal = await M.preguntas.cargar([{ grupo: 'Carta', preguntas: [{ texto: '¿Clave equivocada?' }] }, '   ']);
      ok(mal.error, 'una lista sin preguntas se carga: ' + json(mal));
      igual(await M.preguntas.ver(), [{ grupo: 'Carta', preguntas: ['¿Cuántos platos nuevos?'] }], 'una lista mal escrita borró la guardada');
      const r = await M.sesiones._test.crear({ txt: 'Reunión RV1', clase: 'reunion', fecha: '2026-10-03', cliente: CLIENTE });
      await pqPon(r.id, [{ id: 'pgrv1a', nombre: 'Carta', items: [{ id: 'pqrv1a', p: '¿Primera?' }, { id: 'pqrv1b', p: '¿Segunda?' }] }], { texto: 'De antes' });
      await seAbrir(r.id);
      let rr = seQ('[data-q="pqrv1a"] [data-campo$=":r"]'); ppRaton(rr, 'click', 1); await espera(80);
      rr = seQ('[data-q="pqrv1a"] [data-campo$=":r"]'); ok(rr.isContentEditable, 'la respuesta no se escribe');
      await naEscribe(rr, 'Sí'); await espera(80);
      seQ('[data-q="pqrv1b"] [data-hj="pq-hecha"]').click(); await espera(400);
      const k = await seRec(r.id), it = id => pqAp(k).grupos[0].items.find(x => x.id === id);
      igual([it('pqrv1a').r, it('pqrv1a').hecha, !!it('pqrv1b').hecha], ['Sí', true, true], 'la casilla mientras se escribe no se marca al primer clic');
      ok(!seHoja().querySelector('[contenteditable]'), 'la escritura no terminó');
      ppTecla('Escape'); await espera(250);
      // duplicar: las preguntas, sin sus respuestas ni sus marcas
      await M.personal.duplicarSesion(r.id);
      const cp = await hasta(async () => (await M.personal.tareas()).find(x => x.tipo === 'sesion' && /^Copia de /.test(x.txt)), 3000, 'la copia');
      igual(pqAp(cp).grupos[0].items, [{ id: 'pqrv1a', p: '¿Primera?' }, { id: 'pqrv1b', p: '¿Segunda?' }], 'la copia lleva las respuestas o las marcas');
      ok(!('fotos' in pqAp(cp).grupos[0]), 'la copia añade fotos a un grupo de preguntas');
      // el iPhone: el texto libre de antes
      igual(await M.sesiones.movil.editar(r.id, 'texto', { ap: 'preguntas', texto: 'De antes, retocado' }), { ok: true }, 'el iPhone no escribe el texto de antes');
      igual(pqAp(await seRec(r.id)).texto, 'De antes, retocado', 'el texto de antes desde el iPhone');
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } await sinTareas(); }
  });
  prueba('RV2', 'Arreglos de la revisión del lote 2 en la hora (D-384): «Sin hora» con una hora ya escrita la quita; borrar la fecha a teclado no deja la hora de antes para el día siguiente; Semana ordena por la hora dentro del día', async () => {
    await tablero([pub(1)]); await sinTareas();
    const rec = async id => (await M.personal.tareas()).find(k => k.id === id);
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]'); await ppClic('[data-pp="tvista"][data-v="lista"]');
      const t = await M.personal.tarea({ txt: 'Con fecha', fecha: '2026-10-05' }); await M.personal.render();
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(400);
      const tt = ppCard().querySelector('[data-pp="ct"]'); ppRaton(tt, 'click', 1); ppRaton(tt, 'click', 2); ppRaton(tt, 'dblclick', 2); await espera(350);
      let pop = await hrCal(ppCard().querySelector('.pp-cfecha')); hrEscribe(pop, '10:30'); pop.querySelector('.mx-sinh').click(); await espera(300);
      ok(!('hora' in (await rec(t.id))), '«Sin hora» con una hora escrita la pone: ' + json(await rec(t.id)));
      pop = await hrCal(ppCard().querySelector('.pp-cfecha')); hrTecla(hrEscribe(pop, '09:00'), 'Enter'); await hasta(async () => (await rec(t.id)).hora === '09:00', 3000, 'la hora');
      // borrar la fecha a teclado: la hora se va con ella y no vuelve con otro día
      const inp = M.controles.gemelo(ppCard().querySelector('.pp-cfecha')).querySelector('input'); inp.focus(); inp.value = '';
      inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(250);
      ok(!('fecha' in (await rec(t.id))) && !('hora' in (await rec(t.id))), 'borrar la fecha deja la hora');
      pop = await hrCal(ppCard().querySelector('.pp-cfecha')); igual(hrIn(pop).value, '', 'el calendario enseña la hora de antes');
      pop.querySelector('.mx-d[data-v="2026-10-08"]').click(); await hasta(async () => (await rec(t.id)).fecha === '2026-10-08', 3000, 'otro día');
      ok(!('hora' in (await rec(t.id))), 'la hora de antes vuelve con otro día');
      ppTecla('Escape'); await espera(40); ppTecla('Escape'); await espera(80);
      // Semana: por la hora dentro del día
      const a = await M.personal.tarea({ txt: 'Tarde', fecha: '2026-10-01', hora: '18:00' }), b = await M.personal.tarea({ txt: 'Pronto', fecha: '2026-10-01', hora: '08:00' });
      await ppClic('[data-pp="tvista"][data-v="semana"]');
      igual(qa('.pp-fi[data-tid]').map(e => e.dataset.tid).filter(x => x === a.id || x === b.id), [b.id, a.id], 'Semana no ordena por la hora');
      await ppClic('[data-pp="tvista"][data-v="lista"]');
    } finally { if (q('.mx-calpop')) { ppTecla('Escape'); await espera(250); } paginaCerrada(); await sinTareas(); }
  });
  prueba('RV3', 'Arreglos de la revisión del lote 2 en las notas (D-385): la nota hecha de un cliente mensual ya no se ve en Tareas ni deja su círculo, y se guarda (al día a propósito, D-760); «Hechas» vuelve plegada al abrir la página; la tarjeta de una nota hecha no lleva el ojo', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]'); await ppClic('[data-pp="tvista"][data-v="lista"]');
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Del cliente', cliente: CLIENTE }); await M.personal.notaHecha(n.id, true); await M.personal.render();
      ok(!q(`[data-pp="tcli"][data-c="${CLIENTE}"]`) && !q(`.pp-tareas [data-nid="${n.id}"]`) && (await M.personal.notasMovil()).hechas.some(x => x.id === n.id), 'con solo una nota hecha sale su círculo, o se perdió');
      const e0 = { id: 'esrv3', tipo: 'esporadico', txt: 'Esporádico RV3', creada: '2026-10-01T09:00:00.000Z', at: new Date().toISOString() };
      await M.personal._p.hacer([{ id: e0.id, despues: e0 }]);
      const n1 = await M.personal.tarea({ tipo: 'nota', txt: 'Hecha suya', cliente: e0.id }); await M.personal.notaHecha(n1.id, true); await epAbre(e0.id);
      const b = q('.pp-ep [data-pp="nhechas"]'); ok(b && /Hechas\s*1/.test(b.textContent), 'su nota hecha no se ve'); b.click(); await espera(80);
      ok(M.personal.estado().nHechas, '«Hechas» no se despliega');
      paginaCerrada(); await paginaAbierta(); ok(!M.personal.estado().nHechas, '«Hechas» no vuelve plegada al abrir la página');
      const n2 = await M.personal.tarea({ tipo: 'nota', txt: 'Suya', cliente: e0.id }); await M.personal._p.cambiar(n2.id, x => { x.visible = true; return x; }); await M.personal.notaHecha(n2.id, true);
      M.personal._p.abrirCard(n2.id); await espera(200);
      ok(ppCard() && !ppCard().querySelector('.pp-tn-ojo'), 'la tarjeta de una nota hecha lleva el ojo');
      ppTecla('Escape'); await espera(200);
    } finally { relojVuelve(); paginaCerrada(); await sinTareas(); }
  });

  prueba('RV4', 'Arreglos de la segunda ronda del lote 2 (D-383, D-385): una respuesta que se escribe conserva su línea fina (D-213); la casilla de la misma pregunta que se escribe queda marcada a mano (no «sola») y el foco vuelve a ella; «Hechas» vuelve plegada al salir de la página de un esporádico', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Reunión RV4', clase: 'reunion', fecha: '2026-10-03', cliente: CLIENTE });
      await pqPon(r.id, [{ id: 'pgrv4a', nombre: 'Carta', items: [{ id: 'pqrv4a', p: '¿Una?' }] }]);
      await seAbrir(r.id);
      let rr = seQ('[data-q="pqrv4a"] [data-campo$=":r"]'); ppRaton(rr, 'click', 1); await espera(80);
      rr = seQ('[data-q="pqrv4a"] [data-campo$=":r"]'); ok(rr.isContentEditable && W.getComputedStyle(rr).boxShadow !== 'none', 'la respuesta que se escribe pierde su línea: ' + W.getComputedStyle(rr).boxShadow);
      D.execCommand('insertText', false, 'Seis');
      seQ('[data-q="pqrv4a"] [data-hj="pq-hecha"]').click(); await espera(400);
      const it = pqAp(await seRec(r.id)).grupos[0].items[0];
      ok(it.r === 'Seis' && it.hecha && !it.auto, 'la casilla de la misma pregunta queda como marcada sola: ' + json(it));
      ok(D.activeElement && D.activeElement.matches('[data-q="pqrv4a"] [data-hj="pq-hecha"]'), 'el foco no vuelve a la casilla');
      ppTecla('Escape'); await espera(250); M.personal._p.cerrarCard(true);
      // «Hechas» al volver de la página de un esporádico
      const e0 = { id: 'esrv4', tipo: 'esporadico', txt: 'Esporádico RV4', creada: '2026-10-01T09:00:00.000Z', at: new Date().toISOString() };
      await M.personal._p.hacer([{ id: e0.id, despues: e0 }]);
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Hecha RV4', cliente: e0.id }); await M.personal.notaHecha(n.id, true);
      M.personal._p.abrirEsp(e0.id); await hasta(() => q('.pp-ep[data-esp="esrv4"] [data-pp="nhechas"]'), 3000, 'su «Hechas»');
      q('.pp-ep [data-pp="nhechas"]').click(); await espera(80); ok(M.personal.estado().nHechas, '«Hechas» no se despliega');
      M.personal._p.salirEsp(false); await espera(80); ok(!M.personal.estado().nHechas, '«Hechas» sigue desplegada al volver');
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); await sinTareas(); }
  });

  prueba('PA4', 'No aprobado y Cancelado van en la barra solo si el mes que enseña tiene alguna: ninguno, uno o los dos; el ciclo anterior, ninguno (D-189)', async () => {
    const LS = 'mesa-cal-plegado', antes = W.localStorage.getItem(LS);
    try {
      W.localStorage.setItem(LS, '0');
      await tablero([pub(1), pub(2), pub(3)]);
      await hasta(() => M.calendario && q('.side > .cal .cleg'), 4000, 'la barra del calendario');
      const extra = () => qa('.side > .cal .cleg .cextra > span').map(e => e.textContent);
      igual(extra(), [], 'sin ninguna');
      ok(!q('.side > .cal .cleg .cextra'), 'sin ninguna queda su hueco');
      await porAprobar(['r1'], 'pa4'); M.setEstado('r1', 'noaprobado'); await espera(80);
      igual(extra(), ['No aprobado'], 'con una No aprobada');
      M.setEstado('r2', 'cancelado'); await espera(80);
      igual(extra(), ['No aprobado', 'Cancelado'], 'con una de cada');
      M.setEstado('r1', 'aprobado'); await espera(80);
      igual(extra(), ['Cancelado'], 'con una cancelada');
      igual(qa('.side > .cal .cleg .cextra > span > i').map(e => e.className), ['eico e-cancelado'], 'su marca');
      q('.side > .cal [data-cal="prev"]').click(); await espera(80);
      ok(q('.side > .cal .cleg.ro'), 'no está el ciclo anterior');
      igual(extra(), [], 'el ciclo anterior lleva No aprobado o Cancelado');
      q('.side > .cal [data-cal="next"]').click(); await espera(60);   // el calendario, otra vez en el mes del tablero
    } finally { if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
  });

  prueba('PA5', 'Avisos: en «Hoy y mañana» lo que no está Programado ni Publicado lleva franja y hora en color; en «Se ha pasado», fila tintada de rojo y estado en rojo; los reels también; las cifras y los grupos no cambian (D-190)', async () => {
    relojEn('2026-11-01T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 5), pub(2, 'Reel', 8), pub(3, 'Foto', 9), { ...pub(4, 'Foto', 10), date: '2026-11-10T18:00:00.000+01:00' }, pub(5, 'Reel', 11), { ...pub(6, 'Foto', 10), date: '2026-11-10T19:00:00.000+01:00' }]);
      await porAprobar(['r2', 'r3', 'r4', 'r5', 'r6'], 'pa5');
      M.setEstado(['r2', 'r3', 'r4', 'r5'], 'aprobado'); M.setEstado(['r3', 'r4'], 'programado');
      await M.flush();
      relojEn('2026-11-10T10:00:00+01:00');
      await paginaAbierta();
      const c = ppCifras(); igual([c.pasado, c.hoy, c.man], [2, 2, 1], 'las cifras');   // «Hoy» y «Mañana» aparte desde D-212
      igual(ppLineas('pasado'), ['r1', 'r2'], 'Se ha pasado');
      igual(ppLineas('hoy'), ['r4', 'r6', 'r5'], 'Hoy y mañana');
      const av = id => q(`.pp-av[data-slot="${id}"]`), cs = e => W.getComputedStyle(e), tok = k => cs(q('#mesa')).getPropertyValue(k).trim();
      const rgb = c => { const d = D.createElement('i'); d.style.color = c; q('#mesa').append(d); const v = cs(d).color; d.remove(); return v; };
      // Hoy y mañana: franja y hora en color en las que faltan (r6 en revisión, r5 reel), no en la Programada (r4)
      for (const id of ['r6', 'r5']) {
        ok(av(id).classList.contains('sinprog') && /inset/.test(cs(av(id)).boxShadow), `${id}: sin franja`);
        igual(cs(av(id).querySelector('.pp-cu')).color, rgb(tok('--chg')), `${id}: la hora no va en color`);
      }
      ok(!av('r4').classList.contains('sinprog') && cs(av('r4')).boxShadow === 'none', 'la Programada lleva marca');
      // Se ha pasado: fila tintada y estado en rojo (r1 sin foto, r2 reel «publicar a mano»)
      for (const id of ['r1', 'r2']) {
        ok(av(id).classList.contains('sinprog'), `${id}: sin marca`);
        igual(cs(av(id)).backgroundColor, rgb(tok('--red-soft')), `${id}: la fila no va tintada`);
        igual(cs(av(id).querySelector('.pp-est')).color, rgb(tok('--red')), `${id}: el estado no va en rojo`);
      }
      ok(/publicar a mano/.test(av('r2').textContent), 'el reel pasado ya no dice «publicar a mano»');
      // en Esperando al cliente y Falta programar, nada
      ok(!q('.pp-grupo[data-cat="espera"] .sinprog, .pp-grupo[data-cat="falta"] .sinprog'), 'la marca sale en otro grupo');
    } finally { paginaCerrada(); relojVuelve(); }
  });

  prueba('PA6', 'Nombres: «Por aprobar» se ve «En revisión» y «Aprobado», «Por programar», en la barra, la ventana, el calendario, las vencidas y la página personal; en revisión la lista ofrece «Aprobado → Por programar»; los valores de siempre no cambian (D-191)', async () => {
    const LS = 'mesa-cal-plegado', antes = W.localStorage.getItem(LS);
    try {
      W.localStorage.setItem(LS, '0');
      await tablero([pub(1), pub(2), pub(3)]);
      await hasta(() => M.calendario && q('.side > .cal .cleg'), 4000, 'la barra del calendario');
      for (let i = 0; i < 3 && q('.side > .cal .cleg.ro'); i++) { q('.side > .cal [data-cal="next"]').click(); await espera(60); }   // el mes del tablero, no el anterior
      igual(qa('.side > .cal .cleg .cpaso').map(e => e.textContent), ['Por empezar', 'Captions', 'En revisión', 'Por programar', 'Programado', 'Publicado'], 'la barra');
      igual(M._in.ESTADOS.map(e => e[0]), ['empezar', 'captions', 'aprobar', 'noaprobado', 'aprobado', 'programado', 'publicado', 'cancelado'], 'los valores de siempre');
      await porAprobar(['r1', 'r2'], 'pa6');
      // la ventana de una publicación en revisión
      M._in.openDetail('r1', 0); await espera(200);
      let sel = q('.detail .essel');
      igual(sel.options[sel.selectedIndex].textContent, 'En revisión', 'el estado en revisión');
      const ap = [...sel.options].find(o => o.value === 'aprobado');
      igual([ap.textContent, ap.dataset.dest], ['Aprobado', 'Por programar'], 'la opción de aprobar');
      M.controles.gemelo(sel).click(); await espera(150);
      const fila = qa('.mx-pop .mx-o').find(o => sel.options[+o.dataset.i] === ap), dest = fila && fila.querySelector('.mx-dest');
      ok(fila && fila.firstChild.textContent === 'Aprobado' && dest && dest.textContent === 'Por programar' && dest.querySelector('svg'), 'la lista no ofrece «Aprobado → Por programar»: ' + (fila && fila.textContent));
      fila.click(); await espera(150);
      igual(M._in.estadoDe(slot('r1')), 'aprobado', 'elegir «Aprobado» no la aprueba');
      sel = q('.detail .essel');
      igual(sel.options[sel.selectedIndex].textContent, 'Por programar', 'el estado tras aprobar');
      ok(/Por programar/.test(M.controles.gemelo(sel).textContent), 'el campo de la Mesa no dice «Por programar»');
      ok(![...sel.options].some(o => o.dataset.dest), 'aprobada, la lista sigue con el destino');
      M._in.closeDetail(); await espera(60);
      // el calendario
      igual(['r1', 'r2'].map(id => q(`.side > .cal .chip[data-slot="${id}"] .cl > i`).title), ['Por programar', 'En revisión'], 'las marcas del calendario');
      // la página personal
      relojEn('2026-11-01T10:00:00+01:00');
      await paginaAbierta();
      ok(/Por programar/.test(q('.pp-av[data-slot="r1"]').textContent) && /En revisión/.test(q('.pp-av[data-slot="r2"]').textContent), 'los avisos no dicen los nombres nuevos');
      paginaCerrada();
      // las vencidas
      relojEn('2026-11-10T10:00:00+01:00'); await M._test.vencRevisar(false); M.calendario.render();
      M.calendario.vencidas(); const d = await hasta(() => q('.detail:not([hidden])[data-dlg="venc"]'), 3000, 'la ventana de las vencidas');
      ok(/Por programar/.test(d.textContent) && /En revisión/.test(d.textContent) && !/Por aprobar|Aprobado/.test(d.textContent), 'las vencidas no dicen los nombres nuevos: ' + d.textContent);
      M._in.closeDetail();
    } finally { paginaCerrada(); relojVuelve(); if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
  });

  prueba('PA7', 'Paso automático: el mes avanza y retrocede solo con sus publicaciones; con todo aprobado y un reel sin marcar está en Por programar y pasa a Programado al marcarlo; un caption elegido y vacío no cuenta; ⌘Z lo devuelve; la página personal enseña el mismo paso (D-192)', async () => {
    const LS = 'mesa-cal-plegado', antes = W.localStorage.getItem(LS);
    try {
      W.localStorage.setItem(LS, '0');
      await tablero([pub(1), pub(2, 'Reel')]);
      await hasta(() => M.calendario && q('.side > .cal .cleg'), 4000, 'la barra del calendario');
      for (let i = 0; i < 3 && q('.side > .cal .cleg.ro'); i++) { q('.side > .cal [data-cal="next"]').click(); await espera(60); }
      const paso = () => M._in.pasoDe(M._in.S, MES), actual = () => (q('.side > .cal .cleg .cpaso.act') || {}).textContent;
      igual(paso(), 'empezar', 'un mes sin fotos');
      await porAprobar(['r1', 'r2'], 'pa7');
      igual(paso(), 'aprobar', 'no llega solo a En revisión');
      M.setEstado(['r1', 'r2'], 'aprobado'); M.setEstado('r1', 'programado');
      igual(paso(), 'aprobado', 'con un reel sin marcar no está en Por programar');
      await hasta(() => actual() === 'Por programar', 3000, 'la barra en Por programar');
      igual(qa('.side > .cal .cleg button.cpaso').map(e => e.dataset.paso), ['programado'], 'lo hecho se pulsa');
      await paginaAbierta();
      ok(/Por programar/.test((q(`.tj[data-c="${CLIENTE}"] .tj-m`) || {}).textContent || ''), 'la página personal no enseña el mismo paso');
      paginaCerrada();
      M.setEstado('r2', 'programado');
      igual(paso(), 'programado', 'al marcar el reel no pasa a Programado');
      M._test.undo(); await espera(60);
      igual(paso(), 'aprobado', '⌘Z no devuelve el paso');
      // un caption elegido y vacío no cuenta: la publicación y el mes vuelven a Captions
      await espera(2100); const c = slot('r2').caption; M._test.setSlot('r2', { caption: { ...c, text: c.text.map((t, i) => i === c.pick ? '  ' : t) } }); M._in.changed();
      igual([M._in.estadoDe(slot('r2')), paso()], ['captions', 'captions'], 'un caption vacío cuenta');
      M._test.setSlot('r2', { caption: c }); M._in.changed();   // escrito otra vez (los captions no van en el ⌘Z de la Mesa)
      igual([M._in.estadoDe(slot('r2')), paso()], ['aprobado', 'aprobado'], 'escrito otra vez no vuelve');
    } finally { paginaCerrada(); if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
  });

  prueba('PA8', 'Arreglos de la revisión: un mes sin publicaciones no tiene paso que pulsar; con solo una retrasada a mano en revisión, «Por programar» dice que nada cambia; la página personal, con un tablero que no está abierto, no cuenta como aprobada una que ya no tiene caption (D-192)', async () => {
    const LS = 'mesa-cal-plegado', antes = W.localStorage.getItem(LS);
    try {
      W.localStorage.setItem(LS, '0');
      await tablero([pub(1), pub(2)]);
      await hasta(() => M.calendario && q('.side > .cal .cleg'), 4000, 'la barra del calendario');
      for (let i = 0; i < 3 && q('.side > .cal .cleg.ro'); i++) { q('.side > .cal [data-cal="next"]').click(); await espera(60); }
      M.setEstado(['r1', 'r2'], 'cancelado'); await espera(80);
      ok(!q('.side > .cal .cleg button.cpaso'), 'un mes sin publicaciones tiene un paso que pulsar');
      M.setEstado(['r1', 'r2'], null); await espera(60);
      await porAprobar(['r1', 'r2'], 'pa8');
      M.setEstado('r2', 'cancelado'); M.setEstado('r1', 'aprobado'); M.setEstado('r1', 'aprobar');
      ok(M._in.retenida(slot('r1')), 'r1 no está retrasada a mano');
      const d = await pulsarPaso('aprobado');
      ok(d && /Ninguna publicación cambia de estado/.test(d.querySelector('.xwhat').textContent) && /retrasada a mano$/.test(lis(d)[0]), 'la ventana: ' + (d && d.textContent));
      await cerrarPaso();
      M.setEstado('r1', 'aprobado');
      const c = slot('r1').caption; M._test.setSlot('r1', { caption: { ...c, text: c.text.map((t, i) => i === c.pick ? '' : t) } }); M._in.changed();
      igual(M._in.pasoDe(M._in.S, MES), 'captions', 'en la Mesa');
      await M.flush();
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [], past: [], force: true });   // el del cliente de prueba ya no es el abierto
      await paginaAbierta();
      const nov = qa(`.tj[data-c="${CLIENTE}"] .tj-m>span`).find(e => /noviembre/i.test(e.textContent));
      ok(nov && nov.querySelector('b').textContent === 'Captions', 'la página no enseña el mismo paso: ' + (nov && nov.textContent));
    } finally {
      paginaCerrada(); if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes);
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 1, slots: [], past: [], force: true }); await limpiar();
    }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
