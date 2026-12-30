'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // =====================================================================================================
  // escritura rápida en notas, «Detalles» y la tarjeta ampliada (escritura.js, D-202 a D-205)
  // =====================================================================================================
  // escribir como el teclado: cada letra con su tecla (si nadie la frena, insertText, como el navegador) e Intro con su tecla
  // (si nadie la frena, el salto de línea del navegador, insertLineBreak)
  const naTecla = (el, key, o = {}) => { const e = new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }); el.dispatchEvent(e); return e.defaultPrevented; };
  const naFin = el => { const s = W.getSelection(), r = D.createRange(); r.selectNodeContents(el); r.collapse(false); s.removeAllRanges(); s.addRange(r); };
  async function naEscribe(el, txt) {
    if (D.activeElement !== el) { el.focus(); naFin(el); }
    for (const ch of txt) {
      if (ch === '\n') { if (!naTecla(el, 'Enter')) D.execCommand('insertLineBreak'); }
      else if (!naTecla(el, ch)) D.execCommand('insertText', false, ch);
    }
    await espera(40);
  }
  const naCmdZ = el => { if (!naTecla(el, 'z', { metaKey: true })) D.execCommand('undo'); };
  const naMenu = () => { const m = q('.pp-sm:not([hidden])'); return m ? [...m.querySelectorAll('.pp-smo')].map(b => b.dataset.k + (b.classList.contains('act') ? '*' : '')).join(',') : ''; };
  async function naNota(txt = '') {            // una nota nueva, en grande y escribiendo
    if (q('.pp-tabs [data-p="tareas"]')) await ppClic('.pp-tabs [data-p="tareas"]');
    const n = await M.personal.tarea({ tipo: 'nota', txt: '', cliente: M.personal._p.st.tcli || undefined }); await M.personal.render(); M.personal._p.abrirCard(n.id, { ed: true }); await espera(80);   // al día a propósito (D-760): sin el botón de nota en Tareas
    const cn = ppCard() && ppCard().querySelector('[data-pp="cn"][contenteditable]'); ok(cn, 'la nota nueva no se abre escribiendo');
    if (txt) await naEscribe(cn, txt);
    return cn;
  }
  async function naDetalles(t) {               // una tarea en grande, escribiendo en «Detalles»
    ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(40);
    const tt = ppCard().querySelector('[data-pp="ct"]'); ppRaton(tt, 'click', 2); ppRaton(tt, 'dblclick', 2); await espera(40);
    const cd = ppCard().querySelector('[data-pp="cd"][contenteditable]'); ok(cd, '«Detalles» no se escribe'); cd.focus(); naFin(cd);
    return cd;
  }

  prueba('NA1', 'Marcas al escribir (L1): «- », «1. », «[] » / «[ ] » y «[x] » al principio de línea (tras 0, 2, 4… espacios) se dibujan escribiendo y leyendo; «Ibiza - Formentera», «-5», «1/2», «2026. », un espacio duro y una URL no se convierten; se guarda texto plano con sus marcas; sin resaltado de rangos, las marcas en gris (L2) (D-202)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota();
      cn.textContent = 'Llamada\n- uno\n  - dos\n1. tres\n12. cuatro\n[] cinco\n[ ] seis\n[x] siete\nIbiza - Formentera\n-5 y 1/2\n2026. invierno\n- duro\n   - impar\nhttps://example.com/a/b.';
      cn.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(80);
      const capa = [...ppCard().querySelectorAll('.pp-ecm')].map(x => x.className.replace('pp-ecm ', ''));
      igual(capa, ['vi', 'vi', 'ca', 'ca', 'ca on'], 'la capa no dibuja las viñetas y casillas: ' + json(capa));
      const H = W.CSS.highlights;
      igual(['pp-em', 'pp-en', 'pp-eh', 'pp-ea'].map(k => H.get(k) ? H.get(k).size : 0), [5, 2, 1, 1], 'los resaltados: marcas ocultas, números en gris, hecha tachada, enlace');
      ppLeer(); await espera(60);
      const L = qa('.pp-card .pp-cn .pp-el').map(x => x.className.replace('pp-el', '').trim() || '-');
      igual(L, ['-', 'vi', 'vi', 'nu', 'nu', 'ca', 'ca', 'ca hecha', '-', '-', '-', '-', '-', '-'], 'leyendo, las líneas: ' + json(L));
      ok(q('.pp-card .pp-cn a.pp-ea') && q('.pp-card .pp-cn a.pp-ea').getAttribute('href') === 'https://example.com/a/b', 'el enlace leyendo (sin el punto final)');
      const n = (await M.personal.tareas()).find(k => k.tipo === 'nota' && /^Llamada/.test(k.txt));
      ok(n && n.txt.includes('\n- uno\n  - dos\n1. tres') && n.txt.includes('- duro') && !/</.test(n.txt), 'no se guarda texto plano con sus marcas: ' + json(n && n.txt));
      // el post-it pequeño dibuja las marcas, sin casillas que se marquen
      ppTecla('Escape'); await espera(200);
      const fl = q(`.pp-tareas [data-nid="${n.id}"]`); ok(fl && fl.querySelector('.pp-tt').textContent === 'Llamada' && !fl.querySelector('.pp-em'), 'su fila de «Sin fecha» no dice su primera línea');   // al día a propósito (D-761): el post-it pequeño, en la página de un esporádico
      await M.personal._p.hacer([{ id: 'esna1', despues: { id: 'esna1', tipo: 'esporadico', txt: 'Esporádico NA1', creada: '2026-10-01T09:00:00.000Z', at: new Date().toISOString() } }]); await M.personal._p.cambiar(n.id, x => { x.cliente = 'esna1'; return x; }); await epAbre('esna1');
      const pt = q(`.pp-ep .pp-pt[data-nid="${n.id}"]`);
      ok(pt && pt.querySelector('.pp-em.vi') && pt.querySelector('.pp-em.ca') && !pt.querySelector('[data-ln]') && !pt.querySelector('a'), 'el post-it no dibuja las marcas o las usa');
      // L2: sin resaltado de rangos, las marcas en gris (un velo), sin dibujos encima
      const hl = W.Highlight; W.Highlight = undefined;
      try {
        ppRaton(pt, 'click', 1); await espera(40); const c = ppCard().querySelector('[data-pp="cn"]'); ppRaton(c, 'click', 2); ppRaton(c, 'dblclick', 2); await espera(60);
        const g = [...ppCard().querySelectorAll('.pp-ecm')].map(x => x.className.replace('pp-ecm ', ''));
        ok(g.length === 7 && g.every(x => x === 'gris'), 'sin resaltado, las marcas no van en gris: ' + json(g));
        ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      } finally { W.Highlight = hl; }
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('NA2', 'Teclas en una lista: Intro la sigue (el número sube), Intro en un elemento vacío la termina, ⌫ detrás de la marca la quita entera, Tab / ⇧Tab un nivel (4 espacios, y en una numerada la cuenta de su nivel, D-283); fuera de una lista hacen lo de siempre; nada actúa componiendo; ⌘Z justo después de convertir deja la marca escrita con un espacio duro (D-202)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota('- uno\ndos');
      igual(cn.textContent, '- uno\n- dos', 'Intro no sigue la lista');
      await naEscribe(cn, '\n\n3. tres\ncuatro');
      igual(cn.textContent, '- uno\n- dos\n3. tres\n4. cuatro', 'Intro en vacío no termina o el número no sube');
      ok(naTecla(cn, 'Tab'), 'Tab en una lista sale del campo'); await espera(20);
      igual(cn.textContent.split('\n').pop(), '    1. cuatro', 'Tab no sangra un nivel (4 espacios) ni empieza su cuenta (D-283)');
      ok(naTecla(cn, 'Tab', { shiftKey: true }), '⇧Tab sale del campo'); await espera(20);
      igual(cn.textContent.split('\n').pop(), '4. cuatro', '⇧Tab no desangra');
      // ⌫ justo detrás de la marca la quita entera
      await naEscribe(cn, '\n'); ok(naTecla(cn, 'Backspace'), '⌫ detrás de la marca no la quita'); await espera(20);
      igual(cn.textContent.split('\n').pop(), '', 'la marca no se fue entera');
      // fuera de una lista: Tab sale del campo, Intro es el del navegador
      await naEscribe(cn, 'texto'); ok(!naTecla(cn, 'Tab'), 'Tab fuera de una lista no sale del campo');
      ok(!naTecla(cn, 'Enter'), 'Intro fuera de una lista no es el del navegador');
      ok(!naTecla(cn, 'Enter', { isComposing: true }) && !naTecla(cn, 'Tab', { isComposing: true }), 'una tecla actúa componiendo');
      // ⌘Z justo después de convertir: el espacio de la marca pasa a ser un espacio duro (se ve igual y no convierte)
      D.execCommand('insertLineBreak'); await naEscribe(cn, '- ');
      ok(naTecla(cn, 'z', { metaKey: true }), '⌘Z justo después de convertir es el del navegador'); await espera(40);
      igual(json(cn.textContent.split('\n').pop()), json('- '), '⌘Z no deja la marca escrita con un espacio duro');
      igual(ppCard().querySelectorAll('.pp-ecm.vi').length, 2, 'la marca deshecha sigue dibujada');
      await naEscribe(cn, 'x'); ok(!naTecla(cn, 'z', { metaKey: true }), 'después de escribir, ⌘Z sigue siendo de la Mesa');
      // nada llega a la mesa de debajo: el ⌘Z de las tareas no se gasta
      ppTecla('Escape'); await espera(80);
      const k = (await M.personal.tareas()).find(x => x.tipo === 'nota');
      ok(k && k.txt.startsWith('- uno\n- dos\n3. tres\n4. cuatro'), 'no se guarda lo escrito: ' + json(k && k.txt));
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('NA3', '«Detalles»: «[] » crea una subtarea (la línea sale del texto y se escribe en ella), «[x] » la crea hecha, ⌘Z justo después la quita y devuelve «[] » al texto; las líneas «[] » pegadas pasan a subtareas; una subtarea vacía se quita (D-183, D-203)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js'); await ppClic('.pp-tabs [data-p="tareas"]');
      const t = await M.personal.tarea({ txt: 'Preparar', fecha: '2026-10-03' }); await M.personal.render();
      const cd = await naDetalles(t);
      await naEscribe(cd, 'Luz\n[] ');
      const subs = () => qa('.pp-card .pp-csub').map(f => f.querySelector('.pp-cst').value + (f.querySelector('.pp-ck').checked ? '✓' : ''));
      igual([cd.textContent, subs(), D.activeElement.matches('.pp-cst')], ['Luz', [''], true], '«[] » no pasa a una subtarea con el cursor');
      naTecla(D.activeElement, 'z', { metaKey: true }); await espera(60);
      igual([json(cd.textContent), subs(), D.activeElement === cd], [json('Luz\n[] '), [], true], '⌘Z no quita la subtarea ni devuelve «[] »');
      ok(!ppCard().querySelector('.pp-ecm.ca'), '«[] » devuelto se dibuja como casilla');
      await naEscribe(cd, ' tras\n[x] '); await naEscribe(D.activeElement, 'hecha');
      igual(subs(), ['hecha✓'], '«[x] » no crea una subtarea hecha'); await espera(500);
      // pegar: las líneas «[] » van a subtareas y lo demás al texto
      cd.focus(); naFin(cd);
      const dt = new W.DataTransfer(); dt.setData('text/plain', '\nnota pegada\n[] uno\n[x] dos\n[] ');
      const ev = new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }); cd.dispatchEvent(ev); await espera(80);
      ok(ev.defaultPrevented && /nota pegada$/.test(cd.textContent), 'lo pegado sin «[] » no va al texto: ' + json(cd.textContent));
      igual(subs(), ['hecha✓', 'uno', 'dos✓'], 'las líneas «[] » pegadas no pasan a subtareas');
      ppLeer(); await espera(80);
      const k = (await M.personal.tareas()).find(x => x.id === t.id);
      igual([json(k.detalles), k.subtareas.map(x => x.txt + (x.hecha ? '✓' : ''))], [json('Luz\n[]  tras\nnota pegada'), ['hecha✓', 'uno', 'dos✓']], 'lo guardado');
      // un pegado sin «[] » es el del navegador
      const cd2 = await (async () => { const tt = ppCard().querySelector('[data-pp="ct"]'); ppRaton(tt, 'click', 2); ppRaton(tt, 'dblclick', 2); await espera(40); return ppCard().querySelector('[data-pp="cd"]'); })();
      const dt2 = new W.DataTransfer(); dt2.setData('text/plain', 'a\nb'); const ev2 = new W.ClipboardEvent('paste', { clipboardData: dt2, bubbles: true, cancelable: true }); cd2.dispatchEvent(ev2);
      ok(!ev2.defaultPrevented, 'un pegado sin «[] » no es el del navegador');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('NA4', 'Menú «/» (M2): al principio de una línea (o con el campo vacío) y nunca a mitad ni en una URL; filtra sin tildes y con tecla muerta; Esc lo cierra y deja «/…»; un espacio lo cierra y deja el texto; Intro usa el elegido y quita «/…»; ⌘Z justo después lo deshace en un paso; solo ofrece lo que vale (en «Detalles» no hay «Tarea»); bajo el «/» o encima si no cabe; cada comando con su descripción y las teclas (D-201, D-204)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota('/');
      ok(/^(sesion,)?tarea\*?,?.*fecha,lista,numerada,casilla,separador$/.test(naMenu().replace('*', '')) && naMenu().split(',')[0].endsWith('*'), 'el menú de una nota: ' + naMenu());   // «Separador» al final (D-283)
      const m = q('.pp-sm'); ok(/Empieza una lista/.test(m.textContent) && m.querySelectorAll('.pp-smp kbd').length === 4 && /elegir/.test(m.textContent), 'sin descripción o sin las teclas');
      const rs = q('.pp-sm').getBoundingClientRect(), rc = cn.getBoundingClientRect(); ok(rs.top >= rc.top, 'el menú no va bajo el «/»');
      await naEscribe(cn, 'nu'); igual(naMenu(), 'numerada*', '«/nu» no filtra');
      ok(naTecla(cn, 'ArrowUp'), '↑ no se usa en el menú');
      ok(naTecla(cn, 'Escape'), 'Esc no cierra el menú'); await espera(20);
      ok(!naMenu() && ppCard() && ppCard().classList.contains('ed') && cn.textContent === '/nu', 'Esc no deja «/nu» escrito o cierra la tarjeta');
      // un espacio lo cierra y deja lo escrito
      D.execCommand('insertLineBreak'); await naEscribe(cn, '/fe'); igual(naMenu(), 'fecha*', '«/fe» no filtra');
      await naEscribe(cn, ' x'); ok(!naMenu() && cn.textContent.endsWith('/fe x'), 'un espacio no cierra el menú');
      // Intro usa: «/…» se va y queda la marca; ⌘Z lo deshace en un paso
      D.execCommand('insertLineBreak'); await naEscribe(cn, '/lis'); ok(naTecla(cn, 'Enter'), 'Intro no usa el comando'); await espera(30);
      igual(cn.textContent.split('\n').pop(), '- ', 'Lista no escribe su marca');
      ok(naTecla(cn, 'z', { metaKey: true }), '⌘Z después del comando es el del navegador'); await espera(40);
      igual(cn.textContent.split('\n').pop(), '/lis', '⌘Z no devuelve «/lis»');
      // nunca a mitad de línea ni en una URL; con tecla muerta («/sesi» + ´ + o)
      D.execCommand('insertLineBreak'); await naEscribe(cn, 'a/b https://x.com/y'); ok(!naMenu(), 'el «/» a mitad abre el menú');
      D.execCommand('insertLineBreak'); await naEscribe(cn, '/t');
      cn.dispatchEvent(new W.CompositionEvent('compositionstart', { bubbles: true })); D.execCommand('insertText', false, '´');
      ok(q('.pp-sm'), 'la tecla muerta cierra el menú');
      D.execCommand('delete'); D.execCommand('insertText', false, 'á'); cn.dispatchEvent(new W.CompositionEvent('compositionend', { bubbles: true, data: 'á' })); await espera(20);
      igual(naMenu(), 'tarea*', '«/tá» (tecla muerta) no filtra sin tildes');
      naTecla(cn, 'Escape'); await espera(20);
      // encima si no cabe debajo
      const lin = Array.from({ length: 30 }, (_, i) => 'línea ' + i).join('\n');
      const cn2 = ppCard().querySelector('[data-pp="cn"]'); if (!cn2.isContentEditable) { ppRaton(cn2, 'click', 2); ppRaton(cn2, 'dblclick', 2); await espera(40); }
      const c3 = ppCard().querySelector('[data-pp="cn"]'); c3.focus(); naFin(c3); await naEscribe(c3, '\n' + lin + '\n'); ppCard().scrollTop = 1e5; await espera(30); await naEscribe(c3, '/'); await espera(300);   // pasada su entrada (se mueve 3 px)
      const r2 = q('.pp-sm').getBoundingClientRect(), r3 = c3.getBoundingClientRect();
      ok(r2.top >= 7 && r2.bottom <= W.innerHeight - 7, 'el menú se sale de la ventana: ' + json([r2.top, r2.bottom, W.innerHeight, r3.top, r3.bottom]));
      naTecla(c3, 'Escape'); ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      // en «Detalles» no hay «Tarea»
      await ppClic('.pp-tabs [data-p="tareas"]').catch(() => {});
      const t = await M.personal.tarea({ txt: 'Con detalles', fecha: '2026-10-03' }); await M.personal.render();
      const cd = await naDetalles(t); await naEscribe(cd, '/');
      ok(!/tarea/.test(naMenu()) && /fecha/.test(naMenu()) && /casilla/.test(naMenu()), 'el menú de «Detalles»: ' + naMenu());
      ok(/subtarea/i.test(q('.pp-sm [data-k="casilla"]').textContent), 'en «Detalles», «Casilla» no dice que es una subtarea');
      await naEscribe(cd, 'cas'); naTecla(cd, 'Enter'); await espera(40);
      igual([cd.textContent, qa('.pp-card .pp-csub').length], ['', 1], '«/cas» en «Detalles» no crea una subtarea');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('NA5', 'Comandos «Fecha» y «Tarea»: «Fecha» abre el calendario de la Mesa; en una nota escribe la fecha como texto, en «Detalles» se la pone a la tarea (un paso de ⌘Z con el texto); «Tarea» abre en grande una tarea nueva con el cliente de la nota, que no se crea si se cierra sin título; ⌘Z justo después vuelve a la nota con «/…» (D-204)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura && M.controles, 6000, 'escritura.js');
      // Fecha en una nota: texto
      let cn = await naNota('Llamar el\n/fe'); naTecla(cn, 'Enter'); await espera(80);
      const a = M.controles.abierto(); ok(a && a.tipo === 'fecha' || (a && a.pop && a.pop.classList.contains('mx-cal')), 'no se abre el calendario de la Mesa: ' + json(a && a.tipo));
      const nat = a.de; nat.value = '2026-10-03'; nat.dispatchEvent(new W.Event('change', { bubbles: true })); M.controles.cerrar(); await espera(60);
      igual(cn.textContent, 'Llamar el\nsáb 3 oct', 'la fecha no se escribe como texto');
      // Tarea: se abre en grande con el cliente de la nota; ⌘Z justo después vuelve a la nota
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      const nota = await M.personal.tarea({ tipo: 'nota', txt: 'Ideas', cliente: CLIENTE }); await M.personal.render();
      await M.personal.set({ tcli: CLIENTE }); await M.personal.render();
      ppRaton(q(`.pp-tareas [data-nid="${nota.id}"]`), 'click', 1); await espera(40);
      cn = ppCard().querySelector('[data-pp="cn"]'); ppRaton(cn, 'click', 2); ppRaton(cn, 'dblclick', 2); await espera(40);
      cn = ppCard().querySelector('[data-pp="cn"]'); cn.focus(); naFin(cn); await naEscribe(cn, '\n/tarea'); naTecla(cn, 'Enter'); await espera(260);
      ok(ppCard() && ppCard().getAttribute('aria-label') === 'Tarea' && ppCard().classList.contains('ed') && D.activeElement.dataset.pp === 'ct', 'no se abre la tarea nueva escribiendo su título');
      ok(/Cliente de prueba/.test((ppCard().querySelector('.pp-ccli') || {}).textContent), 'la tarea nueva no lleva el cliente de la nota');
      const n0 = (await M.personal.tareas()).length;
      naTecla(D.activeElement, 'z', { metaKey: true }); await espera(260);
      ok(ppCard() && ppCard().getAttribute('aria-label') === 'Nota' && ppCard().querySelector('[data-pp="cn"]').textContent === 'Ideas\n/tarea', '⌘Z no vuelve a la nota con «/tarea»');
      igual((await M.personal.tareas()).length, n0, '⌘Z deja una tarea');
      cn = ppCard().querySelector('[data-pp="cn"]'); naFin(cn); naTecla(cn, 'Enter'); await espera(200);   // el menú ya no está: un salto
      await naEscribe(cn, '/tarea'); naTecla(cn, 'Enter'); await espera(260);
      ppTecla('Escape'); ppTecla('Escape'); await espera(260);
      igual((await M.personal.tareas()).length, n0, 'una tarea cerrada sin título se crea');
      // con título, se crea con el cliente
      ppRaton(q(`.pp-tareas [data-nid="${nota.id}"]`), 'click', 1); await espera(40);
      cn = ppCard().querySelector('[data-pp="cn"]'); ppRaton(cn, 'click', 2); ppRaton(cn, 'dblclick', 2); await espera(40);
      cn = ppCard().querySelector('[data-pp="cn"]'); cn.focus(); naFin(cn); await naEscribe(cn, '\n/tarea'); naTecla(cn, 'Enter'); await espera(260);
      const ct = ppCard().querySelector('[data-pp="ct"]'); ct.textContent = 'Desde la nota'; ct.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      await hasta(async () => (await M.personal.tareas()).some(k => k.txt === 'Desde la nota'), 3000, 'la tarea con título');
      const kn = (await M.personal.tareas()).find(k => k.txt === 'Desde la nota'); igual(kn.cliente, CLIENTE, 'la tarea no lleva el cliente');
      ppTecla('Escape'); ppTecla('Escape'); await espera(260);
      // Fecha en «Detalles»: la pone a la tarea; ⌘Z justo después la quita y devuelve «/…»
      await M.personal.set({ tcli: null }); await M.personal.render();
      const t = await M.personal.tarea({ txt: 'Fechar', fecha: '2026-10-02' }); await M.personal.render();
      const cd = await naDetalles(t); await naEscribe(cd, '/fe'); naTecla(cd, 'Enter'); await espera(80);
      const b = M.controles.abierto(); ok(b, 'en «Detalles» no se abre el calendario');
      b.de.value = '2026-10-09'; b.de.dispatchEvent(new W.Event('change', { bubbles: true })); M.controles.cerrar(); await espera(120);
      igual([(await M.personal.tareas()).find(k => k.id === t.id).fecha, cd.textContent], ['2026-10-09', ''], '«Fecha» en «Detalles» no pone la fecha o deja «/fe»');
      ok(naTecla(cd, 'z', { metaKey: true }), '⌘Z después de «Fecha» es el del navegador'); await espera(150);
      igual([(await M.personal.tareas()).find(k => k.id === t.id).fecha, cd.textContent], ['2026-10-02', '/fe'], '⌘Z no devuelve la fecha y «/fe»');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('NA6', 'Leyendo en grande: una casilla dibujada se marca y desmarca con un clic (un paso de ⌘Z) sin cerrar la tarjeta, también con Espacio; un enlace se abre en otra pestaña sin cerrarla (D-204, cambia D-182)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js'); await ppClic('.pp-tabs [data-p="tareas"]');
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Lista\n[] uno\n  [x] dos\nVer https://example.com/a' }); await M.personal.render();
      ppRaton(q(`.pp-tareas [data-nid="${n.id}"]`), 'click', 1); await espera(40);
      const rec = async () => (await M.personal.tareas()).find(k => k.id === n.id).txt;
      ppRaton(ppCard().querySelector('.pp-em.ca[data-ln="1"]'), 'click', 1); await espera(400);
      ok(ppCard() && !ppCard().classList.contains('ed'), 'el clic en la casilla cierra la tarjeta o la pone a escribir');
      igual(await rec(), 'Lista\n[x] uno\n  [x] dos\nVer https://example.com/a', 'la casilla no se marca');
      const c2 = ppCard().querySelector('.pp-em.ca[data-ln="2"]'); c2.focus(); naTecla(c2, ' '); await espera(80);
      igual(await rec(), 'Lista\n[x] uno\n  [] dos\nVer https://example.com/a', 'Espacio no desmarca');
      ok(D.activeElement && D.activeElement.matches('.pp-em.ca[data-ln="2"]'), 'el foco no vuelve a la casilla');
      ppTecla('Escape'); await espera(200);
      ppTecla('z', { metaKey: true }); await espera(80);
      igual(await rec(), 'Lista\n[x] uno\n  [x] dos\nVer https://example.com/a', '⌘Z no deshace la casilla');
      ppRaton(q(`.pp-tareas [data-nid="${n.id}"]`), 'click', 1); await espera(40);
      const a = ppCard().querySelector('a.pp-ea'); ok(a && a.target === '_blank' && /noopener/.test(a.rel), 'el enlace no se abre en otra pestaña');
      let fue = null; a.addEventListener('click', e => { fue = a.href; e.preventDefault(); }, { once: true });
      ppRaton(a, 'click', 1); await espera(400);
      ok(fue === 'https://example.com/a' && ppCard(), 'el clic en el enlace cierra la tarjeta');
      ppTecla('Escape'); await espera(200);
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('NA7', 'Ampliar: icono arriba a la derecha de la tarjeta de una tarea y de una nota; ampliada ocupa la página bajo la cabecera, a todo el ancho (en una tarea, «Detalles» a la izquierda y subtareas a la derecha); un clic dentro nunca la cierra; Esc la cierra del todo, escribiendo o no, y «Reducir» la devuelve a tarjeta (D-209); siempre se abre como tarjeta (D-205)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await ppClic('.pp-tabs [data-p="tareas"]');
      const t = await M.personal.tarea({ txt: 'Grande', fecha: '2026-10-03' }); await M.personal.render();
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(40);
      const b = ppCard().querySelector('[data-pp="ampliar"]'); ok(b && b.title === 'Ampliar' && b.querySelector('svg'), 'sin el icono de ampliar');
      ppRaton(b, 'click', 1); await espera(260);   // su transición de 0,2 s (D-231)
      const ov = q('.pp-ov:not(.sale)'), cab = q('.appbar').getBoundingClientRect(), r = ppCard().getBoundingClientRect();
      ok(ov.classList.contains('amplia') && ppCard().classList.contains('amplia') && Math.abs(r.top - cab.bottom) < 2 && r.width >= W.innerWidth - 20, 'ampliada no ocupa la página bajo la cabecera: ' + json([r.top, cab.bottom, r.width]));
      const cd = ppCard().querySelector('.pp-cd').getBoundingClientRect(), cs = ppCard().querySelector('.pp-cs').getBoundingClientRect();
      ok(cs.left > cd.right && Math.abs(cs.top - cd.top) < 40, '«Detalles» y subtareas no van lado a lado');
      ok(ppCard().querySelector('[data-pp="ampliar"]').title === 'Reducir', 'el icono no la devuelve');
      ppRaton(ppCard(), 'click', 1); await espera(400); ok(ppCard() && ppCard().classList.contains('amplia'), 'un clic dentro la cierra');
      ppRaton(ppCard().querySelector('.pp-cd'), 'click', 1); await espera(40); ok(ppCard() && ppCard().classList.contains('ed') && ppCard().classList.contains('amplia'), 'un clic en «Detalles» no la pone a escribir ampliada');
      ppTecla('Escape'); await espera(200); ok(!ppCard(), 'Esc escribiendo ampliada no la cierra del todo');
      // «Reducir» la devuelve a tarjeta; leyendo ampliada, Esc también la cierra
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(40); ppRaton(ppCard().querySelector('[data-pp="ampliar"]'), 'click', 1); await espera(40);
      ppRaton(ppCard().querySelector('[data-pp="ampliar"]'), 'click', 1); await espera(40); ok(ppCard() && !ppCard().classList.contains('amplia') && !q('.pp-ov:not(.sale)').classList.contains('amplia'), '«Reducir» no la devuelve a tarjeta');
      ppRaton(ppCard().querySelector('[data-pp="ampliar"]'), 'click', 1); await espera(40);
      ppTecla('Escape'); await espera(200); ok(!ppCard(), 'Esc leyendo ampliada no la cierra');
      // siempre se abre como tarjeta; una nota también se amplía
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(40); ppRaton(ppCard().querySelector('[data-pp="ampliar"]'), 'click', 1); await espera(40);
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(40); ok(!ppCard().classList.contains('amplia'), 'no se abre como tarjeta');
      ppTecla('Escape'); await espera(200);
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Nota grande' }); await M.personal.render();
      ppRaton(q(`.pp-tareas [data-nid="${n.id}"]`), 'click', 1); await espera(40);
      ppRaton(ppCard().querySelector('[data-pp="ampliar"]'), 'click', 1); await espera(260);   // su transición de 0,2 s (D-231)
      ok(ppCard().classList.contains('nota') && ppCard().classList.contains('amplia') && ppCard().getBoundingClientRect().width >= W.innerWidth - 20, 'la nota no se amplía a todo el ancho');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('NA8', 'Una línea escrita como bloque (un <div> por línea, como algunas formas de escribir o dictar) vuelve a ser texto con «\n» y el cursor sigue donde estaba; un salto escrito como párrafo sigue la lista; la capa se dibuja en su sitio aunque la tarjeta esté entrando (escala .97) (D-202)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota('Uno');
      cn.innerHTML = 'Uno<div>- dos</div><div><br></div><div>tres</div>'; naFin(cn);
      cn.dispatchEvent(new W.InputEvent('input', { bubbles: true, inputType: 'insertText', data: 's' })); await espera(40);
      igual([cn.textContent, cn.querySelectorAll('div').length], ['Uno\n- dos\n\ntres', 0], 'las líneas en bloque no vuelven a «\\n»');
      const s = W.getSelection(), r = s.getRangeAt(0), pre = D.createRange(); pre.setStart(cn, 0); pre.setEnd(r.startContainer, r.startOffset);
      igual(pre.toString().length, cn.textContent.length, 'el cursor no sigue al final');
      // un párrafo en una lista: sigue la lista con un «\n»
      cn.textContent = '- uno'; naFin(cn);
      const ev = new W.InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertParagraph' }); cn.dispatchEvent(ev); await espera(30);
      ok(ev.defaultPrevented, 'un párrafo no lo atiende la Mesa'); igual(cn.textContent, '- uno\n- ', 'un párrafo en una lista no la sigue');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      // la capa en su sitio con la tarjeta escalada (como al entrar)
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Cabecera\nOtra\nY otra\n- punto' }); await M.personal.render();
      ppRaton(q(`.pp-tareas [data-nid="${n.id}"]`), 'click', 1); await espera(40);
      const c0 = ppCard().querySelector('[data-pp="cn"]'); ppRaton(c0, 'click', 2); ppRaton(c0, 'dblclick', 2); await espera(40);
      const c1 = ppCard().querySelector('[data-pp="cn"]'); ppCard().style.transform = 'scale(.97)'; c1._esc.dibujar();
      ppCard().style.transform = ''; await espera(20);
      const m = ppCard().querySelector('.pp-ecm.vi').getBoundingClientRect(), rg = D.createRange(), tn = c1.firstChild, i = c1.textContent.indexOf('- punto'); rg.setStart(tn, i); rg.setEnd(tn, i + 1);
      const q2 = rg.getBoundingClientRect(); ok(Math.abs(m.top - q2.top) < 1 && Math.abs(m.left - q2.left) < 1, 'la viñeta se dibuja fuera de su sitio: ' + json([m.top, q2.top, m.left, q2.left]));
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('NA9', 'Arreglos de la revisión (A): un segundo ⌘Z tras el de la Mesa sigue hacia atrás y no rehace; ⌘Z tras «/casilla» en «Detalles» devuelve «/casilla»; Intro en «Nueva tarea» con el menú «/» sin coincidencias crea la tarea; un doble clic en «Ampliar» no pone a escribir; Esc con un menú de clic derecho abierto solo cierra el menú; una tarea nueva de «/tarea» marcada o fechada y cerrada sin título no se crea (D-203, D-204, D-205)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      // segundo ⌘Z
      const cn = await naNota('x\n- ');
      ok(naTecla(cn, 'z', { metaKey: true }), 'el primer ⌘Z no es de la Mesa'); await espera(30);
      ok(naTecla(cn, 'z', { metaKey: true }), 'el segundo ⌘Z no es de la Mesa'); await espera(30);
      igual(cn.textContent, 'x\n', 'el segundo ⌘Z rehace la viñeta en vez de quitarla');
      await naEscribe(cn, '/lis'); naTecla(cn, 'Enter'); await espera(30);
      naTecla(cn, 'z', { metaKey: true }); await espera(30); naTecla(cn, 'z', { metaKey: true }); await espera(30);
      igual(cn.textContent, 'x\n', 'el segundo ⌘Z tras un comando no quita «/lis»');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      // ⌘Z tras «/casilla» en «Detalles»
      await ppClic('.pp-tabs [data-p="tareas"]').catch(() => {});
      const t = await M.personal.tarea({ txt: 'Con casilla', fecha: '2026-10-03' }); await M.personal.render();
      const cd = await naDetalles(t); await naEscribe(cd, '/cas'); naTecla(cd, 'Enter'); await espera(60);
      igual(qa('.pp-card .pp-csub').length, 1, '«/cas» no crea la subtarea');
      naTecla(D.activeElement, 'z', { metaKey: true }); await espera(60);
      igual([cd.textContent, qa('.pp-card .pp-csub').length], ['/cas', 0], '⌘Z no devuelve «/cas»');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      // Intro en «Nueva tarea» con el menú sin coincidencias
      const i = q('[data-pp="nueva"]'); i.focus(); i.value = '/'; i.setSelectionRange(1, 1); i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); i.value = '/etc'; i.setSelectionRange(4, 4); i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(30);
      ppTecla('Enter', {}); i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await dqTrabajo(); await espera(150);   // al día a propósito (D-870): sin decir de quién es, pregunta
      ok((await M.personal.tareas()).some(k => k.txt === '/etc'), 'Intro con el menú vacío no crea la tarea');
      // doble clic en «Ampliar»
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(40);
      const b = ppCard().querySelector('[data-pp="ampliar"]'); ppRaton(b, 'click', 1); await espera(20);
      const cdx = ppCard().querySelector('.pp-cd'); ppRaton(cdx, 'click', 2); ppRaton(cdx, 'dblclick', 2); await espera(40);
      ok(ppCard() && ppCard().classList.contains('amplia') && !ppCard().classList.contains('ed'), 'el doble clic en «Ampliar» la pone a escribir');
      ppTecla('Escape'); ppTecla('Escape'); await espera(200);
      // Esc con el menú de clic derecho abierto
      q(`.pp-tk[data-tid="${t.id}"]`).dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 60 })); await espera(30);
      ok(q('.pp-menu'), 'sin menú'); naTecla(D.activeElement, 'Escape'); await espera(30);
      ok(!q('.pp-menu') && M.personal.abierta(), 'Esc con el menú abierto no solo lo cierra');
      // una tarea de «/tarea», marcada y fechada sin título, no se crea
      const n0 = (await M.personal.tareas()).length;
      const cn2 = await naNota('idea\n/tarea'); naTecla(cn2, 'Enter'); await espera(260);
      ppCard().querySelector('[data-pp="ck"]').click(); await espera(60);
      igual((await M.personal.tareas()).length, n0 + 1, 'marcar la tarea sin título la crea');
      ppTecla('Escape'); ppTecla('Escape'); await espera(260);
      igual((await M.personal.tareas()).length, n0 + 1, 'cerrada sin título se crea');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('SE9', 'Arreglos de la revisión (B): una foto soltada en la línea de una sesión no entra; «/fecha» en un texto de sesión escribe la fecha y no la cambia; Espacio en una casilla de un texto la marca; «Nuevo esporádico» del cliente de la hoja; el repaso sin cambios no redibuja la hoja; «Pasar a mensual» con un nombre que ya tiene un mensual se para, y después ⌘Z no borra ni devuelve el esporádico; Avisos ordena las sesiones por su hora de Madrid; una foto suelta solo se borra al arrancar pasado un día (D-206, D-207)', async () => {
    await tablero([pub(1)]); await sinTareas();
    let nuevo = null;
    try {
      relojEn('2026-10-01T09:00:00+02:00');
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Revisión', clase: 'foto', fecha: '2026-10-01', hora: '23:30' });
      await M.personal.set({ plg: { tareas: false, clientes: false, avisos: false }, vista: 'lista', avTareas: true }); await M.personal.render();
      // foto soltada en su línea
      const lin = q(`.pp-tk[data-tid="${r.id}"]`), dt = new W.DataTransfer(); dt.items.add(await foto('se9.jpg', 400, 300));
      const ev = new W.DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }); lin.dispatchEvent(ev); lin.dispatchEvent(new W.DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); await espera(400);
      ok(!lin.classList.contains('pp-drop') && !((await seRec(r.id)).fotos || []).length, 'una foto soltada en la línea de la sesión entra');
      // Avisos: hoy a las 23:30 va antes de «Mañana» (hora de Madrid)
      const t2 = await M.sesiones._test.crear({ txt: 'Mañana pronto', clase: 'foto', fecha: '2026-10-02', hora: '08:00' }); await M.personal.render();
      igual(ppLineas('hoy'), [r.id, t2.id], 'el orden de «Hoy y mañana»');
      // «/fecha» en un texto de la sesión
      await seAbrir(r.id); seDbl(seQ('[data-campo="ap:orden"]')); await espera(60);
      const tx = seQ('[data-campo="ap:orden"]'); await naEscribe(tx, '/fe'); naTecla(tx, 'Enter'); await espera(80);
      const a = M.controles.abierto(); ok(a, '«/fecha» no abre el calendario'); a.de.value = '2026-10-08'; a.de.dispatchEvent(new W.Event('change', { bubbles: true })); M.controles.cerrar(); await espera(100);
      igual([tx.textContent, (await seRec(r.id)).fecha], ['jue 8 oct', '2026-10-01'], '«/fecha» en la hoja cambia la fecha de la sesión');
      ppLeer(); await espera(500);
      // Espacio en una casilla de un texto
      await M.personal._p.cambiar(r.id, x => { seAp(x, 'fotos').texto = '[] Carta'; return x; }); M.personal._p.pintar(); await espera(80);
      const cas = seQ('[data-ap="fotos"] .pp-em.ca[data-ln]'); cas.focus(); naTecla(cas, ' '); await espera(100);
      igual(seAp(await seRec(r.id), 'fotos').texto, '[x] Carta', 'Espacio no marca la casilla');
      // el repaso sin cambios no redibuja
      const antes = seHoja(); await M.personal.render(); await espera(80); ok(seHoja() === antes, 'el repaso sin cambios redibuja la hoja');
      // «Nuevo esporádico» del cliente de la hoja
      seQ('[data-hj="cli-mas"]').dispatchEvent(new W.CustomEvent('mx-accion', { bubbles: true, detail: { accion: 'nuevo' } })); await espera(60);
      ok(q('.detail:not([hidden]) form.pp-espf'), '«Nuevo esporádico» de la hoja no pide el nombre');
      q('#pp-esp-n').value = 'Otro nombre'; q('.pp-espf').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await espera(250);
      const e1 = (await M.personal.tareas()).find(k => k.tipo === 'esporadico'); igual((await seRec(r.id)).clientes, [e1.id], 'la sesión no lleva el esporádico nuevo');
      M.personal._p.cerrarCard(true); await espera(60);
      // «Pasar a mensual» con un nombre de mensual: se para
      const P = M.personal._p, now = new Date(M._in.ahora()).toISOString();
      await P.hacer([{ id: 'esmismo', despues: { id: 'esmismo', tipo: 'esporadico', txt: M._in.CL.find(c => c.id === CLIENTE).name, creada: now, at: now } }]);
      P.abrirCard('esmismo'); await espera(60); q('[data-pp="ep-mas"]').click(); await espera(40); q('.pp-menu button[data-a="pasar"]').click(); await espera(40); q('[data-pp-pasar]').click(); await espera(300);
      ok((await M.personal.tareas()).find(k => k.id === 'esmismo') && !(await M.personal.tareas()).find(k => k.id === 'esmismo').pasado, 'pasa a un cliente que ya existía');
      // pasar uno y ⌘Z: no se borra ni vuelve sin pasar
      P.abrirCard(e1.id); await espera(60); q('[data-pp="ep-mas"]').click(); await espera(40); q('.pp-menu button[data-a="pasar"]').click(); await espera(40); q('[data-pp-pasar]').click();
      await hasta(() => M._in.CL.some(c => c.name === 'Otro nombre'), 4000, 'el cliente nuevo'); nuevo = M._in.CL.find(c => c.name === 'Otro nombre').id; await espera(200);
      for (let k = 0; k < 6; k++) { ppTecla('z', { metaKey: true }); await espera(80); }
      const er = (await M.personal.tareas()).find(k => k.id === e1.id); ok(er && er.pasado, '⌘Z borra o devuelve sin pasar el esporádico');
      // una foto suelta: marcada al arrancar, borrada solo pasado un día
      await M._in.idbPut('tfotos', 'tfsuelta', { id: 'tfsuelta', w: 1, h: 1, blob: new W.Blob(['x']), t: 1 });
      await M.sesiones._test.limpiar(); let f = await M._in.idbGet('tfotos', 'tfsuelta'); ok(f && f.suelta, 'una foto suelta se borra a la primera');
      await M._in.idbPut('tfotos', 'tfsuelta', { ...f, suelta: 1 }); await M.sesiones._test.limpiar(); ok(!(await M._in.idbGet('tfotos', 'tfsuelta')), 'una foto suelta de hace días no se borra');
    } finally { M._in.closeDetail(); paginaCerrada(); relojVuelve(); await sinTareas(); if (nuevo) await M.removeClient(nuevo).catch(() => {}); }
  });

  // =====================================================================================================
  // sesiones y clientes esporádicos (sesiones.js, D-206 a D-208)
  // =====================================================================================================
  const seHoja = () => q('.pp-ov:not(.sale) .pp-card.pp-hj');
  const seQ = sel => { const e = seHoja() && seHoja().querySelector(sel); ok(e, 'en la hoja no está ' + sel); return e; };
  const seRec = async id => (await M.personal.tareas()).find(k => k.id === id);
  const seAp = (r, id) => r.sesion.apartados.find(a => a.id === id);
  async function seListo() { await hasta(() => M.sesiones && M.personal && M.personal._p && M.personal._p.EXT.sesion, 8000, 'sesiones.js'); }
  async function seAbrir(id) { M.personal._p.abrirCard(id); await espera(80); ok(seHoja(), 'la hoja no se abre'); return seHoja(); }
  const seDbl = el => { ppRaton(el, 'click', 1); ppRaton(el, 'click', 2); ppRaton(el, 'dblclick', 2); };
  async function seLista() {                   // una lista de material inventada (la de Kevin no va a las pruebas)
    return M.material.cargar([{ nombre: 'Revisar baterías', familia: 'Antes de salir' }, { nombre: 'Luz de vídeo', familia: 'Antes de salir', tipo: 'video' },
      { nombre: 'Cuerpo', familia: 'Cámara' }, { nombre: 'Foco', familia: 'Luz' }, { nombre: 'Pie del foco', familia: 'Luz', colgadoDe: 'Foco' }, { nombre: 'Disparador', familia: 'Luz', tipo: 'foto' }, { nombre: 'Micro', familia: 'Sonido', tipo: 'video' }]);
  }

  prueba('SE1', '«/sesión» abre «Nueva sesión» (Q2): el nombre sigue al tipo hasta escribirlo, el ojo, Fecha y hora, Cliente con mensuales, esporádicos y «Nuevo esporádico»; «Crear sesión» crea la sesión con los apartados de su tipo (ojo tachado en Material, Notas…) y deja su nombre en la nota, un solo paso de ⌘Z; cerrado sin crear, «/…» se queda; en «Nueva tarea» salen «Sesión» y, desde D-587, «Reunión», y no queda nada (D-204, D-206)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo(); await hasta(() => M.escritura, 4000, 'escritura.js');
      const cn = await naNota('Llamar\n/sesi');
      igual(naMenu(), 'sesion*', '«/sesi» no deja Sesión');
      naTecla(cn, 'Enter'); await espera(80);
      const dlg = () => q('.detail:not([hidden]) .card.dlg');
      ok(dlg() && /Nueva sesión/.test(dlg().textContent), 'no se abre «Nueva sesión»');
      const nom = q('#pp-ns-nom'); igual(nom.value, 'Sesión de foto y vídeo', 'el nombre de serie');
      q('[data-ns="clase"][data-k="foto"]').click(); igual(nom.value, 'Sesión de foto', 'el nombre no sigue al tipo');
      nom.value = 'Sesión de otoño'; nom.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      q('[data-ns="clase"][data-k="video"]').click(); igual(nom.value, 'Sesión de otoño', 'el nombre escrito cambia con el tipo');
      const cli = q('[data-ns="cli-mas"]'); ok(cli.querySelector('option[data-accion="nuevo"]'), 'sin «Nuevo esporádico»');
      ok([...cli.options].some(o => o.value === CLIENTE), 'sin los clientes mensuales');
      // cerrado sin crear: «/sesi» se queda
      M._in.closeDetail(); await espera(80);
      ok(ppCard() && ppCard().classList.contains('ed') && ppCard().querySelector('[data-pp="cn"]').textContent === 'Llamar\n/sesi', '«/…» no se queda al cerrar sin crear');
      // ahora sí (el menú se vuelve a abrir con otro «/»): con un esporádico nuevo y el ojo tachado
      const cn2 = ppCard().querySelector('[data-pp="cn"]'); cn2.focus(); naFin(cn2); for (let k = 0; k < 5; k++) D.execCommand('delete');
      await naEscribe(cn2, '/sesión'); igual(naMenu(), 'sesion*', '«/sesión» no deja Sesión'); naTecla(cn2, 'Enter'); await espera(80);
      q('[data-ns="ojo"]').click(); q('[data-ns="clase"][data-k="video"]').click();
      const f = q('#pp-ns-fecha'); f.value = '2026-10-03'; f.dispatchEvent(new W.Event('change', { bubbles: true }));
      const h = q('#pp-ns-hora'); h.value = '10:30'; h.dispatchEvent(new W.Event('change', { bubbles: true }));
      q('[data-ns="cli-mas"]').dispatchEvent(new W.CustomEvent('mx-accion', { bubbles: true, detail: { accion: 'nuevo' } })); await espera(60);
      ok(dlg() && /Nuevo esporádico/.test(dlg().textContent), '«Nuevo esporádico» no pide el nombre');
      q('#pp-esp-n').value = 'Esporádico nuevo'; q('.pp-espf').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await espera(200);
      ok(dlg() && /Nueva sesión/.test(dlg().textContent), 'no vuelve a «Nueva sesión»');
      const esp = (await M.personal.tareas()).find(k => k.tipo === 'esporadico');
      igual([qa('[data-ns="cli-x"]').map(b => b.dataset.c).join(), q('[data-ns="ojo"]').getAttribute('aria-pressed'), q('[data-ns="clase"].on').dataset.k, q('#pp-ns-fecha').value], [esp.id, 'false', 'video', '2026-10-03'], 'lo elegido se pierde al volver');
      q('form.pp-ns').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await espera(300);
      ok(seHoja(), 'después no se abre la hoja');
      const ses = (await M.personal.tareas()).find(k => k.tipo === 'sesion');
      igual([ses.txt, ses.fecha, ses.hora, (ses.clientes || []).join(), ses.sesion.clase, ses.sesion.visible, ses.sesion.plantilla], ['Sesión de vídeo', '2026-10-03', '10:30', esp.id, 'video', false, 2], 'la sesión creada: ' + json(ses));   // al día a propósito: la plantilla v2 desde D-383
      igual(ses.sesion.apartados.map(a => a.id + (a.visible ? '' : '·')), ['orden', 'planos', 'fotos', 'mood', 'material·'], 'los apartados de Vídeo');
      igual(seAp(ses, 'planos').pestanas.map(p => p.nombre), ['Planos', 'Vídeos'], 'las pestañas de serie');
      const nota = (await M.personal.tareas()).find(k => k.tipo === 'nota');
      igual(nota.txt, 'Llamar\nSesión de vídeo', '«/sesión» no queda como el nombre de la sesión');
      // un paso de ⌘Z: la sesión y el texto
      M.personal._p.cerrarCard(true); await espera(60);
      ppTecla('z', { metaKey: true }); await espera(150);
      ok(!(await M.personal.tareas()).some(k => k.tipo === 'sesion') && (await M.personal.tareas()).find(k => k.tipo === 'nota').txt !== 'Llamar\nSesión de vídeo', '⌘Z no deshace la sesión y el texto en un paso');
      // «Nueva tarea»: solo «Sesión»; no queda nada
      await ppClic('.pp-tabs [data-p="tareas"]').catch(() => {});
      const i = q('[data-pp="nueva"]'); i.focus(); i.value = '/'; i.setSelectionRange(1, 1); i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(40);
      igual(naMenu(), 'sesion*,reunion', 'en «Nueva tarea» no salen «Sesión» y «Reunión»');   // al día a propósito: «Reunión» también (D-587)
      i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await espera(80);
      ok(dlg() && /Nueva sesión/.test(dlg().textContent), 'Intro en «Nueva tarea» no usa «Sesión»');
      ['foto', 'fotovideo', 'libre'].forEach(() => {});
      q('[data-ns="clase"][data-k="libre"]').click(); q('form.pp-ns').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await espera(300);
      igual(q('[data-pp="nueva"]') ? q('[data-pp="nueva"]').value : '', '', 'en «Nueva tarea» queda algo');
      const lib = (await M.personal.tareas()).find(k => k.tipo === 'sesion');
      igual([lib.txt, lib.sesion.apartados.map(a => a.id + (a.visible ? '' : '·'))], ['Sesión libre', ['notas·']], 'la sesión Libre');
      M.personal._p.cerrarCard(true); await espera(60);
      // cada tipo con su plantilla
      for (const [c, l] of [['foto', 'orden,fotos,mood,material·'], ['fotovideo', 'orden,planos,fotos,mood,material·']]) { const r = await M.sesiones._test.crear({ clase: c }); igual(r.sesion.apartados.map(a => a.id + (a.visible ? '' : '·')).join(), l, 'la plantilla de ' + c); }
    } finally { M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('SE2', 'La hoja (P2): se abre sobre la página; un clic dentro nunca la cierra y uno fuera sí; un clic en un texto lo escribe (con marcas), Esc la cierra también escribiendo y lo escrito se guarda (D-209); el ojo de la sesión y el de cada apartado; «Ver como el cliente» oculta lo tachado y las casillas; pestañas: «+», doble clic renombra, «Borrar pestaña»; «+ Plano»; cambiar el tipo añade los apartados que faltan y no quita ninguno (D-206)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Hoja', clase: 'foto', fecha: '2026-10-03', hora: '10:00', cliente: CLIENTE });
      const hj = await seAbrir(r.id);
      ppRaton(hj.querySelector('.pp-hj-col'), 'click', 1); await espera(400); ok(seHoja(), 'un clic dentro la cierra');
      // doble clic en un texto: se escribe, con marcas; Esc vuelve a leer y guarda
      seDbl(seQ('[data-campo="ap:orden"]')); await espera(60);
      const tx = seQ('[data-campo="ap:orden"]'); ok(tx.isContentEditable && D.activeElement === tx, 'el doble clic no escribe el texto');
      await naEscribe(tx, '1. Barra\nTerraza'); igual(tx.textContent, '1. Barra\n2. Terraza', 'el texto de una sesión no sigue la lista');
      ppLeer(); await espera(80);
      ok(seHoja() && !seHoja().querySelector('[contenteditable]'), 'no vuelve a leer');
      await hasta(async () => seAp(await seRec(r.id), 'orden').texto === '1. Barra\n2. Terraza', 3000, 'que se guarde el texto');
      // el ojo: de la sesión y de un apartado (un paso cada uno)
      seQ('[data-hj="ojo"]').click(); await espera(80);
      seQ('[data-ap="mood"] [data-hj="ojo-ap"]').click(); await espera(80);
      let k = await seRec(r.id); igual([k.sesion.visible, seAp(k, 'mood').visible], [false, false], 'el ojo no se guarda');
      ppTecla('z', { metaKey: true }); await espera(120); ppTecla('z', { metaKey: true }); await espera(120);
      k = await seRec(r.id); igual([k.sesion.visible, seAp(k, 'mood').visible], [true, true], '⌘Z no devuelve el ojo');
      // «Ver como el cliente»: sin lo tachado (Material) ni las casillas
      await M.personal._p.cambiar(r.id, x => { seAp(x, 'fotos').texto = '[] Carta\n[x] Fachada'; return x; }); M.personal._p.pintar(); await espera(80);
      seQ('[data-hj="vista"]').click(); await espera(80);
      ok(!seHoja().querySelector('[data-ap="material"]') && seQ('[data-ap="orden"]'), 'en vista del cliente sale lo tachado');
      ok(!seHoja().querySelector('.pp-em.ca') && seHoja().querySelectorAll('[data-ap="fotos"] .pp-em.vi').length === 2 && !seHoja().querySelector('.pp-ck[data-hj], [data-hj="ojo"]'), 'en vista del cliente salen casillas u ojos');
      seQ('[data-hj="vista"]').click(); await espera(80);
      // pestañas: «+» crea una y la renombra escribiendo; doble clic renombra; «Borrar pestaña»
      seQ('[data-hj="clase"]').value = 'fotovideo'; seQ('[data-hj="clase"]').dispatchEvent(new W.Event('change', { bubbles: true })); await espera(120);
      k = await seRec(r.id); igual(k.sesion.apartados.map(a => a.id), ['orden', 'fotos', 'mood', 'material', 'planos'], 'cambiar el tipo no añade lo que falta o quita algo');
      seQ('[data-ap="planos"] [data-hj="tab-mas"]').click(); await espera(150);
      const tn = seQ('.pp-pl-tn[contenteditable]'); ok(tn && D.activeElement === tn, 'la pestaña nueva no se escribe');
      tn.textContent = 'Recursos'; tn.dispatchEvent(new W.InputEvent('input', { bubbles: true })); naTecla(tn, 'Enter'); await espera(150);
      k = await seRec(r.id); igual(seAp(k, 'planos').pestanas.map(p => p.nombre), ['Planos', 'Vídeos', 'Recursos'], 'la pestaña no se nombra');
      seQ('[data-ap="planos"] [data-hj="it-nuevo"]').click(); await espera(150);
      const ti = seQ('.pp-pl-ti[contenteditable]'); ok(ti, '«+ Recursos» no escribe el título');
      ti.textContent = 'Toma de recurso'; ti.dispatchEvent(new W.InputEvent('input', { bubbles: true })); naTecla(ti, 'Enter'); await espera(150);
      const tab = [...seHoja().querySelectorAll('.pp-pl-tab')].find(b => /Recursos/.test(b.textContent));
      tab.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 })); await espera(40);
      const mb = q('.pp-menu [data-a="borrar"]'); ok(mb && /Borrar pestaña/.test(mb.textContent), 'sin «Borrar pestaña»'); mb.click(); await espera(120);
      k = await seRec(r.id); igual(seAp(k, 'planos').pestanas.map(p => p.nombre), ['Planos', 'Vídeos'], '«Borrar pestaña» no la borra');
      // un clic fuera la cierra
      ppRaton(q('.pp-ov:not(.sale)'), 'click', 1, { clientX: 3, clientY: 3 }); await espera(220);
      ok(!seHoja(), 'un clic fuera no la cierra');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('SE3', 'Fotos de una sesión: soltadas del ordenador sobre un grupo se guardan aparte (almacén «tfotos») y se ponen ahí; en otro sitio de la hoja, solo en la tira; de la tira se arrastran a un plano; «Quitar de aquí» la deja en la sesión, «Borrar la foto» la quita de todos los sitios; mood board «una línea» y «todas» (columnas de 157 px desde D-211); el registro guarda solo la lista (D-206)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Fotos', clase: 'fotovideo' });
      await M.personal._p.cambiar(r.id, x => { seAp(x, 'mood').grupos = [{ id: 'g1', nombre: 'Comida', modo: 'todas', fotos: [] }]; seAp(x, 'planos').pestanas[0].items = [{ id: 'i1', titulo: 'Plano', texto: '', fotos: [], enlaces: [] }]; return x; });
      await seAbrir(r.id);
      const soltar = async (el, fs) => { const dt = new W.DataTransfer(); fs.forEach(f => dt.items.add(f)); el.dispatchEvent(new W.DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt })); el.dispatchEvent(new W.DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); };
      await soltar(seQ('[data-g="g1"]'), [await foto('se3a.jpg', 1600, 1067), await foto('se3b.jpg', 1067, 1600), await foto('se3c.jpg', 1600, 1067)]);
      await hasta(async () => ((await seRec(r.id)).fotos || []).length === 3, 6000, 'que se guarden las fotos');
      let k = await seRec(r.id);
      ok(k.fotos.every(f => f.id && f.w && f.h && !f.blob && !f.mini), 'el registro guarda las fotos dentro: ' + json(k.fotos));
      const tf = await M._in.idbAll('tfotos'); ok(k.fotos.every(f => tf.some(t => t.id === f.id && t.blob && t.mini)), 'las fotos no están en su almacén');
      igual(seAp(k, 'mood').grupos[0].fotos.length, 3, 'las fotos no se ponen en el grupo');
      await espera(120);
      const box = seQ('[data-g="g1"] .pp-mo-f.todas'), fos = [...box.querySelectorAll('.pp-fo')];   // columns of 157 px since D-211 (before, justified rows)
      ok(fos.length === 3 && fos.every(x => Math.round(x.getBoundingClientRect().width) === 157), 'las fotos de «todas» no van en columnas de 157 px: ' + json(fos.map(x => x.getBoundingClientRect().width)));
      // «una línea»: todas en fila, a la misma altura
      seQ('[data-g="g1"] [data-hj="modo"][data-m="linea"]').click(); await espera(120);
      const l = [...seHoja().querySelectorAll('[data-g="g1"] .pp-mo-f.linea .pp-fo')]; ok(l.length === 3 && l.every(x => Math.abs(x.offsetTop - l[0].offsetTop) < 1), '«una línea» no las pone en fila');
      // otro sitio de la hoja: solo a la tira
      await soltar(seQ('[data-ap="orden"]'), [await foto('se3d.jpg', 800, 800)]);
      await hasta(async () => ((await seRec(r.id)).fotos || []).length === 4, 6000, 'la cuarta foto');
      ok(seQ('.pp-hj-tira') && seHoja().querySelectorAll('.pp-hj-tira .pp-fo').length === 4, 'la tira no se abre con las fotos');
      k = await seRec(r.id); igual(seAp(k, 'mood').grupos[0].fotos.length, 3, 'la foto soltada fuera se pone en un grupo');
      // de la tira a un plano
      const id4 = k.fotos[3].id, dt = new W.DataTransfer(); dt.setData('application/x-pp-foto', id4);
      const ref = seQ('[data-it="i1"] .pp-pl-ref');
      ref.dispatchEvent(new W.DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt })); ref.dispatchEvent(new W.DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); await espera(150);
      k = await seRec(r.id); igual(seAp(k, 'planos').pestanas[0].items[0].fotos, [id4], 'la foto no pasa de la tira al plano');
      // «Quitar de aquí» la deja en la sesión
      const fo = seQ(`[data-it="i1"] .pp-fo[data-f="${id4}"]`);
      fo.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 60 })); await espera(40);
      igual(qa('.pp-menu button').map(b => b.textContent), ['Quitar de aquí'], 'el menú de una foto colocada'); q('.pp-menu button').click(); await espera(150);
      k = await seRec(r.id); ok(!seAp(k, 'planos').pestanas[0].items[0].fotos.length && k.fotos.length === 4, '«Quitar de aquí» no la deja en la sesión');
      // «Borrar la foto» la quita de todos los sitios
      const id1 = k.fotos[0].id, t1 = seQ(`.pp-hj-tira .pp-fo[data-f="${id1}"]`);
      t1.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 60 })); await espera(40);
      igual(qa('.pp-menu button').map(b => b.textContent), ['Borrar la foto'], 'el menú de una foto de la tira'); q('.pp-menu button').click(); await espera(150);
      k = await seRec(r.id); ok(k.fotos.length === 3 && !seAp(k, 'mood').grupos[0].fotos.includes(id1), '«Borrar la foto» no la quita de todo');
      // «Quitar las fotos» (clic derecho de la sesión en la lista)
      M.personal._p.cerrarCard(true); await espera(60); await ppClic('.pp-tabs [data-p="tareas"]').catch(() => {}); await M.personal.render();
      const lin = q(`.pp-tk[data-tid="${r.id}"]`); ok(lin && lin.querySelector('.pp-tses'), 'la sesión no sale en la lista con su icono');
      lin.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 60 })); await espera(40);
      igual(qa('.pp-menu button').map(b => b.textContent), ['Quitar las fotos', 'Duplicar sesión', 'Eliminar sesión'], 'el menú de una sesión');   // «Eliminar» desde D-385   // «Duplicar sesión» desde D-221
      q('.pp-menu [data-a="sinfotos"]').click(); await espera(120);
      k = await seRec(r.id); ok(!(k.fotos || []).length && !seAp(k, 'mood').grupos[0].fotos.length, '«Quitar las fotos» no las quita de todo');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('SE4', 'Material (Ma2 + Ma3): «Antes de salir» arriba y el resto por familias, lo colgado detrás de su padre; en una sesión de foto solo lo de foto; cada ficha se marca con un clic (un paso de ⌘Z); la sesión guarda su copia: «Editar la lista» cambia la plantilla y no toca las sesiones hechas; MESA.material.cargar / ver (D-208)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const c = await seLista(); igual(c && c.n, 7, 'MESA.material.cargar no carga la lista');
      igual((await M.material.ver()).map(x => x.nombre + '·' + x.tipo + (x.padre ? '·hijo' : '')), ['Revisar baterías·ambas', 'Luz de vídeo·video', 'Cuerpo·ambas', 'Foco·ambas', 'Pie del foco·ambas·hijo', 'Disparador·foto', 'Micro·video'], 'MESA.material.ver');
      const r = await M.sesiones._test.crear({ txt: 'Material', clase: 'foto' });
      igual(seAp(r, 'material').material.lista.length, 7, 'la sesión no guarda su copia de la lista');
      await seAbrir(r.id);
      const fams = qa('.pp-hj [data-ap="material"] .pp-ma-ft b').map(b => b.textContent), fichas = qa('.pp-hj [data-ap="material"] .pp-ma-c').map(b => b.textContent);
      igual(fams, ['Antes de salir', 'Cámara', 'Luz'], 'las familias (sin Sonido en una de foto)');
      igual(fichas, ['Revisar baterías', 'Cuerpo', 'Foco', 'Pie del foco', 'Disparador'], 'lo de foto, lo colgado tras su padre');
      seQ('.pp-ma-c').click(); await espera(120);
      let k = await seRec(r.id); igual(seAp(k, 'material').material.hechos.length, 1, 'la ficha no se marca');
      ok(seQ('.pp-ma-c').classList.contains('on') && /1\/5/.test(seQ('.pp-ma-bar').textContent), 'la ficha no se ve marcada o la barra no cuenta');
      ppTecla('z', { metaKey: true }); await espera(120); k = await seRec(r.id); igual(seAp(k, 'material').material.hechos.length, 0, '⌘Z no desmarca');
      // «Editar la lista»: el «⋯» de la hoja
      seQ('[data-hj="mas"]').click(); await espera(40);
      igual(qa('.pp-menu button').map(b => b.textContent), ['Editar plantillas', 'Duplicar sesión', 'Eliminar sesión'], 'el «⋯» de la hoja (sin fotos)');   // «Eliminar» desde D-385   // «Editar plantillas» desde D-220; «Duplicar sesión» desde D-221
      q('.pp-menu [data-a="material"]').click(); await espera(80);
      ok(q('.detail:not([hidden]) form.pp-ml') && qa('.pp-ml-f').length === 7, '«Editar la lista» no abre la lista');
      q('[data-ml="mas"]').click(); await espera(30); const fs = qa('.pp-ml-f'), u = fs[fs.length - 1]; u.querySelector('.pp-ml-n').value = 'Rebotador'; u.querySelector('.pp-ml-fa').value = 'Luz';
      q('form.pp-ml').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await espera(150);
      igual((await M.material.ver()).length, 8, 'la lista no se guarda');
      k = await seRec(r.id); igual(seAp(k, 'material').material.lista.length, 7, 'editar la lista cambia una sesión hecha');
      const r2 = await M.sesiones._test.crear({ txt: 'Nueva', clase: 'video' }); igual(seAp(r2, 'material').material.lista.length, 8, 'una sesión nueva no toma la lista nueva');
    } finally { M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('SE5', 'El reparto de la hoja se recuerda para todas las sesiones: un apartado a la otra columna, «Subir» y «Bajar» desde su «⋯» (también con el teclado); el separador con las flechas y su doble clic vuelve al de serie (D-206)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const a = await M.sesiones._test.crear({ txt: 'Una', clase: 'fotovideo' }), b = await M.sesiones._test.crear({ txt: 'Otra', clase: 'fotovideo' });
      await seAbrir(a.id);
      const col = c => qa(`.pp-hj [data-col="${c}"] > .pp-hj-ap`).map(x => x.dataset.ap);
      igual([col('izq'), col('der')], [['orden', 'planos', 'fotos'], ['mood', 'material']], 'el reparto de serie');
      const menuDe = id => { seQ(`[data-ap="${id}"] [data-hj="ap-mas"]`).click(); return qa('.pp-menu button').map(x => x.textContent + (x.disabled ? '·' : '')); };
      igual(menuDe('mood'), ['Mover a la otra columna', 'Subir·', 'Bajar', 'Quitar apartado'], 'el «⋯» de un apartado');
      q('.pp-menu [data-a="otra"]').click(); await espera(80);
      menuDe('orden'); q('.pp-menu [data-a="bajar"]').click(); await espera(80);
      igual([col('izq'), col('der')], [['planos', 'orden', 'fotos', 'mood'], ['material']], 'mover y bajar');
      const sep = seQ('.pp-hj-sep'); sep.focus(); naTecla(sep, 'ArrowRight'); await espera(60);
      const s1 = M.sesiones._test.reparto().sep; ok(Math.abs(s1 - (1.2 / 2.2 + 0.02)) < 0.001, 'la flecha no mueve el separador: ' + s1);
      M.personal._p.cerrarCard(true); await espera(60); await seAbrir(b.id);
      igual([col('izq'), col('der')], [['planos', 'orden', 'fotos', 'mood'], ['material']], 'otra sesión no toma el reparto');
      seDbl(seQ('.pp-hj-sep')); await espera(80);
      ok(Math.abs(M.sesiones._test.reparto().sep - 1.2 / 2.2) < 0.001, 'el doble clic no devuelve el separador');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('SE6', 'Dónde sale una sesión: en Lista, Semana y Mes como una tarea, con su icono y su hora; con «Tareas» en Avisos, en «Hoy y mañana» el día antes y el mismo día (una tarea solo el mismo día) y, desde el día siguiente sin hacer, en «Se ha pasado» con su casilla y «Reprogramar» (calendario de la Mesa, un paso de ⌘Z); cuenta en las cifras; el bloque de un cliente sigue contando solo tareas (D-206)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      relojEn('2026-10-01T09:00:00+02:00');
      await paginaAbierta(); await seListo();
      const hoy = await M.sesiones._test.crear({ txt: 'Hoy', clase: 'foto', fecha: '2026-10-01', hora: '17:00', cliente: CLIENTE });
      const man = await M.sesiones._test.crear({ txt: 'Mañana', clase: 'foto', fecha: '2026-10-02', hora: '10:30' });
      const pas = await M.sesiones._test.crear({ txt: 'Pasada', clase: 'video', fecha: '2026-09-29', hora: '12:00' });
      const tm = await M.personal.tarea({ txt: 'Tarea mañana', fecha: '2026-10-02' });
      await M.personal.set({ avTareas: true, plg: { tareas: false, clientes: false, avisos: false }, vista: 'lista' }); await M.personal.render();
      igual(ppLineas('hoy'), [hoy.id, man.id], '«Hoy y mañana» (una tarea de mañana no entra)');
      ok(/17:00/.test(q(`.pp-av[data-tid="${hoy.id}"] .pp-cu`).textContent) && q(`.pp-av[data-tid="${hoy.id}"] .pp-nm .pp-tses svg`), 'sin la hora o el icono en «Hoy y mañana»');   // al día a propósito: el icono, delante del nombre, como en Tareas (D-371)
      igual(ppLineas('pasado'), [pas.id], '«Se ha pasado»');
      const rp = q(`.pp-av[data-tid="${pas.id}"] [data-pp="reprog"]`); ok(rp && q(`.pp-av[data-tid="${pas.id}"] .pp-ck`), 'sin casilla o «Reprogramar»');
      igual([ppCifras().pasado, ppCifras().hoy, ppCifras().man], [1, 1, 1], 'las cifras no cuentan las sesiones');   // «Hoy» y «Mañana» aparte desde D-212
      { const tj = q(`.pp-bw.tj[data-c="${CLIENTE}"]`); ok(tj && !/tarea|sesi[oó]n/i.test(tj.textContent), 'la tarjeta del cliente cuenta sus tareas o sesiones: ' + (tj && tj.textContent)); }   // al día a propósito: sin recuentos (D-768)
      // Reprogramar: el calendario de la Mesa; un paso de ⌘Z
      rp.click(); await espera(80); const a = M.controles.abierto(); ok(a, 'Reprogramar no abre el calendario');
      a.de.value = '2026-10-05'; a.de.dispatchEvent(new W.Event('change', { bubbles: true })); M.controles.cerrar(); await espera(150);
      igual((await seRec(pas.id)).fecha, '2026-10-05', 'Reprogramar no cambia la fecha');
      ok(!ppLineas('pasado').includes(pas.id), 'reprogramada sigue en «Se ha pasado»');
      ppTecla('z', { metaKey: true }); await espera(150); igual((await seRec(pas.id)).fecha, '2026-09-29', '⌘Z no devuelve la fecha');
      // la casilla la marca hecha y sale de «Se ha pasado»
      q(`.pp-av[data-tid="${pas.id}"] .pp-ck`).click(); await espera(150); ok((await seRec(pas.id)).hecha, 'la casilla no la marca');
      // Lista, Semana y Mes
      await M.personal.set({ plg: { tareas: false, clientes: true, avisos: false }, vista: 'lista' }); await M.personal.render();
      ok(q(`.pp-tk[data-tid="${hoy.id}"] .pp-tses`) && q(`.pp-tk[data-tid="${hoy.id}"] .pp-tf`).textContent.trim() === '17:00', 'Lista: sin icono u hora (D-371: en Hoy, la hora sola)');
      await M.personal.set({ vista: 'semana', tsem: 0 }); await M.personal.render();
      ok(q(`.pp-fi[data-tid="${man.id}"] .pp-tses`) && /10:30/.test(q(`.pp-fi[data-tid="${man.id}"]`).textContent), 'Semana: sin icono u hora');
      await M.personal.set({ vista: 'mes', tmes: 0 }); await M.personal.render();
      ok(q(`.pp-mt.ses[data-tid="${man.id}"] svg`) && /10:30/.test(q(`.pp-mt[data-tid="${man.id}"]`).textContent), 'Mes: sin icono u hora');
      ok(getComputedStyle(q(`.pp-mt[data-tid="${man.id}"]`)).fontVariantNumeric !== 'tabular-nums', 'la hora con cifras tabulares');
      ppRaton(q(`.pp-mt[data-tid="${man.id}"]`), 'click', 1); await espera(80); ok(seHoja(), 'un clic en la sesión no abre su hoja');
      M.personal._p.cerrarCard(true);
      void tm;
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('SE7', 'Clientes esporádicos (E2): «Mensuales · Esporádicos» en «Clientes»; su bloque y su ficha (sesiones, tareas, «+ Sesión», «+ Tarea»); «Borrar esporádico» apagado mientras tiene algo; «Pasar a mensual» crea el cliente sin meses, le pasa sesiones, tareas y notas y se queda en la página; el registro se marca y se oculta, y un archivo antiguo no lo devuelve (D-207)', async () => {
    await tablero([pub(1)]); await sinTareas();
    let nuevo = null;
    try {
      await paginaAbierta(); await seListo();
      const P = M.personal._p, now = new Date(M._in.ahora()).toISOString();
      const e = { id: 'esprueba1', tipo: 'esporadico', txt: 'Esporádico de prueba', creada: now, at: now }, e2 = { id: 'esprueba2', tipo: 'esporadico', txt: 'Otro de prueba', creada: now, at: now };
      await P.hacer([{ id: e.id, despues: e }, { id: e2.id, despues: e2 }]);
      const s = await M.sesiones._test.crear({ txt: 'Suya', clase: 'foto', fecha: '2026-10-08', hora: '09:00', cliente: e.id });
      const t = await M.personal.tarea({ txt: 'Presupuesto', cliente: e.id }), n = await M.personal.tarea({ tipo: 'nota', txt: 'Una nota', cliente: e.id });
      ok(t && t.cliente === e.id && n.cliente === e.id, 'una tarea o nota no acepta un esporádico');
      // archivo de antes de pasarlo
      const viejo = await M.exportAll({ returnBlob: true });
      await M.personal.set({ plg: { tareas: true, clientes: false, avisos: false } }); await M.personal.render();
      { const l = qa('.pp-bw.tj[data-c]').map(b => b.dataset.c); ok(l.includes(CLIENTE) && !l.includes(e.id), 'el esporádico sale entre los mensuales: ' + json(l)); }   // al día a propósito: la tarjeta (D-768)
      q('[data-pp="cvista"][data-v="esporadicos"]').click(); await espera(60);
      const bl = q(`[data-pp="esp"][data-id="${e.id}"]`); ok(bl && bl.textContent.includes(e.txt) && /Sesión · jue 8 oct, 09:00/.test(bl.textContent.replace(/\u00a0/g, ' ')) && bl.closest('.tje-g').dataset.g === 'cita', 'el bloque del esporádico: ' + (bl && bl.textContent));   // al día a propósito: su tarjeta, sin cuentas y en su grupo (D-786)
      ok(!M._in.CL.some(c => c.id === e.id) && !qa('.tabs [data-act="client"]').some(x => x.dataset.id === e.id), 'el esporádico entra en los clientes de la Mesa');
      // borrar: apagado con algo; encendido sin nada; ⌘Z lo devuelve
      bl.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 60 })); await espera(40);
      ok(q('.pp-menu [data-a="borrar"]').disabled, '«Borrar esporádico» encendido con sesiones'); P.cerrarMenu();
      q(`[data-pp="esp"][data-id="${e2.id}"]`).dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 60 })); await espera(40);
      ok(!q('.pp-menu [data-a="borrar"]').disabled, '«Borrar esporádico» apagado sin nada'); q('.pp-menu [data-a="borrar"]').click(); await espera(120);
      ok(!(await M.personal.tareas()).some(k => k.id === e2.id), 'no se borra'); ppTecla('z', { metaKey: true }); await espera(120);
      ok((await M.personal.tareas()).some(k => k.id === e2.id), '⌘Z no lo devuelve');
      // la ficha
      q(`[data-pp="esp"][data-id="${e.id}"]`).click(); await espera(80);   // its page since the 4.60 (D-377, a propósito: era su ficha)
      const fi = q('.pp .pp-ep'); ok(fi && /Esporádico desde/.test(fi.textContent) && fi.querySelector('.pp-pt') && /Suya/.test(fi.textContent) && /Presupuesto/.test(fi.textContent), 'su página no tiene sus notas, sesiones y tareas');
      // pasar a mensual (en su «⋯», D-377)
      q('[data-pp="ep-mas"]').click(); await espera(40); q('.pp-menu button[data-a="pasar"]').click(); await espera(40);
      q('[data-pp-pasar]').click();
      await hasta(() => M._in.CL.some(c => c.name === 'Esporádico de prueba'), 4000, 'el cliente nuevo');
      nuevo = M._in.CL.find(c => c.name === 'Esporádico de prueba').id;
      await espera(200);
      ok(M.personal.abierta(), 'la página se cierra');
      ok(!(await M.boards()).some(b => b.client === nuevo), 'el cliente nuevo tiene meses');
      const L = await M.personal.tareas();
      igual([L.find(k => k.id === s.id).clientes.join(), L.find(k => k.id === t.id).cliente, L.find(k => k.id === n.id).cliente], [nuevo, nuevo, nuevo], 'sus sesiones, tareas y notas no pasan');
      const er = L.find(k => k.id === e.id); ok(er && er.pasado && er.pasado.cliente === nuevo, 'el registro no queda marcado');
      ok(!q(`[data-pp="esp"][data-id="${e.id}"]`), 'el esporádico pasado sigue entre los esporádicos');
      // un archivo antiguo no lo devuelve
      const x = await M.importData(viejo, { confirm: false }); ok(!x || !x.error, 'importar falla: ' + json(x));
      const L2 = await M.personal.tareas();
      ok(L2.find(k => k.id === e.id).pasado && L2.find(k => k.id === s.id).clientes.join() === nuevo, 'un archivo antiguo devuelve el esporádico');
    } finally { paginaCerrada(); await sinTareas(); if (nuevo) await M.removeClient(nuevo).catch(() => {}); }
  });

  prueba('SE8', '«⇅ Exportar» → «Importar» v16 lleva sesiones (con sus fotos), esporádicos y la lista de material; la 4.21 (IndexedDB 17) no abre la base de datos; un apartado que esta versión no conoce se enseña como texto (D-060, D-206)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo(); await seLista();
      const r = await M.sesiones._test.crear({ txt: 'Viaja', clase: 'foto' });
      await seAbrir(r.id);
      const dt = new W.DataTransfer(); dt.items.add(await foto('se8.jpg', 1200, 900)); seQ('[data-ap="orden"]').dispatchEvent(new W.DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      await hasta(async () => ((await seRec(r.id)).fotos || []).length === 1, 5000, 'la foto');
      await M.personal._p.cambiar(r.id, x => { x.sesion.apartados.push({ id: 'futuro', nombre: 'De una versión nueva', visible: true, texto: 'Se ve como texto' }); return x; });
      M.personal._p.pintar(); await espera(120); ok(seQ('[data-ap="futuro"]') && /Se ve como texto/.test(seQ('[data-ap="futuro"]').textContent), 'un apartado desconocido no se enseña como texto');
      M.personal._p.cerrarCard(true);
      const blob = await M.exportAll({ returnBlob: true }), d = JSON.parse(await blob.text());
      igual(d.v, V_ARCHIVO, 'la versión del archivo');
      const sr = d.tareas.find(k => k.id === r.id); ok(sr && sr.fotos.length === 1 && sr.fotos[0].data && sr.fotos[0].mini, 'la foto de la sesión no viaja');
      ok(d.tareas.some(k => k.tipo === 'material' && k.lista.length === 7), 'la lista de material no viaja');
      await sinTareas();
      const x = await M.importData(blob, { confirm: false }); ok(!x || !x.error, 'importar falla: ' + json(x));
      const k = await seRec(r.id); ok(k && k.fotos.length === 1 && !k.fotos[0].data && !k.fotos[0].blob, 'la sesión importada guarda la foto dentro');
      const f = await M._in.idbGet('tfotos', k.fotos[0].id); ok(f && f.blob && f.blob.size > 1000, 'la foto importada no vuelve a su almacén');
      igual((await M.material.ver()).length, 7, 'la lista importada');
      const v = await new Promise(res => { const o = W.indexedDB.open('mesa-feed', V_IDB - 1); o.onsuccess = () => { o.result.close(); res('abrió'); }; o.onerror = () => res(o.error && o.error.name); o.onupgradeneeded = () => res('subió'); });
      igual(v, 'VersionError', 'una pestaña con la versión anterior abre la base de datos');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  // ---------- ajustes de la 4.22, lote A (D-209 a D-216) ----------
  const asBotones = sel => qa(sel).map(b => { const r = b.getBoundingClientRect(), v = b.querySelector('svg'); return { k: b.dataset.pp || b.dataset.hj || b.dataset.ns || b.dataset.es || b.dataset.act, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width), i: v ? Math.round(v.getBoundingClientRect().width) : 0 }; });
  const asPegados = l => l.length > 1 && l.every((b, i) => b.w === 32 && b.i === 18 && (!i || (b.x - l[i - 1].x === 32 && b.y === l[i - 1].y)));
  prueba('AS1', 'Un clic abre y el siguiente escribe (D-209): abierta, un clic escribe donde se pulsa (título, nota, «Detalles», una subtarea, los textos de la hoja, el nombre de la ficha) sin volver a crear la tarjeta; la fecha o el cliente leyendo escriben y abren su control; Esc o un clic fuera la cierran también escribiendo (lo escrito se guarda), y antes cierran el calendario o el desplegable; arriba a la derecha ojo, ampliar y × de 32 px con iconos de 18 px, pegados; un clic en una pestaña o un grupo no los renombra (doble clic sí); «Nueva sesión» lleva la × con el ojo a su lado', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo(); await ppClic('.pp-tabs [data-p="tareas"]'); await M.personal.set({ vista: 'lista' });
      const t = await M.personal.tarea({ txt: 'Revisar la luz', fecha: '2026-10-03', cliente: CLIENTE });
      await M.personal._p.cambiar(t.id, x => { x.subtareas = [{ id: 'st1', txt: 'Trípode' }]; x.detalles = 'Mirar la terraza'; return x; }); await M.personal.render();
      const abre = async () => { ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(40); return ppCard(); };
      let card = await abre(); await espera(260);   // measured once it has entered (scale .97 → 1)
      const bs = asBotones('.pp-ov:not(.sale) .pp-cbs > button');
      igual(bs.map(b => b.k), ['ampliar', 'cerrar'], 'los botones de arriba de una tarea');
      ok(asPegados(bs), 'los botones no son de 32 px con iconos de 18 px, pegados: ' + json(bs));
      // un clic en el título escribe donde se pulsa, en la misma tarjeta
      const ct = card.querySelector('[data-pp="ct"]'), rc = ct.getBoundingClientRect();
      ppRaton(ct, 'click', 1, { clientX: rc.left + 9, clientY: rc.top + rc.height / 2 }); await espera(30);
      ok(ppCard() === card && card.classList.contains('ed') && D.activeElement === card.querySelector('[data-pp="ct"]'), 'un clic en el título no escribe o la tarjeta se vuelve a crear');
      ok(W.getSelection().anchorOffset < 3, 'el cursor no va donde se pulsó: ' + W.getSelection().anchorOffset);
      // Esc escribiendo la cierra y lo escrito se guarda
      const ct2 = card.querySelector('[data-pp="ct"]'); ct2.textContent = 'Revisar la luz ya'; ct2.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      ppTecla('Escape'); await ppFuera(); ok(!ppCard(), 'Esc escribiendo no la cierra');
      await hasta(async () => (await M.personal.tareas()).find(k => k.id === t.id).txt === 'Revisar la luz ya', 3000, 'que se guarde lo escrito al cerrar con Esc');
      // «Detalles» y una subtarea: un clic escribe en ellos
      card = await abre(); ppRaton(card.querySelector('.pp-cd'), 'click', 1); await espera(30);
      ok(D.activeElement === ppCard().querySelector('[data-pp="cd"]') && D.activeElement.isContentEditable, 'un clic en «Detalles» no escribe');
      ppTecla('Escape'); await ppFuera();
      card = await abre(); ppRaton(card.querySelector('.pp-csub > span'), 'click', 1); await espera(30);
      ok(ppCard() && ppCard().classList.contains('ed') && D.activeElement.matches('.pp-cst[data-sid="st1"]'), 'un clic en una subtarea no escribe en ella');
      ppTecla('Escape'); await ppFuera();
      // la fecha leyendo: escribe y abre el calendario de la Mesa; Esc cierra primero el calendario, después la tarjeta
      card = await abre(); ppRaton(card.querySelector('[data-pp="lfecha"]'), 'click', 1); await espera(60);
      ok(ppCard() && ppCard().classList.contains('ed') && M.controles.abierto() && M.controles.abierto().tipo === 'fecha', 'un clic en la fecha no abre su calendario escribiendo');
      naTecla(D.activeElement, 'Escape'); await espera(60); ok(!M.controles.abierto() && ppCard() && ppCard().classList.contains('ed'), 'Esc no cierra antes el calendario');   // the key goes to the field with the focus, as a real one
      ppTecla('Escape'); await ppFuera(); ok(!ppCard(), 'el segundo Esc no la cierra');
      // el cliente leyendo: su lista (al día a propósito, D-871: un globo, no un desplegable); el clic que la cierra no cuenta; otro clic fuera cierra la tarjeta
      card = await abre(); ppRaton(card.querySelector('[data-pp="lcli"]'), 'click', 1); await espera(60);
      ok(dqPop() && dqPop().querySelector('.pp-dql') && ppCard().classList.contains('ed'), 'un clic en el cliente no abre su lista escribiendo');
      const fondo = q('.pp-ov:not(.sale)'); fondo.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, clientX: 5, clientY: 5 })); ppRaton(fondo, 'click', 1, { clientX: 5, clientY: 5 }); await espera(60);
      ok(!dqPop() && ppCard(), 'el clic que cierra la lista cierra también la tarjeta');
      fondo.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, clientX: 5, clientY: 5 })); ppRaton(fondo, 'click', 1, { clientX: 5, clientY: 5 }); await ppFuera();
      ok(!ppCard(), 'un clic fuera escribiendo no la cierra');
      // la ×
      card = await abre(); ppRaton(card.querySelector('[data-pp="cerrar"]'), 'click', 1); await ppFuera(); ok(!ppCard(), 'la × no la cierra');
      // a task without a date nor a client: «Fecha» and «Cliente» in grey, read; a click in «Detalles» writes there and nothing moves
      const t2 = await M.personal.tarea({ txt: 'Sin nada' }); await M.personal._p.cambiar(t2.id, x => { x.detalles = 'Primera línea\nSegunda'; return x; }); await M.personal.render();
      ppRaton(q(`.pp-tk[data-tid="${t2.id}"] .pp-tt`), 'click', 1); await espera(260);
      ok(ppCard().querySelector('[data-pp="lfecha"].vacio') && ppCard().querySelector('[data-pp="lcli"].vacio'), 'sin fecha ni cliente no salen «Fecha» y «Cliente» en gris');
      { const v = ppCard().querySelector('[data-pp="lfecha"].vacio'); igual(W.getComputedStyle(v.querySelector('svg')).color, W.getComputedStyle(v).color, 'el icono de «Fecha» vacía no va como su texto'); }
      const h0 = ppCard().getBoundingClientRect().height, cd0 = ppCard().querySelector('.pp-cd'), rr = cd0.getBoundingClientRect();
      ppRaton(cd0, 'click', 1, { clientX: rr.left + 20, clientY: rr.top + 12 }); await espera(40);
      ok(D.activeElement === ppCard().querySelector('[data-pp="cd"]') && Math.abs(ppCard().getBoundingClientRect().height - h0) < 2, 'un clic en «Detalles» de una tarea sin fecha ni cliente no escribe allí o la tarjeta cambia de alto: ' + json([D.activeElement && D.activeElement.dataset.pp, h0, ppCard().getBoundingClientRect().height]));
      ppTecla('Escape'); await ppFuera();
      // widened, the buttons in line with the title's first line
      ppRaton(q(`.pp-tk[data-tid="${t2.id}"] .pp-tt`), 'click', 1); await espera(260); ppRaton(ppCard().querySelector('[data-pp="ampliar"]'), 'click', 1); await espera(80);
      { const bq = ppCard().querySelector('.pp-cbs').getBoundingClientRect(), tq = ppCard().querySelector('[data-pp="ct"]').getBoundingClientRect(), kq = ppCard().querySelector('.pp-ch .pp-ck').getBoundingClientRect(); ok(Math.abs((bq.top + bq.bottom) / 2 - (tq.top + 3 + 17)) < 4, 'ampliada, los botones no van en línea con el título: ' + json([bq.top, tq.top]));
        ok(Math.abs((kq.top + kq.bottom) / 2 - (tq.top + 3 + 17)) < 3, 'ampliada, la casilla no va en línea con el título: ' + json([kq.top, tq.top])); }
      ppTecla('Escape'); await ppFuera();
      // the second click of the double click that opened it, on the ×: it stays open
      ppRaton(q(`.pp-tk[data-tid="${t2.id}"] .pp-tt`), 'click', 1); await espera(40); ppRaton(ppCard().querySelector('[data-pp="cerrar"]'), 'click', 2); await espera(200);
      ok(ppCard(), 'el segundo clic de un doble clic en la × la cierra'); ppTecla('Escape'); await ppFuera();
      // a double click that closes it (outside): its second click never opens what was under it
      ppRaton(q(`.pp-tk[data-tid="${t2.id}"] .pp-tt`), 'click', 1); await espera(260); ppRaton(q('.pp-ov:not(.sale)'), 'click', 1, { clientX: 5, clientY: 5 }); await espera(40);
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 2); await espera(200); ok(!ppCard(), 'el segundo clic del doble clic que la cerró abre lo de debajo');
      // una nota: ampliar y ×; un clic la escribe
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Una idea' }); await M.personal.render();
      ppRaton(q(`.pp-tareas [data-nid="${n.id}"]`), 'click', 1); await espera(260);
      ok(asPegados(asBotones('.pp-ov:not(.sale) .pp-cbs > button')), 'los botones de la nota');
      ppRaton(ppCard().querySelector('[data-pp="cn"]'), 'click', 1); await espera(30); ok(ppCard().querySelector('[data-pp="cn"]').isContentEditable, 'un clic en la nota no la escribe');
      ppTecla('Escape'); await ppFuera();
      // la hoja: ojo, ampliar y ×; un clic en un texto lo escribe en su sitio; pestañas y grupos con doble clic
      const r = await M.sesiones._test.crear({ txt: 'Hoja', clase: 'video', fecha: '2026-10-03', hora: '10:00', cliente: CLIENTE });
      await M.personal._p.cambiar(r.id, x => { seAp(x, 'mood').grupos = [{ id: 'g1', nombre: 'Comida', modo: 'linea', fotos: [] }]; return x; });
      await seAbrir(r.id); await espera(260);
      const hb = asBotones('.pp-ov:not(.sale) .pp-hj-t .pp-cbs > button');
      igual(hb.map(b => b.k), ['ojo', 'ampliar', 'cerrar'], 'los botones de la hoja'); ok(asPegados(hb), 'los botones de la hoja no son de 32 px pegados: ' + json(hb));
      const sec = seQ('[data-ap="mood"]'), tx = seQ('[data-campo="ap:orden"]');
      ppRaton(tx, 'click', 1); await espera(40);
      ok(tx.isConnected && tx.isContentEditable && D.activeElement === tx && sec.isConnected, 'un clic en un texto no lo escribe en su sitio');
      ppLeer(); await espera(60);
      ppRaton(seQ('[data-campo="nom"]'), 'click', 1); await espera(40); ok(seQ('[data-campo="nom"]').isContentEditable, 'un clic en el nombre de la sesión no lo escribe'); ppLeer(); await espera(60);
      const tab = qa('.pp-ov:not(.sale) .pp-pl-tab')[1]; ppRaton(tab, 'click', 1); await espera(60);
      ok(!seHoja().querySelector('[contenteditable]') && qa('.pp-ov:not(.sale) .pp-pl-tab')[1].classList.contains('on'), 'un clic en una pestaña la renombra o no la elige');
      seDbl(seQ('.pp-pl-tab.on')); await hasta(() => seHoja().querySelector('.pp-pl-tn[contenteditable]'), 3000, 'el nombre de la pestaña, escribiéndose'); ok(seHoja().querySelector('.pp-pl-tn[contenteditable]'), 'el doble clic no renombra la pestaña'); ppLeer(); await espera(60);
      ppRaton(seQ('.pp-mo-gn'), 'click', 1); await espera(40); ok(!seHoja().querySelector('[contenteditable]'), 'un clic en el nombre de un grupo lo escribe');
      seDbl(seQ('.pp-mo-gn')); await hasta(() => seQ('.pp-mo-gn').isContentEditable, 3000, 'el nombre del grupo, escribiéndose'); ok(seQ('.pp-mo-gn').isContentEditable, 'el doble clic no renombra el grupo'); ppLeer(); await espera(60);
      ppRaton(seQ('[data-pp="cerrar"]'), 'click', 1); await ppFuera(); ok(!seHoja(), 'la × no cierra la hoja');
      // la ficha de un esporádico: × tras «⋯»; un clic escribe su nombre
      const e0 = { id: M.personal._p.nuevoId('es'), tipo: 'esporadico', txt: 'Casa Faro', creada: '2026-06-02T10:00:00.000Z', at: '2026-06-02T10:00:00.000Z' }; await M.personal._p.hacer([{ id: e0.id, despues: e0 }]);
      M.personal._p.abrirCard(e0.id); await hasta(() => q('.pp-ep-nom'), 3000, 'su página');
      ppRaton(q('.pp-ep-nom'), 'click', 1); await espera(40); ok(q('.pp-ep-nom').isContentEditable, 'un clic en el nombre de su página no lo escribe');   // su página desde la 4.60, sin los botones de una tarjeta (D-377, a propósito)
      ppTecla('Escape'); await espera(200); ok(!ppCard(), 'Esc escribiendo no cierra la ficha');
      // «Nueva sesión»: la × de la Mesa con el ojo pegado a su izquierda
      M.personal._p.EXT.sesion.nueva({ ctx: null, campo: 'nueva', desde: null }); await espera(80);
      const nb = asBotones('.detail:not([hidden]) [data-ns="ojo"], .detail:not([hidden]) .card > .x');
      ok(nb.length === 2, 'sin ojo o sin × en «Nueva sesión»: ' + json(nb));
      const o = nb.find(b => b.k === 'ojo'), x = nb.find(b => b.k === 'close');
      ok(o && x && x.x - o.x === 32 && x.y === o.y && o.w === 32 && x.w === 32, '«Nueva sesión»: el ojo no va pegado a la ×: ' + json(nb));
      M._in.closeDetail(); await espera(60);
    } finally { if (M._in.closeDetail) M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('AS2', 'Ampliar la hoja de una sesión (D-210): ojo, ampliar y × arriba a la derecha; ampliada ocupa la página bajo la cabecera con sus dos columnas a todo el ancho (a 720 px, una); lo que se está escribiendo sigue igual; un clic dentro no la cierra; «Reducir» la devuelve; Esc la cierra del todo y lo escrito se guarda; siempre se abre sin ampliar', async () => {
    await tablero([pub(1)]); await sinTareas();
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Hoja', clase: 'video', fecha: '2026-10-03', hora: '10:00', cliente: CLIENTE });
      await seAbrir(r.id); await espera(260);
      const hb = asBotones('.pp-ov:not(.sale) .pp-hj-t .pp-cbs > button');
      igual(hb.map(b => b.k), ['ojo', 'ampliar', 'cerrar'], 'los botones de la hoja'); ok(asPegados(hb), 'los botones de la hoja no son de 32 px pegados: ' + json(hb));
      const ancho0 = seHoja().getBoundingClientRect().width;
      const tx = seQ('[data-campo="ap:orden"]'); ppRaton(tx, 'click', 1); await espera(40); await naEscribe(tx, 'Barra');
      const b = seQ('[data-pp="ampliar"]'); ppRaton(b, 'click', 1); await espera(260);   // su transición de 0,2 s (D-231)
      const ov = q('.pp-ov:not(.sale)'), cab = q('.appbar').getBoundingClientRect(), rh = seHoja().getBoundingClientRect(), cols = seQ('.pp-hj-cols').getBoundingClientRect();
      ok(ov.classList.contains('amplia') && Math.abs(rh.top - cab.bottom) < 2 && rh.width >= W.innerWidth - 20 && rh.width > ancho0, 'ampliada no ocupa la página bajo la cabecera: ' + json([rh.top, cab.bottom, rh.width, ancho0]));
      ok(cols.width >= W.innerWidth - 100 && qa('.pp-ov:not(.sale) .pp-hj-col').length === 2, 'sus dos columnas no van a todo el ancho: ' + json(cols.width));
      ok(seQ('[data-pp="ampliar"]') === b && b.title === 'Reducir', 'el botón no la devuelve o se vuelve a crear');
      ok(tx.isConnected && tx.isContentEditable && /Barra/.test(tx.textContent), 'lo que se escribe no sigue igual al ampliar');
      ppRaton(seQ('.pp-hj-col'), 'click', 1); await espera(300); ok(seHoja() && ov.classList.contains('amplia'), 'un clic dentro la cierra o la reduce');
      ppRaton(qa('.pp-ov:not(.sale) .pp-pl-tab')[1], 'click', 1); await hasta(() => qa('.pp-ov:not(.sale) .pp-pl-tab')[1].classList.contains('on'), 3000, 'la otra pestaña');   // drawn again (another tab): still widened, in its place
      ok(seHoja().classList.contains('amplia') && W.getComputedStyle(seHoja()).paddingTop === '0px' && Math.abs(seHoja().getBoundingClientRect().top - cab.bottom) < 2, 'redibujada, la hoja ampliada pierde su sitio: ' + json([seHoja().className, W.getComputedStyle(seHoja()).paddingTop]));
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); await hasta(() => qa('.pp-ov:not(.sale) .pp-hj-col').length === 1 && seHoja().getBoundingClientRect().width >= W.innerWidth - 20, 3000, 'una columna');
      ok(seHoja() && qa('.pp-ov:not(.sale) .pp-hj-col').length === 1 && seHoja().getBoundingClientRect().width >= W.innerWidth - 20, 'a 720 px ampliada no va en una columna');
      fr.style.width = w0; await hasta(() => W.innerWidth > 720, 3000, 'la ventana ancha'); await hasta(() => qa('.pp-ov:not(.sale) .pp-hj-col').length === 2, 3000, 'otra vez dos columnas');
      ppRaton(seQ('[data-pp="ampliar"]'), 'click', 1); await espera(260);   // su transición de 0,2 s (D-231)
      ok(seHoja() && !q('.pp-ov:not(.sale)').classList.contains('amplia') && Math.abs(seHoja().getBoundingClientRect().width - ancho0) < 2, '«Reducir» no la devuelve a hoja');
      ppRaton(seQ('[data-pp="ampliar"]'), 'click', 1); await espera(60);
      ppTecla('Escape'); await ppFuera(); await hasta(async () => seAp(await seRec(r.id), 'orden').texto === 'Barra', 3000, 'que se guarde lo escrito'); ok(!seHoja(), 'Esc ampliada no la cierra del todo');
      igual(seAp(await seRec(r.id), 'orden').texto, 'Barra', 'lo escrito no se guarda');
      await seAbrir(r.id); ok(!q('.pp-ov:not(.sale)').classList.contains('amplia'), 'no se abre sin ampliar');
      ppTecla('Escape'); await ppFuera();
    } finally { fr.style.width = w0; paginaCerrada(); await sinTareas(); }
  });

  prueba('AS3', 'Mood board, opción C (D-211): en «todas», columnas de 157 px (1 % menos que la casilla del feed a 1440 px, para que quepan las 3 de 4-C con el reparto de serie), 4 px entre fotos, cada foto entera, en su orden a la columna más corta, lo que sobra a la derecha; al mover el separador o ampliar la hoja cambia cuántas columnas caben, no su tamaño; «una línea», una fila de 212 px de alto que se desliza; cada foto se dibuja a su tamaño', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Mood', clase: 'foto' });
      await M.personal._p.cambiar(r.id, x => { seAp(x, 'mood').grupos = [{ id: 'g1', nombre: 'Comida', modo: 'todas', fotos: [] }]; return x; });
      await seAbrir(r.id);
      const tam = [[1600, 1067], [1067, 1600], [1600, 1600], [1600, 900], [1067, 1600], [1600, 1067], [1200, 1600]];
      const fs = []; for (let i = 0; i < tam.length; i++) fs.push(await foto('as3-' + i + '.jpg', tam[i][0], tam[i][1]));
      const dt = new W.DataTransfer(); fs.forEach(f => dt.items.add(f)); const g = seQ('[data-g="g1"]');
      g.dispatchEvent(new W.DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt })); g.dispatchEvent(new W.DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      await hasta(async () => ((await seRec(r.id)).fotos || []).length === tam.length, 8000, 'que se guarden las fotos'); await espera(200);
      const k = await seRec(r.id), orden = seAp(k, 'mood').grupos[0].fotos, prop = id => { const f = k.fotos.find(x => x.id === id); return f.w / f.h; };
      // where each photo should go: in its order, to the shortest column (the leftmost on a tie)
      const esperado = W2 => { const n = Math.max(1, Math.floor((W2 + 4) / 161)), al = new Array(n).fill(0); return orden.map(id => { let c = 0; for (let i = 1; i < n; i++) if (al[i] < al[c] - 0.5) c = i; const h = Math.round(157 / prop(id)), o = [c * 161, al[c], h]; al[c] += h + 4; return o; }); };
      const mira = (que) => {
        const box = seQ('[data-g="g1"] .pp-mo-f.todas'), fos = orden.map(id => box.querySelector(`.pp-fo[data-f="${id}"]`)), e = esperado(box.clientWidth);
        const v = fos.map(f => [Math.round(f.offsetLeft), Math.round(f.offsetTop), Math.round(f.getBoundingClientRect().height), Math.round(f.getBoundingClientRect().width)]);
        ok(v.every((x, i) => x[3] === 157 && Math.abs(x[0] - e[i][0]) < 1 && Math.abs(x[1] - e[i][1]) < 1 && Math.abs(x[2] - e[i][2]) < 1), que + ': las fotos no van en columnas de 157 px a la más corta: ' + json([box.clientWidth, v, e]));
        ok(Math.abs(box.getBoundingClientRect().height - Math.max(...e.map(x => x[1] + x[2]))) < 1, que + ': el alto del grupo no es el de su columna más alta');
        return new Set(v.map(x => x[0])).size;
      };
      const n0 = mira('al abrir'); igual(n0, 3, 'con el reparto de serie no caben las 3 columnas de 4-C');
      // the separator narrows the mood board's column: fewer columns, the same size
      const sep = seQ('.pp-hj-sep'), der = !!seQ('[data-ap="mood"]').closest('[data-col="der"]');
      for (let i = 0; i < 12; i++) { naTecla(seQ('.pp-hj-sep'), der ? 'ArrowRight' : 'ArrowLeft'); await espera(30); }
      await espera(350); const n1 = mira('con el separador movido'); ok(n1 < n0, 'mover el separador no cambia cuántas columnas caben: ' + json([n0, n1]));
      seDbl(seQ('.pp-hj-sep')); await espera(350);
      // widened: more columns, the same size
      const w0 = seQ('[data-g="g1"] .pp-mo-f.todas').clientWidth;
      ppRaton(seQ('[data-pp="ampliar"]'), 'click', 1); await espera(350); const n2 = mira('ampliada');   // as many as fit in its new width, the same size
      ok(seQ('[data-g="g1"] .pp-mo-f.todas').clientWidth > w0 && n2 >= n0, 'ampliada el grupo no se ensancha: ' + json([w0, n0, n2]));
      ppRaton(seQ('[data-pp="ampliar"]'), 'click', 1); await espera(350); igual(mira('reducida'), n0, 'al reducir no vuelve a sus columnas');
      // each photo drawn at its size (D-116), never blurred
      await hasta(() => [...seHoja().querySelectorAll('[data-g="g1"] .pp-fo')].every(f => { const c = f.querySelector('canvas'), d = W.devicePixelRatio || 1; return Math.max(f.clientWidth, f.clientHeight) * d <= 170 || (c && c.width === Math.round(f.clientWidth * d) && c.height === Math.round(f.clientHeight * d)); }), 6000, 'que cada foto se dibuje a su tamaño');
      // «una línea»: one row as high as a cell, each photo whole, it slides
      seQ('[data-g="g1"] [data-hj="modo"][data-m="linea"]').click(); await hasta(() => { const b = seHoja().querySelector('[data-g="g1"] .pp-mo-f.linea'); return b && orden.every(id => b.querySelector(`.pp-fo[data-f="${id}"]`)); }, 3000, '«una línea»');
      const box = seQ('[data-g="g1"] .pp-mo-f.linea'), l = orden.map(id => box.querySelector(`.pp-fo[data-f="${id}"]`));
      ok(l.every(f => Math.round(f.getBoundingClientRect().height) === 212 && Math.abs(f.getBoundingClientRect().width - 212 * prop(f.dataset.f)) < 1 && Math.abs(f.offsetTop - l[0].offsetTop) < 1), '«una línea» no va a 212 px de alto con la foto entera');
      ok(box.scrollWidth > box.clientWidth && W.getComputedStyle(box).overflowX === 'auto', '«una línea» no se desliza');
      // a new group starts in «una línea»
      seQ('[data-hj="g-nuevo"]').click(); await hasta(async () => seAp(await seRec(r.id), 'mood').grupos.length === 2, 3000, 'el grupo nuevo'); M.personal._p.editar(false); await espera(100);
      const k2 = await seRec(r.id); igual(seAp(k2, 'mood').grupos[1].modo, 'linea', 'un grupo nuevo no empieza en «una línea»');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('AS4', 'Avisos, opción B (D-212): cinco cifras, cada una con su número y su filtro (Se ha pasado · Hoy · Mañana · Esperando al cliente · Falta programar); en la columna «Hoy N» de título y «Mañana N» debajo; sin nada hoy, «Hoy», «Nada para hoy» y «Mañana N»; sin nada en los dos, sin grupo; el filtro «Hoy» solo lo de hoy y «Mañana» solo lo de mañana; la marca de lo no programado sigue; a 720 px las cinco caben sin solaparse', async () => {
    relojEn('2026-11-01T10:00:00+01:00');
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      await tablero([{ ...pub(1, 'Foto', 10), date: '2026-11-10T18:00:00.000+01:00' }, pub(2, 'Foto', 11), pub(3, 'Reel', 11)]);
      await porAprobar(['r1', 'r2', 'r3'], 'as4'); M.setEstado(['r1', 'r3'], 'aprobado'); M.setEstado('r1', 'programado'); await M.flush();
      relojEn('2026-11-10T10:00:00+01:00');
      await paginaAbierta(); await M.personal.set({ plg: { tareas: true, clientes: true, avisos: false } }); await M.personal.render();
      igual(qa('.pp-cifra').map(b => b.dataset.k + ':' + b.querySelector('span').textContent), ['pasado:Se ha pasado', 'hoy:Hoy', 'man:Mañana', 'espera:Esperando al cliente', 'falta:Falta programar'], 'las cinco cifras');
      igual([ppCifras().hoy, ppCifras().man], [1, 2], 'las cifras de hoy y de mañana');
      const tit = () => q('.pp-grupo[data-cat="hoy"] .pp-gt') && q('.pp-grupo[data-cat="hoy"] .pp-gt').textContent.trim(), sub = () => q('.pp-grupo[data-cat="hoy"] .pp-sub') && q('.pp-grupo[data-cat="hoy"] .pp-sub').textContent.trim();
      igual([tit(), sub(), ppLineas('hoy')], ['Hoy 1', 'Mañana 2', ['r1', 'r2', 'r3']], '«Hoy N» y «Mañana N» debajo');
      ok(q('.pp-av[data-slot="r2"]').classList.contains('sinprog') && q('.pp-av[data-slot="r3"]').classList.contains('sinprog') && !q('.pp-av[data-slot="r1"]').classList.contains('sinprog'), 'la marca de lo no programado (D-190) no sigue en mañana');
      // the figures filter: today only, tomorrow only
      await ppClic('.pp-cifra[data-k="hoy"]'); igual([tit(), sub(), ppLineas('hoy')], ['Hoy 1', null, ['r1']], 'el filtro «Hoy» no deja solo lo de hoy');
      await ppClic('.pp-cifra[data-k="man"]'); igual([tit(), sub(), ppLineas('hoy')], ['Mañana 2', null, ['r2', 'r3']], 'el filtro «Mañana» no deja solo lo de mañana');
      await ppClic('.pp-cifra[data-k="man"]'); igual(ppLineas('hoy'), ['r1', 'r2', 'r3'], 'quitar el filtro');
      // nothing today, something tomorrow
      relojEn('2026-11-09T10:00:00+01:00'); await M.personal.render();
      igual([tit(), q('.pp-grupo[data-cat="hoy"] .pp-nada') && q('.pp-grupo[data-cat="hoy"] .pp-nada').textContent, sub(), ppLineas('hoy')], ['Hoy', 'Nada para hoy', 'Mañana 1', ['r1']], 'sin nada hoy: «Hoy», «Nada para hoy» y «Mañana N»');
      ok(q('.pp-cifra[data-k="hoy"]').disabled && !q('.pp-cifra[data-k="man"]').disabled, 'una cifra en 0 se pulsa o una con algo no');
      ok(q('.pp-grupo[data-cat="hoy"] .pp-sub').getBoundingClientRect().top - q('.pp-grupo[data-cat="hoy"] .pp-nada').getBoundingClientRect().top >= 38, '«Nada para hoy» y «Mañana» van pegados');
      // nothing in either: no group
      relojEn('2026-11-05T10:00:00+01:00'); await M.personal.render(); ok(!q('.pp-grupo[data-cat="hoy"]'), 'sin nada hoy ni mañana sale el grupo');
      // 720 px: the five fit without overlapping
      relojEn('2026-11-10T10:00:00+01:00'); await M.personal.render();
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); await espera(300); await M.personal.render();
      const rs = qa('.pp-cifra').map(b => b.getBoundingClientRect()), caja = q('.pp-cifras').getBoundingClientRect();
      ok(rs.every((a, i) => rs.every((b, j) => i === j || a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5)), 'a 720 px las cifras se solapan: ' + json(rs.map(r => [r.left, r.right, r.top, r.bottom])));
      ok(rs.every(r => r.left >= caja.left - 0.5 && r.right <= caja.right + 0.5) && qa('.pp-cifra span').every(x => x.scrollWidth <= x.clientWidth + 1), 'a 720 px una cifra se sale o se corta');
    } finally { fr.style.width = w0; paginaCerrada(); relojVuelve(); }
  });

  prueba('AS7', '«Capas», opción B (D-215): asa en cada fila; ojo y candado de Lucide, a la vista al pasar, en la fila elegida o con el foco, y siempre si está oculta o bloqueada; eslabón de Lucide en lo agrupado; sin ▲ ▼ ni caracteres; el clic derecho de una fila (y la tecla de menú o ⇧F10) ofrece Al frente, Adelante, Atrás y Al fondo, apagados si no mueven nada; lo bloqueado no sale en la imagen', async () => {
    await editorConVelo();
    try {
      const c = () => compDe(ed().i), fila = k => q(`.lb-panel .lb-caps > .lb-cap${k === 'velo' || k === 'tex' ? `[data-capa="${k}"]` : `[data-id="${c().els.find(e => e.t === k).id}"]`}`);
      accion('add-forma', { v: 'rect' }); await espera(60); sinPanel(); accion('cap', { id: c().els.find(e => e.t === 'foto').id }); await espera(80);
      const L = q('.lb-panel [data-acc="capas"] .lb-acc-h, .lb-panel [data-pl="capas"] .lb-acc-h'); if (L && L.getAttribute('aria-expanded') !== 'true') { L.click(); await espera(250); }
      const filas = qa('.lb-panel .lb-caps > .lb-cap');
      igual(capasFilas(), ['tex', 'forma', 'texto', 'velo', 'foto'], 'las filas de «Capas»');
      ok(filas.every(f => f.querySelector('.lb-capasa:not(.no)')), 'una fila sin asa');
      ok(!q('.lb-panel [data-lb="cap-up"], .lb-panel [data-lb="cap-dn"]') && qa('.lb-panel .lb-cap button').every(b => !b.textContent.trim()) && !/[⛓◉◌🔒🔓▲▼]/u.test(q('.lb-panel .lb-caps').textContent), 'quedan ▲ ▼ o caracteres en «Capas»');
      const masc = el => decodeURIComponent(W.getComputedStyle(el, '::before').webkitMaskImage || ''), op = el => +W.getComputedStyle(el).opacity;
      const ojo = k => fila(k).querySelector('[data-lb="cap-ver"]'), cand = k => fila(k).querySelector('[data-lb="cap-lock"]');
      await espera(250);
      ok(masc(ojo('texto')).includes('M2.062 12.348') && masc(cand('texto')).includes('9.9-1'), 'el ojo o el candado no son de Lucide');
      ok(op(ojo('texto')) === 0 && op(cand('texto')) === 0 && op(ojo('foto')) === 1 && op(cand('foto')) === 1, 'los iconos de una fila sin elegir se ven, o los de la elegida no: ' + json([op(ojo('texto')), op(ojo('foto'))]));
      // hidden and locked: always seen, their own icons
      ojo('texto').click(); await espera(60); cand('forma').click(); await espera(60); accion('cap', { id: c().els.find(e => e.t === 'foto').id }); await espera(250);
      ok(ojo('texto').classList.contains('act') && masc(ojo('texto')).includes('m2 2 20 20') && op(ojo('texto')) === 1, 'lo oculto no se ve con el ojo tachado');
      ok(cand('forma').classList.contains('act') && masc(cand('forma')).includes('0 1 10 0v4') && op(cand('forma')) === 1, 'lo bloqueado no se ve con el candado cerrado');
      // locked, it doesn't go out: the same image with and without the lock
      const forma = c().els.find(e => e.t === 'forma'), conCandado = await M.libre.pieza(JSON.parse(json(c())), 540, 675);
      cand('forma').click(); await espera(60); ok(await bytesIguales(conCandado, await M.libre.pieza(JSON.parse(json(c())), 540, 675)), 'el candado cambia la imagen que sale');
      ojo('texto').click(); await espera(60);
      // locked at the top edge: its lock, inside its corner (outside there is no canvas)
      { const fm = c().els.find(e => e.t === 'forma'); fm.x = 0; fm.y = 0; fm.color = '#000000'; cand('forma').click(); await espera(60); accion('cap', { id: fm.id }); await espera(200);
        const cv = ed().cv, d = W.devicePixelRatio || 1, px = cv.getContext('2d').getImageData(Math.round(9 * d), Math.round(9 * d), 1, 1).data;   // the badge's white, beside its lock (18 px at 6 px in the corner)
        ok(px[0] > 235 && px[1] > 235 && px[2] > 235, 'el candado de lo bloqueado arriba del todo no se ve: ' + json([...px]));
        cand('forma').click(); await espera(60); }
      // grouped: Lucide's link
      fila('texto').click(); await espera(30); fila('forma').dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: true })); await espera(30); accion('group'); await hasta(() => fila('forma').querySelector('.lb-capg'), 3000, 'el grupo');
      ok(fila('texto').querySelector('.lb-capg[aria-label="En un grupo"]') && fila('forma').querySelector('.lb-capg') && !fila('velo').querySelector('.lb-capg'), 'lo agrupado no lleva el eslabón');
      accion('ungroup'); await espera(60);
      // nothing chosen, the slide's «Capas»: the right click on a row chooses it and «Capas» stays open
      tecla('Escape'); await espera(60); W.localStorage.removeItem('mesa-lb-seccion-el'); accion('cap', { id: c().els.find(e => e.t === 'foto').id }); tecla('Escape'); await espera(60);   // a text's remembered section, none
      const L2 = q('.lb-panel [data-acc="capas"] .lb-acc-h'); if (L2 && L2.getAttribute('aria-expanded') !== 'true') { L2.click(); await espera(250); }
      const ft = fila('texto'), rf = ft.getBoundingClientRect(); ft.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: rf.left + 20, clientY: rf.top + 8 })); await espera(80);
      ok(q('.lb-cm:not([hidden])') && q('.lb-panel [data-pl="capas"] .lb-acc-h[aria-expanded="true"]'), 'el clic derecho en una fila pliega «Capas»');
      tecla('Escape'); await espera(40);
      // the row's menu: the four orders, off when they move nothing; one step of ⌘Z
      const tex = fila('tex'), rt = tex.getBoundingClientRect(); tex.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: rt.left + 20, clientY: rt.top + 8 })); await espera(40);
      igual(qa('.lb-cm:not([hidden]) button').map(b => b.dataset.lb + (b.disabled ? '-' : '+')), ['front-', 'fwd-', 'bwd+', 'back+'], 'el menú de la fila de arriba');
      ok(ed().capa === 'tex', 'el clic derecho no elige la capa');
      q('.lb-cm:not([hidden]) [data-lb="bwd"]').click(); await hasta(() => capasFilas()[0] === 'forma', 3000, '«Atrás»');
      igual(capasFilas(), ['forma', 'tex', 'texto', 'velo', 'foto'], '«Atrás» no la baja una');
      tecla('z', { meta: true }); await hasta(() => capasFilas()[0] === 'tex', 3000, '⌘Z'); igual(capasFilas(), ['tex', 'forma', 'texto', 'velo', 'foto'], '⌘Z no la devuelve');
      // the keyboard: the menu key and ⇧F10 on a row's button; Esc closes the menu
      const b = ojo('velo'); b.focus(); await espera(30);
      { const rs = [...D.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch (e) { return []; } });   // the frame's document has no focus: the rule (real keys, aparte)
        ok(rs.some(r => (r.selectorText || '').split(',').map(x => x.trim()).includes('#mesa .lb-cap:focus-within .lb-ci') && r.style.opacity === '1'), 'con el foco del teclado no se ven sus iconos'); }
      b.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ContextMenu', bubbles: true, cancelable: true })); await espera(40);
      ok(q('.lb-cm:not([hidden])') && ed().capa === 'velo', 'la tecla de menú no abre el de la fila');
      tecla('Escape'); await espera(40); ok(!q('.lb-cm:not([hidden])'), 'Esc no cierra el menú de la fila');
      const b2 = ojo('texto'); b2.focus(); b2.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true })); await espera(40);
      ok(q('.lb-cm:not([hidden])') && ed().sel === c().els.find(e => e.t === 'texto').id, '⇧F10 no abre el menú de la fila');
      tecla('Escape'); await espera(40);
    } finally { M.libre.cerrar(); }
  });

  // =====================================================================================================
  // ejecución
  prueba('AS5', 'Lo que se escribe en la página personal, opción A (D-213): el campo que se escribe lleva una línea de 1 px en terracota al 50 %, radio --r-sm, sin fondo ni aro, en la tarjeta, la hoja, la ficha y «Nueva tarea»; los demás campos de la tarjeta se ven como leyendo; los diálogos de la Mesa siguen como sus campos', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo(); await ppClic('.pp-tabs [data-p="tareas"]'); await M.personal.set({ vista: 'lista' });
      const cs = e => W.getComputedStyle(e), sonda = v => { const d = D.createElement('i'); d.style.color = v; q('#mesa').append(d); const c = cs(d).color; d.remove(); return c; };
      const linea = sonda('color-mix(in oklab, var(--acc-ink) 50%, transparent)'), rsm = cs(q('#mesa')).getPropertyValue('--r-sm').trim();
      const fina = (e, que) => { const c = cs(e); ok(/inset/.test(c.boxShadow) && c.boxShadow.includes(linea) && /0px 0px 0px 1px/.test(c.boxShadow) && /rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor) && c.borderTopLeftRadius === rsm, que + ': no lleva la línea fina sin fondo: ' + json([c.boxShadow, c.backgroundColor, c.borderTopLeftRadius, linea, rsm])); };
      const t = await M.personal.tarea({ txt: 'Contorno', fecha: '2026-10-03' }); await M.personal._p.cambiar(t.id, x => { x.subtareas = [{ id: 's1', txt: 'Uno' }]; return x; }); await M.personal.render();
      ppRaton(q(`.pp-tk[data-tid="${t.id}"] .pp-tt`), 'click', 1); await espera(260);
      const alto0 = ppCard().getBoundingClientRect().height;
      ppRaton(ppCard().querySelector('[data-pp="ct"]'), 'click', 1); await espera(250);
      // with the battery's frame the document has no focus and «:focus» doesn't apply: the rule itself (the real one: ratón y teclado reales)
      const reglas = [...D.styleSheets].flatMap(sh => { try { return [...sh.cssRules]; } catch (e) { return []; } }), sels = r => (r.selectorText || '').split(',').map(x => x.trim());
      const regla = sel => reglas.find(r => sels(r).includes(sel)), escr = regla('#mesa .pp-card.ed .pp-ct:focus');
      ok(escr && /^inset 0 0 0 1px var\(--pp-escr\)$/.test(escr.style.boxShadow) && escr.style.backgroundImage === 'none' && escr.style.borderRadius === 'var(--r-sm)' && escr.style.outlineStyle === 'none', 'sin la regla de lo que se escribe (línea fina, sin fondo ni aro): ' + (escr && escr.cssText));
      igual(['#mesa .pp-card.ed .pp-cd:focus', '#mesa .pp-card.ed .pp-cn:focus', '#mesa .pp-cst:focus', '#mesa .pp-ov .escribiendo'].filter(x => !sels(escr).includes(x)), [], 'la regla no cubre todo lo que se escribe');
      igual(sonda('var(--pp-escr)'), linea, '--pp-escr no es la terracota al 50 %');
      const nv = regla('#mesa .pp-nueva:focus-within'); ok(nv && nv.style.borderColor === 'var(--pp-escr)' && nv.style.boxShadow === 'none', '«Nueva tarea» no lleva la línea fina: ' + (nv && nv.cssText));
      const cd = ppCard().querySelector('[data-pp="cd"]'), st = ppCard().querySelector('.pp-cst');
      ok(cs(cd).boxShadow === 'none' && cs(st).boxShadow === 'none' && /rgba\(0, 0, 0, 0\)|transparent/.test(cs(cd).backgroundColor), 'los campos sin el foco no se ven como leyendo');
      ok(Math.abs(ppCard().getBoundingClientRect().height - alto0) < 2, 'la tarjeta cambia de alto al pasar a escribir: ' + json([alto0, ppCard().getBoundingClientRect().height]));
      ppTecla('Escape'); await ppFuera();
      // a note: no line since D-453 (al día a propósito); its text clears the buttons
      const nt = await M.personal.tarea({ tipo: 'nota', txt: 'Una idea larga para ver dónde acaba la línea' }); await M.personal.render();
      ppRaton(q(`.pp-tareas [data-nid="${nt.id}"]`), 'click', 1); await espera(260);
      { const c = ppCard().querySelector('[data-pp="cn"]'); ok(c.getBoundingClientRect().right - parseFloat(cs(c).paddingRight) <= ppCard().querySelector('.pp-cbs').getBoundingClientRect().left - 2, 'el texto de la nota pasa por debajo de sus botones'); }
      ppTecla('Escape'); await ppFuera();
      // the sheet and the file
      const r = await M.sesiones._test.crear({ txt: 'Hoja', clase: 'foto' }); await seAbrir(r.id);
      ppRaton(seQ('[data-campo="ap:orden"]'), 'click', 1); await espera(250); fina(seQ('[data-campo="ap:orden"]'), 'un texto de la hoja');
      igual(cs(seQ('[data-campo="nom"]')).paddingTop, '3px', 'el nombre de la hoja no deja sitio a la línea'); ppTecla('Escape'); await ppFuera();
      const e0 = { id: M.personal._p.nuevoId('es'), tipo: 'esporadico', txt: 'Casa Faro', creada: '2026-06-02T10:00:00.000Z', at: '2026-06-02T10:00:00.000Z' }; await M.personal._p.hacer([{ id: e0.id, despues: e0 }]);
      M.personal._p.abrirCard(e0.id); await hasta(() => q('.pp-ep-nom'), 3000, 'su página'); ppRaton(q('.pp-ep-nom'), 'click', 1); await espera(250);   // su página desde la 4.60 (D-377, a propósito)
      fina(q('.pp-ep-nom'), 'el nombre de su página'); igual(cs(q('.pp-ep-nom')).paddingTop, '2px', 'el nombre de su página no deja sitio a la línea'); ppTecla('Escape'); await espera(200);
      // a dialog of the Mesa keeps the Mesa's fields (D-171): the rule never reaches them
      M.personal._p.EXT.sesion.nueva({ ctx: null, campo: 'nueva', desde: null }); await hasta(() => q('#pp-ns-nom'), 3000, '«Nueva sesión»');
      const ni = q('#pp-ns-nom'); ok(ni && !sels(escr).concat(sels(nv)).some(x => ni.matches(x.replace(/:focus(-within)?/g, '')) || q('.detail:not([hidden]) .pp-nueva')), 'la regla llega a los campos de «Nueva sesión»');
      M._in.closeDetail(); await espera(60);
    } finally { if (M._in.closeDetail) M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('AS6', 'Planos y Vídeos, opción A (D-214): las pestañas con la letra, el tamaño y el peso del título de un apartado y su cuenta como la de los apartados; sin raya ni línea debajo; la no elegida en --mute (D-231); el «+» sigue', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Planos', clase: 'video' });
      await M.personal._p.cambiar(r.id, x => { seAp(x, 'planos').pestanas[0].items = [{ id: 'i1', titulo: 'Uno', texto: '', fotos: [], enlaces: [], hecho: true }, { id: 'i2', titulo: 'Dos', texto: '', fotos: [], enlaces: [] }]; seAp(x, 'mood').grupos = [{ id: 'g1', nombre: 'Comida', modo: 'linea', fotos: [] }]; return x; });
      await seAbrir(r.id); await espera(260);
      const cs = e => W.getComputedStyle(e), tok = k => { const d = D.createElement('i'); d.style.color = `var(${k})`; q('#mesa').append(d); const c = cs(d).color; d.remove(); return c; };
      const ti = cs(seQ('[data-ap="orden"] .pp-hj-pl b')), [on, off] = [seQ('.pp-pl-tab.on'), qa('.pp-ov:not(.sale) .pp-pl-tab:not(.on)')[0]];
      const tn = cs(on.querySelector('.pp-pl-tn'));
      igual([tn.fontSize, tn.fontWeight, tn.letterSpacing], [ti.fontSize, ti.fontWeight, ti.letterSpacing], 'la pestaña no lleva la letra del título');
      const nn = cs(on.querySelector('.pp-hj-n')), ap = cs(seQ('[data-ap="mood"] .pp-mo-gh .pp-hj-n'));
      igual([nn.fontSize, nn.fontWeight, nn.color], [ap.fontSize, ap.fontWeight, ap.color], 'la cuenta no va como la de los apartados');
      igual(on.querySelector('.pp-hj-n').textContent, '1/2', 'la cuenta');
      ok(Math.abs(on.querySelector('.pp-pl-tn').getBoundingClientRect().left - seQ('[data-ap="orden"] .pp-hj-pl b').getBoundingClientRect().left) < 1.5, 'la pestaña no empieza donde los demás títulos');
      ok(on.querySelector('.pp-hj-n').getBoundingClientRect().left - on.querySelector('.pp-pl-tn').getBoundingClientRect().right >= 5, 'la cuenta va pegada al nombre');
      ok(seQ('[data-ap="planos"] .pp-hj-pl').getBoundingClientRect().right <= on.getBoundingClientRect().left + 0.5, 'la primera pestaña tapa el botón de plegar');
      igual(W.getComputedStyle(on, '::after').content, 'none', 'la elegida lleva raya');
      igual(cs(seQ('.pp-pl-tabs')).borderBottomWidth, '0px', 'hay línea debajo');
      igual([cs(on).color, cs(off).color], [tok('--ink'), tok('--mute')], 'la elegida no va en tinta o la otra no en --mute');   // texto que se lee (D-231)
      ok(seQ('[data-hj="tab-mas"]'), 'sin «+»');
      const x0 = on.querySelector('.pp-pl-tn').getBoundingClientRect().left; await espera(400); seDbl(on); await hasta(() => seHoja().querySelector('.pp-pl-tn[contenteditable]'), 3000, 'su nombre, escribiéndose');   // past the double click that opened it
      { const tn = seQ('.pp-pl-tn[contenteditable]'), cs = W.getComputedStyle(tn); ok(Math.abs(tn.getBoundingClientRect().left + parseFloat(cs.paddingLeft) - x0) < 1, 'al renombrar, el nombre de la pestaña salta: ' + json([x0, tn.getBoundingClientRect().left, cs.paddingLeft, cs.marginLeft, tn.parentNode.tagName, W.getComputedStyle(tn.parentNode).paddingLeft])); } M.personal._p.editar(false); await espera(80);
      seQ('[data-hj="it-nuevo"]').click(); await hasta(() => seHoja().querySelector('.pp-pl-ti.escribiendo'), 3000, 'el plano nuevo');
      ok(seQ('.pp-pl-ti.escribiendo').getBoundingClientRect().height >= 20, 'el título vacío de un plano nuevo encoge al escribir'); M.personal._p.editar(false); await espera(80);
      ppTecla('Escape'); await ppFuera();
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('AS8', 'El asa del separador, opción A (D-216): con dos columnas la derecha va 20 px más adentro y el asa de sus apartados no cae sobre la del separador (separador al 30, 50 y 70 %, también ampliada); a 720 px, una columna sin esos 20 px', async () => {
    await tablero([pub(1)]); await sinTareas();
    const fr = $('mesa'), w0 = fr.style.width;
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Asa', clase: 'fotovideo' }); await seAbrir(r.id); await espera(260);
      const pi = c => parseFloat(W.getComputedStyle(seQ(`.pp-hj-col[data-col="${c}"]`)).paddingLeft);
      igual(pi('der') - pi('izq'), 20, 'la columna derecha no va 20 px más adentro');
      const mira = que => {
        const sep = seQ('.pp-hj-sep').getBoundingClientRect(), asa = [...seHoja().querySelectorAll('[data-col="der"] .pp-hj-asa')].map(a => a.getBoundingClientRect());
        ok(asa.length && asa.every(a => a.left >= sep.right + 2), que + ': el asa de un apartado cae sobre el separador: ' + json([sep.right, asa.map(a => a.left)]));
      };
      for (const v of [0.3, 0.5, 0.7]) { M.personal._p.lsSet('mesa-pp-hoja', JSON.stringify({ ...M.sesiones._test.reparto(), sep: v })); M.personal._p.cerrarCard(true); await seAbrir(r.id); await espera(300); mira('al ' + v * 100 + ' %'); }
      const sp = seQ('.pp-hj-sep'), rs = sp.getBoundingClientRect(); sp.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: rs.left + 8, clientY: rs.top + 50 }));
      ok(seQ('.pp-hj-cols').classList.contains('mov') && W.getComputedStyle(seQ('.pp-hj-cols')).transitionDuration === '0s', 'el separador arrastrado va con transición');
      W.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1 })); sp.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1 })); await espera(60);
      ok(!seQ('.pp-hj-cols').classList.contains('mov'), 'al soltarlo sigue sin transición');
      ppRaton(seQ('[data-pp="ampliar"]'), 'click', 1); await espera(300); mira('ampliada');
      fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); await hasta(() => !seHoja().querySelector('[data-col="der"]') && parseFloat(W.getComputedStyle(seQ('.pp-hj-col')).paddingLeft) === 4, 3000, 'una columna con sus 4 px');
      ok(!seHoja().querySelector('[data-col="der"]') && parseFloat(W.getComputedStyle(seQ('.pp-hj-col')).paddingLeft) === 4, 'a 720 px lleva los 20 px o dos columnas');
    } finally { fr.style.width = w0; M.personal._p.lsSet('mesa-pp-hoja', ''); paginaCerrada(); await sinTareas(); }
  });

  // ---------- ajustes de la 4.22, lote B (D-217 a D-221) ----------
  const dsElige = async v => { const m = seQ('[data-hj="cli-mas"]'); m.value = v; m.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(150); };
  const dsTxt = sel => { const g = M.controles.gemelo(seQ(sel)); return g && g.querySelector('.mx-t') ? g.querySelector('.mx-t').textContent : ''; };
  prueba('DS1', 'Varios clientes (D-217): en la hoja una ficha por cliente (avatar, nombre y ×) y «+ Cliente» con Mensuales, Esporádicos y «Nuevo esporádico»; sin clientes, «Sin cliente»; añadir y quitar, un paso de ⌘Z cada uno; la sesión sale una vez en Avisos y en la Lista, con los dos nombres y el avatar del primero con «+N», en el filtro de cada uno y en la ficha del esporádico; el bloque mensual sigue contando tareas; «Borrar esporádico» apagado con una sesión compartida; «/tarea» toma los dos (al día a propósito, D-874); «Pasar a mensual» cambia solo su parte; un archivo v16 entra con su cliente en la lista', async () => {
    await tablero([pub(1)]); await sinTareas();
    let nuevo = null;
    try {
      await paginaAbierta(); await seListo();
      const P = M.personal._p, now = new Date(M._in.ahora()).toISOString(), hoy = M._in.hoy(), nom = M._in.CL.find(c => c.id === CLIENTE).name;
      const e = { id: 'esds1', tipo: 'esporadico', txt: 'Estudio Norte', creada: now, at: now };
      await P.hacer([{ id: e.id, despues: e }]);
      const s = await M.sesiones._test.crear({ txt: 'Compartida', clase: 'foto', fecha: hoy, hora: '17:00' });
      igual((await seRec(s.id)).clientes, [], 'una sesión nueva sin su lista de clientes');
      await seAbrir(s.id);
      igual(dsTxt('[data-hj="cli-mas"]'), 'Sin cliente', 'sin clientes no dice «Sin cliente»');
      let mas = seQ('[data-hj="cli-mas"]');
      ok([...mas.options].some(o => o.value === CLIENTE) && [...mas.options].some(o => o.value === e.id) && mas.querySelector('optgroup[label="Esporádicos"]') && mas.querySelector('option[data-accion="nuevo"]'), 'el desplegable sin mensuales, esporádicos o «Nuevo esporádico»');
      await dsElige(CLIENTE); igual((await seRec(s.id)).clientes, [CLIENTE], 'el primer cliente');
      await dsElige(e.id); igual((await seRec(s.id)).clientes, [CLIENTE, e.id], 'el segundo cliente');
      igual(qa('.pp-ov:not(.sale) [data-hj="cli-x"]').map(b => b.dataset.c), [CLIENTE, e.id], 'una ficha por cliente');
      ok(seHoja().querySelectorAll('.pp-hj-cl .pp-ava').length === 2 && /Estudio Norte/.test(seQ('.pp-hj-meta').textContent), 'las fichas sin avatar o nombre');
      igual(dsTxt('[data-hj="cli-mas"]'), 'Cliente', '«+ Cliente» no dice «Cliente»');
      mas = seQ('[data-hj="cli-mas"]'); ok(![...mas.options].some(o => o.value === CLIENTE || o.value === e.id), 'el desplegable ofrece los que ya están');
      ok(!('cliente' in (await seRec(s.id))), 'la sesión guarda aún «cliente»');
      await M.personal.deshacer(); await espera(120); igual((await seRec(s.id)).clientes, [CLIENTE], '⌘Z no quita el segundo');
      await M.personal.rehacer(); await espera(120); igual((await seRec(s.id)).clientes, [CLIENTE, e.id], '⇧⌘Z no lo devuelve');
      seQ(`[data-hj="cli-x"][data-c="${e.id}"]`).click(); await espera(150); igual((await seRec(s.id)).clientes, [CLIENTE], 'la × no lo quita');
      await M.personal.deshacer(); await espera(120); igual((await seRec(s.id)).clientes, [CLIENTE, e.id], '⌘Z no devuelve al quitado');
      // «/tarea» en un texto de la sesión: sus clientes, todos (al día a propósito, D-874: antes, el primero)
      P.comando('tarea', { texto: '', a: 0, b: 0, quitar: () => {} }, 'ap:orden'); await espera(80);
      const bo = [...P.TK.values()].find(k => k._b); ok(bo && bo.cliente === CLIENTE && json(bo.clientes) === json([CLIENTE, e.id]) && bo.fecha === hoy, '«/tarea» no toma sus dos clientes: ' + json(bo && { c: bo.cliente, l: bo.clientes, f: bo.fecha }));
      P.cerrarCard(true);
      // Avisos y Lista: una vez, con los dos nombres; el avatar del primero con «+1»
      await M.personal.set({ avTareas: true, vista: 'lista', plg: { tareas: false, clientes: false, avisos: false } }); await espera(80);
      const av = qa(`.pp-av[data-tid="${s.id}"]`); igual(av.length, 1, 'la sesión no sale una vez en Avisos');
      ok(av[0] && av[0].textContent.includes(nom + ' · Estudio Norte'), 'Avisos sin los dos nombres: ' + (av[0] && av[0].textContent));
      const li = qa(`.pp-tk[data-tid="${s.id}"]`); igual(li.length, 1, 'la sesión no sale una vez en la Lista');
      ok(li[0] && li[0].querySelector('.pp-tqn').textContent === nom + ' · Estudio Norte' && li[0].querySelector('.pp-tqn').title === nom + ' · Estudio Norte', 'la Lista: los dos nombres debajo (al día a propósito, D-877)');
      // el filtro: cada uno la ve; el bloque mensual sigue sin contarla
      ok(q(`.pp-tc[data-c="${CLIENTE}"]`) && q(`.pp-tc[data-c="${e.id}"]`), 'el filtro sin sus dos clientes');
      for (const c of [CLIENTE, e.id]) { await M.personal.set({ tcli: c }); await espera(40); igual(qa(`.pp-tk[data-tid="${s.id}"]`).length, 1, 'el filtro de ' + c + ' no la enseña'); }
      await M.personal.set({ tcli: null, avTareas: false });
      const bq = q(`.tj[data-c="${CLIENTE}"]`); ok(bq && !/tarea|sesi/i.test(bq.textContent), 'la tarjeta del mensual cuenta la sesión');
      // el esporádico: su ficha la enseña y «Borrar esporádico» sigue apagado
      ok(P.menuEsp(e.id)[0][3] === true, '«Borrar esporádico» encendido con una sesión compartida');
      P.abrirCard(e.id); await espera(80);
      const fi = q('.pp .pp-ep'); ok(fi && /Compartida/.test(fi.textContent), 'la página del esporádico no enseña la sesión');   // su página desde la 4.60 (D-377, a propósito)
      // un archivo v16: la sesión entra con su cliente en la lista
      P.cerrarCard(true);
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
      d.v = 16; const sx = d.tareas.find(k => k.id === s.id); delete sx.clientes; sx.cliente = e.id; sx.at = new Date(Date.parse(now) + 6e4).toISOString();
      const x = await M.importData(new W.Blob([JSON.stringify(d)], { type: 'application/json' }), { confirm: false }); ok(!x || !x.error, 'importar un v16 falla: ' + json(x));
      const si = await seRec(s.id); igual([si.clientes, 'cliente' in si], [[e.id], false], 'un v16 no entra con su cliente en la lista');
      await P.cambiar(s.id, y => { y.clientes = [CLIENTE, e.id]; return y; });
      // «Pasar a mensual»: solo su parte
      P.abrirCard(e.id); await espera(80); q('[data-pp="ep-mas"]').click(); await espera(40); q('.pp-menu button[data-a="pasar"]').click(); await espera(40); q('[data-pp-pasar]').click();
      await hasta(() => M._in.CL.some(c => c.name === 'Estudio Norte'), 4000, 'el cliente nuevo');
      nuevo = M._in.CL.find(c => c.name === 'Estudio Norte').id; await espera(200);
      igual((await seRec(s.id)).clientes, [CLIENTE, nuevo], '«Pasar a mensual» no cambia solo su parte');
    } finally { paginaCerrada(); await sinTareas(); if (nuevo) await M.removeClient(nuevo).catch(() => {}); }
  });

  prueba('DS2', 'Fecha de fin (D-218): sin fin, la pieza como hoy y «– Fin» tras la hora al pasar; con hora, el fin es una hora después; sin hora, el día siguiente; la fecha de fin solo si es otro día; un fin antes del inicio no se acepta; mover el inicio (fecha, hora, «Reprogramar») conserva la duración; sin fecha no hay fin; la × lo quita; cada cambio, un paso de ⌘Z; con fin, «Mañana» el día antes, «Hoy» cada día y «Se ha pasado» desde el día siguiente al fin; en Semana y Mes una barra por sus días (D-632; hasta la 5.05, una ficha cada día) y en la Lista una vez con el intervalo; «Nueva sesión» lo pide bajo «Fecha y hora»', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      relojEn('2026-10-01T09:00:00+02:00');
      await paginaAbierta(); await seListo();
      const s = await M.sesiones._test.crear({ txt: 'Larga', clase: 'foto', fecha: '2026-10-05', hora: '10:30', cliente: CLIENTE });
      await seAbrir(s.id);
      ok(seQ('.pp-hj-fh [data-hj="fin"]') && /– Fin/.test(seQ('[data-hj="fin"]').textContent), 'sin «– Fin» tras la hora');
      ok(getComputedStyle(seQ('[data-hj="fin"]')).opacity === '0', '«– Fin» a la vista sin el ratón encima');
      ok(!seHoja().querySelector('[data-hj="fin-hora"], [data-hj="fin-fecha"]'), 'sin fin, la pieza no es como hoy');
      seQ('[data-hj="fin"]').click(); await espera(150);
      igual((await seRec(s.id)).fin, { fecha: '2026-10-05', hora: '11:30' }, 'con hora, el fin no es una hora después');
      ok(seQ('.pp-hj-ff').classList.contains('mismo') && seQ('[data-hj="fin-hora"]'), 'el mismo día, la fecha de fin a la vista');
      await M.personal.deshacer(); await espera(120); ok(!(await seRec(s.id)).fin, '⌘Z no quita el fin');
      await M.personal.rehacer(); await espera(120); ok((await seRec(s.id)).fin, '⇧⌘Z no lo devuelve');
      const pon = async (k, v) => { const i = seQ(`[data-hj="${k}"]`); i.value = v; i.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(150); };
      await pon('fin-hora', '09:00'); igual((await seRec(s.id)).fin, { fecha: '2026-10-05', hora: '11:30' }, 'un fin antes del inicio se acepta');
      igual(seQ('[data-hj="fin-hora"]').value, '11:30', 'el campo no vuelve al fin de antes');
      await pon('fin-fecha', '2026-10-06'); igual((await seRec(s.id)).fin, { fecha: '2026-10-06', hora: '11:30' }, 'el fin a otro día');
      ok(!seQ('.pp-hj-ff').classList.contains('mismo'), 'otro día, sin su fecha a la vista');
      await pon('fecha', '2026-10-07'); igual((await seRec(s.id)).fin, { fecha: '2026-10-08', hora: '11:30' }, 'mover la fecha no conserva la duración');
      await pon('hora', '12:00'); igual((await seRec(s.id)).fin, { fecha: '2026-10-08', hora: '13:00' }, 'mover la hora no conserva la duración');
      await M.personal.deshacer(); await espera(120); igual((await seRec(s.id)).fin, { fecha: '2026-10-08', hora: '11:30' }, '⌘Z de mover la hora');
      seQ('[data-hj="fin-x"]').click(); await espera(150); ok(!(await seRec(s.id)).fin, 'la × no quita el fin');
      await M.personal.deshacer(); await espera(120); ok((await seRec(s.id)).fin, '⌘Z no devuelve el fin quitado');
      await pon('fecha', ''); const sf = await seRec(s.id); ok(!sf.fecha && !sf.fin, 'sin fecha queda el fin'); ok(!seHoja().querySelector('[data-hj="fin"]'), '«– Fin» sin fecha');
      await M.personal.deshacer(); await espera(120); igual([(await seRec(s.id)).fecha, (await seRec(s.id)).fin], ['2026-10-07', { fecha: '2026-10-08', hora: '11:30' }], '⌘Z no devuelve fecha y fin');
      M.personal._p.cerrarCard(true);
      // sin hora: el día siguiente, sin hora de fin
      const t = await M.sesiones._test.crear({ txt: 'Sin hora', clase: 'foto', fecha: '2026-10-05' });
      await seAbrir(t.id); seQ('[data-hj="fin"]').click(); await espera(150);
      igual((await seRec(t.id)).fin, { fecha: '2026-10-06' }, 'sin hora, el fin no es el día siguiente'); ok(!seHoja().querySelector('[data-hj="fin-hora"]'), 'sin hora, el fin pide hora');
      M.personal._p.cerrarCard(true); await M.personal.borrar(t.id);
      // Avisos: «Mañana» el día antes, «Hoy» cada día, «Se ha pasado» desde el día siguiente al fin
      await M.personal.set({ avTareas: true, plg: { tareas: false, clientes: false, avisos: false }, vista: 'lista' });
      const en = async (dia, filtro) => { relojEn(dia + 'T09:00:00+02:00'); await M.personal.set({ filtro }); await M.personal.render(); await espera(60); return ppLineas(filtro === 'pasado' ? 'pasado' : 'hoy'); };
      ok((await en('2026-10-06', 'man')).includes(s.id), 'el día antes no sale en «Mañana»');
      ok((await en('2026-10-07', 'hoy')).includes(s.id), 'el primer día no sale en «Hoy»');
      ok((await en('2026-10-08', 'hoy')).includes(s.id), 'el último día no sale en «Hoy»');
      ok(!(await en('2026-10-08', 'pasado')).includes(s.id), 'el último día ya sale en «Se ha pasado»');
      ok((await en('2026-10-09', 'pasado')).includes(s.id), 'el día siguiente al fin no sale en «Se ha pasado»');
      // «Reprogramar» conserva la duración
      await M.personal.set({ filtro: null }); await espera(60);
      const rp = q(`.pp-av[data-tid="${s.id}"] [data-pp="reprog"]`); ok(rp, 'sin «Reprogramar»'); rp.click(); await espera(80);
      const a = M.controles.abierto(); a.de.value = '2026-10-12'; a.de.dispatchEvent(new W.Event('change', { bubbles: true })); M.controles.cerrar(); await espera(150);
      igual([(await seRec(s.id)).fecha, (await seRec(s.id)).fin], ['2026-10-12', { fecha: '2026-10-13', hora: '11:30' }], '«Reprogramar» no conserva la duración');
      // Semana y Mes, en cada día; la Lista, una vez con el intervalo
      relojEn('2026-10-12T09:00:00+02:00'); await M.personal.set({ avTareas: false, plg: { tareas: false, clientes: true, avisos: false }, vista: 'semana', tsem: 0 }); await espera(60);
      igual(qa(`.pp-fi[data-tid="${s.id}"]`).map(b => b.dataset.dias), ['2026-10-12,2026-10-13'], 'Semana: no es una barra por sus dos días (D-632, al día a propósito)');
      await M.personal.set({ vista: 'mes', tmes: 0 }); await espera(60); igual(qa(`.pp-mt[data-tid="${s.id}"]`).map(b => b.dataset.dias), ['2026-10-12,2026-10-13'], 'Mes: no es una barra por sus dos días (D-632, al día a propósito)');
      await M.personal.set({ vista: 'lista' }); await espera(60); const li = qa(`.pp-tk[data-tid="${s.id}"]`);
      ok(li.length === 1 && li[0].querySelector('.pp-tf').textContent.trim() === '10:30' && /10:30 – .+\s·\s11:30/.test(li[0].title), 'Lista: no sale una vez, con su hora y el intervalo en su título (D-371; al día a propósito: cada extremo con espacios duros, D-429): ' + (li[0] && li[0].textContent));
      // «Nueva sesión»: bajo «Fecha y hora»
      M.personal._p.EXT.sesion.nueva({ ctx: null, campo: 'nueva', desde: null }); await espera(80);
      ok(!q('.pp-ns-fin [data-ns="fin"]'), '«– Fin» sin fecha en «Nueva sesión»');
      const f = q('#pp-ns-fecha'); f.value = '2026-10-20'; f.dispatchEvent(new W.Event('change', { bubbles: true })); const h = q('#pp-ns-hora'); h.value = '10:00'; h.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(60);
      q('.pp-ns-fin [data-ns="fin"]').click(); await espera(60);
      const fh = q('.pp-ns-fin [data-ns="fin-hora"]'); ok(fh && fh.value === '11:00', '«– Fin» de «Nueva sesión» no pone una hora después'); fh.value = '13:00'; fh.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(60);
      q('form.pp-ns').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await espera(300);
      const nu = (await M.personal.tareas()).find(k => k.tipo === 'sesion' && k.fecha === '2026-10-20'); igual(nu && nu.fin, { fecha: '2026-10-20', hora: '13:00' }, '«Nueva sesión» no guarda el fin');
    } finally { paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('DS3', 'La sesión en el calendario (D-219): en el tablero de cada cliente mensual de la sesión, una barra por los días que dura (D-632; hasta la 5.05, un chip por día) (claqueta, nombre, la hora al principio, azul pizarra, sin punto de estado); sin fecha, sin cliente o solo con esporádicos, en ninguno; no cuenta en el total (sin Σ desde D-229) ni se arrastra; en «Vista cliente» solo con el ojo abierto; su clic abre la hoja encima del tablero sin la página personal y al cerrarla se vuelve al chip; en «Vista cliente» la hoja, fija en «Ver como el cliente», sin «⋯» y con solo el cliente de ese tablero; el calendario se pone al día al cambiar una sesión', async () => {
    await tablero([pub(1), pub(2, 'Reel', 9)]); await sinTareas();
    const raiz = M._in.root();
    try {
      await paginaAbierta(); await seListo();
      const P = M.personal._p, now = new Date(M._in.ahora()).toISOString();
      const e = { id: 'esds3', tipo: 'esporadico', txt: 'Villa de prueba', creada: now, at: now }; await P.hacer([{ id: e.id, despues: e }]);
      const d1 = MES + '-06', d2 = MES + '-07';
      const s1 = await M.sesiones._test.crear({ txt: 'Rodaje largo', clase: 'video', fecha: d1, hora: '10:30', fin: { fecha: d2, hora: '18:00' }, clientes: [CLIENTE, e.id] });
      const s2 = await M.sesiones._test.crear({ txt: 'Oculta', clase: 'foto', fecha: MES + '-12', clientes: [CLIENTE], visible: false });
      const s3 = await M.sesiones._test.crear({ txt: 'Sin fecha', clase: 'foto', clientes: [CLIENTE] });
      const s4 = await M.sesiones._test.crear({ txt: 'Solo esporádico', clase: 'foto', fecha: MES + '-13', clientes: [e.id] });
      const s5 = await M.sesiones._test.crear({ txt: 'Sin cliente', clase: 'foto', fecha: MES + '-14' });
      paginaCerrada(); M._in.render(); await espera(60);
      await hasta(() => qa('.side > .cal .chip[data-ses]').length >= 2, 4000, 'los chips de las sesiones');
      const cs = id => qa(`.side > .cal .chip[data-ses="${id}"]`);
      igual([cs(s1.id).length, cs(s2.id).length, cs(s3.id).length, cs(s4.id).length, cs(s5.id).length], [1, 1, 0, 0, 0], 'los chips de cada sesión');
      igual(cs(s1.id).map(c => c.classList.contains('cbar') && c.dataset.dias), [d1 + ',' + d2], 'no es una barra por los días que dura (D-632, al día a propósito)');
      const c1 = cs(s1.id)[0];
      ok(c1.classList.contains('ty-ses') && c1.querySelector('svg.cses') && !c1.querySelector('.edot, .eico, .cmk') && /Rodaje largo/.test(c1.textContent), 'el chip sin claqueta, nombre o con punto de estado');
      igual([c1.querySelector('.ct') && c1.querySelector('.ct').textContent, c1.querySelectorAll('.ct').length], ['10:30', 1], 'la hora, una vez, al principio');
      const bg = getComputedStyle(c1).backgroundColor; ok(bg !== getComputedStyle(q('.side > .cal .chip[data-slot]')).backgroundColor && /220, 228, 238|39, 50, 63/.test(bg), 'el chip sin su azul pizarra: ' + bg);
      // no cuenta: el total solo las publicaciones (sin Σ, D-229); no se arrastra
      igual(q('.side > .cal .ctot b').textContent, '2', 'el total cuenta las sesiones');   // sin Σ (D-229)
      const r0 = c1.getBoundingClientRect(), pe = (t, el, x, y) => el.dispatchEvent(new W.PointerEvent(t, { bubbles: true, clientX: x, clientY: y, pointerId: 9, button: 0, pointerType: 'mouse' }));
      pe('pointerdown', c1, r0.left + 5, r0.top + 5); pe('pointermove', q('.side > .cal'), r0.left + 80, r0.top + 70); ok(!q('.cghost'), 'el chip de la sesión se arrastra'); pe('pointerup', q('.side > .cal'), r0.left + 80, r0.top + 70); await espera(450);
      // su clic: la hoja encima del tablero, sin la página; al cerrarla, el chip
      cs(s1.id)[0].click(); await hasta(() => seHoja(), 3000, 'la hoja');
      ok(!M.personal.abierta() && raiz.classList.contains('pp-card-on') && q('.feed').offsetParent !== null, 'la hoja no se abre encima del tablero');
      ok(seQ('[data-hj="vista"]') && seQ('[data-hj="mas"]') && seHoja().querySelectorAll('.pp-hj-cl').length === 2, 'en tu calendario, la hoja no es la de siempre');
      // un cambio: la hoja y el calendario se ponen al día
      await P.cambiar(s1.id, x => { x.txt = 'Rodaje de dos días'; return x; }); P.pintar(); await espera(120);
      ok(/Rodaje de dos días/.test(seQ('.pp-hj-nom').textContent), 'la hoja no se pone al día');
      await hasta(() => /Rodaje de dos días/.test((cs(s1.id)[0] || {}).textContent || ''), 3000, 'el chip al día');
      ppTecla('Escape'); await espera(250);
      ok(!seHoja() && !raiz.classList.contains('pp-card-on'), 'Esc no cierra la hoja encima del tablero');
      ok(D.activeElement && D.activeElement.matches && D.activeElement.matches(`.chip[data-ses="${s1.id}"]`), 'el foco no vuelve al chip');
      // Vista cliente: solo con el ojo abierto; la hoja fija en «Ver como el cliente»
      q('.clientToggle').click(); await espera(150);
      igual([cs(s1.id).length, cs(s2.id).length], [2, 0], 'en «Vista cliente» sale la sesión con el ojo cerrado');
      cs(s1.id)[0].click(); await hasta(() => seHoja(), 3000, 'la hoja en «Vista cliente»');
      ok(seHoja().classList.contains('vc') && !seHoja().querySelector('[data-hj="vista"], [data-hj="mas"], [data-hj="ojo"], .pp-ck'), 'en «Vista cliente» la hoja no está fija en «Ver como el cliente»');
      ok(!/Villa de prueba/.test(seHoja().textContent) && seHoja().textContent.includes(NOMBRE), 'en «Vista cliente» se nombra a otro cliente');
      ppTecla('Escape'); await espera(250); ok(!seHoja(), 'Esc no cierra la hoja de «Vista cliente»');
      q('.clientToggle').click(); await espera(150);
    } finally { if (raiz.classList.contains('client')) q('.clientToggle').click(); M.personal._p.cerrarCard(true); paginaCerrada(); await sinTareas(); }
  });

  prueba('DS4', 'Plantillas de equipo (D-220): la de serie se llama «Equipo completo» y va primera (también al importar un v16); encima de la barra, la fila de plantillas y «+ Guardar como plantilla»; elegir otra cambia la copia de la sesión y conserva lo marcado con el mismo nombre (un paso de ⌘Z); «+ Cosa» y la × tocan solo la sesión: un punto, «Guardar en …» y «Como plantilla nueva»; con más de 5, el desplegable; «Editar plantillas» las nombra, ordena, edita y borra (la de serie no) sin tocar las sesiones; MESA.material sigue sobre la de serie', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo(); await seLista();
      const P = M.personal._p, T = () => [...P.TK.values()].filter(t => t.tipo === 'material');
      igual(P.TK.get('material').txt, 'Equipo completo', 'la de serie no se llama «Equipo completo»');
      const r = await M.sesiones._test.crear({ txt: 'Con material', clase: 'fotovideo' });
      igual(seAp(r, 'material').material.plantilla, 'material', 'una sesión nueva no guarda su plantilla');
      await seAbrir(r.id);
      const fila = () => qa('.pp-hj [data-ap="material"] .pp-ma-pls button').map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : ''));
      igual(fila(), ['Equipo completo*'], 'la fila de plantillas');
      ok(seQ('[data-hj="mat-nueva"]') && /Guardar como plantilla/.test(seQ('[data-hj="mat-nueva"]').textContent), 'sin «+ Guardar como plantilla»');
      ok(seQ('.pp-ma-plr').compareDocumentPosition(seQ('.pp-ma-bar')) & 4, 'la fila no va encima de la barra');
      // «+ Guardar como plantilla»: su nombre en el diálogo de la Mesa; la sesión la toma; un paso de ⌘Z
      seQ('[data-hj="mat-nueva"]').click(); await espera(60);
      q('#pp-pl-n').value = 'equipo completo'; q('.pp-plf').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await espera(80);
      ok(!q('.pp-plf .ferr').hidden, 'acepta un nombre repetido');
      q('#pp-pl-n').value = 'Exterior'; q('.pp-plf').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await espera(200);
      const ex = T().find(t => t.txt === 'Exterior'); ok(ex && ex.lista.length === 7, 'no se guarda la plantilla nueva');
      igual(seAp(await seRec(r.id), 'material').material.plantilla, ex.id, 'la sesión no toma la plantilla nueva');
      igual(fila(), ['Equipo completo', 'Exterior*'], 'la fila tras guardar');
      // marcar, retocar: «+ Cosa» y la ×, solo en la sesión
      const fi = n => qa('.pp-hj [data-ap="material"] .pp-ma-c').find(b => b.textContent === n);
      fi('Cuerpo').click(); await espera(120);
      seQ('[data-hj="mat-mas"][data-fam="Luz"]').click(); await espera(60);
      const inp = seQ('[data-hj="mat-in"]'); inp.value = 'Rebotador'; naTecla(inp, 'Enter'); await espera(150);
      ok(fi('Rebotador'), '«+ Cosa» no pone la cosa'); ok(seHoja().querySelector('[data-hj="mat-in"]'), 'Intro no deja escribir otra');
      naTecla(seQ('[data-hj="mat-in"]'), 'Escape'); await espera(80);
      seQ('.pp-ma-w [data-hj="mat-x"][data-m="' + fi('Disparador').dataset.m + '"]').click(); await espera(150);
      let m = seAp(await seRec(r.id), 'material').material;
      igual([m.retocada, m.lista.some(x => x.nombre === 'Rebotador'), m.lista.some(x => x.nombre === 'Disparador')], [true, true, false], 'retocar la sesión');
      igual([T().find(t => t.id === ex.id).lista.length, P.TK.get('material').lista.length], [7, 7], 'retocar la sesión toca la plantilla');
      ok(seQ('.pp-ma-pls button.on .pp-ma-pt') && /Con cambios en esta sesión/.test(seQ('.pp-ma-cmb').textContent) && /Guardar en Exterior/.test(seQ('[data-hj="mat-en"]').textContent) && /Como plantilla nueva/.test(seQ('.pp-ma-cmb [data-hj="mat-nueva"]').textContent), 'con cambios: sin el punto, «Guardar en …» o «Como plantilla nueva»');
      await M.personal.deshacer(); await espera(120); ok(!seAp(await seRec(r.id), 'material').material.lista.some(x => x.nombre === 'Disparador') === false, '⌘Z no devuelve lo quitado');
      await M.personal.rehacer(); await espera(120);
      // «Guardar en Exterior»: la plantilla toma la lista de la sesión; un paso
      seQ('[data-hj="mat-en"]').click(); await espera(200);
      igual(T().find(t => t.id === ex.id).lista.map(x => x.nombre).sort(), ['Cuerpo', 'Foco', 'Luz de vídeo', 'Micro', 'Pie del foco', 'Rebotador', 'Revisar baterías'], '«Guardar en …» no guarda la lista de la sesión');
      ok(!seAp(await seRec(r.id), 'material').material.retocada && !seHoja().querySelector('.pp-ma-cmb'), 'tras guardar sigue con cambios');
      await M.personal.deshacer(); await espera(120); igual(T().find(t => t.id === ex.id).lista.length, 7, '⌘Z no devuelve la plantilla');
      ok(seAp(await seRec(r.id), 'material').material.retocada, '⌘Z no devuelve los cambios de la sesión'); await M.personal.rehacer(); await espera(120);
      // elegir otra: su lista; lo marcado con el mismo nombre sigue marcado; un paso de ⌘Z, sin pregunta
      qa('.pp-hj .pp-ma-pls button').find(b => /Equipo completo/.test(b.textContent)).click(); await espera(150);
      m = seAp(await seRec(r.id), 'material').material;
      igual([m.plantilla, m.lista.length, m.lista.filter(x => m.hechos.includes(x.id)).map(x => x.nombre), !!m.retocada, !q('.detail:not([hidden])')], ['material', 7, ['Cuerpo'], false, true], 'elegir otra plantilla');
      await M.personal.deshacer(); await espera(120); igual(seAp(await seRec(r.id), 'material').material.plantilla, ex.id, '⌘Z no devuelve la plantilla de antes');
      // más de 5: el desplegable de la Mesa
      const now = P.ahoraISO(); await P.hacer(['A', 'B', 'C', 'D'].map((n, i) => ({ id: 'mlds' + n, despues: { id: 'mlds' + n, tipo: 'material', txt: 'Plantilla ' + n, lista: [{ id: 'm' + n, nombre: 'Cosa ' + n, familia: 'Otros', tipo: 'ambas' }], orden: 10 + i, creada: now, at: now } })));
      P.pintar(); await espera(120);
      const sel = seQ('[data-hj="mat-plsel"]'); ok(sel && !seHoja().querySelector('.pp-ma-pls') && sel.options.length === 6 && sel.options[0].textContent === 'Equipo completo', 'con más de 5, sin el desplegable');
      sel.value = 'mldsB'; sel.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(150);
      igual(seAp(await seRec(r.id), 'material').material.plantilla, 'mldsB', 'el desplegable no elige');
      // «Editar plantillas»: nombrar, ordenar, borrar (la de serie no); las sesiones guardan su copia
      seQ('[data-hj="mas"]').click(); await espera(40); ok(qa('.pp-menu button').some(b => b.textContent === 'Editar plantillas'), 'el «⋯» sin «Editar plantillas»');
      q('.pp-menu [data-a="material"]').click(); await espera(80);
      const tabs = () => qa('.pp-mpl-tabs button').map(b => b.textContent);
      igual(tabs()[0], 'Equipo completo', 'la de serie no va primera'); ok(q('[data-ml="borrar"]') && (q('.pp-mpl-tabs button.on').textContent !== 'Equipo completo' || q('[data-ml="borrar"]').disabled), 'la de serie se borra');
      qa('.pp-mpl-tabs button')[0].click(); await espera(60); ok(q('[data-ml="borrar"]').disabled, 'la de serie se borra');
      q('.pp-mpl-n').value = 'Equipo de estudio';
      qa('.pp-mpl-tabs button').find(b => b.textContent === 'Plantilla B').click(); await espera(60);
      q('[data-ml="antes"]').click(); await espera(60); igual(tabs().slice(0, 4), ['Equipo de estudio', 'Exterior', 'Plantilla B', 'Plantilla A'], 'no se ordena o no conserva el nombre escrito');
      q('[data-ml="borrar"]').click(); await espera(60);
      q('form.pp-ml').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await espera(200);
      igual(T().sort((a, b) => (a.id === 'material' ? -1 : b.id === 'material' ? 1 : a.orden - b.orden)).map(t => t.txt), ['Equipo de estudio', 'Exterior', 'Plantilla A', 'Plantilla C', 'Plantilla D'], 'no se guardan nombre, orden y borrado');
      m = seAp(await seRec(r.id), 'material').material; igual([m.plantilla, m.lista.map(x => x.nombre)], ['mldsB', ['Cosa B']], 'borrar una plantilla toca la sesión');
      await M.personal.deshacer(); await espera(120); ok(T().some(t => t.id === 'mldsB') && P.TK.get('material').txt === 'Equipo completo', '⌘Z no devuelve las plantillas');
      // MESA.material sigue sobre la de serie
      igual((await M.material.ver()).length, 7, 'MESA.material.ver no lee la de serie');
      P.cerrarCard(true);
      // un v16: la lista de material se llama «Equipo completo»
      const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()); d.v = 16;
      const mr = d.tareas.find(t => t.id === 'material'); mr.txt = 'Material'; mr.at = new Date(Date.parse(now) + 6e4).toISOString(); d.tareas = d.tareas.filter(t => t.tipo !== 'material' || t.id === 'material');
      await sinTareas(); const x = await M.importData(new W.Blob([JSON.stringify(d)], { type: 'application/json' }), { confirm: false }); ok(!x || !x.error, 'importar un v16 falla: ' + json(x));
      igual((await M.personal.tareas()).find(t => t.id === 'material').txt, 'Equipo completo', 'un v16 no se llama «Equipo completo»');
      const d17 = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()); d17.tareas.push({ id: 'mlvacia', tipo: 'material', txt: ' ', lista: [] });
      const y = await M.importData(new W.Blob([JSON.stringify(d17)], { type: 'application/json' }), { confirm: false }); ok(y && y.error, 'un v17 con una plantilla sin nombre se importa');
    } finally { M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('DS5', '«Duplicar sesión» (D-221): en el «⋯» y el clic derecho de la hoja y en el clic derecho de su fila; copia entera (apartados y fotos, estas con ids nuevos en su almacén y en planos, grupos y tira); «Copia de …» sin fecha, hora, fin, clientes ni hecha, con el material sin marcar y de la misma plantilla; se abre su hoja; un paso de ⌘Z; borrar una foto de la copia no la quita de la otra', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo(); await seLista();
      const P = M.personal._p;
      const r = await M.sesiones._test.crear({ txt: 'Original', clase: 'fotovideo', fecha: '2026-10-06', hora: '10:00', fin: { fecha: '2026-10-07', hora: '12:00' }, clientes: [CLIENTE] });
      const f1 = 'tfds5a', f2 = 'tfds5b', blob = await (await foto('ds5.jpg', 900, 600)).arrayBuffer();
      for (const id of [f1, f2]) await M._in.idbPut('tfotos', id, { id, w: 900, h: 600, blob: new W.Blob([blob], { type: 'image/jpeg' }), mini: new W.Blob([blob], { type: 'image/jpeg' }), t: Date.now() });
      await P.cambiar(r.id, x => { x.hecha = new Date(M._in.ahora()).toISOString(); x.fotos = [{ id: f1, w: 900, h: 600 }, { id: f2, w: 900, h: 600 }];
        const mo = seAp(x, 'mood'); mo.grupos = [{ id: 'g1', nombre: 'Luz', modo: 'linea', fotos: [f1, f2] }];
        const pl = seAp(x, 'planos'); pl.pestanas[0].items = [{ id: 'i1', titulo: 'Plano', texto: 'Texto', fotos: [f2], enlaces: ['https://ejemplo.com'] }];
        const ma = seAp(x, 'material').material; ma.hechos = [ma.lista[0].id]; seAp(x, 'orden').texto = 'Uno\nDos'; return x; });
      await seAbrir(r.id);
      seQ('[data-hj="mas"]').click(); await espera(40);
      igual(qa('.pp-menu button').map(b => b.textContent), ['Quitar las fotos', 'Editar plantillas', 'Duplicar sesión', 'Eliminar sesión'], 'el «⋯» de la hoja');   // «Eliminar» desde D-385
      P.cerrarMenu();
      seQ('.pp-hj-cab').dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 120 })); await espera(40);
      ok(q('.pp-menu [data-a="duplicar"]'), 'el clic derecho de la hoja sin «Duplicar sesión»');
      q('.pp-menu [data-a="duplicar"]').click(); await hasta(async () => (await M.personal.tareas()).filter(k => k.tipo === 'sesion').length === 2, 4000, 'la copia');
      const L = await M.personal.tareas(), c = L.find(k => k.tipo === 'sesion' && k.id !== r.id), o = L.find(k => k.id === r.id);
      igual([c.txt, c.fecha, c.hora, c.fin, c.clientes, c.hecha], ['Copia de Original', undefined, undefined, undefined, [], undefined], 'la copia lleva fecha, hora, fin, clientes o hecha');
      const nf = c.fotos.map(f => f.id); ok(nf.length === 2 && !nf.includes(f1) && !nf.includes(f2), 'las fotos de la copia no tienen ids nuevos: ' + json(nf));
      igual([seAp(c, 'mood').grupos[0].fotos, seAp(c, 'planos').pestanas[0].items[0].fotos], [nf, [nf[1]]], 'los grupos y planos de la copia no apuntan a sus fotos');
      igual([seAp(c, 'orden').texto, seAp(c, 'planos').pestanas[0].items[0].enlaces, seAp(c, 'material').material.hechos, seAp(c, 'material').material.plantilla, seAp(c, 'material').material.lista.length], ['Uno\nDos', ['https://ejemplo.com'], [], 'material', 7], 'la copia no es entera o su material sigue marcado');
      for (const id of nf) { const t = await M._in.idbGet('tfotos', id); ok(t && t.blob && t.blob.size === blob.byteLength, 'la foto copiada no está en su almacén'); }
      igual([o.fotos.map(f => f.id), seAp(o, 'mood').grupos[0].fotos], [[f1, f2], [f1, f2]], 'la original cambia');
      ok(seHoja() && P.CARD.id === c.id, 'no se abre la hoja de la copia');
      ok(!JSON.stringify(c).includes('"blob"') && JSON.stringify(c).length < JSON.stringify(o).length + 200, 'la copia guarda las fotos dentro del registro');
      // borrar una foto de la copia no la quita de la original
      seQ('[data-hj="tira"]').click(); await espera(60);
      seQ(`.pp-hj-tira [data-f="${nf[0]}"]`).dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 200 })); await espera(40);
      q('.pp-menu [data-a="borrar"]').click(); await espera(150);
      igual([(await seRec(c.id)).fotos.length, (await seRec(r.id)).fotos.length], [1, 2], 'borrar una foto de la copia la quita de la otra');
      await M.personal.deshacer(); await espera(120);
      await M.personal.deshacer(); await espera(150); ok(!(await M.personal.tareas()).some(k => k.id === c.id), '⌘Z no quita la copia');
      P.cerrarCard(true);
      // el clic derecho de su fila
      await M.personal.set({ plg: { tareas: false, clientes: true, avisos: false }, vista: 'lista', ttodas: true, alcance: '1m' }); await espera(80);
      const fila = q(`.pp-tk[data-tid="${r.id}"]`); ok(fila, 'la sesión no sale en la Lista');
      fila.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 200 })); await espera(40);
      ok(q('.pp-menu [data-a="duplicar"]'), 'el clic derecho de la fila sin «Duplicar sesión»'); P.cerrarMenu();
    } finally { M._in.closeDetail(); paginaCerrada(); await sinTareas(); }
  });

  prueba('DS6', 'Arreglos de la revisión (lote B): tras «– Fin» el foco va a la hora de fin; «/tarea» en la hoja encima del tablero abre la tarea encima del tablero; con la hoja encima, el tablero no recibe el foco (inert); su ⌘Z no deshace un paso de la página oculta; Esc que la cierra no vacía la elección de Descargar; una sesión de varios días vencida no sale otra vez hoy en Semana; quitar la hora del inicio no deja un fin vacío; MESA.material.cargar con la página cerrada conserva el nombre de la de serie (D-217 a D-220)', async () => {
    await tablero([pub(1), pub(2, 'Foto', 9)]); await sinTareas();
    const raiz = M._in.root();
    try {
      relojEn('2026-10-01T09:00:00+02:00');
      await paginaAbierta(); await seListo(); await seLista();
      const P = M.personal._p, d1 = MES + '-06';
      const s = await M.sesiones._test.crear({ txt: 'Encima', clase: 'foto', fecha: d1, hora: '10:00', clientes: [CLIENTE] });
      await seAbrir(s.id); seQ('[data-hj="fin"]').click(); await espera(200);
      ok(D.activeElement && D.activeElement.closest && D.activeElement.closest('.mx-time') && D.activeElement.closest('.pp-hj-fh'), 'tras «– Fin» el foco no va a su hora');
      // quitar la hora del inicio con un fin el mismo día: sin fin
      const h = seQ('[data-hj="hora"]'); h.value = ''; h.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(150);
      ok(!(await seRec(s.id)).fin, 'quitar la hora deja un fin vacío');
      P.cerrarCard(true);
      // la de serie renombrada; con la página cerrada y su registro viejo en memoria, cargar conserva el nombre
      await P.cambiar('material', x => { x.txt = 'Mi equipo'; return x; });
      const tarea = await M.personal.tarea({ txt: 'Paso de la página' }); await M.personal.borrar(tarea.id);
      paginaCerrada(); M._in.render(); await espera(60);
      P.TK.set('material', { ...P.TK.get('material'), txt: 'Material' });   // lo que la pestaña tenía leído
      await M.material.cargar([{ nombre: 'Otra cosa', familia: 'Luz' }]);
      igual((await M.personal.tareas()).find(t => t.id === 'material').txt, 'Mi equipo', 'cargar con la página cerrada pisa el nombre de la de serie');
      // la hoja encima del tablero: el tablero inert; ⌘Z no toca la página oculta; Esc no vacía Descargar
      await hasta(() => q(`.side > .cal .chip[data-ses="${s.id}"]`), 4000, 'el chip');
      if (M.descargar && M.descargar.elegir) M.descargar.elegir(q('.feed .grid .cell[data-slot]').dataset.slot);
      const eleg0 = M.descargar && M.descargar.elegidas ? M.descargar.elegidas().length : null;
      q(`.side > .cal .chip[data-ses="${s.id}"]`).click(); await hasta(() => seHoja(), 3000, 'la hoja');
      ok(q('#mesa > .main').inert && q('#mesa > .bar').inert && q('#mesa > .appbar').inert, 'con la hoja encima, el tablero recibe el foco');
      ppTecla('z', { metaKey: true }); await espera(150);
      ok(!(await M.personal.tareas()).some(k => k.id === tarea.id), '⌘Z encima del tablero deshace un paso de la página oculta');
      ppTecla('Escape'); await espera(250); ok(!seHoja() && !q('#mesa > .main').inert, 'Esc no cierra la hoja o el tablero sigue inert');
      if (eleg0 != null) igual(M.descargar.elegidas().length, eleg0, 'Esc que cierra la hoja vacía la elección de Descargar');
      // «/tarea» en la hoja encima del tablero: la tarea, también encima
      q(`.side > .cal .chip[data-ses="${s.id}"]`).click(); await hasta(() => seHoja(), 3000, 'la hoja');
      P.comando('tarea', { texto: '', a: 0, b: 0, quitar: () => {} }, 'ap:orden'); await espera(120);
      ok(P.CARD && P.CARD.tablero && [...P.TK.values()].some(k => k._b) && raiz.classList.contains('pp-card-on'), '«/tarea» encima del tablero no abre la tarea');
      P.cerrarCard(true); await espera(80);
      // Semana: una sesión de varios días vencida, en sus días y no otra vez hoy
      const v = await M.sesiones._test.crear({ txt: 'Vencida larga', clase: 'foto', fecha: '2026-09-28', fin: { fecha: '2026-09-29' }, clientes: [CLIENTE] });
      await paginaAbierta(); await M.personal.set({ plg: { tareas: false, clientes: true, avisos: false }, vista: 'semana', tsem: 0 }); await espera(80);
      igual(qa(`.pp-fi[data-tid="${v.id}"]`).map(f => f.dataset.dias), ['2026-09-28,2026-09-29'], 'la vencida de varios días sale otra vez hoy (en sus días, su barra: D-632, al día a propósito)');
    } finally { M.personal._p.cerrarCard(true); paginaCerrada(); relojVuelve(); await sinTareas(); }
  });

  prueba('DS7', 'Arreglos de la revisión de dibujo (lote B): «– Fin» guarda su sitio y solo cambia su opacidad (nada se mueve al pasar); la × de una ficha de material es una insignia en su esquina (la ficha no se ensancha); «+ Cliente», «– Fin» y «+ Guardar como plantilla» con --acc-ink; lo que pasa a otra fila va siempre a la derecha; en «Vista cliente» las piezas sin sangría; «Nueva sesión» sin hueco bajo «Fecha y hora»; «Reducir movimiento» cubre las pulsaciones nuevas; «Antes» y «Después» con palabras en «Editar plantillas» (D-217 a D-220)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo(); await seLista();
      const s = await M.sesiones._test.crear({ txt: 'Dibujo', clase: 'foto', fecha: MES + '-06', hora: '10:00', clientes: [CLIENTE] });
      await seAbrir(s.id);
      const fin = seQ('[data-hj="fin"]'), cs = getComputedStyle(fin);
      ok(cs.opacity === '0' && cs.pointerEvents === 'none' && fin.getBoundingClientRect().width > 30, '«– Fin» no guarda su sitio: ' + fin.getBoundingClientRect().width);
      ok(!/max-width/.test(cs.transitionProperty), '«– Fin» anima su ancho');
      const acc = getComputedStyle(seQ('.pp-hj-clmas')).getPropertyValue('--acc-ink').trim(), rgb = h => { const d = W.document.createElement('i'); d.style.color = h; W.document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; };
      igual([cs.color, getComputedStyle(seQ('.pp-hj-clmas.con .mx-sel')).color], [rgb(acc), rgb(acc)], '«– Fin» o «+ Cliente» sin --acc-ink');
      ok(getComputedStyle(seQ('.pp-hj-meta > .pp-hj-sp')).display === 'none' && getComputedStyle(seQ('.pp-hj-meta > .pp-hj-vc')).marginLeft !== '0px', 'lo que pasa a otra fila no va a la derecha');
      // la × de una ficha: insignia en su esquina, la ficha no se ensancha
      const x = seQ('[data-ap="material"] .pp-ma-x'), xs = getComputedStyle(x);
      ok(parseFloat(xs.top) < 0 && parseFloat(xs.right) < 0, 'la × no va en la esquina');
      const reglas = [...W.document.styleSheets].flatMap(h => { try { return [...h.cssRules].map(r => r.cssText); } catch (e) { return []; } }).join('\n');
      ok(!/\.pp-ma-w:hover \.pp-ma-c/.test(reglas), 'la ficha se ensancha al pasar');
      ok(/prefers-reduced-motion[\s\S]*\.pp-hj-fin:active[\s\S]*\.pp-ma-x:active/.test(reglas), '«Reducir movimiento» no cubre las pulsaciones nuevas');
      ok(getComputedStyle(seQ('[data-ap="material"] .pp-ma-plr .pp-cmas')).color === rgb(acc), '«+ Guardar como plantilla» sin --acc-ink');
      // «Editar plantillas»: «Antes» y «Después» con palabras
      seQ('[data-hj="mas"]').click(); await espera(40); q('.pp-menu [data-a="material"]').click(); await espera(80);
      igual(qa('.pp-mpl-b').map(b => b.textContent), ['Antes', 'Después'], '«Antes» y «Después» sin palabras'); M._in.closeDetail(); await espera(60);
      M.personal._p.cerrarCard(true);
      // «Nueva sesión» sin fecha: sin hueco bajo «Fecha y hora»
      M.personal._p.EXT.sesion.nueva({ ctx: null, campo: 'nueva', desde: null }); await espera(80);
      ok(getComputedStyle(q('.pp-ns-fin')).display === 'none', '«Nueva sesión» deja un hueco bajo «Fecha y hora»'); M._in.closeDetail(); await espera(60);
      // «Vista cliente»: las piezas sin sangría
      paginaCerrada(); M._in.render(); q('.clientToggle').click(); await espera(150);
      await M.personal.abrirSesion(s.id, { vc: true, cli: CLIENTE }); await espera(150);
      igual(getComputedStyle(seQ('.pp-hj-meta')).marginLeft, '0px', 'en «Vista cliente» las piezas van sangradas');
      M.personal._p.cerrarCard(true); q('.clientToggle').click(); await espera(100);
    } finally { if (M._in.root().classList.contains('client')) q('.clientToggle').click(); M._in.closeDetail(); M.personal._p.cerrarCard(true); paginaCerrada(); await sinTareas(); }
  });

  prueba('DS8', 'Segunda ronda de la revisión (lote B): una tarea abierta encima del tablero con «/tarea» se guarda mientras se escribe, como en la página (D-219)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const P = M.personal._p, s = await M.sesiones._test.crear({ txt: 'Con tarea', clase: 'foto', fecha: MES + '-06', clientes: [CLIENTE] });
      paginaCerrada(); M._in.render(); await espera(60);
      await M.personal.abrirSesion(s.id, {}); await espera(120); ok(seHoja() && P.CARD.tablero, 'la hoja no se abre encima del tablero');
      P.comando('tarea', { texto: '', a: 0, b: 0, quitar: () => {} }, 'ap:orden'); await espera(150);
      const ct = q('.pp-ov:not(.sale) [data-pp="ct"]'); ok(ct && P.CARD.tablero, 'la tarea no se abre encima del tablero');
      ct.textContent = 'Llamar al cliente'; ct.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      await hasta(async () => (await M.personal.tareas()).some(k => k.tipo === 'tarea' && k.txt === 'Llamar al cliente'), 3000, 'que se guarde mientras se escribe');
      ok(!P.CARD.cmdVolver, 'escrito el título, ⌘Z sigue volviendo a la hoja');
    } finally { M.personal._p.cerrarCard(true); paginaCerrada(); await sinTareas(); }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
