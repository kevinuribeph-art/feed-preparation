'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js

  // ---- fotos en gris en Safari (D-1212 a D-1215) ---- WebKit deja sin poder leerse una foto leída del disco cuando su ficha se vuelve a
  // guardar con ella o se borra. En el Chrome de la batería eso no pasa: aquí se cuenta cada foto leída del disco que iba a guardarse otra
  // vez tal cual (`fuera`), que tiene que ser ninguna; en WebKit (`wk2`) pasan igual, y además falla de verdad lo que falle
  async function comoSafari(fn) {
    const P = W.IDBObjectStore.prototype, o = { get: P.get, getAll: P.getAll, put: P.put }, de = new WeakSet(), fuera = [];
    const anda = (v, f, r = '') => { if (v instanceof W.Blob) return f(v, r); if (Array.isArray(v)) v.forEach((x, i) => anda(x, f, r + '[' + i + ']')); else if (v && typeof v === 'object') for (const k of Object.keys(v)) anda(v[k], f, r + '.' + k); };
    const marca = q => { q.addEventListener('success', () => anda(q.result, b => de.add(b))); return q; };
    P.get = function (...a) { return marca(o.get.apply(this, a)); }; P.getAll = function (...a) { return marca(o.getAll.apply(this, a)); };
    P.put = function (v, ...a) { anda(v, (b, r) => { if (de.has(b)) fuera.push(this.name + r); }); return o.put.call(this, v, ...a); };
    const antes = M._test.copiaBytes ? M._test.copiaBytes(true) : null;
    try { return await fn(fuera); } finally { Object.assign(P, o); if (M._test.copiaBytes) M._test.copiaBytes(antes); }
  }
  const seLee = async b => b instanceof W.Blob && await b.arrayBuffer().then(x => x.byteLength === b.size, () => false);
  const sePinta = u => new Promise(r => { const i = new W.Image(); i.onload = () => r(i.naturalWidth > 4); i.onerror = () => r(false); i.src = u; });
  // los bytes de las fotos tardan `ms` en leerse (solo las que diga `cual`)
  const lento = (ms, cual = () => true) => { const P = W.Blob.prototype, a0 = P.arrayBuffer; P.arrayBuffer = async function () { if (cual(this)) await espera(ms); return a0.call(this); }; return () => { P.arrayBuffer = a0; }; };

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
    await tablero([pub(1), pub(2)]); const F = ftMundo(), id = 'fjt627', no = 'fjt627b', X = M._in, A = X.nubeAlmacen, P = W.Blob.prototype, a0 = P.arrayBuffer; let pide = 0;
    try {
      await ftEncender(F); const { refM, copia } = await ftBajada(F, id); await A.aplicar({ escribir: [], refs: [{ ...refM, a: 'files', k: id, donde: 'el valor.thumb' }] });   // como al bajar su página: se sabe qué hay arriba
      const mala = new W.Blob([new Uint8Array(777)], { type: 'image/jpeg' }), al = F.al.archivo;
      P.arrayBuffer = function () { return this.size === 777 ? Promise.reject(new W.DOMException('rota', 'NotFoundError')) : a0.call(this); };   // como la deja Safari
      F.al.archivo = (...a) => { if (a[1] === refM.ruta) pide++; return al(...a); };
      await X.diario.sinDiario('files', 'readwrite', s => { s.put({ name: id + '.jpg', size: 9, type: 'image/jpeg', w: 600, h: 400, blob: copia, thumb: mala }, id); s.put({ name: no + '.jpg', size: 9, type: 'image/jpeg', w: 600, h: 400, blob: copia, thumb: mala }, no); });
      M._test.setSlot('r1', { photos: [id] }); M._test.setSlot('r2', { photos: [no] }); await M.flush(); [id, no].forEach(k => X.soltarArchivo(k)); await M.open(M.board().key);
      const src = s => { const i = celda(s) && celda(s).querySelector('img'); return i ? i.getAttribute('src') || '' : ''; };
      await hasta(async () => /^blob:/.test(src('r1')) && await sePinta(src('r1')), 15000, 'que la miniatura perdida vuelva');
      const r = await X.idbGet('files', id); igual([r.thumb.size === F.arch.get(refM.ruta).size, r.blob.size, pide], [true, copia.size, 1], 'la ficha no quedó bien');
      await hasta(() => /^data:/.test(src('r2')), 6000, 'el gris de la que no está arriba'); const n = []; for (let i = 0; i < 5; i++) { n.push(X.NUBE.reponerMini(no)); await espera(60); }
      ok(n.filter(Boolean).length <= 2 && n[4] === false, 'se pide sin parar: ' + n); ok(/^data:/.test(src('r2')), 'el gris se fue sin foto');
    } finally { P.arrayBuffer = a0; await ftFin([id, no]); }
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

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
