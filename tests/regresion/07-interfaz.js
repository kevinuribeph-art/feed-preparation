'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- cambios de interfaz (mesa 4.04, D-133 a D-138) ----------
  prueba('I1', 'Sin el texto «Arrastra cada foto a su casilla…» bajo la bandeja del tablero (D-133)', async () => {
    await tablero([pub(1)]);
    await M.addFiles([await foto('i1.jpg')]);
    await hasta(() => q('.side .tray .tgrid img'), 3000, 'la foto en la bandeja');
    ok(!q('.side .tray .hint') && !/Arrastra cada foto/.test(q('.side .tray').textContent), 'sigue el texto de ayuda bajo la bandeja');
  });

  prueba('I2', 'Sin «Arrastra la foto para reencuadrar» bajo la foto ni la ayuda «· clic: a esta diapositiva…» en la bandeja del editor; se queda «Se ve entera: usa el zoom…» (D-133)', async () => {
    await tablero([pub(1), pub(2), pub(3, 'Carrusel')]);
    await poner('r1', [await foto('i2h.jpg', 1000, 2000)]);   // muy alta en 4:5: se reencuadra arrastrando, no hace falta decirlo
    await poner('r2', [await foto('i2v.jpg')]);                // 4:5 en 4:5: se ve entera, el zoom es lo que reencuadra
    M._in.openDetail('r1', 0);
    let h = await hasta(() => q('.detail .phint'), 3000, 'la línea bajo la foto');
    await espera(150);
    igual([q('.detail .phint').textContent, W.getComputedStyle(q('.detail .phint')).display], ['', 'none'], 'la foto que se reencuadra arrastrando');
    M._in.openDetail('r2', 0);
    h = await hasta(() => q('.detail[data-slot="r2"] .phint'), 3000, 'la línea bajo la otra foto');
    await hasta(() => /Se ve entera/.test(q('.detail .phint').textContent), 2000, '«Se ve entera…»');
    ok(W.getComputedStyle(q('.detail .phint')).display !== 'none', '«Se ve entera…» no se ve');
    M._in.closeDetail();
    await poner('r3', [await foto('i2a.jpg'), await foto('i2b.jpg')]);
    await M.addFiles([await foto('i2c.jpg')]);
    await abrirEditor('r3', 0); if (!ed().trOpen) accion('bandeja');
    const c = await hasta(() => q('.lb-trh') && q('.lb-tray img') && q('.lb-trh'), 4000, 'la cabecera de la bandeja del editor');
    ok(!/clic: a esta diapositiva|arrástrala|suelta aquí fotos/.test(c.textContent), 'sigue la ayuda en la bandeja del editor: ' + c.textContent);
    ok(!q('.lb-trh b') && !/Bandeja/.test(c.textContent), 'en la raíz, con la fija sola, la cabecera lleva la ruta en texto (D-151: la dice la pestaña en uso)');
  });

  prueba('I3', '«Tema» al pie del menú del logo (D-381; antes el interruptor de D-134): tras una línea, tres botones juntos, Claro · Oscuro · Sistema, cada uno con su icono y el elegido marcado también sin color (levantado, en 600); encima del aviso del almacenamiento; con el teclado, ↑ ↓ lo cruzan como una sola parada (en el elegido) y ← → lo recorren; Intro elige', async () => {
    await tablero([pub(1)]); paginaCerrada(); await espera(20);
    const antes = W.localStorage.getItem('mesa-tema');
    try {
      W.localStorage.setItem('mesa-tema', 'oscuro'); M._in.tema.poner();
      const m = mcAbrir(); ok(m, 'sin el menú del logo');
      const g = m.querySelector('.cp-tema'), bs = g ? [...g.querySelectorAll('button')] : [];
      ok(g && g.getAttribute('role') === 'group' && g.previousElementSibling && g.previousElementSibling.tagName === 'HR', '«Tema» no va tras una línea, como un grupo');
      igual(bs.map(b => [b.textContent.trim(), b.getAttribute('role'), !!b.querySelector('svg')]), [['Claro', 'menuitemradio', true], ['Oscuro', 'menuitemradio', true], ['Sistema', 'menuitemradio', true]], 'los tres botones con su icono');
      ok(/Tema/.test(g.querySelector('.cp-tema-t').textContent) && g.getAttribute('aria-labelledby') === g.querySelector('.cp-tema-t').id, 'sin su título «Tema»');
      const cs = b => W.getComputedStyle(b), on = bs[1], off = bs[0];
      igual(bs.map(b => b.getAttribute('aria-checked')), ['false', 'true', 'false'], 'no marca el elegido');
      ok(cs(on).boxShadow !== 'none' && cs(off).boxShadow === 'none' && cs(on).backgroundColor !== cs(off).backgroundColor && cs(on).fontWeight === '700' && cs(off).fontWeight === '400', 'el elegido no se marca también sin color: ' + json([cs(on).boxShadow, cs(on).fontWeight, cs(off).fontWeight]));   // al día a propósito (D-740): el elegido, en 700
      const r = bs.map(b => b.getBoundingClientRect()); ok(Math.abs(r[0].top - r[2].top) < 1 && r[1].left > r[0].right - 1 && r[2].left > r[1].right - 1, 'no van juntos en una fila');
      ok(m.getBoundingClientRect().right <= W.innerWidth, 'el menú se sale de la ventana');
      // con el teclado
      const foco = () => D.activeElement && (D.activeElement.dataset.tema || D.activeElement.firstChild.textContent.trim());
      [...m.querySelectorAll('[role="menuitem"]')].pop().focus();
      tecla('ArrowDown', { en: D.activeElement }); igual(foco(), 'oscuro', '↓ desde «Importar…» no va al elegido');
      tecla('ArrowRight', { en: D.activeElement }); igual(foco(), 'sistema', '→ no recorre el grupo');
      tecla('ArrowLeft', { en: D.activeElement }); tecla('ArrowLeft', { en: D.activeElement }); igual(foco(), 'claro', '← no recorre el grupo');
      tecla('ArrowDown', { en: D.activeElement }); igual(foco(), 'Nuevo cliente', '↓ desde el grupo no vuelve arriba');
      tecla('ArrowUp', { en: D.activeElement }); igual(foco(), 'oscuro', '↑ desde arriba no va al elegido');
      tecla('ArrowLeft', { en: D.activeElement }); D.activeElement.click(); await espera(20);
      igual([W.localStorage.getItem('mesa-tema'), D.documentElement.dataset.theme || '', foco()], ['claro', '', 'claro'], 'elegir con el teclado: el tema o el foco');
      mcCerrar(); await espera(20);
    } finally {
      if (antes == null) W.localStorage.removeItem('mesa-tema'); else W.localStorage.setItem('mesa-tema', antes);
      M._in.tema.poner(); mcCerrar();
    }
  });

  // los controles de la mesa (controles.js, D-135 y D-136): el nativo sigue en la página como fuente de verdad
  const gem = n => (M.controles ? M.controles.gemelo(n) : null);
  const capa = () => q('#mesa > .mx-pop.on');
  const teclaEn = (el, key, o = {}) => el.dispatchEvent(new W.KeyboardEvent('keydown', { key, shiftKey: !!o.shift, altKey: !!o.alt, bubbles: true, cancelable: true }));
  // en la batería la página no tiene el foco del sistema: focus() y blur() por código no lanzan sus eventos; se lanzan aquí
  const enfocar = el => { el.focus(); if (!D.hasFocus()) el.dispatchEvent(new W.FocusEvent('focus')); };
  const desenfocar = el => { el.blur(); if (!D.hasFocus()) el.dispatchEvent(new W.FocusEvent('blur')); };
  async function escribirEn(inp, txt) { enfocar(inp); inp.value = txt; inp.dispatchEvent(new W.Event('input', { bubbles: true })); teclaEn(inp, 'Enter'); await espera(60); }

  prueba('I4', 'Los desplegables de la ventana de una publicación son de la mesa: el nativo sigue oculto con su valor y su «change»; la lista sale en su capa, fuera de la ventana; ratón, teclado, Esc, clic fuera y deslizar (D-135)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    await poner('r1', [await foto('i4.jpg')]);
    await hasta(() => M.controles, 4000, 'controles.js');
    M._in.openDetail('r1', 0);
    let nat = await hasta(() => q('.detail .tysel') && gem(q('.detail .tysel')) && q('.detail .tysel'), 3000, 'el tipo con su desplegable');
    ok(qa('.detail select').every(s => gem(s)), 'un desplegable de la ventana sin el de la mesa');
    let g = gem(nat);
    ok(g === nat.nextElementSibling && g.matches('button.mx-sel[role="combobox"][aria-haspopup="listbox"]'), 'el de la mesa no va justo después del nativo');
    igual([nat.getAttribute('aria-hidden'), nat.tabIndex, nat.getBoundingClientRect().width <= 1], ['true', -1, true], 'el nativo no está oculto');
    igual([g.querySelector('.mx-t').textContent, g.getAttribute('aria-label'), g.getAttribute('aria-expanded')], ['Foto', 'Tipo de publicación', 'false'], 'lo que dice el desplegable');
    // con el ratón: la lista, fuera de la ventana, con las opciones del nativo y la elegida marcada
    g.click();
    let pop = await hasta(() => capa(), 2000, 'la lista abierta');
    igual([pop.getAttribute('role'), !!pop.closest('.card'), g.getAttribute('aria-expanded')], ['listbox', false, 'true'], 'la lista');
    igual([...pop.querySelectorAll('[role="option"]')].map(o => o.textContent), [...nat.options].filter(o => !o.hidden).map(o => o.textContent), 'las opciones no son las del nativo');
    igual(pop.querySelector('[aria-selected="true"]').textContent, 'Foto', 'la elegida');
    const r = pop.getBoundingClientRect();
    ok(r.left >= 0 && r.top >= 0 && r.right <= W.innerWidth && r.bottom <= W.innerHeight, 'la lista se sale de la página');
    [...pop.querySelectorAll('[role="option"]')].find(o => o.textContent === 'Carrusel').click();
    await hasta(() => slot('r1').type === 'Carrusel', 2000, 'el tipo cambiado con el ratón');
    await hasta(() => !capa(), 1000, 'la lista cerrada tras elegir');
    nat = await hasta(() => q('.detail .tysel') && gem(q('.detail .tysel')) && q('.detail .tysel'), 3000, 'la ventana redibujada');
    g = gem(nat);
    ok(D.activeElement === g, 'tras elegir, el foco no sigue en el desplegable');
    // con el teclado: ↓ abre, ↓ baja, Enter elige
    teclaEn(g, 'ArrowDown'); await hasta(() => capa(), 1000, 'abrir con ↓');
    ok(g.getAttribute('aria-activedescendant') && q('#' + g.getAttribute('aria-activedescendant')).textContent === 'Carrusel', 'aria-activedescendant no va a la elegida');
    teclaEn(g, 'ArrowUp'); teclaEn(g, 'Enter');
    await hasta(() => slot('r1').type === 'Foto', 2000, 'el tipo cambiado con el teclado');
    // Esc cierra la lista sin cambiar nada y sin cerrar la ventana
    nat = await hasta(() => q('.detail .tysel') && gem(q('.detail .tysel')) && q('.detail .tysel'), 3000, 'la ventana redibujada');
    g = gem(nat); g.focus();
    teclaEn(g, 'ArrowDown'); await hasta(() => capa(), 1000, 'abrir');
    teclaEn(g, 'ArrowDown'); teclaEn(g, 'Escape'); await espera(50);
    igual([!!capa(), slot('r1').type, !!dialogo()], [false, 'Foto', true], 'Esc');
    // un valor puesto por código se ve
    nat.value = 'Carrusel'; igual(g.querySelector('.mx-t').textContent, 'Carrusel', 'no sigue al nativo'); nat.value = 'Foto';
    // clic fuera y deslizar cierran
    g.click(); await hasta(() => capa(), 1000, 'abrir');
    D.body.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); await espera(30);
    ok(!capa(), 'un clic fuera no la cierra');
    g.click(); await hasta(() => capa(), 1000, 'abrir');
    q('.detail .pright').dispatchEvent(new W.Event('scroll')); await espera(30);
    ok(!capa(), 'deslizar no la cierra');
    // el estado: sus opciones desactivadas no se eligen
    const es = q('.detail .essel'), ge = gem(es);
    ge.click(); pop = await hasta(() => capa(), 1000, 'la lista del estado');
    const dis = [...es.options].filter(o => o.disabled && !o.hidden).map(o => o.textContent);
    igual([...pop.querySelectorAll('[aria-disabled="true"]')].map(o => o.firstChild.textContent), dis, 'las desactivadas');   // su texto, sin el destino en gris (D-191)
    if (dis.length) { const v0 = es.value; [...pop.querySelectorAll('[aria-disabled="true"]')][0].click(); await espera(30); igual(es.value, v0, 'se eligió una desactivada'); }
    M.controles.cerrar(); M._in.closeDetail();
  });

  prueba('I5', 'El desplegable de la fuente del editor es de la mesa, con sus grupos; con él en foco las flechas no mueven el texto (D-135)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('i5a.jpg'), await foto('i5b.jpg')]);
    await abrirEditor('r1', 0);
    accion('add-txt'); await dibujado();
    const t = compDe(0).els.find(e => e.t === 'texto'); ok(t && ed().sel === t.id, 'el texto nuevo no está elegido');
    // el texto nuevo se está escribiendo: al dar el foco a otro sitio termina y el panel se redibuja (también antes, con el nativo)
    enfocar(await hasta(() => gem(q('.lb-panel select[data-lb="font"]')), 3000, 'la fuente en el panel')); await espera(80);
    const nat = q('.lb-panel select[data-lb="font"]'), g = gem(nat); enfocar(g);
    g.click();
    const pop = await hasta(() => capa(), 1000, 'la lista de fuentes');
    igual([...pop.querySelectorAll('[role="group"]')].map(x => x.getAttribute('aria-label')), [...nat.querySelectorAll('optgroup')].map(x => x.label), 'los grupos');
    M.controles.cerrar(); g.focus();
    ok(g.isConnected, 'el panel se redibujó');
    const x0 = t.x;
    teclaEn(g, 'ArrowLeft'); teclaEn(g, 'ArrowRight'); teclaEn(g, 'Backspace');
    await espera(50);
    ok(compDe(0).els.some(e => e.id === t.id) && compDe(0).els.find(e => e.id === t.id).x === x0, 'una tecla con la fuente en foco movió o borró el texto');
    const o2 = [...nat.options].find(o => !o.selected && !o.disabled && o.value !== '-1');
    // con el Mac cargado el panel se redibuja más tarde (el texto nuevo que termina de escribirse) y `g` ya no está: la tecla, al de ahora
    const g2 = g.isConnected ? g : await hasta(() => gem(q('.lb-panel select[data-lb="font"]')), 3000, 'la fuente en el panel, redibujado'); if (g2 !== g) enfocar(g2);
    teclaEn(g2, 'ArrowDown'); await hasta(() => capa(), 1000, 'abrir' + (g2 !== g ? ' (tras redibujarse el panel)' : ''));
    capa().querySelector(`[data-i="${o2.index}"]`).click();
    await hasta(() => compDe(0).els.find(e => e.id === t.id).font && compDe(0).els.find(e => e.id === t.id).font.n === o2.textContent, 2000, 'la fuente elegida');
  });

  prueba('I6', 'La fecha de una publicación se escribe, se mueve con ↑ ↓ y se elige en un calendario de la mesa; fuera del tablero no cambia (D-136)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('i6.jpg')]);
    await hasta(() => M.controles, 4000, 'controles.js');
    M._in.openDetail('r1', 0);
    const nat = await hasta(() => q('.detail .dtin') && gem(q('.detail .dtin')) && q('.detail .dtin'), 3000, 'la fecha con su campo');
    const g = gem(nat), inp = g.querySelector('input.mx-in'), dia = () => M._in.localDay(slot('r1').date);
    ok(g.matches('.mx-f.mx-date') && inp.getAttribute('role') === 'combobox' && inp.getAttribute('aria-haspopup') === 'dialog', 'el campo de la fecha');
    igual([inp.value, nat.getAttribute('aria-hidden')], ['03/11/2026', 'true'], 'lo que dice');
    await escribirEn(inp, '5/11');
    igual([dia(), inp.value, M._in.localTime(slot('r1').date)], ['2026-11-05', '05/11/2026', '12:00'], 'escrita «5/11»');
    teclaEn(inp, 'ArrowUp'); igual(dia(), '2026-11-06', '↑'); teclaEn(inp, 'ArrowUp', { shift: true }); igual(dia(), '2026-11-13', '⇧↑');
    teclaEn(inp, 'ArrowDown'); igual([dia(), inp.value], ['2026-11-12', '12/11/2026'], '↓');
    await escribirEn(inp, '20 nov'); igual(dia(), '2026-11-20', 'escrita «20 nov»');
    await escribirEn(inp, 'esto no'); igual([dia(), inp.value], ['2026-11-20', '20/11/2026'], 'algo que no es una fecha');
    // el calendario: al pulsar el campo; los días fuera del tablero no se eligen
    inp.click();
    let pop = await hasta(() => capa(), 1000, 'el calendario');
    igual([pop.getAttribute('role'), !!pop.closest('.card'), pop.querySelector('[aria-selected="true"]').dataset.v, inp.getAttribute('aria-expanded')], ['dialog', false, '2026-11-20', 'true'], 'el calendario abierto');
    ok(nat.max && nat.min, 'la fecha de la publicación no lleva los días de su tablero');
    const fuera = [...pop.querySelectorAll('.mx-d')].filter(b => b.dataset.v > nat.max || b.dataset.v < nat.min);
    ok(fuera.length && fuera.every(b => b.disabled), 'un día fuera del tablero se puede elegir');
    igual(pop.querySelectorAll('.mx-d').length, 42, 'el mes no va en 6 semanas');
    pop.querySelector('.mx-d[data-v="2026-11-24"]').click();
    await hasta(() => dia() === '2026-11-24', 1000, 'el día pulsado');
    ok(!capa(), 'el calendario no se cierra tras elegir');
    // con el teclado: ⌥↓ entra en el calendario, → un día, Enter elige, Esc vuelve al campo sin cerrar la ventana
    inp.focus(); teclaEn(inp, 'ArrowDown', { alt: true });
    pop = await hasta(() => capa(), 1000, 'el calendario con ⌥↓');
    await hasta(() => D.activeElement && D.activeElement.dataset && D.activeElement.dataset.v === '2026-11-24', 1000, 'el foco en el día');
    teclaEn(D.activeElement, 'ArrowRight'); igual(D.activeElement.dataset.v, '2026-11-25', '→'); teclaEn(D.activeElement, 'Enter');
    await hasta(() => dia() === '2026-11-25', 1000, 'Enter');
    inp.click(); await hasta(() => capa(), 1000, 'abrir'); teclaEn(inp, 'ArrowDown', { alt: true }); await espera(30);
    teclaEn(D.activeElement, 'Escape'); await espera(30);
    igual([!!capa(), D.activeElement === inp, !!dialogo()], [false, true, true], 'Esc en el calendario');
    // una fecha fuera del tablero: no cambia y el campo vuelve a la suya al salir
    enfocar(inp); inp.value = '15/03/2027'; inp.dispatchEvent(new W.Event('input', { bubbles: true })); desenfocar(inp); await espera(80);
    igual([dia(), inp.value], ['2026-11-25', '25/11/2026'], 'fuera del tablero');
    // un paso desde fuera de sus días va al más cercano de ellos (revisión del lote 7)
    nat.value = M.controles._leerFecha('1/10/2026'); igual(inp.value, '01/10/2026', 'el campo no sigue al nativo');
    enfocar(inp); teclaEn(inp, 'ArrowUp'); igual(dia(), nat.min, '↑ desde antes del tablero no va a su primer día');
    M._in.closeDetail();
  });

  prueba('I7', 'La hora de una publicación se escribe, se mueve con ↑ ↓ a la hora de antes o de después de la lista (cada 15 min, con la exacta en su sitio) y se elige en la lista de la mesa (D-136)', async () => {
    await tablero([pub(1)]);
    await poner('r1', [await foto('i7.jpg')]);
    await hasta(() => M.controles, 4000, 'controles.js');
    M._in.openDetail('r1', 0);
    const nat = await hasta(() => q('.detail .tmin') && gem(q('.detail .tmin')) && q('.detail .tmin'), 3000, 'la hora con su campo');
    const inp = gem(nat).querySelector('input.mx-in'), hora = () => M._in.localTime(slot('r1').date);
    igual(inp.value, '12:00', 'lo que dice'); inp.focus();
    teclaEn(inp, 'ArrowUp'); igual(hora(), '12:15', '↑'); teclaEn(inp, 'ArrowDown'); teclaEn(inp, 'ArrowDown'); igual(hora(), '11:45', '↓ ↓');
    teclaEn(inp, 'ArrowUp', { shift: true }); igual(hora(), '12:45', '⇧↑');
    await escribirEn(inp, '1937'); igual([hora(), inp.value], ['19:37', '19:37'], 'escrita «1937»');
    inp.click();
    const pop = await hasta(() => capa(), 1000, 'la lista de horas');
    const L = [...pop.querySelectorAll('[role="option"]')].map(o => o.textContent);
    igual([pop.getAttribute('role'), L.length, L.indexOf('19:37') === L.indexOf('19:30') + 1, L.indexOf('19:45') === L.indexOf('19:37') + 1, pop.querySelector('[aria-selected="true"]').textContent], ['listbox', 97, true, true, '19:37'], 'la lista conserva la hora exacta');
    teclaEn(inp, 'ArrowUp'); igual(hora(), '19:45', '↑ desde la exacta'); teclaEn(inp, 'ArrowDown'); igual(hora(), '19:30', '↓');
    [...capa().querySelectorAll('[role="option"]')].find(o => o.textContent === '09:00').click();
    await hasta(() => hora() === '09:00', 1000, 'la pulsada en la lista');
    ok(!capa(), 'la lista no se cierra tras elegir');
    await escribirEn(inp, '930'); igual(hora(), '09:30', 'escrita «930»');
    await escribirEn(inp, '25:00'); igual([hora(), inp.value], ['09:30', '09:30'], 'una hora que no existe');
    igual(M._in.localDay(slot('r1').date), '2026-11-03', 'cambiar la hora movió el día');
    M._in.closeDetail();
  });

  // ---------- secciones plegables del editor y del calendario (D-137) ----------
  const altoDe = el => el.getBoundingClientRect().height;
  async function muestras(fn, ms = 500) { const v = [], t0 = Date.now(); while (Date.now() - t0 < ms) { v.push(fn()); await espera(12); } v.push(fn()); return v; }
  prueba('I8', 'El panel de una diapositiva va en secciones plegables, una abierta a la vez y la última recordada en este navegador; se mueven con la altura y un segundo clic a mitad vuelve desde donde está; las de un elemento, también una a la vez (D-137, D-149)', async () => {
    const LS = 'mesa-lb-seccion', antes = W.localStorage.getItem(LS);
    try {
      W.localStorage.removeItem(LS);
      await tablero([pub(1, 'Carrusel')]);
      await poner('r1', [await foto('i8a.jpg'), await foto('i8b.jpg')]);
      await abrirEditor('r1', 0); ed().sel = null; ed().mas = []; accion('sl', { i: 0 });
      const secs = () => qa('.lb-panel > .lb-acc[data-acc]'), sec = k => q(`.lb-panel > .lb-acc[data-acc="${k}"]`), abiertas = () => secs().filter(s => s.classList.contains('on')).map(s => s.dataset.acc);
      await hasta(() => secs().length, 2000, 'las secciones');
      ok(['diapositiva', 'logos', 'fondo', 'velo', 'textura', 'rejilla', 'plantillas'].every(k => sec(k)), 'faltan secciones: ' + json(secs().map(s => s.dataset.acc)));
      igual(abiertas(), ['diapositiva'], 'sin nada recordado no empieza abierta «Diapositiva»');
      const h = k => sec(k).querySelector('.lb-acc-h'), cuerpo = k => sec(k).querySelector('.lb-acc-b');
      igual([h('diapositiva').getAttribute('aria-expanded'), h('fondo').getAttribute('aria-expanded'), W.getComputedStyle(cuerpo('fondo')).visibility], ['true', 'false', 'hidden'], 'títulos y cuerpos');
      ok(q('.lb-panel [data-lb="add-txt"]') && q('.lb-panel [data-lb="bg"]'), 'lo de una sección cerrada no está en la página');
      ok(/grid-template-rows/.test(W.getComputedStyle(cuerpo('fondo')).transitionProperty), 'no se mueve con la altura');
      await espera(200);                           // el editor redibuja su panel un momento después de cambiar de diapositiva
      h('fondo').click();
      igual(abiertas(), ['fondo'], 'abrir «Fondo» no cierra «Diapositiva»');
      igual(W.localStorage.getItem(LS), 'fondo', 'no se recuerda');
      const vf = await muestras(() => altoDe(cuerpo('fondo'))), lleno = vf[vf.length - 1];
      ok(vf.some(v => v > 1 && v < lleno - 1) && altoDe(cuerpo('diapositiva')) < 1, `no se abre poco a poco: ${json(vf.map(Math.round))}`);
      // a mitad, otro clic vuelve desde donde está, sin saltar
      h('fondo').click(); await espera(60); const a1 = altoDe(cuerpo('fondo'));
      h('fondo').click(); await espera(16); const a2 = altoDe(cuerpo('fondo'));
      ok(a1 > 1 && a1 < lleno && a2 > 1 && a2 < lleno, `un segundo clic a mitad salta: ${a1} → ${a2} de ${lleno}`);
      await espera(500); igual([abiertas(), W.localStorage.getItem(LS)], [['fondo'], 'fondo'], 'tras volver');
      // se recuerda al redibujar y al volver a abrir el editor
      accion('sl', { i: 1 }); await espera(30); igual(abiertas(), ['fondo'], 'otra diapositiva');
      M.libre.cerrar(); await abrirEditor('r1', 0); ed().sel = null; accion('sl', { i: 0 });
      await hasta(() => secs().length, 2000, 'las secciones de nuevo'); igual(abiertas(), ['fondo'], 'al volver a abrir el editor');
      h('fondo').click(); igual([abiertas(), W.localStorage.getItem(LS)], [[], '-'], 'cerrarla');
      // un elemento: sus secciones, también una a la vez (D-149; hasta la 4.06, cada plegable a su aire)
      W.localStorage.removeItem('mesa-lb-seccion-el');
      accion('add-txt'); await dibujado();
      ok(!q('.lb-panel > .lb-sec[data-acc]'), 'el panel de un elemento usa las secciones de la diapositiva');
      const pl = qa('.lb-panel > .lb-acc[data-pl]'); ok(pl.length >= 2, 'sin plegables en el elemento');
      pl.forEach(x => { if (!x.classList.contains('on')) x.querySelector('.lb-acc-h').click(); });
      igual(qa('.lb-panel > .lb-acc[data-pl].on').length, 1, 'las secciones de un elemento se abren a la vez');
    } finally { if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); W.localStorage.removeItem('mesa-lb-secciones'); W.localStorage.removeItem('mesa-lb-seccion-el'); }
  });

  prueba('I9', 'El calendario se pliega y se despliega con la altura, la misma curva que el editor; un segundo clic a mitad vuelve desde donde está (D-137)', async () => {
    const LS = 'mesa-cal-plegado', antes = W.localStorage.getItem(LS);
    try {
      await tablero([pub(1), pub(2)]);
      const cal = await hasta(() => { const c = q('.side > .cal'); return c && !c.hidden && c.querySelector('.cfold') && c; }, 3000, 'el calendario');
      if (cal.classList.contains('fold')) { cal.querySelector('.cfold').click(); await espera(700); }
      const abierto = altoDe(cal);
      cal.querySelector('.cfold').click();
      ok(cal.classList.contains('fold') && cal.classList.contains('cal-anim'), 'no se pliega con movimiento');
      await espera(120); const medio = altoDe(cal);
      await espera(600); const plegado = altoDe(cal);
      ok(!cal.classList.contains('cal-anim') && !cal.style.height, 'se queda a medias');
      ok(plegado < abierto && medio < abierto - 1 && medio > plegado + 1, `no se pliega poco a poco: ${abierto} → ${medio} → ${plegado}`);
      cal.querySelector('.cfold').click(); await espera(90); const b1 = altoDe(cal);
      cal.querySelector('.cfold').click(); await espera(16); const b2 = altoDe(cal);
      ok(b1 > plegado + 1 && Math.abs(b2 - b1) < (abierto - plegado) * 0.5, `un segundo clic a mitad salta: ${b1} → ${b2}`);
      await espera(700); igual([cal.classList.contains('fold'), Math.round(altoDe(cal))], [true, Math.round(plegado)], 'tras volver');
    } finally { if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
  });

  // ---------- la ventana de una publicación a dos columnas (D-138) ----------
  prueba('I10', 'La ventana de una publicación va en dos columnas a toda altura: la foto arriba del todo de la suya; título, fecha, hora, tipo y estado arriba de la de los campos, junto a la ×; «Etiquetar» y «Colaboradores» uno al lado del otro (D-138)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    await poner('r1', [await foto('i10a.jpg')]);
    await poner('r2', [await foto('i10b.jpg'), await foto('i10c.jpg')]);
    ok((await M.personas.cargar(CLIENTE, GEN)).ok, 'cargar las personas');
    try {
      for (const id of ['r1', 'r2']) {
        const per = await perVentana(id);
        const R = sel => q(sel).getBoundingClientRect(), card = R('.detail .card'), izq = R('.detail .pleft'), cab = R('.detail .phead'), col = R('.detail .pright'), x = R('.detail .phead > .x');   // en la cabecera desde D-142
        ok(q('.detail .pbody > .phead'), `${id}: la cabecera no va en el cuerpo de la ventana`);
        ok(R('.detail .stage').top - card.top < 40, `${id}: la foto no empieza arriba del todo (${Math.round(R('.detail .stage').top - card.top)} px)`);
        ok(izq.top - card.top < 2 && card.bottom - izq.bottom < 2, `${id}: la columna de la foto no va a toda altura`);
        ok(cab.left >= izq.right - 1 && cab.top - card.top < 2, `${id}: la cabecera no va arriba de la columna de los campos`);
        ok(x.top >= cab.top && x.bottom <= cab.bottom && x.left > R('.detail .phead h3').left, `${id}: la × no va junto a la cabecera`);
        ok(col.top >= cab.bottom - 1 && col.left >= izq.right - 1, `${id}: los campos no van debajo de la cabecera`);
        ['.dtin', '.tmin', '.tysel', '.essel'].forEach(s => { const e = q('.detail .phead ' + s); ok(e, `${id}: ${s} no está en la cabecera`); });
        igual(W.getComputedStyle(q('.detail .pright')).overflowY, 'auto', `${id}: la columna de los campos ya no se desliza entera (D-068)`);
        const [a, b] = qa('.detail .pper > .perrow').map(r => r.getBoundingClientRect());
        ok(a && b && Math.abs(a.top - b.top) < 2 && b.left >= a.right, `${id}: «Etiquetar» y «Colaboradores» no van uno al lado del otro`);
        ok(per.getBoundingClientRect().right <= col.right + 1, `${id}: los dos campos se salen de la columna`);
        M._in.closeDetail();
      }
    } finally { await M._test.perBorrar(); }
  });

  // ---------- 8 ajustes de interfaz (mesa 4.05, D-139 a D-146) ----------
  const LS_FIL = 'mesa-bandeja-filtro';
  prueba('J1', '«+ Diapositiva» en una línea y del tamaño de los botones pequeños, en la tira y en el panel sin diapositivas; conserva su título y lo que hace (D-139)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    await poner('r1', [await foto('j1a.jpg')]);
    const E = await abrirEditor('r1');
    const b = E.el.querySelector('.lb-list [data-lb="sl-add"]');
    ok(b, 'sin el botón en la tira');
    igual(b.textContent, '+ Diapositiva', 'el texto de la tira');
    ok(/solo con color de fondo/.test(b.title), 'perdió su título: ' + b.title);
    const r = b.getBoundingClientRect();
    ok(Math.abs(r.height - 32) < 0.6, 'no mide 32 px, como «+ Diapositiva» del diseñador: ' + r.height);   // desde la 4.13, 32 px (D-170; antes, el alto de los botones pequeños)
    igual([W.getComputedStyle(b).whiteSpace, W.getComputedStyle(b).fontSize], ['nowrap', '12px'], 'una línea, 12 px');
    ok(b.scrollWidth <= b.clientWidth + 1, `no cabe en una línea: ${b.scrollWidth} > ${b.clientWidth}`);
    const n = E.sl.length; b.click(); await dibujado();
    igual(ed().sl.length, n + 1, 'no añade una diapositiva');
    M.libre.cerrar();
    const E2 = await abrirEditor('r2');            // un carrusel sin fotos: el panel sin diapositivas
    if (!E2.sl.length) {
      const p2 = await hasta(() => q('.lb-panel [data-lb="sl-add"]'), 2000, 'el botón del panel sin diapositivas');
      igual(p2.textContent, '+ Diapositiva', 'el texto del panel');
      ok(Math.abs(p2.getBoundingClientRect().height - 32) < 0.6 && W.getComputedStyle(p2).whiteSpace === 'nowrap', 'el del panel no mide 32 px o no va en una línea');   // desde la 4.13, 32 px (D-170)
    }
    M.libre.cerrar();
  });

  prueba('J2', 'La cabecera del editor solo lleva el nombre, también la de una publicación diseñada (D-193); una historia, su nota (D-140)', async () => {
    await tablero([pub(1), pub(2, 'Reel'), pub(3, 'Carrusel')]);
    await poner('r1', [await foto('j2a.jpg')]);
    await poner('r2', [await foto('j2r.jpg', 1080, 1920)]);
    for (const id of ['r1', 'r2']) {
      const E = await abrirEditor(id);
      ok(!E.el.querySelector('.lb-ttl p'), `${id}: lleva una línea bajo el nombre: ${(E.el.querySelector('.lb-ttl p') || {}).textContent}`);
      ok(!/lo que no toques|Editar foto|Editar portada|Editar diapositivas/.test(E.el.querySelector('.lb-ttl').textContent), `${id}: la cabecera: ` + E.el.querySelector('.lb-ttl').textContent);
      igual(E.el.querySelector('.lb-ttl h3').textContent, slot(id).name, `${id}: el nombre`);
      M.libre.cerrar();
    }
    await conKitPrueba(async () => {
      await disenada('r3', [await foto('j2b.jpg', 1080, 1350), await foto('j2c.jpg', 1080, 1350)], textos('J2', 'Portada', 'Ficha'));
      M._in.openDetail('r3', 0);
      await pulsar('.detail [data-act="editar"]'); await abierto();
      ok(ed().dz, 'no se abrió como diseñada');
      ok(!ed().el.querySelector('.lb-ttl p'), 'la diseñada lleva una línea bajo el nombre (D-193 la quita): ' + (ed().el.querySelector('.lb-ttl p') || {}).textContent);
      await cerrarEd();
    });
    const h = M.hs.anadir(DIA(10), { note: 'Guion J2' });
    const H = await abrirEditor(h);
    igual(H.el.querySelector('.lb-ttl textarea.lb-guion').value, 'Guion J2', 'la historia perdió su nota');
    M.libre.cerrar();
  });

  prueba('J3', 'Las secciones plegables solo llevan su título, de 21 px (Capas, su número; Girar, sus grados); también los títulos del panel de un elemento (D-141)', async () => {
    const LS = 'mesa-lb-seccion', antes = W.localStorage.getItem(LS);
    try {
      W.localStorage.removeItem(LS);
      await tablero([pub(1, 'Carrusel')]);
      await poner('r1', [await foto('j3a.jpg'), await foto('j3b.jpg')]);
      await abrirEditor('r1', 0); ed().sel = null; ed().mas = []; accion('sl', { i: 0 });
      const secs = () => qa('.lb-panel > .lb-acc[data-acc]');
      await hasta(() => secs().length >= 7, 2000, 'las secciones');
      for (const s of secs()) {
        const h = s.querySelector('.lb-acc-h'), res = h.querySelector('.lb-acc-s');
        igual(W.getComputedStyle(h).fontSize, '21px', `${s.dataset.acc}: el tamaño del título`);
        if (s.dataset.acc === 'capas') ok(res && /^\d+$/.test(res.textContent), 'Capas no lleva su número: ' + (res && res.textContent));
        else ok(!res, `${s.dataset.acc} lleva un resumen: ${res && res.textContent}`);
      }
      igual(q('.lb-panel > .lb-acc[data-acc="velo"] .lb-acc-h').textContent.trim(), 'Velo', 'el título de Velo');
      ok(/^Diapositiva \d+$/.test(q('.lb-panel > .lb-acc[data-acc="diapositiva"] .lb-acc-h').textContent.trim()), 'el título de Diapositiva: ' + q('.lb-panel > .lb-acc[data-acc="diapositiva"] .lb-acc-h').textContent);
      q('.lb-panel > .lb-acc[data-acc="fondo"] .lb-acc-h').click();
      igual(W.localStorage.getItem(LS), 'fondo', 'abrir una sección ya no se recuerda');
      accion('add-txt'); await dibujado();
      igual(W.getComputedStyle(q('.lb-panel > .lb-sec > h4')).fontSize, '21px', 'el título del panel de un elemento');
      const pl = k => q(`.lb-panel > .lb-acc[data-pl="${k}"]`);
      ok(pl('medidas') && !pl('medidas').querySelector('.lb-acc-s'), 'Medidas exactas lleva resumen');
      ok(pl('girar') && /°/.test((pl('girar').querySelector('.lb-acc-s') || {}).textContent || ''), 'Girar perdió sus grados');
      igual(W.getComputedStyle(pl('medidas').querySelector('.lb-acc-h')).fontSize, '21px', 'el título de un plegable del elemento');
      M.libre.cerrar();
    } finally { if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
  });

  prueba('J5', 'Ventana de una publicación: «Fijar» en la cabecera, a la izquierda de la ×, con su texto dentro; EDITAR a la derecha, del color de «Añadir fotos», tan alto como fecha y tipo y alineado con la ×; Ubicación sola en su fila; Tab: Fijar, ×, EDITAR (D-142)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Reel')]);
    await poner('r1', [await foto('j5a.jpg'), await foto('j5b.jpg')]);
    M._in.openDetail('r1', 0);
    const d = await hasta(() => dialogo() && q('.detail .phead [data-act="editar"]') && dialogo(), 3000, 'la ventana con EDITAR en la cabecera');
    const R = sel => q(sel).getBoundingClientRect();
    const pin = q('.detail .phead .pinToggle');
    ok(pin && !q('.detail .pright .pinToggle'), '«Fijar» no está en la cabecera');
    igual([pin.getAttribute('role'), pin.getAttribute('aria-label')], ['switch', 'Fijar en el perfil'], 'el interruptor para el lector de pantalla');
    const x = R('.detail .phead > .x'), pr = R('.detail .pe-fijar'), t = R('.detail .phead h3'), ebt = q('.detail .phead [data-act="editar"]'), e = ebt.getBoundingClientRect(), f = R('.detail .pe-fila p');
    ok(pr.right <= x.left && Math.abs((pr.top + pr.bottom) / 2 - (x.top + x.bottom) / 2) < 3, '«Fijar» no va a la izquierda de la ×');
    ok(t.right <= pr.left, 'el título pisa «Fijar»');
    const vis = c => W.getComputedStyle(q('.detail .pe-fijar ' + c)).opacity;
    igual([q('.detail .pe-f0').textContent, q('.detail .pe-f1').textContent, pin.checked], ['Fijar', 'Fijada', false], 'los textos del interruptor');
    igual([vis('.pe-f0'), vis('.pe-f1')], ['1', '0'], 'apagado no dice «Fijar»');
    pin.click(); await espera(450);
    await hasta(() => q('.detail .pinToggle') && q('.detail .pinToggle').checked && (M._in.S.pins || []).includes('r1'), 2000, 'que se fije');
    igual([vis('.pe-f0'), vis('.pe-f1')], ['0', '1'], 'encendido no dice «Fijada»');
    q('.detail .pinToggle').click(); await hasta(() => !(M._in.S.pins || []).includes('r1'), 2000, 'que se quite la fijación');
    // EDITAR
    igual([ebt.textContent, W.getComputedStyle(ebt).textTransform, ebt.getAttribute('aria-label')], ['Editar', 'uppercase', 'Editar diapositivas'], 'el texto de EDITAR');
    ok(Math.abs(e.right - x.right) < 1.5, `EDITAR no se alinea con la ×: ${e.right} frente a ${x.right}`);
    const ancha = q('.detail .pe-fila').clientWidth > 338;   // estrecha: EDITAR debajo de los campos, a lo ancho
    igual(q('.detail .phead > .x').offsetParent, q('.detail .card'), 'la × ya no se sitúa en la ventana: se iría con el scroll');
    ok((ancha ? e.left >= f.right : e.top >= f.bottom) && e.top >= t.bottom, 'EDITAR pisa la fecha o el título: ' + json({ e: [e.left, e.top], f: [f.right, f.bottom], t: t.bottom, ancha }));
    if (ancha) ok(Math.abs(e.height - f.height) < 2 && e.height > 60 && e.height > e.width * 0.6, `EDITAR no es tan alto como las dos filas: ${e.height} / ${f.height}`);
    const add = q('.tray .btn[data-act="add"]'), cs = W.getComputedStyle(ebt), ca = W.getComputedStyle(add);
    igual([cs.backgroundColor, cs.color], [ca.backgroundColor, ca.color], 'EDITAR no es del color de «Añadir fotos»');
    // Ubicación, sola en su fila
    const fila = q('.detail .pdz'); ok(fila && fila.querySelector('.ubsel') && !fila.querySelector('[data-act="editar"]'), 'la fila de Ubicación lleva EDITAR');
    const ub = M.controles && M.controles.gemelo ? M.controles.gemelo(fila.querySelector('.ubsel')) : fila.querySelector('.ubsel');
    const ur = ub.getBoundingClientRect();
    ok([...fila.children].filter(c => c !== ub && c.offsetParent && !c.matches('.mx-nat, select')).every(c => c.getBoundingClientRect().top >= ur.bottom - 1), 'algo va al lado de Ubicación');
    // Tab
    const foco = [...q('.detail .phead').querySelectorAll('button, input, select, textarea, [tabindex]')].filter(c => c.tabIndex >= 0 && !c.disabled && c.offsetParent !== null);
    igual(foco.slice(0, 3).map(c => c.matches('.pinToggle') ? 'fijar' : c.matches('.x') ? 'x' : c.dataset.act || c.className), ['fijar', 'x', 'editar'], 'el orden del Tab');
    ok(D.querySelector('#mesa .detail .pbody').firstElementChild.matches('.phead'), 'la cabecera no va antes que la foto en el orden');
    M._in.closeDetail();
    // un reel sin foto: sin EDITAR y sin hueco
    M._in.openDetail('r2', 0); await hasta(() => dialogo(), 2000, 'la ventana del reel');
    ok(!q('.detail [data-act="editar"]') && !q('.detail .pe-fila.pe-con'), 'el reel sin portada tiene EDITAR');
    M._in.closeDetail();
  });

  prueba('J6', 'Sin interruptor claro / oscuro en la cabecera, ni con la página personal ni sin ella (D-381; antes centrado en su línea, D-143, y solo con la página, D-180): el tema va en el menú del logo', async () => {
    await paginaAbierta();
    try { await j6(); } finally { paginaCerrada(); }
    await espera(20); await j6();
  });
  async function j6() {
    ok(!q('.appbar .tema') && !q('.appbar [data-act="tema"]') && !q('.appbar [role="switch"]') && !q('.appbar .tg-k'), 'sigue el interruptor en la cabecera');
  }

  prueba('J7', 'Un solo indicador, el de la web (D-355, D-357; antes D-144): ni «N cambiadas» ni «con fecha nueva» en la barra del mes', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    await poner('r1', [await foto('j7-r1.jpg')]); subidoViejo('r1');
    M._test.setDate('r1', '2026-11-20T18:00:00.000+01:00'); M._test.setDate('r3', '2026-11-10T18:00:00.000+01:00'); await espera(200);
    ok(!q('.bar [data-act="cambios"]') && !q('.bar .dates') && !/con fecha nueva|cambiadas/.test(q('.bar').textContent), 'sigue un indicador de Notion');   // al día a propósito: sin «.stats» desde D-372
  });
  prueba('J8', 'Sin «Ajustar»: un doble clic en el porcentaje deja la diapositiva entera, al 100 %, sin seleccionar su texto; ⌘0 sigue (D-145)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('j8a.jpg')]);
    const E = await abrirEditor('r1');
    ok(!E.el.querySelector('[data-lb="zfit"]') && !/Ajustar/.test(E.el.querySelector('.lb-head').textContent), 'queda «Ajustar»');
    const zv = E.el.querySelector('.lb-zv');
    ok(/doble clic/.test(zv.title), 'el porcentaje no lleva un título que lo explique: ' + zv.title);
    igual(W.getComputedStyle(zv).userSelect, 'none', 'el doble clic selecciona el texto');
    accion('zin'); accion('zin'); ok(ed().zoom > 1, 'no acercó');
    zv.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    igual([ed().zoom, zv.textContent], [1, '100 %'], 'el doble clic no la deja entera');
    accion('zin'); tecla('0', { meta: true, code: 'Digit0' }); igual(ed().zoom, 1, '⌘0 dejó de funcionar');
    M.libre.cerrar();
  });

  prueba('J9', '«Libres» en el filtro de la bandeja, con «N libres» y su título «Libres para portada», en la mesa y en el editor; el valor guardado sigue siendo «portada» (D-146)', async () => {
    const antes = W.localStorage.getItem(LS_FIL);
    try {
      await tablero([pub(1)]);
      await poner('r1', [await foto('j9a.jpg')]);
      await M.addFiles([await foto('j9b.jpg')]); await M.flush();
      const b = q('.tray [data-act="tfil"][data-v="portada"]');
      igual([b.textContent, b.title], ['Libres', 'Libres para portada'], 'el botón de la mesa');
      await filtro('portada');
      igual(W.localStorage.getItem(LS_FIL), 'portada', 'el valor guardado cambió');
      await hasta(() => /^(\d+ libres?|ninguna libre)$/.test(q('.tray .tcount').textContent), 3000, 'el contador «N libres»: ' + q('.tray .tcount').textContent);
      await editorConBandeja('r1');
      const e = q('.lb-tray [data-lb="tr-fil"][data-v="portada"]');
      igual([e.textContent, e.title], ['Libres', 'Libres para portada'], 'el botón del editor');
      M.libre.cerrar();
    } finally { if (antes == null) W.localStorage.removeItem(LS_FIL); else W.localStorage.setItem(LS_FIL, antes); }
  });

  // ---------- el calendario de las publicaciones con el aspecto del de la fecha (D-147) ----------
  prueba('Q1', 'El calendario de las publicaciones tiene el aspecto del de la fecha: días redondeados sin líneas de rejilla, hoy con su contorno, ‹ › redondos, con los mismos tokens que el de la fecha (D-147)', async () => {
    const LS = 'mesa-cal-plegado', antes = W.localStorage.getItem(LS);
    try {
      W.localStorage.setItem(LS, '0'); M._test.reloj(Date.parse('2026-11-04T10:00:00+01:00'));   // hoy, dentro del tablero
      await tablero([pub(1), pub(2)]);
      const cal = await hasta(() => { const c = q('.side > .cal'); return c && !c.hidden && c.querySelector('.cday.today') && c; }, 3000, 'el calendario con hoy');
      const cs = e => W.getComputedStyle(e), m = cs(q('#mesa')), tok = k => m.getPropertyValue(k).trim();
      ['--cx-r', '--cx-gap', '--cx-hoy', '--cx-nav', '--cx-otro', '--cx-wk-c', '--cx-tit-fs'].forEach(k => ok(tok(k), 'falta el token ' + k));
      const dia = cal.querySelector('.cday:not(.out):not(.off):not(.prevc):not(.today)'), hoy = cal.querySelector('.cday.today');
      igual([cs(dia).borderTopLeftRadius, cs(dia).borderRightWidth, cs(dia).borderBottomWidth], [cs(q('#mesa')).getPropertyValue('--r-sm').trim(), '0px', '0px'], 'un día: redondeado y sin líneas');
      ok(cs(hoy).boxShadow !== 'none' && cs(hoy.querySelector('.dn')).backgroundColor === 'rgba(0, 0, 0, 0)', 'hoy no lleva su contorno (o sigue con la pastilla): ' + cs(hoy).boxShadow);
      igual([cs(cal.querySelector('.cgrid')).borderTopWidth, cs(cal.querySelector('.cgrid')).rowGap], ['0px', tok('--cx-gap')], 'la rejilla');
      const nav = cal.querySelector('.cnav [data-cal="prev"]');
      igual([cs(nav).width, cs(nav).borderTopLeftRadius !== '0px'], [tok('--cx-nav'), true], 'el botón ‹');
      // el de la fecha usa los mismos tokens: su hoja de estilos los nombra
      const hoja = D.getElementById('mesa-mx-css');
      ok(hoja && ['--cx-r', '--cx-hoy', '--cx-nav', '--cx-otro', '--cx-gap'].every(k => hoja.textContent.includes('var(' + k)), 'el calendario de la fecha no usa los tokens compartidos');
      const hojaC = D.getElementById('mesa-cal-css');
      ok(hojaC && ['--cx-r', '--cx-hoy', '--cx-nav', '--cx-otro', '--cx-gap', '--cx-casilla'].every(k => hojaC.textContent.includes('var(' + k)), 'el de las publicaciones no usa los tokens compartidos');
    } finally { M._test.reloj(RELOJ_PRUEBAS); if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
  });

  // ---------- la columna: la bandeja y el calendario se la reparten (D-148) ----------
  const LS_COL = ['mesa-cal-plegado', 'mesa-bandeja-plegada', 'mesa-columna-reparto'];
  async function columna(fn) {                      // con los dos abiertos y el reparto de siempre; deja todo como estaba
    const antes = LS_COL.map(k => W.localStorage.getItem(k));
    try {
      W.localStorage.setItem('mesa-cal-plegado', '0'); W.localStorage.removeItem('mesa-bandeja-plegada'); W.localStorage.removeItem('mesa-columna-reparto');
      await tablero([pub(1), pub(2)]);
      ok(!W.matchMedia('(max-width:720px)').matches, 'la mesa de prueba es estrecha');
      const side = q('.main .side'), tray = q('.main .side > .tray');
      const cal = await hasta(() => { const c = q('.main .side > .cal'); return c && !c.hidden && c.querySelector('.cgrid') && c; }, 3000, 'el calendario');
      await espera(60);
      await fn({ side, tray, cal });
    } finally {
      const c = q('.clientToggle'); if (c && c.checked) { c.checked = false; c.dispatchEvent(new W.Event('change', { bubbles: true })); }
      LS_COL.forEach((k, i) => { if (antes[i] == null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, antes[i]); });
      M._in.render();
    }
  }
  const ptrCol = (el, tipo, y, extra = {}) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new W.PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 7, button: 0, buttons: tipo === 'pointerup' ? 0 : 1, clientX: r.left + r.width / 2, clientY: y, ...extra })); };
  const dblCol = el => el.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 }));

  prueba('Q2', 'Un separador entre la bandeja y el calendario se arrastra: uno crece y el otro se comprime, sin bajar de sus mínimos; se recuerda en este navegador y un doble clic en «Bandeja» vuelve a mitad y mitad y en el separador alterna el mes entero y mitad y mitad (D-148, D-612)', async () => {
    await columna(async ({ side, tray, cal }) => {
      const sp = await hasta(() => { const e = q('.main .side > .csplit'); return e && visto(e) && e; }, 2000, 'el separador');
      igual([sp.previousElementSibling, sp.nextElementSibling], [tray, cal], 'el separador va entre la bandeja y el calendario');
      const t0 = altoDe(tray), c0 = altoDe(cal); ok(Math.abs(t0 - c0) < 2, `no empieza a mitad: ${t0} / ${c0}`);
      const y = sp.getBoundingClientRect().top + 5;
      ptrCol(sp, 'pointerdown', y); ptrCol(sp, 'pointermove', y + 80); ptrCol(sp, 'pointerup', y + 80); await espera(60);
      ok(altoDe(tray) > t0 + 60 && altoDe(cal) < c0 - 60, `no se reparte: ${altoDe(tray)} / ${altoDe(cal)}`);
      const r = +W.localStorage.getItem('mesa-columna-reparto'); ok(r > 0 && r < 0.5, 'no se guarda el reparto: ' + r);
      M._in.render(); await espera(60);
      ok(altoDe(q('.main .side > .cal')) < c0 - 60, 'al redibujar no se queda como se dejó');
      // al mínimo: la bandeja no baja de su mínimo
      const sp2 = q('.main .side > .csplit'), y2 = sp2.getBoundingClientRect().top + 5;
      ptrCol(sp2, 'pointerdown', y2); ptrCol(sp2, 'pointermove', y2 - 2000); ptrCol(sp2, 'pointerup', y2 - 2000); await espera(60);
      const tr = q('.main .side > .tray'), min = parseFloat(W.getComputedStyle(tr).minHeight);
      ok(min > 100 && altoDe(tr) >= min - 1, `la bandeja baja de su mínimo: ${altoDe(tr)} < ${min}`);
      dblCol(q('.main .side > .tray > .trayhead > b')); await espera(500);
      ok(Math.abs(altoDe(q('.main .side > .tray')) - altoDe(q('.main .side > .cal'))) < 2, 'el doble clic en «Bandeja» no vuelve a mitad y mitad');
      igual(W.localStorage.getItem('mesa-columna-reparto'), null, 'el reparto guardado tras el doble clic');
      const sp3 = q('.main .side > .csplit'), y3 = sp3.getBoundingClientRect().top + 5;
      ptrCol(sp3, 'pointerdown', y3); ptrCol(sp3, 'pointermove', y3 + 90); ptrCol(sp3, 'pointerup', y3 + 90); await espera(60);
      dblCol(q('.main .side > .csplit')); await espera(500);   // since the 5.02 it alternates (D-612): the month whole, then half and half
      { const b = q('.main .side > .cal .calbody'); ok(b && b.scrollHeight - b.clientHeight <= 1, 'el doble clic en el separador no da el mes entero'); }
      dblCol(q('.main .side > .csplit')); await espera(500);
      ok(Math.abs(altoDe(q('.main .side > .tray')) - altoDe(q('.main .side > .cal'))) < 2, 'el segundo doble clic en el separador no vuelve a mitad y mitad');
      const sp4 = q('.main .side > .csplit'), y4 = sp4.getBoundingClientRect().top + 5;
      ptrCol(sp4, 'pointerdown', y4); ptrCol(sp4, 'pointermove', y4 + 70); ptrCol(sp4, 'pointerup', y4 + 70); await espera(60);
      const r4 = W.localStorage.getItem('mesa-columna-reparto'); ok(r4, 'no se guarda el reparto');
      const pt = q('.main .side > .tray .cpnav .cptab'); ok(pt, 'falta la pestaña fija de las carpetas');
      dblCol(pt); await espera(100);
      igual(W.localStorage.getItem('mesa-columna-reparto'), r4, 'el doble clic en la pestaña «Bandeja» de las carpetas cambia el reparto');
    });
  });

  prueba('Q3', 'La bandeja se pliega y se despliega con su chevrón, con el movimiento del calendario: plegada, el calendario ocupa la columna; se recuerda en este navegador y plegarla no vacía lo elegido (D-148)', async () => {
    await columna(async ({ side, tray, cal }) => {
      const c0 = altoDe(cal), b = tray.querySelector('.trayhead > .tfold');
      ok(b && b.getAttribute('aria-expanded') === 'true', 'falta el chevrón de la bandeja');
      b.click();
      ok(tray.classList.contains('fold') && tray.classList.contains('tray-anim'), 'no se pliega con movimiento');
      await espera(700);
      ok(!tray.classList.contains('tray-anim') && !tray.style.height, 'se queda a medias');
      igual([W.localStorage.getItem('mesa-bandeja-plegada'), b.getAttribute('aria-expanded')], ['1', 'false'], 'lo guardado');
      ok(altoDe(tray) < 80 && altoDe(cal) > c0 + 200 && !visto(q('.main .side > .csplit')), `el calendario no ocupa la columna: ${altoDe(tray)} / ${altoDe(cal)}`);
      ok(!visto(tray.querySelector('.tbody')) && !visto(tray.querySelector('.tfil')) && visto(tray.querySelector('.trayhead > b')), 'plegada enseña algo más que su título');
      M._in.render(); await espera(60);
      ok(q('.main .side > .tray').classList.contains('fold'), 'al redibujar no sigue plegada');
      q('.main .side > .tray .tfold').click(); await espera(700);
      ok(!q('.main .side > .tray').classList.contains('fold') && visto(q('.main .side > .csplit')), 'no se despliega');
      igual(W.localStorage.getItem('mesa-bandeja-plegada'), '0', 'lo guardado al desplegar');
    });
  });

  prueba('Q4', 'Con la bandeja y el calendario plegados son dos pestañas en una fila, «Bandeja» a la izquierda y «Calendario» a la derecha; pulsar una la despliega; en «Vista cliente» solo está el calendario (D-148)', async () => {
    await columna(async ({ side, tray, cal }) => {
      cal.querySelector('.cfold').click(); await espera(700);
      tray.querySelector('.tfold').click(); await espera(700);
      const t = q('.main .side > .tray'), c = q('.main .side > .cal');
      ok(t.classList.contains('fold') && c.classList.contains('fold'), 'no están los dos plegados');
      const rt = t.getBoundingClientRect(), rc = c.getBoundingClientRect();
      ok(Math.abs(rt.top - rc.top) < 1 && rt.right <= rc.left + 1 && rt.height < 50 && rc.height < 50, `no son dos pestañas en una fila: ${json([rt.top, rt.right, rt.height, rc.top, rc.left, rc.height])}`);
      ok(!t.style.position && !c.style.position, 'el movimiento no termina');
      c.querySelector('.csync, .calhead').click(); await espera(700);
      ok(!q('.main .side > .cal').classList.contains('fold') && q('.main .side > .tray').classList.contains('fold'), 'pulsar la pestaña del calendario no lo despliega');
      q('.main .side > .cal .cfold').click(); await espera(700);
      q('.main .side > .tray .tcount').click(); await espera(700);
      ok(!q('.main .side > .tray').classList.contains('fold') && q('.main .side > .cal').classList.contains('fold'), 'pulsar la pestaña de la bandeja no la despliega');
      // «Vista cliente»: sin bandeja, separador ni pestañas
      q('.main .side > .tray .tfold').click(); await espera(700);
      const cli = q('.clientToggle'); cli.checked = true; cli.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(200);
      const s2 = q('.main .side');
      ok(!visto(q('.main .side > .tray')) && !visto(q('.main .side > .csplit')) && W.getComputedStyle(s2).flexDirection === 'column', 'en «Vista cliente» sale algo más que el calendario');
    });
  });

  prueba('Q5', 'Arrastrar un archivo sobre la bandeja plegada la despliega al poco, como la pestaña de un navegador; sin quedarse encima, no (D-148)', async () => {
    await columna(async ({ tray }) => {
      tray.querySelector('.tfold').click(); await espera(700);
      const t = q('.main .side > .tray'), h = t.querySelector('.trayhead');
      const dt = new W.DataTransfer(); dt.items.add(new W.File(['x'], 'q5.jpg', { type: 'image/jpeg' }));
      const sobre = el => el.dispatchEvent(new W.DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      sobre(h); await espera(200); sobre(q('.feed')); await espera(700);
      ok(t.classList.contains('fold'), 'se despliega sin quedarse encima');
      for (let k = 0; k < 8; k++) { sobre(h); await espera(100); }
      await espera(700);
      ok(!t.classList.contains('fold'), 'no se despliega al quedarse encima');
      h.dispatchEvent(new W.DragEvent('dragleave', { bubbles: true, dataTransfer: dt, relatedTarget: null }));
    });
  });

  prueba('Q6', 'Al pasar a pestañas solo se anima el que se pliega; el doble clic en la pestaña de la bandeja no cambia el reparto; sin calendario.js, la bandeja ocupa la columna aunque se dejara plegada (D-148)', async () => {
    await columna(async ({ side, tray, cal }) => {
      const sp = q('.main .side > .csplit'), y = sp.getBoundingClientRect().top + 5;
      ptrCol(sp, 'pointerdown', y); ptrCol(sp, 'pointermove', y + 70); ptrCol(sp, 'pointerup', y + 70); await espera(60);
      const r0 = W.localStorage.getItem('mesa-columna-reparto'); ok(r0, 'no se guarda el reparto');
      cal.querySelector('.cfold').click(); await espera(700);
      tray.querySelector('.tfold').click();
      ok(q('.main .side > .tray').classList.contains('tray-anim') && !q('.main .side > .cal').classList.contains('cal-anim'), 'el calendario ya plegado se anima otra vez');
      await espera(700);
      const b = q('.main .side > .tray > .trayhead > b');
      b.click(); dblCol(b); await espera(600);
      ok(!q('.main .side > .tray').classList.contains('fold'), 'pulsar la pestaña no despliega la bandeja');
      igual(W.localStorage.getItem('mesa-columna-reparto'), r0, 'el doble clic en la pestaña cambia el reparto');
      // sin calendario.js
      tray.querySelector('.tfold').click(); await espera(700);
      const carga = W.MESA_CARGA.calendario;
      try {
        W.MESA_CARGA.calendario = 'fallo'; M._in.trayFold();
        const t = q('.main .side > .tray');
        ok(!t.classList.contains('fold') && !visto(t.querySelector('.tfold')), 'sin calendario.js la bandeja sigue plegada o enseña el chevrón');
      } finally { W.MESA_CARGA.calendario = carga; M._in.trayFold(); }
    });
  });

  // ---------- los días de otro mes del tablero, atenuados (D-153) ----------
  prueba('Q7', 'En el calendario, los días de otro mes del mismo tablero que asoman en la vista van como los del mes anterior, con sus chips apagados en el color de su tipo y a todo color con el enlace de la casilla; se abren sin desbloquear, se arrastran en los dos sentidos y ⌘Z lo devuelve; resaltado, vencida, cambios, cancelada y hoy se ven igual; en un tablero de un mes no hay ninguno; con día de ciclo 15, igual (D-153)', async () => {
    const LS = 'mesa-cal-plegado', antes = W.localStorage.getItem(LS);
    W.localStorage.setItem(LS, '0');
    try {
      await limpiar();
      const R3 = `r3-${DIC}`, R4 = `r4-${DIC}`;
      const r = await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, months: 2, slots: [pub(1), pub(2), pub(3, 'Foto', 5, DIC), pub(4, 'Reel', 6, DIC), pub(5, 'Carrusel', 30)], past: [{ id: 'q7p', name: 'Foto 0.1', type: 'Foto', date: '2026-10-28T12:00:00.000+01:00' }], force: true });
      ok(r && r.key, 'no se abrió el tablero de dos meses: ' + json(r));
      await hasta(() => M.calendario && q('.side > .cal .cgrid'), 4000, 'el calendario');
      const cs = e => W.getComputedStyle(e), dia = d => q(`.side > .cal .cday[data-day="${d}"]`), chip = id => q(`.side > .cal .chip[data-slot="${id}"]`);
      const otros = () => qa('.side > .cal .cday.otromes').map(d => d.dataset.day), pinta = e => [cs(e).backgroundColor, cs(e).color];
      const casilla = d => [cs(d).backgroundColor, cs(d.querySelector('.dn')).color];
      const fecha = id => M._in.localDay(slot(id).date);
      const sinEnlace = async () => { q('.side > .cal .calhead').dispatchEvent(new W.PointerEvent('pointerover', { bubbles: true })); await espera(250); };
      const enlace = async id => { celda(id).dispatchEvent(new W.PointerEvent('pointerover', { bubbles: true })); await hasta(() => chip(id) && chip(id).classList.contains('calhi'), 2000, 'el enlace casilla → chip de ' + id); await espera(250); return chip(id); };
      async function arrastra(id, d) {
        const ch = await hasta(() => chip(id), 3000, 'el chip de ' + id), dd = await hasta(() => dia(d), 3000, 'el día ' + d);
        dd.scrollIntoView({ block: 'center' }); await espera(30);
        const rc = ch.getBoundingClientRect(), rd = dd.getBoundingClientRect(), x = rd.left + rd.width / 2, y = rd.top + rd.height / 2;
        puntero('pointerdown', ch, rc.left + 4, rc.top + 4);
        puntero('pointermove', D, (rc.left + x) / 2, (rc.top + y) / 2); puntero('pointermove', D, x, y); puntero('pointerup', D, x, y);
        await espera(450);   // un clic justo después de soltar no abre nada
      }
      // noviembre: asoman del 1 al 6 de diciembre, atenuados como el mes anterior
      await irMes('Noviembre 2026');
      igual(otros(), ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'], 'los días de diciembre que asoman en noviembre');
      ok(dia('2026-10-28').classList.contains('prevc') && !dia('2026-10-28').classList.contains('otromes'), 'el mes anterior cambió');
      igual(casilla(dia('2026-12-05')), casilla(dia('2026-10-28')), 'la casilla y el número de diciembre no son los del mes anterior');
      ok(cs(dia('2026-11-20')).backgroundColor !== cs(dia('2026-12-05')).backgroundColor, 'un día de noviembre va sin casilla');
      const c3 = dia('2026-12-05').querySelector(`.chip[data-slot="${R3}"]`), c1 = chip('r1'), gris = pinta(dia('2026-10-28').querySelector('.chip.past'));
      ok(c3 && c1, 'faltan los chips');
      ok(pinta(c3)[0] !== pinta(c1)[0] && pinta(c3)[1] !== pinta(c1)[1], 'el chip de diciembre no va apagado');
      ok(pinta(c3)[0] !== gris[0] && pinta(c3)[1] !== gris[1], 'el chip de diciembre va gris, como uno bloqueado');
      igual([cs(c3).opacity, cs(c3).filter], ['1', 'none'], 'el chip se apaga con opacidad o filtro (también sus marcas)');
      // el enlace con la casilla del feed: a todo color y el mismo contorno
      const bs1 = cs(await enlace('r1')).boxShadow;
      const e3 = await enlace(R3);
      igual([...pinta(e3), cs(e3).boxShadow], [...pinta(chip('r1')), bs1], 'con el enlace, el chip de diciembre no va a todo color o no se ve igual');
      await sinEnlace();
      ok(pinta(chip(R3))[0] !== pinta(chip('r1'))[0], 'sin el enlace no vuelve a apagarse');
      // el resaltado al arrastrar, igual sobre un día atenuado
      for (const k of ['cover', 'cno']) {
        const a = dia('2026-11-20'), b = dia('2026-12-06');
        a.classList.add(k); b.classList.add(k);
        igual([cs(b).backgroundColor, cs(b).boxShadow], [cs(a).backgroundColor, cs(a).boxShadow], `el resaltado ${k} sobre un día atenuado`);
        a.classList.remove(k); b.classList.remove(k);
      }
      // se abre sin desbloquear; el del mes anterior sigue pidiéndolo
      chip(R3).click();
      await hasta(() => dialogo() && dialogo().dataset.slot === R3 && !dialogo().dataset.dlg, 3000, 'la publicación de diciembre al pulsar su chip');
      M._in.closeDetail(); await espera(30);
      dia('2026-10-28').querySelector('.chip.past').click();
      await hasta(() => dialogo() && dialogo().dataset.dlg === 'unlock', 3000, 'pedir desbloquear el mes anterior');
      M._in.closeDetail(); await espera(30);
      // se arrastra a un día atenuado y desde él; ⌘Z lo devuelve
      await arrastra('r1', '2026-12-06');
      igual(fecha('r1'), '2026-12-06', 'el chip de noviembre no se movió al día atenuado');
      ok(dia('2026-12-06').querySelector('.chip[data-slot="r1"]'), 'no sale en el día atenuado');
      M._test.undo(); await espera(60);
      igual(fecha('r1'), '2026-11-03', '⌘Z no lo devolvió');
      await arrastra(R3, '2026-11-20');
      igual(fecha(R3), '2026-11-20', 'el chip atenuado no se movió a noviembre');
      M._test.undo(); await espera(60);
      igual(fecha(R3), '2026-12-05', '⌘Z no devolvió el atenuado');
      // diciembre: asoma el 30 de noviembre, con su chip; enero no es del tablero
      await irMes('Diciembre 2026');
      igual(otros(), ['2026-11-30'], 'los días de noviembre que asoman en diciembre');
      ok(dia('2027-01-01').classList.contains('off') && !dia('2027-01-01').classList.contains('otromes'), 'enero cambió');
      ok(pinta(chip('r5'))[0] !== pinta(chip(R3))[0], 'el chip del 30 de noviembre no va apagado');
      await arrastra(R4, '2026-11-30');
      igual(fecha(R4), '2026-11-30', 'el chip de diciembre no se movió al día atenuado');
      M._test.undo(); await espera(60);
      await arrastra('r5', '2026-12-10');
      igual(fecha('r5'), '2026-12-10', 'el chip atenuado no se movió a diciembre');
      M._test.undo(); await espera(60);
      igual([fecha(R4), fecha('r5')], ['2026-12-06', '2026-11-30'], '⌘Z no los devolvió');
      // «Vista cliente»: los mismos días atenuados
      await irMes('Noviembre 2026');
      q('.clientToggle').click(); await espera(60);
      igual(otros().length, 6, 'en «Vista cliente» no van atenuados');
      ok(pinta(chip(R3))[0] !== pinta(chip('r1'))[0], 'en «Vista cliente» el chip no va apagado');
      q('.clientToggle').click(); await espera(60);
      // la marca de cambios, la vencida, la cancelada y hoy, igual de claras sobre un día atenuado
      await porAprobar(['r1', R3], 'q7');
      await M._in.envPoner(['r1', R3].map(id => ({ cliente: CLIENTE, slot: id, ...M._in.webFirma(slot(id), M._in.S), caption: 'otro', estado: 'por_aprobar', orden: 0, visible: true, at: '2026-11-20T10:00:00.000Z' })));   // al día a propósito: la marca, desde el envío a la web (D-355)
      const mk = id => hasta(() => chip(id) && chip(id).querySelector('.mk-cambios'), 3000, 'la marca de cambios de ' + id);
      const vmk = m => [cs(m).opacity, m.getBoundingClientRect().width, ...[...m.querySelectorAll('circle')].map(c => cs(c).fill)];
      igual(vmk(await mk(R3)), vmk(await mk('r1')), 'la marca de cambios sobre un día atenuado');
      M.setEstado(['r2', R4], 'cancelado'); await espera(60);
      const cx = id => { const c = chip(id); return [...pinta(c), cs(c.querySelector('.cn')).textDecorationLine]; };
      igual(cx(R4), cx('r2'), 'la cancelada sobre un día atenuado');
      M._test.reloj(Date.parse('2026-12-06T13:00:00+01:00')); M._in.render(); await espera(60);
      await irMes('Noviembre 2026');
      const vv = id => { const c = chip(id), t = c.querySelector('.ct'); return [c.classList.contains('venc'), cs(c).boxShadow, cs(t).color, cs(t).opacity, cs(t).fontWeight]; };
      igual(vv(R3), vv('r1'), 'la vencida sobre un día atenuado');
      const hoyN = dia('2026-12-06');
      ok(hoyN.classList.contains('today') && hoyN.classList.contains('otromes'), 'hoy no está atenuado en noviembre');
      const hoyA = [cs(hoyN).boxShadow, cs(hoyN.querySelector('.dn')).fontWeight];
      await irMes('Diciembre 2026');
      igual(hoyA, [cs(dia('2026-12-06')).boxShadow, cs(dia('2026-12-06').querySelector('.dn')).fontWeight], 'el contorno de hoy sobre un día atenuado');
      M._test.reloj(RELOJ_PRUEBAS);
      // un tablero de un mes: ninguno
      await tablero([pub(1), pub(2)]);
      await hasta(() => q('.side > .cal .cgrid'), 3000, 'el calendario');
      await irMes('Noviembre 2026');
      igual(otros(), [], 'en un tablero de un mes hay días atenuados de otro mes');
      ok(dia('2026-12-01').classList.contains('off'), 'diciembre no queda fuera del tablero');
      // día de ciclo 15 (15 nov – 14 dic): sus días de noviembre que asoman en diciembre, atenuados pero usables
      await limpiar();
      const d15 = d => `2026-${d}T12:00:00.000+01:00`;
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 15, slots: [{ id: 'c15a', name: 'Foto 1.1', type: 'Foto', date: d15('11-30') }, { id: 'c15b', name: 'Foto 1.2', type: 'Foto', date: d15('12-10') }], past: [], force: true });
      await hasta(() => M.calendario && q('.side > .cal .cgrid'), 4000, 'el calendario');
      await irMes('Diciembre 2026');
      igual(otros(), ['2026-11-30'], 'con día de ciclo 15, los de noviembre que asoman en diciembre');
      ok(pinta(chip('c15a'))[0] !== pinta(chip('c15b'))[0], 'con día de ciclo 15, el chip no va apagado');
      chip('c15a').click();
      await hasta(() => dialogo() && dialogo().dataset.slot === 'c15a' && !dialogo().dataset.dlg, 3000, 'con día de ciclo 15, la publicación al pulsar su chip');
      M._in.closeDetail(); await espera(30);
      await irMes('Noviembre 2026');
      ok(dia('2026-11-10').classList.contains('prevc') && !dia('2026-11-10').classList.contains('otromes'), 'con día de ciclo 15, el ciclo anterior cambió');
      igual(otros(), ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'], 'con día de ciclo 15, los de diciembre que asoman en noviembre');
    } finally {
      M._test.reloj(RELOJ_PRUEBAS); M._in.closeDetail();
      const c = q('.clientToggle'); if (c && c.checked) c.click();
      if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes);
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 1, slots: [], past: [], force: true }); await limpiar();
    }
  });

  // ---------- los paneles de un elemento, plegables como el de una diapositiva (D-149) ----------
  prueba('R1', 'El panel de un elemento va todo en secciones plegables, una abierta a la vez, sin explicaciones en gris; al elegir un elemento se abre la última abierta en su tipo (la primera vez, la principal) y sobrevive al redibujo; encuadrar abre la principal (D-149)', async () => {
    const LS = 'mesa-lb-seccion-el', antes = W.localStorage.getItem(LS);
    try {
      W.localStorage.removeItem(LS);
      await tablero([pub(1, 'Carrusel')]);
      await poner('r1', [await foto('r1a.jpg'), await foto('r1b.jpg')]);
      await abrirEditor('r1', 0); await espera(200);
      const secs = () => qa('.lb-panel > .lb-sec'), abiertas = () => qa('.lb-panel > .lb-acc[data-pl].on').map(s => s.dataset.pl);
      const tit = k => q(`.lb-panel > .lb-acc[data-pl="${k}"] .lb-acc-h`), elige = (el, shift) => { const b = D.createElement('button'); b.type = 'button'; b.hidden = true; b.dataset.lb = 'cap'; b.dataset.id = el.id; ed().el.append(b); b.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: !!shift })); b.remove(); };
      const f0 = compDe(0).els.find(e => e.t === 'foto'); ok(f0, 'sin foto en la diapositiva');
      elige(f0); await espera(30);
      ok(secs().length >= 5 && secs().every(s => s.matches('.lb-acc[data-pl]')), 'una sección del panel de una foto no se pliega: ' + json(secs().map(s => s.className)));
      igual(abiertas(), ['el'], 'la primera vez no se abre la principal');
      igual(tit('el').querySelector('.lb-acc-n').textContent, 'Foto', 'el título de la principal');
      ok(!q('.lb-panel h4:not(.lb-acc-t)') && !qa('.lb-panel .lb-acc-h').some(h => /·/.test(h.textContent)), 'queda una explicación en gris en un título');
      ok(tit('el').getAttribute('aria-expanded') === 'true' && tit('medidas').getAttribute('aria-expanded') === 'false', 'aria-expanded');
      tit('medidas').click(); await espera(30);
      igual(abiertas(), ['medidas'], 'abrir «Medidas exactas» no cierra la principal');
      igual(JSON.parse(W.localStorage.getItem(LS) || '{}').foto, 'medidas', 'no se recuerda por tipo');
      accion('add-txt'); await dibujado();
      igual(abiertas(), ['el'], 'un texto, la primera vez, no abre su principal');
      ok(/^(Texto|Numeración|Píldora)$/.test(tit('el').querySelector('.lb-acc-n').textContent), 'el título del texto');
      const t0 = ed().sel;
      elige(f0); await espera(30); igual(abiertas(), ['medidas'], 'la foto no vuelve a «Medidas exactas»');
      const r = q('.lb-panel input[data-lb="op"]'); r.value = '0.5'; r.dispatchEvent(new W.Event('input', { bubbles: true })); r.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(60);
      tecla('z', { meta: true, code: 'KeyZ' }); await espera(60);
      igual([abiertas(), ed().sel], [['medidas'], f0.id], 'tras ⌘Z (redibuja el panel)');
      accion('crop'); await espera(30);
      igual(abiertas(), ['el'], 'encuadrar no abre la principal');
      ok(/encuadrando/.test(tit('el').textContent) && !q('.lb-hint').hidden, 'encuadrando, a la derecha del título y en la línea de aviso');
      accion('crop'); await espera(30); igual(abiertas(), ['el'], 'tras encuadrar');
      const t = compDe(0).els.find(e => e.id === t0);
      elige(t, true); await espera(30);
      igual(abiertas(), ['el'], 'varios, la primera vez');
      ok(/^(Elementos|Grupo)$/.test(tit('el').querySelector('.lb-acc-n').textContent) && tit('el').querySelector('.lb-acc-s').textContent === '2', 'varios: «Elementos» y su número');
      tit('el').click(); await espera(30);
      igual([abiertas(), JSON.parse(W.localStorage.getItem(LS)).varios], [[], '-'], 'cerrarla');
      // elegido desde «Capas» de un elemento, «Capas» sigue abierta
      elige(f0); await espera(30); tit('capas').click(); await espera(30);
      q(`.lb-panel > .lb-acc[data-pl="capas"] .lb-cap[data-id="${t0}"]`).click(); await espera(30);
      igual([ed().sel, abiertas()], [t0, ['capas']], 'elegir desde «Capas» la cierra');
      M.libre.cerrar();
    } finally { if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
  });

  // ---------- los desplegables, con el texto alineado con el del campo y el ✓ a la derecha (D-150) ----------
  prueba('R2', 'En todos los desplegables, el texto de la lista empieza donde el del campo cerrado (también los títulos de grupo y la lista de horas) y el ✓ de la elegida va a la derecha, con su sitio guardado: un nombre largo se corta con «…» y no lo pisa (D-150)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('r2.jpg')]);
    await hasta(() => M.controles, 4000, 'controles.js');
    M._in.openDetail('r1', 0);
    await hasta(() => q('.detail .tysel') && gem(q('.detail .tysel')), 3000, 'la ventana con sus desplegables');
    const txtX = el => { const r = D.createRange(); r.selectNodeContents(el); const rs = [...r.getClientRects()].filter(x => x.width > 0); return rs.length ? rs[0].left : NaN; };
    const cerca = (a, b, que) => ok(Math.abs(a - b) <= 1.5, `${que}: el texto de la lista empieza en ${a.toFixed(1)} y el del campo en ${b.toFixed(1)}`);
    // uno hecho por código, con grupos y un nombre largo elegido
    const sel = D.createElement('select'); sel.setAttribute('aria-label', 'Prueba R2');
    sel.innerHTML = `<optgroup label="Grupo uno"><option>Corta</option><option selected>${'Un nombre muy largo '.repeat(10)}</option></optgroup><optgroup label="Grupo dos"><option>Otra</option></optgroup>`;
    q('.detail .card').append(sel);
    try {
      const g = await hasta(() => gem(sel), 2000, 'el desplegable hecho por código');
      const x0 = txtX(g.querySelector('.mx-t'));
      g.click(); const pop = await hasta(() => capa(), 1000, 'la lista');
      const os = [...pop.querySelectorAll('.mx-o')], larga = os.find(o => o.getAttribute('aria-selected') === 'true');
      cerca(txtX(os[0]), x0, 'una opción'); cerca(txtX(pop.querySelector('.mx-gl')), x0, 'un título de grupo');
      const cs = W.getComputedStyle(larga), ck = W.getComputedStyle(larga, '::before');
      ok(ck.right === '10px' && parseFloat(ck.left) > larga.clientWidth / 2, `el ✓ no va a la derecha: left ${ck.left}, right ${ck.right}`);
      ok(larga.scrollWidth > larga.clientWidth && cs.textOverflow === 'ellipsis' && cs.display === 'block', 'el nombre largo no se corta con «…»');
      ok(parseFloat(cs.paddingRight) >= 10 + parseFloat(ck.width) + 4, 'el texto largo pisa el ✓: ' + cs.paddingRight);
      ok(os.every(o => W.getComputedStyle(o).paddingRight === cs.paddingRight), 'el sitio del ✓ no está guardado en todas las filas');
      M.controles.cerrar();
      // pegado al borde derecho, con nombres más largos que su sitio: la lista no se mueve a la izquierda, se estrecha con «…»
      sel.style.cssText = 'position:fixed;right:8px;top:120px;width:160px'; await espera(30);
      const gd = gem(sel); gd.style.cssText = 'position:fixed;right:8px;top:120px;width:160px'; await espera(30);
      gd.click(); const pd = await hasta(() => capa(), 1000, 'la lista junto al borde');
      cerca(txtX(pd.querySelector('.mx-o')), txtX(gd.querySelector('.mx-t')), 'junto al borde derecho');
      ok(pd.getBoundingClientRect().right <= W.innerWidth - 7, 'la lista se sale de la página');
      M.controles.cerrar(); gd.style.cssText = ''; sel.style.cssText = '';
      // el de un campo de la ventana y la lista de horas
      const gt = gem(q('.detail .tysel')); gt.click(); const pt = await hasta(() => capa(), 1000, 'la lista del tipo');
      cerca(txtX(pt.querySelector('.mx-o')), txtX(gt.querySelector('.mx-t')), 'el tipo');
      M.controles.cerrar();
      const fh = q('.detail .mx-time'); ok(fh, 'sin hora en la ventana');
      const inp = fh.querySelector('.mx-in'), xi = inp.getBoundingClientRect().left + parseFloat(W.getComputedStyle(inp).paddingLeft);
      fh.querySelector('.mx-cal').click(); const ph = await hasta(() => capa() && capa().classList.contains('mx-tlist') && capa(), 1000, 'la lista de horas');
      cerca(txtX(ph.querySelector('.mx-o')), xi, 'las horas');
      M.controles.cerrar();
    } finally { sel.remove(); M._in.closeDetail(); }
  });

  // ---------- la pestaña en uso de la bandeja, con color, y sin la ruta en texto (D-151) ----------
  prueba('R3', 'La pestaña en uso de la bandeja lleva el color de «Añadir fotos», también la fija; sin la ruta en texto: la pestaña dice su carpeta (también la fija), «←» solo dentro de una carpeta y la ruta entera en su title; soltar sobre ella tiene su propia marca; en la mesa y en el editor (D-151)', async () => {
    const I = M._in, LT = 'mesa-lb-bandeja', lt0 = W.localStorage.getItem(LT);
    try {
      await tablero([pub(1, 'Carrusel')]);
      await poner('r1', [await foto('r3a.jpg'), await foto('r3b.jpg')]);
      const a = M.crearCarpeta('R3 Uno').id, b = M.crearCarpeta('R3 Dos', a).id; await espera(50);
      I.pestLista().filter(p => p.id !== 'fija').forEach(p => I.pestCerrar(p.id)); I.pestIr('fija'); I.trayAbrir(null); await espera(50);
      const btn = q('.tray .trayhead > .btn'), acc = W.getComputedStyle(btn).backgroundColor, onAcc = W.getComputedStyle(btn).color;
      const on = () => q('.tray .cptab.on'), bg = el => W.getComputedStyle(el).backgroundColor, nom = t => t.querySelector('button').textContent, tit = t => t.querySelector('button').title;
      igual([on() && on().dataset.pest, bg(on()), W.getComputedStyle(on()).color], ['fija', acc, onAcc], 'la fija en uso no lleva el color de «Añadir fotos»');
      ok(!q('.tray .cpruta') && !q('.tray .cpvolver'), 'en la raíz, ruta o ←');
      I.trayAbrir(a); await espera(50);
      igual([on().dataset.pest, nom(on()), tit(on())], ['fija', 'R3 Uno', 'Bandeja / R3 Uno'], 'la fija dentro de una carpeta');
      ok(q('.tray .cpvolver') && !q('.tray .cpruta'), 'dentro: sin ← o con la ruta en texto');
      I.trayAbrir(b); await espera(50);
      igual([nom(on()), tit(on())], ['R3 Dos', 'Bandeja / R3 Uno / R3 Dos'], 'en la subcarpeta');
      q('.tray .cpvolver').click(); await espera(50);
      igual(nom(on()), 'R3 Uno', '← no sube un nivel');
      I.trayAbrir(null); const p2 = I.pestNueva(b); await espera(50);
      igual([on().dataset.pest, bg(on()), nom(on())], [p2, acc, 'R3 Dos'], 'la abierta en uso');
      const fija = q('.tray .cptab[data-pest="fija"]'); ok(bg(fija) !== acc && nom(fija) === 'Bandeja', 'la fija sin usar');
      igual(W.getComputedStyle(on().querySelector('.cpx')).color, onAcc, 'la × de la pestaña en uso');
      on().classList.add('over'); fija.classList.add('over');
      const oo = W.getComputedStyle(on()), of = W.getComputedStyle(fija);
      ok(oo.outlineStyle === 'dashed' && oo.outlineColor === onAcc && of.outlineStyle === 'dashed' && of.outlineColor === acc, `la marca de soltar: ${oo.outlineStyle} ${oo.outlineColor} / ${of.outlineColor}`);
      on().classList.remove('over'); fija.classList.remove('over');
      // el editor: con la fija sola dentro de una carpeta, su pestaña dice dónde está
      I.pestCerrar(p2); I.pestIr('fija'); I.trayAbrir(a); await espera(50);
      W.localStorage.setItem(LT, '1');
      await abrirEditor('r1', 0);
      const eon = await hasta(() => q('.lb-tray .lb-trt .cptab.on'), 2000, 'la pestaña en uso en el editor');
      igual([nom(eon), tit(eon), bg(eon)], ['R3 Uno', 'Bandeja / R3 Uno', acc], 'en el editor');
      ok(q('.lb-tray .lb-trv') && !q('.lb-trh b'), 'en el editor: sin ← o con la ruta en texto');
      M.libre.cerrar();
    } finally { I.trayAbrir(null); if (lt0 == null) W.localStorage.removeItem(LT); else W.localStorage.setItem(LT, lt0); }
  });

  prueba('R4', 'Con la columna estrecha (ventana de 800 px) las pestañas usan todo el ancho de su fila, sin botones al lado (D-158); una pestaña nunca es más ancha que su fila y la en uso se ve desde su principio (D-151)', async () => {
    const I = M._in, fr = $('mesa'), w0 = fr.style.width;
    try {
      await tablero([pub(1, 'Carrusel')]);
      await poner('r1', [await foto('r4.jpg')]);
      const a = M.crearCarpeta('R4 una carpeta con un nombre bastante largo').id; await espera(50);
      I.pestLista().filter(p => p.id !== 'fija').forEach(p => I.pestCerrar(p.id)); I.pestIr('fija'); I.trayAbrir(null);
      fr.style.width = '800px'; await hasta(() => W.innerWidth <= 800 && W.innerWidth > 720, 3000, 'la ventana de 800 px');
      I.pestNueva(a); await espera(100);
      const f = q('.tray .cptabs'), on = f.querySelector('.cptab.on'), fr0 = f.getBoundingClientRect(), fila = f.parentElement.getBoundingClientRect();
      ok(!q('.tray .cpacc') && !q('.tray [data-act="cp-nueva"], .tray [data-act="cp-subir"]'), 'siguen los botones junto a las pestañas');
      ok(fr0.width >= fila.width - 1, 'la fila de pestañas no usa todo el ancho: ' + Math.round(fr0.width) + ' de ' + Math.round(fila.width));
      const ro = on.getBoundingClientRect();
      ok(ro.width <= fr0.width + 0.5 && ro.left >= fr0.left - 0.5, `la pestaña en uso no se ve desde su principio: ${Math.round(ro.left)}–${Math.round(ro.right)} en ${Math.round(fr0.left)}–${Math.round(fr0.right)}`);
    } finally { fr.style.width = w0; I.trayAbrir(null); }
  });
  // cambiada a propósito en la pieza 3a del feed continuo (D-318): sin franja ni candado; lo de Notion del mes anterior se ve en su
  // mes, solo para mirar, con la etiqueta del mes en su casilla más nueva
  prueba('S1', 'Sin fila encima del feed: ni el mes ni «Debajo: …» ni el botón de bloqueo (D-152); y sin candado ni franja (D-318): el mes anterior de Notion sale en su mes, con su etiqueta y solo para mirar', async () => {
    const oct = (n, dia) => ({ id: `s1-p${n}`, name: `Foto 0.${n}`, type: 'Foto', date: `2026-10-${String(dia).padStart(2, '0')}T12:00:00.000+02:00` });
    await limpiar();
    const r = await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1), pub(2)], past: [oct(1, 5), oct(2, 9)], force: true });
    ok(r && r.key === `${CLIENTE}-${MES}`, 'no se abrió el tablero de prueba: ' + json(r));
    await hasta(() => q('.feed .grid .cell.notion'), 4000, 'el mes anterior en el feed');
    ok(!q('.feed .legend') && q('.feed').firstElementChild === q('.feed .grid'), 'sigue la fila encima del feed');
    ok(!q('.lockbtn') && !/Debajo:|a preparar|de tu mesa/.test(q('.feed').textContent), 'quedan textos o el botón de la fila');
    ok(!q('.feed .pmonth') && !q('.feed .cell.past[data-prev]') && !q('.feed .cell.locked'), 'queda el candado o la franja');
    igual(qa('.feed .fmes[data-mes="2026-10"] .cell').map(c => [c.dataset.notion, (c.querySelector('.mpill') || { textContent: '' }).textContent]), [['s1-p2', 'Oct'], ['s1-p1', '']], 'octubre de Notion, con su etiqueta');
  });

  prueba('S2', '«Abrir todas las notas» va en el clic derecho del feed (D-282, antes un icono de la barra, D-152): apagada sin ninguna Nota, «Cerrar todas las notas» mientras están abiertas y nunca en «Vista cliente»', async () => {
    await tablero([pub(1), pub(2)]);
    const menu = async () => { const g = q('.feed .grid'), r = g.getBoundingClientRect(); g.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.x + 5, clientY: r.y + 5, view: W })); await espera(20); const m = q('.cpmenu[aria-label="Feed"]'); return m && m.querySelector('[role="menuitem"]'); };
    ok(!q('.bar .memobtn'), 'sigue el icono de notas en la barra');
    let b = await menu(); ok(b && b.disabled && /Abrir todas las notas/.test(b.textContent), 'sin ninguna Nota no está apagada'); tecla('Escape', { en: D.activeElement }); await espera(20);
    M._in.openDetail('r1', 0);
    const memo = await hasta(() => q('.detail textarea.memo'), 2000, 'el campo Nota');
    memo.focus(); memo.value = 'S2 nota'; memo.dispatchEvent(new W.Event('input', { bubbles: true }));
    M._in.closeDetail();
    await hasta(() => q('.cell[data-slot="r1"] .pit'), 2000, 'el post-it de la Nota');
    b = await menu(); ok(b && !b.disabled, 'con una Nota sigue apagada'); b.click(); await espera(30);
    ok(q('#mesa').classList.contains('memos'), 'no abrió las notas');
    b = await menu(); ok(/Cerrar todas las notas/.test(b.textContent), 'abiertas, no ofrece cerrarlas'); b.click(); await espera(30);
    ok(!q('#mesa').classList.contains('memos'), 'no cerró las notas');
    q('.clientToggle').click(); await espera(30);
    try { ok(!(await menu()), 'sale en «Vista cliente»'); }
    finally { q('.clientToggle').click(); await espera(30); }
  });

  // =====================================================================================================
  // Mesa más limpia (D-154 y siguientes): una prueba por propuesta, LZ<número de la propuesta>
  // =====================================================================================================
  // rehacer: pone al día una prueba que cambia a propósito (misma id, otra comprobación)
  const rehacer = (id, titulo, fn) => { const t = T.find(x => x.id === id); if (t) { t.titulo = titulo; t.fn = fn; } else prueba(id, titulo, fn); };
  // ----- las propuestas de la mesa (todo menos el editor y el diseñador): LZ<número> -----
  const dbl = el => { ok(el, 'no está la pieza del doble clic'); el.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true, view: W })); };
  const seVe = s => { const e = typeof s === 'string' ? q(s) : s; return !!e && W.getComputedStyle(e).display !== 'none' && !!e.getClientRects().length; };
  const conCliente = async fn => { q('.clientToggle').click(); await espera(40); try { await fn(); } finally { if (q('.clientToggle').checked) { q('.clientToggle').click(); await espera(40); } } };
  const sinBoton = (que, re = /^(Cancelar|Cerrar|Entendido)$/) => { const d = dialogo(); ok(d, 'no se abrió ' + que); ok(!qa('.detail .row button, .detail .form button').some(b => re.test(b.textContent.trim())), `sigue «${re.source}» en ${que}`); ok(d.querySelector('.card > .x'), 'falta la × en ' + que); };
  const focoEnX = que => ok(D.activeElement === q('.detail .card > .x'), `${que}: el foco no está en la × (${D.activeElement && D.activeElement.outerHTML.slice(0, 80)})`);
  async function conHueco(id) {   // un carrusel con una diapositiva con un hueco vacío: «Revisar» tiene algo que decir
    await abrirEditor(id); accion('sl-add'); compDe(ed().i).els.push(huecoEl('hx', 0.1, 0.1, 0.8, 0.8)); await aplicarEditor();
  }

  prueba('LZ1', '«Vista cliente» no enseña «+ Cliente», «⋯», «+ Hueco» ni «Guardado» (ni «⇅», que ya no está, D-263); «No se pudo guardar» sí; al quitarla vuelven (D-154)', async () => {
    await tablero([pub(1), pub(2)]);
    const P = ['.tabs .tedit'];   // sin ⇅ (D-263), ni «+ Hueco» en la barra (D-282: va en el clic derecho del feed, FH2) ni «+ Cliente» (D-284: va en el menú del símbolo, SB1)
    P.forEach(s => ok(seVe(s), 'no sale sin la vista cliente: ' + s));
    q('.save').classList.remove('err'); q('.save').textContent = 'Guardado';
    await conCliente(async () => {
      P.forEach(s => ok(!seVe(s), 'sale en «Vista cliente»: ' + s));
      ok(!seVe('.save'), '«Guardado» sale en «Vista cliente»');
      q('.save').classList.add('err'); q('.save').textContent = 'No se pudo guardar';
      try { ok(seVe('.save'), '«No se pudo guardar» no sale en «Vista cliente»'); } finally { q('.save').classList.remove('err'); q('.save').textContent = ''; }
      ok(seVe('.bar .sw'), 'el interruptor de la vista no se ve');
      igual(qa('.feed .cell.filler').length, 0, 'hay huecos negros');
    });
    P.forEach(s => ok(seVe(s), 'no vuelve al quitar la vista: ' + s));
  });

  prueba('LZ2', 'Los diálogos que solo informan se cierran con la ×, Esc o un clic fuera: «Revisar» sin «Entendido» y con el foco en la ×; la lista de vencidas, vacía, sin «Cerrar» (D-155; la de «cambiadas» se quitó con los restos de Notion, D-367)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('lz2-a.jpg'), await foto('lz2-b.jpg')]);
    await conHueco('r1');
    await revisarUI();
    sinBoton('«Revisar»'); focoEnX('«Revisar»');
    tecla('Escape'); await hasta(() => !dialogo(), 2000, 'cerrar con Esc');
    M.calendario.vencidas(); await hasta(() => ventanaV(), 2000, 'la lista de vencidas');
    ok(/No queda ninguna vencida/.test(dialogo().textContent), 'la lista vacía: ' + dialogo().textContent); sinBoton('la lista de vencidas vacía'); M._in.closeDetail();
  });

  prueba('LZ3', 'Fuera los textos de ayuda que no dicen nada nuevo: «Nuevo cliente», «Editar cliente», el menú de copias (antes ⇅, D-263), «Nueva carpeta», «Revisar», «Descargar fotos» y vencidas (D-156)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2)]);
    await poner('r1', [await foto('lz3-a.jpg'), await foto('lz3-b.jpg')]);
    await nuevoCliente(); let t = dialogo().textContent;
    ok(!/pestaña vacía|día del mes,/.test(t) && /Inicio de ciclo/.test(t), 'Nuevo cliente: ' + t); M._in.closeDetail();   // «(1-28)» se fue con el selector de día (D-304), a propósito
    q('.tabs .tedit').click(); await hasta(() => q('.detail [data-form="editclient"]'), 3000, 'Editar cliente'); t = dialogo().textContent;
    ok(!/la de su Instagram|día del mes/.test(t) && /Foto de perfil/.test(t) && /\(los meses ya cargados conservan el suyo\)/.test(t), 'Editar cliente: ' + t); M._in.closeDetail();   // D-304, a propósito
    t = mcAbrir().textContent;   // el menú de copias (D-263) dice lo que decía ⇅
    ok(!/En el otro Mac/.test(t) && /Una copia de toda la Mesa/.test(t), 'copias: ' + t); mcCerrar();   // «Exportar…» (D-284)
    M.carpetasUI.accion('cp-nueva'); await hasta(() => q('.detail [data-form="cp-nueva"]'), 2000, 'Nueva carpeta'); t = dialogo().textContent;
    ok(!/En la bandeja de este cliente/.test(t), 'Nueva carpeta: ' + t); M._in.closeDetail();
    M.calendario.vencidas(); await hasta(() => ventanaV(), 2000, 'la lista de vencidas'); M._in.closeDetail();
    M.descargar.elegir('r1'); M.descargar.abrir(); await hasta(() => ventanaDl(), 3000, 'Descargar fotos'); t = ventanaDl().textContent;
    ok(!/de la más cercana|Desmarca lo que no quieras/.test(t) && !t.includes(NOMBRE) && !qa('.dl-ph span').some(x => /pieza|portada/.test(x.textContent)), 'Descargar fotos: ' + t); M._in.closeDetail();
    M.descargar.vaciar();
    await conHueco('r1');
    const d = await revisarUI(); t = d.textContent;
    ok(!/Pulsa uno para abrirlo/.test(t) && !t.includes(NOMBRE + ','), '«Revisar»: ' + t); M._in.closeDetail();
  });

  // al día a propósito (pieza 4, D-323): el chip del mes y su «1/3» ya no existen; el título del mes en la cabecera de meses sigue diciendo
  // «N de M con foto» solo a Kevin, sin cifras a la vista
  prueba('LZ4', 'La línea de cifras ya no dice «N/M con foto»: lo dice el título del mes en la cabecera de meses, «Noviembre 2026 · N de M con foto» (no en «Vista cliente»), sin cifras a la vista (D-157, D-323)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    await poner('r1', [await foto('lz4.jpg')]);
    const mes = () => q('.bar .mescab .mescab-mes[aria-current="true"]');
    await hasta(() => mes() && mes().title === 'Noviembre 2026 · 1 de 3 con foto', 3000, 'el título del mes con 1 de 3');
    ok(!q('.bar .stats') && !/con foto|con contexto/.test(q('.bar').textContent), 'sigue «con foto» o «con contexto»: ' + q('.bar').textContent);   // al día a propósito: «N con contexto» sale de la barra (D-372)
    ok(!/\d\s*\/\s*\d/.test(q('.bar .mescab').textContent), 'cifras a la vista: ' + q('.bar .mescab').textContent);
    await conCliente(async () => { igual(mes().title, 'Noviembre 2026', 'el título en «Vista cliente»'); });
    igual(mes().title, 'Noviembre 2026 · 1 de 3 con foto', 'el título al quitar la vista');
  });

  prueba('LZ5', 'El recuadro «Arrastra aquí…» de la bandeja solo sale con la vista vacía: en una carpeta vacía sí; con fotos o carpetas (la raíz lleva «Historias»), no (D-158)', async () => {
    W.localStorage.setItem('mesa-bandeja-plegada', '0');
    await tablero([pub(1)]);
    const drop = () => q('.side > .tray .drop');
    await hasta(() => drop(), 3000, 'la bandeja');
    ok(!seVe(drop()), 'sale en la raíz, que tiene la carpeta «Historias»');
    const c = M.crearCarpeta('LZ5').id; M._in.trayAbrir(c);
    await hasta(() => M._in.trayCarpeta === c, 2000, 'la carpeta abierta');
    await hasta(() => seVe(drop()), 2000, 'el recuadro en la carpeta vacía');
    await M.addFiles([await foto('lz5.jpg')], null, { carpeta: c });
    await hasta(() => q('.side > .tray .titem'), 3000, 'la foto en la carpeta');
    ok(!seVe(drop()), 'sale con fotos en la carpeta');
    M._in.trayAbrir(null);
  });

  prueba('LZ7', 'Doble clic en la barra de zoom de la ventana (o en «Zoom», o donde caiga el segundo clic justo tras un clic en ella): sin zoom y centrada, un paso de ⌘Z; desde centrada o sin recorte guardado, ninguno (D-159)', async () => {
    await tablero([pub(1), pub(2)]);
    const [f] = await poner('r1', [await foto('lz7.jpg', 1600, 1600)]);
    M._test.setCrop(f, 'r1', { cx: 0.3, cy: 0.4, z: 1.8 }); await M.flush(); await espera(2100);   // pasados los 2 s que juntan los cambios de un encuadre
    const crop = () => { const c = M._in.cropOf(f, slot('r1')); return [+c.cx.toFixed(3), +c.cy.toFixed(3), +c.z.toFixed(3)]; };
    M._in.openDetail('r1', 0);
    const z = await hasta(() => q('.detail .ptools .zoom'), 3000, 'la barra de zoom');
    ok(/^Zoom · doble clic: sin zoom y centrada$/.test(z.title), 'el título: ' + z.title);
    const u0 = M._test.hist().undo;
    dbl(z); await espera(60);
    igual(crop(), [0.5, 0.5, 1], 'el encuadre tras el doble clic');
    igual(M._test.hist().undo, u0 + 1, 'pasos de ⌘Z');
    await M._test.undo(); await espera(60);
    igual(crop(), [0.3, 0.4, 1.8], '⌘Z no lo devuelve');
    if (!q('.detail .zoomr')) { M._in.openDetail('r1', 0); await hasta(() => q('.detail .zoomr'), 2000, 'la ventana'); }
    q('.detail .zoomr').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
    dbl(q('.detail .ptools')); await espera(60);
    igual(crop(), [0.5, 0.5, 1], 'el segundo clic a su lado, en la fila');
    const u1 = M._test.hist().undo;
    const zr = await hasta(() => q('.detail .zoomr'), 2000, 'la barra');
    zr.value = '1.4'; zr.dispatchEvent(new W.Event('input', { bubbles: true })); zr.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(40);
    dbl(q('.detail .ptools .zoom')); await espera(60);
    igual(crop(), [0.5, 0.5, 1], 'desde centrada');
    igual(M._test.hist().undo, u1, 'desde centrada, el clic y el doble clic dejan un paso');
    M._in.closeDetail();
    // una foto sin recorte guardado: el doble clic no deja paso ni recorte
    const [g] = await poner('r2', [await foto('lz7-b.jpg', 1600, 1600)]); await M.flush(); await espera(2100);
    M._in.openDetail('r2', 0); await hasta(() => q('.detail .ptools .zoom'), 3000, 'la ventana de r2');
    const u2 = M._test.hist().undo;
    dbl(q('.detail .ptools .zoom')); await espera(60);
    igual([M._test.hist().undo, !!(M.board().crops || {})[g]], [u2, false], 'sin recorte guardado: pasos y recorte');
    // el segundo clic cae fuera de la fila, cerca del primero (la fila bajó): cuenta
    M._test.setCrop(g, 'r2', { cx: 0.3, z: 1.5 }); await M.flush(); await espera(2100);
    M._in.openDetail('r2', 0); const zr2 = await hasta(() => q('.detail .zoomr'), 2000, 'la barra'), rz = zr2.getBoundingClientRect();
    zr2.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, clientX: rz.left + 20, clientY: rz.top + 5 }));
    q('.detail .pleft').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true, view: W, clientX: rz.left + 22, clientY: rz.top + 17 }));
    await espera(60);
    const cg = M._in.cropOf(g, slot('r2')); igual([+cg.cx.toFixed(3), +cg.z.toFixed(3)], [0.5, 1], 'el segundo clic fuera de la fila');
    M._in.closeDetail();
  });

  prueba('LZ8', 'Sin «Centrar» en la ventana de una foto ni en la de un reel: lo hace el doble clic del zoom (D-159)', async () => {
    await tablero([pub(1), pub(2, 'Reel')]);
    await poner('r1', [await foto('lz8-a.jpg')]); await poner('r2', [await foto('lz8-b.jpg', 1080, 1920)]);
    for (const id of ['r1', 'r2']) {
      M._in.openDetail(id, 0); await hasta(() => q('.detail .ptools .zoom'), 3000, 'la barra de zoom de ' + id);
      ok(!q('.detail [data-act="center"]') && !/Centrar/.test(q('.detail .ptools').textContent), 'sigue «Centrar» en ' + id); M._in.closeDetail();
    }
  });

  prueba('LZ11', 'Sin «Cancelar» junto al botón principal: Nuevo cliente, Editar cliente, Nueva carpeta, Borrar la carpeta, el bloqueo del mes anterior, «Ya usada» y Descargar fotos; el foco, en la × donde estaba en «Cancelar» o en la página (D-155)', async () => {
    await limpiar();
    const r = await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1), pub(2)], past: [{ id: 'lz11-p', name: 'Foto 0.1', type: 'Foto', date: '2026-10-05T12:00:00.000+02:00' }], force: true });
    ok(r && r.key === `${CLIENTE}-${MES}`, 'no se abrió el tablero: ' + json(r));
    await nuevoCliente(); sinBoton('Nuevo cliente'); M._in.closeDetail();
    q('.tabs .tedit').click(); await hasta(() => q('.detail [data-form="editclient"]'), 3000, 'Editar cliente'); sinBoton('Editar cliente'); M._in.closeDetail();
    M.carpetasUI.accion('cp-nueva'); await hasta(() => q('.detail [data-form="cp-nueva"]'), 2000, 'Nueva carpeta'); sinBoton('Nueva carpeta'); M._in.closeDetail();
    const c = M.crearCarpeta('LZ11'); M.pedirBorrarCarpeta(c.id);
    await hasta(() => q('.detail [data-act="carpeta-borrar"]'), 2000, 'Borrar la carpeta'); sinBoton('Borrar la carpeta'); focoEnX('Borrar la carpeta'); M._in.closeDetail();
    M._in.withPrev(() => {}, 'none');   // the feed has no lock since D-318: the calendar's previous month still asks
    await hasta(() => q('.detail [data-act="unlock-always"]'), 2000, 'el bloqueo'); sinBoton('el bloqueo'); focoEnX('el bloqueo'); M._in.closeDetail();
    const [f] = await poner('r1', [await foto('lz11.jpg')]);
    M._test.addToSlot('r2', [f]);
    await hasta(() => q('.detail [data-act="repe"]'), 3000, '«Ya usada»'); sinBoton('«Ya usada»'); focoEnX('«Ya usada»'); M._in.closeDetail();
    M.descargar.elegir('r1'); M.descargar.abrir(); await hasta(() => ventanaDl(), 3000, 'Descargar fotos'); sinBoton('Descargar fotos'); M._in.closeDetail(); M.descargar.vaciar();
  });

  prueba('LZ12', 'Al abrir un tablero con vencidas no sale el aviso «N vencidas · Ver»: «N vencidas» de la cabecera del calendario abre la lista (D-160)', async () => {
    try {
      reloj('2026-11-10', '12:00');
      await tablero([pub(1, 'Foto', 2), pub(2, 'Foto', 20)]);
      await revisarV(true); await espera(300);
      ok(!toastCon(/vencida/), 'sale el aviso al abrir');
      const v = await hasta(() => q('.side > .cal .cvenc'), 3000, '«1 vencida» en el calendario');
      v.click(); await hasta(() => ventanaV(), 2000, 'la lista desde el calendario'); M._in.closeDetail();
      // tras «Vista cliente» y un redibujo dentro de ella, «1 vencida» vuelve en cuanto se quita la vista
      q('.clientToggle').click(); await espera(40);
      ok(!q('.side > .cal .cvenc'), 'sale «1 vencida» en «Vista cliente»');
      q('.side > .cal [data-cal="next"]:not([disabled]), .side > .cal [data-cal="prev"]:not([disabled])') && q('.side > .cal [data-cal="next"]:not([disabled]), .side > .cal [data-cal="prev"]:not([disabled])').click(); await espera(40);
      q('.clientToggle').click(); await espera(40);
      ok(q('.side > .cal .cvenc'), 'al quitar «Vista cliente» no vuelve «1 vencida»');
      // la lista que se vacía deja el foco en la × (D-155)
      M.calendario.vencidas(); await hasta(() => filaV('r1'), 2000, 'r1 en la lista');
      filaV('r1').querySelector('[data-cal="v-pub"]').focus(); enFilaV('r1', 'v-pub'); await hasta(() => /No queda ninguna vencida/.test(ventanaV().textContent), 2000, 'la lista vacía');
      ok(D.activeElement === q('.detail .card > .x'), 'vaciada, el foco no está en la ×: ' + (D.activeElement && D.activeElement.outerHTML.slice(0, 60)));
      M._in.closeDetail();
    } finally { if (q('.clientToggle') && q('.clientToggle').checked) q('.clientToggle').click(); volverReloj(); }
  });

  prueba('LZ13', 'El calendario no habla de Notion (D-357; antes D-160): ni «Notion a fecha de», ni «Igual que Notion», ni «N cambios sin subir», también con una fecha movida', async () => {
    await tablero([pub(1), pub(2)]);
    const cal = await hasta(() => q('.side > .cal .calhead'), 3000, 'el calendario');
    M._test.setDate('r1', '2026-11-20T12:00:00.000+01:00'); await espera(200); if (M.calendario && M.calendario.render) M.calendario.render(); await espera(60);
    ok(!q('.side > .cal .csync') && !/Notion|sin subir/.test(q('.side > .cal .calhead').textContent), 'el calendario habla de Notion: ' + q('.side > .cal .calhead').textContent);
  });
  prueba('LZ14', 'Sin «+ Mes» en la barra del mes (D-157)', async () => {
    await tablero([pub(1)]);
    await hasta(() => q('.bar .mescab .mescab-mes'), 3000, 'la barra del mes');   // al día a propósito: la cabecera de meses en vez de los chips (D-323)
    ok(!q('.bar [data-act="howmonth"]') && !qa('.bar button').some(b => b.textContent.trim() === '+ Mes'), 'sigue «+ Mes»');
  });

  prueba('LZ17', 'La ventana de un carrusel no repite su tipo delante del formato (D-156)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('lz17-a.jpg'), await foto('lz17-b.jpg')]);
    M._in.openDetail('r1', 0); const t = await hasta(() => q('.detail .ptools .seg'), 3000, 'el formato');
    ok(!qa('.detail .ptools .muted').some(x => x.textContent.trim() === 'Carrusel'), 'sigue «Carrusel» delante del formato');
    ok(t.parentElement.firstElementChild === t, 'el formato no va primero');
    M._in.closeDetail();
  });

  prueba('LZ18', 'La ventana de un reel no lleva «Portada del reel · 9:16 · las líneas marcan el 3:4 del perfil» (D-156)', async () => {
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('lz18.jpg', 1080, 1920)]);
    M._in.openDetail('r1', 0); await hasta(() => q('.detail .ptools .zoom'), 3000, 'la ventana del reel');
    ok(!/Portada del reel|las líneas marcan/.test(q('.detail .pleft').textContent), 'sigue el texto: ' + q('.detail .pleft').textContent);
    ok(q('.detail .gguide span') && /Así se ve en el perfil/.test(q('.detail .gguide span').textContent), 'falta «Así se ve en el perfil»');
    M._in.closeDetail();
  });

  prueba('LZ19', 'Una foto con imagen del editor no lleva «Editada: se sube tal cual · cámbiala en «Editar»» bajo la foto: lo dice la línea de la columna (D-156)', async () => {
    await tablero([pub(1)]);
    await poner('r1', [await foto('lz19.jpg')]);
    await abrirEditor('r1'); accion('add-txt'); await aplicarEditor();
    M._in.openDetail('r1', 0); await hasta(() => q('.detail .ptools'), 3000, 'la ventana');
    ok(!/Editada: se sube tal cual/.test(q('.detail .pleft').textContent), 'sigue el texto bajo la foto');
    ok(/1 página editada · se sube tal cual/.test(q('.detail').textContent), 'falta la línea de la columna');
    M._in.closeDetail();
  });

  prueba('LZ20', 'La vista de historias no dice «N historias en este mes» cuando hay alguna; sin ninguna, sí lo dice (D-156)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.hs, 4000, 'historias.js');
    M.hs.ver(true);
    try {
      const r0 = await hasta(() => q('.hv-res'), 3000, 'la línea de vacío');
      ok(/Aún no hay historias en este mes/.test(r0.textContent), 'vacío: ' + r0.textContent);
      await M.cargarHistorias([{ date: `${MES}-05T10:00:00.000Z`, order: 1, note: 'LZ20' }]);
      await hasta(() => q('.hv-card'), 3000, 'la historia');
      ok(!q('.hv-res'), 'sigue «N historias en este mes»: ' + (q('.hv-res') || {}).textContent);
    } finally { M.hs.ver(false); }
  });

  prueba('LZ21', 'Sin puntos de posición sobre la foto de un carrusel: la tira de debajo marca la misma (D-156)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('lz21-a.jpg'), await foto('lz21-b.jpg'), await foto('lz21-c.jpg')]);
    M._in.openDetail('r1', 1); await hasta(() => q('.detail .strip'), 3000, 'la tira');
    ok(!q('.detail .stage .dots'), 'siguen los puntos');
    ok(q('.detail .strip .th.on[data-k="1"]') && q('.detail .stage .nav.next'), 'la tira o las flechas');
    M._in.closeDetail();
  });

  const tresCaptions = id => M.loadCaptions([{ slotId: id, options: [{ tone: 'Cercano', text: 'Uno' }, { tone: 'Directo', text: 'Dos' }, { tone: 'Poético', text: 'Tres' }] }]);
  prueba('LZ22', 'La caja del caption elegido no lleva la etiqueta «Elegida»: lo dicen el radio, el borde y «Elegido: Caption N» (D-156)', async () => {
    await tablero([pub(1)]);
    tresCaptions('r1'); M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 1 } });
    M._in.openDetail('r1', 0); await hasta(() => q('.detail .capbox.on'), 3000, 'el caption elegido');
    ok(!/Elegida/.test(q('.detail .capbox.on').textContent) && !q('.detail .capbox em'), 'sigue «Elegida»');
    ok(q('.detail .capbox.on .cappick').checked && /Elegido: Caption 2/.test(q('.detail .caphead').textContent), 'el radio o la píldora');
    M._in.closeDetail();
  });

  prueba('LZ23', '«Con textos / Solo la foto» solo sale si alguna pieza lleva textos (D-162)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('lz23-a.jpg')]); await poner('r2', [await foto('lz23-b.jpg')]);
    M.descargar.elegir('r1'); M.descargar.abrir(); await hasta(() => ventanaDl(), 3000, 'Descargar fotos');
    ok(!q('.detail input[name="dl-txt"]') && !/Con textos|Solo la foto/.test(ventanaDl().textContent), 'sale sin piezas con textos');
    ok(q('.detail input[name="dl-res"]'), 'falta la resolución'); M._in.closeDetail(); M.descargar.vaciar();
    await abrirEditor('r2'); accion('add-txt'); await aplicarEditor();
    M.descargar.elegir('r1'); M.descargar.elegir('r2'); M.descargar.abrir(); await hasta(() => ventanaDl(), 3000, 'Descargar fotos');
    ok(q('.detail input[name="dl-txt"][value="sin"]'), 'no sale con una pieza con textos');
    // desmarcada la única pieza con textos, se va; marcada otra vez, vuelve
    const grupo = () => q('.detail .dl-op[aria-label="Textos"]'), pz2 = q('.detail .dl-pz input[data-slot="r2"]');
    ok(seVe(grupo()), 'con la pieza con textos marcada no se ve');
    pz2.click(); await espera(30); ok(!seVe(grupo()), 'desmarcada la pieza con textos, sigue «Con textos / Solo la foto»');
    pz2.click(); await espera(30); ok(seVe(grupo()), 'marcada otra vez, no vuelve');
    M._in.closeDetail(); M.descargar.vaciar();
  });

  prueba('LZ24', '«Revisar» sin nada que revisar da un aviso ligero «Todo en orden: nada que revisar» y no abre ventana (D-162)', async () => {
    await tablero([pub(1)]);
    await poner('r1', [await foto('lz24.jpg', 1440, 1800)]);
    M._in.clearToasts();
    M.revisar.ver();   // al día a propósito: sin el botón «Revisar» (D-572)
    await hasta(() => toastCon(/^Todo en orden: nada que revisar/), 4000, 'el aviso');
    ok(!dialogo(), 'abre una ventana');
  });

  prueba('LZ28', 'La barra del mes no lleva el avatar, el nombre grande ni el @: «⋯ Editar cliente» va junto a la pestaña del cliente (D-157)', async () => {
    await tablero([pub(1)]);
    await hasta(() => q('.bar .mescab'), 3000, 'la barra del mes');   // al día a propósito: la cabecera de meses en vez de los chips (D-323)
    ok(!q('.bar .ident') && !q('.bar .av') && !q('.bar .who'), 'sigue la identificación');
    const t = q('.tabs .tab.on + .tedit'); ok(t && seVe(t), '«⋯» no está junto a la pestaña');
    t.click(); await hasta(() => q('.detail [data-form="editclient"]'), 3000, '«⋯» no abre Editar cliente'); M._in.closeDetail();
  });

  prueba('LZ29', '«+ Carpeta» y «Subir carpeta» salen de la fila de pestañas y van al clic derecho de la bandeja, en un hueco, una foto o una carpeta (D-158)', async () => {
    W.localStorage.setItem('mesa-bandeja-plegada', '0');
    await tablero([pub(1)]);
    const tb = await hasta(() => q('.side > .tray .tbody'), 3000, 'la bandeja');
    ok(!q('.tray [data-act="cp-nueva"], .tray [data-act="cp-subir"]'), 'siguen los botones');
    const menu = async el => { el.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 200, view: W })); const m = await hasta(() => q('.cpmenu'), 2000, 'el menú'); return [...m.querySelectorAll('button')].map(b => b.childNodes[0].textContent); };
    let its = await menu(tb);
    ok(its.includes('Nueva carpeta…') && its.includes('Subir carpeta…'), 'en un hueco: ' + its);
    ok(D.activeElement && D.activeElement.childNodes[0] && D.activeElement.childNodes[0].textContent === 'Nueva carpeta…', 'el foco no está en el primero que funciona: ' + (D.activeElement && D.activeElement.textContent));
    [...q('.cpmenu').querySelectorAll('button')].find(b => b.textContent === 'Nueva carpeta…').click();
    const inp = await hasta(() => q('.detail [data-form="cp-nueva"] input'), 2000, 'Nueva carpeta');
    inp.value = 'LZ29'; q('.detail [data-form="cp-nueva"]').requestSubmit(); await espera(60);
    const c = await hasta(() => M.carpetas().find(x => x.name === 'LZ29'), 2000, 'la carpeta creada');
    await M.addFiles([await foto('lz29.jpg')]);
    its = await menu(await hasta(() => q('.side > .tray .titem'), 2000, 'la foto')); ok(its.includes('Nueva carpeta…') && its.includes('Copiar'), 'en una foto: ' + its); M.carpetasUI.cerrarMenu();
    its = await menu(await hasta(() => q(`.side > .tray .tcarpeta[data-id="${c.id}"]`), 2000, 'la carpeta')); ok(its.includes('Subir carpeta…') && its.includes('Borrar carpeta…'), 'en una carpeta: ' + its); M.carpetasUI.cerrarMenu();
  });

  prueba('LZ30', 'Doble clic en el nombre del mes del calendario: vuelve al mes con el que abre el tablero, sin paso de ⌘Z (D-159)', async () => {
    await tableroDos();
    await hasta(() => calMes(), 3000, 'el calendario');
    // el reloj de la batería está el 1 oct 2026, antes del tablero (nov y dic): abre en su mes más cercano a hoy, noviembre
    const ini = 'Noviembre 2026', otro = 'Diciembre 2026';
    await irMes(otro);
    ok(/ · doble clic: el más cercano a hoy$/.test(q('.side > .cal .cmes').title), 'el título: ' + q('.side > .cal .cmes').title);
    const u = M._test.hist().undo;
    dbl(q('.side > .cal .cmes')); await espera(40);
    igual(calMes(), ini, 'el mes tras el doble clic');
    igual(M._test.hist().undo, u, 'dejó un paso de ⌘Z');
  });

  prueba('LZ34', 'Sin «En Notion: …» ni su doble clic en la ventana (D-357; antes D-159): con fecha y tipo cambiados, la línea es la de la web', async () => {
    await tablero([pub(1), pub(2)]);
    M._test.setDate('r1', '2026-11-20T12:00:00.000+01:00'); M._test.setType('r1', 'Carrusel');
    M._in.openDetail('r1', 0); await hasta(() => dialogo(), 3000, 'la ventana');
    ok(!q('.detail .pnot > .pnotx') && !/Notion/.test(q('.detail .phead').textContent), 'sigue «En Notion»');
    M._in.closeDetail();
  });
  prueba('LZ35', 'Sin «Volver a la fecha de Notion» ni «Volver a {tipo}» (D-159, D-357)', async () => {
    await tablero([pub(1)]);
    M._test.setDate('r1', '2026-11-21T12:00:00.000+01:00');
    M._in.openDetail('r1', 0); await hasta(() => dialogo(), 3000, 'la ventana');
    ok(!q('.detail [data-act="datereset"], .detail [data-act="typereset"]') && !/Volver a/.test(q('.detail .phead').textContent), 'siguen los enlaces');
    M._in.closeDetail();
  });
  prueba('LZ36', 'Una publicación Por aprobar no lleva «Aprobar»: se aprueba con «Aprobado» en su desplegable (D-161)', async () => {
    await tablero([pub(1)]);
    await porAprobar(['r1'], 'lz36');
    M._in.openDetail('r1', 0); const s = await hasta(() => q('.detail .essel'), 3000, 'el estado');
    ok(!q('.detail [data-act="aprobar"]') && !qa('.detail button').some(b => b.textContent.trim() === 'Aprobar'), 'sigue «Aprobar»');
    const u = M._test.hist().undo;
    s.value = 'aprobado'; s.dispatchEvent(new W.Event('change', { bubbles: true }));
    await hasta(() => M._in.estadoDe(slot('r1')) === 'aprobado', 2000, 'Aprobado desde el desplegable');
    igual(M._test.hist().undo, u + 1, 'pasos de ⌘Z');
    M._in.closeDetail();
  });

  prueba('LZ37', 'Un carrusel no lleva «◀ Mover» ni «Mover ▶»: se ordena arrastrando la tira (D-161)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('lz37-a.jpg'), await foto('lz37-b.jpg')]);
    M._in.openDetail('r1', 0); await hasta(() => q('.detail .strip'), 3000, 'la tira');
    ok(!q('.detail [data-act="left"], .detail [data-act="right"]') && !/Mover/.test(q('.detail .pacts').textContent), 'siguen los botones');
    M._in.closeDetail();
  });

  prueba('LZ38', '«Guardado» se va a los 2 s; «No se pudo guardar» se queda (D-157)', async () => {
    await tablero([pub(1)]);
    M._test.setNote('r1', 'LZ38');
    await hasta(() => q('.save').textContent === 'Guardado', 3000, '«Guardado»');
    await hasta(() => q('.save').textContent === '', 3500, 'que «Guardado» se vaya');
  });

  prueba('LZ39', 'Un caption cambiado no lleva «Editado»: «Volver al original» ya lo dice (D-156)', async () => {
    await tablero([pub(1)]);
    tresCaptions('r1');
    M._in.openDetail('r1', 0); const t = await hasta(() => q('.detail .capbox[data-k="0"] textarea.capt'), 3000, 'el caption');
    t.value = 'Uno cambiado'; t.dispatchEvent(new W.Event('input', { bubbles: true })); await espera(40);
    const b = q('.detail .capbox[data-k="0"]');
    ok(b.classList.contains('edited') && seVe(b.querySelector('.caprev')), 'falta «Volver al original»');
    ok(!/Editado/.test(b.querySelector('.caprow').textContent), 'sigue «Editado»');
    M._in.closeDetail();
  });

  prueba('LZ40', 'Sin captions, la cabecera de Captions no lleva la píldora «Sin captions»; con captions, la suya (D-156)', async () => {
    await tablero([pub(1)]);
    M._in.openDetail('r1', 0); await hasta(() => q('.detail .caphead'), 3000, 'Captions');
    ok(!q('.detail .caphead .capst') && /Sin captions todavía/.test(q('.detail .capbody').textContent), 'sigue la píldora o falta el texto');
    M._in.closeDetail();
    tresCaptions('r1');
    M._in.openDetail('r1', 0); await hasta(() => q('.detail .caphead .capst'), 3000, 'la píldora con captions');
    ok(/Por elegir/.test(q('.detail .caphead .capst').textContent), 'la píldora: ' + q('.detail .caphead .capst').textContent);
    M._in.closeDetail();
  });

  prueba('LZ41', 'La marca de la barra superior es solo el icono, sin «Mesa de trabajo» (D-157)', async () => {
    await tablero([pub(1)]);
    ok(q('.appbar .brand svg') && !q('.appbar .brand').textContent.trim(), 'sigue el texto: ' + q('.appbar .brand').textContent);
    igual(D.title, 'Mesa de trabajo', 'el nombre de la pestaña');
  });

  prueba('LZ45', 'Doble clic en «Inicio de ciclo»: día 1 en «Nuevo cliente»; el guardado en «Editar cliente» (D-159)', async () => {
    await tablero([pub(1)]);
    await nuevoCliente();
    const l = await hasta(() => q('.detail label.dcl[for="nc-cycle"]'), 2000, 'la etiqueta');
    ok(/^Inicio de ciclo · doble clic: día 1$/.test(l.title), 'el título: ' + l.title);
    q('#nc-cycle').value = '12'; dbl(l); igual(q('#nc-cycle').value, '1', 'Nuevo cliente');
    M._in.closeDetail();
    q('.tabs .tedit').click();
    const l2 = await hasta(() => q('.detail label.dcl[for="ec-cycle"]'), 3000, 'Editar cliente'), i2 = q('#ec-cycle'), v0 = i2.value;
    ok(/^Inicio de ciclo · doble clic: el guardado$/.test(l2.title), 'el título: ' + l2.title);
    i2.value = v0 === '9' ? '10' : '9'; dbl(l2); igual(i2.value, v0, 'Editar cliente');
    M._in.closeDetail();
  });

  // ----- las propuestas del editor y del diseñador (subagente «editor»): LZ<número> y las rehechas -----
  // ---------- Mesa más limpia: el editor (libre.js) y el diseñador (diseno.js) ----------
  // un doble clic de verdad (el evento, con detail 2) en una pieza; la fila de una barra del panel por su data-lb
  const lzeDbl = el => { ok(el, 'no está la pieza del doble clic'); el.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 })); };
  const lzeFila = lb => { const i = q(`.lb-panel input[data-lb="${lb}"]`); ok(i, 'no está la barra ' + lb); return i.closest('.lb-rng'); };
  const lzePasos = () => ed().hist.undo.length;
  const lzeZ = (shift = false) => tecla('z', { meta: true, shift, code: 'KeyZ' });
  const lzeSuelto = () => { ed().hist.tag = null; };   // lo siguiente, un paso aparte (como tras 1,5 s)
  const lzeEl = id => compDe(ed().i).els.find(e => e.id === id);
  // el clic derecho sobre un elemento (en su centro, sobre el lienzo): el evento y el menú abierto
  function lzeDerecho(el) {
    const { W: sw, H: sh } = tam(), [x, y] = aVentana((el.x + el.w / 2) * sw, (el.y + el.h / 2) * sh);
    const e = raton('contextmenu', ed().cv, x, y, { button: 2 });
    return { e, m: q('.lb-cm:not([hidden])') };
  }
  const lzeItems = () => qa('.lb-cm button').map(b => [b.firstChild.textContent, b.querySelector('.lb-kb').textContent, b.disabled]);
  const lzeItem = t => qa('.lb-cm button').find(b => b.firstChild.textContent === t);

  prueba('LZ6', 'Sin ↶ ↷ en la cabecera del editor: ⌘Z y ⇧⌘Z siguen, y salen en «?»', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await abrirEditor('r1');
    const h = ed().el.querySelector('.lb-head');
    ok(!h.querySelector('[data-lb="undo"], [data-lb="redo"]') && !/[↶↷]/.test(h.textContent), 'siguen ↶ ↷ en la cabecera');
    accion('sl-add'); accion('add-txt'); igual(compDe(0).els.length, 1, 'no añadió el texto');
    lzeZ(); igual(compDe(0).els.length, 0, '⌘Z no deshizo');
    lzeZ(true); igual(compDe(0).els.length, 1, '⇧⌘Z no rehízo');
    const at = q('.lb-atajos').textContent; ok(/⌘Z/.test(at) && /⇧⌘Z/.test(at), '«?» no dice ⌘Z ni ⇧⌘Z');
    M.libre.cerrar();
  });

  prueba('LZ9', 'Doble clic en la fila de una barra (etiqueta, barra o cifra): Opacidad 100 %, Sombra, Borde, Esquinas y Margen 0, Grosor 4,5 px, velo 35 % y 60 %, textura 35 %, Separación 2 %; «Ángulo» 0°; un paso de ⌘Z con el clic de antes y ninguno si no cambia; con «Varios», todos; título «· doble clic: …» y sin selección', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('lz9a.jpg')]);
    await abrirEditor('r1');
    accion('cap', { id: 'r0' });
    const f = () => lzeEl('r0');
    // Sombra: título, sin selección, un paso; ⌘Z y ⇧⌘Z
    const r = lzeFila('sh');
    igual(r.title, 'Sombra · doble clic: sin sombra', 'el título de Sombra');
    igual([W.getComputedStyle(r.querySelector('span')).userSelect, W.getComputedStyle(r.querySelector('output')).userSelect], ['none', 'none'], 'la etiqueta o la cifra se seleccionan');
    deslizar('sh', 0.39); lzeSuelto();
    let n = lzePasos();
    lzeDbl(lzeFila('sh').querySelector('span'));
    igual([f().sh, lzePasos()], [0, n + 1], 'doble clic en la etiqueta de Sombra');
    igual(lzeFila('sh').querySelector('output').textContent, '0 %', 'la cifra no se puso al día');
    lzeZ(); igual(f().sh, 0.39, '⌘Z no la devolvió');
    lzeZ(true); igual(f().sh, 0, '⇧⌘Z');
    // el primer clic del doble clic movió la barra: el mismo paso, y como no cambia nada, ninguno
    lzeSuelto(); n = lzePasos();
    deslizar('sh', 0.6); lzeDbl(lzeFila('sh').querySelector('input'));
    igual([f().sh, lzePasos()], [0, n], 'doble clic en la barra ya en su valor: dejó un paso');
    lzeDbl(lzeFila('sh').querySelector('output'));
    igual(lzePasos(), n, 'doble clic en la cifra ya en su valor: dejó un paso');
    // con un clic que sí cambia algo: un solo paso con él
    deslizar('sh', 0.3); lzeSuelto(); n = lzePasos();
    deslizar('sh', 0.8); lzeDbl(lzeFila('sh').querySelector('input'));
    igual([f().sh, lzePasos()], [0, n + 1], 'el clic y el doble clic, un paso');
    lzeZ(); igual(f().sh, 0.3, '⌘Z no volvió a lo de antes del clic');
    lzeZ(true);
    // Opacidad, Borde, Esquinas
    for (const [lb, v, d, tit] of [['op', 0.4, 1, 'Opacidad · doble clic: 100 %'], ['b', 0.03, 0, 'Borde · doble clic: sin borde'], ['r', 0.5, 0, 'Esquinas · doble clic: sin redondear']]) {
      deslizar(lb, v); lzeSuelto(); n = lzePasos();
      igual(lzeFila(lb).title, tit, 'el título de ' + lb);
      lzeDbl(lzeFila(lb).querySelector('span'));
      igual([f()[lb], lzePasos()], [d, n + 1], 'doble clic en ' + lb);
    }
    // Margen (con «Encajar»): 0, la foto entera
    accion('encajar'); deslizar('fit', 0.1); lzeSuelto(); n = lzePasos();
    igual(lzeFila('fit').title, 'Margen · doble clic: 0 %, la foto entera', 'el título de Margen');
    lzeDbl(lzeFila('fit').querySelector('output'));
    igual([f().fit, lzePasos()], [0, n + 1], 'doble clic en Margen');
    // «Ángulo»: 0°
    accion('rotr'); lzeSuelto(); n = lzePasos();
    const ang = q('.lb-panel .lb-ang'); ok(ang, 'sin la palabra «Ángulo»');
    igual([ang.title, W.getComputedStyle(ang).userSelect], ['Ángulo · doble clic: 0°', 'none'], 'el título o la selección de «Ángulo»');
    lzeDbl(ang); igual([f().rot, lzePasos()], [0, n + 1], 'doble clic en «Ángulo»');
    ok(/^0°/.test(q('.lb-panel [data-pl="girar"] .lb-acc-s').textContent), 'el resumen de «Girar» no dice 0°');
    lzeZ(); igual(f().rot, 90, '⌘Z no devolvió el ángulo');
    // ya a 0° y con «Encajar»: el doble clic no deja paso ni quita el encaje
    lzeDbl(q('.lb-panel .lb-ang')); accion('encajar'); lzeSuelto(); n = lzePasos();
    ok(f().fit != null && !f().rot, 'sin encaje o sin 0° antes de probar');
    lzeDbl(q('.lb-panel .lb-ang')); igual([f().rot || 0, f().fit != null, lzePasos()], [0, true, n], 'doble clic en «Ángulo» ya a 0°');
    // la diapositiva: velo, textura y separación
    ed().sel = null; ed().mas = []; accion('velo', { v: 'grad' });
    const c = () => compDe(0);
    deslizar('velo-op', 0.81); lzeSuelto(); n = lzePasos();
    igual(lzeFila('velo-op').title, 'Intensidad · doble clic: 35 %', 'el título de la intensidad del velo');
    lzeDbl(lzeFila('velo-op').querySelector('span')); igual([c().velo.op, lzePasos()], [0.35, n + 1], 'intensidad del velo');
    deslizar('velo-alc', 0.9); lzeSuelto(); n = lzePasos();
    lzeDbl(lzeFila('velo-alc').querySelector('span')); igual([c().velo.alc, lzePasos()], [0.6, n + 1], 'alcance del velo');
    accion('tex', { v: 'grano' }); deslizar('tex-op', 0.7); lzeSuelto(); n = lzePasos();
    lzeDbl(lzeFila('tex-op').querySelector('span')); igual([c().tex.op, lzePasos()], [0.35, n + 1], 'intensidad de la textura');
    deslizar('gap', 0.05); n = lzePasos();
    igual(lzeFila('gap').title, 'Separación · doble clic: 2 %', 'el título de Separación');
    lzeDbl(lzeFila('gap').querySelector('span')); igual([ed().gap, lzePasos()], [0.02, n], 'Separación sin rejilla: la preferencia, sin paso (como hoy)');
    // Grosor de una línea: 4,5 px
    accion('add-forma', { v: 'linea' }); deslizar('gr', 20); lzeSuelto(); n = lzePasos();
    igual(lzeFila('gr').title, 'Grosor · doble clic: 4,5 px', 'el título del grosor');
    lzeDbl(lzeFila('gr').querySelector('span'));
    igual([lzeFila('gr').querySelector('input').value, lzePasos()], ['4.5', n + 1], 'grosor de la línea');
    // recién puesta (4,5 px): el clic y el doble clic no dejan paso ni la mueven
    accion('add-forma', { v: 'linea' }); lzeSuelto(); n = lzePasos(); const lid = ed().sel, l0 = json(lzeEl(lid));
    deslizar('gr', 8); lzeDbl(lzeFila('gr').querySelector('span'));
    igual([lzePasos(), json(lzeEl(lid))], [n, l0], 'el doble clic en Grosor ya a 4,5 px');
    // «Varios» (D-048): dos rectángulos con sombras distintas, a 0 los dos en un paso
    accion('add-forma', { v: 'rect' }); const a = ed().sel; accion('add-forma', { v: 'rect' }); const b = ed().sel;
    lzeEl(a).sh = 0.2; lzeEl(b).sh = 0.6;
    ed().sel = a; ed().mas = [b]; accion('pick-x'); lzeSuelto(); n = lzePasos();
    ok(lzeFila('sh').classList.contains('lb-mix'), 'la sombra no dice «Varios»');
    lzeDbl(lzeFila('sh').querySelector('span'));
    igual([lzeEl(a).sh, lzeEl(b).sh, lzePasos()], [0, 0, n + 1], 'con «Varios», a los dos en un paso');
    M.libre.cerrar();
  });

  prueba('LZ10', 'Sin barra flotante sobre lo elegido: Copiar, Duplicar y Delante / detrás siguen con ⌘C, ⌘D y ⌘] ⌘[ (en «?») y con ▲ ▼ de «Capas»', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await abrirEditor('r1');
    accion('sl-add'); accion('add-forma', { v: 'rect' }); accion('add-txt'); await dibujado();
    const [ra] = compDe(0).els;
    accion('cap', { id: ra.id }); await dibujado();
    ok(!q('.lb-fl, .lb-flm') && !qa('.lb-mid button').some(b => /^(Copiar|Duplicar|Delante \/ detrás)$/.test(b.textContent)), 'sigue la barra sobre lo elegido');
    tecla('d', { meta: true }); igual(compDe(0).els.length, 3, '⌘D no duplicó');
    accion('cap', { id: ra.id }); tecla(']', { meta: true, code: 'BracketRight' });
    igual(compDe(0).els.indexOf(lzeEl(ra.id)), 1, '⌘] no lo puso delante');
    tecla('c', { meta: true }); tecla('v', { meta: true }); igual(compDe(0).els.length, 4, '⌘C ⌘V no pegaron');
    ok(q('.lb-panel [data-pl="capas"] .lb-cap .lb-capasa'), 'sin «Capas» con su asa');   // ▲ ▼ went to each row's menu (D-215)
    const at = q('.lb-atajos').textContent; ok(/⌘C · ⌘V/.test(at) && /⌘D · ⌫/.test(at) && /⌘\] · ⌘\[/.test(at), '«?» no los dice');
    M.libre.cerrar();
  });

  prueba('LZ15', 'Sin ayudas que no dicen nada nuevo: «Clic en un elemento…» y «Arrastra cualquiera…» en el editor; la línea de datos bajo el nombre y «Arrastra el texto…» en el diseñador', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await abrirEditor('r1');
    accion('sl-add'); accion('add-forma', { v: 'rect' }); accion('add-txt');
    ed().sel = null; ed().mas = []; accion('pick-x');
    ok(!/Clic en un elemento/.test(q('.lb-panel').textContent), 'sigue «Clic en un elemento…»');
    const [x, y] = compDe(0).els; ed().sel = x.id; ed().mas = [y.id]; accion('pick-x');
    ok(!/Arrastra cualquiera/.test(q('.lb-panel').textContent), 'sigue «Arrastra cualquiera…»');
    M.libre.cerrar();
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('lz15a.jpg', 1080, 1350), await foto('lz15b.jpg', 1080, 1350)], textos('LZ15', 'Portada', 'Ficha'), false);
      const r = await M.diseno.abrir('r1'); ok(!r || !r.error, 'no abrió el diseñador: ' + json(r));
      await dzAbierto();
      ok(!q('.dz .dz-sub') && !/diapositivas? · \d+×\d+/.test(q('.dz .dz-head').textContent), 'sigue la línea de datos bajo el nombre');
      ok(!/Arrastra el texto/.test(q('.dz').textContent), 'sigue «Arrastra el texto…»');
      ok(q('.dz .dz-head h3') && q('.dz .dz-fmt button.on'), 'falta el nombre o el formato marcado');
      await dzCerrar();
    });
  });

  prueba('LZ16', 'Sin «Sin cambios»: la pastilla solo sale con «Cambios sin aplicar» (o «Aplicando…»)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('lz16.jpg')]);
    await abrirEditor('r1');
    const st = () => ed().el.querySelector('.lb-state');
    ok(st().hidden && st().textContent === '' && W.getComputedStyle(st()).display === 'none', 'sin cambios sale la pastilla o deja su hueco: ' + st().textContent);   // sin hueco, como dice la propuesta
    const sitio = () => ['cerrar', 'aplicar', 'mas'].map(k => { const r = ed().el.querySelector(`[data-lb="${k}"]`).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }), s0 = json(sitio());
    accion('add-txt');
    ok(!st().hidden && st().textContent === 'Cambios sin aplicar', 'con cambios no sale la pastilla');
    igual(json(sitio()), s0, '«Cerrar», «Aplicar» o «⋯» se movieron al salir la pastilla');
    ok(st().parentElement.classList.contains('lb-foot'), 'la pastilla no va en el pie del área gris');
    { const a = st().getBoundingClientRect(), c = ed().cv.getBoundingClientRect(); ok(a.top >= c.bottom - 0.5 || a.right <= c.left + 0.5, 'la pastilla tapa la diapositiva'); }
    lzeZ();
    ok(st().hidden && st().textContent === '', 'deshecho, sigue la pastilla: ' + st().textContent);
    M.libre.cerrar();
  });

  prueba('LZ25', '«+ Forma» con su menú (Rectángulo R · Círculo · Línea · Flecha) en lugar de cuatro botones; R y «Añadir forma» del gris siguen', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await abrirEditor('r1');
    accion('sl-add'); await dibujado();
    ok(!qa('.lb-panel button').some(b => /^\+ (Rectángulo|Círculo|Línea|Flecha)$/.test(b.textContent)), 'siguen los cuatro botones');
    const fb = () => q('.lb-panel [data-lb="formas"]'), m = q('.lb-cm');
    ok(fb() && fb().textContent === '+ Forma' && fb().getAttribute('aria-haspopup') === 'menu', 'sin «+ Forma»');
    fb().click();
    ok(!m.hidden && fb().getAttribute('aria-expanded') === 'true', '«+ Forma» no abrió su menú');
    igual(lzeItems(), [['Rectángulo', 'R', false], ['Círculo', '', false], ['Línea', '', false], ['Flecha', '', false], ['Desliza →', '', false], ['Barra de progreso', '', true], ['Comillas', '', false], ['Visto', '', false], ['Aspa', '', false], ['Número en círculo', '', false]], 'las formas del menú (y las de D-178 y D-179; la barra, apagada en la portada)');
    igual(D.activeElement, qa('.lb-cm button')[0], 'el foco no va a la primera');
    tecla('ArrowDown'); igual(D.activeElement, qa('.lb-cm button')[1], '↓ no pasa a la siguiente');
    fb().click(); ok(m.hidden && fb().getAttribute('aria-expanded') === 'false', 'pulsado otra vez no se cierra');
    fb().click(); lzeItem('Línea').click();
    ok(m.hidden, 'no se cerró al elegir');
    const e = compDe(0).els[0]; ok(e && e.t === 'forma' && e.forma === 'linea' && ed().sel === e.id, '«Línea» no añadió una línea elegida');
    ed().sel = null; ed().mas = []; accion('pick-x');
    fb().click(); tecla('Escape'); ok(m.hidden, 'Esc no cierra el menú');
    tecla('r'); igual(compDe(0).els.map(x => x.forma), ['linea', 'rect'], 'R no añadió un rectángulo');
    M.libre.cerrar();
  });

  prueba('LZ26', 'Sin «Copiar diapositiva» ni «Pegar» en el panel: «Copiar diapositiva ⌘C» en el clic derecho del gris, junto a «Pegar ⌘V»; ⌘C y ⌘V sin nada elegido siguen', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await abrirEditor('r1');
    accion('sl-add'); accion('add-forma', { v: 'rect' }); ed().sel = null; ed().mas = []; accion('pick-x'); await dibujado();
    ok(!q('.lb-panel [data-lb="sl-copy"]') && !q('.lb-panel [data-lb="paste"]'), 'siguen en el panel');
    const [gx, gy] = enGris(), m = q('.lb-cm');
    raton('contextmenu', gris(), gx, gy, { button: 2 });
    ok(!m.hidden, 'no abrió el menú del gris');
    const it = lzeItem('Copiar diapositiva'); ok(it && !it.disabled && it.querySelector('.lb-kb').textContent === '⌘C', 'sin «Copiar diapositiva ⌘C»');
    ok(lzeItem('Pegar'), 'sin «Pegar»');
    const n = lzePasos();
    it.click(); ok(m.hidden, 'no se cerró');
    ok(/Diapositiva copiada/.test(aviso()), 'no copió la diapositiva: ' + aviso());
    ok(!q('.lb-panel [data-lb="paste"]'), 'sale «Pegar» en el panel');
    igual(lzePasos(), n, 'copiar sumó un paso');
    raton('contextmenu', gris(), gx, gy, { button: 2 }); lzeItem('Pegar').click();
    igual(ed().sl.length, 2, '«Pegar» no pegó la diapositiva');
    ed().i = 0; tecla('c', { meta: true }); tecla('v', { meta: true }); igual(ed().sl.length, 3, '⌘C ⌘V sin nada elegido no copiaron la diapositiva');
    M.libre.cerrar();
  });

  prueba('LZ27', '«Guías ⌘G» (casilla) y «Vista previa» en «⋯»; fuera de la barra; ⌘G sigue y marca la casilla', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('lz27.jpg')]);
    await abrirEditor('r1');
    const reglas0 = ed().reglas;
    try {
      const h = ed().el.querySelector('.lb-head'), menu = h.querySelector('.lb-menu');
      ok(![...h.querySelectorAll('[data-lb="guias"], [data-lb="preview"]')].some(b => !menu.contains(b)), 'siguen en la barra');
      const g = menu.querySelector('[data-lb="guias"]'), pv = menu.querySelector('[data-lb="preview"]');
      ok(g && g.getAttribute('role') === 'menuitemcheckbox' && /Guías/.test(g.textContent) && g.querySelector('.lb-kb').textContent === '⌘G', 'sin «Guías ⌘G» en «⋯»');
      ok(pv && pv.textContent === 'Vista previa', 'sin «Vista previa» en «⋯»');
      const orden = [...menu.querySelectorAll('button')].map(b => b.dataset.lb);
      igual(orden.indexOf('preview'), orden.indexOf('todas') + 1, '«Vista previa» no va junto a «Ver todas»');
      igual(g.getAttribute('aria-checked'), String(ed().reglas), 'la casilla no dice si están');
      h.querySelector('[data-lb="mas"]').click(); ok(!menu.hidden, '«⋯» no se abrió');
      g.click(); ok(menu.hidden, 'el menú no se cerró');
      igual([ed().reglas, g.getAttribute('aria-checked')], [!reglas0, String(!reglas0)], '«Guías» no las cambió');
      tecla('g', { meta: true, code: 'KeyG' });
      igual([ed().reglas, g.getAttribute('aria-checked')], [reglas0, String(reglas0)], '⌘G no las cambió');
      h.querySelector('[data-lb="mas"]').click(); pv.click();
      ok(menu.hidden && ed().pv && ed().pv.isConnected, '«Vista previa» no se abrió');
      tecla('Escape'); ok(!ed().pv, 'Esc no cierra la vista previa');
      // en una ventana estrecha (560 px) «⋯» va al principio de la segunda fila: su menú se abre dentro de la ventana
      const fr = $('mesa'), w0 = fr.style.width;
      try {
        fr.style.width = '560px'; await hasta(() => W.innerWidth <= 560, 3000, 'la ventana de 560 px'); await espera(150);
        h.querySelector('[data-lb="mas"]').click(); await espera(30);
        const b = menu.getBoundingClientRect();
        ok(!menu.hidden && b.left >= 0 && b.right <= W.innerWidth, `el menú «⋯» sale de la ventana: ${Math.round(b.left)}–${Math.round(b.right)} de ${W.innerWidth}`);
        if (!menu.hidden) h.querySelector('[data-lb="mas"]').click();
      } finally { fr.style.width = w0; await hasta(() => W.innerWidth > 1000, 3000, 'la ventana ancha'); }
    } finally { if (ed() && ed().reglas !== reglas0) tecla('g', { meta: true, code: 'KeyG' }); }
    M.libre.cerrar();
  });

  prueba('LZ31', 'Doble clic en Tamaño, Interlineado o Espaciado: el valor del texto al abrir el editor (uno creado después, el de al crearlo: 81 px, 1,15, 0,00); un paso de ⌘Z', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await abrirEditor('r1');
    accion('sl-add'); accion('add-txt');
    const id = ed().sel, t = () => lzeEl(id);
    igual(lzeFila('size').title, 'Tamaño · doble clic: 81 px (al crearlo)', 'el título de Tamaño');
    igual(lzeFila('lh').title, 'Interlineado · doble clic: 1.15 (al crearlo)', 'el título de Interlineado');
    for (const [lb, v, d] of [['size', 0.12, 0.075], ['lh', 1.6, 1.15], ['ls', 0.2, 0]]) {
      deslizar(lb, v); lzeSuelto(); const n = lzePasos();
      lzeDbl(lzeFila(lb).querySelector('span'));
      igual([t()[lb], lzePasos()], [d, n + 1], 'doble clic en ' + lb);
      lzeZ(); igual(t()[lb], v, '⌘Z en ' + lb); lzeZ(true);
    }
    deslizar('size', 0.11); deslizar('lh', 1.4);
    await aplicarEditor();
    await abrirEditor('r1');
    const id2 = compDe(0).els.find(e => e.t === 'texto').id; accion('cap', { id: id2 });
    igual(lzeFila('size').title, 'Tamaño · doble clic: 119 px (al abrir el editor)', 'el título al abrir');
    deslizar('size', 0.05); lzeSuelto(); const n = lzePasos();
    lzeDbl(lzeFila('size').querySelector('output'));
    igual([lzeEl(id2).size, lzePasos()], [0.11, n + 1], 'el tamaño de al abrir el editor');
    lzeDbl(lzeFila('lh').querySelector('span')); igual([lzeEl(id2).lh, lzePasos()], [1.4, n + 1], 'ya en su valor: dejó un paso');
    M.libre.cerrar();
  });

  prueba('LZ32', 'Encuadrando, doble clic en «Zoom»: la foto centrada, al 1×, en un paso de ⌘Z (con el clic de antes); ya centrada, ninguno', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('lz32.jpg', 2000, 1500)]);
    await abrirEditor('r1');
    accion('cap', { id: 'r0' }); accion('crop');
    igual(lzeFila('z').title, 'Zoom · doble clic: centrada, al 1×', 'el título de Zoom');
    const f = () => lzeEl('r0');
    let n = lzePasos();
    lzeDbl(lzeFila('z').querySelector('span'));
    igual(lzePasos(), n, 'ya centrada al 1×: dejó un paso');
    deslizar('z', 2); f().cx = 0.3; lzeSuelto(); n = lzePasos();
    deslizar('z', 2.5); lzeDbl(lzeFila('z').querySelector('input'));
    igual([f().z, f().cx, f().cy, lzePasos()], [1, 0.5, 0.5, n + 1], 'doble clic en Zoom');
    ok(ed().crop === 'r0', 'dejó de encuadrar');
    lzeZ(); igual([f().z, f().cx], [2, 0.3], '⌘Z no volvió a lo de antes del clic');
    M.libre.cerrar();
  });

  prueba('LZ33', 'Encuadrando: sin «Centrar»; quedan «Zoom» y «Listo»', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('lz33.jpg', 2000, 1500)]);
    await abrirEditor('r1');
    accion('cap', { id: 'r0' }); accion('crop');
    ok(!q('.lb-panel [data-lb="crop-c"]') && !qa('.lb-panel button').some(b => b.textContent === 'Centrar'), 'sigue «Centrar»');
    ok(q('.lb-panel input[data-lb="z"]') && q('.lb-panel [data-lb="crop"]').textContent === 'Listo', 'faltan «Zoom» o «Listo»');
    M.libre.cerrar();
  });

  prueba('LZ42', 'Sin − ni + del zoom: queda el porcentaje con su doble clic; ⌘+ ⌘− ⌘0 siguen', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await abrirEditor('r1');
    accion('sl-add');
    const h = ed().el.querySelector('.lb-head');
    ok(!h.querySelector('[data-lb="zin"], [data-lb="zout"]'), 'siguen − y +');
    const zv = h.querySelector('.lb-zv'); ok(zv && /doble clic/.test(zv.title), 'sin el porcentaje');
    tecla('=', { meta: true }); ok(ed().zoom > 1, '⌘+ no acercó');
    lzeDbl(zv); igual([ed().zoom, zv.textContent], [1, '100 %'], 'el doble clic en el porcentaje');
    tecla('-', { meta: true }); ok(ed().zoom < 1, '⌘− no alejó');
    tecla('0', { meta: true, code: 'Digit0' }); igual(ed().zoom, 1, '⌘0');
    ok(/⌘\+ · ⌘−/.test(q('.lb-atajos').textContent), '«?» no dice ⌘+ ⌘−');
    M.libre.cerrar();
  });

  prueba('LZ46', 'Clic derecho sobre un elemento: el menú del gris con Copiar ⌘C, Duplicar ⌘D, Bloquear, Al frente / Adelante / Atrás / Al fondo, Desagrupar (con un grupo) y Borrar ⌫; lo elige o conserva la selección; ↓, Esc; en un sitio vacío de la diapositiva, el del navegador; «?» lo dice', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await abrirEditor('r1');
    accion('sl-add'); accion('add-forma', { v: 'rect' }); accion('add-txt');
    const [ra0, tx0] = compDe(0).els; Object.assign(ra0, { x: 0.05, y: 0.05 }); Object.assign(tx0, { y: 0.8 });
    ed().sel = null; ed().mas = []; accion('pick-x'); await dibujado();
    const ra = () => lzeEl(ra0.id), tx = () => lzeEl(tx0.id), m = q('.lb-cm');
    let { e } = lzeDerecho(ra());
    ok(e.defaultPrevented && !m.hidden, 'el clic derecho sobre el rectángulo no abrió el menú');
    igual(elegidos(), [ra0.id], 'no eligió el rectángulo');
    igual(lzeItems(), [['Copiar', '⌘C', false], ['Duplicar', '⌘D', false], ['Bloquear', '', false], ['Al frente', '⇧⌘]', false], ['Adelante', '⌘]', false], ['Atrás', '⌘[', true], ['Al fondo', '⇧⌘[', true], ['Borrar', '⌫', false]], 'las opciones del menú');
    ok(m.classList.contains('lb-menu') && m.getAttribute('role') === 'menu', 'no es el menú del gris');
    igual(D.activeElement, qa('.lb-cm button')[0], 'el foco no va a la primera');
    tecla('ArrowDown'); igual(D.activeElement, qa('.lb-cm button')[1], '↓ no pasa a la siguiente');
    tecla('Escape'); ok(m.hidden, 'Esc no lo cierra');
    // escribiendo en un texto: el clic derecho sobre la diapositiva solo termina de escribir, sin menú
    elegir(tx()); await dibujado();
    const campo = await hasta(() => q('.lb-panel textarea'), 2000, 'el campo del texto'); campo.focus();
    { const { W: sw, H: sh } = tam(), [x, y] = aVentana((ra().x + ra().w / 2) * sw, (ra().y + ra().h / 2) * sh); raton('pointerdown', ed().cv, x, y, { button: 2 }); }
    campo.blur();
    ({ e } = lzeDerecho(ra()));
    ok(e.defaultPrevented && m.hidden, 'escribiendo, el clic derecho abrió el menú');
    // Duplicar, Bloquear, Al frente, Borrar
    lzeDerecho(ra()); lzeItem('Duplicar').click();
    ok(m.hidden && compDe(0).els.length === 3, '«Duplicar» no duplicó o no cerró el menú');
    lzeZ(); igual(compDe(0).els.length, 2, '⌘Z tras «Duplicar»');
    lzeDerecho(ra()); lzeItem('Bloquear').click(); ok(ra().lock, '«Bloquear» no lo bloqueó');
    lzeDerecho(ra()); ok(lzeItem('Desbloquear') && lzeItem('Borrar').disabled, 'bloqueado: sin «Desbloquear» o con «Borrar»');
    lzeItem('Desbloquear').click(); ok(!ra().lock, '«Desbloquear»');
    lzeDerecho(ra()); lzeItem('Al frente').click(); igual(compDe(0).els[1].id, ra0.id, '«Al frente»');
    lzeDerecho(ra()); igual([lzeItem('Al frente').disabled, lzeItem('Al fondo').disabled], [true, false], 'delante del todo');
    lzeItem('Al fondo').click(); igual(compDe(0).els[0].id, ra0.id, '«Al fondo»');
    // varios elegidos: el clic derecho sobre uno de ellos los conserva y actúa en todos
    ed().sel = ra0.id; ed().mas = [tx0.id]; accion('pick-x');
    lzeDerecho(tx()); igual(elegidos(), [ra0.id, tx0.id].sort(), 'el clic derecho soltó la selección');
    ok(!lzeItem('Desagrupar'), '«Desagrupar» sin grupo');
    tecla('Escape'); accion('group');
    lzeDerecho(tx()); ok(lzeItem('Desagrupar'), 'con un grupo, sin «Desagrupar»');
    lzeItem('Borrar').click(); igual(compDe(0).els.length, 0, '«Borrar» no borró los dos');
    lzeZ(); igual(compDe(0).els.length, 2, '⌘Z tras «Borrar»');
    // un elemento no elegido: lo elige primero
    ed().sel = ra0.id; ed().mas = []; accion('pick-x');
    lzeDerecho(tx()); ok(elegidos().includes(tx0.id), 'no eligió el texto');
    lzeItem('Copiar').click(); ok(q('.lb-cm').hidden, '«Copiar» no cerró el menú');
    tecla('v', { meta: true }); igual(compDe(0).els.length, 4, '«Copiar» y ⌘V no pegaron el grupo');
    // en un sitio vacío de la diapositiva: el menú del navegador, como antes; en el gris, el suyo
    e = raton('contextmenu', ed().cv, ...aVentana(1420, 900), { button: 2 });
    ok(!e.defaultPrevented && m.hidden, 'en un sitio vacío abrió un menú');
    const [gx, gy] = enGris(); raton('contextmenu', gris(), gx, gy, { button: 2 });
    ok(!m.hidden && lzeItem('Añadir texto'), 'el clic derecho del gris no da su menú');
    tecla('Escape');
    ok(!q('.lb-fl'), 'sigue la barra flotante');
    ok(/Clic derecho/.test(q('.lb-atajos').textContent) && /intercambiar/.test(q('.lb-atajos').textContent), '«?» no dice el clic derecho');
    M.libre.cerrar();
  });

  // ---------- el diseñador: dobles clics (43) y sin «Auto» del velo ni «Centrar» (44) ----------
  async function lzeDisenador(nombre, fn) {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto(nombre + 'a.jpg', 1600, 1350), await foto(nombre + 'b.jpg', 1080, 1350)], textos(nombre, 'Portada', 'Ficha'), false);
      const r = await M.diseno.abrir('r1'); ok(!r || !r.error, 'no abrió el diseñador: ' + json(r));
      await dzAbierto();
      await hasta(() => M.diseno.abierto().decision, 8000, 'la decisión del motor');
      try { await fn(); } finally { await dzCerrar(); }
    });
  }
  const lzeSl = () => slot('r1').design.slides[M.diseno.abierto().diapositiva - 1];
  const lzePasosDz = () => M.diseno._hist().undo;

  prueba('LZ43', 'Diseñador: doble clic en la barra del velo = «Auto», en «Zoom» = centrada al 1×, en «100 %» = 100 %; un paso de ⌘Z con el clic de antes y ninguno si no cambia; títulos «· doble clic: …»', async () => {
    await lzeDisenador('lz43', async () => {
      const velo = () => q('.dz .dz-velo'), zoom = () => q('.dz label.zoom'), tam100 = () => q('.dz .dz-size output');
      igual([velo().title, zoom().title, tam100().title], ['Velo · doble clic: Auto, el que decide el kit', 'Zoom · doble clic: centrada, al 1×', 'Tamaño del texto · doble clic: 100 %'], 'los títulos');
      igual([W.getComputedStyle(velo().querySelector('output')).userSelect, W.getComputedStyle(tam100()).userSelect], ['none', 'none'], 'las cifras se seleccionan');
      const vr = () => q('.dz .dz-velor'), mover = (el, v) => { el.value = v; el.dispatchEvent(new W.Event('input', { bubbles: true })); };
      // el velo: en «Auto»; un clic lo fija y el doble clic lo devuelve: ningún paso
      ok(lzeSl().ov == null || lzeSl().ov.velo == null, 'no empieza en «Auto»');
      let n = lzePasosDz();
      mover(vr(), 0.75); igual(lzeSl().ov.velo, 0.75, 'la barra no fijó el velo');
      lzeDbl(vr());
      ok(lzeSl().ov.velo == null, 'el doble clic no lo dejó en «Auto»');
      igual(lzePasosDz(), n, 'dejó un paso que no cambia nada');
      await hasta(() => !q('.dz .dz-acc-s .dz-dec') && /^\d+ %$/.test(q('.dz .dz-velov').textContent), 4000, 'el velo en «Auto», sin dato en su título (D-197)');
      // la barra enseña el valor que tiene, también si tenía el foco
      vr().focus(); mover(vr(), 0.8); lzeDbl(vr());
      const pa = +q('.dz .dz-velov').textContent.match(/(\d+) %/)[1];
      ok(lzeSl().ov.velo == null && Math.abs(+vr().value * 100 - pa) < 1.5, `la barra del velo se quedó en ${vr().value} con el velo en «Auto» (${pa} %)`);
      // fijado antes: el doble clic es un paso
      mover(vr(), 0.6); await espera(2100); n = lzePasosDz();
      mover(vr(), 0.3); lzeDbl(velo().querySelector('output'));
      ok(lzeSl().ov.velo == null && lzePasosDz() === n + 1, 'el clic y el doble clic no son un paso: ' + lzePasosDz() + ' / ' + n);
      tecla('z', { meta: true, code: 'KeyZ' }); igual(lzeSl().ov.velo, 0.6, '⌘Z no volvió a lo de antes del clic');
      // «100 %»
      q('.dz [data-dz="esc"][data-v="1"]').click(); await espera(30);
      ok(lzeSl().ov.escala > 1, 'A+ no agrandó'); await espera(2100); n = lzePasosDz();   // A+ y el doble clic en 2 s serían un paso (y ninguno, sin cambio)
      lzeDbl(tam100()); ok(lzeSl().ov.escala == null && tam100().textContent === '100 %', 'el doble clic no lo dejó al 100 %');
      igual(lzePasosDz(), n + 1, '«100 %» no es un paso');
      lzeDbl(tam100()); igual(lzePasosDz(), n + 1, 'ya al 100 %: sumó un paso');
      // «Zoom»: centrada, al 1×
      const src = lzeSl().src, crop = () => (M.board().crops || {})[src];
      ok(!crop(), 'la foto ya tenía encuadre');
      n = lzePasosDz();
      lzeDbl(zoom().querySelector('span')); igual([crop(), lzePasosDz()], [undefined, n], 'sin encuadre: el doble clic dejó uno o un paso');
      mover(q('.dz .dz-zoomr'), 2); lzeDbl(q('.dz .dz-zoomr'));
      igual([crop(), lzePasosDz()], [undefined, n], 'el clic y el doble clic en una foto sin encuadre: no vuelve a «sin encuadre» o deja un paso');
      q('.dz .dz-zoomr').focus(); mover(q('.dz .dz-zoomr'), 2.6); lzeDbl(q('.dz .dz-zoomr'));
      igual([+q('.dz .dz-zoomr').value, crop()], [1, undefined], 'la barra Zoom no enseña 1× tras el doble clic');
      mover(q('.dz .dz-zoomr'), 2); await espera(2100); n = lzePasosDz();
      lzeDbl(zoom().querySelector('span'));
      igual([crop().z, crop().cx, crop().cy, lzePasosDz()], [1, 0.5, 0.5, n + 1], 'el doble clic en «Zoom»');
      tecla('z', { meta: true, code: 'KeyZ' }); igual(crop().z, 2, '⌘Z no devolvió el zoom');
    });
  });

  prueba('LZ44', 'Diseñador: sin «Auto» del velo ni «Centrar» (sus dobles clics); «Restablecer ajustes» sigue', async () => {
    await lzeDisenador('lz44', async () => {
      ok(!q('.dz [data-dz="veloauto"]') && !q('.dz .dz-velo button'), 'sigue «Auto» en el velo');
      ok(!q('.dz [data-dz="centrar"]') && !qa('.dz button').some(b => b.textContent === 'Centrar'), 'sigue «Centrar»');
      ok(q('.dz .dz-velor') && q('.dz .dz-zoomr') && q('.dz [data-dz="reset"]'), 'falta la barra del velo, la del zoom o «Restablecer ajustes»');
      ok(q('.dz [data-dz="color"][data-v=""]'), 'se fue el «Auto» del color (no se toca)');
    });
  });

  // ---------- cinco fallos de la 4.10 (D-166) ----------
  prueba('FL1', 'Bandeja: el título de una foto dice lo que hace un clic (verla en grande) y un clic la abre en grande (D-166)', async () => {
    await tablero([pub(1)]);
    await M.addFiles([await foto('fl1.jpg')]); await M.flush();
    const t = await hasta(() => uTileMesa('fl1.jpg'), 3000, 'la foto en la bandeja');
    igual(t.title, 'fl1.jpg · arrástrala a una casilla o púlsala para verla en grande', 'el título de la foto');
    t.click();
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'trayview', 2000, 'un clic la abre en grande');
    M._in.closeDetail();
  });

  prueba('FL2', 'Ventana de un carrusel: «Arrastra las miniaturas…» solo donde se arrastran; en uno diseñado, no (D-166)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    await poner('r2', [await foto('fl2c.jpg'), await foto('fl2d.jpg')]);
    const pista = () => { const p = qa('.detail .card.post p.muted').find(x => /se suben todas en este orden/.test(x.textContent)); return p ? p.textContent : null; };
    M._in.openDetail('r2', 0); await espera(100);
    igual(pista(), 'Carrusel: se suben todas en este orden, con un solo formato. Arrastra las miniaturas para cambiar el orden.', 'la pista de un carrusel sin diseño');
    M._in.closeDetail();
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('fl2a.jpg', 1600, 1350), await foto('fl2b.jpg', 1080, 1350)], textos('fl2', 'Portada', 'Ficha'));
      M._in.openDetail('r1', 0); await espera(100);
      igual(pista(), 'Carrusel: se suben todas en este orden, con un solo formato.', 'la pista de un carrusel diseñado');
      ok(!/Arrastra las miniaturas/.test(textoVentana()), 'la ventana del diseñado dice «Arrastra las miniaturas…»');
      M._in.closeDetail();
    });
  });

  prueba('FL3', 'Diseñador: «+ Diapositiva» en una sola línea, dentro de su botón, a más de 900 px (D-166, como D-139)', async () => {
    ok(W.innerWidth > 900, 'la mesa de prueba no pasa de 900 px: ' + W.innerWidth);
    await lzeDisenador('fl3', async () => {
      const b = q('.dz .dz-add'); ok(b, 'sin «+ Diapositiva»');
      igual(b.textContent.trim(), '+ Diapositiva', 'el texto del botón');
      // desde la 4.13 el «+» es un icono (D-169): las líneas se cuentan con el texto, y el icono va en la misma línea
      const txt = [...b.childNodes].filter(n => n.nodeType === 3 && n.nodeValue.trim()), r = D.createRange(); r.setStartBefore(txt[0]); r.setEndAfter(txt[txt.length - 1]);
      const ls = [...r.getClientRects()], tb = r.getBoundingClientRect(), bb = b.getBoundingClientRect(), ic = b.querySelector('.i-mas');
      igual(new Set(ls.map(x => Math.round(x.top))).size, 1, 'líneas de «+ Diapositiva»');
      const ir = ic ? ic.getBoundingClientRect() : tb;
      ok(Math.abs((ir.top + ir.bottom) / 2 - (tb.top + tb.bottom) / 2) < 6, 'el «+» va en otra línea');
      const izq = Math.min(tb.left, ir.left), der = Math.max(tb.right, ir.right);
      ok(izq >= bb.left && der <= bb.right, `el texto sale del botón: ${Math.round(izq)}–${Math.round(der)} frente a ${Math.round(bb.left)}–${Math.round(bb.right)}`);
    });
  });

  prueba('FL4', '«Girar»: doble clic en el número lo elige entero (teclear lo sustituye); el campo dice siempre el ángulo de la foto y el título lo sigue, también tras Esc (D-166)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('fl4a.jpg')]);
    await abrirEditor('r1');
    accion('cap', { id: 'r0' });
    const f = () => lzeEl('r0'), campo = () => q('.lb-panel input[data-lb="rot"]'), titulo = () => q('.lb-panel [data-pl="girar"] .lb-acc-s').textContent;
    const sec = q('.lb-panel [data-pl="girar"]'); ok(sec, 'sin la sección «Girar»');
    if (!sec.classList.contains('on')) { q('.lb-panel [data-pl="girar"] .lb-acc-h').click(); await espera(500); }
    accion('rotr');
    igual([f().rot, campo().value, titulo()], [90, '90', '90°'], 'tras ⟳ 90°');
    const c = campo(); c.focus(); lzeDbl(c);
    ok(D.execCommand('insertText', false, '5'), 'no se pudo teclear en el campo');
    igual([c.value, f().rot, titulo()], ['5', 5, '5°'], 'doble clic y teclear 5');
    const pon = v => { c.value = v; c.dispatchEvent(new W.Event('input', { bubbles: true })); };
    pon('905'); igual([c.value, f().rot, titulo()], ['180', 180, '180°'], 'teclear 905 (pasa del tope)');
    pon('-12.34'); igual([c.value, f().rot, titulo()], ['-12.3', -12.3, '-12.3°'], 'teclear -12,34 (décimas)');
    tecla('Escape', { en: c }); await espera(50);
    igual([D.activeElement === c, campo().value, titulo()], [false, '-12.3', '-12.3°'], 'tras Esc');
    // vacío: como siempre, 0°; el campo, a medio teclear, no se toca; al salir dice 0 (sin ventana, Chrome no avisa del
    // blur: el aviso, a mano)
    campo().focus(); pon(''); igual([c.value, f().rot, titulo()], ['', 0, '0°'], 'el campo vacío');
    c.dispatchEvent(new W.FocusEvent('focusout', { bubbles: true }));
    igual([campo().value, titulo()], ['0', '0°'], 'al salir del campo vacío');
  });

  prueba('FL5', 'Un ⌘Z pulsado mientras sale «Dibujando el carrusel…» («Sustituir» en un carrusel del editor) no se pierde: deshace la foto en cuanto entra, en un paso y sin aviso de la foto puesta; ⇧⌘Z la vuelve a poner (D-166)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('fl5a.jpg'), await foto('fl5b.jpg')]);
    await abrirEditor('r1');
    accion('add-txt');
    await aplicarEditor();
    const fotos0 = slot('r1').photos.slice(), h0 = M._test.hist().undo;
    const [nueva] = await M.addFiles([await foto('fl5c.jpg')]); await M.flush();
    M._test.setSel(nueva); celda('r1').click();
    const b = await hasta(() => q('[data-act="addmode"][data-m="replace"]'), 4000, '«Sustituir»');
    M._in.clearToasts();
    b.click();
    await hasta(() => /Dibujando el carrusel/.test(M.busyText || ''), 1000, 'que empiece a dibujar al cerrarse la pregunta (D-194)');
    tecla('z', { meta: true, code: 'KeyZ' });
    await hasta(() => !M.busyText && !M.libre.aplicando(), 15000, 'que termine el dibujo');
    await espera(300);
    igual(slot('r1').photos, fotos0, 'el ⌘Z se perdió: la foto nueva sigue en la casilla');
    igual(M._test.hist().undo, h0, 'los pasos de ⌘Z tras deshacer');
    ok(!qa('.toasts .toast').some(t => /cambiada|rellenado/.test(t.textContent)), 'sale el aviso de la foto puesta: ' + qa('.toasts .toast').map(t => t.textContent).join(' | '));
    tecla('z', { meta: true, shift: true, code: 'KeyZ' });
    const s = slot('r1'), c = s.libre && s.libre.slides[s.photos[0]];
    ok(c && c.els.some(e => e.src === nueva), '⇧⌘Z no volvió a poner la foto');
    tecla('z', { meta: true, code: 'KeyZ' });
    igual(slot('r1').photos, fotos0, 'un ⌘Z más no la quitó');
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
