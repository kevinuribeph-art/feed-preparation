'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- Notion fuera, lote 1: la web en lugar de Notion, el estilo y los meses sin Notion (D-355 a D-360) ----------
  prueba('NF1', 'Notion fuera, datos (D-355, D-356, D-358): IndexedDB 27 con «estilos» y «enviados»; «Exportar» v22 los lleva, con los meses provisionales del tablero, e «Importar» los trae', async () => {
    try {
      await tablero([pub(1), pub(2)]);
      const nombres = await new Promise((res, rej) => { const o = W.indexedDB.open('mesa-feed'); o.onsuccess = () => { const l = [...o.result.objectStoreNames]; o.result.close(); res(l); }; o.onerror = () => rej(o.error); });
      ok(nombres.includes('estilos') && nombres.includes('enviados'), 'faltan almacenes: ' + json(nombres));
      const e = await M.estilo.cambiar(CLIENTE, { tonos: [{ nombre: 'Cercano', como: 'De tú' }], secciones: { contexto: 'Café de barrio' } }); ok(e && e.ok, 'cambiar: ' + json(e));
      const n = await M._in.envPoner([{ cliente: CLIENTE, slot: 'r1', ...M._in.webFirma(slot('r1'), M._in.S), estado: 'preparando', orden: 0, visible: true, at: '2026-11-20T10:00:00.000Z' }]); igual(n, 1, 'envPoner');
      ok(M.provisional('2026-11', true).ok, 'provisional'); await M.flush();
      const blob = await M.exportAll({ returnBlob: true }), d = JSON.parse(await blob.text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      ok((d.estilos || []).some(r => r.cliente === CLIENTE && r.secciones.contexto === 'Café de barrio'), 'el archivo no lleva el estilo');
      ok((d.enviados || []).some(r => r.cliente === CLIENTE && r.slot === 'r1'), 'el archivo no lleva lo enviado');
      const b = (d.boards || []).find(x => x.key === `${CLIENTE}-${MES}`); ok(b && b.provisional && b.provisional[MES] === true, 'el tablero no lleva su mes provisional');
      await M._test.estBorrarTodo(); await sinMes(`${CLIENTE}-${MES}`);
      igual((await M.estilo.ver(CLIENTE)).at, null, 'no se borró el estilo');
      const r = await M.importData(blob, { confirm: false }); ok(r && !r.error, 'importar: ' + json(r));
      igual((await M.estilo.ver(CLIENTE)).secciones.contexto, 'Café de barrio', 'el estilo no volvió');
      await M.open(`${CLIENTE}-${MES}`);
      ok(M._in.envDe(slot('r1')), 'lo enviado no volvió'); igual(M.provisional().provisional, [MES], 'el mes provisional no volvió');
    } finally { await limpiar(); }
  });
  prueba('NF2', 'MESA.estilo (D-356): un cliente sin estilo da uno vacío; cambiar es todo o nada, con sus problemas; solo las secciones que vienen (vacía, la quita); aprender pone una arriba, con la fecha de hoy si no trae', async () => {
    try {
      await tablero([pub(1)]);
      igual(await M.estilo.ver(CLIENTE), { cliente: CLIENTE, tonos: [], secciones: {}, aprendizajes: [], at: null, por: null }, 'el vacío');
      const mal = await M.estilo.cambiar(CLIENTE, { tonos: [{ nombre: '' }], secciones: { nada: 'x' }, otra: 1 });
      ok(mal && mal.error && mal.problemas && mal.problemas.length === 3, 'sin sus problemas: ' + json(mal));
      igual((await M.estilo.ver(CLIENTE)).at, null, 'guardó algo con problemas');
      ok((await M.estilo.cambiar('no-existe', {})).error, 'un cliente que no existe');
      let r = await M.estilo.cambiar(CLIENTE, { tonos: [{ nombre: 'Uno', como: 'a' }, { nombre: 'Dos' }], secciones: { tono: 'Corto', direccion: 'C/ Mar 1' } }); ok(r.ok, json(r));
      r = await M.estilo.cambiar(CLIENTE, { secciones: { direccion: '' } }); ok(r.ok, json(r));
      const v = await M.estilo.ver(CLIENTE);
      igual(v.secciones, { tono: 'Corto' }, 'las secciones'); igual(v.tonos.map(t => t.nombre), ['Uno', 'Dos'], 'los tonos'); igual(v.por, 'claude', 'quién');
      ok((await M.estilo.aprender(CLIENTE, { de: 'captions', texto: 'Elige Uno' })).ok, 'aprender');
      ok((await M.estilo.aprender(CLIENTE, { de: 'historias', texto: 'Titular corto', fecha: '2026-11-02' })).ok, 'aprender con fecha');
      const a = (await M.estilo.ver(CLIENTE)).aprendizajes;
      igual(a.map(x => x.texto), ['Titular corto', 'Elige Uno'], 'el orden'); igual(a[1].fecha, M._in.hoy(), 'sin fecha, la de hoy');
      ok((await M.estilo.aprender(CLIENTE, { de: 'nada', texto: 'x' })).error, 'un «de» que no existe');
    } finally { await limpiar(); }
  });
  prueba('NF3', '«Editar cliente» → «Estilo» (D-356): tercera pestaña, siete secciones con una abierta, «Guardar» lo guarda como de Kevin; sin «Usa Notion» (D-357); nada del estilo va en lo que se envía a la web', async () => {
    try {
      await tablero([pub(1)]);
      await M.estilo.cambiar(CLIENTE, { tonos: [{ nombre: 'Tono NF3', como: 'NF3-tono-secreto' }], secciones: { reglas: 'NF3-regla-secreta' } });
      await hasta(() => M.estiloUI && M.cobrosUI, 6000, 'estilo.js y cobros.js');
      await pulsar('[data-act="editclient"]');
      const t = await hasta(() => q('.detail[data-dlg="editclient"] #ect-estilo'), 3000, 'la pestaña «Estilo»');
      ok(!q('.detail[data-dlg="editclient"] .ecnot'), '«Usa Notion» sigue en «Editar cliente»');
      t.click(); await espera(60);
      const p = q('#ecp-estilo'); ok(p && !p.hidden, 'su panel no se ve'); ok(q('#ecp-datos').hidden, '«Datos» sigue a la vista');
      igual(qa('#ecp-estilo .est-sec').length, 7, 'las secciones'); igual(qa('#ecp-estilo .est-sec.on').length, 1, 'una abierta');
      qa('#ecp-estilo .est-h')[4].click(); await espera(30);
      ok(qa('#ecp-estilo .est-sec')[4].classList.contains('on') && qa('#ecp-estilo .est-sec.on').length === 1, 'abrir otra no cierra la de antes');
      p.querySelector('[name="sec-reglas"]').value = 'NF3 nueva regla'; p.querySelector('[name="tono-n-1"]').value = 'Segundo NF3';
      p.querySelector('[data-est="guardar"]').click();
      await hasta(async () => (await M.estilo.ver(CLIENTE)).secciones.reglas === 'NF3 nueva regla', 3000, 'lo guardado');
      const v = await M.estilo.ver(CLIENTE); igual(v.tonos.map(x => x.nombre), ['Tono NF3', 'Segundo NF3'], 'los tonos'); igual(v.por, 'kevin', 'quién');
      M._in.closeDetail();
      if (M.web && M.web.paquete) { const P = await M.web.paquete(M._in.S), tx = json(P); ok(!/NF3-tono-secreto|NF3 nueva regla|Tono NF3/.test(tx), 'el estilo va en lo que se envía a la web'); }
    } finally { M._in.closeDetail(); await limpiar(); }
  });
  prueba('NF4', 'La marca de cambios cuenta desde el último envío a la web (D-355): sin envío, ninguna; recién enviada, «En la web tal como está»; otro caption pone la marca en la casilla y la línea en la ventana; la «Vista cliente» enseña el caption enviado (D-359)', async () => {
    try {
      await tablero([pub(1), pub(2)]);
      await poner('r1', [await foto('nf4a.jpg')]);
      M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'A', text: 'Primero NF4' }, { tone: 'B', text: 'Segundo NF4' }, { tone: 'C', text: 'Tercero NF4' }] }]);
      M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } }); M._in.renderFeed(); await espera(30);
      ok(!celda('r1').querySelector('.mk-cambios'), 'sin envío lleva la marca'); igual(M._in.cambiosWeb(slot('r1')), [], 'sin envío, con cambios');
      await M._in.envPoner([{ cliente: CLIENTE, slot: 'r1', ...M._in.webFirma(slot('r1'), M._in.S), estado: 'por_aprobar', orden: 0, visible: true, at: '2026-11-20T10:00:00.000Z' }]);
      M._in.renderFeed(); await espera(30);
      ok(!celda('r1').querySelector('.mk-cambios'), 'recién enviada lleva la marca');
      M._in.openDetail('r1', 0); await espera(80);
      ok(/En la web tal como está/.test(q('.detail .phead .pnot').textContent), 'la ventana: ' + q('.detail .phead .pnot').textContent);
      igual(M._in.igCaption('r1'), 'Primero NF4', 'la vista cliente no enseña el enviado');
      M._in.closeDetail();
      M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 1 } }); M._in.renderFeed(); await espera(30);
      igual(M._in.cambiosWeb(slot('r1')), ['caption'], 'lo que cambió');
      const mk = celda('r1').querySelector('.mk-cambios'); ok(mk && /desde que la enviaste: caption/.test(mk.getAttribute('aria-label') || ''), 'la casilla: ' + (mk && mk.outerHTML));
      M._in.openDetail('r1', 0); await espera(80);
      ok(/Cambió desde el envío del .+: caption/.test(q('.detail .phead .pnot').textContent), 'la línea: ' + q('.detail .phead .pnot').textContent);
      ok(!/Notion/.test(q('.detail').textContent), 'la ventana nombra Notion');
      igual(M._in.igCaption('r1'), 'Primero NF4', 'la vista cliente enseña el elegido, no el enviado');
    } finally { M._in.closeDetail(); await limpiar(); }
  });
  prueba('NF5', 'Nadie usa Notion (D-357): una fecha movida no saca «N cambiadas», «N cambios sin subir» ni «Igual que Notion»; la mesa no nombra Notion', async () => {
    try {
      await tablero([pub(1), pub(2)]);
      await poner('r1', [await foto('nf5a.jpg')]);
      M._in.setDate('r1', '2026-11-20T11:00:00Z'); await espera(60); M._in.renderBar(); if (M.calendario && M.calendario.render) M.calendario.render(); await espera(60);
      ok(M._in.dateChg(slot('r1')), 'la fecha no cambió');
      const txt = M._in.root().innerText;
      ok(!/cambiadas|Igual que Notion|sin subir|Notion/.test(txt), 'la mesa habla de Notion: ' + (txt.match(/.{0,40}(cambiadas|Igual que Notion|sin subir|Notion).{0,40}/) || [''])[0]);
    } finally { await limpiar(); }
  });
  prueba('NF6', 'MESA.crearMes (D-358): crea el mes sin Notion, con ids de la Mesa, sus nombres y la hora de Madrid; todo o nada; añade a un mes que ya existe; el mes provisional sale en captions() y en la cabecera del calendario, y un doble clic lo fija', async () => {
    try {
      await tablero([pub(1)]);
      const mal = await M.crearMes(CLIENTE, '2026-12', [{ nombre: 'Foto 1.1', tipo: 'Foto', fecha: '2026-12-02T13:00' }, { nombre: '', tipo: 'Nada', fecha: 'mañana' }]);
      ok(mal && mal.error && mal.problemas && mal.problemas.length >= 3, 'sin sus problemas: ' + json(mal));
      ok(!(await M.boards()).some(b => b.key === `${CLIENTE}-2026-12`), 'creó algo con problemas');
      const r = await M.crearMes(CLIENTE, '2026-12', [{ nombre: 'Foto 1.1', tipo: 'Foto', fecha: '2026-12-02T13:00' }, { nombre: 'Reel 1.2', tipo: 'Reel', fecha: '2026-12-03' }], { provisional: true });
      ok(r && r.ok, 'crearMes: ' + json(r)); igual(r.clave, `${CLIENTE}-2026-12`, 'la clave');
      ok(r.publicaciones.every(x => /^mesa-/.test(x.id)), 'los ids: ' + json(r.publicaciones));
      const s1 = M.board().slots.find(s => s.id === r.publicaciones[0].id);
      igual(M._in.localDay(s1.date) + ' ' + M._in.localTime(s1.date), '2026-12-02 13:00', 'la hora de Madrid');
      igual(M.board().slots.find(s => s.id === r.publicaciones[1].id).date, '2026-12-03', 'sin hora');
      igual(M.provisional().provisional, ['2026-12'], 'provisional'); ok(M.captions().every(c => c.provisional === true), 'captions() no dice provisional');
      const r2 = await M.crearMes(CLIENTE, '2026-12', [{ nombre: 'Foto 1.3', tipo: 'Foto', fecha: '2026-12-04T19:00' }]); ok(r2 && r2.ok, json(r2));
      igual(M.board().slots.length, 3, 'no añadió al mes que ya estaba');
      if (M.calendario && M.calendario.render) M.calendario.render();
      const tag = await hasta(() => q('.side > .cal .cprov'), 3000, '«provisional» en la cabecera del calendario');
      tag.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true })); await espera(60);
      igual(M.provisional().provisional, [], 'el doble clic no fijó el mes'); ok(!q('.side > .cal .cprov'), 'la etiqueta sigue');
      ok(M.captions().every(c => c.provisional === false), 'captions() sigue diciendo provisional');
    } finally { await limpiar(); }
  });
  prueba('NF10', 'Para las skills sin Notion (D-356, D-358): estilo.ver de un cliente que no existe da error; repetir crearMes no duplica; captions() y plan() dicen el estado; plan() dice lo que cambió de una Programada desde que se programó', async () => {
    try {
      await tablero([pub(1), pub(2)]);
      const nadie = await M.estilo.ver('no-existe-nf10'); ok(nadie && nadie.error && /cliente desconocido/.test(nadie.error), 'ver de un cliente que no existe: ' + json(nadie));
      ok(!(await M.estilo.ver(CLIENTE)).error, 'ver del cliente de prueba da error');
      const lista = [{ nombre: 'Foto 1.1', tipo: 'Foto', fecha: '2026-12-02T13:00' }, { nombre: 'Reel 1.2', tipo: 'Reel', fecha: '2026-12-03' }];
      const r = await M.crearMes(CLIENTE, '2026-12', lista); ok(r && r.ok, 'crearMes: ' + json(r));
      const otra = await M.crearMes(CLIENTE, '2026-12', lista);
      ok(otra && otra.error && (otra.problemas || []).length === 2 && otra.problemas.every(x => /ya está en ese mes con esa fecha/.test(x)), 'repetirlo no da error: ' + json(otra));
      igual(M.board().slots.length, 2, 'repetirlo duplicó el mes');
      const r3 = await M.crearMes(CLIENTE, '2026-12', [{ nombre: 'Foto 1.1', tipo: 'Foto', fecha: '2026-12-05T13:00' }]); ok(r3 && r3.ok, 'mismo nombre y otra fecha no entra: ' + json(r3));
      await M.open(`${CLIENTE}-${MES}`);
      await porAprobar(['r1', 'r2'], 'nf10');
      const est = id => (M.captions([id])[0] || {}).estado, pl = id => M.plan().find(x => x.slotId === id) || {};
      igual([est('r1'), pl('r1').estado], ['aprobar', 'aprobar'], 'el estado en captions() y plan()');
      M.setEstado(['r1', 'r2'], 'aprobado'); M.setEstado('r1', 'programado'); await M.flush();
      igual([est('r1'), est('r2'), pl('r2').estado], ['programado', 'aprobado', 'aprobado'], 'el estado tras programar');
      ok(!pl('r1').cambiosDesdeProgramar, 'recién programada dice que cambió: ' + json(pl('r1').cambiosDesdeProgramar));
      M._test.setSlot('r1', { caption: { ...slot('r1').caption, text: ['1 bis', '2', '3'] } }); await M.flush(); await espera(40);
      igual(pl('r1').cambiosDesdeProgramar, ['caption'], 'lo que cambió desde programarla');
      ok(!pl('r2').cambiosDesdeProgramar, 'una no programada dice que cambió');
    } finally { await limpiar(); }
  });
  prueba('NF11', 'Notion apagado (D-361): sus llamadas siguen con su nombre y dicen que está apagado sin cambiar nada; notionChanges da []; sin imagen del feed (render y uploadOut ya no están); la CSP sin Notion', async () => {
    await tablero([pub(1)]);
    const [f] = await poner('r1', [await foto('nf11.jpg')]); M._test.setNote('r1', 'Contexto NF11');
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } }); await M.flush();
    const s0 = json(slot('r1'));
    for (const [que, x] of [['startUpload', () => M.startUpload([{ fileId: f, slotId: 'r1', url: 'https://notion.invalid', auth: 'x' }])], ['uploadStatus', () => M.uploadStatus([f])], ['markUploaded', () => M.markUploaded([{ slotId: 'r1', fileIds: [f] }])], ['markSynced', () => M.markSynced()], ['markCaptionsUploaded', () => M.markCaptionsUploaded(['r1'])]]) {
      const e = x(); ok(e && /^Notion está apagado/.test(e.error || ''), `${que} no dice que Notion está apagado: ` + json(e));
    }
    const w = await M.waitUpload([f], 100); ok(w && /^Notion está apagado/.test(w.error || ''), 'waitUpload: ' + json(w));
    igual(M.notionChanges(), [], 'notionChanges');
    await M.flush(); igual(json(slot('r1')), s0, 'una llamada de Notion cambió la publicación');
    igual([typeof M.render, typeof M.uploadOut, typeof M.out], ['undefined', 'undefined', 'object'], 'la imagen del feed');
    const csp = (W.document.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content || '';
    ok(csp && !/notion|amazonaws/i.test(csp), 'la CSP sigue con Notion: ' + csp);
  });
  prueba('CF1', 'El «Cómo fue» del mes pasado avisa desde el día 3 (D-362): en «Hoy», con los clientes que publicaron (o programaron) ese mes y sin su resumen, sin marca y sin abrir nada; el día 2 o sin nada publicado, nada; con el resumen cargado, se va', async () => {
    try {
      await tablero([pub(1), pub(2)]); await M.flush();   // noviembre
      const inf = async () => (await M.personal.datos()).items.filter(x => x.tipo === 'informe');
      reloj('2026-12-03', '10:00'); igual((await inf()).length, 0, 'avisa sin nada publicado en noviembre');
      ok(!M.setEstado(['r1'], 'publicado')[0].error && !M.setEstado(['r2'], 'programado')[0].error, 'no se marcaron publicada y programada'); await M.flush();
      reloj('2026-12-02', '10:00'); igual((await inf()).length, 0, 'el día 2 ya avisa');
      reloj('2026-12-03', '10:00');
      const a = await inf();
      ok(a.length === 1 && a[0].mes === '2026-11' && a[0].clientes.includes(CLIENTE) && a[0].cat === 'hoy' && !a[0].marca, 'el día 3 no avisa como toca: ' + json(a));
      await M.personal.abrir(); await hasta(() => qa('.pp-av.pp-avinf').length === 1, 4000, 'la línea del aviso');
      const l = q('.pp-av.pp-avinf');
      ok(l.tagName === 'DIV' && /Cómo fue noviembre/.test(l.textContent) && /Falta desde el 3 dic/.test(l.textContent) && l.textContent.includes(NOMBRE), 'la línea del aviso: ' + l.outerHTML.slice(0, 200));
      const r = await M.informe.cargar(CLIENTE, '2026-11', { resumen: IF_RES('2026-11') }); ok(r && r.ok, 'no carga el resumen: ' + json(r));
      igual((await inf()).length, 0, 'con el resumen sigue el aviso');
    } finally { volverReloj(); if (M.personal) M.personal.cerrar(); await limpiar(); }
  });
  prueba('NF7', 'Una carga no quita publicaciones de la Mesa (D-360): MESA.init sin una con fotos o creada en la Mesa da error y no cambia nada; una vacía sí se quita; con force: true, todo', async () => {
    try {
      await tablero([pub(1), pub(2), pub(3)]);
      await poner('r1', [await foto('nf7.jpg')]);
      let err = null; try { await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(2), pub(3)], past: [] }); } catch (e) { err = e.message; }
      ok(err && /quitaría una publicación/.test(err), 'sin error: ' + err); igual(M.board().slots.length, 3, 'cambió el tablero');
      const r = await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1), pub(2)], past: [] }); ok(r && r.key, json(r)); igual(M.board().slots.length, 2, 'no quitó la vacía');
      const c = await M.crearMes(CLIENTE, MES, [{ nombre: 'Foto 1.9', tipo: 'Foto', fecha: '2026-11-20T13:00' }]); ok(c && c.ok, json(c));
      err = null; try { await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1), pub(2)], past: [] }); } catch (e) { err = e.message; }
      ok(err && /quitaría/.test(err), 'quitó la creada en la Mesa'); igual(M.board().slots.length, 3, 'cambió el tablero (2)');
      const f = await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(2)], past: [], force: true }); ok(f && f.key, 'force');
    } finally { await limpiar(); }
  });
  prueba('NF8', 'La lista de «Web: N cambios» (D-355) dice qué verá distinto el cliente: nueva, cancelada, caption, foto o encuadre (de lo apuntado o, si nada más cambió, del servidor), fecha u hora y estado', async () => {
    await hasta(() => M.web && M.web._que, 6000, 'web.js');
    const f = { visible: true, caption: 'B', nombre: 'Foto 1.1', tipo: 'foto', fecha: '2026-11-03T11:00:00.000Z', sin_hora: false, estado: 'por_aprobar', orden: 0 };
    const p = (o = {}) => ({ fila: { ...f, ...o }, version: 'v2', firma: { fotos: 'F2' } });
    const r = (o = {}) => ({ visible: true, caption: 'B', nombre: 'Foto 1.1', tipo: 'foto', fecha: '2026-11-03T11:00:00+00:00', sin_hora: false, estado: 'por_aprobar', orden: 0, version: 'v1', ...o });
    igual(M.web._que(p(), null, null), 'Nueva: aún no está en su web', 'nueva');
    igual(M.web._que(p({ visible: false }), r(), null), 'Cancelada: se oculta en su web', 'cancelada');
    igual(M.web._que(p({ caption: 'C' }), r(), { fotos: 'F2' }), 'Cambió: caption', 'caption');
    igual(M.web._que(p(), r(), { fotos: 'F1' }), 'Cambió: foto o encuadre', 'la foto, de lo apuntado');
    igual(M.web._que(p(), r(), null), 'Cambió: foto o encuadre', 'la foto, sin nada apuntado');
    igual(M.web._que(p({ fecha: '2026-11-04T11:00:00.000Z', estado: 'aprobada' }), r(), { fotos: 'F2' }), 'Cambió: fecha u hora y estado: aprobada', 'fecha y estado');
  });

  prueba('NF9', '«Web: N cambios» con su lista (D-355), contra el servidor de pruebas: enviar apunta lo enviado (sin marca); otro caption pone la marca y la lista lo dice con «Enviar»; enviar la quita; lo enviado antes se aprende del servidor', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('nf9.jpg')]);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: 'uno' }, { tone: 'b', text: 'dos' }, { tone: 'c', text: 'tres' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    await conWeb(async () => {
      wbSesion(); await M.web.repasar();
      ok((await M.web.enviar()).ok, 'no se envió'); await M.web.repasar();
      ok(M._in.envDe(slot('r1')) && M._in.envDe(slot('r2')), 'enviar no apuntó lo enviado');
      igual(M._in.cambiosWeb(slot('r1')), [], 'recién enviada, con cambios');
      M._in.render(); await espera(40); ok(!q('.side > .cal .cvenc'), 'al día, sigue la pastilla');   // al día a propósito: su web va en el indicador (D-372)
      M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 1 } }); await M.web.repasar(); M._in.renderFeed(); M._in.render(); await espera(60);
      igual(((q('.side > .cal .cvenc') || {}).textContent || '').trim(), '1', 'la pastilla');
      ok(celda('r1').querySelector('.mk-cambios'), 'la casilla no lleva la marca');
      q('.side > .cal .cvenc').click();
      const d = await hasta(() => q('.detail:not([hidden])[data-dlg="venc"]'), 4000, 'la lista');
      ok(/1 aviso/.test(d.querySelector('h3').textContent), 'el título: ' + d.querySelector('h3').textContent);
      igual(qa('.detail[data-dlg="venc"] .avsec[data-sec="web"] li').length, 1, 'la lista');
      ok(/Cambió: caption/.test(d.querySelector('.avsec[data-sec="web"] li').textContent), 'la fila: ' + d.querySelector('.avsec[data-sec="web"] li').textContent);
      d.querySelector('[data-web="enviar"]').click();
      await hasta(() => M.web.estado().enviando === false && M.web.estado().cambios === 0, 6000, 'que envíe'); M._in.closeDetail();
      await hasta(() => M._in.cambiosWeb(slot('r1')).length === 0, 4000, 'la marca después de enviar');
      // lo enviado antes de la 4.54: sin nada apuntado, se aprende del servidor al leerlo
      await M._test.estBorrarTodo(); igual(M._in.envDe(slot('r1')), null, 'no se borró lo apuntado');
      await M.web.repasar(); await hasta(() => M._in.envDe(slot('r1')), 4000, 'lo aprendido del servidor');
      igual(M._in.envDe(slot('r1')).caption, 'dos', 'lo aprendido no es lo del servidor');
      igual(M._in.cambiosWeb(slot('r1')), [], 'lo aprendido da cambios');
    });
  });

  // ---------- lote 5 de los ajustes de la 4.55: la página de un esporádico (D-377) ----------
  // a sporadic client with a past session, a meeting tomorrow, a session without a day, a task, a note and a paid invoice
  async function epCliente(id, nombre, o = {}) {
    const T = M.personal._p, e = { id, tipo: 'esporadico', txt: nombre, creada: '2026-10-14T09:00:00.000Z', at: new Date().toISOString(), ...(o.sinIva ? { sinIva: true } : {}) };
    await T.hacer([{ id: e.id, despues: e }]);
    const s1 = await M.sesiones._test.crear({ txt: 'Pasada ' + id, clase: 'foto', fecha: '2026-11-03', hora: '10:00', cliente: id });
    const s2 = await M.sesiones._test.crear({ txt: 'Reunión ' + id, clase: 'reunion', fecha: '2026-11-20', hora: '12:00', cliente: id });
    const s3 = await M.sesiones._test.crear({ txt: 'Sin día ' + id, clase: 'video', cliente: id });
    const t = await M.personal.tarea({ txt: 'Tarea ' + id, fecha: '2026-11-24', cliente: id }), n = await M.personal.tarea({ tipo: 'nota', txt: 'Nota ' + id, cliente: id });
    if (!o.sinCobro) await M.cobros.cargar([{ id: id + 'c1', cliente: id, periodo: s1.id, importe: 726, base: 600, iva: 21, factura: 'EP-1', emitida: '2026-11-04', vence: '2026-11-19', cobrada: '2026-11-12' }]);
    await M.personal.render();
    return { e, s1, s2, s3, t, n };
  }
  async function epAbre(id) { M.personal._p.abrirEsp(id); return hasta(() => q(`.pp .pp-ep[data-esp="${id}"]`), 3000, 'su página'); }
  async function epListo() { await seListo(); await paginaAbierta(); await hasta(() => M.cobrosUI && M.calendario, 8000, 'cobros.js y calendario.js'); }
  const epFin = async () => { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } M._in.closeDetail(); paginaCerrada(); relojVuelve(); await sinTareas(); };

  prueba('EP1', 'La página de un esporádico (D-377): en el sitio de la página personal, sin ventana encima; «‹ Esporádicos», su nombre, «Esporádico desde…», «+ Sesión», «+ Reunión», «+ Tarea», «+ Nota» y «⋯»; su agenda (Próximas · Sin fecha · Pasadas) con su calendario, sus tareas sin sus sesiones, sus notas y sus cobros con Cobrado y Pendiente; un redibujo no borra su calendario; «‹ Esporádicos» vuelve a su bloque', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s1, s2, s3, t, n } = await epCliente('ep1esp', 'Esporádico EP1');
      q('[data-pp="cvista"][data-v="esporadicos"]').click(); await espera(60);
      q(`[data-pp="esp"][data-id="${e.id}"]`).click();
      const pg = await hasta(() => q(`.pp .pp-ep[data-esp="${e.id}"]`), 3000, 'su página');
      ok(!q('.pp-ov'), 'se abre una ventana encima de la página');
      ok(/Esporádico EP1/.test(q('.pp-ep-nom').textContent) && /Esporádico desde octubre 2026/.test(pg.textContent), 'su cabecera: ' + q('.pp-ep-cab').textContent);
      igual(['ep-volver', 'ep-nuevo', 'ep-mas'].map(k => !!pg.querySelector(`[data-pp="${k}"]`)), [true, true, true], 'sus botones');
      igual(qa('.pp-ep-citas .pp-ep-sub').map(h => h.textContent), ['Próximas 1', 'Sin fecha 1', 'Pasadas 1'], 'los grupos de su agenda');
      igual(qa('.pp-ep-citas .pp-es-s').map(b => b.dataset.tid), [s2.id, s3.id, s1.id], 'su agenda');
      await hasta(() => qa('.pp-ep .side > .cal .chip[data-ses]').length >= 2, 3000, 'su calendario con sus citas');
      ok(qa('.pp-ep-tn .pp-tk').some(r => r.dataset.tid === t.id) && !qa('.pp-ep-tn .pp-tk').some(r => [s1.id, s2.id, s3.id].includes(r.dataset.tid)), 'sus tareas, sin sus sesiones');
      ok(q(`.pp-ep-tn .pp-pt[data-nid="${n.id}"]`), 'su nota');
      igual(qa('.pp-ep-tot b').map(b => b.textContent.replace(/\s/g, ' ')), ['726 €', '0 €'], 'Cobrado y Pendiente');
      const cg = q('.pp-ep .cal .cgrid'); await M.personal.tarea({ tipo: 'nota', txt: 'Otra nota EP1', cliente: e.id }); await M.personal.render(); await espera(80);   // a real drawing: its notes change
      ok(qa('.pp-ep-tn .pp-pt').length === 2 && q('.pp-ep .cal .cgrid') === cg, 'un redibujo de la página borra su calendario o no pinta la nota');
      ok(!q('.main .side > .cal .chip[data-ses]'), 'sus citas se pintan en el calendario del tablero');
      q('[data-pp="ep-volver"]').click(); await espera(80);
      ok(!q('.pp-ep') && q('[data-pp="cvista"][data-v="esporadicos"]').classList.contains('on'), 'no vuelve a «Esporádicos»');
      ok(D.activeElement === q(`[data-pp="esp"][data-id="${e.id}"]`), 'el foco no vuelve a su bloque');
    } finally { await epFin(); }
  });

  prueba('EP2', 'La página de un esporádico (D-377): lo que se abre desde ella (una cita, una tarea, «+ Tarea», «+ Nota») va encima y, cerrado, la página sigue; su bloque, su línea de pago (con «Cobros» a la vista), abrirCard y crear un esporádico abren su página', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s2, s3, t } = await epCliente('ep2esp', 'Esporádico EP2');
      await epAbre(e.id);
      q(`.pp-ep-citas .pp-es-s[data-tid="${s2.id}"]`).click(); await hasta(() => q('.pp-ov .pp-card'), 3000, 'su hoja');
      ok(q('.pp-ep'), 'la página se va al abrir una cita');
      M.personal._p.cerrarCard(true); await espera(120); ok(q(`.pp-ep[data-esp="${e.id}"]`) && !q('.pp-ov:not(.sale)'), 'al cerrar la cita no vuelve a la página');
      q(`.pp-ep-tn [data-tid="${t.id}"] .pp-tt`).click(); await hasta(() => q('.pp-ov .pp-card'), 3000, 'su tarea');
      M.personal._p.cerrarCard(true); await espera(120); ok(q(`.pp-ep[data-esp="${e.id}"]`), 'al cerrar la tarea no vuelve a la página');
      for (const [k, tipo] of [['ep-tarea', 'tarea'], ['ep-nota', 'nota']]) {   // from «+ Nuevo» since the 4.65 (D-391), a propósito
        q('[data-pp="ep-nuevo"]').click(); (await hasta(() => q(`.pp-menu [data-a="${k}"]`), 3000, 'el menú de «+ Nuevo»')).click(); await hasta(() => q('.pp-ov .pp-card'), 3000, k);
        const C = M.personal._p.CARD, r = C && M.personal._p.TK.get(C.id); ok(r && r.tipo === tipo && r.cliente === e.id, `«${k}» no crea su ${tipo}: ` + json(r));
        M.personal._p.cerrarCard(true); await espera(120); ok(q(`.pp-ep[data-esp="${e.id}"]`), `al cerrar «${k}» no vuelve a la página`);
      }
      // its other ways in
      M.personal._p.salirEsp(); await espera(60);
      ok(M.personal._p.abrirCard(e.id) && q(`.pp-ep[data-esp="${e.id}"]`) && !q('.pp-ov'), 'abrirCard no abre su página');
      M.personal._p.salirEsp(); await espera(60);
      await M.cobros.cargar([{ id: 'ep2c2', cliente: e.id, periodo: s3.id, importe: 100, emitida: '2026-11-10', vence: '2026-11-15' }]); q('[data-pp="cvista"][data-v="esporadicos"]').click(); await M.personal.render(); await espera(60);
      const cb = await hasta(() => q(`[data-pp="cobro"][data-c="${e.id}"]`), 3000, 'su línea de pago');
      cb.click(); await hasta(() => q(`.pp-ep[data-esp="${e.id}"]`), 3000, 'su página desde su pago'); await espera(80);
      ok(q('.pp-ep-cob').contains(D.activeElement), '«Cobros» no está a la vista con el foco');
      const r = await M.personal.nuevoEsporadico('Nuevo EP2'); ok(r && r.ok, 'nuevoEsporadico: ' + json(r));
      await hasta(() => q(`.pp-ep[data-esp="${r.id}"]`), 3000, 'la página del nuevo');
      await hasta(() => q(`.pp-ep .side > .cal[data-cli="${r.id}"] .cgrid`), 3000, 'su calendario, el del nuevo');
      ok(!q('.pp-ep .cal .chip[data-ses]'), 'el calendario del nuevo enseña las citas del anterior');
    } finally { await epFin(); }
  });

  prueba('EP3', 'La página de un esporádico (D-377): «Mensuales · Esporádicos» y su página quedan como esta pestaña los dejó; al recargar con su página abierta vuelve a ella y, si ya no existe, a su lista; el logo vuelve a la página personal', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e } = await epCliente('ep3esp', 'Esporádico EP3', { sinCobro: true });
      q('[data-pp="cvista"][data-v="esporadicos"]').click(); await espera(60);
      M.personal.cerrar(); M.personal.abrir(); await M.personal.render(); await espera(60);
      ok(q('[data-pp="cvista"][data-v="esporadicos"]').classList.contains('on'), 'otra visita no sigue en «Esporádicos»');
      await epAbre(e.id); igual(W.sessionStorage.getItem('mesa-pp-esp'), e.id, 'la pestaña no recuerda su página');
      M.personal.cerrar(); W.sessionStorage.setItem('mesa-pp-esp', e.id); M.personal.abrir({ recarga: true }); await M.personal.render();
      await hasta(() => q(`.pp-ep[data-esp="${e.id}"]`), 3000, 'al recargar, su página');
      M.personal.cerrar(); M.personal.abrir(); await M.personal.render(); ok(!q('.pp-ep'), 'otra visita (no una recarga) abre su página');
      M.personal.cerrar(); W.sessionStorage.setItem('mesa-pp-esp', 'noexiste'); M.personal.abrir({ recarga: true }); await M.personal.render(); await espera(60);
      ok(!q('.pp-ep') && q('.pp-in') && W.sessionStorage.getItem('mesa-pp-esp') == null, 'un esporádico que ya no existe deja la página vacía');
      await epAbre(e.id); q('.appbar [data-pp="logo"]').click(); await espera(80);
      ok(!q('.pp-ep') && q('.pp-in'), 'el logo no vuelve a la página personal');
      // closed from its page (a client's tab), the personal page leaves no gap over the board
      await epAbre(e.id); M.personal.cerrar(); await espera(60); ok(W.getComputedStyle(q('.pp')).display === 'none' && !q('.pp').classList.contains('pp-ep-on'), 'la página personal cerrada sigue ocupando sitio');
    } finally { await epFin(); }
  });

  prueba('EP4', 'El calendario de la página de un esporádico (D-377): el de «Solo contenido», con sus citas, aunque haya un tablero detrás; ‹ › cambian de mes; una cita se arrastra a otro día con su hora y ⌘Z la devuelve; el clic derecho en un día ofrece «Nueva sesión» de ese esporádico', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s2 } = await epCliente('ep4esp', 'Esporádico EP4', { sinCobro: true });
      await epAbre(e.id);
      const ch = await hasta(() => q(`.pp-ep .side > .cal .cday[data-day="2026-11-20"] .chip[data-ses="${s2.id}"]`), 3000, 'su reunión en su calendario');
      ok(/Calendario/.test(q('.pp-ep .cal .calhead').textContent) && /Noviembre 2026/.test(q('.pp-ep .cal .cmes').textContent), 'su cabecera: ' + q('.pp-ep .cal .calhead').textContent);
      ok(!q('.main .side > .cal .chip[data-ses]'), 'sus citas en el calendario del tablero');
      await caArrastra(`.pp-ep .side > .cal .cday[data-day="2026-11-20"] .chip[data-ses="${s2.id}"]`, '.pp-ep .side > .cal .cday[data-day="2026-11-25"]');
      let r = await caRec(s2.id); igual([r.fecha, r.hora], ['2026-11-25', '12:00'], 'no se movió con su hora');
      await hasta(() => q(`.pp-ep .side > .cal .cday[data-day="2026-11-25"] .chip[data-ses="${s2.id}"]`), 3000, 'su chip en su día nuevo');
      ok(q('.pp-ep'), 'arrastrar cierra su página');
      tecla('z', { meta: true }); await hasta(async () => (await caRec(s2.id)).fecha === '2026-11-20', 3000, '⌘Z no la devuelve');
      q('.pp-ep .cal [data-cal="next"]').click(); await hasta(() => /Diciembre 2026/.test(q('.pp-ep .cal .cmes').textContent), 3000, '› no pasa a diciembre');
      q('.pp-ep .cal [data-cal="prev"]').click(); await hasta(() => /Noviembre 2026/.test(q('.pp-ep .cal .cmes').textContent), 3000, '‹ no vuelve a noviembre');
      const dia = q('.pp-ep .side > .cal .cday[data-day="2026-11-27"]'), rd = dia.getBoundingClientRect();
      dia.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: rd.left + 5, clientY: rd.top + 5 })); await espera(60);
      const l = qa('.mmenu button, [role="menu"] button').map(b => b.textContent);
      ok(l.some(x => /Nueva sesión/.test(x)) && !l.some(x => /historia/i.test(x)), 'el clic derecho en un día: ' + json(l));
      qa('.mmenu button, [role="menu"] button').find(b => /Nueva sesión/.test(b.textContent)).click();
      const dl = await hasta(() => q('.detail form.pp-ns'), 2000, '«Nueva sesión»'); ok(dl.querySelector(`[data-ns="cli-x"][data-c="${e.id}"]`), '«Nueva sesión» no es de su esporádico');
      M._in.closeDetail(); await espera(60);
    } finally { await epFin(); }
  });

  prueba('EP5', 'Un cobro libre de un esporádico (D-377): «+ Cobro» se pulsa siempre y ofrece sus sesiones sin cobro (nunca una reunión) y «Otro concepto…»; un cobro libre no tiene sesión, su concepto se escribe en su fila y se guarda, su importe es su base con su IVA, cuenta en Pendiente y viaja en «Exportar»', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s1, s3 } = await epCliente('ep5esp', 'Esporádico EP5');
      await epAbre(e.id);
      const b = q('.pp-ep-cob [data-co="nuevo-ses"]'); ok(b && !b.disabled, '«+ Cobro» apagado');
      b.click(); const it = await hasta(() => qa('.pp-menu button[data-a]').length ? qa('.pp-menu button[data-a]') : null, 2000, 'su menú');
      igual(it.map(x => x.dataset.a), [s3.id, '__libre'], 'el menú de «+ Cobro»');
      ok(/Otro concepto/.test(it[1].textContent), 'sin «Otro concepto…»');
      it[1].click();
      await hasta(() => M.cobros.ver(e.id).length === 2, 3000, 'el cobro libre');
      const c = M.cobros.ver(e.id).find(x => x.id !== e.id + 'c1'); igual([c.periodo, c.concepto, c.importe], ['', '', 0], 'el cobro libre');
      const con = await hasta(() => q(`.pp-ep-cob tr.co-f[data-id="${c.id}"] [data-co="con"]`), 2000, 'su concepto en su fila');
      await hasta(() => D.activeElement === con, 2000, 'el foco en su concepto');
      coCambiar(con, '  Edición   extra '); await hasta(() => M.cobros.ver(e.id).find(x => x.id === c.id).concepto === 'Edición extra', 2000, 'su concepto');
      coCambiar(q(`.pp-ep-cob tr.co-f[data-id="${c.id}"] [data-co="imp"]`), '180'); await hasta(() => (M.cobros.ver(e.id).find(x => x.id === c.id) || {}).base === 180, 2000, 'su importe');
      const r = M.cobros.ver(e.id).find(x => x.id === c.id); igual([r.base, r.iva, r.importe], [180, 21, 217.8], 'su base y su IVA');
      await hasta(() => /217,80/.test(q('.pp-ep-tot .pend b').textContent), 2000, 'Pendiente: ' + q('.pp-ep-tot').textContent);
      ok(s1 && !M.cobros.ver(e.id).some(x => x.periodo === M.personal._p.sesiones().find(k => k.txt === 'Reunión ep5esp').id), 'una reunión con cobro');
      // it travels
      const x = await M.exportAll({ returnBlob: true }), j = JSON.parse(await x.text()), cj = (j.cobros || []).find(y => y.id === c.id);
      ok(cj && cj.periodo === '' && cj.concepto === 'Edición extra', 'el cobro libre no viaja: ' + json(cj));
      const im = await M.importData(x, { confirm: false }); ok(!im || !im.error, 'importar falla: ' + json(im));
      // MESA.cobros.cargar keeps a free one (its concept and its making)
      const cg = await M.cobros.cargar([{ id: c.id, cliente: e.id, periodo: '', importe: 217.8, base: 180, iva: 21, cobrada: '2026-11-19' }]); ok(cg && cg.ok, 'cargar un cobro libre: ' + json(cg));
      const r2 = M.cobros.ver(e.id).find(y => y.id === c.id); ok(r2 && r2.concepto === 'Edición extra' && r2.estado === 'cobrada', 'cargar no conserva el cobro libre: ' + json(r2));
      ok((await M.cobros.cargar([{ cliente: e.id, periodo: '', concepto: 'Otro libre', importe: 50 }])).ok, 'cargar no crea un cobro libre');
      igual([M.cobros.ver(e.id).filter(y => y.periodo === '').length, M._in.cob.get(c.id).creada], [2, '2026-11-19'], 'dos cobros libres o su creada');
      ok((await M.cobros.cargar([{ cliente: e.id, concepto: 'Sin periodo', importe: 10 }])).error, 'cargar sin periodo hace un cobro libre');
    } finally { await epFin(); }
  });

  prueba('EP6', 'El IVA de un esporádico (D-377): en su página, «21 %» o «Sin IVA»; «Sin IVA» va a sus cobros nuevos (de una sesión o libres) y los que ya tiene no cambian; «Deshacer» lo devuelve', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s3 } = await epCliente('ep6esp', 'Esporádico EP6');
      await epAbre(e.id);
      const sel = q('.pp-ep-cob [data-pp="ep-iva"]'); ok(sel && sel.value === '21', 'sin su IVA');
      coCambiar(sel, '0'); await hasta(() => M.personal._p.TK.get(e.id).sinIva === true, 2000, '«Sin IVA»');
      igual(M.cobros.ver(e.id).map(r => r.iva), [21], 'cambia un cobro que ya tenía');
      q('.pp-ep-cob [data-co="nuevo-ses"]').click(); const it = await hasta(() => qa('.pp-menu button[data-a]').length ? qa('.pp-menu button[data-a]') : null, 2000, 'su menú');
      it.find(x => x.dataset.a === s3.id).click(); await hasta(() => M.cobros.ver(e.id).length === 2, 3000, 'el cobro nuevo');
      const n = M.cobros.ver(e.id).find(r => r.periodo === s3.id); ok(n && n.iva === 0, 'un cobro nuevo no va sin IVA: ' + json(n));
      await hasta(() => q('.toast [data-act], .toast button'), 2000, 'su aviso');
      const bt = qa('.toast button').find(x => /Deshacer/.test(x.textContent)); ok(bt, 'sin «Deshacer»'); bt.click();
      await hasta(() => !M.personal._p.TK.get(e.id).sinIva, 2000, '«Deshacer» no lo devuelve');
    } finally { await epFin(); }
  });

  prueba('EP7', '«Pasar a mensual…» de un esporádico (D-377): en su «⋯» con «Borrar esporádico»; pregunta el tipo (Gestión de redes o Solo contenido), dice qué se lleva y que no se deshace; «Solo contenido» crea su cliente de solo contenido, con su «Sin IVA», y le pasa todo', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    let nuevo = null;
    try {
      await epListo();
      const { e, s1, t } = await epCliente('ep7esp', 'Esporádico EP7', { sinIva: true });
      await epAbre(e.id);
      q('[data-pp="ep-mas"]').click(); const it = await hasta(() => qa('.pp-menu button[data-a]').length ? qa('.pp-menu button[data-a]') : null, 2000, 'su menú');
      igual(it.map(x => x.dataset.a), ['pasar', 'borrar'], 'su «⋯»'); ok(it[1].disabled, '«Borrar esporádico» con cosas');
      it[0].click(); const det = await hasta(() => q('.detail[data-dlg="pp-pasar"]:not([hidden])'), 2000, 'su diálogo');
      const ts = qa('.detail .pp-pas-t [role="radio"]'); igual(ts.map(x => x.textContent), ['Gestión de redes', 'Solo contenido'], 'sus tipos');
      ok(ts[0].getAttribute('aria-checked') === 'true', 'sin «Gestión de redes» de entrada');
      ok(/3 sesiones, 1 tarea, 1 nota y 1 cobro/.test(det.textContent) && /Sin IVA/.test(det.textContent) && /No se deshace/.test(det.textContent), 'lo que dice: ' + det.textContent);
      ts[1].click(); ok(/página de entregas/.test(det.textContent), 'el texto no sigue al tipo');
      q('.detail [data-pp-pasar]').click();
      await hasta(() => M._in.CL.some(c => c.name === 'Esporádico EP7'), 4000, 'el cliente nuevo');
      const c = M._in.CL.find(x => x.name === 'Esporádico EP7'); nuevo = c.id;
      igual([c.servicio, c.sinIva], ['contenido', true], 'su tipo y su IVA');
      await espera(200); ok(!q('.pp-ep') && M.personal.abierta(), 'su página sigue abierta o la página personal se cerró');
      const L = await M.personal.tareas(); igual([L.find(k => k.id === s1.id).clientes.join(), L.find(k => k.id === t.id).cliente], [nuevo, nuevo], 'no le pasa sus sesiones y tareas');
      ok(M.cobros.ver(nuevo).length === 1, 'no le pasa sus cobros');
      igual(W.sessionStorage.getItem('mesa-pp-cvista'), 'mensuales', 'la pestaña sigue recordando «Esporádicos»');
    } finally { await epFin(); if (nuevo) await M.removeClient(nuevo).catch(() => {}); }
  });

  prueba('EP8', 'El nombre en la página de un esporádico (D-377): un clic lo escribe en su sitio; Enter lo guarda; Esc vuelve al de antes; uno repetido no se guarda', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e } = await epCliente('ep8esp', 'Esporádico EP8', { sinCobro: true });
      await epAbre(e.id);
      const h = q('.pp-ep-nom'), r0 = h.getBoundingClientRect();
      h.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, clientX: r0.right - 4, clientY: r0.top + r0.height / 2, detail: 1 }));
      ok(h.isContentEditable && D.activeElement === h, 'un clic no lo escribe');
      h.textContent = 'Renombrado EP8'; tecla('Enter', { en: h }); await hasta(() => M.personal._p.TK.get(e.id).txt === 'Renombrado EP8', 2000, 'Enter no lo guarda');
      await espera(60); ok(!q('.pp-ep-nom').isContentEditable && /Renombrado EP8/.test(q('.pp-ep-nom').textContent), 'sigue escribiéndose');
      const h2 = q('.pp-ep-nom'); h2.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, clientX: r0.left + 8, clientY: r0.top + 8, detail: 1 }));
      h2.textContent = 'Otro'; tecla('Escape', { en: h2 }); await espera(60);
      igual([M.personal._p.TK.get(e.id).txt, q('.pp-ep-nom').textContent], ['Renombrado EP8', 'Renombrado EP8'], 'Esc no vuelve al de antes');
      const h3 = q('.pp-ep-nom'); h3.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, clientX: r0.left + 8, clientY: r0.top + 8, detail: 1 }));
      h3.textContent = M._in.CL[0].name; tecla('Enter', { en: h3 }); await espera(120);
      igual(M.personal._p.TK.get(e.id).txt, 'Renombrado EP8', 'un nombre repetido se guarda');
      // pressing elsewhere keeps it; the focus on it and Enter writes it (the keyboard)
      const h4 = q('.pp-ep-nom'); h4.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, clientX: r0.left + 8, clientY: r0.top + 8, detail: 1 })); h4.textContent = 'Fuera EP8';
      q('.pp-ep-tn').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, cancelable: true })); await hasta(() => M.personal._p.TK.get(e.id).txt === 'Fuera EP8', 2000, 'pulsar fuera no lo guarda');
      await espera(60); const h5 = q('.pp-ep-nom'); h5.focus(); tecla('Enter', { en: h5 }); ok(q('.pp-ep-nom').isContentEditable, 'Enter con el foco en el nombre no lo escribe'); tecla('Escape', { en: q('.pp-ep-nom') }); await espera(40);
    } finally { await epFin(); }
  });

  // ---------- lote 5b de los ajustes de la 4.55: un esporádico en su web (D-378) ----------
  prueba('EV1', 'El ojo de las tareas y notas de un esporádico (D-378): en su página y en su ficha, tachado de serie (las de antes siguen ocultas); un clic lo abre y otro lo tacha, sin abrir la ficha; cambiar su texto lo conserva; va en el archivo y vuelve al importar; una tarea de un mensual no lleva ojo', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, t, n } = await epCliente('ev1esp', 'Esporádico EV1');
      const tm = await M.personal.tarea({ txt: 'Tarea mensual EV1', fecha: '2026-11-24', cliente: CLIENTE });
      await epAbre(e.id);
      const ojoT = () => q(`.pp-ep-tn .pp-tk[data-tid="${t.id}"] [data-pp="tn-ojo"]`), ojoN = () => q(`.pp-ep-tn .pp-pt[data-nid="${n.id}"] [data-pp="tn-ojo"]`);
      ok(ojoT() && ojoT().getAttribute('aria-pressed') === 'false' && /Solo para ti/.test(ojoT().title), 'la tarea no lleva su ojo tachado');
      ok(ojoN() && ojoN().getAttribute('aria-pressed') === 'false', 'la nota no lleva su ojo tachado');
      ok(!('visible' in M.personal._p.TK.get(t.id)), 'una tarea de antes cambia sola');
      ojoT().click(); await hasta(() => M.personal._p.TK.get(t.id).visible === true, 2000, 'que se abra');
      ok(!q('.pp-ov'), 'el ojo abre la ficha');
      await hasta(() => ojoT() && ojoT().getAttribute('aria-pressed') === 'true', 2000, 'su ojo abierto');
      ojoN().click(); await hasta(() => M.personal._p.TK.get(n.id).visible === true, 2000, 'el de la nota');
      ok(!q('.pp-ov'), 'el ojo de la nota abre la ficha');
      await M.personal._p.cambiar(t.id, x => { x.txt = 'Tarea EV1 cambiada'; return x; });
      ok(M.personal._p.TK.get(t.id).visible === true, 'cambiar su texto pierde el ojo');
      // its card: the same eye
      M.personal._p.abrirCard(t.id); const c = await hasta(() => q('.pp-ov .pp-card [data-pp="tn-ojo"]'), 3000, 'el ojo en su ficha');
      ok(c.getAttribute('aria-pressed') === 'true', 'la ficha no dice que lo ve');
      c.click(); await hasta(() => !('visible' in M.personal._p.TK.get(t.id)), 2000, 'tacharlo desde la ficha');
      await hasta(() => (q('.pp-ov .pp-card [data-pp="tn-ojo"]') || {}).getAttribute && q('.pp-ov .pp-card [data-pp="tn-ojo"]').getAttribute('aria-pressed') === 'false', 2000, 'la ficha al día');
      M.personal._p.cerrarCard(true); await espera(60);
      M.personal._p.abrirCard(tm.id); await hasta(() => q('.pp-ov .pp-card'), 3000, 'la ficha de la mensual');
      ok(!q('.pp-ov .pp-card [data-pp="tn-ojo"]'), 'una tarea de un mensual lleva ojo');
      M.personal._p.cerrarCard(true); await espera(60);
      // the file: it goes and comes back
      const x = await M.exportAll({ returnBlob: true }), j = JSON.parse(await x.text());
      igual(j.v, V_ARCHIVO, 'la versión del archivo');
      ok((j.tareas || []).find(y => y.id === n.id).visible === true, 'el ojo no va en el archivo');
      const im = await M.importData(x, { confirm: false }); ok(!im || !im.error, 'importar falla: ' + json(im));
      await M.personal.render(); ok(M.personal._p.TK.get(n.id).visible === true, 'importar le quita el ojo');
      const mal = JSON.parse(JSON.stringify(j)); mal.tareas.find(y => y.id === n.id).visible = 'si';
      const im2 = await M.importData(new W.Blob([JSON.stringify(mal)], { type: 'application/json' }), { confirm: false }); ok(im2 && im2.error, 'un ojo que no es sí o no se importa');
    } finally { await epFin(); }
  });

  prueba('EV2', '«Web del cliente» de un esporádico (D-378): desde su página, aunque haya un tablero detrás; viajan él (servicio «sesiones», sin acuerdo), sus sesiones con fecha y el ojo abierto con lo que ve de cada una (nunca un apartado tachado o vacío), sus tareas y notas con el ojo abierto y sus cobros; su propio nombre no es «otro cliente» y el de otro sí; ocultar una tarea la quita', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s1, s2, t, n } = await epCliente('ev2esp', 'Esporádico EV2');
      await M.personal._p.hacer([{ id: 'ev2otro', despues: { id: 'ev2otro', tipo: 'esporadico', txt: 'Estudio Brezo', creada: '2026-10-01T09:00:00.000Z', at: new Date().toISOString() } }]);
      await M.personal._p.cambiar(s1.id, x => { const g = id => x.sesion.apartados.find(a => a.id === id); if (g('orden')) g('orden').texto = 'ORDEN-EV2'; const no = x.sesion.apartados.find(a => a.visible === false && 'texto' in a); if (no) no.texto = 'TACHADO-EV2'; return x; });
      await M.personal._p.cambiar(t.id, x => { x.visible = true; return x; });
      await M.personal._p.cambiar(n.id, x => { x.txt = 'NOTA-OCULTA-EV2'; return x; });
      await epAbre(e.id);
      await conWeb(async sv => {
        wbSesion(); await espera(60);
        const P = await M.web.paquete(); ok(P && !P.error, 'el paquete: ' + json(P && P.error));
        igual([P.cliente.id, P.cliente.nombre, P.cliente.servicio, P.cliente.pago, P.cliente.paquete], [e.id, 'Esporádico EV2', 'sesiones', null, null], 'el cliente');
        igual(P.sesiones.map(x => x.nombre).sort(), ['Pasada ev2esp', 'Reunión ev2esp'], 'sus sesiones con fecha y el ojo abierto');
        const c1 = P.sesiones.find(x => x.id === s1.id).contenido;
        ok(c1.some(a => a.id === 'orden' && a.texto === 'ORDEN-EV2'), 'lo que ve de la sesión: ' + json(c1));
        ok(!json(P).includes('TACHADO-EV2') && !json(P).includes('NOTA-OCULTA-EV2'), 'viaja un apartado tachado o una nota oculta');
        igual((P.tareasNotas || []).map(x => [x.id, x.tipo, x.fecha]), [[t.id, 'tarea', '2026-11-24']], 'sus tareas y notas con el ojo abierto');
        igual(P.problemas, [], 'su propio nombre sale como otro cliente');
        const r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
        igual(sv.db.clientes.map(x => [x.id, x.servicio]), [[e.id, 'sesiones']], 'solo él va a la web (nada del tablero de detrás)');
        igual(sv.db.sesiones.filter(x => x.cliente_id === e.id).length, 2, 'sus sesiones en la web');
        ok(sv.db.sesiones.find(x => x.id === s1.id).contenido.some(a => a.texto === 'ORDEN-EV2') && Array.isArray(sv.db.sesiones.find(x => x.id === s1.id).fotos), 'lo que ve de la sesión en la web');
        igual(sv.db.tareas_notas.map(x => x.id), [t.id], 'su tarea en la web');
        igual(sv.db.publicaciones.length, 0, 'se enviaron publicaciones');
        ok(!json(sv.db).includes('NOTA-OCULTA-EV2') && !json(sv.db).includes('TACHADO-EV2'), 'llegó algo oculto');
        // another client's name in what it sees: not sent
        await M.personal._p.cambiar(t.id, x => { x.txt = 'Llamar a Estudio Brezo'; return x; });
        const P2 = await M.web.paquete(); ok(P2.problemas.length > 0, 'el nombre de otro esporádico no se para');
        await M.personal._p.cambiar(t.id, x => { x.txt = 'Tarea ev2esp'; delete x.visible; return x; });
        const r2 = await M.web.enviar(); ok(r2.ok, 'no se envió otra vez: ' + json(r2));
        igual(sv.db.tareas_notas.length, 0, 'una tarea tachada sigue en la web');
      });
    } finally { await epFin(); }
  });
  prueba('EV3', 'La conversación de una sesión de un esporádico (D-378): lo que comenta llega a la pastilla de su página («Del cliente», una fila por sesión) y, en la hoja de la sesión, a «Del cliente», arriba de la columna derecha; abrirla lo da por leído; Kevin responde y lo marca como resuelto; como lo ve el cliente, sus comentarios al pie y solo para leer', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s1 } = await epCliente('ev3esp', 'Esporádico EV3');
      await M.personal._p.cambiar(s1.id, x => { const g = x.sesion.apartados.find(a => a.id === 'orden'); if (g) g.texto = 'Orden EV3'; return x; });
      await epAbre(e.id);
      await conWeb(async sv => {
        wbSesion(); await espera(60);
        ok((await M.web.enviar()).ok, 'no se envió');
        sv.db.comentarios_sesion.push({ id: 'cs1', cliente_id: e.id, sesion: s1.id, texto: 'COMENTARIO-EV3', autor_nombre: 'Ana', de_kevin: false, hora: new Date().toISOString(), resuelto: null });
        await M.web.leerSes(e.id); await M.personal.render(); await espera(80);
        const pil = await hasta(() => q('.pp-ep .cal .cvenc'), 3000, 'la pastilla en su página');
        ok(/del cliente/.test(pil.title), 'la pastilla no dice «del cliente»: ' + pil.title);
        pil.click(); const d = await hasta(() => q('.detail:not([hidden])[data-dlg="venc"]'), 3000, 'su lista');
        const b = d.querySelector(`[data-cal="av-ses"][data-id="${s1.id}"]`); ok(b && /Pasada ev3esp/.test(b.textContent), 'la fila de la sesión');
        b.click(); const sec = await hasta(() => q(`.pp-ov .webdel[data-web-ses="${s1.id}"]`), 3000, '«Del cliente» en su hoja');
        await hasta(() => /COMENTARIO-EV3/.test(sec.textContent), 3000, 'su comentario');
        ok(sec.closest('[data-col="der"]') || sec.closest('.pp-hj-col.una, .pp-hj-cols.una'), 'no va en la columna derecha (o en la única)');
        await espera(60); igual(M.web.sinLeerSes(e.id, s1.id), 0, 'abrirla no lo da por leído');
        const ta = sec.querySelector('.webta'); ta.value = 'RESPUESTA-EV3'; ta.dispatchEvent(new W.Event('input', { bubbles: true }));
        sec.querySelector('.webenv').focus(); sec.querySelector('.webenv').click(); await hasta(() => sv.db.comentarios_sesion.some(x => x.texto === 'RESPUESTA-EV3'), 3000, 'su respuesta');   // as a real click: the focus on the button
        await hasta(() => D.activeElement && D.activeElement.matches(`.pp-ov .webdel[data-web-ses="${s1.id}"] .webta`), 3000, 'el foco tras «Responder», en su campo');
        igual(sv.db.comentarios_sesion.find(x => x.texto === 'RESPUESTA-EV3').sesion, s1.id, 'la respuesta en otra sesión');
        const res = await hasta(() => q(`.pp-ov .webdel[data-web-ses="${s1.id}"] .webres`), 3000, '«Marcar como resuelto»');
        res.click(); await hasta(() => sv.db.comentarios_sesion.find(x => x.id === 'cs1').resuelto, 3000, 'resuelto');
        // as the client sees it: its comments at the foot, to read
        const vb = q('.pp-ov [data-hj="vista"]'); vb.click();
        const ro = await hasta(() => q(`.pp-ov .pp-hj-com[data-web-ses="${s1.id}"]`), 3000, 'sus comentarios como lo ve el cliente');
        await hasta(() => /COMENTARIO-EV3/.test(ro.textContent) && /RESPUESTA-EV3/.test(ro.textContent), 3000, 'la conversación');
        ok(!ro.querySelector('textarea, .webres'), 'como lo ve el cliente se escribe o se resuelve');
        igual([W.getComputedStyle(ro).borderTopStyle, W.getComputedStyle(ro.querySelector('ol')).listStyleType, W.getComputedStyle(ro.querySelector('h3')).fontWeight], ['solid', 'none', '800'], 'sus comentarios sin su estilo (como los de una publicación)');   // al día a propósito (D-740): la cabecera de un bloque, en 800
        M.personal._p.cerrarCard(true);
      });
    } finally { await epFin(); }
  });

  prueba('EV4', 'La «Vista cliente» de un esporádico (D-378): en su cabecera; enseña lo que ve en su web: «Tus sesiones» (con fecha y el ojo abierto, próximas y pasadas) con su calendario (solo esas, sin pastilla ni arrastre), sus tareas y notas con el ojo abierto (para leer) y «Tus pagos»; una sesión se abre como la ve el cliente, fija; apagarla vuelve a su página; salir de la página la apaga', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s1, s2, s3, t, n } = await epCliente('ev4esp', 'Esporádico EV4');
      await M.personal._p.cambiar(s2.id, x => { x.sesion.visible = false; return x; });   // la reunión, oculta
      await M.personal._p.cambiar(t.id, x => { x.visible = true; return x; });
      await M.personal.tarea({ txt: 'Oculta EV4', fecha: '2026-11-25', cliente: e.id });
      await M.personal._p.cambiar(s1.id, x => { x.sesion.apartados = x.sesion.apartados.filter(a => a.id !== 'planos'); x.sesion.apartados.push({ id: 'planos', visible: true, pestanas: [{ id: 'ev4pt', nombre: 'Planos', items: [{ id: 'ev4pi', titulo: 'Plano EV4', texto: '', fotos: [], enlaces: [] }] }] }); return x; });   // a shot without reference
      await epAbre(e.id);
      const sw = q('.pp-ep-cab [data-pp="ep-vc"]'); ok(sw && !sw.checked, 'sin «Vista cliente» en su cabecera');
      const x0 = sw.closest('label').getBoundingClientRect().right;
      sw.click(); const pg = await hasta(() => q('.pp-ep.vc'), 3000, 'su «Vista cliente»');
      ok(Math.abs(q('.pp-ep.vc [data-pp="ep-vc"]').closest('label').getBoundingClientRect().right - x0) < 2, 'el interruptor se mueve al pulsarlo');
      ok(!pg.querySelector('[data-pp="ep-nuevo"], [data-pp="ep-mas"], [data-pp="tn-ojo"], [data-pp="ep-volver"]'), 'en su «Vista cliente» se puede editar');
      igual(qa('.pp-ep.vc .pp-ep-citas .pp-ep-vs').map(b => b.dataset.id), [s1.id], 'sus sesiones: con fecha y el ojo abierto');
      ok(/Tus sesiones/.test(pg.textContent) && /Tus pagos|Tu plan/.test(q('.pp-ep.vc .pp-ep-vpg').textContent), 'sus títulos: ' + pg.textContent.slice(0, 120));
      igual(W.getComputedStyle(q('.pp-ep.vc .pp-ep-vpg h2')).marginBottom, '12px', '«Tus pagos» pegado a su primera fila');
      igual(qa('.pp-ep.vc .pp-ep-vt .pp-ep-vx').map(x => x.textContent), ['Tarea ev4esp'], 'sus tareas: solo la del ojo abierto');
      ok(!pg.querySelector('.pp-ep-vn') && /Sin notas/.test(pg.textContent), 'su nota oculta sale');
      await hasta(() => json([...new Set(qa('.pp-ep.vc .side > .cal .chip[data-ses]').map(c => c.dataset.ses))]) === json([s1.id]), 3000, 'el calendario: solo lo que ve');
      ok(!q('.pp-ep.vc .cal .cavw .cvenc, .pp-ep.vc .cal .cavw'), 'la pastilla en su «Vista cliente»');
      q(`.pp-ep.vc [data-pp="ep-vses"][data-id="${s1.id}"]`).click();
      const hj = await hasta(() => q('.pp-ov .pp-hj.vc'), 3000, 'la sesión como la ve el cliente');
      ok(!hj.querySelector('[data-hj="vista"]') && !hj.querySelector('.pp-ck'), 'se puede salir de «Ver como el cliente» o marcarla');
      ok(/Plano EV4/.test(hj.textContent) && !hj.querySelector('.pp-pl-sin'), 'como la ve el cliente, un plano sin referencia dice «Sin referencia» (lo vacío, D-228)');
      M.personal._p.cerrarCard(true); await espera(60);
      const ch = q(`.pp-ep.vc .side > .cal .chip[data-ses="${s1.id}"]`); ch.click();
      await hasta(() => q('.pp-ov .pp-hj.vc'), 3000, 'desde el calendario, también fija'); M.personal._p.cerrarCard(true); await espera(60);
      q('.pp-ep.vc [data-pp="ep-vc"]').click(); await hasta(() => q('.pp-ep:not(.vc) [data-pp="ep-nuevo"]'), 3000, 'apagarla vuelve a su página');
      q('.pp-ep-cab [data-pp="ep-vc"]').click(); await hasta(() => q('.pp-ep.vc'), 3000, 'otra vez');
      M.personal._p.salirEsp(); await espera(60); await epAbre(e.id); ok(!q('.pp-ep.vc'), 'volver a su página sigue en «Vista cliente»');
    } finally { await epFin(); }
  });

  prueba('EV5', '«Pasar a mensual» se lleva su web (D-378): el cliente mensual nuevo conserva su identificador, así su cuenta, sus comentarios y sus facturas siguen; su página deja de ser la de un esporádico', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    let nuevo = null;
    try {
      await epListo();
      const { e } = await epCliente('ev5esp', 'Esporádico EV5');
      await epAbre(e.id);
      ok(M.personal._p.espWeb() === e.id, 'su web no es la de su página');
      q('[data-pp="ep-mas"]').click(); const it = await hasta(() => qa('.pp-menu button[data-a]').length ? qa('.pp-menu button[data-a]') : null, 2000, 'su menú');
      it[0].click(); await hasta(() => q('.detail[data-dlg="pp-pasar"]:not([hidden])'), 2000, 'su diálogo');
      q('.detail [data-pp-pasar]').click();
      await hasta(() => M._in.CL.some(c => c.name === 'Esporádico EV5'), 4000, 'el cliente nuevo');
      const c = M._in.CL.find(x => x.name === 'Esporádico EV5'); nuevo = c.id;
      igual(c.id, e.id, 'el cliente mensual no conserva su identificador');
      ok(!M.personal._p.espCli(e.id) && M.personal._p.espWeb() == null, 'sigue como esporádico');
    } finally { await epFin(); if (nuevo) await M.removeClient(nuevo).catch(() => {}); }
  });

  prueba('EV6', 'Lo arreglado tras la revisión del lote 5b (D-378): su nombre de pila no es «otro cliente» aunque lo comparta otro esporádico; una foto de una sesión que aún no ha bajado para el envío; más de 100 fotos a la vista, un aviso; el comentario de una sesión que ya no está no se queda en su pastilla; las filas de Tareas con su ojo, en una línea; una tarea sin hacer no lleva ojo; otro cliente cierra su ojo; pasado a «Solo contenido», su web es la de su página nueva', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    let nuevo = null;
    try {
      await epListo();
      const T = M.personal._p, { e, s1, t } = await epCliente('ev6esp', 'Laura Gómez');
      await T.hacer([{ id: 'ev6otra', despues: { id: 'ev6otra', tipo: 'esporadico', txt: 'Laura Pérez', creada: '2026-10-01T09:00:00.000Z', at: new Date().toISOString() } }]);
      await T.cambiar(t.id, x => { x.txt = 'Boda de Laura en la cala'; x.visible = true; return x; });
      await epAbre(e.id);
      // the eye's column in its tasks, whatever the order personal.js and sesiones.js load in
      const fila = await hasta(() => q('.pp-ep-tn .pp-tk.pp-tg.con-ojo'), 3000, 'una fila con su ojo'), cols = W.getComputedStyle(fila).gridTemplateColumns;
      igual(cols.split(' ').length, 4, 'las columnas de una fila con ojo: ' + cols);
      ok(fila.querySelector('.pp-tn-ojo').getBoundingClientRect().bottom < fila.getBoundingClientRect().top + 40, 'el ojo baja a otra línea');
      // a task not made yet: no eye
      q('.pp-ep [data-pp="ep-nuevo"]').click(); (await hasta(() => q('.pp-menu [data-a="ep-tarea"]'), 3000, 'el menú')).click(); await hasta(() => q('.pp-ov .pp-card'), 3000, 'la tarea nueva');
      ok(!q('.pp-ov .pp-card .pp-tn-ojo'), 'una tarea sin hacer lleva ojo'); T.cerrarCard(true); await espera(60);
      await conWeb(async sv => {
        wbSesion(); await espera(60);
        const P = await M.web.paquete(); ok(P && !P.error, 'el paquete: ' + json(P && P.error));
        igual(P.problemas, [], 'su nombre de pila, el de otro esporádico, sale como otro cliente');
        // a photo of what it sees that hasn't come down from the cloud yet
        await M._in.idbPut('tfotos', 'ev6foto', { id: 'ev6foto', w: 10, h: 10, sesion: s1.id, t: Date.now() });
        await T.cambiar(s1.id, x => { const m = x.sesion.apartados.find(a => a.id === 'mood'); m.visible = true; m.grupos = [{ id: 'ev6g', nombre: 'Luz', modo: 'linea', fotos: ['ev6foto'] }]; return x; });
        const P3 = await M.web.paquete(); ok((P3.sesiones.find(x => x.id === s1.id)._fotos || []).includes('ev6foto'), 'la foto no va en lo que ve');
        const r3 = await M.web.enviar(); ok(!r3.ok && /aún no ha bajado/.test(json(r3)), 'una foto que no ha bajado se envía sin ella: ' + json(r3));
        // more than 100 photos in view
        await T.cambiar(s1.id, x => { x.sesion.apartados.find(a => a.id === 'mood').grupos[0].fotos = Array.from({ length: 101 }, (_, i) => 'ev6f' + i); return x; });
        const P4 = await M.web.paquete(); ok((P4.demasiadas || []).some(m => /101 fotos/.test(m)) && !P4.problemas.some(m => /fotos/.test(m)), 'más de 100 fotos a la vista no avisa, o avisa como «otro cliente»: ' + json([P4.demasiadas, P4.problemas]));
        const r4 = await M.web.enviar(); ok(!r4.ok && /101 fotos/.test(json(r4)) && !/otro cliente/.test(json(r4)), 'su envío no dice por qué: ' + json(r4)); M._in.closeDetail();
        await T.cambiar(s1.id, x => { x.sesion.apartados.find(a => a.id === 'mood').grupos = []; return x; }); await M._in.idbDel('tfotos', 'ev6foto');
        // a comment of a session that isn't in the Mesa: nothing to open, not in its pill
        sv.db.comentarios_sesion.push({ id: 'cs6', cliente_id: e.id, sesion: 'ss-no-esta', texto: 'X', autor_nombre: 'Laura', de_kevin: false, hora: new Date().toISOString(), resuelto: null });
        await M.web.leerSes(e.id); await M.personal.render(); await espera(150);
        const pil = q('.pp-ep .cal .cvenc'); ok(!pil || !/del cliente/.test(pil.title), 'el comentario de una sesión que ya no está, en su pastilla: ' + (pil && pil.title));
        // passed to «Solo contenido» with its id: its web is its new page's
        await M.web.paquete();
        q('.pp-ep [data-pp="ep-mas"]').click(); const it = await hasta(() => qa('.pp-menu button[data-a]').length ? qa('.pp-menu button[data-a]') : null, 2000, 'su menú');
        it[0].click(); await hasta(() => q('.detail[data-dlg="pp-pasar"]:not([hidden])'), 2000, 'su diálogo');
        q('.detail .pp-pas-t [data-k="contenido"]').click(); q('.detail [data-pp-pasar]').click();
        await hasta(() => M._in.CL.some(c => c.id === e.id), 4000, 'el cliente nuevo'); nuevo = e.id;
        T.salirEsp(); paginaCerrada(); await espera(60);
        const ri = await M.openClient(e.id);
        await hasta(() => M._in.contCli() === e.id && !M._in.S, 4000, 'su página de solo contenido: ' + json(ri) + ' ' + json(M.status()));
        const P5 = await M.web.paquete(); ok(P5 && !P5.error && !P5.esporadico && P5.cliente.servicio === 'contenido', 'su web tras pasar: ' + json(P5 && (P5.error || P5.cliente)));
      });
      // another client: its eye closes
      const t2 = await M.personal.tarea({ txt: 'Otra ev6', fecha: '2026-11-24', cliente: 'ev6otra' }); await T.cambiar(t2.id, x => { x.visible = true; return x; });
      const re = await M.personal.editar(t2.id, 'cliente', CLIENTE); ok(re && !re.error, 'cambiar su cliente: ' + json(re));
      ok(!(await M._in.idbGet('tareas', t2.id)).visible, 'otro cliente ve una tarea cuyo ojo nunca abrió');
    } finally { await epFin(); if (nuevo) await M.removeClient(nuevo).catch(() => {}); }
  });

  // ---------- Cambios Mesa 5.0, lote 1: arreglos rápidos (D-395 a D-403) ----------
  prueba('XA1', '«Exportar» lleva sus avisos dentro de su ventana, arriba y fijos mientras está abierta (a los 15 s siguen): el editor con cambios sin aplicar y, con la nube encendida, las fotos sin original; su «Listo» lo dice; sin nada que avisar, ninguno (D-395)', async () => {
    await cpSembrar(); await hasta(() => M.libre, 8000, 'libre.js');
    const N = M._in.NUBE, act = N.activa, L = M.libre, ab = L.abierto, pe = L.pendiente;
    const sb = await foto('xa1.jpg', 700, 700);
    await M._in.idbPut('files', 'f-xa1', { name: 'xa1.jpg', size: sb.size, type: 'image/jpeg', w: 700, h: 700, lastModified: 0, blob: sb, thumb: sb, de: CLIENTE, copia: true });
    // las que no tienen su original en este almacén: la suya y las que hayan dejado otras pruebas (cuenta como copia.js)
    const nSin = (await M._in.idbAll('files')).filter(v => v && (v.copia || (M._in.esRefNube && M._in.esRefNube(v.blob)))).length;
    try {
      L.abierto = () => true; L.pendiente = () => true; N.activa = true;
      const t0 = Date.now(), p = M.copia.exportar();
      const d = await hasta(() => fxDlg(), 4000, 'la ventana de Exportar');
      N.activa = act; L.abierto = ab; L.pendiente = pe;
      const avs = () => [...d.querySelectorAll('.cp-avl > .cp-avs')].map(x => x.textContent);
      let a = avs();
      igual(a.length, 2, 'los avisos dentro de la ventana: ' + json(a) + ' · avisos sueltos: ' + fxToasts());
      ok(/cambios sin aplicar: no van en la copia/.test(a[0]) && (nSin === 1 ? /una foto solo tiene su copia de 2560 px/.test(a[1]) && /no lleva su original/.test(a[1]) : new RegExp(`${nSin} fotos solo tienen su copia de 2560 px`).test(a[1])), 'lo que dicen: ' + json(a) + ' (sin original: ' + nSin + ')');
      const c = d.querySelector('.cp-avl'); ok(c && c.previousElementSibling && c.previousElementSibling.matches('h3'), 'los avisos no van arriba, bajo el título');
      const r = await p; ok(r && r.ok, 'no se preparó: ' + json(r));
      ok(new RegExp(`^Listo, sin ${nSin === 1 ? 'un original' : nSin + ' originales'}: descarga cada archivo\\.`).test(fxEstado()), 'el «Listo» no dice que va sin originales: ' + fxEstado());
      // con fotos sin original no dice «Todo a su tamaño original», y el lector lee los avisos al abrir (revisión estética en frío)
      ok(!/Todo a su tamaño original/.test(d.textContent) && /a su mayor tamaño en este ordenador/.test(d.textContent), 'dice «Todo a su tamaño original» sin los originales');
      igual(d.querySelector('.card').getAttribute('aria-describedby'), 'cp-exp-av', 'la ventana no se describe con sus avisos');
      const falta = 15000 - (Date.now() - t0); if (falta > 0) await espera(falta);
      ok(fxDlg() === d && avs().length === 2 && getComputedStyle(c).display !== 'none' && c.getBoundingClientRect().height > 20, 'a los 15 s ya no se leen: ' + json(avs()));
      M._in.closeDetail(); await espera(60);
      // nada que avisar: ningún aviso y el «Listo» de siempre
      const r2 = await M.copia.exportar(); ok(r2 && r2.ok, 'no se preparó la segunda: ' + json(r2));
      ok(fxDlg() && !fxDlg().querySelector('.cp-avl'), 'sin nada que avisar salen avisos');
      ok(/^Listo: descarga cada archivo\./.test(fxEstado()), 'el «Listo» de siempre: ' + fxEstado());
    } finally { N.activa = act; L.abierto = ab; L.pendiente = pe; await M._in.idbDel('files', 'f-xa1').catch(() => {}); await cpFin(); }
  });

  prueba('XA2', 'El pie del menú del símbolo («Este navegador no garantiza conservar los datos…») solo sale con la nube apagada; con ella encendida, ni el pie ni su descripción (D-396)', async () => {
    await tablero([pub(1)]);
    const st = W.navigator.storage, N = M._in.NUBE, act = N.activa;
    try {
      st.persisted = async () => false; st.persist = async () => false;
      await M._test.persistencia(true);
      let m = mcAbrir(); ok(m && m.querySelector('.nota') && m.getAttribute('aria-describedby'), 'con la nube apagada falta el pie'); mcCerrar(); await espera(20);
      N.activa = true;
      m = mcAbrir(); ok(m, 'sin el menú');
      ok(!m.querySelector('.nota') && !/no garantiza conservar/.test(m.textContent) && !m.getAttribute('aria-describedby'), 'con la nube encendida sigue el pie: ' + m.textContent);
      ok([...m.querySelectorAll('[role="menuitem"]')].some(b => /Exportar/.test(b.textContent)), 'el menú perdió «Exportar…»');
      mcCerrar(); await espera(20);
    } finally { N.activa = act; delete st.persisted; delete st.persist; await M._test.persistencia(false); }
  });

  prueba('XA3', '⌘Z tras elegir una fecha o una hora en la ventana de una publicación, con el cursor aún en su campo, la deshace al momento en un solo paso y ⇧⌘Z la rehace; con texto tecleado sin confirmar, ⌘Z es del campo (D-397)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('xa3.jpg')]);
    await hasta(() => M.controles, 4000, 'controles.js');
    const dia = () => M._in.localDay(slot('r1').date), hora = () => M._in.localTime(slot('r1').date);
    const zEn = (el, sh) => { const e = new W.KeyboardEvent('keydown', { key: 'z', metaKey: true, shiftKey: !!sh, bubbles: true, cancelable: true }); el.dispatchEvent(e); return e.defaultPrevented; };
    try {
      M._in.openDetail('r1', 0);
      let nat = await hasta(() => q('.detail .dtin') && gem(q('.detail .dtin')) && q('.detail .dtin'), 3000, 'la fecha con su campo');
      let inp = gem(nat).querySelector('input.mx-in'); const d0 = dia(), h0 = hora();
      enfocar(inp); inp.click();
      const pop = await hasta(() => capa(), 1000, 'el calendario');
      pop.querySelector('.mx-d[data-v="2026-11-24"]').click();
      await hasta(() => dia() === '2026-11-24', 1000, 'el día pulsado');
      await espera(40); ok(D.activeElement === inp || (D.activeElement && D.activeElement.classList.contains('mx-in')), 'el cursor no vuelve al campo tras elegir');
      ok(zEn(D.activeElement), '⌘Z con el cursor en el campo no lo atiende la Mesa');
      await hasta(() => dia() === d0, 1500, '⌘Z no deshace la fecha al momento (' + dia() + ')');
      igual(hora(), h0, 'la hora cambió con el ⌘Z');
      await espera(40); zEn(gem(q('.detail .dtin')).querySelector('input.mx-in'), true);   // en el campo mismo, aunque la ventana se haya redibujado (revisión en frío)
      await hasta(() => dia() === '2026-11-24', 1500, '⇧⌘Z con el cursor en el campo no la rehace');
      // la hora, elegida en su lista
      nat = await hasta(() => q('.detail .tmin') && gem(q('.detail .tmin')) && q('.detail .tmin'), 3000, 'la hora con su campo');
      inp = gem(nat).querySelector('input.mx-in'); enfocar(inp); inp.click();
      const lst = await hasta(() => capa(), 1000, 'la lista de horas');
      const o = [...lst.querySelectorAll('.mx-o')].find(x => x.textContent.trim() === '18:30'); ok(o, 'sin las 18:30'); o.click();
      await hasta(() => hora() === '18:30', 1000, 'la hora elegida');
      await espera(40); ok(zEn(D.activeElement), '⌘Z tras la hora no lo atiende la Mesa');
      await hasta(() => hora() === h0, 1500, '⌘Z no deshace la hora (' + hora() + ')');
      igual(dia(), '2026-11-24', 'el ⌘Z de la hora tocó el día');
      // texto tecleado sin confirmar: el ⌘Z es del campo
      nat = q('.detail .dtin'); inp = gem(nat).querySelector('input.mx-in'); enfocar(inp);
      inp.value = '9/11'; inp.dispatchEvent(new W.Event('input', { bubbles: true }));
      ok(!zEn(inp), 'con texto sin confirmar, la Mesa se quedó el ⌘Z');
      igual([dia(), hora()], ['2026-11-24', h0], 'con texto sin confirmar, ⌘Z deshizo en la Mesa');
    } finally { M._in.closeDetail(); }
  });

  prueba('XA4', '⌘Z tras elegir la fecha de una tarea en su tarjeta, con el cursor aún en el campo, la deshace al momento (el ⌘Z de la página personal, D-397)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta();
      const t = await M.personal.tarea({ txt: 'Tarea xa4', fecha: '2026-10-08' }); await M.personal.render();
      const fe = async () => ((await M.personal.tareas()).find(k => k.id === t.id) || {}).fecha;
      M.personal._p.abrirCard(t.id);
      ppRaton(await hasta(() => ppCard() && ppCard().querySelector('[data-pp="lfecha"]'), 3000, 'la tarjeta'), 'click', 1); await espera(350);   // su fecha, en edición (D-182)
      const nat = await hasta(() => ppCard() && ppCard().querySelector('.pp-cfecha'), 3000, 'la tarjeta con su fecha');
      const inp = gem(nat).querySelector('input'); enfocar(inp); inp.click();
      const pop = await hasta(() => q('.mx-calpop'), 3000, 'el calendario de la fecha');
      pop.querySelector('.mx-d[data-v="2026-10-14"]').click();
      await hasta(async () => (await fe()) === '2026-10-14', 3000, 'el día pulsado');
      await espera(60);
      const a = D.activeElement; ok(a && a.classList.contains('mx-in'), 'el cursor no se queda en el campo: ' + (a && a.className));
      const e = new W.KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true }); a.dispatchEvent(e);
      ok(e.defaultPrevented, '⌘Z con el cursor en el campo no lo atiende la página');
      await hasta(async () => (await fe()) === '2026-10-08', 3000, '⌘Z no deshace la fecha de la tarea');
      // la de «Nueva tarea» no es un paso: su ⌘Z sigue siendo del campo y no deshace nada de la página
      if (q('.mx-calpop.on')) { ppTecla('Escape'); await hasta(() => !q('.mx-calpop.on'), 3000, 'cerrar el calendario'); }
      if (ppCard()) { ppTecla('Escape'); await hasta(() => !ppCard(), 3000, 'cerrar la tarjeta'); }
      if (!M.personal.abierta()) await paginaAbierta();
      await ppClic('.pp-tabs [data-p="tareas"]');
      (await hasta(() => q('[data-pp="nfecha"]'), 3000, 'la fecha de «Nueva tarea»')).click(); const pn = await hasta(() => q('.mx-calpop.on:not(.fuera)'), 3000, 'el calendario de «Nueva tarea»');
      pn.querySelector('.mx-d:not(.otro):not(:disabled)').click(); await espera(120);
      const an = D.activeElement, en = new W.KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true });
      (an && an.classList.contains('mx-in') ? an : M.controles.gemelo(q('.pp-nfecha')).querySelector('input')).dispatchEvent(en);
      ok(!en.defaultPrevented, '⌘Z en la fecha de «Nueva tarea» lo atiende la página'); await espera(150);
      igual(await fe(), '2026-10-08', '⌘Z en «Nueva tarea» deshizo algo de la página');
    } finally { ppTecla('Escape'); await espera(60); ppTecla('Escape'); await espera(60); paginaCerrada(); await sinTareas(); }
  });

  prueba('XA5', 'Las flechas ‹ › del calendario llegan a los meses de todos los tableros del cliente, como su cabecera: un tablero por mes (sep–dic), desde noviembre › llega a diciembre cambiando de tablero; ‹ vuelve; antes del primero, el mes anterior de solo lectura; con una ventana abierta no cambia de tablero y lo dice; en «Vista cliente», igual (D-398)', async () => {
    const meses = ['2026-09', '2026-10', MES, '2026-12'], key = m => `${CLIENTE}-${m}`;
    const flecha = d => q(`.side > .cal .cnav [data-cal="${d}"]`);
    const pulsa = async d => { const b = flecha(d); ok(b && !b.disabled, `la flecha ${d} no se puede pulsar (${calMes()})`); const de = calMes(); b.click(); await espera(60); await hasta(() => !M._in.switching() && calMes() !== de, 4000, 'el cambio'); };
    const cli = on => { const t = q('.clientToggle'); if (t.checked === on) return; t.checked = on; t.dispatchEvent(new W.Event('change', { bubbles: true })); };
    try {
      await limpiar();
      for (const m of meses) { await M.init({ client: CLIENTE, clientName: NOMBRE, month: m, cycleDay: 1, slots: [fcSlot('xa5-' + m.slice(5), m.slice(5) + '.1', 10, m)], past: [], force: true }); await M.flush(); }
      await M.open(key(MES)); await M.flush(); await hasta(() => (calMes() || '').toLowerCase() === 'noviembre 2026', 3000, 'noviembre');
      igual([M._in.S.key, calMes() && calMes().toLowerCase()], [key(MES), 'noviembre 2026'], 'el calendario en noviembre');
      await pulsa('next');
      igual([M._in.S.key, M._in.mesActivo.lee(), calMes().toLowerCase()], [key('2026-12'), '2026-12', 'diciembre 2026'], '› desde noviembre no llega a diciembre');
      ok(flecha('next') && flecha('next').disabled, '› sigue encendida en el último mes');
      await pulsa('prev'); igual([M._in.S.key, calMes().toLowerCase()], [key(MES), 'noviembre 2026'], '‹ no vuelve a noviembre');
      await pulsa('prev'); await pulsa('prev');
      igual([M._in.S.key, calMes().toLowerCase()], [key('2026-09'), 'septiembre 2026'], '‹ no llega a septiembre');
      await pulsa('prev'); igual([M._in.S.key, M._in.mesActivo.lee(), calMes().toLowerCase()], [key('2026-09'), '2026-09', 'agosto 2026'], 'antes del primer tablero, el mes anterior de solo lectura');
      ok(flecha('prev').disabled, '‹ encendida sin más meses');
      await pulsa('next'); igual([M._in.S.key, calMes().toLowerCase()], [key('2026-09'), 'septiembre 2026'], '› de vuelta en septiembre');
      // los frenos de la cabecera: con una ventana abierta no cambia de tablero y lo dice
      M._in.openDetail('xa5-09', 0); await hasta(() => !q('.detail').hidden, 2000, 'la ventana');
      flecha('next').click(); await espera(300);
      igual(M._in.S.key, key('2026-09'), 'con una ventana abierta cambió de tablero');
      ok(/No se cambia de mes ahora/.test(qa('.toasts > *').map(x => x.textContent).join(' ')), 'no dice por qué no cambia');
      M._in.closeDetail(); await espera(60);
      // «Vista cliente»: un mes por tablero, sus flechas también cambian de tablero
      cli(true); await hasta(() => q('#mesa.client') && flecha('next') && !flecha('next').disabled, 3000, '«Vista cliente»');
      ok(flecha('next') && !flecha('next').disabled, 'en «Vista cliente» no hay › a otro tablero');
      await pulsa('next'); igual([M._in.S.key, calMes().toLowerCase()], [key('2026-10'), 'octubre 2026'], 'en «Vista cliente» › no llega a octubre');
      cli(false); await espera(100);
    } finally { cli(false); M._in.closeDetail(); await limpiar(); }
  });

  prueba('XA6', 'Clic derecho en toda la bandeja de la mesa, nunca el del navegador: su cabecera, la barra de tamaño, la ruta y un hueco dan el menú del hueco; una pestaña, el de su carpeta (sin «Abrir»: ya la abre un clic); la fija, el del hueco; la bandeja del editor sigue igual (D-399)', async () => {
    W.localStorage.setItem('mesa-bandeja-plegada', '0');
    await tablero([pub(1)]);
    const [f] = await M.addFiles([await foto('xa6a.jpg')]);
    const c = M.crearCarpeta('XA6 C').id; await espera(60);
    const menu = el => { if (q('.cpmenu')) tecla('Escape', { en: D.activeElement || D.body }); const ev = new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: 60, clientY: 200, view: W }); el.dispatchEvent(ev); const m = q('.cpmenu'); return { prevenido: ev.defaultPrevented, items: m ? [...m.querySelectorAll('button[data-a]')].map(b => b.dataset.a + (b.disabled ? '-' : '')) : null }; };
    const hueco = ['pegar-', 'nueva', 'subir'];
    try {
      for (const [sel, que] of [['.side > .tray .trayhead', 'la cabecera'], ['.side > .tray .trayhead b', 'el título'], ['.side > .tray .ttam input', 'la barra de tamaño'], ['.side > .tray .tbody', 'un hueco']]) {
        const el = await hasta(() => q(sel), 2000, que), r = menu(el);
        ok(r.prevenido, `${que}: sale el menú del navegador`); igual(r.items, hueco, `${que}: no es el menú del hueco`);
      }
      // dentro de la carpeta: la ruta (← Volver) también
      M._in.trayAbrir(c); await espera(80);
      let r = menu(await hasta(() => q('.side > .tray .cpvolver'), 2000, 'la ruta'));
      ok(r.prevenido, 'la ruta: sale el menú del navegador'); igual(r.items, hueco, 'la ruta: no es el menú del hueco');
      // una pestaña de una carpeta: el de su carpeta, sin «Abrir»; la fija, el del hueco
      M._in.trayAbrir(null); await espera(60); M._in.pestNueva(c); await espera(80);
      const tab = await hasta(() => q('.side > .tray .cptab:not(.fija)'), 2000, 'la pestaña de la carpeta');
      r = menu(tab); ok(r.prevenido, 'una pestaña: sale el menú del navegador');
      igual(r.items, ['copiar', 'pegar-', 'borrar', 'nueva', 'subir'], 'una pestaña: no es el menú de su carpeta sin «Abrir»');
      r = menu(q('.side > .tray .cptab.fija')); igual(r.items, hueco, 'la pestaña fija: no es el menú del hueco');
      // con la de la carpeta en uso, el menú de la fija actúa donde está ella (la raíz), no en la carpeta abierta (revisión en frío)
      igual(M._in.trayCarpeta, c, 'la pestaña de la carpeta no está en uso');
      q('.cpmenu button[data-a="nueva"]').click(); await hasta(() => q('.detail form[data-form="cp-nueva"]'), 2000, '«Nueva carpeta…»');
      ok(!/Dentro de/.test(q('.detail').textContent), '«Nueva carpeta…» de la fija la crea dentro de la carpeta abierta: ' + q('.detail').textContent.slice(0, 80));
      M._in.closeDetail(); await espera(60);
      // una foto y una carpeta, como antes
      M._in.trayAbrir(null); await espera(60); M._in.pestIr('fija'); await espera(60);
      r = menu(await hasta(() => q(`.side > .tray .tcarpeta[data-id="${c}"]`), 2000, 'la carpeta'));
      igual(r.items, ['abrir', 'pestana', 'copiar', 'pegar-', 'borrar', 'nueva', 'subir'], 'una carpeta: su menú cambió');
      tecla('Escape', { en: D.activeElement || D.body }); await espera(30);
    } finally { if (q('.cpmenu')) tecla('Escape', { en: D.activeElement || D.body }); await espera(30); }
  });

  prueba('XA7', 'El interruptor «Vista cliente» de la página de un esporádico no cambia de sitio al encenderlo ni al apagarlo, a 1400, 980, 900 y 720 px: su cabecera es la misma, con lo que el cliente no ve invisible y sin foco (D-400)', async () => {
    const marco = W.frameElement, a0 = marco.style.width;
    try {
      await epListo();
      const { e } = await epCliente('xa7esp', 'Esporádico XA7 con un nombre largo de prueba');
      await epAbre(e.id);
      const caja = () => { const s = q('.pp-ep-cab [data-pp="ep-vc"]').closest('label').getBoundingClientRect(); return [Math.round(s.left * 2) / 2, Math.round(s.top * 2) / 2]; };
      for (const w of ['', '980px', '900px', '720px']) {
        marco.style.width = w || a0; W.dispatchEvent(new W.Event('resize')); await espera(150);
        if (q('.pp-ep.vc')) { q('.pp-ep.vc [data-pp="ep-vc"]').click(); await hasta(() => q('.pp-ep:not(.vc)'), 3000, 'su página'); }
        const c0 = caja();
        q('.pp-ep-cab [data-pp="ep-vc"]').click(); await hasta(() => q('.pp-ep.vc'), 3000, 'su «Vista cliente»'); await espera(60);
        igual(caja(), c0, `a ${w || 'todo el ancho'} el interruptor se mueve al encenderla`);
        const fant = qa('.pp-ep.vc .pp-ep-cab .pp-ep-fant');
        ok(fant.length >= 3 && fant.every(x => getComputedStyle(x).visibility === 'hidden' && x.getAttribute('aria-hidden') === 'true' && (x.tabIndex === -1 || x.inert)), 'lo que el cliente no ve se ve o coge el foco');
        ok(!q('.pp-ep.vc [data-pp="ep-nuevo"], .pp-ep.vc [data-pp="ep-mas"], .pp-ep.vc [data-pp="ep-volver"]'), 'en su «Vista cliente» se puede editar');
        q('.pp-ep.vc [data-pp="ep-vc"]').click(); await hasta(() => q('.pp-ep:not(.vc)'), 3000, 'de vuelta'); await espera(60);
        igual(caja(), c0, `a ${w || 'todo el ancho'} el interruptor se mueve al apagarla`);
      }
    } finally { marco.style.width = a0; W.dispatchEvent(new W.Event('resize')); await epFin(); }
  });

  prueba('XA8', 'Preguntas: un «+» en la cabecera de cada grupo crea una pregunta al principio de ese grupo, lista para escribir, y abre el grupo plegado; un «+» en la cabecera del apartado crea un grupo arriba, listo para nombrarlo; los de abajo siguen creando abajo; como el cliente, ninguno (D-403)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Reunión XA8', clase: 'reunion', fecha: '2026-10-03', cliente: CLIENTE });
      await pqPon(r.id, [{ id: 'g1', nombre: 'Fechas', items: [{ id: 'i1', p: '¿Cuándo abrís?' }] }, { id: 'g2', nombre: 'Precios', items: [{ id: 'i2', p: '¿Cuánto cuesta?' }] }]);
      await seAbrir(r.id); await espera(80);
      const cab = g => seQ(`[data-ap="preguntas"] [data-pg="${g}"] .pp-pq-gh`);
      const mas = cab('g1').querySelector('[data-hj="pq-nueva-arr"]');
      ok(mas && mas.querySelector('svg') && !/\+/.test(mas.textContent), 'el «+» del grupo no está o es un carácter');
      ok(cab('g1').lastElementChild === mas && mas.getBoundingClientRect().right > cab('g1').querySelector('.pp-pq-gn').getBoundingClientRect().right + 20, 'el «+» no va a la derecha de su cabecera');
      mas.click(); await hasta(() => D.activeElement && D.activeElement.isContentEditable && /^pq:preguntas:g1:/.test(D.activeElement.dataset.campo || ''), 3000, 'la pregunta nueva');
      let p = D.activeElement; ok(p && p.isContentEditable && /^pq:preguntas:g1:/.test(p.dataset.campo || ''), 'la pregunta nueva no se escribe: ' + (p && p.dataset.campo));
      await naEscribe(p, '¿Hay terraza?'); await hasta(async () => pqAp(await seRec(r.id)).grupos[0].items.some(i => i.p === '¿Hay terraza?'), 3000, 'que se guarde sola'); ppLeer(); await espera(150);
      igual(pqAp(await seRec(r.id)).grupos[0].items.map(i => i.p), ['¿Hay terraza?', '¿Cuándo abrís?'], 'no va al principio de su grupo');
      // plegado: se abre y la nueva va arriba
      seQ('[data-ap="preguntas"] [data-pg="g2"] [data-hj="pq-plg"]').click(); await hasta(() => seQ('[data-ap="preguntas"] [data-pg="g2"]').classList.contains('plg'), 3000, 'el grupo, plegado');
      ok(seQ('[data-ap="preguntas"] [data-pg="g2"]').classList.contains('plg'), 'el grupo no se pliega');
      seQ('[data-ap="preguntas"] [data-pg="g2"] [data-hj="pq-nueva-arr"]').click(); await hasta(() => D.activeElement && D.activeElement.isContentEditable && /^pq:preguntas:g2:/.test(D.activeElement.dataset.campo || ''), 3000, 'la pregunta nueva');
      ok(!seQ('[data-ap="preguntas"] [data-pg="g2"]').classList.contains('plg'), 'el grupo plegado no se abre');
      p = D.activeElement; ok(p && p.isContentEditable && /^pq:preguntas:g2:/.test(p.dataset.campo || ''), 'en el grupo plegado la pregunta nueva no se escribe');
      ppLeer(); await espera(150);
      igual(pqAp(await seRec(r.id)).grupos[1].items.length, 2, 'en el grupo plegado no se crea');
      // el del apartado: un grupo arriba
      const ma = seQ('[data-ap="preguntas"] .pp-hj-aph [data-hj="pq-grupo-arr"]'); ok(ma && ma.querySelector('svg'), 'sin el «+» del apartado');
      // en columna: el «+» del apartado con los de sus grupos, y su ojo con el de los otros apartados (revisión estética en frío)
      const cx = el => { const b = el.getBoundingClientRect(); return Math.round(b.left + b.width / 2); };
      const ojo = ap => seQ(`[data-ap="${ap}"] .pp-hj-aph [data-hj="ojo-ap"]`);
      igual(cx(seQ('[data-ap="preguntas"] [data-pg="g1"] [data-hj="pq-nueva-arr"]')), cx(ma), 'el «+» de un grupo no va en la columna del del apartado');
      igual(cx(ojo('preguntas')), cx(ojo('acuerdos')), 'el ojo de Preguntas no va en la columna del de Acuerdos');
      ma.click(); await hasta(() => D.activeElement && D.activeElement.isContentEditable && D.activeElement.classList.contains('pp-pq-gn'), 3000, 'el nombre del grupo');
      const gn = D.activeElement; ok(gn && gn.isContentEditable && gn.classList.contains('pp-pq-gn'), 'el grupo nuevo no se nombra');
      gn.textContent = ''; await naEscribe(gn, 'Arriba'); naTecla(gn, 'Enter');
      await hasta(async () => pqAp(await seRec(r.id)).grupos[0].nombre === 'Arriba', 3000, 'el grupo nuevo, arriba');
      // los de abajo siguen creando abajo
      seQ('[data-ap="preguntas"] .pp-pq-mas [data-hj="pq-grupo"]').click(); await hasta(async () => pqAp(await seRec(r.id)).grupos.length === 4, 3000, 'el grupo de abajo'); ppLeer(); await espera(150);
      const gs = pqAp(await seRec(r.id)).grupos; igual([gs.length, gs[0].nombre, gs[1].nombre, gs[2].nombre], [4, 'Arriba', 'Fechas', 'Precios'], '«+ Grupo» de abajo no crea abajo');
      // como el cliente: ningún «+»
      seQ('[data-hj="vista"]').click(); await hasta(() => !seHoja().querySelector('[data-hj="pq-nueva-arr"], [data-hj="pq-grupo-arr"]'), 3000, 'como el cliente');
      ok(!seHoja().querySelector('[data-hj="pq-nueva-arr"], [data-hj="pq-grupo-arr"]'), 'como el cliente salen los «+»');
      seQ('[data-hj="vista"]').click(); await espera(80);
    } finally { ppTecla('Escape'); await espera(60); ppTecla('Escape'); await espera(60); paginaCerrada(); await sinTareas(); }
  });

  prueba('XA9', 'D-397 solo donde elegir ya es un paso: la «Fecha límite» de una entrega de «Solo contenido», en su página y no en una ventana, se elige y su ⌘Z sigue siendo del campo, sin deshacer nada de la Mesa (revisión en frío del lote 1)', async () => {
    await tableroContenido();
    try {
      q('.cont-izq [data-en="nueva"]').click();
      await hasta(() => M._in.ent.vivas(CLIENTE).length === 1 && scCampo('fecha'), 3000, 'la entrega nueva abierta');
      const e1 = M._in.ent.vivas(CLIENTE)[0], f0 = e1.fecha;
      const inp = gem(scCampo('fecha')).querySelector('input'); enfocar(inp); inp.click();
      const pop = await hasta(() => q('.mx-calpop.on:not(.fuera)'), 3000, 'el calendario de la fecha límite');
      const d = [...pop.querySelectorAll('.mx-d:not(.otro):not(:disabled)')].find(x => x.dataset.v !== f0); d.click();
      await hasta(() => M._in.ent.get(e1.id).fecha === d.dataset.v, 3000, 'el día elegido');
      await espera(60);
      const a = D.activeElement && D.activeElement.classList.contains('mx-in') ? D.activeElement : gem(scCampo('fecha')).querySelector('input');
      const e = new W.KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true }); a.dispatchEvent(e);
      ok(!e.defaultPrevented, '⌘Z en la fecha límite lo atiende la Mesa'); await espera(150);
      igual(M._in.ent.get(e1.id).fecha, d.dataset.v, '⌘Z deshizo algo de la entrega');
    } finally { if (q('.mx-calpop.on')) { tecla('Escape', { en: D.activeElement || D.body }); await espera(80); } relojVuelve(); }
  });

  prueba('XA10', 'Las ‹ › del calendario con un ciclo que cruza dos meses (el día 22): ‹ justo después de un › que cambió de tablero vuelve al mismo tablero y al mismo mes, y › después de ese ‹, igual (D-398, revisión en frío del lote 1)', async () => {
    const meses = ['2026-10', MES, '2026-12'], key = m => `${CLIENTE}-${m}`;
    const flecha = d => q(`.side > .cal .cnav [data-cal="${d}"]`);
    const pulsa = async d => { const b = flecha(d); ok(b && !b.disabled, `la flecha ${d} no se puede pulsar (${calMes()})`); const de = json(donde()); b.click(); await espera(60); await hasta(() => !M._in.switching() && json(donde()) !== de, 4000, 'el cambio'); };
    const donde = () => [M._in.S.key, (calMes() || '').toLowerCase()];
    try {
      await limpiar();
      for (const m of meses) { await M.init({ client: CLIENTE, clientName: NOMBRE, month: m, cycleDay: 22, slots: [fcSlot('xa10-' + m.slice(5), m.slice(5) + '.1', 25, m)], past: [], force: true }); await M.flush(); }
      await M.open(key(MES)); await M.flush(); await espera(150);
      let antes = donde(), n = 0;
      while (M._in.S.key === key(MES) && n++ < 4) { antes = donde(); await pulsa('next'); }
      igual(M._in.S.key, key('2026-12'), '› no llega al tablero de diciembre');
      const fuera = donde();
      await pulsa('prev'); igual(donde(), antes, '‹ no vuelve adonde estaba antes del ›');
      await pulsa('next'); igual(donde(), fuera, '› después de ese ‹ no vuelve al mismo sitio');
    } finally { await limpiar(); }
  });

  prueba('XA11', '«Reprogramar» de las vencidas sigue igual (D-397): elegir su día aún no cambia nada, y su ⌘Z con el cursor en el campo es del campo: no deshace nada de la Mesa (revisión en frío del lote 1)', async () => {
    try {
      reloj('2026-11-01', '09:00');
      await tablero([pub(1, 'Foto', 2), pub(2, 'Foto', 20)]);
      await hasta(() => M.calendario && M.controles, 4000, 'calendario.js y controles.js');
      await porAprobar(['r1'], 'xa11'); M.setEstado('r1', 'aprobado'); await M.flush();
      reloj('2026-11-05', '10:00'); await revisarV();
      (await hasta(() => q('.side > .cal .cvenc'), 3000, '«N vencidas»')).click();
      await hasta(() => ventanaV(), 3000, 'la ventana de las vencidas');
      enFilaV('r1', 'v-rep');
      const di = await hasta(() => filaV('r1').querySelector('input[data-v="dia"]'), 2000, 'el día de Reprogramar');
      const g = gem(di); ok(g, 'el día de Reprogramar sin el campo de la Mesa');
      const inp = g.querySelector('input'); enfocar(inp); inp.click();
      const pop = await hasta(() => q('.mx-calpop.on:not(.fuera)'), 3000, 'su calendario');
      const d = pop.querySelector('.mx-d[data-v="2026-11-12"]'); ok(d, 'sin el 12'); d.click(); await espera(80);
      const u = M._test.hist().undo, f0 = M._in.localDay(slot('r1').date);
      const a = D.activeElement && D.activeElement.classList.contains('mx-in') ? D.activeElement : inp;
      const e = new W.KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true }); a.dispatchEvent(e);
      ok(!e.defaultPrevented, '⌘Z en el día de Reprogramar lo atiende la Mesa'); await espera(120);
      igual([M._test.hist().undo, M._in.localDay(slot('r1').date), est(['r1'])[0]], [u, f0, 'aprobado'], '⌘Z en Reprogramar deshizo algo de la Mesa');
    } finally { M._in.closeDetail(); volverReloj(); }
  });

  prueba('XA12', '⌘Z tras elegir la fecha de una sesión en su hoja, con el cursor aún en el campo, la deshace al momento (D-397: también las hojas de sesión; revisión en frío del lote 1)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Sesión XA12', clase: 'sesion', fecha: '2026-10-03', cliente: CLIENTE });
      await seAbrir(r.id); await espera(80);
      const nat = await hasta(() => seQ('input[data-hj="fecha"]'), 3000, 'la fecha de la hoja');
      const g = gem(nat); ok(g, 'la fecha de la hoja sin el campo de la Mesa');
      const inp = g.querySelector('input'); enfocar(inp); inp.click();
      const pop = await hasta(() => q('.mx-calpop.on:not(.fuera)'), 3000, 'su calendario');
      pop.querySelector('.mx-d[data-v="2026-10-07"]').click();
      await hasta(async () => (await seRec(r.id)).fecha === '2026-10-07', 3000, 'el día elegido');
      await espera(60);
      const a = D.activeElement && D.activeElement.classList.contains('mx-in') ? D.activeElement : gem(seQ('input[data-hj="fecha"]')).querySelector('input');
      const e = new W.KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true }); a.dispatchEvent(e);
      ok(e.defaultPrevented, '⌘Z con el cursor en la fecha de la hoja no lo atiende la página');
      await hasta(async () => (await seRec(r.id)).fecha === '2026-10-03', 3000, '⌘Z no deshace la fecha de la sesión');
    } finally { ppTecla('Escape'); await espera(60); ppTecla('Escape'); await espera(60); paginaCerrada(); await sinTareas(); }
  });

  prueba('XA28', 'La barra separadora nunca queda pegada a un texto escrito por composición (una tecla muerta: á, é, ü… en el teclado del Mac): al acabar, lo escrito pasa a una línea suya debajo, con el cursor al final; sin escribir nada, la barra sigue igual (D-401, revisión en frío del lote 1)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota('x');
      await xsPon(cn, 'a\n⸻\nb', 3);   // en la barra (su derecha)
      igual(xsMarcada(cn), [1, 1, true], 'no está en la barra');
      cn.dispatchEvent(new W.CompositionEvent('compositionstart', { bubbles: true, data: '' }));
      D.execCommand('insertText', false, 'É');
      cn.dispatchEvent(new W.CompositionEvent('compositionend', { bubbles: true, data: 'É' }));
      await hasta(() => xsT(cn) === 'a\n⸻\nÉ\nb', 2000, 'lo escrito no pasa a su línea: ' + JSON.stringify(xsT(cn)));
      igual(xsCaret(cn), 5, 'el cursor no queda al final de lo escrito');
      // una composición que no escribe nada: la barra sigue como estaba
      cn._esc.poner(3); await espera(40);
      cn.dispatchEvent(new W.CompositionEvent('compositionstart', { bubbles: true, data: '' }));
      cn.dispatchEvent(new W.CompositionEvent('compositionend', { bubbles: true, data: '' }));
      await espera(80); igual(xsT(cn), 'a\n⸻\nÉ\nb', 'una composición vacía cambia el texto');
    } finally { ppTecla('Escape'); await espera(60); ppTecla('Escape'); await espera(60); paginaCerrada(); await sinTareas(); }
  });

  // =====================================================================================================
  // Cambiar el tipo de una publicación y seguir trabajando (lote 2 de «Cambios Mesa 5.0», D-407)
  // =====================================================================================================
  // La tabla: cada cambio que ofrece la ventana (Foto, Carrusel y el reel de esa publicación) en cada situación (sin nada,
  // con diseño aplicado, con diseño sin aplicar, con la sesión del editor). Tras cada cambio: una foto puesta en la ventana,
  // el editor abierto con su botón, una foto añadida con «+ Foto» que se VE en el lienzo (sus píxeles, no solo «Capas»),
  // «Aplicar» con esa foto en la imagen, ⌘Z hasta el principio y la recarga. Cada fila dice qué falló; la prueba, todas.
  const XB_TIPO = { F: 'Foto', C: 'Carrusel', R: 'Reel', CR: 'Collab Reel', TR: 'Trial Reel' };
  const xbReel = k => /R$/.test(k);
  const xbAmarillo = v => !!v && v[0] > 200 && v[1] > 170 && v[2] < 120;
  const xbLibre = () => !M.busyText && !M.libre.aplicando() && !(M.diseno.aplicando && M.diseno.aplicando());
  async function xbRGB(fid) {                       // la imagen de un archivo, para leer su color en (fx, fy) de 0 a 1
    const bm = await W.createImageBitmap(await M._in.getBlob(fid)), c = D.createElement('canvas'); c.width = bm.width; c.height = bm.height;
    const x = c.getContext('2d'); x.drawImage(bm, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
    return (fx, fy) => { const k = (Math.min(c.height - 1, Math.round(fy * c.height)) * c.width + Math.min(c.width - 1, Math.round(fx * c.width))) * 4; return [d[k], d[k + 1], d[k + 2]]; };
  }
  function xbSnap() {
    const s = slot('r1'), d = s.design;
    return json({ type: s.type, photos: s.photos, dz: d ? d.slides.map(x => x.tipo + ':' + (x.src || '-')) : null, out: d ? (d.out || []) : null, libre: s.libre ? Object.keys(s.libre.slides).sort() : null });
  }
  async function xbArchivos(que) {                 // cada foto de la publicación existe y se lee
    const s = slot('r1'), mal = [];
    for (const f of s.photos) { let b = null; try { b = M.files[f] && await M._in.getBlob(f); } catch (e) { b = null; } if (!b || !b.size) mal.push(f); }
    return mal.length ? [`${que}: ${mal.length} foto(s) que no están o no se leen`] : [];
  }
  // un caso: la publicación r1 de tipo «de» en la situación «sit» pasa a «a». Devuelve lo que falló (vacío: bien)
  async function xbCaso(sit, de, a, prep, bloqueada) {
    const P = [], nombre = `${XB_TIPO[de]} 1.1`;
    await tablero([{ id: 'r1', name: nombre, type: XB_TIPO[de], date: `${MES}-10T12:00:00.000+01:00` }]);
    const errs = []; const ce = W.console.error, ur = ev => errs.push(String(ev.reason && ev.reason.message || ev.reason)), oe = ev => errs.push(ev.message);
    W.console.error = (...x) => { errs.push(x.map(String).join(' ')); ce.apply(W.console, x); };
    W.addEventListener('unhandledrejection', ur); W.addEventListener('error', oe);
    try {
      await conKitPrueba(async () => {
        const tag = `xb-${sit}-${de}-${a}`, base = xbReel(de) ? [await foto(tag + '-1.jpg', 1080, 1920, '#2f5d7c')]
          : de === 'C' ? [await foto(tag + '-1.jpg', 1080, 1350, '#2f5d7c'), await foto(tag + '-2.jpg', 1080, 1350, '#3a4f6b')] : [await foto(tag + '-1.jpg', 1080, 1350, '#2f5d7c')];
        if (sit === 'aplicado' || sit === 'sinaplicar') await disenada('r1', base, xbReel(de) ? [{ tipo: 'reel', titulo: 'Portada XB' }] : textos('XB', 'Portada', 'Ficha'), sit === 'aplicado');
        else if (sit !== 'vacio') await poner('r1', base);
        if (sit === 'editor') { await abrirEditor('r1'); accion('add-txt'); await espera(30); await aplicarEditor(); }
        if (prep) { const e = await prep(); if (e && M._in.estadoDe(slot('r1')) !== e) { P.push(`no se pudo poner en ${e} (está en ${M._in.estadoDe(slot('r1'))})`); return; } }
        await hasta(xbLibre, 15000, 'la mesa libre antes de cambiar');
        M._in.clearToasts();
        const h0 = M._test.hist().undo, s0 = xbSnap(), key = M.board().key;
        // 1. el cambio, como el desplegable de la ventana
        M._test.setType('r1', XB_TIPO[a]);
        await hasta(xbLibre, 20000, 'el dibujo del cambio de tipo'); await espera(60);
        if (bloqueada) { if (slot('r1').type !== XB_TIPO[de] || xbSnap() !== s0 || M._test.hist().undo !== h0) P.push('una Publicada cambió de tipo (D-339, D-370)'); return; }
        if (slot('r1').type !== XB_TIPO[a]) { P.push(`no cambió el tipo (sigue ${slot('r1').type}): ${aviso()}`); return; }
        P.push(...await xbArchivos('tras el cambio'));
        // 2. una foto en la ventana (como soltarla en ella)
        const [fv] = await poner('r1', [await foto(tag + '-v.jpg', 1080, 1350, '#c9b38a')]);
        await hasta(xbLibre, 20000, 'tras poner la foto');
        if (!slot('r1').photos.includes(fv) && !(slot('r1').design && slot('r1').design.slides.some(x => x.src === fv))) P.push('la foto puesta en la ventana no está en la publicación');
        // 3. el editor, con el botón de la ventana
        M._in.openDetail('r1', 0);
        const b = await hasta(() => q('.detail [data-act="editar"]'), 3000, 'EDITAR').catch(() => null);
        if (!b) { P.push('la ventana no tiene EDITAR'); M._in.closeDetail(); return; }
        b.click();
        const abre = await hasta(() => ed() && ed().el && ed().el.isConnected, 20000, 'el editor').catch(() => null);
        if (!abre) { P.push('el editor no abre: ' + aviso()); M._in.closeDetail(); return; }
        // 4. «+ Foto» y la foto elegida en su bandeja: tiene que verse en el lienzo
        if (!ed().trOpen) accion('bandeja');
        const [fa] = await M.addFiles([await foto(tag + '-am.jpg', 1200, 1500, '#ffe600')]);
        accion('add'); await espera(20); accion('pickf', { f: fa });
        const el = await hasta(() => compDe(ed().i).els.find(e => e.src === fa), 4000, 'la foto añadida').catch(() => null);
        if (!el) { P.push('«+ Foto» no la añadió: capas ' + json(compDe(ed().i).els.map(e => e.t))); }
        else {
          const els = compDe(ed().i).els, jd = els.findIndex(e => e.t === 'diseno');
          if (jd >= 0 && !el.dz && els.indexOf(el) < jd) P.push('la foto añadida quedó bajo la capa «Diseño»');   // la «Foto» del diseño, llena con «+ Foto», va abajo a propósito
          const ve = await hasta(async () => { if (ed().dzk) M.libre._dzVer(ed().i, true); await dibujado(); const sz = ed().sz; return xbAmarillo(pixel((el.x + el.w * 0.35) * sz.W, (el.y + el.h * 0.35) * sz.H)); }, 6000, 'verla').catch(() => false);
          if (!ve) { const sz = ed().sz; P.push(`la foto añadida no se ve en el lienzo (píxel ${pixel((el.x + el.w * 0.35) * sz.W, (el.y + el.h * 0.35) * sz.H).slice(0, 3)}; capas ${json(compDe(ed().i).els.map(e => e.t + (e.dz ? '·dz' : '')))})`); }
        }
        // 5. «Aplicar»: la foto, en la imagen de la casilla
        const box = el && { x: el.x + el.w * 0.35, y: el.y + el.h * 0.35 };
        accion('aplicar');
        const apl = await hasta(() => !M.libre.abierto() && xbLibre(), 30000, 'aplicar').catch(() => null);
        if (!apl) { P.push('«Aplicar» no terminó: ' + aviso()); M.libre.cerrar(); await espera(100); }
        else if (box) {
          const s = slot('r1'), img = s.photos[0];
          if (!img || !M.files[img]) P.push('tras «Aplicar», la casilla no tiene imagen');
          else { const px = await xbRGB(img), v = px(box.x, box.y); if (!xbAmarillo(v)) P.push(`la imagen aplicada no lleva la foto añadida (${v})`); }
          P.push(...await xbArchivos('tras «Aplicar»'));
        }
        M._in.closeDetail();
        // 6. ⌘Z hasta el principio
        for (let n = 0; M._test.hist().undo > h0 && n < 8; n++) { tecla('z', { meta: true, code: 'KeyZ' }); await espera(30); await hasta(xbLibre, 20000, 'el ⌘Z'); }
        await espera(60);
        if (M._test.hist().undo !== h0) P.push(`⌘Z no llegó al principio (${M._test.hist().undo} pasos, antes ${h0})`);
        if (xbSnap() !== s0) P.push(`⌘Z no la deja como estaba:\n    antes ${s0}\n    ahora ${xbSnap()}`);
        P.push(...await xbArchivos('tras ⌘Z'));
        // 7. la recarga
        await M.flush(); await M.open(key); await espera(60);
        if (!slot('r1')) P.push('tras recargar, la publicación no está');
        else { if (xbSnap() !== s0) P.push(`tras recargar no está como al principio: ${xbSnap()}`); P.push(...await xbArchivos('tras recargar')); }
      });
    } catch (e) { P.push('se paró: ' + e.message); }
    finally { W.console.error = ce; W.removeEventListener('unhandledrejection', ur); W.removeEventListener('error', oe); if (M.libre.abierto()) M.libre.cerrar(); M._in.closeDetail(); }
    if (errs.length) P.push('errores en la consola: ' + errs.slice(0, 3).join(' | '));
    return P;
  }
  async function xbTabla(sit, casos) {
    const mal = [], t0 = Date.now();
    for (const [de, a] of casos) { const p = await xbCaso(sit, de, a); if (p.length) mal.push(`${XB_TIPO[de]} → ${XB_TIPO[a]}: ${p.join(' · ')}`); }
    window.XB_TIEMPO = (window.XB_TIEMPO || 0) + (Date.now() - t0);
    ok(!mal.length, `${mal.length} de ${casos.length} cambios fallan (${sit}):\n  ` + mal.join('\n  '));
  }
  const XB_TODOS = [['F', 'C'], ['C', 'F'], ['F', 'R'], ['R', 'F'], ['C', 'R'], ['R', 'C'], ['CR', 'C'], ['TR', 'C']];
  const XB_DZ = [['C', 'F'], ['C', 'R'], ['R', 'C'], ['R', 'F'], ['CR', 'C'], ['TR', 'C']];   // solo un carrusel o un reel llevan diseño

  prueba('XB1', 'Cambiar el tipo de una publicación sin diseño ni editor: Foto, Carrusel y cada reel; foto en la ventana, el editor, una foto añadida que se ve, «Aplicar», ⌘Z hasta el principio y la recarga (D-407)', () => xbTabla('nada', XB_TODOS));
  prueba('XB2', 'Lo mismo con el diseño aplicado (D-407, D-193)', () => xbTabla('aplicado', XB_DZ));
  prueba('XB3', 'Lo mismo con el diseño sin aplicar (D-407, D-193)', () => xbTabla('sinaplicar', XB_DZ));
  prueba('XB4', 'Lo mismo con la sesión del editor (la imagen editada se redibuja en el formato nuevo) (D-407, D-176)', () => xbTabla('editor', XB_TODOS));

  // una fila por estado: un reel diseñado pasa a Carrusel (la Publicada no cambia: D-339, D-370)
  const xbCaption = () => { M._test.setNote('r1', 'Contexto XB'); M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]); M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } }); };
  prueba('XB5', 'Un reel diseñado pasa a Carrusel en cada estado y se sigue trabajando igual; una Publicada no cambia de tipo (D-407, D-339, D-370)', async () => {
    const filas = [
      ['vacio', 'empezar', null], ['aplicado', 'captions', null], ['aplicado', 'aprobar', xbCaption],
      ['aplicado', 'noaprobado', () => { xbCaption(); M.setEstado('r1', 'noaprobado'); }], ['aplicado', 'aprobado', () => { xbCaption(); M.setEstado('r1', 'aprobado'); }],
      ['aplicado', 'programado', () => { xbCaption(); M.setEstado('r1', 'programado'); }], ['aplicado', 'cancelado', () => { M.setEstado('r1', 'cancelado'); }],
      ['aplicado', 'publicado', () => { xbCaption(); M.setEstado('r1', 'publicado'); }]];
    const mal = [], t0 = Date.now();
    for (const [sit, est, fn] of filas) {
      const p = await xbCaso(sit, 'R', 'C', async () => { if (fn) fn(); await espera(30); return est; }, est === 'publicado');
      if (p.length) mal.push(`${est}: ${p.join(' · ')}`);
    }
    window.XB_TIEMPO = (window.XB_TIEMPO || 0) + (Date.now() - t0);
    ok(!mal.length, `${mal.length} de ${filas.length} estados fallan:\n  ` + mal.join('\n  '));
  });

  prueba('XB6', 'En una diapositiva del kit, una foto nueva («+ Foto», varias soltadas) entra encima del diseño, elegida y entera, y bajo un texto libre de encima; una sola soltada sigue cambiando su «Foto»; «Atrás» la deja bajo el diseño; ⌘Z la quita; una soltada del kit y una publicación sin diseño, como siempre (D-407)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC('xb6');
      const tipos = (i = ed().i) => compDe(i).els.map(e => e.t + (e.dz ? '·dz' : ''));
      const [fa, fb, fc, fd] = await M.addFiles([await foto('xb6a.jpg', 1200, 1500, '#ffe600'), await foto('xb6b.jpg', 1200, 1500, '#ffe600'), await foto('xb6c.jpg', 1200, 1500, '#ffe600'), await foto('xb6d.jpg', 1080, 1350, '#ffe600')]);
      await abrirEditor('r1', 0); await dzListo(0);
      if (!ed().trOpen) accion('bandeja');
      // «+ Foto»: arriba del todo, elegida y entera (también donde está el titular)
      const p0 = pasosEd();
      accion('add'); await espera(20); accion('pickf', { f: fa });
      const e = await hasta(() => compDe(0).els.find(x => x.src === fa), 4000, 'la foto añadida');
      igual(tipos(), ['foto·dz', 'diseno', 'foto'], '«+ Foto» no la puso encima del diseño');
      igual(ed().sel, e.id, 'la foto nueva no quedó elegida');
      const ve = await hasta(async () => { M.libre._dzVer(0, true); await dibujado(); const sz = ed().sz; return [0.35, 0.8].every(fy => xbAmarillo(pixel((e.x + e.w * 0.35) * sz.W, (e.y + e.h * fy) * sz.H))); }, 5000, 'verla entera').catch(() => false);
      ok(ve, 'la foto nueva no se ve entera en el lienzo');
      // «Atrás»: bajo el diseño, como antes (D-193)
      accion('cap', { id: e.id }); accion('bwd');
      igual(tipos(), ['foto·dz', 'foto', 'diseno'], '«Atrás» no la dejó bajo el diseño');
      // ⌘Z: fuera (dos pasos: «Atrás» y la foto)
      tecla('z', { meta: true }); await espera(30); tecla('z', { meta: true }); await espera(30);
      igual([tipos(), pasosEd()], [['foto·dz', 'diseno'], p0], '⌘Z no la quitó');
      // dos a la vez desde la bandeja: las dos encima, en su orden
      await hasta(() => miniatura(fa) && miniatura(fb), 4000, 'sus miniaturas');
      conMeta(fa); conMeta(fb); arrastrarDeBandeja(fa, 0.5, 0.5);
      await hasta(() => compDe(0).els.filter(x => x.src === fa || x.src === fb).length === 2, 4000, 'las dos fotos');
      igual(tipos(), ['foto·dz', 'diseno', 'foto', 'foto'], 'varias soltadas no van encima del diseño');
      igual(compDe(0).els.slice(2).map(x => x.src), [fa, fb], 'su orden');
      // una sola soltada en la diapositiva: su «Foto» (D-193, sin cambios)
      tecla('z', { meta: true }); await espera(30);
      arrastrarDeBandeja(fc, 0.5, 0.5);
      await hasta(() => dzFoto(0).src === fc, 4000, 'la foto del diseño cambiada');
      igual(tipos(), ['foto·dz', 'diseno'], 'una sola soltada se añadió como capa');
      tecla('z', { meta: true }); await espera(30);
      // dos desde el ordenador: las dos encima del diseño; un ⌘Z las quita
      await soltarOrdenador([await foto('xb6g.jpg', 1200, 1500, '#ffe600'), await foto('xb6h.jpg', 1200, 1500, '#ffe600')], 0.5, 0.5);
      await hasta(() => tipos().filter(x => x === 'foto').length === 2, 6000, 'las dos del ordenador');
      igual(tipos(), ['foto·dz', 'diseno', 'foto', 'foto'], 'las del ordenador no van encima del diseño');
      tecla('z', { meta: true }); await espera(30);
      igual(tipos(), ['foto·dz', 'diseno'], '⌘Z no quitó las del ordenador');
      // al aplicar va a libres.arriba y al reabrir sigue encima
      accion('add'); await espera(20); accion('pickf', { f: fa });
      await hasta(() => compDe(0).els.find(x => x.src === fa), 4000, 'la foto otra vez');
      await aplicarEd();
      igual((slot('r1').design.slides[0].libres.arriba || []).map(x => x.src), [fa], 'no se guardó encima del diseño');
      await abrirEditor('r1', 0); await dzListo(0);
      igual(tipos(), ['foto·dz', 'diseno', 'foto'], 'al reabrir no sigue encima');
      // con un texto libre encima del diseño, la foto nueva queda bajo él: las fotos, bajo textos y logos, como siempre
      accion('add-txt'); await espera(30);
      accion('add'); await espera(20); accion('pickf', { f: fb });
      await hasta(() => compDe(0).els.some(x => x.src === fb), 4000, 'la foto con un texto encima');
      igual(tipos(), ['foto·dz', 'diseno', 'foto', 'foto', 'texto'], 'la foto nueva tapó el texto libre de encima del diseño');
      // una diapositiva soltada del kit: la regla de siempre (sobre las fotos, bajo el texto)
      accion('sl', { i: '1' }); await espera(30); await dzListo(1);
      await elegirDz(1); await menuDz('dz-soltar'); await hasta(() => compDe(1).dzs, 4000, 'soltarla');
      const n1 = compDe(1).els.length, ult = compDe(1).els.reduce((a, x, i) => x.t === 'foto' ? i : a, -1);
      accion('add'); await espera(20); accion('pickf', { f: fd });
      await hasta(() => compDe(1).els.some(x => x.src === fd), 4000, 'la foto en la soltada');
      igual([compDe(1).els.length, compDe(1).els.findIndex(x => x.src === fd)], [n1 + 1, ult + 1], 'en una soltada no va sobre las fotos y bajo los textos');
      await cerrarEd();
    });
    // una publicación sin diseño: sobre las fotos, bajo los textos
    await poner('r2', [await foto('xb6e.jpg', 1080, 1350, '#2f5d7c')]);
    await abrirEditor('r2');
    accion('add-txt'); await espera(30);
    const [ff] = await M.addFiles([await foto('xb6f.jpg', 1200, 1500, '#ffe600')]);
    accion('add'); await espera(20); accion('pickf', { f: ff });
    await hasta(() => compDe(0).els.some(x => x.src === ff), 4000, 'la foto en la publicación sin diseño');
    igual(compDe(0).els.map(x => x.t), ['foto', 'foto', 'texto'], 'sin diseño, la foto nueva no queda bajo el texto');
    await cerrarEd();
  });

  prueba('XB7', 'Una diapositiva del kit sin su foto: «+ Foto» llena su «Foto» (no tapa el titular); de varias soltadas, la primera la llena y las demás van encima del diseño; un ⌘Z lo deshace todo (D-407, D-193)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC('xb7');
      const c = await M.diseno.cargar('r1', { slides: textos('XB7', 'Portada', 'Ficha', 'Nueva') }); ok(c && !c.error, 'cargar() falló: ' + json(c));
      const [fa, fb] = await M.addFiles([await foto('xb7a.jpg', 1080, 1350, '#ffe600'), await foto('xb7b.jpg', 1080, 1350, '#e0603a')]);
      await abrirEditor('r1', 2); await dzListo(2);
      ok(!dzFoto(2).src, 'la tercera diapositiva ya tiene foto');
      if (!ed().trOpen) accion('bandeja');
      const tipos = () => compDe(2).els.map(e => e.t + (e.dz ? '·dz' : ''));
      // «+ Foto»: a su «Foto»
      accion('add'); await espera(20); accion('pickf', { f: fa });
      await hasta(() => dzFoto(2).src === fa, 4000, 'la foto en su «Foto»');
      igual(tipos(), ['foto·dz', 'diseno'], '«+ Foto» añadió una capa en vez de llenar su «Foto»');
      tecla('z', { meta: true }); await espera(30);
      ok(!dzFoto(2).src, '⌘Z no la vació');
      // dos soltadas: la primera, su «Foto»; la otra, encima del diseño; un ⌘Z
      await hasta(() => miniatura(fa) && miniatura(fb), 4000, 'sus miniaturas');
      conMeta(fa); conMeta(fb); arrastrarDeBandeja(fa, 0.5, 0.5);
      await hasta(() => dzFoto(2).src && compDe(2).els.length === 3, 4000, 'las dos fotos');
      igual(tipos(), ['foto·dz', 'diseno', 'foto'], 'de dos soltadas, la segunda no fue encima del diseño');
      igual([dzFoto(2).src, compDe(2).els[2].src].sort(), [fa, fb].sort(), 'no son las dos fotos soltadas');
      tecla('z', { meta: true }); await espera(30);
      igual([tipos(), dzFoto(2).src || null], [['foto·dz', 'diseno'], null], 'un ⌘Z no deshizo las dos');
      await cerrarEd();
    });
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
