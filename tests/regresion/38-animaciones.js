'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js

  // ---- animaciones (D-1102 a D-1114) ---- lo que se mueve al cambiar algo. Lo que se prueba: que la Mesa no espera a ningún movimiento (lo que
  // hay, está en el acto), cuál se pide y cuánto dura, que con el teclado no se mueve, y que no deja nada detrás.
  const MV = fn => async () => { mvSe = true; mvQuieta(); try { await fn(); } finally { mvSe = false; mvQuieta(); } };   // en el resto de la batería, apagado
  const mvRaton = () => D.documentElement.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
  const mvTecla = () => D.documentElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  // lo que se pide mover desde aquí: la clase de cada cosa, qué cambia y en cuánto. Se apunta al pedirlo: con el Mac cargado, mirar después llegaba tarde
  async function mvOye(fn) {
    const P = W.Element.prototype, a0 = P.animate, l = [];
    P.animate = function (k, o) { const c = typeof this.className === 'string' ? this.className : ''; l.push({ c: '.' + (c || this.localName).split(' ').join('.') + (o.pseudoElement || ''), k: [...new Set(k.flatMap(x => Object.keys(x)))].filter(x => !/^(offset|easing)$/.test(x)).sort().join('+'), ms: o.duration, de: k[0], el: this }); return a0.apply(this, arguments); };
    try { await fn(l); } finally { P.animate = a0; }
    return l;
  }
  const mvDe = (l, re) => l.filter(x => re.test(x.c)).map(x => x.k + ' ' + x.ms);

  prueba('JT423', 'La ventana de una publicación entra y sale en 0,2 s y nadie la espera: la de verdad está abierta o cerrada en el acto, y la que se va es una copia que no se pulsa ni se lee (D-1103)', MV(async () => {
    await tablero([pub(1), pub(2)]); await poner('r1', [await foto('jt423.jpg')]); mvRaton();
    let l = await mvOye(async () => { M._in.openDetail('r1'); ok(!q('.detail').hidden && q('.detail').dataset.slot === 'r1', 'no está abierta en el acto'); });
    igual([mvDe(l, /^\.detail/), mvDe(l, /^\.card/)], [['opacity 200'], ['transform 200']], 'lo que entra');
    l = await mvOye(async () => { M._in.openDetail('r1'); }); igual(mvDe(l, /^\.(detail|card)/), [], 'dibujarla otra vez la hace entrar');
    l = await mvOye(async () => {
      q('.detail .x').click(); const v = qa('.detail.va'); ok(q('.detail').hidden && !dialogo(), 'no está cerrada en el acto');
      igual([v.length, v[0].hidden, v[0].inert, v[0].getAttribute('aria-hidden'), W.getComputedStyle(v[0]).pointerEvents], [1, true, true, 'true', 'none'], 'la copia que se va');
    });
    igual([mvDe(l, /\.va/), mvDe(l, /^\.card/)], [['opacity 200'], ['transform 200']], 'lo que sale');
    M._in.openDetail('r2'); M._in.closeDetail(); M._in.openDetail('r1'); ok(qa('.detail.va').length <= 1 && q('.detail').dataset.slot === 'r1', 'abrir y cerrar deprisa amontona copias');
    M._in.closeDetail(); await hasta(() => !q('.detail.va'), 3000, 'que la copia se quite'); igual(qa('#mesa > .detail').length, 1, 'queda más de una ventana');
    M._in.showDialog('jt423', '<h3>Larga</h3><div style="height:3000px"></div>'); q('.detail .card').scrollTop = 400; M._in.closeDetail(); igual(q('.detail.va .card').scrollTop, 400, 'una ventana bajada salta arriba mientras se va'); await hasta(() => !q('.detail.va'), 3000, 'que se quite');
  }));

  prueba('JT424', 'Al soltar una foto en otra casilla, las dos vuelan a su sitio en 0,26 s desde donde estaban y no dejan nada detrás; soltada donde no cambia nada, tampoco (D-1104)', MV(async () => {
    await tablero([pub(1), pub(2), pub(3)]); await poner('r1', [await foto('jt424a.jpg', 1200, 1500, '#7a4a3c')]); await poner('r2', [await foto('jt424b.jpg', 1200, 1500, '#3c6a7a')]); await hasta(() => celda('r1').querySelector('img[src]') && celda('r2').querySelector('img[src]'), 4000, 'las miniaturas');
    celda('r1').scrollIntoView({ block: 'center' }); await espera(300); const f1 = slot('r1').photos[0], f2 = slot('r2').photos[0], m = id => { const r = celda(id).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const pe = (t, el, [x, y]) => el.dispatchEvent(new W.PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'mouse', button: t === 'pointermove' ? -1 : 0, buttons: t === 'pointerup' ? 0 : 1, clientX: x, clientY: y }));
    const lleva = async (de, [x, y]) => { const a = m(de); pe('pointerdown', celda(de), a); pe('pointermove', celda(de), [a[0] + 12, a[1] + 8]); pe('pointermove', D.elementFromPoint(x, y), [x, y]); await hasta(() => q('.pdghost'), 3000, 'la foto cogida'); await espera(60); pe('pointerup', D.elementFromPoint(x, y), [x, y]); };
    const l = await mvOye(async () => { await lleva('r1', m('r2')); await hasta(() => slot('r2').photos[0] === f1 && slot('r1').photos[0] === f2, 4000, 'el cambio'); await hasta(() => !q('.pdghost') && !q('.pdvuelo') && !q('.llega'), 3000, 'que no quede nada en el aire'); });
    igual(mvDe(l, /^\.pdvuelo/), ['transform 260', 'transform 260'], 'los dos vuelos');
    const n = await mvOye(async () => { const r = q('.mescab').getBoundingClientRect(); await lleva('r1', [r.left + 4, r.top + 4]); await hasta(() => !q('.pdghost') && !q('.pdvuelo') && !q('.llega'), 3000, 'la foto soltada fuera'); }); igual([mvDe(n, /^\.pdvuelo/), slot('r1').photos[0]], [[], f2], 'soltada fuera');
  }));

  prueba('JT425', 'Los avisos: el nuevo sube en 0,2 s, los que ya estaban se apartan, el que se va se desvanece en 0,12 s como copia, y la cuenta de los que hay no espera a nada (D-1105)', MV(async () => {
    await tablero([pub(1)]); M._in.clearToasts(); mvRaton();
    let l = await mvOye(async () => { M._in.toast('Uno jt425', { ms: 9000 }); M._in.toast('Dos jt425', { ms: 9000, action: 'Deshacer', onAction() {} }); igual(qa('.toasts .toast').map(t => t.textContent.slice(0, 3)), ['Uno', 'Dos'], 'los dos'); });
    ok(mvDe(l, /^\.toast(\.|$)/).filter(x => x === 'opacity+transform 200').length === 2 && mvDe(l, /^\.toast(\.|$)/).includes('transform 200'), 'lo que entra y lo que se aparta: ' + json(mvDe(l, /./)));
    l = await mvOye(async () => { qa('.toasts .toast')[1].querySelector('button').click(); igual(qa('.toasts .toast').map(t => t.textContent), ['Uno jt425'], 'el que queda'); });
    igual(mvDe(l, /^\.toast-va/), ['opacity+transform 120'], 'el que se va'); M._in.clearToasts(); igual(qa('.toasts .toast').length, 0, 'se quitan todos en el acto'); await hasta(() => !q('.toast-va'), 3000, 'que no queden copias');
  }));

  prueba('JT426', 'Un carrusel pasa de foto deslizando un poco desde su lado (0,2 s), con la de antes debajo hasta que llega; con las flechas del teclado, al momento (D-1107)', MV(async () => {
    await tablero([pub(1, 'Carrusel')]); await poner('r1', [await foto('jt426a.jpg'), await foto('jt426b.jpg'), await foto('jt426c.jpg')]); M._in.openDetail('r1', 0); await hasta(() => q('.detail .big'), 3000, 'la foto grande'); mvRaton();
    let l = await mvOye(async () => { q('.detail [data-act="next"]').click(); }); igual(l.filter(x => /\.big/.test(x.c)).map(x => [x.k, x.ms, x.de.transform]), [['opacity+transform', 200, 'translateX(24px)']], 'la siguiente'); await hasta(() => !q('.detail .antes'), 3000, 'que se quite la de antes');
    l = await mvOye(async () => { q('.detail [data-act="prev"]').click(); }); igual(l.filter(x => /\.big/.test(x.c)).map(x => x.de.transform), ['translateX(-24px)'], 'la anterior'); await hasta(() => !q('.detail .antes'), 3000, 'que se quite la de antes');
    l = await mvOye(async () => { D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await espera(60); }); igual(mvDe(l, /\.big/), [], 'con la flecha se mueve'); M._in.closeDetail();
  }));

  prueba('JT427', '«Feed · Historias»: la pastilla se desliza a la elegida en 0,22 s con el ratón; con el teclado, al momento (D-1113)', MV(async () => {
    await tablero([pub(1)]); await hasta(() => qa('.hvsw button').length === 2, 4000, 'el selector'); mvRaton(); const otra = () => qa('.hvsw button').find(b => !b.classList.contains('on'));
    let l = await mvOye(async () => { otra().click(); ok(M.hs.activo(), 'no está en Historias'); }); igual(l.filter(x => /::before/.test(x.c)).map(x => [x.k, x.ms, x.de.left.startsWith('-')]), [['left+right', 220, true]], 'a Historias');
    mvTecla(); l = await mvOye(async () => { otra().click(); ok(!M.hs.activo(), 'no volvió al feed'); }); igual(mvDe(l, /::before/), [], 'con el teclado se mueve'); igual(W.getComputedStyle(q('.hvsw button.on'), '::before').position, 'absolute', 'la pastilla');
  }));

  prueba('JT428', 'Las flechas del calendario: el mes entra desde su lado en 0,2 s, también si es de otro tablero; un dibujo del mismo mes no mueve nada, ni el teclado (D-1108)', MV(async () => {
    await tablero([pub(1, 'Foto', 3, '2026-10')], { mes: '2026-10' }); await abrirMes([pub(2)], MES); const mes = () => q('.cal .cmes').textContent, a = mes(), va = n => q(`.cal [data-cal="${n}"]`); await hasta(() => va('prev') && !va('prev').disabled, 4000, 'la flecha'); mvRaton();
    let l = await mvOye(async () => { va('prev').click(); await hasta(() => mes() !== a, 6000, 'el mes anterior'); }); ok(l.some(x => /\.cgrid/.test(x.c) && x.ms === 200 && x.de.transform === 'translateX(-18px)'), 'no entra desde la izquierda: ' + json(mvDe(l, /./)));
    await hasta(() => !M._in.switching(), 6000, 'el otro tablero'); await espera(300); l = await mvOye(async () => { M.calendario.render(); }); igual(mvDe(l, /\.cgrid/), [], 'dibujarlo otra vez lo mueve');
    await hasta(() => va('next') && !va('next').disabled, 4000, 'la otra flecha'); mvTecla(); const b = mes(); l = await mvOye(async () => { va('next').click(); await hasta(() => mes() !== b, 6000, 'el mes siguiente'); await espera(100); }); igual(mvDe(l, /\.cgrid/), [], 'con el teclado se mueve');
  }));

  prueba('JT429', 'Las fotos que llegan a la bandeja aparecen una tras otra (0,2 s, 30 ms entre una y otra); las que ya estaban, quietas, y abrir el tablero no mueve ninguna (D-1109)', MV(async () => {
    await tablero([pub(1)]); mvRaton(); let l = await mvOye(async () => { await M.addFiles([await foto('jt429a.jpg')]); await M.addFiles([await foto('jt429b.jpg'), await foto('jt429c.jpg')]); await hasta(() => qa('.tray .titem').length === 3, 4000, 'las tres'); });
    igual([...new Set(l.filter(x => /\.titem/.test(x.c)).map(x => x.el.dataset.file))].length, 3, 'las que aparecen'); igual([...new Set(mvDe(l, /\.titem/))], ['opacity+transform 200'], 'cómo aparecen');
    await espera(300); l = await mvOye(async () => { M._in.renderTray(); }); igual(mvDe(l, /\.titem/), [], 'dibujarla otra vez las mueve');
    l = await mvOye(async () => { await M.open(`${CLIENTE}-${MES}`); await hasta(() => qa('.tray .titem').length === 3, 4000, 'el tablero otra vez'); }); igual(mvDe(l, /\.titem/), [], 'abrir el tablero las mueve');
  }));

  prueba('JT430', 'Un cobro nuevo abre su hueco (lo de debajo baja en 0,2 s), aparece y se queda encendido un momento, y el cursor sigue yendo a su concepto (D-1110)', MV(async () => {
    await tablero([pub(1)]); await M._test.cobBorrarTodo(); try {
      await coFicha(CLIENTE, 'cobros'); mvRaton(); let f = null;
      const l = await mvOye(async () => { (await hasta(() => qa('.co .co-pie button').pop(), 4000, '«+ Cobro»')).click(); (await hasta(() => qa('.pp-menu button').find(b => /Otro concepto/.test(b.textContent)), 4000, 'su menú')).click(); f = await hasta(() => q('.co tr.co-f'), 4000, 'la fila'); await hasta(() => D.activeElement && f.isConnected && q('.co tr.co-f').contains(D.activeElement), 4000, 'el cursor en su concepto'); await espera(60); });
      igual(mvDe(l, /\.co-f/), ['opacity 200', 'backgroundColor 1500'], 'la fila'); ok(mvDe(l, /\.co-pie/).includes('transform 200'), 'lo de debajo no baja: ' + json(mvDe(l, /./)));
    } finally { M._in.closeDetail(); await M._test.cobBorrarTodo(); }
  }));

  prueba('JT431', 'Las tarjetas del inicio: al cobrar ruedan solo los dígitos que cambian y la barra crece en 0,5 s; un dibujo a mitad no lo corta ni lo repite, y al acabar queda el texto de siempre; lo que cambia sin que él haga nada, al momento (D-1111)', MV(IM1_CON(async () => {
    await hfCli2(); await tablero([pub(1, 'Foto', 11)]); await im1Cobros(); await im1Abre(); await hasta(() => im1Circ(), 4000, 'la factura por cobrar'); const n = () => ptT('cob').querySelector('.pt-n'), b = () => ptT('cob').querySelector('.pt-b'), a = n().textContent; mvRaton();
    let l = await mvOye(async () => { im1Circ().click(); await hasta(() => n().textContent !== a, 6000, 'la cifra nueva'); await M.personal.render(); await im1Pon([{ id: 'tkjt431aaaaa', txt: 'Una JT431', fecha: '2026-11-10', cliente: CLIENTE }]); }); const c = n().textContent;
    ok(l.some(x => x.k === 'flexGrow' && x.ms === 500) && l.some(x => /\.pt-g::after/.test(x.c) && x.ms === 180) && l.some(x => x.c === '.span' && x.ms === 280), 'lo que se mueve: ' + json(l.map(x => [x.c, x.k, x.ms])));
    await hasta(() => !n().querySelector('.pt-g') && !b().querySelector('[data-va]'), 4000, 'que quede como siempre'); igual([n().innerHTML.replace('&nbsp;', ' '), b().querySelectorAll('.re').length <= 1], [c.replace(' ', ' '), true], 'al acabar'); const trozos = () => [...b().children].map(x => [x.className, x.style.flexGrow]), tz = trozos(); paginaCerrada(); await im1Abre(); igual(tz, trozos(), 'con otro dibujo a mitad, la barra pierde un trozo');
    await im1Pon([{ id: 'tkjt431aaaaa', txt: 'Una JT431', fecha: '2026-11-10', cliente: CLIENTE }]); await hasta(() => ptT('hoy').querySelector('.pt-n').textContent === '1', 4000, 'la de hoy'); await espera(2700);
    l = await mvOye(async () => { await im1Pon([{ id: 'tkjt431aaaaa', txt: 'Una JT431', fecha: '2026-11-10', cliente: CLIENTE, hecha: '2026-11-10T09:30:00.000Z' }]); await hasta(() => ptT('hoy').querySelector('.pt-n').textContent === 'Hecho', 4000, 'hecha desde otro aparato'); }); igual(l.filter(x => /pt-g|^\.ok$/.test(x.c)).length, 0, 'lo que llega solo se mueve');
  })));

  prueba('JT432', 'El envío a la web, en la ventana de los avisos: un botón que se llena con lo que de verdad ha subido, sigue por donde iba en cada dibujo y acaba en un tic; si falla, ni tic ni «Enviado» (D-1112)', MV(async () => {
    await tablero([pub(1), pub(2), pub(3)]); for (const k of [1, 2, 3]) await poner('r' + k, [await foto(`jt432${k}.jpg`, 1600, 1200)]);
    await conWeb(async sv => {
      wbSesion(); await hasta(() => M.web.estado().cambios > 0, 8000, 'los cambios por enviar'); mvRaton(); M.calendario.vencidas(); const pie = () => q('.detail[data-dlg="venc"]:not(.va) .avprog'), vio = []; sv.lento = 40;
      const mira = setInterval(() => { const p = pie(); if (p) vio.push(p.dataset.p + (p.classList.contains('ok') ? ' ok' : '')); }, 10); let r;
      const l = await mvOye(async () => { r = await M.web.enviar(); await hasta(() => pie() && pie().classList.contains('ok'), 4000, 'el tic'); }); clearInterval(mira); ok(!r.error, 'no se envió: ' + json(r));
      const v = vio.map(parseFloat); ok(v.length && v.every((x, i) => !i || x >= v[i - 1]) && v.some(x => x > 0 && x < 1), 'no se llena poco a poco: ' + json([...new Set(vio)])); ok(l.some(x => x.c === '.path' && x.ms === 260) && l.some(x => x.k === 'transform' && x.ms === 300 && x.c === '.i'), 'el relleno y el tic: ' + json(l.map(x => [x.c, x.k, x.ms]).slice(0, 20)));
      igual(pie().textContent, 'Enviado', 'al acabar'); await hasta(() => !pie(), 5000, 'que el tic se vaya'); M._in.closeDetail();
      M._test.setSlot('r1', { date: '2026-11-21T12:00:00' }); await hasta(() => M.web.estado().cambios > 0, 8000, 'otro cambio'); M.calendario.vencidas(); r = await M.web.enviar(); await hasta(() => pie() && pie().classList.contains('ok'), 1500, 'su tic', true); M._in.closeDetail(); ok(!r.error && M.web.avisos().fin, 'el segundo envío, sin su tic'); M._test.setSlot('r1', { date: '2026-11-22T12:00:00' }); await hasta(() => /data-web="enviar"/.test(M.web.avisos().cab), 1200, 'con algo nuevo por enviar, «Enviar» no espera al tic', true);
      await hasta(() => !M.web.avisos().fin, 4000, 'que el tic se vaya');
      M.calendario.vencidas(); const l2 = await mvOye(async () => { r = await M.web.enviar(); }); ok(!r.error && l2.some(x => x.c === '.i') && !l2.some(x => x.c === '.i' && /scaleX\(1\)/.test(x.de.transform)), 'cerrada a mitad del tic, el envío siguiente empieza lleno: ' + json(l2.filter(x => x.c === '.i').map(x => x.de))); M._in.closeDetail(); await hasta(() => !M.web.avisos().fin, 4000, 'que se vaya'); sv.fallar = true; r = await M.web.enviar(); ok(r.error, 'sin red dijo que se envió'); igual([/avprog/.test(M.web.avisos().cab), M.web.avisos().fin], [false, false], 'sin red, el tic'); sv.fallar = false;
    });
  }));

  prueba('JT433', 'El iPhone: abrir algo entra entero desde la derecha (0,38 s) y «‹» lo quita deprisa (0,2 s); con las pestañas, el gesto de volver o el teclado, al momento; la pantalla de verdad es la nueva en el acto y la que se va no se pulsa ni se queda (D-1106)', MV(async () => {
    await tableroMovil(); await enMovilPagina(async () => {
      const R = () => W.document.getElementById('movil'), sal = () => R().querySelectorAll('.mv-sal'), limpio = () => hasta(() => !sal().length && !/mv-(va|entra)/.test(R().className), 4000, 'que no quede nada de la de antes'), fila = '#contenido [data-ir^="mes/"]', atras = '#movil [data-a="atras"]';
      await irMensuales(fila); mvRaton(); let l = await mvOye(async () => { clicCara(fila); await hasta(() => W.document.querySelector(atras), 4000, 'la pantalla del mes'); igual([sal().length, sal()[0].inert, sal()[0].getAttribute('aria-hidden'), sal()[0].querySelectorAll('[id]').length], [1, true, 'true', 0], 'la que se va'); ok(!R().querySelector('.main').closest('.mv-sal') && !R().querySelector('.top').closest('.mv-sal'), 'lo primero que se encuentra es la pantalla que se va'); });
      ok(l.some(x => /\.main/.test(x.c) && x.ms === 380 && x.de.transform === 'translateX(100%)') && l.some(x => /\.mv-sal/.test(x.c) && x.ms === 380), 'cómo entra: ' + json(mvDe(l, /./))); await limpio();
      l = await mvOye(async () => { clicCara(atras); await hasta(() => !W.document.querySelector(atras), 4000, 'la lista otra vez'); }); ok(l.some(x => /\.main/.test(x.c) && x.ms === 200) && l.some(x => /\.mv-sal/.test(x.c) && x.k === 'opacity' && x.ms === 120), 'cómo sale: ' + json(mvDe(l, /./))); await limpio();
      mvRaton(); clicCara(fila); await hasta(() => W.document.querySelector(atras), 4000, 'el mes'); await limpio(); l = await mvOye(async () => { W.history.back(); await hasta(() => !W.document.querySelector(atras), 4000, 'la lista con el gesto'); await espera(80); }); igual([mvDe(l, /\.main|\.mv-sal/), sal().length], [[], 0], 'con el gesto se mueve dos veces');
      l = await mvOye(async () => { clicCara('.tabs [data-ir="tareas"]'); await hasta(() => /^#tareas/.test(W.location.hash), 4000, 'Tareas'); await espera(80); }); igual(mvDe(l, /\.main|\.mv-sal/), [], 'una pestaña se mueve');
      clicCara('.tabs [data-ir="clientes"]'); await hasta(() => W.document.querySelector(fila), 4000, 'Clientes'); mvTecla(); l = await mvOye(async () => { clicCara(fila); await hasta(() => W.document.querySelector(atras), 4000, 'el mes'); await espera(80); }); igual(mvDe(l, /\.main|\.mv-sal/), [], 'con el teclado se mueve');
    });
  }));

  prueba('JT434', 'El iPhone: la pastilla de «Lista · Calendario · Historias» se desliza, el mes entra desde su lado, y la casilla de una tarea se llena (0,12 s) y su tic crece (0,22 s) al marcarla (D-1113, D-1108, D-1114)', MV(async () => {
    await tablero([pub(1, 'Foto', 3, '2026-10')], { mes: '2026-10' }); await abrirMes([pub(2)], MES); const key = `${CLIENTE}-${MES}`; await sinTareas(); const A = M.personal.nuevoId('tarea'); await M.personal.tarea({ id: A, txt: 'Tarea JT434' });
    await enMovilPagina(async () => {
      await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); mvRaton(); const seg = t => [...W.document.querySelectorAll('#movil .seg button')].find(b => b.textContent.startsWith(t));
      let l = await mvOye(async () => { seg('Calendario').click(); await hasta(() => seg('Calendario').classList.contains('on'), 4000, 'el calendario'); await espera(60); }); igual(l.filter(x => /::before/.test(x.c)).map(x => [x.k, x.ms]), [['left+right', 220]], 'la pastilla');
      const h = () => W.document.querySelector('#movil .mesnav h1').textContent, h0 = h(); l = await mvOye(async () => { clicCara('#movil [aria-label="Mes anterior"]'); await hasta(() => h() !== h0, 6000, 'el mes anterior'); }); ok(l.some(x => x.c === '.h1' && x.ms === 200 && x.de.transform === 'translateX(-18px)'), 'el mes no entra desde su lado: ' + json(mvDe(l, /./))); igual(l.filter(x => /\.mv-sal|\.seg$/.test(x.c)).length, 0, 'se mueve algo más');
      const C = await nubeCara(key); try { const k = `#movil [data-a="hecha"][data-id="${A}"]`; await irMovil('#tareas/sinfecha', k); mvRaton(); l = await mvOye(async () => { clicCara(k); await hasta(() => l0(k) === 'true', 4000, 'la casilla marcada'); await espera(40); });
        ok(l.some(x => /\.casilla/.test(x.c) && x.k === 'backgroundColor' && x.ms === 120) && l.some(x => x.c === '.svg' && x.k === 'opacity+transform' && x.ms === 220), 'la casilla: ' + json(mvDe(l, /./))); await hasta(() => !M.movil._ST.guardando, 20000, 'que se guarde'); } finally { await C.fin(); }
    }); await sinTareas();
    function l0(k) { const n = W.document.querySelector(k); return n && n.getAttribute('aria-checked'); }
  }));

  prueba('JT435', 'El movimiento se apaga entero de una vez y la Mesa hace lo mismo: nada se pide mover, no quedan copias y todo está donde tiene que estar (D-1102)', MV(async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('jt435.jpg')]); const V = M._in.mueve; mvRaton(); V.quieto(true);
    try { const l = await mvOye(async () => { M._in.openDetail('r1'); M._in.closeDetail(); M._in.toast('jt435', { ms: 9000 }); qa('.hvsw button').find(b => !b.classList.contains('on')).click(); qa('.hvsw button').find(b => !b.classList.contains('on')).click(); M._in.clearToasts(); }); igual(l.map(x => x.c), [], 'algo se mueve'); igual([qa('.detail.va').length, qa('.toast-va').length, dialogo()], [0, 0, null], 'queda algo'); } finally { V.quieto(false); }
  }));

  prueba('JT436', 'Un aviso que sale mientras la ventana de una publicación entra va a su sitio definitivo, encima de los botones y centrado en la foto: se mide como si ya hubiera llegado (D-616, D-1103)', MV(async () => {
    await tablero([pub(1)]); await poner('r1', [await foto('jt436.jpg')]); mvRaton(); const c = () => q('.detail .card.post'), caja = () => { const b = q('.toasts').style; return [b.left, b.bottom, b.maxWidth].map(parseFloat); };
    M._in.openDetail('r1', 0); ok(c().getBoundingClientRect().width < c().offsetWidth - 2, 'no está entrando'); M._in.toast('jt436', { ms: 9000 }); const a = caja();
    await hasta(() => Math.abs(c().getBoundingClientRect().width - c().offsetWidth) < .6, 3000, 'que llegue'); await espera(60); M._in.toast('jt436 otro', { ms: 9000 }); const b = caja(); ok(a.every((x, i) => Math.abs(x - b[i]) <= 1), 'se quedó fuera de sitio: ' + json([a, b])); M._in.clearToasts(); M._in.closeDetail();
  }));

  prueba('JT437', 'El envío se ve igual con un cliente de «Solo contenido»: su ventana de avisos se repinta con cada paso y acaba en el tic (D-1112)', MV(async () => {
    await tableroContenido(); try {
      await conWeb(async sv => {
        wbSesion(); await hasta(() => M.web.avisos().cab.includes('data-web="enviar"'), 8000, 'algo por enviar'); mvRaton(); M.calendario.vencidas(); sv.lento = 40; const pie = () => q('.detail[data-dlg="venc"]:not(.va) .avprog'), pr = M.web.enviar(); await hasta(() => pie(), 4000, 'el relleno'); const r = await pr; ok(!r.error, 'no se envió: ' + json(r));
        await hasta(() => pie() && pie().classList.contains('ok'), 1500, 'el tic', true); await hasta(() => !pie(), 5000, 'que el tic se vaya'); M._in.closeDetail();
      });
    } finally { await M.updateClient(CLIENTE, { servicio: '' }); await sinTareas(); }
  }));

  // ---- /animaciones ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
