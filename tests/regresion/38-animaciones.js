'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js

  // ---- animaciones (D-1102 a D-1114) ---- lo que se mueve al cambiar algo. Lo que se prueba: que la Mesa no espera a ningún movimiento (lo que
  // hay, está en el acto), cuál se pide y cuánto dura, que con el teclado no se mueve, y que no deja nada detrás.
  const MV = fn => async () => { mvSe = true; mvQuieta(); try { await fn(); } finally { mvSe = false; mvQuieta(); } };   // en el resto de la batería, apagado
  const mvRaton = () => D.documentElement.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
  const mvTecla = () => D.documentElement.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  // lo que se pide mover desde aquí: la clase de cada cosa, qué cambia y en cuánto. Se apunta al pedirlo: con el Mac cargado, mirar después llegaba tarde
  async function mvOye(fn) {
    const P = W.Element.prototype, a0 = P.animate, l = [];
    P.animate = function (k, o) { const c = typeof this.className === 'string' ? this.className : ''; l.push({ c: '.' + (c || this.localName).split(' ').join('.') + (o.pseudoElement || ''), k: [...new Set(k.flatMap(x => Object.keys(x)))].filter(x => !/^(offset|easing)$/.test(x)).sort().join('+'), ms: o.duration, de: k[0], el: this }); const an = a0.apply(this, arguments); l[l.length - 1].an = an; return an; };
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

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
