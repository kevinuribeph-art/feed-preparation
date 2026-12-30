'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  prueba('MV31', 'Las versiones de las dos páginas (lote 5, D-269): movil.html pide de lo que comparte con index.html la misma versión, y la de mesa.js es la de la Mesa (M.version), en las dos', async () => {
    const tx = async u => (await W.fetch(u + '?mv31=' + Date.now(), { cache: 'no-store' })).text();
    const vs = h => Object.fromEntries([...h.matchAll(/<script[^>]*\ssrc="([^"?]+)\?v=([^"]+)"/g)].map(m => [m[1], m[2]]));
    const ix = vs(await tx('index.html')), mv = vs(await tx('movil.html'));
    const distintas = Object.keys(mv).filter(f => f in ix && ix[f] !== mv[f]).map(f => `${f}: ${ix[f]} / ${mv[f]}`);
    ok(!distintas.length, 'versiones distintas en las dos páginas: ' + distintas.join(', '));
    igual([ix['mesa.js'], mv['mesa.js']], [M.version, M.version], 'el ?v= de mesa.js no es M.version');
    ok(mv['movil.js'] && !ix['movil.js'], 'movil.js sin versión en movil.html o cargado en index.html');
  });


  // la revisión del lote 4 (D-270): el borrador con su base, las hojas que se cierran sin colgar «Guardar», la cola por estados
  prueba('MV32', 'Un retoque guarda la versión de la que salió (D-270; revisión del lote 4, ALTA 1): si el caption cambió en la Mesa mientras se escribía, «Listo» enseña el choque y no lo pisa', async () => {
    const key = await tableroMovil(), K = `mesa-movil-borrador:${key}|r1|1`;
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#ret/${key}/r1/1`, '#movil [data-ret]');
        const t = W.document.querySelector('#movil [data-ret]'); t.value = 'BORRADOR DEL IPHONE'; t.dispatchEvent(new W.Event('input', { bubbles: true })); t.blur();
        const rec = await M._in.idbGet('boards', key); rec.slots.find(x => x.id === 'r1').caption.text[1] = 'RETOCADO EN EL MAC'; await M._in.idbPut('boards', key, rec);   // lo bajó una mirada
        await M._in.movil.releer(); await M.movil.releer(); await hasta(() => /cambió en la Mesa desde que empezaste/.test(W.document.getElementById('movil').innerText), 3000, 'que cambió');   // como tras una bajada: el núcleo y la cara releen
        ok(/cambió en la Mesa desde que empezaste/.test(W.document.getElementById('movil').innerText), 'la pantalla no dice que cambió');
        clicCara('#movil [data-a="listo"]');
        const h = await hojaCara('[data-r="mesa"]', 'la hoja del choque');
        ok(/BORRADOR DEL IPHONE/.test(h.innerText) && /RETOCADO EN EL MAC/.test(h.innerText), 'el choque no enseña los dos textos: ' + h.innerText);
        clicCara('#movil .hoja [data-r="mesa"]');
        await hasta(() => !W.document.querySelector('#movil .hoja [data-r]') && !M.movil._ST.guardando, 15000, 'acabar');
        igual((await M._in.idbGet('boards', key)).slots.find(x => x.id === 'r1').caption.text[1], 'RETOCADO EN EL MAC', 'el borrador pisó lo del Mac');
      } finally { W.localStorage.removeItem(K); await C.fin(); }
    });
  });

  prueba('MV33', 'Cerrar «no contesta» o el choque con atrás o Esc no deja «Guardar» colgado (D-270; revisión del lote 4, ALTA 2): el cambio espera en «sin subir» y lo siguiente se guarda', async () => {
    const key = await tableroMovil(); await sinTareas();
    const TXT = 'Revisar el calendario de diciembre con la clienta de Aurora';
    await enMovilPagina(async () => {
      const C = await nubeCara(key, { ceder: false }); C.sv.callar(true);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-10"]'); await elDia('2026-11-10'); clicCara('#movil .hoja [data-a2="guardar"]');
        await hojaCara('[data-r="forzar"]', '«no contesta»');
        W.document.querySelector('#movil .hoja').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));   // la cierra sin contestar
        await hasta(() => !M.movil._ST.guardando, 6000, 'que «Guardar» acabe');
        const cola = JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]');
        ok(cola.length === 1 && cola[0].estado === 'quedo' && cola[0].campo === 'fecha', 'la fecha no quedó en «sin subir»: ' + json(cola));
        C.sv.callar(false); C.sv.cederAlPedir(true); sinAviso();
        await irMovil('#tareas', '#movil [data-nueva]');
        const i = W.document.querySelector('#movil [data-nueva]'); i.value = TXT; i.dispatchEvent(new W.Event('input', { bubbles: true }));
        i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await gdResponde();
        await hasta(async () => (await tareaDe(TXT)).length && /Guardado/.test(avisoCara()), 15000, 'la tarea tras cerrar la hoja');
        igual(M._in.localDay((await M._in.idbGet('boards', key)).slots.find(x => x.id === 'r1').date), '2026-11-03', 'la fecha que quedó en «sin subir» se aplicó sola');
      } finally { await C.fin(); }
    });
    await sinTareas();
  });

  prueba('MV34', 'Mientras se guarda, otro cambio no se pierde y lo que quedó en «sin subir» no se aplica solo (D-270; revisión del lote 4, puntos 3 y 5)', async () => {   // al día a propósito (D-762): sin fecha, en «Sin fecha»
    const key = await tableroMovil(); await sinTareas();
    const A = M.personal.nuevoId('tarea'), B = M.personal.nuevoId('tarea');
    await M.personal.tarea({ id: A, txt: 'Tarea A de la prueba de la cola del iPhone' }); await M.personal.tarea({ id: B, txt: 'Tarea B de la prueba de la cola del iPhone' });
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        // lo que quedó: la fecha de r2, sin subir
        W.localStorage.setItem('mesa-movil-ops', JSON.stringify([{ id: 'opviejo1', key, slot: 'r2', campo: 'fecha', valor: { dia: '2026-11-20', hora: '12:00' }, visto: '2026-11-04T12:00:00.000+01:00', at: Date.now(), estado: 'quedo' }]));
        await aMarco('../mesa/movil.html', () => W.MESA && W.MESA.movil && W.document.getElementById('movil') && !W.document.getElementById('movil').hidden, 'la cara otra vez');
        await C.fin(true); const C2 = await nubeCara(key); Object.assign(C, C2);
        await irMovil('#tareas/sinfecha', `#movil [data-a="hecha"][data-id="${A}"]`);
        clicCara(`#movil [data-a="hecha"][data-id="${A}"]`);
        await hasta(() => M.movil._ST.guardando, 3000, 'que empiece a guardar');
        clicCara(`#movil [data-a="hecha"][data-id="${B}"]`);   // otra, mientras se guarda
        await hasta(async () => { const l = await M._in.idbAll('tareas'); return l.find(t => t.id === A).hecha && l.find(t => t.id === B).hecha && !M.movil._ST.guardando; }, 20000, 'las dos marcadas');
        const cola = JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]');
        ok(cola.length === 1 && cola[0].id === 'opviejo1' && cola[0].estado === 'quedo', 'la cola: ' + json(cola));
        igual(M._in.localDay((await M._in.idbGet('boards', key)).slots.find(x => x.id === 'r2').date), '2026-11-04', 'lo que quedó en «sin subir» se aplicó solo');
      } finally { await C.fin(); }
    });
    await sinTareas();
  });

  prueba('MV35', 'Sin conexión, «Guardar» apunta el cambio en «sin subir» (D-270; revisión del lote 4, punto 13): lo elegido en una hoja abierta antes del corte no se pierde', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-11"]'); await elDia('2026-11-11');
        W.dispatchEvent(new W.Event('offline')); await espera(100);
        clicCara('#movil .hoja [data-a2="guardar"]');
        await hasta(() => /sin subir/.test(avisoCara()), 4000, 'el aviso');
        const cola = JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]');
        ok(cola.length === 1 && cola[0].estado === 'quedo' && cola[0].valor.dia === '2026-11-11', 'no se apuntó: ' + json(cola));
        W.dispatchEvent(new W.Event('online'));
      } finally { await C.fin(); }
    });
  });

  prueba('MV36', 'Una tarea con la Mesa ida a otro aparato a mitad da «sin turno» (queda en «sin subir»), no «no se pudo marcar» (D-267; revisión del lote 4, punto 6)', async () => {
    const key = await tableroMovil(); await sinTareas();
    const id = M.personal.nuevoId('tarea'); await M.personal.tarea({ id, txt: 'Tarea de la prueba del turno perdido a mitad' });
    await enMovil(async () => {
      M._in.movil.turno(true);
      const v0 = M.personal.valor; let n = 0; M.personal.valor = async x => { const r = await v0(x); if (++n === 2) M._in.movil.turno(false); return r; };   // el Mac la fuerza justo tras la última lectura, antes de marcar
      let a; try { a = await M._in.movil.aplicar({ slot: id, campo: 'tarea', valor: { hecha: true }, visto: { hecha: false } }); } finally { M.personal.valor = v0; }
      igual(a, { error: 'sin turno' }, 'el error');
      ok(!(await M._in.idbGet('tareas', id)).hecha, 'se marcó sin la Mesa');
    });
    await sinTareas();
  });


  prueba('MV37', 'Un cambio tocado mientras corre «Subir encima» de la nube no queda escondido sin aplicar (D-270; revisión 2 del lote 4, punto 3)', async () => {   // al día a propósito (D-762): sin fecha, en «Sin fecha»
    const key = await tableroMovil(); await sinTareas();
    const A = M.personal.nuevoId('tarea'); await M.personal.tarea({ id: A, txt: 'Tarea YA de la revisión de la cola' });
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        const rec = await M._in.idbGet('boards', key);
        await M._in.nubeAlmacen.aparteValor('boards', key, rec, 'turno');
        await irMovil('#tareas/sinfecha', `#movil [data-a="hecha"][data-id="${A}"]`);
        M.movil._C.sinsubir();
        await hojaCara('[data-nsub="0"]', 'la hoja sin subir');
        C.corte.demora = 400;   // «Subir encima» tarda: el toque llega mientras corre
        clicCara('#movil .hoja [data-nsub="0"]');
        await hasta(() => M.movil._ST.guardando, 3000, 'conLaMesa empieza');
        W.dispatchEvent(new W.PopStateEvent('popstate')); await espera(30);
        clicCara(`#movil [data-a="hecha"][data-id="${A}"]`); C.corte.demora = 0;
        await hasta(() => !M.movil._ST.guardando, 20000, 'acabar');
        await espera(800);
        const cola = JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]');
        const t = (await M._in.idbAll('tareas')).find(x => x.id === A);
        ok(t.hecha || cola.some(x => x.estado === 'quedo'), 'el toque de «Hecha» ni se guardó ni está en «sin subir»: cola ' + JSON.stringify(cola.map(x => [x.campo, x.estado])) + ' · chip opsN ' + M.movil._ST.opsN + ' · aviso «' + avisoCara() + '»');
      } finally { await C.fin(); }
    });
    await sinTareas();
  });

  prueba('MV38', 'Retocar con una bajada entre el foco y la primera tecla no pisa lo del Mac sin choque: la base es lo que enseñaba la pantalla (D-270; revisión 2 del lote 4, punto 2)', async () => {
    const key = await tableroMovil(), K = `mesa-movil-borrador:${key}|r1|1`;
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#ret/${key}/r1/1`, '#movil [data-ret]');
        const t = W.document.querySelector('#movil [data-ret]'); t.focus();
        ok(W.document.activeElement === t, 'el campo no tiene el foco');
        const rec = await M._in.idbGet('boards', key); rec.slots.find(x => x.id === 'r1').caption.text[1] = 'RETOCADO EN EL MAC'; await M._in.idbPut('boards', key, rec);
        await M._in.movil.releer(); await M.movil.releer(); await espera(200);
        ok(W.document.querySelector('#movil [data-ret]') === t, 'la pantalla se rehízo');
        t.value = t.value + ' y algo del iPhone'; t.dispatchEvent(new W.Event('input', { bubbles: true }));
        const bo = JSON.parse(W.localStorage.getItem(K) || 'null');
        clicCara('#movil [data-a="listo"]');
        await hasta(() => W.document.querySelector('#movil .hoja [data-r="mio"]') || (!M.movil._ST.guardando && /Guardado|Se queda/.test(avisoCara())), 15000, 'acabar o el choque');
        const choque = !!W.document.querySelector('#movil .hoja [data-r="mio"]');
        if (choque) { clicCara('#movil .hoja [data-r="mesa"]'); await hasta(() => !M.movil._ST.guardando, 15000, 'acabar'); }
        const ahora = (await M._in.idbGet('boards', key)).slots.find(x => x.id === 'r1').caption.text[1];
        ok(choque || ahora === 'RETOCADO EN EL MAC', 'el retoque pisó lo del Mac sin choque: «' + ahora + '» · base ' + JSON.stringify(bo && bo.base));
      } finally { W.localStorage.removeItem(K); await C.fin(); }
    });
  });

  prueba('MV39', '«Subir encima» de un caption elegido que quedó en «sin subir» nunca lo elige a ciegas en otra tanda (D-270; revisión 2 del lote 4, punto 4)', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        const rec0 = await M._in.idbGet('boards', key), c0 = rec0.slots.find(x => x.id === 'r2').caption;
        W.localStorage.setItem('mesa-movil-ops', JSON.stringify([{ id: 'opcap39', key, slot: 'r2', campo: 'capElegir', valor: 1, visto: { at: c0.at, pick: c0.pick ?? null }, at: Date.now(), estado: 'quedo' }]));
        c0.at = '2026-11-02T09:00:00.000Z'; c0.orig = ['otra uno', 'otra dos', 'otra tres']; c0.text = c0.orig.slice(); c0.pick = null; await M._in.idbPut('boards', key, rec0);   // otra tanda, ya bajada
        await aMarco('../mesa/movil.html', () => W.MESA && W.MESA.movil && W.document.getElementById('movil') && !W.document.getElementById('movil').hidden, 'la cara otra vez');
        await C.fin(true); Object.assign(C, await nubeCara(key));
        await irMovil(`#pub/${key}/r2`, '#movil [data-a="sinsubir"]');
        clicCara('#movil [data-a="sinsubir"]'); await hojaCara('[data-sub="opcap39"]', 'la hoja «Sin subir»');
        clicCara('#movil .hoja [data-sub="opcap39"]');
        await hasta(() => !M.movil._ST.guardando && /otra tanda/i.test(avisoCara()), 15000, 'el aviso de otra tanda');
        igual((await M._in.idbGet('boards', key)).slots.find(x => x.id === 'r2').caption.pick ?? null, null, 'eligió a ciegas en la tanda nueva');
      } finally { await C.fin(); }
    });
  });


  prueba('MV40', '«Listo» sin teclear tras una bajada entre el foco y el toque no escribe ni enseña un choque falso (D-270; revisión 3 del lote 4, punto 1)', async () => {
    const key = await tableroMovil(), K = `mesa-movil-borrador:${key}|r1|1`;
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#ret/${key}/r1/1`, '#movil [data-ret]');
        const t = W.document.querySelector('#movil [data-ret]'); t.focus();
        const rec = await M._in.idbGet('boards', key); rec.slots.find(x => x.id === 'r1').caption.text[1] = 'RETOCADO EN EL MAC'; await M._in.idbPut('boards', key, rec);
        await M._in.movil.releer(); await M.movil.releer(); await espera(200);
        ok(W.document.querySelector('#movil [data-ret]') === t, 'la pantalla se rehízo');
        const llam0 = C.sv.llamadas.length;
        clicCara('#movil [data-a="listo"]');
        await espera(2500);
        const hoja = W.document.querySelector('#movil .hoja');
        const choque = !!W.document.querySelector('#movil .hoja [data-r="mio"]');
        const txt = hoja ? hoja.innerText.replace(/\s+/g, ' ') : '';
        if (choque) clicCara('#movil .hoja [data-r="mesa"]');
        await hasta(() => !M.movil._ST.guardando, 15000, 'acabar').catch(() => null);
        ok(!choque, 'Listo sin teclear enseña un choque: «' + txt + '» · llamadas ' + C.sv.llamadas.slice(llam0).join(','));
      } finally { W.localStorage.removeItem(K); await C.fin(); }
    });
  });

  prueba('MV41', 'Un segundo cambio del mismo campo tocado mientras se suelta la Mesa (otra vuelta del mismo «Guardar») no enseña un choque contra lo que escribió el propio iPhone (D-270; revisión 3 del lote 4, punto 2)', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-10"]'); await elDia('2026-11-10');
        C.corte.demora = 700;
        clicCara('#movil .hoja [data-a2="guardar"]');
        await hasta(async () => M._in.localDay((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1').date) === '2026-11-10', 15000, 'A aplicado');
        W.dispatchEvent(new W.PopStateEvent('popstate')); await espera(60);
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha otra vez');
        const f0 = (W.document.querySelector('#movil .hoja .selcal [aria-current], #movil .hoja .selcal .on') || {}).textContent;
        clicCara('#movil .hoja [data-dia="2026-11-12"]'); await elDia('2026-11-12');
        clicCara('#movil .hoja [data-a2="guardar"]'); C.corte.demora = 0;
        let choque = false, txt = '';
        await hasta(() => { const h = W.document.querySelector('#movil .hoja [data-r="mio"]'); if (h) { choque = true; txt = W.document.querySelector('#movil .hoja').innerText.replace(/\s+/g, ' '); return true; } return !M.movil._ST.guardando; }, 20000, 'acabar o choque');
        if (choque) { clicCara('#movil .hoja [data-r="mio"]'); await hasta(() => !M.movil._ST.guardando, 15000, 'acabar'); }
        ok(!choque, 'choque falso con lo que escribió el propio iPhone: «' + txt + '» · día en la hoja al reabrir: ' + f0);
      } finally { await C.fin(); }
    });
  });


  // la revisión 4 del lote 4 (D-268, D-270)
  prueba('MV42', 'Una pestaña del iPhone parada por otra no se reabre con atrás ni Esc y nunca reclama la Mesa (duerme a la activa); su aviso queda encima de todo (D-268; revisión 4 del lote 4, punto 1)', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      const bc = new BroadcastChannel('mesa-feed'), vistos = [];
      try {
        bc.postMessage({ t: 'claim', id: 'otra-pestana-mv42' });   // otra pestaña del mismo iPhone la coge
        await hasta(() => W.document.querySelector('#movil .hoja[data-permanente]'), 4000, 'el aviso de otra pestaña');
        const h = W.document.querySelector('#movil .hoja[data-permanente]');
        h.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); W.dispatchEvent(new W.PopStateEvent('popstate')); await espera(400);
        ok(h.isConnected && W.document.querySelector('#movil .hoja[data-permanente]'), 'atrás o Esc cerraron el aviso de la pestaña parada');
        bc.onmessage = e => { if (e.data && e.data.t === 'claim') vistos.push(e.data); };
        await M._in.movil.reclamar(); await espera(300);
        igual(vistos.length, 0, 'la pestaña parada reclamó la Mesa');
        ok(M._in.locked, 'la pestaña parada se desbloqueó');
      } finally { bc.close(); }
    });
  });

  prueba('MV43', 'Una hoja de fecha abierta mientras se guarda y guardada después no enseña un choque contra lo que escribió el propio iPhone (D-270; revisión 4 del lote 4, punto 3)', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-10"]'); await elDia('2026-11-10');
        C.corte.demora = 500;
        clicCara('#movil .hoja [data-a2="guardar"]');
        await hasta(async () => M._in.localDay((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1').date) === '2026-11-10', 15000, 'A aplicado');
        W.dispatchEvent(new W.PopStateEvent('popstate')); await espera(60);
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha otra vez');   // abierta durante el guardado
        C.corte.demora = 0;
        await hasta(() => !M.movil._ST.guardando, 15000, 'que acabe el primer «Guardar»');
        clicCara('#movil .hoja [data-dia="2026-11-12"]'); await elDia('2026-11-12'); sinAviso();
        clicCara('#movil .hoja [data-a2="guardar"]');
        let choque = false;
        await hasta(() => { if (W.document.querySelector('#movil .hoja [data-r="mio"]')) { choque = true; return true; } return !M.movil._ST.guardando && /Guardado/.test(avisoCara()); }, 20000, 'acabar o el choque');
        if (choque) { clicCara('#movil .hoja [data-r="mio"]'); await hasta(() => !M.movil._ST.guardando, 15000, 'acabar'); }
        ok(!choque, 'choque falso contra lo que escribió el propio iPhone');
        igual(M._in.localDay((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1').date), '2026-11-12', 'la fecha final');
      } finally { await C.fin(); }
    });
  });

  // ===== ajustes tras probarla en el iPhone (D-271) =====
  // fotos como bajadas del servidor (lección 197): la miniatura aquí y el original aún arriba (`blob` referencia), como FT3
  async function comoBajadas(key) {
    const ids = [...new Set((await M._in.idbGet('boards', key)).slots.flatMap(s => s.photos || []))];
    for (const id of ids) {
      const rec = await M._in.idbGet('files', id);
      const ref = { __blob: 'pendiente', sha256: 'cd'.repeat(32), tam: rec.size || 1000, tipo: rec.type || 'image/jpeg', nombre: rec.name, fecha: 1, ruta: `files/${id}.jpg` };
      await M._in.diario.sinDiario('files', 'readwrite', st => st.put({ ...rec, blob: ref }, id));
      M._in.soltarArchivo(id);
    }
    await M._in.diario.vaciar();
    return ids;
  }
  const aLaVista = () => fr$().scrollIntoView({ block: 'start' });   // las fotos se dibujan al entrar en la vista de la página de la batería (IntersectionObserver)
  const verFoto = img => !!img && img.naturalWidth > 4 && img.naturalHeight > 4;   // el hueco mide 4×5
  const proporcion = (img, r) => Math.abs(img.naturalWidth / img.naturalHeight - r) / r < 0.03;

  prueba('MV44', 'Las fotos bajadas del servidor se ven en el iPhone (D-271, punto 1; lecciones 197 y 198): con la miniatura aquí y el original aún arriba, la lista del mes y la publicación enseñan cada foto con la proporción de su recorte, nunca «Llega en un momento»', async () => {
    const key = await tableroMovil(); await comoBajadas(key);
    await enMovilPagina(async () => {
      aLaVista(); await irMovil('#hoy', '#movil .cifras');
      const hoyI = () => [...W.document.querySelectorAll('#movil .fila .ft img.mi')];
      if (hoyI().length) await hasta(() => hoyI().every(verFoto), 8000, 'las miniaturas de Hoy');
      await irMovil(`#mes/${key}/lista`, '#movil .fila .ft img.mi');
      const lista = () => [...W.document.querySelectorAll('#movil .fila .ft img.mi')];
      await hasta(() => lista().length >= 3 && lista().every(verFoto), 8000, 'las miniaturas de la lista');
      ok(![...W.document.querySelectorAll('#movil .fila .ft .hueco')].some(h => !h.hidden), 'la lista enseña «Llega en un momento»');
      for (const id of ['r1', 'r2', 'r3']) {
        await irMovil(`#pub/${key}/${id}`, '#movil .car .lam img.mi');
        const p = M.movil._L.vista.posts.find(x => x.id === id), imgs = [...W.document.querySelectorAll('#movil .car .lam img.mi')], tira = W.document.querySelector('#movil [data-car]');
        igual(imgs.length, p.fotos.length, 'las fotos de ' + id);
        for (let i = 0; i < imgs.length; i++) {
          if (tira) tira.scrollLeft = i * tira.clientWidth;   // la siguiente se dibuja al acercarse a la vista
          await hasta(() => verFoto(imgs[i]), 8000, `la foto ${i + 1} de ${id}`);
          ok(proporcion(imgs[i], p.recortes[i].ratio), `la proporción de la foto ${i + 1} de ${id}: ${imgs[i].naturalWidth}×${imgs[i].naturalHeight} frente a ${p.recortes[i].ratio}`);
        }
        ok(![...W.document.querySelectorAll('#movil .car .hueco')].some(h => !h.hidden), id + ' enseña «Llega en un momento»');
      }
    });
  });

  prueba('MV45', 'Las fotos de una tarea bajan al verla en el iPhone (D-271, punto 1; lecciones 197 y 199): con la nube, al abrir la tarea se bajan una a una (nunca dos a la vez), sin diario, y se ven con su proporción; marcarla hecha después no las vuelve a subir (suben como su referencia)', async () => {   // al día a propósito (D-762): sin fecha, en «Sin fecha»
    await tablero([pub(1)]);
    await enMovilPagina(async () => {
      const F = ftMundo(), a = await ftJpeg(1200, 800, '#7a4a3c'), b = await ftJpeg(800, 1200, '#3c6a7a'), sa = await ftHuella(a), sb = await ftHuella(b);
      F.arch.set(`tareas/${sa}.jpg`, a); F.arch.set(`tareas/${sb}.jpg`, b);
      let enVuelo = 0, maxVuelo = 0, pedidas = 0; const arch0 = F.al.archivo;
      F.al.archivo = async (...x) => { pedidas++; enVuelo++; maxVuelo = Math.max(maxVuelo, enVuelo); try { await espera(150); return await arch0(...x); } finally { enVuelo--; } };
      const ref = (s, x) => ({ __blob: 'pendiente', sha256: s, tam: x.size, tipo: 'image/jpeg', ruta: `tareas/${s}.jpg` });
      const id = 'tkmv45fotostarea', ahora = new W.Date().toISOString();
      const rec = { id, tipo: 'tarea', txt: 'Revisar las fotos de la sesión de otoño en la panadería del barrio', creada: ahora, at: ahora, fotos: [{ id: 'tfmv45a', w: 1200, h: 800, blob: ref(sa, a), mini: ref(sa, a) }, { id: 'tfmv45b', w: 800, h: 1200, blob: ref(sb, b), mini: ref(sb, b) }] };
      try {
        await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(rec, id)); await M._in.diario.vaciar();
        M._in.NUBE.activa = true; const n = M.nube._con(F.sv, F.al); aLaVista();
        igual((await n.abrir()).modo, 'mirando', 'la nube del iPhone no abrió mirando');
        await M.movil.releer(); await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${id}"]`);
        clicCara(`#movil [data-a="tver"][data-id="${id}"]`);
        await hojaCara('.mv-tira', 'la tira de fotos de la tarea');
        const imgs = () => [...W.document.querySelectorAll('#movil .hoja .mv-tf img.mi')];
        igual(imgs().length, 2, 'las fotos de la tarea');
        await hasta(() => imgs().every(verFoto), 10000, 'las fotos de la tarea');
        imgs().forEach((im, i) => ok(proporcion(im, [1.5, 2 / 3][i]), `la proporción de la foto ${i + 1}: ${im.naturalWidth}×${im.naturalHeight}`));
        igual([pedidas, maxVuelo], [2, 1], 'bajadas y a la vez');
        const r2 = await M._in.idbGet('tareas', id);
        ok(r2.fotos.every(f => f.blob instanceof W.Blob), 'el registro sin sus fotos bajadas');
        igual((await M._in.diario.leer()).filter(e => e.a === 'tareas').length, 0, 'bajar se apuntó en el diario');
        // marcarla hecha: el registro sube con sus fotos como referencias, sin volver a subir ninguna
        clicCara('#movil .hoja [data-ed-a="cancelar"]'); await sinHoja();   // la hoja de la tarea es editable (D-272)
        await hasta(() => M.movil._ST.fase === 'mirando', 4000, 'la cara mirando');
        clicCara(`#movil .casilla[data-id="${id}"]`);
        await hasta(async () => !M.movil._ST.guardando && F.valor('tareas', id) && F.valor('tareas', id).hecha, 15000, 'la tarea hecha arriba');
        const arriba = F.valor('tareas', id);
        ok(arriba.fotos.every((f, i) => f.blob && f.blob.__blob && f.blob.sha256 === [sa, sb][i]), 'las fotos de arriba no son sus referencias: ' + json(arriba.fotos.map(f => f.blob)));
        igual(F.subidas.filter(x => /^tareas\//.test(x)), [], 'marcarla hecha volvió a subir sus fotos');
      } finally { await nbLimpiar(); await M._in.diario.sinDiario('tareas', 'readwrite', st => st.delete(id)); await M._in.diario.vaciar(); try { W.localStorage.removeItem('mesa-movil-ops'); } catch (e) { /* */ } }
    });
  });

  prueba('MV46', 'El iPhone baja la foto de una sesión cuando se ve (D-271, punto 1; lecciones 199 y 200): MESA.nube.archivo baja el `blob` de `tfotos`, lo escribe sin diario y avisa; pedirla dos veces es una bajada; lo que ya está aquí se da tal cual; el `mini`, no; sin nube, nada', async () => {
    await tablero([pub(1)]);
    await enMovilPagina(async () => {
      const F = ftMundo(), a = await ftJpeg(1600, 1067, '#556b2f'), sa = await ftHuella(a), k = 'tfmv46sesion';
      F.arch.set(`tfotos/${sa}.jpg`, a);
      let pedidas = 0; const arch0 = F.al.archivo; F.al.archivo = async (...x) => { pedidas++; return arch0(...x); };
      const ref = { __blob: 'pendiente', sha256: sa, tam: a.size, tipo: 'image/jpeg', ruta: `tfotos/${sa}.jpg` };
      const llegadas = [], oye = e => llegadas.push(e.detail); W.document.addEventListener('mesa-archivo-llego', oye);
      try {
        await M._in.diario.sinDiario('tfotos', 'readwrite', st => st.put({ id: k, w: 1600, h: 1067, blob: ref, mini: { ...ref } }, k)); await M._in.diario.vaciar();
        igual(await M.nube.archivo('tfotos', k, 'el valor.blob'), null, 'sin nube dio algo');
        igual(pedidas, 0, 'sin nube se pidió');
        M._in.NUBE.activa = true; M.nube._con(F.sv, F.al);
        const [b1, b2] = await Promise.all([M.nube.archivo('tfotos', k, 'el valor.blob'), M.nube.archivo('tfotos', k, 'el valor.blob')]);
        ok(b1 instanceof W.Blob && b1.size === a.size && b2 && b2.size === a.size, 'la foto bajada');
        igual(pedidas, 1, 'dos peticiones de la misma foto');
        const r = await M._in.idbGet('tfotos', k);
        ok(r.blob instanceof W.Blob && r.blob.size === a.size && M._in.esRefNube(r.mini), 'el registro tras bajar');
        igual(llegadas.map(x => x.a + '|' + x.k + '|' + x.ruta), ['tfotos|' + k + '|el valor.blob'], 'el aviso de que llegó');
        igual((await M._in.diario.leer()).filter(e => e.a === 'tfotos').length, 0, 'bajar se apuntó en el diario');
        const b3 = await M.nube.archivo('tfotos', k, 'el valor.blob');
        ok(b3 && b3.size === a.size && pedidas === 1, 'la de aquí se volvió a bajar');
        igual(await M.nube.archivo('tfotos', k, 'el valor.mini'), null, 'el mini se bajó');
      } finally { W.document.removeEventListener('mesa-archivo-llego', oye); await nbLimpiar(); await M._in.diario.sinDiario('tfotos', 'readwrite', st => st.delete(k)); await M._in.diario.vaciar(); }
    });
  });

  prueba('MV52', 'Hoy con el interruptor «Tareas» (D-271, punto 2; lección 233): al abrir la app está apagado y las cinco cifras son las de la página del Mac recién abierta; encendido, las del Mac con «Tareas» (una tarea vencida sale solo entonces); al volver a abrir, apagado; su diana, de 44 px', async () => {
    await tableroMovil();
    const h = M._in.hoy(), antes = new W.Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1, +h.slice(8, 10) - 2)).toISOString().slice(0, 10);
    const id = 'tkmv52vencidaayer', txt = 'Llamar al proveedor de café para cerrar el pedido de noviembre', ahora = new W.Date().toISOString();
    await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put({ id, tipo: 'tarea', txt, fecha: antes, creada: ahora, at: ahora }, id));
    const cinco = R => ['pasado', 'hoy', 'man', 'espera', 'falta'].map(k => R.cifras[k] || 0);
    // el Mac: su página recién abierta (el interruptor apagado, D-180) y con «Tareas» encendido
    await M.personal.abrir(); const mac0 = cinco(await M.personal.datos());
    await M.personal.set({ avTareas: true }); const mac1 = cinco(await M.personal.datos()); M.personal.cerrar();
    ok(mac1[0] > mac0[0], 'en el Mac la tarea vencida no cuenta con «Tareas»: ' + json([mac0, mac1]));
    try {
      await enMovilPagina(async () => {
        await M.movil.releer();
        const cifras = () => [...W.document.querySelectorAll('#movil .cifra .v')].map(x => +x.textContent), sw = () => W.document.querySelector('#movil [data-a="avt"]');
        await hasta(() => sw() && W.document.querySelector('#movil .cifras'), 6000, 'el interruptor de Hoy');
        ok(sw().getAttribute('role') === 'switch' && sw().getAttribute('aria-checked') === 'false', 'el interruptor no empieza apagado');
        igual(cifras(), mac0, 'apagado, las cifras no son las de la página del Mac');
        ok(!W.document.getElementById('movil').innerText.includes(txt), 'apagado, sale la tarea');
        const d = diana(sw()); ok(d.h >= 44 - 0.5 && d.w >= 44, 'la diana del interruptor: ' + d.w + '×' + d.h);
        sw().click();
        await hasta(() => W.document.getElementById('movil').innerText.includes(txt), 4000, 'la tarea con «Tareas» encendido');
        ok(sw().getAttribute('aria-checked') === 'true', 'el interruptor no quedó encendido');
        igual(cifras(), mac1, 'encendido, las cifras no son las del Mac con «Tareas»');
        W.__mv52 = 1; W.location.reload();
        await hasta(() => !W.__mv52 && W.MESA && W.MESA.movil && sw(), 15000, 'Hoy otra vez');
        M = W.MESA; if (M._test && M._test.reloj) M._test.reloj(RELOJ_PRUEBAS);   // tras recargar, el MESA de la página vieja ya no contesta
        ok(sw().getAttribute('aria-checked') === 'false', 'al volver a abrir no está apagado');
      });
    } finally { await M._in.diario.sinDiario('tareas', 'readwrite', st => st.delete(id)); await M._in.diario.vaciar(); }
  });

  prueba('MV50', 'Atrás en el iPhone (D-271, punto 3; lección 223): cambiar de vista o de mes no apila; «‹ Clientes» va directo a Clientes; una publicación abierta desde Hoy dice «‹ Hoy» y vuelve a Hoy; desde el mes, «‹ <mes>» y vuelve a esa vista; abierta sin historial, vuelve a su lista sin history.back()', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const H = W.history, c = { push: 0, back: 0 }, p0 = H.pushState, b0 = H.back;
      H.pushState = function (...a) { c.push++; return p0.apply(H, a); }; H.back = function () { c.back++; return b0.apply(H); };
      const toca = async (sel, que) => { await hasta(() => W.document.querySelector(sel), 6000, que || sel); W.document.querySelector(sel).click(); await espera(250); };
      const hash = () => decodeURIComponent(W.location.hash.slice(1)), volver = () => (W.document.querySelector('#movil .top .back span') || {}).textContent;
      try {
        await toca('#movil .tab[data-ir="clientes"]', 'la pestaña Clientes'); await enMensuales();
        await toca(`#movil .cli[data-ir^="mes/${key}/"]`, 'el cliente');
        const mesDe = id => M.movil._L.vista.posts.find(x => x.id === id).mes, nombreMes = m => W.MESA._in.MONTHS[+m.slice(5, 7) - 1].replace(/^./, x => x.toUpperCase());
        igual([c.push, volver()], [1, 'Clientes'], 'abrir el mes');
        await toca(`#movil .seg [data-ir^="mes/${key}/cal"]`, 'Calendario');
        await toca(`#movil .seg [data-ir^="mes/${key}/hist"]`, 'Historias');
        await toca(`#movil .seg [data-ir^="mes/${key}/lista"]`, 'Lista');
        igual(c.push, 1, 'cambiar de vista apiló');
        await toca('#movil .top .back', '‹ Clientes');
        await hasta(() => hash() === 'clientes', 4000, 'Clientes');
        igual(c.back, 1, '«‹ Clientes» no volvió atrás una vez');
        // desde Hoy: «‹ Hoy»
        await toca('#movil .tab[data-ir="hoy"]', 'la pestaña Hoy');
        await toca(`#movil .fila[data-ir^="pub/${key}/"]`, 'una publicación de Hoy');
        igual(volver(), 'Hoy', 'la publicación abierta desde Hoy');
        await toca('#movil .top .back', '‹ Hoy');
        await hasta(() => hash() === 'hoy', 4000, 'Hoy');
        const fh = W.document.querySelector(`#movil .fila[data-ir^="mes/${key}/hist"]`);
        if (fh) { fh.click(); await hasta(() => volver() === 'Hoy', 3000, '«‹ Hoy»'); igual(volver(), 'Hoy', 'el mes abierto desde las historias de Hoy'); await toca('#movil .top .back', '‹ Hoy desde el mes'); await hasta(() => hash() === 'hoy', 4000, 'Hoy desde el mes'); }
        await toca('#movil .tab[data-ir="clientes"]'); await toca(`#movil .cli[data-ir^="mes/${key}/"]`); const b0 = c.back;
        await toca('#movil .tab[data-ir="clientes"]', 'la pestaña Clientes desde el mes');
        await hasta(() => hash() === 'clientes', 4000, 'Clientes desde la pestaña'); igual(c.back, b0 + 1, 'la pestaña no volvió atrás (el gesto de Safari haría otra cosa)');
        // desde el mes en Calendario: «‹ <mes>» y vuelve a esa vista
        await toca('#movil .tab[data-ir="clientes"]'); await toca(`#movil .cli[data-ir^="mes/${key}/"]`); await toca(`#movil .seg [data-ir^="mes/${key}/cal"]`);
        const enCal = hash();
        await toca(`#movil .fila[data-ir^="pub/${key}/"]`, 'una publicación del calendario');
        const mCal = enCal.split('/')[3]; igual(volver(), nombreMes(/^\d{4}-\d{2}$/.test(mCal || '') ? mCal : mesDe(hash().split('/')[2])), 'la publicación abierta desde el mes');
        const b1 = c.back; await toca('#movil .top .back', '‹ mes');
        await hasta(() => hash() === enCal, 4000, 'el calendario del mes');
        igual(c.back, b1 + 1, 'volver al mes no fue history.back()');
        // abierta sin historial (al volver a abrir la app en ella): vuelve a su lista sin history.back()
        H.replaceState(null, '', '#pub/' + key + '/r1'); W.dispatchEvent(new W.PopStateEvent('popstate')); await espera(300);
        const b2 = c.back; await toca('#movil .top .back', '‹ mes sin historial');
        await hasta(() => hash() === `mes/${key}/lista/${mesDe('r1')}`, 4000, 'su lista');
        igual(c.back, b2, 'sin historial usó history.back()');
        await toca('#movil .top .back', '‹ Clientes sin historial');
        await hasta(() => hash() === 'clientes', 4000, 'Clientes sin historial');
        igual(c.back, b2, 'sin historial usó history.back() hacia Clientes');
      } finally { H.pushState = p0; H.back = b0; }
    });
  });

  prueba('MV53', 'Los captions enteros en la publicación del iPhone (D-271, punto 4): uno de 2.200 caracteres en 20 líneas sale entero, sin plegar ni «Ver entero»', async () => {
    const key = await tableroMovil();
    const largo = Array.from({ length: 20 }, (_, i) => `Línea ${i + 1}: pan recién hecho cada mañana, mantequilla cultivada y café de tueste claro en la barra del obrador. `).join('\n').padEnd(2200, '·').slice(0, 2200);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'Cercano', text: largo }, { tone: 'Profesional', text: 'dos' }, { tone: 'Poético', text: 'tres' }], force: true }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } }); await M.flush();
    await enMovilPagina(async () => {
      await irMovil(`#pub/${key}/r1`, '#movil .cap-b .cap-t');
      const t = W.document.querySelector('#movil .cap-b .cap-t');
      igual(t.textContent.length, 2200, 'el caption');
      ok(t.scrollHeight - t.clientHeight <= 1 && W.getComputedStyle(t).webkitLineClamp === 'none', 'el caption plegado: ' + t.clientHeight + ' de ' + t.scrollHeight);
      ok(!/Ver entero|Ver menos/.test(W.document.getElementById('movil').innerText), 'sale «Ver entero»');
    });
  });

  prueba('MV48', 'Mirar cada 10 s con la pantalla delante (D-271, punto 5; lección 225): tras abrir la nube del iPhone, la mirada de abrir y otra antes de 10,6 s; con la app en segundo plano, ninguna', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const sv = srvMovil(key), n = M.nube._con({ rpc: (fn, a) => sv.rpc(fn, a) });
      let k = 0; const m0 = n.mirar; n.mirar = function (...a) { k++; return m0.apply(n, a); };
      M._in.NUBE.activa = true; await M._in.diario.vaciar();
      try {
        const r = await M.nube._abrir(); igual(r && r.modo, 'mirando', 'la nube del iPhone no abrió mirando');
        await espera(10600);
        ok(k >= 2, 'en 10,6 s, ' + k + ' miradas (la de abrir y otra a los 10 s)');
        Object.defineProperty(W.document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        const k1 = k; await espera(10600);
        igual(k, k1, 'en segundo plano miró');
      } finally { delete W.document.visibilityState; await nbLimpiar(); }
    });
  });

  prueba('MV54', 'Releer lo bajado no rehace la pantalla del iPhone (D-271, punto 5): con mirar cada 10 s, una bajada que no cambia la publicación no la vuelve a dibujar (el carrusel sigue en su foto y sus imágenes son las mismas); una que la cambia, la redibuja en la misma foto del carrusel', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      aLaVista(); await irMovil(`#pub/${key}/r2`, '#movil .car .lam img.mi');
      const tira = () => W.document.querySelector('#movil [data-car]');
      await hasta(() => tira() && tira().scrollWidth > tira().clientWidth, 4000, 'el carrusel');
      tira().scrollLeft = tira().clientWidth; await espera(300);
      const t0 = tira(), img0 = W.document.querySelector('#movil .car .lam img.mi');
      await M.movil.releer(); await espera(300);
      ok(tira() === t0 && img0.isConnected, 'releer sin cambios volvió a dibujar la publicación');
      igual(Math.round(tira().scrollLeft / tira().clientWidth), 1, 'el carrusel volvió a la primera foto');
      // la publicación cambia por debajo (como al bajar de la nube): se redibuja, en la misma foto
      const B = await M._in.idbGet('boards', key); B.slots.find(x => x.id === 'r2').name = 'Carrusel de otoño con nombre cambiado en la Mesa';
      await M._in.diario.sinDiario('boards', 'readwrite', st => st.put(B, key)); await M._in.diario.vaciar();
      await M._in.movil.releer(); await M.movil.releer(); await espera(300);
      await hasta(() => /nombre cambiado en la Mesa/.test(W.document.querySelector('#movil .pub-h h1').textContent), 4000, 'el nombre nuevo');
      igual(Math.round(tira().scrollLeft / tira().clientWidth), 1, 'tras redibujar, el carrusel volvió a la primera foto');
      // desde Hoy: lo que baja de la publicación abierta se ve al volver a ella (revisión funcional, MEDIA 2)
      await irMovil('#hoy', '#movil .cifras');
      const B2 = await M._in.idbGet('boards', key); B2.slots.find(x => x.id === 'r2').name = 'Carrusel de otoño cambiado otra vez desde Hoy';
      await M._in.diario.sinDiario('boards', 'readwrite', st => st.put(B2, key)); await M._in.diario.vaciar();
      await M._in.movil.releer(); await M.movil.releer(); await espera(200);
      await irMovil(`#pub/${key}/r2`, '#movil .pub-h h1');
      ok(/cambiado otra vez desde Hoy/.test(W.document.querySelector('#movil .pub-h h1').textContent), 'al volver, la publicación enseña lo viejo: ' + W.document.querySelector('#movil .pub-h h1').textContent);
    });
  });

  prueba('MV51', 'El iPhone en apaisado a pantalla completa (D-271, punto 6; lecciones 226 y 227): a 956×440 el contenido, la barra de pestañas y las hojas ocupan el ancho, sin salirse; los textos largos con su ancho de lectura; la foto entera cabe en el alto; la zona segura de los lados llega también a lo fijo', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const ancho = sel => { const e = W.document.querySelector(sel); return e ? e.getBoundingClientRect().width : 0; }, sale = () => W.document.documentElement.scrollWidth - W.innerWidth;
      await irMovil('#hoy', '#movil .cifras');
      ok(ancho('#movil .main') >= W.innerWidth - 1 && ancho('#movil .tabs-in') >= W.innerWidth - 1, 'Hoy no ocupa el ancho: ' + ancho('#movil .main') + ' y ' + ancho('#movil .tabs-in') + ' de ' + W.innerWidth);
      ok(sale() <= 0, 'Hoy se sale ' + sale() + ' px');
      await irMovil(`#pub/${key}/r1`, '#movil .car .lam');
      ok(ancho('#movil .main') >= W.innerWidth - 1 && sale() <= 0, 'la publicación no ocupa el ancho o se sale');
      const lam = W.document.querySelector('#movil .car .lam').getBoundingClientRect();
      ok(lam.height <= W.innerHeight * 0.7 + 1, 'la foto no cabe en el alto: ' + lam.height);
      const t = W.document.querySelector('#movil .cap-t'); ok(t && t.getBoundingClientRect().width < 720 && W.getComputedStyle(t).maxWidth !== 'none', 'el caption sin ancho de lectura: ' + (t && t.getBoundingClientRect().width));
      clicCara('#movil [data-a="estado"]'); await hojaCara('.estados', 'la hoja del estado');
      ok(ancho('#movil .hoja') >= W.innerWidth - 1, 'la hoja no ocupa el ancho: ' + ancho('#movil .hoja'));
      // la zona segura de los lados (Chrome no la emula: se fuerza su variable) llega a la barra, al contenido, a las pestañas y a la hoja
      const raizM = W.document.getElementById('movil'); raizM.style.setProperty('--sa-l', '47px'); raizM.style.setProperty('--sa-r', '47px'); await espera(60);
      const pl = sel => parseFloat(W.getComputedStyle(W.document.querySelector(sel)).paddingLeft);
      ok(pl('#movil .top-in') >= 47 && pl('#movil .main') >= 47 && pl('#movil .hoja') >= 47, 'la zona segura no llega: ' + json([pl('#movil .top-in'), pl('#movil .main'), pl('#movil .hoja')]));
      raizM.style.removeProperty('--sa-l'); raizM.style.removeProperty('--sa-r');
      W.document.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); raizM.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(400);
      await irMovil('#tareas', '#movil .nueva');
      ok(pl('#movil .tabs-in') >= 0 && ancho('#movil .tabs-in') >= W.innerWidth - 1, 'las pestañas en Tareas');
    }, { w: 956, h: 440 });
  });

  // un arrastre con el dedo sobre un elemento del iPhone (toques sintéticos: la cara solo lee touches, timeStamp y target)
  const toqueMv = (el, tipo, x, y) => { const e = new W.Event(tipo, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: tipo === 'touchend' ? [] : [{ clientX: x, clientY: y, identifier: 1, target: el }] }); el.dispatchEvent(e); return e; };
  async function arrastrarMv(el, dy, pasos = 4, ms = 0) {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + Math.min(10, r.height / 2);
    toqueMv(el, 'touchstart', x, y); let movido = null;
    for (let i = 1; i <= pasos; i++) { if (ms) await espera(ms); const e = toqueMv(el, 'touchmove', x, y + dy * i / pasos); if (movido === null) movido = e.defaultPrevented; }
    toqueMv(el, 'touchend', x, y + dy); return movido;
  }
  prueba('MV47', 'Cerrar una hoja del iPhone arrastrándola hacia abajo (D-271, punto 7; lecciones 201–204 y 224): desde su cabecera o, arriba del todo, desde cualquier punto; lanzada deprisa se cierra y despacio y corta vuelve; desde las ruedas, nunca; tras redibujarse, igual; el foco vuelve; arrastrar «no contesta» es «Ahora no» y «Guardar» no se queda colgado', async () => {
    const key = await tableroMovil(); await sinTareas();
    await enMovilPagina(async () => {
      const { decidirArrastre: dec, cierraArrastre: cie } = M.movil._t;
      ok(dec({ dy: 6, dx: 1, enCabecera: true }) && dec({ dy: 6, dx: 0, arriba: true }) && !dec({ dy: 6, dx: 0, arriba: false }) && !dec({ dy: 6, dx: 0, enCabecera: true, enControl: true }) && !dec({ dy: -6, dx: 0, enCabecera: true }) && !dec({ dy: 3, dx: 9, enCabecera: true }), 'cuándo tira de la hoja');
      ok(cie({ dy: 30, v: 1.2, alto: 500 }) && !cie({ dy: 30, v: 0.1, alto: 500 }) && cie({ dy: 300, v: 0, alto: 500 }) && !cie({ dy: 10, v: 0.6, alto: 500 }) && cie({ dy: 120, v: 0.9, alto: 500 }), 'cuándo se cierra al soltar');
      const hoja = () => W.document.querySelector('#movil .hoja.on');
      await irMovil(`#pub/${key}/r1`, '#movil [data-a="estado"]');
      const boton = W.document.querySelector('#movil [data-a="estado"]'); boton.focus(); boton.click(); await hojaCara('.estados', 'la hoja del estado');
      // despacio y corto, desde el título: vuelve
      ok(await arrastrarMv(hoja().querySelector('h2'), 40, 8, 40), 'el arrastre desde el título no tiró de la hoja');
      await espera(450); ok(hoja() && !hoja().style.transform, 'despacio y corto la cerró o no volvió: ' + (hoja() && hoja().style.transform));
      // deprisa, pero el dedo se para antes de soltar: no se lanza (revisión funcional, MEDIA 3)
      { const t = hoja().querySelector('h2'), r = t.getBoundingClientRect(), x = r.left + 20, y = r.top + 8;
        toqueMv(t, 'touchstart', x, y); toqueMv(t, 'touchmove', x, y + 30); toqueMv(t, 'touchmove', x, y + 60); await espera(300); toqueMv(t, 'touchend', x, y + 60); }
      await espera(450); ok(hoja(), 'deprisa y parado antes de soltar, se cerró');
      // deprisa, desde una opción con la hoja arriba del todo: se cierra y el foco vuelve
      await arrastrarMv(hoja().querySelector('.estado-op'), 140, 3);
      await hasta(() => !W.document.querySelector('#movil .hoja'), 2000, 'que se cierre lanzada deprisa');
      await espera(50); ok(W.document.activeElement === W.document.querySelector('#movil [data-a="estado"]'), 'el foco no volvió a «Estado»');
      // la hoja de la fecha con sus ruedas: desde las ruedas no se cierra; redibujada, desde su título sí
      clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
      if (!hoja().querySelector('.ruedas')) { clicCara('#movil .hoja [data-a2="ponhora"]'); await hojaCara('.ruedas', 'las ruedas'); }
      await arrastrarMv(hoja().querySelector('.rueda'), 160, 3); ok(hoja() && !hoja().style.transition, 'arrastrar la rueda tiró de la hoja');   // al día a propósito: frenar el gesto ya no dice que se arrastró la hoja (D-389, la página no se mueve); lo dice la hoja
      await espera(400); ok(hoja(), 'arrastrar la rueda cerró la hoja');
      clicCara(`#movil .hoja [data-dia]:not([disabled])`); await espera(80);   // la hoja se redibuja
      await arrastrarMv(hoja().querySelector('h2'), 200, 3);
      await hasta(() => !W.document.querySelector('#movil .hoja'), 2000, 'que se cierre la redibujada');
      // una pregunta arrastrada es «Ahora no»
      const C = await nubeCara(key, { ceder: false }); C.sv.callar(true);
      try {
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha otra vez');
        clicCara('#movil .hoja [data-dia="2026-11-10"]'); await espera(60); clicCara('#movil .hoja [data-a2="guardar"]');
        await hojaCara('[data-r="forzar"]', '«no contesta»');
        await arrastrarMv(hoja().querySelector('h2'), 260, 3);
        await hasta(() => !M.movil._ST.guardando, 6000, 'que «Guardar» acabe');
        const cola = JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]');
        ok(cola.length === 1 && cola[0].estado === 'quedo' && cola[0].campo === 'fecha', 'la fecha no quedó en «sin subir»: ' + json(cola));
      } finally { await C.fin(); }
    });
  });

  prueba('MV49', 'El estado de arriba a la derecha del iPhone solo sale cuando hay algo (D-271, punto 8; lecciones 212 y 222): mirando y sin nada que subir, nada (ni «Al día»); tras guardar, el aviso «Guardado» y arriba nada; sin conexión, lo dice; con un cambio sin subir, «1 sin subir»; el título, centrado y entero a 375 con y sin estado', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      const chip = () => W.document.querySelector('#movil .top-r .nube'), txt = () => (chip() || {}).textContent || '';
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        ok(!chip(), 'mirando y al día sale «' + txt() + '»');
        const tEl = W.document.querySelector('#movil .top-t'), t = tEl.getBoundingClientRect(), ajusta = tEl.closest('.top').classList.contains('ajusta');
        ok(ajusta ? tEl.scrollWidth > tEl.clientWidth - 1 || t.width >= 80 : Math.abs((t.left + t.right) / 2 - W.innerWidth / 2) <= 2, 'el título no va centrado sin estado (o, si no cabe centrado, no ocupa el hueco)');
        ok(t.width >= 80, 'sin estado el título se queda en ' + Math.round(t.width) + ' px');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-10"]'); await elDia('2026-11-10'); clicCara('#movil .hoja [data-a2="guardar"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar');
        await espera(300); ok(!chip(), 'tras guardar, arriba sale «' + txt() + '»');
        // sin conexión: lo dice, y un cambio guardado sin red queda en «1 sin subir»
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-12"]'); await elDia('2026-11-12');
        W.dispatchEvent(new W.Event('offline')); await espera(150);
        ok(/Sin conexión|Sin red/.test(txt()), 'sin conexión no lo dice: «' + txt() + '»');
        const tt = W.document.querySelector('#movil .top-t').getBoundingClientRect(), ch = chip().getBoundingClientRect();
        ok(tt.right <= ch.left + 0.5, 'el estado tapa el título');
        ok(tt.width >= 80, 'sin conexión el título se queda en ' + Math.round(tt.width) + ' px (revisión de dibujo, ALTA 1)');
        ok(!/\d:\d/.test(txt()), 'el estado lleva la hora: «' + txt() + '»');
        clicCara('#movil .hoja [data-a2="guardar"]'); await espera(200);
        W.dispatchEvent(new W.Event('online'));
        await hasta(() => /1 sin subir/.test(txt()), 4000, '«1 sin subir»');
      } finally { W.localStorage.removeItem('mesa-movil-ops'); await C.fin(); }
    }, { w: 375, h: 667 });
  });

  prueba('MV55', 'Lo que vio el dibujo del lote B en la cara (D-271, arreglos): «vencida» va antes del estado en la fila del mes, sin cortarse a 375 (las marcas de escritura, al leer una sesión: MV61)', async () => {
    const key = await tableroMovil();
    const h = M._in.hoy(), ayer = new W.Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1, +h.slice(8, 10) - 1)).toISOString().slice(0, 10);
    M._test.setSlot('r2', { date: M._in.madridISO(ayer, '10:00') }); await M.flush();
    await enMovilPagina(async () => {
      await irMovil(`#mes/${key}/lista`, `#movil .fila[data-ir="pub/${key}/r2"]`);
      const f = W.document.querySelector(`#movil .fila[data-ir="pub/${key}/r2"]`), t2 = f.querySelector('.t2'), roja = t2.querySelector('.roja');
      ok(roja && /vencida/.test(roja.textContent) && t2.firstElementChild === roja, 'la fila no empieza por «vencida»: ' + t2.textContent);
      ok(roja.getBoundingClientRect().right <= t2.getBoundingClientRect().right + 0.5, '«vencida» se corta');
    }, { w: 375, h: 667 });
  });

  prueba('MV56', 'Guardar de fondo (D-271, punto 9; lecciones 207 y 235): tras «Guardar» se puede ir a otra pantalla; un choque sale donde está Kevin, con el nombre de la publicación, y nunca cierra la hoja que tenga abierta; cerrado sin decidir, la publicación vuelve a lo de la Mesa y arriba dice «1 sin subir»', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        const nombre = M.movil._L.vista.posts.find(x => x.id === 'r1').nombre;
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        const rec = await M._in.idbGet('boards', key); rec.slots.find(s => s.id === 'r1').date = '2026-11-08T12:00:00.000+01:00'; C.sv.escribirMac('boards', key, rec);   // el Mac, entretanto
        clicCara('#movil .hoja [data-dia="2026-11-10"]'); await elDia('2026-11-10');
        C.corte.demora = 400;
        clicCara('#movil .hoja [data-a2="guardar"]'); await espera(30);
        W.location.hash = '#tareas';   // Kevin sigue: se va a Tareas y abre la hoja de la fecha de una tarea nueva
        await hasta(() => W.document.querySelector('#movil [data-a="nfecha"]'), 4000, 'Tareas');
        clicCara('#movil [data-a="nfecha"]'); await hojaCara('.selcal', 'la hoja de la fecha de la tarea');
        await espera(1500);
        ok(W.document.querySelector('#movil .hoja .selcal') && !W.document.querySelector('#movil .hoja [data-r="mio"]'), 'el choque cerró la hoja que Kevin estaba usando');
        clicCara('#movil .hoja [data-a2="cancelar"]'); C.corte.demora = 0;
        const h = await hojaCara('[data-r="mio"]', 'el choque en Tareas');
        ok(/^#tareas/.test(W.location.hash), 'el choque no salió donde estaba Kevin: ' + W.location.hash);
        ok(h.innerText.includes(nombre) && /Lo tuyo/.test(h.innerText) && /En la Mesa/.test(h.innerText), 'el choque no nombra la publicación: ' + h.innerText);
        W.document.querySelector('#movil .hoja').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));   // sin decidir
        await hasta(() => !M.movil._ST.guardando, 8000, 'que acabe');
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        const f = W.document.querySelector('#movil [data-a="fecha"]');
        ok(/8 nov/i.test(f.textContent) && !f.querySelector('.mv-gira'), 'la publicación no volvió a lo de la Mesa: ' + f.textContent);
        ok(/1 sin subir/.test(W.document.querySelector('#movil .top').innerText), 'arriba no dice «1 sin subir»');
      } finally { W.localStorage.removeItem('mesa-movil-ops'); await C.fin(); }
    });
  });

  prueba('MV57', 'El monograma que se llena (D-271, punto 10; lección 230): mientras bajan fotos, el de Hoy se vacía y se llena según las que llegan; en una pantalla con «‹ atrás», sale uno pequeño a la derecha (variante B) mientras se guarda; lo que dura menos de 0,4 s no se ve; al acabar, vuelve a estar lleno y el pequeño se va; el estado de arriba ya no dice «Guardando…»', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const bajan = (pend, hechas) => W.document.dispatchEvent(new W.CustomEvent('mesa-bajan-fotos', { detail: { pend, hechas } }));
      const grande = () => W.document.querySelector('#movil .top-l > .mono-w'), vacio = el => parseFloat(el.style.getPropertyValue('--vacio')) || 0;
      await irMovil('#hoy', '#movil .cifras');
      bajan(1, 0); await espera(150); bajan(0, 1); await espera(500);
      ok(!grande().classList.contains('trabaja'), 'lo que dura menos de 0,4 s se vio');
      bajan(4, 0); await hasta(() => grande().classList.contains('trabaja') && vacio(grande()) > 90, 3000, 'el monograma, vacío');
      ok(grande().classList.contains('trabaja') && vacio(grande()) > 90, 'bajando 4 fotos, el monograma no se vació: ' + grande().className + ' ' + vacio(grande()));
      bajan(2, 2); await espera(60);
      ok(Math.abs(vacio(grande()) - 50) < 1, 'con la mitad bajada, no está a la mitad: ' + vacio(grande()));
      ok(/Bajando la Mesa · 50 %/.test(grande().getAttribute('aria-label') || ''), 'VoiceOver no dice lo que baja: ' + grande().getAttribute('aria-label'));
      bajan(0, 4); await hasta(() => !grande().classList.contains('trabaja') && vacio(grande()) === 0, 3000, 'el monograma, lleno');
      ok(!grande().classList.contains('trabaja') && vacio(grande()) === 0, 'al acabar no vuelve a estar lleno');
      // guardar en la publicación (con «‹ atrás»): el pequeño de la derecha, mientras guarda
      const C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        const mini = () => W.document.querySelector('#movil .top-r .top-fila > .mono-w.mini');
        ok(mini() && mini().hidden, 'el pequeño se ve sin trabajo');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-10"]'); await elDia('2026-11-10');
        C.corte.demora = 500; clicCara('#movil .hoja [data-a2="guardar"]');
        await hasta(() => mini() && !mini().hidden && mini().classList.contains('trabaja'), 3000, 'el monograma pequeño mientras guarda');
        ok(!/Guardando/.test((W.document.querySelector('#movil .top-r [data-chip]') || {}).textContent || ''), 'el estado de arriba dice «Guardando…»');
        C.corte.demora = 0;
        await hasta(() => /Guardado/.test(avisoCara()), 15000, '«Guardado»');
        await hasta(() => !mini() || mini().hidden, 3000, 'que el pequeño se vaya');
      } finally { await C.fin(); }
    });
  });

  prueba('MV58', 'Claro u oscuro en el iPhone (D-271, punto 11; lección 229; desde «Ajustes», D-520 y D-522): la fila «Apariencia» dice lo elegido y abre «Apariencia» (Como el iPhone · Claro · Oscuro); elegir cambia al momento, con sus theme-color, y se recuerda en este aparato; al volver a abrir, tema.js lo pinta y en el móvil nunca redirige; «Como el iPhone» vuelve a seguirlo', async () => {
    await tableroMovil();
    try {
      await enMovilPagina(async () => {
        const raizH = () => W.document.documentElement, sistema = W.matchMedia('(prefers-color-scheme: dark)').matches, fil = () => W.document.querySelector('#movil [data-aj="tema"]');
        const aApariencia = async () => { await irMovil('#hoy', '#movil [data-ir="ajustes"]'); W.document.querySelector('#movil [data-ir="ajustes"]').click(); await hasta(() => fil(), 6000, '«Ajustes»'); fil().click(); return hojaCara('[data-tema]', '«Apariencia»'); };
        const h = await aApariencia();
        igual([...h.querySelectorAll('[data-tema]')].map(b => b.dataset.tema), ['auto', 'claro', 'oscuro'], 'las filas de «Apariencia»');
        ok(h.querySelector('[data-tema="auto"]').classList.contains('on'), 'sin elegir, «Como el iPhone» no está marcada');
        const otro = sistema ? 'claro' : 'oscuro', osc = otro === 'oscuro';
        h.querySelector(`[data-tema="${otro}"]`).click(); await espera(80);
        ok((raizH().dataset.theme === 'dark') === osc && W.localStorage.getItem('mesa-movil-tema') === otro, 'elegir no cambió el modo o no se recordó');
        ok(mvTxt(fil().querySelector('.mv-aj-val')) === (otro === 'claro' ? 'Claro' : 'Oscuro') && W.document.querySelector(`#movil .hoja [data-tema="${otro}"]`).classList.contains('on'), 'la fila o la hoja no marcan lo elegido');
        ok([...W.document.querySelectorAll('meta[name="theme-color"]')].every(m => m.getAttribute('content') === (osc ? '#15110E' : '#F4EFE8')), 'los theme-color no siguen lo elegido');
        W.__mv58 = 1; W.location.reload();
        await hasta(() => !W.__mv58 && W.MESA && W.MESA.movil && W.document.querySelector('#movil .titulo'), 15000, 'la cara otra vez');
        M = W.MESA;   // tras recargar, el MESA de la página vieja ya no contesta (lección 238)
        ok(/movil\.html$/.test(W.location.pathname) && !W.MESA_A_MOVIL && (raizH().dataset.theme === 'dark') === osc, 'tema.js no pintó lo elegido o redirigió: ' + W.location.pathname + ' ' + raizH().dataset.theme);
        const h2 = await aApariencia();
        h2.querySelector('[data-tema="auto"]').click(); await espera(80);
        ok(W.localStorage.getItem('mesa-movil-tema') === null && (raizH().dataset.theme === 'dark') === sistema, '«Como el iPhone» no vuelve a seguirlo');
      });
    } finally { try { W.localStorage.removeItem('mesa-movil-tema'); } catch (e) { /* */ } }
  });

  prueba('MV59', 'La lista del mes con «Publicadas» (D-271, punto 12): lo ya publicado antes de hoy va plegado en «Publicadas · N» al entrar; lo vencido o sin publicar del pasado sigue a la vista; al tocarlo se despliega; al entrar otra vez en el mes, plegado', async () => {
    const key = await tableroMovil();
    const h = M._in.hoy(), dia = n => new W.Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1, +h.slice(8, 10) + n)).toISOString().slice(0, 10);
    M._test.setSlot('r1', { date: M._in.madridISO(dia(-3), '10:00') }); M._test.setSlot('r2', { date: M._in.madridISO(dia(-2), '10:00') }); M._test.setSlot('r3', { date: M._in.madridISO(dia(-1), '10:00') });
    ok(!M.setEstado('r1', 'publicado')[0].error && !M.setEstado('r2', 'publicado')[0].error, 'no se publicaron r1 y r2');
    await M.flush();
    await enMovilPagina(async () => {
      const fila = id => W.document.querySelector(`#movil .fila[data-ir="pub/${key}/${id}"]`), pubs = () => W.document.querySelector('#movil .mv-pubs');
      await irMovil(`#mes/${key}/lista`, '#movil .seg');
      ok(pubs() && /Publicadas/.test(pubs().textContent) && /· 2/.test(pubs().textContent) && pubs().getAttribute('aria-expanded') === 'false', 'sin «Publicadas · 2» plegada: ' + (pubs() && pubs().textContent));
      ok(!fila('r1') && !fila('r2') && fila('r3'), 'plegada, se ven las publicadas o no la del pasado sin publicar');
      pubs().click(); await hasta(() => pubs().getAttribute('aria-expanded') === 'true' && fila('r1') && fila('r2'), 3000, 'desplegada');
      ok(pubs().getAttribute('aria-expanded') === 'true' && fila('r1') && fila('r2'), 'al tocarla no se despliega');
      fila('r1').click(); await hasta(() => W.document.querySelector('#movil .pub-h'), 4000, 'la publicación');
      W.document.querySelector('#movil .top .back').click(); await hasta(() => pubs(), 4000, 'el mes otra vez');
      ok(pubs().getAttribute('aria-expanded') === 'true' && fila('r1'), 'volver de una publicación plegó «Publicadas»');
      await irMovil('#hoy', '#movil .cifras');
      await irMovil(`#mes/${key}/lista`, '#movil .mv-pubs');
      ok(pubs().getAttribute('aria-expanded') === 'false' && !fila('r1'), 'al entrar otra vez en el mes no está plegada');
    });
  });

  prueba('MV60', 'Editar una tarea y una nota desde el iPhone (D-272; lecciones 208, 228, 232 y 234): texto, fecha, cliente, detalles y cada subtarea (añadir, quitar, marcar y cambiar su texto) son operaciones, cada subtarea la suya: otra cambiada en el Mac a la vez no choca; van en su propia cola (una 4.37 no las ve); una nota, solo su texto; sin texto no se guarda', async () => {   // al día a propósito (D-762): la del 12 de noviembre, en «Esta semana» («Más adelante»)
    const key = await tableroMovil(); await sinTareas();
    const id = 'tkmv60editarlatarea', nt = 'ntmv60editarlanota', ahora = new W.Date().toISOString(), cli = M._in.CL[0].id;
    const T0 = { id, tipo: 'tarea', txt: 'Preparar la lista de planos de la sesión de diciembre', fecha: '2026-11-12', detalles: 'Mirar las referencias', creada: ahora, at: ahora,
      subtareas: [{ id: 'stmv60a', txt: 'Pedir las referencias' }, { id: 'stmv60b', txt: 'Elegir 12 fotos' }, { id: 'stmv60c', txt: 'Lista del obrador', hecha: true }, { id: 'stmv60d', txt: 'Reservar el panel LED' }] };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put(T0, id); st.put({ id: nt, tipo: 'nota', txt: 'Ideas para diciembre', creada: ahora, at: ahora }, nt); });
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        C.sv.escribirMac('tareas', id, T0); C.sv.escribirMac('tareas', nt, { id: nt, tipo: 'nota', txt: 'Ideas para diciembre', creada: ahora, at: ahora });
        await M.movil.releer(); await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${id}"]`);
        clicCara(`#movil [data-a="tver"][data-id="${id}"]`); let h = await hojaCara('.mv-ttxt', 'la hoja de la tarea');
        const pon = (sel, v) => { const i = h.querySelector(sel); if (i.isContentEditable) i.textContent = v; else i.value = v; i.dispatchEvent(new W.Event('input', { bubbles: true })); };   // el texto de una nota y «Detalles», el campo del ordenador (D-286)
        pon('[data-ed="txt"]', 'Preparar la lista de planos y el moodboard de diciembre');
        clicCara('#movil .hoja [data-ed-abre="fecha"]'); await hojaCara('.selcal', 'el calendario de la tarea'); clicCara('#movil .hoja [data-dia="2026-11-20"]'); await espera(60);
        await ruAbre('ed'); await ruSolo((M._in.CL.find(x => x.id === cli) || {}).name); await espera(60);   // en rueda (D-800); al día a propósito (D-864): tocándolo
        h = W.document.querySelector('#movil .hoja');
        pon('[data-ed="detalles"]', 'Mirar las referencias que mandó por WhatsApp');
        pon('[data-ed-st="stmv60a"]', 'Pedir las referencias de la carta nueva');
        clicCara('#movil .hoja [data-ed-ck="stmv60b"]'); await espera(40);
        clicCara('#movil .hoja [data-ed-x="stmv60c"]'); await espera(40);
        clicCara('#movil .hoja [data-ed-mas]'); await espera(40);
        const nueva = W.document.querySelector('#movil .hoja .mv-sub:last-child textarea'); nueva.value = 'Confirmar la hora con el equipo'; nueva.dispatchEvent(new W.Event('input', { bubbles: true }));
        // el Mac, entretanto, cambia otra subtarea que el iPhone no toca: no choca (cada subtarea, su campo)
        C.sv.escribirMac('tareas', id, { ...T0, subtareas: [...T0.subtareas.slice(0, 3), { ...T0.subtareas[3], txt: 'Reservar el panel LED grande' }] });
        C.corte.demora = 1500; clicCara('#movil .hoja [data-ed-a="guardar"]'); await espera(60);
        // reabrirla mientras se guarda enseña lo que se está guardando (revisión del lote B): la subtarea nueva sí, la quitada no
        clicCara(`#movil [data-a="tver"][data-id="${id}"]`); h = await hojaCara('.mv-ttxt', 'la hoja reabierta');
        const vs = [...h.querySelectorAll('textarea[data-ed-st]')].map(t => t.value);
        ok(vs.includes('Confirmar la hora con el equipo') && !vs.includes('Lista del obrador') && h.querySelector('[data-ed="txt"]').value === 'Preparar la lista de planos y el moodboard de diciembre', 'reabierta mientras guarda, la hoja no enseña lo que se guarda: ' + json(vs));
        const ops2 = JSON.parse(W.localStorage.getItem('mesa-movil-ops2') || '[]'), ops1 = JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]');
        ok(ops2.length >= 7 && !ops1.some(o => /^(tareaTexto|tareaFecha|tareaCliente|tareaDetalles|subtarea)$/.test(o.campo)), 'los campos nuevos no van en su propia cola: ' + json({ ops1: ops1.map(o => o.campo), ops2: ops2.map(o => o.campo) }));
        C.corte.demora = 0;
        let choque = false;
        await hasta(() => { if (W.document.querySelector('#movil .hoja [data-r="mio"]')) { choque = true; return true; } return !M.movil._ST.guardando && /Guardado/.test(avisoCara()); }, 20000, 'guardar la tarea');
        ok(!choque, 'otra subtarea cambiada en el Mac enseñó un choque');
        // con la hoja reabierta aún abierta, lo pendiente ya se aplicó: cambiar la subtarea nueva se guarda (no como otra «nueva» que no hace nada; ronda 2)
        ok(W.document.querySelector('#movil .hoja .mv-ttxt'), 'guardar cerró la hoja reabierta');
        const tn = [...W.document.querySelectorAll('#movil .hoja textarea[data-ed-st]')].find(t => t.value === 'Confirmar la hora con el equipo');
        ok(tn, 'la subtarea nueva no está en la hoja reabierta'); tn.value = 'Confirmar la hora con el equipo de sala'; tn.dispatchEvent(new W.Event('input', { bubbles: true }));
        sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar desde la hoja reabierta');
        ok(!W.document.querySelector('#movil .hoja [data-r="mio"]'), 'la subtarea nueva cambiada tras aplicarse enseñó un choque');
        const r = await M._in.idbGet('tareas', id), subs = Object.fromEntries((r.subtareas || []).map(x => [x.id, x]));
        igual([r.txt, r.fecha, r.cliente, r.detalles], ['Preparar la lista de planos y el moodboard de diciembre', '2026-11-20', cli, 'Mirar las referencias que mandó por WhatsApp'], 'los campos de la tarea');
        ok(subs.stmv60a && subs.stmv60a.txt === 'Pedir las referencias de la carta nueva' && subs.stmv60b && subs.stmv60b.hecha && !subs.stmv60c && subs.stmv60d && subs.stmv60d.txt === 'Reservar el panel LED grande' && r.subtareas.filter(x => x.txt === 'Confirmar la hora con el equipo de sala').length === 1 && !r.subtareas.some(x => x.txt === 'Confirmar la hora con el equipo'), 'las subtareas: ' + json(r.subtareas));
        const arriba = C.sv.reg.get('tareas|' + id); ok(arriba && arriba.valor.cliente === cli && arriba.valor.subtareas.length === 4, 'no subió');
        ok(!W.localStorage.getItem('mesa-movil-ops2') && !W.localStorage.getItem('mesa-movil-ops'), 'quedó algo en la cola');
        // una nota: solo su texto; vacía no se guarda
        await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${nt}"]`); sinAviso();   // al día a propósito: una nota sin sitio, al final de «Sin fecha» (D-766)
        clicCara(`#movil [data-a="tver"][data-id="${nt}"]`); h = await hojaCara('[data-ed="txt"]', 'la hoja de la nota');
        ok(!h.querySelector('[data-ed-abre]') && !h.querySelector('[data-ed="detalles"]'), 'la nota ofrece más que su texto');
        pon('[data-ed="txt"]', '   '); clicCara('#movil .hoja [data-ed-a="guardar"]'); await espera(80);
        ok(/necesita un texto/.test(W.document.querySelector('#movil .hoja').innerText), 'una nota vacía se guardó');
        h = W.document.querySelector('#movil .hoja'); pon('[data-ed="txt"]', 'Ideas para diciembre\n[] calendario de adviento'); clicCara('#movil .hoja [data-ed-a="guardar"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar la nota');
        igual((await M._in.idbGet('tareas', nt)).txt, 'Ideas para diciembre\n[] calendario de adviento', 'el texto de la nota');
      } finally { W.localStorage.removeItem('mesa-movil-ops2'); await C.fin(); }
    });
    await sinTareas();
  });

  prueba('MV61', 'Una sesión entera en el iPhone (D-275): desde Tareas abre su pantalla, con los apartados plegados al entrar, varios abiertos a la vez y otra vez plegados al volver; las marcas del texto se dibujan; sus fotos llegan; marcar el material, el nombre, el texto de un apartado, la fecha y hora (el fin se mueve con el inicio) y los clientes (también esporádicos) son operaciones de su cola: otra cosa del material marcada en el Mac a la vez no choca', async () => {   // al día a propósito (D-762): sus sesiones, en «Esta semana» («Más adelante»)
    const key = await tableroMovil(); await sinTareas();
    const id = 'ssmv61sesionenteraenelobrador', es = 'esmv61fincadelamarinadesantagertrudis', ahora = new W.Date().toISOString(), c0 = M._in.CL[0].id;
    const ab = await (await foto('mv61.jpg', 900, 600, '#6a4a2c')).arrayBuffer();
    const tf = (fid, w, h) => ({ id: fid, w, h, blob: new W.Blob([ab], { type: 'image/jpeg' }), mini: new W.Blob([ab], { type: 'image/jpeg' }), sesion: id, t: 1 });
    const S0 = { id, tipo: 'sesion', txt: 'Sesión de otoño en el obrador con el equipo de sala', fecha: '2026-11-24', hora: '09:30', fin: { fecha: '2026-11-24', hora: '13:00' }, cliente: c0, clientes: [c0], creada: ahora, at: ahora,
      fotos: [{ id: 'tfmv61a', w: 900, h: 600 }, { id: 'tfmv61b', w: 900, h: 600 }],
      sesion: { clase: 'fotovideo', visible: true, plantilla: 1, apartados: [
        { id: 'orden', nombre: 'Orden', visible: true, texto: 'Llegar a las 9:00 al obrador:\n[x] Baterías cargadas\n[] Tarjetas vacías\n- Trípode de luz' },
        { id: 'planos', nombre: 'Planos', visible: true, pestanas: [{ id: 'ptmv61a', nombre: 'Planos', items: [{ id: 'plmv61a', titulo: 'Manos amasando sobre la mesa de mármol', texto: 'Luz lateral de la ventana', hecho: true, fotos: ['tfmv61a'] }] }, { id: 'ptmv61b', nombre: 'Vídeos', items: [] }] },
        { id: 'fotos', nombre: 'Fotos', visible: true, texto: '' },
        { id: 'mood', nombre: 'Mood board', visible: true, grupos: [{ id: 'grmv61a', nombre: 'Luz de mañana', fotos: ['tfmv61a', 'tfmv61b'] }] },
        { id: 'material', nombre: 'Material', visible: false, material: { lista: [{ id: 'mamv61a', nombre: 'Cámara principal', familia: 'Cámara y óptica', tipo: 'ambas' }, { id: 'mamv61b', nombre: 'Batería de repuesto', familia: 'Cámara y óptica', tipo: 'ambas', padre: 'mamv61a' }, { id: 'mamv61c', nombre: 'Cargar las baterías la noche antes', familia: 'Antes de salir', tipo: 'ambas' }], hechos: ['mamv61c'] } }] } };
    const E0 = { id: es, tipo: 'esporadico', txt: 'Finca de la Marina de Santa Gertrudis', creada: ahora, at: ahora };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put(S0, id); st.put(E0, es); });
    await M._in.diario.sinDiario('tfotos', 'readwrite', st => { st.put(tf('tfmv61a', 900, 600), 'tfmv61a'); st.put(tf('tfmv61b', 900, 600), 'tfmv61b'); });
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        C.sv.escribirMac('tareas', id, S0); C.sv.escribirMac('tareas', es, E0);
        await M.movil.releer(); await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${id}"]`);
        clicCara(`#movil [data-a="tver"][data-id="${id}"]`);
        await hasta(() => W.document.querySelector('#movil .mv-ses-h h1'), 6000, 'la pantalla de la sesión');
        ok(/^#ses\//.test(W.location.hash) && !W.document.querySelector('#movil .hoja.on'), 'la sesión abrió una hoja y no su pantalla');
        ok(/Sesión de otoño en el obrador/.test(W.document.querySelector('#movil .mv-ses-h h1').textContent) && /Tareas/.test(W.document.querySelector('#movil .top').textContent), 'la cabecera o el «‹ Tareas»');
        igual([...W.document.querySelectorAll('#movil .mv-sap-b h2')].map(h => h.textContent), ['Orden', 'Planos', 'Fotos', 'Mood board', 'Material', 'Fotos de la sesión'], 'los apartados, en el orden del Mac');
        ok(!W.document.querySelector('#movil .mv-sap.abierto'), 'al entrar hay un apartado abierto');
        ok(W.document.querySelector('#movil [data-a="sesap"][data-ap="material"] .oj'), 'el material no dice que el cliente no lo ve');
        clicCara('#movil [data-a="sesap"][data-ap="orden"]'); await espera(80); clicCara('#movil [data-a="sesap"][data-ap="mood"]'); await espera(80);
        igual([...W.document.querySelectorAll('#movil .mv-sap.abierto [data-a="sesap"]')].map(b => b.dataset.ap), ['orden', 'mood'], 'abrir dos apartados');
        const cas = W.document.querySelector('#movil .mv-stx .pp-em.ca'), vi = W.document.querySelector('#movil .mv-stx .pp-em.vi');
        ok(cas && vi && W.getComputedStyle(cas).color === 'rgba(0, 0, 0, 0)' && W.getComputedStyle(cas.querySelector('.pp-emk'), '::before').content !== 'none', 'las marcas del texto salen en crudo');
        aLaVista(); await hasta(() => { const l = [...W.document.querySelectorAll('#movil .mv-mood img.mi')]; return l.length === 2 && l.every(verFoto); }, 8000, 'las fotos del mood board');
        // el material: marcar una cosa mientras el Mac marca otra (cada cosa, su campo)
        clicCara('#movil [data-a="sesap"][data-ap="material"]'); await espera(80);
        ok(W.document.querySelectorAll('#movil .mv-sap.abierto').length === 3, 'abrir el material cerró otro');
        igual([...W.document.querySelectorAll('#movil .mv-mat h3')].map(h => h.firstChild.textContent.trim()), ['Antes de salir', 'Cámara y óptica'], 'las familias, «Antes de salir» primero');
        C.sv.escribirMac('tareas', id, { ...S0, sesion: { ...S0.sesion, apartados: S0.sesion.apartados.map(a => a.id === 'material' ? { ...a, material: { ...a.material, hechos: ['mamv61c', 'mamv61b'] } } : a) } });
        clicCara('#movil [data-a="sesmat"][data-m="mamv61a"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar el material');
        ok(!W.document.querySelector('#movil .hoja [data-r="mio"]'), 'otra cosa del material marcada en el Mac enseñó un choque');
        igual([...(await M._in.idbGet('tareas', id)).sesion.apartados.find(a => a.id === 'material').material.hechos].sort(), ['mamv61a', 'mamv61b', 'mamv61c'], 'el material marcado');
        ok(W.document.querySelectorAll('#movil .mv-sap.abierto').length === 3, 'guardar plegó los apartados abiertos');
        // el nombre y el texto de un apartado
        sinAviso(); clicCara('#movil [data-a="sesnom"]'); let h = await hojaCara('[data-sc]', 'la hoja del nombre');
        const pon = v => { const i = h.querySelector('[data-sc]'); if (i.isContentEditable) i.textContent = v; else i.value = v; i.dispatchEvent(new W.Event('input', { bubbles: true })); };   // el texto de un apartado, el campo del ordenador (D-286)
        pon('   '); clicCara('#movil .hoja [data-sc-a="si"]'); await espera(60);
        ok(/necesita un nombre/.test(W.document.querySelector('#movil .hoja').innerText), 'un nombre vacío se guardó');
        pon('Sesión de otoño en el obrador con todo el equipo'); clicCara('#movil .hoja [data-sc-a="si"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar el nombre');
        await hasta(() => /con todo el equipo/.test(W.document.querySelector('#movil .mv-ses-h h1').textContent), 3000, 'el nombre nuevo en la pantalla tras guardar');
        ok(W.document.querySelector('#movil [data-a="sesmat"][data-m="mamv61a"]').getAttribute('aria-pressed') === 'true', 'tras guardar, el material vuelve a lo de antes en la pantalla');
        ok(!W.document.querySelector('#movil [data-a="sested"][data-ap="fotos"]'), '«Editar» de un apartado plegado a la vista');
        clicCara('#movil [data-a="sesap"][data-ap="fotos"]'); await espera(80);
        sinAviso(); clicCara('#movil [data-a="sested"][data-ap="fotos"]'); h = await hojaCara('.mv-ced[data-sc]', 'la hoja del texto');
        pon('Retratos del equipo de sala\n[] Fondo del horno'); clicCara('#movil .hoja [data-sc-a="si"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar el texto');
        // la fecha y la hora: el fin se mueve con el inicio
        sinAviso(); clicCara('#movil [data-a="sesfecha"]'); await hojaCara('.selcal', 'el calendario de la sesión');
        clicCara('#movil .hoja [data-dia="2026-11-26"]'); await elDia('2026-11-26'); clicCara('#movil .hoja [data-a2="guardar"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar la fecha');
        // los clientes: un mensual y un esporádico
        sinAviso(); clicCara('#movil [data-a="sesclis"]'); await hojaCara(`[data-scl="${es}"]`, 'los clientes de la sesión');
        clicCara(`#movil .hoja [data-scl="${es}"]`); await espera(40); clicCara('#movil .hoja [data-scl-a="si"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar los clientes');
        const r = await M._in.idbGet('tareas', id), tx = a => r.sesion.apartados.find(x => x.id === a).texto;
        igual([r.txt, tx('fotos'), r.fecha, r.hora, r.fin, [...r.clientes].sort()], ['Sesión de otoño en el obrador con todo el equipo', 'Retratos del equipo de sala\n[] Fondo del horno', '2026-11-26', '09:30', { fecha: '2026-11-26', hora: '13:00' }, [c0, es].sort()], 'lo guardado en la sesión');
        igual(tx('orden'), S0.sesion.apartados[0].texto, 'otro texto cambió');
        const arriba = C.sv.reg.get('tareas|' + id); ok(arriba && arriba.valor.txt === r.txt && arriba.valor.fecha === '2026-11-26', 'no subió');
        ok(!W.localStorage.getItem('mesa-movil-ops2') && !W.localStorage.getItem('mesa-movil-ops'), 'quedó algo en la cola');
        // una sesión de antes de la 4.24 (solo «cliente»): su cliente se ve y añadir otro lo conserva
        const S1 = { id: id + 'v', tipo: 'sesion', txt: 'Sesión de verano en la terraza del obrador', fecha: '2026-11-28', cliente: c0, creada: ahora, at: ahora, sesion: { clase: 'foto', visible: true, plantilla: 1, apartados: [{ id: 'orden', nombre: 'Orden', visible: true, texto: '' }] } };
        await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(S1, S1.id)); C.sv.escribirMac('tareas', S1.id, S1); await M.movil.releer();
        await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${S1.id}"]`); clicCara(`#movil [data-a="tver"][data-id="${S1.id}"]`);
        await hasta(() => W.document.querySelector('#movil .mv-ses-h h1') && /verano/.test(W.document.querySelector('#movil .mv-ses-h h1').textContent), 6000, 'la sesión de antes');
        ok(!/Sin cliente/.test(W.document.querySelector('#movil [data-a="sesclis"]').textContent), 'la sesión de antes dice «Sin cliente»');
        sinAviso(); clicCara('#movil [data-a="sesclis"]'); await hojaCara(`[data-scl="${es}"]`, 'sus clientes');
        clicCara(`#movil .hoja [data-scl="${es}"]`); await espera(40); clicCara('#movil .hoja [data-scl-a="si"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar sus clientes');
        ok(!W.document.querySelector('#movil .hoja [data-r="mio"]'), 'la sesión de antes enseñó un choque');
        igual([...(await M._in.idbGet('tareas', S1.id)).clientes].sort(), [c0, es].sort(), 'la sesión de antes perdió su cliente');
        // «Sin fecha»: se quita la fecha y la hora se queda, como en el Mac (ronda 2)
        { const x = await M._in.idbGet('tareas', S1.id); if (x.hora !== '17:30') { x.hora = '17:30'; await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(x, S1.id)); } C.sv.escribirMac('tareas', S1.id, { ...x, hora: '17:30' }); }
        await M.movil.releer(); await hasta(() => /17:30/.test((W.document.querySelector('#movil [data-a="sesfecha"]') || {}).textContent || ''), 15000, 'la hora de la sesión de antes');
        sinAviso(); clicCara('#movil [data-a="sesfecha"]'); await hojaCara('[data-a2="sinfecha"]', 'la hoja de la fecha'); clicCara('#movil .hoja [data-a2="sinfecha"]');
        await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar «Sin fecha»');
        { const x = await M._in.idbGet('tareas', S1.id); igual([x.fecha || '', x.hora || ''], ['', '17:30'], '«Sin fecha» de una sesión'); }
        // salir y volver: plegados otra vez
        await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${id}"]`); clicCara(`#movil [data-a="tver"][data-id="${id}"]`);
        await hasta(() => W.document.querySelector('#movil .mv-ses-h h1'), 6000, 'la sesión otra vez');
        ok(!W.document.querySelector('#movil .mv-sap.abierto'), 'al volver hay un apartado abierto');
      } finally { W.localStorage.removeItem('mesa-movil-ops2'); await C.fin(); }
    });
    await sinTareas();
  });

  prueba('RM1', 'En la lista de Tareas del iPhone una reunión lleva el icono de reunión, no la claqueta (D-382; ya lo hacían Hoy y su hoja, D-291): lo dice el núcleo (`MESA.personal.lista()`, «reunion»), movil.js solo lo dibuja', async () => {   // al día a propósito (D-762): a siete días, en «Esta semana»
    const key = await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), c0 = M._in.CL[0].id, ss = 'ssrm1sesionestudio', rr = 'ssrm1reunionprevia';
    const ses = (id, txt, clase) => ({ id, tipo: 'sesion', txt, fecha: '2026-10-08', hora: '10:00', cliente: c0, clientes: [c0], creada: ahora, at: ahora, sesion: { clase, visible: false, apartados: [] } });
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put(ses(ss, 'Sesión en el estudio', 'fotovideo'), ss); st.put(ses(rr, 'Reunión de arranque', 'reunion'), rr); });
    W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
    try {
      const l = await M.personal.lista(), a = l.find(x => x.id === ss), b = l.find(x => x.id === rr);
      ok(a && b && a.reunion === false && b.reunion === true, 'el núcleo no dice cuál es una reunión: ' + json([a && a.reunion, b && b.reunion]));
      ok(l.filter(x => x.tipo !== 'sesion').every(x => x.reunion === false), 'una tarea o una nota sale como reunión');
      const GENTE = 'M16 21v-2a4 4 0 0 0-4-4H6', CLAQ = 'M20.2 6 3 11l-.9-2.4';
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          await irMovil('#tareas/semana', `#movil .tx[data-id="${rr}"]`);
          const dib = id => { const f = W.document.querySelector(`#movil .tx[data-id="${id}"]`).closest('.tarea'); return [...f.querySelectorAll('svg path')].map(p => p.getAttribute('d')).join(' '); };
          ok(dib(rr).includes(GENTE) && !dib(rr).includes(CLAQ), 'la reunión lleva la claqueta en Tareas');
          ok(dib(ss).includes(CLAQ) && !dib(ss).includes(GENTE), 'la sesión no lleva la claqueta en Tareas');
        } finally { await C.fin(); }
      });
    } finally { await sinTareas(); }
  });

  prueba('MV62', 'Cerrar a mano una hoja donde se escribe con cambios sin guardar pregunta antes (D-271, decisión de Kevin): tocar fuera, arrastrarla, Esc o «Cancelar» la dejan abierta con «¿Descartar los cambios?»; «Seguir editando» vuelve con lo escrito; «Descartar» la cierra sin guardar nada; sin cambios se cierra como siempre. Vale para la tarea o nota y para el nombre o el texto de una sesión', async () => {   // al día a propósito (D-762): la tarea, en «Sin fecha»; la sesión, en «Esta semana»
    const key = await tableroMovil(); await sinTareas();
    const id = 'tkmv62descartarloescrito', ss = 'ssmv62descartarloescrito', ahora = new W.Date().toISOString();
    const T0 = { id, tipo: 'tarea', txt: 'Revisar la lista de planos del obrador con el equipo', creada: ahora, at: ahora };
    const S0 = { id: ss, tipo: 'sesion', txt: 'Sesión de invierno en el obrador con el equipo de sala', fecha: '2026-11-27', clientes: [], creada: ahora, at: ahora, sesion: { clase: 'foto', visible: true, plantilla: 1, apartados: [{ id: 'orden', nombre: 'Orden', visible: true, texto: 'Llegar a las 9' }] } };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put(T0, id); st.put(S0, ss); });
    await enMovilPagina(async () => {
      const hoja = () => W.document.querySelector('#movil .hoja.on'), preg = () => !!(hoja() && hoja().querySelector('.mv-desc-t'));
      const pon = (sel, v) => { const i = hoja().querySelector(sel); i.value = v; i.dispatchEvent(new W.Event('input', { bubbles: true })); };
      await M.movil.releer(); await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${id}"]`);
      // sin cambios: tocar fuera la cierra
      clicCara(`#movil [data-a="tver"][data-id="${id}"]`); await hojaCara('.mv-ttxt', 'la hoja de la tarea');
      clicCara('#movil .velo.on'); await sinHoja(); ok(!hoja(), 'sin cambios, tocar fuera no la cerró');
      // con cambios: tocar fuera, Esc, arrastrar y «Cancelar» preguntan
      clicCara(`#movil [data-a="tver"][data-id="${id}"]`); await hojaCara('.mv-ttxt', 'la hoja de la tarea');
      pon('[data-ed="txt"]', 'Revisar la lista de planos del obrador con todo el equipo');
      clicCara('#movil .velo.on'); await hasta(preg, 3000, 'la pregunta'); ok(hoja() && preg(), 'tocar fuera con cambios la cerró sin preguntar');
      clicCara('#movil .hoja [data-desc="seguir"]'); await espera(60);
      ok(!preg() && hoja().querySelector('[data-ed-a="guardar"]') && hoja().querySelector('[data-ed="txt"]').value === 'Revisar la lista de planos del obrador con todo el equipo', '«Seguir editando» no vuelve con lo escrito');
      W.document.getElementById('movil').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await hasta(preg, 3000, 'la pregunta'); ok(hoja() && preg(), 'Esc con cambios la cerró sin preguntar');
      clicCara('#movil .hoja [data-desc="seguir"]'); await espera(60);
      await arrastrarMv(hoja().querySelector('h2'), 600, 3); await hasta(() => preg() && !hoja().style.transform, 3000, 'la pregunta'); ok(hoja() && preg() && !hoja().style.transform, 'arrastrarla con cambios la cerró sin preguntar');
      clicCara('#movil .hoja [data-desc="seguir"]'); await espera(60);
      clicCara('#movil .hoja [data-ed-a="cancelar"]'); await hasta(preg, 3000, 'la pregunta'); ok(hoja() && preg(), '«Cancelar» con cambios la cerró sin preguntar');
      clicCara('#movil .hoja [data-desc="si"]'); await sinHoja();
      ok(!hoja(), '«Descartar» no la cerró');
      ok(!W.localStorage.getItem('mesa-movil-ops2') && !W.localStorage.getItem('mesa-movil-ops'), '«Descartar» guardó algo');
      igual((await M._in.idbGet('tareas', id)).txt, T0.txt, '«Descartar» cambió la tarea');
      // una subtarea nueva vacía no cuenta como cambio
      clicCara(`#movil [data-a="tver"][data-id="${id}"]`); await hojaCara('.mv-ttxt', 'la hoja otra vez');
      clicCara('#movil .hoja [data-ed-mas]'); await espera(60); clicCara('#movil .velo.on'); await sinHoja();
      ok(!hoja(), 'una subtarea nueva vacía cuenta como cambio');
      // el nombre de una sesión
      await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${ss}"]`); clicCara(`#movil [data-a="tver"][data-id="${ss}"]`);
      await hasta(() => W.document.querySelector('#movil [data-a="sesnom"]'), 6000, 'la sesión');
      clicCara('#movil [data-a="sesnom"]'); await hojaCara('[data-sc]', 'la hoja del nombre');
      pon('[data-sc]', 'Sesión de invierno en el obrador'); clicCara('#movil .hoja [data-sc-a="no"]'); await hasta(preg, 3000, 'la pregunta');
      ok(hoja() && preg(), '«Cancelar» del nombre con cambios la cerró sin preguntar');
      clicCara('#movil .hoja [data-desc="si"]'); await sinHoja(); ok(!hoja(), '«Descartar» no cerró la hoja del nombre');
      igual((await M._in.idbGet('tareas', ss)).txt, S0.txt, '«Descartar» cambió el nombre');
    });
    await sinTareas();
  });

  // =====================================================================================================
  // ajustes de la 4.42, lote A (Mesa 4.43): bajar fotos de la bandeja, el clic derecho del feed y del calendario, las listas
  // de las notas y el menú del símbolo (D-281 a D-285)
  // =====================================================================================================
  // un clic derecho de verdad (contextmenu) en el centro de un elemento o en x, y; true si la Mesa lo atendió
  const a43Ctx = (el, x, y) => { const r = el.getBoundingClientRect(); const e = new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: x ?? r.x + r.width / 2, clientY: y ?? r.y + r.height / 2, view: W }); el.dispatchEvent(e); return e.defaultPrevented; };
  const a43Menu = () => q('.cpmenu:not(.pp-sm)');
  const a43Btns = () => { const m = a43Menu(); return m ? [...m.querySelectorAll('[role="menuitem"]')] : []; };
  const a43Txt = b => { const c = b.cloneNode(true); c.querySelectorAll('.sub, .kb').forEach(x => x.remove()); return c.textContent.trim(); };
  const a43Items = () => (a43Menu() ? a43Btns().map(b => (b.disabled ? '·' : '') + a43Txt(b)) : null);   // «·» delante: apagada
  const a43Elige = t => { const b = a43Btns().find(x => a43Txt(x) === t); ok(b, 'el menú no tiene «' + t + '»: ' + json(a43Items())); ok(!b.disabled, '«' + t + '» está apagada'); b.click(); };
  const a43Cmd = el => el.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true, view: W }));
  async function a43Bytes(x, y) { const p = new Uint8Array(await x.arrayBuffer()), r = new Uint8Array(await y.arrayBuffer()); return p.length === r.length && p.every((v, i) => v === r[i]); }
  // la luminancia relativa y el contraste de dos colores rgb() de getComputedStyle
  const a43Lum = c => { const v = String(c).match(/[\d.]+/g).slice(0, 3).map(Number).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const a43Contraste = (a, b) => { const x = a43Lum(a), y = a43Lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const a43Fondo = el => { for (let x = el; x; x = x.parentElement) { const c = W.getComputedStyle(x).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };

  prueba('MV64', 'Las notas ya no salen en Tareas (D-766, cambia D-387): una sin sitio (ni de un esporádico ni hecha), al final de «Sin fecha», con su cliente y sin contar en el número; el filtro vale; se abre, se cambia de texto y se elimina; deslizarla solo ofrece «Eliminar»; sin ninguna, no hay grupo', async () => {
    const key = await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), hoyD = M._in.hoy(), esp = 'esmv64espora01';
    const R = [
      { id: esp, tipo: 'esporadico', txt: 'Esporádico MV64', creada: ahora, at: ahora },
      { id: 'tkmv64hoy000001', tipo: 'tarea', txt: 'Tarea de hoy MV64', fecha: hoyD, creada: ahora, at: ahora },
      { id: 'tkmv64sinfecha1', tipo: 'tarea', txt: 'Tarea sin fecha MV64', creada: ahora, at: ahora },
      { id: 'ntmv64concli001', tipo: 'nota', txt: 'Nota con cliente MV64\nsegunda', cliente: CLIENTE, creada: ahora, at: ahora },
      { id: 'ntmv64sincli001', tipo: 'nota', txt: 'Nota sin cliente MV64', creada: '2026-09-01T09:00:00.000Z', at: ahora },
      { id: 'ntmv64espor0001', tipo: 'nota', txt: 'Nota de un esporádico MV64', cliente: esp, creada: ahora, at: ahora },
      { id: 'ntmv64hecha0001', tipo: 'nota', txt: 'Nota hecha MV64', cliente: CLIENTE, hecha: ahora, creada: ahora, at: ahora }
    ];
    await M._in.diario.sinDiario('tareas', 'readwrite', st => R.forEach(r => st.put(r, r.id)));
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await M.movil.releer(); await irMovil('#tareas', '#movil [data-a="tvista"]');
        const ids = () => [...W.document.querySelectorAll('#movil .tarea [data-a="tver"]')].map(x => x.dataset.id), n = () => [...W.document.querySelectorAll('#movil [data-a="tvista"] span')].map(x => +x.textContent);
        igual([ids(), n()], [['tkmv64hoy000001'], [1, 0, 1]], 'Hoy lleva notas, o cuentan');
        clicCara('#movil [data-a="tvista"][data-v="sinfecha"]'); await hasta(() => W.location.hash === '#tareas/sinfecha' && ids().includes('ntmv64sincli001'), 3000, 'Sin fecha');
        igual(ids(), ['tkmv64sinfecha1', 'ntmv64sincli001', 'ntmv64concli001'], 'lo de Sin fecha y, al final, las notas (la más antigua primero)');
        const g = [...W.document.querySelectorAll('#movil main .mv-tks')].pop(); igual(mvTxt(g.querySelector('h2')).replace(/\s/g, ''), 'Notas2', 'su grupo');
        ok(/Nota · 2 líneas/.test(W.document.querySelector('#movil [data-id="ntmv64concli001"]').textContent) && W.document.querySelector('#movil [data-id="ntmv64concli001"] .cn') && !g.querySelector('.casilla'), 'la nota sin su cliente, o con casilla');
        igual([...W.document.querySelectorAll('#movil .mv-dzw[data-dz="ntmv64sincli001"] .mv-dzb')].map(b => b.textContent.trim()), ['Eliminar'], 'deslizar una nota sin sitio ofrece «Hecha»');
        await sfElige(NOMBRE); await hasta(() => !ids().includes('ntmv64sincli001'), 2000, 'el filtro no vale'); igual(ids(), ['ntmv64concli001'], 'el filtro');
        await sfElige('Todos');
        // se cambia y se elimina, y con la última se va el grupo
        clicCara('#movil [data-a="tver"][data-id="ntmv64sincli001"]'); await hojaCara('[data-ed="txt"]', 'la hoja de la nota'); { const i = W.document.querySelector('#movil .hoja [data-ed="txt"]'); if (i.isContentEditable) i.textContent = 'Nota MV64 cambiada'; else i.value = 'Nota MV64 cambiada'; i.dispatchEvent(new W.Event('input', { bubbles: true })); } sinAviso(); W.document.querySelector('#movil .hoja [data-ed-a="guardar"]').click();
        await hasta(async () => (await M._in.idbGet('tareas', 'ntmv64sincli001')).txt === 'Nota MV64 cambiada' && !M.movil._ST.guardando, 15000, 'cambiarla'); await hasta(() => /Nota MV64 cambiada/.test(W.document.querySelector('#movil main').textContent), 3000, 'el cambio, en la lista'); await sinHoja(); ok(/Nota MV64 cambiada/.test(W.document.querySelector('#movil main').textContent), 'cambiada, no se ve');
        for (const id of ['ntmv64sincli001', 'ntmv64concli001']) { sinAviso(); W.document.querySelector(`#movil .mv-dzw[data-dz="${id}"] [data-a="dzelim"]`).click(); await hasta(async () => !(await M._in.idbGet('tareas', id)) && !ids().includes(id), 15000, 'eliminar ' + id); await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await espera(400); }
        igual([W.document.querySelectorAll('#movil main .mv-tks').length, !!(await M._in.idbGet('tareas', 'ntmv64hecha0001')), !!(await M._in.idbGet('tareas', 'ntmv64espor0001'))], [1, true, true], 'sin notas queda su grupo, o se tocó otra');
      } finally { await C.fin(); }
    });
    await sinTareas();
  });
  prueba('MV65', 'Deslizar una fila del iPhone (D-388): en una nota, «Hecha» y «Eliminar»; en una nota hecha, «Volver a notas» y «Eliminar»; en una tarea, «Eliminar»; se decide en el primer movimiento (de arriba abajo no la mueve ni frena la página; desde el borde, nada); suelta corta vuelve; tocar fuera la cierra sin hacer nada más; un repintado de la nube espera; eliminar no pregunta y deja «Deshacer», que la devuelve; todo por operaciones', async () => {
    const key = await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), hoyD = M._in.hoy();
    const R = [
      { id: 'tkmv65tarea0001', tipo: 'tarea', txt: 'Tarea que se elimina MV65', fecha: hoyD, detalles: 'con sus detalles', creada: ahora, at: ahora },
      { id: 'esmv65espora01', tipo: 'esporadico', txt: 'Esporádico MV65', creada: ahora, at: ahora },
      { id: 'ntmv65nota00001', cliente: 'esmv65espora01', tipo: 'nota', txt: 'Nota que se da por hecha MV65', creada: '2026-09-01T09:00:00.000Z', at: ahora },
      { id: 'ntmv65nota00002', cliente: 'esmv65espora01', tipo: 'nota', txt: 'Otra nota MV65', creada: '2026-09-02T09:00:00.000Z', at: ahora }
    ];
    await M._in.diario.sinDiario('tareas', 'readwrite', st => R.forEach(r => st.put(r, r.id)));
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await M.movil.releer(); await irMovil('#esp/esmv65espora01', '#movil .mv-dzw[data-dz="ntmv65nota00001"]');   // al día a propósito (D-766): las notas que se dan por hechas viven en la página de su esporádico
        const w = id => W.document.querySelector(`#movil .mv-dzw[data-dz="${id}"]`), dx = id => parseFloat(w(id).style.getPropertyValue('--dx')) || 0;
        const botones = id => [...w(id).querySelectorAll('.mv-dzb')].map(b => b.textContent.trim());
        const desliza = (id, ddx, ddy = 0, x0) => { const f = w(id).querySelector('.tarea'), r = f.getBoundingClientRect(), x = x0 != null ? x0 : r.right - 30, y = r.top + r.height / 2; toqueMv(f, 'touchstart', x, y); let pre = null; for (let k = 1; k <= 4; k++) { const e = toqueMv(f, 'touchmove', x + ddx * k / 4, y + ddy * k / 4); if (pre === null) pre = e.defaultPrevented; } toqueMv(f, 'touchend', x + ddx, y + ddy); return pre; };
        const despacio = async (id, ddx) => { const f = w(id).querySelector('.tarea'), r = f.getBoundingClientRect(), x = r.right - 30, y = r.top + r.height / 2; toqueMv(f, 'touchstart', x, y); for (let k = 1; k <= 4; k++) { await espera(40); toqueMv(f, 'touchmove', x + ddx * k / 4, y); } await espera(220); toqueMv(f, 'touchend', x + ddx, y); };   // soltada parada: sin lanzamiento
        igual(botones('ntmv65nota00001'), ['Hecha', 'Eliminar'], 'los botones de una nota');
        ok(w('ntmv65nota00001').querySelector('.mv-dza').getBoundingClientRect().width === 0, 'los botones se ven sin deslizar');   // por su ancho (no por visibility: al cerrar se ven hasta el final, revisión del lote 3)
        // de arriba abajo: la fila no se mueve y la página sí puede
        const pv = desliza('ntmv65nota00001', -6, 80); ok(!pv && dx('ntmv65nota00001') === 0, 'un gesto vertical movió la fila o frenó la página');
        // desde el borde: nada (es del sistema)
        desliza('ntmv65nota00001', -150, 0, 6); igual(dx('ntmv65nota00001'), 0, 'desde el borde se abrió');
        // corta: vuelve; larga: se queda abierta, con sus dos botones a la vista
        await despacio('ntmv65nota00001', -40); await espera(60); igual(dx('ntmv65nota00001'), 0, 'corta y despacio no volvió');
        await despacio('ntmv65nota00001', -120); await espera(60); igual(dx('ntmv65nota00001'), -176, 'pasada la mitad, despacio, no quedó abierta');
        await despacio('ntmv65nota00001', 60); await espera(60); igual(dx('ntmv65nota00001'), -176, 'abierta, un poco a la derecha la cerró');
        await despacio('ntmv65nota00001', 100); await espera(60); igual(dx('ntmv65nota00001'), 0, 'abierta, pasada la mitad a la derecha, no se cerró');
        ok(desliza('ntmv65nota00001', -150) === true, 'deslizar de lado no frenó la página'); await espera(60);
        igual(dx('ntmv65nota00001'), -176, 'no quedó abierta del ancho de sus botones');
        await hasta(() => Math.round(w('ntmv65nota00001').querySelector('.mv-dza').getBoundingClientRect().width) === 176, 3000, 'sus botones no se ven del todo');   // cuando acaban de salir: con el Mac cargado, más de 0,4 s
        // un repintado (la nube) espera con una fila abierta
        const nodo = w('ntmv65nota00001'); await M.movil.releer(); await espera(60);
        ok(w('ntmv65nota00001') === nodo && dx('ntmv65nota00001') === -176, 'el repintado cerró la fila');
        // abrir otra cierra la primera
        desliza('ntmv65nota00002', -150); await espera(60); ok(dx('ntmv65nota00001') === 0 && dx('ntmv65nota00002') === -176, 'abrir otra no cerró la primera');
        // tocar fuera la cierra y no abre nada
        const otro = W.document.querySelector('#movil [data-a="tver"][data-id="ntmv65nota00001"]');
        otro.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })); otro.click(); await espera(400);
        ok(dx('ntmv65nota00002') === 0 && !W.document.querySelector('#movil .hoja.on'), 'tocar fuera no la cerró o abrió la nota');
        // una fila abierta se arrastra desde donde está: su pointerdown no la cierra (revisión del lote 3)
        desliza('ntmv65nota00001', -150); await espera(60); w('ntmv65nota00001').querySelector('.tarea').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
        igual(dx('ntmv65nota00001'), -176, 'el pointerdown sobre la fila abierta la cerró');
        await despacio('ntmv65nota00001', 100); await espera(60); igual(dx('ntmv65nota00001'), 0, 'arrastrarla a la derecha no la cerró');
        // un toque en la fila abierta la cierra y no abre nada (revisión del lote 3)
        desliza('ntmv65nota00001', -150); await espera(60); const tx = w('ntmv65nota00001').querySelector('[data-a="tver"]');
        tx.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })); tx.click(); await espera(400);
        ok(dx('ntmv65nota00001') === 0 && !W.document.querySelector('#movil .hoja.on'), 'un toque en la fila abierta no la cerró o abrió la nota');
        // «Hecha»: una operación; baja a «Hechas»
        desliza('ntmv65nota00001', -150); await espera(60); sinAviso();
        w('ntmv65nota00001').querySelector('[data-a="dzhecha"]').click();
        await hasta(async () => !!(await M._in.idbGet('tareas', 'ntmv65nota00001')).hecha && /Guardado/.test(avisoCara()), 15000, '«Hecha»');
        await hasta(() => W.document.querySelector('#movil [data-a="esphechas"]'), 4000, '«Hechas»'); clicCara('#movil [data-a="esphechas"]');
        await hasta(() => w('ntmv65nota00001') && json(botones('ntmv65nota00001')) !== json(['Hecha', 'Eliminar']), 3000, 'la nota en «Hechas»');   // su fila de «Notas» sigue un momento a la vista, con «Hecha»
        igual(botones('ntmv65nota00001'), ['Volver a notas', 'Eliminar'], 'los botones de una nota hecha');
        desliza('ntmv65nota00001', -150); await espera(60); sinAviso(); w('ntmv65nota00001').querySelector('[data-a="dzvolver"]').click();
        await hasta(async () => !(await M._in.idbGet('tareas', 'ntmv65nota00001')).hecha && /Guardado/.test(avisoCara()), 15000, '«Volver a notas»');
        // una tarea: solo «Eliminar»; no pregunta, deja «Deshacer» y la devuelve entera
        await irMovil('#tareas', '#movil .mv-dzw[data-dz="tkmv65tarea0001"]');
        igual(botones('tkmv65tarea0001'), ['Eliminar'], 'los botones de una tarea');
        desliza('tkmv65tarea0001', -150); await espera(60); igual(dx('tkmv65tarea0001'), -88, 'la tarea no quedó abierta');
        sinAviso(); { const be = w('tkmv65tarea0001').querySelector('[data-a="dzelim"]'); be.click(); be.click(); }   // un doble toque: una sola vez (segunda revisión)
        ok(!W.document.querySelector('#movil .hoja.on'), 'eliminar preguntó');
        await hasta(async () => !(await M._in.idbGet('tareas', 'tkmv65tarea0001')) && /Tarea eliminada/.test(avisoCara()), 15000, 'eliminar');
        ok(!w('tkmv65tarea0001'), 'la tarea sigue en la lista');
        const des = W.document.querySelector('#movil .toast.on .mv-tacc'); ok(des && des.textContent === 'Deshacer', 'sin «Deshacer»');
        des.click();
        await hasta(async () => { const r = await M._in.idbGet('tareas', 'tkmv65tarea0001'); return r && r.txt === R[0].txt && r.detalles === 'con sus detalles' && r.fecha === hoyD; }, 15000, '«Deshacer» no la devolvió entera');
        await hasta(() => w('tkmv65tarea0001'), 6000, 'la tarea devuelta no sale');
        // el «Deshacer» se va con su aviso: nada invisible que pulsar (revisión del lote 3)
        sinAviso(); desliza('tkmv65tarea0001', -150); await espera(60); w('tkmv65tarea0001').querySelector('[data-a="dzelim"]').click();
        await hasta(() => W.document.querySelector('#movil .toast.on .mv-tacc'), 15000, 'el segundo «Deshacer»');
        await espera(6400); ok(!W.document.querySelector('#movil .toast .mv-tacc'), 'el «Deshacer» sigue en el aviso apagado');
        ok(!(await M._in.idbGet('tareas', 'tkmv65tarea0001')), 'la tarea volvió sola');
        ok(!W.localStorage.getItem('mesa-movil-ops') || !JSON.parse(W.localStorage.getItem('mesa-movil-ops')).some(o => /^(notaHecha|tareaEliminar|tareaDevolver)$/.test(o.campo)), 'una operación nueva fue a la cola que lee una versión anterior');
      } finally { await C.fin(); }
    });
    await sinTareas();
  });
  prueba('MV66', 'Con una hoja abierta, la página de detrás no se mueve (D-389; punto 7 de su tarea): un dedo sobre una hoja corta o su velo no desplaza nada; dentro de la hoja, solo lo que puede desplazarse hacia donde va el dedo (una rueda, la hoja larga) y nunca pasado su final; un amago de menos de 3 px no decide; arrastrar la hoja para cerrarla sigue igual', async () => {
    const key = await tableroMovil(); await sinTareas();
    M._test.setSlot('r1', { date: '2026-11-03T19:35:00.000+01:00' }); await M.flush();
    const ahora = new W.Date().toISOString(), nt = 'ntmv66notalarga1';
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put({ id: nt, tipo: 'nota', txt: Array.from({ length: 60 }, (_, k) => 'Línea ' + (k + 1) + ' de una nota muy larga').join('\n'), creada: ahora, at: ahora }, nt); for (let k = 0; k < 20; k++) { const id = 'tkmv66relleno' + k; st.put({ id, tipo: 'tarea', txt: 'Relleno ' + k, creada: ahora, at: ahora }, id); } });
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        const mueve = (el, ddx, ddy, pasos = 3) => { const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + Math.min(r.height / 2, 40); toqueMv(el, 'touchstart', x, y); let pre = []; for (let k = 1; k <= pasos; k++) pre.push(toqueMv(el, 'touchmove', x + ddx * k / pasos, y + ddy * k / pasos).defaultPrevented); toqueMv(el, 'touchend', x + ddx, y + ddy); return pre; };
        // una hoja corta: la de la fecha de una publicación, con sus ruedas
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); const h = await hojaCara('[data-rueda="m"]', 'las ruedas'); await espera(250);
        ok(h.scrollHeight <= h.clientHeight + 1, 'la hoja de la fecha no es corta en este tamaño');
        const p = h.querySelector('h2');
        igual(mueve(p, 0, -60), [true, true, true], 'en una hoja corta, un dedo hacia arriba deja moverse la página');
        igual(mueve(W.document.querySelector('#movil .velo.on'), 0, -60), [true, true, true], 'sobre el velo, la página se mueve');
        igual(mueve(p, 0, -2, 1), [false], 'un amago de 2 px ya decidió');
        // una rueda en medio desplaza (la suya); en su final, nada pasa a la página
        const rm = h.querySelector('[data-rueda="m"] .rueda-in'); ok(rm.scrollHeight > rm.clientHeight, 'la rueda no se desplaza');
        ok(rm.scrollTop > 0 && rm.scrollTop + rm.clientHeight < rm.scrollHeight - 1, 'la rueda no está en medio: ' + rm.scrollTop);
        igual(mueve(rm.firstElementChild || rm, 0, -40), [false, false, false], 'la rueda en medio no se desplaza');
        rm.scrollTop = 0; await espera(30); igual(mueve(rm.firstElementChild || rm, 0, 40), [true, true, true], 'la rueda arriba del todo deja pasar el gesto a la página');
        W.document.getElementById('movil').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sinHoja();
        // una hoja larga: la de una nota de 60 líneas, sin teclado; se desplaza ella hasta su final, y luego nada
        await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${nt}"]`); clicCara(`#movil [data-a="tver"][data-id="${nt}"]`);
        const hl = await hojaCara('[data-ed="txt"]', 'la hoja de la nota larga'); await espera(400);
        const desl = [hl, ...hl.querySelectorAll('*')].find(n => { const cs = W.getComputedStyle(n); return /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1; });
        ok(desl, 'en la hoja de la nota larga no hay nada que se desplace');
        const dentro = desl.querySelector('p, div') || desl; desl.scrollTop = 0; await espera(30);
        igual(mueve(dentro, 0, -40), [false, false, false], 'la hoja larga arriba no se desplaza hacia abajo');
        desl.scrollTop = desl.scrollHeight; await espera(30);
        igual(mueve(dentro, 0, -40), [true, true, true], 'pasado su final, el gesto llega a la página');
        // arrastrar la hoja por su asa la cierra, como siempre
        const yp = W.scrollY; await arrastrarMv(hl.querySelector('.asa'), 600, 3); await sinHoja();
        ok(!W.document.querySelector('#movil .hoja.on'), 'arrastrar el asa no cerró la hoja');
        igual(W.scrollY, yp, 'la página se movió');
      } finally { await C.fin(); }
    });
    await sinTareas();
  });
  // ---------- la campaña en el iPhone (D-394, corte 4e) ----------
  // a monthly client's campaign (cnTableros + cnCamp) with a session and its meeting with questions, and a sporadic one's
  async function mvCmp() {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
    const id = await cnCamp(), P = M.personal._p, key = M.status().key;
    const s = await M.sesiones._test.crear({ txt: 'Gimnasio MV', clase: 'fotovideo', fecha: '2027-01-14', hora: '10:00', cliente: CLIENTE });
    const reu = await M.sesiones._test.crear({ txt: 'Reunión MV', clase: 'reunion', fecha: '2026-12-02', hora: '17:00', cliente: CLIENTE });
    await P.cambiar(s.id, x => { x.campana = id; return x; });
    await P.cambiar(reu.id, x => { x.campana = id; const a = x.sesion.apartados.find(y => y.id === 'preguntas'); a.grupos = [{ id: 'gmv1', nombre: 'Fechas', items: [{ id: 'qmv1', p: '¿Cuándo abrís?', r: 'En febrero', hecha: true }] }, { id: 'gmv2', nombre: 'Inauguración', items: [{ id: 'qmv2', p: '¿Quién corta la cinta?', r: '', hecha: false }, { id: 'qmv3', p: '¿Hay premios?', r: '', hecha: false }] }]; return x; });
    return { id, s, reu, key };
  }
  const mvTxt = el => (el ? el.innerText || el.textContent : '').replace(/\s+/g, ' ').trim();

  prueba('MV67', 'La campaña en el iPhone (D-394): su línea arriba de la página de su esporádico y de su mes (solo la que está en marcha) abre #cmp/<id>; su página en una columna, de lo mismo que la del Mac (campanas.js): «‹ <cliente>», sus fechas, cuánto falta, Fechas (lo próximo, «Hoy» con su D y «N más · N pasadas» en una hoja), Entregables por grupos con su cuenta, «En el feed» abre su mes, Brief con las preguntas sin responder, Acciones, Creadores y Números para leer, el ojo en lo oculto; mirar no escribe; campanas.js no monta nada; Hoy no se rompe con un entregable vencido; una campaña que ya no está lo dice', async () => {
    try {
      const { id, s, reu } = await mvCmp();
      const { e } = await epCliente('mv67esp', 'Esporádico MV67', { sinCobro: true });
      const idE = (await M.campanas.cargar([{ cliente: e.id, nombre: 'La del esporádico MV67', ancla: { fecha: '2027-01-20' } }])).campanas[0].id;
      const vieja = (await M.campanas.cargar([{ cliente: CLIENTE, nombre: 'Terminada MV67', ancla: { fecha: '2026-11-01' } }])).campanas[0].id;
      const ep = await cnAbre(id), macN = mvTxt(ep.querySelector('.cmp-k[data-ap="entregables"] .cmp-n')), macB = mvTxt(ep.querySelector('.cmp-k[data-ap="brief"] .cmp-n'));
      paginaCerrada();
      const k01 = ((await M._in.idbAll('boards')) || []).find(b => b.client === CLIENTE && b.month === '2027-01').key;
      await enMovilPagina(async () => {
        relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
        ok(!W.document.getElementById('mesa-cmp-css') && (W.MESA_CARGA || {}).campanas === 'ok' && M.campanasUI && M.campanasUI.movil, 'campanas.js en el iPhone: no cargó o montó su estilo');
        ok((await M.campanas.cargar([{ cliente: CLIENTE, nombre: 'Desde el iPhone MV67', ancla: { fecha: '2027-01-01' } }])).error, 'el iPhone carga campañas');   // mirando: «locked»; con la Mesa, «se cargan en el ordenador»
        const esc = contarEscrituras();
        await irMovil('#esp/' + e.id, '#movil .mv-cl');
        const lE = W.document.querySelector(`#movil .mv-cl [data-ir="cmp/${idE}"]`);
        ok(lE && /La del esporádico MV67/.test(lE.textContent) && /faltan 10 días/.test(lE.textContent) && /sin entregables/.test(lE.textContent), 'la línea del esporádico: ' + mvTxt(lE));
        ok(W.document.querySelector('#movil .titulo').nextElementSibling === W.document.querySelector('#movil .mv-cl'), 'la línea no va arriba de su página');
        await irMovil(`#mes/${k01}/lista`, '#movil .mv-cl');
        igual([...W.document.querySelectorAll('#movil .mv-cl [data-ir]')].map(b => b.dataset.ir), ['cmp/' + id], 'su mes enseña también la terminada o no la suya');
        ok(!W.document.querySelector(`#movil [data-ir="cmp/${vieja}"]`), 'la terminada en su mes');
        W.document.querySelector(`#movil .mv-cl [data-ir="cmp/${id}"]`).click();
        await hasta(() => W.location.hash === '#cmp/' + id && W.document.querySelector('#movil .mv-cf'), 4000, 'su página');
        igual(mvTxt(W.document.querySelector('#movil .titulo h1')), 'Campaña de prueba', 'su nombre');
        ok(/3 dic – 15 feb · faltan 22 días/.test(mvTxt(W.document.querySelector('#movil .titulo p'))), 'su línea: ' + mvTxt(W.document.querySelector('#movil .titulo p')));
        ok(mvTxt(W.document.querySelector('#movil .top [data-a="atras"]')) === NOMBRE, '«‹» no dice su cliente: ' + mvTxt(W.document.querySelector('#movil .top [data-a="atras"]')));
        const hs = [...W.document.querySelectorAll('#movil .sec-h h2')].map(mvTxt);
        igual(hs, ['Fechas', 'Entregables ' + macN, 'Brief ' + macB, 'Acciones 1 sí', 'Creadores 1 de 1', 'Números'], 'sus apartados y sus cuentas (las del Mac)');
        igual([...W.document.querySelectorAll('#movil .sec-h')].map(h => !!h.querySelector('h2 .oj, .mv-cojo.on')), [false, false, true, false, true, false], 'el ojo de lo oculto (de serie, brief y creadores; desde D-423, el de un apartado es su botón)');
        ok(/^Hoy D−22$/.test(mvTxt(W.document.querySelector('#movil .mv-cf-hoy'))), '«Hoy» y su D: ' + mvTxt(W.document.querySelector('#movil .mv-cf-hoy')));
        const fs = [...W.document.querySelectorAll('#movil .mv-cf .mv-cf-r')].map(mvTxt);   // a date slides (D-423): in its wrapper
        igual(fs, ['jue 14 ene Gimnasio MV · 10:00', '≈ 1 feb Apertura · D', '6–7 feb Torneo · D+5', 'lun 15 feb Cierre · D+14'], 'sus fechas próximas');
        igual(mvTxt(W.document.querySelector('#movil [data-a="cmpmas"][data-k="fechas"]')), '3 pasadas', 'lo pasado');
        ok(W.document.querySelector(`#movil .mv-cf [data-ir="ses/${s.id}"]`) && !W.document.querySelector('#movil .mv-cf-r.h[data-ir]'), 'una sesión no se abre o un hito sí');
        // its deliverables: pending ones, by groups; a post of its board opens it and is never marked
        ok(W.document.querySelector('#movil [data-a="cmpent"][data-id="e000000000000002"]') && W.document.querySelector('#movil .mv-ce [data-a="cmpent"][data-id="e000000000000002"]').closest('.mv-ce').querySelector('.mv-cp'), 'el que espera al cliente sin «Por aprobar»');
        ok(!W.document.querySelector('#movil [data-a="cmpent"][data-id="e000000000000001"]'), 'uno hecho a la vista fuera de «N más»');
        const pub = W.document.querySelector('#movil .mv-ce[data-ir^="pub/"]'); ok(pub && !pub.querySelector('[data-a="cmpent"]'), 'una publicación sin su fila o con su círculo');
        const feed = W.document.querySelector('#movil .mv-cfeed [data-ir]'); ok(feed && feed.dataset.ir === `mes/${k01}/lista/2027-01` && /publicadas · abre su mes/.test(feed.textContent), '«En el feed»: ' + (feed && feed.dataset.ir) + ' ' + mvTxt(feed));
        // its brief: the open questions with their group; its meeting
        igual([...W.document.querySelectorAll('#movil [data-a="cmppq"]')].map(mvTxt), ['¿Quién corta la cinta? Inauguración', '¿Hay premios? Inauguración'], 'su brief');
        ok(W.document.querySelector('#movil .sec [data-a="cmpmas"][data-k="brief"]'), 'su brief no se abre');   // its meeting, from its sheet «Brief» (D-462, YC6)
        const num = mvTxt(W.document.querySelector('#movil .sec:last-of-type'));
        ok(/84 de 300 leads/.test(num) && /600 € del cliente/.test(num), 'sus números: ' + num);
        ok(W.document.querySelector('#movil .mv-cna .oj'), 'el anuncio (oculto de serie) sin su ojo');
        ok(!/ordenador|\bMac\b/.test(W.document.getElementById('movil').innerText), 'la página dice «ordenador» o «Mac»');
        ok(W.document.documentElement.scrollWidth <= W.innerWidth + 1, 'la página se sale de lado');
        // «N más»: a sheet; a session from it closes it and comes back to the campaign
        clicCara('#movil [data-a="cmpmas"][data-k="fechas"]'); const hj = await hojaCara('.mv-cf', 'la hoja de las fechas');
        igual([...hj.querySelectorAll('.mv-esg')].map(mvTxt), ['Próximas 4', 'Pasadas 3'], 'la hoja de las fechas');
        hj.querySelector(`[data-a="cmpir"][data-r="ses/${s.id}"]`).click();
        await hasta(() => W.location.hash === '#ses/' + s.id && !W.document.querySelector('#movil .hoja.on'), 4000, 'la sesión desde la hoja');
        const vol = await hasta(() => W.document.querySelector('#movil .top [data-a="atras"]'), 4000, 'su «‹»');
        igual(mvTxt(vol), 'Campaña de prueba', 'la sesión no vuelve a la campaña'); vol.click();
        await hasta(() => W.location.hash === '#cmp/' + id && W.document.querySelector('#movil .mv-cf'), 4000, 'volver a la campaña');
        W.document.querySelector('#movil .mv-cfeed [data-ir]').click();
        await hasta(() => W.location.hash.startsWith(`#mes/${k01}/`), 4000, 'su mes');
        igual(mvTxt(await hasta(() => W.document.querySelector('#movil .top [data-a="atras"]'), 4000, 'su «‹»')), 'Campaña de prueba', 'su mes no vuelve a la campaña');
        // Hoy, with a deliverable gone past (its «Cartel», 5 ene): its line, to its campaign
        await irMovil('#hoy', '#movil .cifras');
        await hasta(() => W.document.querySelector(`#movil [data-ir="cmp/${id}"]`), 4000, 'el entregable vencido en Hoy');
        ok(/Cartel/.test(mvTxt(W.document.querySelector(`#movil [data-ir="cmp/${id}"]`))), 'el entregable vencido: ' + mvTxt(W.document.querySelector(`#movil [data-ir="cmp/${id}"]`)));
        igual(esc.total, 0, 'mirar escribió: ' + esc.de.join(', '));
        await irMovil('#cmp/ca-noexiste0000', '#movil .vacio');
        ok(/Esta campaña ya no está/.test(mvTxt(W.document.querySelector('#movil .vacio'))), 'una campaña que no está');
      });
    } finally { await cnFin(); }
  });

  prueba('MV68', 'Marcar un entregable y contestar el brief desde el iPhone (D-394): el círculo es una operación (campEnt) en su propia cola (mesa-movil-ops3: una 4.64 no la ve), se ve al momento con su aro y la aplica el núcleo sobre la campaña guardada: hecho, y otra vez, pendiente, como el círculo del Mac; lo visto que cambió en la Mesa es un choque; una que no existe, «ya no está»; una pregunta del brief se contesta con la operación de su reunión (sesPregunta) y su círculo la marca', async () => {
    try {
      const { id, reu, key } = await mvCmp();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          igual(await M._in.movil.valor({ slot: id, campo: 'campEnt', valor: { ent: 'e000000000000004' } }), { v: { hecho: false } }, 'lo visto de un entregable');
          igual(await M._in.movil.valor({ slot: id, campo: 'campEnt', valor: { ent: 'e00000000000nada' } }), { error: 'no existe' }, 'uno que no existe');
          await irMovil('#cmp/' + id, '#movil [data-a="cmpent"][data-id="e000000000000004"]');
          C.corte.demora = 300;
          clicCara('#movil [data-a="cmpent"][data-id="e000000000000004"]'); await espera(40);
          const c3 = JSON.parse(W.localStorage.getItem('mesa-movil-ops3') || '[]');
          igual(c3.map(o => [o.campo, o.slot, o.valor, o.visto]), [['campEnt', id, { ent: 'e000000000000004', hecho: true }, { hecho: false }]], 'la operación en su cola');
          ok(!/campEnt/.test((W.localStorage.getItem('mesa-movil-ops') || '') + (W.localStorage.getItem('mesa-movil-ops2') || '')), 'la operación en una cola de antes');
          const b = W.document.querySelector('#movil [data-a="cmpent"][data-id="e000000000000004"]');
          ok(b.getAttribute('aria-pressed') === 'true' && b.closest('.mv-ce').querySelector('.mv-gira'), 'no se ve al momento con su aro');
          C.corte.demora = 0;
          await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, '«Guardado»');
          igual((await M._in.idbGet('campanas', id)).entregables.find(x => x.id === 'e000000000000004').estado, 'hecho', 'no quedó hecho');
          ok(!W.localStorage.getItem('mesa-movil-ops3'), 'la cola no se vació');
          // its «N más» sheet: the one done, and back to pending from there
          sinAviso(); clicCara('#movil [data-a="cmpmas"][data-k="entregables"]'); const hj = await hojaCara('[data-a="cmpent"][data-id="e000000000000004"]', 'la hoja de los entregables');
          const b2 = hj.querySelector('[data-a="cmpent"][data-id="e000000000000004"]'); ok(b2.getAttribute('aria-pressed') === 'true', 'en la hoja no sale hecho');
          b2.click(); await espera(30);
          ok(hj.querySelector('[data-a="cmpent"][data-id="e000000000000004"]').getAttribute('aria-pressed') === 'false', 'la hoja no lo enseña al momento');
          await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, '«Guardado» otra vez');
          igual((await M._in.idbGet('campanas', id)).entregables.find(x => x.id === 'e000000000000004').estado, 'pendiente', 'desmarcar no lo vuelve pendiente');
          const velo = W.document.querySelector('#movil .velo.on'); if (velo) velo.click(); await sinHoja();
          // what was seen changed: a choque, nothing written (with the Mesa held here a moment, as the queue does)
          let ch; M._in.movil.turno(true); try { ch = await M._in.movil.aplicar({ slot: id, campo: 'campEnt', valor: { ent: 'e000000000000003', hecho: true }, visto: { hecho: true } }); } finally { M._in.movil.turno(false); }
          ok(ch && ch.choque && ch.choque.ahora && ch.choque.ahora.hecho === false, 'lo visto que cambió no es un choque: ' + json(ch));
          igual((await M._in.idbGet('campanas', id)).entregables.find(x => x.id === 'e000000000000003').estado, 'pendiente', 'se escribió sobre lo que cambió');
          // its brief: an answer, with its meeting's operation; it marks itself and leaves the list
          sinAviso(); clicCara('#movil [data-a="cmppq"][data-q="qmv2"]'); const hq = await hojaCara('[data-sc]', 'la hoja de la respuesta');
          const i = hq.querySelector('[data-sc]'); if (i.isContentEditable) i.textContent = 'La alcaldesa'; else i.value = 'La alcaldesa'; i.dispatchEvent(new W.Event('input', { bubbles: true }));
          hq.querySelector('[data-sc-a="si"]').click();
          await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar la respuesta');
          const pq = q0 => (async () => { const r = await M._in.idbGet('tareas', reu.id); return r.sesion.apartados.find(a => a.id === 'preguntas').grupos.flatMap(g => g.items).find(x => x.id === q0); })();
          const a2 = await pq('qmv2'); igual([a2.r, a2.hecha], ['La alcaldesa', true], 'la respuesta en su reunión');
          await hasta(() => !W.document.querySelector('#movil [data-a="cmppq"][data-q="qmv2"]'), 4000, 'la respondida sigue en el brief');
          sinAviso(); clicCara('#movil [data-a="cmppqk"][data-q="qmv3"]');
          await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'marcar una pregunta');
          igual((await pq('qmv3')).hecha, true, 'el círculo no la marcó');
        } finally { W.localStorage.removeItem('mesa-movil-ops3'); await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  prueba('MV69', 'La línea de su campaña arriba del mes en el iPhone (D-394) se pone al día al volver de la campaña: lo que cambió mientras se ve', async () => {
    try {
      const { id } = await mvCmp();
      paginaCerrada();
      const k01 = ((await M._in.idbAll('boards')) || []).find(b => b.client === CLIENTE && b.month === '2027-01').key;
      await enMovilPagina(async () => {
        relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
        await irMovil(`#mes/${k01}/lista`, `#movil .mv-cl [data-ir="cmp/${id}"]`);
        const t0 = mvTxt(W.document.querySelector(`#movil .mv-cl [data-ir="cmp/${id}"]`));
        await irMovil('#cmp/' + id, '#movil .mv-cf');
        const r = await M._in.idbGet('campanas', id);
        await M._in.idbPut('campanas', id, { ...r, entregables: r.entregables.map(x => ({ ...x, estado: 'hecho' })), at: new Date().toISOString() });   // as from the Mac, while it was there
        await M._in.camp.leer(true);
        await irMovil(`#mes/${k01}/lista`, `#movil .mv-cl [data-ir="cmp/${id}"]`);
        await hasta(() => mvTxt(W.document.querySelector(`#movil .mv-cl [data-ir="cmp/${id}"]`)) !== t0, 3000, 'su línea sigue como estaba: ' + t0).catch(async e => { throw new Error(e.message + ' · ' + json([(M._in.camp.get(id).entregables || []).map(x => x.estado), (await M.campanasUI.movil.lineas(CLIENTE, { enMarcha: true })).map(l => l.corta), W.location.hash])); });
      });
    } finally { await cnFin(); }
  });

  prueba('MV70', 'Los números de una campaña en el iPhone (D-394, revisión estética del lote 4): «de 300 leads» de una pieza, sin huecos de más; un cobro pendiente en ámbar, como en el Mac; el «·» nunca al final de una línea; la parte vacía de sus barras se ve', async () => {
    try {
      const { id } = await mvCmp();
      const C = M._in.cob; await C.guardar({ id: C.nuevoId(), cliente: CLIENTE, periodo: '', concepto: 'En la apertura', base: 1000, importe: 1210, iva: 21, factura: '', emitida: '', vence: '2027-02-01', cobrada: '', pdf: '', creada: '2027-01-01', campana: id });
      paginaCerrada();
      await enMovilPagina(async () => {
        relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
        await irMovil('#cmp/' + id, '#movil .mv-cn');
        const v = W.document.querySelector('#movil .mv-cnv');
        ok(v && [...v.children].some(x => x.tagName === 'SPAN' && /^de 300 leads$/.test(mvTxt(x))), 'sus leads, en trozos: ' + (v && v.innerHTML));
        const tok = (el, k) => { const h = W.getComputedStyle(el).getPropertyValue(k).trim(); const m = /^#([0-9a-f]{6})$/i.exec(h); return m ? `rgb(${parseInt(m[1].slice(0, 2), 16)}, ${parseInt(m[1].slice(2, 4), 16)}, ${parseInt(m[1].slice(4), 16)})` : h; };
        const p = W.document.querySelector('#movil .mv-cnp .pend');
        ok(p, 'el pendiente, sin su clase'); igual(W.getComputedStyle(p).color, tok(p, '--chg'), 'el pendiente no va en ámbar');
        ok(!/ · /.test(W.document.querySelector('#movil .mv-cnp').textContent), 'un «·» puede quedar al final de una línea');
        const ba = W.document.querySelector('#movil .mv-cn .mv-barra'); igual(W.getComputedStyle(ba).backgroundColor, tok(ba, '--line'), 'la parte vacía de la barra');
      });
    } finally { await cnFin(); }
  });

  prueba('MV63', 'Esporádicos en el iPhone (D-386): en «Clientes», «Mensuales · N» y «Esporádicos · N» sin apilar historial, cada uno con su próxima cita; su página en #esp/<id>, en una columna y de lo mismo que la del Mac (el núcleo): Agenda (Próximas · Sin fecha · Pasadas), Tareas y Notas sin su propio nombre, «Hechas · N» plegado, Cobros para leer; mirar no escribe; «+ Nuevo» crea una tarea suya por la cola y una cita abre su hoja', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00'); const key = M.status().key;
    try {
      await epListo();
      const { e, s1, s2, s3, t, n } = await epCliente('mv63esp', 'Taller MV63');
      const nh = await M.personal.tarea({ tipo: 'nota', txt: 'Nota hecha MV63', cliente: e.id }); await M.personal.notaHecha(nh.id);
      const vieja = await M.personal.tarea({ txt: 'Tarea hecha hace un mes MV63', fecha: '2026-10-15', cliente: e.id }); await M.personal._p.cambiar(vieja.id, x => { x.hecha = '2026-10-16T10:00:00.000Z'; return x; });
      // el núcleo: la misma página para el Mac y el iPhone
      const v = await M.personal.esporadico(e.id);
      igual([v.agenda.proximas.map(x => x.id), v.agenda.sinFecha.map(x => x.id), v.agenda.pasadas.map(x => x.id)], [[s2.id], [s3.id], [s1.id]], 'su agenda en el núcleo');
      igual([v.tareas.map(x => x.id), v.notas.map(x => x.id), v.hechas.map(x => x.id)], [[t.id], [n.id], [nh.id]], 'sus tareas (sin la hecha hace un mes), notas y hechas en el núcleo');
      igual([v.cobros.n, v.cobros.facturas.map(f => [f.factura, f.estadoTxt])], [1, [['EP-1', 'Cobrada']]], 'sus cobros en el núcleo');
      ok(v.agenda.proximas[0].reunion === true && !!v.agenda.proximas[0].tramo, 'la reunión sin su clase o su tramo');
      const pg = await epAbre(e.id);
      igual(qa('.pp-ep-citas .pp-es-s').map(b => b.dataset.tid), [s2.id, s3.id, s1.id], 'la agenda del Mac no es la del núcleo');
      ok(/726/.test(pg.querySelector('.pp-ep-tot').textContent), 'lo cobrado en el Mac: ' + pg.querySelector('.pp-ep-tot').textContent);
      paginaCerrada();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
        relojEn('2026-11-19T10:00:00+01:00'); await M.movil.releer();
        W.sessionStorage.removeItem('mesa-movil-cvista');
        await irMovil('#clientes', '#movil [data-a="cvista"]');
        const seg = () => [...W.document.querySelectorAll('#movil [data-a="cvista"]')];
        igual(seg().map(b => b.textContent.replace(/\s+/g, ' ').trim()), [`Inicio ${W.document.querySelectorAll('#movil .mv-inf').length}`, `Mensuales ${(M._in.CL || []).length}`, `Esporádicos ${(await M.personal.esporadicos()).length}`], 'el selector');   // «Inicio», la primera (D-776)
        ok(seg()[0].getAttribute('aria-selected') === 'true', 'no empieza en «Inicio»');
        const h0 = W.history.length, esc = contarEscrituras();
        clicCara('#movil [data-a="cvista"][data-v="esporadicos"]');
        const fila = await hasta(() => W.document.querySelector(`#movil .cli[data-ir="esp/${e.id}"]`), 3000, 'su fila');
        ok(/Taller MV63/.test(fila.textContent) && /Reunión · /.test(fila.textContent), 'su fila sin su próxima cita: ' + fila.textContent);
        igual([W.history.length, W.location.hash], [h0, '#clientes'], 'el selector apiló historial o cambió de ruta');
        igual(W.sessionStorage.getItem('mesa-movil-cvista'), 'esporadicos', 'la pestaña no lo recuerda');
        fila.click();
        await hasta(() => W.location.hash === '#esp/' + e.id && W.document.querySelector('#movil .titulo h1') && /Taller MV63/.test(W.document.querySelector('#movil .titulo h1').textContent), 4000, 'su página');
        await hasta(() => W.document.querySelector('#movil .mv-tot'), 3000, 'sus cobros');
        const sub = [...W.document.querySelectorAll('#movil .mv-esg')].map(x => x.textContent.replace(/\s+/g, ' ').trim());
        igual(sub, ['Próximas 1', 'Sin fecha 1', 'Pasadas 1'], 'los grupos de su agenda');
        igual([...W.document.querySelectorAll('#movil [data-ir^="ses/"]')].map(b => b.dataset.ir), [s2.id, s3.id, s1.id].map(x => 'ses/' + x), 'su agenda en el iPhone');
        const filas = [...W.document.querySelectorAll('#movil .tarea [data-a="tver"]')];
        igual(filas.map(x => x.dataset.id), [t.id, n.id], 'sus tareas y notas (las hechas, plegadas)');
        ok(filas.every(x => !/Taller MV63/.test(x.textContent)), 'una fila repite su propio nombre');
        ok(/24 nov/.test(filas[0].textContent), 'la tarea sin su fecha: ' + filas[0].textContent);
        const tot = W.document.querySelector('#movil .mv-tot').textContent.replace(/\s+/g, ' ');
        ok(/Cobrado\s*726/.test(tot) && /Pendiente\s*0/.test(tot), 'sus totales: ' + tot);
        ok(/EP-1/.test(W.document.querySelector('#movil .mv-fac').textContent) && /Cobrada/.test(W.document.querySelector('#movil .mv-fac').textContent), 'su factura');
        ok(!W.document.querySelector('#movil .mv-fac button, #movil .mv-tot button'), 'los cobros se pueden pulsar');
        clicCara('#movil [data-a="esphechas"]'); await hasta(() => W.document.querySelector(`#movil [data-a="tver"][data-id="${nh.id}"]`), 2000, '«Hechas» no se abre');
        igual(esc.total, 0, 'mirar escribió: ' + esc.de.join(', '));
        // «+ Nuevo» › Tarea: por la cola, con su cliente
        clicCara('#movil [data-a="espnuevo"]'); const h1 = await hojaCara('[data-en="tarea"]', 'la hoja de «Nuevo»');
        h1.querySelector('[data-en="tarea"]').click(); const h2 = await hojaCara('input[data-sc]', 'la hoja de la tarea');
        const inp = h2.querySelector('input[data-sc]'); inp.value = 'Llamar al taller MV63'; inp.dispatchEvent(new W.Event('input', { bubbles: true }));
        h2.querySelector('[data-sc-a="si"]').click();
        await hasta(async () => (await tareaDe('Llamar al taller MV63')).length && /Guardado/.test(avisoCara()), 15000, 'la tarea nueva');
        const nueva = (await tareaDe('Llamar al taller MV63'))[0];
        igual([nueva.tipo, nueva.cliente], ['tarea', e.id], 'la tarea nueva sin su cliente');
        await hasta(() => [...W.document.querySelectorAll('#movil .tarea [data-a="tver"]')].some(x => x.dataset.id === nueva.id), 6000, 'la tarea nueva no sale en su página');
        // una cita abre su hoja de siempre (D-275)
        W.document.querySelector(`#movil [data-ir="ses/${s1.id}"]`).click();
        await hasta(() => W.location.hash === '#ses/' + s1.id, 3000, 'la cita no abre su sesión');
        const vol = await hasta(() => W.document.querySelector('#movil .top [data-a="atras"]'), 4000, 'el «‹» de la sesión');
        ok(/Taller MV63/.test(vol.textContent), 'la sesión no vuelve a su página: ' + vol.textContent); vol.click();
        await hasta(() => W.location.hash === '#esp/' + e.id, 3000, 'volver de la cita no lleva a su página');
        } finally { W.sessionStorage.removeItem('mesa-movil-cvista'); await C.fin(); }
      });
    } finally { await epFin(); }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
