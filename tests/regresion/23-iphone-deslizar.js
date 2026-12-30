'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- Deslizar en el iPhone · lote 1: las listas (ZA) ----------
  const zaW = dz => W.document.querySelector(`#movil .mv-dzw[data-dz="${dz}"]`), zaDx = dz => parseFloat(zaW(dz).style.getPropertyValue('--dx')) || 0;
  const zaX = dz => new W.DOMMatrix(W.getComputedStyle(zaW(dz).firstElementChild).transform).m41;   // dónde está de verdad su fila
  const zaBotones = dz => [...zaW(dz).querySelectorAll('.mv-dzb')].map(b => [b.textContent.trim(), b.className.replace('mv-dzb ', '')]);
  // un deslizado con el dedo sobre la fila de ese envoltorio: lanzado (rápido) o soltado parado (despacio); devuelve si frenó la página
  const zaDesliza = (dz, ddx, ddy = 0, x0) => { const f = zaW(dz).firstElementChild, r = f.getBoundingClientRect(), x = x0 != null ? x0 : r.right - 30, y = r.top + r.height / 2; toqueMv(f, 'touchstart', x, y); let pre = null; for (let k = 1; k <= 4; k++) { const e = toqueMv(f, 'touchmove', x + ddx * k / 4, y + ddy * k / 4); if (pre === null) pre = e.defaultPrevented; } toqueMv(f, 'touchend', x + ddx, y + ddy); return pre; };
  const zaDespacio = async (dz, ddx) => { const f = zaW(dz).firstElementChild, r = f.getBoundingClientRect(), x = r.right - 30, y = r.top + r.height / 2; toqueMv(f, 'touchstart', x, y); for (let k = 1; k <= 4; k++) { await espera(40); toqueMv(f, 'touchmove', x + ddx * k / 4, y); } await espera(220); toqueMv(f, 'touchend', x + ddx, y); };
  const zaToque = el => { ok(el, 'falta lo que se toca'); el.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })); const a = W.document.activeElement; if (a && a !== W.document.body && a !== el && a.blur) a.blur(); el.click(); };   // un toque de verdad: su pointerdown, el foco que se va y después su click (lección 287)
  const zaAbre = async dz => { zaDesliza(dz, -150); await espera(60); await hasta(() => zaDx(dz) < 0, 3000, 'no se abrió la fila ' + dz); };   // con el Mac cargado llega más tarde de 60 ms

  prueba('ZA1', 'El motor de deslizar mueve también una fila hecha con fila() (D-500): sigue al dedo y se queda abierta del ancho de sus botones; de arriba abajo y desde el borde no se mueve; ni el toque que acaba un gesto ni el toque sobre la fila abierta abren su página, y sin deslizar la abre como antes; su línea de separación va a 84 px (la de una .fila), también entre una que se desliza y una que no; y una hoja que se abre cierra antes la fila abierta, para que su primer toque no se pierda', async () => {
    const key = await tableroMovil(); await sinTareas();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        ok(M.movil._t && M.movil._t.armarDz, 'el motor no se deja armar desde la prueba (M.movil._t.armarDz)');
        await irMovil('#tareas', '#movil .titulo');
        // una lista de prueba con filas como las de fila(): tres en su envoltorio y tres sueltas, en este orden: e e s e s s
        const f = (id, t) => `<button type="button" class="fila" data-ir="pub/${key}/${id}"><span class="tx"><span class="t1">${t}</span><span class="t2">fila de prueba</span></span><span class="chev"></span></button>`;
        const env = (dz, fila) => `<div class="mv-dzw mv-dzf" data-dz="${dz}">${fila}<div class="mv-dza" aria-hidden="true"><button type="button" class="mv-dzb gris" data-a="zanada"><span>Fecha</span></button><button type="button" class="mv-dzb elim" data-a="zanada"><span>Eliminar</span></button></div></div>`;
        const l = W.document.createElement('div'); l.className = 'lista';
        l.innerHTML = env('za1a', f('r1', 'Uno')) + env('za1b', f('r2', 'Dos')) + f('r3', 'Tres') + env('za1c', f('r4', 'Cuatro')) + f('r1', 'Cinco') + f('r2', 'Seis');
        W.document.querySelector('#movil main').prepend(l); M.movil._t.armarDz();
        const h0 = W.location.hash;
        igual(zaX('za1a'), 0, 'cerrada, su fila está movida');
        ok(!zaDesliza('za1a', -6, 80) && zaDx('za1a') === 0, 'un gesto de arriba abajo movió la fila o frenó la página');
        zaDesliza('za1a', -150, 0, 6); igual(zaDx('za1a'), 0, 'desde el borde se abrió');
        ok(zaDesliza('za1a', -150) === true, 'deslizar de lado no frenó la página'); await espera(450);
        igual([zaDx('za1a'), zaX('za1a')], [-176, -176], 'no quedó abierta del ancho de sus dos botones, o su fila no se movió');
        igual(Math.round(zaW('za1a').querySelector('.mv-dza').getBoundingClientRect().width), 176, 'sus botones no se ven del todo');
        zaToque(zaW('za1a').firstElementChild); await espera(450);
        ok(zaDx('za1a') === 0 && zaX('za1a') === 0 && W.location.hash === h0, 'un toque en la fila abierta abrió su página o no la cerró: ' + W.location.hash);
        await zaDespacio('za1b', -40); zaW('za1b').firstElementChild.click(); await espera(300);
        ok(zaDx('za1b') === 0 && W.location.hash === h0, 'el clic con el que acaba un gesto abrió su página: ' + W.location.hash);
        // la línea de separación: la de una .fila, con o sin envoltorio a cada lado; la primera, sin línea
        const linea = el => { const s = W.getComputedStyle(el, '::before'); return [s.content !== 'none', s.left, s.height]; };
        igual([zaW('za1b'), l.children[2], zaW('za1c'), l.children[4], l.children[5]].map(linea), Array(5).fill([true, '84px', '1px']), 'la línea entre filas');
        igual(W.getComputedStyle(zaW('za1a'), '::before').content, 'none', 'la primera fila lleva línea encima');
        // una hoja que llega con una fila abierta: la fila se cierra y el primer toque en la hoja cuenta
        await zaAbre('za1c'); await espera(650);   // pasado el freno del clic de su gesto
        W.document.querySelector('#movil [data-a="ncliente"]').click();   // sin su pointerdown: como una hoja que llega sola (un choque, una pregunta de un guardado); la del cliente de la barra (D-580: sin «+ Nuevo»)
        await hasta(() => W.document.querySelector('#movil .hoja.on'), 3000, 'la hoja del cliente'); await espera(60);
        igual(zaDx('za1c'), 0, 'la hoja se abrió con la fila abierta');
        zaToque(W.document.querySelector('#movil .hoja [data-a2="cancelar"]')); await espera(450);
        ok(!W.document.querySelector('#movil .hoja.on'), 'el primer toque en la hoja se perdió');
        // un gesto a medias cuando llega una hoja: al soltar, su fila no se queda abierta debajo (revisión en frío, F-8)
        { const f = zaW('za1b').firstElementChild, r = f.getBoundingClientRect(), x = r.right - 30, y = r.top + r.height / 2;
          toqueMv(f, 'touchstart', x, y); for (let k = 1; k <= 4; k++) toqueMv(f, 'touchmove', x - 150 * k / 4, y);
          ok(zaDx('za1b') < -100, 'el gesto no movía la fila');
          W.document.querySelector('#movil [data-a="ncliente"]').click(); await hasta(() => W.document.querySelector('#movil .hoja.on'), 3000, 'la hoja del cliente, con un gesto a medias');
          toqueMv(f, 'touchend', x - 150, y); await espera(700);   // pasado también el freno del clic de ese gesto
          igual(zaDx('za1b'), 0, 'un gesto acabado con una hoja encima dejó su fila abierta debajo');
          zaToque(W.document.querySelector('#movil .hoja [data-a2="cancelar"]')); await espera(450); ok(!W.document.querySelector('#movil .hoja.on'), 'el primer toque en esa hoja se perdió'); }
        // sin deslizar, un toque en una fila con su envoltorio abre su página, como antes (F-13)
        zaToque(zaW('za1c').firstElementChild); await hasta(() => W.location.hash === `#pub/${key}/r4`, 3000, 'un toque ya no abre la fila');
      } finally { await C.fin(); }
    });
  });

  const zaDos = [['Fecha', 'gris'], ['Eliminar', 'elim']];
  const zaLinea = el => { const s = W.getComputedStyle(el, '::before'); return s.content === 'none' ? null : s.left; };
  prueba('ZA2', 'Una sesión o una reunión se desliza en Tareas (D-501, sustituye en parte D-388): «Fecha» y «Eliminar», y una tarea sigue con su «Eliminar»; «Fecha» abre la hoja «Fecha y hora» de su página con su dato leído antes (su día, su hora, su fin, «Sin fecha») y con la fila ya cerrada: el primer toque en la hoja cuenta; guardar no sale de Tareas y la fila enseña ya su fecha nueva con el aro; «Eliminar» hace la pregunta de D-460 (qué es, su fecha, de qué web se quita, «No se puede deshacer.»), «No, dejarla» no escribe y «Eliminar» saca la fila sin salir de Tareas, por su cola, sin «Deshacer»; y mirar (abrir y cerrar la fila y sus hojas) no escribe', async () => {   // al día a propósito (D-762): sus sesiones, en «Esta semana», con su día a la derecha (D-767); la que se queda sin fecha, en «Sin fecha»
    const key = await tableroMovil(); await sinTareas();
    await taSes('ss-za2a', { txt: 'Sesión ZA2', fecha: `${MES}-12`, hora: '10:00', fin: { fecha: `${MES}-12`, hora: '12:00' }, clientes: [CLIENTE], clase: 'foto' });
    await taSes('ss-za2b', { txt: 'Reunión ZA2', fecha: `${MES}-13`, hora: '18:00', clientes: [CLIENTE], clase: 'reunion' });
    await taSes('ss-za2c', { txt: 'Mañana ZA2', fecha: `${MES}-11`, hora: '09:00', clientes: [CLIENTE], clase: 'video', visible: false });
    await M._in.idbPut('tareas', 'tkza2tarea00001', { id: 'tkza2tarea00001', tipo: 'tarea', txt: 'Tarea ZA2', fecha: `${MES}-12`, creada: '2026-11-01T09:00:00.000Z', at: '2026-11-01T09:00:00.000Z' });
    await M.personal._p.cargarTK();
    try {
      await conWeb(async sv => {
        wbSesion(); ok((await M.web.enviar()).ok, 'no se envió');
        sv.db.sesiones = sv.db.sesiones.filter(x => x.id !== 'ss-za2b');   // la reunión: su web no la tiene
        await enMovilPagina(async () => {
          sv.enMarco(); wbSesion();
          const C = await nubeCara(key);
          try {
            relojEn('2026-11-10T10:00:00+01:00'); await M.movil.releer();
            await irMovil('#tareas/semana', '#movil .mv-dzw[data-dz="ss-za2a"]');
            igual([zaBotones('ss-za2a'), zaBotones('ss-za2b'), zaBotones('tkza2tarea00001')], [zaDos, zaDos, [['Eliminar', 'elim']]], 'los botones de cada fila');
            ok(zaW('ss-za2a').firstElementChild.matches('.tarea') && zaW('ss-za2a').querySelector('.casilla[data-a="hecha"]') && !zaW('ss-za2a').classList.contains('mv-dzf'), 'en Tareas su fila ya no es una tarea con casilla');
            const col = v => { const x = W.document.createElement('i'); x.style.color = `var(${v})`; W.document.getElementById('movil').append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };
            igual(W.getComputedStyle(zaW('ss-za2a').querySelector('[data-a="dzseselim"]')).backgroundColor, col('--acc'), '«Eliminar» no va en terracota');
            ok(zaW('ss-za2a').querySelector('.mv-dza').getAttribute('aria-hidden') === 'true' && [...zaW('ss-za2a').querySelectorAll('.mv-dzb')].every(b => b.tabIndex === -1), 'cerrada, sus botones se leen');
            // mirar no escribe: abrir y cerrar la fila, su hoja de fecha y su pregunta
            const esc = contarEscrituras();
            await zaAbre('ss-za2a'); igual(zaDx('ss-za2a'), -176, 'abierta del ancho de sus dos botones');
            ok(zaW('ss-za2a').querySelector('.mv-dza').getAttribute('aria-hidden') === 'false' && [...zaW('ss-za2a').querySelectorAll('.mv-dzb')].every(b => b.tabIndex === 0), 'abierta, sus botones no se leen ni se alcanzan');
            { const bF = zaW('ss-za2a').querySelector('[data-a="dzsesfecha"]'); bF.focus(); zaToque(bF); }   // con el foco en su botón, como en un navegador que lo da al pulsar
            let h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
            igual(zaDx('ss-za2a'), 0, 'la hoja se abrió con la fila abierta');
            igual([h.querySelector('h2').textContent, h.querySelector('.ex').textContent, (h.querySelector('.sd.sel') || { dataset: {} }).dataset.dia, h.querySelector('[data-rueda="h"]').getAttribute('aria-valuetext'), h.querySelector('[data-rueda="m"]').getAttribute('aria-valuetext'), (h.querySelector('[data-dur]') || {}).textContent, h.querySelector('[data-a2="sinfecha"]').disabled],
              ['Fecha y hora', 'Sesión ZA2', `${MES}-12`, '10', '00', 'Termina a las 12:00.', false], 'su hoja, con su dato');
            zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450);
            ok(!W.document.querySelector('#movil .hoja.on'), 'el primer toque en la hoja («Cancelar») se perdió');
            { const af = W.document.activeElement; ok(af && zaW('ss-za2a').contains(af) && !af.classList.contains('mv-dzb'), 'al cerrarse la hoja, el foco no volvió a su fila, o volvió a un botón que ya no se ve (F-15): ' + (af && (af.className || af.tagName))); }
            await zaAbre('ss-za2a'); zaToque(zaW('ss-za2a').querySelector('[data-a="dzseselim"]'));
            h = await hojaCara('.mv-conf', 'su pregunta');
            igual([h.querySelector('h2').textContent, h.querySelector('.mv-conf-x').textContent], ['¿Eliminar «Sesión ZA2»?', 'Sesión del jue 12 nov · 10:00. Se quita también de la web de Cliente de prueba. No se puede deshacer.'], 'su pregunta, la de su página, con su web ya leída');
            igual([...h.querySelectorAll('.botones button')].map(x => [x.textContent, x.className]), [['Eliminar', 'btn pri'], ['No, dejarla', 'btn sua']], 'sus botones');
            zaToque(h.querySelector('[data-a2="no"]')); await espera(450);
            ok(!W.document.querySelector('#movil .hoja.on'), '«No, dejarla» no la cerró');
            igual([esc.total, json(ycColas())], [0, json({ 'mesa-movil-ops': [], 'mesa-movil-ops2': [], 'mesa-movil-ops3': [], 'mesa-movil-ops4': [], 'mesa-movil-ops5': [] })], 'mirar escribió: ' + esc.de.join(', '));
            // «Fecha»: otro día; guardar no sale de Tareas y la fila ya lo dice
            await zaAbre('ss-za2a'); zaToque(zaW('ss-za2a').querySelector('[data-a="dzsesfecha"]')); h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
            zaToque(h.querySelector(`[data-dia="${MES}-20"]`)); ok(h.querySelector(`.sd.sel[data-dia="${MES}-20"]`), 'el día tocado no quedó elegido');
            C.corte.demora = 400; zaToque(h.querySelector('[data-a2="guardar"]')); await espera(120);
            igual([W.location.hash, json(ycColas()['mesa-movil-ops2'])], ['#tareas/semana', json(['sesInicio'])], 'guardar salió de Tareas o no fue a su cola');
            const t2a = () => W.document.querySelector('#movil [data-a="tver"][data-id="ss-za2a"]').closest('.tarea');
            ok(t2a().querySelector('.mv-gira') && /^vie\s20\snov, 10:00$/.test(mvTxt(t2a().querySelector('.mv-td'))), 'la fila no enseña su fecha nueva mientras se guarda: ' + mvTxt(t2a()));
            ok(!zaW('ss-za2a'), 'mientras se guarda su fecha, la fila se sigue deslizando: sus botones abrirían la hoja con el dato de antes (F-2)');
            C.corte.demora = 0;
            await hasta(async () => { const r = await M._in.idbGet('tareas', 'ss-za2a'); return r.fecha === `${MES}-20` && r.hora === '10:00' && r.fin && r.fin.fecha === `${MES}-20` && r.fin.hora === '12:00' && /Guardado/.test(avisoCara()); }, 15000, 'su fecha nueva, con su fin movido');
            await hasta(() => zaW('ss-za2a') && !zaW('ss-za2a').querySelector('.mv-gira'), 6000, 'la fila, ya guardada');
            // la reunión, que su web no tiene: su pregunta no dice nada de su web
            await zaAbre('ss-za2b'); zaToque(zaW('ss-za2b').querySelector('[data-a="dzseselim"]')); h = await hojaCara('.mv-conf', 'su pregunta');
            igual(h.querySelector('.mv-conf-x').textContent, 'Reunión del vie 13 nov · 18:00. No se puede deshacer.', 'una que su web no tiene');
            zaToque(h.querySelector('[data-a2="no"]')); await espera(450);
            // «Sin fecha» desde su fila: mientras se guarda, sin día ni hora suelta, y lo mismo al acabar (F-9, R-3)
            await zaAbre('ss-za2b'); zaToque(zaW('ss-za2b').querySelector('[data-a="dzsesfecha"]')); h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
            C.corte.demora = 400; zaToque(h.querySelector('[data-a2="sinfecha"]')); await espera(120);
            ok(!W.document.querySelector('#movil [data-a="tver"][data-id="ss-za2b"]'), 'sin fecha, sigue en Esta semana'); await irMovil('#tareas/sinfecha', '#movil [data-a="tver"][data-id="ss-za2b"]');   // ya en su parte, mientras se guarda
            const t2b = () => W.document.querySelector('#movil [data-a="tver"][data-id="ss-za2b"]').closest('.tarea'), m2b = mvTxt(t2b().querySelector('.tx'));
            ok(t2b().querySelector('.mv-gira') && !/\d\d:\d\d|nov/.test(m2b), 'mientras se guarda «Sin fecha», la fila enseña su día o su hora suelta: ' + m2b);
            C.corte.demora = 0;
            await hasta(async () => !(await M._in.idbGet('tareas', 'ss-za2b')).fecha && /Guardado/.test(avisoCara()), 15000, 'sin fecha, guardado');
            await hasta(() => zaW('ss-za2b') && !zaW('ss-za2b').querySelector('.mv-gira'), 6000, 'la reunión sin fecha, ya guardada');
            igual(mvTxt(zaW('ss-za2b').querySelector('.tx')), m2b, 'al acabar de guardar, la fila enseña otra cosa que mientras se guardaba');
            await irMovil('#tareas/semana', '#movil .mv-dzw[data-dz="ss-za2c"]');
            // una de mañana: «de mañana», no «del mañana» (revisión estética, E-1)
            await zaAbre('ss-za2c'); zaToque(zaW('ss-za2c').querySelector('[data-a="dzseselim"]')); h = await hojaCara('.mv-conf', 'su pregunta');
            igual(h.querySelector('.mv-conf-x').textContent, 'Sesión de mañana · 09:00. No se puede deshacer.', 'la de mañana');
            zaToque(h.querySelector('[data-a2="no"]')); await espera(450);
            // «Eliminar»: la fila sale, Tareas se queda, su cola, lo que pasó y sin «Deshacer»
            sinAviso(); await zaAbre('ss-za2a'); zaToque(zaW('ss-za2a').querySelector('[data-a="dzseselim"]')); h = await hojaCara('.mv-conf', 'su pregunta');
            igual(h.querySelector('.mv-conf-x').textContent, 'Sesión del vie 20 nov · 10:00. Se quita también de la web de Cliente de prueba. No se puede deshacer.', 'su fecha nueva en la pregunta');
            // con la pregunta abierta llega algo de la nube (un repintado que espera): la fila sale igual, sin volver entera a mitad (F-5)
            const nodo2 = zaW('ss-za2a');
            await M._in.idbPut('tareas', 'tkza2tarea00001', { id: 'tkza2tarea00001', tipo: 'tarea', txt: 'Tarea ZA2 cambiada', fecha: `${MES}-12`, creada: '2026-11-01T09:00:00.000Z', at: '2026-11-02T09:00:00.000Z' });
            await M.personal._p.cargarTK(); await M.movil.releer();
            ok(!/cambiada/.test(mvTxt(zaW('tkza2tarea00001'))), 'el repintado no esperó a la pregunta');
            C.corte.demora = 400; zaToque(h.querySelector('[data-a2="si"]')); await espera(60);
            ok(zaW('ss-za2a') === nodo2 && nodo2.classList.contains('dz-sale') && W.location.hash === '#tareas/semana', 'la fila no sale (o se repintó a mitad de salir) o se salió de Tareas: ' + W.location.hash);
            await hasta(() => json(ycColas()['mesa-movil-ops5']) === json(['citaEliminar']), 3000, 'su operación, en su cola');
            await hasta(() => !zaW('ss-za2a'), 3000, 'que la fila ya no esté');
            C.corte.demora = 0;
            await hasta(() => /Sesión eliminada/.test(avisoCara()), 15000, '«Sesión eliminada»');
            igual([avisoCara(), W.location.hash], ['Sesión eliminada. Se quitó de la web de Cliente de prueba.', '#tareas/semana'], 'el aviso (sin «Deshacer») y dónde se queda');
            ok(!(await M._in.idbGet('tareas', 'ss-za2a')) && !sv.db.sesiones.some(x => x.id === 'ss-za2a') && (await M._in.idbGet('tareas', 'ss-za2b')), 'sigue en la Mesa o en su web, o se fue la otra');
            await hasta(() => zaW('tkza2tarea00001') && /Tarea ZA2 cambiada/.test(mvTxt(zaW('tkza2tarea00001'))), 6000, 'lo que llegó con la pregunta abierta, ya pintado');
          } finally { W.localStorage.removeItem('mesa-movil-ops2'); await C.fin(); }
        });
      });
    } finally { await sinTareas(); }
  });

  prueba('ZA3', 'Una sesión o una reunión se desliza en la página de un esporádico (D-501): cada cita de su agenda, una fila en su envoltorio con «Fecha» y «Eliminar» y su línea a 84 px; «Fecha» de una sin día abre su hoja sin día elegido y con «Sin fecha» apagado; al guardar, la página se queda y la fila dice ya su día nuevo con el aro en el sitio de su flecha; «Eliminar» pregunta y, al aceptar, la fila sale y la página se queda', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00'); const key = M.status().key;
    try {
      await epListo();
      const { e, s1, s2, s3 } = await epCliente('za3esp', 'Taller ZA3', { sinCobro: true });
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-19T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#esp/' + e.id, `#movil .mv-dzw[data-dz="${s2.id}"]`);
          for (const s of [s1, s2, s3]) { ok(zaW(s.id) && zaW(s.id).classList.contains('mv-dzf') && zaW(s.id).firstElementChild.matches(`button.fila[data-ir="ses/${s.id}"]`), 'una cita sin su envoltorio de fila'); igual(zaBotones(s.id), zaDos, 'sus botones'); }
          igual([s1, s2, s3].map(s => zaLinea(zaW(s.id))), [null, null, null], 'cada cita va sola en su grupo: sin línea encima');
          // «Fecha» de la que no tiene día
          await zaAbre(s3.id); zaToque(zaW(s3.id).querySelector('[data-a="dzsesfecha"]'));
          let h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
          igual([h.querySelector('.ex').textContent, !!h.querySelector('.sd.sel'), h.querySelector('[data-a2="sinfecha"]').disabled, zaDx(s3.id)], ['Sin día za3esp', false, true, 0], 'la hoja de una sin día');
          zaToque(h.querySelector('[data-dia="2026-11-25"]')); ok(h.querySelector('.sd.sel[data-dia="2026-11-25"]'), 'el primer toque en la hoja se perdió');
          C.corte.demora = 400; zaToque(h.querySelector('[data-a2="guardar"]')); await espera(120);
          const f3 = W.document.querySelector(`#movil button.fila[data-ir="ses/${s3.id}"]`);
          ok(!zaW(s3.id), 'mientras se guarda su fecha, la cita se sigue deslizando (F-2)');
          ok(W.location.hash === '#esp/' + e.id && f3.querySelector('.mv-gira') && !f3.querySelector('.chev') && /Sesión · mié 25 nov/.test(mvTxt(f3.querySelector('.t2'))), 'se salió de su página o la fila no dice su día nuevo: ' + W.location.hash + ' · ' + mvTxt(f3));
          C.corte.demora = 0;
          await hasta(async () => (await M._in.idbGet('tareas', s3.id)).fecha === '2026-11-25' && /Guardado/.test(avisoCara()), 15000, 'su día nuevo');
          await hasta(() => zaW(s3.id) && !zaW(s3.id).querySelector('.mv-gira') && zaW(s3.id).querySelector('.chev'), 6000, 'la fila, ya guardada, con su flecha');
          igual([zaLinea(zaW(s2.id)), zaLinea(zaW(s3.id))], [null, '84px'], 'ya en «Próximas», tras la reunión: su línea, a 84 px');
          // «Eliminar» de la pasada: su pregunta; al aceptar, la fila sale y la página se queda
          sinAviso(); await zaAbre(s1.id); zaToque(zaW(s1.id).querySelector('[data-a="dzseselim"]')); h = await hojaCara('.mv-conf', 'su pregunta');
          igual([h.querySelector('h2').textContent, h.querySelector('.mv-conf-x').textContent], ['¿Eliminar «Pasada za3esp»?', 'Sesión del mar 3 nov · 10:00. No se puede deshacer.'], 'su pregunta');
          zaToque(h.querySelector('[data-a2="si"]')); await espera(60);
          ok(zaW(s1.id).classList.contains('dz-sale') && W.location.hash === '#esp/' + e.id, 'la fila no sale o se salió de su página');
          await hasta(async () => !(await M._in.idbGet('tareas', s1.id)) && /Sesión eliminada/.test(avisoCara()), 15000, 'eliminarla');
          await hasta(() => !zaW(s1.id) && zaW(s2.id) && zaW(s3.id), 6000, 'su agenda sin ella');
          igual(W.location.hash, '#esp/' + e.id, 'se salió de su página');
        } finally { W.localStorage.removeItem('mesa-movil-ops2'); await C.fin(); }
      });
    } finally { await sinTareas(); }
  });

  prueba('ZA4', 'Una sesión o una reunión se desliza en la página de un cliente de solo contenido (D-501): «Fecha» y «Eliminar» en cada una de «Sesiones», con su línea a 84 px; guardar otra fecha deja la página y la fila la dice ya con su aro; «Eliminar» pregunta y la fila sale sin salir de la página; sin red, el botón de una fila que quedó abierta dice que no se puede y no abre nada', async () => {
    const key = await tableroContenido();
    await taSes('ss-za4a', { txt: 'Sesión ZA4', fecha: '2026-11-12', hora: '10:00', clientes: [CLIENTE], clase: 'video' });
    await taSes('ss-za4b', { txt: 'Reunión ZA4', fecha: '2026-11-14', clientes: [CLIENTE], clase: 'reunion' });
    await M.personal._p.cargarTK();
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#cli/' + CLIENTE, '#movil .mv-dzw[data-dz="ss-za4a"]');
          igual([zaBotones('ss-za4a'), zaBotones('ss-za4b'), zaLinea(zaW('ss-za4a')), zaLinea(zaW('ss-za4b'))], [zaDos, zaDos, null, '84px'], 'sus botones y la línea entre las dos');
          ok(zaW('ss-za4a').classList.contains('mv-dzf') && zaW('ss-za4a').firstElementChild.matches('button.fila[data-ir="ses/ss-za4a"]'), 'su fila no va en su envoltorio');
          await zaAbre('ss-za4a'); zaToque(zaW('ss-za4a').querySelector('[data-a="dzsesfecha"]'));
          let h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
          igual([h.querySelector('.ex').textContent, (h.querySelector('.sd.sel') || { dataset: {} }).dataset.dia], ['Sesión ZA4', '2026-11-12'], 'su hoja');
          zaToque(h.querySelector('[data-dia="2026-11-20"]'));
          C.corte.demora = 400; zaToque(h.querySelector('[data-a2="guardar"]')); await espera(120);
          const fA = () => W.document.querySelector('#movil button.fila[data-ir="ses/ss-za4a"]');
          ok(W.location.hash === '#cli/' + CLIENTE && !zaW('ss-za4a') && fA().querySelector('.mv-gira') && fA().querySelector('.hr').textContent === '20 nov', 'se salió de su página, la fila no dice su día nuevo o se sigue deslizando: ' + mvTxt(fA()));
          C.corte.demora = 0;
          await hasta(async () => (await M._in.idbGet('tareas', 'ss-za4a')).fecha === '2026-11-20' && /Guardado/.test(avisoCara()), 15000, 'su día nuevo');
          await hasta(() => zaW('ss-za4a') && !zaW('ss-za4a').querySelector('.mv-gira'), 6000, 'la fila, ya guardada, otra vez deslizable');
          // «Sin fecha» desde su fila: mientras se guarda, sin día y sin hora (su hora, sola, saltaría al releer: F-9)
          await zaAbre('ss-za4a'); zaToque(zaW('ss-za4a').querySelector('[data-a="dzsesfecha"]')); h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
          C.corte.demora = 400; zaToque(h.querySelector('[data-a2="sinfecha"]')); await espera(120);
          const t4 = mvTxt(fA().querySelector('.t2'));
          ok(fA().querySelector('.hr').textContent === 'Sin fecha' && fA().querySelector('.mv-gira'), 'mientras se guarda «Sin fecha», la fila enseña un día o no lleva su aro: ' + mvTxt(fA()));
          C.corte.demora = 0;
          await hasta(async () => !(await M._in.idbGet('tareas', 'ss-za4a')).fecha && /Guardado/.test(avisoCara()), 15000, 'sin fecha, guardado');
          await hasta(() => zaW('ss-za4a') && !zaW('ss-za4a').querySelector('.mv-gira'), 6000, 'la fila sin fecha, ya guardada');
          igual([zaW('ss-za4a').querySelector('.hr').textContent, mvTxt(zaW('ss-za4a').querySelector('.t2'))], ['Sin fecha', t4], 'al acabar de guardar, la fila enseña otra cosa que mientras se guardaba (su hora salta)');
          // sin red, con una fila que quedó abierta: lo dice y no abre nada
          await zaAbre('ss-za4b'); sinAviso();
          W.dispatchEvent(new W.Event('offline')); await espera(200);
          const bF = zaW('ss-za4b') && zaW('ss-za4b').querySelector('[data-a="dzsesfecha"]'); ok(bF && zaDx('ss-za4b') === -176, 'al irse la red la fila abierta se repintó'); bF.click(); await espera(300);
          ok(!W.document.querySelector('#movil .hoja.on') && /Sin conexión: no se puede cambiar\./.test(avisoCara()) && zaDx('ss-za4b') === 0, 'sin red abrió su hoja, no lo dijo o dejó la fila abierta: ' + avisoCara());
          ok(!zaDesliza('ss-za4b', -150) && zaDx('ss-za4b') === 0, 'sin red se deslizó');
          W.dispatchEvent(new W.Event('online')); await espera(200);
          // «Eliminar» la reunión
          sinAviso(); await zaAbre('ss-za4b'); zaToque(zaW('ss-za4b').querySelector('[data-a="dzseselim"]')); h = await hojaCara('.mv-conf', 'su pregunta');
          igual([h.querySelector('h2').textContent, h.querySelector('.mv-conf-x').textContent], ['¿Eliminar «Reunión ZA4»?', 'Reunión del sáb 14 nov. No se puede deshacer.'], 'su pregunta');
          zaToque(h.querySelector('[data-a2="si"]')); await espera(60);
          ok(zaW('ss-za4b').classList.contains('dz-sale'), 'la fila no sale');
          await hasta(async () => !(await M._in.idbGet('tareas', 'ss-za4b')) && /Reunión eliminada/.test(avisoCara()), 15000, 'eliminarla');
          await hasta(() => !zaW('ss-za4b') && zaW('ss-za4a'), 6000, 'sus sesiones sin ella');
          igual(W.location.hash, '#cli/' + CLIENTE, 'se salió de su página');
        } finally { W.dispatchEvent(new W.Event('online')); W.localStorage.removeItem('mesa-movil-ops2'); await C.fin(); }
      });
    } finally { await sinTareas(); }
  });

  const zaPub = [['Fecha', 'gris'], ['Cancelar', 'elim']];
  const zaSlot = async (key, id) => (await M._in.idbGet('boards', key)).slots.find(x => x.id === id);
  prueba('ZA5', 'Una publicación se desliza en la lista del mes (D-502, completa D-461): «Fecha» y «Cancelar» (en terracota); una que ya salió no se desliza y un toque la abre como antes; «Fecha» abre la hoja de su página con los días de su tablero y, de una Programada, su aviso de Zernio, y guardar deja la lista y la fila con su aro; «Cancelar» abre directa la pregunta de D-461 (sin pasar por «Estado»), con su motivo y la línea de dónde sigue programada; «No, dejarla» no escribe; al cancelar, la fila se queda en la lista, ya cancelada y sin deslizarse', async () => {
    const key = await tableroMovil();
    ok(!M.setEstado('r4', 'programado')[0].error, 'no se programó el reel'); await M.flush();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        relojEn('2026-11-05T13:00:00+01:00'); await M.movil.releer();
        const k = id => key + '|' + id, lista = `#mes/${key}/lista`;
        await irMovil(lista, `#movil .mv-dzw[data-dz="${k('r1')}"]`);
        for (const id of ['r1', 'r2', 'r4']) { ok(zaW(k(id)) && zaW(k(id)).classList.contains('mv-dzf') && zaW(k(id)).firstElementChild.matches(`button.fila[data-ir="pub/${key}/${id}"]`), 'sin su envoltorio: ' + id); igual(zaBotones(k(id)), zaPub, 'sus botones'); }
        ok(!zaW(k('r3')) && W.document.querySelector(`#movil .lista > button.fila[data-ir="pub/${key}/r3"]`), 'una que ya salió se desliza');
        igual([...zaW(k('r1')).querySelectorAll('.mv-dzb')].map(b => b.getBoundingClientRect().width), [0, 0], 'cerrada, sus botones ocultos miden algo (una diana de menos de 44 px)');
        const col = v => { const x = W.document.createElement('i'); x.style.color = `var(${v})`; W.document.getElementById('movil').append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };
        igual(W.getComputedStyle(zaW(k('r1')).querySelector('[data-a="dzpubcanc"]')).backgroundColor, col('--acc'), '«Cancelar» no va en terracota');
        ok(zaW(k('r1')).querySelector('[data-a="dzpubcanc"] svg circle') && !zaW(k('r1')).querySelector('[data-a="dzpubfecha"] svg circle'), '«Cancelar» lleva el aspa suelta (se lee como «cerrar» y se ve más pequeña que el calendario de al lado)');
        zaToque(zaW(k('r1')).firstElementChild); await hasta(() => W.location.hash === `#pub/${key}/r1`, 3000, 'un toque ya no abre la publicación');
        await irMovil(lista, `#movil .mv-dzw[data-dz="${k('r4')}"]`);
        // mirar no escribe: abrir y cerrar la fila y su pregunta
        const esc = contarEscrituras();
        await zaAbre(k('r1')); zaToque(zaW(k('r1')).querySelector('[data-a="dzpubcanc"]')); { const hq = await hojaCara('.mv-conf', 'su pregunta'); zaToque(hq.querySelector('[data-a2="cancelar"]')); await espera(450); }
        igual([esc.total, JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]').length], [0, 0], 'mirar escribió: ' + esc.de.join(', '));
        // «Fecha» de una Programada
        const hr0 = zaW(k('r4')).querySelector('.hr').getBoundingClientRect().right;
        await zaAbre(k('r4')); igual(zaDx(k('r4')), -176, 'abierta del ancho de sus dos botones');
        zaToque(zaW(k('r4')).querySelector('[data-a="dzpubfecha"]'));
        let h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
        igual([h.querySelector('h2').textContent, h.querySelector('.ex').textContent, (h.querySelector('.sd.sel') || { dataset: {} }).dataset.dia, h.querySelector('[aria-label="Mes anterior"]').disabled, /Ya está programada en Instagram/.test(mvTxt(h.querySelector('.aviso'))), zaDx(k('r4'))],
          ['Fecha y hora', 'Reel 1.4 · Reel', `${MES}-06`, true, true, 0], 'su hoja, la de su página, con los días de su tablero y la fila cerrada');
        zaToque(h.querySelector(`[data-dia="${MES}-10"]`)); ok(h.querySelector(`.sd.sel[data-dia="${MES}-10"]`), 'el primer toque en la hoja se perdió');
        zaToque(h.querySelector('[data-a2="sinhora"]')); ok(h.querySelector('[data-a2="ponhora"]'), '«Sin hora» no quitó las ruedas');   // otro día y sin hora: lo nuevo no es lo de antes (F-4)
        C.corte.demora = 400; zaToque(h.querySelector('[data-a2="guardar"]')); await espera(120);
        const f4 = W.document.querySelector(`#movil button.fila[data-ir="pub/${key}/r4"]`);
        ok(W.location.hash === lista && f4.querySelector('.mv-gira') && !f4.querySelector('.chev') && f4.querySelector('.hr').textContent === 'Sin hora', 'guardar salió de la lista o la fila no dice lo nuevo con su aro: ' + W.location.hash + ' · ' + mvTxt(f4));
        ok(!zaW(k('r4')), 'mientras se guarda, la fila se sigue deslizando: sus botones abrirían la hoja con el dato de antes (F-2)');
        igual(JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]').map(o => o.campo), ['fecha'], 'su operación');
        ok(hr0 > 0 && Math.abs(f4.querySelector('.hr').getBoundingClientRect().right - hr0) < 0.5, 'la hora se mueve al cambiar su flecha por el aro: ' + hr0 + ' → ' + f4.querySelector('.hr').getBoundingClientRect().right);
        C.corte.demora = 0;
        await hasta(async () => String((await zaSlot(key, 'r4')).date) === `${MES}-10`, 15000, 'su fecha nueva, sin hora');
        await hasta(() => zaW(k('r4')) && !zaW(k('r4')).querySelector('.mv-gira') && zaW(k('r4')).querySelector('.chev'), 6000, 'la fila, ya guardada');
        // «Cancelar» de esa Programada (un reel): directa su pregunta, con su línea; «No, dejarla» no escribe
        sinAviso(); await zaAbre(k('r4')); zaToque(zaW(k('r4')).querySelector('[data-a="dzpubcanc"]'));
        h = await hojaCara('.mv-conf', 'su pregunta');
        const n4 = (await zaSlot(key, 'r4')).name; ok(n4, 'el reel sin nombre');   // al cambiar de semana la Mesa le pone el nombre que le toca
        igual([h.querySelector('h2').textContent, !!h.querySelector('.estado-op'), h.querySelector('[data-mot]').placeholder, (h.querySelector('.mv-conf-z') || {}).textContent, zaDx(k('r4'))],
          [`¿Cancelar «${n4}»?`, false, 'Motivo (opcional)', 'Está programada en Edits: cancelarla aquí no la quita de allí.', 0], 'su pregunta, la de D-461, sin el paso de «Estado»');
        igual([...h.querySelectorAll('.botones button')].map(x => [x.textContent, x.className]), [['Sí, cancelar', 'btn pri'], ['No, dejarla', 'btn sua']], 'sus botones');
        ok(/^[A-ZÁÉÍÓÚ][a-záéíóú]{2} 10 nov$/.test(h.querySelector('.mv-conf-x').textContent) && W.document.activeElement !== h.querySelector('[data-mot]'), 'su fecha, o abre el teclado sin tocar el motivo: ' + h.querySelector('.mv-conf-x').textContent);
        zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450);
        ok(!W.document.querySelector('#movil .hoja.on') && !JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]').length, '«No, dejarla» no la cerró o apuntó algo');
        // cancelar una sin programar, con su motivo: la fila se queda en la lista, ya cancelada
        await zaAbre(k('r2')); zaToque(zaW(k('r2')).querySelector('[data-a="dzpubcanc"]')); h = await hojaCara('.mv-conf', 'su pregunta');
        ok(!h.querySelector('.mv-conf-z'), 'la línea de Zernio en una que no está programada');
        h.querySelector('[data-mot]').value = 'Otra campaña';
        C.corte.demora = 400; zaToque(h.querySelector('[data-a2="cancelarpub"]')); await espera(120);
        const f2 = () => W.document.querySelector(`#movil button.fila[data-ir="pub/${key}/r2"]`);
        ok(W.location.hash === lista && !zaW(k('r2')) && f2() && /Cancelado/.test(mvTxt(f2().querySelector('.t2'))) && f2().querySelector('.mv-gira'), 'mientras se guarda no se ve cancelada, o se sigue deslizando: ' + mvTxt(f2()));
        C.corte.demora = 0;
        await hasta(async () => { const e = (await zaSlot(key, 'r2')).estado; return e && e.v === 'cancelado' && e.motivo === 'Otra campaña' && /Guardado/.test(avisoCara()); }, 15000, 'el estado guardado, con su motivo');
        await hasta(() => f2() && !f2().querySelector('.mv-gira') && !zaW(k('r2')) && /Cancelado/.test(mvTxt(f2().querySelector('.t2'))), 6000, 'la fila, ya cancelada y sin deslizarse');
      } finally { await C.fin(); }
    });
  });

  prueba('ZA6', 'Una publicación se desliza también en el día elegido del calendario (D-502): «Fecha» abre su hoja; al cancelarla, como allí las canceladas no se listan, su fila sale plegándose y su punto se va del día mientras se guarda, sin salir del calendario', async () => {
    const key = await tableroMovil();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        relojEn('2026-11-02T10:00:00+01:00'); await M.movil.releer();
        const k2 = key + '|r2', cal = `#mes/${key}/cal`, puntos = () => W.document.querySelectorAll(`#movil .cd[data-d="${MES}-04"] .p i`).length;
        await irMovil(cal, '#movil .cal'); clicCara(`#movil .cd[data-d="${MES}-04"]`);
        await hasta(() => zaW(k2), 3000, 'su fila en el día elegido');
        igual([zaBotones(k2), puntos()], [zaPub, 1], 'sus botones y su punto en el día');
        await zaAbre(k2); zaToque(zaW(k2).querySelector('[data-a="dzpubfecha"]'));
        let h = await hojaCara('.selcal', 'su hoja «Fecha y hora»'); igual([h.querySelector('.ex').textContent, zaDx(k2)], ['Carrusel 1.2 · Carrusel', 0], 'su hoja');
        zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450); ok(!W.document.querySelector('#movil .hoja.on'), 'la hoja no se cerró');
        await zaAbre(k2); zaToque(zaW(k2).querySelector('[data-a="dzpubcanc"]')); h = await hojaCara('.mv-conf', 'su pregunta');
        C.corte.demora = 500; zaToque(h.querySelector('[data-a2="cancelarpub"]')); await espera(60);
        ok(zaW(k2) && zaW(k2).classList.contains('dz-sale'), 'su fila no sale plegándose');
        await hasta(() => !zaW(k2) && !W.document.querySelector(`#movil [data-ir="pub/${key}/r2"]`), 3000, 'que su fila ya no esté');
        igual([puntos(), /Nada ese día\./.test(mvTxt(W.document.querySelector('#movil main'))), W.location.hash], [0, true, cal], 'su punto sigue en el día, el día no dice que está vacío o se salió del calendario');
        C.corte.demora = 0;
        await hasta(async () => ((await zaSlot(key, 'r2')).estado || {}).v === 'cancelado' && /Guardado/.test(avisoCara()), 15000, 'el estado guardado');
        igual([puntos(), W.location.hash], [0, cal], 'tras guardar');
      } finally { await C.fin(); }
    });
  });

  prueba('ZA7', 'Los botones de una fila deslizada no abren nada con datos a medias (D-501, D-502): si la sesión no se pudo leer, lo dice y no abre; si ya no está (se quitó en otro aparato), lo dice y su fila se va; un doble toque abre una sola hoja; si se cambia de pantalla mientras lee, no abre nada; y de una publicación cuyo tablero no se pudo leer, ni «Fecha» ni «Cancelar» abren: lo dicen', async () => {
    const key = await tableroMovil(); await sinTareas();
    await taSes('ss-za7a', { txt: 'Sesión ZA7', fecha: `${MES}-12`, hora: '10:00', clientes: [CLIENTE], clase: 'foto' });
    await taSes('ss-za7b', { txt: 'Otra ZA7', fecha: `${MES}-13`, hora: '11:00', clientes: [CLIENTE], clase: 'video' });
    await M._in.idbPut('tareas', 'ss-za7c', { id: 'ss-za7c', tipo: 'sesion', txt: 'Hecha hoy ZA7', creada: '2026-11-01T09:00:00.000Z', at: '2026-11-02T08:00:00.000Z', clientes: [CLIENTE], fecha: `${MES}-02`, hora: '08:00', hecha: '2026-11-02T08:00:00.000Z', sesion: { clase: 'foto', visible: false, plantilla: 1, apartados: [] } });
    await M.personal._p.cargarTK();
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-02T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#tareas/semana', '#movil .mv-dzw[data-dz="ss-za7a"]');   // al día a propósito (D-764): las dos, en «Más adelante», de Esta semana
          const SM = M.sesiones.movil, vista0 = SM.vista, nHojas = () => W.document.querySelectorAll('#movil .hoja').length;
          // una sesión hecha hoy, en «Hechas hoy · N»: también se desliza (D-501)
          await irMovil('#tareas', '#movil .mv-dzw[data-dz="ss-za7c"]');
          igual(zaBotones('ss-za7c'), zaDos, 'los botones de una sesión hecha hoy'); await irMovil('#tareas/semana', '#movil .mv-dzw[data-dz="ss-za7a"]');
          let nV = 0;
          try {
            // no se pudo leer
            SM.vista = async () => { throw new Error('roto'); };
            sinAviso(); await zaAbre('ss-za7a'); zaToque(zaW('ss-za7a').querySelector('[data-a="dzsesfecha"]')); await espera(300);
            igual([nHojas(), avisoCara(), zaDx('ss-za7a')], [0, 'No se pudo leer la sesión.', 0], 'una lectura fallida abrió su hoja o no lo dijo');
            sinAviso(); await zaAbre('ss-za7a'); zaToque(zaW('ss-za7a').querySelector('[data-a="dzseselim"]')); await espera(300);
            igual([nHojas(), avisoCara()], [0, 'No se pudo leer la sesión.'], 'una lectura fallida abrió su pregunta o no lo dijo');
            // cambiar de pantalla mientras lee: nada
            SM.vista = async id => { nV++; await espera(300); return vista0(id); };
            await zaAbre('ss-za7a'); { const bL = zaW('ss-za7a').querySelector('[data-a="dzsesfecha"]'); zaToque(bL); await espera(40);
              igual([zaDx('ss-za7a'), bL.getAttribute('aria-busy'), nHojas()], [-176, 'true', 0], 'mientras lee, su fila se cerró o su botón no dice que está ocupado (el toque parece perdido)'); }
            await irMensuales('#movil .titulo'); await espera(500);
            igual(nHojas(), 0, 'abrió su hoja en otra pantalla');
            await irMovil('#tareas/semana', '#movil .mv-dzw[data-dz="ss-za7a"]');
            // cerrar la fila mientras lee (tocar fuera es «no»): nada, y su botón no se queda ocupado
            await zaAbre('ss-za7a'); zaToque(zaW('ss-za7a').querySelector('[data-a="dzsesfecha"]')); await espera(40);
            zaToque(W.document.querySelector('#movil .titulo h1')); await espera(700);
            igual([nHojas(), zaDx('ss-za7a'), !!zaW('ss-za7a').querySelector('[aria-busy]')], [0, 0, false], 'cerrar la fila mientras lee abrió su hoja o dejó su botón ocupado');
            // cerrarla y volver a abrir la misma mientras lee: sigue siendo «no», y la fila reabierta se queda como está (segunda ronda, R-1)
            await zaAbre('ss-za7a'); zaToque(zaW('ss-za7a').querySelector('[data-a="dzsesfecha"]')); await espera(40);
            zaToque(W.document.querySelector('#movil .titulo h1')); await espera(60); await zaAbre('ss-za7a'); await espera(500);
            igual([nHojas(), zaDx('ss-za7a'), !!zaW('ss-za7a').querySelector('[aria-busy]')], [0, -176, false], 'cerrar y reabrir su fila mientras lee abrió su hoja, la cerró o dejó su botón ocupado');
            zaToque(W.document.querySelector('#movil .titulo h1')); await espera(700);
            // abrir otra fila mientras lee es «no» para la primera, y el botón de la otra lee al momento (R-2)
            nV = 0; await zaAbre('ss-za7a'); zaToque(zaW('ss-za7a').querySelector('[data-a="dzsesfecha"]')); await espera(40);
            zaDesliza('ss-za7b', -150); await espera(60); igual([zaDx('ss-za7a'), zaDx('ss-za7b')], [0, -176], 'abrir otra fila no cerró la primera');
            zaToque(zaW('ss-za7b').querySelector('[data-a="dzsesfecha"]'));
            { const hB = await hojaCara('.selcal', 'la hoja de la otra fila'); await espera(450);
              igual([hB.isConnected && hB.querySelector('.ex').textContent, nHojas(), nV], ['Otra ZA7', 1, 2], 'tras abrir otra fila salió la hoja de la primera, o el botón de la otra no leyó hasta que acabó la primera');
              zaToque(W.document.querySelector('#movil .hoja [data-a2="cancelar"]')); await espera(450); }
            // un doble toque, el segundo sobre lo que haya bajo el dedo: una sola lectura, una sola hoja, y sin irse a su página (F-1, F-3)
            await zaAbre('ss-za7a'); await espera(450); nV = 0; aLaVista();
            { const b = zaW('ss-za7a').querySelector('[data-a="dzsesfecha"]'), r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
              zaToque(b); await espera(40);
              const bajo = W.document.elementFromPoint(x, y); ok(bajo && bajo.closest('.mv-dzb') === b, 'bajo el dedo ya no está su botón: el segundo toque caería en la fila (' + (bajo && (bajo.className || bajo.tagName)) + ')');
              zaToque(bajo.closest('.mv-dzb')); }
            const h1 = await hojaCara('.selcal', 'su hoja'); await espera(500);
            igual([nV, nHojas(), W.document.querySelector('#movil .hoja') === h1, W.location.hash], [1, 1, true, '#tareas/semana'], 'un doble toque leyó dos veces, abrió dos hojas o se fue a su página');
            zaToque(W.document.querySelector('#movil .hoja [data-a2="cancelar"]')); await espera(450);
          } finally { SM.vista = vista0; }
          // ya no está: se quitó en otro aparato
          await M._in.idbDel('tareas', 'ss-za7b');
          sinAviso(); await zaAbre('ss-za7b'); zaToque(zaW('ss-za7b').querySelector('[data-a="dzseselim"]')); await espera(300);
          igual([nHojas(), avisoCara()], [0, 'Esta sesión ya no está: se quitó en otro aparato.'], 'una que ya no está abrió su pregunta o no lo dijo');
          await hasta(() => !zaW('ss-za7b') && zaW('ss-za7a'), 6000, 'que su fila se vaya');
          // una publicación cuyo tablero no se pudo leer
          const k1 = key + '|r1', MV0 = M._in.movil, e0 = MV0.estadosPosibles, d0 = MV0.dias;
          await irMovil(`#mes/${key}/lista`, `#movil .mv-dzw[data-dz="${k1}"]`);
          try {
            MV0.estadosPosibles = () => []; MV0.dias = () => null;
            sinAviso(); await zaAbre(k1); zaToque(zaW(k1).querySelector('[data-a="dzpubcanc"]')); await espera(300);
            igual([nHojas(), avisoCara(), zaDx(k1)], [0, 'No se pudo abrir este mes.', 0], '«Cancelar» sin su tablero');
            sinAviso(); await zaAbre(k1); zaToque(zaW(k1).querySelector('[data-a="dzpubfecha"]')); await espera(300);
            igual([nHojas(), avisoCara()], [0, 'No se pudo abrir este mes.'], '«Fecha» sin los días de su tablero');
          } finally { MV0.estadosPosibles = e0; MV0.dias = d0; }
          // una lectura que lanza: «No se pudo.», sin hoja y con la fila cerrada (R-8)
          try { MV0.estadosPosibles = () => { throw new Error('roto'); };
            sinAviso(); await zaAbre(k1); zaToque(zaW(k1).querySelector('[data-a="dzpubcanc"]')); await espera(300);
            igual([nHojas(), avisoCara(), zaDx(k1), !!zaW(k1).querySelector('[aria-busy]')], [0, 'No se pudo.', 0, false], 'una lectura que lanza');
          } finally { MV0.estadosPosibles = e0; }
          // su tablero no se pudo abrir en el núcleo: «No se pudo abrir este mes.», por su propia rama (R-8)
          { const dS = Object.getOwnPropertyDescriptor(M._in, 'S'), mirar0 = MV0.mirar; ok(dS && dS.configurable, 'el tablero vivo no se deja sustituir en la prueba');
            await espera(700);
            try { Object.defineProperty(M._in, 'S', { get: () => null, configurable: true }); MV0.mirar = async () => ({ error: 'roto' });
              sinAviso(); await zaAbre(k1); zaToque(zaW(k1).querySelector('[data-a="dzpubfecha"]')); await espera(300);
              igual([nHojas(), avisoCara(), zaDx(k1)], [0, 'No se pudo abrir este mes.', 0], 'su tablero no se pudo abrir');
            } finally { Object.defineProperty(M._in, 'S', dS); MV0.mirar = mirar0; } }
          await espera(700);
          // una publicación que se quitó en otro aparato y la lista aún no se releyó: lo dice y su fila se va (F-10)
          { const k2 = key + '|r2', vivo = M._in.S; ok(vivo && vivo.key === key && zaW(k2), 'sin su tablero abierto en el núcleo o sin su fila');
            vivo.slots.splice(vivo.slots.findIndex(x => x.id === 'r2'), 1);
            sinAviso(); await zaAbre(k2); zaToque(zaW(k2).querySelector('[data-a="dzpubcanc"]')); await espera(300);
            igual([nHojas(), avisoCara()], [0, 'Ya no está: se quitó en otro aparato.'], 'una publicación que ya no está abrió su pregunta o no lo dijo');
            await hasta(() => !zaW(k2) && !W.document.querySelector(`#movil [data-ir="pub/${key}/r2"]`) && zaW(k1), 6000, 'que su fila se vaya'); }
          igual(JSON.parse(W.localStorage.getItem('mesa-movil-ops') || '[]').length + JSON.parse(W.localStorage.getItem('mesa-movil-ops2') || '[]').length + JSON.parse(W.localStorage.getItem('mesa-movil-ops5') || '[]').length, 0, 'algo se apuntó');
        } finally { W.localStorage.removeItem('mesa-movil-ops2'); await C.fin(); }
      });
    } finally { await sinTareas(); }
  });

  // ---------- Deslizar en el iPhone · lote 2: Hoy (ZB) ----------
  const zbAvt = async () => { const s = W.document.querySelector('#movil [data-a="avt"]'); ok(s, 'sin el interruptor «Tareas»'); if (s.getAttribute('aria-checked') !== 'true') s.click(); await hasta(() => W.document.querySelector('#movil [data-a="avt"][aria-checked="true"]') && W.document.querySelector('#movil [data-a="tver"]'), 6000, 'Hoy con «Tareas»'); await espera(200); };
  const zbOps = () => ['', '2', '3', '4', '5', '6'].flatMap(n => JSON.parse(W.localStorage.getItem('mesa-movil-ops' + n) || '[]'));
  // lo que «se está guardando», puesto a mano (sin nube que lo aplique) en una cola que la prueba quita, y Hoy pintado otra vez
  const ZB_COLA = 'mesa-movil-ops6';
  const zbGuarda = async ops => { W.localStorage.setItem(ZB_COLA, JSON.stringify(ops.map((o, i) => ({ id: 'opzb' + i, at: Date.now() + i, estado: 'nueva', nombre: 'ZB', ...o })))); await M.movil.pintar(); await espera(150); };
  const zbFuera = async id => { const r = await M._in.idbGet('tareas', id); return !r || !!r.borrado; };

  prueba('ZB1', 'Una publicación se desliza en Hoy (D-504, completa D-502): «Fecha» y «Cancelar» en cada grupo (también la vencida); su tablero se lee con el núcleo sin tocar el mes que se veía; «Fecha» abre la hoja de su página con su dato y guardar deja Hoy y su fila con su aro y su fecha nueva, sin deslizarse; «Cancelar» abre directa su pregunta (D-461) y la cancelada sale de Hoy plegándose; mirar no escribe', async () => {
    const key = await tableroMovil();
    const k12 = (await M.init({ client: CLIENTE, clientName: NOMBRE, month: '2026-12', slots: [pub(7, 'Foto', 9, '2026-12')], past: [], force: true })).key;
    await sinTareas();
    await enMovilPagina(async () => {
      const C = await nubeCara(key);
      try {
        relojEn('2026-11-04T10:00:00+01:00'); await M.movil.releer();
        const k = id => key + '|' + id;
        // el mes que se veía antes de Hoy, de otro tablero: leer desde Hoy no lo cambia (leerMes lo pisaría)
        await irMovil(`#mes/${k12}/lista`, `#movil [data-ir="pub/${k12}/r7-2026-12"]`);
        ok(M.movil._L.vista && M.movil._L.vista.key === k12, 'el mes de diciembre no se abrió');
        await irMovil('#hoy', `#movil .mv-dzw[data-dz="${k('r2')}"]`);
        const enHoy = M.movil._L.hoy.items.filter(x => x.tipo === 'post').map(x => [x.s.id, x.cat]);
        ok(enHoy.length >= 3 && enHoy.some(x => x[1] === 'pasado') && enHoy.some(x => x[1] === 'hoy'), 'Hoy sin sus publicaciones: ' + json(enHoy));
        for (const [id] of enHoy) { ok(zaW(k(id)) && zaW(k(id)).classList.contains('mv-dzf') && zaW(k(id)).firstElementChild.matches(`button.fila[data-ir="pub/${key}/${id}"]`), 'sin su envoltorio: ' + id); igual(zaBotones(k(id)), zaPub, 'sus botones: ' + id); }
        // mirar no escribe: abrir y cerrar la fila, su hoja de fecha y su pregunta
        const esc = contarEscrituras();
        await zaAbre(k('r2')); zaToque(zaW(k('r2')).querySelector('[data-a="dzpubfecha"]'));
        let h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
        igual([h.querySelector('h2').textContent, h.querySelector('.ex').textContent, (h.querySelector('.sd.sel') || { dataset: {} }).dataset.dia, h.querySelector('[data-rueda="h"]').getAttribute('aria-valuetext'), zaDx(k('r2'))],
          ['Fecha y hora', 'Carrusel 1.2 · Carrusel', `${MES}-04`, '12', 0], 'su hoja, la de su página, con su dato y la fila cerrada');
        ok(M.movil._L.vista && M.movil._L.vista.key === k12, 'leer su tablero desde Hoy cambió el mes que se veía: ' + (M.movil._L.vista && M.movil._L.vista.key));
        zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450); ok(!W.document.querySelector('#movil .hoja.on'), 'el primer toque en la hoja se perdió');
        await zaAbre(k('r1')); zaToque(zaW(k('r1')).querySelector('[data-a="dzpubcanc"]'));
        h = await hojaCara('.mv-conf', 'su pregunta');
        igual([h.querySelector('h2').textContent, !!h.querySelector('[data-mot]'), !!h.querySelector('.estado-op')], ['¿Cancelar «Foto 1.1»?', true, false], 'su pregunta, la de D-461, sin el paso de «Estado»');
        zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450);
        igual([esc.total, zbOps().length], [0, 0], 'mirar escribió: ' + esc.de.join(', '));
        // «Fecha»: otro día; guardar deja Hoy, y su fila dice lo nuevo con su aro, sin deslizarse
        await zaAbre(k('r2')); zaToque(zaW(k('r2')).querySelector('[data-a="dzpubfecha"]')); h = await hojaCara('.selcal', 'su hoja');
        zaToque(h.querySelector(`[data-dia="${MES}-10"]`)); ok(h.querySelector(`.sd.sel[data-dia="${MES}-10"]`), 'el toque en el día se perdió');
        C.corte.demora = 400; zaToque(h.querySelector('[data-a2="guardar"]')); await espera(120);
        const f2 = W.document.querySelector(`#movil button.fila[data-ir="pub/${key}/r2"]`);
        ok(W.location.hash === '#hoy' && f2 && f2.querySelector('.mv-gira') && !f2.querySelector('.chev') && /10 nov 12:00/.test(mvTxt(f2)), 'guardar salió de Hoy o la fila no dice lo nuevo con su aro: ' + W.location.hash + ' · ' + mvTxt(f2));
        ok(!zaW(k('r2')), 'mientras se guarda, la fila se sigue deslizando: sus botones abrirían la hoja con el dato de antes');
        C.corte.demora = 0;
        await hasta(async () => String((await zaSlot(key, 'r2')).date).startsWith(`${MES}-10`), 15000, 'su fecha nueva');
        await hasta(() => !M.movil._ST.guardando, 15000, 'guardando');
        // «Cancelar» desde Hoy: su pregunta y, al cancelar, la fila sale plegándose y ya no vuelve mientras se guarda
        sinAviso(); await irMovil('#hoy', `#movil .mv-dzw[data-dz="${k('r1')}"]`);
        await zaAbre(k('r1')); zaToque(zaW(k('r1')).querySelector('[data-a="dzpubcanc"]')); h = await hojaCara('.mv-conf', 'su pregunta');
        C.corte.demora = 400; zaToque(h.querySelector('[data-a2="cancelarpub"]')); await espera(60);
        ok(zaW(k('r1')) && zaW(k('r1')).classList.contains('dz-sale'), 'su fila no sale plegándose');
        await espera(450);
        ok(!W.document.querySelector(`#movil [data-ir="pub/${key}/r1"]`), 'mientras se guarda, la cancelada vuelve a Hoy');
        C.corte.demora = 0;
        await hasta(async () => ((await zaSlot(key, 'r1')).estado || {}).v === 'cancelado', 15000, 'no quedó cancelada');
        await hasta(() => !M.movil._ST.guardando, 15000, 'guardando');
        ok(!W.document.querySelector(`#movil [data-ir="pub/${key}/r1"]`) && W.location.hash === '#hoy', 'tras guardar, la cancelada sigue en Hoy');
      } finally { await C.fin(); }
    });
  });

  prueba('ZB2', 'Una tarea, una sesión y una reunión se deslizan en Hoy (D-504, completa D-388 y D-501): sin «Tareas» no salen; la tarea, «Hecha» (en Hoy no tiene casilla) y «Eliminar»; la sesión y la reunión, «Fecha» y «Eliminar» con la hoja y la pregunta de su página; «Hecha» y «Eliminar» sacan la fila plegándose y dejan «Deshacer»; lo que se guarda (otra fecha) ya se ve con su aro y sin deslizarse; lo que se elimina o se marca, ya fuera de Hoy; mirar no escribe', async () => {
    const key = await tableroMovil(); await sinTareas();
    relojEn('2026-11-04T10:00:00+01:00');
    try {
      const t1 = await M.personal.tarea({ txt: 'Tarea ZB2', fecha: '2026-11-04', cliente: CLIENTE });
      const t2 = await M.personal.tarea({ txt: 'Vencida ZB2', fecha: '2026-11-02' });
      await taSes('ss-zb2a', { txt: 'Sesión ZB2', fecha: '2026-11-04', hora: '17:00', clientes: [CLIENTE], clase: 'foto' });
      await taSes('ss-zb2b', { txt: 'Reunión ZB2', fecha: '2026-11-05', hora: '12:00', clientes: [CLIENTE], clase: 'reunion', visible: false });
      await M.personal._p.cargarTK();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-04T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#hoy', '#movil .cifras');
          ok(!zaW(t1.id) && !zaW('ss-zb2a') && !W.document.querySelector('#movil [data-a="tver"]'), 'sin «Tareas», salen tareas o sesiones');
          await zbAvt();
          const zbT = [['Hecha', 'gris'], ['Eliminar', 'elim']];
          igual([zaBotones(t1.id), zaBotones(t2.id), zaBotones('ss-zb2a'), zaBotones('ss-zb2b')], [zbT, zbT, zaDos, zaDos], 'los botones de cada fila');
          ok([t1.id, t2.id, 'ss-zb2a', 'ss-zb2b'].every(id => zaW(id).classList.contains('mv-dzf') && zaW(id).firstElementChild.matches(`button.fila[data-a="tver"][data-id="${id}"]`)), 'sin su envoltorio de fila()');
          // la sesión y la reunión: la hoja y la pregunta de su página; mirar no escribe
          const esc = contarEscrituras();
          await zaAbre('ss-zb2a'); zaToque(zaW('ss-zb2a').querySelector('[data-a="dzsesfecha"]')); let h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
          igual([h.querySelector('h2').textContent, h.querySelector('.ex').textContent, (h.querySelector('.sd.sel') || { dataset: {} }).dataset.dia, zaDx('ss-zb2a')], ['Fecha y hora', 'Sesión ZB2', '2026-11-04', 0], 'su hoja, con su dato y la fila cerrada');
          zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450); ok(!W.document.querySelector('#movil .hoja.on'), 'el primer toque en la hoja se perdió');
          await zaAbre('ss-zb2b'); zaToque(zaW('ss-zb2b').querySelector('[data-a="dzseselim"]')); h = await hojaCara('.mv-conf', 'su pregunta');
          ok(/Reunión ZB2/.test(mvTxt(h)) && /Reunión de mañana/.test(mvTxt(h)), 'su pregunta, la de D-460: ' + mvTxt(h));
          zaToque(h.querySelector('[data-a2="no"], [data-a2="cancelar"]')); await espera(450); ok(!W.document.querySelector('#movil .hoja.on'), 'su pregunta no se cerró');
          igual([esc.total, zbOps().length], [0, 0], 'mirar escribió: ' + esc.de.join(', '));
          // «Hecha»: la fila sale plegándose, queda hecha y no vuelve; «Deshacer» la devuelve
          sinAviso(); await zaAbre(t1.id); zaToque(zaW(t1.id).querySelector('[data-a="dzthecha"]')); await espera(30);
          ok(zaW(t1.id) && zaW(t1.id).classList.contains('dz-sale'), 'su fila no sale plegándose');
          await hasta(async () => !!(await M._in.idbGet('tareas', t1.id)).hecha, 15000, 'no quedó hecha');
          let t = await hasta(() => /Tarea hecha/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su aviso con «Deshacer»');
          ok(!W.document.querySelector(`#movil [data-a="tver"][data-id="${t1.id}"]`), 'la hecha sigue en Hoy');
          t.click();
          await hasta(async () => !(await M._in.idbGet('tareas', t1.id)).hecha, 15000, '«Deshacer» no la devolvió');
          await hasta(() => zaW(t1.id), 8000, 'la devuelta, otra vez en Hoy');
          // «Eliminar»: sin preguntar, sale y deja «Deshacer» (D-388)
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); sinAviso();
          await zaAbre(t2.id); zaToque(zaW(t2.id).querySelector('[data-a="dzelim"]'));
          await hasta(() => zbFuera(t2.id), 15000, 'no se eliminó');
          t = await hasta(() => /Tarea eliminada/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su aviso con «Deshacer»');
          ok(!W.document.querySelector(`#movil [data-id="${t2.id}"]`), 'la eliminada sigue en Hoy');
          // lo que se guarda, ya a la vista: otra fecha de la sesión, con su aro y sin deslizarse; lo que se elimina o se marca, ya fuera
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); sinAviso();
          await zbGuarda([{ slot: 'ss-zb2a', campo: 'sesInicio', valor: { fecha: '2026-11-09', hora: '09:00' } }, { slot: 'ss-zb2b', campo: 'citaEliminar', valor: {} }, { slot: t1.id, campo: 'tarea', valor: { hecha: true } }]);
          const fs = W.document.querySelector('#movil button.fila[data-id="ss-zb2a"]');
          ok(fs && fs.querySelector('.mv-gira') && /9 nov 09:00/.test(mvTxt(fs)) && !zaW('ss-zb2a'), 'la sesión que cambia de fecha: ' + mvTxt(fs));
          ok(!W.document.querySelector('#movil [data-id="ss-zb2b"]') && !W.document.querySelector(`#movil [data-id="${t1.id}"]`), 'lo que se elimina o se marca sigue en Hoy');
          W.localStorage.removeItem(ZB_COLA); await M.movil.pintar(); await espera(150);
          ok(zaW('ss-zb2a') && zaW('ss-zb2b') && zaW(t1.id), 'sin la operación, no vuelve como estaba');
        } finally { W.localStorage.removeItem(ZB_COLA); await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('ZB3', 'Una entrega y una factura retrasada se deslizan en Hoy (D-505, completa D-424 y D-426): la entrega, «Hecha», y la factura, «Cobrado», cada una con la operación de su página (entHecha, cobCobrada) y su «Deshacer»; la fila sale plegándose y, mientras se guarda, ya no está en Hoy; tocarla sin deslizar abre lo mismo que antes; mirar no escribe', async () => {
    const k2 = await tableroContenido();
    relojEn('2027-01-10T10:00:00+01:00');
    try {
      const en = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-05', que: 'Fotos ZB3' });
      await M.cobros.cargar([{ id: 'zb3-f', cliente: CLIENTE, periodo: '2026-12', importe: 380, factura: '2026-031', emitida: '2026-12-20', vence: '2027-01-05' }]);
      await enMovilPagina(async () => {
        const C = await nubeCara(k2);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          const ke = 'ent:' + en.id, kc = 'cob:zb3-f';
          await irMovil('#hoy', `#movil .mv-dzw[data-dz="${ke}"]`);
          igual([zaBotones(ke), zaBotones(kc)], [[['Fecha', 'gris'], ['Hecha', 'gris'], ['Eliminar', 'elim']], [['Fecha', 'gris'], ['Cobrado', 'gris']]], 'sus botones');   // desde el lote 3b, «Fecha» y «Eliminar» (D-509), a propósito
          ok(zaW(ke).classList.contains('mv-dzf') && zaW(ke).firstElementChild.matches(`button.fila[data-ir="cli/${CLIENTE}"]`) && zaW(kc).firstElementChild.matches('button.fila[data-a="cobros"]'), 'sin su fila de Hoy');
          const esc = contarEscrituras();
          await zaAbre(ke); igual(zaDx(ke), -216, 'abierta del ancho de sus tres botones, de 72 (D-509)'); zaToque(zaW(ke).firstElementChild); await espera(450); igual(zaDx(ke), 0, 'un toque en la abierta no la cerró');
          await zaAbre(kc); W.dispatchEvent(new W.Event('scroll')); await espera(450); igual(zaDx(kc), 0, 'desplazar no la cerró');
          igual([esc.total, zbOps().length], [0, 0], 'mirar escribió: ' + esc.de.join(', '));
          await espera(650);   // pasado el freno del clic del gesto: un toque sin deslizar abre lo de antes, la hoja «Cobros»
          zaToque(zaW(kc).firstElementChild); { const h = await hojaCara('[data-cb]', 'su hoja «Cobros»'); zaToque(h.querySelector('[data-cb-a="no"]')); await espera(450); }
          // «Hecha»: entregada hoy; mientras se guarda, ya no está; «Deshacer» la devuelve
          sinAviso(); await zaAbre(ke);
          C.corte.demora = 400; zaToque(zaW(ke).querySelector('[data-a="dzenthecha"]')); await espera(60);
          ok(zaW(ke) && zaW(ke).classList.contains('dz-sale'), 'su fila no sale plegándose');
          await espera(450);
          ok(!W.document.querySelector(`#movil [data-ir="cli/${CLIENTE}"]`), 'mientras se guarda, la entrega vuelve a Hoy');
          C.corte.demora = 0;
          await hasta(async () => (await M._in.idbGet('entregas', en.id)).entregada === '2027-01-10', 15000, 'no quedó entregada');
          let t = await hasta(() => /Entregada · Fotos ZB3/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su «Deshacer»'); t.click();
          await hasta(async () => !(await M._in.idbGet('entregas', en.id)).entregada, 15000, '«Deshacer» no la devolvió');
          await hasta(() => zaW(ke), 8000, 'la entrega, otra vez en Hoy');
          // «Cobrado»: cobrada hoy, con su «Deshacer»
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); sinAviso();
          await zaAbre(kc); C.corte.demora = 400; zaToque(zaW(kc).querySelector('[data-a="dzcobrado"]')); await espera(510);
          ok(!W.document.querySelector('#movil [data-a="cobros"]'), 'mientras se guarda, la factura vuelve a Hoy');
          C.corte.demora = 0;
          await hasta(async () => (await M._in.idbGet('cobros', 'zb3-f')).cobrada === '2027-01-10', 15000, 'no quedó cobrada');
          t = await hasta(() => /cobrada/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su «Deshacer»'); t.click();
          await hasta(async () => !(await M._in.idbGet('cobros', 'zb3-f')).cobrada, 15000, '«Deshacer» no la devolvió');
          await hasta(() => zaW(kc), 8000, 'la factura, otra vez en Hoy');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); }
  });

  prueba('ZB4', 'Las cifras de Hoy, al día mientras se guarda (D-506, completa D-212): lo que se elimina, se cancela o se marca ya no cuenta en su cifra ni sale en su lista, también una sesión que se elimina (lo visto sin arreglar del lote 3 de «Mesa 6.0»); lo que solo cambia de fecha sigue en su cifra hasta releer; sin la operación, todo vuelve a lo del núcleo', async () => {
    const key = await tableroMovil(); await sinTareas();
    relojEn('2026-11-04T10:00:00+01:00');
    try {
      const t1 = await M.personal.tarea({ txt: 'Hoy ZB4', fecha: '2026-11-04' });
      const t2 = await M.personal.tarea({ txt: 'Vencida ZB4', fecha: '2026-11-02' });
      await taSes('ss-zb4a', { txt: 'Sesión ZB4', fecha: '2026-11-04', hora: '17:00', clientes: [CLIENTE], clase: 'foto' });
      await taSes('ss-zb4b', { txt: 'Otra ZB4', fecha: '2026-11-04', hora: '19:00', clientes: [CLIENTE], clase: 'foto' });
      await taSes('ss-zb4c', { txt: 'Mañana ZB4', fecha: '2026-11-05', hora: '09:00', clientes: [CLIENTE], clase: 'reunion', visible: false });
      await M.personal._p.cargarTK();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-04T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#hoy', '#movil .cifras'); await zbAvt();
          const cifras = () => Object.fromEntries([...W.document.querySelectorAll('#movil .cifra')].map(b => [b.dataset.k, +b.querySelector('.v').textContent]));
          const nucleo = M.movil._L.hoy.cifras, c0 = cifras();
          igual(c0, { pasado: nucleo.pasado, hoy: nucleo.hoy, man: nucleo.man, espera: nucleo.espera, falta: nucleo.falta }, 'sin nada guardándose, las cifras no son las del núcleo');
          ok(c0.hoy >= 4 && c0.pasado >= 2 && c0.man >= 1, 'Hoy sin lo de la prueba: ' + json(c0));
          await zbGuarda([{ slot: t2.id, campo: 'tareaEliminar', valor: {} }, { slot: t1.id, campo: 'tarea', valor: { hecha: true } }, { slot: 'ss-zb4a', campo: 'citaEliminar', valor: {} }, { key, slot: 'r2', campo: 'estado', valor: { v: 'cancelado', motivo: '' } }, { slot: 'ss-zb4b', campo: 'sesInicio', valor: { fecha: '2026-11-20', hora: '19:00' } }, { slot: 'ss-zb4c', campo: 'citaEliminar', valor: {} }]);
          igual(cifras(), { ...c0, pasado: c0.pasado - 1, hoy: c0.hoy - 3, man: c0.man - 1 }, 'mientras se guarda, cuentan lo que sale (o descuentan lo que no)');
          ok(![t1.id, t2.id, 'ss-zb4a'].some(id => W.document.querySelector(`#movil [data-id="${id}"]`)) && !W.document.querySelector(`#movil [data-ir="pub/${key}/r2"]`), 'lo que sale sigue en su lista');
          ok(W.document.querySelector('#movil button.fila[data-id="ss-zb4b"] .mv-gira'), 'la que cambia de fecha no sigue en su sitio con su aro');
          // con «Hoy» elegido, su lista y su cifra dicen lo mismo
          W.document.querySelector('#movil .cifra[data-k="hoy"]').click(); await espera(150);
          igual(W.document.querySelectorAll('#movil .sec .lista > *').length, c0.hoy - 3, 'con el filtro «Hoy», su lista no tiene lo que dice su cifra');
          W.document.querySelector('#movil .cifra[data-k="hoy"]').click(); await espera(150);
          W.localStorage.removeItem(ZB_COLA); await M.movil.pintar(); await espera(150);
          igual(cifras(), c0, 'sin la operación, las cifras no vuelven a las del núcleo');
        } finally { W.localStorage.removeItem(ZB_COLA); await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('ZB5', 'Guardar desde Hoy no lo hace parpadear (D-506): tras «Hecha» con la lista larga, Hoy se lee otra vez antes de pintarse, como al bajar algo de la nube: ni «Leyendo…» entre medias ni salto de desplazamiento; y si esa lectura falla, lo dice', async () => {
    const key = await tableroMovil(); await sinTareas();
    relojEn('2026-11-04T10:00:00+01:00');
    try {
      const ids = [];
      for (let i = 1; i <= 26; i++) ids.push((await M.personal.tarea({ txt: 'Tarea ZB5 ' + String(i).padStart(2, '0'), fecha: '2026-11-04' })).id);
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        let mo = null;
        try {
          relojEn('2026-11-04T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#hoy', '#movil .cifras'); await zbAvt();
          W.scrollTo(0, 900); await espera(200);
          const y0 = W.scrollY; ok(y0 > 600, 'la lista no es larga: ' + y0);
          // una tarea de la mitad de la pantalla
          const id = ids.find(x => { const r = zaW(x) && zaW(x).getBoundingClientRect(); return r && r.top > W.innerHeight * 0.35 && r.bottom < W.innerHeight * 0.7; }); ok(id, 'sin una tarea a la vista');
          let leyendo = 0; mo = new W.MutationObserver(() => { if ([...W.document.querySelectorAll('#movil .lugar')].some(x => /Leyendo/.test(x.textContent))) leyendo++; });
          mo.observe(W.document.getElementById('movil'), { childList: true, subtree: true });
          sinAviso(); await zaAbre(id); zaToque(zaW(id).querySelector('[data-a="dzthecha"]'));
          await hasta(async () => !!(await M._in.idbGet('tareas', id)).hecha, 15000, 'no quedó hecha');
          await hasta(() => !M.movil._ST.guardando && /Tarea hecha/.test(avisoCara()), 15000, 'guardado');
          await espera(400);
          igual([leyendo, Math.round(W.scrollY), !!W.document.querySelector(`#movil [data-id="${id}"]`), !!zaW(ids[0])], [0, Math.round(y0), false, true], 'guardar desde Hoy pasó por «Leyendo…», movió la página o no la pintó con lo guardado');
          mo.disconnect(); mo = null;
          // una lectura de Hoy que falla tras guardar: lo dice, no enseña lo de antes como leído
          const datos0 = M.personal.datos; M.personal.datos = async () => { throw new Error('ZB5'); };
          try {
            const id2 = ids.find(x => x !== id && zaW(x) && zaW(x).getBoundingClientRect().top > 0);
            await zaAbre(id2); zaToque(zaW(id2).querySelector('[data-a="dzthecha"]'));
            await hasta(() => /No se pudo leer Hoy/.test(mvTxt(W.document.querySelector('#movil main'))), 15000, 'una lectura fallida no se dijo');
          } finally { M.personal.datos = datos0; }
        } finally { if (mo) mo.disconnect(); await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('ZB6', 'Arreglos de la revisión del lote 2 (D-507): sin red, «Hecha» de una tarea en Hoy no pliega su fila (su cambio queda en «sin subir» y la fila, a la vista, nunca plegada e invisible); la franja de una fila marcada se queda quieta, en su envoltorio, mientras la fila se desliza; y una publicación que se guarda en su día sigue con su marca y su hora a la derecha, y en otro día, sin la marca de antes', async () => {
    const key = await tableroMovil(); await sinTareas();
    relojEn('2026-11-04T10:00:00+01:00');
    try {
      const t1 = await M.personal.tarea({ txt: 'Tarea ZB6', fecha: '2026-11-04' });
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2026-11-04T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#hoy', '#movil .cifras'); await zbAvt();
          // sin nube en este iPhone (lo que pasó en la copia de las capturas: la pantalla no cambia y Hoy no se rehacía) y sin red
          for (const [que, poner, quitar, dice] of [['sin nube', () => { const t = M.nube.tomar; M.nube.tomar = null; return () => { M.nube.tomar = t; }; }, null, /Sin nube/], ['sin red', () => { M.movil._ST.red = false; return () => { M.movil._ST.red = true; }; }, null, /Sin conexión/]]) {
            await zaAbre(t1.id); const vuelve = poner();
            try {
              sinAviso(); zaToque(zaW(t1.id).querySelector('[data-a="dzthecha"]')); await espera(60);
              ok(zaW(t1.id) && !zaW(t1.id).classList.contains('dz-sale'), que + ': la fila se pliega aunque su cambio se va a quedar en «sin subir»');
              await hasta(() => dice.test(avisoCara()), 6000, que + ', no lo dijo');
              await espera(450);
              const w = zaW(t1.id);
              ok(w && !w.classList.contains('dz-sale') && w.offsetHeight > 40 && W.getComputedStyle(w).opacity === '1', que + ': la fila se quedó plegada e invisible: ' + (w ? w.className + ' · ' + w.offsetHeight : 'sin fila'));
              igual(zbOps().filter(o => o.campo === 'tarea').map(o => o.estado), ['quedo'], que + ': su cambio, en «sin subir»');
            } finally { vuelve(); ['', '2', '3', '4', '5', '6'].forEach(n => W.localStorage.removeItem('mesa-movil-ops' + n)); await M.movil.pintar(); await espera(650); }
          }
          await M.movil.pintar(); await espera(150);
          // la franja de una fila marcada: en su envoltorio, quieta, también abierta; la fila, sin la suya
          const k2 = key + '|r2', fr = () => W.getComputedStyle(zaW(k2), '::after');
          igual([fr().width, fr().left, W.getComputedStyle(zaW(k2).firstElementChild).boxShadow], ['3px', '0px', 'none'], 'la franja de la fila de hoy');
          await zaAbre(k2); await espera(450); igual([fr().width, fr().left, W.getComputedStyle(zaW(k2).firstElementChild).boxShadow, zaX(k2) < -100], ['3px', '0px', 'none', true], 'abierta, la franja no se queda en su sitio o la fila lleva otra que se mueve con ella');
          zaToque(zaW(k2).firstElementChild); await espera(450);
          // la de hoy que pasa a otro día, mientras se guarda: sin el tinte de hoy; la que sigue en su día, con él y su hora a la derecha
          const fila2 = () => W.document.querySelector(`#movil button.fila[data-ir="pub/${key}/r2"]`), tinte = () => fila2().classList.contains('mk-hoy');
          ok(tinte(), 'la de hoy sin su tinte');
          await zbGuarda([{ key, slot: 'r2', campo: 'fecha', valor: { dia: '2026-11-10', hora: '12:00' } }]);
          ok(!tinte() && /10 nov 12:00/.test(mvTxt(fila2().querySelector('.t2'))), 'la que pasa a otro día sigue con el tinte de hoy o sin su día nuevo');
          await zbGuarda([{ key, slot: 'r2', campo: 'fecha', valor: { dia: '2026-11-04', hora: '20:30' } }]);
          ok(tinte() && (fila2().querySelector('.hr') || {}).textContent === '20:30' && fila2().querySelector('.mv-gira') && !/nov/.test(mvTxt(fila2().querySelector('.t2'))), 'la que sigue en su día, a otra hora, pierde su tinte o su hora a la derecha: ' + mvTxt(fila2()));
        } finally { W.localStorage.removeItem(ZB_COLA); await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('ZB7', 'Lo aplicado no vuelve a Hoy antes de releerlo (D-507): con la primera «Hecha» ya aplicada y la Mesa aún subiendo, la segunda «Hecha» repinta Hoy y la primera no vuelve ni sube su cifra; «Fecha» de una publicación cancelada en otro aparato (con Hoy sin releer) no abre nada y lo dice; «Eliminar» de una tarea que ya no está lo dice y Hoy se relee', async () => {
    const key = await tableroMovil(); await sinTareas();
    relojEn('2026-11-04T10:00:00+01:00');
    try {
      const a = await M.personal.tarea({ txt: 'Primera ZB7', fecha: '2026-11-04' }), b = await M.personal.tarea({ txt: 'Segunda ZB7', fecha: '2026-11-04' }), c = await M.personal.tarea({ txt: 'Tercera ZB7', fecha: '2026-11-04' });
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        let mo = null;
        try {
          relojEn('2026-11-04T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#hoy', '#movil .cifras'); await zbAvt();
          const cHoy = () => +W.document.querySelector('#movil .cifra[data-k="hoy"] .v').textContent, c0 = cHoy();
          C.corte.demora = 500;
          await zaAbre(a.id); zaToque(zaW(a.id).querySelector('[data-a="dzthecha"]'));
          // aplicada (su operación ya no está en la cola) y la Mesa aún subiendo: lo que repinte ahora no la devuelve
          await hasta(() => !zbOps().some(o => o.slot === a.id) && M.movil._ST.guardando, 15000, 'la primera, aplicada con la Mesa aún subiendo');
          let vuelve = 0, sube = 0; const mira = () => { if (W.document.querySelector(`#movil [data-id="${a.id}"]`)) vuelve++; const v = W.document.querySelector('#movil .cifra[data-k="hoy"] .v'); if (v && +v.textContent > c0 - 1) sube++; };
          mo = new W.MutationObserver(mira); mo.observe(W.document.getElementById('movil'), { childList: true, subtree: true, characterData: true });
          mira();
          await zaAbre(b.id); zaToque(zaW(b.id).querySelector('[data-a="dzthecha"]'));
          C.corte.demora = 0;
          await hasta(async () => !!(await M._in.idbGet('tareas', b.id)).hecha && !M.movil._ST.guardando, 20000, 'la segunda, hecha');
          await espera(500); mo.disconnect(); mo = null;
          igual([vuelve, sube, cHoy()], [0, 0, c0 - 2], 'la primera volvió a Hoy, o su cifra subió, antes de releerlo');
          // una publicación cancelada en otro aparato, con Hoy sin releer: «Fecha» no abre su hoja y lo dice
          const rec = await M._in.idbGet('boards', key); rec.slots.find(x => x.id === 'r2').estado = { v: 'cancelado', at: new Date().toISOString() }; await M._in.idbPut('boards', key, rec);
          ok(zaW(key + '|r2'), 'la publicación de hoy no está en Hoy');
          sinAviso(); await zaAbre(key + '|r2'); zaToque(zaW(key + '|r2').querySelector('[data-a="dzpubfecha"]')); await espera(400);
          igual([!!W.document.querySelector('#movil .hoja.on'), avisoCara()], [false, 'Ya está cancelada.'], 'una cancelada abrió su hoja o no lo dijo');
          await hasta(() => !zaW(key + '|r2'), 8000, 'Hoy no se releyó');
          // «Eliminar» de una tarea que ya no está: lo dice y Hoy se relee
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); sinAviso();
          const valor0 = M.personal.valor; M.personal.valor = async id => (id === c.id ? null : valor0(id));
          try {
            await zaAbre(c.id); zaToque(zaW(c.id).querySelector('[data-a="dzelim"]')); await espera(400);
            igual(avisoCara(), 'Ya no está: se quitó en otro aparato.', 'una tarea que ya no está no lo dijo');
            ok(zaW(c.id) && zaDx(c.id) === 0 && !zaW(c.id).classList.contains('dz-sale') && zaW(c.id).offsetHeight > 40, 'su fila no se cerró o se quedó sin poder tocarse');
          } finally { M.personal.valor = valor0; }
        } finally { if (mo) mo.disconnect(); C.corte.demora = 0; await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  });

  prueba('ZB8', 'Lo ya aplicado que no sale de Hoy se ve como quedó hasta releerlo (D-507, segunda ronda): una sesión movida a otro día no vuelve a su hora de antes mientras Hoy se lee otra vez; el aviso con «Deshacer» llega sin esperar a esa lectura; y «Deshacer» de una tarea eliminada la devuelve a Hoy', async () => {
    const key = await tableroMovil(); await sinTareas();
    relojEn('2026-11-04T10:00:00+01:00');
    try {
      await taSes('ss-zb8a', { txt: 'Sesión ZB8', fecha: '2026-11-04', hora: '17:00', clientes: [CLIENTE], clase: 'foto' });
      const t = await M.personal.tarea({ txt: 'Tarea ZB8', fecha: '2026-11-04' });
      await M.personal._p.cargarTK();
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        const lr0 = M.web.leerRespuestas; let mo = null;
        try {
          relojEn('2026-11-04T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#hoy', '#movil .cifras'); await zbAvt();
          M.web.leerRespuestas = async (...a) => { await espera(2500); return lr0 ? lr0.apply(M.web, a) : null; };   // a slow read of Hoy (its web)
          // la sesión, a otro día: aplicada, su fila ya no vuelve a «17:00» sin día mientras Hoy se lee otra vez
          await zaAbre('ss-zb8a'); zaToque(zaW('ss-zb8a').querySelector('[data-a="dzsesfecha"]')); let h = await hojaCara('.selcal', 'su hoja «Fecha y hora»');
          zaToque(h.querySelector('[data-dia="2026-11-06"]')); h = W.document.querySelector('#movil .hoja');
          let vieja = 0; const fs = () => W.document.querySelector('#movil button.fila[data-id="ss-zb8a"]');
          zaToque(h.querySelector('[data-a2="guardar"]'));
          await hasta(() => !zbOps().some(o => o.slot === 'ss-zb8a'), 15000, 'la sesión, aplicada');
          const mira = () => { const f = fs(); if (f && !/6 nov/.test(mvTxt(f))) vieja++; };
          mira(); mo = new W.MutationObserver(mira); mo.observe(W.document.getElementById('movil'), { childList: true, subtree: true, characterData: true });
          await hasta(async () => (await M._in.idbGet('tareas', 'ss-zb8a')).fecha === '2026-11-06', 15000, 'su fecha nueva');
          await espera(3200); mo.disconnect(); mo = null;
          igual(vieja, 0, 'aplicada, la sesión volvió a su hora de antes mientras Hoy se leía otra vez');
          // el aviso con «Deshacer» no espera a esa lectura
          await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); sinAviso();
          await zaAbre(t.id); const t0 = Date.now(); zaToque(zaW(t.id).querySelector('[data-a="dzelim"]'));
          const d = await hasta(() => /Tarea eliminada/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 8000, 'su aviso con «Deshacer»');
          ok(Date.now() - t0 < 2300, 'el aviso con «Deshacer» esperó a releer Hoy: ' + (Date.now() - t0) + ' ms');
          // «Deshacer»: la tarea vuelve a Hoy
          d.click();
          await hasta(async () => !(await zbFuera(t.id)), 15000, '«Deshacer» no la devolvió');
          await hasta(() => zaW(t.id), 12000, 'la devuelta, otra vez en Hoy');
        } finally { if (mo) mo.disconnect(); M.web.leerRespuestas = lr0; await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); }
  });

  // ---------- Deslizar en el iPhone · lote 3b: entregas, facturas y acuerdos (ZC) ----------
  const zcOps = () => ['', '2', '3', '4', '5', '6', '7'].flatMap(n => JSON.parse(W.localStorage.getItem('mesa-movil-ops' + n) || '[]'));
  const zcFalla = nombre => { const P0 = W.IDBObjectStore.prototype.getAll; W.IDBObjectStore.prototype.getAll = function (...x) { if (this.name === nombre) throw new W.DOMException('falla de prueba', 'UnknownError'); return P0.apply(this, x); }; return () => { W.IDBObjectStore.prototype.getAll = P0; }; };
  prueba('ZC1', 'Lo nuevo de una entrega, una factura y un acuerdo desde el iPhone, en el núcleo (D-508): entFecha, entEliminar y su «Deshacer» (entDevolver, solo sobre su lápida), cobVence (nunca antes de emitirse, la regla del Mac) y acuRenegociar («» es «Hecho»; uno de antes pasa al almacén), cada una con lo visto: lo cambiado en el Mac es un choque, lo mismo ya está hecho, lo que el Mac borró nunca vuelve y una lectura fallida es «no se pudo leer»', async () => {
    const k2 = await tableroContenido();
    relojEn('2027-01-10T10:00:00+01:00');
    try {
      const en = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-05', que: 'Fotos ZC1', cuanto: '20 fotos' });
      await M.cobros.cargar([{ id: 'zc1-f', cliente: CLIENTE, periodo: '2026-12', importe: 380, factura: 'ZC-1', emitida: '2026-12-20', vence: '2027-01-05' }]);
      await M._in.editarCliente(CLIENTE, o => ({ ...o, acuerdo: { pago: 'mensual', importe: 450, dia: 5, plazo: 15, renegociar: '2027-01-19' }, acuerdoAt: new Date(Date.now() - 60000).toISOString() }));   // uno de antes, en el cliente
      await M._in.loadClients(); await CB().leer(true);
      const lid = CLIENTE + '-a1';
      await enMovilPagina(async () => {
        const C = await nubeCara(k2);
        try {
          relojEn('2027-01-10T10:00:00+01:00');
          const val = op => M._in.movil.valor(op), ent = () => M._in.idbGet('entregas', en.id);
          // la fecha límite de una entrega
          igual(await val({ slot: en.id, campo: 'entFecha' }), { v: { fecha: '2027-01-05' } }, 'lo visto de su fecha');
          ok((await xfAplica({ slot: en.id, campo: 'entFecha', valor: { fecha: '2027-01-12' }, visto: { fecha: '2027-01-05' } })).ok, 'otra fecha');
          igual((await ent()).fecha, '2027-01-12', 'no cambió de fecha');
          let y = await xfAplica({ slot: en.id, campo: 'entFecha', valor: { fecha: '2027-01-12' }, visto: { fecha: '2027-01-05' } }); ok(y.ok && y.ya, 'lo mismo otra vez: ' + json(y));
          await M._in.idbPut('entregas', en.id, { ...(await ent()), fecha: '2027-01-20' });   // cambiada en el Mac
          y = await xfAplica({ slot: en.id, campo: 'entFecha', valor: { fecha: '2027-01-14' }, visto: { fecha: '2027-01-12' } });
          igual(y.choque && y.choque.ahora, { fecha: '2027-01-20' }, 'lo cambiado en el Mac no es un choque: ' + json(y));
          igual((await ent()).fecha, '2027-01-20', 'pisó la fecha del Mac');
          igual((await xfAplica({ slot: en.id, campo: 'entFecha', valor: { fecha: '' }, visto: { fecha: '2027-01-20' } })).error, 'fecha no válida', 'una entrega sin fecha límite');
          igual((await xfAplica({ slot: 'en-no-esta', campo: 'entFecha', valor: { fecha: '2027-01-14' }, visto: { fecha: '2027-01-05' } })).error, 'no existe', 'una que no está');
          // eliminarla y devolverla
          const rec = { ...(await ent()) }; delete rec.at;
          igual(await val({ slot: en.id, campo: 'entEliminar' }), { v: { existe: true } }, 'lo visto al eliminar');
          ok((await xfAplica({ slot: en.id, campo: 'entEliminar', valor: {}, visto: { existe: true } })).ok, 'eliminarla');
          let r = await ent(); ok(r && r.borrado === true && r.cliente === CLIENTE && !r.que, 'no quedó su lápida: ' + json(r));
          y = await xfAplica({ slot: en.id, campo: 'entEliminar', valor: {}, visto: { existe: true } }); ok(y.ok && y.ya, 'ya eliminada: ' + json(y));
          igual((await xfAplica({ slot: en.id, campo: 'entFecha', valor: { fecha: '2027-01-14' }, visto: { fecha: '2027-01-20' } })).error, 'no existe', 'una eliminada cambia de fecha');
          ok(!(await ent()).que, 'la eliminada volvió por cambiarle la fecha');
          igual((await xfAplica({ slot: en.id, campo: 'entDevolver', valor: { rec: { ...rec, id: 'otra' } }, visto: { existe: false } })).error, 'nada que devolver', 'devolvió otra');
          ok((await xfAplica({ slot: en.id, campo: 'entDevolver', valor: { rec }, visto: { existe: false } })).ok, 'devolverla');
          r = await ent(); igual([r.borrado, r.fecha, r.que, r.cuanto, r.cliente, r.entregada], [undefined, '2027-01-20', 'Fotos ZC1', '20 fotos', CLIENTE, ''], 'no volvió como era');
          await M._in.idbPut('entregas', en.id, { ...r, fecha: '2027-01-25' });   // después, cambiada en el Mac
          y = await xfAplica({ slot: en.id, campo: 'entDevolver', valor: { rec }, visto: { existe: false } }); ok(y.ok && y.ya, 'devolverla otra vez: ' + json(y));
          igual((await ent()).fecha, '2027-01-25', 'devolverla pisó lo del Mac');
          igual((await xfAplica({ slot: 'en-nunca', campo: 'entDevolver', valor: { rec: { ...rec, id: 'en-nunca' } }, visto: { existe: false } })).error, 'no existe', 'hizo una entrega que nunca estuvo');
          ok(!(await M._in.idbGet('entregas', 'en-nunca')), 'una entrega que nunca estuvo, hecha');
          // borrada en el Mac (O6): eliminarla ya está; cambiarla, no existe
          await M._in.idbPut('entregas', en.id, { id: en.id, cliente: CLIENTE, borrado: true, at: new Date(Date.now() + 1000).toISOString() });
          y = await xfAplica({ slot: en.id, campo: 'entEliminar', valor: {}, visto: { existe: true } }); ok(y.ok && y.ya, 'borrada en el Mac, eliminarla: ' + json(y));
          // el vencimiento de una factura
          igual(await val({ slot: 'zc1-f', campo: 'cobVence' }), { v: { vence: '2027-01-05' } }, 'lo visto de su vencimiento');
          ok((await xfAplica({ slot: 'zc1-f', campo: 'cobVence', valor: { vence: '2027-01-15' }, visto: { vence: '2027-01-05' } })).ok, 'otro vencimiento');
          igual((await M._in.idbGet('cobros', 'zc1-f')).vence, '2027-01-15', 'no cambió');
          igual((await xfAplica({ slot: 'zc1-f', campo: 'cobVence', valor: { vence: '2026-12-01' }, visto: { vence: '2027-01-15' } })).error, 'Vence antes de emitirse: no se cambia.', 'antes de emitirse');
          igual(CB().venceMal({ emitida: '2026-12-20' }, '2026-12-01'), 'Vence antes de emitirse: no se cambia.', 'la regla del Mac no es la del núcleo');
          igual((await xfAplica({ slot: 'zc1-f', campo: 'cobVence', valor: { vence: '' }, visto: { vence: '2027-01-15' } })).error, 'fecha no válida', 'sin vencimiento');
          igual((await M._in.idbGet('cobros', 'zc1-f')).vence, '2027-01-15', 'un vencimiento rechazado se escribió');
          // la fecha de renegociar de un acuerdo de antes: pasa al almacén
          igual(await val({ slot: lid, campo: 'acuRenegociar' }), { v: { renegociar: '2027-01-19' } }, 'lo visto del acuerdo de antes');
          ok((await xfAplica({ slot: lid, campo: 'acuRenegociar', valor: { renegociar: '2027-02-01' }, visto: { renegociar: '2027-01-19' } })).ok, 'otra fecha de renegociar');
          let a = await M._in.idbGet('acuerdos', lid); ok(a && a.cliente === CLIENTE && a.renegociar === '2027-02-01' && a.importe === 450 && a.dia === 5, 'no pasó al almacén con su fecha: ' + json(a));
          const c1 = await M._in.idbGet('clients', CLIENTE); ok(!('acuerdo' in c1) && c1.acuerdoAt, 'el de antes sigue en el cliente: ' + json(c1));
          ok((await xfAplica({ slot: lid, campo: 'acuRenegociar', valor: { renegociar: '' }, visto: { renegociar: '2027-02-01' } })).ok, '«Hecho»');
          a = await M._in.idbGet('acuerdos', lid); ok(a && !a.renegociar && a.importe === 450, 'no se quitó la fecha: ' + json(a));
          ok((await xfAplica({ slot: lid, campo: 'acuRenegociar', valor: { renegociar: '2027-02-01' }, visto: { renegociar: '' } })).ok, 'su «Deshacer»');
          igual((await M._in.idbGet('acuerdos', lid)).renegociar, '2027-02-01', 'no volvió');
          igual(CB().acuerdos(CLIENTE).map(x => [x.id, x.renegociar || '']), [[lid, '2027-02-01']], 'el Mac no lo ve igual');
          y = await xfAplica({ slot: lid, campo: 'acuRenegociar', valor: { renegociar: '2027-03-01' }, visto: { renegociar: '2027-01-19' } }); igual(y.choque && y.choque.ahora, { renegociar: '2027-02-01' }, 'lo cambiado es un choque: ' + json(y));
          igual((await xfAplica({ slot: lid, campo: 'acuRenegociar', valor: { renegociar: 'mañana' }, visto: { renegociar: '2027-02-01' } })).error, 'fecha no válida', 'una fecha que no es');
          igual((await xfAplica({ slot: 'ac-no-esta', campo: 'acuRenegociar', valor: { renegociar: '' }, visto: { renegociar: '2027-02-01' } })).error, 'no existe', 'un acuerdo que no está');
          // una lectura fallida no es «no existe»
          for (const [st, campo, slot] of [['entregas', 'entFecha', en.id], ['cobros', 'cobVence', 'zc1-f'], ['acuerdos', 'acuRenegociar', lid]]) {
            const vuelve = zcFalla(st);
            try { M._test[{ entregas: 'entOlvidar', cobros: 'cobOlvidar', acuerdos: 'acuOlvidar' }[st]](); igual((await val({ slot, campo })).error, 'no se pudo leer', campo + ' con su almacén sin leer'); } finally { vuelve(); }
            await (st === 'entregas' ? M._in.ent.leer(true) : CB().leer(true));
          }
          igual(zcOps().length, 0, 'se apuntó algo en una cola');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); if (M._test.entBorrarTodo) await M._test.entBorrarTodo(); await M._in.editarCliente(CLIENTE, o => { const n = { ...o }; delete n.acuerdo; delete n.acuerdoAt; return n; }); await M._in.loadClients(); }
  });

  const zcHoja = () => W.document.querySelector('#movil .hoja.on');
  const zcDia = async d => { let h = zcHoja(); for (let i = 0; i < 6 && !h.querySelector(`[data-dia="${d}"]:not(:disabled)`); i++) { const [ant, sig] = h.querySelectorAll('[data-cal]'); zaToque(d.slice(0, 7) < sig.dataset.cal ? ant : sig); await espera(40); h = zcHoja(); } zaToque(h.querySelector(`[data-dia="${d}"]`)); await espera(40); return zcHoja(); };
  const zcCola7 = () => JSON.parse(W.localStorage.getItem('mesa-movil-ops7') || '[]');
  const zcViejas = campo => new RegExp(campo).test(['', '2', '3', '4', '5', '6'].map(n => W.localStorage.getItem('mesa-movil-ops' + n) || '').join(''));
  prueba('ZC2', 'Una entrega en Hoy da «Fecha» · «Hecha» · «Eliminar», tres botones de 72 (D-509): «Fecha» lee y abre la hoja «Fecha límite» (sin horas ni «Sin fecha»), su día se guarda como entFecha en su cola (-ops7, que una 4.81 no lee) y, mientras se guarda, la fila enseña ya su fecha nueva con su aro y no se desliza; «Eliminar» la pliega, ya no cuenta en «Se ha pasado» y deja «Deshacer», que la devuelve como era; mirar no escribe', async () => {
    const k2 = await tableroContenido();
    relojEn('2027-01-10T10:00:00+01:00');
    try {
      const en = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-05', que: 'Fotos ZC2', cuanto: '20 fotos' });
      const en2 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-06', que: 'Otra ZC2', cuanto: '3 vídeos', enlace: 'https://ejemplo.test/zc2' });
      await enMovilPagina(async () => {
        const C = await nubeCara(k2);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          const ke = 'ent:' + en.id, k3 = 'ent:' + en2.id;
          await irMovil('#hoy', `#movil .mv-dzw[data-dz="${ke}"]`);
          igual(zaBotones(ke), [['Fecha', 'gris'], ['Hecha', 'gris'], ['Eliminar', 'elim']], 'sus botones');
          const esc0 = contarEscrituras();
          await zaAbre(ke); igual(zaDx(ke), -216, 'abierta, del ancho de tres botones de 72'); await espera(450);
          igual([...zaW(ke).querySelectorAll('.mv-dzb')].map(b => Math.round(b.getBoundingClientRect().width)), [72, 72, 72], 'cada botón');
          zaToque(zaW(ke).querySelector('[data-a="dzentfecha"]'));
          let h = await hojaCara('[data-a2="guardar"]', 'su hoja «Fecha límite»');
          ok(h.querySelector('h2').textContent === 'Fecha límite' && /Fotos ZC2 · /.test(mvTxt(h)), 'la hoja: ' + mvTxt(h).slice(0, 120));
          ok(h.querySelector('[data-dia="2027-01-05"].sel') && !h.querySelector('[data-a2="sinfecha"]') && !h.querySelector('.ruedas,[data-a2="ponhora"]'), 'su día, sin horas ni «Sin fecha»');
          await espera(60); ok(!zaW(ke) || zaDx(ke) === 0, 'la hoja no cerró su fila');
          igual([esc0.total, zcOps().length], [0, 0], 'mirar escribió: ' + esc0.de.join(', '));
          h = await zcDia('2027-01-12');
          C.corte.demora = 400; zaToque(h.querySelector('[data-a2="guardar"]')); await espera(60);
          igual(zcCola7().map(o => [o.campo, o.slot, o.valor, o.visto]), [['entFecha', en.id, { fecha: '2027-01-12' }, { fecha: '2027-01-05' }]], 'en su cola');
          ok(!zcViejas('entFecha'), 'en una cola que lee una 4.81');
          const f = W.document.querySelector(`#movil button.fila[data-ir="cli/${CLIENTE}"] .mv-gira`), fl = f && f.closest('.fila');
          ok(fl && /antes del 12 ene/.test(mvTxt(fl)) && !fl.closest('.mv-dzw') && !fl.querySelector('.roja'), 'mientras se guarda, su fecha nueva con su aro, sin rojo y sin deslizar: ' + mvTxt(fl));
          C.corte.demora = 0;
          await hasta(async () => (await M._in.idbGet('entregas', en.id)).fecha === '2027-01-12', 15000, 'no cambió de fecha');
          await hasta(() => !M.movil._ST.guardando && !zaW(ke), 15000, 'con su fecha de más adelante, sigue en Hoy');
          // «Eliminar»: sale plegándose; mientras se guarda, fuera de su cifra; «Deshacer», como era
          sinAviso(); await hasta(() => zaW(k3), 8000, 'la segunda');
          const cif = () => +W.document.querySelector('#movil .cifra[data-k="pasado"] .v').textContent, c0 = cif();
          await zaAbre(k3); C.corte.demora = 400; zaToque(zaW(k3).querySelector('[data-a="dzentelim"]')); await espera(60);
          ok(zaW(k3) && zaW(k3).classList.contains('dz-sale'), 'no sale plegándose');
          await espera(450);
          ok(!zaW(k3) && cif() === c0 - 1, 'mientras se guarda, sigue en Hoy o en su cifra (' + cif() + ' de ' + c0 + ')');
          igual(zcCola7().map(o => [o.campo, o.slot, o.visto]), [['entEliminar', en2.id, { existe: true }]], 'en su cola');
          C.corte.demora = 0;
          await hasta(async () => (await M._in.idbGet('entregas', en2.id)).borrado === true, 15000, 'no se eliminó');
          const t = await hasta(() => /Eliminada · /.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su «Deshacer»'); t.click();
          await hasta(async () => { const r = await M._in.idbGet('entregas', en2.id); return r && !r.borrado && r.que === 'Otra ZC2' && r.fecha === '2027-01-06' && r.cuanto === '3 vídeos' && r.enlace === 'https://ejemplo.test/zc2'; }, 15000, '«Deshacer» no la devolvió como era');
          await hasta(() => zaW(k3), 8000, 'la devuelta, otra vez en Hoy');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); if (M._test.entBorrarTodo) await M._test.entBorrarTodo(); }
  });

  prueba('ZC3', 'Una factura retrasada, un acuerdo por renegociar y un entregable de campaña vencido en Hoy (D-509): la factura, «Fecha» · «Cobrado» («Vence», nunca antes de emitirse: lo dice la hoja con la regla del núcleo y no se apunta nada); el acuerdo, «Fecha» · «Hecho» («Renegociar el», con «Sin fecha»; «Hecho» la pliega y deja «Deshacer»; uno de antes pasa al almacén) y, tocado sin deslizar, su hoja con «Cambiar fecha» · «Ya está hecho»; el entregable, «Hecho» (campEnt) con «Deshacer»; el que espera al cliente no se desliza', async () => {
    try {
      const { id: cid, key } = await mvCmp();
      await M.cobros.cargar([{ id: 'zc3-f', cliente: CLIENTE, periodo: '2026-12', importe: 380, factura: 'ZC-3', emitida: '2026-12-20', vence: '2027-01-05' }]);
      await M._in.editarCliente(CLIENTE, o => ({ ...o, acuerdo: { pago: 'mensual', importe: 450, dia: 5, plazo: 15, renegociar: '2027-01-19' }, acuerdoAt: new Date(Date.now() - 60000).toISOString() }));
      await M._in.loadClients(); await CB().leer(true);
      const lid = CLIENTE + '-a1';
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          const kc = 'cob:zc3-f', ka = 'acu:' + lid, kx = `cent:${cid}:e000000000000004`;
          await irMovil('#hoy', `#movil .mv-dzw[data-dz="${kc}"]`);
          igual([zaBotones(kc), zaBotones(ka), zaBotones(kx)], [[['Fecha', 'gris'], ['Cobrado', 'gris']], [['Fecha', 'gris'], ['Hecho', 'gris']], [['Hecho', 'gris']]], 'sus botones');
          ok(!W.document.querySelector(`#movil .mv-dzw[data-dz="cent:${cid}:e000000000000002"]`), 'el que espera al cliente se desliza');
          // la factura: «Vence»
          await zaAbre(kc); igual(zaDx(kc), -176, 'dos botones de 88');
          zaToque(zaW(kc).querySelector('[data-a="dzcobvence"]'));
          let h = await hojaCara('[data-a2="guardar"]', 'su hoja «Vence»');
          ok(h.querySelector('h2').textContent === 'Vence' && h.querySelector('[data-dia="2027-01-05"].sel') && /ZC-3/.test(mvTxt(h)), 'la hoja «Vence»: ' + mvTxt(h).slice(0, 100));
          h = await zcDia('2026-12-10'); sinAviso(); zaToque(h.querySelector('[data-a2="guardar"]')); await espera(80);
          ok(/Vence antes de emitirse/.test(avisoCara()) && zcHoja(), 'antes de emitirse, sin la regla o cerró la hoja: ' + avisoCara());
          igual(zcOps().length, 0, 'se apuntó lo rechazado');
          h = await zcDia('2027-01-20'); C.corte.demora = 400; zaToque(h.querySelector('[data-a2="guardar"]')); await espera(60);
          igual(zcCola7().map(o => [o.campo, o.slot, o.valor, o.visto]), [['cobVence', 'zc3-f', { vence: '2027-01-20' }, { vence: '2027-01-05' }]], 'en su cola'); C.corte.demora = 0;
          await hasta(async () => (await M._in.idbGet('cobros', 'zc3-f')).vence === '2027-01-20', 15000, 'no cambió su vencimiento');
          await hasta(() => !M.movil._ST.guardando && !zaW(kc), 15000, 'ya no retrasada, sigue en Hoy');
          // el acuerdo: «Fecha»
          sinAviso(); await zaAbre(ka); zaToque(zaW(ka).querySelector('[data-a="dzacufecha"]'));
          h = await hojaCara('[data-a2="sinfecha"]', 'su hoja «Renegociar el»');
          ok(h.querySelector('h2').textContent === 'Renegociar el' && h.querySelector('[data-dia="2027-01-19"].sel') && !h.querySelector('[data-a2="sinfecha"]').disabled, 'la hoja «Renegociar el», con su «Sin fecha»');
          h = await zcDia('2027-01-21'); C.corte.demora = 400; zaToque(h.querySelector('[data-a2="guardar"]')); await espera(60);
          igual(zcCola7().map(o => [o.campo, o.slot, o.valor, o.visto]), [['acuRenegociar', lid, { renegociar: '2027-01-21' }, { renegociar: '2027-01-19' }]], 'en su cola'); C.corte.demora = 0;
          await hasta(async () => { const a = await M._in.idbGet('acuerdos', lid); return a && a.renegociar === '2027-01-21'; }, 15000, 'no cambió (ni pasó al almacén)');
          await hasta(() => !M.movil._ST.guardando && zaW(ka) && /en 11 días/.test(mvTxt(zaW(ka))), 15000, 'con su fecha nueva');
          // «Hecho»: sale plegándose, con «Deshacer»
          sinAviso(); await zaAbre(ka); zaToque(zaW(ka).querySelector('[data-a="dzacuhecho"]'));
          await hasta(async () => { const a = await M._in.idbGet('acuerdos', lid); return a && !a.renegociar; }, 15000, '«Hecho» no quitó su fecha');
          let t = await hasta(() => /Renegociado · /.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su «Deshacer»');
          ok(!zaW(ka), 'hecho, sigue en Hoy'); t.click();
          await hasta(async () => (await M._in.idbGet('acuerdos', lid)).renegociar === '2027-01-21', 15000, '«Deshacer» no devolvió su fecha');
          await hasta(() => !M.movil._ST.guardando && zaW(ka), 15000, 'otra vez en Hoy');
          // tocado sin deslizar: su hoja
          await espera(650); sinAviso(); zaToque(zaW(ka).firstElementChild);
          h = await hojaCara('[data-ac="hecho"]', 'su hoja al tocarlo');
          igual([...h.querySelectorAll('[data-ac]')].map(b => b.textContent.trim()), ['Cambiar fecha', 'Ya está hecho'], 'sus botones');
          ok(/en 11 días · 21 ene/.test(mvTxt(h.querySelector('.ex'))), 'su hoja no dice la fecha que cambia (revisión): ' + mvTxt(h.querySelector('.ex')));
          ok(!/abren en el escritorio/.test(avisoCara()), 'aún dice «se abren en el escritorio»');
          zaToque(h.querySelector('[data-ac="fecha"]')); h = await hojaCara('[data-a2="sinfecha"]', '«Cambiar fecha» no abrió «Renegociar el»'); zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450);
          igual(zcOps().length, 0, 'cancelar apuntó algo');
          // el entregable vencido: «Hecho»
          sinAviso(); await zaAbre(kx); zaToque(zaW(kx).querySelector('[data-a="dzcenthecho"]'));
          await hasta(async () => ((await M._in.idbGet('campanas', cid)).entregables.find(e => e.id === 'e000000000000004') || {}).estado === 'hecho', 15000, 'no quedó hecho');
          t = await hasta(() => /Hecho · Cartel/.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su «Deshacer»'); t.click();
          await hasta(async () => ((await M._in.idbGet('campanas', cid)).entregables.find(e => e.id === 'e000000000000004') || {}).estado !== 'hecho', 15000, '«Deshacer» no lo devolvió');
          await hasta(() => !M.movil._ST.guardando && zaW(kx), 15000, 'otra vez en Hoy');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); await M._in.editarCliente(CLIENTE, o => { const n = { ...o }; delete n.acuerdo; delete n.acuerdoAt; return n; }); await M._in.loadClients(); await cnFin(); }
  });

  prueba('ZC4', 'La página de un cliente de solo contenido (D-509, sustituye en parte D-426): cada entrega, pendiente o entregada, se desliza con «Fecha» · «Eliminar»; tocar su texto abre su hoja con «Eliminar» · «Cambiar fecha» y su enlace se abre solo desde su icono; la hoja «Cobros» da «Cambiar fecha» en cada factura emitida', async () => {
    const k2 = await tableroContenido();
    relojEn('2027-01-10T10:00:00+01:00');
    const o0 = W.open;
    try {
      const e1 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-15', que: 'Pendiente ZC4', enlace: 'https://ejemplo.test/zc4' });
      const e2 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-03', que: 'Entregada ZC4' }); await M._in.ent.cambiar(e2.id, { entregada: '2027-01-02' });
      await M.cobros.cargar([{ id: 'zc4-f1', cliente: CLIENTE, periodo: '2026-12', importe: 380, factura: 'ZC-41', emitida: '2026-12-20', vence: '2027-01-05' }, { id: 'zc4-f2', cliente: CLIENTE, periodo: '2027-01', importe: 380, factura: 'ZC-42', emitida: '2027-01-05', vence: '2027-01-25' }]);
      await enMovilPagina(async () => {
        const C = await nubeCara(k2);
        const abiertos = []; W.open = u => { abiertos.push(u); return null; };
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          const k1 = 'ent:' + e1.id, kk2 = 'ent:' + e2.id;
          await irMovil('#cli/' + CLIENTE, `#movil .mv-dzw[data-dz="${k1}"]`);
          igual([zaBotones(k1), zaBotones(kk2)], [[['Fecha', 'gris'], ['Eliminar', 'elim']], [['Fecha', 'gris'], ['Eliminar', 'elim']]], 'sus botones (la entregada también)');
          ok(zaW(k1).firstElementChild.matches('.tarea.mv-enr') && zaW(k1).querySelector('.casilla[data-a="enthecha"]'), 'su casilla');
          const tx = zaW(k1).querySelector('.tx'); ok(tx.dataset.a === 'enthoja' && !tx.dataset.u, 'su texto aún abre el enlace');
          await espera(650); zaToque(tx);
          let h = await hojaCara('[data-en="fecha"]', 'su hoja al tocar su texto');
          igual([...h.querySelectorAll('[data-en]')].map(b => b.textContent.trim()), ['Eliminar', 'Cambiar fecha'], 'los botones de su hoja');
          igual(abiertos, [], 'tocar su texto abrió el enlace');
          zaToque(h.querySelector('[data-en="fecha"]')); h = await hojaCara('[data-a2="guardar"]', '«Cambiar fecha» no abrió «Fecha límite»');
          ok(h.querySelector('h2').textContent === 'Fecha límite' && h.querySelector('[data-dia="2027-01-15"].sel'), 'su hoja de fecha'); zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450);
          zaToque(zaW(k1).querySelector('.mv-enf[data-a="enlace"]')); igual(abiertos, ['https://ejemplo.test/zc4'], 'su icono no abre su enlace');
          // la entregada: «Eliminar», con «Deshacer»
          sinAviso(); await zaAbre(kk2); zaToque(zaW(kk2).querySelector('[data-a="dzentelim"]'));
          await hasta(async () => (await M._in.idbGet('entregas', e2.id)).borrado === true, 15000, 'no se eliminó');
          const t = await hasta(() => /Eliminada · /.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su «Deshacer»'); t.click();
          await hasta(async () => { const r = await M._in.idbGet('entregas', e2.id); return r && !r.borrado && r.entregada === '2027-01-02'; }, 15000, '«Deshacer» no la devolvió entregada');
          await hasta(() => !M.movil._ST.guardando && zaW(kk2), 15000, 'otra vez en su mes');
          // la hoja «Cobros»
          await irMovil('#hoy', '#movil button.fila[data-a="cobros"]'); await espera(650);
          zaToque(W.document.querySelector('#movil button.fila[data-a="cobros"]'));
          h = await hojaCara('[data-cb-f]', 'la hoja «Cobros» con «Cambiar fecha»');
          igual([...h.querySelectorAll('[data-cb-f]')].map(b => b.dataset.cbF), ['zc4-f1', 'zc4-f2'], '«Cambiar fecha» en cada factura');
          zaToque(h.querySelector('[data-cb-f="zc4-f2"]')); h = await hojaCara('[data-a2="guardar"]', 'su hoja «Vence»');
          ok(h.querySelector('h2').textContent === 'Vence' && h.querySelector('[data-dia="2027-01-25"].sel'), 'su vencimiento'); zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450);
          igual(zcOps().length, 0, 'mirar apuntó algo');
        } finally { W.open = o0; await C.fin(); }
      });
    } finally { relojVuelve(); if (M._test.entBorrarTodo) await M._test.entBorrarTodo(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); }
  });

  prueba('ZC5', 'Lo que cambia el iPhone, en su web (D-509): el iPhone no envía; el vencimiento, la fecha límite y eliminar una entrega cambian lo que el Mac envía de su cliente (sus pagos y sus entregas: queda por enviar), «Deshacer» lo deja como estaba y la fecha de renegociar no viaja', async () => {
    const k2 = await tableroContenido();
    relojEn('2027-01-10T10:00:00+01:00');
    try {
      const en = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-05', que: 'Fotos ZC5' });
      const en2 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-07', que: 'Vídeo ZC5' });
      await M.cobros.cargar([{ id: 'zc5-f', cliente: CLIENTE, periodo: '2026-12', importe: 380, factura: 'ZC-5', emitida: '2026-12-20', vence: '2027-01-05' }]);
      await M._in.editarCliente(CLIENTE, o => ({ ...o, acuerdo: { pago: 'mensual', importe: 450, dia: 5, plazo: 15, renegociar: '2027-01-19' }, acuerdoAt: new Date(Date.now() - 60000).toISOString() }));
      await M._in.loadClients(); await CB().leer(true);
      const lid = CLIENTE + '-a1';
      await hasta(() => M.web && M.web.paquete, 8000, 'web.js');
      const lo = async () => { relojEn('2027-01-10T10:00:00+01:00'); await CB().leer(true); await M._in.ent.leer(true); const p = await M.web.paquete(M._in.S); ok(!p.error, 'el paquete: ' + json(p.error)); return json([p.cliente, p.pagos, p.entregas]); };
      const enMovil = ops => enMovilPagina(async () => { const C = await nubeCara(k2); try { relojEn('2027-01-10T10:00:00+01:00'); for (const op of ops) { const r = await xfAplica(op); ok(r.ok, op.campo + ': ' + json(r)); } } finally { await C.fin(); } });
      const p0 = await lo();
      await enMovil([{ slot: lid, campo: 'acuRenegociar', valor: { renegociar: '' }, visto: { renegociar: '2027-01-19' } }]);
      igual(await lo(), p0, 'la fecha de renegociar viaja a su web');
      await enMovil([{ slot: 'zc5-f', campo: 'cobVence', valor: { vence: '2027-01-20' }, visto: { vence: '2027-01-05' } }, { slot: en.id, campo: 'entFecha', valor: { fecha: '2027-01-12' }, visto: { fecha: '2027-01-05' } }, { slot: en2.id, campo: 'entEliminar', valor: {}, visto: { existe: true } }]);
      const p1 = JSON.parse(await lo());
      igual([p1[1].find(x => x.id === 'zc5-f').vence, (p1[2].find(x => x.id === en.id) || {}).fecha, p1[2].some(x => x.id === en2.id)], ['2027-01-20', '2027-01-12', false], 'lo que el Mac envía no lleva lo del iPhone');
      const rec = { id: en2.id, cliente: CLIENTE, fecha: '2027-01-07', que: 'Vídeo ZC5', cuanto: '', enlace: '', entregada: '' };
      await enMovil([{ slot: 'zc5-f', campo: 'cobVence', valor: { vence: '2027-01-05' }, visto: { vence: '2027-01-20' } }, { slot: en.id, campo: 'entFecha', valor: { fecha: '2027-01-05' }, visto: { fecha: '2027-01-12' } }, { slot: en2.id, campo: 'entDevolver', valor: { rec }, visto: { existe: false } }]);
      igual(await lo(), p0, 'tras «Deshacer», no es lo de antes');
    } finally { relojVuelve(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); if (M._test.entBorrarTodo) await M._test.entBorrarTodo(); await M._in.editarCliente(CLIENTE, o => { const n = { ...o }; delete n.acuerdo; delete n.acuerdoAt; return n; }); await M._in.loadClients(); }
  });

  prueba('ZC6', 'Hoy del iPhone espera a los acuerdos (D-509): con las facturas ya leídas y los acuerdos aún no (en Safari, al arrancar), Hoy no sale sin su «Renegociar el acuerdo»: el núcleo no da los cobros por leídos sin sus acuerdos y Hoy los lee antes de pintarse', async () => {
    try {
      const { key } = await mvCmp();
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 5, plazo: 15, desde: '2026-10', renueva: true, renegociar: '2027-01-19' });   // en el almacén «acuerdos»: el de antes se lee sin él
      ok(await M._in.idbGet('acuerdos', CLIENTE + '-a1'), 'el acuerdo no está en el almacén');
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          await irMovil('#hoy', `#movil .mv-dzw[data-dz="acu:${CLIENTE}-a1"]`);
          M._test.acuOlvidar();   // las facturas, leídas; los acuerdos, aún no
          await M.movil.releer(); await espera(200);
          ok(W.document.querySelector(`#movil .mv-dzw[data-dz="acu:${CLIENTE}-a1"]`), 'Hoy, sin «Renegociar el acuerdo» con los acuerdos aún sin leer');
          ok((M.movil._L.hoy.items || []).some(x => x.tipo === 'acuerdo'), 'lo leído de Hoy, sin el acuerdo');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); await cnFin(); }
  });

  prueba('ZC7', 'Arreglos de la revisión del lote 3b (D-510): «Hecho» de un acuerdo y «Eliminar» de una entrega leen antes lo que tiene el núcleo (con su fecha ya cambiada y Hoy sin releer, su «Deshacer» devuelve la nueva, no la pintada); una entrega que el Mac ya borró lo dice y no apunta nada; sin red, ningún botón nuevo abre ni apunta; el vencimiento cambiado o la factura borrada en el Mac, y el acuerdo borrado en el Mac, en el núcleo; una factura sin emitir no da «Cambiar fecha»', async () => {
    const k2 = await tableroContenido();
    relojEn('2027-01-10T10:00:00+01:00');
    try {
      const en = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-05', que: 'Fotos ZC7', cuanto: '20 fotos' });
      const en2 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2027-01-06', que: 'Otra ZC7' });
      await M.cobros.cargar([{ id: 'zc7-f', cliente: CLIENTE, periodo: '2026-12', importe: 380, factura: 'ZC-7', emitida: '2026-12-20', vence: '2027-01-05' }, { id: 'zc7-s', cliente: CLIENTE, periodo: '2027-01', importe: 380, factura: '', emitida: '2027-01-20', vence: '' }]);
      await M._in.editarCliente(CLIENTE, o => ({ ...o, acuerdo: { pago: 'mensual', importe: 450, dia: 5, plazo: 15, renegociar: '2027-01-19' }, acuerdoAt: new Date(Date.now() - 60000).toISOString() }));
      await M._in.loadClients(); await CB().leer(true);
      const lid = CLIENTE + '-a1';
      await enMovilPagina(async () => {
        const C = await nubeCara(k2);
        try {
          relojEn('2027-01-10T10:00:00+01:00'); await M.movil.releer();
          const ke = 'ent:' + en.id, k3 = 'ent:' + en2.id, ka = 'acu:' + lid;
          await irMovil('#hoy', `#movil .mv-dzw[data-dz="${ka}"]`);
          // en el núcleo: el vencimiento cambiado en el Mac, el mismo y la factura borrada; el acuerdo borrado en el Mac
          await M._in.idbPut('cobros', 'zc7-f', { ...(await M._in.idbGet('cobros', 'zc7-f')), vence: '2027-01-08' });
          let y = await xfAplica({ slot: 'zc7-f', campo: 'cobVence', valor: { vence: '2027-01-20' }, visto: { vence: '2027-01-05' } }); igual(y.choque && y.choque.ahora, { vence: '2027-01-08' }, 'el vencimiento del Mac no es un choque: ' + json(y));
          y = await xfAplica({ slot: 'zc7-f', campo: 'cobVence', valor: { vence: '2027-01-08' }, visto: { vence: '2027-01-05' } }); ok(y.ok && y.ya, 'el mismo que el Mac: ' + json(y));
          // la fecha de renegociar y la fecha límite, ya cambiadas en el núcleo (Hoy aún pinta las de antes)
          ok((await xfAplica({ slot: lid, campo: 'acuRenegociar', valor: { renegociar: '2027-01-23' }, visto: { renegociar: '2027-01-19' } })).ok, 'otra fecha de renegociar');
          ok(/19 ene|en 9 días/.test(mvTxt(zaW(ka))), 'Hoy ya se releyó (la prueba no vale): ' + mvTxt(zaW(ka)));
          sinAviso(); await zaAbre(ka); C.corte.demora = 1500; zaToque(zaW(ka).querySelector('[data-a="dzacuhecho"]'));
          // mientras se guarda, los botones de las otras filas siguen sirviendo (segunda ronda: «Fecha» no hacía nada)
          await espera(700); await zaAbre(ke); zaToque(zaW(ke).querySelector('[data-a="dzentfecha"]'));
          { const h = await hojaCara('[data-a2="guardar"]', 'con «Hecho» guardándose, «Fecha» de otra fila no abrió su hoja'); zaToque(h.querySelector('[data-a2="cancelar"]')); await espera(450); }
          C.corte.demora = 0;
          await hasta(async () => { const a = await M._in.idbGet('acuerdos', lid); return a && !a.renegociar; }, 15000, '«Hecho» no quitó su fecha');
          let t = await hasta(() => /Renegociado · /.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 8000, 'su «Deshacer»'); t.click();
          await hasta(async () => (await M._in.idbGet('acuerdos', lid)).renegociar === '2027-01-23', 15000, '«Deshacer» devolvió la fecha pintada, no la del núcleo');
          await hasta(() => !M.movil._ST.guardando && zaW(ke) && zaW(ka), 15000, 'el acuerdo, otra vez en Hoy'); await espera(700);
          ok((await xfAplica({ slot: en.id, campo: 'entFecha', valor: { fecha: '2027-01-08' }, visto: { fecha: '2027-01-05' } })).ok, 'otra fecha límite');
          ok(/5 ene/.test(mvTxt(zaW(ke))), 'Hoy ya se releyó (la prueba de la entrega no vale): ' + mvTxt(zaW(ke)));
          sinAviso(); await zaAbre(ke); zaToque(zaW(ke).querySelector('[data-a="dzentelim"]'));
          await hasta(async () => (await M._in.idbGet('entregas', en.id)).borrado === true, 15000, 'no se eliminó');
          t = await hasta(() => /Eliminada · /.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 6000, 'su «Deshacer»'); t.click();
          await hasta(async () => { const r = await M._in.idbGet('entregas', en.id); return r && !r.borrado && r.fecha === '2027-01-08'; }, 15000, '«Deshacer» devolvió la fecha pintada, no la del núcleo');
          await hasta(() => !M.movil._ST.guardando && zaW(ke), 15000, 'la entrega, otra vez en Hoy'); await espera(700);
          // borrada en el Mac: lo dice y no apunta nada
          await M._in.idbPut('entregas', en2.id, { id: en2.id, cliente: CLIENTE, borrado: true, at: new Date(Date.now() + 1000).toISOString() });
          sinAviso(); await hasta(() => zaW(k3), 8000, 'la segunda'); await zaAbre(k3); zaToque(zaW(k3).querySelector('[data-a="dzentelim"]'));
          await hasta(() => /Ya no está/.test(avisoCara()), 6000, 'no dice que ya no está: ' + avisoCara());
          igual(zcOps().length, 0, 'apuntó algo sobre una que ya no está');
          await M.movil.releer(); await espera(300);
          // sin red (la fila ya abierta: sin red no se desliza): ningún botón nuevo abre ni apunta
          const kc = 'cob:zc7-f'; await hasta(() => zaW(kc) && zaW(ke), 8000, 'la factura y la entrega');
          try {
            for (const [k, a] of [[ke, 'dzentfecha'], [ke, 'dzentelim'], [kc, 'dzcobvence'], [ka, 'dzacufecha'], [ka, 'dzacuhecho']]) {
              await espera(650); sinAviso(); M.movil._ST.red = true; await zaAbre(k); M.movil._ST.red = false; zaToque(zaW(k).querySelector(`[data-a="${a}"]`)); await espera(500);
              ok(!W.document.querySelector('#movil .hoja.on') && /Sin conexión/.test(avisoCara()), a + ' sin red: ' + avisoCara());
              ok(zaW(k) && zaDx(k) === 0, a + ' sin red dejó su fila abierta o la quitó');
            }
            igual(zcOps().length, 0, 'sin red se apuntó algo');
          } finally { M.movil._ST.red = true; }
          // una factura sin emitir: sin «Cambiar fecha»
          await espera(650); zaToque(zaW(kc).firstElementChild);
          const h = await hojaCara('[data-cb-f]', 'la hoja «Cobros»');
          igual([...h.querySelectorAll('[data-cb-f]')].map(b => b.dataset.cbF), ['zc7-f'], '«Cambiar fecha» en una sin emitir');
          zaToque(h.querySelector('[data-cb-a="no"]')); await espera(400);
        } finally { await C.fin(); }
      });
      // borradas en el Mac, en el núcleo
      await M._in.idbPut('cobros', 'zc7-f', { id: 'zc7-f', cliente: CLIENTE, borrado: true, at: new Date(Date.now() + 1000).toISOString() });
      await M._in.idbPut('acuerdos', lid, { id: lid, cliente: CLIENTE, borrado: true, at: new Date(Date.now() + 1000).toISOString() });
      await enMovilPagina(async () => {
        const C = await nubeCara(k2);
        try {
          relojEn('2027-01-10T10:00:00+01:00');
          igual((await xfAplica({ slot: 'zc7-f', campo: 'cobVence', valor: { vence: '2027-01-20' }, visto: { vence: '2027-01-08' } })).error, 'no existe', 'una factura borrada en el Mac');
          igual((await xfAplica({ slot: lid, campo: 'acuRenegociar', valor: { renegociar: '' }, visto: { renegociar: '2027-01-23' } })).error, 'no existe', 'un acuerdo borrado en el Mac');
          ok((await M._in.idbGet('acuerdos', lid)).borrado === true, 'el acuerdo borrado volvió');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); if (M._test.entBorrarTodo) await M._test.entBorrarTodo(); await M._in.editarCliente(CLIENTE, o => { const n = { ...o }; delete n.acuerdo; delete n.acuerdoAt; return n; }); await M._in.loadClients(); }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
