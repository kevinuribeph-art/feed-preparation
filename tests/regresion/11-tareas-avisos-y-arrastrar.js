'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // =====================================================================================================
  // ajustes de la 4.24, lote A (D-222 en adelante)
  // =====================================================================================================
  // a computed colour (rgb, color(srgb …), oklab …) as [r, g, b] 0–255, through a canvas of the mesa's frame
  function rgbDe(css) {
    css = String(css).trim(); let m;
    const de = v => Math.max(0, Math.min(255, Math.round((v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255)));
    if ((m = css.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/))) return [+m[1], +m[2], +m[3]].map(Math.round);
    if ((m = css.match(/^color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)/))) return [+m[1], +m[2], +m[3]].map(v => Math.round(v * 255));
    if ((m = css.match(/^oklab\(\s*([\d.e-]+%?)\s+([\d.e-]+)\s+([\d.e-]+)/))) {
      const L = m[1].endsWith('%') ? parseFloat(m[1]) / 100 : +m[1], a = +m[2], b = +m[3];
      const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
      return [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * mm + 1.7076147010 * s].map(de);
    }
    const c = D.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = '#010203'; g.fillStyle = css; if (g.fillStyle === '#010203') throw new Error('color sin leer: ' + css);
    g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }
  const lumi = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const x = lumi(rgbDe(a)), y = lumi(rgbDe(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // the value of a CSS rule's property (for :hover and :focus, which the battery's frame never gets, lesson 79), computed on a probe
  function deRegla(re, prop, dentro) {
    let v = null; for (const sh of D.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } for (const r of rs) if (r.selectorText && re.test(r.selectorText) && r.style.getPropertyValue(prop)) v = r.style.getPropertyValue(prop); }
    if (!v) return null; const p = D.createElement('div'); p.style.setProperty(prop, v); (dentro || q('#mesa')).append(p); const c = W.getComputedStyle(p).getPropertyValue(prop); p.remove(); return c;
  }
  async function enTema(t, fn) { const h = D.documentElement, t0 = h.dataset.theme; if (t === 'dark') h.dataset.theme = 'dark'; else delete h.dataset.theme; try { await espera(400); return await fn(); } finally { if (t0) h.dataset.theme = t0; else delete h.dataset.theme; } }

  // ---------- Ajustes de la 4.55, lote 3: un solo indicador junto a «Calendario» (D-372) ----------
  const inPill = () => q('.side > .cal .calhead .cvenc');
  const inSecs = () => qa('.detail[data-dlg="venc"] .avsec').map(x => x.dataset.sec);
  const inFilas = sec => qa(`.detail[data-dlg="venc"] .avsec[data-sec="${sec}"] li`);
  const inAbrir = async () => { const b = inPill(); ok(b, 'no hay pastilla'); b.click(); await espera(80); ok(q('.detail[data-dlg="venc"]:not([hidden])'), 'la pastilla no abre su lista'); };

  prueba('IN1', 'Un solo indicador junto a «Calendario» (D-372): un punto y un número, el total de avisos del cliente (uno por fila de su lista), rojo si alguno es rojo y su desglose en el título; al pulsarla, la lista en su orden —Sin publicar (Ya se publicó / Reprogramar / Cancelar), Zernio tiene la versión de antes, Del cliente, Sale en 48 h y no está lista—; sin avisos, nada; en «Vista cliente», nada; la barra sin «N con contexto»', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 5), pub(2, 'Foto', 20), { ...pub(3, 'Foto', 11), date: '2026-11-11T18:00:00.000+01:00' }, pub(4, 'Foto', 25), pub(5, 'Foto', 27)]);
      await porAprobar(['r1', 'r2', 'r3', 'r4', 'r5'], 'in1');
      M.setEstado(['r1', 'r2'], 'aprobado'); M.setEstado('r2', 'programado'); M.setEstado('r4', 'noaprobado'); await M.flush();
      M._test.setSlot('r2', { caption: { ...slot('r2').caption, text: ['1 bis', '2', '3'] } }); await M.flush(); M._in.render(); await espera(80);
      const b = inPill(); ok(b, 'no sale la pastilla');
      igual(b.textContent.trim(), '4', 'la pastilla dice algo más que el número: ' + b.title);
      ok(b.querySelector('.cdot') && b.classList.contains('rojo'), 'sin su punto o no va en rojo');
      ok(b.getBoundingClientRect().height >= 24, 'la pastilla, por debajo de 24 px de alto: ' + b.getBoundingClientRect().height);
      ok(/1 sin publicar/.test(b.title) && /Zernio/.test(b.title) && /del cliente/i.test(b.title) && /48 h/.test(b.title), 'el título sin el desglose: ' + b.title);
      ok(!/vencida/.test(q('.side > .cal .calhead').textContent), 'sigue «N vencidas»');
      ok(!q('.bar .stats') && !/con contexto/.test(q('.bar').textContent), 'la barra sigue con «N con contexto»');
      await inAbrir();
      igual(inSecs(), ['venc', 'zernio', 'cliente', 'pronto'], 'el orden de la lista');
      igual([inFilas('venc').length, inFilas('zernio').length, inFilas('cliente').length, inFilas('pronto').length], [1, 1, 1, 1], 'una fila por aviso');
      ok(inFilas('venc')[0].querySelector('[data-cal="v-pub"]') && inFilas('venc')[0].querySelector('[data-cal="v-rep"]') && inFilas('venc')[0].querySelector('[data-cal="v-can"]'), 'las vencidas sin sus acciones de hoy');
      ok(/caption/.test(inFilas('zernio')[0].textContent) && inFilas('zernio')[0].querySelector('[data-cal="av-abrir"]'), 'Zernio: no dice qué cambió o no abre la publicación');
      ok(/No aprobado/.test(inFilas('cliente')[0].textContent), 'Del cliente sin «No aprobado»');
      ok(/sin programar/.test(inFilas('pronto')[0].textContent), '48 h sin «sin programar»');
      ok(q('.detail[data-dlg="venc"] .avsec[data-sec="venc"] .avtag.rojo') && q('.detail[data-dlg="venc"] .avsec[data-sec="pronto"] .avtag.ambar'), 'los colores de cada aviso');
      const tg = q('.detail[data-dlg="venc"] .avtag'); igual(W.getComputedStyle(tg).backgroundColor, 'rgba(0, 0, 0, 0)', 'el título de un apartado parece un botón (Kevin, 26/11/2026: un punto y el texto)'); ok(W.getComputedStyle(tg, '::before').width === '7px', 'el título sin su punto');
      inFilas('zernio')[0].querySelector('[data-cal="av-abrir"]').click(); await espera(80);
      ok(q('.detail:not([hidden])') && q('.detail').dataset.slot === 'r2', 'no abre la publicación');
      M._in.closeDetail();
      // only amber: amber
      M.setEstado('r1', 'publicado'); M.setEstado('r2', 'programado'); await M.flush(); M._in.render(); await espera(60);
      ok(inPill() && inPill().textContent.trim() === '2' && inPill().classList.contains('ambar') && !inPill().classList.contains('rojo'), 'solo ámbar: ' + (inPill() && inPill().className));
      await vistaCliente(true); M._in.render(); await espera(40); ok(!inPill(), 'en «Vista cliente» sale la pastilla'); await vistaCliente(false);
      M.setEstado('r4', 'aprobado'); M.setEstado(['r3', 'r4'], 'aprobado'); M.setEstado(['r3', 'r4'], 'programado'); await M.flush(); M._in.render(); await espera(60);
      ok(!inPill(), 'sin avisos sale la pastilla');
    } finally { M._in.closeDetail(); relojVuelve(); }
  });

  prueba('IN2', '«Zernio tiene la versión de antes» (D-372): la firma de una Programada guarda también su ubicación, sus etiquetas y sus colaboradores, y su ventana y la lista dicen si cambiaron; una Programada firmada antes, sin esos campos, no sale como cambiada; marcada Programado otra vez, se quita', async () => {
    await tablero([pub(1), pub(2)]);
    await porAprobar(['r1', 'r2'], 'in2');
    M.setEstado(['r1', 'r2'], 'aprobado'); M.setEstado(['r1', 'r2'], 'programado'); await M.flush();
    const f = slot('r1').estado.firma; ok(f && 'ubi' in f && 'etq' in f && 'col' in f, 'la firma sin ubicación, etiquetas o colaboradores: ' + json(f));
    const zer = id => (M._in.pnotHTML(slot(id)).match(/Zernio sigue con lo de antes: ([^<]*)/) || [])[1] || '';
    M._test.setSlot('r1', { ubicacion: 'lug-in2' }); await M.flush(); ok(/ubicación/.test(zer('r1')), 'la ubicación cambiada no sale: ' + zer('r1'));
    M._test.setSlot('r1', { etiquetas: ['cuenta.in2'] }); await M.flush(); ok(/etiquetas/.test(zer('r1')), 'las etiquetas no salen: ' + zer('r1'));
    M._test.setSlot('r1', { colaboradores: ['colab.in2'] }); await M.flush(); ok(/colaboradores/.test(zer('r1')), 'los colaboradores no salen: ' + zer('r1'));
    ok(M._in.cambiosProg(slot('r1')).length === 3, 'cambiosProg: ' + json(M._in.cambiosProg(slot('r1'))));
    // signed before the 4.58: without those fields, nothing changed
    const viejo = { ...slot('r2').estado, firma: { foto: slot('r2').estado.firma.foto, cap: slot('r2').estado.firma.cap } };
    M._test.setSlot('r2', { estado: viejo, ubicacion: 'lug-in2', etiquetas: ['x.in2'] }); await M.flush();
    igual(zer('r2'), '', 'una firma vieja sale como cambiada');
    M.setEstado('r1', 'programado'); await M.flush(); igual(zer('r1'), '', 'marcada Programado otra vez no se quita');
  });

  prueba('IN3', 'Su web en la lista (D-372): sin sesión, «Entrar» y cuenta 1; con otra cuenta, «Salir»; leyendo, nada; con cambios, una fila por publicación cuyo contenido cambia y «Enviar»; si solo cambió el orden del feed, una línea «El orden del feed» que cuenta 1; «Web: …» y «Web al día» ya no salen en la barra', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    await porAprobar(['r1', 'r2', 'r3'], 'in3');
    await conWeb(async sv => {
      M._in.render(); await espera(60);
      ok(!q('.bar [data-web]'), 'la barra sigue con el botón de la web');
      ok(inPill() && inPill().textContent.trim() === '1', 'sin sesión no cuenta 1: ' + (inPill() && inPill().textContent));
      await inAbrir(); ok(inFilas('web').length === 1 && inFilas('web')[0].querySelector('[data-web="entrar"]'), 'sin sesión, sin «Entrar»');
      igual(W.getComputedStyle(inFilas('web')[0]).display, 'flex', 'la fila de «Entrar», sin maquetar'); M._in.closeDetail();
      wbSesion(); M._in.render(); ok(!inPill() || !inFilas('web').length, 'leyendo, su web cuenta algo');
      await M.web.repasar(); M._in.render(); await espera(60);
      // al día a propósito (D-418): un mes del que su web no tiene nada es una fila con su propio «Enviar», fuera de «Enviar todo»
      const n0 = M.web.estado().cambios; igual(n0, 1, 'al empezar, el mes nunca enviado no es una fila');
      ok(inPill() && +inPill().textContent.trim() === n0, 'la pastilla no cuenta lo de su web');
      await inAbrir(); ok(inFilas('web').length === 1 && inFilas('web')[0].querySelector('[data-web="enviar-mes"]') && /aún no está en su web/.test(inFilas('web')[0].textContent) && !q('.detail[data-dlg="venc"] .avsec[data-sec="web"] .avpie [data-web="enviar"]'), 'el mes nunca enviado: una fila con su «Enviar» y sin «Enviar todo»'); M._in.closeDetail();
      ok((await M.web.enviar()).ok, 'no se envió'); await M.web.repasar(); M._in.render(); await espera(60);
      igual(M.web.estado().cambios, 0, 'tras enviar'); ok(!inPill(), 'al día, sale la pastilla');
      ok(!/Web al día/.test(q('.bar').textContent), '«Web al día» sigue en la barra');
      // only the order (the oldest pinned first, the others shift): one line that counts 1
      M._in.S.pins = ['r1']; M._in.save(); await M.flush(); await M.web.repasar(); M._in.render(); await espera(60);
      igual(M.web.estado().cambios, 1, 'solo el orden cuenta 1: ' + json(sv.db.publicaciones.map(r => [r.nombre, r.orden])) + json(M._in.fijadasFeed ? M._in.fijadasFeed() : '?'));
      await inAbrir(); let filas = inFilas('web').map(li => li.textContent);
      ok(filas.length === 1 && /El orden del feed/.test(filas[0]), 'una sola línea del orden: ' + json(filas)); M._in.closeDetail();
      M._test.setSlot('r2', { caption: { ...slot('r2').caption, pick: 1 } }); await M.flush(); await M.web.repasar(); M._in.render(); await espera(60);
      igual(M.web.estado().cambios, 2, 'el contenido de r2 y el orden de las demás');
      await inAbrir(); filas = inFilas('web').map(li => li.textContent);
      ok(filas.some(t => /Foto 1\.2/.test(t) && /caption/.test(t)) && filas.filter(t => /El orden del feed/.test(t)).length === 1, 'r2 y una sola línea del orden: ' + json(filas));
      ok(q('.detail[data-dlg="venc"] .avsec[data-sec="web"] .avpie [data-web="enviar"]'), 'su web: sin «Enviar» debajo de sus filas');
      M._in.closeDetail();
    });
  });

  prueba('IN4', 'La huella de lo demás de su web (D-372): la que no es de una publicación (cliente, sesiones, porqué, pagos, entregas) se guarda en «enviados», que viaja por la nube, y no en este navegador; la que ya estaba aquí se toma sin contar un cambio de más; otro Mac, con lo bajado, no enseña ese cambio', async () => {
    await tablero([pub(1)]);
    await porAprobar(['r1'], 'in4');
    await conWeb(async sv => {
      wbSesion(); await M.web.repasar();
      ok((await M.web.enviar()).ok, 'no se envió'); await M.web.repasar();
      igual(M.web.estado().cambios, 0, 'tras enviar');
      const hu = ((await M._in.idbAll('enviados')) || []).filter(r => r.cliente === CLIENTE && /^~huella:/.test(r.slot)).sort((a, b) => a.slot.localeCompare(b.slot));   // al día a propósito (D-418): la de siempre y sus dos partes
      igual(hu.map(r => r.slot).join(' '), `~huella:${M._in.S.key} ~huella:@cli ~huella:@mes:${M._in.S.key}`.split(' ').sort().join(' '), 'las huellas de «enviados»');
      ok(hu.every(r => /^[0-9a-f]{64}$/.test(r.huella)), 'una huella no está en «enviados»: ' + json(hu));
      ok(!Object.keys(W.localStorage).some(k => /^mesa-web-huella:/.test(k)), 'la huella se escribe aún en este navegador');
      // another Mac: nothing in its localStorage, the store as it came down
      Object.keys(W.localStorage).filter(k => /^mesa-web-(huella|leido):/.test(k)).forEach(k => W.localStorage.removeItem(k));
      M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'otro Mac enseña un cambio de más');
      // a print of before (in this browser) is taken as it is
      const comb = hu.find(r => r.slot === '~huella:' + M._in.S.key);
      for (const r of hu) await M._in.idbDel('enviados', r.cliente + '|' + r.slot); await M._in.envLeer();
      W.localStorage.setItem('mesa-web-huella:' + WB_URL + ':' + M._in.S.key, comb.huella);
      M.web._test.olvidar(); await M.web.repasar(); igual(M.web.estado().cambios, 0, 'la huella de antes cuenta un cambio');
      const hu2 = ((await M._in.idbAll('enviados')) || []).filter(r => r.cliente === CLIENTE && /^~huella:/.test(r.slot));
      igual(hu2.length && hu2[0].huella, comb.huella, 'la huella de antes no pasa al almacén');
    });
  });

  prueba('IN5', 'Del cliente, en la lista (D-372): los comentarios sin leer de una publicación y un cambio suyo que no se pudo aplicar (antes, un aviso que desaparecía) se quedan en la lista hasta abrirla', async () => {
    await tablero([pub(1), pub(2)]);
    await porAprobar(['r1', 'r2'], 'in5');
    await conWeb(async sv => {
      wbSesion(); await M.web.repasar(); ok((await M.web.enviar()).ok, 'no se envió'); await M.web.repasar();
      const de = id => sv.db.publicaciones.find(r => r.nombre === M._in.shortLabel(slot(id).name, slot(id).type)), p1 = de('r1'), p2 = de('r2');
      ok(p1 && p2, 'no están en el servidor');
      M.setEstado('r2', 'aprobado'); await M.flush();   // moved by Kevin after sending: the client's «cambios» can't be applied
      const h = new Date(Date.now() + 1000).toISOString();
      sv.db.comentarios.push({ id: 'c-in5', cliente_id: CLIENTE, pid: p1.pid, version: p1.version, diapositiva: null, texto: 'Me gusta', autor_nombre: 'Cliente', de_kevin: false, hora: h, resuelto: null });
      sv.db.aprobaciones.push({ id: 'a-in5', cliente_id: CLIENTE, pid: p2.pid, version: p2.version, decision: 'cambios', motivo: 'Otra', diapositiva: null, autor_nombre: 'Cliente', hora: h });
      await M.web.leer(); M._in.render(); await espera(80);
      await inAbrir();
      const t = inFilas('cliente').map(li => li.textContent);
      ok(t.some(x => /comentario/.test(x)) && t.some(x => /idió cambios/.test(x)), 'Del cliente sin el comentario o el cambio no aplicado: ' + json(t));
      M._in.closeDetail(); await M.web.leer(); M._in.render(); await espera(60);
      await inAbrir(); ok(inFilas('cliente').some(li => /idió cambios/.test(li.textContent)), 'el cambio no aplicado desaparece al leer otra vez');
      const li = inFilas('cliente').find(x => /idió cambios/.test(x.textContent)); li.querySelector('[data-cal="av-abrir"]').click(); await espera(80); M._in.closeDetail();
      M._in.render(); await espera(40); await inAbrir();
      ok(!inFilas('cliente').some(x => /idió cambios/.test(x.textContent)), 'abierta la publicación, sigue en la lista');
      M._in.closeDetail();
    });
  });

  prueba('IN6', 'La página de un cliente de solo contenido (D-372): la misma pastilla donde estaba su aviso de la web, con las filas de su web; sin proyecto de la web, no sale', async () => {
    await tableroContenido();
    await conWeb(async () => {
      M._in.renderBar(); await espera(40);
      ok(!q('.bar [data-web]'), 'sigue el botón de la web en la barra');
      const b = q('.bar .cvenc'); ok(b && b.textContent.trim() === '1', 'sin la pastilla en su sitio: ' + (b && b.textContent));
      b.click(); await espera(80); ok(q('.detail[data-dlg="venc"] .avsec[data-sec="web"] [data-web="entrar"]'), 'su lista sin «Entrar»'); M._in.closeDetail();
    });
    M._in.renderBar(); await espera(40); ok(!q('.bar .cvenc'), 'sin proyecto sale la pastilla');
  });

  prueba('IN7', 'Datos nuevos de su web (D-372): IndexedDB 28 y archivo v23; la huella viaja en «Exportar» y vuelve al importar; un archivo v22 se sigue importando', async () => {
    await tablero([pub(1)]);
    igual([M._in.xfer.IDB, V_IDB, V_ARCHIVO], [44, 44, 39], 'las versiones');   // 44 y v39 desde la 5.34 (D-858), a propósito; 43 y v38 desde la 5.32 (D-836), a propósito; 42 y v37 desde la 5.23 (D-783), a propósito; 41 y v36 desde la 5.15 (D-732), a propósito; 40 y v35 desde la 5.08 (D-645), a propósito; 39 y v34 desde la 5.07 (D-637), a propósito; 38 y v33 desde la 5.00 (D-599), a propósito; 37 y v32 desde la 4.99 (D-590), a propósito; 36 y v31 desde la 4.77 (D-471), a propósito; 35 y v30 desde la 4.73 (D-430), a propósito; 34 y v29 desde la 4.68 (D-415), a propósito; 33 y v28 desde la 4.65 (D-391), a propósito; 31 y v26 desde la 4.61 (D-378); 30 y v25 desde la 4.60 (D-377); 29 y v24 desde la 4.59 (D-374, D-375), a propósito
    const k = '~huella:' + M._in.S.key;
    igual(await M._in.envPoner([{ cliente: CLIENTE, slot: k, huella: 'a'.repeat(64), url: 'https://in7.test', at: '2026-11-20T10:00:00.000Z' }]), 1, 'la huella no se guarda');
    ok(!M._in.xfer.envRecValido({ cliente: CLIENTE, slot: k, huella: 'no', url: '', at: '2026-11-20T10:00:00.000Z' }), 'entra una huella mal formada');
    const blob = await M.exportAll({ returnBlob: true }), d = JSON.parse(await blob.text());
    igual(d.v, V_ARCHIVO, 'la versión del archivo'); ok((d.enviados || []).some(r => r.slot === k && r.huella === 'a'.repeat(64)), 'el archivo no lleva la huella');
    await M._in.idbDel('enviados', CLIENTE + '|' + k); await M._in.envLeer();
    let r = await M.importData(blob, { confirm: false }); ok(r && !r.error, 'importar: ' + json(r)); await M._in.envLeer();
    ok(((await M._in.idbAll('enviados')) || []).some(x => x.slot === k), 'la huella no vuelve al importar');
    const v22 = { ...d, v: 22, enviados: (d.enviados || []).filter(x => !/^~huella:/.test(x.slot)) };
    r = await M.importData(new W.Blob([JSON.stringify(v22)], { type: 'application/json' }), { confirm: false }); ok(r && !r.error, 'un archivo v22 no entra: ' + json(r));
    await M._in.idbDel('enviados', CLIENTE + '|' + k); await M._in.envLeer();
  });

  // ---------- Ajustes de la 4.55, lote 3: Tareas con el formato de Avisos (D-371) ----------
  const taSes = (id, o) => { const t = '2026-11-01T09:00:00.000Z'; return M._in.idbPut('tareas', id, { id, tipo: 'sesion', txt: o.txt, creada: t, at: t, clientes: o.clientes || [], fecha: o.fecha, ...(o.hora ? { hora: o.hora } : {}), ...(o.fin ? { fin: o.fin } : {}), sesion: { clase: o.clase || 'foto', visible: o.visible !== false, plantilla: 1, apartados: [] } }); };
  const taAbrir = async ({ cvista, ...o } = {}) => { await paginaAbierta(); if (cvista) M.personal._p.cfPon({ ...M.personal._p.CF0, t: [cvista === 'esporadicos' ? 'esp' : 'men'] }); await M.personal.set({ plg: { tareas: false, clientes: false, avisos: false }, vista: 'lista', alcance: '1m', ttodas: false, tcli: null, ...o }); await M.personal.render(); await espera(30); };
  const taRegla = (re, el) => deRegla(re, 'background-color', el) || deRegla(re, 'background', el);
  const taFila = id => q(`.pp-tareas .pp-tk[data-tid="${id}"]`);
  // where a task is on the Mac's Lista: its group, «man» after Hoy's «Mañana», «sinfecha» in its column
  const taDonde = id => { const r = taFila(id); if (!r) return null; if (r.closest('.pp-sinf')) return 'sinfecha'; const g = r.closest('.pp-tgr'); if (!g) return 'suelta'; const s = g.querySelector('.pp-tsub'); return g.dataset.tg === 'hoy' && s && (s.compareDocumentPosition(r) & 4) ? 'man' : g.dataset.tg; };

  prueba('TA1', 'Tareas con el formato de Avisos (D-371): la Lista en grupos Se ha pasado (solo si hay) · Hoy con «Mañana» de subtítulo · Más adelante; cada fila con las columnas de una fila de Avisos (cliente · hora o fecha · la casilla en el sitio de la miniatura · el texto), fecha solo en Se ha pasado y Más adelante, la hora de una sesión o reunión; «Sin fecha» en su columna; los grupos, con la regla del núcleo que pinta el iPhone', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const P = M.personal;
      const pas = await P.tarea({ txt: 'Pasada', fecha: '2026-11-05', cliente: CLIENTE }), hoyT = await P.tarea({ txt: 'De hoy', fecha: '2026-11-10' });
      const man = await P.tarea({ txt: 'De mañana', fecha: '2026-11-11', cliente: CLIENTE }), luego = await P.tarea({ txt: 'Más tarde', fecha: '2026-11-14' });
      const sinf = await P.tarea({ txt: 'Sin día', cliente: CLIENTE }), hecha = await P.tarea({ txt: 'Hecha hoy', fecha: '2026-11-08' }); await P.hecha(hecha.id);
      await taSes('ss-ta1a', { txt: 'Sesión de hoy', fecha: '2026-11-10', hora: '13:00', clientes: [CLIENTE] });
      await taSes('ss-ta1b', { txt: 'Reunión de mañana', fecha: '2026-11-11', hora: '12:00', clase: 'reunion' });
      await taSes('ss-ta1c', { txt: 'Sesión del lunes', fecha: '2026-11-16', hora: '09:30' });
      await taAbrir();
      const T = q('.pp-tareas'), g = c => T.querySelector(`.pp-tgr[data-tg="${c}"]`), cs = e => W.getComputedStyle(e);
      igual([...T.querySelectorAll('.pp-tgr')].map(x => x.dataset.tg), ['pasado', 'hoy', 'despues'], 'los grupos de la Lista');
      igual([...T.querySelectorAll('.pp-tgr .pp-tgt')].map(h => h.firstChild.textContent.trim()), ['Se ha pasado', 'Hoy', 'Más adelante'], 'sus títulos');
      igual([...T.querySelectorAll('.pp-tgr .pp-tgt span')].map(s => s.textContent), ['1', '2', '2'], 'las cifras: lo que queda por hacer');
      igual([...g('hoy').querySelectorAll('.pp-tk, .pp-tsub')].map(e => e.matches('.pp-tsub') ? '|' : e.dataset.tid), [hoyT.id, 'ss-ta1a', '|', man.id, 'ss-ta1b'], 'Hoy y, de subtítulo, Mañana');   // al día a propósito (D-411): lo hecho hoy va a «Hechas hoy»
      ok(/^Mañana\s*2$/.test(g('hoy').querySelector('.pp-tsub').textContent.trim()), '«Mañana» y su cifra: ' + g('hoy').querySelector('.pp-tsub').textContent);
      igual([...g('despues').querySelectorAll('.pp-tk')].map(e => e.dataset.tid), [luego.id, 'ss-ta1c'], 'Más adelante');
      igual([...T.querySelectorAll('.pp-sinf .pp-tk')].map(e => e.dataset.tid), [sinf.id], '«Sin fecha», a la derecha');
      // the columns of a row of Avisos: client · when · the checkbox where the thumbnail goes · the text
      for (const id of [pas.id, hoyT.id, 'ss-ta1a', luego.id]) {
        const f = taFila(id), k = [...f.children];
        igual(cs(f).display, 'grid', id + ': la fila no es una rejilla');
        igual(cs(f).gridTemplateColumns.split(' ').slice(0, 2), ['42px', '32px'], id + ': no son las columnas de Avisos');   // al día a propósito (D-877): sin la de la inicial
        ok(k.length === 3 && k[0].matches('.pp-tf') && k[1].querySelector('.pp-ck') && k[2].querySelector('.pp-tt'), id + ': cuándo · casilla · texto: ' + k.map(x => x.className).join(' | '));
      }
      igual([pas.id, hoyT.id, 'ss-ta1a'].map(id => taFila(id).querySelector('.pp-tqn').textContent), [NOMBRE, 'Trabajo', NOMBRE], 'de quién es, debajo de su texto (D-877)');
      const cu = id => taFila(id).querySelector('.pp-tf').textContent.trim();
      ok(cu(pas.id) && taFila(pas.id).querySelector('.pp-tf.rojo'), 'Se ha pasado lleva su fecha en rojo: ' + cu(pas.id));
      igual([cu(hoyT.id), cu(man.id), cu('ss-ta1a'), cu('ss-ta1b')], ['', '', '13:00', '12:00'], 'Hoy y Mañana: sin fecha; la sesión y la reunión, su hora');
      igual(cu(luego.id), 'sáb 14', 'Más adelante lleva su fecha');
      ok(/^lun 16\s*09:30$/.test(cu('ss-ta1c')), 'una sesión de Más adelante, fecha y hora: ' + cu('ss-ta1c'));
      ok(taFila('ss-ta1b').querySelector('.pp-tses svg') && taFila('ss-ta1b').querySelector('.pp-tses').title === 'Reunión', 'la reunión, con su icono');
      ok(!taFila(hecha.id), 'la hecha hoy sigue en la Lista');   // al día a propósito (D-411): lo hecho hoy va a «Hechas hoy»
      ok(taFila(hoyT.id).classList.contains('pp-mk-hoy') && taFila(pas.id).classList.contains('pp-mk-pasado') && taFila(man.id).classList.contains('pp-mk-man'), 'las marcas ámbar y roja (D-300) siguen');
      // the same groups as the iPhone's, from the core's one rule
      const L = await M.personal.lista();
      ok(typeof M.personal._p.grupoT === 'function', 'no hay una regla de grupos en el núcleo');
      L.filter(x => x.tipo !== 'nota').forEach(x => igual(taDonde(x.id), x.grupo, `«${x.txt}»: en el Mac va en otro grupo que en el iPhone`));
      // «Se ha pasado», only if there is something
      await P.hecha(pas.id); await M.personal.render();
      igual([...T.querySelectorAll('.pp-tgr')].map(x => x.dataset.tg), ['hoy', 'despues'], 'hecha la pasada, sin «Se ha pasado»');
      ok(!taFila(pas.id), 'la pasada hecha hoy sigue en la Lista');   // al día a propósito (D-411): lo hecho hoy va a «Hechas hoy»
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('TA2', 'Tareas, un solo tono (D-371): Tareas, Avisos y Clientes con el mismo fondo (--panel) en claro y en oscuro y el de la página igual; «Sin fecha» sin caja de otro tono, separada por una línea; una fila al pasar un paso más honda que su fondo; el campo «Nueva tarea», el filtro y los días de Semana y Mes se distinguen del tono nuevo', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      await M.personal.tarea({ txt: 'De hoy', fecha: '2026-11-10', cliente: CLIENTE }); await M.personal.tarea({ txt: 'Sin día' });
      await taAbrir();
      const cs = e => W.getComputedStyle(e), bg = e => rgbDe(cs(e).backgroundColor).join(), T = q('.pp-tareas');
      for (const t of ['light', 'dark']) await enTema(t, async () => {
        const fondo = rgbDe(W.getComputedStyle(q('#mesa')).getPropertyValue('--panel').trim()).join();
        igual([bg(T), bg(q('.pp-avisos')), bg(q('.pp-clientes'))], [fondo, fondo, fondo], `${t}: Tareas, Avisos y Clientes no van en --panel`);
        igual(cs(q('.pp-sinf')).backgroundColor, 'rgba(0, 0, 0, 0)', `${t}: «Sin fecha» lleva caja`);
        ok(parseFloat(cs(q('.pp-sinf')).borderLeftWidth) >= 1, `${t}: «Sin fecha» sin su línea`);
        const hov = taRegla(/\.pp-tareas \.pp-tk:hover/, T);
        ok(hov && rgbDe(hov).join() !== fondo, `${t}: al pasar, la fila se funde con su fondo: ${hov}`);
        ok(bg(q('.pp-nueva')) !== fondo || parseFloat(cs(q('.pp-nueva')).borderTopWidth) >= 1, `${t}: «Nueva tarea» se funde`);
        const anillo = deRegla(/\.pp-tc\.on$/, 'box-shadow', T); ok(anillo && anillo.includes(cs(T).backgroundColor), `${t}: el aro del filtro no deja el hueco del tono nuevo: ${anillo}`);
      });
      await M.personal.set({ vista: 'semana' }); await M.personal.render();
      for (const t of ['light', 'dark']) await enTema(t, async () => {
        const V = q('.pt-v'), h = q('.pp-sd:not(.pas) .pp-sh'); ok(h && parseFloat(cs(h).borderBottomWidth) >= 1 && rgbDe(cs(h).borderBottomColor).join() !== bg(V), `${t}: los días de Semana, sin su línea`);   // al día a propósito (D-938): en su ventana, cada día es su número y una línea
        const hov = taRegla(/\.pp-sd:hover/, V); ok(hov && rgbDe(hov).join() !== bg(V), `${t}: el día al pasar: ${hov}`);
      });
      await M.personal.set({ vista: 'mes' }); await M.personal.render();
      for (const t of ['light', 'dark']) await enTema(t, async () => { const d = q('.pp-md:not(.fuera)'), g = q('.pp-mesg'); ok(d && bg(d) !== bg(g) && W.getComputedStyle(q('.pp-mgrid')).columnGap === '1px', `${t}: los días de Mes, sin sus líneas`); });
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('TA3', 'Tareas, alcance y «Todas» con los grupos (D-371): «Más adelante» llega hasta el alcance; con «Todas», lo hecho sale tachado en el grupo de su fecha; sin nada hoy y algo mañana, «Nada para hoy»; el filtro por cliente deja los grupos', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const P = M.personal;
      const man = await P.tarea({ txt: 'Mañana', fecha: '2026-11-11', cliente: CLIENTE }), sem = await P.tarea({ txt: 'Dentro de una semana', fecha: '2026-11-15' });
      const lejos = await P.tarea({ txt: 'En enero', fecha: '2027-01-05' }), vieja = await P.tarea({ txt: 'Hecha en octubre', fecha: '2026-10-20' });
      relojEn('2026-10-20T10:00:00+02:00'); await P.hecha(vieja.id); relojEn('2026-11-10T10:00:00+01:00');
      await taAbrir();
      const T = q('.pp-tareas');
      ok(/Nada para hoy/.test(T.querySelector('.pp-tgr[data-tg="hoy"]').textContent), 'sin nada hoy y algo mañana, «Nada para hoy»');
      igual(taDonde(man.id), 'man', 'mañana, bajo «Mañana»');
      igual([taDonde(sem.id), taDonde(lejos.id), taDonde(vieja.id)], ['despues', null, null], '1M: lo de enero y lo hecho en octubre no salen');
      await M.personal.set({ alcance: '3m' }); await M.personal.render();
      igual(taDonde(lejos.id), 'despues', '3M: «Más adelante» llega a enero');
      await M.personal.set({ ttodas: true }); await M.personal.render();
      igual(taDonde(vieja.id), 'pasado', '«Todas»: lo hecho en octubre, en el grupo de su fecha');
      ok(taFila(vieja.id).classList.contains('hecha') && !taFila(vieja.id).querySelector('.pp-tf.rojo'), 'tachada y sin rojo');
      igual(T.querySelector('.pp-tgr[data-tg="pasado"] .pp-tgt span').textContent, '0', 'Se ha pasado no cuenta lo hecho');
      await M.personal.set({ ttodas: false, tcli: CLIENTE }); await M.personal.render();
      igual([...T.querySelectorAll('.pp-tgr')].map(x => x.dataset.tg), ['hoy'], 'con el filtro de un cliente, sus grupos');
      igual(taDonde(man.id), 'man', 'filtrado, «Mañana» sigue');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  // ---------- Ajustes de la 4.55, lote 3: arrastrar en los calendarios (D-373) ----------
  // drags `sel` to the day `dia` (its cell `celda`); o.esc: Esc before letting go; o.fuera: let go over the feed. Gives the class
  // the day had under the pointer
  async function caArrastra(sel, celda, o = {}) {
    const ch = await hasta(() => q(sel), 3000, sel), d = await hasta(() => q(celda), 3000, celda);
    d.scrollIntoView({ block: 'center' }); await espera(30);
    const r = ch.getBoundingClientRect(), rd = d.getBoundingClientRect(), x = rd.left + rd.width / 2, y = rd.top + rd.height / 2 + (o.dy || 0);
    const gx = o.coger ? (cc => cc.left + cc.width / 2)(q(o.coger).getBoundingClientRect()) : r.left + 4;   // a bar, grabbed by one of its days (D-635)
    puntero('pointerdown', ch, gx, r.top + 4); puntero('pointermove', D, (gx + x) / 2, (r.top + y) / 2); puntero('pointermove', D, x, y);
    const marca = d.className, g = q('.cghost');
    caArrastra.ult = { op: W.getComputedStyle(ch).opacity, sombra: g ? W.getComputedStyle(g).boxShadow : '' };   // mid-drag: the original dimmed, the copy lifted
    if (o.esc) tecla('Escape');
    if (o.fuera) { const f = q('.feed') || q('.bar'), rf = f.getBoundingClientRect(); puntero('pointermove', D, rf.left + 20, rf.top + 20); puntero('pointerup', D, rf.left + 20, rf.top + 20); }
    else puntero('pointerup', D, x, y);
    await espera(150); return marca;
  }
  const caRec = id => M._in.idbGet('tareas', id);
  const caCal = async () => { M._in.render(); await espera(60); if (q('.side > .cal.fold')) { q('.side > .cal [data-cal="fold"]').click(); await espera(80); } };

  prueba('CA1', 'Arrastrar una sesión en el calendario del tablero (D-373): su barra en una línea (nombre a la izquierda, hora a la derecha) y con el aro de una publicación al pasar; se arrastra como una publicación, conserva su hora, una de varios días (una barra, D-632) se mueve entera cogida por cualquiera de sus días y puede ir al pasado; ⌘Z la devuelve desde el tablero, en un solo orden con lo del tablero; Esc lo cancela y soltar fuera no deja nada', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20), pub(2, 'Foto', 24)]); await sinTareas();
      await taSes('ss-ca1', { txt: 'Sesión larga de otoño en el estudio', fecha: '2026-11-12', hora: '10:30', fin: { fecha: '2026-11-13', hora: '12:00' }, clientes: [CLIENTE] });
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas')); await espera(120); await caCal();
      const ch = await hasta(() => q('.side > .cal .chip.cbar[data-ses="ss-ca1"]'), 3000, 'la barra de la sesión'); igual(ch.dataset.dias, '2026-11-12,2026-11-13', 'no es una barra por sus dos días (D-632, al día a propósito)');
      const cs = W.getComputedStyle(ch), cn = ch.querySelector('.cn').getBoundingClientRect(), ct = ch.querySelector('.ct').getBoundingClientRect();
      ok(Math.abs(cn.top - ct.top) < 4 && ct.left > cn.left, 'el chip de la sesión no va en una línea');
      const aro = deRegla(/\.chip\[data-ses\]:hover/, 'box-shadow', ch.parentNode); ok(aro && /2px/.test(aro), 'sin el aro al pasar: ' + aro);
      // grabbed by its second day, to the 20th: it moves whole, its time kept
      const marca = await caArrastra('.side > .cal .chip[data-ses="ss-ca1"]', '.side > .cal .cday[data-day="2026-11-20"]', { coger: '.side > .cal .cday[data-day="2026-11-13"]' });
      ok(/\bcover\b/.test(marca), 'el día no se marcó para soltar: ' + marca);
      let r = await caRec('ss-ca1'); igual([r.fecha, r.hora, r.fin], ['2026-11-19', '10:30', { fecha: '2026-11-20', hora: '12:00' }], 'no se movió entera con su hora');
      // to the past
      await caArrastra('.side > .cal .chip[data-ses="ss-ca1"]', '.side > .cal .cday[data-day="2026-11-05"]');
      r = await caRec('ss-ca1'); igual(r.fecha, '2026-11-05', 'no va al pasado');
      // a step of the board after it: ⌘Z in its order
      M._in.setDate('r1', '2026-11-21T12:00:00.000+01:00'); await espera(60);
      tecla('z', { meta: true }); await espera(150); igual(M._in.localDay(slot('r1').date), '2026-11-20', '⌘Z no deshizo primero lo del tablero');
      tecla('z', { meta: true }); await espera(200); igual((await caRec('ss-ca1')).fecha, '2026-11-19', '⌘Z del tablero no devuelve la sesión');
      tecla('z', { meta: true }); await espera(200); igual((await caRec('ss-ca1')).fecha, '2026-11-12', 'el segundo ⌘Z no la devuelve a su sitio');
      tecla('z', { meta: true, shift: true }); await espera(200); igual((await caRec('ss-ca1')).fecha, '2026-11-19', '⇧⌘Z no la rehace');
      // Esc cancels; let go outside, nothing
      await caCal();
      await caArrastra('.side > .cal .chip[data-ses="ss-ca1"]', '.side > .cal .cday[data-day="2026-11-25"]', { esc: true });
      igual((await caRec('ss-ca1')).fecha, '2026-11-19', 'Esc no lo canceló');
      ok(!q('.cghost') && !q('.side > .cal .cday.cover') && !q('#mesa.calmv'), 'Esc dejó el arrastre a medias');
      await caArrastra('.side > .cal .chip[data-ses="ss-ca1"]', '.side > .cal .cday[data-day="2026-11-25"]', { fuera: true });
      igual((await caRec('ss-ca1')).fecha, '2026-11-19', 'soltar fuera la movió');
      ok(!q('.cghost') && !q('.side > .cal .cday.cover'), 'soltar fuera dejó algo a medias');
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('CA2', 'Arrastrar en la página de un cliente de solo contenido (D-373): una entrega y una sesión se arrastran a otro día, también al pasado, y ⌘Z las devuelve', async () => {
    await tableroContenido();
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      q('.side > .cal .cmes').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true })); await espera(80);
      const e = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-11-12', que: 'Fotos de la sesión' });
      await taSes('ss-ca2', { txt: 'Reunión de arranque', fecha: '2026-11-16', hora: '12:00', clase: 'reunion', clientes: [CLIENTE] });
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas')); W.document.dispatchEvent(new W.CustomEvent('mesa-entregas')); await espera(150);
      await caArrastra(`.side > .cal .chip[data-ent="${e.id}"]`, '.side > .cal .cday[data-day="2026-11-03"]');
      igual(M._in.ent.get(e.id).fecha, '2026-11-03', 'la entrega no se movió (al pasado)');
      await caArrastra('.side > .cal .chip[data-ses="ss-ca2"]', '.side > .cal .cday[data-day="2026-11-18"]');
      igual([(await caRec('ss-ca2')).fecha, (await caRec('ss-ca2')).hora], ['2026-11-18', '12:00'], 'la reunión no se movió con su hora');
      tecla('z', { meta: true }); await espera(200); igual((await caRec('ss-ca2')).fecha, '2026-11-16', '⌘Z no devuelve la reunión');
      tecla('z', { meta: true }); await espera(200); igual(M._in.ent.get(e.id).fecha, '2026-11-12', '⌘Z no devuelve la entrega');
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('CA3', 'Arrastrar en Semana y Mes de la página personal (D-373): una tarea y una sesión se mueven a otro día con el aro de una publicación al pasar, la sesión de varios días entera; ⌘Z de la página las devuelve', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1)]); await sinTareas();
      const t = await M.personal.tarea({ txt: 'Llamar al estudio', fecha: '2026-11-11', cliente: CLIENTE });
      await taSes('ss-ca3', { txt: 'Sesión de dos días', fecha: '2026-11-12', hora: '09:00', fin: { fecha: '2026-11-13', hora: '18:00' }, clientes: [CLIENTE] });
      await taAbrir({ vista: 'semana', tsem: 0 });
      const pasa = taRegla(/^#mesa \.pp-fi:hover/, q('.pt-v')); ok(pasa && rgbDe(pasa).join() !== rgbDe(W.getComputedStyle(q('.pt-v .pp-fi')).backgroundColor).join(), 'nada al pasar por una ficha: ' + pasa);   // al día a propósito (D-938): su fondo, no un aro
      const m1 = await caArrastra(`.pp-sd[data-day="2026-11-11"] .pp-fi[data-tid="${t.id}"]`, '.pp-sd[data-day="2026-11-14"]');
      ok(/pp-dropd/.test(m1), 'el día no se marcó para soltar: ' + m1);
      igual(caArrastra.ult.op, '0.35', 'la ficha que se arrastra no se apaga en su sitio');
      const sd = W.getComputedStyle(q('#mesa')).getPropertyValue('--shadow-drag').trim(); ok(sd && caArrastra.ult.sombra && caArrastra.ult.sombra !== W.getComputedStyle(q('.pp-fi')).boxShadow, 'la copia que se arrastra sale plana: ' + caArrastra.ult.sombra);
      const dr = taRegla(/\.pp-sd,.*\.pp-dropd/, q('.pt-v')); ok(dr && rgbDe(dr).join() === rgbDe(W.getComputedStyle(q('#mesa')).getPropertyValue('--acc-soft').trim()).join(), 'el día donde cae no gana al día al pasar: ' + dr);
      igual((await caRec(t.id)).fecha, '2026-11-14', 'Semana: la tarea no se movió');
      await caArrastra('.pp-fi[data-tid="ss-ca3"]', '.pp-sd[data-day="2026-11-09"]', { coger: '.pp-sd[data-day="2026-11-13"]' });   // a bar (D-632), by its second day
      let r = await caRec('ss-ca3'); igual([r.fecha, r.hora, r.fin], ['2026-11-08', '09:00', { fecha: '2026-11-09', hora: '18:00' }], 'Semana: la sesión no se movió entera');
      await M.personal.set({ vista: 'mes', tmes: 0 }); await M.personal.render(); await espera(40);
      await caArrastra(`.pp-md[data-day="2026-11-14"] .pp-mt[data-tid="${t.id}"]`, '.pp-md[data-day="2026-11-27"]');
      igual((await caRec(t.id)).fecha, '2026-11-27', 'Mes: la tarea no se movió');
      M._in.clearToasts(); const fuera = q('.pp-md.fuera[data-day]'); ok(fuera, 'Mes sin días de otro mes');
      await caArrastra(`.pp-md[data-day="2026-11-27"] .pp-mt[data-tid="${t.id}"]`, `.pp-md[data-day="${fuera.dataset.day}"]`);
      ok(toastCon(/ya no se ve en este mes/), 'soltar en un día de otro mes no lo dice'); ppTecla('z', { metaKey: true }); await espera(200);
      ppTecla('z', { metaKey: true }); await espera(200); igual((await caRec(t.id)).fecha, '2026-11-14', '⌘Z de la página no la devuelve');
      ppTecla('z', { metaKey: true }); await espera(200); igual((await caRec('ss-ca3')).fecha, '2026-11-12', '⌘Z no devuelve la sesión');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('CA4', 'Lo que ve el cliente (D-373): mover una sesión que ve el cliente cuenta como cambio sin enviar a su web; soltarla en un día que ese calendario no enseña lo dice; una sesión de dos clientes se mueve para los dos', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      await taSes('ss-ca4', { txt: 'Sesión compartida', fecha: '2026-11-12', hora: '10:00', clientes: [CLIENTE, CLIENTE2] });
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas')); await espera(120); await caCal();
      await conWeb(async () => {
        wbSesion(); await M.web.repasar(); ok((await M.web.enviar()).ok, 'no se envió'); await M.web.repasar();
        igual(M.web.estado().cambios, 0, 'tras enviar');
        await caArrastra('.side > .cal .chip[data-ses="ss-ca4"]', '.side > .cal .cday[data-day="2026-11-18"]');
        igual((await caRec('ss-ca4')).fecha, '2026-11-18', 'la sesión no se movió');
        await espera(800); igual(M.web.estado().cambios, 1, 'mover la sesión no cuenta como cambio sin enviar: ' + json(M.web.estado()));
      });
      const r = await caRec('ss-ca4'); igual([r.fecha, r.clientes], ['2026-11-18', [CLIENTE, CLIENTE2]], 'la sesión de dos clientes');
      M._in.clearToasts();
      const off = q('.side > .cal .cday.off[data-day]'); ok(off, 'el calendario no enseña días fuera del tablero');
      await caArrastra('.side > .cal .chip[data-ses="ss-ca4"]', `.side > .cal .cday[data-day="${off.dataset.day}"]`);
      igual((await caRec('ss-ca4')).fecha, off.dataset.day, 'no se soltó en un día a la vista');
      ok(toastCon(/ya no se ve en este calendario/), 'sin aviso de que deja de verse: ' + qa('.toasts .toast').map(x => x.textContent).join(' | '));
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('CA5', 'El arrastre de siempre (D-373): una publicación no se marca como válida sobre un día que luego rechaza (fuera del tablero o pasado), Esc lo cancela; nada se arrastra en «Vista cliente» ni con la Mesa en pausa', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      await taSes('ss-ca5', { txt: 'Sesión', fecha: '2026-11-12', hora: '10:00', clientes: [CLIENTE] });
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas')); await espera(120); await caCal();
      const off = [...qa('.side > .cal .cday.off[data-day]')].pop(); ok(off && off.dataset.day > '2026-11-10', 'sin un día futuro fuera del tablero');
      const m = await caArrastra('.side > .cal .chip[data-slot="r1"]', `.side > .cal .cday[data-day="${off.dataset.day}"]`);
      ok(/\bcno\b/.test(m) && !/\bcover\b/.test(m), 'un día fuera del tablero se marca válido: ' + m);
      igual(M._in.localDay(slot('r1').date), '2026-11-20', 'la publicación salió del tablero');
      await caArrastra('.side > .cal .chip[data-slot="r1"]', '.side > .cal .cday[data-day="2026-11-25"]', { esc: true });
      igual(M._in.localDay(slot('r1').date), '2026-11-20', 'Esc no canceló el arrastre de la publicación');
      await vistaCliente(true); await espera(60);
      const sc = q('.side > .cal .chip[data-ses="ss-ca5"]');
      if (sc) await caArrastra('.side > .cal .chip[data-ses="ss-ca5"]', '.side > .cal .cday[data-day="2026-11-25"]');
      igual((await caRec('ss-ca5')).fecha, '2026-11-12', 'se arrastró en «Vista cliente»');
      await vistaCliente(false);
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('CA6', '⌘Z del tablero y lo movido (D-373, revisión del lote 3): un paso del editor o del diseñador lleva su número y se deshace antes que una sesión movida antes; solo lo movido en el calendario de este cliente se deshace desde el tablero, no lo hecho en la página personal', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20), pub(2, 'Foto', 24)]); await sinTareas();
      await taSes('ss-ca6', { txt: 'Sesión CA6', fecha: '2026-11-12', hora: '10:30', clientes: [CLIENTE] });
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas')); await espera(120); await caCal();
      await caArrastra('.side > .cal .chip[data-ses="ss-ca6"]', '.side > .cal .cday[data-day="2026-11-18"]');
      igual((await caRec('ss-ca6')).fecha, '2026-11-18', 'la sesión no se movió');
      // a step of the editor's kind, merged with histJuntar, after the move: ⌘Z undoes it first
      const m = M._in.histMarca(); M._test.setSlot('r1', { memo: 'del editor' }); M._in.histJuntar(m); await espera(40);
      tecla('z', { meta: true }); await espera(200);
      ok(!slot('r1').memo, '⌘Z no deshizo primero el paso del editor');
      igual((await caRec('ss-ca6')).fecha, '2026-11-18', '⌘Z deshizo antes la sesión que el editor');
      // an edit in the session's sheet over the board is of this board: ⌘Z from the board, after closing it, undoes it
      await M.personal.abrirSesion('ss-ca6', { cli: CLIENTE }); await espera(150); const P = M.personal._p; ok(P.CARD && P.CARD.tablero, 'la hoja no se abre encima del tablero');
      const r0 = await caRec('ss-ca6'); await P.hacer([{ id: 'ss-ca6', despues: { ...r0, txt: 'Sesión CA6 bis' } }]); P.quitarCard(); await espera(120);
      tecla('z', { meta: true }); await espera(200); igual((await caRec('ss-ca6')).txt, 'Sesión CA6', '⌘Z del tablero no deshizo lo hecho en su hoja');
      // a task done on the personal page is not undone from the board
      const t = await M.personal.tarea({ txt: 'Tarea de la página', fecha: '2026-11-11' }); await M.personal.hecha(t.id);
      tecla('z', { meta: true }); await espera(200);
      ok((await caRec(t.id)).hecha, '⌘Z del tablero deshizo una tarea de la página personal');
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('IN8', 'La huella de su web (D-372, revisión del lote 3): una huella vieja de este navegador que ya no es la de ahora no pasa a «enviados» (otro Mac la tomaría por buena); la que pasa lleva una fecha vieja; un envío cuya huella no se puede guardar sigue siendo un envío bueno', async () => {
    await tablero([pub(1)]);
    await porAprobar(['r1'], 'in8');
    await conWeb(async sv => {
      wbSesion(); await M.web.repasar(); ok((await M.web.enviar()).ok, 'no se envió'); await M.web.repasar();
      const k = M._in.S.key, hu = () => M._in.idbAll('enviados').then(l => (l || []).filter(r => r.cliente === CLIENTE && /^~huella:/.test(r.slot)));
      const h0 = (await hu()).find(r => r.slot === '~huella:' + k); for (const r of await hu()) await M._in.idbDel('enviados', r.cliente + '|' + r.slot); await M._in.envLeer();   // al día a propósito (D-418): también sus dos partes
      W.localStorage.setItem('mesa-web-huella:' + WB_URL + ':' + k, 'b'.repeat(64));   // stale: another send since
      M.web._test.olvidar(); await M.web.repasar();
      igual(M.web.estado().cambios, 1, 'la huella vieja no cuenta su cambio aquí');
      igual((await hu()).length, 0, 'una huella vieja que no es la de ahora pasó a «enviados»');
      W.localStorage.setItem('mesa-web-huella:' + WB_URL + ':' + k, h0.huella);
      M.web._test.olvidar(); await M.web.repasar();
      const h1 = (await hu())[0]; ok(h1 && h1.huella === h0.huella && h1.at < '2001', 'la de ahora no pasa, o pasa con la fecha de hoy: ' + json(h1));
      const p0 = M._in.envHuellaPoner, p1 = M._in.envHuPoner; M._in.envHuellaPoner = M._in.envHuPoner = () => Promise.reject(new Error('sin espacio (prueba)'));   // D-418: también sus partes
      try { M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 1 } }); const r = await M.web.enviar(); ok(r && r.ok, 'un envío bueno dice que falló: ' + json(r)); }
      finally { M._in.envHuellaPoner = p0; M._in.envHuPoner = p1; }
    });
  });

  prueba('TA4', 'En Avisos, una sesión o una reunión como las demás filas (D-934; al día a propósito, D-371: antes, como una fila de Tareas): su icono donde va la miniatura, su nombre, su hora y el cliente a la derecha, sin casilla; una tarea no sale; un clic en cualquier sitio la abre', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const t = await M.personal.tarea({ txt: 'Tarea de hoy', fecha: '2026-11-10', cliente: CLIENTE });
      await taSes('ss-ta4', { txt: 'Reunión de hoy', fecha: '2026-11-10', hora: '13:00', clase: 'reunion', clientes: [CLIENTE] });
      await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: true, avisos: false }, avTareas: true }); await M.personal.render(); await espera(40);
      const f = q('.pp-avisos .pp-av[data-tid="ss-ta4"]'), k = f && [...f.children]; ok(f && !q(`.pp-avisos [data-tid="${t.id}"]`), 'la reunión no sale o la tarea sí');
      igual(k.map(e => e.classList[0]), ['pp-afoto', 'pp-avx', 'pp-avs'], 'el orden de la fila'); ok(k[0].querySelector('svg') && k[2].querySelector('.pp-ava') && !f.querySelector('.pp-ck'), 'sin su icono o su cliente, o con casilla');
      igual([f.querySelector('.pp-nm').textContent, f.querySelector('.pp-est').textContent], ['Reunión de hoy', '13:00, reunión'], 'lo que dice');
      const r = f.getBoundingClientRect(); D.elementFromPoint(r.left + 8, r.top + r.height / 2).click(); await hasta(() => q('.pp-ov:not(.sale) .pp-card'), 3000, 'un clic en su icono no la abre'); M.personal._p.cerrarCard(true); await espera(80);
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('AV1', 'Hoy, más marcado (D-222): en Avisos, cada fila de hoy que no está Programada ni Publicada (reels también) va tintada en --chg-soft con su franja de 3 px y la hora y el estado en --chg (en 400 desde D-740); al pasar conserva su tinte sin bajar de 4,5:1, en claro y en oscuro (D-300); «Mañana» y lo programado, como estaban (D-190); una tarea de hoy sin hacer, como una publicación (D-300)', async () => {
    relojEn('2026-11-01T10:00:00+01:00');
    try {
      await tablero([{ ...pub(1, 'Foto', 10), date: '2026-11-10T18:00:00.000+01:00' }, pub(2, 'Foto', 11), { ...pub(3, 'Reel', 10), date: '2026-11-10T19:00:00.000+01:00' }, { ...pub(4, 'Foto', 10), date: '2026-11-10T20:00:00.000+01:00' }]);
      await porAprobar(['r1', 'r2', 'r3', 'r4'], 'av1'); M.setEstado(['r1', 'r3', 'r4'], 'aprobado'); M.setEstado('r4', 'programado'); await M.flush();
      relojEn('2026-11-10T10:00:00+01:00');
      await M.personal.tarea({ txt: 'Tarea de hoy', fecha: '2026-11-10', cliente: CLIENTE });
      await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: true, avisos: false }, avTareas: true }); await M.personal.render();
      const fila = id => q(`.pp-grupo[data-cat="${id === 'r2' ? 'man' : 'hoy'}"] .pp-av[data-slot="${id}"]`), cs = e => W.getComputedStyle(e);
      igual(['r1', 'r2', 'r3', 'r4'].map(id => !!fila(id) && fila(id).classList.contains('pp-avhoy')), [true, false, true, false], 'la marca de hoy va en r1 y r3 (la Foto y el Reel sin programar de hoy), no en mañana ni en lo programado');
      ok(fila('r2').classList.contains('sinprog'), '«Mañana» pierde su franja (D-190)');
      ok(!q('.pp-avisos [data-tid]'), 'una tarea sale en Avisos (D-930)');
      for (const t of ['light', 'dark']) await enTema(t, async () => {
        const tok = n => cs(q('#mesa')).getPropertyValue(n).trim(), chg = rgbDe(tok('--chg')), soft = rgbDe(tok('--chg-soft'));
        const a = fila('r1'), est = a.querySelector('.pp-est'), cu = est;   // la hora y el estado, en la misma línea (D-931)
        igual(rgbDe(cs(a).backgroundColor), soft, `${t}: la fila no va en --chg-soft`);
        const sh = cs(a).boxShadow, shc = (sh.match(/^(?:rgba?|color|oklab|oklch)\([^)]*\)/) || [''])[0];
        ok(/inset/.test(sh) && /\) 3px 0px 0px/.test(sh) && rgbDe(shc).join() === chg.join(), `${t}: la franja de 3 px en --chg: ${sh}`);
        igual([rgbDe(cs(cu).color), cs(cu).fontWeight, rgbDe(cs(est).color), cs(est).fontWeight], [chg, '400', chg, '400'], `${t}: hora y estado en --chg a 400`);   // al día a propósito (D-740): el color los distingue, ya sin negrita
        const reel = fila('r3').querySelector('.pp-est'); ok(/se publica a mano/.test(reel.textContent) && rgbDe(cs(reel).color).join() === chg.join(), `${t}: «publicar a mano» del reel de hoy no va en --chg`);
        ok(contraste(cs(cu).color, cs(a).backgroundColor) >= 4.5, `${t}: la hora sobre la fila no llega a 4,5:1`);
        const hov = deRegla(/\.pp-av\.pp-avhoy$/, 'background-color', a.parentNode) || deRegla(/\.pp-av\.pp-avhoy$/, 'background', a.parentNode); ok(!deRegla(/\.sinprog:hover/, 'background', a.parentNode) && !deRegla(/\.sinprog:hover/, 'background-color', a.parentNode), `${t}: al pasar cambia de fondo`);
        ok(hov && rgbDe(hov).join() === soft.join(), `${t}: al pasar la fila pierde su tinte (D-300): ${hov}`);
        ok(contraste(cs(cu).color, hov) >= 4.5 && contraste(cs(est).color, hov) >= 4.5, `${t}: al pasar, la hora o el estado bajan de 4,5:1 (${contraste(cs(cu).color, hov).toFixed(2)})`);
        const m = fila('r2'); igual(rgbDe(cs(m).backgroundColor).join() === soft.join(), false, `${t}: «Mañana» va tintada`);
      });
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  // what a gesture replaces: nodes taken out, photos and keyed pieces put back the same, and the pp-dentro entrances running
  async function sustituye(fn, ms = 260) {
    const R = { nodos: 0, fotos: [], claves: [] }, sig = n => n.outerHTML.replace(/<(img|canvas)[^>]*>(<\/canvas>)?/g, '').replace(/ (style|data-k)="[^"]*"/g, '').replace(/ nitida/g, '');
    const SEL = '.pp-fo,[data-tid],[data-ap],[data-it],[data-g],[data-panel],[data-slot]', quitados = [];
    const mo = new W.MutationObserver(l => { for (const m of l) for (const n of m.removedNodes) if (n.nodeType === 1) { R.nodos += 1 + n.getElementsByTagName('*').length; quitados.push(...(n.matches(SEL) ? [n] : []), ...n.querySelectorAll(SEL)); } });
    const entrando = () => D.getAnimations().filter(a => a.animationName === 'pp-dentro' && a.playState === 'running').length;
    await hasta(() => !entrando(), 3000, 'una entrada de antes, sin acabar');   // con el Mac cargado, la de abrir la página sigue en marcha: no es de este cambio
    mo.observe(q('#mesa'), { childList: true, subtree: true });
    try { await fn(); await espera(30); } finally { mo.disconnect(); }
    const anim = entrando();
    for (const n of quitados) { const k = n.dataset.f || n.dataset.tid || n.dataset.ap || n.dataset.it || n.dataset.g || n.dataset.panel || n.dataset.slot; const nuevo = D.querySelector(`#mesa ${n.matches('.pp-fo') ? '.pp-fo' : '*'}[data-${n.dataset.f ? 'f' : n.dataset.tid ? 'tid' : n.dataset.ap ? 'ap' : n.dataset.it ? 'it' : n.dataset.g ? 'g' : n.dataset.panel ? 'panel' : 'slot'}="${W.CSS.escape(k)}"]`); if (nuevo && sig(nuevo) === sig(n)) (n.matches('.pp-fo') ? R.fotos : R.claves).push(k); }
    await espera(ms); return { ...R, anim };
  }

  prueba('AV2', 'El parpadeo (D-223): la página personal, la tarjeta de una tarea y la hoja de una sesión cambian en su sitio solo lo que cambió; cada gesto quita pocos nodos, ninguna foto ni pieza igual se sustituye y la entrada pp-dentro solo corre en lo que se despliega; los campos y los desplegables de la Mesa siguen funcionando tras dos redibujos', async () => {
    await tablero([pub(1)]); await porAprobar(['r1'], 'av2'); await M.flush(); await sinTareas();   // una esperando al cliente: la tarjeta que se pulsa (al día a propósito, D-909, y con su ventana, D-928)
    relojEn('2026-10-06T10:00:00+02:00');
    try {
      await paginaAbierta(); await seListo(); await seLista();
      const P = M.personal._p;
      const tk = await M.personal.tarea({ txt: 'Tarea uno', fecha: '2026-10-06', cliente: CLIENTE }); await M.personal.tarea({ txt: 'Tarea dos', fecha: '2026-10-07' });
      const r = await M.sesiones._test.crear({ txt: 'Con fotos', clase: 'fotovideo', fecha: '2026-10-08', hora: '10:00', clientes: [CLIENTE] });
      const blob = await (await foto('av2.jpg', 900, 600)).arrayBuffer(), ids = [1, 2, 3, 4, 5, 6].map(i => 'tfav2' + i);
      for (const id of ids) await M._in.idbPut('tfotos', id, { id, w: 900, h: 600, blob: new W.Blob([blob], { type: 'image/jpeg' }), mini: new W.Blob([blob], { type: 'image/jpeg' }), t: Date.now() });
      await P.cambiar(r.id, x => { x.fotos = ids.map(id => ({ id, w: 900, h: 600 })); seAp(x, 'mood').grupos = [{ id: 'g1', nombre: 'Luz', modo: 'todas', fotos: ids }];
        const pl = seAp(x, 'planos'); pl.pestanas[0].items = [{ id: 'i1', titulo: 'Plano', texto: 'Texto', fotos: [ids[0]] }]; seAp(x, 'orden').texto = 'Uno\nDos'; return x; });
      await M.personal.set({ plg: { tareas: false, clientes: false, avisos: false }, vista: 'lista', avTareas: true }); await M.personal.render(); await espera(400);
      const malo = (g, x, max = 40) => { ok(x.nodos <= max && !x.fotos.length && !x.claves.length && !x.anim, `${g}: ${json(x)}`); };
      // the page
      malo('página · marcar una tarea', await sustituye(() => q(`.pp-izq .pp-tk[data-tid="${tk.id}"] .pp-ck`).click()));
      malo('página · desmarcarla', await sustituye(() => q(`.pp-izq .pp-tk[data-tid="${tk.id}"] .pp-ck`).click()));
      malo('página · la ventana de una tarjeta', await sustituye(async () => { q('.pt-t[data-t="esp"] .pt-abre').click(); await M.personal.render(); }), 400); ok(q('.pt-ven .pt-ef'), 'la ventana no se abre');
      malo('página · cerrarla', await sustituye(async () => { q('.pt-ven .pt-vx').click(); await M.personal.render(); }), 400); await hasta(() => !q('.pt-ven'), 4000, 'la ventana no se cierra');
      malo('página · plegar Clientes', await sustituye(() => q('[data-pp="plegar"][data-p="clientes"]').click()), 400);
      const des = await sustituye(() => q('[data-pp="plegar"][data-p="clientes"]').click(), 450);
      ok(des.anim === 1 && !des.fotos.length, 'página · desplegar Clientes: la entrada corre en otro sitio o en más de uno: ' + json(des));
      malo('página · repaso sin cambios', await sustituye(() => M.personal.render()), 0);
      const nativos = sel => qa(sel).filter(n => n.matches('select, input[type="date"], input[type="time"]'));
      const ocultos = sel => nativos(sel).every(n => n.classList.contains('mx-nat') && n._mx && n._mx.isConnected && n.tabIndex === -1 && n.getAttribute('aria-hidden') === 'true' && n.getBoundingClientRect().width <= 1);
      const nf = q('.pp [data-pp="nfecha"], .pp input[type="date"]'); if (nf) { nf.value = '2026-10-09'; nf.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(60); }
      q('[data-pp="plegar"][data-p="clientes"]').click(); await espera(60); q('[data-pp="plegar"][data-p="clientes"]').click(); await espera(400);
      ok(nativos('.pp *').length && ocultos('.pp *'), 'tras dos redibujos, un desplegable o una fecha de la página se ve duplicado (sin mx-nat): ' + json(nativos('.pp *').map(n => [n.tagName, n.className, n.getBoundingClientRect().width])));
      // a task's card: open, write, read
      P.abrirCard(tk.id); await espera(400);
      const card = q('.pp-card');
      malo('tarjeta · escribir', await sustituye(() => P.editar(true)));
      ok(q('.pp-card') === card, 'tarjeta · escribir cambia la tarjeta');
      malo('tarjeta · leer', await sustituye(() => P.editar(false)));
      P.cerrarCard(true); await espera(200);
      // the sheet
      await seAbrir(r.id); await espera(500);
      const fotos0 = qa('.pp-hj .pp-fo').length; ok(fotos0 >= 7, 'la hoja sin sus fotos: ' + fotos0);
      malo('hoja · plegar «Orden»', await sustituye(() => seQ('[data-ap="orden"] [data-hj="plegar"]').click()));
      const dh = await sustituye(() => seQ('[data-ap="orden"] [data-hj="plegar"]').click(), 450);
      ok(dh.anim === 1 && !dh.fotos.length && dh.nodos <= 40, 'hoja · desplegar «Orden»: ' + json(dh));
      malo('hoja · ojo de un apartado', await sustituye(() => seQ('[data-ap="orden"] [data-hj="ojo-ap"]').click()));
      malo('hoja · el ojo otra vez', await sustituye(() => seQ('[data-ap="orden"] [data-hj="ojo-ap"]').click()));
      malo('hoja · una cosa del material', await sustituye(() => seQ('[data-ap="material"] [data-hj="mat"]').click()));
      malo('hoja · «una línea»', await sustituye(() => seQ('[data-g="g1"] [data-hj="modo"][data-m="linea"]').click()), 60);
      malo('hoja · «todas»', await sustituye(() => seQ('[data-g="g1"] [data-hj="modo"][data-m="todas"]').click()), 60);
      malo('hoja · repaso sin cambios', await sustituye(() => M.personal.render()), 0);
      ok(qa('.pp-hj .mx-sel').length === qa('.pp-hj select').length && qa('.pp-hj select').every(x => x._mx && x._mx.isConnected && x.nextElementSibling === x._mx), 'un desplegable de la hoja sin su gemelo tras los redibujos');
      ok(nativos('.pp-hj *').length >= 3 && ocultos('.pp-hj *'), 'tras los redibujos, un desplegable o una fecha de la hoja se ve duplicado (sin mx-nat): ' + json(nativos('.pp-hj *').map(n => [n.tagName, n.className, n.getBoundingClientRect().width])));
      // a checkbox the record didn't take goes back to what is drawn
      const ck = q('.pp-hj [data-ap="material"] [data-hj="mat"]'); const ckp = q('.pp-hj .pp-hj-t .pp-ck'); if (ckp) { ckp.checked = !ckp.checked; await M.personal._p.pintarCard(true); await espera(40); igual(q('.pp-hj .pp-hj-t .pp-ck').checked, q('.pp-hj .pp-hj-t .pp-ck').hasAttribute('checked'), 'una casilla sin guardar sigue marcada tras un redibujo'); }
      // a listener put after drawing isn't doubled: the separator's transitionend, once
      const cols = q('.pp-hj-cols'); ok(!cols || cols._fin === true, 'las columnas sin su aviso de fin');
      P.cerrarCard(true);
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('AV3', 'Las flechas de ampliar en la caja de la × (D-224): «Ampliar» (maximize-2) y «Reducir» (minimize-2) se dibujan en las unidades 6 a 18 de 24, como la ×, con el mismo trazo; el botón sigue de 32 px', async () => {
    await paginaAbierta();
    const t = await M.personal.tarea({ txt: 'Con flechas', fecha: '2026-10-02' });
    try {
      M.personal._p.abrirCard(t.id); const amp = await hasta(() => q('.pp-card [data-pp="ampliar"]'), 3000, 'el botón de ampliar'), x = q('.pp-card [data-pp="cerrar"]');
      const caja = b => { const g = b.querySelector('svg').getBBox(); return [g.x, g.y, g.width, g.height].map(v => Math.round(v * 100) / 100); };
      const trazo = b => [...b.querySelectorAll('svg path')].map(p => W.getComputedStyle(p).strokeWidth + '|' + W.getComputedStyle(p).vectorEffect);
      igual(caja(x), [6, 6, 12, 12], 'la caja de la ×');
      igual(caja(amp), [6, 6, 12, 12], '«Ampliar» no ocupa la caja de la ×');
      igual([...new Set(trazo(amp))], [...new Set(trazo(x))], '«Ampliar» con otro trazo que la ×');
      igual([amp.offsetWidth, amp.offsetHeight, parseFloat(W.getComputedStyle(amp.querySelector('svg')).width)], [32, 32, 18], 'el botón de 32 px con su icono de 18');
      amp.click(); await espera(60); const red = q('.pp-card [data-pp="ampliar"]');
      igual([red.getAttribute('aria-label'), caja(red)], ['Reducir', [6, 6, 12, 12]], '«Reducir» no ocupa la caja de la ×');
      igual([...new Set(trazo(red))], [...new Set(trazo(x))], '«Reducir» con otro trazo que la ×');
    } finally { M.personal._p.cerrarCard(true); paginaCerrada(); await sinTareas(); }
  });

  prueba('AV4', 'Tareas recuerda cómo la dejé (D-225): plegar o desplegar Tareas se guarda en sessionStorage («mesa-pp-tareas») y abrir la página lo lee; sin nada guardado (una pestaña nueva), plegada; Clientes, Avisos y el interruptor «Tareas» de Avisos, como al entrar siempre (D-180)', async () => {
    const SS = W.sessionStorage;
    try {
      await paginaAbierta(); igual(SS.getItem('mesa-pp-tareas'), null, 'empieza con algo guardado');
      igual(M.personal.estado().plg, { tareas: true, clientes: false, avisos: false }, 'una pestaña nueva no empieza con Tareas plegada');
      await ppClic('[data-pp="plegar"][data-p="tareas"]');
      igual([M.personal.estado().plg.tareas, SS.getItem('mesa-pp-tareas')], [false, '0'], 'desplegar Tareas no se guarda');
      await ppClic('[data-pp="plegar"][data-p="clientes"]'); await M.personal.set({ avTareas: true });
      paginaCerrada(); M.personal.abrir(); await M.personal.render();
      igual([M.personal.estado().plg, M.personal.estado().avTareas], [{ tareas: false, clientes: false, avisos: false }, false], 'al volver, Tareas no sigue abierta o Clientes y el interruptor no vuelven a como al entrar');
      ok(q('[data-panel="tareas"]') && !q('[data-panel="tareas"]').classList.contains('fold'), 'Tareas no se dibuja abierta');
      await ppClic('[data-pp="plegar"][data-p="tareas"]'); igual(SS.getItem('mesa-pp-tareas'), '1', 'plegar Tareas no se guarda');
      paginaCerrada(); M.personal.abrir(); await M.personal.render(); igual(M.personal.estado().plg.tareas, true, 'al volver, Tareas no sigue plegada');
    } finally { try { SS.removeItem('mesa-pp-tareas'); } catch (e) { /* */ } paginaCerrada(); }
  });

  prueba('AV5', 'La sesión se distingue en Tareas (D-226): en Lista, Semana y Mes el título de una sesión va a 600 y su claqueta en --ty-ses-ink; una tarea no cambia; la vencida sigue en rojo y la hecha tachada (y en gris)', async () => {
    await seListo(); await paginaAbierta();
    relojEn('2026-10-07T10:00:00+02:00');
    try {
      const ses = await M.sesiones._test.crear({ txt: 'Sesión clara', clase: 'foto', fecha: '2026-10-08', hora: '10:00' });
      const vieja = await M.sesiones._test.crear({ txt: 'Sesión vencida', clase: 'foto', fecha: '2026-10-06', hora: '09:00' });
      const hecha = await M.sesiones._test.crear({ txt: 'Sesión hecha', clase: 'foto', fecha: '2026-10-08', hora: '12:00' }); await M.personal.hecha(hecha.id);
      const tk = await M.personal.tarea({ txt: 'Tarea al lado', fecha: '2026-10-09' });
      await M.personal.set({ plg: { tareas: false, clientes: true, avisos: true }, vista: 'lista' }); await M.personal.render();
      const cs = e => W.getComputedStyle(e), ink = () => rgbDe(cs(q('#mesa')).getPropertyValue('--ty-ses-ink').trim()).join(), red = () => rgbDe(cs(q('#mesa')).getPropertyValue('--red').trim()).join();
      const fila = (id, sel) => q(`${sel}[data-tid="${id}"]`);
      const mira = (vista, sel, tit, ico) => {
        const s1 = fila(ses.id, sel), t1 = fila(tk.id, sel), h1 = fila(hecha.id, sel); ok(s1 && t1 && h1, `${vista}: falta una fila`);
        const T = e => tit ? e.querySelector(tit) : e, C = e => e.querySelector(ico);
        igual([cs(T(s1)).fontWeight, rgbDe(cs(C(s1)).color).join()], ['600', ink()], `${vista}: la sesión no va a 600 con su claqueta en --ty-ses-ink`);
        ok(cs(T(t1)).fontWeight !== '600', `${vista}: la tarea pasa a 600`);
        ok(/line-through/.test(cs(T(h1)).textDecorationLine) && cs(T(h1)).fontWeight !== '600', `${vista}: la sesión hecha no va tachada o sigue a 600`);
      };
      for (const t of ['light', 'dark']) await enTema(t, async () => {
        await M.personal.set({ vista: 'lista', ttodas: true }); await M.personal.render(); mira(`Lista (${t})`, '.pp-tk', '.pp-tt', '.pp-tses'); await M.personal.set({ ttodas: false });   // la hecha de hoy, con «Todas» (al día a propósito, D-411)
        ok(q(`.pp-tk[data-tid="${vieja.id}"] .pp-tf.rojo`), `Lista (${t}): la fecha de la vencida no va en rojo`);
        await M.personal.set({ vista: 'semana' }); await M.personal.render(); mira(`Semana (${t})`, '.pp-fi', '.pp-tt', '.pp-tses');
        const roja = e => e && cs(e).boxShadow !== 'none' && rgbDe(cs(e).backgroundColor).join() === rgbDe(cs(q('#mesa')).getPropertyValue('--red-soft').trim()).join(); ok(roja(q(`.pp-fi[data-tid="${vieja.id}"]`)), `Semana (${t}): la vencida no va en rojo`);   // al día a propósito (D-938): su fondo y su franja
        await M.personal.set({ vista: 'mes' }); await M.personal.render(); mira(`Mes (${t})`, '.pp-mt', '.pp-mx', 'svg');
        const mh = q(`.pp-mt[data-tid="${ses.id}"] .pp-mh`); ok(mh && cs(mh).fontWeight === '400', `Mes (${t}): la hora de la sesión no va a 400, como en Lista y Semana`);
        const vm = q(`.pp-mt[data-tid="${vieja.id}"]`); ok(roja(vm), `Mes (${t}): la vencida no va en rojo`);   // al día a propósito (D-938): su fondo y su franja
      });
    } finally { await M.personal.set({ vista: 'lista' }); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  // the vista cliente on and off, as the switch does it
  async function vistaCliente(on) { const t = q('.clientToggle'); if (t && t.checked !== on) { t.click(); await espera(80); } }
  // every element seen (in the mesa, its dialogs and a card over it) whose text, title, aria-label or alt says one of `qs`
  function nombrados(qs) {
    const out = [], vis = e => e.getClientRects().length && W.getComputedStyle(e).visibility !== 'hidden';
    for (const e of D.querySelectorAll('#mesa *')) {
      if (!vis(e) || e.closest('[hidden]')) continue;
      const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join(' ');
      for (const v of [own, e.getAttribute('title'), e.getAttribute('aria-label'), e.getAttribute('alt'), e.matches('input,textarea') ? e.value : null]) if (v && qs.some(x => v.toLowerCase().includes(x.toLowerCase()))) out.push(e.tagName + '.' + e.className + ': ' + v.slice(0, 60));
    }
    return out;
  }

  prueba('AV6', 'El cliente no ve a otros clientes (D-227): en «Vista cliente» la cabecera solo enseña su pestaña (las demás, ni se ven ni se alcanzan con el teclado) y ningún texto, title, aria-label ni alt visible nombra a otro cliente ni su usuario de Instagram, tampoco con una collab o una sesión compartida abiertas; «uribe.visuals» se queda', async () => {
    await limpiar(); await sinTareas();
    const col = { id: 'colav6', name: 'Foto en collab', type: 'Foto', date: `${MES}-05T12:00:00.000+01:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1), col], past: [], force: true }); await M.flush();
    await M.updateClient(CLIENTE, { handle: 'prueba.uno' }); await M.updateClient(CLIENTE2, { handle: 'prueba.dos' });
    const otros = [NOMBRE2, 'prueba.dos'];
    try {
      await seListo();
      const ses = await M.sesiones._test.crear({ txt: 'Sesión de los dos', clase: 'foto', fecha: `${MES}-10`, hora: '10:00', clientes: [CLIENTE, CLIENTE2] });
      await M.personal._p.cambiar(ses.id, x => { seAp(x, 'orden').texto = 'Primero la luz'; return x; });
      paginaCerrada(); M._in.render(); await hasta(() => q('.side > .cal .chip[data-ses]'), 4000, 'el chip de la sesión');
      ok(qa('.tabs .tab').filter(t => t.getClientRects().length).length === 2, 'en mi vista no salen las dos pestañas');
      await vistaCliente(true);
      const vis = qa('.tabs .tab').filter(t => t.getClientRects().length);
      igual(vis.map(t => t.dataset.id), [CLIENTE], 'en «Vista cliente» sale otra pestaña que la suya');
      ok(qa('#mesa button, #mesa [tabindex]').filter(e => e.getClientRects().length && e.tabIndex >= 0).every(e => !(e.dataset.act === 'client' && e.dataset.id !== CLIENTE)), 'la pestaña de otro cliente se alcanza con el teclado');
      igual(nombrados(otros), [], 'el tablero nombra a otro cliente');
      // a collab's preview
      q('.cell[data-slot="colav6"]').click(); await hasta(() => q('.detail:not([hidden]) .igwrap'), 3000, 'la previsualización de la collab');
      igual(nombrados(otros), [], 'la previsualización de la collab nombra al otro cliente');
      ok(!/Les gusta/.test(q('.detail .igwrap').textContent), 'sigue «Les gusta a…» de adorno');   // al día a propósito: la ventana del portal, sin «Me gusta» (D-295)
      M._in.closeDetail(); await espera(40);
      // a shared session's sheet, from the calendar
      q(`.side > .cal .chip[data-ses="${ses.id}"]`).click(); await hasta(() => q('.pp-ov .pp-hj'), 3000, 'la hoja de la sesión');
      igual(nombrados(otros), [], 'la hoja de una sesión compartida nombra al otro cliente');
      M.personal._p.cerrarCard(true); await espera(40);
      // the tab of another client, clicked from code, doesn't open it
      const otra = q(`.tabs .tab[data-id="${CLIENTE2}"]`); if (otra) { otra.click(); await espera(150); } igual(M.board().client, CLIENTE, 'desde «Vista cliente» se llega a otro cliente');
    } finally { await vistaCliente(false); try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } await M.updateClient(CLIENTE, { handle: '' }); await M.updateClient(CLIENTE2, { handle: '' }); await sinTareas(); }
  });

  prueba('AV7', 'Sin lo que no se usa (D-228): en «Vista cliente», sin «Feed / Historias» en un mes sin historias que vea (y de «Historias» vuelve a «Feed»), sin el símbolo de la Mesa (en su sitio, el monograma: D-264), sin «Total de <mes>», sin «Editar» en la previsualización, sin ‹ › sin otro mes; en la hoja, sin apartados vacíos («Aún sin detalles» si no queda ninguno), sin pestañas de Planos ni grupos vacíos, y el separador quieto; en mi vista, todo como estaba', async () => {
    await sinTareas(); await tablero([pub(1), pub(2)]);
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-12', slots: [pub(9, 'Foto', 3, '2026-12')], past: [], force: true }); await M.flush();
    await M.open(`${CLIENTE}-${MES}`); await espera(100);
    const [fid] = await M.addFiles([await foto('av7.jpg', 1080, 1920)]);
    const hid = M.hs.anadir(`${MES}-04`, { time: '10:00' }); conFichero(hid, fid); await M.flush(); M._in.render(); await espera(60);
    try {
      ok(q('.bar .hvsw'), 'en mi vista no sale «Feed / Historias»');
      await vistaCliente(true);
      ok(q('.bar .hvsw'), 'con una historia diseñada no sale «Feed / Historias»');
      // logo: hidden, its place kept
      const lg = q('.appbar .brand'); ok(lg && W.getComputedStyle(lg.querySelector('svg')).display === 'none' && lg.getBoundingClientRect().width > 10, 'el símbolo se ve o pierde su sitio');   // el monograma, en MO1 (D-264)
      // no total, no ‹ › with one month
      ok(!q('.side > .cal .ctot'), 'sale «Total de …»');
      // ‹ › only where there are months to go to: here, diciembre in another board (D-398, since the 4.66; before, none: D-228)
      const fPv = q('.side > .cal .cnav [data-cal="prev"]'), fNx = q('.side > .cal .cnav [data-cal="next"]');
      ok(fPv && fPv.disabled && fNx && !fNx.disabled, 'en «Vista cliente» las flechas no van solo a diciembre, el otro tablero');
      // the preview has no «Editar»
      q('.cell[data-slot="r1"]').click(); await hasta(() => q('.detail:not([hidden]) .igwrap'), 3000, 'la previsualización');
      ok(!q('.detail .igedit'), 'la previsualización tiene «Editar»'); M._in.closeDetail(); await espera(40);
      // «Historias», then a month without stories: back to «Feed», no switch
      q('.bar .hvsw [data-v="1"]').click(); await espera(80); ok(q('#mesa').classList.contains('hv-on'), 'no pasa a «Historias»');
      await M.open(`${CLIENTE}-2026-12`); await espera(150);
      ok(!q('.bar .hvsw') && !q('#mesa').classList.contains('hv-on') && !q('.main > section.hv:not([hidden])'), 'en un mes sin historias sigue «Historias» o su conmutador: ' + json([M.board().key, !!q('.bar .hvsw'), q('#mesa').classList.contains('hv-on'), !!q('.main > section.hv:not([hidden])'), q('#mesa').classList.contains('client'), M.hs.lista().length]));
      await vistaCliente(false); ok(q('.bar .hvsw'), 'al salir de «Vista cliente» no vuelve «Feed / Historias»');
      // my calendar on the previous month, then the vista cliente: back to its month (without ‹ › it couldn't)
      // (since the 4.66, ‹ from diciembre goes to noviembre's board, D-398: the previous month read only is octubre's, before the first board)
      await M.open(`${CLIENTE}-${MES}`); await espera(120); M._in.render(); const pv = await hasta(() => q('.side > .cal [data-cal="prev"]:not([disabled])'), 3000, '‹'); pv.click(); await espera(60);
      ok(/octubre/i.test(q('.side > .cal .cmes').textContent) && M._in.S.key === `${CLIENTE}-${MES}`, 'no va al mes anterior de solo lectura: ' + q('.side > .cal .cmes').textContent);
      await vistaCliente(true); ok(/noviembre/i.test(q('.side > .cal .cmes').textContent) && q('.side > .cal [data-cal="prev"]').disabled, 'en «Vista cliente» el calendario se queda en otro mes: ' + q('.side > .cal .cmes').textContent);
      await vistaCliente(false);
      await M.open(`${CLIENTE}-${MES}`); await espera(150);
      ok(q('.side > .cal .ctot') && q('.side > .cal .cnav button') && W.getComputedStyle(q('.appbar .brand')).visibility === 'visible', 'en mi vista falta el total, ‹ › o el logo');
      // the sheet, as the client sees it
      await seListo(); await seLista();
      const ses = await M.sesiones._test.crear({ txt: 'Con huecos', clase: 'fotovideo', fecha: `${MES}-10`, hora: '10:00', clientes: [CLIENTE] });
      const blob = await (await foto('av7b.jpg', 900, 600)).arrayBuffer();
      await M._in.idbPut('tfotos', 'tfav7', { id: 'tfav7', w: 900, h: 600, blob: new W.Blob([blob], { type: 'image/jpeg' }), mini: new W.Blob([blob], { type: 'image/jpeg' }), t: Date.now() });
      await M.personal._p.cambiar(ses.id, x => { x.fotos = [{ id: 'tfav7', w: 900, h: 600 }];
        seAp(x, 'orden').texto = ' \n  \n'; seAp(x, 'fotos').texto = 'Retratos';
        const pl = seAp(x, 'planos'); pl.pestanas = [{ id: 'p1', nombre: 'Planos', items: [{ id: 'i1', titulo: 'Solo título' }] }, { id: 'p2', nombre: 'Vídeos', items: [] }];
        seAp(x, 'mood').grupos = [{ id: 'g1', nombre: 'Con fotos', modo: 'linea', fotos: ['tfav7'] }, { id: 'g2', nombre: 'Sin fotos', modo: 'linea', fotos: [] }]; seAp(x, 'material').visible = true; return x; });
      paginaCerrada(); M._in.render(); await vistaCliente(true);
      const chip = await hasta(() => q(`.side > .cal .chip[data-ses="${ses.id}"]`), 4000, 'el chip de la sesión'); chip.click();
      const hoja = await hasta(() => q('.pp-ov .pp-hj.vc'), 3000, 'la hoja fija en «Ver como el cliente»');
      const aps = () => qa('.pp-hj .pp-hj-ap').map(a => a.dataset.ap).sort();
      igual(aps(), ['fotos', 'material', 'mood', 'planos'], 'los apartados que se ven (Orden está vacío)');
      igual(qa('.pp-hj [data-ap="planos"] .pp-pl-tab .pp-pl-tn').map(t => t.textContent.trim()), ['Planos'], 'una pestaña de Planos sin elementos sale');
      igual(qa('.pp-hj [data-ap="mood"] .pp-mo-g').map(g => g.dataset.g), ['g1'], 'un grupo sin fotos sale');
      const sep = q('.pp-hj .pp-hj-sep');
      if (sep) {
        ok(sep.classList.contains('fija') && !sep.hasAttribute('tabindex') && !sep.hasAttribute('role') && !sep.title && W.getComputedStyle(sep, '::after').display === 'none' && W.getComputedStyle(sep, '::before').width === '1px', 'el separador se mueve, se alcanza o pierde su línea');
        const r0 = json(M.sesiones._test.reparto()), b = sep.getBoundingClientRect();
        sep.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: b.x + 8, clientY: b.y + 50, pointerId: 1 }));
        D.dispatchEvent(new W.PointerEvent('pointermove', { bubbles: true, clientX: b.x + 140, clientY: b.y + 50, pointerId: 1 })); D.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true, clientX: b.x + 140, clientY: b.y + 50, pointerId: 1 }));
        sep.dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true, detail: 2 })); await espera(60);
        igual(json(M.sesiones._test.reparto()), r0, 'el separador se mueve en «Vista cliente»');
      }
      M.personal._p.cerrarCard(true); await espera(40);
      // all empty: «Aún sin detalles»
      await M.personal._p.cambiar(ses.id, x => { seAp(x, 'fotos').texto = ''; seAp(x, 'planos').pestanas = [{ id: 'p1', nombre: 'Planos', items: [] }]; seAp(x, 'mood').grupos = []; seAp(x, 'material').material = { lista: [], hechos: [], plantilla: 'nada' }; return x; });
      q(`.side > .cal .chip[data-ses="${ses.id}"]`).click(); await hasta(() => q('.pp-ov .pp-hj.vc'), 3000, 'la hoja');
      igual([qa('.pp-hj .pp-hj-ap').length, (q('.pp-hj .pp-hj-nada') || {}).textContent], [0, 'Aún sin detalles'], 'sin nada que ver no dice «Aún sin detalles»');
      { const nom = q('.pp-hj .pp-hj-nom'); cerca(q('.pp-hj .pp-hj-nada').getBoundingClientRect().left, nom.getBoundingClientRect().left + parseFloat(W.getComputedStyle(nom).paddingLeft), 1.5, '«Aún sin detalles» no empieza donde el texto del título'); }
      ok(q('.pp-hj').getBoundingClientRect().height < W.innerHeight * 0.6, 'con una línea, la hoja sigue de toda la altura');
      M.personal._p.cerrarCard(true); await vistaCliente(false);
      // in my page, «Ver como el cliente» follows the same rules; my sheet, as it was
      await paginaAbierta(); await seAbrir(ses.id);
      ok(qa('.pp-hj .pp-hj-ap').length >= 4, 'en mi hoja faltan los apartados vacíos');
      seQ('[data-hj="vista"]').click(); await espera(60);
      igual((q('.pp-hj .pp-hj-nada') || {}).textContent, 'Aún sin detalles', '«Ver como el cliente» enseña lo vacío');
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } await vistaCliente(false); paginaCerrada(); await sinTareas(); await sinMes(`${CLIENTE}-2026-12`); }
    // a board of one cycle from day 22 covers two months of the calendar: ‹ › stay in the vista cliente
    try {
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 22, slots: [{ id: 'c22a', name: 'Foto 1.1', type: 'Foto', date: '2026-11-25T12:00:00.000+01:00' }, { id: 'c22b', name: 'Foto 1.2', type: 'Foto', date: '2026-12-10T12:00:00.000+01:00' }], past: [], force: true }); await M.flush();
      M._in.render(); await vistaCliente(true); await espera(60);
      const nx = q('.side > .cal [data-cal="next"]'), pv2 = q('.side > .cal [data-cal="prev"]'); ok(nx || pv2, 'un ciclo del 22 al 21 pierde ‹ › en «Vista cliente»');
      if (nx && !nx.disabled) { nx.click(); await espera(60); } ok(q('.side > .cal .chip[data-slot="c22b"]') || (pv2 && !pv2.disabled), 'la publicación del 10 dic no se alcanza');
    } finally { await vistaCliente(false); await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 1, slots: [], past: [], force: true }); await limpiar(); }
  });

  prueba('AV8', 'Σ fuera (D-229): el calendario no tiene recuento semanal en ninguna vista (sin botón Σ ni columna, 7 columnas, sin .nocnt, «mesa-cal-recuento» no se lee); «Total de <mes>» sale siempre en mi vista, en su fila, y nunca en «Vista cliente»', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    const ls0 = W.localStorage.getItem('mesa-cal-recuento');
    try {
      W.localStorage.setItem('mesa-cal-recuento', '1'); M._in.render(); await hasta(() => q('.side > .cal .cgrid'), 4000, 'el calendario');
      ok(!q('.side > .cal [data-cal="cnt"]') && !q('.side > .cal .ccnt') && !q('.side > .cal.nocnt'), 'sigue Σ o su columna');
      igual(W.getComputedStyle(q('.side > .cal .cgrid')).gridTemplateColumns.split(' ').length, 7, 'la rejilla no tiene 7 columnas');
      const t = q('.side > .cal .ctot'); ok(t && /^Total de noviembre\s*3$/.test(t.textContent.trim()) && W.getComputedStyle(t).gridColumnStart === '1', 'sin «Total de noviembre 3» en su fila: ' + (t && t.textContent));
      ok(t.getBoundingClientRect().top >= qa('.side > .cal .cday').reduce((m, d) => Math.max(m, d.getBoundingClientRect().bottom), 0) - 1, 'el total no va debajo de los días');
      W.localStorage.setItem('mesa-cal-recuento', '0'); M._in.render(); ok(q('.side > .cal .ctot'), 'el total depende de «mesa-cal-recuento»');
      await vistaCliente(true); ok(!q('.side > .cal .ctot') && !q('.side > .cal .ccnt'), 'en «Vista cliente» sale el total o Σ');
    } finally { await vistaCliente(false); if (ls0 == null) W.localStorage.removeItem('mesa-cal-recuento'); else W.localStorage.setItem('mesa-cal-recuento', ls0); }
  });

  prueba('AV9', 'La estructura de la «Vista cliente» (D-230): con partes dadas por M._in.vc (contenido de prueba), pestañas «Calendario · <otra>» sobre el calendario (sin su título ni su pliegue) y a la derecha una columna de 360 px en su orden, con el feed como en el dibujo; sin contenido, la página de siempre; nunca en mi vista; siguen al mes del calendario', async () => {
    await tablero([pub(1), pub(2)]);
    const V = M._in.vc, fr = $('mesa'), w0 = fr.style.width;
    ok(V && typeof V.poner === 'function' && typeof V.quitar === 'function', 'sin M._in.vc');
    const meses = [];
    try {
      await vistaCliente(true);
      V.poner('pestana', { id: 'av9p', titulo: 'Por qué este calendario', orden: 10, html: c => { meses.push(c.mes); return c.mes === MES && c.cliente === CLIENTE ? '<p>Porque sí</p>' : ''; } });
      V.poner('lado', { id: 'av9b', orden: 20, html: () => '<h2>Cómo fue</h2>' });
      V.poner('lado', { id: 'av9a', orden: 10, html: () => '<h2>Tus pagos</h2>' });
      await espera(60); ok(meses.includes(MES), 'la parte no recibe el mes del calendario');
      igual(qa('.side > .cal .vcp-tab').map(t => [t.textContent, t.getAttribute('aria-selected')]), [['Calendario', 'true'], ['Por qué este calendario', 'false']], 'las pestañas');
      ok(!q('.side > .cal .cfold') && q('.side > .cal .cgrid'), 'con pestañas el calendario sigue con su título o pliegue');
      const col = q('.main > .vc-lado'); ok(col, 'sin la columna derecha');
      igual([...col.children].map(e => e.dataset.vc), ['av9a', 'av9b'], 'las partes de la columna, en su orden');
      cerca(col.getBoundingClientRect().width, 360, 1, 'la columna no mide 360 px');
      cerca(q('.main > .feed').getBoundingClientRect().width, Math.min(440, W.innerWidth * 0.32), 1, 'el feed no mide como en el dibujo');
      V.poner('pestana', { id: 'av9p', titulo: 'Por qué este calendario', orden: 10, html: c => c.mes === MES && c.cliente === CLIENTE ? '<p>Porque sí</p>' + '<p>Línea</p>'.repeat(80) : '' }); await espera(40);
      q('.side > .cal .vcp-tab[data-t="av9p"]').click(); await espera(40);
      ok(q('.side > .cal .vcp-panel') && /Porque sí/.test(q('.side > .cal .vcp-panel').textContent) && !q('.side > .cal .cgrid'), 'la pestaña no enseña su contenido');
      const pan = q('.side > .cal .vcp-panel'); pan.scrollTop = 200; const st0 = pan.scrollTop; M._in.render(); await espera(40);
      ok(q('.side > .cal .vcp-panel') === pan && pan.scrollTop === st0 && st0 > 0, 'el panel se dibuja otra vez o pierde su desplazamiento: ' + pan.scrollTop);
      // a part that throws (its title or its content) doesn't show, and the calendar goes on
      V.poner('pestana', { id: 'av9x', titulo: () => { throw new Error('x'); }, orden: 20, html: () => '<p>x</p>' }); V.poner('lado', { id: 'av9y', orden: 30, html: () => { throw new Error('y'); } }); await espera(40);
      ok(!q('.side > .cal .vcp-tab[data-t="av9x"]') && !q('.vc-lado [data-vc="av9y"]') && q('.side > .cal .vcp-tab[data-t="av9p"]'), 'una parte que falla rompe el calendario o sale');
      V.quitar('pestana', 'av9x'); V.quitar('lado', 'av9y');
      q('.side > .cal .vcp-tab[data-t="cal"]').click(); await espera(40); ok(q('.side > .cal .cgrid'), 'no vuelve al calendario');
      // my view: nothing of it
      await vistaCliente(false); ok(!q('.side > .cal .vcp-tab:not(.kvt)') && q('.side > .cal .cfold') && (!q('.main > .vc-lado') || !q('.main > .vc-lado').getClientRects().length), 'sale en mi vista');   // (since D-628, Kevin's own tabs have its look: .kvt)
      await vistaCliente(true);
      // 720: one column, the page scrolls, the calendar not folded
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); await espera(300); M._in.render(); await espera(100);
      const ys = ['.main > .feed', '.side > .cal', '.main > .vc-lado'].map(s => q(s).getBoundingClientRect().top);
      ok(ys[0] < ys[1] && ys[1] < ys[2], 'a 720 px no van en una columna en su orden');
      ok(!q('.side > .cal').classList.contains('fold') && W.getComputedStyle(q('.main')).overflowY === 'auto' && W.getComputedStyle(q('#mesa')).overflowY !== 'auto', 'a 720 px el calendario va plegado o no se desliza su columna (nunca #mesa)');
      q('.main').scrollTop = 300; await espera(40); q('.cell[data-slot="r1"]').click(); const dl = await hasta(() => q('.detail:not([hidden])'), 3000, 'la previsualización');
      ok(Math.abs(dl.getBoundingClientRect().top) < 1 && q('#mesa').scrollTop === 0, 'a 720 px, desplazada, la previsualización se abre fuera de su sitio: ' + dl.getBoundingClientRect().top); M._in.closeDetail(); q('.main').scrollTop = 0;
      fr.style.width = w0; await hasta(() => W.innerWidth > 720, 3000, 'la ventana ancha'); await espera(200);
      // without content: the page as before
      V.quitar('pestana', 'av9p'); V.quitar('lado', 'av9a'); V.quitar('lado', 'av9b'); await espera(40);
      ok(!q('.side > .cal .vcp-tab') && q('.side > .cal .cfold') && !q('.main > .vc-lado') && !q('#mesa').classList.contains('vc-lado-on'), 'sin contenido queda algo de la estructura');
    } finally { fr.style.width = w0; for (const [z, i] of [['pestana', 'av9p'], ['lado', 'av9a'], ['lado', 'av9b'], ['pestana', 'av9x'], ['lado', 'av9y']]) V.quitar(z, i); await vistaCliente(false); }
  });

  prueba('AV10', 'Pendientes de las revisiones (D-231): b) con el fin el mismo día, el icono de su calendario solo al pasar o con foco y guarda su sitio; c) esquinas rectas donde continúa una sesión de varios días, por sus días reales, en el calendario y en Semana y Mes (desde D-632, una barra: redonda en sus extremos, recta donde la corta la semana o lo que se ve); d) texto que se lee en --mute y lo desactivado en --faint; e) «Fecha» y «Cliente» vacíos solo al pasar, con su sitio; f) ampliar y reducir con una transición de 0,2 s hecha con transformaciones, sin redibujar, y sin ella con «reducir movimiento»', async () => {
    await tablero([pub(1)]); await sinTareas();
    relojEn('2026-11-03T10:00:00+01:00');
    const cs = e => W.getComputedStyle(e), tok = n => rgbDe(cs(q('#mesa')).getPropertyValue(n).trim()).join(), col = e => rgbDe(cs(e).color).join();
    const mm0 = W.matchMedia;
    try {
      await seListo(); await seLista(); await paginaAbierta();
      // b) the end the same day
      const s1 = await M.sesiones._test.crear({ txt: 'Mismo día', clase: 'foto', fecha: '2026-11-05', hora: '12:00', fin: { fecha: '2026-11-05', hora: '14:00' }, clientes: [CLIENTE] });
      await seAbrir(s1.id); await espera(60);
      const cal = seQ('.pp-hj-ff.mismo .mx-cal');
      ok(cs(cal).opacity === '0' && cal.getBoundingClientRect().width > 10, 'el icono del calendario del fin se ve sin pasar o pierde su sitio');
      ok(deRegla(/\.pp-hj-fh:hover \.pp-hj-ff\.mismo \.mx-cal/, 'opacity') === '1' && deRegla(/\.pp-hj-fh:focus-within \.pp-hj-ff\.mismo \.mx-cal/, 'opacity') === '1', 'al pasar o con foco no sale el icono');
      igual(qa('.pp-hj-fh .mx-f .mx-in').filter(i => i.getClientRects().length && i.offsetWidth > 4).map(i => i.value).filter(v => /:/.test(v)), ['12:00', '14:00'], 'no se lee «12:00 – 14:00»');
      { const gu = seQ('.pp-hj-fh .pp-hj-gu').getBoundingClientRect(), fh = seQ('.pp-hj-fh input[data-hj="fin-hora"]')._mx.getBoundingClientRect(); ok(fh.left - gu.right < 16, 'el sitio del icono queda entre «–» y la hora de fin: ' + (fh.left - gu.right)); }
      // d) a tab of Planos not chosen, «Sin referencia» in --mute
      const tabNo = q('.pp-hj [data-ap="planos"] .pp-pl-tab:not(.on)'); if (tabNo) igual(col(tabNo), tok('--mute'), 'la pestaña no elegida no va en --mute');
      M.personal._p.cerrarCard(true); await espera(40);
      // c) three days, in the calendar and in Semana and Mes
      const s2 = await M.sesiones._test.crear({ txt: 'Tres días', clase: 'foto', fecha: '2026-11-10', hora: '09:00', fin: { fecha: '2026-11-12' }, clientes: [CLIENTE] });
      const s3 = await M.sesiones._test.crear({ txt: 'Desde octubre', clase: 'foto', fecha: '2026-10-31', fin: { fecha: '2026-11-02' }, clientes: [CLIENTE] });
      const esq = e => [cs(e).borderTopLeftRadius === '0px', cs(e).borderTopRightRadius === '0px'];
      paginaCerrada(); M._in.render(); await hasta(() => qa(`.side > .cal .chip[data-ses="${s2.id}"]`).length === 1 && qa(`.side > .cal .chip[data-ses="${s3.id}"]`).length === 2, 4000, 'las barras de las sesiones de varios días');
      igual(qa(`.side > .cal .chip[data-ses="${s2.id}"]`).map(esq), [[false, false]], 'las esquinas del calendario (una barra dentro de una semana: D-632, al día a propósito)');
      igual(qa(`.side > .cal .chip[data-ses="${s3.id}"]`).map(esq), [[true, true], [true, false]], 'las esquinas de una sesión que empezó antes de lo que se ve');
      await paginaAbierta(); await M.personal.set({ plg: { tareas: false, clientes: true, avisos: true }, vista: 'semana', tsem: 1 }); await M.personal.render();
      igual(qa(`.pp-fi[data-tid="${s2.id}"]`).map(esq), [[false, false]], 'las esquinas en Semana (una barra: D-632, al día a propósito)');
      await M.personal.set({ vista: 'mes', tmes: 0 }); await M.personal.render();
      igual(qa(`.pp-mt[data-tid="${s2.id}"]`).map(esq), [[false, false]], 'las esquinas en Mes (una barra: D-632, al día a propósito)');
      // d) and e) a task without date nor client
      await M.personal.set({ vista: 'lista' }); await M.personal.render();
      const tk = await M.personal.tarea({ txt: 'Sin fecha ni cliente' });
      M.personal._p.abrirCard(tk.id); await hasta(() => q('.pp-card .pp-cml.vacio'), 3000, 'la tarjeta');
      const vs = qa('.pp-card .pp-cml.vacio'); igual(vs.length, 2, 'sin «Fecha» y «Cliente»');
      ok(vs.every(v => cs(v).opacity === '0' && v.getBoundingClientRect().width > 20 && col(v) === tok('--mute')), '«Fecha» y «Cliente» se ven sin pasar, pierden su sitio o no van en --mute');
      ok(deRegla(/\.pp-cm:hover \.pp-cml\.vacio/, 'opacity') === '1', 'al pasar no salen «Fecha» y «Cliente»');
      // f) widening: a transform of 0.2 s with --ease-m, nothing drawn again
      const card = q('.pp-card'); let cambios = 0; const mo = new W.MutationObserver(l => { cambios += l.filter(m => m.type === 'childList' && m.target !== q('.pp-card [data-pp="ampliar"]')).length; }); mo.observe(card, { childList: true, subtree: true });
      q('.pp-card [data-pp="ampliar"]').click(); await espera(20);
      const an = card.getAnimations().find(a => !a.animationName && a.effect && a.effect.getTiming().duration === 200);
      ok(an && /cubic-bezier\(0?\.32, ?0?\.72, ?0, ?1\)/.test(an.effect.getTiming().easing) && an.effect.getKeyframes().some(k => /scale/.test(k.transform)), 'ampliar sin su transición de 0,2 s con --ease-m: ' + json([card.classList.contains('amplia'), card.getAnimations().map(a => [a.effect.getTiming().duration, a.effect.getTiming().easing, a.animationName || ''])]));
      await espera(260); mo.disconnect(); igual(cambios, 0, 'ampliar vuelve a dibujar la tarjeta');
      // twice in a row (before the first ends): it ends widened or reduced in its place, without a jump
      const a0 = card.classList.contains('amplia');
      q('.pp-card [data-pp="ampliar"]').click(); await espera(60); q('.pp-card [data-pp="ampliar"]').click(); await espera(300);
      ok(card.classList.contains('amplia') === a0 && Math.abs(card.getBoundingClientRect().width - card.offsetWidth) < 1 && !card.getAnimations().some(x => !x.animationName && x.playState === 'running'), 'dos veces seguidas no acaba en su sitio');
      M.personal._p.cerrarCard(true);
      // a note being written: its marks' layer, measured once widened (never half way)
      const nt = await M.personal.tarea({ tipo: 'nota', txt: '- uno\n- dos\n- tres\n- cuatro\n[] cinco\n[] seis' }); await M.personal.render();
      M.personal._p.abrirCard(nt.id, { ed: true }); await espera(400);
      const cn = q('.pp-card [data-pp="cn"][contenteditable]');
      if (cn && cn._esc) { q('.pp-card [data-pp="ampliar"]').click(); await espera(320); const capa = cn.nextElementSibling, h0 = capa.innerHTML; cn._esc.dibujar(); igual(capa.innerHTML, h0, 'tras ampliar, las viñetas y casillas de la nota no van en su sitio'); }
      M.personal._p.cerrarCard(true); await espera(60);
      M.personal._p.abrirCard(tk.id); await espera(400);
      W.matchMedia = qy => /reduce/.test(qy) ? { matches: true, addEventListener() {}, removeEventListener() {} } : mm0.call(W, qy);
      q('.pp-card [data-pp="ampliar"]').click(); await espera(20);
      ok(q('.pp-card').classList.contains('amplia') && !q('.pp-card').getAnimations().some(a => !a.animationName && a.effect && a.effect.getTiming().duration === 200), 'con «reducir movimiento» hay transición (o no se amplía)');
      W.matchMedia = mm0;
      M.personal._p.cerrarCard(true);
      // d) what is disabled stays in --faint
      paginaCerrada(); M._in.render(); await espera(40);
      const dis = q('.side > .cal .cnav button:disabled'); ok(dis, 'sin una flecha desactivada'); igual(col(dis), tok('--faint'), 'una flecha desactivada no va en --faint');
    } finally { W.matchMedia = mm0; try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); relojVuelve(); await sinTareas(); }
  });


BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
