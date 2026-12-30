'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- Mesa y Finanzas · lote M2 ---- cobros en efectivo (D-731 en adelante; JQ1 a JQ13)
  const jqCs = el => W.getComputedStyle(el);
  const jqRec = id => M._in.idbGet('cobros', id);
  const jqVia = r => [r && r.cobrada, r && r.efectivo === true, !!r && 'efectivo' in r];   // su día, si es en efectivo y si el campo está
  const jqCob = (id, o = {}) => ({ id, cliente: CLIENTE, periodo: '2026-12', importe: 605, base: 500, iva: 21, factura: 'JQ-' + id, emitida: '2026-12-01', vence: '2026-12-20', cobrada: '', ...o });
  const jqCargar = async (...l) => { const r = await M.cobros.cargar(l); ok(r && r.ok, 'cargar: ' + json(r)); return r; };
  const jqFila = async id => { await CB().dlgCliente(CLIENTE, 'cobros'); return hasta(() => coFila(id), 3000, 'la fila de ' + id); };
  const jqTxt = el => String(el ? el.textContent : '').replace(/\u00a0/g, ' ');
  const jqB = (id, k) => q(`tr.co-f[data-id="${id}"] [data-co="${k}"]`);
  const jqDet = (id, k) => q(`tr.co-det[data-id="${id}"] [data-co="${k}"]`);

  prueba('JQ1', 'Cobros en efectivo, el dato (D-731): `efectivo: true` solo con `cobrada` puesta; sin él, transferencia; al quitar la fecha se va también, al volver a cobrar nace por transferencia y nunca queda un `false` ni un campo vacío; uno huérfano de una Mesa anterior se lee sin él y mirar no escribe; dos cobros seguidos quedan los dos; igual en uno puntual y en el de un esporádico', async () => {
    await jcBase();
    try {
      await epListo(); const { e } = await epCliente('jq1esp', 'Taller JQ1', { sinCobro: true }); paginaCerrada();
      await jqCargar(jqCob('jq1-a'), jqCob('jq1-b', { periodo: '2026-11', emitida: '2026-11-01', vence: '2026-11-20' }), jqCob('jq1-v', { periodo: '2026-10', cobrada: '2026-10-14' }), { id: 'jq1-p', cliente: CLIENTE, periodo: '', concepto: 'Edición extra JQ1', importe: 121, base: 100, iva: 21, emitida: '2026-12-01', vence: '2026-12-10' }, { id: 'jq1-e', cliente: e.id, periodo: '', concepto: 'Copias JQ1', importe: 60.5, base: 50, iva: 21, emitida: '2026-12-01', vence: '2026-12-10' });
      igual(jqVia(await jqRec('jq1-v')), ['2026-10-14', false, false], 'una cobrada de antes gana el campo');
      for (const id of ['jq1-a', 'jq1-p', 'jq1-e']) {
        await CB().parche(id, { cobrada: '2026-12-02', efectivo: true }); igual(jqVia(await jqRec(id)), ['2026-12-02', true, true], id + ': cobrado en efectivo');
        igual(M.cobros.ver().find(r => r.id === id).efectivo, true, id + ': MESA.cobros.ver no lo dice');
        await CB().parche(id, { vence: '2026-12-21' }); igual(jqVia(await jqRec(id)), ['2026-12-02', true, true], id + ': cambiar otra fecha lo pierde');
        await CB().parche(id, { cobrada: '' }); igual(jqVia(await jqRec(id)), ['', false, false], id + ': sin la fecha, sigue en efectivo');
        await CB().parche(id, { cobrada: '2026-12-02' }); igual(jqVia(await jqRec(id)), ['2026-12-02', false, false], id + ': al volver a cobrarlo hereda el efectivo');
        await CB().parche(id, { efectivo: true }); igual(jqVia(await jqRec(id)), ['2026-12-02', true, true], id + ': corregirlo a efectivo');
        await CB().parche(id, { efectivo: false }); igual(jqVia(await jqRec(id)), ['2026-12-02', false, false], id + ': corregirlo a transferencia deja un «false»');
      }
      await CB().parche('jq1-b', { efectivo: true }); igual(jqVia(await jqRec('jq1-b')), ['', false, false], 'sin cobrar, en efectivo');
      await CB().guardar({ ...(await jqRec('jq1-b')), efectivo: 'sí', cobrada: '2026-12-02' }); igual(jqVia(await jqRec('jq1-b')), ['2026-12-02', false, false], 'algo que no es true cuenta como efectivo');
      await CB().parche('jq1-a', { cobrada: '' }); await CB().parche('jq1-b', { cobrada: '' });
      await Promise.all([CB().parche('jq1-a', { cobrada: '2026-12-02', efectivo: true }), CB().parche('jq1-b', { cobrada: '2026-12-02', efectivo: true }), CB().parche('jq1-a', { factura: 'JQ-1' })]);
      igual([jqVia(await jqRec('jq1-a')), (await jqRec('jq1-a')).factura, jqVia(await jqRec('jq1-b'))], [['2026-12-02', true, true], 'JQ-1', ['2026-12-02', true, true]], 'dos seguidos se pisan');
      // un huérfano que dejó una Mesa anterior: se lee sin él y no se escribe por mirar
      const h = { ...(await jqRec('jq1-v')), cobrada: '', efectivo: true }; await M._in.idbPut('cobros', 'jq1-v', h);
      const esc = contarEscrituras(); await CB().leer(true);
      igual([CB().get('jq1-v').cobrada, 'efectivo' in CB().get('jq1-v'), esc.total], ['', false, 0], 'el huérfano, leído');
      await CB().parche('jq1-v', { cobrada: '2026-12-02' }); igual(jqVia(await jqRec('jq1-v')), ['2026-12-02', false, false], 'el huérfano vuelve al cobrarlo por transferencia');
    } finally { await epFin().catch(() => null); await jcFin(); }
  });

  prueba('JQ2', 'MESA.cobros.cargar y `efectivo` (D-731): lo acepta con su fecha, lo conserva si no viene (como el PDF), `false` lo quita; sin fecha de cobro o con otra cosa, dice qué pasa y no carga nada', async () => {
    await jcBase();
    try {
      const T = n => new Date(Date.now() + n * 1000).toISOString();
      await jqCargar(jqCob('jq2-a', { cobrada: '2026-12-02', efectivo: true }), jqCob('jq2-b', { periodo: '2026-11', emitida: '2026-11-01', vence: '2026-11-20', cobrada: '2026-11-10', efectivo: false }));
      igual([jqVia(await jqRec('jq2-a')), jqVia(await jqRec('jq2-b'))], [['2026-12-02', true, true], ['2026-11-10', false, false]], 'cargados');
      await jqCargar(jqCob('jq2-a', { cobrada: '2026-12-02', factura: 'JQ-2', at: T(60) })); igual([jqVia(await jqRec('jq2-a')), (await jqRec('jq2-a')).factura], [['2026-12-02', true, true], 'JQ-2'], 'volver a cargarlo sin el campo lo pierde');
      const v = M.cobros.ver(CLIENTE).find(r => r.id === 'jq2-a'); await jqCargar({ ...v, at: T(120) }); igual(jqVia(await jqRec('jq2-a')), ['2026-12-02', true, true], 'lo que da ver, cargado');
      await jqCargar(jqCob('jq2-a', { cobrada: '2026-12-02', efectivo: false, at: T(180) })); igual(jqVia(await jqRec('jq2-a')), ['2026-12-02', false, false], '`false` no lo pasa a transferencia');
      await jqCargar(jqCob('jq2-a', { cobrada: '2026-12-02', efectivo: true, at: T(240) })); await jqCargar(jqCob('jq2-a', { cobrada: '', at: T(300) })); igual(jqVia(await jqRec('jq2-a')), ['', false, false], 'cargado sin cobrar, sigue en efectivo');
      for (const [o, re] of [[{ efectivo: 'sí', cobrada: '2026-12-02' }, /efectivo/], [{ efectivo: true, cobrada: '' }, /efectivo.*cobrada/]]) {
        const r = await M.cobros.cargar([jqCob('jq2-c', { periodo: '2026-10', ...o })]); ok(r.error && r.problemas && re.test(r.problemas[0].error) && !(await jqRec('jq2-c')), 'entra o no dice qué pasa: ' + json([o, r]));
      }
    } finally { await jcFin(); }
  });

  prueba('JQ3', '«Exportar» v36 e IndexedDB 41 (D-732, criterio de D-060): exportar, borrar e importar devuelve el efectivo; un archivo de antes entra y sus cobradas son transferencias; un `efectivo` que no es sí o no se rechaza entero, y uno sin su fecha entra sin él; una Mesa anterior no abre esta base', async () => {
    await jcBase();
    try {
      await jqCargar(jqCob('jq3-a', { cobrada: '2026-12-02', efectivo: true }), jqCob('jq3-b', { periodo: '2026-11', emitida: '2026-11-01', vence: '2026-11-20', cobrada: '2026-11-10' }));
      const antes = [await jqRec('jq3-a'), await jqRec('jq3-b')];
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      igual([d.v, M._in.xfer.IDB], [39, 44], 'las versiones');   // al día a propósito: v39 e IndexedDB 44 desde la 5.34 (D-858); v38 e IndexedDB 43 desde la 5.32 (D-836); v37 e IndexedDB 42 desde la 5.23 (D-783)
      igual(d.cobros.find(r => r.id === 'jq3-a').efectivo, true, 'el archivo no lo lleva');
      await M._test.cobBorrarTodo(); let r = await M.importData(d, { confirm: false }); ok(r && !r.error, 'importar: ' + json(r)); await CB().leer(true);
      igual([await jqRec('jq3-a'), await jqRec('jq3-b')], antes, 'la vuelta no es la ida');
      // uno de la Mesa de antes: v35, sin el campo
      const v35 = JSON.parse(json(d)); v35.v = 35; v35.cobros.forEach(x => { delete x.efectivo; });
      await M._test.cobBorrarTodo(); r = await M.importData(v35, { confirm: false }); ok(r && !r.error, 'un v35 no entra: ' + json(r)); igual(jqVia(await jqRec('jq3-a')), ['2026-12-02', false, false], 'el de antes');
      // más nuevo en el archivo: gana entero, su efectivo también
      const n = JSON.parse(json(d)); n.cobros.find(x => x.id === 'jq3-a').at = new Date(Date.now() + 60000).toISOString(); r = await M.importData(n, { confirm: false }); ok(r && !r.error, json(r)); igual(jqVia(await jqRec('jq3-a')), ['2026-12-02', true, true], 'el más nuevo del archivo');
      const malo = JSON.parse(json(d)); malo.cobros[0].efectivo = 'sí'; r = await M.importData(malo, { confirm: false }); ok(r && r.error && /dañado/.test(r.error), 'uno mal entra: ' + json(r));
      const hu = JSON.parse(json(d)); { const x = hu.cobros.find(y => y.id === 'jq3-a'); x.cobrada = ''; x.at = new Date(Date.now() + 120000).toISOString(); } r = await M.importData(hu, { confirm: false }); ok(r && !r.error, 'un huérfano rompe la importación: ' + json(r)); igual(jqVia(await jqRec('jq3-a')), ['', false, false], 'el huérfano del archivo');
      const v = await new Promise(res => { const o = W.indexedDB.open('mesa-feed', 40); o.onsuccess = () => { o.result.close(); res('abrió'); }; o.onerror = () => res(o.error && o.error.name); }); igual(v, 'VersionError', 'una Mesa con IndexedDB 40 abre esta base');
    } finally { await jcFin(); }
  });

  prueba('JQ4', '«Efectivo» junto a «Cobrada» en la tabla del Mac (D-733): solo en lo que no está cobrado, con su icono y el mismo aspecto; al pulsarlo, cobrada hoy en efectivo, «cobrada el 2 dic · efectivo», sin aviso y con el foco en sus fechas, como «Cobrada»; un doble clic cobra una vez y nunca la de al lado; «Cobrada» sigue siendo transferencia y dice lo de siempre', async () => {
    await jcBase();
    try {
      await jqCargar(jqCob('jq4-a'), jqCob('jq4-b', { periodo: '2026-11', emitida: '2026-11-01', vence: '2026-11-20' }), jqCob('jq4-c', { periodo: '2026-10', emitida: '2026-10-01', vence: '2026-10-20', cobrada: '2026-10-14' }));
      await jqFila('jq4-a');
      ok(jqB('jq4-a', 'efectivo') && jqB('jq4-b', 'efectivo') && !jqB('jq4-c', 'efectivo') && !jqB('jq4-c', 'cobrada'), 'dónde sale «Efectivo»');
      const e = jqB('jq4-a', 'efectivo'), c = jqB('jq4-a', 'cobrada');
      igual([jqTxt(e), e.className, e.querySelectorAll('svg').length, !!e.title], ['Efectivo', c.className, 1, true], 'su aspecto');
      ok(e.querySelector('svg').innerHTML !== c.querySelector('svg').innerHTML, 'el mismo icono en los dos');
      igual(['height', 'fontSize', 'borderRadius', 'borderTopColor', 'color', 'backgroundColor'].map(k => jqCs(e)[k]), ['height', 'fontSize', 'borderRadius', 'borderTopColor', 'color', 'backgroundColor'].map(k => jqCs(c)[k]), 'no se ven igual');
      const esc = contarEscrituras(); await CB().leer(true); igual(esc.total, 0, 'mirar escribe');
      qa('.toasts .toast').forEach(t => t.remove());
      e.dispatchEvent(new W.MouseEvent('click', { bubbles: true, detail: 1 })); e.dispatchEvent(new W.MouseEvent('click', { bubbles: true, detail: 2 }));
      await hasta(() => !jqB('jq4-a', 'efectivo'), 2000, '«Efectivo» sigue en la fila');
      igual([jqVia(await jqRec('jq4-a')), jqVia(await jqRec('jq4-b'))], [['2026-12-02', true, true], ['', false, false]], 'lo cobrado');
      igual(jqTxt(jqB('jq4-a', 'fechas')), 'cobrada el 2 dic · efectivo', 'lo que dice su fila'); igual(jqTxt(coFila('jq4-a').querySelector('.co-e')), 'Cobrada', 'su estado');
      await hasta(() => D.activeElement === jqB('jq4-a', 'fechas'), 2000, 'el foco en sus fechas');
      ok(!qa('.toasts .toast').length, 'saca un aviso que «Cobrada» no saca');
      igual(jqTxt(jqB('jq4-c', 'fechas')), 'cobrada el 14 oct', 'una por transferencia dice otra cosa');
      jqB('jq4-b', 'cobrada').click(); await hasta(() => !jqB('jq4-b', 'cobrada'), 2000, '«Cobrada»');
      igual([jqVia(await jqRec('jq4-b')), jqTxt(jqB('jq4-b', 'fechas'))], [['2026-12-02', false, false], 'cobrada el 2 dic'], '«Cobrada»');
    } finally { await jcFin(); }
  });

  prueba('JQ5', 'Corregir cómo se cobró, en sus fechas (D-733): «Transferencia» o «Efectivo» solo si está cobrada; cambiarlo lo guarda y la fila lo dice; cambiar el día no lo pierde; quitar la fecha se lleva el efectivo y el desplegable; poner la fecha a mano es transferencia; abrir y cerrar no escribe', async () => {
    await jcBase();
    try {
      await jqCargar(jqCob('jq5-a', { cobrada: '2026-12-01', efectivo: true }), jqCob('jq5-b', { periodo: '2026-11', emitida: '2026-11-01', vence: '2026-11-20' }));
      await jqFila('jq5-a'); await hasta(() => M.controles, 4000, 'controles.js');
      const esc = contarEscrituras();
      jqB('jq5-b', 'fechas').click(); await hasta(() => jqDet('jq5-b', 'fecha'), 2000, 'las fechas de la pendiente'); ok(!jqDet('jq5-b', 'via'), 'una sin cobrar pregunta cómo se cobró');
      jqB('jq5-a', 'fechas').click(); const s = await hasta(() => jqDet('jq5-a', 'via'), 2000, 'cómo se cobró');
      igual([[...s.options].map(o => o.textContent), s.selectedOptions[0].textContent, /cobr/i.test(s.getAttribute('aria-label') || '')], [['Transferencia', 'Efectivo'], 'Efectivo', true], 'el desplegable'); await espera(100);
      igual(esc.total, 0, 'abrirlas escribe: ' + esc.de.join(', '));
      const pon = async (t, que) => { const x = jqDet('jq5-a', 'via'); x.selectedIndex = [...x.options].findIndex(o => o.textContent === t); x.dispatchEvent(new W.Event('change', { bubbles: true })); await hasta(async () => jqVia(await jqRec('jq5-a'))[1] === (t === 'Efectivo'), 2000, que); await espera(60); };
      await pon('Transferencia', 'a transferencia'); igual([jqVia(await jqRec('jq5-a')), jqTxt(jqB('jq5-a', 'fechas'))], [['2026-12-01', false, false], 'cobrada el 1 dic'], 'a transferencia');
      igual(jqDet('jq5-a', 'via').selectedOptions[0].textContent, 'Transferencia', 'el desplegable no se pone al día');
      await pon('Efectivo', 'a efectivo'); igual([jqVia(await jqRec('jq5-a')), jqTxt(jqB('jq5-a', 'fechas'))], [['2026-12-01', true, true], 'cobrada el 1 dic · efectivo'], 'a efectivo');
      const fc = () => jqDet('jq5-a', 'fecha') && q('tr.co-det[data-id="jq5-a"] input[data-k="cobrada"]');
      coCambiar(fc(), '2026-12-02'); await hasta(() => /2 dic · efectivo/.test(jqTxt(jqB('jq5-a', 'fechas'))), 2000, 'cambiar el día pierde el efectivo'); igual(jqVia(await jqRec('jq5-a')), ['2026-12-02', true, true], 'el día cambiado');
      coCambiar(fc(), ''); await hasta(() => jqB('jq5-a', 'efectivo'), 2000, 'sin fecha, vuelven los dos botones'); igual([jqVia(await jqRec('jq5-a')), !!jqDet('jq5-a', 'via')], [['', false, false], false], 'sin fecha');
      coCambiar(fc(), '2026-12-02'); await hasta(() => jqDet('jq5-a', 'via'), 2000, 'cobrada a mano'); igual([jqVia(await jqRec('jq5-a')), jqDet('jq5-a', 'via').selectedOptions[0].textContent], [['2026-12-02', false, false], 'Transferencia'], 'la fecha a mano no es transferencia');
    } finally { await jcFin(); }
  });

  prueba('JQ6', 'La fila de «Cobros» con los dos botones (D-733, D-314): a 1440, 980 y 720 px y en el panel estrecho de un esporádico, con «Falta el PDF» y «Retrasada» a la vez, nada se corta, se monta ni empuja la tabla; «Cobrada» sigue pegada a la derecha en las filas apiladas; cada botón, de 24 px o más; las fechas de una cobrada en efectivo, en su caja', async () => {
    const fr = fr$(), w0 = fr.style.width;
    await jcBase();
    try {
      await epListo(); const { e } = await epCliente('jq6esp', 'Taller JQ6', { sinCobro: true }); paginaCerrada();
      const sola = CB().solaId(CLIENTE, '2026-11'); await CB().guardar({ ...jqCob(sola, { periodo: '2026-11', emitida: '2026-11-05', vence: '2026-11-15', factura: '' }), concepto: '', pdf: '' });
      await jqCargar(jqCob('jq6-a', { cobrada: '2026-12-01', efectivo: true }), jqCob('jq6-v', { periodo: '2025-10', emitida: '2025-10-05', vence: '2025-10-20', cobrada: '2025-10-14', efectivo: true, factura: 'JQ-2025-0031' }), { id: 'jq6-e', cliente: e.id, periodo: '', concepto: 'Copias para el equipo entero JQ6', importe: 1210, base: 1000, iva: 21, factura: 'JQ-2026-0046', emitida: '2026-11-01', vence: '2026-11-20' }, { id: 'jq6-f', cliente: e.id, periodo: '', concepto: 'Retratos del equipo', importe: 1210, base: 1000, iva: 21, factura: 'JQ-2026-0047', emitida: '2026-11-02', vence: '2026-11-21' });
      const mide = (id, caja, w) => {
        const f = coFila(id), C = caja.getBoundingClientRect(), bs = [...f.querySelectorAll('.co-mini')], rs = bs.map(b => b.getBoundingClientRect());
        ok(bs.some(b => /Efectivo/.test(b.textContent)) && bs.some(b => /Cobrada/.test(b.textContent)), w + ': sin los dos botones');
        rs.forEach((r, i) => { ok(r.left >= C.left - 1 && r.right <= C.right + 1, `${w}: «${jqTxt(bs[i])}» se sale: ${Math.round(r.left)}–${Math.round(r.right)} de ${Math.round(C.left)}–${Math.round(C.right)}`); ok(r.height >= 24 && bs[i].scrollWidth <= bs[i].clientWidth + 1, `${w}: «${jqTxt(bs[i])}» cortado o pequeño`); rs.forEach((z, j) => { if (j > i) ok(r.right <= z.left + 1 || z.right <= r.left + 1 || r.bottom <= z.top + 1 || z.bottom <= r.top + 1, `${w}: «${jqTxt(bs[i])}» y «${jqTxt(bs[j])}» se montan`); }); });
        const t = f.closest('.co-t'); ok(t.scrollWidth <= Math.ceil(t.getBoundingClientRect().width) + 8, w + ': la tabla se corta: ' + t.scrollWidth + ' de ' + Math.round(t.getBoundingClientRect().width));
        const cel = [...f.children].map(x => x.getBoundingClientRect()); cel.forEach(r => ok(r.right <= C.right + 1, w + ': una celda se sale'));
        return { f, C, r: k => f.querySelector(`[data-co="${k}"]`).getBoundingClientRect() };
      };
      for (const w of [1440, 980, 720]) {
        fr.style.width = w + 'px'; await hasta(() => W.innerWidth === w, 3000, 'la ventana de ' + w);
        await jqFila(sola); await espera(250); const x = mide(sola, coFila(sola).closest('.co-pane'), w);
        ok(/Falta el PDF/.test(jqTxt(x.f)) && /Retrasada/.test(jqTxt(x.f)), w + ': la fila no es la más llena: ' + jqTxt(x.f));
        if (jqCs(x.f).display === 'grid') ok(Math.abs(x.r('cobrada').right - x.f.getBoundingClientRect().right) <= 1 && x.r('efectivo').right <= x.r('cobrada').left && Math.abs(x.r('efectivo').top - x.r('cobrada').top) <= 1, w + ': en la fila apilada, «Cobrada» no sigue a la derecha con «Efectivo» a su lado');
        else ok(x.r('efectivo').top >= x.r('cobrada').bottom && Math.abs(x.r('efectivo').width - x.r('cobrada').width) <= 1, w + ': en la tabla, no van uno debajo del otro, del mismo ancho');
        if (!jqDet('jq6-a', 'via')) jqB('jq6-a', 'fechas').click(); await hasta(() => jqDet('jq6-a', 'via') && jqDet('jq6-a', 'via').nextElementSibling, 2000, 'sus fechas'); await espera(200);
        const fs = q('tr.co-det[data-id="jq6-a"] .co-fs').getBoundingClientRect(); for (const el of qa('tr.co-det[data-id="jq6-a"] :is(.mx-f,.mx-sel)')) { const r = el.getBoundingClientRect(); ok(r.width > 40 && r.left >= fs.left && r.right <= fs.right + 1, `${w}: un campo de las fechas se sale`); }
        { const c = q('tr.co-det[data-id="jq6-a"] input[data-k="cobrada"]').closest('.co-fl').getBoundingClientRect(), v = jqDet('jq6-a', 'via').nextElementSibling.getBoundingClientRect(); ok(Math.abs(c.top - v.top) <= 2 && v.left > c.right, w + ': cómo se cobró no va junto a su fecha'); const em = q('tr.co-det[data-id="jq6-a"] input[data-k="emitida"]').closest('.co-fl').getBoundingClientRect(); if (w > 720) ok(Math.abs(em.top - c.top) <= 2, w + ': las tres fechas no caben en una línea'); }
        { const g = W.document.createRange(); g.selectNodeContents(jqB('jq6-a', 'fechas').querySelector('.co-fv')); ok(new Set([...g.getClientRects()].map(x => Math.round(x.top))).size === 1, w + ': «· efectivo» se parte por el punto'); }
        for (const id of ['jq6-a', 'jq6-v']) { const b = jqB(id, 'fechas'), p = b.closest('tr').querySelector('.co-pc > *, [data-co="subir"], [data-co="ver-pdf"]').getBoundingClientRect(), B = b.getBoundingClientRect(), g = W.document.createRange(); g.selectNodeContents(b);   // su texto, dentro de su botón y sin pisar el PDF; seguido, no en dos columnas
          const R = [...g.getClientRects()].filter(x => x.width > 1); ok(R.every(x => x.left >= B.left - 0.5 && x.right <= B.right + 0.5), `${w}: «${jqTxt(b)}» se sale de su sitio`); ok(R.every(x => x.right <= p.left || x.left >= p.right || x.bottom <= p.top || x.top >= p.bottom), `${w}: «${jqTxt(b)}» pisa el PDF`); ok(b.childNodes.length === 1, `${w}: «${jqTxt(b)}» va en dos piezas`); }
        M._in.closeDetail(); await espera(60);
      }
      fr.style.width = w0; await hasta(() => W.innerWidth > 720, 3000, 'la ventana ancha');
      await M.personal.abrir(); M.personal._p.abrirEsp(e.id); await hasta(() => coFila('jq6-e'), 6000, 'su cobro'); await espera(250);
      const lineasF = id => { const g = W.document.createRange(); g.selectNodeContents(jqB(id, 'fechas')); return new Set([...g.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top))).size; };
      ok(lineasF('jq6-f') <= 2, 'panel estrecho: la fecha en ' + lineasF('jq6-f') + ' líneas: los dos botones le quitan sitio');   // como con un solo botón
      igual((await M.cobros.adjuntar('jq6-f', pdfDe('jq6'), 'x.pdf')).error || '', '', 'su PDF'); await hasta(() => coFila('jq6-f').querySelector('.co-pdf'), 3000, 'el PDF en su fila'); await espera(150);
      { const P = coFila('jq6-f').querySelector('.co-pdf').getBoundingClientRect(), A = jqB('jq6-f', 'efectivo').getBoundingClientRect(); ok(P.right <= A.left && P.width > 60, 'panel estrecho: el PDF y «Efectivo» se pisan: ' + Math.round(P.right) + ' y ' + Math.round(A.left)); ok(lineasF('jq6-f') <= 2, 'panel estrecho, con PDF: la fecha en ' + lineasF('jq6-f') + ' líneas'); }
      const p = mide('jq6-f', q('.pp-ep-cob'), 'esporádico'); ok(Math.abs(p.r('cobrada').right - p.f.getBoundingClientRect().right) <= 1 && p.r('efectivo').right <= p.r('cobrada').left, 'esporádico: «Cobrada» no sigue a la derecha');
    } finally { fr.style.width = w0; await epFin().catch(() => null); await jcFin(); }
  });

  prueba('JQ7', 'Lo que no cambia con un cobro en efectivo (D-734): lo que se envía a la web del cliente es idéntico byte a byte con y sin él, corregirlo no deja nada por enviar, y «Tus pagos», «Pagos», la línea de cobro, lo cobrado y lo pendiente dicen lo mismo', async () => {
    await jcBase();
    try {
      await jqCargar(jqCob('jq7-a', { cobrada: '2026-12-01' }), jqCob('jq7-b', { periodo: '2026-11', emitida: '2026-11-01', vence: '2026-11-20' }));
      await hasta(() => M.web && M.web.paquete, 8000, 'web.js');
      const foto = async () => { await CB().leer(true); relojEn('2026-12-02T10:00:00+01:00'); const p = await M.web.paquete(M._in.S); ok(!p.error, 'el paquete: ' + json(p.error)); await vistaCliente(true); M._in.render(); const t = await hasta(() => q('.main > .vc-lado [data-vc="pagos"]'), 3000, '«Tus pagos»'); const h = t.innerHTML; await vistaCliente(false); M._in.render(); return [json(p), h, json(CB().totales()), json(CB().linea(CLIENTE)), json(M.cobros.ver(CLIENTE).map(r => [r.id, r.estado]))]; };
      const a = await foto(); ok(/"cobrada":"2026-12-01"/.test(a[0]), 'su pago no va en lo que se envía');
      await CB().parche('jq7-a', { efectivo: true }); const b = await foto();
      ['lo que se envía', '«Tus pagos»', 'los totales', 'la línea de cobro', 'los estados'].forEach((n, i) => igual(b[i], a[i], n + ' cambia con el efectivo')); ok(!/efectivo/i.test(b[0] + b[1]), 'el cliente ve «efectivo»');
      // cobrar en efectivo y cobrar por transferencia: lo mismo para el cliente
      await CB().parche('jq7-b', { cobrada: '2026-12-02', efectivo: true }); const e = await foto(); await CB().parche('jq7-b', { efectivo: false }); igual(await foto(), e, 'cobrar en efectivo no es, para el cliente, como cobrar por transferencia');
    } finally { await jcFin(); }
  });

  prueba('JQ8', 'Un cobro en efectivo desde su campaña (D-731): guardar su diálogo sin tocar nada lo conserva; quitarle «Cobrada» se lleva el efectivo y volver a marcarla es transferencia', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(), co = CB().nuevoId();
      await CB().guardar({ id: co, cliente: CLIENTE, periodo: '', concepto: 'Al firmar', base: 1000, importe: 1210, iva: 21, factura: '', emitida: '', vence: '2027-01-20', cobrada: '2027-01-08', efectivo: true, pdf: '', creada: '2027-01-01', campana: id });
      await cnAbre(id);
      const guarda = async on => { (await hasta(() => q(`[data-pp="cmp-cobro"][data-id="${co}"]`), 3000, 'su cobro')).click(); const f = await hasta(() => q('.detail[data-dlg="cmp-cob"] form.cmp-dlg'), 3000, 'su diálogo'); if (on != null) f.querySelector('#co-ok').checked = on; f.requestSubmit(); await hasta(() => !dialogo(), 3000, 'el diálogo sigue abierto'); await M.personal.render(); };
      await guarda(null); igual(jqVia(await jqRec(co)), ['2027-01-08', true, true], 'guardar sin tocar nada');
      await guarda(false); igual(jqVia(await jqRec(co)), ['', false, false], 'sin «Cobrada»');
      await guarda(true); igual(jqVia(await jqRec(co)), ['2027-01-10', false, false], 'marcada otra vez');
    } finally { await cnFin(); }
  });

  prueba('JQ9', '`cobEfectivo` en el núcleo (D-735): la fecha y el efectivo a la vez, con lo visto; ya en efectivo aunque sea otro día es «ya»; por transferencia en otro aparato es un choque que se pregunta, y al revés también; devolver deja los dos campos; uno borrado no vuelve; lo que no es válido no se escribe', async () => {
    try {
      const { key } = await mvCmp();
      await M.cobros.cargar([{ id: 'jq9-a', cliente: CLIENTE, periodo: '2027-01', importe: 605, base: 500, iva: 21, factura: 'JQ-9', emitida: '2026-12-20', vence: '2027-01-05', cobrada: '' }, { id: 'jq9-x', cliente: CLIENTE, periodo: '2026-12', importe: 605, base: 500, iva: 21, emitida: '2026-12-01', vence: '2026-12-20', cobrada: '' }]);
      await CB().borrar('jq9-x');
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          const op = (valor, visto, o = {}) => xfAplica({ slot: 'jq9-a', campo: 'cobEfectivo', valor, ...(visto ? { visto } : {}), ...o }), E = d => ({ cobrada: d, efectivo: true }), T = d => ({ cobrada: d }), ve = async c => (await M._in.movil.valor({ slot: 'jq9-a', campo: c })).v;
          igual([await ve('cobEfectivo'), await ve('cobCobrada')], [T(''), T('')], 'lo visto, sin cobrar');
          ok((await op(E('2027-01-10'), T(''))).ok, 'cobrarla en efectivo'); igual(jqVia(await jqRec('jq9-a')), ['2027-01-10', true, true], 'lo escrito');
          igual([await ve('cobEfectivo'), await ve('cobCobrada')], [E('2027-01-10'), E('2027-01-10')], 'lo visto, en efectivo');
          let r = await op(E('2027-01-11'), T('')); ok(r.ok && r.ya && !r.choque, 'ya en efectivo otro día: ' + json(r)); igual((await jqRec('jq9-a')).cobrada, '2027-01-10', 'pisó el día');
          // en efectivo allí y por transferencia aquí: se pregunta
          r = await xfAplica({ slot: 'jq9-a', campo: 'cobCobrada', valor: T('2027-01-10'), visto: T('') }); igual(r.choque && r.choque.ahora, E('2027-01-10'), 'transferencia sobre efectivo, sin preguntar: ' + json(r));
          r = await xfAplica({ slot: 'jq9-a', campo: 'cobCobrada', valor: T('2027-01-10'), visto: T(''), forzar: true }); ok(r.ok, json(r)); igual(jqVia(await jqRec('jq9-a')), ['2027-01-10', false, false], '«Usar lo mío» por transferencia deja el efectivo');
          // y al revés
          r = await op(E('2027-01-10'), T('')); igual(r.choque && r.choque.ahora, T('2027-01-10'), 'efectivo sobre transferencia, sin preguntar: ' + json(r)); igual(jqVia(await jqRec('jq9-a')), ['2027-01-10', false, false], 'el choque escribió');
          ok((await op(E('2027-01-12'), T(''), { forzar: true })).ok, 'lo mío'); igual(jqVia(await jqRec('jq9-a')), ['2027-01-12', true, true], '«Usar lo mío»');
          ok((await op(T('2027-01-10'), E('2027-01-12'))).ok, 'devolverla a transferencia'); igual(jqVia(await jqRec('jq9-a')), ['2027-01-10', false, false], 'los dos campos como estaban');
          ok((await op(E('2027-01-10'), T('2027-01-10'))).ok && (await op(T(''), E('2027-01-10'))).ok, 'devolverla a sin cobrar'); igual(jqVia(await jqRec('jq9-a')), ['', false, false], 'sin cobrar');
          for (const v of [E('ayer'), E(''), { cobrada: '2027-01-10', efectivo: 'sí' }, {}]) { r = await op(v, T('')); ok(r && r.error, 'entra ' + json(v) + ': ' + json(r)); } igual(jqVia(await jqRec('jq9-a')), ['', false, false], 'lo no válido escribió');
          igual((await op(E('2027-01-10'))).error, 'sin lo visto', 'sin lo visto');
          r = await xfAplica({ slot: 'jq9-x', campo: 'cobEfectivo', valor: E('2027-01-10'), visto: T('') }); igual([r.error, (await jqRec('jq9-x')).borrado, 'cobrada' in (await jqRec('jq9-x'))], ['no existe', true, false], 'una borrada vuelve');
        } finally { await C.fin(); }
      });
    } finally { await cnFin(); }
  });

  // la hoja «Cobros» del iPhone con sus facturas ya sembradas
  const jqHoja = async (que = 'la hoja «Cobros»') => { await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 4000, 'otra hoja abierta').catch(() => null); M.movil._C.cobros({ dataset: { c: CLIENTE } }); const h = await hojaCara('[data-cb-a]', que); await espera(420); return h; };
  const jqMens = () => { W.sessionStorage.setItem('mesa-movil-cvista', 'mensuales'); W.sessionStorage.removeItem('mesa-movil-cest'); };   // «Clientes» recuerda su pestaña y su estado en la sesión: otra prueba pudo dejarla en «Esporádicos»
  const jqOps = k => JSON.parse(W.localStorage.getItem(k) || '[]').map(o => o.campo);

  prueba('JQ10', '«Efectivo» en la hoja «Cobros» del iPhone con una factura (D-735): «Cerrar», «Efectivo» y «Marcar cobrada», la principal, enteros a 375 px y de 44 px o más; la cobra en efectivo, «Factura de … cobrada en efectivo.», y «Deshacer» deja los dos campos; en su propia cola, que una 5.14 no lee; abrirla no escribe', async () => {
    try {
      const { key } = await mvCmp();
      await M.cobros.cargar([{ id: 'jq10-a', cliente: CLIENTE, periodo: '2027-01', importe: 605, base: 500, iva: 21, factura: 'JQ-10', emitida: '2026-12-20', vence: '2027-01-05', cobrada: '' }]);
      jqMens(); await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer(); await irMovil('#clientes', '#movil .mv-clo.tarde');
          const esc = contarEscrituras(); let h = await jqHoja(); igual(esc.total, 0, 'abrirla escribe: ' + esc.de.join(', '));
          const bs = [...h.querySelectorAll('.pie .botones button')]; igual(bs.map(mvTxt), ['Cerrar', 'Efectivo', 'Marcar cobrada'], 'sus botones');
          igual(bs.map(b => b.classList.contains('pri')), [false, false, true], 'la principal');
          bs.forEach(b => { const r = b.getBoundingClientRect(); ok(r.height >= 44 && r.width >= 44 && b.scrollWidth <= b.clientWidth && r.left >= b.parentNode.getBoundingClientRect().left - 0.5 && r.right <= b.parentNode.getBoundingClientRect().right + 0.5, `«${mvTxt(b)}» fuera del margen, cortado o pequeño: ${Math.round(r.width)}×${Math.round(r.height)}`); const g = W.document.createRange(); g.selectNodeContents(b); ok(g.getClientRects().length === 1, `«${mvTxt(b)}» en dos líneas`); });
          { const fr = fr$(); fr.style.width = '320px'; await hasta(() => W.innerWidth === 320, 3000, '320 px'); await espera(120); const P = bs[0].parentNode.getBoundingClientRect(), R = bs.map(b => b.getBoundingClientRect()); ok(R.every((r, i) => r.left >= P.left - 0.5 && r.right <= P.right + 0.5 && bs[i].scrollWidth <= bs[i].clientWidth) && R[2].bottom <= R[0].top, 'a 320 px se cortan o «Marcar cobrada» no va arriba'); fr.style.width = '375px'; await hasta(() => W.innerWidth === 375, 3000, '375 px'); }
          C.corte.demora = 250; bs[1].click(); await espera(60);
          igual([jqOps('mesa-movil-ops12'), jqOps('mesa-movil-ops4')], [['cobEfectivo'], []], 'su cola');
          C.corte.demora = 0; await hasta(async () => jqVia(await jqRec('jq10-a'))[1], 15000, 'no quedó en efectivo'); igual(jqVia(await jqRec('jq10-a')), ['2027-01-10', true, true], 'lo escrito');
          const t = await hasta(() => /cobrada en efectivo/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 8000, 'su aviso'); ok(/^Factura de .+ cobrada en efectivo\./.test(avisoCara()), 'el aviso: ' + avisoCara());
          t.click(); await hasta(async () => (await jqRec('jq10-a')).cobrada === '', 15000, '«Deshacer»'); igual(jqVia(await jqRec('jq10-a')), ['', false, false], 'tras «Deshacer»');
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); igual(jqOps('mesa-movil-ops12'), [], 'la cola no se vació');
        } finally { await C.fin(); }
      }, { w: 375, h: 667 });
    } finally { await cnFin(); }
  });

  prueba('JQ11', '«Efectivo» en la hoja «Cobros» con varias (D-735): en cada una, junto a «Marcar cobrada», que no se mueve de su sitio, en una línea a 375 px; dos marcadas seguidas quedan las dos; si el Mac la cobró por transferencia mientras, pregunta diciendo cada cosa, «Usar lo mío» la pasa a efectivo y «Deshacer» devuelve lo del Mac con su día', async () => {
    try {
      const { key } = await mvCmp();
      await M.cobros.cargar(['a', 'b', 'c'].map((k, i) => ({ id: 'jq11-' + k, cliente: CLIENTE, periodo: '2026-1' + i, importe: 605, base: 500, iva: 21, factura: 'JQ-11' + k, emitida: `2026-1${i}-01`, vence: `2026-1${i}-20`, cobrada: '' })));
      jqMens(); await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer(); await irMovil('#clientes', '#movil .mv-clo.tarde');
          let h = await jqHoja();
          for (const f of h.querySelectorAll('.mv-cbf')) {
            const l = [...f.querySelectorAll('.mv-cbl button')], r = l.map(b => b.getBoundingClientRect()); igual(l.map(mvTxt), ['Cambiar fecha', 'Marcar cobrada', 'Efectivo'], 'los de cada factura');
            ok(r.every(x => Math.abs(x.top - r[0].top) < 1 && x.height >= 44 && x.right <= f.getBoundingClientRect().right) && r[1].left - r[0].right >= 12 && r[2].left - r[1].right >= 12, 'no caben en una línea o van pegados: ' + r.map(x => Math.round(x.left) + '–' + Math.round(x.right)).join(' '));
          }
          { const fr = fr$(); fr.style.width = '320px'; await hasta(() => W.innerWidth === 320, 3000, '320 px'); await espera(120);
            for (const f of h.querySelectorAll('.mv-cbf')) { const F = f.getBoundingClientRect(), r = [...f.querySelectorAll('.mv-cbl button')].map(b => b.getBoundingClientRect()); ok(r.length === 3 && r.every(x => x.left >= F.left && x.right <= F.right && x.height >= 44) && r.every((x, i) => r.every((y, j) => i === j || x.right <= y.left || y.right <= x.left || x.bottom <= y.top + 1 || y.bottom <= x.top + 1)), 'a 320 px se cortan o se pisan: ' + r.map(x => Math.round(x.left) + '–' + Math.round(x.right)).join(' ')); }
            fr.style.width = '375px'; await hasta(() => W.innerWidth === 375, 3000, '375 px'); }
          igual([...h.querySelectorAll('.pie button')].map(mvTxt), ['Cerrar'], 'el pie con varias');
          C.corte.demora = 200; h.querySelector('[data-cb-e="jq11-a"]').click(); await espera(500);
          M.movil._C.cobros({ dataset: { c: CLIENTE } }); h = await hojaCara('[data-cb-a]', 'la hoja mientras se guarda'); ok(h.querySelector('[data-cb-e="jq11-b"]') && !h.querySelector('[data-cb-e="jq11-b"]').disabled, 'la otra, apagada'); { const x = h.querySelector('[data-cb-e="jq11-a"]'); ok(!x || x.disabled, 'la que se guarda se puede tocar otra vez'); }
          await espera(420); h.querySelector('[data-cb-e="jq11-b"]').click(); C.corte.demora = 0;
          await hasta(async () => jqVia(await jqRec('jq11-a'))[1] && jqVia(await jqRec('jq11-b'))[1], 15000, 'las dos seguidas'); igual([jqVia(await jqRec('jq11-a')), jqVia(await jqRec('jq11-b')), jqVia(await jqRec('jq11-c'))], [['2027-01-10', true, true], ['2027-01-10', true, true], ['', false, false]], 'las tres');
          // el Mac la cobra por transferencia con la hoja abierta
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await espera(300); sinAviso(); h = await jqHoja('con la que queda');
          const rc = await jqRec('jq11-c'); C.sv.escribirMac('cobros', 'jq11-c', { ...rc, cobrada: '2027-01-08', at: new W.Date().toISOString() });
          h.querySelector('[data-cb-e="jq11-c"]').click(); const ch = await hojaCara('[data-r="mio"]', 'la pregunta');
          ok(/Lo tuyo\s*Cobrada el 10 ene · efectivo/.test(ch.innerText.replace(/\u00a0/g, ' ')) && /En la Mesa\s*Cobrada el 8 ene · transferencia/.test(ch.innerText.replace(/\u00a0/g, ' ')), 'no se distinguen: ' + ch.innerText);
          await espera(420); ch.querySelector('[data-r="mio"]').click(); await hasta(async () => jqVia(await jqRec('jq11-c'))[1], 15000, '«Usar lo mío»');
          const t = await hasta(() => /en efectivo/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 8000, 'su «Deshacer»'); t.click();
          await hasta(async () => !jqVia(await jqRec('jq11-c'))[1], 15000, '«Deshacer»'); igual(jqVia(await jqRec('jq11-c')), ['2027-01-08', false, false], '«Deshacer» no deja lo del Mac con su día');
        } finally { await C.fin(); }
      }, { w: 375, h: 812 });
    } finally { await cnFin(); }
  });

  prueba('JQ14', 'Al revés y con prisa (D-735): si el Mac la cobró en efectivo, «Marcar cobrada» del iPhone pregunta, «Usar lo mío» la pasa a transferencia y «Deshacer» devuelve el efectivo con su día; «Marcar cobrada» y «Efectivo» tocados seguidos en la misma factura la cobran una sola vez, sin nada en cola', async () => {
    try {
      const { key } = await mvCmp();
      await M.cobros.cargar(['a', 'b'].map((k, i) => ({ id: 'jq14-' + k, cliente: CLIENTE, periodo: '2026-1' + (i + 1), importe: 605, base: 500, iva: 21, factura: 'JQ-14' + k, emitida: `2026-1${i + 1}-01`, vence: `2026-1${i + 1}-20`, cobrada: '' })));
      jqMens(); await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer(); await irMovil('#clientes', '#movil .mv-clo.tarde');
          let h = await jqHoja(); const ra = await jqRec('jq14-a'); C.sv.escribirMac('cobros', 'jq14-a', { ...ra, cobrada: '2027-01-08', efectivo: true, at: new W.Date().toISOString() });
          h.querySelector('[data-cb="jq14-a"]').click(); const ch = await hojaCara('[data-r="mio"]', 'la pregunta'), tx = ch.innerText.replace(/\u00a0/g, ' ');
          ok(/Lo tuyo\s*Cobrada el 10 ene · transferencia/.test(tx) && /En la Mesa\s*Cobrada el 8 ene · efectivo/.test(tx), 'no se distinguen: ' + tx);
          await espera(420); sinAviso(); ch.querySelector('[data-r="mio"]').click(); await hasta(async () => (await jqRec('jq14-a')).cobrada === '2027-01-10', 15000, '«Usar lo mío»'); igual(jqVia(await jqRec('jq14-a')), ['2027-01-10', false, false], 'no pasa a transferencia');
          const t = await hasta(() => /cobrada/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 8000, 'su «Deshacer»'); t.click();
          await hasta(async () => jqVia(await jqRec('jq14-a'))[1], 15000, '«Deshacer»'); igual(jqVia(await jqRec('jq14-a')), ['2027-01-08', true, true], '«Deshacer» no devuelve el efectivo con su día');
          // dos toques seguidos en la misma: una sola vez
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await espera(300); sinAviso(); h = await jqHoja('con la que queda'); C.corte.demora = 250;
          h.querySelector('[data-cb="jq14-b"]').click(); h.querySelector('[data-cb-e="jq14-b"]').click(); await espera(900); C.corte.demora = 0; await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await espera(300);
          igual([jqVia(await jqRec('jq14-b')), jqOps('mesa-movil-ops12'), jqOps('mesa-movil-ops4'), M.movil._ST.opsN], [['2027-01-10', false, false], [], [], 0], 'dos toques seguidos: vale el primero y no queda nada en cola');
        } finally { await C.fin(); }
      });
    } finally { try { W.localStorage.removeItem('mesa-movil-ops12'); } catch (e) { /* */ } await cnFin(); }
  });

  prueba('JQ12', 'Un cobro en efectivo sin red (D-735): espera en «sin subir» en su cola y dice lo que es; «Marcar cobrada» de la misma lo sustituye (nunca dos a la vez) y al revés; «Deshacer» sin red también espera; al volver la red se aplica, y en Hoy la factura sale mientras se guarda', async () => {
    try {
      const { key } = await mvCmp();
      await M.cobros.cargar(['a', 'b'].map((k, i) => ({ id: 'jq12-' + k, cliente: CLIENTE, periodo: '2026-1' + (i + 1), importe: 605, base: 500, iva: 21, factura: 'JQ-12' + k, emitida: `2026-1${i + 1}-01`, vence: `2026-1${i + 1}-20`, cobrada: '' })));
      jqMens(); await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer(); await irMovil('#clientes', '#movil .mv-clo.tarde');
          const toca = async (sel, k) => { const h = await jqHoja(); sinAviso(); h.querySelector(sel).click(); await hasta(() => /sin subir/.test(avisoCara()), 15000, k); await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); };
          C.corte.red = false;
          await toca('[data-cb-e="jq12-a"]', 'en efectivo sin red'); igual([jqOps('mesa-movil-ops12'), jqOps('mesa-movil-ops4'), M.movil._ST.opsN], [['cobEfectivo'], [], 1], 'espera en su cola y cuenta en «sin subir»');
          await toca('[data-cb="jq12-a"]', 'por transferencia sin red'); igual([jqOps('mesa-movil-ops12'), jqOps('mesa-movil-ops4')], [[], ['cobCobrada']], '«Marcar cobrada» no la sustituye');
          await toca('[data-cb-e="jq12-a"]', 'otra vez en efectivo'); igual([jqOps('mesa-movil-ops12'), jqOps('mesa-movil-ops4')], [['cobEfectivo'], []], '«Efectivo» no la sustituye');
          C.corte.red = true; await irMovil('#tareas', '#movil [data-a="sinsubir"]'); clicCara('#movil [data-a="sinsubir"]'); let h = await hojaCara('[data-sub]', '«Sin subir»'); ok(/Cobrada el 10 ene · efectivo/.test(h.innerText.replace(/\u00a0/g, ' ')), 'lo que espera no dice «efectivo»: ' + h.innerText);
          await espera(420); h.querySelector('[data-sub]').click(); await hasta(async () => jqVia(await jqRec('jq12-a'))[1], 15000, 'al volver la red'); await hasta(() => !M.movil._ST.guardando, 15000, 'guardando');
          // «Deshacer» sin red: espera; no lo da por hecho
          h = await jqHoja(); sinAviso(); (h.querySelector('[data-cb-e="jq12-b"]')).click(); const t = await hasta(() => /en efectivo/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 15000, 'su «Deshacer»'); await hasta(() => !M.movil._ST.guardando, 15000, 'guardando');
          C.corte.red = false; t.click(); await hasta(() => /sin subir/.test(avisoCara()), 15000, '«Deshacer» sin red'); igual([jqOps('mesa-movil-ops12'), jqVia(await jqRec('jq12-b'))], [['cobEfectivo'], ['2027-01-10', true, true]], '«Deshacer» sin red');
          C.corte.red = true; await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await hasta(() => W.document.querySelector('#movil [data-a="sinsubir"]'), 6000, '«sin subir»'); clicCara('#movil [data-a="sinsubir"]'); h = await hojaCara('[data-sub]', '«Sin subir» otra vez'); ok(/Sin cobrar/.test(h.innerText), 'lo que deshace: ' + h.innerText); await espera(420); h.querySelector('[data-sub]').click();
          await hasta(async () => (await jqRec('jq12-b')).cobrada === '', 15000, '«Deshacer» al volver la red'); igual(jqVia(await jqRec('jq12-b')), ['', false, false], 'los dos campos');
          // en Hoy, mientras se guarda, ya no está
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await espera(300); await irMovil('#hoy', '#movil .mv-dzw[data-dz="cob:jq12-b"]');
          h = await jqHoja(); C.corte.demora = 400; h.querySelector('[data-cb-e="jq12-b"], [data-cb-e]').click(); await espera(300); ok(!W.document.querySelector('#movil .mv-dzw[data-dz="cob:jq12-b"]'), 'mientras se guarda sigue en Hoy');
          C.corte.demora = 0; await hasta(async () => jqVia(await jqRec('jq12-b'))[1], 15000, 'la de Hoy');
        } finally { await C.fin(); }
      });
    } finally { try { W.localStorage.removeItem('mesa-movil-ops12'); } catch (e) { /* */ } await cnFin(); }
  });

  prueba('JQ13', 'La ventana que solo mira y el efectivo (D-542, D-733): «Efectivo» y el desplegable de las fechas cuentan como cambiar: no escriben nada y sale el aviso', async () => {
    await jcBase();
    try {
      await jqCargar(jqCob('jq13-a'), jqCob('jq13-b', { periodo: '2026-11', emitida: '2026-11-01', vence: '2026-11-20', cobrada: '2026-11-10' }));
      await jqFila('jq13-a'); jqB('jq13-b', 'fechas').click(); await hasta(() => jqDet('jq13-b', 'via'), 2000, 'sus fechas');
      const SM = await hasta(() => vaSM(), 4000, 'solomira.js'), via = jqDet('jq13-b', 'via'), boton = via.nextElementSibling && via.nextElementSibling.matches('button') ? via.nextElementSibling : via;
      igual([jqB('jq13-a', 'efectivo'), jqB('jq13-a', 'cobrada'), via, jqB('jq13-a', 'fechas')].map(x => SM.clasificar(x)), ['cambiar', 'cambiar', 'campo', 'ver'], 'su clase');   // un desplegable es un campo, y mirando se frena como lo que cambia
      vaOn(); vaSinAviso();
      const n = await vaEscrituras(async () => { vaClic(jqB('jq13-a', 'efectivo')); await espera(80); ok(vaAviso(), '«Efectivo» sin el aviso'); vaSinAviso(); vaClic(boton); await espera(120); });
      igual([n.idb, n.fuera, n.diario, jqVia(await jqRec('jq13-a')), qa('.mx-list,.mx-pop').filter(vaVisible).length], [[], [], 0, ['', false, false], 0], 'mirando, escribe o abre su lista');
    } finally { vaOff(); vaSinAviso(); await jcFin(); }
  });
  // ---- /Mesa y Finanzas · lote M2 ----

  // ---- Mesa y Finanzas · lote M3 ---- el estilo C: pesos, titulares, latón y oscuro (D-740 en adelante; JR1 a JR8)
  const jrCs = (e, p) => (e.ownerDocument.defaultView || W).getComputedStyle(e, p);
  const jrRgb = c => { const m = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?/.exec(c); if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : +m[4]]; const n = (String(c).match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); return [n[0], n[1], n[2], n[3] == null ? 1 : n[3]]; };
  const jrRazon = (a, b) => { const x = lumi(jrRgb(a).slice(0, 3)), y = lumi(jrRgb(b).slice(0, 3)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const jrFondo = e => { for (let x = e; x; x = x.parentElement) { const f = jrCs(x).backgroundColor; if (jrRgb(f)[3] > 0.9) return f; } return 'rgb(255,255,255)'; };
  const jrTok = (raiz, k) => { const i = raiz.ownerDocument.createElement('i'); i.style.color = `var(${k})`; raiz.append(i); const c = jrCs(i).color; i.remove(); return c; };
  const jrEm = e => { const c = jrCs(e); return Math.round(parseFloat(c.letterSpacing || 0) / parseFloat(c.fontSize) * 1000) / 1000 || 0; };
  // the visible texts of `raiz` painted in terracotta or gray (the new tone or the one kept) under 4.5:1
  const jrBajos = (raiz, zona = raiz) => { const T = ['--acc-ink', '--acc-ink-p', '--mute', '--mute-p'].map(k => jrTok(raiz, k)), l = []; let n = 0;
    for (const e of zona.querySelectorAll('*')) { if (e.closest('svg,canvas,:disabled,[aria-disabled="true"]') || ![...e.childNodes].some(x => x.nodeType === 3 && x.nodeValue.trim())) continue;
      const c = jrCs(e), b = e.getBoundingClientRect(); if (!b.width || !b.height || c.visibility === 'hidden' || +c.opacity < 1 || !T.includes(c.color)) continue;
      n++; const r = jrRazon(c.color, jrFondo(e)); if (r < 4.5) l.push([e.className || e.tagName, e.textContent.trim().slice(0, 24), r.toFixed(2)]); }
    return { n, l }; };
  const jrTema = async (t, fn) => { const r = W.document.documentElement, antes = r.dataset.theme; r.dataset.theme = t; try { await espera(60); return await fn(); } finally { if (antes == null) delete r.dataset.theme; else r.dataset.theme = antes; } };

  prueba('JR1', 'El estilo C, sus piezas (D-740, D-743): el latón de las cifras (#85592A y #B8813F), el 700 de lo elegido con su archivo (Schibsted Bold) y, en oscuro, el gris #9A8F84, la tinta segunda #C4B8AC y la terracota #D07152; el Mac no pide ningún 500', async () => {
    await tablero([pub(1)]); const m = q('#mesa'), tok = k => jrCs(m).getPropertyValue(k).trim().toUpperCase();
    igual(['--dato', '--w-on', '--acc-ink', '--acc-ink-p', '--mute', '--mute-p'].map(tok), ['#85592A', '700', '#A0472F', '#A0472F', '#6E635A', '#6E635A'], 'en claro');
    await jrTema('dark', () => igual(['--dato', '--w-on', '--ink-2', '--mute', '--acc-ink', '--acc2', '--focus', '--acc-ink-p', '--mute-p'].map(tok), ['#B8813F', '700', '#C4B8AC', '#9A8F84', '#D07152', '#D07152', '#D07152', '#D9805F', '#A89C8F'], 'en oscuro'));
    const caras = [], quinientos = [];
    for (const h of D.styleSheets) { let rs; try { rs = h.cssRules; } catch (e) { continue; }
      const ir = l => { for (const r of l) { if (r instanceof W.CSSFontFaceRule) { if (/Mesa Grotesk/.test(r.style.getPropertyValue('font-family'))) caras.push([r.style.getPropertyValue('font-weight'), (/Schibsted\w+-(\w+)/.exec(r.style.getPropertyValue('src')) || [])[1]]); } else if (r.cssRules && !r.selectorText) ir(r.cssRules); else if (r.style && r.style.fontWeight === '500' && /#mesa(?!-)/.test(r.selectorText)) quinientos.push(r.selectorText); } }; ir(rs); }
    for (const c of [['400', 'Regular'], ['600', 'SemiBold'], ['700', 'Bold'], ['800', 'ExtraBold']]) ok(caras.some(x => json(x) === json(c)), 'sin su letra: ' + json(c) + ' en ' + json(caras));
    igual(quinientos, [], 'un 500, que en el Mac no existe y se pinta en 400');
  });

  prueba('JR2', 'El Mac, por piezas (D-740, D-741): los titulares y las cabeceras en 800 con −0,02 a −0,03 em, el texto y los enlaces en 400, las cifras de las filas en 600, lo elegido en 700, y los botones, los rótulos de las fotos y las sesiones siguen en 600', async () => {
    await tablero([pub(1)]); const caja = D.createElement('div'); caja.style.cssText = 'position:fixed;left:-3000px;top:0;width:900px'; q('#mesa').append(caja);
    try {
      caja.innerHTML = `<div class="tabs"><button class="tab">Uno</button><button class="tab on">Dos</button></div><div class="seg"><button>Uno</button><button class="on">Dos</button></div>
        <div class="card"><h3>Título</h3><button class="lnk">Enlace</button></div><div class="trayhead"><b>Bandeja</b></div><h3 class="pp-gt">Hoy</h3><button class="btn">Botón</button><button class="btn2">Botón</button><div class="lab"><b>Foto 1.1</b></div>
        <div class="dl-ch"><label><input type="checkbox" checked><span>Con textos</span></label></div><div class="pp-tk ses"><span class="pp-tt">Sesión</span></div><button class="co-mas">Cobro</button><button class="dv-b">Sesión</button>
        <ul class="vlist"><li><button class="vnom"><b>Foto 1.1</b></button></li></ul><div class="dl-ph"><b>Foto 1.1</b></div><button class="mpill">Dic</button><div class="ifp-pg"><span class="ifp-i ifp-hoy">650 €</span></div><button class="cvenc rojo">1</button>
        <ul class="rv"><li><b>Reel 1.2</b></li></ul>`;
      const w = s => { const e = caja.querySelector(s); return e ? jrCs(e).fontWeight : 'falta ' + s; };
      igual(['.tab:not(.on)', '.seg button:not(.on)', '.lnk', '.co-mas', '.dv-b', '.vnom b', '.dl-ph b'].map(w), Array(7).fill('400'), 'el texto y los enlaces');
      igual(['.tab.on', '.seg .on', '.dl-ch input:checked + span'].map(w), ['700', '700', '700'], 'lo elegido'); igual(['.ifp-hoy', '.cvenc'].map(w), ['600', '600'], 'las cifras de una fila');
      igual(['.btn', '.btn2', '.lab b', '.pp-tk.ses .pp-tt', '.mpill'].map(w), Array(5).fill('600'), 'lo que se queda en 600');
      for (const s of ['.card h3', '.trayhead b', '.pp-gt', '.rv > li > b']) { const e = caja.querySelector(s); igual(jrCs(e).fontWeight, '800', s); const em = jrEm(e); ok(em <= -0.0195 && em >= -0.0305, `${s}: ${em} em, fuera de −0,02 a −0,03`); }
    } finally { caja.remove(); }
  });

  prueba('JR3', 'La barra del mes con el elegido en 700 (D-740; corrige «Ene …»): los demás en 400, el de la píldora en 700, y ningún nombre se corta en ninguna de las dos tiras', async () => {
    await fgSeis();
    try {
      await espera(200); const t1 = fgHuecos(), t2 = qa('.bar .mescab .mescab-tira2 > .mescab-mes:not(.sin)');
      ok(t1.some(h => /27/.test(h.textContent)), 'sin un mes de otro año, que es el que se cortaba: ' + json(t1.map(h => h.textContent)));
      igual([...new Set(t1.map(h => jrCs(h).fontWeight))], ['400'], 'los meses de la barra'); igual([...new Set(t2.map(h => jrCs(h).fontWeight))], ['700'], 'el elegido');
      for (const h of [...t1, ...t2]) { const g = D.createRange(); g.selectNodeContents(h); const c = jrCs(h), hay = h.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), pide = g.getBoundingClientRect().width; ok(pide <= hay + 0.01, `«${h.textContent}» se corta: pide ${pide.toFixed(1)} y hay ${hay}`); }
    } finally { await limpiar(); }
  });

  prueba('JR4', 'Las cifras grandes en latón (D-740; D-131 al día): las de la página personal y las de «Cómo fue», en 800 y #85592A con −0,04 em, y #B8813F en oscuro; la que avisa conserva su rojo, y ninguna mide menos de 20 px', async () => {
    await epListo(); await tablero([pub(1), pub(2), pub(3), pub(9)]); relojEn('2026-11-04T10:00:00+01:00');
    try {
      await M.personal.abrir(); await M.personal.render();
      const l = await hasta(() => { const x = qa('.pp-cifra:not(:disabled) > b'); return x.length > 1 ? x : null; }, 3000, 'las cifras');
      for (const [t, dato] of [['light', 'rgb(133, 89, 42)'], ['dark', 'rgb(184, 129, 63)']]) await jrTema(t, () => {
        const red = jrTok(q('#mesa'), '--red'), c = l.map(e => jrCs(e).color);
        igual([...new Set(l.map(e => jrCs(e).fontWeight + '/' + jrEm(e)))], ['800/-0.04'], t + ': su peso y su espaciado'); ok(l.every(e => parseFloat(jrCs(e).fontSize) >= 20), 'una cifra en latón de menos de 20 px');
        ok(c.includes(red) && c.includes(dato) && c.every(x => x === red || x === dato), t + ': ni latón ni rojo: ' + json(c));
        for (const e of l) ok(jrRazon(jrCs(e).color, jrFondo(e)) >= 3, t + ': la cifra no llega a 3:1'); });
      const c = D.createElement('div'); c.innerHTML = '<div class="if-f"><b>18,3 mil</b></div>'; q('#mesa').append(c);   // one of «Cómo fue», on its own
      try { await jrTema('light', () => { const e = c.querySelector('b'); igual([jrCs(e).fontWeight, jrEm(e), jrCs(e).color, parseFloat(jrCs(e).fontSize) >= 20], ['800', -0.04, 'rgb(133, 89, 42)', true], 'una cifra de «Cómo fue»'); }); } finally { c.remove(); }
    } finally { relojVuelve(); await sinTareas(); paginaCerrada(); }
  });

  prueba('JR5', 'El oscuro del Mac (D-743): la terracota y el gris del texto pequeño llegan a 4,5:1 en una publicación, «Editar cliente» (Datos, Cobros y Estilo), el menú del logo y la página personal; en las ventanas, la terracota conserva su tono de antes', async () => {
    await epListo(); await tablero([pub(1)]);
    try {
      await jrTema('dark', async () => {
        const mesa = q('#mesa'); igual(jrCs(mesa).getPropertyValue('--acc-ink').trim().toUpperCase(), '#D07152', 'la terracota de la página'); let n = 0;
        const mira = (que, z) => { const r = jrBajos(mesa, z || mesa); n += r.n; igual(r.l, [], que + ': por debajo de 4,5:1'); };
        mira('el tablero'); M._in.openDetail('r1'); await espera(200); mira('una publicación', q('.detail')); M._in.closeDetail();
        for (const p of ['datos', 'cobros', 'estilo']) { await CB().dlgCliente(CLIENTE, p); await hasta(() => q('.detail:not([hidden]) .card'), 3000, p); await espera(150);
          igual(jrCs(q('.detail .card')).getPropertyValue('--acc-ink').trim().toUpperCase(), '#D9805F', 'la terracota sobre una ventana'); mira('Editar cliente, ' + p, q('.detail')); M._in.closeDetail(); }
        const m = mcAbrir(); ok(m, 'sin el menú del logo'); mira('el menú del logo', m); M._in.menuCerrar();
        await M.personal.tarea({ txt: 'Tarea JR5', fecha: '2020-01-02', cliente: CLIENTE }); await M.personal.abrir(); await espera(150); mira('la página personal', q('.pp') || mesa);
        ok(n > 20, 'no miró casi nada: ' + n);
      });
    } finally { M._in.closeDetail(); await sinTareas(); paginaCerrada(); }
  });

  prueba('JR6', 'El iPhone, el estilo C (D-740, D-742, D-743): el titular de la barra y los de sección en 800, los nombres y los enlaces en 400, lo elegido en 700 (la pestaña, «Lista», el filtro, que no se ensancha al elegirlo, y la apariencia), las cifras de «Hoy» en tinta (D-798), y en oscuro nada de terracota ni de gris por debajo de 4,5:1', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key), d = W.document, uno = s => d.querySelector('#movil ' + s), w = s => { const e = uno(s); return e ? jrCs(e).fontWeight : 'falta ' + s; };
      try {
        await irMovil('#hoy', '#movil .cifras'); const tinta = jrTok(d.getElementById('movil'), '--ink'), red = jrTok(d.getElementById('movil'), '--red');
        for (const e of d.querySelectorAll('#movil .cifra:not(.on):not(:disabled) .v')) { const c = jrCs(e); igual([c.fontWeight, jrEm(e)], ['800', -0.04], 'una cifra de «Hoy»'); igual(c.color, e.closest('.cifra').classList.contains('roja') ? red : tinta, 'su color'); }
        await hasta(() => uno('.sec-h h2'), 3000, 'una sección de «Hoy»');   // se pinta un momento después que las cifras
        igual([w('.tab.on'), w('.tab:not(.on)'), w('.sec-h h2')], ['700', '400', '800'], 'las pestañas y una sección');
        await jrTema('dark', () => igual(jrBajos(d.getElementById('movil')).l, [], '«Hoy» en oscuro'));
        await irMovil(`#mes/${key}/lista`, '#movil .mesnav'); await hasta(() => uno('.fila .t1'), 4000, 'una fila');
        igual([w('.top-t'), jrEm(uno('.top-t')), w('.fila .t1'), w('.seg button.on'), w('.seg button:not(.on)'), w('header .back')], ['800', -0.02, '400', '700', '400', '400'], 'el mes');
        await jrTema('dark', () => igual(jrBajos(d.getElementById('movil')).l, [], 'el mes en oscuro'));
        const f = d.createElement('div'); f.className = 'mv-cxch'; f.innerHTML = '<button class="chip solo">Todos</button><button class="chip"><i class="av">H</i>Hotel del Puerto</button>'; uno('.main').append(f);
        for (const c of f.children) { const a = c.getBoundingClientRect().width; c.classList.add('on'); igual(jrCs(c).fontWeight, '700', 'el filtro elegido'); cerca(c.getBoundingClientRect().width, a, 1, 'el filtro se ensancha al elegirlo'); } f.remove();
        await irMensuales('#movil .cli'); await jrTema('dark', () => { const r = jrBajos(d.getElementById('movil')); igual(r.l, [], '«Clientes» en oscuro'); igual(jrTok(uno('.cli'), '--acc-ink'), 'rgb(217, 128, 95)', 'la terracota de una tarjeta, la de antes'); igual(jrTok(d.getElementById('movil'), '--acc-ink'), 'rgb(208, 113, 82)', 'la de la página'); });
        await irMovil('#ajustes', '#movil .campo'); [...d.querySelectorAll('#movil .campo')].find(x => /Apariencia/.test(x.textContent)).click();
        const on = await hasta(() => d.querySelector('#movil .hoja .estado-op.on'), 3000, 'la hoja «Apariencia»'); igual([jrCs(on).fontWeight, jrCs(on.querySelector('.mv-tt')).fontWeight, jrCs(d.querySelector('#movil .hoja .estado-op:not(.on)')).fontWeight, w('.hoja .btn')], ['700', '700', '400', '600'], 'lo elegido en una hoja, y su botón');
      } finally { await C.fin(); }
    });
  });

  prueba('JR7', 'La entrada con el estilo C (D-740): el titular en 800, las etiquetas, el dato y los enlaces en 400, «Entrar» en 600, y en oscuro los mismos tonos que la Mesa', async () => {
    const E = M.entrada; await tablero([pub(1)]);
    try {
      const c = E._test.pantalla('entrar', { correo: 'k@ejemplo.test' }), w = s => { const e = c.querySelector(s); return e ? jrCs(e).fontWeight : 'falta ' + s; };
      igual([w('h1'), w('label'), w('.lnk'), w('.btn')], ['800', '400', '400', '600'], 'sus pesos');
      await jrTema('dark', () => { const a = k => jrCs(c).getPropertyValue(k).trim().toUpperCase(), b = k => jrCs(q('#mesa')).getPropertyValue(k).trim().toUpperCase(); igual(['--ink', '--ink-2', '--mute', '--acc-ink'].map(a), ['--ink', '--ink-2', '--mute', '--acc-ink'].map(b), 'no son los tonos de la Mesa'); });
    } finally { E._test.quitar(); }
  });

  prueba('JR8', '«Vista cliente» con el estilo C (D-740, elegido por Kevin el 22/12): el título de «Tus pagos» en 800 y la pestaña elegida en 700, con la otra en 400', async () => {
    await jcBase(); const V = M._in.vc;
    try {
      await jqCargar(jqCob('jr8-a')); await vistaCliente(true); V.poner('pestana', { id: 'jr8p', titulo: 'Otra', orden: 10, html: () => '<p>Texto</p>' }); await espera(150);
      const t = k => q(`.side > .cal .vcp-tab:not(.kvt)[data-t="${k}"]`), w = () => ['cal', 'jr8p'].map(k => jrCs(t(k)).fontWeight); ok(t('cal') && t('jr8p'), 'sin sus pestañas');
      igual(w(), ['700', '400'], 'la elegida y la otra'); t('jr8p').click(); await espera(60); igual(w(), ['400', '700'], 'al cambiar'); t('cal').click(); await espera(60);
      const h = await hasta(() => qa('.main > .vc-lado h2, .main > .vc-lado h3').find(e => /^Tus pagos/.test(e.textContent.trim())), 3000, '«Tus pagos»'); igual(jrCs(h).fontWeight, '800', 'el título del bloque');
    } finally { V.quitar('pestana', 'jr8p'); await vistaCliente(false); await jcFin(); }
  });
  // ---- /Mesa y Finanzas · lote M3 ----

  // ---- Mesa y Finanzas · lote M4: el estilo C en la web de los clientes ---- (D-750 a D-752; JS1 a JS7)
  // sus hojas, leídas; los tonos de un tema puestos a mano (la web sigue al aparato, y el Mac se pone oscuro de noche)
  const jsHojas = async () => Promise.all(['portal.css', 'feed-mov.css'].map(async f => { const sh = new CSSStyleSheet(); sh.replaceSync(await (await fetch('../portal/' + f, { cache: 'no-store' })).text()); return sh; }));
  const jsTonos = sh => { const de = rs => Object.assign({}, ...[...rs].filter(r => r.selectorText === ':root').map(r => Object.fromEntries([...r.style].filter(k => k.startsWith('--')).map(k => [k, r.style.getPropertyValue(k).trim()]))));
    const claro = de(sh.cssRules), m = [...sh.cssRules].find(r => r instanceof CSSMediaRule && /prefers-color-scheme:\s*dark/.test(r.conditionText)); return { claro, oscuro: { ...claro, ...de(m.cssRules) } }; };
  const jsTema = async (d, t) => { const T = jsTonos((await jsHojas())[0])[t]; for (const k in T) if (!/^--sa-/.test(k)) d.documentElement.style.setProperty(k, T[k]); await espera(260); };
  const jsMas = (mes, n) => { let [y, m] = mes.split('-').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return `${y}-${String(m).padStart(2, '0')}`; };
  const JS_LARGO = 'Contenido completo con campañas, historias y sesiones en temporada alta';
  // un cliente con plan, un mes de otro año, un pago vencido de importe grande y su «Cómo fue»
  const jsTablas = (paquete = 'Personalizado') => {
    const T = fxPortal(), mes = fxDia(0).slice(0, 7), ant = jsMas(mes, -1), otro = `${+mes.slice(0, 4) + 1}-01`, p = T.publicaciones[0], de = (m, i) => ({ ...p, pid: 'js' + i, mes: m, fecha: m + '-15T10:00:00Z', estado: 'publicada' });
    T.publicaciones[0].estado = 'por_aprobar'; Object.assign(T.clientes[0], { paquete, incluye: ['8 fotos al mes', '4 reels'], no_incluye: ['Publicidad pagada'], condiciones: ['Dos rondas de cambios'], pago: 'mensual', pago_cent: 78650, plan_mes_cent: 65000, iva: 21, metricas: 'https://ejemplo.test/metricas' });
    T.publicaciones.push(de(ant, 2), de(otro, 3));
    T.pagos = [{ cliente_id: 'c1', id: 'co1', periodo: ant, concepto: null, importe_cent: 1234567, factura: '2026-1', emitida: ant + '-01', vence: ant + '-10', cobrada: null, hasta: null, pdf: null }];
    const v = (valor, anterior) => ({ valor, anterior });
    T.meses = [{ cliente_id: 'c1', mes, porque: { partes: [{ t: 'Objetivo', x: 'Preparar la temporada.' }] }, resumen: null }, { cliente_id: 'c1', mes: ant, porque: null, resumen: { cifras: { alcance: v(18292, 15914), interacciones: v(1171, 1061), guardados: v(201, 165), publicaciones: v(8, 9), seguidores: v(3184, 3092) }, posts: [{ nombre: 'Reel 1.1', tipo: 'Reel', fecha: ant + '-05', alcance: 3600 }, { nombre: 'Foto 1.2', tipo: 'Foto', fecha: ant + '-09', alcance: 1200 }], tipos: [{ tipo: 'Reel', alcance: 3600 }, { tipo: 'Foto', alcance: 1200 }], frase: 'Un buen mes.' } }];
    return T;
  };
  // lo que con esos datos no sale: la entrada, un esporádico, un cliente de solo contenido y lo legal
  const JS_SUELTO = `<div class="ent"><h1>Tu feed</h1><label>Tu correo</label><button class="btn p">Entrar</button><button class="lnk">Otro correo</button></div>
    <div class="card entw"><p class="h3">Diciembre</p><div class="ent-f"><span class="t"><b>Retratos</b></span><span class="ent-cam">En camino</span></div><a class="ent-l">Abrir</a></div>
    <div class="card"><div class="car-l"><div><div class="ph">Sin foto</div></div></div><span class="est cb">Pediste cambios</span><span class="chip entg">Entrega</span><ol class="ag"><li><span class="c entg">Entrega</span></li></ol><p class="pq"><b>Objetivo</b></p></div>
    <div class="card"><div class="es-ap"><h3>Planos</h3><div class="es-it"><b>La piscina</b></div></div><div class="es-com"><h3>Comentarios</h3></div><div class="es-nota"><div class="es-tx"><p class="li nu"><span class="mk">1.</span><span>Una <a>nota</a></span></p></div></div><span class="es-nav"><b>Enero</b></span></div>
    <div class="legalp"><h1>Privacidad</h1><h2>Quién</h2></div>`;
  // el mes de hoy, activo: el portal abre a veces por el más nuevo, y su «Cómo fue» es otro
  const jsMesHoy = async d => { const m = fxDia(0).slice(0, 7), b = await hasta(() => d.querySelector(`.fm-mes[data-mes="${m}"]`), 4000, 'el mes de hoy'); if (b.getAttribute('aria-current') !== 'true') b.click(); await hasta(() => b.getAttribute('aria-current') === 'true' && d.querySelectorAll('.cif b').length === 4, 4000, '«Cómo fue» con sus cuatro cifras'); };
  const jsSuelto = d => { const c = d.createElement('div'); c.id = 'js-suelto'; c.innerHTML = JS_SUELTO; d.querySelector('.pv').append(c); return c; };
  const jsPeso = (d, s) => { const e = d.querySelector(s); return e ? jrCs(e).fontWeight : 'falta ' + s; };
  const jsApretado = (d, l) => { for (const s of l) { const e = d.querySelector(s); ok(e, 'falta ' + s); const em = jrEm(e); igual(jrCs(e).fontWeight, '800', s); ok(em <= -0.0195 && em >= -0.0305, `${s}: ${em} em, fuera de −0,02 a −0,03`); } };

  prueba('JS1', 'La web de los clientes con las piezas del estilo C (D-750, D-751): los 23 tonos que comparte con la Mesa, uno a uno, en claro y en oscuro; sus cuatro letras, cada una con su archivo y la Bold igual que la de la Mesa; y ningún peso que no tenga letra', async () => {
    await tablero([pub(1)]); const [sh, fm] = await jsHojas(), T = jsTonos(sh), m = q('#mesa'), may = x => String(x || '').toUpperCase();
    const TK = ['--ink', '--ink-2', '--mute', '--faint', '--bg', '--bg-2', '--bg-3', '--panel', '--panel-2', '--line', '--line-strong', '--acc', '--acc-ink', '--acc-soft', '--focus', '--ok', '--red', '--chg', '--on-ink', '--dato', '--w-on', '--acc-ink-p', '--mute-p'];
    for (const [t, tm] of [['claro', 'light'], ['oscuro', 'dark']]) await jrTema(tm, () => { for (const k of TK) igual(may(T[t][k]), may(jrCs(m).getPropertyValue(k).trim()), `${t}: ${k}`); });
    const caras = [...sh.cssRules].filter(r => r instanceof CSSFontFaceRule).map(r => [r.style.getPropertyValue('font-weight'), /fuentes\/([\w-]+\.woff2)/.exec(r.style.getPropertyValue('src'))[1]]);
    igual(caras, [['400', 'SchibstedGrotesk-Regular.woff2'], ['600', 'SchibstedGrotesk-SemiBold.woff2'], ['700', 'SchibstedGrotesk-Bold.woff2'], ['800', 'SchibstedGrotesk-ExtraBold.woff2']], 'sus letras');
    const bytes = async u => { const r = await fetch(u, { cache: 'no-store' }); ok(r.ok, 'no está ' + u); return [...new Uint8Array(await r.arrayBuffer())].join(); };
    ok(await bytes('../portal/fuentes/SchibstedGrotesk-Bold.woff2') === await bytes('../mesa/kits/fonts/SchibstedGrotesk-Bold.woff2'), 'la Bold no es la de la Mesa');
    const pesos = new Set(), ir = rs => { for (const r of rs) { if (r.style && !(r instanceof CSSFontFaceRule)) { const w = r.style.getPropertyValue('font-weight'); if (w) pesos.add(w); } if (r.cssRules) ir(r.cssRules); } }; ir(sh.cssRules); ir(fm.cssRules);
    igual([...pesos].filter(w => !['400', '600', '800', 'inherit', 'var(--w-on)'].includes(w)), [], 'un peso suelto (el 700, solo con --w-on)');
  });

  prueba('JS2', 'La web de los clientes por piezas (D-750): titulares y cabeceras en 800 con −0,02 a −0,03 em; texto, enlaces y estados en 400; lo elegido en 700; los botones con fondo y los rótulos de una foto siguen en 600', async () => {
    await portalFalso({ w: 1440, h: 1000, tablas: jsTablas() }, async (V, d) => {
      await jsMesHoy(d); jsSuelto(d); const w = l => l.map(s => jsPeso(d, s));
      jsApretado(d, ['[data-p="pagos"] .ti h2', '[data-p="comofue"] .ti h2', '.cal-h', '.aviso b', '.h3', '.ent h1', '.entw .h3', '.es-ap h3', '.es-com h3', '.es-nav b', '.legalp h1', '.legalp h2']);
      igual(w(['.tab.on', '.pv-cli.on']), ['700', '700'], 'lo elegido');
      const t = ['.tab:not(.on)', '.cal .dn', '.dia:not(.hoy) .n', '.fac b', '.pend-pago em', '.tp-qi', '.barras .lb', '.est', '.ent label', '.ent .lnk', '.ent-f .t b', '.ent-cam', '.pq b', '.es-it b']; igual(w(t), t.map(() => '400'), 'el texto, los enlaces y los estados: ' + json(t));
      const b = ['.aviso .btn', '.mes-et', '.ent .btn', '.ent-l', '.zernio', '.es-tx .mk']; igual(w(b), b.map(() => '600'), 'lo que se queda en 600: ' + json(b));
      d.querySelector('.tp-qi').click(); await hasta(() => d.querySelector('.dlg.plan'), 2000, 'la ficha del plan'); jsApretado(d, ['.dlg.plan h2', '.dlg.plan .plan-g h3']); igual(jsPeso(d, '.dlg.plan .plan-l li'), '400', 'lo que incluye'); d.querySelector('.plan-x').click();
      d.querySelector('.aviso .btn').click(); await hasta(() => d.querySelector('.hoja .dl-h h2'), 4000, 'una publicación');
      jsApretado(d, ['.hoja .dl-h h2', '.hoja .hilo h3']); igual(w(['.hoja .est', '.hoja .ig-h', '.hoja .cap b', '.hoja .acc .btn']), ['400', '600', '600', '600'], 'la publicación');
    });
  });

  prueba('JS3', 'La cabecera de meses de la web con el elegido en 700 (D-750; D-343 al día): los demás en 400, y a 1440, 390, 375 y 320 px ningún nombre se corta en ninguna de las dos tiras, tampoco el de otro año, y sobran 4 px por si la letra llega después de medirlos', async () => {
    for (const [w, h] of [[1440, 1000], [390, 844], [375, 667], [320, 568]]) await portalFalso({ w, h, tablas: jsTablas() }, async (V, d) => {
      const t1 = [...d.querySelectorAll('.fm-tira:not(.fm-tira2) > .fm-mes')], t2 = [...d.querySelectorAll('.fm-tira2 > .fm-mes')]; ok(t1.length === 3 && t2.length === 3, `a ${w}: meses ${t1.length} y ${t2.length}`);
      const o = t2.filter(e => /\d\d$/.test(e.textContent)); ok(o.length, `a ${w}: sin un mes de otro año, que es el largo: ` + json(t2.map(e => e.textContent)));
      igual([[...new Set(t1.map(e => jrCs(e).fontWeight))], [...new Set(t2.map(e => jrCs(e).fontWeight))]], [['400'], ['700']], `a ${w}: los pesos`);
      await d.fonts.load('700 13px "Mesa Grotesk"'); await espera(60);
      for (const e of [...t1, ...t2]) { const g = d.createRange(); g.selectNodeContents(e); const c = jrCs(e), hay = e.getBoundingClientRect().width - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), pide = g.getBoundingClientRect().width; ok(pide <= hay - 4, `a ${w}, «${e.textContent}» va justo o se corta: pide ${pide.toFixed(1)} y hay ${hay.toFixed(1)}`); }   // 4 px de sobra: su hueco se mide antes de llegar la letra
    });
  });

  prueba('JS4', 'Las cifras de «Cómo fue» en la web, en latón (D-750): 800, −0,04 em y 20 px o más, #85592A en claro y #B8813F en oscuro, a 4,5:1 o más; lo pendiente de pago sigue en tinta y lo vencido, en rojo', async () => {
    await portalFalso({ w: 375, h: 667, tablas: jsTablas() }, async (V, d) => {
      await jsMesHoy(d);
      for (const [t, dato] of [['claro', 'rgb(133, 89, 42)'], ['oscuro', 'rgb(184, 129, 63)']]) { await jsTema(d, t);
        for (const e of d.querySelectorAll('.cif b')) { const c = jrCs(e); igual([c.fontWeight, jrEm(e), c.color, parseFloat(c.fontSize) >= 20], ['800', -0.04, dato, true], t + ': una cifra'); ok(jrRazon(c.color, jrFondo(e)) >= 4.5, t + ': no llega a 4,5:1'); }
        const r = d.documentElement; igual([jrCs(d.querySelector('.pend-pago b')).color, jrCs(d.querySelector('.pend-pago em')).color], [jrTok(r, '--ink'), jrTok(r, '--red')], t + ': lo pendiente y lo vencido'); }
    });
  });

  prueba('JS5', 'La web en oscuro (D-751): la terracota y el gris del texto pequeño llegan a 4,5:1 en la página, en «Tu plan», en una publicación, en la entrada y en las piezas de un esporádico y de un cliente de solo contenido', async () => {
    await portalFalso({ w: 1440, h: 1000, tablas: jsTablas('Plan Marea') }, async (V, d) => {
      await jsMesHoy(d); const s = jsSuelto(d); await jsTema(d, 'oscuro'); const r = d.documentElement; let n = 0; const mira = (que, z) => { const x = jrBajos(r, z); n += x.n; igual(x.l, [], que + ': por debajo de 4,5:1'); };
      igual([jrTok(r, '--acc-ink'), jrTok(r, '--mute')], ['rgb(208, 113, 82)', 'rgb(154, 143, 132)'], 'los tonos de la página');
      mira('la página', d.querySelector('.pv .cols')); mira('las piezas sueltas', s); for (const x of ['.est.cb', '.chip.entg', '.ag .c.entg', '.ent-l', '.es-nota .mk', '.es-nota a', '.zernio']) igual(jrCs(d.querySelector(x)).color, 'rgb(217, 128, 95)', x + ', sobre un fondo de color, conserva la de antes'); igual(jrCs(d.querySelector('.car-l .ph')).color, 'rgb(168, 156, 143)', 'el hueco de una foto conserva el gris de antes');
      ok(jrRazon(jrCs(s.querySelector('.ent .btn')).color, jrCs(s.querySelector('.ent .btn')).backgroundColor) >= 4.5, '«Entrar» no llega a 4,5:1');
      d.querySelector('.tp-qi').click(); await hasta(() => d.querySelector('.dlg.plan'), 2000, 'la ficha del plan'); mira('«Tu plan»', d.querySelector('.dlg.plan')); d.querySelector('.plan-x').click();
      d.querySelector('.aviso .btn').click(); await hasta(() => d.querySelector('.hoja .hilo h3'), 4000, 'una publicación'); mira('una publicación', d.querySelector('.hoja')); ok(n > 20, 'no miró casi nada: ' + n);
    });
  });

  prueba('JS6', '«Tu plan» con un nombre muy largo no ensancha la página (D-752): a 375, 390 y 320 px cada bloque mide lo que la pantalla deja, el nombre se corta con «…», «Qué incluye» queda dentro y un importe grande cabe sin pisar su estado, que a menos de 375 px va debajo', async () => {
    for (const w of [375, 390, 320]) await portalFalso({ w, h: 700, tablas: jsTablas(JS_LARGO) }, async (V, d) => {
      const tn = await hasta(() => d.querySelector('.tplan .tp-n'), 4000, '«Tu plan»'), cols = d.querySelector('.pv .cols').getBoundingClientRect(); ok(cols.right <= w + 0.5, `a ${w}: las columnas llegan a ${Math.round(cols.right)}`);
      const caben = que => { for (const c of d.querySelectorAll('.cols .card')) { const r = c.getBoundingClientRect(); if (r.width) ok(r.right <= w - 15.5, `a ${w}, ${que}: el bloque «${(c.querySelector('h2') || c).textContent.slice(0, 20)}» llega a ${Math.round(r.right)}`); } };
      caben('un cliente de feed'); const C = d.querySelector('.pv .cols'); C.classList.add('cont', 'esp'); caben('un esporádico'); C.classList.remove('cont', 'esp');
      ok(tn.scrollWidth > tn.clientWidth && tn.clientWidth > 30, `a ${w}: el nombre no se corta con «…»: ${tn.clientWidth} de ${tn.scrollWidth}`); ok(d.documentElement.scrollWidth <= w, `a ${w}: la página se desliza de lado`);
      const caja = d.querySelector('[data-p="pagos"]').getBoundingClientRect(); for (const s of ['.tp-qi', '.pend-pago b', '.fac b']) { const e = d.querySelector(s), g = d.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), p = d.querySelector('.fac .est').getBoundingClientRect(), junto = s === '.fac b' && p.top < r.bottom, tope = junto ? p.left - 4 : caja.right - 8; if (s === '.fac b') igual(junto, w >= 375, `a ${w}: el estado de un pago, al lado desde 375 px y debajo si no`); ok(r.width && r.right <= tope, `a ${w}: ${s} se sale (${Math.round(r.right)} de ${Math.round(tope)})`); }
    });
  });

  prueba('JS7', 'La web dice con el mismo peso y el mismo espaciado lo que «Vista cliente» (D-750): diecisiete piezas, la de la Mesa y la del portal, y del mismo color las que no son pestañas, en claro y en oscuro', async () => {
    await tablero([pub(1)]);
    const PARES = [['la pestaña elegida', '<button class="vcp-tab on">A</button>', 'button', '<div class="tabs"><button class="tab on">A</button></div>', '.tab'], ['la otra', '<button class="vcp-tab">A</button>', 'button', '<div class="tabs"><button class="tab">A</button></div>', '.tab'], ['el cliente elegido', '<div class="tabs"><button class="tab on">A</button></div>', '.tab', '<button class="pv-cli on">A</button>', 'button'], ['los días de la semana', '<div class="cdow">L</div>', '.cdow', '<div class="cal"><div class="dn">L</div></div>', '.dn'],
      ['el importe de un pago', '<ul class="co-vl"><li><span class="m">1 €</span></li></ul>', '.m', '<div class="fac"><b>1 €</b></div>', '.fac b'], ['el estado de una publicación', '<span class="igest cb">A</span>', '.igest', '<span class="est cb">A</span>', '.est'], ['el título de una publicación', '<h2 class="igt">A</h2>', '.igt', '<div class="dl-h"><h2>A</h2></div>', 'h2'],
      ['el título de «Cómo fue»', '<div class="if-h">A</div>', '.if-h', '<div class="ti"><h2>A</h2></div>', 'h2'], ['una cifra de «Cómo fue»', '<div class="if-f"><b>1</b></div>', 'b', '<div class="cif"><div><b>1</b></div></div>', 'b'], ['«Ver más en Zernio»', '<a class="if-zernio">A</a>', 'a', '<a class="zernio">A</a>', 'a'], ['un grupo de sesiones', '<h3 class="pp-gt">A</h3>', 'h3', '<div class="es-col"><div class="card entw"><p class="h3">A</p></div></div>', '.h3'],
      ['un mes de «Tus entregas»', '<div class="cont"><p class="en-mh">A</p></div>', '.en-mh', '<div class="card entw"><p class="h3">A</p></div>', '.h3'], ['un grupo del mood board', '<b class="pp-mo-gn">A</b>', 'b', '<div class="es-hoja"><div class="es-g"><p class="es-pt">A</p><div class="es-fos"></div></div></div>', '.es-pt'],
      ['un apartado de «Cómo fue»', '<div class="if-sub">A</div>', '.if-sub', '<p class="h3">A</p>', '.h3'], ['lo pendiente de pago', '<p class="co-vp"><b>1 €</b></p>', 'b', '<p class="pend-pago"><b>1 €</b></p>', 'b'], ['los comentarios de una publicación', '<div class="igcoms"><h3>A</h3></div>', 'h3', '<div class="hilo"><h3>A</h3></div>', 'h3']];
    const m = D.createElement('div'); m.style.cssText = 'position:fixed;left:-3000px;top:0;width:900px'; q('#mesa').append(m);
    try { await portalFalso({ w: 1440, h: 1000, tablas: fxPortal() }, async (V, d) => { const p = d.createElement('div'); d.querySelector('.pv').append(p);
      for (const [que, hm, sm, hp = hm, sp = sm] of PARES) { m.innerHTML = hm; p.innerHTML = hp; const de = e => { ok(e, que + ': falta'); return [jrCs(e).fontWeight, jrEm(e), ...(/pestaña|la otra|elegido/.test(que) ? [] : [jrCs(e).color.replace(/\s/g, '')])]; }; for (const [t, tm] of [['claro', 'light'], ['oscuro', 'dark']]) { await jsTema(d, t); await jrTema(tm, () => igual(de(p.querySelector(sp)), de(m.querySelector(sm)), `${que}, en ${t}`)); } } }); } finally { m.remove(); }
  });
  // ---- /Mesa y Finanzas · lote M4 ----

  // ---- La hoja «Estado» del iPhone ---- (D-756; JT1)
  prueba('JT1', 'La hoja «Estado» del iPhone no se sale por la derecha (D-756): a 320, 375, 390 y 440 px cada opción cabe en la hoja y su motivo, por largo que sea, baja de línea y se lee entero dentro de su opción, con aire arriba y abajo; en la lista del mes el estado sigue en una línea', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key), d = W.document, fr = fr$();
      try {
        for (const w of [320, 375, 390, 440]) {
          fr.style.width = w + 'px'; await hasta(() => W.innerWidth === w, 3000, w + ' px');
          await irMovil(`#pub/${key}/r2`, '#movil [data-a="estado"]'); clicCara('#movil [data-a="estado"]'); const h = await hojaCara('.estado-op .porque', 'la hoja con un motivo'); await espera(400);
          const H = h.getBoundingClientRect(), ops = [...h.querySelectorAll('.estado-op')]; ok(ops.length >= 5, 'faltan opciones: ' + ops.length);
          ok(ops.some(b => /Para marcarla como no aprobada le falta elegir el caption/.test(b.textContent)), 'sin el motivo largo');
          igual([h.scrollWidth, Math.round(H.right)], [h.clientWidth, w], `a ${w} px, la hoja se desliza de lado`);
          for (const b of ops) {
            const B = b.getBoundingClientRect(), que = `a ${w} px, «${b.textContent.slice(0, 40)}»`; ok(B.right <= H.right - 8 && B.left >= H.left + 8, `${que}: la opción se sale (${Math.round(B.right)})`);
            const r = d.createRange(); r.selectNodeContents(b.querySelector('.es > span')); for (const x of r.getClientRects()) ok(x.right <= B.right - 8 && x.top >= B.top + 4 && x.bottom <= B.bottom - 4, `${que}: el texto no cabe en su opción (${[x.right, x.top, x.bottom].map(Math.round)} en ${[B.right, B.top, B.bottom].map(Math.round)})`);
          }
          clicCara('#movil .hoja [data-a2="cancelar"]'); await hasta(() => !d.querySelector('#movil .hoja'), 3000, 'la hoja cerrada');
        }
        await irMovil(`#mes/${key}/lista`, '#movil .fila .es'); igual(W.getComputedStyle(d.querySelector('#movil .fila .es')).whiteSpace, 'nowrap', 'el estado de una fila');
      } finally { await C.fin(); }
    });
  });
  // ---- /La hoja «Estado» del iPhone ----

  // ---- Tres fallos de cobros ---- (D-757; JT2 a JT4)
  prueba('JT2', 'El diálogo de cobro de una campaña guarda solo lo que se cambia en él (D-757): lo que otro aparato cambió mientras estaba abierto (cobrada en efectivo, vencimiento, número de factura) se queda; «Cobrada» sobre uno ya cobrado conserva su día y cómo se pagó; sin tocar nada no escribe; un importe vacío quita su base; uno eliminado mientras no vuelve, y lo dice', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(), co = CB().nuevoId(), base = { id: co, cliente: CLIENTE, periodo: '', concepto: 'Al firmar', base: 1000, importe: 1210, iva: 21, factura: '', emitida: '', vence: '2027-01-20', cobrada: '', pdf: '', creada: '2027-01-01', campana: id };
      await CB().guardar(base); await cnAbre(id);
      const abre = async () => { await M.personal.render(); (await hasta(() => q(`[data-pp="cmp-cobro"][data-id="${co}"]`), 3000, 'su cobro')).click(); return hasta(() => q('.detail[data-dlg="cmp-cob"] form.cmp-dlg'), 3000, 'su diálogo'); };
      const guarda = async f => { f.requestSubmit(); await hasta(() => !dialogo(), 3000, 'el diálogo sigue abierto'); };
      // el concepto aquí; mientras, en otro aparato, cobrada en efectivo, otro vencimiento y su factura
      let f = await abre(); await CB().parche(co, { cobrada: '2027-01-09', efectivo: true, vence: '2027-02-01', factura: 'JT-2' });
      f.querySelector('#co-c').value = 'A la firma'; await guarda(f);
      let r = await jqRec(co); igual([r.concepto, r.cobrada, r.efectivo, r.vence, r.factura, r.base, r.importe, r.campana], ['A la firma', '2027-01-09', true, '2027-02-01', 'JT-2', 1000, 1210, id], 'cambiar el concepto pisa lo del otro aparato');
      // sin tocar nada: ni una escritura
      f = await abre(); const at0 = (await jqRec(co)).at; await guarda(f); igual((await jqRec(co)).at, at0, 'guardar sin tocar nada escribe');
      // «Cobrada» aquí y, mientras, también en el otro aparato: se queda la suya
      await CB().parche(co, { cobrada: '' }); f = await abre(); await CB().parche(co, { cobrada: '2027-01-08', efectivo: true });
      f.querySelector('#co-ok').checked = true; await guarda(f); igual(jqVia(await jqRec(co)), ['2027-01-08', true, true], '«Cobrada» pisa el día y el efectivo del otro aparato');
      // el importe aquí, el vencimiento allí
      f = await abre(); await CB().parche(co, { vence: '2027-03-01' }); f.querySelector('#co-i').value = '1.500,50'; await guarda(f);
      r = await jqRec(co); igual([r.base, r.iva, r.importe, r.vence, r.cobrada, r.efectivo], [1500.5, 21, 1815.61, '2027-03-01', '2027-01-08', true], 'cambiar el importe pisa el vencimiento');
      f = await abre(); f.querySelector('#co-i').value = ''; await guarda(f); r = await jqRec(co); igual([r.importe, 'base' in r, r.iva], [0, false, 21], 'el importe vacío deja su base');
      // el IVA cambiado allí mientras aquí cambia el importe: el de ahora
      f = await abre(); await CB().parche(co, { iva: 0 }); f.querySelector('#co-i').value = '800'; await guarda(f); r = await jqRec(co); igual([r.base, r.iva, r.importe], [800, 0, 800], 'el importe sale con el IVA de antes');
      // quitar «Cobrada» sigue quitándola, con su efectivo
      f = await abre(); f.querySelector('#co-ok').checked = false; await guarda(f); igual(jqVia(await jqRec(co)), ['', false, false], 'sin «Cobrada»');
      // uno de antes, sin su IVA y sin concepto: lo escrito es su total, y su concepto vacío no cuenta como cambiado
      await CB().parche(co, r0 => { const { base: _b, iva: _i, ...n } = r0; return { ...n, concepto: '', importe: 1210 }; });
      f = await abre(); const at1 = (await jqRec(co)).at; await guarda(f); igual((await jqRec(co)).at, at1, 'el concepto vacío cuenta como cambiado');
      f = await abre(); f.querySelector('#co-i').value = '1300'; await guarda(f); r = await jqRec(co); igual([r.importe, 'base' in r, 'iva' in r, r.concepto], [1300, false, false, ''], 'a uno sin IVA separado se le suma el IVA');
      // eliminado mientras: no vuelve, y lo dice
      f = await abre(); await CB().borrar(co); f.querySelector('#co-c').value = 'Otra cosa'; f.requestSubmit();
      await hasta(() => /ya no está/.test(cnTxt(f)), 3000, 'no dice que ya no está'); igual((await jqRec(co)).borrado, true, 'el eliminado vuelve');
    } finally { await cnFin(); }
  });

  prueba('JT3', '`MESA.cobros.cargar` no suelta un cobro de su campaña (D-757): cargado otra vez por su id sigue en ella y en su total, con lo nuevo puesto; pasado a la factura de un mes, o eliminado y vuelto a cargar, sin campaña', async () => {
    await cnTableros(); await sinTareas(); await M._test.campBorrarTodo(); relojEn('2027-01-10T10:00:00+01:00');
    try {
      await epListo(); await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js');
      const id = await cnCamp(), it = { id: 'jt3-a', cliente: CLIENTE, periodo: '', importe: 1210, base: 1000, iva: 21, vence: '2027-01-20' };
      await CB().guardar({ ...it, concepto: 'Al firmar', factura: '', emitida: '', cobrada: '', pdf: '', creada: '2027-01-01', campana: id });
      await jqCargar({ ...it, cobrada: '2027-01-09' }); let r = await jqRec('jt3-a');
      igual([r.campana, r.cobrada, r.concepto, r.creada], [id, '2027-01-09', 'Al firmar', '2027-01-01'], 'cargarlo lo saca de su campaña');
      await cnAbre(id); ok(/1\.?210 € de 1\.?210 € cobrados/.test(cnTxt(q('[data-ap="numeros"] [data-ln="cobro"] .cmp-v'))), 'no cuenta en su campaña: ' + cnTxt(q('[data-ap="numeros"]')));
      await jqCargar({ ...it, periodo: '2026-12' }); r = await jqRec('jt3-a'); igual([r.periodo, 'campana' in r], ['2026-12', false], 'la factura de un mes, con campaña');
      await CB().borrar('jt3-a'); await jqCargar(it); r = await jqRec('jt3-a'); igual([!!r.borrado, r.importe, 'campana' in r], [false, 1210, false], 'uno eliminado y vuelto a cargar');
    } finally { await cnFin(); }
  });

  prueba('JT4', 'Un cobro que el iPhone marcó, el Mac quitó y volvió a cobrar el mismo día (D-757): «Efectivo» en el iPhone pregunta en vez de pisarlo, lo haya leído ya con la hoja abierta o no; «Marcar cobrada» es lo mismo que hay y no pregunta', async () => {
    try {
      const { key } = await mvCmp();
      await M.cobros.cargar(['a', 'b', 'c'].map((k, i) => ({ id: 'jt4-' + k, cliente: CLIENTE, periodo: '2026-1' + i, importe: 605, base: 500, iva: 21, factura: 'JT-4' + k, emitida: `2026-1${i}-01`, vence: `2026-1${i}-20`, cobrada: '' })));
      jqMens(); await enMovilPagina(async () => {
        const C = await nubeCara(key);
        // el Mac escribe; con `baja`, el iPhone lo lee
        const mac = async (id, o, baja) => { const n = { ...await jqRec(id), ...o, at: new W.Date().toISOString() }; if (!n.efectivo) delete n.efectivo; C.sv.escribirMac('cobros', id, n); if (baja) { const m = await C.n.mirar(); ok(m && m.nuevos >= 1, 'no bajó lo del Mac: ' + json(m)); await hasta(() => CB().get(id).cobrada === (o.cobrada || ''), 4000, 'el iPhone no leyó lo del Mac'); } };
        const listo = async () => { await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await espera(300); sinAviso(); };
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer(); await irMovil('#clientes', '#movil .mv-clo.tarde');
          for (const id of ['jt4-a', 'jt4-b', 'jt4-c']) {
            let h = await jqHoja(); (h.querySelector(`.mv-cbf [data-cb="${id}"]`) || h.querySelector(`[data-cb="${id}"]`)).click();
            await hasta(async () => (await jqRec(id)).cobrada === '2027-01-10', 15000, 'no quedó cobrada'); await listo();
            relojEn('2027-01-10T10:05:00+01:00'); await mac(id, { cobrada: '' }, true); await listo();
            h = await jqHoja('la hoja, otra vez por cobrar'); relojEn('2027-01-10T10:10:00+01:00'); await mac(id, { cobrada: '2027-01-10' }, id === 'jt4-c');   // vuelta a cobrar en el Mac: el iPhone no lo ha leído (a y b) o lo lee con la hoja abierta (c)
            if (id !== 'jt4-b') {
              h.querySelector(`[data-cb-e="${id}"]`).click(); const ch = await hojaCara('[data-r="mio"]', 'la pregunta'), tx = ch.innerText.replace(/\u00a0/g, ' ');
              ok(/Lo tuyo\s*Cobrada el 10 ene · efectivo/.test(tx) && /En la Mesa\s*Cobrada el 10 ene · transferencia/.test(tx), 'la pregunta: ' + tx);
              await espera(420); ch.querySelector('[data-r="mesa"]').click(); await listo(); igual(jqVia(await jqRec(id)), ['2027-01-10', false, false], '«Dejar lo de la Mesa»');
            } else {
              h.querySelector(`[data-cb="${id}"]`).click(); await espera(200); await listo(); ok(!W.document.querySelector('#movil .hoja [data-r="mio"]'), 'pregunta por lo mismo'); igual(jqVia(await jqRec(id)), ['2027-01-10', false, false], 'lo mismo');
            }
          }
          igual([jqOps('mesa-movil-ops12'), jqOps('mesa-movil-ops4'), M.movil._ST.opsN], [[], [], 0], 'quedó algo en cola');
        } finally { await C.fin(); }
      });
    } finally { try { W.localStorage.removeItem('mesa-movil-ops12'); } catch (e) { /* */ } await cnFin(); }
  });
  // ---- /Tres fallos de cobros ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
