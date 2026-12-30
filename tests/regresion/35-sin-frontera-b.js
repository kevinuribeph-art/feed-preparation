'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  prueba('JT5', 'Varios avisos a medida en una cosa (los hace el iPhone), en el globo del Mac (D-859): el primero en «Personalizado» y los demás cada uno en su fila, con su momento; cambiar otra cosa no pierde ninguno; se quita solo el que se desmarca; abrir y cerrar no escribe; cuentan para los seis; con uno solo, como siempre', async () => {
    await hasta(() => M.avisosUI, 8000, 'avisos.js');
    await siCon(async () => {
      const A = { n: 2, u: 'd', h: '18:00' }, B = { n: 5, u: 'h' }, C = { n: 2, u: 's', h: '10:00' }, t = await M.personal.tarea({ txt: 'JT5', fecha: '2026-11-24', hora: '09:30' }), ref = 'tar|' + t.id; ok((await M.avisos.cosa(ref, ['1h', A, B, C])).ok, 'los cuatro');
      const chip = () => q(`.pp-card .av-fila[data-av-ref="${ref}"]`), abre = async () => { chip().click(); await hasta(() => q('.av-pop'), 2000, 'el globo'); }, marca = k => q(`.av-pop [data-av-op="${k}"]`).click(), listo = async () => { q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre'); }, si = () => siOps(q('.av-pop')).filter(x => x[1] === 'true').map(x => x[0]), at = async () => (await M._in.idbGet('avisos', 'c|' + ref)).at;
      await M.personal._p.cargarTK(); M.personal._p.abrirCard(t.id); await hasta(chip, 3000, 'su chip'); await abre(); igual(si(), ['1 h antes Mar 24 nov · 08:30', '5 h antes Mar 24 nov · 04:30', '2 semanas antes, a las 10:00 Mar 10 nov · 10:00', 'Personalizado Dom 22 nov · 18:00'], 'lo que enseña'); igual(q('.av-pop [data-av-pz="n"]').value, '2', 'el primero, para cambiarlo');
      const a0 = await at(); await listo(); igual(await at(), a0, 'abrir y cerrar escribió');
      await abre(); marca('3h'); await listo(); await hasta(() => (M.avisos.propio(ref) || []).includes('3h'), 3000, 'no se guardó'); igual(M.avisos.propio(ref), ['1h', '3h', A, B, C], 'al marcar otra se pierde alguno');
      await abre(); marca('1d'); igual([siOps(q('.av-pop')).filter(x => x[1] === 'false').every(x => x[2]), mvTxt(q('.av-pop .av-max'))], [true, 'Como mucho 6.'], 'no cuentan para los seis'); marca('o0'); igual([q('.av-pop [data-av-op="o0"]').getAttribute('aria-checked'), W.document.activeElement === q('.av-pop [data-av-op="o0"]'), !!q('.av-pop .av-max')], ['false', true, false], 'al desmarcar, sigue ahí y con el foco'); await listo(); await hasta(() => (M.avisos.propio(ref) || []).includes('1d'), 3000, 'no se guardó'); igual(M.avisos.propio(ref), ['1h', '3h', '1d', A, C], 'se quita solo ese');
      await abre(); marca('pz'); await listo(); await hasta(() => (M.avisos.propio(ref) || []).length === 4, 3000, 'no se guardó'); igual(M.avisos.propio(ref), ['1h', '3h', '1d', C], 'sin el primero, queda el otro'); await abre(); igual([!!q('.av-pop [data-av-op="o0"]'), q('.av-pop [data-av-op="pz"]').getAttribute('aria-checked'), siOps(q('.av-pop')).length], [false, 'true', 7], 'con uno solo, como siempre'); M.avisosUI.cerrar(); M.personal._p.cerrarCard(true);
    });
  });

  // ---- sin-frontera · lote 8 ----
  // Las tareas personales en el iPhone (D-860 a D-865): la fila, «Personal» en el filtro, «¿Personal o trabajo?» al crear, varios clientes tocando y la ficha
  const l8Hoja = () => mvTxt(W.document.querySelector('#movil .hoja.on h2')), l8Ops = () => JSON.parse(sfOps()).flatMap(x => JSON.parse(x[1])), l8Hay = async () => (await M._in.idbAll('tareas')).filter(t => !t.tipo || t.tipo === 'tarea').length;
  const l8Burb = () => [...W.document.querySelectorAll('#movil .hoja .mv-bu')].map(b => mvTxt(b.querySelector('span:last-child')));
  const l8Preg = async () => { gdIntro(); await hasta(() => W.document.querySelector('#movil .hoja.on [data-de="personal"]'), 3000, '«¿Personal o trabajo?»'); await espera(60); };
  const l8Quien = async () => { await l8Preg(); clicCara('#movil .hoja.on [data-de="trabajo"]'); await hasta(ruCol, 2500, 'la rueda «¿Para quién?»'); await espera(430); };
  const l8Lista = async () => { clicCara('#movil .hoja.on [data-de="listo"]'); await ruCierra('«Listo»'); };
  const l8Nace = async txt => { const t = await hasta(async () => (await tareaDe(txt))[0], 15000, 'la tarea ' + txt); await jvListo(); return t; };
  const l8De = t => [[].concat(sgQ(t)).join('|'), t.cliente || '', t.clientes || null, t.personal === true];
  const l8Icono = async () => { gdFoco(); clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(ruHoja, 2500, 'la hoja del icono'); await espera(80); };
  const l8Seg = async v => { clicCara(`#movil .hoja.on [data-dq="${v}"]`); await espera(80); if (v === 'trabajo') { await hasta(ruCol, 2500, 'la rueda, en «Trabajo»'); await espera(60); } };
  const l8SegVe = () => { const b = W.document.querySelector('#movil .hoja [data-dq][aria-checked="true"]'); return b && b.dataset.dq; };
  const l8Chip = () => { const c = W.document.querySelector('#movil .mv-nb[data-nb="t"] .nueva-meta [data-a="ncliente"]'); return c ? mvTxt(c.querySelector('span:last-child')) : null; };
  const l8En = (fn, l = sgT3()) => sfCon(l, fn);

  prueba('SF120', 'La fila de una tarea en el iPhone (D-860): una personal, sin nada debajo; una de trabajo, el maletín y su cliente, sin su inicial; de varios, sus nombres con « · »; sin cliente, «Trabajo»; las subtareas, igual en las dos; una hecha, como siempre; a 320 px nada se sale y el maletín no se aplasta', async () => {
    await l8En(async () => {
      const deb = id => { const c = sgFila(id).closest('.tarea'), tm = c.querySelector('.tm'); return [tm ? mvTxt(tm).replace(/\s*·\s*/g, ' · ') : null, !!c.querySelector('.mv-trab svg'), !!c.querySelector('.tm .av')]; };
      igual(['tksg0personal', 'tksg0deuno', 'tksg0dedos', 'tksh0nadie', 'tksh0persub'].map(deb), [[null, false, false], [NOMBRE, true, false], [SG_DOS, true, false], ['Trabajo', true, false], ['1/2', false, false]], 'lo de debajo');
      ok(!W.document.querySelector('#movil main .tarea [data-id="tksh0hecha"]') || !sgFila('tksh0hecha').closest('.tarea').querySelector('.mv-trab'), 'una hecha lleva el maletín');
      for (const w of [375, 320]) { await ruTam(w, 667); ok(W.document.documentElement.scrollWidth <= W.innerWidth, `a ${w} se sale de lado`); const c = sgFila('tksh0larga').closest('.tarea'), b = c.getBoundingClientRect(), s = c.querySelector('.mv-trab svg').getBoundingClientRect(), n = c.querySelector('.mv-trab>span').getBoundingClientRect(); ok(n.right <= b.right + 1 && s.width >= 10 && Math.abs(s.width - s.height) < 1 && s.right <= n.left, `a ${w}, el maletín aplastado o los nombres fuera: ` + json([s, n, b])); }
    }, [...sgT3(), { id: 'tksh0nadie', txt: 'SH sin nadie', fecha: '2026-11-05' }, { id: 'tksh0persub', txt: 'SH personal con pasos', fecha: '2026-11-05', personal: true, subtareas: [{ id: 'a', txt: 'uno', hecha: true }, { id: 'b', txt: 'dos', hecha: false }] }, { id: 'tksh0larga', txt: 'SH larga', fecha: '2026-11-05', cliente: 'sf-largo', clientes: ['sf-largo', CLIENTE, 'sf-zeta', 'sf-nada'] }, { id: 'tksh0hecha', txt: 'SH hecha', fecha: '2026-11-05', cliente: CLIENTE, hecha: '2026-11-05T07:30:00.000Z' }]);
  });

  prueba('SF121', '«Personal» en el filtro de Tareas (D-861): justo detrás de «Todos», con la persona, y solo si hay alguna; enseña solo las personales; aunque se quede sin ninguna sigue puesto y se puede quitar; un cliente que se llame «Personal» es otra cosa', async () => {
    await l8En(async () => {
      await sfAbre(); igual([ruOps().map(ruTx).slice(0, 2), !!ruOps()[1].querySelector('.r-antes svg'), ruOps().map(ruTx).filter(x => x === 'Personal').length], [['Todos', 'Personal'], true, 1], 'la rueda del filtro'); await sfListo();
      await sfElige('Personal'); igual(sfVe(), ['SG personal'], 'con «Personal»'); await sfElige(SG_Z); igual(sfVe(), ['SG de dos'], 'con un cliente');
      await sfElige('Personal'); const L = M.movil._L, g = L.tareas; L.tareas = g.filter(x => !x.personal); await M.movil.pintar(); await espera(60); igual([sfDice(), sfVe()], ['Personal', []], 'sin ninguna, se quitó solo'); await sfElige('Todos'); await sfAbre(); ok(!ruOps().map(ruTx).includes('Personal'), 'sin ninguna, se ofrece'); await sfListo(); L.tareas = g; await M.movil.pintar(); await espera(60);
      const z = M._in.CL.find(c => c.id === 'sf-zeta'), n = z.name; z.name = 'Personal';
      try { await M.movil.pintar(); await espera(60); await sfAbre(); const l = ruOps(); igual(l.map(ruTx).filter(x => x === 'Personal').length, 2, 'el cliente y las personales'); l[1].click(); await espera(420); await sfListo(); igual(sfVe(), ['SG personal'], 'la primera no son las personales'); await sfAbre(); ruOps().map((o, i) => [o, i]).filter(([o]) => ruTx(o) === 'Personal').pop()[0].click(); await espera(420); await sfListo(); igual(sfVe(), ['SG de dos'], 'la segunda no es el cliente'); } finally { z.name = n; await M.movil.pintar(); }
    });
  });

  prueba('SF122', 'Intro sin haber dicho para quién (D-862): «¿Personal o trabajo?», con dos botones de más de 44 px; hasta contestar no se guarda nada; «Personal» la guarda con el día de su parte y sin cliente, en la cola que lo sabe decir, vacía la barra y devuelve el foco a su campo', async () => {
    await l8En(async C => {
      const n0 = await l8Hay(), o0 = sfOps(); gdEscribe('SH122 comprar pan'); await l8Preg();
      const b = [...ruHoja().querySelectorAll('[data-de]')]; igual([l8Hoja(), b.map(mvTxt), ruHoja().getAttribute('aria-label')], ['¿Personal o trabajo?', ['Personal', 'Trabajo'], '¿Personal o trabajo?'], 'la pregunta');
      { const [p, t] = b.map(x => x.getBoundingClientRect()); ok(p.height >= 44 && p.width >= 120 && Math.abs(p.width - t.width) < 1 && Math.abs(p.top - t.top) < 1 && p.right < t.left, 'los dos botones: ' + json([p, t])); } ok(!!b[0].querySelector('svg') && !!b[1].querySelector('svg'), 'sin sus iconos');
      igual([await l8Hay(), sfOps(), gdIn().value], [n0, o0, 'SH122 comprar pan'], 'preguntar ya ha guardado algo');
      C.corte.demora = 300; clicCara('#movil .hoja.on [data-de="personal"]'); await espera(40); igual(gdCola('mesa-movil-ops14').map(o => [o.campo, o.valor.personal, o.valor.fecha, 'cliente' in o.valor || 'clientes' in o.valor]), [['tareaCrear', true, '2026-11-05', false]], 'su operación'); C.corte.demora = 0;
      const t = await l8Nace('SH122 comprar pan'); igual([l8De(t), t.fecha, await l8Hay()], [['personal', '', null, true], '2026-11-05', n0 + 1], 'la guardada'); igual([gdIn().value, !!ruHoja()], ['', false], 'la barra o la hoja');
      await hasta(() => W.document.activeElement === gdIn(), 2000, 'el foco no vuelve al campo'); ok(gdVe(), 'los tipos se han plegado'); ok(sfVe().includes('SH122 comprar pan') && !sgCn(t.id).length, 'su fila');
    });
  });

  prueba('SF123', '«Trabajo» y «¿Para quién?» (D-862, D-863): la misma hoja; tocar un nombre lo pone arriba y lo marca, otro se suma, y tocar uno marcado lo quita; se guardan en el orden en que se tocaron; de uno, como siempre; sin marcar a nadie, sin cliente, esté quien esté en el centro (D-884); «Sin cliente» es la primera y los quita todos', async () => {
    await l8En(async () => {
      gdEscribe('SH123 dos'); await l8Preg(); const h = ruHoja(); clicCara('#movil .hoja.on [data-de="trabajo"]'); await hasta(ruCol, 2500, 'la rueda'); await espera(430);
      igual([ruHoja() === h, l8Hoja(), h.getAttribute('aria-label'), ruVe(), ruTx(ruOps()[0]), l8Burb(), ruMarcas(), mvTxt(h.querySelector('.pie'))], [true, '¿Para quién?', '¿Para quién?', 'Sin cliente', 'Sin cliente', [], [], 'Listo'], 'recién abierta'); ok(/Toca un nombre/.test(mvTxt(h.querySelector('.mv-burb'))), 'no dice qué hacer');
      await ruToca(SG_Z); igual([l8Burb(), ruMarcas()], [[SG_Z], [SG_Z]], 'uno'); await ruToca(NOMBRE); igual([l8Burb(), ruMarcas().sort()], [[SG_Z, NOMBRE], [NOMBRE, SG_Z].sort()], 'dos'); await ruToca(SF_L); await ruToca(SF_L); igual(l8Burb(), [SG_Z, NOMBRE], 'puesto y quitado');
      await ruGira('Cliente sin tareas'); igual(l8Burb(), [SG_Z, NOMBRE], 'girar pone o quita'); sinAviso(); await l8Lista(); { const t = await l8Nace('SH123 dos'); igual(l8De(t).slice(1), ['sf-zeta', ['sf-zeta', CLIENTE], false], 'la de dos'); igual(sgCn(t.id), [`${SG_Z} · ${NOMBRE}`], 'su fila'); }
      gdEscribe('SH123 uno'); await l8Quien(); await ruToca(SG_Z); await l8Lista(); igual(l8De(await l8Nace('SH123 uno')), ['sf-zeta', 'sf-zeta', null, false], 'la de uno');
      gdEscribe('SH123 centro'); await l8Quien(); ruPon(NOMBRE); await l8Lista(); igual(l8De(await l8Nace('SH123 centro')), ['', '', null, false], 'sin marcar, el del centro se ha guardado');
      gdEscribe('SH123 nadie'); await l8Quien(); await ruToca(NOMBRE); await ruToca('Sin cliente'); igual([l8Burb(), ruMarcas()], [[], []], '«Sin cliente» no los quita'); await l8Lista(); { const t = await l8Nace('SH123 nadie'); igual(l8De(t), ['', '', null, false], 'la de nadie'); igual(sgCn(t.id), ['Trabajo'], 'su fila'); }
      gdEscribe('SH123 quitado'); await l8Quien(); await ruToca(NOMBRE); await ruToca(NOMBRE); igual([l8Burb(), ruVe()], [[], 'Sin cliente'], 'quitado el único, la rueda se queda en él'); await l8Lista(); igual(l8De(await l8Nace('SH123 quitado')), ['', '', null, false], 'el quitado ha vuelto al guardar');
    });
  });

  prueba('SF124', 'Cerrar la pregunta a medias (D-862), en cualquiera de sus dos caras y de cualquier forma (Esc, tocar fuera, arrastrar), no guarda nada y lo escrito sigue en su campo; al volver a pulsar Intro empieza de cero', async () => {
    await l8En(async () => {
      const n0 = await l8Hay(), o0 = sfOps(); gdEscribe('SH124 a medias');
      for (const cara of [l8Preg, l8Quien]) for (const [que, fn] of [['Esc', ruEsc], ['tocar fuera', () => clicCara('#movil .velo')], ['arrastrar', () => arrastrarMv(ruHoja().querySelector('.asa'), 320, 6, 12)]]) {
        await cara(); igual(l8Burb(), [], 'quedaban nombres de antes'); if (cara === l8Quien) await ruToca(NOMBRE); await fn(); await ruCierra(que); await espera(360); igual([await l8Hay(), sfOps(), gdIn().value, l8Chip()], [n0, o0, 'SH124 a medias', null], que);
      }
      await l8Preg(); igual(l8Hoja(), '¿Personal o trabajo?', 'al volver'); ruEsc(); await ruCierra('Esc'); gdEscribe('');
    });
  });

  prueba('SF125', 'Con un filtro puesto, la tarea nace suya sin preguntar (D-862): la de un cliente, con él; con «Personal», personal; un cliente que ya no está no vale, y pregunta; el icono de la persona manda sobre el filtro', async () => {
    await l8En(async () => {
      const crea = async txt => { sinAviso(); gdEscribe(txt); gdIntro(); await espera(80); ok(!ruHoja(), txt + ': pregunta'); return l8De(await l8Nace(txt)); };
      await sfElige(SG_Z); igual(await crea('SH125 zeta'), ['sf-zeta', 'sf-zeta', null, false], 'con un cliente'); ok(sfVe().includes('SH125 zeta'), 'no sale con su filtro');
      await sfElige('Personal'); igual(await crea('SH125 personal'), ['personal', '', null, true], 'con «Personal»'); ok(sfVe().includes('SH125 personal'), 'no sale con «Personal»');
      sinAviso(); gdEscribe('SH125 icono'); await l8Icono(); igual(l8SegVe(), 'personal', 'el icono no abre en lo del filtro'); await l8Seg('trabajo'); await ruToca(NOMBRE); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); gdIntro(); igual(l8De(await l8Nace('SH125 icono')).slice(1), [CLIENTE, null, false], 'manda el filtro'); ok(/no sale con el filtro de Personal\./.test(avisoCara()), 'no dice que ahí no sale: ' + avisoCara());
      await sfElige(SG_Z); const CL = M._in.CL, i = CL.findIndex(c => c.id === 'sf-zeta'), z = CL[i]; CL.splice(i, 1);
      try { gdEscribe('SH125 de uno que ya no está'); await l8Preg(); ruEsc(); await ruCierra('Esc'); gdEscribe(''); } finally { CL.splice(i, 0, z); }
    });
  });

  prueba('SF126', 'Dos toques seguidos no crean dos tareas ni contestan dos veces (D-862): dos Intro, una hoja; el segundo toque de «Trabajo» no cae en «Listo» ni en un nombre; dos toques en «Personal» o en «Listo», una tarea', async () => {
    await l8En(async () => {
      const de = async txt => { await l8Nace(txt); await espera(300); return (await tareaDe(txt)).length; };
      gdEscribe('SH126 a'); gdIntro(); gdIntro(); await hasta(() => W.document.querySelector('#movil .hoja.on [data-de]'), 3000, 'la pregunta'); igual(W.document.querySelectorAll('#movil .hoja').length, 1, 'dos hojas'); { const h = ruHoja(); gdIntro(); await espera(80); ok(ruHoja() === h, 'otro Intro la vuelve a abrir'); }
      { const b = W.document.querySelector('#movil .hoja [data-de="personal"]'); b.click(); b.click(); } await ruCierra('«Personal»'); igual(await de('SH126 a'), 1, 'dos toques en «Personal»');
      gdEscribe('SH126 b'); await l8Preg(); clicCara('#movil .hoja.on [data-de="trabajo"]'); await hasta(ruCol, 2500, 'la rueda'); W.document.querySelector('#movil .hoja [data-de="listo"]').click(); ruOps()[1].click(); await espera(60); igual([!!ruHoja(), l8Burb(), (await tareaDe('SH126 b')).length], [true, [], 0], 'el segundo toque de «Trabajo» contesta');
      await espera(430); await ruToca(NOMBRE); { const b = W.document.querySelector('#movil .hoja [data-de="listo"]'); b.click(); b.click(); } await ruCierra('«Listo»'); igual(await de('SH126 b'), 1, 'dos toques en «Listo»');
      { const n = await l8Hay(), o = sfOps(); gdEscribe('SH126 c'); await l8Preg(); gdIn().value = ''; gdIn().dispatchEvent(new W.Event('input', { bubbles: true })); clicCara('#movil .hoja.on [data-de="personal"]'); await ruCierra('«Personal», sin texto'); await espera(200); igual([await l8Hay(), sfOps()], [n, o], 'una tarea sin texto'); }
    });
  });

  prueba('SF127', 'La pregunta abierta y el día o la conexión que cambian (D-862, D-765, D-268): pasada la medianoche nace con el día de ahora; sin conexión espera en «sin subir», con sus clientes o como personal, y sube una vez; un redibujo de detrás no la cierra ni le quita lo marcado', async () => {
    await l8En(async C => {
      relojEn('2026-11-05T23:59:00+01:00'); gdEscribe('SH127 medianoche'); await l8Preg(); relojEn('2026-11-06T00:01:00+01:00'); clicCara('#movil .hoja.on [data-de="personal"]'); igual((await l8Nace('SH127 medianoche')).fecha, '2026-11-06', 'nació ayer'); relojEn('2026-11-05T09:00:00+01:00'); await M.movil.releer(); await espera(80);
      gdEscribe('SH127 detrás'); await l8Quien(); await ruToca(NOMBRE); await M.movil.releer(); await M.movil.pintar(); await espera(120); igual([!!ruHoja(), l8Burb()], [true, [NOMBRE]], 'un redibujo'); await ruToca(SG_Z); await l8Lista(); igual(l8De(await l8Nace('SH127 detrás'))[2], [CLIENTE, 'sf-zeta'], 'tras el redibujo');
      for (const [txt, de, q, quien] of [['SH127 personal', 'personal', [], 'personal'], ['SH127 dos', 'trabajo', [NOMBRE, SG_Z], [CLIENTE, 'sf-zeta'].sort()]]) {
        gdEscribe(txt); C.corte.red = false; sinAviso(); await gdCrea(de, ...q); await hasta(() => /sin subir|espera/.test(avisoCara()), 15000, txt + ': el aviso'); await jvListo(); igual([gdCola('mesa-movil-ops14').map(o => o.campo), (await tareaDe(txt)).length], [['tareaCrear'], 0], txt + ', sin red');
        C.corte.red = true; clicCara('#movil [data-a="sinsubir"]'); const h = await hojaCara('[data-sub]', '«Sin subir»'); ok(sp(h.innerText).includes(txt), 'no dice cuál: ' + h.innerText); await espera(420); h.querySelector('[data-sub]').click(); igual(sgQ(await l8Nace(txt)), quien, txt + ', al volver'); await espera(300); igual([(await tareaDe(txt)).length, l8Ops().length], [1, 0], txt + ': dos veces, o queda algo');
      }
    });
  });

  prueba('SF128', 'Tres tareas seguidas contestando la pregunta (D-862, D-618): cada una se guarda, y el foco vuelve cada vez al campo, vacío y con sus tipos a la vista, y en el mismo toque: en Safari del iPhone, puesto un instante después no saca el teclado; y también al cerrar la pregunta con la página redibujada detrás', async () => {
    await l8En(async () => {
      for (const [txt, ...de] of [['SH128 una', 'personal'], ['SH128 dos', 'trabajo', SG_Z], ['SH128 tres', 'trabajo']]) { gdEscribe(txt); await gdCrea(...de); await hasta(() => W.document.activeElement === gdIn(), 2000, txt + ': el foco no vuelve'); igual([gdIn().value, gdVe(), gdIn().isConnected], ['', true, true], txt); await l8Nace(txt); ok(W.document.activeElement === gdIn(), txt + ': al guardarse pierde el foco'); }
      igual(['SH128 una', 'SH128 dos', 'SH128 tres'].filter(t => sfVe().includes(t)).length, 3, 'no salen las tres');
      gdEscribe('SH128 toque'); await l8Preg(); clicCara('#movil .hoja.on [data-de="personal"]'); ok(W.document.activeElement === gdIn(), '«Personal»: el foco no vuelve dentro del toque'); await l8Nace('SH128 toque'); await ruCierra('«Personal»');
      gdEscribe('SH128 listo'); await l8Quien(); clicCara('#movil .hoja.on [data-de="listo"]'); ok(W.document.activeElement === gdIn(), '«Listo»: el foco no vuelve dentro del toque'); await l8Nace('SH128 listo'); await ruCierra('«Listo»');
      gdEscribe('SH128 redibujada'); await l8Preg(); { const i = gdIn(), n = i.cloneNode(true); n.value = i.value; i.replaceWith(n); } ruEsc(); await ruCierra('Esc'); ok(W.document.activeElement === gdIn(), 'con la página redibujada detrás, cerrar la pregunta pierde el foco'); gdEscribe('');
    });
  });

  prueba('SF129', 'El aviso con que nace una tarea personal (D-865): el suyo, «A su hora», si las tareas avisan, y ninguno si están apagadas; también sin fecha; su campana lo dice cuando ya se sabe que es personal; lo elegido a mano manda, también «Como las tareas», y vale para esa sola tarea; una de trabajo, como siempre', async () => {
    const av = async (txt, espero, que) => { const t = await l8Nace(txt); await hasta(() => json(M.avisos.propio('tar|' + t.id)) === json(espero), 8000, `${que}: ${json(M.avisos.propio('tar|' + t.id))}`); }, camp = () => mvTxt(W.document.querySelector('#movil .mv-nb[data-nb="t"] [data-a="naviso"]'));
    await l8En(async () => {
      gdEscribe('SH129 apagadas'); await gdCrea('personal'); await av('SH129 apagadas', [], 'con las tareas apagadas');
    });
    await l8En(async C => {
      const aj = { id: 'ajustes', auto: {}, tipos: { tar: { on: true, cuando: ['1h'] } }, at: '2026-11-04T09:00:00.000Z' }; await M._in.diario.sinDiario('avisos', 'readwrite', st => st.put(aj, 'ajustes')); C.sv.escribirMac('avisos', 'ajustes', aj); await M.movil.releer(); await hasta(() => M.avisos.ajustes().tipos.tar.on, 3000, 'no se encendieron');
      gdEscribe('SH129 encendidas'); await gdCrea('personal'); await av('SH129 encendidas', ['0'], 'con las tareas encendidas'); gdEscribe('SH129 trabajo'); await gdCrea(); await av('SH129 trabajo', null, 'una de trabajo');
      await sfElige('Personal'); await gdFecha('2026-11-12'); igual(camp(), 'Ese día', 'su campana, con «Personal»'); await sfElige('Todos'); gdFoco(); await espera(40); ok(camp() !== 'Ese día', 'la campana sin saber de quién');
      gdEscribe('SH129 a mano'); await gdCampana(); const mano = camp(); await gdCrea('personal'); { const t = await l8Nace('SH129 a mano'); await hasta(() => (M.avisos.propio('tar|' + t.id) || []).includes('1d'), 8000, 'lo elegido a mano (' + mano + ') no manda: ' + json(M.avisos.propio('tar|' + t.id))); }
      await sfElige('Personal'); await gdFecha('2026-11-12'); gdEscribe('SH129 como las tareas'); clicCara('#movil .mv-nb[data-nb="t"] [data-a="naviso"]'); { const h = await hojaCara('[data-av-m="tipo"]', 'la hoja de la campana'); await hasta(() => h.classList.contains('on'), 1500, 'abierta'); h.querySelector('[data-av-m="tipo"]').click(); await espera(60); h.querySelector('[data-av-a="listo"]').click(); await ruCierra('«Listo»'); } gdIntro(); await av('SH129 como las tareas', null, '«Como las tareas»');
      const campana = async m => { clicCara('#movil .mv-nb[data-nb="t"] [data-a="naviso"]'); const h = await hojaCara('[data-av-m="tipo"]', 'la hoja de la campana'); await hasta(() => h.classList.contains('on'), 1500, 'abierta'); if (m) { h.querySelector(`[data-av-m="${m}"]`).click(); await espera(60); } h.querySelector('[data-av-a="listo"]').click(); await ruCierra('«Listo»'); };
      await jvParte('semana'); gdEscribe(''); gdFoco(); await campana('tipo'); gdIn().blur(); { const m = W.document.querySelector('#movil main'); m.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); m.dispatchEvent(new W.MouseEvent('click', { bubbles: true })); } await espera(80); ok(!gdVe(), 'vacía, tocar fuera no la pliega'); gdFoco(); gdEscribe('SH129 plegada'); gdIntro(); await av('SH129 plegada', ['0'], 'lo elegido en una que se dejó, en la siguiente'); await sfElige('Todos');
      await gdFecha('2026-11-12'); gdEscribe('SH129 dicho antes'); await campana(''); await gdCrea('personal'); await av('SH129 dicho antes', null, '«Como las tareas», dicho antes de saber de quién');
      await jvParte('sinfecha'); gdEscribe('SH129 sin fecha'); await gdCrea('personal'); await av('SH129 sin fecha', ['0'], 'sin fecha');
    });
  });

  prueba('SF130', 'La ficha de una tarea (D-862, D-864): al abrir «Cliente», «Personal» | «Trabajo» encima de la rueda; pasar a personal le quita sus clientes, y volver a trabajo antes de guardar los recupera; nada cambia hasta «Guardar»; abrirla, girar y cerrar no deja ni una operación', async () => {
    await l8En(async () => {
      const guarda = async () => { sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await xfGuardado('guardar'); await jvListo(); }, abre = async id => { await ruTarea(id); clicCara('#movil .hoja [data-ed-abre="cliente"]'); await espera(80); };
      for (const id of ['tksg0personal', 'tksg0deuno', 'tksg0dedos']) { const o0 = sfOps(), antes = json(await sgT(id)); await abre(id); if (ruCol()) await ruGira(SF_L); clicCara('#movil .hoja [data-ed-a="guardar"]'); await ruCierra('«Guardar» sin cambios'); await abre(id); ruEsc(); await ruCierra('Esc sin cambios'); igual([sfOps(), json(await sgT(id))], [o0, antes], id + ', solo abrirla'); }
      await abre('tksg0dedos'); igual([l8SegVe(), l8Burb()], ['trabajo', [NOMBRE, SG_Z]], 'la de dos'); const b = W.document.querySelector('#movil .hoja .mv-dq .seg').getBoundingClientRect(), c = W.document.querySelector('#movil .hoja .mv-rcli').getBoundingClientRect(); ok(b.bottom <= c.top, 'los dos botones no van encima de la rueda');
      await l8Seg('personal'); igual([ruFila('ed'), !!ruCol(), l8Burb(), W.document.activeElement && W.document.activeElement.dataset.dq], ['Personal', false, [], 'personal'], 'en «Personal»'); igual(l8De(await sgT('tksg0dedos'))[2], [CLIENTE, 'sf-zeta'], 'cambia sin guardar'); await l8Seg('trabajo'); igual([ruFila('ed'), l8Burb()], [SG_DOS, [NOMBRE, SG_Z]], 'de vuelta'); ruEsc(); await ruCierra('Esc, como estaba (preguntó)');
      await abre('tksg0dedos'); await l8Seg('personal'); await guarda(); igual(l8De(await sgT('tksg0dedos')), ['personal', '', null, true], 'guardada personal'); ok(!sgCn('tksg0dedos').length, 'su fila sigue con clientes');
      await abre('tksg0dedos'); igual(l8SegVe(), 'personal', 'al volver a abrirla'); await l8Seg('trabajo'); igual([ruFila('ed'), l8Burb()], ['Sin cliente', []], 'recupera los de antes de guardar'); await guarda(); igual([l8De(await sgT('tksg0dedos')), sgCn('tksg0dedos')], [['', '', null, false], ['Trabajo']], 'de trabajo, sin nadie');
      await abre('tksg0personal'); await l8Seg('trabajo'); await ruToca(NOMBRE); await ruToca(SG_Z); await guarda(); igual(l8De(await sgT('tksg0personal')).slice(1), [CLIENTE, [CLIENTE, 'sf-zeta'], false], 'de personal a dos clientes'); igual(l8Ops().length, 0, 'queda algo en una cola');
    });
  });

  prueba('SF131', 'Varios clientes en la ficha (D-863): añadir uno, quitar otro; los mismos en otro orden no son un cambio; tocar otra fila o un cambio que llega del Mac no se lleva lo marcado ni mueve la rueda de sitio; un cliente que ya no está sigue marcado con un nombre legible y se puede quitar', async () => {
    await l8En(async C => {
      await ruTarea('tksg0dedos'); await ruAbre('ed'); await ruToca(SF_L); await ruToca(NOMBRE); igual([l8Burb(), ruFila('ed')], [[SG_Z, SF_L], `${SG_Z} · ${SF_L}`], 'uno más y uno menos');
      const x = await sgT('tksg0dedos'); C.sv.escribirMac('tareas', x.id, { ...x, detalles: 'del Mac', at: new Date(M._in.ahora() + 1000).toISOString() }); await C.n.mirar(); await espera(300); igual([!!ruHoja(), l8Burb()], [true, [SG_Z, SF_L]], 'lo que llega del Mac'); await ruGira(NOMBRE); clicCara('#movil .hoja [data-ed-mas]'); await hasta(ruCol, 2500, 'la rueda, redibujada'); await espera(80); igual([ruVe(), l8Burb()], [NOMBRE, [SG_Z, SF_L]], 'una subtarea nueva mueve la rueda');
      clicCara('#movil .hoja [data-ed-abre="fecha"]'); await hojaCara('.selcal', 'el calendario'); await ruAbre('ed'); igual(ruMarcas().sort(), [SF_L, SG_Z].sort(), 'al abrir otra fila y volver'); sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await xfGuardado('guardar'); await jvListo(); igual((await sgT('tksg0dedos')).clientes, ['sf-zeta', 'sf-largo'], 'lo guardado');
      const o0 = sfOps(); await ruTarea('tksg0dedos'); await ruAbre('ed'); await ruToca(SG_Z); await ruToca(SG_Z); igual(l8Burb(), [SF_L, SG_Z], 'el orden de ahora'); clicCara('#movil .hoja [data-ed-a="guardar"]'); await ruCierra('«Guardar», los mismos'); igual([sfOps(), (await sgT('tksg0dedos')).clientes], [o0, ['sf-zeta', 'sf-largo']], 'otro orden es un cambio');
      const CL = M._in.CL, i = CL.findIndex(c => c.id === 'sf-zeta'), z = CL[i]; CL.splice(i, 1);
      try { await ruTarea('tksg0dedos'); await ruAbre('ed'); igual(l8Burb(), ['Cliente que ya no está', SF_L], 'el que ya no está'); await ruToca('Cliente que ya no está'); igual(l8Burb(), [SF_L], 'no se puede quitar'); clicCara('#movil .hoja [data-ed-abre="fecha"]'); await hojaCara('.selcal', 'el calendario'); await ruAbre('ed'); ok(ruOps().some(o => ruTx(o) === 'Cliente que ya no está'), 'quitado, ya no se puede volver a poner'); sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await xfGuardado('quitarlo'); igual([(await sgT('tksg0dedos')).cliente, (await sgT('tksg0dedos')).clientes], ['sf-largo', undefined], 'quitado'); } finally { CL.splice(i, 0, z); }
    });
  });

  prueba('SF132', 'Las medidas de «¿Para quién?» y de la ficha (D-863): en un iPhone pequeño, a 320 px y tumbado, «Listo» se ve y se puede tocar, y nada se sale de lado; marcar un nombre no lo mueve ni lo corta, también el más largo y el último de treinta; con seis elegidos, las burbujas siguen en una línea, a la vista la última, y la rueda no se mueve de sitio; en la ficha, «Personal» y «Trabajo» se quedan bajo el dedo', async () => {
    const LARGO = 'Asociación de Artesanos del Puerto Viejo de Levante';
    await l8En(async () => {
      const L = M._in.CL, n0 = L.length; L.push({ id: 'sh-largo', name: LARGO }); for (let k = 0; k < 24; k++) L.push({ id: 'sh-c' + k, name: 'Cliente SH número ' + (k + 1) });
      try {
        for (const [w, h] of [[375, 667], [320, 568], [667, 375]]) {
          const en = `a ${w}×${h}: `; await ruTam(w, h); gdEscribe('SH132 medidas'); await l8Quien(); const vis = () => { const p = W.document.querySelector('#movil .hoja [data-de="listo"]').getBoundingClientRect(); ok(p.bottom <= h + 1 && p.top >= 0 && p.height >= 43.5, en + '«Listo» no se ve: ' + json(p)); ok(ruHoja().scrollWidth <= ruHoja().clientWidth + 1 && W.document.documentElement.scrollWidth <= w, en + 'se sale de lado'); }; vis();
          for (const t of [LARGO, 'Cliente SH número 24']) {
            await ruGira(t); const o = ruOps().find(x => ruTx(x) === t), s = o.lastElementChild, izq = () => Math.round(s.getBoundingClientRect().left * 10) / 10, x0 = izq(); await ruToca(t); ok(Math.abs(izq() - x0) <= .6, `${en}al marcar «${t}» se mueve: ${x0} → ${izq()}`); ok(w < 340 && t === LARGO ? W.getComputedStyle(s).textOverflow === 'ellipsis' : s.scrollWidth <= s.clientWidth + 1 && s.scrollHeight <= s.clientHeight + 2, en + `«${t}», cortado`);   // a 320, uno de 51 letras acaba en «…»
            const r = o.getBoundingClientRect(), g = W.document.createRange(); g.selectNodeContents(s); const der = Math.max(...[...g.getClientRects()].map(c => c.right)); ok(der + 32 <= r.right, `${en}la marca de «${t}» no cabe: el nombre acaba en ${Math.round(der)} de ${Math.round(r.right)}`); ok(/^url\("data:/.test(W.getComputedStyle(o, '::after').backgroundImage), en + 'sin su marca');
          }
          const y0 = W.document.querySelector('#movil .hoja .mv-rcli').getBoundingClientRect().top, alto = W.document.querySelector('#movil .hoja .mv-burb').offsetHeight; for (const k of [20, 21, 22, 23]) await ruToca('Cliente SH número ' + k); const b = W.document.querySelector('#movil .hoja .mv-burb'), u = b.lastElementChild.getBoundingClientRect(), bb = b.getBoundingClientRect();
          igual([l8Burb().length, b.offsetHeight, Math.round(W.document.querySelector('#movil .hoja .mv-rcli').getBoundingClientRect().top - y0)], [6, alto, 0], en + 'con seis elegidos'); ok(u.right <= bb.right + 1 && u.left >= bb.left - 1, en + 'la última burbuja no se ve'); vis(); ruEsc(); await ruCierra('Esc'); await espera(360);
        }
        await ruTam(375, 667); gdEscribe(''); await ruTarea('tksg0dedos'); await ruAbre('ed'); await espera(650); { const p = ruHoja().querySelector('.pie').getBoundingClientRect(), c = W.document.querySelector('#movil .hoja .mv-rcli').getBoundingClientRect(), q = W.document.querySelector('#movil .hoja .mv-dq').getBoundingClientRect(), hh = ruHoja().getBoundingClientRect(); ok(c.bottom <= p.top + 1 && q.top >= hh.top - 1, 'en la ficha, no se ve entera: ' + json([q, c, p])); const m = [...W.document.querySelectorAll('#movil .hoja [data-dq]')].map(x => diana(x)); ok(m.every(d => d.w >= 43.5 && d.h >= 43.5), '«Personal» o «Trabajo» de menos de 44 px: ' + json(m)); } ruEsc(); await ruCierra('Esc');
        for (const [w, h] of [[375, 667], [320, 568], [667, 375]]) { await ruTam(w, h); await ruTarea('tksg0dedos'); await ruAbre('ed'); await espera(650); const y = () => Math.round(ruHoja().querySelector('[data-dq="personal"]').getBoundingClientRect().top); let y0; await hasta(async () => { y0 = y(); await espera(150); return y() === y0; }, 3000, `a ${w}×${h}, la ficha no se queda quieta`); for (const v of ['personal', 'trabajo', 'personal', 'trabajo']) { await l8Seg(v); ok(Math.abs(y() - y0) <= 1, `a ${w}×${h}, en la ficha, «${v}» se mueve bajo el dedo: ${y0} → ${y()}`); } ruEsc(); await ruCierra('Esc'); }
      } finally { L.splice(n0); await ruTam(375, 812); }
    });
  });

  prueba('SF133', 'Cuando la app del iPhone ya ha preguntado «Trabajo» (D-866), la Mesa va directa a «¿Para quién?»: lo dice con data-nueva="trabajo" en el campo, antes de enfocarlo; vale para una sola tarea; con el filtro de un cliente, nace suya; con «Personal», pregunta para quién; cerrada a medias o tras ir a otra pestaña, la siguiente vuelve a preguntar', async () => {
    await l8En(async () => {
      const app = txt => { const i = W.document.querySelector('.main .mv-nb input[data-nueva]'); i.blur(); i.dataset.nueva = 'trabajo'; gdFoco(); gdEscribe(txt); }, directa = async () => { gdIntro(); await hasta(ruCol, 3000, '«¿Para quién?»'); await espera(80); igual([l8Hoja(), !!W.document.querySelector('#movil .hoja [data-de="personal"]')], ['¿Para quién?', false], 'vuelve a preguntar'); };
      app('SH133 app'); await directa(); await ruToca(SG_Z); await l8Lista(); igual(l8De(await l8Nace('SH133 app'))[1], 'sf-zeta', 'la creada'); gdEscribe('SH133 otra'); await l8Preg(); ruEsc(); await ruCierra('Esc'); gdEscribe('');
      await sfElige(SG_Z); app('SH133 filtro'); gdIntro(); igual(l8De(await l8Nace('SH133 filtro'))[1], 'sf-zeta', 'con el filtro de un cliente'); await sfElige('Personal'); app('SH133 personal'); await directa(); await l8Lista(); igual(l8De(await l8Nace('SH133 personal')), ['', '', null, false], 'con «Personal» puesto'); await sfElige('Todos');
      app(''); gdIn().blur(); W.document.querySelector('#movil main').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); W.document.querySelector('#movil main').dispatchEvent(new W.MouseEvent('click', { bubbles: true })); await espera(60); gdFoco(); gdEscribe('SH133 dejada'); await l8Preg(); ruEsc(); await ruCierra('Esc'); gdEscribe('');
      app(''); await irMovil('#mas', '#movil main'); await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); await espera(80); gdEscribe('SH133 otra pestaña'); await l8Preg(); ruEsc(); await ruCierra('Esc'); gdEscribe('');
    });
  });

  prueba('SF134', 'Si rueda.js no llega (D-801, D-862), la pregunta se puede contestar: «Personal» guarda, y en «¿Para quién?» lo dice y «Listo» la guarda de trabajo, sin cliente', async () => {
    await l8En(async () => {
      const pieza = W.RuedaComun; W.RuedaComun = undefined;
      try {
        gdEscribe('SH134 personal'); await gdCrea('personal'); igual(sgQ(await l8Nace('SH134 personal')), 'personal', '«Personal»'); gdEscribe('SH134 trabajo'); await l8Preg(); clicCara('#movil .hoja.on [data-de="trabajo"]'); await espera(480); ok(/Recarga la Mesa/.test(mvTxt(ruHoja())), 'no lo dice'); await l8Lista(); igual(l8De(await l8Nace('SH134 trabajo')), ['', '', null, false], '«Trabajo»');
      } finally { W.RuedaComun = pieza; }
    });
  });

  prueba('SF135', 'Los esporádicos también se eligen al crear una tarea (D-863): salen en «¿Para quién?» y con el icono de la persona, detrás de los clientes; la tarea nace suya y se ve en su página', async () => {
    await l8En(async C => {
      await ruEsp(C, 'espsh135', 'Esporádico SH'); gdEscribe('SH135 suya'); await l8Quien(); igual(ruTx(ruOps().pop()), 'Esporádico SH', 'no va detrás'); await ruToca('Esporádico SH'); igual(l8Burb(), ['Esporádico SH'], 'su burbuja'); await l8Lista(); const t = await l8Nace('SH135 suya'); igual([l8De(t)[1], sgCn(t.id)], ['espsh135', ['Esporádico SH']], 'la creada'); await l8Icono(); ok(ruOps().map(ruTx).includes('Esporádico SH'), 'con el icono, no sale'); clicCara('#movil .hoja [data-a2="cancelar"]'); await ruCierra('«Cancelar»');
      W.location.hash = '#esp/espsh135'; await hasta(() => /SH135 suya/.test(mvTxt(W.document.querySelector('#movil main'))), 4000, 'no está en su página'); ok(!W.document.querySelector('#movil main .mv-trab'), 'el maletín, fuera de Tareas'); await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]');
    });
  });

  prueba('SF136', 'Una sesión o una reunión desde la barra (D-862, D-580): no pregunta si es personal; con el filtro «Personal» o con el de un cliente que ya no está, su cliente se elige en su hoja; con el de un cliente, lo lleva; si se eligieron dos, el primero', async () => {
    await l8En(async () => {
      const cita = async txt => { await ruCita('reunion', txt); const f = ruFila('ct'); clicCara('#movil .hoja [data-ct-a="no"]'); await ruCierra('«Cancelar»'); gdEscribe(''); gdTipo('tarea'); await espera(60); return f; };
      await sfElige('Personal'); igual(await cita('SH136 a'), 'Elige', 'con «Personal»'); await sfElige(SG_Z); igual(await cita('SH136 b'), SG_Z, 'con un cliente'); await sfElige('Todos'); igual(await cita('SH136 c'), 'Elige', 'sin filtro');
      gdEscribe('SH136 d'); await l8Icono(); await ruToca(SG_Z); await ruToca(NOMBRE); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); igual(l8Chip(), `${SG_Z} · ${NOMBRE}`, 'los dos, en la barra'); gdTipo('reunion'); await hasta(() => l8Chip() === SG_Z, 3000, 'solo el primero'); igual(l8Chip(), SG_Z, 'en una reunión, el primero'); gdIntro(); await hojaCara('[data-ct="txt"]', 'su hoja'); igual(ruFila('ct'), SG_Z, 'en su hoja'); clicCara('#movil .hoja [data-ct-a="no"]'); await ruCierra('«Cancelar»');
      gdTipo('tarea'); await espera(60); await l8Icono(); await l8Seg('personal'); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); gdTipo('sesion'); await hasta(() => l8Chip() === null, 3000, 'sin «Personal»'); igual(l8Chip(), null, 'una sesión no es personal'); gdTipo('tarea'); await hasta(() => l8Chip() === 'Personal', 3000, '«Personal» otra vez'); igual(l8Chip(), 'Personal', 'y al volver a Tarea, sí'); sinAviso(); gdIntro(); igual(sgQ(await l8Nace('SH136 d')), 'personal', 'la creada');
    });
  });

  prueba('SF137', 'El icono de la persona al crear una tarea (D-862, D-864): los mismos «Personal» | «Trabajo» y la rueda; hasta «Listo» no cambia nada; lo elegido se ve en la barra con su icono y entonces Intro ya no pregunta; «Trabajo» sin nadie también cuenta como elegido, salvo con la barra vacía, que así se queda sin decir; los dos botones no se mueven bajo el dedo, tampoco abierta en «Personal»', async () => {
    await l8En(async () => {
      gdEscribe('SH137'); await l8Icono(); igual([l8Hoja(), l8SegVe(), ruVe(), mvTxt(ruHoja().querySelector('.pie'))], ['Cliente de la tarea', 'trabajo', 'Sin cliente', 'Cancelar Listo'], 'la hoja'); await ruToca(NOMBRE); clicCara('#movil .hoja [data-a2="cancelar"]'); await ruCierra('«Cancelar»'); igual([l8Chip(), gdIn().value], [null, 'SH137'], '«Cancelar» lo pone'); await l8Icono(); { const y = () => Math.round(ruHoja().querySelector('[data-dq="personal"]').getBoundingClientRect().top); await espera(420); const y0 = y(); await l8Seg('personal'); igual(y(), y0, '«Personal» se mueve bajo el dedo'); await l8Seg('trabajo'); igual(y(), y0, '«Trabajo» se mueve bajo el dedo'); await l8Seg('personal'); } ruEsc(); await ruCierra('Esc'); igual(l8Chip(), null, 'Esc lo pone');
      const listo = async () => { clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); };
      gdEscribe(''); await l8Icono(); await listo(); igual(l8Chip(), null, 'vacía y sin tocar nada, «Listo» deja «Trabajo» puesto'); await l8Icono(); await ruToca(SG_Z); await listo(); igual(l8Chip(), SG_Z, 'vacía, un cliente'); await l8Icono(); await ruToca('Sin cliente'); await listo(); igual(l8Chip(), null, 'lo elegido no se puede quitar');
      await sfElige('Personal'); gdEscribe('SH137 filtro'); await l8Icono(); await espera(420); { const y = () => Math.round(ruHoja().querySelector('[data-dq="personal"]').getBoundingClientRect().top), y0 = y(); igual(l8SegVe(), 'personal', 'con el filtro «Personal»'); await l8Seg('trabajo'); igual(y(), y0, 'abierta en «Personal», «Trabajo» se mueve bajo el dedo'); await l8Seg('personal'); igual(y(), y0, 'y «Personal», de vuelta'); } await listo(); await sfElige('Todos'); await l8Preg(); ruEsc(); await ruCierra('Esc'); gdEscribe('');
      for (const [txt, pon, dice, es] of [['SH137 a', async () => l8Seg('personal'), 'Personal', ['personal', '', null, true]], ['SH137 b', async () => {}, 'Trabajo', ['', '', null, false]], ['SH137 c', async () => ruToca(SG_Z), SG_Z, ['sf-zeta', 'sf-zeta', null, false]]]) {
        gdEscribe(txt); await l8Icono(); await pon(); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); igual(l8Chip(), dice, txt + ', en la barra'); gdIntro(); await espera(80); ok(!ruHoja(), txt + ': vuelve a preguntar'); igual(l8De(await l8Nace(txt)), es, txt); igual(l8Chip(), null, txt + ': la siguiente lo hereda');
      }
      gdEscribe('SH137 larga'); await l8Icono(); for (const t of [SF_L, NOMBRE, SG_Z, 'Cliente sin tareas']) await ruToca(t); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); await ruTam(320, 568); { const c = W.document.querySelector('#movil .nueva-meta [data-a="ncliente"]').getBoundingClientRect(), n = W.document.querySelector('#movil .mv-nb[data-nb="t"]').getBoundingClientRect(); ok(c.right <= n.right + 1 && W.document.documentElement.scrollWidth <= 320, 'cuatro nombres se salen de la barra: ' + json([c, n])); } await ruTam(375, 812); await l8Icono(); await ruToca('Sin cliente'); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); gdIntro(); await l8Nace('SH137 larga');
    });
  });
  prueba('SF138', 'Dos toques seguidos en nombres vecinos de la rueda (D-863): Safari del iPhone los junta en un doble toque y manda el segundo clic al primer nombre; vale el que había bajo el dedo, y la rueda va a él; un doble toque en el mismo nombre lo pone y lo quita, y un clic sin dedo (VoiceOver, ratón) va a lo suyo; el hueco entre dos nombres vale por el más cercano, y «seleccionado» para VoiceOver es estar marcado', async () => {
    await l8En(async () => {
      gdEscribe('SH138'); await l8Quien();
      const op = t => ruOps().find(o => ruTx(o) === t), dedo = t => op(t).dispatchEvent(new W.Event('touchstart', { bubbles: true })), clic = (t, n) => op(t).dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, detail: n }));
      { const s = () => ruOps().filter(o => o.getAttribute('aria-selected') === 'true').map(ruTx); igual(s(), ['Sin cliente'], 'recién abierta, para VoiceOver'); await ruGira(NOMBRE); igual([ruVe(), s(), ruOps().filter(o => o.getAttribute('aria-checked') === 'true').length], [NOMBRE, ['Sin cliente'], 0], 'al crear, sin marcar a nadie, VoiceOver dice que vale el del centro (D-884)'); await ruGira('Sin cliente'); }
      dedo(NOMBRE); clic(NOMBRE, 1); dedo(SG_Z); clic(NOMBRE, 2); await espera(60); igual([ruMarcas().sort(), l8Burb()], [[NOMBRE, SG_Z].sort(), [NOMBRE, SG_Z]], 'el segundo toque, al primero'); await hasta(() => ruVe() === SG_Z, 2500, 'la rueda no va al segundo');
      dedo(SG_Z); clic(SG_Z, 1); dedo(SG_Z); clic(SG_Z, 2); await espera(60); igual(l8Burb(), [NOMBRE, SG_Z], 'el mismo nombre dos veces: quitado y puesto');
      await espera(1100); clic(NOMBRE, 2); await hasta(() => l8Burb().length === 1, 3000, 'quitado'); igual(l8Burb(), [SG_Z], 'un clic sin dedo no va a lo suyo');
      const sel = () => ruOps().filter(o => o.getAttribute('aria-selected') === 'true').map(ruTx); await ruGira(NOMBRE); igual([ruVe(), sel()], [NOMBRE, [SG_Z]], 'VoiceOver dice «seleccionado» en el del centro, sin marcar'); await ruToca(NOMBRE); igual(sel().sort(), [NOMBRE, SG_Z].sort(), 'los marcados, para VoiceOver'); await ruToca(NOMBRE);
      { const l = ruOps(), i = l.findIndex(o => ruTx(o) === NOMBRE), v = l[i + 1] || l[i - 1], a = l[i].getBoundingClientRect(), b = v.getBoundingClientRect(), y = v === l[i + 1] ? (a.bottom + b.top) / 2 + 1 : (b.bottom + a.top) / 2 - 1, t = ruTx(v), era = l8Burb().includes(t); ruCol().dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientY: y })); await espera(60); igual(l8Burb().includes(t), !era, 'tocar el hueco entre dos nombres no hace nada'); if (l8Burb().includes(t) !== era) { await espera(400); await ruToca(t); } igual(l8Burb(), [SG_Z], 'como estaba'); }
      await l8Lista(); igual(l8De(await l8Nace('SH138')), ['sf-zeta', 'sf-zeta', null, false], 'lo guardado');
    });
  });
  // ---- /sin-frontera · lote 8 ----

  // ---- sin-frontera · lote 14 ----
  // Los arreglos pendientes (D-884 a D-893). En el iPhone: girar es solo mirar al crear, el aviso de una personal cuando se le pone hora o cambia de día, llegar desde un aviso con un filtro, un cliente que ya no está y la app
  const tuFuera = async (id, fn) => { const CL = M._in.CL, i = CL.findIndex(c => c.id === id), z = CL[i]; ok(i >= 0, 'no está ' + id); CL.splice(i, 1); try { await fn(z); } finally { CL.splice(i, 0, z); } };
  const tuApp = txt => { const i = W.document.querySelector('.main .mv-nb input[data-nueva]'); i.blur(); i.dataset.nueva = 'trabajo'; gdFoco(); if (txt != null) gdEscribe(txt); };
  const tuSel = () => ruOps().filter(o => o.getAttribute('aria-selected') === 'true').map(ruTx);

  prueba('SF220', 'Al crear una tarea en el iPhone, girar la rueda es solo mirar (D-884): sin marcar a nadie, «Listo» la crea de trabajo y sin cliente, con la rueda parada o en marcha, en otro nombre, tras tocar uno y quitarlo, y desde la app; tocar sigue marcando; lo que dice VoiceOver es eso mismo', async () => {
    await l8En(async () => {
      const nadie = async (txt, que) => { await l8Lista(); const t = await l8Nace(txt); igual([l8De(t), sgCn(t.id)], [['', '', null, false], ['Trabajo']], que); };
      gdEscribe('TU220 girada'); await l8Quien(); await ruGira(NOMBRE); igual([ruVe(), ruMarcas(), tuSel(), l8Burb(), mvTxt(ruHoja().querySelector('.mv-burb'))], [NOMBRE, [], ['Sin cliente'], [], 'Toca un nombre para añadirlo'], 'girada, sin tocar'); await nadie('TU220 girada', 'girada y parada');
      gdEscribe('TU220 en marcha'); await l8Quien(); ruPon(SG_Z); await nadie('TU220 en marcha', 'en marcha');
      gdEscribe('TU220 quitado'); await l8Quien(); await ruToca(NOMBRE); await ruToca(NOMBRE); await ruGira(SG_Z); igual([ruMarcas(), tuSel()], [[], ['Sin cliente']], 'quitado y girada'); await nadie('TU220 quitado', 'tocado, quitado y girada');
      tuApp('TU220 app'); gdIntro(); await hasta(ruCol, 3000, '«¿Para quién?»'); await espera(80); await ruGira(NOMBRE); await nadie('TU220 app', 'desde la app');
      gdEscribe('TU220 tocada'); await l8Quien(); await ruToca(SG_Z); await ruGira(NOMBRE); igual(tuSel(), [SG_Z], 'tocada y girada, para VoiceOver'); await l8Lista(); igual(l8De(await l8Nace('TU220 tocada')).slice(1), ['sf-zeta', null, false], 'tocar ya no marca');
    });
  });

  prueba('SF221', 'Con el icono de la persona, igual (D-884): girar sin tocar y «Listo» deja «Trabajo», sin cliente, y con la barra vacía nada; en una sesión, donde la rueda es de un solo cliente, lo que se ve es lo que vale (D-800)', async () => {
    await l8En(async () => {
      const listo = async () => { clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); };
      await l8Icono(); await ruGira(NOMBRE); igual(tuSel(), ['Sin cliente'], 'para VoiceOver'); await listo(); igual(l8Chip(), null, 'con la barra vacía');
      gdEscribe('TU221 icono'); await l8Icono(); await ruGira(NOMBRE); await listo(); igual(l8Chip(), 'Trabajo', 'girar elige'); gdIntro(); igual(l8De(await l8Nace('TU221 icono')), ['', '', null, false], 'la creada');
      gdFoco(); gdTipo('sesion'); await espera(60); clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(ruCol, 2500, 'la rueda de una sesión'); await espera(80); await ruGira(NOMBRE); igual(tuSel(), [NOMBRE], 'una sesión, para VoiceOver'); await listo(); igual(l8Chip(), NOMBRE, 'una sesión, girando'); clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(ruCol, 2500, 'la rueda'); await espera(80); await ruGira('Sin cliente'); await listo(); gdTipo('tarea');
    });
  });

  // el aviso de una personal que ya no podía sonar al nacer (creada hoy, pasadas las 09:00) o que ya sonó: con otro día o con hora, sí. Se mira la lista que sube al servidor
  const tuAj = async (C, on) => { const aj = { id: 'ajustes', auto: {}, tipos: { tar: { on, cuando: ['1d'] } }, at: '2026-11-04T09:00:00.000Z' }; await M._in.diario.sinDiario('avisos', 'readwrite', st => st.put(aj, 'ajustes')); if (C) C.sv.escribirMac('avisos', 'ajustes', aj); await M.avisos.leer(true); if (C) await M.movil.releer(); await hasta(() => M.avisos.ajustes().tipos.tar.on === on, 3000, 'los ajustes de los avisos'); };
  const tuSuena = async id => { const l = await M.avisos.lista(); return (l.avisos || l.lista || l).filter(x => x.k.startsWith(`tar|${id}|`)).map(x => [x.t, x.titulo.split(' · ')[0]]); };
  const TU_H = '2026-11-05T17:00:00.000Z', TU_M = '2026-11-06T08:00:00.000Z';   // las 18:00 de ese día y las 09:00 del siguiente, en Madrid

  const tuAv = id => json(M.avisos.propio('tar|' + id)), tuNace = async (t, espero, que) => { await hasta(() => tuAv(t.id) === json(espero), 8000, `${que}: ${tuAv(t.id)}`); return t; };
  const tuDia = async (id, dia) => { await sfParte((await sgT(id)).fecha > '2026-11-05' ? 'semana' : 'hoy'); await ruTarea(id); clicCara('#movil .hoja [data-ed-abre="fecha"]'); await espera(60); clicCara(`#movil .hoja [data-dia="${dia}"]`); await espera(60); clicCara('#movil .hoja [data-ed-a="guardar"]'); await ruCierra('«Guardar»'); await hasta(async () => (await sgT(id)).fecha === dia, 15000, 'su día nuevo'); await jvListo(); };
  const tuCampana = async (id, cuando, visto) => { const r = await xfAplica({ slot: 'tar|' + id, campo: 'avisoCosa', valor: { cuando }, visto: { cuando: visto } }); ok(r && r.ok, 'su campana: ' + json(r)); await tuNace({ id }, cuando, 'su campana'); };
  const tuHora = async (id, h) => { const r = await xfAplica({ slot: id, campo: 'tareaHora', valor: h, visto: '' }); ok(r && r.ok, 'la hora: ' + json(r)); };

  prueba('SF222', 'En el iPhone, una personal creada hoy sin hora, pasadas las 09:00, nace como siempre y no suena; pero si se le pone una hora que no ha llegado, avisa a su hora, y si pasa a otro día, ese día (D-885); lo mismo la de ayer que ya sonó; con las tareas apagadas en «Avisos» o con su campana en ninguno, no; lo que se eligió en la campana para otro día no se queda sin decirlo', async () => {
    await l8En(async C => {
      await tuAj(C, true); relojEn('2026-11-05T12:00:00+01:00'); await M.movil.releer(); const crea = async (txt, espero = ['0']) => { gdEscribe(txt); await gdCrea('personal'); return tuNace(await l8Nace(txt), espero, txt); };
      const a = await crea('TU222 hora'); igual([a.fecha, a.hora || '', await tuSuena(a.id)], ['2026-11-05', '', []], 'al nacer'); await tuHora(a.id, '18:00'); igual((await tuSuena(a.id)).map(x => x[0]), [TU_H], 'con hora');
      const b = await crea('TU222 día'); await tuDia(b.id, '2026-11-06'); igual((await tuSuena(b.id)).map(x => x[0]), [TU_M], 'a mañana, en su ficha'); await tuHora(b.id, '10:15'); igual((await tuSuena(b.id)).map(x => x[0]), ['2026-11-06T09:15:00.000Z'], 'mañana, con hora');
      await tuCampana('tktu222ayer', ['0'], null); igual(await tuSuena('tktu222ayer'), [], 'la de ayer ya sonó'); await tuDia('tktu222ayer', '2026-11-06'); igual((await tuSuena('tktu222ayer')).map(x => x[0]), [TU_M], 'la de ayer, a mañana');
      // elegido en la campana para mañana y vuelta a hoy: su campana ya no se ve, y nace con el suyo, no con el de las tareas («1 día antes»)
      await gdFecha('2026-11-06'); gdEscribe('TU222 campana'); await gdCampana(); await gdFecha('2026-11-05'); ok(!W.document.querySelector('#movil .mv-nb[data-nb="t"] [data-a="naviso"]'), 'la campana se ve en lo que ya pasó'); const c = await crea('TU222 campana'); await tuHora(c.id, '18:00'); igual((await tuSuena(c.id)).map(x => x[0]), [TU_H], 'con lo elegido para otro día');
      // la que apagó en su campana, y la que nació con las tareas apagadas
      await tuCampana(b.id, [], ['0']); await tuDia(b.id, '2026-11-07'); igual(await tuSuena(b.id), [], 'apagada a mano, en otro día');
      await tuAj(C, false); const d = await crea('TU222 apagadas', []); await tuDia(d.id, '2026-11-06'); await tuHora(d.id, '18:00'); igual(await tuSuena(d.id), [], 'con las tareas apagadas'); await tuAj(C, true); igual(await tuSuena(d.id), [], 'encendidas después: lo suyo manda');
    }, [...sgT3(), { id: 'tktu222ayer', txt: 'TU222 de ayer', fecha: '2026-11-04', personal: true }]);
  });

  prueba('SF223', 'En el Mac, lo mismo (D-885), nazca en la barra, en la ventana de un día o en su ficha: sin hora y pasadas las 09:00 no suena; con una hora que no ha llegado, a su hora; en otro día (su ficha, o arrastrada a «Mañana»), ese día; la de ayer que ya sonó, también; con las tareas apagadas en «Avisos» o su aviso en ninguno, no', async () => {
    await sqMac(async () => {
      const T = M.personal._p, suena = async id => (await tuSuena(id)).map(x => x[0]); await tuAj(null, true); relojEn('2026-11-05T12:00:00+01:00');
      const ficha = async (id, fn) => { T.abrirCard(id, { ed: true }); await espera(80); await fn(await hrCal(ppCard().querySelector('.pp-cfecha'))); await espera(80); T.cerrarCard(true); await espera(60); }, hora = async (id, h) => { await ficha(id, async pop => hrTecla(hrEscribe(pop, h), 'Enter')); await hasta(async () => (await sgT(id)).hora === h, 3000, 'la hora ' + h); }, dia = async (id, d) => { await ficha(id, async pop => pop.querySelector(`.mx-d[data-v="${d}"]`).click()); await hasta(async () => (await sgT(id)).fecha === d, 3000, 'el día ' + d); };
      const barra = async (txt, espero = ['0']) => { await geNueva('2026-11-05', ''); await espera(60); sqIntro(txt); await dqPulsa('personal'); return tuNace(await geTarea(txt), espero, txt); };
      const a = await barra('TU223 barra'); igual(await suena(a.id), [], 'al nacer'); await hora(a.id, '18:00'); igual(await suena(a.id), [TU_H], 'la barra, con hora');
      const b = await barra('TU223 barra, a mañana'); await dia(b.id, '2026-11-06'); igual(await suena(b.id), [TU_M], 'la barra, a mañana');
      const c = await barra('TU223 arrastrada'); ok(await M.personal.arrastre.soltar(c.id, 'man'), 'no se arrastra'); igual([(await sgT(c.id)).fecha, await suena(c.id)], ['2026-11-06', [TU_M]], 'arrastrada a «Mañana»');
      await M.personal.set({ vista: 'semana', tsem: 0, tcli: null }); await espera(80); await geAbre(await hasta(() => q('.pp-sd[data-day="2026-11-05"]'), 2000, 'el día 5')); await sqQuieto(M._in.root());
      { const i = geIn(); i.focus(); i.value = 'TU223 ventana'; i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); naTecla(i, 'Enter'); await dqPulsa('personal'); } const v = await tuNace(await geTarea('TU223 ventana'), ['0'], 'la ventana del día'); M.diaVentana.cerrar(); await espera(300); igual(await suena(v.id), [], 'la ventana del día, al nacer'); await hora(v.id, '18:00'); igual(await suena(v.id), [TU_H], 'la ventana del día, con hora');
      ok(await M.personal.nuevaTarea({ fecha: '2026-11-05' }), 'no se abre una ficha nueva'); await espera(80); { const i = ppCard().querySelector('[data-pp="ct"]'); i.focus(); i.textContent = 'TU223 ficha'; i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); } await dqPulsaMini('c-personal'); const f = await tuNace(await geTarea('TU223 ficha'), ['0'], 'la ficha'); T.cerrarCard(true); await espera(80); igual(await suena(f.id), [], 'la ficha, al nacer'); await dia(f.id, '2026-11-06'); igual(await suena(f.id), [TU_M], 'la ficha, a mañana');
      await jzPone([{ id: 'tktu223ayer', txt: 'TU223 de ayer', fecha: '2026-11-04', personal: true }]); await M.personal.render(); ok((await M.avisos.cosa('tar|tktu223ayer', ['0'])).ok, 'su aviso'); igual(await suena('tktu223ayer'), [], 'la de ayer ya sonó'); await dia('tktu223ayer', '2026-11-06'); igual(await suena('tktu223ayer'), [TU_M], 'la de ayer, a mañana');
      ok((await M.avisos.cosa('tar|' + b.id, [])).ok, 'en ninguno'); await hora(b.id, '10:00'); igual(await suena(b.id), [], 'con su aviso en ninguno');
      await tuAj(null, false); const x = await barra('TU223 apagadas', []); await hora(x.id, '18:00'); igual(await suena(x.id), [], 'con las tareas apagadas'); await tuAj(null, true); igual(await suena(x.id), [], 'encendidas después: lo suyo manda');
    });
  });

  // el aviso de una tarea: un enlace a su sitio, como lo abre iOS (sin la marca que la Mesa pone en cada entrada suya)
  const tuAviso = async (h, sale) => { W.location.hash = '#' + h; await hasta(() => W.location.hash === '#' + sale, 3000, `#${h} no acaba en #${sale}`); await espera(120); };

  prueba('SF224', 'Llegar desde un aviso con un filtro puesto (D-886): si esconde alguna tarea de las de ese sitio, vuelve a «Todos» y se ve; si no esconde ninguna, sigue; las de otro día o ya hechas no cuentan; ir por la pestaña, por sus partes o volver «atrás» no lo quita; la que baja un momento después, también se ve, salvo que ya se haya elegido filtro', async () => {
    const L4 = [{ id: 'tktu224hoy', txt: 'TU224 hoy z', fecha: '2026-11-05', cliente: 'sf-zeta' }, { id: 'tktu224man', txt: 'TU224 mañana a', fecha: '2026-11-06', cliente: CLIENTE }, { id: 'tktu224lue', txt: 'TU224 el 9 z', fecha: '2026-11-09', cliente: 'sf-zeta' }, { id: 'tktu224hec', txt: 'TU224 hecha l', fecha: '2026-11-05', cliente: 'sf-largo', hecha: '2026-11-05T07:30:00.000Z' }, { id: 'tktu224he2', txt: 'TU224 hecha antes l', fecha: '2026-11-06', cliente: 'sf-largo', hecha: '2026-11-05T07:31:00.000Z' }];
    await l8En(async C => {
      const pest = async () => { clicCara('#movil .tabs .tab[data-ir="hoy"]'); await hasta(() => W.document.querySelector('#movil .cifras'), 3000, 'Hoy'); }, tareas = async () => { clicCara('#movil .tabs .tab[data-ir="tareas"]'); await hasta(sfPil, 3000, 'Tareas'); await espera(80); };
      await sfElige(NOMBRE); await pest(); await tuAviso('tareas', 'tareas'); igual([sfDice(), sfVe().includes('TU224 hoy z')], ['Todos', true], 'la de hoy, escondida');
      // estando ya en Tareas: el mismo enlace otra vez (la dirección no cambia)
      const otra = async () => { const a = W.document.createElement('a'); a.href = '#tareas'; W.document.body.append(a); a.click(); a.remove(); await espera(150); igual(W.history.state && W.history.state.prev, null, 'sin sellar'); };
      await sfElige(SG_Z); await otra(); igual(sfDice(), SG_Z, 'no esconde ninguna, estando ya ahí'); await sfElige(NOMBRE); await otra(); igual([sfDice(), sfVe().includes('TU224 hoy z')], ['Todos', true], 'la de hoy, escondida, estando ya ahí');
      await sfElige(SG_Z); await pest(); await tuAviso('tareas/semana/2026-11-06', 'tareas/semana'); igual([sfDice(), sfVe().includes('TU224 mañana a')], ['Todos', true], 'la de mañana, escondida');
      await sfElige(NOMBRE); await pest(); await tuAviso('tareas/semana/2026-11-06', 'tareas/semana'); igual(sfDice(), NOMBRE, 'esconde una de otro día, y otra ya hecha');
      await sfElige(SG_Z); await pest(); relojEn('2026-11-06T08:00:00+01:00'); await tuAviso('tareas/semana/2026-11-06', 'tareas'); igual([sfDice(), sfVe().includes('TU224 mañana a')], ['Todos', true], 'el de ayer, tocado hoy'); relojEn('2026-11-05T09:00:00+01:00'); await M.movil.releer();
      // lo de la Mesa no es un aviso: su pestaña, sus partes y «atrás»
      await sfElige(NOMBRE); await pest(); await tareas(); igual(sfDice(), NOMBRE, 'por la pestaña'); await sfParte('semana'); await sfParte('hoy'); igual(sfDice(), NOMBRE, 'por sus partes'); M.movil.ir('ajustes'); await espera(120); W.history.back(); await hasta(sfPil, 3000, 'de vuelta'); await espera(80); igual(sfDice(), NOMBRE, '«atrás»');
      // la que acaba de hacerse en el Mac baja al abrir la app
      const L = M.movil._L, g = L.tareas; L.tareas = g.filter(x => x.id !== 'tktu224hoy'); await sfElige(NOMBRE); await pest(); await tuAviso('tareas', 'tareas'); igual(sfDice(), NOMBRE, 'aún no ha bajado'); await M.movil.releer(); await espera(80); igual([sfDice(), sfVe().includes('TU224 hoy z')], ['Todos', true], 'al bajar');
      L.tareas = L.tareas.filter(x => x.id !== 'tktu224hoy'); await sfElige(NOMBRE); await pest(); await tuAviso('tareas', 'tareas'); await sfElige(NOMBRE); await M.movil.releer(); await espera(80); igual(sfDice(), NOMBRE, 'elegido después de llegar, manda');
      // y si llega sin esconder nada y crea algo para otro cliente, el filtro es suyo: no se va solo
      await sfElige(SG_Z); await pest(); await tuAviso('tareas', 'tareas'); igual(sfDice(), SG_Z, 'no escondía nada'); await l8Icono(); await ruToca(NOMBRE); if (ruOps().find(x => ruTx(x) === SG_Z).getAttribute('aria-selected') === 'true') await ruToca(SG_Z); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»');
      gdEscribe('TU224 otra a'); gdIntro(); igual(l8De(await l8Nace('TU224 otra a'))[1], CLIENTE, 'de quién es la creada'); await M.movil.releer(); await espera(80); igual([sfDice(), sfVe().includes('TU224 otra a')], [SG_Z, false], 'crear una de otro no quita el filtro');
    }, L4);
  });

  prueba('SF225', 'Un cliente que ya no está no se cuela en una sesión ni en una reunión nueva (D-862), ni por el filtro ni por el icono: su hoja pide elegirlo; con dos elegidos y uno borrado, el que queda', async () => {
    await l8En(async () => {
      const cita = async (tipo, txt) => { await ruCita(tipo, txt); const f = ruFila('ct'); clicCara('#movil .hoja [data-ct-a="no"]'); await ruCierra('«Cancelar»'); return f; }, limpia = async () => { gdEscribe(''); gdTipo('tarea'); await espera(60); };
      await sfElige(SG_Z); await tuFuera('sf-zeta', async () => { await M.movil.pintar(); for (const t of ['sesion', 'reunion']) { igual(await cita(t, 'TU225 ' + t), 'Elige', t + ', por el filtro'); await limpia(); } }); await M.movil.pintar(); await sfElige('Todos');
      for (const [marca, sale] of [[[SG_Z], 'Elige'], [[SG_Z, NOMBRE], NOMBRE]]) { gdEscribe('TU225 icono'); await l8Icono(); for (const t of marca) await ruToca(t); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); await tuFuera('sf-zeta', async () => { igual(await cita('sesion', 'TU225 icono'), sale, 'por el icono: ' + marca.join(' y ')); }); await limpia(); await l8Icono(); await ruToca('Sin cliente'); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); }
    });
  });

  prueba('SF226', '+ › Tarea › Trabajo de la app manda sobre lo que quedó elegido con el icono sin crear nada (D-887): «Personal» o un cliente se van de la barra, sin perder el foco ni lo escrito, y pregunta «¿Para quién?»; lo que se elige con el icono después, vale; con el filtro de un cliente, nace suya', async () => {
    await l8En(async () => {
      const elige = async que => { await l8Icono(); if (que === 'Personal') await l8Seg('personal'); else await ruToca(que); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); igual(l8Chip(), que, 'lo elegido'); };
      for (const que of ['Personal', NOMBRE]) {
        await elige(que); { const i = W.document.querySelector('.main .mv-nb input[data-nueva]'); i.blur(); i.dataset.nueva = 'trabajo'; const f = gdFoco(); igual([f === i, W.document.activeElement === i, i.isConnected, l8Chip(), gdVe()], [true, true, true, null, true], que + ': al entrar en el campo'); }
        gdEscribe('TU226 ' + que); gdIntro(); await hasta(ruCol, 3000, que + ': «¿Para quién?»'); await espera(80); igual([l8Hoja(), !!W.document.querySelector('#movil .hoja [data-de="personal"]')], ['¿Para quién?', false], que); await ruToca(SG_Z); await l8Lista(); igual(l8De(await l8Nace('TU226 ' + que)), ['sf-zeta', 'sf-zeta', null, false], que + ': la creada');
      }
      gdEscribe('TU226 escrito'); await elige('Personal'); tuApp(); igual([gdIn().value, l8Chip()], ['TU226 escrito', null], 'lo ya escrito'); await elige('Personal'); gdIntro(); await espera(80); ok(!ruHoja(), 'lo elegido después no vale'); igual(l8De(await l8Nace('TU226 escrito')), ['personal', '', null, true], 'lo elegido después');
      // sin que salte el foco (ya estaba en el campo): al elegir con el icono, o al pulsar Intro
      await elige('Personal'); gdEscribe('TU226 sin foco'); gdIn().dataset.nueva = 'trabajo'; clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(ruCol, 2500, 'el icono, en «Trabajo»'); await espera(80); igual([l8SegVe(), gdIn().dataset.nueva], ['trabajo', ''], 'sin foco, el icono se abre en lo que dijo la app');
      await l8Seg('personal'); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); gdIntro(); igual(sgQ(await l8Nace('TU226 sin foco')), 'personal', 'sin foco, el icono');
      await elige('Personal'); gdEscribe('TU226 Intro'); gdIn().dataset.nueva = 'trabajo'; gdIntro(); await hasta(ruCol, 3000, 'sin foco, «¿Para quién?»'); await espera(80); await l8Lista(); igual(l8De(await l8Nace('TU226 Intro')), ['', '', null, false], 'sin foco, Intro');
      await elige('Personal').catch(() => null); await l8Icono(); await l8Seg('trabajo'); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»');
      await sfElige(SG_Z); tuApp('TU226 filtro'); gdIntro(); igual(l8De(await l8Nace('TU226 filtro'))[1], 'sf-zeta', 'con el filtro de un cliente');
    });
  });

  prueba('SF227', 'En el Mac, si el cliente elegido para una tarea nueva se borra antes de guardarla, nace sin él y lo dice, con las palabras de lo que trae Finanzas (D-888): desde la barra, con el icono o con la pregunta, de uno y de varios; desde la ventana de un día; si no falta nadie, si es personal o sin cliente, nada', async () => {
    await sqMac(async () => {
      const dice = () => (qa('.toasts .toast span').map(sqTxt).filter(x => /se ha creado sin/.test(x)).pop() || null), quita = () => qa('.toasts .toast').forEach(t => t.remove());
      const crea = async (txt, fuera, sale, de, que) => { quita(); await tuFuera(fuera, async () => { sqIntro(txt); const t = await geTarea(txt); await espera(120); igual([dice(), await sqDe(t.id)], [sale, de], que); }); }, elige = async (...l) => { (q('.pp-nde') || q('.pp-nueva .pp-ib[data-pp="ncli"]')).click(); await dqMarca(...l); await dqPulsa('listo'); await espera(40); };
      await geNueva('2026-11-20', ''); await espera(60); await elige('sf-zeta'); await crea('SF227 uno', 'sf-zeta', 'La tarea se ha creado sin su cliente: ya no está en la Mesa.', ['', null, false], 'de uno');
      await elige(CLIENTE, 'sf-zeta'); await crea('SF227 dos', 'sf-zeta', 'La tarea se ha creado sin uno de sus clientes: ya no está en la Mesa.', [CLIENTE, null, false], 'de dos');
      await elige(CLIENTE); await crea('SF227 nadie falta', 'sf-zeta', null, [CLIENTE, null, false], 'no falta ninguno'); quita(); sqIntro('SF227 personal'); await dqPulsa('personal'); await geTarea('SF227 personal'); await espera(120); igual(dice(), null, 'personal');
      quita(); sqIntro('SF227 pregunta'); await dqPulsa('trabajo'); await dqMarca('sf-largo', 'sf-zeta', CLIENTE); await tuFuera('sf-largo', () => tuFuera('sf-zeta', async () => { await dqPulsa('listo'); const t = await geTarea('SF227 pregunta'); await hasta(dice, 3000, 'el aviso'); igual([dice(), await sqDe(t.id)], ['La tarea se ha creado sin 2 de sus clientes: ya no están en la Mesa.', [CLIENTE, null, false]], 'con la pregunta, de tres'); }));
      quita(); sqIntro('SF227 sin cliente'); await dqPulsa('trabajo'); await dqPulsa('listo'); await geTarea('SF227 sin cliente'); await espera(120); igual(dice(), null, 'sin cliente');
      await M.personal.set({ vista: 'semana', tsem: 0, tcli: null }); await espera(80); await geAbre(await hasta(() => q('.pp-sd[data-day="2026-11-06"]'), 2000, 'el día 6')); await sqQuieto(M._in.root()); { const i = geIn(); i.focus(); i.value = 'SF227 del día'; i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); naTecla(i, 'Enter'); }
      await dqPulsa('trabajo'); await dqMarca('sf-zeta'); quita(); await tuFuera('sf-zeta', async () => { await dqPulsa('listo'); const t = await geTarea('SF227 del día'); await espera(150); igual([dice(), await sqDe(t.id)], ['La tarea se ha creado sin su cliente: ya no está en la Mesa.', ['', null, false]], 'en la ventana del día'); });
      { const a = qa('.toasts .toast').pop(), b = a.getBoundingClientRect(); a.style.pointerEvents = 'auto'; const o = D.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); ok(o && o.closest('.toast'), 'el aviso queda debajo de la ventana del día'); }
    });
  });

  prueba('SF228', 'Los iconos de los cobros miden lo mismo cargue antes el módulo que cargue (D-890): en la ficha de un cliente y en la página de un esporádico, con cada orden de los estilos, igual, y el de «Cobro», 16 px, lo que mide con su módulo solo', async () => {
    await sgMac(async () => {
      await hasta(() => M.cobrosUI && M.campanas !== undefined, 8000, 'los módulos'); await sgEsp('es-sf228', 'Esporádico SF228'); await epAbre('es-sf228'); await hasta(() => q('.co-esp .pp-cmas svg'), 4000, 'la página de un esporádico'); await sqQuieto(M._in.root());
      const st = [...D.querySelectorAll('style')], de = re => st.find(x => re.test(x.textContent)), co = de(/#mesa \.co-cuota\{/), pp = de(/#mesa \.pp-cmas\{/); ok(co && pp && co !== pp, 'no encuentro los estilos de los dos módulos');
      const mide = () => qa('.co svg, .co-pagos svg, .pp-mi svg').map(x => { const c = W.getComputedStyle(x); return [x.closest('button') ? sqTxt(x.closest('button')) || x.closest('button').getAttribute('aria-label') : '', c.width, c.height]; }), pa = pp.parentNode, sg = pp.nextSibling, orden = async () => { const l = []; for (const f of [() => co.after(pp), () => co.before(pp)]) { f(); l.push(mide()); } if (sg && sg !== pp) sg.before(pp); else pa.append(pp); return l; };
      let [a, b] = await orden(); ok(a.length > 0, 'nada que medir'); igual(a, b, 'la página de un esporádico, con el otro orden'); igual(a.find(x => x[0] === 'Cobro'), ['Cobro', '16px', '16px'], 'el de «Cobro»');
      M.personal.cerrar(); await coFicha(CLIENTE, 'cobros'); await hasta(() => q('.co-mas svg, .co [data-co="nuevo-ses"] svg'), 4000, 'los cobros de su ficha'); [a, b] = await orden(); ok(a.length > 0, 'nada que medir en su ficha'); igual(a, b, 'la ficha de un cliente, con el otro orden'); M._in.closeDetail();
    });
  });

  prueba('SF229', '«Eliminar cliente» dice las tareas que lo pierden (D-889): cuántas se quedan sin cliente y cuántas compartidas lo pierden, también las hechas, solo si hay alguna; una compartida solo con uno que ya no está se queda sin cliente; lo que se borra y cuándo no cambia, y las tareas siguen; el botón cabe', async () => {
    await sgMac(async () => {
      const ficha = async () => { M._in.closeDetail(); await coFicha('sf-nada', 'datos'); return hasta(() => q('.detail [data-act="delclient"]'), 3000, '«Eliminar cliente»'); }, dice = async () => { const b = await ficha(); igual(sqTxt(b), 'Eliminar cliente', 'antes de pulsar'); b.click(); await hasta(() => b.dataset.confirm === '1', 3000, 'la confirmación'); return [sqTxt(b), b]; }, t = o => M.personal.tarea({ txt: 'SF229', ...o });
      igual((await dice())[0], 'Confirmar: eliminar', 'sin tareas');
      { const x = await t({ clientes: [CLIENTE, 'sf-nada'] }), y = await t({ clientes: ['sf-nada', 'sf-zeta'] }); igual((await dice())[0], 'Confirmar: eliminar. 2 tareas compartidas lo pierden', 'solo compartidas'); await M.personal.borrar(y.id); igual((await dice())[0], 'Confirmar: eliminar. 1 tarea compartida lo pierde', 'solo una compartida'); await M.personal.borrar(x.id); }
      { const P0 = W.IDBObjectStore.prototype.getAll; W.IDBObjectStore.prototype.getAll = function (...x) { if (this.name === 'tareas') throw new W.DOMException('falla de prueba', 'UnknownError'); return P0.apply(this, x); }; try { igual((await dice())[0], 'Confirmar: eliminar. No he podido contar sus tareas', 'con las tareas sin poder leerse'); } finally { W.IDBObjectStore.prototype.getAll = P0; } }
      const a = await t({ cliente: 'sf-nada' }); igual((await dice())[0], 'Confirmar: eliminar. 1 tarea se queda sin cliente', 'una');
      const b = await t({ clientes: [CLIENTE, 'sf-nada'] }); igual((await dice())[0], 'Confirmar: eliminar. 1 tarea se queda sin cliente y 1 compartida lo pierde', 'una y una compartida');
      const c = await t({ cliente: 'sf-nada', fecha: '2026-11-05' }); await M.personal.hecha(c.id); await t({ clientes: ['sf-nada', 'sf-zeta'] }); await t({ cliente: CLIENTE }); await t({ personal: true }); await M.personal.tarea({ tipo: 'nota', txt: 'SF229 nota', cliente: 'sf-nada' }); igual((await dice())[0], 'Confirmar: eliminar. 2 tareas se quedan sin cliente y 2 compartidas lo pierden', 'también la hecha');
      await tuFuera('sf-zeta', async () => igual((await dice())[0], 'Confirmar: eliminar. 3 tareas se quedan sin cliente y 1 compartida lo pierde', 'compartida con uno que ya no está'));
      let [, bt] = await dice(); const f = bt.closest('form').getBoundingClientRect(), g = bt.closest('.row').querySelector('[type="submit"]').getBoundingClientRect(), z = bt.getBoundingClientRect(); ok(z.left >= f.left - 1 && z.right <= g.left && g.right <= f.right + 1 && bt.scrollWidth <= bt.clientWidth + 1 && bt.scrollHeight <= bt.clientHeight + 1, 'el botón no cabe: ' + json([z, g, f]));
      { await M._in.idbPut('bandejas', 'sf-nada', { client: 'sf-nada', tray: ['tu229-foto'], carpetas: [], at: '2026-11-05T08:00:00.000Z' }); const x = (await dice())[0]; ok(/^Confirmar: eliminar y borrar 1 foto de su bandeja \([^)]+\)\. 2 tareas se quedan sin cliente y 2 compartidas lo pierden$/.test(x), 'con una foto en su bandeja: ' + x); await M._in.idbDel('bandejas', 'sf-nada'); bt = (await dice())[1]; }
      { const antes = bt.textContent, h1 = z.height; bt.textContent = 'Confirmar: eliminar y borrar 12 fotos de su bandeja y 2 carpetas (34 MB). 12 tareas se quedan sin cliente y 3 compartidas lo pierden'; const r = D.createRange(); r.selectNodeContents(bt); const x = r.getBoundingClientRect(), y = bt.getBoundingClientRect(), g2 = bt.closest('.row').querySelector('[type="submit"]').getBoundingClientRect(); bt.textContent = antes;
        ok(h1 === 32 && x.height > 30 && x.top - y.top >= 5 && y.bottom - x.bottom >= 5 && x.left - y.left >= 12 && y.right <= g2.left && g2.right <= f.right + 1, 'en dos líneas, el texto pegado al borde o encima de «Guardar»: ' + json([h1, x, y, g2])); }
      bt = (await dice())[1]; bt.click(); await hasta(() => !M._in.CL.find(x => x.id === 'sf-nada'), 4000, 'no se elimina'); igual((await geTareas()).filter(x => x.txt === 'SF229').length, 6, 'las tareas'); igual([(await sgT(a.id)).cliente, (await sgT(b.id)).clientes], ['sf-nada', [CLIENTE, 'sf-nada']], 'lo guardado cambia');
    });
  });

  prueba('SF230', 'En el iPhone, una tarea cuyo único cliente se borró antes de guardarla nace sin él y lo dice, como la de varios (D-888): elegido con el icono y con el filtro puesto; si el cliente sigue, «Guardado.»', async () => {
    await l8En(async () => {
      const dicho = async txt => { await l8Nace(txt); await hasta(() => W.document.querySelector('#movil .toast.on') && avisoCara(), 6000, 'su aviso'); return mvTxt(W.document.querySelector('#movil .toast.on')); }, elige = async (...l) => { await l8Icono(); for (const x of l) await ruToca(x); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); };
      await elige(SG_Z); gdEscribe('TU230 uno'); sinAviso(); await tuFuera('sf-zeta', async () => { gdIntro(); igual(await dicho('TU230 uno'), 'La tarea se ha creado sin su cliente: ya no está en la Mesa.', 'de uno'); }); igual(l8De((await tareaDe('TU230 uno'))[0])[1], '', 'la de uno');
      await elige(NOMBRE, SG_Z); gdEscribe('TU230 dos'); sinAviso(); await tuFuera('sf-zeta', async () => { gdIntro(); igual(await dicho('TU230 dos'), 'La tarea se ha creado sin uno de sus clientes: ya no está en la Mesa.', 'de dos'); }); igual(l8De((await tareaDe('TU230 dos'))[0])[1], CLIENTE, 'la de dos');
      await elige(SG_Z); gdEscribe('TU230 sigue'); sinAviso(); gdIntro(); igual(await dicho('TU230 sigue'), 'Guardado.', 'con su cliente'); igual(l8De((await tareaDe('TU230 sigue'))[0])[1], 'sf-zeta', 'la que lo conserva');
    });
  });
  // un toque como los da el iPhone: el dedo en (x, y) y su clic, que Safari puede mandar a otro (al primero de los dos nombres)
  const tuToca = (x, y, detail = 1, aQuien) => {
    const t = W.document.elementFromPoint(x, y), ev = (ty, l) => { const e = new W.Event(ty, { bubbles: true }); Object.defineProperty(e, 'touches', { value: l }); Object.defineProperty(e, 'changedTouches', { value: [{ clientX: x, clientY: y, identifier: 1 }] }); t.dispatchEvent(e); };
    ev('touchstart', [{ clientX: x, clientY: y, identifier: 1, target: t }]); ev('touchend', []); (aQuien || t).dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, detail, clientX: x, clientY: y })); return t;
  };
  const tuCentro = o => { const b = o.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  prueba('SF231', 'Dos toques seguidos en una rueda del iPhone (D-891): en dos nombres vecinos, aunque Safari mande los dos al primero, llega al segundo; dos en el mismo sitio son uno; pasado ese momento, el siguiente cuenta', async () => {
    await l8En(async () => {
      await sfAbre(); const op = txt => ruOps().find(o => ruTx(o) === txt), l = ruOps().map(ruTx); ok(l.length >= 4, 'pocos nombres: ' + json(l)); const [, a, b] = l;
      await ruGira(l[0]); { const A = op(a), pa = tuCentro(A), pb = tuCentro(op(b)); tuToca(...pa); igual(ruTx(tuToca(...pb, 2, A).closest('[data-i]')), b, 'el dedo no cae en el segundo'); await hasta(() => ruVe() === b, 2500, 'dos vecinos: no llega al segundo, está en ' + ruVe()); await espera(250); igual(ruVe(), b, 'dos vecinos'); }
      await ruGira(l[0]); await espera(400); { const p = tuCentro(op(a)); tuToca(...p); await espera(180); tuToca(...p, 2); await espera(700); igual(ruVe(), a, 'dos en el mismo sitio'); await espera(400); tuToca(...tuCentro(op(b))); await hasta(() => ruVe() === b, 2500, 'el siguiente toque no cuenta'); }
      ruEsc(); await ruCierra('Esc');
    });
  });

  prueba('SF232', 'Dos toques seguidos en «¿Para quién?» (D-891): en el mismo sitio marcan un solo nombre, no el que la rueda deja debajo al moverse; en dos vecinos, los dos; el siguiente toque, más tarde, lo quita', async () => {
    await l8En(async () => {
      gdEscribe('TU232 dos'); gdIntro(); await hasta(ruHoja, 3000, 'la pregunta'); await espera(80); if (!ruCol()) { clicCara('#movil .hoja [data-de="trabajo"]'); await hasta(ruCol, 3000, '«¿Para quién?»'); } await espera(400);
      const op = txt => ruOps().find(o => ruTx(o) === txt), l = ruOps().map(ruTx), [, a, b] = l; igual(ruMarcas(), [], 'nadie marcado');
      { const p = tuCentro(op(a)); tuToca(...p); await espera(180); tuToca(...p, 2); await espera(700); igual([ruMarcas(), ruVe()], [[a], a], 'dos en el mismo sitio'); }
      await espera(400); tuToca(...tuCentro(op(a))); await espera(400); igual(ruMarcas(), [], 'más tarde, lo quita'); await ruGira(l[0]); await espera(400);
      { const A = op(a), pa = tuCentro(A), pb = tuCentro(op(b)); tuToca(...pa); igual(ruTx(tuToca(...pb, 2, A).closest('[data-i]')), b, 'el dedo no cae en el segundo'); await espera(700); igual(ruMarcas().sort(), [a, b].sort(), 'dos vecinos'); }
      ruEsc(); await espera(200);
    });
  });
  // ---- /sin-frontera · lote 14 ----

  // ---- no-se-pierde (28/12/2026): el PDF de un cobro devuelto (D-894, D-895) y lo escrito sin crear en el iPhone (D-896) ----
  const jtB = async (campo, slot, valor, visto) => { const x = await M._in.movil.buzon({ id: 'x', op: siJb({ campo, slot, valor, visto }) }); return { ok: !!x.hecha, espera: x.espera, motivo: x.motivo, ...(x.respuesta || {}) }; }, jtPdf = pid => M._in.idbGet('cfacturas', pid), jtBytes = async pid => (await (await jtPdf(pid)).blob.arrayBuffer()).byteLength;
  const jtUno = async (id, o = {}) => { await CB().guardar(siCobro(id, { factura: 'JT-' + id.slice(-3), ...o })); const p = await M.cobros.adjuntar(id, pdfDe(id), id + '.pdf'); ok(p.ok, 'su PDF: ' + json(p)); return p.pdf; };
  const jtQuita = async id => { const r = await siRec(id), x = await jtB('cobEliminar', id, true, siEl(r.importe, r.cobrada, { emitida: r.emitida, factura: r.factura })); ok(x.ok, 'borrarlo: ' + json(x)); return x.rec; };
  const JT_SIN = ['El cobro ha vuelto sin su PDF: se borró al eliminarlo.'];
  prueba('JT6', 'Un cobro con su PDF, borrado desde Finanzas y devuelto (D-894), vuelve con él y sin aviso: los mismos bytes, y se descarga; mientras está borrado no sale en ningún sitio; borrado en el Mac, el PDF se va como siempre', async () => {
    await siMac(async ({ si, arriba }) => {
      const id = 'co-jt6', pid = await jtUno(id, { emitida: '2026-11-01', vence: '2026-11-15' }), antes = await siRec(id), n = await jtBytes(pid);
      const { rec: lap, res } = await si('borrarlo', 'cobEliminar', id, true, siEl(605, '', { emitida: '2026-11-01', factura: 'JT-jt6' })); igual(siQue(lap, ['at']), json(siJb({ id, cliente: CLIENTE, borrado: true, pdf: pid })), 'la lápida'); igual(arriba(id), siQue(lap, []), 'la lápida, arriba'); igual(await jtBytes(pid), n, 'su PDF, esperando');
      igual([CB().vivos(CLIENTE).some(r => r.id === id), (await siPagos()).some(p => p.id === id)], [false, false], 'borrado, sigue saliendo');
      const { rec, res: r2 } = await si('devolverlo', 'cobDevolver', id, { rec: siJb(res.rec) }, { existe: false }); igual(siQue(rec, ['at']), siQue(antes, ['at']), 'vuelve como era'); igual(r2, {}, 'avisa'); igual(await jtBytes(pid), n, 'su PDF');
      const U = W.URL.createObjectURL, vistos = []; W.URL.createObjectURL = b => { vistos.push(b.size); return U.call(W.URL, b); }; try { await siTabla(); (await hasta(() => q(`tr.co-f[data-id="${id}"] [data-co="ver-pdf"]`), 3000, 'su PDF en la tabla')).click(); await hasta(() => vistos.length, 3000, 'al pulsar su PDF'); igual(vistos, [n], 'lo que se descarga'); } finally { W.URL.createObjectURL = U; M._in.closeDetail(); }
      const x = await CB().borrar(id); igual([await jtPdf(pid), (await siRec(id)).pdf, !!x.pdf], [undefined, undefined, true], 'borrado en el Mac'); await CB().devolver(x); igual([(await siRec(id)).pdf, await jtBytes(pid)], [pid, n], 'su «Deshacer» en el Mac');
    });
  });

  prueba('JT7', 'Ese PDF ya no está (D-894): el cobro vuelve sin él y lo dice, como antes; si lo que falla es leerlo, no se dice que no está: la petición espera; y uno que no es el de su lápida no se le pone', async () => {
    await siMac(async ({ si }) => {
      const a = await jtUno('co-jt7a'), ra = await jtQuita('co-jt7a'); await M._in.idbDel('cfacturas', a); const x = await si('sin su PDF', 'cobDevolver', 'co-jt7a', { rec: siJb(ra) }, { existe: false }); igual([x.rec.pdf, x.res.avisos], ['', JT_SIN], 'sin su PDF');
      const b = await jtUno('co-jt7b'), rb = await jtQuita('co-jt7b'), t = await siTodo(), G = W.IDBObjectStore.prototype.get; W.IDBObjectStore.prototype.get = function (...z) { if (this.name === 'cfacturas') throw new W.DOMException('falla de prueba', 'UnknownError'); return G.apply(this, z); };
      let r; try { r = await jtB('cobDevolver', 'co-jt7b', { rec: rb }, { existe: false }); } finally { W.IDBObjectStore.prototype.get = G; } igual([r.espera, r.motivo], [true, 'fallo'], 'sin poder leerlo: ' + json(r)); igual(await siTodo(), t, 'sin poder leerlo, escribe'); r = await jtB('cobDevolver', 'co-jt7b', { rec: rb }, { existe: false }); igual([r.ok, r.avisos, (await siRec('co-jt7b')).pdf], [true, undefined, b], 'cuando ya se puede: ' + json(r));
      const c = await jtUno('co-jt7c'), rc = await jtQuita('co-jt7c'); r = await jtB('cobDevolver', 'co-jt7c', { rec: { ...rc, pdf: b } }, { existe: false }); igual([r.avisos, (await siRec('co-jt7c')).pdf, !!(await jtPdf(c))], [JT_SIN, '', false], 'con el PDF de otro: vuelve sin ninguno, y el suyo no se queda suelto');
      const e = await jtUno('co-jt7e'); await jtQuita('co-jt7e'); r = await M.cobros.cargar([{ ...jeHecha('2026-09'), id: 'co-jt7e' }]); igual([r.ok, (await siRec('co-jt7e')).borrado, !!(await jtPdf(e))], [true, undefined, false], 'cargar otra sobre su lápida: ' + json(r));
    });
  });

  prueba('JT8', 'En el iPhone, igual (D-894): con el PDF aún por bajar, borrado y devuelto, vuelve con él y sin aviso', async () => {
    await shCara(sgT3(), async (C, B) => {
      const id = 'co-jt8', pid = 'cf-jt8', ref = { __blob: 'h'.repeat(64), type: 'application/pdf', size: 40 }, r0 = siCobro(id, { factura: 'JT-8', pdf: pid, at: '2026-11-02T09:00:00.000Z' });
      try {
        await M._in.diario.sinDiario('cobros', 'readwrite', st => st.put(r0, id)); await M._in.diario.sinDiario('cfacturas', 'readwrite', st => st.put({ id: pid, nombre: 'jt8.pdf', tam: 40, tipo: 'application/pdf', blob: ref }, pid)); C.sv.escribirMac('cobros', id, r0); await CB().leer(true); C.sv.soltarMac();
        // Finanzas pide devolverlo en cuanto le contestan: la segunda entra en cuanto la primera está hecha, sin soltar la Mesa entre medias (si la suelta, el iPhone espera un minuto para volver a cogerla)
        const a = shId(), b = shId(), rpc = C.sv.rpc; C.sv.rpc = async (fn, x) => { const r = await rpc(fn, x), p = B.de(a); if (p && p.estado === 'hecha' && !B.de(b)) B.dejar(b, siJb({ campo: 'cobDevolver', slot: id, valor: { rec: p.respuesta.rec }, visto: { existe: false } })); return r; };
        const lap = []; B.dejar(a, siJb({ campo: 'cobEliminar', slot: id, valor: true, visto: siEl(605, '', { factura: 'JT-8' }) })); const P = W.IDBObjectStore.prototype.put; W.IDBObjectStore.prototype.put = function (v, ...z) { if (this.name === 'cobros' && v && v.borrado) lap.push(v.pdf); return P.call(this, v, ...z); };
        try { await shMira(C); await hasta(async () => { if (B.estado(b) === 'hecha') return true; if (!M._in.locked) await C.n.buzon(); return B.estado(b) === 'hecha'; }, 8000, 'las dos'); } finally { W.IDBObjectStore.prototype.put = P; C.sv.rpc = rpc; }
        igual([B.estado(a), lap[0], (B.de(b).respuesta || {}).avisos, (await siRec(id)).pdf, (await siRec(id)).borrado, (await jtPdf(pid)).blob], ['hecha', pid, undefined, pid, undefined, ref], 'borrado y devuelto: ' + json(B.de(b).respuesta));
      } finally { for (const [a, k] of [['cobros', id], ['cfacturas', pid]]) await M._in.diario.sinDiario(a, 'readwrite', st => st.delete(k)); await CB().leer(true); }
    });
  });

  prueba('JT9', 'La factura de la Mesa que Kevin tiene por enviar porque lleva PDF (D-534), borrada desde Finanzas y devuelta, sigue por enviar (D-894): no sube sola a la web del cliente', async () => {
    await jeBaseWeb(); try { await conWeb(async sv => {
      await jeEnviada(sv); relojEn('2026-12-05T10:00:00+01:00'); const id = jeId('2026-12'); await CB().guardar(CB().deTramo(CLIENTE, CB().acuerdos(CLIENTE)[0], '2026-12', '', id)); const p = await M.cobros.adjuntar(id, pdfDe('jt9'), 'jt9.pdf'); ok(p.ok, json(p));
      const mira = async que => { M.web._test.SOLAS.clear(); const n0 = sv.pedidos.length; igual(await M.web.solas(true), [], que); await espera(300); igual(jeEscribe(sv, n0), [], que + ': escribe en su web'); }; await mira('con su PDF');
      const rec = await jtQuita(id); await mira('borrada'); const r = await jtB('cobDevolver', id, { rec }, { existe: false }); igual([r.ok, r.avisos, CB().get(id).pdf], [true, undefined, p.pdf], 'devuelta: ' + json(r)); await mira('devuelta'); ok(!sv.db.pagos.some(x => x.id === id), 'está en su web');
    }); } finally { await jeFin(); }
  });

  prueba('JT10', 'El PDF de un cobro borrado desde Finanzas se va solo a los 30 días (D-895), y ninguno más: ni el de uno que otro cobro nombra, ni nada mientras falta algo por leer o por bajar; su lápida se queda, con su fecha', async () => {
    await siMac(async () => {
      const dia = n => new Date(Date.now() + n * 864e5).toISOString(), hay = async (...l) => Promise.all(l.map(async p => !!(await jtPdf(p)))), pasa = () => CB().solasPasar('jt10'), N = M._in.NUBE, bien = N.alDia;
      const [a, b, c, v] = [await jtUno('co-jt10a'), await jtUno('co-jt10b'), await jtUno('co-jt10c'), await jtUno('co-jt10v')]; await M._in.idbPut('cfacturas', 'cf-jt10suelto', { id: 'cf-jt10suelto', nombre: 'x.pdf', tam: 3, tipo: 'application/pdf', blob: pdfDe('suelto') });
      const ra = await jtQuita('co-jt10a'); await jtQuita('co-jt10b'); await jtQuita('co-jt10c'); await CB().guardar(siCobro('co-jt10d', { pdf: c })); const todos = [a, b, c, v, 'cf-jt10suelto'], la = await siRec('co-jt10a'); M._test.solas(true);
      try {
        relojEn(dia(29)); await pasa(); igual(await hay(...todos), [true, true, true, true, true], 'a los 29 días'); relojEn(dia(31));
        N.alDia = false; await pasa(); N.alDia = bien; igual(await hay(...todos), [true, true, true, true, true], 'sin estar al día');
        { const G = zcFalla('cobros'); try { await CB().leer(true).catch(() => null); await pasa().catch(() => null); } finally { G(); } igual(await hay(...todos), [true, true, true, true, true], 'sin poder leer los cobros'); await CB().leer(true); }
        await CB().guardar({ ...siCobro('co-jt10b'), pdf: b });
        await pasa(); igual(await hay(...todos), [false, true, true, true, true], 'a los 31 días: se va el suyo y ninguno más');
        igual(siQue(await siRec('co-jt10a'), []), json(siJb({ id: 'co-jt10a', cliente: CLIENTE, borrado: true, at: la.at })), 'su lápida'); igual((await siRec('co-jt10c')).pdf, undefined, 'la del que otro nombra'); igual((await siRec('co-jt10v')).pdf, v, 'el vivo');
        const n = contarEscrituras(); await pasa(); igual(n.total, 0, 'mirar otra vez escribe: ' + n.de.join(', ')); const r = await jtB('cobDevolver', 'co-jt10a', { rec: ra }, { existe: false }); igual([r.ok, r.avisos], [true, JT_SIN], 'devuelto después: ' + json(r));
        { const e = await jtUno('co-jt10e'), f = await jtUno('co-jt10f'); await jtQuita('co-jt10e'); await jtQuita('co-jt10f'); relojEn(dia(62)); const P = W.IDBObjectStore.prototype, D0 = P.delete; P.delete = function (...z) { if (this.name === 'cfacturas') N.alDia = false; return D0.apply(this, z); }; try { await pasa(); } finally { P.delete = D0; N.alDia = bien; } igual((await hay(e, f)).filter(Boolean).length, 1, 'deja de estar al día a mitad: sigue borrando'); await pasa(); igual(await hay(e, f), [false, false], 'a la vuelta siguiente'); }
      } finally { N.alDia = bien; M._test.solas(false); await M._in.idbDel('cfacturas', 'cf-jt10suelto'); relojEn('2026-11-05T09:00:00+01:00'); }
    });
  });

  prueba('JT11', '«Exportar» e «Importar» con un cobro borrado desde Finanzas (D-894): la copia no lleva ese PDF, entra sin error, no toca el de los demás y el cobro sigue borrado; devuelto después, vuelve sin él y lo dice', async () => {
    await jeBase({ acu: null }); jeOn(false);
    try {
      const v = await jtUno('co-jt11v'), a = await jtUno('co-jt11a'), rec = await jtQuita('co-jt11a'), blob = await M.exportAll({ returnBlob: true }), d = JSON.parse(await blob.text()); igual((d.cfacturas || []).map(f => f.id), [v], 'los PDF de la copia');
      await M._test.cobBorrarTodo(); const r = await M.importData(d, { confirm: false }); ok(r && !r.error, 'importar: ' + json(r)); await jeQuieto(); jeOn(false); await CB().leer(true);
      igual([(await siRec('co-jt11a')).borrado, !!(await jtPdf(a)), (await siRec('co-jt11v')).pdf, !!(await jtPdf(v))], [true, false, v, true], 'lo importado'); await M._in.idbPut('cfacturas', a, { id: a, nombre: 'x.pdf', tam: 3, tipo: 'application/pdf', blob: pdfDe('a') }); await M._in.diario.sinDiario('cobros', 'readwrite', st => st.delete('co-jt11v')); await CB().leer(true); const r2 = await M.importData(d, { confirm: false }); ok(r2 && !r2.error, 'importar otra vez: ' + json(r2)); await jeQuieto(); jeOn(false); await CB().leer(true); igual([!!(await jtPdf(a)), !!(await jtPdf(v))], [false, true], 'con el PDF aquí, importar lo suelta y deja el del vivo'); const x = await jtB('cobDevolver', 'co-jt11a', { rec }, { existe: false }); igual([x.ok, x.avisos], [true, JT_SIN], 'devuelto: ' + json(x));
    } finally { await jeFin(); }
  });

  // la recarga que hace la app del iPhone al volver a una Mesa vieja, y su pregunta (Secciones.swift de app-uribe): con «sí», recarga
  const JT_LS = ['mesa-movil-nueva', 'mesa-movil-nueva-dia'], jtLs = k => JSON.parse(W.localStorage.getItem(JT_LS[k === 'd' ? 1 : 0]) || 'null'), JT_HOY = '2031-03-05T09:00:00+01:00';   // un día por llegar: al arrancar la página manda el reloj de verdad
  const jtApp = () => { const R = W.document.getElementById('movil'), a = W.document.activeElement; if (R.hidden || !R.querySelector('.capas') || (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable))) return false; return ![...R.querySelectorAll('textarea')].some(t => t.value.trim()) && !R.querySelector('.hoja') && !M.movil._ST.guardando; };
  const jtRecarga = async (reloj = JT_HOY, que = '.main .mv-nb [data-nueva]', antes = null) => { W.__jt = 1; W.location.reload(); try { if (antes) { for (let i = 0; i < 4000 && W.__jt; i++) await espera(1); antes(); } await hasta(() => !W.__jt && W.MESA && W.MESA.movil && (W.MESA_CARGA || {}).movil === 'ok' && W.document.querySelector('#movil ' + que), 20000, 'la cara otra vez'); } catch (e) { const R = W.document.getElementById('movil'); throw new Error(`${e.message} · con ${JT_LS.map(k => W.localStorage.getItem(k)).join(' y ')} en ${W.location.hash} · ${json([W.__jt, (W.MESA_CARGA || {}).movil, R && R.hidden, R && R.innerText.slice(0, 300)])}`); } finally { if (!W.__jt && W.MESA) M = W.MESA; } M._test.reloj(Date.parse(reloj)); await M.movil.releer(); await espera(80); };
  const jtTareas = async h => { relojEn(h || JT_HOY); await M.movil.releer(); await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); await espera(60); }, jtFecha = () => { const b = gdNb().querySelector('.nueva-meta [data-a="nfecha"]'); return b ? b.textContent.trim() : null; }, jtCampana = () => { const b = gdNb().querySelector('[data-a="naviso"]'); return b ? !b.classList.contains('mv-nb-avno') : null; };

  const jtListo = async () => { clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); };

  prueba('JT12', 'Lo escrito en la barra de Tareas sin crear (D-896) vuelve tras recargarse la página con el teclado cerrado, que es cuando la app recarga: el texto, el tipo, la fecha, los clientes o «Personal» y el aviso; y creada entonces lleva todo eso', async () => {
    await l8En(async () => {
      await jtTareas(); const i = gdEscribe('JT12 a medias'); await gdFecha('2031-03-12'); await gdCampana(); await l8Icono(); await l8Seg('trabajo'); await ruToca(SG_Z); await ruToca(NOMBRE); await jtListo(); const antes = [gdIn().value, l8Chip(), jtFecha()], av = json(jtLs('t').aviso);
      igual(jtApp(), false, 'con el teclado abierto, la app recarga'); (W.document.activeElement || i).blur(); await hasta(jtApp, 2000, 'que, con él cerrado, la app recargue'); await jtRecarga();
      gdFoco(); await espera(60); igual([gdIn().value, l8Chip(), jtFecha()], antes, 'lo que vuelve'); ok(/12/.test(antes[2]) && antes[1] === `${SG_Z} · ${NOMBRE}`, 'lo de antes: ' + json(antes)); igual(json(jtLs('t').aviso), av, 'su aviso'); igual(jtCampana(), true, 'la campana, sin marcar');
      gdIntro(); const c = await hasta(() => gdCola('mesa-movil-ops14').concat(gdCola('mesa-movil-ops')).find(o => /JT12/.test(json(o.valor))), 4000, 'su operación'), v = c.valor; igual([v.txt, v.fecha, [].concat(v.clientes || v.cliente).sort()], ['JT12 a medias', '2031-03-12', [CLIENTE, 'sf-zeta'].sort()], 'la creada: ' + json(v)); igual(gdCola('mesa-movil-ops6').map(o => o.valor && !!o.valor.cuando), [true], 'su aviso, pedido'); igual([gdIn().value, jtLs('t')], ['', null], 'creada, sigue en la barra');
      gdEscribe('JT12 personal'); await l8Icono(); await l8Seg('personal'); await jtListo(); gdIn().blur(); await jtRecarga(); gdFoco(); await espera(60); igual([gdIn().value, l8Chip()], ['JT12 personal', 'Personal'], 'una personal');
      gdTipo('sesion'); await espera(40); igual(jtLs('t').tipo, 'sesion', 'el tipo, al tocarlo'); gdIn().blur(); await jtRecarga(); igual([gdIn().value, jtLs('t').tipo, !!gdNb().querySelector('[data-ntipo="sesion"].on')], ['JT12 personal', 'sesion', true], 'una sesión');
      gdTipo('tarea'); await espera(40); gdFoco(); igual(jtLs('t').cliente, '#personal', 'antes de «Trabajo»'); { const i = gdIn(); i.dataset.nueva = 'trabajo'; i.value = 'JT12 ya escribiendo'; i.dispatchEvent(new W.Event('input', { bubbles: true })); } igual([jtLs('t').trabajo, jtLs('t').cliente], [true, null], '«Trabajo», dicho con el campo ya en uso');
      tuApp('JT12 de la app'); gdIn().blur(); igual([jtLs('t').trabajo, jtLs('t').cliente], [true, null], '«Trabajo», dicho por la app (D-887)'); await jtRecarga(); gdFoco(); await espera(60); gdIntro(); await hasta(ruCol, 3000, '«¿Para quién?», tras recargar'); igual(!!W.document.querySelector('#movil .hoja [data-de="personal"]'), false, 'vuelve a preguntar «¿Personal o trabajo?»'); await espera(430); await l8Lista(); igual([gdIn().value, jtLs('t'), gdCola('mesa-movil-ops').map(o => o.valor.txt)], ['', null, ['JT12 de la app']], 'creada');
      const parte = async p => { await irMovil('#tareas/' + p, '#movil .mv-nb[data-nb="t"] [data-nueva]'); await espera(60); gdFoco(); await espera(60); }; await parte('semana'); gdEscribe('JT12 sin aviso'); await espera(40); await gdCampana(); ok(jtLs('t').aviso && jtCampana(), 'no eligió aviso'); await parte('sinfecha'); await parte('semana'); igual([gdIn().value, jtCampana()], ['JT12 sin aviso', false], 'al pasar por «Sin fecha», el aviso se va (D-581)');
      gdIn().blur(); await jtRecarga(); gdFoco(); await espera(60); igual([gdIn().value, jtCampana()], ['JT12 sin aviso', false], 'y no vuelve al recargar');
      gdEscribe(''); igual(jtLs('t'), null, 'vaciar el campo no lo quita'); await jtRecarga(); igual(gdIn().value, '', 'vaciado, vuelve');
    });
  });

  prueba('JT13', 'La barra del día de un cliente, igual (D-896): vuelve lo escrito, su tipo y el día elegido, solo en la de ese cliente; un día que ya pasó no vuelve', async () => {
    const mes = '2031-03'; await tablero([pub(1, 'Foto', 5, mes), pub(2, 'Foto', 9, mes)], { mes }); const key = M.status().key; ok(key.endsWith(mes), key);
    await enMovilPagina(async () => {
      relojEn(JT_HOY); await M.movil.releer(); await irMovil(`#mes/${key}/cal`, '#movil .cal'); const dia = async d => { clicCara(`#movil [data-a="dia"][data-d="${d}"]`); await hasta(() => gdNb('d') && gdNb('d').dataset.dia === d, 3000, 'la barra del ' + d); };
      await dia(mes + '-12'); gdEscribe('JT13 del día', 'd'); gdTipo('reunion', 'd'); await espera(40); await dia(mes + '-13'); gdIn('d').blur(); await hasta(jtApp, 2000, 'que, con el teclado cerrado, la app recargue'); await jtRecarga(JT_HOY, '.mv-nb[data-nb="d"] [data-nueva]');
      igual([gdIn('d').value, gdNb('d').dataset.dia, gdNb('d').dataset.cli, !!gdNb('d').querySelector('[data-ntipo="reunion"].on'), jtLs('t')], ['JT13 del día', mes + '-13', CLIENTE, true, null], 'lo que vuelve');
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); igual(gdIn().value, '', 'sale en la barra de Tareas'); await irMovil(`#mes/${key}/cal`, '#movil .cal');
      const g = json({ ...jtLs('d'), dia: '2026-11-03' }); gdEscribe('', 'd'); W.addEventListener('pagehide', () => W.localStorage.setItem(JT_LS[1], g)); await jtRecarga(JT_HOY, '.mv-nb[data-nb="d"] [data-nueva]'); igual([gdIn('d').value, gdNb('d').dataset.dia], ['JT13 del día', mes + '-05'], 'un día que ya pasó');
      gdEscribe('', 'd'); igual(jtLs('d'), null, 'vaciar el campo no lo quita');
      W.addEventListener('pagehide', () => W.localStorage.setItem(JT_LS[1], json({ txt: 'JT13 de otro', tipo: '', de: 'ya-no-esta', dia: '' }))); await jtRecarga(JT_HOY, '.mv-nb[data-nb="d"] [data-nueva]'); igual([gdIn('d').value, jtLs('d')], ['', null], 'lo de la barra de un cliente que ya no está');
    });
  });

  prueba('JT14', 'Una tarea creada no vuelve a la barra ni sale dos veces (D-896): recargando justo después, con conexión y sin ella, hay una tarea y ningún borrador; y una sesión, al guardar su hoja, no al cancelarla', async () => {
    await l8En(async (C, key) => {
      await jtTareas(); C.corte.red = false; gdEscribe('JT14 sin red'); await l8Icono(); await l8Seg('personal'); await jtListo(); ok(jtLs('t'), 'no se guardó'); const n = () => ['', 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].flatMap(x => gdCola('mesa-movil-ops' + x)).filter(o => o.valor && o.valor.txt === 'JT14 sin red').length;
      gdIntro(); igual([jtLs('t'), n()], [null, 1], 'en el mismo paso que se apunta'); await jtRecarga(); igual([gdIn().value, jtLs('t'), n(), (await tareaDe('JT14 sin red')).length], ['', null, 1, 0], 'sin red, recargando');
      C.corte.red = true; const C2 = await nubeCara(key); relojEn(JT_HOY); await M.movil.releer(); gdEscribe('JT14 con red'); await l8Icono(); await l8Seg('personal'); await jtListo(); gdIntro(); await l8Nace('JT14 con red'); await C2.fin(true); await jtRecarga(); igual([gdIn().value, jtLs('t'), (await tareaDe('JT14 con red')).length], ['', null, 1], 'con red, recargando');
      gdEscribe('JT14 sesión'); gdTipo('sesion'); await espera(40); gdIntro(); await hojaCara('[data-ct="txt"]', 'su hoja'); clicCara('#movil .hoja [data-ct-a="no"]'); await ruCierra('«Cancelar»'); igual((jtLs('t') || {}).txt, 'JT14 sesión', 'cancelar su hoja lo borra');
      await espera(400); await gdCliente(CLIENTE); await espera(30); gdIntro(); await hojaCara('[data-ct="txt"]', 'su hoja otra vez'); clicCara('#movil .hoja [data-ct-a="si"]'); await hasta(() => !jtLs('t'), 3000, 'que, creada, se vaya'); await jtRecarga(); igual([gdIn().value, jtLs('t'), gdCola('mesa-movil-ops4').filter(o => /JT14 sesión/.test(json(o.valor))).length + (await tareaDe('JT14 sesión')).length], ['', null, 1], 'la sesión creada, recargando');
    });
  });

  prueba('JT15', 'Lo que ya no vale no vuelve (D-896): una fecha que pasó se quita, con el aviso que se eligió para ella; un cliente que ya no está, también, y se vuelve a preguntar; el texto se queda; algo guardado que no se entiende no impide abrir', async () => {
    await l8En(async () => {
      const pon = o => { const g = typeof o === 'string' ? o : json(o); gdEscribe(''); W.addEventListener('pagehide', () => W.localStorage.setItem(JT_LS[0], g)); }, x = { txt: 'JT15', tipo: '', fecha: '2031-03-12', cliente: CLIENTE, aviso: ['1d'], trabajo: false };
      await jtTareas(); pon({ ...x, fecha: '2026-11-07' }); await jtRecarga(); gdFoco(); await espera(60); igual([gdIn().value, l8Chip()], ['JT15', NOMBRE], 'con la fecha pasada'); ok(!/7/.test(jtFecha() || ''), 'la fecha sigue: ' + jtFecha()); await gdFecha('2031-03-12'); igual(jtCampana(), false, 'el aviso que se eligió para la fecha pasada, en la nueva');
      pon({ ...x, cliente: 'ya-no-esta|' + CLIENTE }); await jtRecarga(); gdFoco(); await espera(60); igual([l8Chip(), jtCampana()], [NOMBRE, true], 'uno de dos ya no está'); igual(jtLs('t').cliente, CLIENTE, 'lo guardado'); pon({ ...x, cliente: 'ya-no-esta' }); await jtRecarga(); gdFoco(); await espera(60); igual([gdIn().value, l8Chip(), jtLs('t').cliente], ['JT15', null, null], 'su cliente ya no está');
      // un esporádico: vuelve; y si al arrancar no se pueden leer las tareas, no se da por borrado
      await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put({ id: 'es-jt15', tipo: 'esporadico', txt: 'Esporádico JT', creada: '2026-11-01T09:00:00.000Z', at: '2026-11-01T09:00:00.000Z' }, 'es-jt15')); pon({ ...x, cliente: 'es-jt15' }); await jtRecarga(); gdFoco(); await espera(60); igual(l8Chip(), 'Esporádico JT', 'un esporádico');
      { let fallos = 0; pon({ ...x, cliente: 'es-jt15' }); await jtRecarga(JT_HOY, '.main .mv-nb [data-nueva]', () => { const P = W.IDBObjectStore.prototype, G = P.getAll; P.getAll = function (...z) { if (this.name === 'tareas') { fallos++; throw new W.DOMException('falla de prueba', 'UnknownError'); } return G.apply(this, z); }; }); ok(fallos, 'las tareas sí se leyeron'); igual([gdIn().value, jtLs('t').cliente], ['JT15', 'es-jt15'], 'sin poder leer las tareas, lo da por borrado'); }
      await jtRecarga();
      // dos ventanas: lo que en la otra ya se creó, o es más nuevo, no se pisa al irse de esta
      const otra = JSON.stringify({ ...x, txt: 'JT15 de otra ventana' }); gdEscribe('JT15 de esta'); for (const g of [null, otra]) { if (g) W.localStorage.setItem(JT_LS[0], g); else W.localStorage.removeItem(JT_LS[0]); W.dispatchEvent(new W.Event('pagehide')); igual(W.localStorage.getItem(JT_LS[0]), g, 'al irse pisa lo de la otra ventana'); }
      for (const aviso of [[60], [{ n: 1 }], 'x', {}]) { pon({ ...x, aviso }); await jtRecarga(); gdFoco(); await espera(60); igual([gdIn().value, l8Chip(), jtCampana()], ['JT15', NOMBRE, false], 'con un aviso que no se entiende: ' + json(aviso)); }
      for (const mal of ['{', '[]', 'null', '5', '{"txt":5}', '{"txt":"  "}']) { pon(mal); await jtRecarga(); igual(gdIn().value, '', 'con ' + mal); }
    });
  });
  // ---- /no-se-pierde ----

  // ---- calendario-safari (30/12/2026): el calendario que se abre desde un botón, un menú, «/fecha» o al soltar no se cierra solo (D-900) ----
  // Vive en un hueco escondido de 1 px (`.pp-fpick`). Safari lo desplazaba para enseñar el campo que coge el foco, y ese desplazamiento
  // cerraba el calendario a los 20 ms. Chrome no lo hace solo: aquí se le pide al hueco que se desplace, y no debe poder.
  prueba('JT30', 'El calendario de «Reprogramar», el de «/fecha», el de soltar en «Más adelante» y el del día clave de una campaña siguen abiertos: su hueco no se puede desplazar, tampoco pegado al borde de la ventana (D-900); si la página se mueve, se cierra como siempre; en WebKit (wk2), «Reprogramar» y el día elegido, con el ratón de verdad', async () => {
    const clic = async el => { if (!wkHay()) { el.click(); return; } const p = wkPunto(el); await wkPide('raton', { t: 'move', ...p }); await wkPide('raton', { t: 'down', ...p }); await espera(50); await wkPide('raton', { t: 'up', ...p }); };
    const sigue = async que => {
      const a = await hasta(() => M.controles.abierto(), 3000, que + ': el calendario no se abre o se cierra solo'), w = a.de.closest('.pp-fpick'); ok(w, que + ': su campo no está en el hueco escondido');
      w.scrollLeft = 60; w.scrollTop = 60; igual([w.scrollLeft, w.scrollTop], [0, 0], que + ': el hueco se desplaza');
      await espera(300); ok(M.controles.abierto() && a.pop.isConnected && a.pop.classList.contains('on'), que + ': el calendario se cierra solo');
      const r = a.pop.getBoundingClientRect(); ok(r.left >= 0 && r.right <= W.innerWidth && r.top >= 0 && r.bottom <= W.innerHeight, que + ': se sale de la ventana'); return a;
    };
    const cierra = async que => { M.controles.cerrar(); await hasta(() => !q('.pp-fpick') && !q('.mx-calpop'), 3000, que + ': deja restos'); };
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await seListo(); await hasta(() => M.escritura && M.campanasUI && M.personal._p.EXT.camp, 8000, 'escritura.js y campanas.js');
      const P = M.personal._p, id = await cnCamp();
      const s = await M.sesiones._test.crear({ txt: 'Pasada JT30', clase: 'video', fecha: '2027-01-08', hora: '12:00' }), t = await M.personal.tarea({ txt: 'Adelante JT30', fecha: '2027-01-10' });
      await M.personal.set({ avTareas: true, plg: { tareas: false, clientes: false, avisos: false }, vista: 'lista' }); await M.personal.render();
      const rp = () => hasta(() => q(`.pp-av[data-tid="${s.id}"] [data-pp="reprog"]`), 3000, '«Reprogramar»');
      // «Reprogramar»: abierto; si la página se mueve, se cierra; y con un día elegido, la fecha cambia
      (await rp()).scrollIntoView({ block: 'center' }); await espera(100); await clic(await rp()); await sigue('«Reprogramar»');
      W.document.dispatchEvent(new W.Event('scroll')); ok(!M.controles.abierto(), 'la página se mueve y el calendario sigue'); await cierra('«Reprogramar»');
      await clic(await rp()); const a = await sigue('«Reprogramar» otra vez'); await clic(await hasta(() => a.pop.querySelector('.mx-d[data-v="2027-01-20"]'), 3000, 'el día 20'));
      await hasta(async () => (await seRec(s.id)).fecha === '2027-01-20', 3000, 'el día elegido no cambia la fecha'); ok(!M.controles.abierto(), 'elegido el día, sigue abierto'); await cierra('elegir un día');
      // soltar en «Más adelante», y pegado a la esquina de la ventana
      M.personal.arrastre.soltar(t.id, 'despues', { x: 200, y: 300 }); await sigue('«Más adelante»'); await cierra('«Más adelante»');
      P.pedirFecha({ left: W.innerWidth - 4, top: W.innerHeight - 20, height: 18 }, { valor: '2027-01-12' }, () => {}); await sigue('en la esquina'); await cierra('en la esquina');
      // «/fecha» en una nota
      const cn = await naNota('Llamar el\n/fe'); naTecla(cn, 'Enter'); await sigue('«/fecha»'); await cierra('«/fecha»'); P.cerrarCard(true);
      // el día clave de una campaña, desde su «⋯»
      await cnAbre(id); (await hasta(() => q('[data-pp="cmp-mas"]'), 3000, 'el «⋯» de la campaña')).click(); await clic(await hasta(() => q('.pp-menu [data-a="ancla"]'), 3000, 'cambiar su día clave')); await sigue('el día clave de la campaña'); await cierra('el día clave');
    } finally { M.controles.cerrar(); await cnFin(); }
  });
  // ---- /calendario-safari ----

  // ---- pa3-pp13 (30/12/2026): lo que una prueba deja a medias en «Nueva tarea» no le llega a la siguiente (D-899) ----
  prueba('JT31', 'La limpieza de las pruebas (`sinTareas`) vacía «Nueva tarea»: la fecha, la hora, el cliente y las fotos puestas sin crearla, con la página abierta y tras cerrarla', async () => {
    await tablero([pub(1)]); await sinTareas();
    const VACIA = { fecha: '', hora: '', cliente: '', de: null, fotos: 0 };
    const nueva = () => { const { fecha, hora, cliente, de, fotos } = M.personal.estado().nueva; return { fecha, hora, cliente, de, fotos }; };
    const llena = async () => {                       // el día, con su icono, como PP13; lo demás, puesto
      await hasta(() => M.controles, 8000, 'controles.js');
      (await hasta(() => q('[data-pp="nfecha"]'), 3000, 'el icono de la fecha')).click();
      const d = await hasta(() => q('.mx-calpop.on .mx-d:not(.otro):not(:disabled)'), 3000, 'un día en el calendario'), v = d.dataset.v; d.click();
      await hasta(() => nueva().fecha === v, 3000, 'el día elegido');
      const N = M.personal._p.st.nueva; N.hora = '10:30'; N.cliente = CLIENTE; N.fotos = ['f1']; await M.personal.render();
      igual(nueva(), { fecha: v, hora: '10:30', cliente: CLIENTE, de: [CLIENTE], fotos: 1 }, 'la prueba no llena «Nueva tarea»');
    };
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]'); await llena(); await sinTareas();
      igual([nueva(), q('.pp-nfecha').value], [VACIA, ''], 'con la página abierta, algo se queda');
      await llena(); paginaCerrada(); await sinTareas(); await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      igual([nueva(), q('.pp-nfecha').value], [VACIA, ''], 'tras cerrar la página, algo se queda');
    } finally { M.controles.cerrar(); paginaCerrada(); await sinTareas(); }
  });
  // ---- /pa3-pp13 ----

  // ---- copiar-caption ----
  prueba('JT32', 'Copiar el caption elegido en el iPhone (D-901): un símbolo junto a «Caption» copia el texto entero, con sus saltos de línea y sin el tono, y lo dice; si no se puede, también lo dice; sin caption elegido no sale, y no escribe nada en la Mesa', async () => {
    const key = await tableroMovil(), txt = 'Pan & café «de verdad» <hoy>\n\nSegunda línea 🥐\n#obrador #cafe';
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'Cercano', text: txt }, { tone: 'Profesional', text: 'dos' }, { tone: 'Poético', text: 'tres' }], force: true }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    M._test.setSlot('r3', { caption: { ...slot('r3').caption, text: { ...slot('r3').caption.text, 1: 'dos,\nretocado' } } });
    ok(!M.setEstado('r3', 'publicado')[0].error, 'no se publicó r3'); await M.flush();
    await enMovilPagina(async () => {
      const Q = s => W.document.querySelector('#movil ' + s), copiado = []; let falla = false;
      Object.defineProperty(W.navigator, 'clipboard', { configurable: true, value: { writeText: async t => { if (falla) throw new Error('no'); copiado.push(t); } } });
      await irMovil(`#pub/${key}/r1`, '#movil .cap-b .cap-t');
      const b = Q('.cap-h [data-a="copiar"]'); ok(b, 'no sale el símbolo de copiar');
      igual(b.getAttribute('aria-label'), 'Copiar el caption', 'su nombre para VoiceOver');
      const r = b.getBoundingClientRect(), h = Q('.cap-h h2').getBoundingClientRect(), l = Q('.cap-h .lnk').getBoundingClientRect();
      ok(r.width >= 44 && r.height >= 44, 'se toca mal: ' + r.width + ' × ' + r.height);
      ok(r.left >= h.right && r.right <= l.left && l.right <= 375, 'el símbolo pisa el título o las opciones');
      const dibujo = b.innerHTML, antes = await leerTodo(), dj0 = await djN();
      b.click(); await hasta(() => Q('.toast.on'), 3000, 'el aviso');
      igual(copiado, [txt], 'lo copiado');
      igual(Q('.toast span').textContent, 'Caption copiado.', 'el aviso');
      ok(b.innerHTML !== dibujo, 'el símbolo no cambia al copiar');
      await hasta(() => b.innerHTML === dibujo, 6000, 'el símbolo de siempre');
      falla = true; b.click(); await hasta(() => Q('.toast.error.on'), 3000, 'el aviso de que no se pudo');
      igual([copiado.length, b.innerHTML === dibujo], [1, true], 'sin copiar, parece copiado');
      ok((await leerTodo()) === antes && await djN() === dj0, 'copiar escribió en la Mesa');
      await irMovil(`#pub/${key}/r2`, '#movil .cap-b.vacia');   // con opciones y ninguna elegida
      await hasta(() => /^Sin elegir/.test(Q('.cap-b.vacia').textContent), 3000, 'la publicación sin caption elegido');
      ok(!Q('[data-a="copiar"]'), 'sin caption elegido, sale el símbolo');
      await irMovil(`#pub/${key}/r4`, '#movil .cap-b.vacia');   // sin opciones
      await hasta(() => /^Sin opciones/.test((Q('.cap-b.vacia') || {}).textContent), 3000, 'la publicación sin opciones');
      ok(!Q('[data-a="copiar"]'), 'sin opciones, sale el símbolo');
      falla = false;                                             // una publicada, con lo retocado y sin conexión
      Object.defineProperty(W.navigator, 'onLine', { configurable: true, get: () => false }); W.dispatchEvent(new W.Event('offline'));
      try {
        await irMovil(`#pub/${key}/r3`, '#movil .cap-b .cap-t');
        await hasta(() => /Sin conexión/.test(W.document.getElementById('movil').textContent), 3000, '«Sin conexión»');
        ok(/Publicado/.test(Q('.pub-h').textContent), 'r3 no sale publicada'); Q('[data-a="copiar"]').click();
        await hasta(() => copiado.length === 2, 3000, 'la copia sin conexión'); igual(copiado[1], 'dos,\nretocado', 'lo retocado');
      } finally { delete W.navigator.onLine; }
    }, { w: 375, h: 667 });
  });
  // ---- /copiar-caption ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
