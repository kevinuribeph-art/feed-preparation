'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js

  // ---- animaciones (D-1102 a D-1114) ---- lo que se mueve al cambiar algo. Lo que se prueba: que la Mesa no espera a ningún movimiento (lo que
  // hay, está en el acto), cuál se pide y cuánto dura, que con el teclado no se mueve, y que no deja nada detrás.
  const MV = fn => async () => { mvSe = true; mvQuieta(); try { await fn(); } finally { mvSe = false; mvQuieta(); } };   // en el resto de la batería, apagado
  const mvRaton = () => D.documentElement.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
  const mvTecla = () => D.documentElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  // lo que se pide mover desde aquí: la clase de cada cosa, qué cambia y en cuánto. Se apunta al pedirlo: con el Mac cargado, mirar después llegaba tarde
  async function mvOye(fn) {
    const P = W.Element.prototype, a0 = P.animate, l = [];
    P.animate = function (k, o) { if (this.closest('[data-visto]')) return a0.apply(this, arguments);   // lo del visto al confirmar lo oye vkOye: pide cada cosa con otra forma (D-1202)
      const c = typeof this.className === 'string' ? this.className : ''; l.push({ c: '.' + (c || this.localName).split(' ').join('.') + (o.pseudoElement || ''), k: [...new Set(k.flatMap(x => Object.keys(x)))].filter(x => !/^(offset|easing)$/.test(x)).sort().join('+'), ms: o.duration, de: k[0], el: this }); const an = a0.apply(this, arguments); l[l.length - 1].an = an; return an; };
    try { await fn(l); } finally { P.animate = a0; }
    return l;
  }
  // un clic de ratón, como el suyo: se aprieta y se suelta (`.click()` es de la Mesa: no mueve nada)
  const mvClic = (el, n = 1) => { const w = el.ownerDocument.defaultView, o = { bubbles: true, cancelable: true, detail: n }; el.dispatchEvent(new w.PointerEvent('pointerdown', o)); el.dispatchEvent(new w.MouseEvent('mousedown', o)); el.dispatchEvent(new w.PointerEvent('pointerup', o)); el.dispatchEvent(new w.MouseEvent('mouseup', o)); el.dispatchEvent(new w.MouseEvent('click', o)); };
  const mvSobra = () => qa('[data-va]').length + qa('svg [style], svg[style]').filter(n => /scale|stroke-width/.test(n.getAttribute('style'))).length;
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

  prueba('JT434', 'El iPhone: la pastilla de «Lista · Calendario · Historias» se desliza, el mes entra desde su lado, y la casilla de una tarea se llena (0,14 s) y su visto se dibuja (0,26 s) al marcarla (D-1113, D-1108, D-1194)', MV(async () => {
    await tablero([pub(1, 'Foto', 3, '2026-10')], { mes: '2026-10' }); await abrirMes([pub(2)], MES); const key = `${CLIENTE}-${MES}`; await sinTareas(); const A = M.personal.nuevoId('tarea'); await M.personal.tarea({ id: A, txt: 'Tarea JT434' });
    await enMovilPagina(async () => {
      await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); mvRaton(); const seg = t => [...W.document.querySelectorAll('#movil .seg button')].find(b => b.textContent.startsWith(t));
      let l = await mvOye(async () => { seg('Calendario').click(); await hasta(() => seg('Calendario').classList.contains('on'), 4000, 'el calendario'); await espera(60); }); igual(l.filter(x => /::before/.test(x.c)).map(x => [x.k, x.ms]), [['left+right', 220]], 'la pastilla');
      const h = () => W.document.querySelector('#movil .mesnav h1').textContent, h0 = h(); l = await mvOye(async () => { clicCara('#movil [aria-label="Mes anterior"]'); await hasta(() => h() !== h0, 6000, 'el mes anterior'); }); ok(l.some(x => x.c === '.h1' && x.ms === 200 && x.de.transform === 'translateX(-18px)'), 'el mes no entra desde su lado: ' + json(mvDe(l, /./))); igual(l.filter(x => /\.mv-sal|\.seg$/.test(x.c)).length, 0, 'se mueve algo más');
      const C = await nubeCara(key); try { const k = `#movil [data-a="hecha"][data-id="${A}"]`; await irMovil('#tareas/sinfecha', k); mvRaton(); l = await mvOye(async () => { mvClic(W.document.querySelector(k)); await hasta(() => l0(k) === 'true', 4000, 'la casilla marcada'); await espera(40); });
        ok(l.some(x => /\.casilla/.test(x.c) && x.k === 'backgroundColor+boxShadow' && x.ms === 140) && l.some(x => x.c === '.svg' && x.k === 'clipPath' && x.ms === 260) && !l.some(x => x.c === '.svg' && /transform/.test(x.k)), 'la casilla: ' + json(mvDe(l, /./))); await hasta(() => !M.movil._ST.guardando, 20000, 'que se guarde'); } finally { await C.fin(); }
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

  // ---- movimientos-tarjeta-filtros · lote 3 ---- los botones pequeños (D-1192 a D-1198): cada uno mueve su propio dibujo cuando se pulsa con el ratón o el dedo
  const tfDe = (l, k) => l.filter(x => x.k === k).map(x => x.ms), tfIco = b => [...b.querySelectorAll('svg path')].map(p => p.getAttribute('d'));

  // la segunda vez que se pide sigue a la primera (su reloj no para aunque el botón ya no esté), y un visto se ha visto entero si acabó antes de que su fila se fuera: sin plazos
  const mvSigue = async (x, f, qué) => { const y = () => x.filter(f); await hasta(() => y().length, 3000, qué + ': el primero'); return async repinta => { await repinta(y()[0]); await hasta(() => y().length > 1, 3000, qué + ': el segundo'); const [a, b] = y().map(z => z.an.currentTime); ok(Math.abs(a - b) < 40, qué + ' empieza otra vez: ' + json([a, b].map(Math.round))); }; };
  const mvEntero = (l, qué) => { const a = l.filter(x => x.k === 'clipPath'); ok(a.length && a.every(x => x.an.playState === 'finished'), qué + ' se fue antes de dibujar el visto'); };
  prueba('JT583', 'El filtro: sus rayas se vuelven mandos mientras está abierto (0,22 s) y vuelven a ser las de siempre al cerrarlo, también pulsando fuera; cerrado se ve como antes; con el teclado, al momento (D-1192)', IM1_CON(MV(async () => {
    await tablero([pub(1)]); await im1Abre(); const b = () => im9D('[data-pp="pt-dfil"]'), m = c => W.getComputedStyle(b().querySelector('.pt-mf.' + c)), nueve = l => l.filter(x => x.k === 'opacity+transform' && x.ms === 220).length;
    const cerrado = () => igual([...['a1', 'a2', 'a3'].map(c => m(c).transform + m(c).opacity), ...['b1', 'b2', 'b3', 'c1', 'c2', 'c3'].map(c => m(c).opacity), ['a1', 'a2', 'a3'].map(c => b().querySelector('.' + c).getAttribute('d')).join()], ['none1', 'none1', 'none1', '0', '0', '0', '0', '0', '0', 'M3 6h18,M7 12h10,M10 18h4'], 'cerrado, no son sus tres rayas'); cerrado();
    let l = await mvOye(async () => { mvClic(b()); await hasta(() => q('.pt-glo.pt-fil'), 2000, 'el globo'); await hasta(() => b().getAttribute('aria-expanded') === 'true', 2000, 'abierto'); await espera(60); }); igual(nueve(l), 9, 'al abrir'); await espera(260); ok(m('b1').opacity === '1' && m('c1').transform !== 'none', 'abierto, sin mandos');
    l = await mvOye(async () => { mvClic(q('.pt-dia h2')); await hasta(() => b().getAttribute('aria-expanded') === 'false', 2000, 'cerrado'); await espera(60); }); igual(nueve(l), 9, 'al cerrar pulsando fuera'); await espera(260); cerrado();
    l = await mvOye(async () => { mvTecla(); b().click(); await hasta(() => b().getAttribute('aria-expanded') === 'true', 2000, 'abierto con el teclado'); im3Tecla('Escape'); await hasta(() => b().getAttribute('aria-expanded') === 'false', 2000, 'cerrado con Esc'); await espera(60); }); igual(nueve(l), 0, 'con el teclado se mueve');
  })));

  prueba('JT584', 'El visto de una tarea se dibuja de izquierda a derecha dentro de su círculo al marcarla con el ratón, con los colores de siempre; al desmarcarla, con el teclado o por la Mesa, no se mueve; y un dibujo a mitad lo sigue por donde iba (D-1194)', IM1_CON(MV(async () => {
    await tablero([pub(1)]); for (const t of ['Uno JT584', 'Dos JT584', 'Tres JT584']) await M.personal.tarea({ txt: t, fecha: '2026-11-10' }); await im1Abre();
    const ck = t => im9A('.pt-df').find(f => f.textContent.includes(t)).querySelector('.pp-ck'), v = l => l.filter(x => /pp-ck.*::before/.test(x.c)).map(x => [x.k, x.ms, x.de.clipPath]);
    let l = await mvOye(async () => { mvClic(ck('Uno')); await espera(120); }); igual(v(l), [['clipPath', 260, 'inset(0 100% 0 0)']], 'al marcar'); ok(ck('Uno').checked, 'no quedó hecha'); await hasta(async () => ((await M._in.idbAll('tareas')) || []).some(t => t.txt === 'Uno JT584' && t.hecha), 3000, 'que se guarde');
    await hasta(() => !ck('Uno').getAnimations({ subtree: true }).some(a => a.effect.pseudoElement === '::before'), 2000, 'que acabe'); l = await mvOye(async () => { mvClic(ck('Uno')); await espera(120); }); igual(v(l), [], 'al desmarcar');
    l = await mvOye(async () => { ck('Dos').click(); await espera(120); }); igual(v(l), [], 'un clic de la Mesa');
    await mvOye(async x => { mvClic(ck('Tres')); await (await mvSigue(x, y => /pp-ck.*::before/.test(y.c), 'el visto'))(() => { const c = ck('Tres'); c.replaceWith(c.cloneNode(true)); }); });
  })));

  prueba('JT585', '«Por cobrar»: la factura se cobra en el acto, su círculo se llena de verde y la fila espera a que el visto acabe (0,32 s) antes de irse; dos clics seguidos cobran una; con el teclado, sin espera (D-1194)', IM1_CON(MV(async () => {
    await hfCli2(); await tablero([pub(1)]); await im1Cobros(); await im1Abre(); const o = () => q('.pt-t[data-t="cob"] .pt-o'), id = o().dataset.id, n = () => CB().todos ? CB().todos().filter(r => r.cobrada === '2026-11-10').length : ['jt-c', 'jt-d', 'jt-f'].filter(i => (CB().get(i) || {}).cobrada === '2026-11-10').length, n0 = n();
    let t0; const l = await mvOye(async x => { t0 = performance.now(); const b = o(); mvClic(b); mvClic(b, 2); ok(b.classList.contains('va'), 'no se llena'); await hasta(() => CB().get(id).cobrada, 2000, 'que se cobre'); mvClic(b); await hasta(() => !o() || o().dataset.id !== id, 3000, 'que se vaya'); mvEntero(x, 'la factura'); });
    const ms = performance.now() - t0; ok(ms >= 300, 'se fue a los ' + Math.round(ms) + ' ms'); igual([tfDe(l.filter(x => /pt-o/.test(x.c)), 'backgroundColor'), tfDe(l, 'clipPath'), n() - n0], [[140], [260], 1], 'el círculo, su visto y cuántas'); ok(!o() || !o().classList.contains('va'), 'la siguiente sale llena');
    await espera(1050); if (o()) { const b = o(), i = b.dataset.id; mvTecla(); const k = await mvOye(async () => { b.click(); ok(!b.classList.contains('va'), 'con el teclado se llena'); await hasta(() => !o() || o().dataset.id !== i, 3000, 'la otra'); }); igual(tfDe(k, 'clipPath'), [], 'con el teclado se dibuja'); }
  })));

  prueba('JT586', '«Retrasadas»: al marcar una con el ratón se guarda en el acto y la fila se va cuando el visto acaba; un entregable de campaña, igual; y «Deshacer» la devuelve vacía (D-1194)', IM6_CON(MV(async () => {
    await tablero([pub(1)]); await M.personal.tarea({ txt: 'Tarde JT586', fecha: '2026-11-08' }); await M.campanas.cargar([{ id: 'ca-jt586', cliente: CLIENTE, nombre: 'Campaña JT586', ancla: { fecha: '2026-11-07' }, entregables: [{ nombre: 'Cartel JT586', d: 0, estado: 'pendiente' }] }]);
    await im1Abre(); q('.pt-dia [data-pp="pt-retr"], [data-pp="pt-retr"]').click(); await hasta(im6R, 3000, 'la ventana'); await espera(500);
    const va = async (t, hecho) => { const b = im6Fi(t).querySelector('[data-pp="pt-rok"]'), t0 = performance.now(); await mvOye(async x => { mvClic(b); mvClic(b, 2); ok(b.classList.contains('va'), 'no se llena: ' + t); await hasta(hecho, 2000, 'que se guarde: ' + t); await hasta(() => !im6Fi(t), 3000, 'que se vaya: ' + t); mvEntero(x, t); }); ok(performance.now() - t0 >= 300, t + ' se fue enseguida'); };
    await va('Tarde JT586', async () => ((await M._in.idbAll('tareas')) || []).some(t => t.txt === 'Tarde JT586' && t.hecha)); await im6Desh(); const f = im6Fi('Tarde JT586'); ok(f && !f.querySelector('.pt-o').classList.contains('va'), '«Deshacer» no la devuelve vacía'); await espera(900);
    const b = im6Fi('Tarde JT586').querySelector('.pt-o'); b.classList.add('va'); mvClic(b); await espera(150); ok(((await M._in.idbAll('tareas')) || []).some(t => t.txt === 'Tarde JT586' && !t.hecha), 'con su visto aún a la vista, otro clic la guarda otra vez'); b.classList.remove('va'); await espera(500);
    await va('Cartel JT586', async () => ((await M._in.idbGet('campanas', 'ca-jt586')) || {}).entregables[0].estado === 'hecho');
  })));

  prueba('JT587', 'El ojo: una raya lo tacha (0,24 s) y se va por donde vino al destaparlo; en el acto ya dice lo que es, y al acabar no queda nada de más en su dibujo (D-1195)', MV(async () => {
    await tablero([pub(1)]); await paginaAbierta(); await M.personal.nuevaSesion({ cliente: CLIENTE }); const b = () => q('.detail:not([hidden]) [data-ns="ojo"]'); await hasta(b, 3000, 'el diálogo'); const d0 = b().innerHTML;
    let l = await mvOye(async () => { mvClic(b()); igual([b().getAttribute('aria-pressed'), b().title], ['false', 'Solo para ti'], 'en el acto'); await espera(60); }); igual([tfDe(l, 'opacity+transform'), tfDe(l, 'opacity')], [[240], [140]], 'al taparlo'); await hasta(() => !mvSobra(), 2000, 'que no quede nada'); igual(tfIco(b()).length, 4, 'tachado');
    l = await mvOye(async () => { mvClic(b()); await espera(60); }); igual(tfDe(l, 'opacity+transform'), [240], 'al destaparlo'); await hasta(() => !mvSobra(), 2000, 'que no quede nada, 2'); igual(b().innerHTML, d0, 'no es el ojo de siempre');
    mvClic(b()); await hasta(() => !mvSobra(), 3000, 'tapado otra vez'); await mvOye(async x => { const raya = y => y.k === 'opacity+transform'; mvClic(b()); await hasta(() => x.some(raya), 3000, 'la raya que se va');
      const ya = x.filter(raya).length; mvClic(b()); await hasta(() => x.filter(raya).length > ya, 3000, 'que se tache al tocar otra vez a mitad'); igual(x.filter(raya).pop().de.transform, 'scale(0.01)', 'otro toque a mitad'); }); await hasta(() => !mvSobra(), 2000, 'que no quede nada, 3'); await mvOye(async x => { mvClic(b()); await hasta(() => x.length && x.every(y => y.an.playState === 'finished') && !mvSobra() && b().innerHTML === d0, 3000, 'que vuelva al de siempre'); });
    l = await mvOye(async () => { mvTecla(); b().click(); await espera(60); }); igual(l.length, 0, 'con el teclado se mueve'); M._in.closeDetail && M._in.closeDetail();
  }));

  prueba('JT588', 'El + de «Nuevo» en una campaña da un cuarto de vuelta (0,26 s), y el ojo de su brief se tacha aunque la página se vuelva a dibujar (D-1193, D-1195)', MV(async () => {
    try { const { id } = await mvCmp(); await paginaAbierta(); M.personal._p.abrirCamp(id, { t: 'personal' }); const n = () => q('[data-pp="cmp-nuevo"]'), o = () => q('[data-pp="cmp-ojo"]'); await hasta(() => n() && o(), 5000, 'la campaña');
      let l = await mvOye(async () => { mvClic(n()); await espera(60); }); igual(l.filter(x => x.c === '.svg' || /svg/.test(x.c)).map(x => [x.k, x.ms, x.de.transform]), [['transform', 260, 'rotate(-90deg)']], 'el +'); im3Tecla('Escape'); await espera(80);
      const e0 = o().getAttribute('aria-pressed'); l = await mvOye(async () => { mvClic(o()); await hasta(() => o().getAttribute('aria-pressed') !== e0, 4000, 'el ojo'); await espera(60); }); ok(tfDe(l, 'opacity+transform').includes(240), 'el ojo no se tacha: ' + json(mvDe(l, /./))); await hasta(() => !mvSobra(), 2000, 'que no quede nada');
      const e1 = o().getAttribute('aria-pressed'); await mvOye(async x => { mvClic(o()); await hasta(() => o().getAttribute('aria-pressed') !== e1, 4000, 'el ojo, de vuelta'); await (await mvSigue(x, y => y.k === 'opacity+transform', 'la raya que se va'))(() => { const c = o(), n = c.cloneNode(true); n.querySelectorAll('[data-va]').forEach(y => y.remove()); c.replaceWith(n); }); }); await hasta(() => !mvSobra(), 2000, 'que no quede nada, 2'); } finally { await cnFin(); }
  }));

  prueba('JT589', 'La campana de una tarea: con aviso lleva sus ondas, propio o general, y con «Sin aviso» va sola; las ondas salen (0,24 s) solo al ponerlo, nunca al abrir (D-1196)', MV(async () => {
    await tablero([pub(1)]); await sinTareas(); await M._test.avBorrarTodo(); relojEn('2026-11-10T10:00:00+01:00'); const ref = 'tar|jt589', F = '2026-11-20'; const hueco = D.createElement('div'); hueco.style.cssText = 'position:fixed;left:20px;top:20px;z-index:9'; q('#mesa').append(hueco);
    try { const b = () => hueco.querySelector('.av-chip'), on = () => b().querySelectorAll('.av-on').length, pon = async (...s) => { mvClic(b()); await hasta(() => q('.av-pop'), 2000, 'el globo'); for (const x of s) q('.av-pop ' + x).click(); mvClic(q('.av-pop [data-av-listo]')); await hasta(() => !q('.av-pop'), 2000, 'que se cierre'); await espera(80); };
      let l = await mvOye(async () => { hueco.innerHTML = M.avisosUI.fila(ref, 'tar', F, { chip: true }); await espera(60); }); igual([mvTxt(b()), on(), l.length], ['Sin aviso', 0, 0], 'sin aviso');
      l = await mvOye(() => pon('[data-av-modo="propio"]', '[data-av-op="1d"]')); igual([mvTxt(b()).includes('1 día antes'), on()], [true, 2], 'con el suyo'); igual(tfDe(l.filter(x => x.c === '.av-on' || x.c === '.path'), 'opacity+transform'), [240, 240], 'sus ondas'); await hasta(() => !mvSobra(), 2000, 'que no quede nada');
      l = await mvOye(() => pon('[data-av-modo="tipo"]')); igual([mvTxt(b()), on(), tfDe(l, 'opacity+transform')], ['Sin aviso', 0, []], 'al quitarlo'); } finally { hueco.remove(); await M._test.avBorrarTodo(); }
  }));

  prueba('JT590', '«Copiar recordatorio»: cuando ya está copiado y la fila pintada, el visto se dibuja delante del texto sin que el botón cambie de tamaño, y a los dos segundos vuelve a ser el de siempre (D-1197)', IM1_CON(MV(async () => {
    await im4Datos(); await im4Papel(async c => { await im4Abre(); const b = () => im4Bot('r1', 'pt-vcop'), w = b().getBoundingClientRect().width;
      const l = await mvOye(async () => { mvClic(b()); await hasta(() => b().querySelector('.pt-cv'), 4000, 'el visto'); }); igual(c.textos.length, 1, 'no se copió'); ok(Math.abs(b().getBoundingClientRect().width - w) < .6, 'el botón cambia de ancho'); ok(tfDe(l, 'clipPath').includes(260), 'no se dibuja'); igual(im4L('r1')[3], 'Se lo has recordado hoy', 'la fila no estaba pintada');
      await espera(260); const v = b().querySelector('.pt-cv svg').getBoundingClientRect(), t = b().querySelector('span').getBoundingClientRect(), r = b().getBoundingClientRect(); ok(v.right <= t.left + .5 && v.left >= r.left + 2 && t.right <= r.right - 2, 'el visto pisa el texto o se sale: ' + json([r.left, v.left, v.right, t.left, t.right, r.right].map(Math.round))); await hasta(() => !b().querySelector('.pt-cv') && !b().classList.contains('ya'), 4000, 'que vuelva'); });
  })));

  prueba('JT591', 'El iPhone: la casilla sigue por donde iba si la pantalla se dibuja a mitad; el + da su vuelta; el ojo se tacha; «Entregado» se llena de verde; y nada de esto se mueve al abrir una pantalla (D-1193 a D-1195)', MV(async () => {
    try { const { id, key } = await mvCmp(); await sinTareas(); const A = M.personal.nuevoId('tarea'); await M.personal.tarea({ id: A, txt: 'Tarea JT591' });
      await enMovilPagina(async () => { const C = await nubeCara(key), Q = s => W.document.querySelector('#movil ' + s);
        try { const k = `[data-a="hecha"][data-id="${A}"]`; await irMovil('#tareas/sinfecha', '#movil ' + k); let l = await mvOye(async x => { mvClic(Q(k)); await hasta(() => Q(k).getAttribute('aria-checked') === 'true', 4000, 'marcada'); await (await mvSigue(x, y => y.k === 'clipPath', 'el visto'))(() => { const c = Q(k); c.replaceWith(c.cloneNode(true)); }); });
          await hasta(() => !M.movil._ST.guardando, 20000, 'que se guarde'); const o = '[data-a="cmpojo"][data-ap="acciones"]'; l = await mvOye(async () => { await irMovil('#cmp/' + id, '#movil ' + o); await espera(80); }); igual(l.filter(x => /path|\.g$|casilla|\.svg/.test(x.c)).map(x => x.c + x.k), [], 'al abrir se mueve algo');
          l = await mvOye(async () => { mvClic(Q(o)); await hasta(() => Q(o).getAttribute('aria-pressed') === 'true', 4000, 'el ojo'); await espera(60); }); ok(tfDe(l, 'opacity+transform').includes(240), 'el ojo no se tacha'); await hasta(() => !M.movil._ST.guardando, 20000, 'que se guarde el ojo'); await hasta(() => !mvSobra(), 2000, 'que no quede nada');
          l = await mvOye(async () => { mvClic(Q('.mv-cadd:not(:disabled)')); await espera(60); }); ok(l.some(x => x.k === 'transform' && x.ms === 260 && x.de.transform === 'rotate(-90deg)'), 'el + no gira'); } finally { await C.fin(); } }); } finally { await cnFin(); await sinTareas(); }
  }));

  prueba('JT592', 'El iPhone: la campana de una tarea nueva saca sus ondas al poner el aviso y se queda con ellas, y «Copiar» cambia las hojas por el visto, que se dibuja (D-1196, D-1197)', MV(async () => {
    const key = await tableroMovil(); await enMovilPagina(async () => { const ap = Object.getOwnPropertyDescriptor(W.navigator, 'clipboard'), Q = z => W.document.querySelector('#movil ' + z), cop = '[data-a="copiar"]';
      try { Object.defineProperty(W.navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); await irMovil(`#pub/${key}/r1`, '#movil ' + cop); const w = Q(cop).getBoundingClientRect();
        const l = await mvOye(async x => { mvClic(Q(cop)); await hasta(() => x.some(y => y.k === 'clipPath'), 3000, 'el visto de copiar'); const [v, h] = [...Q(cop).children].map(n => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); ok(h && Math.abs(v.x - h.x) < .6 && Math.abs(v.y - h.y) < .6, 'el visto no sale encima de las hojas'); }); igual([tfDe(l, 'clipPath'), tfDe(l, 'opacity+transform')], [[260], [150]], 'copiar'); ok(Math.abs(Q(cop).getBoundingClientRect().width - w.width) < .6, 'el botón cambia de ancho'); await hasta(() => Q(cop).children.length === 1 && !mvSobra(), 4000, 'que quede uno'); }
      finally { if (ap) Object.defineProperty(W.navigator, 'clipboard', ap); else delete W.navigator.clipboard; } });
    await gdEnCara(async () => { await irMovil('#tareas/sinfecha', '#movil .mv-nb[data-nb="t"] [data-nueva]'); gdEscribe('Tarea JT592'); await gdFecha('2026-11-12'); const b = () => W.document.querySelector('#movil [data-a="naviso"]'), n = () => tfIco(b()).length; igual([mvTxt(b()), n()], ['Sin aviso', 2], 'sin aviso');
      const l = await mvOye(async () => { mvClic(b()); const h = await hojaCara('[data-av-m="propio"]', 'la hoja'); await hasta(() => h.classList.contains('on'), 1500, 'abierta'); await espera(450); h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(h).length, 1500, 'su aviso'); mvClic(h.querySelector('[data-av-a="listo"]')); await hasta(() => n() === 4, 3000, 'las ondas'); await espera(80); }); igual(tfDe(l.filter(x => x.c === '.path'), 'opacity+transform'), [240, 240], 'no salen'); });
  }));

  prueba('JT593', 'En el iPhone todos los botones se hunden a 0,96 al pulsarlos, ninguno a otra medida, y las filas no (D-1198)', async () => {
    const key = await tableroMovil(); await enMovilPagina(async () => {
      const R = [...W.document.styleSheets].flatMap(h => { try { return [...h.cssRules]; } catch (e) { return []; } }).filter(r => r.selectorText && /:active/.test(r.selectorText) && /^scale/.test(r.style.transform) && !/\.tab/.test(r.selectorText) && /#movil/.test(r.selectorText)); ok(R.length, 'sin reglas'); igual([...new Set(R.map(r => r.style.transform))], ['scale(0.96)'], 'las medidas');
      const hunde = b => R.some(r => b.matches(r.selectorText.replace(/:active/g, ''))), FILAS = '.fila,.campo,.op,.cli,.tarea,.tab,.hc,.estado-op,.mv-cf-r,.mv-pqb,.mv-av-tb,.mv-sap-b,.mv-pubs,.mv-hechas,.mv-cmas,.mv-clc,.mv-bfg,.cap-b,.lado,.mv-dzb,.mv-sw,.v,.tx,.mono-w,.clf-b,.clf-c,.mv-ctit,.mv-cld,.tje-b,.tje-m,[data-ir^="cap/"].cap-b';
      for (const [h, s] of [['#hoy', '#movil .tabs'], ['#clientes', '#movil .titulo'], [`#mes/${key}/lista`, '#movil .mesnav'], [`#pub/${key}/r1`, '#movil .pub-h'], ['#tareas/sinfecha', '#movil [data-nueva]']]) { await irMovil(h, s); await espera(60); const l = [...W.document.querySelectorAll('#movil button:not(:disabled)')].filter(b => b.getClientRects().length); igual(l.filter(b => !hunde(b) && !b.matches(FILAS)).map(b => b.className + '|' + (b.dataset.a || b.dataset.ir || '')), [], 'no se hunden en ' + h); igual(l.filter(b => hunde(b) && b.matches('.fila,.campo,.op,.cli,.tarea')).map(b => b.className), [], 'una fila se hunde en ' + h); }
    });
  });

  prueba('JT594', 'Un botón que se hunde se pulsa también en su mismo borde: si el clic le cae a lo de detrás, es suyo, y una sola vez; soltado fuera, no (D-1198)', IM1_CON(async () => {
    await tablero([pub(1)]); await im1Abre(); const b = () => im9D('[data-pp="pt-dfil"]'), ve = () => b().getAttribute('aria-expanded'); let n = 0; const oye = e => { if (e.target.closest('[data-pp="pt-dfil"]')) n++; }; D.addEventListener('click', oye, true);
    const borde = dx => { const r = b().getBoundingClientRect(), o = { bubbles: true, cancelable: true, detail: 1, clientX: r.right + dx, clientY: r.top + r.height / 2 }, c = b(); c.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, clientX: r.right - .4 })); c.parentElement.dispatchEvent(new W.MouseEvent('click', o)); };
    try { borde(3); await espera(60); igual([ve(), n], ['false', 0], 'soltado fuera'); borde(-.4); await hasta(() => ve() === 'true', 2000, 'que se abra desde su borde'); igual(n, 1, 'cuántos clics'); } finally { D.removeEventListener('click', oye, true); im3Tecla('Escape'); }
  }));
  // ---- /movimientos-tarjeta-filtros · lote 3 ----
  // ---- movimientos-tarjeta-filtros · lote 4 ---- confirmar (D-1202 a D-1206): con el ratón o el dedo, la ventana se recoge en el botón pulsado, que se hace un círculo con su visto
  // lo que se le pide a la pieza (visto.js) desde aquí: el botón, si se puso la copia, con qué forma se confirmó o si se quitó
  async function vkOye(fn) {
    await hasta(() => W.VistoComun, 5000, 'visto.js'); const w = W, V = w.VistoComun, l = [];
    w.VistoComun = { version: V.version, prepara(o) { const v = V.prepara(o), x = { b: o.boton.textContent.trim(), boton: o.boton, t0: performance.now() }; l.push(x); v.sale.then(() => { x.sale = performance.now(); }); v.fin.then(() => { x.fin = performance.now(); }); return { ...v, tapa() { x.tapa = true; return v.tapa(); }, ya(f) { x.forma = f; x.ya = performance.now(); return v.ya(f); }, quitar() { if (!x.forma && !x.fin) { x.quitado = true; x.por = 'viva ' + v.viva() + ' ' + new Error().stack.split('\n').slice(2, 6).map(y => y.trim().replace(/http.*\//, '')).join(' < '); } return v.quitar(); } }; } };
    try { await fn(l); } finally { w.VistoComun = V; }
    return l;
  }
  const vkCopias = () => [...W.document.querySelectorAll('[data-visto]')], vkNada = qué => hasta(() => !vkCopias().length, 4000, (qué || '') + ': que no quede nada'), vkDe = l => l.map(x => [x.b, x.forma || (x.quitado ? 'quitado' : '')]);
  const vkPon = (i, v) => { if (i.isContentEditable) i.textContent = v; else i.value = v; i.dispatchEvent(new W.Event('input', { bubbles: true })); i.dispatchEvent(new W.Event('change', { bubbles: true })); };
  const vkDetalle = () => { const d = q('#mesa > .detail:not([data-visto])'); return !!d && !d.hidden; };
  // pulsa `b` con el ratón y mira que: lo guardado esté; la ventana, cerrada en el acto cuando toca; una sola copia que no se pulsa ni se lee; la forma; y que al final no quede nada
  async function vkPulsa(qué, b, forma, hecho, { abierta = forma === 'sola', veces = 1 } = {}) {
    b = typeof b === 'function' ? await hasta(b, 4000, qué + ': el botón') : b; ok(b, qué + ': falta el botón'); const txt = b.textContent.trim();
    const l = await vkOye(async x => {
      for (let i = 1; i <= veces; i++) mvClic(b, i); await hasta(() => x.length && (x[0].forma || x[0].quitado), 6000, qué + ': que se confirme'); const k = x.find(y => y.forma); ok(k, qué + ': se quitó sin confirmar · ' + x[0].por + ' · ' + (qa('.detail .ferr:not([hidden])').map(e => e.textContent).join(' ') || coToast())); igual(k.forma, forma, qué + ': la forma');
      if (!abierta) ok(!vkDetalle(), qué + ': la ventana sigue abierta'); const c = vkCopias(); ok(c.length >= 1 && c.every(n => n.inert && n.getAttribute('aria-hidden') === 'true' && n.hidden && !n.querySelector('[id],[name]')), qué + ': la copia se pulsa, se lee o lleva nombres: ' + json(c.map(n => [n.inert, n.hidden])));
      if (hecho) await hasta(hecho, 4000, qué + ': guardado'); await vkNada(qué);
    });
    igual(l.filter(x => x.forma).map(x => x.b), [txt], qué + ': cuál'); return l;
  }
  const vkCliente = async (que = 'datos') => { await CB().dlgCliente(CLIENTE, que); return hasta(() => q('.detail:not([hidden]) .card'), 4000, 'Editar cliente'); };
  const vkGuardar = () => [...qa('.detail [data-form="editclient"] button[type="submit"]')].pop();

  prueba('JT603', 'Confirmar en el Mac (D-1202, D-1203): «Guardar» de un cliente guarda, cierra en el acto y su ventana se recoge en el botón (1,16 s), una sola vez y sin dejar nada; la app del iPhone se entera por «uv-confirma»; con Intro, con un clic de la Mesa o con «reducir movimiento» no se mueve, y guarda igual', MV(async () => {
    await tablero([pub(1)]); const cli = async () => (await M.clients()).find(c => c.id === CLIENTE), como = async v => hasta(async () => (await cli()).metricas === v, 3000, 'guardado ' + v); let n = 0; const oye = () => { n++; }; D.addEventListener('uv-confirma', oye);
    try {
      await vkCliente(); vkPon(q('#ec-metricas'), 'https://ejemplo.test/uno'); const l = await vkPulsa('Guardar', vkGuardar, 'larga', async () => (await cli()).metricas === 'https://ejemplo.test/uno'); igual(n, 1, '«uv-confirma»');
      cerca(l[0].fin - l[0].ya, 1180, 260, 'cuánto dura'); ok(l[0].tapa, 'sin copia de la ventana');
      const mudo = async (qué, f) => { await vkCliente(); vkPon(q('#ec-metricas'), 'https://ejemplo.test/' + qué); const x = await vkOye(async () => { f(); await como('https://ejemplo.test/' + qué); await hasta(() => !vkDetalle(), 2000, qué + ': cerrada'); await espera(60); ok(!vkCopias().length, qué + ': hay copia'); }); igual(x, [], qué + ': se pide el visto'); };
      await mudo('clic-de-la-mesa', () => vkGuardar().click()); await mudo('intro', () => { mvTecla(); vkGuardar().form.requestSubmit(vkGuardar()); });
      M._in.mueve.quieto(true); await mudo('quieta', () => mvClic(vkGuardar())); M._in.mueve.quieto(false); igual(n, 1, '«uv-confirma» sin visto');
    } finally { D.removeEventListener('uv-confirma', oye); M._in.mueve.quieto(false); await M.updateClient(CLIENTE, { metricas: '' }); }
  }));

  const vkFalla = (...no) => { const P = W.IDBObjectStore.prototype, p0 = P.put; P.put = function (...x) { if (no.includes(this.name)) throw new W.DOMException('sin sitio, de prueba', 'QuotaExceededError'); return p0.apply(this, x); }; return () => { P.put = p0; }; };
  const vkTarea = async t => ((await M._in.idbAll('tareas')) || []).find(x => x.txt === t);

  prueba('JT604', 'El visto entero del Mac (D-1203): esporádico, carpeta, «Usar igualmente», campaña, sesión y «Pasar a Cancelado»: lo suyo queda guardado, su ventana se recoge en su botón y el mensaje de que ha ido bien sale cuando el visto se va', MV(async () => {
    await tablero([pub(1), pub(2)]); await sinTareas(); await M._test.campBorrarTodo(); await hasta(() => M.campanasUI && M.sesiones && M.carpetasUI && M.personal, 8000, 'los módulos');
    try {
      mcElegir('Nuevo cliente'); let f = await hasta(() => q('.detail form.nctipos'), 3000, 'las tarjetas'); f.querySelector('input[value="esporadico"]').click(); f.querySelector('button[type="submit"]').click();
      vkPon(await hasta(() => q('#nc-name'), 3000, 'su nombre'), 'Boda JT604'); M._in.clearToasts(); let l = await vkPulsa('esporádico', () => q('.detail:not([hidden]) form button[type="submit"]'), 'larga', () => vkTarea('Boda JT604'));
      M.carpetasUI.accion('cp-nueva'); vkPon(await hasta(() => q('#cp-nombre'), 3000, 'el nombre'), 'Carpeta JT604'); await vkPulsa('carpeta', () => q('.detail:not([hidden]) [data-form="cp-nueva"] button[type="submit"]'), 'larga', () => M._in.S.carpetas.some(c => c.name === 'Carpeta JT604'));
      await poner('r1', [await foto('jt604.jpg')]); const p = M.addFiles([await foto('jt604.jpg')], 'r2'); await vkPulsa('usar igualmente', () => q('.detail:not([hidden]) [data-act="repe"][data-m="usar"]'), 'larga'); await p; igual(slot('r2').photos.length, 1, 'la foto');
      await paginaAbierta(); M.campanasUI.nueva({ cliente: CLIENTE }); f = await hasta(() => q('.detail[data-dlg="cmp-nueva"] form.cmp-nf'), 3000, 'el diálogo'); vkPon(f.querySelector('#cmp-nf-nom'), 'Apertura JT604'); vkPon(f.querySelector('#cmp-nf-fecha'), '2027-01-20');
      await vkPulsa('campaña', () => q('.detail:not([hidden]) form.cmp-nf button[type="submit"]'), 'larga', async () => ((await M._in.idbAll('campanas')) || []).some(c => c.nombre === 'Apertura JT604')); await hasta(() => q('.pp .pp-ep.cmp'), 3000, 'su página'); paginaCerrada();
      await paginaAbierta(); await M.personal.nuevaSesion({ cliente: CLIENTE }); const n0 = ((await M._in.idbAll('tareas')) || []).length; const cs = await hasta(() => q('.detail:not([hidden]) form button[type="submit"]'), 3000, 'el diálogo de la sesión');
      l = await vkOye(async x => { mvClic(cs); await hasta(() => x.length && x[0].forma, 4000, 'sesión: que se confirme'); igual(x[0].forma, 'larga', 'sesión'); await hasta(() => q('.pp-ov:not(.sale) .pp-card'), 3000, 'su ficha'); await hasta(() => !vkCopias().length, 2000, 'su ficha y un visto encima'); }); igual(((await M._in.idbAll('tareas')) || []).length, n0 + 1, 'una sesión'); ok(l[0].fin - l[0].ya < 900, 'el visto sigue encima de su ficha'); M.personal._p.cerrarCard(true);
      await espera(450); await M.personal.render(); M._in.clearToasts(); M.personal._p.estadoPedir(CLIENTE, 'cancelado', { x: 400, y: 300 }); l = await vkPulsa('cancelado', () => q('.pp-estq [data-q="si"]'), 'larga', async () => (await M.clients()).find(c => c.id === CLIENTE).estado === 'cancelado');
      await hasta(() => /Cancelado/i.test(coToast()), 3000, 'su mensaje');
    } finally { M._in.clearToasts(); paginaCerrada(); await M.estadoCliente(CLIENTE, 'activo'); await M._test.campBorrarTodo(); await sinTareas(); const c = M._in.S && (M._in.S.carpetas || []).find(x => x.name === 'Carpeta JT604'); if (c) await M.borrarCarpeta(c.id); }
  }));

  prueba('JT605', 'El visto corto del Mac (D-1203): «Listo» de un aviso y el de los clientes de una tarea: queda guardado y la ventanita se recoge en su botón en 0,53 s', NT_CON(MV(async () => {
    const t = await M.personal.tarea({ txt: 'Aviso JT605', fecha: '2026-11-24', hora: '09:30' }); await M.personal.render(); await M.personal._p.cargarTK(); M.personal._p.abrirCard(t.id);
    (await hasta(() => q(`.pp-card .av-fila[data-av-ref="tar|${t.id}"]`), 3000, 'su chip')).click(); await hasta(() => q('#mesa .av-pop [data-av-modo="propio"]'), 2000, 'el globo'); q('.av-pop [data-av-modo="propio"]').click(); await hasta(() => q('.av-pop [data-av-op]'), 2000, 'las suyas'); q('.av-pop [data-av-op="1d"]').click(); await espera(60);
    let l = await vkPulsa('aviso', () => qa('.av-pop [data-av-listo]').find(b => !b.closest('[data-visto]')), 'corta', () => (M.avisos.propio('tar|' + t.id) || []).length, { abierta: true }), c = l.find(x => x.forma); ok(!q('.av-pop'), 'el globo sigue'); cerca(c.fin - c.ya, 540, 220, 'cuánto dura');
    await espera(450); (await hasta(() => q('.pp-card button.pp-ccli, .pp-card .pp-cqz'), 2000, 'su cliente')).click(); await hasta(dqPop, 2000, 'para quién'); if (!dqFila('sf-zeta').offsetParent && dqBoton('s-trabajo')) { dqBoton('s-trabajo').click(); await espera(40); } dqFila('sf-zeta').click(); await espera(60);
    l = await vkPulsa('para quién', () => dqBoton('listo'), 'corta', async () => json(await vkTarea('Aviso JT605')).includes('sf-zeta'), { abierta: true }); ok(!dqPop(), 'sigue abierto');
  })));

  prueba('JT606', 'Solo el visto en el Mac, dinero (D-1204): «Cobrada», «Efectivo», «Separar» y «Listo» de las listas: la ventana sigue, el botón se va y el visto se queda en su sitio; lo que lo ocupa no se ve hasta que está dibujado', MV(async () => {
    await tablero([pub(1)]); await hasta(() => M.cobrosUI && M.personal && M.controles, 8000, 'los módulos'); await M._test.cobBorrarTodo(); relojEn('2026-11-20T10:00:00+01:00');
    try {
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 500, dia: 5, plazo: 15, desde: '2026-03', meses: 12, renueva: true });
      await M.cobros.cargar(['a', 'b'].map((k, i) => ({ id: 'jt606-' + k, cliente: CLIENTE, periodo: `2026-${10 + i}`, importe: 500, emitida: `2026-${10 + i}-05`, vence: `2026-${10 + i}-25` }))); await vkCliente('cobros'); await hasta(() => q('.detail tr.co-f[data-id="jt606-a"] [data-co="cobrada"]'), 4000, 'las facturas');
      const fila = (id, k) => q(`.detail tr.co-f[data-id="${id}"] [data-co="${k}"]`);
      for (const [id, k, ef] of [['jt606-a', 'cobrada', false], ['jt606-b', 'efectivo', true]]) {
        const b = fila(id, k), era = b.getAttribute('style'); await vkPulsa(k, b, 'sola', () => { const r = CB().get(id); return r.cobrada === '2026-11-20' && !!r.efectivo === ef; }); igual(b.getAttribute('style'), era, k + ': su botón se queda con un estilo de más'); ok(!fila(id, k), k + ': sigue'); ok(vkDetalle(), k + ': cierra la ventana');
      }
      const card = () => q('.detail .co-ac[data-acu]'); card().querySelector('[data-co="sep-abrir"]').click(); (await hasta(() => card().querySelector('.co-sep'), 2000, 'la pregunta')).querySelector('input[value="mas"]').click();
      await vkPulsa('separar', () => card().querySelector('[data-co="sep-ok"]'), 'sola', () => card().querySelector('.co-sfx'));
    } finally { M._in.closeDetail(); await M._test.cobBorrarTodo(); relojVuelve(); }
  }));

  prueba('JT607', 'Solo el visto en el Mac, lo demás (D-1204): «Mover» de una vencida, «Listo» de una entrega, «Guardar» del estilo y «Listo» del recorte; «Encuadrar» y la tecla del recorte, quietos', MV(async () => {
    await tablero([pub(1, 'Carrusel'), pub(2)]); await poner('r1', [await foto('jt607.jpg', 2000, 1500)]); await hasta(() => M.libre && M.calendario && M.estiloUI && M.cobrosUI, 8000, 'los módulos');
    await abrirEditor('r1'); accion('cap', { id: 'r0' }); await espera(60); let l = await vkOye(async () => { mvClic(await hasta(() => q('.lb-panel [data-lb="crop"]'), 3000, '«Encuadrar»')); await hasta(() => ed().crop === 'r0', 2000, 'encuadrando'); }); igual(l, [], '«Encuadrar»');
    await vkPulsa('recorte', () => q('.lb-panel .btn[data-lb="crop"]'), 'sola', () => !ed().crop, { abierta: true }); accion('crop'); l = await vkOye(async () => { accion('crop'); await hasta(() => !ed().crop, 2000, 'fuera'); await espera(60); }); igual(l, [], 'un clic de la Mesa en «Listo»'); M.libre.cerrar();
    M.setEstado('r2', 'aprobado'); M._test.setDate('r2', M._in.madridISO('2026-11-03', '18:00')); await M.flush(); reloj('2026-11-05', '10:00');
    try {
      await revisarV(); (await hasta(() => q('.side > .cal .cvenc'), 3000, '«N vencidas»')).click(); await hasta(() => filaV('r2'), 3000, 'su fila'); enFilaV('r2', 'v-rep'); await espera(60); M._in.clearToasts(); vkPon(filaV('r2').querySelector('input[data-v="dia"]'), '2026-11-12');
      l = await vkPulsa('mover', () => filaV('r2').querySelector('[data-cal="v-rep-ok"]'), 'sola', () => String(slot('r2').date).startsWith('2026-11-12')); await hasta(() => /pasa al/.test(coToast()), 2000, 'su mensaje'); M._in.closeDetail();
    } finally { M._in.clearToasts(); relojVuelve(); }
    await vkCliente('estilo'); const p = await hasta(() => q('#ecp-estilo'), 3000, 'el estilo'); vkPon(p.querySelector('[name="sec-reglas"]') || p.querySelector('textarea'), 'JT607 regla'); l = await vkOye(async x => { mvClic(q('#ecp-estilo [data-est="guardar"]')); await hasta(() => x.some(y => y.forma), 4000, 'estilo: el visto'); await vkNada('estilo'); });
    igual(l.filter(x => x.forma).map(x => x.forma), ['sola'], 'estilo'); ok(json(await M.estilo.ver(CLIENTE)).includes('JT607 regla'), 'estilo: no se guarda'); ok(vkDetalle(), 'estilo: cierra'); M._in.closeDetail();
    await tableroContenido(); relojEn('2026-11-03T10:00:00+01:00');
    try { const e = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-11-05', que: 'Fotos JT607' }); await hasta(() => q(`.cont-izq .en-f[data-id="${e.id}"] [data-en="abrir"]`), 3000, 'su fila'); q(`.cont-izq .en-f[data-id="${e.id}"] [data-en="abrir"]`).click(); await hasta(() => scCampo('que'), 2000, 'sus campos'); vkPon(scCampo('cuanto'), '42 fotos'); await vkPulsa('entrega', () => q('.cont-izq [data-en="cerrar"]'), 'sola', () => !scCampo('que') && M._in.ent.get(e.id).cuanto === '42 fotos'); }
    finally { relojVuelve(); await M.updateClient(CLIENTE, { servicio: '' }); }
  }));

  prueba('JT608', 'Crear una tarea en la ventana del campo y «Marcar aprobada» (D-1203, D-1204): con el ratón, el visto; si falta para quién, nada; con Intro, la tarea nace sin moverse', NT_CON(MV(async () => {
    await ntAbre(); const i = ntCampo(), crea = () => ntPop().querySelector('[data-n="crear"]'); M.personal._p.vaciarNueva(true); i.value = 'Papel JT608'; i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(60);
    if (!ntOn('q').length) { const l = await vkOye(async () => { mvClic(crea()); await espera(120); }); igual(l, [], 'sin decir para quién'); ok(ntPop() && !(await vkTarea('Papel JT608')), 'se crea sin decirlo'); await espera(450); } await ntQuien('trabajo');
    await vkPulsa('crear', crea, 'larga', () => vkTarea('Papel JT608')); ok(!ntPop(), 'su ventana sigue'); ok(!ntCampo().value, 'el campo sigue escrito'); await espera(450);
    const l = await vkOye(async () => { await ntAbre(); await ntQuien('trabajo'); await ntCrea('Intro JT608'); await espera(80); }); igual(l, [], 'con Intro');
  })));

  prueba('JT609', 'Nada se mueve (D-1206) en lo que borra, cancela, avisa o pasa a otra cosa: se pulsa con el ratón y no se pide el visto', MV(async () => {
    await tablero([pub(1), pub(2)]); await poner('r1', [await foto('jt609.jpg')]); await hasta(() => M.carpetasUI && M.campanasUI && M.personal, 8000, 'los módulos'); const mudo = async (qué, abre, b, tras) => { await abre(); const x = await hasta(b, 4000, qué); const l = await vkOye(async () => { mvClic(x); await espera(120); ok(!vkCopias().length, qué + ': hay copia'); }); igual(l, [], qué); if (tras) await tras(); await espera(60); };
    let p; const repe = async () => { p = M.addFiles([await foto('jt609.jpg'), await foto('jt609b.jpg', 900, 1200, '#335577')], 'r2'); }; await mudo('saltar repetidas', repe, () => q('.detail:not([hidden]) [data-act="repe"][data-m="saltar"]'), () => p); igual(slot('r2').photos.length, 1, 'solo la que no estaba');
    const nuevo = async () => mcElegir('Nuevo cliente'); await mudo('siguiente', nuevo, () => q('.detail form.nctipos button[type="submit"]'), async () => M._in.closeDetail()); await mudo('la ×', nuevo, () => q('.detail:not([hidden]) .x'));
    await paginaAbierta(); const est = async () => M.personal._p.estadoPedir(CLIENTE, 'cancelado', { x: 400, y: 300 }); await mudo('cancelar el cambio de estado', est, () => qa('.pp-estq [data-q]').find(b => b.dataset.q !== 'si')); igual((await M.clients()).find(c => c.id === CLIENTE).estado || 'activo', 'activo', 'su estado'); paginaCerrada();
    const js = async f => (await (await W.fetch('../mesa/' + f, { cache: 'no-store' })).text()); const lleva = async f => [...(await js(f)).matchAll(/confirma\(/g)].length;   // uno nuevo se apunta aquí a propósito: dónde va el visto lo decide Kevin
    const C = {}; for (const f of ['descargar', 'revisar', 'web', 'copia', 'solomira', 'nube', 'finanzas', 'historias', 'diseno', 'informe', 'buscador', 'controles', 'entrada']) C[f] = await lleva(f + '.js'); igual(Object.entries(C).filter(([, n]) => n).map(([f]) => f), [], 'donde no va ninguno');
  }));

  prueba('JT610', 'Si no se guarda, no hay visto (D-1202): la ventana se queda con lo escrito y el fallo se dice en el acto; en cada forma: una ventana, una de las que cierran antes y una fila', MV(async () => {
    await tablero([pub(1)]); await hasta(() => M.campanasUI && M.personal && M.cobrosUI && M.sesiones, 8000, 'los módulos'); await sinTareas(); await M._test.cobBorrarTodo(); await M._test.campBorrarTodo(); relojEn('2026-11-20T10:00:00+01:00'); const sin = async (qué, b, no) => { const v = vkFalla(...no); try { const l = await vkOye(async x => { mvClic(b); await hasta(() => x.length && x.every(y => y.quitado || y.forma), 5000, qué + ': que se quite'); await vkNada(qué); }); igual(l.filter(x => x.forma), [], qué + ': hay visto'); } finally { v(); } };
    try {
      await paginaAbierta(); M.campanasUI.nueva({ cliente: CLIENTE }); const f = await hasta(() => q('.detail[data-dlg="cmp-nueva"] form.cmp-nf'), 3000, 'el diálogo'); vkPon(f.querySelector('#cmp-nf-nom'), 'Falla JT610'); vkPon(f.querySelector('#cmp-nf-fecha'), '2027-01-20'); await sin('campaña', f.querySelector('button[type="submit"]'), ['campanas']);
      ok(vkDetalle() ? q('#cmp-nf-nom').value === 'Falla JT610' : /./.test(coToast()), 'campaña: ni sigue abierta ni lo dice'); M._in.closeDetail(); igual(((await M._in.idbAll('campanas')) || []).length, 0, 'campaña: se guardó');
      await espera(450); await M.personal.nuevaSesion({ cliente: CLIENTE }); await sin('sesión', await hasta(() => q('.detail:not([hidden]) form button[type="submit"]'), 3000, 'el diálogo'), ['tareas']); igual(((await M._in.idbAll('tareas')) || []).length, 0, 'sesión: se guardó'); if (ppCard()) M.personal._p.cerrarCard(true); paginaCerrada();
      await espera(450); await M.cobros.cargar([{ id: 'jt610', cliente: CLIENTE, periodo: '2026-11', importe: 300, emitida: '2026-11-05', vence: '2026-11-25' }]); await vkCliente('cobros'); await sin('cobrada', await hasta(() => q('.detail tr.co-f[data-id="jt610"] [data-co="cobrada"]'), 4000, 'la factura'), ['cobros']); ok(q('.detail tr.co-f[data-id="jt610"] [data-co="cobrada"]') && !(await M._in.idbGet('cobros', 'jt610')).cobrada, 'cobrada: su botón se fue'); ok(vkDetalle(), 'cobrada: cierra');
    } finally { M._in.closeDetail(); M._in.clearToasts(); paginaCerrada(); await sinTareas(); await M._test.campBorrarTodo(); await M._test.cobBorrarTodo(); relojVuelve(); }
  }));

  prueba('JT611', 'Dos clics guardan una vez, y el segundo no pulsa lo que había debajo de la ventana (D-1203); un clic y un Intro, igual', MV(async () => {
    await tablero([pub(1)]); await hasta(() => M.campanasUI, 8000, 'campanas.js'); await M._test.campBorrarTodo(); const cuántas = async () => ((await M._in.idbAll('campanas')) || []).length;
    const abre = async n => { M.campanasUI.nueva({ cliente: CLIENTE }); const f = await hasta(() => q('.detail[data-dlg="cmp-nueva"] form.cmp-nf'), 3000, 'el diálogo'); vkPon(f.querySelector('#cmp-nf-nom'), n); vkPon(f.querySelector('#cmp-nf-fecha'), '2027-01-20'); return f.querySelector('button[type="submit"]'); };
    let debajo = 0; const t = D.createElement('button'); t.addEventListener('click', () => { debajo++; }); q('#mesa').append(t);
    try {
      await paginaAbierta(); let b = await abre('Dos clics JT611'); let l = await vkOye(async x => { mvClic(b); await espera(40); mvClic(b, 2); mvClic(t, 2); await hasta(() => x[0] && x[0].forma, 4000, 'el visto'); mvClic(t, 2); await vkNada('dos clics'); }); igual([l.length, debajo, await cuántas()], [1, 0, 1], 'dos clics: vistos, lo de debajo y campañas');
      await espera(450); mvClic(t); igual(debajo, 1, 'un clic de después no llega'); paginaCerrada(); await paginaAbierta(); b = await abre('Intro JT611'); l = await vkOye(async x => { mvClic(b); mvTecla(); if (b.isConnected && b.form && !b.disabled) b.form.requestSubmit(); await hasta(() => x[0] && x[0].forma, 4000, 'el visto'); await vkNada('clic e Intro'); }); igual([l.length, await cuántas()], [1, 2], 'un clic y un Intro');
    } finally { t.remove(); M._in.closeDetail(); paginaCerrada(); await M._test.campBorrarTodo(); }
  }));

  prueba('JT612', 'El visto es un adorno (D-1202): si su pieza falla o no está, se guarda y se cierra igual; si nadie lo confirma, la copia se quita sola; y un cambio que llega mientras la ventana se recoge sale pintado', MV(async () => {
    await tablero([pub(1), pub(2)]); await poner('r2', [await foto('jt612.jpg')]); const V = await hasta(() => W.VistoComun, 5000, 'visto.js'), cli = async () => (await M.clients()).find(c => c.id === CLIENTE).metricas, err = W.console.error; let errores = 0; W.console.error = () => { errores++; };
    const va = async qué => { await vkCliente(); vkPon(q('#ec-metricas'), 'https://ejemplo.test/' + qué); mvClic(vkGuardar()); await hasta(async () => (await cli()) === 'https://ejemplo.test/' + qué, 3000, qué + ': no se guarda'); await hasta(() => !vkDetalle(), 2000, qué + ': no cierra'); await vkNada(qué); await espera(450); };
    try {
      W.VistoComun = { version: 1, prepara() { throw new Error('roto JT612'); } }; await va('no-prepara'); W.VistoComun = { version: 1, prepara(o) { return { ...V.prepara(o), ya() { throw new Error('roto JT612'); } }; } }; await va('no-confirma'); ok(errores >= 2, 'no lo dice la consola'); W.VistoComun = undefined; await va('no-esta');
    } finally { W.VistoComun = V; W.console.error = err; }
    await vkCliente(); let c; const b = vkGuardar(), f = e => { c = M._in.confirma(b, { e }); }; b.addEventListener('click', e => { e.preventDefault(); f(e); }, { once: true }); mvClic(b); ok(c && c.tapa(), 'no se pone'); await hasta(() => !vkCopias().length, 1500, 'nadie lo confirma y se queda', true); ok(!c.viva(), 'sigue viva'); M._in.closeDetail(); await espera(450);
    await vkCliente(); vkPon(q('#ec-metricas'), 'https://ejemplo.test/llega'); const h0 = celda('r2').outerHTML; await vkOye(async x => { mvClic(vkGuardar()); await hasta(() => x[0] && x[0].forma, 3000, 'el visto'); M._test.setDate('r2', M._in.madridISO('2026-11-27', '18:00')); M._in.render(); ok(vkCopias().length === 1, 'repintar lo quita o lo dobla'); await vkNada('llega'); }); ok(String(slot('r2').date).startsWith('2026-11-27'), 'el cambio que llega se pierde: ' + slot('r2').date); ok(celda('r2').outerHTML !== h0, 'el cambio que llega no sale pintado'); await M.updateClient(CLIENTE, { metricas: '' });
  }));

  // en el iPhone: lo que se toca es un dedo (`detail` 1), la hoja se va del todo en el acto y se queda su copia (`.hoja-v`) con una `.ver` vacía, que tiene la barra de la app escondida
  const vkPide = (a, d = {}) => { const b = W.document.createElement('button'); b.dataset.a = a; Object.assign(b.dataset, d); W.document.querySelector('#movil #contenido').append(b); b.click(); b.remove(); };
  const vkHoja = s => W.document.querySelector('#movil .hoja' + (s ? '.on ' + s : '')), vkVer = () => W.document.querySelectorAll('#movil .ver').length, vkCola = () => Object.keys(W.localStorage).filter(k => /^mesa-movil-ops/.test(k)).map(k => W.localStorage.getItem(k)).join('');
  async function vkDedo(qué, abre, bot, forma, { antes, hecho, cola, tarde } = {}) {   // tarde: el visto sale cuando lo suyo se ha leído. La nube, con la demora de una red: si contesta en el acto, su «Guardado» cae encima del visto y lo quita (D-1205)
    await abre(); let b = await hasta(() => vkHoja(bot), 5000, qué + ': su hoja'); await espera(360); if (antes) { await antes(vkHoja()); await espera(60); b = vkHoja(bot); } ok(b && !b.disabled, qué + ': su botón está apagado'); const txt = b.textContent.trim(); sinAviso();
    const l = await vkOye(async x => {
      mvClic(b); mvClic(b, 2); if (tarde) { ok(!vkHoja() && vkCopias().length === 1, qué + ': la hoja, en el acto'); await hasta(() => x[0].forma || x[0].quitado, 3000, qué + ': el visto'); } igual([!!vkHoja(), x.length && x[0].forma], [false, forma], qué + ': la hoja se va y la forma, en el acto'); const c = vkCopias(); igual([c.length, c[0].querySelectorAll('.hoja-v').length, c[0].inert, vkVer()], [1, 1, true, 1], qué + ': la copia y su marca');
      if (cola) ok(cola.test(vkCola()), qué + ': el visto sale sin estar apuntado: ' + vkCola().slice(0, 300)); await vkNada(qué); igual(vkVer(), 0, qué + ': la marca se queda');
    });
    igual(l.map(x => [x.b, x.forma]), [[txt, forma]], qué); ok(l[0].ya - l[0].t0 < 200, qué + ': espera'); if (hecho) await hasta(hecho, 15000, qué + ': no queda guardado'); await hasta(() => !M.movil._ST.guardando, 15000, qué + ': guardando'); await espera(420); return l;
  }

  prueba('JT613', 'Confirmar en el iPhone (D-1203): «Guardar» de una tarea, del nombre, los clientes y la fecha de una sesión, y de la fecha de una publicación: lo suyo se apunta en el teléfono, la hoja se va en el acto y se recoge en su botón; dos toques guardan una vez', MV(async () => {
    const key = await tableroMovil(); await sinTareas(); await jwCli('sf-zeta', SG_Z); const t = await M.personal.tarea({ txt: 'Tarea JT613', fecha: '2026-11-10', clientes: [CLIENTE] }), s = await M.sesiones._test.crear({ txt: 'Sesión JT613', clase: 'fotovideo', fecha: '2026-11-24', hora: '09:30', clientes: [CLIENTE] }); const de = async id => (await M._in.idbGet('tareas', id)) || {};
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key); C.corte.demora = 250; relojEn('2026-11-10T10:00:00+01:00');
        try {
          await M.movil.releer(); await irMovil('#tareas/hoy', `#movil [data-a="tver"][data-id="${t.id}"]`); await vkDedo('tarea', () => clicCara(`#movil [data-a="tver"][data-id="${t.id}"]`), '[data-ed-a="guardar"]', 'larga', { antes: h => vkPon(h.querySelector('[data-ed="txt"]'), 'Otra JT613'), cola: /Otra JT613/, hecho: async () => (await de(t.id)).txt === 'Otra JT613' });
          await irMovil('#ses/' + s.id, '#movil .mv-ses-h h1'); await vkDedo('nombre', () => vkPide('sesnom'), '[data-sc-a="si"]', 'larga', { antes: h => vkPon(h.querySelector('[data-sc]'), 'Sesión dos JT613'), hecho: async () => (await de(s.id)).txt === 'Sesión dos JT613' });
          await vkDedo('clientes', () => vkPide('sesclis'), '[data-scl-a="si"]', 'larga', { antes: h => [...h.querySelectorAll('[data-scl]')].find(b => b.dataset.scl === 'sf-zeta').click(), hecho: async () => ((await de(s.id)).clientes || []).includes('sf-zeta') });
          await vkDedo('fecha de la sesión', () => vkPide('sesfecha'), '[data-a2="guardar"]', 'larga', { antes: h => h.querySelector('[data-dia="2026-11-25"]').click(), hecho: async () => (await de(s.id)).fecha === '2026-11-25' });
          await irMovil(`#pub/${key}/r1`, '#movil [data-a="fecha"]'); await vkDedo('fecha de la publicación', () => clicCara('#movil [data-a="fecha"]'), '[data-a2="guardar"]', 'larga', { antes: h => h.querySelector('[data-dia="2026-11-26"]').click(), hecho: async () => String(((await M._in.idbGet('boards', key)).slots.find(x => x.id === 'r1') || {}).date).startsWith('2026-11-26') });
          const n = ((await M._in.idbAll('tareas')) || []).filter(x => /JT613/.test(x.txt)).length; igual(n, 2, 'dos toques dejaron más de una');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); await M.removeClient('sf-zeta').catch(() => {}); }
  }));

  prueba('JT614', 'Confirmar en el iPhone, lo demás (D-1203): «Guardar» y «Añadir» de una campaña, «Pasar a …», «Marcar cobrada», «Efectivo», «Vence», «Ya está hecho» y «Crear» una sesión; el mensaje de que ha ido bien espera a que el visto se vaya', MV(async () => {
    const { id: cid, key } = await mvCmp(); await M._test.cobBorrarTodo(); await sinTareas(); relojEn('2027-01-10T10:00:00+01:00');
    await M.cobros.cargar(['a', 'b', 'c'].map((k, i) => ({ id: 'jt614-' + k, cliente: CLIENTE, periodo: `2026-1${i}`, importe: 300 + i, factura: 'JT-' + k, emitida: `2026-1${i}-20`, vence: `2027-01-0${5 + i}` })));
    await M._in.editarCliente(CLIENTE, o => ({ ...o, acuerdo: { pago: 'mensual', importe: 450, dia: 5, plazo: 15, renegociar: '2027-01-19' }, acuerdoAt: new Date(Date.now() - 60000).toISOString() })); await M._in.loadClients(); await CB().leer(true); const lid = CLIENTE + '-a1', co = async k => (await M._in.idbGet('cobros', 'jt614-' + k)) || {}, ca = async () => json(await M._in.idbGet('campanas', cid));
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key); C.corte.demora = 250;
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer(); await irMovil('#cmp/' + cid, '#movil [data-a="cmpnom"]');
          await vkDedo('nombre de la campaña', () => vkPide('cmpnom'), '[data-cn-a="si"]', 'larga', { antes: h => vkPon(h.querySelector('[data-cn="nombre"]'), 'Campaña JT614'), hecho: async () => /Campaña JT614/.test(await ca()) });
          await vkDedo('añadir', () => vkPide('cmpnuevo', { k: 'ent' }), '[data-cx-a="si"]', 'larga', { antes: h => vkPon(h.querySelector('input[type="text"]'), 'Cartel JT614'), hecho: async () => /Cartel JT614/.test(await ca()) });
          await irMovil('#hoy', `#movil .mv-dzw[data-dz="cob:jt614-c"]`); await zaAbre('cob:jt614-c'); await vkDedo('vence', () => zaToque(zaW('cob:jt614-c').querySelector('[data-a="dzcobvence"]')), '[data-a2="guardar"]', 'larga', { antes: h => h.querySelector('[data-dia="2027-01-20"]').click(), hecho: async () => (await co('c')).vence === '2027-01-20' });
          for (const [k, s, ef] of [['a', '[data-cb]', false], ['b', '[data-cb-e]', true]]) { const l = await vkDedo(ef ? 'efectivo' : 'cobrada', () => vkPide('cobros', { c: CLIENTE }), s, 'larga', { hecho: async () => (await co('a')).cobrada || (await co('b')).cobrada }); ok(l[0].sale, k + ': sin su salida'); }
          await hasta(async () => (await co('a')).cobrada === '2027-01-10' && (await co('b')).cobrada === '2027-01-10', 15000, 'las dos cobradas'); igual([(await co('a')).efectivo === true, (await co('b')).efectivo === true].sort(), [false, true], 'una en efectivo');
          await vkDedo('ya está hecho', () => vkPide('acuerdo', { id: lid, c: CLIENTE }), '[data-ac="hecho"]', 'larga', { tarde: true, hecho: async () => !json(await M._in.idbGet('clients', CLIENTE)).includes('2027-01-19') }).catch(e => { throw new Error('acuerdo: ' + e.message); });
          await vkDedo('pasar a', () => { W.location.hash = '#clientes'; return hasta(() => W.document.querySelector('#movil [data-a="cvista"]'), 5000, 'Clientes').then(() => { vkPide('cliest', { c: CLIENTE }); return hasta(() => vkHoja('[data-est="cancelado"]'), 4000, 'los estados'); }).then(async x => { await espera(360); x.click(); }); }, '[data-a2="si"]', 'larga', { hecho: async () => (await M._in.idbGet('clients', CLIENTE)).estado === 'cancelado' });
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); await M.estadoCliente(CLIENTE, 'activo').catch(() => {}); await M._in.editarCliente(CLIENTE, o => { const n = { ...o }; delete n.acuerdo; delete n.acuerdoAt; return n; }); await M._test.cobBorrarTodo(); await M._test.campBorrarTodo(); await sinTareas(); }
  }));

  prueba('JT615', 'El visto corto del iPhone (D-1203): «Listo» del filtro de Tareas, de para quién, de cuándo avisar y del aviso de una cosa; los dos primeros, también sin conexión', MV(async () => {
    const key = await tableroMovil(); await sinTareas(); await M.personal.tarea({ txt: 'Tarea JT615', fecha: '2026-11-10', clientes: [CLIENTE] });
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key); C.corte.demora = 250; relojEn('2026-11-10T10:00:00+01:00');
        try {
          await M.movil.releer(); await irMovil('#tareas/hoy', '#movil [data-a="tfil"]'); const l = await vkDedo('filtro', () => clicCara('#movil [data-a="tfil"]'), '[data-a2="listo"]', 'corta'); cerca(l[0].fin - l[0].ya, 540, 220, 'cuánto dura');
          await vkDedo('para quién', () => vkPide('ncliente'), '[data-a2="listo"]', 'corta'); W.location.hash = '#ajustes/avisos'; await espera(400); await vkDedo('cuándo avisar', () => vkPide('avcuando', { k: 'tar' }), '[data-av-a="listo"]', 'corta', { antes: h => { const b = [...h.querySelectorAll('button[data-op], [data-av-op], .op')].find(x => !x.classList.contains('on')); if (b) b.click(); } });
          C.corte.red = false; M.movil._ST.red = false; await irMovil('#tareas/hoy', '#movil [data-a="tfil"]'); await vkDedo('filtro sin conexión', () => clicCara('#movil [data-a="tfil"]'), '[data-a2="listo"]', 'corta'); C.corte.red = true; M.movil._ST.red = true;
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  }));

  prueba('JT616', 'En el iPhone no hay visto (D-1202, D-1206) si ya se sabe que no sube, si falta algo, con «Cancelar» o «Sin fecha», o si lo pulsa la Mesa; un aviso que cae encima de un visto lo quita', MV(async () => {
    const key = await tableroMovil(); await sinTareas(); const t = await M.personal.tarea({ txt: 'Tarea JT616', fecha: '2026-11-10', clientes: [CLIENTE] });
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key); C.corte.demora = 250; relojEn('2026-11-10T10:00:00+01:00');
        const ver = `#movil [data-a="tver"][data-id="${t.id}"]`, abre = async v => { clicCara(ver); const h = await hojaCara('[data-ed-a="guardar"]', 'su hoja'); await espera(360); if (v != null) vkPon(h.querySelector('[data-ed="txt"]'), v); return h.querySelector('[data-ed-a="guardar"]'); }, mudo = async (qué, f) => { const l = await vkOye(async () => { await f(); await espera(120); ok(!vkCopias().length && !vkVer(), qué + ': hay copia'); }); igual(l.filter(x => x.forma), [], qué); };
        try {
          await M.movil.releer(); await irMovil('#tareas/hoy', ver); let b = await abre('   '); await mudo('sin texto', () => mvClic(b)); ok(vkHoja(), 'sin texto: se cierra'); await mudo('la × o Cancelar', async () => { M.movil._cerrar ? M.movil._cerrar() : W.document.querySelector('#movil .velo').click(); }); const si = vkHoja('[data-desc="si"]'); if (si) mvClic(si); await hasta(() => !vkHoja(), 3000, 'fuera'); await espera(420);
          b = await abre('Otra JT616'); await mudo('un clic de la Mesa', () => b.click()); await hasta(async () => ((await M._in.idbGet('tareas', t.id)) || {}).txt === 'Otra JT616', 15000, 'un clic de la Mesa no guarda'); await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await espera(420);
          b = await abre('Sin red JT616'); C.corte.red = false; M.movil._ST.red = false; await mudo('sin conexión', () => mvClic(b)); ok(avisoCara(), 'sin conexión: no lo dice'); C.corte.red = true; M.movil._ST.red = true; if (vkHoja()) { const x = vkHoja('[data-ed-a="no"]') || W.document.querySelector('#movil .velo'); x.click(); const d = await hasta(() => vkHoja('[data-desc="si"]') || !vkHoja(), 3000, 'cerrar'); if (d !== true) d.click(); await hasta(() => !vkHoja(), 3000, 'fuera, 2'); } await espera(420);
          await hasta(() => W.document.querySelector(ver), 5000, 'su fila'); b = await abre('Con aviso JT616'); await vkOye(async x => { mvClic(b); igual(x[0].forma, 'larga', 'con aviso'); const r = vkCopias()[0]; ok(r, 'sin copia'); M._in.pisaVisto(); await hasta(() => !vkCopias().length && !vkVer(), 500, 'lo que lo tapa no lo quita', true); });
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  }));

  prueba('JT617', 'El dibujo del visto (D-1202): un botón con borde se hace un círculo del color de su letra y uno lleno, del suyo; la copia va a la altura de su ventana y no oscurece la barra de Finanzas; «reducir movimiento» enseña el visto sin recoger nada', MV(async () => {
    await tablero([pub(1)]); await hasta(() => W.VistoComun && M.cobrosUI, 8000, 'visto.js'); await M._test.cobBorrarTodo(); relojEn('2026-11-20T10:00:00+01:00'); const fondo = () => [...new Set(W.document.getAnimations().filter(a => a.effect.target && a.effect.target.closest('[data-visto]')).flatMap(a => a.effect.getKeyframes().map(k => k.backgroundColor)).concat([...W.document.querySelectorAll('[data-visto] *')].map(n => W.getComputedStyle(n).backgroundColor)).filter(c => c && !/, 0\)$|transparent/.test(c)))], rgb = c => { const e = D.createElement('i'); e.style.color = c; q('#mesa').append(e); const v = W.getComputedStyle(e).color; e.remove(); return v; };
    try {
      await M.cobros.cargar([{ id: 'jt617', cliente: CLIENTE, periodo: '2026-11', importe: 300, emitida: '2026-11-05', vence: '2026-11-25' }]); await vkCliente('cobros'); const b = await hasta(() => q('.detail tr.co-f[data-id="jt617"] [data-co="cobrada"]'), 4000, 'la factura'), letra = W.getComputedStyle(b).color, papel = W.getComputedStyle(b).backgroundColor; ok(parseFloat(W.getComputedStyle(b).borderTopWidth) > 0, 'ya no lleva borde: otro botón para esta prueba');
      mvClic(b); await hasta(() => vkCopias().length, 3000, 'el visto'); const f = fondo().map(rgb); await vkNada('cobrada'); ok(f.includes(rgb(letra)) && !f.includes(rgb(papel)), `con borde: ${f} · su letra ${letra} · su papel ${papel}`); M._in.closeDetail(); await espera(450);
      M._test.barra(232); await vkCliente(); const d = q('.detail:not([hidden])'), z = W.getComputedStyle(d).zIndex; mvClic(vkGuardar()); const c = await hasta(() => vkCopias()[0], 3000, 'la copia'); igual([W.getComputedStyle(c).clipPath.replace(/ 0px\)$/, ')').includes('232px'), +W.getComputedStyle(c).zIndex >= +z || z === 'auto'], [true, true], 'la barra y la altura: ' + W.getComputedStyle(c).clipPath + ' · ' + W.getComputedStyle(c).zIndex + ' · ' + z); await vkNada('con barra');
      await espera(450); await vkCliente(); const n0 = q('.detail:not([hidden])').querySelectorAll('.mx-sel').length, b2 = vkGuardar(); ok(n0, 'sin desplegables: otra ventana para esta prueba'); b2.textContent = 'Guardar los cambios'; mvClic(b2); const c2 = await hasta(() => vkCopias()[0], 3000, 'la copia, 2'); await espera(60); igual(c2.querySelectorAll('.mx-sel').length, n0, 'un desplegable se dibuja dos veces en la copia');
      const pal = [...c2.querySelectorAll('span')].find(x => x.style.gridArea && /Guardar/.test(x.textContent)); ok(pal && W.getComputedStyle(pal).whiteSpace === 'nowrap', 'su palabra se parte en dos líneas'); await vkNada('los desplegables');
    } finally { M._test.barra(0); M._in.closeDetail(); await M._test.cobBorrarTodo(); relojVuelve(); }
  }));

  prueba('JT618', 'Crear desde el iPhone (D-1203): «Listo» de para quién hace nacer la tarea, con el visto corto, y «Crear» una sesión, con el entero; dos toques crean una', MV(async () => {
    const key = await tableroMovil(); await sinTareas(); await M.personal.nuevoEsporadico('Taller JT618'); paginaCerrada(); const esp = (await vkTarea('Taller JT618')).id, cuántas = async t => ((await M._in.idbAll('tareas')) || []).filter(x => x.txt === t).length;
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key); C.corte.demora = 250; relojEn('2026-11-10T10:00:00+01:00');
        try {
          await M.movil.releer(); await irMovil('#tareas/hoy', '#movil .mv-nb [data-nueva]'); gdEscribe('Quién JT618'); let l = await vkDedo('para quién', l8Quien, '[data-de="listo"]', 'corta', { hecho: async () => (await cuántas('Quién JT618')) === 1 }); await jvListo();
          await irMovil('#esp/' + esp, '#movil [data-a="espnuevo"]'); l = await vkDedo('crear una sesión', async () => { clicCara('#movil [data-a="espnuevo"]'); (await hasta(() => vkHoja('[data-en="sesion"]'), 4000, '«Nuevo»')); await espera(360); vkHoja('[data-en="sesion"]').click(); }, '[data-ct-a]:not([data-ct-a="no"])', 'larga', { antes: h => vkPon(h.querySelector('[data-ct="txt"]'), 'Sesión JT618'), hecho: async () => (await cuántas('Sesión JT618')) === 1 });
          await espera(600); igual([await cuántas('Quién JT618'), await cuántas('Sesión JT618')], [1, 1], 'dos toques crean más de una');
          // un enlace que llega mientras la hoja se recoge (un aviso tocado) lleva a su sitio
          const t = (await vkTarea('Quién JT618')).id, ver = `#movil [data-a="tver"][data-id="${t}"]`; await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await irMovil('#tareas/hoy', ver); clicCara(ver); const h = await hojaCara('[data-ed-a="guardar"]', 'su hoja'); await espera(360); vkPon(h.querySelector('[data-ed="txt"]'), 'Enlace JT618');
          await vkOye(async x => { mvClic(h.querySelector('[data-ed-a="guardar"]')); ok(x[0].forma === 'larga', 'sin visto'); W.location.hash = `#pub/${key}/r1`; await hasta(() => W.document.querySelector('#movil [data-a="fecha"]'), 6000, 'el enlace se pierde'); await vkNada('el enlace'); ok(!vkVer() && !vkHoja(), 'queda algo encima'); }); await hasta(() => cuántas('Enlace JT618').then(n => n === 1), 15000, 'lo que se guardaba se pierde');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  }));

  prueba('JT619', '«Listo» de «¿Para quién?» espera a que se guarde (D-1202): si falla, sin visto y lo dice; y un menú que se está yendo ya no es un menú abierto', NT_CON(MV(async () => {
    const t = await M.personal.tarea({ txt: 'Falla JT619', fecha: '2026-11-24' }); await M.personal.render(); await M.personal._p.cargarTK(); M.personal._p.abrirCard(t.id); const abre = async () => { (await hasta(() => q('.pp-card button.pp-ccli') || q('.pp-card .pp-cqz'), 3000, 'su cliente')).click(); await hasta(dqPop, 2000, 'para quién'); if (!dqFila('sf-zeta').offsetParent && dqBoton('s-trabajo')) { dqBoton('s-trabajo').click(); await espera(40); } dqFila('sf-zeta').click(); await espera(60); };
    await espera(450); await abre(); M._in.clearToasts(); const v = vkFalla('tareas'); let l; try { l = await vkOye(async x => { mvClic(dqBoton('listo')); await hasta(() => x.length && (x[0].quitado || x[0].forma), 5000, 'que se quite'); await vkNada('falla'); await hasta(() => /No se pudo/.test(coToast()), 3000, 'que lo diga'); }); } finally { v(); }
    igual(l.filter(x => x.forma), [], 'hay visto y no se guardó'); ok(!json(await vkTarea('Falla JT619')).includes('sf-zeta'), 'se guardó'); await espera(450); M._in.clearToasts();
    await abre(); await vkPulsa('sin fallo', () => dqBoton('listo'), 'corta', async () => json(await vkTarea('Falla JT619')).includes('sf-zeta'), { abierta: true }); M.personal._p.cerrarCard(true);
    const js = async f => (await (await W.fetch('../mesa/' + f, { cache: 'no-store' })).text()); for (const f of ['descargar.js', 'libre.js']) { const x = await js(f); ok(!/querySelector\('\.cpmenu'\)/.test(x) && x.includes('.cpmenu:not([data-visto] *)'), f + ' toma el dibujo por un menú abierto'); }
  })));

  prueba('JT620', 'El mensaje de que ha ido bien no se pierde mientras se va el visto (D-1204): «Aprobada.» de un entregable aunque llegue otro paso, y su «Deshacer» deshace lo suyo; y «Mover» a la fecha que tenía al nacer, escrita de otra forma', MV(IM1_CON(async () => {
    await tablero([pub(1), pub(2)]); M.setEstado('r2', 'aprobado'); M._test.setSlot('r2', { notionDate: '2026-11-12T18:00:00.000+01:00', date: M._in.madridISO('2026-11-03', '18:00') }); await M.flush(); await M.campanas.cargar([{ id: 'ca-jt620', cliente: CLIENTE, nombre: 'Campaña JT620', ancla: { fecha: '2026-12-10' }, entregables: [{ nombre: 'Cartel JT620', d: 0, estado: 'aprobar' }] }]);
    const t = await M.personal.tarea({ txt: 'Otra JT620', fecha: '2026-11-24' }), est = async () => (await M._in.idbGet('campanas', 'ca-jt620')).entregables[0].estado, fila = () => im3a('.pt-ef').find(f => f.textContent.includes('Cartel JT620')); await im4Abre(); ok(fila(), 'el entregable no está'); M._in.clearToasts(); await M.personal._p.cargarTK();
    await vkOye(async x => { mvClic(fila().querySelector('[data-pp="pt-vapr"]')); await hasta(() => x.length && x[0].forma, 4000, 'el visto'); const u = M.personal._test.H().u; await M.personal._p.cambiar(t.id, r => { r.txt = 'Otra JT620 b'; return r; }); igual(M.personal._test.H().u, u + 1, 'otro paso: no lo hay'); await hasta(() => /Aprobada\./.test(im4Av()), 3000, '«Aprobada.» se pierde'); await vkNada('aprobada'); }); igual(await est(), 'aprobado', 'no se aprueba');
    qa('.toasts .toast button').find(b => /Deshacer/.test(b.textContent)).click(); await hasta(async () => (await est()) === 'aprobar', 4000, 'su «Deshacer»'); ok(await vkTarea('Otra JT620 b'), 'deshace lo otro'); paginaCerrada(); await espera(450); relojVuelve(); reloj('2026-11-05', '10:00');
    try {
      await revisarV(); (await hasta(() => q('.side > .cal .cvenc'), 3000, '«N vencidas»')).click(); await hasta(() => filaV('r2'), 3000, 'su fila'); enFilaV('r2', 'v-rep'); await espera(60); M._in.clearToasts(); vkPon(filaV('r2').querySelector('input[data-v="dia"]'), '2026-11-12');
      await vkPulsa('mover', () => filaV('r2').querySelector('[data-cal="v-rep-ok"]'), 'sola', () => String(slot('r2').date).startsWith('2026-11-12')); ok(/\+01:00$/.test(slot('r2').date), 'no vuelve a la suya: ' + slot('r2').date); await hasta(() => /pasa al/.test(coToast()), 2000, 'su mensaje se pierde'); M._in.closeDetail();
    } finally { M._in.clearToasts(); relojVuelve(); await M._test.campBorrarTodo(); }
  })));

  prueba('JT621', 'Lo de siempre, igual mientras se va el visto (D-1202): ⌘Z nada más confirmar deshace eso y no sale su mensaje; el foco queda donde con un clic de la Mesa; Esc cierra la ventana de verdad; y la copia no pasa por encima de la barra de Finanzas', MV(async () => {
    await tablero([pub(1), pub(2)]); await hasta(() => M.calendario, 8000, 'calendario.js'); M.setEstado('r2', 'aprobado'); const de = M._in.madridISO('2026-11-03', '18:00'), tec = (key, o) => (D.activeElement || D.body).dispatchEvent(new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o })); M._test.setDate('r2', de); await M.flush(); reloj('2026-11-05', '10:00');
    const abre = async () => { (await hasta(() => q('.side > .cal .cvenc'), 3000, '«N vencidas»')).click(); await hasta(() => filaV('r2'), 3000, 'su fila'); enFilaV('r2', 'v-rep'); await espera(60); M._in.clearToasts(); vkPon(filaV('r2').querySelector('input[data-v="dia"]'), '2026-11-12'); return filaV('r2').querySelector('[data-cal="v-rep-ok"]'); };
    try {
      await revisarV(); let b = await abre(); await vkOye(async x => { mvClic(b); ok(x[0].forma === 'sola' && String(slot('r2').date).startsWith('2026-11-12'), 'no se mueve'); tec('z', { metaKey: true }); await hasta(() => slot('r2').date === de, 1500, '⌘Z no deshace lo que se acaba de confirmar'); await vkNada('⌘Z'); await espera(60); ok(!/pasa al/.test(coToast()), 'dice que pasa y ya se ha deshecho: ' + coToast()); });
      M._in.closeDetail(); await espera(450); b = await abre(); await vkOye(async x => { mvClic(b); ok(vkCopias().length === 1, 'sin copia'); tec('Escape'); await hasta(() => !vkDetalle(), 600, 'Esc no cierra la de verdad', true); await vkNada('Esc'); });
    } finally { M._in.closeDetail(); M._in.clearToasts(); relojVuelve(); }
    const quién = () => { const a = D.activeElement; return a === D.body ? 'nada' : a.tagName + '.' + a.className + '#' + a.id; }, foco = async pulsa => { await espera(450); await vkCliente(); vkPon(q('#ec-metricas'), 'https://ejemplo.test/' + (pulsa === mvClic ? 'raton' : 'mesa')); q('#ec-metricas').focus(); pulsa(vkGuardar()); await hasta(() => !vkDetalle(), 3000, 'no cierra'); await vkNada('foco'); await espera(60); return quién(); };
    const f0 = await foco(b => b.click()); igual(await foco(mvClic), f0, 'el foco');
    const A = M._in.anchura, b0 = A.barra(); try { A.poner(60); await espera(450); await vkCliente(); vkPon(q('#ec-metricas'), 'https://ejemplo.test/barra'); mvClic(vkGuardar()); const c = await hasta(() => vkCopias()[0], 3000, 'la copia'); ok(/^inset\(0(px)? 0(px)? 0(px)? 60px\)$/.test(W.getComputedStyle(c).clipPath), 'se pinta encima de la barra: ' + W.getComputedStyle(c).clipPath); await vkNada('la barra'); } finally { A.poner(b0); }
  }));
  // ---- /movimientos-tarjeta-filtros · lote 4 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
