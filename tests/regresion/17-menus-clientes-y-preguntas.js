'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  prueba('BD1', 'Bajar fotos de la bandeja (D-281): con fotos elegidas con ⌘+clic, «Descargar N» en su cabecera y «Descargar N fotos» arriba de su clic derecho (N cuenta también las fotos de las carpetas elegidas y sus subcarpetas); una foto sale tal cual (su nombre y sus bytes), dos o más en un ZIP «cliente-bandeja-AAAA-MM-DD.zip» con las carpetas elegidas dentro como carpetas; sin nada elegido, nada; en la bandeja del editor, no', async () => {
    await tablero([pub(1)]);
    const fs = [await foto('bd-a.jpg', 900, 1100, '#7a4a3c'), await foto('bd-b.jpg', 1000, 800, '#3c6a7a'), await foto('bd-c.jpg', 800, 800, '#5a7a3c'), await foto('bd-d.jpg', 700, 900, '#6a3c7a'), await foto('bd-e.jpg', 600, 600, '#2c4a3c')];
    const ids = await M.addFiles(fs); ok(ids.length === 5, 'no entraron las fotos: ' + json(ids));
    const id = n => ids[fs.findIndex(f => f.name === n)];   // addFiles ordena por nombre
    const t1 = M.crearCarpeta('Terraza'), t2 = M.crearCarpeta('Detalle', t1.id);
    M._in.trayMover({ files: [id('bd-b.jpg')] }, t1.id); M._in.trayMover({ files: [id('bd-c.jpg')] }, t2.id);
    await espera(150);
    const boton = () => q('.side > .tray .trayhead [data-act="tdescargar"]');
    const it = n => q(`.side > .tray .titem[data-file="${id(n)}"]`);
    await hasta(() => it('bd-a.jpg') && it('bd-d.jpg'), 4000, 'las fotos en la bandeja');
    ok(!boton() || boton().hidden, 'sin nada elegido sale «Descargar»');
    a43Cmd(it('bd-a.jpg')); await espera(40);
    ok(boton() && !boton().hidden && /^Descargar 1$/.test(boton().textContent.trim()), '«Descargar 1» no sale: ' + json(boton() && boton().textContent));
    // una foto: su archivo, tal cual
    let r = await conDescarga(async cap => { boton().click(); await hasta(() => cap(), 8000, 'la descarga de una foto'); });
    igual(r.name, 'bd-a.jpg', 'el nombre de una foto sola');
    ok(await a43Bytes(r.blob, fs[0]), 'la foto sola no sale con sus mismos bytes');
    ok(it('bd-a.jpg').classList.contains('elegida'), 'tras bajarla, se pierde lo elegido');
    // una carpeta (con su subcarpeta) y otra foto: 4 fotos en un ZIP, la carpeta dentro como carpeta
    a43Cmd(q(`.side > .tray .tcarpeta[data-id="${t1.id}"]`)); a43Cmd(it('bd-d.jpg')); await espera(40);
    ok(/^Descargar 4$/.test(boton().textContent.trim()), 'N no cuenta las fotos de la carpeta y su subcarpeta: ' + json(boton().textContent));
    ok(a43Ctx(it('bd-d.jpg')), 'el clic derecho en una elegida es el del navegador');
    ok(a43Items()[0] === 'Descargar 4 fotos', 'el clic derecho no empieza por «Descargar 4 fotos»: ' + json(a43Items()));
    r = await conDescarga(async cap => { a43Elige('Descargar 4 fotos'); await hasta(() => cap(), 15000, 'el ZIP'); });
    igual(r.name, `cliente-de-prueba-bandeja-${M._in.hoy()}.zip`, 'el nombre del ZIP');
    const z = await leerZip(r.blob), nombres = z.map(e => e.name).sort();
    igual(nombres, ['Terraza/Detalle/bd-c.jpg', 'Terraza/bd-b.jpg', 'bd-a.jpg', 'bd-d.jpg'], 'lo que lleva el ZIP');
    for (const e of z) ok(await a43Bytes(new W.Blob([e.data]), fs.find(f => f.name === e.name.split('/').pop())), e.name + ' no va tal cual');
    // más de 4 GB: un aviso que pide menos fotos, nada baja
    const sz = [M.files[id('bd-a.jpg')].size, M.files[id('bd-d.jpg')].size];
    M.files[id('bd-a.jpg')].size = 3e9; M.files[id('bd-d.jpg')].size = 2e9;
    try {
      r = await conDescarga(async () => { boton().click(); await espera(400); });
      ok(!r, 'con más de 4 GB baja algo');
      ok(qa('.toast').some(t => /elige menos fotos/.test(t.textContent)), 'con más de 4 GB no avisa: ' + json(qa('.toast').map(t => t.textContent)));
    } finally { M.files[id('bd-a.jpg')].size = sz[0]; M.files[id('bd-d.jpg')].size = sz[1]; }
    // el clic derecho en una que no está elegida: lo de siempre, sin «Descargar»
    a43Ctx(it('bd-e.jpg')); ok(!a43Items().some(t => /Descargar/.test(t)), 'una foto sin elegir ofrece descargar lo elegido'); tecla('Escape'); await espera(20);
    // la bandeja plegada no enseña «Descargar N»
    q('.side > .tray .tfold').click(); await espera(400);
    ok(W.getComputedStyle(boton()).display === 'none', 'con la bandeja plegada sigue «Descargar N»');
    q('.side > .tray .tfold').click(); await espera(400);
    // nada elegido: un clic sin ⌘ lo suelta y el botón se va
    q('.side > .tray .tbody').click(); await espera(40);
    ok(!boton() || boton().hidden, 'sin nada elegido sigue «Descargar»');
    // la bandeja del editor no baja nada
    await abrirEditor('r1');
    const ph = await hasta(() => q('.lb-tray .lb-tph[data-f]'), 4000, 'la bandeja del editor');
    a43Cmd(ph); await espera(40);
    ok(!q('.lb-tray [data-act="tdescargar"]'), 'la bandeja del editor lleva «Descargar»');
    if (a43Ctx(ph)) { ok(!(a43Items() || []).some(t => /Descargar/.test(t)), 'el clic derecho del editor ofrece descargar'); tecla('Escape'); }
    M.libre.cerrar(); await espera(60);
  });

  // una foto de esta Mesa pasa a tener aquí solo su copia, y su original donde no llega
  const orMarca = async (id, w, h) => { const r = await M._in.idbGet('files', id), copia = { w, h, ref: { __blob: 'pendiente', sha256: 'ab'.repeat(32), tam: 25000000, tipo: 'image/jpeg', ruta: 'files/' + '0'.repeat(64) + '.jpg' } }; await M._in.diario.sinDiario('files', 'readwrite', s => s.put({ ...r, copia }, id)); M.files[id].copia = { w, h }; };
  prueba('BD2', 'Bajar de la bandeja una foto de la que aquí solo está la copia de la nube y su original no llega (D-281, D-1095): una pregunta corta con el porqué · «Bajar la copia» · «Parar»; «Parar» no baja nada y «Bajar la copia» baja la copia', async () => {
    await tablero([pub(1)]);
    const fs = [await foto('bd2-a.jpg', 900, 1100, '#7a4a3c'), await foto('bd2-b.jpg', 1000, 800, '#3c6a7a')];
    const ids = await M.addFiles(fs);
    const it = f => q(`.side > .tray .titem[data-file="${f}"]`);
    await hasta(() => it(ids[0]) && it(ids[1]), 4000, 'las fotos en la bandeja');
    await orMarca(ids[1], 1000, 800);
    try {
      a43Cmd(it(ids[0])); a43Cmd(it(ids[1])); await espera(40);
      const boton = q('.side > .tray .trayhead [data-act="tdescargar"]');
      let r = await conDescarga(async () => { boton.click(); await hasta(() => dialogo(), 6000, 'la pregunta'); });
      ok(!r, 'baja sin preguntar por la copia');
      const d = dialogo(); ok(d && /No ha llegado el original de «bd2-b\.jpg»: este navegador no está conectado a la nube\./.test(d.textContent), 'no pregunta por la copia: ' + json(d && d.textContent));
      igual([...d.querySelectorAll('.amode button')].map(b => b.querySelector('b').textContent), ['Bajar la copia', 'Parar'], 'las respuestas');
      ok(D.activeElement === d.querySelector('.amode button'), 'el foco no entra en la pregunta');
      d.querySelector('.amode button:last-child').click(); await espera(300);
      ok(!dialogo(), '«Parar» deja la pregunta');
      r = await conDescarga(async () => { await espera(200); }); ok(!r, '«Parar» bajó algo');
      r = await conDescarga(async cap => { boton.click(); const d2 = await hasta(() => dialogo(), 2000, 'la pregunta'); d2.querySelector('.amode button').click(); await hasta(() => cap(), 8000, 'el ZIP'); });
      ok(r && /\.zip$/.test(r.name), '«Bajar la copia» no baja el ZIP');
    } finally { delete M.files[ids[1]].copia; }
  });


  prueba('FH1', 'Clic derecho en el feed (D-282): en una casilla o en el espacio del grid, «Abrir todas las notas» (apagada sin ninguna Nota, con su motivo en el título) y «+ Hueco»; ni el chip «+ Hueco» ni el icono de notas en la barra del mes; con 2 huecos, «+ Hueco» apagado con «máximo 2» a la derecha y su motivo; sobre un hueco, «Quitar hueco» arriba (con portada, «Quitar portada» y «Quitar hueco»)', async () => {
    await tablero([pub(1), pub(2), pub(3)]);
    ok(!q('.bar [data-act="addfiller"]') && !q('.bar .memobtn'), 'la barra del mes sigue con «+ Hueco» o con el icono de notas');
    ok(a43Ctx(celda('r1')), 'el clic derecho en una casilla es el del navegador');
    igual(a43Items(), ['·Abrir todas las notas', '+ Hueco'], 'el menú de una casilla, sin ninguna Nota');
    ok(/Nota/.test(a43Btns()[0].title), 'la apagada no dice su motivo: ' + json(a43Btns()[0].title));
    ok(D.activeElement === a43Btns()[1], 'el foco no va a la primera que hace algo');
    a43Elige('+ Hueco'); await espera(60);
    igual(M.status().fillers, 1, '«+ Hueco» no añadió un hueco'); ok(!a43Menu(), 'el menú sigue abierto');
    // en el espacio del grid, debajo de las casillas
    const feed = q('.feed'), fr = feed.getBoundingClientRect(), gr = q('.feed .grid').getBoundingClientRect();
    ok(a43Ctx(feed, fr.x + 20, Math.min(fr.bottom - 4, gr.bottom + 30)), 'el clic derecho en el espacio del grid es el del navegador');
    a43Elige('+ Hueco'); await espera(60); igual(M.status().fillers, 2, 'desde el espacio del grid no añadió un hueco');
    // con 2: apagado, «máximo 2» y su motivo; sobre un hueco, «Quitar hueco» arriba
    a43Ctx(q('.feed .cell.filler[data-filler="1"]'));
    igual(a43Items(), ['Quitar hueco', '·Abrir todas las notas', '·+ Hueco'], 'el menú de un hueco con 2');
    const mas = a43Btns()[2]; igual(mas.querySelector('.kb') && mas.querySelector('.kb').textContent, 'máximo 2', '«+ Hueco» apagado no dice «máximo 2»'); ok(/2 huecos/.test(mas.title), '«+ Hueco» apagado no dice su motivo');
    ok(a43Menu().querySelector('hr'), 'sin la raya entre lo del hueco y lo del feed');
    for (const tema of ['light', 'dark']) await enTema(tema, async () => { const c = a43Contraste(W.getComputedStyle(a43Menu().querySelector('hr')).backgroundColor, W.getComputedStyle(a43Menu()).backgroundColor); ok(c >= 1.5, `la raya del menú casi no se ve (${c.toFixed(2)}:1, ${tema})`); });
    { const ic = mas.querySelector('.i-mas').getBoundingClientRect(), tn = [...(mas.querySelector('.cpt') || mas).childNodes].find(n => n.nodeType === 3 && n.data.trim()), r = D.createRange(); r.selectNodeContents(tn); const tx = r.getBoundingClientRect(); ok(tx.left - ic.right < 10, `el «+» y «Hueco» no van juntos (${Math.round(tx.left - ic.right)} px entre los dos)`); }
    a43Elige('Quitar hueco'); await espera(60); igual(M.status().fillers, 1, '«Quitar hueco» no lo quitó');
    // con portada: «Quitar portada» y «Quitar hueco»
    const [f] = await M.addFiles([await foto('fh1-p.jpg', 1080, 1350, '#806040')]);
    await M._test.setPreview(0, f); await espera(60);
    a43Ctx(q('.feed .cell.filler[data-filler="0"]'));
    igual(a43Items().slice(0, 2), ['Quitar portada', 'Quitar hueco'], 'el menú de un hueco con portada');
    a43Elige('Quitar portada'); await espera(80);
    ok(!M.board().previews || !M.board().previews[0], '«Quitar portada» no la quitó'); igual(M.status().fillers, 1, '«Quitar portada» quitó el hueco');
    await M._test.setPreview(0, f); await espera(60);
    a43Ctx(q('.feed .cell.filler[data-filler="0"]')); a43Elige('Quitar hueco'); await espera(80);
    igual(M.status().fillers, 0, '«Quitar hueco» con portada no quitó el hueco');
    ok(M.board().tray.includes(f), 'la foto de la portada no volvió a la bandeja');
    await hasta(() => q(`.side > .tray .titem[data-file="${f}"]`), 2000, 'la foto de la portada dibujada en la bandeja');
    // con una Nota: abrir y cerrar todas
    M._test.setMemo('r2', 'FH1 nota'); await espera(60);
    a43Ctx(celda('r3')); a43Elige('Abrir todas las notas'); await espera(40);
    ok(q('#mesa').classList.contains('memos'), 'no abrió las notas');
    a43Ctx(celda('r3')); igual(a43Items()[0], 'Cerrar todas las notas', 'abiertas, no ofrece cerrarlas');
    a43Elige('Cerrar todas las notas'); await espera(40); ok(!q('#mesa').classList.contains('memos'), 'no cerró las notas');
  });

  prueba('FH2', 'El menú del feed con el teclado (D-282): el grid es una parada de Tab y ⇧F10 o la tecla de menú abren el menú sobre la primera casilla, con el foco dentro; ↑ ↓ lo recorren, Esc lo cierra y devuelve el foco al grid sin llegar al tablero; nada en «Vista cliente»', async () => {
    await tablero([pub(1), pub(2)]);
    const g = q('.feed .grid');
    igual(g.tabIndex, 0, 'el grid no es una parada de Tab'); igual(g.getAttribute('role'), 'group', 'el grid no dice qué es');
    g.focus(); tecla('F10', { shift: true, en: g }); await espera(30);
    ok(a43Menu(), '⇧F10 no abre el menú');
    const r1 = q('.feed .grid .cell').getBoundingClientRect(), mr = a43Menu().getBoundingClientRect();
    ok(mr.left >= r1.left - 1 && mr.left <= r1.right && mr.top >= r1.top - 1 && mr.top <= r1.bottom, 'el menú no sale sobre la primera casilla');
    ok(a43Menu().contains(D.activeElement), 'el foco no entra en el menú');
    tecla('ArrowDown', { en: D.activeElement }); ok(a43Menu().contains(D.activeElement), '↓ saca el foco del menú');
    let llego = false; const oy = e => { if (e.key === 'Escape') llego = true; }; W.addEventListener('keydown', oy);
    try { tecla('Escape', { en: D.activeElement }); await espera(20); } finally { W.removeEventListener('keydown', oy); }
    ok(!a43Menu(), 'Esc no lo cierra'); ok(D.activeElement === g, 'el foco no vuelve al grid'); ok(!llego, 'el Esc llegó al tablero');
    tecla('ContextMenu', { en: g }); await espera(20); ok(a43Menu(), 'la tecla de menú no lo abre'); tecla('Escape', { en: D.activeElement }); await espera(20);
    await vistaCliente(true);
    try {
      ok(!a43Ctx(celda('r1')) && !a43Menu(), 'en «Vista cliente» sale el menú del feed');
      ok(q('.feed .grid').tabIndex !== 0, 'en «Vista cliente» el grid es una parada de Tab');
    } finally { await vistaCliente(false); }
  });


  // listas en notas, «Detalles» y sesiones (escritura.js 1.1)
  const a43Linea = (el, n) => { const L = el.textContent.split('\n'); let o = 0; for (let i = 0; i < n; i++) o += L[i].length + 1; return o + L[n].length; };   // el final de la línea n
  const a43Caret = (el, n) => { el.focus(); el._esc.poner(a43Linea(el, n)); };
  prueba('LI1', 'Viñetas y números en terracota (D-283): leyendo, la viñeta en --acc-ink al 100 % y el número en --acc-ink y 600; en el post-it, #A0472F, también en oscuro; escribiendo, el resaltado solo cambia el color; cada pareja con su fondo, 4,5:1 o más en claro y en oscuro', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const t = await M.personal.tarea({ txt: 'LI1 tarea' }); await M.personal.render();
      await M.personal._p.cambiar(t.id, x => { x.detalles = '- uno\n1. dos'; return x; });
      { const cn = await naNota(); cn.textContent = '- uno\n1. dos'; cn.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(60); }
      ppLeer(); await espera(80);
      const css = (q('#mesa-es-css') || {}).textContent || '';
      ok(/::highlight\(pp-en\)\{color:var\(--acc-ink\)\}/.test(css), 'escribiendo, el número no va en --acc-ink');
      ok(!/::highlight\(pp-en\)\{[^}]*font-weight/.test(css), 'el resaltado cambia algo más que el color');
      ok(/\.pp-card\.nota ::highlight\(pp-en\)\{color:var\(--postit-marca\)\}/.test(css), 'escribiendo en el post-it, el número no va en --postit-marca');
      igual(W.getComputedStyle(q('#mesa')).getPropertyValue('--postit-marca').trim().toUpperCase(), '#A0472F', 'el terracota del post-it no es #A0472F');
      for (const tema of ['light', 'dark']) {
        await enTema(tema, async () => {
          const nu = q('.pp-card .pp-cn .pp-em.nu'), vi = q('.pp-card .pp-cn .pp-em.vi .pp-emk');
          const cn = W.getComputedStyle(nu), cv = W.getComputedStyle(vi, '::before');
          igual([cn.color, cn.fontWeight], ['rgb(160, 71, 47)', '600'], `el número del post-it (${tema})`);
          igual([cv.backgroundColor, cv.opacity], ['rgb(160, 71, 47)', '1'], `la viñeta del post-it (${tema})`);
          ok(a43Contraste(cn.color, a43Fondo(nu)) >= 4.5, `el número del post-it, ${a43Contraste(cn.color, a43Fondo(nu)).toFixed(2)}:1 (${tema})`);
        });
      }
      ppTecla('Escape'); await espera(200);
      ppRaton((await tdIr(t.id)).querySelector('.pt-dt'), 'click', 1); await espera(80);
      for (const tema of ['light', 'dark']) {
        await enTema(tema, async () => {
          const nu = q('.pp-card .pp-cd .pp-em.nu'), vi = q('.pp-card .pp-cd .pp-em.vi .pp-emk');
          ok(nu && vi, 'los «Detalles» no se leen con sus marcas');
          const acc = W.getComputedStyle(q('#mesa')).getPropertyValue('--acc-ink').trim(), cn = W.getComputedStyle(nu), cv = W.getComputedStyle(vi, '::before');
          const pr = D.createElement('i'); pr.style.color = acc; q('#mesa').append(pr); const accRgb = W.getComputedStyle(pr).color; pr.remove();
          igual([cn.color, cn.fontWeight], [accRgb, '600'], `el número de «Detalles» (${tema})`);
          igual([cv.backgroundColor, cv.opacity], [accRgb, '1'], `la viñeta de «Detalles» (${tema})`);
          ok(a43Contraste(cn.color, a43Fondo(nu)) >= 4.5, `el número de «Detalles», ${a43Contraste(cn.color, a43Fondo(nu)).toFixed(2)}:1 (${tema})`);
        });
      }
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('LI2', '«/.» crea una lista y «/-» un separador (D-283): el menú «/» con «.» ofrece «Lista» y con «-», solo «Separador»; el separador se guarda como «⸻» y se dibuja como una línea fina al escribir y al leer; «- » al principio sigue creando lista; «.» fuera del menú no convierte nada y un «---» que ya estaba en el texto se queda (al día a propósito: tecleado sí crea la barra, D-402)', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota('Plan');
      await naEscribe(cn, '\n/.'); igual(naMenu(), 'lista*', '«/.» no filtra «Lista»');
      ok(naTecla(cn, 'Enter'), 'Intro no usa «Lista»'); await espera(30);
      igual(cn.textContent, 'Plan\n- ', '«/.» no escribe una viñeta');
      await naEscribe(cn, 'uno\n\n/-'); igual(naMenu(), 'separador*', '«/-» no ofrece solo «Separador»');
      ok(naTecla(cn, 'Enter'), 'Intro no usa «Separador»'); await espera(30);
      igual(cn.textContent.replace(/\n+$/, '\n'), 'Plan\n- uno\n⸻\n', 'el separador no se guarda como «⸻» en su línea');   // al final, el navegador deja un salto de más para el cursor
      await espera(60);
      igual(ppCard().querySelectorAll('.pp-ecm.se').length, 1, 'escribiendo, el separador no se dibuja como una línea');
      igual(W.CSS.highlights.get('pp-es') ? W.CSS.highlights.get('pp-es').size : 0, 1, 'escribiendo, la raya «⸻» no se esconde');
      // ⌫ al principio de la línea de debajo lleva al separador y un segundo ⌫ lo quita entero, nunca pegado al texto (al día a propósito:
      // D-401 gana sobre el ⌫ de D-283, que lo quitaba al momento); escribir en su línea va a una nueva
      await naEscribe(cn, 'x'); a43Caret(cn, 3); cn._esc.poner(a43Linea(cn, 3) - 1); ok(naTecla(cn, 'Backspace'), '⌫ bajo el separador es el del navegador'); await espera(30);
      igual(cn.textContent.replace(/\n+$/, ''), 'Plan\n- uno\n⸻\nx', 'el primer ⌫ bajo el separador borra algo (D-401)');
      ok(naTecla(cn, 'Backspace'), '⌫ en el separador es el del navegador'); await espera(30);
      igual(cn.textContent.replace(/\n+$/, ''), 'Plan\n- uno\nx', 'el segundo ⌫ no quita el separador entero');
      cn._esc.poner(a43Linea(cn, 1)); D.execCommand('insertLineBreak'); await naEscribe(cn, '/-'); naTecla(cn, 'Enter'); await espera(30);
      a43Caret(cn, 2); { const ev = new W.InputEvent('beforeinput', { inputType: 'insertText', data: 'z', bubbles: true, cancelable: true }); cn.dispatchEvent(ev); if (!ev.defaultPrevented) D.execCommand('insertText', false, 'z'); } await espera(30);   // execCommand no lanza beforeinput: como el teclado
      igual(cn.textContent.split('\n').slice(0, 4), ['Plan', '- uno', '⸻', 'z'], 'escribir en la línea del separador lo rompe');
      cn.textContent = 'Plan\n- uno\n⸻\n---'; cn.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(40); naFin(cn);
      await naEscribe(cn, '\n- dos\n\n.punto');   // Intro en una viñeta vacía termina la lista
      ppLeer(); await espera(60);
      const L = qa('.pp-card .pp-cn .pp-el').map(x => x.className.replace('pp-el', '').trim() || '-');
      igual(L, ['-', 'vi', 'se', '-', 'vi', '-'], 'leyendo, las líneas');
      const se = q('.pp-card .pp-cn .pp-el.se'); ok(se.getAttribute('role') === 'separator' && !se.textContent.trim(), 'leyendo, el separador no es una línea sin texto');
      const h = se.getBoundingClientRect().height; ok(h > 0 && h < 24, 'leyendo, el separador no es una línea fina: ' + h);
      const k = (await M.personal.tareas()).find(x => x.tipo === 'nota');
      igual(k && k.txt, 'Plan\n- uno\n⸻\n---\n- dos\n.punto', 'lo guardado');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('LI3', 'Tab y los números (D-283): Tab mete 4 espacios y ⇧Tab vuelve al nivel de encima (también desde una sublista de antes, de 2); en una numerada, Tab la pone en 1 o sigue la sublista de encima y las de fuera siguen su cuenta, ⇧Tab la devuelve a la cuenta de fuera, Intro sigue la de su nivel; una lista que empieza por 5 sigue por 5; los números se reescriben en el texto', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota();
      const pon = async t => { cn.textContent = t; cn.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(40); };
      const tab = async (n, sh) => { a43Caret(cn, n); ok(naTecla(cn, 'Tab', { shiftKey: !!sh }), 'Tab en una lista sale del campo'); await espera(30); return cn.textContent; };
      await pon('1. a\n2. b\n3. c');
      igual(await tab(1), '1. a\n    1. b\n2. c', 'Tab en una numerada: 4 espacios, en 1, y la de fuera sigue su cuenta');
      igual(await tab(1, true), '1. a\n2. b\n3. c', '⇧Tab la devuelve a la cuenta de fuera');
      await pon('1. a\n    1. x\n2. b\n3. c');
      igual(await tab(2), '1. a\n    1. x\n    2. b\n2. c', 'Tab no sigue la sublista de encima');
      a43Caret(cn, 2); await naEscribe(cn, '\n');
      igual(cn.textContent, '1. a\n    1. x\n    2. b\n    3. \n2. c', 'Intro no sigue la cuenta de su nivel');
      await pon('1. a\n2. b\n3. c'); a43Caret(cn, 0); await naEscribe(cn, '\n');
      igual(cn.textContent, '1. a\n2. \n3. b\n4. c', 'Intro en medio no sigue la cuenta de las de detrás');
      D.execCommand('undo'); await espera(40);
      igual(cn.textContent, '1. a\n2. b\n3. c', 'Intro en medio no se deshace con un solo ⌘Z');
      await pon('1. a\n  1. x\n2. b');   // una sublista de antes, con 2 espacios
      igual(await tab(2), '1. a\n  1. x\n  2. b', 'Tab no se pone al nivel de la sublista de encima, de 2');
      igual(await tab(2, true), '1. a\n  1. x\n2. b', '⇧Tab no vuelve al nivel de encima');
      await pon('- a\n  - b');
      igual(await tab(1, true), '- a\n- b', '⇧Tab desde una sublista de 2 no vuelve');
      igual(await tab(1), '- a\n    - b', 'Tab no mete 4 espacios');
      await pon('5. a\n6. b\n7. c');
      igual(await tab(1), '5. a\n    1. b\n6. c', 'una lista que empieza por 5 no sigue por 5');
      igual(await tab(1, true), '5. a\n6. b\n7. c', '⇧Tab en una que empieza por 5');
      // ⇧Tab de la primera de una sublista: la siguiente pasa a ser la primera de la suya
      await pon('1. a\n    1. b\n    2. c\n2. d');
      igual(await tab(1, true), '1. a\n2. b\n    1. c\n3. d', '⇧Tab de la primera de una sublista');
      ppLeer(); await espera(60);
      igual(qa('.pp-card .pp-cn .pp-ei').map(x => x.textContent.length), [4], 'leyendo, la sangría no son sus 4 espacios');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('LI4', 'Las listas en el iPhone (D-283): un texto de una sesión se lee como en el Mac, la viñeta y el número en terracota (el número en 600) y el separador como una línea fina', async () => {   // al día a propósito (D-762): su sesión, en «Esta semana» («Más adelante»)
    const key = await tableroMovil(); await sinTareas();
    const id = 'ssli4listasenelmovil', ahora = new W.Date().toISOString(), c0 = M._in.CL[0].id;
    const S0 = { id, tipo: 'sesion', txt: 'Sesión LI4', fecha: '2026-11-24', cliente: c0, clientes: [c0], creada: ahora, at: ahora,
      sesion: { clase: 'fotovideo', visible: true, plantilla: 1, apartados: [{ id: 'orden', nombre: 'Orden', visible: true, texto: '- uno\n1. dos\n⸻\nfin' }] } };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put(S0, id); });
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          C.sv.escribirMac('tareas', id, S0);
          await M.movil.releer(); await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${id}"]`);
          clicCara(`#movil [data-a="tver"][data-id="${id}"]`);
          await hasta(() => W.document.querySelector('#movil .mv-ses-h h1'), 6000, 'la pantalla de la sesión');
          clicCara('#movil [data-a="sesap"][data-ap="orden"]'); await espera(80);
          const md = W.document.querySelector('#movil'), nu = md.querySelector('.mv-stx .pp-em.nu'), vi = md.querySelector('.mv-stx .pp-em.vi .pp-emk'), se = md.querySelector('.mv-stx .pp-el.se');
          ok(nu && vi && se, 'el texto no lleva sus marcas o el separador');
          const pr = W.document.createElement('i'); pr.style.color = W.getComputedStyle(md).getPropertyValue('--acc-ink').trim(); md.append(pr); const acc = W.getComputedStyle(pr).color; pr.remove();
          igual([W.getComputedStyle(nu).color, W.getComputedStyle(nu).fontWeight], [acc, '600'], 'el número en el iPhone');
          igual([W.getComputedStyle(vi, '::before').backgroundColor, W.getComputedStyle(vi, '::before').opacity], [acc, '1'], 'la viñeta en el iPhone');
          const h = se.getBoundingClientRect().height; ok(h > 0 && h < 24 && !se.textContent.trim(), 'el separador en el iPhone no es una línea fina: ' + h);
        } finally { await C.fin(); }
      });
    } finally { await sinTareas(); }
  });

  // la barra separadora: una sola regla, estar en ella (D-401)
  const xsT = el => el.textContent.replace(/\n+$/, '');   // al final, el navegador deja a veces un salto de más para el cursor
  async function xsPon(el, t, x) { el.textContent = t; el.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(40); el.focus(); if (x != null) el._esc.poner(x); await espera(40); }
  const xsCaret = el => { const c = el._esc.caret(); return c ? (c.a === c.b ? c.a : [c.a, c.b]) : null; };
  const xsCapa = el => el.parentNode.querySelector('.pp-ecapa');
  const xsMarcada = el => { const c = xsCapa(el); return [c ? c.querySelectorAll('.pp-ecm.se.on').length : 0, c ? c.querySelectorAll('.pp-ecm.pp-ecur').length : 0, el.hasAttribute('data-es-barra')]; };   // en la barra: [1, 1, true]
  async function xsFlecha(el, k) {   // una flecha como el teclado: si la Mesa no la frena, la mueve el navegador
    if (!naTecla(el, k)) W.getSelection().modify('move', k === 'ArrowLeft' || k === 'ArrowUp' ? 'backward' : 'forward', k === 'ArrowUp' || k === 'ArrowDown' ? 'line' : 'character');
    await espera(40);
  }
  const xsAntes = (el, inputType, data = null, dataTransfer = null) => { const ev = new W.InputEvent('beforeinput', { inputType, data, dataTransfer, bubbles: true, cancelable: true }); el.dispatchEvent(ev); return ev.defaultPrevented; };   // execCommand no lanza beforeinput: como un teclado sin teclas
  const xsColor = (en, v) => { const pr = W.document.createElement('span'); pr.style.color = v; en.append(pr); const c = W.getComputedStyle(pr).color; pr.remove(); return c; };
  // cómo se ve en la barra: la raya en terracota de 2 px, el cursor del campo oculto y el dibujado a la derecha de la raya, en su línea y dentro del campo
  function xsSeVe(el, raya0, que) {
    const capa = xsCapa(el), raya = capa.querySelector('.pp-ecm.se.on'), cur = capa.querySelector('.pp-ecm.pp-ecur'); ok(raya && cur, que + ': sin la raya marcada o el cursor');
    const bf = W.getComputedStyle(raya, '::before');
    igual([bf.backgroundColor, bf.height], [raya0, '2px'], que + ': la raya de la barra no va en terracota con 2 px');
    igual(W.getComputedStyle(el).caretColor, 'rgba(0, 0, 0, 0)', que + ': el cursor del campo se ve encima de la raya');
    igual(W.getComputedStyle(cur).backgroundColor, raya0, que + ': el cursor dibujado no va del color de la raya');   // al día a propósito: el terracota de la raya, no --acc (revisión estética en frío: en oscuro, dos terracotas y poco contraste)
    const rr = raya.getBoundingClientRect(), rc = cur.getBoundingClientRect(), cs = W.getComputedStyle(el), fin = el.getBoundingClientRect().right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
    // el cursor del campo: justo tras «⸻», que mide unas tres letras (un rango vacío al principio de un trozo «\n» no tiene caja: la del «⸻»)
    const xc = el._esc.caret().a, w = W.document.createTreeWalker(el, W.NodeFilter.SHOW_TEXT); let n, o = 0, real = null;
    while ((n = w.nextNode())) { if (xc - 1 < o + n.data.length) { const r = W.document.createRange(); r.setStart(n, xc - 1 - o); r.setEnd(n, xc - o); const q = [...r.getClientRects()].find(x => x.width > 0.5); if (q) real = { left: q.right, top: q.top, bottom: q.bottom }; break; } o += n.data.length; }
    ok(real && real.left < rr.right - 20, que + ': la prueba: el cursor del campo ya estaba a la derecha de la raya: ' + json(real));
    ok(rc.left >= rr.right + 2, `${que}: el cursor no queda a la derecha de la raya (empieza en ${rc.left.toFixed(1)}, la raya acaba en ${rr.right.toFixed(1)})`);
    ok(rc.right <= fin + 0.5 && rc.width >= 1.5, `${que}: el cursor dibujado se sale del campo (${rc.right.toFixed(1)} frente a ${fin.toFixed(1)}) o no se ve`);
    const mid = (rr.top + rr.bottom) / 2; ok(rc.top < mid && rc.bottom > mid && rc.height >= 10, que + ': el cursor dibujado no está en la línea de la barra');
    ok(real.top < rc.bottom && real.bottom > rc.top, que + ': el cursor dibujado no está en la línea del cursor del campo');
    return { raya: rr, cursor: rc, real };
  }

  prueba('XA20', 'La barra separadora (D-401, gana sobre el ⌫ de D-283): ⌫ al principio de la línea de debajo no borra nada y lleva el cursor a la barra, marcada en terracota (2 px) y con el cursor a su derecha (medido: el dibujado a la derecha de la raya, el del campo oculto); un segundo ⌫ la borra con su salto, el cursor al final de la línea de arriba; ⌘Z la devuelve en un paso, con el cursor en ella', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota('Ideas para la apertura');
      await naEscribe(cn, '\n/-'); ok(naTecla(cn, 'Enter'), 'Intro no usa «Separador»'); await espera(30);
      await naEscribe(cn, 'Llamar al local');
      const T1 = 'Ideas para la apertura\n⸻\nLlamar al local';   // la barra en 23, su derecha en 24; la línea de debajo empieza en 25
      igual(xsT(cn), T1, 'el texto con la barra');
      cn._esc.poner(25); await espera(40);
      igual(xsMarcada(cn), [0, 0, false], 'la barra marcada sin el cursor en ella');
      ok(naTecla(cn, 'Backspace'), '⌫ bajo la barra es el del navegador'); await espera(40);
      igual(xsT(cn), T1, 'el primer ⌫ borra algo');
      igual(xsCaret(cn), 24, 'el primer ⌫ no lleva el cursor a la derecha de la barra');
      igual(xsMarcada(cn), [1, 1, true], 'la barra no se marca con el cursor en ella');
      const m = xsSeVe(cn, xsColor(xsCapa(cn), 'var(--pp-marca,var(--acc-ink))'), 'en una nota');
      igual(W.getComputedStyle(xsCapa(cn).querySelector('.pp-ecm.pp-ecur')).animationName, 'pp-ecur', 'el cursor dibujado no parpadea');
      // el segundo ⌫: ahora sí
      ok(naTecla(cn, 'Backspace'), 'el segundo ⌫ es el del navegador'); await espera(40);
      igual(xsT(cn), 'Ideas para la apertura\nLlamar al local', 'el segundo ⌫ no borra la barra con su salto');
      igual(xsCaret(cn), 22, 'borrada, el cursor no queda al final de la línea de arriba');
      igual(xsMarcada(cn), [0, 0, false], 'borrada, sigue marcada');
      naCmdZ(cn); await hasta(() => xsT(cn) === T1 && xsCaret(cn) === 24, 3000, '⌘Z');
      igual(xsT(cn), T1, '⌘Z no devuelve la barra en un paso');
      igual(xsCaret(cn), 24, 'tras ⌘Z, el cursor no queda en la barra (o la deja elegida: lo que se escribiera la borraría)');
      igual(xsMarcada(cn), [1, 1, true], 'tras ⌘Z, la barra no está marcada');
      ppTecla('Escape'); await espera(200);
      const k = (await M.personal.tareas()).find(x => x.tipo === 'nota');
      igual(k && k.txt.replace(/\n+$/, ''), T1, 'lo guardado');
      ok(m.cursor.left - m.raya.right < 8, 'la raya se acortó más de lo justo: ' + (m.cursor.left - m.raya.right).toFixed(1));
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('XA21', 'Llegar a la barra y salir (D-401): ← desde el principio de la línea de debajo y → desde el final de la de arriba la marcan, con el cursor siempre a su derecha, ↑ y ↓ también; en ella, ← va al final de la línea de arriba y → al principio de la de debajo; ⇧⌫, ⌥⌫ y ⌘⌫ al principio de la de debajo tampoco borran; Supr al final de la línea de encima lleva a la barra y otro Supr la borra, el cursor al principio de la de debajo, y ⌘Z la devuelve; un teclado sin teclas (deleteContentBackward) hace lo mismo; arriba del todo, ⌫ en ella la borra con el salto de debajo', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota();
      const T = 'Arriba del todo\n⸻\nabajo';   // arriba acaba en 15; la barra en 16, su derecha en 17; «abajo» de 18 a 23
      await xsPon(cn, T, 18);
      const en = async (k, x, mk, que) => { await xsFlecha(cn, k); const c = xsCaret(cn); ok(typeof x === 'function' ? x(c) : c === x, `${que}: el cursor en ${json(c)}`); igual(xsMarcada(cn)[0], mk, que + ': la barra marcada o no'); };
      await en('ArrowLeft', 17, 1, '← desde el principio de la línea de debajo');
      await en('ArrowLeft', 15, 0, '← en la barra');
      await en('ArrowRight', 17, 1, '→ desde el final de la línea de arriba');
      await en('ArrowRight', 18, 0, '→ en la barra');
      cn._esc.poner(T.length); await espera(30);
      await en('ArrowUp', 17, 1, '↑ desde la línea de debajo');
      await en('ArrowUp', c => c <= 15, 0, '↑ en la barra');
      await en('ArrowDown', 17, 1, '↓ desde la línea de arriba');
      await en('ArrowDown', c => c >= 18, 0, '↓ en la barra');
      igual(cn.textContent, T, 'las flechas cambian el texto');
      for (const o of [{ shiftKey: true }, { altKey: true }, { metaKey: true }]) {
        cn._esc.poner(18); await espera(30);
        ok(naTecla(cn, 'Backspace', o), json(o) + ' ⌫ al principio de la línea de debajo es el del navegador'); await espera(30);
        igual([cn.textContent, xsCaret(cn)], [T, 17], json(o) + ' ⌫ al principio de la línea de debajo');
      }
      // Supr: lo simétrico
      cn._esc.poner(15); await espera(30);
      ok(naTecla(cn, 'Delete'), 'Supr al final de la línea de encima es el del navegador'); await espera(40);
      igual([cn.textContent, xsCaret(cn), xsMarcada(cn)], [T, 17, [1, 1, true]], 'Supr al final de la línea de encima no lleva a la barra');
      ok(naTecla(cn, 'Delete'), 'Supr en la barra es el del navegador'); await espera(40);
      igual([cn.textContent, xsCaret(cn)], ['Arriba del todo\nabajo', 16], 'Supr en la barra no la borra con el salto de debajo o el cursor no queda al principio de la línea de debajo');
      naCmdZ(cn); await hasta(() => cn.textContent === T && xsCaret(cn) === 17, 3000, '⌘Z');
      igual([cn.textContent, xsCaret(cn)], [T, 17], '⌘Z tras Supr no la devuelve con el cursor en ella');
      // un teclado sin teclas (lo que el iPhone a veces manda): igual
      cn._esc.poner(18); await espera(30);
      ok(xsAntes(cn, 'deleteContentBackward'), 'un borrado sin tecla bajo la barra es el del navegador'); await espera(40);
      igual([cn.textContent, xsCaret(cn)], [T, 17], 'un borrado sin tecla bajo la barra');
      ok(xsAntes(cn, 'deleteContentBackward'), 'un borrado sin tecla en la barra es el del navegador'); await espera(40);
      igual([cn.textContent, xsCaret(cn)], ['Arriba del todo\nabajo', 15], 'un borrado sin tecla en la barra');
      // arriba del todo: sin línea encima, ⌫ en ella la borra con el salto de debajo
      await xsPon(cn, '⸻\nabajo', 2);
      ok(naTecla(cn, 'Backspace'), '⌫ bajo la barra de arriba del todo'); await espera(30);
      igual([cn.textContent, xsCaret(cn)], ['⸻\nabajo', 1], '⌫ bajo la barra de arriba del todo');
      await en('ArrowLeft', 1, 1, '← en la barra de arriba del todo');
      ok(naTecla(cn, 'Backspace'), '⌫ en la barra de arriba del todo'); await espera(30);
      igual([cn.textContent, xsCaret(cn)], ['abajo', 0], '⌫ en la barra de arriba del todo');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('XA22', 'En la barra (D-401): escribir manda el texto a una línea suya debajo, nunca pegado a la barra (también pegar); «/» abre el menú en esa línea; Intro abre una línea debajo, también un salto sin tecla; al salir del campo deja de estar marcada', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota();
      const T = 'arriba\n⸻\nabajo';   // la barra en 7, su derecha en 8; «abajo» en 9
      await xsPon(cn, T, 8);
      igual(xsMarcada(cn), [1, 1, true], 'la barra no se marca');
      ok(xsAntes(cn, 'insertText', 'z'), 'escribir en la barra es lo del navegador'); await espera(40);
      igual([cn.textContent, xsCaret(cn)], ['arriba\n⸻\nz\nabajo', 10], 'escribir en la barra no va a una línea suya debajo');
      await xsPon(cn, T, 8);
      ok(naTecla(cn, 'Enter'), 'Intro en la barra es el del navegador'); await espera(40);
      igual([cn.textContent, xsCaret(cn), xsMarcada(cn)[0]], ['arriba\n⸻\n\nabajo', 9, 0], 'Intro en la barra no abre una línea debajo');
      await xsPon(cn, T, 7);   // a la izquierda de «⸻»: también en la barra, y el cursor pasa a su derecha
      igual([xsCaret(cn), xsMarcada(cn)[0]], [8, 1], 'el cursor a la izquierda de «⸻» no pasa a la derecha de la barra');
      ok(xsAntes(cn, 'insertParagraph'), 'un salto sin tecla en la barra es el del navegador'); await espera(40);
      igual([cn.textContent, xsCaret(cn)], ['arriba\n⸻\n\nabajo', 9], 'un salto sin tecla en la barra');
      await xsPon(cn, T, 8);
      const dt = new W.DataTransfer(); dt.setData('text/plain', 'pegado\r\nen dos');
      ok(xsAntes(cn, 'insertFromPaste', null, dt), 'pegar en la barra es lo del navegador'); await espera(40);
      igual(cn.textContent, 'arriba\n⸻\npegado\nen dos\nabajo', 'pegar en la barra no va debajo');
      await xsPon(cn, T, 8);
      ok(xsAntes(cn, 'insertText', '/'), '«/» en la barra es lo del navegador'); await espera(60);
      igual(cn.textContent, 'arriba\n⸻\n/\nabajo', '«/» en la barra');
      ok(naMenu(), '«/» en la barra no abre el menú en la línea de debajo');
      naTecla(cn, 'Escape'); await espera(30); ok(!naMenu(), 'Esc no cierra el menú');
      // fuera del campo, sin marcar
      await xsPon(cn, T, 8); igual(xsMarcada(cn)[0], 1, 'la barra no se marca');
      cn.blur(); cn.dispatchEvent(new W.FocusEvent('blur')); await espera(80);
      ok(!q('.pp-ecm.se.on') && !q('.pp-ecm.pp-ecur') && !cn.hasAttribute('data-es-barra'), 'fuera del campo, la barra sigue marcada');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('XA23', 'La barra en «Detalles» de una tarea y en el texto de una sesión (D-401): ⌫ al principio de la línea de debajo lleva a la barra, marcada; otro ⌫ la borra y ⌘Z la devuelve', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js'); await seListo(); 
      const t = await M.personal.tarea({ txt: 'XA23 tarea', fecha: '2026-10-03' }); await M.personal.render();
      const dos = async (el, que) => {
        const T = 'Material\n⸻\nluces';   // la barra en 9, su derecha en 10; «luces» en 11
        await xsPon(el, T, 11);
        ok(naTecla(el, 'Backspace'), que + ': ⌫ bajo la barra es el del navegador'); await espera(40);
        igual([xsT(el), xsCaret(el), xsMarcada(el)], [T, 10, [1, 1, true]], que + ': el primer ⌫');
        xsSeVe(el, xsColor(xsCapa(el), 'var(--pp-marca,var(--acc-ink))'), que);
        ok(naTecla(el, 'Backspace'), que + ': ⌫ en la barra es el del navegador'); await espera(40);
        igual([xsT(el), xsCaret(el)], ['Material\nluces', 8], que + ': el segundo ⌫');
        naCmdZ(el); await hasta(() => xsT(el) === T && xsCaret(el) === 10, 3000, '⌘Z');
        igual([xsT(el), xsCaret(el)], [T, 10], que + ': ⌘Z');
      };
      await dos(await naDetalles(t), '«Detalles»');
      ppTecla('Escape'); await espera(200);
      igual(((await M.personal.tareas()).find(x => x.id === t.id) || {}).detalles, 'Material\n⸻\nluces', 'lo guardado en «Detalles»');
      const r = await M.sesiones._test.crear({ txt: 'XA23 sesión', clase: 'foto', fecha: '2026-11-20' });
      await seAbrir(r.id); seDbl(seQ('[data-campo="ap:orden"]')); await espera(60);
      const tx = seQ('[data-campo="ap:orden"]'); ok(tx.isContentEditable && tx._esc, 'el texto de la sesión no se escribe');
      await dos(tx, 'el texto de una sesión');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('XA24', 'La barra en el iPhone (D-401): en una nota, ⌫ al principio de la línea de debajo lleva a la barra, marcada en terracota (2 px) con el cursor dibujado a su derecha y el del campo oculto, como en el Mac (sus estilos, en #movil); otro ⌫ la borra', async () => {
    await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), nt = 'ntxa24barraeneliphone', TX = 'Ideas para la apertura\n⸻\nLlamar al local';
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put({ id: nt, tipo: 'nota', txt: TX, creada: ahora, at: ahora }, nt); });
    try {
      await enMovilPagina(async () => {
        await M.movil.releer(); await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${nt}"]`);
        clicCara(`#movil [data-a="tver"][data-id="${nt}"]`); await hojaCara('[data-ed="txt"]', 'la hoja de la nota'); await espera(400);
        const md = W.document.getElementById('movil'), cn = W.document.querySelector('#movil .hoja.on [data-ed="txt"]');
        ok(cn && cn._esc, 'escritura.js no está encendido en la nota');
        cn.focus(); cn._esc.poner(25); await espera(40);
        ok(naTecla(cn, 'Backspace'), '⌫ bajo la barra es el del navegador'); await espera(40);
        igual([xsT(cn), xsCaret(cn), xsMarcada(cn)], [TX, 24, [1, 1, true]], 'el primer ⌫');
        xsSeVe(cn, xsColor(md, W.getComputedStyle(md).getPropertyValue('--acc-ink').trim()), 'en el iPhone');
        ok(naTecla(cn, 'Backspace'), '⌫ en la barra es el del navegador'); await espera(40);
        igual([xsT(cn), xsCaret(cn), xsMarcada(cn)], ['Ideas para la apertura\nLlamar al local', 22, [0, 0, false]], 'el segundo ⌫');
        clicCara('#movil .hoja [data-ed-a="cancelar"]'); await hasta(() => !W.document.querySelector('#movil .hoja') || W.document.querySelector('#movil .hoja [data-desc="si"]'), 3000, 'cerrada o su pregunta');
        if (W.document.querySelector('#movil .hoja [data-desc="si"]')) { clicCara('#movil .hoja [data-desc="si"]'); await sinHoja(); }
      });
    } finally { await sinTareas(); }
  });

  // «---» crea la barra (D-402)
  const xsEsBarra = (el, antes) => el.textContent.startsWith(antes + '⸻\n');
  prueba('XA25', '«---» crea la barra (D-402, gana sobre «“---” fuera del menú no convierte» de D-283): solo, al principio de una línea, se convierte al tercer guion, con el cursor en una línea debajo, como «/-»; ⌘Z justo después devuelve los tres guiones y un segundo ⌘Z los quita; «- » sigue siendo la lista', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota('Plan');
      await naEscribe(cn, '\n--'); igual(xsT(cn), 'Plan\n--', 'dos guiones ya convierten');
      await naEscribe(cn, '-'); await espera(30);
      ok(xsEsBarra(cn, 'Plan\n'), '«---» no crea la barra al tercer guion: ' + json(cn.textContent));
      igual(xsCaret(cn), 7, 'el cursor no queda en la línea de debajo de la barra');
      igual(ppCard().querySelectorAll('.pp-ecm.se').length, 1, 'la barra no se dibuja');
      naCmdZ(cn); await espera(40);
      igual([xsT(cn), xsCaret(cn)], ['Plan\n---', 8], '⌘Z justo después no devuelve los tres guiones');
      igual(ppCard().querySelectorAll('.pp-ecm.se').length, 0, 'tras ⌘Z, sigue la barra');
      naCmdZ(cn); await espera(40);
      igual(xsT(cn), 'Plan', 'un segundo ⌘Z no quita los tres guiones');
      // otra vez, y se escribe debajo; «- » sigue siendo la lista
      await naEscribe(cn, '---'); await espera(20); await naEscribe(cn, '- uno');
      ok(xsEsBarra(cn, 'Plan\n') && xsT(cn) === 'Plan\n⸻\n- uno', 'tras la barra, lo escrito: ' + json(cn.textContent));
      igual(ppCard().querySelectorAll('.pp-ecm.vi').length, 1, '«- » ya no crea la lista');
      ppTecla('Escape'); await espera(200);
      const k = (await M.personal.tareas()).find(x => x.tipo === 'nota');
      igual(k && k.txt.replace(/\n+$/, ''), 'Plan\n⸻\n- uno', 'lo guardado');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('XA26', '«---» solo convierte una línea con solo eso (D-402): también una raya y un guion («—-», «–-»: el sistema cambia a veces «--» por una raya); no dentro de una lista («- ---»), ni con más texto en la línea («a---», «--- x»), ni sangrado; un «---» que ya estaba en el texto se queda', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js');
      const cn = await naNota();
      for (const s of ['—-', '–-']) {
        await xsPon(cn, 'Plan\n\nfin', 5); await naEscribe(cn, s); await espera(20);
        ok(xsEsBarra(cn, 'Plan\n'), `«${s}» no crea la barra: ` + json(cn.textContent));
        naCmdZ(cn); await espera(40); igual(xsT(cn), `Plan\n${s}\nfin`, `⌘Z tras «${s}» no lo devuelve`);
      }
      for (const [t0, x, s, t1] of [['Plan\n\nfin', 5, 'a---', 'Plan\na---\nfin'], ['Plan\n x\nfin', 5, '---', 'Plan\n--- x\nfin'], ['Plan\n- \nfin', 7, '---', 'Plan\n- ---\nfin'], ['Plan\n    \nfin', 9, '---', 'Plan\n    ---\nfin']]) {
        await xsPon(cn, t0, x); await naEscribe(cn, s); await espera(20);
        igual(xsT(cn), t1, `${json(t0)} con «${s}»`);
      }
      await xsPon(cn, 'Plan\n\nfin', 5); await naEscribe(cn, '---'); await espera(20); await naEscribe(cn, '-');   // un cuarto guion, ya en la línea de debajo
      igual(xsT(cn), 'Plan\n⸻\n-\nfin', 'un cuarto guion');
      await xsPon(cn, 'Plan\n---\nfin', 8); await espera(40);
      igual(xsT(cn), 'Plan\n---\nfin', 'un «---» que ya estaba se convierte');
    } finally { paginaCerrada(); await sinTareas(); }
  });

  prueba('XA27', '«---» en «Detalles» de una tarea y en el texto de una sesión (D-402): crea la barra al tercer guion y ⌘Z devuelve los guiones', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await hasta(() => M.escritura, 6000, 'escritura.js'); await seListo(); 
      const dos = async (el, que) => {
        await xsPon(el, 'Material\n\nluces', 9); await naEscribe(el, '---'); await espera(30);
        ok(xsEsBarra(el, 'Material\n'), que + ': «---» no crea la barra: ' + json(el.textContent));
        igual(xsCaret(el), 11, que + ': el cursor no queda debajo de la barra');
        naCmdZ(el); await espera(40);
        igual([xsT(el), xsCaret(el)], ['Material\n---\nluces', 12], que + ': ⌘Z');
      };
      const t = await M.personal.tarea({ txt: 'XA27 tarea', fecha: '2026-10-03' }); await M.personal.render();
      await dos(await naDetalles(t), '«Detalles»');
      ppTecla('Escape'); await ppFuera();
      const r = await M.sesiones._test.crear({ txt: 'XA27 sesión', clase: 'foto', fecha: '2026-11-20' });
      await seAbrir(r.id); seDbl(seQ('[data-campo="ap:orden"]')); await espera(60);
      const tx = seQ('[data-campo="ap:orden"]'); ok(tx.isContentEditable && tx._esc, 'el texto de la sesión no se escribe');
      await dos(tx, 'el texto de una sesión');
    } finally { paginaCerrada(); await sinTareas(); }
  });


  prueba('SB1', 'El menú del símbolo (D-284): «Nuevo cliente» (segunda línea «Mensual») · «Exportar…» · «Importar…» y, al pie, «Haz «Exportar…» de vez en cuando»; sin «+ Cliente» en la cabecera; el título del símbolo «Clic: tu página · Clic derecho: nuevo cliente y copias»; «Nuevo cliente» abre su ventana', async () => {
    await tablero([pub(1)]);
    ok(!q('.appbar .tab.add'), 'sigue «+ Cliente» en la cabecera');
    igual(M._in.AYUDA_LOGO, 'Clic: tu página · Clic derecho: nuevo cliente o campaña, copias y tema', 'el título del símbolo (mesa.js; con el tema desde D-381)');
    await paginaAbierta(); paginaCerrada(); await espera(40);
    igual(mcLogo().title, 'Clic: tu página · Clic derecho: nuevo cliente o campaña, copias y tema', 'el título del botón del símbolo (personal.js)');
    const m = mcAbrir(); ok(m, 'sin el menú del símbolo');
    igual(mcItems(m), ['Nuevo cliente', 'Nueva campaña…', 'Exportar…', 'Importar…'], 'lo que ofrece');   // «Nueva campaña…» (D-392)
    igual(m.querySelector('[role="menuitem"] .sub').textContent, 'Mensual o esporádico', 'la segunda línea de «Nuevo cliente»');
    mcCerrar(); await espera(20);
    mcElegir('Nuevo cliente'); await espera(40);
    const d = dialogo(); ok(d && d.dataset.dlg === 'newclient', '«Nuevo cliente» no abre su ventana');
    M._in.closeDetail();
  });

  prueba('SB2', '«Exportar…» del símbolo hace la copia completa sin preguntar (D-364, antes preguntaba cuál, D-284), sin llamar a la ligera; el aviso del almacenamiento dice «Haz «Exportar…» de vez en cuando»', async () => {
    await tablero([pub(1)]);
    const exp0 = M.exportAll, cop0 = M.copia && M.copia.exportar; let hecho = '';
    M.exportAll = () => { hecho += 'ligera,'; }; if (M.copia) M.copia.exportar = () => { hecho += 'completa,'; };
    try {
      mcElegir('Exportar…'); await espera(60);
      igual(hecho, 'completa,', '«Exportar…» no hace la completa, o hace la ligera');
      ok(!dialogo() || dialogo().dataset.dlg !== 'exportar', 'sigue preguntando cuál: ' + json(dialogo() && dialogo().dataset.dlg));
      ok(!qa('.toast').some(t => /No se pudo/.test(t.textContent)), 'exportar deja un aviso de fallo: ' + json(qa('.toast').map(t => t.textContent)));
    } finally { M.exportAll = exp0; if (M.copia) M.copia.exportar = cop0; M._in.closeDetail(); }
    const st = W.navigator.storage;
    try {
      st.persisted = async () => false; st.persist = async () => false; await M._test.persistencia(true);
      const m = mcAbrir(); ok(m && /Haz «Exportar…» de vez en cuando/.test(m.textContent), 'el aviso del pie: ' + json(m && m.textContent)); mcCerrar(); await espera(20);
    } finally { delete st.persisted; delete st.persist; await M._test.persistencia(false); }
  });


  // la ventana del día (D-390): una tecla donde la pulsaría el teclado (en lo enfocado, nunca en la ventana)
  const dvTecla = (key, o = {}) => (W.document.activeElement || W.document.body).dispatchEvent(new W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }));
  const dvVentana = () => q('.dv:not(.tras)'), dvFilas = () => qa('.dv .dv-f').map(f => f.textContent.replace(/\s+/g, ' ').trim());
  prueba('DV1', 'La ventana del día en el calendario del tablero (D-390): un clic en lo vacío de un día con algo la abre junto al día con todo lo suyo por hora (sin hora, al final), su día y cuántas; un clic en una abre lo de siempre y Esc vuelve a la lista; otro Esc la cierra y devuelve el foco; un clic fuera la cierra sin hacer nada más; un día vacío la abre solo para crear (D-584); un chip, el clic derecho y la «Vista cliente», como antes', async () => {
    await tablero([pub(1, 'Foto', 10), pub(2, 'Carrusel', 10), pub(3, 'Foto', 12)]); await sinTareas();
    const dia = d => q(`.side > .cal .cday[data-day="${d}"]`), clic = el => { el.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })); el.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true, button: 0, pointerType: 'mouse' })); el.click(); };
    try {
      await hasta(() => M.sesiones && M.sesiones._test && M.calendario && M.diaVentana, 8000, 'sesiones.js y la ventana del día');
      await M.sesiones._test.crear({ txt: 'Sesión de la mañana DV1', clase: 'foto', fecha: '2026-11-10', hora: '09:00', clientes: [CLIENTE] });
      await M.sesiones._test.crear({ txt: 'Reunión sin hora DV1', clase: 'reunion', fecha: '2026-11-10', clientes: [CLIENTE] });
      W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      await hasta(() => dia('2026-11-10') && dia('2026-11-10').querySelectorAll(':scope > .chip').length === 4, 4000, 'el día 10 con sus cuatro cosas');
      // un día vacío no abre nada; un chip abre lo suyo, sin ventana
      // al día a propósito (D-584): un día vacío abre su ventana, sin lista, para crear en él
      clic(dia('2026-11-14')); await hasta(() => q('.dv:not(.tras)'), 2000, 'un día vacío no abrió la ventana para crear'); ok(!q('.dv .dv-f') && q('.dv .dv-in'), 'un día vacío, con lista o sin su campo');
      dvTecla('Escape'); await espera(250); ok(!q('.dv'), 'Esc no cerró la de un día vacío');
      clic(dia('2026-11-12').querySelector('.chip[data-slot="r3"]')); await espera(120); ok(dialogo() && !q('.dv'), 'un chip no abrió lo suyo o abrió la ventana'); M._in.closeDetail(); await espera(60);
      // lo vacío del día 10: la ventana, junto al día y dentro de la pantalla
      clic(dia('2026-11-10')); const w = await hasta(() => dvVentana(), 2000, 'la ventana del día');
      igual(w.querySelector('.dv-cab h3').textContent, 'Martes 10 de noviembre', 'su título');
      igual(w.querySelector('.dv-cab span').textContent, '4 cosas', 'cuántas');
      const f = dvFilas(); ok(/Sesión de la mañana/.test(f[0]) && /Reunión sin hora/.test(f[3]) && f.slice(1, 3).every(x => /12:00/.test(x)), 'el orden (por hora, sin hora al final): ' + f.join(' | '));
      const rw = w.getBoundingClientRect(), rd = dia('2026-11-10').getBoundingClientRect();
      ok(rw.left >= 0 && rw.right <= W.innerWidth && rw.top >= 0 && rw.bottom <= W.innerHeight, 'la ventana se sale de la pantalla');
      ok(rw.left >= rd.right - 1 || rw.right <= rd.left + 1, 'la ventana tapa su día');
      ok(W.document.activeElement && W.document.activeElement.classList.contains('dv-f'), 'el foco no está en la ventana');
      ok(!w.querySelector('.dv-f [data-slot], .dv-f [data-ses]') , 'las filas llevan los datos de los chips (actuarían dos veces)');
      // ↑ ↓ y Enter: abre la publicación como siempre; Esc vuelve a la lista
      dvTecla('ArrowDown'); igual(qa('.dv .dv-f').findIndex(x => x.classList.contains('on')), 1, '↓ no bajó');
      dvTecla('Enter'); await hasta(() => dialogo() && q('.dv.tras'), 2000, 'Enter no abrió la publicación');
      dvTecla('Escape'); await hasta(() => !dialogo() && dvVentana(), 2000, 'Esc no volvió a la lista');
      igual(qa('.dv .dv-f').findIndex(x => x.classList.contains('on')), 1, 'la lista no volvió en la que se abrió');
      dvTecla('Escape'); await espera(250); ok(!q('.dv'), 'otro Esc no la cerró');
      // un clic en una sesión abre su hoja; un clic fuera de ella lo cierra todo
      clic(dia('2026-11-10')); await hasta(() => dvVentana(), 2000, 'la ventana otra vez');
      qa('.dv .dv-f')[0].click(); await hasta(() => q('.pp-ov') && q('.dv.tras'), 3000, 'la sesión no se abrió');
      const ov = q('.pp-ov'); ov.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })); ov.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true, button: 0, pointerType: 'mouse' })); ov.click();
      await hasta(() => !q('.pp-ov') && !q('.dv'), 3000, 'un clic fuera de la sesión no lo cerró todo');
      // con la lista a la vista, un clic fuera la cierra y no abre lo de debajo
      clic(dia('2026-11-10')); await hasta(() => dvVentana(), 2000, 'la ventana otra vez');
      clic(dia('2026-11-12').querySelector('.chip[data-slot="r3"]')); await espera(200);
      ok(!q('.dv') && !dialogo(), 'el clic fuera abrió la publicación de debajo o no cerró la ventana');
      // el clic derecho de un día, como antes (D-285)
      clic(dia('2026-11-10')); await hasta(() => dvVentana(), 2000, 'la ventana para el clic derecho');
      dia('2026-11-03').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 2, pointerType: 'mouse' })); await espera(60); ok(!q('.dv'), 'el clic derecho no cerró la ventana');
      ok(a43Ctx(dia('2026-11-10')), 'el clic derecho de un día es el del navegador'); ok(!q('.dv'), 'el clic derecho abrió la ventana'); a43Ctx(dia('2026-11-10')); await espera(40); ppTecla('Escape'); await espera(80);
      // en la «Vista cliente», nada
      M._in.root().classList.add('client'); try { clic(dia('2026-11-10')); await espera(100); ok(!q('.dv'), 'en la «Vista cliente» se abrió la ventana'); } finally { M._in.root().classList.remove('client'); }
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); M._in.closeDetail(); try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } await sinTareas(); }
  });
  prueba('DV2', 'La ventana del día en Semana y Mes de la página personal (D-390): lo vacío de un día o su «N más» la abren con todo ese día (en Mes, también lo que no cabía); una tarea se abre en grande y Esc vuelve a la lista; el clic que acaba un arrastre no la abre', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await paginaAbierta(); await hasta(() => M.diaVentana, 8000, 'la ventana del día');
      for (const [t, h] of [['Tarea de las diez DV2', '10:00'], ['Tarea sin hora DV2', ''], ['Tarea de las ocho DV2', '08:00']]) await M.personal.tarea({ txt: t, fecha: '2026-11-20', ...(h ? { hora: h } : {}) });
      await M.personal.set({ vista: 'mes', tmes: 0 }); await espera(120);
      const md = () => q('.pp-md[data-day="2026-11-20"]');
      await hasta(() => md() && md().querySelector('.pp-mm'), 3000, '«N más» en el día 20');
      md().querySelector('.pp-mm').click(); const w = await hasta(() => dvVentana(), 2000, '«N más» no abrió la ventana');
      igual(w.querySelector('.dv-cab span').textContent, '3 cosas', 'en Mes, lo que no cabía');
      const f = dvFilas(); ok(/las ocho/.test(f[0]) && /las diez/.test(f[1]) && /sin hora/.test(f[2]), 'el orden: ' + f.join(' | '));
      qa('.dv .dv-f')[1].click(); await hasta(() => q('.pp-ov') && q('.dv.tras'), 2000, 'la tarea no se abrió en grande');
      dvTecla('Escape'); await hasta(() => !q('.pp-ov') && dvVentana(), 2000, 'Esc no volvió a la lista');
      dvTecla('Escape'); await espera(250); ok(!q('.dv'), 'otro Esc no la cerró');
      // Semana: lo vacío del día
      await M.personal.set({ vista: 'semana', tsem: 0 }); await espera(120);
      const sd = await hasta(() => q('.pp-sd[data-day="2026-11-20"]'), 2000, 'el día 20 en Semana');
      sd.click(); await hasta(() => dvVentana(), 2000, 'Semana no abrió la ventana'); igual(qa('.dv .dv-f').length, 3, 'Semana sin todo el día');
      // un clic fuera la cierra y no hace nada más: ni abre otra tarea ni otro día (revisión del lote 3)
      const otra = await M.personal.tarea({ txt: 'Otra tarea DV2', fecha: '2026-11-21' }); await M.personal.render(); await espera(80);
      const fo = q(`.pp-sd[data-day="2026-11-21"] .pp-fi[data-tid="${otra.id}"]`); ok(fo, 'la otra tarea en Semana');
      const pd = el => { el.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })); el.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true, button: 0, pointerType: 'mouse' })); el.click(); };
      if (!q('.dv')) { q('.pp-sd[data-day="2026-11-20"]').click(); await hasta(() => dvVentana(), 2000, 'la ventana otra vez'); }
      await espera(500); pd(fo); await espera(250); ok(!q('.dv') && !q('.pp-ov'), 'el clic fuera abrió la otra tarea o no cerró la ventana');
      q('.pp-sd[data-day="2026-11-20"]').click(); await hasta(() => dvVentana(), 2000, 'la ventana otra vez'); await espera(500);
      pd(q('.pp-sd[data-day="2026-11-21"]')); await espera(250); ok(!q('.dv'), 'el clic en otro día abrió su ventana en vez de cerrar');
      // un doble clic en el día: se abre una vez y se queda
      const sd2 = q('.pp-sd[data-day="2026-11-20"]'); pd(sd2); await espera(60); pd(sd2); await espera(250); ok(dvVentana(), 'un doble clic la abrió y la cerró');
      M.diaVentana.cerrar();
      // el clic que acaba un arrastre no la abre (D-373, A55-27)
      const fi = sd.querySelector('.pp-fi[data-tid]'), r = fi.getBoundingClientRect(), r2 = q('.pp-sd[data-day="2026-11-21"]').getBoundingClientRect();
      const pe = (t, el, x, y, b = 1) => el.dispatchEvent(new W.PointerEvent(t, { bubbles: true, button: 0, buttons: b, pointerType: 'mouse', clientX: x, clientY: y }));
      pe('pointerdown', fi, r.x + 5, r.y + 5); pe('pointermove', W.document, r.x + 40, r.y + 5); pe('pointermove', W.document, r2.x + 20, r2.y + 40); pe('pointerup', W.document, r2.x + 20, r2.y + 40, 0);
      q('.pp-sd[data-day="2026-11-21"]').click(); await espera(150); ok(!q('.dv'), 'el clic que acaba un arrastre abrió la ventana');
      if (M.personal.deshacer) await M.personal.deshacer();
    } finally { if (M.diaVentana) M.diaVentana.cerrar(); try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } paginaCerrada(); relojVuelve(); await sinTareas(); }
  });
  prueba('CR1', 'Clic derecho en el calendario del tablero (D-285): en un día, «Nueva sesión», «Nueva tarea» y, si el día es del tablero, «Nueva historia», con su fecha; sobre una publicación, «Abrir»; sobre una sesión, «Abrir», «Duplicar sesión» y «Borrar sesión» (con «Deshacer»); nada en «Vista cliente»', async () => {
    await tablero([pub(1)]); await sinTareas();
    const cal = () => q('.side > .cal'), dia = d => q(`.side > .cal .cday[data-day="${d}"]`);
    try {
      await hasta(() => dia('2026-11-25'), 4000, 'el calendario de noviembre');
      ok(a43Ctx(dia('2026-11-25')), 'el clic derecho en un día es el del navegador');
      igual(a43Items(), ['Nueva tarea', 'Nueva sesión', 'Nueva reunión', 'Nueva historia'], 'lo que ofrece un día del tablero');   // «Nueva reunión» desde la 4.47 (D-291); «Nueva tarea» primera desde la 5.02 (D-613)
      igual(a43Btns().map(b => (b.querySelector('.kb') || {}).textContent), ['25 nov', '25 nov', '25 nov', '25 nov'], 'la fecha de cada una');
      // una historia por diseñar ese día, y la vista de historias en él
      const n0 = M.hs.lista().length; a43Elige('Nueva historia'); await espera(80);
      ok(M.hs.lista().length === n0 + 1 && M.hs.lista().some(h => M._in.localDay(h.date) === '2026-11-25'), '«Nueva historia» no la añade ese día');
      ok(M.hs.activo(), 'no abre la vista de historias'); M.hs.ver(false); await espera(60);
      // una sesión con ese día y el cliente
      a43Ctx(dia('2026-11-25')); a43Elige('Nueva sesión');
      const d = await hasta(() => dialogo() && dialogo().dataset.dlg === 'pp-sesion' && dialogo(), 4000, '«Nueva sesión»');
      igual(d.querySelector('#pp-ns-fecha').value, '2026-11-25', '«Nueva sesión» sin su día');
      ok(d.querySelector(`.pp-ns-cli [data-c="${CLIENTE}"]`), '«Nueva sesión» sin el cliente');
      d.querySelector('form.pp-ns').requestSubmit();
      await hasta(async () => ((await M._in.idbAll('tareas')) || []).some(t => t.tipo === 'sesion' && t.fecha === '2026-11-25' && (t.clientes || []).includes(CLIENTE)), 4000, 'la sesión guardada');
      ppTecla('Escape'); await espera(250); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      const chip = await hasta(() => q('.side > .cal .chip[data-ses]'), 4000, 'el chip de la sesión');
      // sobre la sesión
      a43Ctx(chip); igual(a43Items(), ['Abrir', 'Duplicar sesión', 'Eliminar sesión'], 'lo que ofrece una sesión');   // «Eliminar» desde D-385
      a43Elige('Eliminar sesión'); await espera(120);
      ok(!((await M._in.idbAll('tareas')) || []).some(t => t.tipo === 'sesion'), '«Borrar sesión» no la borra');
      const tb = await hasta(() => qa('.toast').find(t => /Deshacer/.test(t.textContent)), 2000, 'el aviso con «Deshacer»');
      tb.querySelector('button').click(); await espera(150);
      ok(((await M._in.idbAll('tareas')) || []).some(t => t.tipo === 'sesion'), '«Deshacer» no la devuelve');
      // sobre una publicación
      a43Ctx(q('.side > .cal .chip[data-slot="r1"]')); igual(a43Items(), ['Abrir'], 'lo que ofrece una publicación');
      a43Elige('Abrir'); await espera(60); ok(dialogo(), '«Abrir» no abre la publicación'); M._in.closeDetail(); await espera(40);
      // una tarea con su fecha y el cliente, que no se crea sin título
      a43Ctx(dia('2026-11-25')); a43Elige('Nueva tarea'); await espera(120);
      ok(ppCard(), '«Nueva tarea» no abre la tarea en grande');
      ppTecla('Escape'); await espera(250);
      ok(!((await M._in.idbAll('tareas')) || []).some(t => t.tipo === 'tarea'), 'una tarea sin título se crea');
      // un día fuera del tablero, sin «Nueva historia»
      const fuera = q('.side > .cal .cday.off[data-day]');
      if (fuera) { a43Ctx(fuera); ok(!a43Items().includes('Nueva historia'), 'un día fuera del tablero ofrece «Nueva historia»'); tecla('Escape'); await espera(20); }
      // nada en «Vista cliente»
      await vistaCliente(true);
      try { ok(!a43Ctx(dia('2026-11-25')) && !a43Menu(), 'en «Vista cliente» sale el menú del calendario'); } finally { await vistaCliente(false); }
    } finally { paginaCerrada(); await sinTareas(); }
  });

  // =====================================================================================================
  // ajustes de la 4.42, lote B (Mesa 4.44): las notas en el iPhone y sus marcas de estado (D-286, D-287)
  // =====================================================================================================
  // el teclado de iOS, simulado (lección 279): el visualViewport del marco con un alto y un offsetTop falsos y sus eventos;
  // «abrir» es el teclado que sale (resize); «desplazar», iOS moviendo la vista sin cambiar su tamaño (scroll)
  function tecladoFalso() {
    const vv = W.visualViewport, H = W.innerHeight, st = { h: H, t: 0 };
    Object.defineProperty(vv, 'height', { configurable: true, get: () => st.h });
    Object.defineProperty(vv, 'offsetTop', { configurable: true, get: () => st.t });
    const evento = async ty => { vv.dispatchEvent(new W.Event(ty)); await espera(120); };
    return {
      H, evento,
      abrir: async kb => { st.h = H - kb; st.t = 0; await evento('resize'); },
      desplazar: async t => { st.t = t; await evento('scroll'); },
      cerrar: async () => { st.h = H; st.t = 0; await evento('resize'); },
      fin: () => { try { delete vv.height; delete vv.offsetTop; } catch (e) { /* */ } }
    };
  }
  // dónde está el cursor (el final de lo elegido) en un campo editable; si el navegador no da su caja, la del campo
  const kbCursor = el => { const s = W.getSelection(); if (s && s.rangeCount) { const r = s.getRangeAt(0).cloneRange(); r.collapse(false); if (r.endContainer.nodeType === 1) { let n = r.endContainer.childNodes[r.endOffset - 1]; while (n && n.nodeType === 1) n = n.lastChild; if (n && n.nodeType === 3) r.setStart(n, n.data.length); } const q = r.getClientRects()[0]; if (q && (q.height || q.top)) return q; } return el.getBoundingClientRect(); };
  const kbTok = (md, v) => { const pr = W.document.createElement('i'); pr.style.color = W.getComputedStyle(md).getPropertyValue(v).trim(); md.append(pr); const c = W.getComputedStyle(pr).color; pr.remove(); return c; };

  prueba('KB1', 'La hoja de una nota sigue al teclado del iPhone (D-286; lección 279): de arriba a encima del teclado, también cuando iOS desplaza la vista sin cambiar su tamaño; «Cancelar · Guardar» pegados encima del teclado; el cursor a la vista, sin animar; la página de detrás no se mueve; con el teclado fuera, tocar fuera solo lo baja, y «¿Descartar los cambios?» sale al cerrar de verdad, a la vista', async () => {
    await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), nt = 'ntkb1notalarga', nc = 'ntkb1notacorta';
    const largo = Array.from({ length: 30 }, (_, i) => `Línea ${i + 1} de una nota larga`).join('\n');
    await M._in.diario.sinDiario('tareas', 'readwrite', st => {
      st.put({ id: nt, tipo: 'nota', txt: largo, creada: ahora, at: ahora }, nt);
      st.put({ id: nc, tipo: 'nota', txt: 'Una nota corta', creada: ahora, at: ahora }, nc);
      for (let i = 0; i < 16; i++) { const id = 'ntkb1relleno' + i; st.put({ id, tipo: 'nota', txt: 'Nota de relleno ' + (i + 1), creada: ahora, at: ahora }, id); }   // al día a propósito: notas, para que se deslice la vista de Notas (D-387)
    });
    try {
      await enMovilPagina(async () => {
        const T = tecladoFalso(), hoja = () => W.document.querySelector('#movil .hoja.on'), caja = () => hoja().getBoundingClientRect(), pie = () => hoja().querySelector('.pie').getBoundingClientRect(), preg = () => !!(hoja() && hoja().querySelector('.mv-desc-t'));
        try {
          await M.movil.releer(); await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${nc}"]`);   // al día a propósito: una nota sin sitio, al final de «Sin fecha» (D-766)
          // una nota corta: con el teclado, la hoja va de arriba a encima del teclado
          clicCara(`#movil [data-a="tver"][data-id="${nc}"]`); await hojaCara('[data-ed="txt"]', 'la hoja de la nota corta'); await espera(400);   // la hoja ya subida
          hoja().querySelector('[data-ed="txt"]').focus(); await T.abrir(336);
          cerca(caja().bottom, T.H - 336, 1.5, 'la hoja no acaba encima del teclado');
          cerca(caja().top, 8, 1.5, 'la hoja de una nota corta no va de arriba');
          cerca(pie().bottom, caja().bottom, 2, '«Cancelar · Guardar» no están pegados encima del teclado');
          await T.cerrar(); clicCara('#movil .velo.on'); await espera(450); ok(!hoja(), 'la nota corta no se cerró');
          // la lista de detrás, algo desplazada: no se mueve mientras la hoja está abierta
          W.scrollTo(0, 160); await espera(60); const y0 = W.scrollY; ok(y0 > 40, 'la lista de Tareas no se desliza: ' + y0);
          clicCara(`#movil [data-a="tver"][data-id="${nt}"]`); await hojaCara('[data-ed="txt"]', 'la hoja de la nota larga'); await espera(400);
          const campo = hoja().querySelector('[data-ed="txt"]'); campo.focus(); naFin(campo);
          // el teclado sale: la hoja encima y el cursor (al final del texto) a la vista, sin animar
          const lisos = [], sv = W.Element.prototype.scrollIntoView;
          W.Element.prototype.scrollIntoView = function (o) { if (o && o.behavior === 'smooth') lisos.push(this.tagName); return sv.apply(this, arguments); };
          try { await T.abrir(336); } finally { W.Element.prototype.scrollIntoView = sv; }
          cerca(caja().bottom, T.H - 336, 1.5, 'la hoja larga no acaba encima del teclado'); cerca(caja().top, 8, 1.5, 'la hoja larga no va de arriba');
          const c = kbCursor(campo); ok(c.bottom <= pie().top + 1 && c.top >= caja().top - 1, `el cursor queda tapado: ${Math.round(c.top)}–${Math.round(c.bottom)}, el pie empieza en ${Math.round(pie().top)}`);
          igual(lisos, [], 'el teclado anima el desplazamiento (el cursor salta)');
          // iOS desplaza la vista sin cambiar su tamaño: la hoja la sigue
          await T.desplazar(120);
          cerca(caja().bottom, T.H - 336 + 120, 1.5, 'con la vista desplazada la hoja no sigue encima del teclado');
          cerca(caja().top, 128, 1.5, 'con la vista desplazada la hoja no va de arriba');
          cerca(pie().bottom, caja().bottom, 2, 'con la vista desplazada el pie no está encima del teclado');
          await T.desplazar(300);   // iOS la desplaza casi tanto como el teclado: sigue habiendo teclado (revisión del lote B)
          ok(W.document.getElementById('movil').classList.contains('teclado'), 'con la vista muy desplazada, la cara cree que no hay teclado');
          cerca(caja().bottom, T.H - 336 + 300, 1.5, 'con la vista muy desplazada la hoja no sigue encima del teclado');
          await T.desplazar(120);
          // iOS desliza la página para enseñar el campo: vuelve a su sitio; el velo no deja deslizarla
          W.scrollTo(0, y0 + 200); await T.evento('scroll'); cerca(W.scrollY, y0, 1, 'la página de detrás se movió');
          igual(W.getComputedStyle(W.document.querySelector('#movil .velo.on')).touchAction, 'none', 'el velo deja deslizar la página de detrás');
          await T.desplazar(0);
          // tocar fuera con el teclado y cambios sin guardar: solo baja el teclado, sin preguntar
          await naEscribe(campo, ' y algo más');
          for (const pierde of [false, true]) {   // un toque de verdad: el campo pierde el foco antes del clic (Chrome) o no (revisión del lote B)
            campo.focus(); const v = W.document.querySelector('#movil .velo.on'); v.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })); if (pierde) campo.blur(); v.click(); await espera(120);
            ok(hoja() && !preg(), `tocar fuera con el teclado preguntó o cerró la hoja (${pierde ? 'con' : 'sin'} perder el foco antes)`);
            ok(W.document.activeElement !== campo, 'tocar fuera con el teclado no lo bajó');
          }
          await T.cerrar();
          // sin el teclado, cerrar de verdad pregunta, con la pregunta a la vista
          clicCara('#movil .velo.on'); await espera(450);
          ok(preg(), 'cerrar de verdad con cambios no preguntó');
          const p = hoja().querySelector('.mv-desc-t').getBoundingClientRect(); ok(p.top >= caja().top && p.bottom <= T.H, '«¿Descartar los cambios?» no se ve');
          clicCara('#movil .hoja [data-desc="si"]'); await espera(450); ok(!hoja(), '«Descartar» no la cerró');
          cerca(W.scrollY, y0, 1, 'al cerrar, la página de detrás no está donde estaba');
        } finally { T.fin(); }
      });
    } finally { await sinTareas(); }
  });

  prueba('KB2', 'Escribir una nota, unos «Detalles» o el texto de una sesión en el iPhone con el campo del ordenador (D-286; lecciones 7 y 244): sus marcas dibujadas (en gris sin el resaltado de iOS 17.2) y el menú «/» con Lista, Lista numerada, Casilla y Separador, dentro de la cara y sin las teclas del ordenador; en «Detalles», «Casilla» y pegar «[] » crean subtareas, cada una su operación, sin rehacer el campo; el título de una tarea sigue siendo un campo de texto', async () => {
    const key = await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), nt = 'ntkb2notaconmarcas', id = 'tkkb2detallesconcasilla', ss = 'sskb2textodesesion';
    const N0 = { id: nt, tipo: 'nota', txt: 'Lista:\n- uno\n- dos\n⸻\n1. primero\nfin', creada: ahora, at: ahora };
    const T0 = { id, tipo: 'tarea', txt: 'Preparar el rodaje del obrador', detalles: 'Mirar las referencias', creada: ahora, at: ahora, subtareas: [{ id: 'stkb2a', txt: 'Pedir la carta' }] };
    const S0 = { id: ss, tipo: 'sesion', txt: 'Sesión KB2', fecha: '2026-11-27', clientes: [], creada: ahora, at: ahora, sesion: { clase: 'foto', visible: true, plantilla: 1, apartados: [{ id: 'orden', nombre: 'Orden', visible: true, texto: 'Llegar a las 9' }] } };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put(N0, nt); st.put(T0, id); st.put(S0, ss); });
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key), hoja = () => W.document.querySelector('#movil .hoja.on'), md = W.document.getElementById('movil');
        const regla = sel => [...W.document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.selectorText && r.selectorText.includes(sel)); } catch (e) { return false; } });
        const menu = () => W.document.querySelector('.pp-sm:not([hidden])'), elige = k => { const b = menu() && menu().querySelector(`[data-k="${k}"]`); ok(b, 'el menú «/» no tiene ' + k); b.click(); };
        const guardado = async que => { await hasta(() => !M.movil._ST.guardando && /Guardado/.test(avisoCara()), 15000, que); sinAviso(); };
        try {
          for (const x of [N0, T0, S0]) C.sv.escribirMac('tareas', x.id, x);
          await M.movil.releer(); await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${nt}"]`);   // al día a propósito: una nota sin sitio, al final de «Sin fecha» (D-766)
          // la nota: el campo del ordenador, con sus marcas dibujadas
          clicCara(`#movil [data-a="tver"][data-id="${nt}"]`); await hojaCara('[data-ed="txt"]', 'la hoja de la nota');
          const cn = hoja().querySelector('[data-ed="txt"]');
          ok(cn.isContentEditable && cn.getAttribute('contenteditable') === 'plaintext-only' && cn.getAttribute('role') === 'textbox', 'el texto de la nota no es el campo del ordenador: ' + cn.tagName);
          igual(cn.textContent, N0.txt, 'el texto de la nota en su campo');
          ok(cn._esc && cn.parentNode.querySelector('.pp-ecapa'), 'escritura.js no está encendido en la nota');
          await espera(80);
          const capa = cn.parentNode.querySelector('.pp-ecapa');
          igual([capa.querySelectorAll('.pp-ecm.vi').length, capa.querySelectorAll('.pp-ecm.se').length], [2, 1], 'las viñetas y el separador dibujados al escribir');
          igual(W.getComputedStyle(capa.querySelector('.pp-ecm.vi'), '::before').backgroundColor, kbTok(md, '--acc-ink'), 'la viñeta al escribir, en terracota');
          ok(['pp-em', 'pp-en', 'pp-es'].every(k => W.CSS.highlights.has(k)) && regla('#movil ::highlight(pp-en)') && regla('#movil ::highlight(pp-em)'), 'las marcas no se resaltan bajo #movil');
          // sin el resaltado (iOS anterior a 17.2): las marcas en gris
          const hl = W.Highlight; W.Highlight = undefined;
          try { cn._esc.dibujar(); ok(capa.querySelectorAll('.pp-ecm.gris').length >= 3 && regla('#movil .pp-ecm.gris'), 'sin el resaltado, las marcas no salen en gris'); } finally { W.Highlight = hl; cn._esc.dibujar(); }
          // el menú «/»: solo lo del iPhone, dentro de la cara, con opciones de 44 px y sin las teclas del ordenador
          const T = tecladoFalso(); cn.focus(); naFin(cn); await T.abrir(420);   // el menú, con el teclado fuera
          await naEscribe(cn, '\n/');
          igual(naMenu(), 'lista*,numerada,casilla,separador', 'el menú «/» de una nota en el iPhone');
          const m = menu(); ok(m.parentElement === md.querySelector(':scope > .capas'), 'el menú «/» no va en las capas de la cara (un redibujo lo quitaría)');
          const rm = m.getBoundingClientRect(); ok(rm.left >= 0 && rm.right <= W.innerWidth && rm.top >= 0 && rm.bottom <= T.H - 420 + 1, `el menú «/» se sale o queda bajo el teclado: ${Math.round(rm.top)}–${Math.round(rm.bottom)}, el teclado empieza en ${T.H - 420}`);
          ok([...m.querySelectorAll('.pp-smo')].every(b => b.getBoundingClientRect().height >= 44), 'una opción del menú «/» mide menos de 44');
          igual(W.getComputedStyle(m.querySelector('.pp-smp')).display, 'none', 'el menú del iPhone enseña las teclas del ordenador');
          elige('separador'); await espera(60);
          await naEscribe(cn, '/'); elige('casilla'); await espera(60);
          igual(cn.textContent, N0.txt + '\n⸻\n[] ', 'el separador y la casilla en la nota');
          await T.cerrar(); T.fin(); hoja().scrollTop = 0; await espera(60);
          const ca = capa.querySelector('.pp-ecm.ca'); ok(ca, 'la casilla no está dibujada');
          await arrastrarMv(ca, 220); ok(hoja() && !hoja().style.transition, 'arrastrar desde una casilla dibujada arrastra la hoja'); await espera(400); ok(hoja() && !hoja().style.transform, 'arrastrar desde una casilla movió o cerró la hoja');   // al día a propósito (D-389), como MV47
          ok(!hoja().querySelector('.mv-sub'), 'en una nota «Casilla» creó una subtarea');
          clicCara('#movil .hoja [data-ed-a="guardar"]'); await guardado('guardar la nota');
          igual((await M._in.idbGet('tareas', nt)).txt, N0.txt + '\n⸻\n[]', 'el texto de la nota guardado');
          // «Detalles» de una tarea: el título sigue siendo un campo de texto; «Casilla» y pegar «[] » crean subtareas
          await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${id}"]`);
          clicCara(`#movil [data-a="tver"][data-id="${id}"]`); await hojaCara('.mv-ttxt', 'la hoja de la tarea');
          igual(hoja().querySelector('.mv-ttxt').tagName, 'TEXTAREA', 'el título de la tarea dejó de ser un campo de texto');
          const det = hoja().querySelector('[data-ed="detalles"]');
          ok(det.isContentEditable && det._esc, '«Detalles» no es el campo del ordenador');
          const subs = () => [...hoja().querySelectorAll('textarea[data-ed-st]')];
          await naEscribe(det, '\n/'); igual(naMenu(), 'lista*,numerada,casilla,separador', 'el menú «/» de «Detalles»');
          elige('casilla'); await espera(80);
          igual(subs().length, 2, '«Casilla» no creó una subtarea');
          igual(W.document.activeElement, subs()[1], 'el cursor no va a la subtarea nueva');
          ok(hoja().querySelector('[data-ed="detalles"]') === det && det._esc, '«Detalles» se rehízo al crear la subtarea');
          igual(det.textContent, 'Mirar las referencias', 'la línea de la casilla sigue en «Detalles»');
          subs()[1].value = 'Llamar al obrador'; subs()[1].dispatchEvent(new W.Event('input', { bubbles: true }));
          det.focus(); naFin(det); const dt = new W.DataTransfer(); dt.setData('text/plain', '[] Reservar el panel\n[x] Elegir la música');
          det.dispatchEvent(new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); await espera(80);
          igual(subs().map(t => t.value), ['Pedir la carta', 'Llamar al obrador', 'Reservar el panel', 'Elegir la música'], 'pegar «[] » no crea subtareas');
          clicCara('#movil .hoja [data-ed-a="guardar"]'); await guardado('guardar la tarea');
          const r = await M._in.idbGet('tareas', id);
          igual([r.txt, r.detalles, r.subtareas.map(x => [x.txt, !!x.hecha])], [T0.txt, 'Mirar las referencias', [['Pedir la carta', false], ['Llamar al obrador', false], ['Reservar el panel', false], ['Elegir la música', true]]], 'la tarea guardada');
          // el texto de un apartado de una sesión
          await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${ss}"]`); clicCara(`#movil [data-a="tver"][data-id="${ss}"]`);
          await hasta(() => W.document.querySelector('#movil .mv-ses-h h1'), 6000, 'la sesión');
          clicCara('#movil [data-a="sesap"][data-ap="orden"]'); await espera(80);
          clicCara('#movil [data-a="sested"][data-ap="orden"]'); await hojaCara('[data-sc]', 'la hoja del texto de la sesión');
          const sc = hoja().querySelector('[data-sc]'); ok(sc.isContentEditable && sc._esc, 'el texto de la sesión no es el campo del ordenador');
          await naEscribe(sc, '\n/'); igual(naMenu(), 'lista*,numerada,casilla,separador', 'el menú «/» de una sesión');
          elige('lista'); await espera(60); await naEscribe(sc, 'trípode');
          clicCara('#movil .hoja [data-sc-a="si"]'); await guardado('guardar el texto de la sesión');
          igual((await M._in.idbGet('tareas', ss)).sesion.apartados[0].texto, 'Llegar a las 9\n- trípode', 'el texto de la sesión guardado');
          // sin red: la nota se lee con sus marcas, sin escribir (revisión del lote B)
          W.dispatchEvent(new W.Event('offline')); await espera(150);
          try {
            await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${nt}"]`); clicCara(`#movil [data-a="tver"][data-id="${nt}"]`); await hojaCara('[data-ed="txt"]', 'la nota sin red');   // al día a propósito: una nota sin sitio, al final de «Sin fecha» (D-766)
            const off = hoja().querySelector('[data-ed="txt"]'); ok(!off.isContentEditable && off.querySelector('.pp-em.vi') && off.querySelector('.pp-el.se'), 'sin red, la nota sale en crudo o se puede escribir');
            clicCara('#movil .hoja [data-ed-a="cancelar"]'); await espera(450);
          } finally { W.dispatchEvent(new W.Event('online')); await espera(100); }
        } finally { W.localStorage.removeItem('mesa-movil-ops2'); await C.fin(); }
      });
    } finally { await sinTareas(); }
  });

  prueba('KB3', 'Las marcas al escribir, en su línea (D-286; arreglo tras probarlo en el iPhone): con el texto partido en un trozo por línea, como lo deja iOS al escribir, cada viñeta, casilla y el separador se dibujan en su línea, nunca al final de la de arriba; al deslizar la hoja, «Cancelar · Guardar» tapa las marcas', async () => {
    await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), nt = 'ntkb3marcasensulinea';
    const LN = ['Estoy probando la lista', '- ejemplo 1', '- ejemplo 2', 'ahora la numeración', '1. Ejemplo 1', '2. Ejemplo 2', '⸻', '[] una casilla', ...Array.from({ length: 30 }, (_, i) => 'relleno ' + (i + 1)), '[] la de abajo'];
    await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put({ id: nt, tipo: 'nota', txt: LN.join('\n'), creada: ahora, at: ahora }, nt); });
    try {
      await enMovilPagina(async () => {
        await M.movil.releer(); await irMovil('#tareas/sinfecha', `#movil [data-a="tver"][data-id="${nt}"]`);   // al día a propósito: una nota sin sitio, al final de «Sin fecha» (D-766)
        clicCara(`#movil [data-a="tver"][data-id="${nt}"]`); await hojaCara('[data-ed="txt"]', 'la hoja de la nota'); await espera(400);
        const h = W.document.querySelector('#movil .hoja.on'), cn = h.querySelector('[data-ed="txt"]'), capa = cn.parentNode.querySelector('.pp-ecapa');
        // como mide Safari: un rango que empieza justo tras un «\n» (en el mismo trozo o al final del de arriba) da antes una caja vacía al final
        // de la línea de arriba (lo vio Kevin en su iPhone: con el texto en trozos, al escribir, y en un solo trozo, al abrir lo guardado)
        const RP = W.Range.prototype, gcr = RP.getClientRects;
        const tras = r => { const n = r.startContainer, o = r.startOffset; if (n.nodeType !== 3 || r.collapsed) return null; if (o > 0 && n.data[o - 1] === '\n') return [n, o - 1]; if (o === n.data.length && n.data.endsWith('\n')) return [n, o - 1]; return null; };
        const safari = function () { const l = gcr.call(this), t = tras(this); if (!t) return l; const q = W.document.createRange(); q.setStart(t[0], t[1]); q.setEnd(t[0], t[1]); const c = gcr.call(q)[0] || q.getBoundingClientRect(); return [new W.DOMRect(c.left, c.top, 0, c.height), ...l]; };
        const linea = i => { let o = i; for (let k = 0; k < i; k++) o += LN[k].length; const T = cn.textContent.split('\n').slice(0, i).join('\n').length + (i ? 1 : 0), w = W.document.createTreeWalker(cn, W.NodeFilter.SHOW_TEXT); let n, a = 0; while ((n = w.nextNode())) { if (T < a + n.data.length) { const r = W.document.createRange(); r.setStart(n, T - a); r.setEnd(n, T - a + 1); const c = gcr.call(r); return c[c.length - 1]; } a += n.data.length; } return null; };
        const mitad = r => (r.top + r.bottom) / 2, en = (m, i, que) => cerca(mitad(m.getBoundingClientRect()), mitad(linea(i)), 4, `${que} no está en su línea (la ${i + 1})`);
        for (const [como, trozos] of [['al escribir (un trozo por línea)', true], ['al abrir lo guardado (un solo trozo)', false]]) {
          cn.textContent = ''; if (trozos) LN.forEach((t, i) => cn.append(W.document.createTextNode(t + (i < LN.length - 1 ? '\n' : '')))); else cn.append(W.document.createTextNode(LN.join('\n')));
          igual(cn.textContent, LN.join('\n'), 'el texto no es el mismo ' + como);
          RP.getClientRects = safari; try { cn._esc.dibujar(); } finally { RP.getClientRects = gcr; }
          await espera(60);
          const vi = [...capa.querySelectorAll('.pp-ecm.vi')]; igual(vi.length, 2, 'las viñetas dibujadas ' + como);
          en(vi[0], 1, 'la primera viñeta ' + como); en(vi[1], 2, 'la segunda viñeta ' + como);
          en(capa.querySelector('.pp-ecm.se'), 6, 'el separador ' + como);
          const c0 = [...capa.querySelectorAll('.pp-ecm.ca')]; igual(c0.length, 2, 'las casillas dibujadas ' + como); en(c0[0], 7, 'la casilla ' + como);
        }
        const ca = [...capa.querySelectorAll('.pp-ecm.ca')];
        // al deslizar, la última casilla debajo de «Cancelar · Guardar»: el pie la tapa
        const pie = h.querySelector('.pie'), u = ca[1];
        h.scrollTop += mitad(u.getBoundingClientRect()) - mitad(pie.getBoundingClientRect()); await espera(120);
        const ur = u.getBoundingClientRect(), x = (ur.left + ur.right) / 2, y = mitad(ur), pr = pie.getBoundingClientRect();
        ok(y > pr.top && y < pr.bottom, 'la casilla no quedó bajo el pie (la prueba)');
        const enc = W.document.elementFromPoint(x, y); ok(pie.contains(enc), 'una marca se ve encima de «Cancelar · Guardar»: ' + (enc && enc.className));
        clicCara('#movil .hoja [data-ed-a="cancelar"]'); await espera(450);
        if (W.document.querySelector('#movil .hoja [data-desc="si"]')) { clicCara('#movil .hoja [data-desc="si"]'); await espera(450); }
      });
    } finally { await sinTareas(); }
  });

  prueba('MK1', 'Las marcas de estado del iPhone son las del Mac (D-287): ✓ Programado, ✓✓ Publicado, ✕ Cancelado y un punto del color de su estado para el resto, salidas del núcleo (estIco), en la lista del mes, la cabecera y el campo de la publicación, su hoja de estado y Hoy, y en lo que arma el iPhone sin guardar (lo que tocaría publicarse); ningún punto viejo', async () => {
    const key = await tableroMovil();
    ok(!(M.setEstado('r2', 'publicado')[0] || {}).error, 'no se publicó r2'); ok(!(M.setEstado('r4', 'cancelado')[0] || {}).error, 'no se canceló r4');
    await hasta(() => M.cargarHistorias, 6000, 'historias.js');
    await M.cargarHistorias([1, 2, 3].map(n => ({ date: `2026-11-1${n}T13:00:00+01:00`, order: 1, note: 'MK1 ' + n })));
    const hs = M._in.S.historias.filter(h => /^MK1 /.test(h.note || '')).sort((a, b) => String(a.note).localeCompare(String(b.note)));
    ok(hs.length === 3, 'las historias de prueba'); hs[0].zernio = 'z-mk1'; hs[1].cancelada = true; M._in.save(); await M.flush();   // una programada, una cancelada y una sin programar
    try {
      await enMovilPagina(async () => {
        const md = W.document.getElementById('movil'), verde = kbTok(md, '--ok'), rojo = kbTok(md, '--red');
        const marca = es => { const i = es && es.querySelector(':scope > i'); if (!i) return 'nada'; const e = ([...i.classList].find(c => c.startsWith('e-')) || 'e-?').slice(2); return i.classList.contains('eico') ? 'ico:' + e + (i.querySelector('svg') ? '' : ' sin dibujo') : i.classList.contains('edot') ? 'punto:' + e : 'viejo'; };
        const viejos = () => [...md.querySelectorAll('.es > i:not(.eico):not(.edot)')].length;
        const fila = r => W.document.querySelector(`#movil [data-ir="pub/${key}/${r}"] .es`);
        await irMovil(`#mes/${key}/lista`, `#movil [data-ir="pub/${key}/r3"]`);
        igual(['r1', 'r2', 'r3', 'r4'].map(r => marca(fila(r))), ['punto:aprobado', 'ico:publicado', 'ico:programado', 'ico:cancelado'], 'las marcas de la lista del mes');
        const ip = fila('r3').querySelector(':scope > i'), dibujo = i => i.querySelector('svg path:not(.h)');
        igual([W.getComputedStyle(ip).backgroundColor, W.getComputedStyle(dibujo(ip)).stroke, W.getComputedStyle(ip.querySelector('svg path.h') || ip).display === 'none' || !ip.querySelector('svg path.h')], ['rgba(0, 0, 0, 0)', verde, true], 'el ✓ de Programado: sin fondo, en verde y sin el trazo blanco de la foto');
        igual(W.getComputedStyle(dibujo(fila('r4').querySelector(':scope > i'))).stroke, rojo, 'el ✕ de Cancelado, en rojo');
        igual(W.getComputedStyle(fila('r1').querySelector(':scope > i')).backgroundColor, verde, 'el punto de Aprobado, en verde');
        ok(ip.getBoundingClientRect().width >= 12 && ip.getBoundingClientRect().height >= 11, 'el ✓ no tiene el tamaño del iPhone: ' + json(ip.getBoundingClientRect()));
        igual(viejos(), 0, 'queda un punto viejo en la lista del mes');
        // la publicación: la cabecera, el campo «Estado» y su hoja
        await irMovil(`#pub/${key}/r3`, '#movil .pub-h .es');
        igual(marca(W.document.querySelector('#movil .pub-h .es')), 'ico:programado', 'la cabecera de la publicación');
        igual(marca(W.document.querySelector('#movil [data-a="estado"] .es')), 'ico:programado', 'el campo «Estado»');
        clicCara('#movil [data-a="estado"]'); const h = await hojaCara('.estado-op', 'la hoja del estado');
        const ops = [...h.querySelectorAll('.estado-op .es')].map(marca); ok(ops.length >= 5 && ops.every(x => /^(ico|punto):/.test(x)), 'la hoja del estado: ' + json(ops));
        igual(viejos(), 0, 'queda un punto viejo en la publicación o su hoja');
        const anchoEn = e => Math.round(h.querySelector(`.estado-op .es > .e-${e} svg`).getBoundingClientRect().width);
        igual(['programado', 'publicado', 'cancelado'].map(anchoEn), [14, 17, 12], 'en la hoja de estado, cada marca a su tamaño (la caja de 17 px no la agranda)');
        // la rejilla de historias (el iPhone arma su estado): las marcas del Mac, con su trazo blanco sobre la foto (revisión del lote B)
        clicCara('#movil .velo.on'); await espera(450);
        await irMovil(`#mes/${key}/hist`, '#movil .hc .hh');
        const hh = [...W.document.querySelectorAll('#movil .hc .hh')].map(x => marca(x)).sort(); igual(hh, ['ico:cancelado', 'ico:programado', 'punto:empezar'], 'la rejilla de historias');
        const hp = W.document.querySelector('#movil .hc .hh > .e-programado'), hc = W.document.querySelector('#movil .hc .hh > .e-cancelado'), hd = W.document.querySelector('#movil .hc .hh > .edot');
        igual([W.getComputedStyle(dibujo(hp)).stroke, W.getComputedStyle(hp.querySelector('path.h')).stroke, W.getComputedStyle(hp.querySelector('path.h')).display !== 'none', W.getComputedStyle(dibujo(hc)).stroke, W.getComputedStyle(hd).backgroundColor === 'rgba(0, 0, 0, 0)'], [verde, 'rgb(255, 255, 255)', true, rojo, false], 'las marcas sobre la foto: su color, el trazo blanco y el punto con color');
        // lo que el iPhone arma sin guardar: la Programada cuya hora pasó, con lo que tocaría (Publicado)
        M._test.reloj(Date.parse('2026-11-20T10:00:00+01:00')); await M.movil.releer();
        await irMovil(`#mes/${key}/lista`, '#movil .mv-pubs');
        if (!fila('r3')) { clicCara('#movil .mv-pubs'); await hasta(() => fila('r3'), 4000, 'la fila de la Programada pasada, en «Publicadas»'); }   // lo que ya pasó va plegado (D-271, punto 12)
        igual(marca(fila('r3')), 'ico:publicado', 'lo que tocaría (Publicado) sin su marca');
        // Hoy: la publicación del día, con su marca
        M._test.reloj(Date.parse('2026-11-03T09:00:00+01:00')); await M.movil.releer();
        await irMovil('#hoy', `#movil [data-ir="pub/${key}/r1"]`);
        igual(marca(W.document.querySelector(`#movil [data-ir="pub/${key}/r1"] .es`)), 'punto:aprobado', 'la fila de Hoy');
        igual(viejos(), 0, 'queda un punto viejo en Hoy');
      });
    } finally { M._test.reloj(RELOJ_PRUEBAS); }
  });


  // ---------- lote C de los ajustes de la 4.42: clientes (D-288 a D-292) ----------
  const AU_ACU = { pago: 'semestral', importe: 2700, dia: 1, plazo: 15, desde: '2026-05', meses: 12, renueva: true, renegociar: '2027-04-01' };   // cifras inventadas
  const acuCampos = a => a ? Object.fromEntries(['pago', 'importe', 'dia', 'plazo', 'desde', 'meses', 'renueva', 'renegociar'].map(k => [k, a[k]])) : a;   // los campos de D-288 (desde la 4.51 un acuerdo lleva además su id, su «Termina en», su paquete y lo que cubre, D-305 a D-307)
  prueba('AU1', 'El acuerdo, datos (D-288): una cuota de antes se lee como acuerdo mensual; un acuerdo semestral guarda pago, importe, día, plazo, desde, duración, renovación y «Renegociar el», sin la cuota; una factura cubre su tramo (`hasta`) y MESA.cobros.cargar lo acepta y lo valida; un cliente semestral no sale «sin emitir» cada mes, solo cuando empieza un tramo sin factura, y la siguiente es la de su tramo; un pago único y un acuerdo que acaba sin renovarse; su nombre «Mayo – octubre» (o su primer mes para la web); «⇅ Exportar» v20 lo lleva y al importar gana el más reciente, también frente a una cuota de antes; un acuerdo o un tramo mal formados no entran', async () => {
    await tablero([pub(1)]);
    const cli = () => M._in.CL.find(c => c.id === CLIENTE);
    // una cuota de antes
    await coCliente({ importe: 450, dia: 15, plazo: 10 });
    igual(acuCampos(CB().acuerdo(cli())), { pago: 'mensual', importe: 450, dia: 15, plazo: 10, desde: '', meses: null, renueva: true, renegociar: '' }, 'la cuota de antes no se lee como acuerdo mensual');
    ok(CB().cuota(cli()) && CB().cuota(cli()).importe === 450, 'la cuota de antes no hace facturas');
    // el acuerdo semestral
    await CB().acuGuardar(CLIENTE, AU_ACU);
    let rec = await M._in.idbGet('clients', CLIENTE);   // desde la 4.51, en el almacén «acuerdos» (D-305), a propósito
    igual(acuCampos(await M._in.idbGet('acuerdos', CLIENTE + '-a1')), AU_ACU, 'el acuerdo guardado'); ok(rec.acuerdoAt && !('acuerdo' in rec) && !('cuota' in rec) && !('cuotaAt' in rec), 'la cuota sigue en el cliente: ' + json(rec));
    ok(/cubre may 2026 – abr 2027/i.test(CB().resumen(cli())) && /dos pagos de 2700 €/.test(CB().resumen(cli())) && /se facturan el día 1 del primer mes de cada pago/.test(CB().resumen(cli())), 'la línea del acuerdo: ' + CB().resumen(cli()));   // «Ahora cubre» y cuándo se factura: el mismo mes por omisión (D-309), a propósito
    // la factura de su tramo
    let r = await M.cobros.cargar([{ id: 'au-1', cliente: CLIENTE, periodo: '2026-05', hasta: '2026-04', importe: 2700 }]); ok(r.error, 'entra un tramo que acaba antes de empezar');
    r = await M.cobros.cargar([{ id: 'au-1', cliente: CLIENTE, periodo: '2026-05', hasta: 'octubre', importe: 2700 }]); ok(r.error, 'entra un tramo mal escrito');
    r = await M.cobros.cargar([{ id: 'au-1', cliente: CLIENTE, periodo: '2026-05', hasta: '2026-10', importe: 2700, factura: 'AU-1', emitida: '2026-05-01', vence: '2026-05-16', cobrada: '2026-05-10', at: '2026-05-10T10:00:00.000Z' }]);
    ok(r.ok, 'cargar no acepta «hasta»: ' + json(r)); igual(M.cobros.ver(CLIENTE)[0].hasta, '2026-10', 'la factura sin su tramo');
    igual(CB().nombre(CB().get('au-1'), '2026-11-03'), 'Mayo – octubre', 'el nombre de la factura de un tramo');
    igual(CB().nombre(CB().get('au-1'), '2026-11-03', true), 'Mayo', 'el primer mes, para la web');
    try {
      relojEn('2026-08-10T10:00:00+02:00');
      igual(CB().urgente(CLIENTE).e.k, 'cobrada', 'en agosto, cubierto por su tramo, sale «sin emitir»');
      const px = CB().proxima(CLIENTE); igual([px.mes, px.hasta, px.importe, px.emitida, px.vence], ['2026-11', '2027-04', 2700, '2026-11-01', '2026-11-16'], 'la siguiente no es la del tramo de noviembre');   // se emite su primer mes: el mismo mes por omisión (D-309), a propósito
      relojEn('2026-11-03T10:00:00+01:00');
      const u = CB().urgente(CLIENTE); ok(u.e.k === 'sinemitir' && u.r.virtual && u.r.periodo === '2026-11' && u.r.hasta === '2027-04', 'en noviembre, el tramo nuevo sin factura no sale «sin emitir»: ' + json(u));
      relojEn('2026-12-03T10:00:00+01:00'); igual(CB().urgente(CLIENTE).r.periodo, '2026-11', 'en diciembre sigue sin emitir el tramo de noviembre');
      // un pago único y un acuerdo que acaba sin renovarse
      await CB().acuGuardar(CLIENTE, { pago: 'unico', importe: 900, dia: 5, plazo: 10, desde: '2026-12', meses: 3 });
      relojEn('2026-11-20T10:00:00+01:00'); const pu = CB().proxima(CLIENTE); igual([pu.mes, pu.hasta, pu.emitida], ['2026-12', '2027-02', '2026-12-05'], 'el pago único');   // en su primer mes: el mismo mes por omisión (D-309), a propósito
      await M.cobros.cargar([{ id: 'au-2', cliente: CLIENTE, periodo: '2026-12', hasta: '2027-02', importe: 900, emitida: '2026-12-05' }]);
      relojEn('2027-03-02T10:00:00+01:00'); ok(!CB().proxima(CLIENTE) && CB().urgente(CLIENTE).r.id === 'au-2', 'tras el pago único sale otra factura: ' + json(CB().proxima(CLIENTE)));
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 300, dia: 1, plazo: 10, desde: '2026-10', meses: 2, renueva: false });
      relojEn('2027-01-05T10:00:00+01:00'); ok(!CB().proxima(CLIENTE), 'un acuerdo acabado sin renovar sigue pidiendo facturas');
      ok(/acaba en nov 2026/.test(CB().resumen(cli())), 'la línea de un acuerdo que acaba: ' + CB().resumen(cli()));
    } finally { relojVuelve(); }
    // revisión en frío: un tramo cuyo primer mes ya tiene una factura mensual de antes no se da por pagado entero
    try {
      await CB().borrar('au-2');   // el pago único de arriba cubriría dic–feb
      await M.cobros.cargar([{ id: 'au-m', cliente: CLIENTE, periodo: '2026-11', importe: 450, emitida: '2026-11-01', at: '2026-11-01T10:00:00.000Z' }]);
      await CB().acuGuardar(CLIENTE, { pago: 'semestral', importe: 2700, dia: 1, plazo: 15, desde: '2026-11' });
      relojEn('2026-12-03T10:00:00+01:00');
      const u = CB().urgente(CLIENTE); ok(u.e.k === 'pendiente' || (u.r.periodo === '2026-12' && u.r.hasta === '2027-04'), 'el resto del tramo no sale: ' + json(u));
      const px = CB().proxima(CLIENTE); igual([px.mes, px.hasta, px.importe], ['2026-12', '2027-04', 2250], 'lo que falta del tramo, con su parte del importe');
      await M.cobros.cargar([{ id: 'au-m', cliente: CLIENTE, periodo: '2026-11', importe: 450, cobrada: '2026-11-05', emitida: '2026-11-01', at: '2026-11-05T10:00:00.000Z' }]);
      const u2 = CB().urgente(CLIENTE); ok(u2.e.k === 'sinemitir' && u2.r.periodo === '2026-12' && u2.r.hasta === '2027-04' && u2.r.importe === 2250, '«sin emitir» no es lo que falta del tramo: ' + json(u2));
      // con duración, tramos dentro de cada ciclo (el último, más corto); sin «desde», sin cuenta de pagos
      const q10 = { pago: 'trimestral', importe: 900, dia: 1, plazo: 10, desde: '2026-05', meses: 10, renueva: false };
      igual([CB().tramo(q10, '2027-02'), CB().tramo(q10, '2027-03')], [{ de: '2027-02', hasta: '2027-02' }, null], 'un tramo pasa del final del acuerdo');
      igual(CB().tramo({ ...q10, renueva: true }, '2027-04'), { de: '2027-03', hasta: '2027-05' }, 'el ciclo renovado no empieza tras el final');
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 500, dia: 1, plazo: 10, meses: 12 });
      ok(!/pagos/.test(CB().resumen(cli())), 'cuenta pagos sin «desde»: ' + CB().resumen(cli()));
      // segunda ronda: una factura en medio del tramo no se cobra dos veces; la línea cuenta el último pago con su parte
      const q6 = { pago: 'semestral', importe: 2700, dia: 1, plazo: 15, desde: '2026-05', meses: null, renueva: true };
      igual(CB().libre(q6, [{ periodo: '2026-07' }], '2026-08'), { de: '2026-05', hasta: '2026-06', importe: 900 }, 'lo que falta antes de una factura en medio');
      igual(CB().libre(q6, [{ periodo: '2026-05' }, { periodo: '2026-06' }, { periodo: '2026-07' }], '2026-08'), { de: '2026-08', hasta: '2026-10', importe: 1350 }, 'lo que falta después');
      await CB().acuGuardar(CLIENTE, q10);
      ok(/tres pagos de 900 € y un pago de 300 €/.test(CB().resumen(cli())), 'la línea no cuenta el último pago con su parte: ' + CB().resumen(cli()));
    } finally { relojVuelve(); await CB().borrar('au-m'); }
    // MESA.cobros.acuerdo: Claude lo pone (con el OK de Kevin) y lo valida
    let ra = await M.cobros.acuerdo(CLIENTE, { pago: 'cada siglo' }); ok(ra.error, 'la API acepta un acuerdo no válido');
    ra = await M.cobros.acuerdo('nadie', AU_ACU); ok(ra.error, 'la API acepta un cliente que no existe');
    ra = await M.cobros.acuerdo(CLIENTE); ok(ra.error, 'sin acuerdo, la API lo borra');
    ra = await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 0 }); ok(ra.error, 'la API acepta un importe de 0');
    ra = await M.cobros.acuerdo(CLIENTE, AU_ACU); ok(ra.ok && ra.acuerdo.pago === 'semestral' && ra.acuerdo.importe === 2700, 'la API no pone el acuerdo: ' + json(ra));
    // exportar e importar
    await CB().acuGuardar(CLIENTE, AU_ACU);
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    igual(d.v, V_ARCHIVO, 'la versión del archivo'); igual(acuCampos(d.acuerdos.find(a => a.id === CLIENTE + '-a1')), AU_ACU, 'el archivo sin el acuerdo');   // en «acuerdos» (D-305)
    igual(d.cobros.find(x => x.id === 'au-1').hasta, '2026-10', 'el archivo sin el tramo de la factura');
    const viejo = JSON.parse(json(d)), cv = viejo.clients.find(c => c.id === CLIENTE); cv.acuerdo = { ...AU_ACU, importe: 1 }; cv.acuerdoAt = '2026-01-01T00:00:00.000Z';
    await M.importData(viejo, { confirm: false }); igual(CB().acuerdos(CLIENTE)[0].importe, 2700, 'un acuerdo más viejo pisa el de aquí');
    const nuevo = JSON.parse(json(d)), cn = nuevo.clients.find(c => c.id === CLIENTE); cn.acuerdo = { ...AU_ACU, importe: 3000 }; cn.acuerdoAt = new Date(Date.now() + 60000).toISOString();
    await M.importData(nuevo, { confirm: false }); igual(CB().acuerdos(CLIENTE)[0].importe, 3000, 'el acuerdo más reciente no gana');   // un v20 más nuevo va al almacén (D-305)
    const cuota = JSON.parse(json(d)), cq = cuota.clients.find(c => c.id === CLIENTE); delete cq.acuerdo; delete cq.acuerdoAt; cq.cuota = { importe: 500, dia: 1, plazo: 15 }; cq.cuotaAt = new Date(Date.now() + 120000).toISOString();
    await M.importData(cuota, { confirm: false }); rec = await M._in.idbGet('clients', CLIENTE);
    { const a1 = CB().acuerdos(CLIENTE)[0]; ok(a1 && a1.importe === 500 && a1.pago === 'mensual' && !('cuota' in rec) && !('acuerdo' in rec), 'una cuota de antes más reciente no gana al acuerdo: ' + json([a1, rec])); }
    for (const [i, f] of [c => { c.acuerdo = { pago: 'cada siglo' }; }, c => { c.acuerdo = { pago: 'mensual', dia: 31 }; }, c => { c.acuerdoAt = 'ayer'; }].entries()) {
      const m = JSON.parse(json(d)); f(m.clients.find(c => c.id === CLIENTE)); ok((await M.importData(m, { confirm: false })).error, `entra un acuerdo mal formado (${i})`);
    }
    const mh = JSON.parse(json(d)); mh.cobros.find(x => x.id === 'au-1').hasta = '2026-01'; ok((await M.importData(mh, { confirm: false })).error, 'entra un tramo que acaba antes de empezar');
  });
  prueba('SC1', 'Cliente de solo contenido, datos (D-289, D-290): IndexedDB 25 con «entregas»; MESA.addClient acepta servicio, pago y día de entregas (sin ellos, «Gestión de redes» como siempre) y MESA.clients() da el servicio; con un cliente de solo contenido, plan, revisar, setEstado y startZernio devuelven vacío sin error; las entregas se crean con la fecha que propone su día de entregas, se marcan, se borran con lápida y vuelven; «⇅ Exportar» las lleva y al importar gana la más reciente (también una lápida); el servicio, el día de entregas y el enlace de métricas se unen al importar cada uno con su fecha; una entrega o un enlace mal formados no entran', async () => {
    await tablero([pub(1)]);
    const st = await new Promise(res => { const o = W.indexedDB.open('mesa-feed'); o.onsuccess = () => { const x = { v: o.result.version, n: [...o.result.objectStoreNames] }; o.result.close(); res(x); }; o.onerror = () => res({}); });
    igual(st.v, V_IDB, 'la versión de IndexedDB'); ok((st.n || []).includes('entregas'), 'falta el almacén «entregas»: ' + json(st.n));
    // MESA.addClient y MESA.clients
    let r = null; try { await M.addClient({ name: 'Mal servicio', servicio: 'todo' }); } catch (e) { r = e; } ok(r, 'addClient acepta un servicio que no existe');
    igual((await M.clients()).find(c => c.id === CLIENTE).servicio, 'redes', 'un cliente de siempre no es de gestión de redes');
    await M.updateClient(CLIENTE, { servicio: 'contenido', entregasDia: 5, cycleDay: 1 });
    igual((await M.clients()).find(c => c.id === CLIENTE).servicio, 'contenido', 'MESA.clients() no da el servicio');
    // la API sin feed
    igual(M.plan(), [], 'plan con feed'); igual(M.setEstado(['r1'], 'aprobado'), [], 'setEstado cambia un estado');
    igual(M.startZernio([{ slotId: 'r1', fileId: 'x' }]), {}, 'startZernio empieza algo');
    const rv = await M.revisar(); ok(rv.ok && rv.sinFeed && !rv.puntos.length, 'revisar no dice «sin feed»: ' + json(rv));
    await hasta(() => M.cargarHistorias, 6000, 'historias.js');
    const ch = await M.cargarHistorias([{ date: '2026-11-25T10:00:00+01:00', note: 'SC1' }]); ok(ch && ch.error && /sin feed/.test(ch.error), 'entra una historia en un cliente sin feed: ' + json(ch));
    // las entregas
    const E = () => M._in.ent;
    await E().leer(true);
    igual(E().propuesta(CLIENTE, '2026-11-22'), '2026-12-05', 'la fecha que propone su día de entregas');
    igual(E().propuesta(CLIENTE, '2026-11-03'), '2026-11-05', 'la fecha que propone su día de entregas a principio de mes');
    const e1 = await E().nueva({ cliente: CLIENTE, fecha: '2026-11-05', que: 'Fotos de la sesión', cuanto: '40 fotos', enlace: 'https://ejemplo.test/carpeta' });
    ok(e1 && e1.id && e1.at && e1.entregada === '', 'la entrega nueva: ' + json(e1));
    const e2 = await E().nueva({ cliente: CLIENTE, fecha: '2026-12-05', que: 'Vídeo', enlace: '/Users/kevin/vídeo.mp4' }); igual(e2.enlace, '', 'una ruta del ordenador entra como enlace');
    await E().cambiar(e1.id, { entregada: '2026-11-04' }); igual(E().get(e1.id).entregada, '2026-11-04', 'marcar entregada');
    try { relojEn('2026-12-06T10:00:00+01:00'); igual([E().estado(E().get(e1.id)), E().estado(E().get(e2.id))], ['entregada', 'pasada'], 'los estados de las entregas'); } finally { relojVuelve(); }
    const b = await E().borrar(e2.id); ok(b && b.rec.id === e2.id && (await M._in.idbGet('entregas', e2.id)).borrado, 'borrar no deja una lápida');
    await E().devolver(b.rec); ok(E().vivas(CLIENTE).some(x => x.id === e2.id), 'devolver no la devuelve');
    await E().borrar(e2.id);
    // exportar → importar
    await M.updateClient(CLIENTE, { metricas: 'https://zernio.test/m/cliente', cycleDay: 1 });
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    ok(d.entregas.length === 2 && d.entregas.find(x => x.id === e2.id).borrado, 'el archivo no lleva las entregas con su lápida: ' + json(d.entregas));
    const cd = d.clients.find(c => c.id === CLIENTE); ok(cd.servicio === 'contenido' && cd.entregasDia === 5 && cd.metricas && cd.servicioAt && cd.entregasDiaAt && cd.metricasAt, 'el archivo sin los campos nuevos del cliente: ' + json(cd));
    await M._test.entBorrarTodo(); await M._test.camposBorrar([CLIENTE]);
    let x = await M.importData(d, { confirm: false }); ok(x && x.ok, 'importar: ' + json(x));
    const ci = await M._in.idbGet('clients', CLIENTE); ok(ci.servicio === 'contenido' && ci.entregasDia === 5 && ci.metricas === 'https://zernio.test/m/cliente', 'importar no devuelve los campos del cliente: ' + json(ci));
    ok(E().vivas(CLIENTE).length === 1 && E().vivas(CLIENTE)[0].entregada === '2026-11-04' && (await M._in.idbGet('entregas', e2.id)).borrado, 'importar no devuelve las entregas');
    // más viejo no gana; más nuevo sí; un campo vaciado más nuevo se vacía
    const v = JSON.parse(json(d)), cv = v.clients.find(c => c.id === CLIENTE); cv.servicio = undefined; delete cv.servicio; cv.servicioAt = '2026-01-01T00:00:00.000Z'; v.entregas.find(z => z.id === e1.id).que = 'Vieja'; v.entregas.find(z => z.id === e1.id).at = '2026-01-01T00:00:00.000Z';
    await M.importData(v, { confirm: false }); ok((await M._in.idbGet('clients', CLIENTE)).servicio === 'contenido' && E().get(e1.id).que === 'Fotos de la sesión', 'lo más viejo pisa');
    const n = JSON.parse(json(d)), cn = n.clients.find(c => c.id === CLIENTE); delete cn.metricas; cn.metricasAt = new Date(Date.now() + 60000).toISOString(); n.entregas.find(z => z.id === e1.id).que = 'Nueva'; n.entregas.find(z => z.id === e1.id).at = new Date(Date.now() + 60000).toISOString();
    await M.importData(n, { confirm: false }); ok(!('metricas' in (await M._in.idbGet('clients', CLIENTE))) && E().get(e1.id).que === 'Nueva', 'lo más nuevo no gana (el enlace vaciado, la entrega cambiada)');
    for (const [i, f] of [m => { m.entregas.find(z => !z.borrado).fecha = '5 nov'; }, m => { m.entregas.find(z => !z.borrado).enlace = 'javascript:alert(1)'; }, m => { m.clients.find(c => c.id === CLIENTE).metricas = 'http://zernio.test'; }, m => { m.clients.find(c => c.id === CLIENTE).servicio = 'todo'; }, m => { m.clients.find(c => c.id === CLIENTE).entregasDia = 31; }, m => { m.entregas = {}; }].entries()) {
      const m = JSON.parse(json(d)); f(m); ok((await M.importData(m, { confirm: false })).error, `entra algo mal formado (${i})`);
    }
  });

  prueba('AU2', 'El acuerdo, lo que se ve (D-288): «Editar cliente · Cobros» dice «Acuerdo» con sus ocho campos y su línea (sin «Cuota mensual»); cada campo se guarda al momento y uno no válido avisa y no se guarda; sin duración, «Al acabar» se apaga; «+ Factura de noviembre – abril» hace la factura de su tramo; en Avisos, «Acuerdos» 14 días antes de renegociar, sin cifra nueva, y pasada la fecha en «Se ha pasado»; en la «Vista cliente», sin «al mes» y cada factura por su primer mes, como la web del cliente hasta el lote D; «Web del cliente» no envía la cuota de un pago semestral', async () => {
    await tablero([pub(1)]);
    await hasta(() => M.cobrosUI && M.personal, 8000, 'cobros.js y personal.js');
    await CB().acuGuardar(CLIENTE, { ...AU_ACU, renegociar: '2026-11-30' });
    await M.cobros.cargar([{ id: 'au-1', cliente: CLIENTE, periodo: '2026-05', hasta: '2026-10', importe: 2700, factura: 'AU-1', emitida: '2026-05-01', vence: '2026-05-16', cobrada: '2026-05-10' }]);
    const cli = () => M._in.CL.find(c => c.id === CLIENTE), campo = k => q(`.detail [data-co="cuota"][data-k="${k}"]`);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await CB().dlgCliente(CLIENTE, 'cobros');
      await hasta(() => campo('importe'), 4000, 'el acuerdo en «Cobros»');
      ok(!/Cuota mensual/.test(q('.detail').textContent) && /Acuerdo/.test(q('.detail .co-acu-t').textContent), 'no dice «Acuerdo»');
      igual(['pago', 'importe', 'dia', 'plazo', 'desde', 'meses', 'renueva', 'renegociar'].map(k => campo(k) && campo(k).value), ['semestral', '2700 €', '1', '15', '2026-05', '12', 'si', '2026-11-30'], 'los campos del acuerdo');   // los nativos de los selectores y del campo de mes (D-304)
      ok(/cubre may 2026 – abr 2027/i.test(q('.detail .co-acu-n').textContent), 'la línea del acuerdo: ' + q('.detail .co-acu-n').textContent);
      // uno no válido no se guarda (el campo de mes vuelve a lo guardado, D-304); sin duración, «Al acabar» se apaga
      { const gdi = M.controles.gemelo(campo('desde')).querySelector('.mx-in'); gdi.focus(); gdi.value = 'pronto'; tecla('Enter', { en: gdi }); await espera(80);
        igual(CB().acuerdo(cli()).desde, '2026-05', 'un mes no válido se guarda'); igual(gdi.value, 'may 2026', 'el campo no vuelve a lo guardado'); }
      coCambiar(campo('meses'), ''); await hasta(() => CB().acuerdo(cli()).meses === null, 3000, 'sin duración');
      await hasta(() => campo('renueva').disabled, 3000, '«Al acabar» sin duración se puede pulsar'); ok(/Cubre desde may 2026/.test(q('.detail .co-acu-n').textContent), 'la línea no cambia: ' + q('.detail .co-acu-n').textContent);
      coCambiar(campo('meses'), '12'); await hasta(() => CB().acuerdo(cli()).meses === 12, 3000, 'la duración'); await hasta(() => !campo('renueva').disabled, 3000, '«Al acabar» sigue apagado');   // guardado antes que redibujado: espera al campo (carrera vista en la batería larga)
      coCambiar(campo('renueva'), 'no'); await hasta(() => CB().acuerdo(cli()).renueva === false, 3000, '«Se acaba»'); ok(/acaba en abr 2027/.test(q('.detail .co-acu-n').textContent), 'la línea de un acuerdo que acaba');
      coCambiar(campo('renueva'), 'si'); await hasta(() => CB().acuerdo(cli()).renueva === true, 3000, '«Se renueva»');
      // la factura de su tramo
      const mas = q('.detail .co-mas[data-co="nueva"]'); ok(mas && !mas.disabled && /Factura de noviembre 2026 – abril 2027/.test(mas.textContent), '«+ Factura» no es la de su tramo: ' + (mas && mas.textContent));
      mas.click(); await hasta(() => M.cobros.ver(CLIENTE).some(r => r.periodo === '2026-11' && r.hasta === '2027-04' && r.importe === 2700 && r.emitida === '2026-11-01'), 3000, 'la factura del tramo');   // se emite el primer mes de su tramo: el mismo mes por omisión (D-309), a propósito
      await hasta(() => /Noviembre 2026 – abril 2027/.test(q('.detail .co-t').textContent), 3000, 'el nombre del tramo en la tabla');
      M._in.closeDetail(); await espera(40);
      // Avisos
      await paginaAbierta();
      const g = await hasta(() => ppGrupo('calma'), 3000, 'el grupo «Sin prisa»');   // al día a propósito (D-930)
      ok(/Renegociar el acuerdo/.test(g.textContent) && /en 10 días/.test(g.textContent), 'el aviso de renegociar: ' + g.textContent);
      ok(!('acuerdos' in ppCifras()), 'hay una cifra nueva');
      ok(qa('.pp-grupo').at(-1) === g, '«Sin prisa» no va el último');
      relojEn('2026-12-02T10:00:00+01:00'); await M.personal.render(); await espera(40);
      ok(!ppGrupo('calma') && /Renegociar el acuerdo/.test((ppGrupo('pasado') || { textContent: '' }).textContent), 'pasada la fecha no va a «Se ha pasado»');
      ok(ppCifras().pasado >= 1, '«Se ha pasado» no lo cuenta');
      paginaCerrada();
      // la «Vista cliente» y la web
      relojEn('2026-11-20T10:00:00+01:00');
      await M.open(`${CLIENTE}-${MES}`); await vistaCliente(true); await espera(80);
      const lado = await hasta(() => q('.main > .vc-lado [data-vc="pagos"]'), 3000, '«Tus pagos»');
      ok(!/al mes/.test(lado.textContent) && /Pago semestral · 2700 €/.test(lado.textContent) && /Mayo – octubre · 2700 €/.test(lado.textContent) && !/30 nov/.test(lado.textContent), '«Tus pagos» de un pago semestral: ' + lado.textContent);   // nunca la fecha de renegociar (30 nov); la siguiente se emite el 1 abr 2027 (D-304), a propósito   // al día a propósito: su tramo desde el lote D (D-297)
      await vistaCliente(false);
      if (M.web && M.web.paquete) { const P = await M.web.paquete(M._in.S); igual(P.cliente.cuota_cent, null, 'la web recibe la cuota de un pago semestral'); ok(P.pagos.find(x => x.id === 'au-1').periodo === '2026-05', 'la web recibe otro mes'); }
    } finally { relojVuelve(); M._in.closeDetail(); paginaCerrada(); }
  });

  prueba('NV1', '«Nuevo cliente», variante B (D-289): el menú del símbolo dice «Mensual o esporádico»; primero el tipo en tres tarjetas (Gestión de redes · Solo contenido · Esporádico) y después lo mínimo de cada uno; «Atrás» vuelve a las tarjetas; uno de gestión de redes con su inicio de ciclo y cada cuánto paga; uno de solo contenido con cada cuánto paga y el día de sus entregas, sin inicio de ciclo; un esporádico, solo el nombre, en la página personal como siempre; un nombre repetido, también de un esporádico, no entra', async () => {
    await tablero([pub(1)]); await sinTareas();
    await hasta(() => M.personal && M.personal.nuevoEsporadico, 8000, 'personal.js');
    const hechos = [];
    try {
      const m = mcAbrir(); const b = [...m.querySelectorAll('[role="menuitem"]')].find(x => x.firstChild.textContent.trim() === 'Nuevo cliente');
      ok(b && /Mensual o esporádico/.test(b.textContent), 'el menú no dice «Mensual o esporádico»: ' + (b && b.textContent)); mcCerrar(); await espera(40);
      mcElegir('Nuevo cliente'); const f = await hasta(() => q('.detail form.nctipos'), 2000, 'las tarjetas');
      igual(qa('.detail .nctipos .expop b').map(x => x.textContent), ['Gestión de redes', 'Solo contenido', 'Esporádico'], 'las tres tarjetas');
      { const l = f.querySelector('input[value="contenido"]').closest('label'), t = l.textContent, cs = W.getComputedStyle(l.querySelector('.expd span')); ok(/sin feed ni meses/.test(t) && !/Cada mes/.test(t), 'la tarjeta de solo contenido promete meses: ' + t); ok(/pretty/.test(cs.textWrapStyle || cs.textWrap || ''), 'la tarjeta deja una palabra sola (text-wrap)'); }   // al día a propósito (D-312)
      ok(f.querySelector('input[value="redes"]').checked, 'no empieza en «Gestión de redes»'); ok(!q('.detail [data-form="newclient"]'), 'pide los datos antes del tipo');
      // solo contenido
      f.querySelector('input[value="contenido"]').click(); f.requestSubmit();
      let fm = await hasta(() => q('.detail [data-form="newclient"]'), 2000, 'los datos');
      igual(q('.detail h3').textContent, 'Solo contenido', 'el título de los datos'); ok(!fm.elements.cycleDay && fm.elements.pago && fm.elements.entregasDia && fm.elements.handle, 'los campos de solo contenido');
      q('.detail [data-act="nc-atras"]').click(); const f2 = await hasta(() => q('.detail form.nctipos'), 2000, '«Atrás»');
      ok(f2.querySelector('input[value="contenido"]').checked, '«Atrás» no recuerda el tipo'); f2.requestSubmit();
      fm = await hasta(() => q('.detail [data-form="newclient"]'), 2000, 'los datos otra vez');
      fm.elements.name.value = 'Contenido NV1'; fm.elements.pago.value = 'semestral'; fm.elements.entregasDia.value = '31'; ok(fm.elements.entregasDia.value !== '31', 'el día 31 se puede elegir');   // el selector de día (D-304): un día no válido no se elige, a propósito
      fm.elements.entregasDia.value = '5'; fm.requestSubmit();
      const c1 = await hasta(() => M._in.CL.find(c => c.name === 'Contenido NV1'), 3000, 'el cliente de solo contenido'); hechos.push(c1.id);
      ok(c1.servicio === 'contenido' && c1.entregasDia === 5 && c1.acuerdo && c1.acuerdo.pago === 'semestral' && c1.cycleDay === 1, 'el cliente de solo contenido: ' + json(c1));
      // gestión de redes
      await nuevoCliente('redes'); fm = q('.detail [data-form="newclient"]');
      igual(q('.detail h3').textContent, 'Gestión de redes', 'el título'); ok(fm.elements.cycleDay && fm.elements.pago && !fm.elements.entregasDia, 'los campos de gestión de redes');
      fm.elements.name.value = 'Redes NV1'; fm.elements.cycleDay.value = '15'; fm.elements.pago.value = 'trimestral'; fm.requestSubmit();   // Día 15 del selector (D-304)
      const c2 = await hasta(() => M._in.CL.find(c => c.name === 'Redes NV1'), 3000, 'el cliente de redes'); hechos.push(c2.id);
      ok(!c2.servicio && c2.cycleDay === 15 && c2.acuerdo && c2.acuerdo.pago === 'trimestral', 'el cliente de redes: ' + json(c2));
      // esporádico
      await nuevoCliente('esporadico'); fm = q('.detail [data-form="newclient"]');
      ok(!fm.elements.handle && !fm.elements.pago && /Crear esporádico/.test(fm.textContent), 'los campos del esporádico');
      fm.elements.name.value = 'Redes NV1'; fm.requestSubmit(); await espera(120); ok(/Ya existe un cliente/.test(q('.detail .ferr').textContent), 'un esporádico con el nombre de un mensual entra');
      fm.elements.name.value = 'Boda NV1'; fm.requestSubmit();
      await hasta(async () => ((await M._in.idbAll('tareas')) || []).some(t => t.tipo === 'esporadico' && t.txt === 'Boda NV1'), 3000, 'el esporádico guardado');
      ok(M.personal.abierta() && q('.pp .pp-ep') && /Boda NV1/.test(q('.pp-ep-nom').textContent), 'no abre su página');   // su página desde la 4.60 (D-377, a propósito: era «Esporádicos»)
      // un mensual con el nombre de un esporádico
      await nuevoCliente('redes'); fm = q('.detail [data-form="newclient"]'); fm.elements.name.value = 'boda nv1'; fm.requestSubmit(); await espera(120);
      ok(/esporádico con ese nombre/.test(q('.detail .ferr').textContent), 'un mensual con el nombre de un esporádico entra');
    } finally { M._in.closeDetail(); paginaCerrada(); for (const id of hechos) await M.removeClient(id); await sinTareas(); }
  });

  // un cliente de solo contenido con su página abierta (D-290; sin meses desde D-312: su tablero de noviembre, de antes, se queda
  // guardado sin verse, y su clave se devuelve)
  async function tableroContenido() {
    await tablero([]); await sinTareas();
    await M.updateClient(CLIENTE, { servicio: 'contenido', entregasDia: 5, cycleDay: 1 }); M._in.render();
    await hasta(() => M.entregasUI && q('.main > .cont .cont-izq .en-h'), 8000, 'la página de solo contenido');
    return `${CLIENTE}-${MES}`;
  }
  const scCampo = k => q(`.cont-izq .en-ed [data-k="${k}"]`);
  prueba('SC2', 'Tablero de un cliente de solo contenido (D-290, tablero A): sin feed, bandeja, estados ni Zernio; tres columnas: entregas y sesiones · calendario · acuerdo y pagos; la barra del mes solo con sus meses (sin «Revisar», contexto, «Vista cliente» ni «Web del cliente» hasta el lote D); «+ Entrega» propone la fecha de su día de entregas y abre sus campos; qué, cuánto y un enlace https (nunca otro); «entregada» con su casilla; su chip en el calendario (✓ entregada, en rojo pasada), que la abre; «Borrar entrega» con «Deshacer»; el clic derecho de un día sin «Nueva historia»; el calendario sin pasos, total ni Notion', async () => {
    const key = await tableroContenido();
    relojEn('2026-11-03T10:00:00+01:00');
    q('.side > .cal .cmes').dispatchEvent(new W.MouseEvent('dblclick', { bubbles: true }));   // el mes de hoy, con el reloj de la prueba (D-312: la página abre en el de hoy)
    try {
      ok(!q('.main .feed') && !q('.main .tray'), 'el tablero tiene feed o bandeja');
      ok(q('.main > .cont .cont-izq') && q('.main > .cont > .cont-side > .cal') && q('.main > .cont .cont-der'), 'no están las tres columnas');
      ok(!q('.bar [data-act="revisar"]') && q('.bar .clientToggle') && !q('.bar .stats') && !q('.bar .mchip[data-act="month"]'), 'la barra de un cliente de solo contenido: ' + q('.bar').textContent);   // al día a propósito: «Vista cliente» desde el lote D (D-297); sin chips de mes (D-312)
      await hasta(() => q('.side > .cal .calhead .ctit'), 4000, 'el calendario');
      ok(!q('.side > .cal .cfold') && !q('.side > .cal .ctot') && !q('.side > .cal .csync') && !q('.side > .cal .cpaso'), 'el calendario con pliegue, total, Notion o pasos');
      igual(q('.cont-der .en-h').textContent, 'Acuerdo y pagos', 'la columna del acuerdo');   // al día a propósito: su título (D-312)
      // + Entrega
      q('.cont-izq [data-en="nueva"]').click();
      await hasta(() => M._in.ent.vivas(CLIENTE).length === 1 && scCampo('que'), 3000, 'la entrega nueva abierta');
      const e1 = M._in.ent.vivas(CLIENTE)[0]; igual(e1.fecha, '2026-11-05', 'la fecha que propone su día de entregas');
      await hasta(() => D.activeElement === scCampo('que'), 2000, 'el foco en «Qué»');
      coCambiar(scCampo('que'), 'Fotos de la sesión de otoño'); await hasta(() => M._in.ent.get(e1.id).que === 'Fotos de la sesión de otoño', 2000, '«Qué» guardado');
      coCambiar(scCampo('cuanto'), '42 fotos'); await hasta(() => M._in.ent.get(e1.id).cuanto === '42 fotos', 2000, '«Cuánto» guardado');
      coCambiar(scCampo('enlace'), 'file:///Users/kevin/fotos'); await espera(80);
      igual(M._in.ent.get(e1.id).enlace, '', 'entra un enlace que no es https'); ok(/https:\/\//.test(coToast()), 'sin aviso de un enlace no válido');
      coCambiar(scCampo('enlace'), 'https://ejemplo.test/otono'); await hasta(() => M._in.ent.get(e1.id).enlace === 'https://ejemplo.test/otono', 2000, 'el enlace guardado');
      q('.cont-izq [data-en="cerrar"]').click(); await hasta(() => !scCampo('que'), 2000, '«Listo» cierra los campos');
      const a = q('.cont-izq .en-f .en-l'); ok(a && a.getAttribute('href') === 'https://ejemplo.test/otono' && a.target === '_blank' && /noopener/.test(a.rel), 'el enlace de la fila');
      // entregada
      const ck = q('.cont-izq .en-f .en-ck'); ck.click(); await hasta(() => M._in.ent.get(e1.id).entregada === '2026-11-03', 2000, 'la casilla no la marca entregada');
      await hasta(() => /^Entregas 1 entregada$/.test(q('.cont-izq .en-h').textContent.trim()), 2000, 'la cuenta de entregadas');   // al día a propósito: sin «N de M» del mes (D-312)
      // su chip en el calendario, que la abre
      const chip = await hasta(() => q('.side > .cal .cday[data-day="2026-11-05"] .chip.ty-ent'), 3000, 'el chip de la entrega');
      ok(chip.classList.contains('entregada'), 'el chip no dice entregada'); chip.click(); await hasta(() => scCampo('que'), 2000, 'el chip no la abre');
      // borrar y deshacer
      q('.cont-izq [data-en="borrar"]').click(); await hasta(() => !M._in.ent.vivas(CLIENTE).length, 2000, '«Borrar entrega»');
      const tb = await hasta(() => qa('.toast').find(t => /Deshacer/.test(t.textContent)), 2000, '«Deshacer»'); tb.querySelector('button').click();
      await hasta(() => M._in.ent.vivas(CLIENTE).length === 1, 2000, '«Deshacer» no la devuelve');
      // a final de mes propone el día de entregas del mes siguiente, y la entrega nueva se ve en la columna (lo vio el ratón real)
      relojEn('2026-11-22T10:00:00+01:00'); q('.cont-izq [data-en="nueva"]').click();
      await hasta(() => M._in.ent.vivas(CLIENTE).some(r => r.fecha === '2026-12-05') && scCampo('que'), 3000, 'la entrega del 5 dic no se ve en el tablero de noviembre');
      const e3 = M._in.ent.vivas(CLIENTE).find(r => r.fecha === '2026-12-05');
      q('.cont-izq [data-en="cerrar"]').click(); await hasta(() => !M._in.ent.get(e3.id) || M._in.ent.get(e3.id).borrado, 2000, 'una entrega nueva sin «Qué» se queda al cerrarla');   // revisión en frío (D-204)
      await hasta(() => D.activeElement === q('.cont-izq [data-en="nueva"]'), 2000, 'el foco no vuelve a «+ Entrega»');
      q('.cont-izq [data-en="nueva"]').click(); await hasta(() => scCampo('que'), 2000, 'otra entrega nueva');
      const e4 = M._in.ent.vivas(CLIENTE).find(r => r.fecha === '2026-12-05' && r.id !== e3.id); coCambiar(scCampo('que'), 'Fotos de Navidad'); await hasta(() => M._in.ent.get(e4.id).que === 'Fotos de Navidad', 2000, '«Qué»');
      q('.cont-izq [data-en="cerrar"]').click(); await espera(80);
      ok(q(`.cont-izq > .en-lista:first-of-type .en-f[data-id="${e4.id}"]`), 'la de diciembre no sale entre las pendientes: ' + q('.cont-izq').textContent.slice(0, 200));   // al día a propósito: sin meses, una sola lista (D-312)
      ok(/1 pendiente · 1 entregada/.test(q('.cont-izq .en-h').textContent), 'la cuenta: ' + q('.cont-izq .en-h').textContent);
      await M._in.ent.borrar(e4.id);
      // segunda ronda: «Listo» justo después de escribir «Qué» no la borra (el «change» y el clic seguidos)
      q('.cont-izq [data-en="nueva"]').click(); await hasta(() => scCampo('que'), 2000, 'la entrega nueva');
      const e5 = M._in.ent.vivas(CLIENTE).find(r => r.fecha === '2026-12-05' && !r.que);
      const lb = q('.cont-izq [data-en="cerrar"]'); lb.focus(); coCambiar(scCampo('que'), 'Escrita y cerrada'); lb.click(); await espera(250);   // el foco ya en «Listo», como un clic de verdad
      ok(M._in.ent.get(e5.id) && !M._in.ent.get(e5.id).borrado && M._in.ent.get(e5.id).que === 'Escrita y cerrada', '«Listo» justo después de escribir la borra');
      await M._in.ent.borrar(e5.id);
      // otro tablero con una entrega nueva vacía: se va
      q('.cont-izq [data-en="nueva"]').click(); await hasta(() => scCampo('que'), 2000, 'otra entrega nueva');
      const e6 = M._in.ent.vivas(CLIENTE).find(r => !r.que);
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [], past: [], force: true }); await espera(250);
      ok(!M._in.ent.get(e6.id) || M._in.ent.get(e6.id).borrado, 'cambiar de tablero deja la entrega vacía');
      await M.open(`${CLIENTE}-${MES}`); await hasta(() => q('.main > .cont .cont-izq .en-h'), 4000, 'de vuelta a su página');   // su tablero viejo abre su página (D-312)
      ok(!scCampo('que'), 'de vuelta, los campos siguen abiertos');
      // soltar fotos en un tablero sin bandeja
      const tr0 = json(((await M._in.idbGet('bandejas', CLIENTE)) || {}).tray || []), dt = new W.DataTransfer(); dt.items.add(await foto('sc2.jpg'));
      q('.cont-izq').dispatchEvent(new W.DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); await espera(300);
      ok(/no tiene bandeja/.test(coToast()) && json(((await M._in.idbGet('bandejas', CLIENTE)) || {}).tray || []) === tr0, 'las fotos soltadas entran en una bandeja que no se ve');
      // el día de entregas, en «Editar cliente · Datos»
      q('.tabs .tedit').click(); const ie = await hasta(() => q('.detail [data-form="editclient"] #ec-entregas'), 3000, '«Entregas antes del día» en «Editar cliente»');
      ie.value = '15'; q('.detail [data-form="editclient"]').requestSubmit(); await hasta(() => M._in.CL.find(c => c.id === CLIENTE).entregasDia === 15, 3000, 'el día de entregas no se guarda');   // Día 15 del selector (D-304)
      await M.updateClient(CLIENTE, { entregasDia: 5, cycleDay: 1 });
      // pasada
      const e2 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-11-04', que: 'Vídeo de la terraza' });
      relojEn('2026-11-10T10:00:00+01:00'); M._in.render();
      await hasta(() => q(`.cont-izq .en-f.pasada[data-id="${e2.id}"]`), 3000, 'la entrega pasada en rojo en su columna: ' + q('.cont-izq').innerHTML.slice(0, 400));
      await hasta(() => q('.side > .cal .cday[data-day="2026-11-04"] .chip.ty-ent.pasada'), 3000, 'la entrega pasada en rojo en el calendario: ' + (q('.side > .cal .cday[data-day="2026-11-04"]') || { outerHTML: '' }).outerHTML.slice(0, 300));
      // el clic derecho de un día
      a43Ctx(q('.side > .cal .cday[data-day="2026-11-25"]')); ok(!a43Items().includes('Nueva historia') && a43Items().includes('Nueva sesión'), 'el clic derecho de un día: ' + json(a43Items())); tecla('Escape'); await espera(40);
    } finally { relojVuelve(); }
  });
  prueba('SC3', 'Solo contenido en la página personal y el iPhone (D-290): su bloque cuenta entregas y dice «N de M entregadas» en lugar de pasos; una entrega pasada sin entregar sale en «Se ha pasado» y abre su tablero con ella; en el iPhone, su bloque de «Clientes» cuenta entregas, su mes las lista (el enlace se abre fuera) y la pasada sale en «Hoy»', async () => {
    await tableroContenido();
    await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-09-25', que: 'Fotos de septiembre' });   // pasada con el reloj de la batería (1 oct)
    const e2 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-11-05', que: 'Fotos de otoño', cuanto: '40 fotos', enlace: 'https://ejemplo.test/otono' });
    await M._in.ent.cambiar(e2.id, { entregada: '2026-10-01' });
    await paginaAbierta();
    try {
      const g = await hasta(() => ppGrupo('pasado'), 3000, '«Se ha pasado»');
      ok(/Fotos de septiembre/.test(g.textContent) && /6 días tarde, sin entregar/.test(g.textContent), 'la entrega pasada no sale: ' + g.textContent);
      const blq = q(`.pp-bw[data-c="${CLIENTE}"]`); ok(blq && /1 de 1 entregada/.test(blq.textContent) && !/publicaci/.test(blq.textContent), 'la tarjeta del cliente: ' + (blq && blq.textContent));
      ok(!blq.querySelector('[data-key]'), 'su bloque abre un tablero');   // su página (D-312)
      const ab = g.querySelector('[data-pp="entrega"]'); ok(!ab.dataset.key, 'la entrega pasada abre un tablero'); ab.click();
      await hasta(() => !M.personal.abierta() && !M._in.S && M._in.contCli() === CLIENTE && M.entregasUI._test.UI.abierta, 4000, 'no abre su página con ella');   // al día a propósito: su página, no su tablero (D-312)
      M.entregasUI.salir();
    } finally { paginaCerrada(); }
    await enMovilPagina(async () => {
      await irMensuales('#movil .cli');
      ok([...W.document.querySelectorAll('#movil .cli')].some(b => /1 de 1 entregada/.test(b.textContent)), 'su tarjeta de «Clientes» no cuenta entregas');   // al día a propósito (D-768)
      await irMovil(`#cli/${CLIENTE}`, '#movil .titulo h1');   // al día a propósito: su página, sin meses (D-312)
      const t = W.document.querySelector('#movil main').textContent; ok(/Entregas/.test(t) && /Fotos de otoño/.test(t) && /entregada/.test(t), 'su página no lista las entregas: ' + t.slice(0, 300));
      ok(W.document.querySelector('#movil [data-a="enlace"][data-u="https://ejemplo.test/otono"]'), 'la entrega sin su enlace');
      await irMovil('#hoy', '#movil .sec-h');
      ok(/Fotos de septiembre/.test(W.document.querySelector('#movil main').textContent), 'la entrega pasada no sale en Hoy');
    });
  });

  prueba('RN1', 'La reunión (D-291): un tipo de sesión más, «Reunión», con «Orden del día · Notas · Acuerdos», el ojo tachado de serie y sin cobro; «Nueva reunión» en el clic derecho de un día del calendario, con su día y el cliente; elegir otro tipo devuelve el ojo y el título; su chip dice «Reunión»; en la «Vista cliente», solo con el ojo abierto; «Web del cliente» no la envía (hasta el lote D)', async () => {
    await tablero([pub(1)]); await sinTareas();
    const dia = d => q(`.side > .cal .cday[data-day="${d}"]`);
    await hasta(() => dia('2026-11-25') && M.personal && M.sesiones && M.personal._p && M.personal._p.EXT && M.personal._p.EXT.sesion, 8000, 'el calendario y sesiones.js');   // tras una prueba del iPhone, la página vuelve a cargar sus módulos
    a43Ctx(dia('2026-11-25')); a43Elige('Nueva reunión');
    const d = await hasta(() => dialogo() && dialogo().dataset.dlg === 'pp-sesion' && dialogo(), 4000, '«Nueva reunión»');
    const ojo = () => d.querySelector('[data-ns="ojo"]'), tipo = k => d.querySelector(`[data-ns="clase"][data-k="${k}"]`);
    igual([d.querySelector('h3').textContent, d.querySelector('#pp-ns-nom').value, ojo().getAttribute('aria-pressed'), tipo('reunion').getAttribute('aria-checked'), d.querySelector('#pp-ns-fecha').value, d.querySelector('[type="submit"]').textContent],
      ['Nueva reunión', 'Reunión', 'false', 'true', '2026-11-25', 'Crear reunión'], 'el diálogo de «Nueva reunión»');
    ok(d.querySelector(`.pp-ns-cli [data-c="${CLIENTE}"]`), 'sin el cliente');
    tipo('foto').click(); igual([d.querySelector('h3').textContent, ojo().getAttribute('aria-pressed')], ['Nueva sesión', 'true'], 'otro tipo no devuelve el ojo ni el título');
    tipo('reunion').click(); igual(ojo().getAttribute('aria-pressed'), 'false', 'volver a «Reunión» no tacha el ojo');
    d.querySelector('form.pp-ns').requestSubmit();
    const r = await hasta(async () => ((await M._in.idbAll('tareas')) || []).find(t => t.tipo === 'sesion' && t.sesion && t.sesion.clase === 'reunion'), 4000, 'la reunión guardada');
    igual([r.txt, r.fecha, r.sesion.visible, r.sesion.apartados.map(a => [a.id, a.nombre])], ['Reunión', '2026-11-25', false, [['preguntas', 'Preguntas'], ['acuerdos', 'Acuerdos'], ['notas', 'Notas']]], 'la reunión');   // al día a propósito: desde D-383 una reunión nueva trae Preguntas · Acuerdos · Notas
    ppTecla('Escape'); await espera(250); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
    const chip = await hasta(() => q('.side > .cal .chip[data-ses]'), 4000, 'su chip'); ok(/^Reunión · /.test(chip.title), 'el chip no dice «Reunión»: ' + chip.title);
    // la vista cliente: solo con el ojo abierto
    await vistaCliente(true); await espera(120); ok(!q('.side > .cal .chip[data-ses]'), 'se ve en la «Vista cliente» con el ojo tachado'); await vistaCliente(false);
    await M._in.idbPut('tareas', r.id, { ...r, sesion: { ...r.sesion, visible: true }, at: new Date().toISOString() }); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
    await vistaCliente(true); await hasta(() => q('.side > .cal .chip[data-ses]'), 3000, 'con el ojo abierto no se ve en la «Vista cliente»'); await vistaCliente(false);
    if (M.web && M.web.paquete) { const P = await M.web.paquete(M._in.S); ok(P.sesiones.some(x => x.id === r.id && x.clase === 'reunion'), 'la web no recibe la reunión con el ojo abierto (lote D, D-297)'); }   // al día a propósito: hasta el lote D no la recibía
    // sin cobro
    const now = new Date().toISOString();
    await M._in.idbPut('tareas', 'es-rn1', { id: 'es-rn1', tipo: 'esporadico', txt: 'Esporádico RN1', creada: now, at: now });
    await M._in.idbPut('tareas', r.id, { ...r, clientes: ['es-rn1'], at: now });
    const c = await M.cobros.cargar([{ cliente: 'es-rn1', periodo: r.id, importe: 100 }]); ok(c.error && /reunión/.test(json(c.problemas)), 'una reunión acepta un cobro: ' + json(c));
    await sinTareas();
  });

  // ---------- Preguntas con respuesta (D-383) ----------
  const pqAp = r => r.sesion.apartados.find(a => a.id === 'preguntas');
  const pqDe = (r, p) => pqAp(r).grupos.flatMap(g => g.items).find(i => i.p === p);
  const pqPon = async (id, grupos, o = {}) => { await M.personal._p.cambiar(id, x => { const a = pqAp(x) || (x.sesion.apartados.push({ id: 'preguntas', nombre: 'Preguntas', visible: false }), pqAp(x)); a.grupos = grupos; Object.assign(a, o); return x; }); M.personal._p.pintar(); await espera(40); };
  prueba('PG1', 'Preguntas (D-383): una reunión nueva trae Preguntas · Acuerdos · Notas, con «Preguntas» oculta para el cliente como «Notas»; una reunión de antes no cambia; un «Preguntas» de texto libre de antes se sigue viendo entero encima de la lista y se puede escribir', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Reunión PG1', clase: 'reunion', fecha: '2026-10-03', cliente: CLIENTE });
      igual((await seRec(r.id)).sesion.apartados.map(a => [a.id, a.nombre, a.visible, Array.isArray(a.grupos) ? 'grupos' : typeof a.texto]),
        [['preguntas', 'Preguntas', false, 'grupos'], ['acuerdos', 'Acuerdos', true, 'string'], ['notas', 'Notas', false, 'string']], 'la plantilla de una reunión nueva');
      let hj = await seAbrir(r.id);
      igual([...hj.querySelectorAll('[data-col="izq"] [data-ap]')].map(s => s.dataset.ap), ['preguntas', 'acuerdos'], 'Preguntas antes que Acuerdos');
      ok(seQ('[data-ap="preguntas"] [data-hj="ojo-ap"]').getAttribute('aria-pressed') === 'false', 'Preguntas nace a la vista del cliente');
      ppTecla('Escape'); await espera(250);
      // una reunión de antes, con su plantilla y un «Preguntas» de texto libre
      const now = new Date().toISOString(), id0 = 'sspg1antes';
      const R0 = { id: id0, tipo: 'sesion', txt: 'Reunión de antes', fecha: '2026-10-04', clientes: [CLIENTE], creada: now, at: now, sesion: { clase: 'reunion', visible: true, plantilla: 1, apartados: [
        { id: 'ordendia', nombre: 'Orden del día', visible: true, texto: 'Repaso' }, { id: 'notas', nombre: 'Notas', visible: false, texto: '' }, { id: 'acuerdos', nombre: 'Acuerdos', visible: true, texto: '' },
        { id: 'preguntas', nombre: 'Preguntas', visible: true, texto: '¿Aparcamiento?\n- Delante del local' }] } };
      await M.personal._p.hacer([{ id: id0, despues: R0 }]); await M.personal.render();
      hj = await seAbrir(id0);
      igual([...hj.querySelectorAll('[data-ap]')].map(s => s.dataset.ap).sort(), ['acuerdos', 'notas', 'ordendia', 'preguntas'], 'la reunión de antes cambió de apartados');
      const vj = seQ('[data-ap="preguntas"] .pp-pq > [data-campo="ap:preguntas"]');
      ok(/¿Aparcamiento\?/.test(vj.textContent) && /Delante del local/.test(vj.textContent), 'el texto libre de antes no se ve entero: ' + vj.textContent);
      ok(seQ('[data-ap="preguntas"] [data-hj="pq-grupo"]'), 'sin «+ Grupo» debajo del texto de antes');
      ppRaton(vj, 'click', 1); vj.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })); await espera(80);
      const tx = seQ('[data-campo="ap:preguntas"]'); ok(tx.isContentEditable, 'el texto de antes no se puede escribir');
      await naEscribe(tx, ' y en la calle'); ppLeer(); await espera(80);
      await hasta(async () => /y en la calle/.test(pqAp(await seRec(id0)).texto), 3000, 'que se guarde el texto de antes');
      ok(!('grupos' in pqAp(await seRec(id0))) || !pqAp(await seRec(id0)).grupos.length, 'el texto de antes se troceó en preguntas');
      const pc = M.sesiones.paraCliente(await seRec(id0)).contenido.find(a => a.id === 'preguntas');
      ok(pc && pc.tipo === 'preguntas' && /Aparcamiento/.test(pc.texto) && !(pc.grupos || []).length, 'lo que ve el cliente del texto de antes: ' + json(pc));
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } await sinTareas(); }
  });
  prueba('PG2', 'Preguntas (D-383): se escriben en su sitio como Planos (un clic escribe y el foco no se pierde al guardar); Enter en la pregunta pasa a su respuesta; la casilla se marca sola al escribir la respuesta y se desmarca si se vacía, salvo que se marcara a mano; cada grupo se pliega con su cuenta y el apartado enseña el total; ⌘Z deshace', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Reunión PG2', clase: 'reunion', fecha: '2026-10-03', cliente: CLIENTE });
      await seAbrir(r.id);
      seQ('[data-ap="preguntas"] [data-hj="pq-grupo"]').click(); await espera(120);
      let gn = seQ('[data-ap="preguntas"] .pp-pq-gn'); ok(gn.isContentEditable && D.activeElement === gn, 'el nombre del grupo nuevo no se escribe');
      gn.textContent = ''; await naEscribe(gn, 'Carta'); naTecla(gn, 'Enter'); await espera(120);
      await hasta(async () => (pqAp(await seRec(r.id)).grupos[0] || {}).nombre === 'Carta', 3000, 'el nombre del grupo');
      seQ('[data-ap="preguntas"] [data-hj="pq-nueva"]').click(); await espera(120);
      let p = seQ('[data-ap="preguntas"] .pp-pq-p'); ok(p.isContentEditable && D.activeElement === p, 'la pregunta nueva no se escribe');
      await naEscribe(p, '¿Cuántos platos nuevos?\n'); await espera(120);
      let rr = seQ('[data-ap="preguntas"] .pp-pq-r [data-campo$=":r"]'); ok(rr.isContentEditable && D.activeElement === rr, 'Enter en la pregunta no pasa a su respuesta');
      await naEscribe(rr, 'Cuatro de temporada'); await espera(700);
      let k = await seRec(r.id), it = pqDe(k, '¿Cuántos platos nuevos?');
      igual([it.r, it.hecha, it.auto], ['Cuatro de temporada', true, true], 'la respuesta no marca la casilla');
      ok(D.activeElement === seQ('[data-ap="preguntas"] .pp-pq-r [data-campo$=":r"]') && D.activeElement.isContentEditable, 'guardar quitó el foco de la respuesta');
      ok(seQ('[data-ap="preguntas"] [data-hj="pq-hecha"]').checked, 'la casilla no sale marcada');
      igual([seQ('[data-ap="preguntas"] .pp-hj-aph .pp-hj-n').textContent, seQ('[data-ap="preguntas"] .pp-pq-gh .pp-hj-n').textContent], ['1 de 1 respondidas', '1 de 1'], 'las cuentas');
      // vaciar la respuesta: se desmarca (se había marcado sola)
      rr = D.activeElement; rr.textContent = ''; rr.dispatchEvent(new W.InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' })); await espera(700);
      it = pqDe(await seRec(r.id), '¿Cuántos platos nuevos?'); ok(!it.hecha && !it.auto && !it.r, 'vaciar la respuesta no la desmarca: ' + json(it));
      ppLeer(); await espera(120);
      // a mano: se queda marcada aunque se escriba y se vacíe la respuesta
      seQ('[data-ap="preguntas"] [data-hj="pq-hecha"]').click(); await espera(150);
      it = pqDe(await seRec(r.id), '¿Cuántos platos nuevos?'); ok(it.hecha && !it.auto, 'la casilla a mano: ' + json(it));
      await pqPon(r.id, [{ ...pqAp(await seRec(r.id)).grupos[0], items: [{ ...it, r: 'Tal vez' }] }]);
      rr = seQ('[data-ap="preguntas"] .pp-pq-r [data-campo$=":r"]'); ppRaton(rr, 'click', 1); await espera(80); rr = seQ('[data-ap="preguntas"] .pp-pq-r [data-campo$=":r"]');
      rr.textContent = ''; rr.dispatchEvent(new W.InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' })); await espera(700); ppLeer(); await espera(120);
      ok(pqDe(await seRec(r.id), '¿Cuántos platos nuevos?').hecha, 'vaciar la respuesta desmarcó una marcada a mano');
      // plegar el grupo
      seQ('[data-ap="preguntas"] [data-hj="pq-plg"]').click(); await espera(120);
      ok(seQ('[data-ap="preguntas"] .pp-pq-g').classList.contains('plg') && !seHoja().querySelector('[data-ap="preguntas"] .pp-pq-it') && seQ('[data-hj="pq-plg"]').getAttribute('aria-expanded') === 'false' && D.activeElement === seQ('[data-hj="pq-plg"]'), 'el grupo no se pliega o pierde el foco');
      seQ('[data-ap="preguntas"] [data-hj="pq-plg"]').click(); await espera(120); ok(seHoja().querySelector('[data-ap="preguntas"] .pp-pq-it'), 'el grupo no se despliega');
      // ⌘Z: la marca a mano se deshace
      const n0 = pqDe(await seRec(r.id), '¿Cuántos platos nuevos?');
      seQ('[data-ap="preguntas"] [data-hj="pq-hecha"]').click(); await espera(150); ok(!pqDe(await seRec(r.id), '¿Cuántos platos nuevos?').hecha, 'desmarcar a mano');
      ppTecla('z', { metaKey: true }); await espera(200); igual(pqDe(await seRec(r.id), '¿Cuántos platos nuevos?').hecha, n0.hecha, '⌘Z no devuelve la marca');
      // clic derecho: borrar la pregunta
      a43Ctx(seQ('[data-ap="preguntas"] .pp-pq-it')); a43Elige('Borrar pregunta'); await espera(150);
      igual(pqAp(await seRec(r.id)).grupos[0].items.length, 0, '«Borrar pregunta»');
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } await sinTareas(); }
  });
  prueba('PG3', 'La lista de preguntas (D-383): MESA.preguntas carga y enseña una sola lista por grupos (sin repetir); «Cargar preguntas de descubrimiento» la copia al final sin repetir las que ya están, cada una en su grupo del mismo nombre, en un paso de ⌘Z; «Editar la lista de preguntas» la cambia sin tocar las sesiones', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      ok((await M.preguntas.cargar([])).error, 'una lista vacía se carga');
      const c = await M.preguntas.cargar([{ grupo: 'Carta', preguntas: ['¿Cuántos platos nuevos?', '¿Hay terraza?'] }, { grupo: 'Equipo', preguntas: ['¿Quién cocina?'] }, { grupo: 'carta', pregunta: '¿Cuántos  platos nuevos?' }]);
      igual([c.ok, c.grupos, c.n], [true, 2, 3], 'cargar la lista');
      igual(await M.preguntas.ver(), [{ grupo: 'Carta', preguntas: ['¿Cuántos platos nuevos?', '¿Hay terraza?'] }, { grupo: 'Equipo', preguntas: ['¿Quién cocina?'] }], 'ver la lista');
      const r = await M.sesiones._test.crear({ txt: 'Reunión PG3', clase: 'reunion', fecha: '2026-10-03', cliente: CLIENTE });
      await seAbrir(r.id);
      ok(seQ('[data-ap="preguntas"] [data-hj="pq-cargar"]'), 'una reunión sin preguntas no ofrece cargarlas');
      await pqPon(r.id, [{ id: 'pgpg3a', nombre: 'Carta', items: [{ id: 'pqpg3a', p: '¿Cuántos platos nuevos?', r: 'Seis', hecha: true, auto: true }] }]); await espera(120);
      ok(!seHoja().querySelector('[data-ap="preguntas"] [data-hj="pq-cargar"]'), 'con preguntas sigue el botón de cargarlas');
      seQ('[data-ap="preguntas"] [data-hj="ap-mas"]').click(); await espera(80); a43Elige('Cargar preguntas de descubrimiento'); await espera(250);
      let k = await seRec(r.id);
      igual(pqAp(k).grupos.map(g => [g.nombre, g.items.map(i => i.p)]), [['Carta', ['¿Cuántos platos nuevos?', '¿Hay terraza?']], ['Equipo', ['¿Quién cocina?']]], 'cargar en la reunión');
      igual(pqDe(k, '¿Cuántos platos nuevos?').r, 'Seis', 'cargar pisó una respuesta');
      ok(/2 preguntas añadidas/.test((q('.toasts .toast') || {}).textContent || ''), 'el aviso de cuántas: ' + (q('.toasts .toast') || {}).textContent);
      ppTecla('z', { metaKey: true }); await espera(200);
      igual(pqAp(await seRec(r.id)).grupos.map(g => g.items.length), [1], '⌘Z no deshace la carga de una vez');
      // editar la lista: quitar una, cambiar el grupo de otra, añadir una
      seQ('[data-ap="preguntas"] [data-hj="ap-mas"]').click(); await espera(80); a43Elige('Editar la lista de preguntas');
      const d = await hasta(() => dialogo() && dialogo().dataset.dlg === 'pp-preguntas' && dialogo(), 3000, 'el diálogo de la lista');
      const filas = () => [...d.querySelectorAll('.pp-pql-f')];
      igual(filas().map(f => [f.querySelector('.pp-pql-p').value, f.querySelector('.pp-pql-g').value]), [['¿Cuántos platos nuevos?', 'Carta'], ['¿Hay terraza?', 'Carta'], ['¿Quién cocina?', 'Equipo']], 'las filas del diálogo');
      filas()[1].querySelector('[data-pql="x"]').click();
      filas()[1].querySelector('.pp-pql-g').value = 'Carta';
      d.querySelector('[data-pql="mas"]').click(); const u = filas()[2]; u.querySelector('.pp-pql-p').value = '¿Hay menú del día?'; u.querySelector('.pp-pql-g').value = 'Horario';
      d.querySelector('form').requestSubmit(); await espera(200);
      igual(await M.preguntas.ver(), [{ grupo: 'Carta', preguntas: ['¿Cuántos platos nuevos?', '¿Quién cocina?'] }, { grupo: 'Horario', preguntas: ['¿Hay menú del día?'] }], 'la lista editada');
      igual(pqAp(await seRec(r.id)).grupos.map(g => g.items.length), [1], 'editar la lista tocó la reunión');
      ppTecla('z', { metaKey: true }); await espera(200);
      igual((await M.preguntas.ver()).map(g => g.grupo), ['Carta', 'Equipo'], '⌘Z no devuelve la lista de antes');
    } finally { try { M._in.closeDetail(); } catch (e) { /* */ } try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } await sinTareas(); }
  });
  prueba('PG4', 'Lo que ve el cliente de las preguntas (D-383): con el ojo tachado (de serie) no viajan; con él abierto, sus grupos con preguntas y sus respuestas; vacías, nada; «Ver como el cliente» las enseña sin casillas ni botones; una respuesta que nombra a otro cliente no se envía; demasiado texto lo dice', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo();
      const { e, s2 } = await epCliente('pg4esp', 'Esporádico PG4');
      const pc = async () => (M.sesiones.paraCliente(await seRec(s2.id)) || { contenido: [] }).contenido.find(a => a.id === 'preguntas');
      ok(!(await pc()), 'una reunión nueva enseña sus preguntas vacías u ocultas');
      await pqPon(s2.id, [{ id: 'pgpg4a', nombre: 'Carta', items: [{ id: 'pqpg4a', p: '¿Cuántos platos nuevos?', r: 'Cuatro de temporada', hecha: true, auto: true }, { id: 'pqpg4b', p: '¿Abre los lunes?' }] }, { id: 'pgpg4b', nombre: 'Vacío', items: [] }]);
      ok(!(await pc()), 'con el ojo tachado viajan');
      await pqPon(s2.id, pqAp(await seRec(s2.id)).grupos, { visible: true });
      igual(await pc(), { id: 'preguntas', nombre: 'Preguntas', tipo: 'preguntas', grupos: [{ nombre: 'Carta', items: [{ p: '¿Cuántos platos nuevos?', r: 'Cuatro de temporada', hecha: true }, { p: '¿Abre los lunes?', r: '', hecha: false }] }] }, 'lo que ve el cliente');
      await seAbrir(s2.id); seQ('[data-hj="vista"]').click(); await espera(120);
      ok(!seHoja().querySelector('[data-ap="preguntas"] .pp-ck, [data-ap="preguntas"] .pp-cmas, [data-ap="preguntas"] [data-hj="pq-plg"]'), '«Ver como el cliente» enseña casillas o botones');
      igual([...seHoja().querySelectorAll('[data-ap="preguntas"] .pp-pq-it')].map(x => x.textContent.trim()), ['¿Cuántos platos nuevos?Cuatro de temporada', '¿Abre los lunes?'], 'las preguntas como las ve el cliente');
      ok(!/Respuesta…/.test(seHoja().querySelector('[data-ap="preguntas"]').textContent), 'el cliente ve «Respuesta…»');
      M.personal._p.cerrarCard(true); await espera(200);
      await epAbre(e.id);
      await conWeb(async () => {
        wbSesion(); await espera(60);
        let P = await M.web.paquete(); igual(P.problemas, [], 'las preguntas paran el envío');
        ok(P.sesiones.find(x => x.id === s2.id).contenido.some(a => a.tipo === 'preguntas'), 'las preguntas no viajan');
        await pqPon(s2.id, [{ id: 'pgpg4a', nombre: 'Carta', items: [{ id: 'pqpg4a', p: '¿Cuántos platos nuevos?', r: 'Como la de ' + NOMBRE, hecha: true }] }], { visible: true });
        P = await M.web.paquete(); ok(P.problemas.length && P.problemas.some(m => /Preguntas/.test(m)), 'una respuesta con otro cliente no se para: ' + json(P.problemas));
        await pqPon(s2.id, [{ id: 'pgpg4a', nombre: 'Carta', items: Array.from({ length: 60 }, (_, i) => ({ id: 'pqpg4x' + i, p: 'Pregunta ' + i, r: 'x'.repeat(3990) })) }], { visible: true });
        P = await M.web.paquete(); ok(P.demasiadas.some(m => /demasiado texto/.test(m)), 'demasiado texto no lo dice: ' + json(P.demasiadas));
      });
    } finally { await epFin(); }
  });
  prueba('PG5', 'Las preguntas en el iPhone (D-383): el núcleo da sus grupos con su cuenta y cada pregunta con su respuesta; contestar la marca sola como en el Mac y la casilla se cambia; cada cosa, una operación de su pregunta', async () => {
    await tablero([pub(1)]); await sinTareas();
    try {
      await paginaAbierta(); await seListo();
      const r = await M.sesiones._test.crear({ txt: 'Reunión PG5', clase: 'reunion', fecha: '2026-10-03', cliente: CLIENTE });
      await pqPon(r.id, [{ id: 'pgpg5a', nombre: 'Carta', items: [{ id: 'pqpg5a', p: '¿Cuántos platos nuevos?' }, { id: 'pqpg5b', p: '¿Abre los lunes?', r: 'Sí', hecha: true, auto: true }] }], { texto: 'De antes' });
      const v = await M.sesiones.movil.vista(r.id), a = v.apartados.find(x => x.id === 'preguntas');
      igual([a.tipo, a.texto, a.cuenta, a.grupos.map(g => [g.nombre, g.hechas, g.items.map(i => [i.id, i.p, i.r, i.hecha])])],
        ['preguntas', 'De antes', { hechas: 1, n: 2 }, [['Carta', 1, [['pqpg5a', '¿Cuántos platos nuevos?', '', false], ['pqpg5b', '¿Abre los lunes?', 'Sí', true]]]]], 'lo que da el núcleo al iPhone');
      const sub = q0 => ({ ap: 'preguntas', g: 'pgpg5a', q: q0 });
      igual(await M.sesiones.movil.campo(r.id, 'pregunta', sub('pqpg5a')), { v: { r: '', hecha: false } }, 'lo visto de una pregunta');
      ok((await M.sesiones.movil.campo(r.id, 'pregunta', sub('nada'))).error, 'una pregunta que no existe');
      ok((await M.sesiones.movil.editar(r.id, 'pregunta', sub('pqpg5a'))).error, 'una operación sin respuesta ni casilla');
      igual(await M.sesiones.movil.editar(r.id, 'pregunta', { ...sub('pqpg5a'), r: 'Cuatro de temporada' }), { ok: true }, 'contestar');
      let it = pqDe(await seRec(r.id), '¿Cuántos platos nuevos?'); igual([it.r, it.hecha, it.auto], ['Cuatro de temporada', true, true], 'contestar en el iPhone no la marca');
      igual(await M.sesiones.movil.editar(r.id, 'pregunta', { ...sub('pqpg5b'), hecha: false }), { ok: true }, 'desmarcar');
      it = pqDe(await seRec(r.id), '¿Abre los lunes?'); ok(!it.hecha && !it.auto && it.r === 'Sí', 'desmarcar en el iPhone: ' + json(it));
      ok((await M.sesiones.movil.editar(r.id, 'pregunta', { ap: 'acuerdos', g: 'pgpg5a', q: 'pqpg5a', r: 'x' })).error, 'una pregunta en otro apartado');
    } finally { await sinTareas(); }
  });

  prueba('ZM1', 'El enlace de métricas de Zernio (D-292): en «Editar cliente · Datos», opcional y solo https; «Guardar» lo guarda con su fecha; uno http no entra; vaciado se quita', async () => {
    await tablero([pub(1)]);
    const abrir = async () => { q('.tabs .tedit').click(); return hasta(() => q('.detail [data-form="editclient"] #ec-metricas'), 3000, 'el campo de métricas'); };
    let i = await abrir();
    ok(/Enlace de métricas \(Zernio\)/.test(q('.detail label[for="ec-metricas"]').textContent) && i.value === '', 'el campo vacío y su etiqueta');
    i.value = 'http://zernio.test/m/cliente'; q('.detail [data-form="editclient"]').requestSubmit(); await espera(120);
    ok(/https:\/\//.test(q('.detail .ferr').textContent) && !M._in.CL.find(c => c.id === CLIENTE).metricas, 'entra un enlace http');
    i.value = 'https://zernio.test/m/cliente'; q('.detail [data-form="editclient"]').requestSubmit();
    await hasta(() => M._in.CL.find(c => c.id === CLIENTE).metricas === 'https://zernio.test/m/cliente', 3000, 'el enlace guardado');
    const at = M._in.CL.find(c => c.id === CLIENTE).metricasAt; ok(at, 'sin su fecha');
    i = await abrir(); igual(i.value, 'https://zernio.test/m/cliente', 'al abrir otra vez no sale');
    i.value = ''; q('.detail [data-form="editclient"]').requestSubmit();
    await hasta(() => !('metricas' in M._in.CL.find(c => c.id === CLIENTE)), 3000, 'vaciado no se quita');
    ok(M._in.CL.find(c => c.id === CLIENTE).metricasAt > at, 'quitarlo no cambia su fecha');
  });



  // ---------- ajustes de la 4.42, lote D: el portal y la «Vista cliente» (D-293 a D-297) ----------
  const vdCol = () => q('.main > .vc-lado'), vdR = e => e.getBoundingClientRect();
  const vdIg = () => q('.detail[data-dlg="ig"] .igcard');
  async function vdCerrarIg() { const x = q('.detail[data-dlg="ig"] [data-act="close"]'); if (x) { x.click(); await espera(60); } }
  prueba('VD1', 'A pantalla completa (D-293): en la «Vista cliente», la columna derecha llega abajo como el calendario y reparte «Tus pagos» (arriba, 1/3) y «Cómo fue» (2/3), cada uno se desliza dentro (la columna entera no); con uno solo, ese la llena; las casillas del calendario llenan su alto', async () => {
    await ifListo(); await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      await hasta(() => M.cobrosUI, 8000, 'cobros.js');
      await coCliente({ importe: 450, dia: 15, plazo: 10 });
      const L = []; for (let i = 1; i <= 10; i++) { const m = `2026-${String(i).padStart(2, '0')}`; L.push({ id: 'vd1-' + m, cliente: CLIENTE, periodo: m, importe: 450, factura: 'VD-' + i, emitida: m + '-15', vence: m + '-25', cobrada: m + '-20' }); }
      ok((await M.cobros.cargar(L)).ok, 'cargar');
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES('2026-10', 2) })).ok, 'el resumen de octubre');
      await vistaCliente(true); M._in.render(); await espera(150);
      const col = await hasta(() => vdCol() && vdCol().querySelector('[data-vc="comofue"]') && vdCol().querySelector('[data-vc="pagos"]') && vdCol(), 3000, 'la columna derecha con las dos partes');
      const p = col.querySelector('[data-vc="pagos"]'), c = col.querySelector('[data-vc="comofue"]'), cal = q('.side > .cal');
      igual(col.firstElementChild, p, '«Tus pagos» no va arriba');
      cerca(vdR(col).bottom, vdR(cal).bottom, 2, 'la columna derecha no llega abajo como el calendario');
      const gap = parseFloat(W.getComputedStyle(col).rowGap) || 0, H = col.clientHeight - gap;
      cerca(vdR(p).height, H / 3, 3, '«Tus pagos» no mide un tercio');
      cerca(vdR(c).height, 2 * H / 3, 3, '«Cómo fue» no mide dos tercios');
      igual([W.getComputedStyle(p).overflowY, W.getComputedStyle(c).overflowY], ['auto', 'auto'], 'las partes no se deslizan dentro');
      ok(p.scrollHeight > p.clientHeight, '«Tus pagos» con diez facturas debería deslizarse dentro');
      ok(col.scrollHeight <= col.clientHeight + 1, 'la columna entera se desliza');
      const g = q('.side > .cal .cgrid'), b = q('.side > .cal .calbody');
      ok(vdR(b).bottom - vdR(g).bottom < 24, `las casillas no llenan el alto del calendario (sobran ${Math.round(vdR(b).bottom - vdR(g).bottom)} px)`);
      // con una sola parte, la llena
      await M._test.cobBorrarTodo(); await coCliente(null); M._in.render(); await espera(150);
      const c2 = await hasta(() => vdCol() && !vdCol().querySelector('[data-vc="pagos"]') && vdCol().querySelector('[data-vc="comofue"]'), 3000, 'solo «Cómo fue»');
      cerca(vdR(c2).height, vdCol().clientHeight, 3, 'una sola parte no llena la columna');
    } finally { relojVuelve(); await vistaCliente(false); }
  });
  prueba('VD2', '«Ver más en Zernio» (D-294): con el enlace de métricas del cliente, justo bajo el título de «Cómo fue» y a la vista arriba de su panel, con el icono de enlace externo; abre otra pestaña sin decir de dónde viene; sin enlace, nada; en mi vista, nada', async () => {
    await ifListo(); await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    try {
      ok((await M.informe.cargar(CLIENTE, '2026-10', { resumen: IF_RES('2026-10', 2) })).ok, 'el resumen de octubre');
      await vistaCliente(true); M._in.render(); await espera(120);
      const cf = () => q('.main > .vc-lado [data-vc="comofue"]');
      await hasta(cf, 3000, '«Cómo fue»'); ok(!cf().querySelector('a.if-zernio'), 'sale sin enlace');
      await M.updateClient(CLIENTE, { metricas: 'https://metricas.ejemplo.test/vd2' }); M._in.render(); await espera(150);
      const a = await hasta(() => cf() && cf().querySelector('a.if-zernio'), 3000, '«Ver más en Zernio»');
      igual([a.textContent.trim(), a.getAttribute('href'), a.target, a.rel], ['Ver más en Zernio', 'https://metricas.ejemplo.test/vd2', '_blank', 'noopener noreferrer'], 'el enlace');
      ok(a.querySelector('svg'), 'sin el icono de enlace externo');
      igual(cf().querySelector('.if-h').nextElementSibling, a, 'no va justo bajo el título');
      ok(vdR(a).bottom <= vdR(cf()).top + 120, 'no queda a la vista arriba del panel');
      ok(vdR(a).height >= 32 && vdR(a).height <= 44, 'la pastilla mide ' + Math.round(vdR(a).height) + ' px');
      await vistaCliente(false); const a2 = q('a.if-zernio'); ok(!a2 || !a2.getClientRects().length, 'se ve en mi vista');
    } finally { relojVuelve(); await M.updateClient(CLIENTE, { metricas: '' }); await vistaCliente(false); }
  });
  prueba('VD3', 'La ventana de una publicación en la «Vista cliente», la del portal (D-295): la foto a su proporción y del alto de la ventana (como mucho min(92vh, 880 px)); a la derecha 400 px: la cuenta y la ×, título, fecha y estado, y el caption con lo que dijo el cliente (de lo ya leído: abrirla no pide nada), que se deslizan juntos; sin «Me gusta», compartir ni guardar; desde la vista de historias, la misma', async () => {
    await tablero([pub(1), pub(2)]);
    await poner('r1', [await foto('vd3.jpg', 1080, 1350)]);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: 'CAPTION-VD3' }, { tone: 'b', text: 'b' }, { tone: 'c', text: 'c' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0, sent: { text: 'CAPTION-VD3' } } });
    M.setEstado('r1', 'aprobar');
    await conWeb(async sv => {
      wbSesion();
      const r0 = await M.web.enviar(); ok(r0.ok, 'no se envió: ' + json(r0));
      const p1 = sv.db.publicaciones.find(x => x.caption === 'CAPTION-VD3'), hora = new Date(Date.now() - 60000).toISOString(), XSS = 'Me gusta <b>mucho</b> la foto';
      sv.db.comentarios.push({ id: 'vd3c1', cliente_id: CLIENTE, pid: p1.pid, version: p1.version, diapositiva: null, texto: XSS, autor_nombre: 'Ana', de_kevin: false, hora, resuelto: null },
        { id: 'vd3c2', cliente_id: CLIENTE, pid: p1.pid, version: p1.version, diapositiva: null, texto: 'Hecho: la cambio.', autor_nombre: 'Kevin', de_kevin: true, hora: new Date(Date.now() - 30000).toISOString(), resuelto: null });
      await M.web.leer(); await espera(60);
      await vistaCliente(true);
      try {
        const n0 = sv.pedidos.length;
        q('.cell[data-slot="r1"]').click();
        const card = await hasta(vdIg, 3000, 'la ventana');
        await espera(120);
        igual(sv.pedidos.length, n0, 'abrirla pide algo al servidor: ' + json(sv.pedidos.slice(n0).map(x => x.ruta)));
        const media = card.querySelector('.igmedia'), side = card.querySelector('.igside'), Hm = Math.min(W.innerHeight * 0.92, 880);
        cerca(vdR(side).width, 400, 1, 'la columna derecha no mide 400 px');
        cerca(vdR(media).width / vdR(media).height, 0.8, 0.01, 'la foto no va a su proporción');
        cerca(vdR(media).height, Math.min(Hm, (W.innerWidth - 48 - 400) / 0.8), 2, 'la foto no mide el alto de la ventana');
        ok(!card.querySelector('.igacts, .iglikes, .igadd, .igmore'), 'quedan los «Me gusta», compartir o guardar de adorno');
        const cab = side.querySelector('.ighead'); ok(cab && cab.querySelector('[data-act="close"]'), 'la × no va en la cabecera de la cuenta');
        igual([side.querySelector('.ighd .igt').textContent, side.querySelector('.ighd .igest').textContent.trim()], [slot('r1').name ? M._in.shortLabel(slot('r1').name, 'Foto') : 'Foto', 'Por aprobar'], 'título y estado');
        ok(side.querySelector('.ighd .igf').textContent.length > 4, 'sin fecha');
        const body = side.querySelector('.igbody');
        ok(body && W.getComputedStyle(body).overflowY === 'auto', 'el caption y los comentarios no se deslizan juntos');
        ok(/CAPTION-VD3/.test(body.querySelector('.igcap').textContent), 'sin el caption');
        const cms = [...body.querySelectorAll('.igcoms li')].map(li => li.textContent);
        ok(cms.length === 2 && cms[0].includes(XSS) && /Kevin/.test(cms[1]), 'lo que dijo el cliente: ' + json(cms));
        ok(!body.querySelector('.igcoms b:not(.igq-n)') || ![...body.querySelectorAll('.igcoms p')].some(p => p.querySelector('b')), 'el comentario se pintó como HTML');
        ok(!card.querySelector('textarea, input'), 'se puede escribir en la «Vista cliente»');
        await vdCerrarIg();
        // desde la vista de historias (D-079): la misma ventana
        await vistaCliente(false); M._in.openIG('r1', 0, true); const c2 = await hasta(vdIg, 3000, 'la ventana desde las historias');
        ok(c2.querySelector('.igside .ighd .igest') && !c2.querySelector('.igacts'), 'desde las historias, otra ventana');
        ok(!q('.detail[data-dlg="ig"] .igedit'), 'desde las historias lleva «Editar»');
        await vdCerrarIg();
      } finally { await vdCerrarIg(); await vistaCliente(false); }
    });
  });
  prueba('VD4', 'Las flechas del carrusel (D-296): 30 px, blancas al 72 %, la flecha de 16 px, y 44 px de toque, en la «Vista cliente»', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('vd4a.jpg', 1080, 1350), await foto('vd4b.jpg', 1080, 1350), await foto('vd4c.jpg', 1080, 1350)]);
    await vistaCliente(true);
    try {
      q('.cell[data-slot="r1"]').click();
      const n = await hasta(() => q('.detail[data-dlg="ig"] .igmedia .nav.next:not([hidden])'), 3000, 'la flecha siguiente');
      const R = vdR(n); igual([Math.round(R.width), Math.round(R.height)], [30, 30], 'la flecha no mide 30 px');
      const bg = W.getComputedStyle(n).backgroundColor.match(/[\d.]+/g).map(Number);
      ok(bg[0] === 255 && bg[1] === 255 && bg[2] === 255 && Math.abs((bg[3] == null ? 1 : bg[3]) - 0.72) < 0.01, 'no es blanca al 72 %: ' + W.getComputedStyle(n).backgroundColor);
      const sv = n.querySelector('svg'); igual(Math.round(vdR(sv).width), 16, 'la flecha de dentro no mide 16 px');
      const t = W.document.elementFromPoint(R.right + 6, R.top + R.height / 2); ok(t === n || n.contains(t), 'no tiene 44 px de toque (a 6 px de su borde hay ' + (t && t.className) + ')');
    } finally { await vdCerrarIg(); await vistaCliente(false); }
  });
  prueba('VD5', '«Tus pagos» con su tramo en la «Vista cliente» (D-297): «Pago semestral · 2700 €», «Cubre may – oct 2026 · el siguiente, el 1 nov» y cada factura «Mayo – octubre»; la siguiente no se repite abajo; nunca la fecha de renegociar; uno mensual, como siempre', async () => {
    await tablero([pub(1)]);
    relojEn('2026-10-20T10:00:00+02:00');
    try {
      await hasta(() => M.cobrosUI, 8000, 'cobros.js');
      await CB().acuGuardar(CLIENTE, AU_ACU);
      ok((await M.cobros.cargar([{ id: 'vd5-1', cliente: CLIENTE, periodo: '2026-05', hasta: '2026-10', importe: 2700, factura: 'VD5-1', emitida: '2026-05-01', vence: '2026-05-16', cobrada: '2026-05-10' }])).ok, 'cargar');
      await vistaCliente(true); M._in.render(); await espera(120);
      const p = await hasta(() => q('.main > .vc-lado [data-vc="pagos"]'), 3000, '«Tus pagos»');
      igual(p.querySelector('.co-vh').textContent, 'Tus pagos Pago semestral · 2700 € · may\u00a02026 – abr\u00a02027, se\u00a0renueva', 'el título');   // el acuerdo de cuándo a cuándo (D-308); sin partir las fechas (D-310), a propósito
      igual(p.querySelector('.co-vcubre') && p.querySelector('.co-vcubre').textContent, 'Cubre may – oct 2026 · próxima factura, el 1 nov', 'el tramo');   // «próxima factura» (D-311), a propósito;   // el siguiente se emite el 1 nov, su primer mes (D-309), a propósito
      igual(p.querySelector('.co-vl li .m').textContent, 'Mayo – octubre · 2700 €', 'la factura');
      ok(!p.querySelector('.co-vprox'), 'la siguiente se repite abajo');
      ok(!/1 abr|renegoci/i.test(p.textContent), 'sale la fecha de renegociar: ' + p.textContent);   // «abr 2027» es el final del acuerdo (D-308); renegociar sería «1 abr», a propósito
      // mensual: como siempre
      await CB().acuGuardar(CLIENTE, { pago: 'mensual', importe: 450, dia: 15, plazo: 10, desde: '', meses: null, renueva: true, renegociar: '2027-04-01' }); M._in.render(); await espera(120);
      const p2 = await hasta(() => q('.main > .vc-lado [data-vc="pagos"] .co-vh') && /al mes/.test(q('.main > .vc-lado [data-vc="pagos"] .co-vh').textContent) && q('.main > .vc-lado [data-vc="pagos"]'), 3000, 'el mensual');
      igual(p2.querySelector('.co-vh').textContent, 'Tus pagos 450 € al mes', 'el título de un mensual'); ok(!p2.querySelector('.co-vcubre'), 'un mensual dice su tramo');
    } finally { relojVuelve(); await vistaCliente(false); }
  });
  prueba('VD6', 'Un cliente de solo contenido en la «Vista cliente» (D-297): en su barra, «Vista cliente»; sus entregas del mes en el sitio del feed, solo para mirar (el enlace, solo entregada), el calendario con sesiones con el ojo abierto y entregas, y «Tus pagos»; nada de lo de Kevin', async () => {
    await tableroContenido();
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      const e1 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-11-05', que: 'Fotos de otoño', cuanto: '40 fotos', enlace: 'https://ejemplo.test/vd6' }); await M._in.ent.cambiar(e1.id, { entregada: '2026-11-04' });
      await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-11-25', que: 'Vídeo de la cata', cuanto: '1 vídeo', enlace: 'https://ejemplo.test/vd6-aun' });
      await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-11-02', que: 'Retratos del equipo' });   // pasada sin entregar: para el cliente, «En camino»
      await coCliente({ importe: 500, dia: 1, plazo: 15 });
      M._in.render(); await espera(150);
      ok(q('.bar .clientToggle'), 'sin «Vista cliente» en su barra');
      await vistaCliente(true); await espera(150);
      const izq = await hasta(() => q('.main > .cont .cont-izq .en-vc'), 3000, 'sus entregas para el cliente');
      ok(!q('.main > .cont [data-en="nueva"], .main > .cont .en-ed, .main > .cont .cont-izq input'), 'se puede escribir en la «Vista cliente»');
      ok(izq.querySelector('a[href="https://ejemplo.test/vd6"][target="_blank"]'), 'la entregada sin su enlace');
      ok(!q('#mesa a[href="https://ejemplo.test/vd6-aun"]'), 'se ve el enlace de una sin entregar');
      ok(/Fotos de otoño/.test(izq.textContent) && /Vídeo de la cata/.test(izq.textContent) && /Retratos del equipo/.test(izq.textContent), 'faltan entregas: ' + izq.textContent);
      ok(!/sin entregar|Borrar|Acuerdo|Renegociar|sin emitir/i.test(q('.main').innerText), 'se ve algo de Kevin: ' + q('.main').innerText.slice(0, 300));
      ok(!qa('.main > .cont .cal').some(c => c.getClientRects().length), 'se ve un calendario');   // al día a propósito: la lista, sin calendario (D-312)
      ok(q('.main > .cont > .vc-lado [data-vc="pagos"]') && !q('.main > .cont > .cont-der').getClientRects().length, 'sin «Tus pagos» a la derecha (o se ve el acuerdo de Kevin)');
      await vistaCliente(false); ok(q('.main > .cont .cont-izq .en-h') && !q('.main > .cont .en-vc'), 'mi vista no vuelve');
    } finally { relojVuelve(); await vistaCliente(false); }
  });
  prueba('WD1', 'Lo que la web recibe del lote D (D-294, D-297): el servicio, el enlace de métricas, cada cuánto paga, el importe de cada pago y el tramo de hoy, nunca la fecha de renegociar; cada factura con su tramo; la reunión con el ojo abierto, como «reunion»; las entregas de un cliente de solo contenido (el enlace, solo entregada), con la comprobación de otros clientes; enviar las sube y quita las que ya no están; «Web del cliente» en su barra', async () => {
    await tableroContenido();
    relojEn('2026-10-20T10:00:00+02:00');
    try {
      await M.updateClient(CLIENTE, { metricas: 'https://metricas.ejemplo.test/wd1' });
      await CB().acuGuardar(CLIENTE, AU_ACU);
      ok((await M.cobros.cargar([{ id: 'wd1-1', cliente: CLIENTE, periodo: '2026-05', hasta: '2026-10', importe: 2700, factura: 'WD1-1', emitida: '2026-05-01', vence: '2026-05-16', cobrada: '2026-05-10' }])).ok, 'cargar');
      const e1 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-11-05', que: 'Fotos de octubre', cuanto: '30 fotos', enlace: 'https://ejemplo.test/wd1' }); await M._in.ent.cambiar(e1.id, { entregada: '2026-11-04' });
      const e2 = await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-10-28', que: 'Vídeo', enlace: 'https://ejemplo.test/wd1-aun' });
      await hasta(() => M.sesiones && M.sesiones._test, 8000, 'sesiones.js');
      await M.sesiones._test.crear({ txt: 'Reunión de octubre', clase: 'reunion', visible: true, fecha: '2026-11-15', clientes: [CLIENTE] });
      await M.sesiones._test.crear({ txt: 'Reunión privada', clase: 'reunion', visible: false, fecha: '2026-11-16', clientes: [CLIENTE] });   // con el ojo tachado: no va
      await M.sesiones._test.crear({ txt: 'Rodaje', clase: 'foto', fecha: '2026-11-22', clientes: [CLIENTE] });
      await conWeb(async sv => {
        wbSesion(); M._in.renderBar(); await espera(60);
        ok(q('.bar .cavw') && !q('.bar .webbtn'), 'sin el sitio del indicador en la barra de un cliente de solo contenido');   // al día a propósito (D-372)
        const P = await M.web.paquete(M._in.S);
        ok(!P.error, 'el paquete: ' + json(P.error));
        const C = P.cliente || {};
        igual([C.servicio, C.metricas, C.pago, C.pago_cent, C.cubre_de, C.cubre_hasta, C.cuota_cent], ['contenido', 'https://metricas.ejemplo.test/wd1', 'semestral', 270000, '2026-05', '2026-10', null], 'el cliente');
        ok(!json(P).includes('2027-04-01') && !/renegoc/i.test(json(P)), 'la fecha de renegociar va a la web');
        igual((P.pagos || []).map(p => [p.periodo, p.hasta]), [['2026-05', '2026-10']], 'la factura sin su tramo');
        igual((P.sesiones || []).map(x => [x.nombre, x.clase]).sort(), [['Reunión de octubre', 'reunion'], ['Rodaje', 'sesion']], 'las sesiones');
        igual((P.entregas || []).map(x => [x.que, x.cuanto, x.enlace, x.entregada, x.fecha]).sort(), [['Fotos de octubre', '30 fotos', 'https://ejemplo.test/wd1', '2026-11-04', '2026-11-05'], ['Vídeo', null, null, null, '2026-10-28']], 'las entregas');
        const r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
        igual((sv.db.entregas || []).map(x => x.id).sort(), [e1.id, e2.id].sort(), 'las entregas en la web');
        ok(sv.db.clientes[0] && sv.db.clientes[0].servicio === 'contenido' && sv.db.clientes[0].metricas === 'https://metricas.ejemplo.test/wd1', 'el cliente en la web');
        await M._in.ent.borrar(e2.id);
        const r2 = await M.web.enviar(); ok(r2.ok, 'no se envió otra vez: ' + json(r2));
        igual((sv.db.entregas || []).map(x => x.id), [e1.id], 'la borrada sigue en la web');
        await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
        await M._in.ent.nueva({ cliente: CLIENTE, fecha: '2026-10-29', que: 'Fotos para ' + NOMBRE2 });
        const r3 = await M.web.enviar(); ok(r3.error && (r3.problemas || []).some(x => /entrega/.test(x)), 'una entrega que nombra a otro cliente se envía: ' + json(r3));
      });
    } finally { relojVuelve(); }
  });
BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
