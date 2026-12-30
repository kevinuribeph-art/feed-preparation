'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- mesa-70 · lote 1 ----
  const gaHueco = (side, el) => side.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom;   // what is left empty under it
  const gaParte = () => { const t = q('.main .side > .tray'), c = q('.main .side > .cal'); return altoDe(c) / (altoDe(c) + altoDe(t)); };   // the calendar's share
  async function gaColumna(rep, fn) {               // as columna(), with the separator where the test puts it; leaves everything as it was
    const antes = LS_COL.map(k => W.localStorage.getItem(k));
    try {
      W.localStorage.setItem('mesa-cal-plegado', '0'); W.localStorage.removeItem('mesa-bandeja-plegada'); W.localStorage.setItem('mesa-columna-reparto', String(rep));
      await tablero([pub(1), pub(2)]);
      ok(!W.matchMedia('(max-width:720px)').matches, 'la mesa de prueba es estrecha');
      await hasta(() => { const c = q('.main .side > .cal'); return c && !c.hidden && c.querySelector('.cgrid'); }, 3000, 'el calendario');
      await espera(60);
      await fn();
    } finally {
      const c = q('.clientToggle'); if (c && c.checked) { c.checked = false; c.dispatchEvent(new W.Event('change', { bubbles: true })); }
      LS_COL.forEach((k, i) => { if (antes[i] == null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, antes[i]); });
      M._in.render();
    }
  }
  prueba('GA1', 'Con uno de los dos plegado, el otro llega al fondo de la columna esté donde esté el separador (al 30 % y al 70 %), también en «Vista cliente» (la bandeja oculta); al abrirlo vuelve el reparto que tenía (D-571; completa D-148 y D-516)', async () => {
    for (const rep of [0.3, 0.7]) {
      await gaColumna(rep, async () => {
        const p0 = gaParte(); ok(Math.abs(p0 - rep) < 0.08, `el separador no está al ${rep * 100} %: ${p0.toFixed(2)}`);
        q('.main .side > .tray .trayhead > .tfold').click(); await espera(750);
        ok(q('.main .side > .tray.fold'), `${rep}: la bandeja no se plegó`);
        let h = gaHueco(q('.main .side'), q('.main .side > .cal')); ok(h < 2, `${rep}: con la bandeja plegada quedan ${Math.round(h)} px vacíos bajo el calendario`);
        const sem = jaFilas(q('.main .side > .cal .cgrid')).slice(1, -1); ok(sem.every(x => x > 58), `${rep}: las semanas se quedan en su mínimo: ${sem.join(' ')}`);
        q('.main .side > .tray .trayhead > .tfold').click(); await espera(750);
        igual(W.localStorage.getItem('mesa-columna-reparto'), String(rep), `${rep}: el reparto guardado cambió al plegar la bandeja`);
        ok(Math.abs(gaParte() - p0) < 0.02, `${rep}: al abrir la bandeja no vuelve el reparto: ${gaParte().toFixed(2)} (era ${p0.toFixed(2)})`);
        q('.main .side > .cal [data-cal="fold"]').click(); await espera(750);
        ok(q('.main .side > .cal.fold'), `${rep}: el calendario no se plegó`);
        h = gaHueco(q('.main .side'), q('.main .side > .cal')); ok(h < 2, `${rep}: con el calendario plegado quedan ${Math.round(h)} px vacíos bajo la bandeja y su barra`);   // the folded calendar's bar goes under the tray
        ok(Math.abs(q('.main .side > .tray').getBoundingClientRect().bottom - q('.main .side > .cal').getBoundingClientRect().top) < 2, `${rep}: la bandeja no llega a la barra del calendario`);
        q('.main .side > .cal [data-cal="fold"]').click(); await espera(750);
        ok(Math.abs(gaParte() - p0) < 0.02, `${rep}: al abrir el calendario no vuelve el reparto: ${gaParte().toFixed(2)} (era ${p0.toFixed(2)})`);
        const t = q('.clientToggle'); t.checked = true; t.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(400);
        const cal = q('.main .side > .cal'); ok(cal && visto(cal), `${rep}: sin calendario en «Vista cliente»`);
        h = gaHueco(q('.main .side'), cal); ok(h < 2, `${rep}: en «Vista cliente» quedan ${Math.round(h)} px vacíos bajo el calendario`);
      });
    }
  });
  prueba('GA6', 'Al abrir la bandeja con el separador al 30 % o el calendario al 70 %, el que se abre crece desde donde estaba (también bajo su mínimo, D-148), el otro sigue llenando la columna en cada fotograma y al acabar nada salta (D-571, revisiones del lote 1)', async () => {
    const side = () => q('.main .side'), tr = () => q('.main .side > .tray'), ca = () => q('.main .side > .cal');
    const mide = t => ({ t, fondo: side().getBoundingClientRect().bottom - ca().getBoundingClientRect().bottom, borde: tr().getBoundingClientRect().bottom, anim: !!q('.main .side > .tray-anim, .main .side > .cal-anim') });
    const muestras = async ms => { const l = [], t0 = W.performance.now(); while (W.performance.now() - t0 < ms) { await new Promise(r => W.requestAnimationFrame(r)); l.push(mide(W.performance.now() - t0)); } return l; };
    for (const [rep, cual] of [[0.3, 'tray'], [0.7, 'cal']]) {
      await gaColumna(rep, async () => {
        const boton = () => cual === 'tray' ? q('.main .side > .tray .trayhead > .tfold') : q('.main .side > .cal [data-cal="fold"]');
        boton().click(); await espera(750); ok(q(`.main .side > .${cual}.fold`), `${rep}: no se plegó`);
        const b0 = tr().getBoundingClientRect().bottom;
        boton().click();
        const l = [mide(0), ...await muestras(900)];
        ok(!q(`.main .side > .${cual}.fold`), `${rep}: no se abrió`);
        const mal = l.findIndex(x => Math.abs(x.fondo) > 2); ok(mal < 0, `${rep}: al abrir queda ${mal < 0 ? 0 : Math.round(l[mal].fondo)} px vacío bajo el calendario en el fotograma ${mal}`);
        ok(Math.abs(l[0].borde - b0) < 12, `${rep}: en el primer fotograma el borde entre los dos salta ${Math.round(l[0].borde - b0)} px (el que se abre, de golpe a su mínimo)`);   // (12: the separator that appears)
        const k = l.findIndex((x, i) => i && l[i - 1].anim && !x.anim); ok(k > 0, `${rep}: la animación no acabó en 900 ms`);
        ok(Math.abs(l[k].borde - l[k - 1].borde) < 2, `${rep}: al acabar la animación el borde entre los dos salta ${Math.round(l[k].borde - l[k - 1].borde)} px`);
        ok(Math.abs(gaParte() - rep) < 0.08, `${rep}: al acabar no vuelve el reparto: ${gaParte().toFixed(2)}`);
      });
    }
  });
  prueba('GA2', 'Sin «Revisar» en la barra del mes (D-572): ni el botón ni su texto; «Feed / Historias» y «Vista cliente» siguen en su fila; MESA.revisar() responde como antes', async () => {
    await tablero([pub(1), pub(2)]);
    const bar = await hasta(() => { const b = q('.bar'); return b && b.querySelector('.hvsw') && b; }, 6000, 'la barra con «Feed / Historias»');
    ok(!bar.querySelector('[data-act="revisar"], .rvbtn') && !/Revisar/.test(bar.textContent), 'sigue «Revisar»: ' + bar.textContent);
    const sw = bar.querySelector('label.sw .clientToggle'); ok(sw && visto(sw), 'sin «Vista cliente»');
    const r = await M.revisar(); ok(r && r.ok === true && Array.isArray(r.puntos) && r.key === M.board().key, 'MESA.revisar(): ' + json(r));
  });
  async function gaHuecoVacio() {   // r1, a carousel with an empty photo hole: the review has a point that blocks
    await tablero([pub(1, 'Carrusel'), pub(2)]);
    await poner('r1', [await foto('ga-a.jpg'), await foto('ga-b.jpg')]);
    await abrirEditor('r1'); accion('sl-add'); compDe(ed().i).els.push(huecoEl('hx', 0.1, 0.1, 0.8, 0.8)); await aplicarEditor();
  }
  const gaAviso = () => hasta(() => qa('.toast').find(t => /^Revisión antes de programar: 1 punto bloquea\./.test(t.textContent)), 8000, 'el aviso de la revisión');
  prueba('GA3', 'Con una publicación abierta, la revisión de «programa» no la cierra: su aviso trae «Ver», que la ventana que mira deja pasar y abre la lista en su sitio, de lo de ahora (D-572)', async () => {
    try {
      await gaHuecoVacio();
      ok(q('.detail:not([hidden])[data-slot="r1"]'), 'tras «Aplicar» no quedó abierta la publicación');
      M.revisar.auto('programa', ['r1']);
      const t = await gaAviso(), b = t.querySelector('button');
      igual(b && b.textContent, 'Ver', 'el aviso sin «Ver»');
      ok(!/Pulsa/.test(t.textContent), 'el aviso aún dice «Pulsa…»: ' + t.textContent);
      ok(q('.detail:not([hidden])[data-slot="r1"]') && !q('.detail[data-dlg="revisar"]'), 'la revisión cerró la publicación abierta');
      igual(M._in.soloMira.clasificar(b), 'ver', '«Ver» no es «ver» para la ventana que mira');
      vaOn();
      const n = await vaEscrituras(async () => { vaClic(b); await hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 8000, 'la lista al pulsar «Ver»'); });
      vaNada(n, '«Ver»');
      const d = q('.detail:not([hidden])[data-dlg="revisar"]');
      ok(/1 punto bloquea/.test(d.textContent) && d.querySelector('[data-act="rv-ir"][data-slot="r1"]'), 'la lista no es la de esa publicación: ' + d.textContent.slice(0, 200));
      ok(!vaAviso(), 'la ventana que mira frenó «Ver»');
    } finally { vaOff(); M._in.closeDetail(); M.revisar._reset(); }
  });
  prueba('GA4', 'Con el editor abierto, «Ver» no pone la lista encima ni lo cierra: sale al cerrarlo (D-572)', async () => {
    try {
      await gaHuecoVacio();
      await abrirEditor('r1');
      M.revisar.auto('programa', ['r1']);
      (await gaAviso()).querySelector('button').click(); await espera(800);
      ok(M.libre.abierto() && !q('.detail:not([hidden])[data-dlg="revisar"]'), 'con el editor abierto, la lista salió o el editor se cerró');
      ok(qa('.toast').some(t => /^La lista sale al cerrar el editor\./.test(t.textContent)), '«Ver» no dice nada: ' + qa('.toast').map(t => t.textContent).join(' | '));   // every action ends in something seen (revisión funcional, M3)
      M.libre.cerrar();
      const d = await hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 4000, 'la lista al cerrar el editor');
      ok(d.querySelector('[data-act="rv-ir"][data-slot="r1"]'), 'la lista no es la de esa publicación');
    } finally { if (M.libre.abierto()) M.libre.cerrar(); M._in.closeDetail(); M.revisar._reset(); }
  });
  prueba('GA5', 'El número de «Personalizado» es un campo de la Mesa (D-573): sin las flechas del navegador, solo cifras, el alto, borde, radio, fondo y letra de «días» a su lado y su foco; ↑ y ↓ suben y bajan entre 1 y 999; vacío o fuera de límites no cambia lo que se guarda', async () => {
    await tablero([pub(1, 'Foto', 20)]); await sinTareas(); await M._test.avBorrarTodo();
    await hasta(() => M.avisosUI, 8000, 'avisos.js'); await hasta(() => M.sesiones && M.sesiones._test, 8000, 'sesiones.js');
    try {
      await hasta(() => M.personal._p.EXT && M.personal._p.EXT.sesion, 8000, 'la sesión en la página personal');   // sesiones.js registers itself, async
      await taSes('ss-ga5', { txt: 'Sesión GA5', fecha: '2026-11-25', hora: '10:00', clientes: [CLIENTE] });
      ok(await M.personal.abrirSesion('ss-ga5'), 'no se abrió la sesión');
      (await hasta(() => q('.av-fila[data-av-ref="tar|ss-ga5"]'), 3000, 'su chip')).click(); await hasta(() => q('.av-pop'), 2000, 'el globo');
      q('.av-pop [data-av-modo="propio"]').click(); q('.av-pop [data-av-op="pz"]').click();
      const n = await hasta(() => q('.av-pop [data-av-pz="n"]'), 2000, 'el número'), u = q('.av-pop [data-av-pz="u"] + .mx-sel');
      ok(u, 'sin el desplegable de la Mesa de «días»');
      igual([n.type, n.inputMode, n.value], ['text', 'numeric', '2'], 'el campo del número');
      const a = W.getComputedStyle(n), b = W.getComputedStyle(u), mira = x => [x.height, x.borderTopWidth, x.borderTopColor, x.borderTopLeftRadius, x.backgroundColor, x.fontSize, x.fontWeight, x.fontFamily, x.color];
      igual(mira(a), mira(b), 'no tiene la forma de «días»');
      cerca(n.getBoundingClientRect().top + n.getBoundingClientRect().height / 2, u.getBoundingClientRect().top + u.getBoundingClientRect().height / 2, 1, 'no está en la línea de «días»');
      n.value = '999'; ok(n.scrollWidth <= n.clientWidth + 1, '«999» no cabe');
      { const al = [...q('.av-pop .av-pz').querySelectorAll('span')].find(x => x.textContent === 'antes, a las'), hr = q('.av-pop .av-pz .mx-f'); ok(al && hr, 'sin «antes, a las» o su hora');
        cerca(al.getBoundingClientRect().top + al.getBoundingClientRect().height / 2, hr.getBoundingClientRect().top + hr.getBoundingClientRect().height / 2, 2, '«antes, a las» y su hora, en dos líneas'); }
      { const r = [...D.styleSheets].flatMap(h => { try { return [...h.cssRules]; } catch (e) { return []; } }).find(x => x.selectorText && /\.av-n:focus$/.test(x.selectorText));   // its focus, as «días» (in the battery's frame :focus doesn't always apply)
        ok(r && r.style.borderColor === 'var(--ink)' && r.style.boxShadow === '0 0 0 3px var(--ring)', 'su foco no es el de «días»: ' + (r && r.cssText)); }
      const flecha = k => n.dispatchEvent(new W.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
      n.value = '2'; flecha('ArrowUp'); igual(n.value, '3', '↑ no sube'); flecha('ArrowDown'); flecha('ArrowDown'); igual(n.value, '1', '↓ no baja'); flecha('ArrowDown'); igual(n.value, '1', 'baja de 1');
      n.value = '999'; flecha('ArrowUp'); igual(n.value, '999', 'sube de 999');
      igual(n.getAttribute('role'), 'spinbutton', 'no dice que sube y baja');   // as the browser's number field (revisión estética, B3)
      const cu = () => (q('.av-pop [data-av-op="pz"] .av-cu') || {}).textContent || '', cu0 = cu();
      n.value = '1a2'; n.dispatchEvent(new W.InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'a' })); igual(n.value, '12', 'deja letras');
      n.dispatchEvent(new W.Event('change', { bubbles: true }));
      igual(n.getAttribute('aria-valuenow'), '12', 'su aria-valuenow no sigue al número');
      ok(cu() && cu() !== cu0, `la línea de «cuándo» no sigue al número: ${cu0} → ${cu()}`);   // (B2)
      n.value = '012'; n.dispatchEvent(new W.Event('change', { bubbles: true })); igual(n.value, '12', '«012» no se queda como lo que guarda');
      n.value = ''; n.dispatchEvent(new W.Event('change', { bubbles: true })); igual(n.value, '12', 'vacío, no vuelve a lo que tiene');   // as the Mesa's fields (M1)
      n.value = '0'; n.dispatchEvent(new W.Event('change', { bubbles: true })); igual(n.value, '12', 'con 0, no vuelve a lo que tiene');
      n.readOnly = true; flecha('ArrowUp'); igual(n.value, '12', 'en solo lectura (una ventana que mira) ↑ sube'); n.readOnly = false;   // (B4)
      q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre');
      igual(M.avisos.propio('tar|ss-ga5'), [{ n: 12, u: 'd', h: '18:00' }], 'lo guardado');
      // a number typed, without leaving the field, and a click outside the popover: kept too (D-475; revisión funcional, B3)
      q('.av-fila[data-av-ref="tar|ss-ga5"]').click(); const n2 = await hasta(() => q('.av-pop [data-av-pz="n"]'), 2000, 'el número otra vez');
      n2.focus(); n2.value = '7'; n2.dispatchEvent(new W.InputEvent('input', { bubbles: true, inputType: 'insertText', data: '7' }));
      D.body.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
      await hasta(() => !q('.av-pop'), 2000, 'que se cierre al pulsar fuera');
      await hasta(() => { const l = M.avisos.propio('tar|ss-ga5'); return l && l[0] && l[0].n === 7; }, 3000, 'el 7 escrito y pulsado fuera, guardado: ' + json(M.avisos.propio('tar|ss-ga5')));
    } finally { if (M.avisosUI) M.avisosUI.cerrar(); if (M.personal._p.cerrarCard) M.personal._p.cerrarCard(); await sinTareas(); await M._test.avBorrarTodo(); }
  });
  prueba('GA7', '«Ver» con otra ventana abierta: «Editar cliente» no se cierra bajo la persona (dice que la lista sale al cerrarla, y sale); la vista de una publicación se cierra como con su × y no vuelve encima de la lista (revisión funcional, M1; D-572)', async () => {
    try {
      await gaHuecoVacio(); M._in.closeDetail(); await espera(60);
      await pulsar('[data-act="editclient"]'); await hasta(() => q('.detail:not([hidden])[data-dlg="editclient"]'), 3000, '«Editar cliente»');
      M.revisar.auto('programa', ['r1']);
      (await gaAviso()).querySelector('button').click(); await espera(700);
      ok(q('.detail:not([hidden])[data-dlg="editclient"]'), '«Ver» cerró «Editar cliente» o puso la lista encima');
      ok(qa('.toast').some(t => /^La lista sale al cerrar esta ventana\./.test(t.textContent)), 'no dice cuándo sale la lista');
      q('.detail[data-dlg="editclient"] .x').click();
      let d = await hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 4000, 'la lista al cerrar «Editar cliente»');
      ok(d.querySelector('[data-act="rv-ir"][data-slot="r1"]'), 'la lista no es la de r1');
      M._in.closeDetail(); await espera(60);
      M._in.openIG('r1', 0, true); await hasta(() => q('.detail:not([hidden])[data-dlg="ig"]'), 3000, 'la vista de la publicación');
      M.revisar.auto('programa', ['r1']);
      (await gaAviso()).querySelector('button').click();
      await hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 4000, 'la lista en lugar de la vista');
      W.dispatchEvent(new W.Event('resize')); await espera(400);
      ok(q('.detail:not([hidden])[data-dlg="revisar"]'), 'la vista de la publicación volvió encima de la lista');
    } finally { M._in.closeDetail(); M.revisar._reset(); }
  });
  prueba('GA8', 'Dos tandas de «programa» con una publicación abierta: el «Ver» del segundo aviso enseña las dos; en «Vista cliente» el aviso se va (revisión funcional, B1 y B5; D-572)', async () => {
    try {
      await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
      for (const id of ['r1', 'r2']) { await poner(id, [await foto(id + '-ga8a.jpg'), await foto(id + '-ga8b.jpg')]); await abrirEditor(id); accion('sl-add'); compDe(ed().i).els.push(huecoEl('hx', 0.1, 0.1, 0.8, 0.8)); await aplicarEditor(); }
      ok(q('.detail:not([hidden])[data-slot]'), 'sin una publicación abierta');
      M.revisar.auto('programa', ['r1']); await gaAviso();
      M.revisar.auto('programa', ['r2']);
      const t = await hasta(() => qa('.toast').find(x => /^Revisión antes de programar: 2 puntos bloquean\./.test(x.textContent)), 8000, 'el aviso de las dos tandas');
      t.querySelector('button').click();
      const d = await hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 4000, 'la lista');
      ok(d.querySelector('[data-act="rv-ir"][data-slot="r1"]') && d.querySelector('[data-act="rv-ir"][data-slot="r2"]'), 'la lista no tiene las dos tandas: ' + d.textContent.slice(0, 200));
      M._in.closeDetail(); await espera(60);
      M._in.openDetail('r1'); await hasta(() => q('.detail:not([hidden])[data-slot="r1"]'), 2000, 'la publicación');
      M.revisar.auto('programa', ['r1']); await gaAviso();
      M._in.closeDetail(); await vistaCliente(true);
      ok(!qa('.toast').some(x => x.querySelector('button[data-toast="ver"]')), 'el aviso de la revisión sigue delante del cliente');
    } finally { await vistaCliente(false); M._in.closeDetail(); M.revisar._reset(); }
  });
  prueba('GA9', '«Ver» esperando al editor: si al cerrarlo se abre otra publicación, no la cierra bajo la persona; la lista sale al cerrarla (revisiones del lote 1, D-572)', async () => {
    try {
      await gaHuecoVacio();
      await abrirEditor('r1');
      M.revisar.auto('programa', ['r1']);
      (await gaAviso()).querySelector('button').click(); await espera(100);
      M.libre.cerrar(); M._in.openDetail('r2');   // in the same moment, before the next look (300 ms)
      await espera(900);
      ok(q('.detail:not([hidden])[data-slot="r2"]') && !q('.detail[data-dlg="revisar"]'), 'cerró la publicación recién abierta o puso la lista encima');
      M._in.closeDetail();
      const d = await hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 4000, 'la lista al cerrarla');
      ok(d.querySelector('[data-act="rv-ir"][data-slot="r1"]'), 'la lista no es la de r1');
    } finally { if (M.libre.abierto()) M.libre.cerrar(); M._in.closeDetail(); M.revisar._reset(); }
  });
  prueba('GA10', '«Ver» cuando ya no queda nada que revisar: dice «Todo en orden» y no cierra la publicación abierta (revisiones del lote 1, D-572)', async () => {
    try {
      await gaHuecoVacio();
      M.revisar.auto('programa', ['r1']);
      const b = (await gaAviso()).querySelector('button');   // its «Ver», kept: the editor takes the notices away
      await abrirEditor('r1');
      const i = ed().sl.findIndex((x, k) => { const c = compDe(k); return c && (c.els || []).some(e => e.id === 'hx'); }); ok(i >= 0, 'sin la diapositiva del hueco');
      accion('sl-del', { i }); if (ed().ask) ed().ask.querySelector('[data-ask="borrar"]').click();
      await aplicarEditor();
      ok(q('.detail:not([hidden])[data-slot="r1"]'), 'tras «Aplicar» no quedó abierta la publicación');
      b.click();
      await hasta(() => qa('.toast').some(t => /^Todo en orden: nada que revisar\./.test(t.textContent)), 4000, '«Todo en orden»');
      ok(q('.detail:not([hidden])[data-slot="r1"]'), '«Ver» cerró la publicación para nada');
    } finally { if (M.libre.abierto()) M.libre.cerrar(); M._in.closeDetail(); M.revisar._reset(); }
  });
  // ---- /mesa-70 · lote 1 ----
  // ---- mesa-70 · lote 2 ----
  // «Del cliente» solo cuando hay algo que leer (D-574)
  const gbSec = () => q('.detail .webdel');
  prueba('GB1', '«Del cliente» solo cuando hay algo que leer (D-574): enviada y sin conversación, en el sitio de la caja solo la línea «Escribir al cliente», que abre el campo con el foco; al enviar, la caja con lo escrito, también al volver a abrirla', async () => {
    await tablero([pub(5), pub(6)]);
    await porAprobar(['r5'], 'gb1');
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió');
      await M.web.leer(); await espera(40);
      M._in.openDetail('r5'); await espera(80);
      const sec = gbSec(), b = sec && sec.querySelector('.webabrir');
      ok(sec && sec.classList.contains('weblinea') && b && b.textContent === 'Escribir al cliente', 'sin la línea sola: ' + (sec ? sec.outerHTML.slice(0, 300) : 'sin sección'));
      ok(!/Aún no ha dicho nada|Del cliente/.test(sec.textContent) && !sec.querySelector('.webh, .webta'), 'la caja vacía sigue: ' + sec.textContent);
      igual(W.getComputedStyle(sec).backgroundColor, 'rgba(0, 0, 0, 0)', 'la línea, con el fondo de la caja');
      const st = W.getComputedStyle(b); igual([st.fontWeight, st.fontSize, st.paddingLeft, st.marginLeft], ['400', '13px', '6px', '-6px'], 'la letra de la línea (13 px, como las etiquetas de su columna) y el aire de su anillo');   // al día a propósito (D-740): un enlace, en 400
      b.click(); await espera(40);
      const ta = gbSec().querySelector('.webta'); ok(ta && D.activeElement === ta, 'no abrió el campo con el foco');
      ok(!gbSec().classList.contains('weblinea') && /Del cliente/.test(gbSec().textContent), 'abierta sigue como línea');
      ta.value = 'GB1, hola'; ta.dispatchEvent(new W.Event('input'));
      gbSec().querySelector('.webenv').click(); await hasta(() => sv.db.comentarios.some(x => x.de_kevin && x.texto === 'GB1, hola'), 3000, 'lo escrito');
      await hasta(() => /GB1, hola/.test(gbSec().textContent) && gbSec().querySelector('ol.webl'), 3000, 'la caja con lo escrito');
      M._in.closeDetail(); await espera(40);
      M._in.openDetail('r5'); await espera(80);
      ok(/GB1, hola/.test(gbSec().textContent) && !gbSec().classList.contains('weblinea'), 'al volver a abrirla, sin su caja');
      M._in.closeDetail();
    });
  });
  prueba('GB2', '«Del cliente» (D-574): una aprobación de esta versión, aplicada, no saca la caja, tampoco ya Programada; sí una de otra versión, una que no se aplicó porque ya la habías cancelado, una retirada y «pidió cambios»; el iPhone recibe la misma regla (`caja`)', async () => {
    await tablero([pub(11), pub(12), pub(13), pub(14), pub(15), pub(16)]);
    const ids = ['r11', 'r12', 'r13', 'r14', 'r15', 'r16'];
    await porAprobar(ids, 'gb2');
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió');
      const pid = {}, ver = {};
      for (const id of ids) { pid[id] = await wbPid(CLIENTE, id); ver[id] = sv.db.publicaciones.find(x => x.pid === pid[id]).version; }
      M.setEstado('r13', 'cancelado');
      wbDecision(sv, pid.r11, ver.r11, 'aprobada');
      wbDecision(sv, pid.r12, 'otra-version', 'aprobada');
      wbDecision(sv, pid.r13, ver.r13, 'aprobada');
      wbDecision(sv, pid.r14, ver.r14, 'retirada', 2000); wbDecision(sv, pid.r14, ver.r14, 'aprobada');   // el servidor falso no ordena: lo último, lo primero que se mete
      wbDecision(sv, pid.r15, ver.r15, 'cambios');
      await M.web.leer(); await espera(60);
      igual(ids.map(id => M._in.estadoDe(slot(id))), ['aprobado', 'aprobar', 'cancelado', 'aprobar', 'noaprobado', 'aprobar'], 'lo que aplicó la Mesa');
      const caja = async id => { M._in.closeDetail(); M._in.openDetail(id);
        const sec = await hasta(() => { const x = gbSec(); return x && (x.classList.contains('weblinea') || x.classList.contains('webnada') || x.querySelector('.webh')) && x; }, 3000, `${id}: «Del cliente» pintado`);
        if (!sec.querySelector('.webh')) ok(sec.classList.contains('weblinea') && sec.querySelector('.webabrir'), `${id}: enviada y sin caja, sin su línea`);   // sent: the line, never nothing
        return !sec.classList.contains('weblinea') && !sec.classList.contains('webnada'); };
      const quiere = { r11: false, r12: true, r13: true, r14: true, r15: true, r16: false };
      for (const id of ids) igual(await caja(id), quiere[id], `${id}: la caja · ${(gbSec() || {}).textContent}`);
      ok(await caja('r12') && /la aprobó.*era una versión anterior/.test(gbSec().textContent), 'la de otra versión no lo dice');
      ok(await caja('r13') && /la aprobó/.test(gbSec().textContent), 'la no aplicada no dice que la aprobó');
      ok(await caja('r14') && /retiró su decisión/.test(gbSec().textContent), 'la retirada no lo dice');
      ok(await caja('r15') && /pidió cambios/.test(gbSec().textContent), '«pidió cambios» no lo dice');
      M.setEstado('r11', 'programado'); await espera(40);
      igual(await caja('r11'), false, 'aprobada y ya Programada: la caja');
      M._in.closeDetail();
      // el iPhone: la misma regla, de web.js
      const cv = await M.web.conversacion(M._in.S);
      igual(ids.map(id => cv.porSlot[id] && cv.porSlot[id].caja), [false, true, true, true, true, false], 'la caja del iPhone (conversacion)');
    });
  });
  prueba('GB3', '«Del cliente» (D-574): sin estar en su web y sin conversación, nada (ni caja ni línea); con conversación, la caja con «Envía esta publicación a la web…»; sin la sesión de Kevin en su web, nada, como antes', async () => {
    await tablero([pub(21), pub(22)]);
    await porAprobar(['r21', 'r22'], 'gb3');
    M._in.openDetail('r21'); await espera(60);
    ok(!gbSec(), 'sin la sesión de su web, «Del cliente»'); M._in.closeDetail();
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió');
      const [k21, k22] = [await wbPid(CLIENTE, 'r21'), await wbPid(CLIENTE, 'r22')], v22 = sv.db.publicaciones.find(x => x.pid === k22).version;
      sv.db.publicaciones = sv.db.publicaciones.filter(x => x.pid !== k21 && x.pid !== k22);   // ya no están en su web
      sv.db.comentarios.push({ id: 'gb3c', cliente_id: CLIENTE, pid: k22, version: v22, diapositiva: null, texto: 'GB3 sigue aquí', autor_nombre: 'Ana', de_kevin: false, hora: new Date(Date.now() + 1000).toISOString(), resuelto: null });
      await M.web.repasar(); await M.web.leer(); await espera(60);
      M._in.openDetail('r21'); await espera(80);
      const sec = gbSec();
      ok(sec && sec.classList.contains('webnada') && W.getComputedStyle(sec).display === 'none' && !sec.textContent.trim(), 'sin enviar y sin conversación, algo: ' + (sec ? sec.outerHTML.slice(0, 200) : 'sin sección'));
      M._in.closeDetail(); M._in.openDetail('r22'); await espera(80);
      ok(gbSec() && /GB3 sigue aquí/.test(gbSec().textContent) && /Envía esta publicación a la web para poder escribir aquí/.test(gbSec().textContent) && !gbSec().querySelector('.webta'), 'con conversación y sin enviar: ' + (gbSec() || {}).textContent);
      M._in.closeDetail();
    });
  });
  prueba('GB4', 'La hoja de una sesión de un esporádico (D-574): sin comentarios, solo la línea «Escribir al cliente», que abre el campo con el foco; al enviar, la caja; como la ve el cliente, igual que antes', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s1 } = await epCliente('gb4esp', 'Esporádico GB4');
      await epAbre(e.id);
      await conWeb(async sv => {
        wbSesion(); await espera(60);
        ok((await M.web.enviar()).ok, 'no se envió');
        await M.web.leerSes(e.id);
        M.personal._p.abrirCard(s1.id);
        const sec = await hasta(() => q(`.pp-ov .webdel[data-web-ses="${s1.id}"].weblinea`), 3000, 'la línea en su hoja');
        const b = sec.querySelector('.webabrir'); ok(b && b.textContent === 'Escribir al cliente' && !/Aún no ha dicho nada|Del cliente/.test(sec.textContent) && !sec.querySelector('.webta'), 'la hoja con su caja vacía: ' + sec.textContent);
        b.click();
        const ta = await hasta(() => q(`.pp-ov .webdel[data-web-ses="${s1.id}"] .webta`), 3000, 'el campo');
        ok(D.activeElement === ta && !q(`.pp-ov .webdel[data-web-ses="${s1.id}"]`).classList.contains('weblinea'), 'sin el foco en el campo o sigue como línea');
        ta.value = 'GB4, hola'; ta.dispatchEvent(new W.Event('input', { bubbles: true }));
        q(`.pp-ov .webdel[data-web-ses="${s1.id}"] .webenv`).click();
        await hasta(() => sv.db.comentarios_sesion.some(x => x.texto === 'GB4, hola' && x.sesion === s1.id), 3000, 'lo escrito');
        await hasta(() => /GB4, hola/.test(q(`.pp-ov .webdel[data-web-ses="${s1.id}"]`).textContent), 3000, 'la caja con lo escrito');
        q('.pp-ov [data-hj="vista"]').click();
        const ro = await hasta(() => q(`.pp-ov .pp-hj-com[data-web-ses="${s1.id}"]`), 3000, 'como la ve el cliente');
        await hasta(() => /GB4, hola/.test(ro.textContent), 3000, 'la conversación como la ve el cliente');
        M.personal._p.cerrarCard(true);
      });
    } finally { await epFin(); }
  });
  prueba('GB5', 'iPhone: «Del cliente» con la misma regla (D-574): sin nada que leer, solo la línea «Escribir al cliente», que abre el campo con el foco; con algo que leer o sin `caja` (una web anterior), la caja; sin poder escribir y sin nada, nada', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      let caja = false, puede = true;
      M.web.conversacion = async () => ({ porSlot: { r2: { pid: 'p-gb5', version: 1, decision: null, sinLeer: 0, ultima: '', puedeEscribir: puede, items: [], ...(caja === null ? {} : { caja }) } } });
      M.web.leido = () => {};
      const abre = async (sel, que) => { await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); W.location.hash = `#pub/${key}/r2`; await hasta(() => W.document.querySelector(sel), 6000, que); await espera(150); };
      try {
        W.localStorage.removeItem('mesa-movil-resp:p-gb5');
        await abre('#movil [data-a="escribircli"]', 'la línea, sin nada que leer');
        ok(!W.document.querySelector('#movil [data-resp]') && !/Del cliente/.test(fxTexto()), 'sin nada que leer, la caja');
        clicCara('#movil [data-a="escribircli"]');
        const t = await hasta(() => W.document.querySelector('#movil [data-resp]'), 3000, 'el campo');
        ok(W.document.activeElement === t && /Del cliente/.test(fxTexto()), 'el foco no va al campo o sin su caja');
        caja = true; await abre('#movil [data-resp]', 'la caja, con algo que leer');
        ok(!W.document.querySelector('#movil [data-a="escribircli"]'), 'con algo que leer, la línea');
        caja = null; await abre('#movil [data-resp]', 'la caja, sin `caja`');
        ok(!W.document.querySelector('#movil [data-a="escribircli"]'), 'sin `caja`, la línea');
        caja = false; puede = false; await abre('#movil main h1', 'su página'); await espera(400);
        ok(!W.document.querySelector('#movil [data-a="escribircli"], #movil [data-resp]') && !/Del cliente/.test(fxTexto()), 'sin poder escribir y sin nada, algo');
      } finally { W.localStorage.removeItem('mesa-movil-resp:p-gb5'); await C.fin(); }
    });
  });
  // La collab puede nombrar a su socio (D-575)
  // a collab of the test client with CLIENTE2 (D-008): the same publication in the boards of both, its board open
  async function gbCollab(id) {
    await limpiar();
    const col = { id, name: 'COLLAB Foto 1', type: 'Foto', date: `${MES}-05T12:00:00.000+01:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true }); await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col, pub(1)], past: [], force: true });
    igual(M._test.shared(id).length, 1, 'la collab no quedó enlazada');
  }
  const gbCap = (id, t) => { M.loadCaptions([{ slotId: id, options: [{ tone: 'a', text: t }, { tone: 'b', text: 'b' }, { tone: 'c', text: 'c' }] }], { force: true }); M._test.setSlot(id, { caption: { ...slot(id).caption, pick: 0 } }); };
  prueba('GB6', 'El socio de una collab (D-575): MESA._in.socios(cliente) da, por publicación y por mes, los otros clientes con la misma publicación en sus tableros (no las demás ni otros meses); mesOtros deja nombrar a los que se le permiten en cada texto, y nunca a un esporádico', async () => {
    await gbCollab('col-gb6');
    ok(typeof M._in.socios === 'function', 'sin MESA._in.socios');
    const s = await M._in.socios(CLIENTE);
    igual([...(s.pub.get('col-gb6') || [])], [CLIENTE2], 'el socio de la collab');
    ok(!s.pub.has('r1'), 'una publicación que no es collab tiene socio');
    igual([...(s.mes.get(MES) || [])], [CLIENTE2], 'el socio del mes');
    ok(!s.mes.has('2026-10') && !s.mes.has('2026-12'), 'otro mes tiene socio: ' + json([...s.mes.keys()]));
    igual([...((await M._in.socios(CLIENTE2)).pub.get('col-gb6') || [])], [CLIENTE], 'al revés, el otro cliente');
    const l = [], T = 'Desayuno con ' + NOMBRE2 + '.';
    M._in.mesOtros(CLIENTE, [['permitido', T, [CLIENTE2]], ['sin permiso', T, null], ['otro permitido', T, ['nadie']], ['esporadico', 'Con Lucía Prueba GB.', [CLIENTE2]]], m => l.push(m), ['Lucía Prueba GB']);
    igual(l.map(m => m.split(':')[0]), ['sin permiso', 'otro permitido', 'esporadico'], 'lo que se frena: ' + json(l));
  });
  prueba('GB7', 'Una collab puede nombrar a su socio (D-575): su caption con el nombre del otro cliente de la collab se envía y llega a su web; el mismo texto en otra publicación sigue sin enviarse', async () => {
    await gbCollab('col-gb7');
    const T = 'Desayuno a dos manos con ' + NOMBRE2 + '.';
    gbCap('col-gb7', T); await M.flush();
    await conWeb(async sv => {
      wbSesion();
      let r = await M.web.enviar();
      ok(r.ok, 'la collab que nombra a su socio no se envió: ' + json(r));
      igual(sv.db.publicaciones.filter(p => p.caption === T).length, 1, 'su caption no llegó a su web');
      M._in.closeDetail();
      gbCap('r1', T); await M.flush();
      r = await M.web.enviar();
      ok(r.error && (r.problemas || []).length === 1 && /caption: nombra a otro cliente/.test(r.problemas[0]), 'otra publicación que lo nombra: ' + json(r));
      igual(sv.db.publicaciones.filter(p => p.caption === T).length, 1, 'llegó la otra publicación');
      M._in.closeDetail();
    });
  });
  prueba('GB8', 'El porqué y «Cómo fue» de un mes con una collab pueden nombrar a su socio (D-575): MESA.informe.cargar los acepta en ese mes y no en otro; enviados, llegan a su web; si la collab ya no está, el envío se para', async () => {
    await gbCollab('col-gb8');
    relojEn('2026-12-03T10:00:00+01:00');
    try {
      const PQ = { partes: [{ t: 'Días', x: `Los jueves, con ${NOMBRE2}.` }] }, RES = IF_RES(MES); RES.frase = `Lo que mejor funcionó: la collab con ${NOMBRE2}.`;
      let r = await M.informe.cargar(CLIENTE, MES, { porque: PQ, resumen: RES });
      ok(r && r.ok, 'el porqué y «Cómo fue» de un mes con collab no entran: ' + json(r).slice(0, 300));
      r = await M.informe.cargar(CLIENTE, '2026-12', { porque: PQ });
      ok(r.error && r.problemas.some(p => /nombra a otro cliente/.test(p)), 'el porqué de un mes sin collab entra: ' + json(r).slice(0, 200));
      const R10 = IF_RES('2026-10'); R10.frase = RES.frase;
      r = await M.informe.cargar(CLIENTE, '2026-10', { resumen: R10 });
      ok(r.error && r.problemas.some(p => /resumen\.frase: nombra a otro cliente/.test(p)), '«Cómo fue» de un mes sin collab entra: ' + json(r).slice(0, 200));
      await conWeb(async sv => {
        wbSesion();
        r = await M.web.enviar();
        ok(r.ok, 'no se envió: ' + json(r));
        const fila = sv.db.meses.find(x => x.cliente_id === CLIENTE && x.mes === MES);
        ok(fila && json(fila.porque) === json(PQ) && fila.resumen && fila.resumen.frase === RES.frase, 'no llegaron a su web: ' + json(fila).slice(0, 200));
        M._in.closeDetail();
        // the partner's board goes: no collab that month, the send stops
        await M.purge(`${CLIENTE2}-${MES}`);
        M.web._test.olvidar();
        r = await M.web.enviar();
        ok(r.error && (r.problemas || []).some(x => new RegExp(`por qué de ${MES}: nombra a otro cliente`).test(x)) && (r.problemas || []).some(x => new RegExp(`resumen de ${MES}: nombra a otro cliente`).test(x)), 'sin la collab se envió: ' + json(r).slice(0, 300));
        M._in.closeDetail();
      });
    } finally { relojVuelve(); }
  });
  prueba('GB9', 'El estado de una collab que nombra a su socio va solo a su web (D-575, D-419): Programada, solo su estado y sin «nombra a otro cliente»', async () => {
    await gbCollab('col-gb9');
    await porAprobar(['col-gb9'], 'gb9');
    gbCap('col-gb9', 'Con ' + NOMBRE2 + ', a dos manos.'); M.setEstado('col-gb9', 'aprobado'); await M.flush();
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió'); M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar');
      M.setEstado('col-gb9', 'programado'); await M.flush();
      const n0 = sv.pedidos.length; M.web._test.olvidar(); await M.web.repasar();
      const pa = sv.pedidos.slice(n0).filter(x => x.met === 'PATCH');
      igual(pa.length, 1, 'no fue sola: ' + json(sv.pedidos.slice(n0)).slice(0, 300));
      ok(pa.every(x => Object.keys(x.cuerpo).join() === 'estado'), 'llevó algo más que el estado: ' + json(pa));
      ok(sv.db.publicaciones.some(p => p.caption === 'Con ' + NOMBRE2 + ', a dos manos.' && p.estado === 'programada'), 'su web no la tiene Programada');
      ok(![...M.web._test.AUTO_MAL.values()].some(v => /nombra a otro cliente/.test(v)), 'la frenó por su socio');
      M.web._test.AUTO_MAL.clear();
    });
  });
  // the review's fixes
  prueba('GB10', '«Del cliente» guarda el sitio de su línea mientras lee (D-574): abierta antes de leer lo que ha contestado o lo que tiene su web, su sitio sin verse y sin botón, y la línea llega a ese mismo sitio (lo de debajo no se mueve); si la lectura falla, la caja lo dice; en una ventana que solo mira, nada', async () => {
    await tablero([pub(31), pub(32)]);
    await porAprobar(['r31'], 'gb10');
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió');
      await M.web.leer(); await espera(40);
      const f1 = W.fetch, deAbajo = () => { const x = gbSec(), n = x && x.nextElementSibling; return n ? n.getBoundingClientRect().top : NaN; };
      let suelta = null; const puerta = new Promise(r => { suelta = r; });
      W.fetch = (u, o) => (/\/rest\/v1\/comentarios\?/.test(String(u)) ? puerta.then(() => f1(u, o)) : f1(u, o));
      try {
        M.web._test.sinConv();
        M._in.openDetail('r31'); await espera(60);
        const sec = gbSec();
        ok(sec && sec.classList.contains('webespera') && !sec.classList.contains('weblinea') && W.getComputedStyle(sec).visibility === 'hidden', 'leyendo, sin guardar su sitio: ' + (sec ? sec.outerHTML.slice(0, 200) : 'sin sección'));
        ok(!sec.querySelector('button') && sec.getBoundingClientRect().height >= 20 && sec.nextElementSibling, 'su sitio con botón, sin alto o sin nada debajo');
        const y0 = deAbajo(); suelta();
        await hasta(() => gbSec() && gbSec().classList.contains('weblinea'), 3000, 'la línea al llegar la lectura');
        ok(Math.abs(deAbajo() - y0) < 1, `lo de debajo se movió: ${y0} → ${deAbajo()}`);
        // what its web has, not known yet: its place too
        M._in.closeDetail(); M.web._test.olvidar();
        M._in.openDetail('r31');
        ok(gbSec() && gbSec().classList.contains('webespera'), 'sin saber lo que tiene su web, sin su sitio: ' + (gbSec() || {}).className);
        const y1 = deAbajo(); await M.web.repasar();
        await hasta(() => gbSec() && gbSec().classList.contains('weblinea'), 3000, 'la línea al saber lo que tiene su web');
        ok(Math.abs(deAbajo() - y1) < 1, `lo de debajo se movió al saber lo de su web: ${y1} → ${deAbajo()}`);
        // what its web has can't be read: nothing, not a place kept for ever
        M._in.closeDetail(); M.web._test.olvidar();
        W.fetch = (u, o) => (/\/rest\/v1\/publicaciones\?/.test(String(u)) ? Promise.reject(new TypeError('Failed to fetch')) : f1(u, o));
        M._in.openDetail('r31'); ok(gbSec() && gbSec().classList.contains('webespera'), 'antes de leer lo de su web, sin su sitio');
        await M.web.repasar().catch(() => null);
        await hasta(() => gbSec() && gbSec().classList.contains('webnada'), 3000, 'sin poder leer lo de su web, su sitio para siempre: ' + (gbSec() || {}).className);
        W.fetch = f1; await M.web.repasar();
        await hasta(() => gbSec() && gbSec().classList.contains('weblinea'), 3000, 'la línea, leído ya lo de su web');
        // a failed reading isn't «nothing»
        M._in.closeDetail(); M.web._test.sinConv();
        W.fetch = (u, o) => (/\/rest\/v1\/comentarios\?/.test(String(u)) ? Promise.reject(new TypeError('Failed to fetch')) : f1(u, o));
        M._in.openDetail('r31');
        await hasta(() => /No se pudo leer lo que ha contestado/.test((gbSec() || {}).textContent || ''), 4000, 'que la lectura falló');
        ok(!gbSec().classList.contains('webespera') && W.getComputedStyle(gbSec()).visibility === 'visible', 'el aviso de la lectura fallida, sin verse');
        M._in.refreshDetail();   // drawn again while it still fails: the notice at once, never the empty place in between
        ok(/No se pudo leer lo que ha contestado/.test((gbSec() || {}).textContent || '') && !gbSec().classList.contains('webespera'), 'al repintar, el aviso cambia por su sitio vacío: ' + (gbSec() || {}).className);
        W.fetch = f1; await M.web.leer();
        await hasta(() => gbSec() && gbSec().classList.contains('weblinea'), 3000, 'leída ya, la línea');
        W.fetch = f1; M._in.closeDetail(); M.web._test.sinConv();
        // a window that only looks reads nothing: nothing, no place kept
        ok(await M._test.sinTurno(true), 'no entró en «mira»');
        try {
          M._in.openDetail('r31'); await espera(300);
          ok(gbSec() && gbSec().classList.contains('webnada') && !gbSec().classList.contains('webespera'), 'mirando, algo: ' + (gbSec() || {}).className);
        } finally { M._in.closeDetail(); await M._test.sinTurno(false); }
      } finally { W.fetch = f1; suelta(); }
    });
  });
  prueba('GB11', 'Una sesión con dos esporádicos (D-574): cada línea dice a quién («Escribir a <nombre>»); en la hoja, el gesto de sus vecinos «+ Grupo» (píldora, 13 px)', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e } = await epCliente('gb11a', 'Esporádico GB11 A');
      const LARGO = 'Esporádico GB11 B con un nombre tan largo que no cabe entero en la columna derecha de la hoja de su sesión';
      const { e: e2 } = await epCliente('gb11b', LARGO, { sinCobro: true });
      const s = await M.sesiones._test.crear({ txt: 'Pasada a dos', clase: 'foto', fecha: '2026-11-05', hora: '10:00', clientes: [e.id, e2.id] });
      await epAbre(e.id);
      await conWeb(async () => {
        wbSesion(); await espera(60);
        await M.web.leerSes(e.id); await M.web.leerSes(e2.id);
        M.personal._p.abrirCard(s.id);
        const ls = await hasta(() => { const l = [...W.document.querySelectorAll(`.pp-ov .webdel[data-web-ses="${s.id}"].weblinea .webabrir`)]; return l.length === 2 && l; }, 3000, 'las dos líneas');
        igual(ls.map(b => b.textContent), ['Escribir a Esporádico GB11 A', 'Escribir a ' + LARGO], 'a quién escribe cada una');
        const cs = W.getComputedStyle(ls[0]);
        igual([cs.fontSize, cs.paddingLeft, cs.marginLeft, cs.borderTopLeftRadius === '0px'], ['13px', '8px', '-8px', false], 'en la hoja, sin el gesto de sus vecinos');
        const col = ls[1].closest('.webdel').parentElement.getBoundingClientRect(), r1 = ls[1].getBoundingClientRect();
        ok(r1.right <= col.right + 9 && W.getComputedStyle(ls[1]).whiteSpace === 'normal', `un nombre largo se sale de su columna: ${r1.right} > ${col.right}`);   // its margin −8 px: the text stays inside
        M.personal._p.cerrarCard(true);
      });
      // another account in its web: the sheet says so when it knows it, never an empty place
      await conWeb(async () => {
        const f1 = W.fetch; W.fetch = (u, o) => (/\/rpc\/es_dueno/.test(String(u)) ? Promise.resolve(new W.Response('false', { status: 200, headers: { 'content-type': 'application/json' } })) : f1(u, o));
        try {
          wbSesion(); M.web._test.sinDueno(); await espera(60);
          await M.personal._p.hacer([{ id: 'gb11c', despues: { id: 'gb11c', tipo: 'esporadico', txt: 'Esporádico GB11 C', creada: '2026-10-14T09:00:00.000Z', at: new Date().toISOString() } }]);
          const s3 = await M.sesiones._test.crear({ txt: 'Pasada de otra cuenta', clase: 'foto', fecha: '2026-11-06', hora: '10:00', cliente: 'gb11c' });
          M.personal._p.abrirCard(s3.id);
          await hasta(() => /no es la de Kevin/.test((q(`.pp-ov .webdel[data-web-ses="${s3.id}"]`) || {}).textContent || ''), 3000, 'otra cuenta, sin decirlo: ' + ((q(`.pp-ov .webdel[data-web-ses="${s3.id}"]`) || {}).className));
          M.personal._p.cerrarCard(true);
        } finally { W.fetch = f1; M.web._test.sinDueno(); }
      });
    } finally { await epFin(); }
  });
  prueba('GB12', 'iPhone: la línea «Escribir al cliente» con el peso de los enlaces de su página (400 desde D-742) y a la altura de un título de sección (14 px encima)', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      M.web.conversacion = async () => ({ porSlot: { r2: { pid: 'p-gb12', version: 1, decision: null, sinLeer: 0, ultima: '', puedeEscribir: true, items: [], caja: false } } });
      M.web.leido = () => {};
      try {
        W.localStorage.removeItem('mesa-movil-resp:p-gb12');
        await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); W.location.hash = `#pub/${key}/r2`;
        const b = await hasta(() => W.document.querySelector('#movil [data-a="escribircli"]'), 6000, 'la línea');
        igual([W.getComputedStyle(b).fontWeight, W.getComputedStyle(b.closest('.mv-escli')).marginTop], ['400', '14px'], 'su peso y su sitio');   // al día a propósito (D-742): los enlaces del iPhone, de 500 a 400
      } finally { await C.fin(); }
    });
  });
  prueba('GB13', 'El socio sale de los tableros guardados (D-575): con la collab en otro mes del cliente y abierto otro, su porqué la nombra; una «COLLAB» de un solo cliente no da socio; una collab cancelada no abre su mes; en un tablero por ciclos, el mes de su ciclo', async () => {
    await limpiar();
    const M10 = '2026-10', col = { id: 'col-gb13', name: 'COLLAB Foto 1', type: 'Foto', date: `${M10}-12T12:00:00.000+02:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: M10, slots: [col], past: [], force: true }); await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: M10, slots: [col, { id: 'gb13-sola', name: 'COLLAB Foto 2', type: 'Foto', date: `${M10}-14T12:00:00.000+02:00` }], past: [], force: true }); await M.flush();
    igual(M._test.shared('col-gb13').length, 1, 'la collab no quedó enlazada');
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1)], past: [], force: true }); await M.flush();   // another month open
    relojEn('2026-12-03T10:00:00+01:00');
    try {
      const s = await M._in.socios(CLIENTE);
      igual([...(s.pub.get('col-gb13') || [])], [CLIENTE2], 'el socio de la collab de otro tablero');
      ok(!s.pub.has('gb13-sola'), 'una «COLLAB» de un solo cliente tiene socio');
      igual([...(s.mes.get(M10) || [])], [CLIENTE2], 'el socio de su mes');
      let r = await M.informe.cargar(CLIENTE, M10, { porque: { partes: [{ t: 'Días', x: `Los jueves, con ${NOMBRE2}.` }] } });
      ok(r && r.ok, 'el porqué de su mes, con otro tablero abierto: ' + json(r).slice(0, 200));
      await M.open(`${CLIENTE}-${M10}`); M.setEstado('col-gb13', 'cancelado'); await M.flush();
      igual([...((await M._in.socios(CLIENTE)).mes.get(M10) || [])], [], 'una collab cancelada abre su mes');
      r = await M.informe.cargar(CLIENTE, M10, { porque: { partes: [{ t: 'Días', x: `Los martes, con ${NOMBRE2}.` }] } });
      ok(r.error && r.problemas.some(p => /nombra a otro cliente/.test(p)), 'con la collab cancelada, su porqué lo nombra: ' + json(r).slice(0, 200));
    } finally { relojVuelve(); }
    try {   // a board by cycles from the 22nd: a collab of 5 December is November's
      await limpiar();
      const c22 = { id: 'col-gb13c', name: 'COLLAB Foto 3', type: 'Foto', date: '2026-12-05T12:00:00.000+01:00' };
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 22, slots: [c22], past: [], force: true }); await M.flush();
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, cycleDay: 22, slots: [c22], past: [], force: true }); await M.flush();
      const sc = await M._in.socios(CLIENTE);
      igual([...(sc.mes.get(MES) || [])], [CLIENTE2], 'por ciclos, sin el socio en el mes de su ciclo: ' + json([...sc.mes.keys()]));
      ok(!sc.mes.has('2026-12'), 'por ciclos, el socio en el mes natural');
    } finally {
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 1, slots: [], past: [], force: true });
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, cycleDay: 1, slots: [], past: [], force: true }); await limpiar();
    }
  });
  prueba('GB14', 'El estado de una collab que nombra a su socio no va solo si cambió mientras se leían sus socios (un ⌘Z); si no se pudieron leer, no se queda en «nombra a otro cliente» y se vuelve a intentar (D-575, D-419)', async () => {
    await gbCollab('col-gb14');
    await porAprobar(['col-gb14'], 'gb14');
    const T = 'Con ' + NOMBRE2 + ', a cuatro manos.', soc0 = M._in.socios;
    gbCap('col-gb14', T); M.setEstado('col-gb14', 'aprobado'); await M.flush();
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió'); M.web._test.olvidar(); await M.web.repasar();
      try {
        M._in.socios = async () => { throw new Error('sin leer'); };
        M.setEstado('col-gb14', 'programado'); await M.flush();
        let n0 = sv.pedidos.length; M.web._test.olvidar(); await M.web.repasar();
        igual(sv.pedidos.slice(n0).filter(x => x.met === 'PATCH').length, 0, 'fue sola sin leer sus socios');
        ok(![...M.web._test.AUTO_MAL.values()].some(v => /nombra a otro cliente/.test(v)), 'sin poder leer sus socios, «nombra a otro cliente»');
        M._in.socios = async c => { M.setEstado('col-gb14', 'aprobado'); return soc0(c); };   // a ⌘Z while they are read
        n0 = sv.pedidos.length; M.web._test.olvidar(); await M.web.repasar();
        ok(!sv.pedidos.slice(n0).some(x => x.met === 'PATCH' && x.cuerpo && x.cuerpo.estado === 'programada'), 'mandó el estado de antes del ⌘Z: ' + json(sv.pedidos.slice(n0)).slice(0, 300));
        ok(!sv.db.publicaciones.some(p => p.caption === T && p.estado === 'programada'), 'su web la tiene Programada');
        M._in.socios = soc0; M.setEstado('col-gb14', 'programado'); await M.flush();   // read again: it goes
        n0 = sv.pedidos.length; M.web._test.olvidar(); await M.web.repasar();
        ok(sv.db.publicaciones.some(p => p.caption === T && p.estado === 'programada'), 'leídos sus socios, no fue sola');
      } finally { M._in.socios = soc0; M.web._test.AUTO_MAL.clear(); }
    });
  });
  prueba('GB15', 'Una collab no puede nombrar a un tercero (D-575): su caption con el nombre de otro cliente que no es su socio no se envía, tampoco junto al de su socio', async () => {
    await gbCollab('col-gb15');
    try {
      await M.init({ client: 'gb15-tercero', clientName: 'Tercero Quince', month: MES, slots: [], past: [], force: true }); await M.flush();
      await M.open(`${CLIENTE}-${MES}`); await espera(60);
      gbCap('col-gb15', 'Con Tercero Quince.'); await M.flush();
      await conWeb(async sv => {
        wbSesion();
        let r = await M.web.enviar();
        ok(r.error && (r.problemas || []).length === 1 && /caption: nombra a otro cliente \(«Tercero Quince»/.test(r.problemas[0]), 'nombra a un tercero y se envía: ' + json(r).slice(0, 300));
        gbCap('col-gb15', `Con ${NOMBRE2} y Tercero Quince.`); await M.flush();
        r = await M.web.enviar();
        ok(r.error && (r.problemas || []).length === 1 && /«Tercero Quince»/.test(r.problemas[0]), 'su socio y un tercero, y se envía: ' + json(r).slice(0, 300));
        igual(sv.db.publicaciones.filter(p => /Tercero Quince/.test(p.caption || '')).length, 0, 'el tercero llegó a su web');
        M._in.closeDetail();
      });
    } finally {   // the third client goes: the next pass in this port starts clean
      await M.purge(`gb15-tercero-${MES}`);
      if ((await M.clients()).some(c => c.id === 'gb15-tercero')) igual(await M.removeClient('gb15-tercero'), true, 'no se borró el tercero');
    }
  });
  // ---- /mesa-70 · lote 2 ----
  // ---- mesa-70 · lote 3 ----
  // «Por qué» y el pago del mes en la barra (D-577 a D-579). Un mensual con su acuerdo de cada mes (500 €, día 1, a 15 días, desde
  // junio), septiembre y octubre cobradas, noviembre pendiente (vence el 16) y el porqué de noviembre; el reloj, el 12 de noviembre
  // Since lot 4 of «Mesa 8.0» (D-627 to D-631) they are tabs of the calendar's header: «Calendario · Por qué · Pagos» (no more pill
  // nor globo in the bar). GC1 guards the rule and stays; GC2 to GC11 look at the tabs (what they guarded, on the tabs)
  const gcCal = () => qa('.main .cal').find(c => !c.hidden) || null;
  const gcTab = id => { const c = gcCal(); return c && c.querySelector(`.calhead .kvt[data-t="${id}"]`); };
  const gcTabs = () => { const c = gcCal(); return c ? [...c.querySelectorAll('.calhead .kvt')].filter(b => seVe(b)).map(b => b.dataset.t) : []; };
  const gcPanel = () => { const c = gcCal(); return c && c.querySelector(':scope > .vcp-panel.kvp'); };
  // the dot of «Pagos»: «pend · Pendiente · 16 nov», '' without one, null without the tab
  const gcPunto = () => { const b = gcTab('pagos'); if (!b) return null; const d = b.querySelector('.kvt-d'); return d ? `${d.classList.contains('kvt-tarde') ? 'tarde' : d.classList.contains('kvt-pend') ? 'pend' : '?'} · ${b.getAttribute('title')}` : ''; };
  const gcAbre = async id => {
    const b = await hasta(() => gcTab(id), 3000, 'la pestaña ' + id); b.click();
    return hasta(() => id === 'cal' ? (!gcPanel() && gcCal().querySelector(':scope > .calbody') && gcCal()) : (gcPanel() && gcPanel().dataset.t === id && gcPanel()), 3000, 'abrir ' + id);
  };
  const gcF = (m, cobrada, o = {}) => ({ cliente: CLIENTE, periodo: m, importe: 500, factura: 'GC-' + m, emitida: m + '-01', vence: m + '-16', ...(cobrada ? { cobrada } : {}), ...o });
  const GC_PQ = { partes: [{ t: 'El mes', x: 'Noviembre baja el ritmo y lo contamos con calma.' }, { t: 'Horario', x: 'Las fotos a las 13:00.' }] };
  const GC_PQ_LARGO = { partes: [1, 2, 3, 4, 5].map(i => ({ t: 'Parte ' + i, x: 'Una frase larga de prueba que ocupa casi una línea entera del globo y sigue un poco más para que el porqué no quepa en cinco líneas.' })) };
  const gcK = l => (l || []).map(x => [x.r.factura || (x.r.virtual ? 'sin factura' : x.r.concepto), x.e.k]);
  const gcCobrada = (f, dia) => { const { at, ...r } = CB().vivos(CLIENTE).find(x => x.factura === f); return { ...r, cobrada: dia }; };   // without its «at»: newer than what's here
  const gcPintar = async () => { if (M.calendario && M.calendario.kvAlDia) M.calendario.kvAlDia(); await espera(60); };
  let gcLS = null;   // the column as it was (folds and split), back at the end
  async function gcBase(o = {}) {
    if (!gcLS) gcLS = LS_COL.map(k => W.localStorage.getItem(k));
    W.localStorage.setItem('mesa-cal-plegado', '0'); W.localStorage.removeItem('mesa-bandeja-plegada'); W.localStorage.removeItem('mesa-columna-reparto');
    await tablero(o.slots || [pub(1), pub(2)]); await sinTareas(); relojEn(o.reloj || '2026-11-12T10:00:00+01:00');
    await hasta(() => M.cobrosUI && M.cobrosUI.delMes && M.informeUI && M.informeUI.porque && M.calendario && M.calendario.kvAlDia, 8000, 'cobros.js, informe.js y sus pestañas');
    await M._test.cobBorrarTodo(); await M._test.mesBorrarTodo();
    if (o.acu !== null) { const a = await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 500, dia: 1, plazo: 15, desde: '2026-06', ...(o.acu || {}) }); ok(a && a.ok, 'el acuerdo: ' + json(a)); }
    const cb = o.cobros !== undefined ? o.cobros : [gcF('2026-09', '2026-09-03'), gcF('2026-10', '2026-10-05'), gcF('2026-11')];
    if (cb.length) { const r = await M.cobros.cargar(cb); ok(r && r.ok, 'cargar: ' + json(r)); }
    if (o.porque !== null) { const r = await M.informe.cargar(CLIENTE, MES, { porque: o.porque || GC_PQ }); ok(r && !r.error, 'el porqué: ' + json(r)); }
    if (o.resumen) { const r = await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES('2026-10') }); ok(r && !r.error, 'el resumen: ' + json(r)); }
    M._in.renderBar(); M._in.render(); await espera(80);
  }
  const gcFin = async () => {
    relojVuelve(); await vistaCliente(false); paginaCerrada();
    const c = gcTab('cal'); if (c && !c.classList.contains('on')) { c.click(); await espera(40); }   // its tab, «Calendario» again for the tests after
    await M._test.cobBorrarTodo(); await M._test.mesBorrarTodo();
    if (gcLS) { LS_COL.forEach((k, i) => { if (gcLS[i] == null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, gcLS[i]); }); gcLS = null; }
    M._in.render(); await espera(40);
  };
  prueba('GC1', 'El pago de un mes (D-577), la regla del núcleo: la factura cuyo tramo lo cubre, con su estado del día (pendiente, retrasada, cobrada); una de seis meses, en cada uno de ellos; el tramo de su acuerdo sin factura, «sin emitir» (con retraso si su día pasó); un cobro puntual, en el mes en que se emitió (sin emitir, en el de su vencimiento); antes del acuerdo, nada; lo más urgente primero; solo lee', async () => {
    await gcBase({ cobros: [gcF('2026-09', '2026-09-03'), gcF('2026-10', '2026-10-05'), gcF('2026-11'), gcF('2027-01', '', { hasta: '2027-06', importe: 3000 }),
      { cliente: CLIENTE, periodo: '', concepto: 'Sesión GC', importe: 180, factura: 'GC-P1', emitida: '2026-10-20', vence: '2026-11-04' },
      { cliente: CLIENTE, periodo: '', concepto: 'Otro GC', importe: 90, factura: 'GC-P2', vence: '2026-12-10' }] });
    try {
      const n = contarEscrituras(), P = (m, h) => gcK(CB().pagosMes(CLIENTE, m, h));
      igual(P('2026-11', '2026-11-12'), [['GC-2026-11', 'pendiente']], 'noviembre el 12');
      igual(P('2026-11', '2026-11-20'), [['GC-2026-11', 'retrasada']], 'noviembre el 20');
      igual(P('2026-09', '2026-11-12'), [['GC-2026-09', 'cobrada']], 'septiembre');
      igual(P('2026-10', '2026-11-12'), [['GC-P1', 'retrasada'], ['GC-2026-10', 'cobrada']], 'octubre: el puntual, en el mes en que se emitió, y lo más urgente primero');
      const d12 = P('2026-12', '2026-11-12'); ok(d12.length === 2 && d12.some(x => x[0] === 'GC-P2') && d12.some(x => x[0] === 'sin factura' && x[1] === 'sinemitir'), 'diciembre: el puntual sin emitir, por su vencimiento, y el tramo sin factura: ' + json(d12));
      const dic = CB().pagosMes(CLIENTE, '2026-12', '2026-11-12').find(x => x.r.virtual), dic2 = CB().pagosMes(CLIENTE, '2026-12', '2026-12-03').find(x => x.r.virtual);
      igual([dic.r.periodo, dic.r.emitida, !!dic.r.tarde, !!dic2.r.tarde], ['2026-12', '2026-12-01', false, true], 'el tramo sin factura: su día y su retraso');
      const e6 = CB().estado(CB().vivos(CLIENTE).find(r => r.factura === 'GC-2027-01'), '2026-11-12').k;
      for (const m of ['2027-01', '2027-03', '2027-06']) igual(P(m, '2026-11-12'), [['GC-2027-01', e6]], `${m}: la de seis meses`);
      igual(P('2027-07', '2026-11-12'), [['sin factura', 'sinemitir']], 'julio de 2027: el tramo que sigue');
      igual(P('2026-05', '2026-11-12'), [], 'antes del acuerdo');
      igual(CB().pagosMes(CLIENTE, 'nov', '2026-11-12'), null, 'un mes mal escrito');
      igual(n.total, 0, 'mirar escribe: ' + n.de.join(', '));
    } finally { await gcFin(); }
  });
  prueba('GC2', '«Por qué» y «Pagos», pestañas de la cabecera del calendario (D-627, D-630; sustituyen la pastilla de D-577): la barra del mes sin nada detrás de los meses, que siguen centrados sobre la rejilla; «Calendario · Por qué · Pagos» con el aspecto de las de «Vista cliente»; el punto de «Pagos» solo con algo que mirar en el mes del calendario (ámbar pendiente, rojo con retraso, cobrada sin punto), al día solo al cambiar un pago; sin acuerdo ni facturas, sin «Pagos»', async () => {
    await gcBase();
    try {
      ok(!q('.bar .ifb') && !q('.ifg'), 'la barra del mes sigue con «Por qué», la pastilla o su globo');
      const caja = q('.bar .mescab .mescab-in').getBoundingClientRect(), g = q('.feed .grid').getBoundingClientRect();
      cerca(fgCentro(caja), fgCentro(g), 1, 'los meses no están centrados sobre la rejilla');
      await hasta(() => gcTabs().join() === 'cal,porque,pagos', 3000, 'las tres pestañas: ' + gcTabs().join());
      igual(qa('.main .side > .cal .kvt').map(b => b.textContent), ['Calendario', 'Por qué', 'Pagos'], 'sus nombres');
      const tl = q('.main .side > .cal .calhead .kv-tabs');
      ok(tl.classList.contains('vcp-tabs') && tl.getAttribute('role') === 'tablist' && qa('.main .side > .cal .kvt').every(b => b.classList.contains('vcp-tab') && b.getAttribute('role') === 'tab'), 'no son las de «Vista cliente»');
      ok(gcTab('cal').classList.contains('on') && gcTab('cal').getAttribute('aria-selected') === 'true' && !gcPanel() && q('.main .side > .cal > .calbody'), '«Calendario», la de siempre, no es la elegida');
      ok(q('.main .side > .cal .calhead .cfold.kvf') && q('.main .side > .cal .calhead .cnav'), 'la fila sin su pliegue o «‹ mes ›»');
      igual(gcPunto(), 'pend · Pendiente · 16 nov', 'el punto de «Pagos»');
      igual(gcTab('pagos').getAttribute('aria-label'), 'Pagos · Pendiente · 16 nov', 'su nombre para el lector');
      // the 20th: late, red
      relojEn('2026-11-20T10:00:00+01:00'); await gcPintar();
      igual(gcPunto(), 'tarde · Retrasada 4 días', 'retrasada');
      relojEn('2026-11-12T10:00:00+01:00'); await gcPintar(); igual(gcPunto(), 'pend · Pendiente · 16 nov', 'otra vez el 12');
      // paid: no dot, and by itself (its event)
      const r2 = await M.cobros.cargar([gcCobrada('GC-2026-11', '2026-11-12')]); ok(r2 && r2.ok && r2.actualizados === 1, json(r2));
      await hasta(() => gcPunto() === '', 3000, 'cobrada, «Pagos» a secas: ' + gcPunto());
      ok(!gcTab('pagos').hasAttribute('title') && !gcTab('pagos').hasAttribute('aria-label'), 'cobrada, su globo o su nombre siguen');
      // without an agreement or invoices: no «Pagos»
      await M._test.cobBorrarTodo(); await gcPintar();
      await hasta(() => gcTabs().join() === 'cal,porque', 3000, 'sin acuerdo ni facturas: ' + gcTabs().join());
    } finally { await gcFin(); }
  });
  prueba('GC3', 'Lo de dentro (D-629, D-630; antes, el globo de D-578): «Por qué» enseña el porqué entero, con sus etiquetas, como lo ve el cliente, y debajo el «Cómo fue» del mes anterior; «Pagos», este mes y los dos de antes, el de ahora en negrita; en su sitio no hay calendario; sin porqué, lo dice y la pestaña sigue; mirar no escribe', async () => {
    await gcBase({ porque: GC_PQ_LARGO, resumen: true });
    try {
      await hasta(() => gcTab('pagos'), 3000, '«Pagos»');
      const n = contarEscrituras();
      const p = await gcAbre('porque');
      igual([p.getAttribute('role'), p.getAttribute('aria-labelledby'), p.id, gcTab('porque').getAttribute('aria-selected'), gcTab('porque').getAttribute('aria-controls')], ['tabpanel', 'kvt-porque', 'kvp', 'true', 'kvp'], 'su panel');
      igual([...p.querySelectorAll('.if-pq p')].map(x => x.querySelector('b').textContent), ['Parte 1.', 'Parte 2.', 'Parte 3.', 'Parte 4.', 'Parte 5.'], 'el porqué no está entero con sus etiquetas');
      ok(!p.querySelector('.ifg-mas, .ifg-corte'), 'el porqué, plegado');
      const cf = p.querySelector('.if-cf'); ok(cf && /Cómo fue octubre/.test(cf.textContent) && /Alcance\s*5,6 mil/.test(cf.textContent), '«Cómo fue» de octubre: ' + (cf && cf.textContent.slice(0, 120)));
      ok(p.querySelector('.if-pq').compareDocumentPosition(cf) & W.Node.DOCUMENT_POSITION_FOLLOWING, '«Cómo fue» no va debajo');
      ok(!q('.main .side > .cal .calbody') && !q('.main .side > .cal .cleg') && !q('.main .side > .cal .ctot'), 'con «Por qué», el cuerpo del calendario');
      const g = await gcAbre('pagos');
      igual([...g.querySelectorAll('.ifp-pg > span')].map(x => x.textContent), ['sep', 'Cobrada · 3 sep', '500 €', 'oct', 'Cobrada · 5 oct', '500 €', 'nov', 'Pendiente · vence el 16 nov', '500 €'], 'los pagos');
      const hoyE = g.querySelector('.ifp-e.ifp-hoy'); { const im = g.querySelector('.ifp-i.ifp-hoy'); ok(hoyE && /Pendiente/.test(hoyE.textContent) && im && W.getComputedStyle(im).fontWeight === '600' && W.getComputedStyle(im).color === W.getComputedStyle(hoyE).color, 'el importe de ahora, en negrita, y su estado en tinta'); }   // al día a propósito (D-740): solo la cifra va en negrita
      igual(n.total, 0, 'mirar escribe: ' + n.de.join(', '));
      // without its porqué
      await M.informe.cargar(CLIENTE, MES, { porque: null }); await gcAbre('porque');
      await hasta(() => /Noviembre aún no tiene porqué\./.test(gcPanel().textContent), 3000, 'sin porqué: ' + gcPanel().textContent);
      igual(gcTabs(), ['cal', 'porque', 'pagos'], 'sin porqué, las pestañas');
    } finally { await gcFin(); }
  });
  prueba('GC4', '«Por qué» y «Pagos» son de Kevin (D-627, D-631): en «Vista cliente» no salen, sus pestañas y su lado son los de antes (su «Por qué», el mismo porqué que el de Kevin); al salir, «Pagos» sigue abierta; mirar no escribe', async () => {
    await gcBase({ resumen: true });
    try {
      await hasta(() => gcTab('pagos'), 3000, '«Pagos»');
      const n = contarEscrituras();
      const mio = (await gcAbre('porque')).querySelector('.if-pq').outerHTML;
      await gcAbre('pagos');
      await vistaCliente(true); await espera(150);
      ok(!q('.main .side > .cal .kvt') && !q('.main .side > .cal > .kvp'), 'las pestañas de Kevin en «Vista cliente»');
      const vt = qa('.main .side > .cal .vcp-tab').filter(seVe).map(b => b.dataset.t);
      ok(vt[0] === 'cal' && vt.includes('porque') && !vt.includes('pagos'), 'las de «Vista cliente»: ' + json(vt));
      ok(q('.main .side > .cal .vcp-tab[data-t="cal"]').classList.contains('on') && q('.main .side > .cal > .calbody'), '«Vista cliente» no abre en su calendario');
      ok(q('.main > .vc-lado .if-cf'), 'su lado sin «Cómo fue»');
      q('.main .side > .cal .vcp-tab[data-t="porque"]').click(); await espera(80);
      const su = q('.main .side > .cal > .vcp-panel:not(.kvp) .if-pq'); ok(su && su.outerHTML === mio, 'el porqué de Kevin no es el que ve el cliente');
      q('.main .side > .cal .vcp-tab[data-t="cal"]').click(); await espera(60);
      await vistaCliente(false); await espera(150);
      await hasta(() => gcPanel() && gcPanel().dataset.t === 'pagos' && gcTab('pagos').classList.contains('on'), 3000, 'al volver, «Pagos» abierta');
      ok(!q('.main > .vc-lado'), 'el lado de «Vista cliente» en la de Kevin');
      igual(n.total, 0, 'mirar escribe: ' + n.de.join(', '));
    } finally { await gcFin(); }
  });
  prueba('GC5', 'Un cliente de solo contenido (D-631; sustituye D-579): su barra sin el mes ni la pastilla; su calendario, «Por qué» solo si ese mes tiene porqué, y nunca «Pagos» (su página tiene «Acuerdo y pagos»)', async () => {
    await tableroContenido(); relojEn('2026-11-12T10:00:00+01:00');
    q('.side > .cal .cmes').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true }));   // today's month, with the test's clock (D-312)
    try {
      await M._test.cobBorrarTodo(); await gcPintar();
      const a = await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 300, dia: 20, plazo: 15, desde: '2026-09' }); ok(a && a.ok, json(a));
      const r = await M.cobros.cargar([{ cliente: CLIENTE, periodo: '2026-10', importe: 300, factura: 'GC-L10', emitida: '2026-10-20', vence: '2026-11-04', cobrada: '2026-10-30' }]); ok(r && r.ok, json(r));
      await espera(200);
      ok(!q('.bar .ifb') && !q('.bar .ifb-mes'), 'su barra con el mes o la pastilla');
      ok(!gcTab('porque') && !gcTab('pagos') && gcCal().querySelector('.calhead .ctit'), 'sin porqué: pestañas, o sin su título');
      await infPoner({ cliente: CLIENTE, mes: '2026-11', porque: GC_PQ, resumen: null, at: new Date().toISOString() }); await gcPintar();
      await hasta(() => gcTabs().join() === 'cal,porque', 3000, 'con su porqué, «Calendario · Por qué»: ' + gcTabs().join());
      const p = await gcAbre('porque'); ok(/Noviembre baja el ritmo/.test(p.textContent) && !p.querySelector('.if-cf'), 'su porqué: ' + p.textContent);
      ok(!gcCal().querySelector('.calbody'), 'con «Por qué», su calendario');
      await gcAbre('cal');
    } finally { await gcFin(); await M._test.camposBorrar([CLIENTE]); }
  });
  prueba('GC6', 'A 1440, a 720 y entre medias (D-628): la cabecera del calendario cabe en una fila, sin partirse ni salirse (el pliegue, las tres pestañas con su punto, «‹ mes ›»), con «Calendario» y con «Pagos» abierta; con la columna estrecha (de ~1040 a 721 px de ventana), el pliegue y las pestañas siguen juntos en la primera y «‹ mes ›» baja, a la derecha, como ya hacía por debajo de ~900', async () => {
    await gcBase();
    try {
      await hasta(() => gcPunto(), 3000, 'el punto');
      const mid = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
      for (const w of [1440, 1280, 1100, 1000, 860, 760, 721, 720, 600]) await fgAncho(w, async () => {
        const estrecha = w <= 1040 && w > 720;
        for (const t of ['cal', 'pagos']) {
          await gcAbre(t); await espera(60);
          const h = q('.main .side > .cal > .calhead'), kids = [...h.children].filter(seVe), nav = h.querySelector('.cnav');
          ok(kids.length >= 3 && seVe(nav) && seVe(h.querySelector('.cfold.kvf')), `${w}, ${t}: la fila: ${kids.map(k => k.className).join(' | ')}`);
          const primera = estrecha ? [h.querySelector('.cfold.kvf'), h.querySelector('.kv-tabs')] : kids;   // narrow: the fold and its tabs in the first row; its web's indicator and «‹ mes ›» may go under them
          for (const k of primera) cerca(mid(k), mid(kids[0]), 2, `${w}, ${t}: ${k.className} fuera de la fila`);
          if (estrecha && mid(nav) > mid(kids[0]) + 2) { const r = nav.getBoundingClientRect(), hr = h.getBoundingClientRect(); ok(r.top >= kids[0].getBoundingClientRect().bottom - 1 && hr.right - r.right < 24, `${w}, ${t}: «‹ mes ›» abajo, pero no en su fila a la derecha`); }
          const tt = [...h.querySelectorAll('.kvt')]; ok(tt.length === 3 && tt.every(x => Math.abs(mid(x) - mid(tt[0])) < 1 && x.scrollWidth <= x.clientWidth + 1), `${w}, ${t}: las pestañas se parten o se cortan`);
          ok(h.scrollWidth <= h.clientWidth + 1, `${w}, ${t}: la fila se sale (${h.scrollWidth} frente a ${h.clientWidth})`);
          const cm = h.querySelector('.cmes'); ok(cm.scrollWidth <= cm.clientWidth + 1, `${w}, ${t}: el mes se corta`);
        }
      });
    } finally { await gcFin(); }
  });
  prueba('GC7', 'En una ventana que mira (D-549, D-559): las pestañas se pueden pulsar (solo miran) y lo de dentro y el punto se ponen al día cuando otra ventana cambia un pago', async () => {
    await gcBase();
    try {
      await hasta(() => gcPunto() === 'pend · Pendiente · 16 nov', 3000, 'el punto');
      await vvOtra();
      const p = await gcAbre('pagos'); ok(/Pendiente · vence el 16 nov/.test(p.textContent), 'mirando, «Pagos»: ' + p.textContent);
      // the other window marks it paid: it writes in IndexedDB and says so by its channel
      const rec = { ...CB().vivos(CLIENTE).find(r => r.factura === 'GC-2026-11'), cobrada: '2026-11-12', at: new Date(Date.now() + 1000).toISOString() };
      await vbPon('cobros', rec.id, rec);
      const bc = new W.BroadcastChannel('mesa-cobros'); bc.postMessage({ t: 'cobros' }); bc.close();
      await hasta(() => gcPunto() === '' && /Cobrada · 12 nov/.test(gcPanel() && gcPanel().textContent), 4000, 'mirando, al día: ' + gcPunto());
      const pq = await gcAbre('porque'); ok(/Noviembre baja el ritmo/.test(pq.textContent), 'mirando, «Por qué»');
      await gcAbre('cal');
    } finally { await vvUsar(); await gcFin(); }
  });
  prueba('GC8', 'Lo que dejó la revisión del lote 3 (D-577, D-578), en «Pagos»: un tramo sin factura cuyo día pasó, «Sin emitir · con retraso» en rojo (punto y fila); los pagos agrupados por mes; «Cómo fue», el bloque del lado de «Vista cliente»', async () => {
    await gcBase({ cobros: [gcF('2026-09', '2026-09-03'), gcF('2026-10', '2026-10-05')], resumen: true });
    try {
      await hasta(() => gcPunto(), 3000, 'el punto');
      igual(gcPunto(), 'tarde · Sin emitir · con retraso', 'noviembre sin factura y su día pasado');
      const g = await gcAbre('pagos');
      const nov = [...g.querySelectorAll('.ifp-e')].find(x => /Sin emitir/.test(x.textContent));
      ok(nov && nov.classList.contains('ifp-tarde') && W.getComputedStyle(nov).color === W.getComputedStyle(gcTab('pagos').querySelector('.kvt-d')).backgroundColor, 'su fila, sin el rojo del punto: ' + (nov && nov.className));
      igual([...g.querySelectorAll('.ifp-pg > .ifp-m')].map(x => x.classList.contains('ifp-g')), [false, true, true], 'los meses sin agrupar');
      igual(W.getComputedStyle(g.querySelectorAll('.ifp-pg > .ifp-e')[1]).marginTop, '8px', 'el aire entre meses');
      const cf = (await gcAbre('porque')).querySelector('.if-cf'); ok(cf && cf.querySelectorAll('.if-fs > .if-f').length === 4, '«Cómo fue», sus cuatro fichas');
      const mio = cf.outerHTML; await vistaCliente(true); await espera(150);
      const lado = q('.main > .vc-lado .if-cf'); ok(lado && lado.outerHTML === mio, '«Cómo fue» no es el del lado de «Vista cliente»');
    } finally { await gcFin(); }
  });
  prueba('GC9', 'Los arreglos de la revisión funcional del lote 3 (D-577, D-578), en «Pagos»: una factura de seis meses y un cobro puntual dicen qué son; sin acuerdo, con facturas, hay «Pagos»; un puntual sin fechas, en el mes en que se creó; un acuerdo sin «Cubre desde» no inventa meses antes de su primera factura; sin cambios no se dibuja otra vez (ni con comillas en el porqué); un pago que cambia con el foco en su panel lo deja ahí', async () => {
    const PQ = { partes: [1, 2, 3, 4, 5].map(i => ({ t: 'Parte ' + i, x: 'El «mes» de "prueba" y l\'oficina: una frase larga que ocupa casi una línea entera y sigue.' })) };
    await gcBase({ acu: null, porque: PQ, cobros: [gcF('2026-07', '2026-07-03', { hasta: '2026-12', importe: 3000 }),
      { cliente: CLIENTE, periodo: '', concepto: 'Sesión GC9', importe: 180, factura: 'GC9-P', emitida: '2026-11-05', vence: '2026-11-20' },
      { cliente: CLIENTE, periodo: '', concepto: 'Sin fecha GC9', importe: 50, factura: 'GC9-S' }] });
    try {
      await hasta(() => gcPunto(), 3000, '«Pagos» sin acuerdo');
      igual(gcPunto(), 'pend · Pendiente · 20 nov', 'sin acuerdo, con facturas: la más urgente');
      const sf = CB().vivos(CLIENTE).find(r => r.factura === 'GC9-S'); ok(sf && sf.creada, 'el puntual sin fechas, sin «creada»: ' + json(sf));
      ok(gcK(CB().pagosMes(CLIENTE, sf.creada.slice(0, 7), '2026-11-12')).some(x => x[0] === 'GC9-S'), 'el puntual sin fechas, en ningún mes');
      const g = await gcAbre('pagos');
      const qs = [...g.querySelectorAll('.ifp-q')].map(x => x.textContent);
      ok(qs.includes('Sesión GC9') && qs.some(x => /julio – diciembre/i.test(x)), 'lo que es cada pago: ' + json(qs));
      // nothing changes: the same panel and header (also with quotes in the porqué)
      for (const t of ['porque', 'pagos']) {
        const p0 = await gcAbre(t), h0 = q('.main .side > .cal > .calhead');
        M.calendario.kvAlDia(); M.calendario.kvAlDia(); await espera(80);
        ok(gcPanel() === p0 && q('.main .side > .cal > .calhead') === h0, t + ': se dibuja otra vez sin cambiar nada');
        M._in.render(); await espera(80); ok(gcPanel() === p0, t + ': redibujar el calendario cambia su panel');
      }
      // a payment changes with the focus on the panel: drawn again, the focus stays
      gcPanel().focus(); ok(D.activeElement === gcPanel(), 'el foco en el panel');
      const r1 = await M.cobros.cargar([gcCobrada('GC9-P', '2026-11-12')]); ok(r1 && r1.ok, json(r1));
      await hasta(() => /Cobrada · 12 nov/.test(gcPanel() && gcPanel().textContent), 3000, '«Pagos» al día');
      ok(D.activeElement === gcPanel(), 'redibujado, el foco se fue del panel: ' + (D.activeElement && D.activeElement.className));
    } finally { await gcFin(); }
    // an agreement without «Cubre desde»: nothing before its first invoice of a month (without any, before this month)
    await gcBase({ acu: { desde: undefined }, porque: null, cobros: [gcF('2026-09', '2026-09-03'), gcF('2026-10', '2026-10-05')] });
    try {
      const qa0 = (await M.cobros.acuerdos(CLIENTE))[0]; ok(qa0 && !qa0.desde, 'el acuerdo sin «desde»: ' + json(qa0));
      igual(gcK(CB().pagosMes(CLIENTE, '2026-08', '2026-11-12')), [], 'agosto, antes de su primera factura');
      igual(gcK(CB().pagosMes(CLIENTE, '2026-11', '2026-11-12')), [['sin factura', 'sinemitir']], 'noviembre');
      await M._test.cobBorrarTodo(); const a2 = await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 500, dia: 1, plazo: 15 }); ok(a2 && a2.ok, json(a2));
      igual(gcK(CB().pagosMes(CLIENTE, '2026-10', '2026-11-12')), [], 'sin facturas, octubre');
      igual(gcK(CB().pagosMes(CLIENTE, '2026-11', '2026-11-12')), [['sin factura', 'sinemitir']], 'sin facturas, noviembre');
    } finally { await gcFin(); }
  });
  // From the review of lot 3, what Kevin chose (D-611): the amount of an invoice of several months, grey in the months that aren't
  // its own; and the payment line of the personal page (and the iPhone) with the order of the month's payment
  prueba('GC10', 'Una factura de varios meses en «Pagos» (D-611): en los meses que no son el suyo, su importe en gris (el de toda la factura, ya dicho en su mes); en el suyo y en la de un mes, como siempre', async () => {
    await gcBase({ acu: null, porque: null, cobros: [gcF('2026-07', '2026-07-03', { hasta: '2026-12', importe: 3000 }), gcF('2026-11')] });
    try {
      const fl = m => (M.cobrosUI.delMes(CLIENTE, m).filas || []).map(f => [f.imp, !!f.otro]);
      igual(fl('2026-07'), [['3000 €', false]], 'julio, su mes');
      igual(fl('2026-11'), [['500 €', false], ['3000 €', true]], 'noviembre: la de un mes y la de seis');
      const g = await gcAbre('pagos');
      const gris = W.getComputedStyle(g.querySelector('.ifp-pg .ifp-m')).color, tinta = W.getComputedStyle(g.querySelector('.ifp-pg .ifp-e:not(.ifp-hoy)')).color;
      ok(gris !== tinta, 'el gris y la tinta son el mismo color: ' + gris);
      const imps = [...g.querySelectorAll('.ifp-pg .ifp-i')].filter(x => x.textContent).map(x => [x.textContent, x.classList.contains('ifp-otro'), W.getComputedStyle(x).color === gris]);
      igual(imps, [['3000 €', true, true], ['3000 €', true, true], ['500 €', false, false], ['3000 €', true, true]], 'los importes de septiembre, octubre y noviembre');
    } finally { await gcFin(); }
  });
  prueba('GC11', 'La línea de cobro con el orden del pago del mes (D-611): un tramo sin factura cuyo día pasó va antes que un cobro pendiente, en la página personal como en el punto de «Pagos»; retrasada, lo primero', async () => {
    await gcBase({ porque: null, cobros: [gcF('2026-09', '2026-09-03'), gcF('2026-10', '2026-10-05'),
      { cliente: CLIENTE, periodo: '', concepto: 'Sesión GC11', importe: 180, factura: 'GC11-P', emitida: '2026-11-05', vence: '2026-11-20' }] });
    try {
      await hasta(() => gcPunto(), 3000, 'el punto');
      igual(gcPunto(), 'tarde · Sin emitir · con retraso', 'el punto de noviembre');
      const L = CB().linea(CLIENTE); ok(L && L.k === 'sin' && /con retraso/.test(L.txt), 'la línea no dice lo del punto: ' + json(L));
      await paginaAbierta();
      const b = await hasta(() => q(`.pp-cob[data-c="${CLIENTE}"]`), 3000, 'la línea en la página personal');
      ok(b.classList.contains('sin') && /sin emitir/i.test(b.textContent) && /con retraso/.test(b.textContent), 'la página personal: ' + b.className + ' · ' + b.textContent);
      paginaCerrada();
      // a late one still goes before everything; without the late stretch, the pending payment
      const r1 = await M.cobros.cargar([{ cliente: CLIENTE, periodo: '', concepto: 'Vieja GC11', importe: 90, factura: 'GC11-V', emitida: '2026-10-01', vence: '2026-10-16' }]); ok(r1 && r1.ok, json(r1));
      igual(CB().linea(CLIENTE).k, 'tarde', 'una retrasada');
      const r2 = await M.cobros.cargar([gcCobrada('GC11-V', '2026-11-10'), gcF('2026-11')]); ok(r2 && r2.ok, json(r2));
      const L2 = CB().linea(CLIENTE); ok(L2 && L2.k === 'pend' && /16 nov/.test(L2.txt), 'con la de noviembre, la pendiente que vence antes: ' + json(L2));
    } finally { await gcFin(); }
  });
  // ---- /mesa-70 · lote 3 ----

  // ---- mesa-70 · lote 4 ----
  // El iPhone crea (D-580 a D-582): la barra de Tareas con sus cuatro tipos, su campana, la hoja de una sesión con su «Aviso» y la barra
  // del día en el calendario del mes de un cliente. Como un dedo: focus con su focusin (sin ventana, focus() no lo lanza), el texto con
  // su input e Intro en el campo que se ve (cada toque de tipo lo vuelve a dibujar)
  const gdGuardado = () => JSON.stringify({ ...W.localStorage, 'mesa-movil-nueva': undefined, 'mesa-movil-nueva-dia': undefined });   // elegir no escribe nada, salvo lo que está a medio escribir en la barra (D-896)
  const gdNb = (k = 't') => W.document.querySelector(`#movil .mv-nb[data-nb="${k}"]`);
  const gdIn = (k = 't') => W.document.querySelector(`#movil .mv-nb[data-nb="${k}"] [data-nueva]`);
  const gdFoco = (k = 't') => { const i = gdIn(k); i.focus(); i.dispatchEvent(new W.FocusEvent('focusin', { bubbles: true })); return i; };
  const gdEscribe = (t, k = 't') => { const i = gdFoco(k); i.value = t; i.dispatchEvent(new W.Event('input', { bubbles: true })); return i; };
  const gdTipo = (t, k = 't') => clicCara(`#movil .mv-nb[data-nb="${k}"] [data-ntipo="${t}"]`);
  const gdIntro = (k = 't') => gdIn(k).dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  const gdTipos = (k = 't') => [...gdNb(k).querySelectorAll('[data-ntipo]')].map(b => b.dataset.ntipo + (b.getAttribute('aria-checked') === 'true' ? '*' : ''));
  const gdVe = (k = 't') => !gdNb(k).querySelector('.mv-nb-tipos').hidden;
  const gdCola = k => JSON.parse(W.localStorage.getItem(k) || '[]');
  const gdCol = v => { const x = W.document.createElement('i'); x.style.color = `var(${v})`; W.document.getElementById('movil').append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };
  const gdFecha = async dia => { clicCara('#movil .mv-nb[data-nb="t"] [data-a="nfecha"]'); await hojaCara('[data-dia]', 'la hoja de la fecha'); clicCara(`#movil .hoja [data-dia="${dia}"]`); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'la fecha no se cerró'); await espera(60); };
  // con su icono (D-862): en una tarea, tocando su nombre (solo ese); en una sesión o una reunión, girando
  const gdCliente = async c => { clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(ruCol, 4000, 'la rueda del cliente'); await espera(60); await (ruCol().closest('.mv-vs') ? ruSolo : ruGira)(c ? (M._in.CL.find(x => x.id === c) || {}).name : 'Sin cliente'); clicCara('#movil .hoja [data-a2="listo"]'); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'el cliente no se cerró'); await espera(60); };
  // «¿Personal o trabajo?» (D-862), que sale con Intro si no se ha dicho para quién. Sin más, «Trabajo» y «Listo» con «Sin cliente» en el centro: la tarea de siempre
  const gdResponde = async (de = 'trabajo', ...quien) => {
    await hasta(() => W.document.querySelector('#movil .hoja.on [data-de="personal"]'), 3000, '«¿Personal o trabajo?»'); clicCara(`#movil .hoja.on [data-de="${de}"]`);
    if (de === 'trabajo') { await hasta(ruCol, 2500, 'la rueda «¿Para quién?»'); await espera(430); for (const t of quien) await ruToca(t); clicCara('#movil .hoja.on [data-de="listo"]'); }   // 430: lo que tarda en admitir otro toque (un doble toque no contesta dos veces)
    await ruCierra('contestar');
  };
  const gdCrea = async (...a) => { gdIntro(); await gdResponde(...a); };
  // la campana: su hoja, «Su propio aviso» con 1 h (lo de las tareas) y 1 día, y «Listo»
  const gdCampana = async (k = 't') => {
    clicCara(`#movil .mv-nb[data-nb="${k}"] [data-a="naviso"]`);
    const h = await hojaCara('[data-av-m="propio"]', 'la hoja de la campana'); await hasta(() => h.classList.contains('on'), 1500, 'la hoja abierta');
    h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(h).length, 1500, 'su propio aviso, dibujado');
    h.querySelector('[data-av-f="1d"]').click(); await espera(40);
    h.querySelector('[data-av-a="listo"]').click(); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, '«Listo» no la cerró'); await espera(60);
  };
  async function gdEnCara(fn) {
    const key = await tableroMovil(); await sinTareas(); await M._test.avBorrarTodo();
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try { relojEn('2026-11-05T09:00:00+01:00'); await M.movil.releer(); await fn(C, key); } finally { await C.fin(); }
      }, { w: 375, h: 812 });
    } finally { await sinTareas(); await yeFin(); }
  }

  prueba('GD1', 'La barra de Tareas crea lo suyo (D-580): sin «+ Nuevo» ni el botón de nota; al tocarla salen Tarea · Sesión · Reunión (sin Nota, D-765; Tarea elegida), de 44 px, que caben a 375 px; elegir uno no escribe nada y deja el teclado en el campo; vacía, tocar fuera los pliega; una tarea de texto largo se crea con Intro', async () => {
    await gdEnCara(async () => {
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]');
      ok(!W.document.querySelector('#movil [data-a="tnuevo"]') && !W.document.querySelector('#movil [data-a="nnota"]'), 'siguen «+ Nuevo» o el botón de nota');
      ok(!gdVe(), 'los tipos se ven sin tocar la barra');
      gdFoco(); ok(gdVe(), 'al tocarla no salen los tipos');
      igual(gdTipos(), ['tarea*', 'sesion', 'reunion'], 'los tipos de Tareas');   // al día a propósito (D-765): sin Nota
      const malos = [...gdNb().querySelectorAll('[data-ntipo]')].filter(b => { const d = diana(b); return d.w < 43.5 || d.h < 43.5 || b.scrollWidth > b.clientWidth + 1; }).map(b => b.dataset.ntipo);
      ok(!malos.length, 'un tipo de menos de 44 px o cortado a 375: ' + malos.join(', '));
      ok(W.document.documentElement.scrollWidth <= W.innerWidth, 'la página se sale de lado');
      const MEDIAS = 'GD1: la clienta prefiere los tonos cálidos';
      gdEscribe(MEDIAS);
      const esc = contarEscrituras(), ls0 = gdGuardado(), in0 = gdIn(), cont0 = in0.parentNode;
      // Safari cierra el teclado si el campo con el foco se cambia o se mueve, o si un toque en otro botón se lo quita
      const md = new W.MouseEvent('mousedown', { bubbles: true, cancelable: true });
      gdNb().querySelector('[data-ntipo="sesion"]').dispatchEvent(md);
      ok(md.defaultPrevented, 'tocar un tipo con el teclado abierto le quita el foco al campo (mousedown)');
      const md2 = new W.MouseEvent('mousedown', { bubbles: true, cancelable: true });
      W.document.querySelector('#movil main').dispatchEvent(md2);
      ok(!md2.defaultPrevented, 'un toque fuera de los tipos no deja quitar el foco');
      gdTipo('sesion'); await espera(30);
      igual(gdTipos(), ['tarea', 'sesion*', 'reunion'], 'Sesión no quedó elegida');
      ok(gdIn() === in0 && in0.parentNode === cont0 && in0.isConnected, 'elegir un tipo cambió o movió el campo (Safari cierra el teclado)');
      ok(gdIn().value === MEDIAS && gdNb().querySelector('[data-a="nfecha"]'), 'el campo perdió el texto o su fecha');
      igual(W.document.activeElement, gdIn(), 'elegir un tipo quitó el teclado del campo');
      igual([esc.total, gdGuardado()], [0, ls0], 'elegir un tipo escribió');
      gdEscribe(''); gdTipo('tarea'); await espera(30);
      // vacía, un toque fuera la pliega, después del toque (si no, lo de debajo sube y el clic cae en otra cosa); con texto, no
      const fuera = () => W.document.querySelector('#movil main'), pd = () => fuera().dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
      gdFoco(); pd(); await espera(30);
      ok(gdVe(), 'los tipos se pliegan en el pointerdown: lo de debajo sube antes del clic');
      fuera().dispatchEvent(new W.MouseEvent('click', { bubbles: true })); await espera(30);
      ok(!gdVe(), 'vacía, tocar fuera no plegó los tipos');
      gdFoco(); pd(); await espera(950); ok(!gdVe(), 'sin clic (al deslizar), no se plegaron');
      gdFoco(); pd(); gdNb().querySelector('[data-ntipo="sesion"]').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); gdTipo('sesion'); await espera(950);
      igual([gdVe(), gdTipos()[1]], [true, 'sesion*'], 'tocar la barra tras deslizar: se plegó o volvió a Tarea'); gdTipo('tarea'); await espera(30);
      gdFoco(); gdEscribe('a'); pd(); fuera().dispatchEvent(new W.MouseEvent('click', { bubbles: true })); await espera(30);
      ok(gdVe(), 'con texto, tocar fuera plegó los tipos');
      // elegir el tipo de su sitio no lo deja «elegido»: vacía, se pliega; y con otro elegido, al plegarse vuelve al de su sitio
      gdEscribe(''); gdTipo('reunion'); gdTipo('tarea'); await espera(30); pd(); fuera().dispatchEvent(new W.MouseEvent('click', { bubbles: true })); await espera(30);
      ok(!gdVe(), 'tras elegir Reunión y Tarea, vacía, no se plegó');
      gdFoco(); gdTipo('sesion'); await espera(30); pd(); fuera().dispatchEvent(new W.MouseEvent('click', { bubbles: true })); await espera(30);
      ok(!gdVe(), 'vacía con Sesión, no se plegó'); gdFoco(); igual([gdTipos()[0], gdIn().placeholder], ['tarea*', 'Nueva tarea para hoy'], 'al plegarse no volvió a Tarea');
      // con VoiceOver (sin teclado), el foco sigue en el tipo elegido
      { const tb = gdNb().querySelector('[data-ntipo="reunion"]'), tt = gdNb().querySelector('[data-ntipo="tarea"]'); tb.focus(); tb.click(); await espera(30);
        ok(gdNb().querySelector('[data-ntipo="reunion"]') === tb && gdNb().querySelector('[data-ntipo="tarea"]') === tt && tb.isConnected, 'elegir el tipo cambió sus botones (VoiceOver pierde su cursor)');
        igual([W.document.activeElement && W.document.activeElement.dataset.ntipo, tb.getAttribute('aria-checked'), tt.getAttribute('aria-checked')], ['reunion', 'true', 'false'], 'el foco o lo elegido, tras elegir el tipo'); gdTipo('tarea'); await espera(30); }
      // un texto largo: una tarea, sin salirse
      sinAviso(); const LARGO = 'Tarea GD1 ' + 'con un texto muy largo que no cabe en la barra '.repeat(8);
      gdEscribe(LARGO);
      ok(W.document.documentElement.scrollWidth <= W.innerWidth, 'el texto largo saca la página de lado');
      await gdCrea(); await hasta(async () => (await tareaDe(LARGO.trim())).length && /Guardado/.test(avisoCara()), 15000, 'la tarea larga');
      igual((await tareaDe(LARGO.trim()))[0].tipo, 'tarea', 'la tarea larga');
      // con algo escrito, cambiar de parte no cambia el tipo que se ve ni lo pierde; vacía, vuelve a Tarea (D-765)
      gdEscribe('Texto GD1'); gdTipo('reunion'); await espera(30);
      await irMovil('#tareas/semana', '#movil .mv-nb[data-parte="semana"] [data-nueva]'); await espera(60);
      gdFoco(); igual([gdTipos()[2], gdIn().value], ['reunion*', 'Texto GD1'], 'con texto, en otra parte cambió');
      gdEscribe(''); gdTipo('sesion'); await espera(30);
      await irMovil('#tareas', '#movil .mv-nb[data-parte="hoy"] [data-nueva]'); await espera(60);
      gdFoco(); igual(gdTipos()[0], 'tarea*', 'vacía, el tipo elegido siguió en otra parte');
    });
  });

  prueba('GD2', 'Una sesión o una reunión desde la barra (D-580): con Sesión, Intro abre su hoja con el nombre y la fecha de la barra (el nombre, hasta 120); «Cancelar» deja la barra como estaba; sin cliente lo pide («Elige su cliente.»); con el de la barra, lo trae; al crearla, la barra se vacía; la crea el núcleo (citaNueva)', async () => {
    await gdEnCara(async C => {
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]');
      gdEscribe('Sesión GD2'); await gdFecha('2026-11-12');
      gdTipo('sesion'); await espera(30); igual(gdIn().placeholder, 'Nueva sesión', 'el campo no dice «Nueva sesión»');   // con otro día elegido, sin «para hoy»: lo dice su botón (D-765)
      clicCara('#movil .mv-nb[data-nb="t"] [data-a="nfecha"]'); { const hf = await hojaCara('[data-dia="2026-11-12"]', 'la hoja de la fecha de la sesión'); igual(mvTxt(hf.querySelector('h2')), 'Fecha de la sesión', 'la hoja de la fecha'); }
      clicCara('#movil .hoja [data-dia="2026-11-12"]'); await espera(80);
      gdIntro(); let h = await hojaCara('[data-ct="txt"]', 'la hoja de la sesión');
      igual([mvTxt(h.querySelector('h2')), h.querySelector('[data-ct="txt"]').value, mvTxt(h.querySelector('[data-ct-abre="fecha"] .v')), mvTxt(h.querySelector('.ex'))], ['Nueva sesión', 'Sesión GD2', 'Jue 12 nov', 'Elige su cliente'], 'lo que trae de la barra');
      h.querySelector('[data-ct-a="no"]').click(); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, '«Cancelar» sin cambios no la cerró'); await espera(60);
      igual([gdIn().value, gdTipos()[1]], ['Sesión GD2', 'sesion*'], '«Cancelar» vació la barra');
      gdIntro(); h = await hojaCara('[data-ct="txt"]', 'la hoja otra vez');
      h.querySelector('[data-ct-a="si"]').click(); await espera(60);
      igual(mvTxt(W.document.querySelector('#movil .hoja .resp-err')), 'Elige su cliente.', 'sin cliente');
      await ruGira(NOMBRE);   // en rueda (D-800)
      C.corte.demora = 300; W.document.querySelector('#movil .hoja [data-ct-a="si"]').click(); await espera(60);
      igual(gdCola('mesa-movil-ops4').map(o => o.campo), ['citaNueva'], 'su operación');
      igual([gdIn().value, gdTipos()[0]], ['', 'tarea*'], 'al crearla la barra no se vació');
      C.corte.demora = 0; await xfGuardado('crear la sesión');
      const s = (await M._in.idbAll('tareas')).find(t => t.txt === 'Sesión GD2');
      ok(s && s.tipo === 'sesion' && s.fecha === '2026-11-12' && s.sesion.clase === 'fotovideo' && (s.clientes || [s.cliente]).includes(CLIENTE), 'la sesión creada: ' + json(s && { fecha: s.fecha, clase: s.sesion.clase, clientes: s.clientes }));
      // una reunión con el cliente de la barra y un nombre largo
      sinAviso(); const LARGO = 'Reunión GD2 ' + 'x'.repeat(200);
      gdEscribe(LARGO); await gdCliente(CLIENTE); gdTipo('reunion'); await espera(30);
      gdIntro(); h = await hojaCara('[data-ct="txt"]', 'la hoja de la reunión');
      igual([mvTxt(h.querySelector('h2')), mvTxt(h.querySelector('.ex')), h.querySelector('[data-ct="txt"]').value.length, mvTxt(h.querySelector('[data-ct-abre="fecha"] .v'))], ['Nueva reunión', NOMBRE, 120, 'Jue 5 nov'], 'la reunión con lo de la barra');   // al día a propósito (D-765): nace con el día de su parte
      h.querySelector('[data-ct-a="si"]').click(); await xfGuardado('crear la reunión');
      const r = (await M._in.idbAll('tareas')).find(t => t.tipo === 'sesion' && t.sesion.clase === 'reunion');
      ok(r && r.txt === LARGO.slice(0, 120) && r.sesion.visible === false && (r.clientes || [r.cliente]).includes(CLIENTE), 'la reunión creada: ' + json(r && { txt: r.txt.length, visible: r.sesion.visible }));
    });
  });

  prueba('GD3', 'La campana de la barra (D-581): solo con fecha y en una tarea; sin elegir, «Sin aviso» en --mute; su hoja es la de la fila «Aviso» y elegir no escribe nada; quitar la fecha quita lo elegido; al crear, la tarea y después su aviso (avisoCosa, atado a ella), aplicados en ese orden, y arriba los dos', async () => {
    await gdEnCara(async C => {
      await irMovil('#tareas/sinfecha', '#movil .mv-nb[data-nb="t"] [data-nueva]');   // al día a propósito (D-765): sin fecha de serie, en su parte
      const TXT = 'Tarea GD3 con aviso'; gdEscribe(TXT);
      ok(!W.document.querySelector('#movil [data-a="naviso"]'), 'sin fecha hay campana');
      await gdFecha('2026-11-04'); ok(/4 nov/.test(mvTxt(gdNb().querySelector('.nueva-meta [data-a="nfecha"]'))), 'no se pudo poner una fecha pasada');
      ok(!W.document.querySelector('#movil [data-a="naviso"]'), 'con una fecha pasada hay campana (su aviso no llegaría)');
      await gdFecha('2026-11-12');
      let b = W.document.querySelector('#movil [data-a="naviso"]'); ok(b, 'con fecha no sale la campana');
      igual([mvTxt(b), b.classList.contains('mv-nb-avno'), W.getComputedStyle(b).color, b.getAttribute('aria-label')], ['Sin aviso', true, gdCol('--mute'), 'Aviso: Como las tareas\u00a0· apagado'], 'la campana sin elegir');
      const d = diana(b); ok(d.h >= 43.5, 'la campana de ' + Math.round(d.h) + ' px de alto');
      gdTipo('sesion'); await espera(30); ok(!W.document.querySelector('#movil [data-a="naviso"]'), 'una sesión con campana (la lleva su hoja)'); gdTipo('tarea'); await espera(30);
      const esc = contarEscrituras(), ls0 = gdGuardado();
      await gdCampana();
      igual([esc.total, gdGuardado()], [0, ls0], 'elegir el aviso escribió');
      b = W.document.querySelector('#movil [data-a="naviso"]');
      igual([mvTxt(b), b.classList.contains('mv-nb-avno')], ['1 h antes +1', false], 'la campana con lo elegido');
      // quitar la fecha quita lo elegido
      clicCara('#movil .mv-nb[data-nb="t"] [data-a="nfecha"]'); await hojaCara('[data-a2="sin"]', 'la hoja de la fecha'); clicCara('#movil .hoja [data-a2="sin"]'); await espera(80);
      ok(!W.document.querySelector('#movil [data-a="naviso"]'), 'sin fecha sigue la campana');
      await gdFecha('2026-11-12'); igual(mvTxt(W.document.querySelector('#movil [data-a="naviso"]')), 'Sin aviso', 'lo elegido volvió con la fecha');
      await gdCampana(); await gdCliente(CLIENTE);
      const aplica = [], ap0 = M._in.movil.aplicar; M._in.movil.aplicar = op => { aplica.push(op.campo); return ap0(op); };   // el orden en que el iPhone las aplica
      C.corte.demora = 300; sinAviso(); gdIntro(); await espera(60);
      const t = gdCola('mesa-movil-ops'), a = gdCola('mesa-movil-ops6');
      igual(t.map(o => o.campo), ['tareaNueva'], 'la operación de la tarea');
      const id = t[0].valor.id;
      igual(a.map(o => [o.campo, o.slot, o.valor, o.tras]), [['avisoCosa', 'tar|' + id, { cuando: ['1h', '1d'] }, t[0].id]], 'su aviso, atado a ella');
      ok(t[0].at <= a[0].at, 'la tarea no va antes que su aviso');
      igual([gdIn().value, !!W.document.querySelector('#movil [data-a="naviso"]')], ['', false], 'la barra no se vació');
      C.corte.demora = 0; await yeGuardado('«Guardado»'); M._in.movil.aplicar = ap0;
      igual(aplica, ['tareaNueva', 'avisoCosa'], 'el orden en que se aplican');
      const r = await M._in.idbGet('tareas', id);
      igual([r && r.txt, r && r.fecha, r && r.cliente], [TXT, '2026-11-12', CLIENTE], 'la tarea creada');
      igual(M.avisos.propio('tar|' + id), ['1h', '1d'], 'su aviso');
      const kt = C.sv.reg.get('tareas|' + id), ka = [...C.sv.reg.values()].find(x => x.almacen === 'avisos' && String(x.clave).includes(id));
      ok(kt && ka && kt.valor.fecha === '2026-11-12' && json(ka.valor.cuando) === json(['1h', '1d']), 'arriba no están los dos (lo que baja el Mac): ' + json([!!kt, ka && ka.valor]));
    });
  });

  prueba('GD4', 'Sin conexión, la tarea y su aviso esperan juntos (D-581): «1 sin subir», una fila; «Descartar» quita los dos; «Subir encima» sube los dos; si la tarea no entra, su aviso no se aplica', async () => {
    await gdEnCara(async C => {
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]');
      const TXT = 'Tarea GD4 sin conexión';
      const crear = async () => { sinAviso(); gdEscribe(TXT); await gdFecha('2026-11-12'); await gdCampana(); C.corte.red = false; await gdCrea(); await hasta(() => /sin subir/.test(avisoCara()), 15000, 'el aviso sin conexión'); await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); };
      await crear();
      igual([gdCola('mesa-movil-ops').map(o => o.estado), gdCola('mesa-movil-ops6').map(o => o.estado)], [['quedo'], ['quedo']], 'no esperan los dos');
      const cara = () => W.document.getElementById('movil').innerText;
      ok(/1 sin subir/.test(cara()) && !/2 sin subir/.test(cara()), 'no dice «1 sin subir»');
      C.corte.red = true; clicCara('#movil [data-a="sinsubir"]'); let h = await hojaCara('[data-sub]', 'la hoja «Sin subir»');
      igual(h.querySelectorAll('[data-sub]').length, 1, 'el aviso va en otra fila');
      h.querySelector('[data-des]').click(); await espera(80);
      igual([W.localStorage.getItem('mesa-movil-ops'), W.localStorage.getItem('mesa-movil-ops6')], [null, null], '«Descartar» dejó algo');
      igual((await tareaDe(TXT)).length, 0, 'se creó lo descartado');
      await crear();
      C.corte.red = true; clicCara('#movil [data-a="sinsubir"]'); h = await hojaCara('[data-sub]', 'la hoja «Sin subir» otra vez');
      h.querySelector('[data-sub]').click(); await yeGuardado('subir encima');
      const r = (await tareaDe(TXT))[0]; ok(r, 'la tarea no subió');
      igual(M.avisos.propio('tar|' + r.id), ['1h', '1d'], 'su aviso no subió con ella');
      igual([W.localStorage.getItem('mesa-movil-ops'), W.localStorage.getItem('mesa-movil-ops6')], [null, null], 'la cola no se vació');
      // una tarea que no entra (su id no vale): su aviso, atado a ella, se va con ella sin aplicarse
      sinAviso(); const at = Date.now();
      W.localStorage.setItem('mesa-movil-ops', JSON.stringify([{ id: 'opgd4t1', campo: 'tareaNueva', valor: { id: 'tk_malo1', txt: 'GD4 mala', tipo: 'tarea', fecha: '2026-11-12' }, nombre: 'GD4 mala', at, estado: 'quedo' }]));
      W.localStorage.setItem('mesa-movil-ops6', JSON.stringify([{ id: 'opgd4a1', slot: 'tar|tk_malo1', campo: 'avisoCosa', valor: { cuando: ['1h'] }, visto: { cuando: null }, nombre: 'GD4 mala', tras: 'opgd4t1', at, estado: 'quedo' }]));
      M.movil._C.sinsubir(); h = await hojaCara('[data-sub]', 'la hoja con la mala');
      igual(h.querySelectorAll('[data-sub]').length, 1, 'la mala y su aviso no van juntos');
      h.querySelector('[data-sub]').click();
      await hasta(() => !M.movil._ST.guardando && !W.localStorage.getItem('mesa-movil-ops') && !W.localStorage.getItem('mesa-movil-ops6'), 15000, 'la cola con la mala');
      igual(M.avisos.propio('tar|tk_malo1'), null, 'se aplicó el aviso de una tarea que no entró');
      // la tarea no llega por un fallo pasajero: su aviso espera con ella sin aplicarse, y el aviso cuenta uno
      sinAviso(); const ap0 = M._in.movil.aplicar, vistos = [];
      M._in.movil.aplicar = op => { vistos.push(op.campo); return op.campo === 'tareaNueva' ? Promise.resolve({ error: 'sin turno' }) : ap0(op); };   // el aviso, aún sin tocar, cae en el «queda» del final
      try {
        gdEscribe('Tarea GD4 pasajera'); await gdFecha('2026-11-12'); await gdCampana(); await gdCrea();
        await hasta(() => !M.movil._ST.guardando && gdCola('mesa-movil-ops').length && /espera/.test(avisoCara()), 15000, 'la tarea pasajera');
      } finally { M._in.movil.aplicar = ap0; }
      igual(vistos, ['tareaNueva'], 'el aviso se aplicó sin su tarea');
      igual([gdCola('mesa-movil-ops').map(o => o.estado), gdCola('mesa-movil-ops6').map(o => o.estado)], [['quedo'], ['quedo']], 'no esperan los dos');
      ok(/\b1 cambio espera/.test(avisoCara()), 'el aviso cuenta el aviso aparte: ' + avisoCara());
      clicCara('#movil [data-a="sinsubir"]'); h = await hojaCara('[data-des]', 'la hoja con la pasajera'); h.querySelector('[data-des]').click(); await espera(80);
      igual([W.localStorage.getItem('mesa-movil-ops'), W.localStorage.getItem('mesa-movil-ops6')], [null, null], '«Descartar» de la pasajera dejó algo');
      // la misma tarea mientras otra igual se guarda no entra, y su aviso tampoco: sería el aviso de algo que no existe
      sinAviso(); C.corte.red = false;
      W.localStorage.setItem('mesa-movil-ops', JSON.stringify([{ id: 'opgd4t2', campo: 'tareaNueva', valor: { id: 'tkgd4dos01', txt: 'Tarea GD4 repetida', tipo: 'tarea', fecha: '2026-11-12' }, nombre: 'Tarea GD4 repetida', at: Date.now(), estado: 'nueva' }]));
      gdEscribe('Tarea GD4 repetida'); await gdFecha('2026-11-12'); await gdCampana(); await gdCrea();
      await hasta(() => !M.movil._ST.guardando, 15000, 'la repetida');
      igual([gdCola('mesa-movil-ops').map(o => o.id), gdCola('mesa-movil-ops6').length], [['opgd4t2'], 0], 'la repetida o su aviso entraron en la cola');
      W.localStorage.removeItem('mesa-movil-ops'); C.corte.red = true;
    });
  });

  prueba('GD5', 'La hoja de una sesión o una reunión nueva lleva su «Aviso» (D-581): solo con fecha, bajo «Hora»; «Como las sesiones» (o «las reuniones»); quitar la fecha lo devuelve a eso; al crear, la sesión y después su aviso, atado a ella', async () => {
    await gdEnCara(async C => {
      await irMovil('#tareas/sinfecha', '#movil .mv-nb[data-nb="t"] [data-nueva]');   // al día a propósito (D-765): sin fecha de serie, en su parte
      gdEscribe('Sesión GD5'); await gdCliente(CLIENTE); gdTipo('sesion'); await espera(30);
      gdIntro(); let h = await hojaCara('[data-ct="txt"]', 'la hoja de la sesión');
      const filas = () => [...W.document.querySelectorAll('#movil .hoja .grupo [data-ct-abre]')].map(x => x.dataset.ctAbre);
      igual(filas(), ['fecha', 'cliente'], 'sin fecha, sus filas');
      const dia = async d => { W.document.querySelector('#movil .hoja [data-ct-abre="fecha"]').click(); await espera(40); W.document.querySelector(`#movil .hoja [data-dia="${d}"]`).click(); await espera(40); };
      const dia2 = async d => { sinAviso(); gdEscribe('Sesión GD5 pasada'); gdTipo('sesion'); await espera(30); gdIntro(); await hojaCara('[data-ct="txt"]', 'la hoja de la sesión pasada'); await dia(d); };
      await dia('2026-11-12');
      igual(filas(), ['fecha', 'hora', 'aviso', 'cliente'], 'con fecha, el aviso bajo la hora');
      const av = () => mvTxt(W.document.querySelector('#movil .hoja [data-ct-abre="aviso"] .v'));
      igual(av(), 'Apagado Como las sesiones', 'su valor');
      W.document.querySelector('#movil .hoja [data-ct-abre="aviso"]').click(); await espera(40);
      h = W.document.querySelector('#movil .hoja'); igual(W.document.querySelectorAll('#movil .hoja').length, 1, 'otra hoja encima');
      h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(W.document.querySelector('#movil .hoja')).length, 1500, 'su propio aviso');
      ok(/Su propio aviso/.test(av()), 'la fila no dice «Su propio aviso»: ' + av());
      // quitar la fecha: vuelve a «Como las sesiones»
      W.document.querySelector('#movil .hoja [data-ct-abre="fecha"]').click(); await espera(40); W.document.querySelector('#movil .hoja [data-ct-dia=""]').click(); await espera(40);
      igual(filas(), ['fecha', 'cliente'], 'sin fecha sigue el aviso');
      await dia('2026-11-12'); igual(av(), 'Apagado Como las sesiones', 'lo elegido volvió con la fecha');
      W.document.querySelector('#movil .hoja [data-ct-abre="aviso"]').click(); await espera(40);
      W.document.querySelector('#movil .hoja [data-av-m="propio"]').click(); await hasta(() => yeMarcadas(W.document.querySelector('#movil .hoja')).length, 1500, 'su propio aviso otra vez');
      C.corte.demora = 300; sinAviso(); W.document.querySelector('#movil .hoja [data-ct-a="si"]').click(); await espera(60);
      const s = gdCola('mesa-movil-ops4'), a = gdCola('mesa-movil-ops6');
      igual(s.map(o => o.campo), ['citaNueva'], 'la operación de la sesión');
      igual(a.map(o => [o.campo, o.slot, o.tras]), [['avisoCosa', 'tar|' + s[0].valor.id, s[0].id]], 'su aviso, atado a ella');
      const cuando = a[0].valor.cuando;
      C.corte.demora = 0; await xfGuardado('crear la sesión');
      const r = (await M._in.idbAll('tareas')).find(t => t.txt === 'Sesión GD5');
      ok(r && r.id === s[0].valor.id && r.fecha === '2026-11-12', 'la sesión creada');
      igual(M.avisos.propio('tar|' + r.id), cuando, 'su aviso');
      // una reunión: «Como las reuniones»
      sinAviso(); gdEscribe('Reunión GD5'); await gdFecha('2026-11-13'); gdTipo('reunion'); await espera(30);
      gdIntro(); await hojaCara('[data-ct-abre="aviso"]', 'la hoja de la reunión');
      igual(av(), 'Apagado Como las reuniones', 'el aviso de una reunión');
      W.document.querySelector('#movil .hoja [data-ct-a="no"]').click(); await espera(60);
      // en lo que ya pasó, sin fila «Aviso» (su aviso no llegaría)
      await dia2('2026-11-04');
      igual(filas(), ['fecha', 'hora', 'cliente'], 'en una fecha pasada, la fila «Aviso»');
      W.document.querySelector('#movil .hoja [data-ct-a="no"]').click(); await espera(60);
    });
  });

  prueba('GD6', 'El calendario del mes de un cliente crea en el día elegido (D-582): bajo su lista, una barra con Tarea · Sesión · Reunión siempre encima del campo (sin fecha ni cliente que elegir: los de ese día y ese cliente) y la campana de una tarea en el campo, nada debajo de él; una tarea se crea con su día y su cliente; Sesión abre su hoja con su día y su cliente puestos; lo escrito no va a la barra de Tareas', async () => {
    await gdEnCara(async (C, key) => {
      await irMovil(`#mes/${key}/cal`, '#movil .cal');
      clicCara('#movil [data-a="dia"][data-d="2026-11-12"]'); await hasta(() => gdNb('d') && gdNb('d').dataset.dia === '2026-11-12', 3000, 'la barra del día');
      const nb = gdNb('d');
      igual([nb.dataset.cli, !!nb.querySelector('[data-a="nfecha"],[data-a="ncliente"]')], [CLIENTE, false], 'su cliente, o con fecha o cliente que elegir');
      // al final de su página: nada suyo debajo del campo (con el teclado abierto, iOS deja a la vista el campo)
      igual([gdVe('d'), [...nb.children].map(x => x.className), !!nb.querySelector('.nueva [data-a="naviso"]')], [true, ['seg mv-nb-tipos', 'nueva'], true], 'sus tipos encima del campo y su campana en él');
      igual(gdTipos('d'), ['tarea*', 'sesion', 'reunion'], 'sus tipos');
      igual([gdIn('d').placeholder, gdIn('d').getAttribute('aria-label')], ['Tarea para el jue 12', 'Tarea para el jue 12'], 'el campo del día no dice su día');
      const cb = nb.querySelector('[data-a="naviso"]'); igual([cb.getAttribute('aria-label'), cb.classList.contains('puesta')], ['Aviso: Como las tareas\u00a0· apagado', false], 'su campana');
      await gdCampana('d'); ok(gdNb('d').querySelector('[data-a="naviso"]').classList.contains('puesta'), 'con su propio aviso, la campana no se marca');
      gdTipo('sesion', 'd'); await espera(30); ok(!gdNb('d').querySelector('[data-a="naviso"]'), 'una sesión con campana');
      igual(gdIn('d').placeholder, 'Sesión el jue 12', 'el campo de una sesión del día');
      { const m = W.document.querySelector('#movil main'); m.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); m.dispatchEvent(new W.MouseEvent('click', { bubbles: true })); await espera(950); }
      igual([gdVe('d'), gdTipos('d')[1]], [true, 'sesion*'], 'la barra del día se plegó o volvió a Tarea al tocar fuera'); gdTipo('tarea', 'd'); await espera(30);
      ok(parseFloat(W.getComputedStyle(gdIn('d')).fontSize) >= 16 && [...gdNb('d').querySelectorAll('[data-ntipo], [data-a="naviso"]')].every(b => { const d = diana(b); return d.h >= 43.5 && d.w >= 43.5; }), 'el campo de menos de 16 px, o un tipo o la campana de menos de 44');
      gdEscribe('Tarea GD6', 'd'); gdIntro('d');
      await hasta(async () => (await tareaDe('Tarea GD6')).length && /Guardado/.test(avisoCara()), 15000, 'la tarea del día');
      ok(/Guardado en Tareas, para el jue 12\./.test(avisoCara()), 'la tarea del día no dice dónde está: ' + avisoCara());
      const t = (await tareaDe('Tarea GD6'))[0]; igual([t.tipo, t.fecha, t.cliente], ['tarea', '2026-11-12', CLIENTE], 'la tarea del día');
      igual(M.avisos.propio('tar|' + t.id), ['1h', '1d'], 'su aviso');
      igual(gdIn('d').value, '', 'la barra del día no se vació');
      // una sesión: su hoja, con el día y el cliente puestos (sin fila de cliente)
      sinAviso(); gdEscribe('Sesión GD6', 'd'); const dIn = gdIn('d'); gdTipo('sesion', 'd'); await espera(30);
      igual(gdIn('d').value, 'Sesión GD6', 'elegir el tipo perdió el texto');
      ok(gdIn('d') === dIn && dIn.isConnected, 'elegir el tipo cambió el campo del día (Safari cierra el teclado)');
      gdIntro('d'); const h = await hojaCara('[data-ct="txt"]', 'la hoja de la sesión del día');
      igual([mvTxt(h.querySelector('.ex')), mvTxt(h.querySelector('[data-ct-abre="fecha"] .v')), !!h.querySelector('[data-ct-abre="cliente"]')], [NOMBRE, 'Jue 12 nov', false], 'la hoja con su día y su cliente');
      h.querySelector('[data-ct-a="si"]').click(); await xfGuardado('crear la sesión del día');
      ok(/Guardado en Tareas, para el jue 12\./.test(avisoCara()), 'la sesión del día no dice dónde está: ' + avisoCara());
      const s = (await M._in.idbAll('tareas')).find(x => x.txt === 'Sesión GD6');
      ok(s && s.tipo === 'sesion' && s.fecha === '2026-11-12' && (s.clientes || [s.cliente]).includes(CLIENTE), 'la sesión del día');
      // un día que ya pasó: sin campana (su aviso no llegaría)
      clicCara('#movil [data-a="dia"][data-d="2026-11-04"]'); await hasta(() => gdNb('d') && gdNb('d').dataset.dia === '2026-11-04', 3000, 'la barra de un día pasado');
      ok(gdIn('d') && !gdNb('d').querySelector('[data-a="naviso"]'), 'en un día pasado hay campana');
      // lo escrito en el día no va a la barra de Tareas
      gdEscribe('Solo del día', 'd');
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]');
      igual(gdIn().value, '', 'lo escrito en el día salió en Tareas');
    });
  });
  // ---- /mesa-70 · lote 4 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
