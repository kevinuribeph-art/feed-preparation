'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- carpetas de la bandeja (D-069 a D-073) ----------
  const hist = () => M.board().carpetas.find(c => c.id === 'historias');
  const carp = id => M.board().carpetas.find(c => c.id === id);
  const raiz = (todas = true) => M._in.bandejaVista({ carpeta: null, todas }).map(x => x.f);
  const enCarpeta = (id, todas = true) => M._in.bandejaVista({ carpeta: id, todas }).map(x => x.f);
  const aCarpeta = (id, files) => M.addFiles(files, null, { carpeta: id });
  const medida = async () => { const r = await M.informeArchivos(); return { claves: r.claves, bytes: r.bytes }; };

  prueba('C1', '«Historias» existe para todo cliente, nuevo o de antes, es fija y la base de datos va en la 5 (D-069, D-060)', async () => {
    await tablero([pub(1)]);
    igual(M.carpetas(), [{ id: 'historias', name: 'Historias', parent: null, fija: true, fotos: 0 }], 'las carpetas de un cliente nuevo');
    await M.flush();
    const rec = await M._in.idbGet('bandejas', CLIENTE);
    igual(rec.carpetas.map(c => c.id), ['historias'], 'guardada en su registro');
    // un cliente de antes: su registro sin carpetas
    await M._in.idbPut('bandejas', CLIENTE, { client: CLIENTE, tray: rec.tray, at: rec.at });
    await M.open(`${CLIENTE}-${MES}`);
    igual(M.carpetas().map(c => c.id), ['historias'], 'las carpetas de un cliente de antes');
    const err = await M.borrarCarpeta('historias');
    ok(err && err.error, 'se pudo borrar «Historias»');
    await M.pedirBorrarCarpeta('historias');
    ok(!dialogo() || !q('[data-act="carpeta-borrar"]'), 'avisa como si se pudiera borrar');
    const v = await new Promise((res, rej) => { const r = W.indexedDB.open('mesa-feed'); r.onsuccess = () => { const n = r.result.version; r.result.close(); res(n); }; r.onerror = () => rej(r.error); });
    igual(v >= 5, true, 'versión de IndexedDB');   // 5 por las carpetas; 6 desde la 3.66 (D-082)
  });

  prueba('C2', 'Ninguna escritura de «bandejas» pierde las carpetas: guardar, juntar, borrar mes, importar y la copia de una recarga; board().tray lleva las sin usar y la raíz no (D-069)', async () => {
    const clave = `${CLIENTE}-${MES}`;
    await tablero([pub(1)]);
    const c = M.crearCarpeta('Sesión').id, s2 = M.crearCarpeta('Sub', c).id;
    igual(M.crearCarpeta('Sesión').id, c, 'dos hermanas con el mismo nombre');
    const [a] = await aCarpeta(s2, [await foto('c2-a.jpg')]);
    const [b] = await M.addFiles([await foto('c2-b.jpg')]);
    ok(M.board().tray.includes(a), 'board().tray no lleva la foto de la carpeta');
    igual(raiz(), [b], 'la raíz');
    igual(enCarpeta(s2), [a], 'la carpeta');
    igual(M._in.bandejaVista().map(x => x.f), [b], 'lo que enseña la bandeja abierta en la raíz');
    const mira = async que => { igual(((await M._in.idbGet('bandejas', CLIENTE)).carpetas || []).map(x => [x.id, x.files.length]).sort(), [['historias', 0], [c, 0], [s2, 1]].sort(), que); };
    await M.flush(); await mira('guardar');
    ok(!('carpetas' in (await M._in.idbGet('boards', clave))), 'el tablero guarda las carpetas');
    // juntar: un tablero de antes de la 3.44 con su bandeja
    const viejo = await M._in.idbGet('boards', clave); viejo.tray = [b]; await M._in.idbPut('boards', clave, viejo);
    await M.open(clave); await M.flush(); await mira('juntar');
    igual(carp(s2).files, [a], 'tras reabrir');
    // borrar otro mes y el último: se quedan (D-072)
    await M.init({ client: CLIENTE, month: '2026-12', slots: [pub(9, 'Foto', 9, '2026-12')], past: [], force: true });
    igual(carp(s2).files, [a], 'en el otro mes');
    await M.flush();
    await M.purge(clave); await mira('borrar un mes con otro abierto');
    await M.purge(`${CLIENTE}-2026-12`); await mira('borrar el último mes, abierto');
    ok(await M._test.fileRec(a), 'el último mes se llevó la foto de la carpeta');
    // importar
    await M.init({ client: CLIENTE, month: MES, slots: [pub(1)], past: [], force: true });
    igual(carp(s2).files, [a], 'el mes nuevo trae la bandeja');
    await M.flush();
    const blob = await M.exportAll({ returnBlob: true });
    const r = await M.importData(blob, { confirm: false });
    ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(clave); await M.flush(); await mira('importar');
    // la copia que deja una recarga: si es más nueva manda
    const b0 = await M._in.idbGet('boards', clave), futuro = new Date(Date.now() + 60000).toISOString();
    W.localStorage.setItem('mesa-pending', json({ key: clave, v: 5, board: { ...b0, savedAt: futuro, tray: [a, b], carpetas: [{ id: 'historias', name: 'Historias', parent: null, files: [b], fija: true }, { id: c, name: 'Sesión', parent: null, files: [] }, { id: s2, name: 'Sub', parent: c, files: [a] }] } }));
    await M.open(clave);
    igual(hist().files, [b], 'la copia de una recarga');
  });

  prueba('C3', 'Una foto en dos carpetas es un solo archivo: sobrevive a borrar una, con los mismos bytes, y se va al quitarla de la otra (D-069, D-071)', async () => {
    const clave = `${CLIENTE}-${MES}`;
    await tablero([pub(1)]);
    const c = M.crearCarpeta('Origen').id, antes = await medida();
    const [a] = await aCarpeta(c, [await foto('c3-a.jpg', 1400, 1000)]);
    const con = await medida(), rec0 = await M._test.fileRec(a);
    ok(con.claves === antes.claves + 1, 'la foto no entró');
    const [a2] = await aCarpeta('historias', [await foto('c3-a.jpg', 1400, 1000)]);
    igual(a2, a, 'es otro archivo');
    igual(await medida(), con, 'copiarla escribió bytes');
    igual(hist().files, [a], '«Historias»');
    const p = await M.planBorrarCarpeta(c);
    igual([p.fotos, p.nBorran, p.quedan.otra, p.bytes], [1, 0, 1, 0], 'el plan');
    const r = await M.borrarCarpeta(c);
    ok(r && r.ok, json(r));
    igual(await M._test.fileRec(a), rec0, 'los bytes tras borrar el origen');
    ok(M.board().tray.includes(a) && hist().files.includes(a), 'sigue en «Historias»');
    M._test.removeFile(a, 'historias');
    ok(!M.board().tray.includes(a) && !hist().files.includes(a), 'no salió de «Historias»');
    ok(M._in.delList().includes(a), 'no queda apuntada para borrar');
    await M.flush(); await M.open(clave);      // ya ningún paso de ⌘Z la tiene
    await hasta(async () => !(await M._test.fileRec(a)), 6000, 'que se borre su archivo');
    igual(await medida(), antes, 'lo guardado tras quitarla');
  });

  prueba('C4', 'Borrar carpeta: el aviso dice lo que hay, lo que se borra, lo que se queda y por qué; se queda lo de publicaciones (también canceladas), historias, huecos y otras carpetas (D-070)', async () => {
    await tablero([pub(1), pub(2)]);
    const c = M.crearCarpeta('Sesión').id, sub = M.crearCarpeta('Sub', c).id, sub2 = M.crearCarpeta('Vacía', sub).id;
    const nombres = ['c4-pub', 'c4-can', 'c4-his', 'c4-hue', 'c4-otr', 'c4-lib'];
    const ids = await aCarpeta(c, await Promise.all(nombres.map(n => foto(n + '.jpg'))));
    const [pu, ca, hi, hu, ot, li] = ids;
    const [zz] = await aCarpeta(sub, [await foto('c4-zz.jpg')]);
    M._test.place('r1', pu); M._test.place('r2', ca); M.setEstado('r2', 'cancelado');
    const hid = M.hs.anadir(`${MES}-20`);
    M._in.S.historias.find(h => h.id === hid).photos = [hi]; M._in.save();
    await huecoMas(); await M._test.setPreview(0, hu);
    await aCarpeta('historias', [await foto('c4-otr.jpg')]);
    await M.flush();
    const p = await M.planBorrarCarpeta(c);
    igual([p.fotos, p.subcarpetas, p.nBorran], [7, 2, 2], 'el plan');
    igual(p.quedan, { pub: 1, cancelada: 1, historia: 1, hueco: 1, otra: 1 }, 'lo que se queda y por qué');
    const reales = (await M._test.fileRec(li)).bytes + (await M._test.fileRec(zz)).bytes;
    ok(p.bytes >= reales, 'el espacio que libera no cuenta las fotos');
    await M.pedirBorrarCarpeta(c);
    const t = dialogo().textContent;
    for (const x of ['«Sesión»', '7 fotos', '2 subcarpetas', 'borran 2 fotos', 'quedan 5', 'en una publicación', 'en una publicación cancelada', 'en una historia', 'portada de un hueco', 'también en otra carpeta', 'no se puede deshacer']) ok(t.includes(x), `el aviso no dice «${x}»: ${t}`);
    ok(!q('.detail .btn2[data-act="close"]') && q('[data-act="carpeta-borrar"]').textContent === 'Borrar' && D.activeElement === q('.detail .card > .x'), 'los botones (sin «Cancelar» y el foco en la ×, D-155)');
    await pulsar('.detail .card > .x');
    ok(carp(c), 'cancelar borró la carpeta');
    await M.pedirBorrarCarpeta(c);
    await pulsar('[data-act="carpeta-borrar"]');
    await hasta(async () => !carp(c) && !(await M._test.fileRec(li)), 6000, 'que se borre');
    igual([!!carp(sub), !!carp(sub2), !!(await M._test.fileRec(zz))], [false, false, false], 'las subcarpetas y sus fotos');
    for (const f of [pu, ca, hi, hu, ot]) ok(await M._test.fileRec(f), 'se borró una foto que se usa: ' + M.files[f]);
    ok(raiz().includes(hi), 'la foto de la historia no queda en la raíz (D-056)');
    ok(!raiz().includes(ot) && hist().files.includes(ot), 'la de «Historias» salió suelta en la raíz');
    const rec = await M._in.idbGet('bandejas', CLIENTE);
    igual(rec.carpetas.map(x => x.id), ['historias'], 'guardado');
    ok(!rec.tray.includes(li) && !M._in.delList().includes(li), 'quedan restos en la bandeja o en la lista');
  });

  prueba('C5', 'Borrar carpeta suelta la memoria y sale del historial: ⌘Z no la devuelve, los pasos que quedan funcionan y uno con su foto en una publicación se corta (D-070, D-071)', async () => {
    await tablero([pub(1)]);
    const c = M.crearCarpeta('Una').id;
    const [a, b] = await aCarpeta(c, [await foto('c5-a.jpg'), await foto('c5-b.jpg')]);
    const [t1] = await M.addFiles([await foto('c5-t1.jpg')]);
    const [t2] = await M.addFiles([await foto('c5-t2.jpg')]);
    await M.flush();
    M._test.place('r1', a); await M.flush();   // paso: a en la publicación
    M._in.S.slots[0].photos = []; M._in.S.tray.unshift(a); M._in.changed(); await M.flush();   // paso: vuelve a su carpeta
    ok(M.board().tray.includes(a) && enCarpeta(c, false).includes(a), 'no volvió a su carpeta');
    M._test.place('r1', t1); await M.flush();  // paso: otra foto en la publicación
    ok(M._test.hist().undo >= 3, 'faltan pasos');
    const url = M.files[b].thumbUrl;
    ok(String(url).startsWith('blob:'), 'sin miniatura');
    M.blobs[b] = await M._in.getBlob(b); M.bigUrls = M.bigUrls || {}; M.bigUrls[b] = W.URL.createObjectURL(M.blobs[b]);
    const r = await M.borrarCarpeta(c);
    ok(r && r.ok && r.borradas === 2, json(r));
    for (const f of [a, b]) {
      ok(!M.files[f] && !M.blobs[f] && !M.thumbBlobs[f] && !(M.bigUrls && M.bigUrls[f]), 'queda en memoria');
      ok(!(await M._test.fileRec(f)), 'queda el archivo');
    }
    const u1 = M._test.hist().undo;
    ok(u1 === 1, 'el paso con la foto en la publicación no se cortó: ' + u1);
    M._test.place('r1', t2); await M.flush();
    M._test.undo(); await M.flush();
    igual(slot('r1').photos.includes(t2), false, 'deshacer un paso que queda');
    for (let i = 0; i < 4; i++) { M._test.undo(); await M.flush(); }
    ok(!carp(c), '⌘Z devolvió la carpeta');
    ok(!M.board().tray.some(f => f === a || f === b), '⌘Z devolvió las fotos');
    for (let i = 0; i < 4; i++) { M._test.redo(); await M.flush(); }
    ok(!carp(c) && !(await M._test.fileRec(a)), 'rehacer devolvió algo');
  });

  prueba('C6', 'Sin restos: rondas de subir y borrar una carpeta dejan las claves y los bytes de «files» como estaban (D-071)', async () => {
    await tablero([pub(1)]);
    await M.flush();
    const antes = await medida();
    for (let n = 0; n < 3; n++) {
      const c = M.crearCarpeta('Ronda ' + n).id;
      await aCarpeta(c, await Promise.all(Array.from({ length: 12 }, (_, i) => foto(`c6-${n}-${i}.jpg`, 500, 600))));
      const con = await medida();
      ok(con.claves === antes.claves + 12, 'no entraron: ' + con.claves);
      const r = await M.borrarCarpeta(c);
      ok(r && r.ok && r.borradas === 12, json(r));
      igual(await medida(), antes, 'tras la ronda ' + n);
    }
    igual(Object.keys(M.files).filter(k => M.files[k].name && M.files[k].name.startsWith('c6-')), [], 'M.files');
    igual((await M.informeArchivos()).huerfanos, [], 'huérfanos');
  });

  prueba('C7', 'Una foto que sale de una publicación vuelve a su carpeta si sigue; si no, a la raíz. Se ve con ✓ dentro de la carpeta, «Sin usar» la esconde y sigue el aviso de D-022 (D-069)', async () => {
    await tablero([pub(1)]);
    const c = M.crearCarpeta('Vuelta').id;
    const [a] = await aCarpeta(c, [await foto('c7-a.jpg')]);
    M._test.place('r1', a);
    ok(!M.board().tray.includes(a), 'sigue en board().tray estando usada');
    igual(enCarpeta(c, false), [], '«Sin usar»');
    igual(M._in.bandejaVista({ carpeta: c, todas: true }).map(x => [x.f, !!x.u]), [[a, true]], '«Todas», con ✓');
    igual(raiz(true), [], 'una foto usada de una carpeta no sale en la raíz');
    await M.flush();
    M._in.S.slots[0].photos = []; M._in.S.tray.unshift(a); M._in.changed();
    igual(enCarpeta(c, false), [a], 'no volvió a su carpeta');
    M._test.place('r1', a); await M.flush();
    const r = await M.borrarCarpeta(c);
    ok(r && r.ok && r.borradas === 0, json(r));
    ok(await M._test.fileRec(a), 'se borró la foto usada');
    igual(raiz(true), [a], 'sin carpeta sale en la raíz, con ✓');
    M._in.S.slots[0].photos = []; M._in.S.tray.unshift(a); M._in.changed();
    igual(raiz(false), [a], 'vuelve a la raíz');
  });

  prueba('C8', '«⇅ Exportar» no lleva las carpetas ni sus fotos, salvo las usadas, y avisa de cuántas no viajan; importar no las toca (D-073)', async () => {
    const clave = `${CLIENTE}-${MES}`;
    await tablero([pub(1), pub(2)]);
    const c = M.crearCarpeta('Fuera').id;
    const [l, u, h] = await aCarpeta(c, [await foto('c8-1.jpg'), await foto('c8-2.jpg'), await foto('c8-3.jpg')]);
    const [g] = await aCarpeta('historias', [await foto('c8-4.jpg')]);
    const [r0] = await M.addFiles([await foto('c8-5.jpg')]);
    M._test.place('r1', u);
    const hid = M.hs.anadir(`${MES}-20`); M._in.S.historias.find(x => x.id === hid).photos = [h]; M._in.save();
    await M.flush();
    const res = await M.exportAll({ returnBlob: true });
    const d = JSON.parse(await res.text());
    igual(d.bandejas.find(x => x.client === CLIENTE).tray, [r0], 'la bandeja del archivo: solo la raíz');
    ok(!('carpetas' in d.bandejas[0]) && d.boards.every(b => !('carpetas' in b)), 'el archivo lleva carpetas');
    ok(!d.files[l] && !d.files[g], 'el archivo lleva fotos sin usar de las carpetas');
    ok(d.files[u] && d.files[h] && d.files[r0], 'al archivo le faltan las usadas o la raíz');
    // la descarga, interceptada: la batería no deja archivos en Descargas; todo se restaura
    const LS = 'mesa-export-descarga', antes = W.localStorage.getItem(LS);
    let exp;
    try {
      W.localStorage.setItem(LS, '1');             // este navegador descarga: sin diálogo de guardar
      ok(await conDescarga(async () => { exp = await M.exportAll(); }), 'exportar no hizo la descarga');
    } finally { if (antes == null) W.localStorage.removeItem(LS); else W.localStorage.setItem(LS, antes); }
    igual(exp.carpetasFuera, 2, 'las carpetas que no viajan');
    await hasta(() => /2 carpetas de la bandeja no viajan/.test(M._in.root().textContent), 4000, 'el aviso de las carpetas');
    M._in.closeDetail();
    // en otra mesa
    await sinMes(clave);
    const r = await M.importData(d, { confirm: false });
    ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(clave);
    igual(M.carpetas().map(x => [x.id, x.fotos]), [['historias', 0]], 'en la otra mesa');
    ok(slot('r1').photos.includes(u) && (await M._test.fileRec(u)), 'la foto usada no viajó');
    igual(raiz(false).includes(r0), true, 'la raíz no viajó');
    // sobre esta misma mesa, importar no quita carpetas
    const c2 = M.crearCarpeta('Aquí').id; await aCarpeta(c2, [await foto('c8-6.jpg')]); await M.flush();
    const r2 = await M.importData(d, { confirm: false });
    ok(r2 && !r2.error, 'importar sobre la mesa falló');
    await M.open(clave);
    igual(carp(c2).files.length, 1, 'importar quitó una carpeta');
  });

  prueba('C9', 'El informe de huérfanos solo lee: los lista sin borrarlos y nunca cuenta kit-, perfil-, past:, logos ni fotos de historias (D-073)', async () => {
    await tablero([pub(1)]);
    const [ph] = await M.addFiles([await foto('c9-h.jpg')]);
    const hid = M.hs.anadir(`${MES}-20`); M._in.S.historias.find(x => x.id === hid).photos = [ph]; M._in.S.tray = M._in.S.tray.filter(f => f !== ph); M._in.save();
    await M.flush();
    const blob = await (await foto('c9-o.jpg')).arrayBuffer(), b = new W.Blob([blob], { type: 'image/jpeg' });
    const claves = ['c9-huerfano', 'kit-c9-logo', 'perfil-c9', 'past:c9'];
    for (const k of claves) await M._in.idbPut('files', k, { name: k + '.jpg', size: b.size, type: 'image/jpeg', w: 10, h: 10, blob: b, thumb: b });
    const antes = await medida(), r = await M.informeArchivos();
    igual(r.huerfanos.map(x => x.id), ['c9-huerfano'], 'los huérfanos');
    igual(r.bytesHuerfanos, b.size * 2, 'sus bytes');
    igual(await medida(), antes, 'el informe cambió algo');
    for (const k of claves) ok(await M._in.idbGet('files', k), 'el informe borró ' + k);
    for (const k of claves) await M._in.idbDel('files', k);
  });

  prueba('C10', 'Quitar una foto suelta no deja restos: apuntada desde el principio, «Deshacer» la saca de la lista y una recarga la borra; lo que entra a medias tampoco queda (D-071)', async () => {
    const clave = `${CLIENTE}-${MES}`;
    await tablero([pub(1)]);
    const [a, b] = await M.addFiles([await foto('c10-a.jpg'), await foto('c10-b.jpg')]);
    await M.flush(); await M.open(clave);      // la lista de lo que entra se vacía al abrir
    igual(M._in.delList().filter(f => f === a || f === b), [], 'la lista al abrir');
    M._test.removeFile(a);
    ok(M._in.delList().includes(a), 'no se apuntó');
    const des = await hasta(() => qa('.toast button, .toasts button').find(x => /Deshacer/.test(x.textContent)), 2000, 'el botón Deshacer');
    des.click();
    ok(M.board().tray.includes(a) && !M._in.delList().includes(a), '«Deshacer» no la devolvió o sigue apuntada');
    M._test.removeFile(b);
    await M.flush(); await M.open(clave);      // como una recarga dentro de los 6 s
    await hasta(async () => !(await M._test.fileRec(b)), 6000, 'que se borre al abrir');
    ok(await M._test.fileRec(a), 'se borró la que volvió');
    // un archivo escrito que no llegó a la bandeja: una recarga a media subida
    const blob = await foto('c10-c.jpg');
    await M._in.idbPut('files', 'c10-suelto', { name: 'c10-c.jpg', size: blob.size, type: blob.type, w: 10, h: 10, blob, thumb: blob });
    M._in.delList(l => [...l, 'c10-suelto']);
    await M.open(clave);
    await hasta(async () => !(await M._in.idbGet('files', 'c10-suelto')), 6000, 'que se borre lo que quedó a medias');
    // pero no lo que solo tiene la copia que deja una recarga, de otro mes
    const [p1] = await M.addFiles([await foto('c10-p.jpg')]);
    await M.flush();
    M._in.S.tray = M._in.S.tray.filter(f => f !== p1); M._in.delList(l => [...l, p1]);
    W.localStorage.setItem('mesa-pending', json({ key: `${CLIENTE}-2026-12`, v: 5, board: { key: `${CLIENTE}-2026-12`, client: CLIENTE, slots: [], tray: [p1], savedAt: new Date().toISOString() } }));
    await M.flush(); await M.open(clave);
    await espera(300);
    ok(await M._test.fileRec(p1), 'se borró una foto que tenía la copia de una recarga');
    W.localStorage.removeItem('mesa-pending');
    await M._in.deleteIfUnused(p1);
    ok(!(await M._test.fileRec(p1)), 'sin la copia de la recarga, la foto se queda');
  });

  prueba('C11', 'La bandeja solo se va con el cliente, carpetas incluidas: el botón dice cuánto y no toca fotos fijas ni de otros (D-072)', async () => {
    const clave = `${CLIENTE}-${MES}`;
    await tablero([pub(1)]);
    const c = M.crearCarpeta('Se va').id;
    const [a] = await aCarpeta(c, [await foto('c11-a.jpg')]);
    const [g] = await aCarpeta('historias', [await foto('c11-g.jpg')]);
    const [t] = await M.addFiles([await foto('c11-t.jpg')]);
    M._test.place('r1', a);               // solo la usa ese mes y está en una carpeta: se queda
    await M.flush();
    await M.purge(clave);
    const rec = await M._in.idbGet('bandejas', CLIENTE);
    ok(rec && rec.tray.includes(t) && rec.carpetas.some(x => x.id === c), 'el último mes se llevó la bandeja');
    for (const f of [a, g, t]) ok(await M._test.fileRec(f), 'el último mes se llevó una foto de la bandeja');
    await M.init({ client: CLIENTE, month: MES, slots: [pub(1)], past: [], force: true });
    ok(M.board().tray.includes(a) && enCarpeta(c, false).includes(a), 'la foto cuyo mes se borró no volvió a estar libre en su carpeta');
    igual(M.carpetas().length, 2, 'las carpetas al volver a crear el mes');
    await M.flush();
    await M.purge(clave);
    const r = await M.removeClient(CLIENTE);
    ok(r === true, 'no se pudo borrar el cliente: ' + r);
    ok(!(await M._in.idbGet('bandejas', CLIENTE)), 'quedó su bandeja');
    for (const f of [a, g, t]) ok(!(await M._test.fileRec(f)), 'quedó una foto del cliente');
  });

  prueba('C12', 'Con el editor abierto, una foto puesta en una diapositiva sin aplicar se queda al borrar su carpeta (D-070)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    const c = M.crearCarpeta('En uso').id;
    const [a, b] = await aCarpeta(c, [await foto('c12-a.jpg'), await foto('c12-b.jpg')]);
    await abrirEditor('r1');
    const E = ed();
    igual(typeof M.libre.fotosSesion, 'function', 'sin fotosSesion');
    E.hist.undo.push(json({ sl: [{ key: a }], i: 0, fmt: E.fmt }));
    const p = await M.planBorrarCarpeta(c);
    igual([p.nBorran, p.quedan.editor], [1, 1], 'el plan con el editor abierto');
    const r = await M.borrarCarpeta(c);
    ok(r && r.ok && r.borradas === 1, json(r));
    ok(await M._test.fileRec(a), 'se borró la foto del editor');
    ok(!(await M._test.fileRec(b)), 'no se borró la otra');
    E.hist.undo.pop();
    M.libre.cerrar();
  });

  prueba('C13', 'Las miniaturas no crean URL hasta que se piden y se leen por tandas; la imagen de una foto de carpeta se abre igual (D-069)', async () => {
    const clave = `${CLIENTE}-${MES}`;
    await tablero([pub(1)]);
    const c = M.crearCarpeta('Muchas').id;
    await aCarpeta(c, await Promise.all(Array.from({ length: 5 }, (_, i) => foto(`c13-${i}.jpg`, 400, 500))));
    await M.flush();
    Object.keys(M.files).forEach(k => { delete M.files[k]; });
    let urls = 0; const orig = W.URL.createObjectURL; W.URL.createObjectURL = o => { urls++; return orig.call(W.URL, o); };
    try {
      await M.open(clave);
      const f = carp(c).files[0];
      ok(M.files[f] && M.files[f].name.startsWith('c13-'), 'no se cargó su ficha');
      const antes = urls;
      igual(typeof M.files[f].w, 'number', 'sus medidas');
      igual(urls, antes, 'leer la ficha creó una URL');
      ok(String(M.files[f].thumbUrl).startsWith('blob:'), 'sin URL al pedirla');
      igual(urls, antes + 1, 'pedirla no creó una URL');
    } finally { W.URL.createObjectURL = orig; }
  });

  // ---------- subir y crear carpetas (D-074, D-075) ----------
  const ui = () => { ok(M.carpetasUI, 'carpetas.js no se cargó'); return M.carpetasUI; };
  const iguales = async (a, b) => { const x = new Uint8Array(await a.arrayBuffer()), y = new Uint8Array(await b.arrayBuffer()); return x.length === y.length && x.every((v, i) => v === y[i]); };
  const porNombre = () => Object.fromEntries(M.board().carpetas.map(c => [c.name, c]));
  const nombres = c => c.files.map(f => M.files[f].name);

  prueba('C14', 'Subir una carpeta: conserva nombre y subcarpetas, los bytes son los del disco y salta lo que no entra (D-074)', async () => {
    await tablero([pub(1)]);
    const a = await foto('c14-b.jpg', 900, 700), b = await foto('c14-a.jpg', 700, 900), c = await foto('c14-c.jpg', 500, 600), d = await foto('c14-d.jpg', 500, 600);
    const r = await ui().subir([
      { path: ['Sesión'], file: a }, { path: ['Sesión'], file: b }, { path: ['Sesión', 'Terraza'], file: c }, { path: ['Sesión', 'Terraza', 'Noche'], file: d },
      { path: ['Sesión'], file: new W.File(['x'], '.DS_Store') }, { path: ['Sesión'], file: new W.File(['x'], '._c14-a.jpg', { type: 'image/jpeg' }) },
      { path: ['Sesión'], file: new W.File(['xx'], 'clip.MOV', { type: 'video/quicktime' }) }, { path: ['Sesión', 'Solo vídeo'], file: new W.File(['xx'], 'otro.mov', { type: 'video/quicktime' }) },
      { path: ['Sesión'], file: new W.File([], 'vacia.jpg', { type: 'image/jpeg' }) }, { path: ['Sesión'], file: new W.File(['xx'], 'foto.heic', { type: 'image/heic' }) },
    ], null, { sinAviso: true });
    igual([r.total, r.subidas, r.yaEstaban, r.parada], [4, 4, 0, null], 'el resultado');
    ok(/6 archivos saltados/.test(r.saltados) && /\.MOV/.test(r.saltados) && /del sistema/.test(r.saltados) && /\.HEIC/.test(r.saltados), 'lo saltado: ' + r.saltados);
    const n = porNombre();
    igual(Object.keys(n).sort(), ['Historias', 'Noche', 'Sesión', 'Terraza'], 'las carpetas (sin la de solo vídeo)');
    igual([n['Terraza'].parent, n['Noche'].parent, n['Sesión'].parent], [n['Sesión'].id, n['Terraza'].id, null], 'el árbol');
    igual(nombres(n['Sesión']), ['c14-a.jpg', 'c14-b.jpg'], 'en orden de nombre');
    igual(nombres(n['Noche']), ['c14-d.jpg'], 'la subcarpeta honda');
    ok(await iguales(await M._in.getBlob(n['Sesión'].files[1]), a), 'los bytes no son los del disco');
    const rec = await M._test.fileRec(n['Sesión'].files[1]);
    igual([rec.w, rec.h, rec.type, rec.reduced], [900, 700, 'image/jpeg', false], 'la ficha');
    await M.flush();
    const g = await M._in.idbGet('bandejas', CLIENTE);
    igual(g.carpetas.find(x => x.name === 'Noche').files, n['Noche'].files, 'guardado');
    ok(M.board().tray.includes(n['Noche'].files[0]), 'board().tray no lleva las fotos subidas');
    igual((await M.informeArchivos()).huerfanos, [], 'huérfanos');
  });

  prueba('C15', 'Una foto ya presente no escribe bytes: raíz, usada o en otra carpeta; volver a subir retoma sin repetir; otro cliente tiene la suya (D-074, D-069, D-041)', async () => {
    await tablero([pub(1)]);
    const f1 = await foto('c15-1.jpg'), f2 = await foto('c15-2.jpg'), f3 = await foto('c15-3.jpg');
    const [en1] = await M.addFiles([f1]);
    const [en2] = await poner('r1', [f2]);
    const antes = await medida();
    const r = await ui().subir([{ path: ['Dup'], file: f1 }, { path: ['Dup'], file: f2 }, { path: ['Dup'], file: f3 }], null, { sinAviso: true });
    igual([r.subidas, r.yaEstaban], [1, 2], 'el resultado');
    const c = porNombre()['Dup'];
    igual(c.files.slice(0, 2), [en1, en2], 'es el mismo archivo');
    igual((await medida()).claves, antes.claves + 1, 'solo la nueva escribe');
    igual(raiz(false), [], 'la de la raíz pasa a la carpeta');
    igual(M._in.bandejaVista({ carpeta: c.id, todas: true }).filter(x => x.u).map(x => x.f), [en2], 'la usada sale con ✓');
    const med = await medida();
    const r2 = await ui().subir([{ path: ['Dup'], file: f1 }, { path: ['Dup'], file: f2 }, { path: ['Dup'], file: f3 }], null, { sinAviso: true });
    igual([r2.subidas, r2.yaEstaban, r2.carpetas], [0, 3, 0], 'volver a subir');
    igual(await medida(), med, 'volver a subir escribió');
    igual(porNombre()['Dup'].files.length, 3, 'se repitieron en la carpeta');
    await M.flush();
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(1)], past: [], force: true });
    const r3 = await ui().subir([{ path: ['Dup'], file: f1 }], null, { sinAviso: true });
    igual([r3.subidas, r3.yaEstaban], [1, 0], 'otro cliente');
    ok(porNombre()['Dup'].files[0] !== en1, 'otro cliente comparte el archivo');
  });

  prueba('C16', 'El aviso antes de subir dice fotos, GB, espacio, lo que ya está y lo que se salta; «Cancelar» no hace nada y «Subir» sube (D-074)', async () => {
    await tablero([pub(1)]);
    const f1 = await foto('c16-1.jpg');
    await M.addFiles([f1]);
    const antes = await medida();
    const lista = [{ path: ['Aviso'], file: f1 }, { path: ['Aviso', 'Sub'], file: await foto('c16-2.jpg') }, { path: ['Aviso'], file: new W.File(['xx'], 'a.CR3') }];
    await ui().subir(lista, null);
    const t = dialogo().textContent;
    for (const x of ['Subir «Aviso»', '2 fotos', 'en 2 carpetas', 'a la bandeja', 'Una ya está', 'libres para la Mesa', '1 archivo saltado', '.CR3']) ok(t.includes(x), `el aviso no dice «${x}»: ${t}`);
    ok(!q('.detail [data-act="cp-ir"]').disabled, 'sin botón Subir');
    await pulsar('.detail .card > .x');   // sin «Cancelar»: la × (D-155)
    igual(await medida(), antes, 'cancelar escribió');
    igual(M.carpetas().map(c => c.name), ['Historias'], 'cancelar creó carpetas');
    await ui().subir(lista, null);
    await pulsar('[data-act="cp-ir"]');
    await hasta(() => porNombre()['Sub'] && porNombre()['Sub'].files.length && !M.subiendo(), 6000, 'que suba');
    igual((await medida()).claves, antes.claves + 1, 'tras subir');
    // lo que no cabe: lo dice y se puede intentar
    const m0 = M.cfg.margenSubida; M.cfg.margenSubida = 1e15;
    try {
      await ui().subir([{ path: ['Grande'], file: await foto('c16-3.jpg') }], null);
      ok(dialogo().textContent.includes('No cabe todo'), 'no avisa de que no cabe');
      await pulsar('.detail .card > .x');
    } finally { M.cfg.margenSubida = m0; }
  });

  prueba('C17', 'Sin espacio la subida se para, lo dice y deja lo subido en su carpeta, sin restos ni carpetas vacías; también al dejar el margen; «Cancelar» igual (D-074)', async () => {
    await tablero([pub(1)]);
    const base = await medida();
    const fs = await Promise.all([0, 1, 2, 3, 4].map(i => foto(`c17-${i}.jpg`, 400, 500)));
    const proto = W.IDBObjectStore.prototype, put0 = proto.put; let n = 0;
    proto.put = function (v, k) { if (this.name === 'files' && v && String(v.name).startsWith('c17-') && ++n === 3) throw new W.DOMException('sin sitio', 'QuotaExceededError'); return put0.call(this, v, k); };
    let r; try { r = await ui().subir(fs.map(file => ({ path: ['Llena', 'Honda'], file })).concat([{ path: ['Otra'], file: await foto('c17-z.jpg', 400, 500) }]), null, { sinAviso: true }); }
    finally { proto.put = put0; }
    igual([r.parada, r.subidas], ['espacio', 2], 'el resultado');
    const c = porNombre();
    igual(c['Honda'].files.length, 2, 'lo subido sigue en su carpeta');
    ok(c['Llena'], 'perdió la carpeta padre');
    ok(!c['Otra'], 'dejó una carpeta vacía');
    ok(dialogo() && dialogo().textContent.includes('Subida parada') && dialogo().textContent.includes('No queda espacio'), 'no avisa');
    M._in.closeDetail();
    igual(M.board().tray.length, 2, 'la bandeja coherente');
    igual((await medida()).claves, base.claves + 2, 'el store coherente');
    igual((await M.informeArchivos()).huerfanos, [], 'huérfanos');
    igual(Object.keys(M.files).filter(k => M.files[k].name === 'c17-2.jpg'), [], 'queda en memoria la que falló');
    // seguir: lo que ya está no se repite
    const r2 = await ui().subir(fs.map(file => ({ path: ['Llena', 'Honda'], file })), null, { sinAviso: true });
    igual([r2.parada, r2.subidas, r2.yaEstaban], [null, 3, 2], 'al seguir');
    igual(porNombre()['Honda'].files.length, 5, 'tras seguir');
    // el margen, antes de escribir nada
    const m0 = M.cfg.margenSubida; M.cfg.margenSubida = 1e15;
    try {
      const r3 = await ui().subir([{ path: ['Margen'], file: await foto('c17-m.jpg', 400, 500) }], null, { sinAviso: true });
      igual([r3.parada, r3.subidas], ['espacio', 0], 'el margen');
      ok(!porNombre()['Margen'], 'el margen dejó una carpeta vacía');
      M._in.closeDetail();
    } finally { M.cfg.margenSubida = m0; }
    // cancelar a medias
    const lista = await Promise.all(Array.from({ length: 30 }, (_, i) => foto(`c17-k${i}.jpg`, 300, 400)));
    const pr = ui().subir(lista.map(file => ({ path: ['Corta'], file })), null, { sinAviso: true });
    await hasta(() => q('[data-act="cp-cancelar"]') && porNombre()['Corta'] && porNombre()['Corta'].files.length, 8000, 'que empiece');
    q('[data-act="cp-cancelar"]').click();
    const r4 = await pr;
    igual(r4.parada, 'cancelada', 'cancelar');
    ok(r4.subidas < 30 && porNombre()['Corta'].files.length === r4.subidas, 'lo subido al cancelar');
    ok(!q('.cpprog'), 'la barra sigue');
    igual((await M.informeArchivos()).huerfanos, [], 'huérfanos al cancelar');
  });

  prueba('C18', 'Una subida sigue al cambiar de mes y de cliente, sin perder nada ni pisar la bandeja; bloquea importar y borrar carpeta (D-074)', async () => {
    await tablero([pub(1)]);
    const lista = await Promise.all(Array.from({ length: 24 }, (_, i) => foto(`c18-${i}.jpg`, 300, 400)));
    const pr = ui().subir(lista.map(file => ({ path: ['Viaja'], file })), null, { sinAviso: true });
    await hasta(() => porNombre()['Viaja'] && porNombre()['Viaja'].files.length >= 3, 8000, 'que empiece');
    ok(M.subiendo(), 'no dice que sube');
    const b = await M.borrarCarpeta(porNombre()['Viaja'].id);
    ok(b && b.error, 'se pudo borrar una carpeta durante la subida');
    const im = await M.importData(await M.exportAll({ returnBlob: true }), { confirm: false });
    ok(im && im.error, 'se pudo importar durante la subida');
    M._in.clearToasts();
    await M.init({ client: CLIENTE, month: '2026-12', slots: [pub(9, 'Foto', 9, '2026-12')], past: [], force: true });
    ok(porNombre()['Viaja'], 'el otro mes no tiene la carpeta');
    await hasta(() => porNombre()['Viaja'].files.length >= 8, 8000, 'que siga en el otro mes');
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(1)], past: [], force: true });
    igual(M.carpetas().map(c => c.name), ['Historias'], 'la carpeta sale en otro cliente');
    const r = await pr;
    igual([r.subidas, r.parada], [24, null], 'el resultado');
    igual(M.carpetas().map(c => c.name), ['Historias'], 'al terminar, en otro cliente');
    const g = await M._in.idbGet('bandejas', CLIENTE);
    igual(g.carpetas.find(c => c.name === 'Viaja').files.length, 24, 'lo guardado del cliente');
    igual(new Set(g.tray).size, 24, 'su bandeja');
    await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    igual(porNombre()['Viaja'].files.length, 24, 'al volver');
    igual((await M.informeArchivos()).huerfanos, [], 'huérfanos');
  });

  prueba('C19', 'Lo arrastrado se lee por tandas, con subcarpetas, sin carpetas del sistema; las fotos sueltas van a lo abierto: pocas sin aviso, muchas con él (D-074)', async () => {
    await tablero([pub(1)]);
    const fich = file => ({ isFile: true, isDirectory: false, name: file.name, file: (ok2) => ok2(file) });
    const dir = (name, hijos) => ({ isFile: false, isDirectory: true, name, createReader: () => { const t = hijos.slice(); return { readEntries: ok2 => setTimeout(() => ok2(t.splice(0, 2))) }; } });
    const fs = await Promise.all([0, 1, 2, 3, 4].map(i => foto(`c19-${i}.jpg`, 300, 400)));
    const arbol = dir('Rodaje', [fich(fs[0]), fich(fs[1]), fich(fs[2]), dir('Parte', [fich(fs[3])]), dir('Vacía', []), dir('.Spotlight-V100', [fich(fs[4])]), fich(new W.File(['x'], '.DS_Store'))]);
    const r = await ui().desdeEntradas([arbol], null, { sinAviso: true });
    igual([r.subidas, r.parada], [4, null], 'por tandas');
    const c = porNombre();
    igual(Object.keys(c).sort(), ['Historias', 'Parte', 'Rodaje'], 'las carpetas');
    igual(c['Rodaje'].files.length, 3, 'las de arriba');
    igual(c['Parte'].parent, c['Rodaje'].id, 'la subcarpeta');
    // soltar: una carpeta sube; fotos sueltas, a la abierta
    M._in.trayAbrir(c['Parte'].id);
    await ui().elegidas([await foto('c19-s.jpg', 300, 400)], M._in.trayCarpeta);
    igual(nombres(porNombre()['Parte']).includes('c19-s.jpg'), true, 'una suelta, a la abierta');
    const muchas = await Promise.all(Array.from({ length: 20 }, (_, i) => foto(`c19-m${i}.jpg`, 200, 300)));
    await ui().elegidas(muchas, M._in.trayCarpeta);
    ok(dialogo() && dialogo().textContent.includes('Subir 20 fotos') && dialogo().textContent.includes('«Parte»'), 'veinte sueltas no avisan');
    await pulsar('.detail .card > .x');
    M._in.trayAbrir(null);
  });

  prueba('C20', 'Entrar y volver: la carpeta sale delante de las fotos, «+ Carpeta» crea dentro de lo abierto, la × quita de la abierta, el filtro funciona dentro; el editor navega igual y las vistas largas cargan lo visible (D-075)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await M.addFiles([await foto('c20-r.jpg', 300, 400)]);
    const r = await ui().subir([{ path: ['Abre'], file: await foto('c20-a.jpg', 300, 400) }, { path: ['Abre', 'Dentro'], file: await foto('c20-b.jpg', 300, 400) }], null, { sinAviso: true });
    ok(r && !r.parada, json(r));
    const tiles = () => qa('.tgrid .tcarpeta .cn').map(x => x.textContent), fotos = () => qa('.tgrid .titem').map(x => M.files[x.dataset.file].name);
    const n = porNombre();
    igual(tiles(), ['Historias', 'Abre'], 'las carpetas de la raíz');
    igual(fotos(), ['c20-r.jpg'], 'las fotos de la raíz');
    ok(q('.tgrid').firstElementChild.classList.contains('tcarpeta'), 'las carpetas no van delante');
    await pulsar(`.tcarpeta[data-id="${n['Abre'].id}"]`);
    igual([tiles(), fotos()], [['Dentro'], ['c20-a.jpg']], 'dentro');
    ok(q('.tray .cptab.on button').title === 'Bandeja / Abre' && q('.cpvolver') && !q('.cpruta'), 'sin la ruta en el title de la pestaña en uso, sin volver o con la ruta en texto (D-151)');
    // + Carpeta, dentro de lo abierto
    M.carpetasUI.accion('cp-nueva');   // «Nueva carpeta…» del clic derecho de la bandeja (D-158)
    const input = await hasta(() => q('#cp-nombre'), 2000, 'el nombre');
    input.value = 'Nueva';
    q('form[data-form="cp-nueva"]').requestSubmit();
    await hasta(() => porNombre()['Nueva'], 2000, 'que se cree');
    igual(porNombre()['Nueva'].parent, n['Abre'].id, 'dentro de la abierta');
    igual(tiles().sort(), ['Dentro', 'Nueva'], 'sale');
    // el filtro dentro
    M._test.place('r1', n['Abre'].files[0]);
    igual(fotos(), [], '«Sin usar» dentro');
    M._in.trayFiltro('todas');
    igual(fotos(), ['c20-a.jpg'], '«Todas» dentro');
    igual(qa('.tgrid .titem.uso').length, 1, 'con ✓');
    M._in.trayFiltro('sin');
    // el editor ve lo mismo
    await abrirEditor('r1');
    if (!ed().trOpen) accion('bandeja');
    await hasta(() => ed().el.querySelector('.lb-tcarp'), 2000, 'las carpetas en el editor');
    igual([...ed().el.querySelectorAll('.lb-tcarp span')].map(x => x.textContent).sort(), ['Dentro', 'Nueva'], 'las carpetas en el editor');
    accion('tr-carp', { id: '' });
    await hasta(() => [...ed().el.querySelectorAll('.lb-tcarp span')].some(x => x.textContent === 'Abre'), 2000, 'volver en el editor');
    igual(M._in.trayCarpeta, null, 'la misma bandeja');
    M.libre.cerrar();
    igual(tiles(), ['Historias', 'Abre'], 'la mesa sigue al editor');
    // la × quita de la abierta
    const [h] = await aCarpeta('historias', [await foto('c20-h.jpg', 300, 400)]);
    await aCarpeta(n['Dentro'].id, [await foto('c20-h.jpg', 300, 400)]);
    M._in.trayAbrir(n['Dentro'].id);
    const x = q(`.titem[data-file="${h}"] .x`);
    ok(x, 'sin ×'); x.click();
    igual(carp(n['Dentro'].id).files.includes(h), false, 'la × no la quitó de la abierta');
    igual(hist().files.includes(h), true, 'la × la quitó de la otra');
    // una vista larga: sin URL hasta llegar a la pantalla
    const lista = await Promise.all(Array.from({ length: 90 }, (_, i) => foto(`c20-l${i}.jpg`, 120, 160)));
    await ui().subir(lista.map(file => ({ path: ['Larga'], file })), null, { sinAviso: true });
    M._in.trayAbrir(porNombre()['Larga'].id);
    igual(qa('.tgrid .titem').length, 90, 'las fotos de la vista');
    await hasta(() => qa('.tgrid .titem img[src]').length > 0, 4000, 'las primeras miniaturas');
    ok(qa('.tgrid .titem img[src]').length < 90 || D.documentElement.clientHeight > 3000, 'cargó todas: ' + qa('.tgrid .titem img[src]').length);
    M._in.trayAbrir(null);
    // cambiar de cliente vuelve a la raíz
    M._in.trayAbrir(n['Abre'].id);
    await M.flush();
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(1)], past: [], force: true });
    igual(M._in.trayCarpeta, null, 'otro cliente empieza en la raíz');
  });

  // ---------- pestañas y menú (D-076) ----------
  const tabsTxt = () => M._in.pestLista().map(p => (p.activa ? '*' : '') + p.nombre);
  const clicDerecho = el => { const r = el.getBoundingClientRect(); el.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.x + 5, clientY: r.y + 5 })); return q('.cpmenu'); };
  const itemMenu = t => [...q('.cpmenu').querySelectorAll('button')].find(b => b.textContent.startsWith(t));
  const arbolTabs = async () => {
    await tablero([pub(1)]);
    const r = await ui().subir([{ path: ['Uno'], file: await foto('c21-a.jpg', 300, 400) }, { path: ['Uno', 'Hija'], file: await foto('c21-b.jpg', 300, 400) }, { path: ['Dos'], file: await foto('c21-c.jpg', 300, 400) }], null, { sinAviso: true });
    ok(r && !r.parada, json(r));
    return porNombre();
  };

  prueba('C21', 'Pestañas: una fija y las abiertas, cada una con su carpeta; entrar va en la pestaña en uso y cerrar nunca borra (D-076)', async () => {
    const n = await arbolTabs();
    igual(tabsTxt(), ['*Bandeja'], 'de entrada');
    ok(!q('.cptab.fija .cpx'), 'la fija se puede cerrar');
    await pulsar(`.tcarpeta[data-id="${n['Uno'].id}"]`);
    igual([tabsTxt(), M._in.trayCarpeta], [['*Uno'], n['Uno'].id], 'entrar va en la fija (que dice la carpeta, D-151)');
    M._in.pestNueva(n['Dos'].id);
    igual(tabsTxt(), ['Uno', '*Dos'], 'una nueva');
    igual(qa('.tgrid .titem').map(x => M.files[x.dataset.file].name), ['c21-c.jpg'], 'lo de la pestaña nueva');
    const dup = M._in.pestLista().length; M._in.pestNueva(n['Dos'].id);
    igual(M._in.pestLista().length, dup, 'la misma carpeta abre otra pestaña');
    await pulsar('.cptab.fija [data-act="cp-pest"]');
    igual(M._in.trayCarpeta, n['Uno'].id, 'la fija conserva dónde estaba');
    await pulsar(`.tcarpeta[data-id="${n['Hija'].id}"]`);
    igual(tabsTxt(), ['*Hija', 'Dos'], 'entrar en la fija no toca la otra');
    await pulsar('.cpvolver');
    igual(M._in.trayCarpeta, n['Uno'].id, 'volver');
    M._in.pestIr(M._in.pestLista()[1].id);
    M._in.trayAbrir(null);
    igual(tabsTxt(), ['Uno', '*Bandeja'], 'una abierta que vuelve a la raíz');
    M._in.trayAbrir(n['Dos'].id);
    const antes = await medida(), bd = (await M._in.idbGet('bandejas', CLIENTE));
    await pulsar('.cptab:not(.fija) .cpx');
    igual(tabsTxt(), ['*Uno'], 'cerrar pasa a la de la izquierda');
    igual(await medida(), antes, 'cerrar borró algo');
    await M.flush();
    igual((await M._in.idbGet('bandejas', CLIENTE)).carpetas.map(c => c.files.length), bd.carpetas.map(c => c.files.length), 'cerrar cambió las carpetas');
  });

  prueba('C22', 'Las pestañas se recuerdan por cliente, también entre meses y al recargar; la de una carpeta que ya no está se cierra (D-076)', async () => {
    const clave = `${CLIENTE}-${MES}`, n = await arbolTabs();
    M._in.trayAbrir(n['Uno'].id); M._in.pestNueva(n['Dos'].id); M._in.pestNueva(n['Hija'].id);
    igual(tabsTxt(), ['Uno', 'Dos', '*Hija'], 'las abiertas (la fija dice la carpeta, D-151)');
    await M.flush();
    await M.init({ client: CLIENTE, month: '2026-12', slots: [pub(9, 'Foto', 9, '2026-12')], past: [], force: true });
    igual(tabsTxt(), ['Uno', 'Dos', '*Hija'], 'en otro mes');
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(1)], past: [], force: true });
    igual([tabsTxt(), M._in.trayCarpeta], [['*Bandeja'], null], 'otro cliente tiene las suyas');
    await M.open(clave);
    igual(tabsTxt(), ['Uno', 'Dos', '*Hija'], 'al volver al cliente');
    igual(M._in.pestLista()[0].carpeta, n['Uno'].id, 'la fija, donde estaba');
    // una carpeta que ya no está
    const k = 'mesa-pestanas:' + CLIENTE, d = JSON.parse(W.localStorage.getItem(k));
    d.tabs.push({ id: 'xx', carpeta: 'nada' }); d.tabs[0].carpeta = 'nada'; d.act = 'xx';
    W.localStorage.setItem(k, json(d));
    await M.open(clave);
    igual(tabsTxt(), ['*Bandeja', 'Dos', 'Hija'], 'sin la carpeta');
    igual(M._in.trayCarpeta, null, 'la fija en la raíz');
    W.localStorage.setItem(k, 'esto no es json');
    await M.open(clave);
    igual(tabsTxt(), ['*Bandeja'], 'con lo guardado roto');
  });

  prueba('C23', 'Clic derecho en una carpeta: sus cinco opciones, «Abrir» y «Abrir en una pestaña nueva» funcionan, Esc y un clic fuera lo cierran y «Historias» no se borra (D-076)', async () => {
    const n = await arbolTabs();
    const tile = id => q(`.tcarpeta[data-id="${id}"]`);
    let m = clicDerecho(tile(n['Uno'].id));
    ok(m, 'no sale el menú');
    igual([...m.querySelectorAll('button')].map(b => b.childNodes[0].textContent), ['Abrir', 'Abrir en una pestaña nueva', 'Copiar', 'Pegar', 'Borrar carpeta…', 'Nueva carpeta…', 'Subir carpeta…'], 'las opciones');   // D-158
    itemMenu('Abrir en').click();
    ok(!q('.cpmenu'), 'el menú sigue');
    igual(tabsTxt(), ['Bandeja', '*Uno'], 'en una pestaña nueva');
    await pulsar('.cptab.fija [data-act="cp-pest"]');
    clicDerecho(tile(n['Dos'].id));
    itemMenu('Abrir').click();
    igual([tabsTxt(), M._in.trayCarpeta], [['*Dos', 'Uno'], n['Dos'].id], '«Abrir» va en la pestaña en uso (la fija dice la carpeta, D-151)');
    await pulsar('.cpvolver');
    clicDerecho(tile(n['Dos'].id));
    D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    ok(!q('.cpmenu'), 'Esc no lo cierra');
    clicDerecho(tile(n['Dos'].id));
    D.body.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
    ok(!q('.cpmenu'), 'un clic fuera no lo cierra');
    clicDerecho(tile('historias'));
    ok(itemMenu('Borrar').disabled, 'en «Historias» se puede borrar');
    ui().cerrarMenu();
  });

  prueba('C24', '«Borrar carpeta…» avisa y cierra las pestañas de ella y de sus subcarpetas; la fija pasa a la carpeta que la contenía (D-076, D-070)', async () => {
    const n = await arbolTabs();
    M._in.pestNueva(n['Uno'].id); M._in.pestNueva(n['Hija'].id); M._in.pestNueva(n['Dos'].id);
    M._in.pestIr('fija'); M._in.trayAbrir(n['Uno'].id); M._in.trayAbrir(n['Hija'].id);
    igual(tabsTxt(), ['*Hija', 'Uno', 'Hija', 'Dos'], 'antes (la fija dice la carpeta, D-151)');
    M._in.trayAbrir(n['Uno'].id);
    clicDerecho(q(`.tcarpeta[data-id="${n['Hija'].id}"]`));
    itemMenu('Borrar').click();
    await hasta(() => q('[data-act="carpeta-borrar"]'), 3000, 'el aviso');
    await pulsar('[data-act="carpeta-borrar"]');
    await hasta(() => !carp(n['Hija'].id), 4000, 'que se borre');
    igual(tabsTxt(), ['*Uno', 'Uno', 'Dos'], 'la pestaña de la hija');
    // la fija dentro de la que se borra, y otra en su subcarpeta
    const hija2 = M.crearCarpeta('Nieta', n['Uno'].id).id;
    M._in.pestNueva(hija2); M._in.pestIr('fija'); M._in.trayAbrir(hija2);
    const r = await M.borrarCarpeta(n['Uno'].id);
    ok(r && r.ok, json(r));
    igual([tabsTxt(), M._in.trayCarpeta], [['*Bandeja', 'Dos'], null], 'tras borrar la de arriba');
    // la pestaña en uso se borra: pasa a la de su izquierda
    M._in.pestIr(M._in.pestLista()[1].id);
    const r2 = await M.borrarCarpeta(n['Dos'].id);
    ok(r2 && r2.ok, json(r2));
    igual([tabsTxt(), M._in.trayCarpeta], [['*Bandeja'], null], 'la pestaña en uso');
    igual(JSON.parse(W.localStorage.getItem('mesa-pestanas:' + CLIENTE)).tabs.length, 1, 'lo recordado');
  });

  prueba('C25', 'En el editor: las mismas pestañas, el mismo menú y el aviso de borrar encima del editor (D-076)', async () => {
    const n = await arbolTabs();
    await abrirEditor('r1');
    if (!ed().trOpen) accion('bandeja');
    const box = () => ed().el.querySelector('.lb-tray');
    await hasta(() => box().querySelector('.lb-tcarp'), 2000, 'las carpetas');
    ok(!box().querySelector('.cptab'), 'con una sola pestaña no hace falta enseñarlas');
    const tile = box().querySelector(`.lb-tcarp[data-id="${n['Uno'].id}"]`);
    clicDerecho(tile);
    ok(q('.cpmenu'), 'no sale el menú');
    const r = q('.cpmenu').getBoundingClientRect();
    ok(D.elementFromPoint(r.x + r.width / 2, r.y + 10).closest('.cpmenu'), 'el menú queda detrás del editor');
    itemMenu('Abrir en').click();
    await hasta(() => box().querySelector('.cptab'), 2000, 'las pestañas en el editor');
    igual([...box().querySelectorAll('.cptab button:not(.cpx)')].map(b => b.textContent), ['Bandeja', 'Uno'], 'las pestañas');
    igual(tabsTxt(), ['Bandeja', '*Uno'], 'las mismas de la mesa');
    accion('tr-pest', { id: 'fija' });
    igual(M._in.trayCarpeta, null, 'cambiar de pestaña');
    accion('tr-pcerrar', { id: M._in.pestLista()[1].id });
    igual(tabsTxt(), ['*Bandeja'], 'cerrar');
    // borrar desde el editor: visible y con el editor abierto
    clicDerecho(box().querySelector(`.lb-tcarp[data-id="${n['Dos'].id}"]`));
    itemMenu('Borrar').click();
    const b = await hasta(() => q('[data-act="carpeta-borrar"]'), 3000, 'el aviso');
    const rb = b.getBoundingClientRect();
    igual(D.elementFromPoint(rb.x + rb.width / 2, rb.y + rb.height / 2), b, 'el aviso queda detrás del editor');
    b.click();
    await hasta(() => !carp(n['Dos'].id), 4000, 'que se borre');
    await hasta(() => !box().querySelector(`.lb-tcarp[data-id="${n['Dos'].id}"]`), 2000, 'que salga del cajón');
    ok(M.libre.abierto(), 'se cerró el editor');
    M.libre.cerrar();
  });

  // ---------- mover, copiar y pegar (D-077) ----------
  const conCmd = el => { el.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true })); };
  const focoBandeja = () => q('.tray .tbody').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
  const focoFuera = () => q('.feed').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
  const teclaMesa = (key, o = {}) => D.body.dispatchEvent(new W.KeyboardEvent('keydown', { key, metaKey: !!o.meta, shiftKey: !!o.shift, bubbles: true, cancelable: true }));
  const titem = f => q(`.tgrid .titem[data-file="${f}"]`), tile = id => q(`.tcarpeta[data-id="${id}"]`);
  const arbolMover = async () => {
    await tablero([pub(1), pub(2)]);
    const r = await ui().subir([
      { path: ['A'], file: await foto('c26-1.jpg', 300, 400) }, { path: ['A'], file: await foto('c26-2.jpg', 300, 400) }, { path: ['A'], file: await foto('c26-3.jpg', 300, 400) },
      { path: ['A', 'Sub'], file: await foto('c26-4.jpg', 300, 400) }, { path: ['B'], file: await foto('c26-5.jpg', 300, 400) },
    ], null, { sinAviso: true });
    ok(r && !r.parada, json(r));
    await M.flush();
    return porNombre();
  };

  prueba('C26', '⌘+clic en la bandeja de la mesa: elige y quita fotos y carpetas, se marcan; un clic sin ⌘ y Esc vacían; solo sigue elegido lo que se ve (D-077, D-051)', async () => {
    const n = await arbolMover();
    await pulsar(`.tcarpeta[data-id="${n['A'].id}"]`);
    const [f1, f2] = n['A'].files;
    conCmd(titem(f1)); conCmd(titem(f2)); conCmd(tile(n['Sub'].id));
    igual(M._in.trayLote(), { files: [f1, f2], carpetas: [n['Sub'].id] }, 'lo elegido');
    igual(qa('.tgrid .elegida').length, 3, 'se marcan');
    ok(!q('.detail:not([hidden])'), '⌘+clic abrió la foto');
    ok(M._in.trayCarpeta === n['A'].id, '⌘+clic entró en la carpeta');
    conCmd(titem(f1));
    igual(M._in.trayLote().files, [f2], '⌘+clic la quita');
    M._in.renderTray();
    igual(qa('.tgrid .elegida').length, 2, 'redibujar pierde la marca');
    teclaMesa('Escape');
    igual(M._in.trayLote(), { files: [], carpetas: [] }, 'Esc');
    conCmd(titem(f1));
    q('.tray .tbody .drop').click();
    igual(M._in.trayLote().files, [], 'un clic sin ⌘');
    conCmd(titem(f1));
    M._in.trayAbrir(null);
    igual(M._in.trayLote().files, [], 'cambiar de vista la deja elegida');
  });

  prueba('C27', 'Mover: fotos y carpetas a una carpeta, a una pestaña o a la raíz; sin bytes nuevos; ⌘Z y ⇧⌘Z; dentro de sí misma no; «Historias» no; las hermanas se juntan y sus pestañas las siguen (D-077)', async () => {
    const n = await arbolMover(), antes = await medida();
    const [f1, f2, f3] = n['A'].files, [f5] = n['B'].files;
    M._in.trayAbrir(n['A'].id);
    M._in.trayMover({ files: [f1, f2] }, n['B'].id);
    igual([carp(n['A'].id).files, carp(n['B'].id).files], [[f3], [f5, f1, f2]], 'a otra carpeta');
    igual(M.board().tray.includes(f1), true, 'board().tray');
    igual(await medida(), antes, 'mover escribió');
    // ⌘Z: un paso
    await M.flush();
    M._test.undo();
    igual([carp(n['A'].id).files.length, carp(n['B'].id).files.length], [3, 1], '⌘Z');
    M._test.redo();
    igual([carp(n['A'].id).files.length, carp(n['B'].id).files.length], [1, 3], '⇧⌘Z');
    await M.flush();
    // a la raíz
    M._in.trayAbrir(n['B'].id);
    M._in.trayMover({ files: [f5] }, null);
    igual(raiz(), [f5], 'a la raíz');
    ok(!carp(n['B'].id).files.includes(f5), 'sigue en la carpeta');
    // de la raíz a una carpeta
    M._in.trayAbrir(null);
    M._in.trayMover({ files: [f5] }, 'historias');
    igual([raiz(), hist().files], [[], [f5]], 'de la raíz a «Historias»');
    // a la raíz estando también en otra: lo dice
    await aCarpeta(n['A'].id, [await foto('c26-5.jpg', 300, 400)]);
    M._in.trayAbrir('historias'); M._in.clearToasts();
    M._in.trayMover({ files: [f5] }, null);
    ok(qa('.toast').some(t => t.textContent.includes('también en otra carpeta')), 'no avisa de que sigue en otra');
    igual(carp(n['A'].id).files.includes(f5), true, 'sigue en la otra');
    // carpetas
    M._in.trayAbrir(n['A'].id);
    M._in.trayMover({ carpetas: [n['Sub'].id] }, n['B'].id);
    igual(carp(n['Sub'].id).parent, n['B'].id, 'una carpeta a otra');
    M._in.trayAbrir(null);
    M._in.trayMover({ carpetas: [n['B'].id] }, n['Sub'].id);
    igual(carp(n['B'].id).parent, null, 'dentro de su hija');
    M._in.trayMover({ carpetas: [n['B'].id] }, n['B'].id);
    igual(carp(n['B'].id).parent, null, 'dentro de sí misma');
    M._in.clearToasts();
    M._in.trayMover({ carpetas: ['historias'] }, n['A'].id);
    igual(hist().parent, null, '«Historias» se movió');
    ok(qa('.toast').some(t => t.textContent.includes('se queda donde está')), 'no lo dice');
    // hermanas con el mismo nombre: se juntan, con sus hijas y sus pestañas
    const x = M.crearCarpeta('Dup', n['A'].id).id, y = M.crearCarpeta('Dup', n['B'].id).id;
    const [p] = await aCarpeta(x, [await foto('c27-p.jpg', 200, 300)]), [s] = await aCarpeta(y, [await foto('c27-s.jpg', 200, 300)]);
    M._in.pestNueva(y);
    M._in.pestIr('fija'); M._in.trayAbrir(n['B'].id);
    M._in.trayMover({ carpetas: [y] }, n['A'].id);
    ok(!carp(y), 'quedan dos con el mismo nombre');
    igual(carp(x).files.sort(), [p, s].sort(), 'juntas');
    igual(M._in.pestLista().find(q2 => q2.carpeta === x).nombre, 'Dup', 'la pestaña sigue a la carpeta');
    igual((await M.informeArchivos()).huerfanos, [], 'huérfanos');
  });

  prueba('C28', 'Copiar y pegar: el mismo archivo en dos carpetas, sin bytes ni repetir; carpetas enteras con sus hijas; ⌘Z; sobrevive a borrar el origen; dentro de sí misma no; a otro cliente no (D-077)', async () => {
    const n = await arbolMover(), [f1, f2] = n['A'].files, antes = await medida();
    M._in.trayCopiar({ files: [f1, f2] });
    M._in.trayPegar(n['B'].id);
    igual(carp(n['B'].id).files.slice(-2), [f1, f2], 'el mismo id');
    igual(carp(n['A'].id).files.includes(f1), true, 'copiar la quitó del origen');
    igual(await medida(), antes, 'copiar escribió');
    M._in.trayPegar(n['B'].id);
    igual(carp(n['B'].id).files.length, 3, 'se repitieron');
    // ⌘Z
    await M.flush();
    M._test.undo();
    igual(carp(n['B'].id).files.length, 1, '⌘Z de pegar');
    M._test.redo();
    igual(carp(n['B'].id).files.length, 3, '⇧⌘Z de pegar');
    await M.flush();
    // carpeta entera
    M._in.trayCopiar({ carpetas: [n['A'].id] });
    M._in.trayPegar(n['B'].id);
    const copia = M.board().carpetas.find(c => c.name === 'A' && c.parent === n['B'].id), hija = M.board().carpetas.find(c => c.name === 'Sub' && c.parent === copia.id);
    ok(copia && hija && copia.id !== n['A'].id, 'la copia y su hija');
    igual([copia.files, hija.files], [n['A'].files, n['Sub'].files], 'sus fotos');
    ok(!copia.fija, 'copia rara');
    igual(await medida(), antes, 'copiar la carpeta escribió');
    // dentro de sí misma: ni de la original en su hija ni en ella
    M._in.clearToasts();
    M._in.trayCopiar({ carpetas: [n['A'].id] });
    const n0 = M.board().carpetas.length;
    M._in.trayPegar(n['A'].id); M._in.trayPegar(n['Sub'].id);
    igual(M.board().carpetas.length, n0, 'se copió dentro de sí misma');
    ok(qa('.toast').some(t => t.textContent.includes('dentro de sí misma')), 'no lo dice');
    // en la raíz: las fotos no; una carpeta sí; «Historias» se copia como carpeta normal
    M._in.trayCopiar({ files: [f1] }); M._in.clearToasts();
    M._in.trayPegar(null);
    ok(!raiz().includes(f1) && qa('.toast').some(t => t.textContent.includes('se pegan en una carpeta')), 'una foto en la raíz');
    M._in.trayCopiar({ carpetas: ['historias'] });
    M._in.trayPegar(n['A'].id);
    const cH = M.board().carpetas.find(c => c.name === 'Historias' && c.parent === n['A'].id);
    ok(cH && !cH.fija && cH.id !== 'historias', 'la copia de «Historias»');
    // de la raíz a una carpeta: pasa a ella
    const [r0] = await M.addFiles([await foto('c28-r.jpg', 200, 300)]);
    M._in.trayCopiar({ files: [r0] }); M._in.trayPegar(n['B'].id);
    igual(raiz().includes(r0), false, 'sigue suelta en la raíz');
    // copiada a «Historias», sobrevive al borrar su origen
    M._in.trayCopiar({ files: [f1] }); M._in.trayPegar('historias');
    const rec = await M._test.fileRec(f1);
    await M.borrarCarpeta(copia.id); await M.borrarCarpeta(n['B'].id); const r = await M.borrarCarpeta(n['A'].id);
    ok(r && r.ok, json(r));
    igual(await M._test.fileRec(f1), rec, 'la de «Historias» tras borrar su origen');
    ok(hist().files.includes(f1), 'salió de «Historias»');
    ok(!(await M._test.fileRec(f2)), 'la otra sigue');
    igual((await M.informeArchivos()).huerfanos, [], 'huérfanos');
    // a otro cliente, nada
    M._in.trayCopiar({ files: [f1] });
    await M.flush();
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(1)], past: [], force: true });
    M._in.clearToasts();
    const r2 = M._in.trayPegar('historias');
    ok(r2.error, 'pegó en otro cliente');
    igual(hist().files, [], 'en la bandeja de otro cliente');
    ok(qa('.toast').some(t => t.textContent.includes('otro cliente')), 'no lo dice');
    ok(!M._in.trayPuedePegar(), 'el menú dejaría pegar');
  });

  prueba('C29', '⌘C / ⌘V solo con lo último pulsado en la bandeja y algo elegido, también en el editor, sin tocar su copiar y pegar (D-077)', async () => {
    const n = await arbolMover(), [f1] = n['A'].files;
    M._in.trayAbrir(n['A'].id);
    conCmd(titem(f1));
    focoFuera();
    teclaMesa('c', { meta: true });
    ok(!M._in.trayClip, 'copió con lo último pulsado fuera');
    focoBandeja();
    teclaMesa('c', { meta: true });
    igual(M._in.trayClip && M._in.trayClip.files, [f1], '⌘C');
    M._in.trayAbrir(n['B'].id);
    focoFuera();
    teclaMesa('v', { meta: true });
    igual(carp(n['B'].id).files.includes(f1), false, 'pegó con lo último pulsado fuera');
    focoBandeja();
    teclaMesa('v', { meta: true });
    igual(carp(n['B'].id).files.includes(f1), true, '⌘V');
    // escribiendo no actúa
    await M.flush();
    M.carpetasUI.accion('cp-nueva');   // «Nueva carpeta…» del clic derecho de la bandeja (D-158)
    const inp = await hasta(() => q('#cp-nombre'), 2000, 'el campo');
    const antes = carp(n['B'].id).files.length;
    inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'v', metaKey: true, bubbles: true, cancelable: true }));
    igual(carp(n['B'].id).files.length, antes, 'actuó escribiendo');
    M._in.closeDetail();
    // ⌘Z de la mesa deshace el pegado hecho con teclas
    M._test.undo();
    igual(carp(n['B'].id).files.includes(f1), false, '⌘Z');
    await M.flush();
    // el editor: con una diapositiva, su ⌘C y su ⌘V siguen siendo suyos
    await abrirEditor('r1');
    if (!ed().trOpen) accion('bandeja');
    accion('sl-add'); await espera(50);
    M._in.trayAbrir(n['A'].id); await espera(30);
    const claveClip = M._in.trayClip;
    focoFuera();
    tecla('c', { meta: true });
    igual(M._in.trayClip, claveClip, '⌘C del editor tocó el portapapeles de la bandeja');
    // ⌘+clic en el cajón y ⌘C con el foco en él
    const box = ed().el.querySelector('.lb-tray');
    box.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
    const mini = await hasta(() => box.querySelector(`.lb-tph[data-f="${n['A'].files[1]}"]`), 2000, 'la miniatura');
    mini.dispatchEvent(new W.MouseEvent('click', { bubbles: true, metaKey: true }));
    tecla('c', { meta: true });
    igual(M._in.trayClip.files, [n['A'].files[1]], '⌘C en el cajón');
    M._in.trayAbrir(n['B'].id); await espera(30);
    box.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true }));
    tecla('v', { meta: true });
    igual(carp(n['B'].id).files.includes(n['A'].files[1]), true, '⌘V en el cajón');
    M.libre.cerrar();
  });

  prueba('C30', 'El clic derecho copia y pega: en una carpeta, en una foto y en un hueco de la bandeja; con la selección si se pulsa en ella (D-077)', async () => {
    const n = await arbolMover(), [f1, f2] = n['A'].files;
    await pulsar(`.tcarpeta[data-id="${n['A'].id}"]`);
    let m = clicDerecho(titem(f1));
    igual([...m.querySelectorAll('button')].map(b => b.childNodes[0].textContent), ['Copiar', 'Pegar', 'Nueva carpeta…', 'Subir carpeta…'], 'el menú de una foto');   // D-158
    ok(itemMenu('Pegar').disabled, 'pegar sin nada copiado');
    itemMenu('Copiar').click();
    igual(M._in.trayClip.files, [f1], 'copiar una foto');
    // con selección: si se pulsa en ella, toda; si no, solo esa
    conCmd(titem(f1)); conCmd(titem(f2));
    clicDerecho(titem(f2)); itemMenu('Copiar').click();
    igual(M._in.trayClip.files, [f1, f2], 'copiar lo elegido');
    M._in.traySoltar();
    await pulsar('.cpvolver');
    m = clicDerecho(tile(n['B'].id));
    ok(!itemMenu('Pegar').disabled && !itemMenu('Copiar').disabled, 'apagados');
    itemMenu('Pegar').click();
    igual(carp(n['B'].id).files.slice(-2), [f1, f2], 'pegar sobre una carpeta');
    igual(M._in.trayCarpeta, null, 'pegar cambió de vista');
    clicDerecho(tile(n['A'].id)); itemMenu('Copiar').click();
    igual(M._in.trayClip.carpetas, [n['A'].id], 'copiar una carpeta');
    await pulsar(`.tcarpeta[data-id="${n['B'].id}"]`);
    const hueco = q('.tray .tbody .drop');
    clicDerecho(hueco);
    igual([...q('.cpmenu').querySelectorAll('button')].map(b => b.childNodes[0].textContent), ['Pegar', 'Nueva carpeta…', 'Subir carpeta…'], 'el menú de un hueco');   // D-158
    itemMenu('Pegar').click();
    ok(M.board().carpetas.find(c => c.name === 'A' && c.parent === n['B'].id), 'pegar en un hueco');
    // sin nada copiado, en un hueco de la bandeja de la mesa sale el menú, con «Pegar» apagado (D-158)
    await M.flush();
    M._in.trayAbrir(null);
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(1)], past: [], force: true });
    clicDerecho(q('.tray .tbody .drop'));
    ok(q('.cpmenu') && [...q('.cpmenu').querySelectorAll('button')].find(b => b.childNodes[0].textContent === 'Pegar').disabled, 'en otro cliente se puede pegar');
    M.carpetasUI.cerrarMenu();
  });

  prueba('C31', 'Las fotos de carpeta van a publicaciones como las de la raíz: D-022 avisa, varias soltadas entran, una historia la usa con anillo y una colab la devuelve a su cliente y a su carpeta (D-069, D-077)', async () => {
    const col = { id: 'c31', name: 'COLLAB Noviembre 1', type: 'Foto', date: `${MES}-20T12:00:00.000+01:00` };
    await tablero([pub(1), pub(2), pub(3, 'Carrusel'), col]);
    const c = M.crearCarpeta('Usos').id;
    const fC = await foto('c31-a.jpg');
    const [a, b, d, e, g] = await aCarpeta(c, [fC, await foto('c31-b.jpg'), await foto('c31-c.jpg'), await foto('c31-d.jpg'), await foto('c31-e.jpg')]);
    M._in.trayAbrir(c);
    // D-022: ya usada avisa y pregunta
    M._test.place('r1', a);
    const p = M._test.addToSlot('r2', [a]);
    const h = await hasta(() => { const x = dialogo(); return x && x.querySelector('[data-act="repe"][data-m="usar"]') && x; }, 4000, 'el aviso de D-022');
    ok(/este mes/i.test(h.textContent), 'el aviso no dice su uso: ' + h.textContent);
    h.querySelector('.btn2[data-act="close"], [data-act="close"]').click();
    await espera(50); await p;
    igual(slot('r2').photos, [], 'cancelar');
    igual(M._in.bandejaVista({ carpeta: c, todas: true }).find(x => x.f === a).u, true, 'con ✓ en su carpeta');
    // volver a subir esa misma foto a una publicación también avisa
    const pr = M.addFiles([fC], 'r2');
    const h2 = await hasta(() => { const x = dialogo(); return x && x.querySelector('[data-act="repe"][data-m="usar"]') && x; }, 4000, 'el aviso al soltarla');
    h2.querySelector('[data-act="repe"][data-m="usar"]').click();
    await pr;
    igual(slot('r2').photos.length, 1, '«Usar igualmente»');
    // varias a un carrusel, con el lote de la mesa
    M._test.addToSlot('r3', [b, d]);
    await hasta(() => { const x = dialogo(); return slot('r3').photos.length === 2 || (x && x.querySelector('[data-act="addmode"]')); }, 3000, 'que entren');
    igual(slot('r3').photos, [b, d], 'varias en un carrusel');
    ok(!M.board().tray.includes(b), 'usada en board().tray');
    igual(carp(c).files.includes(b), true, 'salió de su carpeta');
    // historia: el anillo y borrar la carpeta la deja en la raíz
    const hid = M.hs.anadir(`${MES}-21`); M._in.S.historias.find(x => x.id === hid).libre = { slides: { r0: { els: [{ id: 'e1', t: 'foto', src: e }] } } }; M._in.save();
    await M.flush();
    await hasta(() => M._in.bandejaVista({ carpeta: c, todas: false }).find(x => x.f === e && x.h), 4000, 'el anillo de la historia');
    igual(M._in.bandejaVista({ carpeta: c, todas: false }).some(x => x.f === e), true, 'la de la historia sale de «Sin usar»');
    // colab: de la carpeta a la publicación compartida; vuelve a su cliente y a su carpeta
    M._test.place('c31', g);
    await M.flush();
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(9), col], past: [], force: true });
    igual(slot('c31').photos, [g], 'la colab en el otro cliente');
    M._test.unassign('c31');
    await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    ok(M.board().tray.includes(g), 'no volvió a su cliente');
    igual(M._in.bandejaVista({ carpeta: c, todas: false }).some(x => x.f === g), true, 'no volvió a su carpeta');
    igual(raiz().includes(g), false, 'salió suelta en la raíz');
  });

  prueba('C32', '⌘+clic del editor con fotos de carpeta: se eligen y se arrastran juntas a sus huecos, y mover desde el cajón va en la misma bandeja (D-051, D-077)', async () => {
    const [a, b, c2] = await conHuecos([HV('v1'), HV('v2', 0.5)], [V('c32a.jpg'), V('c32b.jpg'), V('c32c.jpg')]);
    const cid = M.crearCarpeta('En cajón').id;
    M._in.trayMover({ files: [a, b, c2] }, cid, null);
    M._in.trayAbrir(cid);
    await hasta(() => miniatura(a), 2000, 'la miniatura de la carpeta');
    conMeta(a); conMeta(b);
    igual(elegidas(), [a, b], '⌘+clic con fotos de carpeta');
    arrastrarDeBandeja(a, 0.2, 0.5);
    await hasta(() => (enCapa('v1', a) || enCapa('v2', a)) && (enCapa('v1', b) || enCapa('v2', b)), 4000, 'las dos a sus huecos');
    ok(carp(cid).files.includes(a) && carp(cid).files.includes(c2), 'salieron de su carpeta');
    M.libre.cerrar();
  });

  prueba('C33', 'En una ventana estrecha, una vista con solo carpetas no cuenta como vacía: las carpetas se ven y se puede entrar (D-075)', async () => {
    const n = await arbolMover(), fr = $('mesa'), w0 = fr.style.width;
    fr.style.width = '580px';
    try {
      await hasta(() => W.innerWidth <= 720, 2000, 'la ventana estrecha');
      M._in.renderTray();
      ok(!q('.tray').classList.contains('isempty'), 'con carpetas cuenta como vacía');
      const t = tile(n['A'].id);
      ok(t.getBoundingClientRect().height > 30 && t.getBoundingClientRect().width > 30, 'la carpeta no se ve');
      await pulsar(`.tcarpeta[data-id="${n['A'].id}"]`);
      igual(M._in.trayCarpeta, n['A'].id, 'no entra');
      M._in.trayAbrir(M.crearCarpeta('Vacía').id);
      ok(q('.tray').classList.contains('isempty') && W.getComputedStyle(q('.tray .drop')).display !== 'none', 'una carpeta vacía no invita a soltar');
      M._in.trayAbrir(null);
    } finally { fr.style.width = w0; }
  });

  // ---------- descargar fotos (D-083) ----------
  const clicCelda = (id, meta) => celda(id).dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, metaKey: !!meta }));
  const ventanaDl = () => q('.detail:not([hidden])[data-dlg="descargar"] .card');
  // la descarga, interceptada: {name, blob}; todo se restaura
  async function conDescarga(fn) {
    const A = W.HTMLAnchorElement.prototype, click = A.click; let cap = null;
    A.click = function () { if (this.download) cap = { name: this.download, href: this.href }; else click.call(this); };
    try { await fn(() => cap); } finally { A.click = click; }
    return cap ? { name: cap.name, blob: await (await fetch(cap.href)).blob() } : null;
  }
  async function descargarYa(opts = {}) {
    const d = await hasta(() => ventanaDl(), 3000, 'la ventana de descarga');
    if (opts.txt) d.querySelector(`input[name="dl-txt"][value="${opts.txt}"]`).click();
    if (opts.res) d.querySelector(`input[name="dl-res"][value="${opts.res}"]`).click();
    return conDescarga(async cap => { d.querySelector('[data-dl="ir"]').click(); await hasta(() => cap() || !ventanaDl(), 60000, 'la descarga'); await hasta(() => cap(), 3000, 'el archivo'); });
  }
  // un ZIP leído a mano: entradas {name, data, crc} por sus cabeceras locales, y el número del directorio final
  async function leerZip(blob) {
    const b = new Uint8Array(await blob.arrayBuffer()), v = new DataView(b.buffer), out = [], dec = new TextDecoder();
    let o = 0;
    while (v.getUint32(o, true) === 0x04034b50) {
      const crc = v.getUint32(o + 14, true), sz = v.getUint32(o + 18, true), n = v.getUint16(o + 26, true), x = v.getUint16(o + 28, true);
      igual([v.getUint16(o + 8, true), v.getUint32(o + 22, true)], [0, sz], 'una entrada comprimida');
      out.push({ name: dec.decode(b.subarray(o + 30, o + 30 + n)), data: b.slice(o + 30 + n + x, o + 30 + n + x + sz), crc });
      o += 30 + n + x + sz;
    }
    const e = b.length - 22; igual(v.getUint32(e, true), 0x06054b50, 'el final del ZIP');
    igual(v.getUint16(e + 10, true), out.length, 'las entradas del directorio central');
    for (const f of out) igual(await M.descargar._crc32(new W.Blob([f.data])), f.crc, 'el CRC de ' + f.name);
    return out;
  }
  const anchoDe = async data => { const bm = await W.createImageBitmap(new W.Blob([data], { type: 'image/jpeg' })); const r = [bm.width, bm.height]; bm.close(); return r; };

  prueba('B1', '⌘+clic en una casilla la elige o la quita sin abrirla; un clic sin ⌘, Esc u otro mes vacían la selección; «Descargar (n)» sale en la barra (D-083, D-077)', async () => {
    await tablero([pub(1), pub(2), pub(3), pub(4)]);
    await hasta(() => M.descargar, 4000, 'descargar.js');
    await poner('r1', [await foto('b1-a.jpg')]); await poner('r2', [await foto('b1-b.jpg')]); await poner('r3', [await foto('b1-c.jpg')]);
    // antes, ⌘+clic solo actuaba en la bandeja: una casilla se abría
    clicCelda('r1', true);
    ok(!dialogo(), '⌘+clic abrió la publicación');
    ok(celda('r1').classList.contains('dlsel'), 'la casilla elegida no se marca');
    ok(+W.getComputedStyle(celda('r1'), '::before').zIndex < +W.getComputedStyle(q('.detail')).zIndex, 'el marco de la elegida queda por encima de las ventanas');
    clicCelda('r3', true);
    igual(M.descargar.elegidas(), ['r1', 'r3'], 'las elegidas');
    igual(q('.bar [data-dl="abrir"]').textContent, 'Descargar (2)', 'el botón de la barra');
    clicCelda('r3', true);
    igual(M.descargar.elegidas(), ['r1'], '⌘+clic otra vez no la quita');
    ok(!celda('r3').classList.contains('dlsel'), 'la quitada sigue marcada');
    clicCelda('r4', true);
    igual(M.descargar.elegidas(), ['r1'], 'una publicación sin foto entra en la selección');
    // la marca sigue tras redibujar la cuadrícula
    M._in.renderFeed(); ok(celda('r1').classList.contains('dlsel'), 'redibujada, la casilla pierde su marca');
    // Esc la vacía
    tecla('Escape'); await espera(30);
    igual(M.descargar.elegidas(), [], 'Esc no vacía la selección');
    ok(!q('.bar [data-dl="abrir"]'), 'sin nada elegido sigue el botón');
    // un clic sin ⌘ hace lo de siempre y la vacía
    clicCelda('r1', true); clicCelda('r2', true);
    clicCelda('r2');
    await hasta(() => dialogo() && !q('.detail[data-dlg]'), 3000, 'la publicación abierta con un clic');
    igual(M.descargar.elegidas(), [], 'un clic sin ⌘ no vacía la selección');
    M._in.closeDetail();
    // la bandeja sigue eligiendo con ⌘+clic (D-077)
    const [f] = await M.addFiles([await foto('b1-d.jpg')]);
    await espera(50);
    const t = await hasta(() => q(`.tray .titem[data-file="${f}"]`), 3000, 'la foto en la bandeja');
    t.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }));
    ok(q(`.tray .titem[data-file="${f}"]`).classList.contains('elegida'), '⌘+clic en la bandeja dejó de elegir');
    igual(M.descargar.elegidas(), [], 'un ⌘+clic en la bandeja eligió una casilla');
    // otro mes vacía la selección
    clicCelda('r1', true); igual(M.descargar.elegidas(), ['r1'], 'elegida otra vez');
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-12', slots: [pub(1, 'Foto', 3, '2026-12')], past: [], force: true });
    igual(M.descargar.elegidas(), [], 'otro mes conserva la selección');
    await M.purge(`${CLIENTE}-2026-12`);
  });

  prueba('B2', 'La ventana de descarga: por fecha, de la más cercana a hoy a la más lejana; cada pieza en miniatura y marcada; de un reel, su portada; desmarcar cambia la cuenta (D-083)', async () => {
    await tablero([pub(1, 'Carrusel', 25), pub(2, 'Reel', 4), pub(3, 'Foto', 14)]);
    await hasta(() => M.descargar, 4000, 'descargar.js');
    await poner('r1', [await foto('b2-a.jpg'), await foto('b2-b.jpg'), await foto('b2-c.jpg')]);
    await poner('r2', [await foto('b2-d.jpg', 1080, 1920)]);
    await poner('r3', [await foto('b2-e.jpg')]);
    ['r1', 'r2', 'r3'].forEach(id => clicCelda(id, true));
    q('.bar [data-dl="abrir"]').click();
    const d = await hasta(() => ventanaDl(), 3000, 'la ventana');
    const lejos = id => Math.abs(Date.parse(slot(id).date) - Date.now());
    igual(qa('.dl-post').map(x => x.dataset.slot), ['r1', 'r2', 'r3'].sort((a, b) => lejos(a) - lejos(b)), 'el orden de las publicaciones');
    igual(qa('.dl-post[data-slot="r1"] .dl-pz input').map(i => i.checked), [true, true, true], 'las piezas del carrusel');
    igual(qa('.dl-post[data-slot="r2"] .dl-pz').map(x => x.textContent.trim()), ['Portada'], 'la pieza del reel');
    ok(qa('.dl-pz img').every(i => i.getAttribute('src')), 'una miniatura sin imagen');
    igual([!!d.querySelector('input[name="dl-txt"]'), d.querySelector('input[name="dl-res"]:checked').value], [false, 'orig'], 'las opciones de partida');   // sin piezas con textos, sin «Con textos / Solo la foto» (D-162)
    igual(qa('.dl-op .dl-ch span').map(x => x.textContent), ['Original', '1440', '1080'], 'las opciones');
    igual(q('.dl-res').textContent, '5 piezas · cliente-de-prueba-2026-11.zip', 'la cuenta');
    ok(q('.dl-prog').offsetParent === null, 'la barra de progreso se ve antes de descargar');
    q('.dl-post[data-slot="r1"] [data-dl="todas"]').click();
    igual(q('.dl-res').textContent, '2 piezas · cliente-de-prueba-2026-11.zip', '«Ninguna» no desmarca el carrusel');
    q('.dl-post[data-slot="r3"] .dl-pz input').click();
    igual(q('.dl-res').textContent, '1 pieza · un JPG', 'desmarcar una pieza');
    q('.dl-post[data-slot="r2"] .dl-pz input').click();
    ok(q('[data-dl="ir"]').disabled, 'sin nada marcado se puede descargar');
    M._in.closeDetail();
  });

  prueba('B3', 'Varias piezas van en un ZIP «cliente-AAAA-MM» sin compresión: nombres por fecha, publicación y pieza; el número de archivos; cada ancho (Original, 1440, 1080) (D-083)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Reel')]);
    await hasta(() => M.descargar, 4000, 'descargar.js');
    await poner('r1', [await foto('b3-a.jpg', 2000, 2500), await foto('b3-b.jpg', 2000, 2500)]);
    await poner('r2', [await foto('b3-c.jpg', 3000, 2000)]);   // la portada de un reel: 9:16 de una horizontal
    clicCelda('r1', true); clicCelda('r2', true);
    for (const [res, anchos] of [['orig', [2000, 2000, 1125]], ['1440', [1440, 1440, 1440]], ['1080', [1080, 1080, 1080]]]) {
      q('.bar [data-dl="abrir"]').click();
      const z = await descargarYa({ res });
      igual(z && z.name, 'cliente-de-prueba-2026-11.zip', 'el nombre del ZIP');
      const e = await leerZip(z.blob);
      const d1 = M._in.localDay(slot('r1').date), d2 = M._in.localDay(slot('r2').date);
      igual(e.map(x => x.name).sort(), [`${d1}_Carrusel-1.1_01.jpg`, `${d1}_Carrusel-1.1_02.jpg`, `${d2}_Reel-1.2_01.jpg`].sort(), 'los nombres de los archivos');
      const dims = {}; for (const x of e) dims[x.name] = await anchoDe(x.data);
      igual(e.map(x => dims[x.name][0]).sort((a, b) => b - a), anchos.slice().sort((a, b) => b - a), `los anchos con ${res}`);
      const reel = dims[`${d2}_Reel-1.2_01.jpg`]; cerca(reel[0] / reel[1], 9 / 16, 0.01, 'la portada del reel no sale en 9:16');
      igual(M.descargar.ultimo.piezas.length, 3, 'el número de piezas');
      ok(!ventanaDl(), 'la ventana no se cerró al terminar');
    }
    igual(M.descargar.elegidas(), ['r1', 'r2'], 'descargar vacía la selección');
  });

  prueba('B4', 'Una sola pieza se descarga como JPG con su nombre; en Original y sin recorte, el mismo archivo; «Solo la foto» quita textos y logos de una diapositiva del editor; Original de una diapositiva = lo que da su foto (D-083)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    await hasta(() => M.descargar, 4000, 'descargar.js');
    const orig = await foto('b4-a.jpg', 1200, 1500);
    const [f] = await poner('r1', [orig]);
    clicCelda('r1', true);
    q('.bar [data-dl="abrir"]').click();
    const j = await descargarYa();
    igual(j.name, `${M._in.localDay(slot('r1').date)}_Foto-1.1_01.jpg`, 'el nombre del JPG');
    ok(await bytesIguales(j.blob, orig), 'en Original y sin recorte no es el mismo archivo');
    // una diapositiva del editor con un texto: con y sin textos
    await poner('r2', [await foto('b4-b.jpg', 1600, 2000, '#20262c')]);
    await abrirEditor('r2');
    accion('add-txt');
    const t = compDe(0).els.find(e => e.t === 'texto'); Object.assign(t, { txt: 'TEXTO GRANDE', size: 0.12, color: '#ffffff', y: 0.42 });
    await aplicarEditor();
    const s = slot('r2'), fid = s.photos[0];
    ok(M._in.lComp(s, fid), 'la diapositiva no quedó en el editor');
    const con = await M.descargar._pieza(s, fid, { textos: true, ancho: '1080' }), sin = await M.descargar._pieza(s, fid, { textos: false, ancho: '1080' });
    const px = async b => { const bm = await W.createImageBitmap(b), c = D.createElement('canvas'); c.width = 108; c.height = Math.round(108 * bm.height / bm.width); const x = c.getContext('2d'); x.drawImage(bm, 0, 0, c.width, c.height); bm.close(); return x.getImageData(0, 0, c.width, c.height).data; };
    const dif = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return n / (a.length / 4); };
    const [pc, ps] = [await px(con.blob), await px(sin.blob)];
    ok(dif(pc, ps) > 2, 'con y sin textos salen iguales: ' + dif(pc, ps).toFixed(2));
    igual([con.w, sin.w], [1080, 1080], 'el ancho pedido');
    const sinT = { ...M._in.lComp(s, fid), els: M._in.lComp(s, fid).els.filter(e => e.t !== 'texto' && e.t !== 'logo') };
    ok(dif(ps, await px(await M.libre.pieza(sinT, 1080, 1350))) < 1.5, '«Solo la foto» no es la diapositiva sin textos ni logos');
    // Original de una diapositiva: el ancho al que su foto se dibuja 1:1 (la foto de 1600 a sangre)
    const o = await M.descargar._pieza(s, fid, { textos: true, ancho: 'orig' });
    igual(o.w, 1600, 'el ancho Original de la diapositiva');
    igual((await anchoDe(new Uint8Array(await o.blob.arrayBuffer())))[0], 1600, 'el JPEG Original de la diapositiva');
  });

  prueba('B5', 'Con una foto de 24 MP: una pieza cada vez, con barra de progreso, sin colgar la página; Original sin ampliar (D-083)', async () => {
    await tablero([pub(1, 'Reel'), pub(2)]);
    await hasta(() => M.descargar, 4000, 'descargar.js');
    await poner('r1', [await foto('b5-24mp.jpg', 6000, 4000, '#6d5a43')]);
    await poner('r2', [await foto('b5-b.jpg', 4000, 6000, '#2f4b3a')]);
    clicCelda('r1', true); clicCelda('r2', true);
    q('.bar [data-dl="abrir"]').click();
    const d = await hasta(() => ventanaDl(), 3000, 'la ventana');
    let hueco = 0, t = performance.now(), visto = false;
    const iv = W.setInterval(() => { const n = performance.now(); hueco = Math.max(hueco, n - t); t = n; const p = q('.dl-prog'); if (p && !p.hidden && /Pieza \d de 2/.test(p.textContent)) visto = true; }, 30);
    let z;
    try { z = await descargarYa(); } finally { W.clearInterval(iv); }
    ok(visto, 'no se vio la barra de progreso');
    ok(hueco < 2500, `la página se colgó ${Math.round(hueco)} ms`);
    const e = await leerZip(z.blob), dims = await Promise.all(e.map(x => anchoDe(x.data)));
    igual(dims.map(x => x.join('×')).sort(), ['2250×4000', '4000×5000'].sort(), 'Original: la portada 9:16 de la de 24 MP y la 4:5 de la vertical, sin ampliar');
  });

  prueba('B6', 'Cancelar a media descarga no guarda nada (D-083)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await hasta(() => M.descargar, 4000, 'descargar.js');
    await poner('r1', [await foto('b6-a.jpg', 3000, 3750), await foto('b6-b.jpg', 3000, 3750), await foto('b6-c.jpg', 3000, 3750), await foto('b6-d.jpg', 3000, 3750)]);
    clicCelda('r1', true);
    q('.bar [data-dl="abrir"]').click();
    const d = await hasta(() => ventanaDl(), 3000, 'la ventana');
    d.querySelector('input[name="dl-res"][value="1080"]').click();
    const C = W.HTMLCanvasElement.prototype, toBlob = C.toBlob;   // cada pieza tarda medio segundo: da tiempo a cancelar
    C.toBlob = function (cb, ...a) { toBlob.call(this, b => setTimeout(() => cb(b), 500), ...a); };
    const r = await conDescarga(async cap => {
      d.querySelector('[data-dl="ir"]').click();
      await hasta(() => /Pieza 2 de 4/.test(q('.dl-pt') ? q('.dl-pt').textContent : ''), 20000, 'la segunda pieza');
      d.querySelector('.card > .x').click();   // sin «Cancelar»: la × (D-155)
      await espera(2500);
      ok(!cap(), 'se descargó tras cancelar');
    }).finally(() => { C.toBlob = toBlob; });
    igual(r, null, 'se guardó un archivo');
    ok(qa('.toast').some(x => /cancelada/.test(x.textContent)), 'no se avisa de la cancelación');
  });

  // =====================================================================================================
  // Pasos del mes: la barra del calendario (D-084)
  // =====================================================================================================
  const pasoAct = () => { const e = q('.side > .cal .cleg .cpaso.act'); return e ? e.textContent : null; };
  const pasoDe = () => M._in.pasoDe(M._in.S);
  const est = ids => ids.map(id => M._in.estadoDe(slot(id)));
  const nm = id => M._in.shortLabel(slot(id).name, slot(id).type);
  const lis = d => [...d.querySelectorAll(':scope > .cplist li')].map(li => li.textContent);
  const pasoGuardado = (m = MES) => (M.board().pasos || {})[m];   // el paso guardado de ese mes del tablero (D-119)
  // pulsa el paso siguiente k en la barra (D-192): su ventana, si sale (lo que frena el mes), o null
  async function pulsarPaso(k) {
    const b = await hasta(() => q(`.side > .cal .cleg button.cpaso[data-paso="${k}"]`), 3000, `el paso ${k} en la barra`);
    b.click(); await espera(60);
    return q('.detail:not([hidden])[data-dlg="paso"] .card');
  }
  const cerrarPaso = async () => { const x = q('.detail:not([hidden])[data-dlg="paso"] .x'); if (x) { x.click(); await espera(40); } };
  const lisCon = (d, re) => lis(d).every(t => re.test(t));
  // el caption elegido de una publicación, cambiado como al escribirlo: un paso de ⌘Z aparte (la Mesa junta los de menos de 2 s)
  const capEscrito = async (id, f) => { await espera(2100); const c = slot(id).caption; M._test.setSlot(id, { caption: { ...c, text: c.text.map((t, i) => i === c.pick ? f(t) : t) } }); M._in.changed(); };

  prueba('P1', 'La barra de pasos: el mes, en una pastilla negra, está en el paso de su publicación más atrasada; lo hecho y el actual no se pulsan, el siguiente sí, los posteriores no; un mes nuevo, en Por empezar; nada en «Vista cliente» (D-084, D-192)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await hasta(() => pasoAct() === 'Por empezar', 3000, 'Por empezar como paso actual');
    igual(qa('.side > .cal .cleg .cpaso').map(e => e.textContent), ['Por empezar', 'Captions', 'En revisión', 'Por programar', 'Programado', 'Publicado'], 'los pasos');
    igual(qa('.side > .cal .cleg .cpaso > i').map(e => e.className), ['edot e-empezar', 'edot e-captions', 'edot e-aprobar', 'edot e-aprobado', 'eico e-programado', 'eico e-publicado'], 'las marcas de los pasos');
    igual(qa('.side > .cal .cleg button.cpaso').map(e => e.dataset.paso), ['captions'], 'solo se pulsa el siguiente');
    igual(W.getComputedStyle(q('.side > .cal .cpaso.act')).backgroundColor, 'rgb(22, 17, 14)', 'el actual no va en una pastilla negra');   // Ink #16110E (D-131)
    await porAprobar(['r1', 'r2', 'r3'], 'p1'); M.setEstado(['r1', 'r2', 'r3'], 'aprobado');
    await hasta(() => pasoAct() === 'Por programar', 3000, 'Por programar con todo aprobado');
    igual(qa('.side > .cal .cleg button.cpaso').map(e => e.dataset.paso), ['programado'], 'lo que se pulsa');
    igual(qa('.side > .cal .cleg .cpaso.hecho').map(e => [e.tagName, e.textContent]), [['SPAN', 'Por empezar'], ['SPAN', 'Captions'], ['SPAN', 'En revisión']], 'lo hecho');
    igual(qa('.side > .cal .cleg .cpaso.fut').map(e => e.textContent), ['Publicado'], 'los posteriores');
    q('.side > .cal .cpaso.fut').click(); q('.side > .cal .cpaso.hecho').click(); q('.side > .cal .cpaso.act').click(); await espera(60);
    ok(!dialogo(), 'un paso hecho, el actual o uno posterior abrió algo');
    igual(pasoDe(), 'aprobado', 'pulsar lo hecho cambió el paso');
    M._in.root().classList.add('client');
    try { igual(W.getComputedStyle(q('.side > .cal .cleg')).display, 'none', 'la barra sale en «Vista cliente»'); } finally { M._in.root().classList.remove('client'); }
  });

  prueba('P2', 'El paso es el de la publicación más atrasada del mes, sin contar canceladas y con No aprobado como En revisión; el paso guardado ya no manda y se queda en el tablero sin tocarlo, también al pulsar la barra (D-192)', async () => {
    await tablero([pub(1), pub(2), pub(3), pub(4)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2', 'r3'], 'p2');
    igual(pasoDe(), 'empezar', 'con una publicación sin foto');
    M.setEstado('r4', 'cancelado');
    igual(pasoDe(), 'aprobar', 'una cancelada cuenta');
    M.setEstado(['r1', 'r2'], 'aprobado'); M.setEstado('r3', 'noaprobado');
    igual(pasoDe(), 'aprobar', 'No aprobado no cuenta como En revisión');
    M.setEstado('r3', 'aprobado');
    igual(pasoDe(), 'aprobado', 'con todo aprobado');
    M._in.S.pasos = { [MES]: 'publicado' }; M._in.changed(); await M.flush();
    igual(pasoDe(), 'aprobado', 'el paso guardado manda');
    await M.open(`${CLIENTE}-${MES}`);
    igual(pasoGuardado(), 'publicado', 'abrir el mes cambió el paso guardado');
    await hasta(() => pasoAct() === 'Por programar', 3000, 'la barra sigue al paso guardado');
    await pulsarPaso('programado'); await cerrarPaso(); await M.flush();
    igual(pasoGuardado(), 'publicado', 'pulsar la barra cambió el paso guardado');
  });

  prueba('P3', 'Pulsar el paso siguiente que llega solo (Captions) enseña lo que lo frena, por fecha y con su motivo, sin cambiar nada ni dejar paso de ⌘Z; Esc la cierra; con foto en todas, Captions llega solo (D-192)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await poner('r2', [await foto('p3-r2.jpg')]);
    await hasta(() => pasoAct() === 'Por empezar', 3000, 'Por empezar');
    const u0 = M._test.hist().undo;
    const d = await pulsarPaso('captions');
    ok(d, 'no sale lo que frena el mes');
    igual(d.querySelector('h3').textContent, 'Aún no pasa a Captions', 'el título');
    ok(/Llega solo cuando todas tengan foto/.test(d.querySelector('.xwhat').textContent), 'no dice cuándo llega');
    const l = lis(d);
    ok(l.length === 2 && l[0].startsWith(nm('r1')) && l[1].startsWith(nm('r3')) && lisCon(d, /· sin foto$/), 'lo que frena, por fecha: ' + json(l));
    ok(!d.querySelector('button:not(.x)'), 'la ventana pide confirmar');
    igual([M._test.hist().undo, pasoDe()], [u0, 'empezar'], 'pulsar cambió algo');
    tecla('Escape'); await espera(80);
    ok(!dialogo(), 'Esc no la cierra');
    for (const id of ['r1', 'r3']) await poner(id, [await foto(`p3-${id}.jpg`)]);
    await hasta(() => pasoAct() === 'Captions', 3000, 'Captions no llega solo');
  });

  prueba('P4', 'En revisión llega sola al elegir los captions, sin pasar «Revisar» en la barra; un caption elegido y vacío no cuenta: la publicación y el mes vuelven a Captions, y al escribirlo vuelven (D-192, D-086)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    const rv = M.revisar; let llamadas = 0;
    if (rv) M.revisar = (...a) => { llamadas++; return rv(...a); };
    try {
      await porAprobar(['r1', 'r2'], 'p4');
      await hasta(() => pasoAct() === 'En revisión', 3000, 'En revisión no llega sola');
      await pulsarPaso('aprobado'); await cerrarPaso();
      igual(llamadas, 0, '«Revisar» corrió en la barra');
      M._test.undo(); await espera(60);
      await capEscrito('r1', () => '   ');
      igual([M._in.estadoDe(slot('r1')), pasoDe()], ['captions', 'captions'], 'un caption elegido vacío cuenta');
      ok(M._in.capVacio(slot('r1')), 'no se sabe que está vacío');
      const d = await pulsarPaso('aprobar');
      ok(d && lis(d).length === 1 && lis(d)[0].startsWith(nm('r1')) && /· caption vacío$/.test(lis(d)[0]), 'lo que frena: ' + (d && json(lis(d))));
      await cerrarPaso();
      await capEscrito('r1', () => '1');   // los captions no van en el ⌘Z de la Mesa: se vuelve a escribir
      igual([M._in.estadoDe(slot('r1')), pasoDe()], ['aprobar', 'aprobar'], 'volver a escribirlo no los devuelve');
    } finally { if (rv) M.revisar = rv; }
  });

  prueba('P5', 'Pulsar «Por programar» aprueba las que están en revisión; la No aprobada y la retrasada a mano se quedan y frenan el mes, por fecha y con su motivo; es un paso de ⌘Z, que lo devuelve todo (D-192, D-085)', async () => {
    await tablero([pub(1), pub(2), pub(3), pub(4)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2', 'r3', 'r4'], 'p5');
    M.setEstado('r3', 'noaprobado');
    M.setEstado('r4', 'aprobado'); M.setEstado('r4', 'aprobar');
    ok(M._in.retenida(slot('r4')), 'r4 no está retrasada a mano');
    await hasta(() => pasoAct() === 'En revisión', 3000, 'En revisión');
    const u0 = M._test.hist().undo;
    const d = await pulsarPaso('aprobado');
    igual(est(['r1', 'r2', 'r3', 'r4']), ['aprobado', 'aprobado', 'noaprobado', 'aprobar'], 'lo que cambia');
    ok(d, 'no sale lo que frena');
    igual(d.querySelector('h3').textContent, 'Aún no pasa a Por programar', 'el título');
    ok(new RegExp(`^2 publicaciones pasan a Por programar: ${nm('r1')}, ${nm('r2')}\\. ⌘Z lo deshace\\.$`).test(d.querySelector('.xwhat').textContent), 'lo que cambia: ' + d.querySelector('.xwhat').textContent);
    const l = lis(d);
    ok(l.length === 2 && l[0].startsWith(nm('r3')) && /· No aprobado$/.test(l[0]) && l[1].startsWith(nm('r4')) && /· retrasada a mano$/.test(l[1]), 'lo que frena: ' + json(l));
    igual(M._test.hist().undo, u0 + 1, 'no es un paso de ⌘Z');
    await cerrarPaso();
    M._test.undo(); await espera(80);
    igual(est(['r1', 'r2', 'r3', 'r4']), ['aprobar', 'aprobar', 'noaprobado', 'aprobar'], '⌘Z no lo devuelve');
  });

  prueba('P6', 'Pulsar «Programado» pasa a Programado las fotos y los carruseles por programar; los reels se quedan y frenan el mes («reel: se programa a mano»); al marcarlos a mano, el mes pasa solo a Programado (D-192, D-087)', async () => {
    await tablero([pub(1), pub(2, 'Reel'), pub(3, 'Carrusel'), pub(4, 'Reel')]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2', 'r3', 'r4'], 'p6');
    M.setEstado(['r1', 'r2', 'r3', 'r4'], 'aprobado');
    await hasta(() => pasoAct() === 'Por programar', 3000, 'Por programar');
    const d = await pulsarPaso('programado');
    igual(est(['r1', 'r2', 'r3', 'r4']), ['programado', 'aprobado', 'programado', 'aprobado'], 'lo que cambia');
    ok(d && d.querySelector('h3').textContent === 'Aún no pasa a Programado', 'no sale lo que frena');
    ok(new RegExp(`^2 publicaciones pasan a Programado: ${nm('r1')}, ${nm('r3')}\\. ⌘Z lo deshace\\.$`).test(d.querySelector('.xwhat').textContent), 'lo que cambia: ' + d.querySelector('.xwhat').textContent);
    ok(lis(d).length === 2 && lisCon(d, /· reel: se programa a mano$/), 'lo que frena: ' + json(lis(d)));
    await cerrarPaso();
    await hasta(() => pasoAct() === 'Por programar', 3000, 'con los reels sin programar no sigue en Por programar');
    M.setEstado('r2', 'programado'); await espera(60);
    igual(pasoDe(), 'aprobado', 'con un reel sin programar');
    M.setEstado('r4', 'programado');
    await hasta(() => pasoAct() === 'Programado', 3000, 'al marcar los reels no pasa solo a Programado');
  });

  prueba('P7', 'Publicado llega solo cuando cada Programada pasa a su hora (D-120); pulsarlo antes solo enseña lo que lo frena; ya no se retrocede a mano (D-192)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2'], 'p7');
    M.setEstado(['r1', 'r2'], 'aprobado'); M.setEstado(['r1', 'r2'], 'programado');
    await hasta(() => pasoAct() === 'Programado', 3000, 'Programado');
    const d = await pulsarPaso('publicado');
    ok(d && /Llega solo cuando cada Programada pasa a su hora/.test(d.textContent) && lis(d).length === 2 && lisCon(d, /· sin publicar$/), 'lo que frena Publicado');
    igual(est(['r1', 'r2']), ['programado', 'programado'], 'pulsar Publicado cambió algo');
    await cerrarPaso();
    ok(!q('.side > .cal .cleg button.cpaso.hecho'), 'lo hecho se pulsa');
    relojEn('2026-11-05T10:00:00+01:00');
    try {
      await M._test.vencRevisar(false);
      await hasta(() => pasoAct() === 'Publicado', 3000, 'Publicado no llega solo');
      igual(est(['r1', 'r2']), ['publicado', 'publicado'], 'no pasaron a Publicado');
    } finally { relojVuelve(); }
  });

  prueba('P8', 'El paso guardado ya no manda pero se conserva: viaja en «⇅ Exportar» e «Importar» lo devuelve tal cual; la barra lo ignora (D-192, D-119, D-017)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    M._in.S.pasos = { [MES]: 'programado' }; M._in.changed(); await M.flush();
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    const b = d.boards.find(x => x.key === `${CLIENTE}-${MES}`);
    igual(b && b.pasos, { [MES]: 'programado' }, 'el paso no viaja');
    await sinMes(`${CLIENTE}-${MES}`);
    ok(!(await M.importData(d, { confirm: false })).error, 'no se importa');
    await M.open(`${CLIENTE}-${MES}`);
    igual(pasoGuardado(), 'programado', 'importar no devuelve el paso');
    await hasta(() => pasoAct() === 'Por empezar', 3000, 'la barra sigue al paso guardado');
  });

  prueba('P9', 'Sin nada que lo frene, pulsar «Por programar» lo hace y el mes pasa, con un aviso y sin ventana; un ⌘Z lo deshace entero (D-192)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2', 'r3'], 'p9');
    await hasta(() => pasoAct() === 'En revisión', 3000, 'En revisión');
    M._in.clearToasts();
    ok(!(await pulsarPaso('aprobado')), 'salió una ventana sin nada que frene');
    igual(est(['r1', 'r2', 'r3']), ['aprobado', 'aprobado', 'aprobado'], 'no se aprobaron');
    await hasta(() => pasoAct() === 'Por programar', 3000, 'el mes no pasa');
    ok(qa('.toast').some(t => /El mes pasa a Por programar: 3 publicaciones pasan a Por programar\. ⌘Z lo deshace\./.test(t.textContent)), 'el aviso: ' + qa('.toast').map(t => t.textContent).join(' | '));
    M._test.undo(); await espera(80);
    igual(est(['r1', 'r2', 'r3']), ['aprobar', 'aprobar', 'aprobar'], '⌘Z no las devuelve');
    await hasta(() => pasoAct() === 'En revisión', 3000, '⌘Z no devuelve el mes');
  });

  prueba('P10', 'El mes retrocede solo: cambiar el caption de una aprobada (vuelve a En revisión; deshecho el cambio, vuelve), quitar una foto (Por empezar; ⌘Z la devuelve) o una publicación nueva (D-192, D-082)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2'], 'p10'); M.setEstado(['r1', 'r2'], 'aprobado');
    await hasta(() => pasoAct() === 'Por programar', 3000, 'Por programar');
    await capEscrito('r1', t => t + ' cambiado');
    igual([est(['r1'])[0], pasoDe()], ['aprobar', 'aprobar'], 'cambiar el caption de una aprobada');
    await hasta(() => pasoAct() === 'En revisión', 3000, 'la barra no vuelve a En revisión');
    await capEscrito('r1', t => t.replace(' cambiado', ''));   // deshecho el cambio, vuelve a Aprobado (D-082)
    igual(pasoDe(), 'aprobado', 'deshacer el cambio del caption no la devuelve');
    M._test.unassign('r2', 0, true); await espera(60);
    igual(pasoDe(), 'empezar', 'quitar la foto');
    M._test.undo(); await espera(80);
    igual(pasoDe(), 'aprobado', '⌘Z no devuelve la foto');
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1), pub(2), pub(3)], past: [] });
    await hasta(() => M._in.S && M._in.S.slots.length === 3, 3000, 'la publicación nueva');
    igual([est(['r1', 'r2']), pasoDe()], [['aprobado', 'aprobado'], 'empezar'], 'una publicación nueva');
  });

  prueba('P11', 'Retrasar a mano: la retrasada cuenta en el estado al que se retrasó y el mes baja con ella; suelta, el mes vuelve; nunca a un estado posterior al de sus datos, ni con un caption vacío (D-085, D-192)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2'], 'p11'); M.setEstado(['r1', 'r2'], 'aprobado');
    await poner('r3', [await foto('p11-r3.jpg')]);
    igual(pasoDe(), 'captions', 'con una sin caption');
    igual(M.setEstado('r3', 'aprobar')[0].error, 'para ponerla en revisión le falta elegir el caption', 'se retrasó a un estado posterior');
    M._in.openDetail('r3', 0); await espera(80);
    const sel = q('.detail .essel');
    igual([...sel.options].slice(0, 3).map(o => [o.textContent, o.value, o.disabled]), [['Por empezar', 'empezar', false], ['Captions', '', false], ['En revisión', 'aprobar', true]], 'el selector en Captions');
    M._in.closeDetail();
    M.setEstado('r3', 'cancelado');
    igual(pasoDe(), 'aprobado', 'sin la de Captions');
    igual(M.setEstado('r2', 'empezar')[0].estado, 'empezar', 'no se retrasó');
    ok(M._in.retenida(slot('r2')), 'no queda retrasada a mano');
    await hasta(() => pasoAct() === 'Por empezar', 3000, 'el mes no baja con la retrasada');
    M.setEstado('r2', null);
    await hasta(() => pasoAct() === 'En revisión', 3000, 'suelta, el mes no vuelve');
    await capEscrito('r1', () => '');
    igual(M.setEstado('r1', 'aprobado')[0].error, 'para aprobarla su caption está vacío', 'se aprueba con el caption vacío');
  });

  prueba('P12', 'Una retrasada a mano no la mueve la barra: pulsar «Por programar» la deja en revisión y frena el mes con «retrasada a mano» (D-085, D-192)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2'], 'p12');
    M.setEstado('r2', 'aprobado'); M.setEstado('r2', 'aprobar');
    ok(M._in.retenida(slot('r2')), 'no queda retrasada a mano');
    const d = await pulsarPaso('aprobado');
    igual(est(['r1', 'r2']), ['aprobado', 'aprobar'], 'la barra movió la retrasada');
    ok(d && lis(d).length === 1 && lis(d)[0].startsWith(nm('r2')) && /· retrasada a mano$/.test(lis(d)[0]), 'lo que frena: ' + (d && json(lis(d))));
    await cerrarPaso();
  });

  prueba('P13', 'Exportar e importar conservan el retrasado (archivo v7); una mesa anterior no lo importa (D-085, D-017, D-060)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    await porAprobar(['r1', 'r2'], 'p13');
    igual(M.setEstado('r1', 'captions')[0].estado, 'captions', 'no se retrasó');
    await M.flush();
    const key = `${CLIENTE}-${MES}`;
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    igual(d.v, V_ARCHIVO, 'la versión del archivo');
    igual(d.boards.find(b => b.key === key).slots.find(x => x.id === 'r1').estado, { v: 'captions' }, 'el retraso en el archivo');
    await sinMes(key);
    const r = await M.importData(d, { confirm: false });
    ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(key);
    igual([M._in.estadoDe(slot('r1')), M._in.retrasada(slot('r1')), M._in.estadoDe(slot('r2'))], ['captions', true, 'aprobar'], 'el retraso importado');
    const v8 = JSON.parse(JSON.stringify(d)); v8.v = V_ARCHIVO + 1;
    const r8 = await M.importData(v8, { confirm: false });
    ok(r8 && r8.error && /más nueva/.test(r8.error), 'un archivo más nuevo entró: ' + json(r8));
  });

  prueba('P14', 'El contexto no decide el estado: con foto y sin contexto, Captions; con caption elegido, En revisión; la barra las aprueba sin contexto (D-086, D-192)', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.calendario, 4000, 'calendario.js');
    for (const id of ['r1', 'r2']) await poner(id, [await foto(`p14-${id}.jpg`)]);
    igual(est(['r1', 'r2']), ['captions', 'captions'], 'con foto y sin contexto no está en Captions');
    await hasta(() => pasoAct() === 'Captions', 3000, 'Captions');
    M.loadCaptions(['r1', 'r2'].map(slotId => ({ slotId, options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] })));
    ['r1', 'r2'].forEach(id => M._test.setSlot(id, { caption: { ...slot(id).caption, pick: 0 } }));
    igual(est(['r1', 'r2']), ['aprobar', 'aprobar'], 'con caption elegido y sin contexto no está en revisión');
    await hasta(() => pasoAct() === 'En revisión', 3000, 'En revisión');
    ok(!(await pulsarPaso('aprobado')), 'salió una ventana');
    igual(est(['r1', 'r2']), ['aprobado', 'aprobado'], 'la barra no las aprueba sin contexto');
  });

  // ---------- un paso por mes (D-119) ----------
  const DIC = '2026-12';
  // un tablero de noviembre y diciembre: r1 y r2 en noviembre, r3 y r4 en diciembre
  async function tableroDos() {
    await limpiar();
    const r = await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, months: 2, slots: [pub(1), pub(2), pub(3, 'Foto', 5, DIC), pub(4, 'Foto', 8, DIC)], past: [], force: true });
    ok(r && r.key === `${CLIENTE}-${MES}`, 'no se abrió el tablero de dos meses: ' + json(r));
    await hasta(() => M.calendario, 4000, 'calendario.js');
    return { key: r.key, nov: ['r1', 'r2'], dic: [`r3-${DIC}`, `r4-${DIC}`] };
  }
  const calMes = () => (q('.side > .cal .cmes') || {}).textContent;
  async function irMes(texto) {   // ‹ › hasta el mes del calendario que diga texto («Diciembre 2026»)
    for (let i = 0; i < 6 && calMes() !== texto; i++) {
      const a = ['Octubre 2026', 'Noviembre 2026', 'Diciembre 2026', 'Enero 2027'], k = a.indexOf(calMes()) < a.indexOf(texto) ? 'next' : 'prev';
      q(`.side > .cal [data-cal="${k}"]`).click(); await espera(30);
    }
    igual(calMes(), texto, 'el mes del calendario');
  }

  prueba('P19', 'Un tablero de dos meses: cada mes está en el paso de sus publicaciones y la barra es la del mes que enseña el calendario; pulsar en uno solo mueve las suyas, en un paso de ⌘Z (D-119, D-192)', async () => {
    const { nov, dic } = await tableroDos();
    await porAprobar([...nov, ...dic], 'p19');
    M.setEstado('r1', 'noaprobado');
    igual([M._in.pasoDe(M._in.S, MES), M._in.pasoDe(M._in.S, DIC)], ['aprobar', 'aprobar'], 'los pasos de cada mes');
    await irMes('Diciembre 2026');
    await hasta(() => pasoAct() === 'En revisión', 3000, 'En revisión en la barra de diciembre');
    const u0 = M._test.hist().undo;
    ok(!(await pulsarPaso('aprobado')), 'salió una ventana en diciembre');
    igual(est([...nov, ...dic]), ['noaprobado', 'aprobar', 'aprobado', 'aprobado'], 'pulsar en diciembre movió noviembre');
    igual([M._in.pasoDe(M._in.S, MES), M._in.pasoDe(M._in.S, DIC)], ['aprobar', 'aprobado'], 'los pasos tras pulsar');
    igual(M._test.hist().undo, u0 + 1, 'no es un paso de ⌘Z');
    await irMes('Noviembre 2026');
    await hasta(() => pasoAct() === 'En revisión', 3000, 'noviembre sigue en revisión');
    M._test.undo(); await espera(80);
    igual(est(dic), ['aprobar', 'aprobar'], '⌘Z no devuelve diciembre');
  });

  prueba('P20', 'Un tablero de varios meses con pasos guardados (también el de antes de la 3.91): ninguno manda, cada mes enseña el de sus publicaciones (D-119, D-192)', async () => {
    const { dic } = await tableroDos();
    M._in.S.pasos = { [MES]: 'publicado', [DIC]: 'programado' }; M._in.S.paso = 'aprobado'; M._in.changed();
    igual([M._in.pasoDe(M._in.S, MES), M._in.pasoDe(M._in.S, DIC)], ['empezar', 'empezar'], 'manda el paso guardado');
    await porAprobar(dic, 'p20');
    igual([M._in.pasoDe(M._in.S, MES), M._in.pasoDe(M._in.S, DIC)], ['empezar', 'aprobar'], 'cada mes, el de sus publicaciones');
    delete M._in.S.paso; M._in.changed();
  });

  prueba('P21', 'El ciclo anterior, de solo lectura, no lleva una barra que se pulse; con día de ciclo 15, el mes que solo enseña el final de un ciclo lleva la barra de ese ciclo (D-119)', async () => {
    await limpiar();
    const dia = d => `2026-${d}T12:00:00.000+01:00`;
    try {
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 15, slots: [{ id: 'c15a', name: 'Foto 1.1', type: 'Foto', date: dia('11-20') }, { id: 'c15b', name: 'Foto 1.2', type: 'Foto', date: dia('12-10') }], past: [], force: true });
      await hasta(() => M.calendario, 4000, 'calendario.js');
      await irMes('Noviembre 2026');
      await hasta(() => pasoAct() === 'Por empezar', 3000, 'Por empezar en noviembre');
      await irMes('Octubre 2026');
      ok(q('.side > .cal .cleg.ro') && !q('.side > .cal .cleg button.cpaso') && !pasoAct(), 'el ciclo anterior lleva una barra que se pulsa');
      igual(qa('.side > .cal .cleg .cpaso').length, 6, 'el ciclo anterior no lleva la leyenda de los pasos');
      await irMes('Diciembre 2026');
      await hasta(() => pasoAct() === 'Por empezar', 3000, 'diciembre (final del ciclo de noviembre) no lleva su barra');
      ok(q('.side > .cal .cleg button.cpaso[data-mes="2026-11"]'), 'la barra de diciembre no es la del ciclo de noviembre');
    } finally { await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 1, slots: [], past: [], force: true }); await limpiar(); }
  });

  prueba('P22', 'En un tablero de dos meses, lo que frena es solo de ese mes (D-119, D-192)', async () => {
    const { nov } = await tableroDos();
    await poner(nov[0], [await foto('p22-r1.jpg')]);
    await irMes('Noviembre 2026');
    await hasta(() => pasoAct() === 'Por empezar', 3000, 'Por empezar en noviembre');
    const d = await pulsarPaso('captions');
    ok(d && lis(d).length === 1 && lis(d)[0].startsWith(nm('r2')), 'lo que frena noviembre: ' + (d && json(lis(d))));
    await cerrarPaso();
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
