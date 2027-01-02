'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- ruedas · lote 2 ----
  // La hora del iPhone, más grande (D-799), y el cliente en una rueda en sus tres sitios (D-800), con la pieza de Finanzas (rueda.js, D-801). «En
  // marcha»: puesta en otra opción y tocada sin esperar a que se pare
  const ruHoja = () => W.document.querySelector('#movil .hoja.on');
  const ruCol = () => W.document.querySelector('#movil .hoja .mv-rcli .rcol');
  const ruOps = () => (ruCol() ? [...ruCol().querySelectorAll('[role="option"]')] : []);
  const ruTx = o => (o ? o.lastElementChild.textContent.trim() : null);
  const ruVe = () => ruTx(ruOps().find(o => o.classList.contains('sel')));
  const ruPon = txt => { const l = ruOps(), i = l.findIndex(o => ruTx(o) === txt); ok(i >= 0, `«${txt}» no está en la rueda: ` + json(l.map(ruTx))); ruCol().scrollTop = i * l[0].offsetHeight; };
  const ruDonde = e => { throw new Error(`${e.message} (está en «${ruVe()}», a ${Math.round(ruCol().scrollTop)} px)`); };
  const ruGira = async txt => { ruPon(txt); await hasta(() => { if (ruVe() === txt) return true; ruPon(txt); return false; }, 2500, `la rueda no gira a «${txt}»`).catch(ruDonde); await espera(200); };   // girar es colocarla: si un deslizado de antes la movió, se coloca otra vez
  // tocar un nombre lo pone o lo quita (D-863); ruMarcas, los puestos; ruSolo, ese y ninguno más
  const ruMarcas = () => ruOps().filter(o => o.classList.contains('mv-on')).map(ruTx);
  const ruToca = async txt => { const o = ruOps().find(x => ruTx(x) === txt); ok(o, `«${txt}» no está en la rueda: ` + json(ruOps().map(ruTx))); o.click(); await espera(20); const va = ruMarcas().length ? txt : 'Sin cliente'; await hasta(() => ruVe() === va, 2500, `la rueda no llega a «${va}»`).catch(ruDonde); await espera(200); };
  const ruSolo = async txt => { if (ruMarcas().length || txt === 'Sin cliente') await ruToca('Sin cliente'); if (txt !== 'Sin cliente') await ruToca(txt); };
  const ruAbre = async pre => { clicCara(`#movil .hoja [data-${pre}-abre="cliente"]`); await hasta(ruCol, 2500, 'la rueda del cliente'); await espera(60); };
  const ruFila = pre => mvTxt(W.document.querySelector(`#movil .hoja [data-${pre}-abre="cliente"] .v > span:last-child`) || W.document.querySelector(`#movil .hoja [data-${pre}-abre="cliente"] .v`));
  const ruCierra = async que => { await hasta(() => !ruHoja(), 3000, que + ' no la cerró'); await espera(60); };
  const ruTarea = async id => { clicCara(`#movil [data-a="tver"][data-id="${id}"]`); await hojaCara('.mv-ttxt', 'la hoja de la tarea'); await hasta(ruHoja, 1500, 'la hoja abierta'); };
  const ruCita = async (tipo, txt) => { gdEscribe(txt); await espera(40); gdTipo(tipo); await espera(60); gdIntro(); await hojaCara('[data-ct="txt"]', 'la hoja de la cita'); await hasta(ruHoja, 1500, 'la hoja abierta'); };
  const ruRec = async (alm, f) => (await M._in.idbAll(alm)).find(f);
  const ruHora = k => W.document.querySelector(`#movil .hoja .ruedas [data-rueda="${k}"]`), ruHoraVe = () => [ruHora('h'), ruHora('m')].map(r => r.getAttribute('aria-valuetext')).join(':');
  const ruHoraPon = async (k, v) => { const r = ruHora(k), l = [...r.querySelectorAll('[data-v]')], i = l.findIndex(s => s.dataset.v === v); ok(i >= 0, 'no hay ' + v); r.querySelector('.rueda-in').scrollTop = i * l[0].offsetHeight; await hasta(() => ruHora(k).getAttribute('aria-valuetext') === v, 2000, `la rueda no pasa por ${v}`); };
  const ruTam = async (w, h) => { fr$().style.width = w + 'px'; fr$().style.height = h + 'px'; await espera(260); };
  const ruEsc = () => W.document.getElementById('movil').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  // un esporádico, ya dentro de la cara (gdEnCara vacía las tareas al empezar, y un esporádico es una)
  const ruEsp = async (C, id, txt) => { const x = { id, tipo: 'esporadico', txt, creada: '2026-11-01T09:00:00.000Z', at: '2026-11-01T09:00:00.000Z' }; await jzPone([x]); C.sv.escribirMac('tareas', id, x); await M.movil.releer(); await hasta(() => M.personal._p.esps().some(e => e.id === id), 3000, 'el esporádico ' + txt); };
  const RU_T = [{ id: 'tkru1', txt: 'RU con cliente', fecha: '2026-11-05' }, { id: 'tkru2', txt: 'RU sin cliente', fecha: '2026-11-05' }];
  const ruCon = (l, fn) => gdEnCara(async (C, key) => {
    await jzPone(l); for (const x of l) C.sv.escribirMac('tareas', x.id, { tipo: 'tarea', creada: '2026-11-01T09:00:00.000Z', at: '2026-11-01T09:00:00.000Z', ...x });
    await M.movil.releer(); await irMovil('#tareas', `#movil [data-a="tver"][data-id="${l[0].id}"]`); await fn(C, key);
  });
  const ruT = () => [{ ...RU_T[0], cliente: CLIENTE, subtareas: [{ id: 'stru1', txt: 'Una subtarea', hecha: false }] }, RU_T[1]];

  prueba('RU1', 'La hora del iPhone, más grande (D-799): filas de 40, la elegida a 25 y las demás a 22, la banda de 44, tres horas enteras y los bordes difuminados; con 700 px de alto o menos (pequeño o tumbado), como antes y sin difuminar', async () => {
    await gdEnCara(async () => {
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); await ruCita('sesion', 'RU1');
      clicCara('#movil .hoja [data-ct-abre="hora"]'); await hasta(() => ruHora('h'), 2000, 'las ruedas'); await espera(120);
      const mide = () => { const r = ruHora('h'), s = [...r.querySelectorAll('[data-v]')], el = s.find(x => x.classList.contains('sel')), ot = s.find(x => !x.classList.contains('sel')), b = W.document.querySelector('#movil .hoja .ruedas .banda'), c = (x, p) => W.getComputedStyle(x)[p], m = c(r.querySelector('.rueda-in'), 'maskImage') || c(r.querySelector('.rueda-in'), 'webkitMaskImage');
        return { caja: r.closest('.ruedas').offsetHeight, fila: el.offsetHeight, sel: c(el, 'fontSize'), otra: c(ot, 'fontSize'), dos: c(W.document.querySelector('#movil .hoja .ruedas .dos'), 'fontSize'), banda: b.offsetHeight, esq: c(b, 'borderTopLeftRadius'), difumina: /gradient/.test(m) }; };
      const centro = () => { const b = W.document.querySelector('#movil .hoja .ruedas .banda').getBoundingClientRect(), s = ruHora('h').querySelector('.sel').getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - (s.top + s.bottom) / 2); };
      const GR = { caja: 172, fila: 40, sel: '25px', otra: '22px', dos: '25px', banda: 44, esq: '12px', difumina: true }, PQ = { caja: 130, fila: 26, sel: '21px', otra: '19px', dos: '23px', banda: 30, esq: '10px', difumina: false };
      for (const [w, h, q] of [[402, 874, GR], [375, 701, GR], [375, 667, PQ], [874, 402, PQ]]) {
        await ruTam(w, h); const m = mide(); if (q === GR) m.caja = Math.abs(m.caja - 170) <= 2 ? 172 : m.caja;
        igual(m, q, `a ${w}×${h}`); ok(centro() <= 1, `a ${w}×${h}, la hora no está centrada en su banda: ${centro()}`); igual(ruHoraVe(), '10:00', `a ${w}×${h}, la hora`);
      }
    });
  });

  prueba('RU2', 'Girar el iPhone con la hora abierta (D-799): sigue en la misma hora, a un lado y al otro, y es la que se guarda', async () => {
    await gdEnCara(async C => {
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); await ruCita('reunion', 'RU2');
      clicCara('#movil .hoja [data-ct-abre="hora"]'); await hasta(() => ruHora('h'), 2000, 'las ruedas'); await espera(120);
      await ruHoraPon('h', '17'); await ruHoraPon('m', '35'); await espera(220);
      for (const [w, h, f] of [[812, 375, 26], [375, 812, 40], [375, 667, 26], [402, 874, 40]]) { await ruTam(w, h); igual([ruHoraVe(), ...['h', 'm'].map(k => Math.round(ruHora(k).querySelector('.rueda-in').scrollTop))], ['17:35', 17 * f, 7 * f], `a ${w}×${h}`); }
      await ruAbre('ct'); await ruGira(NOMBRE); sinAviso(); clicCara('#movil .hoja [data-ct-a="si"]'); await xfGuardado('crear la reunión');
      const r = await ruRec('tareas', t => t.txt === 'RU2'); igual([r && r.hora, C.errores], ['17:35', undefined], 'la hora guardada');
    });
  });

  prueba('RU3', 'Crear una sesión con las ruedas de la hora en marcha (D-799): vale la hora que se ve; también al tocar otra fila; «Sin hora» y «Sin fecha» la quitan, paradas o en marcha', async () => {
    await gdEnCara(async () => {
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]');
      const abreHora = async () => { clicCara('#movil .hoja [data-ct-abre="hora"]'); await hasta(() => ruHora('h'), 2000, 'las ruedas'); await espera(120); }, vHora = () => mvTxt(W.document.querySelector('#movil .hoja [data-ct-abre="hora"] .v'));
      const fin = async (txt, hora) => { sinAviso(); await xfGuardado('crear ' + txt); const r = await ruRec('tareas', t => t.txt === txt); ok(r, 'no se creó ' + txt); igual(r.hora || '', hora, txt); };
      // con la hora en marcha, «Crear»
      await ruCita('sesion', 'RU3 a'); await ruAbre('ct'); await ruGira(NOMBRE); await abreHora(); await ruHoraPon('h', '16'); clicCara('#movil .hoja [data-ct-a="si"]'); await fin('RU3 a', '16:00');
      // en marcha, la fila «Cliente»; y al volver, «Sin hora» en marcha
      await ruCita('sesion', 'RU3 b'); await abreHora(); await ruHoraPon('m', '45'); clicCara('#movil .hoja [data-ct-abre="cliente"]'); await hasta(ruCol, 2000, 'la rueda del cliente'); igual(vHora(), '10:45', 'la hora en marcha, al tocar «Cliente»');
      await ruGira(NOMBRE); await abreHora(); igual(ruHoraVe(), '10:45', 'al volver'); await ruHoraPon('h', '20'); clicCara('#movil .hoja [data-ct-sinhora]'); await espera(260); igual(vHora(), 'Sin hora', '«Sin hora» en marcha');
      clicCara('#movil .hoja [data-ct-a="si"]'); await fin('RU3 b', '');
      // «Sin hora» parada
      await ruCita('sesion', 'RU3 c'); await ruAbre('ct'); await ruGira(NOMBRE); await abreHora(); await ruHoraPon('h', '12'); await espera(220); clicCara('#movil .hoja [data-ct-sinhora]'); await espera(260); igual(vHora(), 'Sin hora', '«Sin hora» parada'); clicCara('#movil .hoja [data-ct-a="si"]'); await fin('RU3 c', '');
      // «Sin fecha», tras tocar «Fecha» en marcha
      await ruCita('sesion', 'RU3 d'); await ruAbre('ct'); await ruGira(NOMBRE); await abreHora(); await ruHoraPon('h', '19'); clicCara('#movil .hoja [data-ct-abre="fecha"]'); await hojaCara('[data-ct-dia=""]', 'el calendario'); igual(vHora(), '19:00', 'al tocar «Fecha»');
      clicCara('#movil .hoja [data-ct-dia=""]'); await espera(260); ok(!W.document.querySelector('#movil .hoja [data-ct-abre="hora"]'), 'sin fecha, sigue la hora'); clicCara('#movil .hoja [data-ct-a="si"]'); sinAviso(); await xfGuardado('crear RU3 d');
      const r = await ruRec('tareas', t => t.txt === 'RU3 d'); igual([r.fecha || '', r.hora || ''], ['', ''], 'sin fecha');
    });
  });

  prueba('RU4', 'El cliente de una tarea, en una rueda (D-800, D-864): girar es mirar, y «Guardar», parada o en marcha, no lo cambia; tocar un nombre lo pone en su fila sin redibujar la hoja; tocar «Sin cliente» lo quita', async () => {
    await ruCon(ruT(), async () => {
      await ruTarea('tkru2'); await ruAbre('ed'); igual([ruVe(), ruFila('ed'), ruOps()[0].querySelector('.r-antes')], ['Sin cliente', 'Sin cliente', null], 'abierta sin cliente');
      const col = ruCol(); await ruGira(NOMBRE); igual(ruFila('ed'), 'Sin cliente', 'al girarla'); await ruToca(NOMBRE); igual([ruFila('ed'), ruCol() === col, ruMarcas()], [NOMBRE, true, [NOMBRE]], 'al tocarlo'); sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await xfGuardado('guardar'); igual((await ruRec('tareas', t => t.id === 'tkru2')).cliente, CLIENTE, 'parada');
      // en marcha: sin esperar ni al aviso de desplazarse
      await ruTarea('tkru1'); await ruAbre('ed'); igual([ruVe(), ruMarcas()], [NOMBRE, [NOMBRE]], 'abierta en su cliente'); ruPon('Sin cliente'); clicCara('#movil .hoja [data-ed-a="guardar"]'); await ruCierra('«Guardar» en marcha'); igual((await ruRec('tareas', t => t.id === 'tkru1')).cliente || '', CLIENTE, 'girar lo ha quitado');
      await ruTarea('tkru1'); await ruAbre('ed'); ruOps()[0].click(); sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await xfGuardado('guardar tras tocar «Sin cliente»'); igual((await ruRec('tareas', t => t.id === 'tkru1')).cliente || '', '', '«Sin cliente», tocado y sin esperar');
    });
  });

  prueba('RU5', 'Abrir la rueda del cliente y no moverla no cambia nada (D-800): ni una operación ni la pregunta de «sin guardar»; tampoco con un cliente que ya no está, que sigue puesto y sale al final con un nombre legible', async () => {
    const colas = () => Object.keys(W.localStorage).filter(k => /^mesa-movil-ops/.test(k)).reduce((n, k) => n + JSON.parse(W.localStorage.getItem(k) || '[]').length, 0);
    await ruCon([...ruT(), { id: 'tkru3', txt: 'RU de uno que se fue', fecha: '2026-11-05', cliente: 'ru-ya-no-esta' }], async () => {
      for (const [id, ve] of [['tkru1', NOMBRE], ['tkru2', 'Sin cliente'], ['tkru3', 'Cliente que ya no está']]) {
        await ruTarea(id); await ruAbre('ed'); await espera(220); igual([ruVe(), ruFila('ed')], [ve, ve], id); if (id === 'tkru3') igual(ruTx(ruOps().pop()), ve, 'no va al final');
        clicCara('#movil .hoja [data-ed-abre="cliente"]'); await espera(80); ok(!ruCol(), 'tocar su fila otra vez no la pliega'); await ruAbre('ed'); igual(ruVe(), ve, id + ', otra vez');
        clicCara('#movil .hoja [data-ed-a="guardar"]'); await ruCierra('«Guardar» sin cambios'); igual(colas(), 0, id + ': guardó algo');
        await ruTarea(id); await ruAbre('ed'); clicCara('#movil .hoja [data-ed-a="cancelar"]'); await ruCierra('«Cancelar» sin cambios (preguntó)'); igual((await ruRec('tareas', t => t.id === id)).cliente || '', id === 'tkru1' ? CLIENTE : id === 'tkru3' ? 'ru-ya-no-esta' : '', id + ', guardada');
      }
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); await ruCita('reunion', 'RU5'); await ruAbre('ct'); await espera(220); igual([ruVe(), mvTxt(W.document.querySelector('#movil .hoja .ex'))], ['Elige', 'Elige su cliente'], 'una reunión'); clicCara('#movil .hoja [data-ct-a="no"]'); await ruCierra('«Cancelar» en la reunión (preguntó)');
    });
  });

  prueba('RU6', 'Con la rueda del cliente en marcha (D-800, D-864): tocar otra fila, marcar una subtarea, plegarla o cerrar la hoja no cambia nada, porque girar es mirar; con un nombre tocado, todo eso lo conserva, y Esc o tocar fuera preguntan', async () => {
    await ruCon(ruT(), async () => {
      await ruTarea('tkru2');
      await ruAbre('ed'); ruPon(NOMBRE); clicCara('#movil .hoja [data-ed-abre="fecha"]'); await hojaCara('.selcal', 'el calendario'); igual(ruFila('ed'), 'Sin cliente', 'girada, al tocar «Fecha»');
      await ruAbre('ed'); ruPon(NOMBRE); ruEsc(); await ruCierra('Esc con la rueda girada (preguntó)');
      await ruTarea('tkru2'); await ruAbre('ed'); ruOps().find(o => ruTx(o) === NOMBRE).click(); clicCara('#movil .hoja [data-ed-abre="fecha"]'); await hojaCara('.selcal', 'el calendario'); igual(ruFila('ed'), NOMBRE, 'tocado, al tocar «Fecha»');
      await ruAbre('ed'); igual([ruVe(), ruMarcas()], [NOMBRE, [NOMBRE]], 'al volver a abrirla'); clicCara('#movil .hoja [data-ed-abre="cliente"]'); await espera(80); igual(ruFila('ed'), NOMBRE, 'al plegarla');
      ruEsc(); await espera(420); igual([!!ruHoja(), mvTxt(W.document.querySelector('#movil .hoja .mv-desc-t'))], [true, '¿Descartar los cambios?'], 'Esc con el cliente cambiado');
      clicCara('#movil .hoja [data-desc="seguir"]'); await espera(80); igual(ruFila('ed'), NOMBRE, 'al seguir editando'); clicCara('#movil .velo'); await espera(420); igual([!!ruHoja(), mvTxt(W.document.querySelector('#movil .hoja .mv-desc-t'))], [true, '¿Descartar los cambios?'], 'tocar fuera');
    });
    await ruCon(ruT(), async () => {
      await ruTarea('tkru1'); await ruAbre('ed'); await ruToca('Sin cliente'); clicCara('#movil .hoja [data-ed-ck="stru1"]'); await espera(120); igual([ruFila('ed'), ruVe(), ruMarcas()], ['Sin cliente', 'Sin cliente', []], 'al marcar una subtarea');
      sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await xfGuardado('guardar'); const r = await ruRec('tareas', t => t.id === 'tkru1'); igual([r.cliente || '', r.subtareas[0].hecha], ['', true], 'lo guardado');
    });
  });

  prueba('RU7', 'Girar la rueda del cliente no mueve ni cierra la hoja (D-800, como la hora): tampoco arriba del todo, tirando hacia abajo', async () => {
    await ruCon(ruT(), async () => {
      await ruTarea('tkru2'); await ruAbre('ed'); const h = ruHoja(); h.scrollTop = 0;
      const quieta = que => igual([ruHoja() === h, h.style.transform || '', h.style.transition || ''], [true, '', ''], que);
      await arrastrarMv(ruCol(), 260, 6, 12); quieta('arrastrando hacia abajo en la primera'); await espera(420); quieta('al soltar');   // ahí la rueda no puede ir más arriba: el gesto se frena y no va a ningún sitio (D-389)
      await ruGira(NOMBRE); h.scrollTop = 0; igual(await arrastrarMv(ruCol(), 200, 6, 12), false, 'con la rueda bajada, el gesto no le llega'); quieta('con la rueda bajada'); await ruGira('Sin cliente'); await arrastrarMv(ruOps()[1], -160, 6, 12); await espera(300); quieta('hacia arriba');
      clicCara('#movil .hoja [data-ed-a="cancelar"]'); await ruCierra('«Cancelar»');
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); gdFoco(); await espera(40); clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(ruCol, 2500, 'la rueda de la barra'); await hasta(ruHoja, 1500, 'la hoja abierta'); const b = ruHoja();
      await arrastrarMv(ruCol(), 260, 6, 12); await espera(420); ok(ruHoja() === b, 'en la barra, girar cierra la hoja');
    });
  });

  prueba('RU8', 'El cliente de la barra de crear (D-800): girar no cambia nada hasta «Listo», también en marcha; «Cancelar» y Esc lo dejan como estaba; girar sin tocar a nadie no lo pone (D-884), y con uno marcado hay que tocarlo para quitarlo (D-863); salen también los esporádicos', async () => {
    await gdEnCara(async C => {
      await ruEsp(C, 'espru8', 'Esporádico RU8');
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); gdEscribe('Tarea RU8');
      const chip = () => { const c = W.document.querySelector('#movil .mv-nb[data-nb="t"] .nueva-meta [data-a="ncliente"]'); return c ? c.textContent.includes(NOMBRE) : false; };
      const abre = async () => { clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(ruCol, 2500, 'la rueda'); await hasta(ruHoja, 1500, 'la hoja abierta'); await espera(60); };
      await abre(); igual([ruVe(), ruOps().some(o => /RU8/.test(ruTx(o))), mvTxt(ruHoja().querySelector('.pie'))], ['Sin cliente', true, 'Cancelar Listo'], 'la hoja');
      await ruGira(NOMBRE); ok(!chip(), 'girar ya lo pone'); clicCara('#movil .hoja [data-a2="cancelar"]'); await ruCierra('«Cancelar»'); ok(!chip(), '«Cancelar» lo pone');
      await abre(); igual(ruVe(), 'Sin cliente', 'al volver'); ruPon(NOMBRE); ruEsc(); await ruCierra('Esc'); ok(!chip(), 'Esc lo pone');
      await abre(); ruPon(NOMBRE); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); ok(!chip(), '«Listo» en marcha pone el del centro');
      await abre(); await ruToca(NOMBRE); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); ok(chip(), 'tocarlo y «Listo» no lo pone'); igual(gdIn().value, 'Tarea RU8', 'lo escrito');
      await abre(); igual([ruVe(), ruMarcas()], [NOMBRE, [NOMBRE]], 'abierta en el puesto'); await ruGira('Sin cliente'); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); ok(chip(), 'girar a «Sin cliente» lo quita, con él marcado');
      await abre(); await ruToca('Sin cliente'); clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('«Listo»'); ok(!chip(), 'tocar «Sin cliente» no lo quita');
      await gdCliente(CLIENTE); sinAviso(); gdIntro(); await xfGuardado('crear la tarea'); igual((await ruRec('tareas', t => t.txt === 'Tarea RU8')).cliente, CLIENTE, 'la tarea creada');
    });
  });

  prueba('RU9', 'Una reunión nueva y su cliente (D-800): «Elige» no es un cliente («Elige su cliente.», con la rueda abierta); el elegido sale bajo el título y en su fila; volver a «Elige» lo quita; «Crear» en marcha vale; un esporádico, también', async () => {
    await gdEnCara(async C => {
      await ruEsp(C, 'espru9', 'Esporádico RU9');
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); const bajo = () => mvTxt(W.document.querySelector('#movil .hoja .ex')), error = () => mvTxt(W.document.querySelector('#movil .hoja .resp-err'));
      await ruCita('reunion', 'RU9 a'); clicCara('#movil .hoja [data-ct-a="si"]'); await hasta(ruCol, 2000, 'la rueda, al faltar su cliente'); igual([error(), ruVe()], ['Elige su cliente.', 'Elige'], 'sin cliente');
      await ruGira(NOMBRE); igual([bajo(), ruFila('ct')], [NOMBRE, NOMBRE], 'elegido'); await ruGira('Elige'); igual([bajo(), ruFila('ct')], ['Elige su cliente', 'Elige'], 'vuelto a «Elige»');
      clicCara('#movil .hoja [data-ct-a="si"]'); await espera(80); igual([error(), !!ruHoja()], ['Elige su cliente.', true], '«Elige» crea sin cliente');
      ruPon('Esporádico RU9'); sinAviso(); clicCara('#movil .hoja [data-ct-a="si"]'); await xfGuardado('crear en marcha'); const r = await ruRec('tareas', t => t.txt === 'RU9 a'); ok((r.clientes || [r.cliente]).includes('espru9'), 'su cliente: ' + json(r.clientes || r.cliente));
    });
  });

  prueba('RU10', 'Girar el iPhone con la rueda del cliente abierta (D-800): sigue en el mismo cliente y centrado en su banda, con filas de 40 o, tumbado, de 34', async () => {
    await ruCon(ruT(), async () => {
      await ruTarea('tkru1'); await ruAbre('ed'); await ruGira(NOMBRE); const i = ruOps().findIndex(o => ruTx(o) === NOMBRE); ok(i > 0, 'el cliente de prueba, el primero');
      for (const [w, h, f] of [[812, 375, 34], [375, 812, 40], [375, 667, 40], [874, 402, 34], [402, 874, 40]]) {
        await ruTam(w, h); const b = W.document.querySelector('#movil .hoja .mv-rcli-b').getBoundingClientRect(), s = ruOps()[i].getBoundingClientRect(), c = W.document.querySelector('#movil .hoja .mv-rcli').getBoundingClientRect();
        igual([ruVe(), ruOps()[i].offsetHeight, Math.round(ruCol().scrollTop), Math.round(b.height)], [NOMBRE, f, i * f, f + 4], `a ${w}×${h}`); ok(Math.abs((b.top + b.bottom) / 2 - (s.top + s.bottom) / 2) <= 1, `a ${w}×${h}, fuera de su banda`); ok(c.width <= 560.5 && c.left >= 0 && c.right <= w, `a ${w}×${h}, la caja se sale: ${c.left}–${c.right}`);
      }
      clicCara('#movil .hoja [data-ed-a="guardar"]'); await ruCierra('«Guardar» sin cambios');
    });
  });

  prueba('RU11', 'La rueda con nombres largos y con muchos clientes (D-800): a 375 px, el nombre cabe en su fila (encogido y, si hace falta, en dos líneas), sin cortar ni salirse; con 30 clientes se llega al último y se guarda ese', async () => {
    const largo = 'Restaurante Mirador de la Bahía de Poniente', muylargo = 'Asociación de Artesanos del Puerto Viejo de Levante';
    await ruCon(ruT(), async () => {
      const L = M._in.CL, n0 = L.length; L.push({ id: 'ru-largo', name: largo }, { id: 'ru-muylargo', name: muylargo }); for (let k = 0; k < 28; k++) L.push({ id: 'ru-c' + k, name: 'Cliente RU número ' + (k + 1) });
      try {
        await ruTam(375, 667); await ruTarea('tkru2'); await ruAbre('ed'); ok(ruOps().length >= 31, 'no están todos: ' + ruOps().length);
        for (const t of [largo, muylargo]) { await ruSolo(t); const o = ruOps().find(x => ruTx(x) === t), s = o.lastElementChild, r = o.getBoundingClientRect(), q = s.getBoundingClientRect(); ok(s.scrollWidth <= s.clientWidth + 1 && s.scrollHeight <= s.clientHeight + 2, `«${t}», cortado: ${s.scrollWidth}/${s.clientWidth} ${s.scrollHeight}/${s.clientHeight}`); ok(q.top >= r.top - 1 && q.bottom <= r.bottom + 1 && q.left >= r.left && q.right <= r.right, `«${t}» se sale de su fila`); ok(parseFloat(W.getComputedStyle(o).fontSize) >= 15.4, 'por debajo del suelo');
          const g = W.document.createRange(); g.selectNodeContents(s); const der = Math.max(...[...g.getClientRects()].map(c => c.right)), izq = o.querySelector('.av').getBoundingClientRect().left; ok(Math.abs((izq + der) / 2 - (r.left + r.right) / 2) <= 5, `«${t}», corrido: ${Math.round(izq - r.left)} a la izquierda y ${Math.round(r.right - der)} a la derecha`); }
        ok(ruOps().some(o => o.classList.contains('r-dos')), 'ninguno en dos líneas');
        await ruSolo('Cliente RU número 28'); igual(ruFila('ed'), 'Cliente RU número 28', 'el último');
        const gira = async (t, tams) => { const i = ruOps().findIndex(o => ruTx(o) === t); for (const [w, h, f] of tams) { await ruTam(w, h); igual([ruVe(), ruFila('ed'), ruOps()[i].offsetHeight, Math.round(ruCol().scrollTop)], [t, t, f, i * f], `«${t}» a ${w}×${h}`); const o = ruOps()[i], s = o.lastElementChild, r = o.getBoundingClientRect(), g = W.document.createRange(); g.selectNodeContents(s); const der = Math.max(...[...g.getClientRects()].map(c => c.right)), izq = o.querySelector('.av').getBoundingClientRect().left; ok(Math.abs((izq + der) / 2 - (r.left + r.right) / 2) <= 5 && s.scrollWidth <= s.clientWidth + 1, `«${t}» a ${w}×${h}, corrido o cortado`); } };
        await gira('Cliente RU número 28', [[812, 375, 34], [375, 812, 40], [874, 402, 34], [375, 667, 40]]);   // al final de la lista: sin volver a medir, saldría otro
        await ruSolo(largo); await gira(largo, [[812, 375, 34], [375, 667, 40]]);
        const fila = W.document.querySelector('#movil .hoja [data-ed-abre="cliente"]'); await ruSolo(muylargo); ok(fila.scrollWidth <= fila.clientWidth + 1, 'la fila «Cliente» se sale con el nombre largo');
      } finally { L.splice(n0); }
    });
  });

  prueba('RU12', 'La rueda con el teclado y con VoiceOver (D-800, D-863): una lista que se llama «Cliente», de varios, con la del centro y las marcadas dichas y sin leer el círculo; las flechas van de una en una, no se pasan de los extremos y solo miran; Intro y Espacio ponen o quitan la del centro', async () => {
    await ruCon(ruT(), async () => {
      await ruTarea('tkru2'); await ruAbre('ed'); const c = ruCol(), tecla = k => c.dispatchEvent(new W.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
      igual([c.getAttribute('role'), c.getAttribute('aria-label'), c.tabIndex, W.document.querySelector('#movil .hoja .mv-rcli-b').getAttribute('aria-hidden')], ['listbox', 'Cliente', 0, 'true'], 'la lista');
      igual(ruOps().filter(o => o.getAttribute('aria-selected') === 'true').map(ruTx), ['Sin cliente'], 'la elegida'); ok(ruOps().slice(1).every(o => o.querySelector('.r-antes[aria-hidden="true"] .av')), 'un círculo que se lee o que falta');
      const it = ruOps()[1].querySelector('.r-antes .av'); igual(W.getComputedStyle(it).fontStyle, 'normal', 'la letra del círculo, en cursiva');
      tecla('ArrowUp'); await espera(320); igual(ruVe(), 'Sin cliente', 'arriba, en el primero'); tecla('ArrowDown'); await hasta(() => ruVe() === ruTx(ruOps()[1]), 2500, 'la flecha abajo no avanza'); await espera(220);
      igual([c.getAttribute('aria-activedescendant'), ruFila('ed'), c.getAttribute('aria-multiselectable')], [ruOps()[1].id, 'Sin cliente', 'true'], 'tras la flecha'); igual(ruOps().filter(o => o.getAttribute('aria-selected') === 'true').map(ruTx), ['Sin cliente'], 'girar no la elige: VoiceOver lo dice');
      const dicho = () => [ruFila('ed'), ruOps()[1].getAttribute('aria-checked')], uno = ruTx(ruOps()[1]); tecla('Enter'); await espera(260); igual(dicho(), [uno, 'true'], 'Intro no la pone'); tecla(' '); await hasta(() => ruVe() === 'Sin cliente', 2500, 'quitado el único, no va a «Sin cliente»'); await espera(220); igual(dicho(), ['Sin cliente', 'false'], 'Espacio no la quita');
      tecla('ArrowDown'); await hasta(() => ruVe() === uno, 2500, 'la flecha abajo, otra vez'); await espera(220); tecla('ArrowUp'); await hasta(() => ruVe() === 'Sin cliente', 2500, 'la flecha arriba no vuelve');
    });
  });

  prueba('RU13', 'Con la hoja abierta (D-800): si su cliente se borra en el Mac, sigue puesto con su nombre y guardar no lo cambia; si se va la conexión, la rueda sigue y lo elegido no se pierde', async () => {
    await ruCon(ruT(), async C => {
      await ruTarea('tkru1'); await ruAbre('ed'); const L = M._in.CL, i = L.findIndex(x => x.id === CLIENTE), g = L[i]; ok(i >= 0, 'sin el cliente de prueba');
      L.splice(i, 1);
      try {
        clicCara('#movil .hoja [data-ed-abre="fecha"]'); await hojaCara('.selcal', 'el calendario'); igual(ruFila('ed'), NOMBRE, 'su nombre, al redibujar'); await ruAbre('ed'); igual([ruVe(), ruTx(ruOps().pop())], [NOMBRE, NOMBRE], 'en la rueda');
        clicCara('#movil .hoja [data-ed-a="guardar"]'); await ruCierra('«Guardar» sin cambios'); igual(gdCola('mesa-movil-ops2').length, 0, 'guardó algo'); igual((await ruRec('tareas', t => t.id === 'tkru1')).cliente, CLIENTE, 'su cliente');
      } finally { L.splice(i, 0, g); }
      await ruTarea('tkru2'); await ruAbre('ed'); await ruToca(NOMBRE); C.corte.red = false; W.dispatchEvent(new W.Event('offline')); await espera(260); igual([!!ruHoja(), ruFila('ed'), ruMarcas()], [true, NOMBRE, [NOMBRE]], 'sin conexión');
      W.dispatchEvent(new W.Event('online')); C.corte.red = true; await espera(200); sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await xfGuardado('guardar al volver la conexión'); igual((await ruRec('tareas', t => t.id === 'tkru2')).cliente, CLIENTE, 'lo elegido');
    });
  });
  prueba('RU16', 'La rueda del cliente, recién abierta, sale entera por encima de «Cancelar · Guardar» (D-800): en el iPhone pequeño, con la fila «Cliente» abajo, y tumbado; también cuando la abre «Elige su cliente.»', async () => {
    const entera = async que => { await hasta(ruCol, 2500, 'la rueda'); await espera(650); const c = W.document.querySelector('#movil .hoja .mv-rcli').getBoundingClientRect(), p = ruHoja().querySelector('.pie').getBoundingClientRect(), h = ruHoja().getBoundingClientRect(); ok(c.bottom <= p.top + 1 && c.top >= h.top, `${que}: la rueda va de ${Math.round(c.top)} a ${Math.round(c.bottom)}, la hoja empieza en ${Math.round(h.top)} y el pie en ${Math.round(p.top)}`); };
    await gdEnCara(async () => {
      for (const [w, h] of [[375, 667], [874, 402]]) {
        await ruTam(w, h); await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); await ruCita('sesion', 'RU16'); ruHoja().scrollTop = 0; await ruAbre('ct'); await entera(`una sesión a ${w}×${h}`);
        clicCara('#movil .hoja [data-ct-abre="cliente"]'); await espera(80); ruHoja().scrollTop = 0; clicCara('#movil .hoja [data-ct-a="si"]'); await entera(`«Elige su cliente.» a ${w}×${h}`);
        clicCara('#movil .hoja [data-ct-a="no"]'); await ruCierra('«Cancelar»');
      }
    });
    await ruCon(ruT(), async () => { await ruTam(874, 402); await ruTarea('tkru1'); ruHoja().scrollTop = 0; await ruAbre('ed'); await entera('una tarea, tumbado'); igual(ruVe(), NOMBRE, 'el cliente'); });
  });

  prueba('RU17', 'Tocar un nombre de la rueda lleva a él deslizándose, sin saltar (D-800), y se guarda; en la tarea, en la reunión nueva y en la barra', async () => {
    const desliza = async que => {
      const col = ruCol(), l = ruOps(), k = Math.min(l.length - 1, 4), fin = k * l[0].offsetHeight; ok(k >= 2 && Math.round(col.scrollTop) === 0, que + ': no empieza en la primera');
      l[k].click(); ok(col.scrollTop < fin - 4, `${que}: ha saltado de golpe a ${Math.round(col.scrollTop)} de ${fin}`); await hasta(() => Math.round(col.scrollTop) === fin && ruVe() === ruTx(l[k]), 2500, que + ': no llega al nombre tocado'); await espera(200); return ruTx(l[k]);
    };
    const mas = async fn => { const L = M._in.CL, n0 = L.length; for (let k = 0; k < 6; k++) L.push({ id: 'ru-t' + k, name: 'Tocado RU ' + (k + 1) }); try { await fn(L); } finally { L.splice(n0); } };
    await ruCon(ruT(), () => mas(async L => {
      await ruTarea('tkru2'); await ruAbre('ed'); const t = await desliza('la tarea'); igual(ruFila('ed'), t, 'su fila'); clicCara('#movil .hoja [data-ed-a="cancelar"]'); await hasta(() => W.document.querySelector('#movil .hoja [data-desc="seguir"]'), 2000, 'la pregunta de descartar'); clicCara('#movil .hoja [data-desc="seguir"]'); await espera(80);
      sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await xfGuardado('guardar'); igual((await ruRec('tareas', x => x.id === 'tkru2')).cliente, L.find(c => c.name === t).id, 'lo guardado');
      await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); await ruCita('reunion', 'RU17'); await ruAbre('ct'); igual(await desliza('la reunión'), ruFila('ct'), 'su fila en la reunión');
      const f = W.document.querySelector('#movil .hoja [data-ct-abre="cliente"] .v > span:last-child'); igual(W.getComputedStyle(f).textOverflow, 'ellipsis', 'un nombre largo, en la fila de la reunión');
    }));
    await gdEnCara(() => mas(async () => { await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); gdFoco(); await espera(40); clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(ruCol, 2500, 'la rueda de la barra'); await hasta(ruHoja, 1500, 'la hoja abierta'); await espera(60); await desliza('la barra'); }));
  });

  prueba('RU18', 'Si rueda.js no llega (D-801), la hoja del cliente lo dice y sus botones responden; en una tarea se guarda lo demás sin tocar su cliente', async () => {
    await ruCon(ruT(), async () => {
      const pieza = W.RuedaComun; W.RuedaComun = undefined;
      try {
        await ruTarea('tkru1'); clicCara('#movil .hoja [data-ed-abre="cliente"]'); await espera(120); ok(/Recarga la Mesa/.test(mvTxt(W.document.querySelector('#movil .hoja .mv-rcli'))), 'no lo dice'); clicCara('#movil .hoja [data-ed-ck="stru1"]'); await espera(80);
        sinAviso(); clicCara('#movil .hoja [data-ed-a="guardar"]'); await xfGuardado('guardar'); const r = await ruRec('tareas', t => t.id === 'tkru1'); igual([r.cliente, r.subtareas[0].hecha], [CLIENTE, true], 'lo guardado');
        await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); gdFoco(); await espera(40);
        for (const q of ['cancelar', 'listo']) { clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(() => ruHoja() && ruHoja().querySelector('[data-a2="listo"]'), 2000, 'la hoja de la barra'); clicCara(`#movil .hoja [data-a2="${q}"]`); await ruCierra('«' + q + '»'); }
      } finally { W.RuedaComun = pieza; }
    });
  });
  // ---- /ruedas · lote 2 ----

  // ---- mesa-dentro · lote 3 ---- la Mesa decide su diseño por su hueco (la ventana menos la barra), no por la ventana (D-810, D-811)
  // Una regla de cada archivo y de cada ancho: [de, a (px, incluidos), HTML de la sonda, propiedad, valor solo dentro de ese tramo]
  const MD_TODO = 9999, MD_REGLAS = [
    [0, 560, '<div class="pbody"></div>', 'gridTemplateAreas', '"cab" "izq" "col"'], [0, 560, '<div class="dl-ops"></div>', 'columnGap', '8px'],
    [0, 719, '<div class="igcard"></div>', 'flexDirection', 'column'],
    [0, 720, '<div class="brand"><span></span></div>', 'display', 'none'], [0, 720, '<div class="vcp-panel"></div>', 'paddingBottom', '16px'], [0, 720, '<div class="cmp-cab"></div>', 'flexWrap', 'wrap'],
    [0, 719, '<div class="pp-in"></div>', 'rowGap', '12px'], [1100, 1399, '<div class="pp-in"><div class="pt-t" data-t="hoy"></div></div>', 'minHeight', '172px'], [1100, MD_TODO, '<div class="pt-baj"></div>', 'minHeight', '96px'], [0, 720, '<div class="pp-ml-cab"></div>', 'display', 'none'], [0, 720, '<div class="main"><section class="hv"></section></div>', 'flexBasis', '0%'],
    [721, 820, '<div class="calhead kvh"></div>', 'columnGap', '6px'],
    [0, 760, '<button class="nubest" data-k="mal"><b class="nubest-t"></b></button>', 'display', 'none'],
    [0, 900, '<div class="dz-mid"></div>', 'paddingTop', '10px'], [0, 900, '<div class="lb-scroll"></div>', 'paddingTop', '10px'], [901, MD_TODO, '<div class="lb-it"><i class="lb-ord"></i></div>', 'display', 'none'],
    [0, 980, '<div class="cont"></div>', 'display', 'flex'], [0, 980, '<div class="cont"><div class="vc-lado"></div></div>', 'display', 'flex'], [0, 980, '<div class="pp-ep-ag"></div>', 'display', 'flex'],
    [0, 1000, '<button class="webbtn"><i class="w2"></i></button>', 'display', 'none'],
    [0, 1100, '<button class="nubest" data-k="mal"></button>', 'maxWidth', '200px'],
    [0, 1180, '<button class="webbtn"><i class="w1"></i></button>', 'display', 'none'], [0, 1180, '<div class="cmp-tl"></div>', 'height', '120px'],
    [981, 1240, '<div class="pp-ep-ag"></div>', 'gridRowStart', '1']];
  const mdMarco = async px => { const f = $('mesa'); f.style.width = px + 'px'; if (W.innerWidth !== px) f.style.width = 2 * px - W.innerWidth + 'px'; ok(W.innerWidth === px, 'la ventana de prueba no llega a ' + px); await new Promise(r => W.requestAnimationFrame(() => W.requestAnimationFrame(r))); };
  // lo que se ve de cada regla ahora: la lista de las que se aplican (su número en MD_REGLAS)
  const mdSondas = async () => {
    // el editor, el diseñador y la nube ponen su estilo al abrirse: aquí, sus reglas por ancho tal como están escritas en su archivo
    let css = ''; for (const f of ['nube.js', 'libre.js', 'diseno.js']) { const t = await (await W.fetch(f + '?md=' + Date.now())).text(); for (const m of t.matchAll(/@media [^{;`]*(?:min|max)-width[^{]*\{#mesa/g)) { let i = m.index, n = 0; do { if (t[i] === '{') n++; else if (t[i] === '}') n--; i++; } while (n || t[i - 1] !== '}'); css += t.slice(m.index, i) + '\n'; } }
    const c = D.createElement('div'), st = D.createElement('style'); st.textContent = css; c.md = st; D.head.append(st); c.className = 'md-sondas'; c.style.cssText = 'position:absolute;visibility:hidden;width:0;height:0;overflow:hidden'; c.innerHTML = MD_REGLAS.map(r => `<div>${r[2]}</div>`).join(''); M._in.root().append(c); return c;
  };
  const mdVe = c => MD_REGLAS.map((r, i) => { let e = c.children[i].firstElementChild; while (e.firstElementChild) e = e.firstElementChild; return W.getComputedStyle(e)[r[3]] === r[4] ? i : -1; }).filter(i => i >= 0);
  const mdToca = px => MD_REGLAS.map((r, i) => (px >= r[0] && px <= r[1] ? i : -1)).filter(i => i >= 0);
  const MD_ANCHOS = [...new Set([560, 719, 720, 721, 760, 820, 900, 901, 980, 981, 1000, 1099, 1100, 1180, 1240].flatMap(n => [n - 1, n, n + 1]))].sort((a, b) => a - b);
  const MD_CON = (fn, conBarra = true) => async () => {   // el marco y la barra, como estaban, pase lo que pase
    const f = $('mesa'), w0 = f.style.width; let c = null;
    try { await tablero([pub(1), pub(2, 'Carrusel'), pub(3, 'Reel')]); c = await mdSondas(); if (conBarra) ok(M._test.barra && M._test.barra(0) === 0, 'la Mesa no mide su hueco'); await fn(c); }
    finally { if (c) { c.md.remove(); c.remove(); } if (M._test.barra) M._test.barra(0); f.style.width = w0; await hasta(() => W.innerWidth > 1100, 3000, 'la ventana ancha otra vez'); }
  };
  const mdFuentes = async () => { const n = new Set(); for (const p of ['index.html', 'movil.html']) for (const m of (await (await W.fetch(p)).text()).matchAll(/src="([a-z/-]+\.js)\?/g)) n.add(m[1]); n.add('nube-fotos.js'); const out = {}; for (const f of n) out[f] = await (await W.fetch(f + '?md=' + Date.now())).text(); return out; };

  prueba('MD1', 'Nadie pregunta el ancho de la ventana por su cuenta, y cada «@media» por ancho está escrita como la Mesa sabe moverla: (min|max-width:Npx), unidas con «and»; solo la cara del iPhone y la entrada, que van sin barra, son libres (D-811)', async () => {
    const F = await mdFuentes(), nombres = Object.keys(F); ok(nombres.length > 25 && F['mesa.js'] && F['movil.js'] && F['kits/motor.js'] && F['portal/supa.js'], 'no se leen los archivos: ' + nombres.length);
    const sueltos = [], raras = []; let n = 0;
    for (const [f, t] of Object.entries(F)) {
      if (f === 'movil.js' || f === 'entrada.js') continue;
      for (const m of t.matchAll(/matchMedia\(\s*['"`][^'"`]*width[^)]*\)/g)) sueltos.push(f + ': ' + m[0]);
      for (const m of t.matchAll(/@media\s*([^{;`\n]*width[^{;`\n]*)\{/g)) { n++; if (!/^\([a-z-]+:[a-z0-9]+\)( and \([a-z-]+:[a-z0-9]+\))*$/.test(m[1]) || /width:(?!\d+px)/.test(m[1])) raras.push(f + ': ' + m[1]); }
    }
    igual(sueltos, [], 'preguntan a la ventana y no a MESA._in.anchura.mira()'); igual(raras, [], 'la barra no sabría moverlas'); ok(n >= 25, 'solo se ven ' + n + ' reglas por ancho');
  });

  prueba('MD2', 'Sin barra, cada regla por ancho se aplica hasta su píxel y ni uno más, como siempre (D-810)', MD_CON(async c => {
    for (const w of MD_ANCHOS) { await mdMarco(w); igual(mdVe(c), mdToca(w), `a ${w} px`); }
  }, false));

  prueba('MD3', 'Con la barra abierta (236) y plegada (64), la Mesa aplica las reglas de su hueco, no las de la ventana, en cada umbral y a un píxel por cada lado (D-810)', MD_CON(async c => {
    for (const b of [236, 64]) {
      M._test.barra(b); igual([D.documentElement.style.getPropertyValue('--md-barra'), M._in.anchura.barra()], [b + 'px', b], 'la barra puesta');
      for (const w of MD_ANCHOS) { await mdMarco(w + b); igual(mdVe(c), mdToca(w), `con ${b} de barra y ${w} de hueco`); igual(M._in.anchura.util(), w, 'el ancho útil'); }
    }
  }));

  prueba('MD4', 'Al abrir, plegar o quitar la barra sin tocar la ventana, el diseño se recoloca en el momento y lo dice una vez (D-810)', MD_CON(async c => {
    await mdMarco(900); const A = M._in.anchura, q720 = A.mira('(max-width:720px)'); let r = 0, n = 0, alRes = null;
    const enR = () => { r++; alRes = q('.appbar').offsetHeight; }, enC = () => { n++; }; W.addEventListener('resize', enR); q720.addEventListener('change', enC);
    try {
      const alto = q('.appbar').offsetHeight; ok(alto === 52 && !q720.matches, 'a 900 px no está ancha: ' + alto); igual(mdVe(c), mdToca(900), 'sin barra');
      igual(M._test.barra(236), 236, 'lo que contesta'); igual([mdVe(c), q('.appbar').offsetHeight, q720.matches, r, n, alRes], [mdToca(664), 44, true, 1, 1, 44], 'abierta: reglas, cabecera, «estrecha», avisos y lo que mide quien oye «resize»');
      M._test.barra(236); igual([r, n], [1, 1], 'lo mismo otra vez no avisa');
      M._test.barra(64); igual([mdVe(c), q('.appbar').offsetHeight, q720.matches, r, n], [mdToca(836), 52, false, 2, 2], 'plegada');
      M._test.barra(0); igual([mdVe(c), D.documentElement.style.getPropertyValue('--md-barra'), A.util(), r, n], [mdToca(900), '', 900, 3, 2], 'quitada');
      for (const x of [-5, null, 'x']) igual(M._test.barra(x), 0, 'un ancho que no lo es');
      // la barra se mueve en el propio «resize» de la ventana, antes del «change» del navegador: el aviso no se pierde ni llega dos veces
      const mueve = () => { W.removeEventListener('resize', mueve); M._test.barra(100); }; W.addEventListener('resize', mueve); await mdMarco(700); await hasta(() => n > 2, 2000, 'el aviso de «estrecha»'); await espera(60); igual([q720.matches, n], [true, 3], 'la ventana y la barra a la vez');
    } finally { W.removeEventListener('resize', enR); q720.removeEventListener('change', enC); }
  }));

  prueba('MD5', 'Con la barra puesta se mueven todas las reglas por ancho, también las de un estilo que llega o cambia después; en el papel no hay barra; y al quitarla cada regla vuelve a decir lo de su archivo (D-810)', MD_CON(async () => {
    const reglas = () => { const l = [], ve = (rs, h) => { for (const x of rs) { if (x.media && x.cssRules && /width/.test(x.media.mediaText)) l.push([h, x.media.mediaText]); if (x.cssRules) ve(x.cssRules, h); } }; for (const h of D.styleSheets) ve(h.cssRules, (h.ownerNode && h.ownerNode.id) || ''); return l; };
    const mas = (q, b) => q.replace(/(width\s*:\s*)(\d+)px/g, (_, a, n) => a + (+n + b) + 'px'), con = (l, b) => l.map(([h, q]) => [h, h === 'mesa-entrada-css' ? q : `screen and ${mas(q, b)}, print and ${q}`]);
    const l0 = reglas(); ok(l0.length >= 25, 'reglas por ancho a la vista: ' + l0.length);
    M._test.barra(236); igual(reglas(), con(l0, 236), 'abierta'); M._test.barra(64); igual(reglas(), con(l0, 64), 'plegada: de la suya, no de la de antes');
    const s = D.createElement('style'), c = D.createElement('div'); c.className = 'md-tarde'; M._in.root().append(c); const ve = () => W.getComputedStyle(c).order;
    try {
      await mdMarco(1064); s.textContent = '@media (max-width:1000px){#mesa .md-tarde{order:1}}'; D.head.append(s); await 0; igual(ve(), '1', 'un estilo nuevo, con 1000 de hueco');
      s.textContent = '@supports (order:1){@media (hover:hover) and (min-width:1001px),(max-width:999px){#mesa .md-tarde{order:2}}}'; await 0; igual(ve(), '0', 'cambiado y dentro de otra regla, con 1000'); await mdMarco(1063); igual(ve(), '2', 'con 999');
      M._test.barra(0); s.remove(); igual(reglas(), l0, 'al quitarla');
      D.head.append(s); s.textContent = '@media (max-width:1063px){#mesa .md-tarde{order:3}}'; await 0; igual([ve(), reglas().length], ['3', l0.length + 1], 'sin barra nadie toca un estilo nuevo');
    } finally { s.remove(); c.remove(); }
  }));

  prueba('MD6', 'Lo que decide cada módulo por el ancho (el tamaño de la bandeja, el calendario, la bandeja del editor, Semana y «Mirando») mira el hueco, y Semana se corta en el momento (D-811)', MD_CON(async () => {
    const ls = W.localStorage, K = ['mesa-cal-plegado', 'mesa-lb-bandeja'], v0 = K.map(k => ls.getItem(k)), tam = () => visto(barra()), hueco = n => M._test.barra(n ? W.innerWidth - n : 0);
    try {
      K.forEach(k => ls.removeItem(k)); await mdMarco(1280); await sinTareas(); relojEn('2026-11-12T10:00:00+01:00');
      const [f1] = await poner('r1', [await foto('md-a.jpg')]); await M.addFiles([await foto('md-b.jpg')]); await M.flush(); M._in.trayAbrir(null); M._in.renderTray(); await hasta(tam, 3000, 'la barra de tamaño de la bandeja');
      // el calendario del tablero, plegado de serie si es estrecha
      const plegado = () => { M._in.render(); return q('.side > .cal').classList.contains('fold'); }; aTam(barra(), 100); ok(tw(), 'las fotos de la bandeja no crecen'); igual([tam(), plegado()], [true, false], 'sin barra');
      // lo mismo que una ventana de verdad de ese ancho: desde D-813 la bandeja mide el hueco entero, también en «vw»
      const bandeja = async (w, b) => { M._test.barra(0); await mdMarco(w + b); M._test.barra(b); await espera(150); return [tam(), tw(), plegado()]; };
      for (const w of [720, 721, 900, 1100, 1280]) { const real = await bandeja(w, 0); igual(await bandeja(w, MD_B), real, `con ${w} de hueco: el tamaño de la bandeja y el calendario`); igual(real[2], w === 720, 'el calendario plegado con ' + w); if (w === 1280) ok(real[0] && real[1], 'con 1280 la bandeja no enseña su tamaño'); }
      M._test.barra(0); await mdMarco(1280);
      // la bandeja del editor nace cerrada hasta 900
      ok(f1, 'sin foto'); const ed = async n => { hueco(n); const r = await M.libre.abrir('r1'); ok(!r || !r.error, 'el editor no se abrió: ' + json(r)); await hasta(() => q('.lb-foot [data-lb="bandeja"]'), 4000, 'el pie del editor'); const v = q('.lb-foot [data-lb="bandeja"]').getAttribute('aria-expanded'); M.libre.cerrar(); await hasta(() => !M.libre.abierto(), 4000, 'el editor cerrado'); return v; };
      igual([await ed(900), await ed(901)], ['false', 'true'], 'la bandeja del editor con 900 y 901 de hueco');
      // Semana: con 720 de hueco, cuatro días por fila y sus barras cortadas ahí, en el momento y no tras la espera del «resize»
      hueco(0); const a = await heTarea('MD6 larga', '2026-11-10', '2026-11-13'); await taAbrir({ vista: 'semana', tsem: 0 }); const piezas = () => heDias(`.pp-fi[data-tid="${a.id}"]`).length; await hasta(() => piezas() === 1, 3000, 'una barra a lo ancho');
      hueco(720); igual(piezas(), 2, 'con 720 de hueco la barra no se corta en dos filas'); hueco(0); igual(piezas(), 1, 'al quitarla no vuelve a ser una');
      // «Mirando»: a 760 su texto no se ve
      paginaCerrada(); M._test.soloMira(true, { quien: 'otra ventana' }); const txt = () => q('.appbar .vv-est .vv-txt').getBoundingClientRect().width > 2; igual(txt(), true, 'el texto de «Mirando»'); hueco(760); igual(txt(), false, 'con 760 de hueco'); hueco(761); igual(txt(), true, 'con 761');
    } finally { try { M._test.soloMira(false); } catch (e) { /* */ } if (M.libre.abierto()) M.libre.cerrar(); K.forEach((k, i) => (v0[i] == null ? ls.removeItem(k) : ls.setItem(k, v0[i]))); hueco(0); sinTam(); paginaCerrada(); relojVuelve(); await sinTareas(); }
  }));

  prueba('MD7', 'En el iPhone no hay barra: ni variable, ni reglas movidas, y nadie la puede poner (D-810)', async () => {
    await enMovilPagina(async () => {
      const de = W.document.documentElement, A = W.MESA._in.anchura; ok(A, 'el núcleo no da el ancho útil');
      igual([W.MESA._test.barra(236), A.barra(), de.style.getPropertyValue('--md-barra'), [...W.document.styleSheets].some(h => [...h.cssRules].some(x => x.media && /screen and \(m..-width/.test(x.media.mediaText))), A.util()], [0, 0, '', false, W.innerWidth], 'en el iPhone'); ok(A.mira('(max-width:720px)').matches, 'no dice que es estrecha');
    });
  });
  // ---- /mesa-dentro · lote 3 ----

  // ---- mesa-dentro · lote 4 ---- lo que se coloca contra la ventana cuenta la barra: la raíz, los anchos en «vw», los menús, y los fantasmas no (D-813 y D-814)
  const MD_B = 236, mdLibres = f => f === 'movil.js' || f === 'entrada.js';
  // lo que mide cada cosa a la vista, desde el borde izquierdo de la Mesa
  const mdMide = () => { const b = M._in.anchura.barra(), n = x => Math.round(x * 10) / 10; return [...M._in.root().querySelectorAll('*')].filter(e => !e.closest('svg, .md-sondas') && e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [e.tagName + '.' + String(e.className).replace(/\s+/g, '.'), n(r.left - b), n(r.top), n(r.width), n(r.height)]; }); };
  // las animaciones de entrada, acabadas (las que no acaban nunca no cuentan)
  const mdQuieta = () => hasta(async () => { const n = () => D.getAnimations().filter(a => a.playState === 'running' && a.effect && Number.isFinite(a.effect.getComputedTiming().endTime)).length; if (n()) return false; await espera(60); return !n(); }, 4000, 'que acaben las animaciones');
  // la misma escena en w px sin barra y en w + 236 con la barra: tiene que medir lo mismo, elemento por elemento
  const mdIgual = async (que, w, abrir, cerrar) => {
    const a = []; for (const b of [0, MD_B]) { M._test.barra(b); await mdMarco(w + b); await espera(60); await abrir(); await M.flush(); await espera(120); await mdQuieta(); { const g = q('.save'); if (g) g.textContent = ''; } a.push(mdMide()); if (cerrar) { await cerrar(); await espera(30); } }   // «Guardado» se va solo a los 2 s
    const mal = a[0].map((x, i) => [x, a[1][i]]).filter(([x, y]) => !y || x[0] !== y[0] || x.some((v, i) => i && Math.abs(v - y[i]) > 0.3)); ok(a[0].length > 40, que + ': no hay nada que medir');
    ok(a[0].length === a[1].length && !mal.length, `${que}, con ${w} de hueco: sin barra ${a[0].length} cosas y con ella ${a[1].length}; ${mal.length} distintas: ${json(mal.slice(0, 3))}`);
  };
  // el control dice estar pegado al borde izquierdo de la Mesa: lo que abra tiene que quedar a su margen de ahí, no bajo la barra
  const mdPegado = el => { const r = el.getBoundingClientRect(), b = M._in.anchura.barra(); el.getBoundingClientRect = () => new W.DOMRect(b, r.top, 24, r.height); return el; };
  const mdDerecho = (el, x) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: x, clientY: r.top + Math.min(6, r.height / 2), view: W })); };
  const mdBorde = (el, que, m = 8) => { const r = el.getBoundingClientRect(), b = M._in.anchura.barra(); ok(r.width > 60 && r.height > 20, que + ': no se ve'); ok(Math.abs(r.left - b - m) < 1.1, `${que}: empieza en ${r.left} y la Mesa en ${b}`); ok(r.right <= W.innerWidth, que + ': se sale por la derecha'); };
  // ninguna cosa de la Mesa en el sitio de la barra, y sí justo después
  const mdNoPisa = que => { for (const e of qa('#mesa .toast')) ok(e.getBoundingClientRect().left >= MD_B, que + ': un aviso pisa la barra'); const en = x => [12, W.innerHeight >> 1, W.innerHeight - 12].map(y => { const e = D.elementFromPoint(x, y); return e && e.closest('#mesa') ? e.tagName + '.' + e.className : ''; }); for (const x of [1, 118, MD_B - 1]) igual(en(x), ['', '', ''], `${que}: pisa la barra en x=${x}`); ok(en(MD_B + 1).every(Boolean), que + ': no empieza donde acaba la barra'); };

  prueba('MD20', 'Ningún ancho en «vw» cuenta la ventana entera: cada uno resta la barra, y con ella mide lo mismo que sin ella en su hueco; nadie decide con innerWidth, ni pega nada fijo a la izquierda de la ventana (D-813)', MD_CON(async () => {
    const F = await mdFuentes(), vw = [], ancho = [], fijo = [], vals = new Set();
    for (const [f, t] of Object.entries(F)) {
      if (mdLibres(f)) continue;
      const s = t.replaceAll('(100vw - var(--md-barra, 0px))', '§'); for (const m of s.matchAll(/[^;{"'`]{0,60}\d(?:vw|vi|vmin|vmax|[sld]vw)\b/g)) vw.push(f + ': ' + m[0]);
      for (const m of s.matchAll(/(?:max-|min-)?width:([^;}]*§[^;}]*)/g)) vals.add(m[1].replaceAll('§', '(100vw - var(--md-barra, 0px))')); for (const m of s.matchAll(/flex:0 0 ([^;}]*§[^;}]*)/g)) vals.add(m[1].replaceAll('§', '(100vw - var(--md-barra, 0px))'));
      const u = t.replace(/^\s*(?:\/\/|\/?\*).*$/gm, '').replace(/innerWidth - (?:m|8|w|r\.width|rc\.width)(?: - (?:m|8|W0?|r2\.right))?(?=[),;])/g, '').replace('util: () => window.innerWidth - barra', '').replace(/\bvw = document\.documentElement\.clientWidth\b/g, '').replace(f === 'visto.js' ? /innerWidth !== ancho|ancho = innerWidth/g : /$^/, '');   // visto.js (D-1202) no decide nada con él: mira si la ventana cambia de ancho, y se quita
      for (const m of u.matchAll(/[^\n]{0,30}(?:innerWidth|documentElement\.clientWidth|screen\.(?:avail)?[wW]idth)[^\n]{0,30}/g)) ancho.push(f + ': ' + m[0].trim());   // solo queda libre un borde derecho («innerWidth - margen - ancho»)
      for (const m of t.matchAll(/([^{}\n]*)\{([^{}]*position:fixed[^{}]*)\}/g)) if (/(?:^|;)(?:inset|left):0/.test(m[2]) && !/left:var\(--md-barra, 0px\)/.test(m[2])) fijo.push(m[1].trim().split(/[\s,]+/).pop().replace(/^`/, '').replace(/.*(\.cghost)$/, '$1'));
    }
    igual(vw, [], 'un «vw» sin restar la barra'); igual(ancho, [], 'decide con la ventana y no con MESA._in.anchura.util()'); ok(vals.size >= 13, 'solo se ven ' + vals.size + ' anchos en «vw»');
    igual([...new Set(fijo)].sort(), ['#fin-marco', '.bu', '.cghost', '.hv-ghost', '.pdghost', '.pp-hh', '.pt-mas'], 'fijo a la izquierda de la ventana: solo los fantasmas, que van con el cursor, lo que se coloca al abrirse el marco de Finanzas, que lleva la barra (D-816), y el menú del + y el buscador, que la tapan (D-976, D-982)');
    const c = D.createElement('div'); c.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:3000px'; c.innerHTML = [...vals].map(v => `<div style="width:${/^(calc|min)\(/.test(v) ? v : `calc(${v})`}"></div>`).join(''); M._in.root().append(c);
    try { for (const w of [600, 900, 1280]) { const l = []; for (const b of [0, MD_B]) { M._test.barra(b); await mdMarco(w + b); l.push([...c.children].map(e => Math.round(e.getBoundingClientRect().width * 10) / 10)); } ok(l[0].every(x => x > 0 && x < 1300), 'un ancho no vale: ' + json(l[0])); igual(l[1], l[0], `con ${w} de hueco`); } } finally { c.remove(); }
  }));

  prueba('MD21', 'Con la barra (236) y la ventana 236 px más ancha, el tablero, un aviso, una publicación, una foto en grande y las historias miden lo mismo que sin barra, y nada pisa el sitio de la barra (D-813)', MD_CON(async () => {
    const f = await M.addFiles([await foto('md21-a.jpg'), await foto('md21-b.jpg', 1600, 900)]); M._test.place('r1', f[0]); M._test.place('r2', f[1]); await M.addFiles([await foto('md21-c.jpg')]); M._in.clearToasts(); const T = q('.toasts');
    try {
      for (const w of [700, 1280]) await mdIgual('el tablero', w, async () => { M._in.render(); });
      await mdIgual('un aviso largo', 700, async () => { M._in.toast('Un aviso muy largo para que llegue a su ancho máximo, con todo lo que tiene que decir y un poco más todavía, hasta dos líneas'); }, async () => M._in.clearToasts());
      // una publicación en su ventana de Instagram: su caja se calcula con el ancho (igTamV), a los dos lados de 800; la de la «Preview» (igTam), en MD25
      q('.clientToggle').click(); await espera(60);
      for (const w of [719, 800, 801, 1000]) await mdIgual('una publicación en la «Vista cliente»', w, async () => { q('.feed .cell[data-slot="r2"]').click(); await hasta(() => q('.detail[data-dlg="ig"] .igcard'), 3000, 'su ventana'); }, vdCerrarIg);
      q('.clientToggle').click(); await espera(60);
      M._test.barra(MD_B); await mdMarco(900 + MD_B); mdNoPisa('el tablero'); M._in.toast('Un aviso muy largo para que llegue a su ancho máximo, con todo lo que tiene que decir y un poco más todavía, hasta dos líneas, o las que hagan falta en este hueco'); await espera(60); ok(q('#mesa .toast'), 'sin aviso'); mdNoPisa('un aviso'); M._in.clearToasts(); M._in.openDetail('r1', 0); await hasta(() => dialogo(), 2000, 'su ventana'); mdNoPisa('una ventana'); M._in.closeDetail();
      ok(M.cargarHistorias && M.hs, 'historias.js'); for (const w of [900, 1280]) await mdIgual('las historias', w, async () => { M.hs.ver(true); }, async () => M.hs.ver(false));
    } finally { M._in.closeDetail(); if (M.hs) M.hs.ver(false); if (M._in.root().classList.contains('client')) q('.clientToggle').click(); M._in.clearToasts(); ok(T, 'sin avisos'); }
  }));

  prueba('MD22', 'Lo mismo en la página personal: Tareas, una sesión a los dos lados de 720 (también si la barra se abre con ella abierta) y una campaña a los dos lados de 1180, con lo que no cabe en «y N más» (D-813)', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00'); const fr = $('mesa'), h0 = fr.style.height, w0 = fr.style.width;
    try {
      ok(M._test.barra && M._test.barra(0) === 0, 'la Mesa no mide su hueco'); await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js'); const id = await cnCamp();
      for (let i = 0; i < 3; i++) await M.personal.tarea({ txt: 'Tarea MD22 ' + i, fecha: '2027-01-1' + i }); for (const w of [700, 1280]) await mdIgual('Tareas', w, () => taAbrir({ vista: 'semana', tsem: 0 }), async () => paginaCerrada());
      const s = await M.sesiones._test.crear({ txt: 'Sesión MD22', clase: 'foto', fecha: '2027-01-12', hora: '10:00', cliente: CLIENTE }), hoja = async () => { await taAbrir(); ok(await M.personal.abrirSesion(s.id), 'no se abrió la sesión'); await hasta(() => q('.pp-hj .pp-hj-cols'), 3000, 'su hoja'); }, dos = () => !q('.pp-hj .pp-hj-cols').classList.contains('una');
      for (const w of [720, 721]) await mdIgual('una sesión', w, hoja, async () => { M.personal._p.cerrarCard(true); paginaCerrada(); });
      M._test.barra(0); await mdMarco(900); await hoja(); igual(dos(), true, 'con 900, dos columnas'); M._test.barra(MD_B); await hasta(() => !dos(), 2000, 'una columna al abrirse la barra'); M._test.barra(0); await hasta(dos, 2000, 'dos otra vez al quitarla'); M.personal._p.cerrarCard(true); paginaCerrada();
      fr.style.height = '640px'; const mas = [];
      for (const w of [1180, 1181]) await mdIgual('una campaña', w, async () => { await paginaAbierta(); await cnAbre(id); await M.personal.render(); await espera(120); mas.push(!!q('[data-fit="entregables"] .cmp-mas')); }, async () => paginaCerrada());
      igual(mas, [false, false, true, true], '«y N más», solo con tres columnas en el hueco');
    } finally { fr.style.height = h0; if (M._test.barra) M._test.barra(0); fr.style.width = w0; await hasta(() => W.innerWidth > 1100, 3000, 'la ventana ancha otra vez'); await cnFin(); }
  });

  prueba('MD23', 'Con la barra puesta, los menús del tablero abiertos desde el borde de la Mesa se quedan dentro, a su margen: el del símbolo, el de una carpeta, un desplegable, un calendario, la ventana del día y el globo de un aviso (D-814)', MD_CON(async () => {
    await sinTareas(); await hasta(() => M.controles && M.avisosUI && M.diaVentana && M.carpetasUI, 8000, 'los módulos'); const cp = M.crearCarpeta('MD23').id; await poner('r1', [await foto('md23.jpg')]); M._in.trayAbrir(null); M._in.renderTray();
    try {
      M._test.barra(MD_B); await mdMarco(900 + MD_B); const x = MD_B + 1;
      mdDerecho(mcLogo(), x); mdBorde(q('.cpmenu.cp-copias'), 'el menú del símbolo'); mcCerrar(); ok(!q('.cpmenu'), 'el del símbolo no se cierra');
      mdDerecho(await hasta(() => q(`.tcarpeta[data-id="${cp}"]`), 2000, 'la carpeta'), x); mdBorde(q('.cpmenu'), 'el de una carpeta'); M.carpetasUI.cerrarMenu();
      // un desplegable y un calendario: también cuando casi no hay sitio a su derecha
      M._in.openDetail('r1', 0); const g = mdPegado(await hasta(() => gem(q('.detail .tysel')), 3000, 'el tipo')); g.click(); mdBorde(await hasta(() => q('.mx-pop.on'), 2000, 'el desplegable'), 'un desplegable'); tecla('Escape', { en: D.activeElement || D.body }); await espera(200); M._in.closeDetail();
      const cf = D.createElement('div'); cf.style.cssText = 'position:absolute;left:20px;top:200px;width:160px'; cf.innerHTML = '<input type="date" value="2026-11-10">'; M._in.root().append(cf); M.controles.mejorar(cf); try { const gf = mdPegado(gem(cf.querySelector('input[type=date]'))); const i = gf.querySelector('input') || gf; i.focus(); i.click(); await hasta(() => q('.mx-calpop.on'), 3000, 'el calendario'); await mdQuieta(); mdBorde(q('.mx-calpop.on'), 'un calendario'); tecla('Escape', { en: D.activeElement || D.body }); await espera(250); } finally { cf.remove(); }
      // con muy poco hueco y nombres largos, entero dentro: pegado al borde y sin sitio a su derecha
      await mdMarco(300 + MD_B); const cj = D.createElement('div'); cj.style.cssText = 'position:absolute;left:20px;top:200px;width:120px'; cj.innerHTML = `<select>${[1, 2, 3].map(i => `<option>Un nombre larguísimo que no cabe en una ventana tan estrecha como esta, número ${i}</option>`).join('')}</select>`; M._in.root().append(cj); M.controles.mejorar(cj);
      try { const gs = gem(cj.querySelector('select')); for (const [l, a] of [[0, 'pegado al borde'], [230, 'junto al borde derecho']]) { gs.getBoundingClientRect = () => new W.DOMRect(MD_B + l, 200, 60, 32); gs.click(); const r = (await hasta(() => q('.mx-pop.on'), 2000, 'el desplegable')).getBoundingClientRect(); ok(r.left >= MD_B + 7.5 && r.right <= W.innerWidth - 7.5, `un desplegable largo, ${a}: de ${r.left} a ${r.right} en ${W.innerWidth}`); gs.click(); await hasta(() => !q('.mx-pop.on'), 2000, 'que se cierre'); await espera(200); } } finally { cj.remove(); }
      // la ventana de un día: si a su izquierda solo queda el sitio de la barra, no va ahí
      await mdMarco(620 + MD_B); for (const [l, n, a] of [[0, 400, 'pegado al borde'], [250, 120, 'con sitio solo debajo de la barra']]) { const c = D.createElement('i'); M._in.root().append(c); try { c.getBoundingClientRect = () => new W.DOMRect(MD_B + l, 120, n, 60); ok(M.diaVentana.abrir({ dia: '2026-11-03', ancla: c, items: () => [{ html: 'Una cosa', titulo: 'Una cosa', hora: '10:00', abrir: () => {} }] }), 'la ventana del día no se abre'); await espera(300); const r = dvVentana().getBoundingClientRect(); ok(r.left >= MD_B + 7 && r.right <= W.innerWidth, `la ventana del día, ${a}: empieza en ${r.left}`); } finally { M.diaVentana.cerrar(); c.remove(); } await espera(60); }
      await taSes('ss-md23', { txt: 'Sesión MD23', fecha: '2026-11-25', hora: '10:00', clientes: [CLIENTE] }); await paginaAbierta(); ok(await M.personal.abrirSesion('ss-md23'), 'no se abrió la sesión'); const ch = mdPegado(await hasta(() => q('.av-fila[data-av-ref="tar|ss-md23"]'), 3000, 'su aviso'));
      M.avisosUI.abrir(ch); mdBorde(await hasta(() => q('.av-pop.on'), 2000, 'el globo'), 'el globo de un aviso'); M.avisosUI.cerrar();
    } finally { try { M.avisosUI.cerrar(); M.personal._p.cerrarCard(true); M.diaVentana.cerrar(); } catch (e) { /* */ } M._in.closeDetail(); paginaCerrada(); qa('.cpmenu').forEach(m => m.remove()); await sinTareas(); }
  }));

  prueba('MD24', 'Y los de la página personal: el clic derecho de un cliente, la pregunta de su estado, «Hechas hoy», el menú «/» de una nota y el vistazo del feed de una campaña (D-814)', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00'); const fr = $('mesa'), w0 = fr.style.width, RP = W.Range.prototype, gcr = RP.getClientRects, gbr = RP.getBoundingClientRect, e0 = M._in.estado.de(M._in.CL.find(c => c.id === CLIENTE));
    try {
      ok(M._test.barra, 'la Mesa no mide su hueco'); await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp && M.escritura, 8000, 'los módulos'); M._test.barra(MD_B); await mdMarco(1280 + MD_B); const x = MD_B + 1;
      mdNoPisa('la página personal');
      const blq = await hasta(() => q(`.pp-clientes .clf[data-pp="cliente"][data-c="${CLIENTE}"] .clf-b`), 3000, 'su tarjeta'); mdDerecho(blq, x); mdBorde(await hasta(() => q('.pp-menu'), 2000, 'su menú'), 'el clic derecho de un cliente');
      q('.pp-menu [data-a="estado"]').click(); await espera(30); q('.pp-menu [data-a="est-cancelado"]').click(); mdBorde(await hasta(() => q('.pp-estq'), 3000, 'la pregunta'), 'la pregunta de su estado'); q('.pp-estq [data-q="no"]').click(); await espera(60);
      M.personal._p.estadoPedir(CLIENTE, 'cancelado'); { const r = (await hasta(() => q('.pp-estq'), 3000, 'la pregunta sin su menú')).getBoundingClientRect(); ok(Math.abs(r.left + r.width / 2 - MD_B - 640) < 2, 'sin su menú, la pregunta no va en el centro de la Mesa: ' + (r.left + r.width / 2)); } q('.pp-estq [data-q="no"]').click(); await espera(60);
      // «Hechas hoy»: bajo su cuenta, alineada a su derecha
      await sgEsp('md24esp', 'Boda MD24'); const t = await M.personal.tarea({ txt: 'Hecha MD24', fecha: '2027-01-10', cliente: 'md24esp' }); await xcHecha(t.id, '2027-01-10T08:00:00.000Z'); M.personal._test.olvidar(); await taEsp('md24esp'); (await hasta(() => xcCont(), 3000, 'su cuenta')).click(); await hasta(() => q('.pp-ep-tn .pp-hh'), 2000, '«Hechas hoy»'); mdPegado(q('.pp-ep-tn .pp-hhb')); W.dispatchEvent(new W.Event('resize')); await espera(400); mdBorde(q('.pp-ep-tn .pp-hh'), '«Hechas hoy»'); tecla('Escape'); await espera(60);
      // «/» en una nota, con su letra en el borde
      const borde = () => new W.DOMRect(MD_B, 200, 8, 18); RP.getClientRects = () => [borde()]; RP.getBoundingClientRect = borde; await naNota('/'); mdBorde(await hasta(() => q('.pp-sm:not([hidden])'), 2000, 'el menú «/»'), 'el menú «/»'); RP.getClientRects = gcr; RP.getBoundingClientRect = gbr; ppTecla('Escape'); ppTecla('Escape'); await espera(200); M.personal._p.cerrarCard(true);
      paginaCerrada(); await M.open(`${CLIENTE}-2027-01`); await espera(60); const id = await cnCamp(); await cnAbre(id, { t: 'tablero', key: `${CLIENTE}-2027-01`, cli: CLIENTE }); await cvVc(id); mdPegado(q('[data-pp="cmp-vistazo"]')).click(); mdBorde(await hasta(() => q('.cmp-vz'), 2000, 'el vistazo'), 'el vistazo del feed'); cvEsc(); await espera(80);
    } finally { RP.getClientRects = gcr; RP.getBoundingClientRect = gbr; if (M._test.barra) M._test.barra(0); fr.style.width = w0; await hasta(() => W.innerWidth > 1100, 3000, 'la ventana ancha otra vez'); if (M._in.estado.de(M._in.CL.find(c => c.id === CLIENTE)) !== e0) await M.estadoCliente(CLIENTE, e0); await cnFin(); }
  });

  prueba('MD25', 'En el editor, con la barra puesta: mide lo mismo que en su hueco; el clic derecho de una capa y «⋯» no se meten bajo la barra; y una diapositiva en grande ocupa la Mesa, no la barra (D-813, D-814)', MD_CON(async () => {
    try {
      await poner('r2', [await foto('md25.jpg')]);
      for (const w of [900, 1280]) await mdIgual('el editor', w, async () => { await abrirEditor('r2'); await dibujado(); }, cerrarEd);
      for (const w of [719, 720]) await mdIgual('su «Preview»', w, async () => { await abrirEditor('r2'); await dibujado(); accion('preview'); await hasta(() => q('.lb-pv .igcard'), 3000, 'la «Preview»'); }, cerrarEd);
      M._test.barra(MD_B); await mdMarco(900 + MD_B); await abrirEditor('r2'); accion('sl-add'); await dibujado(); mdNoPisa('el editor');
      q('.lb-panel [data-lb="formas"]').click(); lzeItem('Línea').click(); await espera(60); const e = compDe(1).els[0]; ok(e, 'sin una capa'); const f = await hasta(() => q(`.lb-cap[data-id="${e.id}"]`), 2000, 'su fila en «Capas»'); mdDerecho(f, MD_B + 1); ok(!q('.lb-cm').hidden, 'su menú no se abrió'); mdBorde(q('.lb-cm'), 'el clic derecho de una capa', 4); tecla('Escape');
      // «⋯» al empezar una segunda fila, junto a la barra: se abre hacia la derecha
      const mas = q('.lb-mas'), s0 = mas.style.cssText; mas.style.cssText = `position:fixed;left:${MD_B + 10}px;top:120px`; accion('mas'); const r = q('.lb-menu:not(.lb-cm)').getBoundingClientRect(); mas.style.cssText = s0; ok(r.width > 100 && r.left >= MD_B + 8 && r.right <= W.innerWidth, '«⋯» bajo la barra: empieza en ' + r.left); accion('mas');
      ed().sel = null; ed().mas = []; tecla('f'); const fv = await hasta(() => q('.lb-fv'), 2000, 'la diapositiva en grande'), rf = fv.getBoundingClientRect(); igual([rf.left, rf.right], [MD_B, W.innerWidth], 'la diapositiva en grande'); mdNoPisa('la diapositiva en grande'); tecla('Escape'); await espera(60);
    } finally { if (M.libre.abierto()) M.libre.cerrar(); }
  }));

  prueba('MD26', 'Los fantasmas de los arrastres van con el cursor igual con la barra que sin ella: una foto de la bandeja, un chip del calendario, una tarea, una historia y una foto en el editor (D-814)', MD_CON(async () => {
    relojEn('2026-11-10T10:00:00+01:00'); await sinTareas(); await poner('r1', [await foto('md26-a.jpg')]); const [f] = await M.addFiles([await foto('md26-b.jpg')]); await hasta(() => M.hs && M.calendario, 8000, 'los módulos');
    await taSes('ss-md26', { txt: 'Sesión MD26', fecha: '2026-11-12', hora: '10:00', clientes: [CLIENTE] }); D.dispatchEvent(new W.CustomEvent('mesa-tareas')); await espera(120); const h = M.hs.anadir(DIA(12), { time: '10:00' }), tk = await M.personal.tarea({ txt: 'Tarea MD26', fecha: '2026-11-12' });
    // coge el centro de una cosa, la lleva 60 px abajo y a la derecha y dice dónde queda el fantasma respecto al cursor
    const lleva = async (sel, g, en) => { const el = await hasta(() => q(sel), 3000, sel); el.scrollIntoView({ block: 'nearest' }); await espera(40); const r = el.getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2); puntero('pointerdown', el, x, y); puntero('pointermove', en || D, x + 9, y + 9); puntero('pointermove', en || D, x + 60, y + 60); await espera(40); const e = await hasta(() => q(g), 3000, g + ': no hay fantasma'); const c = e.getBoundingClientRect(), v = [Math.round(c.left - x - 60), Math.round(c.top - y - 60)]; tecla('Escape'); puntero('pointercancel', en || D, x + 60, y + 60); await espera(60); ok(c.left <= x + 60 + 12 && c.right >= x + 60 - 12, `${g}: lejos del cursor: ${json([c.left, c.right, x + 60])}`); return v; };
    const res = []; try {
      for (const b of [0, MD_B]) {
        M._test.barra(b); await mdMarco(1280 + b); M._in.render(); await caCal(); const l = [];
        l.push(await lleva(`.side > .tray .titem[data-file="${f}"]`, '.pdghost')); l.push(await lleva('.side > .cal .chip[data-ses="ss-md26"]', '.cghost'));
        await xcVent(); l.push(await lleva(`.pt-v .pp-fi[data-tid="${tk.id}"]`, '.pp-fi.cghost')); await M.personal.set({ vista: 'lista' }); paginaCerrada();
        M.hs.ver(true); await espera(60); l.push(await lleva(`.hv-card[data-h="${h}"]`, '.hv-ghost')); M.hs.ver(false);
        await abrirEditor('r1'); if (!ed().trOpen) accion('bandeja'); await espera(80); l.push(await lleva('.lb-tray .lb-tph', '.lb-ghost')); await cerrarEd(); res.push(l);
      }
      // la barra mide decenas de píxeles: un píxel de redondeo (la página aún asentándose, con el Mac cargado) no es irse con ella
      ok(res[1].length === res[0].length && res[1].every((v, i) => Math.abs(v[0] - res[0][i][0]) <= 1 && Math.abs(v[1] - res[0][i][1]) <= 1), `con la barra, el fantasma no va donde va sin ella\n  esperado: ${json(res[0])}\n  obtenido: ${json(res[1])}`);
    } finally { if (M.libre.abierto()) M.libre.cerrar(); M.hs.ver(false); paginaCerrada(); relojVuelve(); await sinTareas(); }
  }));

  prueba('MD27', 'En el papel no hay barra, aunque esté puesta en la pantalla (D-813)', MD_CON(async () => {
    const v = []; for (const h of D.styleSheets) for (const r of h.cssRules) if (r.media && r.media.mediaText === 'print') for (const x of r.cssRules) if (x.selectorText === 'html') v.push([x.style.getPropertyValue('--md-barra').trim(), x.style.getPropertyPriority('--md-barra')]);
    igual(v, [['0px', 'important']], 'la regla del papel'); M._test.barra(MD_B); igual([W.getComputedStyle(D.documentElement).getPropertyValue('--md-barra').trim(), W.getComputedStyle(M._in.root()).left], [MD_B + 'px', MD_B + 'px'], 'en la pantalla');
  }));
  // ---- /mesa-dentro · lote 4 ----

  // ---- mesa-dentro · lote 5 ---- Finanzas, en su marco dentro de la Mesa (finanzas.js; D-816 a D-822)
  // La Finanzas de mentira (tests/finanzas-falsa.js) en un «blob:» de este mismo origen: habla con postMessage de verdad
  const FN = () => M._in.finanzas.estado(), fnMarco = () => D.getElementById('fin-marco'), fnFalsa = () => fnMarco().contentWindow.FALSA, fnBarra = () => M._in.anchura.barra();
  const fnDi = async m => { fnFalsa().di({ fp: 1, ...m }); await espera(30); };
  const fnDelante = quien => fnDi({ que: 'delante', quien });
  const fnSrc = () => W.URL.createObjectURL(new W.Blob([`<!doctype html><meta charset="utf-8"><title>Finanzas de mentira</title><button id="b">Mesa de trabajo</button><input id="i"><script src="${location.origin}${location.pathname.replace(/[^/]+$/, '')}finanzas-falsa.js?${Date.now()}"></` + 'script>'], { type: 'text/html' }));
  // pulsar la barra: el foco pasa al marco. Con la batería en una pestaña sin foco el navegador no lo avisa: se avisa aquí, en el orden de Chrome (focusout, blur de la ventana)
  const fnPulsa = () => { const a = D.activeElement, v = []; const o = e => v.push(e.type); W.addEventListener('blur', o); if (a && a !== D.body && a !== fnMarco()) a.dispatchEvent(new W.FocusEvent('focusout', { bubbles: true })); fnMarco().focus(); W.removeEventListener('blur', o); if (!v.length) W.dispatchEvent(new W.Event('blur')); ok(D.activeElement === fnMarco(), 'el marco no coge el foco'); };
  const fnVe = e => { const c = W.getComputedStyle(e); return c.visibility === 'visible' && c.display !== 'none'; };
  // abre el marco con la cuenta de Kevin de mentira y, si no se dice otra cosa, con la barra ya contestada
  const FN_CON = (fn, o = {}) => async () => {
    await hasta(() => M.web && M._in.finanzas, 8000, 'finanzas.js'); const d0 = M.web.dueno, f = $('mesa'), w0 = f.style.width; let u = null;
    try {
      M.web.dueno = async () => true; W.localStorage.setItem('mesa-finanzas', location.origin); u = fnSrc();
      await M._test.finanzas.empezar({ src: u, espera: o.espera || 6000, safari: o.safari }); await hasta(() => fnMarco() && fnFalsa(), 4000, 'el marco');
      if (o.ancho !== null) { await fnDi({ que: 'lista', ancho: o.ancho || MD_B }); await hasta(() => fnBarra() === (o.ancho || MD_B), 1000, 'la barra'); await mdQuieta(); }
      await fn();
    } finally { M._test.finanzas.quitar(); M.web.dueno = d0; W.localStorage.removeItem('mesa-finanzas'); if (u) W.URL.revokeObjectURL(u); M._test.barra(0); f.style.width = w0; }
  };

  prueba('MD40', 'El marco de Finanzas, solo para Kevin y solo en el Mac: si el servidor dice que esta cuenta no es la suya no hay marco ni petición; si no contesta se vuelve a preguntar, y «no lo sé» no es «no»; en el iPhone, nunca (D-816)', async () => {
    await hasta(() => M.web && M.web.dueno && M._in.finanzas, 8000, 'finanzas.js'); const marcos = () => D.querySelectorAll('iframe').length; igual(marcos(), 0, 'sin decirle con quién hablar, en una copia de pruebas no hay marco');
    const g = W.fetch, pide = []; W.localStorage.setItem('mesa-finanzas', location.origin); const u = fnSrc(), empieza = () => M._test.finanzas.empezar({ src: u });
    try {
      await conWeb(async sv => {
        const f1 = W.fetch; let di = () => Promise.resolve(new W.Response('false', { status: 200, headers: { 'content-type': 'application/json' } })); W.fetch = (x, op) => (/\/rpc\/es_dueno/.test(String(x)) ? (pide.push(1), di()) : f1(x, op));
        await empieza(); igual([marcos(), await M.web.dueno()], [0, null], 'sin sesión: no se sabe y no hay marco');
        wbSesion(); await empieza(); igual([marcos(), await M.web.dueno()], [0, false], 'otra cuenta: ni marco ni petición'); const k = pide.length; await empieza(); igual(pide.length, k, 'a un «no» no se le vuelve a preguntar');
        // a Kevin también le dice que no si le falta el código de los 30 días: al ponerlo la sesión cambia, y vale
        di = () => Promise.resolve(new W.Response('true', { status: 200, headers: { 'content-type': 'application/json' } })); wbSesion(); await hasta(() => marcos() === 1, 4000, 'el marco tras poner el código que faltaba');
        M.web._sb()._sesion(null); M.web._test.sinDueno(); di = () => Promise.reject(new TypeError('Failed to fetch')); wbSesion(); await empieza(); igual([marcos(), await M.web.dueno()], [0, null], 'sin red no es «no»');
        di = () => Promise.resolve(new W.Response('true', { status: 200, headers: { 'content-type': 'application/json' } })); W.dispatchEvent(new W.Event('online')); await hasta(() => marcos() === 1, 1500, 'el marco al volver la red, sin esperar al reintento');
        const m = fnMarco(); igual([m.title, m.hasAttribute('sandbox'), m.allow, m.nextElementSibling === M._in.root()], ['Finanzas y Personal', false, 'clipboard-write; web-share; publickey-credentials-get; publickey-credentials-create', true], 'el marco');
        igual([W.getComputedStyle(m).visibility, fnBarra(), M._in.root().getBoundingClientRect().left], ['hidden', 0, 0], 'hasta que contesta, la Mesa no se mueve');
        await hasta(() => fnFalsa(), 4000, 'su página'); await fnDi({ que: 'lista', ancho: MD_B }); igual(fnBarra(), MD_B, 'la barra');
        // la sesión se cierra: fuera el marco y el hueco; se renueva la misma, sigue
        wbSesion(); igual(marcos(), 1, 'renovar la sesión se lleva el marco'); M.web._sb()._sesion(null); igual([marcos(), fnBarra(), D.documentElement.classList.contains('fin-barra')], [0, 0, false], 'al cerrar la sesión, fuera el marco y el hueco');
        W.fetch = f1;
      });
    } finally { M._test.finanzas.quitar(); W.fetch = g; W.localStorage.removeItem('mesa-finanzas'); W.URL.revokeObjectURL(u); }
    const mv = await (await W.fetch('movil.html')).text(), tx = await (await W.fetch('finanzas.js?md=' + Date.now())).text(); ok(!/finanzas\.js/.test(mv), 'el iPhone carga Finanzas');
    igual([...tx.matchAll(/https:\/\/[a-z.]+/g)].map(m => m[0]), ['https://personal.uribevisuals.studio'], 'una dirección que no es la suya'); ok(!/console\./.test(tx), 'algo va a la consola'); ok(/if \(!LOCAL\.test\(location\.hostname\)\) return 'https:/.test(tx), 'fuera de este ordenador se puede cambiar la dirección');
    for (const p of ['index.html', 'movil.html']) { const c = /Content-Security-Policy" content="([^"]+)"/.exec(await (await W.fetch(p)).text())[1]; igual((c.match(/frame-src [^;]+/g) || []), ['frame-src https://personal.uribevisuals.studio blob:'], 'la CSP de ' + p); }
  });

  prueba('MD41', 'La Mesa se aparta lo que mide la barra y la sigue al plegarse, abrirse o desaparecer, con una sola vuelta del diseño por pliegue; a cada «lista» contesta quién va delante; lo que no viene de Finanzas no hace nada (D-817)', FN_CON(async () => {
    const r = M._in.root(), izq = () => Math.round(r.getBoundingClientRect().left); let n = 0; const cuenta = () => { n++; }; W.addEventListener('resize', cuenta);
    try {
      igual([izq(), fnBarra(), Math.round(r.getBoundingClientRect().right)], [MD_B, MD_B, W.innerWidth], 'al contestar'); igual(fnFalsa().oido, [{ mesa: 1, que: 'delante', quien: 'mesa' }], 'lo que contesta la Mesa');
      for (const [a, b] of [[64, 64], [MD_B, MD_B], [0, 0], [64, 64]]) { if (!a) await mdMarco(700); n = 0; await fnDi({ que: 'ancho', ancho: a }); await mdQuieta(); igual([izq(), fnBarra(), n], [b, b, 1], 'con la barra a ' + a); }
      n = 0; await fnDi({ que: 'ancho', ancho: 64 }); igual(n, 0, 'el mismo ancho otra vez'); await fnDi({ que: 'lista', ancho: MD_B }); await mdQuieta(); igual([izq(), fnFalsa().oido.length], [MD_B, 2], 'el marco se recarga: contesta otra vez');
      // lo de otro: ni otro origen, ni otra ventana, ni otra forma
      const m = fnMarco().contentWindow, d = { fp: 1, que: 'ancho', ancho: 64 }, llega = (data, o) => W.dispatchEvent(new W.MessageEvent('message', { data, origin: location.origin, source: m, ...o }));
      llega(d, { origin: 'https://otro.prueba' }); llega(d, { origin: 'null' }); llega(d, { source: W }); llega(d, { source: null }); llega({ ...d, fp: 2 }); llega(null); llega('ancho'); llega({ fp: 1, que: 'nada' }); llega({ fp: 1, que: 'delante', quien: 'otro' }); await espera(30);
      igual([izq(), fnBarra(), FN().delante], [MD_B, MD_B, 'mesa'], 'algo que no era de Finanzas movió la Mesa'); llega({ fp: 1, que: 'ancho', ancho: 'x' }); await mdQuieta(); igual(fnBarra(), 0, 'un ancho que no es un número, sin barra');
    } finally { W.removeEventListener('resize', cuenta); }
  }));

  prueba('MD42', 'Con Finanzas delante no se ve nada de la Mesa, ni sus avisos, y sigue viva; al volver está como estaba: un texto a medio escribir, una ventana abierta y los desplazamientos; y un vídeo calla (D-818)', FN_CON(async () => {
    await tablero([pub(1), pub(2, 'Carrusel'), pub(3, 'Reel')]); await poner('r1', [await foto('md42.jpg')]); M._in.openDetail('r1', 0); await hasta(() => dialogo(), 2000, 'su ventana'); const r = M._in.root();
    const nota = await hasta(() => q('.detail textarea'), 2000, 'su nota'); nota.focus(); nota.value = 'a medias'; nota.dispatchEvent(new W.InputEvent('input', { bubbles: true })); nota.setSelectionRange(3, 5); await espera(200);
    const v = D.createElement('video'); let sonando = true; Object.defineProperty(v, 'paused', { get: () => !sonando }); v.pause = () => { sonando = false; }; r.append(v); const alto = D.createElement('div'); alto.style.cssText = 'position:absolute;width:60px;height:60px;overflow:auto;top:0;left:0'; alto.innerHTML = '<div style="height:900px;visibility:visible"></div>'; r.append(alto); alto.scrollTop = 333;
    try {
      const mide = () => { const g = q('.save'); if (g) g.textContent = ''; return mdMide(); }; await M.flush(); await mdQuieta(); const antes = mide(); await fnDelante('finanzas'); igual([FN().delante, sonando, W.getComputedStyle(fnMarco()).visibility], ['finanzas', false, 'visible'], 'Finanzas delante');
      M._in.toast('Un aviso con Finanzas delante', { fija: true }); const ven = [...r.querySelectorAll('*')].filter(fnVe).map(e => e.tagName + '.' + e.className); igual(ven, [], 'se ve algo de la Mesa sobre Finanzas'); ok(!fnVe(r), 'la Mesa sigue a la vista');
      for (const x of [2, 120, MD_B + 5, W.innerWidth - 5]) for (const y of [5, W.innerHeight >> 1, W.innerHeight - 20]) ok(D.elementFromPoint(x, y) === fnMarco(), `en ${x},${y} no está Finanzas`);
      sonando = true; v.dispatchEvent(new W.Event('play')); igual(sonando, false, 'un vídeo que empieza con Finanzas delante');
      M._test.setMemo('r3', 'sigue viva'); await M.flush(); ok(!q('.save').textContent.includes('No se pudo'), 'no guarda con Finanzas delante'); await fnDi({ que: 'ancho', ancho: 64 }); await fnDi({ que: 'ancho', ancho: MD_B });
      for (const t of qa('#mesa .toast')) t.remove(); await fnDelante('mesa'); await mdQuieta(); igual([FN().delante, W.getComputedStyle(r).visibility, dialogo() !== null, nota.isConnected && nota.value, nota.selectionStart, nota.selectionEnd, D.activeElement === nota, alto.scrollTop], ['mesa', 'visible', true, 'a medias', 3, 5, true, 333], 'no está como estaba'); const ahora = mide(), otros = antes.filter(x => x[3]).map((x, i) => [x, ahora.filter(y => y[3])[i]]).filter(([x, y]) => json(x) !== json(y)); igual(otros, [], 'algo cambió de sitio');
    } finally { v.remove(); alto.remove(); M._in.clearToasts(); M._in.closeDetail(); }
  }));

  prueba('MD43', 'El foco: tras cada toque en la barra que deja la Mesa delante vuelve a donde estaba, y ⌘Z va; con Finanzas delante, lo tiene ella y ninguna tecla llega a la Mesa; y no se lo quita a quien ya lo tiene (D-819)', FN_CON(async () => {
    await tablero([pub(1), pub(2)]); const c = D.createElement('input'); c.value = 'hola'; M._in.root().append(c); const dentro = () => fnMarco().contentDocument.getElementById('i'), en = () => (D.activeElement === fnMarco() ? 'marco' : D.activeElement === c ? 'campo' : D.activeElement === D.body ? 'página' : D.activeElement.tagName);
    try {
      c.focus(); c.setSelectionRange(2, 2); fnPulsa(); igual(en(), 'marco', 'pulsar la barra se lleva el foco'); await fnDi({ que: 'ancho', ancho: 64 }); igual([en(), c.selectionStart], ['campo', 2], 'al plegar'); fnPulsa(); await fnDelante('mesa'); igual(en(), 'campo', 'al pulsar «Mesa de trabajo» con ella delante');
      fnPulsa(); await fnDelante('finanzas'); igual(en(), 'marco', 'Finanzas delante'); dentro().focus(); let pide = 0; const f0 = fnMarco().focus; fnMarco().focus = function () { pide++; return f0.call(this); }; await fnDelante('finanzas'); igual([pide, fnMarco().contentDocument.activeElement.id], [0, 'i'], 'se lo quitó a su campo'); delete fnMarco().focus;
      // la Mesa pasa a otro aparato mientras se escribe en Finanzas: su pausa, sin botones, no le quita el foco; y al volver no se escribe debajo de ella
      let quita = 0; const b0 = fnMarco().blur; fnMarco().blur = function () { quita++; return b0.call(this); }; M._in.nubeCapa('<div class="card dlg"><h3>La Mesa pasa a otro</h3></div>'); igual([quita, en()], [0, 'marco'], 'la pausa le quitó el foco a Finanzas'); delete fnMarco().blur;
      await fnDelante('mesa'); igual(en(), 'página', 'el foco, debajo de la pausa'); M._in.nubeCapa(null); c.focus(); fnPulsa(); await fnDelante('finanzas');
      let llega = 0; const oye = () => { llega++; }; D.addEventListener('keydown', oye); tecla('z', { meta: true }); D.removeEventListener('keydown', oye); igual(llega, 0, 'una tecla llega a la Mesa escondida'); await fnDelante('mesa'); igual(en(), 'campo', 'al volver');
      // de una zona vacía de la página: al volver, a la página, no a un campo de antes; y si ya se está en otro sitio de la Mesa, ahí se queda
      c.blur(); await espera(200); fnPulsa(); await fnDi({ que: 'ancho', ancho: MD_B }); igual(en(), 'página', 'no estaba en nada'); c.focus(); await fnDi({ que: 'ancho', ancho: 64 }); igual(en(), 'campo', 'un ancho que llega solo no toca el foco');
      fnPulsa(); await fnDi({ que: 'ancho', ancho: MD_B }); D.addEventListener('keydown', oye); (D.activeElement || D.body).dispatchEvent(new W.KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true })); D.removeEventListener('keydown', oye); igual([en(), llega], ['campo', 1], '⌘Z no llega a la Mesa tras plegar');
    } finally { c.remove(); }
  }));

  prueba('MD44', 'Con un botón del ratón puesto en la Mesa, o algo cogido, la barra lo deja pasar y nada se mueve debajo del ratón hasta soltarlo (D-819)', FN_CON(async () => {
    const pe = () => fnMarco().style.pointerEvents, r = M._in.root(); puntero('pointerdown', r, 400, 300); igual(pe(), 'none', 'al pulsar'); await fnDi({ que: 'ancho', ancho: 64 }); igual(fnBarra(), MD_B, 'se movió a medio arrastre'); let alSoltar = null; const cae = () => { alSoltar = fnBarra(); }; D.addEventListener('pointerup', cae, true); puntero('pointerup', D.body, 100, 300); D.removeEventListener('pointerup', cae, true); igual([alSoltar, fnBarra()], [MD_B, MD_B], 'se movió antes de mirar dónde cae'); await espera(30); igual([pe(), fnBarra()], ['', 64], 'al soltar');
    puntero('pointerdown', r, 400, 300); r.dispatchEvent(new W.DragEvent('dragstart', { bubbles: true })); puntero('pointercancel', r, 400, 300); igual(pe(), 'none', 'algo cogido (el navegador cancela el puntero)'); r.dispatchEvent(new W.DragEvent('dragend', { bubbles: true })); igual(pe(), '', 'al dejarlo');
    puntero('pointerdown', r, 400, 300); D.body.dispatchEvent(new W.PointerEvent('pointermove', { bubbles: true, buttons: 0 })); igual(pe(), '', 'un soltar que no llegó'); r.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 2, buttons: 2 })); igual(pe(), '', 'el clic derecho no cuenta');
  }));

  prueba('MD45', 'Con la barra plegada, el nombre del icono lo pinta la Mesa a la derecha de la barra y a su altura, como texto; al irse, al plegar o con Finanzas delante, fuera (D-817)', FN_CON(async () => {
    const n = () => q('#mesa .fin-nombre'); await fnDi({ que: 'nombre', texto: '<b>Ingresos</b>', y: 200 }); await espera(160); const e = n(); ok(e, 'sin nombre'); const c = e.getBoundingClientRect(); igual([e.textContent, e.childElementCount, Math.round(c.left), Math.round(c.top), c.height, W.getComputedStyle(e).opacity, W.getComputedStyle(e).pointerEvents], ['<b>Ingresos</b>', 0, 70, 183, 34, '1', 'none'], 'el nombre');
    await fnDi({ que: 'nombre', texto: 'Cuentas', y: 240 }); igual(qa('#mesa .fin-nombre').map(x => x.textContent), ['Cuentas'], 'uno solo'); await fnDi({ que: 'nombre', texto: '', y: 0 }); igual(n(), null, 'al salir');
    await fnDi({ que: 'nombre', texto: 'Cuentas', y: 240 }); await fnDi({ que: 'ancho', ancho: MD_B }); igual(n(), null, 'al abrir la barra'); await fnDi({ que: 'ancho', ancho: 64 }); await fnDi({ que: 'nombre', texto: 'Cuentas', y: 240 }); await fnDelante('finanzas'); igual(n(), null, 'con Finanzas delante'); await fnDi({ que: 'nombre', texto: 'Cuentas', y: 240 }); igual(n(), null, 'ni aunque llegue'); await fnDi({ que: 'nombre', texto: 5, y: 'x' }); igual(n(), null, 'algo que no es un nombre');
  }, { ancho: 64 }));

  prueba('MD46', 'Con una «Vista cliente» puesta, la del tablero, la de un esporádico o la de una campaña, no hay barra ni forma de ir a Finanzas; al quitarla, vuelve (D-820)', FN_CON(async () => {
    const ve = () => [fnBarra(), W.getComputedStyle(fnMarco()).visibility, Math.round(M._in.root().getBoundingClientRect().left)], SI = [MD_B, 'visible', MD_B], NO = [0, 'hidden', 0];
    try {
      await tablero([pub(1), pub(2)]); igual(ve(), SI, 'antes'); q('.bar .clientToggle').click(); await espera(60); igual(ve(), NO, 'la del tablero'); const k = fnFalsa().oido.length; await fnDelante('finanzas'); igual([FN().delante, W.getComputedStyle(M._in.root()).visibility, fnFalsa().oido.slice(k)], ['mesa', 'visible', [{ mesa: 1, que: 'delante', quien: 'mesa' }]], '«atrás» con la «Vista cliente» puesta enseña Finanzas');
      await fnDi({ que: 'ancho', ancho: 64 }); igual(ve(), NO, 'un ancho nuevo, a la espera'); await fnDi({ que: 'ancho', ancho: MD_B }); fnFalsa().di({ fp: 1, que: 'delante', quien: 'finanzas' }); await fnDelante('finanzas'); fnFalsa().oido.length = 0; q('.bar .clientToggle').click(); await espera(60); await mdQuieta(); igual(ve(), SI, 'al quitarla'); igual(fnFalsa().oido, [{ mesa: 1, que: 'delante', quien: 'mesa' }], 'con dos «atrás» seguidos, Finanzas se queda creyendo que va ella');
      await epListo(); igual(ve(), SI, 'la página personal'); { const { e } = await epCliente('md46', 'Esporádico MD46', { sinCobro: true }); await epAbre(e.id); igual(ve(), SI, 'la página de un esporádico'); q('.pp-ep-cab [data-pp="ep-vc"]').click(); await hasta(() => q('.pp-ep.vc'), 3000, 'su «Vista cliente»'); igual(ve(), NO, 'la de un esporádico'); q('.pp-ep.vc [data-pp="ep-vc"]').click(); await hasta(() => q('.pp-ep:not(.vc)'), 3000, 'su página'); await mdQuieta(); igual(ve(), SI, 'al quitar la de un esporádico'); }
      await cnTableros(); await epListo(); const c = await cnCamp(); await cnAbre(c); await cvVc(c); igual(ve(), NO, 'la de una campaña'); paginaCerrada(); await espera(60); await mdQuieta(); igual(ve(), SI, 'al salir de ella');
    } finally { cvSinCliente(); await cnFin(); }
  }));

  prueba('MD47', 'Si Finanzas no contesta, la Mesa queda como siempre; si contesta tarde, se aparta entonces; y si se recarga y no vuelve a decir nada, la Mesa vuelve a todo el ancho y delante (D-822)', async () => {
    await FN_CON(async () => {
      const r = M._in.root(); await espera(400); igual([fnBarra(), r.getBoundingClientRect().left, W.getComputedStyle(fnMarco()).visibility, FN().lista], [0, 0, 'hidden', false], 'callada'); await fnDelante('finanzas'); igual([fnVe(r), fnBarra()], [true, 0], '«delante» sin barra esconde la Mesa'); await fnDelante('mesa');
      await fnDi({ que: 'lista', ancho: MD_B }); igual(fnBarra(), MD_B, 'tarde'); await espera(500); igual(fnBarra(), MD_B, 'contestó: no se le espera más');
      // se recarga y contesta: ni un momento sin barra; se recarga y calla: la Mesa delante, y si contesta luego, otra vez la barra
      const recarga = async () => { fnMarco().contentWindow.location.reload(); await espera(20); await hasta(() => fnFalsa() && !fnFalsa().oido.length, 4000, 'su recarga'); }; await fnDelante('finanzas'); await recarga(); igual([fnBarra(), FN().delante], [MD_B, 'finanzas'], 'mientras se recarga'); await fnDi({ que: 'lista', ancho: MD_B }); igual(fnFalsa().oido, [{ mesa: 1, que: 'delante', quien: 'finanzas' }], 'tras recargarse sigue delante'); await espera(500); igual([fnBarra(), FN().delante], [MD_B, 'finanzas'], 'y ahí se queda');
      await recarga(); await espera(500); igual([fnBarra(), FN().delante, fnVe(r), W.getComputedStyle(fnMarco()).visibility], [0, 'mesa', true, 'hidden'], 'se recargó y no dice nada'); await fnDi({ que: 'lista', ancho: 64 }); await mdQuieta(); igual([fnBarra(), FN().delante], [64, 'mesa'], 'contesta al fin');
    }, { ancho: null, espera: 300 })();
    // «delante» antes que «lista»: vale lo último que dijo
    await FN_CON(async () => { await fnDelante('finanzas'); await fnDi({ que: 'lista', ancho: MD_B }); igual([FN().delante, fnVe(M._in.root()), fnFalsa().oido], ['finanzas', false, [{ mesa: 1, que: 'delante', quien: 'finanzas' }]], 'en el otro orden'); await fnDelante('mesa'); }, { ancho: null })();
  });

  prueba('MD48', 'Sin sitio para la barra (ancho 0) la Mesa se pone delante, a todo el ancho, y lo dice; si Finanzas contesta que sigue ella, por algo abierto, se le hace caso (D-817)', FN_CON(async () => {
    const r = M._in.root(), DICE = [{ mesa: 1, que: 'delante', quien: 'mesa' }]; await mdMarco(700); await fnDelante('finanzas'); fnFalsa().oido.length = 0; await fnDi({ que: 'ancho', ancho: 0 }); igual([fnBarra(), FN().delante, fnVe(r), fnFalsa().oido], [0, 'mesa', true, DICE], 'sin barra');
    await espera(300); fnFalsa().oido.length = 0; await fnDelante('finanzas'); igual([FN().delante, fnVe(r), fnFalsa().oido], ['mesa', true, DICE], '«atrás» sin sitio para la barra enseña Finanzas, sin forma de volver');
    await fnDi({ que: 'ancho', ancho: MD_B }); await fnDelante('finanzas'); fnFalsa().di({ fp: 1, que: 'ancho', ancho: 0 }); await fnDelante('finanzas'); igual([FN().delante, fnVe(r), W.getComputedStyle(fnMarco()).visibility], ['finanzas', false, 'visible'], 'con algo abierto en Finanzas'); await mdMarco(1280); await fnDi({ que: 'ancho', ancho: MD_B }); await fnDelante('mesa'); await mdQuieta(); igual([fnBarra(), fnVe(r)], [MD_B, true], 'la ventana, ancha otra vez');
  }));

  prueba('MD49', 'Si Finanzas tiene algo sin subir, la Mesa pregunta antes de cerrarse; no si ya subió, si el marco empieza de nuevo o en sus propias recargas (D-821)', FN_CON(async () => {
    const pregunta = () => { const e = new W.Event('beforeunload', { cancelable: true }); W.dispatchEvent(e); return e.defaultPrevented; }; igual(pregunta(), false, 'sin nada'); await fnDi({ que: 'sin-subir', hay: true }); igual(pregunta(), true, 'con algo sin subir'); await fnDi({ que: 'sin-subir', hay: false }); igual(pregunta(), false, 'ya subió');
    await fnDi({ que: 'sin-subir', hay: true }); await fnDi({ que: 'lista', ancho: MD_B }); igual(pregunta(), false, 'el marco empieza de nuevo'); await fnDi({ que: 'sin-subir', hay: 'sí' }); igual(pregunta(), false, 'algo que no es un sí'); await fnDi({ que: 'sin-subir', hay: true }); M._in.recargando = true; try { igual(pregunta(), false, 'en una recarga de la Mesa'); } finally { M._in.recargando = false; } igual(pregunta(), true, 'y después, sí');
    // «Usar aquí» coge la Mesa con Finanzas delante: la recarga espera a que se vuelva, o se llevaría lo que se escribe allí
    const N = M.nube._con({ rpc: async () => ({ ok: true, tuyo: true }) }); try { await fnDelante('finanzas'); const u = await N.usarAqui(); igual([u.hecho, N._recargas || 0], [true, 0], 'recarga con Finanzas delante'); await fnDelante('mesa'); await espera(30); igual(N._recargas, 1, 'al volver, una recarga'); await N.usarAqui(); igual(N._recargas, 2, 'con la Mesa delante, al momento'); } finally { M.nube._soltar(); }
    M._test.finanzas.quitar(); igual(pregunta(), false, 'sin marco'); const F = await mdFuentes(), mal = [], LIBRES = ['movil.js', 'entrada.js'];   // en el iPhone y en la pantalla de entrada no hay marco
    for (const f in F) if (!LIBRES.includes(f)) for (const l of F[f].split('\n')) if (/location\.reload\(\)/.test(l) && !/^ *function recargar\(\)|const recarga = |^ *function entrar\(\)/.test(l)) mal.push(f + ': ' + l.trim().slice(0, 80)); igual(mal, [], 'una recarga de la Mesa que no se dice antes');
  }));

  prueba('MD50', 'Si la barra se pliega con algo abierto que no se recoloca solo: el globo de un aviso sigue junto a su fila, el clic derecho del editor se cierra y la «Vista previa» mide lo de su hueco (D-817)', FN_CON(async () => {
    try {
      await tablero([pub(1), pub(2)]); await poner('r2', [await foto('md50.jpg')]); M._in.openDetail('r2', 0); const fila = await hasta(() => q('.detail .av-fila'), 3000, 'la fila «Aviso»'); fila.click(); const pop = await hasta(() => q('.av-pop'), 2000, 'su globo'); await mdQuieta(); const lado = () => Math.round(pop.getBoundingClientRect().left - fila.getBoundingClientRect().left), l0 = lado();
      await fnDi({ que: 'ancho', ancho: 64 }); await mdQuieta(); await espera(60); ok(pop.isConnected, 'el globo se cerró'); ok(Math.abs(lado() - l0) < 2, `el globo se queda a ${lado()} de su fila, y estaba a ${l0}`); M.avisosUI.cerrar(); M._in.closeDetail();
      await abrirEditor('r2'); await dibujado(); const caja = () => { const b = q('.lb-pv .igmedia').getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }; await mdMarco(760 + MD_B); accion('preview'); await hasta(() => q('.lb-pv .igcard'), 3000, 'la «Vista previa»'); const c1 = caja(); await fnDi({ que: 'ancho', ancho: MD_B }); await espera(120); const c2 = caja(); accion('preview'); await espera(40); accion('preview'); await hasta(() => q('.lb-pv .igcard'), 3000, 'otra vez'); await espera(60); igual(c2, caja(), 'la «Vista previa» no mide lo de su hueco'); ok(c1.join() !== c2.join(), 'el hueco no la cambia: la prueba no dice nada'); accion('preview');
      const [gx, gy] = enGris(); raton('contextmenu', gris(), gx, gy, { button: 2 }); ok(!q('.lb-cm').hidden, 'el clic derecho del editor no se abrió'); await fnDi({ que: 'ancho', ancho: 64 }); ok(q('.lb-cm').hidden, 'el clic derecho del editor se queda donde estaba');
    } finally { if (M.libre.abierto()) M.libre.cerrar(); M._in.closeDetail(); }
  }));
  // ---- /mesa-dentro · lote 5 ----

  // ---- mesa-dentro · lote 6 ----
  prueba('MD80', 'En Safari, «atrás» dentro de Finanzas avisa de otra carga sin haber cargado nada: la barra se queda y sigue delante quien iba; si de verdad se carga otra página y no dice nada, la Mesa vuelve delante; en los demás navegadores, toda carga cuenta (D-826)', async () => {
    const carga = () => fnMarco().dispatchEvent(new W.Event('load')), es = () => [fnBarra(), FN().delante, FN().lista], calla = async () => { fnMarco().contentWindow.location.reload(); await espera(20); await hasta(() => fnFalsa() && !fnFalsa().oido.length, 4000, 'su recarga'); };
    await FN_CON(async () => {
      for (const quien of ['mesa', 'finanzas']) { await fnDelante(quien); carga(); await espera(60); carga(); await espera(500); igual(es(), [MD_B, quien, true], 'tras una carga que no lo es, con ' + quien + ' delante'); }
      await calla(); igual(es(), [MD_B, 'finanzas', true], 'mientras se recarga de verdad'); await espera(500); igual(es(), [0, 'mesa', false], 'otra página, y no dice nada');
      await fnDi({ que: 'lista', ancho: MD_B }); await fnDelante('finanzas'); carga(); await espera(500); igual(es(), [MD_B, 'finanzas', true], 'la que saluda es otra: con ella, igual'); await calla(); await fnDi({ que: 'lista', ancho: MD_B }); await espera(500); igual(es(), [MD_B, 'finanzas', true], 'se recarga y saluda');
    }, { espera: 300, safari: true })();
    await FN_CON(async () => { await fnDelante('finanzas'); carga(); await espera(500); igual(es(), [0, 'mesa', false], 'en los demás navegadores, una carga que no dice nada'); }, { espera: 300, safari: false })();
    // y con un «atrás» y un «adelante» de verdad, en el navegador que pasa la batería
    await FN_CON(async () => { const w = fnMarco().contentWindow; await fnDelante('finanzas'); w.location.hash = 'fijos'; await espera(60); w.history.back(); await hasta(() => w.location.hash === '', 2000, '«atrás»'); await espera(500); igual(es(), [MD_B, 'finanzas', true], '«atrás» de verdad'); w.history.forward(); await hasta(() => w.location.hash === '#fijos', 2000, '«adelante»'); await espera(500); igual(es(), [MD_B, 'finanzas', true], '«adelante» de verdad'); w.history.back(); await hasta(() => w.location.hash === '', 2000, 'dejarlo como estaba'); }, { espera: 300 })();
  });

  prueba('MD81', 'Un ancho de 0 con la ventana ancha no se cree: en Safari lo dice Finanzas al imprimir desde el menú del navegador, por la hoja estrecha, y sacaba de ella; con el marco a 760 px o menos, sí (D-827)', FN_CON(async () => {
    const es = () => [fnBarra(), FN().delante, fnFalsa().oido.length]; let n = 0; const cuenta = () => { n++; }; await mdMarco(1280); W.addEventListener('resize', cuenta);
    try {
      for (const quien of ['mesa', 'finanzas']) { await fnDelante(quien); fnFalsa().oido.length = n = 0; await fnDi({ que: 'ancho', ancho: 0 }); igual(es(), [MD_B, quien, 0], 'el 0 de la hoja, con ' + quien + ' delante'); await fnDi({ que: 'ancho', ancho: MD_B }); igual([...es(), n], [MD_B, quien, 0, 0], 'y el de verdad detrás'); }
    } finally { W.removeEventListener('resize', cuenta); }
    await mdMarco(761); await fnDi({ que: 'ancho', ancho: 0 }); igual(es(), [MD_B, 'finanzas', 0], 'a 761'); await mdMarco(760); await fnDi({ que: 'ancho', ancho: 0 }); igual(es(), [0, 'mesa', 1], 'a 760, de verdad no hay barra');
    // una pantalla táctil baja (un iPad con la ventana aplastada): Finanzas tampoco pinta barra, por ancha que sea
    const mm = W.matchMedia, tactil = si => { W.matchMedia = q => (q === '(pointer: coarse)' ? { matches: si } : mm.call(W, q)); }, m = fnMarco(); await mdMarco(1280); await fnDi({ que: 'ancho', ancho: MD_B }); await fnDelante('finanzas');
    try {
      m.style.height = '500px'; tactil(false); await fnDi({ que: 'ancho', ancho: 0 }); igual([fnBarra(), FN().delante], [MD_B, 'finanzas'], 'baja y con ratón'); m.style.height = '501px'; tactil(true); await fnDi({ que: 'ancho', ancho: 0 }); igual([fnBarra(), FN().delante], [MD_B, 'finanzas'], 'táctil y a 501 de alto');
      m.style.height = '500px'; await fnDi({ que: 'ancho', ancho: 0 }); igual([fnBarra(), FN().delante], [0, 'mesa'], 'táctil y a 500 de alto');
    } finally { W.matchMedia = mm; m.style.height = ''; }
  }));
  // ---- /mesa-dentro · lote 6 ----


BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
