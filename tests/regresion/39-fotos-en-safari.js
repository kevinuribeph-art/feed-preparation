'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js

  // ---- fotos en gris en Safari (D-1212 a D-1214) ---- WebKit deja sin poder leerse una foto leída del disco cuando su ficha se vuelve a
  // guardar con ella o se borra. En el Chrome de la batería eso no pasa: aquí se cuenta cada foto leída del disco que iba a guardarse otra
  // vez tal cual (`fuera`), que tiene que ser ninguna; en WebKit (`wk2`) pasan igual, y además falla de verdad lo que falle
  async function comoSafari(fn) {
    const P = W.IDBObjectStore.prototype, o = { get: P.get, getAll: P.getAll, put: P.put }, de = new WeakSet(), fuera = [], leidas = new Map(), viejas = new WeakSet();   // viejas: leídas antes de volver a guardar su ficha, en Safari ya no se leen
    fuera.vieja = b => viejas.has(b);
    const anda = (v, f, r = '') => { if (v instanceof W.Blob) return f(v, r); if (Array.isArray(v)) v.forEach((x, i) => anda(x, f, r + '[' + i + ']')); else if (v && typeof v === 'object') for (const k of Object.keys(v)) anda(v[k], f, r + '.' + k); };
    const marca = q => { q.addEventListener('success', () => anda(q.result, b => de.add(b))); return q; };
    P.get = function (...a) { const q = marca(o.get.apply(this, a)), c = this.name + '|' + String(a[0]); q.addEventListener('success', () => anda(q.result, b => { if (!leidas.has(c)) leidas.set(c, []); leidas.get(c).push(b); })); return q; }; P.getAll = function (...a) { return marca(o.getAll.apply(this, a)); };
    P.put = function (v, ...a) { anda(v, (b, r) => { if (de.has(b)) fuera.push(this.name + r); }); const c = this.name + '|' + String(a[0]); (leidas.get(c) || []).forEach(b => viejas.add(b)); leidas.delete(c); return o.put.call(this, v, ...a); };
    const antes = M._test.copiaBytes ? M._test.copiaBytes(true) : null;
    try { return await fn(fuera); } finally { Object.assign(P, o); if (M._test.copiaBytes) M._test.copiaBytes(antes); }
  }
  const seLee = async b => b instanceof W.Blob && await b.arrayBuffer().then(x => x.byteLength === b.size, () => false);
  const sePinta = u => new Promise(r => { const i = new W.Image(); i.onload = () => r(i.naturalWidth > 4); i.onerror = () => r(false); i.src = u; });
  // los bytes de las fotos tardan `ms` en leerse (solo las que diga `cual`)
  const lento = (ms, cual = () => true) => { const P = W.Blob.prototype, a0 = P.arrayBuffer; P.arrayBuffer = async function () { if (cual(this)) await espera(ms); return a0.call(this); }; return () => { P.arrayBuffer = a0; }; };

  // una foto que ya no se puede leer, como la deja Safari: esos objetos, o las de `muerta` (ceros), las veces que se relean
  const sinLeer = (...objs) => { const P = W.Blob.prototype, a0 = P.arrayBuffer, rota = () => { throw new W.DOMException('rota', 'NotFoundError'); }; P.arrayBuffer = async function () { if (objs.includes(this)) rota(); const x = await a0.call(this); if (x.byteLength && !new Uint8Array(x)[0]) rota(); return x; }; return () => { P.arrayBuffer = a0; }; };
  const muerta = n => new W.Blob([new Uint8Array(n)], { type: 'image/jpeg' });

  prueba('JT623', 'En Safari, abrir una publicación cuya foto baja de la nube y cerrarla no deja su casilla en gris (D-1212): la ficha se guarda otra vez con una copia de la miniatura, que se sigue leyendo; y otra vez al cambiar arriba', async () => {
    await tablero([pub(1)]); const F = ftMundo(), id = 'fjt623', A = M._in.nubeAlmacen;
    try { await comoSafari(async fuera => {
      await ftEncender(F); const { rec, ref, refM, cw } = await ftBajada(F, id);
      M._test.setSlot('r1', { photos: [id] }); await M.flush(); M._in.soltarArchivo(id); await M.open(M.board().key);
      const img = () => celda('r1') && celda('r1').querySelector('img');
      await hasta(() => M.thumbBlobs[id] && M.thumbBlobs[id].size > 100 && img() && img().getAttribute('src') === M.files[id].thumbUrl, 15000, 'que baje la miniatura'); fuera.length = 0;
      M._in.openDetail('r1'); await hasta(() => M.blobs[id], 15000, 'que baje la foto al abrirla'); M._in.closeDetail(); await hasta(() => !dialogo(), 6000, 'que se cierre');
      igual(fuera, [], 'guarda otra vez fotos leídas del disco');
      let r = await M._in.idbGet('files', id); igual([await seLee(r.thumb), await seLee(r.blob), r.copia && r.copia.w], [true, true, cw], 'la miniatura o la foto no se leen después');
      await hasta(() => img() && img().getAttribute('src') === M.files[id].thumbUrl, 6000, 'la casilla con su miniatura'); await espera(2300);   // la dirección de antes ya se soltó
      ok(/^blob:/.test(img().getAttribute('src')) && await sePinta(img().getAttribute('src')), 'la casilla se queda en gris: ' + img().getAttribute('src').slice(0, 30));
      await A.aplicar({ escribir: [{ a: 'files', k: id, valor: { ...rec, de: CLIENTE, blob: ref, thumb: r.thumb }, v: 2, o: 2 }], refs: [ref, refM] });
      r = await M._in.idbGet('files', id); igual([r.de, await seLee(r.thumb), await seLee(r.blob), !!r.copia, fuera.join()], [CLIENTE, true, true, true, ''], 'lo que baja cambiado deja la foto sin leer');
    }); } finally { if (dialogo()) M._in.closeDetail(); await ftFin([id]); }
  });

  prueba('JT634', 'En Safari, soltar el original de una foto de la que aquí solo había su copia no la deja en gris en la bandeja (D-1212): la miniatura que se enseña es la que quedó guardada', async () => {
    await tablero([pub(1)]); const F = ftMundo(), id = 'fjt634', f = await foto('jt634.jpg', 3200, 2000);
    try { await comoSafari(async fuera => {
      await ftEncender(F); await ftBajada(F, id, { w: 3200, h: 2000, nombre: f.name, tam: f.size, sha: await ftHuella(f) }); await M._in.loadThumbs([id]); M._in.S.tray.unshift(id); M._in.changed(); await M.flush();
      await hasta(() => M.thumbBlobs[id] && M.thumbBlobs[id].size > 100, 15000, 'que baje la miniatura'); await M._in.getBlob(id); await hasta(async () => ((await M._in.idbGet('files', id)) || {}).copia, 15000, 'que baje la copia'); const antes = M.thumbBlobs[id]; fuera.length = 0;
      await M.addFiles([f]); await M.flush(); const r = await M._in.idbGet('files', id); igual([!!r.copia, r.blob.size, await seLee(r.thumb), fuera.join()], [false, f.size, true, ''], 'el original no volvió bien');
      ok(M.thumbBlobs[id] !== antes && !fuera.vieja(M.thumbBlobs[id]) && await seLee(M.thumbBlobs[id]) && await sePinta(M.files[id].thumbUrl), 'enseña la miniatura de antes de guardar');
    }); } finally { M._in.S.tray = M._in.S.tray.filter(x => x !== id); M._in.changed(); await M.flush(); await ftFin([id]); }
  });

  prueba('JT624', 'En Safari, una ficha con fotos se puede guardar las veces que haga falta, duplicar, borrar y devolver sin perder sus fotos (D-1212): las de la Mesa, las de las sesiones y los PDF; un archivo sigue siendo el mismo archivo', async () => {
    await tablero([pub(1)]); const X = M._in, ids = ['fjt624a', 'fjt624b'];
    try { await comoSafari(async fuera => {
      const b = await foto('jt624.jpg', 900, 600);   // en cada ficha, la suya: Safari no suelta una que esté también en otra
      for (const [a, rec] of [['files', { name: 'jt624.jpg', size: b.size, type: b.type, w: 900, h: 600, blob: b, thumb: await ftJpeg(90, 60) }], ['tfotos', { id: ids[0], w: 900, h: 600, blob: await foto('s.jpg', 900, 601), mini: await ftJpeg(90, 61) }], ['cfacturas', { id: ids[0], nombre: 'a.pdf', blob: await ftJpeg(90, 62) }]]) {
        const otros = r => Object.keys(r).filter(k => r[k] instanceof W.Blob), bien = async k => { const r = await X.idbGet(a, k); return !!r && (await Promise.all(otros(r).map(z => seLee(r[z])))).every(Boolean); };
        await X.idbPut(a, ids[0], rec);
        for (let i = 0; i < 3; i++) await X.idbPut(a, ids[0], { ...(await X.idbGet(a, ids[0])), vez: i });
        ok(await bien(ids[0]), `${a}: guardada tres veces, no se lee`);
        const leida = await X.idbGet(a, ids[0]); await X.idbPut(a, ids[1], { ...leida, otra: 1 });
        await X.xfer.tx(a, 'readwrite', s => s.delete(ids[0])); ok(await bien(ids[1]), `${a}: la duplicada no se lee al borrar la primera`);
        if (a === 'files') { const f = (await X.idbGet(a, ids[1])).blob; igual([f instanceof W.File, f.name, f.type, f.size, f.lastModified], [true, 'jt624.jpg', b.type, b.size, b.lastModified], 'el archivo cambió'); igual(await ftHuella(f), await ftHuella(b), 'sus bytes cambiaron'); }
      }
      igual(fuera, [], 'guarda otra vez fotos leídas del disco');
    }); } finally { for (const a of ['files', 'tfotos', 'cfacturas']) await X.xfer.tx(a, 'readwrite', s => ids.forEach(k => s.delete(k))); }
  });

  prueba('JT625', 'En Safari, una tarea con foto se cambia dos veces, se borra y vuelve con ⌘Z con su foto entera (D-1214); dos cambios seguidos quedan en su orden aunque el primero aún copie la suya', async () => {
    await tablero([pub(1)]); const P = M.personal._p, X = M._in; let id = null, suelta = null;
    try { await comoSafari(async fuera => {
      const t = await M.personal.tarea({ txt: 'Con foto JT625' }); id = t.id; const g = await M.personal._test.rebajar(await foto('jt625.jpg', 800, 600));
      await P.cambiar(id, x => { x.fotos = [g]; return x; }); await P.cargarTK(); fuera.length = 0;   // como tras recargar: lo que hay en pantalla viene del disco
      const disco = async () => { const r = await X.idbGet('tareas', id); return r && { txt: r.txt, n: (r.fotos || []).length, bien: (await Promise.all((r.fotos || []).flatMap(f => [seLee(f.blob), seLee(f.mini)]))).every(Boolean) }; };
      for (const txt of ['Uno', 'Dos', 'Tres']) { await P.cambiar(id, x => { x.txt = txt; return x; }); igual(await disco(), { txt, n: 1, bien: true }, 'tras el cambio «' + txt + '»'); }
      await P.cargarTK(); await P.borrar(id); igual(await disco(), undefined, 'no se borró'); await P.deshacer(); igual(await disco(), { txt: 'Tres', n: 1, bien: true }, '«Deshacer» no la devuelve entera');
      igual(fuera, [], 'guarda otra vez fotos leídas del disco');
      await P.cargarTK(); suelta = lento(300, b => b.size > 2000);
      const a = P.cambiar(id, x => { x.txt = 'El primero'; return x; }), b = P.cambiar(id, x => { x.txt = 'El último'; delete x.fotos; return x; }); await Promise.all([a, b]); suelta(); suelta = null;
      igual(await disco(), { txt: 'El último', n: 0, bien: true }, 'el primero se escribió encima del último');
    }); } finally { if (suelta) suelta(); if (id) await X.xfer.tx('tareas', 'readwrite', s => s.delete(id)); await P.cargarTK(); }
  });

  prueba('JT626', 'Mientras se copian los bytes de una foto, nada se pisa (D-1212): lo que cambió en su ficha se queda al llegar la foto, y lo que Kevin escribe mientras baja algo de la nube espera y queda encima', async () => {
    await tablero([pub(1)]); const F = ftMundo(), id = 'fjt626', X = M._in, A = X.nubeAlmacen; let suelta = null;
    try { await comoSafari(async fuera => {
      await ftEncender(F); const { ref, refM, copia } = await ftBajada(F, id), mini = F.arch.get(refM.ruta);
      await A.ponerArchivo('files', id, 'el valor.thumb', refM.sha256, mini, null);
      suelta = lento(400, b => b.size === mini.size); const p = A.ponerArchivo('files', id, 'el valor.blob', ref.sha256, copia, { w: 10, h: 10 }); await espera(120);
      await X.diario.sinDiario('files', 'readwrite', s => { const g = s.get(id); g.onsuccess = () => s.put({ ...g.result, thumb: new W.Blob([mini], { type: mini.type }), de: 'mientras' }, id); }); await p; suelta(); suelta = null;
      let r = await X.idbGet('files', id); igual([r.de, r.blob instanceof W.Blob, await seLee(r.thumb), !!r.copia], ['mientras', true, true, true], 'se perdió lo que cambió mientras');
      const t = { id: 'tjt626', tipo: 'tarea', txt: 'Antes', fotos: [{ id: 'f1', w: 1, h: 1, blob: copia, mini }] }; await X.idbPut('tareas', t.id, t); const aqui = await X.idbGet('tareas', t.id); fuera.length = 0;
      suelta = lento(400, b => b.size === mini.size); let acabo = false;
      const baja = A.aplicar({ escribir: [{ a: 'tareas', k: t.id, valor: { ...aqui, txt: 'De la nube' }, v: 1, o: 9 }] }).then(() => { acabo = true; }); await espera(80);
      const escribe = X.xfer.tx('tareas', 'readwrite', s => s.put({ ...t, txt: 'De Kevin' }, t.id)).then(() => acabo); igual(await escribe, true, 'lo de Kevin no esperó'); await baja; suelta(); suelta = null;
      r = await X.idbGet('tareas', t.id); igual([r.txt, await seLee(r.fotos[0].mini), fuera.join(), !!(await A.enDiario('tareas', t.id))], ['De Kevin', true, '', true], 'lo de la nube pisó lo de Kevin');
    }); } finally { if (suelta) suelta(); await X.diario.sinDiario('tareas', 'readwrite', s => s.delete('tjt626')); await ftFin([id]); }
  });

  prueba('JT627', 'Una miniatura que está guardada pero ya no se puede leer vuelve a bajar de la nube en vez de quedarse en gris (D-1213); si arriba no está, se pide tres veces como mucho y se queda el gris', async () => {
    await tablero([pub(1), pub(2)]); const F = ftMundo(), id = 'fjt627', no = 'fjt627b', otra = 'fjt627c', X = M._in, A = X.nubeAlmacen; let pide = 0, suelta = null;
    try {
      await ftEncender(F); const { refM, copia } = await ftBajada(F, id); await A.aplicar({ escribir: [], refs: [{ ...refM, a: 'files', k: id, donde: 'el valor.thumb' }] });   // como al bajar su página: se sabe qué hay arriba
      const mala = muerta(refM.tam), al = F.al.archivo; await X.diario.sinDiario('nube', 'readwrite', s => [id, otra].forEach(k => s.put({ sha256: refM.sha256 }, ['r', 'files', k, 'el valor.thumb'])));   // como lo apuntaba la Mesa de antes, sin su tamaño
      suelta = sinLeer();
      F.al.archivo = (...a) => { if (a[1] === refM.ruta) pide++; return al(...a); };
      await X.diario.sinDiario('files', 'readwrite', s => { s.put({ name: id + '.jpg', size: 9, type: 'image/jpeg', w: 600, h: 400, blob: copia, thumb: mala }, id); s.put({ name: no + '.jpg', size: 9, type: 'image/jpeg', w: 600, h: 400, blob: copia, thumb: mala }, no); s.put({ name: otra + '.jpg', size: 9, type: 'image/jpeg', w: 600, h: 400, blob: copia, thumb: muerta(777) }, otra); });
      M._test.setSlot('r1', { photos: [id] }); M._test.setSlot('r2', { photos: [no] }); await M.flush(); [id, no].forEach(k => X.soltarArchivo(k)); await M.open(M.board().key);
      const src = s => { const i = celda(s) && celda(s).querySelector('img'); return i ? i.getAttribute('src') || '' : ''; };
      await hasta(async () => /^blob:/.test(src('r1')) && await sePinta(src('r1')), 15000, 'que la miniatura perdida vuelva');
      const r = await X.idbGet('files', id); igual([await seLee(r.thumb), r.blob.size, pide], [true, copia.size, 1], 'la ficha no quedó bien');
      await hasta(() => /^data:/.test(src('r2')), 6000, 'el gris de la que no está arriba'); const n = []; for (let i = 0; i < 5; i++) { n.push(X.NUBE.reponerMini(no)); await espera(60); }
      ok(n.filter(Boolean).length <= 2 && n[4] === false, 'se pide sin parar: ' + n); ok(/^data:/.test(src('r2')), 'el gris se fue sin foto');
      const p0 = pide; igual(X.NUBE.reponerMini(otra), true, 'no la pide'); await hasta(() => pide > p0, 6000, 'que baje'); await espera(200); igual((await X.idbGet('files', otra)).thumb.size, 777, 'puso la miniatura de otra foto');
    } finally { if (suelta) suelta(); await ftFin([id, no, otra]); }
  });

  prueba('JT628', 'Fuera de Safari no se copia nada (D-1212): la foto que se guarda es la misma que se leyó; y en Safari se copia solo lo leído del disco, no lo que entra', async () => {
    await tablero([pub(1)]); const X = M._in, id = 'fjt628', P = W.Blob.prototype, a0 = P.arrayBuffer; let n = 0;
    ok(M._test.copiaBytes, 'falta la pieza'); const antes = M._test.copiaBytes(); igual(antes, 'GestureEvent' in W, 'se copia donde no toca');
    try {
      P.arrayBuffer = function () { n++; return a0.call(this); }; const b = await ftJpeg(300, 200);
      for (const [v, quiere] of [[false, [0, 0]], [true, [0, 1]]]) {
        M._test.copiaBytes(v); n = 0; await X.idbPut('files', id, { name: 'x', blob: b, thumb: null }); const entra = n; n = 0; await X.idbPut('files', id, { ...(await X.idbGet('files', id)), v }); igual([entra, n], quiere, 'copias con ' + v);
      }
    } finally { P.arrayBuffer = a0; M._test.copiaBytes(antes); await X.diario.sinDiario('files', 'readwrite', s => s.delete(id)); await X.diario.vaciar(); }
  });

  // ---- lo que encontró la revisión ----
  prueba('JT629', 'Una foto que no se puede leer nunca deja su sitio a otra (D-1212): con cambios sin subir, o si lo que se sabe de arriba es de otro tamaño, se queda la de aquí; solo vuelve su referencia si es la misma', async () => {
    await tablero([pub(1)]); const X = M._in, A = X.nubeAlmacen, F = ftMundo(), k = 'tjt629', r = 'el valor.fotos[0].blob'; let suelta = null;
    try { await comoSafari(async () => {
      await ftEncender(F); const c = muerta(5000), A1 = 'a1'.repeat(32), C1 = 'c1'.repeat(32), sube = (tam, sha) => A.aplicar({ escribir: [], refs: [{ sha256: sha, tam, tipo: 'image/jpeg', ruta: `tareas/${sha}.jpg`, a: 'tareas', k, donde: r }] });
      const pide = async mini => { const x = await A.refDe('tareas', k, r, c, {}, mini); return x ? x.sha256.slice(0, 2) : null; };
      await sube(4000, A1); igual([await pide(), await pide(true)], [null, null], 'da la de otro tamaño');
      await sube(5000, A1); igual(await pide(), 'a1', 'no da la misma, sin cambios aquí');
      await X.idbPut('tareas', k, { id: k, tipo: 'tarea', txt: 'Con otra foto', fotos: [{ id: 'f1', w: 1, h: 1, blob: c, mini: await ftJpeg(20, 20) }] });
      igual([await A.enDiario('tareas', k), await pide(), await pide(true)], [true, null, null], 'con cambios sin subir, da la de antes');
      suelta = sinLeer(); await A.apartar([{ a: 'tareas', k, motivo: 'bajada' }]); suelta(); suelta = null;   // se pierde el turno con esa foto sin poder leerse
      const ap = (await A.sinSubir()).map(x => x.valor).find(v => v && v.id === k); ok(ap && ap.fotos[0].blob instanceof W.Blob && ap.fotos[0].blob.size === 5000, 'lo apartado no lleva la foto de aquí: ' + json(ap && ap.fotos[0].blob));
      await X.diario.vaciar(); await A.ponerHuella('tareas', k, r, { tam: 5000, tipo: 'image/jpeg', fecha: 0, sha256: C1 }); igual(await pide(), null, 'la de aquí no está arriba y da otra');
      await sube(5000, C1); igual(await pide(), 'c1', 'la de aquí, ya arriba');
    }); } finally { if (suelta) suelta(); await X.diario.sinDiario('tareas', 'readwrite', s => s.delete(k)); await ftFin([]); }
  });

  prueba('JT630', 'Cambiar una tarea con foto en Safari (D-1214): mientras copia su foto cuenta como una escritura en marcha, y perder el turno la espera; y si la foto que tenía ya no se lee porque su ficha se guardó por detrás, se toma la guardada', async () => {
    await tablero([pub(1)]); const P = M.personal._p, X = M._in; let id = null, suelta = null;
    try { await comoSafari(async fuera => {
      const t = await M.personal.tarea({ txt: 'Con foto JT630' }); id = t.id; const g = await M.personal._test.rebajar(await foto('jt630.jpg', 800, 600));
      await P.cambiar(id, x => { x.fotos = [g]; return x; }); await P.cargarTK(); fuera.length = 0;
      suelta = lento(250, b => b.size === g.blob.size); let acabo = false; const txv = []; const p = P.cambiar(id, x => { x.txt = 'Uno'; return x; }).then(() => { acabo = true; });
      await espera(40); while (!acabo) { txv.push(M._test.vv.estado().txv); await espera(20); } await p; suelta(); suelta = null;
      ok(txv.length > 4 && txv.slice(0, -1).every(n => n > 0), 'perder el turno no la esperaría: ' + txv);
      await P.cargarTK(); fuera.length = 0; suelta = sinLeer(...P.TK.get(id).fotos.flatMap(f => [f.blob, f.mini])); await P.cambiar(id, x => { x.txt = 'Dos'; return x; }); suelta(); suelta = null;   // las que tiene en memoria
      const r = await X.idbGet('tareas', id); igual([r.txt, r.fotos.length, await seLee(r.fotos[0].blob), await seLee(r.fotos[0].mini), fuera.join()], ['Dos', 1, true, true, ''], 'no tomó la guardada');
    }); } finally { if (suelta) suelta(); if (id) await X.xfer.tx('tareas', 'readwrite', s => s.delete(id)); await P.cargarTK(); }
  });

  prueba('JT631', 'Las fotos de una misma tarea que bajan a la vez se guardan una detrás de otra (D-1212): ninguna se queda sin leer', async () => {
    await tablero([pub(1)]); const X = M._in, A = X.nubeAlmacen, k = 'tjt631', N = 9; let suelta = null;
    try { await comoSafari(async fuera => {
      const bs = []; for (let i = 0; i < N; i++) bs.push(await ftJpeg(60 + i, 40)); const sh = await Promise.all(bs.map(ftHuella));
      await X.diario.sinDiario('tareas', 'readwrite', s => s.put({ id: k, tipo: 'tarea', txt: 'Muchas', fotos: bs.map((b, i) => ({ id: 'f' + i, blob: { __blob: 'pendiente', sha256: sh[i], tam: b.size, tipo: b.type, ruta: `tareas/${sh[i]}.jpg` } })) }, k));
      fuera.length = 0; suelta = lento(8); const l = await Promise.all(bs.map((b, i) => A.ponerArchivo('tareas', k, `el valor.fotos[${i}].blob`, sh[i], b, null))); suelta(); suelta = null;
      const r = await X.idbGet('tareas', k); igual([l.filter(Boolean).length, (await Promise.all(r.fotos.map(f => seLee(f.blob)))).filter(Boolean).length, fuera.join()], [N, N, ''], 'alguna se guardó otra vez sin su copia');
    }); } finally { if (suelta) suelta(); await X.diario.sinDiario('tareas', 'readwrite', s => s.delete(k)); await X.diario.vaciar(); }
  });

  prueba('JT632', 'Cada escritura en su orden aunque una copie su foto (D-1212): la que llega después a la misma ficha queda encima, también un borrado; lo de Kevin espera a todo lo que baja, acabe antes lo que acabe; y una que no se lee deja la referencia que bajó', async () => {
    await tablero([pub(1)]); const X = M._in, A = X.nubeAlmacen, ids = ['fjt632', 'fjt632b', 'fjt632c'], T = ['tjt632a', 'tjt632b', 'tjt632c']; let suelta = null;
    const sin = (a, f) => X.diario.sinDiario(a, 'readwrite', f);
    try { await comoSafari(async fuera => {
      const gr = [await ftJpeg(300, 200), await ftJpeg(300, 210)], ficha = (b, n) => ({ name: n, size: b.size, type: b.type, w: 3, h: 2, lastModified: 1, blob: b, thumb: null });
      for (const k of ids) await X.idbPut('files', k, ficha(await ftJpeg(300, 200), 'antes')); fuera.length = 0; suelta = lento(150, b => b.size > 300);
      const v0 = await X.idbGet('files', ids[0]), p0 = X.idbPut('files', ids[1], { ...v0, name: 'la primera' }), p1 = X.idbPut('files', ids[1], ficha(gr[1], 'la segunda')); await Promise.all([p0, p1]); igual((await X.idbGet('files', ids[1])).name, 'la segunda', 'la primera cayó encima');
      const p2 = X.idbPut('files', ids[2], { ...v0, name: 'otra' }).catch(() => null), v1 = await X.idbGet('files', ids[1]), p3 = X.idbPut('files', ids[2], { ...v1, name: 'y otra' }), p4 = X.idbDel('files', ids[2]); await Promise.all([p2, p3, p4]); igual(await X.idbGet('files', ids[2]), undefined, 'lo borrado volvió'); suelta(); suelta = null;
      // lo que se aparta al perder el turno, y lo que vuelve con «Usar lo de aquí»
      await sin('tareas', async s => s.put({ id: T[0], tipo: 'tarea', txt: 'x', fotos: [{ id: 'f', blob: gr[0] }] }, T[0])); fuera.length = 0; await A.apartar([{ a: 'tareas', k: T[0], motivo: 'bajada', quitar: true }]);
      const ap = (await A.sinSubir()).map(x => x.valor).find(v => v && v.id === T[0]); ok(ap && await seLee(ap.fotos[0].blob), 'lo apartado no se lee'); await A.reponer('tareas', T[0], ap); igual([await seLee((await X.idbGet('tareas', T[0])).fotos[0].blob), fuera.join()], [true, ''], 'lo apartado o lo que vuelve se guarda sin su copia');
      // dos páginas a la vez, la de delante más lenta y al revés
      for (const [lenta, otra] of [[0, 1], [1, 0]]) {
        const ms = [ftJpeg(40, 30), ftJpeg(40, 33)], minis = await Promise.all(ms); for (let i = 0; i < 2; i++) await sin('tareas', s => s.put({ id: T[i], tipo: 'tarea', txt: 'x', fotos: [{ id: 'f', blob: minis[i] }] }, T[i]));
        const aqui = [await X.idbGet('tareas', T[0]), await X.idbGet('tareas', T[1])]; suelta = lento(300, b => b.size === minis[lenta].size); let fin = 0; const bajan = aqui.map((v, i) => A.aplicar({ escribir: [{ a: 'tareas', k: T[i], valor: { ...v, txt: 'nube' }, v: 1, o: 1 }] }).then(() => { fin++; }));
        await espera(60); const q = await X.xfer.tx('tareas', 'readwrite', s => s.put({ id: T[2], tipo: 'tarea', txt: 'Kevin' }, T[2])).then(() => fin); await Promise.all(bajan); suelta(); suelta = null; igual(q, 2, 'lo de Kevin no esperó a las dos (la lenta, la ' + lenta + '; la otra, la ' + otra + ')');
      }
      // y a una que empieza con lo suyo ya esperando: esa llevaba lo de antes de su cambio
      { const mi = await ftJpeg(40, 36); await sin('tareas', s => s.put({ id: T[0], tipo: 'tarea', txt: 'x', fotos: [{ id: 'f', blob: mi }] }, T[0])); const va = () => X.idbGet('tareas', T[0]), a1 = await va(), a2 = await va(); suelta = lento(250, b => b.size === mi.size); let fin = 0;
        const baja = v => A.aplicar({ escribir: [{ a: 'tareas', k: T[0], valor: { ...v, txt: 'nube' }, v: 1, o: 1 }] }).then(() => { fin++; }), b1 = baja(a1); await espera(50); const q = X.xfer.tx('tareas', 'readwrite', s => s.put({ id: T[0], tipo: 'tarea', txt: 'Kevin' }, T[0])).then(() => fin); await espera(50); const b2 = baja(a2);
        await Promise.all([b1, b2]); igual([await q, (await X.idbGet('tareas', T[0])).txt], [2, 'Kevin'], 'la segunda bajada pisó lo de Kevin'); suelta(); suelta = null; }
      // lo que bajó traía su referencia y la de aquí ya no se lee
      const m = muerta(4321), sh = 'd4'.repeat(32), ref = { sha256: sh, tam: 4321, tipo: 'image/jpeg', ruta: `tareas/${sh}.jpg` }; await sin('tareas', s => s.put({ id: T[0], tipo: 'tarea', txt: 'x', fotos: [{ id: 'f', blob: m }] }, T[0]));
      const v = await X.idbGet('tareas', T[0]), baja = e => A.aplicar({ escribir: [{ a: 'tareas', k: T[0], valor: { ...v, txt: 'nube' }, v: 2, o: 2 }], refs: [{ ...ref, ...e, a: 'tareas', k: T[0], donde: 'el valor.fotos[0].blob' }] });
      suelta = sinLeer(); await baja({}); let r = await X.idbGet('tareas', T[0]); igual([r.txt, r.fotos[0].blob.__blob, r.fotos[0].blob.sha256], ['nube', 'pendiente', sh], 'se guardó la que no se lee');
      await sin('tareas', s => s.put(v, T[0])); await baja({ trabajo: { sha256: 'e5'.repeat(32), tam: 9, tipo: 'image/jpeg', w: 1, h: 1 } }); r = await X.idbGet('tareas', T[0]); ok(r.fotos[0].blob instanceof W.Blob, 'un original que arriba es solo una copia dejó su sitio'); suelta(); suelta = null;
    }); } finally { if (suelta) suelta(); for (const k of T) await sin('tareas', s => s.delete(k)); for (const k of ids) await sin('files', s => s.delete(k)); await sin('nube', s => s.clear()); await X.diario.vaciar(); }
  });

  prueba('JT633', 'iPhone (D-1213): una foto cuya miniatura de memoria ya no se puede leer se dibuja con la guardada, en vez de quedarse en «Llega en un momento»', async () => {
    const id = 'fjt633'; await tablero([pub(1)]); const key = M.status().key, b = await foto('jt633.jpg', 900, 600), m = await ftJpeg(450, 300);
    try {
      await M._in.idbPut('files', id, { name: 'jt633.jpg', size: b.size, type: b.type, w: 900, h: 600, lastModified: 1, blob: b, thumb: m }); M._test.setSlot('r1', { photos: [id] }); await M.flush();
      await enMovilPagina(async () => {
        const N = M._in.NUBE, a0 = N.activa, c0 = W.createImageBitmap, malos = new WeakSet(); let fallos = 0; const im = () => W.document.querySelector(`#movil .car .lam img.mi[data-id="${id}"]`), pinta = q => hasta(() => im() && /^blob:/.test(im().getAttribute('src') || ''), 8000, 'que se dibuje la foto ' + q);
        W.createImageBitmap = function (x, ...z) { if (malos.has(x)) { fallos++; return Promise.reject(new W.DOMException('rota', 'InvalidStateError')); } return c0.call(W, x, ...z); };
        try {
          N.activa = true; aLaVista(); await irMovil(`#pub/${key}/r1`, '#movil .car .lam img.mi'); await pinta('al abrir');
          malos.add(M.thumbBlobs[id]); W.document.dispatchEvent(new W.CustomEvent('mesa-foto-llego', { detail: { id } }));   // se dibuja otra vez desde la de memoria, que ya no se lee
          await hasta(() => fallos > 0, 6000, 'que falle la de memoria'); await pinta('otra vez'); ok(!malos.has(M.thumbBlobs[id]), 'sigue con la que no se lee');
        } finally { N.activa = a0; W.createImageBitmap = c0; }
      });
    } finally { await M._in.diario.sinDiario('files', 'readwrite', s => s.delete(id)); M._in.soltarArchivo(id); await M._in.diario.vaciar(); }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
