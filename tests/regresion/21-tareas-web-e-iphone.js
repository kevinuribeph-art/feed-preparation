'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- Cambios Mesa 5.0, lote 3: Tareas (D-411 a D-414) ----------
  const xcCont = (dentro = '.pp-tareas') => q(`${dentro} [data-pp="hhoy"]`);
  const xcNum = (dentro) => { const b = xcCont(dentro); return b ? +b.textContent.replace(/\D+/g, '') : 0; };
  const xcHecha = (id, iso) => M._in.idbGet('tareas', id).then(r => M._in.idbPut('tareas', id, { ...r, hecha: iso }));
  // a row of the Lista dragged to a group: pressed, moved a little (the destinations show), over the group's top and let go
  async function xcArrastra(sel, dz, o = {}) {
    const ch = await hasta(() => q(sel), 3000, sel); ch.scrollIntoView({ block: 'center' }); await espera(30);
    const r = ch.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
    puntero('pointerdown', ch, x0, y0); puntero('pointermove', D, x0 + 9, y0 + 9); await espera(80);
    const zonas = qa('.pp-tareas [data-dz]').map(e => e.dataset.dz), vacios = qa('.pp-tareas .pp-dzv').length, fantasma0 = !!q('.cghost'), hh = !!q('.pp-tareas .pp-hh');
    const z = q(`.pp-tareas [data-dz="${dz}"]`);
    if (!z) { puntero('pointerup', D, x0 + 9, y0 + 9); await espera(60); return { marca: null, zonas, vacios, fantasma: fantasma0, hh }; }
    z.scrollIntoView({ block: 'nearest' }); await espera(20);
    const rz = z.getBoundingClientRect(), x = rz.left + Math.min(60, rz.width / 2), y = rz.top + Math.min(10, rz.height / 2);
    puntero('pointermove', D, x, y); await espera(20);
    const marca = z.className, fantasma = !!q('.cghost');
    if (o.esc) { tecla('Escape'); await espera(40); puntero('pointerup', D, x, y); }
    else puntero('pointerup', D, x, y);
    await espera(180); return { marca, zonas, vacios, fantasma, hh };
  }

  prueba('XC1', 'Tareas · hechas hoy (D-411): marcada en la Lista, la fila se queda tachada un momento y se va; un contador con el visto de Lucide en la cabecera de Tareas (solo en Lista) abre las hechas de hoy, y desmarcar una ahí la devuelve a su grupo; ⌘Z la devuelve; las de ayer no cuentan; «Sin fecha» igual; con el filtro de cliente cuenta las suyas; con «Todas», tachadas en su sitio; Semana y Mes, atenuadas en su día', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const a = await M.personal.tarea({ txt: 'Llamar al estudio XC1', fecha: '2026-11-10', cliente: CLIENTE });
      const b = await M.personal.tarea({ txt: 'Pedir presupuesto XC1', fecha: '2026-11-10' });
      const sf = await M.personal.tarea({ txt: 'Mirar focos XC1' });
      const ay = await M.personal.tarea({ txt: 'Hecha ayer XC1', fecha: '2026-11-09' });
      await xcHecha(ay.id, '2026-11-09T17:00:00.000Z'); M.personal._test.olvidar();
      await taAbrir();
      ok(!xcCont(), 'sale el contador sin nada hecho hoy');
      ok(!taFila(ay.id), 'la hecha ayer sale en la Lista');
      // marcada en su fila: un momento tachada, luego se va
      taFila(a.id).querySelector('.pp-ck').click(); await espera(350);
      ok(taFila(a.id) && taFila(a.id).classList.contains('hecha'), 'la fila no se queda tachada un momento');
      await hasta(() => !taFila(a.id), 2600, 'la hecha de hoy no se va de la Lista');
      const c = xcCont(); ok(c && c.querySelector('svg') && !/✓/.test(c.textContent), 'el contador sin el visto de Lucide: ' + (c && c.outerHTML));
      igual(xcNum(), 1, 'el contador');
      ok(c.closest('.pp-phr'), 'el contador no va en la cabecera de Tareas');
      // ⌘Z la devuelve, ⇧⌘Z la vuelve a marcar (y se va al redibujar)
      ppTecla('z', { metaKey: true }); await hasta(() => taFila(a.id) && !taFila(a.id).classList.contains('hecha'), 3000, '⌘Z no la devuelve');
      ok(!xcCont(), 'el contador sigue tras ⌘Z');
      ppTecla('z', { metaKey: true, shiftKey: true }); await hasta(() => !taFila(a.id), 3000, '⇧⌘Z');
      // marcadas desde fuera de la Lista: se van al redibujar; «Sin fecha» igual
      await M.personal.hecha(b.id); await M.personal.hecha(sf.id); await M.personal.render(); await espera(30);
      ok(!taFila(b.id) && !q(`.pp-sinf [data-tid="${sf.id}"]`), 'una hecha hoy desde fuera sigue en la Lista');
      igual(xcNum(), 3, 'el contador con tres (la de ayer no cuenta)');
      // la lista de las hechas de hoy, y desmarcar ahí
      xcCont().click(); await espera(60);
      const hh = await hasta(() => q('.pp-tareas .pp-hh'), 2000, 'la lista de las hechas de hoy');
      igual(xcCont().getAttribute('aria-expanded'), 'true', 'aria-expanded');
      igual([...hh.querySelectorAll('[data-tid]')].map(x => x.dataset.tid).sort(), [a.id, b.id, sf.id].sort(), 'las hechas de hoy');
      hh.querySelector(`[data-tid="${b.id}"] .pp-ck`).click();
      await hasta(() => taFila(b.id) && taDonde(b.id) === 'hoy', 3000, 'desmarcada no vuelve a su grupo');
      igual(xcNum(), 2, 'el contador tras desmarcar');
      ok(q('.pp-tareas .pp-hh'), 'la lista se cierra al desmarcar una');
      tecla('Escape'); await espera(60);
      ok(!q('.pp-tareas .pp-hh') && D.activeElement === xcCont(), 'Esc no la cierra o no devuelve el foco');
      // el filtro de cliente
      await M.personal.set({ tcli: CLIENTE }); await M.personal.render(); igual(xcNum(), 1, 'con el filtro de cliente');
      // «Todas»: tachadas en su sitio
      await M.personal.set({ tcli: null, ttodas: true }); await M.personal.render();
      ok(taFila(a.id) && taFila(a.id).classList.contains('hecha'), 'con «Todas» la hecha de hoy no sale tachada');
      await M.personal.set({ ttodas: false }); await M.personal.render();
      // Semana y Mes: atenuada en su día, sin contador
      await M.personal.set({ vista: 'semana', tsem: 0 }); await M.personal.render();
      ok(q(`.pp-sd[data-day="2026-11-10"] .pp-fi.hecha[data-tid="${a.id}"]`), 'Semana: la hecha no va atenuada en su día');
      ok(!xcCont(), 'Semana: sale el contador');
      await M.personal.set({ vista: 'mes', tmes: 0 }); await M.personal.render();
      ok(q(`.pp-md[data-day="2026-11-10"] .pp-mt.hecha[data-tid="${a.id}"]`) && !xcCont(), 'Mes');
      // al día siguiente, nada
      await M.personal.set({ vista: 'lista' }); relojEn('2026-11-11T10:00:00+01:00'); await M.personal.render();
      ok(!xcCont() && !taFila(a.id), 'al día siguiente');
    } finally { if (M.personal) await M.personal.set({ vista: 'lista', tcli: null, ttodas: false }); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('XC2', 'Tareas · hechas hoy en «Avisos» (D-411): con «Tareas», lo marcado hoy deja de verse (marcado ahí, tras un momento tachado); una sesión hecha hoy, igual; lo que queda, como siempre; las cifras no cambian', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const a = await M.personal.tarea({ txt: 'Aviso XC2', fecha: '2026-11-10', cliente: CLIENTE });
      const b = await M.personal.tarea({ txt: 'Queda XC2', fecha: '2026-11-10', cliente: CLIENTE });
      await taSes('ss-xc2', { txt: 'Sesión XC2', fecha: '2026-11-10', hora: '09:00', clientes: [CLIENTE] });
      await taAbrir({ avTareas: true });
      const av = id => q(`.pp-avisos .pp-av[data-tid="${id}"]`);
      ok(av(a.id) && av(b.id) && av('ss-xc2'), 'las tareas en Avisos');
      av(a.id).querySelector('.pp-ck').click(); await espera(350);
      ok(av(a.id) && av(a.id).classList.contains('hecha'), 'en Avisos no se queda tachada un momento');
      await hasta(() => !av(a.id), 2600, 'en Avisos la hecha de hoy no se va');
      await M.personal.hecha('ss-xc2'); await M.personal.render(); await espera(30);
      ok(!av('ss-xc2') && av(b.id), 'la sesión hecha hoy sigue o la que queda se fue');
      const lst = await M.personal.lista(); ok(!lst.some(x => x.id === a.id || x.id === 'ss-xc2') && lst.some(x => x.id === b.id), 'la lista del iPhone lleva las hechas de hoy');
      const hh = await M.personal.hechasHoy(); igual(hh.map(x => x.id).sort(), [a.id, 'ss-xc2'].sort(), 'las hechas de hoy del núcleo');
      ok(hh.every(x => x.hecha && x.grupo), 'las hechas de hoy, como filas del núcleo');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('XC3', 'Tareas · hechas hoy en la página de un esporádico (D-411): su lista no las enseña y su cabecera de Tareas lleva el mismo contador, que abre las suyas; su «Vista cliente», como su web; el núcleo del iPhone las da aparte', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, t } = await epCliente('xc3esp', 'Esporádico XC3', { sinCobro: true });
      const h = await M.personal.tarea({ txt: 'Hecha hoy XC3', fecha: '2026-11-19', cliente: e.id });
      await M.personal.hecha(h.id);
      q('[data-pp="cvista"][data-v="esporadicos"]').click(); await espera(60);
      q(`[data-pp="esp"][data-id="${e.id}"]`).click();
      await hasta(() => q(`.pp .pp-ep[data-esp="${e.id}"]`), 3000, 'su página');
      ok(q(`.pp-ep-tn [data-tid="${t.id}"]`) && !q(`.pp-ep-tn .pp-tk[data-tid="${h.id}"]`), 'su lista enseña la hecha de hoy o pierde la que queda');
      igual(xcNum('.pp-ep-tn'), 1, 'su contador');
      xcCont('.pp-ep-tn').click(); await espera(60);
      const hh = await hasta(() => q('.pp-ep-tn .pp-hh'), 2000, 'sus hechas de hoy');
      igual([...hh.querySelectorAll('[data-tid]')].map(x => x.dataset.tid), [h.id], 'sus hechas de hoy');
      tecla('Escape'); await espera(40);
      const m = await M.personal.esporadico(e.id);
      ok(!m.tareas.some(x => x.id === h.id) && m.tareas.some(x => x.id === t.id) && (m.hechasHoy || []).map(x => x.id).join() === h.id, 'el iPhone: ' + json({ t: m.tareas.map(x => x.id), h: m.hechasHoy }));
    } finally { await epFin(); }
  });

  prueba('XC4', 'Tareas · «Hechas hoy · N» en el iPhone (D-411): al final de Hoy, abierta (D-763), sacada del núcleo; el filtro de cliente vale; en las otras partes no sale', async () => {
    const key = await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), hoyD = M._in.hoy();
    const R = [
      { id: 'tkxc4pend00001', tipo: 'tarea', txt: 'Pendiente XC4', fecha: hoyD, creada: ahora, at: ahora },
      { id: 'tkxc4hecha0001', tipo: 'tarea', txt: 'Hecha XC4', fecha: hoyD, cliente: CLIENTE, hecha: ahora, creada: ahora, at: ahora },
      { id: 'tkxc4hecha0002', tipo: 'tarea', txt: 'Hecha sin cliente XC4', hecha: new W.Date(+new W.Date() - 6e5).toISOString(), creada: ahora, at: ahora }
    ];
    await M._in.diario.sinDiario('tareas', 'readwrite', st => R.forEach(r => st.put(r, r.id)));
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await M.movil.releer(); await irMovil('#tareas', '#movil [data-a="tvista"]');
        const ids = () => [...W.document.querySelectorAll('#movil .tarea [data-a="tver"]')].map(x => x.dataset.id);
        // al día a propósito (D-763): en la pestaña sale abierta, sin botón, y al final
        const g = [...W.document.querySelectorAll('#movil main .mv-tks')].pop();
        ok(/Hechas hoy\s*2/.test(g.querySelector('h2').textContent) && !W.document.querySelector('#movil [data-a="hhoy"]'), '«Hechas hoy» no sale abierta: ' + g.textContent);
        igual([ids()[0], ids().slice(1), g.querySelectorAll('.tarea.hecha').length], ['tkxc4pend00001', ['tkxc4hecha0001', 'tkxc4hecha0002'], 2], 'no van al final de la lista, tachadas');
        await sfElige(NOMBRE); await hasta(() => !ids().includes('tkxc4hecha0002'), 2000, 'el filtro no vale en «Hechas hoy»');
        for (const v of ['semana', 'sinfecha']) { clicCara(`#movil [data-a="tvista"][data-v="${v}"]`); await hasta(() => W.location.hash === '#tareas/' + v, 3000, v); await espera(60); ok(!ids().some(x => /hecha/.test(x)), 'en ' + v + ' sale «Hechas hoy»'); }
        await sfElige('Todos');
      } finally { await C.fin(); }
    });
  });

  prueba('XC5', 'Arrastrar en la Lista de Tareas (D-412): al coger una fila salen los cuatro destinos aunque estén vacíos (al día a propósito, D-760: sin «Notas»); a «Mañana» toma esa fecha y conserva su hora; a «Sin fecha» la pierde (y la hora); desde «Sin fecha» a «Hoy» la gana; «Se ha pasado» no es destino; en su propio grupo no pasa nada; Esc cancela; un paso de ⌘Z cada uno; el clic que acaba no abre la tarjeta', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const a = await M.personal.tarea({ txt: 'Mover XC5', fecha: '2026-11-10', hora: '17:30', cliente: CLIENTE });
      const p = await M.personal.tarea({ txt: 'Pasada XC5', fecha: '2026-11-03' });
      await taAbrir();
      const fila = id => `.pp-tareas .pp-tk[data-tid="${id}"]`;
      // a «Mañana» (vacía: se dibuja al coger)
      let m = await xcArrastra(fila(a.id), 'man');
      igual(m.zonas.slice().sort(), ['despues', 'hoy', 'man', 'sinfecha'], 'los destinos al arrastrar');
      ok(/pp-dropd/.test(m.marca || ''), 'el destino no se marca para soltar: ' + m.marca);
      let r = await caRec(a.id); igual([r.fecha, r.hora], ['2026-11-11', '17:30'], 'a «Mañana»');
      ok(!q('.pp-tareas .pp-dzv') && !q('.pp-tareas .pp-dzs'), 'los destinos vacíos se quedan al soltar');
      ok(!q('.pp-card'), 'el clic que acaba el arrastre abre la tarjeta');
      // a «Sin fecha»: pierde la fecha y la hora
      await xcArrastra(fila(a.id), 'sinfecha');
      r = await caRec(a.id); ok(!r.fecha && !r.hora && r.tipo === 'tarea', 'a «Sin fecha»: ' + json(r));
      // de «Sin fecha» a «Hoy»
      await xcArrastra(fila(a.id), 'hoy');
      r = await caRec(a.id); igual([r.fecha, r.hora || ''], ['2026-11-10', ''], 'de «Sin fecha» a «Hoy»');
      // «Se ha pasado» no es destino
      m = await xcArrastra(fila(a.id), 'pasado'); ok(!m.zonas.includes('pasado'), '«Se ha pasado» es destino');
      // en su propio grupo, nada; Esc cancela
      const h0 = json(await caRec(a.id));
      await xcArrastra(fila(a.id), 'hoy'); igual(json(await caRec(a.id)), h0, 'en su propio grupo cambió');
      await xcArrastra(fila(a.id), 'man', { esc: true }); igual(json(await caRec(a.id)), h0, 'Esc no cancela');
      ok(!q('.pp-tareas [data-dz="man"]') && !q('.cghost'), 'Esc deja los destinos o la copia');
      // ⌘Z: un paso cada uno (Hoy ← Sin fecha ← Mañana ← su día)
      ppTecla('z', { metaKey: true }); await espera(200); ok(!(await caRec(a.id)).fecha, '⌘Z 1');
      ppTecla('z', { metaKey: true }); await espera(200); igual((await caRec(a.id)).fecha, '2026-11-11', '⌘Z 2');
      ppTecla('z', { metaKey: true }); await espera(200); r = await caRec(a.id); igual([r.fecha, r.hora], ['2026-11-10', '17:30'], '⌘Z 3');
      // la pasada, a «Hoy»
      await xcArrastra(fila(p.id), 'hoy'); igual((await caRec(p.id)).fecha, '2026-11-10', 'la pasada a «Hoy»');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('XC6', 'Arrastrar una nota a tarea (D-412, D-413; al día a propósito, D-760 y D-761: una tarea ya no pasa a nota): a un grupo con fecha es una tarea de ese día (su primera línea, el título; lo demás, sus detalles; sus casillas, subtareas), el mismo registro; ⌘Z la devuelve tal cual; una sesión no va a «Sin fecha»', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const t = await M.personal.tarea({ txt: 'Tarea XC6', fecha: '2026-11-12', hora: '10:00', cliente: CLIENTE });
      const r0 = await caRec(t.id); await M._in.idbPut('tareas', t.id, { ...r0, detalles: 'Llevar el trípode', subtareas: [{ id: 'stxc6a', txt: 'Cargar baterías', hecha: true }, { id: 'stxc6b', txt: 'Limpiar el objetivo' }] });
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Idea XC6\nPreguntar por la terraza\n[] Pedir el plano' });
      await taSes('ss-xc6', { txt: 'Sesión XC6', fecha: '2026-11-12', hora: '09:00', clientes: [CLIENTE] });
      M.personal._test.olvidar(); await taAbrir();
      igual([M.personal.arrastre.vale(t.id, 'notas'), await M.personal.arrastre.soltar(t.id, 'notas')], [false, null], 'una tarea pasa a nota');
      // la nota de un cliente a «Hoy», con todo
      const TX = 'Tarea XC6\nLlevar el trípode\n[x] Cargar baterías\n[] Limpiar el objetivo', c = await M.personal.tarea({ tipo: 'nota', txt: TX, cliente: CLIENTE }); await M.personal.render(); const antes = json(await caRec(c.id));
      await xcArrastra(`.pp-tareas [data-nid="${c.id}"]`, 'hoy');
      let m, r = await caRec(c.id);
      ok(r.tipo === 'tarea' && r.id === c.id && r.cliente === CLIENTE && r.fecha === '2026-11-10' && r.txt === 'Tarea XC6' && r.detalles === 'Llevar el trípode', 'la nota no pasó a tarea: ' + json(r));
      igual((r.subtareas || []).map(x => [x.txt, !!x.hecha]), [['Cargar baterías', true], ['Limpiar el objetivo', false]], 'sus subtareas');
      ppTecla('z', { metaKey: true }); await espera(200); igual(json(await caRec(c.id)), antes, '⌘Z no la devuelve tal cual');
      // una nota a «Mañana»
      await xcArrastra(`.pp-tareas [data-nid="${n.id}"]`, 'man');
      r = await caRec(n.id); ok(r.tipo === 'tarea' && r.fecha === '2026-11-11' && r.txt === 'Idea XC6' && r.detalles === 'Preguntar por la terraza' && (r.subtareas || []).length === 1, 'la nota a «Mañana»: ' + json(r));
      // una sesión no va a «Sin fecha»
      const s0 = json(await caRec('ss-xc6'));
      m = await xcArrastra('.pp-tareas .pp-tk[data-tid="ss-xc6"]', 'sinfecha'); ok(!/pp-dropd/.test(m.marca || ''), '«Sin fecha» se marca para una sesión');
      igual(json(await caRec('ss-xc6')), s0, 'la sesión cambió');
    } finally { if (M.personal) await M.personal.set({ vista: 'lista', tcli: null, ttodas: false }); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('XC7', 'Arrastrar a «Más adelante» (D-412): se abre el calendario de la fecha; elegir un día lo pone, conservando la hora; cancelar no cambia nada; con la Mesa en pausa no se arrastra; en Semana sigue como siempre', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const a = await M.personal.tarea({ txt: 'Adelante XC7', fecha: '2026-11-10', hora: '12:00' });
      await taAbrir();
      await xcArrastra(`.pp-tareas .pp-tk[data-tid="${a.id}"]`, 'despues');
      const ab = await hasta(() => M.controles.abierto(), 2000, 'no se abre el calendario');
      ok(ab.tipo !== 'hora', 'se abre otra cosa: ' + ab.tipo);
      const d = await hasta(() => ab.pop.querySelector('.mx-d[data-v="2026-11-20"]'), 2000, 'el día 20 en el calendario');
      d.click(); await espera(250);
      let r = await caRec(a.id); igual([r.fecha, r.hora], ['2026-11-20', '12:00'], 'el día elegido');
      ok(!M.controles.abierto(), 'el calendario sigue abierto');
      await xcArrastra(`.pp-tareas .pp-tk[data-tid="${a.id}"]`, 'hoy'); igual((await caRec(a.id)).fecha, '2026-11-10', 'a «Hoy»');
      await xcArrastra(`.pp-tareas .pp-tk[data-tid="${a.id}"]`, 'despues');
      await hasta(() => M.controles.abierto(), 2000, 'no se abre el calendario la segunda vez');
      tecla('Escape'); await espera(250);
      igual((await caRec(a.id)).fecha, '2026-11-10', 'cancelar cambió la fecha');
      // con la Mesa en pausa no se coge
      const bc = new W.BroadcastChannel('mesa-feed');
      try {
        bc.postMessage({ t: 'claim', id: 'otra-pestana-de-prueba' }); await hasta(() => M._in.locked, 3000, 'la mesa pausada');
        const m = await xcArrastra(`.pp-tareas .pp-tk[data-tid="${a.id}"]`, 'man'); ok(!m.fantasma && !m.vacios && !/pp-dropd/.test(m.marca || ''), 'en pausa se arrastra: ' + json(m));
      } finally { bc.close(); qa('.lock').forEach(x => x.remove()); await M._test.claim(); await hasta(() => !M._in.locked, 3000, 'la mesa activa otra vez'); }
      igual((await caRec(a.id)).fecha, '2026-11-10', 'en pausa cambió');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('XC8', 'Arreglos de la revisión funcional del lote 3 (D-411, D-412): con «Hechas hoy» abierta, la casilla de otra fila marca a la primera y la ventana se cierra; un arrastre la cierra y su Esc lo cancela; una vencida marcada se queda su momento en «Se ha pasado»; con «Todas», marcada en Avisos también espera; en la página de un esporádico el contador no cuenta sus sesiones; al desmarcar en la ventana el foco sigue en ella', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const a = await M.personal.tarea({ txt: 'Hecha XC8', fecha: '2026-11-10' }); await M.personal.hecha(a.id);
      const b = await M.personal.tarea({ txt: 'Otra hecha XC8', fecha: '2026-11-10' }); await M.personal.hecha(b.id);
      const c = await M.personal.tarea({ txt: 'Por marcar XC8', fecha: '2026-11-10' });
      const v = await M.personal.tarea({ txt: 'Vencida XC8', fecha: '2026-11-04' });
      await taAbrir();
      // la casilla de otra fila con la ventana abierta
      xcCont().click(); await hasta(() => q('.pp-tareas .pp-hh'), 2000, 'la ventana');
      taFila(c.id).querySelector('.pp-ck').click(); await espera(150);
      ok((await caRec(c.id)).hecha && !q('.pp-tareas .pp-hh'), 'con la ventana abierta, la casilla no marca o la ventana sigue');
      ppTecla('z', { metaKey: true }); await hasta(async () => !(await caRec(c.id)).hecha, 3000, '⌘Z tras esa casilla');
      // un arrastre la cierra; su Esc lo cancela
      await M.personal.render(); xcCont().click(); await hasta(() => q('.pp-tareas .pp-hh'), 2000, 'la ventana otra vez');
      const f0 = (await caRec(c.id)).fecha;
      const m = await xcArrastra(`.pp-tareas .pp-tk[data-tid="${c.id}"]`, 'man', { esc: true });
      ok(m.zonas.includes('man') && !m.hh, 'el arrastre no cierra la ventana');
      igual((await caRec(c.id)).fecha, f0, 'Esc con la ventana abierta no cancela el arrastre');
      // la vencida, su momento en «Se ha pasado»
      await M.personal.render(); taFila(v.id).querySelector('.pp-ck').click(); await espera(300);
      igual(taDonde(v.id), 'pasado', 'marcada, la vencida salta de grupo en su momento');
      await hasta(() => !taFila(v.id), 2600, 'la vencida no se va');
      // al desmarcar en la ventana, el foco sigue en ella
      xcCont().click(); await hasta(() => q('.pp-tareas .pp-hh'), 2000, 'la ventana');
      q(`.pp-tareas .pp-hh [data-tid="${a.id}"] .pp-ck`).click(); await espera(150);
      ok(D.activeElement && D.activeElement.closest && D.activeElement.closest('.pp-hhw'), 'al desmarcar, el foco se pierde: ' + (D.activeElement && D.activeElement.className));
      tecla('Escape'); await espera(60);
      // con «Todas», marcada en Avisos espera su momento
      await M.personal.set({ avTareas: true, ttodas: true }); await M.personal.render();
      q(`.pp-avisos .pp-av[data-tid="${a.id}"] .pp-ck`).click(); await espera(350);
      ok(q(`.pp-avisos .pp-av[data-tid="${a.id}"]`), 'con «Todas», en Avisos no espera su momento');
      await espera(1600); await M.personal.set({ avTareas: false, ttodas: false }); await M.personal.render();
    } finally { if (M.personal) await M.personal.set({ vista: 'lista', tcli: null, ttodas: false, avTareas: false }); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('XC10', 'Arreglo de la revisión del lote 3 (D-413): la «Hecha» del iPhone sobre una tarea que en el Mac es ahora una nota (con una Mesa de antes de D-760) no la marca: «no existe»', async () => {
    await tableroMovil(); await sinTareas();
    try {
      const t = await M.personal.tarea({ txt: 'Pasará a nota XC10', fecha: '2026-11-05' });
      ok(await M.personal._p.cambiar(t.id, x => { x.tipo = 'nota'; delete x.fecha; return x; }), 'no pasó a nota'); igual((await M._in.idbGet('tareas', t.id)).tipo, 'nota', 'su tipo');
      await enMovil(async () => {
        M._in.movil.turno(true);
        igual(await M._in.movil.valor({ campo: 'tarea', slot: t.id }), { error: 'no existe' }, 'el iPhone la ve como tarea');
        igual(await M._in.movil.operar({ campo: 'tarea', slot: t.id, valor: { hecha: true } }), { error: 'no existe' }, 'la «Hecha» del iPhone marcó una nota');
        ok(!(await M._in.idbGet('tareas', t.id)).hecha, 'la nota quedó hecha');
      });
    } finally { await sinTareas(); }
  });

  prueba('XC11', 'Arreglos de la segunda ronda del lote 3 (D-411, D-413): Enter en una de «Hechas hoy» abre su tarjeta y cierra la ventana; con un cliente en el filtro las horas de la ventana van alineadas; con «Todas», marcada en Avisos, su fila de la Lista no se pliega; una nota-lista con casillas en varios bloques pasa a tarea con todas sus subtareas; el iPhone no enseña las fotos de una nota; si el cliente filtrado se queda sin tareas, el contador sale igual', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      for (const [id, txt] of [['xc11esp', 'Alba & Roca XC11'], ['xc11b', 'Segundo XC11']]) await M.personal._p.hacer([{ id, despues: { id, tipo: 'esporadico', txt, creada: '2026-10-14T09:00:00.000Z', at: new Date().toISOString() } }]);
      const a = await M.personal.tarea({ txt: 'Hecha XC11', fecha: '2026-11-10', cliente: CLIENTE }); await M.personal.hecha(a.id);
      const b = await M.personal.tarea({ txt: 'Otra hecha XC11', fecha: '2026-11-10', cliente: CLIENTE }); await M.personal.hecha(b.id);
      await taAbrir({ tcli: CLIENTE });
      xcCont().click(); await hasta(() => q('.pp-tareas .pp-hh'), 2000, 'la ventana');
      const hs = qa('.pp-tareas .pp-hh .pp-hhh').map(e => Math.round(e.getBoundingClientRect().right));
      ok(hs.length === 2 && hs[0] === hs[1] && qa('.pp-tareas .pp-hh .pp-hhf').every(f => f.children.length === 4), 'con el filtro, las horas no alinean: ' + json(hs));
      const tv = q(`.pp-tareas .pp-hh [data-tid="${a.id}"] [data-pp="tver"]`); tv.focus(); tv.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(200);
      ok(q('.pp-card') && !q('.pp-tareas .pp-hh'), 'Enter no abre su tarjeta o no cierra la ventana');
      M.personal._p.cerrarCard(true); await espera(100);
      // con «Todas», marcada en Avisos, su fila de la Lista no se pliega
      const c = await M.personal.tarea({ txt: 'Por marcar XC11', fecha: '2026-11-10' });
      await M.personal.set({ tcli: null, avTareas: true, ttodas: true }); await M.personal.render();
      q(`.pp-avisos .pp-av[data-tid="${c.id}"] .pp-ck`).click(); await espera(1150);
      const f = taFila(c.id); ok(f && !f.getAnimations().length && f.getBoundingClientRect().height > 20, 'con «Todas», su fila de la Lista se pliega');
      await espera(500); await M.personal.set({ avTareas: false, ttodas: false }); await M.personal.render();
      // una nota-lista en varios bloques
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Viaje XC11\n[] pasaporte\n[] cargador\n\n[] taxi' });
      await M.personal.render(); await xcArrastra(`.pp-tareas [data-nid="${n.id}"]`, 'man');
      igual(((await caRec(n.id)).subtareas || []).map(x => x.txt), ['pasaporte', 'cargador', 'taxi'], 'sus casillas, todas subtareas');
      const e = await M.personal.tarea({ tipo: 'nota', txt: 'Del esporádico XC11', cliente: 'xc11esp' });
      // el iPhone no enseña las fotos de una nota
      const r0 = await caRec(e.id); await M._in.idbPut('tareas', e.id, { ...r0, fotos: [{ id: 'tfxc11', w: 10, h: 10 }] }); M.personal._test.olvidar();
      const it = (await M.personal.lista()).find(x => x.id === e.id); ok(it && it.fotos === 0, 'el iPhone enseña las fotos de una nota: ' + json(it && it.fotos));
      // el cliente filtrado se queda sin tareas: el contador sale igual
      const solo = await M.personal.tarea({ txt: 'Sola XC11', fecha: '2026-11-12', cliente: 'xc11b' }), libre = await M.personal.tarea({ txt: 'Libre XC11', fecha: '2026-11-10' }); await M.personal.hecha(libre.id);
      await M.personal.set({ tcli: 'xc11b' }); await M.personal.render(); igual(M.personal._p.st.tcli, 'xc11b', 'el filtro del segundo');
      await M.personal.borrar(solo.id); await M.personal.render();
      ok(xcCont() && xcNum() >= 1, 'sin tareas del cliente filtrado, no sale el contador');
    } finally { if (M.personal) await M.personal.set({ vista: 'lista', tcli: null, ttodas: false, avTareas: false }); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('XC9', 'Arreglos de la revisión del lote 3 (D-411 a D-413): en la página de un esporádico «Hechas hoy» cuenta sus tareas, no sus sesiones; la ventana va fija bajo su contador y cabe en pantalla; una nota con casillas entre su texto pasa a tarea con ellas como subtareas (al día a propósito, D-760); la copia de una nota va fija; al pasar sobre «Hoy» no se marca «Mañana»; las filas no responden al ratón mientras dura', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e } = await epCliente('xc9esp', 'Esporádico XC9', { sinCobro: true });
      const h = await M.personal.tarea({ txt: 'Hecha hoy XC9', fecha: '2026-11-19', cliente: e.id }); await M.personal.hecha(h.id);
      const s = await M.sesiones._test.crear({ txt: 'Sesión XC9', clase: 'foto', fecha: '2026-11-19', hora: '09:00', cliente: e.id }); await M.personal.hecha(s.id);
      q('[data-pp="cvista"][data-v="esporadicos"]').click(); await espera(60);
      q(`[data-pp="esp"][data-id="${e.id}"]`).click(); await hasta(() => q(`.pp .pp-ep[data-esp="${e.id}"]`), 3000, 'su página');
      igual(xcNum('.pp-ep-tn'), 1, 'su contador cuenta su sesión');
      xcCont('.pp-ep-tn').click(); const w = await hasta(() => q('.pp-ep-tn .pp-hh'), 2000, 'su ventana');
      const cs = W.getComputedStyle(w), rw = w.getBoundingClientRect(), rb = xcCont('.pp-ep-tn').getBoundingClientRect();
      ok(cs.position === 'fixed' && rw.left >= 0 && rw.right <= W.innerWidth && rw.top >= rb.bottom, 'la ventana no va fija bajo su contador o se sale: ' + json([cs.position, rw.left, rw.right, W.innerWidth]));
      tecla('Escape'); await espera(40);
      M.personal._p.salirEsp(false); await M.personal.render(); await espera(40);
      // ida y vuelta, con casillas en los detalles
      const t = await M.personal.tarea({ txt: 'Ida y vuelta XC9', fecha: '2026-11-20' });
      const r0 = await caRec(t.id); await M._in.idbPut('tareas', t.id, { ...r0, detalles: 'Luz\n[] Comprar pilas', subtareas: [{ id: 'stxc9a', txt: 'Cargar' }] }); M.personal._test.olvidar();
      await taAbrir();
      const m = await xcArrastra(`.pp-tareas .pp-tk[data-tid="${t.id}"]`, 'hoy');
      ok(!q('.pp-tareas .pp-tman.pp-dropd') && /pp-dropd/.test(m.marca || ''), 'sobre «Hoy» se marca también «Mañana» o no se marca «Hoy»');
      await M.personal._p.cambiar(t.id, x => { for (const c of ['fecha', 'detalles', 'subtareas']) delete x[c]; x.tipo = 'nota'; x.txt = 'Ida y vuelta XC9\nLuz\n[] Comprar pilas\n[] Cargar'; return x; }); await M.personal.render(); let r;
      // la copia de una nota, fija; las filas, sin ratón
      const pt = await hasta(() => q(`.pp-tareas [data-nid="${t.id}"]`), 2000, 'la nota');
      const rp = pt.getBoundingClientRect(); puntero('pointerdown', pt, rp.left + 20, rp.top + 20); puntero('pointermove', D, rp.left + 30, rp.top + 32); await espera(80);
      const g = q('.cghost'), fila = q('.pp-tareas .pp-tk'), mid = [g && W.getComputedStyle(g).position, fila && W.getComputedStyle(fila).pointerEvents];
      const z = q('.pp-tareas [data-dz="hoy"]'), rz = z ? z.getBoundingClientRect() : { left: 0, top: 0 }; puntero('pointermove', D, rz.left + 40, rz.top + 8); puntero('pointerup', D, rz.left + 40, rz.top + 8); await espera(200);   // let go before checking: a failure leaves no drag half done
      ok(mid[0] === 'fixed' && (!fila || mid[1] === 'none'), 'la copia de la nota no va fija o las filas responden: ' + json(mid));
      r = await caRec(t.id); ok(r.tipo === 'tarea' && r.detalles === 'Luz' && (r.subtareas || []).map(x => x.txt).join() === 'Comprar pilas,Cargar', 'de vuelta, sus casillas no son subtareas: ' + json(r));   // las casillas escritas en sus detalles vuelven como subtareas (D-413)
    } finally { await epFin(); }
  });

  // ---------- lote 4 de «Cambios Mesa 5.0»: el mes en el nombre (D-415) ----------
  // una publicación de prueba con su nombre y su día (a mediodía de Madrid)
  const xdPub = (id, name, dia, type = 'Foto') => ({ id, name, type, date: `${dia}T12:00:00.000+01:00` });
  async function xdTablero(slots, { mes = '2027-01', meses = 1, cd, cliente = CLIENTE, nombre = NOMBRE } = {}) {
    await limpiar();
    const r = await M.init({ client: cliente, clientName: nombre, month: mes, months: meses, cycleDay: cd || 1, slots, past: [], force: true });   // its cycle always given: another test may leave the client's
    ok(r && r.key === `${cliente}-${mes}`, 'no se abrió el tablero de prueba: ' + json(r));
    return r.key;
  }
  const xdNombres = () => Object.fromEntries(M.board().slots.map(s => [s.id, s.name]).sort(([a], [b]) => (a < b ? -1 : 1)));   // por id: el tablero va por fecha
  // como lo dejaría una Mesa de antes de la 4.68: el tablero guardado sin el sufijo
  async function xdSinSufijo(key, at) {
    const rec = await M._in.idbGet('boards', key), quita = n => (n == null ? n : String(n).replace(/\s+(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|OCT|NOV|DIC)$/, ''));
    rec.slots.forEach(s => { s.name = quita(s.name); if (s.notionName != null) s.notionName = quita(s.notionName); if (at) s.at = at; });
    await M._in.idbPut('boards', key, rec);
    return rec;
  }

  prueba('XD1', 'El mes en el nombre (D-415): desde 2027-01, «… W.N» acaba en las tres letras del mes de su ciclo (ENE … DIC); antes, sin sufijo; un sufijo puesto a mano se corrige; collabs y nombres sin número no cambian; el corto (casillas, web) no lo lleva', async () => {
    const X = M._in;
    ok(typeof X.conMes === 'function' && typeof X.sinMes === 'function', 'sin conMes / sinMes en el núcleo');
    igual([X.conMes('XD 1.1', '2027-01'), X.conMes('XD Reel 2.3', '2027-03', 'Reel'), X.conMes('XD 4.2', '2027-12')], ['XD 1.1 ENE', 'XD Reel 2.3 MAR', 'XD 4.2 DIC'], 'el sufijo de cada mes');
    igual([X.conMes('XD 1.1 feb', '2027-01'), X.conMes('XD 1.1 Enero', '2027-02'), X.conMes('XD 1.1 ENE', '2027-01')], ['XD 1.1 ENE', 'XD 1.1 FEB', 'XD 1.1 ENE'], 'un sufijo a mano no se corrige');
    igual([X.conMes('XD 1.1 ENE', '2026-12'), X.conMes('XD 1.1', '2026-11'), X.conMes('XD 1.1', null)], ['XD 1.1', 'XD 1.1', 'XD 1.1'], 'antes de 2027 (o sin fecha) lleva sufijo');
    igual([X.conMes('COLLAB Otra Enero 1', '2027-01', 'Collab Reel'), X.conMes('Collab Otra Enero 2', '2027-01'), X.conMes('Historia especial', '2027-01'), X.conMes('XD ENE', '2027-01')],
      ['COLLAB Otra Enero 1', 'Collab Otra Enero 2', 'Historia especial', 'XD ENE'], 'una collab o un nombre sin número cambió');
    igual([X.sinMes('XD 1.1 ENE'), X.sinMes('XD Reel 2.3 MAR'), X.sinMes('XD 1.1'), X.sinMes('Plan ENE'), X.sinMes('XD 2.3 mar')], ['XD 1.1', 'XD Reel 2.3', 'XD 1.1', 'Plan ENE', 'XD 2.3 mar'], 'sinMes (solo el de la Mesa)');
    igual([X.shortLabel('XD 1.1 ENE', 'Foto'), X.shortLabel('XD Reel 2.3 MAR', 'Reel'), X.shortLabel('XD 3.4 DIC', 'Carrusel'), X.shortLabel('XD 1.1', 'Foto')], ['Foto 1.1', 'Reel 2.3', 'Carrusel 3.4', 'Foto 1.1'], 'el corto con el sufijo');
    // un nombre de 2026 escrito a mano que acaba en un mes: como en la 4.67 (revisión del lote 4)
    igual([X.conMes('Navidad 4.1 dic', '2026-12'), X.shortLabel('Navidad 4.1 dic', 'Foto'), X.conMes('Navidad 4.1 dic', '2027-01')], ['Navidad 4.1 dic', 'Navidad 4.1 dic', 'Navidad 4.1 ENE'], 'un nombre de 2026 a mano');
  });

  prueba('XD2', 'MESA.crearMes (D-415): acepta el nombre con o sin sufijo y lo deja bien (falta, otro mes, minúsculas; en 2026, sin él); no es un renombrado pendiente (name = notionName); repetirlo con o sin sufijo no duplica', async () => {
    try {
      await xdTablero([pub(1)], { mes: MES });
      const lista = [{ nombre: 'XD 2.1', tipo: 'Foto', fecha: '2027-01-04T13:00' }, { nombre: 'XD 2.2 feb', tipo: 'Carrusel', fecha: '2027-01-05' }, { nombre: 'XD Reel 2.3 ENE', tipo: 'Reel', fecha: '2027-01-06' }, { nombre: 'COLLAB Otra Enero 1', tipo: 'Collab Reel', fecha: '2027-01-07' }];
      const r = await M.crearMes(CLIENTE, '2027-01', lista); ok(r && r.ok, 'crearMes: ' + json(r));
      igual(r.publicaciones.map(p => p.nombre), ['XD 2.1 ENE', 'XD 2.2 ENE', 'XD Reel 2.3 ENE', 'COLLAB Otra Enero 1'], 'lo que devuelve');
      igual(M.board().slots.filter(s => s.type !== 'Collab Reel').map(s => s.name).sort(), ['XD 2.1 ENE', 'XD 2.2 ENE', 'XD Reel 2.3 ENE'], 'el tablero');
      ok(M.board().slots.every(s => s.notionName == null || s.notionName === s.name), 'el sufijo dejó un renombrado pendiente: ' + json(M.board().slots.map(s => [s.name, s.notionName])));
      igual(M.status().pendingRenames, 0, 'pendingRenames');
      await M.flush();
      const rec = await M._in.idbGet('boards', r.clave);
      igual(rec.slots.map(s => [s.name, s.notionName]).filter(([n]) => !/^COLLAB/.test(n)).sort(), [['XD 2.1 ENE', 'XD 2.1 ENE'], ['XD 2.2 ENE', 'XD 2.2 ENE'], ['XD Reel 2.3 ENE', 'XD Reel 2.3 ENE']], 'lo guardado');
      const otra = await M.crearMes(CLIENTE, '2027-01', [{ nombre: 'XD 2.1 ENE', tipo: 'Foto', fecha: '2027-01-04T13:00' }, { nombre: 'XD 2.2', tipo: 'Carrusel', fecha: '2027-01-05' }]);
      ok(otra && otra.error && (otra.problemas || []).length === 2 && otra.problemas.every(x => /ya está en ese mes con esa fecha/.test(x)), 'repetirlo con o sin sufijo entró: ' + json(otra));
      const dic = await M.crearMes(CLIENTE, '2026-12', [{ nombre: 'XD 1.1 DIC', tipo: 'Foto', fecha: '2026-12-02T13:00' }]); ok(dic && dic.ok, json(dic));
      igual(dic.publicaciones[0].nombre, 'XD 1.1', 'en diciembre de 2026, con sufijo');
    } finally { await limpiar(); }
  });

  prueba('XD3', 'Mover una fecha (D-415, D-009): de diciembre a enero gana ENE y se renumera su semana; ⌘Z devuelve los nombres; de enero a febrero pasa a FEB; de vuelta, el de antes; en diciembre, sin sufijo', async () => {
    try {
      await xdTablero([xdPub('d1', 'XD 1.1', '2026-12-02'), xdPub('e1', 'XD 2.1', '2027-01-05'), xdPub('e2', 'XD 2.2', '2027-01-06')], { mes: '2026-12', meses: 3 });
      igual(xdNombres(), { d1: 'XD 1.1', e1: 'XD 2.1 ENE', e2: 'XD 2.2 ENE' }, 'al crearlo');
      igual(M.status().pendingRenames, 0, 'pendingRenames al crearlo');
      ok(M._test.setDate('d1', '2027-01-07T12:00:00.000+01:00') === true, 'no se movió');
      igual(xdNombres(), { d1: 'XD 2.3 ENE', e1: 'XD 2.1 ENE', e2: 'XD 2.2 ENE' }, 'de diciembre a enero');
      await M._test.histListo(); M._test.undo(); await espera(40);
      igual(xdNombres(), { d1: 'XD 1.1', e1: 'XD 2.1 ENE', e2: 'XD 2.2 ENE' }, '⌘Z');
      ok(M._test.setDate('e2', '2027-02-03T12:00:00.000+01:00') === true, 'no se movió a febrero');
      igual(xdNombres(), { d1: 'XD 1.1', e1: 'XD 2.1 ENE', e2: 'XD 1.1 FEB' }, 'de enero a febrero');
      ok(M._test.setDate('e2', '2027-01-06T12:00:00.000+01:00') === true, 'no volvió');
      igual(xdNombres(), { d1: 'XD 1.1', e1: 'XD 2.1 ENE', e2: 'XD 2.2 ENE' }, 'de vuelta a enero');
      ok(M._test.setDate('e1', '2026-12-03T12:00:00.000+01:00') === true, 'no se movió a diciembre');
      igual([xdNombres().e1, xdNombres().d1], ['XD 1.2', 'XD 1.1'], 'en diciembre de 2026');
      await M.flush();
      const rec = await M._in.idbGet('boards', M.board().key);
      igual(rec.slots.find(s => s.id === 'e1').name, 'XD 1.2', 'lo guardado');
    } finally { await limpiar(); }
  });

  prueba('XD4', 'El mes de su ciclo (D-415): con el ciclo del día 22, el 5 ene 2027 es del ciclo de diciembre (sin sufijo) y el 10 feb lleva ENE; una collab no cambia', async () => {
    try {
      const key = await xdTablero([xdPub('c0', 'XD 1.1', '2026-12-23'), xdPub('c1', 'XD 3.1', '2027-01-05'), xdPub('c2', 'XD 3.1', '2027-02-10'), xdPub('c3', 'COLLAB Otra Enero 1', '2027-02-05', 'Collab Reel')],
        { cliente: CLIENTE2, nombre: NOMBRE2, mes: '2026-12', meses: 2, cd: 22 });
      igual(key, `${CLIENTE2}-2026-12`, 'la clave');
      igual(xdNombres(), { c0: 'XD 1.1', c1: 'XD 3.1', c2: 'XD 3.1 ENE', c3: 'COLLAB Otra Enero 1' }, 'por su ciclo');
    } finally { await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 1, slots: [], past: [], force: true }); await limpiar(); }
  });

  prueba('XD5', 'Un cambio de tipo (D-415): «XD 2.1 ENE» a Reel es «XD Reel 2.1 ENE» y vuelve; el corto, «Reel 2.1»', async () => {
    try {
      await xdTablero([xdPub('x1', 'XD 2.1', '2027-01-05'), xdPub('x2', 'XD 2.2', '2027-01-06')]);
      igual(xdNombres().x1, 'XD 2.1 ENE', 'al crearlo');
      M._test.setType('x1', 'Reel'); await espera(30);
      igual([slot('x1').type, slot('x1').name, M._in.shortLabel(slot('x1').name, slot('x1').type)], ['Reel', 'XD Reel 2.1 ENE', 'Reel 2.1'], 'a Reel');
      M._test.setType('x1', 'Foto'); await espera(30);
      igual([slot('x1').name, M._in.shortLabel(slot('x1').name, 'Foto')], ['XD 2.1 ENE', 'Foto 2.1'], 'de vuelta');
      igual(xdNombres().x2, 'XD 2.2 ENE', 'la otra');
    } finally { await limpiar(); }
  });

  prueba('XD6', 'Abrir o mirar no escribe (D-415, D-253, D-267): un mes de 2027 guardado sin sufijo se enseña con él al abrirlo, sin renombrados pendientes; con la nube, abrirlo no escribe nada ni le da revisión nueva; en el móvil, igual y sin una escritura; se guarda con el siguiente cambio de verdad', async () => {
    try {
      const key = await xdTablero([xdPub('m1', 'XD 2.1', '2027-01-05'), xdPub('m2', 'XD 2.2', '2027-01-06')]);
      await M.flush();
      M._in.NUBE.activa = true;
      await M.open(key); await espera(300);
      await xdSinSufijo(key, 'xd6-rev');
      await M._in.diario.vaciar();
      await M.open(key); await espera(400);
      igual(xdNombres(), { m1: 'XD 2.1 ENE', m2: 'XD 2.2 ENE' }, 'abierto, sin el sufijo');
      igual(M.status().pendingRenames, 0, 'el sufijo es un renombrado pendiente');
      const dj = await M._in.diario.leer();
      ok(!dj.length, 'abrirlo escribió: ' + json(dj.map(e => [e.a, e.k])));
      igual((await M._in.idbGet('boards', key)).slots.map(s => [s.name, s.at]).sort(), [['XD 2.1', 'xd6-rev'], ['XD 2.2', 'xd6-rev']], 'lo guardado cambió al abrirlo');
      // el móvil, mirando
      M._in.NUBE.activa = false;
      await enMovil(async () => {
        const esc = contarEscrituras(), v = await M._in.movil.mirar(key); await espera(200);
        igual(esc.total, 0, 'mirar escribió: ' + esc.de.join(', '));
        const p = v.posts.find(x => x.id === 'm1');
        igual([p.nombre, p.corto], ['XD 2.1 ENE', 'Foto 2.1'], 'el móvil');
      });
      // un cambio de verdad lo guarda con su sufijo (otra vez sin él: volver del móvil reabre y, sin la nube, guarda)
      M._in.NUBE.activa = true;
      await M.open(key); await espera(300);
      await xdSinSufijo(key); await M._in.diario.vaciar();
      await M.open(key); await espera(300);
      ok(!(await M._in.diario.leer()).length, 'abrirlo otra vez escribió');
      M._test.setMemo('m1', 'un cambio de verdad'); await M.flush();
      ok((await M._in.diario.leer()).some(e => e.a === 'boards' && e.k === key), 'el cambio de verdad no se apuntó');
      const rec = await M._in.idbGet('boards', key);
      igual(rec.slots.map(s => [s.name, s.notionName]).sort(), [['XD 2.1 ENE', 'XD 2.1 ENE'], ['XD 2.2 ENE', 'XD 2.2 ENE']], 'el cambio de verdad no guardó el sufijo');
    } finally { await nbLimpiar(); await limpiar(); }
  });

  prueba('XD7', 'Lo que va a la web del cliente no cambia (D-415): el nombre corto, la versión y la firma de cada publicación son los mismos con el sufijo que sin él; el resumen de «Cómo fue» se envía sin sufijo', async () => {
    try {
      relojEn('2027-02-10T10:00:00+01:00');
      await xdTablero([xdPub('w1', 'XD 2.1', '2027-01-05'), xdPub('w2', 'XD Reel 2.2', '2027-01-06', 'Reel')]);
      const res = IF_RES('2027-01'); res.posts[0].nombre = 'XD 2.1 ENE'; res.posts[1].nombre = 'XD Reel 2.2 ene';   // también uno a mano
      const ri = await M.informe.cargar(CLIENTE, '2027-01', { resumen: res }); ok(ri && ri.ok, 'informe: ' + json(ri));
      const ver = P => JSON.stringify(P.publicaciones.map(p => [p.fila.nombre, p.version, p.firmaFotos, p.firma]));
      const P1 = await M.web.paquete(M.board()); ok(P1 && !P1.error, json(P1 && P1.error));
      igual(P1.publicaciones.map(p => p.fila.nombre).sort(), ['Foto 2.1', 'Reel 2.2'], 'los nombres enviados');
      const m1 = P1.meses.find(m => m.mes === '2027-01');
      igual(m1 && m1.resumen.posts.slice(0, 2).map(p => p.nombre), ['XD 2.1', 'XD Reel 2.2'], 'el resumen con su sufijo');
      M._test.setSlot('w1', { name: 'XD 2.1', notionName: 'XD 2.1' }); M._test.setSlot('w2', { name: 'XD Reel 2.2', notionName: 'XD Reel 2.2' });
      const P2 = await M.web.paquete(M.board());
      igual(ver(P1), ver(P2), 'la versión o la firma cambian con el sufijo');
    } finally { M._test.reloj(RELOJ_PRUEBAS); await limpiar(); }
  });

  prueba('XD8', 'Exportar e importar (D-415, D-060): IndexedDB 34 y archivo v29 con el sufijo; un archivo v28 de un mes de 2027 sin sufijo se importa y al abrirlo lo lleva, sin renombrados pendientes', async () => {
    try {
      const key = await xdTablero([xdPub('i1', 'XD 2.1', '2027-01-05')]);
      await M.flush();
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo'); igual([V_ARCHIVO, M._in.xfer.IDB], [39, 44], 'las versiones');   // al día a propósito: v39 e IndexedDB 44 desde la 5.34 (D-858); v38 e IndexedDB 43 desde la 5.32 (D-836); v37 e IndexedDB 42 desde la 5.23 (D-783); v36 e IndexedDB 41 desde la 5.15 (D-732); v35 e IndexedDB 40 desde la 5.08 (D-645); v34 e IndexedDB 39 desde la 5.07 (D-637); v33 e IndexedDB 38 desde la 5.00 (D-599); v32 e IndexedDB 37 desde la 4.99 (D-590); v31 e IndexedDB 36 desde la 4.77 (D-471); v30 e IndexedDB 35 desde la 4.73 (D-430)
      igual(d.boards.find(b => b.key === key).slots[0].name, 'XD 2.1 ENE', 'el archivo sin el sufijo');
      const v28 = JSON.parse(JSON.stringify(d)); v28.v = 28;
      v28.boards.forEach(b => (b.slots || []).forEach(s => { s.name = 'XD 2.1'; if (s.notionName != null) s.notionName = 'XD 2.1'; }));
      await sinMes(key);
      const r = await M.importData(v28, { confirm: false }); ok(r && !r.error, 'el archivo v28 no se importó: ' + json(r));
      await M.open(key);
      igual([slot('i1').name, M.status().pendingRenames], ['XD 2.1 ENE', 0], 'al abrirlo');
    } finally { await limpiar(); }
  });

  prueba('XD9', '«Cómo fue» (D-415): la gráfica y su tabla no enseñan el sufijo de un nombre guardado con él', async () => {
    try {
      relojEn('2027-02-10T10:00:00+01:00');
      await xdTablero([xdPub('g1', 'XD 1.1', '2027-02-03')], { mes: '2027-02' });
      const res = IF_RES('2027-01'); res.posts[1].nombre = 'XD Reel 2.2 ENE';
      const ri = await M.informe.cargar(CLIENTE, '2027-01', { resumen: res }); ok(ri && ri.ok, 'informe: ' + json(ri));
      await hasta(() => M.informeUI && M.informeUI.comoFue({ cliente: CLIENTE, mes: '2027-02' }), 4000, '«Cómo fue»');
      const h = M.informeUI.comoFue({ cliente: CLIENTE, mes: '2027-02' });
      ok(h.includes('XD Reel 2.2') && !/XD Reel 2\.2 ENE/.test(h), '«Cómo fue» con el sufijo: ' + h.slice(0, 300));
    } finally { M._test.reloj(RELOJ_PRUEBAS); await limpiar(); }
  });

  prueba('XD10', 'En el iPhone a 375 px (D-415, revisión estética): una fila de publicación recoge primero su mes, después corta el nombre y nunca la pastilla de su tipo', async () => {
    try {
      const key = await xdTablero([xdPub('p1', 'XD NOMBRE MUY LARGUISIMO 2.1', '2027-01-05'), xdPub('p2', 'XD NOMBRE MUY LARGUISIMO Reel 2.2', '2027-01-06', 'Reel'), xdPub('p3', 'XD 2.3', '2027-01-07', 'Carrusel')]);
      await M.flush();
      await enMovilPagina(async () => {
        await irMovil(`#mes/${key}/lista`, '#movil .mv-pt');
        const filas = [...W.document.querySelectorAll('#movil .mv-pt')];
        igual(filas.length, 3, 'las tres filas');
        for (const f of filas) {
          const t1 = f.closest('.t1').getBoundingClientRect(), ty = f.querySelector('.ty').getBoundingClientRect(), nm = f.querySelector('.mv-pnom'), mes = f.querySelector('.mv-pmes');
          ok(ty.width > 20 && ty.right <= t1.right + 0.5, 'la pastilla del tipo se corta: ' + json([ty.left, ty.right, t1.right]));
          ok(mes && /ENE/.test(mes.textContent), 'sin su mes aparte: ' + f.innerHTML.slice(0, 200));
          const pn = f.querySelector('.mv-pn').getBoundingClientRect(), mr = mes.getBoundingClientRect(), fuera = mr.top >= pn.bottom - 0.5, dentro = mr.right <= pn.right + 0.5 && mr.bottom <= pn.bottom + 0.5;
          ok(fuera || dentro, 'el mes, a medias: ' + json([mr.left, mr.right, mr.top, pn.right, pn.bottom]));
          if (nm.scrollWidth > nm.clientWidth + 1) ok(fuera, 'se cortó el nombre antes de recoger el mes');
        }
        const largo = filas[0].querySelector('.mv-pnom');
        ok(largo.scrollWidth > largo.clientWidth + 1 && W.getComputedStyle(largo).textOverflow === 'ellipsis', 'el nombre largo no se corta con «…»');
        const corto = filas.find(f => /XD 2\.3/.test(f.textContent)), nc = corto.querySelector('.mv-pnom');
        ok(nc.scrollWidth <= nc.clientWidth + 1, 'un nombre corto se corta: «' + nc.textContent + '»');
        ok(/XD NOMBRE MUY LARGUISIMO 2\.1 ENE/.test(filas.map(f => f.textContent).join(' ')), 'sin el nombre entero en el texto: ' + filas.map(f => f.textContent).join(' | '));
      }, { w: 375, h: 812 });
    } finally { await limpiar(); }
  });

  prueba('XD11', 'El mes solo no es un renombrado (D-415, revisión del lote 4): «XD 1.1» del 1 ene 2027 al 1 feb 2027 es «XD 1.1 FEB» sin renombrados pendientes; volver a cargar el mes con el nombre sin su mes no dice que se descartó el cambio hecho aquí', async () => {
    try {
      await xdTablero([xdPub('q1', 'XD 1.1', '2027-01-01')], { meses: 2 });
      ok(M._test.setDate('q1', '2027-02-01T12:00:00.000+01:00') === true, 'no se movió');
      igual([slot('q1').name, M.status().pendingRenames], ['XD 1.1 FEB', 0], 'a febrero');
      await M.flush();
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2027-01', months: 2, slots: [xdPub('q1', 'XD 1.1', '2027-01-01')], past: [], force: true });
      await espera(60);
      ok(!/se descarta el cambio hecho aquí/.test(toasts()), 'un aviso falso: ' + toasts());
      igual([slot('q1').name, M._in.localDay(slot('q1').date)], ['XD 1.1 FEB', '2027-02-01'], 'se perdió el cambio hecho aquí');
    } finally { await limpiar(); }
  });

  prueba('XD12', 'Una campaña (D-415, revisión del lote 4): sus publicaciones del feed llevan su mes para Kevin, también de un tablero guardado sin él; en su «Vista cliente», sin él', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await xdSinSufijo(`${CLIENTE}-2027-01`);   // guardado por una Mesa de antes de la 4.68
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp();
      await cnAbre(id);
      const E = cnTxt(q('[data-ap="entregables"]'));
      ok(/Foto 1\.2 ENE/.test(E) && /Reel 1\.1 FEB/.test(E), 'sin su mes para Kevin: ' + E);   // la 1.1 de enero, publicada, va plegada en «En el feed»
      await cvVc(id);
      const V = cnTxt(q('[data-ap="entregables"]'));
      ok(/Foto 1\.2/.test(V) && /Reel 1\.1/.test(V) && !/\d\.\d (ENE|FEB)/.test(V), 'su cliente ve el mes: ' + V);
    } finally { await cnFin(); }
  });

  prueba('XD13', 'Un nombre con su mes a mano entra en su semana (D-415, segunda revisión del lote 4): en una semana con una publicación movida, crearMes con «XD 2.1 ene» a las 09:00 renumera las dos (2.1 y 2.2), sin repetir número', async () => {
    try {
      await xdTablero([xdPub('k1', 'XD 2.1', '2027-01-05')]);
      ok(M._test.setDate('k1', '2027-01-04T13:00:00.000+01:00') === true, 'no se movió');
      igual(slot('k1').name, 'XD 2.1 ENE', 'movida dentro de su semana');
      await M.flush();
      const r = await M.crearMes(CLIENTE, '2027-01', [{ nombre: 'XD 2.1 ene', tipo: 'Foto', fecha: '2027-01-04T09:00' }]); ok(r && r.ok, 'crearMes: ' + json(r));
      const nueva = r.publicaciones[0].id;
      igual([slot(nueva).name, slot('k1').name], ['XD 2.1 ENE', 'XD 2.2 ENE'], 'las dos de la semana');
      igual(r.publicaciones[0].nombre, 'XD 2.1 ENE', 'lo que devuelve');
    } finally { await limpiar(); }
  });

  // ---------- lote 5 de «Cambios Mesa 5.0»: la web del cliente al día (D-418 a D-420) ----------
  const xePid = async id => [...new Uint8Array(await W.crypto.subtle.digest('SHA-256', new TextEncoder().encode(CLIENTE + '|' + id)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  const XE_NOV = `${CLIENTE}-${MES}`, XE_DIC = `${CLIENTE}-2026-12`;
  async function xeDos() {   // noviembre y diciembre del cliente, los dos enviados; noviembre abierto
    await tablero([pub(1), pub(2)]);
    await abrirMes([pub(7, 'Foto', 9, '2026-12')], '2026-12');
    await M.open(XE_NOV);
    wbSesion();
    ok((await M.web.enviar()).ok, 'no se envió noviembre');
    await M.open(XE_DIC); ok((await M.web.enviar()).ok, 'no se envió diciembre'); await M.open(XE_NOV);
    M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar los dos meses: ' + json(M.web.estado().grupos));
  }
  const xeEnDic = async fn => { await M.open(XE_DIC); await fn(); await M.flush(); await M.open(XE_NOV); M.web._test.olvidar(); await M.web.repasar(); };
  const xeAviso = () => q('.toasts .toast[data-msg="web-ojo"]');

  prueba('XE1', 'Un indicador por cliente (D-418): desde noviembre cuenta lo de diciembre; la lista va por mes, el abierto primero, con el título de cada mes; una publicación de otro mes se abre en su tablero; «Enviar todo» los envía todos', async () => {
    await conWeb(async sv => {
      await xeDos(); const xe7 = await xePid('r7-2026-12'), xe1 = await xePid('r1');
      await xeEnDic(() => ok(M._test.setDate('r7-2026-12', '2026-12-10T13:00:00.000+01:00') === true, 'no se movió'));
      let g = M.web.estado().grupos;
      ok(g.length === 1 && g[0].key === XE_DIC && g[0].n === 1 && /Diciembre/.test(g[0].titulo), 'diciembre no cuenta desde noviembre: ' + json(g));
      M._in.render(); await espera(60); igual(+(inPill() || {}).textContent, 1, 'la pastilla');
      await inAbrir();
      const t = q('.detail[data-dlg="venc"] .avsec[data-sec="web"] .avmh'); ok(t && /Diciembre/.test(t.textContent) && /1$/.test(t.textContent.trim()), 'sin el título del mes: ' + (t && t.textContent));
      const b = q('.detail[data-dlg="venc"] .avsec[data-sec="web"] li [data-cal="av-abrir"]'); ok(b && b.dataset.key === XE_DIC, 'la fila no lleva su tablero');
      igual((q('.detail[data-dlg="venc"] .avpie [data-web="enviar"]') || {}).textContent, 'Enviar', 'con un mes, «Enviar»');
      b.click(); await hasta(() => M._in.S && M._in.S.key === XE_DIC && q('.detail[data-slot="r7-2026-12"]:not([hidden])'), 4000, 'que se abra en su tablero');
      M._in.closeDetail(); await M.open(XE_NOV);
      // a change here too: two months, the open one first, «Enviar todo»
      ok(M._test.setDate('r1', `${MES}-20T12:00:00.000+01:00`) === true, 'no se movió r1'); await M.flush(); await M.web.repasar();
      g = M.web.estado().grupos; igual(g.map(x => x.key).join(' '), `${XE_NOV} ${XE_DIC}`, 'el abierto primero');
      M._in.render(); await espera(60); await inAbrir();
      igual(qa('.detail[data-dlg="venc"] .avsec[data-sec="web"] .avmh').length, 2, 'un título por mes');
      igual((q('.detail[data-dlg="venc"] .avpie [data-web="enviar"]') || {}).textContent, 'Enviar todo', '«Enviar todo»'); M._in.closeDetail();
      const r = await M.web.enviarTodo(); ok(r.ok && r.meses.length === 2, 'enviar todo: ' + json(r));
      await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar todo');
      const p7 = sv.db.publicaciones.find(x => x.pid === xe7), p1 = sv.db.publicaciones.find(x => x.pid === xe1);
      ok(p7 && /^2026-12-10T12:00/.test(p7.fecha) && p1 && new RegExp('^' + MES + '-20T11:00').test(p1.fecha), 'no llegaron los dos meses: ' + json([p7, p1]));
    });
  });

  prueba('XE2', 'Un mes que su web aún no tiene (D-418): una fila «… · aún no está en su web» con su propio «Enviar», que no suma sus publicaciones ni entra en «Enviar todo»; uno ya pasado solo sale con él abierto', async () => {
    await tablero([pub(1), pub(2)]);
    await abrirMes([pub(7, 'Foto', 9, '2026-12')], '2026-12');
    await abrirMes([pub(5, 'Foto', 9, '2026-09')], '2026-09');   // septiembre: ya pasado (la batería va el 1 oct 2026)
    await M.open(XE_NOV);
    await conWeb(async sv => {
      wbSesion(); ok((await M.web.enviar()).ok, 'no se envió noviembre');
      M.web._test.olvidar(); await M.web.repasar();
      let g = M.web.estado().grupos;
      ok(g.length === 1 && g[0].key === XE_DIC && g[0].nunca && g[0].n === 1, 'diciembre no es una fila aparte (o salió septiembre): ' + json(g));
      M._in.render(); await espera(60); await inAbrir();
      const f = inFilas('web'); ok(f.length === 1 && /Diciembre 2026 · aún no está en su web/.test(f[0].textContent) && f[0].querySelector('[data-web="enviar-mes"]'), 'la fila: ' + (f[0] && f[0].textContent));
      ok(!q('.detail[data-dlg="venc"] .avpie [data-web="enviar"]'), 'con solo un mes nunca enviado, «Enviar»'); M._in.closeDetail();
      // «Enviar todo» doesn't take it
      ok(M._test.setDate('r1', `${MES}-20T12:00:00.000+01:00`) === true, 'no se movió r1'); await M.flush(); await M.web.repasar();
      const r = await M.web.enviarTodo(); ok(r.ok && r.meses.join() === XE_NOV, 'enviar todo: ' + json(r));
      const p7 = await xePid('r7-2026-12');
      ok(!sv.db.publicaciones.some(x => x.pid === p7), '«Enviar todo» envió diciembre');
      // its own «Enviar»
      M.web._test.olvidar(); await M.web.repasar(); M._in.render(); await espera(60); await inAbrir();
      q('.detail[data-dlg="venc"] [data-web="enviar-mes"]').click();
      await hasta(() => sv.db.publicaciones.some(x => x.pid === p7) && !M.web.estado().enviando, 4000, 'que llegue diciembre');
      M._in.closeDetail(); M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar diciembre');
      // September, open: its own row
      await M.open(`${CLIENTE}-2026-09`); M.web._test.olvidar(); await M.web.repasar();
      g = M.web.estado().grupos; ok(g.length === 1 && g[0].key === `${CLIENTE}-2026-09` && g[0].nunca, 'abierto, septiembre no sale: ' + json(g));
      await M.open(XE_NOV);
    });
  });

  prueba('XE3', 'Lo que no es de un mes cuenta una vez (D-418): un cobro nuevo es una sola fila «Su ficha, su plan o sus pagos», no una por mes; «Enviar todo» lo manda una vez', async () => {
    await conWeb(async sv => {
      await xeDos();
      const r0 = await M.cobros.cargar([{ cliente: CLIENTE, periodo: '2026-09', importe: 100, factura: 'XE-1', emitida: '2026-09-15', vence: '2026-09-25' }]); ok(r0 && !r0.error, 'el cobro: ' + json(r0));
      M.web._test.olvidar(); await M.web.repasar();
      const g = M.web.estado().grupos;
      ok(g.length === 1 && g[0].key === '@cli' && g[0].n === 1, 'el cobro no es una sola fila: ' + json(g));
      M._in.render(); await espera(60); await inAbrir();
      const f = inFilas('web'); ok(f.length === 1 && /Su ficha, su plan o sus pagos/.test(f[0].textContent), 'la fila: ' + (f[0] && f[0].textContent)); M._in.closeDetail();
      const n0 = sv.pedidos.length, r = await M.web.enviarTodo(); ok(r.ok, 'enviar todo: ' + json(r));
      igual(sv.pedidos.slice(n0).filter(x => x.met === 'POST' && /^\/rest\/v1\/pagos/.test(x.ruta)).length, 1, 'los pagos, una vez');
      ok(sv.db.pagos.some(x => x.factura === 'XE-1'), 'el cobro no llegó');
      await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar');
    });
  });

  prueba('XE4', 'Programada y Publicada (D-419): a su hora no cuenta; a mano, solo su estado y sin preguntar, después de leer lo que decidió el cliente; si no se puede, queda con su porqué y no se reintenta', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 9), pub(2, 'Foto', 20), pub(3, 'Foto', 21), pub(4, 'Foto', 22)]);
      await porAprobar(['r1', 'r2', 'r3', 'r4'], 'xe4');
      for (const id of ['r1', 'r2', 'r3', 'r4']) M.setEstado(id, 'aprobado');
      relojEn('2026-11-08T10:00:00+01:00'); M.setEstado('r1', 'programado'); M.setEstado('r2', 'programado');   // programadas antes de su hora
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió'); M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar');
        relojEn('2026-11-10T10:00:00+01:00');
        const de = async id => { const k = await xePid(id); return sv.db.publicaciones.find(x => x.pid === k); };
        // r1 passed at its time: Publicado in the Mesa, Programada in its web with its time gone (it shows it as published)
        M.setEstado('r1', 'publicado'); await M.flush();
        let n0 = sv.pedidos.length; M.web._test.olvidar(); await M.web.repasar();
        igual(M.web.estado().cambios, 0, 'a su hora cuenta como cambio');
        ok(!sv.pedidos.slice(n0).some(x => x.met === 'PATCH'), 'a su hora se envió');
        igual((await de('r1')).estado, 'programada', 'su web cambió');
        M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 1 } }); await M.flush(); M.web._test.olvidar(); await M.web.repasar(); M._in.render(); await espera(60); await inAbrir();   // its row, for the caption: «estado» only if the client sees another one (revisión del lote 5)
        const f1 = inFilas('web').find(li => /Foto 1\.1/.test(li.textContent)); ok(f1 && /caption/.test(f1.textContent) && !/estado/.test(f1.textContent), 'la fila dice el estado que ya enseña su web: ' + (f1 && f1.textContent)); M._in.closeDetail();
        ok((await M.web.enviar()).ok, 'no se envió el caption'); M.web._test.olvidar(); await M.web.repasar();
        // r2 by hand before its time, r3 marked Programado: only their state, without asking
        M.setEstado('r2', 'publicado'); M.setEstado('r3', 'programado'); await M.flush();
        n0 = sv.pedidos.length; M.web._test.olvidar(); await M.web.repasar();
        const pa = sv.pedidos.slice(n0).filter(x => x.met === 'PATCH');
        igual(pa.length, 2, 'no fueron solos: ' + json(sv.pedidos.slice(n0)));
        ok(pa.every(x => Object.keys(x.cuerpo).join() === 'estado'), 'llevó algo más que el estado: ' + json(pa));
        igual([(await de('r2')).estado, (await de('r3')).estado], ['publicada', 'programada'], 'su web');
        await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras ir solos');
        const e3 = (await M._in.idbAll('enviados')).find(r => r.cliente === CLIENTE && r.slot === 'r3'); igual(e3 && e3.estado, 'programada', 'lo enviado no se apuntó');
        // a decision of the client not read yet, on the open board: read first («ya la habías movido»), then its state goes
        const p4 = await de('r4');
        sv.db.aprobaciones.push({ id: 'xe4a', cliente_id: CLIENTE, pid: p4.pid, version: p4.version, decision: 'cambios', motivo: 'otra foto', diapositiva: null, autor_nombre: 'Ana', hora: new Date(Date.now() + 1000).toISOString() });
        M.setEstado('r4', 'programado'); await M.flush();
        M.web._test.olvidar(); await M.web.repasar();
        igual((await de('r4')).estado, 'aprobada', 'fue antes de leer lo que decidió el cliente');
        await M.web.repasar(); igual((await de('r4')).estado, 'programada', 'leído, no fue');
        // the network fails: it stays with why, and isn't tried again by itself
        const c = M.web._sb(), a0 = c.actualizar; c.actualizar = () => Promise.reject(new Error('sin red (prueba)'));
        try { M.setEstado('r3', 'publicado'); await M.flush(); M.web._test.olvidar(); await M.web.repasar(); } finally { c.actualizar = a0; }
        n0 = sv.pedidos.length; M.web._test.olvidar(); await M.web.repasar();
        ok(!sv.pedidos.slice(n0).some(x => x.met === 'PATCH'), 'se reintentó solo');
        M._in.render(); await espera(60); await inAbrir();
        ok(inFilas('web').some(li => /no se envió sola/.test(li.textContent)), 'no dice por qué: ' + json(inFilas('web').map(li => li.textContent))); M._in.closeDetail();
        M.web._test.AUTO_MAL.clear();
      });
    } finally { relojVuelve(); }
  });

  prueba('XE5', 'El ojo de una sesión (D-420): «Lo verá … en su web · Deshacer» 10 s; sin deshacer, solo esa sesión; con «Deshacer», nada; con otros cambios de su web, «Queda por enviar» y nada', async () => {
    await tablero([pub(1)]); await sinTareas();
    await taSes('ss-xe5', { txt: 'Sesión XE5', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE], visible: false });
    try {
      await seListo(); await M.personal._p.cargarTK();
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió'); M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar');
        igual(sv.db.sesiones.length, 0, 'una sesión con el ojo tachado llegó');
        await paginaAbierta(); await seListo(); await seAbrir('ss-xe5');
        const n0 = sv.pedidos.length;
        seQ('[data-hj="ojo"]').click();
        let t = await hasta(xeAviso, 3000, 'el aviso');
        ok(/^Lo verá Cliente de prueba en su web/.test(t.textContent) && t.querySelector('button') && t.querySelector('button').textContent === 'Deshacer' && t.dataset.queda, 'el aviso: ' + t.textContent);
        igual(sv.db.sesiones.length, 0, 'se envió antes de los 10 s');
        await M.web._test.ojoYa();
        igual(sv.db.sesiones.map(x => x.id).join(), 'ss-xe5', 'no fue sola');
        ok(!sv.pedidos.slice(n0).some(x => /^\/rest\/v1\/(publicaciones|pagos|clientes|meses)/.test(x.ruta) && x.met !== 'GET'), 'fue algo más que la sesión: ' + json(sv.pedidos.slice(n0).filter(x => x.met !== 'GET').map(x => x.met + ' ' + x.ruta)));
        M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras ir sola');
        // «Deshacer»: the eye back, nothing goes
        seQ('[data-hj="ojo"]').click(); t = await hasta(() => { const x = xeAviso(); return x && /Dejará de verlo/.test(x.textContent) && x; }, 3000, 'el aviso al cerrarlo');
        t.querySelector('button').click(); await hasta(async () => (await seRec('ss-xe5')).sesion.visible !== false, 3000, 'que vuelva el ojo');
        await M.web._test.ojoYa(); igual(sv.db.sesiones.length, 1, '«Deshacer» envió');
        // other changes of its web: it says so and nothing goes
        await taSes('ss-xe5b', { txt: 'Otra XE5', fecha: `${MES}-14`, hora: '10:00', clientes: [CLIENTE], visible: true });
        await M.personal._p.cargarTK(); M.web._test.olvidar(); await M.web.repasar();
        seQ('[data-hj="ojo"]').click(); t = await hasta(() => { const x = xeAviso(); return x && /Queda por enviar/.test(x.textContent) && x; }, 3000, 'el aviso de «Queda por enviar»');
        await M.web._test.ojoYa(); ok(sv.db.sesiones.some(x => x.id === 'ss-xe5') && !sv.db.sesiones.some(x => x.id === 'ss-xe5b'), 'fue sola con otros cambios: ' + json(sv.db.sesiones.map(x => x.id)));
      });
    } finally { M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('XE6', 'Lo aprobado de otro mes (D-418, revisión del lote 5): una publicación Aprobada con su encuadre, en un mes que no está abierto, no cuenta como «por aprobar» y «Enviar todo» no la cambia en su web', async () => {
    await tablero([pub(1)]);
    await abrirMes([pub(7, 'Foto', 9, '2026-12')], '2026-12');
    const f = (await poner('r7-2026-12', [await foto('xe6.jpg', 2400, 1600)]))[0];
    M._test.setCrop(f, 'r7-2026-12', { cx: 0.4, z: 1.3 });
    M.loadCaptions([{ slotId: 'r7-2026-12', options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]);
    M._test.setSlot('r7-2026-12', { caption: { ...slot('r7-2026-12').caption, pick: 0 } });
    M.setEstado('r7-2026-12', 'aprobado'); igual(M._in.estadoDe(slot('r7-2026-12')), 'aprobado', 'no se aprobó'); await M.flush();
    await conWeb(async sv => {
      wbSesion(); ok((await M.web.enviar()).ok, 'no se envió diciembre');
      await M.open(XE_NOV); ok((await M.web.enviar()).ok, 'no se envió noviembre');
      M.web._test.olvidar(); await M.web.repasar();
      igual(M.web.estado().cambios, 0, 'lo aprobado de diciembre cuenta desde noviembre: ' + json(M.web.avisos().web.map(h => h.replace(/<[^>]+>/g, ''))));
      ok(M._test.setDate('r1', `${MES}-20T12:00:00.000+01:00`) === true, 'no se movió r1'); await M.flush(); await M.web.repasar();
      ok((await M.web.enviarTodo()).ok, 'enviar todo');
      const k = await xePid('r7-2026-12'); igual((sv.db.publicaciones.find(x => x.pid === k) || {}).estado, 'aprobada', 'su web la vuelve a ver por aprobar');
    });
  });

  prueba('XE7', 'El ojo tras la 4.69 (D-420, revisión del lote 5): enviado solo cuando su web solo tenía la huella de antes, deja también la del cliente; un cobro después cuenta', async () => {
    await tablero([pub(1)]); await sinTareas();
    await taSes('ss-xe7', { txt: 'Sesión XE7', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE], visible: false });
    try {
      await seListo(); await M.personal._p.cargarTK();
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió');
        for (const r of ((await M._in.idbAll('enviados')) || []).filter(r => r.cliente === CLIENTE && /^~huella:@/.test(r.slot))) await M._in.idbDel('enviados', r.cliente + '|' + r.slot);   // como si se hubiera enviado con la 4.69
        await M._in.envLeer(); M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'con solo la huella de antes');
        await paginaAbierta(); await seAbrir('ss-xe7'); seQ('[data-hj="ojo"]').click();
        await hasta(() => { const x = xeAviso(); return x && /^Lo verá/.test(x.textContent); }, 3000, 'el aviso');
        await M.web._test.ojoYa(); igual(sv.db.sesiones.map(x => x.id).join(), 'ss-xe7', 'no fue sola');
        const r0 = await M.cobros.cargar([{ cliente: CLIENTE, periodo: '2026-09', importe: 100, factura: 'XE-7', emitida: '2026-09-15', vence: '2026-09-25' }]); ok(r0 && !r0.error, 'el cobro: ' + json(r0));
        M.web._test.olvidar(); await M.web.repasar();
        ok(M.web.estado().grupos.some(g => g.key === '@cli'), 'el cobro no cuenta tras el ojo: ' + json(M.web.estado().grupos));
      });
    } finally { M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('XE8', 'Dos decisiones del cliente sin leer de la misma publicación (D-419, revisión del lote 5): se leen una vez y su estado va solo, sin releer la conversación en cada repaso', async () => {
    await tablero([pub(1), pub(2)]);
    await porAprobar(['r1', 'r2'], 'xe8'); M.setEstado('r1', 'aprobado');
    await abrirMes([pub(7, 'Foto', 9, '2026-12')], '2026-12');
    await M.open(XE_NOV);
    await conWeb(async sv => {
      wbSesion(); ok((await M.web.enviar()).ok, 'no se envió noviembre');
      await M.open(XE_DIC); ok((await M.web.enviar()).ok, 'no se envió diciembre'); await M.open(XE_NOV);
      const k1 = await xePid('r1'), k7 = await xePid('r7-2026-12'), p1 = sv.db.publicaciones.find(x => x.pid === k1), p7 = sv.db.publicaciones.find(x => x.pid === k7);
      const h = s => new Date(Date.now() + s * 1000).toISOString();
      // a comment not read in December keeps «leído» before the two decisions of r1
      sv.db.comentarios.push({ id: 'xe8c', cliente_id: CLIENTE, pid: p7.pid, version: p7.version, diapositiva: null, texto: 'Una duda', autor_nombre: 'Ana', de_kevin: false, hora: h(1), resuelto: null });
      sv.db.aprobaciones.push({ id: 'xe8a', cliente_id: CLIENTE, pid: p1.pid, version: p1.version, decision: 'aprobada', motivo: null, diapositiva: null, autor_nombre: 'Ana', hora: h(2) },
        { id: 'xe8b', cliente_id: CLIENTE, pid: p1.pid, version: p1.version, decision: 'retirada', motivo: null, diapositiva: null, autor_nombre: 'Ana', hora: h(3) });
      M.setEstado('r1', 'programado'); await M.flush();
      const n0 = sv.pedidos.length;
      for (let i = 0; i < 4; i++) { M.web._test.olvidar(); await M.web.repasar(); }
      igual(sv.db.publicaciones.find(x => x.pid === k1).estado, 'programada', 'su estado no fue solo');
      const conv = sv.pedidos.slice(n0).filter(x => x.met === 'GET' && /^\/rest\/v1\/comentarios\?/.test(x.ruta)).length;
      ok(conv <= 2, 'releyó la conversación en cada repaso: ' + conv);
    });
  });

  prueba('XE9', 'El ojo ya enviado (D-420, revisión del lote 5): si «Enviar todo» lo manda en esos 10 s, a los 10 s no dice nada ni vuelve a enviar', async () => {
    await tablero([pub(1)]); await sinTareas();
    await taSes('ss-xe9', { txt: 'Sesión XE9', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE], visible: false });
    try {
      await seListo(); await M.personal._p.cargarTK();
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió');
        await paginaAbierta(); await seAbrir('ss-xe9'); seQ('[data-hj="ojo"]').click();
        await hasta(() => { const x = xeAviso(); return x && /^Lo verá/.test(x.textContent); }, 3000, 'el aviso');
        M.web._test.olvidar(); await M.web.repasar(); ok((await M.web.enviarTodo()).ok, 'enviar todo');
        const n0 = sv.pedidos.length; await M.web._test.ojoYa(); await espera(60);
        ok(!sv.pedidos.slice(n0).some(x => x.met !== 'GET'), 'volvió a enviar: ' + json(sv.pedidos.slice(n0).filter(x => x.met !== 'GET').map(x => x.ruta)));
        ok(!qa('.toasts .toast').some(t => /No se envió solo/.test(t.textContent)), 'dice que no se envió');
      });
    } finally { M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('XE10', 'Lo que no se puede leer (D-418, D-420, segunda revisión del lote 5): un tablero que no se lee deja «No se pudo leer su web», nunca «al día»; el ojo que no se puede contar no deja nada esperando, lo dice, y el ojo siguiente solo se deshace a sí mismo', async () => {
    await tablero([pub(1)]); await sinTareas();
    await taSes('ss-xe10', { txt: 'Sesión XE10', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE], visible: false });
    try {
      await seListo(); await M.personal._p.cargarTK();
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió');
        const wt = M._in.webTableros;
        try {
          M._in.webTableros = () => Promise.reject(new Error('no se pudo leer el tablero de prueba'));
          M.web._test.olvidar(); await M.web.repasar();
          ok(/no se pudo leer/.test(M.web.estado().error) && M.web.estado().cambios == null, '«al día» sin poder leer: ' + json(M.web.estado()));
          await paginaAbierta(); await seAbrir('ss-xe10'); seQ('[data-hj="ojo"]').click();
          await hasta(() => qa('.toasts .toast').some(x => /No se pudo contar su web/.test(x.textContent)), 3000, 'el aviso del fallo');
          ok(!xeAviso(), 'el aviso del ojo se quedó');
        } finally { M._in.webTableros = wt; }
        await M.web._test.ojoYa(); igual(sv.db.sesiones.length, 0, 'se envió el ojo que no se pudo contar');
        // the next eye (closing it): its «Deshacer» puts back only itself (open), not the one before
        seQ('[data-hj="ojo"]').click(); const a = await hasta(xeAviso, 3000, 'el aviso del ojo siguiente');
        a.querySelector('button').click(); await hasta(async () => (await seRec('ss-xe10')).sesion.visible !== false, 3000, 'que el ojo vuelva a estar abierto');
      });
    } finally { M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('XE11', 'Las líneas entre filas se ven también en oscuro (D-421, duda del lote 5): --line2 no es el color del fondo de las ventanas (--panel-2) ni de los paneles (--panel), ni en claro ni en oscuro', async () => {
    const raiz = D.documentElement, mesa = q('#mesa'), antes = raiz.dataset.theme;
    const color = v => { const x = D.createElement('i'); x.style.color = `var(${v})`; mesa.append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };
    try {
      for (const t of ['light', 'dark']) {
        raiz.dataset.theme = t;
        const l2 = color('--line2');
        ok(l2 !== color('--panel-2') && l2 !== color('--panel') && l2 !== color('--bg'), `en ${t}, --line2 (${l2}) es el color de un fondo`);
      }
    } finally { if (antes === undefined) delete raiz.dataset.theme; else raiz.dataset.theme = antes; }
  });

  // ---------- lote 6 de «Cambios Mesa 5.0»: el iPhone (D-423 a D-428) ----------
  prueba('XF9', 'Los iconos de «Nuevo» de un esporádico en el iPhone, a su tamaño (D-428; fallo de D-386: el SVG sin su caja llenaba la fila y la hoja no cabía)', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00'); const key = M.status().key;
    try {
      await epListo(); const { e } = await epCliente('xf9esp', 'Taller XF9'); paginaCerrada();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-19T10:00:00+01:00'); await M.movil.releer(); await irMovil('#esp/' + e.id, '#movil [data-a="espnuevo"]');
          clicCara('#movil [data-a="espnuevo"]'); const h = await hojaCara('[data-en="tarea"]', 'la hoja de «Nuevo»');
          const ics = [...h.querySelectorAll('.estado-op svg')]; ok(ics.length >= 2, 'la hoja sin iconos');
          for (const s of ics) { const r = s.getBoundingClientRect(); ok(r.width > 0 && r.width <= 24 && r.height <= 24, `un icono de ${Math.round(r.width)} × ${Math.round(r.height)} px`); }
          for (const b of h.querySelectorAll('.estado-op')) ok(b.getBoundingClientRect().height <= 60, 'una opción de ' + Math.round(b.getBoundingClientRect().height) + ' px de alto');
        } finally { await C.fin(); }
      });
    } finally { await epFin(); }
  });

  prueba('XF10', '«Eliminar» al deslizar una fila del iPhone, en terracota y no en rojo (D-427, sustituye en parte D-388: el rojo, solo para lo que va tarde)', async () => {
    const key = await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), r = { id: 'tkxf10tarea0001', tipo: 'tarea', txt: 'Tarea XF10', fecha: M._in.hoy(), creada: ahora, at: ahora };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(r, r.id));
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await M.movil.releer(); await irMovil('#tareas', '#movil .mv-dzw[data-dz="tkxf10tarea0001"]');
        const b = W.document.querySelector('#movil .mv-dzw[data-dz="tkxf10tarea0001"] [data-a="dzelim"]'); ok(b, 'sin «Eliminar»');
        const col = v => { const x = W.document.createElement('i'); x.style.color = `var(${v})`; W.document.getElementById('movil').append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };
        const fondo = W.getComputedStyle(b).backgroundColor;
        igual(fondo, col('--acc'), '«Eliminar» no va en terracota');
        ok(fondo !== col('--red-fijo') && fondo !== col('--red'), '«Eliminar» sigue en rojo');
        igual(W.getComputedStyle(b).color, col('--on-acc'), 'el texto de «Eliminar» no va sobre el terracota');
      } finally { await C.fin(); }
    });
    await sinTareas();
  });

  // the core's operations of lot 6, applied as the iPhone's queue does (with the Mesa held a moment)
  const xfAplica = async op => { M._in.movil.turno(true); try { return await M._in.movil.aplicar(op); } finally { M._in.movil.turno(false); } };
  const xfCamp = async id => M._in.idbGet('campanas', id);

  prueba('XF2', 'La campaña desde el iPhone, en el núcleo (D-423): cmpItem crea (con su id puesto en el iPhone: dos veces, una), cambia (con lo visto: lo cambiado en otro aparato es un choque; lo mismo, hecho), borra (ya borrado: hecho) y devuelve en su sitio entregables, acciones, creadores y fechas, con las reglas del Mac (nombre, fecha, https, ni correo ni teléfono, el nombre de otro cliente, el día clave)', async () => {
    try {
      const { id, key } = await mvCmp();
      await epCliente('xf2esp', 'Taller XF2', { sinCobro: true });
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          const I = M._in.movil, ent = I.cmpId('ent'), acc = I.cmpId('acc'), cre = I.cmpId('cre'), hito = I.cmpId('hito');
          ok(/^[0-9a-f]{16}$/.test(ent) && /^a-[0-9a-f]{8}$/.test(acc) && /^k-[0-9a-f]{8}$/.test(cre) && /^h-[0-9a-f]{8}$/.test(hito), 'los ids nuevos: ' + json([ent, acc, cre, hito]));
          const item = (k, o) => ({ slot: id, campo: 'cmpItem', valor: { k, ...o } });
          // nuevos
          ok((await xfAplica(item('ent', { id: ent, accion: 'nueva', v: { nombre: 'Reel del torneo', tipo: 'Reel', cuando: { d: 6 }, enlace: 'https://ejemplo.test/v' } }))).ok, 'el entregable nuevo');
          const r2 = await xfAplica(item('ent', { id: ent, accion: 'nueva', v: { nombre: 'Reel del torneo', tipo: 'Reel', cuando: { d: 6 } } })); ok(r2.ok && r2.ya, 'dos veces no es una: ' + json(r2));
          ok((await xfAplica(item('acc', { id: acc, accion: 'nueva', v: { txt: 'Bono de 10 por 8', cuando: 'en la preventa' } }))).ok, 'la acción nueva');
          ok((await xfAplica(item('cre', { id: cre, accion: 'nueva', v: { quien: '@nuevo.ejemplo', entrega: '6 historias', recibe: 'Un mes', derechos: true } }))).ok, 'el creador nuevo');
          ok((await xfAplica(item('hito', { id: hito, accion: 'nueva', v: { nombre: 'Fiesta', cuando: { fecha: '2027-02-20' }, dias: 2 } }))).ok, 'la fecha nueva');
          let c = await xfCamp(id);
          const e1 = c.entregables.find(x => x.id === ent);
          igual([e1.nombre, e1.tipo, e1.d, e1.fecha, e1.grupo, e1.estado, e1.enlace], ['Reel del torneo', 'Reel', 6, undefined, '', 'pendiente', 'https://ejemplo.test/v'], 'el entregable guardado');
          igual(c.entregables.filter(x => x.id === ent).length, 1, 'el entregable dos veces');
          igual([c.acciones[0].id, c.acciones[0].estado, c.acciones[0].cuando], [acc, 'idea', 'en la preventa'], 'la acción nueva no va arriba, como en el Mac');
          igual(c.creadores.find(x => x.id === cre).derechos, true, 'los derechos del creador');
          igual([c.hitos.find(x => x.id === hito).fecha, c.hitos.find(x => x.id === hito).dias], ['2027-02-20', 2], 'la fecha nueva guardada');
          // cambiar: con lo visto
          const op1 = { ...item('ent', { id: ent, accion: 'cambiar', v: { nombre: 'Reel del torneo final', estado: 'aprobar' } }), visto: { nombre: 'Reel del torneo', estado: 'pendiente' } };
          igual(await I.valor(op1), { v: { nombre: 'Reel del torneo', estado: 'pendiente' } }, 'lo visto de un entregable');
          ok((await xfAplica(op1)).ok, 'cambiar un entregable');
          c = await xfCamp(id); igual([c.entregables.find(x => x.id === ent).nombre, c.entregables.find(x => x.id === ent).estado], ['Reel del torneo final', 'aprobar'], 'el cambio no se guardó');
          const r3 = await xfAplica(op1); ok(r3.ok && r3.ya, 'lo mismo otra vez no es «hecho»: ' + json(r3));
          const ch = await xfAplica({ ...item('ent', { id: ent, accion: 'cambiar', v: { nombre: 'Otro nombre' } }), visto: { nombre: 'Reel del torneo' } });
          ok(ch.choque && ch.choque.ahora.nombre === 'Reel del torneo final', 'lo cambiado en otro aparato no es un choque: ' + json(ch));
          igual((await xfCamp(id)).entregables.find(x => x.id === ent).nombre, 'Reel del torneo final', 'el choque escribió');
          ok((await xfAplica({ ...item('acc', { id: 'a-2', accion: 'cambiar', v: { estado: 'si', cuando: 'marzo' } }), visto: { estado: 'idea', cuando: '' } })).ok, 'cambiar una acción');
          ok((await xfAplica({ ...item('cre', { id: 'k-1', accion: 'cambiar', v: { derechos: false } }), visto: { derechos: true } })).ok, 'cambiar un creador');
          ok((await xfAplica({ ...item('hito', { id: 'h-to', accion: 'cambiar', v: { cuando: { d: 6 }, dias: 3 } }), visto: { cuando: { d: 5 }, dias: 2 } })).ok, 'cambiar una fecha');
          c = await xfCamp(id); igual([c.acciones.find(x => x.id === 'a-2').cuando, c.creadores.find(x => x.id === 'k-1').derechos, c.hitos.find(x => x.id === 'h-to').d, c.hitos.find(x => x.id === 'h-to').dias], ['marzo', false, 6, 3], 'los cambios');
          // las reglas del Mac
          const mal = async (k, o, v, vis) => (await xfAplica({ ...item(k, { ...o, v }), ...(vis !== undefined ? { visto: vis } : {}) })).error;
          igual(await mal('ent', { id: I.cmpId('ent'), accion: 'nueva' }, { nombre: '  ', cuando: { d: 1 } }), 'Ponle un nombre.', 'un entregable sin nombre');
          igual(await mal('ent', { id: I.cmpId('ent'), accion: 'nueva' }, { nombre: 'Sin fecha' }), 'Ponle una fecha.', 'un entregable sin fecha');
          igual(await mal('ent', { id: ent, accion: 'cambiar' }, { enlace: 'http://ejemplo.test' }, { enlace: 'https://ejemplo.test/v' }), 'El enlace tiene que empezar por «https://».', 'un enlace sin https');
          igual(await mal('acc', { id: I.cmpId('acc'), accion: 'nueva' }, { txt: '' }), 'Una acción necesita un texto.', 'una acción vacía');
          igual(await mal('cre', { id: I.cmpId('cre'), accion: 'nueva' }, { quien: 'alguien@correo.test' }), 'Solo su @ o su nombre público: ni correo ni teléfono.', 'un creador con correo');
          igual(await mal('hito', { id: 'h-ap', accion: 'cambiar' }, { cuando: { fecha: '2027-03-01' } }, { cuando: { d: 0 } }), 'El día clave se mueve en el escritorio.', 'mover el día clave');
          igual(await mal('hito', { id: 'h-ap', accion: 'borrar' }, undefined, { existe: true }), 'El día clave no se borra.', 'borrar el día clave');
          ok(/Taller XF2/.test(await mal('ent', { id: I.cmpId('ent'), accion: 'nueva' }, { nombre: 'Fotos para Taller XF2', cuando: { d: 2 } }) || ''), 'el nombre de otro cliente pasa');
          ok(!(await xfCamp(id)).entregables.some(x => /Fotos para Taller|Sin fecha/.test(x.nombre)), 'lo rechazado se guardó');
          igual(await mal('ent', { id: 'no-es-un-id', accion: 'nueva' }, { nombre: 'X', cuando: { d: 1 } }), 'id no válido', 'un id que no es suyo');
          // borrar y devolver
          const antes = (await xfCamp(id)).entregables.map(x => x.id), pos = antes.indexOf('e000000000000002'), e2 = (await xfCamp(id)).entregables[pos];
          ok((await xfAplica({ ...item('ent', { id: 'e000000000000002', accion: 'borrar' }), visto: { existe: true } })).ok, 'borrar un entregable');
          ok(!(await xfCamp(id)).entregables.some(x => x.id === 'e000000000000002'), 'no se borró');
          const r4 = await xfAplica({ ...item('ent', { id: 'e000000000000002', accion: 'borrar' }), visto: { existe: true } }); ok(r4.ok, 'borrar lo ya borrado: ' + json(r4));
          ok((await xfAplica({ ...item('ent', { id: 'e000000000000002', accion: 'devolver', v: e2, pos }), visto: null })).ok, 'devolverlo');
          igual((await xfCamp(id)).entregables.map(x => x.id), antes, 'no vuelve a su sitio');
          ok((await xfAplica({ ...item('hito', { id: 'h-pv', accion: 'borrar' }), visto: { existe: true } })).ok, 'borrar una fecha');
          igual((await xfCamp(id)).grupos.find(g => g.id === 'g-1').hasta, '', 'el grupo sigue acabando en la fecha borrada (como el Mac)');
          // «Deshacer» of a date closes its groups again (revisión en frío), and gives back what today's rules would not take
          ok((await xfAplica({ ...item('hito', { id: 'h-pv', accion: 'devolver', v: { id: 'h-pv', nombre: 'Preventa', d: -30 }, pos: 1, grupos: ['g-1'] }), visto: null })).ok, 'devolver la fecha');
          igual((await xfCamp(id)).grupos.find(g => g.id === 'g-1').hasta, 'h-pv', 'el grupo no vuelve a acabar en la fecha devuelta');
          ok((await xfAplica({ ...item('ent', { id: 'e000000000000009', accion: 'devolver', v: { id: 'e000000000000009', nombre: 'Sin fecha de antes', tipo: 'Otro', estado: 'pendiente' }, pos: 0 }), visto: null })).ok, 'devolver uno sin fecha (de antes de las reglas) se pierde');
          ok((await xfCamp(id)).entregables.some(x => x.id === 'e000000000000009'), 'devuelto, no está');
          // a rule it already broke doesn't stop changing another field (segunda ronda: guardado a medias)
          ok((await xfAplica({ ...item('ent', { id: 'e000000000000009', accion: 'cambiar', v: { nombre: 'Sin fecha, renombrado' } }), visto: { nombre: 'Sin fecha de antes' } })).ok, 'cambiar el nombre de uno sin fecha');
          igual((await xfCamp(id)).entregables.find(x => x.id === 'e000000000000009').nombre, 'Sin fecha, renombrado', 'su nombre');
          // what the iPhone's sheets edit, from campanas.js (D-423): each item as kept, its date in words and the labels
          const ed = await M.campanasUI.movil.editar(id);
          igual([ed.anclaNombre, ed.ent.find(x => x.id === ent).cuandoTxt, ed.hito.find(x => x.id === 'h-ap').ancla, ed.estados.acc.si, ed.estados.cre.confirmado, ed.tipos.length], ['Apertura', 'D+6 · dom 7 feb', true, 'Sí', 'Confirmado', 8], 'lo que editan sus hojas');
          igual(M.campanasUI.movil.cuandoTxt(id, { fecha: '2027-01-25' }), 'lun 25 ene', 'una fecha fija en palabras');
          igual(await M.campanasUI.movil.editar('ca-no-existe'), null, 'una campaña que no está');
          // the Mac's page reads the core's rule for another client's name
          ok(/Taller XF2/.test(M._in.camp.otro((await xfCamp(id)), 'Para Taller XF2')), 'la regla del núcleo');
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  prueba('XF4', 'Nombre, objetivo, leads y el ojo de un apartado desde el iPhone, en el núcleo (D-423): cmpDato con lo visto; la meta de leads, no; el nombre de otro cliente, no; un número que no es entero, no', async () => {
    try {
      const { id, key } = await mvCmp();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          const dato = (o, visto) => xfAplica({ slot: id, campo: 'cmpDato', valor: o, visto });
          igual(await M._in.movil.valor({ slot: id, campo: 'cmpDato', valor: { k: 'leads' } }), { v: 84 }, 'lo visto de los leads');
          ok((await dato({ k: 'leads', v: 91 }, 84)).ok, 'los leads');
          ok((await dato({ k: 'nombre', v: '  Apertura del club  ' }, 'Campaña de prueba')).ok, 'el nombre');
          ok((await dato({ k: 'objetivo', v: 'Socios y leads' }, 'Socios nuevos')).ok, 'el objetivo');
          ok((await dato({ k: 'oculto', ap: 'acciones', v: true }, false)).ok, 'el ojo de Acciones');
          ok((await dato({ k: 'oculto', ap: 'creadores', v: false }, true)).ok, 'el ojo de Creadores');
          const c = await xfCamp(id);
          igual([c.numeros.leads.real, c.numeros.leads.meta, c.nombre, c.objetivo, !!c.ocultos.acciones, !!c.ocultos.creadores], [91, 300, 'Apertura del club', 'Socios y leads', true, false], 'lo guardado');
          ok((await dato({ k: 'leads', v: 95 }, 84)).choque, 'lo cambiado en otro aparato no es un choque');
          igual((await dato({ k: 'leads', v: 2.5 }, 91)).error, 'Un número entero, de 0 en adelante.', 'un número que no es entero');
          igual((await dato({ k: 'nombre', v: '  ' }, 'Apertura del club')).error, 'Una campaña necesita un nombre.', 'un nombre vacío');
          igual((await dato({ k: 'meta', v: 1 }, 300)).error, 'campo no válido', 'la meta desde el iPhone');
          igual((await dato({ k: 'oculto', ap: 'nada', v: true }, false)).error, 'campo no válido', 'el ojo de algo que no es un apartado');
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  prueba('XF5', 'Una factura cobrada, una entrega entregada y una sesión nueva desde el iPhone, en el núcleo (D-424, D-425, D-426): con lo visto; una factura que no es un registro no se marca; la sesión, con su id (dos veces, una) y de su cliente: una reunión nace oculta y una sesión la ve su cliente, como la nueva del Mac; marcar lo que el Mac ya marcó otro día es «ya», no un choque', async () => {
    try {
      const { key } = await mvCmp();
      await M.cobros.cargar([{ id: 'xf5c1', cliente: CLIENTE, periodo: '2027-01', importe: 605, base: 500, iva: 21, factura: 'XF-1', emitida: '2026-12-20', vence: '2027-01-05', cobrada: '' }]);
      const en = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-05', que: 'Fotos XF5' });
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          // cobrada
          igual(await M._in.movil.valor({ slot: 'xf5c1', campo: 'cobCobrada' }), { v: { cobrada: '' } }, 'lo visto de la factura');
          ok((await xfAplica({ slot: 'xf5c1', campo: 'cobCobrada', valor: { cobrada: '2027-01-10' }, visto: { cobrada: '' } })).ok, 'marcarla cobrada');
          igual((await M._in.idbGet('cobros', 'xf5c1')).cobrada, '2027-01-10', 'no quedó cobrada');
          const y = await xfAplica({ slot: 'xf5c1', campo: 'cobCobrada', valor: { cobrada: '2027-01-10' }, visto: { cobrada: '' } }); ok(y.ok && y.ya, 'lo mismo otra vez: ' + json(y));
          const z = await xfAplica({ slot: 'xf5c1', campo: 'cobCobrada', valor: { cobrada: '2027-01-11' }, visto: { cobrada: '' } }); ok(z.ok && z.ya && !z.choque, 'cobrada en el Mac otro día: un choque falso: ' + json(z));   // revisión en frío (O4)
          igual((await M._in.idbGet('cobros', 'xf5c1')).cobrada, '2027-01-10', 'pisó el día del Mac');
          ok((await xfAplica({ slot: 'xf5c1', campo: 'cobCobrada', valor: { cobrada: '' }, visto: { cobrada: '2027-01-10' } })).ok, 'deshacerla');
          igual((await M._in.idbGet('cobros', 'xf5c1')).cobrada, '', 'no volvió a sin cobrar');
          igual((await xfAplica({ slot: 'xf5c1', campo: 'cobCobrada', valor: { cobrada: 'ayer' }, visto: { cobrada: '' } })).error, 'fecha no válida', 'una fecha que no es');
          igual((await xfAplica({ slot: 'no-existe', campo: 'cobCobrada', valor: { cobrada: '2027-01-10' }, visto: { cobrada: '' } })).error, 'no existe', 'una que no es un registro');
          // entregada
          ok((await xfAplica({ slot: en.id, campo: 'entHecha', valor: { entregada: '2027-01-10' }, visto: { entregada: '' } })).ok, 'la entrega entregada');
          igual((await M._in.idbGet('entregas', en.id)).entregada, '2027-01-10', 'no quedó entregada');
          ok((await xfAplica({ slot: en.id, campo: 'entHecha', valor: { entregada: '' }, visto: { entregada: '2027-01-10' } })).ok, 'devolverla');
          igual((await M._in.idbGet('entregas', en.id)).entregada, '', 'no volvió');
          let err = null; try { await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-06', que: 'Desde el iPhone' }); } catch (e) { err = e; } ok(err, 'el iPhone crea entregas por otro camino');
          // la sesión nueva
          const sid = M.sesiones.movil.nuevoId(); ok(/^ss[a-z0-9]{6,24}$/.test(sid), 'el id de la sesión: ' + sid);
          const cita = v => xfAplica({ campo: 'citaNueva', valor: v });
          ok((await cita({ id: sid, txt: 'Reunión con el club', clase: 'reunion', fecha: '2027-01-20', hora: '18:00', cliente: CLIENTE })).ok, 'la reunión nueva');
          const s = await M._in.idbGet('tareas', sid);
          igual([s.tipo, s.txt, s.sesion.clase, s.sesion.visible, s.fecha, s.hora, s.clientes], ['sesion', 'Reunión con el club', 'reunion', false, '2027-01-20', '18:00', [CLIENTE]], 'la reunión guardada');
          const r2 = await cita({ id: sid, txt: 'Otra', clase: 'reunion', cliente: CLIENTE }); ok(r2.ok && r2.ya, 'dos veces no es una: ' + json(r2));
          const s2 = M.sesiones.movil.nuevoId(); ok((await cita({ id: s2, clase: 'video', cliente: CLIENTE })).ok, 'una sesión sin nombre');
          igual((await M._in.idbGet('tareas', s2)).txt, 'Sesión de vídeo', 'su nombre de siempre');
          igual((await M._in.idbGet('tareas', s2)).sesion.visible, true, 'una sesión nueva, oculta al cliente (la del Mac la ve; solo la reunión nace oculta)');
          igual((await cita({ id: M.sesiones.movil.nuevoId(), clase: 'nada', cliente: CLIENTE })).error, 'tipo no válido', 'un tipo que no es');
          igual((await cita({ id: M.sesiones.movil.nuevoId(), clase: 'foto', cliente: 'nadie' })).error, 'cliente no válido', 'un cliente que no es');
          igual((await cita({ id: M.sesiones.movil.nuevoId(), clase: 'foto', hora: '10:00', cliente: CLIENTE })).error, 'fecha no válida', 'una hora sin día');
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); if (M._test.entBorrarTodo) await M._test.entBorrarTodo(); }
  });

  prueba('XF8', 'La línea de cobro de un cliente sale del núcleo (D-424): la del Mac, la misma que antes (retrasada, pendiente, cobrada; con su IVA, primero cuándo), y la misma que leerá el iPhone', async () => {
    await tablero([pub(1)]); await epListo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await M.cobros.cargar([{ id: 'xf8c1', cliente: CLIENTE, periodo: '2027-01', importe: 605, base: 500, iva: 21, factura: 'XF-8', emitida: '2026-12-20', vence: '2027-01-05', cobrada: '' }]);
      let L = M._in.cob.linea(CLIENTE);
      igual([L.k, L.id], ['tarde', 'xf8c1'], 'la línea de una retrasada');
      ok(/^Retrasada 5 días · /.test(L.txt), 'su texto: ' + L.txt);
      await M.personal.render(); const b = await hasta(() => q(`.pp-cob[data-c="${CLIENTE}"]`), 3000, 'la línea en el Mac');
      igual(b.querySelector('span').textContent, L.txt, 'la del Mac no es la del núcleo');
      ok(b.classList.contains('tarde'), 'la del Mac sin su clase');
      await M._in.cob.parche('xf8c1', { vence: '2027-01-20' }); L = M._in.cob.linea(CLIENTE);
      ok(L.k === 'pend' && /vence el 20 ene/.test(L.txt), 'la pendiente: ' + json(L));
      await M._in.cob.parche('xf8c1', { cobrada: '2027-01-09' }); L = M._in.cob.linea(CLIENTE);
      ok(L.k === 'ok' && /^Cobrada · /.test(L.txt) && /9 ene/.test(L.txt), 'la cobrada: ' + json(L));
    } finally { paginaCerrada(); relojVuelve(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); }
  });

  // ---------- lote 6 · la cara del iPhone (D-423 a D-426) ----------
  const xfGuardado = async que => { await hasta(() => !M.movil._ST.guardando && /Guardado|cobrada|eliminad|Entregada/.test(avisoCara()), 15000, que); };
  const xfEscribe = (el, v) => { el.value = v; el.dispatchEvent(new W.Event('input', { bubbles: true })); };

  prueba('XF1', 'Lo nuevo del iPhone va en su propia cola (D-423 a D-426): mesa-movil-ops4, que una 4.71 no lee (lee -ops, -ops2 y -ops3); lo nuevo nunca en las de antes; se ve al momento con su aro y se aplica', async () => {
    try {
      const { id, key } = await mvCmp();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#cmp/' + id, '#movil [data-a="cmpojo"][data-ap="acciones"]');
          C.corte.demora = 300;
          clicCara('#movil [data-a="cmpojo"][data-ap="acciones"]'); await espera(40);
          const q4 = JSON.parse(W.localStorage.getItem('mesa-movil-ops4') || '[]');
          igual(q4.map(o => [o.campo, o.slot, o.valor, o.visto]), [['cmpDato', id, { k: 'oculto', ap: 'acciones', v: true }, false]], 'la operación en su cola');
          ok(!/cmpDato/.test(['mesa-movil-ops', 'mesa-movil-ops2', 'mesa-movil-ops3'].map(k => W.localStorage.getItem(k) || '').join('')), 'la operación en una cola que lee una 4.71');
          const b = W.document.querySelector('#movil [data-a="cmpojo"][data-ap="acciones"]'); ok(b.classList.contains('on') && b.disabled && b.getAttribute('aria-busy') === 'true', 'no se ve al momento con su aro');
          C.corte.demora = 0; await hasta(() => !M.movil._ST.guardando && /ya no lo verá/.test(avisoCara()), 15000, '«… ya no lo verá» con «Deshacer»');
          igual(!!((await xfCamp(id)).ocultos || {}).acciones, true, 'el ojo no se cerró');
          ok(W.document.querySelector('#movil .toast.on .mv-tacc'), 'el ojo sin «Deshacer»');
          ok(!W.localStorage.getItem('mesa-movil-ops4'), 'la cola no se vació');
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  prueba('XF11', 'La campaña se cambia desde el iPhone (D-423): un «+» en Fechas, Entregables, Acciones y Creadores y el ojo de cada apartado en su cabecera; una hoja crea un entregable (de hoy, por su día clave; sin nombre, lo dice el núcleo y no se apunta nada), cambia una acción con lo visto, el nombre y los leads; deslizar quita un creador con «Deshacer», que lo devuelve en su sitio; el día clave no se desliza ni cambia de fecha', async () => {
    try {
      const { id, key } = await mvCmp();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#cmp/' + id, '#movil [data-a="cmpnuevo"]');
          igual([...W.document.querySelectorAll('#movil [data-a="cmpnuevo"]')].map(b => b.dataset.k), ['hito', 'ent', 'acc', 'cre'], 'los «+»');
          igual([...W.document.querySelectorAll('#movil [data-a="cmpojo"]')].map(b => b.dataset.ap), ['entregables', 'acciones', 'creadores', 'numeros'], 'los ojos');
          for (const b of W.document.querySelectorAll('#movil [data-a="cmpnuevo"],#movil [data-a="cmpojo"]')) { const r = b.getBoundingClientRect(); ok(r.width >= 44 && r.height >= 44, 'un botón de cabecera de ' + Math.round(r.width) + ' px'); }
          ok(!W.document.querySelector('#movil .mv-dzw[data-dz="hito:h-ap"]') && W.document.querySelector('#movil .mv-dzw[data-dz="hito:h-to"]'), 'el día clave se desliza o una fecha no');
          // a new deliverable: without a name, the core says it and nothing is queued
          clicCara('#movil [data-a="cmpnuevo"][data-k="ent"]'); let h = await hojaCara('[data-cx="nombre"]', 'la hoja de un entregable nuevo');
          ok(/D−22 · dom 10 ene/.test(h.innerText), 'su fecha, hoy por su día clave: ' + h.innerText.slice(0, 200));
          igual(W.getComputedStyle(h.querySelector('.grupo.mv-cxg')).marginTop, '14px', 'su fecha, pegada al campo (la regla vieja de .hoja .grupo ganaba)');
          ok([...h.querySelectorAll('input')].every(i => i.getAttribute('autocomplete') === 'off'), 'un campo de la hoja con el autorrelleno de Safari');
          h.querySelector('[data-cx-a="si"]').click(); await espera(60);
          igual(mvTxt(W.document.querySelector('#movil .hoja .resp-err')), 'Ponle un nombre.', 'sin nombre');
          ok(!W.localStorage.getItem('mesa-movil-ops4'), 'sin nombre se apuntó');
          xfEscribe(W.document.querySelector('#movil .hoja [data-cx="nombre"]'), 'Reel XF11'); W.document.querySelector('#movil .hoja [data-cx-chip="tipo"][data-v="Reel"]').click(); await espera(30);
          W.document.querySelector('#movil .hoja [data-cx-a="si"]').click();
          await xfGuardado('crear el entregable');
          const e = (await xfCamp(id)).entregables.find(x => x.nombre === 'Reel XF11');
          ok(e && /^[0-9a-f]{16}$/.test(e.id) && e.tipo === 'Reel' && e.d === -22 && !e.fecha && e.estado === 'pendiente' && e.grupo === '', 'el entregable nuevo: ' + json(e));
          // an action: its sheet, its state
          sinAviso(); await espera(200); clicCara('#movil [data-a="cmped"][data-k="acc"][data-id="a-1"]'); h = await hojaCara('[data-cx-chip="estado"]', 'la hoja de la acción');
          h.querySelector('[data-cx-chip="estado"][data-v="hecha"]').click(); await espera(30);
          xfEscribe(W.document.querySelector('#movil .hoja [data-cx="cuando"]'), '6 y 7 feb');
          C.corte.demora = 300; W.document.querySelector('#movil .hoja [data-cx-a="si"]').click(); await espera(40);
          igual(JSON.parse(W.localStorage.getItem('mesa-movil-ops4') || '[]').map(o => Object.keys(o.valor.v)), [['estado'], ['cuando']], 'cada campo cambiado, su operación (revisión en frío: lo escrito por este iPhone chocaba consigo)');
          C.corte.demora = 0; await xfGuardado('cambiar la acción');
          const a1 = (await xfCamp(id)).acciones.find(x => x.id === 'a-1'); igual([a1.estado, a1.cuando], ['hecha', '6 y 7 feb'], 'la acción');
          // an idea (on the page since D-463, its row as the others): its own sheet deletes it, with «Deshacer»
          sinAviso(); await espera(200); clicCara('#movil [data-a="cmped"][data-k="acc"][data-id="a-2"]'); h = await hojaCara('[data-cx-a="del"]', '«Eliminar» en la hoja de la idea');
          W.document.querySelector('#movil .hoja [data-cx-a="del"]').click(); await xfGuardado('eliminar la idea');
          ok(!(await xfCamp(id)).acciones.some(x => x.id === 'a-2'), 'la idea sigue');
          // its name
          sinAviso(); await espera(200); clicCara('#movil [data-a="cmpnom"]'); h = await hojaCara('[data-cn="nombre"]', 'la hoja del nombre');
          xfEscribe(h.querySelector('[data-cn="nombre"]'), 'Campaña XF11'); h.querySelector('[data-cn-a="si"]').click(); await xfGuardado('cambiar el nombre');
          igual((await xfCamp(id)).nombre, 'Campaña XF11', 'el nombre');
          // its leads, with «+»
          sinAviso(); await espera(200); clicCara('#movil [data-a="cmpleads"]'); h = await hojaCara('[data-cl-n]', 'la hoja de los leads');
          igual(h.querySelector('[data-cl-n]').value, '84', 'la cifra'); h.querySelector('[data-cl="1"]').click(); h.querySelector('[data-cl-a="si"]').click(); await xfGuardado('los leads');
          igual((await xfCamp(id)).numeros.leads.real, 85, 'los leads');
          // a creator slides out, «Deshacer» gives it back in its place
          sinAviso(); await espera(200); await hasta(() => W.document.querySelector('#movil [data-a="cmpelim"][data-k="cre"][data-id="k-1"]'), 4000, '«Eliminar» del creador');
          W.document.querySelector('#movil [data-a="cmpelim"][data-k="cre"][data-id="k-1"]').click(); await xfGuardado('eliminar el creador');
          igual((await xfCamp(id)).creadores.length, 0, 'el creador sigue');
          const t = await hasta(() => W.document.querySelector('#movil .toast.on .mv-tacc'), 4000, '«Deshacer»'); t.click();
          await hasta(async () => ((await xfCamp(id)).creadores || []).length === 1, 15000, '«Deshacer» no lo devolvió');
          const k1 = (await xfCamp(id)).creadores[0]; ok(k1.id === 'k-1' && k1.quien === '@cn.ejemplo' && k1.derechos === true, 'no volvió entero: ' + json(k1));
          // the key day: its date only on the Mac
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); sinAviso(); await espera(200);
          clicCara('#movil [data-a="cmped"][data-k="hito"][data-id="h-ap"]'); h = await hojaCara('h2', 'la hoja del día clave');
          ok(!h.querySelector('[data-cx-abre]') && /solo se mueve en el escritorio/.test(h.innerText), 'el día clave cambia de fecha aquí');
          h.querySelector('[data-cx-a="no"]').click();
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  prueba('XF12', '«Clientes» en el iPhone (D-424): bajo cada cliente, su campaña en marcha y la línea de cobro del núcleo (la del Mac), cada una su botón; un esporádico, en su grupo (D-786); la línea abre sus facturas por cobrar y «Marcar cobrada» la cobra con «Deshacer»; mirar no escribe', async () => {
    try {
      const { id, key } = await mvCmp();
      await M.cobros.cargar([{ id: 'xf12c1', cliente: CLIENTE, periodo: '2027-01', importe: 605, base: 500, iva: 21, factura: 'XF-12', emitida: '2026-12-20', vence: '2027-01-05', cobrada: '' }]);
      await epListo(); const { e } = await epCliente('xf12esp', 'Taller XF12', { sinCobro: true }); paginaCerrada();
      const L = M._in.cob.linea(CLIENTE);
      await M._in.camp.cambiar(id, { nombre: 'Campaña de prueba con un nombre largo que no cabe en una sola línea del iPhone' });   // a long name is cut, never out of its block
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          const esc = contarEscrituras();
          await irMensuales(`#movil .mv-clw [data-ir="cmp/${id}"]`);
          const w = W.document.querySelector(`#movil .mv-clw [data-ir="cmp/${id}"]`).closest('.mv-clw');
          ok(w.querySelector(`.cli[data-ir^="mes/"]`) && !w.querySelector('.cli [data-ir],.cli [data-a]'), 'su bloque no abre su mes o lleva un botón dentro de otro');
          ok(/Campaña de prueba/.test(mvTxt(w.querySelector('.mv-clc'))) && /faltan 22 días/.test(mvTxt(w.querySelector('.mv-clc'))), 'su campaña: ' + mvTxt(w.querySelector('.mv-clc')));
          ok(w.querySelector('.mv-clc').getBoundingClientRect().right <= w.getBoundingClientRect().right - 10, 'un nombre largo se sale de su bloque');
          igual(mvTxt(w.querySelector('.mv-clo')), L.txt, 'su cobro no es el del núcleo'); ok(w.querySelector('.mv-clo').classList.contains('tarde'), 'su cobro sin su clase');
          clicCara('#movil [data-a="cvista"][data-v="esporadicos"]'); await hasta(() => W.document.querySelector(`#movil .cli[data-ir="esp/${e.id}"]`), 4000, 'el esporádico');
          { const t = W.document.querySelector(`#movil .cli[data-ir="esp/${e.id}"]`); ok(t.closest('.tje-g') && !W.document.querySelector('#movil .mv-clq') && !/1 tarea|1 nota/.test(mvTxt(t)), 'su tarjeta, sin grupo o con las cuentas de antes: ' + mvTxt(t)); }   // al día a propósito: las cuentas, en su página (D-786)
          igual(esc.total, 0, 'mirar escribió: ' + esc.de.join(', '));
          clicCara('#movil [data-a="cvista"][data-v="mensuales"]'); await hasta(() => W.document.querySelector('#movil .mv-clo.tarde'), 4000, 'la línea de cobro');
          clicCara('#movil .mv-clo.tarde'); const h = await hojaCara('[data-cb]', 'la hoja de sus cobros');
          ok(/XF-12/.test(h.innerText) && /retrasada 5 días/.test(h.innerText) && /en el escritorio/.test(h.innerText), 'la hoja de sus cobros: ' + h.innerText);
          h.querySelector('[data-cb]').click(); await xfGuardado('«cobrada»');
          igual((await M._in.idbGet('cobros', 'xf12c1')).cobrada, '2027-01-10', 'no quedó cobrada');
          const lo = await hasta(() => W.document.querySelector('#movil .mv-clo.ok'), 6000, 'la línea de cobrada'); ok(lo.tagName === 'DIV' && !lo.dataset.a, 'al día, la línea se toca y abre una hoja vacía');
          const t = await hasta(() => W.document.querySelector('#movil .toast.on .mv-tacc'), 4000, '«Deshacer»'); t.click();
          await hasta(async () => (await M._in.idbGet('cobros', 'xf12c1')).cobrada === '', 15000, '«Deshacer» no la devolvió');
          // paid on the Mac another day while its sheet was open: «ya», and no «Deshacer» (it would undo the Mac's; segunda ronda)
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); sinAviso(); await espera(300);
          clicCara('#movil .mv-clo.tarde'); const h2 = await hojaCara('[data-cb]', 'la hoja otra vez');
          const rc = await M._in.idbGet('cobros', 'xf12c1'); C.sv.escribirMac('cobros', 'xf12c1', { ...rc, cobrada: '2027-01-08', at: new W.Date().toISOString() });
          h2.querySelector('[data-cb]').click();
          await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, '«Guardado» sin choque');
          await espera(300); ok(!W.document.querySelector('#movil .toast.on .mv-tacc') && !W.document.querySelector('#movil .hoja [data-r="mio"]'), 'lo ya cobrado en el Mac deja «Deshacer» o un choque');
          igual((await M._in.idbGet('cobros', 'xf12c1')).cobrada, '2027-01-08', 'pisó el día del Mac');
        } finally { await C.fin(); }
      });
    } finally { await epFin().catch(() => null); await cnFin(); }
  });

  prueba('XF13', 'Crear una sesión o una reunión y marcar una entrega desde el iPhone (D-425, D-426): «Nuevo» de un esporádico con Sesión y Reunión, y una reunión desde la barra de Tareas eligiendo su cliente (sin cliente, lo dice; D-580); la crea el núcleo, de su cliente (una sesión la ve su cliente; una reunión nace oculta, como en el Mac); la casilla de una entrega de «Solo contenido» la entrega, con «Deshacer»', async () => {
    try {
      const { key } = await mvCmp();
      await epListo(); const { e } = await epCliente('xf13esp', 'Taller XF13', { sinCobro: true }); paginaCerrada();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#esp/' + e.id, '#movil [data-a="espnuevo"]');
          clicCara('#movil [data-a="espnuevo"]'); let h = await hojaCara('[data-en="sesion"]', 'la hoja de «Nuevo»');
          igual([...h.querySelectorAll('[data-en]:not([data-en="no"])')].map(b => b.dataset.en), ['tarea', 'nota', 'sesion', 'reunion'], 'lo que crea «Nuevo»');
          h.querySelector('[data-en="sesion"]').click(); h = await hojaCara('[data-ct="txt"]', 'la hoja de la sesión');
          xfEscribe(h.querySelector('[data-ct="txt"]'), 'Sesión XF13'); h.querySelector('[data-ct-clase="foto"]').click(); await espera(30);
          W.document.querySelector('#movil .hoja [data-ct-a="si"]').click(); await xfGuardado('crear la sesión');
          const s = (await M._in.idbAll('tareas')).find(t => t.txt === 'Sesión XF13');
          ok(s && s.tipo === 'sesion' && s.sesion.clase === 'foto' && s.sesion.visible === true && (s.clientes || [s.cliente]).includes(e.id), 'la sesión nueva: ' + json(s && { clase: s.sesion.clase, visible: s.sesion.visible, clientes: s.clientes, cliente: s.cliente }));
          // Tareas: a meeting, choosing its client
          sinAviso(); await irMovil('#tareas', '#movil [data-nueva]');   // desde la barra, eligiendo Reunión (D-580; antes, «+ Nuevo»)
          ok(!W.document.querySelector('#movil [data-a="tnuevo"]'), 'sigue «+ Nuevo» en Tareas');
          xfEscribe(W.document.querySelector('#movil [data-nueva]'), 'Reunión XF13'); W.document.querySelector('#movil [data-nueva]').dispatchEvent(new W.FocusEvent('focusin', { bubbles: true }));
          { const b = W.document.querySelector('#movil [data-ntipo="reunion"]'); ok(b && !b.closest('[hidden]') && b.getClientRects().length, 'al tocar la barra no se ve «Reunión»'); b.click(); }
          W.document.querySelector('#movil [data-nueva]').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
          h = await hojaCara('[data-ct="txt"]', 'la hoja de la reunión'); igual(h.querySelector('[data-ct="txt"]').value, 'Reunión XF13', 'el nombre de la barra');
          h.querySelector('[data-ct-a="si"]').click(); await espera(60);
          igual(mvTxt(W.document.querySelector('#movil .hoja .resp-err')), 'Elige su cliente.', 'sin cliente');
          await ruGira(NOMBRE);   // en rueda (D-800)
          W.document.querySelector('#movil .hoja [data-ct-a="si"]').click(); await xfGuardado('crear la reunión');
          const r = (await M._in.idbAll('tareas')).find(t => t.txt === 'Reunión XF13');
          ok(r && r.sesion.clase === 'reunion' && r.sesion.visible === false && (r.clientes || [r.cliente]).includes(CLIENTE), 'la reunión nueva: ' + json(r && r.sesion && r.sesion.clase));
        } finally { await C.fin(); }
      });
      // a delivery of «Solo contenido»
      const k2 = await tableroContenido();
      const en = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-05', que: 'Fotos XF13', enlace: 'https://ejemplo.test/xf13' });
      await enMovilPagina(async () => {
        const C = await nubeCara(k2);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#cli/' + CLIENTE, `#movil [data-a="enthecha"][data-id="${en.id}"]`);
          const b = W.document.querySelector(`#movil [data-a="enthecha"][data-id="${en.id}"]`); const r = b.getBoundingClientRect();
          ok(b.getAttribute('aria-checked') === 'false' && W.document.querySelector(`#movil .mv-enr [data-a="enlace"][data-u="https://ejemplo.test/xf13"]`), 'su casilla o su enlace');
          const ib = W.document.querySelector('#movil .mv-enr button.mv-enf[data-a="enlace"]'); ok(ib && ib.getBoundingClientRect().width >= 44, 'el icono de abrir fuera no es su botón de 44 px');
          b.click(); await xfGuardado('entregarla');
          igual((await M._in.idbGet('entregas', en.id)).entregada, '2027-01-10', 'no quedó entregada');
          await hasta(() => W.document.querySelector('#movil .mv-enr.hecha .tt'), 6000, 'la entregada');
          const col = v0 => { const x = W.document.createElement('i'); x.style.color = `var(${v0})`; W.document.getElementById('movil').append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };
          igual(W.getComputedStyle(W.document.querySelector('#movil .mv-enr.hecha .tt')).color, col('--mute'), 'una entregada no va en --mute (nunca --faint)');
          const t = await hasta(() => W.document.querySelector('#movil .toast.on .mv-tacc'), 4000, '«Deshacer»'); t.click();
          await hasta(async () => !(await M._in.idbGet('entregas', en.id)).entregada, 15000, '«Deshacer» no la devolvió');
          ok(r.width >= 20, 'la casilla de ' + Math.round(r.width) + ' px');
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando');
        } finally { await C.fin(); }
      });
      // one delivered on its day, unmarked by mistake: «Deshacer» gives its real day back (revisión en frío; D-426); made on the Mac
      const e3 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-04', que: 'Vídeo XF13' }); await M._in.ent.cambiar(e3.id, { entregada: '2027-01-03' });
      await enMovilPagina(async () => {
        const C = await nubeCara(k2);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#cli/' + CLIENTE, `#movil [data-a="enthecha"][data-id="${e3.id}"]`);
          W.document.querySelector(`#movil [data-a="enthecha"][data-id="${e3.id}"]`).click();
          await hasta(() => !M.movil._ST.guardando && /Sin entregar/.test(avisoCara()), 15000, '«Sin entregar» con «Deshacer»');
          igual((await M._in.idbGet('entregas', e3.id)).entregada, '', 'no se desmarcó');
          const t2 = await hasta(() => W.document.querySelector('#movil .toast.on .mv-tacc'), 4000, '«Deshacer» al desmarcar'); t2.click();
          await hasta(async () => (await M._in.idbGet('entregas', e3.id)).entregada === '2027-01-03', 15000, '«Deshacer» no devolvió su día de verdad');
        } finally { await C.fin(); }
      });
    } finally { await epFin().catch(() => null); await cnFin(); }
  });

  // ---------- lote 7 de «Cambios Mesa 5.0»: el tipo y el fin de una sesión en el portal (D-429) y los seguidores (D-430) ----------
  prueba('XG2', 'La web de una sesión dice su tipo y su hora de fin (D-429): viaja `tipo` (foto, video, fotovideo, libre o reunion) junto a `clase`, que sigue como antes, y el fin con su hora; sin hora, a las 23:59 de su día, como hasta la 4.72; un fin antes de su inicio nunca viaja', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s1, s2 } = await epCliente('xg2esp', 'Esporádico XG2', { sinCobro: true });
      const S = M.sesiones._test, X = M._in;
      const v = await S.crear({ txt: 'Vídeo XG2', clase: 'video', fecha: '2026-11-25', hora: '09:00', fin: { fecha: '2026-11-26', hora: '18:00' }, cliente: e.id });
      const l = await S.crear({ txt: 'Libre XG2', clase: 'libre', fecha: '2026-11-27', fin: { fecha: '2026-11-28' }, cliente: e.id });
      const f = await S.crear({ txt: 'Foto y vídeo XG2', clase: 'fotovideo', fecha: '2026-11-29', hora: '10:00', fin: { fecha: '2026-11-29', hora: '14:00' }, cliente: e.id });
      const mal = await S.crear({ txt: 'Al revés XG2', clase: 'foto', fecha: '2026-11-30', hora: '15:00', cliente: e.id });
      await M.personal._p.cambiar(mal.id, x => { x.fin = { fecha: '2026-11-30', hora: '09:00' }; return x; });
      await epAbre(e.id);
      await conWeb(async sv => {
        wbSesion(); await espera(60);
        const P = await M.web.paquete(); ok(P && !P.error, 'el paquete: ' + json(P && P.error));
        const de = id => (P.sesiones || []).find(x => x.id === id) || {};
        igual([s1, s2, v, l, f, mal].map(x => de(x.id).tipo), ['foto', 'reunion', 'video', 'libre', 'fotovideo', 'foto'], 'su tipo');
        igual([s1, s2, v].map(x => de(x.id).clase), ['sesion', 'reunion', 'sesion'], 'la clase ya no es como antes');
        igual([v, l, f, s1, mal].map(x => de(x.id).fin), [X.madridISO('2026-11-26', '18:00'), X.madridISO('2026-11-28', '23:59'), X.madridISO('2026-11-29', '14:00'), null, X.madridISO('2026-11-30', '23:59')], 'su fin, con su hora (sin hora, 23:59; nunca antes del inicio)');
        const r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
        igual(sv.db.sesiones.filter(x => x.cliente_id === e.id).map(x => [x.nombre, x.tipo]).sort(), [['Al revés XG2', 'foto'], ['Foto y vídeo XG2', 'fotovideo'], ['Libre XG2', 'libre'], ['Pasada xg2esp', 'foto'], ['Reunión xg2esp', 'reunion'], ['Vídeo XG2', 'video']], 'su tipo en la web');
        // a session without a known kind (hand-made, or older): no kind, as until the 4.72 (its web says «Sesión»)
        await M.personal._p.cambiar(v.id, x => { x.sesion.clase = 'otra'; return x; });
        igual((await M.web.paquete()).sesiones.find(x => x.id === v.id).tipo, null, 'un tipo que no conoce su web');
      });
    } finally { await epFin(); }
  });

  // the client's rows in its web and in its «Vista cliente» (D-429): the same sessions, sent to a made-up server and read back
  const xgTablas = (sv, cli, nombre, servicio, mas = []) => ({
    miembros: [{ cliente_id: cli, nombre: 'Ana', observa: false }],
    clientes: [{ id: cli, nombre, handle: null, foto: null, cuota_cent: null, proxima_emision: null, servicio }],
    sesiones: [...sv.db.sesiones.filter(x => x.cliente_id === cli).map(x => ({ ...x })), ...mas], publicaciones: [], pagos: []
  });
  prueba('XG3', 'El portal dice de una sesión lo mismo que su «Vista cliente» (D-429), lado a lado con los mismos datos: el tipo («Sesión de vídeo», nunca dos veces si es su nombre) y la hora de fin, en la fila de un esporádico, en su hoja y en la lista de un cliente de solo contenido («Sesión de vídeo · 09:00 – 14:00», cada parte sin partir); el año si no es este; una reunión sin nombre y un fin antes de su inicio, igual; lo enviado antes (sin tipo y el fin a las 23:59) se lee como hasta la 4.72', async () => {
    await tablero([pub(1)]); await sinTareas();   // with the real clock: its web (with the real today) and its «Vista cliente» read the same year
    const S = () => M.sesiones._test, D1 = n => fxDia(n), M3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const dc = d => `${+d.slice(8, 10)} ${M3[+d.slice(5, 7) - 1]}${d.slice(0, 4) !== M._in.hoy().slice(0, 4) ? ' ' + d.slice(0, 4) : ''}`, duro = x => x.replace(/ /g, '\u00a0');
    try {
      await epListo();
      const { e } = await epCliente('xg3esp', 'Esporádico XG3', { sinCobro: true });
      const a = await S().crear({ txt: 'Vídeo XG3', clase: 'video', fecha: D1(10), hora: '09:00', fin: { fecha: D1(10), hora: '14:00' }, cliente: e.id });
      const b = await S().crear({ txt: 'Foto XG3', clase: 'foto', fecha: D1(11), hora: '10:00', fin: { fecha: D1(12), hora: '18:00' }, cliente: e.id });
      const c = await S().crear({ txt: 'Libre XG3', clase: 'libre', fecha: D1(13), fin: { fecha: D1(14) }, cliente: e.id });
      const d = await S().crear({ txt: 'Reunión XG3', clase: 'reunion', fecha: D1(15), hora: '12:00', cliente: e.id });
      const y = await S().crear({ txt: 'Año XG3', clase: 'foto', fecha: D1(400), hora: '10:00', fin: { fecha: D1(401), hora: '18:00' }, cliente: e.id });   // next year: with its year
      const sn = await S().crear({ clase: 'foto', fecha: D1(16), hora: '10:00', cliente: e.id });   // with its kind as its name: never twice
      const m59 = await S().crear({ txt: 'Medianoche XG3', clase: 'foto', fecha: D1(17), hora: '20:00', fin: { fecha: D1(17), hora: '23:59' }, cliente: e.id });   // an end at 23:59: a day without a time, as its web
      const atr = await S().crear({ txt: 'Fin atrás XG3', clase: 'foto', fecha: D1(18), hora: '12:00', cliente: e.id });
      await M.personal._p.cambiar(atr.id, x => { x.fin = { fecha: D1(17), hora: '18:00' }; return x; });   // an end a day before its start (revisión, segunda ronda)
      const ids = [a, b, c, d, y, m59, atr].map(x => x.id);
      await epAbre(e.id);
      q('.pp-ep-cab [data-pp="ep-vc"]').click(); await hasta(() => q('.pp-ep.vc'), 3000, 'su «Vista cliente»');
      const fila = id => q(`.pp-ep.vc [data-pp="ep-vses"][data-id="${id}"]`);
      await hasta(() => ids.every(fila), 3000, 'sus sesiones en su «Vista cliente»');
      const mesa = ids.map(id => [fila(id).querySelector('.pp-es-d').textContent, fila(id).title]);
      ok(mesa[1][0].includes('\u00a0·\u00a010:00 – ') && !mesa[1][0].split(' – ')[1].includes(' '), 'cada extremo de su cuándo sin partir (espacios duros): ' + json(mesa[1][0]));
      const nb = x => x.replace(/\u00a0/g, ' ');
      igual(mesa.map(x => x[1].split(' · ')[0]), ['Sesión de vídeo', 'Sesión de foto', 'Sesión libre', 'Reunión', 'Sesión de foto', 'Sesión de foto', 'Sesión de foto'], 'el tipo en la «Vista cliente»');
      ok(mesa[5][0].endsWith('20:00') && mesa[6][0].endsWith('12:00'), 'un fin a las 23:59 o antes de su inicio, en su «Vista cliente»: ' + json([mesa[5][0], mesa[6][0]]));
      ok(/ · 09:00 – 14:00$/.test(nb(mesa[0][0])) && nb(mesa[1][0]).includes(' · 10:00 – ') && nb(mesa[1][0]).endsWith(` ${dc(D1(12))} · 18:00`) && !/\d\d:\d\d/.test(mesa[2][0]) && / – /.test(mesa[2][0]) && nb(mesa[4][0]).includes(' ' + D1(401).slice(0, 4) + ' · 18:00'), 'el cuándo de la «Vista cliente»: ' + json(mesa));
      fila(a.id).click();
      const hj = await hasta(() => q('.pp-ov .pp-hj.vc'), 3000, 'la sesión como la ve el cliente');
      const chips = [...hj.querySelectorAll('.pp-hj-meta .pp-hj-chip.ro')].map(x => x.textContent.trim());
      M.personal._p.cerrarCard(true); await espera(60);
      fila(sn.id).click(); const hj2 = await hasta(() => q('.pp-ov .pp-hj.vc'), 3000, 'la sesión con su tipo por nombre');
      igual([hj2.querySelector('.pp-hj-nom').textContent, [...hj2.querySelectorAll('.pp-hj-meta .pp-hj-chip.ro')].some(x => x.textContent.trim() === 'Sesión de foto')], ['Sesión de foto', false], 'su tipo, dos veces en su hoja');
      const tramoSn = fila(sn.id).querySelector('.pp-es-d').textContent;
      M.personal._p.cerrarCard(true); await espera(60);
      await conWeb(async sv => {
        wbSesion(); await espera(60);
        const r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
        await portalFalso({ w: 1200, h: 900, tablas: xgTablas(sv, e.id, 'Esporádico XG3', 'sesiones') }, async (V, D) => {
          const pf = id => D.querySelector(`.es-r[data-ses="${id}"]`);
          await hasta(() => ids.every(pf) && pf(sn.id), 4000, 'sus sesiones en su web');
          igual(ids.map(id => [pf(id).querySelector('.d').textContent, pf(id).getAttribute('aria-label').split(':')[0]]), mesa.map(x => [x[0], x[1].split(' · ')[0]]), 'su web no dice lo mismo que su «Vista cliente»');
          pf(a.id).click();
          const cab = await hasta(() => D.querySelector('.dlg.es-hoja .es-cab p'), 3000, 'la hoja de la sesión en su web');
          igual(cab.textContent, chips.slice(0, 2).join(' · '), 'la hoja de su web y la de su «Vista cliente»');
          igual(cab.textContent.split(' · ')[0], 'Sesión de vídeo', 'el tipo en la hoja de su web');
          D.querySelector('.dlg.es-hoja .plan-x').click(); await espera(100);
          pf(sn.id).click(); const cab2 = await hasta(() => D.querySelector('.dlg.es-hoja .es-cab p'), 3000, 'la hoja de la sesión con su tipo por nombre');
          igual([cab2.textContent, pf(sn.id).getAttribute('aria-label').startsWith('Sesión de foto · ')], [tramoSn, true], 'su tipo, dos veces en su web');
        });
      });
      await epFin();
      // a client of «Solo contenido»: its list of what comes, the same rows
      await tableroContenido();
      const sc = [await S().crear({ txt: 'Vídeo SC XG3', clase: 'video', fecha: D1(10), hora: '09:00', fin: { fecha: D1(10), hora: '14:00' }, clientes: [CLIENTE], visible: true }),
        await S().crear({ txt: 'Foto SC XG3', clase: 'foto', fecha: D1(11), hora: '10:00', fin: { fecha: D1(12), hora: '18:00' }, clientes: [CLIENTE], visible: true }),
        await S().crear({ txt: 'Libre SC XG3', clase: 'libre', fecha: D1(13), fin: { fecha: D1(14) }, clientes: [CLIENTE], visible: true }),
        await S().crear({ txt: 'Reunión SC XG3', clase: 'reunion', fecha: D1(15), hora: '11:00', clientes: [CLIENTE], visible: true }),
        await S().crear({ clase: 'video', fecha: D1(16), hora: '16:00', fin: { fecha: D1(16), hora: '18:00' }, clientes: [CLIENTE], visible: true }),   // its kind as its name
        await S().crear({ txt: 'Al revés SC XG3', clase: 'foto', fecha: D1(17), hora: '12:00', clientes: [CLIENTE], visible: true }),
        await S().crear({ txt: 'sin nombre', clase: 'reunion', fecha: D1(18), hora: '11:30', clientes: [CLIENTE], visible: true }),
        await S().crear({ txt: 'Año SC XG3', clase: 'foto', fecha: D1(400), hora: '10:00', fin: { fecha: D1(401), hora: '18:00' }, clientes: [CLIENTE], visible: true }),
        await S().crear({ clase: 'libre', fecha: D1(20), clientes: [CLIENTE], visible: true })];   // its kind as its name and no times: nothing under it
      await M.personal._p.cambiar(sc[5].id, x => { x.fin = { fecha: D1(17), hora: '10:00' }; return x; });   // an end before its start (moving its start, revisión en frío)
      await M.personal._p.cambiar(sc[6].id, x => { x.txt = ''; return x; });   // a meeting without a name: «Reunión», as web.js sends it
      await M.personal.render();
      await vistaCliente(true);
      const v = await hasta(() => q('.main > .cont .cont-izq .en-vc'), 3000, 'su lista');
      await hasta(() => /Reunión SC XG3/.test(v.textContent) && /Al revés SC XG3/.test(v.textContent), 3000, 'sus sesiones');
      const filasM = Object.fromEntries([...v.querySelectorAll('.en-lista .en-s.ro')].map(x => [x.querySelector('.en-t b').textContent, x.querySelector('.en-t > span').textContent]));
      const esperado = { 'Vídeo SC XG3': 'Sesión de vídeo · 09:00 – 14:00', 'Foto SC XG3': `Sesión de foto · 10:00 – ${duro(dc(D1(12)) + ' · 18:00')}`, 'Libre SC XG3': `Sesión libre · hasta\u00a0${duro(dc(D1(14)))}`, 'Reunión SC XG3': 'Reunión · 11:00',
        'Sesión de vídeo': '16:00 – 18:00', 'Al revés SC XG3': 'Sesión de foto · 12:00', 'Reunión': '11:30', 'Año SC XG3': `Sesión de foto · 10:00 – ${duro(dc(D1(401)) + ' · 18:00')}`, 'Sesión libre': '' };   // each part with hard spaces; its kind, never twice
      igual(Object.fromEntries(Object.keys(esperado).map(k => [k, filasM[k]])), esperado, 'la «Vista cliente» de solo contenido');
      ok(dc(D1(401)).endsWith(D1(401).slice(0, 4)), 'el año que viene sin su año');
      await vistaCliente(false);
      await conWeb(async sv => {
        wbSesion(); M._in.renderBar(); await espera(60);
        const r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
        igual(sv.db.sesiones.filter(x => sc.some(y => y.id === x.id)).length, 9, 'sus sesiones en la web');
        // what a 4.72 sent: no kind and its end at 23:59 of its day
        const vieja = { cliente_id: CLIENTE, id: 'xg3-vieja', mes: D1(19).slice(0, 7), nombre: 'Vieja SC XG3', inicio: M._in.madridISO(D1(19), '10:00'), fin: M._in.madridISO(D1(19), '23:59'), sin_hora: false, clase: 'sesion' };
        await portalFalso({ w: 1200, h: 900, tablas: xgTablas(sv, CLIENTE, 'Cliente XG3', 'contenido', [vieja]) }, async (V, D) => {
          await hasta(() => D.querySelectorAll('.ent-ses').length >= 10, 4000, 'sus sesiones en su web');
          const filasP = Object.fromEntries([...D.querySelectorAll('.ent-ses')].map(x => [x.querySelector('.t b').textContent, x.querySelector('.t > span').textContent]));
          igual(Object.fromEntries(Object.keys(esperado).map(k => [k, filasP[k]])), esperado, 'su web no dice lo mismo que su «Vista cliente»');
          igual(filasP['Vieja SC XG3'], 'Sesión · 10:00', 'lo enviado por una 4.72 no se lee como antes');
          const diasP = [...D.querySelectorAll('.ent-ses')].filter(x => x.querySelector('.t b').textContent === 'Año SC XG3').map(x => x.querySelector('.d').textContent);
          igual(diasP, [dc(D1(400))], 'el día de la del año que viene, con su año, como su «Vista cliente»');
        });
      });
    } finally { await vistaCliente(false); await epFin(); }
  });

  // «Cómo fue» con los seguidores (D-430): las cuatro fichas, como las lee el cliente
  const xgFichas = cf => [...cf.querySelectorAll('.if-f')].map(f => [...f.children].map(x => x.textContent));
  prueba('XG4', '«Cómo fue» con los seguidores (D-430): MESA.informe guarda `cifras.seguidores` {valor, anterior} (opcional: null o sin él, el mes sigue con «Publicaciones», nunca una ficha vacía), lo valida y lo rechaza con su motivo; la cuarta ficha pasa a «Seguidores», con la cifra entera y la subida en personas («+38», «−12», «+1», «igual», «sin datos de septiembre»), dicha entera en su title; la cuenta de publicaciones sigue en el título', async () => {
    await ifListo(); relojEn('2026-11-17T10:00:00+01:00');
    try {
      await tablero([pub(1), pub(2, 'Reel')]);
      const con = sg => { const r = IF_RES('2026-10', 2); r.cifras.seguidores = sg; return r; };
      const c1 = await M.informe.cargar(CLIENTE, '2026-10', { resumen: con({ valor: 2431, anterior: 2393 }) }); ok(c1 && c1.ok, 'no se cargó: ' + json(c1));
      igual((await M.informe.ver(CLIENTE, '2026-10')).resumen.cifras.seguidores, { valor: 2431, anterior: 2393 }, 'lo guardado');
      for (const [mal, re] of [[{ valor: -1, anterior: 3 }, /seguidores\.valor/], [{ valor: 3, anterior: 'x' }, /seguidores\.anterior/], [{ valor: 3, anterior: 2, dia: '2026-10-31' }, /no se esperaba «dia»/], [[3], /seguidores: tiene que ser/], [{ valor: 2.5, anterior: null }, /seguidores\.valor/]]) {
        const x = await M.informe.cargar(CLIENTE, '2026-10', { resumen: con(mal) });
        ok(x && x.error && (x.problemas || []).some(p => re.test(p)), 'no se rechaza ' + json(mal) + ': ' + json(x));
      }
      igual((await M.informe.ver(CLIENTE, '2026-10')).resumen.cifras.seguidores, { valor: 2431, anterior: 2393 }, 'un rechazo cambió lo guardado');
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      await vistaCliente(true); M._in.render(); await espera(80);
      const cf = await hasta(() => ifCf() && ifCf().querySelector('.if-f'), 3000, '«Cómo fue octubre»');
      igual(xgFichas(ifCf()), [['Alcance', '11,2 mil', '+133 %'], ['Interacciones', '410', '+8 %'], ['Guardados', '52', '+30 %'], ['Seguidores', '2431', '+38']], 'las cuatro fichas');
      const i4 = () => ifCf().querySelector('.if-f:nth-child(4) i');
      igual([i4().className, i4().title], ['sube', '+38 seguidores frente a septiembre (2393)'], 'su color y su title');
      ok(/4 publicaciones/.test(ifCf().querySelector('.if-h').textContent), 'la cuenta de publicaciones ya no está en el título: ' + ifCf().querySelector('.if-h').textContent);
      ok(cf && W.getComputedStyle(ifCf().querySelector('.if-f:nth-child(4) b')).fontVariantNumeric === W.getComputedStyle(ifCf().querySelector('.if-f:nth-child(1) b')).fontVariantNumeric, 'la cifra de los seguidores con otra letra que las demás');
      for (const [sg, v, t, k, l] of [[{ valor: 2381, anterior: 2393 }, '2381', '−12', 'baja', '−12 seguidores frente a septiembre (2393)'], [{ valor: 2394, anterior: 2393 }, '2394', '+1', 'sube', '+1 seguidor frente a septiembre (2393)'],
        [{ valor: 2393, anterior: 2393 }, '2393', 'igual', 'igual', 'Igual que en septiembre (2393)'], [{ valor: 12480, anterior: null }, '12.480', 'sin datos de septiembre', 'sin', 'Sin datos de septiembre para comparar']]) {
        ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: con(sg) })).ok, 'no se cargó ' + json(sg));
        await hasta(() => ifCf() && xgFichas(ifCf())[3] && xgFichas(ifCf())[3][1] === v, 3000, 'la ficha con ' + v);
        igual([xgFichas(ifCf())[3], i4().className, i4().title], [['Seguidores', v, t], k, l], 'la ficha con ' + json(sg));
      }
      // without them (null): «Publicaciones», as a month loaded before
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: con(null) })).ok, 'sin seguidores no se carga');
      ok(!('seguidores' in (await M.informe.ver(CLIENTE, '2026-10')).resumen.cifras), 'null se guarda como seguidores');
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: con({ valor: null, anterior: 2393 }) })).ok && !('seguidores' in (await M.informe.ver(CLIENTE, '2026-10')).resumen.cifras), 'sin la cifra del mes (Zernio no la tenía), no se carga o se guarda (revisión en frío)');
      for (const mal of [{ valor: null, anterior: 'x' }, { valor: null, anterior: null, error: 'Zernio 504' }, { valor: null, anterior: null, dia: null, diaAnterior: null }]) {   // lo de resumen tal cual, tampoco con valor null (segunda ronda)
        const x = await M.informe.cargar(CLIENTE, '2026-10', { resumen: con(mal) }); ok(x && x.error, 'se carga ' + json(mal) + ': ' + json(x));
      }
      await hasta(() => ifCf() && xgFichas(ifCf())[3] && xgFichas(ifCf())[3][0] === 'Publicaciones', 3000, '«Publicaciones» sin seguidores');
      igual(xgFichas(ifCf())[3], ['Publicaciones', '4', 'igual'], 'la cuarta, sin seguidores');
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); await vistaCliente(false); relojVuelve(); await sinTareas(); }
  });

  prueba('XG5', 'El portal dice lo mismo que la «Vista cliente» en «Cómo fue» (D-430), con los mismos datos: la cuarta ficha, «Seguidores», con la cifra entera y la subida en personas; un mes sin ellos, «Publicaciones»; «Web del cliente» los lleva tal cual', async () => {
    await ifListo(); relojEn('2026-11-17T10:00:00+01:00');
    try {
      await tablero([pub(1), pub(2, 'Reel')]);
      const r = IF_RES('2026-10', 2); r.cifras.seguidores = { valor: 2381, anterior: 2393 };
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: r })).ok, 'no se cargó');
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      await vistaCliente(true); M._in.render(); await espera(80);
      await hasta(() => ifCf() && ifCf().querySelector('.if-f'), 3000, '«Cómo fue octubre»');
      const mesa = xgFichas(ifCf());
      await vistaCliente(false);
      await conWeb(async sv => {
        wbSesion(); await espera(60);
        const x = await M.web.enviar(); ok(x.ok, 'no se envió: ' + json(x));
        const m = sv.db.meses.find(y => y.cliente_id === CLIENTE && y.mes === '2026-10'); ok(m && m.resumen, 'el resumen no llega a la web');
        igual(m.resumen.cifras.seguidores, { valor: 2381, anterior: 2393 }, 'los seguidores en la web');
        // its web shows the month before the calendar's: the same summary, as the month before today's
        const hoy0 = fxDia(0).slice(0, 7), [y0, m0] = hoy0.split('-').map(Number), prev = m0 === 1 ? `${y0 - 1}-12` : `${y0}-${String(m0 - 1).padStart(2, '0')}`;
        const fx = (res) => ({ ...fxPortal(), meses: [{ mes: prev, porque: null, resumen: res }] });
        const pres = JSON.parse(JSON.stringify(m.resumen)); pres.posts.forEach(p => { p.fecha = prev + p.fecha.slice(7); });
        await portalFalso({ w: 1200, h: 900, tablas: fx(pres) }, async (V, D2) => {
          const cif = await hasta(() => D2.querySelector('[data-p="comofue"] .cif'), 4000, '«Cómo fue» en su web');
          igual([...cif.children].map(f => [...f.children].map(x => x.textContent)), mesa, 'su web no dice lo mismo que su «Vista cliente»');
          igual(cif.children[3].querySelector('em').className, 'baja', 'el color de la bajada en su web');
        });
        const sin = JSON.parse(JSON.stringify(pres)); delete sin.cifras.seguidores;
        await portalFalso({ w: 1200, h: 900, tablas: fx(sin) }, async (V, D2) => {
          const cif = await hasta(() => D2.querySelector('[data-p="comofue"] .cif'), 4000, '«Cómo fue» en su web');
          igual([...cif.children[3].children].map(x => x.textContent), ['Publicaciones', '4', 'igual'], 'un mes sin seguidores, en su web');
        });
      });
    } finally { await vistaCliente(false); relojVuelve(); await sinTareas(); }
  });

  prueba('XG6', 'Los seguidores, un dato nuevo (D-430, D-060): IndexedDB 35 y el archivo v30 los llevan; exportar → borrar → importar los devuelve; un archivo v29 sin ellos se importa y su mes sigue con «Publicaciones»; uno v31 se rechaza por más nuevo; una pestaña con IndexedDB 34 no abre la base', async () => {
    await ifListo(); await tablero([pub(1)]);
    const at0 = '2026-11-03T10:00:00.000Z', res = IF_RES('2026-10', 2); res.cifras.seguidores = { valor: 2431, anterior: null };
    await infPoner({ cliente: CLIENTE, mes: '2026-10', porque: null, resumen: res, resumenAt: at0, at: at0 });
    const blob = await M.exportAll({ returnBlob: true }), d = JSON.parse(await blob.text());
    igual(d.v, V_ARCHIVO, 'la versión del archivo');   // al día a propósito: v37 desde la 5.23 (D-783); v36 desde la 5.15 (D-732); v35 desde la 5.08 (D-645); v34 desde la 5.07 (D-637); v33 desde la 5.00 (D-599); v32 desde la 4.99 (D-590); v31 desde la 4.77 (D-471)
    igual((d.meses || []).find(x => x.cliente === CLIENTE && x.mes === '2026-10').resumen.cifras.seguidores, { valor: 2431, anterior: null }, 'el archivo no lleva los seguidores');
    await M._test.mesBorrarTodo();
    let x = await M.importData(blob, { confirm: false }); ok(x && x.ok && x.meses === 1, 'no se importa: ' + json(x));
    igual((await M._in.idbGet('meses', CLIENTE + '|2026-10')).resumen.cifras.seguidores, { valor: 2431, anterior: null }, 'importar pierde los seguidores');
    // a v29 file (a 4.72's): no followers; it imports and its month keeps «Publicaciones»
    await M._test.mesBorrarTodo();
    const v29 = JSON.parse(JSON.stringify(d)); v29.v = 29; v29.meses.forEach(m => { if (m.resumen) delete m.resumen.cifras.seguidores; });
    x = await M.importData(v29, { confirm: false }); ok(x && x.ok && x.meses === 1, 'un v29 no se importa: ' + json(x));
    ok(!('seguidores' in (await M._in.idbGet('meses', CLIENTE + '|2026-10')).resumen.cifras), 'un v29 trae seguidores');
    const vMas = JSON.parse(JSON.stringify(d)); vMas.v = V_ARCHIVO + 1;   // al día a propósito: el siguiente al de hoy (v31 desde la 4.77, D-471)
    x = await M.importData(vMas, { confirm: false }); ok(x && x.error && /más nueva/.test(x.error), 'un archivo más nuevo se importa: ' + json(x));
    igual((await infAbrir(34)).error, 'VersionError', 'una pestaña con IndexedDB 34 (la 4.72) abre la base de datos');
    await M._test.mesBorrarTodo();
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
