'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- un cliente de solo contenido, sin meses (D-312) ----------
  prueba('SM1', 'Un cliente de solo contenido no tiene meses (D-312): MESA.init no crea nada y devuelve sin error con sinMeses; MESA.open de un tablero viejo suyo abre su página; con ella abierta MESA.board() da null, MESA.status() lo dice y MESA.clients() no lista meses; plan, setEstado, startZernio, revisar y las historias, vacíos; cambiar su servicio con la API lleva a sus tableros o a su página', async () => {
    const key = await tableroContenido();
    ok(await M._in.idbGet('boards', key), 'su tablero viejo no se queda guardado');
    ok(M._in.contCli() === CLIENTE && !M._in.S, 'no abre su página: ' + json(M.status()));
    igual(M.board(), null, 'MESA.board() con su página abierta');
    igual((await M.clients()).find(c => c.id === CLIENTE).months, [], 'MESA.clients() lista meses');
    const st = M.status(); ok(st.sinMeses === true && st.client === CLIENTE && st.board === null, 'MESA.status(): ' + json(st));
    const r = await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-12', slots: [{ id: 'sm1', name: 'SM1', type: 'Foto', date: '2026-12-05T10:00:00+01:00' }], past: [] });
    ok(r && r.sinMeses === true && !r.error && r.client === CLIENTE, 'MESA.init: ' + json(r));
    ok(!(await M._in.idbGet('boards', `${CLIENTE}-2026-12`)), 'MESA.init crea un tablero');
    ok(M._in.contCli() === CLIENTE && !M._in.S, 'MESA.init cambia lo que está abierto');
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [], past: [], force: true });   // el tablero de otro cliente
    const o = await M.open(key); ok(o && o.sinMeses === true && M._in.contCli() === CLIENTE && !M._in.S, 'MESA.open de su tablero viejo: ' + json(o));
    await hasta(() => q('.main > .cont .cont-izq .en-h'), 4000, 'su página');
    ok(!q('.bar .mchip[data-act="month"]') && q('.bar .clientToggle'), 'la barra con meses: ' + q('.bar').textContent);
    igual(M.plan(), [], 'plan'); igual(M.setEstado(['x'], 'aprobado'), [], 'setEstado'); igual(M.startZernio([{ slotId: 'x', fileId: 'y' }]), {}, 'startZernio');
    const rv = await M.revisar(); ok(rv.ok && rv.sinFeed === true, 'revisar: ' + json(rv));
    await hasta(() => M.cargarHistorias, 6000, 'historias.js');
    const ch = await M.cargarHistorias([{ date: '2026-11-25T10:00:00+01:00', note: 'SM1' }]); ok(ch && /sin feed/.test(ch.error || ''), 'historias: ' + json(ch));
    await M.updateClient(CLIENTE, { servicio: 'redes' }); await hasta(() => M._in.S && M._in.S.key === key, 4000, 'de gestión de redes, su tablero');
    await M.updateClient(CLIENTE, { servicio: 'contenido' }); await hasta(() => !M._in.S && M._in.contCli() === CLIENTE && q('.main > .cont .cont-izq .en-h'), 4000, 'de solo contenido otra vez, su página');
  });
  prueba('SM2', 'Su página (D-312, opción 2): a la izquierda todas sus entregas —las pendientes por fecha, la pasada en rojo, con «+ Entrega»; aparte, «Entregadas» de la más nueva a la más vieja por meses, con todo su historial—; en el medio, el calendario a media altura en el mes de hoy, con ‹ › por cualquier mes sin cambiar la lista, y debajo sus sesiones, próximas y «Pasadas», con «+ Sesión» y «+ Reunión»; a la derecha, «Acuerdo y pagos»; a 720 px, una sola columna', async () => {
    await tableroContenido();
    relojEn('2026-11-24T10:00:00+01:00');
    await M.addClient({ id: CLIENTE2, name: NOMBRE2 }); await M.openClient(CLIENTE2); await M.openClient(CLIENTE);   // abrir otra vez su página: con el reloj de la prueba
    const marco = W.frameElement, ancho0 = marco.style.width;
    try {
      const E = M._in.ent, mk = async (fecha, que, entregada) => { const r = await E.nueva({ cliente: CLIENTE, fecha, que }); if (entregada) await E.cambiar(r.id, { entregada }); return r; };
      await mk('2026-03-05', 'Fotos de marzo', '2026-03-04'); await mk('2026-08-05', 'Fotos de agosto', '2026-08-05'); await mk('2026-10-24', 'Reels de octubre', '2026-10-24'); await mk('2026-10-05', 'Fotos de octubre', '2026-10-03');
      const pasada = await mk('2026-11-20', 'Vídeo pasado'), ene = await mk('2027-01-15', 'Fotos de enero'), dic = await mk('2026-12-05', 'Reels de diciembre');
      await hasta(() => M.sesiones && M.sesiones._test, 8000, 'sesiones.js');
      await M.sesiones._test.crear({ txt: 'Reunión de temporada', clase: 'reunion', fecha: '2026-12-03', hora: '11:00', clientes: [CLIENTE] });
      await M.sesiones._test.crear({ txt: 'Sesión vieja', clase: 'foto', fecha: '2026-11-12', hora: '10:00', clientes: [CLIENTE] });
      await M.sesiones._test.crear({ txt: 'Sesión sin fecha', clase: 'foto', clientes: [CLIENTE] });   // su fecha es opcional: no puede desaparecer (lo vio el ratón real)
      M._in.render();
      const iz = () => q('.main > .cont > .cont-izq');
      await hasta(() => /Reels de diciembre/.test(iz().textContent) && /Fotos de marzo/.test(iz().textContent), 3000, 'todas sus entregas en su columna: ' + iz().textContent.slice(0, 200));
      igual(qa('.cont-izq > .en-lista:first-of-type .en-f').map(f => f.dataset.id), [pasada.id, dic.id, ene.id], 'las pendientes, por fecha');
      ok(q(`.cont-izq .en-f.pasada[data-id="${pasada.id}"]`), 'la pasada sin su rojo');
      ok(/3 pendientes · 4 entregadas/.test(iz().querySelector('.en-h').textContent), 'la cuenta: ' + iz().querySelector('.en-h').textContent);
      igual(qa('.cont-izq > .en-mh').map(x => x.textContent), ['Octubre 2026', 'Agosto 2026', 'Marzo 2026'], 'lo entregado, por meses de la más nueva a la más vieja');
      ok(q('.cont-izq [data-en="nueva"]') && q('.cont-izq [data-en="nueva"]').compareDocumentPosition(q('.cont-izq > .en-mh')) & 4, '«+ Entrega» no va bajo las pendientes');
      // el calendario, en el mes de hoy; ‹ › por cualquier mes sin cambiar la lista; doble clic: el mes de hoy
      const mes = () => q('.side > .cal .cmes').textContent, h0 = iz().innerHTML;
      await hasta(() => q('.side > .cal .cmes'), 3000, 'el calendario'); igual(mes(), 'Noviembre 2026', 'el mes con el que abre');
      for (let i = 0; i < 8; i++) q('.side > .cal [data-cal="prev"]').click();
      igual(mes(), 'Marzo 2026', '‹ no llega a cualquier mes'); ok(q('.side > .cal .cday[data-day="2026-03-05"] .chip[data-ent]'), 'el calendario de marzo sin su entrega');
      igual(iz().innerHTML, h0, 'mover el calendario cambia la lista');
      q('.side > .cal .cmes').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true })); igual(mes(), 'Noviembre 2026', 'el doble clic no vuelve al mes de hoy');
      q('.side > .cal [data-cal="next"]').click(); q('.side > .cal [data-cal="next"]').click(); igual(mes(), 'Enero 2027', '› no pasa del tablero'); ok(q('.side > .cal .cday[data-day="2027-01-15"] .chip[data-ent]'), 'enero sin su entrega');
      ok(!q('.side > .cal .cfold') && !q('.side > .cal .ctot') && !q('.side > .cal .csync') && !q('.side > .cal .cpaso'), 'el calendario con pliegue, total, Notion o pasos');
      // sus sesiones, debajo
      const se = q('.main > .cont > .cont-side > .cont-ses');
      await hasta(() => /Sesión vieja/.test(se.textContent) && /Sesión sin fecha/.test(se.textContent), 3000, 'sus sesiones leídas: ' + se.textContent);
      ok(se && /Sesiones 2 próximas/.test(se.querySelector('.en-h').textContent) && /Reunión de temporada/.test(se.textContent) && /Pasadas/.test(se.textContent) && /Sesión vieja/.test(se.textContent), 'sus sesiones: ' + (se && se.textContent));
      igual([...se.querySelector('.en-lista').querySelectorAll('.en-s')].map(x => x.querySelector('.en-d').textContent + ' ' + x.querySelector('b').textContent), ['Sin fecha Sesión sin fecha', '3 dic Reunión de temporada'], 'las próximas, la sin fecha arriba');
      ok(se.querySelector('[data-en="nueva-sesion"]') && se.querySelector('[data-en="nueva-reunion"]'), 'sin «+ Sesión» o «+ Reunión»');
      se.querySelector('[data-en="nueva-reunion"]').click();
      const d = await hasta(() => dialogo() && dialogo().dataset.dlg === 'pp-sesion' && dialogo(), 4000, '«+ Reunión»');
      ok(d.querySelector('h3').textContent === 'Nueva reunión' && d.querySelector(`.pp-ns-cli [data-c="${CLIENTE}"]`), '«+ Reunión» sin reunión o sin su cliente: ' + d.querySelector('h3').textContent);
      M._in.closeDetail(); await espera(60);
      const cal = q('.main > .cont > .cont-side > .cal').getBoundingClientRect(), rs = se.getBoundingClientRect(), cs = q('.main > .cont > .cont-side').getBoundingClientRect();
      if (W.innerWidth > 980) ok(cal.bottom <= rs.top && cal.height > cs.height * .35 && cal.height < cs.height * .65, 'el calendario no va a media altura: ' + json([cal.height, cs.height]));
      igual(q('.cont-der .en-h').textContent, 'Acuerdo y pagos', 'el título de su columna derecha');
      // el clic derecho de un día: sesión o reunión, sin historias
      a43Ctx(q('.side > .cal .cday[data-day="2027-01-20"]')); ok(a43Items().includes('Nueva sesión') && a43Items().includes('Nueva reunión') && !a43Items().includes('Nueva historia'), 'el clic derecho de un día: ' + json(a43Items())); tecla('Escape'); await espera(40);
      // a 720 px, una columna: entregas, calendario, sesiones, acuerdo
      marco.style.width = '720px'; W.dispatchEvent(new W.Event('resize')); await espera(150);
      const tops = ['.main > .cont > .cont-izq', '.main > .cont > .cont-side > .cal', '.main > .cont > .cont-side > .cont-ses', '.main > .cont > .cont-der'].map(x => q(x).getBoundingClientRect());
      ok(tops.every((r, i) => !i || (r.top >= tops[i - 1].bottom - 1 && Math.abs(r.left - tops[0].left) < 14)), 'a 720 no va en una columna en su orden: ' + json(tops.map(r => [Math.round(r.left), Math.round(r.top), Math.round(r.bottom)])));
    } finally { marco.style.width = ancho0; W.dispatchEvent(new W.Event('resize')); relojVuelve(); }
  });
  prueba('SM3', 'Un cliente de solo contenido recién creado se usa al momento (D-312): «Nuevo cliente · Solo contenido» abre su página, sin pedir un mes a Claude, y «+ Entrega» apunta la primera', async () => {
    await tablero([pub(1)]); await sinTareas();
    const hechos = [];
    try {
      await nuevoCliente('contenido'); const fm = q('.detail [data-form="newclient"]');
      fm.elements.name.value = 'Contenido SM3'; fm.requestSubmit();
      const c = await hasta(() => M._in.CL.find(x => x.name === 'Contenido SM3'), 3000, 'el cliente'); hechos.push(c.id);
      await hasta(() => M._in.contCli && M._in.contCli() === c.id && q('.main > .cont .cont-izq [data-en="nueva"]'), 4000, 'su página, al momento: ' + q('.main').textContent.slice(0, 160));
      ok(!q('.main .empty') && !/Pídeselo|en la mesa»/.test(q('.main').textContent), 'pide un mes: ' + q('.main').textContent.slice(0, 200));
      q('.cont-izq [data-en="nueva"]').click(); await hasta(() => scCampo('que'), 3000, '«+ Entrega»');
      coCambiar(scCampo('que'), 'Primera entrega'); await hasta(() => M._in.ent.vivas(c.id).some(r => r.que === 'Primera entrega'), 2000, 'la primera entrega');
      q('.cont-izq [data-en="cerrar"]').click(); await espera(80);
    } finally { M._in.closeDetail(); if (M._test.entBorrarTodo) await M._test.entBorrarTodo(); for (const id of hechos) await M.removeClient(id); }
  });
  prueba('SM4', 'Solo contenido en el iPhone (D-312): su página en #cli/<cliente> —sus entregas sin entregar (la pasada en rojo), sus sesiones que vienen y lo entregado por meses—; una ruta vieja #mes/<su tablero>/… lleva a ella; su bloque de «Clientes» y su entrega pasada de «Hoy» la abren', async () => {
    // cada icono que dibuja el iPhone existe en su tabla (un comentario se tragó «subir» y el botón de contestar salió vacío; segunda ronda)
    { const src = await (await W.fetch('movil.js?sm4=' + Date.now(), { cache: 'no-store' })).text(), i0 = src.indexOf('const P = {'), i1 = src.indexOf('\n  };', i0);
      const hay = new Set([...src.slice(i0, i1).split('\n').map(l => l.replace(/\s\/\/.*$/, '')).join('\n').matchAll(/(\w+):\s*'</g)].map(m => m[1]));
      igual([...new Set([...src.matchAll(/\b(?:ic|icoFila)\('([a-z0-9]+)'/g)].map(m => m[1]))].filter(n => !hay.has(n)), [], 'iconos del iPhone que no existen'); }
    const key = await tableroContenido();
    const E = M._in.ent;
    await E.nueva({ cliente: CLIENTE, fecha: '2026-09-25', que: 'Fotos de septiembre' });   // pasada con el reloj de la batería (1 oct)
    const p2 = await E.nueva({ cliente: CLIENTE, fecha: '2026-09-28', que: 'Fotos de otoño', cuanto: '40 fotos', enlace: 'https://ejemplo.test/otono' }); await E.cambiar(p2.id, { entregada: '2026-09-27' });
    await hasta(() => M.sesiones && M.sesiones._test, 8000, 'sesiones.js');
    await M.sesiones._test.crear({ txt: 'Reunión SM4', clase: 'reunion', fecha: '2026-10-08', hora: '11:00', clientes: [CLIENTE] });
    await enMovilPagina(async () => {
      W.location.hash = `#mes/${key}/lista`;
      await hasta(() => W.location.hash === '#cli/' + CLIENTE, 6000, 'la ruta vieja no lleva a su página: ' + W.location.hash);
      const t = () => (W.document.querySelector('#movil main') || { textContent: '' }).textContent;
      await hasta(() => /Fotos de septiembre/.test(t()) && W.document.querySelector('#movil .titulo h1'), 6000, 'su página: ' + t().slice(0, 200));
      ok(/Entregas/.test(t()) && /Reunión SM4/.test(t()) && /Fotos de otoño/.test(t()) && /entregada el 27 sep/.test(t()) && /Septiembre/.test(t()), 'su página: ' + t().slice(0, 400));
      ok(W.document.querySelector('#movil .mv-enr.mk-pasado'), 'la pasada sin su rojo');   // with its box, as a task (D-426)
      ok(W.document.querySelector('#movil [data-a="enlace"][data-u="https://ejemplo.test/otono"]'), 'la entregada sin su enlace');
      ok((W.document.querySelector('#movil .mv-enr .mv-enf') || { innerHTML: '' }).innerHTML.includes('M15 3h6v6') && W.document.querySelector('#movil .mv-enr [data-a="enlace"]'), 'su enlace, que se abre fuera, sin su icono (revisión en frío; D-426)');
      ok(W.document.querySelector('#movil [data-ir^="ses/"]'), 'su sesión no se abre');
      W.location.hash = '#hoy'; await espera(200); W.location.hash = `#mes/${CLIENTE}-2025-01/lista`;   // un tablero suyo que ya no está: por su clave
      await hasta(() => W.location.hash === '#cli/' + CLIENTE, 6000, 'la ruta de un tablero que ya no está no lleva a su página: ' + W.location.hash);
      await irMensuales('#movil .cli');
      ok(W.document.querySelector(`#movil .cli[data-ir="cli/${CLIENTE}"]`), 'su bloque de «Clientes» no abre su página');
      await irMovil('#hoy', '#movil .sec-h');
      ok(W.document.querySelector(`#movil .fila[data-ir="cli/${CLIENTE}"]`), 'la entrega pasada de «Hoy» no abre su página');
    });
  });
  prueba('SM5', 'Borrar un cliente de solo contenido con tableros viejos (D-312): sin publicaciones ni fotos, avisa de ellos y, con su pregunta, se van con él; con una publicación, lo dice y no borra nada', async () => {
    await limpiar(); await sinTareas();
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [], past: [], force: true });
    for (const m of ['2026-09', '2026-10']) await M.init({ client: CLIENTE, clientName: NOMBRE, month: m, slots: [], past: [], force: true });
    await M.updateClient(CLIENTE, { servicio: 'contenido' });
    await hasta(() => M._in.contCli && M._in.contCli() === CLIENTE, 4000, 'su página');
    const n = async () => (await M.boards()).filter(b => b.client === CLIENTE).length;
    const r0 = await M.removeClient(CLIENTE);
    ok(typeof r0 === 'string' && /2 tableros viejos/.test(r0) && (await n()) === 2 && M._in.CL.find(c => c.id === CLIENTE), 'sin preguntar borra, o no avisa: ' + json(r0));
    q('.tabs .tedit').click(); const del = await hasta(() => q('.detail [data-act="delclient"]'), 3000, '«Eliminar»');
    del.click(); await hasta(() => /2 tableros viejos, vacíos/.test(del.textContent), 3000, 'el botón no avisa de sus tableros: ' + del.textContent);
    del.click(); await hasta(() => !M._in.CL.find(c => c.id === CLIENTE), 4000, 'con su pregunta no se borra');
    igual(await n(), 0, 'sus tableros viejos se quedan');
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1)], past: [], force: true });
    await M.updateClient(CLIENTE, { servicio: 'contenido' });
    const r1 = await M.removeClient(CLIENTE, { tableros: true });
    ok(typeof r1 === 'string' && /publicaciones o fotos/.test(r1) && M._in.CL.find(c => c.id === CLIENTE) && (await n()) === 1, 'borra un tablero con una publicación: ' + json(r1));
  });
  prueba('SM6', 'Un enlace de WeTransfer lleva «caduca» junto a su entrega (D-312): sin bloquear, con su porqué en el título; la regla es su dirección (we.tl o wetransfer.com); solo lo ve Kevin, nunca en la «Vista cliente»', async () => {
    await tableroContenido();
    const E = M._in.ent;
    igual(['https://we.tl/t-abc', 'https://wetransfer.com/downloads/x', 'https://acme.wetransfer.com/x', 'https://drive.google.com/x', 'https://wetransfer.com.ejemplo.test/x', 'http://we.tl/x', ''].map(u => E.caduca(u)), [true, true, true, false, false, false, false], 'la regla');
    const a = await E.nueva({ cliente: CLIENTE, fecha: '2026-11-05', que: 'Con WeTransfer', enlace: 'https://we.tl/t-sm6' }); await E.cambiar(a.id, { entregada: '2026-11-04' });
    const b = await E.nueva({ cliente: CLIENTE, fecha: '2026-11-06', que: 'Con Drive', enlace: 'https://drive.google.com/sm6' }); await E.cambiar(b.id, { entregada: '2026-11-04' });
    const c = await E.nueva({ cliente: CLIENTE, fecha: '2026-11-25', que: 'Aún sin entregar', enlace: 'https://wetransfer.com/downloads/sm6' });
    M._in.render();
    const fa = await hasta(() => q(`.cont-izq .en-f[data-id="${a.id}"]`), 3000, 'su fila'), cad = fa.querySelector('.en-cad');
    ok(cad && cad.textContent === 'caduca' && /WeTransfer/.test(cad.title) && /caducan/.test(cad.title), 'sin «caduca» o sin su porqué: ' + (cad && cad.outerHTML));
    ok(q(`.cont-izq .en-f[data-id="${c.id}"] .en-cad`), 'una sin entregar con WeTransfer, sin «caduca»');
    ok(!q(`.cont-izq .en-f[data-id="${b.id}"] .en-cad`), 'un enlace de Drive dice «caduca»');
    ok(fa.querySelector('.en-ck') && !fa.querySelector('.en-ck').disabled && fa.querySelector('a.en-l[href="https://we.tl/t-sm6"]'), 'bloquea la entrega o su enlace');
    await vistaCliente(true);
    try { await hasta(() => q('.cont-izq .en-vc'), 3000, 'la «Vista cliente»'); ok(!/caduca/.test(q('.main').innerText) && !q('.main .en-cad'), 'el cliente ve «caduca»'); }
    finally { await vistaCliente(false); }
  });
  prueba('SM7', 'La «Vista cliente» de un cliente de solo contenido (D-312, cambia D-297): la lista de su web, sin calendario ni meses —lo que viene, «En camino», por fecha y, aparte, lo entregado por meses con su enlace— y debajo sus sesiones y reuniones que vienen con el ojo abierto; «Tus pagos» a la derecha; nada de Kevin', async () => {
    await tableroContenido();
    relojEn('2026-11-24T10:00:00+01:00');
    try {
      const E = M._in.ent;
      const h1 = await E.nueva({ cliente: CLIENTE, fecha: '2026-08-05', que: 'Fotos de agosto', enlace: 'https://ejemplo.test/ago' }); await E.cambiar(h1.id, { entregada: '2026-08-04' });
      const h2 = await E.nueva({ cliente: CLIENTE, fecha: '2026-11-05', que: 'Fotos de la tienda', enlace: 'https://we.tl/t-sm7' }); await E.cambiar(h2.id, { entregada: '2026-11-05' });
      await E.nueva({ cliente: CLIENTE, fecha: '2026-11-20', que: 'Vídeo pasado' }); await E.nueva({ cliente: CLIENTE, fecha: '2026-12-05', que: 'Reels de diciembre' });
      await hasta(() => M.sesiones && M.sesiones._test, 8000, 'sesiones.js');
      await M.sesiones._test.crear({ txt: 'Reunión que viene', clase: 'reunion', fecha: '2026-12-03', hora: '11:00', clientes: [CLIENTE], visible: true });
      await M.sesiones._test.crear({ txt: 'Sesión oculta', clase: 'foto', fecha: '2026-12-10', clientes: [CLIENTE], visible: false });
      await M.sesiones._test.crear({ txt: 'Sesión pasada', clase: 'foto', fecha: '2026-11-12', clientes: [CLIENTE], visible: true });
      await coCliente({ importe: 500, dia: 1, plazo: 15 });
      await vistaCliente(true);
      const v = await hasta(() => q('.main > .cont .cont-izq .en-vc'), 3000, 'su lista');
      await hasta(() => /Reunión que viene/.test(v.textContent), 3000, 'sus sesiones: ' + v.textContent.slice(0, 300));
      ok(!qa('.main .cal').some(c => c.getClientRects().length), 'se ve el calendario');
      igual(qa('.en-vc > .en-mh').map(x => x.textContent), ['Noviembre 2026', 'Agosto 2026', 'Sesiones y reuniones'], 'lo entregado por meses y sus sesiones');
      ok(/2 en camino · 2 entregadas/.test(v.querySelector('.en-h').textContent), 'la cuenta: ' + v.querySelector('.en-h').textContent);
      ok(!/Sesión oculta|Sesión pasada|sin entregar|caduca|sin enlace/.test(v.innerText), 'se ve algo que no: ' + v.innerText.slice(0, 400));
      ok(v.querySelector('a[href="https://ejemplo.test/ago"]') && /En camino/.test(v.innerText), 'lo entregado sin su enlace o lo que viene sin «En camino»');
      const s1 = v.querySelector('.en-lista .en-s.ro'); ok(s1 && W.getComputedStyle(s1).borderTopWidth === '0px', 'su primera sesión lleva la raya de arriba (el portal no)');
      const lado = q('.main > .cont > .vc-lado'); ok(lado && lado.querySelector('[data-vc="pagos"]') && lado.getBoundingClientRect().left >= v.getBoundingClientRect().right - 1, 'sin «Tus pagos» a la derecha');
      ok(!q('.main > .cont > .cont-der').getClientRects().length && !q('.main > .cont > .cont-side').getClientRects().length, 'se ve lo de Kevin');
    } finally { relojVuelve(); await vistaCliente(false); }
  });
  prueba('SM8', '«Web del cliente» de un cliente de solo contenido, por cliente (D-312): desde su página, sin tablero; viajan todas sus sesiones con el ojo abierto, de cualquier mes, y se quitan las que ya no están; su huella, por cliente', async () => {
    await tableroContenido();
    await hasta(() => M.sesiones && M.sesiones._test, 8000, 'sesiones.js');
    await M.sesiones._test.crear({ txt: 'Sesión de marzo', clase: 'foto', fecha: '2027-03-10', clientes: [CLIENTE] });
    await M.sesiones._test.crear({ txt: 'Sesión de agosto', clase: 'foto', fecha: '2026-08-10', clientes: [CLIENTE] });
    await M.sesiones._test.crear({ txt: 'Oculta', clase: 'foto', fecha: '2026-11-10', clientes: [CLIENTE], visible: false });
    await M.sesiones._test.crear({ txt: 'Sin nombre', clase: 'reunion', fecha: '2026-12-01', clientes: [CLIENTE], visible: true });
    { const r = (await M.personal.tareas()).find(x => x.txt === 'Sin nombre'), raw = await M._in.idbGet('tareas', r.id); raw.txt = ''; await M._in.idbPut('tareas', r.id, raw); }   // una reunión sin nombre: «Reunión», como la «Vista cliente» (revisión en frío)
    await conWeb(async sv => {
      wbSesion(); M._in.renderBar(); await espera(60);
      ok(q('.bar .cavw') && !q('.bar .webbtn'), 'sin el sitio del indicador en su página');   // al día a propósito (D-372)
      const P = await M.web.paquete(); ok(P && !P.error, 'el paquete sin tablero: ' + json(P && P.error));
      igual((P.sesiones || []).map(x => x.nombre).sort(), ['Reunión', 'Sesión de agosto', 'Sesión de marzo'], 'las sesiones de cualquier mes (la reunión sin nombre, «Reunión»)');
      const r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
      igual((sv.db.sesiones || []).map(x => x.nombre).sort(), ['Reunión', 'Sesión de agosto', 'Sesión de marzo'], 'las sesiones en la web');
      ok(((await M._in.idbAll('enviados')) || []).some(x => x.slot === '~huella:cliente:' + CLIENTE), 'la huella no es por cliente');   // al día a propósito: en «enviados» desde D-372
      const ag = (await M.personal.tareas()).find(x => x.txt === 'Sesión de agosto'); await M.personal.borrarSesion(ag.id); await espera(120);
      const r2 = await M.web.enviar(); ok(r2.ok, 'no se envió otra vez: ' + json(r2));
      igual((sv.db.sesiones || []).map(x => x.nombre).sort(), ['Reunión', 'Sesión de marzo'], 'la sesión quitada sigue en la web');
    });
  });
  prueba('SM9', 'Arreglos de las revisiones en frío del lote C (D-312): su calendario vuelve tras la «Vista cliente» y sin «Feed · Historias» en su barra; «+ Sesión» y «+ Reunión» bajo las próximas, antes de «Pasadas»; una lectura fallida de sus sesiones o de sus acuerdos no se toma por «ninguna»; el calendario a su alto, sin cortarse; el interruptor a la derecha a 720; «caduca» en el ámbar de aviso; las filas sin estela; su «Vista cliente» en una columna bajo 1100 px, como el portal; borrar el cliente, un clic cada vez', async () => {
    await tableroContenido();
    relojEn('2026-11-24T10:00:00+01:00');
    const marco = W.frameElement, ancho0 = marco.style.width;
    try {
      const E = M._in.ent, a = await E.nueva({ cliente: CLIENTE, fecha: '2026-11-05', que: 'Con WeTransfer', enlace: 'https://we.tl/t-sm9' }); await E.cambiar(a.id, { entregada: '2026-11-04' });
      await hasta(() => M.sesiones && M.sesiones._test, 8000, 'sesiones.js');
      await M.sesiones._test.crear({ txt: 'Reunión con hora', clase: 'reunion', fecha: '2026-11-11', hora: '11:00', clientes: [CLIENTE] });
      await M.sesiones._test.crear({ txt: 'Vieja', clase: 'foto', fecha: '2026-10-02', clientes: [CLIENTE] });
      await M.sesiones._test.crear({ txt: 'Próxima', clase: 'foto', fecha: '2026-12-02', clientes: [CLIENTE] });
      await coCliente({ importe: 500, dia: 1, plazo: 15 });   // «Tus pagos» en su «Vista cliente»
      await M.addClient({ id: CLIENTE2, name: NOMBRE2 }); await M.openClient(CLIENTE2); await M.openClient(CLIENTE);   // its page again, with the test's clock
      const se = () => q('.main > .cont > .cont-side > .cont-ses'), cal = () => q('.main > .cont > .cont-side > .cal');
      await hasta(() => /Próxima/.test(se().textContent) && /Vieja/.test(se().textContent), 3000, 'sus sesiones');
      // the buttons under the next ones, before «Pasadas» (lesson 247)
      const pas = [...se().querySelectorAll('.en-mh')].find(x => x.textContent === 'Pasadas'), bt = se().querySelector('[data-en="nueva-sesion"]');
      ok(pas && bt && bt.compareDocumentPosition(pas) & 4, '«+ Sesión» va al pie de «Pasadas»');
      // the calendar at its own height: nothing cut (November, six weeks, a chip with its time)
      const cb = cal().querySelector('.calbody'); if (q('.main > .cont > .cont-side').clientHeight > 560) ok(cb.scrollHeight <= cb.clientHeight + 1, 'el calendario se corta: ' + json([cb.scrollHeight, cb.clientHeight]));
      // the rows: their background only in the state on (no trail, A49-10)
      igual(msDe(W.getComputedStyle(q('.cont-izq .en-q')).transitionDuration.split(',')[0]), 0, 'una fila deja estela');
      // «caduca», in the amber of a notice (--chg), never the terracotta of an action
      const cad = q('.cont-izq .en-cad'); ok(cad && rgbDe(W.getComputedStyle(cad).color).join() === rgbDe(W.getComputedStyle(q('#mesa')).getPropertyValue('--chg')).join(), '«caduca» no va en --chg: ' + (cad && W.getComputedStyle(cad).color));
      ok(W.getComputedStyle(cad.parentElement).whiteSpace === 'normal', '«caduca» se puede perder tras los «…» (segunda ronda)');
      // the vista cliente and back: its calendar drawn again, no «Feed · Historias» in its bar
      await vistaCliente(true); await espera(150); await vistaCliente(false); await espera(200);
      await hasta(() => cal().querySelectorAll('.cday[data-day]').length >= 28 && !cal().hidden, 3000, 'su calendario no vuelve tras la «Vista cliente»: ' + cal().querySelectorAll('.cday').length);
      ok(!q('.bar .hvsw'), '«Feed · Historias» en su barra');
      // a failed reading of its sessions, never «Ninguna próxima»; of its agreements, never «Sin acuerdo»
      const idbAll0 = M._in.idbAll, mal0 = M._in.cob.mal;
      try {
        M._in.idbAll = st => st === 'tareas' ? Promise.reject(new Error('fallo SM9')) : idbAll0(st);
        W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
        await hasta(() => /No se pudieron leer sus sesiones/.test(se().textContent), 3000, 'una lectura fallida de las sesiones: ' + se().textContent);
        ok(!/Ninguna próxima|Pasadas/.test(se().textContent), 'con la lectura fallida dice «ninguna» o enseña las de antes');
        M._in.cob.mal = () => true; M._in.render(); await espera(80);
        ok(/No se pudieron leer sus acuerdos/.test(q('.cont-der').textContent) && !/Sin acuerdo/.test(q('.cont-der').textContent), 'con los acuerdos sin leer: ' + q('.cont-der').textContent);
      } finally { M._in.idbAll = idbAll0; M._in.cob.mal = mal0; W.document.dispatchEvent(new W.CustomEvent('mesa-tareas')); M._in.render(); }
      await hasta(() => /Próxima/.test(se().textContent), 3000, 'las sesiones de vuelta');
      // its vista cliente below 1100 px, in one column, as the portal (lesson 178)
      marco.style.width = '1050px'; W.dispatchEvent(new W.Event('resize')); await vistaCliente(true); await espera(200);
      const iz = q('.main > .cont > .cont-izq').getBoundingClientRect(), la = q('.main > .cont > .vc-lado').getBoundingClientRect();
      ok(la.top >= iz.bottom - 1, 'a 1050 px la «Vista cliente» no va en una columna: ' + json([iz.bottom, la.top]));
      await vistaCliente(false);
      // at 720 px the switch on the right, as at 1440
      marco.style.width = '720px'; W.dispatchEvent(new W.Event('resize')); await espera(150);
      const sw = q('.bar .sw').getBoundingClientRect(), br = q('.bar').getBoundingClientRect();
      ok(br.right - sw.right < 40, 'a 720 el interruptor no va a la derecha: ' + json([sw.right, br.right]));
    } finally { marco.style.width = ancho0; W.dispatchEvent(new W.Event('resize')); relojVuelve(); await vistaCliente(false); }
    // deleting the client: a second click while it finds out what goes with it waits (no message of the API to Kevin)
    q('.tabs .tedit').click(); const del = await hasta(() => q('.detail [data-act="delclient"]'), 3000, '«Eliminar»');
    del.click(); del.click(); await espera(250);
    ok(M._in.CL.find(c => c.id === CLIENTE) && q('.detail [data-act="delclient"]') && !/tableros: true/.test(coToast() || ''), 'un segundo clic borra antes de tiempo o enseña el mensaje de la API');
    await hasta(() => /tablero viejo, vacío/.test(del.textContent), 3000, 'el botón no avisa de su tablero: ' + del.textContent);
    M._in.closeDetail();
  });
  prueba('VD7', 'La ventana de la «Vista cliente», tras la revisión en frío (D-295): sin nada leído de su web no dice «Aún no hay comentarios» (no sale «Comentarios»); con una foto horizontal en una ventana mediana, nunca menos de 520 px de alto, la foto entera dentro; en un cliente de solo contenido, la columna derecha va como la del portal (360 px; sin calendario desde D-312, la lista y «Tus pagos» en 1,6 : 1)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('vd7.jpg', 1910, 1000)]);
    await vistaCliente(true);
    try {
      q('.cell[data-slot="r1"]').click();
      const card = await hasta(vdIg, 3000, 'la ventana');
      ok(!card.querySelector('.igcoms'), 'sin nada leído dice «Comentarios»: ' + (card.querySelector('.igcoms') || {}).textContent);
      const R = vdR(card), mw = vdR(card.querySelector('.igmw')), md = vdR(card.querySelector('.igmedia'));
      ok(R.height >= Math.min(W.innerHeight * 0.92, 520) - 1, 'la ventana mide menos de 520 px de alto: ' + Math.round(R.height));
      ok(md.width <= mw.width + 1 && md.height <= mw.height + 1 && Math.abs(md.width / md.height - 1.91) < 0.02, 'la foto no va entera dentro de su caja: ' + json([md.width, md.height, mw.width, mw.height]));
      ok(R.right <= W.innerWidth && R.bottom <= W.innerHeight, 'la ventana se sale');
      await vdCerrarIg();
    } finally { await vdCerrarIg(); await vistaCliente(false); }
    // solo contenido: la columna derecha, 360 px
    await tableroContenido();
    await coCliente({ importe: 500, dia: 1, plazo: 15 });
    try {
      M._in.render(); await espera(120); await vistaCliente(true); await espera(150);
      const col = await hasta(() => q('.main > .cont > .vc-lado'), 3000, '«Tus pagos» a la derecha');
      const iz = vdR(q('.main > .cont > .cont-izq')), de = vdR(col);   // al día a propósito (D-312): sin calendario, la lista y «Tus pagos» en 1,6 : 1, como el portal
      ok(de.width >= 320 && Math.abs(iz.width / de.width - 1.6) < 0.05, 'la lista y «Tus pagos» no van en 1,6 : 1: ' + json([iz.width, de.width]));
    } finally { await vistaCliente(false); }
  });

  // ---------- ajustes de la 4.49, lote A (D-300 a D-303) ----------
  const reglasDe = re => [...D.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch (e) { return []; } }).flatMap(r => r.cssRules && r.media ? [] : [r]).filter(r => r.selectorText && re.test(r.selectorText));
  const reglasReduce = re => [...D.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch (e) { return []; } }).filter(r => r.media && /prefers-reduced-motion/.test(r.conditionText || r.media.mediaText)).flatMap(r => [...r.cssRules]).filter(r => r.selectorText && re.test(r.selectorText));
  const msDe = v => { v = String(v).trim(); return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000; };

  prueba('AN1', 'Las marcas de hoy y de lo pasado también en las tareas (D-300): el núcleo da la marca de cada aviso y de cada tarea; en Avisos del Mac no salen tareas (D-930) y una sesión de hoy va sin marca; en Tareas, Lista con tinte y franja (mañana, solo la franja), Semana y Mes solo el tinte; al pasar el ratón, la fila conserva su tinte con un contorno de su color y el texto sigue por encima de 4,5:1, en claro y en oscuro', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1)]);
      await epListo(); await sgEsp('an1esp', 'Boda AN1'); const t = async (txt, fecha) => (await M.personal.tarea({ txt, fecha, cliente: 'an1esp' })).id;
      const hoy = await t('AN1 de hoy', '2026-11-10'), man = await t('AN1 de mañana', '2026-11-11'), pas = await t('AN1 pasada', '2026-11-08'), hecha = await t('AN1 hecha', '2026-11-07'), ses = 'tkan1sesion', sesp = 'tkan1sesionpas';
      await M.personal.hecha(hecha, true);
      const ahora = new W.Date().toISOString();
      await M._in.idbPut('tareas', ses, { id: ses, tipo: 'sesion', txt: 'AN1 sesión de hoy', fecha: '2026-11-10', hora: '18:00', clientes: [CLIENTE], creada: ahora, at: ahora });
      await M._in.idbPut('tareas', sesp, { id: sesp, tipo: 'sesion', txt: 'AN1 sesión pasada', fecha: '2026-11-06', hora: '10:00', clientes: [CLIENTE], creada: ahora, at: ahora });
      const R = await M.personal.datos({ avTareas: true }), mk = id => { const x = R.items.find(i => i.k && i.k.id === id); return x ? x.marca : 'falta'; };
      igual([hoy, pas, hecha, ses].map(mk), ['hoy', 'pasado', 'falta', ''], 'la marca del núcleo de cada aviso (hoy, pasada, hecha, sesión de hoy)');   // al día a propósito (D-411): lo hecho hoy va a «Hechas hoy»
      const L = [...await M.personal.lista(), ...await M.personal.hechasHoy()], mt = id => { const x = L.find(y => y.id === id); return x ? x.marca : 'falta'; };
      igual([hoy, man, pas, hecha, ses, sesp].map(mt), ['hoy', 'man', 'pasado', '', '', 'pasado'], 'la marca del núcleo de cada tarea (la lista del iPhone; una sesión pasada en rojo, como en Avisos)');
      await paginaAbierta(); await M.personal.set({ avTareas: true, vista: 'lista' }); await M.personal.render();   // con «Todas», la hecha de hoy en su sitio (D-411)
      const cl = id => { const e = q(`.pp-av[data-tid="${id}"]`); return e ? ['sinprog', 'pp-avhoy', 'pp-avpas'].filter(c => e.classList.contains(c)).join(' ') : 'falta'; };
      igual([hoy, pas, hecha, ses, sesp].map(cl), ['falta', 'falta', 'falta', '', 'sinprog pp-avpas'], 'las marcas en Avisos');   // al día a propósito (D-930): sin tareas
      const tk = id => q(`.pp-tk[data-tid="${id}"]`), mkc = e => e ? (e.className.match(/pp-mk-\w+/) || [''])[0] : 'falta';
      const cs = e => W.getComputedStyle(e), tok = n => cs(q('#mesa')).getPropertyValue(n).trim();
      for (const th of ['light', 'dark']) await enTema(th, async () => {
        const redS = rgbDe(tok('--red-soft'));
        igual(rgbDe(cs(q(`.pp-av[data-tid="${sesp}"]`)).backgroundColor), redS, th + ': la sesión pasada en Avisos sin su tinte');
        { const f = q(`.pp-av[data-tid="${sesp}"]`), sh = deRegla(/\.pp-av\.sinprog:hover/, 'box-shadow', f); ok(sh && /0px 0px 0px 1px inset/.test(sh) && /3px 0px 0px 0px inset/.test(sh), `${th}: en Avisos, al pasar, sin el contorno o sin la franja: ${sh}`); }
      });
      // la Lista, en la página de un esporádico (al día a propósito, D-972)
      await epAbre('an1esp'); igual([hoy, man, pas].map(id => mkc(tk(id))), ['pp-mk-hoy', 'pp-mk-man', 'pp-mk-pasado'], 'las marcas de Lista');
      for (const th of ['light', 'dark']) await enTema(th, async () => {
        const chgS = rgbDe(tok('--chg-soft')), redS = rgbDe(tok('--red-soft'));
        igual(rgbDe(cs(tk(hoy)).backgroundColor), chgS, th + ': Lista, la de hoy sin su tinte');
        ok(/inset/.test(cs(tk(hoy)).boxShadow) && /inset/.test(cs(tk(pas)).boxShadow), th + ': Lista, sin franja');
        ok(/inset/.test(cs(tk(man)).boxShadow) && rgbDe(cs(tk(man)).backgroundColor).join() !== chgS.join(), th + ': Lista, la de mañana no lleva solo la franja');
        igual(rgbDe(cs(tk(pas)).backgroundColor), redS, th + ': Lista, la pasada sin su tinte');
        for (const id of [hoy, pas]) { const f = tk(id).querySelector('.pp-tf'); ok(contraste(cs(f).color, cs(tk(id)).backgroundColor) >= 4.5, `${th}: la fecha sobre su tinte: ${contraste(cs(f).color, cs(tk(id)).backgroundColor).toFixed(2)}`); }
        // al pasar el ratón (la regla: el marco de la batería no recibe :hover, lección 79)
        for (const [re, soft, c] of [[/\.pp-tk\.pp-mk-hoy:hover/, chgS, '--chg'], [/\.pp-tk\.pp-mk-pasado:hover/, redS, '--red']]) {
          const bg = deRegla(re, 'background-color', q('.pp')) || deRegla(re, 'background', q('.pp')), sh = deRegla(re, 'box-shadow', q('.pp'));
          ok(bg && rgbDe(bg).join() === soft.join(), `${th}: al pasar, ${re.source} cambia el tinte: ${bg}`);
          ok(sh && /0px 0px 0px 1px inset/.test(sh), `${th}: al pasar, ${re.source} sin el contorno: ${sh}`);
          ok(contraste(tok(c), bg) >= 4.5, `${th}: al pasar, ${c} sobre la fila: ${contraste(tok(c), bg).toFixed(2)}`);
        }
      });
      M.personal._p.salirEsp(false); await M.personal.set({ vista: 'semana' }); await M.personal.render();
      const fi = id => q(`.pp-fi[data-tid="${id}"]`);
      igual([hoy, pas, man, ses].map(id => mkc(fi(id))), ['pp-mk-hoy', 'pp-mk-pasado', 'pp-mk-man', ''], 'las marcas de Semana');
      ok(rgbDe(cs(fi(hoy)).backgroundColor).join() === rgbDe(cs(fi(man)).backgroundColor).join() && rgbDe(cs(fi(pas)).backgroundColor).join() === rgbDe(tok('--red-soft')).join() && rgbDe(cs(fi(hoy)).backgroundColor).join() !== rgbDe(tok('--red-soft')).join(), 'Semana: solo el tinte de lo pasado');   // al día a propósito (D-938): el de hoy lo dice su día, en el acento
      await M.personal.set({ vista: 'mes' }); await M.personal.render();
      const mm = id => q(`.pp-mt[data-tid="${id}"]`);
      igual([hoy, pas].map(id => mkc(mm(id))), ['pp-mk-hoy', 'pp-mk-pasado'], 'las marcas de Mes');
      ok(rgbDe(cs(mm(hoy)).backgroundColor).join() !== rgbDe(tok('--red-soft')).join() && rgbDe(cs(mm(pas)).backgroundColor).join() === rgbDe(tok('--red-soft')).join(), 'Mes: sin el tinte');
    } finally { if (M.personal) await M.personal.set({ vista: 'lista' }); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('AN2', 'En el iPhone, las marcas del Mac, sacadas del núcleo (D-300, D-287): en Hoy, con «Tareas», una tarea de hoy sin hacer va tintada en amarillo con su franja, una pasada en rojo, una hecha tachada, sobre el tinte la baldosa sin fondo; en Tareas, cada tarea con su marca (mañana, la franja) y «Se ha pasado» en rojo', async () => {
    await tableroMovil();
    const h = M._in.hoy(), d = n => new W.Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1, +h.slice(8, 10) + n)).toISOString().slice(0, 10);
    const t = async (txt, fecha) => (await M.personal.tarea({ txt, fecha, cliente: CLIENTE })).id;
    try {
      await t('AN2 de hoy', d(0)); await t('AN2 pasada', d(-2)); await t('AN2 de mañana', d(1));
      await M.personal.hecha(await t('AN2 hecha', d(0)), true);
      await enMovilPagina(async () => {
        await M.movil.releer();
        const sw = () => W.document.querySelector('#movil [data-a="avt"]');
        await hasta(() => sw() && W.document.querySelector('#movil .cifras'), 6000, 'Hoy');
        sw().click();
        await hasta(() => W.document.getElementById('movil').innerText.includes('AN2 de hoy'), 4000, 'las tareas en Hoy');
        const fila = (sel, txt) => [...W.document.querySelectorAll(sel)].find(f => f.textContent.includes(txt)), mk = e => e ? ['mk-hoy', 'mk-man', 'mk-pasado', 'hecha'].filter(c => e.classList.contains(c)).join(' ') : 'falta';
        igual(['AN2 de hoy', 'AN2 pasada', 'AN2 hecha'].map(x => mk(fila('#movil .fila', x))), ['mk-hoy', 'mk-pasado', 'falta'], 'las marcas de Hoy');   // al día a propósito (D-411): lo hecho hoy va a «Hechas hoy»
        const cs = e => W.getComputedStyle(e), tok = n => cs(W.document.getElementById('movil')).getPropertyValue(n).trim();
        const fh = fila('#movil .fila', 'AN2 de hoy'), fp = fila('#movil .fila', 'AN2 pasada'), fx = fila('#movil .fila', 'AN2 hecha');
        igual([rgbDe(cs(fh).backgroundColor), rgbDe(cs(fp).backgroundColor)], [rgbDe(tok('--chg-soft')), rgbDe(tok('--red-soft'))], 'Hoy: los tintes');
        // al día a propósito (D-507): en Hoy la fila que se desliza lleva su franja en su envoltorio, que no se mueve con ella
        const franja = f => /inset/.test(cs(f).boxShadow) || (f.parentElement.matches('.mv-dzw') && W.getComputedStyle(f.parentElement, '::after').width === '3px' && rgbDe(W.getComputedStyle(f.parentElement, '::after').backgroundColor).join() === rgbDe(tok(f.classList.contains('mk-pasado') ? '--red' : '--chg')).join());
        ok(franja(fh) && franja(fp), 'Hoy: sin franja');
        ok(!fx, 'Hoy: la hecha de hoy sigue en Hoy');   // al día a propósito (D-411): lo hecho hoy va a «Hechas hoy»
        const ico = fh.querySelector('.ft.ico'); ok(!ico || cs(ico).backgroundColor === 'rgba(0, 0, 0, 0)', 'Hoy: la baldosa del icono con fondo sobre el tinte');
        // al día a propósito (D-651, sustituye en parte D-300): al tocar, una fila marcada conserva su tinte, más oscuro (una décima de su color),
        // y no lleva contorno (el de 1 px se cortaba en las esquinas de la lista); abierta con sus botones (dz-on), su tinte de siempre (JF3 lo mide)
        const act = reglasDe(/\.fila(\.mk-(hoy|pasado)|:is\(\.mk-hoy,\s*\.mk-pasado\))(:not\(\.inf\))?:active/), fondo = r => r.style.getPropertyValue('background') || r.style.getPropertyValue('background-color'), conFondo = act.filter(fondo);
        ok(conFondo.length === 4 && conFondo.every(r => /--(chg|red)-soft/.test(fondo(r))) && act.every(r => !/1px/.test(r.style.getPropertyValue('box-shadow'))), 'al tocar, la fila pierde su tinte o lleva contorno: ' + act.map(r => r.cssText).join(' | '));
        ok(reglasDe(/\.fila:is\(\.mk-hoy,\s*\.mk-man\) \.hr/).some(r => /--chg/.test(r.style.color)), 'la hora de mañana no va en --chg, como en el Mac');
        const P = M.personal._p, h0 = M._in.hoy(); igual(P && P.marcaT ? [d(0), d(1), d(-2)].map(f => P.marcaT({ tipo: 'tarea', fecha: f }, h0)) : null, ['hoy', 'man', 'pasado'], 'el iPhone no tiene la marca del núcleo para una fecha cambiada a medio guardar');
        await irMovil('#tareas', '#movil .tarea');
        // al día a propósito (D-762, D-763): lo de mañana va en «Esta semana»; lo hecho hoy, abierto; y lo pasado lo dice su grupo, en rojo, sin línea bajo el título
        igual(['AN2 de hoy', 'AN2 pasada', 'AN2 hecha'].map(x => mk(fila('#movil .tarea', x))), ['mk-hoy', 'mk-pasado', 'hecha'], 'las marcas de Tareas');
        const r = W.document.querySelector('#movil main .sec-h.roja h2');
        ok(r && /Se ha pasado/.test(r.textContent) && rgbDe(cs(r).color).join() === rgbDe(tok('--red')).join() && rgbDe(cs(r.querySelector('.n')).color).join() === rgbDe(tok('--red')).join() && !W.document.querySelector('#movil .titulo p'), '«Se ha pasado» y su número no van en rojo: ' + (r ? r.outerHTML : W.document.querySelector('#movil main').innerHTML.slice(0, 400)));
        await irMovil('#tareas/semana', '#movil .tarea'); igual(mk(fila('#movil .tarea', 'AN2 de mañana')), 'mk-man', 'la marca de mañana');
      });
    } finally { await sinTareas(); }
  });

  prueba('AN3', 'El calendario de una fecha nunca se estrecha (D-301): un campo cerca del borde derecho abre su calendario a 280 px, entero dentro de la ventana y movido a la izquierda; el campo de la ventana de vencidas mide 32 px, como los demás', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.controles, 4000, 'controles.js');
    M._in.openDetail('r1', 0);
    await hasta(() => q('.detail .card'), 3000, 'la ventana');
    const caja = D.createElement('div'); caja.style.cssText = 'position:fixed;top:120px;right:80px;z-index:90';
    caja.innerHTML = '<input type="date" aria-label="Prueba AN3" value="2026-11-10">';
    const vf = D.createElement('div'); vf.className = 'vform'; vf.innerHTML = '<input type="date" aria-label="Prueba AN3, vencidas" value="2026-11-10"><button type="button" class="btn">Mover</button><input type="text" data-v="motivo" aria-label="Prueba AN3, motivo">';
    q('.detail .card').append(caja, vf);
    try {
      const g = await hasta(() => gem(caja.querySelector('input')), 2000, 'el campo de fecha');
      g.querySelector('.mx-cal').click();
      const pop = await hasta(() => capa(), 1500, 'el calendario');
      await espera(300);
      const r = pop.getBoundingClientRect(), vw = D.documentElement.clientWidth;
      cerca(r.width, 280, 1, 'el calendario se estrecha');
      ok(r.left >= 7.5 && r.right <= vw - 7.5, `el calendario se sale de la ventana: ${r.left.toFixed(1)}–${r.right.toFixed(1)} de ${vw}`);
      ok(r.left < g.getBoundingClientRect().left, 'el calendario no se movió a la izquierda');
      const ox = parseFloat(pop.style.transformOrigin), gr = g.getBoundingClientRect();
      ok(ox > 0 && Math.abs(r.left + ox - (gr.left + gr.width / 2)) <= 2, `movido a la izquierda, no nace de su campo: origen ${pop.style.transformOrigin}`);
      D.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); await espera(200);
      const gv = await hasta(() => gem(vf.querySelector('input')), 2000, 'el campo de vencidas');
      cerca(gv.getBoundingClientRect().height, 32, 0.5, 'el campo de vencidas no mide 32 px');
      cerca(vf.querySelector('button.btn').getBoundingClientRect().height, 32, 0.5, 'el botón de la fila de vencidas no mide 32 px');
      cerca(vf.querySelector('input[data-v="motivo"]').getBoundingClientRect().height, 32, 0.5, '«Motivo» no mide 32 px');
    } finally { caja.remove(); vf.remove(); M._in.closeDetail(); }
  });

  prueba('AN4', 'Dónde está el ratón, también en lo vacío (D-302): un hueco lleva el mismo anillo que una publicación, salvo en «Vista cliente»; una publicación sin foto, el suyo; los dos aparecen y se van con --d1; un día del calendario del tablero, el fondo de pasar el ratón del calendario de fechas, salvo en «Vista cliente» y mientras se suelta algo; con «reducir movimiento», al instante', async () => {
    const LS = 'mesa-cal-plegado', antes = W.localStorage.getItem(LS); W.localStorage.setItem(LS, '0');
    try {
      await tablero([pub(1), pub(2)]);
      await poner('r1', [await foto('an4.jpg')]);
      await huecoMas();
      await hasta(() => M.calendario && q('.side > .cal .cgrid'), 4000, 'el calendario');
      const cs = (e, p) => W.getComputedStyle(e, p), d1 = msDe(cs(q('#mesa')).getPropertyValue('--d1'));
      const hueco = q('.feed .grid .cell.filler'), vacia = celda('r2');
      ok(hueco && vacia && vacia.classList.contains('empty'), 'falta el hueco o la publicación sin foto');
      for (const [c, n] of [[hueco, 'el hueco'], [vacia, 'la publicación sin foto'], [celda('r1'), 'la publicación']]) {
        const a = cs(c, '::after');
        ok(a.content !== 'none' && a.opacity === '0' && /inset/.test(a.boxShadow), `${n}: sin su anillo guardado en reposo (${a.content}, ${a.opacity})`);
        igual(msDe(a.transitionDuration), 0, `${n}: el anillo no se va al instante`);
      }
      // al dejar de soltar sobre una casilla, ningún anillo
      celda('r1').classList.add('over'); await espera(30); celda('r1').classList.remove('over');
      igual(cs(celda('r1'), '::after').opacity, '0', 'al dejar de soltar, la casilla enseña un anillo');
      vacia.dispatchEvent(new W.PointerEvent('pointerover', { bubbles: true }));
      await hasta(() => vacia.classList.contains('calhi'), 2000, 'el enlace de la publicación sin foto');
      igual(msDe(cs(vacia, '::after').transitionDuration), d1, 'el anillo no aparece con --d1'); await espera(d1 + 150);
      igual(cs(vacia, '::after').opacity, '1', 'la publicación sin foto no lleva el anillo');
      q('.side > .cal .calhead').dispatchEvent(new W.PointerEvent('pointerover', { bubbles: true })); await espera(30);
      igual(cs(vacia, '::after').opacity, '0', 'el anillo no se va al instante');
      const rh = reglasDe(/\.cell\.filler:not\(\.over\):hover::after/);
      ok(rh.length && rh.every(r => r.style.opacity === '1' && /#mesa:not\(\.client\)/.test(r.selectorText)), 'el hueco: sin su anillo al pasar, o también en «Vista cliente»: ' + rh.map(r => r.cssText).join(' | '));
      const rd = reglasDe(/\.cday\[data-day\]:not\(\.cover\):not\(\.cno\):hover/);
      ok(rd.length && rd.every(r => !/:not\(\.client\)/.test(r.selectorText) && /--cx-hov/.test(r.style.getPropertyValue('background') || r.style.getPropertyValue('background-color'))), 'el día: sin el fondo de pasar el ratón, o sin él en «Vista cliente»: ' + rd.map(r => r.cssText).join(' | '));   // al día a propósito: también en «Vista cliente» (D-313)
      ok(rd.some(r => /background-color/.test(r.style.getPropertyValue('transition')) && /--d1/.test(r.style.getPropertyValue('transition'))), 'el día no aparece con --d1: ' + rd.map(r => r.cssText).join(' | '));
      const dia = q('.side > .cal .cday[data-day]');
      igual(msDe(cs(dia).transitionDuration.split(',')[0]), 0, 'el fondo del día no se va al instante (deja estela al soltar)');
      for (const k of ['cover', 'cno']) { dia.classList.add(k); const bg = cs(dia).backgroundColor; dia.classList.remove(k); ok(rgbDe(bg).join() === rgbDe(cs(q('#mesa')).getPropertyValue(k === 'cover' ? '--acc-soft' : '--red-soft').trim()).join(), `al soltar (${k}), el resaltado no sale al momento: ${bg}`); }
      const rr = reglasReduce(/\.cell\.calhi:not\(\.over\)::after|\.cday\[data-day\]:not\(\.cover\)/);
      ok(rr.some(r => /\.cell\.calhi/.test(r.selectorText) && /\.cell\.filler/.test(r.selectorText) && r.style.transition === 'none') && rr.some(r => /\.cday\[data-day\]/.test(r.selectorText) && r.style.transition === 'none'), 'con «reducir movimiento» sigue la animación: ' + rr.map(r => r.cssText).join(' | '));
    } finally { if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
  });

  prueba('HV1', 'El ratón en todos los calendarios (D-313, sustituye en parte D-302): cada día toma el fondo --cx-hov al pasar el ratón, que aparece con --d1 y se va al instante, también los que no responden al clic: el calendario del tablero también en la «Vista cliente», el de la página de solo contenido, Semana y Mes de Tareas, la tira de días de cada cliente y el calendario del portal; con «reducir movimiento», al instante; el cursor no promete un clic', async () => {
    const sin = t => t.replace(/:hover/g, '');
    const conFondo = (re, n) => { const rs = reglasDe(re); ok(rs.length && rs.every(r => /--cx-hov/.test(r.style.getPropertyValue('background') || r.style.getPropertyValue('background-color')) && /background-color/.test(r.style.getPropertyValue('transition')) && /--d1/.test(r.style.getPropertyValue('transition'))), `${n}: sin el fondo al pasar o sin --d1: ` + rs.map(r => r.cssText).join(' | ')); return rs; };
    const reposo0 = (el, n) => igual(msDe(W.getComputedStyle(el).transitionDuration.split(',')[0]), 0, `${n}: el fondo no se va al instante`);
    const cursor = (el, n) => ok(['auto', 'default'].includes(W.getComputedStyle(el).cursor), `${n}: el cursor promete un clic: ` + W.getComputedStyle(el).cursor);
    const LS = 'mesa-cal-plegado', antes = W.localStorage.getItem(LS); W.localStorage.setItem(LS, '0');
    try {
      await tablero([pub(1)]); M._in.render();
      await hasta(() => q('.side > .cal .cday[data-day]'), 4000, 'el calendario del tablero');
      const rd = conFondo(/\.cday\[data-day\]:not\(\.cover\):not\(\.cno\):hover/, 'el día del tablero');
      ok(rd.every(r => !/:not\(\.client\)/.test(r.selectorText)), 'sin el fondo en la «Vista cliente»: ' + rd.map(r => r.selectorText).join(' | '));
      ok(reglasReduce(/\.cday\[data-day\]:not\(\.cover\):not\(\.cno\):hover/).some(r => r.style.transition === 'none' && !/:not\(\.client\)/.test(r.selectorText)), 'el día con «reducir movimiento», con otro selector');
      await vistaCliente(true);
      try {
        const d = await hasta(() => q('.side > .cal .cday[data-day]'), 3000, 'el calendario en la «Vista cliente»');
        ok(rd.some(r => d.matches(sin(r.selectorText))), 'en la «Vista cliente» el fondo no llega al día'); reposo0(d, 'la «Vista cliente»'); cursor(d, 'un día en la «Vista cliente»');
        const otro = q('.side > .cal .cday.off[data-day], .side > .cal .cday.prevc[data-day], .side > .cal .cday.otromes[data-day]'); if (otro) ok(rd.some(r => otro.matches(sin(r.selectorText))), 'un día de otro mes, sin el fondo');
      } finally { await vistaCliente(false); }
      // la página de un cliente de solo contenido
      await tableroContenido();
      const dc = await hasta(() => q('.side > .cal .cday[data-day]'), 3000, 'su calendario');
      ok(rd.some(r => dc.matches(sin(r.selectorText))), 'en su página el fondo no llega al día'); reposo0(dc, 'su página'); cursor(dc, 'un día de su página');
    } finally { if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
    // la página personal: la tira de días de cada cliente, Semana y Mes de Tareas
    const rp = reglasDe(/\.pp-(sd|md):hover/), fondo = r => r.style.getPropertyValue('background') || r.style.getPropertyValue('background-color');
    ok(['sd', 'md'].every(k => rp.some(r => new RegExp(`\\.pp-${k}:hover`).test(r.selectorText) && /background-color/.test(r.style.getPropertyValue('transition')) && /--d1/.test(r.style.getPropertyValue('transition')))), 'la página personal: un día sin aparecer con --d1');
    ok(['sd', 'md'].every(k => rp.some(r => new RegExp(`\\.pp-${k}:hover`).test(r.selectorText) && /--cx-hov/.test(fondo(r))) && !rp.some(r => new RegExp(`\\.pp-${k}:hover`).test(r.selectorText) && /--bg-3/.test(fondo(r)))), 'la página personal: Semana y Mes, sobre Tareas en --panel desde D-371, --cx-hov como el calendario');
    ok(reglasReduce(/\.pp-(sd|md):hover/).some(r => r.style.transition === 'none' && ['sd', 'md'].every(k => new RegExp(`\\.pp-${k}:hover`).test(r.selectorText))), 'la página personal con «reducir movimiento» sigue animando');
    await paginaAbierta();
    try {
      await hasta(() => q('.clf .clf-d i'), 3000, 'la tira de un cliente'); igual(reglasDe(/\.(clf-d|pp-dia)[^,{]*:hover/).length, 0, 'la tira de la tarjeta no se pulsa: sin fondo al pasar');   // al día a propósito (D-768)
      // el fondo al pasar se distingue del día y de lo que hay detrás: si no, el día se funde y no «hace algo»
      const hondo = M._in.root() && W.getComputedStyle(q('#mesa')).getPropertyValue('--bg-3').trim(), tarjeta = W.getComputedStyle(q('.pp-tareas')).backgroundColor;
      ok(rgbDe(tarjeta).join() !== rgbDe(hondo).join(), 'Semana y Mes: su fondo al pasar es el de su tarjeta');
      await ppClic('[data-pp="pt-tar"]'); const sd = await hasta(() => q('.pp-sd'), 3000, 'Semana');
      ok(rgbDe(W.getComputedStyle(q('.pp-sd:not(.pas):not(.hoy)') || sd).backgroundColor).join() !== rgbDe(hondo).join(), 'Semana: su fondo al pasar es el de reposo'); ok(rp.some(r => sd.matches(sin(r.selectorText))), 'Semana sin el fondo'); reposo0(sd, 'Semana'); cursor(sd, 'un día de Semana');
      await ppClic('.pt-v [data-pp="tvista"][data-v="mes"]'); const md = await hasta(() => q('.pp-md'), 3000, 'Mes'); ok(rp.some(r => md.matches(sin(r.selectorText))), 'Mes sin el fondo'); reposo0(md, 'Mes'); cursor(md, 'un día de Mes');
      const fuera = q('.pp-md.fuera'); if (fuera) ok(rp.some(r => fuera.matches(sin(r.selectorText))), 'un día de otro mes, sin el fondo');
      await ppClic('.pt-v .pt-vx');
    } finally { paginaCerrada(); }
    // el portal: sus dos tokens con los valores de la Mesa, en claro y en oscuro, y la regla, solo con ratón
    const css = await (await W.fetch('../portal/portal.css?hv1=' + Date.now(), { cache: 'no-store' })).text();
    const claro = (css.match(/:root\{color-scheme:light;[^}]*\}/) || [''])[0], oscuro = (css.match(/prefers-color-scheme:dark\)\{:root\{[^}]*\}/) || [''])[0];
    ok(/--d1:\.12s/.test(claro) && /--cx-hov:var\(--bg-2\)/.test(claro) && /--cx-hov:var\(--bg-2\)/.test(oscuro), 'el portal sin --d1 o --cx-hov en claro y oscuro');
    ok(/@media \(hover:hover\)\{\.dia:hover\{background:var\(--cx-hov\);transition:background-color var\(--d1\) var\(--ease\)\}\}/.test(css) && /prefers-reduced-motion:reduce\)\{\.dia:hover\{transition:none\}\}/.test(css), 'el portal sin el fondo de sus días al pasar el ratón');
    ok(!/style=/.test(css), 'estilos en línea en el portal');
  });
  prueba('CB1', 'La cabecera del acuerdo, entera a 280 px (D-314): en «Editar cliente · Cobros», el acuerdo de cuándo a cuándo y cada cuánto baja de línea y «Ahora» se queda dentro, a la derecha, y el título con «+ Nuevo acuerdo» también baja; en «Acuerdo y pagos» de la página de solo contenido, su línea y cada factura, enteras', async () => {
    await tableroContenido();
    await hasta(() => M.cobrosUI, 8000, 'cobros.js');
    await CB().acuGuardar(CLIENTE, AU_ACU);
    const n2 = await CB().acuNuevo(CLIENTE, '2027-01'); await CB().acuCambiar(CLIENTE, n2.id, { importe: 3000, dia: 1, meses: 3, renueva: true });   // two: the old one folded, with its summary
    ok((await M.cobros.cargar([{ id: 'cb1-1', cliente: CLIENTE, periodo: '2026-05', hasta: '2026-10', importe: 2700, factura: 'CB1-1', emitida: '2026-05-01', vence: '2026-05-16', cobrada: '2026-05-10' }])).ok, 'cargar');
    const dentro = (cont, els, n, tol = .5) => { const c = cont.getBoundingClientRect(); for (const e of els) { const r = e.getBoundingClientRect(); ok(r.right <= c.right + tol && r.left >= c.left - tol, `${n}: «${e.textContent.trim().slice(0, 40)}» se sale (${Math.round(r.left)}–${Math.round(r.right)} de ${Math.round(c.left)}–${Math.round(c.right)})`); } };
    const entero = (els, n) => { for (const e of els) ok(e.scrollWidth <= e.clientWidth + 1, `${n}: «${e.textContent.trim().slice(0, 40)}» se corta`); };
    try {
      await coFicha(CLIENTE, 'cobros');
      const pane = await hasta(() => q('.detail[data-dlg="editclient"] .co-pane .co-ac-h'), 3000, '«Cobros»') && q('.detail[data-dlg="editclient"] .co-pane');
      for (const ancho of [280, 440]) {
      pane.style.width = ancho + 'px'; pane.style.maxWidth = ancho + 'px'; await espera(60);
      for (const h of qa('.co-pane .co-ac-h')) {
        const b = h.querySelector('b'), ch = h.querySelector('.co-ach'), sub = h.querySelector('.co-acs');
        if (!ch) continue;
        dentro(h, [b, ch, ...(sub ? [sub] : [])], 'la cabecera de un acuerdo'); entero([b, ...(sub ? [sub] : [])], 'la cabecera de un acuerdo');
        ok(ch.getBoundingClientRect().left >= b.getBoundingClientRect().right - 1, '«Ahora» o «Terminado» no van a la derecha');
        ok(!/\d (meses|mes|año|años)\b|\d €|cada \d/.test(b.textContent + (sub ? sub.textContent : '')) && !/\b(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic) \d{4}/.test(b.textContent), 'una cifra se puede separar de su unidad: ' + JSON.stringify(b.textContent + (sub ? sub.textContent : '')));
        ok(b.getBoundingClientRect().width >= (h.clientWidth - ch.getBoundingClientRect().width) * .6, `a ${ancho} px el título solo tiene la mitad del ancho (segunda ronda)`);
      }
      }
      ok(qa('.co-pane .co-ac-h .co-acs').length, 'sin un acuerdo plegado con su resumen');
      dentro(pane, [...q('.co-pane .co-acu-t').children].filter(e => e.getClientRects().length), 'el título', 4.5);   // «+ Nuevo acuerdo» lleva −4 px a la derecha a propósito (su fondo, alineado con el borde)
    } finally { M._in.closeDetail(); }
    // «Acuerdo y pagos» de su página, a 280 px
    const de = q('.main > .cont > .cont-der'); de.style.width = '280px'; de.style.justifySelf = 'start'; M._in.render(); await espera(80);
    try {
      const ls = [...de.querySelectorAll('.en-acu, .en-p .en-t b, .en-p .en-t span, .en-p .en-e')];
      ok(ls.length >= 3, 'sin su línea o sus facturas: ' + de.textContent);
      dentro(de, ls, '«Acuerdo y pagos»'); entero(ls, '«Acuerdo y pagos»');
    } finally { de.style.width = ''; de.style.justifySelf = ''; }
  });
  prueba('AN5', 'Los avisos de abajo en la terracota de la marca (D-303): fondo --acc y texto blanco (5,12:1) en claro y en oscuro; su botón, blanco y subrayado, con el foco blanco; en el iPhone igual, el de error con su triángulo rojo en un disco blanco; el portal, como la «Vista cliente»', async () => {
    await tablero([pub(1)]);
    const cs = e => W.getComputedStyle(e);
    for (const th of ['light', 'dark']) await enTema(th, async () => {
      M._in.toast('AN5 aviso ' + th, { action: 'Deshacer', onAction() {}, ms: 3000 });
      const t = await hasta(() => qa('.toast').find(x => x.textContent.includes('AN5 aviso ' + th)), 2000, 'el aviso');
      const acc = rgbDe(cs(q('#mesa')).getPropertyValue('--acc').trim());
      igual([rgbDe(cs(t).backgroundColor), rgbDe(cs(t).color)], [acc, [255, 255, 255]], th + ': el aviso no va blanco sobre --acc');
      ok(contraste(cs(t).color, cs(t).backgroundColor) >= 4.5, th + ': el texto del aviso por debajo de 4,5:1');
      const b = t.querySelector('button');
      ok(b && rgbDe(cs(b).color).join() === '255,255,255' && /underline/.test(cs(b).textDecorationLine), th + ': el botón no va blanco y subrayado');
      igual(rgbDe(deRegla(/\.toast button:focus-visible/, 'outline-color') || 'rgb(1,2,3)'), [255, 255, 255], th + ': el foco del botón no es blanco');
      t.remove();
    });
    await enMovilPagina(async () => {
      const mv = W.document.getElementById('movil'), csm = e => W.getComputedStyle(e);
      for (const th of ['light', 'dark']) {
        if (th === 'dark') W.document.documentElement.dataset.theme = 'dark'; else delete W.document.documentElement.dataset.theme;
        await espera(200);
        for (const o of [{ ok: true }, { error: true }]) {
          M._in.movil.alAviso('AN5 iPhone', { ...o, ms: 3000 }); await espera(120);
          const t = W.document.querySelector('.toast'), sv = t.querySelector('svg'), acc = rgbDe(csm(mv).getPropertyValue('--acc').trim());
          igual([rgbDe(csm(t).backgroundColor), rgbDe(csm(t).color)], [acc, [255, 255, 255]], `${th}: el aviso del iPhone no va blanco sobre --acc`);
          if (o.error) ok(rgbDe(csm(sv).color).join() === '196,43,58' && rgbDe(csm(sv).backgroundColor).join() === '255,255,255', `${th}: el triángulo del error no va rojo en un disco blanco: ${csm(sv).color} ${csm(sv).backgroundColor}`);
          else igual(rgbDe(csm(sv).color), [255, 255, 255], th + ': el icono del aviso no es blanco');
        }
      }
      delete W.document.documentElement.dataset.theme;
    });
    const css = await (await W.fetch('../portal/portal.css?regresion=' + Date.now())).text();
    ok(/:root\{[^}]*--on-acc:#FFFFFF/i.test(css), 'el portal no tiene --on-acc');
    ok(/(^|\n)\.toast\{[^}]*background:var\(--acc\);color:var\(--on-acc\)/.test(css), 'el aviso del portal no va blanco sobre --acc');
    ok(/(^|\n)\.toast\{[^}]*width:max-content/.test(css), 'el aviso del portal no usa el ancho que necesita (a 375 se encoge a media pantalla)');
  });

  // ---------- ajustes de la 4.49, lote B, punto 3: los campos del acuerdo y el cobro por adelantado (D-304) ----------
  const aqCli = () => M._in.CL.find(c => c.id === CLIENTE);
  const aqTk = (el, key, o = {}) => el.dispatchEvent(new W.KeyboardEvent('keydown', { key, altKey: !!o.alt, shiftKey: !!o.shift, bubbles: true, cancelable: true }));
  async function aqOpcion(g, texto) {             // a dropdown of the Mesa: open its list and click an option by its text
    g.click(); const l = await hasta(() => q('.mx-pop.mx-list.on'), 2000, 'la lista de ' + texto);
    const o = [...l.querySelectorAll('.mx-o')].find(x => x.textContent === texto); ok(o, 'la lista no tiene «' + texto + '»'); o.click();
  }
  prueba('AQ1', 'El cobro por adelantado (D-304): la factura de un tramo se emite su día del mes de antes; «sin emitir» la del tramo que empieza el mes que viene, desde el día 1; con retraso una de este mes sin factura o una cuyo día ya pasó (también un acuerdo que nace el 20 desde el mes que viene con el día 5); la línea del acuerdo dice el ciclo en curso («Ahora cubre») y cuándo se factura, y su título cuándo renegociar (A49-1)', async () => {
    await tablero([pub(1)]);
    try {
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 10, plazo: 15, desde: '2026-05', meses: 6, renueva: true, renegociar: '2027-04-15', adelanto: true });   // «Se factura · El mes antes» (D-309)
      igual(CB().fechas('2026-12', CB().cuota(aqCli())), { emitida: '2026-11-10', vence: '2026-11-25' }, 'la de diciembre no se emite el 10 nov');
      await M.cobros.cargar([{ id: 'aq-11', cliente: CLIENTE, periodo: '2026-11', importe: 450, emitida: '2026-10-10', vence: '2026-10-25', cobrada: '2026-10-20' }]);
      relojEn('2026-11-03T10:00:00+01:00');
      let u = CB().urgente(CLIENTE); ok(u.e.k === 'sinemitir' && u.r.virtual && u.r.periodo === '2026-12' && u.r.emitida === '2026-11-10' && !u.r.tarde, 'el 3 nov, la de diciembre no sale «sin emitir» a tiempo: ' + json(u));
      let px = CB().proxima(CLIENTE); igual([px.mes, px.emitida, !!px.tarde], ['2026-12', '2026-11-10', false], 'la siguiente');
      relojEn('2026-11-20T10:00:00+01:00');
      u = CB().urgente(CLIENTE); ok(u.r.periodo === '2026-12' && u.r.tarde, 'el 20 nov, la de diciembre sin emitir no va con retraso: ' + json(u));
      ok(CB().proxima(CLIENTE).tarde, 'la siguiente pasada su fecha no va con retraso');
      await CB().borrar('aq-11');
      u = CB().urgente(CLIENTE); ok(u.e.k === 'sinemitir' && u.r.periodo === '2026-11' && u.r.tarde, 'noviembre sin factura no va con retraso: ' + json(u));
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 300, dia: 5, plazo: 10, desde: '2026-12', adelanto: true });
      u = CB().urgente(CLIENTE); ok(u.r.periodo === '2026-12' && u.r.emitida === '2026-11-05' && u.r.tarde, 'un acuerdo que nace tarde: ' + json(u));
      // un semestral: el tramo de noviembre a abril se factura el 1 oct
      await CB().acuGuardar(CLIENTE, { ...AU_ACU, adelanto: true });
      await M.cobros.cargar([{ id: 'aq-s1', cliente: CLIENTE, periodo: '2026-05', hasta: '2026-10', importe: 2700, emitida: '2026-04-01', cobrada: '2026-04-10' }]);
      relojEn('2026-08-10T10:00:00+02:00'); igual(CB().urgente(CLIENTE).e.k, 'cobrada', 'en agosto pide factura');
      px = CB().proxima(CLIENTE); igual([px.mes, px.hasta, px.emitida, px.vence], ['2026-11', '2027-04', '2026-10-01', '2026-10-16'], 'la siguiente del semestral');
      relojEn('2026-10-01T10:00:00+02:00'); u = CB().urgente(CLIENTE); ok(u.e.k === 'sinemitir' && u.r.periodo === '2026-11' && u.r.hasta === '2027-04' && !u.r.tarde, 'el 1 oct, el tramo de noviembre no sale «sin emitir»: ' + json(u));
      relojEn('2026-09-20T10:00:00+02:00'); igual(CB().urgente(CLIENTE).e.k, 'cobrada', 'en septiembre ya pide la de noviembre');
      // la línea: el ciclo en curso (A49-1) y cuándo se factura; renegociar, en su título
      relojEn('2026-11-20T10:00:00+01:00');
      const l1 = CB().resumen(aqCli()); ok(/^Ahora cubre may 2026 – abr 2027 · dos pagos de 2700 € · se facturan el día 1 del mes anterior$/.test(l1), 'la línea: ' + l1);
      relojEn('2027-06-10T10:00:00+02:00'); const l2 = CB().resumen(aqCli()); ok(/^Ahora cubre may 2027 – abr 2028 ·/.test(l2), 'la línea mezcla dos ciclos: ' + l2);
      relojEn('2026-03-10T10:00:00+01:00'); const l3 = CB().resumen(aqCli()); ok(/^Cubre may 2026 – abr 2027 ·/.test(l3), 'antes de empezar: ' + l3);
      ok(CB().titulo && /^Renegociar el 1 abr 2027/.test(CB().titulo(aqCli())), 'el título no dice cuándo renegociar: ' + (CB().titulo && CB().titulo(aqCli())));
      ok(!/renegociar/i.test(l3), 'la línea habla de renegociar');
    } finally { relojVuelve(); }
  });
  prueba('AQ2', 'Los campos del acuerdo, con opciones y calendario (D-304): «Se emite el día» Día 1 · 5 · 15 · Otro… (los días 1–28 en el aspecto del calendario; el elegido sale como opción); «Vence a los» 7 · 15 · 30 días · Otro… (un número en su sitio); «Cubre desde» un campo de mes que se escribe con su calendario de meses (‹ año ›, «Sin mes», «Este mes»); «Duración» 1 mes · 3 meses · 6 meses · 1 año · Sin fin · Otra… (el último mes, en el calendario de meses; sin «Cubre desde», apagada); lo guardado fuera de la lista se ve tal cual; la línea con su título', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.cobrosUI && M.personal && M.controles, 8000, 'cobros.js, personal.js y controles.js');
    const campo = k => q(`.detail [data-co="cuota"][data-k="${k}"]`), gem = k => campo(k) && M.controles.gemelo(campo(k));
    const txt = k => { const g = gem(k); return !g ? null : g.classList.contains('mx-f') ? g.querySelector('.mx-in').value : (g.querySelector('.mx-t') || g).textContent.trim(); };
    await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 10, plazo: 10, desde: '2026-05', meses: 24, renueva: true, renegociar: '2027-04-15' });
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await CB().dlgCliente(CLIENTE, 'cobros');
      await hasta(() => campo('dia') && campo('dia').tagName === 'SELECT' && gem('dia') && gem('plazo') && gem('desde') && gem('meses'), 4000, 'los campos del acuerdo con sus controles');
      igual(['dia', 'plazo', 'desde', 'meses'].map(txt), ['Día 10', '10 días', 'may 2026', '2 años'], 'lo guardado fuera de la lista');
      ok(/^Renegociar el 15 abr 2027/.test(q('.detail .co-acu-n').title), 'el título de la línea: ' + q('.detail .co-acu-n').title);
      const ops = k => [...campo(k).options].filter(o => !o.hidden).map(o => o.textContent);
      igual(ops('dia'), ['Día 1', 'Día 5', 'Día 10', 'Día 15', 'Otro…'], 'las opciones del día');
      igual(ops('plazo'), ['7 días', '10 días', '15 días', '30 días', 'Otro…'], 'las opciones de «Vence a los»');
      igual(ops('meses'), ['1 mes', '3 meses', '6 meses', '1 año', '2 años', 'Sin fin', 'Otra…'], 'las opciones de la duración');
      // «Otro…» del día: los días 1–28
      await aqOpcion(gem('dia'), 'Otro…');
      const rej = await hasta(() => q('.mx-pop.mx-rejpop.on'), 2000, 'los días del mes');
      igual([rej.querySelectorAll('.mx-d').length, rej.offsetWidth], [28, 280], 'los días 1–28 a 280 px'); ok(/Día de cada mes/.test(rej.textContent), 'el título de los días');
      rej.querySelector('.mx-d[data-v="12"]').click();
      await hasta(() => CB().acuerdo(aqCli()).dia === 12, 3000, 'el día 12'); await hasta(() => txt('dia') === 'Día 12', 3000, '«Día 12» en el campo');
      // «Otro…» de «Vence a los»: un número en su sitio
      await aqOpcion(gem('plazo'), 'Otro…');
      const otro = await hasta(() => q('.detail .co-otro'), 2000, 'el número de «Otro…»'); ok(D.activeElement === otro, 'el número no tiene el foco');
      otro.value = '20'; aqTk(otro, 'Enter');
      await hasta(() => CB().acuerdo(aqCli()).plazo === 20, 3000, 'vence a los 20'); await hasta(() => txt('plazo') === '20 días' && !q('.detail .co-otro'), 3000, '«20 días» en su sitio');
      // «Cubre desde»: se escribe, y su calendario de meses
      const mi = gem('desde').querySelector('.mx-in'); mi.focus(); mi.value = 'jun 2026'; aqTk(mi, 'Enter');
      await hasta(() => CB().acuerdo(aqCli()).desde === '2026-06', 3000, 'escribir «jun 2026»');
      gem('desde').querySelector('.mx-cal').click(); const cm = await hasta(() => q('.mx-pop.mx-mespop.on'), 2000, 'el calendario de meses');
      igual([cm.querySelector('.mx-ch b').textContent, cm.querySelectorAll('.mx-d').length, cm.offsetWidth], ['2026', 12, 280], 'el calendario de meses');
      ok(/Sin mes/.test(cm.textContent) && /Este mes/.test(cm.textContent), 'sin «Sin mes» ni «Este mes»');
      ok(cm.querySelector('.mx-d[data-v="2026-06"][aria-selected="true"]'), 'el mes guardado no va marcado');
      cm.querySelector('.mx-d[data-v="2026-07"]').click(); await hasta(() => CB().acuerdo(aqCli()).desde === '2026-07', 3000, 'julio desde el calendario');
      // «Duración · Otra…»: el último mes de cada ciclo (sin fin, el calendario empieza en «Cubre desde»)
      coCambiar(campo('meses'), ''); await hasta(() => CB().acuerdo(aqCli()).meses === null, 3000, 'sin fin');
      await aqOpcion(gem('meses'), 'Otra…');
      const cm2 = await hasta(() => q('.mx-pop.mx-mespop.on'), 2000, 'los meses de «Otra…»');
      ok(cm2.querySelector('.mx-d[data-v="2026-06"]').disabled, 'un mes antes de «Cubre desde» se puede elegir');
      cm2.querySelector('.mx-nav.sig').click(); cm2.querySelector('.mx-d[data-v="2027-04"]').click();
      await hasta(() => CB().acuerdo(aqCli()).meses === 10, 3000, '«Otra…» hasta abril: 10 meses'); await hasta(() => txt('meses') === '10 meses', 3000, '«10 meses» en el campo');
      coCambiar(campo('meses'), '12'); await hasta(() => CB().acuerdo(aqCli()).meses === 12, 3000, '1 año'); await hasta(() => txt('meses') === '1 año', 3000, '«1 año»');
      coCambiar(campo('meses'), ''); await hasta(() => CB().acuerdo(aqCli()).meses === null, 3000, 'sin fin'); await hasta(() => campo('renueva').disabled, 3000, '«Al acabar» sin fin');
      coCambiar(campo('desde'), ''); await hasta(() => CB().acuerdo(aqCli()).desde === '', 3000, 'sin «Cubre desde»');
      await hasta(() => campo('meses').querySelector('option[data-accion="mes"]').disabled, 3000, '«Otra…» sin «Cubre desde» apagada');
    } finally { relojVuelve(); if (M.controles) M.controles.cerrar(); M._in.closeDetail(); }
  });
  prueba('AQ3', '«Inicio de ciclo» y «Entregas antes del día» con el selector de día (D-304): en «Nuevo cliente» y en «Datos», Día 1 · 5 · 15 · Otro… (y «Sin día» en las entregas); «Otro…» elige otro día y se guarda; el doble clic de «Inicio de ciclo» vuelve al día 1 (D-159); las teclas del campo de mes: ↑ ↓ un mes, ⇧ un año, ⌥↓ abre los meses (← → un mes, ↑ ↓ tres, Intro elige, Esc vuelve al campo)', async () => {
    await tablero([pub(1)]); await sinTareas();
    const hechos = [];
    try {
      await nuevoCliente('redes'); let fm = q('.detail [data-form="newclient"]');
      igual([fm.elements.cycleDay.tagName, fm.elements.cycleDay.value, [...fm.elements.cycleDay.options].map(o => o.textContent)], ['SELECT', '1', ['Día 1', 'Día 5', 'Día 15', 'Otro…']], 'el inicio de ciclo');
      await aqOpcion(M.controles.gemelo(fm.elements.cycleDay), 'Otro…');
      const rej = await hasta(() => q('.mx-pop.mx-rejpop.on'), 2000, 'los días'); rej.querySelector('.mx-d[data-v="12"]').click();
      await hasta(() => fm.elements.cycleDay.value === '12', 2000, 'el día 12');
      q('.detail label.dcl[for="nc-cycle"]').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 }));
      await hasta(() => fm.elements.cycleDay.value === '1', 2000, 'el doble clic, día 1');
      fm.elements.cycleDay.value = '12'; fm.elements.name.value = 'Ciclo AQ3'; fm.requestSubmit();
      const c1 = await hasta(() => M._in.CL.find(c => c.name === 'Ciclo AQ3'), 3000, 'el cliente'); hechos.push(c1.id); igual(c1.cycleDay, 12, 'el inicio de ciclo elegido');
      await nuevoCliente('contenido'); fm = q('.detail [data-form="newclient"]');
      igual([fm.elements.entregasDia.tagName, fm.elements.entregasDia.value, [...fm.elements.entregasDia.options].map(o => o.textContent)], ['SELECT', '', ['Sin día', 'Día 1', 'Día 5', 'Día 15', 'Otro…']], 'las entregas');
      fm.elements.name.value = 'Contenido AQ3'; fm.elements.entregasDia.value = '15'; fm.requestSubmit();
      const c2 = await hasta(() => M._in.CL.find(c => c.name === 'Contenido AQ3'), 3000, 'el de solo contenido'); hechos.push(c2.id); igual(c2.entregasDia, 15, 'el día de entregas');
      await CB().dlgCliente(c1.id, 'datos'); const fd = await hasta(() => q('.detail [data-form="editclient"]'), 3000, '«Datos»');
      igual([fd.elements.cycleDay.tagName, fd.elements.cycleDay.value], ['SELECT', '12'], 'el inicio de ciclo guardado, en «Datos»');
      M._in.closeDetail(); await espera(40);
      await CB().dlgCliente(c2.id, 'datos'); const fe = await hasta(() => q('.detail [data-form="editclient"]'), 3000, '«Datos» del de solo contenido');
      igual([fe.elements.entregasDia.tagName, fe.elements.entregasDia.value], ['SELECT', '15'], 'el día de entregas, en «Datos»');
      M._in.closeDetail(); await espera(40);
      // las teclas del campo de mes
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 1, plazo: 15, desde: '2026-05' });
      await CB().dlgCliente(CLIENTE, 'cobros');
      const gm = await hasta(() => { const n = q('.detail [data-co="cuota"][data-k="desde"]'); return n && n.type === 'month' && M.controles.gemelo(n); }, 4000, 'el campo de mes');
      gm.querySelector('.mx-in').focus();
      const desde = () => CB().acuerdo(aqCli()).desde, mi = () => M.controles.gemelo(q('.detail [data-co="cuota"][data-k="desde"]')).querySelector('.mx-in');
      aqTk(mi(), 'ArrowUp'); await hasta(() => desde() === '2026-06', 3000, '↑ un mes');
      await hasta(() => D.activeElement === mi(), 2000, 'el campo de mes, dibujado otra vez, no conserva el foco');
      aqTk(mi(), 'ArrowDown', { shift: true }); await hasta(() => desde() === '2025-06', 3000, '⇧↓ un año');
      await hasta(() => D.activeElement === mi(), 2000, 'el foco tras ⇧↓');
      aqTk(mi(), 'ArrowDown', { alt: true }); await hasta(() => q('.mx-pop.mx-mespop.on'), 2000, '⌥↓ abre los meses');
      await hasta(() => D.activeElement && D.activeElement.dataset && D.activeElement.dataset.v === '2025-06', 2000, 'el foco en el mes');
      aqTk(D.activeElement, 'ArrowRight'); igual(D.activeElement.dataset.v, '2025-07', '→ un mes');
      aqTk(D.activeElement, 'ArrowDown'); igual(D.activeElement.dataset.v, '2025-10', '↓ tres meses');
      aqTk(D.activeElement, 'Enter'); await hasta(() => desde() === '2025-10', 3000, 'Intro elige');
      await hasta(() => D.activeElement === mi(), 2000, 'el foco tras Intro');
      aqTk(mi(), 'ArrowDown', { alt: true }); await hasta(() => q('.mx-pop.mx-mespop.on'), 2000, 'otra vez');
      aqTk(D.activeElement, 'Escape'); await hasta(() => !q('.mx-pop.mx-mespop.on'), 2000, 'Esc no cierra'); ok(D.activeElement === mi(), 'Esc no vuelve al campo');
    } finally { if (M.controles) M.controles.cerrar(); M._in.closeDetail(); for (const id of hechos) await M.removeClient(id); await sinTareas(); }
  });
  // ---------- ajustes de la 4.49, lote B, puntos 4 y 5: acuerdos con historial y paquetes (D-305 a D-307) ----------
  const AL_PAQ = [{ nombre: 'Paquete A', precio: 300, incluye: ['8 fotos al mes', '2 reels'] }, { nombre: 'Paquete B', precio: 450, incluye: ['12 fotos al mes', '4 reels', '1 sesión al mes'] }, { nombre: 'Paquete C', precio: 700, incluye: ['20 fotos al mes', '8 reels', '2 sesiones al mes'] }];   // inventados (los reales los da Kevin)
  prueba('AL1', 'Acuerdos con historial y paquetes, datos (D-305 a D-307): IndexedDB 26 con «acuerdos» y «paquetes»; el acuerdo de antes se lee como el primero y, al cambiarlo, pasa al almacén con su id y sale del cliente; un acuerdo nuevo desde un mes cierra el anterior el mes de antes; «Termina en» manda; cada factura cae en el acuerdo de su primer mes y la siguiente sale del acuerdo de su mes; borrar deja una lápida y «Deshacer» lo devuelve; MESA.cobros.acuerdos y MESA.cobros.paquetes; cada acuerdo guarda su copia del paquete; «⇅ Exportar» v21 los lleva y al importar gana el más reciente (también una lápida); un archivo v20 más viejo no los pisa; uno mal formado no entra; borrar un cliente se lleva sus acuerdos', async () => {
    await tablero([pub(1)]);
    const st = await new Promise(res => { const o = W.indexedDB.open('mesa-feed'); o.onsuccess = () => { const x = { v: o.result.version, n: [...o.result.objectStoreNames] }; o.result.close(); res(x); }; o.onerror = () => res({}); });
    igual(st.v, V_IDB, 'la versión de IndexedDB'); ok(['acuerdos', 'paquetes'].every(n => (st.n || []).includes(n)), 'faltan los almacenes: ' + json(st.n));
    const cli = () => M._in.CL.find(c => c.id === CLIENTE), lid = CLIENTE + '-a1';
    try {
      relojEn('2026-11-20T10:00:00+01:00');
      // el de antes, el primero
      await coCliente({ importe: 450, dia: 5, plazo: 15 });
      let l = CB().acuerdos(CLIENTE); ok(l.length === 1 && l[0].id === lid && l[0].legado && l[0].importe === 450, 'el acuerdo de antes no es el primero: ' + json(l));
      ok(!(await M._in.idbGet('acuerdos', lid)), 'leerlo lo escribe');
      // al cambiarlo, al almacén
      await CB().acuGuardar(CLIENTE, { ...AU_ACU, pago: 'mensual', importe: 450, desde: '2026-05', meses: null });
      const r1 = await M._in.idbGet('acuerdos', lid), c1 = await M._in.idbGet('clients', CLIENTE);
      ok(r1 && r1.cliente === CLIENTE && r1.importe === 450 && r1.desde === '2026-05' && r1.at, 'no pasó al almacén: ' + json(r1));
      ok(!('acuerdo' in c1) && !('cuota' in c1) && c1.acuerdoAt, 'sigue en el cliente: ' + json(c1));
      // uno nuevo desde enero: el anterior cubre hasta diciembre
      const n2 = await CB().acuNuevo(CLIENTE, '2027-01'); ok(n2 && n2.id && n2.desde === '2027-01' && n2.importe === 450, 'el nuevo no copia lo de hoy: ' + json(n2));
      await CB().acuCambiar(CLIENTE, n2.id, { importe: 600, paquete: { id: 'p-x', nombre: 'Paquete B', incluye: ['12 fotos al mes'] } });
      l = CB().acuerdos(CLIENTE); igual(l.map(a => [a.id === lid ? 'a1' : 'a2', a.desde, a.cubreHasta]), [['a1', '2026-05', '2026-12'], ['a2', '2027-01', '']], 'lo que cubre cada uno');
      igual([CB().delMes(CLIENTE, '2026-12').id, CB().delMes(CLIENTE, '2027-03').id], [lid, n2.id], 'el acuerdo de cada mes');
      // la siguiente de enero, del nuevo: su importe
      await M.cobros.cargar([{ id: 'al-12', cliente: CLIENTE, periodo: '2026-12', importe: 450, emitida: '2026-11-05', vence: '2026-11-20', cobrada: '2026-11-10' }]);
      relojEn('2027-01-10T10:00:00+01:00'); const u = CB().urgente(CLIENTE);   // se factura en su mes (D-309), a propósito
      ok(u.e.k === 'sinemitir' && u.r.periodo === '2027-01' && u.r.importe === 600 && u.r.emitida === '2027-01-01', 'la de enero no sale del acuerdo nuevo: ' + json(u));
      relojEn('2026-11-20T10:00:00+01:00');
      // «Termina en» manda
      await CB().acuCambiar(CLIENTE, n2.id, { termina: '2027-06' }); igual(CB().acuerdos(CLIENTE)[1].cubreHasta, '2027-06', '«Termina en»');
      await CB().acuCambiar(CLIENTE, n2.id, { termina: '2026-11' }); igual(CB().acuerdos(CLIENTE)[1].termina, '', 'un «Termina en» antes de «Cubre desde» entra');
      // la API
      const api = await M.cobros.acuerdos(CLIENTE); ok(api.length === 2 && api[1].paquete && api[1].paquete.nombre === 'Paquete B' && !('legado' in api[0]), 'MESA.cobros.acuerdos: ' + json(api));
      ok((await M.cobros.acuerdos('nadie')).error, 'un cliente que no existe');
      let rp = await M.cobros.paquetes(AL_PAQ); ok(rp.ok && rp.paquetes === 3, 'MESA.cobros.paquetes: ' + json(rp));
      ok((await M.cobros.paquetes([{ precio: 10 }])).error, 'un paquete sin nombre entra');
      const cat = await M.cobros.paquetes(); igual(cat.map(p => p.nombre), ['Paquete A', 'Paquete B', 'Paquete C'], 'el catálogo');
      // la copia de cada acuerdo: cambiar el paquete no la toca
      const pb = cat.find(p => p.nombre === 'Paquete B'); await CB().acuCambiar(CLIENTE, n2.id, { paquete: { id: pb.id, nombre: pb.nombre, incluye: pb.incluye } });
      await CB().paqCambiar(pb.id, { incluye: ['1 foto'] }); igual(CB().acuerdos(CLIENTE)[1].paquete.incluye, ['12 fotos al mes', '4 reels', '1 sesión al mes'], 'cambiar el paquete cambia el acuerdo');
      // borrar con lápida y «Deshacer»
      const b = await CB().acuBorrar(n2.id); ok(b && b.rec && (await M._in.idbGet('acuerdos', n2.id)).borrado, 'borrar no deja una lápida');
      igual(CB().acuerdos(CLIENTE).length, 1, 'el borrado sigue'); igual(CB().acuerdos(CLIENTE)[0].cubreHasta, '', 'el anterior no vuelve a no tener fin');
      await CB().acuDevolver(b.rec); igual(CB().acuerdos(CLIENTE).length, 2, '«Deshacer» no lo devuelve');
      // exportar → importar
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo'); ok(d.acuerdos.length === 2 && d.paquetes.length === 3, 'el archivo sin acuerdos o paquetes: ' + json([d.acuerdos, d.paquetes]));
      await M._test.cobBorrarTodo(); igual(CB().acuerdos(CLIENTE).length, 0, 'vaciar');
      const dm = JSON.parse(json(d)); dm.clients.find(c => c.id === CLIENTE).acuerdoAt = new Date(Date.now() + 30000).toISOString();   // la marca de que el de antes pasó al almacén, más nueva que él: no lo borra (lo vio la batería entera)
      let x = await M.importData(dm, { confirm: false }); ok(x && x.ok, 'importar: ' + json(x));
      igual(CB().acuerdos(CLIENTE).map(a => a.desde), ['2026-05', '2027-01'], 'importar no los devuelve'); igual((await M.cobros.paquetes()).length, 3, 'importar no devuelve los paquetes');
      // lo más nuevo gana, también una lápida; lo más viejo no
      const nu = JSON.parse(json(d)), an = nu.acuerdos.find(a => a.id === n2.id); an.importe = 650; an.at = new Date(Date.now() + 60000).toISOString();
      nu.acuerdos.push({ id: 'pq-x', cliente: CLIENTE, borrado: true, at: new Date().toISOString() });
      await M.importData(nu, { confirm: false }); igual(CB().acuerdos(CLIENTE)[1].importe, 650, 'lo más nuevo no gana');
      const vi = JSON.parse(json(d)), av = vi.acuerdos.find(a => a.id === n2.id); av.importe = 1; av.at = '2026-01-01T00:00:00.000Z';
      await M.importData(vi, { confirm: false }); igual(CB().acuerdos(CLIENTE)[1].importe, 650, 'lo más viejo pisa');
      const la = JSON.parse(json(d)), al = la.acuerdos.find(a => a.id === n2.id); la.acuerdos = la.acuerdos.map(a => a.id === n2.id ? { id: a.id, cliente: CLIENTE, borrado: true, at: new Date(Date.now() + 120000).toISOString() } : a);
      await M.importData(la, { confirm: false }); igual(CB().acuerdos(CLIENTE).length, 1, 'una lápida más nueva no lo borra'); ok(al, 'el archivo');
      // un v20 con su acuerdo de antes más viejo no lo resucita
      const v20 = JSON.parse(json(d)); v20.v = 20; delete v20.acuerdos; delete v20.paquetes; const cv = v20.clients.find(c => c.id === CLIENTE); cv.acuerdo = { pago: 'mensual', importe: 1 }; cv.acuerdoAt = '2026-01-01T00:00:00.000Z';
      await M.importData(v20, { confirm: false }); ok(CB().acuerdos(CLIENTE)[0].importe === 450 && !('acuerdo' in (await M._in.idbGet('clients', CLIENTE))), 'un v20 viejo pisa el acuerdo');
      // mal formados no entran
      for (const [i, f] of [m => { m.acuerdos[0].pago = 'cada siglo'; }, m => { m.acuerdos[0].termina = '2020-01'; }, m => { m.acuerdos[0].at = 'ayer'; }, m => { m.paquetes[0].nombre = ''; }, m => { m.paquetes[0].incluye = 'todo'; }, m => { m.acuerdos = {}; }].entries()) {
        const m = JSON.parse(json(d)); f(m); ok((await M.importData(m, { confirm: false })).error, `entra algo mal formado (${i})`);
      }
      // borrar un cliente se lleva sus acuerdos
      await M.addClient({ id: CLIENTE2, name: NOMBRE2 }); await CB().acuGuardar(CLIENTE2, { pago: 'mensual', importe: 100, dia: 1, plazo: 5 });
      ok(CB().acuerdos(CLIENTE2).length === 1, 'el acuerdo del otro cliente'); const id2 = CB().acuerdos(CLIENTE2)[0].id;
      igual(await M.removeClient(CLIENTE2), true, 'borrar el otro cliente'); ok((await M._in.idbGet('acuerdos', id2)).borrado, 'su acuerdo se queda');
    } finally { relojVuelve(); }
  });
  prueba('AL2', 'Acuerdos con historial y paquetes, lo que se ve (D-305 a D-307): «Cobros» enseña los acuerdos del más nuevo al más viejo, el de hoy abierto con «Ahora» y sus facturas debajo, uno terminado plegado con «Terminado», sus meses, su paquete y sus pagos; se despliega; «Nuevo acuerdo» abre uno que «Empieza» el mes que viene, con «Cubre desde» listo; «Paquete» con el catálogo, «Personalizado» y «Editar paquetes…»; elegir uno pone lo que incluye (para leer) y su precio si no había importe; «Personalizado» se escribe (Intro añade, × quita); «Editar paquetes…» abre el catálogo («‹ Acuerdos», nombre, precio, lo que incluye, «Paquete», borrar con «Deshacer»); «Termina en»; «Borrar acuerdo» con el clic derecho y «Deshacer»', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.cobrosUI && M.personal && M.controles, 8000, 'cobros.js, personal.js y controles.js');
    const cli = () => M._in.CL.find(c => c.id === CLIENTE);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await M.cobros.paquetes(AL_PAQ); const cat = await M.cobros.paquetes(), pb = cat.find(p => p.nombre === 'Paquete B');
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 380, dia: 5, plazo: 15, desde: '2026-01', meses: 4, renueva: false, paquete: { id: 'personalizado', nombre: 'Personalizado', incluye: ['8 fotos al mes'] } });
      const n2 = await CB().acuNuevo(CLIENTE, '2026-05'); await CB().acuCambiar(CLIENTE, n2.id, { importe: 450, dia: 10, meses: 6, renueva: true, paquete: { id: pb.id, nombre: pb.nombre, incluye: pb.incluye } });
      await M.cobros.cargar([{ id: 'al2-feb', cliente: CLIENTE, periodo: '2026-02', importe: 380, emitida: '2026-01-05', cobrada: '2026-01-10' }, { id: 'al2-nov', cliente: CLIENTE, periodo: '2026-11', importe: 450, emitida: '2026-10-10', cobrada: '2026-10-20' }]);
      await CB().dlgCliente(CLIENTE, 'cobros');
      const cards = () => qa('.detail .co-ac[data-acu]');
      await hasta(() => cards().length === 2, 4000, 'las dos tarjetas');
      ok(/Acuerdos/.test(q('.detail .co-acu-t h4').textContent), 'el título no es «Acuerdos»');
      const [c0, c1] = cards(); igual([c0.dataset.acu, c1.dataset.acu], [n2.id, CLIENTE + '-a1'], 'el orden, del más nuevo al más viejo');
      ok(/Desde may 2026 · cada mes · se renueva cada 6 meses/.test(c0.textContent.replace(/\u00a0/g, ' ')) && /Ahora/.test(c0.querySelector('.co-ach').textContent) && !c0.classList.contains('pleg'), 'el de hoy: ' + c0.textContent.slice(0, 120));
      ok(c0.querySelector('tr.co-f[data-id="al2-nov"]') && !c0.querySelector('tr.co-f[data-id="al2-feb"]'), 'las facturas del de hoy');
      { const t1 = c1.textContent.replace(/\u00a0/g, ' '); ok(c1.classList.contains('pleg') && /ene 2026 – abr 2026/.test(t1) && /Personalizado/.test(t1) && /cuatro pagos de 380 €/.test(t1) && /Terminado/.test(t1), 'el terminado: ' + c1.textContent); }   // al día a propósito: espacios duros (D-315)
      ok(/Incluye 12 fotos al mes/.test(c0.querySelector('.co-acu-inc').textContent), 'lo que incluye el paquete');   // en una línea de texto (D-311), a propósito
      c1.querySelector('[data-co="acu-pleg"]').click(); await hasta(() => !cards()[1].classList.contains('pleg') && cards()[1].querySelector('tr.co-f[data-id="al2-feb"]'), 3000, 'desplegar el terminado');
      // «Nuevo acuerdo»: empieza el mes que viene, abierto, con «Cubre desde» listo
      q('.detail [data-co="acu-nuevo"]').click();
      await hasta(() => cards().length === 3, 3000, 'el acuerdo nuevo'); const nv = cards()[0];
      ok(/Desde dic 2026/.test(nv.textContent.replace(/\u00a0/g, ' ')) && /Empieza/.test(nv.querySelector('.co-ach').textContent), 'el nuevo: ' + nv.textContent.slice(0, 80));
      await hasta(() => D.activeElement && D.activeElement.closest && D.activeElement.closest(`[data-acu="${nv.dataset.acu}"]`) && D.activeElement.classList.contains('mx-in'), 2000, 'el foco en «Cubre desde»');
      ok(nv.querySelector('[data-k="termina"]') && nv.querySelector('[data-k="termina"]').type === 'month', 'sin «Termina en»');
      const idN = nv.dataset.acu;
      // «Paquete»: el catálogo, «Personalizado» y «Editar paquetes…»
      const sel = () => q(`.detail [data-acu="${idN}"] [data-k="paquete"]`);
      igual([...sel().options].filter(o => !o.hidden).map(o => o.textContent), ['Paquete A', 'Paquete B', 'Paquete C', 'Personalizado', 'Editar paquetes…'], 'las opciones de «Paquete»');
      // elegir «Paquete C» con el importe de «Paquete B» (copiado): pasa al de C
      coCambiar(sel(), cat.find(p => p.nombre === 'Paquete C').id); await hasta(() => { const a = CB().acuerdos(CLIENTE).find(x => x.id === idN); return a && a.paquete && a.paquete.nombre === 'Paquete C' && a.importe === 700; }, 3000, '«Paquete C» con su precio');
      await hasta(() => /20 fotos al mes/.test((q(`.detail [data-acu="${idN}"] .co-acu-inc`) || {}).textContent || ''), 3000, 'lo que incluye C');   // en una línea de texto (D-311), a propósito
      // «Personalizado»: se escribe
      coCambiar(sel(), 'personalizado'); await hasta(() => q(`.detail [data-acu="${idN}"] .co-inc:not(.ro) [data-co="inc-nuevo"]`), 3000, 'lo que incluye, para escribir');
      const ai = q(`.detail [data-acu="${idN}"] [data-co="inc-nuevo"]`); ai.value = '3 vídeos'; tecla('Enter', { en: ai });
      await hasta(() => CB().acuerdos(CLIENTE).find(x => x.id === idN).paquete.incluye.includes('3 vídeos'), 3000, 'añadir «3 vídeos»');
      await hasta(() => [...qa(`.detail [data-acu="${idN}"] .co-inc li span`)].some(s => s.textContent === '3 vídeos'), 3000, '«3 vídeos» a la vista');
      const qx = [...qa(`.detail [data-acu="${idN}"] .co-inc li`)].find(li => /3 vídeos/.test(li.textContent)).querySelector('[data-co="inc-quitar"]'); qx.click();
      await hasta(() => !CB().acuerdos(CLIENTE).find(x => x.id === idN).paquete.incluye.includes('3 vídeos'), 3000, 'quitar «3 vídeos»');
      // «Editar paquetes…»: el catálogo en su sitio
      await aqOpcion(M.controles.gemelo(sel()), 'Editar paquetes…');
      const pq = await hasta(() => q('.detail .co-paqs'), 3000, 'el catálogo');
      igual(qa('.detail .co-paq [data-co="paq-nombre"]').map(i => i.value), ['Paquete A', 'Paquete B', 'Paquete C'], 'los paquetes'); ok(/Cambiar un paquete no cambia los acuerdos/.test(pq.textContent), 'sin la nota');
      const na = q(`.detail .co-paq[data-paq="${pb.id}"] [data-co="paq-nombre"]`); coCambiar(na, 'Paquete Base'); await hasta(async () => (await M.cobros.paquetes()).some(p => p.nombre === 'Paquete Base'), 3000, 'el nombre');
      const pr = q(`.detail .co-paq[data-paq="${pb.id}"] [data-co="paq-precio"]`); coCambiar(pr, '480'); await hasta(async () => (await M.cobros.paquetes()).find(p => p.id === pb.id).precio === 480, 3000, 'el precio');
      q('.detail [data-co="paq-nuevo"]').click(); await hasta(async () => (await M.cobros.paquetes()).length === 4, 3000, '«Paquete»');
      const pc = q(`.detail .co-paq[data-paq="${cat.find(p => p.nombre === 'Paquete C').id}"]`), r = pc.getBoundingClientRect();
      pc.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + 20, clientY: r.y + r.height - 8, view: W }));
      const bm = await hasta(() => qa('[role="menuitem"]').find(b => /Borrar paquete/.test(b.textContent)), 2000, '«Borrar paquete»'); bm.click();
      await hasta(async () => (await M.cobros.paquetes()).length === 3, 3000, 'borrar el paquete'); ok(/Deshacer/.test(coToast()), 'sin «Deshacer»');
      ok(CB().acuerdos(CLIENTE).find(x => x.id === n2.id).paquete.nombre === 'Paquete B', 'borrar o renombrar el paquete toca el acuerdo');
      q('.detail [data-co="paq-volver"]').click(); await hasta(() => cards().length === 3, 3000, '«‹ Acuerdos»');
      // «Borrar acuerdo» con el clic derecho
      const h0 = cards()[0].querySelector('.co-ac-h'), rh = h0.getBoundingClientRect();
      h0.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: rh.x + 30, clientY: rh.y + 10, view: W }));
      const ba = await hasta(() => qa('[role="menuitem"]').find(b => /Borrar acuerdo/.test(b.textContent)), 2000, '«Borrar acuerdo»'); ba.click();
      await hasta(() => cards().length === 2, 3000, 'borrar el acuerdo');
      const und = await hasta(() => { const t = qa('.toasts .toast').find(x => /Acuerdo borrado/.test(x.textContent)); return t && [...t.querySelectorAll('button')].find(b => /Deshacer/.test(b.textContent)); }, 2000, '«Deshacer»'); und.click();
      await hasta(() => cards().length === 3, 3000, '«Deshacer» lo devuelve');
    } finally { relojVuelve(); if (M.controles) M.controles.cerrar(); M._in.closeDetail(); }
  });
  // ---------- ajustes de la 4.49, lote B, punto 9: «Cubre» siempre y la siguiente por su fecha (D-308) ----------
  prueba('AX1', '«Tus pagos» dice el acuerdo de cuándo a cuándo (D-308): un mensual, «450 € al mes · may 2026 – oct 2026» (sin fin, «desde may 2026»); uno por tramos, «Pago semestral · 2700 € · desde may 2026, se renueva» y «Cubre <tramo de hoy>» (D-297); lo que incluye su paquete; la siguiente por su fecha («El siguiente, el 10 dic»), sin nombrar el mes, también cuando se emite el mes de antes; sin «Cubre desde», como siempre; nunca la fecha de renegociar', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI, 8000, 'cobros.js');
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 10, plazo: 15, desde: '2026-05', meses: 6, renueva: true, renegociar: '2027-04-15', adelanto: true, paquete: { id: 'p-b', nombre: 'Paquete B', incluye: ['12 fotos al mes', '4 reels'] } });   // «se emite el mes de antes»: «Se factura: el mes antes» (D-309), a propósito
      await M.cobros.cargar([{ id: 'ax-11', cliente: CLIENTE, periodo: '2026-11', importe: 450, factura: 'AX-11', emitida: '2026-10-10', vence: '2026-10-25', cobrada: '2026-10-20' }, { id: 'ax-12', cliente: CLIENTE, periodo: '2026-12', importe: 450, factura: 'AX-12', emitida: '2026-11-10', vence: '2026-11-25' }]);
      await vistaCliente(true); M._in.render(); await espera(120);
      const p = await hasta(() => q('.main > .vc-lado [data-vc="pagos"]'), 3000, '«Tus pagos»');
      igual(p.querySelector('.co-vh').textContent, 'Tu plan Paquete B', 'el título de uno con paquete');   // «Tu plan»: el precio y las fechas, en su ficha (D-376), a propósito
      ok(!/Incluye 12 fotos/.test(p.textContent), 'lo que incluye sigue debajo: ' + p.textContent);   // en su ficha (D-376), a propósito
      igual(p.querySelector('.co-vprox').textContent, 'Próxima factura, el 10 dic', 'la siguiente por su fecha');   // «Próxima factura» (D-311), a propósito
      ok(!/abr 2027 ·|15 abr|renegoci/i.test(p.textContent.replace(/\u00a0/g, ' ').replace('nov 2026 – abr 2027', '')), 'sale la fecha de renegociar: ' + p.textContent);
      // sin fin
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 10, plazo: 15, desde: '2026-05', meses: null, renueva: true, paquete: null }); M._in.render(); await espera(120);   // sin paquete: «Tus pagos» (D-376), a propósito
      await hasta(() => /desde may\u00a02026/.test(q('.main > .vc-lado [data-vc="pagos"] .co-vh').textContent), 3000, '«desde may 2026»');   // sin partir (D-310), a propósito
      // por tramos
      await CB().acuGuardar(CLIENTE, { ...AU_ACU, meses: null }); await M.cobros.cargar([{ id: 'ax-s', cliente: CLIENTE, periodo: '2026-11', hasta: '2027-04', importe: 2700, factura: 'AX-S', emitida: '2026-10-01', cobrada: '2026-10-05' }]); M._in.render(); await espera(120);
      const pt = await hasta(() => { const x = q('.main > .vc-lado [data-vc="pagos"]'); return x && /Pago semestral/.test(x.textContent) && x; }, 3000, 'el semestral');
      igual(pt.querySelector('.co-vh').textContent, 'Tus pagos Pago semestral · 2700 € · desde may\u00a02026, se\u00a0renueva', 'el título de uno por tramos');   // sin partir (D-310), a propósito
      igual(pt.querySelector('.co-vcubre').textContent, 'Cubre nov 2026 – abr 2027 · próxima factura, el 1 abr 2027', 'el tramo de hoy y la siguiente');   // «próxima factura» (D-311), a propósito
      ok(!pt.querySelector('.co-vprox'), 'la siguiente se repite abajo');
      // sin «Cubre desde»: como siempre
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 500, dia: 5, plazo: 15 }); M._in.render(); await espera(120);
      await hasta(() => q('.main > .vc-lado [data-vc="pagos"] .co-vh').textContent === 'Tus pagos 500 € al mes', 3000, 'sin «Cubre desde», como siempre');
    } finally { relojVuelve(); await vistaCliente(false); }
  });
  prueba('AX2', 'Lo que recibe la web del cliente del acuerdo (D-308): de cuándo a cuándo (sin fin, sin «hasta»), si se renueva, el nombre de su paquete y lo que incluye, y la fecha de la siguiente; nunca la fecha de renegociar ni el acuerdo de otro mes', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.web && M.web.paquete, 8000, 'web.js');
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 380, dia: 5, plazo: 15, desde: '2026-01', meses: 4, renueva: false });
      const n = await CB().acuNuevo(CLIENTE, '2026-05'); await CB().acuCambiar(CLIENTE, n.id, { importe: 450, dia: 10, meses: 6, renueva: true, renegociar: '2027-04-15', paquete: { id: 'p-b', nombre: 'Paquete B', incluye: ['12 fotos al mes', '4 reels'] } });
      let P = await M.web.paquete(M._in.S);
      igual([P.cliente.acuerdo_de, P.cliente.acuerdo_hasta, P.cliente.acuerdo_renueva, P.cliente.paquete, P.cliente.incluye], ['2026-11', '2027-04', true, 'Paquete B', ['12 fotos al mes', '4 reels']], 'el acuerdo de hoy');
      ok(!/2027-04-15|renegoc/.test(json(P.cliente)), 'la web recibe la fecha de renegociar');
      await CB().acuCambiar(CLIENTE, n.id, { meses: null }); P = await M.web.paquete(M._in.S);
      igual([P.cliente.acuerdo_de, P.cliente.acuerdo_hasta], ['2026-05', null], 'sin fin');
    } finally { relojVuelve(); }
  });
  // ---------- «Se factura» en cada acuerdo: el mismo mes o el mes antes (D-309) ----------
  prueba('AF1', '«Se factura» en cada acuerdo (D-309): por omisión «El mismo mes» (la factura de noviembre se emite en noviembre; «sin emitir» la de este mes, con retraso pasado su día; nada del mes que viene); «El mes antes», como un cliente que paga por adelantado; el acuerdo de antes de un cliente, el mismo mes; la línea lo dice; se cambia en «Cobros» y con MESA.cobros.acuerdo; el archivo lo lleva y uno mal formado no entra', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-03T10:00:00+01:00');
    try {
      await coCliente({ importe: 450, dia: 5, plazo: 15 });
      ok(!CB().acuerdo(aqCli()).adelanto, 'el de antes, por adelantado');
      igual(CB().fechas('2026-11', CB().cuota(aqCli())).emitida, '2026-11-05', 'la de noviembre no se emite en noviembre');
      let u = CB().urgente(CLIENTE); ok(u.e.k === 'sinemitir' && u.r.periodo === '2026-11' && !u.r.tarde, 'el 3 nov, noviembre: ' + json(u));
      await M.cobros.cargar([{ id: 'af-11', cliente: CLIENTE, periodo: '2026-11', importe: 450, emitida: '2026-11-05', cobrada: '2026-11-06' }]);
      igual(CB().urgente(CLIENTE).e.k, 'cobrada', 'el mismo mes pide la de diciembre');
      relojEn('2026-12-08T10:00:00+01:00'); u = CB().urgente(CLIENTE); ok(u.r.periodo === '2026-12' && u.r.tarde, 'el 8 dic, diciembre sin factura no va con retraso: ' + json(u));
      ok(/se crea sola el día 5( ·|$)/.test(CB().resumen(aqCli())), 'la línea: ' + CB().resumen(aqCli()));   // desde la 4.87 la crea la Mesa (D-533), a propósito
      // el mes antes
      const r = await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 450, dia: 5, plazo: 15, adelanto: true }); ok(r.ok && r.acuerdo.adelanto, 'la API no lo pone: ' + json(r));
      relojEn('2026-11-03T10:00:00+01:00'); u = CB().urgente(CLIENTE); ok(u.r.periodo === '2026-12' && u.r.emitida === '2026-11-05', 'el mes antes, la de diciembre en noviembre: ' + json(u));
      ok(/del mes anterior/.test(CB().resumen(aqCli())), 'la línea del mes antes: ' + CB().resumen(aqCli()));
      ok((await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', adelanto: 'si' })).error, 'un «adelanto» que no es sí o no entra');
      // «Cobros»
      await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js');
      await CB().dlgCliente(CLIENTE, 'cobros'); const sel = await hasta(() => q('.detail [data-co="cuota"][data-k="adelanto"]'), 3000, '«Se factura»');
      igual([[...sel.options].map(o => o.textContent), sel.value], [['El mismo mes', 'El mes antes'], 'si'], 'las opciones y lo guardado');
      coCambiar(sel, 'no'); await hasta(() => !CB().acuerdo(aqCli()).adelanto, 3000, '«El mismo mes» desde «Cobros»');
      M._in.closeDetail(); await espera(40);
      // el archivo
      await CB().acuGuardar(CLIENTE, { ...CB().acuerdo(aqCli()), adelanto: true });
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()); ok(d.acuerdos.find(a => a.cliente === CLIENTE).adelanto === true, 'el archivo sin «Se factura»');
      const m = JSON.parse(json(d)); m.acuerdos.find(a => a.cliente === CLIENTE).adelanto = 'si'; ok((await M.importData(m, { confirm: false })).error, 'entra un «adelanto» mal formado');
    } finally { relojVuelve(); M._in.closeDetail(); }
  });
  // ---------- ajustes de la 4.49, lote B: lo que encontraron las dos revisiones en frío ----------
  const arCampo = k => q(`.detail .co-ac:not(.pleg) [data-co="cuota"][data-k="${k}"]`);
  const arElegir = async (k, texto) => {   // a dropdown of controles.js: open its twin and click the option (its own handler)
    M.controles.gemelo(arCampo(k)).click(); await espera(120);
    const o = await hasta(() => qa('.mx-pop.on .mx-o').find(x => x.textContent.trim() === texto), 2000, `«${texto}»`); o.click(); await espera(150);
  };
  prueba('AR1', 'Un acuerdo cortado por el siguiente (revisión del lote B, D-305 y D-308): la línea cuenta los pagos de los meses que cubre de verdad («un pago de 450 €»; un semestral cortado, «un pago de 1800 €») y un solo mes se dice una vez («Ahora cubre nov 2026»); su cabecera dice hasta cuándo, sin «se renueva»; uno que se renueva lo dice con su ciclo («se renueva cada 6 meses»); en «Tus pagos», «450 € al mes · nov 2026», con la fecha sin cortar', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js'); await M._test.cobBorrarTodo();
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 10, plazo: 15, desde: '2026-05', meses: 6, renueva: true });
      const hoy = () => CB().acuerdos(CLIENTE).find(a => a.desde === '2026-05');
      await CB().dlgCliente(CLIENTE, 'cobros'); let h = await hasta(() => q('.detail .co-ac:not(.pleg) .co-ac-h'), 3000, 'la cabecera');
      ok(/cada mes · se renueva cada 6 meses/.test(h.textContent.replace(/\u00a0/g, ' ')), 'la cabecera de uno que se renueva: ' + h.textContent);   // al día a propósito: las unidades con espacio duro (D-315)
      M._in.closeDetail(); await espera(40);
      await CB().acuNuevo(CLIENTE, '2026-12');
      const l = CB().resumenA(hoy()); ok(/Ahora cubre nov 2026 ·/.test(l) && !/nov 2026 – nov 2026/.test(l) && /un pago de 450 €/.test(l) && !/seis pagos/.test(l), 'la línea del cortado: ' + l);
      await CB().dlgCliente(CLIENTE, 'cobros'); h = await hasta(() => qa('.detail .co-ac-h').find(x => /may 2026/.test(x.textContent.replace(/\u00a0/g, ' '))), 3000, 'la cabecera del cortado');
      ok(/hasta nov 2026/.test(h.textContent.replace(/\u00a0/g, ' ')) && !/se renueva/.test(h.textContent), 'la cabecera del cortado: ' + h.textContent);
      M._in.closeDetail(); await espera(40);
      await vistaCliente(true); M._in.render(); await espera(120);
      const p = await hasta(() => q('.main > .vc-lado [data-vc="pagos"] .co-vh'), 3000, '«Tus pagos»');
      igual(p.textContent.replace(/ /g, ' '), 'Tus pagos 450 € al mes · nov 2026', 'el título de un solo mes');
      ok(/nov 2026/.test(p.textContent), 'la fecha se puede partir: ' + json(p.textContent));
      await vistaCliente(false);
      // un semestral de 12 meses desde agosto, cortado en diciembre: un pago de 1800 €
      await M._test.cobBorrarTodo();
      await CB().acuGuardar(CLIENTE, { pago: 'semestral', importe: 2700, dia: 1, plazo: 15, desde: '2026-08', meses: 12, renueva: true });
      await CB().acuNuevo(CLIENTE, '2026-12');
      const sm = CB().resumenA(CB().acuerdos(CLIENTE).find(a => a.desde === '2026-08'));
      ok(/ago 2026 – nov 2026/.test(sm) && /un pago de 1800 €/.test(sm) && !/dos pagos/.test(sm) && /se factura el día 1/.test(sm), 'el semestral cortado: ' + sm);
      await M._test.cobBorrarTodo(); await CB().acuGuardar(CLIENTE, { pago: 'semestral', importe: 2700, dia: 1, plazo: 15, desde: '2026-05', meses: 6, renueva: true });
      await CB().dlgCliente(CLIENTE, 'cobros'); h = await hasta(() => q('.detail .co-ac:not(.pleg) .co-ac-h'), 3000, 'la cabecera del semestral');
      ok(/cada 6 meses · se renueva/.test(h.textContent.replace(/\u00a0/g, ' ')) && !/se renueva cada/.test(h.textContent), 'la cabecera repite el ciclo: ' + h.textContent);
    } finally { relojVuelve(); M._in.closeDetail(); await vistaCliente(false); }
  });
  prueba('AR2', '«+ Factura» de un acuerdo busca su hueco entre sus facturas (revisión del lote B, D-305): con la factura de diciembre del acuerdo nuevo ya hecha, el de ahora sigue ofreciendo «Factura de noviembre»', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js'); await M._test.cobBorrarTodo();
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 5, plazo: 15, desde: '2026-01' });
      const ida = CB().acuerdos(CLIENTE)[0].id; await CB().acuNuevo(CLIENTE, '2026-12');
      const f = m => ({ id: 'ar2-' + m, cliente: CLIENTE, periodo: m, importe: 450, emitida: m + '-05', cobrada: m + '-08' });
      await M.cobros.cargar([f('2026-08'), f('2026-09'), f('2026-10'), { id: 'ar2-12', cliente: CLIENTE, periodo: '2026-12', importe: 450, emitida: '2026-12-05' }]);
      await CB().dlgCliente(CLIENTE, 'cobros');
      let card = await hasta(() => q(`.detail .co-ac[data-acu="${ida}"]`), 3000, 'el acuerdo de ahora');
      if (card.classList.contains('pleg')) { card.querySelector('.co-ac-h').click(); card = await hasta(() => { const x = q(`.detail .co-ac[data-acu="${ida}"]`); return x && !x.classList.contains('pleg') && x; }, 3000, 'abierto'); }
      const mas = card.querySelector('.co-mas[data-co="nueva"]');
      ok(mas && !mas.disabled && /Factura de noviembre/.test(mas.textContent), '«+ Factura» del de ahora: ' + (mas ? mas.textContent + (mas.disabled ? ' (apagado)' : '') : 'no está'));
      // un solo acuerdo, con la de diciembre hecha antes (por adelantado) y noviembre sin factura
      M._in.closeDetail(); await espera(40); await M._test.cobBorrarTodo();
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 5, plazo: 15, desde: '2026-01' });
      await M.cobros.cargar([f('2026-09'), f('2026-10'), { id: 'ar2-12', cliente: CLIENTE, periodo: '2026-12', importe: 450, emitida: '2026-11-05' }]);
      await CB().dlgCliente(CLIENTE, 'cobros'); const m1 = await hasta(() => q('.detail .co-ac:not(.pleg) .co-mas[data-co="nueva"]'), 3000, '«+ Factura»');
      ok(!m1.disabled && /Factura de noviembre/.test(m1.textContent), 'un solo acuerdo deja noviembre sin botón: ' + m1.textContent);
    } finally { relojVuelve(); M._in.closeDetail(); }
  });
  prueba('AR3', 'Una lectura fallida de los acuerdos no se toma por «sin acuerdos» (revisión del lote B, lección 94): se sabe, no se escribe encima, «Web del cliente» no envía y la lectura siguiente la arregla', async () => {
    await tablero([pub(1)]);
    const P0 = W.IDBObjectStore.prototype.getAll;
    try {
      await hasta(() => M.cobrosUI && M.web, 8000, 'cobros.js y web.js'); await M._test.cobBorrarTodo();
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 5, plazo: 15, desde: '2026-01' });
      const id = CB().acuerdos(CLIENTE)[0].id;
      W.IDBObjectStore.prototype.getAll = function (...x) { if (this.name === 'acuerdos') throw new W.DOMException('falla de prueba', 'UnknownError'); return P0.apply(this, x); };
      M._test.acuOlvidar(); await CB().leer(true);
      ok(CB().mal && CB().mal(), 'no sabe que no pudo leer los acuerdos');
      let err = null; try { await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 999 }); } catch (e) { err = e; }
      ok(err && /recarga/i.test(err.message), 'escribe sin haber leído: ' + (err ? err.message : 'sin error'));
      const r = await M.web.paquete(); ok(r && /acuerdos/.test(r.error || ''), '«Web del cliente» envía sin los acuerdos: ' + json(r && r.cliente ? r.cliente : r).slice(0, 160));
      await M.addClient({ id: 'ar3-cli', name: 'Cliente AR3', cycleDay: 1 });
      ok(typeof (await M.removeClient('ar3-cli')) === 'string', 'se borra un cliente sin poder leer sus acuerdos');
      await CB().dlgCliente(CLIENTE, 'cobros'); await espera(150);
      ok(!arCampo('importe') && /recarga/.test((q('.detail .co') || { textContent: '' }).textContent), '«Cobros» enseña una tarjeta vacía sin haber leído');
      M._in.closeDetail(); await espera(40);
      W.IDBObjectStore.prototype.getAll = P0;
      await CB().leer(); ok(!CB().mal(), 'una lectura que falló una vez no se vuelve a hacer');   // sin «otra»: la caché no vale con los acuerdos sin leer
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => arCampo('importe'), 3000, 'el acuerdo leído');
      ok(/450/.test(arCampo('importe').value), 'la tarjeta no enseña el acuerdo real: ' + arCampo('importe').value);
      coCambiar(arCampo('importe'), '500'); await hasta(() => (CB().acuerdos(CLIENTE).find(x => x.id === id) || {}).importe === 500, 3000, 'el importe nuevo');
      const a2 = CB().acuerdos(CLIENTE).find(x => x.id === id); ok(a2.dia === 5 && a2.plazo === 15 && a2.desde === '2026-01', 'el primer campo pisó el acuerdo: ' + json(a2));
      M._in.closeDetail(); await M.removeClient('ar3-cli').catch(() => {});
    } finally { W.IDBObjectStore.prototype.getAll = P0; M._in.closeDetail(); await M.removeClient('ar3-cli').catch(() => {}); }
  });
  prueba('AR4', 'Un acuerdo vacío en «Cobros» (revisión del lote B, A49-15): dos campos seguidos se guardan los dos, y «Se factura · El mes antes» solo ya crea el acuerdo', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js'); await M._test.cobBorrarTodo(); await coCliente(null);
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => arCampo('importe'), 3000, 'la tarjeta vacía');
      coCambiar(arCampo('importe'), '450'); coCambiar(arCampo('plazo'), '15');
      await hasta(() => { const a = CB().acuerdos(CLIENTE)[0]; return a && a.plazo === 15; }, 3000, 'el segundo campo');
      await espera(250); const a = CB().acuerdos(CLIENTE); ok(a.length === 1 && a[0].base === 450 && a[0].plazo === 15, 'se perdió un campo: ' + json(a));   // lo escrito, su base (D-374), a propósito
      M._in.closeDetail(); await espera(40);
      await M._test.cobBorrarTodo(); await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => arCampo('adelanto'), 3000, '«Se factura» en la tarjeta vacía');
      coCambiar(arCampo('adelanto'), 'si');
      await hasta(() => CB().acuerdos(CLIENTE).some(x => x.adelanto), 3000, '«El mes antes» en un acuerdo vacío');
    } finally { relojVuelve(); M._in.closeDetail(); }
  });
  prueba('AR5', '«Cubre desde» después de «Termina en» (revisión del lote B, D-306): avisa y no se guarda; «Termina en» sigue', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js'); await M._test.cobBorrarTodo();
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 5, plazo: 15, desde: '2026-01', termina: '2027-03' });
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => arCampo('desde'), 3000, '«Cubre desde»');
      coCambiar(arCampo('desde'), '2027-05'); await espera(300);
      const a = CB().acuerdos(CLIENTE)[0]; igual([a.desde, a.termina], ['2026-01', '2027-03'], 'lo guardado');
      ok(qa('.toast').some(t => /Termina en/.test(t.textContent)), 'sin aviso');
    } finally { relojVuelve(); M._in.closeDetail(); }
  });
  prueba('AR6', 'El aviso de renegociar ve «Termina en» (revisión del lote B, D-306 y D-288): «acaba en ene 2027», nunca «se renueva»', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI && M.personal, 8000, 'cobros.js'); await M._test.cobBorrarTodo();
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 5, plazo: 15, desde: '2026-05', meses: 6, renueva: true, renegociar: '2026-11-30', termina: '2027-01' });
      await paginaAbierta(); await M.personal.render(); await espera(60);
      const g = await hasta(() => ppGrupo('calma'), 3000, 'el grupo «Sin prisa»');   // al día a propósito (D-933)
      ok(/acaba en ene 2027/.test(g.textContent) && !/se renueva/.test(g.textContent), 'el aviso: ' + g.textContent);
    } finally { relojVuelve(); }
  });
  prueba('AR7', 'Un cliente borrado y creado otra vez con el mismo id (revisión del lote B, D-305): su «Pago» nuevo se ve y se cambia; la lápida de antes no lo esconde', async () => {
    await tablero([pub(1)]);
    const id = 'ar7-cli';
    try {
      await hasta(() => M.cobrosUI, 8000, 'cobros.js');
      await M.addClient({ id, name: 'Cliente AR7', cycleDay: 1 });
      await CB().acuGuardar(id, { pago: 'mensual', importe: 300, dia: 5, plazo: 15 });
      ok(await M._in.idbGet('acuerdos', id + '-a1'), 'no pasó al almacén');
      const r = await M.removeClient(id); ok(r == null || r === true || typeof r === 'object', 'no se borró: ' + json(r));
      await M.addClient({ id, name: 'Cliente AR7', cycleDay: 1, pago: 'trimestral' });
      let l = CB().acuerdos(id); ok(l.length === 1 && l[0].pago === 'trimestral', 'el «Pago» nuevo no se ve: ' + json(l));
      if (l.length) { await CB().acuCambiar(id, l[0].id, { importe: 900 }); l = CB().acuerdos(id); ok(l.length === 1 && l[0].importe === 900 && l[0].pago === 'trimestral', 'no se cambia: ' + json(l)); }
    } finally { await M.removeClient(id).catch(() => {}); }
  });
  prueba('AR8', 'Con un solo acuerdo, su cabecera coge el foco y ⇧F10 abre «Borrar acuerdo» (revisión del lote B, D-305)', async () => {
    await tablero([pub(1)]);
    try {
      await hasta(() => M.cobrosUI && M.personal, 8000, 'cobros.js'); await M._test.cobBorrarTodo();
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 5, plazo: 15, desde: '2026-01' });
      await CB().dlgCliente(CLIENTE, 'cobros'); const h = await hasta(() => q('.detail .co-ac .co-ac-h'), 3000, 'la cabecera');
      igual(qa('.detail .co-ac:not(.co-ac-pun)').length, 1, 'un solo acuerdo'); ok(h.tabIndex === 0, 'la cabecera no coge el foco');   // al día a propósito: «Cobros puntuales» va siempre (D-525)
      h.focus(); h.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true }));
      await hasta(() => qa('.pp-menu [role="menuitem"]').some(b => /Borrar acuerdo/.test(b.textContent)), 2000, '«Borrar acuerdo» con ⇧F10');
    } finally { W.document.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); M._in.closeDetail(); }
  });
  prueba('AR9', 'Detalles de dibujo de «Cobros» (revisión del lote B): «Duración · Otra…» dice qué se elige; la rejilla de días no sale del diálogo; «Editar paquetes…» sin «+»; «Termina en» vacío dice «Sigue»; las marcas del acuerdo con la forma de las de estado; «Importe» con la letra de los desplegables', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js'); await M._test.cobBorrarTodo();
      await M.cobros.paquetes([{ nombre: 'Paquete A', precio: 300, incluye: ['8 fotos al mes'] }]);
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 10, plazo: 15, desde: '2026-05', meses: 6, renueva: true });
      await M.cobros.cargar([{ id: 'ar9-11', cliente: CLIENTE, periodo: '2026-11', importe: 450, emitida: '2026-11-10' }]);
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => arCampo('meses'), 3000, 'los campos');
      await arElegir('meses', 'Otra…');
      const mp = await hasta(() => q('.mx-pop.mx-mespop.on'), 2000, 'el calendario de meses');
      ok(/Último mes/.test(mp.textContent), '«Otra…» no dice qué se elige: ' + mp.textContent.slice(0, 80));
      W.document.activeElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(150);
      await arElegir('dia', 'Otro…');
      const rp = await hasta(() => q('.mx-pop.mx-rejpop.on'), 2000, 'la rejilla'), dr = q('.detail .card').getBoundingClientRect();
      ok(rp.getBoundingClientRect().right <= dr.right + 1, 'la rejilla sale del diálogo: ' + Math.round(rp.getBoundingClientRect().right) + ' > ' + Math.round(dr.right));
      W.document.activeElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(150);
      M.controles.gemelo(arCampo('paquete')).click(); await espera(120);
      const ep = await hasta(() => qa('.mx-pop.on .mx-o').find(x => /Editar paquetes/.test(x.textContent)), 2000, '«Editar paquetes…»');
      igual(W.getComputedStyle(ep, '::before').display, 'none', '«Editar paquetes…» lleva «+»');
      W.document.activeElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(150);
      if (!arCampo('termina')) { await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => arCampo('termina'), 3000, 'los campos otra vez'); }   // un Esc fuera de la lista cierra el diálogo
      igual(M.controles.gemelo(arCampo('termina')).querySelector('.mx-in').placeholder, 'Sigue', 'el marcador de «Termina en»');
      const ch = q('.detail .co-ach'), ce = q('.detail .co-e');
      igual([W.getComputedStyle(ch).borderRadius, W.getComputedStyle(ch).fontSize], [W.getComputedStyle(ce).borderRadius, W.getComputedStyle(ce).fontSize], 'la marca «Ahora» y la de estado');
      igual(W.getComputedStyle(arCampo('importe')).fontSize, W.getComputedStyle(M.controles.gemelo(arCampo('plazo'))).fontSize, 'la letra de «Importe»');
    } finally { relojVuelve(); W.document.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); M._in.closeDetail(); }
  });
  prueba('AR10', 'Lo que eligió Kevin tras las revisiones del lote B (D-311): los campos en parejas (Paquete · Pago · Importe · Vence a los / Se emite el día · Se factura · Cubre desde · Duración / Al acabar · Termina en · Renegociar el); con un paquete del catálogo, «Incluye …» en una línea de texto, y las pastillas solo con «Personalizado», bajo su rótulo «Incluye»; «Próxima factura, el 10 dic» en «Tus pagos»', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js'); await M._test.cobBorrarTodo();
      await M.cobros.paquetes([{ nombre: 'Paquete A', precio: 300, incluye: ['8 fotos al mes', '2 reels'] }]);
      const pa = (await M.cobros.paquetes()).find(x => x.nombre === 'Paquete A');
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 25, plazo: 15, desde: '2026-05', meses: 6, renueva: true, paquete: { id: pa.id, nombre: pa.nombre, incluye: pa.incluye } });
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => arCampo('meses'), 3000, 'los campos');
      igual(qa('.detail .co-ac:not(.pleg) .co-acu [data-k]').map(x => x.dataset.k), ['paquete', 'pago', 'importe', 'plazo', 'dia', 'adelanto', 'desde', 'meses', 'renueva', 'termina', 'renegociar'], 'el orden de los campos');
      const card = q('.detail .co-ac:not(.pleg)');
      ok(!card.querySelector('.co-inc li') && /Incluye 8 fotos al mes · 2 reels/.test((card.querySelector('.co-acu-inc') || { textContent: '' }).textContent), 'lo que incluye un paquete del catálogo: ' + card.textContent.slice(0, 200));
      await arElegir('paquete', 'Personalizado');
      await hasta(() => (CB().acuerdos(CLIENTE)[0].paquete || {}).id === 'personalizado', 3000, '«Personalizado»');
      const c2 = await hasta(() => { const x = q('.detail .co-ac:not(.pleg)'); return x && x.querySelector('.co-inc-in') && x; }, 3000, 'las pastillas de «Personalizado»');
      igual((c2.querySelector('.co-inc-t') || { textContent: '' }).textContent, 'Incluye', 'el rótulo de las pastillas');
      M._in.closeDetail(); await espera(40);
      await vistaCliente(true); M._in.render(); await espera(120);
      const px = await hasta(() => q('.main > .vc-lado [data-vc="pagos"] .co-vprox'), 3000, 'la próxima');
      igual(px.textContent.replace(/ /g, ' '), 'Próxima factura, el 25 nov', 'la próxima factura');
    } finally { relojVuelve(); M._in.closeDetail(); await vistaCliente(false); }
  });
  // ---------- Lote 4 de la 4.55: el IVA (D-374), los paquetes (D-375) y «Tu plan» (D-376); cifras y nombres inventados ----------
  const IV_PAQ = [{ nombre: 'Plan Uno', precio: 600, neto: true, permanencia: 3, incluye: ['8 fotos al mes'], noIncluye: ['Anuncios'], condiciones: ['Permanencia mínima de 3 meses'] },
    { nombre: 'Plan Dos', precio: 1000, neto: true, permanencia: 6, incluye: ['12 fotos al mes', '4 reels'], noIncluye: ['Mensajes', 'Anuncios'], condiciones: ['Permanencia mínima de 6 meses', 'Se renueva solo'] },
    { nombre: 'Plan Viejo', precio: 968, incluye: ['4 fotos al mes'] }];
  prueba('IV1', 'IVA, datos (D-374): IndexedDB 29; «Separar el IVA» de un acuerdo de antes (con IVA incluido, el mismo total; más IVA; sin IVA) y de una factura (emitida, nunca «más IVA»), con sus facturas sin emitir; una factura nueva de un acuerdo separado lleva su base y su IVA (y en proporción); «Sin IVA» del cliente cambia los acuerdos de ahora y los que vienen, no los acabados, y se deshace; MESA.cobros.separar y sinIva; un archivo v24 vuelve igual y uno sin base sigue entrando', async () => {
    await tablero([pub(1)]);
    const st = await new Promise(res => { const o = W.indexedDB.open('mesa-feed'); o.onsuccess = () => { const x = o.result.version; o.result.close(); res(x); }; o.onerror = () => res(0); });
    igual(st, V_IDB, 'la versión de IndexedDB');
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      // un acuerdo de antes: se ve como antes
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 500, dia: 5, plazo: 15, desde: '2026-03', meses: 12, renueva: true });
      const a0 = CB().acuerdos(CLIENTE)[0]; ok(!CB().ivaSep(a0) && CB().impTxt(a0) === '500 €', 'uno de antes no se ve como antes: ' + json(a0));
      ok(/doce pagos de 500 €/.test(CB().resumenA(a0)), 'su línea: ' + CB().resumenA(a0));
      // una factura de antes sin emitir de este acuerdo, y otra emitida
      await M.cobros.cargar([{ id: 'iv-dic', cliente: CLIENTE, periodo: '2026-12', importe: 500 }, { id: 'iv-nov', cliente: CLIENTE, periodo: '2026-11', importe: 500, emitida: '2026-11-05', vence: '2026-11-20' }]);
      // con IVA incluido: el mismo total, su base dentro; se lleva la de diciembre (sin emitir), no la de noviembre
      let r = await M.cobros.separar(CLIENTE, a0.id, 'incluido'); ok(r.ok && r.base === 413.22 && r.iva === 21 && r.importe === 500, 'separar: ' + json(r));
      const a1 = CB().acuerdos(CLIENTE)[0]; igual(CB().impTxt(a1), '413,22 € + 86,78 € IVA', 'cómo se ve');
      ok(/doce pagos de 413,22 € \+ 86,78 € IVA/.test(CB().resumenA(a1)), 'su línea: ' + CB().resumenA(a1));
      ok(CB().ivaSep(CB().get('iv-dic')) && !CB().ivaSep(CB().get('iv-nov')), 'sus facturas: ' + json([CB().get('iv-dic'), CB().get('iv-nov')]));
      ok((await M.cobros.separar(CLIENTE, a0.id, 'sin')).error, 'separar dos veces');
      // una factura emitida: nunca «más IVA»; «sin IVA», su total
      ok(/emitida/.test((await M.cobros.separar(CLIENTE, 'iv-nov', 'mas')).error || ''), 'una emitida acepta «más IVA»');
      r = await M.cobros.separar(CLIENTE, 'iv-nov', 'sin'); ok(r.ok && r.importe === 500 && r.iva === 0, 'sin IVA: ' + json(r));
      ok((await M.cobros.separar(CLIENTE, 'iv-nov', 'como')).error && (await M.cobros.separar('nadie', 'x', 'sin')).error, 'lo que no es');
      // una factura nueva, de un acuerdo separado: su base y su IVA, también en proporción
      await CB().acuCambiar(CLIENTE, a0.id, { base: 1000, iva: 21, importe: CB().ivaTotal(1000, 21), pago: 'semestral', desde: '2026-03', meses: 12 });
      const q = CB().acuerdos(CLIENTE)[0], t = CB().parte(q, { de: '2027-03', hasta: '2027-04' });
      igual([t.base, t.iva, t.importe], [333.33, 21, 403.33], 'una parte, en proporción');
      igual(CB().parte(q, { de: '2026-09', hasta: '2027-02' }), { importe: 1210, base: 1000, iva: 21 }, 'un tramo entero');
      // «Sin IVA» del cliente: el de ahora y los que vienen; el acabado no
      const nuevo = await CB().acuNuevo(CLIENTE, '2027-03'); ok(nuevo && nuevo.base === 1000 && nuevo.iva === 21, 'el nuevo no copia su IVA: ' + json(nuevo));
      await CB().acuCambiar(CLIENTE, a0.id, { desde: '2025-03', meses: 6, renueva: false, termina: '2025-08' });
      r = await M.cobros.sinIva(CLIENTE, true); ok(r.ok && r.acuerdos === 1, 'sinIva: ' + json(r));
      const L = CB().acuerdos(CLIENTE); igual(L.map(a => [a.iva, a.importe]), [[21, 1210], [0, 1000]], 'el acabado se queda; el nuevo, sin IVA');
      ok(CB().ivaCliente(CLIENTE) === 0 && M._in.CL.find(c => c.id === CLIENTE).sinIvaAt, 'la opción del cliente');
      const x = await CB().ivaPoner(CLIENTE, false); igual(CB().acuerdos(CLIENTE).map(a => a.iva), [21, 21], 'volver a 21 %');
      await CB().ivaVolver(CLIENTE, x); igual(CB().acuerdos(CLIENTE).map(a => [a.iva, a.importe]), [[21, 1210], [0, 1000]], '«Deshacer»');
      ok((await M.cobros.sinIva(CLIENTE, 'si')).error && (await M.cobros.sinIva('nadie', true)).error, 'sinIva con lo que no es');
      // una base que no da su total no entra
      ok((await M.cobros.cargar([{ id: 'iv-mal', cliente: CLIENTE, periodo: '2027-05', importe: 700, base: 500, iva: 21 }])).error, 'una factura con su base y otro total');
      // exportar → importar: igual
      const antes = { acu: CB().acuerdos(CLIENTE).map(a => [a.base, a.iva, a.importe]), fac: ['iv-dic', 'iv-nov'].map(i => [CB().get(i).base, CB().get(i).iva, CB().get(i).importe]) };
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()); igual(d.v, V_ARCHIVO, 'la versión del archivo');
      ok(d.acuerdos.some(a => a.base === 1000 && a.iva === 0) && d.clients.find(c => c.id === CLIENTE).sinIva === true, 'el archivo lleva el IVA');
      await M.cobros.sinIva(CLIENTE, false); await CB().acuCambiar(CLIENTE, nuevo.id, { importe: 999 });
      const fut = '2030-01-01T00:00:00.000Z', d2 = JSON.parse(JSON.stringify(d));   // el archivo, más nuevo que lo de aquí (gana lo más nuevo)
      d2.acuerdos.forEach(a => { a.at = fut; }); d2.cobros.forEach(c => { c.at = fut; }); d2.clients.forEach(c => { if (c.sinIvaAt) c.sinIvaAt = fut; });
      const ri = await M.importData(d2, { confirm: false }); ok(ri && !ri.error, 'importar: ' + json(ri));
      await CB().leer(true);
      ok(CB().ivaCliente(CLIENTE) === 0, '«Sin IVA» no vuelve con el archivo');
      igual({ acu: CB().acuerdos(CLIENTE).map(a => [a.base, a.iva, a.importe]), fac: ['iv-dic', 'iv-nov'].map(i => [CB().get(i).base, CB().get(i).iva, CB().get(i).importe]) }, antes, 'no vuelve igual');
      // un archivo con una base que no da su total, rechazado; uno sin base (de antes) entra
      const malo = JSON.parse(JSON.stringify(d)); malo.cobros.find(c => c.id === 'iv-dic').importe = 900;
      ok((await M.importData(malo, { confirm: false })).error, 'entra un archivo con una base que no da su total');
      const viejo = JSON.parse(JSON.stringify(d)); viejo.v = 23; viejo.acuerdos.forEach(a => { delete a.base; delete a.iva; }); viejo.cobros.forEach(c => { delete c.base; delete c.iva; }); viejo.clients.forEach(c => { delete c.sinIva; delete c.sinIvaAt; });
      ok(!(await M.importData(viejo, { confirm: false })).error, 'un archivo v23 no entra');
    } finally { relojVuelve(); }
  });
  prueba('IV2', 'IVA, lo que se ve (D-374): «IVA» del cliente junto a «Nuevo acuerdo» con «Deshacer»; el importe de un acuerdo separado enseña su base con su IVA al lado, y lo escrito es la base; uno de antes, «Separar el IVA…», que pregunta qué es y cómo quedaría; uno nuevo nace separado con el IVA del cliente; la tabla, la base con su IVA, que se elige mientras no está emitida; la página personal lo dice igual', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.cobrosUI && M.personal && M.controles, 8000, 'cobros.js, personal.js y controles.js');
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 500, dia: 5, plazo: 15, desde: '2026-03', meses: 12, renueva: true });
      await M.cobros.cargar([{ id: 'iv2-nov', cliente: CLIENTE, periodo: '2026-11', importe: 500, emitida: '2026-11-05', vence: '2026-11-25' }]);
      await CB().dlgCliente(CLIENTE, 'cobros');
      const card = () => q('.detail .co-ac[data-acu]'), imp = () => card().querySelector('[data-k="importe"]');
      await hasta(() => card(), 4000, 'la tarjeta');
      ok(q('.detail .co-acu-t [data-co="iva-cli"]'), 'sin «IVA» del cliente');
      ok(!card().querySelector('.co-sfx') && imp().value === '500 €', 'uno de antes no se ve como antes');
      card().querySelector('[data-co="sep-abrir"]').click();
      const box = await hasta(() => card().querySelector('.co-sep'), 2000, 'la pregunta');
      const tx = box.textContent.replace(/ /g, ' ');
      ok(/¿Qué es «500 €»\?/.test(tx) && /413,22 € \+ 86,78 € IVA/.test(tx) && /500 € \+ 105 € IVA: 605 € en total/.test(tx) && /500 € · sin IVA/.test(tx), 'lo que pregunta: ' + tx);
      box.querySelector('[data-co="sep-ok"]').click(); await espera(80); ok(card().querySelector('.co-sep'), 'separa sin elegir');
      box.querySelector('input[value="mas"]').click(); card().querySelector('[data-co="sep-ok"]').click();
      await hasta(() => card().querySelector('.co-sfx'), 3000, 'separado');
      igual([imp().value, card().querySelector('.co-sfx').textContent], ['500 €', '+ 105 € IVA'], 'la base y su IVA');
      ok(qa('.toasts .toast').some(t => /IVA separado/.test(t.textContent) && /Deshacer/.test(t.textContent)), 'sin «Deshacer»');
      // lo escrito es la base
      imp().value = '800'; coCambiar(imp(), '800'); await hasta(() => CB().acuerdos(CLIENTE)[0].base === 800, 3000, 'la base nueva');
      igual(CB().acuerdos(CLIENTE)[0].importe, 968, 'el total');
      // la tabla: la emitida, con su total de antes; la nueva, con su base y su IVA, que se elige
      q('.detail [data-co="nueva"]').click();
      await hasta(() => qa('.detail tr.co-f').length === 2, 3000, 'la factura nueva');
      const nueva = CB().vivos(CLIENTE).find(r => r.id !== 'iv2-nov'); ok(nueva.base === 800 && nueva.iva === 21 && nueva.importe === 968, 'la nueva sin su IVA: ' + json(nueva));
      const fila = id => q(`.detail tr.co-f[data-id="${id}"]`);
      ok(!fila('iv2-nov').querySelector('.co-civa') && fila('iv2-nov').querySelector('[data-co="imp"]').value === '500 €', 'la de antes');
      const bt = fila(nueva.id).querySelector('button[data-co="iva-fac"]'); ok(bt && /\+ 168 € IVA/.test(bt.textContent), 'su IVA: ' + (bt && bt.textContent));
      bt.click(); const sin = await hasta(() => qa('[role="menuitem"]').find(b => /Sin IVA/.test(b.textContent)), 2000, 'el menú'); sin.click();
      await hasta(() => CB().get(nueva.id).iva === 0 && CB().get(nueva.id).importe === 800, 3000, 'sin IVA');
      // «IVA» del cliente: «Sin IVA» y «Deshacer»
      const s = q('.detail [data-co="iva-cli"]'); coCambiar(s, '0');
      await hasta(() => CB().ivaCliente(CLIENTE) === 0 && CB().acuerdos(CLIENTE)[0].importe === 800, 3000, '«Sin IVA»');
      const und = await hasta(() => { const t = qa('.toasts .toast').find(x => /Sin IVA/.test(x.textContent)); return t && [...t.querySelectorAll('button')].find(b => /Deshacer/.test(b.textContent)); }, 2000, '«Deshacer»'); und.click();
      await hasta(() => CB().ivaCliente(CLIENTE) === 21 && CB().acuerdos(CLIENTE)[0].importe === 968, 3000, '«Deshacer» lo devuelve');
      // la página personal
      igual(CB().impTxt(CB().get('iv2-nov')), '500 €', 'una de antes, como antes');
    } finally { relojVuelve(); if (M.controles) M.controles.cerrar(); M._in.closeDetail(); }
  });
  prueba('IV3', 'IVA y paquetes, arreglos de la revisión en frío (D-374, D-375): un total que no cuadra con su base no se lee como separado; «300 € al mes · sin IVA», también en la cabecera de la tarjeta; MESA.cobros.acuerdo con el mismo importe conserva su IVA; «Nuevo acuerdo» toma el IVA del cliente de ahora; un precio sin «neto» lleva el IVA dentro, también sobre uno ya sin IVA; separar no actúa sobre lo que no se pudo leer', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      ok(!CB().ivaSep({ base: 100, iva: 21, importe: 150 }), 'un total que no cuadra');
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 300, base: 300, iva: 0, dia: 5, plazo: 15, desde: '2026-01' });
      const a = CB().acuerdos(CLIENTE)[0];
      ok(/300 € al mes · sin IVA/.test(CB().resumenA(a)), 'su línea: ' + CB().resumenA(a));
      // el mismo importe por la API: su IVA se queda; otro, se va (es un total)
      await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 300, dia: 6, plazo: 15, desde: '2026-01' });
      ok(CB().ivaSep(CB().acuerdos(CLIENTE)[0]), 'el mismo importe pierde su IVA');
      await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 350, dia: 6, plazo: 15, desde: '2026-01' });
      ok(!CB().ivaSep(CB().acuerdos(CLIENTE)[0]), 'otro importe sigue separado');
      // «Nuevo acuerdo» con el IVA del cliente de ahora
      await CB().acuCambiar(CLIENTE, CB().acuerdos(CLIENTE)[0].id, { base: 500, iva: 21, importe: 605 });
      await M.cobros.sinIva(CLIENTE, true); await CB().acuCambiar(CLIENTE, CB().acuerdos(CLIENTE)[0].id, { termina: '2026-10' });
      const n = await CB().acuNuevo(CLIENTE, '2026-12'); ok(n.iva === 0 && n.base === 500 && n.importe === 500, 'el nuevo: ' + json(n));
      await M.cobros.sinIva(CLIENTE, false);
      // un precio sin «neto»
      await M.cobros.paquetes([{ nombre: 'Plan Tres', precio: 800, neto: true, incluye: [] }]);
      await M.cobros.paquetes([{ nombre: 'Plan Tres', precio: 968, incluye: [] }]);
      const p3 = (await M.cobros.paquetes()).find(p => p.nombre === 'Plan Tres'); ok(p3.neto === false && p3.precio === 968, 'sigue sin IVA: ' + json(p3));
    } finally { relojVuelve(); }
  });
  prueba('IV4', 'IVA, paquetes y «Tu plan», lo que se ve tras la revisión en frío (D-374 a D-376): el precio del desplegable separado de su nombre; «21 %» en el color de un valor; «Separar» apagado hasta elegir, la opción elegida marcada, y Esc cierra solo la pregunta; «Condiciones distintas de la tarifa»; «Volver a la tarifa» deja el foco en su campo y ofrece «Deshacer»; la ficha de «Tu plan» a 480 px con el precio a 14 px, y el foco vuelve a «Qué incluye»; sin listas, el precio en su línea; la línea de cobro de la página personal pone la fecha antes del importe', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.cobrosUI && M.controles && M.personal, 8000, 'cobros.js');
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await M.cobros.paquetes(IV_PAQ); const dos = (await M.cobros.paquetes()).find(p => p.nombre === 'Plan Dos');
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 500, dia: 5, plazo: 15, desde: '2026-03', meses: 12 });
      await CB().dlgCliente(CLIENTE, 'cobros');
      const card = () => q('.detail .co-ac[data-acu]'), a = () => CB().acuerdos(CLIENTE)[0];
      await hasta(() => card(), 4000, 'la tarjeta'); const id0 = card().dataset.acu, aid = () => id0;
      // «21 %» como un valor, no como un ejemplo
      const cIva = W.getComputedStyle(q('.detail .co-acu-t .co-ivs + .mx-sel .mx-t')).color, cPago = W.getComputedStyle(card().querySelector('[data-k="pago"] + .mx-sel .mx-t')).color;
      igual(cIva, cPago, 'el color del IVA');
      // «Separar el IVA…»: apagado hasta elegir; la elegida, marcada; Esc cierra solo la pregunta
      card().querySelector('[data-co="sep-abrir"]').click(); const box = await hasta(() => card().querySelector('.co-sep'), 2000, 'la pregunta');
      ok(box.querySelector('[data-co="sep-ok"]').disabled, '«Separar» se puede pulsar sin elegir');
      box.querySelector('input[value="incluido"]').click(); await espera(40);
      ok(!box.querySelector('[data-co="sep-ok"]').disabled && box.querySelector('input[value="incluido"]').closest('label').classList.contains('on'), 'la elegida no se marca');
      box.querySelector('input[value="incluido"]').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await espera(80);
      ok(!card().querySelector('.co-sep') && dialogo(), 'Esc no cierra solo la pregunta');
      // el paquete: su precio separado del nombre
      coCambiar(card().querySelector('[data-k="paquete"]'), dos.id); await hasta(() => a().paquete && a().base === 1000, 3000, 'el paquete');
      card().querySelector('[data-k="paquete"] + .mx-sel').click(); const pr = await hasta(() => q('[role="listbox"]:not([hidden]) .mx-precio'), 2000, 'el precio en la lista');
      igual(W.getComputedStyle(pr).marginLeft, '6px', 'el hueco del precio'); ok(/Plan Uno 600 €/.test(pr.parentElement.textContent), 'el nombre y el precio juntos: ' + pr.parentElement.textContent);
      M.controles.cerrar(); await espera(60);
      // «distintas de la tarifa»; «Volver a la tarifa», foco y «Deshacer»
      await CB().acuCambiar(CLIENTE, aid(), { paquete: { ...a().paquete, condiciones: ['Otra'] }, base: 900, importe: 1089 });
      await hasta(() => /Condiciones distintas de la tarifa/.test(card().textContent), 3000, '«distintas»');
      card().querySelector('[data-co="tarifa-imp"]').click();
      await hasta(() => a().base === 1000 && D.activeElement && D.activeElement.dataset && D.activeElement.dataset.k === 'importe', 3000, 'el foco en el importe');
      ok(qa('.toasts .toast').some(t => /tarifa/.test(t.textContent) && /Deshacer/.test(t.textContent)), 'sin «Deshacer»');
      M._in.closeDetail();
      // «Tu plan»: la ficha a 480 px, el precio a 14 px; el foco vuelve
      await vistaCliente(true); const pag = () => q('.vc-lado [data-vc="pagos"] .co-pagos');
      const b = await hasta(() => pag() && pag().querySelector('[data-co="plan"]'), 3000, '«Qué incluye»'); b.click();
      const d = await hasta(() => q('.detail[data-dlg="plan"]:not([hidden]) .card'), 2000, 'la ficha');
      ok(Math.round(d.getBoundingClientRect().width) === 480 || W.innerWidth < 520, 'el ancho de la ficha: ' + d.getBoundingClientRect().width);
      igual(W.getComputedStyle(d.querySelector('.co-plp')).fontSize, '14px', 'el tamaño del precio');
      M._in.closeDetail(); await hasta(() => D.activeElement && D.activeElement.dataset && D.activeElement.dataset.co === 'plan', 2000, 'el foco de vuelta');
      // sin listas: el precio en su línea
      await CB().acuCambiar(CLIENTE, aid(), { paquete: { id: 'personalizado', nombre: 'Personalizado', incluye: [], noIncluye: [], condiciones: [] } });
      await hasta(() => pag() && pag().querySelector('.co-tpp'), 3000, 'el precio sin listas'); ok(!pag().querySelector('.co-tph .co-tpp'), 'el precio sin listas aprieta el título');
      ok(/1000 € \+ IVA al mes · pago mensual/.test(pag().querySelector('.co-tpp').textContent), pag().querySelector('.co-tpp').textContent);
      await vistaCliente(false);
      // la página personal: la fecha antes del importe; sin fecha, sin un separador de más
      relojEn('2026-11-02T10:00:00+01:00'); M.personal.abrir();
      const l0 = await hasta(() => q(`.clf-c[data-c="${CLIENTE}"]`), 3000, 'la línea sin emitir');
      ok(/Factura sin emitir · 1000 € \+ 210 € IVA/.test(l0.title) && !/· +·/.test(l0.title) && l0.getAttribute('aria-label').endsWith(l0.title), 'la línea sin emitir, entera: ' + l0.title); ok(/^1\.210\s€ ?sin emitir$/.test(l0.textContent.trim()), 'la línea sin emitir, a la vista: ' + l0.textContent);   // desde D-946, el importe entero y qué pasa con él
      M.personal.cerrar(); relojEn('2026-11-20T10:00:00+01:00');
      await M.cobros.cargar([{ id: 'iv4-f', cliente: CLIENTE, periodo: '2026-11', importe: 1210, base: 1000, iva: 21, emitida: '2026-11-05', vence: '2026-11-25' }]);
      const t = CB().urgente(CLIENTE); ok(t && t.r.id === 'iv4-f', 'la urgente');
      M.personal.abrir(); const lin = await hasta(() => q(`.clf-c[data-c="${CLIENTE}"]`), 3000, 'la línea de cobro');
      ok(/Pendiente · vence el 25 nov · 1000 € \+ 210 € IVA/.test(lin.title) && /^1\.210\s€\s?vence\sel\s25\snov$/.test(lin.textContent.trim()), 'la línea: ' + lin.textContent + ' | ' + lin.title);
      M.personal.cerrar();
    } finally { relojVuelve(); await vistaCliente(false); if (M.controles) M.controles.cerrar(); M._in.closeDetail(); }
  });
  prueba('PQ1', 'Paquetes, datos y catálogo (D-375): MESA.cobros.paquetes guarda y da su precio sin IVA (neto), su permanencia, lo que no incluye y sus condiciones; los de antes, igual; uno con una lista de más no entra; el catálogo enseña «al mes sin IVA» o «con IVA» con «Pasar a sin IVA» (÷ 1,21, con «Deshacer»), la permanencia y las tres listas; uno nuevo nace sin IVA', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js');
    try {
      ok((await M.cobros.paquetes(IV_PAQ)).ok, 'cargar');
      const cat = await M.cobros.paquetes(), dos = cat.find(p => p.nombre === 'Plan Dos'), vie = cat.find(p => p.nombre === 'Plan Viejo');
      igual([dos.neto, dos.permanencia, dos.noIncluye, dos.condiciones], [true, 6, ['Mensajes', 'Anuncios'], ['Permanencia mínima de 6 meses', 'Se renueva solo']], 'lo nuevo');
      igual([vie.neto, vie.permanencia, vie.noIncluye], [false, null, []], 'uno de antes');
      ok((await M.cobros.paquetes([{ nombre: 'X', condiciones: Array.from({ length: 21 }, (x, i) => 'c' + i) }])).error, 'más de 20 condiciones');
      ok((await M.cobros.paquetes([{ nombre: 'X', permanencia: 0 }])).error, 'una permanencia de 0');
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 500, dia: 5, plazo: 15 });
      await CB().dlgCliente(CLIENTE, 'cobros'); await hasta(() => q('.detail .co-ac[data-acu]'), 4000, 'la tarjeta');
      const sel = q('.detail [data-k="paquete"]'); coCambiar(sel, 'editar'); sel.dispatchEvent(new W.CustomEvent('mx-accion', { bubbles: true, detail: { accion: 'paquetes' } }));
      await hasta(() => q('.detail .co-paqs'), 3000, 'el catálogo');
      const sec = n => qa('.detail .co-paq').find(s => s.querySelector('[data-co="paq-nombre"]').value === n);
      ok(/al mes sin IVA/.test(sec('Plan Dos').textContent) && !sec('Plan Dos').querySelector('[data-co="paq-neto"]'), 'uno sin IVA');
      ok(/al mes con IVA/.test(sec('Plan Viejo').textContent) && sec('Plan Viejo').querySelector('[data-co="paq-neto"]'), 'uno de antes');
      igual(sec('Plan Dos').querySelector('[data-co="paq-perm"]').value, '6', 'su permanencia');
      igual([...sec('Plan Dos').querySelectorAll('.co-inc')].map(u => u.dataset.l), ['incluye', 'noIncluye', 'condiciones'], 'sus tres listas');
      sec('Plan Viejo').querySelector('[data-co="paq-neto"]').click();
      await hasta(() => { const p = CB().paqGet(vie.id); return p.neto && p.precio === 800; }, 3000, '«Pasar a sin IVA»');
      const und = await hasta(() => { const t = qa('.toasts .toast').find(x => /Plan Viejo/.test(x.textContent)); return t && [...t.querySelectorAll('button')].find(b => /Deshacer/.test(b.textContent)); }, 2000, '«Deshacer»'); und.click();
      await hasta(() => { const p = CB().paqGet(vie.id); return !p.neto && p.precio === 968; }, 3000, '«Deshacer» lo devuelve');
      const pm = sec('Plan Dos').querySelector('[data-co="paq-perm"]'); pm.value = '4'; coCambiar(pm, '4'); await hasta(() => CB().paqGet(dos.id).permanencia === 4, 3000, 'la permanencia');
      q('.detail [data-co="paq-nuevo"]').click(); await hasta(() => CB().paquetes().length === 4, 3000, 'uno nuevo');
      ok(CB().paquetes().find(p => p.nombre === 'Paquete nuevo').neto === true, 'el nuevo no nace sin IVA');
    } finally { const v = q('.detail [data-co="paq-volver"]'); if (v) v.click(); if (M.controles) M.controles.cerrar(); M._in.closeDetail(); }
  });
  prueba('PQ2', 'Paquetes en el acuerdo (D-375): el desplegable, de más barato a más caro con su precio al lado; elegir uno sin IVA rellena el importe (precio × meses de cada pago, con el IVA del cliente), la duración (su permanencia) y sus tres listas, y no toca lo del cliente; sobre un importe escrito, con «Deshacer»; uno de antes no rellena el importe; lo distinto de la tarifa sale marcado con «Volver a la tarifa», también en las listas, que se cambian para el cliente', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.cobrosUI && M.controles, 8000, 'cobros.js');
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await M.cobros.paquetes(IV_PAQ); const cat = await M.cobros.paquetes(), id = n => cat.find(p => p.nombre === n).id;
      await CB().acuGuardar(CLIENTE, { pago: 'semestral', importe: 3000, dia: 12, plazo: 30, desde: '2026-05', meses: 12, renueva: true, adelanto: true });
      await CB().dlgCliente(CLIENTE, 'cobros');
      const card = () => q('.detail .co-ac[data-acu]'), sel = () => card().querySelector('[data-k="paquete"]'), aid = () => card().dataset.acu, a = () => CB().acuerdos(CLIENTE)[0];
      await hasta(() => card(), 4000, 'la tarjeta');
      igual([...sel().options].filter(o => !o.hidden).map(o => [o.textContent, o.dataset.nota || '']), [['Plan Uno', '600 €'], ['Plan Viejo', '968 € con IVA'], ['Plan Dos', '1000 €'], ['Personalizado', ''], ['Editar paquetes…', '']], 'el orden y su precio');
      coCambiar(sel(), id('Plan Dos'));
      await hasta(() => a().paquete && a().paquete.nombre === 'Plan Dos', 3000, 'elegir «Plan Dos»');
      igual([a().base, a().iva, a().importe, a().meses, a().dia, a().plazo, a().adelanto, a().desde], [6000, 21, 7260, 6, 12, 30, true, '2026-05'], 'lo que rellena y lo que no');
      igual([a().paquete.noIncluye, a().paquete.condiciones], [['Mensajes', 'Anuncios'], ['Permanencia mínima de 6 meses', 'Se renueva solo']], 'sus listas');
      const und = await hasta(() => { const t = qa('.toasts .toast').find(x => /Plan Dos/.test(x.textContent)); return t && [...t.querySelectorAll('button')].find(b => /Deshacer/.test(b.textContent)); }, 2000, '«Deshacer»');
      und.click(); await hasta(() => !a().paquete && a().importe === 3000 && a().meses === 12, 3000, '«Deshacer» lo devuelve');
      coCambiar(sel(), id('Plan Dos')); await hasta(() => a().base === 6000, 3000, 'otra vez');
      ok(!card().querySelector('.co-dif'), 'marcado sin ser distinto');
      // distinto de la tarifa, solo para este cliente; «Volver a la tarifa»
      const imp = card().querySelector('[data-k="importe"]'); imp.value = '5500'; coCambiar(imp, '5500'); await hasta(() => a().base === 5500, 3000, 'otro importe');
      const dif = await hasta(() => card().querySelector('.co-dif'), 2000, 'la marca'); ok(/Distinto de la tarifa: 6000 €/.test(dif.textContent.replace(/ /g, ' ')), dif.textContent);
      dif.querySelector('[data-co="tarifa-imp"]').click(); await hasta(() => a().base === 6000 && !card().querySelector('.co-dif'), 3000, '«Volver a la tarifa»');
      // las listas, para este cliente
      card().querySelector('[data-co="listas-cambiar"]').click();
      const ul = await hasta(() => card().querySelector('.co-inc[data-l="noIncluye"]'), 2000, 'las listas editables');
      ul.querySelector('[data-co="inc-quitar"]').click(); await hasta(() => a().paquete.noIncluye.length === 1, 3000, 'quitar una');
      card().querySelector('[data-co="listas-ok"]').click();
      const lt = await hasta(() => card().querySelector('[data-co="lista-tarifa"][data-l="noIncluye"]'), 2000, 'la lista marcada');
      lt.click(); await hasta(() => a().paquete.noIncluye.length === 2, 3000, 'la lista vuelve a la tarifa');
      // uno de antes no rellena el importe
      coCambiar(sel(), id('Plan Viejo')); await hasta(() => a().paquete.nombre === 'Plan Viejo', 3000, '«Plan Viejo»');
      igual(a().base, 6000, 'uno de antes cambió el importe');
    } finally { relojVuelve(); if (M.controles) M.controles.cerrar(); M._in.closeDetail(); }
  });
  prueba('TP1', '«Tu plan» en la «Vista cliente» (D-376): con un paquete, una línea —«Tu plan», su nombre y «Qué incluye»—, sin «Incluye …» debajo; su ficha, con el precio sin IVA, cómo se paga y de cuándo a cuándo, y sus tres listas; con «Personalizado», sin nombre; sin listas, sin botón; sin paquete, «Tus pagos» como antes', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.cobrosUI, 8000, 'cobros.js');
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 5, plazo: 15, desde: '2026-01' });
      await vistaCliente(true); await espera(80);
      const pag = () => q('.vc-lado [data-vc="pagos"] .co-pagos');
      await hasta(() => pag() && /Tus pagos/.test(pag().textContent), 3000, '«Tus pagos» sin paquete');
      await M.cobros.paquetes(IV_PAQ); const dos = (await M.cobros.paquetes()).find(p => p.nombre === 'Plan Dos');
      await CB().acuCambiar(CLIENTE, CB().acuerdos(CLIENTE)[0].id, { pago: 'semestral', desde: '2026-05', meses: 12, base: 6000, iva: 21, importe: 7260, paquete: { id: dos.id, nombre: dos.nombre, incluye: dos.incluye, noIncluye: dos.noIncluye, condiciones: dos.condiciones } });
      await hasta(() => pag() && pag().querySelector('.co-tp'), 3000, '«Tu plan»');
      const h2 = pag().querySelector('.co-tp'); igual([h2.firstChild.textContent.trim(), h2.querySelector('.co-tpn').textContent], ['Tu plan', 'Plan Dos'], 'la línea');
      ok(!pag().querySelector('.co-vinc'), '«Incluye …» sigue debajo');
      pag().querySelector('[data-co="plan"]').click();
      const d = await hasta(() => q('.detail[data-dlg="plan"]:not([hidden])'), 2000, 'la ficha');
      igual(d.querySelector('.co-plp').textContent.replace(/ /g, ' '), '1000 € + IVA al mes · pago semestral · may 2026 – abr 2027', 'el precio');
      igual([...d.querySelectorAll('.co-plg h4')].map(x => x.textContent), ['Incluye', 'No incluye', 'Condiciones'], 'sus listas');
      ok(D.activeElement === d.querySelector('.x'), 'el foco no va a la ×');
      M._in.closeDetail();
      // sin IVA: «al mes · sin IVA»
      await CB().acuCambiar(CLIENTE, CB().acuerdos(CLIENTE)[0].id, { iva: 0, importe: 6000 });
      await hasta(() => pag() && pag().querySelector('.co-tp'), 3000, 'otra vez'); pag().querySelector('[data-co="plan"]').click();
      await hasta(() => /1000 € al mes · sin IVA · pago semestral/.test((q('.detail[data-dlg="plan"] .co-plp') || {}).textContent || ''), 2000, 'sin IVA'); M._in.closeDetail();
      // «Personalizado» sin listas: sin nombre ni botón
      await CB().acuCambiar(CLIENTE, CB().acuerdos(CLIENTE)[0].id, { paquete: { id: 'personalizado', nombre: 'Personalizado', incluye: [] } });
      await hasta(() => pag() && pag().querySelector('.co-tp') && !pag().querySelector('.co-tpn'), 3000, 'sin nombre');
      ok(!pag().querySelector('[data-co="plan"]'), 'sin listas, con botón');
    } finally { relojVuelve(); await vistaCliente(false); M._in.closeDetail(); }
  });
  prueba('TP2', 'Lo que recibe la web de «Tu plan» (D-376): lo del mes sin IVA y su IVA (solo un acuerdo separado), lo que no incluye y sus condiciones; uno de antes, sin ellos', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.web && M.web.paquete, 8000, 'web.js');
      await CB().acuGuardar(CLIENTE, { pago: 'semestral', importe: 7260, dia: 1, plazo: 15, desde: '2026-05', meses: 12, renueva: true, paquete: { id: 'p-d', nombre: 'Plan Dos', incluye: ['12 fotos al mes'], noIncluye: ['Anuncios'], condiciones: ['Se renueva solo'] } });
      let P = await M.web.paquete(M._in.S);
      igual([P.cliente.plan_mes_cent, P.cliente.iva, P.cliente.no_incluye, P.cliente.condiciones, P.cliente.pago_cent], [null, null, ['Anuncios'], ['Se renueva solo'], 726000], 'uno de antes');
      await M.cobros.separar(CLIENTE, CB().acuerdos(CLIENTE)[0].id, 'incluido'); P = await M.web.paquete(M._in.S);
      igual([P.cliente.plan_mes_cent, P.cliente.iva, P.cliente.pago_cent], [100000, 21, 726000], 'separado');
    } finally { relojVuelve(); }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
