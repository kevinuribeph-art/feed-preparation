'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- «Exportar todo» y su importación (D-249) ----------
  const sha256 = async u => [...new Uint8Array(await W.crypto.subtle.digest('SHA-256', u))].map(x => x.toString(16).padStart(2, '0')).join('');
  const cpIdDe = nombre => Object.keys(M.files).find(k => M.files[k] && M.files[k].name === nombre);
  const cpISO = '2026-10-02T09:00:00.000Z';
  // la mesa de prueba con un poco de todo: dos clientes, carpetas y «Historias», una ubicación usada y otra suelta, una tarea con
  // foto, una nota sin cliente, una sesión de un mensual y otra de un esporádico con sus fotos, cobros con su PDF y una lápida,
  // el porqué de un mes, una foto que nada usa y una miniatura del mes anterior que nadie nombra
  async function cpSembrar() {
    await hasta(() => M.copia && M.personal, 8000, 'copia.js y personal.js');
    await tablero([pub(1), pub(2, 'Carrusel'), pub(3)]); await sinTareas();
    await poner('r1', [await foto('cp-a.jpg', 1600, 2000, '#7a4a9c')]);
    await poner('r2', [await foto('cp-b.jpg'), await foto('cp-c.jpg', 1500, 1200, '#3c6e4a')]);
    await M.addFiles([await foto('cp-t.jpg', 900, 900, '#9c6a4a'), await foto('cp-h.jpg', 800, 1000, '#4a8a9c'), await foto('cp-carp.jpg', 1000, 800, '#6a4a2c')]);
    const car = M.crearCarpeta('Verano'), sub = M.crearCarpeta('Elegidas', car.id);
    M._in.trayMover({ files: [cpIdDe('cp-carp.jpg')] }, sub.id, null);
    M._in.trayMover({ files: [cpIdDe('cp-h.jpg')] }, 'historias', null);
    ok((await M.ubicaciones.cargar(CLIENTE, [{ nombre: 'Lugar de la copia', locationId: '120000000000001' }])).ok, 'la ubicación');
    await M._in.idbPut('ubicaciones', 'ub-cp-suelta', { id: 'ub-cp-suelta', nombre: 'Lugar suelto', locationId: '120000000000009', at: cpISO });
    const t = await M.personal.tarea({ txt: 'Tarea con foto', fecha: '2026-11-20', cliente: CLIENTE });
    const g = await M.personal._test.rebajar(await foto('cp-tarea.jpg', 800, 600));
    await M._in.idbPut('tareas', t.id, { ...t, fotos: [g] });
    await M.personal.tarea({ tipo: 'nota', txt: 'Nota sin cliente' });
    const tf = async (id, ses, n) => { const b = await foto(n, 640, 480, '#2a5a7a'); await M._in.idbPut('tfotos', id, { id, w: 640, h: 480, blob: b, mini: await foto('mini-' + n, 64, 48), sesion: ses, t: 1 }); };
    await M._in.idbPut('tareas', 'es-cp1', { id: 'es-cp1', tipo: 'esporadico', txt: 'Esporádico de la copia', creada: cpISO, at: cpISO });
    await M._in.idbPut('tareas', 'ss-cp1', { id: 'ss-cp1', tipo: 'sesion', txt: 'Sesión mensual', creada: cpISO, at: cpISO, clientes: [CLIENTE, 'es-cp1'], fecha: '2026-11-21', sesion: { clase: 'foto', visible: true, plantilla: 1, apartados: [] }, fotos: [{ id: 'tf-cp1', w: 640, h: 480 }] });
    await M._in.idbPut('tareas', 'ss-cp2', { id: 'ss-cp2', tipo: 'sesion', txt: 'Sesión esporádica', creada: cpISO, at: cpISO, clientes: ['es-cp1'], fecha: '2026-11-22', sesion: { clase: 'foto', visible: false, plantilla: 1, apartados: [] }, fotos: [{ id: 'tf-cp2', w: 640, h: 480 }] });
    await tf('tf-cp1', 'ss-cp1', 'cp-ses1.jpg'); await tf('tf-cp2', 'ss-cp2', 'cp-ses2.jpg');
    ok((await M.cobros.cargar([{ id: 'co-cp1', cliente: CLIENTE, periodo: '2026-10', importe: 500, factura: 'T-1', emitida: '2026-10-05', vence: '2026-10-20', cobrada: '2026-10-10' }])).ok, 'el cobro');
    ok((await M.cobros.adjuntar('co-cp1', pdfDe('copia', 2000), 'T-1.pdf')).ok, 'el PDF');
    await M._in.idbPut('cobros', 'co-cp2', { id: 'co-cp2', cliente: 'es-cp1', periodo: 'ss-cp2', importe: 120, emitida: '2026-10-05', vence: '2026-10-20', cobrada: '', pdf: '', at: cpISO });
    await M._in.idbPut('cobros', 'co-cp3', { id: 'co-cp3', cliente: CLIENTE, borrado: true, at: cpISO });
    ok((await M.informe.cargar(CLIENTE, '2026-11', { porque: IF_PQ })).ok, 'el porqué');
    const sb = await foto('cp-suelta.jpg', 700, 700);
    await M._in.idbPut('files', 'f-cp-suelta', { name: 'cp-suelta.jpg', size: sb.size, type: 'image/jpeg', w: 700, h: 700, lastModified: 0, blob: sb, thumb: sb, de: CLIENTE });
    await M._in.idbPut('files', 'past:np-cp-suelta', { thumb: await foto('cp-past.jpg', 320, 400), w: 320, h: 400 });
    await M.flush();
    // el segundo cliente, con su mes
    const r2 = await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(5)], past: [], force: true });
    ok(r2 && r2.key, 'el mes del otro cliente');
    await poner('r5', [await foto('cp-d.jpg', 1200, 1200, '#8a2a4a')]);
    await M.flush();
  }
  // todo lo guardado, almacén a almacén: un blob por su huella, su tipo y, si es un File, su nombre y su fecha; sin las horas de
  // guardado (savedAt de un mes y at de una bandeja) ni el orden de las claves de un registro (un mes que se guarda al abrirse)
  async function cpPlano(v, n) {
    if (v instanceof W.Blob) return { blob: await shaDe(v), tipo: v.type, tam: v.size, ...(v instanceof W.File ? { nombre: v.name, lm: v.lastModified } : {}) };
    if (Array.isArray(v)) { const o = []; for (const x of v) o.push(await cpPlano(x)); return o; }
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) { if ((n === 'boards' && k === 'savedAt') || (n === 'bandejas' && k === 'at')) continue; o[k] = await cpPlano(v[k]); } return o; }
    return v;
  }
  async function cpFoto() {
    const out = {};
    for (const n of M._in.xfer.ALMACENES) {
      let ks = [], vs = [];
      await M._in.xfer.tx(n, 'readonly', st => { const a = st.getAllKeys(), b = st.getAll(); a.onsuccess = () => { ks = a.result; }; b.onsuccess = () => { vs = b.result; }; });
      const l = []; for (let i = 0; i < ks.length; i++) l.push([ks[i], await cpPlano(vs[i], n)]);
      out[n] = l;
    }
    return out;
  }
  // un .tar leído a mano (sin copia.js): [{nombre, tam, datos}] por sus cabeceras ustar, con la suma de cada cabecera comprobada
  async function cpTar(blob) {
    const b = new Uint8Array(await blob.arrayBuffer()), out = [], dec = new TextDecoder();
    let o = 0;
    for (;;) {
      const h = b.subarray(o, o + 512); if (h.length < 512) throw new Error('el tar se corta');
      if (h.every(x => !x)) break;
      const s = (a, z) => { let e = a; while (e < z && h[e]) e++; return dec.decode(h.subarray(a, e)); };
      igual(s(257, 262), 'ustar', 'una cabecera ustar');
      let sum = 0; for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : h[i];
      igual(parseInt(s(148, 156).trim(), 8), sum, 'la suma de una cabecera');
      const tam = parseInt(s(124, 136).trim(), 8);
      out.push({ nombre: s(0, 100), tam, datos: b.slice(o + 512, o + 512 + tam) });
      o += 512 + Math.ceil(tam / 512) * 512;
    }
    return out;
  }
  const cpJson = u => JSON.parse(new TextDecoder().decode(u));
  // «Exportar todo» con sus botones: cada archivo de su propio clic, como en el navegador de la app
  async function cpExportar() {
    const r = await M.copia.exportar(); ok(r && r.ok, 'no se preparó la copia: ' + json(r));
    const bs = qa('.detail[data-dlg="copia"] [data-cp="bajar"]'); ok(bs.length && bs.every(b => !b.disabled), 'los botones de descarga');
    const out = [];
    for (const b of bs) { const f = await conDescarga(async cap => { b.click(); await hasta(() => cap(), 3000, 'la descarga'); }); ok(f && f.blob.size, 'sin descarga'); out.push(f); }
    igual(qa('.detail[data-dlg="copia"] .cp-s.ok').length, bs.length, 'el ✓ de cada archivo descargado');
    ok(/lanzados?: comprueba en el SSD/.test(q('.detail[data-dlg="copia"] .cp-pie').textContent), 'el pie no cuenta lo lanzado ni pide comprobarlo: ' + q('.detail[data-dlg="copia"] .cp-pie').textContent);
    ok(qa('.detail[data-dlg="copia"] .cp-s.ok').every(s => /Descarga lanzada/.test(s.textContent)), 'una fila dice que está guardada');
    M._in.closeDetail();
    return out;
  }
  const cpArchivos = l => l.map(a => new W.File([a.blob], a.name, { type: 'application/x-tar' }));
  async function cpFin() {
    try { M._in.closeDetail(); } catch (e) { /* */ }
    if (M.copia) M.copia._test.parteMax(0);
    await M._test.vaciarTodo(); await sinTareas();
    await tablero([pub(1)]);             // el cliente de prueba vuelve a estar, como lo deja cada prueba
  }

  prueba('CP1', '«Exportar todo» (D-249): un .tar por cliente y uno general, con su manifiesto, la huella de cada archivo y sin base64; vaciar la mesa e «Importar» todos a la vez (en otro orden) deja cada registro igual (sin las horas de guardado) y cada archivo con la misma huella: carpetas, «Historias», fotos de tareas y sesiones, PDF, lápidas, meses, una foto que nada usa', async () => {
    await cpSembrar();
    try {
      const antes = await cpFoto();
      ok(antes.files.length >= 9 && antes.tfotos.length === 2 && antes.cfacturas.length === 1 && antes.meses.length === 1, 'la mesa de prueba no tiene de todo: ' + json(Object.fromEntries(Object.entries(antes).map(([k, v]) => [k, v.length]))));
      const ar = await cpExportar();
      const nom = ar.map(a => a.name.replace(/^mesa-copia-\d{4}-\d{2}-\d{2}-\d{4}-/, ''));
      igual(nom.slice().sort(), [CLIENTE + '.tar', CLIENTE2 + '.tar', 'general.tar'].sort(), 'un archivo por cliente y uno general');
      const tars = {};
      for (const a of ar) {
        const es = await cpTar(a.blob), man = cpJson(es[0].datos), k = a.name.replace(/^mesa-copia-\d{4}-\d{2}-\d{2}-\d{4}-/, '').replace(/\.tar$/, '');
        igual(es[0].nombre, 'manifiesto.json', 'el manifiesto primero');
        igual([man.format, man.v, man.parte, man.partes, man.idb], ['mesa-copia', 1, 1, 1, M._in.xfer.IDB], 'la cabecera del manifiesto');
        igual(es[1].nombre, 'datos.json', 'los datos después');
        igual(await sha256(es[1].datos), man.datos.sha256, 'la huella de los datos');
        const dt = new TextDecoder().decode(es[1].datos);
        ok(!/[A-Za-z0-9+/=]{1500,}/.test(dt), 'los datos llevan base64');
        igual(es.slice(2).map(e => e.nombre), man.archivos.map(x => x.nombre), 'los archivos del manifiesto');
        for (const [i, e] of es.slice(2).entries()) { const h = await sha256(e.datos); igual(h, man.archivos[i].sha256, 'la huella de ' + e.nombre); ok(e.nombre.startsWith('archivos/' + h + '.'), 'el nombre de ' + e.nombre); }
        tars[k] = { man, d: JSON.parse(dt) };
      }
      const de = (k, n) => tars[k].d.almacenes[n].map(p => p[0]);
      ok(M._in.xfer.ALMACENES.every(n => Array.isArray(tars.general.d.almacenes[n])), 'falta un almacén en los datos');
      ok(de(CLIENTE, 'tareas').includes('ss-cp1') && de('general', 'tareas').includes('ss-cp2') && de('general', 'tareas').includes('es-cp1') && !de(CLIENTE, 'tareas').includes('ss-cp2'), 'las sesiones donde no tocan');
      ok(de(CLIENTE, 'tfotos').includes('tf-cp1') && de('general', 'tfotos').includes('tf-cp2'), 'las fotos de las sesiones');
      ok(de('general', 'ubicaciones').length === 2 && de(CLIENTE, 'ubicaciones').length === 1 && !de(CLIENTE2, 'ubicaciones').length, 'las ubicaciones');
      ok(de(CLIENTE, 'cobros').includes('co-cp1') && de(CLIENTE, 'cobros').includes('co-cp3') && de('general', 'cobros').includes('co-cp2') && de(CLIENTE, 'cfacturas').length === 1, 'los cobros y su PDF');
      ok(de(CLIENTE, 'files').includes('f-cp-suelta') && de('general', 'files').includes('past:np-cp-suelta') && de(CLIENTE2, 'files').length === 1 && de(CLIENTE2, 'boards').length === 1, 'las fotos de cada cliente');
      ok(de(CLIENTE, 'bandejas').length === 1 && tars[CLIENTE].d.almacenes.bandejas[0][1].carpetas.some(c => c.name === 'Elegidas'), 'la bandeja con sus carpetas');
      // vacía, como otro navegador
      await M._test.vaciarTodo();
      const vacia = await cpFoto(); ok(Object.values(vacia).every(l => !l.length), 'la mesa no quedó vacía');
      const r = await M.importData(cpArchivos(ar.slice().reverse()), { confirm: false });
      ok(r && r.ok && !r.error, 'no se importó: ' + json(r));
      const aviso = qa('.toasts > *').map(t => t.textContent).join(' | ');
      ok(/Importada: .*2 meses nuevos.*\d+ fotos nuevas.*carpetas? nuevas? en la bandeja/.test(aviso), 'el aviso final no dice lo que trajo la copia: ' + aviso);
      igual(await cpFoto(), antes, 'la mesa restaurada');
      const mc = M._in.mes.get(CLIENTE, '2026-11');   // lo que la pestaña tiene leído (la «Vista cliente», «Tus pagos», Avisos)
      ok(M.cobros.ver(CLIENTE).some(x => x.id === 'co-cp1') && mc && mc.porque, 'los cobros o el porqué restaurados no se ven sin recargar');
      // y vuelve a abrirse: el mes con sus fotos y su bandeja con sus carpetas
      await M.open(`${CLIENTE}-${MES}`);
      ok(slot('r1').photos.length === 1 && M.carpetas().some(c => c.name === 'Elegidas' && c.fotos === 1), 'el mes abierto no tiene lo suyo');
      igual(await cpFoto(), antes, 'abrir el mes cambió algo');
    } finally { await cpFin(); }
  });

  prueba('CP2', '«Importar» una copia sobre una mesa con cosas (D-249) une como siempre: un mes más reciente aquí se queda, una foto reducida a 1080 px vuelve a su original, una carpeta que falta vuelve y no se borra nada de aquí; dos copias con la misma ubicación: gana la más reciente sea cual sea el orden', async () => {
    await cpSembrar();
    try {
      const ar1 = await cpExportar();
      // aquí, después de la copia: una nota en r1 (el mes, más reciente aquí), una tarea nueva, «Elegidas» quitada
      await M.open(`${CLIENTE}-${MES}`);
      M._test.setNote('r1', 'Más reciente aquí'); await M.flush();
      const t = await M.personal.tarea({ txt: 'Solo aquí' });
      const el = M.carpetas().find(c => c.name === 'Elegidas'), fcarp = cpIdDe('cp-carp.jpg'); ok(el && fcarp, 'Elegidas');
      ok((await M.borrarCarpeta(el.id)).ok !== false, 'borrar Elegidas'); await M.flush();
      // la foto cp-b, como la dejaría una importación de un .json: reducida
      const fb = cpIdDe('cp-b.jpg'), orig = await M._in.idbGet('files', fb);
      const red = await foto('cp-b-1080.jpg', 1080, 1350);
      await M._in.idbPut('files', fb, { ...orig, blob: red, thumb: red, size: red.size, w: 1080, h: 1350, reduced: true });
      M._in.soltarArchivo(fb);
      const r = await M.importData(cpArchivos(ar1), { confirm: false });
      ok(r && r.ok, 'no se importó: ' + json(r));
      ok(r.boards.keptNewer.includes(`${CLIENTE}-${MES}`), 'el mes más reciente aquí no se quedó: ' + json(r.boards));
      const b = (await M._in.idbAll('boards')).find(x => x.key === `${CLIENTE}-${MES}`);
      ok(JSON.stringify(b).includes('Más reciente aquí'), 'se perdió la nota de aquí');
      const nf = await M._in.idbGet('files', fb);
      ok(!nf.reduced && nf.blob.size === orig.blob.size && await shaDe(nf.blob) === await shaDe(orig.blob), 'la foto reducida no volvió a su original');
      ok((await M.personal.tareas()).some(x => x.id === t.id), 'se borró la tarea de aquí');
      const bj = await M._in.idbGet('bandejas', CLIENTE);
      ok(bj.carpetas.some(c => c.name === 'Elegidas' && c.files.includes(fcarp)) && bj.tray.includes(fcarp) && await M._in.idbGet('files', fcarp), 'Elegidas no volvió con su foto: ' + json({ fcarp, carpetas: bj.carpetas, copia: r.copia }));
      ok(r.copia && r.copia.carpetas === 1 && r.copia.mejoradas === 1, 'lo que cuenta la copia: ' + json(r.copia));
      // dos copias: la ubicación usada por el cliente, cambiada entre las dos con una fecha más vieja; solo el general de la
      // segunda: gana la de fecha más reciente (la primera), no la copia más nueva
      const ub = (await M._in.idbAll('ubicaciones')).find(u => u.nombre === 'Lugar de la copia');
      await M._in.idbPut('ubicaciones', ub.id, { ...ub, nombre: 'Lugar viejo', at: '2020-01-01T00:00:00.000Z' });
      await espera(1100);   // otra hora en el nombre y en exportadaEl
      const ar2 = await cpExportar(), gen2 = ar2.find(a => /-general\.tar$/.test(a.name)), cli1 = ar1.find(a => a.name.endsWith(`-${CLIENTE}.tar`));
      const finales = [];
      for (const orden of [[cli1, gen2], [gen2, cli1]]) {
        await M._test.vaciarTodo();
        ok((await M.importData(cpArchivos(orden), { confirm: false })).ok, 'no se importó en un orden');
        finales.push(await cpFoto());
      }
      igual(finales[1], finales[0], 'el orden de los archivos cambia el resultado');
      ok(finales[0].ubicaciones.some(([, u]) => u.nombre === 'Lugar de la copia') && !finales[0].ubicaciones.some(([, u]) => u.nombre === 'Lugar viejo'), 'no ganó la de fecha más reciente');
      const cli2 = ar2.find(a => a.name.endsWith(`-${CLIENTE}.tar`)), f0 = await cpFoto();
      const rd = await M.importData(cpArchivos([cli1, cli2]), { confirm: false }); M._in.closeDetail();
      ok(rd && rd.error && /dos copias distintas/.test(rd.error), 'dos copias del mismo cliente se mezclan: ' + json(rd));
      igual(await cpFoto(), f0, 'dos copias del mismo cliente tocaron algo');
    } finally { await cpFin(); }
  });

  prueba('CP3', 'Una copia en partes (D-249): sobre 2 GB se parte (aquí, con un tope pequeño), cada parte con su nombre «parte i de n»; todas en cualquier orden restauran; si falta una, una cortada, una con un byte cambiado, un .json mezclado o una de una Mesa más nueva se rechazan diciendo por qué y sin tocar nada', async () => {
    await cpSembrar();
    try {
      M.copia._test.parteMax(60000);
      const ar = await cpExportar(), cli = ar.filter(a => a.name.includes(`-${CLIENTE}-parte-`));
      ok(cli.length >= 3, 'no se partió: ' + ar.map(a => a.name).join(', '));
      const n = cli.length;
      ok(cli.every((a, i) => a.name.endsWith(`-parte-${i + 1}-de-${n}.tar`)), 'los nombres de las partes');
      for (const a of cli) { const es = await cpTar(a.blob), m = cpJson(es[0].datos); ok(m.partes === n && (a.blob.size <= 60000 || es.length === 2 + (m.parte === 1 ? 1 : 0)), 'una parte pasa del tope: ' + a.blob.size); }
      const antes = await cpFoto();
      const prueba1 = async (lista, re, que) => { const r = await M.importData(lista, { confirm: false }); ok(r && r.error && re.test(r.error), `${que}: ${json(r)}`); igual(await cpFoto(), antes, `${que} tocó algo`); M._in.closeDetail(); };
      await prueba1(cpArchivos(cli.filter((a, i) => i !== 1)), new RegExp(`Falta la parte 2 de ${n}`), 'falta una parte');
      const corta = cli.map((a, i) => i === n - 1 ? { name: a.name, blob: a.blob.slice(0, a.blob.size - 700) } : a);
      await prueba1(cpArchivos(corta), /cortado|dañado/, 'una parte cortada');
      const u = new Uint8Array(await cli[n - 1].blob.arrayBuffer()), es = await cpTar(cli[n - 1].blob);
      const off = 512 + Math.ceil(es[0].tam / 512) * 512 + 512 + 7; u[off] ^= 0xff;   // un byte del primer archivo de la última parte
      await prueba1(cpArchivos(cli.map((a, i) => i === n - 1 ? { name: a.name, blob: new W.Blob([u]) } : a)), /huella/, 'un byte cambiado');
      await prueba1([...cpArchivos(cli), new W.File(['{"format":"mesa-feed","v":19}'], 'mesa.json')], /no es una copia/, 'un .json mezclado');
      // una de una Mesa más nueva
      const m0 = cpJson(es[0].datos), mn = new TextEncoder().encode(JSON.stringify({ ...m0, v: 99 }));
      const h = new Uint8Array(512); h.set(u.subarray(0, 512)); h.set(new TextEncoder().encode(mn.length.toString(8).padStart(11, '0') + '\0'), 124); h.set(new TextEncoder().encode('        '), 148);
      let sum = 0; for (let i = 0; i < 512; i++) sum += h[i]; h.set(new TextEncoder().encode(sum.toString(8).padStart(6, '0') + '\0 '), 148);
      await prueba1([new W.File([h, mn, new Uint8Array((512 - mn.length % 512) % 512), new Uint8Array(1024)], 'nueva.tar')], /más nueva/, 'una copia más nueva');
      const roto = new TextEncoder().encode('{"format":"mesa-copia","v":1,'), h2 = new Uint8Array(512); h2.set(h);
      h2.set(new TextEncoder().encode(roto.length.toString(8).padStart(11, '0') + '\0'), 124); h2.set(new TextEncoder().encode('        '), 148);
      let s2 = 0; for (let i = 0; i < 512; i++) s2 += h2[i]; h2.set(new TextEncoder().encode(s2.toString(8).padStart(6, '0') + '\0 '), 148);
      await prueba1([new W.File([h2, roto, new Uint8Array((512 - roto.length % 512) % 512), new Uint8Array(1024)], 'rota.tar')], /está dañado/, 'un manifiesto roto');
      const rj = await M.importData({ format: 'mesa-feed', v: 19, clients: [], boards: [{ key: 'sin-mes', slots: [] }], files: {}, copia: { raw: {} } }, { confirm: false }); M._in.closeDetail();
      ok(rj && rj.error, 'un .json que dice «copia» se salta sus comprobaciones: ' + json(rj)); igual(await cpFoto(), antes, 'un .json con «copia» tocó algo');
      // todas, en otro orden: restauran
      await M._test.vaciarTodo();
      const r = await M.importData(cpArchivos([...ar].reverse()), { confirm: false }); ok(r && r.ok, 'no se importó: ' + json(r));
      igual(await cpFoto(), antes, 'la mesa restaurada desde las partes');
    } finally { await cpFin(); }
  });

  prueba('CP4', 'Cancelar (D-249): mientras se comprueba la copia no toca nada; mientras se escribe, para entre dos archivos, cada uno entero con su registro, sin meses, clientes ni tareas, y lo dice', async () => {
    await cpSembrar();
    try {
      const ar = await cpExportar(), antes = await cpFoto();
      // 1. mientras se comprueba
      const p1 = M.importData(cpArchivos(ar), { confirm: false });
      const bc = q('.detail[data-dlg="copia-leer"] [data-cp="parar"]'); ok(bc, 'sin «Cancelar» al comprobar'); bc.click();
      const r1 = await p1; ok(r1 && r1.cancelled, 'no se canceló al comprobar: ' + json(r1));
      igual(await cpFoto(), antes, 'cancelar al comprobar tocó algo');
      // 2. mientras se escribe: en una mesa vacía, «Cancelar» en cuanto empieza a guardar
      await M._test.vaciarTodo();
      const det = q('.detail'); let clic = false;
      const mo = new W.MutationObserver(() => { const p = det.querySelector('.xprog'), b = det.querySelector('.xparar'); if (!clic && p && b && /Guardando \d+ de/.test(p.textContent)) { clic = true; b.click(); } });
      mo.observe(det, { childList: true, subtree: true, characterData: true });
      let aviso = '';
      const r2 = await M.importData(cpArchivos(ar), { confirm: false }).finally(() => mo.disconnect());
      aviso = r2.parada || '';
      ok(clic && r2.cancelled && r2.copia && r2.copia.parada, 'no se paró al escribir: ' + json(r2));
      ok(/se guard(ó 1 archivo entero|aron \d+ archivos enteros) de \d+/.test(aviso) && /No se han importado los meses/.test(aviso), 'el aviso no lo dice: ' + aviso);
      const ahora = await cpFoto(), n = r2.copia.hechos;
      ok(n >= 1 && n < r2.copia.total, 'paró en ' + n + ' de ' + r2.copia.total);
      igual(ahora.files.length + ahora.tfotos.length + ahora.cfacturas.length, n, 'los archivos guardados');
      const de = Object.fromEntries([...antes.files, ...antes.tfotos, ...antes.cfacturas].map(([k, v]) => [k, v]));
      for (const [k, v] of [...ahora.files, ...ahora.tfotos, ...ahora.cfacturas]) igual(v, de[k], 'un archivo a medias: ' + k);
      ok(['boards', 'clients', 'bandejas', 'tareas', 'cobros', 'meses', 'ubicaciones'].every(s => !ahora[s].length), 'entraron registros tras cancelar');
      // cerrar (Esc) tras el último archivo, con «Cancelar» ya apagado: los registros entran todos (nada se queda a medias)
      await M._test.vaciarTodo();
      let clic2 = false, apagado = null; const mo2 = new W.MutationObserver(() => { const p = det.querySelector('.xprog'), b = det.querySelector('.xparar'), m = p && /Guardando (\d+) de (\d+)/.exec(p.textContent); if (!clic2 && b && m && m[1] === m[2]) { clic2 = true; apagado = b.disabled; M._in.closeDetail(); } });
      mo2.observe(det, { childList: true, subtree: true, characterData: true });
      const r4 = await M.importData(cpArchivos(ar), { confirm: false }).finally(() => mo2.disconnect());
      ok(clic2 && apagado && r4.ok && !r4.cancelled, 'cerrar con los archivos ya dentro paró los registros (o «Cancelar» seguía vivo): ' + json({ apagado, r: r4 }));
      igual(await cpFoto(), antes, 'cerrar tras el último archivo dejó la mesa a medias');
      await M._test.vaciarTodo();
      // y la copia entera después termina; mientras escribe, abrir un mes no puede (lo de memoria pisaría lo importado)
      let abrir = null; const mo3 = new W.MutationObserver(() => { if (!abrir && det.querySelector('.xprog')) abrir = M.open(`${CLIENTE}-${MES}`); });
      mo3.observe(det, { childList: true, subtree: true, characterData: true });
      const r3 = await M.importData(cpArchivos(ar), { confirm: false }).finally(() => mo3.disconnect()); ok(r3 && r3.ok, 'no terminó: ' + json(r3));
      ok(abrir && (await abrir).error && /importando/.test((await abrir).error), 'se abrió un mes mientras se importaba: ' + json(abrir && await abrir));
      igual(await cpFoto(), antes, 'la mesa tras terminar');
    } finally { await cpFin(); }
  });

  prueba('CP5', 'Almacenamiento que el navegador puede borrar (D-249, D-263): nada en la cabecera; el menú de copias del símbolo lo explica al pie y nombra «Exportar…» (D-284); con almacenamiento persistente no sale', async () => {
    await tablero([pub(1)]);
    const st = W.navigator.storage;
    try {
      st.persisted = async () => false; st.persist = async () => false;
      await M._test.persistencia(true);
      ok(!q('.appbar .persist') && !qa('.appbar button').some(b => /Haz una copia/.test(b.textContent)), 'sigue «Haz una copia» en la cabecera');
      let m = mcAbrir(); ok(m, 'sin el menú de copias');
      const n = m.querySelector('.nota');
      ok(n && /si el disco se llena, puede borrarlos/.test(n.textContent) && /Haz «Exportar…» de vez en cuando/.test(n.textContent), 'sin el aviso al pie: ' + (n && n.textContent));   // «Exportar…» (D-284)
      ok(m.lastElementChild === n && m.getAttribute('aria-describedby') === n.id, 'el aviso no va al pie o el menú no lo nombra');
      mcCerrar(); await espera(20);
      st.persisted = async () => true;
      await M._test.persistencia(false);
      m = mcAbrir(); ok(m && !m.querySelector('.nota'), 'el aviso sale con almacenamiento persistente'); mcCerrar();
    } finally { delete st.persisted; delete st.persist; await M._test.persistencia(false); }
  });

  prueba('MC1', 'Sin «⇅» ni «Haz una copia» en la cabecera; el símbolo dice «Clic: tu página · Clic derecho: nuevo cliente y copias»; su clic abre la página personal y su clic derecho el menú (Nuevo cliente · Exportar… · Importar…, D-284), sin abrir la página ni una ventana; un clic fuera lo cierra; en «Vista cliente», nada (D-263)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.personal, 8000, 'personal.js');
    ok(!q('.appbar .xfer') && !q('.appbar [data-act="xfer"]') && !qa('.appbar button').some(b => b.textContent.trim() === '⇅'), 'sigue «⇅» en la cabecera');
    ok(!q('.appbar .persist'), 'sigue «Haz una copia» en la cabecera');
    const b = mcLogo();
    igual([b.tagName, b.title, b.getAttribute('aria-label')], ['BUTTON', 'Clic: tu página · Clic derecho: nuevo cliente o campaña, copias y tema', 'Página personal'], 'el símbolo');   // D-284, D-381
    paginaCerrada(); await espera(20);
    const m = mcAbrir(); ok(m, 'el clic derecho no abre el menú de copias');
    igual(mcItems(m), ['Nuevo cliente', 'Nueva campaña…', 'Exportar…', 'Importar…'], 'lo que ofrece el menú');   // D-284, D-392
    igual(qa('.cp-copias [role="menuitem"] .sub').map(x => x.textContent), ['Mensual o esporádico', 'De un cliente mensual', 'Una copia de toda la Mesa', 'Un .json o los .tar de una copia'], 'su segunda línea');
    ok(!M.personal.abierta(), 'el clic derecho abrió la página personal');
    ok(!q('.detail:not([hidden])'), 'el clic derecho abrió una ventana');
    igual(D.activeElement && D.activeElement.closest('.cp-copias') && D.activeElement.firstChild.textContent.trim(), 'Nuevo cliente', 'el foco no va a la primera');
    const r = m.getBoundingClientRect(); ok(r.right <= W.innerWidth && r.bottom <= W.innerHeight && r.left >= 0 && r.top >= 0, 'el menú se sale de la ventana');
    q('.bar').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, cancelable: true })); await espera(20);
    ok(!q('.cp-copias'), 'un clic fuera no lo cierra');
    mcLogo().click(); await M.personal.render(); ok(M.personal.abierta(), 'el clic ya no abre la página');
    ok(mcAbrir(), 'con la página abierta no sale el menú'); mcCerrar(); await espera(20); ok(!q('.cp-copias'), 'Esc no lo cierra');
    paginaCerrada(); await espera(20);
    await conCliente(async () => {
      mcLogo().dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: 30, clientY: 20, view: W })); await espera(20);
      ok(!q('.cp-copias'), 'en «Vista cliente» sale el menú de copias');
    });
  });

  prueba('MC2', 'El menú de copias hace lo que hacía ⇅: «Exportar…» hace la copia completa (D-364, antes elegía, D-284), Importar… elige un .json o varios .tar y los importa (D-263)', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.copia && M.copia.exportar, 8000, 'copia.js');
    const ex = M.exportAll, cx = M.copia.exportar, im = M.importData, IP = W.HTMLInputElement.prototype, clk = IP.click;
    const log = []; let inp = null;
    M.exportAll = () => { log.push('exportar'); return Promise.resolve({}); };
    M.copia.exportar = () => { log.push('todo'); return Promise.resolve({}); };
    M.importData = src => { log.push(['importar', Array.isArray(src) ? src.map(f => f.name) : src.name]); return Promise.resolve({}); };
    IP.click = function () { if (this.type === 'file' && this.classList.contains('xferin')) { inp = this; log.push('elegir'); } else clk.call(this); };
    try {
      mcElegir('Exportar…'); await espera(20); ok(!q('.cp-copias'), 'el menú sigue abierto tras elegir');   // la completa, sin preguntar (D-364)
      mcLogo().focus(); mcElegir('Importar…'); await espera(20); ok(D.activeElement === mcLogo(), 'tras elegir, el foco no vuelve al símbolo');
      igual(log, ['todo', 'elegir'], 'lo que hizo cada opción');
      ok(inp && inp.multiple && /\.json/.test(inp.accept) && /\.tar/.test(inp.accept), 'Importar no acepta un .json o varios .tar');
      const pon = fs => { const dt = new W.DataTransfer(); fs.forEach(f => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new W.Event('change', { bubbles: true })); };
      pon([new W.File(['{}'], 'mesa.json', { type: 'application/json' })]); await espera(20);
      pon([new W.File(['a'], 'mesa-uno.tar'), new W.File(['b'], 'mesa-general.tar')]); await espera(20);
      igual(log.slice(2), [['importar', 'mesa.json'], ['importar', ['mesa-uno.tar', 'mesa-general.tar']]], 'lo que llegó a importar');
      igual(inp.value, '', 'el campo no se vacía (elegir lo mismo otra vez no haría nada)');
    } finally { M.exportAll = ex; M.copia.exportar = cx; M.importData = im; IP.click = clk; }
  });

  prueba('MC3', 'El menú de copias con el teclado: ⇧F10 o la tecla de menú en el símbolo lo abren bajo él con el foco en «Nuevo cliente» (D-284), ↑ ↓ lo recorren en círculo, Esc lo cierra y devuelve el foco al símbolo sin llegar al tablero (D-263)', async () => {
    await tablero([pub(1)]); await hasta(() => M.personal, 8000, 'personal.js'); paginaCerrada(); await espera(20);
    const b = mcLogo(); b.focus();
    tecla('F10', { shift: true, en: b }); await espera(20);
    const m = q('.cp-copias'); ok(m, '⇧F10 no abre el menú');
    const r = m.getBoundingClientRect(), rb = b.getBoundingClientRect();
    ok(r.top >= rb.bottom - 2 && Math.abs(r.left - rb.left) < 12, 'desde el teclado no sale bajo el símbolo: ' + json([r.left, r.top, rb.left, rb.bottom]));
    const foco = () => D.activeElement && D.activeElement.firstChild && D.activeElement.firstChild.textContent.trim();
    igual(foco(), 'Nuevo cliente', 'el foco al abrir');   // D-284
    tecla('ArrowDown', { en: D.activeElement }); igual(foco(), 'Nueva campaña…', '↓');   // D-392
    tecla('ArrowDown', { en: D.activeElement }); igual(foco(), 'Exportar…', '↓ otra vez');
    tecla('ArrowDown', { en: D.activeElement }); igual(foco(), 'Importar…', '↓ y otra');
    tecla('ArrowDown', { en: D.activeElement }); igual(D.activeElement && D.activeElement.getAttribute('aria-checked'), 'true', '↓ no va al tema elegido (D-381: «Tema», una sola parada)');
    tecla('ArrowDown', { en: D.activeElement }); igual(foco(), 'Nuevo cliente', '↓ no vuelve arriba');
    tecla('ArrowUp', { en: D.activeElement }); tecla('ArrowUp', { en: D.activeElement }); igual(foco(), 'Importar…', '↑ no va al último');
    let llego = false; const oy = () => { llego = true; }; D.addEventListener('keydown', oy);
    try { tecla('Escape', { en: D.activeElement }); await espera(20); } finally { D.removeEventListener('keydown', oy); }
    ok(!q('.cp-copias'), 'Esc no lo cierra'); ok(D.activeElement === mcLogo(), 'el foco no vuelve al símbolo'); ok(!llego, 'el Esc llegó al tablero');
    tecla('ContextMenu', { en: mcLogo() }); await espera(20); ok(q('.cp-copias'), 'la tecla de menú no lo abre'); mcCerrar(); await espera(20);
  });

  prueba('MO1', 'En «Vista cliente», el monograma de Uribe Visuals (terracota, 24 px) en el sitio del símbolo, sin pulsar: sin cursor, ayuda ni foco, y su clic no abre nada; igual en oscuro; fuera de la vista, el símbolo de siempre (D-264)', async () => {
    await tablero([pub(1)]); await hasta(() => M.personal, 8000, 'personal.js'); paginaCerrada(); await espera(20);
    const mono = () => q('.appbar .brand .mono');
    ok(mono() && /portal\/marca\/monograma\.svg$/.test(mono().getAttribute('src')) && mono().alt === 'Uribe Visuals', 'sin el monograma o con otro archivo: ' + (mono() && mono().outerHTML));
    igual(W.getComputedStyle(mono()).display, 'none', 'el monograma sale fuera de «Vista cliente»');
    ok(W.getComputedStyle(q('.appbar .brand svg')).display !== 'none', 'falta el símbolo fuera de «Vista cliente»');
    const ver = async osc => {
      const h = D.documentElement; if (osc) h.dataset.theme = 'dark'; else delete h.dataset.theme; await espera(20);   // sin tocar la preferencia guardada
      await conCliente(async () => {
        const b = mcLogo(), m = mono(), r = m.getBoundingClientRect(), cs = W.getComputedStyle(b);
        ok(W.getComputedStyle(m).display !== 'none' && W.getComputedStyle(b).visibility !== 'hidden', 'no se ve el monograma' + (osc ? ' en oscuro' : ''));
        igual([Math.round(r.width), Math.round(r.height)], [24, 24], 'el tamaño del monograma');
        await hasta(() => m.complete && m.naturalWidth > 0, 3000, 'que cargue el monograma');
        igual(W.getComputedStyle(b.querySelector('svg')).display, 'none', 'el símbolo sigue en «Vista cliente»');
        igual([cs.pointerEvents, b.title || '', b.tabIndex], ['none', '', -1], 'el monograma invita a pulsarlo');
        const t = q('.tabs .tab.on').getBoundingClientRect(); ok(Math.abs(t.left - r.right - 22) <= 1, 'no está a 22 px del nombre: ' + (t.left - r.right));
        b.click(); await espera(30); ok(!M.personal.abierta(), 'su clic abre la página');
      });
    };
    const t0 = D.documentElement.dataset.theme;
    try { await ver(false); await ver(true); } finally { if (t0) D.documentElement.dataset.theme = t0; else delete D.documentElement.dataset.theme; }
  });

  prueba('IC1', 'El icono de Uribe Visuals (D-265): la Mesa y las páginas del portal piden el monograma en SVG, un PNG de 32 px y el de 180 px para el iPhone, todos de portal/marca y que cargan; ninguna lleva el icono vacío', async () => {
    const paginas = [['../mesa/index.html', '../mesa/'], ['../portal/index.html', '../portal/'], ['../portal/privacidad.html', '../portal/'], ['../portal/aviso-legal.html', '../portal/']];
    for (const [url, base] of paginas) {
      const doc = new DOMParser().parseFromString(await (await fetch(url, { cache: 'no-store' })).text(), 'text/html');
      const ls = [...doc.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map(l => ({ rel: l.getAttribute('rel'), href: l.getAttribute('href'), type: l.getAttribute('type') || '', sizes: l.getAttribute('sizes') || '' }));
      ok(!ls.some(l => /^data:/.test(l.href)), url + ' sigue con el icono vacío');
      const svg = ls.find(l => l.rel === 'icon' && l.type === 'image/svg+xml'), png = ls.find(l => l.rel === 'icon' && l.sizes === '32x32'), ap = ls.find(l => l.rel === 'apple-touch-icon');
      ok(svg && png && ap, url + ' sin sus tres iconos: ' + json(ls));
      for (const [l, px] of [[svg, 0], [png, 32], [ap, 180]]) {
        ok(/(^|\/)marca\/(monograma\.svg|icono-(32|180)\.png)$/.test(l.href), url + ' pide un icono fuera de portal/marca: ' + l.href);
        const r = await fetch(base + l.href, { cache: 'no-store' }); ok(r.ok, url + ': no carga ' + l.href);
        if (px) { const b = await createImageBitmap(await r.blob()); igual([b.width, b.height], [px, px], url + ': el tamaño de ' + l.href); }
      }
    }
  });

  prueba('CP7', 'Lo que se ve de «Exportar todo» (D-249, arreglos de la revisión): en oscuro se ven las líneas entre filas; un doble clic descarga una vez; cerrar mientras se prepara no da error y suelta la mesa; cerrar con archivos sin descargar lo dice; un cliente que no se pudo preparar se reintenta; el diálogo de escribir una copia se cierra como «Cancelar»; la confirmación dice «Importar la copia»', async () => {
    await cpSembrar();
    const sub = W.crypto.subtle, dig = sub.digest;
    try {
      // en oscuro, la línea de cada fila no es del color de la tarjeta
      W.document.documentElement.dataset.theme = 'dark';
      let r = await M.copia.exportar(); ok(r && r.ok, 'no se preparó');
      const f1 = q('.detail[data-dlg="copia"] .cp-f'), card = q('.detail[data-dlg="copia"] .card');
      ok(W.getComputedStyle(f1).borderTopColor !== W.getComputedStyle(card).backgroundColor, 'en oscuro la línea es del color de la tarjeta');
      delete W.document.documentElement.dataset.theme;
      igual(W.getComputedStyle(q('.detail[data-dlg="copia"] .cp-pie')).fontSize, '12px', 'el pie no va a 12 px');
      // un doble clic: una descarga
      let n = 0; const A = W.HTMLAnchorElement.prototype, ck = A.click; A.click = function () { if (this.download) n++; else ck.call(this); };
      try { const b = q('.detail[data-dlg="copia"] [data-cp="bajar"]'); b.dispatchEvent(new W.MouseEvent('click', { bubbles: true, detail: 1 })); b.dispatchEvent(new W.MouseEvent('click', { bubbles: true, detail: 2 })); b.click(); await espera(30); }
      finally { A.click = ck; }
      igual(n, 1, 'un doble clic descarga más de una vez');
      // cerrar con archivos listos sin descargar: lo dice
      M._in.closeDetail(); await espera(60);
      ok(qa('.toasts > *').some(t => /sin descargar: «Exportar…» los vuelve a preparar/.test(t.textContent)), 'cerrar con archivos sin descargar no lo dice');
      ok(!M._in.xfer.ocupado(), 'la mesa se queda ocupada');
      // cerrar mientras se lee la mesa: sin error, la mesa libre
      M._in.clearToasts && M._in.clearToasts();
      const p = M.copia.exportar(); M._in.closeDetail(); r = await p;
      ok(r && r.cancelled && !qa('.toasts > *').some(t => /No se pudo|Cannot|null/.test(t.textContent)) && !M._in.xfer.ocupado(), 'cerrar a mitad da error o deja la mesa ocupada: ' + json(r));
      // un cliente que no se pudo preparar: «Reintentar»
      sub.digest = function (al, x) { return ArrayBuffer.isView(x) ? Promise.reject(new W.DOMException('a propósito', 'OperationError')) : dig.call(sub, al, x); };
      r = await M.copia.exportar();
      const mal = qa('.detail[data-dlg="copia"] .cp-s.mal'); ok(mal.length >= 1 && /No se pudo preparar: el navegador dio un error/.test(mal[0].textContent), 'un fallo no se dice: ' + json(r));
      sub.digest = dig;
      const fila = mal[0].closest('.cp-f'), ja = fila.dataset.a, rb = fila.querySelector('button'); igual(rb.textContent, 'Reintentar', 'sin «Reintentar»'); rb.click();
      await hasta(() => !q(`.detail[data-dlg="copia"] .cp-f[data-a="${ja}"] .cp-s.mal`) && q(`.detail[data-dlg="copia"] .cp-f[data-a="${ja}"] button:not([disabled])`), 8000, 'que se prepare al reintentar');
      M._in.closeDetail(); await espera(60);
      // la confirmación de una copia y su escritura: cerrar es «Cancelar»
      const ar = await cpExportar();
      const pc = M.importData(cpArchivos(ar));
      await hasta(() => q('.detail[data-dlg="xfer-confirm"]'), 15000, 'la confirmación');
      igual(q('.detail[data-dlg="xfer-confirm"] h3').textContent, 'Importar la copia', 'el título de la confirmación');
      M._in.closeDetail(); ok((await pc).cancelled, 'cerrar la confirmación importa');
      await M._test.vaciarTodo();
      const det = q('.detail'); let cerrado = false;
      const mo = new W.MutationObserver(() => { const pr = det.querySelector('.xprog'); if (!cerrado && pr && /Guardando \d+ de/.test(pr.textContent)) { cerrado = true; M._in.closeDetail(); } });
      mo.observe(det, { childList: true, subtree: true, characterData: true });
      const r2 = await M.importData(cpArchivos(ar), { confirm: false }).finally(() => mo.disconnect());
      ok(cerrado && r2.cancelled && r2.copia && r2.copia.parada, 'cerrar el diálogo de escribir no la para: ' + json(r2));
    } finally { sub.digest = dig; delete W.document.documentElement.dataset.theme; await cpFin(); }
  });

  // D-279: en Safari (WebKit) un trozo de un archivo (File.slice) guardado en IndexedDB ocupa el archivo ENTERO del que sale: el
  // 20/11/2026 cada foto de una parte de 2 GB ocupó 2 GB y llenó el disco. La prueba marca los trozos de los .tar (y los File hechos
  // con ellos) y mira cada put nativo: ninguno lleva uno. Falla con la 4.40 en cualquier navegador
  // (en las dos ventanas: unos .tar elegidos desde otra página son de esa página, y sus trozos también)
  async function cpEspiar(tars, fn) {
    const marca = new WeakSet(), malos = [], puts = [], P0 = W.IDBObjectStore.prototype.put, vuelta = [];
    let blobs = 0;
    const esBlob = v => /^\[object (Blob|File)\]$/.test(Object.prototype.toString.call(v));
    const lleva = (v, n = 0) => { if (!v || typeof v !== 'object' || n > 30) return false; if (esBlob(v)) { blobs++; return marca.has(v); } return Object.values(v).some(x => lleva(x, n + 1)); };
    for (const V of [W, window]) {
      const S0 = V.Blob.prototype.slice, F0 = V.File;
      V.Blob.prototype.slice = function (...a) { const b = S0.apply(this, a); if (tars.includes(this) || marca.has(this)) marca.add(b); return b; };
      V.File = new Proxy(F0, { construct: (t, a, nt) => { const f = Reflect.construct(t, a, nt); if (Array.isArray(a[0]) && a[0].some(x => marca.has(x))) marca.add(f); return f; } });
      vuelta.push(() => { V.Blob.prototype.slice = S0; V.File = F0; });
    }
    W.IDBObjectStore.prototype.put = function (v, k) { puts.push(this.name); if (lleva(v)) malos.push(`${this.name} · ${String(k)}`); return P0.apply(this, arguments); };
    try { return { r: await fn(), malos, puts, blobs: () => blobs }; } finally { vuelta.forEach(f => f()); W.IDBObjectStore.prototype.put = P0; }
  }

  prueba('CP8', 'Importar una copia en Safari (D-279): ningún archivo se guarda como un trozo del .tar (WebKit guardaría el .tar entero por cada foto), cada archivo llega con su huella e importar la misma copia otra vez no escribe ningún archivo; igual con unos .tar elegidos desde otra ventana', async () => {
    await cpSembrar();
    try {
      const antes = await cpFoto(), ar = await cpExportar();
      await M._test.vaciarTodo();
      const fs = cpArchivos(ar), e1 = await cpEspiar(fs, () => M.importData(fs, { confirm: false }));
      ok(e1.r && e1.r.ok && !e1.r.error, 'no se importó: ' + json(e1.r));
      igual(e1.malos, [], 'se guardó un trozo del .tar');
      ok(e1.blobs() >= 12, 'la espía no vio los archivos guardados: ' + e1.blobs());
      igual(await cpFoto(), antes, 'la mesa restaurada (cada archivo con su huella)');
      const fs2 = cpArchivos(ar), e2 = await cpEspiar(fs2, () => M.importData(fs2, { confirm: false }));
      ok(e2.r && !e2.r.error, 'la segunda vez falló: ' + json(e2.r));
      igual(e2.puts.filter(n => ['files', 'tfotos', 'cfacturas'].includes(n)), [], 'la segunda vez volvió a escribir archivos');
      igual(await cpFoto(), antes, 'importar dos veces cambió algo');
      await M._test.vaciarTodo();
      const fs3 = ar.map(a => new File([a.blob], a.name, { type: 'application/x-tar' })), e3 = await cpEspiar(fs3, () => M.importData(fs3, { confirm: false }));   // de esta ventana, no de la de la mesa
      ok(e3.r && e3.r.ok && !e3.r.error, 'no se importó desde otra ventana: ' + json(e3.r));
      igual(e3.malos, [], 'desde otra ventana se guardó un trozo del .tar');
      igual(await cpFoto(), antes, 'la mesa restaurada desde otra ventana');
    } finally { await cpFin(); }
  });

  prueba('CP9', 'Tope por archivo (D-279): una copia con un archivo de más del tope se rechaza sin escribir nada y lo dice; una foto del disco de más del tope no entra y avisa, ni en la bandeja ni al subir una carpeta; con el tope de siempre (200 MB) entran', async () => {
    await cpSembrar();
    try {
      igual(M._in.limiteArchivo(), 200 * 1048576, 'el tope de siempre');
      const ar = await cpExportar();
      await M._test.vaciarTodo();
      const vacia = await cpFoto();
      M._test.limiteArchivo(2000);
      const r = await M.importData(cpArchivos(ar), { confirm: false });
      ok(r && r.error && /trae un archivo de .*: la Mesa no guarda archivos de más de/.test(r.error) && /No se ha importado nada/.test(r.error), 'no se rechazó por el tope: ' + json(r));
      M._in.closeDetail();
      igual(await cpFoto(), vacia, 'el rechazo escribió algo');
      await tablero([pub(1)]);
      const f = await foto('cp-grande.jpg', 900, 900);
      igual(await M.addFiles([f]), [], 'entró una foto de más del tope');
      ok(qa('.toasts > *').some(t => /cp-grande\.jpg mide .*: la Mesa no guarda archivos de más de/.test(t.textContent)), 'sin aviso del tope');
      const sb = await M._in.empezarSubida(); let nombre = '';
      try { await M._in.entrarFoto(sb, null, f, 'image/jpeg'); } catch (e) { nombre = e.name; } finally { await M._in.acabarSubida(sb, []); }
      igual(nombre, 'ArchivoGrande', 'subir una carpeta guardó una foto de más del tope');
      M._test.limiteArchivo(0);
      igual((await M.addFiles([f])).length, 1, 'con el tope de siempre no entró');
    } finally { M._test.limiteArchivo(0); await cpFin(); }
  });

  prueba('CP10', 'La guarda (D-279): si un trozo del .tar llegara a escribirse (aquí, sin darle sus bytes a propósito), la transacción se anula, la importación se para y lo dice; no se guarda ningún archivo', async () => {
    await cpSembrar();
    const pr = M.copia._propio;
    try {
      const ar = await cpExportar();
      await M._test.vaciarTodo();
      M.copia._propio = v => Promise.resolve(v);   // un sitio que se olvidara de darle sus bytes
      const r = await M.importData(cpArchivos(ar), { confirm: false });
      M.copia._propio = pr;
      ok(r && r.cancelled && /Importación parada porque un archivo de la copia no salió con su tamaño/.test(r.parada || ''), 'no se paró: ' + json(r));
      ok(!M.copia._viva(), 'los trozos siguen vivos tras la importación');
      const n = await M._in.xfer.tx('files', 'readonly', st => st.count());
      igual(n, 0, 'se guardó un archivo');
    } finally { M.copia._propio = pr; await cpFin(); }
  });

  prueba('CP6', 'Guarda (D-249): la base de datos no tiene ningún almacén que «Exportar todo» no conozca: cada almacén de datos viaja en la copia', async () => {
    await tablero([pub(1)]);
    const dbx = await new Promise((res, rej) => { const r = W.indexedDB.open('mesa-feed'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    try {
      const hay = [...dbx.objectStoreNames].sort(), sabe = [...M._in.xfer.ALMACENES, ...(M._in.xfer.NO_VIAJAN || [])].sort();
      igual(hay, sabe, 'los almacenes de la base de datos');
      ok(!(M._in.xfer.NO_VIAJAN || []).some(n => M._in.xfer.ALMACENES.includes(n)), 'un almacén viaja y no viaja');
    } finally { dbx.close(); }
  });

  // ---------- «Exportar» con una sola copia y sus botones (ajustes de la 4.55, lote 1; D-364) ----------
  // la huella, lenta a propósito, para ver el diálogo mientras prepara (y contar lo que pide después de «Cancelar»)
  function fxLento(ms) {
    const sub = W.crypto.subtle, dig = sub.digest; const n = { v: 0 };
    sub.digest = async function (a, b) { n.v++; await espera(ms); return dig.call(sub, a, b); };
    return { n, vuelve: () => { sub.digest = dig; } };
  }
  const fxDlg = () => q('.detail:not([hidden])[data-dlg="copia"]');
  const fxEstado = () => (q('.detail[data-dlg="copia"] .cp-estado') || {}).textContent || '';
  const fxToasts = () => qa('.toasts > *').map(t => t.textContent).join(' | ');

  prueba('FX1', '«Exportar…» del símbolo va directo a la única copia (D-364, sustituye en parte D-017 y D-284): un diálogo «Exportar», sin preguntar cuál, sin «Copia ligera» a la vista; MESA.exportAll sigue por la API', async () => {
    await tablero([pub(1)]); await hasta(() => M.copia && M.copia.exportar, 8000, 'copia.js');
    try {
      mcElegir('Exportar…');
      const d = await hasta(() => fxDlg(), 3000, 'el diálogo de la copia');
      igual(d.querySelector('h3').textContent, 'Exportar', 'el título');
      ok(!d.querySelector('input[type="radio"]') && !/ligera/i.test(d.textContent) && !/1080/.test(d.textContent), 'sigue ofreciendo la copia ligera: ' + d.textContent);
      ok(/tamaño original/.test(d.textContent) && /un \.tar por cliente y uno general/.test(d.textContent), 'no dice qué hace: ' + d.textContent);
      await hasta(() => qa('.detail[data-dlg="copia"] [data-cp="bajar"]').length && qa('.detail[data-dlg="copia"] [data-cp="bajar"]').every(b => !b.disabled), 15000, 'las filas listas');
      M._in.closeDetail();
      const b = await M.exportAll({ returnBlob: true });
      ok(b && b.size > 100, 'MESA.exportAll ya no da el .json');
    } finally { M._in.closeDetail(); }
  });

  prueba('FX2', 'Cada clic en un «Descargar» encendido responde (A55-3): clics seguidos (detail 2 y 3) pasado el freno descargan; el freno va por tiempo y se ve en el botón («Lanzada», sin apagarse el foco) y luego «Otra vez»', async () => {
    await cpSembrar();
    try {
      const r = await M.copia.exportar(); ok(r && r.ok, 'no se preparó: ' + json(r));
      let n = 0; const A = W.HTMLAnchorElement.prototype, ck = A.click; A.click = function () { if (this.download) n++; else ck.call(this); };
      try {
        const b = q('.detail[data-dlg="copia"] [data-cp="bajar"]'); b.focus();
        const clic = det => b.dispatchEvent(new W.MouseEvent('click', { bubbles: true, detail: det }));
        clic(1); await espera(20);
        igual(n, 1, 'el primer clic no descarga');
        ok(b.getAttribute('aria-disabled') === 'true' && !b.disabled && /Lanzada/.test(b.textContent), 'el freno no se ve en el botón: ' + b.outerHTML);
        ok(D.activeElement === b, 'el foco se va del botón al frenarlo');
        clic(2); clic(1); await espera(20); igual(n, 1, 'durante el freno descarga otra vez');
        await espera(1600);
        ok(!b.getAttribute('aria-disabled') && b.textContent === 'Otra vez', 'tras el freno no vuelve «Otra vez»: ' + b.outerHTML);
        clic(2); await espera(20); igual(n, 2, 'un clic seguido (detail 2) tras el freno no hace nada');
        await espera(1600);
        clic(3); await espera(20); igual(n, 3, 'el tercero seguido (detail 3) no hace nada');
      } finally { A.click = ck; }
    } finally { await cpFin(); }
  });

  prueba('FX3', 'Mientras prepara se ve cuánto falta (D-364): «Leyendo la Mesa…», «Preparando <cliente> · N de M» con su barra, y las filas (una por parte, desde el principio) no cambian de sitio', async () => {
    await cpSembrar();
    const L = fxLento(120);
    try {
      M.copia._test.parteMax(60000);       // varias partes: sus filas, desde el principio
      const vistos = []; let det = null, barras = [], filas0 = null, topes0 = null;
      const p = M.copia.exportar(); vistos.push(fxEstado());   // dibujado ya, antes de su primer await
      det = q('.detail'); const mo = new W.MutationObserver(() => {
        const e = fxEstado(); if (e && vistos[vistos.length - 1] !== e) vistos.push(e);
        const bar = q('.detail[data-dlg="copia"] .cp-barra'); if (bar) barras.push(+bar.getAttribute('aria-valuenow'));
        const bs = qa('.detail[data-dlg="copia"] [data-cp="bajar"]'); if (bs.length > 1 && !topes0) { topes0 = bs.map(b => Math.round(b.getBoundingClientRect().top)); filas0 = bs.length; }
      });
      mo.observe(det, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-valuenow'] });
      const r = await p; mo.disconnect(); ok(r && r.ok, 'no se preparó: ' + json(r));
      ok(vistos[0] && /Leyendo la Mesa…/.test(vistos[0]), 'no dice «Leyendo la Mesa…»: ' + json(vistos));
      ok(vistos.some(t => new RegExp(`^Preparando ${NOMBRE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} · 1 de 3$`).test(t)) && vistos.some(t => /^Preparando General · 3 de 3$/.test(t)), 'no dice qué prepara y cuántos: ' + json(vistos));
      ok(barras.length && barras.every((x, i) => !i || x >= barras[i - 1]) && barras[barras.length - 1] === 100, 'la barra no avanza hasta el final: ' + json(barras.slice(-6)));
      const bs = qa('.detail[data-dlg="copia"] [data-cp="bajar"]');
      ok(filas0 > 3, 'no había una fila por parte desde el principio: ' + filas0);
      igual(bs.length, filas0, 'al final hay otro número de filas');
      igual(bs.map(b => Math.round(b.getBoundingClientRect().top)), topes0, 'las filas cambiaron de sitio mientras preparaba');
      ok(/Listo|Lista/.test(fxEstado()), 'al acabar no dice que está listo: ' + fxEstado());
      // con cifras tabulares, la letra de la Mesa separa también los dos puntos y el punto: «Listo : descarga cada archivo .»
      igual(W.getComputedStyle(q('.detail[data-dlg="copia"] .cp-estado')).fontVariantNumeric, 'normal', 'la línea de estado lleva cifras tabulares');
    } finally { L.vuelve(); await cpFin(); }
  });

  prueba('FX4', '«Cancelar» a la vista mientras prepara (D-364): para de preparar (ni una huella más), cierra, suelta la mesa y deja exportar otra vez sin recargar; lo ya descargado se queda; sin nada que preparar, no hay «Cancelar»', async () => {
    await cpSembrar();
    const L = fxLento(150);
    try {
      const p = M.copia.exportar();
      const b = await hasta(() => q('.detail[data-dlg="copia"] [data-cp="cancelar"]'), 3000, '«Cancelar» a la vista');
      ok(b.offsetParent !== null && /Cancelar/.test(b.textContent), '«Cancelar» no se ve');
      await hasta(() => /Preparando/.test(fxEstado()), 8000, 'que empiece a preparar');
      b.click(); const quedaba = L.n.v;
      const r = await p; ok(r && r.cancelled, 'no dice que se canceló: ' + json(r));
      ok(!fxDlg(), 'el diálogo sigue abierto'); ok(!M._in.xfer.ocupado(), 'la mesa se queda ocupada');
      ok(/Exportación cancelada/.test(fxToasts()), 'no lo dice: ' + fxToasts());
      await espera(700); ok(L.n.v <= quedaba + 1, `siguió calculando huellas tras cancelar: ${quedaba} → ${L.n.v}`);
      L.vuelve();
      const r2 = await M.copia.exportar(); ok(r2 && r2.ok && fxDlg(), 'no deja exportar otra vez: ' + json(r2));
      ok(!q('.detail[data-dlg="copia"] [data-cp="cancelar"]:not([hidden])'), 'preparada entera, sigue «Cancelar»');
    } finally { L.vuelve(); await cpFin(); }
  });

  prueba('FX5', 'Abrir «Exportar» con uno ya abierto lo dice, en vez de no hacer nada, y no toca el que hay (D-364)', async () => {
    await cpSembrar();
    try {
      await M.copia.exportar(); const d = fxDlg(); ok(d, 'sin el diálogo');
      M._in.clearToasts && M._in.clearToasts();
      const r = await M.copia.exportar();
      ok(r && r.error && fxDlg() === d && qa('.detail[data-dlg="copia"] [data-cp="bajar"]').length, 'se perdió el diálogo: ' + json(r));
      ok(/«Exportar» ya está abierto/.test(fxToasts()), 'no dice que ya está abierto: ' + fxToasts());
    } finally { await cpFin(); }
  });

  prueba('FX6', 'Al terminar la copia completa salen la revisión del mes abierto y los huecos de foto de otros meses (D-364, D-037, D-040), dentro del diálogo y sin quitarle las descargas; sin nada que mirar, nada', async () => {
    await cpSembrar();
    try {
      await M.open(`${CLIENTE}-${MES}`);
      await abrirEditor('r2'); accion('sl-add'); const p = ed().i; compDe(p).els.push(huecoEl('hx', 0.1, 0.1, 0.8, 0.8)); await aplicarEditor();
      await hasta(() => (M.plan().find(x => x.slotId === 'r2') || {})['hueco vacío'], 4000, 'el hueco vacío');
      // un hueco en un mes que no está abierto: el mismo, guardado como el de octubre
      await M.flush();
      const mio = (await M._in.idbAll('boards')).find(b => b.key === `${CLIENTE}-${MES}`);
      await M._in.idbPut('boards', `${CLIENTE}-2026-10`, { ...JSON.parse(JSON.stringify(mio)), key: `${CLIENTE}-2026-10`, month: '2026-10' });
      const r = await M.copia.exportar(); ok(r && r.ok, 'no se preparó: ' + json(r));
      const rev = await hasta(() => q('.detail[data-dlg="copia"] .cp-rev:not([hidden])'), 15000, 'la revisión dentro del diálogo');
      ok(fxDlg() && qa('.detail[data-dlg="copia"] [data-cp="bajar"]').length >= 3, 'se perdieron las descargas');
      ok(!q('.detail[data-dlg="revisar"]') && !q('.detail[data-dlg="huecos"]'), 'se abrió otro diálogo encima');
      const t = rev.textContent;
      ok(/hueco de foto vacío/i.test(t) && /Carrusel 1\.2|Carrusel 1\.1/.test(t), 'no dice el hueco del mes abierto: ' + t);
      ok(/octubre 2026/i.test(t) && /otros meses/.test(t), 'no dice el hueco del otro mes: ' + t);
      ok(!rev.querySelector('button, a'), 'los puntos se pulsan y cerrarían la copia');
    } finally { await cpFin(); }
  });

  prueba('FX7', 'Importar (D-364): «Cancelar» vale también «preparando la copia» y al leer un .json, sin importar nada; guardando los registros sale apagado y dice por qué', async () => {
    await cpSembrar();
    try {
      const ar = await cpExportar();
      const json0 = await M.exportAll({ returnBlob: true });
      await M._test.vaciarTodo();
      // a) la copia, en «Preparando la copia…» (tras comprobar las huellas)
      const det = () => q('.detail');
      const alVer = (fn) => { const mo = new W.MutationObserver(() => { if (fn()) mo.disconnect(); }); mo.observe(det(), { childList: true, subtree: true, characterData: true, attributes: true }); return mo; };
      let pulsado = false;
      const mo = alVer(() => { const pr = det().querySelector('.cp-prog'), b = det().querySelector('[data-cp="parar"]'); if (pr && /Preparando la copia/.test(pr.textContent) && b && !b.disabled) { pulsado = true; b.click(); return true; } return false; });
      const pa = M.importData(cpArchivos(ar));
      const ra = await Promise.race([pa, hasta(() => q('.detail[data-dlg="xfer-confirm"]'), 15000, 'confirmación').then(() => { M._in.closeDetail(); return { confirmo: true }; })]);
      mo.disconnect();
      ok(pulsado, 'no llegó a «Preparando la copia…»');
      ok(ra && ra.cancelled && !ra.confirmo, '«Cancelar» no hizo nada al preparar: salió la confirmación ' + json(ra));
      igual((await M._in.idbAll('boards')).length, 0, 'importó algo');
      // b) un .json: leyendo, con «Cancelar»
      let pb = null;
      const mo2 = alVer(() => { const b = det().querySelector('[data-cp="parar"]'); if (b && !b.disabled) { pb = b.textContent; b.click(); return true; } return false; });
      const pj = M.importData(json0);
      const rj = await Promise.race([pj, hasta(() => q('.detail[data-dlg="xfer-confirm"]'), 20000, 'confirmación .json').then(() => { M._in.closeDetail(); return { confirmo: true }; })]);
      mo2.disconnect();
      ok(pb === 'Cancelar', 'al leer un .json no hay «Cancelar»');
      ok(rj && rj.cancelled && !rj.confirmo, '«Cancelar» no paró el .json: ' + json(rj));
      igual((await M._in.idbAll('boards')).length, 0, 'importó algo del .json');
      ok(!M._in.xfer.ocupado(), 'la mesa se queda ocupada');
      // c) guardando los registros: apagado y dice por qué
      let visto = null;
      const mo3 = alVer(() => { const dd = det(), b = dd.querySelector('.xparar'), por = dd.querySelector('.cp-porque'); if (b && b.disabled && por && por.textContent) { visto = por.textContent; return true; } return false; });
      const rc = await M.importData(cpArchivos(ar), { confirm: false }); mo3.disconnect();
      ok(rc && rc.ok, 'no importó: ' + json(rc));
      ok(visto && /ya no se puede cancelar/.test(visto), 'guardando los registros no dice por qué está apagado: ' + visto);
    } finally { await cpFin(); }
  });

  // ---------- el diario de cambios (D-250) ----------
  // la guarda: cada escritura que la mesa hace en IndexedDB, vista desde los métodos nativos, pasó por el envoltorio de tx() (o es
  // del propio diario, o de una transacción sin diario a propósito, o de la actualización de versión, que apunta a mano); la que
  // no, es una fuga. Se instala al empezar la batería y se mira en DJ2 y al terminar
  // each transaction of the mesa's base keeps its writes (store, key) and its journal's notes; when it completes, each write needs
  // its note [store, key] or [store] in that same transaction: «it went through the wrapper» isn't enough, «it left its note» is
  const djFugas = [];
  function djGuarda() {
    mvQuieta();
    if (!M._test.djSin || W.__djGuarda) return; W.__djGuarda = true;
    const POR = new W.WeakMap(), kj = k => { try { return JSON.stringify(k); } catch (e) { return String(k); } };
    const de = t => { let x = POR.get(t); if (!x) { x = { esc: [], notas: new Set() }; POR.set(t, x);
      t.addEventListener('complete', () => { if (t.mode === 'versionchange' || M._test.djSin(t)) return;
        for (const w of x.esc) if (!(w.a === 'nube' && w.k.startsWith('["o",')) && !x.notas.has(w.a + '|' + w.k) && !x.notas.has(w.a + '|*')) djFugas.push(`${w.m} en ${w.a} sin su nota: ${w.pila}`); }); }
      return x; };
    const vigila = (proto, metodos, almDe, claveDe) => metodos.forEach(m => { const f = proto[m]; if (!f) return;
      proto[m] = function (...a) {
        const st = almDe(this), t = st.transaction, r = f.apply(this, a);
        if (t.db.name !== 'mesa-feed') return r;
        const x = de(t);
        if (st.name === 'diario') { if (m === 'put') { const k = a[1]; x.notas.add(k.length === 1 ? k[0] + '|*' : k[0] + '|' + kj(k[1])); } }
        else { const k = claveDe(this, m, a); if (k !== null) x.esc.push({ m, a: st.name, k: k === '*' ? '*' : kj(k), pila: String(new Error().stack || '').split('\n').slice(2, 5).map(s => s.trim()).join(' < ') }); }
        return r;
      }; });
    const llaves = W.IDBObjectStore.prototype.getAllKeys, rango = q => q instanceof W.IDBKeyRange || q instanceof IDBKeyRange;
    const borrar = W.IDBObjectStore.prototype.delete;
    W.IDBObjectStore.prototype.delete = function (q) {   // a range: each key it removes needs its own note
      if (rango(q) && this.transaction.db.name === 'mesa-feed' && this.name !== 'diario') {
        const x = de(this.transaction), g = llaves.call(this, q), a = this.name;
        g.onsuccess = () => g.result.forEach(k => x.esc.push({ m: 'delete por rango', a, k: kj(k), pila: '' }));
        return borrar.call(this, q);
      }
      return borrar.call(this, q);
    };
    vigila(W.IDBObjectStore.prototype, ['put', 'add', 'delete', 'clear'], o => o, (o, m, a) => m === 'clear' ? '*' : m === 'delete' ? (rango(a[0]) ? null : a[0]) : a[1]);
    vigila(W.IDBCursor.prototype, ['update', 'delete'], c => c.source.objectStore || c.source, c => c.primaryKey);
  }
  // the journal empty at the end, and no write without its note (DJ3 and the battery's own end)
  async function djLimpiar() {   // empties it first, always; then says what was wrong
    await espera(20);
    const fugas = djFugas.splice(0);
    let queda = 0;
    if (M._in.diario) { await M._in.diario.vaciar(); queda = (await M._in.diario.leer()).length; }
    if (fugas.length) throw new Error(`escrituras sin su nota en el diario: ${fugas.length} (${fugas.slice(0, 2).join(' | ')})`);
    if (queda) throw new Error('el diario no quedó vacío');
  }
  const djLeer = async () => (await M._in.diario.leer()) || [];
  const djHay = (l, a, k) => l.some(e => e.a === a && (k === undefined ? true : k === null ? e.k == null : e.k === k));

  prueba('DJ1', 'El diario de cambios (D-250): cada tipo de escritura apunta su almacén y su clave en la misma transacción (put, add, delete, un put dentro de onsuccess, varios almacenes a la vez, el update y el delete de un cursor), un borrado por rango apunta cada clave que borra y un vaciado «todo el almacén otra vez»; una transacción que se aborta no deja ni el cambio ni la nota; tx() no admite el diario en su ámbito; la vía sin diario no deja rastro; nunca el valor', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    await M._in.diario.vaciar(); igual(await djLeer(), [], 'el diario no se vació');
    // fotos (idbPut), la bandeja y el tablero (una transacción de dos almacenes, put en onsuccess)
    const [f] = await poner('r1', [await foto('dj1.jpg')]); await M.flush();
    let l = await djLeer();
    ok(djHay(l, 'files', f) && djHay(l, 'boards', `${CLIENTE}-${MES}`) && djHay(l, 'bandejas', CLIENTE), 'falta la foto, el tablero o la bandeja: ' + json(l.map(e => [e.a, e.k])));
    ok(l.every(e => typeof e.t === 'number' && typeof e.v === 'string' && e.v && Object.keys(e).sort().join() === 'a,k,t,v'), 'una entrada no tiene la forma {a, k, t, v}: ' + json(l[0]));
    ok(!JSON.stringify(l).includes('dj1.jpg'), 'el diario guarda valores');
    // editarCliente: get y put dentro de onsuccess; abortado: sin nota
    await M._in.diario.vaciar();
    await M._in.editarCliente(CLIENTE, o => ({ ...o, handle: 'dj.uno' }));
    ok(djHay(await djLeer(), 'clients', CLIENTE), 'editarCliente no se apunta');
    await M._in.diario.vaciar();
    await M._in.xfer.tx('clients', 'readwrite', st => { st.put({ id: 'dj-abortado', name: 'x' }, 'dj-abortado'); st.transaction.abort(); }).catch(() => null);
    ok(!djHay(await djLeer(), 'clients', 'dj-abortado') && !(await M._in.idbGet('clients', 'dj-abortado')), 'una transacción abortada tras escribir deja su nota (o su cambio)');
    // add, delete, cursor (update y delete), por rango y clear, con tx como lo usan los módulos
    const X = M._in.xfer;
    await X.tx('ubicaciones', 'readwrite', st => { st.add({ id: 'ub-dj1', nombre: 'Dj', locationId: '1', at: '' }, 'ub-dj1'); st.put({ id: 'ub-dj2', nombre: 'Dj2', locationId: '2', at: '' }, 'ub-dj2'); });
    l = await djLeer(); ok(djHay(l, 'ubicaciones', 'ub-dj1') && djHay(l, 'ubicaciones', 'ub-dj2'), 'add o put no se apuntan');
    await M._in.diario.vaciar();
    await M._in.idbDel('ubicaciones', 'ub-dj2');
    igual((await djLeer()).map(e => [e.a, e.k]), [['ubicaciones', 'ub-dj2']], 'un delete no se apunta (solo)');
    await M._in.diario.vaciar();
    await X.tx('ubicaciones', 'readwrite', st => { const r = st.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; if (c.key === 'ub-dj1') c.update({ ...c.value, nombre: 'Dj cursor' }); c.continue(); }; });
    igual((await djLeer()).map(e => [e.a, e.k]), [['ubicaciones', 'ub-dj1']], 'el update de un cursor no se apunta (solo)');
    await M._in.diario.vaciar();
    await X.tx('ubicaciones', 'readwrite', st => { const r = st.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; if (c.key === 'ub-dj1') c.delete(); c.continue(); }; });
    ok(djHay(await djLeer(), 'ubicaciones', 'ub-dj1') && !(await M._in.idbGet('ubicaciones', 'ub-dj1')), 'el delete de un cursor no se apunta');
    // por rango: cada clave que borra, ni más ni «todo el almacén» (el lote 3 borraría arriba lo que aquí falta)
    const mk = [`${CLIENTE}|2026-10`, `${CLIENTE}|2026-11`], otro = `${CLIENTE2}|2026-11`;
    await X.tx('meses', 'readwrite', st => [...mk, otro].forEach(k => st.put({ porque: 'dj', at: 1 }, k)));
    await M._in.diario.vaciar();
    await X.tx('meses', 'readwrite', st => st.delete(W.IDBKeyRange.bound(CLIENTE + '|', CLIENTE + '|￿')));
    igual((await djLeer()).map(e => [e.a, e.k]).sort(), mk.map(k => ['meses', k]), 'un borrado por rango no apunta justo lo que borra');
    ok(await M._in.idbGet('meses', otro), 'el rango borró de más');
    await M._in.idbDel('meses', otro);
    await M._in.diario.vaciar();
    await M._test.ubBorrar();
    l = await djLeer(); ok(djHay(l, 'ubicaciones', null), 'un vaciado no apunta el almacén entero: ' + json(l.map(e => [e.a, e.k])));
    // tx() con el diario en su ámbito: se niega (una escritura así no apuntaría nada)
    let no = null; await X.tx(['ubicaciones', 'diario'], 'readwrite', st => st.ubicaciones.put({ id: 'ub-dj5' }, 'ub-dj5')).catch(e => { no = e; });
    ok(no && /diario/.test(no.message) && !(await M._in.idbGet('ubicaciones', 'ub-dj5')), 'tx() escribe con el diario en su ámbito');
    // la vía sin diario (lote 3): no deja rastro
    await M._in.diario.vaciar();
    await M._in.diario.sinDiario('ubicaciones', 'readwrite', st => st.put({ id: 'ub-dj3', nombre: 'Del servidor', locationId: '3', at: '' }, 'ub-dj3'));
    igual(await djLeer(), [], 'la vía sin diario deja rastro');
    await M._in.diario.sinDiario('ubicaciones', 'readwrite', st => st.delete('ub-dj3'));
    // quitar: solo lo que no cambió desde que se leyó
    await M._in.idbPut('ubicaciones', 'ub-dj4', { id: 'ub-dj4', nombre: 'Cuatro', locationId: '4', at: '' });
    const vista = await djLeer();
    await M._in.idbPut('ubicaciones', 'ub-dj4', { id: 'ub-dj4', nombre: 'Cuatro otra vez', locationId: '4', at: '' });
    await M._in.diario.quitar(vista);
    ok(djHay(await djLeer(), 'ubicaciones', 'ub-dj4'), 'quitar se lleva una nota que cambió después de leerla');
    await M._in.diario.quitar(await djLeer()); igual(await djLeer(), [], 'quitar no se lleva lo leído');
    await M._in.idbDel('ubicaciones', 'ub-dj4'); await M._in.diario.vaciar();
  });

  prueba('DJ2', 'Guarda del diario (D-250): en el código, solo mesa.js abre la base de datos y sus transacciones, y cada línea que lo hace lleva su marca «idb-crudo»; en lo que va de batería, ninguna escritura vista desde los métodos nativos de IndexedDB se hizo fuera del envoltorio de tx()', async () => {
    const ix = await (await W.fetch('index.html?dj=' + Date.now())).text(), mods = [...ix.matchAll(/<script[^>]*\ssrc="([^"?]+)/g)].map(m => m[1]);   // the mesa empties the body: its modules, from index.html
    ok(mods.includes('mesa.js') && mods.includes('copia.js') && mods.length >= 17, 'los módulos de index.html: ' + mods.join(', '));
    const malas = [], ACCESO = /indexedDB\s*\.\s*(open|deleteDatabase)|\.\s*transaction\s*\(|\[\s*['"`]transaction['"`]\s*\]|\.\s*objectStore\s*\(|\.\s*source\s*\.\s*(put|add|delete|clear)\b|\bIDBDatabase\b|\bIDBObjectStore\b/g;
    let accesos = 0, sin = 0;
    for (const m of mods) {
      const t = await (await W.fetch(m + '?dj=' + Date.now())).text();
      t.split('\n').forEach((l, i) => {
        const n = (l.match(ACCESO) || []).length;
        if (m === 'mesa.js' && /idb-crudo/.test(l)) accesos += n; else if (n) malas.push(`${m}:${i + 1}`);
        if (/\b(txS|s)inDiario\b/.test(l)) { if (m === 'mesa.js') sin++; else malas.push(`${m}:${i + 1} (sinDiario)`); }
      });
    }
    igual(malas, [], 'accesos a IndexedDB fuera de tx() (o la vía sin diario fuera de mesa.js)');
    igual(accesos, 7, 'los accesos crudos de mesa.js, todos en sus líneas «idb-crudo» (la apertura, la actualización de versión y txCon; el séptimo, la entrada de un original en la cola de la nube, D-1063)');
    igual(sin, 49, 'las líneas de mesa.js que nombran la vía sin diario (sus comentarios, su definición y M._in.diario: 8; el lote 3, a sabiendas: el almacén de la nube, lo que baja del servidor y los borrados de archivos solo de aquí, D-253 y D-256; el lote 4: el registro de los archivos, lo que hay arriba en cada sitio y las fotos que bajan, D-259; el lote 4 de «Varios aparatos»: las bases y las cuentas de la sombra, seis, D-1022); el lote 8: la cola de los originales, 4, D-1063; el lote 9: la cabecera de la mudanza y mirar las fotos sin guardarlas, 3, D-1073');
    // dentro de una transacción con diario, una escritura por el almacén crudo (req.source): la guarda la ve
    const antes0 = djFugas.length;
    await M._in.xfer.tx('ubicaciones', 'readwrite', st => { const g = st.count(); g.onsuccess = () => { g.source.put({ id: 'ub-fuga2' }, 'ub-fuga2'); }; });
    await espera(10);
    ok(djFugas.length === antes0 + 1 && /put en ubicaciones sin su nota/.test(djFugas[djFugas.length - 1]), 'la guarda no ve una escritura sin su nota dentro de una transacción con diario: ' + json(djFugas.slice(antes0)));
    djFugas.pop(); await M._in.diario.sinDiario('ubicaciones', 'readwrite', st => st.delete('ub-fuga2'));
    // y una escritura nueva que se saltara el envoltorio, la guarda la ve
    const antes = djFugas.length;
    const dbx = await new Promise((res, rej) => { const r = W.indexedDB.open('mesa-feed'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    try { await new Promise((res, rej) => { const t = dbx.transaction('ubicaciones', 'readwrite'); t.objectStore('ubicaciones').put({ id: 'ub-fuga' }, 'ub-fuga'); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
    finally { dbx.close(); }
    await espera(10);
    ok(djFugas.length === antes + 1 && /put en ubicaciones sin su nota/.test(djFugas[djFugas.length - 1]), 'la guarda no ve una escritura sin diario');
    djFugas.pop(); await M._in.diario.sinDiario('ubicaciones', 'readwrite', st => st.delete('ub-fuga'));
    igual(djFugas, [], 'escrituras sin su nota en el diario en lo que va de batería');
  });

  prueba('DJ3', 'La batería no deja basura en el diario (D-250): lo que escribe se apunta, «vaciar» lo deja vacío y la batería lo vacía (y lo comprueba) al terminar', async () => {
    await tablero([pub(1)]); await M.flush();
    ok((await djLeer()).length > 0, 'lo escrito no está en el diario');
    await djLimpiar();
    igual(await djLeer(), [], 'vaciar no lo deja vacío');
    // con una escritura sin su nota, djLimpiar falla y aun así deja el diario vacío
    await M._in.idbPut('ubicaciones', 'ub-dj6', { id: 'ub-dj6' }); djFugas.push('una fuga de prueba');
    let fallo = null; await djLimpiar().catch(e => { fallo = e; });
    ok(fallo && /fuga de prueba/.test(fallo.message), 'djLimpiar no avisa de una escritura sin su nota');
    igual(await djLeer(), [], 'djLimpiar no vacía el diario cuando algo falla');
    await M._in.idbDel('ubicaciones', 'ub-dj6'); await djLimpiar();
    ok(/djLimpiar\(\)/.test(String(pasar)), 'la batería no vacía el diario al terminar');
  });

  async function preparar() {
    const fr = $('mesa');
    // the invoices the Mesa creates alone (D-533) stay off in the battery: its tests turn them on (MESA._test.solas)
    try { sessionStorage.setItem('mesa-solas-prueba', 'no'); } catch (e) { /* */ }
    await new Promise(r => { fr.onload = r; fr.src = '../mesa/index.html?regresion=' + Date.now(); });
    W = fr.contentWindow; D = W.document;
    await hasta(() => W.MESA && W.MESA.status && W.MESA.libre && W.MESA.libre.version && W.MESA._in && W.MESA.revisar && W.MESA.diseno, 15000, 'que carguen mesa.js, libre.js, revisar.js y diseno.js');
    M = W.MESA;
    if (M._test.reloj) M._test.reloj(RELOJ_PRUEBAS);
    djGuarda();                                     // the journal's guard watches every test, also after a test reloads the mesa (D-250)
    await hasta(() => M.carpetasUI, 15000, 'carpetas.js');
    M.cfg.margenSubida = 0;                         // el cupo de un Chrome sin ventana es pequeño: el margen se prueba aparte (C16, C17)
    // index.html lanza MESA.boot() sin esperarlo: termina cuando la mesa tiene su armazón y no está cambiando de tablero
    await hasta(() => M._in.shellReady() && !M._in.switching(), 15000, 'que la mesa termine de arrancar');
    ok(!M._in.locked, 'la mesa está abierta en otra pestaña de este puerto: ciérrala');
    // la mesa arranca en la página personal (D-180): las pruebas trabajan con el tablero a la vista
    await hasta(() => M.personal || (W.MESA_CARGA || {}).personal === 'fallo', 15000, 'personal.js').catch(() => null);
    if (M.personal) M.personal.cerrar();
    const tareasAjenas = await M._in.idbAll('tareas').catch(() => []);
    ok(!(tareasAjenas || []).length, 'este puerto tiene tareas o notas de la página personal: pasa la batería en una copia con un puerto nuevo');
    const ajenos = [...(await M.boards()).filter(b => !DE_PRUEBA(b.client)).map(b => b.key), ...(await M.clients()).filter(c => !DE_PRUEBA(c.id)).map(c => c.id)];
    ok(!ajenos.length, `este puerto tiene datos que no son de prueba (${ajenos.slice(0, 4).join(', ')}${ajenos.length > 4 ? '…' : ''}): pasa la batería en una copia con un puerto nuevo`);
  }
  // lo que la mesa deja en localStorage (último tablero, guías…) vuelve a como estaba antes de la batería
  const lsFoto = () => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]));
  function lsVolver(f) {
    Object.keys(localStorage).forEach(k => { if (!(k in f)) localStorage.removeItem(k); });
    Object.entries(f).forEach(([k, v]) => { if (localStorage.getItem(k) !== v) localStorage.setItem(k, v); });
  }
  // ---------- portal de clientes, lote 2: «Web del cliente» (D-241) ----------
  const WB_URL = 'https://pruebasfalsas.supabase.co';
  // Un servidor de mentira en memoria: lo que la Mesa envía queda en `db` y `archivos`; `fallar` simula la red caída.
  function wbServidor(f0) {
    const db = { clientes: [], publicaciones: [], sesiones: [], meses: [], pagos: [], aprobaciones: [], comentarios: [], lecturas: [], entregas: [], tareas_notas: [], comentarios_sesion: [] }, archivos = new Map(), pedidos = [];
    const sv = { db, archivos, pedidos, fallar: false, f0 };   // f0: the frame's own fetch (another frame, D-267: its own)
    const resp = (st, j) => new W.Response(j === undefined || st === 204 ? null : JSON.stringify(j), { status: st, headers: { 'Content-Type': 'application/json' } });
    const CLAVE = { clientes: ['id'], publicaciones: ['cliente_id', 'pid'], sesiones: ['cliente_id', 'id'], meses: ['cliente_id', 'mes'], pagos: ['cliente_id', 'id'], aprobaciones: ['id'], comentarios: ['id'], lecturas: ['cliente_id'], entregas: ['cliente_id', 'id'], tareas_notas: ['cliente_id', 'id'], comentarios_sesion: ['id'] };   // a sporadic client's (D-378)
    const lista = v => v.slice(1, -1).split(',').map(x => x.replace(/^"|"$/g, ''));
    const pasa = filtro => r => filtro.every(([k, v]) => {
      const i = v.indexOf('.'), op = v.slice(0, i), val = v.slice(i + 1);
      if (op === 'eq') return String(r[k]) === val;
      if (op === 'in') return lista(val).includes(String(r[k]));
      if (op === 'not' && val.startsWith('in.')) return !lista(val.slice(3)).includes(String(r[k]));
      return true;
    });
    sv.fetch = async (url, op = {}) => {
      const u = new URL(String(url), location.href); if (u.origin !== WB_URL) return sv.f0(url, op);
      if (sv.fallar) throw new TypeError('sin red (prueba)');
      if (sv.lento) await new Promise(r => setTimeout(r, sv.lento));
      const met = (op.method || 'GET').toUpperCase(), ruta = u.pathname;
      let cuerpo = op.body; if (typeof cuerpo === 'string') { try { cuerpo = JSON.parse(cuerpo); } catch (e) { /* tal cual */ } }
      pedidos.push({ met, ruta: ruta + u.search, cuerpo: cuerpo instanceof W.Blob ? '[archivo]' : cuerpo });
      if (ruta === '/rest/v1/rpc/es_dueno') return resp(200, true);
      let m = ruta.match(/^\/storage\/v1\/object\/list\/(\w+)$/);
      if (m) { const pre = m[1] + '/' + cuerpo.prefix + '/'; return resp(200, [...archivos.keys()].filter(k => k.startsWith(pre)).map(k => ({ id: k, name: k.slice(pre.length) }))); }
      m = ruta.match(/^\/storage\/v1\/object\/(\w+)\/(.+)$/);
      if (m && met === 'POST') { archivos.set(m[1] + '/' + m[2], cuerpo); return resp(200, { Key: m[2] }); }
      m = ruta.match(/^\/storage\/v1\/object\/(\w+)$/);
      if (m && met === 'DELETE') { (cuerpo.prefixes || []).forEach(r => archivos.delete(m[1] + '/' + r)); return resp(200, []); }
      m = ruta.match(/^\/rest\/v1\/(\w+)$/); if (!m || !db[m[1]]) return resp(404, { message: 'ruta' });
      const t = m[1], f = pasa([...u.searchParams].filter(([k]) => !['select', 'on_conflict'].includes(k)));
      if (met === 'GET') return resp(200, db[t].filter(f));
      if (met === 'POST') { for (const x0 of [].concat(cuerpo)) { const x = t === 'comentarios' && !x0.id ? { id: 'k' + db.comentarios.length, hora: new Date().toISOString(), de_kevin: true, autor_nombre: 'Kevin', resuelto: null, diapositiva: null, ...x0 } : t === 'comentarios_sesion' && !x0.id ? { id: 'ks' + db.comentarios_sesion.length, hora: new Date().toISOString(), de_kevin: true, autor_nombre: 'Kevin', resuelto: null, ...x0 } : x0; const i = db[t].findIndex(r => CLAVE[t].every(k => r[k] === x[k])); if (i >= 0) db[t][i] = { ...db[t][i], ...x }; else db[t].push({ ...x }); } return resp(201); }
      if (met === 'PATCH') { db[t].filter(f).forEach(r => Object.assign(r, cuerpo)); return resp(204); }
      if (met === 'DELETE') { db[t] = db[t].filter(r => !f(r)); return resp(204); }
      return resp(405, {});
    };
    return sv;
  }
  async function conWeb(fn) {
    await hasta(() => M.web && M.web.listo, 8000, 'web.js'); await M.web.listo();
    const W0 = W, f0 = W.fetch, sv = wbServidor(f0.bind(W)); W.fetch = sv.fetch;
    sv.enMarco = () => { const n = W.fetch; sv.f0 = n.bind(W); sv.nativo = n; W.fetch = sv.fetch; };   // the same server in the frame loaded since (D-267)
    W.localStorage.setItem('mesa-web-proyecto', JSON.stringify({ url: WB_URL, publica: 'sb_publishable_prueba' }));
    try { return await fn(sv); }
    finally {
      const c = M.web._sb(); if (c) c._sesion(null); W.fetch = W === W0 ? f0 : sv.nativo || W.fetch; W.localStorage.removeItem('mesa-web-proyecto');
      Object.keys(W.localStorage).filter(k => /^mesa-web-(huella|leido):/.test(k)).forEach(k => W.localStorage.removeItem(k));   // cada prueba, como una Mesa que nunca envió
      M._in.renderBar();
    }
  }
  const wbSesion = () => M.web._sb()._sesion({ access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { id: 'u-kevin', email: 'kevin@prueba.test' } });

  prueba('NL1', 'Solo el nombre literal de otro cliente (D-379): su nombre entero, su id y su @, sin mayúsculas ni acentos y como palabras completas; nunca una palabra suelta de su nombre ni una parte de otra palabra; con nombres uno dentro de otro, en los dos sentidos: el propio dentro de uno ajeno más largo no lo tapa, y uno ajeno dentro del propio no cuenta', async () => {
    for (const [id, name] of [[CLIENTE, NOMBRE], [CLIENTE2, NOMBRE2]]) if (!(await M.clients()).some(c => c.id === id)) await M.addClient({ id, name });
    const mira = (cli, t, esp = [], yo0 = null) => { const mal = []; M._in.mesOtros(cli, [['t', t]], m => mal.push(m), esp, [], yo0); return mal; };
    // NOMBRE («Cliente de prueba») va dentro de NOMBRE2 («Otro cliente de prueba») y CLIENTE dentro de CLIENTE2
    for (const [t, sale] of [[`Una colaboración con ${NOMBRE2}.`, true], [`Con @${CLIENTE2} los jueves.`, true], [`Con ${NOMBRE2.toUpperCase().replace('E', 'É')} hoy.`, true],
      [`${NOMBRE} y su equipo.`, false], [`Con @${CLIENTE}.`, false], [`Otro día, más ${NOMBRE2.split(' ')[1]}s.`, false], [`${NOMBRE2.split(' ').slice(0, 2).join(' ')} suelto`, false]]) {
      const mal = mira(CLIENTE, t); ok(!!mal.length === sale, `«${t}» desde ${CLIENTE}: ${sale ? 'no salta' : 'salta'} · ` + json(mal));
      if (sale) ok(/nombra a otro cliente \(«Otro cliente de prueba»/.test(mal[0]), 'no dice qué cliente: ' + mal[0]);
    }
    for (const [t, sale] of [[`Una colaboración con ${NOMBRE2}.`, false], [`Con @${CLIENTE2}.`, false], [`Con ${NOMBRE}, en su sitio.`, true], [`Con @${CLIENTE}.`, true]]) {
      const mal = mira(CLIENTE2, t); ok(!!mal.length === sale, `«${t}» desde ${CLIENTE2}: ${sale ? 'no salta' : 'salta'} · ` + json(mal));
    }
    // un esporádico: su nombre entero, como palabra completa (nunca dentro de otra palabra ni de un @ más largo)
    for (const [t, sale] of [['Con Lucas Ríos.', true], ['con lucas rios, el sábado', true], ['Con Lucas.', false], ['Lucas Ríosverde', false], ['@lucas.rios.bar', false], ['lucas-rios-studio', false], ['(Lucas  Ríos)', true]]) {
      ok(!!mira(CLIENTE, t, ['Lucas Ríos']).length === sale, `«${t}» con el esporádico «Lucas Ríos»: ${sale ? 'no salta' : 'salta'}`);
    }
    // su web, su correo o un compuesto con guion lo nombran (el punto y el guion separan palabras, como en la 4.61); un _ no
    for (const [t, sale] of [[`Visita ${CLIENTE2}.com`, true], [`Escribe a hola@${CLIENTE2}.es`, true], [`La colab Bar-${NOMBRE2} del sábado`, true], [`Con @${CLIENTE2}_ibz`, false], [`${CLIENTE2}bar`, false]]) {
      ok(!!mira(CLIENTE, t).length === sale, `«${t}» desde ${CLIENTE}: ${sale ? 'no salta' : 'salta'}`);
    }
    // un esporádico que se mira a sí mismo (no está en la lista de clientes, A55-54) y un @ propio con punto
    ok(!mira('esp-nl1', 'Lucas Ríos y @lucas.rios', [], { id: 'esp-nl1', name: 'Lucas Ríos', handle: '@lucas.rios' }).length, 'su propio nombre o su @ cuentan como otro cliente');
    ok(mira('esp-nl1', `Lucas Ríos con ${NOMBRE}`, [], { id: 'esp-nl1', name: 'Lucas Ríos' }).length === 1, 'un esporádico no ve el nombre entero de un mensual');
    // su nombre dos veces seguidas, también si empieza por un signo, se tapa entero (ronda 2)
    ok(!mira('esp-nl1b', '(azul)(azul) y (Azul)', ['Azul'], { id: 'esp-nl1b', name: '(Azul)' }).length && mira('esp-nl1b', '(azul) y azul', ['Azul'], { id: 'esp-nl1b', name: '(Azul)' }).length === 1, 'su nombre pegado dos veces deja ver el otro que lleva dentro');
  });

  prueba('WB1', 'Web del cliente (D-241): sin proyecto, nada en la barra; con proyecto y sin sesión, «Web del cliente», que abre su diálogo de entrar; en «Vista cliente», nada', async () => {
    await tablero([pub(1), pub(2)]);
    await hasta(() => M.web, 8000, 'web.js');
    M._in.renderBar(); ok(!q('[data-web]'), 'sin proyecto salió algo en la barra');
    ok(!M.web._sb(), 'en una copia de este Mac sin proyecto de pruebas se usó el real');
    await conWeb(async () => {
      M._in.renderBar(); M._in.render(); await espera(60); ok(!q('.bar [data-web]'), 'la barra sigue con su botón');
      q('.side > .cal .cvenc').click(); await espera(60);   // al día a propósito: «Entrar» va en la lista del indicador (D-372)
      const b = q('.detail[data-dlg="venc"] [data-web="entrar"]'); ok(b && b.textContent === 'Entrar', 'sin sesión no salió «Entrar»');
      b.click(); await espera(60); ok(q('.detail [data-webform="correo"]'), 'no se abrió el diálogo de entrar');
      M._in.closeDetail();
      await vistaCliente(true); M._in.renderBar(); ok(!q('[data-web]'), 'en «Vista cliente» salió el botón');
      await vistaCliente(false);
    });
  });

  prueba('WB2', 'Enviar (D-241, lección 81): llega lo que ve el cliente y nada más (sin la Nota, el contexto, los captions sin elegir, los ids de la Mesa ni nombres de archivo); caption elegido, estado del cliente, orden del feed y una cancelada oculta; imágenes recortadas a 1440 y 480 px como mucho, nombradas por su huella', async () => {
    await tablero([pub(1), pub(2), pub(3, 'Carrusel'), pub(4)]);
    await poner('r1', [await foto('wb-uno.jpg', 2400, 1600)]);
    await poner('r3', [await foto('wb-c1.jpg', 1200, 1500), await foto('wb-c2.jpg', 1200, 1500)]);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: 'ELEGIDO-WB' }, { tone: 'b', text: 'SIN-ELEGIR-1' }, { tone: 'c', text: 'SIN-ELEGIR-2' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 }, memo: 'NOTA-WB', note: 'CONTEXTO-WB' });
    M.setEstado('r4', 'cancelado');
    await conWeb(async sv => {
      wbSesion();
      const r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
      const todo = json(sv.db) + json(sv.pedidos);
      for (const x of ['NOTA-WB', 'CONTEXTO-WB', 'SIN-ELEGIR-1', 'SIN-ELEGIR-2', 'wb-uno', 'wb-c1', '"r1"', '"r2"', '"r3"', '"r4"', NOMBRE2]) ok(!todo.includes(x), `llegó «${x}» a la web`);
      const p = sv.db.publicaciones; igual(p.length, 4, 'publicaciones enviadas');
      const p1 = p.find(x => x.caption === 'ELEGIDO-WB');
      ok(p1 && /^[0-9a-f]{16}$/.test(p1.pid) && /^[0-9a-f]{64}$/.test(p1.version) && p1.tipo === 'foto' && p1.mes === MES, 'la publicación con el caption elegido: ' + json(p1));
      igual(p.filter(x => !x.visible).length, 1, 'la cancelada no quedó oculta');
      ok(p.filter(x => x.visible).every(x => ['preparando', 'por_aprobar', 'aprobada', 'cambios', 'programada', 'publicada'].includes(x.estado)), 'un estado que el cliente no conoce');
      const ims = p.flatMap(x => x.imagenes);
      igual(ims.length, 3, 'imágenes (1 foto + 2 del carrusel)');
      ok(ims.every(im => new RegExp(`^${CLIENTE}/[0-9a-f]{64}\\.jpg$`).test(im.ruta) && im.mini === im.ruta.replace(/\.jpg$/, '-m.jpg') && Math.max(im.an, im.al) <= 1440), 'rutas o tamaños raros: ' + json(ims));
      const i1 = p1.imagenes[0], r1 = M._in.postRect(slot('r1').photos[0], M._in.S.slots.find(x => x.id === 'r1'));
      ok(Math.abs(i1.an / i1.al - r1.w / r1.h) < 0.02, 'la foto no salió con el recorte de la publicación (el de Instagram): ' + json([i1, r1]));
      ok(ims.every(im => sv.archivos.has('fotos/' + im.ruta) && sv.archivos.has('fotos/' + im.mini)), 'falta una imagen en el almacén');
      igual(sv.db.clientes.length === 1 && sv.db.clientes[0].id, CLIENTE, 'el cliente');
    });
  });

  prueba('WB3', 'Un texto que va a la web y nombra a otro cliente no se envía (lecciones 82 y 84): dice dónde y no manda ninguna publicación', async () => {
    await abrirMes([pub(9)], MES, CLIENTE2, NOMBRE2);
    await tablero([pub(1)]);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: 'Una colaboración con ' + NOMBRE2 }, { tone: 'b', text: 'b' }, { tone: 'c', text: 'c' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    await conWeb(async sv => {
      wbSesion();
      const r = await M.web.enviar();
      ok(r.error && (r.problemas || []).some(x => /caption/.test(x)), 'se envió un caption que nombra a otro cliente: ' + json(r));
      igual(sv.db.publicaciones.length, 0, 'llegaron publicaciones');
      ok(/No se ha enviado/.test((q('.detail .card') || {}).textContent || ''), 'no lo dijo');
      M._in.closeDetail();
    });
  });

  prueba('WB4', '«Web: N cambios sin enviar» (D-241): todas al empezar, «al día» tras enviar; la Nota no cuenta, el caption elegido sí; reenviar no vuelve a subir imágenes', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('wb4.jpg')]);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: 'uno' }, { tone: 'b', text: 'dos' }, { tone: 'c', text: 'tres' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    await conWeb(async sv => {
      wbSesion(); await M.web.repasar();
      igual(M.web.estado().cambios, 1, 'al empezar (su mes, que su web aún no tiene)');   // al día a propósito (D-418): un mes nunca enviado es una fila
      M._in.render(); await espera(40); igual(+((q('.side > .cal .cvenc') || {}).textContent || '0'), 1, 'la pastilla');   // al día a propósito: lo de su web va en el indicador (D-372)
      ok((await M.web.enviar()).ok, 'no se envió'); await M.web.repasar();
      igual(M.web.estado().cambios, 0, 'tras enviar');
      M._in.render(); await espera(40); ok(!q('.side > .cal .cvenc'), 'al día, sigue la pastilla');   // al día a propósito (D-372)
      M._test.setSlot('r1', { memo: 'otra nota' }); await M.web.repasar();
      igual(M.web.estado().cambios, 0, 'la Nota contó como cambio');
      M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 1 } }); await M.web.repasar();
      igual(M.web.estado().cambios, 1, 'el caption elegido no contó');
      const n0 = sv.archivos.size, r = await M.web.enviar();
      ok(r.ok && r.subidas === 0 && sv.archivos.size === n0, 'reenviar volvió a subir imágenes: ' + json(r));
      igual(sv.db.publicaciones.find(x => x.caption === 'dos') ? 1 : 0, 1, 'el caption nuevo no llegó');
    });
  });

  prueba('WB5', 'Sin red (D-241, lección 95): enviar lo dice, la barra no se queda en «Enviando…» y no llega nada a medias', async () => {
    await tablero([pub(1)]);
    await conWeb(async sv => {
      wbSesion(); sv.fallar = true;
      const r = await M.web.enviar(); ok(r.error, 'sin red dijo que se envió');
      await espera(50);
      ok(!qa('.webbtn').some(b => /Enviando/.test(b.textContent)), 'la barra se quedó en «Enviando…»');
      igual(sv.db.publicaciones.length, 0, 'llegó algo a medias');
    });
  });

  prueba('WB6', 'Enviar va al tablero con el que se pulsó (revisión del lote 2): si se abre otro a mitad, se para, lo dice y no manda nada del otro', async () => {
    await tablero([pub(1), pub(2)]);
    await abrirMes([pub(9)], MES, CLIENTE2, NOMBRE2); await M.open(`${CLIENTE}-${MES}`);
    await poner('r1', [await foto('wb6a.jpg', 3000, 2000)]); await poner('r2', [await foto('wb6b.jpg', 3000, 2000)]);
    await conWeb(async sv => {
      wbSesion(); sv.lento = 250;
      const pr = M.web.enviar();
      let r;
      try { await M.open(`${CLIENTE2}-${MES}`); ok(M._in.S.client === CLIENTE2, 'no se abrió el otro tablero'); }
      finally { r = await pr; }
      ok(r.error && /cambiaste de tablero/.test(r.error), 'siguió enviando con otro tablero abierto: ' + json(r));
      igual(sv.db.publicaciones.length, 0, 'llegaron publicaciones a medias');
      ok(!json(sv.db).includes(CLIENTE2), 'llegó algo del otro tablero');
      await espera(50); ok(!qa('.webbtn').some(b => /Enviando/.test(b.textContent)), 'la barra se quedó en «Enviando…»');
    });
  });

  prueba('WB7', 'Cobros a la web (revisión del lote 2): solo los que ve el cliente (un borrador sin emitir no), cada PDF nombrado por su huella (uno cambiado es otro archivo y el viejo se quita); sesiones, porqué y cobros cuentan como cambio', async () => {
    await tablero([pub(1)]);
    let r = await M.cobros.cargar([{ id: 'wb-c1', cliente: CLIENTE, periodo: '2026-09', importe: 450, factura: 'W-1', emitida: '2026-09-05', vence: '2026-09-20' },
      { id: 'wb-c2', cliente: CLIENTE, periodo: '2026-10', importe: 450 }]);
    ok(r.ok, 'no se cargaron los cobros: ' + json(r));
    const pa = pdfDe('primera', 2000), pb = pdfDe('segunda', 2100);
    ok((await M.cobros.adjuntar('wb-c1', pa, 'W-1.pdf')).ok, 'no se adjuntó el PDF');
    await conWeb(async sv => {
      wbSesion();
      r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
      igual(sv.db.pagos.map(x => x.id).join(','), 'wb-c1', 'cobros enviados (el borrador sin emitir no)');
      const ha = await shaDe(pa);
      igual(sv.db.pagos[0].pdf, `${CLIENTE}/${ha}.pdf`, 'el PDF no va nombrado por su huella');
      ok(sv.archivos.has(`facturas/${CLIENTE}/${ha}.pdf`), 'el PDF no está en su carpeta');
      await M.web.repasar(); igual(M.web.estado().cambios, 0, 'tras enviar');
      ok((await M.cobros.adjuntar('wb-c1', pb, 'W-1.pdf')).ok, 'no se cambió el PDF');
      await M.web.repasar(); igual(M.web.estado().cambios, 1, 'un PDF cambiado no contó como cambio');
      r = await M.web.enviar(); ok(r.ok, 'no se reenvió: ' + json(r));
      const hb = await shaDe(pb);
      igual(sv.db.pagos[0].pdf, `${CLIENTE}/${hb}.pdf`, 'el PDF nuevo no llegó con su nombre');
      ok(sv.archivos.has(`facturas/${CLIENTE}/${hb}.pdf`) && !sv.archivos.has(`facturas/${CLIENTE}/${ha}.pdf`), 'el PDF viejo sigue en el almacén');
    });
  });

  prueba('WB8', 'Lo que ya no está en el tablero deja de verse, salvo lo de otro tablero del mismo cliente que comparte mes (revisión del lote 2)', async () => {
    await tablero([pub(1), pub(2)]);
    await abrirMes([pub(7, 'Foto', 9)], '2026-12');   // otro tablero del mismo cliente con una publicación del mes de este (un ciclo)
    await M.open(`${CLIENTE}-${MES}`);
    const pid = async id => { const h = [...new Uint8Array(await W.crypto.subtle.digest('SHA-256', new TextEncoder().encode(CLIENTE + '|' + id)))]; return h.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16); };
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió');
      const base = { cliente_id: CLIENTE, mes: MES, orden: 9, tipo: 'foto', nombre: 'x', fecha: null, sin_hora: false, caption: '', estado: 'preparando', visible: true, imagenes: [], version: 'v' };
      const otra = await pid('r7');
      sv.db.publicaciones.push({ ...base, pid: otra }, { ...base, pid: 'ffffffffffffffff' });
      await M.web.repasar();
      const g8 = M.web.estado().grupos, gAbierto = g8.find(x => x.key === M._in.S.key);   // al día a propósito (D-418): el otro tablero cuenta lo suyo aparte
      ok(gAbierto && gAbierto.n === 1 && g8.some(x => x.key === `${CLIENTE}-2026-12`), 'contó la del otro tablero o no contó la que sobra: ' + json(g8));
      const r = await M.web.enviar(); ok(r.ok && r.ocultas === 1, 'enviar: ' + json(r));
      ok(sv.db.publicaciones.find(x => x.pid === 'ffffffffffffffff').visible === false, 'la que ya no está en ningún tablero sigue a la vista');
      ok(sv.db.publicaciones.find(x => x.pid === otra).visible === true, 'escondió la del otro tablero');
    });
  });

  prueba('WB9', 'Lo que decide el cliente en su web (D-244): su aprobación pone Aprobado en la Mesa sin ser un paso de ⌘Z; una de otra versión no; su comentario sale en la ventana como texto, con la marca en la casilla hasta leerlo; Kevin contesta', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('wb9.jpg')]);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: 'uno' }, { tone: 'b', text: 'dos' }, { tone: 'c', text: 'tres' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    M.setEstado('r1', 'aprobar'); M.setEstado('r2', 'aprobar');
    await conWeb(async sv => {
      wbSesion();
      const r0 = await M.web.enviar(); ok(r0.ok, 'no se envió: ' + json(r0));
      const p1 = sv.db.publicaciones.find(x => x.caption === 'uno'), p2 = sv.db.publicaciones.find(x => x !== p1);
      const hora = new Date(Date.now() + 1000).toISOString(), XSS = 'Me gusta <img src=x onerror="window.__wbxss=1"> así';
      sv.db.aprobaciones.push({ id: 'a1', cliente_id: CLIENTE, pid: p1.pid, version: p1.version, decision: 'aprobada', motivo: null, diapositiva: null, autor_nombre: 'Ana', hora },
        { id: 'a2', cliente_id: CLIENTE, pid: p2.pid, version: 'otra-version', decision: 'aprobada', motivo: null, diapositiva: null, autor_nombre: 'Ana', hora });
      sv.db.comentarios.push({ id: 'c1', cliente_id: CLIENTE, pid: p1.pid, version: p1.version, diapositiva: null, texto: XSS, autor_nombre: 'Ana', de_kevin: false, hora, resuelto: null });
      const e2 = M._in.estadoDe(slot('r2'));
      await M.web.leer(); await espera(60);
      igual(M._in.estadoDe(slot('r1')), 'aprobado', 'la aprobación del cliente');
      igual(M._in.estadoDe(slot('r2')), e2, 'una aprobación de otra versión cambió el estado');
      await poner('r2', [await foto('wb9b.jpg')]);   // un paso de Kevin después de la decisión del cliente
      ok(q('.cell[data-slot="r1"] .webmk'), 'la casilla no lleva la marca del comentario sin leer');
      M._test.undo(); await espera(60);
      igual(M._in.estadoDe(slot('r1')), 'aprobado', '⌘Z deshizo la decisión del cliente');
      M._in.openDetail('r1'); await espera(80);
      const sec = q('.detail .webdel');
      ok(sec && sec.textContent.includes('<img src=x') && !sec.querySelector('img') && !W.__wbxss, 'el comentario no salió como texto: ' + (sec ? sec.innerHTML.slice(0, 200) : 'sin sección'));
      const ta = sec.querySelector('.webta'); ta.value = 'Gracias, Ana'; ta.dispatchEvent(new W.Event('input'));
      sec.querySelector('.webenv').click(); await hasta(() => sv.db.comentarios.some(x => x.de_kevin && x.texto === 'Gracias, Ana'), 3000, 'la respuesta');
      ok(sv.db.comentarios.find(x => x.de_kevin).version === p1.version, 'la respuesta no va con la versión del servidor');
      M._in.closeDetail(); await espera(80);
      ok(!q('.cell[data-slot="r1"] .webmk'), 'tras leerlo, la casilla sigue con la marca');
      ok(sv.db.lecturas.length === 1, 'sin su marca de leído en el servidor');
      await vistaCliente(true); M._in.render(); await espera(60);
      igual(M.web.marca(slot('r1')), '', 'en «Vista cliente», la marca');
      M._in.openDetail('r1'); await espera(80); ok(!q('.detail .webdel'), 'en «Vista cliente», la conversación');
      M._in.closeDetail(); await vistaCliente(false);
    });
  });

  prueba('WB10', '«Ha contestado» (D-244): en «Esperando al cliente» de la página personal, lo que el cliente dijo en su web y Kevin aún no ha visto (aprobó, ha comentado); al leerlo desde su tablero, se va', async () => {
    relojEn('2026-11-01T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 5), pub(2, 'Foto', 6)]);
      await porAprobar(['r1', 'r2'], 'wb10');
      const pidDe = async id => [...new Uint8Array(await W.crypto.subtle.digest('SHA-256', new TextEncoder().encode(CLIENTE + '|' + id)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
      await conWeb(async sv => {
        wbSesion();
        const r0 = await M.web.enviar(); ok(r0.ok, 'no se envió: ' + json(r0));
        const [k1, k2] = [await pidDe('r1'), await pidDe('r2')], v1 = sv.db.publicaciones.find(x => x.pid === k1), v2 = sv.db.publicaciones.find(x => x.pid === k2);
        ok(v1 && v2, 'las publicaciones no llegaron');
        const hora = new Date(Date.now() + 1000).toISOString();
        sv.db.aprobaciones.push({ id: 'a10', cliente_id: CLIENTE, pid: k1, version: v1.version, decision: 'aprobada', motivo: null, diapositiva: null, autor_nombre: 'Ana', hora });
        sv.db.comentarios.push({ id: 'c10', cliente_id: CLIENTE, pid: k2, version: v2.version, diapositiva: null, texto: 'Hola', autor_nombre: 'Ana', de_kevin: false, hora, resuelto: null });
        await M.web.leerRespuestas();
        await paginaAbierta();
        ok(/aprobó en su web/i.test((q('.pp-av[data-slot="r1"]') || {}).textContent || ''), 'no dice que la aprobó en su web');
        ok(/ha comentado en su web/i.test((q('.pp-av[data-slot="r2"]') || {}).textContent || ''), 'no dice que ha comentado en su web');
        paginaCerrada();
        await M.web.leer(); await espera(40);
        await paginaAbierta();
        ok(!/en su web/.test((ppGrupo('espera') || {}).textContent || ''), 'sigue «en su web» después de leerlo en su tablero');
        paginaCerrada();
      });
    } finally { relojVuelve(); }
  });

  const wbPid = async (cli, id) => [...new Uint8Array(await W.crypto.subtle.digest('SHA-256', new TextEncoder().encode(cli + '|' + id)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  const wbDecision = (sv, pid, version, decision, ms = 1000) => sv.db.aprobaciones.push({ id: 'a' + Math.random().toString(36).slice(2), cliente_id: CLIENTE, pid, version, decision, motivo: decision === 'cambios' ? 'otro plato' : null, diapositiva: null, autor_nombre: 'Ana', hora: new Date(Date.now() + ms).toISOString() });

  prueba('WB11', 'Una decisión del cliente en otro tablero suyo no se pierde (revisión del lote 4): leer con otro tablero abierto no pasa su marca de leído por encima; al abrir aquel, se aplica', async () => {
    await tablero([pub(1)]);
    await porAprobar(['r1'], 'wb11');
    await abrirMes([pub(7, 'Foto', 9, '2026-12')], '2026-12');
    await porAprobar(['r7-2026-12'], 'wb11');
    await M.flush();
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió diciembre');
      await M.open(`${CLIENTE}-${MES}`);
      ok((await M.web.enviar()).ok, 'no se envió noviembre');
      const k7 = await wbPid(CLIENTE, 'r7-2026-12'), v7 = sv.db.publicaciones.find(x => x.pid === k7);
      wbDecision(sv, k7, v7.version, 'aprobada');
      await M.web.leer();
      const vis = (sv.db.lecturas[0] || {}).visto_hasta || '';
      ok(!vis || vis < sv.db.aprobaciones[0].hora, 'la marca de leído pasó por encima de la decisión de otro tablero: ' + vis);
      await M.open(`${CLIENTE}-2026-12`); await M.web.leer(); await espera(40);
      igual(M._in.estadoDe(slot('r7-2026-12')), 'aprobado', 'al abrir su tablero, la aprobación no se aplicó');
    });
  });

  prueba('WB12', 'La decisión del cliente no pisa lo que Kevin puso después (revisión del lote 4): si la canceló, sigue cancelada y lo dice; la de otra publicación en revisión sí entra', async () => {
    await tablero([pub(1), pub(2)]);
    await porAprobar(['r1', 'r2'], 'wb12');
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió');
      M.setEstado('r1', 'cancelado');
      const [k1, k2] = [await wbPid(CLIENTE, 'r1'), await wbPid(CLIENTE, 'r2')];
      wbDecision(sv, k1, sv.db.publicaciones.find(x => x.pid === k1).version, 'aprobada');
      wbDecision(sv, k2, sv.db.publicaciones.find(x => x.pid === k2).version, 'aprobada');
      await M.web.leer(); await espera(40);
      igual(M._in.estadoDe(slot('r1')), 'cancelado', 'la aprobación del cliente pisó la cancelada');
      igual(M._in.estadoDe(slot('r2')), 'aprobado', 'la otra no entró');
      ok(qa('.toast').some(t => /ya la habías movido/.test(t.textContent)), 'no dijo que no la cambió: ' + qa('.toast').map(t => t.textContent).join(' | '));
      await M.web.leer(); await espera(40);
      igual(M._in.estadoDe(slot('r1')), 'cancelado', 'una segunda lectura la volvió a aplicar');
    });
  });

  prueba('WB13', '⌘Z y ⇧⌘Z alrededor de una decisión del cliente (revisión del lote 4): deshacer y rehacer un paso de Kevin no la tocan, y «Del cliente» nunca dice «null»', async () => {
    await tablero([pub(1), pub(2)]);
    await porAprobar(['r1'], 'wb13');
    await conWeb(async sv => {
      wbSesion();
      ok((await M.web.enviar()).ok, 'no se envió');
      await poner('r2', [await foto('wb13-b.jpg')]);   // un paso de Kevin
      M._test.undo(); await espera(40);
      ok(!slot('r2').photos.length, 'el ⌘Z no quitó la foto');
      const k1 = await wbPid(CLIENTE, 'r1');
      wbDecision(sv, k1, sv.db.publicaciones.find(x => x.pid === k1).version, 'aprobada');
      await M.web.leer(); await espera(40);
      igual(M._in.estadoDe(slot('r1')), 'aprobado', 'la aprobación');
      M._test.redo(); await espera(40);
      ok(slot('r2').photos.length === 1, '⇧⌘Z no rehizo el paso de Kevin');
      igual(M._in.estadoDe(slot('r1')), 'aprobado', '⇧⌘Z deshizo la decisión del cliente');
      M._test.undo(); await espera(40);
      ok(!slot('r2').photos.length, 'el ⌘Z no volvió a quitar la foto');
      igual(M._in.estadoDe(slot('r1')), 'aprobado', 'un ⌘Z del paso de Kevin deshizo la decisión del cliente');
      M._in.openDetail('r1'); await espera(80);
      // al día a propósito (D-574): aplicada, solo la línea «Escribir al cliente»; abierta, su caja dice quién la aprobó
      const lin = await hasta(() => { const x = q('.detail .webdel'); return x && x.classList.contains('weblinea') && x; }, 3000, '«Del cliente», solo la línea');
      lin.querySelector('.webabrir').click(); await espera(40);
      const sec = q('.detail .webdel');
      ok(sec && /la aprobó/.test(sec.textContent) && !/null/.test(sec.textContent), '«Del cliente»: ' + (sec ? sec.textContent : 'sin sección'));
      M._in.closeDetail();
    });
  });

  prueba('WB14', 'La agencia (uribe) se envía aunque sus textos nombren a otro cliente (D-245): su web solo la ve Kevin; a otro cliente se le sigue parando (WB3)', async () => {
    await abrirMes([pub(9)], MES, CLIENTE2, NOMBRE2);
    await abrirMes([pub(1)], MES, 'uribe', 'Uribe Visuals');
    try {
      const lc = M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: 'Fotos para ' + NOMBRE2 }, { tone: 'b', text: 'b' }, { tone: 'c', text: 'c' }] }], { force: true });
      ok(/cargado|sustituido/.test((lc[0] || {}).result), 'no se cargó el caption: ' + json(lc));
      M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
      await conWeb(async sv => {
        wbSesion();
        const r = await M.web.enviar();
        ok(!r.error, 'no se envió la cuenta de la agencia: ' + json(r));
        ok(sv.db.publicaciones.some(p => p.cliente_id === 'uribe' && (p.caption || '') === 'Fotos para ' + NOMBRE2), 'no llegó su caption con el nombre del otro cliente: ' + json(sv.db.publicaciones));
      });
    } finally {
      await tablero([pub(1)]); await M.flush();
      for (const id of ['uribe', CLIENTE2]) {
        await M.purge(`${id}-${MES}`);
        if ((await M.clients()).some(c => c.id === id)) igual(await M.removeClient(id), true, 'no se borró el cliente de prueba ' + id);
      }
    }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
