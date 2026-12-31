'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- mesa-70 · lote 5 ----
  // crear desde los calendarios del Mac (D-584 a D-588): la ventana del día que crea, el clic derecho, las tareas de un cliente en
  // sus calendarios, «Reunión» en el «/» del campo de Tareas y la campana de ese campo
  const geClic = el => { el.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })); el.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true, button: 0, pointerType: 'mouse' })); el.click(); };
  const geVentana = () => q('.dv:not(.tras)'), geIn = () => q('.dv .dv-cr .dv-in');
  const geBtns = () => qa('.dv .dv-cr .dv-b').map(b => b.textContent.replace(/\s+/g, ' ').trim());
  const geBtn = t => { const b = qa('.dv .dv-cr .dv-b').find(x => x.textContent.replace(/\s+/g, ' ').trim() === t); ok(b, 'la ventana no tiene «' + t + '»: ' + json(geBtns())); return b; };
  async function geAbre(el, que = 'la ventana del día') { geClic(el); return hasta(() => geIn() && geVentana(), 2000, que); }
  async function geEscribe(txt) { const i = await hasta(() => geIn(), 2000, 'el campo de la ventana'); i.focus(); i.value = txt; i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(150); }
  const geTareas = async () => ((await M._in.idbAll('tareas')) || []).filter(t => t.tipo === 'tarea' && !t._b);
  const geTarea = txt => hasta(async () => (await geTareas()).find(x => x.txt === txt), 3000, 'la tarea «' + txt + '»');
  const geSesDlg = () => hasta(() => dialogo() && dialogo().dataset.dlg === 'pp-sesion' && dialogo(), 4000, '«Nueva sesión»');
  const geNueva = (fecha, hora = '') => M.personal.set({ nueva: { fecha, hora, cliente: '', fotos: [] } });
  const geDentro = el => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= W.innerWidth && r.bottom <= W.innerHeight; };

  prueba('GE1', 'La ventana del día crea (D-584): en el calendario del tablero, un clic en lo vacío de un día, también de uno vacío, abre su ventana con el campo «Nueva tarea» abajo y, en una línea, «Sesión», «Reunión» e «Historia»; Intro crea la tarea con ese día y el cliente, la ventana sigue y el campo se vacía; cada botón abre su creación con ese día; con cosas, el foco en la primera y Tab pasa por el campo y los botones; un día pasado también; el clic que acaba un arrastre no la abre; en la «Vista cliente», nada', async () => {
    paginaCerrada(); await tablero([pub(1, 'Foto', 10)]); await sinTareas();
    const dia = d => q(`.side > .cal .cday[data-day="${d}"]`);
    try {
      await hasta(() => M.sesiones && M.sesiones._test && M.calendario && M.diaVentana && M.personal && M.hs, 8000, 'sesiones.js y la ventana del día');
      await hasta(() => dia('2026-11-14'), 4000, 'el calendario'); await espera(450);   // un arrastre de la prueba anterior: el clic de sus 400 ms no abre nada (D-373)
      // un día vacío: su ventana, sin lista, con el campo y los botones, dentro de la pantalla
      const w = await geAbre(dia('2026-11-14'), 'un día vacío no abre su ventana');
      igual(w.querySelector('.dv-cab h3').textContent, 'Sábado 14 de noviembre', 'su título');
      igual(qa('.dv .dv-f').length, 0, 'filas en un día vacío');
      igual(geIn().getAttribute('placeholder'), 'Nueva tarea', 'el campo');
      igual(geBtns(), ['Sesión', 'Reunión', 'Historia'], 'los botones del tablero');
      ok(W.document.activeElement === geIn(), 'el foco no está en el campo');
      ok(geDentro(w), 'la ventana de un día vacío se sale de la pantalla');
      // Intro: la tarea con su día y su cliente; la ventana sigue, con el campo vacío
      await geEscribe('Llamar al proveedor GE1');
      const t = await geTarea('Llamar al proveedor GE1');
      igual([t.fecha, t.cliente || null, t.hora || ''], ['2026-11-14', CLIENTE, ''], 'su día y su cliente');
      ok(geVentana() && geIn() && geIn().value === '' && W.document.activeElement === geIn(), 'la ventana se cerró o el campo no se vació');
      const n0 = (await geTareas()).length; await geEscribe('   '); igual((await geTareas()).length, n0, 'Intro con el campo vacío creó algo');
      // Esc la cierra y el foco vuelve al día
      dvTecla('Escape'); await espera(250); ok(!q('.dv'), 'Esc no la cerró');
      // «Sesión» y «Reunión»: su creación, con ese día y el cliente
      for (const [b, tit] of [['Sesión', 'Nueva sesión'], ['Reunión', 'Nueva reunión']]) {
        await geAbre(dia('2026-11-14'));
        geBtn(b).click(); const d = await geSesDlg();
        ok(!q('.dv'), '«' + b + '» deja la ventana abierta');
        igual([d.querySelector('h3').textContent, d.querySelector('#pp-ns-fecha').value], [tit, '2026-11-14'], '«' + b + '» sin su día');
        ok(d.querySelector(`.pp-ns-cli [data-c="${CLIENTE}"]`), '«' + b + '» sin el cliente');
        M._in.closeDetail(); await espera(80);
      }
      // «Historia»: una por diseñar ese día, con la vista de historias
      const h0 = M.hs.lista().length; await geAbre(dia('2026-11-14'));
      geBtn('Historia').click(); await espera(150);
      ok(M.hs.lista().length === h0 + 1 && M.hs.lista().some(h => M._in.localDay(h.date) === '2026-11-14'), '«Historia» no la añade ese día');
      ok(M.hs.activo(), '«Historia» no abre la vista de historias'); M.hs.ver(false); await espera(80);
      // un día con algo: el foco en la primera; Tab pasa por el campo y los botones y vuelve a la lista
      await geAbre(dia('2026-11-10'), 'la ventana del día 10');
      igual(dvFilas().length, 1, 'el día 10 sin su publicación');
      ok(W.document.activeElement && W.document.activeElement.classList.contains('dv-f'), 'el foco no está en la primera');
      dvTecla('Tab'); ok(W.document.activeElement === geIn(), 'Tab no llega al campo');
      dvTecla('Tab'); igual(W.document.activeElement.textContent.replace(/\s+/g, ' ').trim(), 'Sesión', 'Tab no sigue al primer botón');
      dvTecla('Tab', { shiftKey: true }); dvTecla('Tab', { shiftKey: true }); ok(W.document.activeElement.classList.contains('dv-f'), '⇧Tab no vuelve a la lista');
      // ↓ y ↑ siguen en la lista; Intro en una fila abre lo suyo
      dvTecla('Enter'); await hasta(() => dialogo() && q('.dv.tras'), 2000, 'Intro no abrió la publicación');
      dvTecla('Escape'); await hasta(() => !dialogo() && geVentana(), 2000, 'Esc no volvió a la lista');
      dvTecla('Escape'); await espera(250); ok(!q('.dv'), 'otro Esc no la cerró');
      // un día pasado: también
      relojEn('2026-11-20T10:00:00+01:00');
      try { await geAbre(dia('2026-11-16'), 'un día pasado no abre su ventana'); await geEscribe('Tarea de un día pasado GE1'); igual((await geTarea('Tarea de un día pasado GE1')).fecha, '2026-11-16', 'la tarea de un día pasado'); dvTecla('Escape'); await espera(250); }
      finally { relojVuelve(); }
      // el clic que acaba un arrastre no la abre
      await caArrastra('.side > .cal .chip[data-slot="r1"]', '.side > .cal .cday[data-day="2026-11-17"]');
      if (dialogo()) { M._in.closeDetail(); await espera(60); }
      dia('2026-11-17').click(); await espera(150); ok(!q('.dv'), 'el clic que acaba un arrastre abrió la ventana');
      tecla('z', { meta: true }); await espera(150);
      // en la «Vista cliente», nada
      await vistaCliente(true);
      try { geClic(dia('2026-11-14')); await espera(150); ok(!q('.dv'), 'en la «Vista cliente» se abre la ventana'); } finally { await vistaCliente(false); }
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); M._in.closeDetail(); if (M.hs && M.hs.activo()) M.hs.ver(false); relojVuelve(); await sinTareas(); }
  });

  prueba('GE2', 'La ventana del día crea en «Solo contenido» y en la página de un esporádico (D-584): en «Solo contenido», «Sesión», «Reunión» y «Entrega» (la entrega nueva con ese día) y la tarea es de su cliente; en un esporádico, «Sesión» y «Reunión», y la tarea y la sesión son suyas', async () => {
    await tableroContenido(); relojEn('2026-11-03T10:00:00+01:00');
    q('.side > .cal .cmes').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true }));   // el mes de hoy, con el reloj de la prueba
    try {
      const dia = await hasta(() => q('.main > .cont .side > .cal .cday[data-day="2026-11-18"]'), 4000, 'su calendario');
      await geAbre(dia, '«Solo contenido» no abre la ventana de un día vacío');
      igual(geBtns(), ['Sesión', 'Reunión', 'Entrega'], 'los botones de «Solo contenido»');
      await geEscribe('Tarea de contenido GE2');
      const t = await geTarea('Tarea de contenido GE2'); igual([t.fecha, t.cliente], ['2026-11-18', CLIENTE], 'la tarea de «Solo contenido»');
      geBtn('Entrega').click();
      await hasta(() => M._in.ent.vivas(CLIENTE).some(e => e.fecha === '2026-11-18'), 3000, '«Entrega» no la crea con su día');
      ok(!q('.dv'), '«Entrega» deja la ventana abierta');
      await hasta(() => scCampo('que'), 2000, 'la entrega nueva abierta para escribirla');
      W.document.activeElement.blur(); await espera(60);
      await geAbre(q('.main > .cont .side > .cal .cday[data-day="2026-11-19"]'));
      geBtn('Reunión').click(); const d = await geSesDlg();
      igual([d.querySelector('h3').textContent, d.querySelector('#pp-ns-fecha').value], ['Nueva reunión', '2026-11-19'], '«Reunión» sin su día');
      ok(d.querySelector(`.pp-ns-cli [data-c="${CLIENTE}"]`), '«Reunión» sin su cliente'); M._in.closeDetail(); await espera(80);
      // la página de un esporádico
      await epListo();
      const { e } = await epCliente('ge2esp', 'Esporádico GE2', { sinCobro: true });
      await epAbre(e.id);
      const de = await hasta(() => q(`.pp-ep .side > .cal .cday[data-day="2026-11-18"]`), 3000, 'su calendario');
      await geAbre(de, 'el calendario de un esporádico no abre la ventana de un día vacío');
      igual(geBtns(), ['Sesión', 'Reunión'], 'los botones de un esporádico');
      await geEscribe('Tarea del esporádico GE2');
      igual([(await geTarea('Tarea del esporádico GE2')).fecha, (await geTarea('Tarea del esporádico GE2')).cliente], ['2026-11-18', e.id], 'la tarea del esporádico');
      geBtn('Sesión').click(); const ds = await geSesDlg();
      igual(ds.querySelector('#pp-ns-fecha').value, '2026-11-18', '«Sesión» sin su día'); ok(ds.querySelector(`.pp-ns-cli [data-c="${e.id}"]`), '«Sesión» sin el esporádico');
      M._in.closeDetail(); await espera(80);
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); M._in.closeDetail(); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('GE3', 'La ventana del día crea en Semana y Mes de Tareas y en la campaña (D-584): en Semana y Mes, «Sesión» y «Reunión», y la tarea va sin cliente o con el del filtro; en la campaña, «Sesión», «Reunión» y «Entregable» (su ventana con la fecha fija de ese día), la sesión de la campaña, y la tarea de su cliente avisa de dónde queda', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-03T10:00:00+01:00');
    try {
      await paginaAbierta(); await hasta(() => M.diaVentana && M.sesiones && M.sesiones._test, 8000, 'la ventana del día');
      await M.personal.set({ vista: 'semana', tsem: 0, tcli: null, plg: { ...M.personal.estado().plg, tareas: false } }); await espera(120);
      await geAbre(await hasta(() => q('.pp-sd[data-day="2026-11-05"]'), 2000, 'el día 5 en Semana'), 'Semana no abre la ventana de un día vacío');
      igual(geBtns(), ['Sesión', 'Reunión'], 'los botones de Tareas');
      await geEscribe('Tarea de la semana GE3'); await dqTrabajo();   // al día a propósito (D-875): sin filtro, pregunta
      const t = await geTarea('Tarea de la semana GE3'); igual([t.fecha, t.cliente || null], ['2026-11-05', null], 'la tarea de Semana');
      await hasta(() => (q('.pp-sd[data-day="2026-11-05"]') || {}).textContent.includes('Tarea de la semana GE3'), 2000, 'la tarea no sale en su día de Semana');   // la página se dibuja con ella (ratón, lote 5)
      await hasta(() => qa('.dv .dv-f').some(f => f.textContent.includes('Tarea de la semana GE3')), 2000, 'la tarea no sale en la lista de la ventana de Semana');
      geBtn('Reunión').click(); const d = await geSesDlg(); igual([d.querySelector('h3').textContent, d.querySelector('#pp-ns-fecha').value], ['Nueva reunión', '2026-11-05'], '«Reunión» de Semana sin su día'); M._in.closeDetail(); await espera(80);
      // Mes, con el filtro de un cliente
      await M.personal.tarea({ txt: 'Para el filtro GE3', fecha: '2026-11-27', cliente: CLIENTE });
      await M.personal.set({ vista: 'mes', tmes: 0, tf: { q: [CLIENTE], t: [], noh: false } });   // al día a propósito (D-942): el filtro de la ventana
      await espera(120);
      await geAbre(await hasta(() => q('.pp-md[data-day="2026-11-12"]'), 2000, 'el día 12 en Mes'), 'Mes no abre la ventana de un día vacío');
      await geEscribe('Tarea del mes GE3');
      const t2 = await geTarea('Tarea del mes GE3'); igual([t2.fecha, t2.cliente], ['2026-11-12', CLIENTE], 'la tarea de Mes con el filtro');
      await hasta(() => qa('.dv .dv-f').some(f => f.textContent.includes('Tarea del mes GE3')), 2000, 'la tarea no sale en la lista de la ventana de Mes');
      geBtn('Sesión').click(); const ds = await geSesDlg(); igual(ds.querySelector('#pp-ns-fecha').value, '2026-11-12', '«Sesión» de Mes sin su día'); ok(ds.querySelector(`.pp-ns-cli [data-c="${CLIENTE}"]`), '«Sesión» de Mes sin el cliente del filtro');
      M._in.closeDetail(); await espera(80); await M.personal.set({ tf: { q: [], t: [], noh: false }, vista: 'lista' });
      // la campaña
      paginaCerrada(); await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(); const ep = await cnAbre(id);
      const dd = await hasta(() => ep.querySelector('[data-ap="calendario"] .cmp-dd[data-day="2027-01-20"]'), 3000, 'el día 20 de su calendario');
      await geAbre(dd, 'la campaña no abre la ventana de un día');
      igual(geBtns(), ['Sesión', 'Reunión', 'Entregable'], 'los botones de la campaña');
      await geEscribe('Tarea de la campaña GE3');
      const t3 = await geTarea('Tarea de la campaña GE3'); igual([t3.fecha, t3.cliente], ['2027-01-20', CLIENTE], 'la tarea de la campaña');
      ok(qa('.toast').some(x => /Guardado en Tareas, para el mié 20\./.test(x.textContent)), 'no dice dónde queda la tarea: ' + json(qa('.toast').map(x => x.textContent)));
      geBtn('Entregable').click();
      const de = await hasta(() => dialogo() && dialogo().dataset.dlg === 'cmp-ent' && dialogo(), 3000, '«Entregable» no abre su ventana');
      ok(de.querySelector('input[name="ce-modo"][value="f"]').checked, 'su fecha no es fija'); igual(de.querySelector('#ce-f').value, '2027-01-20', 'su fecha no es la del día');
      M._in.closeDetail(); await espera(80);
      await geAbre(ep.querySelector('[data-ap="calendario"] .cmp-dd[data-day="2027-01-21"]'));
      geBtn('Sesión').click(); const dc = await geSesDlg(); igual(dc.querySelector('#pp-ns-fecha').value, '2027-01-21', '«Sesión» de la campaña sin su día');
      dc.querySelector('#pp-ns-nom').value = 'Sesión de la campaña GE3'; dc.querySelector('form.pp-ns').requestSubmit();
      const s = await hasta(async () => ((await M._in.idbAll('tareas')) || []).find(x => x.tipo === 'sesion' && x.fecha === '2027-01-21'), 4000, 'la sesión de la campaña guardada');
      igual([s.campana, (s.clientes || [s.cliente]).includes(CLIENTE)], [id, true], 'la sesión no es de la campaña o de su cliente');
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); await cnFin(); }
  });

  prueba('GE4', 'El clic derecho de un día (D-585): en Semana y Mes de Tareas, «Nueva sesión», «Nueva reunión» y «Nueva tarea», con su día; en «Solo contenido», además «Nueva entrega»; en la campaña, además «Nuevo entregable»; cada una hace lo de su botón de la ventana del día; nada en la «Vista cliente» de la campaña', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-03T10:00:00+01:00');
    try {
      await paginaAbierta(); await hasta(() => M.diaVentana && M.sesiones && M.sesiones._test, 8000, 'la ventana del día');
      await M.personal.set({ vista: 'semana', tsem: 0, tcli: null, plg: { ...M.personal.estado().plg, tareas: false } }); await espera(120);
      const sd = await hasta(() => q('.pp-sd[data-day="2026-11-05"]'), 2000, 'el día 5 en Semana');
      ok(a43Ctx(sd), 'el clic derecho de un día de Semana es el del navegador');
      igual(a43Items(), ['Nueva tarea', 'Nueva sesión', 'Nueva reunión'], 'lo que ofrece un día de Semana');   // «Nueva tarea» primera (D-613)
      igual(a43Btns().map(b => (b.querySelector('.kb') || {}).textContent), ['5 nov', '5 nov', '5 nov'], 'la fecha de cada una');
      a43Elige('Nueva reunión'); const d = await geSesDlg(); igual([d.querySelector('h3').textContent, d.querySelector('#pp-ns-fecha').value], ['Nueva reunión', '2026-11-05'], '«Nueva reunión» de Semana'); M._in.closeDetail(); await espera(80);
      a43Ctx(q('.pp-sd[data-day="2026-11-05"]')); a43Elige('Nueva tarea'); await hasta(() => ppCard(), 2000, '«Nueva tarea» no abre la tarea en grande');
      ppTecla('Escape'); await espera(250);
      await M.personal.set({ vista: 'mes', tmes: 0 }); await espera(120);
      const md = await hasta(() => q('.pp-md[data-day="2026-11-21"]'), 2000, 'el día 21 en Mes');
      ok(a43Ctx(md), 'el clic derecho de un día de Mes es el del navegador');
      igual(a43Items(), ['Nueva tarea', 'Nueva sesión', 'Nueva reunión'], 'lo que ofrece un día de Mes');
      tecla('Escape'); await espera(40); await M.personal.set({ vista: 'lista' }); paginaCerrada();
      // «Solo contenido»
      await tableroContenido(); relojEn('2026-11-03T10:00:00+01:00');
      q('.side > .cal .cmes').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true }));
      const cd = await hasta(() => q('.main > .cont .side > .cal .cday[data-day="2026-11-18"]'), 4000, 'su calendario');
      ok(a43Ctx(cd), 'el clic derecho en «Solo contenido» es el del navegador');
      igual(a43Items(), ['Nueva tarea', 'Nueva sesión', 'Nueva reunión', 'Nueva entrega'], 'lo que ofrece un día de «Solo contenido»');
      a43Elige('Nueva entrega'); await hasta(() => M._in.ent.vivas(CLIENTE).some(e => e.fecha === '2026-11-18'), 3000, '«Nueva entrega» no la crea con su día');
      // la campaña
      await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(); const ep = await cnAbre(id);
      const dd = await hasta(() => ep.querySelector('[data-ap="calendario"] .cmp-dd[data-day="2027-01-20"]'), 3000, 'el día 20 de su calendario');
      ok(a43Ctx(dd), 'el clic derecho de un día de la campaña es el del navegador');
      igual(a43Items(), ['Nueva tarea', 'Nueva sesión', 'Nueva reunión', 'Nuevo entregable'], 'lo que ofrece un día de la campaña');
      a43Elige('Nuevo entregable'); const de = await hasta(() => dialogo() && dialogo().dataset.dlg === 'cmp-ent' && dialogo(), 3000, '«Nuevo entregable» no abre su ventana');
      igual(de.querySelector('#ce-f').value, '2027-01-20', 'su fecha no es la del día'); M._in.closeDetail(); await espera(80);
      // su «Vista cliente»: nada
      ok(M.campanasUI.abrirVc(id) !== false, 'no se abre su «Vista cliente»'); await M.personal.render(); await espera(80);
      ok(M.personal._p.st.campVc === id, 'no está en su «Vista cliente»');
      const dv = q('[data-ap="calendario"] .cmp-dd[data-day="2027-01-20"]');
      if (dv) { a43Ctx(dv); await espera(40); ok(!a43Menu(), 'en su «Vista cliente» sale el menú del día'); geClic(dv); await espera(120); ok(!geIn(), 'en su «Vista cliente» la ventana del día crea'); }
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); tecla('Escape'); await cnFin(); }
  });

  prueba('GE5', 'Las tareas de un cliente en sus calendarios (D-586): en el del tablero, el de «Solo contenido» y el de un esporádico, cada tarea suya con fecha y sin hacer, con el chip de Mes de Tareas (ni notas, ni hechas, ni las de otro, ni las sin cliente); un clic la abre; se arrastra a otro día con su hora y ⌘Z la devuelve en un paso; sale en la ventana del día y su clic derecho da «Abrir» y «Eliminar tarea»; nada en la «Vista cliente»', async () => {
    paginaCerrada(); await tablero([pub(1, 'Foto', 10)]); await sinTareas(); relojEn('2026-11-03T10:00:00+01:00');
    const chip = (id, d) => q(`.side > .cal ${d ? `.cday[data-day="${d}"] ` : ''}.chip[data-tk="${id}"]`);
    try {
      await hasta(() => M.personal && M.calendario && M.diaVentana, 8000, 'personal.js y calendario.js');
      const t = await M.personal.tarea({ txt: 'Revisar el texto GE5', fecha: '2026-11-18', hora: '10:00', cliente: CLIENTE });
      await M.personal.tarea({ txt: 'Tarea sin hora GE5', fecha: '2026-11-18', cliente: CLIENTE });
      const nota = await M.personal.tarea({ tipo: 'nota', txt: 'Nota GE5', fecha: '2026-11-19', cliente: CLIENTE });
      const hecha = await M.personal.tarea({ txt: 'Hecha GE5', fecha: '2026-11-19', cliente: CLIENTE }); await M.personal.hecha(hecha.id, true);
      const otra = await M.personal.tarea({ txt: 'De otro GE5', fecha: '2026-11-19', cliente: CLIENTE2 });
      const suelta = await M.personal.tarea({ txt: 'Sin cliente GE5', fecha: '2026-11-19' });
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      const ch = await hasta(() => chip(t.id, '2026-11-18'), 3000, 'su chip en su día');
      ok(ch.classList.contains('ty-tk') && /Revisar el texto GE5/.test(ch.textContent) && /10:00/.test(ch.textContent), 'su chip: ' + ch.outerHTML.slice(0, 200));
      igual(qa('.side > .cal .cday[data-day="2026-11-18"] .chip[data-tk]').length, 2, 'las dos del día 18');
      for (const [x, que] of [[nota, 'una nota'], [hecha, 'una hecha'], [otra, 'una de otro cliente'], [suelta, 'una sin cliente']]) ok(!chip(x.id), 'sale ' + que);
      // un clic la abre (sobre el tablero)
      geClic(ch); await hasta(() => ppCard(), 3000, 'un clic no abre la tarea');
      ok(/Revisar el texto GE5/.test(ppCard().textContent), 'abre otra tarea'); ok(!M.personal.abierta(), 'abre la página personal');
      M.personal._p.cerrarCard(true); await espera(150);
      // se arrastra con su hora; ⌘Z la devuelve en un paso
      await caArrastra(`.side > .cal .chip[data-tk="${t.id}"]`, '.side > .cal .cday[data-day="2026-11-21"]');
      let r = await caRec(t.id); igual([r.fecha, r.hora], ['2026-11-21', '10:00'], 'no se movió con su hora');
      await hasta(() => chip(t.id, '2026-11-21'), 3000, 'su chip en su día nuevo');
      tecla('z', { meta: true }); await hasta(async () => (await caRec(t.id)).fecha === '2026-11-18', 3000, '⌘Z no la devuelve');
      await hasta(() => chip(t.id, '2026-11-18'), 3000, 'su chip de vuelta');
      await espera(450);   // el clic justo después de un arrastre no abre nada (D-373)
      // la ventana del día
      await geAbre(q('.side > .cal .cday[data-day="2026-11-18"]'));
      const f = dvFilas(); ok(f.length === 2 && /10:00/.test(f[0]) && /Revisar el texto GE5/.test(f[0]) && /Tarea sin hora GE5/.test(f[1]), 'la ventana sin sus tareas: ' + f.join(' | '));
      qa('.dv .dv-f')[0].click(); await hasta(() => ppCard() && q('.dv.tras'), 3000, 'la fila no abre la tarea');
      dvTecla('Escape'); await hasta(() => !ppCard() && geVentana(), 3000, 'Esc no vuelve a la lista'); dvTecla('Escape'); await espera(250);
      // su clic derecho
      ok(a43Ctx(chip(t.id)), 'el clic derecho de una tarea es el del navegador');
      igual(a43Items(), ['Abrir', 'Eliminar tarea'], 'lo que ofrece una tarea');
      a43Elige('Eliminar tarea'); await hasta(async () => { const x = await caRec(t.id); return !x || x._b; }, 3000, '«Eliminar tarea» no la elimina');
      const tb = await hasta(() => qa('.toast').find(x => /Deshacer/.test(x.textContent)), 2000, 'el aviso con «Deshacer»'); tb.querySelector('button').click();
      await hasta(async () => { const x = await caRec(t.id); return x && !x._b; }, 3000, '«Deshacer» no la devuelve');
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas')); await hasta(() => chip(t.id), 3000, 'su chip de vuelta tras «Deshacer»');
      // en la «Vista cliente», nada
      await vistaCliente(true);
      try { await espera(120); ok(!q('.side > .cal .chip[data-tk]'), 'en la «Vista cliente» salen las tareas'); } finally { await vistaCliente(false); }
      // «Solo contenido»
      await M.updateClient(CLIENTE, { servicio: 'contenido', entregasDia: 5, cycleDay: 1 }); M._in.render();
      await hasta(() => q('.main > .cont .side > .cal'), 8000, 'la página de solo contenido');
      q('.side > .cal .cmes').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true }));
      await hasta(() => q(`.main > .cont .side > .cal .cday[data-day="2026-11-18"] .chip[data-tk="${t.id}"]`), 3000, 'la tarea en el calendario de «Solo contenido»');
      // un esporádico
      await epListo();
      const { e, t: te } = await epCliente('ge5esp', 'Esporádico GE5', { sinCobro: true });
      await epAbre(e.id);
      await hasta(() => q(`.pp-ep .side > .cal .cday[data-day="2026-11-24"] .chip[data-tk="${te.id}"]`), 3000, 'la tarea en el calendario de un esporádico');
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); try { M.personal._p.cerrarCard(true); } catch (x) { /* */ } M._in.closeDetail(); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('GE6', '«/» en el campo de Tareas ofrece también «Reunión» (D-587), y la fecha y la hora del campo llegan a «Nueva sesión» y a «Nueva reunión»; sin fecha en el campo, la suya empieza vacía (D-206)', async () => {
    await tablero([pub(1)]); await sinTareas();
    const barra = async txt => { const i = await hasta(() => q('[data-pp="nueva"]'), 3000, 'el campo'); i.focus(); i.value = '/'; i.setSelectionRange(1, 1); i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); if (txt !== '/') { i.value = txt; i.setSelectionRange(txt.length, txt.length); i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); } await espera(40); return i; };
    try {
      await paginaAbierta(); await hasta(() => M.escritura && M.sesiones && M.sesiones._test, 8000, 'escritura.js');
      await M.personal.set({ vista: 'lista', plg: { ...M.personal.estado().plg, tareas: false } }); await geNueva('', ''); await espera(80);   // el campo sin fecha, la deje como la deje otra prueba
      let i = await barra('/'); igual(naMenu(), 'sesion*,reunion', 'el menú del campo');
      i = await barra('/reu'); igual(naMenu(), 'reunion*', '«/reu»');
      i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(80);
      let d = await geSesDlg(); igual([d.querySelector('h3').textContent, d.querySelector('#pp-ns-fecha').value], ['Nueva reunión', ''], '«Reunión» sin fecha en el campo');
      M._in.closeDetail(); await espera(80);
      // con la fecha y la hora del campo
      await geNueva('2026-11-25', '17:00'); await espera(60);
      for (const [txt, tit] of [['/reu', 'Nueva reunión'], ['/ses', 'Nueva sesión']]) {
        i = await barra(txt); i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(80);
        d = await geSesDlg(); igual([d.querySelector('h3').textContent, d.querySelector('#pp-ns-fecha').value, d.querySelector('#pp-ns-hora').value], [tit, '2026-11-25', '17:00'], tit + ' sin la fecha y la hora del campo');
        M._in.closeDetail(); await espera(80);
      }
      // creada, el campo queda vacío
      i = await barra('/reu'); i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(80);
      d = await geSesDlg(); d.querySelector('form.pp-ns').requestSubmit();
      const s = await hasta(async () => ((await M._in.idbAll('tareas')) || []).find(x => x.tipo === 'sesion'), 4000, 'la reunión guardada');
      igual([s.sesion.clase, s.fecha, s.hora], ['reunion', '2026-11-25', '17:00'], 'la reunión creada');
      M.personal._p.cerrarCard(true); await espera(80);
      igual(q('[data-pp="nueva"]') ? q('[data-pp="nueva"]').value : '', '', 'en «Nueva tarea» queda algo');
      igual([M.personal.estado().nueva.fecha, M.personal.estado().nueva.hora], ['', ''], 'la fecha y la hora del campo se quedan tras crear la reunión');
    } finally { M._in.closeDetail(); try { M.personal._p.cerrarCard(true); } catch (x) { /* */ } await geNueva('', ''); paginaCerrada(); await sinTareas(); }
  });

  prueba('GE7', 'La campana del campo «Nueva tarea» del Mac (D-588): solo con fecha que no ha pasado; sin elegir, lo de las tareas, en gris; su globo es el de la fila «Aviso» y elegir no escribe nada; quitar la fecha quita lo elegido; al crear la tarea, su aviso; sin elegir, ninguno propio; si la tarea no se crea, nada', async () => {
    await tablero([pub(1)]); await sinTareas(); await M._test.avBorrarTodo(); relojEn('2026-11-19T10:00:00+01:00');
    const cam = () => q('.pp-nueva [data-pp="naviso"]'), avisos = async () => ((await M._in.idbAll('avisos').catch(() => [])) || []).length;
    try {
      await paginaAbierta(); await hasta(() => M.avisosUI, 8000, 'avisos.js');
      await M.personal.set({ vista: 'lista', plg: { ...M.personal.estado().plg, tareas: false } }); await espera(80);
      await geNueva('', ''); await espera(60); ok(!cam(), 'la campana sin fecha');
      await geNueva('2026-11-10', ''); await espera(60); ok(!cam(), 'la campana con una fecha pasada');
      await geNueva('2026-11-25', ''); await espera(60);
      let c = await hasta(() => cam(), 2000, 'la campana con fecha');
      igual(c.querySelector('.av-v').textContent, 'Sin aviso', 'sin elegir y las tareas apagadas');
      ok(c.classList.contains('av-de-tipo'), 'sin elegir, no va en gris');
      ok(W.getComputedStyle(c.querySelector('.av-v')).color !== W.getComputedStyle(q('[data-pp="nueva"]')).color, 'sin elegir, el color de lo escrito');
      ok((await M.avisos.tipo('tar', { on: true })).ok, 'no se encendieron las tareas'); await espera(80);
      igual(cam().querySelector('.av-v').textContent, M.avisos.corto(M.avisos.ajustes().tipos.tar.cuando), 'sin elegir, lo de las tareas');
      // su globo: el de la fila «Aviso»; elegir no escribe nada
      const a0 = await avisos(), n0 = (await geTareas()).length;
      cam().click(); await hasta(() => q('.av-pop'), 2000, 'el globo');
      ok(/Como las tareas/.test(q('.av-pop').textContent), 'no es el globo de la fila «Aviso»');
      q('.av-pop [data-av-modo="propio"]').click(); q('.av-pop [data-av-op="1d"]').click();
      ok(/Mar 24 nov/.test(q('.av-pop [data-av-op="1d"]').textContent), 'cuándo llega: ' + q('.av-pop [data-av-op="1d"]').textContent);
      q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre');
      c = await hasta(() => cam() && cam().querySelector('.av-v').textContent === '1 día antes' && cam(), 2000, 'el chip con lo elegido');
      ok(!c.classList.contains('av-de-tipo'), 'lo elegido, en gris');
      igual([await avisos(), (await geTareas()).length], [a0, n0], 'elegir escribió algo');
      // quitar la fecha quita lo elegido
      await geNueva('', ''); await espera(60); ok(!cam(), 'sin fecha, la campana sigue');
      await geNueva('2026-11-25', ''); await espera(60); ok(cam() && cam().classList.contains('av-de-tipo'), 'quitar la fecha no quitó lo elegido');
      // elegir y crear: la tarea y su aviso
      cam().click(); await hasta(() => q('.av-pop'), 2000, 'el globo otra vez');
      q('.av-pop [data-av-modo="propio"]').click(); q('.av-pop [data-av-op="1d"]').click(); q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre otra vez');
      const i = q('[data-pp="nueva"]'); i.focus(); i.value = 'Tarea con aviso GE7'; i.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await dqTrabajo();
      const t = await geTarea('Tarea con aviso GE7'); igual(t.fecha, '2026-11-25', 'su fecha');
      await hasta(() => JSON.stringify(M.avisos.propio('tar|' + t.id)) === '["1d"]', 3000, 'su aviso no se guardó: ' + json(M.avisos.propio('tar|' + t.id)));
      // sin elegir: ninguno propio
      await geNueva('2026-11-26', ''); await espera(60);
      const i2 = q('[data-pp="nueva"]'); i2.focus(); i2.value = 'Tarea sin elegir GE7'; i2.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      i2.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await dqTrabajo();
      const t2 = await geTarea('Tarea sin elegir GE7'); await espera(150); igual(M.avisos.propio('tar|' + t2.id), null, 'sin elegir se guardó uno propio');
      // si la tarea no se crea (sin texto), nada
      await geNueva('2026-11-27', ''); await espera(60);
      cam().click(); await hasta(() => q('.av-pop'), 2000, 'el globo, la tercera');
      q('.av-pop [data-av-modo="propio"]').click(); q('.av-pop [data-av-op="1h"]').click(); q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre la tercera');
      const a1 = await avisos(), n1 = (await geTareas()).length; const i3 = q('[data-pp="nueva"]'); i3.focus(); i3.value = ''; i3.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(200);
      igual([await avisos(), (await geTareas()).length], [a1, n1], 'sin tarea, se escribió algo');
    } finally { if (M.avisosUI) M.avisosUI.cerrar(); await geNueva('', ''); paginaCerrada(); relojVuelve(); await sinTareas(); await M._test.avBorrarTodo(); }
  });

  prueba('GE8', 'Una ventana que solo mira no crea nada desde un calendario (D-584 a D-588): la ventana del día se abre para mirar, pero su campo y sus botones dan el aviso de siempre; el clic derecho de un día, sus entradas nuevas y la campana también; una tarea del calendario no se arrastra', async () => {
    await tablero([pub(1, 'Foto', 10)]); await sinTareas();
    try {
      await hasta(() => M.diaVentana && M.personal && M._test.soloMira, 8000, 'la ventana del día y solomira.js');
      const t = await M.personal.tarea({ txt: 'Tarea GE8', fecha: '2026-11-18', cliente: CLIENTE }); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      await hasta(() => q(`.side > .cal .chip[data-tk="${t.id}"]`), 3000, 'su chip');
      const n0 = (await geTareas()).length;
      vaOn();
      await geAbre(q('.side > .cal .cday[data-day="2026-11-14"]'), 'mirando, la ventana del día no se abre');
      vaSinAviso(); await geEscribe('No debería GE8'); igual((await geTareas()).length, n0, 'mirando, crea la tarea'); ok(vaAviso(), 'el campo, sin el aviso');
      vaSinAviso(); geBtn('Sesión').click(); await espera(200); ok(!(dialogo() && dialogo().dataset.dlg === 'pp-sesion'), 'mirando, «Sesión» abre «Nueva sesión»'); ok(vaAviso(), '«Sesión», sin el aviso');
      if (M.diaVentana) M.diaVentana.cerrar(); await espera(100);
      await caArrastra(`.side > .cal .chip[data-tk="${t.id}"]`, '.side > .cal .cday[data-day="2026-11-21"]');
      igual((await caRec(t.id)).fecha, '2026-11-18', 'mirando, la tarea se arrastra');
      vaOff();
      // las entradas nuevas del clic derecho y la campana, clasificadas como «cambiar»
      await paginaAbierta(); await M.personal.set({ vista: 'lista', plg: { ...M.personal.estado().plg, tareas: false } }); await geNueva('2026-11-25', ''); await espera(80);
      const cam = await hasta(() => q('.pp-nueva [data-pp="naviso"]'), 2000, 'la campana');
      vaOn(); vaSinAviso(); cam.click(); await espera(150); ok(!q('.av-pop'), 'mirando, la campana abre su globo'); ok(vaAviso(), 'la campana, sin el aviso'); vaOff();
    } finally { vaOff(); if (M.diaVentana) M.diaVentana.cerrar(); M._in.closeDetail(); if (M.avisosUI) M.avisosUI.cerrar(); await geNueva('', '').catch(() => {}); paginaCerrada(); await sinTareas(); }
  });
  prueba('GE9', 'Lo que vio la revisión del lote 5 (D-584, D-588): la tarea creada en la ventana del día del tablero entra en su ⌘Z; al volver de lo abierto a una lista que se vació, el foco va al campo; un aviso elegido se va si su fecha pasa y no se guarda; un segundo Intro en el campo no crea otra; el clic derecho en lo que hay en un día de la campaña no da el menú del día', async () => {
    paginaCerrada(); await tablero([pub(1, 'Foto', 10)]); await sinTareas(); await M._test.avBorrarTodo(); relojEn('2026-11-19T10:00:00+01:00');
    const cam = () => q('.pp-nueva [data-pp="naviso"]'), campo = () => q('[data-pp="nueva"]');
    const intro = (txt, veces = 1) => { const i = campo(); i.focus(); i.value = txt; i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); for (let k = 0; k < veces; k++) i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); };
    try {
      await hasta(() => M.personal && M.diaVentana && M.avisosUI, 8000, 'personal.js, calendario.js y avisos.js');
      // 1 · el ⌘Z del tablero alcanza la tarea de su ventana (D-373)
      await geAbre(q('.side > .cal .cday[data-day="2026-11-20"]'));
      await geEscribe('Tarea del tablero GE9');
      const t = await geTarea('Tarea del tablero GE9');
      M.diaVentana.cerrar(); await espera(120); W.document.activeElement && W.document.activeElement.blur && W.document.activeElement.blur();
      tecla('z', { meta: true }); await hasta(async () => !(await caRec(t.id)), 3000, '⌘Z del tablero no deshace la tarea creada en su ventana');
      // … y no la de un día que su calendario no enseña (fuera del tablero: «Guardado en Tareas…»)
      const fuera = qa('.side > .cal .cday[data-day]').map(d => d.dataset.day).find(d => d > '2026-11-30');
      ok(fuera, 'el calendario sin días después del tablero');
      if (fuera) {
        await espera(450); await geAbre(q(`.side > .cal .cday[data-day="${fuera}"]`)); await geEscribe('Fuera del tablero GE9');
        const tf = await geTarea('Fuera del tablero GE9');
        ok(qa('.toast').some(x => /Guardado en Tareas/.test(x.textContent)), 'no dice dónde queda la de fuera del tablero');
        M.diaVentana.cerrar(); await espera(120); W.document.activeElement && W.document.activeElement.blur && W.document.activeElement.blur();
        tecla('z', { meta: true }); await espera(400); ok(await caRec(tf.id), '⌘Z del tablero deshace una tarea que su calendario no enseña');
        for (const x of qa('.toast')) x.remove();
      }
      // 2 · de lo abierto (la tarea, que se marca hecha) a una lista vacía: el foco, en el campo
      const t2 = await M.personal.tarea({ txt: 'Sola GE9', fecha: '2026-11-21', cliente: CLIENTE });
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      const ch = await hasta(() => q(`.side > .cal .cday[data-day="2026-11-21"] .chip[data-tk="${t2.id}"]`), 3000, 'su chip');
      await espera(450); await geAbre(q('.side > .cal .cday[data-day="2026-11-21"]'));
      qa('.dv .dv-f')[0].click(); await hasta(() => ppCard() && q('.dv.tras'), 3000, 'la fila no abre la tarea');
      await espera(250);   // la tarea, a la vista
      await M.personal.hecha(t2.id, true); await hasta(() => !q(`.side > .cal .chip[data-tk="${t2.id}"]`), 3000, 'hecha, su chip sigue');   // hecha en su tarjeta: su día se queda vacío
      dvTecla('Escape');
      await hasta(() => geVentana() && !q('.dv.tras'), 3000, 'la lista no vuelve');
      ok(W.document.activeElement && W.document.activeElement.classList.contains('dv-in'), 'el foco no va al campo: ' + (W.document.activeElement && W.document.activeElement.className));
      M.diaVentana.cerrar(); await espera(80);
      for (const x of qa('.toast')) x.remove();
      // 3 · un aviso elegido y una fecha que pasa
      await paginaAbierta(); await M.personal.set({ vista: 'lista', plg: { ...M.personal.estado().plg, tareas: false } }); await espera(80);
      await geNueva('2026-11-25', ''); await espera(60);
      cam().click(); await hasta(() => q('.av-pop'), 2000, 'el globo');
      q('.av-pop [data-av-modo="propio"]').click(); q('.av-pop [data-av-op="1d"]').click(); q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre');
      await hasta(() => cam() && cam().querySelector('.av-v').textContent === '1 día antes', 2000, 'lo elegido');
      const fi = q('.pp-nueva .pp-nfecha'); fi.value = '2026-11-10'; fi.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(80);
      ok(!cam(), 'con una fecha pasada, la campana sigue');
      fi.value = '2026-11-25'; fi.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(80);
      ok(cam() && cam().classList.contains('av-de-tipo'), 'lo elegido sigue tras una fecha pasada');
      intro('Tras la fecha pasada GE9'); await dqTrabajo(); const t3 = await geTarea('Tras la fecha pasada GE9'); await espera(150);
      igual(M.avisos.propio('tar|' + t3.id), null, 'se guardó el aviso elegido con la fecha pasada');
      // 4 · dos Intro seguidos: una tarea
      await geNueva('2026-11-26', ''); await espera(60);
      intro('Doble Intro GE9', 2); await dqTrabajo(); await geTarea('Doble Intro GE9'); await espera(300);
      igual((await geTareas()).filter(x => x.txt === 'Doble Intro GE9').length, 1, 'dos Intro crean dos tareas');
      await geNueva('', ''); paginaCerrada();
      // 5 · la campaña: el clic derecho en una sesión de un día no da el menú del día
      await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(); const ep = await cnAbre(id);
      await geAbre(await hasta(() => ep.querySelector('[data-ap="calendario"] .cmp-dd[data-day="2027-01-21"]'), 3000, 'el día 21'));
      geBtn('Sesión').click(); const dc = await geSesDlg();
      dc.querySelector('#pp-ns-nom').value = 'Sesión de la campaña GE9'; dc.querySelector('form.pp-ns').requestSubmit();
      const cb = await hasta(() => { const e = M.personal._p.page && M.personal._p.page.querySelector('[data-ap="calendario"] .cmp-dd[data-day="2027-01-21"] .cmp-cb'); return e; }, 4000, 'la sesión en su día de la campaña');
      a43Ctx(cb); await espera(80);
      ok(!(a43Items() || []).includes('Nueva sesión'), 'el clic derecho en la sesión da el menú del día: ' + json(a43Items()));
      if (a43Menu()) W.document.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); if (M.avisosUI) M.avisosUI.cerrar(); try { await geNueva('', ''); } catch (e) { /* */ } await cnFin(); await M._test.avBorrarTodo(); }
  });

  // ---- /mesa-70 · lote 5 ----

  // ---- mesa-70 · lote 6 ----
  // tareas de varios días (D-590 a D-593): el fin de una tarea en el núcleo, en el Mac, en el iPhone (su cola, -ops8) y en la web
  // de un esporádico
  const gfFin = async id => { const r = await M._in.idbGet('tareas', id); return r && r.fin ? r.fin.fecha : ''; };
  const gfCola8 = () => JSON.parse(W.localStorage.getItem('mesa-movil-ops8') || '[]');
  const gfViejas = campo => new RegExp(campo).test(['', '2', '3', '4', '5', '6', '7'].map(n => W.localStorage.getItem('mesa-movil-ops' + n) || '').join(''));
  prueba('GF1', 'Una tarea de varios días en el núcleo (D-590): su fin es solo un día, nunca antes del inicio; igual al inicio no es un fin (no se guarda); sin fecha no hay fin; una nota no lo tiene; mover la fecha mueve el fin con ella y quitarla lo quita; sus días («11 – 14 nov», «28 nov – 3 dic»), su grupo y su marca cada día que dura y «Se ha pasado» después del último; viaja en el archivo y uno con hora no entra', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    try {
      await hasta(() => M.personal && M.personal._p, 8000, 'personal.js');
      const P = M.personal._p, campo = async id => (await M.personal.campo(id, 'fin')).v;
      const t = await M.personal.tarea({ txt: 'Editar el vídeo GF1', fecha: '2026-11-11', cliente: CLIENTE });
      igual(await campo(t.id), '', 'sin fin al crearla');
      igual(await M.personal.editar(t.id, 'fin', '2026-11-14'), { ok: true }, 'poner el fin');
      igual(await gfFin(t.id), '2026-11-14', 'su fin guardado');
      igual((await M.personal.editar(t.id, 'fin', '2026-11-10')).error, 'el fin no puede ser antes del inicio', 'un fin antes del inicio');
      igual(await gfFin(t.id), '2026-11-14', 'un fin antes del inicio cambió algo');
      await M.personal.editar(t.id, 'fin', '2026-11-11'); igual(await campo(t.id), '', 'un fin igual al inicio sigue siendo un fin');
      ok(!('fin' in await M._in.idbGet('tareas', t.id)), 'un fin igual al inicio queda guardado');
      await M.personal.editar(t.id, 'fin', '2026-11-14');
      await M.personal.editar(t.id, 'fecha', '2026-11-13'); let r = await M._in.idbGet('tareas', t.id);
      igual([r.fecha, r.fin && r.fin.fecha], ['2026-11-13', '2026-11-16'], 'mover la fecha no movió el fin con ella');
      await M.personal.editar(t.id, 'fecha', ''); r = await M._in.idbGet('tareas', t.id);
      ok(!r.fecha && !r.fin, 'quitar la fecha no quitó el fin: ' + json(r));
      igual((await M.personal.editar(t.id, 'fin', '2026-11-20')).error, 'sin fecha no hay fin', 'un fin sin fecha');
      await M.personal.editar(t.id, 'fecha', '2026-11-11'); await M.personal.editar(t.id, 'fin', '2026-11-14');
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Nota GF1' }); ok((await M.personal.editar(n.id, 'fin', '2026-11-14')).error, 'una nota con fin');
      await M.personal.render();
      const k = () => P.TK.get(t.id);
      igual(P.rangoT(k()), '11 – 14 nov', 'sus días');
      igual(P.rangoT({ tipo: 'tarea', fecha: '2026-11-28', fin: { fecha: '2026-12-03' } }), '28 nov – 3 dic', 'sus días entre dos meses, partidos antes de «–»');
      igual([P.rangoT({ tipo: 'tarea', fecha: '2026-11-28' }), P.rangoT({ tipo: 'sesion', fecha: '2026-11-28', fin: { fecha: '2026-12-03' } })], ['', ''], 'sin fin, o una sesión');
      for (const [d, g, m] of [['2026-11-09', 'despues', ''], ['2026-11-11', 'hoy', 'hoy'], ['2026-11-13', 'hoy', 'hoy'], ['2026-11-14', 'hoy', 'hoy'], ['2026-11-15', 'pasado', 'pasado']]) igual([P.grupoT(k(), d), P.marcaT(k(), d)], [g, m], 'su grupo y su marca el ' + d);
      ok(P.enTramo(k(), '2026-11-13') && !P.enTramo(k(), '2026-11-15'), 'sus días: enTramo');
      // the file: it goes and comes back; one with a time in its end doesn't come in
      const x = await M.exportAll({ returnBlob: true }), j = JSON.parse(await x.text());
      igual(j.v, V_ARCHIVO, 'la versión del archivo');
      igual((j.tareas || []).find(y => y.id === t.id).fin, { fecha: '2026-11-14' }, 'su fin en el archivo');
      await M._in.idbDel('tareas', t.id); M.personal._test.olvidar();   // importar une por su fecha de cambio: sin ella aquí, la del archivo
      const im = await M.importData(x, { confirm: false }); ok(!im || !im.error, 'importar falla: ' + json(im));
      igual(await gfFin(t.id), '2026-11-14', 'importar no trae su fin');
      const mal = JSON.parse(JSON.stringify(j)); mal.tareas.find(y => y.id === t.id).fin = { fecha: '2026-11-14', hora: '18:00' };
      const im2 = await M.importData(new W.Blob([JSON.stringify(mal)], { type: 'application/json' }), { confirm: false }); ok(im2 && im2.error, 'el fin de una tarea con hora se importa');
      const nuevo = JSON.parse(JSON.stringify(j)); nuevo.v = V_ARCHIVO + 1;
      const im3 = await M.importData(new W.Blob([JSON.stringify(nuevo)], { type: 'application/json' }), { confirm: false }); ok(im3 && im3.error && /más nueva|versión/.test(im3.error), 'uno de una Mesa más nueva entra: ' + json(im3));
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('GF2', 'Una tarea de varios días en la página personal del Mac (D-591): en la Lista, una fila con sus días («11 – 14 nov», «28 nov – 3 dic»), en rojo pasado su último día; en los avisos del iPhone, en «Hoy» cada día que dura y en «Se ha pasado» desde el día siguiente al último (en los del Mac, no salen: D-930); en Semana y Mes, una barra por sus días (D-632; hasta la 5.05, una ficha cada día), recta donde la cortan la semana o el mes; «hoy» es la columna, no la barra', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-13T10:00:00+01:00');
    try {
      await paginaAbierta();
      const a = await M.personal.tarea({ txt: 'Editar el vídeo GF2', fecha: '2026-11-11', hora: '09:30', cliente: CLIENTE }); await M.personal.editar(a.id, 'fin', '2026-11-14');
      const b = await M.personal.tarea({ txt: 'Retocar el menú GF2', fecha: '2026-11-28', cliente: CLIENTE }); await M.personal.editar(b.id, 'fin', '2026-12-02');
      const c = await M.personal.tarea({ txt: 'Inventario GF2', fecha: '2026-11-05' }); await M.personal.editar(c.id, 'fin', '2026-11-09');
      const d1 = await M.personal.tarea({ txt: 'De un día GF2', fecha: '2026-11-20' });
      const d2 = await M.personal.tarea({ txt: 'Temprano GF2', fecha: '2026-11-11', hora: '08:00' });
      const e = await M.personal.tarea({ txt: 'Con hora GF2', fecha: '2026-11-20', hora: '09:00' }); await M.personal.editar(e.id, 'fin', '2026-11-22');
      await M.personal.set({ vista: 'lista', plg: { ...M.personal.estado().plg, tareas: false }, avTareas: true, ttodas: true, alcance: '1m' }); await M.personal.render(); await espera(60);
      const fila = id => q(`.pp-tk[data-tid="${id}"]`), fecha = id => { const f = fila(id); const e = f && f.querySelector('.pp-tf'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      igual(fecha(a.id), '11 – 14 nov', 'su fila en la Lista (un día de en medio: sin su hora, como en Avisos)');
      igual(fecha(b.id), '28 nov – 2 dic', 'su fila entre dos meses');
      ok(fila(c.id) && fila(c.id).querySelector('.pp-tf.rojo') && /5 – 9 nov/.test(fecha(c.id)), 'pasado su último día, sin rojo: ' + fecha(c.id));
      ok(fila(d1.id) && !fila(d1.id).querySelector('.pp-tfr'), 'una de un día también con sus días');
      igual(qa('.pp-tk').filter(e => e.dataset.tid === a.id).length, 1, 'una sola fila en la Lista');
      ok(fila(e.id) && !fila(e.id).querySelector('.pp-tf br') && !/09:00/.test(fecha(e.id)), 'en la Lista, sus días sin su hora (dos líneas como mucho): ' + fecha(e.id));
      // Avisos
      const avs = async c => (await M.personal.datos({ avTareas: true })).items.filter(x => x.k && x.cat === c).map(x => x.k.id);   // al día a propósito (D-930): en el Mac, las tareas no van en Avisos; el iPhone las lee de aquí
      igual((await M.personal.datos({ avTareas: true })).items.find(x => x.k && x.k.id === a.id).hora, '', 'un día que no es el primero, con su hora');
      ok((await avs('hoy')).includes(a.id) && !(await avs('pasado')).includes(a.id) && !q(`.pp-avisos [data-tid="${a.id}"]`), 'un día de en medio');
      ok((await avs('pasado')).includes(c.id), 'pasado su último día, no está en «Se ha pasado»');
      relojEn('2026-11-14T10:00:00+01:00'); ok((await avs('hoy')).includes(a.id), 'su último día, fuera de «Hoy»');
      relojEn('2026-11-15T10:00:00+01:00'); ok((await avs('pasado')).includes(a.id) && !(await avs('hoy')).includes(a.id), 'el día siguiente al último, fuera de «Se ha pasado»');
      relojEn('2026-11-13T10:00:00+01:00');
      // Semana: one bar over its days (D-632, al día a propósito: hasta la 5.05, una ficha cada día)
      await M.personal.set({ vista: 'semana', tsem: 0 }); await M.personal.render(); await espera(60);
      const fichas = id => qa(`.pp-fi[data-tid="${id}"]`);
      igual(fichas(a.id).map(f => f.dataset.dias), ['2026-11-11,2026-11-12,2026-11-13,2026-11-14'], 'una barra por sus días en la Semana');
      igual(fichas(a.id).map(e => [e.classList.contains('sigue-i'), e.classList.contains('sigue-d')]), [[false, false]], 'sus esquinas en la Semana (redondas: empieza y acaba en ella)');
      ok(/09:30/.test(fichas(a.id)[0].textContent) && fichas(a.id)[0].querySelector('.pp-ck'), 'su hora y su casilla, al principio');
      ok(!fichas(a.id)[0].classList.contains('pp-mk-hoy'), '«hoy» es la columna, no la barra (D-632)');
      const fd2 = q(`.pp-sd[data-day="2026-11-11"] .pp-fi[data-tid="${d2.id}"]`);
      ok(fd2 && fichas(a.id)[0].getBoundingClientRect().bottom <= fd2.getBoundingClientRect().top + 1, 'la de varios días, encima también de una de las 08:00 de su primer día');
      ok(fichas(c.id).length === 1 && fichas(c.id)[0].dataset.dias === '2026-11-09' && fichas(c.id)[0].classList.contains('sigue-i') && !fichas(c.id)[0].querySelector('i'), 'pasada, en su último día, cortada a su izquierda y sin la etiqueta de su inicio: ' + (fichas(c.id)[0] && fichas(c.id)[0].outerHTML.slice(0, 200)));
      // the week of 30 nov: b crosses from the previous week and from November
      await M.personal.set({ tsem: 3 }); await M.personal.render(); await espera(60);
      const fb = fichas(b.id); ok(fb.length === 1 && fb[0].dataset.dias === '2026-11-30,2026-12-01,2026-12-02' && fb[0].classList.contains('sigue-i') && !fb[0].classList.contains('sigue-d'), 'al cruzar de semana: ' + fb.map(e => e.className + ' ' + e.dataset.dias).join(' | '));
      // Mes
      await M.personal.set({ vista: 'mes', tmes: 0 }); await M.personal.render(); await espera(60);
      const pm = id => qa(`.pp-mt[data-tid="${id}"]`);
      igual(pm(a.id).map(f => f.dataset.dias), ['2026-11-11,2026-11-12,2026-11-13,2026-11-14'], 'una barra por sus días en el Mes');
      ok(!pm(a.id)[0].classList.contains('pp-mk-hoy'), '«hoy» es la columna, no la barra, en el Mes');
      igual(pm(b.id).map(e => [e.dataset.dias, e.classList.contains('sigue-i'), e.classList.contains('sigue-d')]), [['2026-11-28,2026-11-29', false, true], ['2026-11-30', true, true]], 'al cruzar de semana y de mes');
      ok(/11 nov – 14 nov|mié 11 nov|11 nov/.test(pm(a.id)[0].title) || /14/.test(pm(a.id)[0].title), 'su título sin sus días: ' + pm(a.id)[0].title);
    } finally { await M.personal.set({ vista: 'lista', tsem: 0, tmes: 0 }); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('GF3', 'El fin de una tarea en su tarjeta del Mac (D-591): leyendo, «jue 12 nov – sáb 14 nov» (o su día, sin fin); escribiendo, «– Fin» al pasar sobre su fecha pone el día siguiente; su fecha se cambia (nunca antes del inicio: lo dice) y su × lo quita; cambiar la fecha mueve el fin; quitar la fecha lo quita; cada cambio es un paso de ⌘Z; hecha, se cierra entera', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    try {
      await paginaAbierta();
      const t = await M.personal.tarea({ txt: 'Grabar la cala GF3', fecha: '2026-11-12', cliente: CLIENTE }); await M.personal.render();
      await M.personal.abrirTarea(t.id); await hasta(() => ppCard(), 3000, 'su tarjeta');
      ok(!/–/.test(ppCard().querySelector('.pp-cm') ? ppCard().querySelector('.pp-cm').textContent : ''), 'leyendo, sin fin, con un guion');
      M.personal._p.editar(true); await hasta(() => ppCard() && ppCard().classList.contains('ed'), 2000, 'escribiendo');
      const fz = () => ppCard().querySelector('.pp-cfz');
      const bf = fz() && fz().querySelector('[data-pp="fin"]'); ok(bf && /– Fin/.test(bf.textContent), '«– Fin» tras su fecha: ' + (fz() && fz().innerHTML.slice(0, 160)));
      bf.click(); await hasta(async () => (await gfFin(t.id)) === '2026-11-13', 2000, '«– Fin» no puso el día siguiente');
      const nat = () => ppCard().querySelector('[data-pp="fin-fecha"]');
      await hasta(() => nat(), 2000, 'su fecha de fin');
      ok(W.document.activeElement && W.document.activeElement.closest('.pp-cfz'), 'el foco no va a su fecha de fin');
      nat().value = '2026-11-14'; nat().dispatchEvent(new W.Event('change', { bubbles: true })); await hasta(async () => (await gfFin(t.id)) === '2026-11-14', 2000, 'cambiar su fecha de fin');
      qa('.toasts .toast').forEach(x => x.remove()); nat().value = '2026-11-10'; nat().dispatchEvent(new W.Event('change', { bubbles: true })); await espera(150);
      igual(await gfFin(t.id), '2026-11-14', 'un fin antes del inicio entró'); ok(toastCon(/antes del inicio/), 'no dice por qué: ' + qa('.toasts .toast').map(x => x.textContent).join(' | '));
      // the date moves the end with it
      const f = ppCard().querySelector('.pp-cfecha'); f.value = '2026-11-16'; f.dispatchEvent(new W.Event('change', { bubbles: true }));
      await hasta(async () => (await gfFin(t.id)) === '2026-11-18', 2000, 'cambiar la fecha no movió el fin');
      await hasta(() => nat() && nat().value === '2026-11-18', 2000, 'la tarjeta no enseña el fin movido');
      ppTecla('z', { metaKey: true }); await hasta(async () => { const r = await M._in.idbGet('tareas', t.id); return r.fecha === '2026-11-12' && r.fin && r.fin.fecha === '2026-11-14'; }, 3000, '⌘Z no devuelve fecha y fin en un paso');
      await hasta(() => nat() && nat().value === '2026-11-14', 2000, 'tras ⌘Z, la tarjeta no enseña su fin');
      // its ×
      ppCard().querySelector('[data-pp="fin-x"]').click(); await hasta(async () => (await gfFin(t.id)) === '', 2000, 'su × no quita el fin');
      await hasta(() => ppCard().querySelector('.pp-cfz [data-pp="fin"]'), 2000, 'sin fin, «– Fin» otra vez');
      ppTecla('z', { metaKey: true }); await hasta(async () => (await gfFin(t.id)) === '2026-11-14', 2000, '⌘Z no devuelve el fin quitado');
      // reading
      ppLeer(); await espera(80);
      ok(/jue 12 nov\s*–\s*sáb 14 nov/.test(ppCard().textContent.replace(/ /g, ' ')), 'leyendo, sin sus días: ' + ppCard().textContent.slice(0, 120));
      // without a date, no end
      M.personal._p.editar(true); await espera(60);
      const f2 = ppCard().querySelector('.pp-cfecha'); f2.value = ''; f2.dispatchEvent(new W.Event('change', { bubbles: true }));
      await hasta(async () => { const r = await M._in.idbGet('tareas', t.id); return !r.fecha && !r.fin; }, 2000, 'quitar la fecha no quita el fin');
      ok(!ppCard().querySelector('.pp-cfz [data-pp]'), 'sin fecha, «– Fin» o su fecha de fin');
      ppTecla('z', { metaKey: true }); await hasta(async () => (await gfFin(t.id)) === '2026-11-14', 2000, '⌘Z no devuelve la fecha con su fin');
      // done: closed whole
      M.personal._p.cerrarCard(true); await espera(60);
      await M.personal.hecha(t.id, true); await M.personal.render();
      relojEn('2026-11-13T10:00:00+01:00'); await M.personal.render();
      ok(!(await M.personal.datos({ avTareas: true })).items.some(x => x.k && x.k.id === t.id && x.cat !== 'hechas' && !x.hecha), 'hecha, sigue en los avisos algún día');
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('GF4', 'Una tarea de varios días en los calendarios del Mac (D-591): en el del tablero, una barra por los días que dura (D-632; hasta la 5.05, su chip cada día), recta donde la corta la semana, con su hora al principio; «hoy» es la columna, no la barra; «se ha pasado» tras su último día; arrastrada desde cualquiera de sus días mueve todo el tramo y ⌘Z la devuelve en un paso', async () => {
    paginaCerrada(); await tablero([pub(1, 'Foto', 10)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    const chip = (id, d) => q(`.side > .cal ${d ? `.cday[data-day="${d}"] ` : ''}.chip[data-tk="${id}"]`);
    try {
      await hasta(() => M.personal && M.calendario, 8000, 'personal.js y calendario.js');
      const t = await M.personal.tarea({ txt: 'Editar el vídeo GF4', fecha: '2026-11-11', hora: '10:00', cliente: CLIENTE }); await M.personal.editar(t.id, 'fin', '2026-11-14');
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      const barra = id => q(`.side > .cal .chip.cbar[data-tk="${id}"]`), caja = el => el.getBoundingClientRect(), dia = d => q(`.side > .cal .cday[data-day="${d}"]`);
      await hasta(() => barra(t.id), 3000, 'su barra');
      const ds = ['2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14'];
      igual(qa(`.side > .cal .chip[data-tk="${t.id}"]`).map(b => b.dataset.dias), [ds.join(',')], 'una barra por sus días (D-632, al día a propósito)');
      ok(Math.abs(caja(barra(t.id)).left - caja(dia(ds[0])).left) < 6 && Math.abs(caja(barra(t.id)).right - caja(dia(ds[3])).right) < 6, 'la barra no va de su primer día a su último');
      igual([barra(t.id).classList.contains('sigue-i'), barra(t.id).classList.contains('sigue-d')], [false, false], 'sus esquinas (redondas: empieza y acaba en la semana)');
      ok(/10:00/.test(barra(t.id).textContent), 'su hora, al principio');
      ok(!barra(t.id).classList.contains('hoy'), '«hoy» es la columna, no la barra (D-632)');
      const t2 = await M.personal.tarea({ txt: 'Temprano GF4', fecha: '2026-11-11', hora: '08:00', cliente: CLIENTE }); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      await hasta(() => chip(t2.id, '2026-11-11'), 3000, 'el chip de la de las 08:00');
      ok(caja(barra(t.id)).bottom <= caja(chip(t2.id, '2026-11-11')).top + 1, 'la de varios días, encima también de lo de un día de su primer día');
      await M.personal.eliminar(t2.id); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      await hasta(() => !chip(t2.id, '2026-11-11'), 3000, 'sin la de las 08:00');
      // a session of several days that starts in the middle of the stretch: below it, in its own lane (D-633)
      const se = await M.sesiones._test.crear({ txt: 'Sesión GF4', clase: 'foto', fecha: '2026-11-12', cliente: CLIENTE, fin: { fecha: '2026-11-13' } }); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      const bs = await hasta(() => q('.side > .cal .chip.cbar[data-ses]'), 3000, 'la barra de la sesión');
      ok(caja(barra(t.id)).bottom <= caja(bs).top + 1, 'la tarea que empezó antes no sigue arriba');
      await M.personal.eliminar(se.id); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      await hasta(() => !q('.side > .cal .chip[data-ses]'), 3000, 'sin la sesión'); await espera(400);   // el calendario ya redibujado: si no, corta el arrastre
      // dragged by a middle day: the whole stretch moves
      await caArrastra(`.side > .cal .chip[data-tk="${t.id}"]`, '.side > .cal .cday[data-day="2026-11-20"]', { coger: '.side > .cal .cday[data-day="2026-11-13"]' });
      let r = await caRec(t.id); igual([r.fecha, r.hora, r.fin && r.fin.fecha], ['2026-11-18', '10:00', '2026-11-21'], 'arrastrada desde un día de en medio');
      await hasta(() => barra(t.id) && barra(t.id).dataset.dias === '2026-11-18,2026-11-19,2026-11-20,2026-11-21', 3000, 'su barra en sus días nuevos');
      tecla('z', { meta: true }); await hasta(async () => { const x = await caRec(t.id); return x.fecha === '2026-11-11' && x.fin && x.fin.fecha === '2026-11-14'; }, 3000, '⌘Z no la devuelve entera');
      relojEn('2026-11-15T10:00:00+01:00'); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      await hasta(() => barra(t.id) && barra(t.id).dataset.dias === ds.join(',') && barra(t.id).classList.contains('venc'), 3000, 'pasado su último día, sin «se ha pasado»');
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('GF5', 'El fin de una tarea desde el iPhone (D-592): en su hoja, la fila «Hasta», apagada de serie; encendida, el día siguiente con su calendario (desde el día siguiente al de inicio); se guarda como tareaFin en su propia cola (-ops8, que una 4.98 no lee), nunca dentro de tareaNueva ni en una cola de antes; el núcleo la aplica; cambiar la fecha en la hoja mueve el fin y no manda otra operación; apagarla lo quita; Tareas enseña sus días', async () => {   // al día a propósito (D-762): al pasar al 16, de «Hoy» a «Esta semana»
    const key = await tableroMovil(); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    const id = 'tkgf5varios', ahora = new W.Date().toISOString();
    const T0 = { id, tipo: 'tarea', txt: 'Editar el vídeo de la cala GF5', fecha: '2026-11-12', creada: ahora, at: ahora };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(T0, id));
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-12T10:00:00+01:00');
          C.sv.escribirMac('tareas', id, T0);
          await M.movil.releer(); await irMovil('#tareas', `#movil [data-a="tver"][data-id="${id}"]`);
          clicCara(`#movil [data-a="tver"][data-id="${id}"]`); let h = await hojaCara('.mv-hasta', 'la fila «Hasta»');
          const sw = () => W.document.querySelector('#movil .hoja [data-ed-hasta]');
          igual(sw().getAttribute('aria-checked'), 'false', 'apagada de serie');
          clicCara('#movil .hoja [data-ed-hasta]'); h = await hojaCara('.mv-desp .selcal', 'su calendario');
          igual(sw().getAttribute('aria-checked'), 'true', 'encendida');
          ok(h.querySelector('.mv-hasta-f .chev'), 'su día con su flecha, como «Fecha»');
          ok(/Vie 13 nov/.test(mvTxt(h.querySelector('.mv-hasta'))), 'el día siguiente: ' + mvTxt(h.querySelector('.mv-hasta')));
          ok(h.querySelector('.mv-desp [data-dia="2026-11-12"]').disabled && !h.querySelector('.mv-desp [data-dia="2026-11-13"]').disabled, 'su calendario deja elegir el día de inicio');
          clicCara('#movil .hoja .mv-desp [data-dia="2026-11-15"]'); await espera(60);
          C.corte.demora = 1500; clicCara('#movil .hoja [data-ed-a="guardar"]'); await espera(60);
          igual(gfCola8().map(o => [o.campo, o.slot, o.valor, o.visto]), [['tareaFin', id, '2026-11-15', '']], 'en su cola');
          ok(!gfViejas('tareaFin'), 'en una cola que lee una 4.98');
          C.corte.demora = 0;
          await hasta(async () => (await gfFin(id)) === '2026-11-15', 15000, 'el núcleo no lo aplicó');
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando');
          await M.movil.releer(); await irMovil('#tareas', `#movil [data-a="tver"][data-id="${id}"]`);
          ok(/12 – 15 nov/.test(mvTxt(W.document.querySelector(`#movil [data-a="tver"][data-id="${id}"]`)).replace(/ /g, ' ')), 'Tareas sin sus días: ' + mvTxt(W.document.querySelector(`#movil [data-a="tver"][data-id="${id}"]`)));
          // the date moves the end; only tareaFecha goes
          clicCara(`#movil [data-a="tver"][data-id="${id}"]`); h = await hojaCara('.mv-hasta', 'la hoja otra vez');
          ok(/Dom 15 nov/.test(mvTxt(h.querySelector('.mv-hasta'))), 'su fin en la hoja: ' + mvTxt(h.querySelector('.mv-hasta')));
          clicCara('#movil .hoja [data-ed-abre="fecha"]'); await hojaCara('.selcal', 'el calendario de la fecha'); clicCara('#movil .hoja [data-dia="2026-11-16"]'); await espera(60);
          ok(/Jue 19 nov/.test(mvTxt(W.document.querySelector('#movil .hoja .mv-hasta'))), 'cambiar la fecha no movió el fin: ' + mvTxt(W.document.querySelector('#movil .hoja .mv-hasta')));
          C.corte.demora = 3000; sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await espera(60);
          ok(!W.document.querySelector(`#movil [data-a="tver"][data-id="${id}"]`), 'pasada al 16, sigue en Hoy'); await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${id}"]`);   // ya en su parte, mientras se guarda
          ok(/16 – 19 nov/.test(mvTxt(W.document.querySelector(`#movil [data-a="tver"][data-id="${id}"]`)).replace(/ /g, ' ')), 'mientras se guarda la fecha, sus días nuevos: ' + mvTxt(W.document.querySelector(`#movil [data-a="tver"][data-id="${id}"]`)));
          igual(gfCola8().length, 0, 'mover la fecha mandó un fin'); ok(JSON.parse(W.localStorage.getItem('mesa-movil-ops2') || '[]').some(o => o.campo === 'tareaFecha'), 'la fecha no va en su cola');
          C.corte.demora = 0;
          await hasta(async () => { const r = await M._in.idbGet('tareas', id); return r.fecha === '2026-11-16' && r.fin && r.fin.fecha === '2026-11-19'; }, 15000, 'la fecha con su fin');
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando');
          // off: no end
          await M.movil.releer(); await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${id}"]`);
          clicCara(`#movil [data-a="tver"][data-id="${id}"]`); await hojaCara('.mv-hasta', 'la hoja otra vez');
          clicCara('#movil .hoja [data-ed-hasta]'); await espera(60); igual(sw().getAttribute('aria-checked'), 'false', 'apagada');
          ok(!W.document.querySelector('#movil .hoja .mv-hasta .mv-hasta-f'), 'apagada, con su día');
          C.corte.demora = 1500; clicCara('#movil .hoja [data-ed-a="guardar"]'); await espera(60);
          igual(gfCola8().map(o => [o.campo, o.valor, o.visto]), [['tareaFin', '', '2026-11-19']], 'quitar el fin, en su cola');
          C.corte.demora = 0;
          await hasta(async () => (await gfFin(id)) === '', 15000, 'el núcleo no quitó el fin');
          // the core: what the iPhone sees and the conflicts
          igual(await M._in.movil.valor({ slot: id, campo: 'tareaFin' }), { v: '' }, 'lo que ve el iPhone');
        } finally { await C.fin(); W.localStorage.removeItem('mesa-movil-ops8'); }
      }, { w: 440, h: 956 });
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('GF6', 'Una tarea de varios días de un esporádico en su web (D-593): su «Vista cliente» y lo que va a su web dicen sus días; viaja `fin` solo en la que lo tiene (la huella de las demás no cambia) y, al enviar, cada fila lleva `fin` (nulo si no tiene); quitarlo lo envía como nulo', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, t } = await epCliente('gf6esp', 'Esporádico GF6');
      await M.personal._p.cambiar(t.id, x => { x.visible = true; return x; });
      const t2 = await M.personal.tarea({ txt: 'Varios días gf6esp', fecha: '2026-11-25', cliente: e.id }); await M.personal._p.cambiar(t2.id, x => { x.visible = true; return x; });
      await epAbre(e.id);
      await conWeb(async sv => {
        wbSesion(); await espera(60);
        let P = await M.web.paquete(); ok(P && !P.error, 'el paquete: ' + json(P && P.error));
        igual((P.tareasNotas || []).map(x => Object.keys(x).join(',')), ['cliente_id,id,tipo,texto,fecha,hecha,orden', 'cliente_id,id,tipo,texto,fecha,hecha,orden', 'cliente_id,id,tipo,texto,fecha,hecha,orden'].slice(0, (P.tareasNotas || []).length), 'una fila sin fin no es la de antes (su huella cambiaría)');
        await M.personal.editar(t2.id, 'fin', '2026-11-27');
        P = await M.web.paquete();
        igual((P.tareasNotas || []).map(x => [x.id, 'fin' in x ? x.fin : 'sin']), [[t.id, 'sin'], [t2.id, '2026-11-27']], 'su fin, solo en la suya');
        const r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
        igual(sv.db.tareas_notas.map(x => [x.id, x.fin]).sort(), [[t.id, null], [t2.id, '2026-11-27']].sort(), 'en la web');
        const pd = sv.pedidos.filter(p => p.met === 'POST' && /tareas_notas/.test(p.ruta)).pop();
        ok(pd && [].concat(pd.cuerpo).every(x => 'fin' in x), 'una fila sin `fin` al enviar: ' + json(pd && pd.cuerpo));
        await M.personal.editar(t2.id, 'fin', '');
        const r2 = await M.web.enviar(); ok(r2.ok, 'no se envió otra vez: ' + json(r2));
        igual(sv.db.tareas_notas.find(x => x.id === t2.id).fin, null, 'quitar el fin no llega a la web');
        await M.personal.editar(t2.id, 'fin', '2026-11-27');
        // its «Vista cliente»
        const vc = q('.pp-ep [data-pp="ep-vc"]'); if (vc && !vc.checked) vc.click(); await hasta(() => q('.pp-ep.vc'), 3000, 'su «Vista cliente»');
        await M.personal.render(); await hasta(() => q('.pp-ep.vc .pp-ep-vd.r'), 3000, 'sus días en su «Vista cliente»');
        igual(qa('.pp-ep.vc .pp-ep-vd').map(x => x.textContent.replace(/ /g, ' ')), ['24 nov', '25 – 27 nov'], 'lo que ve en su «Vista cliente»');
      });
    } finally { await epFin(); }
  });

  prueba('GF7', 'Lo que vio la revisión del lote 6 en el Mac (D-591): con «Todas», una tarea de varios días que empezó antes del alcance y sigue; en «Se ha pasado» de Avisos, sus días; en el bloque de su cliente, un punto cada día que dura; campo(id, «fin») como lo lee el núcleo', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-12-05T10:00:00+01:00');
    try {
      await paginaAbierta();
      const a = await M.personal.tarea({ txt: 'Larga GF7', fecha: '2026-11-20', cliente: CLIENTE }); await M.personal.editar(a.id, 'fin', '2026-12-15');
      const b = await M.personal.tarea({ txt: 'Pasada GF7', fecha: '2026-11-20' }); await M.personal.editar(b.id, 'fin', '2026-11-25');
      await M.personal.set({ vista: 'lista', modo: 'semana', desp: 0, plg: { ...M.personal.estado().plg, tareas: false, clientes: false, avisos: false }, avTareas: true, ttodas: true, alcance: 'sem' }); await M.personal.render(); await espera(60);
      ok(q(`.pp-tk[data-tid="${a.id}"]`), 'con «Todas», la que empezó antes del alcance y sigue no está');
      igual((await M.personal.datos({ avTareas: true })).items.filter(x => x.k && x.k.id === b.id).map(x => x.cat), ['pasado'], 'en los avisos del iPhone, «Se ha pasado»');   // al día a propósito (D-930): en el Mac, las tareas no van en Avisos
      igual(qa(`.clf[data-c="${CLIENTE}"] .clf-d :is(.ok,.falta)`).length, 0, 'su tarjeta cuenta una tarea como publicación');   // al día a propósito (D-768): las tareas no van en la tarjeta
      const ahora = new W.Date().toISOString(), z = { id: 'tkgf7viejo', tipo: 'tarea', txt: 'Viejo GF7', fecha: '2026-12-10', fin: { fecha: '2026-12-08' }, creada: ahora, at: ahora };
      await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(z, z.id)); M.personal._test.olvidar();
      igual(await M.personal.campo(z.id, 'fin'), { v: '' }, 'un fin guardado antes de su fecha no es un fin');
    } finally { await M.personal.set({ ttodas: false, alcance: '1m' }); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('GF8', 'El fin del iPhone va atado a su fecha (D-592; revisión del lote 6): si la fecha choca y se queda la de la Mesa, su fin no entra solo sobre la fecha de la Mesa', async () => {
    const key = await tableroMovil(); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    const id = 'tkgf8atado', ahora = new W.Date().toISOString();
    const T0 = { id, tipo: 'tarea', txt: 'Atada GF8', fecha: '2026-11-12', creada: ahora, at: ahora };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(T0, id));
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-12T10:00:00+01:00');
          C.sv.escribirMac('tareas', id, T0);
          await M.movil.releer(); await irMovil('#tareas', `#movil [data-a="tver"][data-id="${id}"]`);
          clicCara(`#movil [data-a="tver"][data-id="${id}"]`); await hojaCara('.mv-hasta', 'la hoja');
          clicCara('#movil .hoja [data-ed-abre="fecha"]'); await hojaCara('.selcal', 'el calendario de la fecha'); clicCara('#movil .hoja [data-dia="2026-11-16"]'); await espera(60);
          clicCara('#movil .hoja [data-ed-hasta]'); await hojaCara('.mv-hasta + .mv-desp .selcal', 'el calendario de «Hasta»');
          clicCara('#movil .hoja .mv-hasta + .mv-desp [data-dia="2026-11-18"]'); await espera(60);
          ok(/Mié 18 nov/.test(mvTxt(W.document.querySelector('#movil .hoja .mv-hasta'))), 'su fin en la hoja: ' + mvTxt(W.document.querySelector('#movil .hoja .mv-hasta')));
          C.sv.escribirMac('tareas', id, { ...T0, fecha: '2026-11-14', at: new W.Date(Date.now() + 1000).toISOString() });   // mientras, el Mac la pasa al 14
          clicCara('#movil .hoja [data-ed-a="guardar"]');
          await hojaCara('[data-r="mesa"]', 'la hoja del choque'); clicCara('#movil .hoja [data-r="mesa"]');
          await hasta(() => !W.document.querySelector('#movil .hoja [data-r]') && !M.movil._ST.guardando, 15000, 'acabar');
          const r = await M._in.idbGet('tareas', id);
          igual([r.fecha, r.fin ? r.fin.fecha : ''], ['2026-11-14', ''], 'su fin entró solo sobre la fecha de la Mesa');
          igual(gfCola8().length, 0, 'su fin se quedó en la cola');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('GF9', 'El fin del iPhone tras otra edición (D-592; segunda ronda de la revisión del lote 6): una fecha que sustituye a otra aún sin subir se lleva el fin atado a ella y manda el suyo con lo que dejará lo guardado; con un fin nuevo, sus días no salen en rojo por el grupo de antes', async () => {   // al día a propósito (D-762): la del 4, en «Esta semana»; la pasada, en «Hoy»
    const key = await tableroMovil(); await sinTareas(); relojEn('2026-11-03T10:00:00+01:00');
    const id = 'tkgf9otra', id2 = 'tkgf9roja', ahora = new W.Date().toISOString();
    const T0 = { id, tipo: 'tarea', txt: 'Otra edición GF9', fecha: '2026-11-04', fin: { fecha: '2026-11-06' }, creada: ahora, at: ahora };
    const T2 = { id: id2, tipo: 'tarea', txt: 'Alargada GF9', fecha: '2026-11-01', fin: { fecha: '2026-11-03' }, creada: ahora, at: ahora };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put(T0, id); st.put(T2, id2); });
    const sinColas = () => ['2', '8'].forEach(n => W.localStorage.removeItem('mesa-movil-ops' + n));
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-03T10:00:00+01:00');
          C.sv.escribirMac('tareas', id, T0); C.sv.escribirMac('tareas', id2, T2);
          // a first edition still to go up: date 10, last day 15, tied to it
          const at0 = Date.now(), base = { slot: id, nombre: T0.txt, estado: 'nueva' };
          W.localStorage.setItem('mesa-movil-ops2', JSON.stringify([{ ...base, id: 'opgf9fecha', campo: 'tareaFecha', valor: '2026-11-10', visto: '2026-11-04', at: at0 }]));
          W.localStorage.setItem('mesa-movil-ops8', JSON.stringify([{ ...base, id: 'opgf9fin', campo: 'tareaFin', valor: '2026-11-15', visto: '2026-11-12', tras: 'opgf9fecha', at: at0 + 1 }]));
          await M.movil.releer(); await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${id}"]`);
          clicCara(`#movil [data-a="tver"][data-id="${id}"]`); let h = await hojaCara('.mv-hasta', 'la hoja');
          ok(/Dom 15 nov/.test(mvTxt(h.querySelector('.mv-hasta'))), 'la hoja no enseña lo que se está guardando: ' + mvTxt(h.querySelector('.mv-hasta')));
          clicCara('#movil .hoja [data-ed-abre="fecha"]'); await hojaCara('.selcal', 'el calendario de la fecha'); clicCara('#movil .hoja [data-dia="2026-11-20"]'); await espera(60);
          ok(/Mié 25 nov/.test(mvTxt(W.document.querySelector('#movil .hoja .mv-hasta'))), 'la fecha no movió el fin: ' + mvTxt(W.document.querySelector('#movil .hoja .mv-hasta')));
          C.corte.demora = 4000; clicCara('#movil .hoja [data-ed-a="guardar"]'); await espera(60);
          const f2 = JSON.parse(W.localStorage.getItem('mesa-movil-ops2') || '[]').filter(o => o.campo === 'tareaFecha' && o.slot === id), f8 = gfCola8().filter(o => o.slot === id);
          igual(f2.map(o => o.valor), ['2026-11-20'], 'su fecha');
          igual(f8.map(o => [o.valor, o.visto, o.tras === (f2[0] || {}).id]), [['2026-11-25', '2026-11-22', true]], 'su fin: el nuevo, atado a la fecha nueva y con lo que dejará lo guardado (sin el de antes suelto)');
          C.corte.demora = 0;
          await hasta(async () => { const r = await M._in.idbGet('tareas', id); return r.fecha === '2026-11-20' && r.fin && r.fin.fecha === '2026-11-25'; }, 15000, 'del 20 al 25');
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando');
          // gone past and lengthened: while it is saved, its new days without the red of its group of before
          relojEn('2026-11-05T10:00:00+01:00'); await M.movil.releer(); await irMovil('#tareas', `#movil [data-a="tver"][data-id="${id2}"]`);
          clicCara(`#movil [data-a="tver"][data-id="${id2}"]`); h = await hojaCara('.mv-hasta', 'la hoja de la pasada');
          clicCara('#movil .hoja [data-ed-abre="hasta"]'); await hojaCara('.mv-hasta + .mv-desp .selcal', 'su calendario'); clicCara('#movil .hoja .mv-hasta + .mv-desp [data-dia="2026-11-08"]'); await espera(60);
          C.corte.demora = 3000; clicCara('#movil .hoja [data-ed-a="guardar"]'); await espera(60);
          const fila = await hasta(() => W.document.querySelector(`#movil [data-a="tver"][data-id="${id2}"]`), 3000, 'su fila');
          ok(/1 – 8 nov/.test(mvTxt(fila).replace(/ /g, ' ')) && ![...fila.querySelectorAll('.roja')].some(e => /8 nov/.test(e.textContent)), 'mientras se guarda, sus días nuevos y sin rojo: ' + fila.innerHTML.slice(0, 300));
          C.corte.demora = 0;
          await hasta(async () => (await gfFin(id2)) === '2026-11-08', 15000, 'el fin nuevo');
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando');
        } finally { C.corte.demora = 0; await C.fin(); }
      });
    } finally { sinColas(); relojVuelve(); await sinTareas(); }
  });

  // ---- /mesa-70 · lote 6 ----

  // ---- mesa-70 · lote 8 ----
  // el vídeo de los reels desde el Mac (D-599 a D-603): el dato en el núcleo, prepararlo y subirlo por partes, verlo en la Mesa,
  // «Vista cliente», el iPhone y la web del cliente, enviarlo con la publicación; la CSP y «Avisos»
  const ghRef = (n = 1, o = {}) => ({ ruta: `${CLIENTE}/r${n}/vgh${n}a.mp4`, peso: 1234567, tipo: 'video/mp4', duracion: 78.4, ancho: 1080, alto: 1920, ...o });
  prueba('GH1', 'El vídeo de un reel en el núcleo (D-599): solo en un reel y con una referencia bien hecha; un paso de ⌘Z; una Publicada no cambia de vídeo; se ve y se envía solo mientras su mes se guarda en el servidor (el de la publicación y el de antes); un reel que pasa a Foto lo guarda sin enseñarlo y, de vuelta, vuelve; viaja en el archivo (v33)', async () => {
    await tablero([pub(1, 'Reel'), pub(2)]);
    const V = M._in.video; ok(V && V.poner, 'sin las reglas del vídeo en el núcleo');
    try {
      igual(V.TOPE, 524288000, 'el tope no es el del servidor (D-595)');
      ok(!V.poner('r2', ghRef(2)) && !slot('r2').video, 'una Foto con vídeo');
      ok(!V.poner('r1', ghRef(1, { ruta: 'Otro/r1/x.mp4' })) && !slot('r1').video, 'una ruta mal hecha');
      ok(!V.poner('r1', ghRef(1, { peso: V.TOPE + 1 })) && !V.ref(ghRef(1, { tipo: 'video/webm' })), 'más del tope u otro tipo');
      await M.flush(); const h0 = M._test.hist().undo;
      ok(V.poner('r1', ghRef(1)), 'no se puso'); await M.flush();
      igual(slot('r1').video, ghRef(1), 'su referencia');
      igual(M._test.hist().undo, h0 + 1, 'ponerlo no es un paso de ⌘Z');
      igual(Object.keys(V.fila(V.de(slot('r1')))), ['ruta', 'peso', 'tipo', 'duracion', 'ancho', 'alto'], 'lo que va al servidor');
      igual(V.fila(ghRef(1, { duracion: 0, ancho: 0 })).duracion, null, 'una duración 0 no va vacía (CHECK 23514)');
      M._test.undo(); ok(!slot('r1').video, '⌘Z no lo quitó');
      M._test.redo(); igual(slot('r1').video, ghRef(1), '⇧⌘Z no lo devolvió');
      // its month: kept while the server keeps it (November: until 31 December)
      relojEn('2026-12-31T23:30:00+01:00'); ok(V.de(slot('r1')), 'el 31 de diciembre ya no se ve');
      relojEn('2027-01-01T00:30:00+01:00'); igual(V.de(slot('r1')), null, 'el 1 de enero se sigue viendo');
      igual(M._in.movil.vista().posts.find(p => p.id === 'r1').video, null, 'el iPhone lo ve pasado su mes');
      relojVuelve();
      igual(M._in.movil.vista().posts.find(p => p.id === 'r1').video, V.fila(ghRef(1)), 'el iPhone no lo ve');
      // a reel that is a Foto keeps it, without it; back to a reel, it's back
      M._test.setType('r1', 'Foto'); await espera(30);
      igual([slot('r1').type, slot('r1').video, V.de(slot('r1'))], ['Foto', ghRef(1), null], 'pasar a Foto');
      M._test.setType('r1', 'Reel'); await espera(30);
      igual(V.de(slot('r1')), ghRef(1), 'de vuelta a reel');
      // a Publicada doesn't change its video, not even with ⌘Z
      M.setEstado('r1', 'publicado'); await M.flush();
      ok(!V.poner('r1', null) && slot('r1').video, 'una Publicada perdió su vídeo');
      await hasta(() => q('.toasts .toast[data-msg="video-publicada"]'), 3000, 'el aviso de la Publicada');
      // the file: it goes and comes back
      const x = await M.exportAll({ returnBlob: true }), j = JSON.parse(await x.text());
      igual(j.v, V_ARCHIVO, 'la versión del archivo');
      igual((j.boards || []).find(b => b.key === `${CLIENTE}-${MES}`).slots.find(s => s.id === 'r1').video, ghRef(1), 'su vídeo en el archivo');
    } finally { relojVuelve(); }
  });

  prueba('GH2', 'El vídeo de una collab (D-599, D-008): pasa al tablero del otro cliente como la foto y la ubicación; lo que nombran los tableros, para el registro del servidor', async () => {
    await limpiar();
    const col = { id: 'colab-gh2', name: 'COLLAB Reel 1', type: 'Collab Reel', date: `${MES}-05T12:00:00.000+01:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col, pub(1, 'Reel')], past: [], force: true });
    igual(M._test.shared('colab-gh2').length, 1, 'la collab no quedó enlazada');
    const ref = ghRef(1, { ruta: `${CLIENTE}/colab-gh2/vgh2.mp4` });
    ok(M._in.video.poner('colab-gh2', ref), 'no se puso'); await M.flush();
    await hasta(async () => { const r = await M._in.idbGet('boards', `${CLIENTE2}-${MES}`); return r && json(r.slots.find(s => s.id === 'colab-gh2').video) === json(ref); }, 4000, 'que el vídeo llegue al tablero del otro cliente');
    ok(M._in.video.poner('r1', ghRef(1)), 'el otro reel'); await M.flush();
    const n = await M._in.video.nombrados();
    igual([...n.keys()].sort(), [ghRef(1).ruta, ref.ruta].sort(), 'lo que nombran los tableros');
    igual(n.get(ref.ruta), { cliente: CLIENTE, pub: 'colab-gh2', mes: MES }, 'de quién y de qué mes');
  });

  // ---- lote 8 · 8.2: preparar y subir (D-600) ----
  // un MP4 inventado: ftyp, mdat (n bytes con un dibujo) y moov (mvhd y una pista de vídeo: tkhd, hdlr, stsd y stco o co64),
  // con el índice al final o delante; `offs`, los desplazamientos (en el archivo) que nombra su stco
  function mp4Hecho({ alFinal = true, co64 = false, fcc = 'avc1', rot = false, n = 4000, trozos = [0, 700, 2100], dur = 78400, ts = 1000, marca = 'isom', qt = false } = {}) {
    const be = (v, w) => { const a = new Uint8Array(w); let x = BigInt(v); for (let i = w - 1; i >= 0; i--) { a[i] = Number(x & 255n); x >>= 8n; } return a; };
    const txt = s => new TextEncoder().encode(s), z = k => new Uint8Array(k);
    const cat = (...l) => { const o = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let k = 0; for (const x of l) { o.set(x, k); k += x.length; } return o; };
    const caja = (tipo, ...p) => { const c = cat(...p); return cat(be(8 + c.length, 4), txt(tipo), c); };
    const mat = rot ? [0, 0x10000, 0, 0xFFFF0000, 0, 0, 0, 0, 0x40000000] : [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000];
    const [w, h] = rot ? [1920, 1080] : [1080, 1920];
    const moovCon = offs => caja('moov',
      caja('mvhd', z(4), z(8), be(ts, 4), be(dur, 4), be(0x10000, 4), be(0x100, 2), z(10), cat(...mat.map(v => be(v, 4))), z(24), be(2, 4)),
      caja('trak',
        caja('tkhd', be(3, 4), z(8), be(1, 4), z(4), be(dur, 4), z(8), z(8), cat(...mat.map(v => be(v, 4))), be(w * 65536, 4), be(h * 65536, 4)),
        caja('mdia', caja('hdlr', z(4), qt ? txt('mhlr') : z(4), txt('vide'), z(12), z(1)),
          caja('minf', ...(qt ? [caja('hdlr', z(4), txt('dhlr'), txt('alis'), z(12), z(1))] : []), caja('stbl', caja('stsd', z(4), be(1, 4), caja(fcc, z(8))),
            caja(co64 ? 'co64' : 'stco', z(4), be(offs.length, 4), ...offs.map(o => be(o, co64 ? 8 : 4))))))));
    const ftyp = caja('ftyp', txt(marca), be(512, 4), txt('isommp42'));
    const datos = new Uint8Array(n).map((_, i) => (i * 7 + 13) % 251);
    const mdat = caja('mdat', datos), M0 = moovCon(trozos.map(() => 0)).length;
    const base = ftyp.length + (alFinal ? 0 : M0) + 8, offs = trozos.map(t => base + t);
    const moov = moovCon(offs);
    return { bytes: alFinal ? cat(ftyp, mdat, moov) : cat(ftyp, moov, mdat), offs, moovTam: moov.length };
  }
  // las cajas de arriba y lo que dice el stco/co64 de unos bytes (para comprobar, sin el código de video.js)
  function mp4Leer(b) {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), cc = o => String.fromCharCode(...b.slice(o, o + 4));
    const arriba = []; for (let o = 0; o + 8 <= b.length;) { const t = dv.getUint32(o); arriba.push(cc(o + 4)); if (!t) break; o += t; }
    let offs = [];
    for (let o = 0; o + 8 < b.length; o++) {
      const k = cc(o); if (k !== 'stco' && k !== 'co64') continue;
      const n = dv.getUint32(o + 8), w = k === 'co64' ? 8 : 4;
      offs = Array.from({ length: n }, (_, i) => w === 8 ? dv.getUint32(o + 12 + i * 8) * 4294967296 + dv.getUint32(o + 16 + i * 8) : dv.getUint32(o + 12 + i * 4)); break;
    }
    return { arriba, offs };
  }
  const mp4Archivo = (o, nombre = 'reel.mp4', tipo = 'video/mp4') => new W.File([mp4Hecho(o).bytes], nombre, { type: tipo });
  // el servidor de mentira: TUS (crear, mandar, mirar, quitar) y la sesión (token, registro y firmar)
  function servidorFalso(o = {}) {
    const S = { reqs: [], tokens: [], bytes: [], offset: 0, largo: null, meta: null, patch: 0, borrado: 0, origenes: new Set() };
    const red = async (url, op = {}) => {
      const h = op.headers || {}; S.reqs.push(op.method); S.tokens.push(h.Authorization); S.origenes.add(new URL(url).origin);
      if (op.signal && op.signal.aborted) throw new DOMException('cortado', 'AbortError');
      if (op.method === 'POST' && o.crear404) return new W.Response('{"message":"Bucket not found"}', { status: 404 });
      if (op.method === 'POST' && o.existeTrasAcabar && S.largo && S.offset === S.largo) return new W.Response('{"message":"already exists"}', { status: 409 });   // la misma ruta, ya entera
      if (op.method === 'POST') { S.largo = +h['Upload-Length']; S.meta = h['Upload-Metadata']; S.offset = 0; S.bytes = []; return new W.Response(null, { status: 201, headers: { Location: 'https://prueba.supabase.co/storage/v1/upload/resumable/sube-' + S.reqs.length } }); }
      if (op.method === 'HEAD' && o.headCaduca) return new W.Response(null, { status: 404 });
      if (op.method === 'HEAD') return new W.Response(null, { status: 200, headers: { 'Upload-Offset': String(S.offset) } });
      if (op.method === 'DELETE') { S.borrado++; return new W.Response(null, { status: 204 }); }
      S.patch++;
      if (o.patch404) return new W.Response('{"message":"Not found"}', { status: 404 });
      if ((o.cae || []).includes(S.patch)) throw new TypeError('Failed to fetch');
      if (+h['Upload-Offset'] !== S.offset) return new W.Response('offset', { status: 409 });
      const b = new Uint8Array(op.body);
      if (o.lento) { await espera(o.lento); if (op.signal && op.signal.aborted) throw new DOMException('cortado', 'AbortError'); }
      S.bytes.push(b); S.offset += b.length;
      if ((o.pierde || []).includes(S.patch)) throw new TypeError('Failed to fetch');   // llegó, pero su respuesta no
      return new W.Response(null, { status: 204, headers: { 'Upload-Offset': String(S.offset) } });
    };
    const F = { reg: [], ins: [], upd: [], tk: 0, firmas: [] };
    const api = {
      version: 'falso', alCambiar: () => () => {}, usuario: () => ({ id: 'kevin-de-prueba' }), token: async () => { ++F.tk; if ((o.tokenRed || []).includes(F.tk)) { const e = new Error('sin conexión'); e.status = 0; e.codigo = 'red'; throw e; } return 'Bearer-de-prueba-' + F.tk; },
      insertar: async (t, filas) => { F.ins.push([t, filas]); filas.forEach(f => F.reg.push({ ...f, subido: o.subido || new Date().toISOString(), quitado: null })); },
      leer: async (ruta = '') => F.reg.filter(r => !(r.borrado && /borrado=is\.null/.test(ruta))).map(r => ({ ...r })),   // lo borrado, solo al mirar una ruta
      actualizar: async (ruta, campos) => { const r = decodeURIComponent((/ruta=eq\.([^&]+)/.exec(ruta) || [])[1] || ''); F.upd.push([r, campos]); const x = F.reg.find(y => y.ruta === r); if (x) Object.assign(x, campos); },
      firmarSesion: async (b, ruta) => { F.firmas.push(ruta); return 'https://prueba.supabase.co/storage/v1/object/sign/videos/' + ruta + '?token=de-prueba'; }
    };
    return { S, F, api, red, subido: () => { const t = new Uint8Array(S.offset); let k = 0; for (const x of S.bytes) { t.set(x, k); k += x.length; } return t; } };
  }
  async function conServidorFalso(o, fn) {
    await hasta(() => M.video, 8000, 'video.js');
    const SF = servidorFalso(o), antes = M._in.supa, T = M.video._test.T;
    M._in.supa = () => SF.api; Object.assign(T, { red: SF.red, proyecto: { url: 'https://prueba.supabase.co', publica: 'sb_publishable_de_prueba' }, espera: 0, trozo: o.trozo || 1024 });
    try { return await fn(SF); }
    finally { M.video._test.vaciar(); M._in.supa = antes; for (const k of Object.keys(T)) delete T[k]; }
  }
  const vdFila = () => q('.detail .vd-fila');

  prueba('GH3', 'Preparar un vídeo (D-600): con el índice al final, lo pone delante y corrige stco y co64 (cada trozo sigue nombrando los mismos bytes); duración, ancho y alto del índice (girado, también); HEVC, también en un .mov de QuickTime; uno que ya va delante o que no se entiende, tal cual', async () => {
    await hasta(() => M.video, 8000, 'video.js');
    const P = M.video.preparar;
    for (const co64 of [false, true]) {
      const h = mp4Hecho({ co64 }), f = new W.File([h.bytes], 'a.mp4', { type: 'video/mp4' }), r = await P(f);
      igual([r.movido, r.entendido, r.hevc, r.tipo, r.peso, r.duracion, r.ancho, r.alto], [true, true, false, 'video/mp4', h.bytes.length, 78.4, 1080, 1920], (co64 ? 'co64' : 'stco') + ': lo que dice');
      const b = new Uint8Array(await r.blob.arrayBuffer()), L = mp4Leer(b);
      igual(L.arriba, ['ftyp', 'moov', 'mdat'], 'el índice no quedó delante');
      igual(L.offs, h.offs.map(o => o + h.moovTam), 'los desplazamientos');
      L.offs.forEach((o, i) => igual([...b.slice(o, o + 32)], [...h.bytes.slice(h.offs[i], h.offs[i] + 32)], 'el trozo ' + i + ' ya no nombra sus bytes'));
    }
    const d = mp4Hecho({ alFinal: false }), fd = new W.File([d.bytes], 'b.mp4', { type: 'video/mp4' }), rd = await P(fd);
    ok(rd.blob === fd && !rd.movido && rd.entendido && rd.duracion === 78.4, 'uno que ya va delante no va tal cual');
    const g = await P(mp4Archivo({ rot: true, fcc: 'hvc1', dur: 125, ts: 25 }, 'g.mov', ''));
    igual([g.ancho, g.alto, g.hevc, g.duracion, g.tipo], [1080, 1920, true, 5, 'video/quicktime'], 'girado, HEVC y un .mov sin tipo');
    igual((await P(mp4Archivo({ marca: 'qt  ' }, 'c.mp4'))).tipo, 'video/quicktime', 'la marca «qt» de un MOV');
    const qt = await P(mp4Archivo({ qt: true, marca: 'qt  ', fcc: 'hvc1' }, 'q.mov', 'video/quicktime'));   // QuickTime: un manejador de datos («alis») tras el de la pista
    igual([qt.ancho, qt.alto, qt.hevc, qt.movido, qt.tipo], [1080, 1920, true, true, 'video/quicktime'], 'un .mov de QuickTime (su manejador de datos)');
    const raro = new W.File([new Uint8Array(5000).fill(7)], 'r.mp4', { type: 'video/mp4' }), rr = await P(raro);
    ok(rr.blob === raro && !rr.entendido && rr.duracion === null && rr.peso === 5000, 'uno que no se entiende no va tal cual');
    const corto = mp4Hecho(), roto = new W.File([corto.bytes.slice(0, corto.bytes.length - 10)], 'x.mp4', { type: 'video/mp4' });
    ok((await P(roto)).blob === roto, 'uno cortado no va tal cual');
    igual(['a.mp4|video/mp4', 'a.MOV|', 'a.m4v|', 'a.webm|video/webm', 'a.mp4|image/jpeg', 'a.txt|'].map(x => { const [n, t] = x.split('|'); return M.video._test.tipoDe({ name: n, type: t }); }),
      ['video/mp4', 'video/quicktime', 'video/mp4', null, null, null], 'los tipos que se aceptan');
    igual([M.video._test.durTxt(78.4), M.video._test.durTxt(3723), M.video._test.mbTxt(296747008), M.video._test.mbTxt(3355443)], ['1:18', '1:02:03', '297', '3,4'], 'lo que se dice');   // base 1 000 000 since D-617
  });

  prueba('GH4', 'Subir un vídeo por partes (D-600): «Subir vídeo» en la ventana de un reel; TUS al host del proyecto, un token en cada parte; la red se corta y sigue donde iba (también si la respuesta no llegó); al acabar, su registro y su referencia; la fila dice el vídeo y sale el ▶', async () => {
    await tablero([pub(1, 'Reel'), pub(2)]);
    await poner('r1', [await foto('portada-gh4.jpg', 1080, 1920)]);
    await conServidorFalso({ cae: [2], pierde: [4], trozo: 1000 }, async SF => {
      M._in.openDetail('r1', 0);
      const f0 = await hasta(() => vdFila(), 3000, 'la fila del vídeo');
      ok(/Subir vídeo/.test(f0.textContent) && f0.querySelector('input.vdin[accept*="mp4"]'), 'sin «Subir vídeo»: ' + f0.textContent);
      M._in.openDetail('r2', 0); ok(!vdFila(), 'una Foto con la fila del vídeo'); M._in.openDetail('r1', 0);
      const h = mp4Hecho({ n: 4800 }), file = new W.File([h.bytes], 'reel gh4.mp4', { type: 'video/mp4' });
      ok(await M.video.subir('r1', file), 'no empezó');
      ok(JSON.parse(W.sessionStorage.getItem('mesa-video-sube') || '[]').some(x => x.slot === 'r1'), 'no apuntó en la pestaña que estaba subiendo');
      await hasta(() => slot('r1').video, 8000, 'el vídeo en el reel');
      const v = slot('r1').video, esperado = new Uint8Array(await (await M.video.preparar(file)).blob.arrayBuffer());
      igual([...SF.subido()].length, esperado.length, 'no subió todo');
      ok(SF.subido().every((x, i) => x === esperado[i]), 'lo subido no es el archivo con su índice delante');
      igual(mp4Leer(SF.subido()).arriba, ['ftyp', 'moov', 'mdat'], 'subido sin el índice delante');
      ok(SF.S.reqs.includes('HEAD'), 'tras cortarse no preguntó por dónde iba');
      igual([...SF.S.origenes], ['https://prueba.supabase.co'], 'habló con otro sitio');
      igual(SF.S.tokens.filter(Boolean).length, SF.S.reqs.length, 'una petición sin token'); igual(new Set(SF.S.tokens).size, SF.S.tokens.length, 'un token para dos partes');
      ok(/bucketName dmlkZW9z/.test(SF.S.meta) && SF.S.largo === esperado.length, 'lo que dijo al crear: ' + SF.S.meta);
      igual(SF.F.ins.length, 1, 'el registro, una vez');
      const [tabla, [fila]] = SF.F.ins[0];
      igual([tabla, fila.cliente_id, fila.pub, fila.mes, fila.peso], ['videos', CLIENTE, 'r1', MES, esperado.length], 'el registro');
      ok(M._in.video.RUTA.test(fila.ruta) && fila.ruta.startsWith(`${CLIENTE}/r1/`) && fila.ruta.endsWith('.mp4'), 'la ruta: ' + fila.ruta);
      igual(v, { ruta: fila.ruta, peso: esperado.length, tipo: 'video/mp4', duracion: 78.4, ancho: 1080, alto: 1920 }, 'la referencia');
      igual([W.sessionStorage.getItem('mesa-video-sube'), M.video.pendientes()], [null, []], 'quedó algo apuntado');
      const f1 = await hasta(() => vdFila() && /Cambiar vídeo/.test(vdFila().textContent) && vdFila(), 3000, '«Cambiar vídeo»');
      ok(/1:18 · 0 MB/.test(f1.textContent) || /1:18 ·/.test(f1.textContent), 'sin su duración y su peso: ' + f1.textContent);
      ok(q('.detail .stage .vd-play[data-vd="ver"]'), 'sin el ▶ en la portada');
    });
  });

  prueba('GH5', 'Antes de subir (D-600): solo MP4 o MOV, nada vacío, el tope de 500 MB medido en lo que se sube; HEVC avisa con «Subir igualmente»; «Cancelar» lo deja como estaba; una Publicada no cambia de vídeo; un reel sin portada, su caja con el ▶', async () => {
    await tablero([pub(1, 'Reel'), pub(3, 'Reel')]);
    await conServidorFalso({ lento: 400, trozo: 2000 }, async SF => {
      M._in.openDetail('r1', 0); await hasta(() => vdFila(), 3000, 'la fila');
      const aviso = async (re, que) => { await hasta(() => qa('.toasts .toast').some(t => re.test(t.textContent)), 3000, que); };
      ok(!(await M.video.subir('r1', new W.File(['x'], 'a.webm', { type: 'video/webm' }))), 'un webm'); await aviso(/Solo MP4 o MOV/, 'el aviso del tipo');
      ok(!(await M.video.subir('r1', new W.File([], 'a.mp4', { type: 'video/mp4' }))), 'uno vacío'); await aviso(/está vacío/, 'el aviso de vacío');
      const TOPE = M._in.video.TOPE, falso = n => ({ name: 'grande.mp4', type: 'video/mp4', size: n, slice: (a, b) => new W.Blob([new Uint8Array(Math.max(0, Math.min(b == null ? n : b, n, 64) - a))]) });
      ok(!(await M.video.subir('r1', falso(TOPE + 1))), 'uno de más'); await aviso(/Pesa 524 MB: el tope es 500 MB\./, 'el aviso del tope');   // what it weighs in base 1 000 000, the cap with its figure (D-617)
      igual(M.video.estado('r1'), null, 'quedó algo tras el tope');
      ok(await M.video.subir('r1', falso(TOPE)), 'uno de 500 MB justos no empezó');
      await hasta(() => SF.S.patch >= 1, 3000, 'que empiece'); igual(M.video.estado('r1').peso, TOPE, 'su peso');
      await hasta(() => vdFila() && /Subiendo el vídeo · \d+ %/.test(vdFila().textContent), 3000, 'el progreso');
      vdFila().querySelector('[data-vd="cancelar"]').click();
      await hasta(() => !M.video.estado('r1') && /Subir vídeo/.test(vdFila().textContent), 3000, 'cancelar');
      await hasta(() => SF.S.borrado === 1, 3000, 'que quite la subida a medias del servidor');
      igual([slot('r1').video, SF.F.ins.length, W.sessionStorage.getItem('mesa-video-sube')], [undefined, 0, null], 'lo que dejó cancelar');
      // HEVC: avisa y espera
      const p0 = SF.S.reqs.length;
      ok(await M.video.subir('r1', mp4Archivo({ fcc: 'hev1' })), 'HEVC no empezó');
      const fh = await hasta(() => vdFila() && vdFila().querySelector('[data-vd="igual"]') && vdFila(), 3000, '«Subir igualmente»');
      ok(/En HEVC: puede no verse en Chrome o Firefox de Windows y Android\./.test(fh.textContent), 'el aviso: ' + fh.textContent);
      igual(SF.S.reqs.length, p0, 'subió sin esperar');
      fh.querySelector('[data-vd="igual"]').click();
      await hasta(() => slot('r1').video, 8000, 'subirlo igualmente');
      // a Publicada: «Cambiar» y «Quitar» apagados, y no sube
      M.setEstado('r1', 'publicado'); await M.flush(); M._in.openDetail('r1', 0);
      const fp = await hasta(() => vdFila() && vdFila().querySelector('[data-vd="cambiar"][aria-disabled="true"]') && vdFila(), 3000, '«Cambiar vídeo» apagado');
      ok(fp.querySelector('[data-vd="quitar"][aria-disabled="true"]'), '«Quitar vídeo» encendido');
      fp.querySelector('[data-vd="quitar"]').click(); await espera(60);
      ok(slot('r1').video, 'una Publicada perdió su vídeo');
      ok(!(await M.video.subir('r1', mp4Archivo())), 'una Publicada subió otro');
      await hasta(() => q('.toasts .toast[data-msg="video-publicada"]'), 3000, 'el aviso de la Publicada');
      // a reel without its cover: its box with the ▶
      ok(M._in.video.poner('r3', { ...slot('r1').video, ruta: `${CLIENTE}/r3/vgh5.mp4` }), 'r3'); await M.flush();
      M._in.openDetail('r3', 0);
      await hasta(() => q('.detail .vd-caja .vd-play') && q('.detail .pempty'), 3000, 'la caja del ▶ sin portada');
    });
  });

  prueba('GH6', 'Perder el turno a mitad (D-600, D-558): la subida sigue; la ventana que mira no escribe su referencia y lo dice; al volver el turno, se pone. Cambiar dos veces seguidas: queda el último. Quitar: un paso de ⌘Z', async () => {
    await tablero([pub(1, 'Reel')]);
    try {
      await conServidorFalso({ lento: 120, trozo: 1500 }, async SF => {
        M._in.openDetail('r1', 0); await hasta(() => vdFila(), 3000, 'la fila');
        ok(await M.video.subir('r1', mp4Archivo({ n: 6000 })), 'no empezó');
        await hasta(() => SF.S.patch >= 1, 3000, 'que empiece');
        await vvOtra();
        await hasta(() => SF.F.ins.length === 1, 8000, 'que acabe mirando');
        await hasta(() => M.video.pendientes().length === 1, 3000, 'su referencia, pendiente');
        ok(!slot('r1').video, 'la ventana que mira escribió la referencia');
        await hasta(() => vdFila() && /se pone en cuanto esta ventana use la Mesa/.test(vdFila().textContent), 3000, 'que lo diga');
        await vvUsar();
        await hasta(() => slot('r1').video && !M.video.pendientes().length, 8000, 'que la ponga al volver el turno');
        igual(slot('r1').video.ruta, SF.F.ins[0][1][0].ruta, 'la de lo subido');
        // two changes in a row: the last one stays
        M._in.openDetail('r1', 0);
        ok(await M.video.subir('r1', mp4Archivo({ dur: 1000 })), 'el segundo'); await hasta(() => SF.F.ins.length === 2 && slot('r1').video.duracion === 1, 8000, 'el segundo');
        ok(await M.video.subir('r1', mp4Archivo({ dur: 2000 })), 'el tercero'); await hasta(() => SF.F.ins.length === 3 && slot('r1').video.duracion === 2, 8000, 'el tercero');
        igual(slot('r1').video.ruta, SF.F.ins[2][1][0].ruta, 'no quedó el último');
        // «Quitar vídeo»: a step of ⌘Z
        await M.flush(); const h0 = M._test.hist().undo;
        await hasta(() => vdFila() && vdFila().querySelector('[data-vd="quitar"]'), 3000, '«Quitar vídeo»').then(b => b.click());
        await hasta(() => !slot('r1').video, 3000, 'quitarlo'); await M.flush();
        igual(M._test.hist().undo, h0 + 1, 'quitarlo no es un paso de ⌘Z');
        M._test.undo(); ok(slot('r1').video && slot('r1').video.ruta === SF.F.ins[2][1][0].ruta, '⌘Z no lo devolvió');
      });
    } finally { if (M._in.mira) await vvUsar(); }
  });

  prueba('GH7', 'El registro al día con los tableros (D-596, D-600): lo que ya no nombra nadie, «quitado» (no lo recién subido); lo que vuelve a nombrarse, de vuelta; su mes, el de su publicación. Solo con el turno', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Reel')]);
    await conServidorFalso({}, async SF => {
      const r1 = ghRef(1), r2 = ghRef(2, { ruta: `${CLIENTE}/r2/vgh7b.mp4` }), viejo = new Date(Date.now() - 3600e3).toISOString();
      ok(M._in.video.poner('r1', r1) && M._in.video.poner('r2', r2), 'poner'); await M.flush();
      SF.F.reg.push({ ruta: r1.ruta, mes: '2026-11', subido: viejo, quitado: viejo },          // named and quitado: back
        { ruta: r2.ruta, mes: '2026-10', subido: viejo, quitado: null },                          // named, another month (its post moved)
        { ruta: `${CLIENTE}/r9/vsuelto.mp4`, mes: '2026-11', subido: viejo, quitado: null },      // nobody names it
        { ruta: `${CLIENTE}/r9/vreciente.mp4`, mes: '2026-11', subido: new Date().toISOString(), quitado: null });   // just uploaded (another window)
      const r = await M.video.repasar();
      igual([r.hecho, r.vueltos, r.quitados, r.meses], [true, 1, 1, 1], 'lo que hizo: ' + json(r));
      const de = ruta => SF.F.reg.find(x => x.ruta === ruta);
      igual([de(r1.ruta).quitado, de(r2.ruta).mes, !!de(`${CLIENTE}/r9/vsuelto.mp4`).quitado, de(`${CLIENTE}/r9/vreciente.mp4`).quitado], [null, '2026-11', true, null], 'el registro');
      // without the turn, nothing
      SF.F.upd.length = 0; de(r1.ruta).quitado = viejo;
      await vvOtra();
      try { igual((await M.video.repasar()).hecho, false, 'repasó mirando'); igual(SF.F.upd, [], 'escribió mirando'); }
      finally { await vvUsar(); }
    });
  });

  prueba('GH8', '«Solo mira» y soltar (D-600): ver, «ver»; subir, cambiar y quitar, «cambiar»; un vídeo soltado sobre la ventana de un reel se sube (sobre una Foto, avisa); al recargar a mitad, lo dice al volver', async () => {
    await tablero([pub(1, 'Reel'), pub(2)]);
    await conServidorFalso({}, async SF => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner'); await M.flush();
      M._in.openDetail('r1', 0); await hasta(() => vdFila(), 3000, 'la fila');
      const SM = M._in.soloMira;
      igual(['.detail [data-vd="cambiar"]', '.detail [data-vd="quitar"]', '.detail input.vdin', '.detail .vd-caja [data-vd="ver"], .detail .vd-play[data-vd="ver"]'].map(s => SM.clasificar(q(s), 'clic')), ['cambiar', 'cambiar', 'cambiar', 'ver'], 'las reglas');
      // soltar
      const soltarEn = (el, f) => { const dt = new W.DataTransfer(); dt.items.add(f); el.dispatchEvent(new W.DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); };
      soltarEn(q('.detail .card.post .pright'), mp4Archivo({ dur: 3000 }, 'soltado.mov', 'video/quicktime'));
      await hasta(() => slot('r1').video && slot('r1').video.duracion === 3 && slot('r1').video.tipo === 'video/quicktime', 8000, 'el vídeo soltado');
      ok(slot('r1').video.ruta.endsWith('.mov'), 'un .mov con otra ruta');
      M._in.openDetail('r2', 0); await espera(30);
      soltarEn(q('.detail .card.post .pright'), mp4Archivo());
      await hasta(() => qa('.toasts .toast').some(t => /Un vídeo solo va en un reel/.test(t.textContent)), 3000, 'el aviso en una Foto');
      igual(slot('r2').photos.length, 0, 'el vídeo entró como foto');
    });
    // a reload in the middle: said when it's back
    W.sessionStorage.setItem('mesa-video-sube', JSON.stringify([{ slot: 'r1', nombre: 'Reel 1.1' }]));
    await preparar();
    await hasta(() => qa('.toasts .toast').some(t => /Se cortó la subida del vídeo de «Reel 1\.1» al recargar/.test(t.textContent)), 6000, 'el aviso al volver');
    igual(W.sessionStorage.getItem('mesa-video-sube'), null, 'lo sigue apuntando');
  });


  // ---- lote 8 · 8.3 a 8.5: verlo, enviarlo y «Avisos» (D-601 a D-603) ----
  prueba('GH9', 'El vídeo va a su web con la publicación (D-602): en todas las filas (null si no hay); entra en la versión que se aprueba como una foto, sin cambiar la de las que no lo tienen; caducar no cambia la versión ni marca; cambiarlo marca «vídeo» (un envío de antes, no)', async () => {
    await tablero([pub(1, 'Reel'), pub(2)]);
    await hasta(() => M.web && M.web._test && M.web._test.fila, 8000, 'web.js');
    const F = (id, B = M.board()) => M.web._test.fila(B.slots.find(s => s.id === id), B, 0);
    // the print of before (4.99): its fields, without the video
    const X = M._in, hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    const antes = async id => { const B = M.board(), s = B.slots.find(x => x.id === id), dia = X.localDay(s.date), sin = !!(dia && X.dOnly(s.date)), fecha = !dia ? null : sin ? X.madridISO(dia, '00:00') : new Date(X.ts(s.date)).toISOString();
      return hex(await W.crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([X.TIPO_WEB[s.type] || 'foto', X.shortLabel(s.name, s.type) || s.type, fecha, sin, X.capFinal(s) || '', X.publishList(s), X.cropSig(s, B)])))); };
    const r0 = await F('r1'), f0 = await F('r2');
    igual([r0.version, f0.version], [await antes('r1'), await antes('r2')], 'la versión de una publicación sin vídeo cambió');
    igual([r0.fila.video, f0.fila.video], [null, null], 'sin vídeo, «video» no va vacío');
    ok('video' in r0.fila && 'video' in f0.fila, 'una fila sin «video» (PostgREST pide las mismas claves)');
    ok(X.video.poner('r1', ghRef(1)), 'poner'); await M.flush();
    const r1 = await F('r1');
    igual(r1.fila.video, X.video.fila(ghRef(1)), 'su vídeo en la fila');
    ok(r1.version !== r0.version, 'el vídeo no entra en la versión');
    // its month no longer kept: not sent, the same version
    relojEn('2027-01-01T00:30:00+01:00');
    try { const r2 = await F('r1'); igual([r2.fila.video, r2.version], [null, r1.version], 'al caducar'); } finally { relojVuelve(); }
    // what went to its web, field by field: «vídeo» when it changes; a record from before the 5.00 says nothing
    const B = M.board(), s1 = B.slots.find(s => s.id === 'r1'), rec = { cliente: CLIENTE, slot: 'r1', ...X.webFirma(s1, B), estado: 'por_aprobar', orden: 0, visible: true, at: new Date().toISOString() };
    igual(rec.video, ghRef(1).ruta, 'la firma de lo enviado');
    await X.envPoner([rec]); await hasta(() => X.envDe(slot('r1'), M.board()), 3000, 'lo enviado');
    igual(X.cambiosWeb(slot('r1'), M.board()), [], 'sin cambios');
    ok(X.video.poner('r1', ghRef(1, { ruta: `${CLIENTE}/r1/vgh9b.mp4` })), 'cambiar'); await M.flush();
    igual(X.cambiosWeb(slot('r1'), M.board()), ['vídeo'], 'cambiarlo no marca «vídeo»');
    const viejo = { ...rec }; delete viejo.video; await X.envPoner([viejo]);
    await hasta(() => X.envDe(slot('r1'), M.board()) && !('video' in X.envDe(slot('r1'), M.board())), 3000, 'el registro de antes');
    igual(X.cambiosWeb(slot('r1'), M.board()), [], 'un envío de antes marca «vídeo»');
    ok(X.envRecValido({ ...rec, video: null }) && !X.envRecValido({ ...rec, video: 7 }), 'el registro con su vídeo');
    // approved, then its video changes: «cambió tras aprobarla» (D-602, «Sí, como una foto»); a Foto approved before keeps its approval
    await porAprobar(['r1', 'r2'], 'gh9');
    M.setEstado('r2', 'aprobado'); M.setEstado('r1', 'aprobado'); await M.flush();
    igual([M._in.estadoDe(slot('r1')), M._in.estadoDe(slot('r2'))], ['aprobado', 'aprobado'], 'aprobadas');
    ok(X.video.poner('r1', ghRef(1, { ruta: `${CLIENTE}/r1/vgh9c.mp4` })), 'otro vídeo'); await M.flush();
    igual([M._in.estadoDe(slot('r1')), M._in.estadoDe(slot('r2'))], ['aprobar', 'aprobado'], 'cambiar el vídeo de una aprobada');
    M._in.openDetail('r1', 0); await hasta(() => /cambió tras aprobarla/.test((q('.detail') || {}).textContent || ''), 3000, '«cambió tras aprobarla»');
  });

  prueba('GH10', 'Ver el vídeo en el Mac (D-601): el ▶ en el sitio de la portada; firmado con la sesión, con sus controles, «preload=metadata», la portada de fondo y sin reproducirse solo; redibujar la ventana no lo para; si su dirección falla, se firma otra vez (una); «Volver a la portada»; en «Vista cliente» se ve sin la fila; pasado su mes, no sale', async () => {
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('portada-gh10.jpg', 1080, 1920)]);
    await conServidorFalso({}, async SF => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner'); await M.flush();
      M._in.openDetail('r1', 0);
      const b = await hasta(() => q('.detail .stage .vd-play[data-vd="ver"]'), 3000, 'el ▶');
      ok(/Ver el vídeo \(1:18 · 1,2 MB\)/.test(b.getAttribute('aria-label')), 'su nombre: ' + b.getAttribute('aria-label'));
      await hasta(() => { const i = q('.detail .stage img.big'); return i && i.complete && i.naturalWidth; }, 4000, 'la portada');
      b.click();
      const v = await hasta(() => q('.detail .stage .vd-ver video.vd-v'), 3000, 'el vídeo');
      ok(v.getAttribute('src').startsWith('https://prueba.supabase.co/storage/v1/object/sign/videos/' + ghRef(1).ruta), 'su dirección: ' + v.getAttribute('src'));
      ok(v.controls && v.preload === 'metadata' && !v.autoplay && v.hasAttribute('playsinline') && /^blob:/.test(v.poster), 'cómo se ve: ' + json({ c: v.controls, p: v.preload, a: v.autoplay, poster: v.poster.slice(0, 10) }));
      igual(SF.F.firmas[0], ghRef(1).ruta, 'firmó otra cosa');
      M._in.refreshDetail(); await espera(30);
      ok(q('.detail video.vd-v') === v && !q('.detail .stage .vd-play'), 'redibujar la ventana lo quitó');
      // its address fails (here, a host that doesn't exist): signed again, once, and then it says so
      await hasta(() => SF.F.firmas.length === 2, 15000, 'que firme otra vez');
      await hasta(() => qa('.toasts .toast').some(t => /El vídeo no se puede ver aquí/.test(t.textContent)), 15000, 'que diga que no se ve');
      igual(SF.F.firmas.length, 2, 'firmó más de dos veces');
      q('.detail .vd-cerrar').click();
      await hasta(() => q('.detail .stage .vd-play') && !q('.detail video.vd-v'), 3000, '«Volver a la portada»');
      // «Vista cliente»: the ▶, not the row
      q('.clientToggle').click(); await espera(60); M._in.openDetail('r1', 0);
      try {
        ok(q('.detail .stage .vd-play'), 'en «Vista cliente», sin el ▶');
        const fl = q('.detail .vd-fila'); ok(!fl || W.getComputedStyle(fl).display === 'none', 'en «Vista cliente», con la fila');
      } finally { q('.clientToggle').click(); await espera(60); }
      relojEn('2027-01-01T00:30:00+01:00');
      try { M._in.openDetail('r1', 0); await espera(30); ok(!q('.detail .vd-play') && !q('.detail .vd-fila'), 'pasado su mes, el ▶ o la fila'); } finally { relojVuelve(); }
    });
  });

  prueba('GH11', 'Ver el vídeo en el iPhone (D-601): en la página de la publicación, el ▶ en la portada; al tocarlo, el vídeo con sus controles, firmado con la sesión; «Volver a la portada» de 44 px', async () => {
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('portada-gh11.jpg', 1080, 1920)]);
    ok(M._in.video.poner('r1', ghRef(1)), 'poner'); await M.flush();
    const key = M.status().key;
    await enMovilPagina(async () => {
      await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
      await conServidorFalso({}, async SF => {
        await irMovil(`#pub/${key}/r1`, '#movil .car .vd-play');
        const b = q('#movil .car .vd-play');
        ok(/^Ver el vídeo \(1:18/.test(b.getAttribute('aria-label')), 'su nombre');
        b.click();
        const v = await hasta(() => q('#movil .car .vd-ver video.vd-v'), 3000, 'el vídeo');
        ok(v.controls && v.preload === 'metadata' && v.getAttribute('src').includes(ghRef(1).ruta), 'el vídeo');
        const ce = q('#movil .vd-cerrar').getBoundingClientRect(); ok(ce.width >= 44 && ce.height >= 44, '«Volver a la portada» de menos de 44 px');
        q('#movil .vd-cerrar').click();
        await hasta(() => q('#movil .car .vd-play') && !q('#movil video.vd-v'), 3000, '«Volver a la portada»');
      });
    });
  });

  prueba('GH12', '«Avisos» dice cuando el servidor no pudo borrar los vídeos viejos (D-603): cuenta como aviso, con el paso, lo que queda y cuándo se intenta otra vez; lo que sí borró no avisa', async () => {
    await tablero([pub(1)]);
    const A = M._in.nubeAlmacen, es = W.NubeNucleo.esAviso, hora = new Date(M._in.ahora()).toISOString();
    const filas = [{ id: 9301, hora, tipo: 'videos_fallo', detalle: { paso: 'almacen', pendientes: 12 } }, { id: 9302, hora, tipo: 'videos_fallo', detalle: { paso: 'lista' } }];
    ok(filas.every(es), 'el núcleo no lo cuenta como aviso');
    ok(!es({ tipo: 'videos_borrados', detalle: { mes: '2026-10' } }), 'lo borrado cuenta como aviso');
    try {
      await A.ponerAvisos(filas); await M.nube._releerAvisos();
      M._in.NUBE.activa = true; await M.personal.abrir(); await espera(200);
      const g = await ppNube(), t = g ? g.textContent : '';
      ok(t.includes('No se borraron los vídeos viejos de los reels') && t.includes('el almacén no los borró · 12 sin borrar · se intenta otra vez mañana a las 04:00'), 'el almacén: ' + t.slice(0, 300));
      ok(t.includes('no pude leer qué borrar · se intenta otra vez mañana a las 04:00'), 'la lista');
    } finally { await nbLimpiar(); if (M.personal) M.personal.cerrar(); }
  });

  prueba('GH13', 'Lo que ve el cliente y el teclado (D-601, revisión): en la «Vista cliente» de verdad (su ventana como Instagram) el ▶ en la portada y el vídeo con ella de póster; con el foco en el vídeo, Esc vuelve a la portada sin cerrar y las flechas son del vídeo; una Publicada sin vídeo, sin fila; quitar deja el foco en «Subir vídeo»; sin botones, el foco en la fila; recargar a mitad de una subida pregunta', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Reel')]);
    await poner('r1', [await foto('portada-gh13.jpg', 1080, 1920)]);
    await conServidorFalso({}, async SF => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner'); await M.flush();
      q('.clientToggle').click(); await espera(60);
      try {
        celda('r1').click();
        const b = await hasta(() => q('.detail[data-dlg="ig"] .igmedia .vd-play[data-vd="ver"]'), 3000, 'el ▶ en su ventana de «Vista cliente»');
        await hasta(() => { const i = q('.detail .igmedia img.igimg'); return i && i.complete && i.naturalWidth; }, 4000, 'la portada');
        b.click();
        const v = await hasta(() => q('.detail .igmedia .vd-ver video.vd-v'), 3000, 'el vídeo');
        ok(/^blob:/.test(v.poster), 'sin la portada de póster: ' + v.poster.slice(0, 12));
        const fl = W.document.activeElement === v; ok(fl, 'el foco no fue al vídeo');
        const ar = new W.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }); v.dispatchEvent(ar);
        ok(!ar.defaultPrevented && q('.detail video.vd-v') === v, 'las flechas, con el foco en el vídeo, no son del vídeo');
        const es = new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); v.dispatchEvent(es); await espera(30);
        ok(es.defaultPrevented && !q('.detail video.vd-v') && !dialogo().hidden && dialogo().dataset.dlg === 'ig', 'Esc con el foco en el vídeo: no volvió a la portada o cerró la ventana');
        ok(W.document.activeElement === q('.detail .igmedia .vd-play'), 'el foco no volvió al ▶');
        M._in.closeDetail && M._in.closeDetail();
      } finally { if (M._in.root().classList.contains('client')) { q('.clientToggle').click(); await espera(60); } }
      // a Publicada without a video: no row (nothing to do); with one, its row (apagada)
      M.setEstado('r2', 'publicado'); await M.flush(); M._in.openDetail('r2', 0); await espera(30);
      ok(!q('.detail .vd-fila'), 'una Publicada sin vídeo con la fila');
      // «Quitar vídeo»: the window redraws; the focus, on «Subir vídeo»
      M._in.openDetail('r1', 0); const qb = await hasta(() => q('.detail .vd-fila [data-vd="quitar"]'), 3000, '«Quitar vídeo»');
      qb.focus(); qb.click(); await espera(60);
      ok(W.document.activeElement === q('.detail .vd-fila [data-vd="subir"]'), 'tras quitar, el foco no está en «Subir vídeo»: ' + (W.document.activeElement && W.document.activeElement.outerHTML.slice(0, 80)));
      // preparing has «Cancelar» since D-616: the focus goes to it; no buttons (finishing): the focus on the row, not outside the dialog
      const L = M.video._test.SUBIDAS; q('.detail .vd-fila [data-vd="subir"]').focus();
      L.set('r1', { estado: 'prepara', enviado: 0, peso: 1000, nombre: 'Reel 1.1' });
      M.video._test.pintarFila('r1'); await espera(20);
      ok(W.document.activeElement === q('.detail .vd-fila [data-vd="cancelar"]'), 'preparando, el foco no está en «Cancelar»');
      L.set('r1', { estado: 'apunta', enviado: 1000, peso: 1000, nombre: 'Reel 1.1' });
      M.video._test.pintarFila('r1'); await espera(20);
      ok(W.document.activeElement === q('.detail .vd-fila'), 'terminando, el foco salió de la fila');
      // a reload with an upload half-way asks first; without one, it doesn't
      L.set('r1', { estado: 'sube', enviado: 500, peso: 1000, nombre: 'Reel 1.1' });
      const bu = new W.Event('beforeunload', { cancelable: true }); W.dispatchEvent(bu); ok(bu.defaultPrevented, 'recargar a mitad de una subida no pregunta');
      L.clear(); const bu2 = new W.Event('beforeunload', { cancelable: true }); W.dispatchEvent(bu2);
      ok(!bu2.defaultPrevented || (M.libre && M.libre.abierto && M.libre.abierto()), 'sin subida, pregunta igual');
      M._in.closeDetail && M._in.closeDetail();
    });
  });

  prueba('GH14', 'Lo que la revisión vio al subir (D-600, revisión): sin dónde guardar, falla a la primera; sin red al pedir el token, espera y sigue; una subida que el servidor olvida se rehace como mucho dos veces y, si ya estaba entera, se apunta; lo que otra ventana ya puso sale de «se pone…»; una referencia vieja mira su registro antes de ponerse; sin la Mesa al día, no se pone', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Reel')]);
    const T = () => M.video._test, est = id => (T().SUBIDAS.get(id) || {}).estado, cuenta = (SF, m) => SF.S.reqs.filter(x => x === m).length;
    const aviso = async (re, que) => { await hasta(() => qa('.toasts .toast').some(t => re.test(t.textContent)), 3000, que); };
    M._in.openDetail('r1', 0);
    // sin dónde guardar (crear da 404): no insiste
    await conServidorFalso({ crear404: true }, async SF => {
      await hasta(() => vdFila(), 3000, 'la fila');
      ok(await M.video.subir('r1', mp4Archivo()), 'no empezó');
      await hasta(() => est('r1') === 'fallo', 3000, 'que falle');
      igual(cuenta(SF, 'POST'), 1, 'insistió sin dónde guardar');
      ok(/no tiene dónde guardar/.test(vdFila().textContent), 'lo que dice: ' + vdFila().textContent);
    });
    // sin red al pedir el token (al crear y a mitad): espera y sigue
    await conServidorFalso({ tokenRed: [1, 3], trozo: 1000 }, async SF => {
      ok(await M.video.subir('r1', mp4Archivo({ n: 3000 })), 'no empezó');
      await hasta(() => slot('r1').video, 8000, 'que acabe');
      igual([cuenta(SF, 'POST'), SF.F.ins.length], [1, 1], 'una subida y un registro');
      ok(SF.F.tk >= 4, 'no volvió a pedir el token');
    });
    // el servidor olvida la subida en cada parte: dos veces otra vez desde el principio y después falla (no sin fin)
    await conServidorFalso({ patch404: true }, async SF => {
      ok(await M.video.subir('r1', mp4Archivo()), 'no empezó');
      await hasta(() => est('r1') === 'fallo', 5000, 'que falle');
      igual([cuenta(SF, 'POST'), cuenta(SF, 'PATCH')], [3, 3], 'las veces que la rehízo');
      ok(/caducó/.test(vdFila().textContent), 'lo que dice: ' + vdFila().textContent);
    });
    // la última parte llegó pero su respuesta no, y el servidor ya no la conoce: rehecha, «ya existe», está entera → se apunta
    const f4 = mp4Archivo({ n: 2600, dur: 4000 }), n4 = Math.ceil((await M.video.preparar(f4)).peso / 1000);
    await conServidorFalso({ trozo: 1000, pierde: [n4], headCaduca: true, existeTrasAcabar: true }, async SF => {
      ok(await M.video.subir('r1', f4), 'no empezó');
      await hasta(() => slot('r1').video && slot('r1').video.duracion === 4, 8000, 'que la dé por subida');
      igual([cuenta(SF, 'POST'), cuenta(SF, 'HEAD'), SF.F.ins.length, SF.S.offset === SF.S.largo], [2, 1, 1, true], 'rehecha una vez, entera y apuntada');
    });
    await conServidorFalso({}, async SF => {
      const key = M.status().key, viejo = Date.now() - 10 * 60000, r1 = ghRef(1, { ruta: `${CLIENTE}/r1/vgh14a.mp4` }), r2 = ghRef(2, { ruta: `${CLIENTE}/r2/vgh14b.mp4` });
      // lo que otra ventana ya puso: fuera de «se pone…» (también al oírlo por el canal)
      T().SUBIDAS.set('r2', { slot: 'r2', estado: 'pendiente', ruta: r2.ruta });
      T().pendEscribir([{ key, slot: 'r2', nombre: 'Reel 2', mes: MES, ref: r2, at: Date.now() }]);
      igual(T().limpiarHechas(), 0, 'quitó una que aún espera');
      T().pendEscribir([]);
      const bc = new W.BroadcastChannel('mesa-video'); try { bc.postMessage({ t: 'pend' }); } finally { setTimeout(() => bc.close(), 500); }
      await hasta(() => !T().SUBIDAS.has('r2'), 3000, 'que deje «se pone…» al oír que otra la puso');
      // una referencia vieja: su registro, antes de ponerla; quitado vuelve; si ya se borró, se dice y no se pone
      SF.F.reg.push({ ruta: r1.ruta, cliente_id: CLIENTE, pub: 'r1', mes: MES, peso: r1.peso, subido: new Date(viejo).toISOString(), quitado: new Date().toISOString(), borrado: null });
      T().pendEscribir([{ key, slot: 'r1', nombre: 'Reel 1', mes: MES, ref: r1, at: viejo }]);
      igual(T().aplicar(), 0, 'puso una vieja sin mirar su registro');
      await hasta(() => slot('r1').video && slot('r1').video.ruta === r1.ruta, 3000, 'que la ponga tras mirar');
      ok(SF.F.upd.some(([r, c]) => r === r1.ruta && c.quitado === null), 'no la sacó de «quitado»');
      SF.F.reg.push({ ruta: r2.ruta, cliente_id: CLIENTE, pub: 'r2', mes: MES, peso: r2.peso, subido: new Date(viejo).toISOString(), quitado: new Date(viejo).toISOString(), borrado: new Date().toISOString() });
      T().pendEscribir([{ key, slot: 'r2', nombre: 'Reel 2', mes: MES, ref: r2, at: viejo }]);
      T().aplicar();
      await aviso(/ya no está en el servidor/, 'el aviso de una que ya no está');
      await hasta(() => !M.video.pendientes().length, 3000, 'que la quite');
      ok(!slot('r2').video, 'puso una que ya no está');
      // sin la Mesa al día (importando, bajando…), no se pone
      const V = M._in.video, p0 = V.puede, r3 = ghRef(2, { ruta: `${CLIENTE}/r2/vgh14c.mp4` });
      T().pendEscribir([{ key, slot: 'r2', nombre: 'Reel 2', mes: MES, ref: r3, at: Date.now() }]);
      V.puede = () => false;
      try { igual(T().aplicar(), 0, 'puso una sin la Mesa al día'); ok(!slot('r2').video && M.video.pendientes().length === 1, 'la puso o la quitó'); }
      finally { V.puede = p0; }
      T().aplicar(); await hasta(() => slot('r2').video && slot('r2').video.ruta === r3.ruta, 3000, 'con la Mesa al día, no la puso');
    });
  });
  prueba('GH15', 'Lo que vio la segunda ronda (D-600, D-601): el foco sigue en la fila sin botones de un redibujo al siguiente; una ventana que mira no pregunta al recargar; del mismo reel gana la referencia más nueva aunque la vieja espere su registro; un registro que no se ve no tira la referencia (solo lo borrado); firmar, una petición a la vez y un fallo no en cada dibujo; el ▶ con el mes de su tablero', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Reel')]);
    const T = () => M.video._test, D = W.document;
    try {
      await conServidorFalso({}, async SF => {
        // el foco: de «Preparando…» a «Terminando…» (ninguna con botones), en la fila; al fallar, en sus botones
        M._in.openDetail('r1', 0); (await hasta(() => vdFila() && vdFila().querySelector('[data-vd="subir"]'), 3000, '«Subir vídeo»')).focus();
        const u = { slot: 'r1', estado: 'prepara', peso: 1000, enviado: 0, nombre: 'Reel 1' }; T().SUBIDAS.set('r1', u);
        // since D-616 «Preparando…» has «Cancelar»: the focus on it; from there to «Terminando…» (no buttons) and one more redraw, on the row
        T().pintarFila('r1'); await espera(20); ok(D.activeElement === vdFila().querySelector('[data-vd="cancelar"]'), 'preparando, el foco no está en «Cancelar»');
        u.estado = 'apunta'; T().pintarFila('r1'); await espera(20); ok(D.activeElement === vdFila(), 'de preparando a terminando, el foco se fue a ' + (D.activeElement && D.activeElement.tagName));
        T().pintarFila('r1'); await espera(20); ok(D.activeElement === vdFila(), 'de un redibujo sin botones al siguiente, el foco se fue a ' + (D.activeElement && D.activeElement.tagName));
        u.estado = 'fallo'; u.error = 'de prueba'; T().pintarFila('r1'); await espera(20);
        ok(vdFila().contains(D.activeElement) && D.activeElement.tagName === 'BUTTON', 'al fallar, el foco fuera de sus botones');
        // una ventana que mira (sus recargas las lanza la Mesa): no pregunta
        u.estado = 'sube'; u.enviado = 500;
        const bu = () => { const e = new W.Event('beforeunload', { cancelable: true }); W.dispatchEvent(e); return e.defaultPrevented; };
        ok(bu(), 'con el turno, recargar a mitad no pregunta');
        await vvOtra(); ok(!bu(), 'mirando, recargar a mitad de una subida pregunta (frena «Usar aquí» y la nube)'); await vvUsar();
        T().SUBIDAS.delete('r1'); T().pintarFila('r1');
        // del mismo reel, la más nueva: la vieja que espera su registro no se pone encima después
        const key = M.status().key, viejo = Date.now() - 10 * 60000;
        const ra = ghRef(1, { ruta: `${CLIENTE}/r1/vgh15a.mp4` }), rb = ghRef(1, { ruta: `${CLIENTE}/r1/vgh15b.mp4` }), rc = ghRef(2, { ruta: `${CLIENTE}/r2/vgh15c.mp4` });
        SF.F.reg.push({ ruta: ra.ruta, cliente_id: CLIENTE, pub: 'r1', mes: MES, peso: ra.peso, subido: new Date(viejo).toISOString(), quitado: null, borrado: null });
        T().pendEscribir([{ key, slot: 'r1', nombre: 'Reel 1', mes: MES, ref: ra, at: viejo }, { key, slot: 'r1', nombre: 'Reel 1', mes: MES, ref: rb, at: Date.now() }]);
        igual(T().aplicar(), 1, 'no puso la más nueva');
        igual(M.video.pendientes().length, 0, 'la de antes sigue esperando');
        await espera(300); igual(slot('r1').video.ruta, rb.ruta, 'la de antes se puso encima');
        // un registro que no se ve (sin permiso, otra sesión) no es «borrado»: se pone
        T().pendEscribir([{ key, slot: 'r2', nombre: 'Reel 2', mes: MES, ref: rc, at: viejo }]);
        T().aplicar(); await hasta(() => slot('r2').video && slot('r2').video.ruta === rc.ruta, 3000, 'un registro que no se ve tiró la referencia');
        // firmar: tres dibujos, una petición; si falla, no otra en cada dibujo
        const d = D.createElement('div'); d.innerHTML = `<button class="vd-play" data-ruta="${CLIENTE}/r1/vgh15d.mp4"></button>`;
        const f0 = SF.F.firmas.length; M.video.pintar(d); M.video.pintar(d); M.video.pintar(d);
        await espera(50); igual(SF.F.firmas.length - f0, 1, 'tres dibujos, las firmas');
        const fs0 = SF.api.firmarSesion; SF.api.firmarSesion = async (b, r) => { SF.F.firmas.push(r); throw Object.assign(new Error('no'), { status: 500 }); };
        try {
          d.innerHTML = `<button class="vd-play" data-ruta="${CLIENTE}/r1/vgh15e.mp4"></button>`;
          const f1 = SF.F.firmas.length; M.video.pintar(d); await espera(30); M.video.pintar(d); await espera(30);
          igual(SF.F.firmas.length - f1, 1, 'tras fallar, otra firma en cada dibujo');
        } finally { SF.api.firmarSesion = fs0; }
        // el ▶ con el mes de su tablero (la ventana como Instagram de otro tablero)
        const s0 = { ...slot('r1'), date: null, video: ghRef(1) };
        ok(M.video.escena(s0, { month: M.board().month }) !== '', 'con el mes de su tablero, sin ▶');
        igual(M.video.escena(s0, { month: '2020-01' }), '', 'con un tablero de un mes que ya no guarda vídeos, el ▶');
      });
    } finally { if (M._in.mira) await vvUsar(); }
  });
  // ---- /mesa-70 · lote 8 ----

  // ---- mesa-70 · lote 9 ----
  // el vídeo de un reel desde el iPhone (D-605): su operación (videoPoner, en su cola mesa-movil-ops9) con sus reglas en el núcleo; la
  // fila «Vídeo» de su página y su hoja; la misma subida de video.js, que sigue al volver de segundo plano
  const giRef = (n, o = {}) => ({ ruta: `${CLIENTE}/r${n}/vgi${n}a.mp4`, peso: 2345678, tipo: 'video/mp4', duracion: 12.5, ancho: 1080, alto: 1920, ...o });
  const giCola = k => JSON.parse(W.localStorage.getItem(k) || '[]');
  const giVideo = async (key, id) => ((await M._in.idbGet('boards', key)).slots.find(s => s.id === id) || {}).video || null;
  // el archivo elegido en el selector del iPhone (el de verdad no se abre sin ventana): sus archivos y su «change»
  const giElegir = file => { const i = W.document.querySelector('.mv-vd-in'); ok(i, 'sin el selector de archivos'); const dt = new W.DataTransfer(); dt.items.add(file); i.files = dt.files; i.dispatchEvent(new W.Event('change')); };
  const giFila = () => W.document.querySelector('#movil .campo.mv-vd');

  prueba('GI1', 'El vídeo de un reel desde el iPhone, en el núcleo (D-605): su operación con lo visto (videoPoner); el mismo, ya hecho; otro sobre uno que no vio, un choque; quitarlo; ni a una Foto, ni una referencia mal hecha, ni a un reel de un mes que ya no guarda vídeos (quitarlo, sí), ni en una Publicada; la vista dice dónde puede ir', async () => {
    const key = await tableroMovil();   // r4, un Reel sin vídeo; r1, una Foto aprobada
    await poner('r4', [await foto('gi1.jpg', 1080, 1920)]); await M.flush();
    await enMovil(async () => {
      const MV = M._in.movil, op = (slot, valor, visto, o = {}) => MV.aplicar({ key, slot, campo: 'videoPoner', valor, visto, ...o }), F = r => M._in.video.fila(r);
      MV.turno(true);
      try {
        await MV.mirar(key);
        const V = MV.vista();
        igual([V.posts.find(p => p.id === 'r4').videoVale, V.posts.find(p => p.id === 'r1').videoVale], [true, false], 'la vista no dice dónde puede ir un vídeo');
        igual((await MV.valor({ key, slot: 'r4', campo: 'videoPoner' })).v, null, 'lo visto, sin vídeo');
        let r = await op('r4', giRef(4), null); ok(r && r.ok && !r.ya, 'no se puso: ' + json(r));
        igual(await giVideo(key, 'r4'), F(giRef(4)), 'su referencia en el tablero');
        igual((await MV.valor({ key, slot: 'r4', campo: 'videoPoner' })).v, F(giRef(4)), 'lo visto, con él');
        r = await op('r4', giRef(4), null); ok(r && r.ok && r.ya, 'el mismo vídeo otra vez no es «ya hecho»: ' + json(r));
        r = await op('r4', giRef(4, { ruta: `${CLIENTE}/r4/vgi4b.mp4` }), null); ok(r && r.choque, 'otro sobre uno que no vio, sin choque: ' + json(r));
        igual((await giVideo(key, 'r4')).ruta, giRef(4).ruta, 'el choque escribió');
        r = await op('r4', null, F(giRef(4))); ok(r && r.ok, 'no se quitó: ' + json(r));
        igual(await giVideo(key, 'r4'), null, 'sigue con su vídeo');
        r = await op('r1', giRef(1), null); ok(r && /ya no es un reel/.test(r.error || ''), 'a una Foto: ' + json(r));
        r = await op('r4', giRef(4, { ruta: 'Mal/x.mp4' }), null); ok(r && /no vale/.test(r.error || ''), 'una referencia mal hecha: ' + json(r));
        // su mes ya no se guarda (el 1 de enero se borran los de noviembre): ponerlo no; quitarlo, sí
        r = await op('r4', giRef(4), null); ok(r && r.ok, 'otra vez: ' + json(r));
        relojEn('2027-01-02T10:00:00+01:00');
        await MV.mirar(key);
        igual(MV.vista().posts.find(p => p.id === 'r4').videoVale, false, 'pasado su mes, la vista dice que puede ir');
        r = await op('r4', giRef(4, { ruta: `${CLIENTE}/r4/vgi4c.mp4` }), F(giRef(4))); ok(r && /ya no guarda vídeos/.test(r.error || ''), 'pasado su mes: ' + json(r));
        r = await op('r4', null, F(giRef(4))); ok(r && r.ok, 'quitarlo pasado su mes: ' + json(r));
        relojVuelve();
        // una Publicada no cambia de vídeo (D-599)
        await MV.mirar(key);
        r = await op('r4', giRef(4), null); ok(r && r.ok, 'y otra: ' + json(r));
        const e = await MV.operar({ key, slot: 'r4', campo: 'estado', valor: { v: 'publicado' } }); ok(e && e.ok, 'no se publicó: ' + json(e));
        r = await op('r4', null, F(giRef(4))); ok(r && /Ya está publicada: no se cambia su vídeo/.test(r.error || ''), 'una Publicada: ' + json(r));
        igual((await giVideo(key, 'r4')).ruta, giRef(4).ruta, 'la Publicada perdió su vídeo');
      } finally { MV.turno(false); relojVuelve(); }
    });
  });

  prueba('GI2', 'Un vídeo del iPhone que lleva rato en «sin subir» mira antes su registro (D-605, como el pendiente del Mac, D-600): si el servidor ya lo borró, no se pone y lo dice; si estaba «quitado», vuelve y se pone; uno reciente no lo mira', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
      await conServidorFalso({}, async SF => {
        const MV = M._in.movil, viejo = Date.now() - 10 * 60000, rb = giRef(4, { ruta: `${CLIENTE}/r4/vgi2b.mp4` }), rq = giRef(4, { ruta: `${CLIENTE}/r4/vgi2q.mp4` });
        SF.F.reg.push({ ruta: rb.ruta, borrado: new W.Date().toISOString(), quitado: null }, { ruta: rq.ruta, borrado: null, quitado: new W.Date().toISOString() });
        MV.turno(true);
        try {
          let r = await MV.aplicar({ key, slot: 'r4', campo: 'videoPoner', valor: rb, visto: null, at: viejo });
          ok(r && /ya no está en el servidor/.test(r.error || ''), 'uno borrado: ' + json(r));
          igual(await giVideo(key, 'r4'), null, 'se puso uno borrado');
          r = await MV.aplicar({ key, slot: 'r4', campo: 'videoPoner', valor: rq, visto: null, at: viejo });
          ok(r && r.ok, 'uno quitado no se puso: ' + json(r));
          igual(SF.F.upd.find(x => x[0] === rq.ruta), [rq.ruta, { quitado: null }], 'el quitado no volvió');
          const n0 = SF.F.upd.length;
          r = await MV.aplicar({ key, slot: 'r4', campo: 'videoPoner', valor: null, visto: M._in.video.fila(rq), at: viejo });
          ok(r && r.ok, 'quitar: ' + json(r)); igual(SF.F.upd.length, n0, 'quitarlo miró el registro');
          r = await MV.aplicar({ key, slot: 'r4', campo: 'videoPoner', valor: rb, visto: null, at: Date.now() });
          ok(r && r.ok, 'uno reciente miró su registro: ' + json(r));
          // sin poder verlo (sin red): no se pone a ciegas, espera (un error pasajero, «no se pudo…»)
          const rn = giRef(4, { ruta: `${CLIENTE}/r4/vgi2n.mp4` }), leer0 = SF.api.leer;
          SF.api.leer = async () => { throw new TypeError('Failed to fetch'); };
          r = await MV.aplicar({ key, slot: 'r4', campo: 'videoPoner', valor: rn, visto: M._in.video.fila(rb), at: viejo });
          SF.api.leer = leer0;
          ok(r && /^no se pudo/.test(r.error || ''), 'sin poder ver su registro, se puso: ' + json(r));
          igual((await giVideo(key, 'r4')).ruta, rb.ruta, 'sin poder ver su registro, cambió el vídeo');
          // una que sus reglas rechazan (una Publicada) no mira ni revive su registro
          const rp = giRef(4, { ruta: `${CLIENTE}/r4/vgi2p.mp4` });
          SF.F.reg.push({ ruta: rp.ruta, borrado: null, quitado: new W.Date().toISOString() });
          const e = await MV.operar({ key, slot: 'r4', campo: 'estado', valor: { v: 'publicado' } }); ok(e && e.ok, 'no se publicó: ' + json(e));
          const n1 = SF.F.upd.length;
          r = await MV.aplicar({ key, slot: 'r4', campo: 'videoPoner', valor: rp, visto: M._in.video.fila(rb), at: viejo });
          ok(r && /Ya está publicada/.test(r.error || ''), 'una Publicada: ' + json(r));
          igual(SF.F.upd.length, n1, 'una rechazada revivió su registro');
        } finally { MV.turno(false); }
      });
    });
  });

  prueba('GI3', 'Subir el vídeo desde la página del reel en el iPhone (D-605): la fila «Vídeo», tras el estado, abre su hoja con «Subir vídeo»; la misma subida del Mac (video.js) y, al acabar, su operación, que pone el vídeo en el reel, sube a la nube y deja el ▶ y la fila con él; «Quitar vídeo» con «Deshacer»; una Foto no tiene fila', async () => {
    const key = await tableroMovil();
    await poner('r4', [await foto('gi3.jpg', 1080, 1920)]); await M.flush();
    try {
      await enMovilPagina(async () => {
        await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
        const C = await nubeCara(key);
        try {
          await conServidorFalso({ trozo: 1000 }, async SF => {
            await irMovil(`#pub/${key}/r1`, '#movil [data-a="estado"]'); ok(!giFila(), 'una Foto con la fila del vídeo');
            await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd');
            ok(/Vídeo\s*Sin vídeo/.test(mvTxt(giFila())), 'la fila: ' + mvTxt(giFila()));
            ok(giFila().previousElementSibling && giFila().previousElementSibling.matches('[data-a="estado"]'), 'la fila no va tras el estado');
            clicCara('#movil .campo.mv-vd'); const h = await hojaCara('[data-vh="subir"]', 'la hoja del vídeo');
            ok(/MP4 o MOV, hasta 500 MB/.test(h.textContent) && /Subir vídeo/.test(h.textContent), 'la hoja: ' + h.textContent);
            clicCara('#movil .hoja [data-vh="subir"]'); await espera(60);
            ok(!W.document.querySelector('#movil .hoja.on'), 'la hoja sigue abierta tras elegir');
            const file = new W.File([mp4Hecho({ n: 4800 }).bytes], 'reel gi3.mp4', { type: 'video/mp4' });
            giElegir(file);
            await hasta(() => giVideo(key, 'r4'), 12000, 'el vídeo en el reel');
            const v = await giVideo(key, 'r4');
            igual(SF.F.ins.length, 1, 'el registro'); igual(SF.F.ins[0][1][0].ruta, v.ruta, 'la referencia no es la del registro');
            ok(v.ruta.startsWith(`${CLIENTE}/r4/`) && v.duracion === 78.4, 'su referencia: ' + json(v));
            await hasta(() => /guardado/i.test(avisoCara()), 8000, 'el aviso de guardado');
            await hasta(() => W.document.querySelector('#movil .car .vd-play') && /1:18/.test(mvTxt(giFila() || W.document.body)), 6000, 'el ▶ y la fila con el vídeo');
            igual(['', '2', '3', '4', '5', '6', '7', '8', '9'].map(n => giCola('mesa-movil-ops' + n).length), [0, 0, 0, 0, 0, 0, 0, 0, 0], 'quedó algo en la cola');
            const arriba = C.sv.reg.get('boards|' + key);
            ok(arriba && (arriba.valor.slots.find(s => s.id === 'r4').video || {}).ruta === v.ruta, 'no subió a la nube');
            // quitarlo, con «Deshacer»
            await hasta(() => giFila() && giFila().dataset.vdCara === 'video' && !giFila().disabled, 6000, 'la fila con su vídeo (no «guardando»)');
            clicCara('#movil .campo.mv-vd'); const h2 = await hojaCara('[data-vh="quitar"]', 'la hoja con el vídeo');
            ok(/Cambiar vídeo/.test(h2.textContent) && /1:18/.test(h2.textContent), 'la hoja con el vídeo: ' + h2.textContent);
            clicCara('#movil .hoja [data-vh="quitar"]');
            await hasta(async () => !(await giVideo(key, 'r4')), 8000, 'quitado');
            await hasta(() => W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, '«Deshacer»');
            ok(/Vídeo quitado/.test(avisoCara()), 'el aviso: ' + avisoCara());
            W.document.querySelector('#movil .toast.on .mv-tacc').click();
            await hasta(async () => ((await giVideo(key, 'r4')) || {}).ruta === v.ruta, 8000, '«Deshacer»');
          });
        } finally { await C.fin(); }
      });
    } finally { W.localStorage.removeItem('mesa-movil-ops9'); }
  });

  prueba('GI4', 'La subida en la fila y la hoja del iPhone (D-605): «Subiendo · N %» con su barra al día en su sitio, sin redibujar la página; la hoja sigue a la subida con «Cancelar la subida»; cancelar quita lo subido y no deja registro ni operación; en HEVC pregunta sola («Subir igualmente»); si falla, lo dice y su hoja trae «Reintentar»', async () => {
    const key = await tableroMovil();
    await poner('r4', [await foto('gi4.jpg', 1080, 1920)]); await M.flush();
    try {
      await enMovilPagina(async () => {
        await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
        const C = await nubeCara(key);
        try {
          await conServidorFalso({ trozo: 600, lento: 150 }, async SF => {
            await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd');
            clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]');
            giElegir(new W.File([mp4Hecho({ n: 9000 }).bytes], 'gi4.mp4', { type: 'video/mp4' }));
            await hasta(() => giFila() && giFila().dataset.vdCara === 'sube', 4000, '«Subiendo»');
            const f0 = giFila(), main0 = W.document.querySelector('#movil main');
            ok(/Subiendo · \d+ %/.test(mvTxt(f0)) && /de \S+ MB/.test(mvTxt(f0)) && f0.querySelector('.mv-vd-barra i'), 'la fila subiendo: ' + mvTxt(f0));
            const pc0 = parseFloat(f0.querySelector('.mv-vd-barra i').style.width) || 0;
            await hasta(() => (parseFloat(f0.querySelector('.mv-vd-barra i').style.width) || 0) > pc0, 5000, 'la barra no avanza');
            ok(giFila() === f0 && W.document.querySelector('#movil main') === main0, 'redibujó la página para el porcentaje');
            clicCara('#movil .campo.mv-vd'); const h = await hojaCara('[data-vh="cancelar"]', 'la hoja subiendo');
            ok(/Subiendo el vídeo/.test(h.textContent) && /Cancelar la subida/.test(h.textContent) && /Cerrar/.test(h.textContent), 'la hoja subiendo: ' + h.textContent);
            const ex0 = h.querySelector('[data-vh-ex]').textContent;
            await hasta(() => h.querySelector('[data-vh-ex]').textContent !== ex0, 5000, 'la hoja no sigue a la subida');
            clicCara('#movil .hoja [data-vh="cancelar"]');
            await hasta(() => giFila() && giFila().dataset.vdCara === 'nada', 4000, 'cancelar');
            await hasta(() => SF.S.borrado === 1, 3000, 'lo subido no se quitó del servidor');
            igual([SF.F.ins.length, giCola('mesa-movil-ops9').length], [0, 0], 'cancelar dejó registro u operación');
          });
          await conServidorFalso({ trozo: 2000 }, async SF => {   // en HEVC, la pregunta sale sola
            clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]');
            giElegir(new W.File([mp4Hecho({ fcc: 'hvc1' }).bytes], 'gi4h.mp4', { type: 'video/mp4' }));
            const h = await hojaCara('[data-vh="igual"]', 'la pregunta de HEVC');
            ok(/En HEVC/.test(h.textContent) && /Windows y Android/.test(h.textContent), 'la pregunta: ' + h.textContent);
            igual(SF.S.reqs.length, 0, 'subió antes de contestar');
            clicCara('#movil .hoja [data-vh="igual"]');
            await hasta(() => giVideo(key, 'r4'), 12000, 'subido tras «Subir igualmente»');
            await hasta(() => !M.movil._ST.guardando && giFila() && giFila().dataset.vdCara === 'video', 8000, 'acabar de guardar');
          });
          await conServidorFalso({ crear404: true }, async () => {   // falla: lo dice; su hoja, «Reintentar»
            clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja con vídeo'); clicCara('#movil .hoja [data-vh="subir"]');
            giElegir(new W.File([mp4Hecho().bytes], 'gi4f.mp4', { type: 'video/mp4' }));
            await hasta(() => /No se pudo subir el vídeo de/.test(avisoCara()), 6000, 'el aviso del fallo');
            await hasta(() => giFila() && giFila().dataset.vdCara === 'fallo', 3000, 'la fila del fallo: ' + ((giFila() || {}).dataset || {}).vdCara + ' · ' + json(M.video.estado('r4')));
            ok(/No se pudo subir/.test(mvTxt(giFila())), 'la fila: ' + mvTxt(giFila()));
            clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="reintentar"]', '«Reintentar»');
            clicCara('#movil .hoja [data-vh="cancelar"]'); await hasta(() => giFila() && giFila().dataset.vdCara === 'video', 3000, 'cancelar el fallo');
          });
        } finally { await C.fin(); }
      });
    } finally { W.localStorage.removeItem('mesa-movil-ops9'); }
  });

  prueba('GI5', 'Una subida que se va a segundo plano en el iPhone sigue al volver (D-605): una petición que salió antes de irse se deja y se pregunta por dónde iba; el archivo llega entero y su operación se pide; en el Mac (la red no se congela) no se corta', async () => {
    const vis = () => { let estado = 'visible'; Object.defineProperty(W.document, 'visibilityState', { configurable: true, get: () => estado }); return v => { estado = v; W.document.dispatchEvent(new W.Event('visibilitychange')); }; };
    const heads = SF => SF.S.reqs.filter(x => x === 'HEAD').length;
    // el Mac: irse y volver no corta lo que va
    await tablero([pub(1, 'Reel')]);
    let pon = vis();
    try {
      await conServidorFalso({ trozo: 1000, lento: 300 }, async SF => {
        M.video._test.T.vuelta = 100;
        ok(await M.video.subir('r1', new W.File([mp4Hecho({ n: 3000 }).bytes], 'gi5m.mp4', { type: 'video/mp4' })), 'no empezó en el Mac: ' + [...W.document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ') + ' · ' + json({ locked: M.status().locked, est: M.video.estado('r1') }));
        await hasta(() => SF.S.patch >= 1, 3000, 'mandando');
        pon('hidden'); await espera(200); pon('visible');
        await hasta(() => slot('r1').video, 15000, 'no acabó en el Mac');
        igual(heads(SF), 0, 'en el Mac, volver cortó una petición');
      });
    } finally { delete W.document.visibilityState; }
    // el iPhone
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
      pon = vis();
      try {
        await conServidorFalso({ trozo: 1000, lento: 400 }, async SF => {
          M.video._test.T.vuelta = 100;
          await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd');   // su página: el tablero abierto en el núcleo
          let puesto = null;
          const file = new W.File([mp4Hecho({ n: 4800 }).bytes], 'gi5.mp4', { type: 'video/mp4' });
          ok(await M.video.subir('r4', file, { key, visto: null, poner: async ref => { puesto = ref; } }), 'no empezó');
          await hasta(() => SF.S.patch >= 1, 3000, 'mandando');
          pon('hidden'); await espera(200); const h0 = heads(SF);
          pon('visible');
          await hasta(() => heads(SF) > h0, 3000, 'al volver no preguntó por dónde iba');
          await hasta(() => puesto, 15000, 'no acabó');
          const esperado = new Uint8Array(await (await M.video.preparar(file)).blob.arrayBuffer());
          ok(SF.subido().length === esperado.length && SF.subido().every((x, i) => x === esperado[i]), 'lo subido no es el archivo');
          igual(puesto.ruta, SF.F.ins[0][1][0].ruta, 'su operación no lleva su vídeo');
        });
      } finally { delete W.document.visibilityState; }
    });
  });

  prueba('GI6', 'El vídeo que no llega a la Mesa espera en su propia cola (D-605): sin red al acabar la subida, su operación queda en «sin subir» en mesa-movil-ops9, que una Mesa 5.00 no lee, con lo visto y su vídeo; no se pone sola', async () => {
    const key = await tableroMovil();
    await poner('r4', [await foto('gi6.jpg', 1080, 1920)]); await M.flush();
    try {
      await enMovilPagina(async () => {
        await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
        const C = await nubeCara(key);
        try {
          await conServidorFalso({ trozo: 2000, lento: 60 }, async SF => {
            await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd');
            clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]');
            giElegir(new W.File([mp4Hecho().bytes], 'gi6.mp4', { type: 'video/mp4' }));
            W.dispatchEvent(new W.Event('offline'));   // la red del iPhone se va mientras sube (la subida, con su red de mentira, acaba)
            await hasta(() => giCola('mesa-movil-ops9').length === 1, 8000, 'la operación en su cola');
            const op = giCola('mesa-movil-ops9')[0];
            igual([op.campo, op.slot, op.key, op.visto, op.estado], ['videoPoner', 'r4', key, null, 'quedo'], 'la operación');
            ok(M._in.video.ref(op.valor) && op.valor.ruta === SF.F.ins[0][1][0].ruta, 'su vídeo: ' + json(op.valor));
            ok(['', '2', '3', '4', '5', '6', '7', '8'].every(n => !giCola('mesa-movil-ops' + n).some(x => x.campo === 'videoPoner')), 'en una cola que lee una Mesa 5.00');
            await hasta(() => /sin subir/.test(avisoCara()), 3000, 'el aviso: ' + avisoCara());
            await espera(300);
            igual(await giVideo(key, 'r4'), null, 'se puso sin red');
          });
        } finally { W.dispatchEvent(new W.Event('online')); await C.fin(); }
      });
    } finally { W.localStorage.removeItem('mesa-movil-ops9'); }
  });
  prueba('GI7', 'Lo que vio la revisión en la cara (D-605): la hoja que sigue a la subida es la misma hasta «Terminando» (solo cambia su texto) y entonces ya no se cancela; cancelar en ese momento no pone el vídeo; releer no rehace la página por el porcentaje; «Cerrar» devuelve el foco a la fila; en HEVC la pregunta nombra el reel y espera a que no se escriba; tras un fallo, «Descartar» y el aviso en minúscula; con la hoja abierta de una ya publicada no se sube', async () => {
    const key = await tableroMovil();
    await poner('r4', [await foto('gi7.jpg', 1080, 1920)]); await M.flush();
    try {
      await enMovilPagina(async () => {
        await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
        await conServidorFalso({ trozo: 600, lento: 250, cae: [9] }, async SF => {
          const ins0 = SF.api.insertar; let suelta = null; SF.api.insertar = (t, f) => new Promise(r => { suelta = () => r(ins0(t, f)); });
          await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd');
          clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]');
          giElegir(new W.File([mp4Hecho({ n: 6000 }).bytes], 'gi7.mp4', { type: 'video/mp4' }));
          await hasta(() => giFila() && giFila().dataset.vdCara === 'sube', 4000, '«Subiendo»');
          await espera(800);   // la hoja de antes, fuera, y su repintado
          // releer no rehace la página (el porcentaje no está en su html), aunque haya avanzado
          const main0 = W.document.querySelector('#movil main'), f0 = giFila(), t0 = mvTxt(f0);
          await hasta(() => mvTxt(giFila()) !== t0, 3000, 'el porcentaje no avanza');
          M.movil.pintar(); await espera(250);
          ok(W.document.querySelector('#movil main') === main0 && giFila() === f0, 'releer rehizo la página durante la subida');
          // «Cerrar» devuelve el foco a la fila
          f0.focus(); clicCara('#movil .campo.mv-vd'); const h = await hojaCara('[data-vh="cancelar"]', 'la hoja subiendo');
          clicCara('#movil .hoja [data-vh="cerrar"]'); await espera(450);
          ok(W.document.activeElement && W.document.activeElement.matches('.campo.mv-vd'), '«Cerrar» no devolvió el foco a la fila: ' + (W.document.activeElement || {}).className + ' · ' + ((giFila() || {}).dataset || {}).vdCara);
          // la misma hoja hasta «Terminando» (también tras «Sin conexión»); entonces «Cancelar la subida», apagado
          clicCara('#movil .campo.mv-vd'); const h1 = await hojaCara('[data-vh="cancelar"]', 'la hoja otra vez');
          await hasta(() => M.video.estado('r4') && M.video.estado('r4').estado === 'apunta', 15000, '«Terminando»');
          await espera(80);
          ok(W.document.querySelector('#movil .hoja.on') === h1 && h1.isConnected, 'la hoja se rehízo entre «Subiendo» y «Terminando»');
          ok(/terminando la subida/.test(h1.querySelector('[data-vh-ex]').textContent) && h1.querySelector('[data-vh="cancelar"]').disabled, 'en «Terminando» se puede cancelar: ' + h1.textContent);
          ok(SF.S.patch >= 4, 'no se cortó la red a mitad');
          // cancelar en ese momento (por código: la hoja ya no deja): no se pone
          M.video.cancelar('r4'); suelta(); await espera(600);
          igual([await giVideo(key, 'r4'), giCola('mesa-movil-ops9').length], [null, 0], 'cancelada en «Terminando», se puso');
          ok(!/guardado/i.test(avisoCara()), 'cancelada en «Terminando», dijo «guardado»: ' + avisoCara());
          if (W.document.querySelector('#movil .hoja.on')) { W.document.querySelector('#movil .hoja.on').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(400); }
        });
        // HEVC: nombra el reel y no sale con un campo en uso
        await conServidorFalso({}, async () => {
          await hasta(() => giFila() && giFila().dataset.vdCara === 'nada', 4000, 'la fila sin vídeo');
          clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]'); await espera(450);
          const i = W.document.createElement('input'); W.document.querySelector('#movil main').appendChild(i); i.focus();
          giElegir(new W.File([mp4Hecho({ fcc: 'hvc1' }).bytes], 'gi7h.mp4', { type: 'video/mp4' }));
          await hasta(() => M.video.estado('r4') && M.video.estado('r4').estado === 'hevc', 4000, '«En HEVC»');
          await espera(700);
          ok(!W.document.querySelector('#movil .hoja.on'), 'la pregunta salió con un campo en uso');
          i.blur(); i.remove();
          const h = await hojaCara('[data-vh="igual"]', 'la pregunta al soltar el campo');
          ok(/Reel 1\.4 · puede no verse/.test(h.textContent), 'la pregunta no nombra el reel: ' + h.textContent);
          clicCara('#movil .hoja [data-vh="cancelar"]'); await espera(450);
        });
        // tras un fallo, «Descartar» y el aviso en minúscula
        await conServidorFalso({ crear404: true }, async () => {
          clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]'); await espera(450);
          giElegir(new W.File([mp4Hecho().bytes], 'gi7f.mp4', { type: 'video/mp4' }));
          await hasta(() => /No se pudo subir el vídeo de/.test(avisoCara()), 6000, 'el aviso del fallo');
          ok(/: el servidor no tiene dónde/.test(avisoCara()), 'el aviso, en mayúscula tras los dos puntos: ' + avisoCara());
          await hasta(() => giFila() && giFila().dataset.vdCara === 'fallo', 3000, 'la fila del fallo');
          giFila().focus(); clicCara('#movil .campo.mv-vd'); const h = await hojaCara('[data-vh="reintentar"]', '«Reintentar»');
          ok(/Descartar/.test(h.textContent) && !/Cancelar/.test(h.textContent), 'tras un fallo: ' + h.textContent);
          clicCara('#movil .hoja [data-vh="cancelar"]');
          await hasta(() => giFila() && giFila().dataset.vdCara === 'nada', 3000, '«Descartar»');
          await espera(500);
          ok(W.document.activeElement && W.document.activeElement.matches('.campo.mv-vd'), '«Descartar» no devolvió el foco a la fila (rehecha)');
        });
        // la hoja abierta de una que ya está publicada: no sube
        clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja');
        M.movil._L.vista.posts.find(p => p.id === 'r4').publicada = true;
        clicCara('#movil .hoja [data-vh="subir"]'); await espera(450);
        ok(/Ya está publicada: no se cambia su vídeo/.test(avisoCara()), 'subió en una publicada: ' + avisoCara());
        giElegir(new W.File([mp4Hecho().bytes], 'gi7p.mp4', { type: 'video/mp4' })); await espera(300);
        ok(!M.video.estado('r4'), 'el selector siguió abierto para una publicada');
      });
    } finally { W.localStorage.removeItem('mesa-movil-ops9'); }
  });

  prueba('GI8', 'El vídeo que el Mac sube sin poder ponerlo no pisa uno más nuevo (D-605): su referencia pendiente lleva lo que vio al empezar; si el reel cambió de vídeo mientras tanto (desde el iPhone), se queda ese y se dice; si no, se pone; una pendiente de la 5.00 (sin lo visto), como antes', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Reel')]);
    const key = M.status().key, F = r => M._in.video.fila(r), T = () => M.video._test;
    const ra = giRef(1, { ruta: `${CLIENTE}/r1/vgi8a.mp4` }), rb = giRef(1, { ruta: `${CLIENTE}/r1/vgi8b.mp4` }), rc = giRef(1, { ruta: `${CLIENTE}/r1/vgi8c.mp4` });
    ok(M._in.video.poner('r1', ra), 'poner'); await M.flush();
    await conServidorFalso({ trozo: 1000, lento: 150 }, async () => {
      // de verdad: sube con «a»; mientras, el reel pasa a «b» (lo que haría la operación del iPhone)
      ok(await M.video.subir('r1', new W.File([mp4Hecho({ n: 3000 }).bytes], 'gi8.mp4', { type: 'video/mp4' })), 'no empezó');
      await espera(200);
      ok(M._in.video.poner('r1', rb), 'el iPhone no pudo poner el suyo');
      await hasta(() => !M.video.estado('r1') || M.video.estado('r1').estado !== 'sube', 15000, 'no acabó');
      await espera(300);
      igual(slot('r1').video.ruta, rb.ruta, 'el del Mac pisó al del iPhone');
      ok([...W.document.querySelectorAll('.toast')].some(t => /cambió en otro sitio mientras se subía/.test(t.textContent)), 'no lo dijo');
      igual(T().pendLeer().length, 0, 'quedó en la lista pendiente');
      // sin cambios: se pone
      T().pendEscribir([{ key, slot: 'r1', nombre: 'Reel 1', mes: MES, ref: rc, at: Date.now(), antes: F(rb) }]); T().aplicar();
      igual(slot('r1').video.ruta, rc.ruta, 'sin cambios, no se puso');
      // una de la 5.00 (sin «antes»): se pone, como antes
      T().pendEscribir([{ key, slot: 'r1', nombre: 'Reel 1', mes: MES, ref: ra, at: Date.now() }]); T().aplicar();
      igual(slot('r1').video.ruta, ra.ruta, 'una pendiente sin lo visto no se puso');
    });
  });
  prueba('GI9', 'Una hoja que se va sola (D-605, segunda revisión: «no contesta» con «Ahora no») no pierde el repintado que llega mientras se va: la página no se queda guardando', async () => {
    const key = await tableroMovil(); await sinTareas();
    await enMovilPagina(async () => {
      const C = await nubeCara(key, { ceder: false }); C.sv.callar(true);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-10"]'); await espera(60); clicCara('#movil .hoja [data-a2="guardar"]');
        await hojaCara('[data-r="no"]', '«no contesta»');
        clicCara('#movil .hoja [data-r="no"]');
        await hasta(() => !M.movil._ST.guardando, 6000, 'que «Guardar» acabe');
        await espera(900);
        igual([...W.document.querySelectorAll('#movil main .mv-gira')].map(g => mvTxt(g.closest('button,.campo,.tarea') || g)), [], 'la página se quedó guardando tras «Ahora no»');
        const cola = JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]');
        ok(cola.length === 1 && cola[0].estado === 'quedo', 'la fecha no quedó en «sin subir»: ' + json(cola));
      } finally { await C.fin(); }
    });
    await sinTareas();
  });

  prueba('GI10', 'El vídeo que el Mac sube cuando el reel se queda sin vídeo mientras tanto (D-605, segunda revisión): no se pone y el aviso dice que se quitó en otro sitio, no «se queda el de allí»', async () => {
    await tablero([pub(1, 'Reel')]);
    const key = M.status().key, F = r => M._in.video.fila(r), T = () => M.video._test;
    const ra = giRef(1, { ruta: `${CLIENTE}/r1/vgi10a.mp4` }), rb = giRef(1, { ruta: `${CLIENTE}/r1/vgi10b.mp4` });
    ok(M._in.video.poner('r1', ra), 'poner'); ok(M._in.video.poner('r1', null), 'quitar'); await M.flush();
    W.document.querySelectorAll('.toast').forEach(t => t.remove());
    T().pendEscribir([{ key, slot: 'r1', nombre: 'Reel 1', mes: MES, ref: rb, at: Date.now(), antes: F(ra) }]); T().aplicar();
    igual(slot('r1').video || null, null, 'se puso sobre un reel al que le quitaron el vídeo');
    const t = [...W.document.querySelectorAll('.toast')].map(x => x.textContent).join(' · ');
    ok(/se quitó en otro sitio mientras se subía/.test(t) && !/se queda el de allí/.test(t), 'el aviso no dice que se quitó: ' + t);
    igual(T().pendLeer().length, 0, 'quedó en la lista pendiente');
  });

  prueba('GI11', 'La barra de la subida no salta hacia atrás al redibujar la página (D-605, segunda revisión): la fila nueva nace con el porcentaje de ahora, sin animar desde el de cuando empezó', async () => {
    const key = await tableroMovil();
    await poner('r4', [await foto('gi11.jpg', 1080, 1920)]); await M.flush();
    try {
      await enMovilPagina(async () => {
        await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
        await conServidorFalso({ trozo: 600, lento: 250 }, async () => {
          await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd');
          clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]');
          giElegir(new W.File([mp4Hecho({ n: 6000 }).bytes], 'gi11.mp4', { type: 'video/mp4' }));
          await hasta(() => giFila() && giFila().dataset.vdCara === 'sube', 4000, '«Subiendo»');
          await hasta(() => { const m = /(\d+) %/.exec(mvTxt(giFila())); return m && +m[1] >= 30; }, 15000, 'que pase del 30 %');
          const vistas = [], visto = new W.WeakSet(), mo = new W.MutationObserver(() => {
            const i = W.document.querySelector('#movil .campo.mv-vd .mv-vd-barra i'); if (!i || visto.has(i)) return; visto.add(i);
            const caja = i.parentElement.getBoundingClientRect().width, quiere = parseFloat(i.style.width) / 100 * caja;
            vistas.push({ calc: parseFloat(W.getComputedStyle(i).width), quiere, pc: i.style.width });
          });
          mo.observe(W.document.getElementById('movil'), { childList: true, subtree: true });
          try {
            await irMovil('#hoy', '#movil .titulo h1'); await espera(200);
            await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd'); await espera(100);
          } finally { mo.disconnect(); }
          ok(vistas.length >= 1 && parseFloat(vistas[vistas.length - 1].pc) >= 30, 'no se vio la fila nueva con la subida: ' + json(vistas));
          const v = vistas[vistas.length - 1];
          ok(Math.abs(v.calc - v.quiere) < 1.5, 'la barra nueva arrancó en otro porcentaje y se anima: ' + json(v));
          M.video.cancelar('r4'); await espera(300);
        });
      });
    } finally { W.localStorage.removeItem('mesa-movil-ops9'); }
  });
  // ---- /mesa-70 · lote 9 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
