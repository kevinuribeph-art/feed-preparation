'use strict';   // el último: lo que pasa las pruebas. El índice y cómo se carga, en tests/regresion.js
  // =====================================================================================================
  const filas = $('filas');
  function fila(t) {
    const tr = document.createElement('tr'); tr.id = 'p-' + t.id;
    tr.innerHTML = `<td class="r">·</td><td><b>${t.id}</b> ${t.titulo.replace(/</g, '&lt;')}<div class="err"></div></td><td class="d"></td>`;
    filas.append(tr); return tr;
  }
  const MAX_MS = 120000;                           // una prueba colgada (un aviso que nunca se contesta) falla en vez de parar la batería
  async function pasar() {
    const go = $('go'); go.disabled = true;
    const solo = (new URLSearchParams(location.search).get('solo') || '').split(',').map(s => s.trim()).filter(Boolean);
    const lista = solo.length ? T.filter(t => solo.includes(t.id)) : T;
    filas.innerHTML = '';
    const res = { ok: false, version: null, pasan: 0, fallan: 0, pruebas: [] };
    const ls0 = lsFoto();
    let listo = false;
    try {
      const quejas = BATERIA.quejas();              // un archivo de menos o a medias, o una prueba repetida: no se empieza (D-902)
      ok(!quejas, quejas);
      const raras = solo.filter(id => !T.some(t => t.id === id));
      ok(!raras.length, 'no existen las pruebas ' + raras.join(', '));
      await preparar();
      listo = true;
      res.version = M.version + ' · libre ' + M.libre.version;
      for (const t of lista) {
        const tr = fila(t), t0 = performance.now();
        tr.className = 'corre'; tr.querySelector('.r').textContent = 'corre';
        $('resumen').textContent = `Pasando ${t.id}…`;
        let err = null, reloj;
        try { W.sessionStorage.removeItem('mesa-pp-tareas'); } catch (e) { /* */ }   // Tareas folded as each test starts (D-225)
        try { W.MESA_CSP = []; } catch (e) { /* */ }   // lo que la CSP bloquea durante la prueba (D-252): ninguna puede chocar con ella
        try { mvQuieta(); await Promise.race([t.fn(), new Promise((_, no) => { reloj = setTimeout(() => no(new Error(`sin terminar en ${MAX_MS / 1000} s`)), MAX_MS); })]); }
        catch (e) { err = e; }
        finally { clearTimeout(reloj); }
        try { const v = W.MESA_CSP || []; if (!err && v.length) err = new Error('la CSP de la Mesa bloqueó: ' + JSON.stringify(v.slice(0, 3))); } catch (e) { /* */ }
        try { if (M.libre.abierto()) M.libre.cerrar(); M._in.closeDetail(); } catch (e) { /* */ }
        const ms = Math.round(performance.now() - t0);
        tr.className = err ? 'mal' : 'ok'; tr.querySelector('.r').textContent = err ? 'falla' : 'pasa';
        tr.querySelector('.d').textContent = ms + ' ms';
        if (err) { tr.querySelector('.err').textContent = String((err && err.message) || err); console.error(t.id, err); }
        res.pruebas.push({ id: t.id, ok: !err, ms, error: err ? String(err.message || err) : null });
        res[err ? 'fallan' : 'pasan']++;
      }
    } catch (e) {
      res.error = String((e && e.message) || e);
    }
    if (listo) {                                     // la limpieza, aparte: un fallo suyo no tapa el resultado de las pruebas
      try {
        await limpiar();
        const r = await M.removeClient(CLIENTE);
        ok(r === true && !(await M.boards()).some(b => b.client === CLIENTE), 'no se pudo borrar el cliente de prueba: ' + r);
        if ((await M.clients()).some(c => c.id === CLIENTE2)) { const r2 = await M.removeClient(CLIENTE2); ok(r2 === true, 'no se pudo borrar el segundo cliente de prueba: ' + r2); }
        ok(!(await M._in.idbAll('bandejas')).some(x => DE_PRUEBA(x.client)), 'quedó la bandeja de un cliente de prueba');
        if (M.ubicaciones) ok(!(await M._in.idbAll('ubicaciones')).length, 'quedaron ubicaciones de prueba en el catálogo');
      } catch (e) { res.limpieza = String((e && e.message) || e); }
      // the journal (D-250), also when the cleanup failed: emptied, and no write without its note (lot 3 would upload it)
      try { await djLimpiar(); } catch (e) { res.limpieza = (res.limpieza ? res.limpieza + ' · ' : '') + String((e && e.message) || e); }
    }
    if (listo && !res.fallan && !res.limpieza) {     // sin fallos, la mesa de prueba se cierra (suelta el bloqueo de otras pestañas)
      await new Promise(r => { $('mesa').onload = r; $('mesa').src = 'about:blank'; });
    }
    lsVolver(ls0);
    res.ok = !res.error && !res.limpieza && lista.length > 0 && res.fallan === 0;
    window.RESULTADO = res;
    $('resumen').textContent = (res.error ? 'No se pudo pasar la batería: ' + res.error
      : `Mesa ${res.version}: ${res.pasan} pasan, ${res.fallan} fallan, de ${lista.length}.`)
      + (res.limpieza ? ' Limpieza: ' + res.limpieza : '');
    go.disabled = false;
    return res;
  }

  window.PRUEBAS = T.map(t => t.id);               // los ids, en su orden: tools/bateria.mjs comprueba que reparte estas y no otras (D-897)
  window.pasarBateria = pasar;
  $('go').disabled = false; $('go').onclick = pasar;
  $('resumen').textContent = `${T.length} pruebas listas.`;
BATERIA.llega();   // antes de `?auto`: si no, pasar() daría por roto este archivo
  if (new URLSearchParams(location.search).has('auto')) pasar();
