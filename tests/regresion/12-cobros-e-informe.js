'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- ajustes de la 4.24, lote B: cobros (D-232 a D-237) ----------
  const CB = () => M._in.cob;
  // a PDF made here (a few bytes; it starts with %PDF-), and its SHA-256
  const pdfDe = (txt = 'factura', extra = 0) => new W.Blob(['%PDF-1.4\n% ' + txt + '\n' + 'x'.repeat(extra) + '\n%%EOF\n'], { type: 'application/pdf' });
  const shaDe = async b => [...new Uint8Array(await W.crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
  async function coCliente(cuota) {               // the test client with its fee (or none)
    await M._in.editarCliente(CLIENTE, o => { const n = { ...o }; if (cuota) { n.cuota = cuota; n.cuotaAt = new Date().toISOString(); } else { delete n.cuota; delete n.cuotaAt; } return n; });
    await M._in.loadClients(); await CB().leer(true); CB().avisar(false);   // as cuotaGuardar: the pages draw again
  }
  prueba('CO1', 'Cobros, datos (D-232): IndexedDB 20 con «cobros» y «cfacturas»; MESA.cobros.cargar valida (todo o nada) y une por id y at; ver da su estado; adjuntar acepta un PDF (blob o base64) de hasta 10 MB; «⇅ Exportar» v18 → borrar → «Importar» devuelve los cobros y los PDF con los mismos bytes; una lápida no deja que un archivo viejo devuelva lo borrado; la cuota sobrevive a guardar el cliente, a un ⌘Z y a importar; un v17 se importa; un cliente con facturas no se elimina', async () => {
    await tablero([pub(1)]);
    // the stores
    const st = await new Promise(res => { const o = W.indexedDB.open('mesa-feed'); o.onsuccess = () => { const x = { v: o.result.version, n: [...o.result.objectStoreNames] }; o.result.close(); res(x); }; o.onerror = () => res({}); });
    igual(st.v, V_IDB, 'la versión de IndexedDB'); ok(st.n.includes('cobros') && st.n.includes('cfacturas'), 'faltan los almacenes: ' + json(st.n));
    // cargar: all or nothing
    let r = await M.cobros.cargar([{ cliente: CLIENTE, periodo: '2026-10', importe: '1.470,50', factura: 'T-1', emitida: '2026-10-15', vence: '2026-10-25' }, { cliente: 'nadie', periodo: '2026-10', importe: 1 }]);
    ok(r.error && r.problemas && r.problemas.length === 1 && r.problemas[0].i === 1, 'cargar con un cliente desconocido no lo rechaza todo: ' + json(r));
    igual(M.cobros.ver(CLIENTE).length, 0, 'cargar a medias guardó algo');
    r = await M.cobros.cargar([{ cliente: CLIENTE, periodo: '2026-10', importe: 'doce', emitida: '2026-10-15' }]); ok(r.error, 'un importe no válido entra');
    r = await M.cobros.cargar([{ cliente: CLIENTE, periodo: '2026-10', importe: 1, emitida: '15/10/2026' }]); ok(r.error, 'una fecha no válida entra');
    r = await M.cobros.cargar([
      { id: 'co-t1', cliente: CLIENTE, periodo: '2026-09', importe: 450, factura: 'T-0', emitida: '2026-09-15', vence: '2026-09-25', cobrada: '2026-09-23', at: '2026-09-23T10:00:00.000Z' },
      { id: 'co-t2', cliente: CLIENTE, periodo: '2026-10', importe: '1.470,50', factura: 'T-1', emitida: '2026-10-15', vence: '2026-10-25', at: '2026-10-15T10:00:00.000Z' },
      { id: 'co-t3', cliente: CLIENTE, periodo: '2026-11', importe: '450 €', factura: '', emitida: '2026-11-15', vence: '2026-11-25', at: '2026-10-15T10:00:00.000Z' }]);
    ok(r.ok && r.nuevos === 3, 'cargar no guardó las tres: ' + json(r));
    igual(M.cobros.ver(CLIENTE).find(x => x.id === 'co-t2').importe, 1470.5, 'el importe «1.470,50»');
    // the states with the clock at 1 Oct: one paid, one issued later (sin emitir), …; and near midnight in Madrid
    const est = () => Object.fromEntries(M.cobros.ver(CLIENTE).map(x => [x.id, x.estado + (x.diasRetraso ? ':' + x.diasRetraso : '')]).sort((a, b) => a[0].localeCompare(b[0])));
    igual(est(), { 'co-t1': 'cobrada', 'co-t2': 'sinemitir', 'co-t3': 'sinemitir' }, 'los estados el 1 oct');
    try {
      relojEn('2026-10-25T23:59:00+01:00'); igual(est()['co-t2'], 'pendiente', 'el día que vence, a las 23:59 de Madrid');
      relojEn('2026-10-26T00:01:00+01:00'); igual(est()['co-t2'], 'retrasada:1', 'al día siguiente de vencer, a las 00:01 de Madrid');
      relojEn('2026-11-15T00:30:00+01:00'); igual(est()['co-t3'], 'pendiente', 'el día que se emite');
      igual(CB().totales(), { cobrado: 0, pendiente: 1920.5, hay: true }, 'lo cobrado este mes y lo pendiente');
    } finally { relojVuelve(); }
    // join by at: an older version doesn't win, a newer one does
    r = await M.cobros.cargar([{ id: 'co-t2', cliente: CLIENTE, periodo: '2026-10', importe: 1, at: '2026-01-01T00:00:00.000Z' }]); ok(r.ok && r.masRecientesAqui === 1, 'una versión vieja pisa: ' + json(r));
    igual(M.cobros.ver(CLIENTE).find(x => x.id === 'co-t2').importe, 1470.5, 'la vieja ganó');
    // adjuntar: blob and base64; only PDF, up to 10 MB
    const p1 = pdfDe('una', 3000), h1 = await shaDe(p1);
    r = await M.cobros.adjuntar('co-t1', p1, 'T-0.pdf'); ok(r.ok && r.pdf, 'adjuntar un blob: ' + json(r));
    const b64 = W.btoa(String.fromCharCode(...new Uint8Array(await pdfDe('dos').arrayBuffer())));
    r = await M.cobros.adjuntar('co-t2', b64, 'T-1.pdf'); ok(r.ok, 'adjuntar en base64: ' + json(r));
    r = await M.cobros.adjuntar('co-t3', new W.Blob(['hola'], { type: 'application/pdf' })); ok(r.error && /PDF/.test(r.error), 'un archivo que no es PDF entra: ' + json(r));
    r = await M.cobros.adjuntar('co-t3', new W.Blob(['%PDF-' + 'x'.repeat(10 * 1024 * 1024)])); ok(r.error && /10 MB/.test(r.error), 'un PDF de más de 10 MB entra: ' + json(r));
    const pdf1 = M.cobros.ver(CLIENTE).find(x => x.id === 'co-t1').pdf, f1 = await M._in.idbGet('cfacturas', pdf1);
    ok(f1 && f1.nombre === 'T-0.pdf' && f1.tam === p1.size && f1.tipo === 'application/pdf', 'cfacturas no guarda nombre, tamaño y tipo: ' + json({ ...f1, blob: !!(f1 && f1.blob) }));
    igual(await shaDe(f1.blob), h1, 'los bytes del PDF guardado');
    ok(!('blob' in (await M._in.idbGet('cobros', 'co-t1'))), 'el PDF va dentro del registro');
    // the fee survives saving the client (Datos), a ⌘Z and an import
    await coCliente({ importe: 450, dia: 15, plazo: 10 });
    await M.updateClient(CLIENTE, { name: NOMBRE, handle: '', cycleDay: 1 });
    igual((await M._in.idbGet('clients', CLIENTE)).cuota, { importe: 450, dia: 15, plazo: 10 }, 'guardar el cliente pierde la cuota');
    await poner('r1', [await foto('co1.jpg')]); M._in.save(); await espera(30); tecla('z', { meta: true }); await espera(200);
    igual((await M._in.idbGet('clients', CLIENTE)).cuota, { importe: 450, dia: 15, plazo: 10 }, 'un ⌘Z pierde la cuota');
    // a deleted one: its tombstone
    const del = await CB().borrar('co-t3'); ok(del && del.rec.id === 'co-t3', 'borrar no devuelve lo borrado');
    ok((await M._in.idbGet('cobros', 'co-t3')).borrado, 'borrar no deja una lápida');
    // export → delete → import
    const blob = await M.exportAll({ returnBlob: true }), d = JSON.parse(await blob.text());
    igual(d.v, V_ARCHIVO, 'la versión del archivo');
    const deMesa = d.cobros.filter(x => /^fs-/.test(x.id));   // the tombstone of the Mesa's id of the month it covered (D-533): one more, a tombstone too
    ok(d.cobros.length - deMesa.length === 3 && deMesa.every(x => x.borrado) && d.cobros.find(x => x.id === 'co-t3').borrado, 'el archivo no lleva los cobros con su lápida: ' + json(d.cobros.map(x => x.id)));
    igual(d.cfacturas.map(f => f.id).sort(), M.cobros.ver(CLIENTE).map(x => x.pdf).filter(Boolean).sort(), 'el archivo no lleva los PDF que se nombran');
    ok(d.clients.find(c => c.id === CLIENTE).cuota.importe === 450, 'el archivo no lleva la cuota');
    const antes = JSON.stringify(M.cobros.ver(CLIENTE).map(({ estado, diasRetraso, ...x }) => x)), shas = {};
    for (const x of M.cobros.ver(CLIENTE)) if (x.pdf) shas[x.id] = await shaDe((await M._in.idbGet('cfacturas', x.pdf)).blob);
    await M._test.cobBorrarTodo(); igual(M.cobros.ver(CLIENTE).length, 0, 'no se borraron');
    let x = await M.importData(blob, { confirm: false }); ok(x && x.ok && x.cobros === 3 + deMesa.length, 'importar no trae los cobros: ' + json(x));   // with the Mesa's tombstone (D-533)
    await CB().leer();
    igual(JSON.stringify(M.cobros.ver(CLIENTE).map(({ estado, diasRetraso, ...y }) => y)), antes, 'los cobros importados no son los mismos');
    for (const y of M.cobros.ver(CLIENTE)) if (y.pdf) igual(await shaDe((await M._in.idbGet('cfacturas', y.pdf)).blob), shas[y.id], 'los bytes del PDF importado de ' + y.id);
    ok((await M._in.idbGet('cobros', 'co-t3')).borrado, 'la lápida no vuelve');
    igual((await M._in.idbGet('clients', CLIENTE)).cuota, { importe: 450, dia: 15, plazo: 10 }, 'la cuota no vuelve al importar');
    // an older file with the deleted one alive doesn't bring it back; nothing new is «nada»
    const viejo = JSON.parse(JSON.stringify(d)); viejo.cobros = viejo.cobros.map(c => c.id === 'co-t3' ? { id: 'co-t3', cliente: CLIENTE, periodo: '2026-11', importe: 450, factura: '', emitida: '2026-11-15', vence: '2026-11-25', cobrada: '', pdf: '', concepto: '', at: '2026-10-15T10:00:00.000Z' } : c);
    x = await M.importData(viejo, { confirm: false }); ok(x && x.ok && !x.cobros, 'un archivo viejo trae algo: ' + json(x));
    ok((await M._in.idbGet('cobros', 'co-t3')).borrado, 'un archivo viejo devuelve lo borrado');
    // a newer fee in the file wins; an older one doesn't
    const nueva = JSON.parse(JSON.stringify(d)); const cn = nueva.clients.find(c => c.id === CLIENTE); cn.cuota = { importe: 500, dia: 1, plazo: 15 }; cn.cuotaAt = new Date(Date.now() + 60000).toISOString();
    x = await M.importData(nueva, { confirm: false }); ok(x && x.ok, 'importar la cuota nueva');
    igual((await M._in.idbGet('clients', CLIENTE)).cuota, { importe: 500, dia: 1, plazo: 15 }, 'la cuota más reciente no gana');
    x = await M.importData(d, { confirm: false }); igual((await M._in.idbGet('clients', CLIENTE)).cuota.importe, 500, 'la cuota vieja pisa la nueva');
    // a v17 still imports (no invoices)
    const v17 = JSON.parse(JSON.stringify(d)); v17.v = 17; delete v17.cobros; delete v17.cfacturas; v17.clients.forEach(c => { delete c.cuota; delete c.cuotaAt; });
    x = await M.importData(v17, { confirm: false }); ok(x && !x.error, 'un v17 no se importa: ' + json(x));
    // an older version of the database is refused (a 4.25 tab stops)
    const v = await new Promise(res => { const o = W.indexedDB.open('mesa-feed', V_IDB - 1); o.onsuccess = () => { o.result.close(); res('abrió'); }; o.onerror = () => res(o.error && o.error.name); o.onupgradeneeded = () => res('subió'); });
    igual(v, 'VersionError', 'una pestaña con IndexedDB 19 abre la base de datos');
    // a PDF goes when no invoice names it
    const live = M.cobros.ver(CLIENTE).find(y => y.pdf);
    await CB().guardar({ ...CB().get(live.id), pdf: '' }); ok(!(await M._in.idbGet('cfacturas', live.pdf)), 'un PDF que nadie nombra se queda');
    // a client with invoices can't be removed
    await sinMes(`${CLIENTE}-${MES}`);
    const rm = await M.removeClient(CLIENTE); ok(typeof rm === 'string' && /factura/.test(rm), 'se elimina un cliente con facturas: ' + rm);
  });
  async function coFicha(cid, tab) {             // «Editar cliente» of any client, in its tab (D-233)
    await hasta(() => M.cobrosUI, 8000, 'cobros.js');
    await M._in.cob.dlgCliente(cid, tab);
    return hasta(() => q('.detail[data-dlg="editclient"] .dlg form'), 4000, 'el diálogo «Editar cliente»');
  }
  const coFila = id => q(`tr.co-f[data-id="${id}"]`);
  const coCambiar = (el, v) => { el.value = v; el.dispatchEvent(new W.Event('change', { bubbles: true })); };
  const coToast = () => qa('.toasts .toast').map(t => t.textContent).join(' | ');
  async function coSoltar(el, file) { const dt = new W.DataTransfer(); dt.items.add(file); for (const ty of ['dragenter', 'dragover', 'drop']) el.dispatchEvent(new W.DragEvent(ty, { bubbles: true, cancelable: true, dataTransfer: dt })); await espera(60); }
  prueba('CO2', 'La ficha «Datos · Cobros» (D-233): «Editar cliente» de otro cliente se abre encima de la página sin abrir su tablero y «Guardar» guarda en ese; dos pestañas del mismo ancho (← → entre ellas) y «Guardar» solo en «Datos»; la cuota se guarda al momento («450 €», «1.470,50»); «+ Factura de <mes>» con su cuota y fechas; número, importe y fechas en su sitio (Esc devuelve el campo); un PDF soltado en la fila, solo PDF; «Quitar» y borrar con «Deshacer» (mismos bytes); «Cobrada» pone hoy y «Sin fecha» la devuelve; sin desplazamiento lateral; un cliente con facturas no se elimina', async () => {
    await tablero([pub(1)]);
    await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
    try {
      await paginaAbierta();
      // another client's dialog over the page: its board isn't opened, curClient stays
      const cur0 = M._in.curClient, d = await coFicha(CLIENTE2, 'cobros');
      ok(M.personal.abierta() && M._in.curClient === cur0, 'abrir la ficha de otro cliente cierra la página o cambia de tablero');
      const tabs = qa('.detail .ectab'); igual(tabs.map(b => [b.textContent, b.getAttribute('role'), b.getAttribute('aria-selected')]), [['Datos', 'tab', 'false'], ['Cobros', 'tab', 'true'], ['Estilo', 'tab', 'false']], 'las pestañas');   // al día a propósito: «Estilo» (D-356)
      ok(D.activeElement === tabs[1], 'el foco no va a «Cobros»');
      ok(q('#ecp-datos').hidden && !q('#ecp-cobros').hidden && !q('#ecp-cobros [type=submit]') && !q('.detail button[type=submit]').getClientRects().length, '«Guardar» sale en «Cobros»');
      const w1 = q('.detail .card').getBoundingClientRect().width;
      tecla('ArrowLeft', { en: tabs[1] }); await espera(30);
      ok(!q('#ecp-datos').hidden && q('#ecp-cobros').hidden && D.activeElement === q('.ectab[data-t="datos"]'), '← no va a «Datos»');
      cerca(q('.detail .card').getBoundingClientRect().width, w1, 0.5, 'las dos pestañas no miden lo mismo');
      ok(q('.detail button[type=submit]').getClientRects().length, '«Guardar» no sale en «Datos»');
      // «Guardar» saves in that client, not in the open board's
      q('#ec-name').value = NOMBRE2 + ' bis'; q('.detail form').requestSubmit(); await hasta(() => !dialogo(), 3000, 'que se cierre');
      igual([M._in.CL.find(c => c.id === CLIENTE2).name, M._in.CL.find(c => c.id === CLIENTE).name], [NOMBRE2 + ' bis', NOMBRE], '«Guardar» guarda en otro cliente');
      await M.updateClient(CLIENTE2, { name: NOMBRE2 });
      // the fee: saved at once, its formats
      await coFicha(CLIENTE, 'cobros');
      ok(q('.co-mas[data-co="nueva"]').disabled, '«+ Factura» sin cuota se pulsa');
      const qi = q('[data-co="cuota"][data-k="importe"]'); coCambiar(qi, '1.470,50'); await hasta(() => (CB().acuerdo(M._in.CL.find(c => c.id === CLIENTE)) || {}).base === 1470.5, 3000, 'la cuota «1.470,50»');   // el acuerdo, desde la 4.47 (D-288); lo escrito, su base, desde la 4.59 (D-374), a propósito
      igual(qi.value, '1470,50 €', 'la cuota no se ve como se guarda');
      coCambiar(qi, 'mucho'); await espera(60); igual(CB().acuerdo(M._in.CL.find(c => c.id === CLIENTE)).base, 1470.5, 'una cuota no válida se guarda'); ok(/importe/.test(coToast()), 'sin aviso de una cuota no válida');
      coCambiar(q('[data-co="cuota"][data-k="importe"]'), '450 €'); coCambiar(q('[data-co="cuota"][data-k="dia"]'), '15'); coCambiar(q('[data-co="cuota"][data-k="plazo"]'), '15');   // «Vence a los», 7 · 15 · 30 · Otro… (D-304)
      await hasta(() => M._in.cob.cuota(M._in.CL.find(c => c.id === CLIENTE)), 3000, 'la cuota entera');
      { const r = await M._in.idbGet('acuerdos', CLIENTE + '-a1'); igual(r && { pago: r.pago, base: r.base, iva: r.iva, importe: r.importe, dia: r.dia, plazo: r.plazo, renueva: r.renueva }, { pago: 'mensual', base: 450, iva: 21, importe: 544.5, dia: 15, plazo: 15, renueva: true }, 'la cuota guardada (el acuerdo mensual, D-288)'); }   // con su IVA (D-374), a propósito   // en el almacén «acuerdos» desde la 4.51 (D-305), a propósito
      // «+ Factura de octubre» (none yet: this month, with the clock at 1 Oct), then «noviembre»
      await hasta(() => !q('.co-mas[data-co="nueva"]').disabled, 2000, '«+ Factura» con cuota');
      ok(/Factura de octubre/.test(q('.co-mas[data-co="nueva"]').textContent), '«+ Factura» no es la del mes en curso: ' + q('.co-mas').textContent);
      { const bn = q('.co-mas[data-co="nueva"]'); bn.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })); bn.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, detail: 2 })); }   // a double click: one invoice (lesson 57)
      await hasta(() => M.cobros.ver(CLIENTE).length === 1, 3000, 'la factura nueva'); await espera(150); igual(M.cobros.ver(CLIENTE).length, 1, 'un doble clic en «+ Factura» crea dos');
      let f1 = M.cobros.ver(CLIENTE)[0]; igual([f1.periodo, f1.base, f1.importe, f1.emitida, f1.vence, f1.estado], ['2026-10', 450, 544.5, '2026-10-15', '2026-10-30', 'sinemitir'], 'la factura nueva y sus fechas');   // con su IVA (D-374), a propósito   // la de octubre se emite en octubre: «Se factura» el mismo mes por omisión (D-309), a propósito
      await hasta(() => D.activeElement === q(`tr.co-f[data-id="${f1.id}"] [data-co="num"]`), 2000, 'el foco en su número');
      ok(/Factura de noviembre/.test(q('.co-mas[data-co="nueva"]').textContent), 'la siguiente no es la de noviembre');
      // number and amount in place; Esc puts a field back first
      const num = q(`tr.co-f[data-id="${f1.id}"] [data-co="num"]`); num.value = 'T-9'; tecla('Enter', { en: num }); await hasta(() => M.cobros.ver(CLIENTE)[0].factura === 'T-9', 2000, 'el número con Intro');
      const imp = q(`tr.co-f[data-id="${f1.id}"] [data-co="imp"]`); imp.value = '9'; tecla('Escape', { en: imp }); igual(imp.value, '450 €', 'Esc no devuelve el importe'); ok(dialogo(), 'el primer Esc cierra el diálogo');
      coCambiar(imp, '12,5'); await hasta(() => M.cobros.ver(CLIENTE)[0].base === 12.5, 2000, 'el importe «12,5»');   // su base (D-374), a propósito igual(imp.value, '12,50 €', 'el importe no se ve con sus céntimos');
      coCambiar(imp, 'x'); await espera(60); igual(M.cobros.ver(CLIENTE)[0].base, 12.5, 'un importe no válido se guarda');
      // the dates: open below the row; vence before emitida is refused
      q(`tr.co-f[data-id="${f1.id}"] [data-co="fechas"]`).click(); await espera(60);
      const det = await hasta(() => q(`tr.co-det[data-id="${f1.id}"]`), 2000, 'las fechas de la fila');
      igual(qa(`tr.co-det[data-id="${f1.id}"] input[type=date]`).map(i => [i.dataset.k, i.hasAttribute('data-sin-fecha')]), [['emitida', true], ['vence', true], ['cobrada', true]], 'las tres fechas');
      coCambiar(det.querySelector('[data-k="vence"]'), '2026-09-01'); await espera(80); igual(M.cobros.ver(CLIENTE)[0].vence, '2026-10-30', 'vence antes de emitirse y se guarda');   // la de octubre, emitida el 15 oct (D-309), a propósito
      coCambiar(q(`tr.co-det[data-id="${f1.id}"] [data-k="vence"]`), '2026-10-30'); await hasta(() => M.cobros.ver(CLIENTE)[0].vence === '2026-10-30', 2000, 'vence cambiado');
      // a PDF dropped on the row: only PDF
      await coSoltar(coFila(f1.id), new W.File(['hola'], 'nota.txt', { type: 'text/plain' }));
      await espera(100); ok(!M.cobros.ver(CLIENTE)[0].pdf && /PDF/.test(coToast()), 'un archivo que no es PDF entra o no avisa');
      const pdf = new W.File(['%PDF-1.4\n% co2\n' + 'y'.repeat(4000)], 'co2.pdf', { type: 'application/pdf' }), h0 = await shaDe(pdf);
      await coSoltar(coFila(f1.id), pdf); await hasta(() => M.cobros.ver(CLIENTE)[0].pdf, 3000, 'el PDF soltado');
      await hasta(() => coFila(f1.id) && coFila(f1.id).querySelector('[data-co="ver-pdf"]'), 2000, 'su nombre en la fila');
      // «Quitar» and «Deshacer»: the same bytes
      const pid = M.cobros.ver(CLIENTE)[0].pdf; coFila(f1.id).querySelector('[data-co="quitar"]').click();
      await hasta(() => !M.cobros.ver(CLIENTE)[0].pdf, 2000, 'quitar el PDF'); await hasta(async () => !(await M._in.idbGet('cfacturas', pid)), 2000, 'el PDF que nadie nombra se va');
      const deshacer = () => [...qa('.toasts .toast button')].find(b => b.textContent === 'Deshacer');
      (await hasta(deshacer, 2000, '«Deshacer»')).click(); await hasta(() => M.cobros.ver(CLIENTE)[0].pdf === pid, 3000, 'el PDF de vuelta');
      igual(await shaDe((await M._in.idbGet('cfacturas', pid)).blob), h0, 'los bytes del PDF devuelto');
      // «Cobrada»: today; «Sin fecha» gives it back
      await hasta(() => coFila(f1.id).querySelector('[data-co="cobrada"]'), 2000, '«Cobrada»'); coFila(f1.id).querySelector('[data-co="cobrada"]').click();
      await hasta(() => M.cobros.ver(CLIENTE)[0].cobrada === '2026-10-01', 2000, 'cobrada hoy');
      ok(!coFila(f1.id).querySelector('[data-co="cobrada"]') && /cobrada el 1 oct/.test(coFila(f1.id).textContent.replace(/\u00a0/g, ' ')), 'la fila no dice cobrada');   // su fecha sin partir (D-375), a propósito
      coCambiar(q(`tr.co-det[data-id="${f1.id}"] [data-k="cobrada"]`), ''); await hasta(() => !M.cobros.ver(CLIENTE)[0].cobrada, 2000, 'sin fecha de cobro');
      // the right click: «Borrar factura», with «Deshacer»
      coFila(f1.id).dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 })); await espera(40);
      const mi = await hasta(() => q('.pp-menu button[data-a="co-borrar"]'), 2000, '«Borrar factura» en el clic derecho'); igual(mi.textContent, 'Borrar factura', 'el texto del menú'); mi.click();
      await hasta(() => !M.cobros.ver(CLIENTE).length, 2000, 'borrada'); ok(!coFila(f1.id), 'la fila sigue');
      (await hasta(deshacer, 2000, '«Deshacer» del borrado')).click(); await hasta(() => M.cobros.ver(CLIENTE).length === 1 && M.cobros.ver(CLIENTE)[0].pdf === pid, 3000, 'devuelta con su PDF');
      igual(await shaDe((await M._in.idbGet('cfacturas', pid)).blob), h0, 'los bytes del PDF tras deshacer el borrado');
      // no side scrolling: long values at 1400 and stacked rows at 700
      await M.cobros.cargar([{ id: 'co2-largo', cliente: CLIENTE, periodo: '2025-09', importe: 12500.5, factura: 'T-2025-0001', emitida: '2025-09-15', vence: '2025-09-25' }]); await espera(80);
      const sinLado = m => { const k = q('.detail .card'), c = q('.co'), t = q('.co-t'); ok(k.scrollWidth <= k.clientWidth + 1 && (!t || t.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1), m + ': ' + json({ card: [k.clientWidth, k.scrollWidth], t: t && Math.round(t.getBoundingClientRect().right), c: Math.round(c.getBoundingClientRect().right) })); };
      sinLado('se desliza a lo ancho');
      const fr = $('mesa'), w0 = fr.style.width;
      try {
        fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); await espera(200);
        ok(W.getComputedStyle(q('.co-t thead')).display === 'none' && W.getComputedStyle(coFila(f1.id)).display === 'grid', 'a 720 px la tabla no pasa a filas apiladas');
        sinLado('a 720 px se desliza a lo ancho');
      } finally { fr.style.width = w0; await hasta(() => W.innerWidth > 720, 3000, 'la ventana ancha'); }
      M._in.closeDetail();
      // a client with invoices and no months: «no se puede eliminar»
      await M.cobros.cargar([{ id: 'co2-b', cliente: CLIENTE2, periodo: '2026-10', importe: 1 }]);
      await coFicha(CLIENTE2, 'datos'); ok(!q('[data-act="delclient"]') && /Tiene 1 factura: no se puede eliminar/.test(q('.detail .row').textContent), 'un cliente con facturas se puede eliminar');
      M._in.closeDetail();
    } finally { M._in.closeDetail(); paginaCerrada(); }
  });
  prueba('CO3', 'Cobros en la página personal (D-235): cada bloque lleva la línea de su cobro más urgente (retrasada, en rojo, antes que pendiente; pendiente antes que sin emitir, también el mes en curso de un cliente con cuota; todo cobrado, la última con su fecha) y su clic abre «Cobros» sin abrir el tablero; un esporádico también, con su ficha; la cabecera de Clientes suma lo cobrado este mes y lo pendiente (sin lo que está sin emitir) de mensuales y esporádicos, sin cifras tabulares; se pone al día sola', async () => {
    await tablero([pub(1)]); await sinTareas();
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await seListo(); await paginaAbierta(); await ppClic('.pp-tabs [data-p="clientes"]').catch(() => {});
      await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false } }); await M.personal.render();
      const linea = () => q(`.pp-bw[data-c="${CLIENTE}"] .pp-cob`);
      ok(!linea() || linea().classList.contains('vacia'), 'una línea sin cuota ni cobros');
      // the fee alone: this month not issued yet
      await coCliente({ importe: 300, dia: 25, plazo: 10 }); await espera(80);
      await hasta(() => linea() && /Factura sin emitir · 300 €/.test(linea().textContent), 3000, 'la línea «Factura sin emitir»');
      // paid ones: the last one paid, with its date
      await M.cobros.cargar([{ id: 'c3-a', cliente: CLIENTE, periodo: '2026-11', importe: 600, factura: 'A', emitida: '2026-11-01', vence: '2026-11-11', cobrada: '2026-11-06' },
        { id: 'c3-b', cliente: CLIENTE, periodo: '2026-12', importe: 600, factura: 'B', emitida: '2026-10-01', vence: '2026-10-11', cobrada: '2026-10-08' }]);   // diciembre, pagada: la del mes que viene ya sale «sin emitir» (D-304)
      await hasta(() => /Cobrada · 600 € · 6 nov/.test(linea().textContent), 3000, 'la última cobrada con su fecha');
      // pending beats paid, retrasada beats pending; red with its icon
      await M.cobros.cargar([{ id: 'c3-c', cliente: CLIENTE, periodo: '2026-12', importe: 450, factura: 'C', emitida: '2026-11-15', vence: '2026-11-25' }]);
      await hasta(() => /Pendiente · 450 € · vence el 25 nov/.test(linea().textContent) && linea().classList.contains('pend'), 3000, 'la pendiente');
      await M.cobros.cargar([{ id: 'c3-d', cliente: CLIENTE, periodo: '2026-09', importe: 380, factura: 'D', emitida: '2026-10-26', vence: '2026-11-05' }]);
      await hasta(() => /Retrasada 15 días · 380 €/.test(linea().textContent) && linea().classList.contains('tarde'), 3000, 'la retrasada');
      igual(rgbDe(W.getComputedStyle(linea()).color).join(), rgbDe(W.getComputedStyle(q('#mesa')).getPropertyValue('--red').trim()).join(), 'la retrasada no va en rojo');
      ok(linea().querySelector('svg'), 'la línea sin su icono');
      // a sporadic one: its line and its file
      const T = M.personal._p, e = { id: T.nuevoId('es'), tipo: 'esporadico', txt: 'Esporádico C3', creada: new Date().toISOString(), at: new Date().toISOString() };
      await M._in.idbPut('tareas', e.id, e); await M.personal.render();
      const s1 = await M.sesiones._test.crear({ txt: 'Sesión C3', clase: 'foto', fecha: '2026-11-10', clientes: [e.id] });
      await M.cobros.cargar([{ id: 'c3-e', cliente: e.id, periodo: s1.id, importe: 350, factura: 'E', emitida: '2026-11-10', vence: '2026-11-10', cobrada: '2026-11-10' }]);
      // the sums: paid in November (600 + 350) and pending of any month (450 + 380); not issued yet doesn't count
      const ing = () => q('.pp-clientes .pp-ing');
      await hasta(() => ing() && /950 € cobrado/.test(ing().textContent) && /830 € pendiente/.test(ing().textContent), 3000, 'las sumas de la cabecera: ' + (ing() && ing().textContent));
      igual(W.getComputedStyle(ing().querySelector('b')).fontVariantNumeric, 'normal', 'las cifras de la cabecera son tabulares');
      // the sporadic block's line, and the sums whatever the selector
      await ppClic('[data-pp="cvista"][data-v="esporadicos"]');
      const le = await hasta(() => q(`.pp-bw[data-c="${e.id}"] [data-pp="cobro"]`), 3000, 'la línea del esporádico'); ok(/^Cobrado 350 €· 10 nov$/.test(le.textContent.replace(/\u00a0/g, ' ').replace(/\s+·/, '·')), 'la línea del esporádico: ' + le.textContent);   // al día a propósito: su casilla «Cobrado» (D-786)
      ok(/950 € cobrado/.test(ing().textContent), 'las sumas cambian con el selector');
      le.click(); await espera(300);
      ok(q(`.pp .pp-ep[data-esp="${e.id}"]`) && q('.pp-ep-cob').contains(D.activeElement), 'el clic en la línea del esporádico no abre su página por «Cobros»');   // su página desde la 4.60 (D-377, a propósito)
      M.personal._p.salirEsp(false); await espera(120);
      // the monthly line opens «Cobros», over the page, without its board; the block still opens its board
      await ppClic('[data-pp="cvista"][data-v="mensuales"]');
      const cur0 = M._in.curClient; M.personal.cerrar(); await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false } }); await M.personal.render();
      linea().click(); await hasta(() => q('.detail[data-dlg="editclient"] #ecp-cobros:not([hidden])'), 3000, '«Cobros» al pulsar la línea');
      ok(M.personal.abierta() && M._in.curClient === cur0, 'la línea abre el tablero');
      M._in.closeDetail();
      ok(q(`.tj[data-c="${CLIENTE}"] .tj-b[data-pp="cliente"]`), 'la tarjeta ya no es su botón');
      // up to date on its own: an invoice paid elsewhere (MESA.cobros)
      await M.cobros.cargar([{ id: 'c3-d', cliente: CLIENTE, periodo: '2026-09', importe: 380, factura: 'D', emitida: '2026-10-26', vence: '2026-11-05', cobrada: '2026-11-20', at: new Date(Date.now() + 1000).toISOString() }]);
      await hasta(() => /Pendiente · 450 €/.test(linea().textContent), 3000, 'la línea no se pone al día');
    } finally { M._in.closeDetail(); try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); relojVuelve(); await sinTareas(); }
  });
  prueba('CO4', 'Una factura retrasada en Avisos (D-236): una línea más de «Se ha pasado», tintada de rojo como lo no programado, con el euro, la fecha de vencimiento en rojo, «Factura nº · importe», el cliente y «Retrasada N días · sin cobrar»; cuenta en la cifra «Se ha pasado» (cinco cifras, sin sexta); el interruptor «Tareas» no la oculta; su clic abre «Cobros»; pagada, se va', async () => {
    await tablero([pub(1)]); await sinTareas();
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false }, avTareas: false }); await M.personal.render();
      const n0 = ppCifras().pasado;
      await M.cobros.cargar([{ id: 'c4-a', cliente: CLIENTE, periodo: '2026-10', importe: 380, factura: '2026-028', emitida: '2026-10-26', vence: '2026-11-05' },
        { id: 'c4-b', cliente: CLIENTE, periodo: '2026-11', importe: 450, factura: '2026-031', emitida: '2026-11-15', vence: '2026-11-25' }]);
      const lin = () => q('.pp-grupo[data-cat="pasado"] .pp-av[data-pp="cobro"][data-id="c4-a"]');
      const l = await hasta(lin, 3000, 'la línea de la factura retrasada');
      ok(!q('.pp-av[data-pp="cobro"][data-id="c4-b"]'), 'una pendiente sale en Avisos');
      igual(ppCifras().pasado, n0 + 1, 'no cuenta en «Se ha pasado»'); igual(qa('.pp-cifra').length, 5, 'una sexta cifra');
      ok(l.classList.contains('sinprog') && /Factura 2026-028 · 380 €/.test(l.querySelector('.pp-nm b').textContent) && new RegExp(NOMBRE).test(l.querySelector('.pp-nm i').textContent), 'la línea no dice su factura, importe y cliente: ' + l.textContent);
      igual(l.querySelector('.pp-est').textContent, 'Retrasada 15 días · sin cobrar', 'su estado');
      ok(l.querySelector('.pp-cu.rojo') && /5 nov/.test(l.querySelector('.pp-cu').textContent), 'la fecha de vencimiento en rojo');
      ok(l.querySelector('.pp-afoto.vacia svg'), 'sin el euro');
      const cs = W.getComputedStyle(l), red = W.getComputedStyle(q('#mesa')).getPropertyValue('--red-soft').trim();
      igual(rgbDe(cs.backgroundColor).join(), rgbDe(red).join(), 'la fila no va tintada de rojo');
      // the switch «Tareas» doesn't hide it
      await M.personal.set({ avTareas: true }); await M.personal.render(); ok(lin(), 'con «Tareas» encendido no sale');
      await M.personal.set({ avTareas: false }); await M.personal.render(); ok(lin(), 'con «Tareas» apagado no sale');
      // the figure «Se ha pasado» filters it in
      await ppClic('.pp-cifra[data-k="pasado"]'); ok(lin(), 'con el filtro «Se ha pasado» no sale'); await ppClic('.pp-cifra[data-k="pasado"]');
      // its click opens «Cobros»
      lin().click(); await hasta(() => q('.detail[data-dlg="editclient"] #ecp-cobros:not([hidden])'), 3000, '«Cobros» al pulsar la línea'); M._in.closeDetail();
      // paid, it goes
      await M.cobros.cargar([{ id: 'c4-a', cliente: CLIENTE, periodo: '2026-10', importe: 380, factura: '2026-028', emitida: '2026-10-26', vence: '2026-11-05', cobrada: '2026-11-20', at: new Date(Date.now() + 1000).toISOString() }]);
      await hasta(() => !lin(), 3000, 'que se vaya al cobrarla'); igual(ppCifras().pasado, n0, 'sigue contando');
    } finally { M._in.closeDetail(); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });
  prueba('CO5', '«Tus pagos» en la «Vista cliente» (D-237): arriba de la columna derecha, «Tus pagos · <cuota> al mes», «Pendiente de pago <suma> · N vencida(s)» en rojo, lo que falta por pagar primero (lo más antiguo arriba) y las tres últimas pagadas, «Ver las anteriores (N)» y «La de <mes> se emite el <día>»; cada factura con su estado y, con PDF, su botón de descarga, que funciona en la vista; no cambia con el mes; sin cuota ni cobros, no sale; solo lo de ese cliente: ni otro cliente ni las sumas de Kevin', async () => {
    await tablero([pub(1)]);
    await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
    relojEn('2026-11-20T10:00:00+01:00');
    const lado = () => q('.main > .vc-lado [data-vc="pagos"]');
    try {
      await hasta(() => M.cobrosUI, 8000, 'cobros.js');
      await vistaCliente(true); await espera(60); ok(!lado(), 'sale sin cuota ni cobros');
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      const L = [['2026-04', '2026-012', '2026-04-22'], ['2026-05', '2026-013', '2026-05-21'], ['2026-06', '2026-014', '2026-06-23'], ['2026-07', '2026-015', '2026-07-22'], ['2026-08', '2026-018', '2026-08-22'], ['2026-09', '2026-022', '2026-09-23']]
        .map(([m, n, c]) => ({ id: 'c5-' + m, cliente: CLIENTE, periodo: m, importe: 450, factura: n, emitida: m + '-15', vence: m + '-25', cobrada: c }));
      L.push({ id: 'c5-oct', cliente: CLIENTE, periodo: '2026-10', importe: 450, factura: '2026-027', emitida: '2026-10-26', vence: '2026-11-05' });
      L.push({ id: 'c5-nov', cliente: CLIENTE, periodo: '2026-11', importe: 380.5, factura: '2026-031', emitida: '2026-11-15', vence: '2026-11-25' });
      L.push({ id: 'c5-otro', cliente: CLIENTE2, periodo: '2026-11', importe: 999, factura: 'OTRO-1', emitida: '2026-11-01', vence: '2026-11-02' });
      ok((await M.cobros.cargar(L)).ok, 'cargar');
      const pdf = new W.Blob(['%PDF-1.4\n% c5\n' + 'z'.repeat(3000)], { type: 'application/pdf' }), h0 = await shaDe(pdf);
      for (const x of L) if (x.id !== 'c5-nov') await M.cobros.adjuntar(x.id, pdf, x.factura + '.pdf');
      M._in.render(); await espera(80);
      const p = await hasta(lado, 3000, '«Tus pagos»');
      igual(q('.main > .vc-lado').firstElementChild, p, '«Tus pagos» no va arriba de la columna');
      igual(p.querySelector('.co-vh').textContent, 'Tus pagos 450 € al mes', 'el título');
      igual(p.querySelector('.co-vp').textContent.replace(/\s+/g, ' ').trim(), 'Pendiente de pago 830,50 € · 1 vencida', 'lo pendiente');
      igual(rgbDe(W.getComputedStyle(p.querySelector('.co-vp .rojo')).color).join(), rgbDe(W.getComputedStyle(q('#mesa')).getPropertyValue('--red').trim()).join(), '«vencida» no va en rojo');
      const lis = () => [...p.querySelectorAll('.co-vl li')].map(li => [li.querySelector('.m').textContent, li.querySelector('.n').textContent, li.querySelector('.co-ce').textContent, li.querySelector('.co-ce').className.replace('co-ce ', ''), !!li.querySelector('.co-dw')]);
      igual(lis(), [['Octubre · 450 €', 'Factura 2026-027 · venció el 5 nov', 'Pendiente', 'rojo', true], ['Noviembre · 380,50 €', 'Factura 2026-031 · vence el 25 nov', 'Pendiente', 'pend', false],
        ['Septiembre · 450 €', 'Factura 2026-022 · pagada el 23 sep', 'Pagada', 'ok', true], ['Agosto · 450 €', 'Factura 2026-018 · pagada el 22 ago', 'Pagada', 'ok', true], ['Julio · 450 €', 'Factura 2026-015 · pagada el 22 jul', 'Pagada', 'ok', true]], 'las líneas y su orden');
      const dw = p.querySelector('.co-dw'); igual([dw.title, dw.getAttribute('aria-label')], ['Descargar la factura 2026-027 (PDF)', 'Descargar la factura 2026-027 (PDF)'], 'el botón de descarga');
      cerca(dw.getBoundingClientRect().width, 32, 0.5, 'el botón de descarga no mide 32 px');
      igual(p.querySelector('.co-vprox').textContent, 'Próxima factura, el 15 dic', 'la próxima');   // «Próxima factura» (D-311), a propósito;   // por su fecha, sin nombrar el mes (D-308); la de diciembre se emite en diciembre (D-309), a propósito
      // «Ver las anteriores (3)»
      const ver = p.querySelector('[data-co="ver-ant"]'); igual([ver.textContent, ver.getAttribute('aria-expanded')], ['Ver las anteriores (3)', 'false'], '«Ver las anteriores»');
      ver.click(); await espera(80); igual(lado().querySelectorAll('.co-vl li').length, 8, 'no despliega las anteriores');
      ok(D.activeElement === lado().querySelector('[data-co="ver-ant"]'), 'el foco no sigue en su botón');
      lado().querySelector('[data-co="ver-ant"]').click(); await espera(80); igual(lado().querySelectorAll('.co-vl li').length, 5, 'no las vuelve a plegar');
      // download, in the vista cliente
      const got = await conDescarga(async cap => { lado().querySelector('.co-dw').click(); await hasta(() => cap(), 3000, 'la descarga'); });
      ok(got && got.name === 'Factura 2026-027.pdf', 'el nombre del PDF descargado: ' + (got && got.name)); igual(await shaDe(got.blob), h0, 'los bytes del PDF descargado');
      // it doesn't change with the month
      const p0 = lado(), html0 = p0.innerHTML; const sig = q('.side > .cal .cnav button:not(:disabled):last-child'); if (sig) { sig.click(); await espera(80); }
      ok(lado() === p0 && lado().innerHTML === html0, 'cambia con el mes');
      // only this client's: no other client, nor Kevin's sums, anywhere visible (text, title, aria-label, alt)
      const vis = [...D.querySelectorAll('#mesa *')].filter(e => e.getClientRects().length && W.getComputedStyle(e).visibility !== 'hidden');
      const todo = vis.map(e => [e.childNodes.length && [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join(''), e.getAttribute('title'), e.getAttribute('aria-label'), e.getAttribute('alt')].filter(Boolean).join(' ')).join(' | ');
      for (const x of [NOMBRE2, 'OTRO-1', '999', 'cobrado', 'Cobrada', 'Retrasada']) ok(!todo.includes(x), `en «Vista cliente» se ve «${x}»`);
      // my view: nothing of it
      await vistaCliente(false); ok(!lado() || !lado().getClientRects().length, 'sale en mi vista');
      // without a fee nor invoices: nothing
      await vistaCliente(true); await M._test.cobBorrarTodo(); M._in.render(); await espera(80); ok(!lado(), 'sale sin cuota ni cobros');
    } finally { relojVuelve(); await vistaCliente(false); }
  });
  prueba('CO6', 'Cobros de un esporádico (D-234): su ficha lleva «Cobros», un cobro por sesión y cliente con el nombre de la sesión, «+ Cobro» eligiendo entre sus sesiones sin cobro; se pinta en su sitio sin quitar el foco; «Pasar a mensual» se lleva sus cobros; «Borrar esporádico» se apaga con cobros', async () => {
    await tablero([pub(1)]); await sinTareas();
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await seListo(); await paginaAbierta(); await hasta(() => M.cobrosUI, 8000, 'cobros.js');
      const T = M.personal._p, e = { id: T.nuevoId('es'), tipo: 'esporadico', txt: 'Esporádico C6', creada: '2026-06-02T10:00:00.000Z', at: new Date().toISOString() };
      await M._in.idbPut('tareas', e.id, e); await M.personal.render();
      const s1 = await M.sesiones._test.crear({ txt: 'Boda en la cala', clase: 'foto', fecha: '2026-11-10', clientes: [e.id] });
      const s2 = await M.sesiones._test.crear({ txt: 'Retratos', clase: 'foto', fecha: '2026-11-12', clientes: [e.id, CLIENTE] });
      ok(T.menuEsp(e.id)[0][3], '«Borrar esporádico» con sesiones se pulsa');
      T.abrirCard(e.id); const ficha = await hasta(() => q('.pp .pp-ep'), 3000, 'su página');   // su página desde la 4.60 (D-377, a propósito)
      const sec = await hasta(() => ficha.querySelector('.pp-ep-cob'), 3000, 'su sección «Cobros»');
      ok(/Aún sin cobros/.test(sec.textContent), 'sin cobros no lo dice');
      // «+ Cobro»: its sessions without one
      sec.querySelector('[data-co="nuevo-ses"]').click();
      const items = await hasta(() => qa('.pp-menu button[data-a]').length ? qa('.pp-menu button[data-a]') : null, 2000, 'el menú de sus sesiones');
      igual(items.map(b => b.dataset.a).filter(a => a !== '__libre').sort(), [s1.id, s2.id].sort(), 'el menú no ofrece sus sesiones');   // y «Otro concepto…» (D-377)
      items.find(b => b.dataset.a === s1.id).click();
      await hasta(() => M.cobros.ver(e.id).length === 1, 3000, 'el cobro nuevo');
      const c1 = M.cobros.ver(e.id)[0]; igual([c1.periodo, c1.concepto, c1.estado, c1.importe], [s1.id, 'Boda en la cala', 'sinemitir', 0], 'el cobro nuevo de la sesión');
      const imp = await hasta(() => q(`.pp-ep-cob tr.co-f[data-id="${c1.id}"] [data-co="imp"]`), 2000, 'su fila');
      await hasta(() => D.activeElement === imp, 2000, 'el foco en su importe');
      // writing in it: the file draws itself in place and the focus stays
      coCambiar(imp, '350'); await hasta(() => M.cobros.ver(e.id)[0].base === 350, 2000, 'el importe');   // su base, con el 21 %, desde la 4.59 (D-374), a propósito await espera(80);
      ok(q('.pp .pp-ep') === ficha && D.activeElement === imp, 'su página se vuelve a crear o pierde el foco');
      ok(/Boda en la cala/.test((q(`tr.co-f[data-id="${c1.id}"] .co-m [data-co="con"]`) || {}).value), 'la fila no dice su sesión');   // al día a propósito: su concepto se escribe en la fila (D-525)
      // one per session and client: «+ Cobro» offers only the other one
      q('.pp-ep-cob [data-co="nuevo-ses"]').click(); const it2 = await hasta(() => qa('.pp-menu button[data-a]').length ? qa('.pp-menu button[data-a]') : null, 2000, 'el menú');
      igual(it2.map(b => b.dataset.a), [s2.id, '__libre'], 'una sesión con cobro se ofrece otra vez'); T.cerrarMenu();
      ok((await M.cobros.cargar([{ cliente: e.id, periodo: s1.id, importe: 1 }])).error, 'cargar deja dos cobros de una sesión y un cliente');
      ok((await M.cobros.cargar([{ cliente: CLIENTE, periodo: s2.id, importe: 200 }])).ok, 'el otro cliente de una sesión compartida no tiene su cobro');
      // «Borrar esporádico» is off with payments (sessions and tasks aside)
      ok(T.menuEsp(e.id)[0][3] && /cobros/.test(T.menuEsp(e.id)[0][4]), '«Borrar esporádico» con cobros se pulsa');
      T.cerrarCard(true); await espera(200);
      // «Pasar a mensual» takes its payments
      const e2 = { id: T.nuevoId('es'), tipo: 'esporadico', txt: 'Pasa C6', creada: '2026-06-02T10:00:00.000Z', at: new Date().toISOString() };
      await M._in.idbPut('tareas', e2.id, e2); await M.personal.render();
      const s3 = await M.sesiones._test.crear({ txt: 'Sesión que pasa', clase: 'foto', fecha: '2026-11-05', clientes: [e2.id] });
      await M.cobros.cargar([{ id: 'c6-p', cliente: e2.id, periodo: s3.id, importe: 500, emitida: '2026-11-05', vence: '2026-11-15' }]);
      T.abrirCard(e2.id); await hasta(() => q(`.pp-ep[data-esp="${e2.id}"]`), 3000, 'la página que pasa');
      q('[data-pp="ep-mas"]').click(); await espera(40); q('.pp-menu button[data-a="pasar"]').click(); await espera(40); (await hasta(() => q('.detail [data-pp-pasar]'), 2000, 'la confirmación')).click();
      const nuevo = await hasta(() => M._in.CL.find(c => c.name === 'Pasa C6'), 4000, 'el cliente mensual');
      try {
        await hasta(() => (M.cobros.ver(nuevo.id)[0] || {}).id === 'c6-p', 3000, 'su cobro en el mensual');
        // the monthly one keeps its id (D-378, on purpose): its payment is that client's, once, and the sporadic is gone
        const ex = await M._in.idbGet('tareas', e2.id);
        igual([nuevo.id, M.cobros.ver(nuevo.id).length, !ex || !!ex.pasado], [e2.id, 1, true], 'el mensual no conserva su id o el cobro se queda en el esporádico');
      } finally { await M._test.cobBorrarTodo(); await M.removeClient(nuevo.id); }
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } M._in.closeDetail(); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });
  prueba('CO7', 'Cobros, contraste (D-232 a D-237): los estados de Kevin («Cobrada», «Pendiente», «Retrasada N días», «Sin emitir») y del cliente («Pagada», «Pendiente», vencida), las fechas, la línea de cada bloque, la de Avisos y lo pendiente de «Tus pagos», de 4,5:1 o más sobre su fondo, en claro y en oscuro', async () => {
    await tablero([pub(1)]); await sinTareas();
    relojEn('2026-11-20T10:00:00+01:00');
    const fondo = e => { for (let x = e; x; x = x.parentElement) { const b = W.getComputedStyle(x).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; } return W.getComputedStyle(D.body).backgroundColor; };
    const mide = (sel, que) => { const l = qa(sel); ok(l.length, 'no está ' + sel); return l.map(e => [que + ' ' + sel, +contraste(W.getComputedStyle(e).color, fondo(e)).toFixed(2)]); };
    const tema0 = D.documentElement.dataset.theme;
    try {
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      await M.cobros.cargar([{ id: 'c7-a', cliente: CLIENTE, periodo: '2026-09', importe: 450, factura: 'A', emitida: '2026-09-15', vence: '2026-09-25', cobrada: '2026-09-23' },
        { id: 'c7-b', cliente: CLIENTE, periodo: '2026-10', importe: 450, factura: 'B', emitida: '2026-10-15', vence: '2026-10-25' },
        { id: 'c7-c', cliente: CLIENTE, periodo: '2026-11', importe: 450, factura: 'C', emitida: '2026-11-15', vence: '2026-11-25' },
        { id: 'c7-d', cliente: CLIENTE, periodo: '2026-12', importe: 450, factura: 'D', emitida: '2026-12-15', vence: '2026-12-25' }]);
      const malos = [];
      for (const tema of ['claro', 'oscuro']) {
        if (tema === 'oscuro') D.documentElement.dataset.theme = 'dark'; else delete D.documentElement.dataset.theme;
        await espera(60);
        await coFicha(CLIENTE, 'cobros'); await espera(60);
        const m1 = [...mide('.co-e.ok', tema), ...mide('.co-e.pend', tema), ...mide('.co-e.tarde', tema), ...mide('.co-e.sin', tema), ...mide('.co-fe', tema), ...mide('.co-mas', tema), ...mide('.co-t th', tema)];
        M._in.closeDetail();
        await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false } }); await M.personal.render();
        const m2 = [...mide(`.pp-bw[data-c="${CLIENTE}"] .pp-cob`, tema), ...mide('.pp-ing', tema), ...mide('.pp-av[data-pp="cobro"] .pp-est', tema), ...mide('.pp-av[data-pp="cobro"] .pp-cu', tema)];
        paginaCerrada(); await vistaCliente(true); M._in.render(); await espera(80);
        const m3 = [...mide('.co-ce.ok', tema), ...mide('.co-ce.pend', tema), ...mide('.co-ce.rojo', tema), ...mide('.co-vp', tema), ...mide('.co-vp .rojo', tema), ...mide('.co-vl .n', tema), ...mide('.co-vh span', tema), ...mide('.co-vprox', tema)];
        await vistaCliente(false);
        malos.push(...[...m1, ...m2, ...m3].filter(x => x[1] < 4.5));
      }
      igual(malos, [], 'contraste por debajo de 4,5:1');
    } finally { if (tema0) D.documentElement.dataset.theme = tema0; else delete D.documentElement.dataset.theme; M._in.closeDetail(); paginaCerrada(); await vistaCliente(false); relojVuelve(); await sinTareas(); }
  });
  prueba('CO8', 'Arreglos de la revisión funcional de los cobros (D-232 a D-237): un PDF soltado sobre otro deja «PDF sustituido» con «Deshacer» (mismos bytes); lo editado mientras se guarda un PDF no se pierde; importar un archivo que nombra un PDF que no trae conserva el de aquí, y uno perdido aquí vuelve del archivo; las sumas no cuentan cobros de un cliente que ya no existe; una fila que se escribe no cambia de sitio; una fecha imposible o una cuota rara en un archivo no entran; `at` en ISO; un cobro con solo «Vence» cuenta; Esc en un campo de la ficha de un esporádico lo devuelve y no la cierra', async () => {
    await tablero([pub(1)]); await sinTareas();
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI, 8000, 'cobros.js');
      await M.cobros.cargar([{ id: 'c8-a', cliente: CLIENTE, periodo: '2026-10', importe: 100, factura: 'A', emitida: '2026-10-15', vence: '2026-10-25' }]);
      const pA = new W.File(['%PDF-1.4\n% a\n' + 'a'.repeat(3000)], 'a.pdf', { type: 'application/pdf' }), hA = await shaDe(pA);
      ok((await M.cobros.adjuntar('c8-a', pA, 'a.pdf')).ok, 'adjuntar A');
      const idA = M.cobros.ver(CLIENTE)[0].pdf;
      // a PDF dropped over another: «PDF sustituido» and «Deshacer» brings the first one back, the same bytes
      await coFicha(CLIENTE, 'cobros');
      await coSoltar(coFila('c8-a'), new W.File(['%PDF-1.4\n% b\n' + 'b'.repeat(3000)], 'b.pdf', { type: 'application/pdf' }));
      await hasta(() => M.cobros.ver(CLIENTE)[0].pdf && M.cobros.ver(CLIENTE)[0].pdf !== idA, 3000, 'el PDF sustituido');
      const des = await hasta(() => [...qa('.toasts .toast')].find(x => /PDF sustituido/.test(x.textContent)), 2000, '«PDF sustituido»');
      des.querySelector('button').click(); await hasta(() => M.cobros.ver(CLIENTE)[0].pdf === idA, 3000, 'el primero de vuelta');
      igual(await shaDe((await M._in.idbGet('cfacturas', idA)).blob), hA, 'los bytes del PDF devuelto');
      M._in.closeDetail();
      // an edit while a big PDF is written stays
      const grande = new W.Blob(['%PDF-1.4\n' + 'g'.repeat(9 * 1024 * 1024)], { type: 'application/pdf' });
      const pr = M.cobros.adjuntar('c8-a', grande, 'g.pdf'); await espera(5);
      await CB().parche('c8-a', { factura: 'NUEVO' }); await pr;
      const r1 = M.cobros.ver(CLIENTE)[0]; ok(r1.factura === 'NUEVO' && r1.pdf && r1.pdf !== idA, 'lo editado mientras se guardaba el PDF se pierde: ' + json([r1.factura, r1.pdf]));
      // import: a file that names a PDF it doesn't bring keeps the one here
      const pdfAqui = r1.pdf, d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      const raro = JSON.parse(JSON.stringify(d)); raro.cfacturas = []; raro.cobros = raro.cobros.map(c => c.id === 'c8-a' ? { ...c, pdf: 'cf-no-viene', importe: 101, at: new Date(Date.now() + 60000).toISOString() } : c);
      let x = await M.importData(raro, { confirm: false }); ok(x && x.ok, 'importar');
      const r2 = M.cobros.ver(CLIENTE)[0]; igual([r2.importe, r2.pdf], [101, pdfAqui], 'la factura se queda sin el PDF de aquí');
      ok(await M._in.idbGet('cfacturas', pdfAqui), 'el PDF de aquí se borra');
      // a PDF lost here comes back from the file
      await M._in.idbDel('cfacturas', pdfAqui);
      x = await M.importData(d, { confirm: false }); ok(x && x.ok, 'importar otra vez');
      ok(await M._in.idbGet('cfacturas', pdfAqui), 'el PDF perdido aquí no vuelve del archivo');
      // the sums leave out a client that doesn't exist
      await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false } }); await M.personal.render();
      const suma0 = (q('.pp-clientes .pp-ing') || {}).textContent || '';
      await M._in.idbPut('cobros', 'c8-huerfano', { id: 'c8-huerfano', cliente: 'nadie-c8', periodo: '2026-10', importe: 999, factura: '', emitida: '2026-10-01', vence: '2026-12-01', cobrada: '', pdf: '', at: new Date().toISOString() }); await CB().leer(true);
      await M.personal.render();
      igual((q('.pp-clientes .pp-ing') || {}).textContent || '', suma0, 'las sumas cuentan un cobro de un cliente que no existe');
      paginaCerrada(); await M._in.idbDel('cobros', 'c8-huerfano'); await CB().leer(true);
      // a stable order: writing a row without dates doesn't move it
      const T = M.personal._p, e = { id: T.nuevoId('es'), tipo: 'esporadico', txt: 'Esporádico C8', creada: new Date().toISOString(), at: new Date().toISOString() };
      await M._in.idbPut('tareas', e.id, e);
      const s1 = await M.sesiones._test.crear({ txt: 'S1', clase: 'foto', fecha: '2026-11-01', clientes: [e.id] }), s2 = await M.sesiones._test.crear({ txt: 'S2', clase: 'foto', fecha: '2026-11-02', clientes: [e.id] });
      await M.cobros.cargar([{ id: 'c8-x1', cliente: e.id, periodo: s1.id, importe: 0 }, { id: 'c8-x2', cliente: e.id, periodo: s2.id, importe: 0 }]);
      const orden0 = M.cobros.ver(e.id).map(r => r.id); await CB().parche(orden0[1], { importe: 5 });
      igual(M.cobros.ver(e.id).map(r => r.id), orden0, 'una fila escrita cambia de sitio');
      // Esc in a field of the sporadic client's file: back to what is saved, the file stays
      await paginaAbierta(); T.abrirCard(e.id); await hasta(() => q('.pp-ep-cob tr.co-f'), 3000, 'su página con sus cobros');   // su página desde la 4.60 (D-377, a propósito)
      const inp = q(`.pp-ep-cob tr.co-f[data-id="${orden0[1]}"] [data-co="imp"]`); inp.focus(); inp.value = '77';
      inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await espera(150);
      ok(q('.pp .pp-ep') && inp.value === '5 €', 'Esc en un campo de su página la cierra o no lo devuelve: ' + inp.value);
      T.cerrarCard(true); paginaCerrada();
      // a file with an impossible date, or a strange fee, is refused whole
      const malo = JSON.parse(JSON.stringify(d)); malo.cobros[0] = { ...malo.cobros[0], emitida: '2026-13-01' };
      ok((await M.importData(malo, { confirm: false })).error, 'entra una fecha imposible');
      const malo2 = JSON.parse(JSON.stringify(d)); malo2.clients.find(c => c.id === CLIENTE).cuota = { importe: 1, dia: '<b>x</b>', plazo: 1 };
      ok((await M.importData(malo2, { confirm: false })).error, 'entra una cuota con un día que no es un número');
      // `at` as ISO; only «Vence» counts as issued
      await M.cobros.cargar([{ id: 'c8-at', cliente: CLIENTE, periodo: '2026-08', importe: 1, vence: '2026-11-10', at: 'Tue Nov 10 2026 10:00:00 GMT+0100' }]);
      const ra = M.cobros.ver(CLIENTE).find(r => r.id === 'c8-at'); igual(ra.at, '2026-11-10T09:00:00.000Z', '`at` no queda en ISO');
      igual([ra.estado, ra.diasRetraso], ['retrasada', 10], 'un cobro con solo «Vence» no cuenta');
    } finally { M._in.closeDetail(); try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); relojVuelve(); await sinTareas(); }
  });
  prueba('CO9', 'Arreglos de la revisión de dibujo de los cobros (D-233 a D-237): «Editar cliente» no salta al cambiar de pestaña ni al añadir una factura; en oscuro los separadores de la tabla se ven; las sumas de la cabecera van aparte del selector; la × de los PDF forma columna; en «Tus pagos» una fecha no se parte y el año no se repite; «+ Cobro» como «+ Sesión»; la línea de un bloque se ilumina sola', async () => {
    await tablero([pub(1)]); await sinTareas();
    relojEn('2026-11-20T10:00:00+01:00');
    const tema0 = D.documentElement.dataset.theme;
    try {
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      const L = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11'].map((m, i) => ({ id: 'c9-' + m, cliente: CLIENTE, periodo: m, importe: 450, factura: 'F-' + i, emitida: m + '-15', vence: m + '-25', cobrada: i < 4 ? m + '-22' : '' }));
      L.push({ id: 'c9-ene', cliente: CLIENTE, periodo: '2027-01', importe: 450, factura: 'F-9', emitida: '2027-01-15', vence: '2027-01-25' });
      await M.cobros.cargar(L); for (const x of L.slice(0, 4)) await M.cobros.adjuntar(x.id, new W.Blob(['%PDF-1.4\n' + x.id], { type: 'application/pdf' }), x.factura + '.pdf');
      // the dialog doesn't jump: its tabs stay where they were
      await coFicha(CLIENTE, 'datos'); const y0 = q('.ectab').getBoundingClientRect().top;
      q('.ectab[data-t="cobros"]').click(); await espera(60); cerca(q('.ectab').getBoundingClientRect().top, y0, 0.5, 'las pestañas saltan al pasar a «Cobros»');
      // the ×s of the PDFs in one column
      const xs = qa('.co-t .co-x').map(b => Math.round(b.getBoundingClientRect().left)); ok(xs.length >= 3 && new Set(xs).size === 1, 'la × no forma columna: ' + json(xs));
      // in dark, the table's separators show on the dialog's card
      D.documentElement.dataset.theme = 'dark'; await espera(60);
      const td = q('.co-t tr.co-f + tr.co-f td') || qa('.co-t tr.co-f td')[8], card = q('.detail .card');
      ok(contraste(W.getComputedStyle(td).borderTopColor, W.getComputedStyle(card).backgroundColor) > 1.15, 'en oscuro los separadores no se ven');
      delete D.documentElement.dataset.theme; if (tema0) D.documentElement.dataset.theme = tema0;
      M._in.closeDetail();
      // the sums apart from the selector
      await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false } }); await M.personal.render();
      const ing = q('.pp-clientes .pp-ing'); ok(ing && !ing.closest('.pp-phl') && ing.parentElement.classList.contains('pp-phr'), 'las sumas van pegadas al selector');
      // the line of a block lights alone
      ok(!deRegla(/\.pp-bw:hover/, 'background') && deRegla(/\.pp-cob:hover/, 'background'), 'al pasar por la línea se ilumina el bloque');
      paginaCerrada();
      // «Tus pagos»: a date never split, no year twice
      await vistaCliente(true); M._in.render(); await espera(80);
      ok(qa('.co-vl .n .co-nw').length && qa('.co-vl .n .co-nw').every(e => W.getComputedStyle(e).whiteSpace === 'nowrap'), 'una fecha se parte');
      const px = q('.co-vprox'); ok(px && !/2027.*2027/.test(px.textContent), 'el año se repite: ' + (px && px.textContent));
      await vistaCliente(false);
      // «+ Cobro» as «+ Sesión»
      const T = M.personal._p, e = { id: T.nuevoId('es'), tipo: 'esporadico', txt: 'Esporádico C9', creada: new Date().toISOString(), at: new Date().toISOString() };
      await M._in.idbPut('tareas', e.id, e); await paginaAbierta(); T.abrirCard(e.id); await hasta(() => q('.pp-ep-cob'), 3000, 'su página');   // D-377, a propósito
      ok(q('.pp-ep-cob [data-co="nuevo-ses"]').classList.contains('pp-cmas'), '«+ Cobro» no es como «+ Sesión»');
      T.cerrarCard(true); paginaCerrada();
    } finally { if (tema0) D.documentElement.dataset.theme = tema0; else delete D.documentElement.dataset.theme; M._in.closeDetail(); try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); await vistaCliente(false); relojVuelve(); await sinTareas(); }
  });
  prueba('CO10', 'Arreglos de la segunda ronda de los cobros (D-232 a D-237): un PDF quitado en el otro Mac se queda quitado al importar; un archivo con un `at` que no es fecha o un mes que no existe no entra; uno que solo trae un PDF perdido lo dice; dos cambios durante una lectura no pierden ninguno; «+ Cobro» apagado se ve apagado; las sumas bajan a su línea cuando no caben con «1 · 2 · 5»; la línea de un bloque con aire; en «Tus pagos» estrecho, la fecha bajo el número sin «·» colgando', async () => {
    await tablero([pub(1)]); await sinTareas();
    relojEn('2026-11-20T10:00:00+01:00');
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      await hasta(() => M.cobrosUI, 8000, 'cobros.js');
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      await M.cobros.cargar([{ id: 'c10-a', cliente: CLIENTE, periodo: '2026-10', importe: 100, factura: 'A', emitida: '2026-10-15', vence: '2026-10-25' }]);
      await M.cobros.adjuntar('c10-a', new W.Blob(['%PDF-1.4\n% c10'], { type: 'application/pdf' }), 'a.pdf');
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()), pid = M.cobros.ver(CLIENTE)[0].pdf;
      // a PDF taken away on the other Mac stays away
      const quitado = JSON.parse(JSON.stringify(d)); quitado.cobros = quitado.cobros.map(c => c.id === 'c10-a' ? { ...c, pdf: '', at: new Date(Date.now() + 60000).toISOString() } : c);
      ok((await M.importData(quitado, { confirm: false })).ok, 'importar'); igual(M.cobros.ver(CLIENTE)[0].pdf, '', 'un PDF quitado en el otro Mac vuelve');
      // a file with an `at` that isn't a date, or a month that doesn't exist, is refused; cargar too
      const malo = JSON.parse(JSON.stringify(d)); malo.cobros[0].at = 'zzz'; ok((await M.importData(malo, { confirm: false })).error, 'entra un `at` que no es fecha');
      const malo2 = JSON.parse(JSON.stringify(d)); malo2.cobros[0].periodo = '2026-13'; ok((await M.importData(malo2, { confirm: false })).error, 'entra un mes que no existe');
      ok((await M.cobros.cargar([{ cliente: CLIENTE, periodo: '2026-13', importe: 1 }])).error, 'cargar acepta un mes que no existe');
      // a file that only brings a lost PDF says so
      await M.cobros.cargar([{ id: 'c10-a', cliente: CLIENTE, periodo: '2026-10', importe: 100, factura: 'A', emitida: '2026-10-15', vence: '2026-10-25', at: new Date(Date.now() + 120000).toISOString() }]);
      await M.cobros.adjuntar('c10-a', new W.Blob(['%PDF-1.4\n% c10b'], { type: 'application/pdf' }), 'b.pdf');
      const d2 = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()), pid2 = M.cobros.ver(CLIENTE)[0].pdf;
      await M._in.idbDel('cfacturas', pid2);
      ok((await M.importData(d2, { confirm: false })).ok, 'importar el PDF perdido');
      await hasta(() => qa('.toasts .toast').some(x => /PDF de factura/.test(x.textContent)), 3000, 'que diga el PDF que vuelve');
      // two changes during a reading in course: none lost
      const lee = CB().leer(true), p1 = CB().parche('c10-a', { factura: 'G1' }), p2 = CB().parche('c10-a', { importe: 222 });
      await Promise.all([lee, p1, p2]); await CB().leer(true);
      const rr = M.cobros.ver(CLIENTE)[0], db = await M._in.idbGet('cobros', 'c10-a'); igual([rr.factura, rr.importe, db.factura, db.importe], ['G1', 222, 'G1', 222], 'un cambio se pierde');
      // «+ Cobro» off, as off
      const T = M.personal._p, e = { id: T.nuevoId('es'), tipo: 'esporadico', txt: 'Esporádico C10', creada: new Date().toISOString(), at: new Date().toISOString() };
      await M._in.idbPut('tareas', e.id, e); await paginaAbierta(); T.abrirCard(e.id); const bm = await hasta(() => q('.pp-ep-cob [data-co="nuevo-ses"]'), 3000, '«+ Cobro»');
      ok(!bm.disabled, '«+ Cobro» apagado sin sesiones');   // siempre se pulsa: un cobro libre (D-377, a propósito; antes, apagado y en --faint)
      T.salirEsp(false); T.st.cvista = 'mensuales';   // its page leaves «Esporádicos» on (D-377)
      // the sums to their own line when they don't fit with «1 · 2 · 5»; the line of a block with air
      await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false } }); await M.personal.render();
      const blq = q(`.pp-bw[data-c="${CLIENTE}"] .tj-b`), lin = q(`.pp-bw[data-c="${CLIENTE}"] .pp-cob`);   // al día a propósito: el bloque es la tarjeta (D-768)
      ok(lin && lin.querySelector('svg').getBoundingClientRect().top >= blq.getBoundingClientRect().bottom, 'la línea se mete bajo el bloque: ' + (lin && lin.querySelector('svg').getBoundingClientRect().top) + ' ' + blq.getBoundingClientRect().bottom);
      fr.style.width = '1100px'; await espera(300); await M.personal.render(); await espera(60);
      const hr = q('.pp-clientes > .pp-phr'), ing = hr.querySelector('.pp-ing'), fila = hr.querySelector('.pp-pfn'), phl = hr.querySelector('.pp-phl');
      ok(hr.getBoundingClientRect().width <= 740 ? (W.getComputedStyle(ing).order === '3' && Math.abs(fila.getBoundingClientRect().top - phl.getBoundingClientRect().top) < 12) : true, 'las sumas no bajan a su línea o «1 · 2 · 5» se cae');
      fr.style.width = w0; await espera(300); paginaCerrada();
      // «Tus pagos» narrow: the date under the number, no «·» hanging
      await vistaCliente(true); M._in.render(); await espera(80);
      const pt = q('.co-vl .co-pt'); ok(pt && W.getComputedStyle(pt).display === 'none' && W.getComputedStyle(q('.co-vl .n .co-nw')).display === 'block', 'en la columna estrecha el «·» cuelga');
      await vistaCliente(false);
    } finally { fr.style.width = w0; try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); await vistaCliente(false); relojVuelve(); await sinTareas(); }
  });

  // ---------- ajustes de la 4.24, punto 9: el porqué del mes y cómo fue el anterior (D-238 a D-240) ----------
  const IF_PQ = { partes: [{ t: 'Horario', x: 'Las fotos a las 13:00 y los reels a las 12:30.' }, { t: 'Días', x: 'Lunes, martes y jueves.' }] };
  function IF_RES(mes = '2026-10', k = 1) {
    const p = [['Foto 1.1', 'Foto', 3, 700], ['Reel 1.2', 'Reel', 7, 2100], ['Carrusel 1.3', 'Carrusel', 10, 1500], ['Reel 1.4', 'Reel', 17, 1300]].map(([nombre, tipo, d, a]) => ({ nombre, tipo, fecha: mes + '-' + String(d).padStart(2, '0'), alcance: a * k }));
    const al = p.reduce((s, x) => s + x.alcance, 0);
    return { cifras: { alcance: { valor: al, anterior: 4800 }, interacciones: { valor: 410, anterior: 380 }, guardados: { valor: 52, anterior: 40 }, publicaciones: { valor: p.length, anterior: 4 } }, posts: p, frase: 'Lo que mejor funcionó: los reels.' };
  }
  async function infPoner(rec) { await M._in.idbPut('meses', rec.cliente + '|' + rec.mes, rec); await M._in.mes.leer(true); }
  const infAbrir = v => new Promise(res => { const o = W.indexedDB.open('mesa-feed', v); o.onsuccess = () => { const x = { v: o.result.version, n: [...o.result.objectStoreNames] }; o.result.close(); res(x); }; o.onerror = () => res({ error: o.error && o.error.name }); o.onupgradeneeded = () => res({ error: 'subió' }); });

  prueba('IF1', 'El porqué y cómo fue, datos (D-238): IndexedDB 21 con «meses» (clave cliente|AAAA-MM); «⇅ Exportar» v19 los lleva → borrar → «Importar» los devuelve iguales; une por clave (gana el más reciente, también una parte quitada); importar lo mismo no trae nada; un archivo con uno dañado no entra entero; un v18 se importa; una pestaña con IndexedDB 20 no abre la base; un cliente eliminado se lleva sus meses', async () => {
    await tablero([pub(1)]);
    const st = await infAbrir(); igual(st.v, V_IDB, 'la versión de IndexedDB'); ok((st.n || []).includes('meses'), 'falta el almacén «meses»: ' + json(st.n));
    const at0 = '2026-11-01T10:00:00.000Z';
    const r1 = { cliente: CLIENTE, mes: '2026-11', porque: IF_PQ, resumen: null, at: at0 }, r2 = { cliente: CLIENTE, mes: '2026-10', porque: null, resumen: (x => ({ cifras: x.cifras, posts: x.posts, tipos: [{ tipo: 'Reel', alcance: 1700 }, { tipo: 'Carrusel', alcance: 1500 }, { tipo: 'Foto', alcance: 700 }], frase: x.frase }))(IF_RES()), at: at0 };   // as MESA.informe leaves it (importing keeps it clean)
    await infPoner(r1); await infPoner(r2);
    igual(M._in.mes.get(CLIENTE, '2026-11'), r1, 'la caché no lee lo guardado');
    let ev = 0; const on = () => ev++; D.addEventListener('mesa-meses', on);
    try {
      const blob = await M.exportAll({ returnBlob: true }), d = JSON.parse(await blob.text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      igual((d.meses || []).filter(r => r.cliente === CLIENTE).sort((a, b) => a.mes < b.mes ? -1 : 1), [r2, r1], 'el archivo no lleva los meses tal cual');
      await M._test.mesBorrarTodo(); ok(!M._in.mes.get(CLIENTE, '2026-11'), 'borrar no borra');
      ev = 0; let x = await M.importData(blob, { confirm: false }); ok(x && x.ok && x.meses === 2, 'importar no trae los meses: ' + json(x));
      igual(M._in.mes.get(CLIENTE, '2026-11'), r1, 'el porqué importado no es el exportado'); igual(await M._in.idbGet('meses', CLIENTE + '|2026-10'), r2, 'el resumen importado no es el exportado');
      ok(ev > 0, 'importar no avisa (mesa-meses)');
      x = await M.importData(blob, { confirm: false }); ok(x && !x.meses, 'importar lo mismo otra vez trae meses: ' + json(x));
      // the newest wins: one newer here stays; one newer in the file wins, a part taken away too
      await infPoner({ ...r1, porque: { partes: [{ t: 'Horario', x: 'Cambiado aquí.' }] }, at: '2026-11-05T10:00:00.000Z' });
      x = await M.importData(d, { confirm: false }); igual(M._in.mes.get(CLIENTE, '2026-11').porque.partes[0].x, 'Cambiado aquí.', 'un archivo viejo pisa lo más reciente de aquí');
      const nuevo = JSON.parse(JSON.stringify(d)), n11 = nuevo.meses.find(r => r.cliente === CLIENTE && r.mes === '2026-11'); n11.porque = null; n11.at = '2026-11-06T10:00:00Z';
      x = await M.importData(nuevo, { confirm: false }); ok(x && x.meses === 1, 'el más reciente del archivo no entra: ' + json(x));
      const q11 = M._in.mes.get(CLIENTE, '2026-11'); ok(q11 && q11.porque === null && q11.at === '2026-11-06T10:00:00.000Z', 'una parte quitada en el otro Mac no se queda quitada: ' + json(q11));
      // a damaged one: the whole file is refused and nothing changes
      const danos = [r => { r.mes = '2026-13'; }, r => { r.at = 'ayer'; }, r => { r.porque = { partes: [] }; }, r => { r.resumen.frase = '<b>hola</b>'; }, r => { r.resumen.posts[0].fecha = '2026-09-30'; }, r => { r.resumen.cifras.publicaciones.valor = 9; }, r => { r.cliente = ''; }];
      for (const [i, danar] of danos.entries()) {
        const m = JSON.parse(JSON.stringify(nuevo)); danar(m.meses.find(y => y.cliente === CLIENTE && y.mes === '2026-10'));
        const antes = JSON.stringify(await M._in.idbAll('meses'));
        x = await M.importData(m, { confirm: false }); ok(x && x.error && /dañado/.test(x.error), `un archivo con un mes dañado (${i}) entra: ` + json(x));
        igual(JSON.stringify(await M._in.idbAll('meses')), antes, `un archivo dañado (${i}) cambió algo`);
      }
      // a v18 still imports (no months)
      const v18 = JSON.parse(JSON.stringify(d)); v18.v = 18; delete v18.meses;
      x = await M.importData(v18, { confirm: false }); ok(x && !x.error, 'un v18 no se importa: ' + json(x));
    } finally { D.removeEventListener('mesa-meses', on); }
    // an older version of the database is refused (a 4.26 tab stops)
    igual((await infAbrir(V_IDB - 1)).error, 'VersionError', 'una pestaña con IndexedDB 20 abre la base de datos');
    // a deleted client takes its months with it
    if (!(await M.clients()).some(c => c.id === CLIENTE2)) await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
    await infPoner({ cliente: CLIENTE2, mes: '2026-11', porque: IF_PQ, resumen: null, at: at0 });
    igual(await M.removeClient(CLIENTE2), true, 'no se pudo eliminar el cliente');
    ok(!(await M._in.idbGet('meses', CLIENTE2 + '|2026-11')) && !M._in.mes.get(CLIENTE2, '2026-11'), 'los meses de un cliente eliminado se quedan');
  });

  prueba('IF2', 'MESA.informe (D-238): cargar(cliente, mes, {porque, resumen}) guarda cada parte sola o las dos, null la quita y lo igual no se reescribe; valida la forma y lo rechaza todo con un mensaje claro (cliente, mes, partes de 1 a 6 en texto plano sin etiquetas de Notion, cifras, posts del mes, alcance = suma, publicaciones = posts, tipos = medias, frase, un mes que no ha terminado); ver(cliente, mes) da una copia o null y ver(cliente) todos sus meses; los nombres de siempre no cambian', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-17T10:00:00+01:00');
    try {
      ok(M.informe && typeof M.informe.cargar === 'function' && typeof M.informe.ver === 'function', 'sin MESA.informe');
      ok(M.cobros && M.personas && M.ubicaciones && M.startZernio, 'cambiaron los nombres de siempre');
      let r = await M.informe.cargar(CLIENTE, '2026-11', { porque: IF_PQ }); ok(r && r.ok && r.porque && !r.resumen, 'no carga el porqué: ' + json(r));
      let v = await M.informe.ver(CLIENTE, '2026-11'); igual([v.cliente, v.mes, v.porque, v.resumen], [CLIENTE, '2026-11', IF_PQ, null], 'ver no da lo cargado');
      ok(typeof v.at === 'string' && !isNaN(Date.parse(v.at)), 'sin at');
      v.porque.partes[0].x = 'tocado'; igual((await M.informe.ver(CLIENTE, '2026-11')).porque, IF_PQ, 'ver no da una copia');
      // the summary alone; its types come from the posts, the best first
      r = await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES() }); ok(r && r.ok && r.resumen, 'no carga el resumen: ' + json(r));
      v = await M.informe.ver(CLIENTE, '2026-10');
      igual(v.resumen.tipos, [{ tipo: 'Reel', alcance: 1700 }, { tipo: 'Carrusel', alcance: 1500 }, { tipo: 'Foto', alcance: 700 }], 'el alcance medio por tipo');
      r = await M.informe.cargar(CLIENTE, '2026-10', { porque: IF_PQ }); v = await M.informe.ver(CLIENTE, '2026-10'); ok(v.porque && v.resumen, 'cargar una parte se lleva la otra');
      const at1 = v.at; r = await M.informe.cargar(CLIENTE, '2026-10', { porque: IF_PQ }); ok(r.ok && r.igual && (await M.informe.ver(CLIENTE, '2026-10')).at === at1, 'lo igual se vuelve a escribir');
      r = await M.informe.cargar(CLIENTE, '2026-10', { porque: null }); v = await M.informe.ver(CLIENTE, '2026-10'); ok(r.ok && v.porque === null && v.resumen, 'null no quita la parte');
      igual((await M.informe.ver(CLIENTE)).map(x => x.mes), ['2026-10', '2026-11'], 'ver(cliente) no da sus meses en orden');
      igual(await M.informe.ver(CLIENTE, '2026-09'), null, 'un mes sin nada no da null');
      // given types must be the averages
      const t2 = IF_RES('2026-09'); t2.tipos = [{ tipo: 'Foto', alcance: 700 }, { tipo: 'Reel', alcance: 1700 }, { tipo: 'Carrusel', alcance: 1501 }];
      r = await M.informe.cargar(CLIENTE, '2026-09', { resumen: t2 }); ok(r.ok, 'unos tipos dados que son las medias no entran: ' + json(r));
      // everything that doesn't fit is refused, all of it, with a clear message
      const antes = JSON.stringify(await M._in.idbAll('meses'));
      const res = f => { const x = IF_RES(); f(x); return x; };
      const malos = [
        [['nadie', '2026-11', { porque: IF_PQ }], /cliente desconocido/],
        [[CLIENTE, '2026-13', { porque: IF_PQ }], /AAAA-MM/],
        [[CLIENTE, '2026-11', {}], /falta \{porque\}/],
        [[CLIENTE, '2026-11', { porque: IF_PQ, otro: 1 }], /no se esperaba «otro»/],
        [[CLIENTE, '2026-11', { porque: { partes: [] } }], /de 1 a 6/],
        [[CLIENTE, '2026-11', { porque: { partes: Array(7).fill({ t: 'Días', x: 'Algo.' }) } }], /de 1 a 6/],
        [[CLIENTE, '2026-11', { porque: { partes: [{ t: 'Test de horario', x: 'A las 13:00.' }] } }], /etiqueta de trabajo.*«Horario»/],
        [[CLIENTE, '2026-11', { porque: { partes: [{ t: 'Fechas ancla', x: 'El 27.' }] } }], /«Fechas clave»/],
        [[CLIENTE, '2026-11', { porque: { partes: [{ t: 'Horario', x: 'A las **13:00**.' }] } }], /texto plano/],
        [[CLIENTE, '2026-11', { porque: { partes: [{ t: 'Horario', x: 'A las <b>13:00</b>.' }] } }], /texto plano/],
        [[CLIENTE, '2026-11', { porque: { partes: [{ t: 'Horario', x: 'Uno.\nDos.' }] } }], /saltos de línea/],
        [[CLIENTE, '2026-11', { porque: { partes: [{ t: 'Horario', x: '' }] } }], /falta el texto/],
        [[CLIENTE, '2026-11', { porque: { partes: [{ t: 'Días', x: 'A.' }, { t: 'días', x: 'B.' }] } }], /repetida/],
        [[CLIENTE, '2026-11', { resumen: IF_RES('2026-11') }], /aún no ha terminado/],
        [[CLIENTE, '2026-12', { resumen: IF_RES('2026-12') }], /aún no ha terminado/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.cifras.publicaciones.valor = 5; }) }], /no es el número de posts/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.cifras.alcance.valor += 1; }) }], /no es la suma/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.posts[1].fecha = '2026-11-02'; }) }], /un día AAAA-MM-DD de 2026-10/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.posts[1].tipo = 'Historia'; }) }], /tipo: uno de/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.posts[1].alcance = -3; }) }], /entero/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.posts[1].likes = 3; }) }], /no se esperaba «likes»/],
        [[CLIENTE, '2026-10', { resumen: res(x => { delete x.cifras.guardados; }) }], /guardados: falta/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.cifras.interacciones.anterior = -1; }) }], /anterior/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.tipos = [{ tipo: 'Reel', alcance: 1000 }, { tipo: 'Carrusel', alcance: 1500 }, { tipo: 'Foto', alcance: 700 }]; }) }], /el medio de sus posts es 1700/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.tipos = [{ tipo: 'Reel', alcance: 1700 }]; }) }], /falta «Carrusel»/],
        [[CLIENTE, '2026-10', { resumen: res(x => { x.frase = ''; }) }], /frase: falta/],
        [[CLIENTE, '2026-10', { porque: IF_PQ, resumen: res(x => { x.frase = 'x'.repeat(301); }) }], /300/]
      ];
      for (const [args, re] of malos) {
        r = await M.informe.cargar(...args);
        ok(r && r.error && /no se ha cargado nada/.test(r.error) && Array.isArray(r.problemas) && r.problemas.some(p => re.test(p)), `no rechaza ${json(args).slice(0, 140)} con ${re}: ` + json(r).slice(0, 300));
      }
      igual(JSON.stringify(await M._in.idbAll('meses')), antes, 'algo rechazado se guardó');
    } finally { relojVuelve(); }
  });

  // the vista cliente's month report (D-240): what it shows for the calendar's month
  const ifPq = () => q('.side > .cal .vcp-tab:not(.kvt)[data-t="porque"]'),   // (since D-628 Kevin's own tabs have its look: .kvt)
 ifCf = () => q('.main > .vc-lado [data-vc="comofue"]');
  async function ifTab(t) { const b = q(`.side > .cal .vcp-tab[data-t="${t}"]`); ok(b, 'falta la pestaña ' + t); if (b) { b.click(); await espera(40); } }
  async function ifMes(dir) { const b = q(`.side > .cal [data-cal="${dir}"]`); ok(b && !b.disabled, 'no hay ' + dir); if (b) { b.click(); await espera(60); } }
  const ifMesCal = () => (q('.side > .cal .cmes') || {}).textContent || '';
  async function ifListo() { await hasta(() => M.informeUI && M._in.mes && M._in.mes.listo(), 15000, 'informe.js'); }

  prueba('IF3', 'El porqué y cómo fue en la «Vista cliente» (D-240): siguen al mes natural del calendario (‹ › de un tablero de 3 meses y de un ciclo del 22, y las pastillas de los tableros): en el mes en curso, su porqué y cómo fue el anterior; en uno pasado con datos, los suyos; en uno pasado sin datos, ni la pestaña ni el apartado; en uno adelantado, «En camino» en los dos; un mes acabado sin resumen después del último, «llega en unos días»; un cliente sin datos no ve nada nuevo; cambian solos si Claude carga algo; nada de esto en mi vista ni de otro cliente', async () => {
    await ifListo();
    relojEn('2026-11-17T10:00:00+01:00');
    try {
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-09', months: 3, slots: [pub(1, 'Foto', 3, '2026-09'), pub(2, 'Reel', 5, '2026-10'), pub(3, 'Foto', 9, '2026-11')], past: [], force: true }); await M.flush();
      const pq = m => ({ partes: [{ t: 'Horario', x: `Horario de ${m}.` }, { t: 'Días', x: `Días de ${m}.` }] });
      for (const [m, p] of [['2026-10', { porque: pq('octubre') }], ['2026-11', { porque: pq('noviembre') }]]) ok((await M.informe.cargar(CLIENTE, m, p)).ok, 'no se cargó ' + m);
      ok((await M.informe.cargar(CLIENTE, '2026-09', { resumen: IF_RES('2026-09') })).ok, 'no se cargó el resumen de septiembre');
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES('2026-10', 2) })).ok, 'no se cargó el resumen de octubre');
      await vistaCliente(true); M._in.render(); await espera(60);
      // the month in course (November): its why and how October went
      ok(/Noviembre/.test(ifMesCal()), 'el calendario no abre en noviembre: ' + ifMesCal());
      ok(ifPq() && ifPq().textContent === 'Por qué este calendario', 'sin la pestaña «Por qué este calendario»');
      await ifTab('porque'); igual(qa('.side > .cal .vcp-panel .if-pq p').map(p => p.textContent), ['Horario. Horario de noviembre.', 'Días. Días de noviembre.'], 'el porqué de noviembre');
      ok(ifCf() && /^Cómo fue octubre/.test(ifCf().querySelector('.if-h').textContent) && /4 publicaciones/.test(ifCf().querySelector('.if-h').textContent), 'sin «Cómo fue octubre · 4 publicaciones»: ' + (ifCf() || {}).textContent);
      // a past month with data (October): its why and how September went; the chosen tab stays
      await ifTab('cal'); await ifMes('prev'); ok(/Octubre/.test(ifMesCal()), 'no pasa a octubre');
      await ifTab('porque'); ok(/Horario de octubre/.test(q('.side > .cal .vcp-panel').textContent), 'el porqué no sigue al mes (octubre)');
      ok(ifCf() && /^Cómo fue septiembre/.test(ifCf().querySelector('.if-h').textContent), '«Cómo fue» no sigue al mes (septiembre)');
      // a past month without data (September): neither the tab nor the section; back to «Calendario»
      await ifTab('cal'); await ifMes('prev'); ok(/Septiembre/.test(ifMesCal()), 'no pasa a septiembre');
      ok(!ifPq() && !ifCf() && !q('.side > .cal .vcp-tab'), 'un mes pasado sin datos enseña algo: ' + (ifCf() || {}).textContent);
      await ifMes('next'); await ifMes('next'); ok(/Noviembre/.test(ifMesCal()) && ifPq() && ifCf(), 'al volver a noviembre no vuelven');
      // a month over after the last summary: «llega en unos días»
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: null })).ok, 'no quita el resumen');
      await espera(60); ok(ifCf() && /aún no|en unos días/.test(ifCf().textContent) && /El resumen de octubre llega en unos días/.test(ifCf().textContent), 'un mes acabado sin resumen después del último no dice «llega en unos días»: ' + (ifCf() || {}).textContent);
      ok(ifCf().querySelector('.if-camino svg') && !ifCf().querySelector('.if-fs'), '«En camino» sin su icono o con cifras');
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES('2026-10', 2) })).ok, 'no vuelve el resumen'); await espera(60);
      ok(ifCf() && ifCf().querySelector('.if-fs'), 'cargar en otra pestaña (el aviso) no pone al día «Cómo fue»');
      // the client's own only: no other client by name or handle
      if (!(await M.clients()).some(c => c.id === CLIENTE2)) await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
      igual(nombrados([NOMBRE2, CLIENTE2]).map(e => e.tagName), [], 'la «Vista cliente» nombra a otro cliente');
      // my view: nothing of it
      await vistaCliente(false); M._in.render(); await espera(40);
      ok(!ifPq() && (!ifCf() || !ifCf().getClientRects().length), 'sale en mi vista');
      // a month ahead (December, its own board): «En camino» in both
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-12', slots: [pub(4, 'Foto', 4, '2026-12')], past: [], force: true }); await M.flush();
      await vistaCliente(true); M._in.render(); await espera(60);
      ok(/Diciembre/.test(ifMesCal()) || !q('.side > .cal .cmes'), 'el tablero de diciembre no enseña diciembre');
      await ifTab('porque'); ok(/En camino/.test(q('.side > .cal .vcp-panel').textContent) && /El porqué de diciembre llega con su calendario/.test(q('.side > .cal .vcp-panel').textContent), 'el porqué de un mes adelantado no dice «En camino»');
      ok(ifCf() && /^Cómo fue noviembre/.test(ifCf().querySelector('.if-h').textContent) && /Noviembre aún no ha terminado: el resumen llega los primeros días de diciembre/.test(ifCf().textContent), '«Cómo fue noviembre» no dice «En camino»: ' + (ifCf() || {}).textContent);
      await vistaCliente(false);
      // a client without any data: nothing new
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [{ id: 'if-b1', name: 'Foto 1.1', type: 'Foto', date: '2026-11-10T12:00:00.000+01:00' }], past: [], force: true }); await M.flush();
      await vistaCliente(true); M._in.render(); await espera(60);
      ok(!ifPq() && !ifCf(), 'un cliente sin datos ve algo nuevo');
      // a cycle from day 22: the calendar's natural months, with ‹ ›
      await vistaCliente(false);
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 22, slots: [{ id: 'if-c1', name: 'Foto 1.1', type: 'Foto', date: '2026-11-25T12:00:00.000+01:00' }, { id: 'if-c2', name: 'Foto 1.2', type: 'Foto', date: '2026-12-10T12:00:00.000+01:00' }], past: [], force: true }); await M.flush();
      ok((await M.informe.cargar(CLIENTE2, '2026-11', { porque: pq('noviembre') })).ok && (await M.informe.cargar(CLIENTE2, '2026-12', { porque: pq('diciembre') })).ok, 'no se cargó el porqué del ciclo');
      await vistaCliente(true); M._in.render(); await espera(60);
      const n0 = ifMesCal(); await ifTab('porque');
      ok(new RegExp('Horario de ' + (/Diciembre/.test(n0) ? 'diciembre' : 'noviembre')).test(q('.side > .cal .vcp-panel').textContent), 'el porqué de un ciclo del 22 no es el del mes del calendario: ' + n0);
      await ifTab('cal'); await ifMes(/Diciembre/.test(n0) ? 'prev' : 'next'); await ifTab('porque');
      ok(new RegExp('Horario de ' + (/Diciembre/.test(n0) ? 'noviembre' : 'diciembre')).test(q('.side > .cal .vcp-panel').textContent), 'el porqué de un ciclo del 22 no sigue a ‹ ›');
    } finally { await vistaCliente(false); relojVuelve(); await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, cycleDay: 1, slots: [], past: [], force: true }); await sinMes(`${CLIENTE}-2026-12`); await sinMes(`${CLIENTE}-2026-09`); await limpiar(); }
  });

  prueba('IF4', '«Cómo fue» dibujado (D-240): cuatro cifras en el formato de España con su cambio («+133 %», «−13 %», «igual», «sin datos de …») y «Frente a <mes>»; el alcance de cada publicación en columnas de --barra (claro #998F85, oscuro #726960; la mejor en --acc, en oscuro --acc-ink) de 24 px como mucho (también a 720 px, con su letra de 12 px), la mejor en --acc con su nombre y su cifra escritos, un title por columna, el aria-label de la gráfica y una tabla para lectores; el alcance medio por tipo, de mayor a menor; contraste de 4,5:1 o más en claro y oscuro; un redibujo sin cambios no toca nada; a 720 px, una columna con «Tus pagos» encima', async () => {
    await ifListo();
    relojEn('2026-11-17T10:00:00+01:00');
    const fr = $('mesa'), w0 = fr.style.width, tema0 = D.documentElement.dataset.theme;
    try {
      await tablero([pub(1), pub(2, 'Reel')]);
      const r = IF_RES('2026-10', 2); r.cifras.interacciones.anterior = null; r.cifras.guardados.anterior = 60;
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: r })).ok && (await M.informe.cargar(CLIENTE, MES, { porque: IF_PQ })).ok, 'no se cargó el resumen o el porqué');
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      await vistaCliente(true); M._in.render(); await espera(80);
      const cf = ifCf(); ok(cf, 'sin «Cómo fue octubre»'); if (!cf) return;
      igual([...cf.querySelectorAll('.if-f')].map(f => [...f.children].map(x => x.textContent)), [['Alcance', '11,2 mil', '+133 %'], ['Interacciones', '410', 'sin datos de septiembre'], ['Guardados', '52', '−13 %'], ['Publicaciones', '4', 'igual']], 'las cuatro cifras');
      igual([...cf.querySelectorAll('.if-f i')].map(i => i.className), ['sube', 'sin', 'baja', 'igual'], 'el color de cada cambio');
      igual(cf.querySelector('.if-f b').title, '11.200', 'la cifra exacta en el title');
      igual((cf.querySelector('.if-fr0') || {}).textContent, 'Frente a septiembre', '«Frente a septiembre»');
      // the columns
      const cols = [...cf.querySelectorAll('.if-ch .if-c')]; igual(cols.length, 4, 'una columna por publicación');
      igual(cols.map(c => c.classList.contains('top')), [false, true, false, false], 'la mejor no es la única en el acento');
      igual(cols.map(c => c.getAttribute('title')), ['Foto 1.1 · Foto · 3 oct · 1400 de alcance', 'Reel 1.2 · Reel · 7 oct · 4200 de alcance', 'Carrusel 1.3 · Carrusel · 10 oct · 3000 de alcance', 'Reel 1.4 · Reel · 17 oct · 2600 de alcance'], 'el title de cada columna');
      igual((cf.querySelector('.if-ch .if-v') || {}).textContent, 'Reel 1.2 · 4,2 mil', 'la cifra de la mejor escrita');
      ok(/Alcance de cada publicación de octubre, 4 publicaciones; la de más alcance, Reel 1\.2, con 4200/.test(cf.querySelector('.if-ch').getAttribute('aria-label')) && cf.querySelector('.if-ch').getAttribute('role') === 'img', 'el aria-label de la gráfica: ' + cf.querySelector('.if-ch').getAttribute('aria-label'));
      igual([...cf.querySelectorAll('.if-sr tbody tr')].map(t => t.children[0].textContent + '|' + t.children[3].textContent), ['Foto 1.1|1400', 'Reel 1.2|4200', 'Carrusel 1.3|3000', 'Reel 1.4|2600'], 'la tabla para lectores');
      ok(cf.querySelector('.if-sr').getBoundingClientRect().width <= 1, 'la tabla para lectores se ve');
      const colw = () => [...ifCf().querySelectorAll('.if-ch .if-c i')].map(b => +b.getBoundingClientRect().width.toFixed(1)); ok(colw().every(x => x <= 24.01 && x > 2), 'columnas de más de 24 px: ' + json(colw()));
      const pv = cf.querySelector('.if-ch .if-v').getBoundingClientRect(), pc = cf.querySelector('.if-ch').getBoundingClientRect(); ok(pv.left >= pc.left - 0.5 && pv.right <= pc.right + 0.5 && pv.bottom <= cf.querySelector('.if-c.top i').getBoundingClientRect().top, 'la cifra de la mejor se sale de la gráfica o pisa su columna');
      igual([...cf.querySelectorAll('.if-tp span')].map(s => s.textContent + ' ' + s.nextElementSibling.nextElementSibling.textContent), ['Reel 3,4 mil', 'Carrusel 3 mil', 'Foto 1,4 mil'], 'el alcance medio por tipo, de mayor a menor');
      igual(cf.querySelector('.if-frase').textContent, 'Lo que mejor funcionó: los reels.', 'la frase');
      // colours and contrast, light and dark
      const fondo = e => { for (let x = e; x; x = x.parentElement) { const b = W.getComputedStyle(x).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; } return W.getComputedStyle(D.body).backgroundColor; };
      const malos = [];
      for (const tema of ['claro', 'oscuro']) {
        if (tema === 'oscuro') D.documentElement.dataset.theme = 'dark'; else delete D.documentElement.dataset.theme;
        await espera(250); const c = ifCf();   // past the columns' transition (--d1)
        igual(W.getComputedStyle(c.querySelector('.if-c:not(.top) i')).backgroundColor, tema === 'claro' ? 'rgb(153, 143, 133)' : 'rgb(114, 105, 96)', 'el gris de las columnas en ' + tema);
        igual(W.getComputedStyle(c.querySelector('.if-c.top i')).backgroundColor, tema === 'claro' ? 'rgb(178, 80, 58)' : 'rgb(208, 113, 82)', 'la mejor no va en el acento (--acc, en oscuro --acc-ink) en ' + tema);   // al día a propósito (D-743): la terracota de oscuro
        for (const s of ['.if-h', '.if-h span', '.if-f span', '.if-f b', '.if-f i.sube', '.if-f i.baja', '.if-f i.sin', '.if-f i.igual', '.if-fr0', '.if-sub', '.if-ch .if-v', '.if-ch .if-d', '.if-tp span', '.if-tp em', '.if-frase']) {
          const e = c.querySelector(s); ok(e, 'no está ' + s); if (e) { const k = contraste(W.getComputedStyle(e).color, fondo(/if-v|if-d/.test(s) ? c.querySelector('.if-ch') : e)); if (k < 4.5) malos.push([tema, s, +k.toFixed(2)]); }   // the best's figure and the dates hang from their column but are drawn over the chart's ground
        }
      }
      igual(malos, [], 'contraste por debajo de 4,5:1');
      if (tema0) D.documentElement.dataset.theme = tema0; else delete D.documentElement.dataset.theme; await espera(40);
      // nothing jumps: a redraw without changes touches nothing (lesson 54); the column in its order
      await ifTab('porque');
      let n = 0; const mo = new W.MutationObserver(l => { n += l.length; }); mo.observe(q('.main > .vc-lado'), { subtree: true, childList: true, characterData: true, attributes: true }); mo.observe(q('.side > .cal .vcp-panel'), { subtree: true, childList: true, characterData: true });
      const panel = q('.side > .cal .vcp-panel'); M._in.render(); await espera(60); M._in.render(); await espera(60); mo.disconnect();
      igual(n, 0, 'un redibujo sin cambios toca «Cómo fue» o el porqué'); ok(q('.side > .cal .vcp-panel') === panel, 'el panel del porqué se vuelve a crear');
      igual([...q('.main > .vc-lado').children].map(e => e.dataset.vc), ['pagos', 'comofue'], '«Cómo fue» no va debajo de «Tus pagos»');
      // 720: one column in the drawing's order, the four figures in two columns
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); await espera(300); M._in.render(); await espera(100);
      const ys = ['.main > .feed', '.side > .cal', '.main > .vc-lado [data-vc="pagos"]', '.main > .vc-lado [data-vc="comofue"]'].map(s => q(s).getBoundingClientRect().top);
      ok(ys[0] < ys[1] && ys[1] < ys[2] && ys[2] < ys[3], 'a 720 px no van en una columna en su orden: ' + json(ys));
      const fx = [...ifCf().querySelectorAll('.if-f')].map(f => Math.round(f.getBoundingClientRect().left)); ok(fx[0] === fx[2] && fx[1] === fx[3] && fx[0] < fx[1], 'a 720 px las cifras no van en dos columnas: ' + json(fx));
      ok(colw().every(x => x <= 24.01) && W.getComputedStyle(ifCf().querySelector('.if-ch .if-v')).fontSize === '12px', 'a 720 px la gráfica se agranda: ' + json(colw()));
      ok(D.documentElement.scrollWidth <= W.innerWidth + 1, 'a 720 px hay desplazamiento lateral');
      // reduced motion covers the columns' hover
      ok([...D.styleSheets].some(sh => { try { return [...sh.cssRules].some(r => /prefers-reduced-motion/.test(r.cssText) && /if-c i/.test(r.cssText)); } catch (e) { return false; } }), '«reducir movimiento» no cubre las columnas');
    } finally { fr.style.width = w0; if (tema0) D.documentElement.dataset.theme = tema0; else delete D.documentElement.dataset.theme; await vistaCliente(false); relojVuelve(); }
  });

  prueba('IF5', 'El porqué y cómo fue, lo que no se ve (D-238, D-240): mientras se vuelven a leer (un cambio en otra pestaña) lo leído sigue a la vista y nada salta; «Usar aquí» los relee; la página personal no cambia: nada de esto en ella', async () => {
    await ifListo();
    relojEn('2026-11-17T10:00:00+01:00');
    try {
      await tablero([pub(1)]);
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES() })).ok && (await M.informe.cargar(CLIENTE, MES, { porque: IF_PQ })).ok, 'no se cargó');
      await vistaCliente(true); M._in.render(); await espera(60);
      const cf = ifCf(); ok(cf && ifPq(), 'sin las partes');
      const p = M._in.mes.leer(true); M._in.render();
      ok(ifCf() === cf && ifPq(), 'mientras se relee, las partes desaparecen'); await p; M._in.render(); await espera(40);
      ok(ifCf() === cf, 'tras releer sin cambios, «Cómo fue» se vuelve a crear');
      // «Usar aquí» reads them again: a change written straight to the database shows after it
      await M._in.idbPut('meses', CLIENTE + '|' + MES, { cliente: CLIENTE, mes: MES, porque: { partes: [{ t: 'Horario', x: 'Escrito por otra pestaña.' }] }, resumen: null, at: new Date().toISOString() });
      ok(!/Escrito por otra pestaña/.test(JSON.stringify(M._in.mes.get(CLIENTE, MES))), 'la caché lee sola sin aviso');
      const b = D.createElement('button'); b.dataset.act = 'takeover'; b.hidden = true; M._in.root().append(b);
      try { b.click(); await hasta(() => /Escrito por otra pestaña/.test(JSON.stringify(M._in.mes.get(CLIENTE, MES))), 3000, 'que «Usar aquí» relea'); await hasta(() => !M._in.switching() && M._in.S && M._in.S.key === `${CLIENTE}-${MES}`, 6000, 'que vuelva el tablero'); } finally { b.remove(); }
      await vistaCliente(false);
      // the personal page: nothing of it
      await paginaAbierta(); await M.personal.render(); await espera(60);
      const tx = (q('.pp') || D.body).textContent;
      ok(!/Por qué este calendario|Cómo fue|En camino|Alcance de cada publicación/.test(tx), 'la página personal enseña el porqué o cómo fue');
      paginaCerrada();
    } finally { await vistaCliente(false); relojVuelve(); }
  });

  prueba('IF6', 'Arreglos de la revisión de dibujo del punto 9 (D-240): en oscuro la mejor columna destaca (gris #726960, más oscuro que ella, y la mejor en --acc-ink); 4 px entre columnas; la cifra de la mejor y las dos fechas cuelgan de su columna (con 1 o 2 publicaciones también) y nunca se salen; las medidas del dibujo (120 px de alto); las barras por tipo con 24 px para el ratón y responden al pasar; en la «Vista cliente» el panel del calendario redondeado arriba; a 720 px el texto de la pestaña en el borde de los apartados y 12 px entre ellos; «mill.» y «frente a 0»', async () => {
    await ifListo();
    relojEn('2026-11-17T10:00:00+01:00');
    const fr = $('mesa'), w0 = fr.style.width, tema0 = D.documentElement.dataset.theme;
    const res = (posts, extra = {}) => { const al = posts.reduce((s, p) => s + p.alcance, 0); return { cifras: { alcance: { valor: al, anterior: 0 }, interacciones: { valor: 1250000, anterior: 1000000 }, guardados: { valor: 0, anterior: 0 }, publicaciones: { valor: posts.length, anterior: 1 } }, posts, frase: 'Una frase.', ...extra }; };
    const p = (nombre, d, alcance, tipo = 'Reel') => ({ nombre, tipo, fecha: '2026-10-' + String(d).padStart(2, '0'), alcance });
    const dentro = () => { const c = ifCf().querySelector('.if-ch').getBoundingClientRect(), r = [...ifCf().querySelectorAll('.if-ch .if-v, .if-ch .if-d')].map(e => e.getBoundingClientRect()); return r.every(x => x.left >= c.left - 0.5 && x.right <= c.right + 0.5); };
    try {
      await tablero([pub(1)]);
      await vistaCliente(true);
      // one post: its label and its date over and under its column, centred
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: res([p('Un nombre muy largo para la publicación', 9, 700)]) })).ok, 'no se cargó uno');
      M._in.render(); await espera(60);
      { const b = ifCf().querySelector('.if-c i').getBoundingClientRect(), v = ifCf().querySelector('.if-v').getBoundingClientRect(), d = ifCf().querySelector('.if-d').getBoundingClientRect();
        cerca((v.left + v.right) / 2, (b.left + b.right) / 2, 1, 'con una publicación la cifra no va sobre su columna'); cerca((d.left + d.right) / 2, (b.left + b.right) / 2, 1, 'con una publicación la fecha no va bajo su columna');
        ok(v.bottom <= b.top && d.top >= b.bottom, 'la cifra o la fecha pisan la columna'); }
      igual([...ifCf().querySelectorAll('.if-f i')].map(i => i.textContent), ['frente a 0', '+25 %', 'igual', 'igual'], '«frente a 0»');
      igual(ifCf().querySelectorAll('.if-f b')[1].textContent, '1,3 mill.', 'los millones');
      // two posts, the best second, with a long name: inside the chart, the dates at the ends of their columns
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: res([p('Reel corto', 3, 300), p('Un nombre muy largo para la publicación', 20, 900)]) })).ok, 'no se cargaron dos');
      M._in.render(); await espera(60);
      ok(dentro(), 'con dos publicaciones la cifra o las fechas se salen de la gráfica');
      { const bs = [...ifCf().querySelectorAll('.if-c i')].map(i => i.getBoundingClientRect()), ds = [...ifCf().querySelectorAll('.if-d')].map(e => e.getBoundingClientRect());
        cerca(ds[0].left, bs[0].left, 1, 'la primera fecha no empieza con su columna'); cerca(ds[1].right, bs[1].right, 1, 'la última fecha no acaba con su columna'); }
      // fourteen: 4 px between the columns, 120 px of plot, and the types' bars
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: res(Array.from({ length: 14 }, (_, i) => p('Reel ' + (i + 1), i + 1, 500 + i * 50, i % 2 ? 'Reel' : 'Foto'))) })).ok, 'no se cargaron 14');
      M._in.render(); await espera(60);
      { const cs = [...ifCf().querySelectorAll('.if-c i')].map(c => c.getBoundingClientRect()); cerca(cs[1].left - cs[0].right, 4, 0.6, 'no hay 4 px entre columnas');
        cerca(ifCf().querySelector('.if-c.top i').getBoundingClientRect().height, 120, 1, 'la gráfica no mide 120 px de alto'); ok(dentro(), 'con 14 se sale algo');
        ok([...ifCf().querySelectorAll('.if-v, .if-d')].every(e => W.getComputedStyle(e).fontStyle === 'normal'), 'la cifra de la mejor o las fechas van en cursiva (heredan del <i> de su columna)'); }
      { const t = ifCf().querySelector('.if-tp i'); cerca(t.getBoundingClientRect().height, 24, 0.6, 'la barra por tipo no tiene 24 px para el ratón');
        ok([...D.styleSheets].some(sh => { try { return [...sh.cssRules].some(r => /\.if-tp i:hover::before/.test(r.selectorText || '')); } catch (e) { return false; } }), 'la barra por tipo no responde al pasar'); }
      // dark: the best stands out (darker grey than it)
      D.documentElement.dataset.theme = 'dark'; await espera(250);
      { const lum = c => { const [r, g, b] = rgbDe(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        ok(lum(W.getComputedStyle(ifCf().querySelector('.if-c.top i')).backgroundColor) > lum(W.getComputedStyle(ifCf().querySelector('.if-c:not(.top) i')).backgroundColor), 'en oscuro la mejor no destaca sobre el gris'); }
      if (tema0) D.documentElement.dataset.theme = tema0; else delete D.documentElement.dataset.theme; await espera(60);
      // the calendar's panel: round on top in the vista cliente
      ok(parseFloat(W.getComputedStyle(q('.side > .cal')).borderTopLeftRadius) > 0, 'el panel del calendario va recto arriba en «Vista cliente»');
      // 720: the tab's text on the parts' edge, 12 px between parts
      ok((await M.informe.cargar(CLIENTE, MES, { porque: IF_PQ })).ok, 'no se cargó el porqué');
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); await espera(300); M._in.render(); await espera(100);
      await ifTab('porque');
      const xs = [q('.side > .cal .vcp-panel .if-pq p'), ifCf().querySelector('.if-h')].map(e => e.getBoundingClientRect().left); cerca(xs[0], xs[1], 1, 'a 720 px el texto de la pestaña no va en el borde de los apartados');
      const pg = q('.main > .vc-lado [data-vc="pagos"]').getBoundingClientRect(), cfr = ifCf().closest('.vc-parte').getBoundingClientRect(); cerca(cfr.top - pg.bottom, 12, 1, 'a 720 px los apartados no van a 12 px');
    } finally { fr.style.width = w0; if (tema0) D.documentElement.dataset.theme = tema0; else delete D.documentElement.dataset.theme; await vistaCliente(false); relojVuelve(); }
  });

  prueba('IF7', 'Arreglos de la revisión funcional del punto 9 (D-238 a D-240): importar une parte a parte (una parte nunca cargada en el otro Mac no borra la de aquí; una quitada, sí) y guarda lo limpio; cargar escribe sobre lo guardado, no sobre la caché, y no nombra a otro cliente; una etiqueta que solo es un signo, un tipo heredado o un día que no existe no entran; eliminar un cliente se lleva también los meses que la caché no tenía; una pestaña pausada no carga; el aviso de otra pestaña pone al día la vista; «1 mill.» y no «1000 mil»; «Cómo fue diciembre 2026» en enero; la cifra de la mejor nunca se sale', async () => {
    await ifListo();
    relojEn('2026-11-17T10:00:00+01:00');
    try {
      await tablero([pub(1)]);
      const k = CLIENTE + '|2026-10';
      // 1 part by part: here the why (loaded on day 1); the other Mac, only the summary (day 5), never the why
      ok((await M.informe.cargar(CLIENTE, '2026-10', { porque: IF_PQ })).ok, 'no se cargó el porqué');
      const aqui = await M._in.idbGet('meses', k); ok(aqui.porqueAt && !aqui.resumenAt, 'el porqué sin su fecha: ' + json(aqui));
      const arch = d => ({ format: 'mesa-feed', v: V_ARCHIVO, app: 'prueba', exportedAt: new Date().toISOString(), clients: [], boards: [], files: {}, meses: d });
      const otroMac = { cliente: CLIENTE, mes: '2026-10', porque: null, resumen: { ...IF_RES(), tipos: [{ tipo: 'Foto', alcance: 700 }, { tipo: 'Reel', alcance: 1700 }, { tipo: 'Carrusel', alcance: 1500 }] }, resumenAt: '2099-11-05T10:00:00.000Z', at: '2099-11-05T10:00:00.000Z' };
      let x = await M.importData(arch([otroMac]), { confirm: false }); ok(x && x.ok && x.meses === 1, 'importar el resumen del otro Mac: ' + json(x));
      let r = await M._in.idbGet('meses', k);
      ok(r.porque && r.resumen, 'una parte nunca cargada en el otro Mac borró la de aquí: ' + json(r).slice(0, 200));
      igual(r.resumen.tipos.map(t => t.tipo), ['Reel', 'Carrusel', 'Foto'], 'importar no guarda lo limpio (tipos de mayor a menor)');
      // a part taken away there (with its date) goes here too
      x = await M.importData(arch([{ ...otroMac, porque: null, porqueAt: '2099-11-06T10:00:00.000Z', at: '2099-11-06T10:00:00.000Z' }]), { confirm: false });
      r = await M._in.idbGet('meses', k); ok(r.porque === null && r.resumen, 'una parte quitada en el otro Mac no se quita aquí: ' + json(r).slice(0, 160));
      // a hand-made label with its stop: kept clean
      x = await M.importData(arch([{ cliente: CLIENTE, mes: '2026-09', porque: { partes: [{ t: '  Horario. ', x: ' A las 13:00. ' }] }, resumen: null, at: '2099-11-07T10:00:00.000Z' }]), { confirm: false });
      igual((await M._in.idbGet('meses', CLIENTE + '|2026-09')).porque, { partes: [{ t: 'Horario', x: 'A las 13:00.' }] }, 'importar no guarda lo limpio (etiqueta)');
      // 3 cargar writes over what is stored: a summary written by another tab (not in this cache) stays
      await M._in.idbPut('meses', CLIENTE + '|2026-08', { cliente: CLIENTE, mes: '2026-08', porque: null, resumen: IF_RES('2026-08'), resumenAt: '2026-11-01T10:00:00.000Z', at: '2026-11-01T10:00:00.000Z' });
      ok((await M.informe.cargar(CLIENTE, '2026-08', { porque: IF_PQ })).ok, 'no carga');
      r = await M._in.idbGet('meses', CLIENTE + '|2026-08'); ok(r.porque && r.resumen, 'cargar pisó lo guardado por otra pestaña con su caché vieja');
      // 2 no other client, by name, id or handle; its own name, yes
      if (!(await M.clients()).some(c => c.id === CLIENTE2)) await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
      for (const [txt, re] of [[`Las colaboraciones con ${NOMBRE2} salen los jueves.`, /nombra a otro cliente/], [`Con @${CLIENTE2} los jueves.`, /nombra a otro cliente/], [`Con ${NOMBRE2.toUpperCase()} los jueves.`, /nombra a otro cliente/]]) {
        r = await M.informe.cargar(CLIENTE, MES, { porque: { partes: [{ t: 'Días', x: txt }] } });
        ok(r.error && r.problemas.some(p => re.test(p)), 'nombra a otro cliente y entra: ' + txt + ' → ' + json(r).slice(0, 160));
      }
      const res2 = IF_RES(); res2.posts[0].nombre = 'Collab con ' + NOMBRE2; r = await M.informe.cargar(CLIENTE, '2026-10', { resumen: res2 }); ok(r.error && /posts\[0\]\.nombre: nombra a otro cliente/.test(r.problemas.join()), 'el nombre de una publicación nombra a otro cliente y entra');
      ok((await M.informe.cargar(CLIENTE, MES, { porque: { partes: [{ t: 'Días', x: `${NOMBRE} publica los jueves.` }] } })).ok, 'su propio nombre no entra');
      // 4, 7 a label that is only a sign, an inherited type, a day that doesn't exist
      for (const [args, re] of [[{ porque: { partes: [{ t: ':', x: 'Algo.' }] } }, /no solo signos/], [{ resumen: (() => { const y = IF_RES(); y.tipos = [{ tipo: 'constructor', alcance: 1 }]; return y; })() }, /no es el tipo de ningún post/], [{ resumen: (() => { const y = IF_RES('2026-09'); y.posts[0].fecha = '2026-09-31'; return y; })() }, /que exista/]]) {
        r = await M.informe.cargar(CLIENTE, args.porque ? MES : args.resumen.posts[0].fecha.slice(0, 7), args); ok(r.error && r.problemas.some(p => re.test(p)), `no rechaza ${re}: ` + json(r).slice(0, 200));
      }
      // 9 deleting a client takes also the months the cache doesn't hold
      await M._in.idbPut('meses', CLIENTE2 + '|2026-07', { cliente: CLIENTE2, mes: '2026-07', porque: IF_PQ, resumen: null, at: '2026-11-01T10:00:00.000Z' });
      igual(await M.removeClient(CLIENTE2), true, 'no se eliminó el cliente');
      ok(!(await M._in.idbGet('meses', CLIENTE2 + '|2026-07')), 'quedan meses de un cliente eliminado que la caché no tenía');
      // a paused tab doesn't load
      try { await vvOtra(); r = await M.informe.cargar(CLIENTE, MES, { porque: IF_PQ }); ok(r.error && /locked/.test(r.error), 'una pestaña pausada carga'); }   // mirando (D-558)
      finally { await vvUsar(); }
      // the notice of another tab (its channel) brings the view up to date
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES() })).ok, 'no carga el resumen');
      await vistaCliente(true); M._in.render(); await espera(60); ok(ifCf(), 'sin «Cómo fue»');
      const r10 = await M._in.idbGet('meses', k); await M._in.idbPut('meses', k, { ...r10, resumen: { ...r10.resumen, frase: 'Escrita en otra pestaña.' }, resumenAt: new Date().toISOString(), at: new Date().toISOString() });
      const ch = new W.BroadcastChannel('mesa-meses'); ch.postMessage({ t: 'meses' }); ch.close();
      await hasta(() => ifCf() && /Escrita en otra pestaña/.test(ifCf().textContent), 3000, 'que el aviso de otra pestaña ponga al día «Cómo fue»');
      // 10 a million
      const mil = { cifras: { alcance: { valor: 999950, anterior: 900000 }, interacciones: { valor: 1, anterior: 1 }, guardados: { valor: 0, anterior: 0 }, publicaciones: { valor: 1, anterior: 1 } }, posts: [{ nombre: 'Reel 1.1', tipo: 'Reel', fecha: '2026-10-02', alcance: 999950 }], frase: 'Mucho alcance.' };
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: mil })).ok, 'no carga el millón'); await espera(60);
      igual(ifCf().querySelector('.if-f b').textContent, '1 mill.', 'el millón');
      // five posts, the best second with a long name: inside the chart
      const cinco = IF_RES(); cinco.posts.push({ nombre: 'Reel 1.5', tipo: 'Reel', fecha: '2026-10-25', alcance: 300 }); cinco.posts[1].nombre = 'Un nombre de publicación largo de verdad'; cinco.cifras.publicaciones.valor = 5; cinco.cifras.alcance.valor += 300;
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: cinco })).ok, 'no carga cinco'); await espera(60);
      { const c = ifCf().querySelector('.if-ch').getBoundingClientRect(), v = ifCf().querySelector('.if-v').getBoundingClientRect(); ok(v.left >= c.left - 0.5 && v.right <= c.right + 0.5, `la cifra de la mejor se sale: ${v.left}–${v.right} en ${c.left}–${c.right}`); }
      await vistaCliente(false);
      // January: «Cómo fue diciembre 2026»
      relojEn('2027-01-15T10:00:00+01:00');
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2027-01', slots: [pub(5, 'Foto', 8, '2027-01')], past: [], force: true }); await M.flush();
      ok((await M.informe.cargar(CLIENTE, '2026-12', { resumen: IF_RES('2026-12') })).ok, 'no carga diciembre');
      await vistaCliente(true); M._in.render(); await espera(60);
      ok(ifCf() && /^Cómo fue diciembre 2026/.test(ifCf().querySelector('.if-h').textContent) && /Frente a noviembre/.test(ifCf().textContent), 'en enero no dice «Cómo fue diciembre 2026»: ' + (ifCf() || {}).textContent);
    } finally { await vistaCliente(false); relojVuelve(); await sinMes(`${CLIENTE}-2027-01`); }
  });

  prueba('IF8', 'Arreglos de la segunda ronda de revisiones del punto 9 (D-238 a D-240): lo cargado con MESA.informe (cada parte sola) va y vuelve dos veces sin quedar «dañado»; una parte con contenido y sin fecha propia va por la del registro; otro cliente también por una palabra de su nombre (desde D-379, solo por su nombre entero); etiquetas solo de signos fuera y sin puntos suspensivos; la cifra de la mejor cabe aunque sea larga y en mayúsculas; con 60 publicaciones las columnas no desaparecen; sin huecos muertos para el ratón; la mejor no se apaga al pasar en oscuro; a 720 px, 12 px entre todos los apartados', async () => {
    await ifListo();
    relojEn('2026-11-17T10:00:00+01:00');
    const fr = $('mesa'), w0 = fr.style.width, tema0 = D.documentElement.dataset.theme;
    try {
      await tablero([pub(1)]);
      // 1 there and back twice: what M.informe leaves (one part each), into an empty Mesa, then again
      ok((await M.informe.cargar(CLIENTE, MES, { porque: IF_PQ })).ok && (await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES() })).ok, 'no se cargó');
      const ida = async () => { const b = await M.exportAll({ returnBlob: true }); await M._test.mesBorrarTodo(); const x = await M.importData(b, { confirm: false }); ok(x && x.ok && x.meses === 2, 'la ida y vuelta no trae los meses: ' + json(x)); };
      await ida(); await ida();
      const r11 = await M._in.idbGet('meses', CLIENTE + '|' + MES); ok(r11.porque && !('resumenAt' in r11) && r11.porqueAt, 'una parte nunca cargada lleva fecha: ' + json(r11).slice(0, 160));
      // 4 a part with content and no date of its own goes by the record's
      const k = CLIENTE + '|2026-09';
      await M._in.idbPut('meses', k, { cliente: CLIENTE, mes: '2026-09', porque: null, resumen: IF_RES('2026-09'), at: '2026-11-05T10:00:00.000Z' });
      const arch = d => ({ format: 'mesa-feed', v: V_ARCHIVO, app: 'prueba', exportedAt: new Date().toISOString(), clients: [], boards: [], files: {}, meses: d });
      await M.importData(arch([{ cliente: CLIENTE, mes: '2026-09', porque: IF_PQ, resumen: null, porqueAt: '2026-11-10T10:00:00.000Z', at: '2026-11-10T10:00:00.000Z' }]), { confirm: false });
      const vieja = IF_RES('2026-09', 2); await M.importData(arch([{ cliente: CLIENTE, mes: '2026-09', porque: null, resumen: vieja, resumenAt: '2026-11-01T10:00:00.000Z', at: '2026-11-01T10:00:00.000Z' }]), { confirm: false });
      const r9 = await M._in.idbGet('meses', k); ok(r9.porque && r9.resumen && r9.resumen.cifras.alcance.valor === IF_RES('2026-09').cifras.alcance.valor, 'un resumen más viejo pisó uno sin fecha propia: ' + json(r9).slice(0, 200));
      // 2 a word of another client's name enters since D-379 (only its literal name, id and handle count); its whole name, no
      if (!(await M.clients()).some(c => c.id === CLIENTE2)) await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
      const otraPal = NOMBRE2.split(' ')[0];
      let r = await M.informe.cargar(CLIENTE, MES, { porque: { partes: [{ t: 'Días', x: `Los martes, alternados con ${otraPal}.` }] } });
      ok(r.ok, 'una palabra suelta del nombre de otro cliente no entra (D-379: solo su nombre literal): ' + json(r).slice(0, 200));
      r = await M.informe.cargar(CLIENTE, MES, { porque: { partes: [{ t: 'Días', x: `Los martes, alternados con ${NOMBRE2}.` }] } });
      ok(r.error && r.problemas.some(p => /nombra a otro cliente/.test(p)), 'el nombre entero de otro cliente entra: ' + json(r).slice(0, 200));
      // 5 labels: only signs out; trailing dots off
      r = await M.informe.cargar(CLIENTE, MES, { porque: { partes: [{ t: '¿?', x: 'Algo.' }] } }); ok(r.error && /no solo signos/.test(r.problemas.join()), 'una etiqueta solo de signos entra');
      ok((await M.informe.cargar(CLIENTE, MES, { porque: { partes: [{ t: 'Horario...', x: 'A las 13:00.' }] } })).ok && (await M.informe.ver(CLIENTE, MES)).porque.partes[0].t === 'Horario', 'la etiqueta guarda sus puntos suspensivos');
      // 6 a long capital name: inside the chart
      const siete = Array.from({ length: 7 }, (_, i) => ({ nombre: i === 2 ? 'EL NOMBRE MUY LARGO EN MAYÚSCULAS' : 'Foto 1.' + (i + 1), tipo: 'Foto', fecha: '2026-10-' + String(i + 2).padStart(2, '0'), alcance: i === 2 ? 999900 : 1000 }));
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: { cifras: { alcance: { valor: siete.reduce((a, p) => a + p.alcance, 0), anterior: 1 }, interacciones: { valor: 1, anterior: 1 }, guardados: { valor: 1, anterior: 1 }, publicaciones: { valor: 7, anterior: 7 } }, posts: siete, frase: 'Una.' } })).ok, 'no se cargaron siete');
      await vistaCliente(true); M._in.render(); await espera(60);
      { const c = ifCf().querySelector('.if-ch').getBoundingClientRect(), v = ifCf().querySelector('.if-v').getBoundingClientRect(); ok(v.left >= c.left - 0.5 && v.right <= c.right + 0.5, `la cifra larga en mayúsculas se sale: ${v.left}–${v.right} en ${c.left}–${c.right}`); }
      ok(q('.main > .vc-lado').scrollWidth <= q('.main > .vc-lado').clientWidth + 1, 'la columna se desliza a lo ancho');
      // no dead gap for the pointer: the columns' targets touch
      { const cs = [...ifCf().querySelectorAll('.if-c')].map(c => c.getBoundingClientRect()); ok(cs.slice(1).every((c, i) => Math.abs(c.left - cs[i].right) < 0.6), 'quedan huecos sin respuesta entre columnas'); }
      { const t = ifCf().querySelector('.if-tp i').getBoundingClientRect(), pista = ifCf().querySelector('.if-tp em').getBoundingClientRect(); ok(t.right > pista.left - 20, 'la barra por tipo no ocupa su pista para el ratón'); }
      // dark: the best doesn't fade on hover (its hover colour has at least its contrast)
      D.documentElement.dataset.theme = 'dark'; await espera(250);
      { const fondo = W.getComputedStyle(ifCf().closest('.vc-parte')).backgroundColor, cs = W.getComputedStyle(q('#mesa')), mk = v => { const d = D.createElement('span'); d.style.color = v; ifCf().append(d); const c = W.getComputedStyle(d).color; d.remove(); return c; };
        const base = mk('var(--barra-top)'), hov = mk('var(--barra-top-hov)'); ok(contraste(hov, fondo) >= contraste(base, fondo) - 0.01 || contraste(hov, fondo) >= 4.5, `en oscuro la mejor se apaga al pasar: ${contraste(base, fondo).toFixed(2)} → ${contraste(hov, fondo).toFixed(2)}`); }
      if (tema0) D.documentElement.dataset.theme = tema0; else delete D.documentElement.dataset.theme; await espera(60);
      // 60 posts: the columns never vanish
      const sesenta = Array.from({ length: 60 }, (_, i) => ({ nombre: 'Foto ' + (i + 1), tipo: 'Foto', fecha: '2026-10-' + String(1 + (i % 31)).padStart(2, '0'), alcance: 100 + i }));
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: { cifras: { alcance: { valor: sesenta.reduce((a, p) => a + p.alcance, 0), anterior: 1 }, interacciones: { valor: 1, anterior: 1 }, guardados: { valor: 1, anterior: 1 }, publicaciones: { valor: 60, anterior: 60 } }, posts: sesenta, frase: 'Muchas.' } })).ok, 'no se cargaron sesenta'); await espera(60);
      { const bw = [...ifCf().querySelectorAll('.if-c i')].map(i => i.getBoundingClientRect().width); ok(bw.every(x => x >= 2), 'con 60 publicaciones las columnas desaparecen: ' + Math.min(...bw).toFixed(2)); }
      // 720: 12 px between every part
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES() })).ok, 'no vuelve el resumen');
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); await espera(300); M._in.render(); await espera(100);
      const rs = ['.main > .feed', '.side', '.main > .vc-lado [data-vc="pagos"]', '.main > .vc-lado [data-vc="comofue"]'].map(sel => q(sel).getBoundingClientRect());
      igual(rs.slice(1).map((x, i) => Math.round(x.top - rs[i].bottom)), [12, 12, 12], 'a 720 px los apartados no van a 12 px');
    } finally { fr.style.width = w0; if (tema0) D.documentElement.dataset.theme = tema0; else delete D.documentElement.dataset.theme; await vistaCliente(false); relojVuelve(); }
  });


BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
