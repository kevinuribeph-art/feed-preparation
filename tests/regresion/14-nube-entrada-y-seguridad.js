'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- la nube, lote 3 del traspaso (D-253 a D-257) ----------
  const nbLimpiar = async (ubs = []) => {
    const N = M._in.NUBE; N.activa = false; N.bajando = null; N.modo = null; N.alDia = false;
    if (M.nube && M.nube._soltar) M.nube._soltar();
    await M._in.diario.sinDiario('nube', 'readwrite', s => s.clear());
    if (ubs.length) await M._in.diario.sinDiario('ubicaciones', 'readwrite', s => ubs.forEach(k => s.delete(k)));
  };
  prueba('NB1', 'La nube apagada (D-253): sin activarla, la Mesa no llama al servidor de la Mesa ni con un proyecto y una sesión puestos; el diario sigue apuntando; nada de la nube a la vista', async () => {
    await tablero([pub(1), pub(2)]);
    ok(M.nube && M.nube.version && M._in.NUBE, 'nube.js no cargó');
    igual(M._in.NUBE.activa, false, 'la nube encendida sin activarla');
    await conWeb(async () => {
      wbSesion();
      const f1 = W.fetch, pedidos = []; W.fetch = (u, o) => { pedidos.push(String(u)); return f1(u, o); };
      try {
        await poner('r1', [await foto('nb1.jpg')]); M.setEstado('r1', 'aprobar'); await M.flush();
        await espera(4500);   // más que la calma de la nube
        ok(!pedidos.some(u => /\/rpc\/mesa_/.test(u)), 'la Mesa llamó al servidor de la Mesa: ' + pedidos.filter(u => /mesa_/.test(u)).join(', '));
        ok((await M._in.diario.contar()) > 0, 'el diario no apuntó');
        M._in.render(); ok(!q('.appbar .nubest:not([hidden])'), 'el estado de la nube a la vista');
        igual((await M.nube.estado()).fase, 'apagada', 'el estado');
      } finally { W.fetch = f1; }
    });
  });

  prueba('NB2', 'Nada se borra por no haber llegado (D-256): una foto con su referencia «pendiente» cuenta como presente, con su marcador; ni abrir el mes, ni quitarla, ni los barridos la borran; con la nube, una foto que el tablero nombra y aquí no está no se quita, y un borrado de archivo no sube', async () => {
    await tablero([pub(1), pub(2)]);
    const A = M._in.nubeAlmacen, ref = (c, t) => ({ __blob: 'pendiente', sha256: c.repeat(64), tam: t, tipo: 'image/jpeg' });
    const rec = { name: 'nb2.jpg', size: 4321, type: 'image/jpeg', w: 1200, h: 1500, lastModified: 1, blob: ref('a', 4321), thumb: ref('b', 321) };
    const d0 = await M._in.diario.contar(), ids = ['fnb2', 'fnb2d', 'fnb2n', 'fnb2x'];
    try {
      await A.aplicar({ escribir: [{ a: 'files', k: 'fnb2', valor: rec, v: 1, o: 1 }, { a: 'files', k: 'fnb2d', valor: { ...rec, name: 'nb2d.jpg', design: true }, v: 1, o: 2 }] });
      igual(await M._in.diario.contar(), d0, 'lo bajado se apuntó en el diario');
      M._in.S.tray.unshift('fnb2'); M._in.changed(); await M.flush();
      ids.forEach(f => M._in.soltarArchivo(f));
      await M.open(M.board().key); await espera(100);
      ok(M.board().tray.includes('fnb2'), 'abrir el mes la quitó de la bandeja');
      ok(M.files.fnb2 && M.files.fnb2.pendiente && M.files.fnb2.w === 1200 && /^blob:/.test(M.files.fnb2.thumbUrl), 'sin su marcador: ' + json(M.files.fnb2));
      let e = null; await M._in.getBlob('fnb2').catch(x => { e = x; }); ok(e && /no ha llegado/.test(e.message), 'pedir su foto no dice que no ha llegado: ' + (e && e.message));
      M._in.S.tray = M._in.S.tray.filter(f => f !== 'fnb2'); M._in.changed(); await M.flush();
      await M._in.deleteIfUnused('fnb2'); await M._in.sweepDesigns(true);
      ok(await M._in.idbGet('files', 'fnb2'), 'borrar si nadie la usa borró una foto que no ha llegado');
      ok(await M._in.idbGet('files', 'fnb2d'), 'el barrido de diseños borró uno que no ha llegado');
      // con la nube: una foto que nombra el tablero y aquí no está, ni se quita ni falla; borrar un archivo no sube
      M._in.NUBE.activa = true; M._in.NUBE.alDia = true;
      await M._in.idbPut('files', 'fnb2n', { name: 'nb2n.jpg', size: 10, type: 'image/jpeg', w: 10, h: 10, blob: new W.Blob(['x']), thumb: new W.Blob(['x']) });
      ok((await A.leerVarios([['files', 'fnb2n']]))[0].pendiente, 'una foto nueva sin su nota');
      await M._in.idbDel('files', 'fnb2n');
      const [n2] = await A.leerVarios([['files', 'fnb2n']]);
      ok(!n2.valor && !n2.pendiente, 'con la nube, borrar un archivo dejó una nota para subir el borrado: ' + json(n2));
      M._test.setSlot('r2', { photos: ['fnb2x'] }); await M.flush(); M._in.soltarArchivo('fnb2x');
      await M.open(M.board().key); await espera(100);
      igual(slot('r2').photos, ['fnb2x'], 'con la nube, abrir el mes quitó una foto que aún no ha llegado');
      ok(M.files.fnb2x && M.files.fnb2x.pendiente, 'sin su marcador');
    } finally {
      M._test.setSlot('r2', { photos: [] }); await M.flush();
      await nbLimpiar();
      await M._in.diario.sinDiario('files', 'readwrite', s => ids.forEach(k => s.delete(k))); ids.forEach(f => M._in.soltarArchivo(f));
    }
  });

  prueba('NB3', 'El almacén de la nube (D-253): lo bajado se escribe sin diario, con su versión y el cursor en la misma transacción; lo de aquí que choca pasa a «quedó sin subir» con su valor y sale del diario; confirmar quita solo lo que no volvió a cambiar; mientras baja, nada que apunta escribe', async () => {
    await tablero([pub(1)]);
    const A = M._in.nubeAlmacen, U = k => ['ubicaciones', k], ubs = ['ub-nb3a', 'ub-nb3b', 'ub-nb3c', 'ub-nb3d'];
    try {
      await M._in.idbPut('ubicaciones', 'ub-nb3a', { id: 'ub-nb3a', nombre: 'Aquí', at: 'x' });
      let [l] = await A.leerVarios([U('ub-nb3a')]);
      ok(l.valor && l.valor.nombre === 'Aquí' && l.pendiente && !l.conocida, 'leerVarios: ' + json(l));
      await A.aplicar({ escribir: [{ a: 'ubicaciones', k: 'ub-nb3a', valor: { id: 'ub-nb3a', nombre: 'Del servidor', at: 'y' }, v: 4, o: 40 }, { a: 'ubicaciones', k: 'ub-nb3b', valor: { id: 'ub-nb3b', nombre: 'Nueva' }, v: 1, o: 41 }],
        aparte: [{ a: 'ubicaciones', k: 'ub-nb3a', valor: l.valor, motivo: 'bajada', ficha: l.pendiente.v, ultima: 4 }], cursor: 41, epoca: 'e-nb3' });
      [l] = await A.leerVarios([U('ub-nb3a')]);
      ok(l.valor.nombre === 'Del servidor' && !l.pendiente && l.conocida.v === 4 && l.conocida.o === 40, 'aplicar: ' + json(l));
      ok(!(await A.leerVarios([U('ub-nb3b')]))[0].pendiente, 'lo bajado nuevo se apuntó en el diario');
      ok((await A.sinSubir()).some(x => x.k === 'ub-nb3a' && x.valor.nombre === 'Aquí' && x.motivo === 'bajada'), 'lo de aquí no quedó aparte: ' + json(await A.sinSubir()));
      const m = await A.meta(); ok(m.cursor === 41 && m.epoca === 'e-nb3', 'el cursor y la época: ' + json(m));
      await M._in.idbPut('ubicaciones', 'ub-nb3b', { id: 'ub-nb3b', nombre: 'Cambio' });
      let [c] = await A.leerVarios([U('ub-nb3b')]); const ficha = c.pendiente.v;
      await M._in.idbPut('ubicaciones', 'ub-nb3b', { id: 'ub-nb3b', nombre: 'Otro cambio' });   // cambia otra vez mientras «sube»
      await A.confirmar({ versiones: [{ a: 'ubicaciones', k: 'ub-nb3b', v: 2 }], quitar: [{ a: 'ubicaciones', k: 'ub-nb3b', v: ficha }] });
      [c] = await A.leerVarios([U('ub-nb3b')]);
      ok(c.pendiente && c.conocida.v === 2 && c.conocida.o === 41, 'confirmar quitó lo que volvió a cambiar, o perdió el orden: ' + json(c));
      await A.apartar([{ a: 'ubicaciones', k: 'ub-nb3b', motivo: 'turno' }]);
      [c] = await A.leerVarios([U('ub-nb3b')]);
      ok(!c.pendiente && (await A.sinSubir()).some(x => x.k === 'ub-nb3b' && x.valor.nombre === 'Otro cambio' && x.motivo === 'turno'), 'apartar: ' + json(c));
      let fin = null, hecho = false; M._in.NUBE.bajando = new Promise(r => { fin = r; });
      const p = M._in.idbPut('ubicaciones', 'ub-nb3c', { id: 'ub-nb3c' }).then(() => { hecho = true; });
      await A.aplicar({ escribir: [{ a: 'ubicaciones', k: 'ub-nb3d', valor: { id: 'ub-nb3d' }, v: 1, o: 42 }] });   // lo que baja, sí
      await espera(150); ok(!hecho, 'una escritura con diario no esperó a la bajada');
      M._in.NUBE.bajando = null; fin(); await p; ok(hecho, 'la escritura no siguió tras la bajada');
    } finally { await nbLimpiar(ubs); }
  });

  prueba('NB4', 'Con la nube, una copia que dejó una recarga (mesa-pending) entra en IndexedDB con su nota antes de bajar, y nunca gana por la hora del aparato (D-253)', async () => {
    await tablero([pub(1)]); await M.flush();
    const key = M.board().key, b = await M._in.idbGet('boards', key), abrir0 = M.nube._abrir;
    const copia = { ...b, slots: b.slots.map(x => ({ ...x, memo: 'de la copia NB4' })), savedAt: new Date(Date.parse(b.savedAt) + 60000).toISOString() };
    try {
      M._in.NUBE.activa = true;
      W.localStorage.setItem('mesa-pending', JSON.stringify({ key, board: copia, v: 5 }));
      igual(M._in.xfer.newest(key, b), b, 'con la nube, la copia de localStorage ganó por la hora del aparato');
      let llamada = 0; M.nube._abrir = async () => { llamada++; return { modo: 'local' }; };
      await M._test.nubeAbrir();
      ok(llamada === 1, 'no se llamó a la nube');
      ok(!W.localStorage.getItem('mesa-pending'), 'la copia sigue en localStorage');
      const b2 = await M._in.idbGet('boards', key), [l] = await M._in.nubeAlmacen.leerVarios([['boards', key]]);
      ok(b2.slots[0].memo === 'de la copia NB4' && l.pendiente, 'la copia (de antes de la 4.32) no entró en IndexedDB con su nota: ' + json({ memo: b2.slots[0].memo, nota: !!l.pendiente }));
      // desde la 4.32 la copia dice de qué guardado partió: sobre ese entra, aunque el reloj diga otra cosa
      const b3 = await M._in.idbGet('boards', key);
      W.localStorage.setItem('mesa-pending', JSON.stringify({ key, board: { ...copia, slots: copia.slots.map(x => ({ ...x, memo: 'sobre su base' })), savedAt: '2000-01-01T00:00:00.000Z' }, v: 5, base: b3.savedAt }));
      await M._test.nubeAbrir();
      ok((await M._in.idbGet('boards', key)).slots[0].memo === 'sobre su base', 'una copia sobre su guardado no entró (decidió el reloj)');
      // si IndexedDB cambió desde entonces (una bajada, «Descartar», otra pestaña), espera en «quedó sin subir», con su valor
      W.localStorage.setItem('mesa-pending', JSON.stringify({ key, board: { ...copia, slots: copia.slots.map(x => ({ ...x, memo: 'de otra base' })), savedAt: '2099-01-01T00:00:00.000Z' }, v: 5, base: 'otra-base' }));
      await M._test.nubeAbrir();
      ok((await M._in.idbGet('boards', key)).slots[0].memo === 'sobre su base', 'una copia de otra base pisó IndexedDB (por su hora)');
      ok((await M._in.nubeAlmacen.sinSubir()).some(x => x.a === 'boards' && x.k === key && x.motivo === 'pendiente' && x.valor.slots[0].memo === 'de otra base'), 'la copia de otra base no quedó en «quedó sin subir»');
      ok(!W.localStorage.getItem('mesa-pending'), 'la copia sigue en localStorage');
    } finally { M.nube._abrir = abrir0; W.localStorage.removeItem('mesa-pending'); await nbLimpiar(); }
  });

  prueba('NB10', 'Con la nube, la copia que deja ocultar la pestaña (mesa-pending) se quita en cuanto ese guardado llega a IndexedDB: una recarga más tarde no la toma por perdida ni la aparta (revisión del lote 3)', async () => {
    await tablero([pub(1)]);
    const key = M.board().key, abrir0 = M.nube._abrir;
    try {
      M._in.NUBE.activa = true; await M.open(key); await espera(300);
      M._test.setMemo('r1', 'antes de ocultar');   // un guardado pendiente
      M._onHide({ type: 'pagehide' });
      ok(W.localStorage.getItem('mesa-pending'), 'ocultar con un guardado pendiente no dejó su copia');
      await M.flush(); await espera(100);
      ok(!W.localStorage.getItem('mesa-pending'), 'la copia sigue en localStorage después de guardarse');
      M._test.setMemo('r1', 'después'); await M.flush();
      M.nube._abrir = async () => ({ modo: 'local' }); await M._test.nubeAbrir();
      igual((await M._in.nubeAlmacen.sinSubir()).filter(x => x.motivo === 'pendiente').length, 0, 'una recarga más tarde apartó una copia vieja');
      igual((await M._in.idbGet('boards', key)).slots[0].memo, 'después', 'la copia vieja volvió');
    } finally { M.nube._abrir = abrir0; W.localStorage.removeItem('mesa-pending'); await nbLimpiar(); }
  });

  prueba('NB9', 'Con la nube, abrir un mes que no cambió no escribe nada (D-253): abrirlo no es un cambio que subir (sin red, cada tablero mirado acabaría en «quedó sin subir»); apagada, como siempre', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    const key = M.board().key;
    try {
      M._in.NUBE.activa = true;
      await M.open(key); await espera(400);   // la nube, encendida desde que se abre (como al arrancar con ella)
      await M._in.diario.vaciar();
      await M.open(key); await espera(400);
      const dj9 = await M._in.diario.leer();
      ok(!dj9.length, 'abrir un mes sin cambios escribió en el diario: ' + json(dj9.map(e => [e.a, e.k])));
      M._test.setMemo('r1', 'un cambio de verdad'); await M.flush();
      ok((await M._in.nubeAlmacen.leerVarios([['boards', key]]))[0].pendiente, 'un cambio de verdad no se apuntó');
      await M._in.diario.vaciar(); M._in.NUBE.activa = false;
      await M.open(key); await espera(400);
      ok((await M._in.diario.contar()) > 0, 'apagada, abrir dejó de guardar como siempre');
    } finally { await nbLimpiar(); }
  });

  prueba('NB5', 'Una sola sesión (D-253): «Web del cliente» y la nube usan la misma instancia de Supa (dos se pisarían la renovación del token)', async () => {
    await tablero([pub(1)]);
    ok(M._in.supa, 'mesa.js no da la instancia');
    await conWeb(async () => { const a = M._in.supa(); ok(a && a === M.web._sb() && a === M._in.supa(), 'dos instancias de Supa'); });
  });

  prueba('NB6', 'El estado de la nube, a la vista y discreto (D-253, D-255): en la cabecera, «Guardado», «Subiendo…», «Sin conexión · N cambios en cola» o «Pausada: abierta en <dispositivo>» con su icono; nada en «Vista cliente»; su panel enseña lo que quedó sin subir', async () => {
    await tablero([pub(1)]);
    const chip = () => q('.appbar .nubest');
    try {
      M._in.NUBE.activa = true;
      M.nube._estado({ fase: 'guardado' }); ok(chip() && !chip().hidden && chip().textContent === 'En la nube', 'al día: ' + (chip() && chip().textContent));
      M.nube._estado({ fase: 'guardado', cola: 4 }); igual(chip().textContent, '4 cambios por subir', 'con cambios esperando la calma, nunca «guardado»');
      Object.defineProperty(W.navigator, 'onLine', { configurable: true, get: () => false });   // sin red de verdad: con la red bien es el servidor (D-683)
      try { M.nube._estado({ fase: 'sin_conexion', cola: 3 }); igual(chip().textContent, 'Sin conexión · 3 cambios en cola', 'sin conexión'); } finally { delete W.navigator.onLine; }
      M.nube._estado({ fase: 'sin_conexion', cola: 3 }); igual(chip().textContent, 'El servidor no contesta · 3 cambios en cola', 'el servidor que no contesta (D-683)');
      M.nube._estado({ fase: 'pausada', tiene: { dispositivo: 'mac-chrome-1a2b3c4d5e6f7a8b' } }); igual(chip().textContent, 'Pausada: abierta en Mac · Chrome (1a2b)', 'pausada');
      M.nube._estado({ fase: 'subiendo', sinSubir: 2 }); igual(chip().textContent, 'Subiendo… · 2 sin subir', 'subiendo con lo que quedó sin subir');
      const be = W.getComputedStyle(chip(), '::before'); ok(/url\(/.test(be.maskImage || be.webkitMaskImage || ''), 'sin su icono');
      await vistaCliente(true); igual(W.getComputedStyle(chip()).display, 'none', 'en «Vista cliente»'); await vistaCliente(false);
      await M._in.idbPut('ubicaciones', 'ub-nb6', { id: 'ub-nb6', nombre: 'Cala Nb6' });
      await M._in.nubeAlmacen.apartar([{ a: 'ubicaciones', k: 'ub-nb6', motivo: 'choque', de: 'mac-chrome-1a2b3c4d5e6f7a8b' }]);
      await M.nube._panel(); await espera(80);
      const d = q('.detail[data-dlg="nube"]');
      ok(d && /Quedó sin subir/.test(d.textContent) && /Ubicación «Cala Nb6»/.test(d.textContent) && /otro ordenador lo cambió antes/.test(d.textContent), 'el panel: ' + (d && d.textContent.slice(0, 300)));
      ok(!d.querySelector('[data-nube="encima"]') && /usa antes la Mesa aquí/.test(d.textContent), 'sin turno ofrece subir encima');
      M._in.closeDetail();
    } finally { await nbLimpiar(['ub-nb6']); M._in.render(); }
  });

  prueba('NB7', 'Los avisos de actividad (D-257): con la nube encendida salen primero en «Avisos» de la página personal, una línea cada uno con su hora y su dispositivo, y «Visto» los quita; apagada, nada', async () => {
    await tablero([pub(1)]);
    const A = M._in.nubeAlmacen, hora = new Date(M._in.ahora() - 3600e3).toISOString();
    try {
      await A.ponerAvisos([{ id: 9001, hora, tipo: 'ajeno', dispositivo: null, detalle: { funcion: 'mesa_bajar' } },
        { id: 9002, hora, tipo: 'borrado_masivo', dispositivo: 'mac-chrome-1a2b3c4d5e6f7a8b', detalle: { cuantos: 24, almacenes: { files: 24 } } }]);
      await M.nube._releerAvisos();
      await M.personal.abrir(); await espera(200);
      ok(!q('.pp-grupo[data-cat="nube"]'), 'apagada salen avisos de la nube');
      M._in.NUBE.activa = true; await M.personal.render(); await espera(200);
      ok(!q('.pp-grupo[data-cat="nube"]') && /Se borraron 24 registros|Una cuenta que no es la tuya/.test(q('.pt-avl').textContent) && /y 1 más/.test(q('.pt-avl').textContent), 'su línea (D-935): ' + (q('.pt-avl') && q('.pt-avl').textContent)); const g = await ppNube();
      ok(g && g.querySelectorAll('.nubeav').length === 2 && /Una cuenta que no es la tuya/.test(g.textContent) && /Se borraron 24 registros/.test(g.textContent) && /Mac · Chrome \(1a2b\)/.test(g.textContent), 'los avisos: ' + (g ? g.textContent.slice(0, 300) : 'ninguno'));
      ok(q('.pp-grupo') === g && g.compareDocumentPosition(q('.pt-av4')) & 4, 'no van primero, encima de los botones');
      g.querySelector('[data-nube="visto"][data-id="9001"]').click();
      await hasta(() => qa('.nubeav').length === 1, 3000, 'que «Visto» lo quite');
      igual((await A.avisos()).map(x => x.id), [9002], 'lo que queda guardado');
    } finally { await nbLimpiar(); if (M.personal) M.personal.cerrar(); }
  });

  prueba('RP1', 'Los avisos del portal (D-278): lo que apunta el servidor de una cuenta del portal (aparato nuevo, primera entrada, una cuenta sin clientes, muchos códigos, un fallo) cuenta como aviso y sale en «Avisos» con quién y el aparato, nunca un correo; lo demás del portal no', async () => {
    await tablero([pub(1)]);
    const A = M._in.nubeAlmacen, hora = new Date(M._in.ahora() - 1800e3).toISOString(), es = W.NubeNucleo.esAviso;
    const filas = [{ id: 9101, hora, tipo: 'portal_aparato_nuevo', usuario: 'u1', detalle: { nombre: 'Ana <b>Prueba</b>', clientes: ['Cliente Uno', 'Cliente Dos'], aparato: 'Safari · iPhone', primera: false } },
      { id: 9102, hora, tipo: 'portal_aparato_nuevo', usuario: 'u2', detalle: { nombre: 'Bea', clientes: ['Cliente Uno'], aparato: 'Chrome · Windows', primera: true } },
      { id: 9103, hora, tipo: 'portal_no_miembro', usuario: 'u3', detalle: { aparato: 'Firefox · Linux' } },
      { id: 9104, hora, tipo: 'portal_codigos', usuario: 'u1', detalle: { nombre: 'Ana', clientes: ['Cliente Uno'], n: 5, dueno: false } },
      { id: 9105, hora, tipo: 'portal_codigos', usuario: 'k', detalle: { nombre: null, clientes: [], n: 10, dueno: true } },
      { id: 9106, hora, tipo: 'portal_fallo', usuario: 'u1', detalle: { donde: 'entrada', error: 'x' } }];
    ok(filas.every(es), 'el núcleo no los cuenta como avisos: ' + filas.filter(f => !es(f)).map(f => f.tipo).join(', '));
    ok(!es({ tipo: 'portal_otro', detalle: {} }) && !es({ tipo: 'turno_reclamado', detalle: {} }), 'cuenta como aviso lo que no lo es');
    try {
      await A.ponerAvisos(filas); await M.nube._releerAvisos();
      M._in.NUBE.activa = true; await M.personal.abrir(); await espera(200);
      const g = await ppNube(), t = g ? g.textContent : '';
      ok(g && g.querySelectorAll('.nubeav').length === 6, 'los seis avisos: ' + (g ? g.querySelectorAll('.nubeav').length : 0));
      ok(/El portal se abrió en un aparato nuevoAna <b>Prueba<\/b> · Cliente Uno, Cliente Dos · Safari · iPhone/.test(t.replace(/\s+Visto/g, '')) || (/El portal se abrió en un aparato nuevo/.test(t) && /Cliente Uno, Cliente Dos · Safari · iPhone/.test(t)), 'aparato nuevo: ' + t.slice(0, 300));
      ok(!g.querySelector('.pp-est b') && /Ana <b>Prueba<\/b>/.test(t), 'el nombre se escapa (no es HTML)');
      ok(/Primera entrada en el portal/.test(t) && /Bea · Cliente Uno · Chrome · Windows/.test(t), 'primera entrada');
      ok(/Entró en el portal una cuenta que no es de ningún cliente/.test(t) && /Firefox · Linux/.test(t), 'cuenta sin clientes');
      ok(/Muchos códigos pedidos para un correo/.test(t) && /Ana · Cliente Uno · 5 en la última hora/.test(t) && /tu cuenta · 10 en la última hora/.test(t), 'muchos códigos (de una clienta y de tu cuenta)');
      ok(/El registro del portal falló/.test(t), 'el fallo del registro');
      ok(!/@/.test(t), 'ningún correo');
    } finally { await nbLimpiar(); if (M.personal) M.personal.cerrar(); }
  });

  prueba('YF1', 'La guardia de LaLiga en «Avisos» (D-483): un bloqueo que empieza o acaba, «no puedo mirar», «vuelvo a mirar», «3 h sin mirar» y un correo que no sale cuentan como avisos y salen con el servicio, lo que deja de funcionar, los operadores, la hora y lo que duró; nunca una IP, y lo que viene del servidor no es HTML', async () => {
    await tablero([pub(1)]);
    const A = M._in.nubeAlmacen, ahora = M._in.ahora(), iso = ms => new Date(ms).toISOString(), es = W.NubeNucleo.esAviso;
    const desde = iso(ahora - 3 * 3600e3), fin = iso(ahora - 1800e3), hh = 'las ' + M._in.localTime(desde), ayer = iso(ahora - 30 * 3600e3);
    const filas = [{ id: 9201, hora: desde, tipo: 'laliga', detalle: { servicio: 'portal', operadores: ['Operador A', 'Operador <b>B</b>'], desde } },
      { id: 9202, hora: fin, tipo: 'laliga_fin', detalle: { servicio: 'portal', operadores: ['Operador A', 'Operador <b>B</b>'], desde, hasta: fin } },
      { id: 9203, hora: desde, tipo: 'laliga', detalle: { servicio: 'r2', operadores: ['Operador A'], desde } },
      { id: 9204, hora: fin, tipo: 'guardia_ciega', detalle: { desde, fuente: 'caida' } },
      { id: 9206, hora: fin, tipo: 'guardia_parada', detalle: { ultima: desde } },
      { id: 9207, hora: fin, tipo: 'laliga', detalle: { servicio: 'otro', operadores: [], desde: null } },
      { id: 9208, hora: fin, tipo: 'guardia_vuelve', detalle: { desde: ayer } },
      { id: 9209, hora: fin, tipo: 'guardia_correo', detalle: { paso: 'usuario o clave del buzón' } }];
    ok(filas.every(es), 'el núcleo no los cuenta como avisos: ' + filas.filter(f => !es(f)).map(f => f.tipo).join(', '));
    ok(!es({ tipo: 'guardia_pasada', detalle: {} }), 'cuenta como aviso lo que no lo es');
    try {
      await A.ponerAvisos(filas); await M.nube._releerAvisos();
      M._in.NUBE.activa = true; await M.personal.abrir(); await espera(200);
      const g = await ppNube(), t = g ? g.textContent : '';
      ok(g && g.querySelectorAll('.nubeav').length === 8, 'los ocho avisos (los que caben): ' + (g ? g.querySelectorAll('.nubeav').length : 0));
      ok(hh && /Bloqueo de LaLiga: el portal/.test(t) && t.includes('tus clientes no abren su web · Operador A y Operador <b>B</b> · desde ' + hh), 'empieza el del portal: ' + t.slice(0, 400));
      ok(!g.querySelector('.pp-est b'), 'un operador se escribe como HTML');
      ok(/Terminó el bloqueo: el portal/.test(t) && t.includes('Operador A y Operador <b>B</b> · duró 2 h 30 min'), 'termina, con lo que duró');
      ok(t.includes('Bloqueo de LaLiga: el almacén de fotos de Zernio') && t.includes('solo frena el camino de antes, desde este Mac · Operador A'), 'el de Zernio: solo frena el camino de antes (D-489)');
      ok(t.includes('No puedo mirar los bloqueos de LaLiga') && t.includes('hayahora no contesta desde ' + hh), 'no puedo mirar');
      ok(t.includes('La guardia de LaLiga lleva 3 h sin mirar') && t.includes('la última vez, a ' + hh), '3 h sin mirar');
      ok(/Bloqueo de LaLiga: un servicio/.test(t), 'un servicio que no conoce');
      ok(t.includes('No puedo mandarte los correos de la guardia') && t.includes('el buzón falla en «usuario o clave del buzón»'), 'un correo que no sale');
      ok(t.includes('Vuelvo a mirar los bloqueos de LaLiga') && t.includes('estuve sin mirar desde el ' + M._in.fmtDate(M._in.localDay(ayer), true) + ' a las ' + M._in.localTime(ayer)), 'otro día: «desde el 29 nov a las 16:00»');
      ok(!/\b\d{1,3}(\.\d{1,3}){3}\b/.test(t) && !/@/.test(t), 'una IP o un correo');
      g.querySelector('[data-nube="visto"][data-id="9201"]').click();
      await hasta(() => qa('.nubeav').length === 7, 3000, 'que «Visto» lo quite');
    } finally { await nbLimpiar(); if (M.personal) M.personal.cerrar(); }
  });

  prueba('NB8', 'Bajar y subir con un servidor de mentira (D-253, D-255): al abrir mira el turno sin pedirlo, lo reclama libre y baja por páginas, sin diario; un cambio de aquí sube tras la calma con su versión base y sale del diario; un 200 con «ok: false» no se da por guardado', async () => {
    await tablero([pub(1)]);
    const ubs = Array.from({ length: 7 }, (_, i) => 'ub-nb8' + i), llamadas = [];
    const reg = new Map(ubs.slice(0, 6).map((k, i) => [k, { almacen: 'ubicaciones', clave: k, valor: { id: k, nombre: 'Servidor ' + i }, version: 1, orden: i + 1, borrado: false, dispositivo: 'mac-chrome-9999aaaabbbbcccc', turno: 1 }]));
    let orden = 6, turno = 1, tiene = null, rechazo = null;
    const sv = { rpc: async (fn, a) => {
      llamadas.push(fn);
      const base = { ok: true, epoca: 'e-nb8', hora: new Date().toISOString(), version_minima: '0.0' };
      const T = () => ({ ...base, turno, tuyo: tiene === a.dispositivo, libre: !tiene, tiene: tiene ? { dispositivo: tiene } : null, pide: null, orden });
      if (fn === 'mesa_turno_ver' || fn === 'mesa_turno_latido') return T();
      if (fn === 'mesa_turno_reclamar') { if (tiene && tiene !== a.dispositivo) return { ok: false, error: { codigo: 'turno', http: 423 } }; tiene = a.dispositivo; turno++; return T(); }
      if (fn === 'mesa_bajar') { const l = [...reg.values()].filter(x => x.orden > a.desde).sort((x, y) => x.orden - y.orden), p = l.slice(0, 2); return { ...base, filas: p, hasta: p.length ? p[p.length - 1].orden : orden, mas: l.length > 2, orden }; }
      if (fn === 'mesa_actividad') return { ...base, filas: [], hasta: a.desde, mas: false };
      if (fn === 'mesa_escribir') {
        if (rechazo) return { ok: false, error: rechazo, epoca: 'e-nb8' };
        return { ...base, turno, orden, resultados: a.cambios.map(c => { const v = reg.get(c.clave), nv = (v ? v.version : 0) + 1; orden++; reg.set(c.clave, { almacen: c.almacen, clave: c.clave, valor: c.valor, version: nv, orden, borrado: c.valor === null }); return { almacen: c.almacen, clave: c.clave, estado: 'ok', version: nv, orden }; }) };
      }
      return { ok: false, error: { codigo: 'forma', http: 400 } };
    } };
    try {
      await M._in.diario.vaciar();
      const n = M.nube._con(sv), r = await n.abrir();
      igual(r.modo, 'turno', 'abrir'); igual(llamadas.slice(0, 2), ['mesa_turno_ver', 'mesa_turno_reclamar'], 'mirar el turno antes de reclamarlo');
      ok(llamadas.filter(x => x === 'mesa_bajar').length >= 3, 'no bajó por páginas: ' + llamadas.join(', '));
      const L = await M._in.nubeAlmacen.leerVarios(ubs.slice(0, 6).map(k => ['ubicaciones', k]));
      ok(L.every((x, i) => x.valor && x.valor.nombre === 'Servidor ' + i && !x.pendiente && x.conocida.v === 1), 'lo bajado: ' + json(L.map(x => [x.valor && x.valor.nombre, !!x.pendiente])));
      igual(await M._in.diario.contar(), 0, 'lo bajado se apuntó en el diario');
      await M._in.idbPut('ubicaciones', 'ub-nb80', { id: 'ub-nb80', nombre: 'Cambiada aquí' });
      rechazo = { codigo: 'turno', http: 423 }; await espera(3200); llamadas.length = 0;
      rechazo = { codigo: 'forma', http: 400, mensaje: 'prueba' };
      await n.tic();
      ok(llamadas.includes('mesa_escribir'), 'no subió tras la calma: ' + llamadas.join(', '));
      ok((await M._in.diario.contar()) === 0 ? (await M._in.nubeAlmacen.sinSubir()).some(x => x.k === 'ub-nb80') : true, 'un «ok: false» se dio por guardado sin quedar sin subir');
      igual(reg.get('ub-nb80').valor.nombre, 'Servidor 0', 'un rechazo escribió en el servidor');
      await M._in.nubeAlmacen.quitarSinSubir([['ubicaciones', 'ub-nb80']]);
      rechazo = null; await M._in.idbPut('ubicaciones', 'ub-nb80', { id: 'ub-nb80', nombre: 'Cambiada otra vez' });
      await espera(3200); await n.tic();
      ok(reg.get('ub-nb80').valor.nombre === 'Cambiada otra vez' && reg.get('ub-nb80').version === 2, 'el cambio no subió con su base: ' + json(reg.get('ub-nb80')));
      igual(await M._in.diario.contar(), 0, 'lo subido sigue en el diario');
    } finally { await nbLimpiar(ubs); }
  });

  // ---------- la CSP de la Mesa (D-252) ----------
  // ---------- las fotos de la nube, lote 4 del traspaso (D-259) ----------
  const ftHuella = async b => [...new Uint8Array(await W.crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
  async function ftJpeg(w, h, color = '#7a4a3c') {
    const c = D.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(0, 0, w / 3, h / 3);
    return new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
  }
  // un servidor y un almacén de archivos de mentira (nunca la red): registros por número de orden, un turno, archivos en memoria
  function ftMundo() {
    const reg = new Map(), arch = new Map(), llamadas = [], subidas = []; let orden = 0, turno = 0, tiene = null;
    const base = () => ({ ok: true, epoca: 'e-ft', hora: new Date().toISOString(), version_minima: '0.0' });
    const T = d => ({ ...base(), turno, tuyo: !!tiene && tiene === d, libre: !tiene, tiene: tiene ? { dispositivo: tiene } : null, pide: null, orden });
    const sv = { rpc: async (fn, a) => {
      llamadas.push(fn);
      if (fn === 'mesa_turno_ver' || fn === 'mesa_turno_latido' || fn === 'mesa_turno_pedir') return T(a.dispositivo);
      if (fn === 'mesa_turno_reclamar') { if (tiene && tiene !== a.dispositivo) return { ok: false, error: { codigo: 'turno', http: 423 } }; if (tiene !== a.dispositivo) { tiene = a.dispositivo; turno++; } return T(a.dispositivo); }
      if (fn === 'mesa_turno_soltar') { tiene = null; return T(a.dispositivo); }
      if (fn === 'mesa_bajar') { const l = [...reg.values()].filter(x => x.orden > a.desde).sort((x, y) => x.orden - y.orden), p = l.slice(0, a.limite || 500); return { ...base(), filas: JSON.parse(JSON.stringify(p)), hasta: p.length ? p[p.length - 1].orden : orden, mas: l.length > p.length, orden }; }
      if (fn === 'mesa_actividad') return { ...base(), filas: [], hasta: a.desde, mas: false };
      if (fn === 'mesa_escribir') return { ...base(), turno, orden, resultados: a.cambios.map(c => { const k = c.almacen + '|' + c.clave, v = reg.get(k), nv = (v ? v.version : 0) + 1; orden++; reg.set(k, { almacen: c.almacen, clave: c.clave, valor: JSON.parse(JSON.stringify(c.valor)), version: nv, orden, borrado: c.valor === null, dispositivo: a.dispositivo, turno }); return { almacen: c.almacen, clave: c.clave, estado: 'ok', version: nv, orden }; }) };
      return { ok: false, error: { codigo: 'forma', http: 400 } };
    } };
    const al = { subir: async (b, ruta, blob, tipo) => { subidas.push(ruta); arch.set(ruta, new W.Blob([await blob.arrayBuffer()], { type: tipo })); return true; },
      archivo: async (b, ruta) => { if (!arch.has(ruta)) throw Object.assign(new Error('no está'), { status: 404 }); return arch.get(ruta); },
      listar: async (b, pref) => [...arch.keys()].filter(k => k.startsWith(pref + '/')).map(k => k.slice(pref.length + 1)) };
    return { sv, al, reg, arch, llamadas, subidas, valor: (a, k) => (reg.get(a + '|' + k) || {}).valor };
  }
  const ftEncender = async F => { M._in.NUBE.activa = true; await M._in.diario.vaciar(); const n = M.nube._con(F.sv, F.al), r = await n.abrir(); igual(r.modo, 'turno', 'abrir con el turno'); M._in.NUBE.alDia = true; return n; };
  // un registro que bajó de otro ordenador con sus referencias (la copia de trabajo y la miniatura, ya en el almacén de mentira)
  async function ftBajada(F, id, { w = 6000, h = 4000, nombre = id + '.jpg', tam = 25000000, sha = 'ab'.repeat(32) } = {}) {
    const k = 2560 / Math.max(w, h), cw = Math.round(w * k), ch = Math.round(h * k), copia = await ftJpeg(cw, ch), mini = await ftJpeg(Math.round(cw / 4), Math.round(ch / 4), '#3c4a7a');
    const sc = await ftHuella(copia), sm = await ftHuella(mini), so = sha;
    F.arch.set(`files/${sc}.jpg`, copia); F.arch.set(`files/${sm}.jpg`, mini);
    const ref = { __blob: 'pendiente', sha256: so, tam, tipo: 'image/jpeg', nombre, fecha: 1, ruta: `files/${sc}.jpg`, trabajo: { sha256: sc, tam: copia.size, tipo: 'image/jpeg', w: cw, h: ch } };
    const refM = { __blob: 'pendiente', sha256: sm, tam: mini.size, tipo: 'image/jpeg', ruta: `files/${sm}.jpg` };
    const rec = { name: nombre, size: tam, type: 'image/jpeg', w, h, lastModified: 1, blob: ref, thumb: refM };
    await M._in.nubeAlmacen.aplicar({ escribir: [{ a: 'files', k: id, valor: rec, v: 1, o: 1 }], refs: [ref, refM] });
    return { rec, ref, refM, copia, cw, ch };
  }
  const ftFin = async ids => { await nbLimpiar(); await M._in.diario.sinDiario('files', 'readwrite', s => ids.forEach(k => s.delete(k))); ids.forEach(f => M._in.soltarArchivo(f)); await M._in.diario.vaciar(); };

  prueba('FT1', 'Con la nube apagada no se hace ninguna copia ni sale nada (D-259): añadir una foto grande no crea el worker, no encola, no apunta huellas y no llama al almacén', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(), W0 = W.Worker; let nw = 0;
    W.Worker = function (...a) { nw++; return new W0(...a); };
    try {
      M._in.NUBE.activa = false;
      await M.addFiles([await foto('ft1.jpg', 3200, 2000)]); await M.flush(); await espera(1500);
      igual(nw, 0, 'se creó el worker de las fotos'); igual(M.nube.fotos().enCola, 0, 'algo en la cola de fotos');
      igual((await M._in.nubeAlmacen.registro()).h.length, 0, 'se apuntó la huella de una foto');
      igual(F.subidas.length + F.llamadas.length, 0, 'salió algo al almacén o al servidor');
    } finally { W.Worker = W0; await nbLimpiar(); await M._in.diario.vaciar(); }
  });

  prueba('FT2', 'Las fotos suben solas con la nube (D-259): su copia de 2560 px y su miniatura van al almacén; el registro sube después, con la ruta y con la huella y el tamaño del original; aquí el original no cambia y nada de la copia se guarda', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(); let id = null;
    try {
      const n = await ftEncender(F);
      const f = await foto('ft2.jpg', 3200, 2000); await M.addFiles([f]); await M.flush();
      id = Object.keys(M.files).find(k => M.files[k].name === 'ft2.jpg'); ok(id, 'la foto no entró');
      const r0 = await M._in.idbGet('files', id), h0 = await ftHuella(r0.blob);
      await hasta(async () => { await n.tic(); return !!F.valor('files', id); }, 40000, 'que suba el registro de la foto');
      const v = F.valor('files', id);
      ok(v.blob.ruta && v.blob.trabajo && v.blob.trabajo.w === 2560 && v.blob.trabajo.h === 1600 && v.blob.tam === f.size && v.blob.sha256 === h0, 'la referencia de la foto: ' + json(v.blob));
      const c = F.arch.get(v.blob.ruta), bmp = await W.createImageBitmap(c);
      ok(bmp.width === 2560 && bmp.height === 1600 && c.type === 'image/jpeg' && (await ftHuella(c)) === v.blob.trabajo.sha256, 'la copia de trabajo arriba: ' + bmp.width + '×' + bmp.height); bmp.close();
      ok(v.thumb.ruta && F.arch.has(v.thumb.ruta) && !v.thumb.trabajo && v.thumb.sha256 === (await ftHuella(r0.thumb)), 'la miniatura sube tal cual: ' + json(v.thumb));
      ok(F.subidas.indexOf(v.blob.ruta) >= 0 && F.llamadas.lastIndexOf('mesa_escribir') > -1, 'el orden: primero los archivos');
      const r1 = await M._in.idbGet('files', id);
      ok(!r1.copia && r1.blob.size === f.size && (await ftHuella(r1.blob)) === h0, 'el original de aquí cambió');
      igual(await M._in.diario.contar(), 0, 'quedó algo en el diario');
      const n0 = F.subidas.length; await M._in.idbPut('files', id, { ...r1, de: CLIENTE }); await espera(3200); await n.tic(); await hasta(async () => { await n.tic(); return F.valor('files', id).de === CLIENTE; }, 15000, 'que suba el cambio');
      igual(F.subidas.length, n0, 'cambiar el registro volvió a subir sus archivos');
    } finally { await ftFin(id ? [id] : []); }
  });

  prueba('FT3', 'En otro aparato la foto baja cuando se ve (D-259): la miniatura al verla (la casilla cambia en su sitio, sin redibujar), la copia al pedirla, con la marca «copia» y sus medidas reales, sin diario; lo que sube de ella es la referencia del original y otra versión bajada conserva la copia', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(), id = 'fft3';
    try {
      await ftEncender(F);
      const { ref, cw, ch } = await ftBajada(F, id);
      M._test.setSlot('r1', { photos: [id] }); await M.flush(); M._in.soltarArchivo(id); await M._in.diario.vaciar();
      const d0 = await M._in.diario.contar();
      await M.open(M.board().key);
      const img0 = celda('r1') && celda('r1').querySelector('img');
      await hasta(() => M.files[id] && !M.files[id].pendiente === false && M.thumbBlobs[id] && M.thumbBlobs[id].size > 100, 15000, 'que baje la miniatura');
      await hasta(() => { const i = celda('r1') && celda('r1').querySelector('img'); return i && i.getAttribute('src') === M.files[id].thumbUrl; }, 5000, 'que la casilla enseñe la miniatura');
      ok(img0 && img0.isConnected, 'la casilla se volvió a dibujar entera');
      ok(M.files[id].pendiente && M.files[id].copia && M.files[id].copia.falta, 'la foto aún arriba: ' + json(M.files[id]));
      const b = await M._in.getBlob(id), bmp = await W.createImageBitmap(b); ok(bmp.width === cw && bmp.height === ch, 'la copia bajada: ' + bmp.width + '×' + bmp.height); bmp.close();
      const rec = await M._in.idbGet('files', id);
      ok(rec.copia && rec.copia.w === cw && rec.copia.h === ch && rec.copia.ref.sha256 === ref.sha256 && rec.w === 6000 && rec.size === 25000000, 'el registro con su marca: ' + json({ copia: rec.copia, w: rec.w, size: rec.size }));
      ok(M.files[id].copia && !M.files[id].copia.falta && M.files[id].copia.w === cw && !M.files[id].pendiente, 'lo que sabe la Mesa: ' + json(M.files[id]));
      const dj = (await M._in.diario.leer()).filter(e => e.a === 'files' || e.a === 'tfotos');
      igual(dj.map(e => e.a + '/' + e.k), [], 'bajar la miniatura o la copia se apuntó en el diario (antes: ' + d0 + ')');
      const [L] = await M._in.nubeAlmacen.leerVarios([['files', id]]);
      ok(!('copia' in L.valor) && L.valor.blob.sha256 === ref.sha256 && L.valor.blob.ruta === ref.ruta && L.valor.blob.trabajo, 'lo que sube de ella no es la referencia del original: ' + json(L.valor.blob));
      await M._in.nubeAlmacen.aplicar({ escribir: [{ a: 'files', k: id, valor: { ...(F.valor('files', id) || {}), name: 'otra.jpg', size: 25000000, type: 'image/jpeg', w: 6000, h: 4000, blob: ref, thumb: (await M._in.idbGet('files', id)).thumb }, v: 2, o: 2 }] });
      const r2 = await M._in.idbGet('files', id);
      ok(r2.name === 'otra.jpg' && r2.copia && r2.blob instanceof W.Blob && r2.blob.size === b.size, 'otra versión bajada perdió la copia: ' + json({ name: r2.name, copia: !!r2.copia }));
    } finally { M._test.setSlot('r1', { photos: [] }); await M.flush(); await ftFin([id]); }
  });

  prueba('FT4', 'Lo que necesita el original lo pide, y si no está arriba lo dice (D-259, D-1094, D-1095): el plan dice que se trae al subir; Zernio no sube la copia sin «conCopia»; «Descargar» en «Original» lo dice en una línea y sigue con la copia, sin ampliarla; la foto final del kit no hereda la marca', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(), id = 'fft4', rpc0 = F.sv.rpc; F.sv.rpc = async (fn, a) => (fn === 'mesa_archivos_ver' ? { ok: true, archivos: [] } : rpc0(fn, a));   // su original no ha subido
    try {
      await ftEncender(F);
      const { cw } = await ftBajada(F, id);
      M._test.setSlot('r1', { photos: [id] }); M._test.setFmt('r1', 'v45'); await M.flush(); M._in.soltarArchivo(id); await M.open(M.board().key);
      await M._in.getBlob(id); await hasta(() => M.files[id] && M.files[id].copia && !M.files[id].copia.falta, 8000, 'la copia');
      const pf = ((M.plan().find(p => p.slotId === 'r1') || {}).files || [])[0] || {};
      igual([pf.original, pf.recorte, 'soloCopia' in pf], ['se trae de la nube al subir', '3200x4000', false], 'el plan no lo dice');
      M.startZernio([{ fileId: id, url: 'http://127.0.0.1:9/nada', publicUrl: 'https://cdn.invalid/ft4' }]);
      const st = (await M.waitZernio([id], 8000))[id]; ok(st.state === 'error' && st.soloCopia && /^no ha llegado su original: aún no está en la nube.+con conCopia: true sube su copia/.test(st.err), 'Zernio sube la copia sin decirlo: ' + json(st));
      await M._in.esperar(() => M.libre && M.libre.rev, 'libre');
      const el = { t: 'foto', src: id, x: 0, y: 0, w: 1, h: 1 };
      const m1 = await M.libre.rev.medida(el, 1080, 720, true), m2 = await M.libre.rev.medida(el, 1080, 720);
      ok(m1 && m2 && Math.abs(m1.px / m2.px - cw / 6000) < 0.01, 'el editor mide la copia con los píxeles del original: ' + json([m1, m2]));
      let no = null; try { await M.descargar._pieza(slot('r1'), id, { textos: true, ancho: 'orig' }); } catch (e) { no = e; } ok(no && no.original && no.codigo === 'falta', '«Original» dio la copia sin decirlo: ' + no);
      const pz = await M.descargar._pieza(slot('r1'), id, { textos: true, ancho: 'orig', op: { copia: () => true } });
      ok(pz.w <= cw + 1, '«Original» amplía la copia: ' + pz.w);
      clicCelda('r1', true); M.descargar.abrir();
      const d = await hasta(() => ventanaDl(), 3000, 'la ventana de descarga');
      d.querySelector('input[name="dl-res"][value="orig"]').click(); d.querySelector('[data-dl="ir"]').click();
      const er = d.querySelector('.dl-err'); await hasta(() => !er.hidden, 8000, 'la línea'); ok(/^No ha llegado el original de «.+»: aún no está en la nube, sigue en el aparato donde entró la foto\. Seguir con la copia de 2560 px$/.test(er.textContent.trim()) && er.querySelector('[data-dl="concopia"]'), 'no avisa en una línea: ' + er.textContent);
      const r = await conDescarga(async cap => { er.querySelector('[data-dl="concopia"]').click(); await hasta(() => cap() || !ventanaDl(), 30000, 'la descarga'); await hasta(() => cap(), 3000, 'el archivo'); });
      const bm = await W.createImageBitmap(r.blob); ok(bm.width <= cw + 1, 'la descarga con la copia amplió: ' + bm.width); bm.close();
      M.descargar.vaciar && M.descargar.vaciar();
      const fr = await conKitPrueba(() => M.diseno.fijarFinal(CLIENTE, id)), kf = fr && fr.fileId ? await M._in.idbGet('files', fr.fileId) : null;
      ok(fr && fr.ok, 'fijarFinal: ' + json(fr));
      ok(kf && !kf.copia && kf.w === cw && kf.size === kf.blob.size, 'la foto final heredó la marca o las medidas del original: ' + json({ copia: kf && kf.copia, w: kf && kf.w, size: kf && kf.size }));
      if (fr && fr.fileId) await M._in.diario.sinDiario('files', 'readwrite', s => s.delete(fr.fileId)); await M._in.editarCliente(CLIENTE, c => { if (c.kit && c.kit.final) delete c.kit.final; return c; });
    } finally { if (ventanaDl()) M._in.closeDetail(); M._test.setSlot('r1', { photos: [] }); await M.flush(); await ftFin([id]); }
  });

  prueba('FT5', 'subirTodo y comprobar (D-259): sube todos los almacenes (también lo de antes del diario), con sus fotos; repetirlo no sube nada; comprobar da verde con todo arriba y rojo si falta un archivo', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(); let id = null;
    try {
      await M.addFiles([await foto('ft5.jpg', 3000, 2000)]); await M.flush();
      id = Object.keys(M.files).find(k => M.files[k].name === 'ft5.jpg');
      await M._in.diario.vaciar();   // como lo de antes de la 4.31: sin nota
      const n = await ftEncender(F); void n;
      const r = await M.nube.subirTodo();
      ok(r && !r.error && !r.cortado && r.subidos > 0 && F.valor('files', id) && F.valor('files', id).blob.ruta && F.valor('boards', M.board().key), 'subirTodo: ' + json(r));
      const r2 = await M.nube.subirTodo(); igual(r2.subidos, 0, 'repetirlo subió otra vez');
      let c = await M.nube.comprobar(); ok(c.verde && c.registros.aqui === c.registros.iguales && !('valor' in c), 'comprobar: ' + json(c));
      F.arch.delete(F.valor('files', id).blob.ruta);
      c = await M.nube.comprobar(); ok(!c.verde && c.archivos.faltan === 1, 'un archivo que falta no se ve: ' + json(c));
    } finally { await ftFin(id ? [id] : []); }
  });

  prueba('FT6', '«Entrar y traer tu Mesa» (D-259): en un navegador sin la nube y con proyecto, en la cabecera solo sin Mesa, nunca en el menú de copias (D-263: con la entrada de D-262 ya no hace falta) ni en «Vista cliente»; activar() no sube lo de aquí si arriba ya hay una Mesa; apartar «antes» saca un registro de la Mesa y lo guarda en «quedó sin subir»', async () => {
    await tablero([pub(1)]);
    const S0 = M._in.supa, sb = { usuario: () => ({ id: 'u', email: 'k@prueba.test' }), alCambiar: () => () => {}, rpc: async () => ({ ok: true, orden: 7, turno: 1, tuyo: false, libre: true, tiene: null, epoca: 'e', version_minima: '0.0' }) };
    try {
      M._in.supa = () => sb; M._in.NUBE.activa = false;
      M.nube._estado({ fase: 'apagada' });
      const b = q('.appbar .nubest');
      ok(b && b.hidden, 'con una Mesa con clientes sale en la cabecera (solo en un navegador sin Mesa): ' + (b && b.outerHTML.slice(0, 200)));
      const mc = mcAbrir(); ok(mc, 'sin el menú de copias');
      ok(!mc.querySelector('[data-nube="traer"]') && !/Entrar y traer/.test(mc.textContent), 'el menú de copias ofrece «Entrar y traer tu Mesa»'); mcCerrar(); await espera(20);
      const vc = q('.clientToggle'); if (vc && !vc.checked) vc.click(); await espera(60); ok(!q('.appbar .nubest:not([hidden])') || W.getComputedStyle(b).display === 'none', 'se ve en «Vista cliente»'); if (vc && vc.checked) vc.click(); await espera(30);
      const r = await M.nube.activar(); ok(r && r.error && /Entrar y traer/.test(r.error), 'activar() sobre una Mesa que ya está arriba: ' + json(r));
      await M._in.idbPut('ubicaciones', 'ub-ft6', { id: 'ub-ft6', nombre: 'De antes' });
      await M._in.nubeAlmacen.apartar([{ a: 'ubicaciones', k: 'ub-ft6', v: null, motivo: 'antes', quitar: true }]);
      ok(!(await M._in.idbGet('ubicaciones', 'ub-ft6')) && (await M._in.nubeAlmacen.sinSubir()).some(x => x.k === 'ub-ft6' && x.motivo === 'antes' && x.valor.nombre === 'De antes'), 'apartar «antes» no la sacó o la perdió');
    } finally { M._in.supa = S0; M.nube._estado({ fase: 'apagada' }); await nbLimpiar(['ub-ft6']); await M._in.diario.vaciar(); }
  });

  prueba('FT7', 'Lo que aún no ha llegado no rompe nada (D-259, revisiones): una miniatura del mes anterior (past:) por bajar no impide abrir el mes y llega por detrás; «Quedó sin subir» explica lo de antes y no lo sube todo de un clic; un PDF por bajar deja «Deshacer»', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(), mini = await ftJpeg(400, 500, '#4a6a3c'), sm = await ftHuella(mini);
    try {
      await ftEncender(F); F.arch.set(`files/${sm}.jpg`, mini);
      M._in.S.past = [{ id: 'pft7', name: 'Foto pasada', date: '2026-10-28T12:00:00.000+01:00', type: 'Foto' }]; M._in.changed(); await M.flush();
      const ref = { __blob: 'pendiente', sha256: sm, tam: mini.size, tipo: 'image/jpeg', ruta: `files/${sm}.jpg` };
      await M._in.nubeAlmacen.aplicar({ escribir: [{ a: 'files', k: 'past:pft7', valor: { thumb: ref, w: 400, h: 500 }, v: 1, o: 1 }], refs: [ref] });
      delete M.pastThumbs.pft7; let e = null;
      try { await M.open(M.board().key); } catch (x) { e = x; }
      ok(!e && M.board() && (M._in.S.past || []).some(p => p.id === 'pft7') && !M.pastThumbs.pft7, 'abrir el mes con una miniatura pasada por bajar falló: ' + json({ e: e && e.message, past: M._in.S.past }));
      await M.nube._traerResto(); await hasta(() => M.pastThumbs.pft7, 8000, 'que llegue la miniatura pasada');
      await M._in.nubeAlmacen.apartar([{ a: 'ubicaciones', k: 'ub-ft7a', v: null, motivo: 'antes' }, { a: 'ubicaciones', k: 'ub-ft7b', v: null, motivo: 'antes' }]);
      await M.nube._panel(); const d = q('.detail:not([hidden])[data-dlg="nube"]');
      ok(d && /antes de traer tu Mesa/.test(d.textContent), 'la lista no explica lo de antes: ' + (d && d.textContent.slice(0, 300)));
      const b = d.querySelector('[data-nube="encima-todo"]'); if (b) { b.click(); await espera(300); }
      ok((await M._in.nubeAlmacen.sinSubir()).filter(x => x.motivo === 'antes').length === 2, '«Subir todo encima» subió lo de antes de un clic');
      M._in.closeDetail();
      // un PDF que aún no ha llegado: quitarlo y «Deshacer» lo devuelve (su referencia)
      const cf = { id: 'cf-ft7', nombre: 'f.pdf', tam: 9, tipo: 'application/pdf', blob: { __blob: 'pendiente', sha256: 'cd'.repeat(32), tam: 9, tipo: 'application/pdf', ruta: 'cfacturas/x.pdf' } };
      await M._in.nubeAlmacen.aplicar({ escribir: [{ a: 'cfacturas', k: 'cf-ft7', valor: cf, v: 1, o: 1 }] });
      const g = await M._in.cob.pdfCopia('cf-ft7').catch(() => 'no hay');
      ok(g === 'no hay' || (g && g.blob && g.blob.__blob), '«Deshacer» de un PDF por bajar no guarda su referencia: ' + json(g));
    } finally { M._in.S.past = []; M._in.changed(); await M.flush(); await ftFin(['past:pft7']); await M._in.diario.sinDiario('cfacturas', 'readwrite', s => s.delete('cf-ft7')); await M._in.diario.vaciar(); }
  });

  prueba('FT8', 'El original de aquí antes que la copia (D-259, revisiones): una foto que llega con la huella de un original que este ordenador ya tiene (otra id) toma ese original sin bajar nada ni marcarla; soltar otra vez el original sobre una copia la sustituye y quita la marca', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(); let id = null;
    try {
      const n = await ftEncender(F);
      const f = await foto('ft8.jpg', 3200, 2000); await M.addFiles([f]); await M.flush();
      id = Object.keys(M.files).find(k => M.files[k].name === 'ft8.jpg');
      await hasta(async () => { await n.tic(); return !!F.valor('files', id); }, 40000, 'que suba');
      const v = F.valor('files', id), n0 = F.llamadas.length;
      await M._in.nubeAlmacen.aplicar({ escribir: [{ a: 'files', k: 'fft8b', valor: { ...v, de: CLIENTE }, v: 1, o: 99 }] });
      let pedidas = 0; const a0 = F.al.archivo; F.al.archivo = async (...x) => { pedidas++; return a0(...x); };
      const b = await M._in.getBlob('fft8b'), r = await M._in.idbGet('files', 'fft8b');
      F.al.archivo = a0;
      ok(b && b.size === f.size && !r.copia && pedidas === 0, 'bajó la copia teniendo aquí el original: ' + json({ size: b && b.size, copia: !!r.copia, pedidas }));
      void n0;
      // soltar el original sobre una copia de otra
      const orig = await foto('ft8c.jpg', 3200, 2000, '#6a3c4a');
      const { ref } = await ftBajada(F, 'fft8c', { w: 3200, h: 2000, nombre: 'ft8c.jpg', tam: orig.size, sha: await ftHuella(orig) });
      await M._in.loadThumbs(['fft8c']); M._in.S.tray.unshift('fft8c'); M._in.changed(); await M.flush();
      await M._in.getBlob('fft8c');
      const antes8 = json({ mf: M.files.fft8c, tray: M.board().tray.includes('fft8c'), carpeta: M._in.trayCarpeta, osize: orig.size, otype: orig.type, oname: orig.name });
      const got8 = await M.addFiles([orig]); await M.flush(); await espera(300);
      ok(JSON.parse(antes8).mf.copia, 'sin su copia antes de soltar el original: ' + antes8);
      const r3 = await M._in.idbGet('files', 'fft8c');
      ok(r3 && !r3.copia && r3.blob.size === ref.tam && M.files.fft8c && !M.files.fft8c.copia, 'el original soltado otra vez no sustituyó a la copia: ' + json({ copia: r3 && !!r3.copia, size: r3 && r3.blob.size, got8 }) + ' · ' + antes8);
    } finally { M._in.S.tray = M._in.S.tray.filter(x => x !== 'fft8c'); M._in.changed(); await M.flush(); await ftFin([id, 'fft8b', 'fft8c'].filter(Boolean)); }
  });

  prueba('FT9', 'La huella de lo que se quedó al traer (D-259, revisiones): se compara con la de arriba en ese mismo sitio; si no coincide, lo de aquí se aparta una vez y vuelve lo de arriba en ese sitio; si coincide, o si tiene cambios de aquí por subir, no se toca', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(), ids = ['fft9a', 'fft9b', 'fft9c'];
    try {
      await ftEncender(F);
      const bueno = await foto('ft9.jpg', 1200, 900), malo = new W.File([new Uint8Array(bueno.size)], 'ft9.jpg', { type: 'image/jpeg', lastModified: 1 }), hb = await ftHuella(bueno);
      const mini = await ftJpeg(300, 225), sm = await ftHuella(mini); F.arch.set(`files/${sm}.jpg`, mini); F.arch.set(`files/${hb}.jpg`, bueno);
      const ref = { __blob: 'pendiente', sha256: hb, tam: bueno.size, tipo: 'image/jpeg', nombre: 'ft9.jpg', fecha: 1, ruta: `files/${hb}.jpg` }, refM = { __blob: 'pendiente', sha256: sm, tam: mini.size, tipo: 'image/jpeg', ruta: `files/${sm}.jpg` };
      const arriba = { name: 'ft9.jpg', size: bueno.size, type: 'image/jpeg', w: 1200, h: 900, lastModified: 1, blob: ref, thumb: refM };
      for (const [k, i] of [['fft9a', 1], ['fft9b', 2], ['fft9c', 3]]) F.reg.set('files|' + k, { almacen: 'files', clave: k, valor: arriba, version: 1, orden: i, borrado: false, dispositivo: 'mac-chrome-0000aaaabbbbcccc', turno: 1 });
      const refsR = ids.map(k => ({ ...ref, a: 'files', k, donde: 'el valor.blob' }));
      await M._in.nubeAlmacen.aplicar({ escribir: ids.map((k, i) => ({ a: 'files', k, valor: { ...arriba, blob: k === 'fft9a' ? bueno : malo, thumb: mini }, v: 1, o: i + 1 })), refs: refsR });
      await M._in.idbPut('files', 'fft9c', { ...arriba, blob: malo, thumb: mini, de: CLIENTE });   // un cambio de aquí por subir
      const m = await M.nube._verificar();
      const [a, b, c] = await Promise.all(ids.map(k => M._in.idbGet('files', k)));
      const ss = await M._in.nubeAlmacen.sinSubir();
      ok(m === 1 && a.blob instanceof W.Blob && M._in.esRefNube(b.blob) && c.blob instanceof W.Blob && ss.filter(x => x.k === 'fft9b' && x.motivo === 'huella').length === 1 && !ss.some(x => x.k === 'fft9a' || x.k === 'fft9c'), 'la comprobación de huellas: ' + json({ m, a: a.blob instanceof W.Blob, b: M._in.esRefNube(b.blob), c: c.blob instanceof W.Blob, ss: ss.map(x => x.k + ':' + x.motivo) }));
      const png = await new Promise(r => { const v = D.createElement('canvas'); v.width = 3000; v.height = 2000; const x = v.getContext('2d'); x.fillStyle = 'rgba(200,40,40,0.4)'; x.fillRect(0, 0, 1500, 2000); v.toBlob(r, 'image/png'); });
      const cp = await M.nube._copia(png, 3000, 2000), bm = await W.createImageBitmap(cp.copia), cv = D.createElement('canvas'); cv.width = 4; cv.height = 4; const cx = cv.getContext('2d'); cx.drawImage(bm, 2500, 1000, 4, 4, 0, 0, 4, 4); const al = cx.getImageData(0, 0, 1, 1).data[3]; bm.close();
      ok(cp.w === 2560 && /webp|png/.test(cp.copia.type) && al === 0, 'la copia de un PNG con transparencia la perdió: ' + json({ t: cp.copia.type, w: cp.w, al }));
    } finally { await ftFin(ids); }
  });

  // ---------- fotos y logos rotos (D-369) ----------
  // Una dirección blob: ya soltada: Safari la enseña mientras está en su caché y después sale «?»; Chrome falla al momento.
  const frCarga = src => new Promise(r => { const n = new W.Image(); n.onload = () => r(n.naturalWidth); n.onerror = () => r(0); n.src = src; setTimeout(() => r(-1), 3000); });
  // una dirección de esa foto ya soltada y nunca cargada (Safari aún enseñaría la que estuvo en su caché), puesta donde la tenía
  const frMuerta = async (id, im) => { const d = W.URL.createObjectURL(new W.Blob([await M.thumbBlobs[id].arrayBuffer()], { type: 'image/jpeg' })); W.URL.revokeObjectURL(d); M._in.apuntarUrl(d, id, 'mini'); M.files[id].thumbUrl = d; im.setAttribute('src', d); return d; };

  prueba('FR1', 'El marcador de una foto soltada no vuelve muerto (D-369): la dirección del marcador gris de una foto que aún no ha llegado se suelta con ella y, la próxima vez que se pide, es otra que carga', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(), id = 'ffr1';
    try {
      await ftBajada(F, id);
      M._test.setSlot('r1', { photos: [id] }); await M.flush(); M._in.soltarArchivo(id);
      await M.open(M.board().key);
      const u1 = M.files[id] && M.files[id].thumbUrl; ok(u1 && M.files[id].pendiente, 'no es el marcador: ' + json(M.files[id]));
      M._in.soltarArchivo(id); await M.open(M.board().key);
      const u2 = M.files[id] && M.files[id].thumbUrl;
      ok(u2 && u2 !== u1, 'el marcador volvió con la dirección soltada');
      ok((await frCarga(u2)) > 0, 'el marcador nuevo no carga');
      const im = celda('r1') && celda('r1').querySelector('img'); ok(im && im.getAttribute('src') === u2, 'la casilla no enseña el marcador nuevo: ' + json({ src: im && im.getAttribute('src'), u1, u2, html: celda('r1') && celda('r1').innerHTML.slice(0, 200) }));
    } finally { M._test.setSlot('r1', { photos: [] }); await M.flush(); await ftFin([id]); }
  });

  prueba('FR2', 'Al bajar la foto se relee lo que la Mesa guarda de ella (D-369): su registro se reescribe, la miniatura sale del registro nuevo y la casilla la cambia en su sitio, sin redibujarse', async () => {
    await tablero([pub(1)]);
    const F = ftMundo(), id = 'ffr2';
    try {
      await ftEncender(F);
      await ftBajada(F, id);
      M._test.setSlot('r1', { photos: [id] }); await M.flush(); M._in.soltarArchivo(id); await M._in.diario.vaciar();
      await M.open(M.board().key);
      await hasta(() => M.thumbBlobs[id] && M.thumbBlobs[id].size > 100 && celda('r1').querySelector('img').getAttribute('src') === M.files[id].thumbUrl, 15000, 'que baje la miniatura');
      const img0 = celda('r1').querySelector('img'), s0 = img0.getAttribute('src'), tb0 = M.thumbBlobs[id];
      await M._in.getBlob(id);
      await hasta(() => M.files[id] && M.files[id].copia && !M.files[id].copia.falta, 10000, 'que baje la copia');
      ok(M.thumbBlobs[id] !== tb0, 'la miniatura sigue siendo la leída antes de reescribir el registro');
      await hasta(() => img0.getAttribute('src') === M.files[id].thumbUrl, 3000, 'que la casilla cambie a la miniatura releída');
      ok(img0.isConnected && celda('r1').querySelector('img') === img0, 'la casilla se volvió a dibujar entera');
      ok(img0.getAttribute('src') !== s0 && (await frCarga(img0.getAttribute('src'))) > 0, 'la miniatura releída no carga');
    } finally { M._test.setSlot('r1', { photos: [] }); await M.flush(); await ftFin([id]); }
  });

  prueba('FR3', 'Red de seguridad (D-369): una imagen cuya dirección ya no carga se rehace sola desde lo guardado, en su sitio y una vez; si la rehecha también falla, el marcador gris, sin bucle; MESA.fotosRotas() lo cuenta', async () => {
    await tablero([pub(1)]);
    M.fotosRotas(true);
    let errores = 0; const cuenta = e => { if (e.target && e.target.tagName === 'IMG') errores++; };
    D.addEventListener('error', cuenta, true);
    try {
      await M.addFiles([await foto('fr3.jpg')], 'r1'); await M.flush();
      const id = slot('r1').photos[0], im = celda('r1').querySelector('img'), s0 = im.getAttribute('src');
      ok(s0 === M.files[id].thumbUrl, 'la casilla no enseña su miniatura');
      const d0 = await frMuerta(id, im);
      await hasta(() => im.getAttribute('src') !== d0 && im.complete && im.naturalWidth > 4, 5000, 'que se rehaga la imagen');
      ok(celda('r1').querySelector('img') === im, 'se volvió a dibujar la casilla');
      igual(M.files[id].thumbUrl, im.getAttribute('src'), 'lo que guarda la Mesa sigue con la dirección muerta');
      const c1 = M.fotosRotas(); ok(c1.rotas === 1 && c1.rehechas === 1 && c1.grises === 0, 'la cuenta: ' + json(c1));
      // la guardada tampoco vale: la rehecha falla y queda el gris
      const r = await M._in.idbGet('files', id); await M._in.idbPut('files', id, { ...r, thumb: new W.Blob(['no es una imagen'], { type: 'image/jpeg' }) });
      errores = 0; await frMuerta(id, im);
      await hasta(() => im.complete && im.naturalWidth === 4, 5000, 'el marcador gris');
      await espera(800);
      ok(errores <= 2, 'la imagen entró en un bucle: ' + errores + ' errores');
      const c2 = M.fotosRotas(); ok(c2.rotas === 3 && c2.rehechas === 2 && c2.grises === 1 && c2.ultimas.map(x => x.que).join() === 'rehechas,rehechas,grises', 'la cuenta (la muerta, rehecha; la rehecha, muerta: gris): ' + json(c2));
      ok(/^data:/.test(im.getAttribute('src')) && /^data:/.test(M.files[id].thumbUrl), 'el gris es una dirección que alguien puede soltar, o lo que guarda la Mesa sigue con la muerta');
      const e0 = errores; M._in.render(); await espera(400); M._in.render(); await espera(400);
      igual([errores, M.fotosRotas().grises, im.getAttribute('src').slice(0, 5)], [e0, 1, 'data:'], 'al volver a dibujar, la dirección muerta volvió');
      await M._in.idbPut('files', id, r);
    } finally { D.removeEventListener('error', cuenta, true); M.fotosRotas(true); }
  });

  // ---------- WebKit: ratón de verdad y capturas (arnés wk2 de mesa-60, lote 2) ----------
  // En el WKWebView del arnés, window.webkit.messageHandlers.raton/foto mandan NSEvent de ratón y capturan la vista; en Chrome no existen.
  const WK = {}; let wkN = 0;
  const wkHay = () => !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.raton);
  const wkPide = (nombre, o) => new Promise(r => { const n = ++wkN; WK[n] = r; window.__wk = (k, v) => { const f = WK[k]; delete WK[k]; if (f) f(v); }; window.webkit.messageHandlers[nombre].postMessage({ ...o, n }); });
  const wkPunto = el => { const fr = $('mesa').getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: fr.left + 1 + r.left + r.width / 2, y: fr.top + 1 + r.top + r.height / 2 }; };
  async function wkArrastre(de, a, pasos = 12) {   // del centro de un elemento de la Mesa al de otro, con el botón pulsado, como una mano
    const p0 = wkPunto(de), p1 = wkPunto(a);
    await wkPide('raton', { t: 'move', ...p0 }); await espera(40);
    await wkPide('raton', { t: 'down', ...p0 }); await espera(60);
    for (let i = 1; i <= pasos; i++) { await wkPide('raton', { t: 'drag', x: p0.x + (p1.x - p0.x) * i / pasos, y: p0.y + (p1.y - p0.y) * i / pasos }); await espera(30); }
    await wkPide('raton', { t: 'up', ...p1 }); await espera(300);
  }

  // ---------- Safari: lo que se queda seleccionado al arrastrar (Mesa 6.0, lote 2, D-456) ----------
  // Safari solo entiende -webkit-user-select: una casilla con «user-select:none» sin prefijo se puede seleccionar, y un arrastre de
  // casilla a casilla dejaba seleccionadas las de en medio (velo sobre la foto y un rectángulo del tamaño de su etiqueta).
  prueba('YB1', 'Cada «user-select» de la Mesa lleva su «-webkit-user-select» en la misma regla (D-456): Safari solo lee el prefijado', async () => {
    const html = await (await W.fetch('index.html?yb1=' + Date.now(), { cache: 'no-store' })).text();
    const srcs = [...new Set([...html.matchAll(/<script[^>]*\ssrc="([^"?]+)/g)].map(m => m[1]))].filter(s => /\.js$/.test(s));
    ok(srcs.includes('mesa.js') && srcs.length > 10, 'no se leyeron los módulos de index.html: ' + srcs.join(', '));
    const sin = [];
    for (const s of srcs) {
      const t = await (await W.fetch(s + '?yb1=' + Date.now(), { cache: 'no-store' })).text(), re = /user-select\s*:\s*([a-z]+)/g; let m;
      while ((m = re.exec(t))) {
        if (t[m.index - 1] === '-') continue;
        const a = t.lastIndexOf('{', m.index), b = t.indexOf('}', m.index), blk = t.slice(a, b);
        if (!new RegExp('-webkit-user-select\\s*:\\s*' + m[1]).test(blk)) sin.push(s + ': ' + t.slice(t.lastIndexOf('}', a) + 1, a).trim().slice(-60) + ' {user-select:' + m[1] + '}');
      }
    }
    igual(sin, [], 'reglas que Safari no lee');
  });

  prueba('YB2', 'Arrastrar una casilla sobre otra no deja nada seleccionado (D-456): lo que el navegador seleccionó mientras se arrastraba se quita al soltar y al cancelar', async () => {
    await tablero([pub(1), pub(2), pub(3), pub(4), pub(5)]);
    for (let n = 1; n <= 4; n++) await poner('r' + n, [await foto('yb2-' + n + '.jpg', 1200, 1500, ['#4a7a9c', '#7a4a3c', '#3c7a4a', '#7a7a3c'][n - 1])]);
    await M.flush(); M._in.render(); await espera(300);
    const f1 = slot('r1').photos[0], f4 = slot('r4').photos[0];
    const pe = (t, el, x, y, bt) => el.dispatchEvent(new W.PointerEvent(t, { clientX: x, clientY: y, button: 0, buttons: bt, pointerType: 'mouse', pointerId: 1, isPrimary: true, bubbles: true, cancelable: true }));
    const centro = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const selecciona = () => { const a = celda('r3').querySelector('.lab b'), b = celda('r2').querySelector('.lab b'); D.getSelection().setBaseAndExtent(a.firstChild, 0, b.firstChild, 3); ok(!D.getSelection().isCollapsed, 'no se pudo seleccionar a mano'); };
    const nada = que => { const s = D.getSelection(); ok(!s || !s.rangeCount || s.isCollapsed, que + ': queda seleccionado «' + String(s).slice(0, 80) + '»'); };
    // de r1 a r4, como hace Safari: lo de en medio se selecciona mientras se arrastra
    let [x, y] = centro(celda('r1')); const [x4, y4] = centro(celda('r4'));
    pe('pointerdown', celda('r1'), x, y, 1); pe('pointermove', celda('r1'), x + 20, y + 20, 1);
    ok(q('.pdghost'), 'no empezó el arrastre');
    selecciona(); pe('pointermove', celda('r4'), x4, y4, 1); pe('pointerup', celda('r4'), x4, y4, 0); await espera(60);
    igual([slot('r1').photos[0], slot('r4').photos[0]], [f4, f1], 'no se intercambiaron');
    nada('al soltar');
    // y si se cancela a medias (su soltar se perdió)
    [x, y] = centro(celda('r2'));
    pe('pointerdown', celda('r2'), x, y, 1); pe('pointermove', celda('r2'), x + 20, y + 20, 1);
    selecciona(); pe('pointermove', celda('r3'), x + 40, y + 40, 0); await espera(60);
    ok(!q('.pdghost'), 'el arrastre no se canceló'); nada('al cancelar');
    // de la bandeja a una casilla: lo que se seleccionó de la bandeja mientras se llevaba la foto
    const [f] = await M.addFiles([await foto('yb2-b.jpg', 1200, 1500, '#9c4a7a')]); await espera(200);
    const ti = q(`.tray .titem[data-file="${f}"]`); ok(ti, 'la foto no está en la bandeja');
    [x, y] = centro(ti); const [x5, y5] = centro(celda('r5'));
    pe('pointerdown', ti, x, y, 1); pe('pointermove', ti, x - 20, y + 10, 1); ok(q('.pdghost'), 'no empezó el arrastre desde la bandeja');
    { const h = q('.tray .trayhead'); D.getSelection().selectAllChildren(h); ok(!D.getSelection().isCollapsed, 'no se pudo seleccionar la cabecera'); }
    pe('pointermove', celda('r5'), x5, y5, 1); pe('pointerup', celda('r5'), x5, y5, 0); await espera(60);
    igual(slot('r5').photos, [f], 'la foto no llegó a la casilla vacía');
    nada('de la bandeja a una casilla');
    // soltada sobre el calendario y sobre la barra, fuera de toda casilla
    for (const [que, dest] of [['sobre el calendario', q('.side > .cal')], ['fuera, sobre la barra', q('.bar')]]) {
      ok(dest, 'no está ' + que);
      [x, y] = centro(celda('r1')); const [xd, yd] = centro(dest);
      pe('pointerdown', celda('r1'), x, y, 1); pe('pointermove', celda('r1'), x + 20, y + 20, 1); ok(q('.pdghost'), 'no empezó el arrastre ' + que);
      selecciona(); pe('pointermove', dest, xd, yd, 1); pe('pointerup', dest, xd, yd, 0); await espera(60);
      ok(!q('.pdghost'), 'el arrastre siguió ' + que); nada('soltada ' + que);
    }
    // y con Esc a medias
    [x, y] = centro(celda('r2'));
    pe('pointerdown', celda('r2'), x, y, 1); pe('pointermove', celda('r2'), x + 20, y + 20, 1); selecciona();
    D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await espera(40);
    ok(!q('.pdghost'), 'Esc no canceló el arrastre'); nada('con Esc');
    pe('pointerup', D.body, x + 20, y + 20, 0); await espera(40);
  });

  prueba('YB3', 'En WebKit, con el ratón de verdad (arnés wk2): pulsar en una casilla y arrastrar sobre las demás no selecciona nada (D-456); en Chrome no hace nada. Ojo: ahí WebKit no ve el botón pulsado y el arrastre de la Mesa no empieza: lo de soltar en la bandeja, el calendario o fuera, y desde la bandeja, va en YB2', async () => {
    if (!wkHay()) return;
    await tablero([pub(1), pub(2), pub(3), pub(4), pub(5), pub(6)]);
    for (let n = 1; n <= 6; n++) await poner('r' + n, [await foto('yb3-' + n + '.jpg', 1200, 1500, ['#4a7a9c', '#7a4a3c', '#3c7a4a', '#7a7a3c', '#5a3c7a', '#3c6a7a'][n - 1])]);
    await M.addFiles([await foto('yb3-b.jpg', 1200, 1500, '#9c4a7a')]);
    await M.flush(); M._in.render(); await espera(500);
    document.scrollingElement.scrollTop = 0; $('mesa').scrollIntoView({ block: 'start' }); await espera(200);
    const cap = new URLSearchParams(location.search).get('cap');
    const nada = que => { const s = D.getSelection(); ok(!s || !s.rangeCount || s.isCollapsed, que + ': queda seleccionado «' + String(s).replace(/\s+/g, ' ').slice(0, 80) + '»'); };
    await wkArrastre(celda('r1'), celda('r5'));
    if (cap) await wkPide('foto', { archivo: cap + '/yb3-casillas.png' });
    nada('de casilla a casilla');
    await wkArrastre(celda('r6'), celda('r2')); nada('de casilla a casilla, al revés');
    await wkArrastre(celda('r4'), celda('r3'), 4); nada('a la de al lado');
  });

  // ---------- Safari: fotos en gris (Mesa 6.0, lote 2, D-457) ----------
  // una foto que «llega» otra vez: su registro reescrito (como lo hace la nube al bajarla) y fotoLlego con lo releído
  const ybLlega = async id => { const r = await M._in.idbGet('files', id); await M._in.idbPut('files', id, { ...r }); M._in.fotoLlego(id, await M._in.idbGet('files', id)); };
  const ybCarga = async src => !!src && (await frCarga(src)) > 4;

  prueba('YB4', 'Una foto que llega con su ventana abierta (D-457): la foto grande de la ventana cambia en su sitio a la nueva, sin quedarse con una dirección soltada', async () => {
    await tablero([pub(1)]);
    M.fotosRotas(true);
    try {
      await poner('r1', [await foto('yb4.jpg')]); await M.flush();
      const id = slot('r1').photos[0];
      M._in.openDetail('r1', 0);
      const big = await hasta(() => { const i = q('.detail .stage img.big'); return i && M.bigUrls[id] && i.getAttribute('src') === M.bigUrls[id] && i.complete && i.naturalWidth > 4 && i; }, 5000, 'la foto grande de la ventana');
      const u0 = big.getAttribute('src');
      await ybLlega(id); await espera(300);   // los mismos bytes, releídos: otra vez la misma foto, nada que rehacer
      igual(q('.detail .stage img.big').getAttribute('src'), u0, 'con los mismos bytes se rehízo la foto grande');
      { const r = await M._in.idbGet('files', id); await M._in.idbPut('files', id, { ...r, blob: await foto('yb4-original.jpg', 1600, 2000) }); M._in.fotoLlego(id, await M._in.idbGet('files', id)); }   // llega su original
      await espera(2600);   // las de antes se sueltan a los 2 s
      const u1 = q('.detail .stage img.big') && q('.detail .stage img.big').getAttribute('src');
      ok(u1 && u1 !== u0, 'la ventana sigue con la dirección de antes: ' + json({ u0, u1 }));
      ok(await ybCarga(u1), 'la foto grande de la ventana no carga');
      const r = M.fotosRotas(); igual([r.rotas, r.grises], [0, 0], 'una dirección soltada llegó a una imagen (la rehízo la red): ' + json(r));
    } finally { if (M._in.closeDetail) M._in.closeDetail(); M.fotosRotas(true); }
  });

  prueba('YB5', 'Dos llegadas de la misma foto seguidas (D-457): cada imagen acaba con la dirección de la última, nunca con la intermedia, que también se suelta', async () => {
    await tablero([pub(1)]);
    M.fotosRotas(true);
    try {
      await poner('r1', [await foto('yb5.jpg')]); await M.flush(); M._in.render(); await espera(200);
      const id = slot('r1').photos[0], im = celda('r1').querySelector('img');
      await hasta(() => im.complete && im.naturalWidth > 4, 3000, 'la casilla con su foto');
      const r1 = await M._in.idbGet('files', id); await M._in.idbPut('files', id, { ...r1 }); const a = await M._in.idbGet('files', id);
      await M._in.idbPut('files', id, { ...a }); const b = await M._in.idbGet('files', id);
      M._in.fotoLlego(id, a); M._in.fotoLlego(id, b);   // en el mismo fotograma (la miniatura y la foto, o el envío y la ventana)
      await espera(2600);
      const s = celda('r1').querySelector('img').getAttribute('src');
      igual(s, M.files[id].thumbUrl, 'la casilla no enseña la dirección de ahora');
      ok(await ybCarga(s), 'la casilla no carga');
      const r = M.fotosRotas(); igual([r.rotas, r.grises], [0, 0], 'una dirección soltada llegó a una imagen: ' + json(r));
    } finally { M.fotosRotas(true); }
  });

  prueba('YB6', 'El gris solo cuando de verdad no hay foto (D-457): una foto que la red dejó en gris porque su miniatura no se pudo leer vuelve sola en cuanto se puede leer (al abrir el tablero o al llegar), sin bucle', async () => {
    await tablero([pub(1)]);
    M.fotosRotas(true);
    try {
      await poner('r1', [await foto('yb6.jpg')]); await M.flush(); M._in.render(); await espera(200);
      const id = slot('r1').photos[0], im = celda('r1').querySelector('img');
      const r = await M._in.idbGet('files', id);
      await M._in.idbPut('files', id, { ...r, thumb: new W.Blob(['no es una imagen'], { type: 'image/jpeg' }) });
      await frMuerta(id, im);
      await hasta(() => /^data:/.test(im.getAttribute('src') || ''), 5000, 'el marcador gris');
      await M._in.idbPut('files', id, r);   // ya se puede leer
      await M.open(M.board().key); M._in.render(); await espera(300);
      ok(/^data:/.test(celda('r1').querySelector('img').getAttribute('src') || ''), 'se volvió a leer antes de 30 s');
      M._test.reloj(RELOJ_PRUEBAS + 31000);   // 31 s después
      await M.open(M.board().key); M._in.render(); await espera(500);
      const s = celda('r1').querySelector('img').getAttribute('src');
      ok(!/^data:/.test(s || '') && await ybCarga(s), 'sigue en gris aunque su miniatura ya se lee: ' + String(s).slice(0, 40));
      // en gris y llega su foto (la nube reescribe su registro): la imagen cambia en su sitio, sin redibujar
      { const im1 = celda('r1').querySelector('img'); await M._in.idbPut('files', id, { ...r, thumb: new W.Blob(['no'], { type: 'image/jpeg' }) }); await frMuerta(id, im1);
        await hasta(() => /^data:/.test(im1.getAttribute('src') || ''), 5000, 'el gris');
        await M._in.idbPut('files', id, r); M._in.fotoLlego(id, await M._in.idbGet('files', id));
        await hasta(() => !/^data:/.test(im1.getAttribute('src') || ''), 2000, 'que la imagen en gris cambie al llegar su foto');
        ok(celda('r1').querySelector('img') === im1 && await ybCarga(im1.getAttribute('src')), 'no cambió en su sitio o no carga'); }
      // y si sigue sin poder leerse, el gris, sin bucle
      await M._in.idbPut('files', id, { ...r, thumb: new W.Blob(['no'], { type: 'image/jpeg' }) });
      const im2 = celda('r1').querySelector('img'); await frMuerta(id, im2);
      await hasta(() => /^data:/.test(im2.getAttribute('src') || ''), 5000, 'el marcador gris otra vez');
      M._test.reloj(RELOJ_PRUEBAS + 62000);
      const g0 = M.fotosRotas().grises; for (let k = 0; k < 3; k++) { await M.open(M.board().key); M._in.render(); await espera(400); }
      ok(M.fotosRotas().grises - g0 <= 1, 'un bucle de grises: ' + json(M.fotosRotas()));
      ok(/^data:/.test(celda('r1').querySelector('img').getAttribute('src') || ''), 'sin foto que leer, no sale el gris');
      // en gris y sin registro: sigue en gris y en su publicación (no «falta»), y no se vuelve a leer antes de 30 s
      await M._in.idbDel('files', id); M._test.reloj(RELOJ_PRUEBAS + 93000);
      const n0 = M.fotosRotas().rotas; for (let k = 0; k < 3; k++) { await M.open(M.board().key); M._in.render(); await espera(300); }
      igual(slot('r1').photos, [id], 'la foto en gris sin registro salió de su publicación');
      ok(/^data:/.test(celda('r1').querySelector('img').getAttribute('src') || '') && M.fotosRotas().rotas === n0, 'el gris sin registro cambió o se leyó otra vez: ' + json(M.fotosRotas()));
    } finally { M._test.reloj(RELOJ_PRUEBAS); M.fotosRotas(true); }
  });

  prueba('YB7', 'MESA.fotosRotas() dice qué casilla está en gris y qué gris es (D-457): el de la red de seguridad, con su porqué, o el de una foto que aún no ha llegado de la nube', async () => {
    await tablero([pub(1), pub(2)]);
    M.fotosRotas(true);
    const F = ftMundo(), pid = 'fyb7';
    try {
      await poner('r1', [await foto('yb7.jpg')]); await M.flush(); M._in.render(); await espera(200);
      { const sin = D.createElement('img'); celda('r1').append(sin); igual(M.fotosRotas().ahora, [], 'nada en gris y «ahora» no está vacío'); sin.remove(); }
      const id = slot('r1').photos[0], im = celda('r1').querySelector('img'), r = await M._in.idbGet('files', id);
      await M._in.idbPut('files', id, { ...r, thumb: new W.Blob(['no es una imagen'], { type: 'image/jpeg' }) });
      await frMuerta(id, im);
      await hasta(() => /^data:/.test(im.getAttribute('src') || ''), 5000, 'el gris de la red');
      const u = M.fotosRotas().ultimas.slice(-1)[0];
      igual([u.que, u.foto, u.donde, u.por], ['grises', id, 'casilla Foto 1.1 · ' + MES, 'la rehecha tampoco cargó'], 'lo apuntado del gris');
      igual(M.fotosRotas().ahora, [{ donde: 'casilla Foto 1.1 · ' + MES, foto: id, gris: 'red' }], 'lo que está en gris ahora');
      // con la nube encendida, una foto en gris sin registro es «aún no ha llegado» (D-256), no el gris de la red
      { const a0 = M._in.NUBE.activa; M._in.NUBE.activa = true; await M._in.idbDel('files', id); M._test.reloj(RELOJ_PRUEBAS + 31000);
        try { await M.open(M.board().key); M._in.render(); await espera(300);
          ok(M.fotosRotas().ahora.some(x => x.foto === id && x.gris === 'sin llegar'), 'con la nube, sin registro: ' + json(M.fotosRotas().ahora)); }
        finally { M._in.NUBE.activa = a0; M._test.reloj(RELOJ_PRUEBAS); } }
      await M._in.idbPut('files', id, r); M._in.soltarArchivo(id); await M.open(M.board().key);
      // una foto que aún no ha llegado (D-256): el otro gris
      await ftBajada(F, pid);
      M._test.setSlot('r2', { photos: [pid] }); await M.flush(); M._in.soltarArchivo(pid);
      await M.open(M.board().key); M._in.render(); await espera(300);
      ok(M.fotosRotas().ahora.some(x => x.foto === pid && x.gris === 'sin llegar' && x.donde === 'casilla Foto 1.2 · ' + MES), 'la que no ha llegado: ' + json(M.fotosRotas().ahora));
    } finally { M._test.setSlot('r2', { photos: [] }); await M.flush(); await ftFin([pid]); M.fotosRotas(true); }
  });

  prueba('YB8', 'Una foto que aún no ha llegado y se enseña en el mes abierto se pide otra vez (D-457): si su miniatura no bajó la primera vez, ponerla en una casilla, cambiarla por otra y volver a ella la trae, sin recargar', async () => {
    await tablero([pub(1), pub(2)]);
    M.fotosRotas(true);
    const F = ftMundo(), pid = 'fyb8';
    try {
      await ftEncender(F);
      const { refM } = await ftBajada(F, pid);
      const mini = F.arch.get(refM.ruta); F.arch.delete(refM.ruta);   // la primera vez no está arriba (otro ordenador aún la sube)
      M._test.setSlot('r1', { photos: [pid] }); await M.flush(); M._in.soltarArchivo(pid); await M._in.diario.vaciar();
      await M.open(M.board().key); M._in.render(); await espera(600);
      ok(M.files[pid] && M.files[pid].pendiente, 'no es el marcador: ' + json(M.files[pid]));
      let pide = 0; const arch0 = F.al.archivo; F.al.archivo = async (b, ruta) => { if (ruta === refM.ruta) pide++; return arch0(b, ruta); };
      for (let k = 0; k < 3; k++) { M._test.setSlot('r1', { photos: [] }); M._in.render(); M._test.setSlot('r1', { photos: [pid] }); M._in.render(); await espera(150); }
      ok(pide <= 1, 'redibujar pide la miniatura cada vez: ' + pide);
      F.arch.set(refM.ruta, mini);   // ya está arriba
      M._test.reloj(RELOJ_PRUEBAS - 60000);   // un reloj que se fue hacia atrás no alarga la espera
      await poner('r2', [await foto('yb8.jpg')]); const otra = slot('r2').photos[0];
      M._test.place('r1', otra); await M.flush(); M._in.render(); await espera(300);   // la cambia por otra…
      M._test.place('r1', pid); await M.flush(); M._in.render();                       // …y vuelve a ella
      await hasta(() => { const im = celda('r1') && celda('r1').querySelector('img'); return im && im.complete && im.naturalWidth > 4; }, 6000, 'que la casilla enseñe su miniatura sin recargar');
    } finally { M._test.reloj(RELOJ_PRUEBAS); M._test.setSlot('r1', { photos: [] }); await M.flush(); await ftFin([pid]); M.fotosRotas(true); }
  });

  prueba('CS1', 'La CSP de la Mesa (D-252): un <meta> lo primero del <head>, script-src \'self\' sin \'unsafe-inline\' ni \'unsafe-eval\'; ni un <script> en línea ni un manejador on…= en index.html; tema, arranque y vigilante en archivos, sin async y en su orden; un módulo que no llega sigue siendo «fallo»', async () => {
    const html = await (await W.fetch('index.html?cs=' + Date.now(), { cache: 'no-store' })).text(), sin = html.replace(/<!--[\s\S]*?-->/g, '');
    const head = sin.slice(sin.indexOf('<head>') + 6, sin.indexOf('</head>')).trim();
    ok(/^<meta http-equiv="Content-Security-Policy" content="[^"]+">/.test(head), 'la CSP no es lo primero del <head>: ' + head.slice(0, 80));
    const csp = (/http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(sin) || [])[1] || '';
    const d = Object.fromEntries(csp.split(';').map(x => x.trim().split(/\s+/)).filter(x => x[0]).map(([k, ...v]) => [k, v]));
    igual(d['script-src'], ["'self'"], 'script-src');
    ok(!/unsafe-eval|unsafe-hashes|strict-dynamic|'nonce-|'sha256-/.test(csp), 'la CSP abre algo más para los scripts: ' + csp);
    igual(d['default-src'], ["'none'"], 'default-src');
    for (const k of ['object-src', 'base-uri', 'form-action']) igual(d[k], ["'none'"], k);
    igual(d['style-src'], ["'self'", "'unsafe-inline'"], 'style-src (los style= de las plantillas: límite conocido)');
    igual(d['font-src'], ["'self'"], 'font-src');
    ok(['\'self\'', 'https://*.supabase.co'].every(x => (d['connect-src'] || []).includes(x)), 'connect-src sin la Mesa o sin el servidor: ' + d['connect-src']);
    ok(['\'self\'', 'blob:', 'data:', 'https://*.supabase.co'].every(x => (d['img-src'] || []).includes(x)), 'img-src: ' + d['img-src']);
    ok(!(d['connect-src'] || []).concat(d['img-src'] || []).some(x => x === '*' || x === 'https:' || x === 'http:'), 'la CSP deja ir a cualquier sitio');
    ok(!/<script(?![^>]*\ssrc=)[^>]*>/i.test(sin), 'index.html tiene un <script> en línea');
    ok(!/<[a-z][^>]*\son[a-z]+\s*=/i.test(sin), 'index.html tiene un manejador on…=');
    const srcs = [...sin.matchAll(/<script([^>]*)\ssrc="([^"?]+)/g)].map(m => ({ s: m[2], async: /\sasync\b/.test(m[1]) }));
    const i = n => srcs.findIndex(x => x.s === n);
    // el vigilante, nada más empezar: oye también si no llega supa.js o nube.js (D-252)
    ok(i('tema.js') >= 0 && i('tema.js') < i('vigia.js') && i('vigia.js') < i('mesa.js') && i('mesa.js') < i('portal/supa.js') && i('portal/supa.js') < i('entrada.js') && i('entrada.js') < i('nube.js') && i('nube.js') < i('arranque.js') && i('arranque.js') < i('kits/motor.js'), 'el orden de tema, vigilante, mesa, supa, nube y arranque: ' + srcs.map(x => x.s).join(', '));
    ok(['tema.js', 'vigia.js', 'mesa.js', 'portal/supa.js', 'entrada.js', 'nube.js', 'arranque.js'].every(n => srcs[i(n)] && !srcs[i(n)].async), 'tema, vigilante, mesa, supa, entrada, nube o arranque con async');   // entrada.js (D-262): decide dónde vive la sesión antes que la nube
    ok(/tema\.js/.test(head) && /vigia\.js/.test(head), 'tema.js o vigia.js fuera del <head> (el oscuro sin destello)');
    ok(D.querySelector('meta[http-equiv="Content-Security-Policy"]'), 'la Mesa de la batería sin su CSP');
    // un módulo que no llega: su <script> da error y el vigilante lo marca «fallo» (antes, su onerror=)
    const C = W.MESA_CARGA, antes = C.revisar, s = D.createElement('script');
    s.src = 'tests/no-existe/revisar.js?cs=' + Date.now();
    try {
      D.head.append(s);
      await hasta(() => C.revisar === 'fallo', 4000, 'que un módulo que no llega quede en «fallo»');
    } finally { s.remove(); C.revisar = antes; }
  });

  prueba('EN1', 'La entrada (D-262) sin proyecto no hace nada: en una copia de este Mac (127.0.0.1) sin `mesa-web-proyecto` la Mesa abre como siempre, sin capa ni almacén de sesión, y abrir() contesta enseguida', async () => {
    const E = M.entrada;
    ok(E && E.version === '1.7', 'falta MESA.entrada');   // al día a propósito, 1.7: los pesos del estilo C (D-740). 1.6: el código del alta en Safari (D-456). 1.5: la sesión cerrada en el servidor y «No lo reconozco» (D-298). 1.4: «pide otro dentro de 3 minutos» (D-280). 1.3: un cliente no sigue en la Mesa (D-274)
    igual(E.modo, 'sin_proyecto', 'modo');
    ok(!D.getElementById('mesa-entrada'), 'hay capa de entrada en una Mesa sin proyecto');
    ok(!M._in.almacenSesion, 'almacén de sesión sin proyecto');
    const t0 = performance.now(); igual(await E.abrir(), 'sin_proyecto', 'abrir()'); ok(performance.now() - t0 < 50, 'abrir() tarda sin proyecto');
    E.cargaDurante(); await espera(500); ok(!D.getElementById('mesa-entrada'), 'la pantalla de carga sale sin proyecto'); E.cargaFin();
  });

  prueba('EN2', 'La sesión guardada cifrada (D-262): con la contraseña se abre y sin ella no; nunca en claro; renovar la vuelve a cifrar con la llave de la pestaña; una pestaña nueva no la abre sin contraseña; «la sesión ya no vale» la borra', async () => {
    const N = W.EntradaNucleo, mapa = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m }; };
    const ls = mapa(), ss = mapa(), ss2 = mapa(), PW = 'una-contraseña-de-veinte-o-más';
    const ses = n => ({ access_token: 'x.' + btoa(JSON.stringify({ aal: 'aal2', amr: [{ method: 'totp', timestamp: Math.floor(Date.now() / 1000) }] })).replace(/=+$/, '') + '.y', refresh_token: 'refresco-' + n, expires_at: 9e9, user: { id: 'u1', email: 'k@ejemplo.test' } });
    const A = N.almacenCifrado({ ref: 'prueba', ls, ss });
    await A.nueva(PW, ses(1));
    const b = A.guardada();
    ok(b && b.correo === 'k@ejemplo.test' && b.it === 1000000 && b.dato && b.vence > Date.now() + 29 * 864e5, 'la guardada sin correo, vueltas, dato o fecha del código: ' + JSON.stringify(b && { ...b, dato: !!b.dato }));
    ok(!ls._m.get(A.CLAVES.BLOB).includes('refresco') && !ls._m.get(A.CLAVES.BLOB).includes('access_token'), 'la sesión guardada va en claro');
    ok(A.abierta() && A.leer().refresh_token === 'refresco-1', 'la pestaña que entró no la tiene abierta');
    A.guardar(ses(2)); await A.esperar();
    const B = N.almacenCifrado({ ref: 'prueba', ls, ss: ss2 });   // otra pestaña: la misma guardada, otra sessionStorage
    ok(!B.abierta() && B.leer() === null, 'una pestaña nueva la tiene abierta sin contraseña');
    let mal = false; try { await B.desbloquear('no-es-esta-contraseña-de-veinte'); } catch (e) { mal = true; }
    ok(mal && !B.abierta(), 'una contraseña que no es la abre');
    const s2 = await B.desbloquear(PW);
    igual(s2.refresh_token, 'refresco-2', 'la renovada (cifrada con la llave de la pestaña que renovó)');
    ss._m.set(A.CLAVES.SES, JSON.stringify(ses(1)));   // la primera pestaña se quedó atrás: al recargar manda la guardada
    ok(await A.sincronizar() && A.leer().refresh_token === 'refresco-2', 'recargar no toma la guardada');
    // revisión: recargar pone al día también la instancia de Supa (si no, renovaría con un refresh token viejo)
    let oido = null; A.oir(x => { oido = x; });
    ss._m.set(A.CLAVES.SES, JSON.stringify(ses(1))); await A.sincronizar();
    igual(oido && oido.refresh_token, 'refresco-2', 'recargar no avisa a la instancia de Supa');
    // revisión: otra entrada en este navegador (otra sal): la pestaña vieja ni la borra ni la usa
    const ss3 = mapa(), C = N.almacenCifrado({ ref: 'prueba', ls, ss: ss3 });
    await C.nueva('otra-contraseña-de-veinte-o-más', ses(3));
    A.guardar(null);
    ok(ls._m.has(A.CLAVES.BLOB) && C.abierta(), 'una pestaña vieja borra la guardada de una entrada más nueva');
    ss._m.set(A.CLAVES.LLAVE, ss2._m.get(A.CLAVES.LLAVE)); ss._m.set(A.CLAVES.SES, JSON.stringify(ses(2)));   // la vieja, «abierta» con la sal de antes
    ok(!(await A.sincronizar()) && !A.abierta(), 'una pestaña con la sal de antes sigue abierta al recargar');
    C.guardar(null);
    ok(!ls._m.has(A.CLAVES.BLOB) && !C.abierta(), '«la sesión ya no vale» no borra la guardada ni la de la pestaña');
  });

  prueba('EN3', 'Cuándo pide el código la entrada (D-262): sin aal2, sin código o a los 29 días del último (un día antes que el servidor, para que no caduque con la Mesa abierta)', async () => {
    const N = W.EntradaNucleo, ahora = Date.parse('2026-11-20T10:00:00Z'), hace = d => ({ aal: 'aal2', totp: Math.floor((ahora - d * 864e5) / 1000) });
    ok(N.pideCodigo(null, ahora) && N.pideCodigo({ aal: 'aal1', totp: null }, ahora) && N.pideCodigo({ aal: 'aal2', totp: null }, ahora), 'sin sesión, aal1 o sin código no lo pide');
    ok(!N.pideCodigo(hace(0), ahora) && !N.pideCodigo(hace(28.9), ahora), 'lo pide antes de los 29 días');
    ok(N.pideCodigo(hace(29), ahora) && N.pideCodigo(hace(31), ahora), 'no lo pide a los 29 o 31 días');
    igual(N.venceCodigo(hace(1)), ahora - 864e5 + 30 * 864e5, 'vence a los 30 días del código');
    const n = N.nivelDe('x.' + btoa(JSON.stringify({ aal: 'aal2', amr: [{ method: 'password', timestamp: 5 }, { method: 'totp', timestamp: 9 }] })).replace(/=+$/, '') + '.y');
    ok(n && n.aal === 'aal2' && n.totp === 9, 'nivelDe no lee aal y la hora del código: ' + JSON.stringify(n));
  });

  prueba('EN4', 'Las pantallas de la entrada (D-262): cada campo con su etiqueta y su autocompletado (correo, contraseña, contraseña nueva, código de un solo uso), «¿Olvidaste tu contraseña?» al lado de la contraseña, el dato debajo del título (nunca encima), el QR como imagen', async () => {
    const E = M.entrada, P = { entrar: { correo: 'k@ejemplo.test', vence: Date.parse('2026-12-19T12:00:00Z') }, nuevo: {}, correo: { correo: 'k@ejemplo.test' }, pedirCorreo: { titulo: '¿Olvidaste tu contraseña?' }, codigo: {}, contrasena: { titulo: 'Crea tu contraseña', dato: 'Paso 1 de 2' }, qr: { qr: '<svg xmlns="http://www.w3.org/2000/svg"/>', clave: 'ABCDEFGHIJKLMNOP' }, mensaje: { titulo: 'x', texto: 'y' } };
    try {
      for (const [n, o] of Object.entries(P)) {
        const c = E._test.pantalla(n, o);
        ok(c && c.id === 'mesa-entrada' && c.querySelector('h1'), n + ': sin capa o sin título');
        for (const i of c.querySelectorAll('input:not([hidden])')) ok(i.id ? c.querySelector(`label[for="${i.id}"]`) : i.getAttribute('aria-label'), `${n}: un campo sin etiqueta`);
        const h = c.querySelector('h1'), dato = c.querySelector('.dato');
        if (dato) ok(h.compareDocumentPosition(dato) & Node.DOCUMENT_POSITION_FOLLOWING, n + ': el dato encima del título (antetítulo)');
        ok(![...c.querySelectorAll('*')].some(x => x !== h && (x.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING) && W.getComputedStyle(x).textTransform === 'uppercase'), n + ': algo en mayúsculas encima del título');
      }
      let c = E._test.pantalla('entrar', P.entrar);
      ok(c.querySelector('input[type=password][autocomplete="current-password"]') && c.querySelector('[autocomplete="username"]'), 'entrar: sin autocompletado de usuario y contraseña');
      ok(c.querySelector('.lrow [data-accion="olvido"]') && /Olvidaste/.test(c.querySelector('.lrow').textContent), 'entrar: sin «¿Olvidaste tu contraseña?» junto a «Contraseña»');
      ok(/19 de diciembre/.test(c.textContent), 'entrar: no dice cuándo pedirá el código');
      c = E._test.pantalla('nuevo', {}); ok(c.querySelector('[data-accion="olvido"]') && c.querySelector('[data-accion="primera"]'), 'nuevo: sin «¿Olvidaste?» o sin la primera vez por correo');
      c = E._test.pantalla('contrasena', P.contrasena); ok(c.querySelectorAll('input[type=password][autocomplete="new-password"]').length === 2, 'contrasena: sin autocompletado de contraseña nueva');
      c = E._test.pantalla('codigo', {}); ok(c.querySelector('input[autocomplete="one-time-code"][inputmode="numeric"]'), 'codigo: sin código de un solo uso');
      c = E._test.pantalla('qr', P.qr); ok(/^data:image\/svg\+xml/.test(c.querySelector('.qr img').getAttribute('src')) && /ABCD EFGH IJKL MNOP/.test(c.querySelector('.clave code').textContent), 'qr: sin la imagen o sin la clave en grupos de 4');
    } finally { E._test.quitar(); }
  });

  prueba('EN6', 'Una cuenta de cliente no sigue en la Mesa (D-274): tras el código del correo («primera vez» u «¿Olvidaste tu contraseña?»), el servidor dice que no es la dueña y la entrada cierra su sesión y dice que su calendario está en clientes.uribevisuals.studio, sin crear contraseña ni código de app en su cuenta', async () => {
    const E = M.entrada, D = W.document;
    for (const por of ['primera', 'olvido']) {
      const hizo = [];
      const c = new Proxy({}, { get: (_, k) => k === 'then' ? undefined : (...a) => {
        hizo.push(k);
        if (k === 'rpc') return Promise.resolve(a[0] === 'mesa_yo' ? { ok: true, dueno: false } : null);
        if (k === 'factores') return Promise.resolve([]);
        if (k === '_sesionEntera') return null;
        return Promise.resolve({});
      } });
      try {
        const fin = E._test.porCorreo('cliente@ejemplo.test', por, c);
        await hasta(() => E.paso === 'correo' && D.getElementById('e-cc'), 4000, 'la pantalla del código');
        const i = D.getElementById('e-cc'); i.value = '123456'; i.form.requestSubmit();
        await hasta(() => E.paso !== 'correo', 4000, 'que deje la pantalla del código');
        ok(E.paso === 'mensaje', por + ': tras el código sigue a «' + E.paso + '» en vez de parar');
        const capa = D.getElementById('mesa-entrada');
        ok(capa && /no es la de la Mesa/.test(capa.querySelector('h1').textContent) && /clientes\.uribevisuals\.studio/.test(capa.textContent), por + ': no dice dónde está su calendario');
        if (E.paso === 'mensaje') { capa.querySelector('form').requestSubmit(); ok(await fin === 'otra', por + ': no vuelve como «otra cuenta»'); }
        ok(hizo.join() === 'pedirCodigo,verificarCodigo,rpc,salir', por + ': hizo ' + hizo.join() + ' (solo el código, preguntar al servidor y cerrar la sesión)');
      } finally { E._test.quitar(); }
    }
  });

  prueba('EN5', 'La pantalla de carga (D-262, la B): el monograma se llena con lo que baja y dice «Bajando tu Mesa · N de M»; sin movimiento con «Reducir movimiento»; al terminar se va', async () => {
    const E = M.entrada;
    try {
      const c = E._test.pantalla('carga'); E.carga = true;
      ok(c.classList.contains('carga') && c.querySelector('.mono svg') && /Uribe Visuals/.test(c.textContent) && c.querySelector('[role=status]'), 'sin monograma, marca o estado');
      E.avance(640, 1609);
      igual(c.querySelector('.avance').textContent, 'Bajando tu Mesa · 640 de ' + (1609).toLocaleString('es-ES'), 'el avance (las cifras como el resto de la Mesa)');
      ok(/^inset\(60\.2%( 0(px)?){1,3}\)$/.test(c.querySelector('.ll').style.clipPath), 'el cuadrado no se llena con lo bajado: ' + c.querySelector('.ll').style.clipPath);
      E.avance(12000, 11609); igual(c.querySelector('.avance').textContent, 'Bajando tu Mesa · 12.000 de 12.000', 'más de los que había (lápidas): nunca «N de M» con N > M');
      const css = (D.getElementById('mesa-entrada-css') || {}).textContent || '';
      ok(/@media \(prefers-reduced-motion:reduce\)\{#mesa-entrada,#mesa-entrada \.mono \.ll\{transition:none\}\}/.test(css), 'sin la regla de «Reducir movimiento»');
      E.cargaFin(); await espera(400);
      ok(!D.getElementById('mesa-entrada'), 'la pantalla de carga no se va');
    } finally { E._test.quitar(); E.carga = false; }
  });

  // ---------- Lote E de la 4.42 (Mesa 4.49): aparatos (D-298) y «Visto» en el servidor (D-299) ----------
  const apServidor = (o = {}) => {   // un servidor de la Mesa de mentira para el núcleo de la nube (M.nube._con)
    const ll = [], sv = { ll, viejo: !!o.viejo, aparato: o.aparato || null, rechazo: o.rechazo || null, rpc: async (fn, a) => {
      ll.push([fn, a]);
      const base = { ok: true, epoca: 'e-ap', hora: new Date().toISOString(), version_minima: '0.0' };
      if (sv.rechazo && sv.rechazo.fn === fn) return { ok: false, error: sv.rechazo.error, epoca: 'e-ap' };
      if (sv.viejo && (fn === 'mesa_visto' || fn === 'mesa_aparato' || (fn === 'mesa_actividad' && a.vistos !== undefined))) throw Object.assign(new Error('función desconocida'), { status: 404, codigo: 'PGRST202' });
      if (fn === 'mesa_actividad') return { ...base, filas: [], hasta: a.desde, mas: false, ...(a.vistos !== undefined ? { vistos: [], vistos_hasta: a.vistos, vistos_mas: false } : {}) };
      if (fn === 'mesa_visto') return { ...base, vistos_hasta: 1 };
      if (fn === 'mesa_aparato') return sv.aparato ? sv.aparato(a) : { ...base, vistos_hasta: 2, ...(a.es_mio ? {} : { sesiones: 2 }) };
      if (fn === 'mesa_turno_ver') return { ...base, turno: 1, tuyo: false, libre: true, tiene: null, pide: null, orden: 0 };
      return { ok: false, error: { codigo: 'forma', http: 400 } };
    } };
    return sv;
  };
  const apAvisos = () => {
    const ah = M._in.ahora(), iso = ms => new Date(ms).toISOString();
    return [{ id: 9301, hora: iso(ah - 90e3), tipo: 'dispositivo_nuevo', dispositivo: 'mac-safari-5e0d9c2b7a314f68', detalle: { turno: 4, antes: null } },
      { id: 9302, hora: iso(ah - 864e5), tipo: 'dispositivo_nuevo', dispositivo: 'iphone-inicio-0b1c2d3e4f5a6b7c', detalle: { turno: 5, antes: null } },
      { id: 9303, hora: iso(ah - 3 * 864e5), tipo: 'dispositivo_nuevo', dispositivo: 'win-chrome-aa11bb22cc33dd44', detalle: { turno: 6, antes: null } },
      { id: 9304, hora: iso(ah - 3600e3), tipo: 'ajeno', dispositivo: null, detalle: { funcion: 'mesa_bajar' } }];
  };
  const apPagina = async () => { M._in.NUBE.activa = true; await M.nube._releerAvisos(); await M.personal.abrir(); await espera(200); return ppNube(); };

  prueba('AP1', 'El aviso de aparato nuevo dice cuál es («Safari · Mac · hoy a las 10:12», el nombre sale de su id) y lleva «Es mío» y «No lo reconozco» en lugar de «Visto»; los demás avisos siguen con «Visto»; con un servidor de antes (sin «Es mío»), «Visto» como hasta hoy (D-298)', async () => {
    await tablero([pub(1)]);
    const A = M._in.nubeAlmacen, av = apAvisos(), L = M._in.localTime;
    try {
      await A.ponerAvisos(av); M.nube._con(apServidor());
      const g = await apPagina(), t = g ? g.textContent : '';
      ok(g && g.querySelectorAll('.nubeav').length === 4, 'los cuatro avisos: ' + (g ? g.querySelectorAll('.nubeav').length : 0));
      const fila = id => g.querySelector(`.nubeav[data-av="${id}"]`), txt = id => (fila(id) || {}).textContent || '';
      ok(txt(9301).includes('La Mesa se abrió en un aparato nuevo') && txt(9301).includes('Safari · Mac · hoy a las ' + L(av[0].hora)), 'el de hoy: ' + txt(9301));
      ok(txt(9302).includes('Pantalla de inicio · iPhone · ayer a las ' + L(av[1].hora)), 'el de ayer (un iPhone): ' + txt(9302));
      ok(new RegExp('Chrome · Windows · el \\d{1,2} [a-z]{3,4} a las ' + L(av[2].hora)).test(txt(9303)), 'el de otro día: ' + txt(9303));
      for (const id of [9301, 9302, 9303]) {
        const f = fila(id);
        ok(f.querySelector('[data-nube="mio"]') && f.querySelector('[data-nube="ajeno"]') && !f.querySelector('[data-nube="visto"]'), id + ': sin «Es mío» y «No lo reconozco», o con «Visto»');
        igual([...f.querySelectorAll('button')].map(b => b.textContent.trim()), ['Es mío', 'No lo reconozco'], id + ': los botones');
        ok(f.querySelector('[data-nube="ajeno"]').getAttribute('aria-label').includes('Safari · Mac') || id !== 9301, 'el botón no dice de qué aparato');
      }
      ok(fila(9304).querySelector('[data-nube="visto"]') && !fila(9304).querySelector('[data-nube="mio"]'), 'el aviso que no es de un aparato perdió su «Visto»');
      M.personal.cerrar();
      const yo = (await M.nube.estado()).dispositivo;
      await A.ponerAvisos([{ id: 9305, hora: new Date(M._in.ahora() - 60e3).toISOString(), tipo: 'dispositivo_nuevo', dispositivo: yo, detalle: { turno: 7, antes: null } },
        { id: 9306, hora: new Date(M._in.ahora() - 30e3).toISOString(), tipo: 'dispositivo_nuevo', dispositivo: 'mac-chrome-77aa66bb55cc44dd', detalle: { turno: 8, antes: null, vuelve: true } }]);
      const g3 = await apPagina(), f5 = g3.querySelector('.nubeav[data-av="9305"]'), f6 = g3.querySelector('.nubeav[data-av="9306"]');
      ok(f5 && !f5.querySelector('[data-nube="mio"], [data-nube="ajeno"]') && /Confírmalo desde otro aparato/.test(f5.textContent) && / · este /.test(f5.textContent), 'el aviso de este mismo aparato lleva «Es mío» o «No lo reconozco» (un aparato no se confirma a sí mismo): ' + (f5 && f5.textContent));
      const oc = f5 && f5.querySelector('[data-nube="visto"]');
      ok(oc && oc.textContent.trim() === 'Ocultar aquí', 'el aviso de este mismo aparato no se puede quitar aquí («Ocultar aquí»)');
      oc.click(); await hasta(() => !q('.nubeav[data-av="9305"]'), 3000, 'que «Ocultar aquí» lo quite');
      ok(f6 && /Volvió un aparato que no reconociste/.test(f6.textContent) && f6.querySelector('[data-nube="mio"]'), 'un aparato que no reconociste y vuelve: ' + (f6 && f6.textContent));
      M.personal.cerrar(); await A.quitarAviso(9306);
      ok(!/\(5e0d\)|5e0d9c/.test(txt(9301)) && /5e0d/.test(fila(9301).title), 'el trozo del id se ve (va en el título, para distinguir dos iguales)');
      M.personal.cerrar();
      const n = M.nube._con(apServidor({ viejo: true })); await n.leerActividad();
      ok(n.conVistos() === false, 'el núcleo no sabe que el servidor es de antes');
      const g2 = await apPagina();
      ok(g2 && g2.querySelector('.nubeav[data-av="9301"] [data-nube="visto"]') && !g2.querySelector('[data-nube="mio"]'), 'con un servidor de antes, sin «Visto» en el de aparato nuevo');
    } finally { await nbLimpiar(); if (M.personal) M.personal.cerrar(); }
  });

  prueba('AP2', '«Es mío» se guarda en el servidor (mesa_aparato con ese aparato) y el aviso se va; si no se puede, se queda y lo dice; «Visto» de los demás también va al servidor (mesa_visto) (D-298, D-299)', async () => {
    await tablero([pub(1)]);
    const A = M._in.nubeAlmacen;
    try {
      await A.ponerAvisos(apAvisos()); const sv = apServidor(); M.nube._con(sv);
      let g = await apPagina();
      g.querySelector('.nubeav[data-av="9301"] [data-nube="mio"]').click();
      await hasta(() => !q('.nubeav[data-av="9301"]'), 3000, 'que «Es mío» quite el aviso');
      const ap = sv.ll.find(([fn]) => fn === 'mesa_aparato');
      ok(ap && ap[1].aparato === 'mac-safari-5e0d9c2b7a314f68' && ap[1].es_mio === true && /^[a-z]+-[a-z]+-[0-9a-f]+$/.test(ap[1].dispositivo), 'la llamada: ' + json(ap));
      ok(toastCon(/todos tus aparatos/), 'sin aviso de que vale en todos');
      ok(!(await A.avisos()).some(x => x.id === 9301) && (await A.avisos()).some(x => x.id === 9302), 'lo guardado aquí');
      q('.nubeav[data-av="9304"] [data-nube="visto"]').click();
      await hasta(() => sv.ll.some(([fn]) => fn === 'mesa_visto'), 3000, 'que «Visto» llame al servidor');
      igual(sv.ll.find(([fn]) => fn === 'mesa_visto')[1].avisos, [9304], 'los vistos enviados');
      sv.aparato = () => ({ ok: false, error: { codigo: 'forma', http: 404, mensaje: 'ese aparato nunca abrió la Mesa' } });
      g = q('.pp-grupo[data-cat="nube"]'); const b = g.querySelector('.nubeav[data-av="9302"] [data-nube="mio"]'); b.click();
      await hasta(() => toastCon(/No se pudo/), 3000, 'el aviso del fallo');
      ok(q('.nubeav[data-av="9302"]') && (await A.avisos()).some(x => x.id === 9302), 'tras un fallo, el aviso se fue');
      ok(!q('.nubeav[data-av="9302"] [data-nube="mio"]').disabled, 'tras un fallo, el botón sigue apagado');
    } finally { await nbLimpiar(); if (M.personal) M.personal.cerrar(); }
  });

  prueba('AP3', '«No lo reconozco» pregunta antes («¿No lo reconoces?», Cancelar · Cerrar todas las sesiones); Cancelar no hace nada; aceptar cierra todas las sesiones en el servidor (mesa_aparato) y lleva a entrar otra vez, apuntando que al volver proponga cambiar la contraseña (D-298)', async () => {
    await tablero([pub(1)]);
    const A = M._in.nubeAlmacen, E = M.entrada, sc0 = E.sesionCerrada, llam = [];
    try {
      W.localStorage.removeItem('mesa-cambiar-clave');
      E.sesionCerrada = o => { llam.push(o || {}); };
      await A.ponerAvisos(apAvisos()); const sv = apServidor(); M.nube._con(sv);
      const g = await apPagina();
      g.querySelector('.nubeav[data-av="9303"] [data-nube="ajeno"]').click();
      await hasta(() => q('.detail[data-dlg="nubeajeno"]'), 3000, 'la pregunta');
      let d = q('.detail[data-dlg="nubeajeno"]');
      ok(/¿No lo reconoces\?/.test(d.querySelector('h3').textContent) && /Chrome · Windows/.test(d.textContent) && /todos tus aparatos/.test(d.textContent) && /contraseña/.test(d.textContent), 'la pregunta: ' + d.textContent.slice(0, 300));
      igual([...d.querySelectorAll('.row button')].map(b => b.textContent.trim()), ['Cancelar', 'Cerrar todas las sesiones'], 'los botones');
      ok(W.getComputedStyle(d.querySelector('[data-nube="ajeno-si"]')).backgroundColor !== W.getComputedStyle(d.querySelector('.row .btn2')).backgroundColor, 'el botón de cerrar no se distingue');
      d.querySelector('.row .btn2').click(); await espera(150);
      ok(!q('.detail[data-dlg="nubeajeno"]') && !sv.ll.some(([fn]) => fn === 'mesa_aparato') && !llam.length, 'Cancelar hizo algo');
      q('.nubeav[data-av="9303"] [data-nube="ajeno"]').click();
      await hasta(() => q('.detail[data-dlg="nubeajeno"]'), 3000, 'la pregunta otra vez');
      q('.detail[data-dlg="nubeajeno"] [data-nube="ajeno-si"]').click();
      await hasta(() => llam.length === 1, 3000, 'que lleve a entrar otra vez');
      const ap = sv.ll.find(([fn]) => fn === 'mesa_aparato');
      ok(ap && ap[1].aparato === 'win-chrome-aa11bb22cc33dd44' && ap[1].es_mio === false, 'la llamada: ' + json(ap));
      ok(llam[0].propia === true, 'entrar otra vez sin decir que lo pidió él: ' + json(llam[0]));
      igual(M._in.lsGet('mesa-cambiar-clave'), '1', 'no apunta que proponga cambiar la contraseña');
      W.localStorage.removeItem('mesa-cambiar-clave'); llam.length = 0; M._in.closeDetail && M._in.closeDetail();
      sv.aparato = () => ({ ok: false, error: { codigo: 'forma', http: 404, mensaje: 'ese aparato nunca abrió la Mesa' } });
      q('.nubeav[data-av="9302"] [data-nube="ajeno"]').click();
      await hasta(() => q('.detail[data-dlg="nubeajeno"]'), 3000, 'la pregunta (fallo)');
      q('.detail[data-dlg="nubeajeno"] [data-nube="ajeno-si"]').click();
      await hasta(() => { const p = q('.detail[data-dlg="nubeajeno"] .ferr'); return p && !p.hidden && p.textContent; }, 3000, 'el fallo en la pregunta');
      ok(!llam.length && !M._in.lsGet('mesa-cambiar-clave'), 'tras un fallo, salió de la sesión o apuntó la contraseña');
      M._in.closeDetail && M._in.closeDetail();
      sv.aparato = () => { throw Object.assign(new Error('sin conexión'), { status: 0, codigo: 'red' }); };
      q('.nubeav[data-av="9302"] [data-nube="ajeno"]').click();
      await hasta(() => q('.detail[data-dlg="nubeajeno"]'), 3000, 'la pregunta (sin conexión)');
      q('.detail[data-dlg="nubeajeno"] [data-nube="ajeno-si"]').click();
      await hasta(() => { const p = q('.detail[data-dlg="nubeajeno"] .ferr'); return p && !p.hidden && p.textContent; }, 3000, 'el aviso sin conexión');
      ok(/no se sabe si se cerraron/.test(q('.detail[data-dlg="nubeajeno"] .ferr').textContent) && M._in.lsGet('mesa-cambiar-clave') === '1', 'sin respuesta dice «no se ha cerrado nada» o no apunta la contraseña: ' + q('.detail[data-dlg="nubeajeno"] .ferr').textContent);
    } finally { E.sesionCerrada = sc0; W.localStorage.removeItem('mesa-cambiar-clave'); if (M._in.closeDetail) M._in.closeDetail(); await nbLimpiar(); if (M.personal) M.personal.cerrar(); }
  });

  prueba('AP4', 'Una sesión cerrada en el servidor (rechazo «sesion») lleva a entrar otra vez, una sola vez: la nube se queda «sin sesión» sin apartar nada y la entrada borra la sesión guardada, dice «Tu sesión se cerró» y recarga; al recargar, entrar con el correo puesto y el aviso (D-298)', async () => {
    await tablero([pub(1)]);
    const E = M.entrada, sc0 = E.sesionCerrada, llam = [];
    try {
      E.sesionCerrada = o => { llam.push(o || {}); };
      const sv = apServidor({ rechazo: { fn: 'mesa_turno_ver', error: { codigo: 'sesion', http: 401, mensaje: 'la sesión se cerró' } } });
      const n = M.nube._con(sv); const r = await n.abrir();
      igual(r.modo, 'sin_sesion', 'abrir con la sesión cerrada'); igual(llam.length, 1, 'avisos a la entrada');
      igual((await M._in.nubeAlmacen.sinSubir()).length, 0, 'apartó algo');
      // la entrada: borrar la guardada, decirlo y recargar (con su cliente y su almacén de mentira)
      const hizo = [], c = { salir: async a => { hizo.push('salir:' + a); }, usuario: () => ({ email: 'k@ejemplo.test' }) };
      const Al = { guardada: () => ({ correo: 'k@ejemplo.test' }), olvidar: () => hizo.push('olvidar') };
      let rec = 0; const fin = E._test.cerrar({}, { c, A: Al, recargar: () => { rec++; } });
      await hasta(() => E.paso === 'mensaje' && D.getElementById('mesa-entrada'), 3000, 'la pantalla');
      const capa = D.getElementById('mesa-entrada');
      ok(/Tu sesión se cerró/.test(capa.querySelector('h1').textContent) && /a salvo/.test(capa.textContent), 'la pantalla: ' + capa.textContent.slice(0, 200));
      capa.querySelector('form').requestSubmit(); await fin;
      igual(hizo, ['salir:local', 'olvidar'], 'lo que hizo'); igual(rec, 1, 'recargas');
      const av = E._test.tomarAviso();
      ok(av && av.correo === 'k@ejemplo.test' && /Tu sesión se cerró: entra otra vez/.test(av.aviso), 'el aviso para entrar: ' + json(av));
      ok(!E._test.tomarAviso(), 'el aviso se queda para la siguiente vez');
      hizo.length = 0; rec = 0; E._test.quitar();   // la recarga se la llevaría
      E._test.pantalla('carga'); E.carga = true;   // al abrir, con el monograma en pantalla (revisión del lote E)
      const fin2 = E._test.cerrar({}, { c, A: Al, recargar: () => { rec++; } });
      await hasta(() => E.paso === 'mensaje', 3000, 'el mensaje sobre la carga');
      E.cargaFin(); await espera(400);
      const cp = D.getElementById('mesa-entrada');
      ok(cp && /Tu sesión se cerró/.test(cp.textContent), 'al acabar la carga se llevó «Tu sesión se cerró»');
      if (cp) { cp.querySelector('form').requestSubmit(); await fin2; }
      igual(rec, 1, 'tras la carga, recargas'); hizo.length = 0; rec = 0; E._test.quitar(); E._test.tomarAviso();
      await E._test.cerrar({ propia: true }, { c, A: Al, recargar: () => { rec++; } });
      ok(rec === 1 && hizo.join() === 'salir:local,olvidar' && !D.getElementById('mesa-entrada'), 'la propia («No lo reconozco») pregunta otra vez o no recarga');
      ok(/Cerraste todas las sesiones/.test((E._test.tomarAviso() || {}).aviso || ''), 'la propia no dice que las cerró él');
      const p = E._test.pantalla('nuevo', { aviso: 'Cerraste todas las sesiones: entra otra vez', correo: 'k@ejemplo.test' });
      ok(/Cerraste todas las sesiones/.test(p.textContent) && p.querySelector('#e-co').value === 'k@ejemplo.test', 'entrar no dice el aviso ni pone el correo');
    } finally { E.sesionCerrada = sc0; E._test.quitar(); E._test.tomarAviso(); await nbLimpiar(); }
  });

  prueba('AP5', 'Tras «No lo reconozco», al volver a entrar propone cambiar la contraseña una vez: «Ahora no» lo deja; con una nueva, la cambia en el servidor y vuelve a guardar la sesión cifrada con ella; sin la marca, nada (D-298)', async () => {
    const E = M.entrada;
    try {
      const hizo = [], c = { usuario: () => ({ email: 'k@ejemplo.test' }), ponerContrasena: async pw => { hizo.push('poner:' + pw.length); return true; } };
      const Al = { leer: () => ({ user: { email: 'k@ejemplo.test' } }), nueva: async (pw, s) => { hizo.push('nueva:' + pw.length + ':' + !!s); }, esperar: async () => {} };
      W.localStorage.removeItem('mesa-cambiar-clave');
      igual(await E._test.proponerClave({ c, A: Al }), 'nada', 'sin la marca');
      M._in.lsSet('mesa-cambiar-clave', '1');
      let fin = E._test.proponerClave({ c, A: Al });
      await hasta(() => E.paso === 'contrasena' && D.getElementById('e-n1'), 3000, 'la pantalla');
      let capa = D.getElementById('mesa-entrada');
      ok(/Cambia tu contraseña/.test(capa.querySelector('h1').textContent) && capa.querySelector('[data-accion="ahora-no"]'), 'la pantalla: ' + capa.textContent.slice(0, 200));
      capa.querySelector('[data-accion="ahora-no"]').click();
      igual(await fin, 'ahora-no', '«Ahora no»'); ok(!M._in.lsGet('mesa-cambiar-clave') && !hizo.length, '«Ahora no» cambió algo o dejó la marca');
      M._in.lsSet('mesa-cambiar-clave', '1');
      fin = E._test.proponerClave({ c, A: Al });
      await hasta(() => E.paso === 'contrasena' && D.getElementById('e-n1'), 3000, 'la pantalla otra vez');
      const pw = 'una-contraseña-nueva-de-más-de-veinte';
      D.getElementById('e-n1').value = pw; D.getElementById('e-n2').value = pw; D.getElementById('e-n1').form.requestSubmit();
      igual(await fin, 'cambiada', 'con una nueva');
      igual(hizo, ['poner:' + pw.length, 'nueva:' + pw.length + ':true'], 'lo que hizo'); ok(!M._in.lsGet('mesa-cambiar-clave'), 'la marca sigue');
    } finally { W.localStorage.removeItem('mesa-cambiar-clave'); E._test.quitar(); }
  });

  prueba('CS2', 'Nada escrito por un cliente ejecuta código en la Mesa (D-252): un <img src=x onerror=…> en un caption, una Nota, el nombre de un cliente y un comentario del cliente bajado del servidor no corre; y uno que se colara en el HTML lo para la CSP y lo dice', async () => {
    await tablero([pub(1), pub(2)]);
    W.__csxss = 0;
    const X = n => `<img src=x onerror="window.__csxss=${n}">`, nombre0 = (await M.clients()).find(c => c.id === CLIENTE).name;
    try {
      M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: 'uno ' + X(1) }, { tone: 'b', text: 'dos' }, { tone: 'c', text: 'tres' }] }]);
      M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 }, memo: 'nota ' + X(2) });
      await M.updateClient(CLIENTE, { name: 'Ana ' + X(3) }); await M._in.loadClients(); M._in.render();
      M._in.openDetail('r1'); await espera(150); M._in.closeDetail();
      if (M.personal) { await M.personal.abrir(); await espera(150); M.personal.cerrar(); }
      await conWeb(async sv => {
        wbSesion();
        const r0 = await M.web.enviar(); ok(r0.ok, 'no se envió: ' + json(r0));
        const p1 = sv.db.publicaciones.find(x => x.caption && x.caption.startsWith('uno'));
        sv.db.comentarios.push({ id: 'cs1', cliente_id: CLIENTE, pid: p1.pid, version: p1.version, diapositiva: null, texto: 'hola ' + X(4), autor_nombre: 'Ana ' + X(5), de_kevin: false, hora: new Date(Date.now() + 1000).toISOString(), resuelto: null });
        await M.web.leer(); M._in.openDetail('r1'); await espera(200); M._in.closeDetail();
      });
      await espera(200);
      igual(W.__csxss, 0, 'un texto escrito por un cliente ejecutó código');
      // si algún día un texto se colara en el HTML sin escapar, la CSP no deja correr su manejador, y lo dice
      W.MESA_CSP = [];
      const caja = D.createElement('div'); caja.innerHTML = X(9); D.body.append(caja);
      await hasta(() => (W.MESA_CSP || []).length, 3000, 'el aviso de la CSP').catch(() => null);
      await espera(100); caja.remove();
      igual(W.__csxss, 0, 'un manejador en línea colado en el HTML corrió: la CSP no lo paró');
      ok((W.MESA_CSP || []).some(v => /^script-src/.test(v.d)), 'la CSP no dijo lo que bloqueó: ' + json(W.MESA_CSP));
    } finally {
      W.MESA_CSP = [];
      await M.updateClient(CLIENTE, { name: nombre0 }); await M._in.loadClients(); M._in.render();
    }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
