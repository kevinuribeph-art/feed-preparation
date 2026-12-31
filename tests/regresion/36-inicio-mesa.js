'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js

  // ---- inicio-mesa · lote 1 ---- la fecha y las cuatro tarjetas de arriba (D-906 a D-912)
  const IM1_HOY = '2026-11-10T10:00:00+01:00';   // un martes
  const im1SinNb = e => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
  // lo que dice una tarjeta, por partes
  const im1Hoy = () => { const t = ptT('hoy'), x = s => im1SinNb(t.querySelector(s)); return { n: x('.pt-n'), que: x('.pt-c > span'), man: x('.pt-z'), pil: x('.pt-pil'), hechas: x('.pt-d > span'), sig: x('.pt-s'), barra: [...t.querySelectorAll('.pt-b i')].map(i => (i.classList.contains('ok') ? 1 : 0)).join('') }; };
  const im1Cob = () => { const t = ptT('cob'), x = s => im1SinNb(t.querySelector(s)); return { n: x('.pt-n'), que: x('.pt-c > span'), cobrado: x('.pt-z'), pil: x('.pt-pil'), fila: x('.pt-f'), pie: x('.pt-d'), barra: [...t.querySelectorAll('.pt-b i')].map(i => [i.className, +i.style.flexGrow]) }; };
  const im1Dias = () => [...ptT('prog').querySelectorAll('.pt-w > span')].map(s => s.querySelector('small').textContent + [...s.querySelectorAll('i')].map(i => i.className).join(' ')).join('|');
  const im1Esp = () => [...ptT('esp').querySelectorAll('.pt-q > span')].map(s => [s.dataset.c, s.title]);
  // tareas tal cual, sin pasar por la pantalla
  const im1Pon = async l => { const at = '2026-11-01T09:00:00.000Z'; for (const r of l) await M._in.idbPut('tareas', r.id, { tipo: 'tarea', creada: at, at, ...r }); M.personal._test.olvidar(); if (M.personal.abierta()) await M.personal.render(); };
  const im1Mod = async () => { await hasta(() => M.personal && M.personal._p && M.personal._p.EXT.portada && M.sesiones && M.campanas && M.web && W.RuedaComun, 8000, 'portada.js y lo suyo'); };
  const im1Limpio = async () => { const p = M.personal._p; if (p.EXT.portada) p.EXT.portada.cerrar(); M._in.clearToasts(); paginaCerrada(); relojVuelve(); M._test.barra(0); await M._test.campBorrarTodo(); await M._test.cobBorrarTodo(); await sinTareas(); if ((await M.clients()).some(c => c.id === CLIENTE2)) await M.estadoCliente(CLIENTE2, 'activo'); };
  // las tarjetas cuentan lo de todos los clientes: fuera los meses que otra prueba dejó en los suyos (JX2, por ejemplo)
  const im1Solo = async () => { const l = async () => ((await M._in.idbAll('boards')) || []).filter(b => b.client !== CLIENTE && b.client !== CLIENTE2); if (!(await l()).length) return; await tablero([pub(1)]); for (const b of await l()) await M.purge(b.key); igual((await l()).map(b => b.key), [], 'quedan meses de otras pruebas'); };
  // el reloj, los módulos y todo como estaba al acabar
  const IM1_CON = fn => async () => { await im1Mod(); await im1Solo(); await sinTareas(); await M._test.campBorrarTodo(); await M._test.cobBorrarTodo(); relojEn(IM1_HOY); try { await fn(); } finally { await im1Limpio(); } };
  const im1Abre = async (o = {}) => { await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false }, avTareas: false, ...o }); await M.personal.render(); await espera(40); };
  const im1Cobros = () => M.cobros.cargar([   // hoy, 10 de noviembre
    { id: 'jt-a', cliente: CLIENTE, periodo: '2026-10', importe: 600, factura: 'A', emitida: '2026-10-20', vence: '2026-10-30', cobrada: '2026-11-06' },
    { id: 'jt-b', cliente: CLIENTE, periodo: '2026-09', importe: 500, factura: 'B', emitida: '2026-09-20', vence: '2026-09-30', cobrada: '2026-10-02' },
    { id: 'jt-c', cliente: CLIENTE, periodo: '2026-11', importe: 450, factura: 'C', emitida: '2026-11-01', vence: '2026-11-25' },
    { id: 'jt-d', cliente: CLIENTE, periodo: '2026-08', importe: 380, factura: 'D', emitida: '2026-10-26', vence: '2026-11-05' },
    { id: 'jt-e', cliente: CLIENTE, periodo: '2026-12', importe: 999, factura: '', emitida: '2026-12-01', vence: '2026-12-11' },
    { id: 'jt-f', cliente: CLIENTE2, periodo: '2026-10', importe: 12000, factura: 'F', emitida: '2026-10-30', vence: '2026-11-20' }]);

  prueba('JT45', 'Arriba del inicio, la fecha en una línea («Martes 10, de Noviembre») y nada más a su lado; debajo, cuatro tarjetas iguales de ancho y, debajo, la página de siempre; a las doce de la noche cambian solas; fuera las cinco cifras, «Semana · Mes» y las sumas de Clientes (D-906, D-907, D-911)', IM1_CON(async () => {
    await hfCli2(); await tablero([pub(1, 'Foto', 11)]); await im1Pon([{ id: 'tkjt45aaaaaa', txt: 'De mañana JT45', fecha: '2026-11-11', cliente: CLIENTE }]); await im1Abre();
    const h = q('.pp-dia'); igual([h.tagName, h.textContent, h.nextElementSibling.className, q('.pp-top').children.length], ['H1', 'Martes 10, de Noviembre', 'pt-fila', 2], 'la cabecera');
    igual(qa('.pp-top .pt-t h2').map(x => x.textContent), ['Hoy', 'Falta programar', 'Esperando al cliente', 'Por cobrar'], 'las tarjetas');
    igual(['.pp-cifras', '.pp-periodo', '.pp-ing', '[data-pp="modo"]', '[data-pp="desp"]', '[data-pp="rango"]'].filter(s => q(s)), [], 'algo de lo de antes sigue');
    const rs = qa('.pp-top .pt-t').map(x => x.getBoundingClientRect()), top = s => q(s).getBoundingClientRect().top; ok(rs.every(r => Math.abs(r.width - rs[0].width) < .6 && Math.abs(r.top - rs[0].top) < .6 && Math.abs(r.height - rs[0].height) < .6), 'no son iguales: ' + json(rs.map(r => [r.width, r.height])));
    ok(top('.pp-clientes') > rs[0].bottom && top('.pp-rail') > rs[0].bottom && q('.pp-rail').getBoundingClientRect().left > q('.pp-clientes').getBoundingClientRect().right, 'debajo, no están Clientes a la izquierda y Avisos a la derecha');
    igual([im1Hoy().n, im1Hoy().man], ['Nada', 'Mañana, 1 cosa'], 'a las 10:00'); relojEn('2026-11-10T23:59:30+01:00'); await M.personal.render(); igual([q('.pp-dia').textContent, im1Hoy().n], ['Martes 10, de Noviembre', 'Nada'], 'a las 23:59');
    relojEn('2026-11-11T00:00:05+01:00'); await M.personal.render(); igual([q('.pp-dia').textContent, im1Hoy().n, im1Hoy().man, im1Dias()[0]], ['Miércoles 11, de Noviembre', '1', 'Mañana, 0 cosas', 'X'], 'a las 00:00');
    for (const [d, t] of [['2026-12-31', 'Jueves 31, de Diciembre'], ['2027-01-01', 'Viernes 1, de Enero'], ['2026-11-01', 'Domingo 1, de Noviembre']]) { relojEn(d + 'T12:00:00+01:00'); await M.personal.render(); igual(q('.pp-dia').textContent, t, d); }
  }));

  const im1Dia = async () => {   // el 10 de noviembre: lo que hay está contado a mano en JT46
    await hfCli2(); await tablero([{ ...pub(1, 'Foto', 10), date: '2026-11-10T18:00:00.000+01:00' }]);
    const h = '2026-11-10T08:00:00.000Z';
    await im1Pon([{ id: 'tkjt46hoy001', txt: 'A las nueve, ya pasó', fecha: '2026-11-10', hora: '09:00', cliente: CLIENTE }, { id: 'tkjt46per001', txt: 'Recoger el <b>regalo</b>', fecha: '2026-11-10', hora: '16:30', personal: true }, { id: 'tkjt46hec001', txt: 'Hecha hoy', fecha: '2026-11-10', cliente: CLIENTE, hecha: h },
      { id: 'tkjt46var001', txt: 'De ayer a mañana', fecha: '2026-11-09', fin: { fecha: '2026-11-11' }, cliente: CLIENTE2 }, { id: 'tkjt46tar001', txt: 'Tarde personal', fecha: '2026-11-08', personal: true }, { id: 'tkjt46tar002', txt: 'Tarde de trabajo', fecha: '2026-10-20', fin: { fecha: '2026-10-22' }, cliente: CLIENTE },
      { id: 'tkjt46man001', txt: 'Mañana trabajo', fecha: '2026-11-11', cliente: CLIENTE }, { id: 'tkjt46man002', txt: 'Mañana personal', fecha: '2026-11-11', personal: true }, { id: 'tkjt46sin001', txt: 'Sin fecha' }, { id: 'tkjt46vie001', txt: 'Hecha y de antes', fecha: '2026-11-07', cliente: CLIENTE, hecha: '2026-11-07T10:00:00.000Z' }, { id: 'tkjt46lej001', txt: 'Pasado mañana', fecha: '2026-11-12', cliente: CLIENTE },
      { id: 'ntjt46not001', tipo: 'nota', txt: 'Una nota', cliente: CLIENTE }]);
    await M.sesiones._test.crear({ txt: 'Sesión de hoy', clase: 'foto', fecha: '2026-11-10', hora: '18:00', cliente: CLIENTE }); await M.sesiones._test.crear({ txt: 'Reunión de mañana', clase: 'reunion', fecha: '2026-11-11', cliente: CLIENTE });
    const c = await M.campanas.cargar([{ id: 'ca-jt46', cliente: CLIENTE, nombre: 'Campaña JT46', ancla: { fecha: '2026-11-10' }, entregables: [{ nombre: 'De hoy', d: 0, estado: 'pendiente' }, { nombre: 'De hoy, hecho', d: 0, estado: 'hecho' }, { nombre: 'De hoy, lo aprueba el cliente', d: 0, estado: 'aprobar' }, { nombre: 'De ayer', d: -1, estado: 'pendiente' }] }]); ok(c && c.ok, 'la campaña: ' + json(c));
  };
  prueba('JT46', '«Hoy» cuenta las cosas de hoy sin hacer (tareas, también las de varios días, sesiones, reuniones y entregables; nunca una publicación), con un trozo de barra por cosa y las hechas primero, «N retrasadas», «Mañana, N cosas», «N hechas de M» y lo siguiente con hora; y «Todo · Trabajo · Personal» cambia los cinco números (D-908)', IM1_CON(async () => {
    await im1Dia(); await im1Abre(); const poner = async v => { M.personal._p.st.hq = v; await M.personal.render(); M.personal._p.pintar(); return im1Hoy(); };
    igual(im1Hoy(), { n: '5', que: 'por hacer', man: 'Mañana, 4 cosas', pil: '3 retrasadas', hechas: '2 hechas de 7', sig: '16:30 Recoger el <b>regalo</b>', barra: '1100000' }, 'Todo');
    igual(await poner('trab'), { n: '4', que: 'por hacer', man: 'Mañana, 3 cosas', pil: '2 retrasadas', hechas: '2 hechas de 6', sig: '18:00 Sesión de hoy', barra: '110000' }, 'Trabajo');
    igual(await poner('pers'), { n: '1', que: 'por hacer', man: 'Mañana, 1 cosa', pil: '1 retrasada', hechas: '0 hechas de 1', sig: '16:30 Recoger el <b>regalo</b>', barra: '0' }, 'Personal');
    await poner('todo'); await M.personal.hecha('tkjt46per001'); await M.personal.render(); igual([im1Hoy().n, im1Hoy().hechas, im1Hoy().sig, im1Hoy().barra], ['4', '3 hechas de 7', '18:00 Sesión de hoy', '1110000'], 'al hacer una');
    await M.personal.hecha('tkjt46per001', false); await M.personal.hecha('tkjt46var001'); await M.personal.render(); igual([im1Hoy().n, im1Hoy().hechas, im1Hoy().man], ['4', '3 hechas de 7', 'Mañana, 3 cosas'], 'al hacer la de varios días');
    await M.personal.hecha('tkjt46var001', false); await M.personal.set({ avTareas: true }); await M.personal.render(); igual(im1Hoy().n, '5', 'con «Tareas» encendido en Avisos'); await M.personal.set({ avTareas: false });
    await M.estadoCliente(CLIENTE2, 'pausa'); await M.personal.render(); igual([im1Hoy().n, im1Hoy().man], ['4', 'Mañana, 3 cosas'], 'lo de un cliente en pausa');
    relojEn('2026-11-10T19:00:00+01:00'); await M.personal.render(); igual(im1Hoy().sig, 'Nada más con hora', 'por la noche');
    ok(!ptT('hoy').dataset.pp && !ptT('hoy').classList.contains('abre'), '«Hoy» se abre');
  }));

  prueba('JT47', 'El filtro de «Hoy», en una rueda que cuelga de su botón: girarla cambia los números en el momento; elegir, Intro, Esc o un clic fuera la cierran y el foco vuelve; un dato que llega no la cierra; al abrir la Mesa, «Todo»; en «Vista cliente» no se abre (D-908, D-801)', IM1_CON(async () => {
    await im1Dia(); await im1Abre(); const b = () => q('[data-pp="pt-hoy"]'), g = () => q('.pt-glo'), c = () => g().querySelector('.rcol'), abre = async () => { b().focus(); b().click(); await hasta(() => g() && g().querySelectorAll('[role="option"]').length === 3, 2000, 'la rueda'); await espera(60); }, dice = () => [im1SinNb(b()), im1Hoy().n, !!g()];
    igual(dice(), ['Todo', '5', false], 'al abrir'); await abre(); igual([...c().children].map(x => x.textContent), ['Todo', 'Trabajo', 'Personal'], 'sus opciones'); igual([b().getAttribute('aria-expanded'), c().querySelector('.sel').textContent, D.activeElement === c()], ['true', 'Todo', true], 'abierta');
    const r = g().getBoundingClientRect(), rb = b().getBoundingClientRect(); ok(r.top >= rb.bottom && r.top - rb.bottom < 12 && Math.abs(r.right - rb.right) < 3, 'no cuelga de su botón: ' + json([r, rb]));
    c().scrollTop = c().children[0].offsetHeight; await hasta(() => im1Hoy().n === '4', 3000, 'girar no cambia los números'); igual(dice(), ['Trabajo', '4', true], 'girando');
    const e = g(); await M.personal.tarea({ txt: 'Llega con la rueda abierta', fecha: '2026-11-10', cliente: CLIENTE }); await M.personal.render(); await hasta(() => im1Hoy().n === '5', 3000, 'lo nuevo'); igual([g() === e, c().querySelector('.sel').textContent], [true, 'Trabajo'], 'un dato que llega la cierra o la mueve');
    naTecla(c(), 'ArrowDown'); await hasta(() => im1Hoy().n === '1', 3000, 'la flecha'); naTecla(c(), 'Escape'); await espera(60); igual([dice(), D.activeElement === b(), b().getAttribute('aria-expanded')], [['Personal', '1', false], true, 'false'], 'Esc');
    await abre(); c().children[0].click(); await espera(60); igual(dice(), ['Todo', '6', false], 'pulsar una opción'); await abre(); naTecla(c(), 'End'); await hasta(() => im1Hoy().n === '1', 3000, 'Fin'); sqClic(q('.pp-dia')); await espera(60); igual(dice(), ['Personal', '1', false], 'un clic fuera');
    await abre(); b().click(); await espera(60); igual(!!g(), false, 'su botón, otra vez'); paginaCerrada(); await im1Abre(); igual(dice(), ['Todo', '6', false], 'al volver a abrir'); await abre(); paginaCerrada(); igual(!!q('.pt-glo'), false, 'cerrar la página la deja en el aire');
    await im1Abre(); M._in.root().classList.add('client'); try { b().click(); await espera(40); ok(!g(), 'se abre en «Vista cliente»'); } finally { M._in.root().classList.remove('client'); }
    M._test.barra(236); await espera(60); await abre(); const r2 = g().getBoundingClientRect(); ok(r2.left >= 244 && r2.right <= W.innerWidth, 'con la barra puesta se mete debajo: ' + json(r2)); naTecla(c(), 'Escape');
  }));

  const im1Sale = async () => {   // lo que sale del 10 al 16 de noviembre, contado a mano en JT48
    relojEn('2026-11-01T10:00:00+01:00'); await hfCli2(); const col = { id: 'colabjt', name: 'Collab Reel JT', type: 'Collab Reel', date: '2026-11-15T19:00:00.000+01:00' };
    await tablero([pub(1)]); await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, past: [], force: true, slots: [pub(1, 'Foto', 10), { ...pub(2, 'Foto', 10), date: '2026-11-10T18:00:00.000+01:00' }, pub(3, 'Reel', 11), pub(4, 'Foto', 12), pub(5, 'Foto', 13), pub(6, 'Foto', 14), pub(7, 'Foto', 16), pub(8, 'Foto', 17), col] });
    await porAprobar(['r4', 'r5'], 'jt48'); M.setEstado('r4', 'aprobado'); M.setEstado('r4', 'programado'); M.setEstado('r6', 'cancelado');
    const h = [['2026-11-11', 1], ['2026-11-11', 0], ['2026-11-12', 1], ['2026-11-13', 0], ['2026-11-17', 0]].map(([d, z], i) => [M.hs.anadir(d, { time: `1${i}:00` }), z]); await M.flush(); const B = M._in.S;
    h.forEach(([id, z], i) => { const x = B.historias.find(y => y.id === id); if (z) x.zernio = { id: 'z-jt' + i, at: '2026-11-09T10:00:00Z' }; if (i === 3) x.cancelada = true; }); M._in.save(); await M.flush(); relojEn('2026-11-10T13:00:00+01:00');
  };
  prueba('JT48', '«Falta programar» cuenta lo que sale de hoy a seis días más y no está programado: también los reels y las historias (una por cliente y día), una collab una vez; no lo que espera al cliente, ni lo que ya pasó, ni lo cancelado, ni lo del séptimo día; y sus barras, un trozo por publicación y día (D-908)', IM1_CON(async () => {
    await im1Sale(); await im1Abre(); const t = ptT('prog');
    igual([ptN('prog'), im1SinNb(t.querySelector('.pt-c > span')), im1SinNb(t.querySelector('.pt-d')), im1SinNb(t.querySelector('.pt-r'))], ['5', 'de 8', '2 programadas', 'Próximos 7 días'], 'sus números');
    igual(im1Dias(), 'Mno|Xno no|Jok ok|Ves|S|Dno|Lno', 'las barras'); const col = [...t.querySelectorAll('.pt-w i')].map(i => W.getComputedStyle(i)); ok(rgbDe(col[3].backgroundColor).join() !== rgbDe(col[5].backgroundColor).join() && col[0].borderTopWidth !== '0px' && col[3].borderTopWidth === '0px', 'los tres colores no se distinguen');
    M.setEstado('r5', 'aprobado'); await M.flush(); await M.personal.render(); igual([ptN('prog'), im1Dias().split('|')[3]], ['6', 'Vno'], 'cuando el cliente lo aprueba, falta programarla');
  }));

  prueba('JT49', 'Pulsar «Esperando al cliente» deja en Avisos justo lo que cuenta, también lo de hoy y lo de mañana, y pulsarla otra vez lo quita; con Avisos plegado lo abre; un dato que llega no quita el filtro, y cada fila sigue abriendo su publicación; «Falta programar» ya no filtra (D-909, D-916)', IM1_CON(async () => {
    await im1Sale(); await porAprobar(['r2', 'r3', 'r7'], 'jt49'); await im1Abre(); const clic = async () => { ptT('esp').click(); await espera(60); await M.personal.render(); }, cats = () => qa('.pp-grupo').map(g => g.dataset.cat);
    ok(cats().length > 1, 'sin filtro, Avisos con sus grupos: ' + json(cats())); await clic(); igual([cats(), ppLineas('espera'), im1SinNb(ppGrupo('espera').querySelector('.pp-gt'))], [['espera'], ['r2', 'r3', 'r5', 'r7'], 'Esperando al cliente 4'], 'lo que se ve');
    igual([ptT('esp').classList.contains('on'), ptT('esp').querySelector('.pt-abre').getAttribute('aria-pressed')], [true, 'true'], 'no se ve pulsada'); const fecha = [...ppGrupo('espera').querySelectorAll('.pp-av')].map(a => im1SinNb(a.querySelector('.pp-cu'))); ok(/hoy|10 nov|18:00/i.test(fecha[0]) && fecha.every(Boolean), 'una fila sin su día: ' + json(fecha));
    M.setEstado('r3', 'cancelado'); await M.flush(); await M.personal.render(); igual([cats(), ppLineas('espera').length, ptN('esp'), M.personal.estado().filtro], [['espera'], 3, '3', 'esp'], 'al cambiar un dato'); await clic(); ok(cats().length > 1 && !ptT('esp').classList.contains('on'), 'otra vez no lo quita');
    await M.personal.set({ plg: { tareas: true, clientes: false, avisos: true } }); await M.personal.render(); ok(!q('.pp-rail .pp-avisos'), 'Avisos no está plegado'); await clic(); igual([!!q('.pp-rail .pp-avisos'), cats()], [true, ['espera']], 'con Avisos plegado');
    ptT('prog').click(); await hasta(() => im3V(), 2000, 'su ventana'); igual([cats(), M.personal.estado().filtro], [['espera'], 'esp'], '«Falta programar» toca el filtro'); im3Tecla('Escape'); await espera(750); q('.pp-av[data-slot="r7"]').click(); await hasta(() => !M.personal.abierta() && dialogo() && dialogo().dataset.slot === 'r7', 4000, 'su publicación'); M._in.closeDetail(); await im1Abre(); igual(M.personal.estado().filtro, null, 'al volver a abrir, el filtro sigue');
  }));

  prueba('JT50', '«Esperando al cliente» cuenta todo lo «En revisión» que no ha pasado, salga cuando salga, y los entregables por aprobar; no lo que el cliente ya contestó en su web; cada cliente una vez, con los días de lo que más lleva esperando; y al pulsarla, Avisos enseña eso mismo (D-910)', IM1_CON(async () => {
    relojEn('2026-11-01T10:00:00+01:00'); await hfCli2(); await tablero([pub(1)]); await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(5, 'Foto', 14)], past: [], force: true }); await porAprobar(['r5'], 'jt50b'); M._test.setSlot('r5', { esperaCliente: { v: 'aprobar', desde: '2026-11-09T09:00:00.000Z' } }); await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1, 'Foto', 12), pub(2, 'Foto', 30), pub(3, 'Foto', 13), pub(4, 'Foto', 5), pub(6, 'Foto', 10)], past: [], force: true }); await porAprobar(['r1', 'r2', 'r3', 'r4', 'r6'], 'jt50'); const d = { r1: '07', r2: '02', r3: '03', r4: '02', r6: '10' };
    for (const [id, n] of Object.entries(d)) M._test.setSlot(id, { esperaCliente: { v: 'aprobar', desde: `2026-11-${n}T09:00:00.000Z` } }); await M.flush(); relojEn(IM1_HOY);
    await M.campanas.cargar([{ id: 'ca-jt50', cliente: CLIENTE2, nombre: 'Campaña JT50', ancla: { fecha: '2026-12-10' }, entregables: [{ nombre: 'Cartel', d: 0, estado: 'aprobar' }, { nombre: 'Vídeo', d: 0, estado: 'pendiente' }] }]);
    const c0 = M.web.contestado; try {
      M.web.contestado = (c, id) => (c === CLIENTE && id === 'r3' ? 'aprobó' : ''); await im1Abre();
      igual([ptN('esp'), im1Esp()], ['5', [[CLIENTE, `${NOMBRE}, 8 días`], [CLIENTE2, `${NOMBRE2}, 1 día`]]], 'r1, r2, r6, r5 y el cartel');
      ptT('esp').click(); await espera(60); await M.personal.render(); igual([qa('.pp-grupo').map(g => g.dataset.cat), ppLineas('espera').filter(x => /^r\d$/.test(x)), ppLineas('espera').length], [['espera'], ['r6', 'r1', 'r5', 'r2'], 5], 'lo que se ve'); const est = id => im1SinNb(q(`.pp-av[data-slot="${id}"] .pp-est`));
      ok(/sale hoy/.test(est('r6')) && /lleva 1 día$/.test(est('r5')) && /sale en 20 días/.test(est('r2')) && /lleva 8 días/.test(est('r2')), 'lo que dice cada una: ' + json(['r6', 'r5', 'r2'].map(est)));
      M.web.contestado = c0; await M.personal.render(); igual(ptN('esp'), '6', 'sin contestar, cuenta'); M.setEstado(['r1', 'r2', 'r3', 'r6'], 'aprobado'); await M.flush(); await M.personal.render(); igual([ptN('esp'), im1Esp().map(x => x[0])], ['2', [CLIENTE2]], 'al aprobarlas');
    } finally { M.web.contestado = c0; }
  }));

  prueba('JT51', '«Por cobrar»: lo que te deben, de cualquier mes y de todos los clientes, también en pausa y sin lo que no se ha emitido; lo cobrado este mes; lo retrasado, en su pastilla; una barra con las tres partes; y la factura más urgente (D-911)', IM1_CON(async () => {
    await hfCli2(); await tablero([pub(1)]); await im1Cobros(); await M.estadoCliente(CLIENTE2, 'pausa'); await im1Abre();
    igual(im1Cob(), { n: '12.830 €', que: '3 facturas', cobrado: 'Cobrado 600 €', pil: '380 € retrasado', fila: `${NOMBRE}venció el 5 nov380 €`, pie: null, barra: [['ok', 600], ['re', 380], ['', 12450]] }, 'sus números');
    await M.cobros.cargar([{ id: 'jt-g', cliente: CLIENTE2, periodo: '2026-07', importe: 4120.5, factura: 'G', emitida: '2026-10-01', vence: '2026-10-15' }]); await hasta(() => im1Cob().n === '16.950,50 €', 3000, 'una más: ' + im1Cob().n); igual([im1Cob().que, im1Cob().pil, im1Cob().fila], ['4 facturas', '4.500,50 € retrasados', `${NOMBRE2}venció el 15 oct4.120,50 €`], 'dos retrasadas, la más antigua primero');
    relojEn('2026-12-02T10:00:00+01:00'); await M.personal.render(); igual(im1Cob().cobrado, 'Cobrado 0 €', 'el mes siguiente');
    await M._in.idbPut('cobros', 'jt-huerfano', { id: 'jt-huerfano', cliente: 'nadie-jt', periodo: '2026-10', importe: 7777, factura: '', emitida: '2026-10-01', vence: '2026-10-05', cobrada: '', pdf: '', at: new Date().toISOString() }); const n = im1Cob().n; await CB().leer(true); await M.personal.render(); igual(im1Cob().n, n, 'la de un cliente que ya no existe');
  }));

  prueba('JT52', 'El círculo de «Por cobrar» marca cobrada solo esa factura, hoy, y «Deshacer» la devuelve; un doble clic no cobra la siguiente; cobrada desde otra pestaña, se entera, y un «Deshacer» viejo no pisa lo que cambió después; la línea de un esporádico usa la misma función (D-911)', IM1_CON(async () => {
    await hfCli2(); await tablero([pub(1)]); await im1Cobros(); await im1Abre(); const o = () => q('.pt-o'), est = () => ['jt-c', 'jt-d', 'jt-f'].map(id => CB().get(id).cobrada).join('|'), aviso = () => qa('.toast.on, .toast').filter(t => /cobrada/.test(t.textContent)), des = () => { const t = aviso().pop(); return [...t.querySelectorAll('button')].find(b => /Deshacer/.test(b.textContent)); };
    const clic = detail => { const b = o(), r = b.getBoundingClientRect(); (D.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) || b).dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, view: W, detail, clientX: r.left + 9, clientY: r.top + 9 })); };
    igual([o().dataset.id, o().getAttribute('aria-label')], ['jt-d', `Marcar cobrada la de ${NOMBRE}, 380 €`], 'el círculo'); clic(1); await hasta(() => o().dataset.id === 'jt-f', 3000, 'al cobrarla'); clic(2); clic(0); await espera(200); igual(im1Cob().n, '12.450 €', 'el segundo clic cae en la siguiente y la cobra');
    igual([est(), !!CB().get('jt-d').efectivo, im1Cob().cobrado, im1Cob().pil, o().dataset.id], ['|2026-11-10|', false, 'Cobrado 980 €', null, 'jt-f'], 'el doble clic'); igual([aviso().length, /Factura de .+ cobrada\./.test(aviso()[0].textContent)], [1, true], 'su aviso');
    des().click(); await hasta(() => im1Cob().n === '12.830 €', 3000, 'Deshacer'); igual([est(), o().dataset.id], ['||', 'jt-d'], 'deshecho'); await espera(520); o().click(); await hasta(() => est() === '|2026-11-10|', 3000, 'otra vez'); const viejo = des(); await CB().parche('jt-d', { cobrada: '2026-11-08' }); viejo.click(); await espera(150); igual(CB().get('jt-d').cobrada, '2026-11-08', 'un «Deshacer» viejo pisa lo de después');
    const r = CB().get('jt-f'); await M._in.idbPut('cobros', 'jt-f', { ...r, cobrada: '2026-11-10', at: new Date(Date.now() + 5000).toISOString() }); await CB().leer(true); D.dispatchEvent(new W.CustomEvent('mesa-cobros')); await hasta(() => im1Cob().n === '450 €', 3000, 'desde otra pestaña'); igual([o().dataset.id, im1Cob().fila], ['jt-c', `${NOMBRE}vence el 25 nov450 €`], 'queda la otra');
    await espera(520); const p0 = CB().parche; M._in.cob.parche = async () => null; try { o().click(); await hasta(() => qa('.toast').some(t => /No se pudo guardar el cobro/.test(t.textContent)), 3000, 'el aviso de que no se guardó'); igual([im1Cob().n, est().split('|')[0]], ['450 €', ''], 'sin guardarse, parece cobrada'); } finally { M._in.cob.parche = p0; }
    await epListo(); await epCliente('jtesp', 'Esporádico JT52'); const s = await M.sesiones._test.crear({ txt: 'Sesión JT52', clase: 'foto', fecha: '2026-11-02', cliente: 'jtesp' }), ca = await M.cobros.cargar([{ id: 'jt-h', cliente: 'jtesp', periodo: s.id, importe: 90, factura: 'H', emitida: '2026-11-01', vence: '2026-11-02' }]); ok(ca && ca.ok, 'el cobro del esporádico: ' + json(ca)); await M.personal.render(); igual([o().dataset.id, im1Cob().fila], ['jt-h', 'Esporádico JT52venció el 2 nov90 €'], 'la de un esporádico'); await espera(520); o().click(); await hasta(() => CB().get('jt-h').cobrada === '2026-11-10', 3000, 'cobrar la de un esporádico');
  }));

  prueba('JT53', '«Por cobrar» abre Ingresos en Finanzas con un solo mensaje, sin un dato, y solo si Finanzas ha dicho que sabe y su barra está puesta: callada, tarde, sin barra, con otra lista o quitada, ni se abre ni lleva recuadro; el círculo funciona siempre (D-912)', FN_CON(async () => {
    await im1Mod(); relojEn(IM1_HOY); try {
      await hfCli2(); await tablero([pub(1)]); await im1Cobros(); await im1Abre(); const abre = () => [ptT('cob').classList.contains('abre'), !!ptT('cob').querySelector('button.pt-abre'), M._in.finanzas.sabe('ingresos')], SI = [true, true, true], NO = [false, false, false], dice = async m => { await fnDi(m); await espera(40); return abre(); };
      igual([abre(), fnFalsa().sabe], [NO, [{ mesa: 1, que: 'sabe', cosas: [] }]], 'sin decir nada'); fnFalsa().oido.length = 0; ptT('cob').click(); await espera(30); igual([fnFalsa().oido, M._in.finanzas.ir('ingresos')], [[], false], 'sin saber, pide algo');
      igual(await dice({ que: 'sabe', cosas: ['ingresos', 'nuevo'] }), SI, 'cuando lo dice'); ptT('cob').click(); await espera(40); igual(fnFalsa().oido, [{ mesa: 1, que: 'ir', parte: 'ingresos' }], 'lo que pide'); fnFalsa().oido.length = 0; ptT('cob').querySelector('.pt-abre').click(); await espera(40); igual(fnFalsa().oido.length, 1, 'desde su título, pide dos veces o ninguna');
      fnFalsa().oido.length = 0; im1Circ().click(); await hasta(() => CB().get('jt-d').cobrada, 3000, 'el círculo'); igual(fnFalsa().oido, [], 'el círculo abre Ingresos');
      igual(await dice({ que: 'lista', ancho: MD_B }), NO, 'otra «lista» y no se olvida'); igual(fnFalsa().sabe.length, 2, 'no le contesta a la segunda'); for (const c of [['nuevo'], ['otra', 5, null], 'ingresos', undefined]) igual(await dice({ que: 'sabe', cosas: c }), NO, 'con ' + json(c)); await dice({ que: 'sabe', cosas: ['ingresos'] });
      await mdMarco(700); igual(await dice({ que: 'ancho', ancho: 0 }), NO, 'sin barra'); await mdMarco(1280); igual(await dice({ que: 'ancho', ancho: 64 }), SI, 'con la barra otra vez'); await espera(520); M._test.finanzas.quitar(); await espera(40); igual(abre(), NO, 'sin Finanzas'); im1Circ().click(); await hasta(() => CB().get('jt-f').cobrada, 3000, 'el círculo sin Finanzas');
    } finally { await im1Limpio(); }
  }));
  const im1Circ = () => q('.pt-o');

  prueba('JT54', 'Mientras portada.js no ha llegado, el hueco de las cuatro tarjetas ya está y nada se mueve al llegar; si no carga, lo dice arriba y el resto de la página sale igual (D-906)', IM1_CON(async () => {
    await tablero([pub(1, 'Foto', 11)]); await im1Abre(); const T = M.personal._p, de = T.EXT.portada, C = W.MESA_CARGA, c0 = C.portada, sitio = () => ['.pp-dia', '.pp-clientes', '.pp-rail'].map(s => Math.round(q(s).getBoundingClientRect().top)), f = $('mesa'), w0 = f.style.width;
    try {
      igual(c0, 'ok', 'portada.js no dice que ha cargado'); for (const w of [1500, 1240, 900]) { await mdMarco(w); T.EXT.portada = de; C.portada = 'ok'; T.pintar(); const con = sitio(); T.EXT.portada = null; T.pintar(); igual([qa('.pp-top .pt-t').length, q('.pt-fila').getAttribute('aria-hidden'), q('.pt-fila').textContent, sitio()], [4, 'true', '', con], `el hueco a ${w} px`); }
      for (const x of ['fallo', undefined]) { C.portada = x; T.pintar(); igual([!!q('.pt-fila'), im1SinNb(q('.pt-mal')), q('.pp-dia').textContent, !!q('.pp-clientes .tj'), !!q('.pp-avisos')], [false, 'No se han cargado las tarjetas de arriba. Recarga la Mesa.', 'Martes 10, de Noviembre', true, true], 'si no carga: ' + x); }
      const v = await (await W.fetch('vigia.js?jt=' + Date.now())).text(); ok(v.split('|portada|').length === 3, 'vigia.js no la vigila');
    } finally { T.EXT.portada = de; C.portada = c0; f.style.width = w0; T.pintar(); }
  }));

  prueba('JT55', 'Al vaciarse, cada tarjeta lo dice con sus palabras: «Hecho, todo lo de hoy», «Nada, para hoy», «Nada, por programar», «Nada, por aprobar» y «Nada, por cobrar»; vacías no se pulsan; y si los cobros no se pueden leer, lo dice y no «Nada» (D-906)', IM1_CON(async () => {
    await tablero([pub(1, 'Foto', 25)]); await im1Abre(); const dos = t => [ptN(t), im1SinNb(ptT(t).querySelector('.pt-c > span'))];
    igual(['hoy', 'prog', 'esp', 'cob'].map(dos), [['Nada', 'para hoy'], ['Nada', 'por programar'], ['Nada', 'por aprobar'], ['Nada', 'por cobrar']], 'sin nada'); igual([im1Hoy().hechas, im1Hoy().man, im1Cob().cobrado, im1Cob().pie, qa('.pt-t.abre').length, qa('.pp-top button:not(.pt-sel)').length], ['0 hechas de 0', 'Mañana, 0 cosas', 'Cobrado 0 €', 'Ninguna factura pendiente', 0, 0], 'lo de alrededor');
    await im1Pon([{ id: 'tkjt55aaaaaa', txt: 'La única', fecha: '2026-11-10' }]); igual(dos('hoy'), ['1', 'por hacer'], 'una'); await M.personal.hecha('tkjt55aaaaaa'); await M.personal.render(); igual([dos('hoy'), im1Hoy().hechas, im1Hoy().barra], [['Hecho', 'todo lo de hoy'], '1 hecha de 1', '1'], 'hecha');
    await M.cobros.cargar([{ id: 'jt-z', cliente: CLIENTE, periodo: '2026-10', importe: 60, factura: 'Z', emitida: '2026-10-20', vence: '2026-10-30', cobrada: '2026-11-06' }]); await hasta(() => im1Cob().pie === 'Todo cobrado este mes', 3000, 'todo cobrado: ' + im1Cob().pie);
    const m0 = CB().mal; try { M._in.cob.mal = () => true; M.personal._p.pintar(); igual([ptT('cob').querySelector('.pt-n'), im1SinNb(ptT('cob').querySelector('[role="status"]'))], [null, 'No se pudieron leer los cobros. Recarga la Mesa.'], 'sin poder leer los cobros'); } finally { M._in.cob.mal = m0; }
  }));

  prueba('JT56', 'A cada ancho, con la barra abierta y plegada: cuatro columnas, dos o una; nada se corta, se sale ni se monta, con nombres largos, cifras grandes y muchos clientes esperando; el número grande y la fecha de la factura, siempre enteros (D-906)', IM1_CON(async () => {
    const f = $('mesa'), w0 = f.style.width, LARGO = 'Restaurante y Hotel de Prueba con un Nombre Larguísimo Q', n0 = (await M.clients()).map(c => c.id), nuevos = ['jt-x1', 'jt-x2', 'jt-x3', 'jt-x4']; await im1Dia();
    try {
      for (const [i, id] of nuevos.entries()) { await M.addClient({ id, name: i ? 'Cliente JT ' + i : LARGO }); await M.init({ client: id, clientName: i ? 'Cliente JT ' + i : LARGO, month: MES, slots: [{ ...pub(1, 'Foto', 12 + i), id: 'x' + i }], past: [], force: true }); await porAprobar(['x' + i], 'jt56' + i); await M.flush(); }
      await im1Cobros(); await M.cobros.cargar([{ id: 'jt-l', cliente: 'jt-x1', periodo: '2026-07', importe: 14160, factura: 'L', emitida: '2026-10-01', vence: '2026-10-28' }]); await im1Abre();
      for (const [w, b, col] of [[1728, 236, 4], [1728, 64, 4], [1440, 236, 4], [1440, 64, 4], [1280, 236, 2], [1280, 64, 4], [900, 0, 2], [721, 0, 2], [700, 0, 1], [560, 0, 1]]) {
        await mdMarco(w); M._test.barra(b); await espera(60); await M.personal.render(); const que = `a ${w} px con la barra a ${b}: `, ts = qa('.pp-top .pt-t'); igual(new Set(ts.map(t => Math.round(t.getBoundingClientRect().left))).size, col, que + 'columnas');
        for (const t of ts) {
          const r = t.getBoundingClientRect(), k = t.dataset.t, l = [...t.querySelectorAll('.pt-h h2, .pt-pil, .pt-sel, .pt-r:not(:has(*)), .pt-n, .pt-c > span, .pt-b, .pt-w, .pt-d > *, .pt-q > span, .pt-o, .pt-fn, .pt-f > b')].filter(e => e.getBoundingClientRect().width > 1 && e.textContent + e.className).map(e => [e, e.getBoundingClientRect()]);
          for (const [e, x] of l) ok(x.left >= r.left + 11 && x.right <= r.right - 11 && x.top >= r.top + 5 && x.bottom <= r.bottom - 4, `${que}${k}: se sale «${im1SinNb(e)}» ${json([x.left - r.left, r.right - x.right, x.top - r.top, r.bottom - x.bottom])}`);
          l.forEach(([a, x], i) => l.slice(i + 1).forEach(([e, y]) => ok(x.right <= y.left + .6 || y.right <= x.left + .6 || x.bottom <= y.top + 1.5 || y.bottom <= x.top + 1.5, `${que}${k}: se montan «${im1SinNb(a)}» y «${im1SinNb(e)}»`)));
          for (const s of ['.pt-n', 'h2', '.pt-pil', '.pt-z', '.pt-fn small', '.pt-f > b']) for (const e of t.querySelectorAll(s)) ok(e.scrollWidth <= e.clientWidth + 1 || W.getComputedStyle(e).display === 'inline', `${que}${k}: se corta «${im1SinNb(e)}»`);
        }
        const alto = ts.map(t => Math.round(t.getBoundingClientRect().height)); ok(alto.every(h => h >= 150 && h <= 190), que + 'altos: ' + json(alto)); ok(q('.pp').scrollWidth <= q('.pp').clientWidth + 1, que + 'la página se desplaza de lado'); igual(im1Esp().length, 5, que + 'los clientes que esperan');
      }
    } finally { f.style.width = w0; M._test.barra(0); paginaCerrada(); for (const id of nuevos) if (!n0.includes(id)) { await M.purge(`${id}-${MES}`); await M._test.borrarBandeja(id); await M._in.idbDel('clients', id).catch(() => {}); } await M.open(`${CLIENTE}-${MES}`); }
  }));

  prueba('JT57', 'En una ventana que solo mira, las tarjetas se abren y filtran, la rueda también, y el círculo no cobra: sale el aviso (D-906, D-542)', IM1_CON(async () => {
    await hfCli2(); await tablero([pub(1, 'Foto', 11)]); await porAprobar(['r1'], 'jt57'); await im1Cobros(); await im1Abre();
    try {
      vaOn(); await espera(60); const n = await djN(); ptT('esp').click(); await espera(60); igual(M.personal.estado().filtro, 'esp', 'mirando no filtra'); q('[data-pp="pt-hoy"]').click(); await hasta(() => q('.pt-glo'), 2000, 'la rueda, mirando'); igual(vaControles(q('.pp-top')).concat(vaControles(q('.pt-glo'))).filter(x => x.c === '?' || x.d === '?' || x.i === '?').map(x => x.f), [], 'la guarda no sabe qué es'); vaClic(q('.pt-glo').querySelectorAll('[data-i]')[2]); await espera(60); igual([M.personal._p.st.hq, !!q('.pt-glo')], ['pers', false], 'la rueda no elige');
      M._in.clearToasts(); q('.pt-o').click(); await espera(150); igual([CB().get('jt-d').cobrada, await djN(), im1Cob().n], ['', n, '12.830 €'], 'mirando se cobra'); ok(qa('.toast').some(t => /solo mira/.test(t.textContent)), 'no sale el aviso de que solo mira');
    } finally { vaOff(); }
  }));

  prueba('JT58', 'Las tarjetas con el teclado y a la vista: el título de cada una que se abre es un botón, Intro la pulsa y el foco sigue en él al volver a dibujarse; el de la rueda y el círculo tienen su nombre; y cada texto se lee en claro y en oscuro (D-906)', IM1_CON(async () => {
    await im1Dia(); await porAprobar(['r1'], 'jt58'); await im1Cobros(); await im1Abre(); const b = () => ptT('esp').querySelector('.pt-abre'); igual([b().tagName, b().type, b().textContent, b().getAttribute('aria-pressed')], ['BUTTON', 'button', 'Esperando al cliente', 'false'], 'su botón'); b().focus(); b().click(); await espera(60); await M.personal.render();
    igual([D.activeElement === b(), b().getAttribute('aria-pressed'), ppGrupo('espera') !== null], [true, 'true', true], 'el foco al pulsarla'); ok(!qa('.pp-top button button, .pp-top [data-pp] button:not([data-pp])').length, 'un botón dentro de otro, o uno que no hace nada'); igual(qa('.pp-top button').filter(x => !(x.textContent.trim() || x.getAttribute('aria-label'))).length, 0, 'un botón sin nombre');
    const fondo = e => { for (let x = e; x; x = x.parentElement) { const c = W.getComputedStyle(x).backgroundColor; if (rgbDe(c).length && !/, 0\)|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
    for (const t of ['light', 'dark']) await jrTema(t, () => { for (const a of D.getAnimations()) if (a.transitionProperty) a.finish();   // el color de verdad, no el del cambio de tema a medias
      for (const e of qa('.pp-dia, .pp-top :is(h2,.pt-n,.pt-c > span,.pt-z,.pt-pil,.pt-sel,.pt-r:not(:has(*)),.pt-d > *,.pt-q > span > span,.pt-fn > span,.pt-fn small,.pt-f > b,small)')) { if (e.getBoundingClientRect().width < 2) continue; const c = contraste(W.getComputedStyle(e).color, fondo(e)); ok(c >= 4.5, `${t}: «${im1SinNb(e)}» ${c.toFixed(2)}`); } });
  }));

  prueba('JT59', 'Las cuentas de las tarjetas, solas, con datos dados: qué falta de aquí a N días, qué falta por hacer, qué espera, qué va tarde y qué se debe, sin tocar la página ni guardar nada; y el iPhone no carga portada.js (D-908)', IM1_CON(async () => {
    const R = M.portada._r, dia = n => new Date(Date.UTC(2026, 10, 10 + n)).toISOString().slice(0, 10), p = (id, n, e, cat, o = {}) => ({ tipo: 'post', id, dia: dia(n), e, cat, clientes: ['a'], ...o }), d = { hoy: dia(0), man: dia(1), hechas: [], hs: [], mas: (h, n) => new Date(Date.parse(h + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), ve: () => true, contestado: x => x.id === 'k', espera: x => x.n ?? null,
      items: [p('v', -2, 'empezar', 'pasado'), p('h', 0, 'captions', 'hoy'), p('q', 1, 'noaprobado', 'man'), p('w', 6, 'aprobado', 'falta'), p('z', 7, 'aprobado', 'falta'), p('k', 3, 'aprobar', 'espera', { n: 9 }), p('l', 30, 'aprobar', 'espera', { n: 2 }), p('m', 2, 'programado', 'prox'), { tipo: 'historias', id: 's', dia: dia(2), cat: 'falta', clientes: ['b'], n: 2, sin: 1 }, { tipo: 'cobro', id: 'c', dia: dia(0), cat: 'pasado', clientes: ['a'] },
        { tipo: 'tarea', id: 't', dia: dia(-3), ult: dia(-1), cat: 'pasado' }, { tipo: 'sesion', id: 'u', dia: dia(0), ult: dia(1), cat: 'hoy' }, { tipo: 'centrega', id: 'e', dia: dia(1), ult: dia(1), cat: 'espera', clientes: ['a'], n: 4 }] }, ids = l => l.map(x => x.id).join('');
    const antes = json(d.items); igual([ids(R.faltan(d)), ids(R.faltan(d, 2)), ids(R.faltan(d, 8)), ids(R.porHacer(d, 2)), ids(R.esperan(d)), ids(R.retrasadas(d)), ids(R.deHoy(d)), ids(R.deManana(d))], ['hqws', 'hq', 'hqwzs', 'vhq', 'le', 't', 'u', 'u'], 'las cuentas'); igual(R.salen(d).map(x => x.x.id + x.k).join(' '), 'hno qno wno kes mok sno', 'lo que sale');
    igual(R.porCliente(d, [{ clientes: ['a', 'b'], n: 2 }, { clientes: ['a'], n: 9 }, { clientes: ['c'] }]), [{ id: 'a', dias: 9 }, { id: 'b', dias: 2 }, { id: 'c', dias: null }], 'por cliente'); igual(json(d.items), antes, 'una cuenta cambió los datos');
    const k = R.cobros([{ r: { id: '1', importe: 10.1, vence: '2026-11-20' }, e: { k: 'pendiente' } }, { r: { id: '2', importe: 20.2, vence: '2026-11-09' }, e: { k: 'retrasada' } }, { r: { id: '3', importe: 5, cobrada: '2026-11-02' }, e: { k: 'cobrada' } }, { r: { id: '4', importe: 5, cobrada: '2026-10-31' }, e: { k: 'cobrada' } }, { r: { id: '5', importe: 5 }, e: { k: 'sinemitir' } }, { r: { id: '6', importe: .1, vence: '2026-11-01' }, e: { k: 'retrasada' } }], dia(0)); igual([k.debe.map(x => x.r.id).join(''), k.tarde, k.nTarde, k.mes.map(x => x.r.id).join('')], ['621', 20.3, 2, '3'], 'los cobros');
    const mov = await (await W.fetch('movil.html')).text(), mac = await (await W.fetch('index.html')).text(), v = t => (/rueda\.js\?v=([\d.]+)/.exec(t) || [])[1]; igual([/portada\.js/.test(mov), v(mov) === v(mac), !!v(mac), /async src="portada\.js\?v=/.test(mac)], [false, true, true, true], 'qué página carga qué');
  }));

  prueba('JT60', '«N retrasadas» lleva a lo que se ha pasado: abre Tareas en la Lista, en «Se ha pasado», y solo lo personal si se mira «Personal»; si solo son entregables de una campaña, a los de Avisos (D-908)', IM1_CON(async () => {
    await im1Dia(); await im1Abre({ vista: 'semana' }); const pil = () => ptT('hoy').querySelector('[data-pp="pt-retr"]'), ids = () => qa('.pp-tareas [data-tg="pasado"] [data-tid]').map(x => x.dataset.tid).sort();
    pil().click(); await espera(80); await M.personal.render(); igual([M.personal.estado().vista, ids().includes('tkjt46tar001')], ['lista', true], 'la Lista en lo que se ha pasado'); const g = q('.pp-tareas [data-tg="pasado"]').getBoundingClientRect(); ok(g.top >= 0 && g.top < W.innerHeight - 60, 'queda fuera de la vista: ' + g.top); ok(M.personal.estado().plg.tareas === false, 'Tareas sigue plegada');
    M.personal._p.st.hq = 'pers'; M.personal._p.pintar(); pil().click(); await espera(80); await M.personal.render(); igual(ids(), ['tkjt46tar001'], 'solo lo personal'); await sinTareas(); await im1Abre(); igual(im1Hoy().pil, '1 retrasada', 'queda el entregable'); pil().click(); await espera(80); ok(ppGrupo('pasado') && /De ayer/.test(ppGrupo('pasado').textContent) && !q('.pp-tareas'), 'el entregable, en Avisos');
  }));

  // ---- lo que encontró la revisión en frío ----
  const im1Aviso = () => qa('.toast').filter(t => /cobrada/.test(t.textContent));
  prueba('JT61', 'Cobrar dos facturas seguidas deja los dos «Deshacer», y cada uno devuelve la suya; ninguno se queda a la vista en la «Vista cliente», que dice el nombre de otro (D-911)', IM1_CON(async () => {
    await hfCli2(); await tablero([pub(1)]); await im1Cobros(); await im1Abre(); im1Circ().click(); await hasta(() => im1Circ().dataset.id === 'jt-f', 3000, 'la primera'); await espera(520); im1Circ().click(); await hasta(() => im1Circ().dataset.id === 'jt-c' && im1Aviso().length === 2, 3000, 'la segunda, con los dos avisos');
    const de = nombre => [...im1Aviso().find(t => t.textContent.includes(`Factura de ${nombre} `)).querySelectorAll('button')].find(b => /Deshacer/.test(b.textContent)); de(NOMBRE).click(); await hasta(() => !CB().get('jt-d').cobrada, 3000, 'deshacer la primera'); igual([CB().get('jt-f').cobrada, im1Circ().dataset.id, im1Aviso().length], ['2026-11-10', 'jt-d', 1], 'la otra sigue cobrada');
    paginaCerrada(); await hasta(() => q('.clientToggle'), 4000, 'el tablero'); igual(im1Aviso().length, 1, 'al salir del inicio, aún se puede deshacer'); q('.clientToggle').click(); try { await espera(40); igual([q('#mesa').classList.contains('client'), im1Aviso().length], [true, 0], 'en la «Vista cliente»'); } finally { q('.clientToggle').click(); }
  }));

  prueba('JT62', 'Con «Esperando al cliente» pulsada, lo de hoy y lo de mañana sin programar sigue marcado como en sus grupos, y dice su hora; lo de más tarde, sin marca (D-909, D-190, D-222, D-300)', IM1_CON(async () => {
    await im1Sale(); await porAprobar(['r2', 'r3', 'r7'], 'jt62'); await im1Abre(); const fila = id => q(`.pp-av[data-slot="${id}"]`), mira = id => { const a = fila(id), c = W.getComputedStyle(a), cu = W.getComputedStyle(a.querySelector('.pp-cu')); return [c.backgroundColor, c.boxShadow, cu.color, W.getComputedStyle(a.querySelector('.pp-est')).color, a.classList.contains('sinprog'), a.classList.contains('pp-avhoy')]; };
    ok(fila('r2') && fila('r3'), 'sin filtro no salen'); const antes = [mira('r2'), mira('r3')]; igual(antes.map(x => x.slice(4)), [[true, true], [true, false]], 'sus marcas de siempre'); ptT('esp').click(); await espera(260); igual([mira('r2'), mira('r3')], antes, 'con la tarjeta pulsada');
    igual([im1SinNb(fila('r2').querySelector('.pp-cu')), fila('r7').classList.contains('sinprog'), /\d:\d/.test(fila('r7').querySelector('.pp-cu').textContent)], ['10 nov18:00', false, false], 'su hora, y lo de más tarde'); const r7 = W.getComputedStyle(fila('r7')); ok(r7.boxShadow === 'none' && r7.backgroundColor !== antes[0][0], 'lo de más tarde, marcado');
  }));

  prueba('JT63', 'Un doble clic en el círculo de la última factura no abre Ingresos encima de su «Deshacer»; luego la tarjeta se abre como siempre (D-911, D-912)', FN_CON(async () => {
    await im1Mod(); relojEn(IM1_HOY); try {
      await hfCli2(); await tablero([pub(1)]); await M.cobros.cargar([{ id: 'jt-z', cliente: CLIENTE, periodo: '2026-10', importe: 380, factura: 'Z', emitida: '2026-10-26', vence: '2026-11-05' }]); await im1Abre(); await fnDi({ que: 'sabe', cosas: ['ingresos'] }); await espera(40); fnFalsa().oido.length = 0;
      const b = im1Circ(), r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, clic = detail => D.elementFromPoint(x, y).dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, view: W, detail, clientX: x, clientY: y }));
      clic(1); await hasta(() => !im1Circ(), 3000, 'cobrarla'); ok(D.elementFromPoint(x, y).closest('.pt-t.abre[data-t="cob"]'), 'el segundo clic no cae en la tarjeta'); clic(2); clic(0); await espera(60); igual([fnFalsa().oido, im1Aviso().length], [[], 1], 'el doble clic'); await espera(520); clic(2); await espera(30); igual(fnFalsa().oido, [], 'un doble clic lento'); clic(1); await espera(40); igual(fnFalsa().oido, [{ mesa: 1, que: 'ir', parte: 'ingresos' }], 'un clic después');
    } finally { await im1Limpio(); }
  }));

  prueba('JT64', 'Con el filtro puesto y Avisos plegado, pulsar la tarjeta lo abre sin quitar el filtro; lo que otra ventana guarda y solo se ve con el filtro trae su foto; y al cobrar con el teclado, el foco va al título, nunca al círculo de la siguiente (D-909, D-911)', IM1_CON(async () => {
    await im1Sale(); await im1Cobros(); await im1Abre(); ptT('esp').click(); await espera(40); await M.personal.set({ plg: { tareas: true, clientes: false, avisos: true } }); await M.personal.render(); igual([!!q('.pp-rail .pp-avisos'), ptT('esp').querySelector('.pt-abre').title], [false, 'Ver en Avisos lo que espera'], 'plegado');
    ptT('esp').click(); await espera(60); igual([!!q('.pp-rail .pp-avisos'), M.personal.estado().filtro, ptT('esp').querySelector('.pt-abre').title], [true, 'esp', 'Ver todos los avisos'], 'al pulsarla plegado'); ptT('esp').click(); await espera(40); igual(M.personal.estado().filtro, null, 'y otra vez, lo quita');
    const X = M._in, de = X.loadThumbs, pide = [], T = M.personal._p, da = T.EXT.portada.avisos; try { X.loadThumbs = async l => { pide.push(...l); }; ptT('esp').click(); await espera(40); pide.length = 0; T.EXT.portada.avisos = (f, R) => { const F = da(f, R); F.l = [...F.l, { ...F.l[0], tipo: 'post', s: { ...pub(9, 'Foto', 28), id: 'r9', photos: ['foto-jt64'] } }]; return F; }; T.piezasPintar(); await espera(40); ok(pide.includes('foto-jt64'), 'no pide la foto de lo que solo sale con el filtro: ' + json(pide)); } finally { X.loadThumbs = de; T.EXT.portada.avisos = da; }
    await M.personal.render(); const o = im1Circ(), id = o.dataset.id; o.focus(); o.click(); await hasta(() => im1Circ() && im1Circ().dataset.id !== id && D.activeElement !== D.body, 3000, 'cobrar con el teclado'); const a = D.activeElement; igual([a.tagName, !!a.closest('.pt-t[data-t="cob"]'), im1SinNb(a)], ['H2', true, 'Por cobrar'], 'el foco');
  }));
  // ---- /inicio-mesa · lote 1 ----

  // ---- inicio-mesa · lote 3 ---- la ventana «Falta programar» y la ventana encima (D-916 a D-919)
  const im3V = () => q('.pt-ven:not(.pt-sale)'), im3q = s => im3V().querySelector(s), im3a = s => [...im3V().querySelectorAll(s)];
  const im3Abre = async () => { if (!M.personal.abierta()) await im1Abre(); ptT('prog').click(); await hasta(() => im3V(), 2000, 'la ventana'); await espera(260); };
  const im3Tit = () => im1SinNb(im3q('.pt-vh h2')), im3Dias = () => im3a('.pt-vd').map(d => +d.dataset.f.slice(8) + ':' + [...d.querySelectorAll('.pt-p')].map(p => (p.dataset.slot || 'hs') + ' ' + p.classList[1]).join(',')).join('|');
  const im3N = () => [im1SinNb(im3q('.pt-vp span')), ...[CLIENTE, CLIENTE2].map(c => im3q(`.pt-vc[data-c="${c}"] em`)).filter(Boolean).map(im1SinNb)], im3Sig = () => { const b = im3q('.pt-vs'); return b ? im1SinNb(b) : null; };
  const im3Tecla = (key, o = {}) => { const e = new W.KeyboardEvent('keydown', { key, shiftKey: !!o.shift, bubbles: true, cancelable: true }); (D.activeElement || D.body).dispatchEvent(e); return e; };
  const im3Dos = el => el.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, view: W, detail: 2 }));
  const im3Ir = async (sel, n = 1) => { for (let i = 0; i < n; i++) im3q(sel).click(); await espera(30); };

  prueba('JT65', 'Pulsar «Falta programar» abre su ventana en la semana de hoy, de lunes a domingo, con todo lo que sale: lo publicado o pasado, lo que falta, lo que espera al cliente y lo programado; por hora y las historias al final, una collab una vez, lo cancelado no; y Avisos se queda como estaba (D-916, D-917)', IM1_CON(async () => {
    await im1Sale(); await im1Abre(); const cats = qa('.pp-grupo').map(g => g.dataset.cat); await im3Abre();
    igual([im3Tit(), im3Dias()], ['9 – 15 nov', '9:|10:r1 pa,r2 no|11:r3 no,hs no|12:r4 ok,hs ok|13:r5 es|14:|15:colabjt no'], 'la semana');
    igual([im3a('.pt-vd h3').map(im1SinNb).join('|'), im3a('.pt-vd.hoy').length, im3a('.pt-vd.ant').length], ['lun 9|mar 10 hoy|mié 11|jue 12|vie 13|sáb 14|dom 15', 1, 1], 'los días');
    igual([im3N(), im3Sig()], [['5', '5', '1'], 'La semana siguiente: 3 por hacer'], 'los números'); igual([M.personal.estado().filtro, qa('.pp-grupo').map(g => g.dataset.cat), ptN('prog')], [null, cats, '5'], 'Avisos o la tarjeta cambian');
    const t = id => im1SinNb(im3q(`.pt-p[data-slot="${id}"] .pt-po`)); igual([t('r1'), t('r2'), t('r5'), t('r4'), im1SinNb(im3q('.pt-vd[data-f="2026-11-11"] .pt-p[data-pp="hs"] .pt-po'))], ['Se pasó', 'Sin foto', 'Espera al cliente', null, '1 sin diseñar'], 'qué le falta');
    igual([im3a('.pt-p[data-slot="colabjt"] .pp-ava').length, im1SinNb(im3q('.pt-p[data-slot="r2"] b')), im1SinNb(im3q('.pt-p[data-slot="r2"] small'))], [2, '18:00', M._in.shortLabel(M._in.S.slots.find(s => s.id === 'r2').name, 'Foto')], 'una casilla');
  }));

  prueba('JT66', '‹ y › pasan de semana, «La semana siguiente» lleva a ella y un doble clic en las fechas vuelve a la de hoy; con cambio de mes y de año, en domingo y en un mes sin crear (D-916, D-917)', IM1_CON(async () => {
    await im1Sale(); await im3Abre(); await espera(750); await im3Ir('.pt-vs'); igual([im3Tit(), im3Dias(), im3Sig()], ['16 – 22 nov', '16:r7 no|17:r8 no,hs no|18:|19:|20:|21:|22:', null], 'la siguiente'); ok(im3V().contains(D.activeElement), 'el foco se pierde al irse el botón');
    im3q('.pt-vh h2').click(); await espera(30); igual(im3Tit(), '16 – 22 nov', 'un solo clic no hace nada'); im3Dos(im3q('.pt-vh h2')); await espera(30); igual([im3Tit(), im3a('.pt-vd.hoy').length], ['9 – 15 nov', 1], 'el doble clic');
    await im3Ir('.pt-vi[data-n="1"]', 7); igual([im3Tit(), im3a('.pt-vd').map(d => d.dataset.f).slice(3, 5), im1SinNb(im3q('.pt-vn'))], ['28 dic – 3 ene', ['2026-12-31', '2027-01-01'], 'Todavía no hay nada en esta semana.'], 'el cambio de año, sin crear'); await im3Ir('.pt-vi[data-n="-1"]', 9); igual(im3Tit(), '26 oct – 1 nov', 'hacia atrás');
    const u = M.portada._r.lunes; igual(['2026-11-15', '2026-11-16', '2026-12-31', '2027-01-01', '2027-01-03', '2027-01-04', '2028-02-29'].map(u), ['2026-11-09', '2026-11-16', '2026-12-28', '2026-12-28', '2026-12-28', '2027-01-04', '2028-02-28'], 'el lunes');
    M.personal._p.EXT.portada.cerrar(); relojEn('2026-11-15T10:00:00+01:00'); await M.personal.render(); await im3Abre(); igual([im3Tit(), im3a('.pt-vd.hoy').map(d => d.dataset.f), ptN('prog'), im3Sig()], ['9 – 15 nov', ['2026-11-15'], '4', 'La semana siguiente: 3 por hacer'], 'en domingo');
  }));

  prueba('JT67', '«Por hacer» deja lo que falta y lo que se pasó, y cada cliente lo suyo, varios a la vez; sus números son los mismos que cuenta la tarjeta, semana a semana, también con un cliente en pausa (D-917, D-908)', IM1_CON(async () => {
    await im1Sale(); await im3Abre(); const b = c => im3q(`.pt-vc[data-c="${c}"]`); await im3Ir('.pt-vp'); igual([im3Dias(), im3q('.pt-vp').getAttribute('aria-pressed'), im3N()[0]], ['9:|10:r1 pa,r2 no|11:r3 no,hs no|12:|13:|14:|15:colabjt no', 'true', '5'], 'por hacer');
    b(CLIENTE2).click(); await espera(30); igual([im3Dias(), im3N(), im3Sig()], ['9:|10:|11:|12:|13:|14:|15:colabjt no', ['1', '5', '1'], null], 'uno'); b(CLIENTE).click(); await espera(30); igual([im3N()[0], im3a('.pt-vc[aria-pressed="true"]').length, im3a('.pt-p').length], ['5', 2, 5], 'los dos: la collab, una vez');
    b(CLIENTE).click(); await im3Ir('.pt-vi[data-n="1"]'); igual([im1SinNb(im3q('.pt-vn')), b(CLIENTE2).getAttribute('aria-pressed')], ['Todavía no hay nada en esta semana.', 'true'], 'lo elegido sigue al cambiar de semana'); await im3Ir('.pt-vi[data-n="-1"]'); b(CLIENTE2).click(); await espera(30);
    const mide = () => { const r = M.portada._r, d = M.portada.datos(), id = x => (x.s ? x.s.id : 'hs' + x.dia), sem = ['2026-11-09', '2026-11-16'].flatMap(l => r.semana(d, l)).filter(r.toca).map(y => id(y.x)).sort(); return [sem, r.porHacer(d, 14).map(id).sort(), r.semana(d, '2026-11-09').concat(r.semana(d, '2026-11-16')).filter(y => y.k === 'no' && y.dia <= '2026-11-16').length, r.faltan(d).length]; };
    let m = mide(); igual(m[0], m[1], 'la ventana y `porHacer` no dicen lo mismo'); igual(m[2], m[3], 'la ventana y la tarjeta no cuentan lo mismo'); await M.estadoCliente(CLIENTE2, 'pausa'); await M.personal.render(); m = mide(); igual(m[0], m[1], 'con uno en pausa'); ok(!b(CLIENTE2) && im3q('.pt-p[data-slot="colabjt"]'), 'el que está en pausa, con botón, o la collab del otro no sale');
    M.setEstado('r1', 'cancelado'); M.setEstado('r2', 'cancelado'); M.setEstado('r3', 'cancelado'); M.setEstado('colabjt', 'cancelado'); M._in.S.historias.forEach(h => { h.cancelada = true; }); M._in.save(); await M.flush(); await M.personal.render(); igual([im1SinNb(im3q('.pt-vn')), im3N()[0]], ['Nada por hacer esta semana.', '0'], 'sin nada por hacer');
  }));

  prueba('JT68', 'La ventana se cierra con Esc, con su botón y con un clic fuera, y el foco entra y vuelve al título de su tarjeta; el tabulador no sale de ella; el segundo clic de un doble clic no abre ni cierra lo de debajo (D-916)', IM1_CON(async () => {
    await im1Sale(); await im3Abre(); const v = () => im3q('.pt-v'), tit = () => ptT('prog').querySelector('.pt-abre'); igual([v().getAttribute('role'), v().getAttribute('aria-modal'), v().getAttribute('aria-label'), D.activeElement === v(), tit().getAttribute('aria-haspopup')], ['dialog', 'true', 'Falta programar', true, 'dialog'], 'al abrirse');
    const l = im3a('button'); ok(!im3Tecla('Tab').defaultPrevented, 'desde la ventana, al primero, el del navegador'); ok(im3Tecla('Tab', { shift: true }).defaultPrevented && D.activeElement === l[l.length - 1], 'hacia atrás, al último'); ok(im3Tecla('Tab').defaultPrevented && D.activeElement === l[0], 'y del último al primero'); l[3].focus(); ok(!im3Tecla('Tab').defaultPrevented, 'por dentro, el del navegador');
    im3Tecla('Escape'); igual([!!im3V(), D.activeElement === tit(), M.personal.abierta()], [false, true, true], 'Esc');
    for (const s of ['.pt-vx', '.pt-fon']) { await im3Abre(); im3q(s).click(); await espera(20); igual([!!im3V(), D.activeElement === tit()], [false, true], s); }
    await im3Abre(); await espera(750); im3q('.pt-fon').click(); await espera(20); im3Dos(q('.pp-av[data-slot="r2"]')); await espera(40); ok(M.personal.abierta(), 'el segundo clic abre lo de debajo al cerrar'); await espera(750); ptT('prog').click(); await espera(20); im3Dos(im3q('.pt-p')); await espera(40); ok(M.personal.abierta() && im3V(), 'el segundo clic abre lo de debajo al abrir'); im3q('.pt-v7').click(); ok(im3V(), 'un clic en el hueco la cierra');
  }));

  prueba('JT69', 'Un cambio que llega con la ventana abierta la vuelve a dibujar en su sitio: no se cierra, no cambia de semana ni de filtro, no pierde dónde iba ni el foco, y un clic a medias llega (D-916)', IM1_CON(async () => {
    await im1Sale(); await tablero([...Array.from({ length: 14 }, (_, i) => ({ ...pub(1, 'Foto', 18), id: 'm' + i, name: 'Foto M' + i })), { ...pub(2, 'Foto', 19), id: 'otra' }, pub(3, 'Foto', 12)]); await im1Abre(); await im3Abre(); await espera(750); await im3Ir('.pt-vi[data-n="1"]'); await im3Ir('.pt-vp'); const nodo = im3V(), b = im3q('.pt-vb'), p = im3q('.pt-p[data-slot="m9"]'); p.focus(); b.scrollTop = 120; const y = b.scrollTop; ok(y > 60, 'no baja: ' + y);
    M.setEstado('otra', 'cancelado'); await M.flush(); await M.personal.render(); igual([im3V() === nodo, im3Tit(), im3q('.pt-vp').getAttribute('aria-pressed'), im3q('.pt-vb').scrollTop, D.activeElement === p, im3q('.pt-p[data-slot="m9"]') === p, !!im3q('.pt-p[data-slot="otra"]')], [true, '16 – 22 nov', 'true', y, true, true, false], 'al llegar un cambio');
    ptT('hoy').querySelector('.pt-sel'); await im3Ir('.pt-vi[data-n="1"]'); igual(im3q('.pt-vb').scrollTop, 0, 'otra semana, desde arriba');
  }));

  prueba('JT70', 'Una publicación de la ventana se abre como desde Avisos, y un día de historias, sus historias; al volver al inicio, la ventana está cerrada (D-917)', IM1_CON(async () => {
    await im1Sale(); await im3Abre(); await espera(750); im3q('.pt-p[data-slot="r4"]').click(); await hasta(() => !M.personal.abierta() && dialogo() && dialogo().dataset.slot === 'r4', 4000, 'su publicación'); M._in.closeDetail(); await im1Abre(); igual([!!q('.pt-ven'), im3Tecla('Tab').defaultPrevented], [false, false], 'al volver');
    await im3Abre(); await espera(750); im3q('.pt-vd[data-f="2026-11-12"] .pt-p[data-pp="hs"]').click(); await hasta(() => !M.personal.abierta() && M.hs.activo(), 4000, 'sus historias'); M.hs.ver(false);
  }));

  prueba('JT71', 'A cada ancho y a 700 de alto, con la barra abierta, plegada o sin ella: la ventana cabe entera, sin medir la barra dos veces; con cuarenta cosas en un día baja ella por dentro y se llega a la última; nada se corta ni se sale (D-916, D-810)', IM1_CON(async () => {
    const f = $('mesa'), w0 = f.style.width, h0 = f.style.height; await im1Sale(); await tablero([...Array.from({ length: 40 }, (_, i) => ({ ...pub(1, i % 3 ? 'Foto' : 'Carrusel', 11), id: 'm' + i, name: 'Carrusel con un nombre larguísimo ' + i })), pub(2, 'Reel', 13), pub(3, 'Foto', 14)]); M.hs.anadir('2026-11-13', { time: '11:00' }); await M.flush(); await im1Abre();
    try {
      f.style.height = '700px';
      for (const [w, b] of [[1728, 236], [1440, 236], [1440, 64], [1280, 236], [1280, 64], [1101, 0], [900, 0], [721, 0], [560, 0]]) {
        await mdMarco(w); M._test.barra(b); await espera(40); await M.personal.render(); if (!im3V()) { ptT('prog').click(); await espera(250); } const que = `a ${w} px con la barra a ${b}: `, v = im3q('.pt-v').getBoundingClientRect(), m = q('#mesa').getBoundingClientRect();
        ok(v.left >= m.left + 8 && v.right <= m.right - 8 && v.top >= 8 && v.bottom <= W.innerHeight - 8 && Math.abs(v.left - m.left - (m.right - v.right)) < 2 && v.height > 500, que + 'la ventana ' + json([v.left, v.right, v.top, v.bottom, m.left, m.right]));
        const c = im3q('.pt-vb'); igual([c.scrollWidth <= c.clientWidth, c.scrollHeight > c.clientHeight], [true, true], que + 'baja por dentro');
        for (const e of im3a('.pt-vh > *, .pt-vf > *, .pt-vl > *, .pt-vb, .pt-vd')) { const r = e.getBoundingClientRect(); ok(r.left >= v.left && r.right <= v.right + 1, que + 'se sale ' + e.className); }
        for (const e of im3a('.pt-px b, .pt-po, .pt-vh h2, .pt-vl span')) ok(e.scrollWidth <= e.clientWidth + 1 || W.getComputedStyle(e).display === 'inline-flex', `${que}se corta «${im1SinNb(e)}»`);
        const cj = n => { const r = D.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); };
        for (const e of [...im3a('.pt-p').slice(0, 2), ...im3a('.pt-p[data-pp="hs"]')]) { const y = e.querySelector('.pt-pa').getBoundingClientRect(), r = e.getBoundingClientRect(); for (const n of e.querySelectorAll('b, small')) { const x = cj(n); ok(x.right <= y.left + 1 || x.left >= y.right - 1 || x.bottom <= y.top + 1 || x.top >= y.bottom - 1, `${que}«${im1SinNb(n)}» y la foto del cliente se montan`); ok(x.right <= r.right && y.right <= r.right && y.left >= r.left, que + 'se sale de su casilla'); } }
        const u = im3a('.pt-p').pop(); u.focus(); u.scrollIntoView({ block: 'nearest' }); const r = u.getBoundingClientRect(), z = c.getBoundingClientRect(); ok(r.bottom <= z.bottom + 1 && r.top >= z.top, que + 'no se llega a la última'); c.scrollTop = 0;
      }
    } finally { f.style.height = h0; f.style.width = w0; M._test.barra(0); await hasta(() => W.innerWidth > 1100, 3000, 'la ventana ancha'); }
  }));

  prueba('JT72', 'En una Mesa que solo mira, la ventana se abre, pasa de semana y filtra, y la guarda conoce todos sus botones; en la «Vista cliente» no se abre, y al pasar a la página de un esporádico se va (D-916, D-542)', IM1_CON(async () => {
    await im1Sale(); await im1Abre();
    try { vaOn(); await espera(60); const n = await djN(); vaClic(ptT('prog').querySelector('.pt-abre')); await hasta(() => im3V(), 2000, 'mirando no se abre'); await espera(750); igual(vaControles(im3V()).filter(x => x.c === '?' || x.d === '?' || x.i === '?').map(x => x.f), [], 'la guarda no sabe qué es'); vaClic(im3q('.pt-vi[data-n="1"]')); vaClic(im3q('.pt-vp')); await espera(30); igual([im3Tit(), im3q('.pt-vp').getAttribute('aria-pressed'), await djN()], ['16 – 22 nov', 'true', n], 'mirando'); vaClic(im3q('.pt-vx')); await espera(20); ok(!im3V(), 'mirando no se cierra'); } finally { vaOff(); }
    const E = M.personal._p.EXT.portada, root = M._in.root(); root.classList.add('client'); try { igual([E.venAbrir('prog'), !!im3V()], [false, false], 'en la «Vista cliente»'); } finally { root.classList.remove('client'); }
    await im3Abre(); E.tras(false); igual([!!q('.pt-ven'), im3Tecla('Escape').defaultPrevented], [false, false], 'al ir a otra página'); igual(E.venAbrir('no-existe'), false, 'una que no hay');
  }));

  prueba('JT73', 'Qué le falta a cada una, por su orden: se pasó, sin foto, faltan fotos, sin caption, espera al cliente, pide cambios y lista, o a mano si es un reel; lo programado no dice nada; y las historias, sin diseñar o sin programar (D-918)', IM1_CON(async () => {
    await im1Sale(); const X = M._in, F = M.portada._falta, S = X.S, s = id => S.slots.find(x => x.id === id), sinCap = { ...s('r5'), caption: null }, p = (k, id, e, o = {}) => F({ k, x: { tipo: 'post', s: s(id), B: S, e, reel: false, ...o } }), sin = { ...s('r5'), photos: [] }, h = (n, sinP, vac, k = 'no') => F({ k, x: { tipo: 'historias', n, sin: sinP, vac } });
    igual([p('pa', 'r1', 'captions'), p('pa', 'r1', 'captions', { reel: true }), F({ k: 'es', x: { tipo: 'post', s: sin, B: S, e: 'aprobar' } }), F({ k: 'no', x: { tipo: 'post', s: sinCap, B: S, e: 'captions' } }), p('es', 'r5', 'aprobar'), p('no', 'r5', 'noaprobado'), p('no', 'r5', 'aprobado'), p('no', 'r5', 'aprobado', { reel: true }), p('ok', 'r4', 'programado'), p('si', 'r4', 'publicado')], ['Se pasó', 'Se pasó: era a mano', 'Sin foto', 'Sin caption', 'Espera al cliente', 'Pide cambios', 'Lista', 'A mano', '', 'Publicado'], 'publicaciones');
    const de = X.huecosVacios; try { X.huecosVacios = () => [2]; igual(p('no', 'r5', 'captions'), 'Falta 1 foto', 'un hueco'); X.huecosVacios = () => [1, 3]; igual(p('es', 'r5', 'aprobar'), 'Faltan 2 fotos', 'dos huecos'); } finally { X.huecosVacios = de; }
    igual([h(1, 1, 1), h(3, 2, 2), h(1, 1, 0), h(3, 2, 0), h(2, 0, 0, 'ok'), h(2, 0, 0, 'si'), h(2, 1, 0, 'si')], ['Sin diseñar', '2 sin diseñar', 'Sin programar', '2 sin programar', '', 'Publicadas', '1 sin programar'], 'historias');
  }));

  prueba('JT74', 'La ventana se lee en claro y en oscuro, cada estado con su color y lo publicado apagado; la cabecera de cada día se queda arriba al bajar; y los nombres raros entran como texto (D-917)', IM1_CON(async () => {
    await im1Sale(); M._in.S.slots.find(s => s.id === 'r2').name = '<i id="jt74x">x</i>'; M._in.save(); await M.flush(); await im1Abre(); await im3Abre(); igual([!!D.getElementById('jt74x'), im1SinNb(im3q('.pt-p[data-slot="r2"] small'))], [false, '<i id="jt74x">x</i>'], 'un nombre raro');
    const fondo = e => { for (let x = e; x; x = x.parentElement) { const c = W.getComputedStyle(x).backgroundColor; if (rgbDe(c).length && !/, 0\)|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; }, im3Rgb = e => { const c = D.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.fillStyle = W.getComputedStyle(e).color; c.fillRect(0, 0, 1, 1); return 'rgb(' + [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ') + ')'; };
    for (const t of ['light', 'dark']) await jrTema(t, () => { for (const a of D.getAnimations()) if (a.transitionProperty) a.finish(); igual(new Set(['pa', 'no', 'es', 'ok'].map(k => W.getComputedStyle(im3q('.pt-p.' + k)).boxShadow)).size, 4, t + ': los colores no se distinguen'); for (const e of im3a('h2, h3, h3 b, .pt-vp, .pt-vc > span:not(.pp-ava), .pt-vc em, .pt-p b, .pt-p small, .pt-po, .pt-vl span, .pt-vs')) { const c = contraste(im3Rgb(e), fondo(e)); ok(c >= 4.5, `${t}: «${im1SinNb(e)}» ${c.toFixed(2)}`); } });
    M.setEstado('r4', 'publicado'); await M.flush(); await M.personal.render(); ok(im3V(), 'la ventana se ha cerrado'); const r4 = im3q('.pt-p[data-slot="r4"]'); ok(r4, 'r4 no sale: ' + im3Dias()); igual([r4.classList[1], im1SinNb(r4.querySelector('.pt-po')), +W.getComputedStyle(r4.querySelector('.pt-pf')).opacity < 1], ['si', 'Publicado', true], 'lo publicado');
    await tablero(Array.from({ length: 20 }, (_, i) => ({ ...pub(1, 'Foto', 11), id: 'm' + i }))); await im1Abre(); await im3Abre(); const c = im3q('.pt-vb'); c.scrollTop = 300; await espera(40); const h = im3q('.pt-vd[data-f="2026-11-11"] h3').getBoundingClientRect(), z = c.getBoundingClientRect(); ok(Math.abs(h.top - z.top) < 2 && D.elementFromPoint(h.left + 20, h.top + 8).closest('h3'), 'la cabecera del día no se queda arriba');
  }));

  prueba('JT75', 'Al enseñar una semana pide las miniaturas que le faltan, una sola vez cada una, y las pone al llegar (D-916)', IM1_CON(async () => {
    await im1Sale(); await tablero([pub(1, 'Foto', 11), { ...pub(2, 'Foto', 19), id: 'lejos' }]); M._in.S.slots.find(s => s.id === 'lejos').photos = ['foto-jt75']; await im1Abre(); const X = M._in, de = X.loadThumbs, pide = [];
    try { X.loadThumbs = async l => { pide.push(...l); }; await im3Abre(); await espera(750); ok(!pide.includes('foto-jt75'), 'pide las de otra semana'); await im3Ir('.pt-vi[data-n="1"]'); await im3Ir('.pt-vp', 2); igual(pide.filter(x => x === 'foto-jt75').length, 1, 'pedida'); ok(im3q('.pt-p[data-slot="lejos"] .pt-pf svg'), 'sin foto aún, su icono');
      M.files['foto-jt75'] = { id: 'foto-jt75', thumbUrl: 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=' }; await M.personal.render(); ok(im3q('.pt-p[data-slot="lejos"] .pt-pf img'), 'al llegar'); } finally { X.loadThumbs = de; delete M.files['foto-jt75']; }
  }));

  prueba('JT76', 'La ventana sale de su tarjeta y vuelve a ella; se puede cerrar a medio abrir y volver a abrir mientras se va, sin que quede otra; lo que se va no recibe clics; con «reducir movimiento», solo un fundido (D-916)', IM1_CON(async () => {
    await im1Sale(); await im1Abre(); const p = M.personal._p, mv = () => im3q('.pt-v').getAnimations()[0].effect.getKeyframes(); ptT('prog').click(); ok(/translate/.test(mv()[0].transform) && /scale\(0?\.95\)/.test(mv()[0].transform), 'de dónde sale: ' + json(mv()[0].transform));
    im3Tecla('Escape'); const s = q('.pt-sale'); igual([!!im3V(), !!s, s && W.getComputedStyle(s).pointerEvents, s && s.querySelectorAll('[data-pp]').length, s && s.inert], [false, true, 'none', 0, true], 'cerrada a medio abrir'); p.EXT.portada.venAbrir('prog'); igual(qa('.pt-ven').length, 1, 'abierta mientras se iba'); await espera(300); igual(qa('.pt-ven').length, 1, 'un rato después'); im3Tecla('Escape'); await hasta(() => !q('.pt-ven'), 2000, 'queda la que se va');
    const mm = W.matchMedia; try { W.matchMedia = x => (/reduced-motion/.test(x) ? { matches: true, addEventListener() {}, removeEventListener() {} } : mm.call(W, x)); if (!p.pocoMov()) throw new Error('no se simula'); p.EXT.portada.venAbrir('prog'); ok(mv().every(k => !k.transform || k.transform === 'none'), 'se mueve'); } finally { W.matchMedia = mm; }
  }));
  // ---- /inicio-mesa · lote 3 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
