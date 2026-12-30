'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- ajustes-482 · lote 1 ----
  // el calendario del tablero llena el alto con la bandeja plegada (D-516); Planos y Vídeos: abrir en la primera con algo,
  // ordenar las pestañas y subir y bajar sus elementos (D-517 a D-519)
  const jaFilas = g => W.getComputedStyle(g).gridTemplateRows.split(' ').map(x => Math.round(parseFloat(x)));
  prueba('JA1', 'Con la bandeja plegada el calendario llena el alto: las semanas se reparten lo que sobra y «Total de <mes>» mide su línea, pegado abajo, sin franja vacía (D-516)', async () => {
    await columna(async ({ tray }) => {
      tray.querySelector('.trayhead > .tfold').click(); await espera(750);
      const cal = q('.main .side > .cal'), g = cal.querySelector('.cgrid'), b = cal.querySelector('.calbody'), t = g.querySelector('.ctot');
      ok(t, 'falta «Total de <mes>»');
      const f = jaFilas(g), ult = f[f.length - 1], tb = t.querySelector('b').getBoundingClientRect(), th = tb.bottom - t.getBoundingClientRect().top;   // the grid item stretches: its text says its line
      ok(ult <= Math.ceil(th) + 2, `la fila del total se estira: ${ult} px para una línea de ${th.toFixed(1)} (${f.join(' ')})`);
      ok(b.scrollHeight <= b.clientHeight + 1, `el calendario se desplaza: ${b.scrollHeight} > ${b.clientHeight}`);
      const hueco = b.getBoundingClientRect().bottom - tb.bottom;
      ok(hueco < 14, `queda una franja vacía bajo el total: ${hueco.toFixed(1)} px`);
      const sem = f.slice(1, -1); ok(sem.every(x => x > 58), 'las semanas no se reparten el alto: ' + f.join(' '));
    });
  });
  prueba('JA2', 'Con un día cargado y la bandeja abierta, las semanas y el desplazamiento del calendario son los de antes: la cargada crece, las demás a su mínimo (no todas a la más alta), y el total mide su línea (D-516; vigila)', async () => {
    await columna(async () => {
      await tablero([pub(1, 'Foto', 5), pub(2, 'Carrusel', 5), pub(3, 'Reel', 5), pub(4, 'Foto', 5), pub(5, 'Carrusel', 5), pub(6, 'Reel', 12)]);
      await espera(300);
      const g = await hasta(() => { const c = q('.main .side > .cal'), x = c && !c.hidden && c.querySelector('.cgrid'); return x && x.querySelector('.cday[data-day$="-05"] .cchip:nth-of-type(5), .cday[data-day$="-05"] > :nth-child(6)') && x; }, 3000, 'el calendario con el día cargado');
      const b = g.closest('.calbody'), hoy = [jaFilas(g), b.scrollHeight];
      ok(b.scrollHeight > b.clientHeight + 20, `el mes cabe: la prueba no mide nada (${b.scrollHeight} / ${b.clientHeight} · ${jaFilas(g).join(' ')})`);
      const st = g.style.gridTemplateRows; g.style.gridTemplateRows = st.replace(/\s\S+$/, ' auto'); void g.offsetHeight;
      const antes = [jaFilas(g), b.scrollHeight]; g.style.gridTemplateRows = st;
      igual(hoy, antes, 'las filas o el desplazamiento cambian con el día cargado');
      const sem = hoy[0].slice(1, -1); ok(Math.max(...sem) > 100 && sem.filter(x => x === 58).length >= 3, 'todas las semanas van a la más alta: ' + sem.join(' '));
    });
  });

  const jaSes = async (txt, items) => {      // a video session: items = [n of Planos, n of Vídeos]
    const r = await M.sesiones._test.crear({ txt, clase: 'video' });
    await M.personal._p.cambiar(r.id, x => { seAp(x, 'planos').pestanas.forEach((p, k) => { p.items = Array.from({ length: items[k] || 0 }, (_, i) => ({ id: `${p.id}-i${i}`, titulo: `${p.nombre} ${i + 1}`, texto: '', fotos: [], enlaces: [] })); }); return x; });
    return (await M.personal.tareas()).find(k => k.id === r.id);
  };
  const jaTab = () => { const t = seHoja() && seHoja().querySelector('.pp-pl-tab.on'); return t && t.querySelector('.pp-pl-tn').textContent; };
  prueba('JA3', 'La hoja de una sesión abre «Planos» en la primera pestaña con algo (sin ninguna, la primera); mientras se trabaja no salta sola; cerrarla acaba su visita (D-206): reabierta, vuelve a la primera con algo (D-517)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const a = await jaSes('Solo vídeos', [0, 2]), b = await jaSes('Nada aún', [0, 0]), c = await jaSes('Los dos', [1, 3]);
      await seAbrir(a.id); await jaEn('Vídeos');
      igual(jaTab(), 'Vídeos', 'abre en una pestaña vacía');
      // working in it: a shot written in «Planos», the last video gone: the tab stays
      await M.personal._p.cambiar(a.id, x => { seAp(x, 'planos').pestanas[0].items = [{ id: 'jn', titulo: 'Nuevo', texto: '', fotos: [], enlaces: [] }]; return x; }); await espera(150);
      igual(jaTab(), 'Vídeos', 'salta al apuntar en otra');
      await M.personal._p.cambiar(a.id, x => { seAp(x, 'planos').pestanas[1].items = []; return x; }); await espera(150);
      igual(jaTab(), 'Vídeos', 'salta al quitar el último de la abierta');
      // an empty tab chosen by hand stays while the sheet is open; closed, its visit ends: reopened, the first with something again
      await M.personal._p.cambiar(a.id, x => { seAp(x, 'planos').pestanas[0].items = []; seAp(x, 'planos').pestanas[1].items = [{ id: 'jv0', titulo: 'Uno', texto: '', fotos: [], enlaces: [] }]; return x; }); await espera(150);
      seQ('.pp-pl-tab:not(.on)').click(); await jaEn('Planos'); igual(jaTab(), 'Planos', 'no cambia de pestaña con un clic');
      ppTecla('Escape'); await ppFuera(); await seAbrir(a.id); await jaEn('Vídeos');
      igual(jaTab(), 'Vídeos', 'reabierta, no vuelve a la primera con algo');
      ppTecla('Escape'); await ppFuera();
      await seAbrir(b.id); await espera(150); igual(jaTab(), 'Planos', 'sin nada, no abre en la primera');
      ppTecla('Escape'); await ppFuera();
      await seAbrir(c.id); await espera(150); igual(jaTab(), 'Planos', 'con las dos, no abre en la primera');
      ppTecla('Escape'); await ppFuera();
      await M.personal._p.cambiar(a.id, x => { seAp(x, 'planos').pestanas[0].items = []; seAp(x, 'planos').pestanas[1].items = [{ id: 'jv', titulo: 'Uno', texto: '', fotos: [], enlaces: [] }]; return x; });
      await seAbrir(a.id); await jaEn('Vídeos'); igual(jaTab(), 'Vídeos', 'otra sesión antes: no vuelve a empezar');
      ppTecla('Escape'); await ppFuera();
    } finally { paginaCerrada(); await sinTareas(); }
  });

  // ordering Planos: synthetic pointer events (the engine listens in the document), the same pointer all along
  const jaPtr = (el, tipo, x, y) => (tipo === 'pointerdown' ? el : D).dispatchEvent(new W.PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 31, isPrimary: true, button: 0, buttons: tipo === 'pointerup' ? 0 : 1, clientX: x, clientY: y }));
  async function jaArrastrar(el, dx, dy, { antes, soltar = true } = {}) {   // antes(): looked at halfway
    const r = el.getBoundingClientRect(), x = r.left + Math.min(12, r.width / 2), y = r.top + r.height / 2;
    jaPtr(el, 'pointerdown', x, y);
    for (let i = 1; i <= 8; i++) { jaPtr(el, 'pointermove', x + dx * i / 8, y + dy * i / 8); await espera(8); }
    if (antes) await antes();
    if (soltar) jaPtr(el, 'pointerup', x + dx, y + dy);
    return { x: x + dx, y: y + dy };
  }
  const jaNombres = () => qa('.pp-ov:not(.sale) [data-ap="planos"] .pp-pl-tab[data-tab]').map(t => t.querySelector('.pp-pl-tn').textContent);
  const jaItems = () => qa('.pp-ov:not(.sale) [data-ap="planos"] .pp-pl-it .pp-pl-ti').map(t => t.textContent);
  const jaGuardado = async (id, f) => f(seAp(await seRec(id), 'planos'));
  // lo que se espera, y no unos ms (D-904): la pestaña elegida, las pestañas en ese orden (en la hoja y guardadas) y los planos a la vista
  const jaEn = t => hasta(() => jaTab() === t, 3000, 'la pestaña ' + t);
  const jaAsi = (id, l) => hasta(async () => json(jaNombres()) === json(l) && json(await jaGuardado(id, a => a.pestanas.map(p => p.nombre))) === json(l), 3000, 'las pestañas así: ' + l.join(', '));
  const jaSon = l => hasta(() => json(jaItems()) === json(l), 3000, 'los planos así: ' + l.join(', '));
  const jaMenu = () => qa('.pp-menu button').map(b => (b.disabled ? '-' : '') + b.textContent);
  const jaMenuElige = t => { const b = qa('.pp-menu button').find(x => x.textContent === t); ok(b && !b.disabled, 'en el menú no está ' + t); b.click(); };
  const jaTecla = (el, key, o = {}) => el.dispatchEvent(new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }));
  async function jaTres() {                    // Planos 1, Vídeos 3, Recursos 0
    const r = await jaSes('Rodaje', [1, 3]);
    await M.personal._p.cambiar(r.id, x => { seAp(x, 'planos').pestanas.push({ id: 'ja-rec', nombre: 'Recursos', items: [] }); return x; });
    return r;
  }

  prueba('JA4', 'Las pestañas de Planos se ordenan arrastrándolas (D-518): desde 5 px, las demás se apartan, su sitio lo decide su centro; el clic que lo acaba no elige; un paso de ⌘Z; Esc cancela y la hoja sigue; sin parpadeo (los mismos nodos); nunca mientras se renombra ni en «Ver como el cliente»; el «+» sigue al final', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await jaTres(); await seAbrir(r.id); await espera(150);
      igual(jaNombres(), ['Planos', 'Vídeos', 'Recursos'], 'el orden de partida');
      { const b = seQ('[data-ap="planos"] .pp-hj-pl'), rb = b.getBoundingClientRect(), e = D.elementFromPoint(rb.right - 2, rb.top + rb.height / 2);   // the row's room for the shadow, under the fold button
        ok(e && e.closest('.pp-hj-pl') === b, 'la fila de pestañas tapa el botón de plegar: ' + (e && e.className)); }
      const [tP, tV, tR] = qa('.pp-ov:not(.sale) .pp-pl-tab[data-tab]'), on0 = jaTab();
      // 4 px: nothing moves; then «Recursos» over «Planos»
      { const q0 = tR.getBoundingClientRect(); jaPtr(tR, 'pointerdown', q0.left + 10, q0.top + 8); jaPtr(tR, 'pointermove', q0.left + 7, q0.top + 8); await espera(30); ok(!tR.classList.contains('pp-or-mov') && !tR.style.transform, 'empieza antes de 5 px'); jaPtr(tR, 'pointerup', q0.left + 7, q0.top + 8); tR.click(); await jaEn('Recursos'); }
      igual(jaTab(), 'Recursos', 'un clic sin mover no elige la pestaña');
      seQ('.pp-pl-tab[data-tab]').click(); await jaEn('Planos');
      const dx = tP.getBoundingClientRect().left - tR.getBoundingClientRect().left;
      await jaArrastrar(tR, dx, 0, { antes: async () => {
        ok(tR.classList.contains('pp-or-mov') && tR.closest('.pp-or'), 'no se levanta');
        ok(/translateX\((\d|\.)/.test(tP.style.transform) && /translateX\((\d|\.)/.test(tV.style.transform), 'las demás no se apartan: ' + [tP.style.transform, tV.style.transform]);
      } });
      tR.click(); await espera(250);
      igual(jaNombres(), ['Recursos', 'Planos', 'Vídeos'], 'no queda donde se suelta');
      igual(jaTab(), 'Planos', 'el clic que acaba el arrastre elige la pestaña');
      ok([tP, tV, tR].every(t => t.isConnected) && !qa('.pp-ov:not(.sale) .pp-pl-tab[data-tab]').some(t => t.style.transform), 'se redibujan las pestañas o quedan movidas');
      igual(await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)), ['Recursos', 'Planos', 'Vídeos'], 'lo guardado');
      const tabs = seQ('.pp-pl-tabs'); igual(tabs.lastElementChild && tabs.lastElementChild.dataset.hj, 'tab-mas', 'el «+» no va al final');
      ppTecla('z', { metaKey: true }); await jaAsi(r.id, ['Planos', 'Vídeos', 'Recursos']);
      igual(await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)), ['Planos', 'Vídeos', 'Recursos'], 'un ⌘Z no lo devuelve');
      igual(jaNombres(), ['Planos', 'Vídeos', 'Recursos'], 'la hoja tras el ⌘Z');
      // Esc halfway: as it was, the sheet open
      const tR2 = seQ('.pp-pl-tab[data-tab="ja-rec"]'), dx2 = seQ('.pp-pl-tab[data-tab]').getBoundingClientRect().left - tR2.getBoundingClientRect().left;
      const on1 = jaTab(), fin = await jaArrastrar(tR2, dx2, 0, { soltar: false }); ppTecla('Escape'); await espera(60); jaPtr(tR2, 'pointerup', fin.x, fin.y); tR2.click(); await espera(200);
      igual(jaTab(), on1, 'el clic que suelta tras Esc elige la pestaña');   // its release, later
      ok(seHoja(), 'Esc cierra la hoja'); igual(jaNombres(), ['Planos', 'Vídeos', 'Recursos'], 'Esc no lo cancela');
      ok(!qa('.pp-ov:not(.sale) .pp-pl-tab[data-tab]').some(t => t.style.transform || t.classList.contains('pp-or-mov')), 'Esc deja algo a medias');
      // a release that never comes (another window took the pointer): a new press, or the window lost, leaves all as it was
      { const t3 = seQ('.pp-pl-tab[data-tab="ja-rec"]'); await jaArrastrar(t3, -200, 0, { soltar: false }); D.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, pointerId: 31, button: 0, buttons: 1, clientX: 10, clientY: 10 })); await espera(150);
        ok(!t3.classList.contains('pp-or-mov') && !t3.style.transform, 'se queda pegado tras una pulsación nueva'); igual(jaNombres(), ['Planos', 'Vídeos', 'Recursos'], 'escribe sin soltar');
        jaPtr(t3, 'pointerup', 10, 10); await espera(60);
        await jaArrastrar(t3, -200, 0, { soltar: false }); W.dispatchEvent(new W.Event('blur')); await espera(150);
        ok(!t3.classList.contains('pp-or-mov') && !t3.style.transform, 'se queda pegado al perder la ventana'); jaPtr(t3, 'pointerup', 10, 10); t3.click(); await espera(150);
        igual(jaNombres(), ['Planos', 'Vídeos', 'Recursos'], 'escribe tras perder la ventana'); seQ('.pp-pl-tab[data-tab]').click(); await jaEn('Planos'); }
      // a ⌘Z halfway (the record and the sheet change under it): at the release, the sheet shows what the record keeps
      { await M.personal._p.cambiar(r.id, x => { const L = seAp(x, 'planos').pestanas; L.splice(1, 0, L.shift()); return x; }); await espera(200);   // Vídeos, Planos, Recursos
        const t4 = seQ('.pp-pl-tab[data-tab="ja-rec"]'); const f4 = await jaArrastrar(t4, -400, 0, { soltar: false });
        ppTecla('z', { metaKey: true }); await espera(250); jaPtr(t4, 'pointerup', f4.x, f4.y); await hasta(async () => { const g = await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)); return g[0] === 'Recursos' && json(jaNombres()) === json(g); }, 3000, 'donde se suelta');
        const g = await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)); igual(jaNombres(), g, 'la hoja no enseña lo guardado tras un ⌘Z a medias'); igual(g[0], 'Recursos', 'no queda donde se suelta');
        ppTecla('z', { metaKey: true }); await jaAsi(r.id, ['Planos', 'Vídeos', 'Recursos']); igual(jaNombres(), ['Planos', 'Vídeos', 'Recursos'], 'un ⌘Z tras soltar'); }
      // nothing could be written (the Mesa in pause: its cambiar keeps nothing): the sheet goes back to what is kept
      { const P = M.personal._p, c0 = P.cambiar; P.cambiar = async () => false;
        try { const t6 = seQ('.pp-pl-tab[data-tab="ja-rec"]'); await jaArrastrar(t6, -400, 0); await espera(300); } finally { P.cambiar = c0; }
        igual(jaNombres(), ['Planos', 'Vídeos', 'Recursos'], 'sin guardar, la hoja enseña un orden que no se guardó'); }
      // the dragged tab gone halfway: nothing written, nothing breaks
      { const t7 = seQ('.pp-pl-tab[data-tab="ja-rec"]'), f7 = await jaArrastrar(t7, -400, 0, { soltar: false }); const sitio = t7.nextSibling, padre = t7.parentNode; t7.remove(); jaPtr(D.body, 'pointerup', f7.x, f7.y); await espera(200);
        padre.insertBefore(t7, sitio); igual(await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)), ['Planos', 'Vídeos', 'Recursos'], 'escribe con la pestaña fuera de la hoja'); M.personal.render(); await espera(150); }
      // writing a shot's title: a drag ends the writing (what is written goes in), as a click elsewhere (D-209)
      { const ti = seQ('.pp-pl-tab[data-tab]'); if (!ti.classList.contains('on')) { ti.click(); await jaEn('Planos'); }
        ppRaton(seQ('.pp-pl-it .pp-pl-ti'), 'click', 1); await hasta(() => seHoja().querySelector('.pp-pl-ti[contenteditable]'), 3000, 'el título, escribiéndose'); ok(seQ('.pp-pl-ti[contenteditable]'), 'no escribe el título');
        const t5 = seQ('.pp-pl-tab[data-tab="ja-rec"]'); await jaArrastrar(t5, -400, 0); await jaAsi(r.id, ['Recursos', 'Planos', 'Vídeos']);
        ok(!seHoja().querySelector('[contenteditable]'), 'sigue escribiendo tras arrastrar'); igual(jaNombres()[0], 'Recursos', 'no se arrastra escribiendo');
        ppTecla('z', { metaKey: true }); await jaAsi(r.id, ['Planos', 'Vídeos', 'Recursos']); igual(jaNombres(), ['Planos', 'Vídeos', 'Recursos'], 'un ⌘Z tras arrastrar escribiendo'); }
      // renaming one: none is dragged
      seDbl(seQ('.pp-pl-tab[data-tab].on')); await hasta(() => seHoja().querySelector('.pp-pl-tn[contenteditable]'), 3000, 'el nombre, escribiéndose'); ok(seQ('.pp-pl-tn[contenteditable]'), 'no se renombra');
      { const t2 = seQ('button.pp-pl-tab[data-tab]'); await jaArrastrar(t2, 200, 0); await espera(150); }
      M.personal._p.editar(false); await espera(150);
      igual(await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)), ['Planos', 'Vídeos', 'Recursos'], 'se arrastra mientras se renombra');
      // «Ver como el cliente»: nothing moves
      seQ('[data-hj="vista"]').click(); await espera(150);
      { const ts = qa('.pp-ov:not(.sale) .pp-pl-tab[data-tab]'); if (ts.length > 1) await jaArrastrar(ts[ts.length - 1], -300, 0); await espera(150); }
      igual(await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)), ['Planos', 'Vídeos', 'Recursos'], 'se arrastra en «Ver como el cliente»');
      seQ('[data-hj="vista"]').click(); await espera(100);
      ppTecla('Escape'); await ppFuera();
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('JA5', 'El clic derecho de una pestaña de Planos da «Mover a la izquierda» y «Mover a la derecha» junto a «Borrar pestaña», apagada la que no se puede (D-201, D-518); cada una, un paso de ⌘Z; con el foco en la pestaña, ⇧F10 o la tecla de menú lo abren y el foco vuelve a ella; en «Ver como el cliente», sin menú', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await jaTres(); await seAbrir(r.id); await hasta(() => jaNombres().length === 3, 3000, 'sus tres pestañas');
      const t0 = seQ('.pp-pl-tab[data-tab]'); t0.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 })); await hasta(() => jaMenu().length, 3000, 'el menú');
      igual(jaMenu(), ['-Mover a la izquierda', 'Mover a la derecha', 'Borrar pestaña'], 'el menú de la primera');
      jaMenuElige('Mover a la derecha'); await jaAsi(r.id, ['Vídeos', 'Planos', 'Recursos']);
      igual(await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)), ['Vídeos', 'Planos', 'Recursos'], 'mover a la derecha');
      const tl = qa('.pp-ov:not(.sale) .pp-pl-tab[data-tab]')[2]; tl.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 })); await hasta(() => jaMenu().length, 3000, 'el menú');
      igual(jaMenu(), ['Mover a la izquierda', '-Mover a la derecha', 'Borrar pestaña'], 'el menú de la última');
      jaMenuElige('Mover a la izquierda'); await jaAsi(r.id, ['Vídeos', 'Recursos', 'Planos']);
      igual(await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)), ['Vídeos', 'Recursos', 'Planos'], 'mover a la izquierda');
      ppTecla('z', { metaKey: true }); await jaAsi(r.id, ['Vídeos', 'Planos', 'Recursos']);
      igual(await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)), ['Vídeos', 'Planos', 'Recursos'], 'un ⌘Z no deshace solo el último');
      // the record changes with the menu open (another tab, the iPhone): it moves from where the tab is at the click
      { const tp = qa('.pp-ov:not(.sale) .pp-pl-tab[data-tab]').find(t => t.textContent.includes('Planos')); tp.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 })); await espera(60);
        await M.personal._p.cambiar(r.id, x => { const L = seAp(x, 'planos').pestanas; L.push(L.splice(L.findIndex(p => p.nombre === 'Planos'), 1)[0]); return x; }); await espera(150);   // Vídeos, Recursos, Planos
        ok(qa('.pp-menu').length === 1, 'el menú se cierra al cambiar el registro'); jaMenuElige('Mover a la izquierda'); await jaAsi(r.id, ['Vídeos', 'Planos', 'Recursos']); igual(await jaGuardado(r.id, a => a.pestanas.map(p => p.nombre)), ['Vídeos', 'Planos', 'Recursos'], 'mueve desde donde estaba al abrir el menú');
        await M.personal._p.cambiar(r.id, x => { const L = seAp(x, 'planos').pestanas, o = ['Vídeos', 'Planos', 'Recursos']; L.sort((u, v) => o.indexOf(u.nombre) - o.indexOf(v.nombre)); return x; }); await espera(150); }
      // the keyboard
      const tv = seQ('.pp-pl-tab[data-tab]'); tv.focus(); jaTecla(tv, 'F10', { shiftKey: true }); await hasta(() => jaMenu().length, 3000, 'el menú');
      ok(qa('.pp-menu').length === 1, '⇧F10 no abre su menú'); jaMenuElige('Mover a la derecha'); await espera(300);
      igual(jaNombres(), ['Planos', 'Vídeos', 'Recursos'], 'desde el teclado');
      ok(D.activeElement && D.activeElement.matches('.pp-pl-tab') && D.activeElement.textContent.includes('Vídeos'), 'el foco no vuelve a la pestaña');
      jaTecla(D.activeElement, 'ContextMenu'); await hasta(() => jaMenu().length, 3000, 'el menú'); ok(qa('.pp-menu').length === 1, 'la tecla de menú no lo abre');
      jaTecla(D.activeElement, 'Escape'); await espera(60); ok(seHoja() && !qa('.pp-menu').length, 'Esc no cierra solo el menú');
      seQ('[data-hj="vista"]').click(); await espera(150);
      seQ('.pp-pl-tab[data-tab]').dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 })); await espera(60);
      ok(!qa('.pp-menu').length, 'menú en «Ver como el cliente»');
      seQ('[data-hj="vista"]').click(); await espera(100); ppTecla('Escape'); await ppFuera();
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('JA6', 'Los planos y vídeos de una pestaña se suben y se bajan con su asa (D-519): sale al pasar (con dos o más), un botón con nombre; arrastrarla los cambia de sitio dentro de la pestaña, un paso de ⌘Z; Esc cancela; sin asa en «Ver como el cliente»; el clic que escribe, la casilla y «+ Enlace» siguen', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await jaSes('Vídeos', [1, 3]); await seAbrir(r.id); await espera(150);
      seQ('.pp-pl-tab[data-tab]:nth-child(2)').click(); await hasta(() => jaItems().length === 3, 3000, 'los tres');
      igual(jaItems(), ['Vídeos 1', 'Vídeos 2', 'Vídeos 3'], 'de partida');
      const as = qa('.pp-ov:not(.sale) .pp-pl-it .pp-pl-asa'); igual(as.length, 3, 'un asa por vídeo');
      ok(as.every(a => a.tagName === 'BUTTON' && /^Mover /.test(a.getAttribute('aria-label'))), 'el asa no es un botón con nombre');
      igual(W.getComputedStyle(as[0]).opacity, '0', 'el asa se ve sin pasar');
      const its = qa('.pp-ov:not(.sale) .pp-pl-it'), dy = its[0].getBoundingClientRect().top - its[2].getBoundingClientRect().top;
      await jaArrastrar(as[2], 0, dy, { antes: async () => { ok(its[2].classList.contains('pp-or-mov') && /translateY\((\d|\.)/.test(its[0].style.transform), 'no se levanta o los demás no se apartan');
        const fb = W.getComputedStyle(its[2], '::before'); ok(fb.content !== 'none' && parseFloat(fb.left) <= -24, 'el fondo levantado no cubre su asa: ' + fb.left);   // the handle on its ground
        igual(W.getComputedStyle(its[2]).borderBottomColor, 'rgba(0, 0, 0, 0)', 'levantado, conserva su raya'); } });
      await espera(250);
      igual(jaItems(), ['Vídeos 3', 'Vídeos 1', 'Vídeos 2'], 'no queda donde se suelta');
      ok(its.every(x => x.isConnected), 'se redibujan los vídeos');
      igual(await jaGuardado(r.id, a => a.pestanas[1].items.map(i => i.titulo)), ['Vídeos 3', 'Vídeos 1', 'Vídeos 2'], 'lo guardado');
      igual(await jaGuardado(r.id, a => a.pestanas[0].items.map(i => i.titulo)), ['Planos 1'], 'toca otra pestaña');
      ppTecla('z', { metaKey: true }); await jaSon(['Vídeos 1', 'Vídeos 2', 'Vídeos 3']);
      igual(jaItems(), ['Vídeos 1', 'Vídeos 2', 'Vídeos 3'], 'un ⌘Z no lo devuelve');
      // Esc halfway
      { const a = qa('.pp-ov:not(.sale) .pp-pl-it .pp-pl-asa')[0], f = await jaArrastrar(a, 0, 200, { soltar: false }); ppTecla('Escape'); await espera(60); jaPtr(a, 'pointerup', f.x, f.y); await espera(200); }
      ok(seHoja(), 'Esc cierra la hoja'); igual(jaItems(), ['Vídeos 1', 'Vídeos 2', 'Vídeos 3'], 'Esc no cancela');
      // one alone: no handle; the click that writes and the checkbox, as before
      seQ('.pp-pl-tab[data-tab]').click(); await hasta(() => jaItems().length === 1, 3000, 'el único');
      ok(!qa('.pp-ov:not(.sale) .pp-pl-asa').length, 'asa con un solo plano');
      seQ('.pp-pl-tab[data-tab]:nth-child(2)').click(); await hasta(() => jaItems().length === 3, 3000, 'los tres');
      seQ('.pp-pl-it .pp-ck').click(); await hasta(() => jaGuardado(r.id, a => a.pestanas[1].items[0].hecho === true), 3000, 'la casilla');
      ok(await jaGuardado(r.id, a => a.pestanas[1].items[0].hecho === true), 'la casilla no marca');
      ok(seQ('.pp-pl-it [data-hj="en-mas"]'), 'sin «+ Enlace»');
      ppRaton(seQ('.pp-pl-it .pp-pl-ti'), 'click', 1); await hasta(() => seHoja().querySelector('.pp-pl-ti[contenteditable]'), 3000, 'el título, escribiéndose');
      ok(seQ('.pp-pl-ti[contenteditable]'), 'un clic en el título no lo escribe'); M.personal._p.editar(false); await hasta(() => !seHoja().querySelector('.pp-pl-ti[contenteditable]'), 3000, 'dejar de escribir');
      seQ('[data-hj="vista"]').click(); await hasta(() => !qa('.pp-ov:not(.sale) .pp-pl-asa').length, 3000, 'como el cliente');
      ok(!qa('.pp-ov:not(.sale) .pp-pl-asa').length, 'asa en «Ver como el cliente»');
      seQ('[data-hj="vista"]').click(); await hasta(() => qa('.pp-ov:not(.sale) .pp-pl-asa').length, 3000, 'de vuelta'); ppTecla('Escape'); await ppFuera();
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('JA7', 'El clic derecho de un plano o vídeo da «Subir» y «Bajar» junto a «Borrar plano / vídeo», apagado lo que no se puede (D-201, D-519); cada uno, un paso de ⌘Z; con el foco en su asa, ⇧F10 abre el menú y el foco vuelve a ella', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await jaSes('Planos', [3, 0]); await seAbrir(r.id); await hasta(() => jaItems().length === 3, 3000, 'los tres');
      const cm = el => el.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 }));
      cm(qa('.pp-ov:not(.sale) .pp-pl-it .pp-pl-ti')[0]); await hasta(() => jaMenu().length, 3000, 'el menú');
      igual(jaMenu(), ['-Subir', 'Bajar', 'Borrar plano'], 'el menú del primero');
      jaMenuElige('Bajar'); await jaSon(['Planos 2', 'Planos 1', 'Planos 3']);
      igual(jaItems(), ['Planos 2', 'Planos 1', 'Planos 3'], 'bajar');
      cm(qa('.pp-ov:not(.sale) .pp-pl-it .pp-pl-ti')[2]); await hasta(() => jaMenu().length, 3000, 'el menú');
      igual(jaMenu(), ['Subir', '-Bajar', 'Borrar plano'], 'el menú del último');
      jaMenuElige('Subir'); await jaSon(['Planos 2', 'Planos 3', 'Planos 1']);
      igual(jaItems(), ['Planos 2', 'Planos 3', 'Planos 1'], 'subir');
      ppTecla('z', { metaKey: true }); await jaSon(['Planos 2', 'Planos 1', 'Planos 3']); await hasta(async () => json(await jaGuardado(r.id, a => a.pestanas[0].items.map(i => i.titulo))) === json(jaItems()), 3000, 'lo guardado');
      igual(await jaGuardado(r.id, a => a.pestanas[0].items.map(i => i.titulo)), ['Planos 2', 'Planos 1', 'Planos 3'], 'un ⌘Z');
      const a = qa('.pp-ov:not(.sale) .pp-pl-it .pp-pl-asa')[1]; a.focus(); jaTecla(a, 'F10', { shiftKey: true }); await hasta(() => jaMenu().length, 3000, 'el menú');
      igual(jaMenu(), ['Subir', 'Bajar', 'Borrar plano'], '⇧F10 en el asa');
      jaMenuElige('Subir'); await espera(300);
      igual(jaItems(), ['Planos 1', 'Planos 2', 'Planos 3'], 'subir desde el teclado');
      ok(D.activeElement && D.activeElement.matches('.pp-pl-asa') && D.activeElement.closest('.pp-pl-it').querySelector('.pp-pl-ti').textContent === 'Planos 1', 'el foco no vuelve a su asa');
      // Intro or Espacio on its handle (a click): its menu, the handle in sight meanwhile
      const a2 = D.activeElement; igual(a2.getAttribute('aria-haspopup'), 'menu', 'el asa no dice que abre un menú'); a2.click(); await hasta(() => jaMenu().length, 3000, 'el menú');
      igual(jaMenu(), ['-Subir', 'Bajar', 'Borrar plano'], 'Intro en el asa no abre su menú');
      await espera(200); igual(a2.getAttribute('aria-expanded'), 'true', 'el asa no dice que su menú está abierto'); igual(W.getComputedStyle(a2).opacity, '1', 'el asa no se ve con su menú abierto');
      await M.personal._p.cambiar(r.id, x => { seAp(x, 'planos').pestanas[0].items[2].texto = 'otro'; return x; }); await espera(250);   // drawn again with the menu open
      igual(a2.isConnected && a2.getAttribute('aria-expanded'), 'true', 'un redibujo con el menú abierto lo esconde');
      jaTecla(D.activeElement, 'Escape'); await espera(80);
      ok(!qa('.pp-menu').length && !a2.hasAttribute('aria-expanded'), 'el asa sigue «abierta» con el menú cerrado');
      ppTecla('Escape'); await ppFuera();
    } finally { paginaCerrada(); await sinTareas(); }
  });

  // ---- ajustes-482 · lote 2 ----
  // la página «Ajustes» del iPhone (D-520, D-521), el engranaje de Hoy (D-522) y los Ajustes del iPhone (D-523)
  // the same node (igual() compares in JSON: two DOM nodes are always «{}», lección A482)
  const jbMismo = (a, b, msg) => ok(a === b, msg + ': ' + (a ? a.tagName + (a.dataset && a.dataset.aj ? ':' + a.dataset.aj : '') : 'nada'));
  const jbAj = () => W.document.querySelector('#movil main.mv-aj');
  const jbFila = k => W.document.querySelector(`#movil .mv-aj [data-aj="${k}"]`);
  const jbVal = k => { const f = jbFila(k), v = f && f.querySelector('.mv-aj-val'); return v ? mvTxt(v) : null; };
  const jbNota = k => { const f = jbFila(k), n = f && f.querySelector('.por'); return n && !n.hidden ? mvTxt(n) : ''; };
  const jbFilas = () => [...jbAj().querySelectorAll('.lista [data-aj]')].filter(x => !x.hidden).map(x => x.dataset.aj);
  // the cloud's state as the core would leave it (in the battery the cloud is off): «online» paints the notice again
  const jbNube = (fase, extra) => { Object.assign(M.movil._ST, { fase }, extra || {}); W.dispatchEvent(new W.Event('online')); };
  const jbEntrar = async () => {
    await irMovil('#hoy', '#movil .cifras');
    W.document.querySelector('#movil header [data-ir="ajustes"]').click();
    await hasta(() => W.location.hash === '#ajustes' && jbAj() && !jbAj().querySelector('.lugar') && jbFila('version'), 6000, '«Ajustes»'); await espera(150);
  };
  const jbSesion = email => M._in.supa()._sesion({ access_token: 'tok-jb', refresh_token: 'ref-jb', expires_in: 3600, user: { id: 'u-jb', email } });
  const jbVersion = v => async (u, o) => { W.__jbFetch = (W.__jbFetch || []).concat([[String(u), o && o.cache]]); return new W.Response(`<script src="mesa.js?v=${v}"></script>`, { status: 200 }); };

  prueba('JB1', 'La cabecera de Hoy lleva solo el engranaje (D-522): sin campana ni píldora; a la derecha, de 44 px, «Ajustes» para VoiceOver, el engranaje de Lucide; el aviso de la nube a su izquierda sin salirse a 375 px y, con todo bien, nada (ni «Al día»); tocarlo lleva a «Ajustes» sin escribir nada', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      await irMovil('#hoy', '#movil .cifras');
      ok(!W.document.querySelector('#movil .mv-tema') && !W.document.querySelector('#movil [data-ir="avisos"]'), 'siguen la píldora o la campana en Hoy');
      const fila = W.document.querySelector('#movil header .top-r .top-fila'), g = fila.querySelector('[data-ir="ajustes"]');
      ok(g && g.tagName === 'BUTTON', 'sin el engranaje');
      igual(g.getAttribute('aria-label'), 'Ajustes', 'su nombre');
      ok(g.querySelector('svg circle[r="3"]') && g.querySelector('svg path[d^="M9.671 4.136"]'), 'no es el engranaje de Lucide');
      const d = diana(g); ok(d.w >= 44 && d.h >= 44, 'su diana: ' + d.w + '×' + d.h);
      jbNube('apagada'); await espera(200);
      const ch = W.document.querySelector('#movil header .top-r .nube'), g2 = W.document.querySelector('#movil header .top-r [data-ir="ajustes"]');
      ok(ch && g2 && ch.getBoundingClientRect().right <= g2.getBoundingClientRect().left + 0.5, 'el aviso de la nube no va a la izquierda del engranaje');
      ok(g2.getBoundingClientRect().right <= W.innerWidth + 0.5 && ch.getBoundingClientRect().left >= 0, 'algo se sale a 375 px');
      const vis = [...g2.parentNode.children].filter(x => !x.hidden && x.getBoundingClientRect().width > 0);
      jbMismo(vis[vis.length - 1], g2, 'el engranaje no es lo último de la derecha');
      jbNube('turno', { sinSubir: 0, opsN: 0 }); await espera(200);
      ok(!W.document.querySelector('#movil header .nube') && !/Al día/.test(W.document.querySelector('#movil header').textContent), 'con todo bien sale algo arriba');
      const esc0 = contarEscrituras(), ls = () => json(Object.keys(W.localStorage).sort().map(k => [k, W.localStorage.getItem(k)])), ls0 = ls();
      W.document.querySelector('#movil header [data-ir="ajustes"]').click();
      await hasta(() => W.location.hash === '#ajustes' && jbAj() && !jbAj().querySelector('.lugar') && jbFila('version'), 6000, '«Ajustes»'); await espera(400);
      igual(esc0.total, 0, 'abrir «Ajustes» escribió: ' + esc0.de.join(', '));
      igual(ls(), ls0, 'abrir «Ajustes» tocó el localStorage');
    }, { w: 375, h: 667 });
  });

  prueba('JB2', 'La página «Ajustes» (D-520): «‹ Hoy», su título con su línea y el foco en él; sin pestañas abajo ni el aviso de la nube arriba; Apariencia, Avisos y Versión (Sincronización solo con algo que decir, Cuenta solo con sesión); cada fila que se toca, un botón de 44 px con su nombre; «‹ Hoy» vuelve', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      jbNube('turno', { sinSubir: 0, opsN: 0 });
      await jbEntrar();
      await hasta(() => jbVal('avisos'), 4000, 'los avisos, leídos');
      const main = jbAj();
      igual(mvTxt(main.querySelector('.titulo')), 'Ajustes Solo en este iPhone, salvo los avisos', 'su cabecera');
      jbMismo(W.document.activeElement, main.querySelector('h1'), 'el foco no está en el título');
      igual(mvTxt(W.document.querySelector('#movil header [data-a="atras"]')), 'Hoy', '«‹ Hoy»');
      ok(!W.document.querySelector('#movil .tabs'), 'lleva las pestañas de abajo');
      ok(!W.document.querySelector('#movil header .nube'), 'arriba el aviso de la nube');
      igual(jbFilas(), ['tema', 'avisos', 'version', 'buscar'], 'sus filas sin sesión y con todo bien');
      igual([jbVal('tema'), jbVal('avisos'), jbVal('version')], ['Como el iPhone', 'Apagados', 'Mesa ' + M.version], 'sus valores');
      ok(!/Al día/.test(main.textContent), '«Al día» en la página');
      for (const k of ['tema', 'avisos', 'buscar']) { const b = jbFila(k); ok(b.tagName === 'BUTTON' && b.getBoundingClientRect().height >= 44 && (b.getAttribute('aria-label') || mvTxt(b)), k + ': no es un botón de 44 px con su nombre'); }
      const r = W.document.querySelector('#movil main').getBoundingClientRect(); ok(r.right <= W.innerWidth + 0.5, 'la página se sale a 375 px');
      W.document.querySelector('#movil header [data-a="atras"]').click();
      await hasta(() => W.location.hash === '#hoy' && W.document.querySelector('#movil .cifras'), 6000, 'de vuelta a Hoy');
    }, { w: 375, h: 667 });
  });

  prueba('JB3', '«Sincronización» solo cuando hay algo que decir (D-520): las palabras y la acción del aviso de la nube, de la misma función; se pone al día con él, sin redibujar la página ni mover el foco; con todo bien no está; en «Ajustes» la cabecera no lo repite', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      jbNube('turno', { sinSubir: 0, opsN: 0 });
      await jbEntrar();
      ok(!jbFila('sync'), 'con todo bien, la fila «Sincronización»');
      const tema = jbFila('tema'); tema.focus();
      jbNube('apagada'); await espera(200);
      ok(jbFila('sync') && jbFila('tema') === tema, 'no sale, o redibujó la página');
      jbMismo(W.document.activeElement, tema, 'al aparecer movió el foco');
      igual([mvTxt(jbFila('sync').querySelector('.mv-aj-t')), jbVal('sync'), jbFila('sync').dataset.a], ['Sincronización', 'Sin nube', 'nube'], '«Sin nube»');
      igual(jbFilas(), ['tema', 'avisos', 'sync', 'version', 'buscar'], 'su sitio');
      ok(!W.document.querySelector('#movil header .nube'), 'la cabecera lo dice también');
      Object.defineProperty(W.navigator, 'onLine', { configurable: true, get: () => false });   // sin red de verdad: con la red bien es el servidor (D-683)
      try { jbNube('sin_conexion', { sinSubir: 2 }); await espera(200);
      igual([jbVal('sync'), jbFila('sync').dataset.a], ['Sin red · 2 sin subir', 'sinsubir'], 'sin conexión y con dos sin subir'); } finally { delete W.navigator.onLine; }
      jbNube('otra_cuenta', { sinSubir: 0 }); await espera(200);
      igual([jbVal('sync'), jbFila('sync').dataset.a], ['Otra cuenta', 'otracuenta'], '«Otra cuenta»');
      jbFila('sync').click(); await hojaCara('[data-a="salir"]', 'la hoja de «Otra cuenta»');
      W.document.querySelector('#movil .hoja [data-a="cerrarhoja"]').click(); await espera(400);
      jbNube('turno', { sinSubir: 0, opsN: 3 }); await espera(200);
      igual([jbVal('sync'), jbFila('sync').dataset.a], ['3 sin subir', 'sinsubir'], 'tres sin subir');
      tema.focus(); jbNube('turno', { sinSubir: 0, opsN: 0 }); await espera(200);
      ok(!jbFila('sync') && jbFila('tema') === tema && W.document.activeElement === tema, 'al irse redibujó o movió el foco');
      ok(!/Al día/.test(jbAj().textContent), '«Al día»');
      await irMovil('#hoy', '#movil .cifras'); jbNube('apagada'); await espera(200);
      ok(/Sin nube/.test(mvTxt(W.document.querySelector('#movil header .top-r .nube'))), 'en Hoy el aviso de la nube ya no sale');
    }, { w: 375, h: 667 });
  });

  prueba('JB4', '«Apariencia» desde «Ajustes» (D-520): su valor de ahora, la hoja de siempre; al elegir, el valor de la fila cambia en su sitio con la hoja abierta; se recuerda en este aparato y «Como el iPhone» vuelve a seguirlo', async () => {
    await tableroMovil();
    try {
      await enMovilPagina(async () => {
        const raizH = () => W.document.documentElement, sistema = W.matchMedia('(prefers-color-scheme: dark)').matches;
        await jbEntrar();
        const fila = jbFila('tema'); igual(jbVal('tema'), 'Como el iPhone', 'sin elegir');
        ok(/Apariencia/.test(fila.getAttribute('aria-label') || mvTxt(fila)), 'su nombre');
        fila.click(); const h = await hojaCara('[data-tema]', '«Apariencia»');
        igual([...h.querySelectorAll('[data-tema]')].map(b => b.dataset.tema), ['auto', 'claro', 'oscuro'], 'las filas de «Apariencia»');
        const otro = sistema ? 'claro' : 'oscuro', osc = otro === 'oscuro';
        h.querySelector(`[data-tema="${otro}"]`).click(); await espera(120);
        ok((raizH().dataset.theme === 'dark') === osc && W.localStorage.getItem('mesa-movil-tema') === otro, 'elegir no cambió el modo o no se recordó');
        ok(W.document.querySelector('#movil .hoja.on [data-tema]'), 'la hoja se cerró');
        igual(jbVal('tema'), osc ? 'Oscuro' : 'Claro', 'el valor de la fila no cambió en su sitio');
        ok(jbFila('tema') === fila, 'la fila se rehízo');
        h.querySelector('[data-tema="auto"]').click(); await espera(120);
        ok(W.localStorage.getItem('mesa-movil-tema') === null && (raizH().dataset.theme === 'dark') === sistema && jbVal('tema') === 'Como el iPhone', '«Como el iPhone» no vuelve a seguirlo');
      });
    } finally { try { W.localStorage.removeItem('mesa-movil-tema'); } catch (e) { /* */ } }
  });

  prueba('JB5', '«Avisos» desde «Ajustes» (D-520; sustituye en parte D-474): la fila cuenta lo encendido (sus casillas, D-646) o «Apagados»; una lectura fallida va sin dato; sin avisos, sin fila; abre la página de siempre, que vuelve a «‹ Ajustes» sin la píldora, también al abrirse directa en #avisos', async () => {
    await tableroMovil(); await M._test.avBorrarTodo();
    try {
      ok((await M.avisos.ajuste('pfalta', true)).ok && (await M.avisos.auto('fallo', true)).ok, 'no se encendieron');
      await enMovilPagina(async () => {
        await jbEntrar(); await hasta(() => jbVal('avisos'), 4000, 'los avisos, leídos');
        igual(jbVal('avisos'), '2 encendidos', 'la cuenta');
        jbFila('avisos').click();
        await hasta(() => W.location.hash === '#avisos' && W.document.querySelector('#movil .mv-av-s'), 6000, '«Avisos»'); await espera(200);
        igual(mvTxt(W.document.querySelector('#movil header [data-a="atras"]')), 'Ajustes', '«‹ Ajustes»');
        ok(!W.document.querySelector('#movil .mv-tema'), 'la píldora en «Avisos»');
        W.document.querySelector('#movil header [data-a="atras"]').click();
        await hasta(() => W.location.hash === '#ajustes' && jbFila('avisos'), 6000, 'de vuelta a «Ajustes»');
        // abierta directa en #avisos (la app vuelve a abrirse ahí): «‹ Ajustes» lleva a «Ajustes», y su «‹ Hoy», a Hoy
        W.history.replaceState(null, '', '#hoy'); await irMovil('#avisos', '#movil .mv-av-s');
        igual(mvTxt(W.document.querySelector('#movil header [data-a="atras"]')), 'Ajustes', 'directa: «‹ Ajustes»');
        W.document.querySelector('#movil header [data-a="atras"]').click();
        await hasta(() => W.location.hash === '#ajustes' && jbFila('version'), 6000, 'directa: a «Ajustes»');
        W.document.querySelector('#movil header [data-a="atras"]').click();
        await hasta(() => W.location.hash === '#hoy' && W.document.querySelector('#movil .cifras'), 6000, 'y a Hoy');
        // una lectura fallida va sin dato (nunca «Apagados»)
        const l0 = M.avisos.leer; M.avisos.leer = () => Promise.reject(new Error('jb'));
        try { await jbEntrar(); await espera(300); ok(jbFila('avisos') && jbVal('avisos') === '', 'una lectura fallida dice «' + jbVal('avisos') + '»'); } finally { M.avisos.leer = l0; }
        await irMovil('#hoy', '#movil .cifras');
        const t0 = M.avisos.texto; M.avisos.texto = undefined;
        try { await jbEntrar(); ok(!jbFila('avisos'), 'sin avisos, la fila'); } finally { M.avisos.texto = t0; }
      });
    } finally { await yeFin(); }
  });

  prueba('JB6', '«Buscar versión nueva» (D-521): pide movil.html sin caché y mira el ?v= de mesa.js; la misma, «Tienes la última» en la fila y no recarga; otra, recarga; sin conexión o si falla, lo dice y no recarga; con algo sin subir, la fila lo avisa antes de recargar', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      const f0 = W.fetch, C = M.movil._C, r0 = C.recargar; let recargas = 0; C.recargar = () => { recargas++; };
      try {
        jbNube('turno', { sinSubir: 0, opsN: 0 });
        await jbEntrar();
        igual(mvTxt(jbFila('buscar').querySelector('.mv-aj-t')), 'Buscar versión nueva', 'su texto');
        W.fetch = jbVersion(M.version); W.__jbFetch = [];
        jbFila('buscar').click(); await hasta(() => jbNota('buscar') === 'Tienes la última.', 4000, '«Tienes la última»');
        igual(recargas, 0, 'la misma versión recargó');
        ok(W.__jbFetch.length === 1 && /movil\.html/.test(W.__jbFetch[0][0]) && W.__jbFetch[0][1] === 'no-store', 'no pidió movil.html sin caché: ' + json(W.__jbFetch));
        W.fetch = jbVersion('9.99');
        jbFila('buscar').click(); await hasta(() => recargas === 1, 4000, 'recargar con otra versión');
        await jbEntrar();   // the page reloaded (here, only counted): a new visit
        W.fetch = () => Promise.reject(new TypeError('Failed to fetch'));
        jbFila('buscar').click(); await hasta(() => /No se pudo mirar/.test(jbNota('buscar')), 4000, 'si falla, lo dice');
        igual(recargas, 1, 'una petición fallida recargó');
        W.fetch = jbVersion('9.99'); W.dispatchEvent(new W.Event('offline')); await espera(150);
        W.__jbFetch = []; jbFila('buscar').click(); await hasta(() => /Sin conexión/.test(jbNota('buscar')), 4000, 'sin conexión, lo dice');
        ok(!W.__jbFetch.length && recargas === 1, 'sin conexión pidió o recargó');
        // con dos sin subir: avisa antes; otro toque recarga
        jbNube('turno', { sinSubir: 0, opsN: 2 }); await espera(150);
        jbFila('buscar').click(); await hasta(() => jbNota('buscar') === 'Hay una versión nueva. Los 2 cambios sin subir se quedan en este iPhone.', 4000, 'el aviso de lo sin subir');
        igual(recargas, 1, 'con algo sin subir recargó sin avisar');
        igual(mvTxt(jbFila('buscar').querySelector('.mv-aj-t')), 'Recargar', 'el botón no pasa a «Recargar»');
        jbFila('buscar').click(); await hasta(() => recargas === 2, 4000, 'el segundo toque no recarga');
      } finally { W.fetch = f0; C.recargar = r0; }
    }, { w: 375, h: 667 });
  });

  prueba('JB7', 'La cola de cambios del iPhone sobrevive a una recarga (D-521): lo que había queda en «sin subir» (nunca se aplica solo) y lo dicen el aviso de la nube y «Sincronización»', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      try {
        W.localStorage.setItem('mesa-movil-ops', JSON.stringify([{ id: 'opjb7', key, slot: 'r2', campo: 'fecha', valor: { dia: '2026-11-20', hora: '12:00' }, visto: '2026-11-04T12:00:00.000+01:00', at: Date.now(), estado: 'nueva' }]));
        await aMarco('../mesa/movil.html', () => W.MESA && W.MESA.movil && W.document.getElementById('movil') && !W.document.getElementById('movil').hidden && W.document.querySelector('#movil .titulo,#movil .lugar'), 'la cara otra vez');
        M = W.MESA;
        const cola = JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]');
        ok(cola.length === 1 && cola[0].id === 'opjb7' && cola[0].estado === 'quedo', 'la cola tras recargar: ' + json(cola));
        await irMovil('#hoy', '#movil .cifras');
        ok(/1 sin subir/.test(mvTxt(W.document.querySelector('#movil header .top-r .nube'))), 'arriba no dice «1 sin subir»');
        await jbEntrar();
        ok(/1 sin subir/.test(jbVal('sync') || ''), '«Sincronización» no lo dice: ' + jbVal('sync'));
        igual(M._in.localDay((await M._in.idbGet('boards', key)).slots.find(x => x.id === 'r2').date), '2026-11-04', 'lo que quedó se aplicó solo');
      } finally { W.localStorage.removeItem('mesa-movil-ops'); }
    });
  });

  prueba('JB8', '«Cuenta» (D-521): sin sesión no sale; con ella, el correo de la sesión (cortado con «…» si no cabe) y «Cerrar sesión» en terracota, que pregunta antes; «Ahora no» no sale; «Cerrar sesión» usa M.entrada.salir tal cual, una vez; con algo sin subir, la pregunta dice que se queda en este iPhone', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      const E = M.entrada, s0 = E && E.salir; let salidas = 0;
      try {
        jbNube('turno', { sinSubir: 0, opsN: 0 });
        await jbEntrar();
        ok(!jbFila('cuenta') && !jbFila('salir'), 'sin sesión, «Cuenta»');
        E.salir = async () => { salidas++; };
        W.localStorage.setItem('mesa-web-proyecto', JSON.stringify({ url: WB_URL, publica: 'sb_publishable_prueba' }));   // a project of this Mac's copy, never the real one
        jbSesion('una.direccion.de.correo.muy.larga.para.probar@ejemplo-inventado.test'); M.movil.pintar(); await hasta(() => jbFila('salir'), 4000, '«Cuenta» con sesión');
        igual(jbFilas().slice(-2), ['cuenta', 'salir'], 'su sitio');
        igual(jbVal('cuenta'), 'una.direccion.de.correo.muy.larga.para.probar@ejemplo-inventado.test', 'el correo');
        const v = jbFila('cuenta').querySelector('.mv-aj-val'), cs = W.getComputedStyle(v);
        ok(cs.textOverflow === 'ellipsis' && v.scrollWidth > v.clientWidth && jbFila('cuenta').getBoundingClientRect().right <= W.innerWidth + 0.5, 'el correo largo no se corta con «…» o se sale');
        const sal = jbFila('salir'); igual(mvTxt(sal), 'Cerrar sesión', 'su texto');
        igual(W.getComputedStyle(sal.querySelector('.mv-aj-t')).color, jrTok(sal, '--acc-ink'), '«Cerrar sesión» no va en terracota');   // al día a propósito (D-743): en oscuro, la terracota de una tarjeta es la de antes
        sal.click(); let h = await hojaCara('.mv-conf', 'la pregunta');
        igual(mvTxt(h.querySelector('.mv-conf-t')), '¿Cerrar sesión en este iPhone?', 'la pregunta');
        ok(!h.querySelector('.mv-conf-x'), 'sin nada sin subir dice algo más: ' + mvTxt(h));
        h.querySelector('[data-a2="no"]').click(); await espera(400);
        igual(salidas, 0, '«Ahora no» cerró la sesión');
        jbNube('turno', { sinSubir: 1, opsN: 2 }); await espera(150);
        jbFila('salir').click(); h = await hojaCara('.mv-conf', 'la pregunta otra vez');
        igual(mvTxt(h.querySelector('.mv-conf-x')), 'Los 3 cambios sin subir se quedan en este iPhone.', 'con tres sin subir');
        h.querySelector('[data-a2="si"]').click(); await hasta(() => salidas === 1, 3000, 'salir');
        await espera(200); igual(salidas, 1, 'salió más de una vez');
      } finally { if (E) E.salir = s0; try { M._in.supa()._sesion(null); } catch (e) { /* */ } W.localStorage.removeItem('mesa-web-proyecto'); }
    }, { w: 375, h: 667 });
  });

  prueba('JB9', 'Los textos que mandan a los Ajustes del iPhone no se confunden con esta página (D-523): sin permiso, «actívalo en los Ajustes del iPhone › Notificaciones › Mesa»', async () => {
    const src = await (await W.fetch('movil.js?jb9=' + Date.now(), { cache: 'no-store' })).text();
    ok(src.includes("'Sin permiso: actívalo en los Ajustes del iPhone › Notificaciones › Mesa.'"), 'el texto de «sin permiso»');
    ok(!src.includes('en Ajustes ›'), 'queda un «en Ajustes ›» sin «los Ajustes del iPhone»');
  });

  prueba('JB10', '«Buscar versión nueva» no recarga a destiempo (D-521; revisión en frío): si Kevin sale de «Ajustes» mientras mira, lo que llega después no recarga; al volver, nada de la visita anterior; con una hoja abierta no recarga y deja «Recargar»; mientras mira, un segundo toque no pide otra vez; sin respuesta, a los segundos (con el tope de verdad, por su señal) dice que no pudo', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      const f0 = W.fetch, C = M.movil._C, r0 = C.recargar, t0 = C.ajTope; let recargas = 0; C.recargar = () => { recargas++; };
      try {
        jbNube('turno', { sinSubir: 0, opsN: 0 });
        await jbEntrar();
        let suelta; W.__jbFetch = [];
        W.fetch = (u, o) => { W.__jbFetch.push(String(u)); return new Promise(r => { suelta = () => r(new W.Response('<script src="mesa.js?v=9.99"></script>', { status: 200 })); }); };
        jbFila('buscar').click(); await hasta(() => jbNota('buscar') === 'Mirando…', 3000, '«Mirando…»');
        ok(!jbFila('buscar').hasAttribute('aria-busy'), 'aria-busy sobre la nota que lee VoiceOver');
        jbFila('buscar').click(); await espera(150); igual(W.__jbFetch.length, 1, 'un segundo toque pidió otra vez');
        W.document.querySelector('#movil header [data-a="atras"]').click();
        await hasta(() => W.location.hash === '#hoy' && W.document.querySelector('#movil .cifras'), 6000, 'Hoy');
        suelta(); await espera(400);
        igual(recargas, 0, 'recargó con Kevin ya fuera de «Ajustes»');
        W.document.querySelector('#movil header [data-ir="ajustes"]').click();
        await hasta(() => W.location.hash === '#ajustes' && jbFila('buscar'), 6000, '«Ajustes» otra vez');
        igual([jbNota('buscar'), mvTxt(jbFila('buscar').querySelector('.mv-aj-t'))], ['', 'Buscar versión nueva'], 'lo de la visita anterior');
        ok(!jbFila('buscar').querySelector('.por').hidden, 'la nota no está para VoiceOver antes de decir algo');
        // con una hoja abierta cuando llega la nueva: no recarga; «Recargar» y su línea
        W.fetch = () => new Promise(r => { suelta = () => r(new W.Response('<script src="mesa.js?v=9.99"></script>', { status: 200 })); });
        jbFila('buscar').click(); await hasta(() => jbNota('buscar') === 'Mirando…', 3000, '«Mirando…» otra vez');
        jbFila('tema').click(); await hojaCara('[data-tema]', '«Apariencia»');
        suelta(); await espera(400);
        igual(recargas, 0, 'recargó con una hoja abierta');
        igual([jbNota('buscar'), mvTxt(jbFila('buscar').querySelector('.mv-aj-t'))], ['Hay una versión nueva.', 'Recargar'], 'lo que queda dicho');
        W.document.querySelector('#movil .hoja.on [data-a2="cerrar"]') ? W.document.querySelector('#movil .hoja.on [data-a2="cerrar"]').click() : W.document.querySelector('#movil .velo').click();
        await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'la hoja cerrada'); await espera(200);
        jbFila('buscar').click(); await hasta(() => recargas === 1, 3000, '«Recargar» no recarga');
        // sin respuesta: el tope (aquí acortado) dice que no pudo
        await jbEntrar(); C.ajTope = 300;
        W.fetch = (u, o) => { if (!o || !o.signal) return new Promise(() => {}); return new Promise((r, x) => { o.signal.addEventListener('abort', () => x(new W.DOMException('abort', 'AbortError'))); }); };   // sin señal, nunca contesta
        const t0 = Date.now(); jbFila('buscar').click(); await hasta(() => jbNota('buscar') === 'No se pudo mirar: inténtalo otra vez.', 3000, 'el tope');
        ok(Date.now() - t0 >= 250, 'dijo que no pudo antes del tope: ' + (Date.now() - t0) + ' ms');
        igual(recargas, 1, 'el tope recargó');
      } finally { W.fetch = f0; C.recargar = r0; C.ajTope = t0; }
    }, { w: 375, h: 667 });
  });

  prueba('JB11', 'El foco no se pierde con «Sincronización» (D-520; revisión en frío): si la fila con el foco se va (la nube vuelve a estar bien), el foco pasa al título; la hoja abierta desde ella vuelve, al cerrarse, al título o a la fila nueva', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      jbNube('apagada');
      await jbEntrar(); await hasta(() => jbVal('avisos'), 4000, 'los avisos, leídos'); await espera(200);   // la entrada, acabada: su foco ya está puesto
      const f = jbFila('sync'); ok(f, 'sin la fila «Sincronización»'); f.focus(); jbMismo(W.document.activeElement, f, 'la fila no coge el foco');
      Object.assign(M.movil._ST, { fase: 'turno', sinSubir: 0, opsN: 0 }); W.dispatchEvent(new W.Event('online'));   // el aviso se pinta en el acto
      jbMismo(W.document.activeElement, jbAj().querySelector('h1'), 'al irse la fila, el foco no pasó al título');
      await espera(200);
      ok(!jbFila('sync'), 'sigue la fila');
      jbMismo(W.document.activeElement, jbAj().querySelector('h1'), 'el foco no pasó al título');
      jbNube('apagada'); await espera(200);
      jbFila('sync').focus(); jbFila('sync').click(); await hasta(() => W.document.querySelector('#movil .hoja.on'), 3000, 'su hoja');   // un toque deja el foco en la fila
      jbNube('otra_cuenta'); await espera(200);
      igual(jbVal('sync'), 'Otra cuenta', 'la fila no cambió con la hoja abierta');
      W.document.querySelector('#movil .velo').click(); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'cerrar la hoja'); await espera(300);
      jbMismo(W.document.activeElement, jbFila('sync'), 'al cerrar, el foco no volvió a la fila nueva');
      // un dibujo entero (aquí, otra apariencia) en el que la fila con el foco ya no tiene nada que decir
      jbFila('sync').focus(); Object.assign(M.movil._ST, { fase: 'turno', sinSubir: 0, opsN: 0 });
      W.localStorage.setItem('mesa-movil-tema', 'oscuro'); M.movil.pintar(); await espera(300);
      ok(!jbFila('sync'), 'sigue la fila tras el dibujo');
      jbMismo(W.document.activeElement, jbAj().querySelector('h1'), 'tras un dibujo entero, el foco no pasó al título');
      W.localStorage.removeItem('mesa-movil-tema');
      jbNube('turno', { sinSubir: 0, opsN: 0 });
    }, { w: 375, h: 667 });
  });

  prueba('JB12', '«Avisos» en «Ajustes» se pinta aunque otro dibujo llegue antes (D-520; revisión en frío): la lectura de esta visita pone su valor en su sitio; el foco, en el título; lo que se cambia en su sitio no rehace la página en el siguiente repintado', async () => {
    await tableroMovil(); await M._test.avBorrarTodo();
    try {
      ok((await M.avisos.ajuste('pfalta', true)).ok, 'no se encendió');
      await enMovilPagina(async () => {
        jbNube('turno', { sinSubir: 0, opsN: 0 });
        await irMovil('#hoy', '#movil .cifras');
        const l0 = M.avisos.leer; let suelta; M.avisos.leer = () => new Promise(r => { suelta = () => r(l0()); });
        try {
          W.document.querySelector('#movil header [data-ir="ajustes"]').click();
          await hasta(() => W.location.hash === '#ajustes' && jbFila('avisos'), 6000, '«Ajustes»');
          igual(jbVal('avisos'), '', 'con la lectura en curso dice algo');
          M.movil.pintar(); await espera(150);   // otro dibujo (un releer) mientras lee
          suelta(); await hasta(() => jbVal('avisos') === '1 encendido', 3000, 'su valor tras la lectura');
          jbMismo(W.document.activeElement, jbAj().querySelector('h1'), 'el foco no está en el título');
        } finally { M.avisos.leer = l0; }
        const fila = jbFila('tema');
        fila.click(); await hojaCara('[data-tema]', '«Apariencia»');
        const a0 = M.avisos.ajustes; M.avisos.ajustes = () => { const x = JSON.parse(JSON.stringify(a0())); x.auto.hfalta = true; return x; };   // como si la nube trajera otro encendido con la hoja abierta
        try {
          W.document.querySelector('#movil .hoja.on [data-tema="oscuro"]').click(); await espera(200);
          igual(jbVal('avisos'), '2 encendidos', 'al elegir, la fila «Avisos» se quedó con la cuenta vieja');
          W.document.querySelector('#movil .velo').click(); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'cerrar'); await espera(200);
          W.dispatchEvent(new W.Event('online')); M.movil.pintar(); await espera(300);
          ok(jbFila('tema') === fila && jbVal('tema') === 'Oscuro', 'el repintado rehízo la página o perdió «Oscuro»');
        } finally { M.avisos.ajustes = a0; }
        W.localStorage.removeItem('mesa-movil-tema');
      });
    } finally { await yeFin(); }
  });

  prueba('JB13', '«Cerrar sesión» sin red no sale; con red, una vez y con su señal (D-521; revisión en frío): sin conexión, una hoja lo dice y no cierra nada; al confirmar, la fila dice «Cerrando sesión…» apagada y un segundo toque no vuelve a preguntar', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      const E = M.entrada, s0 = E && E.salir; let salidas = 0, suelta;
      try {
        jbNube('turno', { sinSubir: 0, opsN: 0 });
        W.localStorage.setItem('mesa-web-proyecto', JSON.stringify({ url: WB_URL, publica: 'sb_publishable_prueba' }));
        jbSesion('kevin.prueba@ejemplo-inventado.test');
        await jbEntrar(); await hasta(() => jbFila('salir'), 4000, '«Cerrar sesión»');
        E.salir = () => { salidas++; return new Promise(r => { suelta = r; }); };
        W.dispatchEvent(new W.Event('offline')); await espera(150);
        jbFila('salir').click(); let h = await hojaCara('.mv-conf', 'la hoja sin red');
        igual(mvTxt(h.querySelector('.mv-conf-t')), 'Sin conexión', 'su título');
        igual(mvTxt(h.querySelector('.mv-conf-x')), 'Para cerrar la sesión hace falta red: así se cierra también en el servidor.', 'su línea');
        ok(!h.querySelector('[data-a2="si"]'), 'sin red deja cerrar');
        h.querySelector('[data-a2="no"]').click(); await espera(400); igual(salidas, 0, 'sin red salió');
        W.dispatchEvent(new W.Event('online')); await espera(150);
        jbFila('salir').click(); h = await hojaCara('.mv-conf', 'la pregunta');
        h.querySelector('[data-a2="si"]').click(); await hasta(() => salidas === 1, 3000, 'salir');
        const f = jbFila('salir'); ok(f.disabled && mvTxt(f) === 'Cerrando sesión…', 'la fila no lo dice: ' + mvTxt(f));
        jbMismo(W.document.activeElement, jbAj().querySelector('h1'), 'al confirmar, el foco no pasó al título');
        M.movil._C.ajsalir(); await espera(300); ok(!W.document.querySelector('#movil .hoja.on') && salidas === 1, 'un segundo toque preguntó o salió otra vez');
        W.localStorage.setItem('mesa-movil-tema', 'oscuro'); M.movil.pintar(); await espera(300); W.localStorage.removeItem('mesa-movil-tema');   // un dibujo entero mientras sale
        ok(jbFila('salir') && jbFila('salir').disabled && mvTxt(jbFila('salir')) === 'Cerrando sesión…' && jbVal('cuenta') === 'kevin.prueba@ejemplo-inventado.test', 'un dibujo quitó «Cerrando sesión…» o la cuenta');
        suelta();
      } finally { if (E) E.salir = s0; try { M._in.supa()._sesion(null); } catch (e) { /* */ } W.localStorage.removeItem('mesa-web-proyecto'); }
    }, { w: 375, h: 667 });
  });

  prueba('JB14', 'A 375 px el aviso más largo de «Sincronización» no se corta (D-520; revisión en frío): con algo sin subir, la cuenta va en su propia línea, sin el «·» a la vista, dentro de su fila; el engranaje de Hoy acaba a 16 px del borde, como lo demás', async () => {
    await tableroMovil();
    await enMovilPagina(async () => {
      jbNube('turno', { sinSubir: 0, opsN: 0 });
      await irMovil('#hoy', '#movil .cifras');
      const svg = W.document.querySelector('#movil header [data-ir="ajustes"] svg').getBoundingClientRect();
      ok(Math.abs(W.innerWidth - svg.right - 16) <= 1.5, 'el engranaje acaba a ' + Math.round(W.innerWidth - svg.right) + ' px del borde');
      await jbEntrar();
      for (const [fase, extra] of [['sin_codigo', { sinSubir: 12 }], ['vieja', { sinSubir: 12 }], ['otra_cuenta', { sinSubir: 12 }]]) {
        jbNube(fase, extra); await espera(200);
        const v = jbFila('sync').querySelector('.mv-aj-val'), r = jbFila('sync').getBoundingClientRect();
        ok(/12 sin subir$/.test(mvTxt(v)) && v.scrollWidth <= v.clientWidth + 1 && v.getBoundingClientRect().right <= r.right && r.right <= W.innerWidth + 0.5, fase + ': «' + mvTxt(v) + '» se corta o se sale');
        const q = v.querySelector('.mv-aj-q'); ok(q && mvTxt(q) === '· 12 sin subir' && q.getBoundingClientRect().top > v.firstChild.parentNode.getBoundingClientRect().top + 4 && W.getComputedStyle(q.querySelector('.mv-aj-p')).position === 'absolute', fase + ': la cuenta no va en su línea, o su «·» se ve');
      }
      jbNube('turno', { sinSubir: 0, opsN: 0 });
    }, { w: 375, h: 667 });
  });

  // ---- ajustes-482 · lote 3 ----
  // Cobros puntuales en un cliente mensual (D-524 a D-526): el núcleo, «Cobros puntuales» en «Editar cliente», que cuenta en todo
  // y lo que ve el cliente. Un mensual con su acuerdo de cada mes (500 € + IVA, día 5, a 15 días, desde octubre) y el reloj el
  // 2 de diciembre de 2026.
  const jcSes = o => M.sesiones._test.crear({ cliente: CLIENTE, ...o });
  async function jcBase() {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-12-02T10:00:00+01:00');
    await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js'); await M._test.cobBorrarTodo();
    const a = await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true }); ok(a && a.ok, 'el acuerdo: ' + json(a));
  }
  const jcFin = async () => { relojVuelve(); M._in.closeDetail(); await vistaCliente(false); paginaCerrada(); await M._test.cobBorrarTodo(); await sinTareas(); if ((await M.clients()).some(c => c.id === CLIENTE2)) await M.removeClient(CLIENTE2); };
  const jcCob = () => q('.detail[data-dlg="editclient"] .co-ac-pun');
  async function jcMenu() {
    const b = await hasta(() => q('.detail .co-ac-pun [data-co="nuevo-ses"]'), 3000, '«+ Cobro» en «Cobros puntuales»'); b.click();
    return hasta(() => qa('.pp-menu button[data-a]').length ? qa('.pp-menu button[data-a]') : null, 3000, 'su menú');
  }
  prueba('JC1', 'Un cobro puntual de un cliente mensual, en el núcleo (D-524): MESA.cobros.cargar acepta uno libre (sin sesión, con su concepto) y el de una de sus sesiones, también en un cliente de solo contenido; nunca el de una reunión ni uno sin decir su periodo; viaja en «Exportar» y vuelve', async () => {
    await jcBase();
    try {
      const sv = await jcSes({ txt: 'Sesión de vídeo JC1', clase: 'video', fecha: '2026-12-12', hora: '10:00' }), re = await jcSes({ txt: 'Reunión JC1', clase: 'reunion', fecha: '2026-12-01', hora: '12:00' });
      const r = await M.cobros.cargar([{ id: 'jc1-l', cliente: CLIENTE, periodo: '', concepto: 'Edición extra JC1', importe: 145.2, base: 120, iva: 21 }, { id: 'jc1-s', cliente: CLIENTE, periodo: sv.id, importe: 423.5, base: 350, iva: 21, factura: 'JC-1', emitida: '2026-12-01', vence: '2026-12-16' }]);
      ok(r && r.ok, 'cargar no acepta un cobro puntual de un mensual: ' + json(r));
      const v = M.cobros.ver(CLIENTE), l = v.find(x => x.id === 'jc1-l'), s = v.find(x => x.id === 'jc1-s');
      igual([l && l.periodo, l && l.concepto, l && l.estado, s && s.concepto, s && s.estado], ['', 'Edición extra JC1', 'sinemitir', 'Sesión de vídeo JC1', 'pendiente'], 'los dos cobros');
      igual(CB().get('jc1-l').creada, '2026-12-02', 'el libre sin su día de creación');
      ok((await M.cobros.cargar([{ cliente: CLIENTE, periodo: re.id, importe: 50 }])).error, 'una reunión con cobro');
      ok((await M.cobros.cargar([{ cliente: CLIENTE, concepto: 'Sin periodo', importe: 10 }])).error, 'sin decir su periodo hace un cobro libre');
      await M.addClient({ id: CLIENTE2, name: NOMBRE2 }); await M.updateClient(CLIENTE2, { servicio: 'contenido' });
      const c2 = await M.cobros.cargar([{ id: 'jc1-c', cliente: CLIENTE2, periodo: '', concepto: 'Vídeo extra JC1', importe: 200 }]); ok(c2 && c2.ok, 'un cliente de solo contenido: ' + json(c2));
      // it travels
      const x = await M.exportAll({ returnBlob: true }), j = JSON.parse(await x.text()), cj = (j.cobros || []).find(y => y.id === 'jc1-l');
      ok(cj && cj.cliente === CLIENTE && cj.periodo === '' && cj.concepto === 'Edición extra JC1', 'no viaja: ' + json(cj));
      await M._test.cobBorrarTodo(); ok(!M.cobros.ver(CLIENTE).length, 'no se vació');
      const im = await M.importData(x, { confirm: false }); ok(!im || !im.error, 'importar falla: ' + json(im));
      await hasta(() => M.cobros.ver(CLIENTE).some(y => y.id === 'jc1-l' && y.concepto === 'Edición extra JC1') && M.cobros.ver(CLIENTE2).some(y => y.id === 'jc1-c'), 3000, 'que vuelvan');
    } finally { await jcFin(); }
  });
  prueba('JC2', 'Un cobro puntual nunca es «la próxima factura» (D-524): con la de diciembre emitida, el cobro de una de sus sesiones con emisión el día 20 no cambia «Próxima factura» de «Tus pagos» (la de enero, el 5) ni la próxima emisión que se envía a su web', async () => {
    await jcBase();
    try {
      const sv = await jcSes({ txt: 'Sesión de vídeo JC2', clase: 'video', fecha: '2026-12-12', hora: '10:00' });
      const r = await M.cobros.cargar([{ id: 'jc2-d', cliente: CLIENTE, periodo: '2026-12', importe: 605, base: 500, iva: 21, factura: 'JC-2', emitida: '2026-12-01', vence: '2026-12-16' },
        { id: 'jc2-p', cliente: CLIENTE, periodo: sv.id, importe: 121, base: 100, iva: 21, emitida: '2026-12-20', vence: '2027-01-04' }]); ok(r && r.ok, 'cargar: ' + json(r));
      const p = CB().proxima(CLIENTE, '2026-12-02'); igual([p && p.emitida, p && p.mes], ['2027-01-05', '2027-01'], 'la próxima factura');
      await hasta(() => M.web && M.web.paquete, 8000, 'web.js');
      const P = await M.web.paquete(M._in.S); igual(P.cliente.proxima_emision, '2027-01-05', 'la próxima emisión que se envía');
      await vistaCliente(true); M._in.render();
      const px = await hasta(() => q('.main > .vc-lado [data-vc="pagos"] .co-vprox'), 3000, '«Próxima factura»');
      ok(/5 ene/.test(px.textContent) && !/20 dic/.test(px.textContent), '«Próxima factura»: ' + px.textContent);
    } finally { await jcFin(); }
  });
  prueba('JC3', '«Cobros puntuales» en «Editar cliente» de un mensual (D-525): bajo sus acuerdos, siempre, con «+ Cobro», el menú del esporádico (sus sesiones sin cobro, nunca una reunión, y «Otro concepto…») también abierto desde su tablero sin pasar por la página personal; nace sin fechas, sin importe, con el IVA del cliente y el foco donde toca; su concepto se escribe en la fila, también el de una sesión; su primera columna, «Concepto»; recoge lo que era «Otras facturas»; sin acuerdos, «Facturas» y debajo «Cobros puntuales»; «+ Factura» no lo mira', async () => {
    await jcBase();
    try {
      const sv = await jcSes({ txt: 'Sesión de vídeo JC3', clase: 'video', fecha: '2026-12-12', hora: '10:00' }), sf = await jcSes({ txt: 'Sesión de fotos JC3', clase: 'foto', fecha: '2026-12-03', hora: '11:00' });
      const re = await jcSes({ txt: 'Reunión JC3', clase: 'reunion', fecha: '2026-12-01', hora: '12:00' });
      ok((await M.cobros.cargar([{ id: 'jc3-f', cliente: CLIENTE, periodo: sf.id, importe: 242, base: 200, iva: 21 }, { id: 'jc3-ago', cliente: CLIENTE, periodo: '2026-08', importe: 400, factura: 'JC-0', emitida: '2026-08-05', vence: '2026-08-20', cobrada: '2026-08-12' },
        ...['10', '11'].map(m => ({ id: 'jc3-' + m, cliente: CLIENTE, periodo: '2026-' + m, importe: 605, base: 500, iva: 21, emitida: `2026-${m}-05`, vence: `2026-${m}-20`, cobrada: `2026-${m}-15` }))])).ok, 'cargar');
      // from its board, the personal page never seen: its sessions are read
      paginaCerrada(); M.personal._p.TK.clear();
      await CB().dlgCliente(CLIENTE, 'cobros');
      const sec = await hasta(jcCob, 3000, '«Cobros puntuales»');
      igual(sec.querySelector('.co-ac-h b').textContent, 'Cobros puntuales', 'su título');
      ok(!/Otras facturas/.test(q('.detail .co-pane').textContent), 'sigue «Otras facturas»');
      igual(sec.querySelector('thead th').textContent, 'Concepto', 'su primera columna');
      ok(sec.querySelector('tr.co-f[data-id="jc3-ago"]') && !sec.querySelector('tr.co-f[data-id="jc3-ago"] [data-co="con"]') && /Agosto/.test(sec.querySelector('tr.co-f[data-id="jc3-ago"] .co-m').textContent), 'la de un mes fuera de los acuerdos');
      igual(q('.detail [data-co="nueva"]').dataset.m, '2026-12', '«+ Factura» mira un cobro puntual');
      let it = await jcMenu(); igual(it.map(x => x.dataset.a), [sv.id, '__libre'], 'el menú de «+ Cobro»'); ok(re && /Otro concepto/.test(it[1].textContent), 'sin «Otro concepto…»');
      it[0].click();
      const c = await hasta(() => M.cobros.ver(CLIENTE).find(x => x.periodo === sv.id), 3000, 'el cobro de la sesión');
      igual([c.concepto, c.importe, c.iva, c.emitida, c.vence], ['Sesión de vídeo JC3', 0, 21, '', ''], 'cómo nace');
      await hasta(() => D.activeElement === q(`tr.co-f[data-id="${c.id}"] [data-co="imp"]`), 2000, 'el foco en su importe');
      const con = q(`tr.co-f[data-id="${c.id}"] [data-co="con"]`); ok(con && con.value === 'Sesión de vídeo JC3', 'su concepto no se escribe en la fila');
      coCambiar(con, '  Grabación   extra JC3 '); await hasta(() => CB().get(c.id).concepto === 'Grabación extra JC3', 2000, 'su concepto');
      // «Otro concepto…» with the client's «Sin IVA»
      ok((await M.cobros.sinIva(CLIENTE, true)).ok, 'Sin IVA');
      it = await jcMenu(); igual(it.map(x => x.dataset.a), ['__libre'], 'una sesión con su cobro sigue en el menú'); it[0].click();
      const l = await hasta(() => M.cobros.ver(CLIENTE).find(x => x.periodo === ''), 3000, 'el cobro libre');
      igual([l.concepto, l.importe, l.iva], ['', 0, 0], 'el libre con el IVA del cliente');
      await hasta(() => D.activeElement === q(`tr.co-f[data-id="${l.id}"] [data-co="con"]`), 2000, 'el foco en su concepto');
      await M.cobros.sinIva(CLIENTE, false);
      // without agreements: «Facturas» and below «Cobros puntuales»
      M._in.closeDetail(); await M._test.cobBorrarTodo();
      ok((await M.cobros.cargar([{ id: 'jc3-nov', cliente: CLIENTE, periodo: '2026-11', importe: 400 }, { id: 'jc3-l2', cliente: CLIENTE, periodo: '', concepto: 'Libre JC3', importe: 50 }])).ok, 'cargar sin acuerdos');
      await CB().dlgCliente(CLIENTE, 'cobros'); const s2 = await hasta(jcCob, 3000, '«Cobros puntuales» sin acuerdos');
      const fa = qa('.detail .co-ac-sin:not(.co-ac-pun)');
      igual(fa.map(x => x.querySelector('.co-ac-h b').textContent), ['Facturas'], 'sin acuerdos, «Facturas»');
      ok(fa[0].querySelector('tr.co-f[data-id="jc3-nov"]') && !fa[0].querySelector('tr.co-f[data-id="jc3-l2"]') && s2.querySelector('tr.co-f[data-id="jc3-l2"]') && fa[0].compareDocumentPosition(s2) & 4, 'qué va en cada una');
    } finally { await jcFin(); }
  });
  prueba('JC4', 'Un cobro puntual cuenta en todo (D-525, D-526): retrasado, es la línea de cobro del cliente, «Pendiente» de Clientes y una línea de «Se ha pasado» que dice «Factura de» y su concepto tal como se escribió; en el iPhone, lo que se marca cobrado; un mes sigue en minúsculas', async () => {
    await jcBase();
    try {
      const sv = await jcSes({ txt: 'Sesión de vídeo JC4', clase: 'video', fecha: '2026-11-08', hora: '10:00' });
      ok((await M.cobros.cargar([{ id: 'jc4-p', cliente: CLIENTE, periodo: sv.id, importe: 423.5, base: 350, iva: 21, emitida: '2026-11-01', vence: '2026-11-16' },
        { id: 'jc4-nov', cliente: CLIENTE, periodo: '2026-11', importe: 605, base: 500, iva: 21, emitida: '2026-11-05', vence: '2026-11-20' }])).ok, 'cargar');
      const lin = CB().linea(CLIENTE, '2026-12-02'); ok(lin && lin.k === 'tarde' && lin.id === 'jc4-p' && /^Retrasada 16 días · /.test(lin.txt), 'la línea de cobro: ' + json(lin));
      igual(CB().totales('2026-12-02').pendiente, 1028.5, 'Pendiente de Clientes');
      const pc = CB().porCobrar(CLIENTE, '2026-12-02'); igual(pc.map(x => [x.id, x.nombre, x.estado]), [['jc4-p', 'Sesión de vídeo JC4', 'retrasada'], ['jc4-nov', 'Noviembre', 'retrasada']], 'lo que se marca cobrado en el iPhone');
      await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false }, avTareas: false }); await M.personal.render();
      const av = await hasta(() => q('.pp-grupo[data-cat="pasado"] .pp-av[data-pp="cobro"][data-id="jc4-p"]'), 3000, 'su línea en «Se ha pasado»');
      ok(/^Factura de Sesión de vídeo JC4 · /.test(av.querySelector('.pp-nm b').textContent), 'su concepto, tal como se escribió: ' + av.querySelector('.pp-nm b').textContent);
      const mv = q('.pp-grupo[data-cat="pasado"] .pp-av[data-pp="cobro"][data-id="jc4-nov"] .pp-nm b'); ok(mv && /^Factura de noviembre · /.test(mv.textContent), 'el mes: ' + (mv && mv.textContent));
      igual(CB().nombreFrase(CB().get('jc4-p')), 'Sesión de vídeo JC4', 'el núcleo');
    } finally { await jcFin(); }
  });
  prueba('JC5', 'Lo que ve el cliente de un cobro puntual (D-525, D-526): emitido, en «Tus pagos» de su «Vista cliente» y en lo que se envía a su web, con su concepto y sin mes; sin emitir, nunca; un concepto con el nombre de otro cliente se nombra al enviar por su concepto, se corrige en su fila y ya va', async () => {
    await jcBase();
    try {
      await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
      const sv = await jcSes({ txt: 'Sesión de vídeo JC5', clase: 'video', fecha: '2026-11-26', hora: '10:00' });
      ok((await M.cobros.cargar([{ id: 'jc5-p', cliente: CLIENTE, periodo: sv.id, concepto: 'Sesión con ' + NOMBRE2, importe: 423.5, base: 350, iva: 21, emitida: '2026-11-28', vence: '2026-12-13' },
        { id: 'jc5-l', cliente: CLIENTE, periodo: '', concepto: 'Edición extra JC5', importe: 145.2, base: 120, iva: 21 }])).ok, 'cargar');
      await hasta(() => M.web && M.web.paquete, 8000, 'web.js');
      let P = await M.web.paquete(M._in.S);
      const pg = P.pagos.find(x => x.id === 'jc5-p'); ok(pg && pg.periodo === null && pg.concepto === 'Sesión con ' + NOMBRE2 && pg.importe_cent === 42350, 'el pago que se envía: ' + json(pg));
      ok(!P.pagos.some(x => x.id === 'jc5-l'), 'uno sin emitir se envía');
      ok(P.problemas.some(m => m.startsWith(`cobro «Sesión con ${NOMBRE2}»: nombra a otro cliente`)), 'no lo nombra por su concepto: ' + json(P.problemas));
      // corrected in its row
      await CB().dlgCliente(CLIENTE, 'cobros'); const con = await hasta(() => q('tr.co-f[data-id="jc5-p"] [data-co="con"]'), 3000, 'su concepto en su fila');
      coCambiar(con, 'Sesión de la terraza JC5'); await hasta(() => CB().get('jc5-p').concepto === 'Sesión de la terraza JC5', 2000, 'su concepto');
      M._in.closeDetail();
      P = await M.web.paquete(M._in.S); igual(P.problemas, [], 'sigue nombrando a otro cliente');
      // «Tus pagos»
      await vistaCliente(true); M._in.render();
      const vp = await hasta(() => q('.main > .vc-lado [data-vc="pagos"] .co-vl'), 3000, '«Tus pagos»');
      const li = vp.querySelector('li[data-id="jc5-p"]'); ok(li && /^Sesión de la terraza JC5 · 423,50 €/.test(li.querySelector('.m').textContent), 'en «Tus pagos»: ' + (li && li.textContent));
      ok(!vp.querySelector('li[data-id="jc5-l"]'), 'uno sin emitir en «Tus pagos»');
    } finally { await jcFin(); }
  });

  prueba('JC6', 'Redibujar «Cobros» mientras se escribe un concepto no lo pierde (D-525; de la revisión en frío): el mismo campo, con el foco, lo escrito y su ancho; Enter guarda lo escrito', async () => {
    await jcBase();
    try {
      ok((await M.cobros.cargar([{ id: 'jc6-l', cliente: CLIENTE, periodo: '', concepto: 'Edición JC6', importe: 100 }, { id: 'jc6-o', cliente: CLIENTE, periodo: '2026-10', importe: 605, base: 500, iva: 21 }])).ok, 'cargar');
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(jcCob, 3000, '«Cobros puntuales»');
      const ta = q('tr.co-f[data-id="jc6-l"] [data-co="con"]'); ta.focus(); ta.value = 'Edición extra a medias JC6'; ta.dispatchEvent(new W.Event('input', { bubbles: true }));
      const ancho = () => ta.parentNode.dataset.cv ?? ta.parentNode.dataset.v;   // before D-525's fix it was data-v (a key of morfar)
      igual(ancho(), 'Edición extra a medias JC6', 'su ancho sigue lo escrito');
      // another cobro saved meanwhile (another tab, the iPhone): «Cobros» is drawn again
      await CB().parche('jc6-o', { factura: 'JC-6' });
      await hasta(() => q('tr.co-f[data-id="jc6-o"] [data-co="num"]').value === 'JC-6', 3000, 'redibujado');
      ok(q('tr.co-f[data-id="jc6-l"] [data-co="con"]') === ta && ta.isConnected && D.activeElement === ta, 'el mismo campo, con el foco');
      igual([ta.value, ancho()], ['Edición extra a medias JC6', 'Edición extra a medias JC6'], 'lo escrito y su ancho');
      ta.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await hasta(() => CB().get('jc6-l').concepto === 'Edición extra a medias JC6', 2000, 'Enter guarda lo escrito');
    } finally { await jcFin(); }
  });

  prueba('JC7', 'El concepto de un cobro sin mes (D-525, D-526; de la revisión en frío): sin tocar, Enter no lo reescribe; hasta 120, como MESA.cobros.cargar; vaciado, vuelve el que tenía; sin concepto, «Factura de cobro», en minúscula', async () => {
    await jcBase();
    try {
      const sv = await jcSes({ txt: 'Sesión  con  dos espacios JC7', clase: 'video', fecha: '2026-12-12', hora: '10:00' }), largo = 'Concepto largo JC7 '.repeat(6).trim() + '.';
      ok((await M.cobros.cargar([{ id: 'jc7-s', cliente: CLIENTE, periodo: sv.id, importe: 100 }, { id: 'jc7-l', cliente: CLIENTE, periodo: '', concepto: 'Corto JC7', importe: 50 },
        { id: 'jc7-v', cliente: CLIENTE, periodo: '', concepto: '', importe: 20, factura: '', emitida: '2026-11-01', vence: '2026-11-16' }])).ok, 'cargar');
      const nom = CB().get('jc7-s').concepto;
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(jcCob, 3000, '«Cobros puntuales»');
      const at0 = CB().get('jc7-s').at, s = q('tr.co-f[data-id="jc7-s"] [data-co="con"]'); s.focus();
      s.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(200);
      igual([CB().get('jc7-s').concepto, CB().get('jc7-s').at], [nom, at0], 'Enter sin tocar no lo reescribe');
      const l = q('tr.co-f[data-id="jc7-l"] [data-co="con"]'); igual(l.maxLength, 120, 'su tope');
      coCambiar(l, largo); await hasta(() => CB().get('jc7-l').concepto === largo, 2000, 'uno de ' + largo.length + ' entero');
      coCambiar(q('tr.co-f[data-id="jc7-s"] [data-co="con"]'), '   '); await espera(200);
      igual([CB().get('jc7-s').concepto, q('tr.co-f[data-id="jc7-s"] [data-co="con"]').value], [nom, nom], 'vaciado, vuelve el que tenía');
      igual(CB().nombreFrase(CB().get('jc7-v')), 'cobro', 'sin concepto, en minúscula');
    } finally { await jcFin(); }
  });

  // ---- ajustes-482 · lote 4 ----
  // La misma foto, otra exportación (D-528 a D-532). Fotos con aspecto de foto (degradado, formas y grano), las mismas para la
  // misma semilla. Variantes: ret (otro retoque: luz, saturación, contraste y calidez, píxel a píxel, sin el filter del lienzo, que
  // WebKit no tiene en todas sus versiones), calidad (otra compresión), dx y z (la escena movida o ampliada) y meta (otros
  // metadatos: los mismos píxeles, otros bytes).
  const ESC4 = {};
  async function escena(nombre, semilla, { w = 600, h = 750, ret = null, calidad = 0.9, dx = 0, z = 1, meta = '' } = {}) {
    const k = json([semilla, w, h, ret, calidad, dx, z, meta]);
    if (!ESC4[k]) {
      let s = (semilla * 7919) % 233280; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      const a = D.createElement('canvas'); a.width = w; a.height = h; const x = a.getContext('2d');
      x.translate(w / 2 + dx * w, h / 2); x.scale(1.06 * z, 1.06 * z); x.translate(-w / 2, -h / 2);
      const g = x.createLinearGradient(0, 0, 0, h), hu = Math.floor(rnd() * 360);
      g.addColorStop(0, `hsl(${hu},45%,72%)`); g.addColorStop(0.55, `hsl(${(hu + 40) % 360},35%,55%)`); g.addColorStop(1, `hsl(${(hu + 180) % 360},30%,28%)`);
      x.fillStyle = g; x.fillRect(-w, -h, 3 * w, 3 * h);
      for (let i = 0; i < 46; i++) {
        x.fillStyle = `hsla(${Math.floor(rnd() * 360)},${30 + rnd() * 50}%,${20 + rnd() * 60}%,${0.35 + rnd() * 0.6})`;
        x.beginPath();
        if (i % 3) x.ellipse(rnd() * w, rnd() * h, 20 + rnd() * w / 5, 20 + rnd() * h / 6, rnd() * 3, 0, 7); else x.rect(rnd() * w, rnd() * h, 30 + rnd() * w / 4, 10 + rnd() * h / 9);
        x.fill();
      }
      const t = D.createElement('canvas'); t.width = t.height = 96; const tx = t.getContext('2d'), gd = tx.createImageData(96, 96);
      for (let i = 0; i < gd.data.length; i += 4) { const v = rnd() * 255; gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v; gd.data[i + 3] = 26; }
      tx.putImageData(gd, 0, 0); x.fillStyle = x.createPattern(t, 'repeat'); x.fillRect(-w, -h, 3 * w, 3 * h);
      x.setTransform(1, 0, 0, 1, 0, 0);
      if (ret) {
        const d = x.getImageData(0, 0, w, h), p = d.data, cal = ret.calido || 0;
        for (let i = 0; i < p.length; i += 4) {
          const l = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
          for (let c = 0; c < 3; c++) p[i + c] = ((l + (p[i + c] - l) * (ret.sat || 1) - 128) * (ret.con || 1) + 128) * (ret.luz || 1) + (c === 0 ? cal : c === 2 ? -cal : 0);
        }
        x.putImageData(d, 0, 0);
      }
      let blob = await new Promise(r => a.toBlob(r, 'image/jpeg', calidad));
      if (meta) {                                 // un comentario tras el SOI: otros bytes, los mismos píxeles
        const u = new Uint8Array(await blob.arrayBuffer()), m = new W.TextEncoder().encode(meta), seg = new Uint8Array(4 + m.length);
        seg.set([0xFF, 0xFE, (m.length + 2) >> 8, (m.length + 2) & 255]); seg.set(m, 4);
        blob = new W.Blob([u.slice(0, 2), seg, u.slice(2)], { type: 'image/jpeg' });
      }
      ESC4[k] = blob;
    }
    return new W.File([ESC4[k]], nombre, { type: 'image/jpeg', lastModified: 1767225600000 });
  }
  const RET1 = { luz: 1.12, sat: 1.25 }, RET2 = { con: 1.1, calido: 14 };
  // la carpeta «Sesión» con seis fotos (semillas 11 a 16) y la misma carpeta vuelta a exportar: a y b iguales (metadatos y otra
  // compresión), c y d con otro retoque, e el mismo archivo, f nueva y g otra foto con el nombre de una de aquí (el contador)
  const N4 = ['jd-a.jpg', 'jd-b.jpg', 'jd-c.jpg', 'jd-d.jpg', 'jd-e.jpg', 'jd-g.jpg'];
  async function sesion4(slots = [pub(1), pub(2), pub(3)]) {
    await tablero(slots);
    await M.open(`${CLIENTE}-${MES}`);             // lo que una prueba anterior dejó esperando su borrado (D-530) se borra al abrir
    await hasta(() => !M._in.delList().some(id => M.files[id]), 4000, 'que se borrara lo de la prueba anterior');
    const fotos = await Promise.all(N4.map((n, i) => escena(n, 11 + i)));
    await ui().subir(fotos.map(file => ({ path: ['Sesión'], file })), null, { sinAviso: true });
    const c = porNombre()['Sesión'];
    ok(c && c.files.length === 6, 'no se subió la carpeta de partida');
    return Object.fromEntries(N4.map((n, i) => [n.slice(3, 4), c.files[i]]));
  }
  const reexport4 = async () => [
    await escena('jd-a.jpg', 11, { meta: 'otra exportación' }), await escena('jd-b.jpg', 12, { calidad: 0.82 }),
    await escena('jd-c.jpg', 13, { ret: RET1 }), await escena('jd-d.jpg', 14, { ret: RET2 }), await escena('jd-e.jpg', 15),
    await escena('jd-f.jpg', 40), await escena('jd-g.jpg', 99)];
  const items4 = (l, path = ['Sesión']) => l.map(file => ({ path, file, type: 'image/jpeg' }));
  const sinAvisos4 = () => qa('.toasts .toast').forEach(t => t.remove());
  const fin4 = (re, ms = 20000) => hasta(() => !M.subiendo() && qa('.toasts .toast').some(t => re.test(t.textContent)), ms, 'el final de la subida');
  // la anterior que se sustituye se borra al volver a abrir un mes, si nada la nombra (D-530, D-071): apuntada, y borrada al abrir
  const barrida4 = async id => { const en = M._in.delList().includes(id); await M.flush(); await M.open(`${CLIENTE}-${MES}`); await espera(100); return en && !(await M._in.idbGet('files', id)) && !M.files[id]; };
  const tipos4 = (plan, l) => l.map(it => (plan.por.get(it) || { t: '-' }).t);
  const conDecod4 = async (fn, espera0 = 0) => {     // cuenta (y, si se pide, alarga) las decodificaciones de la comparación
    const orig = M._in.makeThumb, vistas = [];
    M._in.makeThumb = async f => { vistas.push(f.name); if (espera0) await espera(espera0); return orig(f); };
    try { return { r: await fn(), vistas }; } finally { M._in.makeThumb = orig; }
  };

  prueba('JD1', 'La comparación: los mismos píxeles con otros bytes y otra compresión son «igual»; luz, color o contraste, «retoque»; movida, ampliada u otra escena, «otra» (D-528)', async () => {
    const m = async (n, s, o) => ui()._muestra(await escena(n, s, o));
    const base = await m('x.jpg', 21), v = async o => ui()._comparar(base, await m('x.jpg', o.s || 21, o)).t;
    igual(await v({ meta: 'otra cámara' }), 'igual', 'otros metadatos');
    igual(await v({ calidad: 0.8 }), 'igual', 'otra compresión');
    igual(await v({ calidad: 0.95, meta: 'x' }), 'igual', 'otra compresión y otros metadatos');
    igual(await v({ ret: RET1 }), 'retoque', 'más luz y saturación');
    igual(await v({ ret: RET2 }), 'retoque', 'más contraste y más cálida');
    igual(await v({ ret: { luz: 0.9 } }), 'retoque', 'menos luz');
    igual(await v({ dx: 0.01 }), 'otra', 'movida un 1 %');
    igual(await v({ z: 1.03 }), 'otra', 'ampliada un 3 %');
    igual(await v({ s: 22 }), 'otra', 'otra escena');
    igual(await v({ s: 22, ret: RET1 }), 'otra', 'otra escena retocada');
    const r = ui()._comparar(base, base);
    ok(r.t === 'igual' && r.dib > 0.999 && r.col === 0, 'consigo misma: ' + json(r));
  });

  prueba('JD2', 'Solo se comparan las candidatas (el nombre de una foto de este cliente con otro peso) y solo ellas se decodifican; nunca con otro cliente; con otro alto o ancho, otra foto (D-528)', async () => {
    const id = await sesion4();
    await abrirMes([pub(9)], MES, CLIENTE2, NOMBRE2);
    const [deOtro] = await M.addFiles([await escena('jd-otro.jpg', 60)]);
    await M.flush(); await M.open(`${CLIENTE}-${MES}`);
    const l = await reexport4(), otroAlto = await escena('jd-a.jpg', 11, { h: 740 });
    const todo = items4([...l, await escena('jd-otro.jpg', 60, { meta: 'x' }), otroAlto]);
    const { r: plan, vistas } = await conDecod4(() => ui().analizar(todo));
    igual(tipos4(plan, todo), ['igual', 'igual', 'retoque', 'retoque', 'ya', 'nueva', 'nueva', 'nueva', 'nueva'], 'lo que es cada una');
    igual(vistas.sort(), ['jd-a.jpg', 'jd-a.jpg', 'jd-b.jpg', 'jd-c.jpg', 'jd-d.jpg', 'jd-g.jpg'], 'solo las candidatas se decodifican');
    igual([plan.por.get(todo[0]).id, plan.por.get(todo[1]).id, plan.por.get(todo[4]).id], [id.a, id.b, id.e], 'la de aquí');
    ok(plan.hay && plan.nRet === 2 && plan.pre.has(todo[2]) && plan.pre.get(todo[2]).thumb instanceof W.Blob, 'el plan');
    ok(M.files[deOtro] === undefined || M.files[deOtro].de === CLIENTE2, 'la del otro cliente');
    const sin = items4([await escena('jd-z.jpg', 61), await escena('jd-y.jpg', 62)]), vacia = await conDecod4(() => ui().analizar(sin));
    ok(!vacia.r.hay && !vacia.vistas.length, 'sin candidatas se decodificó algo: ' + json(vacia.vistas));
  });

  prueba('JD3', 'El aviso de una carpeta vuelta a exportar: nuevas con su peso, las que ya están en una línea, cada retoque con sus dos fotos y lo que pasa, «Subir N» y «Subir las N igualmente» (D-529)', async () => {
    const id = await sesion4();
    M._test.place('r1', id.d); await M.flush();
    await ui().subir(items4(await reexport4()), null);
    const d = await hasta(() => dialogo() && dialogo().querySelector('[data-act="cp-ir"]') && dialogo(), 15000, 'el aviso');
    const txt = d.textContent.replace(/\s+/g, ' ');
    ok(/2 fotos nuevas · /.test(txt), 'las nuevas: ' + txt);
    ok(/3 ya están en la Mesa y no se suben: 2 son las mismas fotos, exportadas otra vez\./.test(txt), 'las que ya están: ' + txt);
    ok(/2 tienen otro retoque\./.test(txt), 'los retoques: ' + txt);
    const filas = [...d.querySelectorAll('.cp-ret li')];
    igual(filas.map(li => li.querySelector('b').textContent), ['jd-c.jpg', 'jd-d.jpg'], 'las filas');
    ok(/La nueva sustituye a la anterior, que no se usa\. No se puede deshacer\./.test(filas[0].textContent), 'la que no se usa: ' + filas[0].textContent);
    ok(!filas[0].classList.contains('queda') && filas[1].classList.contains('queda'), 'la que se queda no se distingue');
    ok(/Se queda la anterior, que va en Foto 1\.1; la nueva no se sube\./.test(filas[1].textContent), 'la usada: ' + filas[1].textContent);
    igual(filas.map(li => li.querySelectorAll('img[src^="data:image/jpeg"]').length), [2, 2], 'las dos fotos de cada retoque');
    igual([d.querySelector('[data-act="cp-ir"]').textContent, d.querySelector('[data-act="cp-todas"]').textContent], ['Subir 3', 'Subir las 7 igualmente'], 'los botones');
    ok(d.querySelector('[data-act="cp-todas"]').classList.contains('lnk'), '«igualmente» no es un enlace');
    q('.detail:not([hidden]) .card > .x').click(); await espera(60);
    ok(!dialogo(), 'la × no cerró');
    await ui().subir(items4([await escena('jd-z.jpg', 61)]), null);   // sin candidatas: el aviso de siempre
    const d2 = await hasta(() => dialogo() && dialogo().querySelector('[data-act="cp-ir"]') && dialogo(), 8000, 'el aviso de siempre');
    ok(/^1 foto · /.test(d2.querySelector('p b').textContent) && !d2.querySelector('[data-act="cp-todas"]') && d2.querySelector('[data-act="cp-ir"]').textContent === 'Subir', 'el aviso de siempre cambió');
    q('.detail:not([hidden]) .card > .x').click();
  });

  prueba('JD4', '«Subir 3»: las iguales y la retocada usada se quedan con su archivo (también en la carpeta), la retocada sin usar toma el sitio de la anterior, que se borra; «igualmente» sube todo como siempre (D-529, D-530)', async () => {
    const id = await sesion4();
    M._test.place('r1', id.d); await M.flush();
    const l = await reexport4(), antes = await medida();
    await ui().subir(items4(l, ['Diciembre']), null);
    sinAvisos4(); await pulsar('.detail:not([hidden]) [data-act="cp-ir"]', 15000);
    await fin4(/sustituye a la anterior/);
    const ses = porNombre()['Sesión'].files, dic = porNombre()['Diciembre'].files, nuevaC = dic[2];
    igual(ses.map(f => M.files[f].name), N4, 'la carpeta de antes, en su orden');
    ok(ses[2] === nuevaC && nuevaC !== id.c && M.files[nuevaC].size === l[2].size, 'la retocada no tomó el sitio de la anterior');
    igual([dic[0], dic[1], dic[3], dic[4]], [id.a, id.b, id.d, id.e], 'en la carpeta nueva, las de aquí');
    ok(dic.length === 7 && M.files[dic[5]].name === 'jd-f.jpg' && M.files[dic[6]].name === 'jd-g.jpg' && dic[6] !== id.g, 'la nueva y la otra');
    ok(await iguales(await M._in.getBlob(nuevaC), l[2]), 'los bytes no son los del disco');
    igual(slot('r1').photos, [id.d], 'la usada');
    ok(await barrida4(id.c), 'la anterior sin usar sigue tras volver a abrir');
    const despues = await medida();
    igual(despues.claves - antes.claves, 2, 'archivos de más (f y g; c sustituye)');
    igual((await M.informeArchivos()).huerfanos.filter(h => !h.pendiente), [], 'huérfanos');   // la anterior espera en delList (D-530)
    await M.flush();
    igual((await M._in.idbGet('bandejas', CLIENTE)).carpetas.find(x => x.name === 'Sesión').files, ses, 'guardado');
    // «Subir las 7 igualmente»: como hasta ahora (las de otro peso entran como nuevas; la anterior se queda)
    const id2 = await sesion4();
    await ui().subir(items4(await reexport4(), ['Otra']), null);
    const v2 = [], cib = W.createImageBitmap;     // las que lee al subir: las comparadas ya se leyeron
    W.createImageBitmap = function (x, ...r) { if (x && x.name) v2.push(x.name); return cib.call(this, x, ...r); };
    try { sinAvisos4(); await pulsar('.detail:not([hidden]) [data-act="cp-todas"]', 15000); await fin4(/fotos subidas/); } finally { W.createImageBitmap = cib; }
    ok(!v2.some(n => /^jd-[abcdg]\.jpg$/.test(n)), 'igualmente volvió a leer las que ya comparó: ' + json(v2));
    const otra = porNombre()['Otra'].files;
    ok(otra.length === 7 && otra[4] === id2.e && [0, 1, 2, 3, 5, 6].every(i => !Object.values(id2).includes(otra[i])), 'igualmente no subió todo: ' + json(otra));
    ok(await M._in.idbGet('files', id2.c), 'igualmente borró la anterior');
  });

  prueba('JD5', '«Se usa» sin límite de meses: en otro mes, solo por una copia, o en una publicación cancelada se queda la anterior; sin poder leerlo, también (D-530)', async () => {
    const plan1 = async () => { const it = items4([await escena('jd-c.jpg', 13, { ret: RET1 })]); return (await ui().analizar(it)).por.get(it[0]); };
    let id = await sesion4();
    await abrirMes([pub(1, 'Foto', 3, '2026-08')], '2026-08');   // un tablero de hace tres meses del mismo cliente (D-122 ya no lo cuenta)
    M._test.place('r1-2026-08', id.c); await M.flush(); await M.open(`${CLIENTE}-${MES}`);
    let r = await plan1();
    ok(r.t === 'retoque' && !r.sustituye && r.uso === 'va en Foto 1.1', 'en un mes de hace tres: ' + json(r));
    id = await sesion4();
    M._test.place('r1', id.c); const [cp] = await M._in.paraPoner([id.c]); M._test.place('r2', cp); M._test.unassign('r1', 0);
    await M.flush(); await M.open(`${CLIENTE}-${MES}`);   // volver a abrir el mismo mes vacía ⌘Z: la anterior solo la nombra la copia
    ok(slot('r2').photos[0] !== id.c && M.files[slot('r2').photos[0]].name === 'jd-c.jpg', 'no hubo copia');
    r = await plan1();
    ok(!r.sustituye && r.uso === 'va en Foto 1.2', 'solo por una copia: ' + json(r));
    id = await sesion4();
    M._test.place('r1', id.c); M.setEstado('r1', 'cancelado'); await M.flush();
    r = await plan1();
    ok(!r.sustituye && r.uso === 'va en Foto 1.1, cancelada', 'cancelada: ' + json(r));
    id = await sesion4();
    r = await plan1();
    ok(r.sustituye && !r.uso, 'sin usar: ' + json(r));
    try {
      M._test._usadasMal = true;
      r = await plan1();
      ok(!r.sustituye && r.uso === 'nose', 'sin poder leerlo: ' + json(r));
      await ui().subir(items4([await escena('jd-c.jpg', 13, { ret: RET1 })]), null);
      const d = await hasta(() => dialogo() && dialogo().querySelector('.cp-ret') && dialogo(), 15000, 'el aviso');
      ok(/Se queda la anterior y la nueva no se sube: no se pudo comprobar si la anterior se usa\./.test(d.textContent) && /^Va a la bandeja, en 1 carpeta\.Tiene otro retoque\./.test(d.textContent.replace(/^×?Subir «Sesión»/, '')) && d.querySelector('[data-act="cp-ir"]').textContent === 'Usar la de la Mesa', 'el aviso: ' + d.textContent);
      sinAvisos4(); await pulsar('.detail:not([hidden]) [data-act="cp-ir"]');
      await fin4(/Nada subido|ya estaba/);
      igual(porNombre()['Sesión'].files, Object.values(id), 'sin poder leerlo cambió la carpeta');
    } finally { M._test._usadasMal = false; }
  });

  prueba('JD6', 'La sustitución: el mismo sitio en la bandeja y en cada carpeta; ⌘Z no devuelve la anterior; con el cliente cerrado o una foto puesta mientras tanto, no se sustituye; si falla, todo como estaba (D-530)', async () => {
    const id = await sesion4();
    const rel = await escena('jd-c.jpg', 13, { ret: RET1 });
    M.crearCarpeta('Elegidas', null); await M.flush();
    const eleg = porNombre()['Elegidas'];
    await ui().subir([{ path: [], file: await escena('jd-c.jpg', 13) }], eleg.id, { sinAviso: true });   // c en dos carpetas
    igual(porNombre()['Elegidas'].files, [id.c], 'c en dos carpetas');
    const posBand = M.board().tray.indexOf(id.c);
    M._test.place('r2', id.a); const pasos = M._test.hist().undo;
    await ui().subir(items4([rel]), null);
    sinAvisos4(); await pulsar('.detail:not([hidden]) [data-act="cp-ir"]', 15000);
    await fin4(/sustituye a la anterior/);
    const nueva = porNombre()['Sesión'].files[2];
    ok(nueva !== id.c && M.board().tray.indexOf(nueva) === posBand && !M.board().tray.includes(id.c), 'la bandeja');
    igual(porNombre()['Elegidas'].files, [nueva], 'la otra carpeta');
    M._test.undo();
    igual(M._test.hist().undo, pasos - 1, 'el paso de ⌘Z');
    ok(!slot('r2').photos.length && porNombre()['Sesión'].files[2] === nueva && !M.board().tray.includes(id.c), '⌘Z devolvió la anterior');
    // con el cliente cerrado (se cambió de cliente mientras subía): no se ve si se usa; la nueva entra como nueva y la anterior se queda
    const otra = await escena('jd-d.jpg', 14, { ret: RET2 });
    await abrirMes([pub(9)], MES, CLIENTE2, NOMBRE2);
    const h = await M._in.entrarFoto({ client: CLIENTE, idx: new Map(), paso: Promise.resolve() }, null, otra, 'image/jpeg', { sustituye: id.d });
    ok(h.nuevo && !h.sustituyo, 'sustituyó con el cliente cerrado: ' + json(h));
    const g = await M._in.idbGet('bandejas', CLIENTE);
    ok(g.carpetas.find(x => x.name === 'Sesión').files[3] === id.d && g.tray.includes(h.id) && g.tray.includes(id.d), 'el registro de su bandeja');
    ok(await M._in.idbGet('files', id.d), 'la anterior se borró');
    // una foto que se pone mientras tanto: se queda la anterior y la nueva entra suelta
    await M.open(`${CLIENTE}-${MES}`);
    M._test.place('r3', id.e);
    const h2 = await M._in.entrarFoto({ client: CLIENTE, idx: new Map(), paso: Promise.resolve() }, null, await escena('jd-e.jpg', 15, { ret: RET1 }), 'image/jpeg', { sustituye: id.e });
    ok(!h2.nuevo && !h2.sustituyo && h2.quedo && h2.id === id.e && porNombre()['Sesión'].files[4] === id.e, 'sustituyó una foto usada: ' + json(h2));
    igual(Object.keys(M.files).filter(f => M.files[f].name === 'jd-e.jpg'), [id.e], 'la nueva entró');
    igual(slot('r3').photos, [id.e], 'la publicación');
    // si la transacción falla: todo como estaba, también la carpeta adonde iba (que no tenía la anterior)
    const foto0 = () => json({ t: M.board().tray, c: M.board().carpetas.map(x => [x.id, x.files]) }), antesB = foto0(), put0 = W.IDBObjectStore.prototype.put;
    W.IDBObjectStore.prototype.put = function (v, k) { if (this.name === 'files' && v && v.name === 'jd-b.jpg') throw new W.DOMException('lleno', 'QuotaExceededError'); return put0.call(this, v, k); };
    let fallo = null;
    try { await M._in.entrarFoto({ client: CLIENTE, idx: new Map(), paso: Promise.resolve() }, eleg.id, await escena('jd-b.jpg', 12, { ret: RET2 }), 'image/jpeg', { sustituye: id.b }); }
    catch (e) { fallo = e; } finally { W.IDBObjectStore.prototype.put = put0; }
    ok(fallo, 'no falló');
    igual(foto0(), antesB, 'la vuelta atrás');
    ok(await M._in.idbGet('files', id.b), 'la anterior se borró al fallar');
  });

  prueba('JD12', 'Una foto de aquí que en la misma subida es igual a una (o el mismo archivo) y la retoca otra no se sustituye (la retocada entra como nueva); con dos retoques de la misma, solo el primero; en una publicación, igual; dos de una soltada con un nombre entran las dos (D-530, D-531)', async () => {
    let id = await sesion4();
    const its = [{ path: ['A'], file: await escena('jd-c.jpg', 13, { ret: RET1 }) }, { path: ['B'], file: await escena('jd-c.jpg', 13, { meta: 'x' }) }];
    let plan = await ui().analizar(its.map(x => ({ ...x, type: 'image/jpeg' })));
    igual([...plan.por.values()].map(v => v.t).sort(), ['igual', 'nueva'], 'lo que es cada una');
    await ui().subir(its, null);
    sinAvisos4(); await pulsar('.detail:not([hidden]) [data-act="cp-ir"]', 15000);
    await fin4(/subida/);
    let a = porNombre()['A'].files, b = porNombre()['B'].files;
    ok(b[0] === id.c && a[0] !== id.c && porNombre()['Sesión'].files[2] === id.c && await M._in.idbGet('files', id.c), 'la anterior se sustituyó o se borró: ' + json([a, b]));
    igual((await M.informeArchivos()).huerfanos.filter(h => !h.pendiente), [], 'huérfanos');   // la anterior espera en delList (D-530)
    // el mismo archivo («ya») y un retoque de ella, en los dos órdenes: tampoco se sustituye
    for (const orden of [['A', 'B'], ['B', 'A']]) {
      id = await sesion4();
      const yr = [{ path: [orden[0]], file: await escena('jd-c.jpg', 13) }, { path: [orden[1]], file: await escena('jd-c.jpg', 13, { ret: RET1 }) }];
      await ui().subir(yr, null);
      sinAvisos4(); await pulsar('.detail:not([hidden]) [data-act="cp-ir"]', 15000);
      await fin4(/subida|ya estaba/);
      const ya = porNombre()[orden[0]].files, rt = porNombre()[orden[1]].files;
      ok(ya[0] === id.c && rt[0] !== id.c && porNombre()['Sesión'].files[2] === id.c && !M._in.delList().includes(id.c) && await M._in.idbGet('files', id.c), 'con el mismo archivo (' + orden + '): ' + json([ya, rt]));
    }
    id = await sesion4([pub(1, 'Carrusel'), pub(2), pub(3)]);
    const g1 = await M.addFiles([await escena('jd-c.jpg', 13), await escena('jd-c.jpg', 13, { ret: RET1 })], 'r1');
    ok(!dialogo() && g1.length === 2 && g1.includes(id.c) && !M._in.delList().includes(id.c), 'el mismo archivo y su retoque en una publicación: ' + json(g1));
    // dos retoques de la misma: el primero sustituye, el segundo entra como nuevo
    id = await sesion4();
    const dos = [{ path: ['A'], file: await escena('jd-c.jpg', 13, { ret: RET1 }) }, { path: ['B'], file: await escena('jd-c.jpg', 13, { ret: { luz: 0.85 } }) }];
    plan = await ui().analizar(dos.map(x => ({ ...x, type: 'image/jpeg' })));
    igual([...plan.por.values()].map(v => v.t + (v.sustituye ? '+' : '')), ['retoque+', 'nueva'], 'lo que es cada una');
    await ui().subir(dos, null);
    sinAvisos4(); await pulsar('.detail:not([hidden]) [data-act="cp-ir"]', 15000);
    await fin4(/sustituye a la anterior/);
    a = porNombre()['A'].files; b = porNombre()['B'].files;
    ok(porNombre()['Sesión'].files[2] === a[0] && b[0] !== a[0] && await barrida4(id.c), 'dos retoques: ' + json([a, b]));
    // en una publicación: la igual y la retocada a la vez, sin aviso; la anterior se queda
    id = await sesion4([pub(1, 'Carrusel'), pub(2), pub(3)]);
    const got = await M.addFiles([await escena('jd-c.jpg', 13, { meta: 'x' }), await escena('jd-c.jpg', 13, { ret: RET1 })], 'r1');
    ok(!dialogo() && got.length === 2 && got.includes(id.c) && await M._in.idbGet('files', id.c), 'en una publicación: ' + json(got));
    // dos de una soltada con el mismo nombre, una retoque de la otra: entran las dos, sin aviso
    const g2 = await M.addFiles([await escena('jd-q.jpg', 52), await escena('jd-q.jpg', 52, { ret: RET1 })], 'r2');
    ok(!dialogo() && g2.length === 2 && g2[0] !== g2[1], 'dos con un nombre: ' + json(g2));
  });

  prueba('JD13', 'Cambiar de cliente mientras se compara: no se sube nada y lo dice; con una comparación en marcha, unas fotos sueltas entran como siempre (D-528)', async () => {
    await sesion4();
    const l = await reexport4();
    sinAvisos4();
    const { r } = await conDecod4(async () => {
      const p = ui().subir(items4(l), null);
      await hasta(() => q('.tray .cpprog .btn2:not([hidden])'), 8000, 'la barra');
      const got = await ui().elegidas([await escena('jd-k.jpg', 80)]);
      ok(got.length === 1 && M.board().tray.includes(got[0]), 'con una comparación en marcha no entró: ' + json(got));
      await abrirMes([pub(9)], MES, CLIENTE2, NOMBRE2);
      return p;
    }, 700);
    igual(r, null, 'se subió');
    await hasta(() => qa('.toasts .toast').some(t => /^Has cambiado de cliente: no se ha subido nada\.$/.test(t.textContent)), 6000, 'el aviso');
    ok(!dialogo() && M.board().client === CLIENTE2 && !M.board().tray.length && !M.board().carpetas.some(x => x.name === 'Sesión'), 'algo del otro cliente entró');
  });

  prueba('JD7', 'Pocas fotos sueltas: las iguales no se suben y lo dice un aviso con «Subirlas»; a una carpeta, la de aquí también entra en ella; con un retoque, el aviso (D-529)', async () => {
    const id = await sesion4();
    const n0 = M.board().tray.length;
    sinAvisos4();
    await ui().elegidas([await escena('jd-a.jpg', 11, { meta: 'x' }), await escena('jd-b.jpg', 12, { calidad: 0.82 }), await escena('jd-h.jpg', 70)]);
    const t = await hasta(() => qa('.toasts .toast').find(x => /ya estaban en la Mesa/.test(x.textContent)), 8000, 'el aviso corto');
    ok(/^2 ya estaban en la Mesa: no se han subido\.$/.test(t.querySelector('span').textContent) && t.querySelector('button').textContent === 'Subirlas', 'el aviso corto: ' + t.textContent);
    ok(!dialogo(), 'salió un diálogo');
    igual(M.board().tray.length, n0 + 1, 'en la bandeja, solo la nueva');
    t.querySelector('button').click();
    await hasta(() => M.board().tray.length === n0 + 3, 8000, 'que «Subirlas» las suba');
    // a una carpeta: la de aquí entra también en ella
    const id2 = await sesion4();
    M.crearCarpeta('Elegidas', null); await M.flush();
    const e = porNombre()['Elegidas'].id;
    await ui().elegidas([await escena('jd-a.jpg', 11, { meta: 'x' })], e);
    await hasta(() => porNombre()['Elegidas'].files.length === 1, 8000, 'la foto en la carpeta');
    igual(porNombre()['Elegidas'].files, [porNombre()['Sesión'].files[0]], 'no es la de aquí');
    ok(qa('.toasts .toast').some(x => /^Una ya estaba en la Mesa: no se ha subido\./.test(x.textContent) && /Subirla$/.test(x.textContent)), 'el aviso de una');
    // con un retoque: el aviso entero
    sinAvisos4();
    await ui().elegidas([await escena('jd-c.jpg', 13, { ret: RET1 }), await escena('jd-a.jpg', 11, { meta: 'x' })]);
    const d = await hasta(() => dialogo() && dialogo().querySelector('.cp-ret') && dialogo(), 8000, 'el aviso con el retoque');
    ok(/Subir «jd-c\.jpg»|Subir 2 fotos/.test(d.querySelector('h3').textContent) && d.querySelector('[data-act="cp-ir"]').textContent === 'Subir 1', 'el aviso: ' + d.textContent);
    sinAvisos4(); await pulsar('.detail:not([hidden]) [data-act="cp-ir"]');
    await fin4(/sustituye a la anterior/);
    const c2 = porNombre()['Sesión'].files[2];
    ok(c2 !== id2.c && !M.board().tray.includes(id2.c) && M.board().tray.includes(c2), 'la retocada no sustituyó');
  });

  prueba('JD8', 'En una publicación: la misma foto que ya va en otra da el aviso de D-022 con la de aquí y sin archivo nuevo; sin usar, entra la de aquí; un retoque, antes su aviso; cerrarlo no pone nada (D-531)', async () => {
    const id = await sesion4();
    M._test.place('r1', id.a); await M.flush();
    const n0 = Object.keys(M.files).length;
    const p = M.addFiles([await escena('jd-a.jpg', 11, { meta: 'x' })], 'r2');
    const d = await hasta(() => dialogo() && dialogo().dataset.dlg === 'repe' && dialogo(), 8000, 'el aviso de D-022');
    ok(/^Ya usada/.test(d.querySelector('h3').textContent) && d.querySelector('p').textContent === 'jd-a.jpg', 'el aviso: ' + d.textContent);
    await pulsar('.detail:not([hidden]) [data-act="repe"][data-m="usar"]');
    const got = await p;
    ok(got.length === 1 && M.files[got[0]].name === 'jd-a.jpg' && M.files[got[0]].size === M.files[id.a].size, 'no es la de aquí: ' + json(got));
    // sin usar: la de aquí, sin preguntar
    const r = await M.addFiles([await escena('jd-b.jpg', 12, { calidad: 0.82 })], 'r3');
    ok(!dialogo() && r.length === 1 && r[0] === id.b, 'sin usar: ' + json(r));
    ok(Object.keys(M.files).length <= n0 + 1, 'entró un archivo de más');
    // un retoque: su aviso primero; cerrarlo, nada
    sinAvisos4();
    const p2 = M.addFiles([await escena('jd-c.jpg', 13, { ret: RET1 })], 'r2');
    const d2 = await hasta(() => dialogo() && dialogo().querySelector('.cp-ret') && dialogo(), 8000, 'el aviso del retoque');
    ok(/Subir «jd-c\.jpg»/.test(d2.querySelector('h3').textContent) && d2.querySelector('p').textContent === 'Va a «Foto 1.2».' && d2.querySelector('[data-act="cp-ir"]').textContent === 'Subir 1', 'el aviso: ' + d2.textContent);
    ok(d2.querySelectorAll('p')[1].textContent === 'Tiene otro retoque.' && d2.querySelector('[data-act="cp-todas"]').textContent === 'Subirla igualmente', 'con una sola foto: ' + d2.textContent);
    q('.detail:not([hidden]) .card > .x').click();
    igual(await p2, [], 'cerrar el aviso puso algo');
    ok(M.board().tray.includes(id.c), 'cerrar el aviso cambió la bandeja');
    const p3 = M.addFiles([await escena('jd-c.jpg', 13, { ret: RET1 })], 'r2');
    await hasta(() => dialogo() && dialogo().querySelector('.cp-ret'), 8000, 'el aviso otra vez');
    await pulsar('.detail:not([hidden]) [data-act="cp-ir"]');
    const g3 = await p3;
    ok(g3.length === 1 && g3[0] !== id.c && porNombre()['Sesión'].files[2] === g3[0] && !M.board().tray.includes(id.c), 'la retocada no sustituyó: ' + json(g3));
    M._test.place('r2', g3[0]); await M.flush();
    ok(await barrida4(id.c), 'la anterior sigue tras volver a abrir');
  });

  prueba('JD9', 'Lo que no compara, como hasta ahora: subir sin aviso, la bandeja del editor y sin carpetas.js; y dos de la misma subida con el mismo nombre se comparan entre sí (D-528)', async () => {
    let id = await sesion4();
    await ui().subir(items4([await escena('jd-a.jpg', 11, { meta: 'x' })], ['Directa']), null, { sinAviso: true });
    ok(porNombre()['Directa'].files[0] !== id.a, 'sin aviso comparó');
    const u0 = M.carpetasUI;
    try {
      M.carpetasUI = null;
      const r = await M.addFiles([await escena('jd-b.jpg', 12, { meta: 'x' })], 'r1');
      ok(r.length === 1 && r[0] !== id.b && !dialogo(), 'sin carpetas.js comparó: ' + json(r));
    } finally { M.carpetasUI = u0; }
    const r2 = await M.addFiles([await escena('jd-c.jpg', 13, { meta: 'x' })], null, { tray: true });
    ok(r2.length === 1 && r2[0] !== id.c, 'la bandeja del editor comparó');
    // dos de la misma subida: la segunda, como si la primera ya estuviera
    await tablero([pub(1)]);
    const dos = [{ path: ['A'], file: await escena('jd-n.jpg', 50) }, { path: ['B'], file: await escena('jd-n.jpg', 50, { meta: 'x' }) },
      { path: ['A'], file: await escena('jd-r.jpg', 51) }, { path: ['B'], file: await escena('jd-r.jpg', 51, { ret: RET1 }) }];
    const its = dos.map(x => ({ ...x, type: 'image/jpeg' })), plan = await ui().analizar(its);
    igual(tipos4(plan, its), ['nueva', 'igual', 'nueva', 'retoque'], 'lo que es cada una');
    await ui().subir(dos, null);
    sinAvisos4(); await pulsar('.detail:not([hidden]) [data-act="cp-ir"]', 15000);
    await fin4(/subidas/);
    const uno = porNombre()['A'].files, d2 = porNombre()['B'].files;
    ok(uno[0] === d2[0], 'la igual no es la misma');
    ok(uno[1] === d2[1] && M.files[d2[1]].size === dos[3].file.size, 'la retocada no tomó el sitio de la primera: ' + json([uno, d2]));
    igual((await M.informeArchivos()).huerfanos.filter(h => !h.pendiente), [], 'huérfanos');   // la anterior espera en delList (D-530)
  });

  prueba('JD10', 'Comparar más de un segundo enseña la barra con «Cancelar»; cancelar no escribe nada (D-528)', async () => {
    await sesion4();
    const antes = await medida(), l = await reexport4();
    sinAvisos4();
    const { r } = await conDecod4(async () => {
      const p = ui().subir(items4(l), null);
      const b = await hasta(() => q('.tray .cpprog .btn2:not([hidden])'), 8000, 'la barra con «Cancelar»');
      ok(/^Comparando \d+ de 5 · jd-/.test(q('.tray .cpprog .cptx').textContent), 'la barra: ' + q('.tray .cpprog .cptx').textContent);
      b.click();
      return p;
    }, 700);
    igual(r, null, 'la subida siguió');
    await hasta(() => qa('.toasts .toast').some(t => /^Subida cancelada: no se ha subido nada\.$/.test(t.textContent)), 4000, 'el aviso de cancelada');
    ok(!dialogo() && !q('.tray .cpprog'), 'quedó el aviso o la barra');
    igual(await medida(), antes, 'cancelar escribió algo');
  });

  prueba('JD11', 'Una foto de aquí que aún no ha llegado a este ordenador, o de la que solo está su copia, no se compara: se sube como nueva y el aviso lo dice (D-528, D-256, D-259)', async () => {
    const id = await sesion4();
    // los bytes, en memoria: WebKit borra del disco los de un registro que se reescribe, y devolverlo después fallaría
    const enMem = async r => { const o = { ...r }; for (const k of ['blob', 'thumb']) if (o[k] && typeof o[k].arrayBuffer === 'function') o[k] = new W.Blob([await o[k].arrayBuffer()], { type: o[k].type }); return o; };
    const rec = await enMem(await M._in.idbGet('files', id.c));
    await M._in.idbPut('files', id.c, { ...rec, blob: { __blob: 'prueba/jd11' } });
    try {
      const it = items4([await escena('jd-c.jpg', 13, { ret: RET1 }), await escena('jd-a.jpg', 11, { meta: 'x' })]);
      const plan = await ui().analizar(it);
      igual(tipos4(plan, it), ['sinBajar', 'igual'], 'lo que es cada una');
      await ui().subir(it, null);
      const d = await hasta(() => dialogo() && dialogo().querySelector('[data-act="cp-ir"]') && dialogo(), 8000, 'el aviso');
      ok(/Una no se puede comparar: la de la Mesa aún no ha llegado a este ordenador\. Se sube como nueva\./.test(d.textContent.replace(/\s+/g, ' ')), 'el aviso: ' + d.textContent);
      ok(/^1 foto nueva · /.test(d.querySelector('p b').textContent) && d.querySelector('[data-act="cp-ir"]').textContent === 'Subir 1', 'las nuevas: ' + d.textContent);
      q('.detail:not([hidden]) .card > .x').click();
      sinAvisos4();
      await ui().elegidas([it[0].file]);
      await hasta(() => qa('.toasts .toast').some(t => /^Una no se pudo comparar \(la de la Mesa aún no ha llegado a este ordenador\): se ha subido\.$/.test(t.textContent)), 8000, 'el aviso corto');
      // una de la que aquí solo está su copia de trabajo (D-259): tampoco se compara
      const rd = await enMem(await M._in.idbGet('files', id.d));
      await M._in.idbPut('files', id.d, { ...rd, copia: { w: 300, h: 375 } });
      try {
        const it2 = items4([await escena('jd-d.jpg', 14, { meta: 'x' })]);
        igual(tipos4(await ui().analizar(it2), it2), ['sinBajar'], 'con su copia');
      } finally { await M._in.idbPut('files', id.d, rd); }
    } finally { await M._in.idbPut('files', id.c, rec); }
  });

  // ---- ajustes-482 · lote 5 ----
  // Facturas que se crean solas y aviso de contrato (D-533 a D-540). Un mensual con su acuerdo de cada mes (500 € + IVA, día 5,
  // a 15 días, desde octubre) y el reloj el 6 de diciembre de 2026. La batería las tiene apagadas: cada prueba las enciende
  // (MESA._test.solas) y mira con CB().solasPasar, la misma pasada de cada minuto.
  const jeId = m => CB().solaId(CLIENTE, m);
  const jeRec = m => M._in.idbGet('cobros', jeId(m));
  const jePasar = () => CB().solasPasar ? CB().solasPasar('prueba') : Promise.resolve([]);
  const jeOn = v => { if (M._test.solas) M._test.solas(v); };
  const jeHecha = (m, o = {}) => ({ id: 'je-' + m, cliente: CLIENTE, periodo: m, importe: 605, base: 500, iva: 21, factura: 'JE-' + m, emitida: m + '-05', vence: m + '-20', cobrada: m + '-15', ...o });
  const jeSolas = async () => ((await M._in.idbAll('cobros')) || []).filter(r => /^fs-/.test(r.id));
  // the Mesa still after reopening its board (a claim, an import): what it asked for passes with them off
  const jeQuieto = async () => { M._test.solas(false); await hasta(() => M._in.shellReady() && !M._in.switching(), 8000, 'la mesa'); await espera(60); await CB().solasPasar('quieto'); M._test.solas(true); };
  const jeSin = r => { const o = { ...r }; delete o.at; delete o.id; return o; };
  async function jeBase(o = {}) {
    await tablero([pub(1)]); await sinTareas(); relojEn(o.reloj || '2026-12-06T10:00:00+01:00');
    await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js'); await M._test.cobBorrarTodo();
    if (o.acu !== null) { const a = await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true, ...(o.acu || {}) }); ok(a && a.ok, 'el acuerdo: ' + json(a)); }
    if (o.cobros) { const r = await M.cobros.cargar(o.cobros); ok(r && r.ok, 'cargar: ' + json(r)); }
    if (CB().solasPasar) await CB().solasPasar('antes');   // lo que dejó pedido el acuerdo, con ellas apagadas
    if (M.web && M.web._test && M.web._test.SOLAS) { M.web._test.SOLAS.clear(); M.web._test.SOLA_MAL.clear(); }   // what this tab decided of its web (D-534)
    jeOn(true);
  }
  const jeFin = async () => {
    jeOn(false); const N = M._in.NUBE; N.activa = false; N.bajando = null; N.modo = null; N.alDia = false;
    for (const k of ['mesa-nube', 'mesa-nube-traer']) W.localStorage.removeItem(k);
    relojVuelve(); M._in.closeDetail(); await vistaCliente(false); paginaCerrada(); if (CB().solasPasar) await CB().solasPasar('fin'); await M._test.cobBorrarTodo(); await sinTareas();
    if ((await M.clients()).some(c => c.id === CLIENTE2)) await M.removeClient(CLIENTE2);
  };
  prueba('JE1', 'La factura de su mes, sola (D-533): el día 5 la Mesa crea la de diciembre como «+ Factura» (importe con su IVA, emitida su día, vence con su plazo, sin número ni PDF, «Pendiente»), una vez aunque mire dos, sin aviso ni paso de ⌘Z; el día antes, nada; MESA.cobros.solas() la enseña sin escribir; la línea del acuerdo lo dice; «+ Factura de enero» hace lo mismo', async () => {
    await jeBase({ reloj: '2026-12-04T10:00:00+01:00', cobros: [jeHecha('2026-10'), jeHecha('2026-11')] });
    try {
      igual(await jePasar(), [], 'el 4 de diciembre');
      const v0 = await M.cobros.solas(); ok(!(await jeRec('2026-12')) && !v0.facturas.length, 'antes de su día: ' + json(v0));
      relojEn('2026-12-06T10:00:00+01:00');
      const n = contarEscrituras(), v = await M.cobros.solas(); igual(n.total, 0, 'mirar escribe: ' + n.de.join(', '));
      igual(v.facturas.map(x => [x.id, x.cliente, x.mes, x.emitida, x.vence, x.vencida]), [[jeId('2026-12'), CLIENTE, '2026-12', '2026-12-05', '2026-12-20', false]], 'lo que crearía hoy: ' + json(v));
      ok(v.puede === true && v.hoy === '2026-12-06', 'MESA.cobros.solas: ' + json(v));
      const h0 = M._test.hist().undo, t0 = qa('.toasts .toast').length;
      const hechas = await jePasar(); igual(hechas.map(r => r.id), [jeId('2026-12')], 'lo que creó');
      const r = await jeRec('2026-12'), acu = CB().acuerdos(CLIENTE)[0];
      igual(jeSin(r), jeSin(CB().deTramo(CLIENTE, acu, '2026-12', '', 'x')), 'no es lo que hace «+ Factura»');
      igual([r.importe, r.base, r.iva, r.factura, r.pdf, r.cobrada, r.emitida, r.vence], [605, 500, 21, '', '', '', '2026-12-05', '2026-12-20'], 'la factura');
      igual((M.cobros.ver(CLIENTE).find(x => x.id === r.id) || {}).estado, 'pendiente', 'su estado');
      igual(await jePasar(), [], 'la segunda mirada'); igual((await jeSolas()).length, 1, 'dos facturas del mismo mes');
      igual(M._test.hist().undo, h0, 'un paso de ⌘Z'); igual(qa('.toasts .toast').length, t0, 'un aviso');
      ok(!(await M.cobros.solas()).facturas.length, 'sigue en la lista de las que faltan');
      ok(/se crea sola el día 5( ·|$)/.test(CB().resumenA(acu)) && !/se facturan/.test(CB().resumenA(acu)), 'la línea: ' + CB().resumenA(acu));
      // «+ Factura de enero», la misma función
      await CB().dlgCliente(CLIENTE, 'cobros');
      const b = await hasta(() => q('.detail[data-dlg="editclient"] [data-co="nueva"]:not([disabled])'), 3000, '«+ Factura»');
      ok(/enero/i.test(b.textContent), 'el botón: ' + b.textContent);
      ok(/se crea sola el día 5/.test(q('.detail[data-dlg="editclient"] .co-acu-n').textContent), 'la línea en «Cobros»: ' + q('.detail[data-dlg="editclient"] .co-acu-n').textContent);
      await espera(60); (q('.detail[data-dlg="editclient"] [data-co="nueva"]:not([disabled])') || b).click();   // the dialog may have drawn itself again (what the new invoice asked for)
      const en = await hasta(() => M.cobros.ver(CLIENTE).find(x => x.periodo === '2027-01'), 3000, 'la de enero');
      const ej = await M._in.idbGet('cobros', en.id); ok(!CB().esSola(ej), 'la de enero a mano tiene el id de la Mesa');
      igual(jeSin(ej), jeSin(CB().deTramo(CLIENTE, acu, '2027-01', '', 'x')), '«+ Factura» no hace lo mismo');
    } finally { await jeFin(); }
  });
  prueba('JE2', 'El Mac cerrado su día, la primera vez y «El mes antes» (D-533): el 21 se crea con la fecha del día 5 (ya vencida); nunca las de meses de antes (octubre y noviembre sin factura); con «El mes antes», el 4 la de diciembre y el 6 la de enero; la primera vez, de golpe, las dos', async () => {
    await jeBase({ reloj: '2026-12-21T10:00:00+01:00' });
    try {
      const v = await M.cobros.solas(); igual(v.facturas.map(x => [x.mes, x.emitida, x.vence, x.vencida]), [['2026-12', '2026-12-05', '2026-12-20', true]], 'lo que crearía: ' + json(v));
      igual((await jePasar()).map(r => r.periodo), ['2026-12'], 'lo que creó');
      const r = await jeRec('2026-12'); igual([r.emitida, r.vence], ['2026-12-05', '2026-12-20'], 'sus fechas');
      igual((await jeSolas()).map(x => x.periodo), ['2026-12'], 'creó las de meses de antes');
      // «El mes antes»
      await M._test.cobBorrarTodo(); M._test.solas(false);
      await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true, adelanto: true });
      relojEn('2026-12-04T10:00:00+01:00'); await jePasar(); M._test.solas(true);
      igual((await jePasar()).map(x => [x.periodo, x.emitida]), [['2026-12', '2026-11-05']], 'el 4 de diciembre, por adelantado');
      relojEn('2026-12-06T10:00:00+01:00');
      igual((await jePasar()).map(x => [x.periodo, x.emitida, x.vence]), [['2027-01', '2026-12-05', '2026-12-20']], 'el 6 de diciembre, por adelantado');
      // la primera vez
      await M._test.cobBorrarTodo(); M._test.solas(false);
      await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true, adelanto: true });
      await jePasar(); M._test.solas(true);
      igual((await jePasar()).map(x => x.periodo), ['2026-12', '2027-01'], 'la primera vez, de golpe');
    } finally { await jeFin(); }
  });
  prueba('JE3', 'Cuándo nunca la crea (D-533): un mes que ya cubre una factura (otra hecha a mano o un tramo de dos meses); un acuerdo que acabó, que aún no empieza, por tramos o sin completar; un cobro puntual no cubre ningún mes y la crea igual', async () => {
    const casos = [
      ['hecha a mano', { cobros: [jeHecha('2026-12', { cobrada: '' })] }],
      ['un tramo que lo cubre', { cobros: [jeHecha('2026-11', { hasta: '2026-12', importe: 1210, base: 1000 })] }],
      ['acabó', { acu: { termina: '2026-11' } }],
      ['aún no empieza', { acu: { desde: '2027-01' } }],
      ['trimestral', { acu: { pago: 'trimestral', importe: 1815, base: 1500 } }],
      ['sin plazo', { acu: { plazo: null } }]];
    try {
      for (const [que, o] of casos) {
        await jeBase(o);
        igual(await jePasar(), [], que); igual((await jeSolas()).length, 0, que + ': la escribió');
        M._test.solas(false);
      }
      await jeBase({ cobros: [{ id: 'je-pun', cliente: CLIENTE, periodo: '', concepto: 'Edición extra JE3', importe: 121, base: 100, iva: 21, emitida: '2026-12-02', vence: '2026-12-17' }] });
      igual((await jePasar()).map(r => r.periodo), ['2026-12'], 'con un cobro puntual');
    } finally { await jeFin(); }
  });
  prueba('JE4', 'Una borrada no vuelve (D-533): la de la Mesa borrada deja su lápida y «Deshacer» la devuelve; borrar una hecha a mano de este mes (o un tramo que lo cubre) deja la lápida del id de la Mesa de los meses desde este (nunca de los de antes) y su «Deshacer» devuelve la suya; «Exportar» lleva las lápidas e importar no la resucita', async () => {
    await jeBase();
    try {
      await jePasar(); const x = await CB().borrar(jeId('2026-12')); ok(x && x.rec, 'borrar');
      igual(await jePasar(), [], 'la borrada vuelve'); ok((await jeRec('2026-12')).borrado, 'sin su lápida');
      await CB().devolver(x); ok(!(await jeRec('2026-12')).borrado, '«Deshacer» no la devuelve');
      igual((await jeSolas()).length, 1, 'borrar la suya deja otras lápidas');
      // una hecha a mano
      await M._test.cobBorrarTodo(); M._test.solas(false);
      await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true });
      await M.cobros.cargar([jeHecha('2026-10'), jeHecha('2026-12', { cobrada: '' }), jeHecha('2026-11', { id: 'je-tramo', periodo: '2026-11', hasta: '2027-01', cobrada: '' })]);
      await jePasar(); M._test.solas(true);
      const y = await CB().borrar('je-2026-12'); ok(y && y.rec, 'borrar la de diciembre');
      ok((await jeRec('2026-12') || {}).borrado, 'sin la lápida de diciembre');
      igual(await jePasar(), [], 'tras borrar la hecha a mano');
      await CB().devolver(y); ok(M.cobros.ver(CLIENTE).some(r => r.id === 'je-2026-12'), '«Deshacer» no devuelve la hecha a mano');
      await CB().borrar('je-2026-10'); ok(!(await jeRec('2026-10')), 'una de antes deja lápida');
      await CB().borrar('je-tramo');
      igual((await jeSolas()).map(r => [r.periodo || r.id.slice(-7), !!r.borrado]).sort(), [['2026-12', true], ['2027-01', true]], 'las lápidas del tramo');
      ok(!(await jeRec('2026-11')), 'una lápida de noviembre (antes de este mes)');
      await CB().borrar('je-2026-12'); igual(await jePasar(), [], 'diciembre');
      // «Exportar» las lleva
      const ex = await M.exportAll({ returnBlob: true }), j = JSON.parse(await ex.text());
      ok((j.cobros || []).some(r => r.id === jeId('2026-12') && r.borrado), 'no lleva la lápida');
      M._test.solas(false); await M._test.cobBorrarTodo();
      const im = await M.importData(ex, { confirm: false }); ok(!im || !im.error, 'importar: ' + json(im));
      await hasta(async () => (await jeRec('2026-12') || {}).borrado, 3000, 'la lápida de vuelta');
      M._test.solas(true); igual(await jePasar(), [], 'tras importar');
    } finally { await jeFin(); }
  });
  prueba('JE5', 'Quién la crea (D-533): nunca en «Vista cliente», en una pestaña en pausa, con la nube activada sin el turno o sin estar al día, mientras baja la nube, con «Entrar y traer tu Mesa» o la nube de este navegador sin activar, durante una importación ni sobre una lectura fallida; con «Editar cliente» de ese cliente abierto, al cerrarlo; otra pestaña que la hizo antes gana', async () => {
    await jeBase();
    const N = M._in.NUBE, P0 = W.IDBObjectStore.prototype.getAll;
    const nada = async que => { igual(await jePasar(), [], que); ok(!(await jeRec('2026-12')), que + ': la creó'); };
    try {
      await vistaCliente(true); ok(!CB().solasPuede(), '«Vista cliente»'); await nada('«Vista cliente»'); await vistaCliente(false);
      const bc = new W.BroadcastChannel('mesa-feed');
      try {
        bc.postMessage({ t: 'claim', id: 'otra-pestana-de-prueba' }); await hasta(() => M._in.locked, 3000, 'la mesa pausada');
        ok(!CB().solasPuede(), 'en pausa'); await nada('en pausa');
      } finally { bc.close(); M._test.solas(false); qa('.lock').forEach(x => x.remove()); await M._test.claim(); await hasta(() => !M._in.locked, 3000, 'la mesa activa otra vez'); await jeQuieto(); }
      N.activa = true; N.modo = 'pausada'; N.alDia = true; ok(!CB().solasPuede(), 'la nube sin el turno');
      N.modo = 'turno'; N.alDia = false; ok(!CB().solasPuede(), 'la nube sin estar al día');
      N.alDia = true; N.bajando = Promise.resolve(); ok(!CB().solasPuede(), 'mientras baja la nube');
      N.bajando = null; ok(CB().solasPuede(), 'con el turno y al día');
      N.activa = false; N.modo = null; N.alDia = false;
      W.localStorage.setItem('mesa-nube', '1'); ok(!CB().solasPuede(), 'la nube de este navegador sin activar'); await nada('la nube sin activar'); W.localStorage.removeItem('mesa-nube');
      W.localStorage.setItem('mesa-nube-traer', '1'); ok(!CB().solasPuede(), '«Entrar y traer tu Mesa»'); W.localStorage.removeItem('mesa-nube-traer');
      // una lectura fallida
      W.IDBObjectStore.prototype.getAll = function (...x) { if (this.name === 'acuerdos') throw new W.DOMException('falla de prueba', 'UnknownError'); return P0.apply(this, x); };
      try { M._test.acuOlvidar(); await CB().leer(true); ok(CB().mal(), 'la lectura no falló'); await nada('con una lectura fallida'); } finally { W.IDBObjectStore.prototype.getAll = P0; }
      await CB().leer(true); ok(!CB().mal(), 'la lectura sigue mal');
      // durante una importación
      const ex = await M.exportAll({ returnBlob: true }), P1 = W.IDBObjectStore.prototype.put, vio = [];
      M._test.solas(false); await M._test.cobBorrarTodo(); M._test.solas(true);   // something for the import to write: its agreement
      W.IDBObjectStore.prototype.put = function (...x) { if (['acuerdos', 'cobros', 'boards', 'clients'].includes(this.name)) vio.push(CB().solasPuede()); return P1.apply(this, x); };
      try { const im = await M.importData(ex, { confirm: false }); M._test.solas(false); ok(!im || !im.error, 'importar: ' + json(im)); } finally { W.IDBObjectStore.prototype.put = P1; }
      ok(vio.length && vio.every(v => v === false), 'durante la importación: ' + json(vio));
      await jeQuieto(); M._test.solas(false);
      // «Editar cliente» abierto de ese cliente
      await M._test.cobBorrarTodo();
      await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true }); await jePasar(); M._test.solas(true);
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => q('.detail[data-dlg="editclient"] .co-pane'), 3000, '«Editar cliente»');
      await nada('con «Editar cliente» abierto');
      M._in.closeDetail();
      await hasta(async () => !!(await jeRec('2026-12')), 4000, 'al cerrar «Editar cliente»');
      // otra pestaña (u otro ordenador) que la hizo antes
      await M._test.cobBorrarTodo(); M._test.solas(false);
      await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true }); await jePasar(); M._test.solas(true);
      const otra = { ...CB().deTramo(CLIENTE, CB().acuerdos(CLIENTE)[0], '2026-12', '', jeId('2026-12')), factura: 'OTRA', at: '2026-12-06T08:00:00.000Z' };
      await M._in.diario.sinDiario('cobros', 'readwrite', s => s.put(otra, otra.id));
      igual(await jePasar(), [], 'otra pestaña ya la hizo'); igual((await jeRec('2026-12')).factura, 'OTRA', 'la escribió encima');
    } finally { N.activa = false; N.bajando = null; N.modo = null; N.alDia = false; W.IDBObjectStore.prototype.getAll = P0; await jeFin(); }
  });
  prueba('JE6', 'El iPhone nunca la crea (D-533): movil.html con su día pasado no crea nada ni escribe', async () => {
    await jeBase({ reloj: '2026-12-04T10:00:00+01:00' }); M._test.solas(false);
    try {
      await enMovilPagina(async () => {
        M._test.reloj(Date.parse('2026-12-06T10:00:00+01:00')); M._test.solas(true);
        try {
          await hasta(() => M._in.cob, 5000, 'el núcleo');
          const n = contarEscrituras(); ok(!M._in.cob.solasPuede(), 'el iPhone puede');
          igual(await M._in.cob.solasPasar('prueba'), [], 'el iPhone la creó'); await espera(1500);
          ok(!n.de.some(x => /cobros/.test(x)), 'el iPhone escribió: ' + n.de.join(', '));
        } finally { M._test.solas(false); }
      });
      ok(!(await jeRec('2026-12')), 'desde el iPhone');
    } finally { await jeFin(); }
  });
  prueba('JE7', '«Falta el PDF» (D-533): en «Cobros» de un cliente con IVA la fila de la que creó la Mesa lo dice hasta que tiene número o PDF; una hecha a mano y un cliente «Sin IVA», «Subir PDF»', async () => {
    await jeBase({ cobros: [jeHecha('2026-11', { factura: '', cobrada: '' })] });
    try {
      await jePasar();
      await CB().dlgCliente(CLIENTE, 'cobros');
      const sub = id => q(`.detail[data-dlg="editclient"] tr.co-f[data-id="${id}"] [data-co="subir"]`);
      const b = await hasta(() => sub(jeId('2026-12')), 3000, 'su fila');
      igual([b.textContent.trim(), sub('je-2026-11').textContent.trim()], ['Falta el PDF', 'Subir PDF'], 'las dos filas');
      const num = q(`.detail[data-dlg="editclient"] tr.co-f[data-id="${jeId('2026-12')}"] [data-co="num"]`);
      num.focus(); num.value = 'JE-7'; num.dispatchEvent(new W.Event('input', { bubbles: true })); num.dispatchEvent(new W.Event('change', { bubbles: true }));   // as one types it: with its focus, a redraw keeps it
      await hasta(() => sub(jeId('2026-12')) && sub(jeId('2026-12')).textContent.trim() === 'Subir PDF', 3000, 'con su número');
      M._in.closeDetail();
      // con su PDF (sin número), tampoco
      await CB().parche(jeId('2026-12'), { factura: '' });
      const ad = await M.cobros.adjuntar(jeId('2026-12'), pdfDe('je7'), 'JE-7.pdf'); ok(ad && ad.ok, 'su PDF: ' + json(ad));
      await CB().dlgCliente(CLIENTE, 'cobros');
      ok(!q(`.detail[data-dlg="editclient"] tr.co-f[data-id="${jeId('2026-12')}"] .co-falta`), 'con su PDF dice «Falta el PDF»');
      M._in.closeDetail();
      // un cliente «Sin IVA»: la suya nace sin IVA y sin «Falta el PDF» (segunda ronda: antes que el acuerdo sin IVA, por su camino)
      await M._in.idbDel('cobros', jeId('2026-12')); M._test.solas(false); await CB().leer(true);
      const s = await M.cobros.sinIva(CLIENTE, true); ok(s && s.ok, 'sin IVA: ' + json(s));
      await CB().solasPasar('antes'); M._test.solas(true); await jePasar();
      igual((await jeRec('2026-12') || {}).iva, 0, 'la de un cliente sin IVA');
      await CB().dlgCliente(CLIENTE, 'cobros');
      igual((await hasta(() => sub(jeId('2026-12')), 3000, 'su fila')).textContent.trim(), 'Subir PDF', 'un cliente sin IVA');
      M._in.closeDetail(); await M.cobros.sinIva(CLIENTE, false);
      // su IVA, no el del cliente: una de un acuerdo «sin IVA» en un cliente con IVA (revisión)
      await M._in.idbDel('cobros', jeId('2026-12')); M._test.solas(false); await CB().leer(true);
      await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 500, base: 500, iva: 0, dia: 5, plazo: 15, desde: '2026-10', renueva: true });
      await CB().solasPasar('antes'); M._test.solas(true); await jePasar();
      igual((await jeRec('2026-12') || {}).iva, 0, 'la de un acuerdo sin IVA');
      await CB().dlgCliente(CLIENTE, 'cobros');
      igual((await hasta(() => sub(jeId('2026-12')), 3000, 'su fila')).textContent.trim(), 'Subir PDF', 'una sin IVA en un cliente con IVA');
    } finally { M._in.closeDetail(); await M.cobros.sinIva(CLIENTE, false); await jeFin(); }
  });

  // ---- 5.2: a su web sola (D-534) ----
  // its web as sent on one day: the frame's clock, Date too, at that day (a send stamps its prints with the real one)
  async function jeEnDia(iso, fn) {
    const D0 = W.Date, t = Date.parse(iso); relojEn(iso);
    class Dia extends D0 { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } }
    W.Date = Dia; try { return await fn(); } finally { W.Date = D0; }
  }
  const jeEscribe = (sv, n0) => sv.pedidos.slice(n0).filter(p => p.met !== 'GET' && !/\/rpc\//.test(p.ruta)).map(p => p.met + ' ' + p.ruta.split('?')[0]);
  async function jeEnviada(sv) {   // sent by hand on 6 November: October charged, November pending
    wbSesion();
    await jeEnDia('2026-11-06T10:00:00+01:00', async () => { const r = await M.web.enviar(); ok(r && !r.error, 'no se envió: ' + json(r)); });
    ok(sv.db.pagos.length === 2 && sv.db.clientes.length === 1, 'lo enviado el 6 de noviembre: ' + json(sv.db.pagos));
    return sv.pedidos.length;
  }
  const jeBaseWeb = () => jeBase({ reloj: '2026-11-06T10:00:00+01:00', cobros: [jeHecha('2026-10'), jeHecha('2026-11', { cobrada: '' })] }).then(() => M._test.solas(false));
  prueba('JE8', 'A su web sola (D-534): enviada a mano el 6 de noviembre, la de diciembre que la Mesa crea el día 5 va sola (su fila de cliente, sin tocar su foto, y su pago, sin PDF, sin barrido ni meses) aunque el tramo de hoy y la próxima emisión cambiaron con el calendario; su web queda al día; mirar otra vez no envía nada más', async () => {
    await jeBaseWeb();
    try {
      await conWeb(async sv => {
        const n0 = await jeEnviada(sv);
        sv.db.clientes[0].foto = `${CLIENTE}/foto-je8.jpg`;
        relojEn('2026-12-05T10:00:00+01:00'); M._test.solas(true);
        igual((await jePasar()).map(r => r.id), [jeId('2026-12')], 'la de diciembre');
        await hasta(() => sv.db.pagos.some(p => p.id === jeId('2026-12')), 5000, 'que vaya sola a su web');
        igual(await M.web.solas(true), [], 'mirar otra vez'); await espera(700);
        igual(jeEscribe(sv, n0), ['POST /rest/v1/clientes', 'POST /rest/v1/pagos'], 'lo que escribió en su web');
        const pg = sv.db.pagos.find(p => p.id === jeId('2026-12')), cl = sv.db.clientes[0];
        igual([pg.importe_cent, pg.emitida, pg.vence, pg.pdf, pg.periodo, pg.factura], [60500, '2026-12-05', '2026-12-20', null, '2026-12', null], 'su pago');
        igual([cl.proxima_emision, cl.cubre_de, cl.foto], ['2027-01-05', '2026-12', `${CLIENTE}/foto-je8.jpg`], 'su fila');
        M.web._test.olvidar(); await M.web.repasar();
        ok(!M.web.estado().grupos.some(g => g.key === '@cli'), 'su ficha sigue por enviar: ' + json(M.web.estado().grupos));
      });
    } finally { await jeFin(); }
  });
  prueba('JE9', 'Se queda por enviar (D-534): con una factura marcada cobrada y sin enviar entre medias; una ya vencida (el Mac cerrado su día); un cliente que su web nunca tuvo; si falla, la lista dice por qué y la vez siguiente va', async () => {
    try {
      // cobrada entre medias
      await jeBaseWeb();
      await conWeb(async sv => {
        const n0 = await jeEnviada(sv);
        relojEn('2026-11-25T10:00:00+01:00'); ok((await M.cobros.cargar([jeHecha('2026-11', { cobrada: '2026-11-20' })])).ok, 'cobrada');
        relojEn('2026-12-05T10:00:00+01:00'); M._test.solas(true); await jePasar();
        await M.web.solas(true); await espera(700);
        igual(jeEscribe(sv, n0), [], 'con otra cobrada sin enviar');
        M.web._test.olvidar(); await M.web.repasar();
        const g = M.web.estado().grupos.find(x => x.key === '@cli'); ok(g, 'su ficha no sale por enviar: ' + json(M.web.estado().grupos));
      });
      // ya vencida
      await jeBaseWeb();
      await conWeb(async sv => {
        const n0 = await jeEnviada(sv);
        relojEn('2026-12-21T10:00:00+01:00'); M._test.solas(true); igual((await jePasar()).map(r => r.periodo), ['2026-12'], 'la creó');
        await M.web.solas(true); await espera(700); igual(jeEscribe(sv, n0), [], 'ya vencida');
      });
      // su web nunca lo tuvo
      await jeBaseWeb();
      await conWeb(async sv => {
        wbSesion(); relojEn('2026-12-05T10:00:00+01:00'); M._test.solas(true); await jePasar();
        await M.web.solas(true); await espera(700); igual(jeEscribe(sv, 0), [], 'un cliente nunca enviado');
      });
      // falla y la vez siguiente va
      await jeBaseWeb();
      await conWeb(async sv => {
        const n0 = await jeEnviada(sv), f1 = sv.fetch;
        W.fetch = async (u, op = {}) => (String(u).includes('/rest/v1/pagos') && (op.method || 'GET').toUpperCase() === 'POST' ? new W.Response(JSON.stringify({ message: 'caído (prueba)' }), { status: 500, headers: { 'Content-Type': 'application/json' } }) : f1(u, op));
        try {
          relojEn('2026-12-05T10:00:00+01:00'); M._test.solas(true); await jePasar();
          await hasta(() => M.web._test.SOLA_MAL.has(CLIENTE), 5000, 'que diga que falló');
          M.web._test.olvidar(); await M.web.repasar(); M._in.render(); await espera(60); await inAbrir();
          const f = inFilas('web').find(x => /Su ficha, su plan o sus pagos/.test(x.textContent));
          ok(f && /no se pudo enviar sola su factura/.test(f.textContent), 'la fila no dice por qué: ' + (f && f.textContent)); M._in.closeDetail();
        } finally { W.fetch = f1; }
        await M.web.solas(true);
        ok(sv.db.pagos.some(p => p.id === jeId('2026-12')) && !M.web._test.SOLA_MAL.has(CLIENTE), 'la vez siguiente no fue: ' + json(jeEscribe(sv, n0)));
      });
    } finally { await jeFin(); }
  });

  // «Renegociar el», solo (D-535 a D-538). Un semestral desde junio (2700 € + IVA): sus periodos acaban el 30 nov y el 31 may.
  const JE_SEM = { pago: 'semestral', importe: 3267, base: 2700, iva: 21, dia: 1, plazo: 15, desde: '2026-06', renueva: true };
  const jeAcuR = () => CB().acuerdos(CLIENTE).find(a => a.cubre !== false) || {};
  const jeRen = (id) => ((CB().acuerdos(CLIENTE).find(a => !id || a.id === id)) || {}).renegociar || '';
  const JE_VIEJO = '2026-11-01T10:00:00.000Z';   // before RENEG_CORTE
  async function jeAcus(recs, o = {}) {           // agreements as a Mesa of before left them (never through acuPoner)
    jeOn(false); await M._test.cobBorrarTodo();
    if (recs.length) await M._in.diario.sinDiario('acuerdos', 'readwrite', s => recs.forEach(r => s.put(r, r.id)));
    if (o.leg) await M._in.editarCliente(CLIENTE, x => ({ ...x, acuerdo: o.leg, acuerdoAt: JE_VIEJO }));
    M._test.acuOlvidar(); await M._in.loadClients(); await CB().leer(true); if (CB().solasPasar) await CB().solasPasar('antes'); jeOn(true);
  }
  prueba('JE10', '«Renegociar el», solo (D-535): al crear un acuerdo por tramos con «Cubre desde» en el Mac, el último día de su periodo pagado en curso; cambiar su pago, «Cubre desde» o su duración lo recalcula si era la automática, respeta la que puso Kevin y no rellena la que quitó; un mensual, un solo pago sin duración y MESA.cobros.acuerdo, sin ella; la fecha siguiente («Hecho») es el fin del periodo siguiente', async () => {
    await jeBase({ acu: null }); jeOn(false);
    try {
      const id0 = () => CB().acuerdos(CLIENTE)[0].id, cambia = c => CB().acuCambiar(CLIENTE, id0(), c);
      await CB().acuGuardar(CLIENTE, JE_SEM, true); igual(jeRen(), '2027-05-31', 'semestral desde junio, el 6 de diciembre');
      await cambia({ desde: '2026-09' }); igual(jeRen(), '2027-02-28', '«Cubre desde» septiembre');
      await cambia({ pago: 'anual' }); igual(jeRen(), '2027-08-31', 'anual');
      await cambia({ meses: 12, renueva: false }); igual(jeRen(), '2027-08-31', 'con su duración (lo que acaba)');
      await cambia({ renegociar: '2027-03-15' }); igual(jeRen(), '2027-03-15', 'la de Kevin');
      await cambia({ desde: '2026-10' }); igual(jeRen(), '2027-03-15', 'la de Kevin no se respeta');
      await cambia({ renegociar: '' }); igual(jeRen(), '', 'quitada');
      await cambia({ pago: 'semestral', meses: null, renueva: true }); igual(jeRen(), '', 'la quitada se rellena');
      await cambia({ importe: 3300, base: null, iva: null }); igual(jeRen(), '', 'el importe la cambia');
      // un mensual que pasa a trimestral; un solo pago, con y sin duración
      await M._test.cobBorrarTodo(); await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true }, true);
      igual(jeRen(), '', 'un mensual');
      await cambia({ pago: 'trimestral' }); igual(jeRen(), '2026-12-31', 'de mensual a trimestral');
      await M._test.cobBorrarTodo(); await CB().acuGuardar(CLIENTE, { pago: 'unico', importe: 2000, dia: 1, plazo: 15, desde: '2026-11' }, true); igual(jeRen(), '', 'un solo pago sin duración');
      await cambia({ meses: 4 }); igual(jeRen(), '2027-02-28', 'un solo pago de 4 meses');
      // cortado por el siguiente: el nuevo, el suyo; el de antes, con su automática de antes del corte, sigue
      await M._test.cobBorrarTodo(); await CB().acuGuardar(CLIENTE, { ...JE_SEM, desde: '2026-10' }, true); igual(jeRen(), '2027-03-31', 'semestral desde octubre');
      const viejo = id0(); await CB().acuNuevo(CLIENTE, '2027-03');
      const nuevo = CB().acuerdos(CLIENTE).find(a => a.id !== viejo); igual(nuevo && nuevo.renegociar, '2027-08-31', 'el nuevo desde marzo');
      await CB().acuCambiar(CLIENTE, viejo, { meses: 12 }); igual(jeRen(viejo), '2027-02-28', 'el de antes, cortado por el nuevo');
      ok(CB().renegInfo(CB().acuerdos(CLIENTE).find(a => a.id === viejo)).otro, 'el cortado no dice «sigue otro acuerdo»');
      // con un hueco entre los dos, el primero no lo dice (segunda ronda)
      await M._test.cobBorrarTodo(); await CB().acuGuardar(CLIENTE, { pago: 'unico', importe: 2000, dia: 1, plazo: 15, desde: '2026-11', meses: 4 }, true); const u4 = id0();
      await CB().acuNuevo(CLIENTE, '2027-06');
      const iu = CB().renegInfo(CB().acuerdos(CLIENTE).find(a => a.id === u4)); ok(iu && !iu.otro, 'con un hueco: ' + JSON.stringify(iu));
      // «Hecho» y después un cambio: la fecha guarda su sitio (revisión)
      await M._test.cobBorrarTodo(); await CB().acuGuardar(CLIENTE, JE_SEM, true); igual(jeRen(), '2027-05-31', 'otra vez');
      await cambia({ renegociar: '2027-11-30' });   // as «Hecho» leaves it
      await cambia({ meses: 12 }); igual(jeRen(), '2027-11-30', 'un cambio deshizo el «Hecho»');
      await cambia({ desde: '2026-09' }); igual(jeRen(), '2027-08-31', 'su sitio, con «Cubre desde» septiembre');
      // la primera que escribe Kevin, tal cual (revisión)
      await M._test.cobBorrarTodo(); await CB().acuGuardar(CLIENTE, { pago: 'mensual', renegociar: '2027-03-01' }, true); igual(jeRen(), '2027-03-01', 'la primera fecha escrita, en un mensual');
      await M._test.cobBorrarTodo(); await CB().acuGuardar(CLIENTE, { ...JE_SEM, renegociar: '2027-03-01' }, true); igual(jeRen(), '2027-03-01', 'la primera fecha escrita, en uno por tramos');
      // sus periodos, los tramos de sus facturas: 10 meses de 3 en 3 que se renuevan, 3 · 3 · 3 · 1 (revisión)
      igual(CB().renegFines({ pago: 'trimestral', importe: 1, desde: '2026-06', meses: 10, renueva: true }).slice(0, 5), ['2026-08-31', '2026-11-30', '2027-02-28', '2027-03-31', '2027-06-30'], 'los periodos de 10 meses');
      // MESA.cobros.acuerdo (las skills) no la pone; la ficha del cliente tampoco cambia sin «mano»
      await M._test.cobBorrarTodo(); ok((await M.cobros.acuerdo(CLIENTE, JE_SEM)).ok, 'MESA.cobros.acuerdo'); igual(jeRen(), '', 'MESA.cobros.acuerdo la puso');
      // la fecha siguiente
      const C = CB(), sem = { ...JE_SEM, renegociar: '2027-05-31' };
      igual([C.renegSig(sem, '2026-12-06'), C.renegSig({ ...sem, renegociar: '2026-11-30' }, '2026-12-06'), C.renegSig({ ...sem, renegociar: '2027-03-15' }, '2026-12-06')], ['2027-11-30', '2027-05-31', '2027-05-31'], 'la siguiente');
      igual([C.renegSig({ ...sem, meses: 12, renueva: false }, '2026-12-06'), C.renegSig({ pago: 'mensual', importe: 605, desde: '2026-10', renegociar: '2027-01-19' }, '2026-12-06')], ['', ''], 'sin siguiente (acaba, o un mensual)');
      // en «Editar cliente · Cobros»: el campo se rellena al cambiar el pago
      await M._test.cobBorrarTodo(); await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true }, true);
      await CB().dlgCliente(CLIENTE, 'cobros');
      const campo = k => q(`.detail [data-co="cuota"][data-k="${k}"]`);
      await hasta(() => campo('pago'), 4000, 'el acuerdo en «Cobros»'); igual(campo('renegociar').value, '', 'el mensual con fecha');
      coCambiar(campo('pago'), 'trimestral');
      await hasta(() => jeRen() === '2026-12-31' && campo('renegociar') && campo('renegociar').value === '2026-12-31', 4000, 'el campo «Renegociar el» no se rellenó');
      ok(/30 días antes/.test(CB().tituloA(CB().acuerdos(CLIENTE)[0]) || '') || /30 días antes/.test(q('.detail').innerHTML), 'su título no dice «30 días antes»');
    } finally { M._in.closeDetail(); await jeFin(); }
  });
  prueba('JE11', 'Los de antes, una vez (D-536): un acuerdo por tramos guardado antes del corte y sin fecha la recibe sola, una vez y con las guardas de D-533 (MESA.cobros.solas la dice antes, sin escribir); quitada, no vuelve; los de después del corte, los que tienen fecha y los de la ficha del cliente (que pasan a su almacén) igual', async () => {
    await jeBase({ acu: null }); jeOn(false);
    try {
      const A = { id: 'je-acu-a', cliente: CLIENTE, ...JE_SEM, at: JE_VIEJO };
      await jeAcus([A]);
      const n = contarEscrituras(), v = await M.cobros.solas(); igual(n.total, 0, 'mirar escribe: ' + n.de.join(', '));
      igual(v.renegociar, [{ cliente: CLIENTE, nombre: NOMBRE, acuerdo: 'je-acu-a', fecha: '2027-05-31' }], 'MESA.cobros.solas: ' + json(v));
      await vistaCliente(true); await jePasar(); ok(!(await M._in.idbGet('acuerdos', 'je-acu-a')).renegociar, 'en «Vista cliente»'); await vistaCliente(false);
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => q('.detail[data-dlg="editclient"] .co-pane'), 3000, '«Editar cliente»');
      await jePasar(); ok(!(await M._in.idbGet('acuerdos', 'je-acu-a')).renegociar, 'con «Editar cliente» abierto'); M._in.closeDetail();
      await jePasar();
      const r = await M._in.idbGet('acuerdos', 'je-acu-a'); igual(r.renegociar, '2027-05-31', 'no la recibió'); ok(r.at > JE_VIEJO, 'su «at» no cambió');
      igual((await M.cobros.solas()).renegociar, [], 'sigue pendiente');
      await CB().acuCambiar(CLIENTE, 'je-acu-a', { renegociar: '' }); await jePasar(); await espera(300); await jePasar();
      ok(!(await M._in.idbGet('acuerdos', 'je-acu-a')).renegociar, 'quitada, volvió');
      // después del corte, con fecha y un mensual
      for (const [que, rec] of [['de después del corte', { ...A, at: '2099-01-01T00:00:00.000Z' }], ['con su fecha', { ...A, renegociar: '2027-01-15' }], ['un mensual', { ...A, pago: 'mensual', importe: 605, base: 500, dia: 5 }]]) {
        await jeAcus([rec]); igual((await M.cobros.solas()).renegociar, [], que + ': MESA.cobros.solas'); await jePasar();
        igual((await M._in.idbGet('acuerdos', 'je-acu-a')).renegociar || '', rec.renegociar || '', que);
      }
      // el de la ficha del cliente (de antes del almacén)
      await jeAcus([], { leg: { pago: 'trimestral', importe: 544.5, base: 450, iva: 21, dia: 1, plazo: 10, desde: '2026-10', renueva: true } });
      igual((await M.cobros.solas()).renegociar.map(x => [x.acuerdo, x.fecha]), [[CLIENTE + '-a1', '2026-12-31']], 'el de la ficha');
      await jePasar();
      const l = await M._in.idbGet('acuerdos', CLIENTE + '-a1'); igual(l && l.renegociar, '2026-12-31', 'el de la ficha no la recibió');
      ok(!(M._in.CL.find(c => c.id === CLIENTE) || {}).acuerdo, 'sigue en la ficha del cliente');
    } finally { M._in.closeDetail(); await vistaCliente(false); await M._in.editarCliente(CLIENTE, o => { const x = { ...o }; delete x.acuerdo; delete x.acuerdoAt; return x; }); await jeFin(); }
  });
  prueba('JE12', 'Avisos del Mac (D-538, D-537): la línea de «Acuerdos» sale 30 días antes (no 14) y, en uno por tramos, dice su periodo, cuándo y el importe del siguiente; su clic derecho (y ⇧F10) da «Hecho»: la fecha pasa al fin del periodo siguiente, como un paso de ⌘Z, y su clic sigue abriendo «Cobros»', async () => {
    await jeBase({ acu: null }); jeOn(false);
    try {
      await CB().acuGuardar(CLIENTE, JE_SEM, true); igual(jeRen(), '2027-05-31', 'su fecha');
      relojEn('2027-04-30T10:00:00+02:00'); await paginaAbierta(); await M.personal.render();
      await hasta(() => M.personal._p.st.on && q('.pp-grupo'), 3000, 'la página sin pintar'); await espera(40);
      ok(!ppGrupo('acuerdos'), 'a 31 días ya sale');
      relojEn('2027-05-01T10:00:00+02:00'); await M.personal.render(); await espera(40);
      const g = await hasta(() => ppGrupo('acuerdos'), 3000, 'a 30 días, el grupo «Acuerdos»');
      ok(/Renegociar el acuerdo/.test(g.textContent) && /en 30 días · se cumple su semestre 31 may · 2\.?700 € \+ 567 € IVA el siguiente/.test(g.textContent), 'lo que dice: ' + g.textContent);
      const b = () => q('.pp-grupo[data-cat="acuerdos"] [data-acu]');
      // clic derecho: «Hecho»
      const ae = () => W.document.activeElement, enFila = () => !!(ae() && ae().closest && ae().closest('.pp-av'));
      if (ae() && ae().blur) ae().blur();
      clicDerecho(b()); let m = await hasta(() => q('.pp-menu'), 2000, 'su clic derecho');
      igual([...m.querySelectorAll('button')].map(x => x.textContent.trim()), ['Hecho'], 'su menú'); m.querySelector('[data-a="hecho"]').click();
      await hasta(() => jeRen() === '2027-11-30', 3000, '«Hecho» no la pasó al 30 nov');
      await hasta(() => !ppGrupo('acuerdos'), 3000, 'la fila sigue');
      ok(!enFila(), 'con el ratón, el foco a una fila');   // only with the keyboard (segunda ronda)
      ok(/Renegociado · Acuerdo de .* · ahora el 30 nov/.test(qa('.toasts .toast').map(t => t.textContent).join(' | ')), 'su aviso no dice la fecha nueva');
      tecla('z', { meta: true, code: 'KeyZ' }); await hasta(() => jeRen() === '2027-05-31' && ppGrupo('acuerdos'), 3000, '⌘Z no la devolvió');
      tecla('z', { meta: true, shift: true, code: 'KeyZ' }); await hasta(() => jeRen() === '2027-11-30' && !ppGrupo('acuerdos'), 3000, '⇧⌘Z no la rehizo');
      tecla('z', { meta: true, code: 'KeyZ' }); await hasta(() => jeRen() === '2027-05-31' && ppGrupo('acuerdos'), 3000, '⌘Z otra vez');
      // ⇧F10 con el foco en la fila
      b().focus(); tecla('F10', { shift: true, en: b() }); m = await hasta(() => q('.pp-menu'), 2000, '⇧F10');
      m.querySelector('[data-a="hecho"]').click(); await hasta(() => jeRen() === '2027-11-30', 3000, '«Hecho» desde el teclado');
      await hasta(() => !ppGrupo('acuerdos'), 3000, 'la fila sigue (teclado)');
      { const f0 = q('.pp-grupo .pp-av'); ok(f0 ? ae() === f0 : ae() === W.document.body, 'con el teclado, el foco perdido: ' + (ae() && ae().className)); }
      await M.personal.deshacer(); await hasta(() => jeRen() === '2027-05-31' && b(), 3000, '⌘Z otra vez');
      // en pausa, nada que ofrecer (revisión)
      const bc = new W.BroadcastChannel('mesa-feed');
      try {
        bc.postMessage({ t: 'claim', id: 'otra-pestana-je12' }); await hasta(() => M._in.locked, 3000, 'la mesa pausada');
        clicDerecho(b()); await espera(150); ok(!q('.pp-menu'), 'en pausa ofrece «Hecho»');
      } finally { bc.close(); qa('.lock').forEach(x => x.remove()); await M._test.claim(); await hasta(() => !M._in.locked, 3000, 'la mesa activa otra vez'); }
      await paginaAbierta(); await M.personal.render(); await hasta(() => b(), 3000, 'la fila otra vez');
      // su clic, «Cobros»
      b().click(); await hasta(() => q('.detail[data-dlg="editclient"] .co-pane'), 3000, 'su clic no abre «Cobros»');
      M._in.closeDetail();
      // el último periodo de uno que no se renueva: «Hecho» la quita
      await CB().acuCambiar(CLIENTE, CB().acuerdos(CLIENTE)[0].id, { meses: 12, renueva: false }); igual(jeRen(), '2027-05-31', 'el que acaba');
      await M.personal.render(); await espera(40);
      ok(/se cumple su semestre 31 may · no se renueva/.test(ppGrupo('acuerdos').textContent), 'el que acaba: ' + ppGrupo('acuerdos').textContent);
      ok(await M.personal._p.acuHecho(CLIENTE, CB().acuerdos(CLIENTE)[0].id), '«Hecho»'); await hasta(() => jeRen() === '', 3000, 'sin siguiente, no quedó vacía');
    } finally { paginaCerrada(); M._in.closeDetail(); await jeFin(); }
  });
  prueba('JE13', '«Hecho» del iPhone (D-537): manda por acuRenegociar la fecha siguiente (sin operación nueva); la fila sale de Hoy si queda a más de 30 días y «Deshacer» devuelve la de antes', async () => {
    await jeBase({ acu: null }); jeOn(false);
    try {
      await CB().acuGuardar(CLIENTE, JE_SEM, true); const id = CB().acuerdos(CLIENTE)[0].id, key = M.status().key, ka = 'acu:' + id;
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-05-10T10:00:00+02:00'); await M.movil.releer();
          await irMovil('#hoy', `#movil .mv-dzw[data-dz="${ka}"]`);
          ok(/se cumple su semestre 31 may/.test(mvTxt(zaW(ka))), 'su fila: ' + mvTxt(zaW(ka)));
          sinAviso(); await zaAbre(ka); C.corte.demora = 400; zaToque(zaW(ka).querySelector('[data-a="dzacuhecho"]'));
          await hasta(() => zcCola7().length, 4000, 'nada en su cola');
          igual(zcCola7().map(o => [o.campo, o.slot, o.valor, o.visto]), [['acuRenegociar', id, { renegociar: '2027-11-30' }, { renegociar: '2027-05-31' }]], 'en su cola'); C.corte.demora = 0;
          await hasta(async () => (await M._in.idbGet('acuerdos', id)).renegociar === '2027-11-30', 15000, 'no pasó al 30 nov');
          const t = await hasta(() => /Renegociado · .* · ahora el 30 nov/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su «Deshacer»');
          await hasta(() => !M.movil._ST.guardando && !zaW(ka), 15000, 'a 204 días, sigue en Hoy');
          t.click();
          await hasta(async () => (await M._in.idbGet('acuerdos', id)).renegociar === '2027-05-31', 15000, '«Deshacer» no devolvió su fecha');
          await hasta(() => !M.movil._ST.guardando && zaW(ka), 15000, 'otra vez en Hoy');
          // pasada su fecha, la siguiente aún dentro de su aviso: la fila se queda, con la nueva (revisión)
          await espera(650); relojEn('2027-11-05T10:00:00+01:00'); await M.movil.releer();
          await hasta(() => zaW(ka) && /hace 158 días/.test(mvTxt(zaW(ka))), 6000, 'vencida en Hoy');
          ok(/^Se ha pasado/.test(zaW(ka).closest('section').querySelector('h2').textContent.trim()), 'vencida, no en «Se ha pasado»');
          sinAviso(); await zaAbre(ka); zaToque(zaW(ka).querySelector('[data-a="dzacuhecho"]'));
          let salio = 0; for (const t0 = Date.now(); Date.now() - t0 < 900;) { const f = W.document.querySelector(`#movil .mv-acu[data-id="${id}"]`); if (!f || f.closest('.dz-sale')) salio++; await espera(5); }   // never folded, not even a moment. The row itself (al día a propósito, lote 6 de «Clientes y Tareas»): while it saves it has its ring and no box to slide, some 6 to 25 ms, and looking for that box it fell by chance
          await hasta(async () => (await M._in.idbGet('acuerdos', id)).renegociar === '2027-11-30', 15000, 'no pasó al 30 nov');
          igual(salio, 0, 'la fila salió de Hoy con su fecha nueva a 25 días');
          await hasta(() => !M.movil._ST.guardando && zaW(ka) && /se cumple su semestre 30 nov/.test(mvTxt(zaW(ka))), 15000, 'la fila sin su fecha nueva');
          // guardado, Hoy se relee: la fila pasa de «Se ha pasado» a «Acuerdos» (segunda ronda)
          const sec = () => { const s0 = zaW(ka) && zaW(ka).closest('section'), h = s0 && s0.querySelector('h2'); return h ? h.textContent.trim() : ''; };
          await hasta(() => /^Acuerdos/.test(sec()), 6000, 'sigue en: ' + sec());
        } finally { await C.fin(); }
      });
    } finally { await jeFin(); }
  });
  prueba('JE14', 'Los avisos del iPhone (D-538; al día a propósito con D-645: su casilla es «Acuerdo por renegociar», reneg): encendida, dos fijos por acuerdo, 30 y 7 días antes a las 09:00, sin importes; apagado, ninguno; una lectura fallida de los acuerdos no da lista; cambiar un acuerdo vuelve a subirla', async () => {
    await jeBase({ acu: null }); jeOn(false); await M._test.avBorrarTodo();
    const P0 = W.IDBObjectStore.prototype.getAll, T0 = W.setTimeout;
    try {
      await CB().acuGuardar(CLIENTE, JE_SEM, true);
      const acus = async () => (await M.avisos.lista()).avisos.filter(a => /^acu\|/.test(a.k));
      igual(await acus(), [], 'con «Cobros» apagado');
      ok((await M.avisos.tipo('cob', { on: true })).ok, '«Cobros» no se encendió');
      igual(await acus(), [], '«Cobros» encendido sin su casilla da los del acuerdo (D-645)');
      ok((await M.avisos.ajuste('reneg', true)).ok, '«Acuerdo por renegociar» no se encendió');
      const id = CB().acuerdos(CLIENTE)[0].id, L = await acus();
      igual(L.map(a => [a.k, a.t, a.tipo, a.titulo, a.cuerpo, a.abrir]), [
        [`acu|${id}|2027-05-01T07:00:00.000Z`, '2027-05-01T07:00:00.000Z', 'cob', 'Su semestre se cumple en 30 días (31 may)', NOMBRE, 'clientes'],
        [`acu|${id}|2027-05-24T07:00:00.000Z`, '2027-05-24T07:00:00.000Z', 'cob', 'Su semestre se cumple en 7 días (31 may)', NOMBRE, 'clientes']], 'sus dos avisos');
      ok(!L.some(a => /€|\d{3,}/.test(a.titulo + a.cuerpo)), 'con importes');
      ok((await M.avisos.tipo('cob', { cuando: ['1d'] })).ok, 'su «cuándo»'); igual((await acus()).length, 2, 'el «cuándo» de «Cobros» los cambia');
      // una lectura fallida
      W.IDBObjectStore.prototype.getAll = function (...x) { if (this.name === 'acuerdos') throw new W.DOMException('falla de prueba', 'UnknownError'); return P0.apply(this, x); };
      try { M._test.acuOlvidar(); let e = null; try { await M.avisos.lista(); } catch (x) { e = x; } ok(e, 'una lista sin sus acuerdos'); } finally { W.IDBObjectStore.prototype.getAll = P0; }
      await CB().leer(true);
      // un acuerdo cambiado vuelve a subir la lista
      const N = M._in.NUBE, a0 = N.activa, ap0 = N.avisosPoner, pedidos = [];
      W.setTimeout = function (f, ms, ...x) { if (ms === 8000 && /avSubir/.test(String(f))) pedidos.push(ms); return T0.call(W, f, ms, ...x); };
      N.activa = true; N.avisosPoner = async () => ({ ok: true });
      try { await CB().acuCambiar(CLIENTE, id, { renegociar: '2027-04-15' }); } finally { W.setTimeout = T0; N.activa = a0; N.avisosPoner = ap0; }
      ok(pedidos.length, 'cambiar un acuerdo no pide subir los avisos');
      // cortado por uno nuevo, el de antes no avisa: solo el que el Mac enseñaría entonces (revisión)
      await CB().acuCambiar(CLIENTE, id, { renegociar: '2027-05-31' }); await CB().acuNuevo(CLIENTE, '2027-01');
      const L2 = await acus(), nuevo = CB().acuerdos(CLIENTE).find(a => a.id !== id);
      ok(L2.length && L2.every(a => a.k.startsWith('acu|' + nuevo.id + '|')), 'avisos del cortado: ' + json(L2.map(a => a.k)));
    } finally { W.setTimeout = T0; W.IDBObjectStore.prototype.getAll = P0; await M._test.avBorrarTodo(); await jeFin(); }
  });

  prueba('JE15', 'Arreglos de la revisión del lote 5 (D-533, D-534): sobre una lectura fallida, aunque haya caché, no crea (ni MESA.cobros.solas la da); la factura de un mes borrada por una Mesa de antes no vuelve sola y otra borrada no la frena; la web mira una vez cada 10 min aunque el servidor no conteste (no cada 3 s); tras un envío a mano ya no dice por qué no fue sola', async () => {
    await jeBase({ cobros: [jeHecha('2026-10'), jeHecha('2026-11')] });
    const P0 = W.IDBObjectStore.prototype.getAll;
    try {
      await CB().leer(true); ok(!CB().mal(), 'sin leer');
      W.IDBObjectStore.prototype.getAll = function (...x) { if (this.name === 'cobros') throw new W.DOMException('falla de prueba', 'UnknownError'); return P0.apply(this, x); };
      try { igual(await jePasar(), [], 'sobre una lectura fallida con caché'); ok((await M.cobros.solas()).error, 'solas() sobre la caché'); } finally { W.IDBObjectStore.prototype.getAll = P0; }
      ok(!(await jeRec('2026-12')), 'la creó sobre la caché');
      igual((await jePasar()).map(r => r.periodo), ['2026-12'], 'leída bien otra vez');
      // borrada por una Mesa de antes (su lápida, sin mes): solo la del id de ese mes no vuelve; otra cualquiera (un cobro puntual,
      // otro mes) nunca la frena (segunda ronda)
      for (const [lid, crea] of [[`co-${CLIENTE}-2026-12`, false], ['co-de-antes', true], [`co-${CLIENTE}-2026-11`, true]]) {
        jeOn(false); await M._test.cobBorrarTodo();
        await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true });
        await M._in.diario.sinDiario('cobros', 'readwrite', st => st.put({ id: lid, cliente: CLIENTE, borrado: true, at: '2026-11-20T10:00:00.000Z' }, lid));
        await CB().leer(true); await CB().solasPasar('antes'); jeOn(true);
        const sv = await M.cobros.solas(); igual((sv.facturas || []).map(r => r.mes), crea ? ['2026-12'] : [], 'solas() con la lápida ' + lid);
        igual((await jePasar()).map(r => r.periodo), crea ? ['2026-12'] : [], 'borrada por una Mesa de antes: ' + lid);
      }
    } finally { W.IDBObjectStore.prototype.getAll = P0; await jeFin(); }
    // su web
    await jeBaseWeb();
    try {
      await conWeb(async sv => {
        M.web._test.SOLA_MAL.set(CLIENTE, 'de prueba');
        await jeEnviada(sv); ok(!M.web._test.SOLA_MAL.has(CLIENTE), 'tras enviar a mano sigue el porqué viejo');
        const f1 = W.fetch, pide = [];
        M.web._test.sinDueno();
        W.fetch = async (u, op) => { if (/\/rpc\/es_dueno/.test(String(u))) { if (/solasYa/.test(new Error().stack || '')) pide.push(1); throw new TypeError('Failed to fetch'); } return f1(u, op); };   // only the ones its invoice asks
        try {
          relojEn('2026-12-05T10:00:00+01:00'); M._test.solas(true); igual((await jePasar()).map(r => r.periodo), ['2026-12'], 'la creó');
          await hasta(() => pide.length, 4000, 'no preguntó al servidor');
          await espera(3800);
          igual(pide.length, 1, 'el servidor que no contesta, cada 3 s');
          ok(M.web._test.SOLAS.has(jeId('2026-12')), 'sin apuntar que la miró');
        } finally { W.fetch = f1; }
      });
    } finally { await jeFin(); }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
