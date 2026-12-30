'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---------- cierre de la auditoría, lote 6 (mesa 3.89): rendimiento y memoria ----------
  // =====================================================================================================
  // Diseño en capas (D-193): EDITAR abre un diseño en capas «Foto» y «Diseño», que el motor dibuja como «Aplicar»
  // =====================================================================================================
  const dzEl = (i = ed().i) => compDe(i).els.find(e => e.t === 'diseno');
  const dzFoto = (i = ed().i) => compDe(i).els.find(e => e.t === 'foto' && e.dz);
  // lo que el motor dibujó para la capa «Diseño» de la diapositiva i, ya al día (con su foto, o sin ella)
  async function dzListo(i = ed().i, sf = false) {
    return hasta(() => { const E = ed(), d = dzEl(i), c = d && E.dzc.get(d.id); if (!c) { M.libre._dzVer(i, true); return null; } M.libre._dzVer(i, true); return c.want && (sf ? c.sfKey === c.want && c.sf : c.fullKey === c.want && c.full) ? c : null; }, 15000, 'el diseño dibujado');
  }
  const aJpeg = cv => W.DisenoMotor.aBlob(cv, 0.92);
  const hBlob = async b => { const h = await W.crypto.subtle.digest('SHA-256', await b.arrayBuffer()); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); };
  // escribir en un campo del panel de «Diseño» como el teclado: su valor y su evento input
  async function escribirDz(campo, texto) {
    const t = await hasta(() => q(`.lb-panel textarea[data-f="${campo}"]`), 3000, 'el campo ' + campo);
    t.focus(); t.value = texto; t.dispatchEvent(new W.Event('input', { bubbles: true })); await espera(20); return t;
  }
  const aplicarEd = async () => { const s0 = ed().slotId; accion('aplicar'); await hasta(() => !ed() && !M.diseno.aplicando() && !M.libre.aplicando(), 30000, 'aplicar desde el editor'); return slot(s0); };

  prueba('DC1', 'EDITAR abre un carrusel diseñado en capas «Foto» y «Diseño» sin aplicarlo antes; lo que dibuja el editor es la imagen de su casilla, byte a byte; sin la línea «Publicación diseñada» (D-193)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('dc1a.jpg', 1080, 1350, '#2f5d7c'), await foto('dc1b.jpg', 1080, 1350, '#c9b38a')], [{ tipo: 'portada', titulo: 'Portada DC1' }, { tipo: 'ficha', titulo: 'Ficha DC1', texto: 'Un texto de la ficha' }]);
      const out0 = salida('r1').slice(), sig0 = slot('r1').design.sig, h0 = M._test.hist().undo;
      M._in.openDetail('r1', 0);
      await pulsar('.detail [data-act="editar"]');
      await abierto();
      igual(salida('r1'), out0, 'abrir aplicó el diseño otra vez');
      igual(slot('r1').design.sig, sig0, 'abrir cambió la firma del diseño');
      igual(ed().sl.length, 2, 'las diapositivas del diseño');
      for (const i of [0, 1]) {
        const els = compDe(i).els;
        igual([els[0].t, !!els[0].dz, els.filter(e => e.t === 'diseno').length], ['foto', true, 1], `diapositiva ${i + 1}: «Foto» abajo y un «Diseño»`);
        igual(dzEl(i).titulo, i ? 'Ficha DC1' : 'Portada DC1', `diapositiva ${i + 1}: el título en su capa`);
      }
      ok(!/Publicación diseñada/.test(ed().el.querySelector('.lb-head').textContent), 'sigue la línea «Publicación diseñada» (D-140)');
      ok(!toastCon(/entran como imagen|queda fijado como imagen/), 'sigue el aviso de antes');
      for (const i of [0, 1]) {
        if (ed().i !== i) { accion('sl', { i: String(i) }); await espera(30); }
        const c = await dzListo(i);
        igual(await hBlob(await aJpeg(c.full)), await huella(out0[i]), `diapositiva ${i + 1}: el editor no dibuja lo mismo que su casilla`);
      }
      // en «Capas»: «Diseño» con su tipo y lo que decidió Auto
      accion('sl', { i: '0' }); await espera(30);
      elegir(dzEl(0)); M.libre.bandeja(); accion('cap', { id: dzEl(0).id }); await espera(40);
      const fila = await hasta(() => q(`.lb-panel .lb-cap[data-id="${dzEl(0).id}"] .lb-capn`), 3000, 'la fila de «Diseño»');
      igual(fila.textContent.trim(), 'Diseño Portada', 'la fila de «Diseño», sin «auto» (D-197)');
      ok(fila.querySelector('i'), 'su tipo no va en cursiva');
      await cerrarEd();
      igual(M._test.hist().undo, h0, 'abrir y cerrar sin cambios dejó un paso de ⌘Z');
      igual(salida('r1'), out0, 'cerrar cambió sus imágenes');
    });
  });

  // un diseño al día con el kit de prueba: portada y ficha (fotos de colores distintos, para que el motor decida distinto)
  const dosDC = async (n, id = 'r1') => disenada(id, [await foto(`dc${n}a.jpg`, 1080, 1350, '#2f5d7c'), await foto(`dc${n}b.jpg`, 1080, 1350, '#c9b38a')], [{ tipo: 'portada', titulo: `Portada DC${n}` }, { tipo: 'ficha', titulo: `Ficha DC${n}`, texto: 'Un texto de la ficha' }]);
  const cajaVentana = (b, pos = [0.5, 0.5]) => { const k = 1440 / ed().dzSz.W; return aVentana((b.x + b.w * pos[0]) * k, (b.y + b.h * pos[1]) * k); };
  const pasosEd = () => ed().hist.undo.length;
  const elegirDz = async (i = ed().i) => { elegir(dzEl(i)); M.libre.bandeja(); accion('cap', { id: dzEl(i).id }); await espera(40); };
  const pulsarDz = async (sel) => { const b = await hasta(() => q('.lb-panel ' + sel), 3000, sel); b.click(); await espera(30); return b; };
  // una acción del diseño desde el menú «⋯» (D-196): «dz-reset», «dz-soltar» o «dz-volver»
  async function menuDz(lb) { if (!ed().menuOn) accion('mas'); const b = await hasta(() => q(`.lb-menu [data-lb="${lb}"]:not(:disabled)`), 3000, '«⋯» → ' + lb); b.click(); await espera(30); return b; }

  prueba('DC2', 'Doble clic sobre el titular y se escribe en su campo; el motor lo vuelve a partir y a colocar; «Aplicar a la casilla» conserva el diseño, solo redibuja lo que cambió y no devuelve sus fotos a la bandeja; al reabrir se ve lo retocado; todo es un paso de ⌘Z (D-193)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC(2);
      const out0 = salida('r1').slice(), srcs0 = slot('r1').design.slides.map(x => x.src), h0 = M._test.hist().undo;
      await abrirEditor('r1', 0);
      const c0 = await dzListo(0), h1 = c0.res.bloque.h, it = c0.res.items[0];
      const [x, y] = cajaVentana(it);
      puntero('pointerdown', ed().cv, x, y); puntero('pointerup', ed().cv, x, y); raton('dblclick', ed().cv, x, y);
      const ta = await hasta(() => D.activeElement && D.activeElement.matches && D.activeElement.matches('.lb-panel textarea[data-f="titulo"]') && D.activeElement, 3000, 'el foco en el título tras el doble clic');
      igual(ta.value, 'Portada DC2', 'el campo del título');
      const nuevo = 'Un titular nuevo bastante más largo que el de antes';
      ta.value = nuevo; ta.dispatchEvent(new W.Event('input', { bubbles: true }));
      igual(dzEl(0).titulo, nuevo, 'el título no llegó a su capa');
      const c1 = await dzListo(0);
      ok(c1.res.lineas[0].length > 1, 'el motor no lo partió en líneas: ' + json(c1.res.lineas));
      ok(Math.abs(c1.res.bloque.h - h1) > 1, 'el bloque no se recolocó');
      cerca(dzEl(0).y * ed().dzSz.H, c1.res.bloque.y, 1, 'la caja de «Diseño» no es el bloque que dibujó el motor');
      await aplicarEd();
      const s = slot('r1');
      ok(s.design, 'aplicar borró el diseño');
      igual(s.design.slides[0].titulo, nuevo, 'el título no llegó al diseño');
      igual(s.design.slides.map(x => x.src), srcs0, 'las fotos del diseño cambiaron');
      igual(estadoDz('r1'), 'ok', 'el diseño no quedó al día');
      igual(s.photos, salida('r1'), 'la casilla no lleva sus imágenes');
      ok(s.photos[0] !== out0[0], 'la portada no se redibujó');
      igual(s.photos[1], out0[1], 'la ficha, sin tocar, se redibujó');
      ok(s.photos.every(f => M.files[f] && M.files[f].design), 'sus imágenes no llevan la marca de diseño');
      igual(M.board().tray.filter(f => srcs0.includes(f)), [], 'sus fotos volvieron a la bandeja');
      igual(M._test.hist().undo, h0 + 1, 'la sesión y su «Aplicar» no son un paso de ⌘Z');
      await abrirEditor('r1', 0);
      igual(dzEl(0).titulo, nuevo, 'al reabrir, el título');
      const c2 = await dzListo(0);
      igual(await hBlob(await aJpeg(c2.full)), await huella(s.photos[0]), 'al reabrir, el editor no dibuja la imagen aplicada');
      await cerrarEd();
      M._test.undo();
      igual(slot('r1').design.slides[0].titulo, 'Portada DC2', '⌘Z no devolvió el título');
      igual(slot('r1').photos, out0, '⌘Z no devolvió sus imágenes');
      igual(estadoDz('r1'), 'ok', 'tras ⌘Z el diseño no está al día');
    });
  });

  prueba('DC3', 'Arrastrar el bloque cambia ov.dx / ov.dy; un tirador de esquina, ov.escala; el panel cambia posición, color, velo y tamaño (un paso de ⌘Z cada uno, su dato a la derecha) y lo que no se toca sigue en Auto; «Restablecer ajustes» lo devuelve al kit, encuadre incluido (D-193)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC(3);
      await abrirEditor('r1', 1);
      const c0 = await dzListo(1), b = c0.res.bloque, k = ed().k * 1440 / ed().dzSz.W;
      ed().iman = false;
      const [x0, y0] = cajaVentana(b);
      puntero('pointerdown', ed().cv, x0, y0); puntero('pointermove', ed().cv, x0, y0 - 20 * k); puntero('pointermove', ed().cv, x0 + 30 * k, y0 - 120 * k); puntero('pointerup', ed().cv, x0 + 30 * k, y0 - 120 * k);
      const ov = dzEl(1).ov;
      cerca(ov.dy, -120, 3, 'ov.dy tras arrastrar'); cerca(ov.dx, 30, 3, 'ov.dx tras arrastrar'); igual(ov.h, ed().dzSz.H, 'ov.h');
      ok(!('lugar' in ov) && !('color' in ov) && !('velo' in ov), 'mover el bloque fijó lo que no se tocó: ' + json(ov));
      const c1 = await dzListo(1); cerca(c1.res.bloque.y, b.y - 120, 3, 'el motor no lo dibujó donde se soltó');
      // un tirador de esquina: el tamaño del texto
      const d = dzEl(1), H = ed().sz.H, [hx, hy] = aVentana((d.x + d.w) * 1440, (d.y + d.h) * H), dw = d.w * 1440 * ed().k * 0.25;
      ed().sel = d.id; ed().mas = [];
      puntero('pointerdown', ed().cv, hx, hy); puntero('pointermove', ed().cv, hx + dw / 2, hy + dw / 4); puntero('pointermove', ed().cv, hx + dw, hy + dw * d.h * H / (d.w * 1440)); puntero('pointerup', ed().cv, hx + dw, hy);
      ok(dzEl(1).ov.escala > 1.1 && dzEl(1).ov.escala <= 1.6, 'el tirador no cambió ov.escala: ' + json(dzEl(1).ov));
      // el panel
      elegir(dzEl(1)); M.libre.bandeja(); accion('cap', { id: dzEl(1).id }); await espera(40);
      let n = pasosEd();
      await pulsarDz('[data-dz="lugar"][data-v="arriba"]');
      igual([dzEl(1).ov.lugar, 'dx' in dzEl(1).ov, 'dy' in dzEl(1).ov], ['arriba', false, false], 'Posición «Arriba»');
      igual(pasosEd(), n + 1, 'Posición: un paso de ⌘Z');
      ok(!q('.lb-panel [data-pl^="dz-"] .lb-acc-s'), 'Posición lleva dato en su título (D-197)');
      const sw = q('.lb-panel [data-dz="color"][data-v]:not([data-v=""])'); sw.click(); await espera(30);
      igual(dzEl(1).ov.color, sw.dataset.v, 'Color del texto');
      const rg = q('.lb-panel .dz-velor'); rg.value = '0.5'; rg.dispatchEvent(new W.Event('input', { bubbles: true })); await espera(20);
      igual(dzEl(1).ov.velo, 0.5, 'Velo');
      n = pasosEd(); await pulsarDz('[data-dz="esc"][data-v="-1"]');
      igual(pasosEd(), n + 1, 'A−: un paso de ⌘Z');
      const c2 = await dzListo(1); igual(c2.res.decision.lugar, 'arriba', 'el motor no lo puso arriba');
      // Restablecer ajustes: ov y el encuadre de su foto
      Object.assign(dzFoto(1), { cx: 0.4, cy: 0.6, z: 1.4 }); M.libre.bandeja();
      ed().sel = dzEl(1).id; accion('cap', { id: dzEl(1).id }); await espera(40);
      await menuDz('dz-reset');
      igual(dzEl(1).ov, {}, '«Restablecer ajustes» no vació los ajustes');
      igual([dzFoto(1).cx, dzFoto(1).cy, dzFoto(1).z], [0.5, 0.5, 1], '«Restablecer ajustes» no centró la foto');
      // ⌘Z del editor deshace el último
      tecla('z', { meta: true }); await espera(30);
      igual(dzEl(1).ov.lugar, 'arriba', '⌘Z del editor no deshizo «Restablecer ajustes»');
      // el imán: el centro del bloque se pega al centro de la diapositiva y lo dice con su guía (D-023)
      await menuDz('dz-reset');
      const c3 = await dzListo(1), b3 = c3.res.bloque, k3 = ed().k * 1440 / ed().dzSz.W, cx = b3.x + b3.w / 2, objetivo = ed().dzSz.W / 2 + 4;
      ed().iman = true;
      const [m0, n0] = cajaVentana(b3);
      puntero('pointerdown', ed().cv, m0, n0); puntero('pointermove', ed().cv, m0 + 2, n0); puntero('pointermove', ed().cv, m0 + (objetivo - cx) * k3, n0);
      ok(ed().guides.some(g => g.x != null && Math.abs(g.x - 720) < 0.5), 'el imán no enseñó la guía del centro: ' + json(ed().guides));
      puntero('pointerup', ed().cv, m0 + (objetivo - cx) * k3, n0);
      const c4 = await dzListo(1); cerca(c4.res.bloque.x + c4.res.bloque.w / 2, ed().dzSz.W / 2, 1.5, 'el bloque no se pegó al centro');
      await cerrarEd();
    });
  });

  prueba('DC4', 'Una capa libre entre la foto y el diseño: el motor dibuja sin la foto encima de ella; la foto no sube; al aplicar va a libres.abajo (y una encima a libres.arriba), solo se redibuja esa diapositiva y al reabrir siguen en su sitio (D-193)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC(4);
      const out0 = salida('r1').slice();
      await abrirEditor('r1', 0);
      await dzListo(0);
      accion('add-forma', { v: 'rect' });
      const r = compDe(0).els[compDe(0).els.length - 1]; igual(r.t, 'forma', 'no se añadió la forma');
      accion('cap', { id: r.id }); accion('bwd');   // «Atrás», since D-215 in the row's menu (before, its ▼)
      igual(compDe(0).els.map(e => e.t), ['foto', 'forma', 'diseno'], 'la forma no bajó bajo el diseño');
      accion('cap', { id: r.id }); accion('bwd');
      igual(compDe(0).els.map(e => e.t), ['foto', 'forma', 'diseno'], 'la forma bajó bajo la foto');
      accion('cap', { id: dzFoto(0).id }); accion('fwd');
      ok(compDe(0).els[0].dz, 'la foto del diseño subió');
      const c = await dzListo(0, true); ok(c.sf && c.sfKey === c.want, 'el motor no dibujó sin la foto');
      accion('add-txt');
      igual(compDe(0).els.map(e => e.t), ['foto', 'forma', 'diseno', 'texto'], 'el texto no quedó encima');
      await aplicarEd();
      const sl = slot('r1').design.slides[0];
      igual([(sl.libres.abajo || []).map(e => e.t), (sl.libres.arriba || []).map(e => e.t)], [['forma'], ['texto']], 'las capas libres guardadas');
      igual(slot('r1').design.slides[1].libres, undefined, 'la ficha se llevó capas libres');
      igual(slot('r1').photos[1], out0[1], 'la ficha se redibujó');
      ok(slot('r1').photos[0] !== out0[0], 'la portada no se redibujó');
      igual(estadoDz('r1'), 'ok', 'el diseño no quedó al día');
      const st = await M.diseno.estado('r1'); igual(st.slides[0].capasLibres, 2, 'estado() no las cuenta');
      ok(!('capasLibres' in st.slides[1]), 'estado() cuenta capas en la ficha');
      await abrirEditor('r1', 0);
      igual(compDe(0).els.map(e => e.t), ['foto', 'forma', 'diseno', 'texto'], 'al reabrir, las capas');
      await cerrarEd();
    });
  });

  prueba('DC5', 'Una collab enlazada: lo retocado en el editor (título y capas libres) llega a la copia del otro cliente con las mismas imágenes (D-193, D-008)', async () => {
    await limpiar();
    const col = { id: 'colab-dc5', name: 'COLLAB Carrusel DC5', type: 'Carrusel', date: `${MES}-10T12:00:00.000+01:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col], past: [], force: true });
    igual(M._test.shared('colab-dc5').length, 1, 'la collab no quedó enlazada');
    await conKitPrueba(async () => {
      await dosDC(5, 'colab-dc5');
      await abrirEditor('colab-dc5', 0); await dzListo(0); await elegirDz(0);
      await escribirDz('titulo', 'Collab retocada');
      accion('add-pil');
      await aplicarEd();
    });
    await M.flush();
    const s = slot('colab-dc5');
    igual([s.design.slides[0].titulo, (s.design.slides[0].libres.arriba || []).length], ['Collab retocada', 1], 'el diseño retocado');
    const otra = await hasta(async () => { const b = await M._in.idbGet('boards', `${CLIENTE2}-${MES}`), x = b && b.slots.find(y => y.id === 'colab-dc5'); return x && x.design && x.design.sig === s.design.sig && x; }, 6000, 'que el diseño llegue a la copia del otro cliente');
    igual([otra.photos, otra.design.slides[0].titulo, json(otra.design.slides[0].libres)], [s.photos, 'Collab retocada', json(s.design.slides[0].libres)], 'la copia del otro cliente no es igual');
  });

  prueba('DC6', '«Soltar del kit» pasa la diapositiva a capas normales (textos, velo, numeración automática) con un aviso una vez; «Volver al diseño» la deja como la pone el kit; ⌘Z lo deshace; al aplicar se guarda soltada y M.diseno lo sabe (D-193)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC(6);
      await abrirEditor('r1', 1);
      await dzListo(1);
      const datos0 = json({ t: dzEl(1).titulo, ov: dzEl(1).ov });
      elegir(dzEl(1)); M.libre.bandeja(); accion('cap', { id: dzEl(1).id }); await espera(40);
      const n = pasosEd();
      await menuDz('dz-soltar');
      await hasta(() => compDe(1).dzs, 4000, 'soltarla del kit');
      igual(pasosEd(), n + 1, 'soltar no es un paso de ⌘Z');
      const els = compDe(1).els;
      ok(!els.some(e => e.t === 'diseno') && !els.some(e => e.dz), 'quedan capas del kit');
      igual(els[0].t, 'foto', 'la foto abajo');
      const txt = els.filter(e => e.t === 'texto').map(e => e.txt.replace(/\s+/g, ' '));
      ok(txt.some(t => /FICHA DC6|Ficha DC6/.test(t)), 'el titular no pasó a texto: ' + json(txt));
      ok(txt.some(t => /texto de la ficha/i.test(t)), 'el cuerpo no pasó a texto: ' + json(txt));
      ok(els.some(e => e.t === 'texto' && e.num && e.num.f === 'c'), 'el número no es la numeración automática');
      ok(els.filter(e => e.t === 'texto').every(e => e.font && e.font.file), 'un texto sin la letra del kit');
      ok(toastCon(/^Soltada del kit: ya no se recoloca sola\./), 'sin el aviso');
      // «Volver al diseño»
      await menuDz('dz-volver');
      ok(dzEl(1) && dzFoto(1) && !compDe(1).dzs, '«Volver al diseño» no la devolvió al kit');
      igual(json({ t: dzEl(1).titulo, ov: dzEl(1).ov }), datos0, 'volvió con otros datos');
      tecla('z', { meta: true }); await espera(30);
      ok(compDe(1).dzs, '⌘Z no deshizo «Volver al diseño»');
      tecla('z', { meta: true }); await espera(30);
      ok(dzEl(1) && !compDe(1).dzs, '⌘Z no deshizo «Soltar del kit»');
      tecla('z', { meta: true, shift: true }); await espera(30);
      ok(compDe(1).dzs, '⇧⌘Z no la volvió a soltar');
      // un cambio después de soltarla y aplicar
      compDe(1).els.find(e => e.t === 'texto' && !e.num).txt = 'Escrito a mano';
      await aplicarEd();
      const sl = slot('r1').design.slides[1];
      ok(sl.suelta && sl.suelta.comp && sl.suelta.comp.els.some(e => e.txt === 'Escrito a mano'), 'no se guardó soltada');
      igual(sl.titulo, 'Ficha DC6', 'soltarla cambió sus datos del kit');
      igual(estadoDz('r1'), 'ok', 'el diseño no quedó al día');
      const st = await M.diseno.estado('r1'); ok(st.slides[1].suelta && !st.slides[0].suelta, 'estado() no dice cuál está soltada');
      // al reabrir, soltada; «Volver al diseño» descarta lo hecho después
      await abrirEditor('r1', 1);
      ok(compDe(1).dzs, 'al reabrir no está soltada');
      accion('mas'); ok(q('.lb-menu > [data-lb="dz-volver"]'), 'sin «Volver al diseño» en «⋯»'); accion('mas');
      await menuDz('dz-volver');
      ok(!compDe(1).els.some(e => e.txt === 'Escrito a mano') && dzEl(1).titulo === 'Ficha DC6', 'no descartó lo hecho después de soltarla');
      await aplicarEd();
      igual(slot('r1').design.slides[1].suelta, undefined, 'sigue soltada tras volver');
    });
  });

  prueba('DC7', 'La final usa la foto fija del cliente y no se cambia aquí; la portada de un reel se abre en capas; una diapositiva sin foto abre con su «Foto» vacía, se aplica sobre el fondo del kit y la publicación queda marcada (D-035); al ponerle la foto ya no (D-193)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Reel')]);
    await conKitPrueba(async () => {
      const [fin] = await M.addFiles([await foto('dc7fin.jpg', 1080, 1350, '#6b4a33')]);
      const fx = await M.diseno.fijarFinal(CLIENTE, fin); ok(fx && fx.ok, 'fijarFinal() falló: ' + json(fx));
      await disenada('r1', [await foto('dc7a.jpg', 1080, 1350, '#2f5d7c')], [{ tipo: 'portada', titulo: 'Portada DC7' }, { tipo: 'ficha', titulo: 'Sin foto DC7' }, { tipo: 'final', titulo: 'Final DC7' }], false);
      await abrirEditor('r1', 2);
      const ff = dzFoto(2); ok(ff && ff.fin && ff.src, 'la final no lleva la foto del cliente');
      elegir(ff); M.libre.bandeja(); accion('cap', { id: ff.id }); await espera(40);
      ok(!q('.lb-panel [data-lb="rep"]'), 'la foto de la final se puede reemplazar');
      ok(q('.lb-panel [data-lb="crop"]'), 'la foto de la final no se puede encuadrar');
      ok(toastCon(/^Falta la foto de la diapositiva 2: suéltala en ella o elígela en la bandeja\./), 'sin el aviso de la foto que falta');
      igual(dzFoto(1).src, null, 'la diapositiva sin foto no abre con la «Foto» vacía');
      await dzListo(1);
      await aplicarEd();
      igual(estadoDz('r1'), 'ok', 'no se aplicó con el hueco vacío');
      igual(slot('r1').photos.length, 3, 'sus imágenes');
      igual((M.plan().find(x => x.slotId === 'r1') || {})['hueco vacío'], [2], 'plan() no marca el hueco vacío');
      // al ponerle la foto ya no
      const [nueva] = await M.addFiles([await foto('dc7b.jpg', 1080, 1350, '#c9b38a')]);
      await abrirEditor('r1', 1);
      ed().pick = { modo: 'fill', id: dzFoto(1).id }; M.libre.bandeja(); accion('pickf', { f: nueva }); await hasta(() => dzFoto(1).src === nueva, 3000, 'la foto en su capa');
      await aplicarEd();
      igual(slot('r1').design.slides[1].src, nueva, 'la foto no llegó al diseño');
      ok(!M.board().tray.includes(nueva), 'la foto sigue en la bandeja');
      ok(!(M.plan().find(x => x.slotId === 'r1') || {})['hueco vacío'], 'sigue marcado');
      // la portada de un reel
      await disenada('r2', [await foto('dc7r.jpg', 1080, 1920, '#1b2433')], [{ titulo: 'Reel DC7' }]);
      await abrirEditor('r2', 0);
      igual(compDe(0).els.map(e => e.t), ['foto', 'diseno'], 'el reel no abre en capas');
      igual(dzEl(0).tipo, 'reel', 'su tipo');
      const c = await dzListo(0);
      igual(await hBlob(await aJpeg(c.full)), await huella(salida('r2')[0]), 'el reel no se dibuja como su casilla');
      await cerrarEd();
    });
  });

  prueba('DC8', 'Claude vuelve a cargar textos sobre un diseño retocado: entran los textos nuevos y se conservan los ajustes y las capas libres de cada diapositiva que sigue; una soltada sigue soltada (D-193)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC(8);
      await abrirEditor('r1', 0); await dzListo(0);
      elegir(dzEl(0)); M.libre.bandeja(); accion('cap', { id: dzEl(0).id }); await espera(40);
      await pulsarDz('[data-dz="lugar"][data-v="arriba"]');
      accion('add-forma', { v: 'rect' });
      accion('sl', { i: '1' }); await espera(30); await dzListo(1);
      elegir(dzEl(1)); M.libre.bandeja(); accion('cap', { id: dzEl(1).id }); await espera(40);
      await menuDz('dz-soltar'); await hasta(() => compDe(1).dzs, 4000, 'soltarla');
      await aplicarEd();
      await poner('r1', [await foto('dc8c.jpg', 1080, 1350, '#5a8c3d')]);   // la foto de la tercera
      const c = await M.diseno.cargar('r1', { slides: [{ tipo: 'portada', titulo: 'Portada nueva DC8' }, { tipo: 'ficha', titulo: 'Ficha nueva DC8' }, { tipo: 'ficha', titulo: 'Una tercera DC8' }] });
      ok(c && !c.error, 'cargar() falló: ' + json(c));
      const d = slot('r1').design;
      igual(d.slides.map(x => x.titulo), ['Portada nueva DC8', 'Ficha nueva DC8', 'Una tercera DC8'], 'los textos nuevos');
      igual(d.slides[0].ov.lugar, 'arriba', 'la portada perdió su ajuste');
      igual((d.slides[0].libres.arriba || []).map(e => e.t), ['forma'], 'la portada perdió su capa libre');
      ok(d.slides[1].suelta, 'la ficha soltada dejó de estarlo');
      ok(!d.slides[2].suelta && !d.slides[2].libres, 'la nueva heredó algo');
      igual(c.slides.map(x => !!x.suelta), [false, true, false], 'estado() tras cargar');
      const ap = await M.diseno.aplicar('r1'); ok(ap && ap.ok, 'aplicar() falló: ' + json(ap));
      igual(estadoDz('r1'), 'ok', 'Claude no pudo aplicar el diseño retocado');
    });
  });

  prueba('DC9', 'Exportar e importar (v15) devuelve igual un diseño con capas libres y una diapositiva soltada, con sus fotos y logos; su imagen sigue al día (D-193, D-060)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC(9);
      const [extra] = await M.addFiles([await foto('dc9x.jpg', 600, 600, '#aa3355')]);
      await abrirEditor('r1', 0); await dzListo(0);
      ed().pick = { modo: 'add' }; accion('pickf', { f: extra }); await hasta(() => compDe(0).els.some(e => e.t === 'foto' && e.src === extra), 3000, 'la foto libre');
      accion('sl', { i: '1' }); await espera(30); await dzListo(1);
      elegir(dzEl(1)); M.libre.bandeja(); accion('cap', { id: dzEl(1).id }); await espera(40);
      await menuDz('dz-soltar'); await hasta(() => compDe(1).dzs, 4000, 'soltarla');
      await aplicarEd();
      await M.flush();
      ok(!M.board().tray.includes(extra), 'la foto libre sigue en la bandeja');
      const antes = json({ photos: slot('r1').photos, design: slot('r1').design });
      const blob = await M.exportAll({ returnBlob: true });
      igual(JSON.parse(await blob.text()).v, V_ARCHIVO, 'la versión del archivo');
      await sinMes(`${CLIENTE}-${MES}`);
      ok(!M.files[extra], 'la foto libre no se borró con el mes');
      const r = await M.importData(blob, { confirm: false }); ok(r && !r.error, 'importar falló: ' + json(r));
      await M.open(`${CLIENTE}-${MES}`);
      igual(json({ photos: slot('r1').photos, design: slot('r1').design }), antes, 'el diseño importado no es igual');
      ok(M.files[extra], 'la foto de la capa libre no llegó');
      igual(estadoDz('r1'), 'ok', 'el diseño importado no está al día');
    });
  });

  prueba('DC10', 'Los avisos del motor salen en el panel de «Diseño» (un titular que no cabe), y ver(), estado() y «Revisar» siguen respondiendo con un diseño retocado y una diapositiva soltada (D-193)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC(10);
      await abrirEditor('r1', 1); await dzListo(1); await elegirDz(1);
      await escribirDz('titulo', 'Supercalifragilisticoespialidosomente extraordinariamente largo');
      const c = await dzListo(1);
      ok(c.res.avisos.length, 'el motor no avisó: ' + json(c.res.avisos));
      await hasta(() => { const t = q('.lb-panel #lb-acch-el'); return t && (t.getAttribute('title') || '').includes(c.res.avisos[0]); }, 3000, 'el aviso en el title de «Texto» (D-197)');
      ok(!q('.lb-panel .dz-av, .lb-panel .lb-dzav'), 'sigue la línea de avisos encima del panel (D-197)');
      accion('add-forma', { v: 'rect' });
      accion('sl', { i: '0' }); await espera(30); await dzListo(0); await elegirDz(0);
      await menuDz('dz-soltar'); await hasta(() => compDe(0).dzs, 4000, 'soltarla');
      await aplicarEd();
      for (const n of [1, 2]) { const v = await M.diseno.ver('r1', n); ok(v && !v.error && v.kb > 5 && M.out.diseno, `ver(${n}) con capas: ` + json(v)); }
      const st = await M.diseno.estado('r1'); ok(st && !st.error && st.slides[0].suelta && st.slides[1].capasLibres === 1, 'estado(): ' + json(st));
      const rv = await M.revisar(); ok(rv && !rv.error, '«Revisar» falló: ' + json(rv));
      // el nombre del carrusel, en «Marca, número y pie»: para todo el carrusel
      await abrirEditor('r1', 1); await dzListo(1); await elegirDz(1);
      const sr = await hasta(() => q('.lb-panel .dz-serin'), 3000, 'el campo del nombre del carrusel');
      sr.value = 'Nombre nuevo DC10'; sr.dispatchEvent(new W.Event('input', { bubbles: true })); await espera(20);
      igual(ed().dzp.serie, 'Nombre nuevo DC10', 'el nombre no llegó al carrusel');
      const c2 = await dzListo(1); ok(c2.fullKey.includes('Nombre nuevo DC10'), 'la ficha no se redibujó con el nombre');
      await aplicarEd();
      igual(slot('r1').design.serie, 'Nombre nuevo DC10', 'el nombre no llegó al diseño');
      igual(estadoDz('r1'), 'ok', 'tras el nombre, el diseño no está al día');
      const pl = M.plan().find(x => x.slotId === 'r1'); ok(pl && pl.files.length === 2 && pl.files.every(f => /^diseño /.test(f.formato)) && !pl['diseño'] && !pl['hueco vacío'], 'plan() no da sus imágenes de diseño: ' + json(pl));
    });
  });

  prueba('DC11', 'Con el editor cerrado, cambiar el formato o el tipo recoloca el diseño como siempre y las capas libres conservan su sitio relativo; una diapositiva con capas no se reencuadra en vivo en la ventana (D-193, D-108)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC(11);
      await abrirEditor('r1', 0); await dzListo(0);
      accion('add-pil');
      const p0 = JSON.parse(json(compDe(0).els[compDe(0).els.length - 1]));
      await aplicarEd();
      const lib = () => slot('r1').design.slides[0].libres.arriba[0];
      igual([lib().x, lib().y, lib().w], [p0.x, p0.y, p0.w], 'la píldora no se guardó en su sitio');
      M._in.openDetail('r1', 0);
      await hasta(() => q('.detail .stage'), 3000, 'la ventana');
      ok(!(await M.diseno.vista(D.createElement('canvas'), 'r1', 0)), 'la portada con capas se prepara para reencuadrarla en vivo');
      await pulsar('.detail [data-act="fmt"][data-fmt="v34"]');
      await hasta(() => slot('r1').design.fmt === 'v34' && estadoDz('r1') === 'ok' && !M.diseno.aplicando() && M.files[salida('r1')[0]], 20000, 'el diseño redibujado en 3:4');
      const f0 = M.files[salida('r1')[0]]; cerca(f0.w / f0.h, 3 / 4, 0.01, 'la imagen no salió en 3:4');
      igual([lib().x, lib().y, lib().w], [p0.x, p0.y, p0.w], 'la píldora cambió de sitio relativo');
      M._in.closeDetail();
      M._test.setType('r1', 'Reel');
      igual((slot('r1').design.slides[0].libres.arriba || []).map(e => e.t), ['texto'], 'la portada del reel perdió su capa libre');
      await abrirEditor('r1', 0);
      igual(compDe(0).els.map(e => e.t), ['foto', 'diseno', 'texto'], 'el reel no abre con su capa libre');
      await aplicarEd();
      igual(estadoDz('r1'), 'ok', 'el reel no se aplicó');
    });
  });

  prueba('DC12', 'Revisión de la 4.19: una foto del post usada solo como capa libre no vuelve a la bandeja al aplicar; «Volver al diseño» devuelve las capas libres de antes de soltarla; una diapositiva soltada sin foto propia no deja el diseño «incompleto» al cambiar la portada (D-193)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2)]);
    await conKitPrueba(async () => {
      // un diseño pendiente con una foto del post que ninguna diapositiva usa
      await disenada('r1', [await foto('dc12a.jpg', 1080, 1350, '#2f5d7c'), await foto('dc12b.jpg', 1080, 1350, '#c9b38a')], [{ tipo: 'portada', titulo: 'Portada DC12' }, { tipo: 'ficha', titulo: 'Ficha DC12' }], false);
      const [extra] = await poner('r1', [await foto('dc12x.jpg', 700, 700, '#aa3355')]);
      ok(slot('r1').photos.includes(extra), 'la foto extra no está en la publicación');
      await abrirEditor('r1', 0); await dzListo(0);
      ed().pick = { modo: 'add' }; accion('pickf', { f: extra }); await hasta(() => compDe(0).els.some(e => e.src === extra && !e.dz), 3000, 'la foto como capa libre');
      accion('cap', { id: compDe(0).els.find(e => e.src === extra).id }); accion('bwd');   // al día a propósito (D-407): una foto nueva entra encima del diseño; «Atrás» la deja entre la foto y el diseño, como antes
      // una forma, soltar y volver: la forma sigue
      accion('add-forma', { v: 'rect' });
      await elegirDz(0); await menuDz('dz-soltar'); await hasta(() => compDe(0).dzs, 4000, 'soltarla');
      await menuDz('dz-volver');
      igual(compDe(0).els.map(e => e.t), ['foto', 'foto', 'diseno', 'forma'], '«Volver al diseño» perdió las capas libres de antes de soltarla');
      ok(compDe(0).els[1].src === extra, 'la foto libre no volvió');
      // la ficha, soltada y sin foto propia: la foto va dentro de su composición
      accion('sl', { i: '1' }); await espera(30); await dzListo(1);
      dzFoto(1).src = null; M.libre.bandeja();
      await elegirDz(1); await menuDz('dz-soltar'); await hasta(() => compDe(1).dzs, 4000, 'soltar la ficha');
      const [otra] = await M.addFiles([await foto('dc12c.jpg', 1080, 1350, '#5a8c3d')]);
      ed().pick = { modo: 'fill', id: compDe(1).els[0].id }; accion('pickf', { f: otra }); await hasta(() => compDe(1).els[0].src === otra, 3000, 'la foto en la soltada');
      await aplicarEd();
      igual(estadoDz('r1'), 'ok', 'no se aplicó');
      ok(!M.board().tray.includes(extra), 'la foto de la capa libre volvió a la bandeja');
      ok((slot('r1').design.slides[0].libres.abajo || []).some(e => e.src === extra), 'la foto libre no se guardó');
      igual(slot('r1').design.slides[1].src, null, 'la ficha soltada tiene foto de diseño');
      // cambiar la portada redibuja el diseño aunque la soltada no tenga foto propia
      const [nueva] = await poner('r2', [await foto('dc12d.jpg', 1080, 1350, '#6b3d8c')]);
      const out0 = salida('r1')[0];
      M._test.swap('r1', 'r2');
      await hasta(() => M.diseno._portada(slot('r1')) === nueva && estadoDz('r1') === 'ok' && !M.diseno.aplicando() && salida('r1')[0] !== out0, 20000, 'que se redibuje con la portada nueva');
      igual(slot('r1').photos, salida('r1'), 'la casilla no lleva sus imágenes');
    });
  });

  prueba('DC13', 'Un diseño desactualizado por un cambio del kit se abre en capas como está, sin aplicarlo; la casilla no cambia hasta «Aplicar», que lo pone al día (D-193, D-128)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await dosDC(13);
      const out0 = salida('r1').slice();
      try {
        const k = await M.diseno.ajustarKit(CLIENTE, { velo: { contraste_objetivo: 6 } }); ok(k && !k.error, 'ajustarKit() falló: ' + json(k));
        await hasta(() => estadoDz('r1') === 'chg', 4000, 'el diseño desactualizado por el kit');
        await abrirEditor('r1', 0); await dzListo(0);
        igual([estadoDz('r1'), slot('r1').photos], ['chg', out0], 'abrirlo lo aplicó o cambió la casilla');
        ok(ed().el.querySelector('.lb-state.chg'), 'sin «Cambios sin aplicar»');
        await aplicarEd();
        igual(estadoDz('r1'), 'ok', '«Aplicar» no lo puso al día');
        ok(salida('r1').every(f => !out0.includes(f)), 'no se redibujaron todas con el kit nuevo');
      } finally { await M.diseno.ajustarKit(CLIENTE, null); }
    });
  });

  // =====================================================================================================
  // Ajustes del diseño en capas (D-194 a D-198)
  // =====================================================================================================
  // un botón de respuesta elegido: el acento de la Mesa en su fondo
  const colorVar = v => { const x = D.createElement('i'); x.style.color = W.getComputedStyle(D.querySelector('#mesa')).getPropertyValue(v).trim(); D.querySelector('#mesa').append(x); const c = W.getComputedStyle(x).color; x.remove(); return c; };
  const enAcento = b => b.classList.contains('elegido') && W.getComputedStyle(b).backgroundColor === colorVar('--acc');
  // lo mismo con el :hover del botón activo: la regla que lo pinta se aplica con :hover forzado en una copia de su hoja
  const enAcentoHover = b => { const r = [...D.querySelectorAll('style')].map(x => x.textContent).join('').match(/#mesa \.btn2:hover:not\(:disabled\):not\(\.on\)\{[^}]*\}/); if (!r) return true; const st = D.createElement('style'); st.textContent = r[0].replace(':hover', '.vx-hover-prueba'); const tr = b.style.transition; b.style.transition = 'none'; D.head.append(st); const ok2 = W.getComputedStyle(b).backgroundColor === colorVar('--acc'); st.remove(); b.style.transition = tr; return ok2; };   // sin transición: leería el color de partida
  prueba('AC1', 'La pregunta «1 Sustituir / 2 Añadir» va ceñida a su tecla y su palabra; al contestar (clic, 1 o 2) el elegido pasa al terracota, ningún otro clic ni tecla actúa y se cierra en menos de 200 ms; igual en las del editor (D-194)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('ac1a.jpg')]);
    let k = 0;
    const abrirP = async () => { const [n] = await M.addFiles([await foto('ac1-' + (++k) + '.jpg')]); M._test.setSel(n); celda('r1').click(); return hasta(() => { const d = dialogo(); return d && d.dataset.dlg === 'addmode' && d; }, 4000, 'la pregunta'); };
    let d = await abrirP();
    const bs = [...d.querySelectorAll('.amode button')], am = d.querySelector('.amode').getBoundingClientRect();
    for (const b of bs) {
      const r = b.getBoundingClientRect(), kb = b.querySelector('kbd').getBoundingClientRect(), w = b.querySelector('b').getBoundingClientRect();
      ok(r.width < am.width / 2 - 20, 'el botón ocupa media ventana: ' + Math.round(r.width) + ' de ' + Math.round(am.width));
      ok(kb.left - r.left < 12 && r.right - w.right < 20, 'aire de más alrededor de la tecla y la palabra');
    }
    // un clic en «Añadir»: terracota en el momento, también con el ratón encima (su :hover); la otra respuesta, Esc y un clic fuera no hacen nada; se cierra antes de 200 ms
    const t0 = W.performance.now();
    bs[1].click(); bs[1].classList.add('vx-hover-prueba');
    ok(enAcento(bs[1]) || bs[1].classList.contains('elegido'), 'el elegido no pasó al terracota');
    bs[0].dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
    tecla('Escape'); tecla('1');
    D.querySelector('.detail').dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
    ok(dialogo() && dialogo().dataset.dlg === 'addmode' && !bs[0].classList.contains('elegido'), 'otro clic o tecla actuó mientras se elegía');
    await espera(130); ok(enAcento(bs[1]), 'al acabar su transición (--d1), el elegido no está en el terracota');
    ok(enAcentoHover(bs[1]), 'con el ratón encima, el elegido no está en el terracota');
    await hasta(() => !dialogo(), 1000, 'que se cierre');
    const ms = W.performance.now() - t0;
    ok(ms < 230, 'tardó ' + Math.round(ms) + ' ms en cerrarse');
    igual(slot('r1').photos.length, 2, '«Añadir» no añadió');
    // con 2 y con 1
    d = await abrirP(); tecla('2'); ok(d.querySelector('[data-m="add"]').classList.contains('elegido'), '«2» no la marca');
    await hasta(() => !dialogo(), 1000, 'que se cierre con 2'); igual(slot('r1').photos.length, 3, '«2» no añadió');
    d = await abrirP(); tecla('1'); ok(d.querySelector('[data-m="replace"]').classList.contains('elegido'), '«1» no la marca');
    await hasta(() => !dialogo(), 1000, 'que se cierre con 1'); igual(slot('r1').photos.length, 3, '«1» no sustituyó');
    // otra pregunta abierta mientras se elegía (una suelta que termina): la respuesta vieja no la contesta ni la cierra
    d = await abrirP(); const n0 = slot('r1').photos.length; let r; d.querySelector('[data-m="add"]').click();
    M._in.askModoHistoria(v => { r = v; }); await espera(300);
    ok(r === undefined && dialogo() && dialogo().dataset.dlg === 'addmode' && !dialogo().querySelector('.elegido'), 'la respuesta vieja contestó o cerró la pregunta nueva: ' + r);
    igual(slot('r1').photos.length, n0, 'la respuesta vieja añadió igualmente');
    tecla('2'); await hasta(() => r === 'anadir', 1000, 'la pregunta nueva, con su respuesta');
    // ⌘1 sigue sin contestar (D-114)
    d = await abrirP(); tecla('1', { meta: true }); await espera(250);
    ok(dialogo() && !d.querySelector('.elegido'), '⌘1 contestó'); M._in.closeDetail();
    // la del editor: encaje 1 / 2 (D-050)
    const [, a] = await conHuecos([HV('hv'), HH('hh')], [V('ac1e.jpg'), A('ac1f.jpg')]);
    arrastrarDeBandeja(a, 0.2, 0.5);
    const pr = await hasta(() => preguntaHueco(), 4000, 'la pregunta del editor');
    const b2 = pr.querySelector('[data-ask="entera"]'), t1 = W.performance.now();
    tecla('2'); ok(b2.classList.contains('elegido'), '«2» no la marca en el editor');
    tecla('1'); tecla('Escape'); ok(!pr.querySelector('[data-ask="llena"]').classList.contains('elegido') && ed().ask, 'otra tecla actuó en el editor');
    await espera(130); ok(enAcento(b2), 'al acabar su transición, el del editor no está en el terracota');
    const e = await hasta(() => compDe(1).els.find(q => q.src === a), 1000, 'la foto con «2»');
    ok(W.performance.now() - t1 < 230 && !ed().ask && e.h < 0.8 - 0.01, 'el editor no contestó «2» a tiempo');
  });

  // el panel del editor: no se desliza en horizontal y nada pasa del borde derecho de los títulos de sus secciones
  function sinDesborde(que) {
    const p = q('.lb-panel'); ok(p.scrollWidth === p.clientWidth, `${que}: el panel se desliza en horizontal (${p.scrollWidth} > ${p.clientWidth})`);
    const t = qa('.lb-panel .lb-acc-h').filter(e => e.getClientRects().length), der = Math.max(...t.map(e => e.getBoundingClientRect().right));
    const fuera = qa('.lb-panel .lb-caps, .lb-panel .lb-cap, .lb-panel .lb-acc-i').filter(e => e.getClientRects().length && e.getBoundingClientRect().right > der + 0.5);
    ok(!fuera.length, `${que}: ${fuera.length} piezas pasan del borde de los títulos (${fuera.map(e => e.className).slice(0, 3).join(' · ')})`);
  }
  async function abrirCapas() {
    const h = await hasta(() => qa('.lb-panel .lb-acc-h').find(b => b.querySelector('.lb-acc-n').textContent.trim() === 'Capas'), 3000, 'el título «Capas»');
    if (h.getAttribute('aria-expanded') !== 'true') h.click();
    return hasta(() => { const x = h.closest('.lb-acc'); return x.classList.contains('on') && x.classList.contains('fin') && x; }, 3000, '«Capas» abierta');
  }
  prueba('AC2', '«Capas» no se sale del panel ni lo deja deslizar en horizontal, con un nombre de capa larguísimo: en la capa «Diseño», en su foto y en la diapositiva, a lo ancho y a 720 px (D-195)', async () => {
    await tablero([pub(1, 'Reel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('una-foto-con-un-nombre-larguisimo-que-no-cabe-en-la-fila-de-capas-del-editor.jpg', 1080, 1920, '#1f2a3a')], [{ titulo: 'La isla de noche' }]);
      M._in.openDetail('r1', 0); await pulsar('.detail [data-act="editar"]'); await abierto(); await dzListo(0);
      const fr = $('mesa'), w0 = fr.style.width;
      try {
        for (const estrecha of [false, true]) {
          if (estrecha) { fr.style.width = '700px'; await hasta(() => W.innerWidth <= 720, 3000, 'la ventana estrecha'); }
          const que = estrecha ? 'a 720 px' : 'a lo ancho';
          await elegirDz(0); await abrirCapas(); sinDesborde(que + ', «Diseño»');
          elegir(dzFoto(0)); accion('cap', { id: dzFoto(0).id }); await espera(40); await abrirCapas(); sinDesborde(que + ', su foto');
          ed().sel = null; ed().mas = []; accion('sl', { i: '0' }); await espera(40); await abrirCapas(); sinDesborde(que + ', la diapositiva');
        }
      } finally { fr.style.width = w0; await hasta(() => W.innerWidth > 720, 3000, 'la ventana ancha'); }
      await cerrarEd();
    });
  });

  prueba('AC3', '«Restablecer ajustes» y «Soltar del kit» salen del panel de «Diseño» y encabezan el clic derecho sobre el diseño o su foto (no sobre una capa libre), el del gris y «⋯»; en una soltada, «Volver al diseño» en los mismos sitios; desactivado en --faint (D-196)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('ac3a.jpg', 1080, 1350, '#2f5d7c'), await foto('ac3b.jpg', 1080, 1350, '#c9b38a')], [{ tipo: 'portada', titulo: 'Portada AC3' }, { tipo: 'ficha', titulo: 'Ficha AC3', texto: 'Un texto' }]);
      await abrirEditor('r1', 0); await dzListo(0);
      const m = () => ed().el.querySelector('.lb-cm'), nombres = el => [...el.children].map(x => x.tagName === 'HR' ? '—' : x.firstChild.textContent + (x.disabled ? ' (apagado)' : ''));
      await elegirDz(0);
      ok(!q('.lb-panel [data-dz="reset"], .lb-panel [data-dz="soltar"], .lb-panel .dz-reset, .lb-panel [data-lb="dz-volver"]'), 'siguen los botones en el panel');
      // clic derecho sobre el bloque del diseño y sobre su foto
      const d = dzEl(0), E = ed();
      raton('contextmenu', E.cv, ...aVentana((d.x + d.w / 2) * E.sz.W, (d.y + d.h / 2) * E.sz.H), { button: 2 });
      igual(nombres(m()).slice(0, 3), ['Restablecer ajustes (apagado)', 'Soltar del kit', '—'], 'el clic derecho sobre el diseño');
      igual(W.getComputedStyle(m().children[0]).color, colorVar('--faint'), 'el apagado no va en --faint (D-171)');
      tecla('Escape');
      raton('contextmenu', E.cv, ...aVentana(8, 8), { button: 2 });
      igual(nombres(m()).slice(0, 2), ['Restablecer ajustes (apagado)', 'Soltar del kit'], 'el clic derecho sobre su foto');
      tecla('Escape');
      // con un ajuste, se enciende; desde el clic derecho deja la diapositiva como la pone el kit, un paso de ⌘Z
      await elegirDz(0); dzEl(0).ov = { lugar: 'arriba' }; accion('sl', { i: '0' }); await espera(40);
      raton('contextmenu', E.cv, ...aVentana(8, 8), { button: 2 });
      const rs = m().querySelector('[data-lb="dz-reset"]'); ok(rs && !rs.disabled, '«Restablecer ajustes» sigue apagado con un ajuste');
      const n = ed().hist.undo.length; rs.click(); await espera(30);
      igual([dzEl(0).ov, ed().hist.undo.length, m().hidden], [{}, n + 1, true], '«Restablecer ajustes» desde el clic derecho');
      // una capa libre: su menú de siempre, sin lo del diseño
      accion('add-forma', { v: 'rect' }); const fz = compDe(0).els.at(-1); await espera(40);
      raton('contextmenu', E.cv, ...aVentana((fz.x + fz.w / 2) * E.sz.W, (fz.y + fz.h / 2) * E.sz.H), { button: 2 });
      ok(!m().hidden && !m().querySelector('[data-lb^="dz-"]'), 'el menú de una capa libre lleva lo del diseño');
      tecla('Escape');
      // «⋯»: lo mismo arriba, también con el teclado (Tab desde «⋯» llega a «Soltar del kit»)
      accion('mas'); const mm = ed().el.querySelector('.lb-menu:not(.lb-cm)');
      igual(nombres(mm).slice(0, 3), ['Restablecer ajustes (apagado)', 'Soltar del kit', '—'], '«⋯»');
      igual(mm.querySelectorAll('.lb-mdz').length, 3, 'se repite al abrir «⋯» otra vez'); accion('mas'); accion('mas'); igual(mm.querySelectorAll('.lb-mdz').length, 3, 'se repite al abrir «⋯» otra vez');
      mm.querySelector('[data-lb="dz-soltar"]').click();
      await hasta(() => compDe(0).dzs, 4000, 'soltarla desde «⋯»'); ok(!ed().menuOn, '«⋯» sigue abierto');
      // soltada: «Volver al diseño» en el clic derecho de cualquier capa, del gris y en «⋯»
      raton('contextmenu', E.cv, ...aVentana(8, 8), { button: 2 });
      igual(nombres(m()).slice(0, 2), ['Volver al diseño', '—'], 'el clic derecho en una soltada'); tecla('Escape');
      ok(!q('.lb-panel [data-lb="dz-volver"]'), '«Volver al diseño» sigue en el panel');
      accion('mas'); igual(nombres(mm).slice(0, 2), ['Volver al diseño', '—'], '«⋯» en una soltada');
      mm.querySelector('[data-lb="dz-volver"]').click();
      await hasta(() => dzEl(0) && !compDe(0).dzs, 4000, 'volver al diseño desde «⋯»');
      // una diapositiva sin diseño en «⋯» no lleva nada del diseño: sin kit no sale
      await cerrarEd();
    });
    await tablero([pub(1, 'Carrusel')]); await poner('r1', [await foto('ac3c.jpg')]); await abrirEditor('r1');
    accion('mas'); ok(!ed().el.querySelector('.lb-menu .lb-mdz'), 'un carrusel sin diseño lleva lo del diseño en «⋯»'); accion('mas');
  });

  // un doble clic como el del ratón: mousedown, mouseup y click dos veces (detail 1 y 2) y dblclick; dice si el segundo mousedown
  // se frenó (no selecciona el texto)
  function dobleClicTitulo(el) {
    const o = { bubbles: true, cancelable: true, view: W, button: 0 }; let frenado = false;
    for (const d of [1, 2]) { const md = new W.MouseEvent('mousedown', { ...o, detail: d }); el.dispatchEvent(md); if (d === 2) frenado = md.defaultPrevented; el.dispatchEvent(new W.MouseEvent('mouseup', { ...o, detail: d })); el.dispatchEvent(new W.MouseEvent('click', { ...o, detail: d })); }
    el.dispatchEvent(new W.MouseEvent('dblclick', { ...o, detail: 2 }));
    return frenado;
  }
  prueba('AC4', 'El panel de «Diseño» va sin dato gris en los títulos (Capas conserva su número, «Alineación · auto» se queda), su fila «Diseño Portada» y el aviso del motor en el title de «Texto»; doble clic en Tamaño, Posición, Color y Velo los devuelve a 100 % o Auto, con la sección abierta, un paso de ⌘Z y ninguno si ya estaba; en Texto y en Marca, número y pie no hace nada (D-197)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('ac4a.jpg', 1080, 1350, '#2f5d7c'), await foto('ac4b.jpg', 1080, 1350, '#c9b38a')], [{ tipo: 'portada', titulo: 'Portada AC4' }, { tipo: 'ficha', titulo: 'Ficha AC4', texto: 'Un texto de la ficha' }]);
      await abrirEditor('r1', 1); await dzListo(1); await elegirDz(1);
      const tit = k => q(`.lb-panel #lb-acch-${k === 'texto' ? 'el' : 'dz-' + k}`), abierta = k => tit(k).closest('.lb-acc').classList.contains('on'), pasos = () => ed().hist.undo.length;
      igual(qa('.lb-panel [data-pl^="dz-"] .lb-acc-s, .lb-panel [data-pl="el"] .lb-acc-s').length, 0, 'un título del panel lleva dato');
      ok(/^\d+$/.test((q('.lb-panel [data-pl="capas"] .lb-acc-s') || {}).textContent || ''), '«Capas» perdió su número');
      await hasta(() => /^· auto: (izquierda|centro|derecha)$/.test((q('.lb-panel .dz-dec[data-dec="alinear"]') || {}).textContent || ''), 3000, '«Alineación · auto: …»');
      ok(!q('.lb-panel .dz-av, .lb-panel .lb-dzav'), 'la línea de avisos encima del panel');
      igual([tit('tam').title, tit('pos').title, tit('color').title, tit('velo').title], ['Tamaño del texto · doble clic: 100 %', 'Posición · doble clic: Auto', 'Color del texto · doble clic: Auto', 'Velo · doble clic: Auto'], 'el title de los títulos');
      // el aviso del motor, en el title de «Texto»
      await escribirDz('titulo', ''); await hasta(() => /Sin título/.test(tit('texto').title), 3000, '«Sin título» en el title de «Texto»');
      await escribirDz('titulo', 'Ficha AC4'); await hasta(() => !/Sin título/.test(tit('texto').title || ''), 3000, 'el title sin «Sin título»');
      await abrirCapas(); igual(q(`.lb-panel .lb-cap[data-id="${dzEl(1).id}"] .lb-capn`).textContent.trim(), 'Diseño Ficha', 'la fila de «Diseño»');
      // cada título: abierta y cerrada; vuelve a su valor de siempre, un paso de ⌘Z, ninguno si ya estaba
      const poner = { tam: () => { dzEl(1).ov.escala = 1.3; }, pos: () => { Object.assign(dzEl(1).ov, { lugar: 'arriba', alinear: 'derecha', dx: 0.02 }); }, color: () => { dzEl(1).ov.color = q('.lb-panel [data-dz="color"][data-v]:not([data-v=""])').dataset.v; }, velo: () => { dzEl(1).ov.velo = 0.55; } };
      const tiene = { tam: ov => 'escala' in ov, pos: ov => ['lugar', 'alinear', 'dx', 'dy', 'h'].some(k => k in ov), color: ov => 'color' in ov, velo: ov => 'velo' in ov };
      for (const k of ['tam', 'pos', 'color', 'velo']) for (const abrir of [true, false]) {
        poner[k](); M.libre.bandeja(); accion('sl', { i: '1' }); await espera(30); await elegirDz(1);   // el ajuste, como si se hubiera hecho
        if (abrir !== abierta(k)) { tit(k).click(); await espera(400); }
        const ov0 = json(dzEl(1).ov), n = pasos();
        ok(dobleClicTitulo(tit(k)), k + ': el doble clic selecciona el texto del título');
        await espera(450);
        ok(!tiene[k](dzEl(1).ov), `${k} (${abrir ? 'abierta' : 'cerrada'}): el doble clic no lo devolvió: ${json(dzEl(1).ov)}`);
        ok(abierta(k), `${k} (${abrir ? 'abierta' : 'cerrada'}): la sección no quedó abierta`);
        igual(pasos(), n + 1, `${k}: el doble clic no es un paso de ⌘Z`);
        tecla('z', { meta: true, code: 'KeyZ' }); await espera(30); igual(json(dzEl(1).ov), ov0, k + ': ⌘Z no lo deshizo');
        tecla('z', { meta: true, shift: true, code: 'KeyZ' }); await espera(30);
        const n2 = pasos(); dobleClicTitulo(tit(k)); await espera(450); igual(pasos(), n2, k + ': ya en su valor dejó un paso'); ok(abierta(k), k + ': ya en su valor, la sección no quedó abierta');
      }
      // Texto y Marca, número y pie: nada
      const t0 = json(dzEl(1)), n3 = pasos();
      for (const k of ['texto', 'etiquetas']) if (tit(k)) { dobleClicTitulo(tit(k)); await espera(450); }
      igual([json(dzEl(1)), pasos()], [t0, n3], 'el doble clic en Texto o en Marca, número y pie cambió algo');
      // un clic sin recuento (el teclado) sigue plegando y desplegando en el momento; con el ratón, AD2 (D-200)
      const a0 = abierta('velo'); tit('velo').click(); igual(abierta('velo'), !a0, 'un clic no plegó o desplegó en el momento');
      await cerrarEd();
      // la ventana del diseñador, con el mismo código
      M.diseno.abrir('r1'); await hasta(() => M.diseno.abierto() && q('.dz .dz-panel .dz-acc'), 6000, 'el diseñador');
      try {
        const h = k => q(`.dz #dz-acch-${k}`);
        igual(['tam', 'pos', 'color', 'velo'].map(k => h(k).title), ['Tamaño del texto · doble clic: 100 %', 'Posición · doble clic: Auto', 'Color del texto · doble clic: Auto', 'Velo · doble clic: Auto'], 'el title de los títulos del diseñador');
        q('.dz [data-dz="lugar"][data-v="arriba"]').click(); await espera(30);
        const sl = () => slot('r1').design.slides[M.diseno.abierto().diapositiva - 1]; ok(sl().ov && sl().ov.lugar === 'arriba', 'el diseñador no puso «Arriba»');
        dobleClicTitulo(h('pos')); await espera(450);
        ok(!sl().ov || !sl().ov.lugar, 'el doble clic en «Posición» del diseñador no lo dejó en Auto');
        ok(h('pos').closest('.dz-acc').classList.contains('on'), 'en el diseñador la sección no quedó abierta');
      } finally { M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar el diseñador'); }
    });
  });

  prueba('AC5', 'Un título con <br> se ve en su campo con sus saltos de línea, en la capa «Diseño» y en el diseñador; lo escrito se guarda con <br> si los traía (escribir, Intro y borrar un salto) y con saltos si no; volver al texto de antes lo deja igual byte a byte (D-198)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      const T0 = 'Cómo<br>funciona<br>reservar<br>con Kamaya';
      await disenada('r1', [await foto('ac5a.jpg', 1080, 1350, '#2f5d7c'), await foto('ac5b.jpg', 1080, 1350, '#c9b38a')], [{ tipo: 'portada', titulo: T0 }, { tipo: 'ficha', titulo: 'Elige tu fecha', texto: 'Escríbenos' }]);
      const out0 = salida('r1').slice();
      await abrirEditor('r1', 0); await dzListo(0); await elegirDz(0);
      const t = await hasta(() => q('.lb-panel textarea[data-f="titulo"]'), 3000, 'el campo Título');
      igual(t.value, 'Cómo\nfunciona\nreservar\ncon Kamaya', 'el campo enseña <br>');
      const escribe = v => { t.focus(); t.value = v; t.dispatchEvent(new W.Event('input', { bubbles: true })); };
      escribe('Cómo\nfunciona\nreservar\ncon Kamaya!'); igual(dzEl(0).titulo, 'Cómo<br>funciona<br>reservar<br>con Kamaya!', 'escribir una letra');
      escribe('Cómo\nfunciona\nreservar\ncon\nKamaya!'); igual(dzEl(0).titulo, 'Cómo<br>funciona<br>reservar<br>con<br>Kamaya!', 'Intro');
      escribe('Cómo funciona\nreservar\ncon\nKamaya!'); igual(dzEl(0).titulo, 'Cómo funciona<br>reservar<br>con<br>Kamaya!', 'borrar un salto');
      escribe('Cómo\nfunciona\nreservar\ncon Kamaya'); igual(dzEl(0).titulo, T0, 'volver al texto de antes no lo deja igual');
      await dzListo(0);
      // sin <br>: los saltos de Intro se guardan como saltos, como siempre
      accion('sl', { i: '1' }); await espera(30); await dzListo(1); await elegirDz(1);
      const tx = await hasta(() => q('.lb-panel textarea[data-f="texto"]'), 3000, 'el campo Texto');
      igual(tx.value, 'Escríbenos', 'el campo Texto'); tx.focus(); tx.value = 'Escríbenos\nhoy'; tx.dispatchEvent(new W.Event('input', { bubbles: true }));
      igual(dzEl(1).texto, 'Escríbenos\nhoy', 'un texto sin <br> guarda saltos');
      tx.value = 'Escríbenos'; tx.dispatchEvent(new W.Event('input', { bubbles: true })); await dzListo(1);
      await cerrarEd();
      igual(salida('r1'), out0, 'abrir, escribir y volver a lo de antes cambió sus imágenes');
      // la API no cambia: cargar() sigue aceptando <br> y estado() los devuelve igual
      igual(((await M.diseno.estado('r1')).slides || [])[0].titulo, T0, 'estado() cambió el título');
      // la ventana del diseñador
      M.diseno.abrir('r1'); await hasta(() => M.diseno.abierto() && q('.dz #dz-f-titulo'), 6000, 'el diseñador');
      try { igual(q('.dz #dz-f-titulo').value, 'Cómo\nfunciona\nreservar\ncon Kamaya', 'el campo del diseñador enseña <br>'); }
      finally { M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar el diseñador'); }
    });
  });

  // =====================================================================================================
  // Ajustes de la 4.20 (D-199 a D-201)
  // =====================================================================================================
  prueba('AD1', 'Las preguntas «1 / 2» del editor (encaje y foto de una historia que ya tiene una) llevan la tecla dibujada y la palabra, con el aspecto de la de la Mesa (D-199)', async () => {
    await tablero([pub(1, 'Foto', 20)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    // la de la Mesa: su aspecto
    M._in.askModoHistoria(() => {});
    const dm = await hasta(() => { const d = dialogo(); return d && d.dataset.dlg === 'addmode' && d; }, 2000, 'la pregunta de la Mesa');
    const aspecto = b => { const s = W.getComputedStyle(b), k = W.getComputedStyle(b.querySelector('kbd')), p = W.getComputedStyle(b.querySelector('b')); return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft, s.borderRadius, s.display, s.columnGap, s.justifyContent, k.width, k.height, k.borderBottomWidth, k.borderRadius, k.fontSize, k.fontWeight, p.fontSize].join(' '); };
    const ref = aspecto(dm.querySelector('.amode button')), gap = W.getComputedStyle(dm.querySelector('.amode')).columnGap;
    M._in.closeDetail();
    // la del editor
    const [fa, fb] = await M.addFiles([await foto('ad1a.jpg'), await foto('ad1b.jpg')]);
    const id = M.hs.anadir(DIA(10), { time: '12:00' });
    await abrirEditor(id);
    accion('tr-add', { f: fa }); await hasta(() => compDe(0).els.some(e => e.src === fa), 2000, 'la primera');
    accion('tr-add', { f: fb });
    const pr = await hasta(() => ed().ask && /ya tiene imagen/.test(ed().ask.textContent) && ed().ask, 2000, 'la pregunta del editor');
    const bs = [...pr.querySelectorAll('[data-ask]')];
    igual(bs.map(b => [(b.querySelector('kbd') || {}).textContent, (b.querySelector('b') || {}).textContent]), [['1', 'Sustituir'], ['2', 'Añadir']], 'la tecla y la palabra');
    bs.forEach((b, i) => igual(aspecto(b), ref, `el botón ${i + 1} no se ve como el de la Mesa`));
    igual(W.getComputedStyle(pr.querySelector('.lb-btns')).columnGap, gap, 'la separación entre los botones');
    // un clic en la palabra contesta
    bs[1].querySelector('b').click();
    await hasta(() => !ed().ask && compDe(0).els.some(e => e.src === fb) && compDe(0).els.some(e => e.src === fa), 2000, '«Añadir» con un clic en la palabra');
    await cerrarEd();
  });

  prueba('AD2', 'Un clic con el ratón en el título abierto de Tamaño, Posición, Color o Velo lo pliega 0,2 s después, y un doble clic ya no lo pliega ni un momento; abrir, el teclado y los demás títulos, al momento; igual en el diseñador (D-200)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('ad2a.jpg', 1080, 1350, '#2f5d7c'), await foto('ad2b.jpg', 1080, 1350, '#c9b38a')], [{ tipo: 'portada', titulo: 'Portada AD2' }, { tipo: 'ficha', titulo: 'Ficha AD2', texto: 'Un texto' }]);
      // un clic del ratón: mousedown, mouseup y click con su recuento
      const clic = (el, d = 1) => { const o = { bubbles: true, cancelable: true, view: W, button: 0, detail: d }; el.dispatchEvent(new W.MouseEvent('mousedown', o)); el.dispatchEvent(new W.MouseEvent('mouseup', o)); el.dispatchEvent(new W.MouseEvent('click', o)); if (d === 2) el.dispatchEvent(new W.MouseEvent('dblclick', o)); };
      const probar = async (tit, sec, que) => {
        const abierta = k => tit(k).closest(sec).classList.contains('on'), abrir = async k => { if (!abierta(k)) { clic(tit(k)); await espera(350); } ok(abierta(k), `${que}: ${k} no se abrió`); };
        for (const k of ['tam', 'pos', 'color', 'velo']) {
          // un clic: sigue abierta un momento y se pliega a los 0,2 s
          await abrir(k); clic(tit(k));
          ok(abierta(k), `${que}: ${k} se plegó en el momento`); await espera(120); ok(abierta(k), `${que}: ${k} se plegó antes de 0,2 s`);
          await hasta(() => !abierta(k), 400, `${que}: que ${k} se pliegue`, true);   // justo: el plazo del clic sencillo es lo que se prueba
          // abrir: en el momento
          clic(tit(k)); ok(abierta(k), `${que}: ${k} no se abrió en el momento`); await espera(350);
          // un doble clic (el segundo clic a 120 ms): nunca se pliega
          clic(tit(k)); await espera(120); ok(abierta(k), `${que}: ${k} se plegó entre los dos clics`);
          clic(tit(k), 2); ok(abierta(k), `${que}: ${k} se plegó con el segundo clic`);
          await espera(350); ok(abierta(k), `${que}: ${k} se plegó tras el doble clic`);
        }
        // con el teclado (un clic sin recuento), al momento
        await abrir('velo'); tit('velo').dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, view: W, detail: 0 }));
        ok(!abierta('velo'), `${que}: con el teclado no se plegó en el momento`); await espera(350);
      };
      await abrirEditor('r1', 1); await dzListo(1); await elegirDz(1);
      const tit = k => q(`.lb-panel #lb-acch-${k === 'texto' ? 'el' : 'dz-' + k}`);
      await probar(tit, '.lb-acc', 'editor');
      // «Texto» no tiene doble clic: se pliega al momento
      if (!tit('texto').closest('.lb-acc').classList.contains('on')) { clic(tit('texto')); await espera(350); }
      clic(tit('texto')); ok(!tit('texto').closest('.lb-acc').classList.contains('on'), '«Texto» no se plegó en el momento');
      await cerrarEd();
      M.diseno.abrir('r1'); await hasta(() => M.diseno.abierto() && q('.dz .dz-panel .dz-acc'), 6000, 'el diseñador');
      try { await probar(k => q(`.dz #dz-acch-${k}`), '.dz-acc', 'diseñador'); }
      finally { M.diseno.cerrar(); await hasta(() => !M.diseno.abierto(), 3000, 'cerrar el diseñador'); }
    });
  });

  prueba('AD3', 'El clic derecho del editor solo ofrece lo que hace algo: sobre «Diseño», lo del diseño y el orden que lo mueve; sobre su foto, solo lo del diseño; con una de ellas entre varias, Duplicar y Bloquear apagados; en un carrusel diseñado, sin «Copiar diapositiva» y «Pegar» una diapositiva apagado; un reel, sin «Ver todas las diapositivas» (D-201)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel'), pub(3, 'Reel')]);
    await poner('r2', [await foto('ad3c.jpg')]); await poner('r3', [await foto('ad3d.jpg', 1080, 1920)]);
    // una diapositiva copiada entera de otro carrusel
    await abrirEditor('r2'); ed().sel = null; ed().mas = []; accion('sl-copy'); await espera(30); await cerrarEd();
    // un reel: «⋯» sin «Ver todas las diapositivas»
    await abrirEditor('r3'); accion('mas'); ok(!ed().el.querySelector('.lb-menu [data-lb="todas"]'), 'un reel lleva «Ver todas las diapositivas»'); accion('mas'); await cerrarEd();
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('ad3a.jpg', 1080, 1350, '#2f5d7c'), await foto('ad3b.jpg', 1080, 1350, '#c9b38a')], [{ tipo: 'portada', titulo: 'Portada AD3' }, { tipo: 'ficha', titulo: 'Ficha AD3', texto: 'Un texto' }]);
      await abrirEditor('r1', 1); await dzListo(1);
      accion('mas'); ok(ed().el.querySelector('.lb-menu [data-lb="todas"]'), 'un carrusel perdió «Ver todas las diapositivas»'); accion('mas');
      const E = ed(), m = () => E.el.querySelector('.lb-cm'), nombres = () => [...m().children].map(x => x.tagName === 'HR' ? '—' : x.firstChild.textContent + (x.disabled ? ' (apagado)' : ''));
      const sobre = el => { raton('contextmenu', E.cv, ...aVentana((el.x + el.w / 2) * E.sz.W, (el.y + el.h / 2) * E.sz.H), { button: 2 }); return nombres(); };
      // una capa libre encima del diseño
      accion('add-forma', { v: 'rect' }); const fz = compDe(1).els.at(-1); await espera(40);
      igual(sobre(dzEl(1)), ['Restablecer ajustes (apagado)', 'Soltar del kit', '—', 'Al frente', 'Adelante', 'Atrás (apagado)', 'Al fondo (apagado)'], 'el clic derecho sobre «Diseño»');
      // cada orden encendido mueve; después, el contrario
      const orden = () => compDe(1).els.map(e => e.t === 'diseno' ? 'D' : e.t === 'foto' ? 'F' : 'L').join('');
      igual(orden(), 'FDL', 'el orden de partida'); m().querySelector('[data-lb="front"]').click(); await espera(30); igual(orden(), 'FLD', '«Al frente» no lo movió');
      igual(sobre(dzEl(1)), ['Restablecer ajustes (apagado)', 'Soltar del kit', '—', 'Al frente (apagado)', 'Adelante (apagado)', 'Atrás', 'Al fondo'], 'el clic derecho sobre «Diseño» arriba del todo');
      m().querySelector('[data-lb="back"]').click(); await espera(30); igual(orden(), 'FDL', '«Al fondo» no lo bajó hasta su foto');
      // su foto: solo lo del diseño
      raton('contextmenu', E.cv, ...aVentana(8, 8), { button: 2 });
      igual(nombres(), ['Restablecer ajustes (apagado)', 'Soltar del kit'], 'el clic derecho sobre la foto del diseño'); tecla('Escape');
      // una capa libre: su menú de siempre
      const nl = sobre(fz); ok(!m().querySelector('[data-lb^="dz-"]') && ['Copiar', 'Duplicar', 'Bloquear', 'Borrar'].every(n => nl.includes(n)), 'el menú de una capa libre: ' + nl); tecla('Escape');
      // la capa libre y «Diseño» elegidas: Duplicar y Bloquear, apagados; Copiar y Borrar, encendidos
      ed().sel = fz.id; ed().mas = [dzEl(1).id];
      const n2 = sobre(fz); ok(n2.includes('Duplicar (apagado)') && n2.includes('Bloquear (apagado)') && n2.includes('Copiar') && n2.includes('Borrar'), 'con «Diseño» entre las elegidas: ' + n2); tecla('Escape');
      // agrupada con otra capa libre y con «Diseño» entre las elegidas: Desagrupar, apagado (no actúa)
      accion('add-forma', { v: 'rect' }); const fz2 = compDe(1).els.at(-1); ed().sel = fz.id; ed().mas = [fz2.id]; accion('group'); await espera(30); ok(fz.g || compDe(1).els.find(e => e.id === fz.id).g, 'no se agruparon');
      ed().sel = fz2.id; ed().mas = [dzEl(1).id]; const n3 = sobre(fz2); ok(n3.includes('Desagrupar (apagado)'), 'Desagrupar con «Diseño» entre las elegidas: ' + n3); tecla('Escape');
      // el gris de un carrusel diseñado, con una diapositiva copiada: sin «Copiar diapositiva», «Pegar» apagado
      ed().sel = null; ed().mas = []; const [gx, gy] = enGris(); raton('contextmenu', gris(), gx, gy, { button: 2 });
      const g = nombres(); ok(!g.some(n => n.startsWith('Copiar diapositiva')) && g.includes('Pegar (apagado)'), 'el gris de un carrusel diseñado: ' + g); tecla('Escape');
      await cerrarEd();
    });
    // un carrusel sin diseño conserva «Copiar diapositiva» y pega la diapositiva
    await abrirEditor('r2'); ed().sel = null; ed().mas = []; const [gx, gy] = enGris(); raton('contextmenu', gris(), gx, gy, { button: 2 });
    const g = [...q('.lb-cm').children].map(x => x.tagName === 'HR' ? '—' : x.firstChild.textContent + (x.disabled ? ' (apagado)' : ''));
    ok(g.includes('Copiar diapositiva') && g.includes('Pegar'), 'el gris de un carrusel sin diseño: ' + g); tecla('Escape'); await cerrarEd();
  });

  prueba('AD4', '«Pegar» del clic derecho de la bandeja solo encendido si pega algo: fotos en una carpeta que no las tiene (en la raíz, no), una carpeta fuera de sí misma y de su sitio (D-201)', async () => {
    W.localStorage.setItem('mesa-bandeja-plegada', '0');
    await tablero([pub(1)]);
    const [f] = await M.addFiles([await foto('ad4a.jpg')]);
    const c = M.crearCarpeta('AD4 C').id, d = M.crearCarpeta('AD4 D').id;
    const pegar = async el => { el.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 60, clientY: 200, view: W })); const m = await hasta(() => q('.cpmenu'), 2000, 'el menú'); const b = [...m.querySelectorAll('button')].find(x => x.textContent.startsWith('Pegar')); const on = !!b && !b.disabled; M.carpetasUI.cerrarMenu(); return on; };
    const foto1 = () => hasta(() => q(`.side > .tray .titem[data-file="${f}"]`), 2000, 'la foto'), carp = id => hasta(() => q(`.side > .tray .tcarpeta[data-id="${id}"]`), 2000, 'la carpeta');
    // nada copiado
    ok(!(await pegar(await carp(c))), 'sin nada copiado, «Pegar» encendido');
    // una foto copiada: en la raíz no se pega; en una carpeta que no la tiene, sí; ya dentro, no
    M._in.trayCopiar({ files: [f] }); M._in.clearToasts();
    ok(!(await pegar(await foto1())), 'una foto en la raíz: «Pegar» encendido');
    ok(await pegar(await carp(c)), 'una foto en una carpeta que no la tiene: «Pegar» apagado');
    M._in.trayPegar(c); M._in.clearToasts();   // la foto de la raíz pasa a la carpeta (D-077)
    ok(!(await pegar(await carp(c))), 'la foto ya está en la carpeta: «Pegar» encendido');
    // una carpeta copiada: en sí misma y en su sitio, no; en otra, sí
    M._in.trayCopiar({ carpetas: [c] }); M._in.clearToasts();
    ok(!(await pegar(await carp(c))), 'una carpeta en sí misma: «Pegar» encendido');
    ok(!(await pegar(q('.side > .tray .tbody'))), 'una carpeta en su sitio (la raíz, en un hueco): «Pegar» encendido');
    ok(await pegar(await carp(d)), 'una carpeta en otra: «Pegar» apagado');
    // en otra que ya tiene una hermana del mismo nombre: encendido si a la hermana le falta algo; apagado si ya lo tiene todo
    const c2 = M.crearCarpeta('AD4 C', d).id;
    ok(await pegar(await carp(d)), 'su hermana de igual nombre está vacía: «Pegar» apagado');
    M._in.trayCopiar({ files: [f] }); M._in.trayPegar(c2); M._in.trayCopiar({ carpetas: [c] }); M._in.clearToasts();
    ok(!(await pegar(await carp(d))), 'su hermana de igual nombre ya lo tiene todo: «Pegar» encendido');
  });

  prueba('H37', 'Volver a aplicar una historia suelta su imagen anterior: queda pendiente de borrar mientras ⌘Z la pueda traer y nunca huérfana (D-117)', async () => {
    await tablero([pub(1, 'Foto', 5)]);
    await hasta(() => M.hs && M.libre, 4000, 'historias.js y libre.js');
    const key = M.board().key;
    const id = M.hs.anadir(DIA(10), { note: 'H37' });
    await M.flush();
    await abrirEditor(id); accion('add-txt'); await aplicarEditor();
    const a = hDe(id).photos[0]; ok(M.files[a] && M.files[a].design, 'la historia no tiene imagen');
    await abrirEditor(id); accion('add-txt'); await aplicarEditor();
    const b = hDe(id).photos[0]; ok(b && b !== a, 'la imagen no cambió al volver a aplicar');
    await M.flush();
    let r = await M.informeArchivos();
    ok(!r.huerfanos.some(x => x.id === a && !x.pendiente), 'la imagen anterior quedó huérfana sin estar pendiente: ' + json(r.huerfanos));
    // otro mes y vuelta: sin ⌘Z que la traiga, se borra
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [pub(9)], past: [], force: true });
    await M.open(key); await M.flush();
    r = await M.informeArchivos();
    ok(!r.huerfanos.some(x => x.id === a), 'la imagen anterior sigue en el navegador: ' + json(r.huerfanos));
    igual(hDe(id).photos, [b], 'la historia perdió su imagen');
  });

  prueba('M53', '«Cambiar portada» con una bandeja larga carga las miniaturas a medida que se ven, como la bandeja (B8)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('m53-p.jpg', 120, 150)]);
    const fs = []; for (let i = 0; i < 120; i++) fs.push(await foto(`m53-${i}.jpg`, 40, 50, `hsl(${i * 3},50%,50%)`));
    await M.addFiles(fs, null, { tray: true });
    M._in.openDetail('r1', 0);
    await pulsar('.detail [data-act="pickcover"]');
    const tira = await hasta(() => q('.detail .cpick .strip'), 3000, 'la tira de «Cambiar portada»');
    const n = qa('.detail .cpick .strip img').length;
    ok(n >= 120, 'la tira no tiene la bandeja: ' + n);
    const conSrc = qa('.detail .cpick .strip img[src^="blob:"]').length;
    ok(conSrc <= 80, `la tira cargó ${conSrc} miniaturas de golpe`);
    M._in.closeDetail();
  });

  prueba('E71', 'Cambiar de formato y volver no deja «cambios sin aplicar» en las diapositivas que no se tocaron (firma resumida, C15)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('e71-a.jpg'), await foto('e71-b.jpg')]);
    await abrirEditor('r1');
    ok(!M.libre.pendiente(), 'recién abierto ya tiene cambios');
    accion('fmt', { v: 'q11' }); await espera(30);
    accion('fmt', { v: 'v45' }); await espera(30);
    accion('sl', { i: 1 }); elegir(compDe(1).els.find(e => e.t === 'foto'));
    const lock0 = compDe(1).els.find(e => e.t === 'foto').lock;
    accion('lock'); accion('lock');                // bloquear y desbloquear: la diapositiva pasa a composición sin cambiar
    if (lock0 === undefined) delete ed().sl[1].comp.els.find(e => e.t === 'foto').lock;
    ok(!M.libre.pendiente(), 'tras ir a 1:1 y volver a 4:5 quedan cambios sin aplicar: ' + json(ed().sl.map(x => !!x.comp)));
  });

  // ---------- las marcas de la bandeja: portada o relleno, y cuánto hace (D-122) ----------
  // p0, p1, p2: portada (azul oscuro, intermedio, claro); r: relleno (naranja); '': sin marca. Con el filtro «Todas».
  const uMarcas = () => Object.fromEntries(M._in.bandejaVista({ filtro: 'todas', todas: true, carpeta: null }).map(x => [M.files[x.f].name, x.c || '']));
  async function uEsperaMarcas(esp, que) {
    const sub = () => { const m = uMarcas(); return Object.fromEntries(Object.keys(esp).map(k => [k, k in m ? m[k] : 'no sale'])); };
    try { await hasta(() => json(sub()) === json(esp), 6000, que); } catch (e) { igual(sub(), esp, que); }
  }
  const uClase = t => !t ? 'no sale' : ((t.className.match(/\bu-(p0|p1|p2|r)\b/) || [])[1] || '') + (t.classList.contains('uso') && !/\bu-(p0|p1|p2|r)\b/.test(t.className) ? '?' : '');
  const uTileMesa = nombre => qa('.tray .tgrid .titem').find(t => M.files[t.dataset.file].name === nombre);
  const uTileEd = nombre => qa('.lb-tray .lb-tph').find(t => M.files[t.dataset.f].name === nombre);
  const uNombres = sel => qa(sel).map(t => M.files[t.dataset.file || t.dataset.f].name).sort();
  const uFondo = t => W.getComputedStyle(t, '::after').backgroundColor;
  const U_AGO = '2026-08', U_SEP = '2026-09', U_OCT = '2026-10', U_DIC = '2026-12';

  prueba('U1', 'Portada este mes, el mes pasado, hace 2 meses, hace 3 y en un mes posterior: ✓ azul oscuro, intermedio, claro, sin marca (y en «Sin usar») y oscuro; los meses se cuentan desde el tablero abierto, no desde hoy (D-122)', async () => {
    await tablero([pub(1)]);
    await poner('r1', [await foto('u1-nov.jpg')]);
    await M.flush();
    for (const [n, mes] of [[2, U_OCT], [3, U_SEP], [4, U_AGO], [5, U_DIC]]) {
      await abrirMes([pub(n, 'Foto', 5, mes)], mes);
      await poner(`r${n}-${mes}`, [await foto(`u1-${mes}.jpg`)]);
      await M.flush();
    }
    await M.open(`${CLIENTE}-${MES}`);
    await uEsperaMarcas({ 'u1-nov.jpg': 'p0', 'u1-2026-10.jpg': 'p1', 'u1-2026-09.jpg': 'p2', 'u1-2026-08.jpg': '', 'u1-2026-12.jpg': 'p0' }, 'las marcas en noviembre');
    igual(vista(false).filter(x => x.startsWith('u1-')), ['u1-2026-08.jpg'], '«Sin usar» en noviembre: la de hace 3 meses vuelve');
    await filtro('todas');
    igual(['u1-nov.jpg', 'u1-2026-10.jpg', 'u1-2026-09.jpg', 'u1-2026-08.jpg', 'u1-2026-12.jpg'].map(n => uClase(uTileMesa(n))), ['p0', 'p1', 'p2', '', 'p0'], 'las marcas en la bandeja de la mesa');
    ok(!uTileMesa('u1-2026-08.jpg').classList.contains('uso'), 'la de hace 3 meses lleva ✓');
    // desde septiembre (la batería tiene el reloj en octubre): agosto es el mes pasado y noviembre, posterior
    await M.open(`${CLIENTE}-${U_SEP}`);
    await uEsperaMarcas({ 'u1-nov.jpg': 'p0', 'u1-2026-10.jpg': 'p0', 'u1-2026-09.jpg': 'p0', 'u1-2026-08.jpg': 'p1', 'u1-2026-12.jpg': 'p0' }, 'las marcas en septiembre');
    await filtro('sin');
  });

  prueba('U2', 'Una sola marca por foto: portada y relleno a la vez → azul; portada hace 1 y 2 meses → la más reciente; portada hace 2 meses y relleno este mes → azul claro; relleno este mes, el pasado y hace 2 → naranja (terracota); relleno hace 3 meses → nada (D-122)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    const [a] = await poner('r1', [await foto('u2-ambas.jpg')]);
    const viejo = (await poner('r2', [await foto('u2-c-nov.jpg'), await foto('u2-r-nov.jpg'), await foto('u2-x.jpg'), await foto('u2-portada-sep.jpg')])).find(f => M.files[f].name === 'u2-portada-sep.jpg');   // addFiles las ordena por nombre
    const [a2] = await M._in.paraPoner([a]); M._test.place('r2', a2);       // la misma foto, de relleno en otra publicación del mes (copia, D-041)
    await M.flush();
    await abrirMes([pub(4, 'Carrusel', 5, U_OCT), pub(8, 'Foto', 12, U_OCT)], U_OCT);
    await poner(`r4-${U_OCT}`, [await foto('u2-c-oct.jpg'), await foto('u2-r-oct.jpg')]);
    const [dos] = await poner(`r8-${U_OCT}`, [await foto('u2-dos-azules.jpg')]); await M.flush();
    await abrirMes([pub(5, 'Foto', 5, U_SEP), pub(6, 'Carrusel', 9, U_SEP), pub(9, 'Foto', 12, U_SEP)], U_SEP);
    M._test.place(`r5-${U_SEP}`, viejo);                                     // portada en septiembre, relleno en noviembre
    M._test.place(`r9-${U_SEP}`, dos);                                       // portada en septiembre y en octubre: gana octubre
    await poner(`r6-${U_SEP}`, [await foto('u2-c-sep.jpg'), await foto('u2-r-sep.jpg')]); await M.flush();
    await abrirMes([pub(7, 'Carrusel', 5, U_AGO)], U_AGO);
    await poner(`r7-${U_AGO}`, [await foto('u2-c-ago.jpg'), await foto('u2-r-ago.jpg')]); await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    await uEsperaMarcas({ 'u2-ambas.jpg': 'p0', 'u2-portada-sep.jpg': 'p2', 'u2-c-nov.jpg': 'p0', 'u2-r-nov.jpg': 'r', 'u2-c-oct.jpg': 'p1', 'u2-r-oct.jpg': 'r', 'u2-c-sep.jpg': 'p2', 'u2-r-sep.jpg': 'r', 'u2-c-ago.jpg': '', 'u2-r-ago.jpg': '', 'u2-dos-azules.jpg': 'p1' }, 'las marcas');
    await filtro('todas');
    igual(qa('.tray .tgrid .titem').filter(t => M.files[t.dataset.file].name === 'u2-ambas.jpg').length, 1, 'la foto en dos publicaciones sale dos veces');
    igual(uClase(uTileMesa('u2-ambas.jpg')), 'p0', 'portada y relleno: una sola marca, azul');
    const col = ['u2-c-nov.jpg', 'u2-c-oct.jpg', 'u2-c-sep.jpg', 'u2-r-nov.jpg'].map(n => uFondo(uTileMesa(n)));
    igual(new Set(col).size, 4, 'las cuatro marcas no tienen cuatro colores: ' + json(col));
    igual(col[3], 'rgb(184, 129, 63)', 'el relleno no es el brass #B8813F');   // desde el rediseño (D-131) el relleno va en brass y el terracota queda solo para el acento
    ok(['u2-r-oct.jpg', 'u2-r-sep.jpg'].every(n => uFondo(uTileMesa(n)) === col[3]), 'el naranja cambia con el mes');
    ok(/rgb\(255, 255, 255\)/.test(W.getComputedStyle(uTileMesa('u2-c-nov.jpg'), '::after').boxShadow), 'la marca no lleva borde blanco');
    await filtro('sin');
  });

  prueba('U3', 'Portada: las dos fotos de una 1.ª diapositiva diseñada, la de un reel y la de un hueco; una publicación cancelada no cuenta; una foto solo en una historia lleva su anillo, sin ✓ (D-122, D-049, D-056)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Reel'), pub(3), pub(4, 'Foto', 20)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    await poner('r1', [await foto('u3-a.jpg'), await foto('u3-b.jpg')]);
    const ids = await M.addFiles([await foto('u3-c.jpg'), await foto('u3-hueco.jpg', 1600, 1000), await foto('u3-hist.jpg')]), [c, hz, h] = ['u3-c.jpg', 'u3-hueco.jpg', 'u3-hist.jpg'].map(n => ids.find(f => M.files[f].name === n));   // addFiles las ordena por nombre
    await abrirEditor('r1', 0);
    accion('tr-add', { f: c });
    await hasta(() => compDe(0).els.some(e => e.t === 'foto' && e.src === c), 4000, 'la segunda foto en la diapositiva 1');
    await aplicarEditor();
    await poner('r2', [await foto('u3-reel.jpg', 1080, 1920)]);
    const [x] = await poner('r3', [await foto('u3-cancelada.jpg')]);
    M.setEstado('r3', 'cancelado');
    const [x2] = await M._in.paraPoner([x]); M._test.place('r1', x2);   // y de relleno en el carrusel: solo cuenta esta
    await huecoMas();
    await M._test.setPreview(0, hz);
    const id = M.hs.anadir(DIA(10), { time: '12:00' });
    await historiaConFoto(id, h);
    await M.flush();
    await uEsperaMarcas({ 'u3-a.jpg': 'p0', 'u3-c.jpg': 'p0', 'u3-b.jpg': 'r', 'u3-reel.jpg': 'p0', 'u3-hueco.jpg': 'p0', 'u3-cancelada.jpg': 'r', 'u3-hist.jpg': '' }, 'las marcas');
    await filtro('todas');
    const th = uTileMesa('u3-hist.jpg');
    ok(th && th.querySelector('.hs') && !th.classList.contains('uso'), 'la foto de la historia: anillo y sin ✓');
    ok(vista(false).includes('u3-hist.jpg'), 'la foto de la historia salió de «Sin usar»');
    ok(/ · usada en una historia/.test(th.title), 'el título perdió «usada en una historia»: ' + th.title);
    ok(/portada · hueco del feed · nov/.test(uTileMesa('u3-hueco.jpg').title), 'el título del hueco: ' + uTileMesa('u3-hueco.jpg').title);
    ok(!uTileMesa('u3-hueco.jpg').querySelector('[data-act="del"]'), 'la portada del hueco tiene ×');
    await filtro('sin');
  });

  prueba('U4', 'Editor: la diapositiva 1 es portada y las demás relleno, en el mes del post, antes de aplicar; mover una foto de diapositiva cambia la marca en el momento, también con ⌘Z; en una historia no hay marca (D-122)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2)]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    await poner('r1', [await foto('u4-a.jpg'), await foto('u4-b.jpg'), await foto('u4-c.jpg')]);
    const [h] = await M.addFiles([await foto('u4-h.jpg')]);
    await M.flush();
    await editorConBandeja('r1');
    accion('tr-fil', { v: 'todas' });
    const enEd = () => ['u4-a.jpg', 'u4-b.jpg', 'u4-c.jpg'].map(n => uClase(uTileEd(n)));
    igual(enEd(), ['p0', 'r', 'r'], 'al abrir');
    ok(/^u4-b\.jpg · relleno · Carrusel 1\.1 · diapositiva 2 · 3 nov · ya está en una diapositiva$/.test(uTileEd('u4-b.jpg').title), 'el título en el editor: ' + uTileEd('u4-b.jpg').title);
    igual(uFondo(uTileEd('u4-c.jpg')), 'rgb(184, 129, 63)', 'el relleno del editor (brass, D-131)');
    accion('sl-up', { i: 1 });                     // la b pasa a ser la portada
    igual(enEd(), ['r', 'p0', 'r'], 'tras mover la diapositiva 2 delante');
    accion('undo');
    igual(enEd(), ['p0', 'r', 'r'], 'tras ⌘Z');
    accion('redo');
    igual(enEd(), ['r', 'p0', 'r'], 'tras ⇧⌘Z');
    accion('undo');
    accion('tr-fil', { v: 'sin' });
    M.libre.cerrar();
    // una historia: su foto no lleva marca, ni en el editor ni en la mesa
    const id = M.hs.anadir(DIA(10), { time: '12:00' });
    await historiaConFoto(id, h);
    await editorConBandeja(id);
    accion('tr-fil', { v: 'todas' });
    const t = await hasta(() => uTileEd('u4-h.jpg'), 3000, 'la foto de la historia en la bandeja del editor');
    ok(!t.classList.contains('uso'), 'la foto de la historia lleva ✓ en el editor');
    accion('tr-fil', { v: 'sin' });
    ok(uTileEd('u4-h.jpg'), 'la foto de la historia no está en «Sin usar» del editor');
    M.libre.cerrar();
  });

  prueba('U5', '«Sin usar / Libres para portada / Todas» en la mesa y en el editor: el mismo filtro, con su contador, recordado al recargar (D-122, D-041)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    await poner('r1', [await foto('u5-a.jpg')]);
    await poner('r2', [await foto('u5-b.jpg'), await foto('u5-c.jpg')]);
    await M.addFiles([await foto('u5-d.jpg')]);
    await M.flush();
    await abrirMes([pub(3, 'Foto', 5, U_AGO)], U_AGO);
    await poner(`r3-${U_AGO}`, [await foto('u5-e.jpg')]); await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    await uEsperaMarcas({ 'u5-a.jpg': 'p0', 'u5-b.jpg': 'p0', 'u5-c.jpg': 'r', 'u5-d.jpg': '', 'u5-e.jpg': '' }, 'las marcas');
    const cuenta = () => q('.tray .tcount').textContent;
    await filtro('portada');
    ok(q('.tray [data-act="tfil"][data-v="portada"]').classList.contains('on'), 'el botón «Libres para portada» no se enciende');
    igual(q('.tray [data-act="tfil"][data-v="portada"]').textContent, 'Libres', 'el nombre del botón');   // «Libres» desde D-146
    await hasta(() => uNombres('.tray .tgrid .titem').length === 3, 4000, 'tres fotos libres para portada');
    igual([uNombres('.tray .tgrid .titem'), cuenta()], [['u5-c.jpg', 'u5-d.jpg', 'u5-e.jpg'], '3 libres'], '«Libres» en la mesa');
    await filtro('sin');
    await hasta(() => uNombres('.tray .tgrid .titem').length === 2, 4000, 'dos fotos sin usar');
    igual([uNombres('.tray .tgrid .titem'), cuenta()], [['u5-d.jpg', 'u5-e.jpg'], '2 sin usar'], '«Sin usar» en la mesa');
    await filtro('todas');
    igual([uNombres('.tray .tgrid .titem').length, cuenta()], [5, '2 sin usar · 3 ✓'], '«Todas» en la mesa');
    // el editor: el mismo filtro; la portada del post abierto cuenta como está allí
    await filtro('portada');
    await editorConBandeja('r1');
    ok(q('.lb-tray [data-lb="tr-fil"][data-v="portada"]').classList.contains('on'), 'el editor no tiene el filtro de la mesa');
    igual([uNombres('.lb-tray .lb-tph'), q('.lb-trb .lb-trn').textContent], [['u5-c.jpg', 'u5-d.jpg', 'u5-e.jpg'], 'Bandeja · 3'], '«Libres para portada» en el editor');
    accion('tr-fil', { v: 'sin' });
    igual(W.localStorage.getItem('mesa-bandeja-filtro'), 'sin', 'el editor no guarda el filtro');
    accion('tr-fil', { v: 'portada' });
    M.libre.cerrar();
    ok(q('.tray [data-act="tfil"][data-v="portada"]').classList.contains('on'), 'la mesa no sigue al editor');
    // recargar
    await M.flush();
    await preparar();
    if (!M.board() || M.board().key !== `${CLIENTE}-${MES}`) await M.open(`${CLIENTE}-${MES}`);
    await hasta(() => q('.tray [data-act="tfil"][data-v="portada"].on'), 4000, '«Libres para portada» tras recargar');
    await hasta(() => json(uNombres('.tray .tgrid .titem')) === json(['u5-c.jpg', 'u5-d.jpg', 'u5-e.jpg']), 6000, 'las libres para portada tras recargar');
    await editorConBandeja('r1');
    ok(q('.lb-tray [data-lb="tr-fil"][data-v="portada"]').classList.contains('on'), 'el editor no lo recuerda');
    M.libre.cerrar();
    await filtro('sin');
  });

  prueba('U6', 'El título de la foto dice el uso que decide su marca; la que ya no cuenta no tiene ×, en «Sin usar» y en «Todas», y la sin usar sí (D-122, D-041)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    await poner('r1', [await foto('u6-a.jpg')]);
    await poner('r2', [await foto('u6-b.jpg'), await foto('u6-c.jpg'), await foto('u6-d.jpg')]);
    await M.addFiles([await foto('u6-libre.jpg')]);
    await M.flush();
    await abrirMes([pub(5, 'Foto', 7, U_AGO)], U_AGO);
    await poner(`r5-${U_AGO}`, [await foto('u6-e.jpg')]); await M.flush();
    await M.open(`${CLIENTE}-${MES}`);
    await uEsperaMarcas({ 'u6-a.jpg': 'p0', 'u6-d.jpg': 'r', 'u6-e.jpg': '' }, 'las marcas');
    await filtro('todas');
    const tit = n => uTileMesa(n).title;
    igual(tit('u6-a.jpg'), 'u6-a.jpg · portada · Foto 1.1 · 3 nov · arrástrala a una casilla o púlsala para verla en grande', 'el título de una portada');
    igual(tit('u6-d.jpg'), 'u6-d.jpg · relleno · Carrusel 1.2 · diapositiva 3 · 4 nov · arrástrala a una casilla o púlsala para verla en grande', 'el título de un relleno');
    igual(tit('u6-e.jpg'), 'u6-e.jpg · usada hace 3 meses o más (portada · Foto 1.5 · 7 ago): ya no cuenta · arrástrala a una casilla o púlsala para verla en grande', 'el título de una que ya no cuenta');
    igual(tit('u6-libre.jpg'), 'u6-libre.jpg · arrástrala a una casilla o púlsala para verla en grande', 'el título de una sin usar');
    const x = n => !!uTileMesa(n).querySelector('[data-act="del"]');
    igual(['u6-a.jpg', 'u6-d.jpg', 'u6-e.jpg', 'u6-libre.jpg'].map(x), [false, false, false, true], 'la × en «Todas»');
    await filtro('sin');
    igual(['u6-e.jpg', 'u6-libre.jpg'].map(x), [false, true], 'la × en «Sin usar»');
  });

  // ---------- aviso ligero para las fotos ya usadas solo como relleno (mesa 3.98, libre 1.50, D-127) ----------
  const repeVentana = () => { const d = dialogo(); return d && d.dataset.dlg === 'repe' ? d : null; };
  const toasts = () => qa('.toasts .toast').map(t => t.textContent).join(' | ');
  prueba('U7', 'Mesa: una foto naranja (solo relleno) entra sin preguntar, como portada o como relleno, con un aviso ligero con su uso; azul, ya en esta publicación, en una historia o usada sin marca: la ventana de siempre; en un lote, un aviso para las naranjas y la lista con las demás (D-127)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2), pub(3), pub(4), pub(5, 'Carrusel'), pub(6, 'Carrusel'), pub(7, 'Carrusel')]);
    const fs = await poner('r1', await Promise.all(['a-portada', 'b-relleno', 'c-relleno', 'd-historia', 'e-relleno', 'f-relleno'].map(n => foto(`u7-${n}.jpg`))));
    const id = n => fs.find(f => M.files[f].name === `u7-${n}.jpg`);
    await poner('r5', [await foto('u7-g-portada5.jpg')]);
    await hasta(() => M.libre && M.hs, 4000, 'libre.js e historias.js');
    await historiaConFoto(M.hs.anadir(DIA(10)), id('d-historia'));
    await M.flush();
    await uEsperaMarcas({ 'u7-a-portada.jpg': 'p0', 'u7-b-relleno.jpg': 'r', 'u7-c-relleno.jpg': 'r', 'u7-d-historia.jpg': 'r' }, 'las marcas de partida');
    // naranja como portada de una Foto: entra sin ventana, con el aviso ligero
    M._test.addToSlot('r2', [id('b-relleno')]);
    await hasta(() => slot('r2').photos.length === 1, 3000, 'la naranja entra en r2');
    ok(!repeVentana(), 'la naranja preguntó');
    ok(toastCon(/^Ya usada como relleno · Carrusel 1\.1 · 3 nov$/), 'sin el aviso ligero: ' + toasts());
    // naranja como relleno de un carrusel con foto (desde el ordenador): entra al final sin preguntar
    await M.addFiles([await foto('u7-c-relleno.jpg')], 'r5');
    ok(!repeVentana(), 'la naranja soltada en un carrusel con foto preguntó por repetida');
    await hasta(() => slot('r5').photos.length === 2, 3000, 'la naranja como relleno de r5');
    ok(toastCon(/^Ya usada como relleno · Carrusel 1\.1 · 3 nov$/), 'sin el aviso ligero en r5: ' + toasts());
    // desde la bandeja a una con foto: sale «Sustituir / Añadir» y el aviso ligero sigue encima
    qa('.toasts .toast').forEach(t => t.remove());
    M._test.addToSlot('r5', [id('f-relleno')]);
    await hasta(() => dialogo() && dialogo().dataset.dlg === 'addmode', 3000, '«Sustituir / Añadir»');
    ok(toastCon(/^Ya usada como relleno · Carrusel 1\.1 · 3 nov$/), 'el aviso ligero no sigue sobre «Sustituir / Añadir»: ' + toasts());
    q('.detail[data-dlg="addmode"] [data-act="addmode"][data-m="add"]').click();
    await hasta(() => slot('r5').photos.length === 3, 3000, 'añadida a r5');
    // azul: la ventana de siempre
    M._test.addToSlot('r3', [id('a-portada')]);
    let d = await hasta(repeVentana, 3000, 'la ventana con la azul');
    ok(/Ya usada este mes/.test(d.textContent), 'la ventana de la azul: ' + d.textContent);
    d.querySelector('.card > .x').click(); await espera(30);   // sin «Cancelar»: la × (D-155)
    igual(slot('r3').photos.length, 0, 'la × dejó entrar la azul');
    // naranja que ya va en esta misma publicación: la ventana
    M._test.addToSlot('r1', [id('e-relleno')]);
    d = await hasta(repeVentana, 3000, 'la ventana en la misma publicación');
    ok(/Ya usada en este post/.test(d.textContent), 'la ventana en la misma publicación: ' + d.textContent);
    M._in.closeDetail(); await espera(30);
    // naranja que va también en una historia: la ventana
    M._test.addToSlot('r4', [id('d-historia')]);
    d = await hasta(repeVentana, 3000, 'la ventana con la de la historia');
    M._in.closeDetail(); await espera(30);
    igual(slot('r4').photos.length, 0, 'la de la historia entró sin preguntar');
    // un lote: dos naranjas, una azul y una sin usar → un solo aviso y la lista solo con la azul
    const [nueva] = await M.addFiles([await foto('u7-h-nueva.jpg')]);
    M._test.addToSlot('r6', [nueva, id('e-relleno'), id('f-relleno'), id('a-portada')]);
    d = await hasta(repeVentana, 3000, 'la lista del lote');
    igual(qa('.detail[data-dlg="repe"] .repl li b').map(b => b.textContent), ['u7-a-portada.jpg'], 'la lista lleva solo las demás');
    ok(!toastCon(/^2 fotos ya usadas como relleno$/), 'el aviso salió antes de decidir');
    d.querySelector('[data-act="repe"][data-m="saltar"]').click();
    await hasta(() => slot('r6').photos.length === 3, 3000, 'las naranjas y la nueva entran, la azul no');
    ok(toastCon(/^2 fotos ya usadas como relleno$/), 'sin el aviso del lote: ' + toasts());
    // lote con una sola naranja y una azul, «Usar todas»: el aviso la nombra
    M._test.addToSlot('r7', [id('e-relleno'), id('a-portada')]);
    d = await hasta(repeVentana, 3000, 'la lista del segundo lote');
    d.querySelector('[data-act="repe"][data-m="usar"]').click();
    await hasta(() => slot('r7').photos.length === 2, 3000, 'las dos en r7');
    ok(toastCon(/^1 foto ya usada como relleno: u7-e-relleno\.jpg · Carrusel 1\.6 · 8 nov$/), 'el aviso de una en un lote (decide el uso más tardío, como el título de la bandeja): ' + toasts());
    // «Cancelar» en un lote: no entra nada y no hay aviso
    qa('.toasts .toast').forEach(t => t.remove());
    M._test.addToSlot('r3', [id('f-relleno'), id('a-portada')]);
    d = await hasta(repeVentana, 3000, 'la lista del tercer lote');
    d.querySelector('[data-act="close"]').click(); await espera(60);
    igual(slot('r3').photos.length, 0, 'Cancelar dejó entrar la naranja');
    ok(!toastCon(/relleno/), 'con Cancelar salió el aviso ligero');
  });

  prueba('U8', 'Mesa: usada solo como relleno hace 3 meses o más (sin marca): la ventana de siempre; en un hueco del feed una naranja entra sin preguntar (D-127, D-049)', async () => {
    await abrirMes([pub(9, 'Carrusel', 5, U_AGO)], U_AGO);
    await poner(`r9-${U_AGO}`, [await foto('u8-a-ago.jpg'), await foto('u8-b-ago.jpg')]); await M.flush();
    await abrirMes([pub(1, 'Carrusel'), pub(2)], MES);
    const fs = await poner('r1', [await foto('u8-c-portada.jpg'), await foto('u8-d-relleno.jpg')]); await M.flush();
    await uEsperaMarcas({ 'u8-b-ago.jpg': '', 'u8-d-relleno.jpg': 'r' }, 'las marcas');
    const p = M.addFiles([await foto('u8-b-ago.jpg')], 'r2');
    const d = await hasta(repeVentana, 4000, 'la ventana con la de agosto');
    ok(/agosto/i.test(d.textContent), 'la ventana no dice su uso: ' + d.textContent);
    d.querySelector('[data-act="close"]').click(); await p;
    // en un hueco del feed (D-049): la naranja entra sin preguntar
    await huecoMas(); await espera(30);
    const f = fs.find(x => M.files[x].name === 'u8-d-relleno.jpg');
    let hecho = false; M._test.setPreview(0, f).then(() => { hecho = true; });
    await hasta(() => hecho || repeVentana(), 4000, 'la portada del hueco');
    if (repeVentana()) M._in.closeDetail();
    ok(hecho, 'la naranja en un hueco preguntó');
    ok(toastCon(/^Ya usada como relleno · Carrusel 1\.1 · 3 nov$/), 'sin el aviso ligero en el hueco: ' + toasts());
  });

  prueba('U9', 'Editor: una foto naranja entra en la diapositiva sin preguntar, con el aviso ligero; una azul pregunta; una que ya va en este post pregunta (D-127, D-122)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    const fs = await poner('r1', [await foto('u9-a-portada.jpg'), await foto('u9-b-relleno.jpg')]);
    await poner('r2', [await foto('u9-c-portada2.jpg'), await foto('u9-d-otra2.jpg')]);
    await M.flush();
    const id = n => fs.find(f => M.files[f].name === `u9-${n}.jpg`);
    await abrirEditor('r2', 1);
    accion('tr-add', { f: id('b-relleno') });
    await hasta(() => compDe(1).els.some(e => e.t === 'foto' && M.files[e.src] && M.files[e.src].name === 'u9-b-relleno.jpg'), 4000, 'la naranja en la diapositiva');
    ok(!preguntaEditor(), 'la naranja preguntó en el editor');
    ok(toastCon(/^Ya usada como relleno · Carrusel 1\.1 · 3 nov$/), 'sin el aviso ligero en el editor: ' + toasts());
    accion('tr-add', { f: id('a-portada') });
    await hasta(preguntaEditor, 3000, 'la pregunta con la azul');
    ok(/Ya usada este mes/.test(ed().ask.textContent), 'la pregunta de la azul: ' + ed().ask.textContent);
    ed().ask.querySelector('[data-ask="seguir"]').click(); await espera(30);
    accion('tr-add', { f: id('b-relleno') });   // ya va en la diapositiva 2 de este post
    await hasta(preguntaEditor, 3000, 'la pregunta con la que ya va en este post');
    ok(/Ya usada en (esta diapositiva|este post)/.test(ed().ask.textContent), 'la pregunta de la de este post: ' + ed().ask.textContent);
    ed().ask.querySelector('[data-ask="seguir"]').click(); await espera(30);
    await cerrarEd();
  });

  // ---------- ← → en el diseñador (mesa 3.96, diseño 1.15, D-125) ----------
  prueba('D27', 'En el diseñador ← → pasan a la diapositiva anterior y siguiente, como ↑ ↓; no escribiendo, en un conmutador, en la barra del velo ni con modificadores (D-125)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d27a.jpg', 1080, 1350), await foto('d27b.jpg', 1080, 1350), await foto('d27c.jpg', 1080, 1350)], textos('D27', 'Portada', 'Ficha', 'Otra'), false);
      const r = await M.diseno.abrir('r1'); ok(!r || !r.error, 'no abrió el diseñador: ' + json(r));
      await dzAbierto();
      const dia = () => M.diseno.abierto().diapositiva;
      igual(dia(), 1, 'no abrió en la primera');
      tecla('ArrowLeft'); igual(dia(), 1, '← en la primera la movió');
      tecla('ArrowRight'); igual(dia(), 2, '→ no pasó a la siguiente');
      tecla('ArrowRight'); igual(dia(), 3, '→ no pasó a la tercera');
      tecla('ArrowRight'); igual(dia(), 3, '→ en la última la movió');
      tecla('ArrowLeft'); igual(dia(), 2, '← no volvió a la anterior');
      for (const m of [{ meta: true }, { ctrl: true }, { alt: true }, { shift: true }]) { tecla('ArrowRight', m); igual(dia(), 2, '→ con modificador ' + json(m)); }
      const en = sel => { const el = q(sel); ok(el, 'sin ' + sel); el.focus(); return el; };
      tecla('ArrowRight', { en: en('.dz textarea[data-f="titulo"]') }); igual(dia(), 2, '→ escribiendo el título');
      tecla('ArrowLeft', { en: en('.dz .seg button') }); igual(dia(), 2, '← en un conmutador');
      const vr = q('.dz .dz-velor'); if (vr) { tecla('ArrowRight', { en: en('.dz .dz-velor') }); igual(dia(), 2, '→ en la barra del velo'); }
      D.activeElement.blur();
      tecla('ArrowDown'); igual(dia(), 3, '↓ dejó de funcionar');
      tecla('ArrowUp'); igual(dia(), 2, '↑ dejó de funcionar');
      await dzCerrar();
    });
  });

  // ---------- la diapositiva final, siempre la última y con su regla del kit (mesa 3.99, diseño 1.16, D-128) ----------
  const dzSlides = id => slot(id).design.slides.map(x => [x.tipo, x.ov || {}]);
  prueba('D28', 'Al volver a cargar los textos con más o menos diapositivas, el ajuste de la final va a la final nueva y ninguna ficha lo hereda; una final que no es la última, o dos, no se cargan (D-128)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d28a.jpg', 1080, 1350), await foto('d28b.jpg', 1080, 1350), await foto('d28c.jpg', 1080, 1350)], [{ tipo: 'portada', titulo: 'Portada D28' }, { tipo: 'ficha', titulo: 'Ficha D28' }, { tipo: 'final', titulo: 'Final D28' }], false);
      const d = M._in.slot('r1').design; d.slides[1].ov = { velo: 0.3 }; d.slides[2].ov = { lugar: 'centro', alinear: 'centro' }; M._in.changed();
      let c = await M.diseno.cargar('r1', { slides: [{ tipo: 'portada', titulo: 'Portada D28' }, { tipo: 'ficha', titulo: 'Ficha D28' }, { tipo: 'ficha', titulo: 'Nueva D28' }, { tipo: 'final', titulo: 'Final D28' }] });
      ok(c && !c.error, 'cargar() falló: ' + json(c));
      igual(dzSlides('r1'), [['portada', {}], ['ficha', { velo: 0.3 }], ['ficha', {}], ['final', { lugar: 'centro', alinear: 'centro' }]], 'al añadir una ficha');
      ok(slot('r1').design.slides[2].src && M.files[slot('r1').design.slides[2].src].name === 'd28c.jpg', 'la ficha nueva no tomó la foto libre');
      c = await M.diseno.cargar('r1', { slides: [{ tipo: 'portada', titulo: 'Portada D28' }, { tipo: 'ficha', titulo: 'Ficha D28' }, { tipo: 'final', titulo: 'Final D28' }] });
      ok(c && !c.error, 'cargar() con una menos falló: ' + json(c));
      igual(dzSlides('r1'), [['portada', {}], ['ficha', { velo: 0.3 }], ['final', { lugar: 'centro', alinear: 'centro' }]], 'al quitar una ficha');
      const antes = json(slot('r1').design.slides);
      for (const l of [[{ tipo: 'portada', titulo: 'P' }, { tipo: 'final', titulo: 'F' }, { tipo: 'ficha', titulo: 'X' }], [{ tipo: 'portada', titulo: 'P' }, { tipo: 'final', titulo: 'F' }, { tipo: 'final', titulo: 'G' }]]) {
        const e = await M.diseno.cargar('r1', { slides: l });
        igual(e && e.error, 'La diapositiva final va la última, y solo puede haber una.', 'el error con ' + l.map(x => x.tipo).join(', '));
      }
      igual(json(slot('r1').design.slides), antes, 'un cargar() rechazado cambió el diseño');
    });
  });

  prueba('D29', 'En el diseñador la final no sale de la última: ▲ en ella y ▼ en la de delante no la mueven; borrada, añadir otra y «Deshacer» la devuelve la última (D-128)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await conKitPrueba(async () => {
      await disenada('r1', [await foto('d29a.jpg', 1080, 1350), await foto('d29b.jpg', 1080, 1350), await foto('d29c.jpg', 1080, 1350)], [{ tipo: 'portada', titulo: 'Portada D29' }, { tipo: 'ficha', titulo: 'Ficha D29' }, { tipo: 'ficha', titulo: 'Otra D29' }, { tipo: 'final', titulo: 'Final D29' }], false);
      const r = await M.diseno.abrir('r1'); ok(!r || !r.error, 'no abrió: ' + json(r));
      await dzAbierto();
      const tipos = () => slot('r1').design.slides.map(x => x.tipo).join(',');
      igual(tipos(), 'portada,ficha,ficha,final', 'de partida');
      q('.dz [data-dz="up"][data-i="3"]').click(); await espera(30);
      igual(tipos(), 'portada,ficha,ficha,final', '▲ movió la final');
      ok(toastCon(/^La diapositiva final va siempre la última\.$/), 'sin aviso al subir la final');
      q('.dz [data-dz="down"][data-i="2"]').click(); await espera(30);
      igual(tipos(), 'portada,ficha,ficha,final', '▼ puso una ficha detrás de la final');
      q('.dz [data-dz="up"][data-i="2"]').click(); await espera(30);
      igual(slot('r1').design.slides.map(x => x.titulo), ['Portada D29', 'Otra D29', 'Ficha D29', 'Final D29'], 'mover dos fichas dejó de funcionar');
      // borrar la final, añadir una ficha al final y «Deshacer»: vuelve la última
      q('.dz [data-dz="del"][data-i="3"]').click(); await espera(30);
      igual(tipos(), 'portada,ficha,ficha', 'no se quitó la final');
      const t = [...qa('.toasts .toast')].find(x => /Diapositiva 4/.test(x.textContent)); ok(t, 'sin el aviso con «Deshacer»');
      M.diseno.abierto(); q('.dz .dz-it[data-i="2"]').click(); await espera(30);
      q('.dz [data-dz="add"]').click(); await espera(30);
      igual(tipos(), 'portada,ficha,ficha,ficha', 'no se añadió la ficha');
      t.querySelector('button').click(); await espera(60);
      igual(tipos(), 'portada,ficha,ficha,ficha,final', '«Deshacer» no devolvió la final la última');
      // con la final elegida, «+ Diapositiva» la pone delante de ella
      q('.dz .dz-it[data-i="4"]').click(); await espera(30); q('.dz [data-dz="add"]').click(); await espera(30);
      igual(tipos(), 'portada,ficha,ficha,ficha,ficha,final', '«+ Diapositiva» con la final elegida');
      await dzCerrar();
    });
  });

  prueba('D30', 'El kit con la pieza final centrada: la final va en el medio y centrada, también al añadir diapositivas, y las fichas siguen con su regla (D-128)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    const ff = `kit-${CLIENTE}-final`;
    await conKitPrueba(async () => {
      try {
        await disenada('r1', [await foto('d30a.jpg', 1080, 1350), await foto('d30b.jpg', 1080, 1350), await foto('d30c.jpg', 1080, 1350)], [{ tipo: 'portada', titulo: 'Portada D30' }, { tipo: 'ficha', titulo: 'Ficha D30', texto: 'Un texto corto.' }, { tipo: 'final', titulo: 'Final D30', entradilla: 'Una entradilla.' }], false);
        const [fin] = await M.addFiles([await foto('d30-final.jpg', 1080, 1350)]);
        const fx = await M.diseno.fijarFinal(CLIENTE, fin); ok(fx && fx.ok, 'fijarFinal() falló: ' + json(fx));
        let v = await M.diseno.ver('r1', 3); ok(v && !v.error, 'ver() falló: ' + json(v));
        igual([v.decision.lugar, v.decision.alinear], ['centro', 'centro'], 'la final no va centrada');
        const mid = (v.bloque.y + v.bloque.h / 2) / v.h; ok(mid > 0.3 && mid < 0.7, 'el bloque de la final no va en el medio: ' + json(v.bloque));
        const c = await M.diseno.cargar('r1', { slides: [{ tipo: 'portada', titulo: 'Portada D30' }, { tipo: 'ficha', titulo: 'Ficha D30', texto: 'Un texto corto.' }, { tipo: 'ficha', titulo: 'Nueva D30', texto: 'Otro texto.' }, { tipo: 'final', titulo: 'Final D30', entradilla: 'Una entradilla.' }] });
        ok(c && !c.error, 'cargar() falló: ' + json(c));
        v = await M.diseno.ver('r1', 4); igual([v.decision.lugar, v.decision.alinear], ['centro', 'centro'], 'la final nueva no va centrada');
        const f3 = await M.diseno.ver('r1', 3); ok(f3.decision.lugar !== 'centro' && f3.decision.alinear !== 'centro', 'la ficha que ocupa el sitio de la final se centró: ' + json(f3.decision));
        igual(slot('r1').design.slides[3].ov, {}, 'la final lleva un ajuste suyo');
      } finally {
        await M._in.editarCliente(CLIENTE, c => { if (c.kit) { delete c.kit.final; if (!Object.keys(c.kit).length) delete c.kit; } return c; });
        await M._in.idbDel('files', ff).catch(() => {}); delete M.files[ff];
      }
    }, 'kamaya');
  });

  // ---------- el nombre del carrusel frente a su portada (mesa 4.00, D-129) ----------
  prueba('D31', 'Si el nombre del carrusel (el pie) lleva una palabra o una cifra que la portada no lleva, cargar() y «Revisar» avisan sin bloquear; un nombre corto que cabe en la portada, las contracciones del inglés y las mayúsculas o tildes no cuentan (D-129)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2, 'Carrusel')]);
    await conKitPrueba(async () => {
      await poner('r1', [await foto('d31a.jpg', 1080, 1350), await foto('d31b.jpg', 1080, 1350)]);
      await poner('r2', [await foto('d31c.jpg', 1080, 1350), await foto('d31d.jpg', 1080, 1350)]);
      const dos = titulo => [{ tipo: 'portada', titulo }, { tipo: 'ficha', titulo: 'Ficha D31' }];
      let c = await M.diseno.cargar('r1', { slides: dos('El Nido<br>a las 9:30'), serie: 'El Nido a las 6:40' });
      ok(c && !c.error, 'cargar() falló: ' + json(c));
      igual(c.avisos, ['El nombre del carrusel («El Nido a las 6:40», en el pie) no cuadra con la portada («El Nido a las 9:30»): no lleva «6:40».'], 'el aviso de cargar()');
      let r = await M.revisar({ slots: ['r1'] });
      const pt = (r.puntos || []).filter(x => x.tipo === 'nombre');
      igual(pt.map(x => [x.slotId, x.bloquea, x.texto]), [['r1', false, 'el nombre del carrusel («El Nido a las 6:40», en el pie) no cuadra con la portada («El Nido a las 9:30»): no lleva «6:40»']], 'el punto de «Revisar»');
      // sin serie al volver a cargar, el aviso dice cómo cambiarlo
      c = await M.diseno.cargar('r1', { slides: dos('El Nido a las 9:30') });
      ok((c.avisos || []).some(a => a.endsWith('Si cambió, pásalo en `serie`.')), 'sin serie, el aviso no dice cómo cambiarlo: ' + json(c.avisos));
      // con el nombre al día, nada
      c = await M.diseno.cargar('r1', { slides: dos('El Nido a las 9:30'), serie: 'EL NIDO A LAS 9:30' });
      ok(!c.avisos, 'avisa con el nombre al día: ' + json(c.avisos));
      // un nombre corto que cabe en la portada, contracciones y tildes: nada
      for (const [portada, serie] of [['Lo famoso de Filipinas,<br>con nuestra nota', 'Lo famoso, con nuestra nota'], ['How we’d plan<br>a proposal in Palawan', 'How we would plan a proposal in Palawan'], ['You’re already late for Christmas', 'You are already late for Christmas'], ['Qué ver en Bohol', 'QUE VER EN BOHOL']]) {
        c = await M.diseno.cargar('r2', { slides: dos(portada), serie });
        ok(!c.avisos, `avisa con «${serie}» y «${portada}»: ` + json(c.avisos));
      }
      r = await M.revisar({ slots: ['r1', 'r2'] });
      igual((r.puntos || []).filter(x => x.tipo === 'nombre').length, 0, 'quedan puntos de nombre');
    });
  });

  // ---------- ubicaciones de las publicaciones (mesa 3.95, D-124) ----------
  // lugares de prueba: los ids no son de ninguna página de verdad
  const LUG = { a: { nombre: 'Lugar Alfa', locationId: '100000000000001' }, b: { nombre: 'Lugar Gamma', locationId: '100000000000002' }, c: { nombre: 'Lugar Beta', locationId: '100000000000003' } };
  const ubSel = () => q('.detail .ubsel');
  async function ubVentana(id) { M._in.openDetail(id, 0); return hasta(() => ubSel(), 3000, 'el desplegable «Ubicación»'); }
  const ubNombres = sel => [...sel.options].map(o => o.textContent);
  async function ubElegir(sel, nombre) {
    const o = [...sel.options].find(x => x.textContent === nombre); ok(o, `«${nombre}» no está en el desplegable: ` + json(ubNombres(sel)));
    sel.value = o.value; sel.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(30);
  }
  const ubDe = id => { const p = M.plan().find(x => x.slotId === id); ok(p, `${id} no está en plan()`); return p.ubicacion || null; };
  const centroY = el => { const r = el.getBoundingClientRect(); return (r.top + r.bottom) / 2; };

  prueba('L1', 'Las listas de ubicaciones las carga Claude con MESA.ubicaciones: cada lugar una sola vez en el catálogo aunque lo compartan dos clientes; todo o nada si una está mal; una compartida se corrige en un solo sitio (D-124)', async () => {
    await tablero([pub(1)]);
    ok(M.ubicaciones && typeof M.ubicaciones.cargar === 'function', 'no hay MESA.ubicaciones.cargar');
    let r = await M.ubicaciones.cargar(CLIENTE, [LUG.a, LUG.b]);
    ok(r.ok, 'cargar: ' + json(r));
    igual(r.lista.map(x => [x.nombre, x.nueva]), [['Lugar Alfa', true], ['Lugar Gamma', true]], 'la lista del primer cliente');
    await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
    r = await M.ubicaciones.cargar(CLIENTE2, [{ ...LUG.b }, LUG.c]);
    ok(r.ok, 'cargar el segundo: ' + json(r));
    igual(r.lista.map(x => x.nueva), [false, true], 'la compartida se creó otra vez');
    const cat = M.ubicaciones.ver().catalogo;
    igual(cat.map(u => [u.nombre, u.locationId, u.clientes.slice().sort()]), [['Lugar Alfa', LUG.a.locationId, [CLIENTE]], ['Lugar Beta', LUG.c.locationId, [CLIENTE2]], ['Lugar Gamma', LUG.b.locationId, [CLIENTE, CLIENTE2].sort()]], 'el catálogo');
    igual(M.ubicaciones.ver(CLIENTE2).map(u => u.nombre), ['Lugar Beta', 'Lugar Gamma'], 'la lista del segundo, por nombre');
    // todo o nada
    r = await M.ubicaciones.cargar(CLIENTE, [LUG.a, { nombre: 'Lugar Delta', locationId: 'lugar-delta' }]);
    ok(r.error && r.problemas.length === 1 && r.problemas[0].i === 1, 'un id que no es numérico: ' + json(r));
    r = await M.ubicaciones.cargar(CLIENTE, [LUG.a, { nombre: 'Gamma', locationId: LUG.b.locationId }]);
    ok(r.error && /ya está en el catálogo como «Lugar Gamma»/.test(r.problemas[0].error), 'otro nombre para un lugar del catálogo: ' + json(r));
    r = await M.ubicaciones.cargar(CLIENTE, [{ nombre: 'lugar alfa', locationId: '100000000000009' }]);
    ok(r.error && /ya se llama «Lugar Alfa»/.test(r.problemas[0].error), 'el nombre de otro lugar: ' + json(r));
    igual(M.ubicaciones.ver(CLIENTE).map(u => u.nombre), ['Lugar Alfa', 'Lugar Gamma'], 'una carga con problemas cambió la lista');
    igual(M.ubicaciones.ver().catalogo.length, 3, 'una carga con problemas tocó el catálogo');
    // corregir la compartida: un solo sitio, los dos clientes la ven cambiada
    const gam = cat.find(u => u.nombre === 'Lugar Gamma').id;
    r = await M.ubicaciones.corregir(gam, { nombre: 'Lugar Gamma (mirador)', locationId: '100000000000022' });
    ok(r.ok, 'corregir: ' + json(r));
    const v = { id: gam, nombre: 'Lugar Gamma (mirador)', locationId: '100000000000022' };
    igual([CLIENTE, CLIENTE2].map(c => M.ubicaciones.ver(c).find(u => u.id === gam)), [v, v], 'la corregida en los dos clientes');
    igual((await M._in.idbAll('ubicaciones')).length, 3, 'el catálogo guardado');
  });

  prueba('L2', 'Desplegable «Ubicación» en la ventana: sola en su fila, arriba de los campos y encima de «Contexto» (D-142; antes, a la derecha de «Editar …», D-124); vacío al principio y solo con los nombres de su cliente; un reel sin portada lo lleva solo en ese sitio; sin lista sale vacío y su única entrada dice «Crear lista de ubicaciones» (D-124)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel'), pub(3, 'Reel')]);
    await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
    ok((await M.ubicaciones.cargar(CLIENTE, [LUG.b, LUG.a])).ok, 'cargar');
    ok((await M.ubicaciones.cargar(CLIENTE2, [LUG.c])).ok, 'cargar el otro');
    for (const [id, boton] of [['r1', 'Editar foto'], ['r2', 'Editar diapositivas']]) {
      const sel = await ubVentana(id), fila = sel.parentElement, b = q('.detail .phead [data-act="editar"]');
      ok(fila.matches('.pdz') && !fila.querySelector('[data-act="editar"]'), `${id}: no va sola en su fila`);
      ok(b && b.getAttribute('aria-label') === boton, `${id}: sin «${boton}» (EDITAR) en la cabecera`);
      const hijos = [...q('.detail .pright').children];
      ok(hijos[0] === fila && hijos.indexOf(fila) < hijos.indexOf(q('.detail .pright label.nlab')), `${id}: no va arriba de los campos, encima de «Contexto»`);
      igual(ubNombres(sel), ['Sin ubicación', 'Lugar Alfa', 'Lugar Gamma'], `${id}: las opciones`);
      igual(sel.value, '', `${id}: no empieza vacío`);
      const html = q('.detail').innerHTML;
      ok(![LUG.a, LUG.b, LUG.c].some(u => html.includes(u.locationId)), `${id}: el id de Facebook está en la ventana`);
      M._in.closeDetail();
    }
    const sel = await ubVentana('r3');
    ok(!q('.detail [data-act="editar"]'), 'el reel sin portada tiene «Editar portada»');
    ok(sel.parentElement.matches('.pdz') && [...sel.parentElement.children].filter(c => !(M.controles && c === M.controles.gemelo(sel))).length === 1, 'el reel sin portada no lo lleva solo en su fila');   // desde la 4.04 con su desplegable de la mesa al lado (D-135)
    M._in.closeDetail();
    await M._test.ubBorrar();
    const vacio = await ubVentana('r1');
    igual(ubNombres(vacio), ['Sin ubicación', 'Crear lista de ubicaciones'], 'sin lista: vacío y el aviso de crearla');
    igual([...vacio.options].map(o => o.disabled), [false, true], 'sin lista: el aviso no se elige');
    igual(vacio.value, '', 'sin lista: no está vacío');
  });

  prueba('L3', 'Elegir la ubicación es un paso de ⌘Z (también con el foco en el desplegable); se guarda, sigue al volver a abrir el mes y MESA.plan() da su nombre y su id de Facebook; «Sin ubicación» la quita; el estado no cambia (D-124)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    ok((await M.ubicaciones.cargar(CLIENTE, [LUG.a, LUG.b])).ok, 'cargar');
    await poner('r1', [await foto('l3.jpg')]);
    M.loadCaptions([{ slotId: 'r1', options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]);
    M._test.setSlot('r1', { caption: { ...slot('r1').caption, pick: 0 } });
    igual(M.setEstado('r1', 'aprobado')[0].estado, 'aprobado', 'no se aprobó');
    await M.flush();
    const h0 = M._test.hist().undo;
    await ubElegir(await ubVentana('r1'), 'Lugar Alfa');
    await M.flush();
    igual(ubDe('r1'), { nombre: 'Lugar Alfa', locationId: LUG.a.locationId }, 'plan() tras elegirla');
    igual(M._test.hist().undo, h0 + 1, 'elegirla no es un paso de ⌘Z');
    igual(M._in.estadoDe(slot('r1')), 'aprobado', 'elegirla cambió el estado');
    M._test.undo();
    igual(ubDe('r1'), null, '⌘Z no la quitó');
    await hasta(() => ubSel() && ubSel().value === '', 3000, 'el desplegable vacío tras ⌘Z');
    M._test.redo();
    igual(ubDe('r1') && ubDe('r1').nombre, 'Lugar Alfa', '⇧⌘Z no la devolvió');
    await hasta(() => ubSel() && ubSel().selectedOptions[0].textContent === 'Lugar Alfa', 3000, 'el desplegable tras ⇧⌘Z');
    ubSel().focus(); tecla('z', { meta: true, en: ubSel() });
    await hasta(() => !slot('r1').ubicacion, 3000, '⌘Z con el foco en el desplegable');
    tecla('z', { meta: true, shift: true, en: ubSel() || D.body });
    await hasta(() => slot('r1').ubicacion, 3000, '⇧⌘Z con el foco en el desplegable');
    await M.flush();
    M._in.closeDetail();
    await M.open(`${CLIENTE}-${MES}`);
    igual(ubDe('r1'), { nombre: 'Lugar Alfa', locationId: LUG.a.locationId }, 'al volver a abrir el mes');
    igual((await ubVentana('r1')).selectedOptions[0].textContent, 'Lugar Alfa', 'elegida en la ventana al volver');
    await ubElegir(ubSel(), 'Sin ubicación');
    igual(ubDe('r1'), null, '«Sin ubicación» no la quitó');
    ok(!('ubicacion' in slot('r1')), 'quedó el campo en la publicación');
  });

  prueba('L4', 'En una collab el desplegable junta las listas de los dos clientes, sin repetir, y la ubicación elegida pasa al tablero del otro cliente, como la foto y la fecha (D-124, D-008)', async () => {
    await limpiar();
    const col = { id: 'colab-l4', name: 'COLLAB Foto 1', type: 'Foto', date: `${MES}-05T12:00:00.000+01:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col, pub(1)], past: [], force: true });
    igual(M._test.shared('colab-l4').length, 1, 'la collab no quedó enlazada');
    ok((await M.ubicaciones.cargar(CLIENTE, [LUG.a, LUG.b])).ok, 'cargar');
    ok((await M.ubicaciones.cargar(CLIENTE2, [LUG.b, LUG.c])).ok, 'cargar el otro');
    igual(ubNombres(await ubVentana('colab-l4')), ['Sin ubicación', 'Lugar Alfa', 'Lugar Beta', 'Lugar Gamma'], 'las dos listas juntas, sin repetir');
    M._in.closeDetail();
    igual(ubNombres(await ubVentana('r1')), ['Sin ubicación', 'Lugar Alfa', 'Lugar Gamma'], 'una publicación que no es collab lleva solo las de su cliente');
    M._in.closeDetail();
    await ubElegir(await ubVentana('colab-l4'), 'Lugar Beta');
    await M.flush();
    const beta = M.ubicaciones.ver(CLIENTE2).find(u => u.nombre === 'Lugar Beta').id;
    await hasta(async () => { const r = await M._in.idbGet('boards', `${CLIENTE2}-${MES}`); return r && r.slots.find(s => s.id === 'colab-l4').ubicacion === beta; }, 4000, 'que la ubicación llegue al tablero del otro cliente');
    M._in.closeDetail();
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    igual(slot('colab-l4').ubicacion, beta, 'al abrir el tablero del otro cliente');
    igual((await ubVentana('colab-l4')).selectedOptions[0].textContent, 'Lugar Beta', 'elegida en la ventana del otro cliente');
  });

  prueba('L5', '«⇅ Exportar» (archivo v10) lleva el catálogo, la lista de cada cliente y la ubicación de cada publicación, e «Importar» los devuelve; una corrección más nueva llega y una más vieja no la pisa; un archivo v9 entra; IndexedDB 12 (D-124, D-017, D-060)', async () => {
    await tablero([pub(1)]);
    ok((await M.ubicaciones.cargar(CLIENTE, [LUG.a, LUG.b])).ok, 'cargar');
    await ubElegir(await ubVentana('r1'), 'Lugar Gamma'); M._in.closeDetail();
    await M.flush();
    const key = `${CLIENTE}-${MES}`;
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    igual(d.v, V_ARCHIVO, 'la versión del archivo');
    igual((d.ubicaciones || []).map(u => [u.nombre, u.locationId]).sort(), [['Lugar Alfa', LUG.a.locationId], ['Lugar Gamma', LUG.b.locationId]], 'el catálogo en el archivo');
    const gam = d.ubicaciones.find(u => u.nombre === 'Lugar Gamma').id;
    igual((d.clients.find(c => c.id === CLIENTE).ubicaciones || []).length, 2, 'la lista del cliente en el archivo');
    igual(d.boards.find(b => b.key === key).slots.find(s => s.id === 'r1').ubicacion, gam, 'la ubicación de la publicación en el archivo');
    await sinMes(key); await M._test.ubBorrar();
    igual(M.ubicaciones.ver(CLIENTE), [], 'quedó la lista');
    let r = await M.importData(d, { confirm: false });
    ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(key);
    igual(M.ubicaciones.ver(CLIENTE).map(u => u.nombre), ['Lugar Alfa', 'Lugar Gamma'], 'la lista importada');
    igual(slot('r1').ubicacion, gam, 'la ubicación importada de la publicación');
    igual((await ubVentana('r1')).selectedOptions[0].textContent, 'Lugar Gamma', 'elegida en la ventana tras importar');
    M._in.closeDetail();
    const d2 = JSON.parse(json(d)), u2 = d2.ubicaciones.find(u => u.id === gam);
    u2.nombre = 'Lugar Gamma (mirador)'; u2.at = new Date(Date.now() + 60000).toISOString();
    r = await M.importData(d2, { confirm: false }); ok(r && !r.error, 'importar la corrección: ' + json(r));
    igual(M.ubicaciones.ver(CLIENTE).find(u => u.id === gam).nombre, 'Lugar Gamma (mirador)', 'la corrección más nueva no llegó');
    r = await M.importData(d, { confirm: false }); ok(r && !r.error, 'importar el archivo viejo: ' + json(r));
    igual(M.ubicaciones.ver(CLIENTE).find(u => u.id === gam).nombre, 'Lugar Gamma (mirador)', 'una más vieja la pisó');
    const v9 = JSON.parse(json(d)); v9.v = 9; delete v9.ubicaciones;
    v9.clients.forEach(c => { delete c.ubicaciones; delete c.ubicacionesAt; }); v9.boards.forEach(b => b.slots.forEach(s => { delete s.ubicacion; }));
    await sinMes(key);
    r = await M.importData(v9, { confirm: false }); ok(r && !r.error, 'el archivo v9 no se importó: ' + json(r));
    const dbs = W.indexedDB.databases ? await W.indexedDB.databases() : [];
    if (dbs.length) igual((dbs.find(x => x.name === 'mesa-feed') || {}).version, V_IDB, 'la versión de IndexedDB');
  });

  prueba('L6', 'Una ubicación quitada de la lista se queda en la publicación que la tiene y sigue elegida en su ventana hasta cambiarla; corregirla cambia el dato que da plan() (D-124)', async () => {
    await tablero([pub(1)]);
    ok((await M.ubicaciones.cargar(CLIENTE, [LUG.a, LUG.b])).ok, 'cargar');
    await poner('r1', [await foto('l6.jpg')]);
    await ubElegir(await ubVentana('r1'), 'Lugar Alfa'); M._in.closeDetail(); await M.flush();
    const r = await M.ubicaciones.cargar(CLIENTE, [LUG.b]);
    ok(r.ok, 'cargar sin ella: ' + json(r));
    igual(r.quitadas.map(x => [x.nombre, x.publicaciones]), [['Lugar Alfa', 1]], 'lo que dice al quitarla');
    igual(ubDe('r1'), { nombre: 'Lugar Alfa', locationId: LUG.a.locationId }, 'la publicación la perdió');
    const sel = await ubVentana('r1');
    igual(ubNombres(sel), ['Sin ubicación', 'Lugar Alfa', 'Lugar Gamma'], 'las opciones con la quitada');
    igual(sel.selectedOptions[0].textContent, 'Lugar Alfa', 'no sigue elegida');
    M._in.closeDetail();
    ok((await M.ubicaciones.corregir(slot('r1').ubicacion, { locationId: '100000000000011' })).ok, 'corregir');
    igual(ubDe('r1').locationId, '100000000000011', 'plan() no da el dato corregido');
    await ubElegir(await ubVentana('r1'), 'Lugar Gamma'); M._in.closeDetail();
    igual(ubNombres(await ubVentana('r1')), ['Sin ubicación', 'Lugar Gamma'], 'la quitada sigue en el desplegable tras cambiarla');
  });

  prueba('L7', 'Cambiar la ubicación de una Foto Programada avisa de que Zernio sigue con la de antes y la cambia; la de una Publicada no se toca: el desplegable está bloqueado (D-124, D-103)', async () => {
    await tablero([pub(1), pub(2), pub(3, 'Reel')]);
    ok((await M.ubicaciones.cargar(CLIENTE, [LUG.a, LUG.b])).ok, 'cargar');
    for (const id of ['r1', 'r2', 'r3']) {
      await poner(id, [await foto(`l7-${id}.jpg`)]);
      M.loadCaptions([{ slotId: id, options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]);
      M._test.setSlot(id, { caption: { ...slot(id).caption, pick: 0 } });
      igual(M.setEstado(id, 'aprobado')[0].estado, 'aprobado', `${id} no se aprobó`);
    }
    igual(M.setEstado('r1', 'programado')[0].estado, 'programado', 'r1 no se programó');
    igual(M.setEstado('r2', 'publicado')[0].estado, 'publicado', 'r2 no se publicó');
    igual(M.setEstado('r3', 'programado')[0].estado, 'programado', 'r3 no se programó');
    await M.flush();
    const avisos = () => qa('.toast').filter(t => /sigue con la ubicación de antes/.test(t.textContent));
    qa('.toast').forEach(t => t.remove());
    await ubElegir(await ubVentana('r1'), 'Lugar Alfa');
    igual(ubDe('r1') && ubDe('r1').nombre, 'Lugar Alfa', 'la Programada no cambió');
    ok(avisos().some(t => t.textContent.includes('Está programada en Zernio, que sigue con la ubicación de antes: pide a Claude que la cambie allí.')), 'sin el aviso de Zernio');
    M._in.closeDetail(); qa('.toast').forEach(t => t.remove());
    await ubElegir(await ubVentana('r3'), 'Lugar Gamma');
    ok(!avisos().length, 'un reel programado avisa de Zernio');
    M._in.closeDetail();
    const sel = await ubVentana('r2');
    ok(sel.disabled, 'el desplegable de la Publicada no está bloqueado');
    sel.value = [...sel.options].find(o => o.textContent === 'Lugar Gamma').value; sel.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(30);
    ok(!slot('r2').ubicacion, 'la Publicada cambió de ubicación');
  });


  // ---------- etiquetas y colaboradores (mesa 4.01, D-130) ----------
  // cuentas de prueba: no son de nadie de verdad y nunca salen de esta copia
  const GEN = [{ usuario: 'zeta.prueba', colaborador: false }, { usuario: '@Alfa_Prueba', colaborador: true }, { usuario: 'beta.prueba', colaborador: true }];
  const perSel = campo => q(`.detail .persel[data-campo="${campo}"]`);
  async function perVentana(id) { M._in.openDetail(id, 0); return hasta(() => q('.detail .pper'), 3000, 'los campos «Etiquetar» y «Colaboradores»'); }
  const perOps = campo => [...perSel(campo).options].map(o => o.textContent);
  const perChips = campo => [...perSel(campo).parentElement.querySelectorAll('.perchip')].map(c => c.firstChild.textContent);
  async function perElegir(campo, usuario) {
    const sel = perSel(campo), o = [...sel.options].find(x => x.textContent === '@' + usuario);
    ok(o, `@${usuario} no está en «${campo}»: ` + json(perOps(campo)));
    sel.value = o.value; sel.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(30);
  }
  async function perQuitar(campo, usuario) {
    const b = perSel(campo).parentElement.querySelector(`[data-act="perquitar"][data-u="${usuario}"]`);
    ok(b, `@${usuario} no tiene × en «${campo}»`); b.click(); await espera(30);
  }
  const perDe = id => { const p = M.plan().find(x => x.slotId === id); ok(p, `${id} no está en plan()`); return { etiquetas: p.etiquetas, colaboradores: p.colaboradores, ...(p.colaboradoresNoValidos ? { noValidos: p.colaboradoresNoValidos } : {}) }; };
  const conContexto = (...ids) => ids.forEach(id => M._test.setSlot(id, { note: 'contexto de prueba' }));   // para que salgan en plan()
  async function aprobada(id) {
    M.loadCaptions([{ slotId: id, options: [{ tone: 'a', text: '1' }, { tone: 'b', text: '2' }, { tone: 'c', text: '3' }] }]);
    M._test.setSlot(id, { caption: { ...slot(id).caption, pick: 0 } });
    igual(M.setEstado(id, 'aprobado')[0].estado, 'aprobado', `${id} no se aprobó`);
  }

  prueba('G1', 'La lista de personas de un cliente la carga Claude con MESA.personas: sin @ y en minúsculas, con si puede ser colaborador; todo o nada si una está mal; ver() da cada persona con sus clientes (D-130)', async () => {
    await tablero([pub(1)]);
    ok(M.personas && typeof M.personas.cargar === 'function', 'no hay MESA.personas.cargar');
    let r = await M.personas.cargar(CLIENTE, GEN);
    ok(r.ok, 'cargar: ' + json(r));
    igual(r.lista, [{ usuario: 'alfa_prueba', colaborador: true }, { usuario: 'beta.prueba', colaborador: true }, { usuario: 'zeta.prueba', colaborador: false }], 'la lista cargada');
    igual(M.personas.ver(CLIENTE).map(p => p.usuario), ['alfa_prueba', 'beta.prueba', 'zeta.prueba'], 'ver(cliente), por orden');
    await M.addClient({ id: CLIENTE2, name: NOMBRE2 });
    ok((await M.personas.cargar(CLIENTE2, [{ usuario: 'beta.prueba', colaborador: true }, { usuario: 'otra.prueba', colaborador: false }])).ok, 'cargar el segundo');
    igual(M.personas.ver().personas.map(p => [p.usuario, p.colaborador, p.clientes.slice().sort()]),
      [['alfa_prueba', true, [CLIENTE]], ['beta.prueba', true, [CLIENTE, CLIENTE2].sort()], ['otra.prueba', false, [CLIENTE2]], ['zeta.prueba', false, [CLIENTE]]], 'ver()');
    // todo o nada
    for (const [mala, que] of [[{ usuario: 'con espacio', colaborador: true }, /no es un usuario/], [{ usuario: 'sin.dato' }, /falta colaborador/], [{ usuario: '@ALFA_prueba', colaborador: false }, /repetido/], [{ usuario: '', colaborador: true }, /falta el usuario/], [{ usuario: 'x'.repeat(31), colaborador: true }, /no es un usuario/]]) {
      r = await M.personas.cargar(CLIENTE, [GEN[1], mala]);
      ok(r.error && r.problemas.length === 1 && r.problemas[0].i === 1 && que.test(r.problemas[0].error), json(mala) + ': ' + json(r));
    }
    igual(M.personas.ver(CLIENTE).length, 3, 'una carga con problemas cambió la lista');
    igual((await M.personas.cargar('no-existe', GEN)).error.startsWith('cliente desconocido'), true, 'un cliente que no existe');
  });

  prueba('G2', '«Etiquetar» y «Colaboradores» en la ventana de Foto, Carrusel y Reel: debajo de la fila de «Editar …» y «Ubicación», encima de «Contexto»; vacíos al principio; los @ por orden; «Colaboradores» solo ofrece los que pueden serlo; sin lista, vacíos con «Crear lista de personas», que no se elige (D-130)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel'), pub(3, 'Reel')]);
    ok((await M.personas.cargar(CLIENTE, GEN)).ok, 'cargar');
    for (const id of ['r1', 'r2', 'r3']) {
      const per = await perVentana(id), hijos = [...q('.detail .pright').children], i = hijos.indexOf(per);
      ok(hijos[i - 1] && hijos[i - 1].matches('.pdz') && hijos[i - 1].querySelector('.ubsel'), `${id}: no va justo debajo de la fila de «Ubicación»`);
      ok(hijos[i + 1] && hijos[i + 1].matches('label.nlab') && /Contexto/.test(hijos[i + 1].textContent), `${id}: no va justo encima de «Contexto»`);
      ok(per.getBoundingClientRect().top >= hijos[i - 1].getBoundingClientRect().bottom - 1, `${id}: no está debajo de la fila`);
      igual(perOps('etiquetas'), ['Etiquetar', '@alfa_prueba', '@beta.prueba', '@zeta.prueba'], `${id}: «Etiquetar»`);
      igual(perOps('colaboradores'), ['Colaboradores', '@alfa_prueba', '@beta.prueba'], `${id}: «Colaboradores»`);
      igual([perSel('etiquetas').value, perSel('colaboradores').value, perChips('etiquetas').length, perChips('colaboradores').length], ['', '', 0, 0], `${id}: no empiezan vacíos`);
      M._in.closeDetail();
    }
    await M._test.perBorrar();
    await perVentana('r1');
    igual([perOps('etiquetas'), perOps('colaboradores')], [['Etiquetar', 'Crear lista de personas'], ['Colaboradores', 'Crear lista de personas']], 'sin lista');
    igual([...perSel('etiquetas').options, ...perSel('colaboradores').options].map(o => o.disabled), [false, true, false, true], 'sin lista: «Crear lista de personas» se elige');
  });

  prueba('G3', 'Elegir y quitar es un paso de ⌘Z; los elegidos salen por orden, una persona puede estar en los dos, se guardan, siguen al volver a abrir el mes y MESA.plan() los da; el estado no cambia (D-130)', async () => {
    await tablero([pub(1)]);
    ok((await M.personas.cargar(CLIENTE, GEN)).ok, 'cargar');
    await poner('r1', [await foto('g3.jpg')]); await aprobada('r1');
    igual(perDe('r1'), { etiquetas: [], colaboradores: [] }, 'plan() sin elegir');
    await M.flush();
    const h0 = M._test.hist().undo;
    await perVentana('r1');
    await perElegir('etiquetas', 'zeta.prueba');
    await perElegir('etiquetas', 'alfa_prueba');
    await perElegir('colaboradores', 'alfa_prueba');
    igual(M._test.hist().undo, h0 + 3, 'cada elección no es un paso de ⌘Z');
    igual([perChips('etiquetas'), perChips('colaboradores')], [['@alfa_prueba', '@zeta.prueba'], ['@alfa_prueba']], 'los elegidos en la ventana');
    igual(perOps('etiquetas'), ['Etiquetar', '@beta.prueba'], '«Etiquetar» ofrece aún los elegidos');
    igual(perOps('colaboradores'), ['Colaboradores', '@beta.prueba'], '«Colaboradores» ofrece aún el elegido');
    ok(D.activeElement === perSel('colaboradores') || (M.controles && D.activeElement === M.controles.gemelo(perSel('colaboradores'))), 'el foco no vuelve a su desplegable');   // desde la 4.04, al de la mesa que lo dibuja (D-135)
    igual(perDe('r1'), { etiquetas: ['alfa_prueba', 'zeta.prueba'], colaboradores: ['alfa_prueba'] }, 'plan()');
    igual(M._in.estadoDe(slot('r1')), 'aprobado', 'elegirlos cambió el estado');
    M._test.undo();
    igual(perDe('r1').colaboradores, [], '⌘Z no quitó el colaborador');
    await hasta(() => perSel('colaboradores') && !perChips('colaboradores').length, 3000, 'la ventana tras ⌘Z');
    M._test.redo();
    await hasta(() => perSel('colaboradores') && perChips('colaboradores').length === 1, 3000, 'la ventana tras ⇧⌘Z');
    await perQuitar('etiquetas', 'zeta.prueba');
    igual(perDe('r1').etiquetas, ['alfa_prueba'], 'la × no lo quitó');
    igual(M._test.hist().undo, h0 + 4, 'quitar no es un paso de ⌘Z');
    perSel('etiquetas').focus(); tecla('z', { meta: true, en: perSel('etiquetas') });
    await hasta(() => (slot('r1').etiquetas || []).length === 2, 3000, '⌘Z con el foco en el desplegable');
    await M.flush();
    M._in.closeDetail();
    await M.open(`${CLIENTE}-${MES}`);
    igual(perDe('r1'), { etiquetas: ['alfa_prueba', 'zeta.prueba'], colaboradores: ['alfa_prueba'] }, 'al volver a abrir el mes');
    await perVentana('r1');
    igual([perChips('etiquetas'), perChips('colaboradores')], [['@alfa_prueba', '@zeta.prueba'], ['@alfa_prueba']], 'en la ventana al volver');
    for (const u of ['alfa_prueba', 'zeta.prueba']) await perQuitar('etiquetas', u);
    await perQuitar('colaboradores', 'alfa_prueba');
    ok(!('etiquetas' in slot('r1')) && !('colaboradores' in slot('r1')), 'quedaron los campos vacíos en la publicación');
    igual(M._in.estadoDe(slot('r1')), 'aprobado', 'quitarlos cambió el estado');
  });

  prueba('G4', 'Hasta 20 personas etiquetadas y 3 colaboradores: la 21.ª y el 4.º no entran y avisan «Máximo 20 personas» y «Máximo 3 colaboradores» (D-130)', async () => {
    await tablero([pub(1)]);
    const us = Array.from({ length: 21 }, (_, k) => 'gente' + String(k + 1).padStart(2, '0'));
    ok((await M.personas.cargar(CLIENTE, us.map((usuario, k) => ({ usuario, colaborador: k < 4 })))).ok, 'cargar 21');
    us.slice(0, 20).forEach(u => ok(M._test.setPersona('r1', 'etiquetas', u), `no entró @${u}`));
    us.slice(0, 3).forEach(u => ok(M._test.setPersona('r1', 'colaboradores', u), `no entró el colaborador @${u}`));
    qa('.toast').forEach(t => t.remove());
    await perVentana('r1');
    igual(perChips('etiquetas').length, 20, 'las 20 en la ventana');
    await perElegir('etiquetas', 'gente21');
    igual(slot('r1').etiquetas.length, 20, 'entró la 21.ª');
    ok(qa('.toast').some(t => t.textContent.includes('Máximo 20 personas')), 'sin el aviso «Máximo 20 personas»');
    await perElegir('colaboradores', 'gente04');
    igual(slot('r1').colaboradores, ['gente01', 'gente02', 'gente03'], 'entró el 4.º');
    ok(qa('.toast').some(t => t.textContent.includes('Máximo 3 colaboradores')), 'sin el aviso «Máximo 3 colaboradores»');
    igual([perChips('etiquetas').length, perChips('colaboradores').length], [20, 3], 'la ventana tras los avisos');
  });

  prueba('G5', 'En una collab los dos campos juntan las listas de los dos clientes, sin repetir, y lo elegido pasa al tablero del otro cliente (D-130, D-008)', async () => {
    await limpiar();
    const col = { id: 'colab-g5', name: 'COLLAB Foto 1', type: 'Foto', date: `${MES}-05T12:00:00.000+01:00` };
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col, pub(1)], past: [], force: true });
    igual(M._test.shared('colab-g5').length, 1, 'la collab no quedó enlazada');
    ok((await M.personas.cargar(CLIENTE, GEN)).ok, 'cargar');
    ok((await M.personas.cargar(CLIENTE2, [{ usuario: 'beta.prueba', colaborador: true }, { usuario: 'otra.prueba', colaborador: true }])).ok, 'cargar el otro');
    await perVentana('colab-g5');
    igual(perOps('etiquetas'), ['Etiquetar', '@alfa_prueba', '@beta.prueba', '@otra.prueba', '@zeta.prueba'], 'las dos listas juntas, sin repetir');
    igual(perOps('colaboradores'), ['Colaboradores', '@alfa_prueba', '@beta.prueba', '@otra.prueba'], 'los colaboradores de las dos');
    M._in.closeDetail();
    await perVentana('r1');
    igual(perOps('etiquetas'), ['Etiquetar', '@alfa_prueba', '@beta.prueba', '@zeta.prueba'], 'una publicación que no es collab lleva solo la lista de su cliente');
    M._in.closeDetail();
    await perVentana('colab-g5');
    await perElegir('etiquetas', 'otra.prueba');
    await perElegir('colaboradores', 'otra.prueba');
    await M.flush();
    await hasta(async () => { const r = await M._in.idbGet('boards', `${CLIENTE2}-${MES}`); const s = r && r.slots.find(x => x.id === 'colab-g5'); return s && json(s.etiquetas) === '["otra.prueba"]' && json(s.colaboradores) === '["otra.prueba"]'; }, 4000, 'que lo elegido llegue al tablero del otro cliente');
    M._in.closeDetail();
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    await perVentana('colab-g5');
    igual([perChips('etiquetas'), perChips('colaboradores')], [['@otra.prueba'], ['@otra.prueba']], 'en la ventana del otro cliente');
  });

  prueba('G6', '«⇅ Exportar» (archivo v11) lleva la lista de personas de cada cliente y lo elegido en cada publicación, e «Importar» los devuelve; una lista más vieja no pisa la nueva; un archivo v10 entra; IndexedDB 13 (D-130, D-017, D-060)', async () => {
    await tablero([pub(1)]);
    ok((await M.personas.cargar(CLIENTE, GEN)).ok, 'cargar');
    conContexto('r1');
    ok(M._test.setPersona('r1', 'etiquetas', 'beta.prueba') && M._test.setPersona('r1', 'colaboradores', 'alfa_prueba'), 'elegirlos');
    await M.flush();
    const key = `${CLIENTE}-${MES}`;
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text());
    igual(d.v, V_ARCHIVO, 'la versión del archivo');
    igual((d.clients.find(c => c.id === CLIENTE).personas || []).map(p => p.usuario), ['alfa_prueba', 'beta.prueba', 'zeta.prueba'], 'la lista en el archivo');
    const ds = d.boards.find(b => b.key === key).slots.find(s => s.id === 'r1');
    igual([ds.etiquetas, ds.colaboradores], [['beta.prueba'], ['alfa_prueba']], 'lo elegido en el archivo');
    await sinMes(key); await M._test.perBorrar();
    igual(M.personas.ver(CLIENTE), [], 'quedó la lista');
    let r = await M.importData(d, { confirm: false });
    ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(key);
    igual(M.personas.ver(CLIENTE).map(p => p.usuario), ['alfa_prueba', 'beta.prueba', 'zeta.prueba'], 'la lista importada');
    igual(perDe('r1'), { etiquetas: ['beta.prueba'], colaboradores: ['alfa_prueba'] }, 'lo elegido, importado');
    ok((await M.personas.cargar(CLIENTE, [GEN[2]])).ok, 'una lista más nueva');
    r = await M.importData(d, { confirm: false }); ok(r && !r.error, 'importar el archivo viejo: ' + json(r));
    igual(M.personas.ver(CLIENTE).map(p => p.usuario), ['beta.prueba'], 'una lista más vieja pisó la nueva');
    const v10 = JSON.parse(json(d)); v10.v = 10;
    v10.clients.forEach(c => { delete c.personas; delete c.personasAt; }); v10.boards.forEach(b => b.slots.forEach(s => { delete s.etiquetas; delete s.colaboradores; }));
    await sinMes(key);
    r = await M.importData(v10, { confirm: false }); ok(r && !r.error, 'el archivo v10 no se importó: ' + json(r));
    const otro = JSON.parse(json(d)); otro.v = V_ARCHIVO + 1;   // uno de una mesa más nueva que esta (v12 desde la 4.15, D-179)
    r = await M.importData(otro, { confirm: false }); ok(r && r.error && /más nueva/.test(r.error), `un archivo v${V_ARCHIVO + 1} entra: ` + json(r));
    const dbs = W.indexedDB.databases ? await W.indexedDB.databases() : [];
    if (dbs.length) igual((dbs.find(x => x.name === 'mesa-feed') || {}).version, V_IDB, 'la versión de IndexedDB');
  });

  prueba('G7', 'En una Foto Programada se cambian con el aviso de que Zernio sigue con los de antes (un reel, sin aviso); en una Publicada están bloqueados: desplegables sin abrir y sin × (D-130, D-103)', async () => {
    await tablero([pub(1), pub(2), pub(3, 'Reel')]);
    ok((await M.personas.cargar(CLIENTE, GEN)).ok, 'cargar');
    for (const id of ['r1', 'r2', 'r3']) { await poner(id, [await foto(`g7-${id}.jpg`)]); await aprobada(id); }
    ok(M._test.setPersona('r2', 'etiquetas', 'zeta.prueba'), 'etiquetar la que se publica');
    igual(M.setEstado('r1', 'programado')[0].estado, 'programado', 'r1 no se programó');
    igual(M.setEstado('r2', 'publicado')[0].estado, 'publicado', 'r2 no se publicó');
    igual(M.setEstado('r3', 'programado')[0].estado, 'programado', 'r3 no se programó');
    await M.flush();
    qa('.toast').forEach(t => t.remove());
    await perVentana('r1');
    await perElegir('etiquetas', 'beta.prueba');
    ok(qa('.toast').some(t => t.textContent.includes('Está programada en Zernio, que sigue con las etiquetas de antes: pide a Claude que las cambie allí.')), 'sin el aviso de Zernio de las etiquetas');
    await perElegir('colaboradores', 'beta.prueba');
    ok(qa('.toast').some(t => t.textContent.includes('Está programada en Zernio, que sigue con los colaboradores de antes: pide a Claude que los cambie allí.')), 'sin el aviso de Zernio de los colaboradores');
    igual(perDe('r1'), { etiquetas: ['beta.prueba'], colaboradores: ['beta.prueba'] }, 'la Programada no cambió');
    M._in.closeDetail(); qa('.toast').forEach(t => t.remove());
    await perVentana('r3');
    await perElegir('etiquetas', 'beta.prueba');
    ok(!qa('.toast').some(t => /sigue con las etiquetas de antes/.test(t.textContent)), 'un reel programado avisa de Zernio');
    igual(slot('r3').etiquetas, ['beta.prueba'], 'el reel no lo guardó');
    M._in.closeDetail();
    await perVentana('r2');
    ok(perSel('etiquetas').disabled && perSel('colaboradores').disabled, 'los desplegables de la Publicada no están bloqueados');
    igual(perChips('etiquetas'), ['@zeta.prueba'], 'la Publicada no enseña su etiqueta');
    ok(!q('.detail [data-act="perquitar"]'), 'la Publicada tiene ×');
    ok(!M._test.setPersona('r2', 'etiquetas', 'beta.prueba') && !M._test.setPersona('r2', 'etiquetas', 'zeta.prueba', false), 'la Publicada cambió');
    ok(qa('.toast').some(t => t.textContent.includes('Ya está publicada: las etiquetas no se cambian.')), 'sin el aviso de publicada');
    igual(slot('r2').etiquetas, ['zeta.prueba'], 'la Publicada cambió de etiquetas');
  });

  prueba('G8', 'Una persona quitada de la lista, o que ya no puede ser colaborador, se queda elegida y marcada hasta quitarla; cargar dice en cuántas publicaciones está y plan() aparta el colaborador que ya no vale (D-130)', async () => {
    await tablero([pub(1)]);
    ok((await M.personas.cargar(CLIENTE, GEN)).ok, 'cargar');
    conContexto('r1');
    ok(M._test.setPersona('r1', 'etiquetas', 'zeta.prueba') && M._test.setPersona('r1', 'colaboradores', 'beta.prueba') && M._test.setPersona('r1', 'colaboradores', 'alfa_prueba'), 'elegirlos');
    ok(!M._test.setPersona('r1', 'colaboradores', 'zeta.prueba'), 'entró de colaborador quien no puede serlo');
    ok(!M._test.setPersona('r1', 'etiquetas', 'nadie.prueba'), 'entró quien no está en la lista');
    await M.flush();
    const r = await M.personas.cargar(CLIENTE, [{ usuario: 'alfa_prueba', colaborador: true }, { usuario: 'beta.prueba', colaborador: false }]);
    ok(r.ok, 'cargar sin ella: ' + json(r));
    igual([r.quitadas, r.yaNoColaborador], [[{ usuario: 'zeta.prueba', etiquetas: 1, colaboradores: 0 }], [{ usuario: 'beta.prueba', publicaciones: 1 }]], 'lo que dice cargar');
    igual(perDe('r1'), { etiquetas: ['zeta.prueba'], colaboradores: ['alfa_prueba', 'beta.prueba'], noValidos: ['beta.prueba'] }, 'plan()');
    await perVentana('r1');
    igual([perChips('etiquetas'), perChips('colaboradores')], [['@zeta.prueba'], ['@alfa_prueba', '@beta.prueba']], 'siguen elegidos');
    const raros = qa('.detail .perchip.raro').map(c => [c.firstChild.textContent, c.title]);
    igual(raros, [['@zeta.prueba', 'Ya no está en la lista de personas'], ['@beta.prueba', 'Según la lista, ya no puede ser colaborador']], 'las marcas');
    await perQuitar('colaboradores', 'beta.prueba');
    igual(perOps('colaboradores'), ['Colaboradores'], 'se ofrece de nuevo quien ya no puede ser colaborador');
    ok(!('colaboradoresNoValidos' in M.plan().find(x => x.slotId === 'r1')), 'plan() sigue apartándolo');
  });

  // ---------- modo oscuro (mesa 4.03, D-132) ----------
  prueba('O1', 'El tema en el menú del clic derecho del logo (D-381; antes un botón de la cabecera, D-132 y D-134): Claro · Oscuro · Sistema; sin elegir, claro; se recuerda en este navegador, sigue tras redibujar y no toca los datos; «Sistema» sigue al Mac cuando cambia, sin recargar; elegir no cierra el menú', async () => {
    const h = D.documentElement, raiz = q('#mesa'), antes = W.localStorage.getItem('mesa-tema');
    const fondo = () => W.getComputedStyle(raiz).backgroundColor, CLARO = 'rgb(244, 239, 232)', OSC = 'rgb(21, 17, 14)';
    const elige = v => { const m = q('.cp-copias') || mcAbrir(); ok(m, 'sin el menú del logo'); const b = m.querySelector(`.cp-tema [data-tema="${v}"]`); ok(b, 'el menú no tiene ' + v); b.click(); return m; };
    try {
      await tablero([pub(1)]); paginaCerrada(); await espera(20);
      ok(!q('.appbar .tema') && !q('.appbar [data-act="tema"]'), 'sigue el interruptor en la cabecera');
      W.localStorage.removeItem('mesa-tema'); M._in.tema.poner();
      igual([M._in.tema.elegido(), h.dataset.theme || '', fondo()], ['claro', '', CLARO], 'sin elegir no es claro');
      let datos0 = json(M.board());
      const m = elige('oscuro');
      igual(json(M.board()), datos0, 'pasar a oscuro tocó el tablero');
      igual([h.dataset.theme, fondo(), W.getComputedStyle(raiz).colorScheme, W.localStorage.getItem('mesa-tema')], ['dark', OSC, 'dark', 'oscuro'], 'no pasa a oscuro o no se recuerda');
      ok(q('.cp-copias') === m && m.querySelector('[data-tema="oscuro"]').getAttribute('aria-checked') === 'true' && m.querySelector('[data-tema="claro"]').getAttribute('aria-checked') === 'false', 'elegir cierra el menú o no marca el elegido');
      mcCerrar(); await espera(20);
      await M.open(M.board().key); await espera(200);
      igual(h.dataset.theme, 'dark', 'se pierde al redibujar');
      datos0 = json(M.board());
      elige('claro'); igual(json(M.board()), datos0, 'volver a claro tocó el tablero');
      igual([h.dataset.theme || '', fondo(), W.localStorage.getItem('mesa-tema')], ['', CLARO, 'claro'], 'no vuelve a claro');
      // «Sistema»: el del Mac, también cuando cambia (sin recargar)
      M._test.temaSistema(true); igual(h.dataset.theme || '', '', 'con «Claro» elegido, el Mac lo cambió');
      elige('sistema'); igual([h.dataset.theme, W.localStorage.getItem('mesa-tema')], ['dark', 'sistema'], '«Sistema» con el Mac en oscuro');
      M._test.temaSistema(false); igual(h.dataset.theme || '', '', '«Sistema» no sigue al Mac a claro');
      M._test.temaSistema(true); igual(h.dataset.theme, 'dark', '«Sistema» no sigue al Mac a oscuro');
      ok(q('.cp-tema [data-tema="sistema"]').getAttribute('aria-checked') === 'true', 'el menú no marca «Sistema»');
      mcCerrar(); await espera(20);
      // otra pestaña con la 4.61 o anterior lee «sistema» como claro (solo conoce «oscuro»): no se rompe; esta sigue a la otra
      W.dispatchEvent(new W.StorageEvent('storage', { key: 'mesa-tema', newValue: 'claro' })); W.localStorage.setItem('mesa-tema', 'claro');
      W.dispatchEvent(new W.StorageEvent('storage', { key: 'mesa-tema', newValue: 'claro' })); igual(h.dataset.theme || '', '', 'no sigue a otra pestaña');
    } finally {
      M._test.temaSistema(null);
      if (antes == null) W.localStorage.removeItem('mesa-tema'); else W.localStorage.setItem('mesa-tema', antes);
      M._in.tema.poner(); mcCerrar();
    }
  });

  prueba('TE1', 'Arreglos de la revisión del tema (D-381): si el navegador no deja guardar, el tema cambia igual en esta pestaña; el estilo oscuro que pone tema.js antes de pintar se apaga al pasar a claro (también por «Sistema», solo)', async () => {
    await tablero([pub(1)]); paginaCerrada();
    const h = D.documentElement, antes = W.localStorage.getItem('mesa-tema'), proto = W.Storage.prototype, s0 = proto.setItem;
    const creado = !D.getElementById('mesa-tema-pre'), pre = D.getElementById('mesa-tema-pre') || (() => { const st = D.createElement('style'); st.id = 'mesa-tema-pre'; st.textContent = 'body{background:#15110E !important}'; D.head.appendChild(st); return st; })();
    try {
      W.localStorage.removeItem('mesa-tema'); M._in.tema.poner();
      ok(pre.disabled, 'en claro sigue el estilo oscuro de tema.js');
      M._in.tema.elegir('oscuro'); ok(h.dataset.theme === 'dark' && !pre.disabled, 'en oscuro se apaga el estilo de tema.js');
      M._in.tema.elegir('sistema'); M._test.temaSistema(false); ok(!h.dataset.theme && pre.disabled, '«Sistema» con el Mac en claro deja el estilo oscuro');
      M._test.temaSistema(null); M._in.tema.elegir('claro');
      proto.setItem = function (k, v) { if (k === 'mesa-tema') throw new W.DOMException('lleno', 'QuotaExceededError'); return s0.call(this, k, v); };
      M._in.tema.elegir('oscuro'); igual([h.dataset.theme, M._in.tema.elegido()], ['dark', 'oscuro'], 'sin poder guardar, el tema no cambia');
      M._in.tema.elegir('claro'); igual([h.dataset.theme || '', M._in.tema.elegido()], ['', 'claro'], 'sin poder guardar, no vuelve a claro');
      proto.setItem = s0; W.localStorage.setItem('mesa-tema', 'oscuro'); W.dispatchEvent(new W.StorageEvent('storage', { key: 'mesa-tema', newValue: 'oscuro' }));
      igual(h.dataset.theme, 'dark', 'tras no poder guardar, ya no sigue a otra pestaña que sí guardó');
    } finally {
      proto.setItem = s0; M._test.temaSistema(null);
      if (antes == null) W.localStorage.removeItem('mesa-tema'); else W.localStorage.setItem('mesa-tema', antes);
      M._in.tema.elegir('claro'); if (antes == null) W.localStorage.removeItem('mesa-tema'); else W.localStorage.setItem('mesa-tema', antes); M._in.tema.poner();   // temaMem, empty again
      if (creado) pre.remove();
    }
  });

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
