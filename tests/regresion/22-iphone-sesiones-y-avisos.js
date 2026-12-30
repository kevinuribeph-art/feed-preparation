'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- Mesa 6.0 · lote 1: arreglos rápidos (YA) ----------
  const yaRGB = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); return m ? m[1].split(',').slice(0, 3).map(x => Math.round(+x)).join(',') : c; };
  prueba('YA1', '«Sobre la diapositiva N» en el portal (D-450): su casilla redonda a la izquierda, vacía apagado y llena con su visto encendido; sin hueco escondido; 36 px a la vista con letra de 14 px y 44 de toque; también en «¿Qué cambiarías?»', async () => {
    await portalFalso({ w: 1200, h: 900, tablas: fxPortal() }, async (V, d) => {
      d.querySelector('.feed button').click();
      await hasta(() => d.querySelector('.hoja .escr .tog'), 4000, 'la ficha'); await espera(250);
      const tog = d.querySelector('.hoja .escr .tog'), c = tog.querySelector('.tog-c'), r = tog.getBoundingClientRect();
      ok(!tog.hidden && c && c.querySelector('svg'), 'sin su casilla: ' + tog.innerHTML.slice(0, 160));
      ok(tog.firstElementChild === c, 'la casilla no va a la izquierda');
      igual([Math.round(r.height), V.getComputedStyle(tog).fontSize], [36, '14px'], 'su alto y su letra');
      ok(![...tog.querySelectorAll('svg')].some(x => V.getComputedStyle(x).visibility === 'hidden'), 'un visto escondido que guarda su sitio');
      const cr = c.getBoundingClientRect(), tr = d.createRange(); tr.selectNodeContents(tog.lastChild); const tx = tr.getBoundingClientRect();
      ok(cr.width === 18 && cr.left - r.left <= 10.5 && tx.left - cr.right <= 8.5, 'la casilla y el texto, separados de más: ' + json([cr.left - r.left, cr.width, tx.left - cr.right]));
      ok(Math.abs((tx.top + tx.height / 2) - (r.top + r.height / 2)) < 1.5 && Math.abs((cr.top + cr.height / 2) - (r.top + r.height / 2)) < 1, 'el texto o la casilla, descentrados');
      igual(tog.lastChild.textContent, 'Sobre la diapositiva 1', 'su texto');
      const svg = c.querySelector('svg');
      igual([V.getComputedStyle(svg).opacity, V.getComputedStyle(c).backgroundColor], ['0', 'rgba(0, 0, 0, 0)'], 'apagado, la casilla vacía');
      // 44 px de toque: 4 px por encima y por debajo, el botón
      for (const y of [r.top - 4, r.bottom + 3.5]) { const e = d.elementFromPoint(r.left + r.width / 2, y); ok(e === tog || tog.contains(e), 'el toque no llega a 44 px: ' + (e && e.className)); }
      tog.click(); await espera(200);
      const acc = yaRGB(V.getComputedStyle(d.documentElement).getPropertyValue('--acc').trim() ? V.getComputedStyle(d.querySelector('.tog-c')).backgroundColor : '');
      igual([tog.getAttribute('aria-pressed'), V.getComputedStyle(svg).opacity], ['true', '1'], 'encendido, sin su visto');
      ok(acc && acc !== '0,0,0', 'encendido, la casilla sin llenar: ' + acc);
      // la segunda diapositiva: su número, la casilla en su sitio
      const sig = d.querySelector('.hoja .car-b.sig'); if (sig) { sig.click(); await espera(500); }
      igual(d.querySelector('.hoja .escr .tog').lastChild.textContent, 'Sobre la diapositiva 2', 'su número no sigue a la diapositiva');
      ok(d.querySelector('.hoja .escr .tog').firstElementChild.classList.contains('tog-c'), 'la casilla se pierde al cambiar de diapositiva');
      // «¿Qué cambiarías?»: la misma casilla
      [...d.querySelectorAll('.hoja .acc .btn')].find(b => /Pedir cambios/.test(b.textContent)).click();
      const t2 = await hasta(() => d.querySelector('.dlg .tog'), 3000, 'el diálogo de pedir cambios');
      ok(t2.firstElementChild && t2.firstElementChild.classList.contains('tog-c') && Math.round(t2.getBoundingClientRect().height) === 36, 'en «¿Qué cambiarías?», sin la misma casilla');
    });
    // una publicación de una sola foto: sin el botón
    const t1 = fxPortal(); t1.publicaciones[0].imagenes = t1.publicaciones[0].imagenes.slice(0, 1); t1.publicaciones[0].tipo = 'foto';
    await portalFalso({ w: 1200, h: 900, tablas: t1 }, async (V, d) => {
      d.querySelector('.feed button').click(); await hasta(() => d.querySelector('.hoja .escr'), 4000, 'la ficha'); await espera(200);
      const tog = d.querySelector('.hoja .escr .tog'); ok(tog && V.getComputedStyle(tog).display === 'none', 'una foto sola lleva «Sobre la diapositiva»');
    });
  });

  prueba('YA2', 'Una cuenta que solo mira, en el portal: desde D-659 ensaya y se ve como su cliente (puesta al día a propósito: antes, D-450, ni la caja de comentar ni su botón y una frase de «solo mirar»): la caja, su botón y «Sobre la diapositiva», los botones encendidos y ninguna frase de «solo mirar»; los comentarios que ya hay se leen; igual en la hoja de una sesión de un esporádico', async () => {
    const solo = (V, d, raiz) => [...raiz.querySelectorAll('p, span, b')].filter(e => e.offsetParent && /^Solo (mirar|puedes mirar)/.test(e.textContent.trim()) && ![...e.children].some(x => /^Solo/.test(x.textContent))).map(e => e.textContent.trim());
    // por aprobar: todo encendido, como el cliente (D-659)
    const t = fxPortal({ observa: true }); t.comentarios = [{ cliente_id: 'c1', pid: 'p1', version: 'v1', diapositiva: null, texto: 'Un comentario de antes', autor_nombre: 'Kevin', de_kevin: true, hora: new Date(Date.now() - 864e5).toISOString() }];
    await portalFalso({ w: 1200, h: 900, tablas: t }, async (V, d) => {
      d.querySelector('.feed button').click(); await hasta(() => d.querySelector('.hoja .acc'), 4000, 'la ficha'); await espera(250);
      const hj = d.querySelector('.hoja');
      ok(hj.querySelector('textarea:not([disabled])') && hj.querySelector('.env') && hj.querySelector('.tog'), 'falta la caja, su botón o «Sobre la diapositiva»');
      igual(solo(V, d, hj), [], 'por aprobar, una frase de «solo mirar»');
      ok([...hj.querySelectorAll('.acc .btn')].length === 2 && [...hj.querySelectorAll('.acc .btn')].every(b => !b.disabled), 'los botones de decidir están apagados');
      ok(/Un comentario de antes/.test(hj.querySelector('.hilo').textContent), 'los comentarios que ya hay no se leen');
    });
    // publicada: la caja, como el cliente
    const t2 = fxPortal({ observa: true }); t2.publicaciones[0].estado = 'publicada';
    await portalFalso({ w: 1200, h: 900, tablas: t2 }, async (V, d) => {
      d.querySelector('.feed button').click(); await hasta(() => d.querySelector('.hoja .acc'), 4000, 'la ficha'); await espera(250);
      const hj = d.querySelector('.hoja');
      ok(hj.querySelector('textarea:not([disabled])') && hj.querySelector('.env'), 'publicada, falta la caja o su botón');
      igual(solo(V, d, hj), [], 'publicada, una frase de «solo mirar»');
    });
    // y quien decide: como siempre
    await portalFalso({ w: 1200, h: 900, tablas: fxPortal() }, async (V, d) => {
      d.querySelector('.feed button').click(); await hasta(() => d.querySelector('.hoja .acc'), 4000, 'la ficha'); await espera(250);
      const hj = d.querySelector('.hoja'); ok(hj.querySelector('textarea:not([disabled])') && hj.querySelector('.env'), 'quien decide pierde la caja de comentar');
      igual(solo(V, d, hj), [], 'quien decide ve una frase de solo mirar');
    });
    // la hoja de una sesión de un esporádico
    const ts = fxPortal({ observa: true }); ts.clientes[0].servicio = 'sesiones'; ts.publicaciones = [];
    ts.sesiones = [{ id: 'ss-ya2', mes: fxDia(0).slice(0, 7), nombre: 'Sesión de la prueba', inicio: new Date(Date.now() + 3 * 864e5).toISOString(), fin: null, sin_hora: false, clase: 'Sesión de foto', tipo: 'sesion', contenido: [{ tipo: 'texto', nombre: 'Orden', texto: '1. Uno' }], fotos: [] }];
    ts.comentarios_sesion = [{ cliente_id: 'c1', sesion: 'ss-ya2', texto: 'Uno de antes', autor_nombre: 'Kevin', de_kevin: true, hora: new Date(Date.now() - 864e5).toISOString() }];
    await portalFalso({ w: 1200, h: 900, tablas: ts }, async (V, d) => {
      const b = await hasta(() => d.querySelector('[data-ses="ss-ya2"], .es-c'), 4000, 'la sesión en su web'); b.click();
      const dlg = await hasta(() => d.querySelector('.dlg.es-hoja'), 3000, 'la hoja de la sesión'); await espera(150);
      ok(dlg.querySelector('textarea') && dlg.querySelector('.env'), 'en la sesión, falta la caja o su botón');
      igual(solo(V, d, dlg), [], 'en la sesión, una frase de «solo mirar»');
      ok(/Uno de antes/.test(dlg.querySelector('.es-hilo').textContent), 'en la sesión, los comentarios que ya hay no se leen');
    });
  });

  prueba('YA3', '«Editar» de un apartado de una sesión en el iPhone (D-451): abierto, en la fila del título y a la izquierda de la flecha, sin fila propia; el texto empieza justo debajo; plegado, no sale; tocar el título sigue plegándolo y «Editar» abre su hoja; la línea de lista vacía del final («2.») no se dibuja', async () => {   // al día a propósito (D-762): su sesión, en «Esta semana» («Más adelante»)
    const key = await tableroMovil(); await sinTareas();
    const id = 'ssya3sesiondelaprueba', ahora = new W.Date().toISOString(), c0 = M._in.CL[0].id;
    const S0 = { id, tipo: 'sesion', txt: 'Sesión de la prueba con un nombre largo para ver la fila', fecha: '2026-11-24', hora: '09:30', cliente: c0, clientes: [c0], creada: ahora, at: ahora, fotos: [],
      sesion: { clase: 'fotovideo', visible: true, plantilla: 1, apartados: [{ id: 'orden', nombre: 'Orden', visible: true, texto: '1. Pruebas:\n    1. Probar con la luz de la mañana\n    2. Probar con la luz de la tarde\n2.' }, { id: 'notas', nombre: 'Notas', visible: true, texto: 'Una nota' }] } };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(S0, id));
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        C.sv.escribirMac('tareas', id, S0);
        await M.movil.releer(); await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${id}"]`);
        clicCara(`#movil [data-a="tver"][data-id="${id}"]`);
        await hasta(() => W.document.querySelector('#movil .mv-ses-h h1'), 6000, 'la pantalla de la sesión');
        ok(!W.document.querySelector('#movil [data-a="sested"]'), '«Editar» con el apartado plegado');
        clicCara('#movil [data-a="sesap"][data-ap="orden"]'); await espera(100);
        const sec = W.document.querySelector('#movil [data-a="sesap"][data-ap="orden"]').closest('.mv-sap'), cab = sec.querySelector('.mv-sap-h'), ed = cab.querySelector('[data-a="sested"][data-ap="orden"]');
        ok(ed, '«Editar» no va en la fila del título');
        ok(!W.document.querySelector('#movil .mv-sap-ed'), 'sigue la fila aparte de «Editar»');
        const R = e => e.getBoundingClientRect(), rc = R(cab), re = R(ed), rh = R(cab.querySelector('h2')), rv = R(cab.querySelector('.chev'));
        ok(Math.abs((re.top + re.height / 2) - (rh.top + rh.height / 2)) < 2, '«Editar» y el título, a distinta altura: ' + json([re.top, re.height, rh.top, rh.height]));
        ok(re.right <= rv.left + 0.5 && rv.left - re.right < 24, '«Editar» no queda a la izquierda de la flecha: ' + json([re.right, rv.left]));
        ok(rc.right - rv.right < 10 && Math.abs((rv.top + rv.height / 2) - (rh.top + rh.height / 2)) < 2, 'la flecha se movió de su sitio: ' + json([rc.right, rv.right]));
        ok(rh.right <= re.left + 0.5, 'el título se mete bajo «Editar»');
        ok(rv.width >= 44 && rv.height >= 44, 'la flecha, con menos de 44 px de toque: ' + json([rv.width, rv.height]));
        { const a = R(cab.querySelector('.chev svg')), b = R(W.document.querySelector('#movil [data-a="sesap"][data-ap="notas"] .chev svg')); ok(Math.abs(a.left - b.left) < 0.5 && Math.abs(a.width - b.width) < 0.5, 'la flecha con «Editar» no queda donde la de los demás apartados: ' + json([a.left, b.left])); }
        const tx = sec.querySelector('.mv-stx'); ok(tx && R(tx).top >= rc.bottom - 0.5 && R(tx).top - rc.bottom < 14, 'el texto no empieza justo debajo: ' + json([rc.bottom, tx && R(tx).top]));
        igual([...tx.querySelectorAll('.pp-el')].map(l => l.textContent.replace(/\s+/g, ' ').trim()), ['1. Pruebas:', '1. Probar con la luz de la mañana', '2. Probar con la luz de la tarde'], 'la línea «2.» vacía del final se dibuja');
        const en = W.document.elementFromPoint(re.left + re.width / 2, re.top + re.height / 2); ok(en === ed || ed.contains(en), '«Editar» tapado por ' + (en && en.className));
        ok(re.height >= 44, '«Editar» con menos de 44 px de toque');
        // la flecha y el título siguen plegándolo
        clicCara('#movil [data-a="sesap"][data-ap="orden"] h2'); await espera(100);
        ok(!W.document.querySelector('#movil .mv-sap.abierto') && !W.document.querySelector('#movil [data-a="sested"]'), 'tocar el título no lo pliega');
        clicCara('#movil [data-a="sesap"][data-ap="orden"]'); await espera(100);
        { const v = W.document.querySelector('#movil [data-a="sesap"][data-ap="orden"] .chev').getBoundingClientRect(), en = W.document.elementFromPoint(v.left + v.width / 2, v.top + v.height / 2);
          ok(en && en.closest('[data-a="sesap"][data-ap="orden"]'), 'la flecha no pliega: la tapa ' + (en && en.className)); }
        clicCara('#movil [data-a="sested"][data-ap="orden"]'); const h = await hojaCara('.mv-ced[data-sc]', 'la hoja del texto');
        ok(/\n2\.$/.test(h.querySelector('.mv-ced[data-sc]').textContent), 'al escribir, la línea «2.» no sigue ahí');
      } finally { await C.fin(); }
    });
    await sinTareas();
  });

  prueba('YA4', 'Una línea de lista vacía al final («2.», «- » o «[]», también varias) no se dibuja al leer, en la Mesa (página personal, su «Vista cliente» y el iPhone: la misma función) y en el portal; en medio sí; el texto guardado no cambia (D-451)', async () => {
    await hasta(() => M.escritura, 6000, 'escritura.js');
    const lin = t => { const d = D.createElement('div'); d.innerHTML = M.escritura.html(t); return [...d.querySelectorAll('.pp-el')].map(l => l.classList.contains('se') ? '⸻' : l.textContent.replace(/\s+/g, ' ').trim()); };
    igual(lin('1. Uno\n2.'), ['1. Uno'], '«2.» al final');
    igual(lin('- a\n- \n- \n-'), ['- a'], 'varias viñetas vacías al final');
    igual(lin('[] a\n[]'), ['[] a'], 'una casilla vacía al final');
    igual(lin('1. Uno\n    2.\n\n'), ['1. Uno'], 'con sangría y líneas en blanco detrás');
    igual(lin('1. Uno\n2.\n3. Tres'), ['1. Uno', '2.', '3. Tres'], 'en medio también se quita');
    igual(lin('Texto\n⸻'), ['Texto', '⸻'], 'el separador del final se quita');
    igual(lin('2. Algo'), ['2. Algo'], 'una línea con texto se quita');
    igual([M.escritura.html('-'), M.escritura.html('2.'), M.escritura.html('')], ['', '', ''], 'un texto sin nada más');
    // lo que se lee y se escribe en el mismo sitio (una tarjeta, la hoja de una sesión): ese final guarda su sitio, sin dibujarse (D-213)
    { const d = D.createElement('div'); d.innerHTML = M.escritura.html('1. Uno\n2.\n- ', { cola: 'hueco' }); igual([d.querySelectorAll('.pp-el').length, d.querySelectorAll('.pp-ecola').length, d.textContent.replace(/\s+/g, ' ').trim()], [3, 2, '1. Uno'], 'en una tarjeta, el final vacío no guarda su sitio o se dibuja'); }
    { const n = t => { const d = D.createElement('div'); d.innerHTML = M.escritura.html(t, { cola: 'hueco' }); return d.querySelectorAll('.pp-ecola').length; };
      igual([n('Uno\n- a\n'), n('Uno\n- a\n- \n'), n('Uno\n- a\n- ')], [0, 1, 1], 'un texto que acaba en «\\n»: escrito, su última línea vacía no ocupa'); }
    igual([M.escritura.vacio('2.'), M.escritura.vacio('- \n- '), M.escritura.vacio('\u2E3B'), M.escritura.vacio('a\n2.')], [true, true, false, false], 'qué se lee vacío');
    // el portal: la hoja de una sesión de un esporádico
    const ts = fxPortal(); ts.clientes[0].servicio = 'sesiones'; ts.publicaciones = [];
    ts.sesiones = [{ id: 'ss-ya4', mes: fxDia(0).slice(0, 7), nombre: 'Sesión de la prueba', inicio: new Date(Date.now() + 3 * 864e5).toISOString(), fin: null, sin_hora: false, clase: 'Sesión de foto', tipo: 'sesion', contenido: [{ tipo: 'texto', nombre: 'Orden', texto: '1. Pruebas:\n    1. Uno\n    2. Dos\n2.' }], fotos: [] }];
    await portalFalso({ w: 1200, h: 900, tablas: ts }, async (V, d) => {
      const b = await hasta(() => d.querySelector('[data-ses="ss-ya4"]'), 4000, 'la sesión en su web'); b.click();
      const dlg = await hasta(() => d.querySelector('.dlg.es-hoja .es-tx'), 3000, 'la hoja de la sesión'); await espera(100);
      igual([...dlg.querySelectorAll('.es-tx > *')].map(e => e.textContent.trim()), ['1.Pruebas:', '1.Uno', '2.Dos'], 'en su web, la línea «2.» vacía del final se pinta');
    });
  });

  prueba('YA5', 'Las filas de dos piezas del iPhone (D-452): «Clientes» de una sesión en una sola línea (hasta tres avatares, uno sobre otro, y los nombres con « · », cortados con «…»), empezando donde el valor de las demás filas y con la flecha centrada; la fecha de una publicación ya publicada, con «Ya está publicada…» debajo y a la izquierda, como «Termina el…» de una sesión', async () => {
    const key = await tableroMovil(); await sinTareas();
    const id = 'ssya5sesionconvarios', ahora = new W.Date().toISOString(), c0 = M._in.CL[0].id, esp = ['esya5bahiadelosalmendros', 'esya5estudiodelfaro', 'esya5vinoslacosta'];
    const S0 = { id, tipo: 'sesion', txt: 'Reunión con varios', fecha: '2026-11-24', hora: '09:30', fin: { fecha: '2026-11-25', hora: '13:00' }, cliente: c0, clientes: [c0, ...esp], creada: ahora, at: ahora, fotos: [], sesion: { clase: 'reunion', visible: true, plantilla: 1, apartados: [] } };
    const E = esp.map((e, i) => ({ id: e, tipo: 'esporadico', txt: ['Bahía de los Almendros', 'Estudio del Faro', 'Vinos La Costa'][i], creada: ahora, at: ahora }));
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put(S0, id); E.forEach(e => st.put(e, e.id)); });
    ok(!M.setEstado('r1', 'publicado')[0].error, 'no se publicó r1'); await M.flush();
    for (const w of [375, 440]) await enMovilPagina(async () => {
      const C = await nubeCara(M.status().key);
      try {
        C.sv.escribirMac('tareas', id, S0); E.forEach(e => C.sv.escribirMac('tareas', e.id, e));
        await M.movil.releer(); await irMovil('#ses/' + id, '#movil [data-a="sesclis"]'); await espera(200);
        const R = e => e.getBoundingClientRect(), fc = W.document.querySelector('#movil [data-a="sesfecha"]'), cl = W.document.querySelector('#movil [data-a="sesclis"]'), v = cl.querySelector('.v'), nm = v.querySelector('.nm');
        igual(v.querySelectorAll('.mv-avs .av').length, 3, w + ': hasta tres avatares');
        ok(nm && nm.textContent === [M._in.CL[0].name, ...E.map(e => e.txt)].join(' · '), w + ': los nombres, con « · »: ' + (nm && nm.textContent));
        const rv = R(v), rf = R(fc.querySelector('.v')), rc = R(cl), rch = R(cl.querySelector('.chev')), ra = R(v.querySelector('.mv-avs')), rn = R(nm);
        ok(Math.abs(rv.left - rf.left) < 0.5 && Math.abs(ra.left - rv.left) < 0.5, w + ': «Clientes» no empieza donde la fecha: ' + json([rv.left, rf.left, ra.left]));
        ok(Math.abs((ra.top + ra.height / 2) - (rn.top + rn.height / 2)) < 2 && rn.height < 26, w + ': no va en una línea: ' + json([ra.top, ra.height, rn.top, rn.height]));
        ok(Math.abs((rch.top + rch.height / 2) - (rc.top + rc.height / 2)) < 1.5, w + ': la flecha no va centrada');
        ok(rc.height <= 56, w + ': la fila crece: ' + rc.height);
        ok(nm.scrollWidth > nm.clientWidth && W.getComputedStyle(nm).textOverflow === 'ellipsis', w + ': los nombres largos no se cortan con «…»');
        const avs = [...v.querySelectorAll('.mv-avs .av')].map(R); ok(avs[1].left < avs[0].right && avs[2].left < avs[1].right, w + ': los avatares no van uno sobre otro');
        // la fecha con su nota debajo: la sesión y una publicación publicada
        const fv = fc.querySelector('.v'), fp = fv.querySelector('.por'); ok(fp && R(fp).top >= R(fv).top + 14 && Math.abs(R(fp).left - R(fv).left) < 0.5, w + ': «Termina el…» no va debajo a la izquierda');
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]'); await espera(150);
        const pv = W.document.querySelector('#movil [data-a="fecha"] .v'), pp = pv.querySelector('.por');
        ok(pp && /Ya está publicada/.test(pp.textContent) && R(pp).top >= R(pv).top + 14 && Math.abs(R(pp).left - R(pv).left) < 0.5 && pp.scrollWidth <= pp.clientWidth + 1, w + ': «Ya está publicada…» no va debajo, entera y a la izquierda: ' + json(pp && [R(pp).top, R(pv).top, R(pp).left, R(pv).left]));
      } finally { await C.fin(); }
    }, { w, h: w === 440 ? 956 : 667 });
    await sinTareas();
  });

  prueba('YA6', 'Una nota en grande, escribiendo, se ve como leyendo (D-453): lo que se desliza es su texto (también leyendo: una nota larga se lee entera), con sus botones siempre a la vista; sin la caja de la línea fina (D-213 sigue en «Detalles»); el mismo sitio y el mismo ancho; pulsar para escribir no la mueve; sus marcas nunca salen de la tarjeta; el nombre de un cliente (sin su clase) no cambia; «rehacer» no quita el foco ni el desplazamiento', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js'); await ppClic('.pp-tabs [data-p="tareas"]');
      const L = ['PLAN DE MARCA']; for (let i = 1; i <= 30; i++) L.push(`${i}. Pregunta número ${i} con algo de texto para que ocupe`, '- Una respuesta corta');
      await hasta(() => !(M.calendario && M.calendario.movido()), 2000, 'el arrastre de la prueba de antes');   // justo tras un arrastre (0,4 s) el primer clic no cuenta: detrás de XC9 fallaba, también en la 5.18
      const n = await M.personal.tarea({ tipo: 'nota', txt: L.join('\n') + '\n- ' }); await M.personal.render();
      ppRaton(q(`.pp-tareas [data-nid="${n.id}"]`), 'click', 1); await espera(320);
      const card = ppCard(), cn = card.querySelector('[data-pp="cn"]'), R = e => e.getBoundingClientRect(), cbs = card.querySelector('.pp-cbs');
      ok(cn.scrollHeight > cn.clientHeight + 100 && /auto|scroll/.test(W.getComputedStyle(cn).overflowY), 'leyendo, la nota larga no se desliza: ' + json([cn.scrollHeight, cn.clientHeight, W.getComputedStyle(cn).overflowY]));
      igual(W.getComputedStyle(cn).whiteSpace, 'pre-wrap', 'el texto de la nota');
      const b0 = R(cbs), lee = { l: R(cn).left, w: cn.clientWidth, pad: W.getComputedStyle(cn).paddingLeft, t: R(cn.querySelector('.pp-el')).top };
      cn.scrollTop = 400; await espera(60);
      ok(cn.scrollTop > 300 && Math.abs(R(cbs).top - b0.top) < 0.5 && card.scrollTop === 0, 'leyendo, deslizar la nota se lleva sus botones: ' + json([cn.scrollTop, R(cbs).top, b0.top, card.scrollTop]));
      // un clic escribe donde se pulsa, sin moverla
      const lin = [...cn.querySelectorAll('.pp-el')].find(e => R(e).top > R(cn).top + 120 && R(e).top < R(cn).bottom - 60), y0 = cn.scrollTop, txt0 = lin.textContent.trim();
      ppRaton(lin, 'click', 1); await espera(120);
      ok(card.classList.contains('ed') && cn.isContentEditable, 'un clic no la pone a escribir');
      const cn2 = card.querySelector('[data-pp="cn"]'); ok(cn2 === cn, 'la nota se rehace al escribir');
      ok(Math.abs(cn2.scrollTop - y0) < 2, 'pulsar para escribir la mueve: ' + json([y0, cn2.scrollTop]));
      const s = W.getSelection(), rr = D.createRange(); rr.setStart(cn2, 0); rr.setEnd(s.anchorNode, s.anchorOffset); const i = rr.toString().length, t = cn2.textContent, linea = t.slice(t.lastIndexOf('\n', i - 1) + 1, t.indexOf('\n', i) < 0 ? undefined : t.indexOf('\n', i));
      ok(txt0.replace(/\s+/g, ' ').endsWith(linea.replace(/^\s*(?:-|\d+\.)\s/, '').trim()), 'el cursor no cae en la línea pulsada: ' + json([txt0, linea]));
      // como leyendo: sin caja, el mismo sitio y ancho, los botones en su sitio
      // la línea fina: en el marco de la batería «:focus» no se aplica (AS5): la regla misma
      const reglas = [...D.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch (e) { return []; } }), sels = r => (r.selectorText || '').split(',').map(x => x.trim()), regla = sel => reglas.find(r => sels(r).includes(sel));
      const sinCaja = regla('#mesa .pp-card.nota.ed .pp-cn:focus'), fina = regla('#mesa .pp-card.ed .pp-cn:focus');
      ok(sinCaja && sinCaja.style.boxShadow === 'none' && fina && reglas.indexOf(sinCaja) > -1, 'escribiendo una nota, sin la regla que quita la caja: ' + (sinCaja && sinCaja.cssText));
      igual([R(cn2).left, cn2.clientWidth, W.getComputedStyle(cn2).paddingLeft], [lee.l, lee.w, lee.pad], 'escribiendo, otro sitio u otro ancho');
      cn2.scrollTop = cn2.scrollHeight; await espera(80);
      ok(Math.abs(R(cbs).top - b0.top) < 0.5 && card.scrollTop === 0, 'escribiendo, deslizar se lleva sus botones');
      const rc = R(card); for (const m of card.querySelectorAll('.pp-ecm')) { const x = R(m); if (x.height && (x.bottom > rc.bottom + 0.5 || x.top < rc.top - 0.5)) { ok(W.getComputedStyle(card).overflow.includes('clip') || W.getComputedStyle(card).overflow.includes('hidden'), 'una marca sale de la tarjeta: ' + json([x.top, x.bottom, rc.top, rc.bottom])); } }
      card.scrollTop = 200; ok(card.scrollTop === 0, 'la tarjeta se desliza (y con ella los botones)');
      ok(/(clip|hidden)/.test(W.getComputedStyle(card).overflow), 'lo que se sale de la tarjeta se ve');
      // dos notas largas, una que acaba en viñetas vacías y otra en «\n»: su texto mide lo mismo leyendo y escribiendo (su final guarda su
      // sitio al leer), así que, deslizada hasta abajo, pulsar para escribir no la mueve
      for (const fin of ['\n- \n- ', '\n']) {
        ppTecla('Escape'); ppTecla('Escape'); await espera(200);
        const LL = ['Larga']; for (let k = 1; k <= 40; k++) LL.push('- punto ' + k);
        const nc = await M.personal.tarea({ tipo: 'nota', txt: 'Larga' }); await M.personal._p.cambiar(nc.id, x => { x.txt = LL.join('\n') + fin; return x; }); await M.personal.render();   // as writing saves it: not trimmed
        igual((await M._in.idbGet('tareas', nc.id)).txt.slice(-fin.length), fin, 'la nota no se guarda con su final');
        ppRaton(q(`.pp-tareas [data-nid="${nc.id}"]`), 'click', 1); await espera(320);
        const cc = ppCard().querySelector('[data-pp="cn"]'); ok(cc.scrollHeight > cc.clientHeight + 50, 'la nota larga no se desliza');
        cc.scrollTop = cc.scrollHeight; await espera(40); const alto0 = cc.scrollHeight, y0 = cc.scrollTop;
        const ult = [...cc.querySelectorAll('.pp-el:not(.pp-ecola)')].pop(); ppRaton(ult, 'click', 1); await espera(150);
        const c2 = ppCard().querySelector('[data-pp="cn"]');
        ok(ppCard().classList.contains('ed') && Math.abs(c2.scrollHeight - alto0) < 2 && Math.abs(c2.scrollTop - y0) < 2, `una nota que acaba en ${json(fin)}: leyendo y escribiendo no mide lo mismo o se mueve: ` + json([alto0, c2.scrollHeight, y0, c2.scrollTop]));
      }
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      ppRaton(q(`.pp-tareas [data-nid="${n.id}"]`), 'click', 1); await espera(320); ppRaton(ppCard().querySelector('[data-pp="cn"] .pp-el'), 'click', 1); await espera(150);
      const cn3 = ppCard().querySelector('[data-pp="cn"]'); cn3.focus();
      // rehacer, con el campo enfocado: no hace nada (ni le quita el foco ni lo mueve); sin el foco, en YA7
      cn3.scrollTop = 300; await espera(20); const y1 = cn3.scrollTop;
      M.escritura.rehacer(cn3); ok(D.activeElement === cn3 && cn3.scrollTop === y1, 'rehacer quita el foco o el desplazamiento');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      // «Detalles» de una tarea sigue con su línea fina al escribir (D-213)
      const tk = await M.personal.tarea({ txt: 'Con detalles', fecha: '2026-10-03' }); await M.personal.render();
      ppRaton(q(`.pp-tk[data-tid="${tk.id}"] .pp-tt`), 'click', 1); await espera(80);
      const cd0 = ppCard().querySelector('.pp-cd'); ppRaton(cd0, 'click', 1); await espera(120);
      const cd = ppCard().querySelector('.pp-cd[contenteditable]'); ok(cd, '«Detalles» no se pone a escribir');
      ok(!cd.matches('.pp-card.nota .pp-cn') && /inset/.test((regla('#mesa .pp-card.ed .pp-cd:focus') || { style: {} }).style.boxShadow), '«Detalles» pierde su línea fina al escribir');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      // el nombre de un cliente ya no lleva «.pp-cn», que es solo de la nota
      await M.personal._p.hacer([{ id: 'ya6esp', despues: { id: 'ya6esp', tipo: 'esporadico', txt: 'Esporádico YA6', creada: '2026-10-14T09:00:00.000Z', at: new Date().toISOString() } }]); await M.personal.set({ plg: { tareas: true, clientes: false, avisos: true } }); M.personal._p.cvistaPoner('esporadicos'); await M.personal.render();   // al día a propósito: el de un mensual es de su tarjeta (D-768)
