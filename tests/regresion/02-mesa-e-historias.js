'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // =====================================================================================================
  // Mesa
  // =====================================================================================================

  prueba('M1', 'Exportar: en la app Claude, descarga normal con contenido y nombre mesa-de-trabajo-AAAA-MM-DD-HHMM.json; si el diálogo no deja escribir, aviso sin archivo vacío ni segundo diálogo (3.29, T1)', async () => {
    await tablero([pub(1)]);
    await poner('r1', [await foto('m1.jpg')]);
    // el navegador simulado: su user-agent, un diálogo de guardar espía y las descargas interceptadas; todo se restaura
    const LS = 'mesa-export-descarga', antes = W.localStorage.getItem(LS), nav = W.navigator;
    const tenia = Object.prototype.hasOwnProperty.call(W, 'showSaveFilePicker'), picker0 = W.showSaveFilePicker;
    const A = W.HTMLAnchorElement.prototype, click = A.click;
    let ua = '', dialogos = 0, borrado = 0, cap = null;
    Object.defineProperty(nav, 'userAgent', { get: () => ua, configurable: true });
    W.showSaveFilePicker = async () => {           // otro navegador: el diálogo crea el archivo vacío y luego no deja escribir
      dialogos++;
      return { name: 'mesa.json', getFile: async () => ({ size: 0 }), remove: async () => { borrado++; },
        createWritable: async () => { throw new W.DOMException('sin permiso', 'NotAllowedError'); } };
    };
    A.click = function () { if (this.download) cap = { name: this.download, href: this.href }; else click.call(this); };
    try {
      W.localStorage.removeItem(LS);
      ua = 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/152.0 Safari/537.36 Claude/1.0';
      const r = await M.exportAll();
      ok(dialogos === 0, 'en la app Claude se abrió el diálogo de guardar');
      ok(r && r.ok && r.via === 'descarga' && cap, 'en la app Claude no hizo una descarga normal: ' + json(r));
      ok(/^mesa-de-trabajo-\d{4}-\d{2}-\d{2}-\d{4}\.json$/.test(cap.name), 'nombre de archivo: ' + cap.name);
      const blob = await (await fetch(cap.href)).blob();
      ok(blob.size > 1000, `archivo vacío o casi (${blob.size} bytes)`);
      const d = JSON.parse(await blob.text());
      ok(d.format === 'mesa-feed' && d.boards.some(b => b.key === `${CLIENTE}-${MES}`), 'el archivo no trae el tablero de prueba');
      ok(Object.keys(d.files).length >= 1, 'el archivo no trae la foto');
      ua = 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/152.0 Safari/537.36'; cap = null;
      const r2 = await M.exportAll();
      ok(r2 && r2.error && r2.name === 'NotAllowedError', 'sin permiso para escribir no avisó con el motivo: ' + json(r2));
      ok(dialogos === 1 && !cap, `diálogos: ${dialogos}, descarga: ${!!cap} (tenía que ser un diálogo y ninguna descarga)`);
      ok(borrado === 1, 'no borró el archivo vacío que creó el diálogo');
      ok(W.localStorage.getItem(LS) === '1', 'no recordó que en este navegador hay que descargar');
      const r3 = await M.exportAll();
      ok(r3 && r3.via === 'descarga' && dialogos === 1, 'la exportación siguiente volvió a abrir el diálogo: ' + json(r3));
    } finally {
      delete nav.userAgent; A.click = click;
      if (tenia) W.showSaveFilePicker = picker0; else delete W.showSaveFilePicker;
      if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes);
    }
  });

  prueba('M2', 'Exportar, borrar e importar devuelve el tablero igual: fotos, Contexto, Nota, captions y huecos (D-017)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    await poner('r1', [await foto('m2a.jpg')]);
    await poner('r2', [await foto('m2b.jpg'), await foto('m2c.jpg', 1600, 1000)]);
    M._test.setNote('r1', 'Contexto de prueba');
    M._test.setMemo('r1', 'Nota privada');
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'Cercano', text: 'Uno' }, { tone: 'Directo', text: 'Dos' }, { tone: 'Poético', text: 'Tres' }] }]);
    await huecoMas();
    await M.flush();
    const corte = b => ({ fillers: b.fillers, tray: b.tray, slots: b.slots.map(s => ({ id: s.id, name: s.name, type: s.type, photos: s.photos, note: s.note, memo: s.memo, caption: s.caption && { orig: s.caption.orig, tones: s.caption.tones } })) });
    const antes = corte(M.board());
    const blob = await M.exportAll({ returnBlob: true });
    ok(blob && blob.size > 1000, 'la exportación salió vacía');
    await sinMes(`${CLIENTE}-${MES}`);
    ok(!(await M.boards()).some(b => b.key === `${CLIENTE}-${MES}`), 'el tablero no se borró');
    const r = await M.importData(blob, { confirm: false });
    ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(`${CLIENTE}-${MES}`);
    igual(corte(M.board()), antes, 'el tablero importado no es igual al exportado');
    for (const id of antes.slots.flatMap(s => s.photos)) ok(await M._test.fileRec(id), 'falta la foto ' + id);
  });

  prueba('M3', 'Reordenar las fotos de un carrusel no deja los captions desactualizados (M4)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('m3a.jpg'), await foto('m3b.jpg'), await foto('m3c.jpg')]);
    M._test.setNote('r1', 'Contexto');
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]);
    await M.flush();
    await M.open(`${CLIENTE}-${MES}`);               // como en el uso real: en la misma sesión la base de los captions es la misma lista que las fotos
    const fotos = slot('r1').photos;
    M._test.movePhoto('r1', 0, 2);
    igual([...slot('r1').photos].sort(), [...fotos].sort(), 'mover cambió qué fotos lleva');
    ok(json(slot('r1').photos) !== json(fotos), 'el orden no cambió');
    const c = M.captions('r1')[0];
    ok(!c.outdated, 'los captions salen desactualizados tras reordenar: ' + json(c.outdatedBy));
    M._test.unassign('r1', 2);                     // control: quitar una foto sí los desactualiza
    ok(M.captions('r1')[0].outdated, 'quitar una foto no los marca desactualizados (la prueba no distingue)');
  });

  prueba('M4', 'Un caption elegido no da la publicación por subida; marcarlo subido a Notion dice que Notion está apagado (M4, D-081, D-361)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('m4a.jpg')]);      // foto y Contexto puestos, pero sin subir
    M._test.setNote('r1', 'Contexto');
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    const r = M.markCaptionsUploaded(['r1']);
    ok(r && /^Notion está apagado/.test(r.error || ''), 'markCaptionsUploaded no dice que Notion está apagado: ' + json(r));
    await espera(50);
    ok(!celda('r1').querySelector('.st, .dot'), 'la casilla lleva una marca de Notion (D-081)');
    const p = M.plan().find(x => x.slotId === 'r1');
    ok(p && p.status === 'nueva', 'plan() no la da como nueva: ' + json(p));
  });

  prueba('M5', 'loadCaptions rechaza un tono o un texto que no sean texto (M5)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    const r = M.loadCaptions([
      { slotId: 'r1', options: [{ tone: 5, text: 'a' }, { tone: 'b', text: 'b' }, { tone: 'c', text: 'c' }] },
      { slotId: 'r2', options: [{ tone: 'a', text: { t: 1 } }, { tone: 'b', text: 'b' }, { tone: 'c', text: 'c' }] },
      { slotId: 'r3', options: [{ tone: 'a', text: 'a' }, { tone: 'b', text: 'b' }, { tone: 'c', text: 'c' }] }
    ]);
    igual(r.map(x => x.result), ['error', 'error', 'cargado'], 'resultado de loadCaptions');
    ok(!slot('r1').caption && !slot('r2').caption, 'se guardó un caption no válido');
  });

  prueba('M6', 'Reabrir el tablero conserva un tipo cambiado en la mesa (3.26); notionChanges da [] con Notion apagado (D-361)', async () => {
    await tablero([pub(1)]);
    M._test.setType('r1', 'Carrusel');
    ok(slot('r1').type === 'Carrusel', 'setType no cambió el tipo');
    await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    const s = slot('r1');
    ok(s.type === 'Carrusel', 'al reabrir el tipo vuelve a ' + s.type);
    igual(M.notionChanges(), [], 'notionChanges no da [] con Notion apagado');
  });

  // la copia salía de un arrastre nativo de la imagen de la miniatura: el arreglo es que la imagen no recibe el puntero
  // (el arrastre real, en la comprobación manual)
  prueba('M7', 'Las miniaturas de la tira de la publicación no se arrastran como imagen, que añadía una copia de la foto (3.26)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('m7a.jpg'), await foto('m7b.jpg'), await foto('m7c.jpg')]);
    M._in.openDetail('r1', 0);
    const imgs = await hasta(() => { const l = qa('.detail .strip img, .detail .thumbs img, .detail .th img'); return l.length === 3 && l; }, 3000, 'las 3 miniaturas de la tira');
    ok(imgs.every(i => W.getComputedStyle(i).pointerEvents === 'none'), 'una miniatura de la tira se puede arrastrar como imagen (pointer-events)');
    M._in.closeDetail();
  });

  prueba('M8', 'En la cuadrícula una Foto con varias páginas se llama «Foto», no «Carrusel» (3.27)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    await poner('r1', [await foto('m8a.jpg'), await foto('m8b.jpg')]);
    await poner('r2', [await foto('m8c.jpg'), await foto('m8d.jpg')]);
    ok(slot('r1').photos.length === 2, 'la Foto no se quedó con sus 2 páginas');
    const t1 = celda('r1').textContent, t2 = celda('r2').textContent;
    ok(/Foto 1\.1/.test(t1) && !/Carrusel/.test(t1), 'la Foto de 2 páginas dice: ' + t1);
    ok(/Carrusel 1\.2/.test(t2), 'el carrusel no dice «Carrusel» (la prueba no distingue): ' + t2);
  });

  prueba('M9', '«+ Hueco»: como mucho 2, detrás de las fijadas, y siguen al reabrir (D-002)', async () => {
    await tablero([pub(1), pub(2), pub(3), pub(4)]);
    for (let i = 0; i < 3; i++) await huecoMas();
    ok(M.status().fillers === 2, 'huecos: ' + M.status().fillers);
    const S = M._in.S; S.pins = ['r1']; M._in.save(); M._in.renderFeed();
    const orden = () => qa('.feed .cell, .grid .cell').filter(c => !c.closest('.past, .prevm')).slice(0, 4).map(c => c.classList.contains('filler') ? 'hueco' : c.dataset.slot);
    igual(orden().slice(0, 3), ['r1', 'hueco', 'hueco'], 'orden de arriba del grid');
    await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    ok(M.status().fillers === 2, 'al reabrir quedan ' + M.status().fillers + ' huecos');
    igual(orden().slice(0, 3), ['r1', 'hueco', 'hueco'], 'orden de arriba del grid al reabrir');
    q('.cell.filler .hx').click(); await espera(30);
    ok(M.status().fillers === 1, 'quitar un hueco no lo quitó');
  });

  // cuatro publicaciones con foto, contexto y caption elegido: «Por aprobar» (las que se pidan)
  async function porAprobar(ids, pre = 'pa') {
    for (const id of ids) { await poner(id, [await foto(`${pre}-${id}.jpg`)]); M._test.setNote(id, 'Contexto ' + id); }
    M.loadCaptions(ids.map(slotId => ({ slotId, options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] })));
    ids.forEach(id => M._test.setSlot(id, { caption: { ...slot(id).caption, pick: 0 } }));
    ids.forEach(id => igual(M._in.estadoDe(slot(id)), 'aprobar', `${id} no está «Por aprobar»`));
  }
  const marcas = id => { const c = celda(id); return c ? [...c.querySelectorAll('.mks .mk')].map(e => [...e.classList].find(k => /^e-/.test(k)) || 'cambios') : null; };

  prueba('M10', 'La cuadrícula enseña solo Programado (✓), Publicado (dos ✓) y No aprobado (●), en una fila junto a la fecha; sin puntos arriba ni «en Notion» en la barra (D-081, sustituye D-004)', async () => {
    await tablero([pub(1), pub(2), pub(3), pub(4), pub(5), pub(6)]);
    await porAprobar(['r1', 'r2', 'r3', 'r4'], 'm10');
    M.setEstado('r1', 'programado'); M.setEstado('r2', 'publicado'); M.setEstado('r3', 'noaprobado'); M.setEstado('r4', 'aprobado'); M.setEstado('r5', 'cancelado');
    await espera(60);
    igual(marcas('r1'), ['e-programado'], 'Programado');
    igual(marcas('r2'), ['e-publicado'], 'Publicado');
    igual(marcas('r3'), ['e-noaprobado'], 'No aprobado');
    igual(marcas('r4'), [], 'Aprobado no sale en la cuadrícula');
    igual(marcas('r6'), [], 'Por empezar no sale en la cuadrícula');
    ok(!celda('r5'), 'una cancelada sale en la cuadrícula');
    const fila = celda('r1').querySelector('.lab .mks');
    ok(fila && fila.nextSibling && fila.nextSibling.nodeType === 3 && /nov/.test(fila.nextSibling.textContent), 'las marcas no van junto a la fecha');
    ok(celda('r6').querySelector('.ph span') && qa('.cell[data-slot="r6"] .badges > *').every(x => x.classList.contains('mpill')), 'la casilla sin foto lleva algo arriba a la izquierda');   // pieza 3a (D-318): solo la etiqueta del mes, en la más nueva
    ok(!qa('.cell .badges .dot, .cell .badges .mk, .cell .dot, .cell .st, .cell .dchg').length, 'quedan indicadores de antes en las casillas');
    const ancho = sel => q(sel).getBoundingClientRect().width;
    ok(ancho('.cell[data-slot="r2"] .e-publicado') <= ancho('.cell[data-slot="r1"] .e-programado') + 0.5, 'el doble tick ocupa más que el ✓');
    ok(!q('.bar').textContent.includes('Notion'), 'la barra sigue contando «en Notion»');   // al día a propósito: sin «.stats» desde D-372
    // «Vista cliente»: ninguna marca
    M._in.root().classList.add('client');
    try { ok(qa('.cell .mks').every(e => e.offsetParent === null), 'las marcas salen en «Vista cliente»'); } finally { M._in.root().classList.remove('client'); }
  });

  prueba('M29', 'Un solo marcador de cambios desde el último envío a la web (caption, foto o encuadre, fecha u hora, nombre o tipo; el Contexto no: el cliente no lo ve); al pasar el ratón dice qué cambió (D-081; al día a propósito: desde el envío, D-355)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1'], 'm29');
    const f = slot('r1').photos[0];
    await M._in.envPoner([{ cliente: CLIENTE, slot: 'r1', ...M._in.webFirma(slot('r1'), M._in.S), estado: 'por_aprobar', orden: 0, visible: true, at: '2026-11-20T10:00:00.000Z' }]);
    await espera(60);
    const mk = () => celda('r1') && celda('r1').querySelector('.mks .mk-cambios');
    ok(!mk(), 'sale el marcador sin cambios');
    M._test.setNote('r1', 'Otro contexto'); await espera(150);
    ok(!mk(), 'el Contexto cuenta como cambio de la web');
    M._test.setCrop(f, 'r1', { z: 1.6 });
    await hasta(() => mk() && mk().dataset.tip === 'Cambió desde que la enviaste: foto o encuadre', 3000, 'el encuadre en el marcador');
    M._test.setDate('r1', '2026-11-20T18:00:00.000+01:00');
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 1 } });
    M._test.setType('r1', 'Carrusel');
    const todo = 'Cambió desde que la enviaste: caption, foto o encuadre, fecha u hora y nombre o tipo';
    await hasta(() => mk() && mk().dataset.tip === todo, 3000, 'los cuatro cambios, en su orden: ' + (mk() && mk().dataset.tip));
    igual(qa('.cell[data-slot="r1"] .mk-cambios').length, 1, 'más de un marcador de cambios');
    const r = mk().getBoundingClientRect(); igual([Math.round(r.width), Math.round(r.height)], [10, 10], 'el tamaño del marcador');
    igual(mk().getAttribute('title'), '', 'el marcador deja ver el título de la casilla');
    igual(W.getComputedStyle(mk()).pointerEvents, 'auto', 'el marcador no recibe el puntero');
    igual(W.getComputedStyle(mk(), '::after').content, '"' + todo + '"', 'el texto al pasar el ratón');
    igual([...mk().querySelectorAll('circle')].map(c => W.getComputedStyle(c).fill), ['rgb(255, 207, 31)', 'rgb(31, 95, 214)', 'rgb(227, 38, 43)'], 'los tres colores: aro amarillo, disco azul, punto rojo');
    // el calendario lleva el mismo marcador, con lo que cambió
    const cm = await hasta(() => q('.side > .cal .chip[data-slot="r1"] .mk-cambios'), 3000, 'el marcador en el calendario');
    ok(/caption/.test(cm.title), 'el calendario no dice qué cambió: ' + cm.title);
    // deshecho el caption, sale de la lista
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    await hasta(() => mk() && !/caption/.test(mk().dataset.tip), 3000, 'el caption fuera de la lista');
  });
  prueba('M30', 'No aprobado: va después de Por aprobar, se pone desde Por aprobar y vuelve a Por aprobar si la publicación cambia (D-082)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('m30.jpg')]); M._test.setNote('r1', 'Contexto');
    igual(M.setEstado('r1', 'noaprobado')[0].error, 'para marcarla como no aprobada le falta elegir el caption', 'sin caption elegido');
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    igual(M.setEstado('r1', 'noaprobado')[0].estado, 'noaprobado', 'no se puso No aprobado');
    const E = M._in.ESTADOS.map(e => e[0]); igual(E.indexOf('noaprobado'), E.indexOf('aprobar') + 1, 'No aprobado no va después de Por aprobar');
    M._in.openDetail('r1', 0);
    const sel = await hasta(() => q('.detail .essel'), 3000, 'el estado en la publicación');
    igual([sel.value, sel.selectedOptions[0].textContent], ['noaprobado', 'No aprobado'], 'el selector');
    igual([...sel.options].map(o => o.textContent).slice(2, 4), ['En revisión', 'No aprobado'], 'el orden del selector');
    ok(q('.detail .pest .edot.e-noaprobado'), 'la publicación no lleva el ● rojo');
    M._in.closeDetail();
    // la publicación cambia: vuelve a Por aprobar y lo dice; deshecho el cambio, vuelve a No aprobado
    M._test.setNote('r1', 'Otro');
    igual(M._in.estadoDe(slot('r1')), 'aprobar', 'cambiada, sigue No aprobado');
    M._in.openDetail('r1', 0);
    await hasta(() => q('.detail .esold') && /no aprobarla/.test(q('.detail .esold').textContent), 3000, 'el aviso «cambió tras no aprobarla»');
    M._in.closeDetail();
    M._test.setNote('r1', 'Contexto');
    igual(M._in.estadoDe(slot('r1')), 'noaprobado', 'deshecho el cambio, no vuelve a No aprobado');
    // desde el selector de la ventana, a Aprobado y otra vez a No aprobado
    M._in.openDetail('r1', 0);
    const s2 = await hasta(() => q('.detail .essel'), 3000, 'el selector');
    s2.value = 'aprobado'; s2.dispatchEvent(new W.Event('change', { bubbles: true }));
    await hasta(() => M._in.estadoDe(slot('r1')) === 'aprobado', 3000, 'Aprobado desde la ventana');
    const s3 = await hasta(() => q('.detail .essel'), 3000, 'el selector');
    s3.value = 'noaprobado'; s3.dispatchEvent(new W.Event('change', { bubbles: true }));
    await hasta(() => M._in.estadoDe(slot('r1')) === 'noaprobado', 3000, 'No aprobado desde la ventana');
    M._in.closeDetail();
  });

  prueba('M31', 'Cancelar con «Motivo» opcional: se escribe en la publicación, se ve al abrirla y en el calendario al pasar el ratón, y viaja al exportar; IndexedDB 6 (D-082, D-060)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    M._in.openDetail('r1', 0);
    const sel = await hasta(() => q('.detail .essel'), 3000, 'el estado en la publicación');
    sel.value = 'cancelado'; sel.dispatchEvent(new W.Event('change', { bubbles: true }));
    const mi = await hasta(() => q('.detail .esmot'), 3000, 'el campo «Motivo»');
    igual(D.activeElement, mi, 'el campo «Motivo» no recibe el foco al cancelar');
    igual(mi.placeholder, 'Motivo (opcional)', 'el texto del campo');
    const MOT = 'El cliente cambia la fecha del evento';
    mi.value = MOT; mi.dispatchEvent(new W.Event('input', { bubbles: true }));
    await espera(500);
    igual(slot('r1').estado, { v: 'cancelado', motivo: MOT }, 'el motivo no se guardó');
    ok(q('.detail .esmot') === mi, 'el campo se redibujó mientras se escribía');
    M._in.closeDetail();
    const chip = await hasta(() => q('.side > .cal .chip[data-slot="r1"]'), 3000, 'la cancelada en el calendario');
    ok(chip.title.endsWith('· Cancelada: ' + MOT), 'el calendario no dice el motivo: ' + chip.title);
    ok(chip.querySelector('.eico.e-cancelado svg'), 'la cancelada no lleva ✕ en el calendario');
    M._in.openDetail('r1', 0);
    igual((await hasta(() => q('.detail .esmot'), 3000, 'el motivo al abrirla')).value, MOT, 'la publicación no enseña el motivo');
    M._in.closeDetail();
    // M.setEstado: cancelar otra vez lo conserva; uno nuevo lo cambia; '' lo quita; solo una cancelada lleva motivo
    igual(M.setEstado('r1', 'cancelado')[0].motivo, MOT, 'cancelar otra vez perdió el motivo');
    igual(M.setEstado('r1', 'cancelado', { motivo: 'Otro' })[0].motivo, 'Otro', 'el motivo nuevo');
    igual(M.setEstado('r2', 'programado', { motivo: 'x' })[0].error, 'solo una cancelada lleva motivo', 'motivo en una no cancelada');
    M.setEstado('r1', 'cancelado', { motivo: MOT });
    // viaja al exportar (archivo v5 desde la 3.66; v6 desde la 3.68, D-084; v7 desde la 3.69, D-085) y se vuelve a importar
    await M.flush();
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    igual(d.v, V_ARCHIVO, 'la versión del archivo');
    igual(d.boards.find(b => b.client === CLIENTE).slots.find(x => x.id === 'r1').estado, { v: 'cancelado', motivo: MOT }, 'el motivo no viaja al exportar');
    M.setEstado('r1', null);
    ok(!slot('r1').estado, 'reactivada, guarda el estado');
    const dbs = W.indexedDB.databases ? await W.indexedDB.databases() : [];
    if (dbs.length) igual((dbs.find(x => x.name === 'mesa-feed') || {}).version, V_IDB, 'la versión de IndexedDB');   // 6 desde la 3.66 (D-082); 7 desde la 3.68 (D-084); 8 desde la 3.69 (D-085); 9 desde la 3.85 (D-107)
  });

  prueba('M32', 'Calendario: Aprobado ● verde, No aprobado ● rojo, Programado ✓, Publicado dos ✓, Cancelado ✕ rojo; Por empezar, Captions y Por aprobar como antes; la leyenda al día (D-081)', async () => {
    await tablero([pub(1), pub(2), pub(3), pub(4), pub(5), pub(6), pub(7)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2', 'r3', 'r4', 'r7'], 'm32');
    M.setEstado('r1', 'aprobado'); M.setEstado('r2', 'noaprobado'); M.setEstado('r3', 'programado'); M.setEstado('r4', 'publicado'); M.setEstado('r5', 'cancelado');
    await espera(80);
    const ico = id => q(`.side > .cal .chip[data-slot="${id}"] .cl > i:first-child`);
    igual(['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'].map(id => ico(id) && ico(id).className), ['edot e-aprobado', 'edot e-noaprobado', 'eico e-programado', 'eico e-publicado', 'eico e-cancelado', 'edot e-empezar', 'edot e-aprobar'], 'la marca de cada estado');
    const cs = id => W.getComputedStyle(ico(id));
    igual([cs('r1').backgroundColor, cs('r2').backgroundColor, cs('r3').color, cs('r4').color, cs('r5').color], ['rgb(47, 116, 64)', 'rgb(196, 43, 58)', 'rgb(47, 116, 64)', 'rgb(47, 116, 64)', 'rgb(196, 43, 58)'], 'los colores');   // verde #2F7440 y rojo #C42B3A del rediseño (D-131): mismos significados, otro tono
    igual(ico('r4').querySelectorAll('path:not(.h)').length, 2, 'Publicado no lleva dos ✓');
    // desde la 3.68 la leyenda es la barra de pasos, con No aprobado y Cancelado aparte (D-084; P1)
    igual(qa('.side > .cal .cleg .cpaso, .side > .cal .cleg .cextra > span').map(x => x.textContent), ['Por empezar', 'Captions', 'En revisión', 'Por programar', 'Programado', 'Publicado', 'No aprobado', 'Cancelado'], 'la leyenda');
    igual(qa('.side > .cal .cleg .cpaso > i, .side > .cal .cleg .cextra > span > i').map(x => x.className), ['edot e-empezar', 'edot e-captions', 'edot e-aprobar', 'edot e-aprobado', 'eico e-programado', 'eico e-publicado', 'edot e-noaprobado', 'eico e-cancelado'], 'las marcas de la leyenda');
  });

  prueba('M33', '⌘E con la ventana de una publicación abierta hace lo de su «Editar …» en la diapositiva que se ve y guarda antes el campo en el que se escribe; nada en «Vista cliente», sin el botón, mantenida ni con el editor abierto (D-088)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Foto'), pub(3, 'Reel'), pub(4, 'Reel')]);
    await hasta(() => M.libre, 4000, 'libre.js');
    await poner('r1', [await foto('m33a.jpg'), await foto('m33b.jpg'), await foto('m33c.jpg')]);
    await poner('r2', [await foto('m33d.jpg')]);
    await poner('r3', [await foto('m33e.jpg', 1080, 1920)]);
    M.loadCaptions([{ slotId: 'r2', options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]);
    const tE = (o = {}) => { const e = new W.KeyboardEvent('keydown', { key: 'e', metaKey: true, repeat: !!o.repeat, bubbles: true, cancelable: true }); (o.en || D.body).dispatchEvent(e); return e; };
    const escribe = (t, v) => { t.focus(); t.value = v; t.dispatchEvent(new W.Event('input', { bubbles: true })); };
    const abrio = async (id, i, que) => {
      await hasta(() => ed() && ed().el && ed().el.isConnected, 4000, 'el editor abierto');
      igual([ed().slotId, ed().i, !!ed().car, !!ed().reel], [id, i, que === 'car', que === 'reel'], 'el editor abrió otra publicación o diapositiva');
      M.libre.cerrar(); await hasta(() => !ed(), 2000, 'cerrar el editor');
    };
    const guardada = async id => { await M.flush(); return (await M._in.idbGet('boards', M.board().key)).slots.find(s => s.id === id); };
    // sin la ventana abierta: como si nada
    ok(!tE().defaultPrevented, '⌘E actuó sin la ventana abierta');
    await espera(50); ok(!ed(), '⌘E abrió el editor sin la ventana');
    // carrusel, en la 2.ª diapositiva, escribiendo en la Nota: la guarda antes de abrir (su post-it sale al momento en la casilla)
    M._in.openDetail('r1', 1);
    const memo = q('.detail textarea.memo'); escribe(memo, 'M33 nota');
    ok(!q('.cell[data-slot="r1"] .pit'), 'la nota se guardó sin esperar');
    ok(tE({ en: memo }).defaultPrevented, '⌘E no se anula');
    ok(q('.cell[data-slot="r1"] .pit') && D.activeElement !== memo, 'la nota no se guardó antes de abrir el editor');
    await abrio('r1', 1, 'car');
    igual((await guardada('r1')).memo, 'M33 nota', 'la nota guardada');
    // foto, escribiendo en un caption
    M._in.openDetail('r2', 0);
    escribe(q('.detail textarea.capt[data-k="1"]'), '2 editado');
    ok(tE({ en: q('.detail textarea.capt[data-k="1"]') }).defaultPrevented, '⌘E en un caption no se anula');
    await abrio('r2', 0, 'car');
    igual((await guardada('r2')).caption.text[1], '2 editado', 'el caption guardado');
    // reel, escribiendo en el Contexto: su portada
    M._in.openDetail('r3', 0);
    escribe(q('.detail textarea.note'), 'M33 contexto');
    tE({ en: q('.detail textarea.note') });
    await abrio('r3', 0, 'reel');
    igual((await guardada('r3')).note, 'M33 contexto', 'el contexto guardado');
    // mantenida no abre; soltada y otra vez, sí, en la diapositiva que se ve tras moverse con →
    M._in.openDetail('r1', 1);
    tecla('ArrowRight'); await espera(20);
    ok(tE({ repeat: true }).defaultPrevented, '⌘E mantenida no se anula');
    await espera(80); ok(!ed(), '⌘E mantenida abrió el editor');
    tE(); await abrio('r1', 2, 'car');
    // un reel sin portada no tiene «Editar portada»: nada
    M._in.openDetail('r4', 0);
    ok(!q('.detail [data-act="editar"]'), 'el reel sin portada tiene botón');
    tE(); await espera(80);
    ok(!ed() && dialogo() && dialogo().dataset.slot === 'r4', '⌘E hizo algo sin el botón');
    M._in.closeDetail();
    // con el editor abierto, sus teclas: ⌘E no lo cambia
    await abrirEditor('r1', 0);
    tE(); await espera(80);
    igual([ed() && ed().slotId, ed() && ed().i], ['r1', 0], '⌘E en el editor lo cambió');
    M.libre.cerrar(); await hasta(() => !ed(), 2000, 'cerrar el editor');
    // «Vista cliente»: su ventana no edita
    const raiz = M._in.root(); raiz.classList.add('client');
    try {
      celda('r1').click(); await espera(30);
      ok(dialogo() && dialogo().dataset.dlg === 'ig', 'en «Vista cliente» no se abrió su ventana');
      ok(!tE().defaultPrevented, '⌘E se anula en «Vista cliente»');
      await espera(80); ok(!ed(), '⌘E abrió el editor en «Vista cliente»');
    } finally { raiz.classList.remove('client'); M._in.closeDetail(); }
  });

  prueba('M11', 'Una foto ya usada avisa y pregunta en vez de bloquearse; la bandeja no la duplica (D-022)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    await poner('r1', [await foto('m11.jpg')]);
    // «Usar igualmente»: entra
    const p = M.addFiles([await foto('m11.jpg')], 'r2');
    const h = await hasta(() => { const d = dialogo(); return d && d.querySelector('[data-act="repe"][data-m="usar"]') && d; }, 4000, 'el aviso de foto ya usada');
    ok(/este mes/i.test(h.textContent), 'el aviso no dice su uso más cercano: ' + h.querySelector('h3').textContent);
    h.querySelector('[data-act="repe"][data-m="usar"]').click();
    await p;
    ok(slot('r2').photos.length === 1 && M.files[slot('r2').photos[0]].name === 'm11.jpg', 'con «Usar igualmente» la foto no entró');
    // «Cancelar»: no entra
    const p2 = M.addFiles([await foto('m11.jpg')], 'r3');
    const h2 = await hasta(() => { const d = dialogo(); return d && d.querySelector('[data-act="repe"]') && d; }, 4000, 'el segundo aviso');
    h2.querySelector('.btn2[data-act="close"], [data-act="close"]').click();
    await p2;
    ok(!slot('r3').photos.length, 'con «Cancelar» la foto entró igual');
    // bandeja: una foto que ya está en ella sin usar no se duplica ni avisa
    const n0 = M.status().tray;
    await M.addFiles([await foto('m11b.jpg')]);
    await M.addFiles([await foto('m11b.jpg')]);
    ok(!dialogo() || !dialogo().querySelector('[data-act="repe"]'), 'importar a la bandeja avisó');
    ok(M.status().tray === n0 + 1, `la bandeja tiene ${M.status().tray - n0} copias de la foto`);
  });

  // ---------- «Revisar» (revisar.js, D-040) ----------
  const revisarUI = async () => { M.revisar.ver(); return hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 8000, 'el diálogo de la revisión'); };   // al día a propósito: sin el botón «Revisar» (D-572), su diálogo, el de siempre
  const puntos = r => r.puntos.map(x => [x.slotId, x.diapositiva, x.tipo, x.bloquea, x.donde]);

  prueba('M12', '«Revisar»: lista por publicación y diapositiva; un hueco vacío bloquea y un clic abre esa diapositiva en el editor (D-040, D-035)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    await poner('r1', [await foto('rv-a.jpg'), await foto('rv-b.jpg')]);
    await poner('r2', [await foto('rv-c.jpg'), await foto('rv-d.jpg')]);
    await abrirEditor('r1');
    accion('sl-add'); const p = ed().i;
    compDe(p).els.push(huecoEl('hx', 0.1, 0.1, 0.8, 0.8));
    await aplicarEditor();
    const r = await M.revisar();
    igual(puntos(r), [['r1', p + 1, 'hueco', true, 'editor']], 'la revisión por la API');
    ok(!r.ok && r.bloquean === 1 && r.avisos === 0, 'el resumen: ' + json(r));
    const d = await revisarUI(), txt = d.textContent;
    ok(txt.includes('Carrusel 1.1') && txt.includes(`Diapositiva ${p + 1}: hueco de foto vacío`) && /\(bloquea\)/.test(txt) && !txt.includes('Carrusel 1.2'), 'la lista: ' + txt);
    ok(!txt.includes(NOMBRE + ',') && !/Pulsa uno para abrirlo/.test(txt), 'repite el cliente y el mes o «Pulsa uno»: ' + txt);   // D-156: la barra de detrás los dice
    d.querySelector('[data-act="rv-ir"]').click();
    await hasta(() => M.libre.abierto() && ed() && ed().i === p, 6000, 'el editor abierto en esa diapositiva');
    ok(!q('.detail:not([hidden])[data-dlg="revisar"]'), 'el diálogo sigue abierto');
  });

  prueba('M13', '«Revisar»: la numeración que no cuadra con su sitio o con el total, a mano («02 / 11») o automática y desfasada; la que cuadra no sale y nada de eso bloquea (D-040, D-038)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('rn-a.jpg'), await foto('rn-b.jpg'), await foto('rn-c.jpg')]);
    await abrirEditor('r1', 1);
    accion('add-txt'); compDe(1).els.find(e => e.t === 'texto').txt = '02 / 11';
    accion('sl', { i: 2 }); accion('add-txt'); compDe(2).els.find(e => e.t === 'texto').txt = '03 / 3';   // a mano y bien
    accion('add-txt'); const t = compDe(2).els.filter(e => e.t === 'texto')[1]; elegir(t); accion('num', { v: 'a' });
    await aplicarEditor();
    let r = await M.revisar();
    igual(r.puntos.map(x => [x.diapositiva, x.tipo, x.texto]), [[2, 'numeración', '«02 / 11» no cuadra: es la 2 de 3']], 'la numeración a mano');
    const s1 = M._in.S.slots.find(x => x.id === 'r1'), n = s1.libre.slides[s1.photos[2]].els.find(e => e.num);   // el tablero de verdad (M.board() es una copia)
    igual(n && n.txt, '03 / 3', 'la numeración automática');
    n.txt = '04 / 4';                              // una automática que se quedó atrás
    try {
      r = await M.revisar();
      ok(r.puntos.some(x => x.diapositiva === 3 && x.tipo === 'numeración' && x.texto === 'la numeración dice «04 / 4» y le toca «03 / 3»'), 'la automática desfasada: ' + json(r.puntos));
      ok(r.ok && !r.bloquean && r.avisos === 2, 'la numeración bloquea o falta un aviso: ' + json(r));
    } finally { n.txt = '03 / 3'; }
  });

  prueba('M14', '«Revisar»: fotos de menos de 1080 px, encuadradas en la mesa o dibujadas en una diapositiva; un clic abre la publicación (D-040)', async () => {
    await tablero([pub(1), pub(2), pub(3, 'Carrusel'), pub(4)]);
    await poner('r1', [await foto('rr-a.jpg', 800, 1000)]);             // pequeña
    await poner('r4', [await foto('rr-e.jpg', 700, 900)]); M.setEstado(['r4'], 'cancelado');   // cancelada: no se mira
    const [f2] = await poner('r2', [await foto('rr-b.jpg')]);            // 1200 de ancho: bien…
    await poner('r3', [await foto('rr-c.jpg'), await foto('rr-d.jpg')]);
    let r = await M.revisar();
    igual(puntos(r), [['r1', 1, 'resolución', false, 'post']], 'solo la pequeña');
    ok(/800 px/.test(r.puntos[0].texto), r.puntos[0].texto);
    M._test.setCrop(f2, 'r2', { z: 2 });                                  // …hasta que se amplía al doble: 600 px
    await abrirEditor('r3', 1); accion('add-txt');                         // la 2.ª diapositiva, dibujada, con su foto al doble en el marco
    compDe(1).els.find(e => e.t === 'foto').z = 2;
    await aplicarEditor();
    r = await M.revisar();
    igual(puntos(r), [['r1', 1, 'resolución', false, 'post'], ['r2', 1, 'resolución', false, 'post'], ['r3', 2, 'resolución', false, 'editor']], 'las tres');
    ok(/600 px/.test(r.puntos[1].texto) && /equivale a \d+ px/.test(r.puntos[2].texto) && r.ok, json(r.puntos.map(x => x.texto)));
    const d = await revisarUI();
    d.querySelector('[data-act="rv-ir"][data-slot="r1"]').click();
    await hasta(() => q('.detail:not([hidden])') && q('.detail').dataset.slot === 'r1' && !q('.detail').dataset.dlg, 4000, 'la ventana de la publicación');
  });

  prueba('M15', '«Revisar»: textos fuera del margen del kit, por su tinta y no por su caja, también girados; sin kit no se mira (D-040)', async () => {
    const kit0 = M.diseno.kit;
    const conKit = async k => { M.diseno.kit = async () => k; try { return await M.revisar(); } finally { M.diseno.kit = kit0; } };   // solo durante la revisión
    const KIT = { lienzo: { ancho: 1080, margen: 80 } };                   // margen de 80 (de 1080)
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('rm-a.jpg'), await foto('rm-b.jpg')]);
    let r = await conKit(KIT);
    ok(!r.puntos.length, 'sin textos ya hay avisos: ' + json(r.puntos));
    await abrirEditor('r1', 1);
    const texto = (txt, o) => { accion('add-txt'); const t = compDe(1).els.filter(e => e.t === 'texto').pop(); Object.assign(t, { txt, al: 'izq', rot: 0 }, o); };
    texto('Fuera', { x: 0.02, y: 0.3, w: 0.5 });                         // empieza antes del margen (80 / 1080 = 0,074)
    texto('Dentro', { x: 0.1, y: 0.45, w: 0.8 });
    texto('Corta', { x: 0.1, y: 0.6, w: 0.89 });                         // su caja pasa el margen derecho; su tinta, no
    texto('Una línea bastante larga que gira con la diapositiva', { x: 0.08, y: 0.1, w: 0.84, al: 'cen', rot: 30 });   // girada, se sale por arriba
    texto('Aire', { x: 0.5, y: (80 / 1080 * 1440 - 20) / 1800, w: 0.3, size: 0.06, lh: 2 });   // su caja pasa el margen de arriba; sus letras, no
    await aplicarEditor();
    r = await conKit(KIT);
    igual(puntos(r), [['r1', 2, 'margen', false, 'editor']], 'un aviso de margen, en la 2.ª diapositiva');
    const x = r.puntos[0].texto;
    ok(/^2 textos fuera del margen del kit/.test(x) && x.includes('«Fuera»') && x.includes('«Una línea bastante larga') && !x.includes('Dentro') && !x.includes('Corta') && !x.includes('Aire'), x);
    r = await conKit({ error: 'Este cliente aún no tiene kit de diseño.' });
    ok(!r.puntos.length, 'sin kit avisa del margen: ' + json(r.puntos));
  });

  prueba('M16', '«Revisar»: un carrusel en 3:4 se avisa (Instagram por API admite de 4:5 a 1,91:1); 4:5, Horizontal y la portada 9:16 de un reel, no (D-040)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel'), pub(3, 'Reel'), pub(4)]);
    await poner('r1', [await foto('rf-a.jpg'), await foto('rf-b.jpg')]);
    await poner('r2', [await foto('rf-c.jpg'), await foto('rf-d.jpg')]);
    await poner('r3', [await foto('rf-e.jpg', 1080, 1920)]);
    await poner('r4', [await foto('rf-f.jpg', 2000, 1200)]);              // horizontal
    M._test.setFmt('r1', 'v34');
    const r = await M.revisar();
    igual(puntos(r), [['r1', null, 'formato', false, 'post']], 'solo el 3:4');
    ok(/formato 3:4/.test(r.puntos[0].texto) && /4:5 a 1,91:1/.test(r.puntos[0].texto) && r.ok, r.puntos[0].texto);
  });

  prueba('M17', '«programa» pasa la revisión sola sobre lo enviado (antes «sube», con Notion; D-361) (dos llamadas seguidas, una revisión): el hueco vacío no se sube y el resto sí (D-040, D-035)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2), pub(3)]);
    await poner('r1', [await foto('ra-a.jpg'), await foto('ra-b.jpg')]);
    const [f2] = await poner('r2', [await foto('ra-c.jpg', 800, 1000)]);
    await poner('r3', [await foto('ra-d.jpg', 700, 900)]);               // no se sube ahora: no sale
    await abrirEditor('r1'); accion('sl-add'); compDe(ed().i).els.push(huecoEl('hx', 0.1, 0.1, 0.8, 0.8)); await aplicarEditor();
    const f0 = W.fetch; W.fetch = async () => { throw new TypeError('sin red (prueba)'); };   // ninguna subida sale de aquí
    try {
      const it = (fileId, slotId) => ({ fileId, slotId, url: location.origin + '/tests/no-hay-subida', publicUrl: 'https://cdn.invalid/' + fileId });   // a URL the Mesa's CSP allows that answers 404 (D-252)
      const r1 = slot('r1').photos;
      ok(q('.detail:not([hidden])[data-slot="r1"]'), 'tras «Aplicar» no quedó abierta la publicación');   // con algo abierto, no se lo cierra: una nota
      M.startZernio(r1.map(f => it(f, 'r1')));
      await hasta(() => qa('.toast').some(t => /^Revisión antes de programar: 1 punto bloquea\.Ver$/.test(t.textContent)), 8000, 'la nota de la revisión');   // al día a propósito: con «Ver», sin «Pulsa «Revisar»» (D-572)
      ok(q('.detail:not([hidden])[data-slot="r1"]') && !q('.detail[data-dlg="revisar"]'), 'la revisión cerró la publicación abierta');
      M._in.closeDetail();
      const raiz = q('#mesa'); raiz.classList.add('client');   // «Vista cliente»: ni diálogo ni nota
      try {
        M.startZernio([it(f2, 'r2')]); await espera(1700); await M.revisar.ultima;
        ok(!dialogo() && !qa('.toast').some(t => /Revisión antes/.test(t.textContent) && /1 aviso\./.test(t.textContent)), 'la revisión salió en la vista cliente');
      } finally { raiz.classList.remove('client'); }
      M.startZernio(r1.map(f => it(f, 'r1'))); M.startZernio([it(f2, 'r2')]);
      const d = await hasta(() => q('.detail:not([hidden])[data-dlg="revisar"]'), 8000, 'la revisión al subir'), txt = d.textContent;
      ok(/antes de programar/.test(txt) && txt.includes('Carrusel 1.1') && /hueco de foto vacío/.test(txt) && txt.includes('Foto 1.2') && /800 px/.test(txt) && !txt.includes('Foto 1.3'), 'el diálogo: ' + txt);
      ok(r1.every(f => M.zUploads[f] && M.zUploads[f].state === 'error' && /hueco/.test(M.zUploads[f].err)), 'la publicación con hueco no se rechazó: ' + json(r1.map(f => M.zUploads[f])));
      await M.waitZernio([f2], 15000);
      ok(M.zUploads[f2] && !/hueco/.test(M.zUploads[f2].err || ''), 'la foto pequeña no se intentó subir: ' + json(M.zUploads[f2]));
    } finally { W.fetch = f0; }
  });

  // ---------- la bandeja del cliente (D-041) ----------
  const vista = todas => M._in.bandejaVista({ todas }).map(x => M.files[x.f].name + (x.u ? ' ✓' : ''));
  const enBandejaUI = () => qa('.tray .titem').map(t => M.files[t.dataset.file].name + (t.classList.contains('uso') ? ' ✓' : ''));
  const abrirMes = (slots, mes, cliente = CLIENTE, nombre = NOMBRE) => M.init({ client: cliente, clientName: nombre, month: mes, slots, past: [], force: true });
  const filtro = async v => { await pulsar(`.tray [data-act="tfil"][data-v="${v}"]`); };

  prueba('M18', 'Bandeja por cliente: la misma en todos sus meses; una foto usada en cualquier mes lleva ✓ y solo sale en «Todas»; la de un cliente nunca sale en otro (D-041)', async () => {
    await tablero([pub(1), pub(2)]);
    const [a] = await poner('r1', [await foto('m18-a.jpg')]);
    await M.addFiles([await foto('m18-b.jpg'), await foto('m18-c.jpg')]);
    await filtro('sin');
    igual(vista(false), ['m18-b.jpg', 'm18-c.jpg'], '«Sin usar» en noviembre');
    igual(enBandejaUI(), ['m18-b.jpg', 'm18-c.jpg'], 'la bandeja de la mesa con «Sin usar»');
    await filtro('todas');
    igual(enBandejaUI(), ['m18-b.jpg', 'm18-c.jpg', 'm18-a.jpg ✓'], 'la bandeja de la mesa con «Todas»');
    ok(!q(`.tray .titem[data-file="${a}"] [data-act="del"]`), 'una foto usada se puede quitar de la mesa desde la bandeja');
    await M.flush();
    // diciembre, el mismo cliente: la misma bandeja, y la usada en noviembre con ✓
    await abrirMes([pub(5, 'Foto', 3, '2026-12')], '2026-12');
    await hasta(() => vista(true).includes('m18-a.jpg ✓'), 6000, 'la foto usada en noviembre, con ✓, en diciembre');
    igual(vista(false), ['m18-b.jpg', 'm18-c.jpg'], '«Sin usar» en diciembre');
    const b = M.board().tray.find(f => M.files[f].name === 'm18-b.jpg');
    M._test.place('r5-2026-12', b);
    igual(vista(false), ['m18-c.jpg'], 'tras usarla en diciembre sigue en «Sin usar»');
    ok(q('.tray .tcount').textContent.includes('1 sin usar'), 'la cuenta de la bandeja: ' + q('.tray .tcount').textContent);
    await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    await hasta(() => vista(true).includes('m18-b.jpg ✓'), 6000, 'en noviembre, la usada en diciembre con ✓');
    igual(vista(false), ['m18-c.jpg'], '«Sin usar» en noviembre tras usar otra en diciembre');
    // otro cliente: su bandeja, sin nada del primero
    await abrirMes([pub(9)], MES, CLIENTE2, NOMBRE2);
    await espera(300);
    igual([M.board().tray.length, vista(true)], [0, []], 'la bandeja del otro cliente');
    await M.addFiles([await foto('m18-otra.jpg')]);
    await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    ok(!vista(true).includes('m18-otra.jpg'), 'la foto del otro cliente salió en este');
    await filtro('sin');
  });

  prueba('M19', 'Colab: una foto que sale de una publicación compartida vuelve a la bandeja del cliente que la trajo, nunca a la del otro; una suya con el mismo nombre se queda (D-041, D-008)', async () => {
    const col = { id: 'c19', name: 'COLLAB Noviembre 1', type: 'Foto', date: `${MES}-20T12:00:00.000+01:00` };
    await tablero([pub(1), col]);
    const [a] = await poner('c19', [await foto('m19.jpg')]);
    await M.flush();
    await abrirMes([pub(2), col], MES, CLIENTE2, NOMBRE2);
    igual(slot('c19').photos, [a], 'la colab no tiene la foto en el otro cliente');
    igual(vista(true), [], 'la foto de la colab salió en la bandeja del otro cliente');
    const [mia] = await M.addFiles([await foto('m19.jpg')]);              // la misma foto (nombre y tamaño), del otro cliente
    ok(mia && mia !== a, 'el otro cliente reutilizó la foto del primero');
    M._test.unassign('c19');
    await M.flush();
    await hasta(() => qa('.toast').some(t => t.textContent.includes(`vuelve a la bandeja de ${NOMBRE}`)), 4000, 'el aviso de que vuelve a su cliente');
    igual(M.board().tray, [mia], 'la bandeja del otro cliente tras quitar la foto de la colab');
    await M.open(`${CLIENTE}-${MES}`);
    ok(M.board().tray.includes(a), 'la foto no volvió a la bandeja de su cliente');
    ok(await M._test.fileRec(mia), 'la foto del otro cliente se borró');
  });

  prueba('M20', 'Migración: las bandejas de cada mes de antes de la 3.44 se juntan en la del cliente sin repetir fotos (mismo id o mismo nombre y tamaño) y salen de los tableros (D-041)', async () => {
    await tablero([pub(1)]);
    const [x, y] = await M.addFiles([await foto('m20-x.jpg'), await foto('m20-y.jpg')]);
    await abrirMes([pub(5, 'Foto', 3, '2026-12')], '2026-12');
    const [z] = await M.addFiles([await foto('m20-z.jpg')]);
    await abrirMes([pub(9)], MES, CLIENTE2, NOMBRE2);                     // con otro cliente abierto: nada en memoria pisa lo de abajo
    // como lo dejaba la 3.43: cada mes con su bandeja y ninguna del cliente; diciembre, el más reciente, tiene otra copia de x
    const x2 = M._in.newId(); await M._in.idbPut('files', x2, await M._in.idbGet('files', x));
    const nov = await M._in.idbGet('boards', `${CLIENTE}-${MES}`), dic = await M._in.idbGet('boards', `${CLIENTE}-2026-12`);
    nov.tray = [x, y]; nov.savedAt = '2026-10-01T10:00:00.000Z'; dic.tray = [z, x2, y]; dic.savedAt = '2026-10-02T10:00:00.000Z';
    await M._in.idbPut('boards', nov.key, nov); await M._in.idbPut('boards', dic.key, dic); await M._in.idbDel('bandejas', CLIENTE);
    await M.open(`${CLIENTE}-${MES}`);
    const t = M.board().tray;
    igual(t, [z, x2, y], 'la bandeja juntada (la del mes más reciente primero, una vez cada foto)');
    for (const k of [nov.key, dic.key]) ok(!('tray' in (await M._in.idbGet('boards', k))), `el tablero ${k} sigue con su bandeja`);
    igual(((await M._in.idbGet('bandejas', CLIENTE)) || {}).tray, t, 'la bandeja guardada del cliente');
    await M.open(`${CLIENTE}-2026-12`);
    igual(M.board().tray, t, 'diciembre no tiene la misma bandeja');
    await hasta(async () => !(await M._test.fileRec(x)), 6000, 'que se borre la copia repetida');
  });

  prueba('M21', '«⇅ Exportar» lleva la bandeja de cada cliente (archivo v3) e «Importar» la devuelve; un archivo de antes (v2, la bandeja en el tablero) se junta al importar (D-041, D-017)', async () => {
    await tablero([pub(1)]);
    await poner('r1', [await foto('m21-a.jpg')]);
    await M.addFiles([await foto('m21-b.jpg'), await foto('m21-c.jpg')]);
    await M.flush();
    const antes = M.board().tray.slice(), key = `${CLIENTE}-${MES}`;
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    ok(d.v === V_ARCHIVO, 'versión del archivo: ' + d.v);   // v5 desde la 3.66 (D-082); v6 desde la 3.68 (D-084); v7 desde la 3.69 (D-085)
    igual((d.bandejas.find(r => r.client === CLIENTE) || {}).tray, antes, 'la bandeja en el archivo');
    ok(d.boards.every(b => !('tray' in b)), 'un tablero del archivo lleva bandeja');
    ok(antes.every(f => d.files[f]), 'faltan fotos de la bandeja en el archivo');
    await sinMes(key);
    let r = await M.importData(d, { confirm: false });
    ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(key);
    igual(M.board().tray, antes, 'la bandeja importada');
    // un archivo de antes de la 3.44: v2, sin bandejas, con la bandeja en el tablero
    const v2 = JSON.parse(JSON.stringify(d)); v2.v = 2; delete v2.bandejas; v2.boards.find(b => b.key === key).tray = antes.slice();
    await sinMes(key);
    r = await M.importData(v2, { confirm: false });
    ok(r && !r.error, 'importar el archivo v2 falló: ' + json(r));
    await M.open(key);
    igual(M.board().tray, antes, 'la bandeja del archivo v2');
    ok(!('tray' in (await M._in.idbGet('boards', key))), 'el tablero importado del archivo v2 sigue con su bandeja');
  });

  prueba('M22', 'Una foto con ✓ puesta en otra casilla del mismo mes avisa y entra como copia: las dos casillas la tienen y la bandeja la enseña una vez; si se cancela, la copia no se queda (D-041, D-022)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    const [a] = await poner('r1', [await foto('m22.jpg')]);
    await poner('r2', [await foto('m22-b.jpg')]);
    await poner('r3', [await foto('m22-c.jpg')]);
    await filtro('todas');
    const aCasilla = async (nombre, id) => {                             // pulsar la foto (una vez en la bandeja, sea cual sea su copia), «Colocar en una casilla» y la casilla
      const ti = await hasta(() => qa('.tray .titem').find(t => M.files[t.dataset.file].name === nombre), 4000, 'la foto en la bandeja');
      ti.click(); await pulsar('[data-act="tvsel"]'); celda(id).click();
      return hasta(() => { const d = dialogo(); return d && d.querySelector('[data-act="repe"][data-m="usar"]') && d; }, 4000, 'el aviso de foto ya usada');
    };
    (await aCasilla('m22.jpg', 'r2')).querySelector('[data-act="repe"][data-m="usar"]').click();
    await pulsar('[data-act="addmode"][data-m="replace"]');
    await hasta(() => M.files[slot('r2').photos[0]] && M.files[slot('r2').photos[0]].name === 'm22.jpg', 4000, 'la foto en la segunda casilla');
    const copia = slot('r2').photos[0];
    ok(copia !== a && slot('r1').photos[0] === a, 'no entró como copia: ' + json([slot('r1').photos, slot('r2').photos]));
    igual(vista(true).filter(x => x.startsWith('m22.jpg')), ['m22.jpg ✓'], 'la bandeja enseña la foto más de una vez');
    // cancelar en «Sustituir / Añadir»: la copia hecha no se queda
    const antes = new Set(M._in.delList());
    (await aCasilla('m22.jpg', 'r3')).querySelector('[data-act="repe"][data-m="usar"]').click();
    await hasta(() => q('.detail:not([hidden])[data-dlg="addmode"]'), 4000, 'el diálogo Sustituir / Añadir');
    await pulsar('.detail:not([hidden]) .x[data-act="close"]');
    const nueva = M._in.delList().find(f => !antes.has(f));
    ok(nueva && nueva !== copia && M.files[slot('r3').photos[0]].name === 'm22-c.jpg', 'tras cancelar cambió la casilla o no hay copia que borrar');
    await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    await hasta(async () => !(await M._test.fileRec(nueva)), 6000, 'que se borre la copia sin usar');
    ok(await M._test.fileRec(copia), 'se borró la copia que sí se usa');
    await filtro('sin');
  });

  prueba('M23', '«Importar» trae los logos del editor que ningún post usa: los de un cliente nuevo y el que una importación de antes de la 3.45 dejó sin su archivo (D-042, D-017)', async () => {
    await tablero([pub(1)]);
    const c = D.createElement('canvas'); c.width = 80; c.height = 40; c.getContext('2d').fillRect(0, 0, 80, 40);
    const png = await new Promise(r => c.toBlob(r, 'image/png')), id = `kit-${CLIENTE}-logo-m23`;
    await M._in.idbPut('files', id, { name: 'm23-logo.png', size: png.size, type: 'image/png', w: 80, h: 40, lastModified: Date.now(), blob: png, thumb: png, logo: true });   // como lo guarda el editor, sin ponerlo en ninguna diapositiva
    const c0 = await M._in.idbGet('clients', CLIENTE); ok(c0, 'no está el cliente de prueba');
    await M._in.idbPut('clients', CLIENTE, { ...c0, libre: { ...(c0.libre || {}), logos: [id] }, libreAt: new Date().toISOString() });
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    ok(d.files[id], 'el logo sin usar no va en el archivo');
    // el cliente ya está, sin el archivo de su logo (lo que dejaba importar hasta la 3.44)
    await M._in.idbDel('files', id); delete M.files[id];
    let r = await M.importData(d, { confirm: false });
    ok(r && !r.error, 'importar falló: ' + json(r));
    ok(await M._test.fileRec(id), 'importar no devolvió el logo que le faltaba al cliente');
    // un cliente nuevo: su logo sin usar llega con él
    const id2 = `kit-${CLIENTE2}-logo-m23`, c1 = d.clients.find(x => x.id === CLIENTE);
    if ((await M.clients()).some(x => x.id === CLIENTE2)) { const r2 = await M.removeClient(CLIENTE2); ok(r2 === true, 'no se pudo borrar el segundo cliente de prueba: ' + r2); }   // lo dejan las pruebas de la bandeja (sin meses)
    r = await M.importData({ ...d, clients: [{ ...c1, id: CLIENTE2, name: NOMBRE2, libre: { ...c1.libre, logos: [id2] } }], boards: [], bandejas: [], past: {}, files: { [id2]: d.files[id] } }, { confirm: false });
    ok(r && !r.error, 'importar el cliente nuevo falló: ' + json(r));
    ok(await M._test.fileRec(id2), 'el logo sin usar del cliente nuevo no llegó');
    for (const f of [id, id2]) await M._in.idbDel('files', f);
  });

  // ---------- las historias (D-054 a D-057) ----------
  const DIA = n => `2026-11-${String(n).padStart(2, '0')}`;
  const hDe = id => (M.board().historias || []).find(h => h.id === id);
  const horaH = (id, t) => { const h = hDe(id); ok(h, 'no está la historia'); igual(M._in.localTime(h.date), t, 'hora de la historia'); };
  const sello = async o => (typeof o === 'string' ? o : [...new Uint8Array(await o.arrayBuffer())].join(','));
  const toastCon = re => qa('.toasts .toast').some(t => re.test(t.textContent));
  // una historia diseñada con una foto a sangre, como la deja el editor
  async function historiaConFoto(id, f) {
    await abrirEditor(id);
    accion('tr-add', { f });
    await hasta(() => compDe(0).els.some(e => e.t === 'foto' && e.src === f), 4000, 'la foto en la historia');
    await aplicarEditor();
  }
  const preguntaEditor = () => ed() && ed().ask && ed().ask.querySelector('[data-ask="usar"]');
  // bytes de lo que el feed enseña y sube: lo que no puede cambiar por tener historias
  async function vistaFeed() {
    await M.flush();
    return json({ celdas: qa('.feed .grid .cell').map(c => [c.dataset.slot || '', c.className]), plan: M.plan(), cambios: M.notionChanges(), captions: M.captions(), slots: M.board().slots.map(s => ({ ...s, at: 0 })), estado: M.status().slots, cal: qa('.cal .chip').length, revisar: (await M.revisar()).puntos });
  }

  prueba('H1', 'Las historias no se ven en el feed: casillas, imagen, plan, notionChanges, captions, calendario y contadores siguen igual (D-054)', async () => {
    await tablero([pub(1), pub(2)]);
    const [a] = await poner('r1', [await foto('h1a.jpg')]);
    const [b] = await M.addFiles([await foto('h1b.jpg')]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    const antes = await vistaFeed();
    const uno = M.hs.anadir(DIA(10)), dos = M.hs.anadir(DIA(3), { slotId: 'r1' }), tres = M.hs.anadir(DIA(11));
    await historiaConFoto(uno, b); await historiaConFoto(dos, a);
    M.hs.cancelar(tres);
    igual(M.hs.lista().length, 3, 'historias en el tablero');
    igual(await vistaFeed(), antes, 'el feed cambió con historias');
    igual(M.board().tray.includes(b), true, 'la foto de la historia sigue en la bandeja');
    igual(M.board().slots.length, 2, 'las historias entraron en S.slots');
    M.hs.ver(true);
    ok(q('.feed').offsetParent === null && q('.hv').offsetParent !== null, 'con «Historias» sigue viéndose la cuadrícula');
    M.hs.ver(false);
    ok(q('.feed').offsetParent !== null && q('.hv').hidden, 'con «Feed» no vuelve la cuadrícula');
    igual(await vistaFeed(), antes, 'el feed cambió tras pasar por la vista');
  });

  prueba('H2', 'Editar historia: el editor de siempre, 9:16 fijo y una página; se aplica a 1440 × 2560 y la zona segura nunca sale en la imagen (D-055)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    const id = M.hs.anadir(DIA(10), { note: 'Guion de prueba' });
    igual(M.hs.estado(hDe(id)), 'por diseñar', 'estado al crearla');
    const E = await abrirEditor(id);
    ok(E.reel && E.historia && E.sl.length === 1, 'no abrió una sola página de historia');
    ok(!E.el.querySelector('[data-lb="sl-add"]') && !E.el.querySelector('[data-lb="sl-del"]') && !E.el.querySelector('.lb-fmt'), 'se pueden añadir diapositivas o cambiar el formato');
    igual(E.el.querySelector('.lb-ttl textarea.lb-guion').value, 'Guion de prueba', 'la cabecera no enseña la nota');
    accion('sl-add'); igual(E.sl.length, 1, 'se añadió una diapositiva');
    tecla('d', { meta: true, code: 'KeyD' }); igual(ed().sl.length, 1, '⌘D duplicó la diapositiva');
    ok(E.zona, 'la zona segura no sale de entrada');
    tecla('p', { meta: true, code: 'KeyP' }); ok(!ed().zona, '⌘P no la apaga');
    tecla('p', { meta: true, code: 'KeyP' }); ok(ed().zona, '⌘P no la enciende');
    accion('atajos'); accion('atajos');
    // sin tocar nada no hay nada que aplicar: sigue por diseñar
    accion('aplicar');
    await hasta(() => !M.libre.abierto(), 8000, 'que se cierre sin cambios');
    igual(M.hs.estado(hDe(id)), 'por diseñar', 'aplicar sin cambios la dio por diseñada');
    await abrirEditor(id);
    compDe(0).bg = '#112233';
    await aplicarEditor();
    const h = hDe(id), f = M.files[h.photos[0]];
    igual(M.hs.estado(h), 'diseñada', 'estado al aplicar');
    igual([f.w, f.h], [1440, 2560], 'tamaño de la imagen');
    ok(f.design, 'no quedó como imagen dibujada');
    // ni en la zona ni fuera hay rastro del oscurecido: un fondo liso sale liso
    const bm = await W.createImageBitmap(await M._in.getBlob(h.photos[0])), c = D.createElement('canvas'); c.width = 1440; c.height = 2560;
    const x = c.getContext('2d'); x.drawImage(bm, 0, 0); bm.close();
    const px = (a, b) => [...x.getImageData(a, b, 1, 1).data].slice(0, 3);
    for (const [a, b] of [[720, 20], [720, 2500], [20, 1280], [1420, 1280], [720, 1280]]) { const p = px(a, b); cerca(p[0], 0x11, 4, `rojo en ${a},${b}`); cerca(p[1], 0x22, 4, `verde en ${a},${b}`); cerca(p[2], 0x33, 4, `azul en ${a},${b}`); }
    // vuelve a abrirse con su composición
    await abrirEditor(id);
    igual(compDe(0).bg, '#112233', 'no volvió su composición');
    M.libre.cerrar();
    // un reel sigue siendo «Editar portada», con la zona del grid
    await tablero([pub(1, 'Reel')]);
    await poner('r1', [await foto('h2r.jpg', 1080, 1920)]);
    const R = await abrirEditor('r1');
    ok(R.reel && !R.historia && /Portada del reel/.test(R.el.querySelector('.lb-fmtl').textContent), 'la portada de un reel cambió');   // sin línea bajo el nombre (D-140)
    M.libre.cerrar();
  });

  prueba('H3', 'No adelantar: en el editor, soltando en la vista y al mover un post avisa; una foto de un post ya salido no; vale cualquier mes cargado (D-056)', async () => {
    await tablero([pub(1, 'Foto', 3), pub(2, 'Foto', 20)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    const [a] = await poner('r1', [await foto('h3a.jpg')]), [b] = await poner('r2', [await foto('h3b.jpg')]);
    const id = M.hs.anadir(DIA(10), { time: '12:00' });
    // un post posterior: pregunta; con «Cancelar» no entra
    await abrirEditor(id);
    accion('tr-add', { f: b });
    await hasta(preguntaEditor, 4000, 'la pregunta de no adelantar');
    ok(/después de esta historia/.test(ed().ask.textContent), 'la pregunta no lo dice: ' + ed().ask.textContent);
    ed().ask.querySelector('[data-ask="seguir"]').click();
    await espera(100);
    ok(!compDe(0).els.some(e => e.src === b), 'con «Cancelar» la foto entró');
    // un post anterior: entra sin preguntar (D-022 no cuenta en una historia)
    accion('tr-add', { f: a });
    await hasta(() => compDe(0).els.some(e => e.src === a), 4000, 'la foto de un post ya salido');
    ok(!ed().ask, 'una foto de un post ya salido preguntó');
    await aplicarEditor();
    igual(M._in.adelantos(hDe(id)), [], 'cuenta como adelanto una foto de un post anterior');
    ok(slot('r1').photos.includes(a), 'la foto dejó su post');
    // mover el post detrás de la historia: avisa y queda marcada; sin preguntar nada
    M._test.setDate('r1', '2026-11-15T12:00:00.000+01:00');
    await hasta(() => toastCon(/antes de que salga en el feed/), 3000, 'el aviso al mover el post');
    igual(M._in.adelantos(hDe(id)).map(x => x.f), [a], 'la regla al mover el post');
    M.hs.ver(true);
    ok(q(`.hv-card[data-h="${id}"]`).classList.contains('mal'), 'la tarjeta no lo marca');
    M.hs.ver(false);
    // mover la historia detrás del post lo arregla
    M.hs.setFecha(id, DIA(16), '12:00');
    igual(M._in.adelantos(hDe(id)), [], 'al mover la historia');
    // soltar desde la bandeja sobre la tarjeta abre el editor con la misma pregunta
    const [c] = await poner('r2', [await foto('h3c.jpg')]);
    M.hs.setFecha(id, DIA(4), '12:00');   // antes de r1 y de r2
    igual(M._in.adelantos(hDe(id)).map(x => x.f), [a], 'antes de r1');
    M.hs.soltar(id, c);
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'addmode', 2000, 'sustituir o añadir: la historia ya tiene imagen');
    tecla('2');
    await hasta(preguntaEditor, 4000, 'la pregunta al soltar en la vista');
    ed().ask.querySelector('[data-ask="seguir"]').click();
    await espera(100);
    M.libre.cerrar();
    // la foto pasa al feed por un camino que no pregunta (D-022) con una historia ya hecha: avisa igual
    await tablero([pub(1, 'Foto', 20)]);
    const [d] = await M.addFiles([await foto('h3d.jpg')]);
    const hd = M.hs.anadir(DIA(10));
    await historiaConFoto(hd, d);
    ok(!toastCon(/antes de que salga/), 'avisó sin que hubiera adelanto');
    M._test.place('r1', d);
    await hasta(() => toastCon(/antes de que salga en el feed/), 3000, 'el aviso al poner la foto en el feed');
    // otro mes cargado del mismo cliente
    await tablero([pub(1, 'Foto', 5, '2026-12')], { mes: '2026-12' });
    await poner('r1-2026-12', [await foto('h3e.jpg')]);
    await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1, 'Foto', 3)], past: [], force: true });
    const [e] = await M.addFiles([await foto('h3e.jpg')]);
    const he = M.hs.anadir(DIA(10));
    await abrirEditor(he);
    accion('tr-add', { f: e });
    await hasta(preguntaEditor, 4000, 'la pregunta por un post de otro mes');
    ed().ask.querySelector('[data-ask="seguir"]').click();
    await espera(100);
    M.libre.cerrar();
  });

  prueba('H4', 'Foto usada en una historia: marca propia en la bandeja, sin ✓ ni ×, y al ponerla en una publicación avisa como D-022 (D-056)', async () => {
    await tablero([pub(1, 'Foto', 20)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    const [f] = await M.addFiles([await foto('h4.jpg')]);
    const id = M.hs.anadir(DIA(10));
    await historiaConFoto(id, f);
    const it = await hasta(() => q(`.tray .titem[data-file="${f}"]`), 3000, 'la foto en la bandeja');
    ok(it.querySelector('.hs') && !it.classList.contains('uso') && !it.querySelector('.x'), 'la bandeja no la marca como usada en historia');
    // en la bandeja del editor también
    await abrirEditor(id);
    await hasta(() => { const b = ed().el.querySelector(`.lb-tph[data-f="${f}"]`); return (b && b.querySelector('.hs')) || !ed().el.querySelector(`.lb-tph[data-f="${f}"]`); }, 3000, 'la bandeja del editor');
    M.libre.cerrar();
    // a una publicación: pregunta
    M._test.addToSlot('r1', [f]);
    const d = await hasta(() => { const x = dialogo(); return x && x.querySelector('[data-act="repe"][data-m="usar"]') && x; }, 4000, 'el aviso al ponerla en una publicación');
    ok(/una historia del/.test(d.textContent), 'el aviso no dice que va en una historia: ' + d.textContent);
    d.querySelector('[data-act="close"]').click();
    await espera(100);
    igual(slot('r1').photos, [], 'con «Cancelar» entró en la publicación');
    // una historia cancelada no cuenta (como D-022)
    M.hs.cancelar(id);
    await hasta(() => !q(`.tray .titem[data-file="${f}"] .hs`), 3000, 'que se quite la marca');
  });

  prueba('H5', 'Enlace con el post: se mueve con él a la misma distancia, también por una collab; se cancela con él y vuelve; la cancelada a mano no (D-057)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.hs, 4000, 'historias.js');
    const a = M.hs.anadir(DIA(5), { slotId: 'r1', time: '13:30' }), b = M.hs.anadir(DIA(6), { slotId: 'r1', time: '09:00' }), suelta = M.hs.anadir(DIA(6), { time: '10:00' }), mano = M.hs.anadir(DIA(7), { slotId: 'r1', time: '11:00' });
    M.hs.cancelar(mano);
    M._test.setDate('r1', '2026-11-08T14:00:00.000+01:00');   // +3 días y 2 h
    const k = id => M._in.localDay(hDe(id).date) + ' ' + M._in.localTime(hDe(id).date);
    igual(k(a), '2026-11-08 15:30', 'la enlazada no conservó la distancia');
    igual(k(b), '2026-11-09 11:00', 'la segunda enlazada no conservó la distancia');
    igual(k(suelta), '2026-11-06 10:00', 'la suelta se movió');
    M.setEstado('r1', 'cancelado');
    await espera(50);
    igual([M.hs.estado(hDe(a)), M.hs.estado(hDe(b)), M.hs.estado(hDe(suelta))], ['cancelada', 'cancelada', 'por diseñar'], 'al cancelar el post');
    M.setEstado('r1', null);
    await espera(50);
    igual([M.hs.estado(hDe(a)), M.hs.estado(hDe(mano))], ['por diseñar', 'cancelada'], 'al reactivar el post');
    // desenlazada ya no lo sigue
    M.hs.enlazar(a, null);
    M._test.setDate('r1', '2026-11-09T14:00:00.000+01:00');
    igual(k(a), '2026-11-08 15:30', 'la desenlazada lo siguió');
    // una collab: el post cambia en el tablero de otro cliente y su historia lo sigue en el suyo
    await limpiar();
    const col = { id: 'colab1', name: 'COLLAB Foto 1', type: 'Foto', date: `${DIA(5)}T12:00:00.000+01:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    const c = M.hs.anadir(DIA(5), { slotId: 'colab1', time: '13:00' });
    await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col], past: [], force: true });
    igual(M._test.shared('colab1').length, 1, 'la collab no quedó enlazada');
    M._test.setDate('colab1', `${DIA(7)}T12:00:00.000+01:00`);
    await M.flush();
    const otra = await hasta(async () => { const r = await M._in.idbGet('boards', `${CLIENTE2}-${MES}`); return r && (r.slots[0].date.startsWith(DIA(7)) || M._in.localDay(r.slots[0].date) === DIA(7)) && r; }, 4000, 'que la collab llegue al otro tablero');
    igual(M._in.localDay(otra.historias[0].date) + ' ' + M._in.localTime(otra.historias[0].date), `${DIA(7)} 13:00`, 'la historia del otro cliente no siguió a la collab');
    igual(otra.historias[0].id, c, 'historia del otro tablero');
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [{ ...col, date: `${DIA(7)}T12:00:00.000+01:00` }], past: [], force: true });
    igual(M._in.localTime(hDe(c).date), '13:00', 'al abrir el otro tablero');
  });

  prueba('H6', '⌘Z cubre las historias: crear, borrar, cambiar la hora, aplicar (un paso) y lo que mueve el post (D-054)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    const id = M.hs.anadir(DIA(5), { slotId: 'r1', time: '13:00' });
    M._test.undo(); ok(!hDe(id), '⌘Z no quitó la historia nueva');
    M._test.redo(); ok(hDe(id), '⇧⌘Z no la devolvió');
    M.hs.setFecha(id, DIA(5), '18:00'); horaH(id, '18:00');
    M._test.undo(); horaH(id, '13:00');
    M._test.setDate('r1', '2026-11-06T12:00:00.000+01:00');
    igual(M._in.localDay(hDe(id).date), DIA(6), 'no se movió con el post');
    M._test.undo();
    igual(M._in.localDay(hDe(id).date), DIA(5), '⌘Z no devolvió la historia con el post');
    igual(M._in.localDay(slot('r1').date), DIA(5), '⌘Z no devolvió el post');
    M._test.setDate('r1', slot('r1').date);
    // toda la sesión del editor es un paso
    const [f] = await M.addFiles([await foto('h6.jpg')]), n1 = M._test.hist().undo;
    await historiaConFoto(id, f);
    igual(M._test.hist().undo, n1 + 1, 'aplicar no fue un solo paso');
    ok(hDe(id).photos.length === 1, 'no se aplicó');
    M._test.undo();
    igual(M.hs.estado(hDe(id)), 'por diseñar', '⌘Z no deshizo la edición');
    ok(M.board().tray.includes(f), 'la foto no sigue en la bandeja');
    M._test.redo();
    igual(M.hs.estado(hDe(id)), 'diseñada', '⇧⌘Z no rehízo la edición');
    M.hs.borrar(id); ok(!hDe(id), 'no se borró');
    M._test.undo(); ok(hDe(id) && hDe(id).photos.length === 1, '⌘Z no devolvió la borrada con su imagen');
  });

  prueba('H7', 'Exportar e importar llevan las historias y sus imágenes; un archivo de antes se sigue importando; nada borra un archivo que solo usa una historia (D-054, D-017)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    const [f] = await M.addFiles([await foto('h7.jpg')]);
    const id = M.hs.anadir(DIA(10), { note: 'Nota h7' });
    await historiaConFoto(id, f);
    const img = hDe(id).photos[0];
    await M.flush();
    // lo que solo usa una historia no se borra
    igual(await M._in.sweepDesigns(true), 0, 'la limpieza borró algo');
    ok(await M._test.fileRec(img), 'la limpieza se llevó la imagen de la historia');
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    igual(d.v, V_ARCHIVO, 'versión del archivo');   // v5 desde la 3.66 (D-082); v6 desde la 3.68 (D-084); v7 desde la 3.69 (D-085)
    const b0 = d.boards.find(b => b.key === `${CLIENTE}-${MES}`);
    igual(b0.historias.map(h => [h.id, h.note]), [[id, 'Nota h7']], 'la historia en el archivo');
    ok(d.files[img] && d.files[f], 'el archivo no lleva la imagen o la foto de la historia');
    // en una mesa sin ese tablero
    await sinMes(`${CLIENTE}-${MES}`);
    ok(!(await M._test.fileRec(img)), 'borrar el mes dejó la imagen de la historia');
    let r = await M.importData(d, { confirm: false });
    ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(`${CLIENTE}-${MES}`);
    igual(hDe(id).note, 'Nota h7', 'la historia no volvió');
    ok(await M._test.fileRec(img), 'la imagen no volvió');
    ok(M.files[img] && M.files[img].thumbUrl, 'la miniatura no se cargó al abrir');
    await abrirEditor(id);
    ok(compDe(0).els.some(e => e.src === f), 'la composición no volvió con su foto');
    M.libre.cerrar();
    // un archivo de antes (v3, sin historias)
    const v3 = JSON.parse(JSON.stringify(d)); v3.v = 3; v3.boards.forEach(b => { delete b.historias; b.editedAt = '2020-01-01T00:00:00.000Z'; b.savedAt = '2020-01-01T00:00:00.000Z'; });
    r = await M.importData(v3, { confirm: false });
    ok(r && !r.error, 'el archivo v3 no se importó: ' + json(r));
    await M.open(`${CLIENTE}-${MES}`);
    ok(hDe(id), 'un archivo de antes, más viejo, se llevó la historia');
    // recargar el mes desde Notion no las pierde
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1, 'Foto', 5)], past: [], force: true });
    ok(hDe(id), 'cargar el mes de nuevo perdió la historia');
    // un archivo más nuevo que esta mesa, no
    const v9 = await M.importData({ ...d, v: V_ARCHIVO + 1 }, { confirm: false });
    ok(v9 && v9.error, 'un archivo de una versión más nueva entró');
  });

  prueba('H8', 'La vista: un carril por día, añadir, duplicar, orden por hora a 1 minuto, arrastrar, cambiar la hora en su ventana; un tablero sin historias se ve igual (D-054)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.hs, 4000, 'historias.js');
    ok(q('.bar .hvsw') && !M.hs.lista().length && !('historias' in M.board()), 'un tablero sin historias lleva datos de historias');
    igual(q('.hv').hidden, true, 'la vista sale abierta');
    q('.hvsw [data-v="1"]').click();
    ok(M.hs.activo() && !q('.hv').hidden, 'el conmutador no abre la vista');
    igual(qa('.hv-rail[data-day]').length, 30, 'carriles de noviembre');
    ok(q(`.hv-rail[data-day="${DIA(5)}"] .hv-post`), 'el carril no enseña su post');
    // añadir desde su botón: abre la ventana
    q(`.hv-rail[data-day="${DIA(10)}"] [data-hv="add"]`).click();
    const a = M.hs.lista()[0].id;
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'historia', 2000, 'la ventana de la historia');
    horaH(a, '12:00');
    // la hora, desde su campo
    const hora = q('.detail [data-hv-c="hora"]'); hora.value = '19:45'; hora.dispatchEvent(new W.Event('change', { bubbles: true }));
    horaH(a, '19:45');
    const post = q('.detail [data-hv-c="post"]'); post.value = 'r1'; post.dispatchEvent(new W.Event('change', { bubbles: true }));
    igual(hDe(a).slotId, 'r1', 'el enlace');
    M._in.closeDetail();
    // dos a la misma hora: separadas un minuto, en su orden
    const b = M.hs.anadir(DIA(12), { time: '10:00' }), c = M.hs.anadir(DIA(12), { time: '10:00' }), e = M.hs.duplicar(c);
    horaH(b, '10:00'); horaH(c, '10:01'); horaH(e, '10:02');
    const orden = () => qa(`.hv-rail[data-day="${DIA(12)}"] .hv-card`).map(x => x.dataset.h);
    igual(orden(), [b, c, e], 'orden del carril');
    // reordenar: intercambian las horas del día
    M.hs.mover(e, DIA(12), 0);
    igual(orden(), [e, b, c], 'al mover al principio');
    horaH(e, '10:00'); horaH(b, '10:01'); horaH(c, '10:02');
    // a otro día: junto a sus vecinas; a un día vacío conserva su hora
    M.hs.mover(c, DIA(10), 0);
    igual(M._in.localDay(hDe(c).date), DIA(10), 'al mover a otro día');
    ok(M._in.ts(hDe(c).date) < M._in.ts(hDe(a).date), 'no quedó delante de su vecina');
    M.hs.mover(b, DIA(20), 0);
    igual(M._in.localDay(hDe(b).date) + ' ' + M._in.localTime(hDe(b).date), `${DIA(20)} 10:01`, 'al mover a un día vacío');
    // arrastrar con el puntero
    q(`.hv-rail[data-day="${DIA(20)}"] .hv-add`).scrollIntoView({ block: 'center' }); await espera(30);
    q(`.hv-card[data-h="${e}"]`).scrollIntoView({ block: 'nearest' }); await espera(30);
    const a0 = q(`.hv-rail[data-day="${DIA(20)}"] .hv-add`).getBoundingClientRect(), r1 = q(`.hv-card[data-h="${e}"]`).getBoundingClientRect();
    if (a0.top >= 0 && a0.bottom <= W.innerHeight && r1.top >= 0 && r1.bottom <= W.innerHeight) {
      const ev = (t, x, y) => q('.hv').dispatchEvent(new W.PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 7, button: 0 }));
      q(`.hv-card[data-h="${e}"]`).dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, clientX: r1.left + 10, clientY: r1.top + 10, pointerId: 7, button: 0 }));
      ev('pointermove', a0.left + 2, a0.top + 2); ev('pointermove', a0.left + 4, a0.top + 4); ev('pointerup', a0.left + 4, a0.top + 4);
      await espera(30);
      igual(M._in.localDay(hDe(e).date), DIA(20), 'el arrastre no la llevó al otro día');
    }
    // borrar: solo lo que no está en Zernio; cancelar la lleva abajo
    M.hs.cancelar(c);
    ok(q(`.hv-canc .hv-card[data-h="${c}"]`), 'la cancelada no va abajo');
    M.hs.reactivar(c);
    ok(!q(`.hv-canc .hv-card[data-h="${c}"]`), 'no se reactivó');
    M.hs.ver(false);
  });

  // ---------- las historias: revisión, API y Zernio (D-058, D-059) ----------
  const textoFuera = () => ({ id: 'tz', t: 'texto', txt: 'Arriba del todo', x: 0.2, y: 0.01, w: 0.6, h: 0.03, size: 0.03, color: '#000000', al: 'cen', rot: 0, op: 1 });
  const tipos = (r, id) => r.puntos.filter(p => p.historiaId === id).map(p => p.tipo + (p.bloquea ? '!' : ''));
  const usarIgualmente = async () => { (await hasta(preguntaEditor, 4000, 'la pregunta de no adelantar')).click(); };

  prueba('H9', '«Revisar» con historias: lo que bloquea y lo que avisa; sin la opción sigue solo con el feed; un clic abre la historia (D-058)', async () => {
    await tablero([pub(1, 'Foto', 5), pub(2, 'Foto', 20), pub(3, 'Foto', 7)]);
    await hasta(() => M.libre && M.hs && M.revisar, 4000, 'libre.js, historias.js y revisar.js');
    await poner('r1', [await foto('h9a.jpg')]);
    const [b] = await poner('r2', [await foto('h9b.jpg')]);
    const ids9 = await M.addFiles([await foto('h9d.jpg'), await foto('h9c.jpg', 400, 500), await foto('h9e.jpg')]), porNombre = n => ids9.find(i => M.files[i].name === n);
    const desc = porNombre('h9d.jpg'), chica = porNombre('h9c.jpg'), otra = porNombre('h9e.jpg');
    const sinDis = M.hs.anadir(DIA(10), { time: '09:00' });
    const conHueco = M.hs.anadir(DIA(10), { time: '10:00' });
    await abrirEditor(conHueco); compDe(0).els.push(huecoEl('hh', 0.1, 0.2, 0.8, 0.5)); await aplicarEditor();
    const adel = M.hs.anadir(DIA(11), { time: '10:00' });
    await abrirEditor(adel); accion('tr-add', { f: b }); await usarIgualmente(); await hasta(() => compDe(0).els.some(e => e.src === b), 4000, 'la foto'); await aplicarEditor();
    const antes = M.hs.anadir(DIA(5), { slotId: 'r1', time: '09:00' });
    await historiaConFoto(antes, otra);
    const caida = M.hs.anadir(DIA(7), { slotId: 'r3', time: '13:00' });
    M.setEstado('r3', 'cancelado');
    const fuera = M.hs.anadir(DIA(12), { time: '10:00' });
    await abrirEditor(fuera); compDe(0).els.push(textoFuera()); await aplicarEditor();
    const d1 = M.hs.anadir(DIA(13), { time: '10:00' }), d2 = M.hs.anadir(DIA(14), { time: '10:00' });
    await historiaConFoto(d1, desc); await historiaConFoto(d2, desc);
    const peq = M.hs.anadir(DIA(15), { time: '10:00' });
    await abrirEditor(peq); accion('tr-add', { f: chica });
    { const e = await hasta(() => compDe(0).els.find(x => x.src === chica), 4000, 'la foto pequeña'); e.x = 0.1; e.y = 0.2; e.h = e.h * 0.8 / e.w; e.w = 0.8; }   // ampliada: equivale a menos de 1080 px
    await aplicarEditor();
    const seis = []; for (let i = 0; i < 6; i++) seis.push(M.hs.anadir(DIA(16), { time: '10:00' }));
    await M.flush();
    const r = await M.revisar({ historias: 'solo' });
    igual(tipos(r, sinDis), ['sin diseñar!'], 'sin diseñar');
    igual(tipos(r, conHueco), ['hueco!'], 'con un hueco vacío');
    ok(tipos(r, adel).includes('adelanto!'), 'foto de un post posterior: ' + tipos(r, adel));
    igual(tipos(r, antes), ['antes del post!'], 'antes de su post');
    igual(tipos(r, caida), ['post cancelado!'], 'post cancelado');
    ok(tipos(r, fuera).includes('zona segura'), 'texto fuera de la zona segura: ' + tipos(r, fuera));
    ok(tipos(r, d2).includes('descarte repetido') && tipos(r, d1).includes('descarte repetido'), 'descarte en otra historia');
    ok(tipos(r, peq).includes('resolución'), 'foto de menos de 1080: ' + tipos(r, peq));
    ok(tipos(r, seis[5]).includes('bloque') && !tipos(r, seis[4]).includes('bloque'), 'más de 5 en un bloque');
    ok(!r.ok && r.puntos.every(p => p.historiaId && !p.slotId), 'con «solo» salen puntos del feed');
    // sin la opción: solo el feed; un mes con historias no cambia lo que ve «sube»
    const f = await M.revisar();
    ok(!f.puntos.some(p => p.historiaId) && f.ok, 'M.revisar() sin opción mira las historias: ' + json(f.puntos.slice(0, 2)));
    const u = await M.revisar({ slots: ['r1'] });
    ok(!u.puntos.some(p => p.historiaId), 'la revisión de «sube» mira las historias');
    const t = await M.revisar({ historias: true });
    ok(t.puntos.some(p => p.historiaId) && t.bloquean > 0, 'con true no salen las historias');
    // el botón las enseña y un clic abre la historia
    M.revisar.ver();   // al día a propósito: sin el botón «Revisar» (D-572)
    const b0 = await hasta(() => q(`.detail [data-hv="ir"][data-id="${sinDis}"]`), 4000, 'la historia en la lista de «Revisar»');
    b0.click();
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'historia', 2000, 'su ventana');
    ok(M.hs.activo(), 'no abrió la vista de historias');
    M._in.closeDetail();
  });

  prueba('H10', 'API: cargarHistorias, historias y marcarHistoriasProgramadas; nunca pisa una diseñada sin replace ni una programada; changed y cambios (D-059)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.libre && M.hs && M.historias, 4000, 'libre.js e historias.js');
    igual(M.historias(), [], 'sin historias');
    const [f] = await M.addFiles([await foto('h10.jpg')]);
    const d = `${DIA(6)}T10:00:00.000Z`;
    let r = await M.cargarHistorias([{ date: d, order: 2, note: 'Dos' }, { date: d, order: 1, note: 'Uno' }, { date: `${DIA(5)}T15:00:00Z`, order: 1, slotId: 'r1', note: 'Tras el post' }]);
    igual(r.map(x => x.result), ['creada', 'creada', 'creada'], 'al crear');
    igual(r.map(x => x.order), [2, 1, 1], 'orden devuelto');
    const uno = r[1].id, dos = r[0].id;
    igual(M.historias(uno)[0].dateMadrid, `${DIA(6)} 11:00`, 'hora en Madrid');
    igual(M.historias(dos)[0].dateMadrid, `${DIA(6)} 11:01`, 'el bloque no va a 1 minuto, en su orden');
    igual(M.historias(uno)[0].date, `${DIA(6)}T10:00:00Z`, 'fecha en UTC');
    const v = M.historias(uno)[0];
    igual(Object.keys(v), ['id', 'date', 'dateMadrid', 'order', 'slotId', 'state', 'note', 'files', 'zernioId', 'changed', 'cambios', 'problems'], 'campos');
    igual([v.state, v.note, v.files, v.zernioId, v.changed, v.cambios], ['por diseñar', 'Uno', [], null, false, []], 'valores');
    ok(v.problems.some(p => p.tipo === 'sin diseñar' && p.bloquea), 'problems no dice que está sin diseñar');
    igual(M.historias(r[2].id)[0].slotId, 'r1', 'enlace');
    igual(M.historias([uno, dos]).length, 2, 'con una lista');
    // errores, sin crear nada
    const n0 = M.historias().length;
    r = await M.cargarHistorias([{ date: '2026-11-08', order: 1 }, { date: `${DIA(8)}T10:00:00Z`, slotId: 'nada' }, { date: '2027-03-01T10:00:00Z', order: 1 }, { date: `${DIA(8)}T10:00:00Z`, fondo: 'rojo' }]);
    ok(r.every(x => x.error), 'errores: ' + json(r));
    igual(M.historias().length, n0, 'un error creó una historia');
    // el fondo, solo del kit (D-016)
    const fk = M.libre.fondosKit; M.libre.fondosKit = async () => ['#112233', '#000000', '#ffffff'];
    try {
      r = await M.cargarHistorias([{ date: `${DIA(9)}T10:00:00Z`, order: 1, fondo: '#FF0000' }, { date: `${DIA(9)}T11:00:00Z`, order: 1, fondo: '#112233' }]);
      ok(/kit/.test(r[0].error) && r[1].result === 'creada', 'fondo: ' + json(r));
      await abrirEditor(r[1].id);
      igual(compDe(0).bg, '#112233', 'el editor no abre con su fondo');
      M.libre.cerrar();
    } finally { M.libre.fondosKit = fk; }
    // el mismo día y orden: por diseñar se reescribe; diseñada, no; con replace, sí; programada, nunca
    r = await M.cargarHistorias([{ date: d, order: 1, note: 'Uno bis' }]);
    igual([r[0].id, r[0].result], [uno, 'sustituida'], 'una por diseñar');
    igual(M.historias(uno)[0].note, 'Uno bis', 'no se reescribió');
    await historiaConFoto(uno, f);
    const img = M.historias(uno)[0].files[0];
    r = await M.cargarHistorias([{ date: d, order: 1, note: 'Pisada' }]);
    igual([r[0].id, r[0].result], [uno, 'ya diseñada'], 'una diseñada sin replace');
    igual(M.historias(uno)[0].note, 'Uno bis', 'pisó una diseñada');
    igual(M.historias(uno)[0].files, [img], 'perdió su imagen');
    // marcar: programada; rechaza la que bloquea
    igual(M.marcarHistoriasProgramadas([{ id: dos, zernioId: 'z2' }])[0].error, 'está sin diseñar', 'marcó una que bloquea');
    igual(M.marcarHistoriasProgramadas([{ id: uno, zernioId: 'z1' }]), [{ id: uno, state: 'programada' }], 'al marcar');
    let h = M.historias(uno)[0];
    igual([h.state, h.zernioId, h.changed, h.cambios], ['programada', 'z1', false, []], 'recién programada');
    r = await M.cargarHistorias([{ date: d, order: 1, note: 'Pisada' }], { replace: true });
    igual(r[0].result, 'programada', 'replace pisó una programada');
    // cambios
    M.hs.setFecha(uno, DIA(6), '12:00');
    h = M.historias(uno)[0]; igual([h.changed, h.cambios], [true, ['fecha']], 'al cambiar la fecha');
    M._test.undo();
    h = M.historias(uno)[0]; igual([h.changed, h.cambios], [false, []], '⌘Z deja de marcarla');
    M.hs.cancelar(uno);
    h = M.historias(uno)[0]; igual([h.state, h.changed, h.cambios], ['cancelada', true, ['cancelada']], 'al cancelarla');
    M.hs.reactivar(uno);
    await abrirEditor(uno); compDe(0).bg = '#334455'; await aplicarEditor();
    h = M.historias(uno)[0]; igual([h.state, h.cambios], ['programada', ['imagen']], 'al cambiar la imagen');
    M.marcarHistoriasProgramadas([{ id: uno, zernioId: 'z1' }]);
    h = M.historias(uno)[0]; igual([h.changed, h.cambios], [false, []], 'marcar otra vez la pone al día');
    M.marcarHistoriasProgramadas([{ id: uno, zernioId: null }]);
    igual(M.historias(uno)[0].state, 'diseñada', 'sin zernioId deja de estar programada');
    // con replace, una diseñada se reescribe y pierde su imagen
    r = await M.cargarHistorias([{ date: d, order: 1, note: 'Otra' }], { replace: true });
    igual(r[0].result, 'sustituida', 'con replace');
    h = M.historias(uno)[0]; igual([h.state, h.note, h.files], ['por diseñar', 'Otra', []], 'tras replace');
    igual(M.board().slots.length, 1, 'la API tocó el feed');
  });

  prueba('H11', 'Zernio: nada sale con un punto que bloquea; la imagen de una historia sube tal cual; a Notion nunca; las fotos del feed, como siempre (D-058, D-059)', async () => {
    await tablero([pub(1, 'Foto', 20)]);
    await hasta(() => M.libre && M.hs && M.startZernio, 4000, 'libre.js, historias.js y startZernio');
    const [p] = await poner('r1', [await foto('h11p.jpg')]), [f] = await M.addFiles([await foto('h11f.jpg')]);
    const buena = M.hs.anadir(DIA(10)), mala = M.hs.anadir(DIA(11));
    await historiaConFoto(buena, f);
    await abrirEditor(mala); accion('tr-add', { f: p }); await usarIgualmente(); await hasta(() => compDe(0).els.some(e => e.src === p), 4000, 'la foto'); await aplicarEditor();
    await M.flush();
    const fb = M.historias(buena)[0].files[0], fm = M.historias(mala)[0].files[0];
    const puts = [], XHR = W.XMLHttpRequest;
    W.XMLHttpRequest = class { constructor() { this.upload = {}; this.status = 200; this.responseText = ''; } open(m, u) { this.m = m; this.u = u; } setRequestHeader() {} abort() {} send(b) { puts.push({ m: this.m, u: this.u, type: b.type, size: b.size }); if (this.m === 'POST') this.responseText = JSON.stringify({ status: 'uploaded', file_upload_id: 'n1' }); setTimeout(() => this.onload(), 0); } };
    try {
      const it = (fileId, slotId) => ({ fileId, slotId, url: `https://r2.invalid/${fileId}`, publicUrl: `https://cdn.invalid/${fileId}` });
      // bloquea: no llega a subirse
      M.startZernio([it(fm, mala)]);
      let s = M.zernioStatus([fm])[fm];
      ok(s.state === 'error' && /antes de que salga/.test(s.err || ''), 'subió una historia que bloquea: ' + json(s));
      igual(puts, [], 'hubo una subida');
      // sin diseñar
      const vacia = M.hs.anadir(DIA(12));
      M.startZernio([{ ...it('nada', vacia) }]);
      igual(puts, [], 'subió algo de una historia sin diseñar');
      // bien: tal cual, JPEG
      M.startZernio([it(fb, buena)]);
      await M.waitZernio([fb], 8000);
      s = M.zernioStatus([fb])[fb];
      igual([s.state, s.publicUrl], ['ok', `https://cdn.invalid/${fb}`], 'la subida de la historia');
      igual(puts.map(x => [x.m, x.u, x.type]), [['PUT', `https://r2.invalid/${fb}`, 'image/jpeg']], 'qué se subió');
      ok(puts[0].size < 8000000, 'pesa más de 8 MB');
      // también sin decir de qué historia es
      puts.length = 0;
      M.startZernio([{ fileId: fb, url: 'https://r2.invalid/b', publicUrl: 'https://cdn.invalid/b' }]);
      await M.waitZernio([fb], 8000);
      igual(M.zernioStatus([fb])[fb].state, 'ok', 'sin slotId');
      // una foto del feed sigue igual, también con historias
      puts.length = 0;
      M.startZernio([it(p, 'r1')]);
      await M.waitZernio([p], 8000);
      igual(M.zernioStatus([p])[p].state, 'ok', 'una foto del feed');
      igual(puts.length, 1, 'subidas de la foto del feed');
    } finally { W.XMLHttpRequest = XHR; }
  });

  prueba('H12', 'Una pestaña antigua no puede pisar las historias: la base de datos sube de versión, lo que deja en localStorage no se las lleva y esta se para y pide recargar (D-060)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.hs, 4000, 'historias.js');
    const info = (await W.indexedDB.databases()).find(d => d.name === 'mesa-feed');
    igual(info.version, V_IDB, 'versión de la base de datos');   // 6 desde la 3.66 (D-082); 7 desde la 3.68 (D-084); 8 desde la 3.69 (D-085); 9 desde la 3.85 (D-107)
    const id = M.hs.anadir(DIA(10), { note: 'H12' }), key = `${CLIENTE}-${MES}`;
    await M.flush();
    const guardado = await M._in.idbGet('boards', key);
    // lo que deja una pestaña de antes de la 3.53: sus cambios, sin el campo de las historias, más nuevo que lo guardado
    const { historias, ...viejo } = JSON.parse(json(guardado));
    ok(historias.length === 1, 'no se guardó la historia');
    viejo.savedAt = new Date(Date.now() + 60000).toISOString(); viejo.slots[0].note = 'De la pestaña antigua';
    W.localStorage.setItem('mesa-pending', json({ key, board: viejo }));
    await M.open(key);
    ok(hDe(id), 'lo que dejó una pestaña antigua se llevó la historia');
    igual(slot('r1').note, 'De la pestaña antigua', 'se perdió su cambio');
    // de una mesa de ahora, sí manda: se borró la última
    await M.flush();
    const { historias: h2, ...nuevo } = JSON.parse(json(await M._in.idbGet('boards', key)));
    ok(h2.length === 1, 'la historia no siguió guardada');
    nuevo.savedAt = new Date(Date.now() + 120000).toISOString();
    W.localStorage.setItem('mesa-pending', json({ key, board: nuevo, v: 4 }));
    await M.open(key);
    ok(!hDe(id), 'volvió una historia borrada');
    // otra pestaña abre una versión más nueva: esta se para, no guarda y pide recargar
    const id2 = M.hs.anadir(DIA(11));
    await M.flush();
    const s0 = (await M._in.idbGet('boards', key)).savedAt;
    M._test.versionNueva();
    ok(M._in.locked && q('.lock [data-act="recargar"]'), 'no pide recargar');
    M._in.save(); await M.flush(); await espera(350);
    igual((await M._in.idbGet('boards', key)).savedAt, s0, 'guardó estando parada');
    qa('.lock').forEach(x => x.remove());
    await M._test.claim();
    ok(!M._in.locked && hDe(id2), 'no se pudo seguir');
  });

  prueba('H13', 'Con un hueco vacío en el feed, «Historias» abre su panel y lista la historia; la casilla ya no lleva el punto «Hueco vacío» (D-054, D-035, D-081)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await hasta(() => M.hs, 4000, 'historias.js');
    await poner('r1', [await foto('h13-a.jpg'), await foto('h13-b.jpg')]);
    await abrirEditor('r1');
    accion('sl-add');
    compDe(ed().i).els.push(huecoEl('h13', 0.1, 0.1, 0.8, 0.8));
    await aplicarEditor();
    await hasta(() => (M.plan().find(x => x.slotId === 'r1') || {})['hueco vacío'], 4000, 'el hueco vacío en plan()');
    ok(celda('r1') && !celda('r1').querySelector('.dot, .hv'), 'la casilla lleva todavía el punto «Hueco vacío» (D-081)');
    const id = M.hs.anadir(DIA(10), { note: 'H13' });
    q('.hvsw [data-v="1"]').click();
    const panel = q('.main > section.hv');
    ok(q('.feed').offsetParent === null, 'con «Historias» sigue viéndose la cuadrícula');
    ok(!panel.hidden && panel.offsetParent !== null, 'el panel de historias no se ve');
    ok(panel.querySelector(`.hv-rail[data-day="${DIA(10)}"] .hv-card[data-h="${id}"]`), 'el panel no lista la historia');
    // «Vista cliente»: el panel sigue saliendo (D-064)
    const raiz = M._in.root();
    raiz.classList.add('client');
    try { ok(panel.offsetParent !== null, 'en «Vista cliente» no se ve el panel (D-064)'); } finally { raiz.classList.remove('client'); }
    q('.hvsw [data-v="0"]').click();
    ok(q('.feed').offsetParent !== null && panel.hidden, 'con «Feed» no vuelve la cuadrícula');
    ok(celda('r1').offsetParent !== null, 'la casilla no se ve en la cuadrícula');
  });

  // ---------- historias solas: fotos a la bandeja, plantillas del kit y diseño desde fuera (D-061 a D-063) ----------
  const bytesIguales = async (a, b) => { const x = new Uint8Array(await a.arrayBuffer()), y = new Uint8Array(await b.arrayBuffer()); return x.length === y.length && x.every((v, i) => v === y[i]); };
  // el kit de verdad para el cliente de prueba, con el monograma entre sus logos: la mesa las siembra (D-062)
  async function conPlantillas({ logo = true } = {}) {
    await hasta(() => M.hs && M.diseno && M.libre && M.libre.hist, 6000, 'historias.js, diseno.js y libre.js');
    const kit = await (await W.fetch('kits/uribe.json', { cache: 'no-store' })).json();
    const k0 = M.diseno.kit; M.diseno.kit = async () => kit;
    const c0 = await M._in.idbGet('clients', CLIENTE), libre0 = c0.libre || null;
    c0.libre = { ...(libre0 || {}), plantillas: ((libre0 && libre0.plantillas) || []).filter(t => !t.historia) };
    delete c0.libre.historiasKit; delete c0.libre.historiasKitIds;
    let idLogo = null;
    if (logo) {
      const c = D.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d'); x.fillStyle = '#16110e'; x.fillRect(0, 0, 120, 120);
      const png = await new Promise(r => c.toBlob(r, 'image/png'));
      idLogo = `kit-${CLIENTE}-logo-h15`;
      await M._in.idbPut('files', idLogo, { name: 'uribe-visuals-monograma-ink.png', size: png.size, type: 'image/png', w: 120, h: 120, blob: png, thumb: png });
      c0.libre.logos = [idLogo];
    }
    await M._in.idbPut('clients', CLIENTE, c0);
    await M.hs.asegurar(CLIENTE); await M._in.loadClients();
    return { kit, salir: async () => {           // el cliente de prueba sigue entre pruebas: queda como estaba
      M.diseno.kit = k0;
      const c = await M._in.idbGet('clients', CLIENTE);
      if (c) { if (libre0) c.libre = libre0; else delete c.libre; await M._in.idbPut('clients', CLIENTE, c); await M._in.loadClients(); }
      if (idLogo) { await M._in.idbDel('files', idLogo); delete M.files[idLogo]; }
    } };
  }
  const tplDe = nombre => M.plantillasHistoria().find(t => t.nombre === 'Historia · ' + nombre);
  const compH = id => { const h = M.hs.lista().find(x => x.id === id); return h.libre.slides[h.photos[0]]; };
  const textosH = id => compH(id).els.filter(e => e.t === 'texto');
  const conTexto = (id, s) => textosH(id).find(e => e.txt === s);

  prueba('H14', 'Una foto que entra a la bandeja guarda los mismos bytes y dimensiones, y la misma foto no entra dos veces (D-061, D-022)', async () => {
    await tablero([pub(1)]);
    const f = await foto('h14.jpg', 2400, 3000), id = (await M.addFiles([f]))[0];
    ok(M.board().tray.includes(id), 'no está en la bandeja');
    const rec = await M._in.idbGet('files', id);
    igual([rec.size, rec.w, rec.h, rec.lastModified, rec.type], [f.size, 2400, 3000, 1767225600000, 'image/jpeg'], 'tamaño, dimensiones y fecha');
    ok(await bytesIguales(rec.blob, f), 'los bytes guardados no son los del original');
    igual((await M.addFiles([await foto('h14.jpg', 2400, 3000)], null, { tray: true }))[0], id, 'la segunda vez');
    igual(M.board().tray.filter(x => x === id).length, 1, 'veces en la bandeja');
    igual(M.files[id].name, 'h14.jpg', 'su nombre, con el que se busca para diseñar');
  });

  prueba('H15', 'Las 8 plantillas salen del kit una sola vez, 9:16 en el editor; la borrada no vuelve y no cuentan para las 24 del cliente (D-062)', async () => {
    await tablero([pub(1)]);
    const c0 = await M._in.idbGet('clients', CLIENTE), viejas = Array.from({ length: 24 }, (_, i) => ({ id: 'v' + i, nombre: `Plantilla ${i + 1}`, comp: { bg: '#ffffff', els: [] }, fmt: '4:5', rat: 0.8 }));
    await M._in.idbPut('clients', CLIENTE, { ...c0, libre: { ...(c0.libre || {}), plantillas: viejas } });
    const { salir } = await conPlantillas();
    try {
      igual((await M._in.idbGet('clients', CLIENTE)).libre.plantillas.filter(t => !t.historia).length, 24, 'las 24 del cliente');
      igual(M.plantillasHistoria().map(t => t.nombre.replace('Historia · ', '')), ['Texto Ink', 'Texto Paper', 'Texto Terracota', 'Foto a sangre', 'Foto + texto', 'Post enmarcado', 'Secuencia', 'Dato grande'], 'las plantillas');
      igual(tplDe('Texto Ink').campos, ['titular', 'etiqueta', 'texto'], 'campos de Texto Ink');
      igual(tplDe('Texto Terracota').campos, ['titular', 'texto'], 'campos de Terracota');
      igual(tplDe('Foto a sangre').campos, ['foto'], 'campos de Foto a sangre');
      igual(tplDe('Secuencia').campos, ['foto', 'titular', 'texto', 'serie'], 'campos de Secuencia');
      igual(tplDe('Dato grande').campos, ['foto', 'dato', 'etiqueta', 'texto', 'serie'], 'campos de Dato grande');
      let c = await M._in.idbGet('clients', CLIENTE);
      igual(c.libre.plantillas.length, 32, 'sembrar no se lleva ninguna de las 24 del cliente');
      ok(c.libre.plantillas.filter(t => t.historia).every(t => t.fmt === '9:16' && Math.abs(t.rat - 9 / 16) < 1e-3), 'el formato de las plantillas');
      igual(c.libreAt || null, c0.libreAt || null, 'sembrar no toca libreAt (importar de otro Mac sigue mandando)');
      const terr = c.libre.plantillas.find(t => t.nombre === 'Historia · Texto Terracota');
      ok(terr.comp.els.some(e => e.t === 'logo' && e.src === `kit-${CLIENTE}-logo-h15`), 'Terracota no lleva el monograma del kit');
      // en el editor, con el resto; guardar una plantilla sigue tirando la más vieja del cliente, nunca una de historia
      const id = M.hs.anadir(DIA(10), { note: 'H15' });
      await M.hs.editar(id);
      await hasta(() => ed() && ed().plant.length === 32, 4000, 'las plantillas en el editor');
      await hasta(() => qa('canvas[data-lb="tpl"]').length === 32, 4000, 'las miniaturas');
      accion('tpl-save');
      c = await hasta(async () => { const x = await M._in.idbGet('clients', CLIENTE); return x.libre.plantillas.some(t => t.nombre === 'Plantilla 25') && x; }, 4000, 'la plantilla guardada');
      igual([c.libre.plantillas.filter(t => t.historia).length, c.libre.plantillas.filter(t => !t.historia).length, c.libre.plantillas.some(t => t.id === 'v0')], [8, 24, false], 'las de historia se quedan');
      M.libre.cerrar();
      // una borrada no vuelve
      c.libre.plantillas = c.libre.plantillas.filter(t => t.nombre !== 'Historia · Foto a sangre');
      await M._in.idbPut('clients', CLIENTE, c); await M._in.loadClients();
      await M.hs.asegurar(CLIENTE);
      igual(M.plantillasHistoria().length, 7, 'la borrada ha vuelto');
    } finally {
      await salir();
      const c = await M._in.idbGet('clients', CLIENTE); await M._in.idbPut('clients', CLIENTE, { ...c, libre: c0.libre }); await M._in.loadClients();
    }
  });

  prueba('H16', 'Cada plantilla: diseñada a 1440 × 2560, editable, en su zona segura con 1 a 3 líneas, y ninguna etiqueta encima de un titular o un dato (D-062, D-055, D-020)', async () => {
    await tablero([pub(1)]);
    const { salir } = await conPlantillas();
    try {
      const fid = (await M.addFiles([await foto('h16.jpg', 3000, 5400)]))[0];
      const lineas = ['Una', 'Una línea que pasa a dos', 'Un titular que ocupa justo tres líneas'];
      const zona = [['Texto Ink', {}], ['Texto Paper', {}], ['Texto Terracota', {}], ['Foto + texto', { foto: fid }], ['Post enmarcado', { foto: fid }], ['Secuencia', { foto: fid, serie: { n: 1, total: 3 } }], ['Dato grande', { foto: fid, serie: { n: 2, total: 3 } }]];
      let dia = 3;
      for (const [nombre, extra] of zona) for (const titular of lineas) {
        const t = tplDe(nombre), id = M.hs.anadir(DIA(dia++ % 27 + 1), { note: 'H16' });
        const datos = { plantilla: t.id, ...extra };
        if (t.campos.includes('titular')) datos.titular = titular; else datos.dato = '85 %';
        if (t.campos.includes('etiqueta')) datos.etiqueta = 'Una etiqueta';
        if (t.campos.includes('texto')) datos.texto = 'Un texto corto para ver cómo queda.';
        const out = await M.disenarHistoria(id, datos);
        ok(!out.error, `${nombre}: ${out.error}`);
        igual(out.state, 'diseñada', nombre + ': el estado');
        ok(!out.problems.some(p => p.tipo === 'zona segura' || p.bloquea), `${nombre} «${titular}»: ${json(out.problems)}`);
        const h = M.hs.lista().find(x => x.id === id), f = M.files[h.photos[0]];
        igual([f.w, f.h, f.design], [1440, 2560, true], nombre + ': la imagen');
        // de abajo arriba: etiqueta por debajo de su titular o su dato
        const ts = textosH(id), et = conTexto(id, 'Una etiqueta'), gr = datos.titular ? conTexto(id, titular) : conTexto(id, '85 %');
        if (et) ok(et.y > gr.y + gr.h - 1e-3, `${nombre}: la etiqueta va encima`);
        // el bloque acaba en su base
        const base = nombre === 'Secuencia' || nombre === 'Dato grande' ? 0.735 : 0.8, pie = Math.max(...ts.filter(e => !/^\d\d \/ /.test(e.txt) && e.txt !== 'URIBE' && e.txt !== 'U').map(e => e.y + e.h));
        cerca(pie, base, 2e-3, nombre + ': el pie del bloque');
      }
      // Foto a sangre: toda la página y sin nada más, sin ampliar
      const id = M.hs.anadir(DIA(28), {}), o = await M.disenarHistoria(id, { plantilla: tplDe('Foto a sangre').id, foto: fid });
      ok(!o.error && !o.problems.some(p => p.tipo === 'resolución'), json(o));
      igual(compH(id).els.map(e => [e.t, e.x, e.y, e.w, e.h, e.src]), [['foto', 0, 0, 1, 1, fid]], 'Foto a sangre');
      // Foto + texto: el velo de las portadas
      const id2 = M.hs.anadir(DIA(28), {}); await M.disenarHistoria(id2, { plantilla: tplDe('Foto + texto').id, foto: fid, titular: 'Velo' });
      igual(compH(id2).velo, { tipo: 'grad', color: '#16110e', op: 0.85, dir: 'abajo', alc: 0.55 }, 'el velo');
      // a más de 3 líneas pasa al titular medio y sigue en su sitio
      const id3 = M.hs.anadir(DIA(28), {}), largo = 'Un titular bastante más largo de lo normal que ya no cabe en tres líneas';
      await M.disenarHistoria(id3, { plantilla: tplDe('Texto Ink').id, titular: largo });
      igual(conTexto(id3, largo).size, 0.07, 'el titular medio');
      // sigue siendo editable: se abre con su composición, sin nada que aplicar, y la foto sigue en la bandeja (D-056)
      ok(M.board().tray.includes(fid), 'la foto salió de la bandeja');
      await M.hs.editar(id3);
      await hasta(() => ed() && ed().historia, 4000, 'el editor');
      ok(compDe(0).els.some(e => e.t === 'texto' && e.txt === largo), 'el editor no abre la composición');
      igual(M.libre.abierto() && M.libre.aplicando(), false, 'aplicando');
      M.libre.cerrar();
      // los campos que su plantilla no lleva se rechazan sin tocar nada
      const id4 = M.hs.anadir(DIA(28), {});
      const mal = await M.disenarHistoria(id4, { plantilla: tplDe('Foto a sangre').id, foto: fid, titular: 'No' });
      ok(/no lleva titular/.test(mal.error) && mal.state === 'por diseñar', json(mal));
      ok(/no existe/.test((await M.disenarHistoria(id4, { plantilla: 'otra', titular: 'x' })).error), 'una plantilla que no existe');
    } finally { await salir(); }
  });

  prueba('H17', 'La foto que no da los píxeles lo dice en problems; un hueco sin foto bloquea, y el texto que no cabe se devuelve (D-062, D-058)', async () => {
    await tablero([pub(1)]);
    const { salir } = await conPlantillas();
    try {
      const a = async (nombre, w, h) => (await M.addFiles([await foto(nombre, w, h)]))[0];
      const justa = await a('h17-1200.jpg', 1200, 2133), poca = await a('h17-800.jpg', 800, 1422), sobra = await a('h17-2000.jpg', 2000, 3556);
      const sangre = tplDe('Foto a sangre').id, d = (f) => M.disenarHistoria(M.hs.anadir(DIA(10), {}), { plantilla: sangre, foto: f });
      let o = await d(sobra);
      ok(!o.problems.some(p => p.tipo === 'resolución'), 'con píxeles de sobra avisa: ' + json(o.problems));
      o = await d(justa);
      ok(o.problems.some(p => p.tipo === 'resolución' && /se amplía/.test(p.texto) && !p.bloquea), 'de 1080 a 1440 se amplía y no lo dice: ' + json(o.problems));
      o = await d(poca);
      ok(o.problems.some(p => p.tipo === 'resolución' && /menos de 1080/.test(p.texto)), 'por debajo de 1080 no lo dice: ' + json(o.problems));
      // sin foto: diseñada, con su hueco, y no sale
      const id = M.hs.anadir(DIA(11), {});
      o = await M.disenarHistoria(id, { plantilla: tplDe('Foto + texto').id, titular: 'Sin foto' });
      ok(o.state === 'diseñada' && o.problems.some(p => p.tipo === 'hueco' && p.bloquea), json(o));
      // Secuencia: más de 20 palabras, o un texto que no cabe, se devuelve
      const sec = tplDe('Secuencia').id, largo = Array(40).fill('palabra').join(' ');
      o = await M.disenarHistoria(M.hs.anadir(DIA(12), {}), { plantilla: sec, foto: sobra, titular: 'Corto', texto: largo, serie: { n: 1, total: 2 } });
      ok(o.problems.some(p => /40 palabras/.test(p.texto)), 'las palabras: ' + json(o.problems));
      o = await M.disenarHistoria(M.hs.anadir(DIA(13), {}), { plantilla: sec, foto: sobra, titular: 'Un titular muy largo que ocupa muchísimas líneas en la parte baja de esta historia y se come la foto de arriba', texto: 'Corto', serie: { n: 1, total: 2 } });
      ok(o.problems.some(p => p.tipo === 'no cabe' && /no cabe/.test(p.texto)), 'lo que no cabe: ' + json(o.problems));
      // Secuencia necesita su serie; una serie mal hecha no entra
      ok(/necesita serie/.test((await M.disenarHistoria(M.hs.anadir(DIA(14), {}), { plantilla: sec, titular: 'x' })).error), 'sin serie');
      ok(/serie no válida/.test((await M.disenarHistoria(M.hs.anadir(DIA(14), {}), { plantilla: sec, titular: 'x', serie: { n: 4, total: 3 } })).error), 'serie mal hecha');
    } finally { await salir(); }
  });

  prueba('H18', 'disenarHistoria: una diseñada solo con replace, una programada o cancelada nunca, y una foto de un post posterior no entra (D-062, D-056, D-059)', async () => {
    await tablero([pub(1, 'Foto', 20)]);
    await poner('r1', [await foto('h18-post.jpg')]);
    const { salir } = await conPlantillas();
    try {
      const ink = tplDe('Texto Ink').id, sangre = tplDe('Foto a sangre').id, id = M.hs.anadir(DIA(10), {});
      let o = await M.disenarHistoria(id, { plantilla: ink, titular: 'Primera' });
      ok(!o.error, json(o));
      const img = M.hs.lista().find(x => x.id === id).photos[0];
      o = await M.disenarHistoria(id, { plantilla: ink, titular: 'Segunda' });
      ok(/replace/.test(o.error) && o.state === 'diseñada', json(o));
      ok(conTexto(id, 'Primera') && M.hs.lista().find(x => x.id === id).photos[0] === img, 'la pisó sin replace');
      o = await M.disenarHistoria(id, { plantilla: ink, titular: 'Segunda' }, { replace: true });
      ok(!o.error && conTexto(id, 'Segunda'), json(o));
      const img2 = M.hs.lista().find(x => x.id === id).photos[0];
      ok(img2 !== img, 'la imagen no cambió con replace');
      ok(!M._in.refsOf(M.board()).has(img), 'la imagen vieja sigue en la historia');
      // la foto vieja de una sustituida vuelve a la bandeja
      const u = (await M.addFiles([await foto('h18-a.jpg', 1800, 3200)]))[0];
      const v = (await M.addFiles([await foto('h18-b.jpg', 1800, 3200)]))[0];
      const id2 = M.hs.anadir(DIA(11), {});
      await M.disenarHistoria(id2, { plantilla: sangre, foto: u });
      await M.disenarHistoria(id2, { plantilla: sangre, foto: v }, { replace: true });
      ok(M.board().tray.includes(u) && M.board().tray.includes(v), 'las fotos siguen en la bandeja');
      // programada: nunca, ni con replace
      M.marcarHistoriasProgramadas([{ id, zernioId: 'z-h18' }]);
      o = await M.disenarHistoria(id, { plantilla: ink, titular: 'Tercera' }, { replace: true });
      ok(/programada/.test(o.error) && o.state === 'programada', json(o));
      ok(conTexto(id, 'Segunda') && M.hs.lista().find(x => x.id === id).photos[0] === img2, 'tocó una programada');
      // cancelada: tampoco
      M.hs.cancelar(id2);
      o = await M.disenarHistoria(id2, { plantilla: ink, titular: 'x' }, { replace: true });
      ok(/cancelada/.test(o.error), json(o));
      // no adelanta: la foto de un post posterior no entra y la historia sigue por diseñar
      const id3 = M.hs.anadir(DIA(12), {}), fpost = slot('r1').photos[0];
      o = await M.disenarHistoria(id3, { plantilla: sangre, foto: fpost });
      ok(o.error && /después/.test(o.error) && o.state === 'por diseñar', json(o));
      igual(M.hs.lista().find(x => x.id === id3).photos, [], 'las fotos de la historia');
      // después de su post sí: ese es el material de una historia
      const id4 = M.hs.anadir(DIA(25), {});
      o = await M.disenarHistoria(id4, { plantilla: sangre, foto: fpost });
      ok(!o.error && !o.problems.some(p => p.tipo === 'adelanto'), json(o));
      // ⌘Z deshace el diseño: un paso
      await M.flush();
      M._test.undo();
      await hasta(() => !(M.hs.lista().find(x => x.id === id4).photos || []).length, 3000, 'que ⌘Z deshaga el diseño');
    } finally { await salir(); }
  });

  prueba('H19', 'Una serie de 3: numeración 01 / 03, flecha en 1/3 y 2/3 y «Send us a DM» en 3/3, en Secuencia y en Dato grande (D-063)', async () => {
    await tablero([pub(1)]);
    const { salir } = await conPlantillas();
    try {
      const fid = (await M.addFiles([await foto('h19.jpg', 2000, 3000)]))[0];
      const sec = tplDe('Secuencia').id, ids = [];
      for (const n of [1, 2, 3]) {
        const id = M.hs.anadir(DIA(10 + n), {}), o = await M.disenarHistoria(id, { plantilla: sec, foto: fid, titular: 'Paso ' + n, texto: 'Un texto corto.', serie: { n, total: 3 } });
        ok(!o.error && !o.problems.some(p => p.bloquea || p.tipo === 'zona segura' || p.tipo === 'no cabe'), `${n}/3: ${json(o)}`);
        ids.push(id);
      }
      const formas = id => compH(id).els.filter(e => e.t === 'forma').map(e => e.forma);
      igual(formas(ids[0]), ['elipse', 'flecha'], '1/3');
      igual(formas(ids[1]), ['elipse', 'flecha'], '2/3');
      igual(formas(ids[2]), [], '3/3');
      ok(!conTexto(ids[0], 'Send us a DM') && !conTexto(ids[1], 'Send us a DM'), '«Send us a DM» antes de la última');
      const dm = conTexto(ids[2], 'Send us a DM');
      ok(dm && dm.al === 'der' && dm.may && dm.color === '#d07152', 'en 3/3: ' + json(dm));
      igual([1, 2, 3].map((n, i) => !!conTexto(ids[i], `0${n} / 03`)), [true, true, true], 'la numeración');
      const num = conTexto(ids[0], '01 / 03');
      igual([num.x, num.color, num.peso, num.size], [0.074, '#9a8f84', 700, 0.024], 'la numeración, en etiqueta');
      // el círculo: diámetro 0.082·W, redondo de verdad, borde en 0.926, centrado en 0.785, con la flecha dentro
      const [ci, fl] = compH(ids[0]).els.filter(e => e.t === 'forma');
      cerca(ci.x + ci.w, 0.926, 2e-4, 'el borde del círculo');
      cerca(ci.w * 1440, ci.h * 2560, 0.5, 'el círculo no es redondo');
      cerca(ci.y + ci.h / 2, 0.785, 2e-4, 'el centro del círculo');
      igual([ci.color, fl.color, fl.puntas, !!ci.g && ci.g === fl.g], ['#b2503a', '#f4efe8', 'der', true], 'colores y grupo');
      ok(fl.x > ci.x && fl.x + fl.w < ci.x + ci.w && fl.y > ci.y && fl.y + fl.h < ci.y + ci.h, 'la flecha se sale del círculo');
      // Secuencia: foto arriba y separación 0.026·W bajo el titular
      igual(compH(ids[0]).els[0].h, 0.5, 'la foto');
      const ti = conTexto(ids[0], 'Paso 1'), tx = conTexto(ids[0], 'Un texto corto.');
      cerca(tx.y - (ti.y + ti.h), 0.026 * 1440 / 2560, 3e-4, 'la separación');
      igual([ti.size, ti.color, tx.color], [0.07, '#f4efe8', '#c4b8ac'], 'titular medio y texto');
      // Dato grande: con serie la misma fila, con su numeración; sin serie, ninguna fila
      const dg = tplDe('Dato grande').id, a = M.hs.anadir(DIA(20), {}), b = M.hs.anadir(DIA(21), {}), c = M.hs.anadir(DIA(22), {});
      await M.disenarHistoria(a, { plantilla: dg, foto: fid, dato: '85 %', etiqueta: 'De las reservas', texto: 'Un texto.', serie: { n: 1, total: 2 } });
      await M.disenarHistoria(b, { plantilla: dg, foto: fid, dato: '85 %', etiqueta: 'De las reservas', texto: 'Un texto.', serie: { n: 2, total: 2 } });
      await M.disenarHistoria(c, { plantilla: dg, foto: fid, dato: '85 %', etiqueta: 'De las reservas', texto: 'Un texto.' });
      igual(conTexto(a, '01 / 02').color, '#6e635a', 'la numeración de Dato grande');
      igual([formas(a), formas(b), !!conTexto(b, 'Send us a DM'), formas(c), textosH(c).some(e => / \/ /.test(e.txt)), !!conTexto(c, 'Send us a DM')], [['elipse', 'flecha'], [], true, [], false, false], 'la fila');
      const da = conTexto(a, '85 %'), et = conTexto(a, 'De las reservas'), tt = conTexto(a, 'Un texto.');
      ok(da.y + da.h <= et.y && et.y + et.h <= tt.y, 'el orden: dato, etiqueta, texto');
      cerca(et.y - (da.y + da.h), 0.03 * 1440 / 2560, 3e-4, 'la separación bajo el dato');
      igual([da.size, da.lh, da.ls, da.peso, da.color, et.color, tt.color], [0.185, 0.9, -0.04, 800, '#16110e', '#6e635a', '#4a4038'], 'los estilos');
      // la serie en otra plantilla no entra
      ok(/no lleva serie/.test((await M.disenarHistoria(M.hs.anadir(DIA(23), {}), { plantilla: tplDe('Texto Ink').id, titular: 'x', serie: { n: 1, total: 2 } })).error), 'serie en Texto Ink');
    } finally { await salir(); }
  });

  // ---------- la ventana de una historia, su nota y «Vista cliente» (D-064 a D-066) ----------
  const viva = id => M.hs.lista().find(h => h.id === id);
  const conFichero = (id, fid) => { viva(id).photos = [fid]; M._in.changed(); };
  const abrirH = async id => { q(`.hv-card[data-h="${id}"]`).click(); await hasta(() => dialogo() && dialogo().dataset.dlg === 'historia' && q('.detail .hv-story'), 2000, 'la ventana de la historia'); };
  const cmd = key => { const e = new W.KeyboardEvent('keydown', { key, metaKey: true, bubbles: true, cancelable: true }); D.body.dispatchEvent(e); return e; };
  const flecha = d => q(`.detail [data-hv="nav"][data-d="${d}"]`);
  const fijarCampo = (c, v) => { const t = q(`.detail [data-hv-c="${c}"]`); t.value = v; t.dispatchEvent(new W.Event('change', { bubbles: true })); };
  prueba('H20', 'La ventana de una historia: arriba estado y publicación, la imagen 9:16 entera con el archivo original, día y hora, y debajo solo Cancelar y la papelera, sin scroll (D-065)', async () => {
    await tablero([pub(1, 'Foto', 5), pub(2, 'Foto', 20)]);
    await hasta(() => M.hs && M.libre, 4000, 'historias.js y libre.js');
    M.hs.ver(true);
    const fid = (await M.addFiles([await foto('h20.jpg', 1440, 2560)]))[0], id = M.hs.anadir(DIA(10), { note: 'Guion H20' });
    conFichero(id, fid);
    await abrirH(id);
    const top = s => q('.detail ' + s).getBoundingClientRect().top;
    ok(top('.hv-e') < top('[data-hv-c="post"]') && top('[data-hv-c="post"]') < top('.hv-big') && top('.hv-big') < top('[data-hv-c="hora"]') && top('[data-hv-c="hora"]') < top('[data-hv="cancelar"]'), 'el orden vertical');
    const card = q('.detail .card'), r = q('.detail .hv-big').getBoundingClientRect();
    ok(card.scrollHeight <= card.clientHeight && card.scrollWidth <= card.clientWidth, 'la ventana se desplaza');
    cerca(r.width / r.height, 9 / 16, 0.01, 'la imagen no es 9:16');
    ok(r.bottom <= card.getBoundingClientRect().bottom && r.height > 200, 'la imagen no cabe o sale pequeña');
    igual(W.getComputedStyle(q('.detail .hv-big img')).objectFit, 'contain', 'la imagen se recorta');
    await hasta(() => q('.detail .hv-big img').src !== M.files[fid].thumbUrl && q('.detail .hv-big img').naturalWidth === 1440, 4000, 'el archivo original');
    ok(!q('.detail [data-hv-c="nota"]') && !q('.detail [data-hv="editar"]') && !q('.detail [data-hv="duplicar"]'), 'siguen la nota o los botones de editar y duplicar');
    igual(qa('.detail .hv-acc button').map(b => b.dataset.hv), ['cancelar', 'borrar'], 'lo de abajo');
    // la hora, sin perder el campo en uso
    const hora = q('.detail [data-hv-c="hora"]'); hora.focus(); fijarCampo('hora', '18:30');
    horaH(id, '18:30');
    ok(q('.detail [data-hv-c="hora"]') === hora && (D.activeElement === hora || !!(M.controles && M.controles.gemelo(hora) && M.controles.gemelo(hora).contains(D.activeElement))), 'cambiar la hora rehízo el campo en uso');   // desde la 4.04 el foco está en el campo de la mesa que la dibuja (D-136)
    q('.detail [data-hv="cancelar"]').focus(); await espera(20);
    // Zernio: sin papelera; lo que cambió aquí se dice
    viva(id).zernio = { id: 'z', date: viva(id).date, file: fid }; M._in.changed();
    igual(qa('.detail .hv-acc button').map(b => b.dataset.hv), ['cancelar'], 'en Zernio');
    fijarCampo('hora', '18:40');
    await hasta(() => /falta actualizar Zernio/.test(q('.detail .hv-e').textContent), 2000, '«falta actualizar Zernio»');
    delete viva(id).zernio; M._in.changed();
    // cancelada: «Reactivar» sustituye a «Cancelar» y no se tocan día ni hora
    await pulsar('.detail [data-hv="cancelar"]');
    igual(qa('.detail .hv-acc button').map(b => b.dataset.hv), ['reactivar', 'borrar'], 'cancelada');
    ok(q('.detail [data-hv-c="dia"]').disabled && q('.detail [data-hv-c="hora"]').disabled, 'día y hora siguen editables');
    await pulsar('.detail [data-hv="reactivar"]');
    ok(!viva(id).cancelada && !q('.detail [data-hv-c="hora"]').disabled, 'no se reactivó');
    await pulsar('.detail [data-hv="borrar"]');
    ok(!viva(id) && dialogo() === null, 'la papelera no la borró');
    // no adelantar: su aviso sigue
    const f2 = (await M.addFiles([await foto('h20b.jpg')]))[0], k = M.hs.anadir(DIA(10), { time: '12:00' });
    await historiaConFoto(k, f2);
    M._test.place('r2', f2);
    await abrirH(k);
    ok(/antes de que salga en el feed/.test(q('.detail .hv-mal').textContent), 'el aviso de adelanto');
    const c2 = q('.detail .card'); ok(c2.scrollHeight <= c2.clientHeight, 'con el aviso, la ventana se desplaza');
    M._in.closeDetail();
    M.hs.ver(false);
  });

  prueba('H21', '⌘E abre el editor y ⌘D duplica y abre la copia, solo con la historia abierta; en una cancelada ⌘E no hace nada (D-065)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.hs && M.libre, 4000, 'historias.js y libre.js');
    M.hs.ver(true);
    const id = M.hs.anadir(DIA(10), { time: '12:00', note: 'H21' });
    // sin la ventana abierta: como si nada
    const n0 = cmd('d');
    ok(!n0.defaultPrevented && M.hs.lista().length === 1, '⌘D actuó sin la historia abierta');
    ok(!cmd('e').defaultPrevented, '⌘E actuó sin la historia abierta');
    await abrirH(id);
    const ev = cmd('d');
    ok(ev.defaultPrevented, '⌘D no anula el marcador');
    igual(M.hs.lista().length, 2, 'historias tras ⌘D');
    const copia = M.hs.lista().find(h => h.id !== id).id;
    igual(q('.detail [data-hv-c="hora"]').value, '12:01', 'la ventana no abrió la copia');
    const sinRepetir = new W.KeyboardEvent('keydown', { key: 'd', metaKey: true, repeat: true, bubbles: true, cancelable: true }); D.body.dispatchEvent(sinRepetir);
    igual(M.hs.lista().length, 2, 'mantener ⌘D sigue duplicando');
    ok(cmd('e').defaultPrevented, '⌘E no se anula');
    await hasta(() => ed() && ed().el && ed().el.isConnected, 4000, 'el editor abierto');
    igual(ed().slotId, copia, 'el editor abrió otra historia');
    ok(dialogo() === null, 'la ventana sigue abierta debajo');
    // en el editor, su ⌘D de siempre: no crea historias
    cmd('d'); igual(M.hs.lista().length, 2, '⌘D en el editor duplicó la historia');
    M.libre.cerrar();
    await hasta(() => !ed(), 2000, 'cerrar el editor');
    // cerrada con ×, ni ⌘D ni ⌘E
    await abrirH(id);
    q('.detail .x').click();
    ok(!cmd('d').defaultPrevented && M.hs.lista().length === 2, '⌘D actuó con la ventana cerrada');
    // cancelada: ⌘E no hace nada, ⌘D sí, y la copia empieza libre
    M.hs.cancelar(id);
    await abrirH(id);
    ok(cmd('e').defaultPrevented, '⌘E en una cancelada abre lo del navegador');
    await espera(50);
    ok(!ed() && dialogo() && dialogo().dataset.dlg === 'historia', '⌘E abrió una cancelada');
    M._in.closeDetail();
    M.hs.ver(false);
  });

  prueba('H22', 'Las flechas recorren todo el mes por fecha y hora: saltan días vacíos y canceladas, se desactivan en los extremos y siguen a la historia si cambia (D-080, D-065)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.hs, 4000, 'historias.js');
    M.hs.ver(true);
    const a = M.hs.anadir(DIA(10), { time: '10:00' }), b = M.hs.anadir(DIA(10), { time: '11:00' }), x = M.hs.anadir(DIA(10), { time: '10:30' }), c = M.hs.anadir(DIA(14), { time: '09:00' }), d = M.hs.anadir(DIA(14), { time: '08:00' }), e = M.hs.anadir(DIA(20), { time: '12:00' });
    M.hs.cancelar(x);
    const rotulo = () => q('.detail .hv-dn').textContent, hora = () => q('.detail [data-hv-c="hora"]').value;
    await abrirH(a);
    igual(rotulo(), 'Mar 10 nov · 1 de 2', 'el rótulo');
    ok(flecha(-1).disabled && !flecha(1).disabled, 'la primera del mes');
    flecha(1).click(); await espera(20); igual(hora(), '11:00', 'salta la cancelada'); igual(rotulo(), 'Mar 10 nov · 2 de 2', 'dentro del día');
    ok(!flecha(1).disabled, 'la última del día se para');
    flecha(1).click(); await espera(20); igual(hora(), '08:00', 'cruza por hora y salta los días vacíos'); igual(rotulo(), 'Sáb 14 nov · 1 de 2', 'el día siguiente');
    flecha(1).click(); await espera(20); igual(hora(), '09:00', 'en su día');
    flecha(1).click(); await espera(20); igual(rotulo(), 'Vie 20 nov · 1 de 1', 'el último día');
    ok(!flecha(-1).disabled && flecha(1).disabled, 'la última del mes');
    flecha(-1).click(); await espera(20); igual(rotulo(), 'Sáb 14 nov · 2 de 2', 'volver cruza a la última del día anterior');
    flecha(-1).click(); await espera(20); flecha(-1).click(); await espera(20); igual(rotulo(), 'Mar 10 nov · 2 de 2', 'volver al primer día');
    // la abierta cambia de día: el rótulo y el recorrido la siguen
    fijarCampo('dia', DIA(20));
    await hasta(() => /Vie 20 nov/.test(rotulo()), 2000, 'el rótulo de su día nuevo');
    igual(M._in.localDay(viva(b).date), DIA(20), 'el día');
    M._in.closeDetail();
    // una cancelada: sin flechas, y lo dice
    await abrirH(x);
    ok(!flecha(1) && !flecha(-1), 'una cancelada lleva flechas');
    igual(rotulo(), 'Mar 10 nov · cancelada', 'el rótulo de una cancelada');
    M._in.closeDetail();
    // una sola en el mes: sin flechas
    [a, b, c, d].forEach(i => M.hs.cancelar(i));
    await abrirH(e);
    ok(!flecha(1) && !flecha(-1), 'con una sola lleva flechas');
    igual(rotulo(), 'Vie 20 nov · 1 de 1', 'el rótulo de una sola');
    M._in.closeDetail();
    M.hs.ver(false);
  });
  prueba('H23', 'La nota se edita en la cabecera del editor, sin «Aplicar» y sin cambios por aplicar; un paso de ⌘Z; la tarjeta sin diseño la enseña (D-066)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.hs && M.libre, 4000, 'historias.js y libre.js');
    M.hs.ver(true);
    const id = M.hs.anadir(DIA(10), { note: 'Antes' });
    await M.flush();
    await abrirEditor(id);
    const t = ed().el.querySelector('textarea.lb-guion');
    igual(t.value, 'Antes', 'la nota en la cabecera');
    t.value = 'Después'; t.dispatchEvent(new W.Event('change', { bubbles: true }));
    igual(hDe(id).note, 'Después', 'la nota al salir del campo');
    igual(ed().el.querySelector('.lb-state').textContent, 'Sin cambios', 'la nota pide «Aplicar»');
    t.value = 'Sin salir del campo';
    M.libre.cerrar();
    await hasta(() => !ed(), 2000, 'cerrar el editor');
    igual(hDe(id).note, 'Sin salir del campo', 'al cerrar el editor se pierde la nota');
    igual(q(`.hv-card[data-h="${id}"] .hv-img p`).textContent, 'Sin salir del campo', 'la tarjeta');
    q('#mesa').focus && D.body.focus();
    cmd('z');
    await hasta(() => hDe(id) && hDe(id).note === 'Antes', 2000, '⌘Z devuelve la nota de antes del editor');
    M.hs.ver(false);
    // el editor de una publicación no lleva nota
    await abrirEditor('r1');
    ok(!ed().el.querySelector('textarea.lb-guion') && ed().el.querySelector('.lb-ttl h3'), 'la cabecera de una publicación cambió');   // solo su nombre (D-140)
    M.libre.cerrar();
  });

  prueba('H24', '«Vista cliente»: conmutador y solo las diseñadas no canceladas, de solo lectura, en grande con flechas, fecha y hora; sin nada de la mesa (D-064)', async () => {
    await tablero([pub(1, 'Foto', 5), pub(2, 'Foto', 20)]);
    await hasta(() => M.hs, 4000, 'historias.js');
    const fid = (await M.addFiles([await foto('h24.jpg', 1440, 2560)]))[0];
    const a = M.hs.anadir(DIA(10), { time: '10:00', slotId: 'r2' }), z = M.hs.anadir(DIA(10), { time: '11:00' }), sin = M.hs.anadir(DIA(10), { time: '12:00', note: 'Privado' }), can = M.hs.anadir(DIA(12), { time: '12:00' }), sola = M.hs.anadir(DIA(14), { time: '09:00' });
    [a, z, can, sola].forEach(i => { viva(i).photos = [fid]; });
    viva(z).zernio = { id: 'z', date: viva(z).date, file: fid };
    M.hs.cancelar(can);
    M.hs.ver(true);
    const cliente = () => q('.clientToggle').click();
    cliente();
    ok(q('.hvsw').offsetParent !== null && q('.hv').offsetParent !== null && q('.feed').offsetParent === null, 'no se ven las historias');
    igual(q('.hvsw [data-v="1"] i').textContent, '3', 'el contador');
    igual(qa('.hv-card[data-h]').map(c => c.dataset.h).sort(), [a, z, sola].sort(), 'las tarjetas');
    igual(qa('.hv-rail').map(r => r.dataset.day), [DIA(10), DIA(14)], 'los carriles');
    ok(!qa('.hv .hv-add, .hv .hv-est, .hv .hv-lk, .hv .hv-post, .hv .hv-canc').length && !/Privado|apoya/.test(q('.hv').textContent), 'se ve algo de la mesa');
    igual(q(`.hv-card[data-h="${a}"] .hv-pie b`).textContent, '10:00', 'la hora');
    // sin arrastre
    const c0 = q(`.hv-card[data-h="${a}"]`), r0 = c0.getBoundingClientRect(), pe = (t, el, x, y) => el.dispatchEvent(new W.PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 9, button: 0 }));
    pe('pointerdown', c0, r0.left + 5, r0.top + 5); pe('pointermove', q('.hv'), r0.left + 60, r0.top + 60); ok(!q('.hv-ghost'), 'la tarjeta se arrastra'); pe('pointerup', q('.hv'), r0.left + 60, r0.top + 60);
    // abierta: imagen, flechas, fecha y hora, nada más
    await abrirH(a);
    ok(q('.detail .hv-big img') && /10 nov 10:00/.test(q('.detail .hv-cf').textContent), 'la imagen o su fecha');
    ok(!qa('.detail input, .detail select, .detail .hv-acc, .detail .hv-e, .detail .hv-mal').length, 'la ventana enseña algo de la mesa');
    ok(flecha(-1).disabled && !flecha(1).disabled, 'las flechas');
    const card = q('.detail .card'); ok(card.scrollHeight <= card.clientHeight, 'la ventana se desplaza');
    const n = M.hs.lista().length;
    ok(!cmd('d').defaultPrevented && M.hs.lista().length === n, '⌘D actúa');
    ok(!cmd('e').defaultPrevented && !(M.libre && ed()), '⌘E actúa');
    flecha(1).click(); await espera(20);
    ok(/10 nov 11:00/.test(q('.detail .hv-cf').textContent), 'la siguiente salta a la que no está diseñada');
    igual(q('.detail .hv-dn').textContent, 'Mar 10 nov · 2 de 2', 'el día cuenta solo las que ve');
    // todo el mes, también aquí, y con ← → (D-080)
    flecha(1).click(); await espera(20);
    ok(/14 nov/.test(q('.detail .hv-cf').textContent) && flecha(1).disabled, 'cruza a la última que ve');
    ok(!q('.detail .hv-post, .detail select'), 'sale la publicación');
    tecla('ArrowLeft'); await espera(20);
    ok(/10 nov 11:00/.test(q('.detail .hv-cf').textContent), '← no vuelve');
    M._in.closeDetail();
    // Feed y vuelta, y al salir todo sigue
    q('.hvsw [data-v="0"]').click();
    ok(q('.feed').offsetParent !== null && q('.hv').offsetParent === null, 'el conmutador no vuelve al feed');
    q('.hvsw [data-v="1"]').click();
    cliente();
    ok(q('.hv-add') && q('.hv-est') && q(`.hv-card[data-h="${sin}"]`) && q(`.hv-canc .hv-card[data-h="${can}"]`), 'al salir de «Vista cliente» no vuelve la vista normal');
    igual(q('.hvsw [data-v="1"] i').textContent, '4', 'el contador al salir');
    M.hs.ver(false);
  });

  // ---------- la portada de un hueco (D-049) ----------
  const portada = k => q(`.cell.filler[data-filler="${k}"] img.hfoto`);
  // la imagen del feed: px(x, y) -> [r, g, b]
  async function pixelesDe(blob) {
    const bm = await W.createImageBitmap(blob), c = D.createElement('canvas'); c.width = bm.width; c.height = bm.height;
    const x = c.getContext('2d'); x.drawImage(bm, 0, 0);
    return (a, b) => [...x.getImageData(a, b, 1, 1).data].slice(0, 3);
  }
  const negro = p => p.every(v => v < 24);


  prueba('H25', 'Una foto soltada en una historia con imagen: 1 Sustituir, 2 Añadir (tecla o clic), Esc nada; sin imagen no pregunta; siguen D-056 y Zernio (D-078)', async () => {
    await tablero([pub(1, 'Foto', 20)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    const [fa, fb, fc, fd] = await M.addFiles([await foto('h25a.jpg'), await foto('h25b.jpg'), await foto('h25c.jpg'), await foto('h25d.jpg')]);
    const [post] = await poner('r1', [await foto('h25p.jpg')]);
    const id = M.hs.anadir(DIA(10), { time: '12:00' });
    M.hs.ver(true);
    const pregunta = () => hasta(() => dialogo() && dialogo().dataset.dlg === 'addmode', 2000, 'la pregunta');
    const src = () => compDe(0).els.filter(e => e.t === 'foto').map(e => e.src);
    const n0 = M.board().historias.length;
    // sin imagen no pregunta
    M.hs.soltar(id, fa);
    await hasta(() => ed() && ed().el && compDe(0).els.some(e => e.src === fa), 4000, 'la foto en una historia sin imagen');
    ok(!dialogo(), 'preguntó sin imagen');
    await aplicarEditor();
    // Esc: nada cambia y el editor no se abre
    const antes = json(hDe(id));
    M.hs.soltar(id, fb);
    await pregunta();
    ok(/Sustituir/.test(dialogo().textContent) && /Añadir/.test(dialogo().textContent), 'no ofrece las dos');
    ok(!M.libre.abierto(), 'el editor se abrió antes de contestar');
    tecla('Escape');
    await espera(50);
    ok(!dialogo() && !M.libre.abierto(), 'Esc dejó algo abierto');
    igual(json(hDe(id)), antes, 'Esc cambió la historia');
    // 1: sustituye
    M.hs.soltar(id, fb);
    await pregunta();
    tecla('1');
    await hasta(() => ed() && ed().el && src().includes(fb), 4000, 'la nueva foto');
    igual(src(), [fb], 'al sustituir');
    await aplicarEditor();
    // 2: añade en esa misma historia
    M.hs.soltar(id, fc);
    await pregunta();
    tecla('2');
    await hasta(() => ed() && ed().el && src().includes(fc), 4000, 'la foto añadida');
    igual(src().sort(), [fb, fc].sort(), 'al añadir');
    await aplicarEditor();
    igual(M.board().historias.length, n0, 'creó otra historia');
    // también con un clic
    M.hs.soltar(id, fd);
    await pregunta();
    q('.detail [data-act="addmode"][data-m="add"]').click();
    await hasta(() => ed() && ed().el && src().includes(fd), 4000, 'con un clic');
    igual(src().length, 3, 'con un clic');
    M.libre.cerrar(); await espera(50);
    // el aviso de adelanto sigue, después de la pregunta
    M.hs.soltar(id, post);
    await pregunta();
    tecla('1');
    await hasta(preguntaEditor, 4000, 'el aviso de no adelantar');
    ed().ask.querySelector('[data-ask="seguir"]').click();
    await espera(100);
    ok(!src().includes(post), 'con «Cancelar» entró la foto');
    M.libre.cerrar(); await espera(50);
    // programada: sustituir la marca como pendiente de Zernio
    viva(id).zernio = { id: 'z', date: viva(id).date, file: viva(id).photos[0] };
    M.hs.soltar(id, fa);
    await pregunta();
    tecla('1');
    await hasta(() => ed() && ed().el && src().includes(fa), 4000, 'en una programada');
    await aplicarEditor();
    ok(M.historias().find(h => h.id === id).cambios.includes('imagen'), 'no falta actualizar Zernio');
    // cancelada: no pregunta, lo dice
    const can = M.hs.anadir(DIA(11), { time: '12:00' });
    viva(can).photos = [fa];
    M.hs.cancelar(can);
    M.hs.soltar(can, fb);
    await espera(50);
    ok(!dialogo() && !M.libre.abierto(), 'una cancelada preguntó o se abrió');
    M.hs.ver(false);
  });

  prueba('H26', 'En el editor de una historia: qué sustituye con varias fotos, «Añadir» a un hueco libre o suelta, sin pregunta en un hueco libre elegido; Esc no cambia nada (D-078, D-050)', async () => {
    await tablero([pub(1, 'Foto', 20)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    const [fa, fb, fc, fd, fh] = await M.addFiles([await foto('h26a.jpg'), await foto('h26b.jpg'), await foto('h26c.jpg'), await foto('h26d.jpg'), await foto('h26h.jpg', 1500, 1000)]);
    const id = M.hs.anadir(DIA(10), { time: '12:00' });
    await abrirEditor(id);
    const src = () => compDe(0).els.filter(e => e.t === 'foto').map(e => e.src);
    const pregunta = () => hasta(() => ed().ask && /ya tiene imagen/.test(ed().ask.textContent), 2000, 'la pregunta');
    // sin foto: entra sin preguntar
    accion('tr-add', { f: fa });
    await hasta(() => src().includes(fa), 2000, 'la primera');
    ok(!ed().ask, 'preguntó sin foto');
    // con foto: Esc no cambia nada
    const c0 = json(compDe(0));
    accion('tr-add', { f: fb });
    await pregunta();
    tecla('Escape');
    await espera(50);
    igual(json(compDe(0)), c0, 'Esc cambió la página');
    ok(!ed().ask, 'Esc no cerró');
    // 2 sin huecos: un elemento nuevo
    accion('tr-add', { f: fb });
    await pregunta();
    tecla('2');
    await hasta(() => src().includes(fb), 2000, 'la añadida');
    igual(src().length, 2, 'al añadir');
    const [ea, eb] = compDe(0).els.filter(e => e.t === 'foto');
    Object.assign(ea, { w: 0.2, h: 0.2, x: 0.05, y: 0.05 }); Object.assign(eb, { w: 0.8, h: 0.5, x: 0.1, y: 0.4 });
    // 1 sin nada elegido: la de mayor superficie; la otra y su sitio no cambian
    const a0 = json(ea), caja = [eb.x, eb.y, eb.w, eb.h];
    ed().sel = null; ed().mas = [];
    accion('tr-add', { f: fc });
    await pregunta();
    tecla('1');
    await hasta(() => src().includes(fc), 2000, 'la sustituta');
    ok(!src().includes(fb), 'no sustituyó la mayor');
    igual(json(compDe(0).els.find(e => e.id === ea.id)), a0, 'la otra cambió');
    const nueva = compDe(0).els.find(e => e.src === fc);
    igual([nueva.x, nueva.y, nueva.w, nueva.h], caja, 'su recuadro');
    ok(ed().vuelven.has(fb), 'la anterior no vuelve a la bandeja');
    // 1 con una elegida: esa; un paso de ⌘Z lo deshace
    elegir(compDe(0).els.find(e => e.src === fa));
    accion('tr-add', { f: fd });
    await pregunta();
    tecla('1');
    await hasta(() => src().includes(fd), 2000, 'la elegida');
    ok(!src().includes(fa) && src().includes(fc), 'no sustituyó la elegida');
    tecla('z', { meta: true, code: 'KeyZ' });
    await hasta(() => src().includes(fa) && !src().includes(fd), 2000, '⌘Z');
    // distinta orientación: la pregunta de D-050; con Esc nada cambia
    elegir(compDe(0).els.find(e => e.src === fa));
    const c1 = json(compDe(0));
    accion('tr-add', { f: fh });
    await pregunta();
    tecla('1');
    await hasta(() => ed().ask && /Esta foto es/.test(ed().ask.textContent), 2000, 'la pregunta de encaje');
    tecla('Escape');
    await espera(50);
    igual(json(compDe(0)), c1, 'Esc en la pregunta de encaje');
    M.libre.cerrar(); await espera(50);
    // con huecos: «Añadir» va a un hueco libre; uno libre elegido no pregunta; «Sustituir» en un hueco lleno sigue D-050
    const id2 = M.hs.anadir(DIA(12), { time: '12:00' });
    await abrirEditor(id2);
    accion('tr-add', { f: fa });
    await hasta(() => src().includes(fa), 2000, 'la primera');
    compDe(0).els.push(huecoEl('h1', 0.1, 0.1, 0.3, 0.4), huecoEl('h2', 0.5, 0.1, 0.3, 0.4));
    ed().sel = null;
    accion('tr-add', { f: fb });
    await pregunta();
    tecla('2');
    await hasta(() => src().includes(fb), 2000, 'al hueco libre');
    ok(compDe(0).els.find(e => e.src === fb).hueco, 'no fue a un hueco');
    elegir(compDe(0).els.find(e => e.id === 'h2'));
    accion('tr-add', { f: fc });
    await hasta(() => src().includes(fc), 2000, 'al hueco libre elegido');
    ok(!ed().ask, 'preguntó con un hueco libre elegido');
    // todos llenos y una foto más: «Añadir» la pone suelta, no se queda fuera
    ed().sel = null;
    accion('tr-add', { f: fd });
    await pregunta();
    tecla('2');
    await hasta(() => src().includes(fd), 2000, 'suelta');
    ok(!compDe(0).els.find(e => e.src === fd).hueco, 'no es suelta');
    M.libre.cerrar(); await espera(50);
  });


  prueba('H27', 'Las publicaciones en la vista: su tipo sin abrirlas; un clic las abre en grande sin «Editar», sin cambiar nada y fuera del recorrido de las historias (D-079)', async () => {
    await tablero([pub(1, 'Foto', 10), pub(2, 'Carrusel', 10), pub(3, 'Reel', 10), pub(4, 'Foto', 12)]);
    await hasta(() => M.hs, 4000, 'historias.js');
    await poner('r1', [await foto('h27a.jpg')]);
    await poner('r2', [await foto('h27b.jpg'), await foto('h27c.jpg')]);
    await poner('r3', [await foto('h27d.jpg', 1080, 1920)]);
    await poner('r4', [await foto('h27e.jpg'), await foto('h27f.jpg')]);
    const [libre] = await M.addFiles([await foto('h27g.jpg')]);
    const a = M.hs.anadir(DIA(10), { time: '10:00' }), b = M.hs.anadir(DIA(10), { time: '11:00' });
    M.hs.ver(true);
    const post = id => q(`.hv-post[data-slot="${id}"]`);
    for (const [id, t] of [['r1', 'Foto'], ['r2', 'Carrusel'], ['r3', 'Reel'], ['r4', 'Carrusel']]) {
      ok(post(id).querySelector('.hv-pt svg') && post(id).querySelector('.hv-pt').offsetWidth > 0, `sin indicativo en ${id}`);
      ok(post(id).title.startsWith(t), `${id} no dice ${t}: ${post(id).title}`);
    }
    igual(post('r1').querySelector('.hv-pt').innerHTML === post('r2').querySelector('.hv-pt').innerHTML, false, 'foto y carrusel con el mismo icono');
    igual(post('r2').querySelector('.hv-pt').innerHTML === post('r3').querySelector('.hv-pt').innerHTML, false, 'carrusel y reel con el mismo icono');
    const antes = () => json({ b: M.board(), h: M.historias() }), a0 = antes();
    // un clic: en grande, sin «Editar»; y nada cambia
    post('r2').click();
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'ig' && q('.detail .igmedia img'), 3000, 'la previsualización');
    ok(!q('.detail .igedit'), 'lleva «Editar»');
    // ← → pasan sus fotos, no una historia
    const s0 = q('.detail .igmedia img').src;
    tecla('ArrowRight');
    await hasta(() => q('.detail .igmedia img') && q('.detail .igmedia img').src !== s0, 2000, 'la segunda foto');
    ok(!q('.detail .igedit'), 'al cambiar de foto vuelve «Editar»');
    igual(dialogo().dataset.dlg, 'ig', 'salió de la publicación');
    tecla('Escape');
    await hasta(() => !dialogo(), 1000, 'que Esc la cierre');
    igual(antes(), a0, 'abrirla cambió algo');
    ok(q('.hv').offsetParent !== null, 'no sigue en la vista');
    // con el teclado, sobre un reel
    post('r3').focus(); post('r3').click();
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'ig', 3000, 'el reel');
    q('.detail [data-act="close"]').click();
    await hasta(() => !dialogo(), 1000, 'la ×');
    // con una foto elegida en la bandeja, no la coloca
    const tarjeta = q(`.tray .titem[data-file="${libre}"]`); ok(tarjeta, 'la foto no está en la bandeja'); tarjeta.click();
    post('r1').click();
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'ig', 3000, 'con una elegida');
    tecla('Escape');
    await hasta(() => !dialogo(), 1000, 'Esc');
    igual(antes(), a0, 'con una foto elegida cambió algo');
    // las flechas de una historia no pasan por las publicaciones
    q(`.hv-card[data-h="${a}"]`).click();
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'historia', 2000, 'la historia');
    q('.detail [data-hv="nav"][data-d="1"]').click();
    await espera(50);
    igual(q('.detail [data-hv-c="hora"]').value, '11:00', 'la siguiente no es la historia');
    igual(dialogo().dataset.dlg, 'historia', 'la flecha salió de las historias');
    M._in.closeDetail();
    M.hs.ver(false);
    ok(b, 'sin historia');
  });


  prueba('H28', '← → como las flechas, solo con la ventana abierta y nunca en un campo; el cambio de día se marca: flecha, velo y rótulo (D-080)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.hs, 4000, 'historias.js');
    M.hs.ver(true);
    const a = M.hs.anadir(DIA(10), { time: '10:00' }), b = M.hs.anadir(DIA(10), { time: '11:00' }), c = M.hs.anadir(DIA(14), { time: '09:00' });
    const rotulo = () => q('.detail .hv-dn').textContent, veces = t => { const e = new W.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }); t.dispatchEvent(e); return e; };
    // sin ventana, nada
    tecla('ArrowRight'); await espera(20); ok(!dialogo(), '→ sin ventana abrió algo');
    await abrirH(a);
    igual(flecha(1).classList.contains('otro'), false, 'dentro del día, la flecha marca otro día');
    tecla('ArrowRight'); await espera(20); igual(rotulo(), 'Mar 10 nov · 2 de 2', '→');
    ok(!q('.detail .hv-cruce') && !q('.detail .hv-dn.cruce'), 'dentro del día marca un cruce');
    // en la última del día, la flecha lo anuncia
    ok(flecha(1).classList.contains('otro') && /Sáb 14/.test(flecha(1).textContent), 'no anuncia el día de destino');
    igual(flecha(1).title, 'Día siguiente: Sáb 14 nov', 'su título');
    // al cruzar: velo y rótulo en acento; el velo no para las teclas
    tecla('ArrowRight'); await espera(20); igual(rotulo(), 'Sáb 14 nov · 1 de 1', '→ cruza');
    ok(q('.detail .hv-big .hv-cruce') && /Sábado 14 nov/.test(q('.detail .hv-cruce').textContent) && /1 historia/.test(q('.detail .hv-cruce').textContent), 'el velo');
    ok(q('.detail .hv-dn.cruce'), 'el rótulo en acento');
    igual(W.getComputedStyle(q('.detail .hv-cruce')).pointerEvents, 'none', 'el velo para los clics');
    await hasta(() => !q('.detail .hv-cruce'), 3000, 'que el velo se vaya');
    ok(q('.detail .hv-dn.cruce'), 'el acento se fue con el velo');
    tecla('ArrowRight'); await espera(20); igual(rotulo(), 'Sáb 14 nov · 1 de 1', '→ en la última del mes');
    tecla('ArrowLeft'); await espera(20); igual(rotulo(), 'Mar 10 nov · 2 de 2', '← cruza');
    ok(q('.detail .hv-cruce'), 'volver también marca el cruce');
    tecla('ArrowLeft'); await espera(20); igual(rotulo(), 'Mar 10 nov · 1 de 2', '← dentro del día');
    ok(!q('.detail .hv-cruce') && !q('.detail .hv-dn.cruce'), 'dentro del día sigue la marca');
    tecla('ArrowLeft'); await espera(20); igual(rotulo(), 'Mar 10 nov · 1 de 2', '← en la primera del mes');
    // en un campo no cambia de historia; con modificadores tampoco
    for (const sel of ['[data-hv-c="hora"]', '[data-hv-c="dia"]', '[data-hv-c="post"]']) {
      const t = q(`.detail ${sel}`); t.focus();
      const e = veces(t); await espera(20);
      igual(rotulo(), 'Mar 10 nov · 1 de 2', `→ en ${sel}`);
      ok(!e.defaultPrevented, `→ quitó la tecla a ${sel}`);
    }
    D.activeElement.blur();
    tecla('ArrowRight', { meta: true }); await espera(20); igual(rotulo(), 'Mar 10 nov · 1 de 2', '⌘→');
    tecla('ArrowRight', { shift: true }); await espera(20); igual(rotulo(), 'Mar 10 nov · 1 de 2', '⇧→');
    M._in.closeDetail();
    M.hs.ver(false);
    ok(b && c, 'sin historias');
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
