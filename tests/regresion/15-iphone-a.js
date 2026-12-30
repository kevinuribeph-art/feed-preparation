'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- la Mesa en el móvil (D-267) ----------
  // El núcleo en modo móvil se prueba en tests/movil-nucleo.html (<html data-movil>, sin movil.js), en el mismo marco: mismo
  // origen, misma IndexedDB. Lo que se prepara con la Mesa del escritorio se mira después desde el núcleo del móvil.
  const fr$ = () => $('mesa');
  async function aMarco(url, listo, que) {
    await new Promise(r => { fr$().onload = r; fr$().src = url + (url.includes('?') ? '&' : '?') + 'regresion=' + Date.now(); });
    W = fr$().contentWindow; D = W.document;
    await hasta(listo, 15000, que);
    M = W.MESA; if (M._test && M._test.reloj) M._test.reloj(RELOJ_PRUEBAS); djGuarda();
  }
  // escrituras nativas de IndexedDB en el marco (todas: también el diario), para «mirar no escribe» (R1, lección 138)
  function contarEscrituras() {
    const n = { total: 0, de: [] }, P = W.IDBObjectStore.prototype, C = W.IDBCursor.prototype;
    const ojo = (proto, ms, alm) => ms.forEach(m => { const f = proto[m]; proto[m] = function (...a) { const st = alm(this); if (st.transaction.db.name === 'mesa-feed') { n.total++; n.de.push(m + ' ' + st.name); } return f.apply(this, a); }; });
    ojo(P, ['put', 'add', 'delete', 'clear'], o => o); ojo(C, ['update', 'delete'], c => c.source.objectStore || c.source);
    return n;
  }
  async function enMovil(fn) {
    try {
      await M.flush();
      await aMarco('movil-nucleo.html', () => W.MESA && W.MESA._in && W.MESA._in.movil && W.MESA.personal && W.MESA.web && W.MESA.nube !== undefined, 'el núcleo del móvil');
      return await fn();
    } finally {
      await aMarco('../mesa/index.html', () => W.MESA && W.MESA.status && W.MESA.libre && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 'la mesa de vuelta');
      M.cfg.margenSubida = 0;
      await hasta(() => M.personal || (W.MESA_CARGA || {}).personal === 'fallo', 15000, 'personal.js').catch(() => null);
      if (M.personal) M.personal.cerrar();
    }
  }

  prueba('MV1', 'La Mesa en el móvil (D-267): con <html data-movil> el núcleo carga sin dibujar el escritorio; boot, init, open y openClient no lo abren; la página personal no se monta, web.js no arranca y nada se escribe; los avisos van a la cara del móvil', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    const key = M.status().key;
    await enMovil(async () => {
      const esc = contarEscrituras();
      ok(M._in.movil && M._in.movil.activo === true, 'el núcleo no sabe que es el móvil');
      ok(!D.getElementById('mesa') && D.getElementById('arnes'), 'se dibujó el escritorio o se vació el <body>');
      for (const [k, a] of [['boot'], ['init', { client: CLIENTE, month: MES, slots: [pub(1)] }], ['open', key], ['openClient', CLIENTE]]) {
        const r = await M[k](a); ok(r && /móvil/.test(r.error || ''), `${k} no dijo «móvil»: ${json(r)}`);
      }
      await espera(400);
      ok(!D.getElementById('mesa'), 'algo abrió el escritorio');
      ok(!D.querySelector('.pp') && !(M.personal.abierta && M.personal.abierta()), 'la página personal se montó');
      ok(!D.getElementById('mesa-web-css'), 'web.js arrancó (su estilo)');
      igual(esc.total, 0, 'el núcleo del móvil escribió por su cuenta: ' + esc.de.join(', '));
      const vistos = []; M._in.movil.alAviso = (m, o) => vistos.push(m);
      M._in.toast('hola móvil');
      igual(vistos, ['hola móvil'], 'el aviso no llegó a la cara del móvil');
    });
    ok(M._in.shellReady() && M.status().key, 'la Mesa del escritorio no volvió');
  });

  // un tablero con lo que el Mac haría solo al abrirlo: una Programada cuya hora pasó, un diseño vacío sin aplicar (D-090), una
  // Aprobada con una foto horizontal sin recorte guardado (su firma depende de las medidas) y una con su caption elegido
  async function tableroMovil() {
    await tablero([pub(1), pub(2, 'Carrusel'), pub(3), pub(4, 'Reel')]);
    await poner('r1', [await foto('mv-h.jpg', 1600, 1000, '#7a4a3c')]);
    await poner('r3', [await foto('mv-v.jpg', 1200, 1500, '#3c6a7a')]);
    await poner('r2', [await foto('mv-c1.jpg'), await foto('mv-c2.jpg', 1200, 1500, '#556b2f')]);
    M.loadCaptions([1, 2, 3].map(n => ({ slotId: 'r' + n, options: [{ tone: 'Cercano', text: 'uno ' + n }, { tone: 'Profesional', text: 'dos ' + n }, { tone: 'Poético', text: 'tres ' + n }] })));
    for (const n of [1, 3]) M._test.setSlot('r' + n, { caption: { ...slot('r' + n).caption, pick: 1 } });
    ok(!M.setEstado('r1', 'aprobado')[0].error, 'no se aprobó r1');
    ok(!M.setEstado('r3', 'programado')[0].error, 'no se programó r3');
    await M.flush();
    return M.status().key;
  }
  const leerTodo = async () => { const o = {}; for (const a of ['boards', 'clients', 'bandejas', 'files', 'tareas']) o[a] = await M._in.idbAll(a); return JSON.stringify(o, (k, v) => (v instanceof W.Blob ? 'blob:' + v.size : v)); };
  const djN = async () => (await M._in.diario.leer()).length;

  prueba('MV2', 'Mirar no escribe (D-267, R1): abrir un tablero en el móvil con una Programada cuya hora pasó, un diseño vacío sin aplicar (D-090) y un carrusel sin formato guardado no escribe nada: ni IndexedDB, ni el diario, ni localStorage; lo que «tocaría» (Publicado) se enseña sin guardarlo', async () => {
    const key = await tableroMovil();
    await enMovil(async () => {
      const rec = await M._in.idbGet('boards', key), r2 = rec.slots.find(s => s.id === 'r2');
      r2.design = { slides: [{ tipo: 'portada' }] }; delete r2.fmt;             // como lo dejaría una Mesa vieja: el Mac lo arreglaría al abrir
      await M._in.idbPut('boards', key, rec);
      M._test.reloj(Date.parse('2026-11-20T10:00:00+01:00'));                  // r3 (5 nov, Programada) ya pasó su hora
      const antes = await leerTodo(), dj0 = await djN(), ls0 = JSON.stringify(W.localStorage), esc = contarEscrituras();
      const v = await M._in.movil.mirar(key);
      await espera(300);
      igual(esc.total, 0, 'mirar escribió: ' + esc.de.join(', '));
      igual(await djN(), dj0, 'mirar apuntó en el diario');
      ok((await leerTodo()) === antes, 'IndexedDB cambió al mirar');
      igual(JSON.stringify(W.localStorage), ls0, 'mirar escribió en localStorage');
      const p3 = v.posts.find(p => p.id === 'r3');
      igual([p3.estado.k, p3.tocaria], ['programado', 'publicado'], 'la Programada pasada: se guarda como está y se enseña lo que tocaría');
      ok(!D.getElementById('mesa'), 'mirar dibujó el escritorio');
    });
  });

  prueba('MV3', 'Lo que enseña el móvil sale del núcleo (D-267): estado, vencida, paso, captions, fotos y fecha de cada publicación son los mismos que calcula la Mesa del escritorio del mismo tablero (también una Aprobada cuya firma depende de las medidas de su foto)', async () => {
    const key = await tableroMovil();
    const X = M._in, t = Date.parse('2026-11-20T10:00:00+01:00'); M._test.reloj(t);
    const mac = M.board().slots.map(s => ({ id: s.id, e: X.estadoDe(s), venc: X.vencida(s, t), caps: M.captions(s.id)[0], fotos: X.publishList(s), dia: X.localDay(s.date), hora: X.localTime(s.date) }));
    const paso = X.pasoDe(X.S, MES);
    M._test.reloj(RELOJ_PRUEBAS);
    igual(mac.find(x => x.id === 'r1').e, 'aprobado', 'el escritorio no tiene r1 como Aprobada');
    await enMovil(async () => {
      M._test.reloj(t);
      const v = await M._in.movil.mirar(key);
      for (const m of mac) {
        const p = v.posts.find(x => x.id === m.id); ok(p, 'falta ' + m.id);
        igual([p.estado.k, p.vencida, p.fotos, p.fecha.dia, p.fecha.hora], [m.e, m.venc, m.fotos, m.dia, m.hora], 'distinto del escritorio en ' + m.id);
        igual(p.captions ? [p.captions.pick, p.captions.texto, p.captions.opciones.map(o => [o.k, o.texto])] : null, m.caps && m.caps.options.length ? [m.caps.pick == null ? null : m.caps.pick - 1, m.caps.text, m.caps.options.map(o => [o.n - 1, o.text])] : null, 'captions distintos en ' + m.id);
      }
      igual(v.meses[0].paso.k, paso, 'el paso del mes');
    });
  });

  prueba('MV12', 'El móvil relee lo bajado (D-267, lección 148): lo que cambia en IndexedDB por debajo (como al bajar de la nube) sale al releer, en el tablero a la vista y en los clientes', async () => {
    const key = await tableroMovil();
    await enMovil(async () => {
      await M._in.movil.mirar(key);
      const rec = await M._in.idbGet('boards', key); rec.slots.find(s => s.id === 'r1').note = 'contexto bajado'; await M._in.idbPut('boards', key, rec);
      const c = await M._in.idbGet('clients', CLIENTE); await M._in.idbPut('clients', CLIENTE, { ...c, name: 'Cliente bajado' });
      igual(M._in.movil.vista().posts.find(p => p.id === 'r1').contexto, '', 'la vista cambió sin releer');
      const v = await M._in.movil.releer();
      igual(v.posts.find(p => p.id === 'r1').contexto, 'contexto bajado', 'releer no trajo el tablero');
      igual(M._in.CL.find(x => x.id === CLIENTE).name, 'Cliente bajado', 'releer no trajo los clientes');
      await M._in.idbPut('clients', CLIENTE, c);
    });
    await M._in.loadClients();
  });

  // lo que cambió de un tablero guardado a otro: [id de publicación, campo] (los sellos del guardado, fuera)
  function cambiosEntre(a, b) {   // el registro entero: cada campo del tablero y de cada publicación (los sellos del guardado, fuera)
    const out = [], ida = Object.fromEntries(a.slots.map(x => [x.id, x]));
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!['slots', 'savedAt', 'editedAt'].includes(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push('tablero.' + k);
    if (a.slots.length !== b.slots.length) out.push('tablero.slots');
    for (const y of b.slots) { const x = ida[y.id] || {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (!['at'].includes(k) && JSON.stringify(x[k]) !== JSON.stringify(y[k])) out.push(y.id + '.' + k); }
    return out.sort();
  }
  prueba('MV4', 'Las operaciones del móvil (D-267, R3): elegir y retocar un caption, cambiar el estado (con su motivo) y la fecha escriben solo ese campo de esa publicación (la fecha, también los nombres que renumera, como en el Mac), con su nota en el diario y sin tocar la bandeja; nada de lo que el Mac limpiaría al abrir (D-090) viaja con ellas', async () => {
    const key = await tableroMovil();
    await enMovil(async () => {
      const rec = await M._in.idbGet('boards', key), r4 = rec.slots.find(s => s.id === 'r4');
      r4.design = { slides: [{ tipo: 'portada' }] };   // un diseño vacío sin aplicar (D-090): el móvil no lo limpia
      rec.prev = [{ id: 'mv4-prev', own: true, photos: ['f-mv4-prev'], name: 'Foto del mes anterior' }];   // lo que mirar no carga: nunca se pierde al guardar
      rec.tray = ['f-mv4-vieja'];                                                                              // una bandeja de antes de la 3.44
      await M._in.idbPut('boards', key, rec);
      M._in.movil.turno(true);
      await M._in.movil.mirar(key);
      const paso = async (op, esperado) => {
        const a = await M._in.idbGet('boards', key), esc = contarEscrituras(), dj0 = await djN();
        const r = await M._in.movil.operar({ key, ...op }); ok(r && r.ok, `${op.campo} no se aplicó: ${json(r)}`);
        const b = await M._in.idbGet('boards', key), cam = cambiosEntre(a, b);
        ok(esperado.every(x => cam.includes(x)), `${op.campo}: no cambió lo esperado: ${cam.join(', ')}`);
        ok(cam.every(x => esperado.includes(x) || x === op.slot + '.esperaCliente' || (op.campo === 'fecha' && /\.(name|hold)$/.test(x))), `${op.campo} cambió más de la cuenta: ${cam.join(', ')}`);   // desde cuándo espera al cliente (D-180) sigue a su estado, como en el Mac
        ok(esc.de.length && esc.de.every(w => / (boards|diario)$/.test(w)), `${op.campo} escribió fuera del tablero: ${esc.de.join(', ')}`);
        igual([b.prev, b.tray], [[{ id: 'mv4-prev', own: true, photos: ['f-mv4-prev'], name: 'Foto del mes anterior' }], ['f-mv4-vieja']], `${op.campo} perdió lo que mirar no carga`);
        ok((await djN()) > dj0 || (await M._in.diario.leer()).some(e => e.a === 'boards' && e.k === key), `${op.campo} sin su nota en el diario`);
        return b;
      };
      let b = await paso({ slot: 'r2', campo: 'capElegir', valor: 2 }, ['r2.caption']);
      igual(b.slots.find(s => s.id === 'r2').caption.pick, 2, 'no se eligió el caption');
      b = await paso({ slot: 'r2', campo: 'capTexto', valor: { k: 2, texto: 'tres retocado' } }, ['r2.caption']);
      igual(b.slots.find(s => s.id === 'r2').caption.text[2], 'tres retocado', 'no se retocó');
      b = await paso({ slot: 'r3', campo: 'estado', valor: { v: 'cancelado', motivo: 'no hace falta' } }, ['r3.estado']);
      igual(b.slots.find(s => s.id === 'r3').estado, { v: 'cancelado', motivo: 'no hace falta' }, 'el motivo de la cancelada');
      const iso = M._in.madridISO('2026-11-10', '18:30');
      b = await paso({ slot: 'r1', campo: 'fecha', valor: iso }, ['r1.date']);
      ok(M._in.sameDate(b.slots.find(s => s.id === 'r1').date, iso), 'no cambió la fecha');
      igual((await M._in.movil.valor({ key, slot: 'r2', campo: 'capElegir' })).v.pick, 2, 'valor() no dice lo que hay');
      igual((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r4').design, { slides: [{ tipo: 'portada' }] }, 'el diseño vacío de r4 se limpió con otra operación');
      M._in.movil.turno(false);
    });
  });

  prueba('MV5', 'Sin la Mesa el móvil no escribe (D-267): empieza en pausa y solo su turno la quita (no la quita reclamar la pestaña); operar, aplicar, M.setEstado y las tareas no escriben nada', async () => {
    const key = await tableroMovil();
    await enMovil(async () => {
      await M._in.movil.mirar(key);
      ok(M._in.locked && !M._in.movil.conTurno, 'el móvil empieza con la Mesa: debe empezar en pausa');
      await M._test.claim();                                              // una pestaña que se reclama sigue en pausa sin la Mesa
      ok(M._in.locked, 'claim quitó la pausa del móvil');
      const esc = contarEscrituras();
      igual(await M._in.movil.operar({ key, slot: 'r2', campo: 'capElegir', valor: 0 }), { error: 'sin turno' }, 'operó sin la Mesa');
      igual(await M._in.movil.aplicar({ key, slot: 'r2', campo: 'capElegir', valor: 0 }), { error: 'sin turno' }, 'aplicó sin la Mesa');
      ok((M.setEstado('r2', 'cancelado') || {}).error, 'M.setEstado escribió sin la Mesa');
      ok(!(await M.personal.tarea({ txt: 'sin la Mesa' })), 'personal.js creó una tarea sin la Mesa');
      await espera(400);
      igual(esc.total, 0, 'escribió sin la Mesa: ' + esc.de.join(', '));
    });
  });

  prueba('MV6', 'Las reglas de la fecha valen en el móvil (D-267, D-103): una Publicada no se mueve, mover una Programada avisa de Zernio y fuera de la mesa no entra', async () => {
    const key = await tableroMovil();
    ok(!M.setEstado('r2', 'publicado')[0].error, 'no se publicó r2');
    await M.flush();
    await enMovil(async () => {
      M._in.movil.turno(true);
      await M._in.movil.mirar(key);
      igual(await M._in.movil.operar({ key, slot: 'r2', campo: 'fecha', valor: M._in.madridISO('2026-11-12', '10:00') }), { error: 'publicada' }, 'una Publicada se movió');
      const r = await M._in.movil.operar({ key, slot: 'r3', campo: 'fecha', valor: M._in.madridISO('2026-11-12', '10:00') });
      ok(r.ok && r.avisos.some(m => /Zernio/.test(m)), 'mover una Programada no avisó de Zernio: ' + json(r));
      igual(await M._in.movil.operar({ key, slot: 'r1', campo: 'fecha', valor: M._in.madridISO('2027-02-12', '10:00') }), { error: 'fuera de la mesa' }, 'entró una fecha fuera de la mesa');
      const d = M._in.movil.dias(key); igual([d.desde, d.hasta], ['2026-11-01', '2026-11-30'], 'los días que se pueden elegir');
      M._in.movil.turno(false);
    });
  });

  prueba('MV7', 'Los estados que ofrece el móvil (D-267, D-082, D-192): «según sus datos» y los cinco a mano, con el mismo porqué que da la Mesa; los que no puede tomar fallan con ese porqué', async () => {
    const key = await tableroMovil();
    await enMovil(async () => {
      await M._in.movil.mirar(key);
      const l = M._in.movil.estadosPosibles(key, 'r4');
      igual(l.map(x => x.v), [null, 'aprobado', 'noaprobado', 'programado', 'publicado', 'cancelado'], 'los estados');
      igual(l.map(x => x.ok), [true, false, false, true, true, true], 'cuáles se pueden (r4 sin foto)');
      igual(l[0].k, 'empezar', '«según sus datos» de r4');
      ok(l[0].actual && !l.slice(1).some(x => x.actual), 'el actual');
      M._in.movil.turno(true);
      igual(await M._in.movil.operar({ key, slot: 'r4', campo: 'estado', valor: { v: 'aprobado' } }), { error: l[1].porque }, 'aprobar sin foto no dio el mismo porqué');
      M._in.movil.turno(false);
      ok(/falta la foto/.test(l[1].porque), 'el porqué: ' + l[1].porque);
      const l1 = M._in.movil.estadosPosibles(key, 'r1');
      ok(l1.find(x => x.v === 'aprobado').actual, 'r1 Aprobada no sale como la actual');
    });
  });

  // lo que suma Hoy, en una forma comparable: cada cifra y cada línea (tipo, id, grupo)
  const hoyDe = R => ({ cifras: R.cifras, items: R.items.map(x => [x.tipo, x.tipo === 'post' ? x.s.id : x.tipo === 'cobro' ? x.r.id : x.tipo === 'historias' ? x.B.key + '|' + x.dia : x.k.id, x.cat]) });
  prueba('MV9', 'Hoy en el móvil suma como la página personal (D-267, D-212, D-236): las cinco cifras y cada aviso, también una tarea vencida y una factura retrasada, son los mismos que da la Mesa del escritorio con «Tareas» encendido', async () => {
    await tableroMovil(); await sinTareas();
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await M.personal.tarea({ txt: 'Enviar la factura de noviembre', fecha: '2026-11-18', cliente: CLIENTE });
      await M.personal.tarea({ txt: 'Llamar para la sesión', fecha: '2026-11-20' });
      await M.cobros.cargar([{ id: 'mv9-a', cliente: CLIENTE, periodo: '2026-10', importe: 380, factura: '2026-028', emitida: '2026-10-26', vence: '2026-11-05' }]);
      const mac = hoyDe(await M.personal.datos({ modo: 'semana', desp: 0, avTareas: true }));
      ok(mac.items.some(x => x[0] === 'cobro') && mac.items.some(x => x[0] === 'tarea' && x[2] === 'pasado'), 'el escritorio no tiene la factura ni la tarea vencida: ' + json(mac));
      await enMovil(async () => {
        M._test.reloj(Date.parse('2026-11-20T10:00:00+01:00'));
        await M._in.cob.leer();
        const mov = hoyDe(await M.personal.datos({ modo: 'semana', desp: 0, avTareas: true }));
        igual(mov, mac, 'Hoy en el móvil no suma como el escritorio');
        const l = await M.personal.lista();
        igual(l.filter(x => x.grupo === 'pasado').map(x => x.txt), ['Enviar la factura de noviembre'], 'la lista de tareas: lo que se ha pasado');
        igual(l.filter(x => x.grupo === 'hoy').map(x => x.txt), ['Llamar para la sesión'], 'la lista de tareas: hoy');
      });
    } finally { relojVuelve(); await sinTareas(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); }
  });

  prueba('MV8', 'Las tareas en el móvil (D-267, D-180): marcar una hecha y crear una tarea y una nota son operaciones que escriben en su almacén con la Mesa cogida; sin ella, «sin turno»', async () => {
    await tableroMovil(); await sinTareas();
    try {
      const t = await M.personal.tarea({ txt: 'Revisar los captions', fecha: '2026-11-05' });
      await enMovil(async () => {
        M._in.movil.turno(true);
        igual(await M._in.movil.valor({ campo: 'tarea', slot: t.id }), { v: { hecha: false } }, 'valor de la tarea');
        ok((await M._in.movil.operar({ campo: 'tarea', slot: t.id, valor: { hecha: true } })).ok, 'no se marcó');
        ok((await M._in.idbGet('tareas', t.id)).hecha, 'no quedó hecha en su almacén');
        const n = await M._in.movil.operar({ campo: 'tareaNueva', valor: { txt: 'Ideas para diciembre', tipo: 'nota' } });
        ok(n.ok && (await M._in.idbGet('tareas', n.id)).tipo === 'nota', 'no se creó la nota: ' + json(n));
        igual((await M._in.movil.operar({ campo: 'tareaNueva', valor: { txt: '  ' } })).error, 'una tarea necesita un texto', 'una tarea vacía');
        M._in.movil.turno(false);
        igual(await M._in.movil.operar({ campo: 'tarea', slot: t.id, valor: { hecha: false } }), { error: 'sin turno' }, 'sin la Mesa marcó');
      });
    } finally { await sinTareas(); }
  });

  prueba('MV10', 'El móvil lee lo que dijo el cliente y le contesta (D-267, D-244, R2): ve su decisión y sus comentarios y contesta en su web sin coger la Mesa; nunca aplica la decisión (estadoWeb) ni escribe la marca de leído del Mac (lecturas); después el Mac la aplica como siempre', async () => {
    const key = await tableroMovil();
    M._test.setSlot('r2', { caption: { ...slot('r2').caption, pick: 0 } });
    await M.flush();
    await conWeb(async sv => {
      wbSesion();
      const r0 = await M.web.enviar(); ok(r0.ok, 'no se envió: ' + json(r0));
      const p2 = sv.db.publicaciones.find(x => x.caption === 'uno 2'); ok(p2, 'no está r2 en el servidor');
      const ahora = Date.now();
      sv.db.aprobaciones.push({ id: 'mv10-a', cliente_id: CLIENTE, pid: p2.pid, version: p2.version, decision: 'cambios', motivo: 'Otra foto, por favor', diapositiva: null, autor_nombre: 'Ana', hora: new Date(ahora + 1000).toISOString() });
      sv.db.comentarios.push({ id: 'mv10-c', cliente_id: CLIENTE, pid: p2.pid, version: p2.version, diapositiva: 2, texto: 'La segunda no me convence', autor_nombre: 'Ana', de_kevin: false, hora: new Date(ahora + 2000).toISOString(), resuelto: null });
      await enMovil(async () => {
        sv.enMarco(); wbSesion();
        const v = await M._in.movil.mirar(key), est0 = v.posts.find(p => p.id === 'r2').estado.k;
        let ew = 0; const ew0 = M._in.estadoWeb; M._in.estadoWeb = (...a) => { ew++; return ew0(...a); };
        igual(await M.web.leer(), null, 'leerConversacion corre en el móvil');   // la del Mac aplica decisiones y escribe «leído»: nunca aquí
        M.web._sb()._sesion({ access_token: 'tok2', refresh_token: 'ref2', expires_in: 3600, user: { id: 'u-kevin', email: 'kevin@prueba.test' } });   // una sesión que se renueva no arranca nada
        await espera(500);
        const n0 = sv.pedidos.length, antes = await leerTodo();
        const c = await M.web.conversacion(M._in.S), x = c && c.porSlot.r2;
        ok(x && x.decision && x.decision.tipo === 'cambios' && x.decision.motivo === 'Otra foto, por favor', 'no se ve la decisión: ' + json(x));
        igual(x.items.map(i => [i.de, i.texto, i.diapositiva]), [['cliente', 'Otra foto, por favor', null], ['cliente', 'La segunda no me convence', 2]], 'lo que dijo');
        ok(x.puedeEscribir && x.sinLeer === 1, 'escribir o sin leer: ' + json(x));
        await M._in.pausaNube('');                                       // el Mac tiene la Mesa: contestar no la necesita
        igual(await M.web.contestar(M._in.S, 'r2', 'Vale, la cambio'), { ok: true }, 'no contestó');
        ok(sv.db.comentarios.some(k => k.texto === 'Vale, la cambio' && k.pid === p2.pid && k.version === p2.version), 'la respuesta no llegó');
        await M.web.leerRespuestas();
        igual(M.web.contestado(CLIENTE, 'r2'), 'ha comentado', 'leerRespuestas no corre en el móvil con la Mesa del Mac');
        M.web.leido(x.pid, x.ultima);
        igual((await M.web.conversacion(M._in.S)).porSlot.r2.sinLeer, 0, 'la marca de leído de este aparato');
        igual(ew, 0, 'el móvil aplicó una decisión del cliente');
        ok(!sv.pedidos.slice(n0).some(p => /\/lecturas/.test(p.ruta) && p.met !== 'GET'), 'el móvil escribió la marca de leído del Mac');
        ok((await leerTodo()) === antes, 'leer y contestar cambió la Mesa');
        igual(M._in.movil.vista().posts.find(p => p.id === 'r2').estado.k, est0, 'el estado cambió en el móvil');
        W.fetch = sv.nativo;
      });
      sv.enMarco(); wbSesion();
      await M.web.leer();
      igual(M._in.estadoDe(slot('r2')), 'noaprobado', 'el Mac no aplicó la decisión después');
    });
  });

  prueba('MV13', 'Una operación entera del móvil (D-267, R3; revisión R4): aplicar abre su tablero, compara el campo con lo que Kevin vio y solo entonces escribe; si el Mac lo cambió, «choque» con los dos valores y nada escrito (también aprobar algo cuyo caption cambió); forzar lo escribe; una tarea nueva repetida se crea una vez', async () => {
    const key = await tableroMovil();
    M._test.setSlot('r2', { caption: { ...slot('r2').caption, pick: 0 } }); await M.flush();
    await enMovil(async () => {
      M._in.movil.turno(true);
      await M._in.movil.mirar(key);
      const v0 = await M._in.movil.valor({ key, slot: 'r2', campo: 'estado' });
      // el Mac cambia el caption elegido de r2 entretanto (así lo ve una bajada)
      const rec = await M._in.idbGet('boards', key); rec.slots.find(s => s.id === 'r2').caption.pick = 1; await M._in.idbPut('boards', key, rec);
      await M._in.movil.releer();
      const a = await M._in.movil.aplicar({ key, slot: 'r2', campo: 'estado', valor: { v: 'aprobado' }, visto: v0.v });
      ok(a.choque && a.choque.ahora.sig !== a.choque.visto.sig, 'aprobó lo que Kevin no vio: ' + json(a));
      ok(!(await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r2').estado, 'el choque escribió');
      ok((await M._in.movil.aplicar({ key, slot: 'r2', campo: 'estado', valor: { v: 'aprobado' }, visto: v0.v, forzar: true })).ok, 'forzar no escribió');
      igual(M._in.estadoDe((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r2')), 'aprobado', 'forzar no aprobó');
      const vf = (await M._in.movil.valor({ key, slot: 'r1', campo: 'fecha' })).v;
      ok((await M._in.movil.aplicar({ key, slot: 'r1', campo: 'fecha', valor: { dia: '2026-11-12', hora: '09:00' }, visto: vf })).ok, 'la fecha con lo visto igual');
      // el Mac cambia el contexto de r1 por debajo (una bajada sin releer): una operación en r2 no lo pisa (se abre el tablero guardado)
      const rec2 = await M._in.idbGet('boards', key); rec2.slots.find(s => s.id === 'r1').note = 'del Mac'; await M._in.idbPut('boards', key, rec2);
      const vc = (await M._in.movil.valor({ key, slot: 'r2', campo: 'capElegir' })).v;
      ok((await M._in.movil.aplicar({ key, slot: 'r2', campo: 'capElegir', valor: 2, visto: vc })).ok, 'elegir en r2');
      igual((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1').note, 'del Mac', 'una operación en r2 pisó lo que el Mac cambió en r1');
      // sin lo visto no escribe; lo mismo que ya hizo el Mac, hecho sin choque; una fecha sin su zona no entra
      igual(await M._in.movil.aplicar({ key, slot: 'r2', campo: 'capElegir', valor: 0 }), { error: 'sin lo visto' }, 'aplicó sin lo visto');
      const ya = await M._in.movil.aplicar({ key, slot: 'r2', campo: 'capElegir', valor: 2, visto: { at: vc.at, pick: 0 } });
      ok(ya.ok && ya.ya, 'el Mac ya puso lo mismo: ' + json(ya));
      const sinZona = await M._in.movil.aplicar({ key, slot: 'r1', campo: 'fecha', valor: '2026-11-13T10:00', visto: (await M._in.movil.valor({ key, slot: 'r1', campo: 'fecha' })).v });
      igual(sinZona, { error: 'fecha no válida' }, 'una hora sin zona entró');
      const id = M.personal.nuevoId('tarea');
      const n1 = await M._in.movil.aplicar({ campo: 'tareaNueva', valor: { id, txt: 'Una vez' } }), n2 = await M._in.movil.aplicar({ campo: 'tareaNueva', valor: { id, txt: 'Una vez' } });
      ok(n1.ok && n2.ok && n2.ya, 'la tarea repetida: ' + json([n1, n2]));
      igual((await M._in.idbAll('tareas')).filter(t => t.txt === 'Una vez').length, 1, 'la tarea se creó dos veces');
      M._in.movil.turno(false);
    });
    await sinTareas();
  });

  prueba('MV14', 'Los avisos que paraban la Mesa no borran la cara del móvil (D-267; revisión R14): «Hay una versión nueva» va a su oyente y deja el móvil en pausa, sin tocar el <body>', async () => {
    await tableroMovil();
    await enMovil(async () => {
      let v = 0; M._in.movil.alVersion = () => { v++; };
      M._in.movil.turno(true);
      M._test.versionNueva();
      igual([v, M._in.locked, M._in.movil.conTurno], [1, true, false], 'la versión nueva no llegó a la cara o no paró el móvil');
      ok(D.getElementById('arnes'), 'la versión nueva borró la página del móvil');
    });
  });

  prueba('MV11', 'Los colores y la letra del móvil son los de la Mesa (D-267): los tokens claro y oscuro y las fuentes que da el núcleo están tal cual en la hoja de estilo del escritorio, y tokens(sel) los pone bajo otro selector', async () => {
    await tablero([pub(1)]);
    const css = [...D.querySelectorAll('style')].map(x => x.textContent).join('\n'), T = M._in.movil.TOKENS;
    ok(T.claro.length > 2000 && /--acc:#B2503A/.test(T.claro) && /--bg:#15110E/.test(T.oscuro) && /SchibstedGrotesk-SemiBold/.test(T.fuentes), 'los tokens del núcleo');
    ok(css.includes('#mesa{' + T.claro + '}'), 'los tokens claros no son los del escritorio');
    ok(css.includes(':root[data-theme="dark"] #mesa,#mesa[data-theme="dark"]{' + T.oscuro + '}'), 'los oscuros no son los del escritorio');
    ok(css.includes(T.fuentes), 'las fuentes no son las del escritorio');
    const t = M._in.movil.tokens('#movil');
    ok(t.startsWith('#movil{' + T.claro + '}') && t.includes(':root[data-theme="dark"] #movil,#movil[data-theme="dark"]{' + T.oscuro + '}'), 'tokens(sel)');
  });

  // un servidor de la Mesa de mentira para el móvil (D-268): el turno lo tiene «el Mac» hasta que lo suelta; lo que se escribe, en memoria
  function srvMovil(key) {
    const reg = new Map(), llamadas = [], base = () => ({ ok: true, epoca: 'e-mv', hora: new Date().toISOString(), version_minima: '0.0' });
    let turno = 1, tiene = 'mac-claude-00000000000000aa', orden = 0, cede = false, calla = false;
    const T = d => ({ ...base(), turno, tuyo: tiene === d, libre: !tiene, tiene: tiene ? { dispositivo: tiene, desde: new Date().toISOString(), latido: new Date(Date.now() - (calla ? 40e3 : 1e3)).toISOString(), latido_hace: calla ? 40 : 1, cola: 0 } : null, pide: null, orden, total: reg.size });
    const sv = { reg, llamadas, mac: () => tiene, soltarMac: () => { tiene = null; }, cederAlPedir: v => { cede = v; }, callar: v => { calla = v; },
      escribirMac: (almacen, clave, valor) => { orden++; const v = reg.get(almacen + '|' + clave); reg.set(almacen + '|' + clave, { almacen, clave, valor, version: (v ? v.version : 0) + 1, orden, dispositivo: 'mac-claude-00000000000000aa', turno, borrado: false }); },
      rpc: async (fn, a) => {
        llamadas.push(fn);
        if (fn === 'mesa_turno_ver' || fn === 'mesa_turno_latido') return T(a.dispositivo);
        if (fn === 'mesa_turno_pedir') { if (cede && tiene && tiene !== a.dispositivo) tiene = null; return T(a.dispositivo); }
        if (fn === 'mesa_turno_reclamar') { if (tiene && tiene !== a.dispositivo && !a.forzar) return { ok: false, error: { codigo: 'turno', http: 423 } }; tiene = a.dispositivo; turno++; return { ...T(a.dispositivo), orden }; }
        if (fn === 'mesa_turno_soltar') { if (tiene === a.dispositivo) tiene = null; return base(); }
        if (fn === 'mesa_bajar') { const l = [...reg.values()].filter(x => x.orden > a.desde).sort((x, y) => x.orden - y.orden), p = l.slice(0, a.limite || 500); return { ...base(), filas: p, hasta: p.length ? p[p.length - 1].orden : Math.max(a.desde, orden), mas: l.length > p.length }; }
        if (fn === 'mesa_actividad') return { ...base(), filas: [], hasta: a.desde, mas: false };
        if (fn === 'mesa_escribir') {
          if (tiene !== a.dispositivo) return { ok: false, error: { codigo: 'turno', http: 423 }, epoca: 'e-mv' };
          return { ...base(), turno, orden, resultados: a.cambios.map(c => { const k = c.almacen + '|' + c.clave, v = reg.get(k), nv = (v ? v.version : 0) + 1; orden++; reg.set(k, { almacen: c.almacen, clave: c.clave, valor: JSON.parse(JSON.stringify(c.valor)), version: nv, orden, dispositivo: a.dispositivo, turno, borrado: c.valor == null }); return { almacen: c.almacen, clave: c.clave, estado: 'ok', version: nv, orden }; }) };
        }
        return { ok: false, error: { codigo: 'forma', http: 400 } };
      } };
    return sv;
  }

  prueba('MV15', 'El móvil con la nube (D-268): abre mirando sin coger la Mesa (la tiene el Mac); mirar baja lo que el Mac cambia y la vista lo enseña; coger la Mesa no recarga y quita la pausa; una operación sube sin calma y la Mesa se suelta sola, sin bandejas', async () => {
    const key = await tableroMovil();
    await enMovil(async () => {
      const sv = srvMovil(key);
      await M._in.movil.mirar(key);
      M._in.NUBE.activa = true; await M._in.diario.vaciar();
      const n = M.nube._con(sv), eventos = []; M.nube.alEstado(t => eventos.push(t));
      const r = await n.abrir();
      igual([r.modo, sv.llamadas.includes('mesa_turno_reclamar'), M._in.locked, M._in.movil.conTurno], ['mirando', false, true, false], 'abrir en el móvil');
      // el Mac cambia el contexto de r1: mirar lo baja y la vista lo enseña
      const rec = await M._in.idbGet('boards', key); rec.slots.find(s => s.id === 'r1').note = 'contexto del Mac';
      sv.escribirMac('boards', key, rec);
      const m = await n.mirar();
      ok(m.nuevos >= 1 && eventos.includes('releido'), 'mirar no bajó ni releyó: ' + json(m));
      igual(M._in.movil.vista().posts.find(p => p.id === 'r1').contexto, 'contexto del Mac', 'la vista no enseña lo bajado');
      igual(await M._in.diario.contar(), 0, 'mirar apuntó en el diario');
      // coger la Mesa: el Mac cede al pedirla; sin recargar
      sv.cederAlPedir(true);
      const t = await n.tomar();
      ok(t.hecho && M._in.movil.conTurno && !M._in.locked && W.location.hash !== '#recargado', 'tomar: ' + json(t));
      const esc = contarEscrituras(), v0 = await M._in.movil.valor({ key, slot: 'r2', campo: 'capElegir' });
      const a = await M._in.movil.aplicar({ key, slot: 'r2', campo: 'capElegir', valor: 1, visto: v0.v });
      ok(a.ok, 'no se aplicó: ' + json(a));
      ok(esc.de.every(w => / (boards|diario|nube)$/.test(w)), 'escribió fuera del tablero: ' + esc.de.join(', '));
      n.retener(false);
      await hasta(async () => { await n.tic(); return !sv.mac() && !M._in.movil.conTurno; }, 8000, 'que suba y suelte la Mesa').catch(e => { throw new Error(e.message + ' · ' + json(n.estado()) + ' · ' + sv.llamadas.slice(-12).join(',') + ' · diario ' + json(M._in.movil.conTurno)); });
      const arriba = sv.reg.get('boards|' + key);
      igual(arriba && arriba.valor.slots.find(s => s.id === 'r2').caption.pick, 1, 'lo que subió');
      ok(sv.llamadas.includes('mesa_turno_soltar') && M._in.locked, 'no soltó la Mesa o no volvió la pausa');
      M.nube._soltar(); M._in.NUBE.activa = false;
    });
  });

  prueba('MV16', 'El aparato del móvil se llama por lo que es (D-268): «iPhone · pantalla de inicio», nunca «ordenador» en el móvil; otra pestaña del mismo iPhone que lo coge deja esta parada sin escribir', async () => {
    await tableroMovil();
    await enMovil(async () => {
      igual(M.nube.nombreDe('iphone-inicio-0123456789abcdef'), 'iPhone · pantalla de inicio (0123)', 'el nombre del iPhone');
      igual(M.nube.nombreDe('iphone-safari-0123456789abcdef'), 'iPhone · Safari (0123)', 'el de Safari');
      igual(M.nube.nombreDe(null), 'otro aparato', 'sin nombre, en el móvil');
      igual(M.nube.nombreDe('mac-claude-00000000000000aa'), 'Mac · app Claude (0000)', 'el Mac, como lo llama la nube');
      let p = 0; M._in.movil.alPestana = () => { p++; };
      const bc = new BroadcastChannel('mesa-feed'); bc.postMessage({ t: 'claim', id: 'otra-pestana' }); bc.close();
      await hasta(() => p > 0, 3000, 'el aviso de otra pestaña');
      ok(M._in.locked && !M._in.movil.conTurno && D.getElementById('arnes'), 'otra pestaña no paró el móvil o borró su página');
    });
    const fuente = await (await W.fetch('nube.js?mv16=' + Date.now(), { cache: 'no-store' })).text();
    ok(/La Mesa se abrió en un aparato nuevo/.test(fuente) && !/se abrió en un ordenador nuevo/.test(fuente), 'el aviso del Mac aún dice «ordenador nuevo»');
  });

  // la segunda revisión de los lotes 1–2 (D-267): lo visto contra lo guardado, las historias que hNorm mueve y la Mesa perdida a mitad
  prueba('MV20', 'Lo que Kevin vio se compara siempre con lo guardado (D-267, R3; revisión 2, punto 1): otra tanda de captions bajada al coger la Mesa, sin releer, da «choque»; nunca elige en una tanda que no vio', async () => {
    const key = await tableroMovil();
    await enMovil(async () => {
      M._in.movil.turno(true);
      await M._in.movil.mirar(key);
      const visto = (await M._in.movil.valor({ key, slot: 'r2', campo: 'capElegir' })).v;
      const rec = await M._in.idbGet('boards', key), c = rec.slots.find(s => s.id === 'r2').caption;   // la bajada: IndexedDB cambia, la memoria no
      c.old = [...(c.old || []), { tones: c.tones, orig: c.orig, text: c.text, pick: c.pick, at: c.at, until: '2026-11-01T09:00:00.000Z' }];
      c.at = '2026-11-01T09:00:00.000Z'; c.orig = ['otra uno', 'otra dos', 'otra tres']; c.text = c.orig.slice(); c.pick = null;
      await M._in.idbPut('boards', key, rec);
      const a = await M._in.movil.aplicar({ key, slot: 'r2', campo: 'capElegir', valor: 1, visto });
      ok(a.choque && a.choque.ahora.at === '2026-11-01T09:00:00.000Z', 'eligió en una tanda que Kevin no vio: ' + json(a));
      igual((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r2').caption.pick ?? null, null, 'el choque escribió');
      M._in.movil.turno(false);
    });
  });

  prueba('MV21', 'El parche escribe toda historia que la operación cambió (D-267; revisión 2, punto 4): mover una publicación lleva su historia a un minuto ocupado y la otra historia del día, que hNorm aparta, también se guarda', async () => {
    const key = await tableroMovil();
    await hasta(() => M.libre && M.hs && M.cargarHistorias, 6000, 'historias.js');
    const r = await M.cargarHistorias([{ date: '2026-11-03T13:00:00+01:00', order: 1, slotId: 'r1', note: 'De la 1.1' }, { date: '2026-11-04T13:00:30+01:00', order: 1, note: 'Suelta del día 4' }]);
    igual(r.map(x => x.result), ['creada', 'creada'], 'las historias de prueba'); await M.flush();
    await enMovil(async () => {
      M._in.movil.turno(true);
      const vf = (await M._in.movil.valor({ key, slot: 'r1', campo: 'fecha' })).v;
      const a = await M._in.movil.aplicar({ key, slot: 'r1', campo: 'fecha', valor: { dia: '2026-11-04', hora: '12:00' }, visto: vf });
      ok(a.ok, 'no movió la publicación: ' + json(a));
      const mem = M._in.S.historias.map(h => [h.note, h.date]).sort(), idb = (await M._in.idbGet('boards', key)).historias.map(h => [h.note, h.date]).sort();
      igual(idb, mem, 'el registro no tiene las historias como quedaron');
      const min = idb.filter(([, d]) => M._in.localDay(d) === '2026-11-04').map(([, d]) => M._in.localTime(d));
      igual(new Set(min).size, min.length, 'dos historias del día 4 en el mismo minuto: ' + min.join(', '));
      M._in.movil.turno(false);
    });
  });

  prueba('MV22', 'Si la Mesa se va a otro aparato mientras se aplica, no se escribe nada (D-267; revisión 2, punto 6): «sin turno» y el tablero como estaba', async () => {
    const key = await tableroMovil();
    await enMovil(async () => {
      M._in.movil.turno(true);
      await M._in.movil.mirar(key);
      const vf = (await M._in.movil.valor({ key, slot: 'r1', campo: 'fecha' })).v;
      const P = W.IDBObjectStore.prototype, get0 = P.get; let n = 0;
      P.get = function (...x) { if (this.name === 'boards' && ++n === 2) M._in.movil.turno(false); return get0.apply(this, x); };   // el Mac la fuerza justo tras abrir el tablero
      let a; try { a = await M._in.movil.aplicar({ key, slot: 'r1', campo: 'fecha', valor: { dia: '2026-11-12', hora: '09:00' }, visto: vf }); } finally { P.get = get0; }
      igual(a, { error: 'sin turno' }, 'se aplicó sin la Mesa');
      igual((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1').date, vf, 'el tablero cambió sin la Mesa');
    });
  });

  // la cara del móvil (lote 3, D-269): movil.html entero en el marco, al tamaño de un iPhone
  async function enMovilPagina(fn, { w = 390, h = 844 } = {}) {
    const marco = fr$(), w0 = marco.style.width, h0 = marco.style.height;
    try {
      await M.flush();
      marco.style.width = w + 'px'; marco.style.height = h + 'px';
      await aMarco('../mesa/movil.html', () => W.MESA && W.MESA.movil && W.document.getElementById('movil') && !W.document.getElementById('movil').hidden && W.document.querySelector('#movil .titulo,#movil .lugar'), 'la cara del móvil');
      return await fn();
    } finally {
      marco.style.width = w0; marco.style.height = h0;
      try { W.sessionStorage.removeItem('mesa-movil-cvista'); } catch (e) { /* */ }   // la parte de «Clientes» que dejó elegida no pasa a la siguiente prueba
      await aMarco('../mesa/index.html', () => W.MESA && W.MESA.status && W.MESA.libre && W.MESA._in && W.MESA._in.shellReady() && !W.MESA._in.switching(), 'la mesa de vuelta');
      try { W.localStorage.removeItem('mesa-movil-nueva'); W.localStorage.removeItem('mesa-movil-nueva-dia'); } catch (e) { /* */ }   // lo escrito sin crear (D-896) se guarda al irse de la página: tampoco
      M.cfg.margenSubida = 0;
      await hasta(() => M.personal || (W.MESA_CARGA || {}).personal === 'fallo', 15000, 'personal.js').catch(() => null);
      if (M.personal) M.personal.cerrar();
    }
  }
  const irMovil = async (h, que) => { W.location.hash = h; await hasta(() => W.document.querySelector(que), 6000, 'la pantalla ' + h); await espera(150); };
  // «Clientes» se abre en «Inicio» la primera vez (D-776): estas miran sus tarjetas, y eligen «Mensuales» como lo haría él
  const enMensuales = async () => { const b = await hasta(() => W.document.querySelector('#movil [data-a="cvista"][data-v="mensuales"]'), 6000, 'el selector de Clientes'); if (!b.classList.contains('on')) { b.click(); await espera(60); } };
  const irMensuales = async que => { W.location.hash = '#clientes'; await enMensuales(); await irMovil('#clientes', que); };
  // la zona que se toca de un control: su caja más lo que su ::after la agranda (el dibujo no crece, D-269)
  function diana(el) {
    const r = el.getBoundingClientRect(), a = W.getComputedStyle(el, '::after');
    let t = 0, b = 0, l = 0, d = 0;
    if (a.content && a.content !== 'none' && a.position === 'absolute') { t = -parseFloat(a.top) || 0; b = -parseFloat(a.bottom) || 0; l = -parseFloat(a.left) || 0; d = -parseFloat(a.right) || 0; }
    return { w: r.width + l + d, h: r.height + t + b };
  }

  prueba('MV17', 'movil.html carga lo suyo y nada más (D-269): la lista cerrada de scripts, la misma CSP que index.html con manifest-src, el manifiesto con sus iconos y el icono del iPhone', async () => {
    const tx = async u => (await W.fetch(u + '?mv17=' + Date.now(), { cache: 'no-store' })).text();
    const mv = await tx('movil.html'), ix = await tx('index.html');
    const scripts = [...mv.matchAll(/<script[^>]*\ssrc="([^"?]+)/g)].map(m => m[1]);
    igual(scripts, ['tema.js', 'vigia.js', 'mesa.js', 'portal/supa.js', 'entrada.js', 'nube.js', 'personal.js', 'web.js', 'escritura.js', 'sesiones.js', 'campanas.js', 'video.js', 'rueda.js', 'movil.js'], 'los scripts de movil.html');   // tema.js: el modo elegido antes de pintar (D-271, punto 11); sesiones.js: la sesión entera (D-275); campanas.js: la campaña (D-394); rueda.js: el cliente en rueda (D-800)
    ok(!/<script(?![^>]*\ssrc=)[^>]*>/.test(mv.replace(/<!--[\s\S]*?-->/g, '')) && !/\son[a-z]+\s*=/.test(mv.replace(/<!--[\s\S]*?-->/g, '')), 'movil.html con un script en línea o un manejador');
    ok(!/\basync\b/.test(scripts.join(' ')) && !/<script async/.test(mv), 'un script async en movil.html');
    const csp = t => (t.match(/Content-Security-Policy" content="([^"]*)"/) || [])[1];
    igual(csp(mv), csp(ix), 'la CSP de movil.html no es la de index.html');
    ok(/manifest-src 'self'/.test(csp(ix)), 'la CSP sin manifest-src');
    ok(/<html lang="es" data-movil>/.test(mv) && /viewport-fit=cover/.test(mv) && /<link rel="manifest" href="movil\.webmanifest">/.test(mv) && /apple-touch-icon" href="portal\/marca\/icono-180\.png"/.test(mv), 'la cabecera de movil.html');
    const man = JSON.parse(await tx('movil.webmanifest'));
    igual([man.start_url, man.display, man.short_name], ['movil.html', 'standalone', 'Mesa'], 'el manifiesto');
    for (const i of man.icons) ok((await W.fetch(i.src, { cache: 'no-store' })).ok, 'falta el icono ' + i.src);
  });

  prueba('MV18', 'La dirección de siempre lleva a movil.html solo en un iPhone (D-269): un iPhone o un iPod sí; un iPad (iPadOS dice ser un Mac), el Mac, Chrome y la app de Claude, no; y la marca para mesa.js la dice tema.js', async () => {
    const f = W.MESA_MOVIL_UA; ok(typeof f === 'function', 'tema.js no da MESA_MOVIL_UA');
    const ua = {
      iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      inicio: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
      ipod: 'Mozilla/5.0 (iPod touch; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
      ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
      ipadViejo: 'Mozilla/5.0 (iPad; CPU OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
      mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      claude: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Claude/1.0.0 Chrome/131.0.0.0 Electron/33.0.0 Safari/537.36' };
    igual(Object.fromEntries(Object.entries(ua).map(([k, v]) => [k, f(v)])), { iphone: true, inicio: true, ipod: true, ipad: false, ipadViejo: false, mac: false, claude: false }, 'qué agente va al móvil');
    ok(!W.MESA_A_MOVIL, 'la marca está puesta en el Mac');
    const mesa = await (await W.fetch('mesa.js?mv18=' + Date.now(), { cache: 'no-store' })).text(), arr = await (await W.fetch('arranque.js?mv18=' + Date.now(), { cache: 'no-store' })).text();
    ok(/\(function mesaBoot\(\) \{\n\s*if \(window\.MESA_A_MOVIL\) return;/.test(mesa) && /if \(window\.MESA_A_MOVIL\) return;/.test(arr), 'mesa.js o arranque.js no paran con la marca');
  });

  prueba('MV19', 'La cara del móvil (D-269): Hoy suma lo del núcleo; ninguna pantalla dice «ordenador» ni «Mac»; ningún campo de menos de 16 px ni diana de menos de 44; la publicación enseña sus fotos con su recorte y su caption; sin red, los cambios se apagan y dicen por qué', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const MV = W.MESA; await MV.movil.releer();   // con el reloj de la batería (aMarco lo pone tras cargar)
      const R = await MV.personal.datos({ modo: 'semana', desp: 0, avTareas: false });   // Hoy abre con «Tareas» apagado, como el Mac (D-271, punto 2)
      await hasta(() => W.document.querySelector('#movil .cifras'), 6000, 'las cifras'); await hasta(() => json([...W.document.querySelectorAll('#movil .cifra .v')].map(x => +x.textContent)) === json(['pasado', 'hoy', 'man', 'espera', 'falta'].map(k => R.cifras[k] || 0)), 3000, 'las cifras del núcleo');
      igual([...W.document.querySelectorAll('#movil .cifra .v')].map(x => +x.textContent), ['pasado', 'hoy', 'man', 'espera', 'falta'].map(k => R.cifras[k] || 0), 'las cifras de Hoy no son las del núcleo');
      const textos = [], malos = [];
      const mira = nombre => {
        const raiz = W.document.getElementById('movil'); textos.push([nombre, raiz.innerText]);
        raiz.querySelectorAll('input,textarea,select').forEach(i => { if (parseFloat(W.getComputedStyle(i).fontSize) < 16) malos.push(`${nombre}: un campo a ${W.getComputedStyle(i).fontSize}`); });
        raiz.querySelectorAll('button:not([disabled]),[role=button],a[href]').forEach(b => { const r = b.getBoundingClientRect(); if (!r.width || !r.height) return; const d = diana(b); if (d.w < 44 - 0.5 || d.h < 44 - 0.5) malos.push(`${nombre}: ${b.className || b.tagName} ${Math.round(d.w)}×${Math.round(d.h)}`); });
      };
      mira('hoy');
      for (const [h, q] of [['#clientes', '.mv-in'], ['#clientes', '.clis'], ['#tareas', '.nueva'], [`#mes/${key}/lista`, '.dia'], [`#mes/${key}/cal`, '.cal'], [`#mes/${key}/hist`, '.seg'], [`#pub/${key}/r2`, '.car'], [`#cap/${key}/r2`, '.op']]) { if (q === '.clis') await enMensuales(); await irMovil(h, '#movil ' + q); mira(h + (q === '.mv-in' ? ' · Inicio' : '')); }
      const dice = textos.filter(([, t]) => /ordenador|\bMac\b/i.test(t)).map(([n, t]) => n + ': «' + (t.match(/.{0,30}(ordenador|\bMac\b).{0,30}/i) || [''])[0] + '»');
      ok(!dice.length, 'el móvil dice «ordenador» o «Mac»: ' + dice.join(' · '));
      ok(!malos.length, 'campos o dianas pequeños: ' + malos.slice(0, 8).join(' · '));
      await irMovil(`#pub/${key}/r2`, '#movil .car');
      const lams = W.document.querySelectorAll('#movil .car .lam');
      igual(lams.length, 2, 'las fotos del carrusel');
      ok(JSON.parse(lams[0].querySelector('img.mi').dataset.r).w > 0, 'la foto sin su recorte');
      ok(/uno 2|dos 2|tres 2|Sin elegir/.test(W.document.querySelector('#movil .cap').innerText), 'el caption');
      // sin red: los cambios se apagan y lo dicen
      W.dispatchEvent(new W.Event('offline')); await hasta(() => W.document.querySelector('#movil [data-a="fecha"]').disabled, 3000, 'los cambios, apagados');
      ok(W.document.querySelector('#movil [data-a="fecha"]').disabled && W.document.querySelector('#movil [data-a="estado"]').disabled && /Sin conexión: no se puede cambiar/.test(W.document.getElementById('movil').innerText), 'sin red se puede cambiar');
      W.dispatchEvent(new W.Event('online'));
    });
  });


  // la cara cambia (lote 4, D-267, D-268, D-270): su nube contra el servidor simulado (srvMovil), con la Mesa en el Mac
  async function nubeCara(key, o = {}) {
    const sv = srvMovil(key), corte = { red: true };
    const srv = { rpc: async (fn, a) => { if (!corte.red) throw new TypeError('Failed to fetch'); if (corte.demora) await espera(corte.demora); return sv.rpc(fn, a); } };   // demora: un servidor lento
    const cero = () => M._in.diario.sinDiario(M._in.xfer.NO_VIAJAN[1], 'readwrite', st => st.clear());   // lo que la nube sabe de otra prueba (cursor, versiones) no vale aquí: cada servidor simulado empieza de cero
    M._in.NUBE.activa = true; await M._in.diario.vaciar(); await cero();
    const n = M.nube._con(srv, o.al), r = await n.abrir();   // o.al: un almacén de archivos de mentira (ftMundo), para lo que lleva fotos (lote 2 de «Mesa 10.0»)
    igual(r.modo, 'mirando', 'la nube de la cara no abrió mirando');
    sv.cederAlPedir(o.ceder !== false);
    await hasta(() => M.movil._ST.fase === 'mirando', 4000, 'la cara mirando');
    return { sv, n, corte, fin: async (guardarCola = false) => { try { M.nube._soltar(); } catch (e) { /* */ } M._in.NUBE.activa = false; await cero().catch(() => null); if (!guardarCola) { try { W.localStorage.removeItem('mesa-movil-ops'); W.localStorage.removeItem('mesa-movil-ops4'); W.localStorage.removeItem('mesa-movil-ops5'); W.localStorage.removeItem('mesa-movil-ops7'); W.localStorage.removeItem('mesa-movil-ops8'); W.localStorage.removeItem('mesa-movil-ops9'); W.localStorage.removeItem('mesa-movil-ops10'); W.localStorage.removeItem('mesa-movil-ops11'); W.localStorage.removeItem('mesa-movil-ops12'); W.localStorage.removeItem('mesa-movil-ops13'); W.localStorage.removeItem('mesa-movil-ops14'); } catch (e) { /* */ } } } };
  }
  const avisoCara = () => { const t = W.document.querySelector('#movil .toast.on'); return t ? t.textContent : ''; };
  const sinAviso = () => { const t = W.document.querySelector('#movil .toast'); if (t) { t.classList.remove('on'); t.textContent = ''; } };
  const clicCara = sel => { const b = W.document.querySelector(sel); ok(b, 'falta ' + sel); b.click(); return b; };
  const hojaCara = async (sel, que) => { await hasta(() => W.document.querySelector('#movil .hoja ' + sel), 4000, que); await espera(60); return W.document.querySelector('#movil .hoja'); };
  // lo que se espera al cerrarla o al tocar un día, y no unos ms (D-904): su salida acabada (340 ms, y fuera), y el día ya elegido
  const sinHoja = () => hasta(() => !W.document.querySelector('#movil .hoja'), 4000, 'que se vaya la hoja'), elDia = d => hasta(() => W.document.querySelector(`#movil .hoja .sd.sel[data-dia="${d}"]`), 3000, 'el día ' + d);
  const tareaDe = async txt => (await M._in.idbAll('tareas')).filter(t => t.txt === txt);

  prueba('MV23', 'Guardar desde el móvil (D-268, D-270, D-271 punto 9): la fecha se elige en el calendario de la Mesa; «Guardar» la enseña al momento con su aro, sin hoja que tape la pantalla, coge la Mesa (el Mac sube y la suelta), aplica la operación y la suelta; un doble toque guarda una vez', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-10"]'); await elDia('2026-11-10');
        C.corte.demora = 300;   // un servidor algo lento: se ve lo que hay mientras guarda
        const g = W.document.querySelector('#movil .hoja [data-a2="guardar"]'); g.click(); g.click();   // el doble toque
        await espera(60);
        ok(!W.document.querySelector('#movil .hoja'), 'una hoja tapa la pantalla mientras guarda');
        const f0 = W.document.querySelector('#movil [data-a="fecha"]');
        ok(/10 nov/i.test(f0.textContent) && f0.querySelector('.mv-gira'), 'la fecha nueva no se ve al momento con su aro: ' + f0.textContent);
        C.corte.demora = 0;
        await hasta(() => /Guardado/.test(avisoCara()), 15000, '«Guardado»');
        const d = (await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1').date;
        igual([M._in.localDay(d), M._in.localTime(d)], ['2026-11-10', '12:00'], 'la fecha guardada');
        const arriba = C.sv.reg.get('boards|' + key);
        ok(arriba && M._in.localDay(arriba.valor.slots.find(s => s.id === 'r1').date) === '2026-11-10', 'la fecha no subió');
        igual(C.sv.llamadas.filter(f => f === 'mesa_turno_reclamar').length, 1, 'el doble toque guardó dos veces');
        ok(!C.sv.mac() && !M.nube.conTurno() && M._in.locked && !W.localStorage.getItem('mesa-movil-ops'), 'no soltó la Mesa o quedó la operación en la cola');
        ok(/10 nov/i.test(W.document.querySelector('#movil [data-a="fecha"]').textContent), 'la pantalla no enseña la fecha nueva');
      } finally { await C.fin(); }
    });
  });

  prueba('MV24', 'Un choque (D-267, R3): si la fecha cambió en otro aparato mientras Kevin la elegía, el móvil enseña los dos valores; «Dejar lo de la Mesa» no escribe y «Usar lo mío» sí', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        for (const [resp, mac, queda] of [['mesa', '2026-11-07', '2026-11-07'], ['mio', '2026-11-08', '2026-11-10']]) {
          sinAviso();
          await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
          clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
          const rec = await M._in.idbGet('boards', key); rec.slots.find(s => s.id === 'r1').date = `${mac}T12:00:00.000+01:00`; C.sv.escribirMac('boards', key, rec);   // el Mac, entretanto
          clicCara('#movil .hoja [data-dia="2026-11-10"]'); await elDia('2026-11-10');
          clicCara('#movil .hoja [data-a2="guardar"]');
          const h = await hojaCara('[data-r="mio"]', 'la hoja del choque').catch(e => { throw new Error(e.message + ' · ronda ' + resp + ' · aviso «' + avisoCara() + '» · hoja «' + ((W.document.querySelector('#movil .hoja') || {}).innerText || '') + '» · ' + C.sv.llamadas.slice(-10).join(',') + ' · ' + (W.localStorage.getItem('mesa-movil-ops') || '')); });
          ok(/Lo tuyo/.test(h.innerText) && /En la Mesa/.test(h.innerText) && /10 nov/i.test(h.innerText) && new RegExp(+mac.slice(8) + ' nov', 'i').test(h.innerText), 'el choque no enseña los dos valores: ' + h.innerText);
          clicCara(`#movil .hoja [data-r="${resp}"]`);
          await hasta(() => (resp === 'mesa' ? /Se queda lo de la Mesa/ : /Guardado/).test(avisoCara()), 15000, resp === 'mesa' ? '«Se queda lo de la Mesa»' : '«Guardado» tras el choque');
          igual(M._in.localDay((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1').date), queda, `«${resp}» dejó otra fecha`);
          igual(M._in.localDay(C.sv.reg.get('boards|' + key).valor.slots.find(s => s.id === 'r1').date), queda, `arriba, «${resp}» dejó otra fecha`);
        }
        ok(!M.nube.conTurno() && !W.localStorage.getItem('mesa-movil-ops'), 'la Mesa no se soltó o quedó la operación');
      } finally { await C.fin(); }
    });
  });

  prueba('MV25', 'Sin conexión al guardar, el cambio espera en «sin subir» y sobrevive a que iOS cierre la app (D-268, R4): la hoja lo enseña con «Subir encima» y «Descartar»; subirlo lo aplica', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      let C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('.selcal', 'la hoja de la fecha');
        clicCara('#movil .hoja [data-dia="2026-11-12"]'); await elDia('2026-11-12');
        C.corte.red = false;
        clicCara('#movil .hoja [data-a2="guardar"]');
        await hasta(() => /sin subir/.test(avisoCara()), 15000, 'el aviso sin conexión');
        igual(JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]').length, 1, 'la operación no quedó apuntada');
        ok(/1 sin subir/.test(W.document.getElementById('movil').innerText), 'la cara no dice «1 sin subir»');
        await C.fin(true);
        await aMarco('../mesa/movil.html', () => W.MESA && W.MESA.movil && W.document.getElementById('movil') && !W.document.getElementById('movil').hidden, 'la cara otra vez');   // iOS cerró la app
        C = await nubeCara(key);
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        await hasta(() => /1 sin subir/.test(W.document.getElementById('movil').innerText), 4000, '«1 sin subir» al volver');
        clicCara('#movil [data-a="sinsubir"]');
        const h = await hojaCara('[data-sub]', 'la hoja «Sin subir»');
        ok(/Fecha y hora/.test(h.innerText) && /12 nov/i.test(h.innerText) && h.querySelector('[data-des]'), 'la hoja no dice qué quedó: ' + h.innerText);
        clicCara('#movil .hoja [data-sub]');
        await hasta(() => /Guardado/.test(avisoCara()), 15000, '«Guardado» tras subir encima');
        igual(M._in.localDay((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1').date), '2026-11-12', 'subir encima no la aplicó');
        ok(!W.localStorage.getItem('mesa-movil-ops') && !/sin subir/.test(W.document.getElementById('movil').innerText), 'la cola no se vació');
      } finally { await C.fin(); }
    });
  });

  prueba('MV26', 'Elegir y retocar un caption (D-267): «Elegir esta» lo elige con lo visto (su tanda); lo escrito es un borrador a cada tecla y sobrevive a salir y volver; cuenta hasta 2.200; «Listo» lo guarda en la Mesa y borra el borrador', async () => {
    const key = await tableroMovil(), K = `mesa-movil-borrador:${key}|r2|0`;
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#cap/${key}/r2`, '#movil [data-a="elegir"][data-k="0"]');   // elegir el 1 (lo visto: su tanda y el elegido)
        clicCara('#movil [data-a="elegir"][data-k="0"]');
        await hasta(() => /Guardado/.test(avisoCara()), 15000, '«Guardado» al elegir');
        igual((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r2').caption.pick, 0, 'el caption elegido');
        await hasta(() => W.document.querySelector(`#movil [data-ir="ret/${key}/r2/0"]`), 4000, '«Retocar» del elegido'); sinAviso();
        clicCara(`#movil [data-ir="ret/${key}/r2/0"]`); await hasta(() => W.document.querySelector('#movil [data-ret]'), 4000, 'la pantalla de retocar');
        const t = W.document.querySelector('#movil [data-ret]'), txt = ('Retocado desde el iPhone, con su tono de siempre. ' + 'a'.repeat(2200)).slice(0, 2200);
        t.value = txt; t.dispatchEvent(new W.Event('input', { bubbles: true }));
        const bo = JSON.parse(W.localStorage.getItem(K) || 'null');
        ok(bo && bo.texto === txt && bo.base && bo.base.texto === 'uno 2' && bo.base.at, 'el borrador no se guardó con su base: ' + json(bo && { ...bo, texto: bo.texto.length }));
        ok(/2\.200 \/ 2\.200/.test(W.document.querySelector('#movil [data-cuenta]').textContent), 'la cuenta: ' + W.document.querySelector('#movil [data-cuenta]').textContent);
        t.blur(); await irMovil('#hoy', '#movil .cifras'); await irMovil(`#ret/${key}/r2/0`, '#movil [data-ret]');
        igual(W.document.querySelector('#movil [data-ret]').value, txt, 'el borrador no volvió');
        ok(/borrador sin guardar/.test(W.document.getElementById('movil').innerText), 'no dice que es un borrador');
        clicCara('#movil [data-a="listo"]');
        await hasta(() => !W.localStorage.getItem(K) && /Guardado/.test(avisoCara()), 15000, 'guardar el caption');
        igual((await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r2').caption.text[0], txt, 'el caption retocado');
      } finally { W.localStorage.removeItem(K); await C.fin(); }
    });
  });

  prueba('MV27', 'Las ruedas de la hora (D-270): son spinbutton con su valor; una hora que no es de 5 en 5 (19:37) se conserva; la flecha mueve la hora; «Sin hora» y «Poner hora»', async () => {
    const key = await tableroMovil();
    M._test.setSlot('r1', { date: '2026-11-03T19:37:00.000+01:00' }); await M.flush();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]');
        clicCara('#movil [data-a="fecha"]'); await hojaCara('[data-rueda="m"]', 'las ruedas'); await espera(200);
        const h = W.document.querySelector('#movil .hoja [data-rueda="h"]'), m = W.document.querySelector('#movil .hoja [data-rueda="m"]');
        igual([h.getAttribute('role'), h.getAttribute('aria-valuenow'), m.getAttribute('aria-valuetext')], ['spinbutton', '19', '37'], 'las ruedas no dicen 19:37');
        clicCara('#movil .hoja [data-a2="sinhora"]'); await hojaCara('[data-a2="ponhora"]', '«Poner hora»');
        ok(!W.document.querySelector('#movil .hoja [data-rueda]'), '«Sin hora» deja las ruedas');
        clicCara('#movil .hoja [data-a2="ponhora"]'); await hojaCara('[data-rueda="h"]', 'las ruedas otra vez'); await espera(200);
        W.document.querySelector('#movil .hoja [data-rueda="h"]').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
        await hasta(() => W.document.querySelector('#movil .hoja [data-rueda="h"]').getAttribute('aria-valuenow') === '20', 3000, 'la flecha a las 20'); await espera(400);
        clicCara('#movil .hoja [data-dia="2026-11-12"]'); await elDia('2026-11-12');
        clicCara('#movil .hoja [data-a2="guardar"]');
        await hasta(() => /Guardado/.test(avisoCara()), 15000, '«Guardado»');
        const d = (await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r1').date;
        igual([M._in.localDay(d), M._in.localTime(d)], ['2026-11-12', '20:37'], 'la hora guardada');
      } finally { await C.fin(); }
    });
  });

  prueba('MV28', 'Tareas desde el móvil (D-267): una tarea nueva con Intro se crea una vez aunque se pulse dos; la barra no ofrece Nota (D-765); marcarla hecha; cada cambio coge y suelta la Mesa', async () => {
    const key = await tableroMovil(); await sinTareas();
    const TXT = 'Llamar a la imprenta por las tarjetas de la sesión de diciembre';
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil('#tareas', '#movil [data-nueva]');
        const escribe = t => { const i = W.document.querySelector('#movil [data-nueva]'); i.value = t; i.dispatchEvent(new W.Event('input', { bubbles: true })); return i; };
        const i = escribe(TXT), intro = () => i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        intro(); intro(); await gdResponde();   // al día a propósito (D-862): sin cliente, pregunta; dos Intro, una pregunta
        await hasta(async () => (await tareaDe(TXT)).length && !M.nube.conTurno() && /Guardado/.test(avisoCara()), 15000, 'la tarea nueva')
          .catch(async e => { throw new Error(`${e.message} · ${json({ creadas: (await tareaDe(TXT)).length, conTurno: M.nube.conTurno(), aviso: avisoCara() })}`); });   // si cae, que diga qué faltó
        igual((await tareaDe(TXT)).length, 1, 'la tarea se creó dos veces');
        W.document.querySelector('#movil [data-nueva]').dispatchEvent(new W.FocusEvent('focusin', { bubbles: true })); ok(!W.document.querySelector('#movil [data-ntipo="nota"]'), 'la barra sigue ofreciendo Nota');   // al día a propósito (D-765): en Tareas ya no se crean notas
        sinAviso(); const i2 = escribe(TXT + ', otra'); i2.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await gdResponde();
        await hasta(async () => (await tareaDe(TXT + ', otra')).length && !M.nube.conTurno() && /Guardado/.test(avisoCara()), 15000, 'la segunda tarea');   // en el lugar de la nota: siguen siendo tres cambios
        const id = (await tareaDe(TXT))[0].id;
        await hasta(() => W.document.querySelector(`#movil [data-a="hecha"][data-id="${id}"]`), 4000, 'la casilla de la tarea');
        sinAviso(); clicCara(`#movil [data-a="hecha"][data-id="${id}"]`);
        await hasta(async () => !!(await tareaDe(TXT))[0].hecha && /Guardado/.test(avisoCara()), 15000, 'marcarla hecha');
        ok(!M.nube.conTurno() && C.sv.llamadas.filter(f => f === 'mesa_turno_soltar').length >= 3, 'no soltó la Mesa tras cada cambio');
      } finally { await C.fin(); }
    });
    await sinTareas();
  });

  prueba('MV29', 'El estado desde el móvil (D-267, D-082): los que no se pueden dicen por qué; «Cancelado» pide su motivo (opcional) y lo guarda', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        await irMovil(`#pub/${key}/r2`, '#movil [data-a="estado"]');
        clicCara('#movil [data-a="estado"]'); const h = await hojaCara('.estado-op', 'la hoja del estado');
        const no = [...h.querySelectorAll('.estado-op:disabled')];
        ok(no.every(b => (b.querySelector('.porque') || {}).textContent), 'un estado que no se puede sin su porqué');
        clicCara('#movil .hoja .estado-op[data-v="cancelado"]');
        const mot = W.document.querySelector('#movil .hoja [data-mot]'); ok(mot && !mot.closest('[hidden]'), 'sin el motivo');
        mot.value = 'El cliente cambió la campaña de diciembre'; 
        clicCara('#movil .hoja [data-a2="cancelarpub"]');
        await hasta(() => /Guardado/.test(avisoCara()), 15000, '«Guardado»');
        const e = (await M._in.idbGet('boards', key)).slots.find(s => s.id === 'r2').estado;
        igual([e && e.v, e && e.motivo], ['cancelado', 'El cliente cambió la campaña de diciembre'], 'el estado guardado');
      } finally { await C.fin(); }
    });
  });

  prueba('MV30', 'Contestar al cliente desde el móvil (D-244, R2): el borrador sobrevive; «Enviar» va a su web sin coger la Mesa ni escribir en el tablero; el borrador se borra', async () => {
    const key = await tableroMovil(), K = 'mesa-movil-resp:p-mv30';
    await enMovilPagina(async () => {
      const C = await nubeCara(key), env = [];
      const conv = () => ({ porSlot: { r2: { pid: 'p-mv30', version: 1, decision: null, sinLeer: 1, ultima: '2026-11-02T10:00:00Z', puedeEscribir: true,
        items: [{ id: 'c1', de: 'cliente', autor: 'Ana', hora: '2026-11-02T10:00:00Z', texto: '¿Podéis cambiar la segunda foto?', diapositiva: 2, vieja: false, resuelto: false, pidioCambios: false }].concat(env.map((t, i) => ({ id: 'y' + i, de: 'tu', autor: 'Kevin', hora: '2026-11-02T11:00:00Z', texto: t }))) } } });
      M.web.conversacion = async () => conv(); M.web.leido = () => {}; M.web.contestar = async (B, slot, t) => { env.push(t); return { ok: true }; };
      try {
        await irMovil(`#pub/${key}/r2`, '#movil [data-resp]');
        const t = W.document.querySelector('#movil [data-resp]'); t.value = 'Sí, mañana te paso otra opción'; t.dispatchEvent(new W.Event('input', { bubbles: true }));
        igual(W.localStorage.getItem(K), 'Sí, mañana te paso otra opción', 'el borrador de la respuesta');
        const esc = contarEscrituras(), n0 = C.sv.llamadas.length;
        clicCara('#movil [data-a="contestar"]');
        await hasta(() => env.length && !W.localStorage.getItem(K), 6000, 'enviar');
        igual(env, ['Sí, mañana te paso otra opción'], 'lo enviado');
        ok(!C.sv.llamadas.slice(n0).some(f => /turno_(pedir|reclamar)/.test(f)) && !esc.de.some(w => / boards$/.test(w)), 'contestar cogió la Mesa o escribió el tablero: ' + esc.de.join(', '));
      } finally { W.localStorage.removeItem(K); await C.fin(); }
    });
  });


  // ---------- «Del cliente» y las flechas de mes en el iPhone (ajustes de la 4.55, lote 1; D-365) ----------
  const fxHilo = (pid, texto, extra = []) => ({ pid, version: 1, decision: null, sinLeer: 1, ultima: '2026-11-02T10:00:00Z', puedeEscribir: false,
    items: [{ id: 'c-' + pid, de: 'cliente', autor: 'Ana', hora: '2026-11-02T10:00:00Z', texto, diapositiva: null, vieja: false, resuelto: false, pidioCambios: false }].concat(extra.map((t, i) => ({ id: 'x' + pid + i, de: 'cliente', autor: 'Ana', hora: '2026-11-03T10:00:00Z', texto: t, diapositiva: null, vieja: false, resuelto: false, pidioCambios: false }))) });
  const fxTexto = () => W.document.getElementById('movil').textContent;

  prueba('FX8', 'iPhone: «Del cliente» se relee al abrir cada publicación y al volver al mes, sin perder lo de antes ni releer al repintar (D-365)', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      let n = 0; const nuevos = [];
      M.web.conversacion = async () => { n++; return { porSlot: { r1: fxHilo('p1', 'hilo uno'), r2: fxHilo('p2', 'hilo dos', nuevos.slice()) } }; };
      M.web.leido = () => {};
      try {
        await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); await hasta(() => n >= 1, 4000, 'la primera lectura'); await espera(200);
        const n1 = n;
        await irMovil(`#pub/${key}/r2`, '#movil .hilo'); await hasta(() => n > n1, 4000, 'la relectura al abrir la publicación');
        nuevos.push('comentario nuevo'); const n2 = n;
        await irMovil(`#pub/${key}/r1`, '#movil .hilo'); await hasta(() => n > n2, 4000, 'la relectura al abrir otra');
        await irMovil(`#pub/${key}/r2`, '#movil .hilo');
        await hasta(() => /comentario nuevo/.test(fxTexto()), 4000, 'el comentario nuevo al volver a abrirla');
        const n3 = n;
        await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); await hasta(() => n > n3, 4000, 'la relectura al volver al mes');
        const n4 = n; await espera(600); igual(n, n4, 'relee al repintar la misma pantalla');
        // sin red al releer: lo de antes se queda y lo dice
        await irMovil(`#pub/${key}/r2`, '#movil .hilo'); await espera(300);
        M.web.conversacion = async () => { n++; throw new Error('sin red'); };
        await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); await espera(200);
        await irMovil(`#pub/${key}/r2`, '#movil .hilo');
        await hasta(() => /No se pudo releer/.test(fxTexto()), 4000, 'que lo diga');
        ok(/hilo dos/.test(fxTexto()) && W.document.querySelector('#movil [data-a="reconv"]'), 'se perdió lo de antes o no deja reintentar');
      } finally { await C.fin(); }
    });
  });

  prueba('FX9', 'iPhone: en una colab, al pasar al tablero del otro cliente nunca se ve ni se marca leído el hilo del primero, aunque la lectura tarde (D-365)', async () => {
    const keyA = await tableroMovil();
    const rb = await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(2, 'Carrusel')], past: [], force: true });
    ok(rb && rb.key, 'el mes del otro cliente'); const keyB = rb.key; await M.flush();
    await enMovilPagina(async () => {
      const C = await nubeCara(keyA), leidos = [];
      M.web.conversacion = async B => { if (B.client === CLIENTE2) { await espera(1200); return { porSlot: { r2: fxHilo('pid-de-b', 'hilo del segundo') } }; } return { porSlot: { r2: fxHilo('pid-de-a', 'hilo del primero') } }; };
      M.web.leido = pid => leidos.push(pid);
      try {
        await irMovil(`#pub/${keyA}/r2`, '#movil .hilo'); ok(/hilo del primero/.test(fxTexto()), 'no se ve el hilo del primero');
        await espera(1700); leidos.length = 0;   // su «leído», ya apuntado
        W.location.hash = `#pub/${keyB}/r2`;
        let visto = false; const t0 = Date.now();
        while (Date.now() - t0 < 900) { if (W.location.hash === `#pub/${keyB}/r2` && /hilo del primero/.test(fxTexto())) visto = true; await espera(30); }
        ok(!visto, 'se ve el hilo del primer cliente en la publicación del segundo');
        await hasta(() => /hilo del segundo/.test(fxTexto()), 5000, 'el hilo del segundo');
        await espera(1700);
        ok(!leidos.includes('pid-de-a'), 'se marcó leído el hilo del otro cliente: ' + json(leidos));
        ok(leidos.includes('pid-de-b'), 'no se marcó el suyo: ' + json(leidos));
      } finally { await C.fin(); }
    });
  });

  prueba('FX10', 'iPhone: con un tablero de un mes cada uno, las flechas de mes llevan al anterior y al siguiente desde el primer dibujo, aunque lo del cliente llegue a la vez; los vecinos vienen de la vista del núcleo (D-365)', async () => {
    const key = await tableroMovil();
    const base = (await M._in.idbAll('boards')).find(b => b.key === key);
    for (const m of ['2026-10', '2026-12']) await M._in.idbPut('boards', `${CLIENTE}-${m}`, { ...JSON.parse(JSON.stringify(base)), key: `${CLIENTE}-${m}`, month: m, slots: [] });
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      M.web.conversacion = async () => ({ porSlot: {} });   // llega enseguida, mientras la pantalla aún se está leyendo
      try {
        await irMovil('#clientes', '#movil .titulo');
        await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); await espera(500);
        const fl = () => [...W.document.querySelectorAll('#movil .mesnav .flechas button')].map(b => [b.disabled, b.dataset.ir || '']);
        igual(fl(), [[false, `mes/${CLIENTE}-2026-10/lista`], [false, `mes/${CLIENTE}-2026-12/lista`]], 'las flechas de noviembre');
        igual(M._in.movil.vista().vecinos, { ant: `${CLIENTE}-2026-10`, sig: `${CLIENTE}-2026-12` }, 'la vista del núcleo no da los vecinos');
        W.document.querySelector('#movil .mesnav .flechas button:last-child').click();
        await hasta(() => W.location.hash === `#mes/${CLIENTE}-2026-12/lista` && /diciembre/i.test((W.document.querySelector('#movil .mesnav h1') || {}).textContent || ''), 6000, 'diciembre'); await espera(500);
        igual(fl(), [[false, `mes/${key}/lista`], [true, '']], 'las flechas de diciembre');
      } finally { await C.fin(); }
    });
  });

  // ---------- el portal con su código de verdad y un servidor falso en la propia prueba (ajustes de la 4.55, lote 1) ----------
  async function portalFalso({ w = 844, h = 390, tablas = {} }, fn) {
    const html = await (await fetch('../portal/index.html', { cache: 'no-store' })).text();
    const cuerpo = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
    const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;z-index:9999;background:#fff`;
    const x = Date.now();
    f.srcdoc = `<!doctype html><html lang="es"><meta charset="utf-8"><link rel="stylesheet" href="../portal/portal.css?fx=${x}"><link rel="stylesheet" href="../portal/feed-mov.css?fx=${x}"><body>${cuerpo}</body></html>`;
    const previas = Object.keys(localStorage).filter(k => k.startsWith('portal-'));
    await new Promise(r => { f.onload = r; document.body.append(f); });
    const V = f.contentWindow, d = V.document;
    V.PORTAL_CONFIG = { url: 'https://portal.invalid', publica: 'publica-de-prueba' };
    V.Supa = { crear: () => ({ usuario: () => ({ id: 'u-fx', email: 'ana@prueba.test' }), leer: async ruta => (tablas[ruta.split('?')[0]] || []).map(r => ({ ...r })), firmar: async (b, rs) => Object.fromEntries(rs.map(r => [r, 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="8" height="10"/>'])), insertar: async () => {}, alCambiar: () => {}, pedirCodigo: async () => {}, verificarCodigo: async () => {}, salir: async () => {} }) };
    try {
      for (const src of ['../portal/feed-mov.js', '../portal/portal.js']) await new Promise((res, rej) => { const sc = d.createElement('script'); sc.src = `${src}?fx=${x}`; sc.async = false; sc.onload = res; sc.onerror = () => rej(new Error('no carga ' + src)); d.body.append(sc); });
      await hasta(() => d.querySelector('.pv .cols'), 8000, 'el portal pintado');
      await espera(200);
      return await fn(V, d);
    } finally { f.remove(); Object.keys(localStorage).filter(k => k.startsWith('portal-') && !previas.includes(k)).forEach(k => localStorage.removeItem(k)); }
  }
  const fxDia = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const fxPortal = (o = {}) => {
    const mes = fxDia(0).slice(0, 7), img = n => ({ ruta: `c1/${n}.jpg`, mini: `c1/${n}-m.jpg`, an: 1080, al: 1350 });
    return {
      miembros: [{ cliente_id: 'c1', nombre: 'Ana', observa: !!o.observa, user_id: 'u-fx' }],   // su `user_id`: el ensayo mira la fila propia (D-658)
      clientes: [{ id: 'c1', nombre: 'Cliente de la prueba', handle: 'cliente.prueba', foto: null, cuota_cent: 10000, proxima_emision: null }],
      publicaciones: [{ cliente_id: 'c1', pid: 'p1', mes, orden: 1, tipo: 'carrusel', nombre: 'Carrusel 1.1', fecha: new Date(Date.now() + 5 * 864e5).toISOString(), sin_hora: false, caption: 'Un caption de prueba con texto suficiente para ocupar un par de líneas en la ficha.', imagenes: [img(1), img(2), img(3)], estado: 'por_aprobar', version: 'v1', visible: true, enviada: new Date().toISOString() }],
      pagos: o.pagos || []
    };
  };
  // cada cosa, dentro de la zona segura [izq, ancho − der], sin que el fondo deje de llegar a los lados
  function fxDentro(V, d, sel, izq = 59, der = 59) {
    const e = d.querySelector(sel); ok(e, 'falta ' + sel);
    const r = e.getBoundingClientRect(); ok(r.width > 0, sel + ' no se ve');
    ok(r.left >= izq - 0.5 && r.right <= V.innerWidth - der + 0.5, `${sel} se mete bajo la muesca: ${Math.round(r.left)}–${Math.round(r.right)} de ${V.innerWidth}`);
    return r;
  }
  const fxASangre = (V, d, sel) => { const r = d.querySelector(sel).getBoundingClientRect(); ok(r.left <= 0.5 && r.right >= V.innerWidth - 0.5, `${sel} no llega a los lados: ${Math.round(r.left)}–${Math.round(r.right)} de ${V.innerWidth}`); };

  prueba('FX11', 'Portal en el iPhone apaisado (D-366): la barra, la ficha (con «volver»), los diálogos, los avisos de abajo y las flechas del feed y del carrusel quedan dentro de la zona segura a izquierda y derecha, sin perder el fondo a sangre; los diálogos, con alto máximo y deslizables', async () => {
    const css = await (await fetch('../portal/portal.css', { cache: 'no-store' })).text();
    ok(/--sa-l:env\(safe-area-inset-left,0px\)/.test(css) && /--sa-r:env\(safe-area-inset-right,0px\)/.test(css), 'portal.css no toma la zona segura de los lados del iPhone');
    const zona = d => { d.documentElement.style.setProperty('--sa-l', '59px'); d.documentElement.style.setProperty('--sa-r', '59px'); };
    await portalFalso({ tablas: fxPortal({ observa: true }) }, async (V, d) => {
      zona(d); await espera(150);
      ok(!d.querySelector('.pv-obs'), 'la franja de «solo mirar» sigue: una cuenta así ensaya y se ve como el cliente (D-659)');
      fxDentro(V, d, '.pv-top'); fxDentro(V, d, '.pv-marca'); fxDentro(V, d, '.cols'); fxDentro(V, d, '.pie');
      for (const b of d.querySelectorAll('.fm-fl')) { const r = b.getBoundingClientRect(); if (r.width) ok(r.left >= 58.5 && r.right <= V.innerWidth - 58.5, 'una flecha de mes bajo la muesca'); }
    });
    await portalFalso({ tablas: fxPortal() }, async (V, d) => {
      zona(d); await espera(150);
      const cas = d.querySelector('.feed button'); ok(cas, 'sin casillas en el feed'); cas.click();
      await hasta(() => d.querySelector('.hoja .acc .btn'), 4000, 'la ficha');
      await espera(250);
      fxASangre(V, d, '.hoja'); fxASangre(V, d, '.hoja>.ig');
      fxDentro(V, d, '.hoja .bk'); fxDentro(V, d, '.hoja .car-b.sig'); fxDentro(V, d, '.hoja .ig-n'); fxDentro(V, d, '.hoja .dl-h h2'); fxDentro(V, d, '.hoja .cap'); fxDentro(V, d, '.hoja .escr textarea');
      for (const b of d.querySelectorAll('.hoja .acc .btn')) { const r = b.getBoundingClientRect(); ok(r.left >= 58.5 && r.right <= V.innerWidth - 58.5, 'un botón de la ficha bajo la muesca'); }
      const acc = d.querySelector('.hoja .acc').getBoundingClientRect(); ok(acc.left <= 0.5 && acc.right >= V.innerWidth - 0.5, 'la barra de aprobar no llega a los lados');
      // la flecha de atrás, visible al pasar de foto
      const sig = d.querySelector('.hoja .car-b.sig'); sig.click(); await espera(500); fxDentro(V, d, '.hoja .car-b.ant');
      // el diálogo «¿Qué cambiarías?», también con el teclado abierto: dentro y deslizable
      [...d.querySelectorAll('.hoja .acc .btn')].find(b => /Pedir cambios/.test(b.textContent)).click();
      await hasta(() => d.querySelector('.dlg textarea'), 3000, 'el diálogo');
      await espera(250);
      fxASangre(V, d, '.dlg'); fxDentro(V, d, '.dlg textarea'); fxASangre(V, d, '.dlg .fila'); fxDentro(V, d, '.dlg .fila .btn:first-child'); fxDentro(V, d, '.dlg .fila .btn:last-child');
      d.documentElement.style.setProperty('--kb', '200px'); await espera(150);
      const dlg = d.querySelector('.dlg'), r = dlg.getBoundingClientRect();
      ok(r.top >= -0.5 && r.bottom <= V.innerHeight - 200 + 0.5, `con el teclado el diálogo se sale: ${Math.round(r.top)}–${Math.round(r.bottom)} de ${V.innerHeight - 200}`);
      ok(/auto|scroll/.test(V.getComputedStyle(dlg).overflowY) && dlg.scrollHeight > dlg.clientHeight, 'el diálogo no se desliza cuando no cabe');
      dlg.scrollTop = dlg.scrollHeight; const env = [...dlg.querySelectorAll('.btn')].pop().getBoundingClientRect(); ok(env.bottom <= r.bottom + 1, 'no se puede llegar a «Enviar»');
      // un aviso de abajo, largo
      const t = d.createElement('div'); t.className = 'toast'; t.textContent = 'Un aviso bastante largo que no cabe en una sola línea en un teléfono y se parte en dos o tres líneas para leerlo entero sin problema'; d.body.append(t); await espera(300);
      fxDentro(V, d, '.toast');
    });
  });

  prueba('FX12', 'El portal enseña una factura pendiente que solo tiene fecha de vencimiento, como la «Vista cliente» (D-368): cuenta en «Pendiente de pago», sale «venció el…» (en rojo) o «vence el…»; sin emisión ni vencimiento, o con la emisión más adelante, no sale', async () => {
    const f = (id, o) => ({ id, cliente_id: 'c1', periodo: '2026-0' + id.slice(1), concepto: null, importe_cent: 10000, factura: 'F-' + id.slice(1), emitida: null, vence: null, cobrada: null, pdf: null, ...o });
    const pagos = [f('f1', { vence: fxDia(-3) }), f('f2', { vence: fxDia(20) }), f('f3', {}), f('f4', { emitida: fxDia(30), vence: fxDia(45) })];
    await portalFalso({ w: 1200, h: 900, tablas: fxPortal({ pagos }) }, async (V, d) => {
      await hasta(() => d.querySelector('[data-p="pagos"]'), 4000, '«Tus pagos»');
      const sec = d.querySelector('[data-p="pagos"]'), filas = [...sec.querySelectorAll('.fac')].map(b => b.textContent);
      igual(filas.length, 2, 'las facturas que salen: ' + json(filas));
      ok(filas[0].includes('F-1') && /venció el/.test(filas[0]) && filas[1].includes('F-2') && /vence el/.test(filas[1]), 'lo que dicen: ' + json(filas));
      ok(sec.querySelectorAll('.fac .est.ven').length === 1 && sec.querySelectorAll('.fac .est.pen').length === 1 && !sec.querySelector('.fac .est.sin'), 'sus marcas');
      ok(/Pendiente de pago\s*200\s€/.test(sec.querySelector('.pend-pago').textContent.replace(/ /g, ' ')) && /1 vencida/.test(sec.textContent), 'el total pendiente: ' + sec.textContent);
      ok(!/F-3|F-4/.test(sec.textContent), 'sale una factura que aún no se debe');
    });
  });

  prueba('FX13', 'La tarjeta de un esporádico pinta su próxima reunión con el icono de reunión, y una sesión con el de sesión (D-368)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const P = M.personal._p, now = new Date(M._in.ahora()).toISOString(), hoyP = M._in.hoy();
      const e = { id: 'esfx13a', tipo: 'esporadico', txt: 'Con reunión', creada: now, at: now }, e2 = { id: 'esfx13b', tipo: 'esporadico', txt: 'Con sesión', creada: now, at: now };
      await P.hacer([{ id: e.id, despues: e }, { id: e2.id, despues: e2 }]);
      await M.sesiones._test.crear({ txt: 'Reunión suya', clase: 'reunion', fecha: hoyP, hora: '11:00', cliente: e.id, visible: false });
      await M.sesiones._test.crear({ txt: 'Sesión suya', clase: 'foto', fecha: hoyP, hora: '12:00', cliente: e2.id });
      await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false } }); await M.personal.render();
      q('[data-pp="cvista"][data-v="esporadicos"]').click(); await espera(80);
      const ico = id => { const x = q(`[data-pp="esp"][data-id="${id}"] .tj-s svg`); return x ? x.innerHTML : ''; };
      ok(/M16 21v-2a4 4 0 0 0-4-4H6/.test(ico(e.id)), 'una reunión no lleva el icono de reunión: ' + ico(e.id));
      ok(ico(e2.id) && !/M16 21v-2a4 4 0 0 0-4-4H6/.test(ico(e2.id)), 'una sesión no lleva su icono: ' + ico(e2.id));
    } finally { await sinTareas(); paginaCerrada(); }
  });

  prueba('FX14', '«Editar cliente» → «Datos» de un cliente de solo contenido no pide «Inicio de ciclo», y guardar no le cambia el que tenía; el de redes sigue pidiéndolo (D-368)', async () => {
    await tableroContenido();
    try {
      await M.updateClient(CLIENTE, { cycleDay: 15 });
      await M._in.cob.dlgCliente(CLIENTE, 'datos');
      const f = await hasta(() => q('.detail [data-form="editclient"]'), 3000, '«Editar cliente»');
      ok(!f.querySelector('#ec-cycle') && !/Inicio de ciclo/.test(f.textContent), 'pide «Inicio de ciclo» a un cliente de solo contenido');
      ok(f.querySelector('#ec-entregas'), 'sin «Entregas antes del día»');
      f.querySelector('#ec-name').value = NOMBRE; f.requestSubmit();
      await hasta(() => !q('.detail:not([hidden]) [data-form="editclient"]'), 4000, 'que guarde');
      igual((M._in.CL.find(c => c.id === CLIENTE) || {}).cycleDay, 15, 'guardar le cambió el inicio de ciclo');
      await M.updateClient(CLIENTE, { servicio: 'redes' }); await M.open(`${CLIENTE}-${MES}`); await espera(150);
      await M._in.cob.dlgCliente(CLIENTE, 'datos');
      const f2 = await hasta(() => q('.detail [data-form="editclient"]'), 3000, '«Editar cliente» de redes');
      ok(f2.querySelector('#ec-cycle'), 'el de redes ya no pide «Inicio de ciclo»');
    } finally {
      M._in.closeDetail();
      await M.updateClient(CLIENTE, { cycleDay: 1, servicio: 'redes' }).catch(() => {});
      await M._test.vaciarTodo(); await sinTareas(); await tablero([pub(1)]);
    }
  });

  prueba('FX15', 'Restos de Notion fuera (D-367): MESA.calendario ya no tiene «cambios» (la ventana de «cambiadas»); ni la carga que quitaría publicaciones ni el porqué mal escrito nombran Notion; las llamadas de Notion siguen diciendo que está apagado (D-361)', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r2', [await foto('fx15.jpg')]);   // con una foto, quitarla se rechaza (D-360)
    ok(M.calendario && !('cambios' in M.calendario), 'MESA.calendario.cambios sigue');
    let err = '';
    try { const r = await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1)], past: [] }); err = (r && r.error) || ''; } catch (e) { err = e.message; }
    ok(/quitaría una publicación/.test(err) && !/Notion/.test(err), 'el mensaje de la carga que quitaría: ' + json(err));
    const i = await M.informe.cargar(CLIENTE, '2026-11', { porque: { partes: [{ t: 'Test de horario', x: 'A las 13:00.' }] } });
    ok(/etiqueta de trabajo.*«Horario»/.test(json(i)) && !/Notion/.test(json(i)), 'el error del porqué: ' + json(i));
    ok(/Notion está apagado/.test(json(await M.startUpload({}))), 'startUpload ya no dice que está apagado');
    ok(!/Notion/.test(q('.appbar').textContent + q('.bar').textContent + q('.side > .cal').textContent), 'la pantalla nombra Notion');
  });

  // ---------- arreglos de la revisión en frío del lote 1 (D-364, D-365, D-366) ----------
  const fxSinAvisos = () => qa('.toasts > *').forEach(t => t.remove());
  const fxBajar = () => qa('.detail[data-dlg="copia"] [data-cp="bajar"]');
  // el portal, con «¿Qué cambiarías?» abierto sobre el carrusel (el caso más alto: con «Sobre la diapositiva»)
  async function fxPedir(V, d) {
    d.querySelector('.feed button').click();
    await hasta(() => d.querySelector('.hoja .acc .btn'), 4000, 'la ficha'); await espera(250);
    [...d.querySelectorAll('.hoja .acc .btn')].find(b => /Pedir cambios/.test(b.textContent)).click();
    await hasta(() => d.querySelector('.dlg textarea'), 3000, 'el diálogo');
    const ta = d.querySelector('.dlg textarea'); ta.value = 'La foto, un poco más clara'; ta.dispatchEvent(new V.Event('input', { bubbles: true })); await espera(200);
    return d.querySelector('.dlg');
  }

  prueba('FX16', 'Portal con el teclado abierto en un iPhone tumbado (D-366): al pedir cambios, «Cancelar» y «Enviar» se ven y se pulsan sin deslizar, y lo que se escribe queda a la vista encima de ellos; de pie, como estaban', async () => {
    for (const c of [{ w: 844, h: 390, kb: 160 }, { w: 667, h: 375, kb: 170 }]) {
      await portalFalso({ w: c.w, h: c.h, tablas: fxPortal() }, async (V, d) => {
        d.documentElement.style.setProperty('--sa-l', '47px'); d.documentElement.style.setProperty('--sa-r', '47px');
        const dlg = await fxPedir(V, d);
        // el teclado, como lo cuenta el iPhone: encoge lo que se ve y avisa
        Object.defineProperty(V.visualViewport, 'height', { configurable: true, get: () => V.innerHeight - c.kb });
        V.visualViewport.dispatchEvent(new V.Event('resize')); await espera(350);
        igual(d.documentElement.style.getPropertyValue('--kb'), c.kb + 'px', 'el alto del teclado');
        const r = dlg.getBoundingClientRect(), tope = V.innerHeight - c.kb, fila = dlg.querySelector('.fila').getBoundingClientRect(), donde = `${c.w}×${c.h}`;
        for (const b of dlg.querySelectorAll('.fila .btn')) {
          const x = b.getBoundingClientRect();
          ok(x.top >= r.top - .5 && x.bottom <= Math.min(r.bottom, tope) + .5, `${donde}: «${b.textContent}» fuera de la vista: ${Math.round(x.top)}–${Math.round(x.bottom)}, el diálogo ${Math.round(r.top)}–${Math.round(r.bottom)}`);
          const en = d.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); ok(en === b || b.contains(en), `${donde}: «${b.textContent}» tapado por ${en && en.className}`);
        }
        const ta = dlg.querySelector('textarea').getBoundingClientRect(), visto = Math.min(ta.bottom, fila.top) - Math.max(ta.top, r.top);
        ok(visto >= 48, `${donde}: del campo se ven ${Math.round(visto)} px sobre los botones`);
        fxDentro(V, d, '.dlg textarea', 47, 47);
        const f2 = dlg.querySelector('.fila').getBoundingClientRect(); ok(f2.left <= .5 && f2.right >= V.innerWidth - .5, `${donde}: el fondo de los botones no llega a los lados`);
      });
    }
    // con el teclado ya abierto (se venía escribiendo en la ficha): el campo, a la vista desde que sale
    await portalFalso({ w: 844, h: 390, tablas: fxPortal() }, async (V, d) => {
      d.documentElement.style.setProperty('--kb', '160px');
      const dlg = await fxPedir(V, d), r = dlg.getBoundingClientRect(), fila = dlg.querySelector('.fila').getBoundingClientRect(), ta = dlg.querySelector('textarea').getBoundingClientRect();
      const visto = Math.min(ta.bottom, fila.top) - Math.max(ta.top, r.top); ok(visto >= 48, `con el teclado ya abierto, del campo se ven ${Math.round(visto)} px`);
    });
    await portalFalso({ w: 390, h: 844, tablas: fxPortal() }, async (V, d) => {
      const dlg = await fxPedir(V, d), r = dlg.getBoundingClientRect();
      const env = [...dlg.querySelectorAll('.fila .btn')].pop().getBoundingClientRect(), ta = dlg.querySelector('textarea').getBoundingClientRect();
      igual([Math.round(r.bottom - env.bottom), Math.round(env.top - ta.bottom)], [24, 12], 'de pie, los márgenes de abajo cambiaron');
      ok(dlg.querySelector('.fila').getBoundingClientRect().top - ta.bottom >= 2.5, 'la fila de botones tapa el aro de foco del campo');
    });
  });

  prueba('FX17', '«Exportar» (D-364): cerrar a medias (×, Esc o fuera) lo dice como «Cancelar»; «Cancelar» no se mueve, devuelve el foco al símbolo y el segundo clic de un doble clic no cae debajo; el diálogo tiene nombre y «Lanzada» se oye', async () => {
    await cpSembrar();
    const L = fxLento(150);
    try {
      // 1. cerrado mientras lee
      fxSinAvisos(); const p0 = M.copia.exportar(); M._in.closeDetail(); await p0; await espera(80);
      ok(/Exportación cancelada: no se ha descargado nada/.test(fxToasts()), 'cerrado mientras leía, no lo dice: ' + fxToasts());
      // 2. cerrado a medias: no «ha quedado 1 archivo»
      fxSinAvisos(); const p1 = M.copia.exportar(); await hasta(() => /Preparando/.test(fxEstado()), 8000, 'que prepare'); M._in.closeDetail(); await p1; await espera(80);
      ok(/Exportación cancelada/.test(fxToasts()) && !/sin descargar/.test(fxToasts()), 'cerrado a medias: ' + fxToasts());
      // 3. «Cancelar», quieto desde el primer dibujo, con las filas y con el pie
      M.copia._test.parteMax(60000);
      const p2 = M.copia.exportar(), can = () => q('.detail[data-dlg="copia"] [data-cp="cancelar"]'), arriba = () => Math.round(can().getBoundingClientRect().top);
      const t0 = arriba();
      igual(q('.detail .card').getAttribute('aria-labelledby'), (q('.detail .card h3') || {}).id || 'sin id', 'el diálogo sin nombre');
      await hasta(() => fxBajar().length > 3, 8000, 'las filas'); const t1 = arriba();
      await hasta(() => fxBajar()[0] && !fxBajar()[0].disabled && /Preparando/.test(fxEstado()), 20000, 'una lista con otras preparándose');
      await conDescarga(async cap => { fxBajar()[0].click(); await hasta(() => cap(), 3000, 'la descarga'); });
      ok(/^Lanzada: /.test(fxBajar()[0].getAttribute('aria-label')), 'el nombre del botón no dice «Lanzada»: ' + fxBajar()[0].getAttribute('aria-label'));
      ok(q('.detail .cp-pie').textContent.length > 0, 'sin el pie'); const t2 = arriba();
      igual([t1, t2], [t0, t0], '«Cancelar» cambia de sitio');
      fxSinAvisos(); can().click(); await p2; await espera(80);
      ok(/Comprueba en el SSD lo que ya habías lanzado/.test(fxToasts()), 'el aviso al cancelar con algo lanzado: ' + fxToasts());
      ok(W.document.activeElement && W.document.activeElement.matches('.appbar .brand'), 'el foco se pierde: ' + (W.document.activeElement || {}).tagName);
      const frenado2 = tipo => { const ev = new W.MouseEvent(tipo, { bubbles: true, cancelable: true, detail: 2 }); q('.appbar').dispatchEvent(ev); return ev.defaultPrevented; };
      ok(frenado2('mousedown') && frenado2('click'), 'el segundo clic del doble clic cae en lo de debajo (o se lleva el foco)');
      await espera(750); ok(!frenado2('mousedown') && !frenado2('click'), 'un rato después, los dobles clics siguen sin pasar');
    } finally { L.vuelve(); await cpFin(); }
  });

  prueba('FX18', '«Exportar» al acabar (D-364): si hay algo que revisar, la línea de arriba lo dice; con un solo hueco, en singular; si no sale ningún archivo no dice «Listo»; un cliente que falla tiene una sola fila', async () => {
    await cpSembrar();
    const rev = M.revisar, huecos = M._in.huecosVacios;
    try {
      const b = await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-10', slots: [{ ...pub(1), id: 'x1' }], past: [], force: true }); ok(b && b.key, 'otro mes'); await M.flush();
      await M.open(`${CLIENTE}-${MES}`); await espera(150);
      M.revisar = async () => ({ key: M._in.S.key, puntos: [] }); M._in.huecosVacios = s => (s.id === 'x1' ? [1] : []);
      await M.copia.exportar();
      igual(fxEstado(), 'Listo: descarga cada archivo. Revisa lo de abajo.', 'la línea de estado');
      ok(/Rellénalo en el editor antes de subir o programar esa publicación\./.test(q('.detail .cp-rev').textContent), 'un solo hueco, en plural: ' + q('.detail .cp-rev').textContent);
      M._in.closeDetail(); await espera(80); M.revisar = rev; M._in.huecosVacios = huecos;
      M.copia._test.parteMax(60000);
      const sub = W.crypto.subtle, dig = sub.digest;
      sub.digest = function (al, x) { return ArrayBuffer.isView(x) ? Promise.reject(new W.DOMException('a propósito', 'OperationError')) : dig.call(sub, al, x); };
      try {
        const porCliente = () => { const m = {}; qa('.detail[data-dlg="copia"] .cp-f').forEach(li => { m[li.dataset.a] = (m[li.dataset.a] || 0) + 1; }); return m; };
        let alPrincipio = 0; const det = q('.detail'), mo = new W.MutationObserver(() => { alPrincipio = Math.max(alPrincipio, ...Object.values(porCliente())); });
        mo.observe(det, { childList: true, subtree: true });
        await M.copia.exportar(); mo.disconnect();
        ok(alPrincipio > 1, 'la prueba no vale: ningún cliente iba a tener varias filas');
        igual(fxEstado(), 'No se ha podido preparar ningún archivo: pulsa «Reintentar».', 'con todo mal');
        ok(Object.values(porCliente()).length >= 2 && Object.values(porCliente()).every(n => n === 1), 'un cliente que falla repite filas: ' + json(porCliente()));
        // al reintentar, su fila sigue siendo una mientras prepara
        sub.digest = function (al, x) { return ArrayBuffer.isView(x) ? new Promise((r, rej) => setTimeout(() => rej(new W.DOMException('a propósito', 'OperationError')), 500)) : dig.call(sub, al, x); };
        fxBajar()[0].click(); await espera(150);
        ok(/Preparando/.test((q('.detail .cp-f .cp-s') || {}).textContent || ''), 'no está reintentando: ' + (q('.detail .cp-f .cp-s') || {}).textContent);
        ok(Object.values(porCliente()).every(n => n === 1), 'al reintentar salen más filas y las de abajo se mueven: ' + json(porCliente()));
        await hasta(() => /No se pudo preparar/.test((q('.detail .cp-f .cp-s') || {}).textContent || ''), 8000, 'que vuelva a fallar');
      } finally { sub.digest = dig; }
    } finally { M.revisar = rev; M._in.huecosVacios = huecos; await cpFin(); }
  });

  prueba('FX19', 'Importar (D-364): pedir otra copia con una en marcha lo dice; «Importar la mesa» tiene nombre para el lector de pantalla', async () => {
    await cpSembrar();
    try {
      const ar = await cpExportar();
      const p1 = M.importData(cpArchivos(ar));
      await hasta(() => q('.detail:not([hidden])[data-dlg="xfer-confirm"]'), 10000, 'la confirmación');
      fxSinAvisos(); const r2 = await M.importData(cpArchivos(ar), { confirm: false }); await espera(80);
      ok(r2 && r2.error && /ya se está importando/.test(fxToasts()), 'la segunda no dice nada: ' + json(r2) + ' · ' + fxToasts());
      M._in.closeDetail(); await p1;
      const j = await M.exportAll({ returnBlob: true });
      const det = q('.detail'); let nombre = null;
      const mo = new W.MutationObserver(() => { const c = det.dataset.dlg === 'xfer-read' && det.querySelector('.card'); if (c && nombre === null) nombre = (W.document.getElementById(c.getAttribute('aria-labelledby')) || {}).textContent || ''; });
      mo.observe(det, { childList: true, subtree: true, attributes: true });
      const p3 = M.importData(new W.File([j], 'copia.json', { type: 'application/json' }));
      await hasta(() => q('.detail:not([hidden])[data-dlg="xfer-confirm"]'), 8000, 'la confirmación del .json'); mo.disconnect();
      igual(nombre, 'Importar la mesa', '«Importar la mesa» sin nombre');
      M._in.closeDetail(); await p3;
    } finally { await cpFin(); }
  });

  prueba('FX20', 'iPhone (D-365): «Reintentar» que vuelve a fallar lo dice, y el aviso rojo no queda pegado a la conversación', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key); let falla = false;
      M.web.conversacion = async () => { if (falla) throw new TypeError('Failed to fetch'); return { porSlot: { r2: fxHilo('pid-fx20', 'un comentario') } }; };
      M.web.leido = () => {};
      try {
        await irMovil(`#pub/${key}/r2`, '#movil .hilo');
        falla = true; await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); await irMovil(`#pub/${key}/r2`, '#movil [data-a="reconv"]');
        const av = W.document.querySelector('#movil .resp-err.antes'), hilo = W.document.querySelector('#movil .hilo');
        ok(av && hilo && hilo.getBoundingClientRect().top - av.getBoundingClientRect().bottom >= 8, 'el aviso, pegado a la conversación');
        await espera(600); sinAviso();
        clicCara('#movil [data-a="reconv"]');
        await hasta(() => /No se pudo releer\./.test(avisoCara()), 4000, 'el aviso del reintento');
        // dos toques seguidos: la primera lectura falla pero ya es vieja; la segunda va bien
        sinAviso(); let veces = 0, acaban = 0;
        M.web.conversacion = async () => { const n = ++veces; await espera(n === 1 ? 200 : 600); acaban++; if (n === 1) throw new TypeError('Failed to fetch'); return { porSlot: { r2: fxHilo('pid-fx20', 'un comentario') } }; };
        const re = W.document.querySelector('#movil [data-a="reconv"]'); re.click(); re.click();
        await hasta(() => acaban === 2, 4000, 'que acaben las dos lecturas'); await espera(500);
        igual(veces, 2, 'las dos lecturas');
        ok(!/No se pudo releer/.test(avisoCara()) && !W.document.querySelector('#movil [data-a="reconv"]'), 'dice que no se pudo releer cuando la última fue bien: ' + avisoCara());
      } finally { await C.fin(); }
    });
  });

  prueba('FX21', 'iPhone, en una colab (D-365): contestar y pasar al otro cliente mientras se envía no borra el borrador del otro; y una lectura vieja que llega tarde no quita «Del cliente» de la publicación que se ve', async () => {
    const keyA = await tableroMovil();
    const rb = await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(2, 'Carrusel')], past: [], force: true });
    ok(rb && rb.key, 'el mes del otro cliente'); const keyB = rb.key; await M.flush();
    await enMovilPagina(async () => {
      const C = await nubeCara(keyA), enviados = []; let lentoA = false, lentas = 0, lentasFin = 0;
      const claves = ['mesa-movil-resp:pid-fx-a', 'mesa-movil-resp:pid-fx-b'];
      M.web.leido = () => {};
      M.web.conversacion = async B => { const deB = B.client === CLIENTE2; if (!deB && lentoA) { lentas++; await espera(1500); lentasFin++; } return { porSlot: { r2: { ...fxHilo(deB ? 'pid-fx-b' : 'pid-fx-a', deB ? 'hilo del segundo' : 'hilo del primero'), puedeEscribir: true } } }; };
      M.web.contestar = async (B, slot, t) => { await espera(1200); enviados.push([B.client, t]); return { ok: true }; };
      const escribe = t => { const x = W.document.querySelector('#movil [data-resp]'); ok(x, 'sin el campo de contestar'); x.value = t; x.dispatchEvent(new W.Event('input', { bubbles: true })); };
      try {
        claves.forEach(k => W.localStorage.removeItem(k));
        await irMovil(`#pub/${keyB}/r2`, '#movil [data-resp]'); escribe('borrador para el segundo');
        igual(W.localStorage.getItem(claves[1]), 'borrador para el segundo', 'el borrador no se guarda');
        await irMovil(`#pub/${keyA}/r2`, '#movil [data-resp]'); await hasta(() => /hilo del primero/.test(fxTexto()), 4000, 'su hilo'); escribe('respuesta para el primero');
        await hasta(() => !W.document.querySelector('#movil [data-a="contestar"]').disabled, 3000, '«Enviar»'); clicCara('#movil [data-a="contestar"]');
        W.location.hash = `#pub/${keyB}/r2`;
        await hasta(() => enviados.length === 1, 5000, 'el envío'); await espera(600);
        igual([W.localStorage.getItem(claves[1]), W.localStorage.getItem(claves[0])], ['borrador para el segundo', null], 'los borradores tras enviar');
        // la lectura del primero, lenta, llega cuando ya se ve la publicación del segundo
        lentoA = true; W.location.hash = `#pub/${keyA}/r2`; await espera(250); W.location.hash = `#pub/${keyB}/r2`;
        await hasta(() => lentas >= 1 && lentasFin === lentas, 4000, 'que acabe la lectura lenta'); await espera(500); M.movil.pintar(); await espera(150);
        ok(lentas >= 1, 'la prueba no vale: la lectura lenta no llegó a empezar');
        ok(/hilo del segundo/.test(fxTexto()) && !/hilo del primero/.test(fxTexto()), 'tras llegar la lectura vieja, «Del cliente» no es el de esta publicación');
      } finally { claves.forEach(k => W.localStorage.removeItem(k)); await C.fin(); }
    });
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
