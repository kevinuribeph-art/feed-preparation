'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- mesa-80 · lote 1 ----
  // arreglos del Mac (D-612 a D-615): el calendario dice que sigue y el doble clic del separador alterna; «Nueva tarea», la primera
  // del clic derecho de un día; el aro de foco de «Nueva tarea» al llegar con Tab; «– Fin» sin sitio guardado en una tarea
  const haCuerpo = () => q('.main .side > .cal .calbody');
  const haFalta = b => b.scrollHeight - b.clientHeight;
  const haPb = b => parseFloat(W.getComputedStyle(b).paddingBottom) || 0;   // solo su margen de abajo escondido: el mes se ve entero
  const haSigueBien = b => b.classList.contains('cb-sigue') === (b.clientHeight > 0 && b.scrollHeight - b.scrollTop - b.clientHeight > haPb(b) + 1);
  const haReglas = () => [...D.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch (e) { return []; } });
  const haRegla = sel => haReglas().find(r => (r.selectorText || '').split(',').map(x => x.trim()).includes(sel));

  prueba('HA1', 'El calendario dice que sigue (D-612): con más mes por debajo, un degradado fino en el borde de abajo de su cuerpo, que no ocupa sitio ni recibe clics; se va al llegar al final, no sale si todo cabe ni con el calendario plegado; igual en «Vista cliente» y en «Solo contenido»', async () => {
    const fr = $('mesa'), h0 = fr.style.height;
    try {
      await columna(async () => {
        W.localStorage.setItem('mesa-columna-reparto', '0.3'); M._in.render(); await espera(150);
        const b = haCuerpo(); ok(haFalta(b) > 20, 'al 30 % el mes de seis semanas cabe en el marco: ' + haFalta(b));
        await hasta(() => haCuerpo().classList.contains('cb-sigue'), 1500, 'el degradado con más mes por debajo');
        const a = W.getComputedStyle(haCuerpo(), '::after');
        ok(/linear-gradient/.test(a.backgroundImage) && a.pointerEvents === 'none' && a.position === 'sticky' && parseFloat(a.height) <= 24, 'el degradado: ' + json([a.backgroundImage, a.pointerEvents, a.position, a.height]));
        // dentro del relleno de los lados y con sus esquinas de abajo redondas: no pinta sobre las del panel
        ok(a.marginLeft === '0px' && a.marginRight === '0px' && parseFloat(a.borderBottomRightRadius) > 0 && parseFloat(a.borderBottomLeftRadius) > 0, 'el degradado pinta sobre las esquinas del panel: ' + json([a.marginLeft, a.marginRight, a.borderBottomLeftRadius, a.borderBottomRightRadius]));
        await hasta(() => W.getComputedStyle(haCuerpo(), '::after').opacity === '1', 1500, 'el degradado a la vista');
        // (sin requestAnimationFrame: en una ventana que no se ve, WebKit no da fotogramas) leer el estilo tras dibujar es lo que pinta
        M._in.render(); W.getComputedStyle(haCuerpo(), '::after').opacity; await espera(40);
        { const bn = haCuerpo(), tr = bn.getAnimations({ subtree: true }).filter(x => x.transitionProperty === 'opacity');
          ok(bn.classList.contains('cb-sigue') && !tr.length && W.getComputedStyle(bn, '::after').opacity === '1', 'un redibujo apaga y vuelve a encender el degradado: ' + json([bn.className, tr.length, W.getComputedStyle(bn, '::after').opacity])); }
        const b1 = haCuerpo(), sh1 = b1.scrollHeight, st0 = D.createElement('style'); st0.textContent = '#mesa .calbody::after{display:none !important}'; D.head.appendChild(st0); const sh0 = b1.scrollHeight; st0.remove();
        igual(sh1, sh0, 'el degradado ocupa sitio');
        // solo el margen de abajo escondido: nada que decir
        b1.scrollTop = b1.scrollHeight - b1.clientHeight - Math.max(1, haPb(b1) - 3); await espera(120);
        ok(!b1.classList.contains('cb-sigue') && haSigueBien(b1), 'con solo su margen de abajo escondido sale el degradado: ' + json([haPb(b1), b1.scrollHeight - b1.scrollTop - b1.clientHeight]));
        b1.scrollTop = 0; await espera(120);
        { const r = b1.getBoundingClientRect(), el = D.elementFromPoint(r.left + r.width / 2, r.bottom - 14); ok(el && el !== b1 && b1.contains(el) && el.closest('.cgrid'), 'el degradado se lleva el clic de lo de debajo: ' + (el && el.className)); }
        b1.scrollTop = b1.scrollHeight; await espera(120);
        ok(!b1.classList.contains('cb-sigue'), 'al llegar al final sigue el degradado');
        b1.scrollTop = 0; await espera(120); ok(b1.classList.contains('cb-sigue'), 'al volver arriba no vuelve');
        // todo a la vista: la bandeja plegada (el calendario llena la columna)
        q('.main .side > .tray .tfold').click(); await espera(700);
        const b2 = haCuerpo(); ok(haFalta(b2) <= 1, 'con la bandeja plegada el mes no cabe en el marco: ' + haFalta(b2));
        ok(!b2.classList.contains('cb-sigue'), 'con todo a la vista sale el degradado');
        q('.main .side > .tray .tfold').click(); await espera(700);
        ok(haCuerpo().classList.contains('cb-sigue'), 'al volver a abrir la bandeja no vuelve el degradado');
        // el calendario plegado: no existe
        q('.main .side > .cal [data-cal="fold"]').click(); await espera(700);
        { const bp = haCuerpo(); ok(!bp || W.getComputedStyle(bp).display === 'none', 'con el calendario plegado queda su cuerpo'); }
        q('.main .side > .cal [data-cal="fold"]').click(); await espera(700);
        await hasta(() => haCuerpo() && haCuerpo().classList.contains('cb-sigue') && haSigueBien(haCuerpo()), 1500, 'al abrir el calendario, el degradado no dice lo que hay');
        // «Vista cliente», con el marco bajo: su calendario solo, que tampoco cabe
        fr.style.height = '480px'; await espera(200);
        const c = q('.clientToggle'); c.checked = true; c.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(500);
        const bv = await hasta(() => q('.main .side > .cal .calbody'), 2000, 'su calendario');
        ok(haFalta(bv) > haPb(bv) + 1, 'en «Vista cliente» el mes cabe en el marco: ' + haFalta(bv));
        await hasta(() => { const x = q('.main .side > .cal .calbody'); return x && x.classList.contains('cb-sigue'); }, 1500, 'en «Vista cliente», el degradado');
      });
      // «Solo contenido»: el mismo cuerpo
      fr.style.height = '420px'; await espera(150);
      await tableroContenido(); await espera(300);
      const bc = await hasta(() => q('.main > .cont .cal .calbody'), 4000, 'el calendario de «Solo contenido»');
      ok(haFalta(bc) > haPb(bc) + 1, 'con el marco bajo, el mes de «Solo contenido» cabe: ' + haFalta(bc));
      const cc = () => q('.main > .cont .cal .calbody');
      await hasta(() => cc() && haSigueBien(cc()) && cc().classList.contains('cb-sigue'), 1500, 'en «Solo contenido», el degradado: ' + json([haFalta(bc), bc.scrollTop, bc.className]));
      cc().scrollTop = cc().scrollHeight; await espera(120); ok(haSigueBien(cc()) && !cc().classList.contains('cb-sigue'), 'en «Solo contenido», al final, sigue');
    } finally { fr.style.height = h0; await espera(150); }
  });

  prueba('HA2', 'El doble clic del separador alterna (D-612, sustituye en parte D-148): si el mes no se ve entero, el calendario toma justo el alto de su mes con el total y la bandeja el resto, sin bajar de su mínimo (si no cabe, hasta donde llegue); si ya se ve, mitad y mitad; se recuerda; en «Bandeja», mitad y mitad', async () => {
    const fr = $('mesa'), h0 = fr.style.height, sep = () => q('.main .side > .csplit'), cal = () => q('.main .side > .cal'), tray = () => q('.main .side > .tray');
    const mitad = () => Math.abs(altoDe(tray()) - altoDe(cal())) < 2;
    try {
      await columna(async () => {
        // seis semanas (noviembre de 2026)
        const f0 = haFalta(haCuerpo()), quiere = altoDe(cal()) + f0; ok(f0 > 20 && mitad(), 'a mitad y mitad el mes de seis semanas cabe: ' + f0);
        dblCol(sep()); await espera(650);
        ok(haFalta(haCuerpo()) <= 1, 'tras el doble clic el mes no se ve entero: ' + haFalta(haCuerpo()));
        ok(Math.abs(altoDe(cal()) - quiere) <= 2, `no es justo el alto de su mes: ${altoDe(cal())} frente a ${quiere}`);
        const r6 = +W.localStorage.getItem('mesa-columna-reparto'); ok(r6 > 0.5 && r6 < 0.98, 'no se guarda el reparto: ' + r6);
        ok(!haCuerpo().classList.contains('cb-sigue'), 'con el mes entero sigue el degradado');
        M._in.render(); await espera(120); ok(haFalta(haCuerpo()) <= 1, 'al redibujar no se queda como se dejó');
        dblCol(sep()); await espera(650);
        ok(mitad(), 'con el mes entero, el doble clic no vuelve a mitad y mitad: ' + altoDe(tray()) + ' / ' + altoDe(cal()));
        igual(W.localStorage.getItem('mesa-columna-reparto'), null, 'el reparto guardado tras volver a mitad y mitad');
        // dos dobles clics seguidos, el segundo mientras aún se mueve: alternan (mitad y mitad)
        dblCol(sep()); await espera(20); ok(haFalta(haCuerpo()) > haPb(haCuerpo()) + 1, 'a un fotograma del doble clic el mes ya se ve entero: ' + haFalta(haCuerpo())); dblCol(sep()); await espera(650);
        ok(mitad() && W.localStorage.getItem('mesa-columna-reparto') == null, 'dos dobles clics seguidos no alternan: ' + json([altoDe(tray()), altoDe(cal()), W.localStorage.getItem('mesa-columna-reparto')]));
        // el doble clic en «Bandeja» sigue: mitad y mitad
        dblCol(sep()); await espera(650); ok(!mitad(), 'el doble clic no dio el mes entero');
        dblCol(q('.main .side > .tray > .trayhead > b')); await espera(650);
        ok(mitad() && W.localStorage.getItem('mesa-columna-reparto') == null, 'el doble clic en «Bandeja» no da mitad y mitad');
        // el marco bajo: con la bandeja en su mínimo el mes no cabe, hasta donde llega; otro doble clic, mitad y mitad
        fr.style.height = '600px'; await espera(300);
        const minT = parseFloat(W.getComputedStyle(tray()).minHeight), tot = altoDe(tray()) + altoDe(cal());
        ok(altoDe(cal()) + haFalta(haCuerpo()) > tot - minT + 2, 'con el marco bajo el mes cabe con la bandeja en su mínimo');
        dblCol(sep()); await espera(650);
        ok(Math.abs(altoDe(tray()) - minT) <= 2 && haFalta(haCuerpo()) > 1, 'hasta donde llega: la bandeja no se queda en su mínimo: ' + json([altoDe(tray()), minT]));
        dblCol(sep()); await espera(650); igual(W.localStorage.getItem('mesa-columna-reparto'), null, 'hasta donde llega, otro doble clic no vuelve a mitad y mitad (con el marco bajo, los mínimos no dejan igualarlas)');
        fr.style.height = h0; await espera(300);
      });
      // cinco semanas (diciembre de 2026)
      await tablero([pub(1, 'Foto', 3, '2026-12')], { mes: '2026-12' });
      await hasta(() => cal() && !cal().hidden && haCuerpo(), 3000, 'el calendario de diciembre');
      await hasta(() => qa('.main .side > .cal .cday').length === 35, 3000, 'un mes de cinco semanas');
      W.localStorage.removeItem('mesa-columna-reparto'); M._in.render(); await espera(150);
      const f5 = haFalta(haCuerpo()), q5 = altoDe(cal()) + f5;
      if (f5 > haPb(haCuerpo()) + 1) {
        dblCol(sep()); await espera(650);
        ok(haFalta(haCuerpo()) <= 1 && Math.abs(altoDe(cal()) - q5) <= 2, 'cinco semanas: no da justo su mes: ' + json([altoDe(cal()), q5]));
      } else { dblCol(sep()); await espera(650); ok(mitad(), 'cinco semanas que ya caben: no se queda en mitad y mitad'); }
      dblCol(sep()); await espera(650); ok(mitad(), 'cinco semanas: el segundo doble clic no vuelve a mitad y mitad');
    } finally { fr.style.height = h0; W.localStorage.removeItem('mesa-columna-reparto'); await espera(150); }
  });

  prueba('HA3', '«Nueva tarea», la primera del clic derecho de un día (D-613, sustituye en parte D-585): delante de sesión y reunión, lo demás en su orden; en la ventana del día su campo sigue el primero', async () => {
    paginaCerrada(); await tablero([pub(1, 'Foto', 10)]); await sinTareas();
    const dia = d => q(`.side > .cal .cday[data-day="${d}"]`);
    try {
      await hasta(() => M.diaVentana && M.personal && dia('2026-11-25'), 8000, 'el calendario y la ventana del día'); await espera(450);
      ok(a43Ctx(dia('2026-11-25')), 'el clic derecho en un día es el del navegador');
      igual(a43Items(), ['Nueva tarea', 'Nueva sesión', 'Nueva reunión', 'Nueva historia'], 'el orden del menú de un día');
      a43Elige('Nueva tarea'); await hasta(() => ppCard(), 2000, '«Nueva tarea» no abre la tarea en grande');
      ppTecla('Escape'); await espera(250);
      await geAbre(dia('2026-11-14')); ok(q('.dv .dv-cr').firstElementChild === geIn(), 'en la ventana del día el campo no va primero');
      igual(geBtns(), ['Sesión', 'Reunión', 'Historia'], 'los botones de la ventana del día');
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); if (a43Menu()) W.document.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); paginaCerrada(); }
  });

  prueba('HA4', 'El aro de foco de «Nueva tarea» al llegar con Tab (D-614, sustituye en parte D-213): en Tareas y en la ventana del día, el aro de la Mesa hasta la primera tecla; con el ratón o sin Tab, la línea fina de siempre', async () => {
    await tablero([pub(1, 'Foto', 10)]); await sinTareas();
    const tab = (o = {}) => W.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true, ...o }));
    const foco = el => { el.focus(); el.dispatchEvent(new W.FocusEvent('focusin', { bubbles: true })); };
    try {
      // las reglas (en el marco de la batería «:focus» no se aplica; con teclado real, el guion de ratón)
      const rn = haRegla('#mesa .pp-nueva.pp-ntab:focus-within'), rd = haRegla('#mesa .dv-in.dv-tab:focus');
      ok(rn && rn.style.outline === '2px solid var(--focus)' && rn.style.outlineOffset === '-1px', 'Tareas: sin el aro de la Mesa, pegado a su borde: ' + (rn && rn.cssText));
      ok(rd && rd.style.outline === '2px solid var(--focus)' && rd.style.outlineOffset === '-1px', 'la ventana del día: sin el aro de la Mesa, pegado a su borde: ' + (rd && rd.cssText));
      const nv = haRegla('#mesa .pp-nueva:focus-within'); ok(nv && nv.style.borderColor === 'var(--pp-escr)' && nv.style.boxShadow === 'none', 'la línea fina de D-213 cambió: ' + (nv && nv.cssText));
      // Tareas
      await paginaAbierta(); await M.personal.set({ plg: { ...M.personal.estado().plg, tareas: false } }); await M.personal.render(); await espera(80);
      const inp = await hasta(() => q('.pp-nin'), 2000, 'el campo de Tareas'), cont = () => q('.pp-nueva');
      foco(inp); ok(!cont().classList.contains('pp-ntab'), 'sin Tab, el aro');
      inp.blur(); inp.dispatchEvent(new W.FocusEvent('focusout', { bubbles: true }));
      tab(); foco(inp); ok(cont().classList.contains('pp-ntab'), 'llegando con Tab, sin el aro');
      await M.personal.tarea({ txt: 'Tarea HA4', cliente: CLIENTE }); await M.personal.render(); await espera(60);
      ok(q('.pp-nin') === inp && W.document.activeElement === inp && cont().classList.contains('pp-ntab'), 'un redibujo con datos nuevos y el campo en uso se lleva el aro: ' + json([q('.pp-nin') === inp, W.document.activeElement === inp, cont().className]));
      W.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Shift', bubbles: true })); ok(cont().classList.contains('pp-ntab'), 'Mayúsculas sola quita el aro');
      W.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'a', bubbles: true })); ok(!cont().classList.contains('pp-ntab'), 'la primera tecla no quita el aro');
      inp.blur(); inp.dispatchEvent(new W.FocusEvent('focusout', { bubbles: true }));
      tab(); foco(inp); ok(cont().classList.contains('pp-ntab'), 'otra vez con Tab, sin el aro');
      inp.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })); ok(!cont().classList.contains('pp-ntab'), 'con el ratón sigue el aro');
      tab(); foco(inp); inp.blur(); inp.dispatchEvent(new W.FocusEvent('focusout', { bubbles: true })); ok(!cont().classList.contains('pp-ntab'), 'al salir del campo sigue el aro');
      inp.blur(); inp.dispatchEvent(new W.FocusEvent('focusout', { bubbles: true }));
      tab(); inp.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })); foco(inp); ok(!cont().classList.contains('pp-ntab'), 'un clic justo después de un Tab pone el aro');
      inp.blur(); inp.dispatchEvent(new W.FocusEvent('focusout', { bubbles: true }));
      tab(); W.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'b', bubbles: true })); foco(inp); ok(!cont().classList.contains('pp-ntab'), 'una tecla entre el Tab y el foco pone el aro');
      paginaCerrada(); await espera(150);
      // la ventana del día: su Tab propio da la vuelta lista · campo · botones (D-584)
      const dia14 = () => q('.side > .cal .cday[data-day="2026-11-14"]'); await hasta(dia14, 3000, 'el día 14'); await espera(450);
      await geAbre(dia14()); const di = geIn();   // el de ahora: si el refresco de cada minuto redibuja el calendario en esos 450 ms, el de antes ya no está y su clic no abre nada
      ok(W.document.activeElement === di && !di.classList.contains('dv-tab'), 'al abrir un día vacío, el foco en el campo ya con el aro');
      const tk = (key, o = {}) => W.document.dispatchEvent(new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }));
      tk('Tab'); ok(W.document.activeElement !== di && !di.classList.contains('dv-tab'), 'Tab no sale del campo');
      tk('Tab', { shiftKey: true }); ok(W.document.activeElement === di && di.classList.contains('dv-tab'), 'vuelto con Tab al campo, sin el aro: ' + di.className);
      tk('Shift'); ok(di.classList.contains('dv-tab'), 'Mayúsculas sola quita el aro');
      tk('a'); ok(!di.classList.contains('dv-tab'), 'la primera tecla no quita el aro');
      tk('Tab'); tk('Tab', { shiftKey: true }); ok(di.classList.contains('dv-tab'), 'otra vez con Tab, sin el aro');
      geClic(di); ok(!di.classList.contains('dv-tab'), 'un clic en el campo no quita el aro');
      tk('Tab'); tk('Tab', { shiftKey: true }); ok(di.classList.contains('dv-tab'), 'otra vez con Tab, sin el aro (antes del ratón)');
      const bo = q('.dv .dv-cr button'); bo.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' }));
      ok(!di.classList.contains('dv-tab'), 'el ratón en la ventana del día no quita el aro');
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); paginaCerrada(); }
  });

  prueba('HA5', '«– Fin» no guarda sitio en la tarjeta de una tarea (D-615): mientras no se ve, fuera de la fila (el cliente no se aparta); sale con el ratón sobre la fecha o con el foco en ella; en la hoja de una sesión guarda su sitio (D-231)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta();
      const t = await M.personal.tarea({ txt: 'Tarea HA5', fecha: '2026-11-20', cliente: CLIENTE });
      M.personal._p.abrirCard(t.id, { ed: true }); await hasta(() => q('.pp-card.ed .pp-cfh'), 2000, 'la tarjeta escribiendo');
      const z = q('.pp-card .pp-cfz'), fin = z.querySelector('.pp-hj-fin');
      ok(fin, 'sin «– Fin» una tarea con fecha');
      // en la fila (se llega con Mayús+Tab desde el cliente), sin ancho y sin el hueco de su lado: el cliente, donde estaría sin él
      const cli = () => { const c = q('.pp-card .pp-cm .pp-ccli'), g = c && (c.nextElementSibling && c.nextElementSibling.getClientRects().length ? c.nextElementSibling : c); return g ? g.getBoundingClientRect().left : null; };
      await espera(300); const x0 = cli(); z.style.display = 'none'; const xs = cli(); z.style.display = '';
      ok(W.getComputedStyle(z).display !== 'none' && fin.getBoundingClientRect().width < 0.5 && Math.abs(x0 - xs) < 0.5, '«– Fin» guarda su sitio en la tarjeta: ' + json([W.getComputedStyle(z).display, fin.getBoundingClientRect().width, x0, xs]));
      // al pasar o con el foco (sus reglas: en el marco «:hover» y «:focus-within» no se dan; el guion de ratón lo mira de verdad)
      const r = haReglas().find(x => /\.pp-cfh:is\(:hover,\s*:focus-within\)\s+\.pp-hj-fin/.test(x.selectorText || ''));
      ok(r && parseFloat(r.style.maxWidth) > 0 && r.style.paddingInline === '9px', 'sin la regla que lo enseña: ' + (r && r.cssText));
      const rz = haReglas().find(x => /\.pp-cfh:is\(:hover,\s*:focus-within\)\s+\.pp-cfz:has\(>\s*\.pp-hj-fin\)/.test(x.selectorText || ''));
      ok(rz && rz.style.marginLeft === '0px', 'sin la regla que le devuelve su hueco: ' + (rz && rz.cssText));
      ok(haRegla('#mesa .pp-cfh:hover .pp-hj-fin'), 'sin la regla de su opacidad');
      // con fin, su pieza sigue en la fila
      await M.personal.editar(t.id, 'fin', '2026-11-22'); M.personal._p.cerrarCard(true); await espera(250);
      M.personal._p.abrirCard(t.id, { ed: true }); await hasta(() => q('.pp-card.ed .pp-cfz .pp-hj-finx'), 2000, 'la tarjeta con su fin');
      ok(W.getComputedStyle(q('.pp-card .pp-cfz')).display !== 'none' && q('.pp-card .pp-cfz').getBoundingClientRect().width > 40, 'con fin, su pieza no se ve');
      { const x = q('.pp-card [data-pp="fin-x"]'); x.focus(); x.click();
        await hasta(() => { const a = W.document.activeElement; return a && a.matches && a.matches('.pp-card [data-pp="fin"]'); }, 2000, 'al quitar el fin con la × enfocada, el foco sale de la tarjeta: ' + ((W.document.activeElement || {}).className || (W.document.activeElement || {}).tagName)); }
      await M.personal.editar(t.id, 'fin', '2026-11-22');
      M.personal._p.cerrarCard(true); await espera(250);
      // la hoja de una sesión: guarda su sitio (D-231 a)
      const s = await M.sesiones._test.crear({ txt: 'Sesión HA5', clase: 'foto', fecha: '2026-11-20', cliente: CLIENTE });
      M.personal._p.abrirCard(s.id, { ed: true }); const sf = await hasta(() => q('.pp-ov .pp-hj-fin'), 3000, '«– Fin» en la hoja de la sesión');
      ok(sf.getBoundingClientRect().width > 20 && W.getComputedStyle(sf).opacity === '0', 'en la hoja de una sesión «– Fin» ya no guarda su sitio: ' + json([sf.getBoundingClientRect().width, W.getComputedStyle(sf).opacity]));
    } finally { if (M.personal._p.cerrarCard) M.personal._p.cerrarCard(true); paginaCerrada(); }
  });
  // ---- /mesa-80 · lote 1 ----
  // ---- mesa-80 · lote 2 ----
  // 2.1 · la ventana de un reel en el Mac (D-616): los avisos sobre su fila de botones, «Quitar portada» junto al vídeo, la portada
  // apagada mientras se ve el vídeo y «Cancelar» mientras se prepara
  const m8bRect = e => e.getBoundingClientRect();
  const m8bSolapa = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const m8bAvisosFuera = () => qa('.toasts .toast').forEach(t => t.remove());
  prueba('HB1', 'Los avisos de abajo no tapan los botones de una publicación abierta (D-616): con la ventana de un reel o de una foto, uno o dos avisos van por encima de su fila de botones; sin la ventana, donde siempre', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Foto')]);
    await poner('r1', [await foto('portada-hb1.jpg', 1080, 1920)]);
    await poner('r2', [await foto('foto-hb1.jpg', 1080, 1350)]);
    await conServidorFalso({}, async () => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner el vídeo'); await M.flush();
      try {
        for (const [id, n] of [['r1', 2], ['r2', 1], ['r1', 1]]) {
          M._in.closeDetail(); m8bAvisosFuera(); M._in.openDetail(id, 0);
          await hasta(() => q('.detail .pleft .pacts'), 3000, 'su fila');
          await hasta(() => { const i = q('.detail .stage img.big'); return i && i.complete && i.naturalWidth; }, 4000, 'la portada');
          for (let k = 0; k < n; k++) M._in.toast(`Aviso de prueba ${k + 1} de la ventana ${id}: un texto largo para que ocupe su sitio de verdad.`, { ms: 20000, key: 'hb1-' + k });
          await espera(60);
          const av = qa('.toasts .toast'), filas = qa('.detail .pleft :is(.pacts, .pe-acts)').filter(e => m8bRect(e).height);   // la de un reel, .pe-acts (su .pacts no tiene caja)
          igual(av.length, n, 'los avisos');
          ok(filas.length >= 1, 'sin fila de botones');
          const malos = [];
          for (const t of av) for (const f of filas) for (const b of [f, ...f.querySelectorAll('button')]) if (m8bSolapa(m8bRect(t), m8bRect(b))) malos.push((b.textContent || b.className).trim().slice(0, 30));
          ok(!malos.length, `${id} con ${n}: un aviso tapa ${json([...new Set(malos)])}`);
          ok(Math.max(...av.map(t => m8bRect(t).bottom)) <= Math.min(...filas.map(f => m8bRect(f).top)), `${id}: los avisos no van por encima de su fila`);
        }
        M._in.closeDetail(); await espera(30);
        const box = q('.toasts'), R = m8bRect(M._in.root()), t0 = q('.toasts .toast');
        ok(t0 && box.style.bottom === '' && Math.abs(R.bottom - m8bRect(box).bottom - 18) < 2, 'sin la ventana, no vuelve a su sitio: ' + json({ b: box.style.bottom, d: R.bottom - m8bRect(box).bottom }));
      } finally { m8bAvisosFuera(); M._in.closeDetail(); }
    });
  });

  prueba('HB2', '«Quitar portada» en un reel, en la misma fila que su vídeo (D-616): un reel dice «Quitar portada» y sus cuatro botones van en una fila cuando caben; una foto y un carrusel siguen con «Quitar»; estrecha, se parte sin salirse', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Foto'), pub(3, 'Carrusel')]);
    await poner('r1', [await foto('portada-hb2.jpg', 1080, 1920)]);
    await poner('r2', [await foto('foto-hb2.jpg', 1080, 1350)]);
    await poner('r3', [await foto('car1-hb2.jpg', 1080, 1350), await foto('car2-hb2.jpg', 1080, 1350)]);
    const fr = $('mesa'), w0 = fr.style.width;
    await conServidorFalso({}, async () => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner el vídeo'); await M.flush();
      try {
        M._in.openDetail('r1', 0);
        const fila = await hasta(() => q('.detail .pleft .pe-acts'), 3000, 'la fila de un reel');
        const quitar = fila.querySelector('[data-act="unpick"]');
        igual(quitar && quitar.textContent.trim(), 'Quitar portada', 'el botón de la portada');
        const bs = ['[data-act="pickcover"]', '[data-act="unpick"]', '[data-vd="cambiar"]', '[data-vd="quitar"]'].map(s => fila.querySelector(s));
        ok(bs.every(Boolean), 'faltan botones: ' + json(bs.map(b => !!b)));
        const tops = bs.map(b => Math.round(m8bRect(b).top));
        ok(Math.max(...tops) - Math.min(...tops) < 2, 'los cuatro no van en una fila: ' + json(tops));
        ok(qa('.detail .pleft .vd-fila').length === 1 && fila.contains(q('.detail .pleft .vd-fila')), 'la fila del vídeo, fuera de la de la portada');
        for (const id of ['r2', 'r3']) {
          M._in.openDetail(id, 0); await espera(30);
          const u = await hasta(() => q('.detail [data-act="unpick"]'), 3000, 'su «Quitar»');
          igual(u.textContent.trim(), 'Quitar', id + ' cambió de texto');
          ok(!q('.detail .pe-acts'), id + ' con la fila de un reel');
        }
        // estrecha (a 720 el marco de la mesa es la ventana): se parte en dos filas, sin salirse de su columna
        fr.style.width = '720px'; await espera(120);
        M._in.openDetail('r1', 0); await espera(60);
        const f2 = q('.detail .pleft .pe-acts'), col = m8bRect(q('.detail .pleft'));
        ok(f2 && [...f2.querySelectorAll('button')].every(b => { const r = m8bRect(b); return r.left >= col.left - 1 && r.right <= col.right + 1; }), 'a 720 un botón se sale de su columna');
      } finally { fr.style.width = w0; await espera(80); M._in.closeDetail(); }
    });
  });

  prueba('HB3', 'Mientras se ve el vídeo, la portada no se toca (D-616): su zoom, «Cambiar portada» y «Quitar portada» apagados en su sitio (también tras redibujar y con el doble clic del zoom); «Quitar vídeo» sigue; vuelven al cerrarlo (× o Esc); una Publicada sigue apagada', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Reel')]);
    await poner('r1', [await foto('portada-hb3.jpg', 1080, 1920)]);
    await poner('r2', [await foto('portada2-hb3.jpg', 1080, 1920)]);
    const apagado = () => { const z = q('.detail .ptools .zoom'), r = q('.detail .ptools .zoomr'), pc = q('.detail [data-act="pickcover"]'), up = q('.detail [data-act="unpick"]'); return { zoom: !!z && z.getAttribute('aria-disabled') === 'true' && r.disabled, cambiar: !!pc && pc.disabled, quitar: !!up && up.disabled, video: !!q('.detail [data-vd="quitar"]') && !q('.detail [data-vd="quitar"]').disabled && q('.detail [data-vd="quitar"]').getAttribute('aria-disabled') !== 'true' }; };
    await conServidorFalso({}, async () => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner'); ok(M._in.video.poner('r2', ghRef(2)), 'poner 2'); await M.flush();
      try {
        M._in.openDetail('r1', 0);
        await hasta(() => { const i = q('.detail .stage img.big'); return i && i.complete && i.naturalWidth; }, 4000, 'la portada');
        igual(apagado(), { zoom: false, cambiar: false, quitar: false, video: true }, 'antes de verlo');
        const zs = M._test.cropSig('r1');
        const zr = q('.detail .ptools .zoomr'); zr.value = '2'; zr.dispatchEvent(new W.Event('input', { bubbles: true })); zr.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(30);
        ok(M._test.cropSig('r1') !== zs, 'el zoom no cambió el encuadre (lo de después no mediría nada)');
        q('.detail .stage .vd-play').click();
        await hasta(() => q('.detail .stage .vd-ver video.vd-v'), 3000, 'el vídeo');
        igual(apagado(), { zoom: true, cambiar: true, quitar: true, video: true }, 'viéndolo');
        const z0 = M._test.cropSig('r1');
        const lab = q('.detail .ptools .zoom'), r = m8bRect(lab);
        lab.dispatchEvent(new W.MouseEvent('pointerdown', { bubbles: true, clientX: r.left + 4, clientY: r.top + 4 }));
        lab.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, clientX: r.left + 4, clientY: r.top + 4 }));
        await espera(30);
        igual(M._test.cropSig('r1'), z0, 'el doble clic del zoom centró la portada');
        M._in.refreshDetail(); await espera(40);
        ok(q('.detail video.vd-v'), 'redibujar quitó el vídeo');
        igual(apagado(), { zoom: true, cambiar: true, quitar: true, video: true }, 'tras redibujar');
        q('.detail .vd-cerrar').click();
        await hasta(() => q('.detail .stage .vd-play'), 3000, '«Volver a la portada»');
        igual(apagado(), { zoom: false, cambiar: false, quitar: false, video: true }, 'al cerrarlo con la ×');
        q('.detail .stage .vd-play').click(); const v = await hasta(() => q('.detail .stage .vd-ver video.vd-v'), 3000, 'el vídeo otra vez');
        v.focus(); v.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await hasta(() => q('.detail .stage .vd-play'), 3000, 'Esc');
        igual(apagado(), { zoom: false, cambiar: false, quitar: false, video: true }, 'al cerrarlo con Esc');
        // una Publicada: su zoom y sus botones ya iban apagados con su porqué; al cerrar el vídeo, siguen
        M.setEstado('r2', 'publicado'); M._in.openDetail('r2', 0); await espera(40);
        const zp = () => { const z = q('.detail .ptools .zoom'); return !!z && z.getAttribute('aria-disabled') === 'true' && q('.detail .ptools .zoomr').disabled; };
        ok(zp(), 'una Publicada con su zoom encendido');
        q('.detail .stage .vd-play').click(); await hasta(() => q('.detail .stage .vd-ver video.vd-v'), 3000, 'el vídeo de la Publicada');
        q('.detail .vd-cerrar').click(); await hasta(() => q('.detail .stage .vd-play'), 3000, 'cerrar');
        ok(zp(), 'cerrar el vídeo encendió el zoom de una Publicada');
        const cp = q('.detail [data-act="pickcover"]'); ok(cp && !cp.disabled && cp.getAttribute('aria-disabled') === 'true', '«Cambiar portada» de una Publicada no sigue con su porqué');
      } finally { M._in.closeDetail(); }
    });
  });

  prueba('HB4', '«Preparando» en el Mac se puede cancelar (D-616): mientras prepara, la fila lleva «Cancelar»; cancelar no sube nada y la fila vuelve a lo que tenía', async () => {
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('portada-hb4.jpg', 1080, 1920)]);
    await conServidorFalso({}, async SF => {
      M._in.openDetail('r1', 0);
      await hasta(() => q('.detail .vd-fila [data-vd="subir"]'), 3000, '«Subir vídeo»');
      const pr = M.video.subir('r1', new W.File([mp4Hecho({ n: 4000 }).bytes], 'hb4.mp4', { type: 'video/mp4' }));
      const c = await hasta(() => q('.detail .vd-fila[data-vd-estado="prepara"] [data-vd="cancelar"]'), 2000, '«Cancelar» mientras prepara');
      c.click();
      igual(await pr, false, 'subir siguió');
      await espera(100);
      ok(!M.video.estado('r1'), 'la subida sigue: ' + json(M.video.estado('r1')));
      ok(q('.detail .vd-fila [data-vd="subir"]'), 'la fila no volvió a «Subir vídeo»');
      igual(SF.S.reqs.length, 0, 'se pidió algo al servidor');
      M._in.closeDetail();
    });
  });
  prueba('HB5', 'Un solo formato de peso (D-617): base 1 000 000 como el Finder, una cifra decimal por debajo de 10 MB, GB desde 1 000 MB; los topes dicen su cifra de siempre; el vídeo, la descarga, la exportación y el iPhone lo usan; el campo mb de MESA.plan() no cambia', async () => {
    const P = M._in.pesoTxt;
    igual([P(0), P(30000), P(300000), P(7300000), P(9960000), P(283400000), P(999600000), P(1400000000), P(1400000000, { solo: true }), P(296747008, { solo: true })],
      ['0 MB', '0,1 MB', '0,3 MB', '7,3 MB', '10 MB', '283 MB', '1 GB', '1,4 GB', '1400', '297'], 'los pesos');
    igual(P(M._in.MARGEN_SUBIDA), '20 GB', 'el margen que deja libre una subida (carpetas.js) no dice su cifra de siempre');
    igual(M.video.subido({ ruta: `${CLIENTE}/r1/v${Date.UTC(2026, 8, 15, 14, 5).toString(36)}ab12cd.mp4` }), 'subido el 15 sep a las 16:05', 'septiembre, como el resto de la Mesa');
    igual([P(200 * 1048576), P(M._test.limiteArchivo()), P(8000000), P(10 * 1024 * 1024), P(20 * 1024 * 1024 - 256 * 1024)], ['200 MB', '200 MB', '8 MB', '10 MB', '20 MB'], 'los topes con su cifra');
    igual([M.video.datos({ duracion: 78.4, peso: 296747008 }), M.video._test.mbTxt(3355443)], ['1:18 · 297 MB', '3,4'], 'lo que dice el vídeo');
    const fuente = async f => (await W.fetch('../mesa/' + f + '?hb5=' + Date.now())).text();
    const [vsrc, dsrc, msrc, ksrc] = await Promise.all(['video.js', 'descargar.js', 'movil.js', 'mesa.js'].map(fuente));
    ok(/Pesa \$\{X\.pesoTxt\(p\.peso\)\}: el tope es 500 MB/.test(vsrc) && !/Math\.ceil\(p\.peso/.test(vsrc), 'el aviso del tope del vídeo no dice su peso con pesoTxt');
    ok(!/1048576/.test(dsrc) && (dsrc.match(/\$\{I\(\)\.pesoTxt\(blob\.size\)\}/g) || []).length === 2, 'descargar no dice el peso con pesoTxt');
    ok(/X\(\)\.pesoTxt\(u\.enviado, \{ solo: true \}\)\} de \$\{X\(\)\.pesoTxt\(u\.peso\)\}/.test(msrc), 'el iPhone no dice la subida con pesoTxt');
    ok(/fotos'\)\} \(\$\{pesoTxt\(blob\.size\)\}\)/.test(ksrc) && !/incluso (recomprimida|recortada)`/.test(ksrc.replace(/supera \$\{pesoTxt\(max\)\} incluso (recomprimida|recortada)`/g, '')), 'la exportación o la recompresión no dicen el peso con pesoTxt');
    // MESA.plan(): its mb field is data of window.MESA, still MiB with one decimal
    await tablero([pub(1, 'Foto')]); const [f] = await M.addFiles([await foto('hb5.jpg', 1080, 1350)]); M._test.place('r1', f); await M.flush();
    const fx = (M.plan() || []).find(x => x.slotId === 'r1'), arch = fx && fx.files[0];
    ok(arch && arch.mb === +((M.files[f].size || 0) / 1048576).toFixed(1), 'el campo mb de MESA.plan() cambió: ' + json(arch));
  });
  // the colour of an element, as [r, g, b] in 0–255 (Chrome gives color-mix as «color(srgb …)»)
  const m8bColor = c => { const m = String(c).match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/); if (m) return [1, 2, 3].map(i => +m[i] * 255); const n = String(c).match(/[\d.]+/g).map(Number); return n.slice(0, 3); };
  const m8bLum = rgb => { const [r, g, b] = rgb.map(v => v / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const m8bContraste = (a, b) => { const [x, y] = [m8bLum(a), m8bLum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  prueba('HB6', 'Tres tareas seguidas con Intro, con el filtro de un cliente (D-618, D-862, resto 16): crear no rehace el campo de la barra (Safari bajaría el teclado): el mismo campo, en su sitio, con el foco, vacío y con sus tipos a la vista; la lista ya enseña cada una', async () => {
    await ruCon(ruT(), async () => {
      await sfElige(NOMBRE);   // al día a propósito (D-862): sin él, Intro pregunta de quién es, y su hoja se lleva el foco (SF128)
      const in0 = gdFoco(), padre = in0.parentNode;
      for (const t of ['HB6 una', 'HB6 dos', 'HB6 tres']) {
        gdEscribe(t); gdIntro(); await hasta(async () => (await tareaDe(t)).length, 15000, 'la tarea ' + t);
        await hasta(() => /HB6/.test(mvTxt(W.document.querySelector('#movil main'))) && mvTxt(W.document.querySelector('#movil main')).includes(t), 4000, 'la lista con ' + t);
        ok(gdIn() === in0 && in0.isConnected && in0.parentNode === padre, 'tras crear «' + t + '», el campo es otro o se movió (Safari baja el teclado)');
        igual([W.document.activeElement === in0, in0.value], [true, ''], 'tras crear «' + t + '», sin el foco o sin vaciar');
        ok(gdVe(), 'tras crear «' + t + '», los tipos se plegaron con el campo en uso');
      }
      igual((await M._in.idbAll('tareas')).filter(x => /^HB6 /.test(x.txt)).map(x => x.cliente), [CLIENTE, CLIENTE, CLIENTE], 'no están las tres, o sin el cliente del filtro'); await sfElige('Todos');
    });
  });
  prueba('HB7', 'El segmentado del iPhone en oscuro (D-618, resto 17): la opción elegida se distingue (contraste con su fondo ≥ 1,5 y su texto ≥ 4,5); en claro, como siempre; --panel-2 y --bg-2 no cambian', async () => {
    await gdEnCara(async () => {
      await irMovil('#tareas', '#movil .seg button.on');
      const html = W.document.documentElement, t0 = html.getAttribute('data-theme');
      const mide = () => { const on = W.document.querySelector('#movil .seg button.on'), seg = on.parentNode, cs = W.getComputedStyle(on);
        return { on: m8bColor(cs.backgroundColor), seg: m8bColor(W.getComputedStyle(seg).backgroundColor), txt: m8bColor(cs.color), p2: W.getComputedStyle(on).getPropertyValue('--panel-2').trim().toUpperCase(), b2: W.getComputedStyle(on).getPropertyValue('--bg-2').trim().toUpperCase() }; };
      try {
        html.setAttribute('data-theme', 'light'); await espera(30); const c = mide();
        igual([c.on.map(Math.round).join(','), c.p2], ['255,255,255', '#FFFFFF'], 'en claro cambió la opción elegida');
        html.setAttribute('data-theme', 'dark'); await espera(30); const d = mide();
        igual([d.p2, d.b2], ['#2F2822', '#29221D'], 'en oscuro cambiaron --panel-2 o --bg-2 (son de toda la Mesa)');
        const c1 = m8bContraste(d.on, d.seg), c2 = m8bContraste(d.txt, d.on);
        ok(c1 >= 1.5 && c2 >= 4.5, `en oscuro: la elegida frente a su fondo ${c1.toFixed(2)} (≥ 1,5), su texto ${c2.toFixed(2)} (≥ 4,5)`);
      } finally { if (t0 == null) html.removeAttribute('data-theme'); else html.setAttribute('data-theme', t0); }
    });
  });
  prueba('HB8', '«Hasta» en el iPhone (D-618, restos 19, 20 y 21): en la hoja de una tarea, el interruptor junto a su nombre, el día bajo los de las otras filas y su flecha la última, donde la de «Fecha»; apagado, el interruptor en el mismo sitio; una sesión de varios días dice «Hasta el …» (no «Termina el»); el icono de un aviso de error mide 20 px', async () => {
    await gdEnCara(async C => {
      const id = 'tkhb8hasta', ahora = new W.Date().toISOString(), T0 = { id, tipo: 'tarea', txt: 'Hasta HB8', fecha: '2026-11-05', fin: { fecha: '2026-11-07' }, creada: ahora, at: ahora };
      await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(T0, id)); C.sv.escribirMac('tareas', id, T0); await M.movil.releer();
      await irMovil('#tareas', `#movil [data-a="tver"][data-id="${id}"]`);
      clicCara(`#movil [data-a="tver"][data-id="${id}"]`); const h = await hojaCara('.mv-hasta', 'la hoja');
      const R = e => e.getBoundingClientRect(), fila = h.querySelector('.mv-hasta'), sw = fila.querySelector('.mv-sw'), dia = fila.querySelector('.mv-hasta-f'), fl = dia && dia.querySelector('.chev');
      const fFecha = h.querySelector('[data-ed-abre="fecha"]'), flF = fFecha && fFecha.querySelector('.chev'), vF = fFecha && (fFecha.querySelector('.v') || fFecha);
      ok(sw && dia && fl && flF, 'falta el interruptor, el día o una flecha');
      ok(Math.abs(R(fl).right - R(flF).right) <= 1, `la flecha de «Hasta» no está donde la de «Fecha»: ${R(fl).right} / ${R(flF).right}`);
      ok(R(sw).right <= R(dia).left + 1 && R(sw).left > R(fila.querySelector('.k')).right, 'el interruptor no va entre su nombre y el día');
      const tF = [...fFecha.querySelectorAll('*')].find(n => /\d/.test(n.textContent) && !n.children.length) || vF;
      ok(Math.abs(R(dia).left - R(fFecha.querySelector('.v') || tF).left) <= 1, `el día de «Hasta» no empieza donde el de «Fecha»: ${R(dia).left} / ${R(fFecha.querySelector('.v') || tF).left}`);
      const x0 = R(sw).left; clicCara('#movil .hoja [data-ed-hasta]'); await espera(80);
      const sw2 = W.document.querySelector('#movil .hoja .mv-hasta .mv-sw'); igual([sw2.getAttribute('aria-checked'), Math.round(R(sw2).left)], ['false', Math.round(x0)], 'apagado, el interruptor se movió');
      clicCara('#movil .hoja [data-ed-a="cancelar"]'); await espera(80); const dsc = W.document.querySelector('#movil .hoja [data-desc="si"]'); if (dsc) dsc.click();
      await hasta(() => !W.document.querySelector('#movil .hoja'), 3000, 'cerrar la hoja');
      // la sesión de varios días
      const sid = 'sshb8dosdias', S0 = { id: sid, tipo: 'sesion', txt: 'Sesión HB8', fecha: '2026-11-05', hora: '10:00', fin: { fecha: '2026-11-06', hora: '14:00' }, cliente: M._in.CL[0].id, clientes: [M._in.CL[0].id], creada: ahora, at: ahora, fotos: [], sesion: { clase: 'foto', visible: true, plantilla: 1, apartados: [] } };
      await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(S0, sid)); C.sv.escribirMac('tareas', sid, S0); await M.movil.releer(); await irMovil('#ses/' + sid, '#movil [data-a="sesfecha"]');
      const por = mvTxt(W.document.querySelector('#movil main .por'));
      ok(/^Hasta el 6 nov a las 14:00$/.test(por) && !/Termina el/.test(mvTxt(W.document.querySelector('#movil main'))), 'la sesión no dice «Hasta el …»: ' + por);
      // cada mal(): su icono, 20 × 20
      const m = W.document.createElement('div'); m.className = 'mal'; m.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"></svg><span>HB8</span>'; W.document.querySelector('#movil main').append(m);
      const r = R(m.querySelector('svg')); m.remove(); igual([Math.round(r.width), Math.round(r.height)], [20, 20], 'el icono de mal() sin su tamaño');
    });
  });
  prueba('HB9', 'Vigila el resto 18 (D-618: no se reproduce, el código no cambia): en Hoy, al cambiar el fin de una tarea, la fila nunca vuelve a enseñar los días de antes, con el servidor lento y con dos cambios seguidos', async () => {
    const res = [];
    for (const modo of ['lento', 'dos']) await gdEnCara(async C => {
      relojEn('2026-11-05T09:00:00+01:00');
      const id = 'tkhb9fin' + modo, ahora = new W.Date().toISOString(), T0 = { id, tipo: 'tarea', txt: 'Fin HB9', fecha: '2026-11-05', fin: { fecha: '2026-11-08' }, creada: ahora, at: ahora };
      await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(T0, id)); C.sv.escribirMac('tareas', id, T0);
      await irMovil('#hoy', '#movil [data-a="avt"]'); await M.movil.releer();
      if (W.document.querySelector('#movil [data-a="avt"]').getAttribute('aria-checked') !== 'true') clicCara('#movil [data-a="avt"]');
      await hasta(() => W.document.querySelector(`#movil main [data-a="tver"][data-id="${id}"]`), 6000, 'la tarea en Hoy');
      const vistas = [], mira = () => { const f = W.document.querySelector(`#movil main [data-a="tver"][data-id="${id}"]`); const t = f ? mvTxt(f).replace('Fin HB9 Tarea · ', '') : '(sin fila)'; if (vistas[vistas.length - 1] !== t) vistas.push(t); };
      const mo = new W.MutationObserver(mira); mo.observe(W.document.querySelector('#movil'), { subtree: true, childList: true, characterData: true, attributes: true });
      let raf = true; const bucle = () => { if (!raf) return; mira(); W.requestAnimationFrame(bucle); }; bucle();
      if (modo === 'lento') C.corte.demora = 900;
      const cambia = async dia => {
        await hasta(() => W.document.querySelector(`#movil main [data-a="tver"][data-id="${id}"]`), 6000, 'la fila');
        clicCara(`#movil [data-a="tver"][data-id="${id}"]`); await hojaCara('.mv-hasta', 'la hoja');
        clicCara('#movil .hoja [data-ed-abre="hasta"]'); await hojaCara('.mv-hasta + .mv-desp .selcal', 'su calendario');
        clicCara(`#movil .hoja .mv-hasta + .mv-desp [data-dia="${dia}"]`); await espera(60);
        vistas.push('— GUARDAR ' + dia + ' —'); clicCara('#movil .hoja [data-ed-a="guardar"]');
        await hasta(() => !W.document.querySelector('#movil .hoja'), 8000, 'cerrar');
      };
      try {
        await cambia('2026-11-06');
        if (modo === 'dos') await cambia('2026-11-07');
        await hasta(() => !M.movil._ST.guardando, 15000, 'acabar'); await espera(2500); await M.movil.releer(); await espera(800);
      } finally { raf = false; mo.disconnect(); C.corte.demora = 0; }
      const ult = modo === 'dos' ? '7 nov' : '6 nov', k = vistas.findIndex(t => /GUARDAR/.test(t)), tras = vistas.slice(k + 1).filter(t => !/GUARDAR/.test(t));
      const nueva = tras.findIndex(t => /6 nov|7 nov/.test(t)), vuelve = nueva < 0 || tras.slice(nueva).some(t => /8 nov/.test(t));
      const vuelve2 = modo === 'dos' && tras.slice(tras.findIndex(t => /7 nov/.test(t))).some(t => /6 nov/.test(t));
      if (vuelve || vuelve2 || !vistas[vistas.length - 1].includes(ult)) res.push(modo + ': ' + json(vistas));
    });
    igual(res, [], 'enseñó los días de antes');
  });
  // ---- 2.4 (D-619): el vídeo desde el iPhone ----
  // una petición que se queda colgada (la red que no contesta): la n-ésima de ese método espera hasta que se corta
  const m8bColgar = (SF, metodo, n = 1) => {
    const c = { cortada: false, n: 0 };
    M.video._test.T.red = (url, op = {}) => (op.method === metodo && ++c.n === n)
      ? new Promise((_, no) => { if (op.signal) op.signal.addEventListener('abort', () => { c.cortada = true; no(new DOMException('cortado', 'AbortError')); }); })
      : SF.red(url, op);
    return c;
  };
  // la pantalla encendida, de mentira: lo que se pidió, si se soltó y su «release» (el que manda iOS al esconderse la página)
  const m8bVela = () => {
    const WL = { tipos: [], vivas: [], falla: false };
    WL.request = async tipo => { WL.tipos.push(tipo); if (WL.falla) throw new Error('no la da'); const s = { soltada: false, l: [], release: async () => { s.soltada = true; }, addEventListener: (e, f) => { if (e === 'release') s.l.push(f); } }; WL.vivas.push(s); return s; };
    WL.ios = () => WL.vivas.filter(s => !s.soltada).forEach(s => { s.soltada = true; s.l.forEach(f => f()); });
    return WL;
  };

  prueba('HB10', 'Una subida que no avanza lo dice (D-619, resto 27): un trozo sin respuesta pasa a «Esperando a la red · N %» con «Reintentar», que pregunta por dónde iba y sigue hasta el final; el envío que crea la subida dice lo mismo sin «Reintentar» y nunca se corta; en el Mac la pantalla no se pide encendida', async () => {
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('portada-hb10.jpg', 1080, 1920)]);
    const WL = m8bVela();
    await conServidorFalso({ trozo: 1000, lento: 200 }, async SF => {   // lento: lo que mira el foco tras «Reintentar» llega antes de acabar (acabar rehace la ventana)
      const T = M.video._test.T; T.parada = 150; T.wakeLock = WL; m8bColgar(SF, 'PATCH', 2);
      M._in.openDetail('r1', 0); await hasta(() => vdFila(), 3000, 'la fila');
      const file = new W.File([mp4Hecho({ n: 4800 }).bytes], 'hb10.mp4', { type: 'video/mp4' });
      ok(await M.video.subir('r1', file), 'no empezó');
      // el trozo colgado es el segundo: el primero, lento a propósito, también dice un momento «Esperando a la red», y un «Reintentar» pulsado
      // ahí (con el Mac cargado) lo corta a él y deja colgado el siguiente, ya sin nadie que lo pulse
      const f = await hasta(() => { const e = M.video.estado('r1'); return e && e.enviado > 0 && e.parada === 'trozo' && q('.detail .vd-fila[data-vd-estado="sube-trozo"]'); }, 4000, '«Esperando a la red» tras un trozo sin respuesta');
      ok(/^Esperando a la red · \d+ % · \S+ de \S+ MB$/.test(f.querySelector('.vd-dato').textContent) && f.querySelector('.vd-dato.vd-aviso'), 'lo que dice: ' + f.textContent);
      ok(f.querySelector('[data-vd="reintentar"]') && f.querySelector('[data-vd="cancelar"]'), 'sin «Reintentar» o «Cancelar»: ' + f.textContent);
      igual(M.video.estado('r1').parada, 'trozo', 'el estado');
      const heads = SF.S.reqs.filter(m => m === 'HEAD').length;
      const rb = f.querySelector('[data-vd="reintentar"]'); rb.focus(); rb.click();
      await hasta(() => !q('.detail [data-vd="reintentar"]'), 4000, '«Reintentar» no se fue');
      const ae = W.document.activeElement;
      ok(ae && !(ae.dataset && ae.dataset.vd === 'cancelar') && (!q('.detail .vd-fila') || q('.detail .vd-fila').contains(ae)), 'tras «Reintentar» el foco va a «Cancelar» (otro Intro cancelaría) o se sale de la fila: ' + (ae && ae.outerHTML.slice(0, 120)));
      await hasta(() => slot('r1').video, 30000, 'no siguió tras «Reintentar»')   // con el servidor lento, unos segundos (más con la máquina cargada)
        .catch(e => { throw new Error(`${e.message} · ${json(M.video.estado('r1'))}${q('.detail [data-vd="reintentar"]') ? ' · «Reintentar», otra vez a la vista' : ''}`); });
      ok(SF.S.reqs.filter(m => m === 'HEAD').length > heads, 'no preguntó por dónde iba');
      const esperado = new Uint8Array(await (await M.video.preparar(file)).blob.arrayBuffer()), subido = SF.subido();
      ok(subido.length === esperado.length && subido.every((x, i) => x === esperado[i]), 'lo subido no es el archivo entero');
      igual(WL.tipos, [], 'el Mac pidió la pantalla encendida');
    });
    await conServidorFalso({ trozo: 1000 }, async SF => {   // el envío que crea la subida: nunca se corta (D-605)
      const T = M.video._test.T; T.parada = 150; const c = m8bColgar(SF, 'POST', 1);
      M._in.openDetail('r1', 0); await hasta(() => vdFila(), 3000, 'la fila');
      ok(await M.video.subir('r1', new W.File([mp4Hecho({ n: 2000 }).bytes], 'hb10b.mp4', { type: 'video/mp4' })), 'no empezó la segunda');
      const f = await hasta(() => q('.detail .vd-fila[data-vd-estado="sube-crear"]'), 4000, '«Esperando a la red» al crear');
      ok(/^Esperando a la red · 0 % · \S+ de \S+ MB$/.test(f.querySelector('.vd-dato').textContent) && !f.querySelector('[data-vd="reintentar"]') && f.querySelector('[data-vd="cancelar"]'), 'al crear: ' + f.textContent);
      M.video.reintentar('r1'); await espera(80);
      igual([c.cortada, M.video.estado('r1').estado, M.video.estado('r1').parada], [false, 'sube', 'crear'], 'cortó el envío que crea la subida');
      f.querySelector('[data-vd="cancelar"]').click();
      await hasta(() => !M.video.estado('r1'), 3000, 'cancelar');
    });
    M._in.closeDetail();
  });

  prueba('HB11', 'La pantalla del iPhone encendida mientras sube un vídeo (D-619, resto 24): se pide al empezar; si iOS la suelta, se pide otra vez al volver a la página; se suelta al acabar; si el iPhone no la da, sube igual, no se dice nada y no se pide en cada avance', async () => {
    const key = await tableroMovil();
    await poner('r4', [await foto('hb11.jpg', 1080, 1920)]); await M.flush();
    try {
      await enMovilPagina(async () => {
        await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
        const C = await nubeCara(key);
        try {
          for (const falla of [false, true]) {
            const WL = m8bVela(); WL.falla = falla;
            await conServidorFalso({ trozo: 600, lento: 150 }, async () => {
              M.video._test.T.wakeLock = WL;
              await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd');
              await hasta(() => giFila() && /^(nada|video)$/.test(giFila().dataset.vdCara), 8000, 'la fila quieta');
              clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]');
              giElegir(new W.File([mp4Hecho({ n: 9000 }).bytes], `hb11${falla ? 'b' : ''}.mp4`, { type: 'video/mp4' }));
              await hasta(() => WL.tipos.length, 4000, 'no pidió la pantalla encendida');
              igual(WL.tipos[0], 'screen', 'pidió otra cosa');
              if (!falla) {
                await hasta(() => M.video._test.vela(), 2000, 'no la guardó');
                WL.ios(); await hasta(() => !M.video._test.vela() || WL.tipos.length > 1, 1000, 'no oyó que iOS la soltó');
                W.document.dispatchEvent(new W.Event('visibilitychange'));
                await hasta(() => M.video._test.vela() && WL.tipos.length >= 2, 2000, 'al volver no la pidió otra vez');
              }
              await hasta(() => !M.movil._ST.guardando && giFila() && giFila().dataset.vdCara === 'video' && !M.video._test.vela(), 15000, 'acabar');
              ok(WL.vivas.every(s => s.soltada), 'no la soltó al acabar');
              if (falla) { igual(WL.tipos.length, 1, 'la pidió en cada avance'); ok(!/pantalla|encendid/i.test(avisoCara()), 'dijo algo: ' + avisoCara()); }
            });
          }
          const WH = m8bVela(); M.video._test.T.wakeLock = WH;   // esperando la respuesta de HEVC no sube nada: la pantalla, como siempre
          M.video._test.SUBIDAS.set('hb11-hevc', { slot: 'hb11-hevc', key, estado: 'hevc', enviado: 0, peso: 1e8 });
          try { await M.video._test.velar(true); igual(WH.tipos.length, 0, 'pidió la pantalla encendida esperando la respuesta de HEVC'); }
          finally { M.video._test.SUBIDAS.delete('hb11-hevc'); await M.video._test.velar(); }
        } finally { await C.fin(); }
      });
    } finally { W.localStorage.removeItem('mesa-movil-ops9'); }
  });

  prueba('HB12', 'La fila «Vídeo» del iPhone (D-619, restos 22, 25 y 26): preparando no está apagada (aria-busy) y abre su hoja con «Cancelar la subida»; de «Preparando» a «Subiendo» sigue el mismo nodo; parada dice «Esperando a la red» y su hoja da «Reintentar»; guardando, aria-disabled y no abre nada; cuándo se subió un vídeo sale del nombre de su archivo', async () => {
    await hasta(() => M.video, 8000, 'video.js');
    const t = Date.UTC(2026, 6, 15, 14, 5), r = x => ({ ruta: `${CLIENTE}/r1/${x}` });
    igual([r('v' + t.toString(36) + 'ab12cd.mp4'), r('vgi1a.mp4'), r('v' + Date.UTC(2025, 11, 31).toString(36) + 'ab12cd.mp4'), r('v' + (Date.now() + 3 * 86400000).toString(36) + 'ab12cd.mp4'), r('v' + t.toString(36) + 'ab12cd.webm'), null].map(v => M.video.subido(v)),
      ['subido el 15 jul a las 16:05', '', '', '', '', ''], 'cuándo se subió');
    const key = await tableroMovil();
    await poner('r4', [await foto('hb12.jpg', 1080, 1920)]); await M.flush();
    try {
      await enMovilPagina(async () => {
        await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
        const C = await nubeCara(key);
        try {
          await conServidorFalso({ trozo: 600, lento: 100 }, async SF => {
            M.video._test.T.parada = 250; m8bColgar(SF, 'PATCH', 3);
            await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd');
            clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]');
            const ab = W.Blob.prototype.arrayBuffer; let abrir; const puerta = new Promise(res => { abrir = res; });
            W.Blob.prototype.arrayBuffer = async function () { await puerta; return ab.call(this); };   // preparar, en espera
            let f0;
            try {
              giElegir(new W.File([mp4Hecho({ n: 9000 }).bytes], 'hb12.mp4', { type: 'video/mp4' }));
              f0 = await hasta(() => giFila() && giFila().dataset.vdCara === 'prepara' && giFila(), 4000, '«Preparando»');
              ok(!f0.disabled && !f0.hasAttribute('aria-disabled') && f0.getAttribute('aria-busy') === 'true', 'preparando: ' + f0.outerHTML.slice(0, 240));
              ok(f0.querySelector('.mv-gira') && f0.querySelector('.chev') && +W.getComputedStyle(f0.querySelector('.chev')).opacity > 0.5, 'preparando, sin el aro y su flecha (se toca): ' + f0.innerHTML.slice(-260));
              { const tv = f0.querySelector('.v'); ok(tv.scrollWidth <= tv.clientWidth + 1, 'preparando, su texto se corta con el aro y la flecha: ' + tv.textContent); }
              clicCara('#movil .campo.mv-vd'); const h = await hojaCara('[data-vh="cancelar"]', 'la hoja preparando');
              ok(/Subiendo el vídeo/.test(h.textContent) && /preparando el vídeo/.test(h.textContent) && !h.querySelector('[data-vh="cancelar"]').disabled, 'la hoja preparando: ' + h.textContent);
              clicCara('#movil .hoja [data-vh="cerrar"]'); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'cerrar la hoja');
            } finally { W.Blob.prototype.arrayBuffer = ab; abrir(); }
            await hasta(() => giFila() && giFila().dataset.vdCara === 'sube', 6000, '«Subiendo»');
            ok(giFila() === f0, 'de «Preparando» a «Subiendo» rehízo la fila');
            ok(!giFila().hasAttribute('aria-disabled') && !giFila().disabled, 'subiendo: ' + giFila().outerHTML.slice(0, 240));
            await hasta(() => (M.video.estado('r4') || {}).parada === 'trozo' && /Esperando a la red\s+\d+ % · \S+ de \S+ MB/.test(mvTxt(giFila())), 5000, '«Esperando a la red» en la fila: ' + mvTxt(giFila() || W.document.body));
            ok(giFila() === f0, 'parada, rehízo la fila');
            { const fb = giFila(), v = fb.querySelector('.v'), br = fb.querySelector('.mv-vd-barra'); const sobra = m8bRect(br).top - m8bRect(v).bottom, abajo = m8bRect(fb).bottom - m8bRect(br).bottom; ok(sobra >= 6 && abajo >= 5, 'la barra, apretada contra su texto o el borde: ' + json([sobra, abajo])); }
            clicCara('#movil .campo.mv-vd'); const h2 = await hojaCara('[data-vh="reintentar"]', '«Reintentar» en la hoja');
            ok(/esperando a la red/.test(h2.textContent) && h2.querySelector('[data-vh="cancelar"]'), 'la hoja parada: ' + h2.textContent);
            C.corte.demora = 1200;
            try {
              clicCara('#movil .hoja [data-vh="reintentar"]');
              await hasta(() => giFila() && giFila().dataset.vdCara === 'guarda', 15000, '«Guardando»');
              await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'la hoja de la subida no se cerró');
              const g = giFila();
              ok(g.getAttribute('aria-disabled') === 'true' && !g.disabled, 'guardando: ' + g.outerHTML.slice(0, 240));
              clicCara('#movil .campo.mv-vd'); await espera(150);
              ok(!W.document.querySelector('#movil .hoja.on'), 'guardando abrió una hoja');
            } finally { C.corte.demora = 0; }
            await hasta(async () => (await giVideo(key, 'r4')) && !M.movil._ST.guardando && giFila() && giFila().dataset.vdCara === 'video', 15000, 'acabar');
          });
        } finally { await C.fin(); }
      });
    } finally { W.localStorage.removeItem('mesa-movil-ops9'); }
  });
  prueba('HB13', 'Dos vídeos que chocan (D-619, resto 25): si el Mac le pone otro vídeo al reel mientras el iPhone sube el suyo, la hoja del choque da de cada uno su duración y peso, sus medidas y cuándo se subió (del nombre de su archivo)', async () => {
    const key = await tableroMovil();
    await poner('r4', [await foto('hb13.jpg', 1080, 1920)]); await M.flush();
    try {
      await enMovilPagina(async () => {
        await hasta(() => W.MESA.video, 6000, 'video.js en el iPhone');
        const C = await nubeCara(key);
        try {
          await conServidorFalso({ trozo: 600, lento: 120 }, async () => {
            await irMovil(`#pub/${key}/r4`, '#movil .campo.mv-vd');
            clicCara('#movil .campo.mv-vd'); await hojaCara('[data-vh="subir"]', 'la hoja'); clicCara('#movil .hoja [data-vh="subir"]');
            giElegir(new W.File([mp4Hecho({ n: 9000 }).bytes], 'hb13.mp4', { type: 'video/mp4' }));
            await hasta(() => giFila() && giFila().dataset.vdCara === 'sube', 6000, '«Subiendo»');
            const t = Date.UTC(2026, 10, 20, 9, 30), otro = giRef(4, { ruta: `${CLIENTE}/r4/v${t.toString(36)}zz99yy.mp4`, ancho: 720, alto: 1280 });   // el Mac, entretanto
            const rec = await M._in.idbGet('boards', key); rec.slots.find(s => s.id === 'r4').video = M._in.video.fila(otro); C.sv.escribirMac('boards', key, rec);
            await hasta(() => W.document.querySelector('#movil .hoja [data-r="mio"]'), 20000, 'la hoja del choque');
            const h = await hojaCara('[data-r="mio"]', 'la hoja del choque'), tx = h.innerText.replace(/\s+/g, ' ');
            ok(/Lo tuyo/.test(tx) && /En la Mesa/.test(tx), 'la hoja: ' + tx);
            ok(/1080 × 1920/.test(tx) && /720 × 1280/.test(tx), 'sin sus medidas: ' + tx);
            ok(/subido el 20 nov a las 10:30/.test(tx) && (tx.match(/subido el \d{1,2} \S+ a las \d\d:\d\d/g) || []).length === 2, 'sin cuándo se subió cada uno: ' + tx);
            clicCara('#movil .hoja [data-r="mesa"]');
            await hasta(() => !M.movil._ST.guardando && !W.document.querySelector('#movil .hoja.on'), 15000, 'acabar');
            igual(((await giVideo(key, 'r4')) || {}).ruta, otro.ruta, '«Dejar lo de la Mesa» no lo dejó');
          });
        } finally { await C.fin(); }
      });
    } finally { W.localStorage.removeItem('mesa-movil-ops9'); }
  });
  prueba('HB14', 'Esc con el vídeo abierto vuelve a la portada aunque el foco no esté en él (D-616; lo encontró la prueba con ratón real): tras un clic en «Quitar portada» apagado (el foco, en ninguna parte) o con el foco en la columna de la foto, Esc cierra el vídeo y la ventana sigue; con el foco en un campo de la otra columna, Esc cierra la ventana como siempre', async () => {
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('portada-hb14.jpg', 1080, 1920)]);
    await conServidorFalso({}, async () => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner'); await M.flush();
      const esc = el => el.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      for (const donde of ['nada', 'columna']) {
        M._in.openDetail('r1', 0); await hasta(() => q('.detail .stage .vd-play'), 3000, 'el ▶');
        q('.detail .stage .vd-play').click(); await hasta(() => q('.detail .stage .vd-ver video.vd-v'), 3000, 'el vídeo');
        if (donde === 'nada') { W.document.activeElement.blur(); esc(W.document.body); }
        else { const z = q('.detail .pleft .zoomr'); ok(z && z.disabled, 'el zoom no está apagado'); const f = z.closest('.ptools'); f.setAttribute('tabindex', '-1'); f.focus(); igual(W.document.activeElement, f, 'el foco en la columna'); esc(f); f.removeAttribute('tabindex'); }
        await hasta(() => q('.detail .stage .vd-play'), 3000, 'Esc no volvió a la portada (' + donde + ')');
        ok(q('.detail') && !q('.detail').hidden, 'Esc cerró la ventana (' + donde + ')');
      }
      q('.detail .stage .vd-play').click(); await hasta(() => q('.detail .stage .vd-ver video.vd-v'), 3000, 'el vídeo');
      const campo = q('.detail textarea'); campo.focus(); esc(campo);
      await hasta(() => !q('.detail') || q('.detail').hidden, 3000, 'Esc en un campo de la otra columna no cerró la ventana');
    });
  });
  // de la revisión estética del lote: lo que tapaban los avisos, el salto de la ventana, los bordes de las dos filas y el iPhone
  const m8bSube = (id, mas = {}) => { const T = M.video._test; T.SUBIDAS.set(id, Object.assign({ slot: id, key: M._in.S.key, cliente: CLIENTE, pub: id, mes: M._in.S.month, nombre: 'Reel', estado: 'sube', enviado: 63000000, peso: 210000000, req: { abort() {} }, desde: Date.now(), metodo: 'PATCH' }, mas)); T.pintarFila(id); };
  const m8bSinSube = id => { const T = M.video._test; T.SUBIDAS.delete(id); T.pintarFila(id); };
  prueba('HB15', 'Los avisos, por encima de todos los controles de la foto y en su columna (D-616): con la ventana de un reel o de una foto, no tapan la fila del zoom («Zoom», su barra, su pista) ni los formatos, van centrados en la columna de la foto y no cruzan a la de los captions', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Foto')]);
    await poner('r1', [await foto('portada-hb15.jpg', 1080, 1920)]);
    await poner('r2', [await foto('foto-hb15.jpg', 1080, 1350)]);
    await conServidorFalso({}, async () => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner el vídeo'); await M.flush();
      try {
        for (const id of ['r1', 'r2']) {
          M._in.closeDetail(); m8bAvisosFuera(); M._in.openDetail(id, 0);
          await hasta(() => { const i = q('.detail .stage img.big'); return i && i.complete && i.naturalWidth; }, 4000, 'la portada');
          for (let k = 0; k < 2; k++) M._in.toast(`Aviso de prueba ${k + 1} de la ventana ${id}: un texto largo, como «Vídeo quitado: lo borra el servidor en dos días».`, { ms: 20000, key: 'hb15-' + k });
          await espera(60);
          const av = qa('.toasts .toast'), pl = m8bRect(q('.detail .pleft')), tools = q('.detail .pleft .ptools');
          ok(tools && m8bRect(tools).height, id + ': sin la fila del zoom');
          const malos = [];
          for (const t of av) for (const e of [tools, ...tools.querySelectorAll('label, input, button, span')]) if (m8bRect(e).width && m8bSolapa(m8bRect(t), m8bRect(e))) malos.push((e.textContent || e.className || e.tagName).trim().slice(0, 30));
          ok(!malos.length, id + ': un aviso tapa la fila del zoom: ' + json([...new Set(malos)]));
          for (const t of av) {
            const r = m8bRect(t);
            ok(Math.abs((r.left + r.right) / 2 - (pl.left + pl.right) / 2) < 2, id + ': el aviso no va centrado en la columna de la foto: ' + json({ av: [r.left, r.right], col: [pl.left, pl.right] }));
            ok(r.left >= pl.left - 1 && r.right <= pl.right + 1, id + ': el aviso cruza a la otra columna');
          }
        }
        M._in.closeDetail(); await espera(30);
        const box = q('.toasts');
        igual([box.style.left, box.style.maxWidth], ['', ''], 'sin la ventana, no vuelve al centro');
      } finally { m8bAvisosFuera(); M._in.closeDetail(); }
    });
  });
  prueba('HB16', 'La ventana no salta (D-616): al empezar o acabar una subida (la parte del vídeo baja a su línea) la ventana crece hacia abajo y su borde de arriba no se mueve, y un aviso a la vista sigue sin tapar la fila (crece por debajo); otra publicación, cerrar o cambiar el tamaño la centran como siempre', async () => {
    await tablero([pub(1, 'Reel'), pub(2, 'Foto')]);
    await poner('r1', [await foto('portada-hb16.jpg', 1080, 1920)]);
    await poner('r2', [await foto('foto-hb16.jpg', 1080, 1350)]);
    await conServidorFalso({}, async () => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner el vídeo'); await M.flush();
      const card = () => q('.detail .card.post'), centro = () => { const d = q('.detail'), c = card(); return Math.abs(c.offsetTop - (d.clientHeight - c.offsetHeight) / 2); };
      try {
        M._in.openDetail('r1', 0);
        await hasta(() => { const i = q('.detail .stage img.big'); return i && i.complete && i.naturalWidth; }, 4000, 'la portada');
        await espera(60);
        const t0 = m8bRect(card()).top, h0 = card().offsetHeight;
        ok(centro() < 2, 'al abrirla no va centrada');
        M._in.toast('Aviso de prueba de la subida: un texto largo para que ocupe su sitio.', { ms: 20000, key: 'hb16' });
        await espera(40);
        m8bSube('r1'); await espera(120);
        ok(card().offsetHeight > h0 + 10, 'la subida no partió la fila (la prueba no mide nada): ' + json([h0, card().offsetHeight]));
        ok(Math.abs(m8bRect(card()).top - t0) < 1.5, 'subiendo, la ventana saltó: ' + json([t0, m8bRect(card()).top]));
        const filas = qa('.detail .pleft :is(.pacts, .pe-acts)').filter(e => m8bRect(e).height), av = q('.toasts .toast');
        ok(av && filas.every(f => [f, ...f.querySelectorAll('button')].every(b => !m8bSolapa(m8bRect(av), m8bRect(b)))), 'con la fila más alta, el aviso tapa un botón');
        M._in.refreshDetail(); await espera(120);
        ok(Math.abs(m8bRect(card()).top - t0) < 1.5, 'redibujada subiendo, la ventana saltó: ' + json([t0, m8bRect(card()).top]));
        m8bSinSube('r1'); await espera(120);
        ok(Math.abs(m8bRect(card()).top - t0) < 1.5, 'al acabar, la ventana saltó: ' + json([t0, m8bRect(card()).top]));
        M._in.openDetail('r2', 0); await espera(120);
        ok(centro() < 2, 'otra publicación no va centrada');
        M._in.openDetail('r1', 0); await espera(60); m8bSube('r1'); await espera(120);
        M._onResize(); await espera(120);
        ok(centro() < 2, 'tras cambiar el tamaño no va centrada');
        m8bSinSube('r1'); await espera(60);
        M._in.closeDetail(); M._in.openDetail('r1', 0); await espera(120);
        ok(centro() < 2, 'cerrada y abierta otra vez no va centrada');
      } finally { try { m8bSinSube('r1'); } catch (e) { /* */ } m8bAvisosFuera(); M._in.closeDetail(); }
    });
  });
  prueba('HB17', 'Las dos filas de un reel acaban en el mismo borde y la pista del zoom se apaga con él (D-616): cuando la parte del vídeo baja a su línea, «Quitar portada» acaba donde acaba la fila del vídeo; viendo el vídeo, «Se ve entera…» va atenuada como el zoom y vuelve al cerrarlo; la subida parada dice cuánto lleva; tras «Subir igualmente» o desde la fila, el foco nunca pasa a «Cancelar»', async () => {
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('portada-hb17.jpg', 1080, 1920)]);
    await conServidorFalso({}, async () => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner el vídeo'); await M.flush();
      try {
        M._in.openDetail('r1', 0);
        await hasta(() => { const i = q('.detail .stage img.big'); return i && i.complete && i.naturalWidth; }, 4000, 'la portada');
        m8bSube('r1', { desde: Date.now() - 30000 }); await espera(80);
        const up = q('.detail [data-act="unpick"]'), ult = [...q('.detail .vd-fila').querySelectorAll('button')].pop();
        ok(m8bRect(ult).top > m8bRect(up).bottom, 'la parte del vídeo no bajó a su línea (la prueba no mide nada)');
        ok(Math.abs(m8bRect(up).right - m8bRect(ult).right) < 1, 'las dos filas no acaban en el mismo borde: ' + json([m8bRect(up).right, m8bRect(ult).right]));
        ok(/^Esperando a la red · \d+ % · \S+ de \S+ MB$/.test(q('.detail .vd-fila .vd-dato').textContent), 'parada, no dice cuánto lleva: ' + q('.detail .vd-fila .vd-dato').textContent);
        m8bSinSube('r1'); await espera(40);
        // tras «Subir igualmente» (HEVC), y luego desde la fila, el foco nunca pasa a «Cancelar» (otro Intro cancelaría la subida)
        m8bSube('r1', { estado: 'hevc', req: null }); await espera(20);
        const ig = q('.detail .vd-fila [data-vd="igual"]'); ok(ig, 'sin «Subir igualmente»'); ig.focus();
        m8bSube('r1', { estado: 'sube', enviado: 10, peso: 1000 }); await espera(20);
        let ae = W.document.activeElement;
        ok(ae && ae.dataset.vd !== 'cancelar' && q('.detail .vd-fila').contains(ae), 'tras «Subir igualmente» el foco va a «Cancelar» o sale de la fila: ' + (ae && ae.outerHTML.slice(0, 100)));
        m8bSube('r1', { estado: 'espera', enviado: 10, peso: 1000 }); await espera(20);
        ae = W.document.activeElement;
        ok(ae && ae.dataset.vd !== 'cancelar' && q('.detail .vd-fila').contains(ae), 'desde la fila, el siguiente cambio lleva el foco a «Cancelar»: ' + (ae && ae.outerHTML.slice(0, 100)));
        m8bSinSube('r1'); await espera(40);
        const pista = () => q('.detail .ptools .phint'), op = () => +W.getComputedStyle(pista()).opacity;
        await hasta(() => pista() && pista().textContent.trim(), 2000, 'la pista del zoom');
        igual(op(), 1, 'la pista, apagada antes de ver el vídeo');
        q('.detail .stage .vd-play').click(); await hasta(() => q('.detail .stage .vd-ver video.vd-v'), 3000, 'el vídeo');
        ok(op() < 0.5 && op() === +W.getComputedStyle(q('.detail .ptools .zoom')).opacity, 'viendo el vídeo, la pista no se apaga como el zoom: ' + op());
        q('.detail .vd-cerrar').click(); await hasta(() => q('.detail .stage .vd-play'), 3000, 'cerrar el vídeo');
        igual(op(), 1, 'al cerrar el vídeo, la pista sigue apagada');
      } finally { try { m8bSinSube('r1'); } catch (e) { /* */ } M._in.closeDetail(); }
    });
  });
  prueba('HB18', 'El aviso del iPhone, encima del teclado (D-618): con el teclado abierto (se queda tras crear) el aviso de abajo va sobre él; sin teclado, donde siempre', async () => {
    await enMovilPagina(async () => {
      await irMovil('#tareas', '#movil .mv-nb [data-nueva]');
      const mv = W.document.getElementById('movil'), alto = W.innerHeight;
      try {
        mv.style.setProperty('--kb', '300px'); mv.classList.add('teclado');
        M._in.movil.alAviso('HB18 con el teclado', { ms: 3000 }); await espera(450);
        const t = W.document.querySelector('#movil .toast.on'); ok(t, 'sin aviso');
        ok(m8bRect(t).bottom <= alto - 300 - 8, 'el aviso queda detrás del teclado: ' + json([m8bRect(t).bottom, alto - 300]));
        mv.classList.remove('teclado'); mv.style.removeProperty('--kb'); await espera(60);
        ok(m8bRect(t).bottom > alto - 300, 'sin teclado no vuelve a su sitio: ' + json([m8bRect(t).bottom, alto]));
      } finally { mv.classList.remove('teclado'); mv.style.removeProperty('--kb'); }
    });
  });
  prueba('HB19', 'Con el vídeo delante la portada no se cambia ni por la tira ya abierta (D-616): ▶ cierra la tira de «Cambiar portada» y una miniatura no cambia la portada; Esc, si la ventana se rehízo sin el vídeo, hace lo de siempre', async () => {
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('portada-hb19.jpg', 1080, 1920)]);
    await M.addFiles([await foto('otra-hb19.jpg', 1080, 1920)]);
    await conServidorFalso({}, async () => {
      ok(M._in.video.poner('r1', ghRef(1)), 'poner'); await M.flush();
      const portada = () => json(slot('r1').photos);
      try {
        M._in.openDetail('r1', 0); await hasta(() => q('.detail .stage .vd-play'), 3000, 'el ▶');
        q('.detail [data-act="pickcover"]').click();
        await hasta(() => q('.detail .cpick .strip .th'), 3000, 'la tira de «Cambiar portada»');
        const p0 = portada();
        q('.detail .stage .vd-play').click(); await hasta(() => q('.detail .stage .vd-ver video.vd-v'), 3000, 'el vídeo');
        ok(!q('.detail .cpick'), 'con el vídeo delante, la tira sigue abierta');
        const b = W.document.createElement('button'); b.dataset.act = 'setcover'; b.dataset.slot = 'r1'; b.dataset.f = M._in.S.tray.find(f => M.files[f]) || ''; q('.detail .pleft').append(b);
        b.click(); await espera(200);
        igual(portada(), p0, 'una miniatura cambió la portada con el vídeo delante');
        ok(q('.detail .stage .vd-ver video.vd-v'), 'el vídeo se fue');
        b.remove();
        // la ventana se rehace sin él (otro diálogo en su sitio): Esc no se lo come
        q('.detail .vd-ver').remove();
        const e = new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        W.document.body.dispatchEvent(e); await espera(60);
        ok(!M.video.viendoEn('r1'), 'sigue apuntado como visto');
        ok(!q('.detail') || q('.detail').hidden, 'Esc no hizo lo de siempre (cerrar la ventana): se lo comió el vídeo que ya no estaba');
      } finally { M._in.closeDetail(); }
    });
  });
  // ---- /mesa-80 · lote 2 ----
  // ---- mesa-80 · lote 3 ----
  // lo que Kevin escribe al cliente pasa la regla de nombres (D-623); el socio de una collab, recordado (D-624); el alcance (D-625)
  const hcOtro = async () => { if (!(await M.clients()).some(c => c.id === CLIENTE2)) await M.addClient({ id: CLIENTE2, name: NOMBRE2 }); };
  const hcEscribe = (sec, t) => { const ta = sec.querySelector('.webta'); ta.focus(); ta.value = t; ta.dispatchEvent(new W.Event('input', { bubbles: true })); return ta; };
  const hcErr = sec => hasta(() => { const e = sec.querySelector('.ferr'); return e && !e.hidden && e.textContent && e; }, 3000, 'el porqué bajo el campo');
  prueba('HC1', 'Lo que Kevin escribe al cliente en «Del cliente» de una publicación pasa la regla de nombres (D-623, resto 13): con el nombre, el id o el @ de otro cliente no se envía, lo dice bajo el campo y lo escrito se queda; sin él, se envía', async () => {
    await tablero([pub(5)]); await hcOtro();
    await porAprobar(['r5'], 'hc1');
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió');
      await M.web.leer(); await espera(40);
      M._in.openDetail('r5'); await espera(80);
      gbSec().querySelector('.webabrir').click(); await espera(40);
      const n0 = sv.db.comentarios.length;
      for (const T of [`Como en ${NOMBRE2}, la luz de la mañana.`, `Con @${CLIENTE2} el sábado.`, `La de ${CLIENTE2} os gustó.`]) {
        hcEscribe(gbSec(), T);
        gbSec().querySelector('.webenv').click();
        const err = await hcErr(gbSec());
        ok(/^No se envió: nombras a «[^»]+»( \(por «[^»]+»\))?, otro cliente\. Escríbelo sin su nombre\.$/.test(err.textContent) && err.textContent.includes(NOMBRE2), `«${T}»: no dice por qué: ` + err.textContent);
        igual(err.getAttribute('role'), 'alert', 'el porqué no se anuncia');
        gbSec().querySelector('.webenv').click(); ok(!err.hidden, 'al volver a pulsar, el porqué parpadea');   // se cambia solo al llegar el resultado
        await hasta(() => !gbSec().querySelector('.webenv').disabled, 3000, 'el botón tras volver a comprobar');
        igual(sv.db.comentarios.length, n0, `«${T}» se envió`);
        igual(gbSec().querySelector('.webta').value, T, 'lo escrito se perdió');
        ok(!gbSec().querySelector('.webenv').disabled, 'el botón se quedó apagado');
        hcEscribe(gbSec(), T + ' '); ok(err.hidden, 'al escribir, el porqué sigue');
      }
      hcEscribe(gbSec(), 'HC1, sin nombres de nadie'); gbSec().querySelector('.webenv').click();
      await hasta(() => sv.db.comentarios.some(x => x.de_kevin && x.texto === 'HC1, sin nombres de nadie'), 3000, 'lo que no nombra a nadie');
      // escribir mientras comprueba (ronda 2b, M1): el botón no se enciende, no sale el porqué de lo que ya no está escrito,
      // no se envía lo de antes ni dos veces, y lo escrito se queda; el siguiente clic envía lo nuevo, una vez
      for (const [T0, T1] of [[`Como en ${NOMBRE2}, otra vez.`, 'HC1, corregido mientras comprueba'], ['HC1, bien escrito', 'HC1, bien escrito y con más']]) {
        await hasta(() => !gbSec().querySelector('.webenv').disabled || !gbSec().querySelector('.webta').value, 3000, 'la caja quieta');
        const ia0 = M._in.idbAll; let suelta; const freno = new Promise(r => { suelta = r; }); let n = 0;
        M._in.idbAll = async (...a) => { if (a[0] === 'tareas') { n++; await freno; } return ia0.apply(M._in, a); };
        try {
          hcEscribe(gbSec(), T0); await hasta(() => !gbSec().querySelector('.webenv').disabled, 3000, 'el botón, con algo escrito');   // el envío de antes aún se está cerrando (caja vacía y botón apagado): un clic ahí no hace nada
          gbSec().querySelector('.webenv').click(); await hasta(() => n > 0, 2000, 'la comprobación');
          hcEscribe(gbSec(), T1);
          ok(gbSec().querySelector('.webenv').disabled, `«${T1}»: al escribir mientras comprueba, el botón se enciende`);
          gbSec().querySelector('.webenv').click();
        } finally { M._in.idbAll = ia0; suelta(); }
        await hasta(() => !gbSec().querySelector('.webenv').disabled, 3000, 'el botón tras comprobar');
        await espera(60);
        const e = gbSec().querySelector('.ferr');
        ok(!e || e.hidden, `«${T1}»: sale el porqué de lo que ya no está escrito: ` + (e && e.textContent));
        igual(gbSec().querySelector('.webta').value, T1, 'lo escrito mientras comprobaba se perdió');
        ok(!sv.db.comentarios.some(x => x.texto === T0 || x.texto === T1), `«${T0}» se envió mientras se escribía`);
        igual(n, 1, 'se comprobó dos veces (dos clics)');
        if (!T0.includes(NOMBRE2)) {   // lo nuevo, con el siguiente clic, una sola vez
          gbSec().querySelector('.webenv').click();
          await hasta(() => sv.db.comentarios.some(x => x.texto === T1), 3000, 'lo escrito mientras comprobaba, al pulsar otra vez');
          await espera(60); igual(sv.db.comentarios.filter(x => x.texto === T1).length, 1, 'salió dos veces');
        }
      }
      // una comprobación que falla de forma inesperada: no se envía, lo dice y el botón no se queda apagado (también contestar)
      const mo0 = M._in.mesOtros; M._in.mesOtros = () => { throw new Error('HC1 rota'); };
      try {
        await espera(60); hcEscribe(gbSec(), 'HC1, con la comprobación rota'); gbSec().querySelector('.webenv').click();
        const err = await hcErr(gbSec());
        igual(err.textContent, 'No se pudo comprobar lo que escribes: inténtalo otra vez.', 'una comprobación rota no lo dice');
        ok(!gbSec().querySelector('.webenv').disabled, 'con la comprobación rota el botón se quedó apagado');
        igual(gbSec().querySelector('.webta').value, 'HC1, con la comprobación rota', 'lo escrito se perdió');
        igual(await M.web.contestar(M._in.S, 'r5', 'HC1, contestar con la comprobación rota'), { error: 'No se pudo comprobar lo que escribes: inténtalo otra vez.' }, 'contestar con la comprobación rota');
        ok(!sv.db.comentarios.some(x => /comprobación rota/.test(x.texto || '')), 'se envió con la comprobación rota');
      } finally { M._in.mesOtros = mo0; }
      M._in.closeDetail();
    });
  });
  prueba('HC2', 'Una collab puede nombrar a su socio en su conversación (D-623, D-575): en el Mac y desde el iPhone (`contestar`) se envía; en otra publicación, no; si sus socios no se pueden leer, no se envía, lo dice y lo escrito se queda', async () => {
    await gbCollab('col-hc2');
    await porAprobar(['col-hc2', 'r1'], 'hc2');
    const soc0 = M._in.socios, T = `A cuatro manos con ${NOMBRE2}.`, sinLeer = async () => { throw new Error('sin leer'); };
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió');
      await M.web.leer(); await espera(40);
      try {
        M._in.openDetail('col-hc2'); await espera(80);
        gbSec().querySelector('.webabrir').click(); await espera(40);
        M._in.socios = sinLeer;
        hcEscribe(gbSec(), T); gbSec().querySelector('.webenv').click();
        const err = await hcErr(gbSec());
        ok(/^No se envió: nombras a «[^»]+»( \(por «[^»]+»\))?, otro cliente\. Si es su socio en esta colaboración, no se pudo comprobar: inténtalo otra vez\.$/.test(err.textContent), 'sin leer sus socios no dice el nombre y que no se pudo comprobar: ' + err.textContent);
        await espera(60);
        ok(!sv.db.comentarios.some(x => x.texto === T), 'se envió sin poder leer sus socios');
        igual(gbSec().querySelector('.webta').value, T, 'lo escrito se perdió');
        M._in.socios = soc0;
        gbSec().querySelector('.webenv').click();
        await hasta(() => sv.db.comentarios.some(x => x.de_kevin && x.texto === T), 3000, 'la collab nombrando a su socio');
        M._in.closeDetail(); await espera(40);
        // desde el iPhone (contestar): en otra publicación no; en su collab sí; sin leer sus socios, no
        const r = await M.web.contestar(M._in.S, 'r1', T);
        ok(r && /^No se envió: nombras a «[^»]+»( \(por «[^»]+»\))?, otro cliente\. Escríbelo sin su nombre\.$/.test(r.error || ''), 'contestar en otra publicación nombrando a otro cliente: ' + json(r));
        igual(await M.web.contestar(M._in.S, 'col-hc2', 'Desde el iPhone, con ' + NOMBRE2 + '.'), { ok: true }, 'contestar en su collab nombrando a su socio');
        M._in.socios = sinLeer;
        const r2 = await M.web.contestar(M._in.S, 'col-hc2', 'Otra vez con ' + NOMBRE2 + '.');
        ok(r2 && /^No se envió: nombras a «[^»]+»( \(por «[^»]+»\))?, otro cliente\. Si es su socio en esta colaboración, no se pudo comprobar/.test(r2.error || ''), 'contestar sin leer sus socios: ' + json(r2));
        ok(!sv.db.comentarios.some(x => x.texto === 'Otra vez con ' + NOMBRE2 + '.'), 'se envió sin leer sus socios');
        // un esporádico nunca es socio: sin leer los socios, su porqué es el de siempre
        await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put({ id: 'eshc2esporadico', tipo: 'esporadico', txt: 'Lucía Prueba HC', creada: '2026-11-01T09:00:00.000Z', at: '2026-11-01T09:00:00.000Z' }, 'eshc2esporadico'));
        try {
          const r3 = await M.web.contestar(M._in.S, 'col-hc2', 'Con Lucía Prueba HC, el sábado.');
          igual(r3, { error: 'No se envió: nombras a «Lucía Prueba HC», otro cliente. Escríbelo sin su nombre.' }, 'un esporádico, sin leer los socios');
        } finally { await M._in.diario.sinDiario('tareas', 'readwrite', st => st.delete('eshc2esporadico')); }
        igual(sv.db.comentarios.filter(x => x.texto === T).length, 1, 'el texto de la collab llegó también a otra publicación');
      } finally { M._in.socios = soc0; M._in.closeDetail(); }
    });
  });
  prueba('HC3', 'La respuesta del iPhone que no se envía (D-623): su porqué bajo el campo y lo escrito sigue en el campo y en su borrador', async () => {
    const key = await tableroMovil(), K = 'mesa-movil-resp:p-hc3', T = 'Con el nombre de otro cliente';
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      M.web.conversacion = async () => ({ porSlot: { r2: { pid: 'p-hc3', version: 1, decision: null, sinLeer: 0, ultima: '2026-11-02T10:00:00Z', puedeEscribir: true, caja: true,
        items: [{ id: 'c1', de: 'cliente', autor: 'Ana', hora: '2026-11-02T10:00:00Z', texto: '¿Cambiamos la segunda?', diapositiva: null, vieja: false, resuelto: false, pidioCambios: false }] } } });
      M.web.leido = () => {}; M.web.contestar = async () => ({ error: 'No se envió: nombras a «Otro cliente de prueba», otro cliente. Escríbelo sin su nombre.' });
      try {
        await irMovil(`#pub/${key}/r2`, '#movil [data-resp]');
        const t = W.document.querySelector('#movil [data-resp]'); t.value = T; t.dispatchEvent(new W.Event('input', { bubbles: true }));
        await hasta(() => !W.document.querySelector('#movil [data-a="contestar"]').disabled, 3000, '«Enviar»');
        clicCara('#movil [data-a="contestar"]');
        const e = await hasta(() => { const x = W.document.querySelector('#movil [data-resp-err]'); return x && !x.hidden && x.textContent && x; }, 4000, 'el porqué');
        ok(/^No se envió: nombras a «/.test(e.textContent), 'no dice por qué: ' + e.textContent);
        igual(e.getAttribute('role'), 'alert', 'el porqué del iPhone no se anuncia');
        igual([W.document.querySelector('#movil [data-resp]').value, W.localStorage.getItem(K)], [T, T], 'lo escrito o su borrador se perdió');
        const tq = W.document.querySelector('#movil [data-resp]'); tq.value = T + '.'; tq.dispatchEvent(new W.Event('input', { bubbles: true }));
        ok(W.document.querySelector('#movil [data-resp-err]').hidden, 'en el iPhone, al escribir, el porqué sigue');   // ronda 2b, B2
        // escribir mientras comprueba (ronda 2b, M1): «Enviar» no se enciende, una sola llamada, nada que decir y lo escrito se queda
        let suelta, n = 0; const freno = new Promise(r => { suelta = r; });
        M.web.contestar = async (B, s, tx, sigue) => { n++; await freno; return sigue && !sigue() ? { cambiado: true } : { error: 'HC3, no debía llegar' }; };
        clicCara('#movil [data-a="contestar"]'); await hasta(() => n > 0, 2000, 'contestar');
        const t2 = W.document.querySelector('#movil [data-resp]'); t2.value = 'HC3, escrito mientras va'; t2.dispatchEvent(new W.Event('input', { bubbles: true }));
        ok(W.document.querySelector('#movil [data-a="contestar"]').disabled, 'al escribir mientras va, «Enviar» se enciende');
        clicCara('#movil [data-a="contestar"]');
        suelta(); await hasta(() => !W.document.querySelector('#movil [data-a="contestar"]').disabled, 3000, '«Enviar» tras comprobar');
        await espera(60);
        igual(n, 1, 'se llamó dos veces a contestar');
        ok(W.document.querySelector('#movil [data-resp-err]').hidden, 'sale un porqué de lo que ya no está escrito');
        igual([W.document.querySelector('#movil [data-resp]').value, W.localStorage.getItem(K)], ['HC3, escrito mientras va', 'HC3, escrito mientras va'], 'lo escrito mientras iba se perdió');
      } finally { W.localStorage.removeItem(K); await C.fin(); }
    });
  });
  prueba('HC4', 'Lo que Kevin escribe en la conversación de la sesión de un esporádico pasa la regla de nombres (D-623): con el nombre de otro cliente no se envía y lo escrito se queda; su propio nombre sí se envía', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s1 } = await epCliente('hc4esp', 'Esporádico HC4');
      await epAbre(e.id);
      await conWeb(async sv => {
        wbSesion(); await espera(60);
        ok((await M.web.enviar()).ok, 'no se envió');
        sv.db.comentarios_sesion.push({ id: 'cshc4', cliente_id: e.id, sesion: s1.id, texto: 'COMENTARIO-HC4', autor_nombre: 'Ana', de_kevin: false, hora: new Date().toISOString(), resuelto: null });
        await M.web.leerSes(e.id); await M.personal.render(); await espera(80);
        const pil = await hasta(() => q('.pp-ep .cal .cvenc'), 3000, 'la pastilla en su página');
        pil.click(); const d = await hasta(() => q('.detail:not([hidden])[data-dlg="venc"]'), 3000, 'su lista');
        d.querySelector(`[data-cal="av-ses"][data-id="${s1.id}"]`).click();
        const sec = await hasta(() => q(`.pp-ov .webdel[data-web-ses="${s1.id}"]`), 3000, '«Del cliente» en su hoja');
        await hasta(() => /COMENTARIO-HC4/.test(sec.textContent) && sec.querySelector('.webta'), 3000, 'su comentario y el campo');
        const T = `Como hicimos con ${NOMBRE}.`;
        hcEscribe(sec, T); sec.querySelector('.webenv').click();
        const err = await hcErr(sec);
        ok(/^No se envió: nombras a «[^»]+»( \(por «[^»]+»\))?, otro cliente\. Escríbelo sin su nombre\.$/.test(err.textContent) && err.textContent.includes(NOMBRE), 'no dice por qué: ' + err.textContent);
        igual(err.getAttribute('role'), 'alert', 'el porqué de la sesión no se anuncia');
        await espera(60);
        ok(!sv.db.comentarios_sesion.some(x => x.texto === T), 'se envió el mensaje que nombra a otro cliente');
        igual(sec.querySelector('.webta').value, T, 'lo escrito se perdió');
        hcEscribe(sec, 'Gracias, Esporádico HC4: el lunes lo tienes.'); sec.querySelector('.webenv').click();
        await hasta(() => sv.db.comentarios_sesion.some(x => x.texto === 'Gracias, Esporádico HC4: el lunes lo tienes.'), 3000, 'su propio nombre');
        M.personal._p.cerrarCard(true);
      });
    } finally { await epFin(); }
  });
  prueba('HC5', 'Los tableros del socio de una collab no se releen cada vez (D-624, resto 15): se recuerdan hasta que se escribe un tablero, aquí o en otra ventana; el tablero abierto, tal como está en memoria; una lectura fallida no se recuerda', async () => {
    await gbCollab('col-hc5');
    const P = W.IDBObjectStore.prototype, ga0 = P.getAll; let n = 0, falla = false;
    P.getAll = function (...a) { if (this.name === 'boards') { n++; if (falla) throw new W.DOMException('falla HC5', 'UnknownError'); } return ga0.apply(this, a); };
    const socio = async () => [...((await M._in.socios(CLIENTE)).pub.get('col-hc5') || [])];
    await espera(200);   // lo que la apertura aún lea, antes de contar
    const k2 = `${CLIENTE2}-${MES}`;
    const otraVentana = async fn => {   // otra ventana: su propia conexión (vbCruda) y su aviso por piezas (D-546)
      await vbPon('boards', k2, fn(await M._in.idbGet('boards', k2)));
      const bc = new W.BroadcastChannel('mesa-feed'); bc.postMessage({ t: 'piezas', id: 'otra-hc5', p: [['boards', k2]] }); bc.close(); await espera(80);
    };
    let quitada = null;
    try {
      igual(await socio(), [CLIENTE2], 'el socio');
      const n1 = n; ok(n1 >= 1, 'no leyó los tableros');
      igual(await socio(), [CLIENTE2], 'el socio, otra vez'); igual(await socio(), [CLIENTE2], 'el socio, otra más');
      igual(n, n1, 'releyó todos los tableros en cada llamada');
      // otra ventana quita la collab del tablero del socio: la respuesta cambia
      await otraVentana(b => { quitada = b.slots.find(s => s.id === 'col-hc5'); return { ...b, slots: b.slots.filter(s => s.id !== 'col-hc5') }; });
      igual(await socio(), [], 'tras cambiar la collab en otra ventana, sigue el socio de antes');
      ok(n > n1, 'no volvió a leer tras el aviso de otra ventana');
      // otra ventana la devuelve
      await otraVentana(b => ({ ...b, slots: [...b.slots, quitada] }));
      igual(await socio(), [CLIENTE2], 'la collab devuelta');
      // aquí, por txCon, con el tablero del cliente abierto (el del socio no está en memoria: S no lo tapa)
      await M.open(`${CLIENTE}-${MES}`); await espera(40);
      igual(await socio(), [CLIENTE2], 'con el tablero del cliente abierto');
      const aqui = fn => M._in.diario.sinDiario('boards', 'readwrite', st => { const g = st.get(k2); g.onsuccess = () => st.put(fn(g.result), k2); });
      await aqui(b => ({ ...b, slots: b.slots.filter(s => s.id !== 'col-hc5') }));
      igual(await socio(), [], 'tras escribir aquí el tablero del socio, con otro abierto, sigue el de antes');
      await aqui(b => ({ ...b, slots: [...b.slots, quitada] }));
      igual(await socio(), [CLIENTE2], 'la collab devuelta aquí');
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(3)], past: [], force: true }); await M.flush();   // se escribe aquí: sin la collab
      igual(await socio(), [], 'tras escribir el tablero del socio aquí, sigue el de antes');
      // una lectura que falla no se recuerda
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [{ id: 'col-hc5', name: 'COLLAB Foto 1', type: 'Foto', date: `${MES}-05T12:00:00.000+01:00` }], past: [], force: true }); await M.flush();
      falla = true; let fallo = false; try { await M._in.socios(CLIENTE); } catch (e) { fallo = true; } falla = false;
      ok(fallo, 'la lectura no falló');
      const n2 = n; igual(await socio(), [CLIENTE2], 'tras una lectura fallida'); ok(n > n2, 'recordó una lectura fallida');
      // el tablero abierto: lo que tiene en memoria, sin guardar
      await M.open(k2); await espera(40);
      igual(await socio(), [CLIENTE2], 'con el tablero del socio abierto');
      const sl0 = M._in.S.slots; M._in.S.slots = sl0.filter(s => s.id !== 'col-hc5');
      try { igual(await socio(), [], 'el tablero abierto, sin guardar, no cuenta como está'); } finally { M._in.S.slots = sl0; }
    } finally { P.getAll = ga0; }
  });
  prueba('HC6', 'El alcance de la Lista del Mac, 1S · 1M · 3M (D-625): sin «2M»; un «2m» guardado abre en 3M sin escribir nada', async () => {
    await M.flush();
    W.localStorage.setItem('mesa-pp-alcance', '2m');
    try {
      await aMarco('../mesa/index.html', () => W.MESA && W.MESA.status && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 'la mesa recargada');
      await hasta(() => M.personal && M.personal._p, 15000, 'personal.js');
      igual(M.personal.alcances && M.personal.alcances.opciones.map(o => o.corto), ['1S', '1M', '3M'], 'las opciones');
      igual(['2m', '3m', 'sem', '1m', 'otro', null].map(v => M.personal.alcances.leer(v)), ['3m', '3m', 'sem', '1m', '1m', '1m'], 'cómo se lee lo guardado');
      await paginaAbierta(); await M.personal.set({ plg: { tareas: false, clientes: true, avisos: true }, vista: 'lista' }); await M.personal.render();
      const bs = qa('.pp-rg [data-r]');
      igual(bs.map(b => b.textContent), ['1S', '1M', '3M'], 'el segmentado del Mac');
      igual(bs.filter(b => b.classList.contains('on')).map(b => b.dataset.r), ['3m'], 'un «2m» guardado no abre en 3M');
      igual(W.localStorage.getItem('mesa-pp-alcance'), '2m', 'abrir escribió el alcance');
    } finally { W.localStorage.removeItem('mesa-pp-alcance'); paginaCerrada(); }
  });
  prueba('HC7', '«Más adelante» del iPhone, sin 1S · 1M · 3M (D-764, cambia D-625 solo en el iPhone): al final de «Esta semana», todo lo que pasa de siete días, también a cuatro meses, por orden y con su día a la derecha; lo que recordaba el aparato ni se lee ni se cambia; el alcance del Mac sigue igual', async () => {
    const key = await tableroMovil(); await sinTareas(); await seListo();
    const ahora = '2026-11-01T09:00:00.000Z', t = (id, txt, fecha, mas = {}) => ({ id, tipo: 'tarea', txt, ...(fecha ? { fecha } : {}), creada: ahora, at: ahora, ...mas });
    const R = [t('tkhc7man0001', 'HC7 mañana', '2026-11-06'), t('tkhc7dura001', 'HC7 dura', '2026-11-03', { fin: { fecha: '2026-11-09' } }), t('tkhc7d4s0001', 'HC7 en cuatro días', '2026-11-09'), t('tkhc7d7s0001', 'HC7 en siete días', '2026-11-12'), t('tkhc7d8s0001', 'HC7 en ocho días', '2026-11-13'), t('tkhc7d120001', 'HC7 en cuatro meses', '2027-03-05')];
    await M._in.diario.sinDiario('tareas', 'readwrite', st => R.forEach(r => st.put(r, r.id)));
    const s1 = await M.sesiones._test.crear({ txt: 'HC7 sesión en dos meses', clase: 'foto', fecha: '2026-12-25', hora: '10:00', cliente: CLIENTE }); ok(s1, 'sin la sesión');
    W.localStorage.setItem('mesa-movil-alcance', 'sem'); W.localStorage.setItem('mesa-pp-alcance', '3m');
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-05T09:00:00+01:00'); await M.movil.releer(); await irMovil('#tareas/semana', '#movil main .mv-tks');
          const g = [...W.document.querySelectorAll('#movil main .mv-tks')].map(s => [s.querySelector('h2').firstChild.textContent, [...s.querySelectorAll('.tarea')].map(f => mvTxt(f.querySelector('.tt')) + ' · ' + mvTxt(f.querySelector('.mv-td')))]);
          igual(JSON.parse(JSON.stringify(g).replace(/\u00a0/g, ' ')), [['Mañana, vie 6', ['HC7 mañana · ']], ['Lun 9', ['HC7 en cuatro días · ']], ['Jue 12', ['HC7 en siete días · ']], ['Más adelante', ['HC7 en ocho días · vie 13 nov', 'HC7 sesión en dos meses · vie 25 dic, 10:00', 'HC7 en cuatro meses · vie 5 mar']]], 'Esta semana');
          ok(!W.document.querySelector('#movil [data-a="talc"]') && !W.document.querySelector('#movil .mv-alc'), 'sigue 1S · 1M · 3M');
          igual([W.localStorage.getItem('mesa-movil-alcance'), W.localStorage.getItem('mesa-pp-alcance')], ['sem', '3m'], 'tocó lo que recordaba el aparato o el Mac');
        } finally { await C.fin(); }
      }, { w: 375, h: 812 });
    } finally { W.localStorage.removeItem('mesa-movil-alcance'); W.localStorage.removeItem('mesa-pp-alcance'); await sinTareas(); }
  });
  prueba('HC8', 'Lo que se crea en la barra de Tareas del iPhone y acaba en otra parte lo dice al crearlo (D-765, cambia D-580): con otro día, en qué parte y para cuándo; en la misma parte, «Guardado.» y sale; una sesión desde su hoja, igual; con otro cliente elegido, que no sale con ese filtro; ya no nombra 1S · 1M · 3M', async () => {
    await gdEnCara(async () => {
      await irMovil('#tareas/semana', '#movil .mv-nb[data-nb="t"] [data-nueva]');
      const guardada = async (txt, re) => { await hasta(async () => (await tareaDe(txt)).length && re.test(avisoCara()), 15000, txt + ': ' + avisoCara()); const a = avisoCara().replace(/\u00a0/g, ' '); await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await espera(120); return a; };
      const ve = txt => [...W.document.querySelectorAll('#movil main .tarea .tt')].some(x => mvTxt(x) === txt);
      sinAviso(); gdEscribe('HC8 lejos'); await gdFecha('2026-11-28'); await gdCrea();
      ok(/^Guardado\./.test(await guardada('HC8 lejos', /Guardado/)) && ve('HC8 lejos'), 'a tres semanas, en la misma parte, no sale o el aviso dice de más: ' + avisoCara());
      sinAviso(); gdEscribe('HC8 hoy'); await gdFecha('2026-11-05'); await gdCrea(); { const a = await guardada('HC8 hoy', /Guardado/); ok(a.includes('Guardado en «Tareas de hoy», para el jue 5 nov.') && !ve('HC8 hoy'), 'para hoy, desde Esta semana: ' + a); }
      // una sesión, desde su hoja, sin fecha
      sinAviso(); gdEscribe('HC8 sesión'); await gdCliente(CLIENTE); gdTipo('sesion'); await espera(30); gdIntro(); const h = await hojaCara('[data-ct="txt"]', 'la hoja de la sesión');
      h.querySelector('[data-ct-abre="fecha"]').click(); await espera(40); W.document.querySelector('#movil .hoja [data-ct-dia=""]').click(); await espera(40); W.document.querySelector('#movil .hoja [data-ct-a="si"]').click();
      { const a = await guardada('HC8 sesión', /Guardado/); ok(a.includes('Guardado en «Tareas sin fecha».'), 'la sesión sin fecha: ' + a); }
      // con el filtro de un cliente nace suya, y se ve (D-862); si con el icono se le quita, dice que ahí no sale
      await sfElige(NOMBRE); sinAviso(); gdEscribe('HC8 del filtro'); gdIntro(); { const a = await guardada('HC8 del filtro', /Guardado/); ok(/^Guardado\./.test(a) && !/filtro/.test(a) && ve('HC8 del filtro'), 'con el filtro, no sale o el aviso dice de más: ' + a); } igual((await tareaDe('HC8 del filtro'))[0].cliente, CLIENTE, 'no coge el cliente del filtro');
      sinAviso(); gdEscribe('HC8 sin cliente'); await gdCliente(''); gdIntro();
      { const a = await guardada('HC8 sin cliente', /Guardado/); ok(a.includes('no sale con el filtro de ' + NOMBRE) && !/1S|1M|3M/.test(a), 'con el filtro: ' + a); } await sfElige('Todos');
    });
  });
  // ---- /mesa-80 · lote 3 ----
  // ---- mesa-80 · lote 4 ----
  // «Por qué» y «Pagos», pestañas junto a «Calendario» (D-627 a D-631): la zona de Kevin en el registro, plegado, los dos plegados,
  // «‹ mes ›», el cuerpo del calendario, el teclado, claro y oscuro (los ayudantes gc… son los del lote 3 de la 7.0, al día)
  prueba('HD1', 'Plegado, la fila de pestañas es su barra (D-628): «Calendario · Por qué · Pagos» con el pliegue; pulsar «Por qué» o «Pagos» lo abre en esa pestaña y «Calendario», en el calendario, con el foco en la pulsada; el pliegue, como hoy; un clic en lo vacío de la barra no hace nada (como hoy); nada escribe', async () => {
    await gcBase({ resumen: true });
    try {
      const cal = () => q('.main .side > .cal'), pliegue = async () => { q('.main .side > .cal .cfold.kvf').click(); await espera(700); };
      await hasta(() => gcTab('pagos'), 3000, '«Pagos»');
      const n = contarEscrituras();
      await pliegue(); ok(cal().classList.contains('fold'), 'el pliegue no pliega');
      igual(gcTabs(), ['cal', 'porque', 'pagos'], 'plegado, sus pestañas');
      ok(!seVe(gcPanel()) && !seVe(cal().querySelector('.calbody')), 'plegado, algo debajo');
      igual(q('.main .side > .cal .cfold.kvf').getAttribute('aria-label'), 'Abrir el calendario', 'el nombre del pliegue');
      { const on = W.getComputedStyle(q('.main .side > .cal .kvt.on')), otra = W.getComputedStyle(q('.main .side > .cal .kvt:not(.on)'));
        ok(on.backgroundColor === otra.backgroundColor && on.fontWeight === otra.fontWeight && on.color === otra.color, 'plegado, se ve una elegida: ' + json([on.backgroundColor, on.fontWeight, on.color, otra.backgroundColor, otra.fontWeight, otra.color])); }
      for (const t of ['porque', 'pagos', 'cal']) {
        if (!cal().classList.contains('fold')) await pliegue();
        gcTab(t).focus(); gcTab(t).click(); await espera(700);
        ok(!cal().classList.contains('fold'), t + ': plegado, no lo abre');
        ok(t === 'cal' ? !gcPanel() && seVe(cal().querySelector(':scope > .calbody')) : gcPanel() && gcPanel().dataset.t === t && seVe(gcPanel()), t + ': no abre en su pestaña');
        ok(gcTab(t).classList.contains('on') && D.activeElement === gcTab(t), t + ': no está elegida o sin el foco: ' + (D.activeElement && D.activeElement.className));
      }
      // the empty part of the folded bar: as today, nothing
      await pliegue(); q('.main .side > .cal > .calhead').click(); await espera(400);
      ok(cal().classList.contains('fold'), 'un clic en lo vacío de la barra la abre');
      await pliegue(); ok(!cal().classList.contains('fold'), 'el pliegue no la abre');
      igual(n.total, 0, 'escribe: ' + n.de.join(', '));
    } finally { await gcFin(); }
  });
  prueba('HD2', 'Con los dos plegados (D-148, D-628): la del calendario es una sola barra, como hoy, sin «Por qué» ni «Pagos»; pulsarla entera, o su flecha, la abre en el calendario aunque se viera «Pagos»', async () => {
    await gcBase();
    try {
      await gcAbre('pagos');
      q('.main .side > .tray .tfold').click(); await espera(700);
      q('.main .side > .cal .cfold.kvf').click(); await espera(700);
      ok(q('.main .side > .cal').classList.contains('fold') && q('.main .side > .tray').classList.contains('fold'), 'los dos no se pliegan');
      igual(gcTabs(), ['cal'], 'con los dos plegados, más que «Calendario»');
      const h = q('.main .side > .cal > .calhead'); h.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); await espera(700);
      ok(!q('.main .side > .cal').classList.contains('fold'), 'pulsar la barra no la abre');
      ok(!gcPanel() && seVe(q('.main .side > .cal > .calbody')) && gcTab('cal').classList.contains('on'), 'no abre en el calendario');
      // its arrow, the same (from the review: it opened on «Pagos»)
      await gcAbre('pagos'); q('.main .side > .cal .cfold.kvf').click(); await espera(700);
      ok(q('.main .side > .cal').classList.contains('fold') && q('.main .side > .tray').classList.contains('fold'), 'los dos no vuelven a plegarse');
      q('.main .side > .cal .cfold.kvf').click(); await espera(700);
      ok(!q('.main .side > .cal').classList.contains('fold') && !gcPanel() && gcTab('cal').classList.contains('on'), 'su flecha no abre en el calendario: ' + (gcPanel() && gcPanel().dataset.t));
    } finally { await gcFin(); }
  });
  prueba('HD3', 'Las pestañas siguen al mes del calendario (D-629, D-630): con «Por qué» o «Pagos» abierta, «‹ mes ›» sigue en la fila y cambia lo de dentro (octubre: sin porqué, sus pagos de agosto a octubre, octubre en negrita); vuelve con ›; nada escribe', async () => {
    await gcBase({ resumen: true });
    try {
      await hasta(() => gcTab('pagos'), 3000, '«Pagos»');
      const n = contarEscrituras(), mes = () => q('.main .side > .cal .cmes').textContent;
      const flecha = async d => { const b = q(`.main .side > .cal .cnav [data-cal="${d}"]`); ok(b && seVe(b) && !b.disabled, d + ' no se puede pulsar'); b.click(); await espera(150); };
      let p = await gcAbre('porque'); ok(/^Noviembre/.test(mes()) && /Noviembre baja el ritmo/.test(p.textContent) && /Cómo fue octubre/.test(p.textContent), 'noviembre: ' + mes());
      await flecha('prev');
      ok(/^Octubre/.test(mes()), 'no va a octubre: ' + mes());
      p = gcPanel(); ok(p && p.dataset.t === 'porque' && /Octubre aún no tiene porqué\./.test(p.textContent) && !p.querySelector('.if-cf'), 'octubre, sin porqué: ' + (p && p.textContent));
      p = await gcAbre('pagos');
      igual([...p.querySelectorAll('.ifp-m')].map(x => x.textContent).filter(Boolean), ['ago', 'sep', 'oct'], 'los meses de octubre');
      ok(/Cobrada · 5 oct/.test(p.querySelector('.ifp-e.ifp-hoy').textContent), 'octubre, en negrita');
      await flecha('next');
      ok(/^Noviembre/.test(mes()) && gcPanel() && gcPanel().dataset.t === 'pagos' && /Pendiente · vence el 16 nov/.test(gcPanel().querySelector('.ifp-e.ifp-hoy').textContent), 'de vuelta a noviembre: ' + mes());
      igual(n.total, 0, 'escribe: ' + n.de.join(', '));
    } finally { await gcFin(); }
  });
  prueba('HD4', 'La zona de Kevin en el registro (D-627): «Por qué» y «Pagos» en `kevin`, nunca en las listas de «Vista cliente»; una parte que falla no sale y quitarla la quita; otro cliente vuelve a «Calendario»', async () => {
    await gcBase();
    const V = M._in.vc, OTRO = CLIENTE2;
    try {
      igual(V.kevin.map(p => p.id), ['porque', 'pagos'], 'la zona de Kevin');
      ok(!V.kevin.some(k => [...V.pestanas, ...V.lado].some(p => p === k || p.html === k.html)), '«Por qué» o «Pagos» de Kevin en las listas de «Vista cliente»');   // by what draws them (its own «Tus pagos» is also 'pagos', in `lado`)
      ok(V.zona('kevin') === V.kevin && V.zona('lado') === V.lado && V.zona('pestana') === V.pestanas, 'sus zonas');
      V.poner('kevin', { id: 'hd4', orden: 30, titulo: 'HD4', html: () => '<p class="hd4">hd4 <a href="#hd4" class="hd4a">un enlace</a></p>' });
      await hasta(() => gcTabs().join() === 'cal,porque,pagos,hd4', 2000, 'una pestaña más: ' + gcTabs().join());
      ok(/hd4/.test((await gcAbre('hd4')).textContent), 'su panel');
      // the focus on a link of its panel stays there when the calendar is drawn again (from the review: it went to the panel)
      const en = gcPanel().querySelector('.hd4a'); en.focus(); ok(D.activeElement === en, 'el foco en el enlace');
      M._in.render(); await espera(60); ok(D.activeElement === en && en.isConnected, 'al redibujar, el foco se va del enlace: ' + (D.activeElement && D.activeElement.className));
      V.poner('kevin', { id: 'hd4', orden: 30, titulo: 'HD4', sale: () => { throw new Error('hd4'); }, html: () => '' });
      await hasta(() => gcTabs().join() === 'cal,porque,pagos' && gcTab('cal').classList.contains('on'), 2000, 'la que falla sigue o no vuelve a «Calendario»: ' + gcTabs().join());
      V.quitar('kevin', 'hd4'); igual(V.kevin.map(p => p.id), ['porque', 'pagos'], 'quitarla');
      // another client: «Calendario»
      await gcAbre('pagos');
      const r = await M.init({ client: OTRO, clientName: NOMBRE2, month: MES, slots: [pub(1)], past: [], force: true }); ok(r && r.key, json(r)); await espera(150);
      ok(gcTab('cal') && gcTab('cal').classList.contains('on') && !gcPanel(), 'otro cliente no abre en «Calendario»');
      await M.open(`${CLIENTE}-${MES}`); await espera(150);
      ok(gcTab('cal').classList.contains('on') && !gcPanel(), 'de vuelta, no en «Calendario»');
    } finally { V.quitar('kevin', 'hd4'); await M.open(`${CLIENTE}-${MES}`); for (const b of await M.boards()) if (b.client === OTRO) await M.purge(b.key); if ((await M.clients()).some(c => c.id === OTRO)) igual(await M.removeClient(OTRO), true, 'no se borró el otro'); await gcFin(); }
  });
  prueba('HD5', 'Teclado y foco (D-628): las flechas recorren «Calendario · Por qué · Pagos» (Inicio y Fin también), una sola en el orden de Tab, y el foco las sigue; sin cambios no se dibuja nada; un pago que cambia con el foco en una pestaña lo deja ahí', async () => {
    await gcBase();
    try {
      await hasta(() => gcPunto() === 'pend · Pendiente · 16 nov', 3000, 'el punto');
      gcTab('cal').focus(); ok(D.activeElement === gcTab('cal'), 'el foco en «Calendario»');
      const tk = async (k, t) => { tecla(k, { en: D.activeElement }); await espera(80); ok(gcTab(t).classList.contains('on') && D.activeElement === gcTab(t), `${k}: no va a ${t}: ${D.activeElement && (D.activeElement.dataset.t || D.activeElement.className)}`); };
      await tk('ArrowRight', 'porque'); await tk('ArrowRight', 'pagos'); await tk('ArrowRight', 'cal'); await tk('ArrowLeft', 'pagos'); await tk('Home', 'cal'); await tk('End', 'pagos');
      igual(qa('.main .side > .cal .kvt').map(b => b.tabIndex), [-1, -1, 0], 'una sola en el orden de Tab');
      // folded, the arrows only move along its bar (from the review: they opened it); a click opens it there
      await gcAbre('cal'); q('.main .side > .cal .cfold.kvf').click(); await espera(700); ok(q('.main .side > .cal').classList.contains('fold'), 'no se plegó');
      gcTab('cal').focus(); tecla('ArrowRight', { en: D.activeElement }); await espera(120);
      ok(q('.main .side > .cal').classList.contains('fold') && D.activeElement === gcTab('porque') && gcTab('cal').classList.contains('on'), 'plegado, → lo abre o no pasa a «Por qué»: ' + (D.activeElement && D.activeElement.dataset.t));
      tecla('End', { en: D.activeElement }); await espera(60); ok(D.activeElement === gcTab('pagos') && q('.main .side > .cal').classList.contains('fold'), 'plegado, Fin');
      gcTab('pagos').click(); await espera(700); ok(!q('.main .side > .cal').classList.contains('fold') && gcPanel() && gcPanel().dataset.t === 'pagos', 'plegado, pulsar «Pagos» no lo abre en ella');
      const h0 = q('.main .side > .cal > .calhead'), p0 = gcPanel();
      for (let i = 0; i < 3; i++) M.calendario.kvAlDia(); await espera(60);
      ok(q('.main .side > .cal > .calhead') === h0 && gcPanel() === p0, 'sin cambios, se dibuja otra vez');
      const r1 = await M.cobros.cargar([gcCobrada('GC-2026-11', '2026-11-12')]); ok(r1 && r1.ok, json(r1));
      await hasta(() => gcPunto() === '', 3000, 'el punto al día: ' + gcPunto());
      ok(q('.main .side > .cal > .calhead') !== h0, 'no se dibujó otra vez');
      ok(D.activeElement === gcTab('pagos'), 'el foco se fue de «Pagos»: ' + (D.activeElement && D.activeElement.className));
    } finally { await gcFin(); }
  });
  prueba('HD6', 'Claro y oscuro, a 1440 y a 720 (D-628, D-630): la pestaña elegida y el panel, como los de «Vista cliente»; el punto con los tonos de «Cobros» (ámbar pendiente, rojo con retraso)', async () => {
    await gcBase();
    try {
      await hasta(() => gcPunto(), 3000, 'el punto');
      const tono = v => { const s = D.createElement('span'); s.style.background = `var(${v})`; q('#mesa').appendChild(s); const c = W.getComputedStyle(s).backgroundColor; s.remove(); return c; };
      const estilo = el => { const s = W.getComputedStyle(el); return [s.backgroundColor, s.color, s.fontWeight, s.borderRadius, s.fontSize]; };
      const mira = async nom => {
        igual(W.getComputedStyle(q('.main .side > .cal .kvt-d')).backgroundColor, tono('--chg'), nom + ': el punto pendiente');
        relojEn('2026-11-20T10:00:00+01:00'); await gcPintar();
        igual(W.getComputedStyle(q('.main .side > .cal .kvt-d')).backgroundColor, tono('--red'), nom + ': el punto con retraso');
        relojEn('2026-11-12T10:00:00+01:00'); await gcPintar();
        const panel = estilo(await gcAbre('porque')), on = estilo(gcTab('porque')), off = estilo(gcTab('cal'));
        await vistaCliente(true); await espera(150);
        q('.main .side > .cal .vcp-tab[data-t="porque"]').click(); await espera(80);
        const su = [estilo(q('.main .side > .cal > .vcp-panel')), estilo(q('.main .side > .cal .vcp-tab.on')), estilo(q('.main .side > .cal .vcp-tab[data-t="cal"]'))];
        q('.main .side > .cal .vcp-tab[data-t="cal"]').click(); await espera(60); await vistaCliente(false); await espera(150);
        igual([panel, on, off], su, nom + ': no son como las de «Vista cliente»');
        await gcAbre('cal');
      };
      await mira('claro 1440'); await fgAncho(720, () => mira('claro 720'));
      await fgOscuro(async () => { await mira('oscuro 1440'); await fgAncho(720, () => mira('oscuro 720')); });
    } finally { await gcFin(); }
  });
  prueba('HD7', 'Con «Por qué» o «Pagos» abierta no hay cuerpo de calendario (D-628, D-612): ni degradado, ni pasos, ni total; el doble clic del separador da mitad y mitad; al volver a «Calendario», su cuerpo donde estaba y su degradado sin parpadear', async () => {
    await gcBase();
    try {
      W.localStorage.setItem('mesa-columna-reparto', '0.3'); M._in.render(); await espera(150);
      const b = await hasta(() => { const x = haCuerpo(); return x && x.classList.contains('cb-sigue') && x; }, 2000, 'el degradado con el mes por debajo');
      b.scrollTop = 30; await espera(120); const top = b.scrollTop; ok(top > 0, 'no se desplaza');
      await gcAbre('pagos');
      ok(!haCuerpo() && !q('.main .side > .cal .ctot') && !q('.main .side > .cal .cb-sigue') && !q('.main .side > .cal .cleg'), 'con «Pagos», algo del calendario');
      await gcAbre('cal');
      const b2 = haCuerpo(); igual(b2.scrollTop, top, 'el cuerpo no vuelve donde estaba');
      ok(b2.classList.contains('cb-sigue') && haSigueBien(b2), 'el degradado, al volver');
      ok(!b2.getAnimations({ subtree: true }).some(x => x.transitionProperty === 'opacity'), 'el degradado se apaga y se enciende');
      await gcAbre('porque');
      dblCol(q('.main .side > .csplit')); await espera(650);
      ok(Math.abs(altoDe(q('.main .side > .tray')) - altoDe(q('.main .side > .cal'))) < 2, 'con «Por qué», el doble clic no da mitad y mitad');
      igual(W.localStorage.getItem('mesa-columna-reparto'), null, 'el reparto, guardado');
    } finally { await gcFin(); }
  });
  prueba('HD8', 'El punto de «Pagos», solo con algo que mirar (D-630): sin emitir a tiempo, «Pagos» a secas y su fila sin rojo; nada en la barra del mes', async () => {
    await gcBase({ acu: { dia: 20, desde: '2026-11' }, cobros: [] });
    try {
      await hasta(() => gcTab('pagos'), 3000, '«Pagos»');
      igual(gcPunto(), '', 'sin emitir a tiempo, con punto');
      const p = await gcAbre('pagos'), e = p.querySelector('.ifp-e.ifp-hoy');
      ok(e && /Sin emitir · se emite el 20 nov/.test(e.textContent) && !e.classList.contains('ifp-tarde'), 'su fila: ' + (e && e.outerHTML));
      ok(!q('.bar .ifb'), 'la barra del mes');
    } finally { await gcFin(); }
  });
  // ---- /mesa-80 · lote 4 ----

  // ---- mesa-80 · lote 5 ----
  // lo de varios días, una barra con carriles (D-632 a D-635): las barras son de la rejilla (no de un día) y llevan sus días en data-dias
  const heCaja = el => el.getBoundingClientRect();
  const heDias = sel => qa(sel).map(b => b.dataset.dias);
  const heCarril = el => el.style.getPropertyValue('--pr') || el.style.getPropertyValue('--cr');
  // cada barra dentro del hueco de carriles de cada uno de sus días (lo que se dibuja debajo empieza tras él)
  const heEnSuHueco = (bar, cel, car) => bar.dataset.dias.split(',').every(d => { const b = heCaja(bar); return !!cel(d) && [...cel(d).querySelectorAll(car)].some(h => { const r = heCaja(h); return b.top >= r.top - 1.5 && b.bottom <= r.bottom + 1.5; }); });
  const heClic = el => { el.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })); el.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true, button: 0, pointerType: 'mouse' })); el.click(); };
  const heTarea = async (txt, fecha, fin, o = {}) => { const t = await M.personal.tarea({ txt, fecha, ...(o.hora ? { hora: o.hora } : {}), ...(o.cliente === undefined ? { cliente: CLIENTE } : o.cliente ? { cliente: o.cliente } : {}) }); if (fin) await M.personal.editar(t.id, 'fin', fin); return t; };

  prueba('HE1', 'Lo de varios días, una barra (D-632, D-633): la regla del núcleo. Cada fila, una pieza de cada cosa de su primer día a la vista a su último, cortada (ci, cd) donde sigue y solo en los días que valen; los carriles por el primer día, después la más larga, después el id; dos que se cruzan nunca en el mismo y una que acaba deja el suyo; en otra fila la misma pareja guarda su orden; alto(d), el sitio de los carriles que pasan por ese día', async () => {
    const X = M._in; ok(typeof X.barras === 'function' && typeof X.carriles === 'function', 'sin M._in.barras o M._in.carriles');
    const sem = d0 => Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 11, d0 + i)).toISOString().slice(0, 10));
    const it = [{ id: 'a', f: '2026-12-09', u: '2026-12-12' }, { id: 'z', f: '2026-12-08', u: '2026-12-10' }, { id: 'o', f: '2026-12-08', u: '2026-12-10' }, { id: 'b', f: '2026-12-10', u: '2026-12-11' }, { id: 'c', f: '2026-12-13', u: '2026-12-15' }, { id: 'l', f: '2026-12-07', u: '2026-12-16' }];
    const B = X.barras([sem(7), sem(14)], it), de = (r, id) => B[r].l.find(p => p.id === id);
    igual(['l', 'o', 'z', 'a', 'b', 'c'].map(id => de(0, id).carril), [0, 1, 2, 3, 4, 1], 'los carriles de la primera semana (por el primer día, la más larga, el id; c reusa el de o)');
    igual(B[0].n, 5, 'cuántos carriles tiene la primera semana');
    igual([de(0, 'a').a, de(0, 'a').b, de(0, 'a').ci, de(0, 'a').cd, de(0, 'a').dias.join()], [2, 5, false, false, '2026-12-09,2026-12-10,2026-12-11,2026-12-12'], 'la pieza de una que empieza y acaba en la semana');
    igual([de(0, 'c').dias.join(), de(0, 'c').cd, de(1, 'c').dias.join(), de(1, 'c').ci, de(1, 'c').cd], ['2026-12-13', true, '2026-12-14,2026-12-15', true, false], 'la que cruza de semana: cortada donde sigue');
    igual([de(1, 'l').carril, de(1, 'c').carril], [0, 1], 'en la otra semana la misma pareja no guarda su orden');
    igual(['2026-12-07', '2026-12-10', '2026-12-12', '2026-12-13'].map(B[0].alto), [1, 5, 4, 2], 'alto(d): el sitio de los carriles que pasan por cada día');
    igual(B[1].alto('2026-12-20'), 0, 'un día sin barras guarda sitio');
    const V = X.barras([sem(7)], it, d => d >= '2026-12-09');
    igual([V[0].l.find(p => p.id === 'o').dias.join(), V[0].l.find(p => p.id === 'o').ci, V[0].l.find(p => p.id === 'l').a], ['2026-12-09,2026-12-10', true, 2], 'solo en los días que valen, cortada donde empieza antes');
  });

  prueba('HE2', 'Semana (D-632, D-633): lo de varios días, una barra de su primer día a su último en su carril, sin tapar nada; cada día guarda el sitio de los carriles que pasan por él (un día sin barras, ninguno) y lo de un día va debajo; la casilla al principio marca la tarea entera; una sesión, con su hora al principio; «hoy» es la columna, no la barra', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    try {
      await hasta(() => M.personal && M.sesiones && M.sesiones._test, 8000, 'personal.js y sesiones.js');
      const b = await heTarea('Ordenar HE2', '2026-11-09', '2026-11-11', { cliente: '' }), a = await heTarea('Editar HE2', '2026-11-10', '2026-11-13');
      const s = await M.sesiones._test.crear({ txt: 'Rodaje HE2', clase: 'foto', fecha: '2026-11-11', hora: '10:00', fin: { fecha: '2026-11-12' }, clientes: [CLIENTE] });
      const u = await heTarea('Llamar HE2', '2026-11-12'), w = await heTarea('Domingo HE2', '2026-11-15');
      await taAbrir({ vista: 'semana', tsem: 0 });
      const bar = id => q(`.pp-sem > .pp-fi.pp-fb[data-tid="${id}"]`), cel = d => q(`.pp-sd[data-day="${d}"]`);
      await hasta(() => bar(a.id), 3000, 'la barra');
      igual([b, a, s].map(x => heDias(`.pp-fi[data-tid="${x.id}"]`)), [['2026-11-09,2026-11-10,2026-11-11'], ['2026-11-10,2026-11-11,2026-11-12,2026-11-13'], ['2026-11-11,2026-11-12']], 'una barra por cada una, con sus días');
      igual([b, a, s].map(x => heCarril(bar(x.id))), ['0', '1', '2'], 'sus carriles');
      ok(Math.abs(heCaja(bar(a.id)).left - heCaja(cel('2026-11-10')).left) < 3 && Math.abs(heCaja(bar(a.id)).right - heCaja(cel('2026-11-13')).right) < 3, 'la barra no va de su primer día a su último');
      ok([b, a, s].every(x => heEnSuHueco(bar(x.id), cel, '.pp-car')), 'una barra fuera del hueco de sus días (se monta sobre lo de debajo)');
      igual(['2026-11-09', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15'].map(d => { const c = cel(d).querySelector('.pp-car'); return c ? c.style.getPropertyValue('--pn') : '0'; }), ['1', '3', '2', '0', '0'], 'el sitio que guarda cada día');
      const fu = cel('2026-11-12').querySelector(`.pp-fi[data-tid="${u.id}"]`), fw = cel('2026-11-15').querySelector(`.pp-fi[data-tid="${w.id}"]`);
      ok(fu && heCaja(fu).top >= heCaja(bar(s.id)).bottom, 'lo de un día no va debajo de las barras');
      ok(fw && heCaja(fw).top - heCaja(cel('2026-11-15').querySelector('.pp-sh')).bottom < 10, 'un día sin barras guarda sitio arriba');
      const hs = bar(s.id).querySelector('.pp-tt em'); ok(bar(a.id).querySelector('.pp-ck') && hs && hs.textContent === '10:00', 'la casilla o la hora, no al principio');
      ok(cel('2026-11-12').classList.contains('hoy') && !bar(a.id).classList.contains('pp-mk-hoy'), '«hoy»: la columna, no la barra');
      bar(a.id).querySelector('.pp-ck').click();
      await hasta(async () => (await caRec(a.id)).hecha && bar(a.id) && bar(a.id).classList.contains('hecha'), 3000, 'la casilla no marcó la tarea entera');
      igual(heDias(`.pp-fi[data-tid="${a.id}"]`), ['2026-11-10,2026-11-11,2026-11-12,2026-11-13'], 'hecha, no sigue siendo una barra');
      await M.personal.deshacer(); await hasta(async () => !(await caRec(a.id)).hecha, 3000, '⌘Z no la desmarcó');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('HE3', 'Semana a 720 px o menos (D-634): cada fila de cuatro días es una semana para las barras: la que cruza de fila se corta en cuadrado y sigue en la otra, en su carril de esa fila; al ensanchar vuelve a ser una, sin recargar', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      await hasta(() => M.personal, 8000, 'personal.js');
      const b = await heTarea('Ordenar HE3', '2026-11-09', '2026-11-11'), a = await heTarea('Editar HE3', '2026-11-10', '2026-11-13');
      await taAbrir({ vista: 'semana', tsem: 0 });
      await hasta(() => heDias(`.pp-fi[data-tid="${a.id}"]`).length === 1, 3000, 'una barra a lo ancho');
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha');
      await hasta(() => heDias(`.pp-fi[data-tid="${a.id}"]`).length === 2, 3000, 'al estrechar, sin cortarse en dos filas (sin recargar)');
      const pz = qa(`.pp-fi[data-tid="${a.id}"]`);
      igual(pz.map(p => [p.dataset.dias, p.style.gridRow.split(' ')[0], p.classList.contains('sigue-i'), p.classList.contains('sigue-d'), heCarril(p)]), [['2026-11-10,2026-11-11,2026-11-12', '1', false, true, '1'], ['2026-11-13', '2', true, false, '0']], 'sus dos piezas: fila, cortes y carril');
      ok(heCaja(pz[1]).left <= heCaja(q('.pp-sd[data-day="2026-11-13"]')).left + 1 && heCaja(pz[1]).top > heCaja(pz[0]).bottom, 'la segunda pieza no va al principio de la otra fila');
      ok(heEnSuHueco(pz[0], d => q(`.pp-sd[data-day="${d}"]`), '.pp-car') && heEnSuHueco(pz[1], d => q(`.pp-sd[data-day="${d}"]`), '.pp-car'), 'una pieza fuera del hueco de sus días');
      ok(q(`.pp-fi[data-tid="${b.id}"]`) && heCarril(q(`.pp-fi[data-tid="${b.id}"]`)) === '0', 'la que empieza antes, no en el primer carril');
      fr.style.width = w0; await hasta(() => W.innerWidth > 720, 3000, 'la ventana ancha');
      await hasta(() => heDias(`.pp-fi[data-tid="${a.id}"]`).length === 1, 3000, 'al ensanchar no vuelve a ser una');
    } finally { fr.style.width = w0; paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('HE4', 'Mes (D-634): sin casilla, dos carriles como mucho; lo de un día va en la fila que sus barras le dejan libre (también encima de una barra del segundo carril); la barra que no cabe y lo que pasa de dos cosas en un día van en «N más» de cada uno de sus días; la ventana del día lista todo, también las barras que pasan por él', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    try {
      await hasta(() => M.personal && M.diaVentana, 8000, 'personal.js y la ventana del día');
      const x1 = await heTarea('Uno HE4', '2026-11-09', '2026-11-12'), x2 = await heTarea('Dos HE4', '2026-11-10', '2026-11-13'), x3 = await heTarea('Tres HE4', '2026-11-11', '2026-11-12');
      const y = await heTarea('Suelta HE4', '2026-11-11'), z = await heTarea('Lunes HE4', '2026-11-09'), t13 = await heTarea('Trece HE4', '2026-11-13');
      await taAbrir({ vista: 'mes', tmes: 0 });
      const dia = d => q(`.pp-md[data-day="${d}"]`), mas = d => (dia(d).querySelector('.pp-mm') || { textContent: '' }).textContent.trim();
      await hasta(() => q(`.pp-mgrid > .pp-mt.pp-mb[data-tid="${x1.id}"]`), 3000, 'las barras del Mes');
      igual([x1, x2, x3].map(x => heDias(`.pp-mt[data-tid="${x.id}"]`)), [['2026-11-09,2026-11-10,2026-11-11,2026-11-12'], ['2026-11-10,2026-11-11,2026-11-12,2026-11-13'], []], 'dos carriles: la tercera no se dibuja');
      ok(!q(`.pp-mt.pp-mb .pp-ck`), 'el Mes con casilla');
      igual(['2026-11-09', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14'].map(mas), ['', '2 más', '1 más', '', ''], '«N más» de cada día');
      ok(dia('2026-11-09').querySelector(`.pp-mt[data-tid="${z.id}"]`), 'un día con una barra no enseña lo suyo en el sitio que le queda');
      ok(heEnSuHueco(q(`.pp-mt[data-tid="${x1.id}"]`), dia, '.pp-mcar') && heEnSuHueco(q(`.pp-mt[data-tid="${x2.id}"]`), dia, '.pp-mcar'), 'una barra fuera del hueco de sus días');
      const f13 = dia('2026-11-13').querySelector(`.pp-mt[data-tid="${t13.id}"]`), b2 = q(`.pp-mgrid > .pp-mt[data-tid="${x2.id}"]`);
      ok(f13 && heCaja(f13).bottom <= heCaja(b2).top + 1 && heCaja(f13).top >= heCaja(dia('2026-11-13').querySelector('.pp-mn')).bottom, 'lo de un día no va en la fila que deja libre la barra del segundo carril');
      heClic(dia('2026-11-11')); await hasta(() => dvVentana(), 2000, 'la ventana del día');
      const f = dvFilas().join(' | '); ok(['Uno HE4', 'Dos HE4', 'Tres HE4', 'Suelta HE4'].every(t => f.includes(t)) && /4 cosas/.test(q('.dv .dv-cab span').textContent), 'la ventana no lo lista todo: ' + f);
      dvTecla('Escape'); await espera(250);
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('HE5', 'El calendario del tablero (D-632, D-633): una barra por lo que se ve de cada una, cortada en cuadrado donde la corta la semana o lo que se ve (una que empezó antes de lo que se ve, cortada al principio); apagada si cae entera en otro mes del tablero; cada día guarda el sitio de las barras que pasan por él y lo de un día va debajo; la ventana del día la lista en cada uno de sus días; un clic la abre; «Vista cliente», un chip cada día, como antes', async () => {
    await limpiar(); relojEn('2026-11-12T10:00:00+01:00');
    try {
      const r = await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, months: 2, slots: [pub(1), pub(2, 'Foto', 5, DIC)], force: true }); ok(r && r.key, 'no se abrió el tablero de dos meses');
      await hasta(() => M.personal && M.sesiones && M.sesiones._test && M.calendario && M.diaVentana, 8000, 'los módulos'); await caCal();
      const t1 = await heTarea('Cruza HE5', '2026-11-27', '2026-12-02'), t2 = await heTarea('Diciembre HE5', '2026-12-02', '2026-12-04');
      const s = await M.sesiones._test.crear({ txt: 'Sesión HE5', clase: 'foto', fecha: '2026-10-30', fin: { fecha: '2026-11-03' }, clientes: [CLIENTE] });
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      const dia = d => q(`.side > .cal .cday[data-day="${d}"]`), pz = sel => qa(`.side > .cal .cgrid > .chip.cbar${sel}`);
      await hasta(() => pz(`[data-tk="${t2.id}"]`).length && pz(`[data-ses="${s.id}"]`).length, 4000, 'las barras del calendario');
      const de = sel => pz(sel).map(p => [p.dataset.dias, p.classList.contains('sigue-i'), p.classList.contains('sigue-d'), p.classList.contains('cb-otro')]);
      igual(de(`[data-tk="${t1.id}"]`), [['2026-11-27,2026-11-28,2026-11-29', false, true, false], ['2026-11-30,2026-12-01,2026-12-02', true, false, false]], 'la que cruza de semana y de mes');
      igual(de(`[data-tk="${t2.id}"]`), [['2026-12-02,2026-12-03,2026-12-04', false, false, true]], 'la que cae entera en diciembre (apagada en noviembre)');
      igual(de(`[data-ses="${s.id}"]`), [['2026-11-01', true, true, false], ['2026-11-02,2026-11-03', true, false, false]], 'la que empezó antes de lo que se ve');
      igual(pz(`[data-tk="${t2.id}"]`).map(heCarril), ['1'], 'la de diciembre, bajo la que ya estaba');
      ok(W.getComputedStyle(pz(`[data-tk="${t2.id}"]`)[0]).backgroundColor !== W.getComputedStyle(pz(`[data-tk="${t1.id}"]`)[1]).backgroundColor, 'la de otro mes no va apagada');
      ok(pz('').every(p => heEnSuHueco(p, dia, '.ccar')), 'una barra fuera del hueco de sus días');
      ok(!dia('2026-11-10').querySelector('.ccar') && dia('2026-12-02').querySelector('.ccar').style.getPropertyValue('--cn') === '2', 'el sitio que guarda cada día');
      const p3 = dia('2026-11-03').querySelector('.chip[data-slot]'); ok(p3 && heCaja(p3).top >= heCaja(pz(`[data-ses="${s.id}"]`)[1]).bottom, 'la publicación no va debajo de la barra');
      ok(!qa('.side > .cal .cday .chip[data-tk], .side > .cal .cday .chip[data-ses]').length, 'lo de varios días sigue también como chip de un día');
      heClic(dia('2026-11-28')); await hasta(() => dvVentana(), 2000, 'la ventana del día');
      ok(dvFilas().some(f => /Cruza HE5/.test(f)), 'la ventana de un día de en medio no la lista: ' + dvFilas().join(' | '));
      dvTecla('Escape'); await espera(250);
      pz(`[data-tk="${t1.id}"]`)[1].click(); await hasta(() => q('.pp-ov .pp-card'), 3000, 'un clic en la barra no abre la tarea');
      M.personal._p.cerrarCard(true); await espera(120);
      q('.clientToggle').click(); await espera(200);
      ok(!q('.side > .cal .cbar') && qa(`.side > .cal .cday .chip[data-ses="${s.id}"]`).length >= 2, 'en «Vista cliente» no sale un chip cada día');
      { const hv = q('.side > .cal .cday.today'); ok(hv && W.getComputedStyle(hv, '::after').content === 'none' && W.getComputedStyle(hv).boxShadow !== 'none', 'en «Vista cliente» el marco de hoy no es el de antes (lleva el de encima de las barras)'); }
      q('.clientToggle').click(); await espera(150);
    } finally { if (M._in.root().classList.contains('client')) q('.clientToggle').click(); M.personal._p.cerrarCard(true); relojVuelve(); await sinTareas(); }
  });

  prueba('HE6', 'Los calendarios de «Solo contenido» y de un esporádico (D-632): sus sesiones y tareas de varios días, una barra cortada por la semana; la «Vista cliente» del esporádico, un chip cada día, como antes', async () => {
    await tableroContenido(); relojEn('2026-11-10T10:00:00+01:00');
    try {
      q('.side > .cal .cmes').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true })); await espera(80);
      await hasta(() => M.personal && M.sesiones && M.sesiones._test, 8000, 'personal.js y sesiones.js');
      const ss = await M.sesiones._test.crear({ txt: 'Catálogo HE6', clase: 'foto', fecha: '2026-11-16', fin: { fecha: '2026-11-18' }, clientes: [CLIENTE] });
      const tk = await heTarea('Entrega HE6', '2026-11-22', '2026-11-24');
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      await hasta(() => q(`.side > .cal .cbar[data-tk="${tk.id}"]`), 4000, 'las barras de «Solo contenido»');
      igual([heDias(`.side > .cal .chip[data-ses="${ss.id}"]`), heDias(`.side > .cal .chip[data-tk="${tk.id}"]`)], [['2026-11-16,2026-11-17,2026-11-18'], ['2026-11-22', '2026-11-23,2026-11-24']], '«Solo contenido»: sus barras');
      ok(qa('.side > .cal .cbar').every(p => heEnSuHueco(p, d => q(`.side > .cal .cday[data-day="${d}"]`), '.ccar')), '«Solo contenido»: una barra fuera de su hueco');
      // un esporádico
      const P = M.personal._p, now = new Date(M._in.ahora()).toISOString(), e = { id: 'eshe6', tipo: 'esporadico', txt: 'Villa HE6', creada: now, at: now };
      await paginaAbierta(); await P.hacer([{ id: e.id, despues: e }]);
      const bo = await M.sesiones._test.crear({ txt: 'Boda HE6', clase: 'foto', fecha: '2026-11-18', hora: '12:00', fin: { fecha: '2026-11-19' }, clientes: [e.id] });
      await epAbre(e.id);
      const sel = `.pp-ep .cal .chip[data-ses="${bo.id}"]`;
      await hasta(() => q(sel), 4000, 'la sesión en su calendario');
      igual(qa(sel).map(p => p.classList.contains('cbar') && p.dataset.dias), ['2026-11-18,2026-11-19'], 'el esporádico: su barra');
      ok(/12:00/.test(q(sel).textContent), 'su hora, al principio');
      const vc = q('[data-pp="ep-vc"]'); ok(vc, 'sin su «Vista cliente»'); vc.click();
      await hasta(() => qa(`.pp-ep .cal .cday .chip[data-ses="${bo.id}"]`).length === 2, 3000, 'su «Vista cliente», un chip cada día');
      ok(!q('.pp-ep .cal .cbar'), 'su «Vista cliente» con barras');
      { const hv = q('.pp-ep .cal .cday.today'); ok(!hv || W.getComputedStyle(hv, '::after').content === 'none', 'en su «Vista cliente» el marco de hoy lleva el de encima de las barras'); }
      const vc2 = q('[data-pp="ep-vc"]'); if (vc2 && vc2.checked) vc2.click();
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('HE7', 'Arrastrar una barra (D-635): cogida por cualquiera de sus días, el día bajo el puntero la lleva entera; su fantasma va con el puntero; mientras se arrastra se apagan todas sus piezas; ⌘Z la devuelve en un paso; Esc lo cancela sin dejar nada a medias. En Mes y en el calendario del tablero', async () => {
    await tablero([pub(1, 'Foto', 20)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    try {
      await hasta(() => M.personal && M.calendario, 8000, 'personal.js y calendario.js');
      const a = await heTarea('Mover HE7', '2026-11-13', '2026-11-17');
      // Semana: el fantasma va con el puntero (fijo, por encima del sitio de la barra); Esc lo cancela
      await taAbrir({ vista: 'semana', tsem: 0 });
      const fb = await hasta(() => q(`.pp-sem > .pp-fb[data-tid="${a.id}"]`), 3000, 'su barra en la Semana'), rb = heCaja(fb), rs = heCaja(q('.pp-sd[data-day="2026-11-10"]'));
      puntero('pointerdown', fb, rb.left + 10, rb.top + 10); puntero('pointermove', D, rb.left - 40, rb.top + 30); puntero('pointermove', D, rs.left + rs.width / 2, rs.top + 40);
      const g = q('.cghost'), gs = g && W.getComputedStyle(g), gr = g && heCaja(g);
      ok(g && gs.position === 'fixed' && Math.abs(gr.top - (rs.top + 30)) < 12, 'el fantasma no va con el puntero: ' + (g ? gs.position + ' ' + Math.round(gr.top) + ' frente a ' + Math.round(rs.top + 30) : 'sin fantasma'));
      tecla('Escape'); puntero('pointerup', D, rs.left + rs.width / 2, rs.top + 40); await espera(200);
      igual((await caRec(a.id)).fecha, '2026-11-13', 'Esc no canceló el arrastre de la Semana');
      // Mes: cogida por su tercer día (el 15), al 25: del 23 al 27
      await taAbrir({ vista: 'mes', tmes: 0 });
      await caArrastra(`.pp-mgrid > .pp-mt[data-tid="${a.id}"]`, '.pp-md[data-day="2026-11-25"]', { coger: '.pp-md[data-day="2026-11-15"]' });
      let r = await caRec(a.id); igual([r.fecha, r.fin && r.fin.fecha], ['2026-11-23', '2026-11-27'], 'Mes: no se movió entera por el día cogido');
      ppTecla('z', { metaKey: true }); await hasta(async () => (await caRec(a.id)).fecha === '2026-11-13', 3000, 'Mes: ⌘Z no la devolvió');
      paginaCerrada(); M._in.render(); await caCal(); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      // el tablero: sus dos piezas (13–15 y 16–17) se apagan las dos mientras se arrastra; Esc lo cancela
      const pz = () => qa(`.side > .cal .cgrid > .chip.cbar[data-tk="${a.id}"]`);
      await hasta(() => pz().length === 2, 4000, 'sus dos piezas');
      const p2 = pz()[1], rp = heCaja(p2), d = q('.side > .cal .cday[data-day="2026-11-24"]'), rd = heCaja(d);
      puntero('pointerdown', p2, rp.left + 4, rp.top + 4); puntero('pointermove', D, (rp.left + rd.left) / 2, (rp.top + rd.top) / 2); puntero('pointermove', D, rd.left + rd.width / 2, rd.top + rd.height / 2);
      ok(pz().every(p => p.classList.contains('cmoving')), 'no se apagan todas sus piezas');
      tecla('Escape'); puntero('pointerup', D, rd.left + rd.width / 2, rd.top + rd.height / 2); await espera(200);
      ok(!q('.cghost') && !q('.side > .cal .cmoving') && !q('#mesa.calmv'), 'Esc dejó el arrastre a medias');
      igual((await caRec(a.id)).fecha, '2026-11-13', 'Esc no lo canceló');
      // cogida por el 16 (su segunda pieza), al 24: del 21 al 25
      await caArrastra(`.side > .cal .chip[data-tk="${a.id}"][data-dias*="2026-11-16"]`, '.side > .cal .cday[data-day="2026-11-24"]', { coger: '.side > .cal .cday[data-day="2026-11-16"]' });
      r = await caRec(a.id); igual([r.fecha, r.fin && r.fin.fecha], ['2026-11-21', '2026-11-25'], 'el tablero: no se movió entera por el día cogido');
      tecla('z', { meta: true }); await hasta(async () => (await caRec(a.id)).fecha === '2026-11-13', 3000, 'el tablero: ⌘Z no la devolvió');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('HE8', 'Una ventana que mira (D-542, D-559) con barras: arrastrar una no empieza (sin fantasma, nada cambia, el aviso de siempre); con el modo apagado sí', async () => {
    await tablero([pub(1, 'Foto', 20)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    try {
      await hasta(() => M.personal && M.calendario, 8000, 'personal.js y calendario.js');
      const a = await heTarea('Mirar HE8', '2026-11-13', '2026-11-14'); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas')); await caCal();
      const bar = () => q(`.side > .cal .chip.cbar[data-tk="${a.id}"]`);
      await hasta(() => bar(), 4000, 'la barra');
      vaOn(); vaSinAviso();
      vaArrastre(bar(), q('.side > .cal .cday[data-day="2026-11-24"]')); await espera(200);
      ok(vaAviso(), 'sin aviso'); ok(vaQuieto(), 'un arrastre a medias');
      igual((await caRec(a.id)).fecha, '2026-11-13', 'mirando, la barra se movió');
      vaOff(); await espera(100); await hasta(() => bar(), 3000, 'la barra otra vez');
      vaArrastre(bar(), q('.side > .cal .cday[data-day="2026-11-24"]')); await espera(250);
      ok((await caRec(a.id)).fecha !== '2026-11-13', 'apagado, no se movió');
    } finally { vaOff(); relojVuelve(); await sinTareas(); }
  });
  prueba('HE9', 'Arreglos de la revisión (D-632 a D-634): la casilla de una barra en su primera pieza que se ve, también si empezó antes de la semana (y marca la tarea entera), y en el calendario del tablero su círculo; el texto de una pieza cortada empieza donde el de las fichas de su día; las iniciales del cliente, junto al nombre; el marco de hoy, por encima de las barras que lo cruzan', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    try {
      await hasta(() => M.personal && M.calendario, 8000, 'personal.js y calendario.js');
      const v = await heTarea('Desde antes HE9', '2026-11-06', '2026-11-10'), x = await heTarea('Cruza HE9', '2026-11-10', '2026-11-13'), u = await heTarea('Suelta HE9', '2026-11-09');
      const o = await heTarea('Octubre HE9', '2026-10-29', '2026-11-03');
      await taAbrir({ vista: 'semana', tsem: 0 });
      const bar = id => q(`.pp-sem > .pp-fb[data-tid="${id}"]`), cel = d => q(`.pp-sd[data-day="${d}"]`);
      await hasta(() => bar(v.id) && bar(x.id), 3000, 'las barras');
      ok(bar(v.id).classList.contains('sigue-i') && bar(v.id).querySelector('.pp-ck'), 'la que empezó antes de la semana, sin casilla en su primera pieza que se ve');
      { const ck = heCaja(bar(v.id).querySelector('.pp-ck')), pz = heCaja(bar(v.id)), cu = heCaja(cel('2026-11-09').querySelector(`.pp-fi[data-tid="${u.id}"] .pp-ck`)), fu = heCaja(cel('2026-11-09').querySelector(`.pp-fi[data-tid="${u.id}"]`)); ok(Math.abs((pz.right - ck.right) - (fu.right - cu.right)) < 1.5, 'la casilla de la pieza cortada no va donde la de las fichas de su día'); }   // al día a propósito (D-938): a la derecha, sobre su cliente
      const avx = bar(x.id).querySelector('.pp-ava'), tx = bar(x.id).querySelector('.pp-tt');
      ok(avx && Math.abs(heCaja(bar(x.id)).right - heCaja(avx).right - 9) < 2 && heCaja(tx).right <= heCaja(avx).left, 'las iniciales no van al final de la barra');   // al día a propósito (D-938), como en las fichas
      { const n = e => W.getComputedStyle(e.querySelector('.pp-sh b')).color; ok(n(cel('2026-11-12')) !== n(cel('2026-11-13')), 'hoy no se distingue'); }   // al día a propósito (D-938): su número, en el acento, sin marco
      bar(v.id).querySelector('.pp-ck').click();
      await hasta(async () => (await caRec(v.id)).hecha, 3000, 'la casilla de la pieza cortada no marca la tarea');
      await M.personal.deshacer(); await hasta(async () => !(await caRec(v.id)).hecha, 3000, '⌘Z no la desmarcó');
      // Mes: no checkbox, also on the first piece seen
      await M.personal.set({ vista: 'mes', tmes: 0 }); await M.personal.render(); await espera(60);
      ok(!q('.pp-mgrid > .pp-mb .pp-ck'), 'el Mes con casilla');
      // the board: the circle on the first piece seen; the cut piece's text where a chip's
      paginaCerrada(); M._in.render(); await caCal(); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      const pz = id => qa(`.side > .cal .cgrid > .chip.cbar[data-tk="${id}"]`), dia = d => q(`.side > .cal .cday[data-day="${d}"]`);
      await hasta(() => pz(o.id).length === 2 && pz(v.id).length === 2, 4000, 'las barras del tablero');
      igual(pz(o.id).map(p => [p.dataset.dias, !!p.querySelector('svg.cses')]), [['2026-11-01', true], ['2026-11-02,2026-11-03', false]], 'el círculo, solo en la primera pieza que se ve');
      igual(pz(v.id).map(p => !!p.querySelector('svg.cses')), [true, false], 'el círculo de una que empieza en lo que se ve');
      const dx = heCaja(pz(o.id)[1].querySelector('.cn')).left - heCaja(dia('2026-11-02')).left;
      ok(Math.abs(dx - 9) < 1.5, 'el texto de la pieza cortada no empieza donde el de un chip de su día: ' + dx);
      ok(W.getComputedStyle(dia('2026-11-12'), '::after').zIndex === '1', 'el marco de hoy del tablero no va por encima de las barras');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });
  prueba('HE10', 'Arreglos de la segunda ronda (D-632 a D-634): en Mes, la miniatura en la primera pieza que se dibuja (también si la primera que se ve iba en un tercer carril); con algo abierto que retiene el redibujo (el calendario de una fecha), cruzar los 720 px corta las barras en cuanto se cierra; soltar sobre hoy enseña su aro y no el marco de hoy; el degradado de abajo del calendario, por encima del marco de hoy', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
    const fr = $('mesa'), w0 = fr.style.width, C0 = M.controles && M.controles.abierto;
    try {
      await hasta(() => M.personal && M.calendario && M.controles, 8000, 'personal.js, calendario.js y controles.js');
      // Mes: the third starts later, in a third lane that week (not drawn), and goes on the next, in the first
      const a = await heTarea('Larga HE10', '2026-11-09', '2026-11-12'), b = await heTarea('Corta HE10', '2026-11-09', '2026-11-11'), c = await heTarea('Con foto HE10', '2026-11-10', '2026-11-17');
      const g = await M.personal._test.rebajar(await foto('he10.jpg', 400, 300));
      await M.personal._p.cambiar(c.id, x => { x.fotos = [g]; return x; });
      await taAbrir({ vista: 'mes', tmes: 0 });
      await hasta(() => q(`.pp-mgrid > .pp-mb[data-tid="${c.id}"]`), 3000, 'su barra de la semana siguiente');
      igual(heDias(`.pp-mgrid > .pp-mb[data-tid="${c.id}"]`), ['2026-11-16,2026-11-17'], 'solo se dibuja su pieza de la semana siguiente');
      ok(q(`.pp-mgrid > .pp-mb[data-tid="${c.id}"] img`), 'la primera pieza que se dibuja, sin su miniatura');
      ok(q(`.pp-mgrid > .pp-mb[data-tid="${a.id}"]`) && q(`.pp-mgrid > .pp-mb[data-tid="${b.id}"]`), 'las otras dos, sin dibujar');
      // Semana: across 720 px with a date's calendar open over the page, the bars cut when it closes («Con foto», 10–15 this week, crosses the row of four)
      await M.personal.set({ vista: 'semana', tsem: 0 }); await M.personal.render(); await espera(60);
      await hasta(() => heDias(`.pp-sem > .pp-fb[data-tid="${c.id}"]`).length === 1, 3000, 'una barra a lo ancho');
      M.controles.abierto = () => ({ de: q('.pp-tareas') });   // what the calendar of a date says while it is open over the page
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); await espera(150);   // desde D-938, filas de cuatro a 900 o menos
      igual(heDias(`.pp-sem > .pp-fb[data-tid="${c.id}"]`).length, 1, 'con el calendario abierto, se redibujó (lo cerraría)');
      M.controles.abierto = C0;
      await hasta(() => heDias(`.pp-sem > .pp-fb[data-tid="${c.id}"]`).length === 2, 2000, 'al cerrarse, las barras no se cortan por las filas de cuatro');
      fr.style.width = w0; await hasta(() => W.innerWidth > 720, 3000, 'la ventana ancha'); await hasta(() => heDias(`.pp-sem > .pp-fb[data-tid="${c.id}"]`).length === 1, 3000, 'al ensanchar');
      // letting go on today: its own ring
      const hoyS = q('.pp-sd[data-day="2026-11-12"]'); hoyS.classList.add('pp-dropd');
      ok(/inset/.test(W.getComputedStyle(hoyS).boxShadow), 'soltando sobre hoy, sin su aro');
      hoyS.classList.remove('pp-dropd');
      // the board: the same on its calendar, and its fade over today's ring
      paginaCerrada(); M._in.render(); await caCal();
      const hoyC = await hasta(() => q('.side > .cal .cday.today'), 3000, 'hoy en el calendario del tablero');
      for (const k of ['cover', 'cno']) { hoyC.classList.add(k); igual(W.getComputedStyle(hoyC, '::after').display, 'none', `soltando sobre hoy (${k}), el marco de hoy encima`); hoyC.classList.remove(k); }
      ok(W.getComputedStyle(hoyC, '::after').display !== 'none', 'sin soltar, hoy sin su marco');
      igual(W.getComputedStyle(q('.side > .cal .calbody'), '::after').zIndex, '2', 'el degradado de abajo, por debajo del marco de hoy');
    } finally { if (M.controles) M.controles.abierto = C0; fr.style.width = w0; paginaCerrada(); relojVuelve(); await sinTareas(); }
  });
  // ---- /mesa-80 · lote 5 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