await hasta(() => q('.pp-clientes .tj-n'), 3000, 'su tarjeta'); igual(qa('.pp .pp-cn').length, 0, 'el nombre de un cliente lleva la clase de la nota');   // al día a propósito: desde D-786 el de un esporádico es de su tarjeta (.tj-n)
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('YA7', 'Arreglos de la revisión del lote 1 (D-451, D-453): «rehacer» rehace la caja sin mover lo que se desliza alrededor ni el propio campo; pulsar para escribir en los «Detalles» largos de una tarea o en el texto largo de una sesión, con su tarjeta u hoja deslizada, no la lleva arriba y el cursor cae donde se pulsa; «Detalles» que acaba en viñetas vacías no crece al escribir; un texto que solo es «2.» se lee vacío; la cuenta de casillas de una sesión no cuenta el «[]» vacío del final', async () => {
    await hasta(() => M.escritura && M.escritura.rehacer, 6000, 'escritura.js');
    // rehacer: sin foco, dentro de algo que se desliza
    { const caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:120px;overflow:auto;z-index:99999;background:#fff';
      caja.innerHTML = '<div style="height:400px"></div><div class="x" style="height:60px;overflow:auto;white-space:pre-wrap"></div><div style="height:400px"></div>';
      (q('#mesa') || D.body).append(caja); const el = caja.querySelector('.x'); el.textContent = Array.from({ length: 20 }, (_, i) => 'línea ' + i).join('\n');
      caja.scrollTop = caja.scrollHeight; el.scrollTop = 80; await espera(20);   // hasta abajo: sin su campo, la caja se recortaría
      const y0 = [caja.scrollTop, el.scrollTop]; let cambios = 0; const mo = new W.MutationObserver(l => { cambios += l.length; }); mo.observe(el, { attributes: true, attributeFilter: ['style'] });
      D.activeElement && D.activeElement.blur && D.activeElement.blur(); M.escritura.rehacer(el); await espera(20); mo.disconnect();
      const y1 = [caja.scrollTop, el.scrollTop]; caja.remove();
      igual(y1, y0, 'rehacer mueve lo que se desliza o el campo'); ok(cambios >= 2 && !el.style.display, 'rehacer no rehace la caja o la deja cambiada: ' + json([cambios, el.style.display])); }
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      const R = e => e.getBoundingClientRect(), lineaDel = el => { const s = W.getSelection(), rr = D.createRange(); rr.setStart(el, 0); rr.setEnd(s.anchorNode, s.anchorOffset); const i = rr.toString().length, t = el.textContent; return t.slice(t.lastIndexOf('\n', i - 1) + 1, t.indexOf('\n', i) < 0 ? undefined : t.indexOf('\n', i)); };
      const sc = el => { for (let x = el.parentElement; x; x = x.parentElement) if (x.scrollHeight > x.clientHeight + 20 && /auto|scroll/.test(W.getComputedStyle(x).overflowY)) return x; return null; };
      // «Detalles» largos, la tarjeta deslizada
      const DT = Array.from({ length: 80 }, (_, i) => `- Detalle número ${i}`).join('\n');
      const tk = await M.personal.tarea({ txt: 'Con muchos detalles', fecha: '2026-10-03' }); await M.personal._p.cambiar(tk.id, x => { x.detalles = DT; return x; }); await M.personal.render();
      ppRaton(q(`.pp-tk[data-tid="${tk.id}"] .pp-tt`), 'click', 1); await espera(320);
      const cd0 = ppCard().querySelector('.pp-cd'), s0 = sc(cd0); ok(s0, 'la tarjeta de los detalles largos no se desliza');
      s0.scrollTop = s0.scrollHeight; await espera(40); const t0 = s0.scrollTop;
      const l0 = [...cd0.querySelectorAll('.pp-el')].filter(e => R(e).top > R(s0).top + 40 && R(e).bottom < R(s0).bottom - 40).pop(), txt0 = l0.textContent.trim();
      ppRaton(l0, 'click', 1); await espera(150);
      const cd1 = ppCard().querySelector('.pp-cd[contenteditable]'); ok(cd1 && D.activeElement === cd1, '«Detalles» no se pone a escribir');
      ok(Math.abs(sc(cd1).scrollTop - t0) < 3, 'pulsar para escribir lleva la tarjeta arriba: ' + json([t0, sc(cd1).scrollTop]));
      ok(txt0.endsWith(lineaDel(cd1).replace(/^\s*-\s/, '').trim()), 'el cursor no cae en la línea pulsada: ' + json([txt0, lineaDel(cd1)]));
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      // «Detalles» que acaba en viñetas vacías: no crece al escribir; solo «2.»: se lee vacío
      const tk2 = await M.personal.tarea({ txt: 'Corta', fecha: '2026-10-03' }); await M.personal._p.cambiar(tk2.id, x => { x.detalles = 'Uno\n- dos\n- \n- '; return x; }); await M.personal.render();
      ppRaton(q(`.pp-tk[data-tid="${tk2.id}"] .pp-tt`), 'click', 1); await espera(320);
      const k0 = R(ppCard()); ppRaton(ppCard().querySelector('.pp-cd .pp-el'), 'click', 1); await espera(150);
      ok(ppCard().querySelector('.pp-cd[contenteditable]') && Math.abs(R(ppCard()).height - k0.height) < 1 && Math.abs(R(ppCard()).top - k0.top) < 1, '«Detalles» que acaba en viñetas vacías crece al escribir: ' + json([k0.height, R(ppCard()).height]));
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      const tk3 = await M.personal.tarea({ txt: 'Solo una marca', fecha: '2026-10-03' }); await M.personal._p.cambiar(tk3.id, x => { x.detalles = '2.'; return x; }); await M.personal.render();
      ppRaton(q(`.pp-tk[data-tid="${tk3.id}"] .pp-tt`), 'click', 1); await espera(320);
      const cd3 = ppCard().querySelector('.pp-cd'); ok(cd3.classList.contains('vacio') && cd3.textContent.trim() === 'Detalles', '«Detalles» que solo dice «2.» no se lee vacío: ' + json([cd3.className, cd3.textContent]));
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      // el texto largo de una sesión, la hoja deslizada; y su cuenta de casillas
      const r = await M.sesiones._test.crear({ txt: 'Sesión larga', clase: 'fotovideo' });
      await M.personal._p.cambiar(r.id, x => { const a = x.sesion.apartados.find(y => y.id === 'orden'); a.texto = Array.from({ length: 120 }, (_, i) => `${i + 1}. Paso de la sesión ${i}`).join('\n') + '\n[] Tarjetas\n[]'; return x; });
      await seAbrir(r.id); await espera(150);
      const tx0 = seQ('[data-campo="ap:orden"]'), s1 = sc(tx0); ok(s1, 'la hoja de la sesión larga no se desliza');
      ok(/0\/1/.test((tx0.closest('section, .pp-hj-ap') || seHoja()).textContent), 'la cuenta de casillas cuenta el «[]» vacío del final: ' + ((tx0.closest('section, .pp-hj-ap') || {}).textContent || '').slice(0, 60));
      s1.scrollTop = 1500; await espera(40); const t1 = s1.scrollTop;
      const l1 = [...tx0.querySelectorAll('.pp-el')].filter(e => R(e).top > R(s1).top + 60 && R(e).bottom < R(s1).bottom - 60)[0], txt1 = l1.textContent.trim();
      const rl = R(l1); for (const [ty, d] of [['click', 1], ['click', 2], ['dblclick', 2]]) l1.dispatchEvent(new W.MouseEvent(ty, { bubbles: true, cancelable: true, detail: d, clientX: rl.left + 60, clientY: rl.top + rl.height / 2 }));
      await espera(150);
      const tx1 = seQ('[data-campo="ap:orden"]'); ok(tx1.isContentEditable, 'el doble clic no escribe el texto de la sesión');
      ok(Math.abs(sc(tx1).scrollTop - t1) < 3, 'pulsar para escribir lleva la hoja de la sesión arriba: ' + json([t1, sc(tx1).scrollTop]));
      ok(txt1.endsWith(lineaDel(tx1).replace(/^\s*\d+\.\s/, '').trim()), 'en la sesión, el cursor no cae en la línea pulsada: ' + json([txt1, lineaDel(tx1)]));
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
    } finally { paginaCerrada(); await sinTareas(); }
  });

  // ---------- Mesa 6.0 · lote 3: iPhone y sesiones (YC) ----------
  const ycAviso = () => q('.toasts .toast[data-msg="pp-eliminada"]');
  const ycNoGet = (sv, n0) => sv.pedidos.slice(n0).filter(x => x.met !== 'GET' && !/\/rpc\/es_dueno$/.test(x.ruta)).map(x => x.met + ' ' + x.ruta.split('?')[0]);   // asking whose account it is only reads
  prueba('YC1', 'Una sesión eliminada en el Mac sale de su web cuando caduca su «Deshacer» (D-460): solo esa sesión, sin tocar nada más ni lo que el cliente comentó; con «Deshacer», nada; su mes queda al día si lo estaba y, si no, sigue por enviar; si falla, el aviso y el indicador dicen por qué', async () => {
    await tablero([pub(1)]); await sinTareas();
    for (const [id, txt, d] of [['ss-yc1a', 'Sesión YC1', 12], ['ss-yc1b', 'Otra YC1', 14], ['ss-yc1c', 'Tercera YC1', 16]]) await taSes(id, { txt, fecha: `${MES}-${d}`, hora: '10:00', clientes: [CLIENTE] });
    const q0 = M.cfg.quitarMs; M.cfg.quitarMs = 150;
    try {
      await M.personal._p.cargarTK();
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió'); M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar');
        igual(sv.db.sesiones.map(x => x.id).sort().join(), 'ss-yc1a,ss-yc1b,ss-yc1c', 'lo enviado');
        sv.db.comentarios_sesion.push({ id: 'yc1-k', cliente_id: CLIENTE, sesion: 'ss-yc1a', texto: 'Hola', autor_nombre: 'Ana', de_kevin: false, hora: new Date().toISOString(), resuelto: null });
        // «Deshacer» before its time: nothing goes
        ok(await M.personal.eliminar('ss-yc1a'), 'no se eliminó'); const b = ycAviso() && ycAviso().querySelector('button'); ok(b && b.textContent === 'Deshacer', 'sin «Deshacer»'); b.click();
        await hasta(async () => !!(await M._in.idbGet('tareas', 'ss-yc1a')), 3000, 'que vuelva'); await espera(400);
        igual(sv.db.sesiones.length, 3, '«Deshacer» la quitó de su web');
        // eliminated: only it goes, when its «Deshacer» runs out
        const n0 = sv.pedidos.length;
        ok(await M.personal.eliminar('ss-yc1a'), 'no se eliminó otra vez');
        igual(sv.db.sesiones.length, 3, 'se quitó antes de que caducara su «Deshacer»');
        await hasta(() => !sv.db.sesiones.some(x => x.id === 'ss-yc1a'), 4000, 'que salga de su web');
        igual(ycNoGet(sv, n0), ['DELETE /rest/v1/sesiones'], 'fue algo más que quitarla');
        ok(sv.db.comentarios_sesion.some(x => x.id === 'yc1-k'), 'se borró lo que comentó el cliente');
        M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'su mes no quedó al día');
        // with something else to send in its month: only it goes, and the month stays to send
        await M.personal._p.cambiar('ss-yc1c', x => { x.txt = 'Tercera YC1 cambiada'; return x; }); M.web._test.olvidar(); await M.web.repasar();
        ok(M.web.estado().cambios > 0, 'el cambio de la tercera no cuenta');
        ok(await M.personal.eliminar('ss-yc1b'), 'no se eliminó la otra');
        await hasta(() => !sv.db.sesiones.some(x => x.id === 'ss-yc1b'), 4000, 'que salga la otra');
        igual((sv.db.sesiones.find(x => x.id === 'ss-yc1c') || {}).nombre, 'Tercera YC1', 'tocó otra sesión de su web');
        M.web._test.olvidar(); await M.web.repasar(); ok(M.web.estado().cambios > 0, 'su mes quedó al día con otro cambio sin enviar');
        // it fails: the notice says why, the indicator too, and it stays in its web
        sv.fallar = true;
        ok(await M.personal.eliminar('ss-yc1c'), 'no se eliminó la tercera');
        const t = await hasta(() => [...W.document.querySelectorAll('#mesa .toasts .toast')].find(x => /No se pudo quitar/.test(x.textContent)), 4000, 'el aviso del fallo');
        ok(/No se pudo quitar de la web de Cliente de prueba: no se pudo leer su web\. Queda por enviar\./.test(t.textContent) && t.dataset.queda, 'el aviso: ' + t.textContent);
        sv.fallar = false; M.web._test.olvidar(); await M.web.repasar();
        const lin = M.web.avisos().web.map(h => h.replace(/<[^>]+>/g, '')).join(' | ');
        ok(/no se pudo quitar «Tercera YC1 cambiada»: no se pudo leer su web/.test(lin), 'el indicador no dice por qué: ' + lin);
        ok(sv.db.sesiones.some(x => x.id === 'ss-yc1c'), 'salió de su web aunque falló');
        // a whole send carries it and takes its why away (revisión en frío, B1)
        ok((await M.web.enviar()).ok, 'el envío entero'); ok(!sv.db.sesiones.some(x => x.id === 'ss-yc1c'), 'el envío entero no la quitó');
        await taSes('ss-yc1d', { txt: 'Cuarta YC1', fecha: `${MES}-18`, hora: '10:00', clientes: [CLIENTE] }); await M.personal._p.cargarTK(); M.web._test.olvidar(); await M.web.repasar();
        const lin2 = M.web.avisos().web.map(h => h.replace(/<[^>]+>/g, '')).join(' | ');
        ok(!/no se pudo quitar/.test(lin2) && /cambiaron desde el envío/.test(lin2), 'el indicador sigue con el porqué tras el envío entero: ' + lin2);
      });
    } finally { M.cfg.quitarMs = q0; M.web._test.QUITA.clear(); await sinTareas(); }
  });

  prueba('YC2', 'Eliminar una sesión o una reunión desde el iPhone, en el núcleo (D-460): con lo visto, lo mismo que «Eliminar sesión» del Mac (el registro fuera); dos veces, una; una tarea no, ni una sesión por el camino de las tareas; y su web la pierde al momento, solo ella, con su mes al día (la huella, con la Mesa cogida); sin web enviada, ninguna línea', async () => {
    const key = await tableroMovil(); await sinTareas();
    await taSes('ss-yc2a', { txt: 'Sesión YC2', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE] });
    await taSes('ss-yc2b', { txt: 'Reunión YC2', fecha: `${MES}-13`, hora: '18:00', clientes: [CLIENTE], clase: 'reunion' });
    const tk = await M.personal.tarea({ tipo: 'tarea', txt: 'Tarea YC2' });
    await M.personal._p.cargarTK();
    try {
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió'); M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar');
        await enMovilPagina(async () => {
          sv.enMarco(); wbSesion();
          const C = await nubeCara(key);
          try {
            igual(await M._in.movil.valor({ slot: 'ss-yc2a', campo: 'citaEliminar' }), { v: { existe: true } }, 'lo visto de una sesión');
            igual(await M._in.movil.valor({ slot: 'no-esta', campo: 'citaEliminar' }), { v: null }, 'lo visto de una que no está');
            igual((await xfAplica({ slot: tk.id, campo: 'citaEliminar', valor: {}, visto: { existe: true } })).error, 'solo una sesión o una reunión', 'una tarea por el camino de las sesiones');
            igual((await xfAplica({ slot: 'ss-yc2a', campo: 'tareaEliminar', valor: {}, visto: { existe: true } })).error, 'solo una tarea o una nota', 'una sesión por el camino de las tareas');
            ok(await M._in.idbGet('tareas', tk.id), 'se borró la tarea');
            await M._in.movil.mirar(key);   // a month of its client seen on the iPhone first (revisión en frío, A1: its boards then came back empty)
            const n0 = sv.pedidos.length;
            const r = await xfAplica({ slot: 'ss-yc2b', campo: 'citaEliminar', valor: {}, visto: { existe: true } });
            ok(r.ok && !r.ya && json(r.avisos) === json(['Reunión eliminada. Se quitó de la web de Cliente de prueba.']), 'lo que dice: ' + json(r));
            ok(!(await M._in.idbGet('tareas', 'ss-yc2b')), 'sigue en la Mesa');
            ok(!sv.db.sesiones.some(x => x.id === 'ss-yc2b') && sv.db.sesiones.some(x => x.id === 'ss-yc2a'), 'su web: ' + json(sv.db.sesiones.map(x => x.id)));
            igual(ycNoGet(sv, n0), ['DELETE /rest/v1/sesiones'], 'fue algo más que quitarla');
            const y = await xfAplica({ slot: 'ss-yc2b', campo: 'citaEliminar', valor: {}, visto: { existe: true } }); ok(y.ok && y.ya, 'dos veces no es una: ' + json(y));
            // a session whose web never had it: only «eliminada»
            await taSes('ss-yc2c', { txt: 'Sin web YC2', fecha: `${MES}-20`, clientes: [CLIENTE2] });
            const r2 = await xfAplica({ slot: 'ss-yc2c', campo: 'citaEliminar', valor: {}, visto: { existe: true } });
            ok(r2.ok && json(r2.avisos) === json(['Sesión eliminada.']), 'sin web: ' + json(r2));
          } finally { await C.fin(); }
        });
        sv.enMarco(); wbSesion(); await hasta(() => M.status().key === key, 6000, 'su tablero de vuelta');
        M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'en el Mac, su mes no quedó al día');
      });
    } finally { await sinTareas(); }
  });

  const ycColas = () => Object.fromEntries(['mesa-movil-ops', 'mesa-movil-ops2', 'mesa-movil-ops3', 'mesa-movil-ops4', 'mesa-movil-ops5'].map(k => [k, JSON.parse(W.localStorage.getItem(k) || '[]').map(o => o.campo)]));
  prueba('YC3', 'La cara del iPhone (D-460): al final de la página de una sesión, «Eliminar sesión» o «Eliminar reunión»; su pregunta dice qué es, su fecha, de qué web se quita (solo si la tiene) y «No se puede deshacer.»; «No, dejarla» no escribe; «Eliminar» va en su propia cola (mesa-movil-ops5), vuelve a donde estaba, ya sin ella, y dice lo que pasó; sin red, apagado', async () => {
    const key = await tableroMovil(); await sinTareas();
    await taSes('ss-yc3a', { txt: 'Sesión YC3', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE], clase: 'foto' });
    await taSes('ss-yc3b', { txt: 'Reunión YC3', fecha: `${MES}-13`, hora: '18:00', clientes: [CLIENTE], clase: 'reunion' });
    await M.personal._p.cargarTK();
    try {
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió');
        sv.db.sesiones = sv.db.sesiones.filter(x => x.id !== 'ss-yc3b');   // the meeting: its web doesn't have it
        await enMovilPagina(async () => {
          sv.enMarco(); wbSesion();
          const C = await nubeCara(key);
          try {
            await irMovil('#tareas', '#movil .titulo');
            await irMovil('#ses/ss-yc3a', '#movil [data-a="seselim"]'); await espera(300);   // what its web has, read when it opens
            const b = W.document.querySelector('#movil [data-a="seselim"]');
            igual(b.textContent, 'Eliminar sesión', 'el botón');
            igual([...W.document.querySelectorAll('#movil main button')].pop(), b, 'no va al final de su página');
            b.click(); let h = await hojaCara('.mv-conf', 'su pregunta');
            igual(h.querySelector('h2').textContent, '¿Eliminar «Sesión YC3»?', 'su título');
            igual(h.querySelector('.mv-conf-x').textContent, 'Sesión del jue 12 nov · 10:00. Se quita también de la web de Cliente de prueba. No se puede deshacer.', 'lo que dice');
            igual([...h.querySelectorAll('.botones button')].map(x => [x.textContent, x.className]), [['Eliminar', 'btn pri'], ['No, dejarla', 'btn sua']], 'sus botones');
            const col = v => { const x = W.document.createElement('i'); x.style.color = `var(${v})`; W.document.getElementById('movil').append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };
            igual(W.getComputedStyle(h.querySelector('[data-a2="si"]')).backgroundColor, col('--acc'), '«Eliminar» no va en terracota');   // revisión en frío, B5: compared with itself before
            h.querySelector('[data-a2="no"]').click(); await espera(450);
            ok(!W.document.querySelector('#movil .hoja.on'), '«No, dejarla» no la cerró');
            igual(json(ycColas()), json({ 'mesa-movil-ops': [], 'mesa-movil-ops2': [], 'mesa-movil-ops3': [], 'mesa-movil-ops4': [], 'mesa-movil-ops5': [] }), '«No, dejarla» apuntó algo');
            // a meeting its web doesn't have: no line about its web
            await irMovil('#ses/ss-yc3b', '#movil [data-a="seselim"]'); await espera(300);
            igual(W.document.querySelector('#movil [data-a="seselim"]').textContent, 'Eliminar reunión', 'el de una reunión');
            clicCara('#movil [data-a="seselim"]'); h = await hojaCara('.mv-conf', 'su pregunta');
            igual(h.querySelector('.mv-conf-x').textContent, 'Reunión del vie 13 nov · 18:00. No se puede deshacer.', 'una que su web no tiene');
            h.querySelector('[data-a2="no"]').click(); await espera(450);
            // without a connection, off
            W.dispatchEvent(new W.Event('offline')); await espera(200);
            ok(W.document.querySelector('#movil [data-a="seselim"]').disabled, 'sin red se puede eliminar');
            W.dispatchEvent(new W.Event('online')); await espera(200);
            // «Eliminar»: its own queue, back where it was, without it, and what happened
            await irMovil('#tareas', '#movil .titulo');
            await irMovil('#ses/ss-yc3a', '#movil [data-a="seselim"]'); await espera(150);
            clicCara('#movil [data-a="seselim"]'); h = await hojaCara('.mv-conf', 'su pregunta');
            C.corte.demora = 400;
            h.querySelector('[data-a2="si"]').click(); await espera(80);
            const cola = ycColas(); igual(json(cola), json({ 'mesa-movil-ops': [], 'mesa-movil-ops2': [], 'mesa-movil-ops3': [], 'mesa-movil-ops4': [], 'mesa-movil-ops5': ['citaEliminar'] }), 'la cola');
            await hasta(() => W.location.hash === '#tareas', 3000, 'que vuelva a Tareas');
            ok(!W.document.querySelector('#movil [data-id="ss-yc3a"]'), 'se ve en Tareas mientras se elimina');
            C.corte.demora = 0;
            await hasta(() => /Sesión eliminada/.test(avisoCara()), 15000, '«Sesión eliminada»');
            igual(avisoCara().replace(/Deshacer$/, ''), 'Sesión eliminada. Se quitó de la web de Cliente de prueba.', 'el aviso');
            ok(!(await M._in.idbGet('tareas', 'ss-yc3a')) && !sv.db.sesiones.some(x => x.id === 'ss-yc3a'), 'sigue en la Mesa o en su web');
            ok(!W.localStorage.getItem('mesa-movil-ops5'), 'quedó en la cola');
            ok(!/Deshacer/.test(avisoCara()), 'un «Deshacer» de más');
          } finally { W.dispatchEvent(new W.Event('online')); await C.fin(); }
        });
      });
    } finally { await sinTareas(); }
  });

  prueba('YC4', 'Cancelar una publicación (D-461): en el iPhone, el paso del motivo es su pregunta («¿Cancelar «X»?», su fecha, «Motivo (opcional)», «Sí, cancelar» en terracota y «No, dejarla», sin un toque más); de una Programada, la línea de dónde sigue programada (Zernio; de un reel, Edits), del núcleo; «No, dejarla» no escribe; y el aviso del Mac dice lo mismo al cancelar una Programada', async () => {
    const key = await tableroMovil();
    ok(!M.setEstado('r4', 'programado')[0].error, 'no se programó el reel'); await M.flush();
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          const pide = async id => { await irMovil(`#pub/${key}/${id}`, '#movil [data-a="estado"]'); clicCara('#movil [data-a="estado"]'); await hojaCara('.estado-op', 'la hoja del estado'); clicCara('#movil .hoja .estado-op[data-v="cancelado"]'); return hojaCara('.mv-conf', 'su pregunta'); };
          let h = await pide('r3');
          ok(/^¿Cancelar «.+»\?$/.test(h.querySelector('h2').textContent), 'su título: ' + h.querySelector('h2').textContent);
          ok(/^[A-ZÁÉÍÓÚ][a-záéíóú]{2} \d{1,2} [a-z]{3}/.test(h.querySelector('.mv-conf-x').textContent), 'su fecha: ' + h.querySelector('.mv-conf-x').textContent);
          igual(h.querySelector('[data-mot]').placeholder, 'Motivo (opcional)', 'el motivo');
          igual((h.querySelector('.mv-conf-z') || {}).textContent, 'Está programada en Zernio: cancelarla aquí no la quita de allí.', 'la línea de Zernio');
          igual([...h.querySelectorAll('.botones button')].map(x => [x.textContent, x.className]), [['Sí, cancelar', 'btn pri'], ['No, dejarla', 'btn sua']], 'sus botones');
          ok(!h.querySelector('.estado-op'), 'siguen los estados en su pregunta');
          ok(W.document.activeElement !== h.querySelector('[data-mot]'), 'abre el teclado sin tocar el motivo');
          h.querySelector('[data-a2="cancelar"]').click(); await espera(450);
          ok(!W.document.querySelector('#movil .hoja.on'), '«No, dejarla» no la cerró');
          igual(JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]').length, 0, '«No, dejarla» apuntó algo');
          h = await pide('r4'); igual((h.querySelector('.mv-conf-z') || {}).textContent, 'Está programada en Edits: cancelarla aquí no la quita de allí.', 'la de un reel');
          h.querySelector('[data-a2="cancelar"]').click(); await espera(450);
          h = await pide('r2'); ok(!h.querySelector('.mv-conf-z'), 'la línea en una que no está programada');
          h.querySelector('[data-mot]').value = 'Otra campaña';
          clicCara('#movil .hoja [data-a2="cancelarpub"]');
          await hasta(() => /Guardado/.test(avisoCara()), 15000, '«Guardado»');
          const e = (await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r2').estado;
          igual([e && e.v, e && e.motivo], ['cancelado', 'Otra campaña'], 'el estado guardado');
        } finally { await C.fin(); }
      });
      // the Mac: cancelling a Programada says it too
      await hasta(() => M.status().key === key, 6000, 'su tablero');
      M._in.openDetail('r3', 0);
      const sel = await hasta(() => q('.detail .essel'), 3000, 'el selector');
      sel.value = 'cancelado'; sel.dispatchEvent(new W.Event('change', { bubbles: true }));
      const t = await hasta(() => [...W.document.querySelectorAll('#mesa .toasts .toast')].find(x => /cancelada/.test(x.textContent)), 3000, 'el aviso');
      ok(/: sale del feed\. Está programada en Zernio: cancelarla aquí no la quita de allí\. «Reactivar» la devuelve\.$/.test(t.textContent), 'el aviso del Mac: ' + t.textContent);
    } finally { M._in.closeDetail(); }
  });

  prueba('YC5', 'Reprogramar desde el iPhone ya existía y sigue (punto 5 de «Mesa 6.0»): «Fecha y hora ›» abre su calendario y guarda en una sesión de cada tipo y en una reunión', async () => {
    const key = await tableroMovil(); await sinTareas();
    const T = ['foto', 'video', 'fotovideo', 'libre', 'reunion'];
    for (const c of T) await taSes('ss-yc5' + c, { txt: 'YC5 ' + c, fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE], clase: c });
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          for (const c of T) {
            await irMovil('#ses/ss-yc5' + c, '#movil [data-a="sesfecha"]');
            const b = W.document.querySelector('#movil [data-a="sesfecha"]'); ok(!b.disabled && /Fecha y hora/.test(b.textContent), 'sin «Fecha y hora» en ' + c);
            b.click(); const h = await hojaCara('.selcal', 'su calendario en ' + c); ok(h, 'sin calendario en ' + c);
            const vl = W.document.querySelector('#movil .velo[data-a="cerrarhoja"]'); ok(vl, 'sin velo'); vl.click(); await espera(400);
            ok((await xfAplica({ slot: 'ss-yc5' + c, campo: 'sesInicio', valor: { fecha: `${MES}-20`, hora: '11:30' }, visto: { fecha: `${MES}-12`, hora: '10:00' } })).ok, 'no se movió ' + c);
            const r = await M._in.idbGet('tareas', 'ss-yc5' + c); igual([r.fecha, r.hora], [`${MES}-20`, '11:30'], 'lo guardado de ' + c);
          }
        } finally { await C.fin(); }
      });
    } finally { await sinTareas(); }
  });

  prueba('YC6', 'El brief de una campaña en el iPhone (D-462): «N más · N respondidas» abre su hoja «Brief» con todas sus preguntas por grupos (los que tienen algo sin responder, primero y abiertos; los completos, plegados con su cuenta), cada una con su respuesta debajo o «Toca para responder»; responder abre su hoja y, al cerrarla, vuelve al brief donde estaba; es la lista de su reunión; al pie, «Abrir la reunión»', async () => {
    try {
      const { id, reu, key } = await mvCmp();
      await M.personal._p.cambiar(reu.id, x => { x.sesion.apartados.find(y => y.id === 'preguntas').grupos.push({ id: 'gyc6', nombre: 'Pistas', items: Array.from({ length: 9 }, (_, n) => ({ id: 'qyc6' + n, p: `¿Pregunta larga número ${n + 1} sobre las pistas y sus horarios de invierno?`, r: '', hecha: false })) }); return x; });
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#cmp/' + id, '#movil [data-a="cmpmas"][data-k="brief"]');
          const b = W.document.querySelector('#movil [data-a="cmpmas"][data-k="brief"]'); igual(mvTxt(b), '8 más · 1 respondida', 'el botón del brief');
          ok(!W.document.querySelector('#movil main [data-ir="ses/' + reu.id + '"]') || W.document.querySelector('#movil .mv-cf [data-ir="ses/' + reu.id + '"]'), 'el brief abre la reunión');
          b.click(); let h = await hojaCara('.mv-bfg', 'la hoja «Brief»');
          ok(h.dataset.cmpMas === 'brief' && /^Brief/.test(h.querySelector('h2').textContent), 'su título: ' + mvTxt(h.querySelector('h2')));
          igual([...h.querySelectorAll('.mv-bfg')].map(x => [mvTxt(x), x.getAttribute('aria-expanded')]), [['Inauguración 0 de 2', 'true'], ['Pistas 0 de 9', 'true'], ['Fechas 1 de 1', 'false']], 'sus grupos');
          igual([...h.querySelectorAll('[data-a="cmppq"]')].slice(0, 2).map(mvTxt), ['¿Quién corta la cinta? Toca para responder', '¿Hay premios? Toca para responder'], 'lo abierto');
          clicCara('#movil .hoja .mv-bfg[data-g="gmv1"]'); await espera(80); h = W.document.querySelector('#movil .hoja.on');
          igual(mvTxt(h.querySelector('[data-a="cmppq"][data-q="qmv1"]')), '¿Cuándo abrís? En febrero', 'una respondida, con su respuesta');
          { const tm = h.querySelector('[data-a="cmppq"][data-q="qmv1"] .tm'), cs = W.getComputedStyle(tm), col = v => { const x = W.document.createElement('i'); x.style.color = `var(${v})`; W.document.getElementById('movil').append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };
            ok(cs.color === col('--ink-2') && cs.whiteSpace !== 'nowrap', 'su respuesta, gris y en una línea como una vacía: ' + json([cs.color, cs.whiteSpace])); }   // revisión estética, 1
          ok(h.querySelector('[data-a="cmppqk"][data-q="qmv1"]').classList.contains('on'), 'su casilla');
          ok(h.querySelector('.mv-bfp [data-a="cmpir"][data-r="ses/' + reu.id + '"]') && mvTxt(h.querySelector('.mv-bfp')) === 'Abrir la reunión', 'al pie, «Abrir la reunión»');
          // answer one from it: its sheet goes over it, and the brief comes back where it was
          h.scrollTop = 120; const y0 = h.scrollTop; ok(y0 > 50, 'el brief no se desliza: ' + y0);
          sinAviso(); clicCara('#movil .hoja [data-a="cmppq"][data-q="qmv2"]'); const hq = await hojaCara('[data-sc]', 'la hoja de la respuesta');
          const i = hq.querySelector('[data-sc]'); if (i.isContentEditable) i.textContent = 'La alcaldesa'; else i.value = 'La alcaldesa'; i.dispatchEvent(new W.Event('input', { bubbles: true }));
          hq.querySelector('[data-sc-a="si"]').click();
          h = await hasta(() => { const x = W.document.querySelector('#movil .hoja[data-cmp-mas="brief"]'); return x && x !== hq && x; }, 3000, 'que vuelva el brief');
          ok(h.classList.contains('on') && W.document.querySelector('#movil .velo.on'), 'el brief vuelve entrando desde abajo, o sin su fondo');   // revisión estética, 5: already in its place
          await espera(200); ok(Math.abs(h.scrollTop - y0) < 3, 'el brief no vuelve donde estaba: ' + json([y0, h.scrollTop]));
          await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, 'guardar la respuesta');
          const pq = q0 => (async () => { const r = await M._in.idbGet('tareas', reu.id); return r.sesion.apartados.find(a => a.id === 'preguntas').grupos.flatMap(g => g.items).find(x => x.id === q0); })();
          const a2 = await pq('qmv2'); igual([a2.r, a2.hecha], ['La alcaldesa', true], 'la respuesta en su reunión');
          h = await hasta(() => { const x = W.document.querySelector('#movil .hoja.on[data-cmp-mas="brief"]'); return x && /La alcaldesa/.test(mvTxt(x)) && x; }, 4000, 'la respuesta en el brief');
          ok(Math.abs(h.scrollTop - y0) < 3, 'guardar la respuesta subió el brief: ' + json([y0, h.scrollTop]));   // the page drawn again under it (dibujar) never moves an open sheet
          // cancelling the answer's sheet brings the brief back too
          clicCara('#movil .hoja [data-a="cmppq"][data-q="qmv3"]'); const hq2 = await hojaCara('[data-sc]', 'la otra respuesta');
          hq2.querySelector('[data-sc-a="no"]').click();
          await hasta(() => { const x = W.document.querySelector('#movil .hoja.on[data-cmp-mas="brief"]'); return x && x !== hq2; }, 3000, 'que vuelva el brief sin guardar');
          // «Abrir la reunión»: the meeting, without the brief over it
          clicCara('#movil .hoja .mv-bfp [data-a="cmpir"]');
          await hasta(() => W.location.hash === '#ses/' + reu.id, 3000, 'la reunión'); await espera(400);
          ok(!W.document.querySelector('#movil .hoja.on'), 'el brief se quedó encima de la reunión');
        } finally { W.localStorage.removeItem('mesa-movil-ops2'); await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  prueba('YC7', 'Las acciones de una campaña en el iPhone (D-463): «Sí», «Ideas» y «Hechas» por separado, como en el Mac; una fila por acción, dos líneas como mucho; las primeras a la vista y «N más» abre todas; la casilla de una idea la pasa a «Sí» (su operación de siempre); «Hechas», plegadas con su cuenta; las descartadas no salen; nada de un párrafo con todas', async () => {
    try {
      const { id, key } = await mvCmp();
      const largo = 'Invitar a jugar en las pistas a gente con seguidores y nivel de pádel, con fotos y vídeos con ellos durante toda la tarde';
      const c00 = await xfCamp(id), rc = await M.campanas.cargar([{ ...c00, acciones: [{ id: 'a-1', txt: 'Torneo inaugural', estado: 'si', cuando: '6–7 feb' }, { id: 'a-2', txt: largo, estado: 'idea' }, { id: 'a-3', txt: 'Bono de diez', estado: 'idea' }, { id: 'a-4', txt: 'Concurso', estado: 'idea' }, { id: 'a-5', txt: 'Liga de empresas', estado: 'idea' }, { id: 'a-6', txt: 'Carta a los vecinos', estado: 'hecha' }, { id: 'a-7', txt: 'Patrocinio', estado: 'descartada' }] }]);
      const c0 = await xfCamp(id); ok(c0.acciones.some(a => a.id === 'a-5'), 'no se cargaron sus acciones: ' + json(rc));
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#cmp/' + id, '#movil [data-a="cmpasi"]');
          const sec = W.document.querySelector('#movil .mv-cacc');
          igual([...sec.querySelectorAll('.mv-ca')].map(x => [x.classList.contains('idea') ? 'idea' : 'si', (x.querySelector('[data-a="cmped"]') || {}).dataset.id]), [['si', 'a-1'], ['idea', 'a-2'], ['idea', 'a-3'], ['idea', 'a-4']], 'las filas a la vista');
          ok(/^Ideas · 4$/.test(mvTxt(sec.querySelector('.mv-cg'))), 'el grupo de las ideas: ' + mvTxt(sec.querySelector('.mv-cg')));
          igual(mvTxt(sec.querySelector('[data-a="cmpmas"][data-k="acciones"]')), '1 idea más', '«N más»');
          ok(!/·.*·.*·/.test(mvTxt(sec.querySelector('.mv-cg'))) && !sec.querySelector('.mv-cib'), 'las ideas, juntas en un párrafo');
          const t2 = sec.querySelector('[data-id="a-2"] .tt'), lh = parseFloat(W.getComputedStyle(t2).lineHeight) || 22; ok(t2.getBoundingClientRect().height <= lh * 2 + 2, 'más de dos líneas: ' + t2.getBoundingClientRect().height);
          const he = sec.querySelector('[data-a="cmphechas"]'); ok(he && mvTxt(he) === '1 hecha' && he.getAttribute('aria-expanded') === 'false' && !sec.querySelector('[data-id="a-6"]'), '«Hechas», plegadas: ' + mvTxt(he));
          ok(!W.document.querySelector('#movil [data-id="a-7"]'), 'una descartada sale');
          he.click(); await hasta(() => W.document.querySelector('#movil .mv-cacc [data-a="cmped"][data-id="a-6"]'), 3000, 'desplegar las hechas');
          // its sheet: all of them, the ideas with their circle
          clicCara('#movil [data-a="cmpmas"][data-k="acciones"]'); const h = await hojaCara('[data-a="cmpasi"]', 'la hoja de las acciones');
          ok(h.querySelector('[data-a="cmpasi"][data-id="a-5"]') && h.querySelector('[data-id="a-6"]') && !h.querySelector('[data-id="a-7"]'), 'la hoja no tiene todas');
          { const vl = W.document.querySelector('#movil .velo[data-a="cerrarhoja"]'); if (vl) vl.click(); await espera(400); }
          // its circle passes it to «Sí» (then all of them are in sight: no «N más»)
          sinAviso(); C.corte.demora = 300; clicCara('#movil .mv-cacc [data-a="cmpasi"][data-id="a-3"]'); await espera(40);
          igual(JSON.parse(W.localStorage.getItem('mesa-movil-ops4') || '[]').map(o => [o.campo, o.valor.id, o.valor.accion, json(o.valor.v), json(o.visto)]), [['cmpItem', 'a-3', 'cambiar', '{"estado":"si"}', '{"estado":"idea"}']], 'su operación');
          C.corte.demora = 0; await xfGuardado('pasarla a «Sí»');
          igual((await xfCamp(id)).acciones.find(x => x.id === 'a-3').estado, 'si', 'no pasó a «Sí»');
          await hasta(() => { const r = W.document.querySelector('#movil .mv-cacc [data-id="a-3"]'); return r && !r.closest('.idea'); }, 4000, 'que salga en «Sí»');
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  prueba('YC8', 'Una pregunta vacía se abre lista para escribir (D-464): en el iPhone, tocarla abre su hoja con el cursor en su respuesta en el mismo toque (iOS solo saca el teclado así) y ahí se queda; con respuesta, como hoy (el foco en su título), aunque no esté marcada; igual desde la página de una campaña y desde su hoja «Brief»', async () => {
    try {
      const { id, reu, key } = await mvCmp();
      await M.personal._p.cambiar(reu.id, x => { const a = x.sesion.apartados.find(y => y.id === 'preguntas'); a.grupos[1].items.push({ id: 'qyc8', p: '¿Hay música?', r: 'Un DJ', hecha: false }); return x; });
      // a toque as iOS gives it: the pointer down takes the focus off, then the click
      const toque = el => { el.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); if (W.document.activeElement && W.document.activeElement.blur) W.document.activeElement.blur(); el.click(); };
      const foco = () => { const a = W.document.activeElement; return a && a.matches && a.matches('#movil .hoja [data-sc]') ? 'respuesta' : a && a.matches && a.matches('#movil .hoja h2') ? 'titulo' : a ? a.tagName : 'nada'; };
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          // its meeting's page
          await irMovil('#ses/' + reu.id, '#movil .mv-sap-b');
          const ap = [...W.document.querySelectorAll('#movil [data-a="sesap"]')].find(x => /Preguntas/.test(x.textContent)); if (ap.getAttribute('aria-expanded') !== 'true') { ap.click(); await espera(150); }
          toque(W.document.querySelector('#movil [data-a="sespq"][data-q="qmv2"]'));
          igual(foco(), 'respuesta', 'una vacía, en el mismo toque');
          await espera(400); igual(foco(), 'respuesta', 'el cursor no se queda en la respuesta');
          const f = W.document.querySelector('#movil .hoja [data-sc]'); ok(f.isContentEditable && f.hasAttribute('data-foco'), 'su respuesta no se escribe');
          { const vl = W.document.querySelector('#movil .velo[data-a="cerrarhoja"]'); vl.click(); await espera(450); if (W.document.querySelector('#movil .hoja.on')) { vl.click(); await espera(450); } }
          ok(!W.document.querySelector('#movil .hoja.on'), 'no se cerró');
          toque(W.document.querySelector('#movil [data-a="sespq"][data-q="qyc8"]')); await espera(400);
          igual(foco(), 'titulo', 'una con respuesta, sin marcar, se abre como hoy');
          { const vl = W.document.querySelector('#movil .velo[data-a="cerrarhoja"]'); vl.click(); await espera(450); }
          // the campaign's page and its sheet «Brief»
          await irMovil('#cmp/' + id, '#movil [data-a="cmppq"][data-q="qmv3"]');
          toque(W.document.querySelector('#movil [data-a="cmppq"][data-q="qmv3"]')); igual(foco(), 'respuesta', 'desde la página de la campaña');
          { const vl = W.document.querySelector('#movil .velo[data-a="cerrarhoja"]'); vl.click(); await espera(450); }
          clicCara('#movil [data-a="cmpmas"][data-k="brief"]'); await hojaCara('.mv-bfg', 'la hoja «Brief»');
          toque(W.document.querySelector('#movil .hoja [data-a="cmppq"][data-q="qmv2"]')); igual(foco(), 'respuesta', 'desde su hoja «Brief»');
          await espera(300); igual(foco(), 'respuesta', 'desde el brief, el cursor se va');
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  prueba('YC9', 'El ojo (D-420) no quita una sesión que se acaba de eliminar mientras vive su «Deshacer» (revisión en frío, B3): en un esporádico, cambiar el ojo de uno de sus apartados y eliminarla antes de los 10 s del ojo no la borra de su web; «Deshacer» la deja como estaba; al caducar su «Deshacer», sí sale', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    const q0 = M.cfg.quitarMs; M.cfg.quitarMs = 600000;   // its «Deshacer» alive for the whole test
    try {
      await epListo();
      const { e, s1 } = await epCliente('yc9esp', 'Esporádico YC9', { sinCobro: true });
      await M.personal._p.cambiar(s1.id, x => { const a = x.sesion.apartados.find(y => y.tipo === 'texto') || x.sesion.apartados[0]; a.texto = 'Lo que se graba'; a.visible = true; x.sesion.visible = true; return x; });
      await epAbre(e.id);
      await conWeb(async sv => {
        wbSesion(); await espera(60); ok((await M.web.enviar()).ok, 'no se envió'); ok(sv.db.sesiones.some(x => x.id === s1.id), 'no llegó a su web: ' + json(sv.db.sesiones.map(x => x.id)));
        const antes = JSON.parse(JSON.stringify(await seRec(s1.id)));
        await M.personal._p.cambiar(s1.id, x => { const a = x.sesion.apartados.find(y => y.texto === 'Lo que se graba'); a.visible = false; return x; });
        M.web.ojo(s1.id, antes); await hasta(() => q('.toasts .toast[data-msg="web-ojo"]'), 3000, 'el aviso del ojo');
        ok(await M.personal.eliminar(s1.id), 'no se eliminó');
        await M.web._test.ojoYa();
        ok(sv.db.sesiones.some(x => x.id === s1.id), 'el ojo la quitó de su web con su «Deshacer» vivo');
        const b = ycAviso() && ycAviso().querySelector('button'); ok(b, 'sin «Deshacer»'); b.click();
        await hasta(async () => !!(await M._in.idbGet('tareas', s1.id)), 3000, 'que vuelva');
        ok(sv.db.sesiones.some(x => x.id === s1.id), '«Deshacer» la dejó fuera de su web');
        // eliminated again, and its «Deshacer» runs out: it goes
        M.cfg.quitarMs = 150; ok(await M.personal.eliminar(s1.id), 'no se eliminó otra vez');
        await hasta(() => !sv.db.sesiones.some(x => x.id === s1.id), 4000, 'que salga al caducar su «Deshacer»');
      });
    } finally { M.cfg.quitarMs = q0; M.web._test.QUITA.clear(); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('YC10', 'Mientras se elimina una sesión en el iPhone, tampoco sale en la «Agenda» de un esporádico (ni en su cuenta) ni en la hoja «Fechas» de su campaña (revisión en frío, B4)', async () => {
    try {
      const { id, s, key } = await mvCmp();
      const { e } = await epCliente('yc10esp', 'Esporádico YC10', { sinCobro: true });
      const sE = (await M._in.idbAll('tareas')).filter(t => t.tipo === 'sesion' && (t.clientes || []).includes(e.id));
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          // the sporadic's page, with all of its sessions being eliminated: no rows and its empty line
          ok(sE.length >= 2, 'el esporádico sin sesiones');
          W.localStorage.setItem('mesa-movil-ops5', JSON.stringify(sE.map((x, n) => ({ id: 'opyc10' + n, at: Date.now() + n, estado: 'nueva', slot: x.id, campo: 'citaEliminar', valor: {}, visto: { existe: true } }))));   // being eliminated (never applied here: nothing takes them)
          await irMovil('#esp/' + e.id, '#movil .titulo h1'); await espera(200);
          ok(!sE.some(t => W.document.querySelector(`#movil [data-ir="ses/${t.id}"]`)), 'una sesión que se elimina sigue en su agenda');
          ok(/Sin sesiones ni reuniones/.test(mvTxt(W.document.getElementById('movil'))), 'su agenda, sin filas y sin su línea de vacía');   // segunda ronda: its count counted them
          W.localStorage.removeItem('mesa-movil-ops5');
          // its campaign's sheet «Fechas»
          W.localStorage.setItem('mesa-movil-ops5', JSON.stringify([{ id: 'opyc10c', at: Date.now(), estado: 'nueva', slot: s.id, campo: 'citaEliminar', valor: {}, visto: { existe: true } }]));
          await irMovil('#cmp/' + id, '#movil [data-a="cmpmas"][data-k="fechas"], #movil .mv-cf'); await espera(200);
          ok(!W.document.querySelector(`#movil main [data-ir="ses/${s.id}"]`), 'sigue en sus fechas');
          const mf = W.document.querySelector('#movil [data-a="cmpmas"][data-k="fechas"]');
          ok(mf, 'sin «N más» en sus fechas'); mf.click(); const h = await hojaCara('.mv-cf', 'la hoja «Fechas»'); ok(!h.querySelector(`[data-r="ses/${s.id}"]`), 'sigue en la hoja «Fechas»');
        } finally { W.localStorage.removeItem('mesa-movil-ops5'); await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  // ---------- Mesa 6.0 · lote 5: avisos en el iPhone (YE) ----------
  const ye = s => `${CLIENTE}-${MES}` + (s ? '|' + s : '');
  prueba('YE1', 'Los avisos nacen apagados, con su «cuándo» de serie, y cada momento sale con la hora de Madrid, también la noche que cambia la hora (D-471)', async () => {
    await tablero([pub(1)]);
    const A = M.avisos.ajustes(), iso = t => new Date(t).toISOString();
    ok(Object.values(A.auto).every(v => v === false), 'un automático encendido de serie: ' + json(A.auto));
    ok(Object.values(A.tipos).every(t => t.on === false), 'un tipo encendido de serie');
    igual(M.avisos.texto(A.tipos.ses.cuando), 'El día antes, a las 18:00 · 30 min antes', 'el de las sesiones');
    igual([M.avisos.texto([]), M.avisos.texto(['1s', { n: 2, u: 'd', h: '18:00' }])], ['Ninguno', '1 semana antes · 2 días antes, a las 18:00'], 'los textos');
    igual(M.avisos.momentos(M._in.madridISO('2027-03-28', '10:00'), ['1d', '1h', { n: 2, u: 'd', h: '18:00' }]).map(iso), ['2027-03-27T09:00:00.000Z', '2027-03-28T07:00:00.000Z', '2027-03-26T17:00:00.000Z'], 'el domingo que cambia la hora');
    igual(M.avisos.momentos('2026-12-12', ['1h']).map(iso), ['2026-12-12T07:00:00.000Z'], 'sin hora, a las 09:00');
    igual(M.avisos.momentos(M._in.madridISO('2027-03-31', '10:00'), ['1m']).map(iso), ['2027-02-28T09:00:00.000Z'], 'un mes antes de un 31');
  });
  prueba('YE2', 'La lista de avisos: solo lo encendido o con su propio aviso, nunca lo pasado, lo hecho ni lo cancelado; «Ninguno» gana a su tipo y el reel avisa a su hora (D-471)', async () => {
    await tablero([pub(1, 'Foto', 10), pub(2, 'Reel', 11)]); await sinTareas();
    relojEn('2026-11-05T09:00:00+01:00');
    try {
      await taSes('ss-ye2', { txt: 'Sesión YE2', fecha: '2026-11-20', hora: '10:00', clientes: [CLIENTE] });
      const t0 = '2026-11-01T09:00:00.000Z';
      await M._in.idbPut('tareas', 'tkye2', { id: 'tkye2', tipo: 'tarea', txt: 'Tarea YE2', fecha: '2026-11-21', creada: t0, at: t0 });
      let L = await M.avisos.lista();
      igual(L.avisos.length, 0, 'con todo apagado'); igual(L.pubs.map(p => p.id).sort(), ['r1', 'r2'], 'las publicaciones de estos días');
      ok(L.pubs.every(p => /^[0-9a-f]{16}$/.test(p.pid)) && /^[0-9a-f]{64}$/.test(L.huella), 'su pid o su huella');
      ok((await M.avisos.tipo('ses', { on: true })).ok, 'no se encendió');
      L = await M.avisos.lista();
      igual(L.avisos.map(a => a.tipo + ' ' + a.t), ['ses 2026-11-19T17:00:00.000Z', 'ses 2026-11-20T08:30:00.000Z'], 'las sesiones');
      igual([L.avisos[0].titulo, L.avisos[0].cuerpo, L.avisos[0].abrir], ['Mañana 10:00 · Sesión YE2', NOMBRE, 'ses/ss-ye2'], 'su aviso');
      ok((await M.avisos.cosa('tar|ss-ye2', [])).ok, 'sin «Ninguno»'); igual((await M.avisos.lista()).avisos.length, 0, '«Ninguno» no gana');
      ok((await M.avisos.cosa('tar|ss-ye2', null)).ok, 'sin volver'); igual((await M.avisos.lista()).avisos.length, 2, 'como su tipo otra vez');
      ok((await M.avisos.tipo('tar', { on: true })).ok, 'no se encendieron las tareas');
      ok((await M.avisos.lista()).avisos.some(a => a.k === 'tar|tkye2|2026-11-21T07:00:00.000Z'), 'la tarea sin hora, a las 08:00');
      await M._in.idbPut('tareas', 'tkye2', { id: 'tkye2', tipo: 'tarea', txt: 'Tarea YE2', fecha: '2026-11-21', hecha: '2026-11-05T08:00:00.000Z', creada: t0, at: t0 });
      ok(!(await M.avisos.lista()).avisos.some(a => a.k.startsWith('tar|tkye2|')), 'una tarea hecha avisa');
      // a post with its own aviso; cancelled, none; the reel at its hour
      ok((await M.avisos.cosa(`pub|${ye()}|r1`, ['1h'])).ok, 'sin su aviso');
      ok((await M.avisos.lista()).avisos.some(a => a.k === `pub|${ye()}|r1|2026-11-10T10:00:00.000Z`), 'el de la publicación');
      M.setEstado('r1', 'cancelado'); ok(!(await M.avisos.lista()).avisos.some(a => a.tipo === 'pub'), 'una cancelada avisa');
      ok((await M.avisos.auto('reel', true)).ok, 'no se encendió el reel');
      ok((await M.avisos.lista()).avisos.some(a => a.tipo === 'reel' && a.t === '2026-11-11T11:00:00.000Z' && a.abrir === `pub/${ye()}/r2`), 'el reel a su hora');
      relojEn('2026-11-25T09:00:00+01:00'); igual((await M.avisos.lista()).avisos.length, 0, 'algo ya pasado');
    } finally { relojVuelve(); await sinTareas(); await M._test.avBorrarTodo(); }
  });
  prueba('YE3', 'Los avisos viajan (D-471; archivo v31): exportar lleva lo encendido, el aviso propio de cada cosa y su lápida; importar lo trae y lo de aquí más nuevo gana; un v30 se importa y uno roto no', async () => {
    await tablero([pub(1)]); await M._test.avBorrarTodo();
    try {
      ok((await M.avisos.tipo('tar', { on: true, cuando: ['3h'] })).ok, 'no se encendió');
      ok((await M.avisos.cosa(`pub|${ye()}|r1`, ['1d'])).ok, 'sin su aviso');
      ok((await M.avisos.cosa(`pub|${ye()}|r2`, ['1h'])).ok && (await M.avisos.cosa(`pub|${ye()}|r2`, null)).ok, 'sin lápida');
      await M.flush();
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      igual((d.avisos || []).map(r => r.id).sort(), ['ajustes', `c|pub|${ye()}|r1`, `c|pub|${ye()}|r2`], 'lo que viaja');
      await M._test.avBorrarTodo(); igual(M.avisos.ajustes().tipos.tar.on, false, 'no se vació');
      const im = await M.importData(d, { confirm: false }); ok(im && !im.error, 'no se importa: ' + json(im));
      igual([M.avisos.ajustes().tipos.tar, M.avisos.propio(`pub|${ye()}|r1`), M.avisos.propio(`pub|${ye()}|r2`)], [{ on: true, cuando: ['3h'] }, ['1d'], null], 'lo importado');
      ok((await M.avisos.cosa(`pub|${ye()}|r1`, ['1s'])).ok, 'no se cambió');
      ok(!(await M.importData(d, { confirm: false })).error, 'no se importa otra vez');
      igual(M.avisos.propio(`pub|${ye()}|r1`), ['1s'], 'el archivo viejo pisó lo de aquí');
      const v30 = { ...d, v: 30 }; delete v30.avisos; ok(!(await M.importData(v30, { confirm: false })).error, 'un v30 no se importa');
      const ir = await M.importData({ ...d, avisos: [{ id: 'c|pub|x|y', ref: 'pub|x|y', cuando: ['2h'], at: new Date().toISOString() }] }, { confirm: false });
      ok(ir && ir.error && /dañado/.test(ir.error), 'un aviso roto se importa: ' + json(ir));
    } finally { await M._test.avBorrarTodo(); }
  });
  prueba('YE4', 'Si Zernio dice que falló, una Programada no pasa sola a Publicada: queda vencida con su porqué; si ya había pasado sola, vuelve a vencida; la marcada a mano no se toca; un fallo de antes de volver a programarla no cuenta (D-472)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    try {
      M._test.zfDevueltasBorrar();   // twice in a row, the same (segunda ronda, M4)
      relojEn('2026-11-03T09:00:00+01:00');
      for (const id of ['r1', 'r2', 'r3']) M.setEstado(id, 'programado');
      const fallo = (id, programada, hora) => ({ mesa: ye(id), evento: 'post.failed', categoria: 'auth_expired', programada, hora });
      M._test.zfPoner([fallo('r1', '2026-11-03T11:00:00.000Z', '2026-11-03T11:00:40.000Z')]);
      relojEn('2026-11-03T13:00:00+01:00'); await M._test.vencRevisar(false);
      igual(M.board().slots.find(s => s.id === 'r1').estado.v, 'programado', 'pasó a Publicada aunque falló');
      const v1 = M._in.vencidas().find(v => v.id === 'r1'); ok(v1, 'no está entre las vencidas');
      igual(v1.zernio, 'Zernio: no se publicó · la cuenta pidió volver a conectarse', 'su porqué');
      M._in.openDetail('r1', 0); const zr = await hasta(() => q('.detail .pe-zer'), 3000, 'su porqué en la ventana');
      igual(W.getComputedStyle(zr).color, colorVar('--red'), 'su porqué en la ventana no va en rojo (lo pisaba .phead p)'); M._in.closeDetail();
      // r2 passes on its own; then Zernio says it failed: back to vencida
      relojEn('2026-11-04T13:00:00+01:00'); await M._test.vencRevisar(false);
      const r2 = () => M.board().slots.find(s => s.id === 'r2');
      igual([r2().estado.v, r2().estado.sola], ['publicado', true], 'no pasó sola');
      M._test.zfPoner([fallo('r1', '2026-11-03T11:00:00.000Z', '2026-11-03T11:00:40.000Z'), fallo('r2', '2026-11-04T11:00:00.000Z', '2026-11-04T11:01:00.000Z'), fallo('r3', '2026-11-05T11:00:00.000Z', '2026-11-05T11:01:00.000Z')]);
      await M._test.vencRevisar(false);
      igual(r2().estado.v, 'programado', 'no volvió a vencida'); ok(M._in.vencidas().some(v => v.id === 'r2' && /Zernio/.test(v.zernio)), 'sin su porqué');
      // r3 marked by hand as Publicada: stays
      relojEn('2026-11-05T13:00:00+01:00'); M.setEstado('r3', 'publicado'); await M._test.vencRevisar(false);
      igual(M.board().slots.find(s => s.id === 'r3').estado.v, 'publicado', 'se tocó la marcada a mano');
      // programmed again after the failure: the failure no longer counts
      relojEn('2026-11-03T12:30:00+01:00'); M.setEstado('r1', 'programado');
      igual(M.avisos.fallo(ye(), 'r1'), null, 'el fallo de antes sigue contando');
    } finally { relojVuelve(); M._test.zfPoner([]); M._test.zfDevueltasBorrar(); }
  });
  prueba('YE5', 'La web del cliente: una Programada que Zernio dice que falló vuelve sola a «Aprobada» en su web (solo su estado, D-473); sin fallo, como siempre', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 12), pub(2, 'Foto', 13)]);
      await porAprobar(['r1', 'r2'], 'ye5');
      for (const id of ['r1', 'r2']) { M.setEstado(id, 'aprobado'); M.setEstado(id, 'programado'); }
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió'); M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar');
        const de = async id => { const k = await xePid(id); return sv.db.publicaciones.find(x => x.pid === k); };
        igual([(await de('r1')).estado, (await de('r2')).estado], ['programada', 'programada'], 'lo enviado');
        M._test.zfPoner([{ mesa: ye('r1'), evento: 'post.failed', categoria: 'user_content', programada: '2026-11-12T11:00:00.000Z', hora: '2026-11-12T11:00:30.000Z' }]);
        const n0 = sv.pedidos.length; M.web._test.olvidar(); await M.web.repasar();
        await hasta(async () => (await de('r1')).estado === 'aprobada', 4000, 'que vuelva a «Aprobada» en su web');
        igual((await de('r2')).estado, 'programada', 'se tocó la otra');
        ok(sv.pedidos.slice(n0).filter(x => x.met === 'PATCH').length === 1, 'fue algo más que su estado');
      });
    } finally { relojVuelve(); M._test.zfPoner([]); }
  });

  prueba('YE30', 'La fila «Aviso» del Mac (D-475): en la página de una sesión, su chip dice su valor; el globo le pone su propio aviso (varias opciones y «Personalizado») y lo devuelve a «Como las sesiones»', async () => {
    await tablero([pub(1, 'Foto', 20)]); await sinTareas(); await M._test.avBorrarTodo();
    await hasta(() => M.avisosUI, 8000, 'avisos.js'); await hasta(() => M.sesiones && M.sesiones._test, 8000, 'sesiones.js');   // async too: first in a run, not yet there
    try {
      await taSes('ss-ye30', { txt: 'Sesión YE30', fecha: '2026-11-25', hora: '10:00', clientes: [CLIENTE] });
      ok((await M.avisos.tipo('ses', { on: true })).ok, 'no se encendió');
      ok(await M.personal.abrirSesion('ss-ye30'), 'no se abrió la sesión');
      const chip = await hasta(() => q('.av-fila[data-av-ref="tar|ss-ye30"]'), 3000, 'su chip');
      igual(chip.querySelector('.av-v').textContent, 'El día antes, 18:00 +1', 'su valor, corto (revisión estética, M3)');
      igual(chip.title, 'Aviso: Como las sesiones · El día antes, a las 18:00 · 30 min antes', 'el entero, en su title');
      // its host's chip look, whatever loads first (M4): the radius of the chips beside it
      const otro = q('.pp-hj-meta .pp-hj-chip:not(.av-fila)'); ok(otro, 'sin otro chip');
      igual(W.getComputedStyle(chip).borderTopLeftRadius, W.getComputedStyle(otro).borderTopLeftRadius, 'su radio no es el de sus vecinos');
      igual(W.getComputedStyle(chip).backgroundColor, W.getComputedStyle(otro).backgroundColor, 'su fondo no es el de sus vecinos');
      chip.click(); await hasta(() => q('.av-pop'), 2000, 'el globo');
      q('.av-pop [data-av-modo="propio"]').click(); q('.av-pop [data-av-op="1d"]').click(); q('.av-pop [data-av-op="pz"]').click();
      ok(/Mar 24 nov · 10:00/.test(q('.av-pop [data-av-op="1d"]').textContent), 'cuándo llega: ' + q('.av-pop [data-av-op="1d"]').textContent);
      q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre');
      igual(M.avisos.propio('tar|ss-ye30'), ['1d', { n: 2, u: 'd', h: '18:00' }], 'lo guardado');
      await hasta(() => q('.av-fila[data-av-ref="tar|ss-ye30"] .av-v').textContent === '1 día antes +1', 2000, 'el chip al día');
      igual(q('.av-fila[data-av-ref="tar|ss-ye30"]').title, 'Aviso: 1 día antes · 2 días antes, a las 18:00', 'su title al día');
      q('.av-fila[data-av-ref="tar|ss-ye30"]').click(); await hasta(() => q('.av-pop'), 2000, 'el globo otra vez');
      q('.av-pop [data-av-modo="tipo"]').click(); q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre otra vez');
      igual(M.avisos.propio('tar|ss-ye30'), null, 'no volvió a como su tipo');
    } finally { if (M.avisosUI) M.avisosUI.cerrar(); if (M.personal._p.cerrarCard) M.personal._p.cerrarCard(); await sinTareas(); await M._test.avBorrarTodo(); }
  });
  prueba('YE31', 'La fila «Aviso» del Mac (D-475): en la tarjeta de una tarea su chip abre el globo sin ponerla a escribir y Esc lo cierra; en la ventana de una publicación, bajo su fecha, y no en una publicada', async () => {
    await tablero([pub(1, 'Foto', 20), pub(2, 'Foto', 21)]); await sinTareas(); await M._test.avBorrarTodo();
    await hasta(() => M.avisosUI, 8000, 'avisos.js');
    try {
      const t = await M.personal.tarea({ txt: 'Tarea YE31', tipo: 'tarea', fecha: '2026-11-24', hora: '09:30' }); ok(t && t.id, 'sin tarea');
      await M.personal._p.cargarTK(); M.personal._p.abrirCard(t.id);
      const chip = await hasta(() => q(`.pp-card .av-fila[data-av-ref="tar|${t.id}"]`), 3000, 'su chip');
      chip.click(); await hasta(() => q('.av-pop'), 2000, 'el globo');
      ok(!q('.pp-card.ed'), 'la tarjeta se puso a escribir');
      W.document.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await hasta(() => !q('.av-pop'), 2000, 'Esc no lo cierra');
      ok(q('.pp-card'), 'Esc cerró también la tarjeta');
      if (M.personal._p.cerrarCard) M.personal._p.cerrarCard();
      M._in.openDetail('r1', 0); const f = await hasta(() => q('.detail .av-fila[data-av-ref]'), 3000, 'su fila en la ventana');
      igual(f.dataset.avRef, `pub|${CLIENTE}-${MES}|r1`, 'su ref');
      M.setEstado('r2', 'publicado'); M._in.openDetail('r2', 0); await espera(200);
      ok(!q('.detail .av-fila[data-av-ref]'), 'una publicada lleva su fila');
    } finally { if (M.avisosUI) M.avisosUI.cerrar(); await sinTareas(); await M._test.avBorrarTodo(); }
  });

  // ---------- Mesa 6.0 · lote 5: los avisos en la cara del iPhone (YE10–YE22; D-474, D-475) ----------
  const YE_COLAS = ['mesa-movil-ops', 'mesa-movil-ops2', 'mesa-movil-ops3', 'mesa-movil-ops4', 'mesa-movil-ops5', 'mesa-movil-ops6', 'mesa-movil-ops11', 'mesa-movil-ops12', 'mesa-movil-ops13', 'mesa-movil-ops14'];   // la undécima, la de las casillas (D-646); la duodécima, la del cobro en efectivo (D-735); la decimotercera, la de la entrega de una sesión (D-785); la decimocuarta, la de los clientes, la hora y crear una tarea (D-837)
  const yeColas = () => Object.fromEntries(YE_COLAS.map(k => [k, JSON.parse(W.localStorage.getItem(k) || '[]').map(o => o.campo)]));
  const yeVacias = extra => Object.fromEntries(YE_COLAS.map(k => [k, (extra || {})[k] || []]));
  const yeOps6 = () => JSON.parse(W.localStorage.getItem('mesa-movil-ops6') || '[]');
  const yeOps11 = () => JSON.parse(W.localStorage.getItem('mesa-movil-ops11') || '[]');
  const yeFin = async () => { try { W.localStorage.removeItem('mesa-movil-ops6'); W.localStorage.removeItem('mesa-movil-ops11'); } catch (e) { /* */ } if (M._in.NUBE && M._in.NUBE.activa) M._in.NUBE.activa = false; await M._test.avBorrarTodo(); M._test.zfPoner([]); };
  const yeMarcadas = h => [...h.querySelectorAll('.mv-av-g1 [role="checkbox"][aria-checked="true"]')].map(mvTxt);
  const yeGuardado = async que => { await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, que); };

  prueba('YE10', '«Avisos» desde «Ajustes», por lo que son (D-474, D-522; al día a propósito con D-646): «‹ Ajustes» vuelve; una fila por cosa con su resumen y su página, y «Este iPhone» abajo; todo empieza apagado; cada página con sus casillas (un button con role="checkbox") y, la de un tipo, su «cuándo» del núcleo; «‹ Avisos» vuelve; sin window.pushManager, la línea de «no se puede»; mirar no escribe', async () => {
    await tableroMovil(); await M._test.avBorrarTodo();
    try {
      await enMovilPagina(async () => {
        ok(!W.pushManager, 'este navegador tiene window.pushManager: la prueba no vale');
        await irMovil('#hoy', '#movil .cifras');
        const g = await hasta(() => W.document.querySelector('#movil header .top-r [data-ir="ajustes"]'), 4000, 'el engranaje');
        const esc0 = contarEscrituras();
        g.click();
        const b = await hasta(() => W.document.querySelector('#movil .mv-aj [data-aj="avisos"]'), 6000, 'la fila «Avisos»');
        const r = b.getBoundingClientRect(); ok(r.width >= 44 && r.height >= 44, 'la fila de ' + Math.round(r.width) + '×' + Math.round(r.height));
        b.click();
        await hasta(() => W.location.hash === '#avisos' && W.document.querySelector('#movil .mv-av-s'), 6000, 'la pantalla «Avisos»'); await espera(250);
        let main = W.document.querySelector('#movil main');
        igual(mvTxt(main.querySelector('.titulo')), 'Avisos Todo empieza apagado: marca lo que quieras recibir.', 'su cabecera');
        igual(mvTxt(W.document.querySelector('#movil header [data-a="atras"]')), 'Ajustes', '«‹ Ajustes»');
        const filas = [...main.querySelectorAll('[data-ir^="avisos/"]')];
        igual(filas.map(x => [x.dataset.ir, mvTxt(x)]), [['avisos/pub', 'Publicaciones Apagado'], ['avisos/his', 'Historias Apagado'], ['avisos/tar', 'Tareas Apagado'], ['avisos/ses', 'Sesiones y reuniones Apagado'], ['avisos/ent', 'Entregas Apagado'], ['avisos/cmp', 'Campañas Apagado'], ['avisos/fac', 'Facturas Apagado'], ['avisos/cli', 'Clientes Apagado'], ['avisos/mesa', 'La Mesa Apagado']], 'una fila por cosa');
        ok(filas.every(x => x.tagName === 'BUTTON' && x.getBoundingClientRect().height >= 44), 'una fila que no es un botón de 44 px');
        igual([...main.querySelectorAll('.sec-h h2')].map(mvTxt), ['Este iPhone'], 'sus apartados');
        const secs = [...main.querySelectorAll('.mv-av-s')]; ok(secs.length === 2 && secs[0].contains(filas[0]) && secs[1].querySelector('.mv-av-no'), '«Este iPhone», abajo');
        igual(mvTxt(main.querySelector('.mv-av-no')), 'Solo desde el icono de la pantalla de inicio, con iOS 18.4 o posterior.', 'la línea de «no se puede»');
        ok(!main.querySelector('[data-a="avap"]'), 'el interruptor sin poder');
        ok(!main.querySelector('[data-a="avprobar"]'), '«Probar aviso» donde no podrá funcionar nunca (revisión estética, B4)');
        igual(mvTxt(main.querySelector('.mv-av-s:last-of-type ~ .solo-mac')), 'Cada cosa puede llevar su propio aviso en su fila «Aviso».', 'la línea de abajo');
        // cada página: su título, sus apartados y sus casillas, todas apagadas; la de un tipo, su «cuándo» de serie
        const PAG = [
          ['pub', 'Publicaciones Fotos, carruseles y reels', ['Mientras falte programarla', 'Cuando ya está programada', 'Reels, que publicas a mano', 'Resumen'], [['pfalta', 'Falta programar 2 días antes y 2 h antes'], ['ppub', 'Al publicarse Lo confirma Zernio'], ['fallo', 'Si no se publica o sale a medias Lo dice Zernio'], ['reel', 'A su hora «Reel para publicar»'], ['resumen', 'Lo publicado hoy A las 21:00']], [], 'Un reel cuenta como programado cuando lo marcas tú; hasta entonces recibe los mismos «Falta programar».'],
          ['his', 'Historias Las mismas reglas que las publicaciones', ['Mientras falte programarla', 'Cuando ya está programada'], [['hfalta', 'Falta programar 2 días antes y 2 h antes'], ['hpub', 'Al publicarse Lo confirma Zernio'], ['hfallo', 'Si no se publica o sale a medias Lo dice Zernio']], []],
          ['tar', 'Tareas La que no tiene hora cuenta a las 09:00.', [], [['tar', 'Antes o a su hora']], ['Antes o a su hora 1 h antes']],
          ['ses', 'Sesiones y reuniones', [], [['ses', 'Antes de que empiece']], ['Antes de que empiece El día antes, a las 18:00 · 30 min antes']],
          ['ent', 'Entregas Su día cuenta a las 09:00.', [], [['ent', 'Antes de su día']], ['Antes de su día 1 día antes']],
          ['cmp', 'Campañas Cada fecha cuenta a las 09:00.', [], [['cmp', 'Antes de cada fecha']], ['Antes de cada fecha 1 día antes']],
          ['fac', 'Facturas Su día cuenta a las 09:00.', [], [['cob', 'Antes de que venza'], ['reneg', 'Acuerdo por renegociar 30 y 7 días antes, a las 09:00']], ['Antes de que venza 1 día antes']],
          ['cli', 'Clientes Lo que hacen en su web', [], [['cliente', 'Cuando aprueban, piden cambios o comentan']], []],
          ['mesa', 'La Mesa', [], [['laliga', 'Bloqueo de LaLiga Lo mira el servidor cada 30 min'], ['caduca', 'Algo caduca 14 y 3 días antes, y la copia del mes']], []],
        ];
        for (const [k, tit, aps, cas, cus, pie] of PAG) {
          W.document.querySelector(`#movil [data-ir="avisos/${k}"]`).click();
          await hasta(() => W.location.hash === '#avisos/' + k && mvTxt(W.document.querySelector('#movil main .titulo')) === tit, 6000, 'la página ' + k + ': ' + mvTxt(W.document.querySelector('#movil main .titulo'))); await espera(120);
          main = W.document.querySelector('#movil main');
          igual(mvTxt(W.document.querySelector('#movil header [data-a="atras"]')), 'Avisos', k + ': «‹ Avisos»');
          igual([...main.querySelectorAll('.sec-h h2')].map(mvTxt), aps, k + ': sus apartados');
          const bs = [...main.querySelectorAll('[data-a="avaj"]')];
          igual(bs.map(x => [x.dataset.k, mvTxt(x) || x.getAttribute('aria-label')]), cas, k + ': sus casillas');
          ok(bs.every(x => x.tagName === 'BUTTON' && x.getAttribute('role') === 'checkbox' && x.getAttribute('aria-checked') === 'false'), k + ': una casilla encendida de serie o que no es un button con role="checkbox"');
          igual([...main.querySelectorAll('[data-a="avcuando"]')].map(mvTxt), cus, k + ': su «cuándo»');
          igual(mvTxt(main.querySelector('.solo-mac')), pie || '', k + ': su pie');
          W.document.querySelector('#movil header [data-a="atras"]').click();
          await hasta(() => W.location.hash === '#avisos' && W.document.querySelector('#movil [data-ir="avisos/pub"]'), 6000, k + ': de vuelta a «Avisos»');
        }
        await espera(300);
        igual(esc0.total, 0, 'mirar «Avisos» escribió: ' + esc0.de.join(', '));
        igual(json(yeColas()), json(yeVacias()), 'mirar «Avisos» apuntó algo');
        W.document.querySelector('#movil header [data-a="atras"]').click();
        await hasta(() => W.location.hash === '#ajustes' && W.document.querySelector('#movil .mv-aj [data-aj="avisos"]'), 6000, 'de vuelta a «Ajustes»');
        W.document.querySelector('#movil header [data-a="atras"]').click();
        await hasta(() => W.location.hash === '#hoy' && W.document.querySelector('#movil .cifras'), 6000, 'de vuelta a Hoy');
      });
    } finally { await yeFin(); }
  });
  prueba('YE11', 'Una casilla de «Avisos» es una operación en su propia cola (D-646, al día a propósito: era D-474): avAjuste en mesa-movil-ops11, que una 5.07 no lee, también la de un tipo; nada más se escribe; sin nube espera en «sin subir» con su texto, con el «cuándo» de un tipo (que sigue en la sexta) y el de una cosa', async () => {
    await tableroMovil(); await M._test.avBorrarTodo();
    try {
      await enMovilPagina(async () => {
        await irMovil('#avisos/pub', '#movil [data-a="avaj"][data-k="pfalta"]');
        const esc0 = contarEscrituras();
        W.document.querySelector('#movil [data-a="avaj"][data-k="pfalta"]').click(); await espera(150);
        igual(json(yeColas()), json(yeVacias({ 'mesa-movil-ops11': ['avAjuste'] })), 'la cola');
        igual(yeOps11().map(o => [o.campo, o.slot, o.valor, o.visto, o.estado]), [['avAjuste', 'pfalta', { on: true }, { on: false }, 'quedo']], 'la operación');
        await irMovil('#avisos/fac', '#movil [data-a="avaj"][data-k="cob"]');
        W.document.querySelector('#movil [data-a="avaj"][data-k="cob"]').click(); await espera(150);
        igual(yeOps11().map(o => [o.slot, o.valor, o.visto]), [['pfalta', { on: true }, { on: false }], ['cob', { on: true }, { on: false }]], 'la de un tipo, también en la undécima');
        igual(yeOps6(), [], 'algo en la sexta');
        igual(esc0.total, 0, 'una casilla escribió en la Mesa sin cogerla: ' + esc0.de.join(', '));
        igual([M.avisos.ajustes().auto.pfalta, M.avisos.ajustes().tipos.cob.on], [false, false], 'se encendió sin la Mesa');
        // «sin subir» las dice, con el «cuándo» de un tipo y el de una cosa
        W.localStorage.setItem('mesa-movil-ops6', JSON.stringify([{ id: 'opye11b', at: Date.now() + 1, estado: 'quedo', slot: 'ses', campo: 'avisoTipo', valor: { cuando: ['3h'] }, visto: M.avisos.ajustes().tipos.ses, nombre: 'Sesiones y reuniones' }]));
        await M.movil._C.sinsubir(); const h = await hojaCara('.campo', '«sin subir»');
        igual([...h.querySelectorAll('.grupo .campo .v')].map(mvTxt), ['Avisos · Falta programar · publicaciones Encendido', 'Avisos · Facturas Encendido', 'Avisos · Sesiones y reuniones 3 h antes'], 'lo que dice «sin subir»');
        h.querySelector('[data-a2="cancelar"]').click(); await espera(400);
      });
    } finally { await yeFin(); }
  });
  prueba('YE12', 'Con la nube, una casilla se aplica (D-474; al día a propósito con D-646): se ve al momento, marcada y con su aro; el núcleo la escribe con la Mesa cogida y la cola se vacía; su fila de «Avisos» lo resume; un tipo encendido conserva su «cuándo»; otra vez, se apaga', async () => {
    const key = await tableroMovil(); await M._test.avBorrarTodo();
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          await irMovil('#avisos/pub', '#movil [data-a="avaj"][data-k="pfalta"]'); sinAviso();
          C.corte.demora = 300;
          W.document.querySelector('#movil [data-a="avaj"][data-k="pfalta"]').click(); await espera(60);
          igual(yeOps11().map(o => [o.campo, o.slot, o.valor, o.visto]), [['avAjuste', 'pfalta', { on: true }, { on: false }]], 'la operación en su cola');
          const b = W.document.querySelector('#movil [data-a="avaj"][data-k="pfalta"]');
          ok(b.getAttribute('aria-checked') === 'true' && b.disabled && b.getAttribute('aria-busy') === 'true', 'no se ve al momento con su aro');
          C.corte.demora = 0; await yeGuardado('«Guardado»');
          igual(M.avisos.ajustes().auto.pfalta, true, 'lo guardado');
          igual((await M._in.idbGet('avisos', 'ajustes')).auto.pfalta, true, 'en IndexedDB');
          ok(!W.localStorage.getItem('mesa-movil-ops11'), 'la cola no se vació');
          await hasta(() => W.document.querySelector('#movil [data-a="avaj"][data-k="pfalta"]').getAttribute('aria-checked') === 'true' && !W.document.querySelector('#movil [data-a="avaj"][data-k="pfalta"]').disabled, 4000, 'la casilla tras guardar');
          sinAviso(); await espera(200);
          W.document.querySelector('#movil [data-a="avaj"][data-k="reel"]').click(); await yeGuardado('el reel');
          igual(M.avisos.ajustes().auto.reel, true, 'el reel');
          W.document.querySelector('#movil header [data-a="atras"]').click();
          await hasta(() => mvTxt(W.document.querySelector('#movil [data-ir="avisos/pub"]')) === 'Publicaciones Falta programar · reels a su hora', 6000, 'su fila: ' + mvTxt(W.document.querySelector('#movil [data-ir="avisos/pub"]')));
          sinAviso(); await espera(200);
          await irMovil('#avisos/ses', '#movil [data-a="avaj"][data-k="ses"]');
          W.document.querySelector('#movil [data-a="avaj"][data-k="ses"]').click(); await yeGuardado('las sesiones');
          igual(M.avisos.ajustes().tipos.ses, { on: true, cuando: [{ n: 1, u: 'd', h: '18:00' }, { n: 30, u: 'm' }] }, 'un tipo, con su «cuándo»');
          sinAviso(); await espera(200);
          W.document.querySelector('#movil [data-a="avaj"][data-k="ses"]').click(); await yeGuardado('apagar las sesiones');
          igual(M.avisos.ajustes().tipos.ses.on, false, 'no se apagaron');
          igual(W.document.querySelector('#movil [data-a="avaj"][data-k="ses"]').getAttribute('aria-checked'), 'false', 'la casilla apagada');
        } finally { await C.fin(); }
      });
    } finally { await yeFin(); }
  });
  prueba('YE13', 'El «cuándo» de un tipo (D-474; con las tareas, en su página, desde D-645 y D-646): su flecha abre las suyas, varias a la vez, con las de ahora marcadas; sin ninguna, o con «Personalizado» sin número, lo dice y no apunta nada; «Personalizado» con su número y su unidad (con días, su hora); «Listo» es su operación y la fila dice lo nuevo, sin encenderlo', async () => {
    const key = await tableroMovil(); await M._test.avBorrarTodo();
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          await irMovil('#avisos/tar', '#movil [data-a="avcuando"][data-k="tar"]'); sinAviso();
          W.document.querySelector('#movil [data-a="avcuando"][data-k="tar"]').click();
          let h = await hojaCara('.mv-av-g1', 'la hoja del «cuándo»');
          igual(mvTxt(h.querySelector('h2')), 'Tareas', 'su título');
          igual([...h.querySelectorAll('.mv-av-g1 [role="checkbox"]')].map(x => [mvTxt(x), x.getAttribute('aria-checked')]), [['A su hora', 'false'], ['1 h antes', 'true'], ['3 h antes', 'false'], ['1 día antes', 'false'], ['1 semana antes', 'false'], ['1 mes antes', 'false'], ['Personalizado', 'false']], 'las suyas');   // al día a propósito (D-856): en las tareas, también a su hora
          h.querySelector('[data-av-f="1h"]').click(); await espera(40);
          h.querySelector('[data-av-a="listo"]').click(); await espera(60);
          igual(mvTxt(W.document.querySelector('#movil .hoja .mv-av-err')), 'Marca al menos uno: para no recibir ninguno, quita su casilla en «Avisos».', 'sin ninguna');
          h = W.document.querySelector('#movil .hoja');
          h.querySelector('[data-av-f="3h"]').click(); await espera(40);
          h.querySelector('[data-av-pz]').click(); await espera(60);
          const n = h.querySelector('[data-av-n]'); ok(n && n.value === '2' && n.getAttribute('inputmode') === 'numeric' && parseFloat(W.getComputedStyle(n).fontSize) >= 16, 'su número');
          igual(mvTxt(h.querySelector('.mv-av-pz')), 'días antes, a las 18:00', 'de serie: 2 días antes, a las 18:00');
          xfEscribe(n, ''); h.querySelector('[data-av-a="listo"]').click(); await espera(60);
          igual(mvTxt(W.document.querySelector('#movil .hoja .mv-av-err')), 'Pon un número del 1 al 999 en «Personalizado».', 'sin número');
          ok(!W.localStorage.getItem('mesa-movil-ops6'), 'se apuntó algo con un error');
          h = W.document.querySelector('#movil .hoja');
          xfEscribe(h.querySelector('[data-av-n]'), '2x'); igual(h.querySelector('[data-av-n]').value, '2', 'el número admite letras');
          h.querySelector('[data-av-ab="u"]').click(); await espera(40);
          igual([...h.querySelectorAll('[data-av-u]')].map(mvTxt), ['Minutos', 'Horas', 'Días', 'Semanas'], 'las unidades');
          h.querySelector('[data-av-u="h"]').click(); await espera(40);
          ok(!h.querySelector('[data-av-ab="h"]'), 'en horas, una hora');
          igual(mvTxt(h.querySelector('.mv-av-pz')), 'horas antes', 'en horas');
          C.corte.demora = 300;
          h.querySelector('[data-av-a="listo"]').click(); await espera(60);
          igual(yeOps6().map(o => [o.campo, o.slot, o.valor, o.visto]), [['avisoTipo', 'tar', { cuando: ['3h', { n: 2, u: 'h' }] }, { on: false, cuando: ['1h'] }]], 'la operación');
          const f = W.document.querySelector('#movil [data-a="avcuando"][data-k="tar"]'); ok(f.disabled && f.getAttribute('aria-busy') === 'true' && /3 h antes · 2 h antes/.test(mvTxt(f)), 'no se ve al momento: ' + mvTxt(f));
          C.corte.demora = 0; await yeGuardado('«Guardado»');
          igual(M.avisos.ajustes().tipos.tar, { on: false, cuando: ['3h', { n: 2, u: 'h' }] }, 'lo guardado');
          await hasta(() => mvTxt(W.document.querySelector('#movil [data-a="avcuando"][data-k="tar"]')) === 'Antes o a su hora 3 h antes · 2 h antes', 4000, 'la fila con lo nuevo');
          igual(W.document.querySelector('#movil [data-a="avaj"][data-k="tar"]').getAttribute('aria-checked'), 'false', 'se encendió');
        } finally { await C.fin(); }
      });
    } finally { await yeFin(); }
  });

  prueba('YE14', 'La fila «Aviso» de una sesión (D-475): bajo «Fecha y hora»; «Como las sesiones · apagado»; su hoja: «Como las sesiones» o «Su propio aviso» (con lo de las sesiones para empezar), cada marcada dice cuándo llega en la hora de Madrid; «Listo» es su operación (avisoCosa) y la fila lo dice; sin nada marcado, «Ninguno»; de vuelta a «Como las sesiones», sin el suyo', async () => {
    const key = await tableroMovil(); await sinTareas(); await M._test.avBorrarTodo();
    await taSes('ss-ye14', { txt: 'Sesión YE14', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE], clase: 'foto' });
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-05T09:00:00+01:00'); await M.movil.releer();
          await irMovil('#tareas', '#movil .titulo');
          await irMovil('#ses/ss-ye14', '#movil [data-a="avcosa"]'); await espera(150);
          igual([...W.document.querySelectorAll('#movil main .grupo .campo .k')].map(mvTxt).slice(0, 3), ['Fecha y hora', 'Aviso', 'Cliente'], 'su sitio');
          const fila = () => W.document.querySelector('#movil [data-a="avcosa"]');
          igual(mvTxt(fila().querySelector('.v')), 'Apagado Como las sesiones', 'apagado, en dos niveles (revisión estética, M2)');
          igual(fila().getAttribute('aria-label').replace(/\u00a0/g, ' '), 'Aviso: Como las sesiones · apagado', 'su texto entero, en su nombre');
          const abre = async () => { sinAviso(); await espera(150); fila().click(); return hojaCara('[data-av-m]', 'su hoja'); };
          let h = await abre();
          igual(mvTxt(h.querySelector('.ex')), 'Sesión YE14 · jue 12 nov · 10:00', 'lo que es');
          igual([...h.querySelectorAll('[data-av-m]')].map(x => [x.dataset.avM, x.getAttribute('role'), x.getAttribute('aria-checked'), mvTxt(x)]), [['tipo', 'radio', 'true', 'Como las sesiones Ahora, apagado'], ['propio', 'radio', 'false', 'Su propio aviso']], 'sus dos');
          ok(!h.querySelector('.mv-av-g1'), 'el «cuándo» sin su propio aviso');
          await hasta(() => h.classList.contains('on'), 1500, 'la hoja abierta'); h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(h).length, 1500, 'su propio aviso, dibujado');   // a sheet takes taps once open: WebKit opens it later than Chrome
          igual(yeMarcadas(h), ['El día antes, a las 18:00 Mié 11 nov · 18:00', '30 min antes Jue 12 nov · 09:30'], 'lo de las sesiones, con cuándo llega');
          h.querySelector('[data-av-f="1d"]').click(); await espera(40);
          igual(yeMarcadas(h)[0], '1 día antes Mié 11 nov · 10:00', '1 día antes, con cuándo llega');
          // nothing marked: «Ninguno»
          for (const s of ['[data-av-f="1d"]', '[data-av-o="0"]', '[data-av-o="1"]']) { h.querySelector(s).click(); await espera(30); }
          igual(yeMarcadas(h), [], 'quedó algo marcado');
          C.corte.demora = 300;
          h.querySelector('[data-av-a="listo"]').click(); await espera(60);
          igual(json(yeColas()), json(yeVacias({ 'mesa-movil-ops6': ['avisoCosa'] })), 'la cola');
          igual(yeOps6().map(o => [o.slot, o.valor, o.visto]), [['tar|ss-ye14', { cuando: [] }, { cuando: null }]], 'la operación');
          ok(fila().disabled && fila().getAttribute('aria-busy') === 'true' && mvTxt(fila().querySelector('.v')) === 'Ninguno Su propio aviso', 'no se ve al momento: ' + mvTxt(fila()));
          C.corte.demora = 0; await yeGuardado('«Ninguno»');
          igual(M.avisos.propio('tar|ss-ye14'), [], 'lo guardado');
          await hasta(() => !fila().disabled && mvTxt(fila().querySelector('.v')) === 'Ninguno Su propio aviso', 4000, '«Ninguno» en la fila');
          // its own: 1 day before
          h = await abre(); igual(h.querySelector('[data-av-m="propio"]').getAttribute('aria-checked'), 'true', 'con «Ninguno», no es su propio aviso');
          h.querySelector('[data-av-f="1d"]').click(); await espera(40);
          h.querySelector('[data-av-a="listo"]').click(); await yeGuardado('«1 día antes»');
          igual(M.avisos.propio('tar|ss-ye14'), ['1d'], 'lo suyo');
          await hasta(() => mvTxt(fila().querySelector('.v')) === '1 día antes Su propio aviso', 4000, 'la fila con lo suyo');
          // back to «Como las sesiones»
          h = await abre(); h.querySelector('[data-av-m="tipo"]').click(); await espera(40);
          ok(!h.querySelector('.mv-av-g1'), 'el «cuándo» se queda');
          h.querySelector('[data-av-a="listo"]').click(); await yeGuardado('«Como las sesiones»');
          igual(M.avisos.propio('tar|ss-ye14'), null, 'sigue con el suyo');
          await hasta(() => mvTxt(fila().querySelector('.v')) === 'Apagado Como las sesiones', 4000, 'la fila de vuelta');
          // «Listo» without a change: nothing queued
          h = await abre(); h.querySelector('[data-av-a="listo"]').click(); await espera(200);
          ok(!W.localStorage.getItem('mesa-movil-ops6') && !W.document.querySelector('#movil .hoja.on'), '«Listo» sin cambios apuntó algo o no cerró');
        } finally { await C.fin(); }
      });
    } finally { await sinTareas(); await yeFin(); }
  });

  prueba('YE15', 'La fila «Aviso» de una publicación (D-475; al día a propósito con D-645 y D-646): bajo «Fecha y hora»; «Como las publicaciones» dice lo que le llegaría a esa (sin programar, «Falta programar»; programada, «Al publicarse» o «Apagado»); su propio aviso empieza vacío y cada uno dice cuándo llega desde su fecha; una Publicada y una cancelada no la llevan', async () => {
    const key = await tableroMovil(); await M._test.avBorrarTodo();
    ok((await M.avisos.ajuste('pfalta', true)).ok && (await M.avisos.ajuste('ppub', true)).ok, 'no se encendieron');
    M.setEstado('r2', 'publicado'); M.setEstado('r4', 'cancelado'); await M.flush();
    try {
      await enMovilPagina(async () => {
        relojEn('2026-11-01T10:00:00+01:00'); await M.movil.releer();
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="avcosa"]'); await espera(150);
        igual([...W.document.querySelectorAll('#movil main .grupo .campo .k')].map(mvTxt).slice(0, 3), ['Fecha y hora', 'Aviso', 'Estado'], 'su sitio');
        igual(mvTxt(W.document.querySelector('#movil [data-a="avcosa"] .v')), 'Falta programar Como las publicaciones', 'sin programar, corto');
        W.document.querySelector('#movil [data-a="avcosa"]').click(); const h = await hojaCara('[data-av-m]', 'su hoja');
        igual(mvTxt(h.querySelector('[data-av-m="tipo"]')), 'Como las publicaciones Ahora: falta programar, 2 días y 2 h antes', 'lo de su tipo');
        await hasta(() => h.classList.contains('on'), 1500, 'la hoja abierta'); h.querySelector('[data-av-m="propio"]').click(); await hasta(() => h.querySelector('[data-av-f="1h"]'), 1500, 'su propio aviso, dibujado');   // a sheet takes taps once open: WebKit opens it later than Chrome
        igual(yeMarcadas(h), [], 'empieza vacío');
        h.querySelector('[data-av-f="1h"]').click(); h.querySelector('[data-av-f="1d"]').click(); await espera(60);
        igual(yeMarcadas(h), ['1 h antes Mar 3 nov · 11:00', '1 día antes Mañana 12:00'], 'cada uno con cuándo llega');
        W.document.querySelectorAll('#movil .hoja,#movil .velo').forEach(x => x.remove());
        // programada (r3): «Al publicarse»
        await irMovil(`#pub/${key}/r3`, '#movil [data-a="avcosa"]'); await espera(150);
        igual(mvTxt(W.document.querySelector('#movil [data-a="avcosa"] .v')), 'Al publicarse Como las publicaciones', 'programada');
        for (const id of ['r2', 'r4']) { await irMovil(`#pub/${key}/${id}`, '#movil [data-a="estado"]'); await espera(100); ok(!W.document.querySelector('#movil [data-a="avcosa"]'), `${id} lleva «Aviso»`); }
      });
    } finally { await yeFin(); }
  });

  prueba('YE16', 'Lo que dijo Zernio, en el iPhone (D-472): en Hoy, una Programada que falló dice «no se publicó» (o «salió a medias») donde diría «vencida», en «Se ha pasado»; en su página, el porqué bajo «Su hora ya pasó sin publicarse.»; Hoy se lee otra vez cuando el núcleo avisa (mesa-avisos), y al leer Hoy y al entrar en una publicación se le pide al núcleo', async () => {
    const key = await tableroMovil();
    M._test.setSlot('r3', { estado: { ...slot('r3').estado, tarde: true } }); await M.flush();   // vencida también para Hoy (personal.js no mira aún lo que dijo Zernio: informe del lote 5)
    try {
      await enMovilPagina(async () => {
        let n = 0; const lf = M.avisos.leerFallos; M.avisos.leerFallos = () => { n++; return lf(); };
        try {
          relojEn('2026-11-06T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#clientes', '#movil .titulo'); const n0 = n;
          await irMovil('#hoy', '#movil .cifras'); await espera(200);
          ok(n > n0, 'Hoy no le pidió al núcleo lo que dijo Zernio');
          const fila = () => W.document.querySelector(`#movil .fila[data-ir="pub/${key}/r3"]`);
          ok(fila() && /· vencida$/.test(mvTxt(fila())), 'sin fallo, no dice «vencida»: ' + mvTxt(fila()));
          const fallo = evento => ({ mesa: key + '|r3', evento, categoria: 'auth_expired', programada: '2026-11-05T11:00:00.000Z', hora: '2026-11-05T11:00:40.000Z' });
          M._test.zfPoner([fallo('post.failed')]); W.document.dispatchEvent(new W.CustomEvent('mesa-avisos'));
          await hasta(() => fila() && /no se publicó/.test(mvTxt(fila())), 4000, '«no se publicó» en Hoy');
          ok(!/vencida/.test(mvTxt(fila())) && fila().closest('.sec').querySelector('.sec-h.roja'), 'no está en «Se ha pasado» o sigue «vencida»: ' + mvTxt(fila()));
          igual(W.getComputedStyle(fila().querySelector('.t2 .roja')).color, W.getComputedStyle(fila().closest('.sec').querySelector('.sec-h h2')).color, 'no va en rojo');
          M._test.zfPoner([fallo('post.partial')]); W.document.dispatchEvent(new W.CustomEvent('mesa-avisos'));
          await hasta(() => fila() && /salió a medias/.test(mvTxt(fila())), 4000, '«salió a medias» en Hoy');
          const n1 = n;
          await irMovil(`#pub/${key}/r3`, '#movil .pub-h'); await espera(200);
          ok(n > n1, 'entrar en la publicación no le pidió al núcleo lo que dijo Zernio');
          const z = W.document.querySelector('#movil .aviso.rojo .mv-av-zr');
          igual(mvTxt(z), 'Zernio: salió a medias · la cuenta pidió volver a conectarse', 'el porqué');
          igual(mvTxt(z.closest('.aviso')), 'Su hora ya pasó sin publicarse. Zernio: salió a medias · la cuenta pidió volver a conectarse', 'bajo «Su hora ya pasó…»');
          M._test.zfPoner([]); W.document.dispatchEvent(new W.CustomEvent('mesa-avisos')); await espera(300);
          ok(!W.document.querySelector('#movil .mv-av-zr'), 'sin fallo, sigue el porqué');
        } finally { M.avisos.leerFallos = lf; M._test.zfPoner([]); }
      });
    } finally { await yeFin(); }
  });

  prueba('YE17', 'Este iPhone (D-474): la clave se pide al entrar, nunca en el toque, y sin ella el interruptor está apagado; al tocarlo, encender (o apagar) es lo primero que espera el toque; «Probar aviso», solo suscrito, dice lo que pasó; con el permiso denegado, su línea; si la clave falla, lo dice', async () => {
    await tableroMovil(); await M._test.avBorrarTodo();
    try {
      await enMovilPagina(async () => {
        const A0 = M.avisos.aparato, log = [];
        let est = { puede: true, permiso: 'default', suscrito: false }, claveR = null, claveMal = false;
        Object.defineProperty(W.navigator, 'standalone', { value: true, configurable: true });
        M.avisos.aparato = {
          estado: async () => { log.push('estado'); return { ...est }; },
          clave: () => { log.push('clave'); return claveMal ? Promise.resolve({ error: 'sin clave' }) : new Promise(r => { claveR = r; }); },
          encender: () => { log.push('encender'); return new Promise(r => setTimeout(() => { est = { ...est, suscrito: true }; r({ ok: true }); }, 80)); },
          apagar: async () => { log.push('apagar'); est = { ...est, suscrito: false }; return { ok: true }; },
          probar: async () => { log.push('probar'); return { ok: true }; } };
        try {
          await irMovil('#avisos', '#movil .mv-av-s'); await espera(150);
          ok(log.includes('clave'), 'la clave no se pidió al entrar: ' + log.join(','));
          const sw = () => W.document.querySelector('#movil [data-a="avap"]');
          ok(sw() && sw().getAttribute('role') === 'switch' && sw().getAttribute('aria-checked') === 'false' && sw().disabled, 'sin la clave, el interruptor no está apagado');
          igual(mvTxt(sw()), 'Recibir avisos aquí', 'su texto');
          ok(W.document.querySelector('#movil [data-a="avprobar"]').disabled, '«Probar aviso» sin aparato');
          claveR({ ok: true }); await hasta(() => sw() && !sw().disabled, 3000, 'el interruptor con la clave');
          log.length = 0; sinAviso();
          sw().click();
          igual(log, ['encender'], 'encender no es lo primero que espera el toque');
          await hasta(() => /recibirá los avisos/.test(avisoCara()), 4000, '«… recibirá los avisos»');
          await hasta(() => sw() && sw().getAttribute('aria-checked') === 'true' && !sw().disabled, 3000, 'encendido');
          const pr = W.document.querySelector('#movil [data-a="avprobar"]'); ok(!pr.disabled, '«Probar aviso» apagado, suscrito');
          sinAviso(); pr.click(); await hasta(() => /Aviso de prueba enviado/.test(avisoCara()), 3000, 'lo que pasó al probar');
          ok(log.includes('probar'), 'no se probó');
          sinAviso(); await espera(200); log.length = 0; sw().click(); igual(log, ['apagar'], 'apagar');
          await hasta(() => /ya no recibe avisos/.test(avisoCara()), 3000, '«… ya no recibe avisos»');
          // the permission denied: its line instead of the switch
          est = { puede: true, permiso: 'denied', suscrito: false };
          await irMovil('#hoy', '#movil .cifras'); await irMovil('#avisos', '#movil .mv-av-s'); await espera(150);
          ok(!sw(), 'el interruptor con el permiso denegado');
          igual(mvTxt(W.document.querySelector('#movil .mv-av-no')), 'Sin permiso: actívalo en los Ajustes del iPhone › Notificaciones › Mesa.', 'su línea');
          // the key failed: says it
          est = { puede: true, permiso: 'default', suscrito: false }; claveMal = true;
          await irMovil('#hoy', '#movil .cifras'); await irMovil('#avisos', '#movil .mv-av-s'); await espera(200);
          ok(sw() && sw().disabled, 'sin clave, el interruptor se puede tocar');
          igual(mvTxt(W.document.querySelector('#movil .mv-av-no')), 'No se pudo preparar este iPhone: vuelve a abrir «Avisos».', 'la clave que falló');
          // outside the home screen icon: the line, even with pushManager
          delete W.navigator.standalone; claveMal = false;
          await irMovil('#hoy', '#movil .cifras'); await irMovil('#avisos', '#movil .mv-av-s'); await espera(150);
          ok(!sw() && /Solo desde el icono de la pantalla de inicio/.test(mvTxt(W.document.querySelector('#movil .mv-av-no'))), 'fuera del icono se puede encender');
        } finally { M.avisos.aparato = A0; delete W.navigator.standalone; }
      });
    } finally { await yeFin(); }
  });

  prueba('YE18', 'El aviso de una tarea, dentro de su hoja (D-475): «Aviso» bajo «Fecha», se despliega en la misma hoja (nunca otra encima); «Su propio aviso» con sus momentos (sin hora, a las 09:00); «Guardar» apunta su operación (avisoCosa) en su cola y se aplica', async () => {   // al día a propósito (D-762): a siete días, en «Esta semana»
    const key = await tableroMovil(); await sinTareas(); await M._test.avBorrarTodo();
    const t0 = '2026-11-01T09:00:00.000Z'; await M._in.idbPut('tareas', 'tkye18', { id: 'tkye18', tipo: 'tarea', txt: 'Tarea YE18', fecha: '2026-11-12', creada: t0, at: t0 });
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-05T09:00:00+01:00'); await M.movil.releer();
          await irMovil('#tareas/semana', '#movil [data-a="tver"][data-id="tkye18"]');
          W.document.querySelector('#movil [data-a="tver"][data-id="tkye18"]').click();
          let h = await hojaCara('[data-ed-abre="aviso"]', 'la hoja de la tarea');
          igual([...h.querySelectorAll('.grupo [data-ed-abre]')].map(x => x.dataset.edAbre), ['fecha', 'aviso', 'cliente'], 'su sitio');
          igual(mvTxt(h.querySelector('[data-ed-abre="aviso"] .v')), 'Apagado Como las tareas', 'su valor');
          h.querySelector('[data-ed-abre="aviso"]').click(); await espera(60);
          igual(W.document.querySelectorAll('#movil .hoja').length, 1, 'otra hoja encima');
          h = W.document.querySelector('#movil .hoja'); ok(h.querySelector('.mv-av-in [data-av-m="tipo"][aria-checked="true"]'), 'desplegado, sin «Como las tareas»');
          await hasta(() => h.classList.contains('on'), 1500, 'la hoja abierta'); h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(h).length, 1500, 'su propio aviso, dibujado');   // a sheet takes taps once open: WebKit opens it later than Chrome
          igual(yeMarcadas(h), ['1 h antes Jue 12 nov · 08:00'], 'lo de las tareas, sin hora a las 09:00');
          h.querySelector('[data-av-f="1d"]').click(); await espera(40);
          igual(mvTxt(h.querySelector('[data-ed-abre="aviso"] .v')), '1 h antes +1 Su propio aviso', 'la fila con lo nuevo');
          C.corte.demora = 300; sinAviso();
          h.querySelector('[data-ed-a="guardar"]').click(); await espera(60);
          igual(yeOps6().map(o => [o.campo, o.slot, o.valor, o.visto]), [['avisoCosa', 'tar|tkye18', { cuando: ['1h', '1d'] }, { cuando: null }]], 'la operación');
          igual(json(yeColas()), json(yeVacias({ 'mesa-movil-ops6': ['avisoCosa'] })), 'otra cola');
          C.corte.demora = 0; await yeGuardado('«Guardado»');
          igual(M.avisos.propio('tar|tkye18'), ['1h', '1d'], 'lo guardado');
          igual((await M._in.idbGet('tareas', 'tkye18')).txt, 'Tarea YE18', 'la tarea cambió');
        } finally { await C.fin(); }
      });
    } finally { await sinTareas(); await yeFin(); }
  });

  prueba('YE19', 'El aviso de una fecha y de un entregable de una campaña, en su hoja (D-475): «Aviso» bajo «Fecha», solo de lo que ya existe (ni uno nuevo ni una acción); «Guardar» con solo su aviso cambiado es su operación y se aplica', async () => {
    try {
      const { id, key } = await mvCmp(); await M._test.avBorrarTodo();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#cmp/' + id, '#movil [data-a="cmped"][data-k="hito"][data-id="h-to"]');
          W.document.querySelector('#movil [data-a="cmped"][data-k="hito"][data-id="h-to"]').click();
          let h = await hojaCara('[data-cx-av]', 'la hoja de la fecha');
          const g = h.querySelector('.grupo.mv-cxg'); igual([...g.children].filter(x => x.classList.contains('campo')).map(x => mvTxt(x.querySelector('.k'))), ['Fecha', 'Dura', 'Aviso'], 'su sitio');
          igual(mvTxt(h.querySelector('[data-cx-av] .v')), 'Apagado Como las campañas', 'su valor (D-646: como su página)');
          h.querySelector('[data-cx-av]').click(); await espera(60); h = W.document.querySelector('#movil .hoja');
          await hasta(() => h.classList.contains('on'), 1500, 'la hoja abierta'); h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(h).length, 1500, 'su propio aviso, dibujado');   // a sheet takes taps once open: WebKit opens it later than Chrome
          igual(yeMarcadas(h), ['1 día antes Vie 5 feb · 09:00'], 'lo de las campañas, con cuándo llega');
          sinAviso(); h.querySelector('[data-cx-a="si"]').click(); await yeGuardado('«Guardado»');
          igual(M.avisos.propio(`cmp|${id}|h-to`), ['1d'], 'lo guardado');
          // a deliverable too; a new one and an action, without it
          W.document.querySelector('#movil [data-a="cmped"][data-k="ent"][data-id="e000000000000004"]').click();
          h = await hojaCara('[data-cx-av]', 'la hoja del entregable'); h.querySelector('[data-cx-a="no"]').click(); await espera(400);
          W.document.querySelector('#movil [data-a="cmpnuevo"][data-k="ent"]').click(); h = await hojaCara('[data-cx="nombre"]', 'uno nuevo');
          ok(!h.querySelector('[data-cx-av]'), 'uno nuevo lleva «Aviso»'); h.querySelector('[data-cx-a="no"]').click(); await espera(400);
          W.document.querySelector('#movil [data-a="cmped"][data-k="acc"][data-id="a-1"]').click(); h = await hojaCara('[data-cx-chip="estado"]', 'una acción');
          ok(!h.querySelector('[data-cx-av]'), 'una acción lleva «Aviso»'); h.querySelector('[data-cx-a="no"]').click(); await espera(400);
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); await yeFin(); }
  });

  prueba('YE20', 'El aviso de una factura que vence, en sus cobros (D-475): una línea «Aviso» en cada una; su hoja; «Listo» sin cambios vuelve a sus cobros; con cambios, su operación (avisoCosa) y se aplica', async () => {
    try {
      const { key } = await mvCmp(); await M._test.avBorrarTodo();
      await M.cobros.cargar([{ id: 'ye20c1', cliente: CLIENTE, periodo: '2027-01', importe: 605, base: 500, iva: 21, factura: 'YE-20', emitida: '2026-12-20', vence: '2027-01-20', cobrada: '' }]);
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#clientes', '#movil .titulo');
          M.movil._C.cobros({ dataset: { c: CLIENTE } }); let h = await hojaCara('[data-cb-av]', 'sus cobros');
          const l = h.querySelector('[data-cb-av="cob|ye20c1"]'); ok(l, 'la factura sin su «Aviso»');
          igual(mvTxt(l), 'Aviso · Apagado', 'su línea');
          l.click(); h = await hojaCara('[data-av-m]', 'su hoja');
          ok(/YE-20 · vence el 20 ene$/.test(mvTxt(h.querySelector('.ex'))), 'lo que es: ' + mvTxt(h.querySelector('.ex')));
          h.querySelector('[data-av-a="listo"]').click();
          h = await hojaCara('[data-cb-av]', 'de vuelta a sus cobros');
          h.querySelector('[data-cb-av="cob|ye20c1"]').click(); h = await hojaCara('[data-av-m]', 'su hoja otra vez');
          await hasta(() => h.classList.contains('on'), 1500, 'la hoja abierta'); h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(h).length, 1500, 'su propio aviso, dibujado');   // a sheet takes taps once open: WebKit opens it later than Chrome
          igual(yeMarcadas(h), ['1 día antes Mar 19 ene · 09:00'], 'lo de los cobros, con cuándo llega');
          sinAviso(); h.querySelector('[data-av-a="listo"]').click(); await yeGuardado('«Guardado»');
          igual(M.avisos.propio('cob|ye20c1'), ['1d'], 'lo guardado');
          ok(!W.document.querySelector('#movil .hoja.on'), 'tras guardar vuelve a sus cobros a medias');
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); await yeFin(); }
  });

  prueba('YE21', 'El aviso de una historia (D-475): en su pie, «Aviso · Apagado»; su hoja se abre encima de la historia', async () => {
    const key = await tableroMovil(); await M._test.avBorrarTodo();
    await hasta(() => M.libre && M.hs && M.cargarHistorias, 6000, 'historias.js');
    const r = await M.cargarHistorias([{ date: '2026-11-03T13:00:00+01:00', order: 1, slotId: 'r1', note: 'De la 1.1' }]); igual(r.map(x => x.result), ['creada'], 'la historia'); await M.flush();
    const hid = (M._in.S.historias || []).find(x => x.note === 'De la 1.1').id;
    try {
      await enMovilPagina(async () => {
        relojEn('2026-11-01T10:00:00+01:00'); await M.movil.releer();
        await irMovil(`#his/${key}/${hid}`, '#movil .ver .vtop');
        const b = await hasta(() => W.document.querySelector('#movil .ver [data-a="avcosa"]'), 4000, 'su «Aviso»');
        igual(mvTxt(b), 'Aviso · Apagado', 'su texto');
        const r0 = b.getBoundingClientRect(); ok(r0.height >= 44, 'su diana');
        b.click(); const h = await hojaCara('[data-av-m]', 'su hoja');
        ok(+W.getComputedStyle(h).zIndex > +W.getComputedStyle(W.document.querySelector('#movil .ver')).zIndex, 'su hoja va debajo de la historia');
        igual(mvTxt(h.querySelector('[data-av-m="tipo"]')), 'Como las historias Ahora, apagado', 'su hoja');
        h.querySelector('[data-av-a="listo"]').click(); await espera(400);
      });
    } finally { await yeFin(); }
  });

  prueba('YE22', 'Sin red, los avisos no se cambian (D-474, D-475): las casillas, las flechas y la fila «Aviso» se apagan y lo dicen (D-646: en la página de cada cosa)', async () => {
    const key = await tableroMovil(); await sinTareas(); await M._test.avBorrarTodo();
    await taSes('ss-ye22', { txt: 'Sesión YE22', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE], clase: 'foto' });
    try {
      await enMovilPagina(async () => {
        try {
          await irMovil('#avisos/fac', '#movil [data-a="avaj"]');
          W.dispatchEvent(new W.Event('offline')); await espera(200);
          const l = [...W.document.querySelectorAll('#movil [data-a="avaj"],#movil [data-a="avcuando"]')]; ok(l.length === 3 && l.every(x => x.disabled), 'sin red se puede cambiar');
          ok(/Sin conexión: no se puede cambiar/.test(mvTxt(W.document.querySelector('#movil main'))), 'no lo dice');
          await irMovil('#ses/ss-ye22', '#movil [data-a="avcosa"]'); await espera(150);
          ok(W.document.querySelector('#movil [data-a="avcosa"]').disabled, 'la fila «Aviso» sin red');
        } finally { W.dispatchEvent(new W.Event('online')); }
      });
    } finally { await sinTareas(); await yeFin(); }
  });

  prueba('YE6', 'La lista sube al servidor (D-471; revisión funcional A1, A2, M6, M9): con lo guardado ahora aunque la pestaña lo tuviera viejo, sin claves repetidas por dos «cuándo» iguales y nada más largo de lo que el servidor admite (la colab, en YE34)', async () => {
    await tablero([pub(1, 'Foto', 20)]); await sinTareas(); await M._test.avBorrarTodo();
    const subidas = []; M._test.avPoner(async L => { subidas.push(JSON.parse(JSON.stringify(L))); return { ok: true }; });
    relojEn('2026-11-05T09:00:00+01:00');
    try {
      await taSes('ss-ye6', { txt: 'Sesión YE6', fecha: '2026-11-25', hora: '10:00', clientes: [CLIENTE] });
      ok((await M.avisos.tipo('ses', { on: true, cuando: ['1h', { n: 60, u: 'm' }, '1s', { n: 7, u: 'd' }] })).ok, 'no se encendió');
      let r = await M._test.avSubir({ forzar: true }); ok(r && r.ok, 'no subió: ' + json(r));
      let L = subidas[subidas.length - 1], ks = L.avisos.map(a => a.k);
      igual(ks.length, new Set(ks).size, 'claves repetidas en la lista');
      igual(L.avisos.filter(a => a.k.startsWith('tar|ss-ye6|')).length, 2, 'los dos momentos distintos de la sesión');
      // what came down from the cloud straight to IndexedDB, without telling the tab: the list goes with it
      const at = new Date().toISOString();
      await M._in.idbPut('avisos', 'c|tar|ss-ye6', { id: 'c|tar|ss-ye6', ref: 'tar|ss-ye6', cuando: [], at });
      r = await M._test.avSubir({ forzar: true }); L = subidas[subidas.length - 1];
      ok(r && r.ok && !L.avisos.some(a => a.k.startsWith('tar|ss-ye6|')), 'la lista llevó lo viejo de la pestaña');
      // the same again: nothing goes up
      const n0 = subidas.length; r = await M._test.avSubir(); igual(subidas.length, n0, 'subió otra vez lo mismo');
      ok(L.pubs.every(p => String(p.nombre).length <= 120 && String(p.cliente).length <= 80), 'un nombre o un cliente más largo de lo que admite el servidor');
      ok(M._test.avUlt() && M._test.avUlt().ok, 'lo que dijo la última subida');
    } finally { relojVuelve(); M._test.avPoner(null); await sinTareas(); await M._test.avBorrarTodo(); }
  });
  prueba('YE7', '«Vuelve a vencida» una sola vez por fallo: una que pasó sola y luego falló cuenta en «Se ha pasado» con su porqué (M2, M8); su ⌘Z la deja Publicada, la pasada siguiente no la vuelve a tocar (D-472; revisión funcional, M1) y ya cuenta como publicada en toda la Mesa (segunda ronda, M2)', async () => {
    await tablero([pub(2)]);
    try {
      M._test.zfDevueltasBorrar();
      relojEn('2026-11-04T09:00:00+01:00'); M.setEstado('r2', 'programado');
      relojEn('2026-11-04T13:00:00+01:00'); await M._test.vencRevisar(false);
      const r2 = () => M.board().slots.find(s => s.id === 'r2');
      igual([r2().estado.v, r2().estado.sola], ['publicado', true], 'no pasó sola');
      M._test.zfPoner([{ mesa: ye('r2'), evento: 'post.failed', categoria: 'auth_expired', programada: '2026-11-04T11:00:00.000Z', hora: '2026-11-04T11:01:00.000Z' }]);
      igual(M._in.zFalloSola(r2(), M.board()), true, 'pasó sola y falló');
      const D0 = await M.personal.datos({ modo: 'semana' }), it = (D0.items || []).find(x => x.s && x.s.id === 'r2');
      ok(it && it.cat === 'pasado', 'no cuenta en «Se ha pasado»: ' + json(it && { cat: it.cat, e: it.e }));
      igual(M._in.zfTexto(M._in.zFallo(it.s, it.B)), 'Zernio: no se publicó · la cuenta pidió volver a conectarse', 'su porqué');
      await M._test.vencRevisar(false); igual(r2().estado.v, 'programado', 'no volvió a vencida');
      M._test.undo(); await espera(80); igual(r2().estado.v, 'publicado', 'su ⌘Z');
      await M._test.vencRevisar(false); igual(r2().estado.v, 'publicado', 'la pasada siguiente deshizo su ⌘Z');
      igual(M._in.zFalloSola(r2(), M.board()), false, 'tras su ⌘Z sigue contando como fallida');
      const D1 = await M.personal.datos({ modo: 'semana' });
      ok(!(D1.items || []).some(x => x.s && x.s.id === 'r2'), 'tras su ⌘Z sigue en «Se ha pasado»');
      M._in.openDetail('r2', 0); await espera(150); ok(!q('.detail .pe-zer'), 'tras su ⌘Z, la línea roja en su ventana (segunda ronda, B4)'); M._in.closeDetail && M._in.closeDetail();
    } finally { relojVuelve(); M._test.zfPoner([]); M._test.zfDevueltasBorrar(); }
  });

  // ---------- lote 5: lo de la revisión estética y la segunda ronda (YE32–YE35) ----------
  prueba('YE32', 'La pantalla «Avisos» y la fila del iPhone (revisión estética, M1, M5): cada tipo en su página (D-646), a 56 px; lo que ya pasó, sin su fila «Aviso»', async () => {
    await tableroMovil(); await M._test.avBorrarTodo();
    await taSes('ss-ye32a', { txt: 'Sesión YE32 pasada', fecha: `${MES}-02`, hora: '10:00', clientes: [CLIENTE], clase: 'foto' });
    await taSes('ss-ye32b', { txt: 'Sesión YE32 que viene', fecha: `${MES}-20`, hora: '10:00', clientes: [CLIENTE], clase: 'foto' });
    try {
      await enMovilPagina(async () => {
        relojEn('2026-11-05T09:00:00+01:00'); await M.movil.releer();
        const al = [];
        for (const k of ['tar', 'ses', 'ent', 'cmp', 'fac']) { await irMovil('#avisos/' + k, '#movil .campo.mv-av-tp'); await espera(120); al.push(...[...W.document.querySelectorAll('#movil .campo.mv-av-tp')].map(e => Math.round(e.getBoundingClientRect().height))); }   // D-646: in its page
        ok(al.length === 5 && al.every(h => h >= 55 && h <= 57), 'las filas de cada tipo: ' + al.join(', '));
        await irMovil('#tareas', '#movil .titulo');
        await irMovil('#ses/ss-ye32b', '#movil [data-a="avcosa"]'); await espera(100);
        ok(W.document.querySelector('#movil [data-a="avcosa"]'), 'la que viene, sin su fila');
        await irMovil('#tareas', '#movil .titulo');
        await irMovil('#ses/ss-ye32a', '#movil main .grupo .campo .k'); await espera(250);
        igual([...W.document.querySelectorAll('#movil main .grupo .campo .k')].map(mvTxt).slice(0, 2), ['Fecha y hora', 'Cliente'], 'lo que ya pasó lleva su fila «Aviso»');
      });
    } finally { relojVuelve(); await yeFin(); await sinTareas(); }
  });
  prueba('YE33', 'El globo del Mac (revisión estética, M5, M6, B3; revisión funcional, A3): sin fila en lo que ya pasó; pulsar fuera guarda lo cambiado y Esc lo descarta; su lista propia (.mx-pop) no lo cierra; Tab fuera guarda; las flechas entre sus dos', async () => {
    await tablero([pub(1, 'Foto', 20)]); await sinTareas(); await M._test.avBorrarTodo();
    await hasta(() => M.avisosUI, 8000, 'avisos.js');
    const extra = [];
    try {
      relojEn('2026-11-05T09:00:00+01:00');
      igual(M.avisosUI.fila('tar|ye33x', 'tar', '2026-11-04'), '', 'ayer lleva su fila');
      igual(M.avisosUI.fila('tar|ye33x', 'tar', '2026-11-05'), '', 'hoy sin hora (a las 09:00, ya) lleva su fila');
      ok(/Sin aviso/.test(M.avisosUI.fila('tar|ye33x', 'tar', '2026-11-06', { chip: true })), 'mañana, sin su chip «Sin aviso»');
      const t = await M.personal.tarea({ txt: 'Tarea YE33', tipo: 'tarea', fecha: '2026-11-24', hora: '09:30' }); ok(t && t.id, 'sin tarea');
      const ref = 'tar|' + t.id, chip = () => q(`.pp-card .av-fila[data-av-ref="${ref}"]`), fuera = el => { el.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new W.MouseEvent('mousedown', { bubbles: true })); };
      await M.personal._p.cargarTK(); M.personal._p.abrirCard(t.id);
      await hasta(chip, 3000, 'su chip');
      const abrir = async () => { chip().click(); await hasta(() => q('.av-pop'), 2000, 'el globo'); };
      // outside: what changed is kept
      await abrir(); q('.av-pop [data-av-modo="propio"]').click(); q('.av-pop [data-av-op="1h"]').click();
      fuera(W.document.body); await hasta(() => !q('.av-pop'), 2000, 'fuera no lo cierra');
      await hasta(() => JSON.stringify(M.avisos.propio(ref)) === '["1h"]', 3000, 'fuera no guardó: ' + json(M.avisos.propio(ref)));
      // Esc: thrown away
      await hasta(chip, 3000, 'su chip otra vez'); await abrir(); q('.av-pop [data-av-op="3h"]').click();
      W.document.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await hasta(() => !q('.av-pop'), 2000, 'Esc no lo cierra');
      await espera(150); igual(M.avisos.propio(ref), ['1h'], 'Esc guardó');
      // its own list hangs outside it: pressing in it doesn't close it (A3)
      await hasta(chip, 3000, 'su chip'); await abrir();
      const lista = W.document.createElement('div'); lista.className = 'mx-pop'; W.document.body.append(lista); extra.push(lista);
      fuera(lista); await espera(100); ok(q('.av-pop'), 'pulsar en su lista lo cerró');
      // the arrows between its two
      const tipo = q('.av-pop [data-av-modo="tipo"]'); tipo.focus(); tipo.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      ok(q('.av-pop [data-av-modo="tipo"][aria-checked="true"]') && W.document.activeElement === q('.av-pop [data-av-modo="tipo"]'), 'la flecha no pasa a «Como las tareas»');
      // Tab out: kept («Como las tareas» now)
      const b = W.document.createElement('button'); b.type = 'button'; b.textContent = 'fuera'; W.document.querySelector('#mesa').append(b); extra.push(b);
      b.focus(); b.dispatchEvent(new W.FocusEvent('focusin', { bubbles: true }));   // Chrome without a window doesn't fire it (FL4)
      await hasta(() => !q('.av-pop'), 2000, 'el foco fuera no lo cierra');
      await hasta(() => M.avisos.propio(ref) === null, 3000, 'el foco fuera no guardó: ' + json(M.avisos.propio(ref)));
    } finally { relojVuelve(); extra.forEach(e => e.remove()); if (M.avisosUI) M.avisosUI.cerrar(); if (M.personal._p.cerrarCard) M.personal._p.cerrarCard(); await sinTareas(); await M._test.avBorrarTodo(); }
  });
  prueba('YE34', 'Una colab (segunda ronda, M3): el aviso propio puesto en la copia de cualquiera de los dos clientes va a la lista, una vez; y lo que Zernio dijo de una copia vale para la otra', async () => {
    await limpiar(); await M._test.avBorrarTodo();
    const col = { id: 'colab-ye34', name: 'COLLAB Foto 1', type: 'Foto', date: `${MES}-20T12:00:00.000+01:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col, pub(1)], past: [], force: true });
    igual(M._test.shared('colab-ye34').length, 1, 'la collab no quedó enlazada');
    const subidas = []; M._test.avPoner(async L => { subidas.push(JSON.parse(JSON.stringify(L))); return { ok: true }; });
    relojEn('2026-11-05T09:00:00+01:00');
    try {
      const k1 = `${CLIENTE}-${MES}`, k2 = `${CLIENTE2}-${MES}`;
      ok((await M.avisos.cosa(`pub|${k2}|colab-ye34`, ['3h'])).ok, 'su propio aviso, en la copia del otro cliente');
      const r = await M._test.avSubir({ forzar: true }); ok(r && r.ok, 'no subió: ' + json(r));
      const de = subidas[subidas.length - 1].avisos.filter(a => a.k.includes('colab-ye34'));
      igual(de.map(a => a.k.split('|').slice(0, 3).join('|')), [`pub|${k2}|colab-ye34`], 'el aviso propio de la otra copia, una vez');
      M._test.zfPoner([{ mesa: `${k2}|colab-ye34`, evento: 'post.failed', categoria: 'auth_expired', programada: '2026-11-20T11:00:00.000Z', hora: '2026-11-20T11:01:00.000Z' }]);
      ok(M.avisos.fallo(k1, 'colab-ye34'), 'lo que Zernio dijo de la otra copia no vale para esta');
    } finally { relojVuelve(); M._test.avPoner(null); M._test.zfPoner([]); await M._test.avBorrarTodo(); }
  });
  prueba('YE35', 'El iPhone da su suscripción otra vez en cuanto cambia la sesión (segunda ronda, M1): con otra sesión no espera 12 h; con la misma, sí; «Probar aviso» la pone al día antes', async () => {
    await tableroMovil(); await M._test.avBorrarTodo();
    try {
      await enMovilPagina(async () => {
        const N = M._in.NUBE;
        const a0 = N.activa, ap0 = N.avisosAparato, pr0 = N.avisosProbar, log = []; let ses = 'ses-a';
        const sub = { endpoint: 'https://web.push.apple.com/ye35', toJSON: () => ({ endpoint: 'https://web.push.apple.com/ye35', keys: { p256dh: 'p', auth: 'a' } }) };
        try {
          M._test.avSesion(() => ses); N.activa = true;
          N.avisosAparato = async () => { log.push('alta ' + ses); return { ok: true }; }; N.avisosProbar = async () => { log.push('probar'); return { ok: true }; };
          Object.defineProperty(W, 'pushManager', { value: { subscribe: () => null, getSubscription: async () => sub }, configurable: true, writable: true });   // over WebKit's own, read-only
          W.localStorage.removeItem('mesa-avisos-alta');
          await M._test.avAlDia(); await M._test.avAlDia();
          igual(log, ['alta ses-a'], 'la misma sesión, antes de 12 h');
          ses = 'ses-b'; await M._test.avAlDia(); igual(log, ['alta ses-a', 'alta ses-b'], 'otra sesión espera 12 h');
          W.localStorage.setItem('mesa-avisos-alta', String(Date.now()));   // the mark of before (without its session)
          ses = 'ses-c'; log.length = 0; igual((await M.avisos.aparato.probar()).ok, true, 'probar');
          igual(log, ['alta ses-c', 'probar'], '«Probar aviso» no la pone al día antes');
        } finally { M._test.avSesion(null); N.activa = a0; N.avisosAparato = ap0; N.avisosProbar = pr0; try { delete W.pushManager; } catch (e) { /* */ } W.localStorage.removeItem('mesa-avisos-alta'); }
      });
    } finally { await yeFin(); }
  });

  // ---------- lote 7 de «Mesa 6.0»: Zernio desde el servidor (D-488) ----------
  // Un servidor de mentira para MESA.zernio: apunta cada llamada a `funcion` y contesta lo que diga `responde(nombre, op)`.
  function ygServidor(responde, { usuario = { id: 'k', email: 'k@ejemplo.test' } } = {}) {
    const llamadas = [], S0 = M._in.supa;
    const sb = { usuario: () => usuario, funcion: async (nombre, op) => { llamadas.push({ nombre, op }); return responde(nombre, op); } };
    M._in.supa = () => sb;
    return { llamadas, fin: () => { M._in.supa = S0; } };
  }
  const ygSha = async b => [...new Uint8Array(await W.crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');

  prueba('YG1', 'MESA.zernio.subir (D-488): manda a la función `zernio` el mismo recorte que startZernio sube al almacén, en JPEG y con su huella, y da su publicUrl en zernioStatus; un rechazo de la función o un fallo de red quedan como error con su porqué', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await hasta(() => M.zernio && M.startZernio, 4000, 'MESA.zernio');
    const [a, b] = await poner('r1', [await foto('yg1a.jpg', 1600, 1100), await foto('yg1b.jpg', 1200, 1500, '#7a4a3c')]);
    // lo que sube hoy startZernio (PUT del navegador)
    const puts = [], XHR = W.XMLHttpRequest;
    W.XMLHttpRequest = class { constructor() { this.upload = {}; this.status = 200; this.responseText = ''; } open(m, u) { this.m = m; this.u = u; } setRequestHeader() {} abort() {} send(x) { puts.push({ u: this.u, x }); setTimeout(() => this.onload && this.onload(), 5); } };
    try {
      M.startZernio([a, b].map(f => ({ fileId: f, slotId: 'r1', url: 'https://r2.invalid/' + f, publicUrl: 'https://cdn.invalid/' + f })));
      await M.waitZernio([a, b], 8000);
    } finally { W.XMLHttpRequest = XHR; }
    igual(puts.length, 2, 'startZernio no subió las dos');
    const huellas = {}; for (const p of puts) huellas[p.u.split('/').pop()] = { sha: await ygSha(p.x), n: p.x.size };
    // lo mismo por el servidor
    const srv = ygServidor((nombre, op) => ({ ok: true, publicUrl: 'https://media.invalid/' + op.consulta.huella.slice(0, 12) + '.jpg', bytes: op.cuerpo.size, huella: op.consulta.huella }));
    try {
      const st = M.zernio.subir([a, b].map(f => ({ fileId: f, slotId: 'r1' })));
      ok(st && st[a] && st[b] && !st.error, 'subir no devuelve el estado de cada foto: ' + json(st));
      const s = await M.waitZernio([a, b], 8000);
      igual(srv.llamadas.length, 2, 'llamadas a la función');
      for (const [i, f] of [a, b].entries()) {
        const l = srv.llamadas[i], sha = await ygSha(l.op.cuerpo);
        igual([l.nombre, l.op.consulta.orden, l.op.tipo, l.op.consulta.huella], ['zernio', 'subir', 'image/jpeg', sha], 'qué recibió la función por ' + f);
        igual([sha, l.op.cuerpo.size], [huellas[f].sha, huellas[f].n], 'el servidor recibió otro recorte que el almacén por ' + f);
        ok(l.op.cuerpo.type === 'image/jpeg' && l.op.cuerpo.size < 8000000, 'no es un JPEG de menos de 8 MB: ' + json({ t: l.op.cuerpo.type, n: l.op.cuerpo.size }));
        igual([s[f].state, s[f].publicUrl], ['ok', 'https://media.invalid/' + sha.slice(0, 12) + '.jpg'], 'el estado de ' + f);
      }
      ok(!srv.llamadas.some(l => 'url' in l.op || JSON.stringify(l.op.consulta).includes('invalid')), 'subir mandó una URL');
    } finally { srv.fin(); }
    // la función dice que no, o no se llega
    const no = ygServidor(() => ({ ok: false, error: { codigo: 'huella', http: 400, mensaje: 'la foto no llegó entera' } }));
    try { M.zernio.subir([{ fileId: a, slotId: 'r1' }]); const s = (await M.waitZernio([a], 8000))[a]; igual([s.state, s.codigo, s.err], ['error', 'huella', 'la foto no llegó entera'], 'un rechazo de la función'); }
    finally { no.fin(); }
    const roto = ygServidor(() => { const e = new Error('sin conexión'); e.status = 0; e.codigo = 'red'; throw e; });
    try { M.zernio.subir([{ fileId: b, slotId: 'r1' }]); const s = (await M.waitZernio([b], 8000))[b]; igual([s.state, s.codigo, s.err], ['error', 'red', 'sin conexión'], 'un fallo de red'); }
    finally { roto.fin(); }
  });

  prueba('YG2', 'MESA.zernio.subir guarda como startZernio (D-488): sin sesión no llama (sesion), sin funcion() en supa.js (config), un 401 de la pasarela (sesion); una foto que no está en la publicación o con solo su copia de 2560 px (sin conCopia) no sale (otro mes de la skill: FM7)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.zernio, 4000, 'MESA.zernio');
    const [a] = await poner('r1', [await foto('yg2a.jpg')]), [b] = await M.addFiles([await foto('yg2b.jpg')]);
    let srv = ygServidor(() => ({ ok: true, publicUrl: 'https://media.invalid/x.jpg' }), { usuario: null });
    try {
      M.zernio.subir([{ fileId: a, slotId: 'r1' }]);
      const s = (await M.waitZernio([a], 8000))[a];
      ok(s.state === 'error' && s.codigo === 'sesion' && /sin sesión/.test(s.err) && !srv.llamadas.length, 'sin sesión: ' + json(s));
    } finally { srv.fin(); }
    const S0 = M._in.supa; M._in.supa = () => ({ usuario: () => ({ id: 'k' }) });   // un supa.js de antes, sin funcion()
    try { M.zernio.subir([{ fileId: a, slotId: 'r1' }]); const s = (await M.waitZernio([a], 8000))[a]; igual([s.state, s.codigo], ['error', 'config'], 'sin funcion() en supa.js'); }
    finally { M._in.supa = S0; }
    srv = ygServidor(() => { const e = new Error('Invalid JWT'); e.status = 401; e.codigo = 401; throw e; });
    try { M.zernio.subir([{ fileId: a, slotId: 'r1' }]); const s = (await M.waitZernio([a], 8000))[a]; igual([s.state, s.codigo], ['error', 'sesion'], 'un 401 de la pasarela'); }
    finally { srv.fin(); }
    srv = ygServidor(() => ({ ok: true, publicUrl: 'https://media.invalid/x.jpg' }));
    try {
      let s = M.zernio.subir([{ fileId: b, slotId: 'r1' }])[b];
      ok(s.state === 'error' && /ninguna casilla/.test(s.err), 'una foto que no está en la publicación: ' + json(s));
      M.files[a].copia = { w: 640, h: 800 };
      try {
        s = M.zernio.subir([{ fileId: a, slotId: 'r1' }])[a];
        ok(s.state === 'error' && s.soloCopia, 'solo su copia, sin conCopia: ' + json(s));
      } finally { delete M.files[a].copia; }
      M.plan();   // una llamada de skill en este tablero: otra publicación de fuera del tablero abierto no sale
      const otra = M.zernio.subir([{ fileId: a, slotId: 'no-existe' }]);
      ok(otra && (otra.error || (otra[a] && otra[a].state === 'error')), 'una publicación que no es de este tablero: ' + json(otra));
      igual(srv.llamadas.length, 0, 'llamó a la función');
    } finally { srv.fin(); }
  });

  prueba('YG3', 'Las demás órdenes de MESA.zernio (D-488): cada una manda su JSON a la función y da su respuesta tal cual; sin sesión, sin servidor, con la red caída o un 401 de la pasarela, {ok:false} con su código y nunca una excepción; no tocan la Mesa ni su ⌘Z; en el iPhone, solo leer', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.zernio, 4000, 'MESA.zernio');
    const antes = json(M.board()), h0 = M._test.hist().undo;
    const srv = ygServidor((nombre, op) => ({ ok: true, eco: op.json }));
    try {
      const post = { content: 'hola', isDraft: true }, casos = [
        [() => M.zernio.programar(post), { orden: 'schedule', post }], [() => M.zernio.posts({ account: 'c1' }), { orden: 'posts', filtros: { account: 'c1' } }],
        [() => M.zernio.posts(), { orden: 'posts' }], [() => M.zernio.post('p1'), { orden: 'post', id: 'p1' }],
        [() => M.zernio.cambiar('p1', { content: 'otro' }), { orden: 'update', id: 'p1', patch: { content: 'otro' } }],
        [() => M.zernio.borrar('p1'), { orden: 'borrar', id: 'p1' }], [() => M.zernio.cuentas(), { orden: 'cuentas' }]];
      for (const [f, esperado] of casos) { const r = await f(); igual(r, { ok: true, eco: esperado }, 'la orden ' + esperado.orden); }
      ok(srv.llamadas.every(l => l.nombre === 'zernio' && !l.op.cuerpo && !l.op.consulta), 'una orden JSON con cuerpo o consulta');
    } finally { srv.fin(); }
    igual([json(M.board()), M._test.hist().undo], [antes, h0], 'una orden de Zernio tocó la Mesa o su ⌘Z');
    const fallos = [   // de uno en uno: cada servidor de mentira sustituye al anterior
      [() => ygServidor(() => { const e = new Error('sin conexión'); e.status = 0; e.codigo = 'red'; throw e; }), 'red'],
      [() => ygServidor(() => { const e = new Error('Invalid JWT'); e.status = 401; throw e; }), 'sesion'],
      [() => ygServidor(() => 'algo raro'), 'servidor'],
      [() => ygServidor(() => ({ ok: true }), { usuario: null }), 'sesion']];
    for (const [crear, cod] of fallos) {
      const s = crear();
      try { const r = await M.zernio.cuentas(); ok(r && r.ok === false && r.error && r.error.codigo === cod && typeof r.error.mensaje === 'string', 'esperaba ' + cod + ': ' + json(r)); }
      finally { s.fin(); }
    }
    const S0 = M._in.supa; M._in.supa = () => null;
    try { const r = await M.zernio.posts(); igual(r.ok === false && r.error.codigo, 'config', 'sin servidor'); } finally { M._in.supa = S0; }
    await enMovil(async () => {
      await hasta(() => M.zernio, 4000, 'MESA.zernio en el iPhone');
      const srvM = ygServidor(() => ({ ok: true }));
      try {
        for (const f of [() => M.zernio.programar({}), () => M.zernio.cambiar('p1', {}), () => M.zernio.borrar('p1')]) { const r = await f(); igual(r.ok === false && r.error.codigo, 'movil', 'el iPhone escribe en Zernio'); }
        const sm = M.zernio.subir([{ fileId: 'x', slotId: 'r1' }]); ok(sm.error && sm.codigo === 'movil', 'el iPhone sube fotos: ' + json(sm));
        igual((await M.zernio.cuentas()).ok, true, 'el iPhone no puede leer');
        igual(srvM.llamadas.map(l => l.op.json.orden), ['cuentas'], 'lo que llamó el iPhone');
      } finally { srvM.fin(); }
    });
  });

  prueba('YG4', 'Ninguna función de primer nivel de la Mesa está declarada dos veces en su archivo (M6-47: una «zOrden» nueva tapó en silencio la de ⌘Z): las dos declaraciones no dan error y gana la última', async () => {
    const dobles = [];
    for (const f of ['mesa.js', 'nube.js', 'personal.js', 'movil.js', 'web.js', 'calendario.js', 'libre.js', 'diseno.js', 'sesiones.js', 'campanas.js', 'avisos.js', 'escritura.js', 'historias.js', 'cobros.js', 'entrada.js', 'copia.js', 'controles.js', 'revisar.js', 'descargar.js', 'carpetas.js', 'entregas.js', 'informe.js', 'estilo.js', 'kits/motor.js']) {
      const r = await fetch('../mesa/' + f, { cache: 'no-store' }); ok(r.ok, 'no se pudo leer ' + f);
      const vistos = new Set();
      for (const m of (await r.text()).matchAll(/^  (?:async )?function ([A-Za-z_$][\w$]*)\(/gm)) { if (vistos.has(m[1])) dobles.push(f + ': ' + m[1]); vistos.add(m[1]); }
    }
    igual(dobles, [], 'funciones declaradas dos veces');
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
