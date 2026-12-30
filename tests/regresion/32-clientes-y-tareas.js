'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- Clientes y Tareas · lote 1 ---- las filas de 1 y de 2, la píldora siempre a la vista y Tareas del Mac sin notas (D-758 a D-761)
  const juOpc = s => [...s.options].map(o => [o.value, o.textContent, o.dataset.nota, o.disabled]);
  const juSuelta = id => q(`.pp-tareas .pp-sinf [data-nid="${id}"]`);
  const juFin = async () => { if (M.personal) await M.personal.set({ vista: 'lista', tcli: null, ttodas: false }); paginaCerrada(); relojVuelve(); await sinTareas(); };

  prueba('JU1', 'Clientes en el Mac, en filas de 1 y de 2 (D-758): sin el 5; quien lo tenía guardado ve 2, sin que abrir la página escriba nada; el 1 y el 2 se eligen y se recuerdan; un valor raro, 2', async () => {
    const K = 'mesa-pp-fila', antes = W.localStorage.getItem(K);
    try {
      await tablero([pub(1)]); await hfCli2();
      await paginaAbierta(); igual(qa('.pp-pfn button').map(b => [b.dataset.n, b.textContent]), [['1', '1'], ['2', '2']], 'los botones');
      // con 5 guardado, una Mesa recién cargada: la expresión con la que personal.js lee lo guardado
      const leer = async v => { if (v == null) W.localStorage.removeItem(K); else W.localStorage.setItem(K, v);
        const src = await (await W.fetch('personal.js?ju1=' + Date.now())).text(), i = src.indexOf('fila: ['), exp = src.slice(i + 6, src.indexOf(',   //', i));
        return new Function('lsGet', 'LS_FILA', 'return ' + exp)(k => W.localStorage.getItem(k), K); };
      igual([await leer('5'), W.localStorage.getItem(K)], [2, '5'], 'con 5 guardado'); igual([await leer('1'), await leer('2'), await leer(null), await leer('x')], [1, 2, 2, 2], 'lo guardado');
      W.localStorage.setItem(K, '5'); paginaCerrada(); await paginaAbierta(); await M.personal.render(); await espera(60); igual(W.localStorage.getItem(K), '5', 'abrir la página escribe');
      await ppClic('.pp-pfn [data-n="1"]'); igual([W.localStorage.getItem(K), M.personal.estado().fila, q('.pp-pfn [data-n="1"]').getAttribute('aria-pressed')], ['1', 1, 'true'], 'el 1');
      igual(W.getComputedStyle(q('.tj-g')).gridTemplateColumns.split(' ').length, 1, 'una columna');
      paginaCerrada(); await paginaAbierta(); igual(M.personal.estado().fila, 1, 'al volver se olvida');
      await ppClic('.pp-pfn [data-n="2"]'); igual([W.localStorage.getItem(K), M.personal.estado().fila], ['2', 2], 'el 2');
    } finally { paginaCerrada(); if (antes == null) W.localStorage.removeItem(K); else W.localStorage.setItem(K, antes); }
  });

  prueba('JU2', 'La píldora en el núcleo (D-759), la misma regla para el Mac y el iPhone: con alguien en la lista sale siempre; su menú, «Activos» y «En pausa» aunque tengan 0 y los demás solo con alguien, en su orden; lo elegido sale solo de los que tienen a alguien', async () => {
    const V = (l, k) => { const r = hfE().vista(l, k); return [r.k, r.ver, (r.menu || []).map(x => x.k + x.n).join(' '), r.l.map(x => x.k + x.n).join(' ')]; };
    igual(V(['activo', 'activo'], 'activo'), ['activo', true, 'activo2 pausa0', 'activo2'], 'todos activos');
    igual(V(['activo', 'pausa'], 'pausa'), ['pausa', true, 'activo1 pausa1', 'activo1 pausa1'], 'uno en pausa');
    igual(V(['activo'], 'pausa'), ['activo', true, 'activo1 pausa0', 'activo1'], 'vaciado «En pausa», al primero con alguien');
    igual(V(['pausa'], 'activo'), ['pausa', true, 'activo0 pausa1', 'pausa1'], 'nadie activo');
    igual(V(['lead', 'cancelado'], 'activo'), ['lead', true, 'activo0 lead1 pausa0 cancelado1', 'lead1 cancelado1'], 'los demás, con alguien y en su orden');
    igual(V([], 'activo'), ['activo', false, 'activo0 pausa0', ''], 'sin nadie');
  });

  prueba('JU3', 'La píldora en «Clientes» del Mac (D-759): con todos activos sale «Activos N», y en su lista «En pausa» con 0, en gris y sin poder elegirse ni con el ratón ni con el teclado; con uno en pausa se elige; vaciado, vuelve a «Activos»; en Esporádicos, sin ninguno no sale y con uno sí', async () => {
    await tablero([pub(1)]); await sinTareas();
    const sel = () => q('.pp-clientes [data-pp="cest"]'), pop = () => D.querySelector('.mx-pop.mx-cuentas');
    try {
      await hfPersonal(); await hfCli2(); await paginaAbierta(); M.personal._p.cvistaPoner('mensuales'); await M.personal.render(); await espera(40);
      const n = String(M._in.CL.length); ok(M._in.CL.every(c => hfE().de(c) === 'activo'), 'algún cliente no está activo');
      ok(sel(), 'con todos activos no sale la píldora'); igual(juOpc(sel()), [['activo', 'Activos', n, false], ['pausa', 'En pausa', '0', true]], 'su lista');
      const g = sel().nextElementSibling; igual(g.querySelector('.mx-t').textContent.replace(/\s+/g, ''), 'Activos' + n, 'la píldora');
      g.focus(); g.click(); await hasta(pop, 2000, 'su lista'); let o = [...pop().querySelectorAll('.mx-o')];
      igual(o.map(x => [x.firstChild.textContent.trim(), x.querySelector('.mx-precio').textContent, x.getAttribute('aria-disabled')]), [['Activos', n, null], ['En pausa', '0', 'true']], 'la lista abierta');
      ok(W.getComputedStyle(o[1]).color !== W.getComputedStyle(o[0]).color, '«En pausa» con 0 no va en gris'); igual(W.getComputedStyle(o[1].querySelector('.mx-precio')).color, W.getComputedStyle(o[1]).color, 'su 0 no va del mismo gris');
      o[1].click(); await espera(60); ok(pop() && sel().value === 'activo', 'el de 0 se elige con el ratón');
      tecla('ArrowDown', { en: D.activeElement }); await espera(30); tecla('Enter', { en: D.activeElement }); await espera(80); igual(sel().value, 'activo', 'el de 0 se elige con el teclado');
      await hasta(() => !pop(), 2000, 'su lista no se cierra');
      await M.estadoCliente(CLIENTE2, 'pausa'); await M.personal.render(); await espera(30);
      igual(juOpc(sel()).map(x => x.slice(2)), [[String(+n - 1), false], ['1', false]], 'con uno en pausa');
      sel().value = 'pausa'; sel().dispatchEvent(new W.Event('change', { bubbles: true })); await M.personal.render(); await espera(30);
      igual([sel().value, qa('.pp-clientes .pp-bw[data-c]').map(b => b.dataset.c)], ['pausa', [CLIENTE2]], '«En pausa»');
      await M.estadoCliente(CLIENTE2, 'activo'); await M.personal.render(); await espera(30); igual([sel().value, juOpc(sel())[1].slice(2)], ['activo', ['0', true]], 'vaciado, no vuelve a «Activos»');
      M.personal._p.cvistaPoner('esporadicos'); await M.personal.render(); await espera(30); ok(!sel(), 'sin esporádicos sale la píldora');
      await hfEsp('Esporádico JU3'); M.personal._p.salirEsp(); await M.personal.render(); await espera(30);
      igual(juOpc(sel()), [['activo', 'Activos', '0', true], ['lead', 'Leads', '1', false], ['pausa', 'En pausa', '0', true]], 'en Esporádicos');
    } finally { try { await M.estadoCliente(CLIENTE2, 'activo'); } catch (e) { /* */ } paginaCerrada(); await sinTareas(); await limpiar(); }
  });

  prueba('JU4', 'La píldora en «Clientes» del iPhone (D-759): con todos activos, «Activos N» junto al título; en su hoja «En pausa» con 0, apagada y sin hacer nada al tocarla; con uno en pausa se elige; sin esporádicos no sale; la píldora y el título caben a 375 px', async () => {
    const key = await tableroMovil(); await sinTareas();
    try {
      await hfPersonal(); await hfCli2(); W.sessionStorage.removeItem('mesa-movil-cest'); W.sessionStorage.setItem('mesa-movil-cvista', 'mensuales');
      await enMovilPagina(async () => {
        const C = await nubeCara(key), pil = () => W.document.querySelector('#movil [data-a="cest"]');
        try {
          await M.movil.releer(); await irMovil('#clientes', '#movil .clis'); const n = M._in.CL.length;
          const p = await hasta(pil, 4000, 'con todos activos, sin píldora'); igual(mvTxt(p), 'Activos ' + n, 'la píldora'); ok(p.closest('.mv-cest-h').querySelector('h1'), 'no va junto al título');
          const r = p.getBoundingClientRect(); ok(r.right <= W.innerWidth && r.height >= 30, 'la píldora se sale: ' + json([r.right, W.innerWidth]));
          clicCara('#movil [data-a="cest"]'); let h = await hojaCara('[data-cest]', 'su hoja');
          igual([...h.querySelectorAll('[data-cest]')].map(b => [b.dataset.cest, mvTxt(b.querySelector('.mv-cest-n')), b.disabled, !!b.querySelector('.ck svg')]), [['activo', String(n), false, true], ['pausa', '0', true, false]], 'su hoja');
          const b0 = h.querySelector('[data-cest="pausa"]'); ok(+W.getComputedStyle(b0).opacity < .7 && W.getComputedStyle(h.querySelector('[data-cest="activo"]')).opacity === '1', 'la de 0 no va apagada');
          b0.click(); b0.querySelector('.mv-tt').dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true })); await espera(150); ok(W.document.querySelector('#movil .hoja.on') && mvTxt(pil()) === 'Activos ' + n, 'la de 0 se elige');
          clicCara('#movil .hoja [data-cest="activo"]'); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'que se cierre');
          C.sv.escribirMac('clients', CLIENTE2, { ...(await M._in.idbGet('clients', CLIENTE2)), estado: 'pausa', estadoAt: new Date().toISOString() }); await C.n.mirar();
          await hasta(() => mvTxt(pil()) === 'Activos ' + (n - 1), 6000, 'con uno en pausa'); clicCara('#movil [data-a="cest"]'); h = await hojaCara('[data-cest="pausa"]:not(:disabled)', 'su hoja con uno');
          clicCara('#movil .hoja [data-cest="pausa"]'); await hasta(() => mvTxt(pil()) === 'En pausa 1', 4000, 'no se elige «En pausa»');
          await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'que se cierre');
          clicCara('#movil [data-a="cvista"][data-v="esporadicos"]'); await espera(150); ok(!pil(), 'sin esporádicos sale la píldora');
        } finally { await C.fin(); }
      });
    } finally { W.sessionStorage.removeItem('mesa-movil-cest'); W.sessionStorage.removeItem('mesa-movil-cvista'); try { await M.estadoCliente(CLIENTE2, 'activo'); } catch (e) { /* */ } await sinTareas(); await limpiar(); }
  });

  prueba('JU5', 'Tareas del Mac sin notas (D-760): sin «Guardar como nota», sin la fila de notas ni «Hechas · N», y sin «Notas» entre los sitios de un arrastre (soltar ahí no vale); los círculos, solo de quien tiene algo que se vea: con solo una nota hecha no sale, con una sin hacer sí', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas(); await hfCli2();
      const t = await M.personal.tarea({ txt: 'Una tarea JU5', fecha: '2026-11-10', hora: '10:00' });
      const h = await M.personal.tarea({ tipo: 'nota', txt: 'Hecha JU5', cliente: CLIENTE }); await M.personal.notaHecha(h.id, true);
      await taAbrir(); const cir = () => qa('.pp-tareas .pp-tc[data-c]').map(b => b.dataset.c).filter(Boolean);
      ok(!q('.pp-tareas [data-pp="nota-campo"]') && !qa('.pp-nueva button').some(b => /nota/i.test(b.title)), 'sigue «Guardar como nota»');
      ok(!q('.pp-tareas .pp-pn') && !q('.pp-tareas .pp-pt') && !q('.pp-tareas [data-pp="nhechas"]') && !q(`.pp-tareas [data-nid="${h.id}"]`), 'sigue la fila de notas');
      igual(cir(), [], 'un círculo sin nada que se vea');
      const m = await xcArrastra(`.pp-tareas .pp-tk[data-tid="${t.id}"]`, 'man', { esc: true }); igual(m.zonas.slice().sort(), ['despues', 'hoy', 'man', 'sinfecha'], 'los sitios al arrastrar');
      igual([M.personal.arrastre.vale(t.id, 'notas'), await M.personal.arrastre.soltar(t.id, 'notas'), (await caRec(t.id)).tipo], [false, null, 'tarea'], '«Notas» sigue valiendo');
      const n = await M.personal.tarea({ tipo: 'nota', txt: 'Sin hacer JU5', cliente: CLIENTE2 }); await M.personal.render(); igual(cir(), [CLIENTE2], 'con una sin hacer, su círculo');
      await ppClic(`.pp-tc[data-c="${CLIENTE2}"]`); ok(juSuelta(n.id) && !taFila(t.id), 'con su círculo, lo suyo');
      await ppClic('[data-pp="tvista"][data-v="semana"]'); igual(M.personal.estado().tcli, CLIENTE2, 'cambiar de vista suelta su círculo'); ok(!q(`.pp-tareas [data-nid="${n.id}"]`), 'la nota sale en Semana');
      ok((await caRec(h.id)).hecha && (await M.personal.notasMovil()).hechas.some(x => x.id === h.id), 'la nota hecha se perdió');
    } finally { await juFin(); }
  });

  prueba('JU6', 'Ninguna nota se pierde (D-761): las que quedan sin hacer y no son de un esporádico salen al final de «Sin fecha», con el icono de nota, sin casilla y en su cuenta; un clic la abre, se cambia y se elimina con «Deshacer»; el clic derecho no ofrece «Hecha»; `MESA.personal.notasSueltas()` las da; sin ninguna, no se ve nada', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await epListo(); await sinTareas(); await hfCli2(); await taAbrir();
      ok(!q('.pp-tareas .pp-sinf'), 'sin notas ni tareas sin fecha sale «Sin fecha»'); igual(await M.personal.notasSueltas(), [], 'sin ninguna');
      const e = { id: 'esju6', tipo: 'esporadico', txt: 'Esporádico JU6', creada: '2026-10-01T09:00:00.000Z', at: new Date().toISOString() }; await M.personal._p.hacer([{ id: e.id, despues: e }]);
      let seg = 0; const nota = async (txt, cliente) => { relojEn(`2026-11-10T10:00:${String(++seg).padStart(2, '0')}+01:00`); return (await M.personal.tarea({ tipo: 'nota', txt, cliente })).id; };   // una detrás de otra: salen en ese orden
      const a = await nota('Una suelta JU6'), b = await nota('- Del mensual JU6\nSegunda línea\n[] Una casilla', CLIENTE), c = await nota('Del esporádico JU6', e.id), d = await nota('De quien ya no está JU6'), h = await nota('Hecha JU6'); await M.personal.notaHecha(h, true);
      await M.personal._p.cambiar(d, x => { x.cliente = 'cliente-borrado'; return x; });
      igual((await M.personal.notasSueltas()).map(x => x.id), [a, b, d], 'notasSueltas()');
      const antes = json(await M._in.idbAll('tareas')); await M.personal.render(); igual(qa('.pp-tareas .pp-sinf [data-nid]').map(x => x.dataset.nid), [a, b, d], 'las filas, sin ninguna tarea sin fecha');
      igual(q('.pp-tareas .pp-sinf .pp-sub span').textContent, '3', 'la cuenta de «Sin fecha»');
      const t = (await M.personal.tarea({ txt: 'Sin fecha JU6' })).id; await M.personal.render();
      igual(qa('.pp-tareas .pp-sinf .pp-lista > *').map(x => x.dataset.tid || x.dataset.nid), [t, a, b, d], 'van al final'); igual(q('.pp-tareas .pp-sinf .pp-sub span').textContent, '4', 'la cuenta con la tarea');
      const f = juSuelta(b), tx = f.querySelector('.pp-tt'); igual(tx.textContent, 'Del mensual JU6', 'su primera línea, sin su marca'); ok(f.querySelector('.pp-tdet') && !juSuelta(a).querySelector('.pp-tdet'), 'que hay más texto');
      ok(!f.querySelector('.pp-ck') && f.querySelector('[title="Nota"] svg') && f.querySelector('.pp-tqs') && f.querySelector('.pp-tqs').textContent.trim() === NOMBRE && !juSuelta(a).querySelector('.pp-tqs') && !juSuelta(d).querySelector('.pp-tqs'), 'su icono, sin casilla, y su cliente debajo');   // al día a propósito (D-877): antes, su inicial a la izquierda
      const x = s => Math.round(s.getBoundingClientRect().left); igual(x(tx), x(taFila(t).querySelector('.pp-tt')), 'el texto no va alineado con el de las tareas');
      igual(json((await M._in.idbAll('tareas')).filter(k => k.id !== t)), antes, 'mirar escribió');
      nhCtx(f); igual(nhMenu(), ['Eliminar'], 'su menú'); nhElige('Eliminar'); await espera(200); ok(!(await caRec(b)) || (await caRec(b))._b, 'no se elimina');
      const av = await hasta(nhAviso, 2000, 'su aviso'); av.querySelector('button').click(); await espera(250); await M.personal.render(); ok(juSuelta(b) && (await caRec(b)).txt.endsWith('[] Una casilla'), '«Deshacer» no la devuelve entera');
      ppRaton(juSuelta(a).querySelector('.pp-tt'), 'click', 1); await espera(60); ok(ppCard() && ppCard().classList.contains('nota') && !ppCard().querySelector('[contenteditable]'), 'un clic no la abre para leer');
      ppRaton(ppCard().querySelector('[data-pp="cn"]'), 'click', 1); await espera(60); const cn = ppCard().querySelector('[data-pp="cn"]'); cn.focus(); naFin(cn); await naEscribe(cn, ' y más'); ppTecla('Escape'); ppTecla('Escape'); await espera(400); await M.personal.render();
      igual([(await caRec(a)).txt, juSuelta(a).querySelector('.pp-tt').textContent], ['Una suelta JU6 y más', 'Una suelta JU6 y más'], 'no se cambia');
      const fo = juSuelta(a).querySelector('.pp-tt'); igual([fo.getAttribute('role'), fo.tabIndex, fo.getAttribute('aria-label')], ['button', 0, 'Nota: Una suelta JU6 y más'], 'con el teclado y VoiceOver');
    } finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } await juFin(); }
  });

  prueba('JU7', 'Una nota suelta pasa a tarea arrastrándola (D-761): a «Hoy» toma esa fecha; a «Sin fecha», donde está, sin fecha; su primera línea es el título, lo demás sus detalles y sus casillas sus subtareas, con su cliente; el clic que acaba no la abre; un paso de ⌘Z cada una; Esc y fuera de un grupo, nada; con la Mesa en pausa no se coge', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas();
      const txt = 'Idea JU7\nPreguntar por la terraza\n[] Pedir el plano', n = (await M.personal.tarea({ tipo: 'nota', txt, cliente: CLIENTE })).id, S = `.pp-tareas [data-nid="${n}"]`;
      await taAbrir(); const r0 = json(await caRec(n));
      let m = await xcArrastra(S, 'hoy', { esc: true }); ok(m.fantasma && /pp-dropd/.test(m.marca || ''), 'no se coge o «Hoy» no se marca: ' + json(m)); igual(json(await caRec(n)), r0, 'Esc no cancela'); ok(!q('.cghost'), 'queda la copia');
      m = await xcArrastra(S, 'pasado'); igual(json(await caRec(n)), r0, 'un tirón sin salir de su fila la cambia');
      const f0 = q(S), rf = f0.getBoundingClientRect(); puntero('pointerdown', f0, rf.left + 60, rf.top + 10); puntero('pointermove', D, rf.left + 80, rf.top + 30); await espera(60); ok(q('.cghost'), 'no se coge'); const hc = q('.pp-tareas .pp-phr').getBoundingClientRect(); ok(hc.top > 0, 'la cabecera de Tareas no se ve'); puntero('pointermove', D, hc.left + 30, hc.top + 12); puntero('pointerup', D, hc.left + 30, hc.top + 12); await espera(120); igual(json(await caRec(n)), r0, 'soltarla fuera de un grupo la cambia');
      // en una ventana estrecha y con lo demás plegado, los grupos vacíos la empujan y la página no puede deslizar: un tirón, tampoco
      const fr = $('mesa'), w0 = fr.style.width; fr.style.width = '720px'; W.dispatchEvent(new W.Event('resize')); await espera(120); await taAbrir({ plg: { tareas: false, clientes: true, avisos: true } });
      m = await xcArrastra(S, 'pasado'); fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); await espera(120); ok(m.fantasma, 'estrecha: no se coge'); igual(json(await caRec(n)), r0, 'estrecha: un tirón la cambia'); await taAbrir();
      m = await xcArrastra(S, 'hoy'); let r = await caRec(n); igual([r.tipo, r.fecha, r.txt, r.detalles, (r.subtareas || []).map(x => x.txt), r.cliente], ['tarea', '2026-11-10', 'Idea JU7', 'Preguntar por la terraza', ['Pedir el plano'], CLIENTE], 'a «Hoy»');
      ok(!ppCard() && taFila(n) && !q(S), 'el clic que acaba la abre, o la fila no cambia');
      ppTecla('z', { metaKey: true }); await espera(250); r = await caRec(n); igual([r.tipo, r.txt, r.cliente, 'fecha' in r], ['nota', txt, CLIENTE, false], '⌘Z');
      m = await xcArrastra(S, 'sinfecha'); r = await caRec(n); ok(/pp-dropd/.test(m.marca || '') && r.tipo === 'tarea' && !r.fecha && r.txt === 'Idea JU7', 'a «Sin fecha»: ' + json([m.marca, r])); ok(q(`.pp-sinf [data-tid="${n}"] .pp-ck`), 'su fila de tarea');
      ppTecla('z', { metaKey: true }); await espera(250); igual((await caRec(n)).tipo, 'nota', '⌘Z 2'); await M.personal.render();
      const bc = new W.BroadcastChannel('mesa-feed');
      try { bc.postMessage({ t: 'claim', id: 'otra-pestana-de-prueba' }); await hasta(() => M._in.locked, 3000, 'la mesa pausada'); m = await xcArrastra(S, 'hoy'); ok(!m.fantasma && !m.vacios, 'en pausa se coge: ' + json(m)); }
      finally { bc.close(); qa('.lock').forEach(x => x.remove()); await M._test.claim(); await hasta(() => !M._in.locked, 3000, 'la mesa activa otra vez'); }
      igual((await caRec(n)).tipo, 'nota', 'en pausa cambió');
    } finally { await juFin(); }
  });

  prueba('JU8', 'La página de un esporádico no cambia (D-761): «+ Nota», sus notas amarillas, «Hecha» y «Hechas · N»; su nota no sale en Tareas; pasado a mensual, sale como suelta', async () => {
    await tablero([pub(1)]); await sinTareas(); relojEn('2026-11-19T10:00:00+01:00');
    try {
      await epListo(); const { e, n } = await epCliente('ju8esp', 'Esporádico JU8', { sinCobro: true });
      await taAbrir(); ok(!q(`.pp-tareas [data-nid="${n.id}"]`), 'su nota sale en Tareas');
      await epAbre(e.id); const pg = q(`.pp-ep[data-esp="${e.id}"]`), pt = pg.querySelector(`.pp-pn > .pp-pt[data-nid="${n.id}"]`); ok(pt && !pg.querySelector('.pp-sinf [data-nid]'), 'su nota no va entre las suyas');
      q('.pp-ep [data-pp="ep-nuevo"]').click(); await espera(80); const mn = qa('.pp-menu button, .cpmenu [role="menuitem"]').map(x => x.textContent.trim()); ok(mn.includes('Nota'), '«+ Nuevo» sin «Nota»: ' + json(mn)); tecla('Escape'); await espera(60);
      nhCtx(pt); igual(nhMenu(), ['Hecha', 'Eliminar'], 'su menú'); nhElige('Hecha'); await espera(200); await M.personal.render();
      const b = q(`.pp-ep[data-esp="${e.id}"] [data-pp="nhechas"]`); ok(b && /Hechas\s*1/.test(b.textContent), 'sin «Hechas · 1»'); b.click(); await espera(120);
      nhCtx(q(`.pp-ep .pp-pt.hecha[data-nid="${n.id}"]`)); igual(nhMenu(), ['Volver a notas', 'Eliminar'], 'el menú de la hecha'); nhElige('Volver a notas'); await espera(200);
      igual((await M.personal.notasSueltas()).map(x => x.id), [], 'es suelta');
      await M.personal._p.cambiar(e.id, x => { x.pasado = CLIENTE; return x; }); igual((await M.personal.notasSueltas()).map(x => x.id), [n.id], 'sin su página, no sale');
    } finally { try { M.personal._p.salirEsp(false); } catch (x) { /* */ } st0(); await epFin(); }
  });

  prueba('JU9', 'Tareas y Clientes con lo nuevo, a 1440, 1180 y 720 px, con «Avisos» abierto y plegado (D-758 a D-761): nada se sale ni se monta; una nota larga se parte en su columna; la píldora y «1 · 2» no se pisan', async () => {
    relojEn('2026-11-10T10:00:00+01:00'); const fr = $('mesa'), w0 = fr.style.width;
    try {
      await tablero([pub(1, 'Foto', 20)]); await sinTareas(); await hfCli2();
      const n = (await M.personal.tarea({ tipo: 'nota', txt: 'Una nota con una primera línea muy larga que no cabe en una sola línea de la columna, ni en dos, ni en tres, ni tampoco en cuatro aunque la columna fuera el doble de ancha de lo que es, porque sigue y sigue sin un solo salto de línea, y Unapalabralarguísimaquetampococabeensucolumnaentera', cliente: CLIENTE })).id;
      for (const w of [1440, 1180, 720]) for (const av of [false, true]) {
        fr.style.width = w + 'px'; W.dispatchEvent(new W.Event('resize')); await espera(120);
        await taAbrir({ plg: { tareas: false, clientes: false, avisos: av } }); const que = `a ${w} px${av ? ', «Avisos» plegado' : ''}: `;
        const f = juSuelta(n), rf = f.getBoundingClientRect(), rt = f.querySelector('.pp-tt').getBoundingClientRect(), ri = f.querySelector('[title="Nota"]').getBoundingClientRect(), caja = q('.pp-tareas').getBoundingClientRect();
        ok(rt.right <= rf.right + .5 && rf.right <= caja.right + .5 && ri.right <= rt.left + .5 && rt.height > 20 && rt.height < 72, que + 'la nota se sale, pisa su icono o pasa de tres líneas: ' + json([rt.right, rf.right, caja.right, ri.right, rt.left]));
        const cab = q('.pp-clientes .pp-phr'), hs = [...cab.querySelectorAll('.pp-fold, .pp-tcv, .pp-cest .mx-sel, .pp-ing, .pp-pfn')].map(x => x.getBoundingClientRect()).filter(r => r.width), rc = q('.pp-clientes').getBoundingClientRect();
        ok(hs.length >= 4 && hs.every(r => r.right <= rc.right + .5 && r.left >= rc.left - .5), que + 'la cabecera de Clientes se sale: ' + json(hs.map(r => [r.left, r.right]))); hs.forEach((a, i) => hs.slice(i + 1).forEach(b => ok(a.right <= b.left + .5 || b.right <= a.left + .5 || a.bottom <= b.top + .5 || b.bottom <= a.top + .5, que + 'dos cosas de la cabecera de Clientes se montan')));
        ok(D.documentElement.scrollWidth <= D.documentElement.clientWidth + 1, que + 'la página se desliza de lado');
      }
    } finally { fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); await juFin(); }
  });
  // ---- /Clientes y Tareas · lote 1 ----

  // ---- Clientes y Tareas · lote 3 ----
  // La tarjeta de los mensuales y lo urgente de cada cliente (D-768 a D-773). El reloj, el martes 10/11/2026 a las 10:00
  const jwP = (n, tipo, dia, hora = '19:00', mes = MES) => ({ ...pub(n, tipo, dia, mes), date: hora ? `${mes}-${String(dia).padStart(2, '0')}T${hora}:00.000+01:00` : `${mes}-${String(dia).padStart(2, '0')}` });
  const sp = s => String(s == null ? '' : s).replace(/\u00a0/g, ' ');
  const jwLee = async (id = CLIENTE) => { await M.flush(); const R = await M.personal.datos({}), f = R.filas.find(x => x.c.id === id), U = R.urgencia(), u = U.find(x => x.id === id); return { R, U, f, u, sig: f && f.sig ? [f.sig.k, sp(f.sig.txt)] : null, frase: f && f.frase ? [f.frase.k, sp(f.frase.txt)] : null, dias: f ? f.dias.map(x => (x.k || '-')[0]).join('') : '', meses: f ? f.meses.map(m => [sp(m.nombre), m.txt, m.k]) : [], mot: u && u.motivo ? [u.grupo, u.motivo.k, sp(u.motivo.txt) + (u.motivo.cola ? ' | ' + sp(u.motivo.cola) : '')] : u ? [u.grupo, null] : null, dcha: u ? sp(u.dcha) : '', otros: u ? u.otros : [] }; };
  const jwPon = async o => { for (const [id, e] of Object.entries(o)) { const pide = ['aprobado', 'aprobar', 'noaprobado'].includes(e); if (pide && slot(id) && !slot(id).photos.length) for (const n of slot(id).type === 'Carrusel' ? ['jw1.jpg', 'jw2.jpg'] : ['jw1.jpg']) await poner(id, [await foto(n)]); if (pide && slot(id)) { M.loadCaptions([{ slotId: id, options: [{ tone: 'Cercano', text: 'uno' }, { tone: 'Profesional', text: 'dos' }, { tone: 'Poético', text: 'tres' }] }]); M._test.setSlot(id, { caption: { ...slot(id).caption, pick: 1 } }); } const r = M.setEstado(id, e); ok(!r[0].error, `${id} a «${e}»: ` + json(r)); } };
  // «Programado» puesto antes de su hora: puesto después, la Mesa lo cuenta como tarde
  const jwAntes = async (o, d = '2026-11-01') => { relojEn(d + 'T10:00:00+01:00'); await jwPon(o); relojEn('2026-11-10T10:00:00+01:00'); };
  const jwCli = async (id, name, o = {}) => { if (!(await M.clients()).some(c => c.id === id)) await M.addClient({ id, name, ...o }); return id; };
  const jwFin = async () => { try { if (M._test.zfPoner) M._test.zfPoner([]); if (M._test.zfDevueltasBorrar) M._test.zfDevueltasBorrar(); } catch (e) { /* */ } await epFin(); };
  const jwRamo = async (id, o) => { const c = M._in.cob, e = '2026-11-01'; return c.guardar({ id: c.nuevoId(), borrado: false, cliente: id, concepto: 'Noviembre', periodo: '2026-11', importe: 600, factura: '', emitida: e, vence: '2026-11-30', ...o }); };

  prueba('JW1', 'La tarjeta: «Siguiente», los 14 días y su frase (D-768, D-769): todo programado, una sin programar entre dos programadas, nada programado, una lejos, una que pasó sin salir, un reel aprobado, una cancelada, un fallo de Zernio y lo que pasó solo', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 12), jwP(2, 'Carrusel', 16), jwP(3, 'Reel', 20, '20:30'), jwP(4, 'Foto', 28)]);
      let x = await jwLee(); igual([x.sig, x.frase, x.dias], [['falta', 'Siguiente: foto, jue 12 19:00'], ['falta', 'Nada programado'], '--f---f---f---'], 'nada programado');
      await jwPon({ r1: 'programado', r2: 'programado', r3: 'programado', r4: 'programado' });
      x = await jwLee(); igual([x.sig, x.frase, x.dias], [['ok', 'Siguiente: foto, jue 12 19:00'], ['', 'Programado hasta el 28 nov'], '--o---o---o---'], 'todo programado');
      igual(x.f.dias.map(d => d.n), [10, 0, 12, 0, 0, 0, 16, 0, 0, 0, 20, 0, 0, 23], 'los números: hoy, los que tienen algo y el último');
      igual([sp(x.f.dias[2].txt), sp(x.f.dias[3].txt), sp(x.f.diasTxt)], ['jue 12: 1 publicación, programada', 'vie 13: sin publicaciones', 'Próximos 14 días. jue 12: 1 publicación, programada. lun 16: 1 publicación, programada. vie 20: 1 publicación, programada'], 'el texto de cada día');
      // la de en medio, a 6 días: «Falta desde»; a 10, aún «Programado hasta» la última antes de ella
      await jwPon({ r2: 'aprobado' }); x = await jwLee(); igual([x.frase, x.dias], [['falta', 'Falta desde el lun 16'], '--o---f---o---'], 'una sin programar en 7 días');
      await jwPon({ r2: 'programado', r3: 'aprobado' }); x = await jwLee(); igual([x.frase, x.dias], [['', 'Programado hasta el 16 nov'], '--o---o---f---'], 'un reel aprobado, a 10 días: falta, pero aún no aprieta');
      // cancelada: fuera de todo; ayer sin salir, en rojo aunque lo demás esté programado
      await jwPon({ r3: 'cancelado' }); x = await jwLee(); igual([x.frase, x.dias], [['', 'Programado hasta el 28 nov'], '--o---o-------'], 'la cancelada cuenta');
      await tablero([jwP(1, 'Reel', 9), jwP(2, 'Foto', 10, '09:00'), jwP(3, 'Foto', 12)]); await jwAntes({ r1: 'aprobado', r2: 'programado', r3: 'programado' });
      x = await jwLee(); igual([x.sig, x.frase, x.dias[0]], [['ok', 'Siguiente: foto, jue 12 19:00'], ['tarde', 'Falta desde ayer'], 'o'], 'pasó sin salir (un reel, a mano), y la de hoy que salió sola');
      await jwPon({ r1: 'cancelado' }); M._test.zfPoner([{ mesa: `${CLIENTE}-${MES}|r2`, evento: 'post.failed', categoria: 'auth_expired', programada: '2026-11-10T08:00:00.000Z', hora: '2026-11-10T08:00:40.000Z' }]);
      x = await jwLee(); igual([x.frase, x.dias[0], sp(x.f.dias[0].txt), x.mot], [['tarde', 'Falta desde hoy'], 'f', 'hoy: 1 publicación, sin publicar', ['hoy', 'pub', 'No se publicó a las 09:00']], 'Zernio dijo que falló');
      M._test.zfPoner([]);
      // sin nada de ahora en adelante: sin «Siguiente»; una sin hora, hoy; la que falta más allá de 7 días sin ninguna programada antes
      await tablero([jwP(1, 'Foto', 2)]); await jwAntes({ r1: 'programado' }); x = await jwLee(); igual([x.sig, x.frase], [null, ['falta', 'Nada programado']], 'todo publicado');
      await tablero([jwP(1, 'Carrusel', 10, ''), jwP(2, 'Foto', 20), jwP(3, 'Foto', 25)]); x = await jwLee(); igual(x.sig, ['falta', 'Siguiente: carrusel, hoy'], 'una de hoy sin hora');
      await jwPon({ r1: 'publicado', r3: 'programado' }); x = await jwLee(); igual(x.frase, ['falta', 'Falta desde el vie 20'], 'la primera que falta, lejos, y ninguna programada antes');
      // el mismo día, una que ya salió y otra que sale luego; y hasta cuándo vale lo leído: la hora de la siguiente
      await tablero([jwP(1, 'Foto', 10, '09:00'), jwP(2, 'Foto', 10, '19:00')]); await jwAntes({ r1: 'programado', r2: 'programado' });
      x = await jwLee(); igual([sp(x.f.dias[0].txt), x.R.hasta], ['hoy: 2 publicaciones, 1 publicada y 1 programada', Date.parse('2026-11-10T19:00:00+01:00')], 'publicada y programada');
      relojEn('2026-11-10T19:00:00+01:00'); x = await jwLee(); igual([sp(x.f.dias[0].txt), x.sig, x.R.hasta], ['hoy: 2 publicaciones, publicadas', null, Infinity], 'a su hora, ya salió');
    } finally { await jwFin(); }
  });

  prueba('JW2', 'Los meses de la tarjeta (D-768): sin crear, punteados sus días; el cambio de año; un ciclo del 15, con sus fechas y no «Noviembre»; un cliente sin ningún mes, y uno que empieza el que viene, sin «[Mes] sin crear» en lo urgente', async () => {
    try {
      relojEn('2026-12-22T10:00:00+01:00'); await sinTareas(); await tablero([jwP(1, 'Foto', 23, '19:00', '2026-12')], { mes: '2026-12' }); await jwPon({ 'r1-2026-12': 'programado' });
      let x = await jwLee(); igual([x.meses, x.dias, x.f.dias.map(d => d.n)], [[['Diciembre', 'Programado', 'ok'], ['Enero', 'Sin crear', 'falta']], '-o--------ssss', [22, 23, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 4]], 'el cambio de año');
      igual([sp(x.f.dias[10].txt), x.f.meses[1].m, sp(x.frase[1])], ['vie 1 ene: mes sin crear', '2027-01', 'Programado hasta el 23 dic'], 'enero sin crear');
      // el ciclo del 15: su mes va del 15 al 14, y el siguiente empieza el 15 de enero
      relojEn('2026-11-20T10:00:00+01:00'); await M.updateClient(CLIENTE, { cycleDay: 15 }); await tablero([jwP(1, 'Foto', 24)]); igual(((await M._in.idbAll('boards')).find(b => b.client === CLIENTE) || {}).cycleDay, 15, 'el tablero no es del ciclo del 15');
      x = await jwLee(); igual([x.meses.map(m => m[0]), x.meses[1][1], x.f.meses.map(m => m.m)], [['15 nov – 14 dic', '15 dic – 14 ene'], 'Sin crear', ['2026-11', '2026-12']], 'el ciclo del 15');
      igual(x.dias, '----f---------', 'del 1 al 3 de diciembre son de su mes: nada punteado');
      relojEn('2026-11-10T10:00:00+01:00'); x = await jwLee(); igual([x.meses.map(m => [m[0], m[1]]), x.dias], [[['15 oct – 14 nov', 'Sin crear'], ['15 nov – 14 dic', 'Por empezar']], 'sssss---------'], 'antes del 15, el mes en curso es el anterior');
      await M.updateClient(CLIENTE, { cycleDay: 1 });
      // sin ningún mes: solo su nombre y lo que falta por crear; ningún aviso (nunca tuvo uno)
      await jwCli('jw-nuevo', 'Finca JW2'); x = await jwLee('jw-nuevo'); igual([x.sig, x.frase, x.meses.map(m => m[1]), x.dias, x.mot], [null, ['falta', 'Nada programado'], ['Sin crear', 'Sin crear'], 'ssssssssssssss', ['aldia', null]], 'un cliente sin meses');
      // uno que empieza el mes que viene: a este no le falta nada; con uno de antes, sí
      const nuevo = month => M.init({ client: 'jw-nuevo', clientName: 'Finca JW2', month, slots: [jwP(1, 'Foto', 12, '19:00', month)], past: [], force: true });
      relojEn('2026-11-20T10:00:00+01:00'); await nuevo('2026-12'); x = await jwLee('jw-nuevo'); igual([x.meses.map(m => m[1]), x.mot && x.mot[1]], [['Sin crear', 'Por empezar'], 'pub'], 'empieza en diciembre');
      await nuevo('2026-10'); x = await jwLee('jw-nuevo'); ok([x.u.motivo.k, ...x.u.otros].includes('mes'), 'con uno de octubre, noviembre no sale sin crear: ' + json(x.u));
    } finally { try { await M.updateClient(CLIENTE, { cycleDay: 1 }); await M.removeClient('jw-nuevo'); } catch (e) { /* */ } await jwFin(); }
  });

  prueba('JW3', 'La tarjeta de uno de «Solo contenido» y la de uno en pausa (D-768, D-773): su entrega, sus días, «1 de 2 entregadas» y cuántas quedan; una sola dice de cuánto; en pausa, lo que hay, sin pedir nada', async () => {
    relojEn('2026-11-10T10:00:00+01:00'); const X = M._in;
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 12)]); await hfCli2(); await M.updateClient(CLIENTE2, { servicio: 'contenido', entregasDia: 5 }); await X.ent.leer();
      const E = async (fecha, cuanto, hecha) => { const r = await X.ent.nueva({ cliente: CLIENTE2, fecha, que: 'Reels ' + fecha, cuanto }); if (hecha) await X.ent.cambiar(r.id, { entregada: hecha }); return r.id; };
      await E('2026-11-05', '4 reels', '2026-11-05'); const a = await E('2026-11-14', '20 fotos'), b = await E('2026-12-05', '4 reels');
      let x = await jwLee(CLIENTE2); igual([x.sig, x.frase, x.dias, x.meses], [['', 'Entrega: sáb 14'], ['', '2 entregas pendientes'], '----f---------', [['Noviembre', '1 de 2 entregadas', ''], ['Diciembre', '0 de 1 entregada', '']]], 'dos pendientes');
      igual([sp(x.f.dias[4].txt), x.mot, x.dcha], ['sáb 14: 1 entrega, sin entregar', ['aldia', 'entrega', 'Entrega'], 'sáb 14'], 'su día y su motivo');
      await X.ent.cambiar(a, { entregada: '2026-11-10' }); x = await jwLee(CLIENTE2); igual([x.sig, x.frase, x.dias[4], x.meses[0]], [['', 'Entrega: sáb 5 dic'], ['', '4 reels por entregar'], 'o', ['Noviembre', '2 de 2 entregadas', 'ok']], 'queda una');
      await X.ent.cambiar(b, { fecha: '2026-11-08' }); x = await jwLee(CLIENTE2); igual([x.sig, x.frase, x.mot], [null, ['tarde', '4 reels por entregar'], ['hoy', 'entrega', 'Entrega, 2 días tarde']], 'pasada');
      // en pausa: ni frase, ni «Sin crear», ni terracota; sus cobros, sí
      ok((await M.estadoCliente(CLIENTE, 'pausa')).ok, 'no se puso en pausa'); await jwRamo(CLIENTE, { vence: '2026-11-03' });
      x = await jwLee(); igual([x.f.pide, x.sig, x.frase, x.dias, x.mot], [false, ['', 'Siguiente: foto, jue 12 19:00'], null, '--m-----------', ['hoy', 'cobro', '600 €, 7 días tarde']], 'en pausa');
      const h = D.createElement('div'); h.innerHTML = M.personal._p.tarjetaHTML(x.f, { av: () => '', hecho: '', reloj: '', der: '' }); igual([...h.querySelectorAll('.tj-m b')].map(n => n.textContent), ['Por empezar'], 'dice «Sin crear» de uno en pausa');
    } finally { try { await M.estadoCliente(CLIENTE, 'activo'); await M.updateClient(CLIENTE2, { servicio: '', entregasDia: '' }); } catch (e) { /* */ } await jwFin(); }
  });

  prueba('JW4', 'Una colaboración cuenta en los dos clientes, y su estado es el mismo que en Avisos (D-769); lo que falta en un cliente no toca al otro', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 13)]); await hfCli2(); const col = { id: 'jwcol', name: 'COLLAB Foto 1', type: 'Foto', date: `${MES}-12T19:00:00.000+01:00` };
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [jwP(1, 'Foto', 13), col], past: [], force: true });
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true }); await M.open(`${CLIENTE}-${MES}`);
      let a = await jwLee(CLIENTE), b = await jwLee(CLIENTE2); igual([a.dias, b.dias, b.sig], ['--ff----------', '--f-----------', ['falta', 'Siguiente: foto, jue 12 19:00']], 'en los dos');
      igual([a.mot, b.mot], [['pronto', 'pub', 'Sin programar desde el jue 12'], ['pronto', 'pub', 'Sin programar desde el jue 12']], 'su motivo');
      await jwPon({ jwcol: 'programado' }); a = await jwLee(CLIENTE); b = await jwLee(CLIENTE2); igual([a.dias, b.dias, a.frase, b.frase], ['--of----------', '--o-----------', ['falta', 'Falta desde el vie 13'], ['', 'Programado hasta el 12 nov']], 'programada en los dos');
      const en = (R, id) => R.items.filter(i => i.tipo === 'post' && i.clientes.includes(id) && ['falta', 'pasado', 'hoy', 'man'].includes(i.cat) && i.e !== 'programado').length; igual([en(a.R, CLIENTE), en(b.R, CLIENTE2)], [1, 0], 'Avisos dice otra cosa');
    } finally { await jwFin(); }
  });

  prueba('JW5', 'Lo urgente de cada cliente (D-770), motivo a motivo: su grupo y sus palabras; los demás, solo su tipo, tres como mucho; ni «Semana · Mes» ni el interruptor «Tareas» lo cambian', async () => {
    relojEn('2026-11-10T10:00:00+01:00'); const X = M._in, C = CLIENTE;
    const T = (o) => M.personal.tarea({ txt: 'Mandar el guion JW5', cliente: C, ...o }), mira = async (esp, que) => { const x = await jwLee(); igual(x.mot, esp, que); return x; };
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 10), jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado' });
      await mira(['hoy', 'pub', 'Foto de las 19:00, sin programar'], 'hoy');
      await jwPon({ r1: 'programado' }); let x = await mira(['aldia', 'pub', 'Foto, 19:00'], 'al día: lo próximo'); igual([x.dcha, x.otros], ['hoy', []], 'su día, a la derecha');
      await tablero([jwP(1, 'Reel', 10, '20:30')]); await jwPon({ r1: 'aprobado' }); await mira(['hoy', 'pub', 'Reel de las 20:30, a mano'], 'un reel, a mano');
      await tablero([jwP(1, 'Foto', 10, '')]); await mira(['hoy', 'pub', 'Foto de hoy, sin programar'], 'sin hora');
      await tablero([jwP(1, 'Foto', 10, '09:00')]); await mira(['hoy', 'pub', 'Foto de las 09:00, sin publicar'], 'hoy, ya pasada');
      await tablero([jwP(1, 'Carrusel', 8)]); await mira(['hoy', 'pub', 'Carrusel del dom 8, sin publicar'], 'otro día');
      // el mes en curso y el que viene
      await tablero([jwP(1, 'Foto', 5, '19:00', '2026-10')], { mes: '2026-10' }); await jwAntes({ 'r1-2026-10': 'programado' }, '2026-10-01'); await mira(['hoy', 'mes', 'Noviembre sin crear'], 'el mes en curso');
      relojEn('2026-11-17T10:00:00+01:00'); await tablero([jwP(1, 'Foto', 28)]); await jwPon({ r1: 'programado' }); await mira(['pronto', 'mes', 'Diciembre sin crear'], 'el que viene, a 14 días');
      relojEn('2026-11-16T10:00:00+01:00'); await mira(['aldia', 'pub', 'Foto, 19:00'], 'a 15 días, aún no'); relojEn('2026-11-10T10:00:00+01:00');
      // el cliente
      await tablero([jwP(1, 'Foto', 14), jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado', r1: 'aprobar' }); await mira(['espera', 'espera', 'Su visto bueno, desde hoy'], 'su visto bueno'); await jwPon({ r1: 'noaprobado' }); await mira(['espera', 'espera', 'No lo aprobó'], 'dijo que no');
      await jwPon({ r1: 'programado' });
      // tareas, sesiones y cobros: las tareas, siempre
      const t = await T({ fecha: '2026-11-08' }); x = await mira(['hoy', 'tarea', 'Mandar el guion JW5 | hace 2 días'], 'una tarea pasada'); ok(!x.R.items.some(i => i.tipo === 'tarea'), 'el interruptor «Tareas» estaba puesto');
      await paginaAbierta(); await M.personal.set({ avTareas: true, modo: 'mes', desp: 3 }); try { const y = await jwLee(); ok(y.R.items.some(i => i.tipo === 'tarea') && y.R.V.a0 > '2026-12-31', 'el periodo o el interruptor no cambiaron'); igual(y.u, x.u, 'el periodo o el interruptor lo cambian'); } finally { await M.personal.set({ avTareas: false, modo: 'semana', desp: 0 }); paginaCerrada(); }
      await jwRamo(C, { vence: '2026-11-03' }); x = await mira(['hoy', 'cobro', '600 €, 7 días tarde'], 'la factura, antes que la tarea'); igual(x.otros, ['tarea'], 'los demás');
      const s = await M.sesiones._test.crear({ txt: 'Reunión JW5', clase: 'reunion', fecha: '2026-11-10', hora: '17:30', cliente: C }); x = await mira(['hoy', 'reunion', 'Reunión, 17:30'], 'una reunión de hoy'); igual(x.otros, ['cobro', 'tarea'], 'los demás, en su orden');
      await jwPon({ r1: 'aprobado' }); x = await jwLee(); igual(x.otros, ['cobro', 'tarea', 'pub'], 'tres como mucho'); ok(s && t, 'sin crear');
      // hecha la tarea y cobrada la factura, ya no están
      await sinTareas(); await M._test.cobBorrarTodo(); await mira(['pronto', 'pub', 'Sin programar desde el sáb 14'], 'lo que falta en 7 días');
      await jwPon({ r1: 'programado' }); await jwRamo(C, { vence: '2026-11-12', importe: 180 }); x = await mira(['aldia', 'cobro', 'Vence, 180 €'], 'vence antes que lo próximo'); igual(x.dcha, 'jue 12', 'el día en que vence');
    } finally { await jwFin(); }
  });

  prueba('JW6', 'El orden (D-770): «Hoy» por su motivo y lo más atrasado antes, «Pronto», «Esperando al cliente» y «Al día» por fecha, y quien no tiene nada, al final; un esporádico entra en la misma lista; las pestañas y la tira de Tareas siguen en el suyo', async () => {
    relojEn('2026-11-10T10:00:00+01:00'); const ids = ['jw-a', 'jw-b', 'jw-c', 'jw-d'];
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 14)]); await jwPon({ r1: 'programado' }); for (const [i, id] of ids.entries()) await jwCli(id, 'Cliente JW6 ' + 'ABCD'[i]);
      const T = M.personal._p; await T.hacer([{ id: 'jw6esp', despues: { id: 'jw6esp', tipo: 'esporadico', txt: 'Esporádico JW6', creada: '2026-10-14T09:00:00.000Z', at: new Date().toISOString() } }]);
      await jwRamo('jw-c', { vence: '2026-11-03' }); await jwRamo('jw-b', { vence: '2026-10-20' }); await M.sesiones._test.crear({ txt: 'Sesión JW6', clase: 'foto', fecha: '2026-11-10', hora: '16:30', cliente: 'jw6esp' });
      await M.personal.tarea({ txt: 'Tarea JW6', fecha: '2026-11-12', cliente: 'jw-d' });
      const R = await M.personal.datos({}), mios = new Set([...ids, CLIENTE, 'jw6esp']), U = R.urgencia().filter(x => mios.has(x.id));
      igual(U.map(x => [x.id, x.grupo]), [['jw6esp', 'hoy'], ['jw-b', 'hoy'], ['jw-c', 'hoy'], ['jw-d', 'aldia'], [CLIENTE, 'aldia'], ['jw-a', 'aldia']], 'el orden'); igual([U[5].motivo, U[5].dcha], [null, ''], 'quien no tiene nada');
      igual(R.filas.map(f => f.c.id), (M._in.CL || []).map(c => c.id), 'las filas ya no van en el orden de las pestañas');
      // un entregable por aprobar a más de 7 días es lo próximo de su cliente, no nada; en 7, espera al cliente; en Avisos, como estaba
      await M.campanas.cargar([{ cliente: 'jw-a', nombre: 'Campaña JW6', ancla: { fecha: '2026-11-30', aprox: false }, hitos: [{ nombre: 'Apertura', d: 0, ancla: true }], entregables: [{ nombre: 'Anuncio', tipo: 'Anuncio', d: -5, estado: 'aprobar' }] }]);
      { const mira = async () => { const r = await M.personal.datos({}), u = r.urgencia().find(z => z.id === 'jw-a'); return [u.grupo, u.motivo && u.motivo.txt, sp(u.dcha), r.items.some(i => i.tipo === 'centrega')]; }; igual(await mira(), ['aldia', 'Entrega', 'mié 25', false], 'por aprobar, a 15 días'); relojEn('2026-11-20T10:00:00+01:00'); igual(await mira(), ['espera', 'Su visto bueno', '', true], 'por aprobar, a 5 días'); relojEn('2026-11-10T10:00:00+01:00'); await M._test.campBorrarTodo(); }
      await paginaAbierta(); await taAbrir({ cvista: 'mensuales', plg: { tareas: true, clientes: false, avisos: false } }); const pag = qa('.pp-clientes .tj[data-c]').map(x => x.dataset.c); igual(pag, T.porUrgencia(R.filas, R).map(f => f.c.id), 'la página, en otro orden'); igual(pag.filter(x => mios.has(x)), ['jw-b', 'jw-c', 'jw-d', CLIENTE, 'jw-a'], 'la página');
    } finally { for (const id of ids) try { await M.removeClient(id); } catch (e) { /* */ } await jwFin(); }
  });

  const jwTarjeta = n => ({ nombre: n.querySelector('.tj-n').textContent, sig: sp((n.querySelector('.tj-s') || {}).textContent), dias: [...n.querySelectorAll('.tj-x')].map(x => x.className.replace('tj-x', '').trim() + '|' + x.textContent + '|' + sp(x.title)), aria: sp((n.querySelector('.tj-t') || { getAttribute: () => '' }).getAttribute('aria-label')), frase: sp((n.querySelector('.tj-f') || {}).textContent), meses: [...n.querySelectorAll('.tj-m>span')].map(x => sp(x.textContent)) });
  prueba('JW7', 'El iPhone y el PC dibujan la misma tarjeta en el mismo orden (D-768, D-771, D-772): el título dice la parte; tocarla abre su mes en Lista; su cobro, sus cobros; debajo, su campaña; un nombre largo no se sale a 375 y 393 px', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 10), jwP(2, 'Reel', 14), jwP(3, 'Foto', 20)]); await jwPon({ r2: 'programado' }); await hfCli2();
      await jwCli('jw-largo', 'Restaurante y Terraza del Mirador de Santa Eulalia del Río JW7'); await jwRamo('jw-largo', { importe: 14883, base: 12300, iva: 21, vence: '2026-11-03' }); await jwRamo(CLIENTE, { vence: '2026-11-20' }); await jwRamo(CLIENTE2, { vence: '2026-11-05', cobrada: '2026-11-04' });
      await paginaAbierta(); await taAbrir({ cvista: 'mensuales', plg: { tareas: true, clientes: false, avisos: true } });
      const pc = qa('.pp-clientes .tj[data-c]').map(n => [n.dataset.c, jwTarjeta(n), sp((n.querySelector('.pp-cob') || {}).textContent)]); ok(pc.length >= 3, 'el PC no dibuja las tarjetas'); paginaCerrada();
      W.sessionStorage.removeItem('mesa-movil-cest'); W.sessionStorage.setItem('mesa-movil-cvista', 'mensuales');   // whatever the one before left chosen
      await enMovilPagina(async () => {
        const S = s => [...W.document.querySelectorAll(s)]; W.MESA._test.reloj(Date.parse('2026-11-10T10:00:00+01:00')); (await hasta(() => W.document.querySelector('#movil .tab[data-ir="clientes"]'), 6000, 'Clientes')).click(); await hasta(() => S('#movil .clis .tj-b').length >= 3, 6000, 'las tarjetas');
        const nv = S('#movil .clis>*').map(n => [(n.querySelector('[data-c]') || n).dataset.c, jwTarjeta(n), sp((n.querySelector('.mv-clo') || {}).textContent)]);
        igual(nv.map(x => x.slice(1)), pc.map(x => x.slice(1)), 'no son iguales');
        igual([S('#movil .titulo h1').map(x => x.textContent), S('#movil .titulo p').length], [['Mensuales'], 0], 'el título');
        // lo que lee un lector de pantalla: sus textos separados (Safari los une tal cual: «Café NubeSiguiente»)
        { const t = sp(S(`#movil .tj-b[data-ir^="mes/${CLIENTE}-"]`)[0].textContent); ok(t.includes(NOMBRE + ' Siguiente: ') && /\d (Falta|Nada|Programado)/.test(t) && /Noviembre \S.* Diciembre \S/.test(t), 'sus textos, pegados: ' + t); }
        for (const w of [375, 393, 852]) { fr$().style.width = w + 'px'; await espera(150); ok(S('#movil .clis .tj-b, #movil .clis .tj-b *, #movil .mv-clo span').every(n => { const r = n.getBoundingClientRect(); return !r.width || (r.left >= 0 && r.right <= w + .5); }), `a ${w} px algo se sale`); ok(W.document.documentElement.scrollWidth <= w, `a ${w} px se desliza de lado`); }
        fr$().style.width = '390px'; S('#movil .seg [data-v="esporadicos"]')[0].click(); await espera(200); igual(S('#movil .titulo h1').map(x => x.textContent), ['Esporádicos'], 'el título de la otra parte'); S('#movil .seg [data-v="mensuales"]')[0].click(); await espera(200);
        const cob = S(`#movil .mv-clo[data-c="${CLIENTE}"]`)[0]; ok(cob && cob.previousElementSibling === null, 'su cobro no va lo primero debajo'); cob.click(); await hasta(() => S('#movil .hoja.on').length, 3000, 'sus cobros'); W.document.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(500);
        S(`#movil .tj-b[data-ir^="mes/${CLIENTE}-"]`)[0].click(); await espera(400); igual(decodeURIComponent(W.location.hash), `#mes/${CLIENTE}-${MES}/lista/${MES}`, 'no abre su mes en Lista');
      });
    } finally { try { await M.removeClient('jw-largo'); } catch (e) { /* */ } await jwFin(); }
  });

  prueba('JW8', 'Las tarjetas en el PC (D-771): filas de 2 y de 1 a 1440, 1180 y 720 px, con «Avisos» abierto y plegado; ninguna por debajo de 320 px, nada se sale ni se monta; sin cabecera de días, puntos ni recuentos; «Semana · Mes» no las cambia; un clic abre su mes, el clic derecho su menú y su cobro sus cobros', async () => {
    relojEn('2026-11-10T10:00:00+01:00'); const fr = $('mesa'), w0 = fr.style.width;
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 10), jwP(2, 'Reel', 11), jwP(3, 'Foto', 20)]); await jwPon({ r2: 'programado' }); await hfCli2(); await jwCli('jw-largo', 'Restaurante y Terraza del Mirador de Santa Eulalia del Río JW8'); await jwRamo('jw-largo', { importe: 14883, base: 12300, iva: 21, vence: '2026-11-03' }); await jwRamo(CLIENTE, { vence: '2026-11-20' });
      await paginaAbierta(); const cols = [];
      for (const w of [1440, 1180, 720]) for (const av of [false, true]) for (const fila of [2, 1]) {
        fr.style.width = w + 'px'; W.dispatchEvent(new W.Event('resize')); await espera(100); await taAbrir({ cvista: 'mensuales', fila, plg: { tareas: true, clientes: false, avisos: av } }); const que = `a ${w} px, de ${fila}${av ? ', «Avisos» plegado' : ''}: `;
        const g = q('.pp-clientes .tj-g'), tj = [...g.querySelectorAll('.tj')], caja = q('.pp-clientes').getBoundingClientRect(), n = W.getComputedStyle(g).gridTemplateColumns.split(' ').length; cols.push(n);
        ok(tj.length >= 3 && tj.every(x => { const r = x.getBoundingClientRect(); return r.width >= 319 && r.right <= caja.right + .5; }), que + 'una tarjeta se aprieta o se sale: ' + json(tj.map(x => x.getBoundingClientRect().width)));
        for (const x of tj) { const r = x.getBoundingClientRect(); for (const h of x.querySelectorAll('.tj-n, .tj-s>span, .tj-x, .tj-f, .tj-m b, .tj-mn, .pp-cob, .pp-cob span')) { const s = h.getBoundingClientRect(); ok(s.left >= r.left - .5 && s.right <= r.right + .5 && s.bottom <= r.bottom + .5, que + 'se sale «' + h.textContent + '»'); ok(h.scrollWidth <= h.clientWidth + 1 || !h.clientWidth || h.matches('.tj-x'), que + 'se corta «' + h.textContent + '»'); }
          const z = [...x.querySelectorAll('.tj-q, .tj-t, .tj-f, .tj-m, .pp-cob')].map(h => h.getBoundingClientRect()); z.forEach((a, i) => z.slice(i + 1).forEach(b => ok(a.right <= b.left + .5 || b.right <= a.left + .5 || a.bottom <= b.top + .5 || b.bottom <= a.top + .5, que + 'dos piezas se montan'))); }
        ok(D.documentElement.scrollWidth <= D.documentElement.clientWidth + 1, que + 'la página se desliza de lado');
      }
      igual(cols, [2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1], 'cuántas por fila');
      ok(!q('.pp-clientes :is(.pp-bcab,.pp-dot,.pp-cuentas,.pp-tira)'), 'queda algo del bloque de antes');
      fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); await taAbrir({ cvista: 'mensuales', fila: 2, plg: { tareas: true, clientes: false, avisos: false } }); const S1 = `.tj[data-c="${CLIENTE}"]`, antes = json(jwTarjeta(q(S1)));
      q('.pp-periodo [data-modo="mes"], .pp-periodo [data-m="mes"], .pp-periodo [data-pp="modo"]:not(.on)').click(); await espera(150); igual(json(jwTarjeta(q(S1))), antes, '«Mes» cambia la tarjeta'); q('.pp-periodo [data-pp="modo"]:not(.on)').click(); await espera(100);
      const c = q(S1 + ' .pp-cob'); c.click(); await hasta(() => dialogo() || q('.cpmenu, .cb-dlg, [role="dialog"]:not([hidden])'), 3000, 'sus cobros'); M._in.closeDetail(); D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(150);
      if (!M.personal.abierta()) await paginaAbierta(); const b = q(S1 + ' .tj-b'), r = b.getBoundingClientRect(); b.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.left + 20, clientY: r.top + 20, view: W })); await espera(80); ok(qa('.pp-menu button, .cpmenu [role="menuitem"]').some(x => /Editar cliente/.test(x.textContent)), 'el clic derecho no da su menú'); D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(80);
      q(S1 + ' .tj-b').click(); await hasta(() => !M.personal.abierta() && M.board() && M.board().key === `${CLIENTE}-${MES}`, 5000, 'su mes');
    } finally { fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); try { await M.removeClient('jw-largo'); } catch (e) { /* */ } await jwFin(); }
  });
  prueba('JW9', 'La tarjeta del iPhone, al día sin salir de Clientes (D-769, D-773): pasa la hora de una publicación y deja de ser la siguiente; Zernio dice que otra falló y su día lo dice; uno que se está pasando a «En pausa» deja de pedir antes de guardarse; una lectura vieja nunca pisa a otra más nueva', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 10, '11:00'), jwP(2, 'Foto', 12), jwP(3, 'Foto', 16)]); await jwPon({ r1: 'programado', r2: 'programado' }); await hfCli2();   // con otro cliente activo, como JW7 y JW8: sola caía siempre (lo dejaban ellas)
      W.sessionStorage.removeItem('mesa-movil-cest'); W.sessionStorage.setItem('mesa-movil-cvista', 'mensuales');
      await enMovilPagina(async () => {
        const reloj = s => W.MESA._test.reloj(Date.parse(s)), tj = () => W.document.querySelector(`#movil .tj-b[data-ir^="mes/${CLIENTE}-"]`), ve = () => { const n = tj(); return n ? jwTarjeta(n) : { sig: '', frase: '', dias: [''], meses: [] }; };
        reloj('2026-11-10T10:00:00+01:00'); await M.movil.releer(); (await hasta(() => W.document.querySelector('#movil .tab[data-ir="clientes"]'), 6000, 'Clientes')).click(); await hasta(tj, 6000, 'su tarjeta');
        igual([ve().sig, ve().frase], ['Siguiente: foto, hoy 11:00', 'Falta desde el lun 16'], 'a las 10:00'); ok(M.movil._t.alDia() === false, 'releyó sin nada nuevo');
        // un minuto después de su hora, sin tocar nada
        reloj('2026-11-10T11:01:00+01:00'); ok(M.movil._t.alDia() === true, 'pasó su hora y no se vuelve a leer'); await hasta(() => ve().sig === 'Siguiente: foto, jue 12 19:00', 4000, 'sigue con la de las 11:00: ' + ve().sig);
        ok(/^ok\|/.test(ve().dias[0]) && M.movil._t.alDia() === false, 'su día, o lee cada minuto');
        // Zernio dijo que la de las 11:00 falló
        W.MESA._test.zfPoner([{ mesa: `${CLIENTE}-${MES}|r1`, evento: 'post.failed', categoria: 'auth_expired', programada: '2026-11-10T10:00:00.000Z', hora: '2026-11-10T10:00:40.000Z' }]); W.document.dispatchEvent(new W.Event('mesa-avisos'));
        await hasta(() => ve().frase === 'Falta desde hoy', 4000, 'el fallo no llega a la tarjeta: ' + ve().frase); ok(/sin publicar/.test(ve().dias[0]), 'su día: ' + ve().dias[0]);
        // dicho mientras se mira otra pantalla: al volver a Clientes
        W.document.querySelector('#movil .tab[data-ir="tareas"]').click(); await espera(300); W.MESA._test.zfPoner([]); W.document.dispatchEvent(new W.Event('mesa-avisos')); await espera(200); W.document.querySelector('#movil .tab[data-ir="clientes"]').click();
        await hasta(() => ve().frase === 'Falta desde el lun 16', 4000, 'al volver, lo de antes: ' + ve().frase);
        // guardándose «En pausa» (sin aplicar aún): en su lista ya no pide nada
        W.localStorage.setItem('mesa-movil-ops10', JSON.stringify([{ id: 'opjw9', at: Date.now(), estado: 'nueva', slot: CLIENTE, campo: 'cliEstado', valor: { estado: 'pausa' }, visto: { estado: 'activo' }, nombre: 'JW9' }]));
        M.movil.pintar(); await hasta(() => !tj(), 3000, 'sigue en «Activos»'); clicCara('#movil [data-a="cest"]'); await hojaCara('[data-cest="pausa"]', 'los estados'); clicCara('#movil .hoja [data-cest="pausa"]'); await hasta(tj, 3000, 'no está en «En pausa»');
        igual([ve().sig, ve().frase, ve().dias.some(d => /^(falta|sin)/.test(d)), ve().meses.some(m => /Sin crear/.test(m))], ['Siguiente: foto, jue 12 19:00', '', false, false], 'en pausa, aún pide');
        W.localStorage.removeItem('mesa-movil-ops10');
      });
    } finally { try { W.localStorage.removeItem('mesa-movil-ops10'); W.sessionStorage.removeItem('mesa-movil-cest'); } catch (e) { /* */ } await jwFin(); }
  });

  // ---- /Clientes y Tareas · lote 3 ----


  // ---- clientes-tareas · lote 2 ----
  // Tareas del iPhone en tres partes: Hoy · Esta semana · Sin fecha (D-762 a D-767)
  const jvPon = async l => { const at = '2026-11-01T09:00:00.000Z'; await M._in.diario.sinDiario('tareas', 'readwrite', st => l.forEach(r => st.put({ tipo: 'tarea', creada: at, at, ...r }, r.id))); await M.movil.releer(); await espera(80); };
  const jvSel = () => [...W.document.querySelectorAll('#movil .main .seg [data-a="tvista"]')];
  const jvN = () => jvSel().map(b => +b.querySelector('span').textContent);
  const jvGr = () => [...W.document.querySelectorAll('#movil main .mv-tks')].map(s => [s.querySelector('h2') ? s.querySelector('h2').firstChild.textContent.replace(/\u00a0/g, ' ') : '', [...s.querySelectorAll('.tarea .tt')].map(mvTxt)]);
  const jvFila = id => W.document.querySelector(`#movil main .tarea [data-a="tver"][data-id="${id}"]`);
  const jvParte = async v => { clicCara(`#movil [data-a="tvista"][data-v="${v}"]`); await hasta(() => W.document.querySelector(`#movil [data-a="tvista"][data-v="${v}"].on`), 3000, 'la parte ' + v); await espera(60); };
  const jvH1 = () => mvTxt(W.document.querySelector('#movil .titulo h1'));
  const jvListo = async () => { await hasta(() => !M.movil._ST.guardando, 15000, 'guardando'); await espera(120); };
  const jvEn = fn => gdEnCara(async (C, key) => { await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); try { await fn(C, key); } finally { if (sfDice() && sfDice() !== 'Todos') await sfElige('Todos'); } });

  prueba('JV1', 'El reparto de Tareas del iPhone, una vez y en el núcleo (D-763, D-764): fin de año y domingo; lo pasado, lo más viejo primero y contado desde su último día; hoy, primero con hora; lo de varios días, una sola vez y en Hoy mientras dura; siete días y «Más adelante» con su día; los números, sin lo hecho', async () => {
    await tablero([pub(1)]); await hasta(() => M.personal && M.personal.partes, 15000, 'M.personal.partes');
    const t = (id, fecha, mas = {}) => ({ id, tipo: 'tarea', txt: id, fecha: fecha || null, fin: fecha || null, hora: '', clientes: [], hecha: null, creada: '2026-01-01', ...mas });
    const ve = (l, h = []) => { const R = M.personal.partes.repartir(l, h); return Object.fromEntries(Object.entries(R).map(([k, p]) => [k, [p.n, ...p.grupos.map(g => [g.t, g.n, ...g.filas.map(x => x.id + (x.dcha ? ' · ' + x.dcha : ''))])]])); };
    const lim = o => JSON.parse(JSON.stringify(o).replace(/\u00a0/g, ' '));
    try {
      relojEn('2026-12-31T09:00:00+01:00');   // jueves, fin de año
      igual(lim(ve([t('ayer', '2026-12-30'), t('varios', '2026-12-26', { fin: '2026-12-30' }), t('viejo', '2026-12-21'), t('hoy', '2026-12-31'), t('tarde', '2026-12-31', { hora: '17:00' }), t('pronto', '2026-12-31', { hora: '09:30' }),
        t('dura', '2026-12-30', { fin: '2027-01-02', hora: '10:00', creada: '2026-01-02' }), t('man', '2027-01-01'), t('tres', '2027-01-03', { fin: '2027-01-05' }), t('siete', '2027-01-07'), t('ocho', '2027-01-08', { hora: '10:00' }), t('lejos', '2027-12-20'), t('nada')], [t('ya', '2026-12-31', { hecha: '2026-12-31T08:00:00Z' })])), {
        hoy: [7, ['Se ha pasado', 3, 'viejo · hace 10 días', 'varios · ayer', 'ayer · ayer'], ['Hoy', 4, 'pronto · 09:30', 'tarde · 17:00', 'hoy', 'dura'], ['Hechas hoy', 1, 'ya']],
        semana: [5, ['Mañana, vie 1', 1, 'man'], ['Dom 3', 1, 'tres'], ['Jue 7', 1, 'siete'], ['Más adelante', 2, 'ocho · vie 8 ene, 10:00', 'lejos · lun 20 dic 2027']],
        sinfecha: [1, ['', 1, 'nada']]
      }, 'en fin de año');
      const d = M.personal.partes.repartir([t('dura', '2026-12-30', { fin: '2027-01-02' })], []).hoy.grupos[0].filas[0]; ok(/30.*2\sene/.test(d.dias), 'lo de varios días no dice cuáles: ' + d.dias);
      igual(['hoy', 'semana', 'sinfecha'].map(k => M.personal.partes.fecha(k)), ['2026-12-31', '2027-01-01', ''], 'el día con que nace cada una');
      igual(['2026-12-01', '2026-12-31', '2027-01-01', ''].map(f => M.personal.partes.de(f)), ['hoy', 'hoy', 'semana', 'sinfecha'], 'en qué parte vive un día');
      relojEn('2026-12-27T09:00:00+01:00');   // domingo
      igual(lim(ve([t('lun', '2026-12-28'), t('dom', '2027-01-03'), t('lun2', '2027-01-04')])).semana, [3, ['Mañana, lun 28', 1, 'lun'], ['Dom 3', 1, 'dom'], ['Más adelante', 1, 'lun2 · lun 4 ene']], 'en domingo');
      igual(ve([]), { hoy: [0], semana: [0], sinfecha: [0] }, 'sin nada, ningún grupo');
      // marcada mientras se guarda: sigue en su sitio, tachada, y ya no cuenta
      igual(lim(ve([t('x', '2026-12-28', { hecha: '2026-12-27T08:00:00Z' })])).semana, [0, ['Mañana, lun 28', 0, 'x']], 'la que se está marcando');
    } finally { relojVuelve(); }
  });

  prueba('JV2', 'Tareas del iPhone, tres partes (D-762): «Hoy», «Esta semana» y «Sin fecha», cada una con su número detrás de su nombre (así las lee la app); su título, sin línea debajo; #tareas, #tareas/semana y #tareas/sinfecha sin apilar; #tareas/notas lleva a Hoy; la pestaña lleva siempre a Hoy; de una sesión se vuelve a la parte de la que se salió, con «‹ Tareas», con el atrás del sistema y al eliminarla; el cliente elegido sigue al cambiar', async () => {
    await jvEn(async () => {
      await jvPon([{ id: 'tkjv2hoy00001', txt: 'JV2 hoy', fecha: '2026-11-05', cliente: CLIENTE }, { id: 'tkjv2pasada01', txt: 'JV2 pasada', fecha: '2026-11-02' }, { id: 'tkjv2man00001', txt: 'JV2 mañana', fecha: '2026-11-06', cliente: CLIENTE }, { id: 'tkjv2sinf0001', txt: 'JV2 sin fecha' }]);
      const s = { id: 'ss-jv2a' }; await taSes(s.id, { txt: 'JV2 sesión', clase: 'foto', fecha: '2026-11-10', hora: '10:00', clientes: [CLIENTE] }); await M.personal._p.cargarTK(); await M.movil.releer(); await hasta(() => jvN()[1] === 2, 6000, 'la sesión, en el número de Esta semana');
      igual(jvSel().map(b => [b.dataset.v, b.firstChild.nodeType, b.firstChild.textContent.trim(), b.children.length, b.lastElementChild.tagName, b.lastElementChild.textContent]), [['hoy', 3, 'Hoy', 1, 'SPAN', '2'], ['semana', 3, 'Esta semana', 1, 'SPAN', '2'], ['sinfecha', 3, 'Sin fecha', 1, 'SPAN', '1']], 'la forma de los botones (la app los lee así)');
      igual(jvSel().filter(b => b.classList.contains('on')).map(b => b.dataset.v), ['hoy'], 'no se entra en Hoy');
      const malos = jvSel().filter(b => { const d = diana(b); return d.h < 43.5 || d.w < 43.5 || b.scrollWidth > b.clientWidth + 1; }).map(mvTxt); ok(!malos.length, 'cortado o de menos de 44 px a 375: ' + malos.join(', '));
      igual([jvH1(), W.document.querySelectorAll('#movil .titulo p').length], ['Tareas de hoy', 0], 'el título de Hoy'); igual([jvGr(), [...W.document.querySelectorAll('#movil .mv-tks h2 .n')].map(mvTxt)], [[['Se ha pasado', ['JV2 pasada']], ['Hoy', ['JV2 hoy']]], ['1', '1']], 'los grupos de Hoy');
      const h0 = W.history.length, sitio = () => jvSel().map(b => Math.round(b.getBoundingClientRect().left)), s0 = sitio();
      await jvParte('semana'); igual(sitio(), s0, 'al elegir otra parte, los botones se mueven'); igual([W.location.hash, jvH1(), jvGr().map(g => g[1])], ['#tareas/semana', 'Tareas de la semana', [['JV2 mañana'], ['JV2 sesión']]], 'Esta semana');
      await jvParte('sinfecha'); igual([W.location.hash, jvH1(), jvGr().map(g => g[1])], ['#tareas/sinfecha', 'Tareas sin fecha', [['JV2 sin fecha']]], 'Sin fecha');
      igual(W.history.length, h0, 'el selector apiló historial');
      ok(W.document.documentElement.scrollWidth <= W.innerWidth, 'la página se sale de lado');
      // la pestaña, siempre a Hoy; lo de antes, también
      clicCara('#movil .tabs [data-ir="tareas"]'); await hasta(() => W.location.hash === '#tareas' && jvH1() === 'Tareas de hoy', 3000, 'la pestaña no lleva a Hoy');
      for (const h of ['#tareas/notas', '#tareas/loquesea']) { W.location.hash = h; await hasta(() => W.location.hash === '#tareas' && jvH1() === 'Tareas de hoy', 3000, h + ' no lleva a Hoy'); }
      // de una sesión, a la parte de la que se salió
      await jvParte('semana'); clicCara(`#movil [data-a="tver"][data-id="${s.id}"]`); await hasta(() => W.document.querySelector('#movil .mv-ses-h h1'), 6000, 'la sesión');
      igual(mvTxt(W.document.querySelector('#movil .top [data-a="atras"]')), 'Tareas', 'el «‹ Tareas»'); clicCara('#movil .top [data-a="atras"]');
      await hasta(() => W.location.hash === '#tareas/semana' && jvH1() === 'Tareas de la semana', 4000, 'volver de la sesión no lleva a Esta semana'); await espera(80);
      clicCara(`#movil [data-a="tver"][data-id="${s.id}"]`); await hasta(() => W.document.querySelector('#movil .mv-ses-h h1'), 6000, 'la sesión otra vez'); W.history.back(); await hasta(() => W.location.hash === '#tareas/semana' && jvH1() === 'Tareas de la semana', 4000, 'el atrás del sistema no lleva a Esta semana'); await espera(80);
      // el cliente elegido sigue, y los números son los suyos
      await sfElige(NOMBRE); igual(jvN(), [1, 2, 0], 'los números con el cliente elegido');
      await jvParte('hoy'); igual([sfDice(), jvGr().map(g => g[1])], [NOMBRE, [['JV2 hoy']]], 'el cliente elegido no sigue al cambiar de parte');
      await jvParte('sinfecha'); igual([jvGr().length, sfDice()], [0, NOMBRE], 'un cliente sin tareas en esta parte');
      // al eliminarla desde su página, a la parte de la que se salió
      await jvParte('semana'); clicCara(`#movil [data-a="tver"][data-id="${s.id}"]`); await hasta(() => W.document.querySelector('#movil .mv-ses-h h1') && W.document.querySelector('#movil [data-a="seselim"]'), 6000, 'la sesión, para eliminarla');
      clicCara('#movil [data-a="seselim"]'); await hojaCara('[data-a2="si"]', 'su pregunta'); clicCara('#movil .hoja [data-a2="si"]'); await hasta(() => W.location.hash === '#tareas/semana' && jvH1() === 'Tareas de la semana' && !jvFila(s.id), 15000, 'al eliminarla no se vuelve a Esta semana'); await jvListo();
    });
  });

  prueba('JV3', 'Lo que se crea nace con el día de su parte (D-765): hoy, mañana o sin fecha, contado al guardar y no al dibujar (a las 23:59 y pasada la medianoche); el campo lo dice; se puede elegir otro día o ninguno; si acaba en otra parte, el aviso dice en cuál; sin Nota; una sesión lleva a su hoja el día de su parte', async () => {
    await jvEn(async () => {
      const crea = async txt => { sinAviso(); gdEscribe(txt); await gdCrea(); await hasta(async () => (await tareaDe(txt)).length && /Guardado/.test(avisoCara()), 15000, txt); await jvListo(); return (await tareaDe(txt))[0].fecha || ''; };
      gdFoco(); igual(gdTipos(), ['tarea*', 'sesion', 'reunion'], 'lo que ofrece la barra');
      const ph = {}; for (const v of ['hoy', 'semana', 'sinfecha']) { await jvParte(v); ph[v] = [gdIn().placeholder, gdIn().getAttribute('aria-label')]; }
      igual(ph, { hoy: ['Nueva tarea para hoy', 'Nueva tarea para hoy'], semana: ['Nueva tarea para mañana', 'Nueva tarea para mañana'], sinfecha: ['Nueva tarea sin fecha', 'Nueva tarea sin fecha'] }, 'el texto del campo');
      igual(await crea('JV3 sin fecha'), '', 'en Sin fecha'); ok(mvTxt(W.document.querySelector('#movil .toast.on')) === 'Guardado.', 'donde se ve, el aviso no es «Guardado.»: ' + avisoCara());
      await jvParte('hoy'); igual(await crea('JV3 hoy'), '2026-11-05', 'en Hoy');
      await jvParte('semana'); igual(await crea('JV3 mañana'), '2026-11-06', 'en Esta semana'); ok(jvGr().some(g => /^Mañana, vie 6/.test(g[0]) && g[1].includes('JV3 mañana')), 'no sale en mañana: ' + json(jvGr()));
      // medianoche: dibujado a las 23:59, guardado a las 00:01
      await jvParte('hoy'); relojEn('2026-11-05T23:59:00+01:00'); igual(await crea('JV3 a las 23:59'), '2026-11-05', 'a las 23:59');
      gdEscribe('JV3 medianoche'); relojEn('2026-11-06T00:01:00+01:00'); sinAviso(); await gdCrea(); await hasta(async () => (await tareaDe('JV3 medianoche')).length, 15000, 'la de medianoche'); await jvListo();
      igual((await tareaDe('JV3 medianoche'))[0].fecha, '2026-11-06', 'pasada la medianoche nació con el día de antes');
      relojEn('2026-11-05T09:00:00+01:00'); await M.movil.releer(); await espera(80);
      // otra parte: el aviso dice cuál
      const otra = async (txt, pon, dice) => { gdFoco(); gdEscribe(txt); await pon(); sinAviso(); await gdCrea(); await hasta(async () => (await tareaDe(txt)).length && /Guardado/.test(avisoCara()), 15000, txt); const a = avisoCara().replace(/\u00a0/g, ' '); await jvListo(); ok(a.includes(dice), `${txt}: ${a}`); return (await tareaDe(txt))[0].fecha || ''; };
      const sin = async () => { clicCara('#movil .mv-nb[data-nb="t"] [data-a="nfecha"]'); await hojaCara('[data-a2="sin"]', 'la hoja de la fecha'); clicCara('#movil .hoja [data-a2="sin"]'); await espera(120); };
      igual(await otra('JV3 a dos semanas', () => gdFecha('2026-11-20'), 'Guardado en «Tareas de la semana», para el vie 20 nov.'), '2026-11-20', 'desde Hoy, otro día');
      igual(await otra('JV3 ninguno', async () => { await sin(); ok(/Sin fecha/.test(mvTxt(gdNb().querySelector('.nueva-meta'))), 'elegido «Sin fecha», no se ve'); }, 'Guardado en «Tareas sin fecha».'), '', 'desde Hoy, sin fecha');
      await jvParte('sinfecha'); igual(await otra('JV3 para hoy', () => gdFecha('2026-11-05'), 'Guardado en «Tareas de hoy», para el jue 5 nov.'), '2026-11-05', 'desde Sin fecha, hoy');
      // con texto escrito, cambiar de parte no lo pierde y nace donde se ve
      await jvParte('hoy'); gdEscribe('JV3 a medias'); await jvParte('semana'); igual([gdIn().value, gdIn().placeholder], ['JV3 a medias', 'Nueva tarea para mañana'], 'lo escrito al cambiar de parte'); igual(await crea('JV3 a medias'), '2026-11-06', 'nació con el día de la parte de antes');
      // una sesión: su hoja, con el día de la parte
      gdFoco(); gdEscribe('JV3 sesión'); gdTipo('sesion'); await espera(30); gdIntro(); const h = await hojaCara('[data-ct="txt"]', 'la hoja de la sesión'); igual(mvTxt(h.querySelector('[data-ct-abre="fecha"] .v')), 'Vie 6 nov', 'la sesión no lleva el día de su parte');
      h.querySelector('[data-ct-a="no"]').click(); await espera(450); gdEscribe(''); gdTipo('tarea'); await espera(60);
    });
  });

  prueba('JV4', 'Marcar una en «Esta semana» y devolverla (D-763): al marcarla sale de su día y de su número y pasa a «Hechas hoy», al final de Hoy, abierto, tachada y con su hora; al desmarcarla allí vuelve a su día; y «Deshacer», en su aviso, la devuelve sin salir de Esta semana', async () => {
    await jvEn(async () => {
      await jvPon([{ id: 'tkjv4man00001', txt: 'JV4 mañana', fecha: '2026-11-06' }, { id: 'tkjv4hoy00001', txt: 'JV4 hoy', fecha: '2026-11-05' }]);
      await jvParte('semana'); igual(jvN(), [1, 1, 0], 'los números al empezar');
      clicCara('#movil [data-a="hecha"][data-id="tkjv4man00001"]'); await hasta(async () => !!(await M._in.idbGet('tareas', 'tkjv4man00001')).hecha, 15000, 'marcarla'); await jvListo();
      await hasta(() => /Tarea hecha\./.test(avisoCara()) && /Deshacer/.test(W.document.querySelector('#movil .toast.on').textContent), 4000, 'su aviso, sin «Deshacer»: ' + avisoCara());
      igual([jvN(), jvGr()], [[1, 0, 0], []], 'sigue en Esta semana o en su número');
      await jvParte('hoy'); const g = [...W.document.querySelectorAll('#movil main .mv-tks')].pop(); ok(/^Hechas hoy/.test(mvTxt(g.querySelector('h2'))) && g.querySelector('.tarea.hecha') && !W.document.querySelector('#movil [data-a="hhoy"]'), '«Hechas hoy» no sale abierto y al final');
      igual(mvTxt(g.querySelector('.tm')), 'Hecha a las 9:00', 'cuándo se hizo'); ok(/line-through/.test(W.getComputedStyle(g.querySelector('.tt')).textDecorationLine), 'sin tachar');
      clicCara('#movil [data-a="hecha"][data-id="tkjv4man00001"]'); await hasta(async () => !(await M._in.idbGet('tareas', 'tkjv4man00001')).hecha, 15000, 'desmarcarla'); await jvListo();
      igual(jvN(), [1, 1, 0], 'los números al devolverla'); await jvParte('semana'); igual(jvGr().map(x => x[1]), [['JV4 mañana']], 'no volvió a su día');
      // «Deshacer», sin salir de la parte
      sinAviso(); clicCara('#movil [data-a="hecha"][data-id="tkjv4man00001"]'); const b = await hasta(() => [...W.document.querySelectorAll('#movil .toast.on button')].find(x => /Deshacer/.test(x.textContent)), 15000, 'el botón «Deshacer»'); igual(jvGr(), [], 'marcada, sigue ahí');
      b.click(); await hasta(async () => !(await M._in.idbGet('tareas', 'tkjv4man00001')).hecha, 15000, '«Deshacer»'); await jvListo(); igual([W.location.hash, jvN(), jvGr().map(x => x[1])], ['#tareas/semana', [1, 1, 0], [['JV4 mañana']]], '«Deshacer» no la devuelve a su día');
    });
  });

  prueba('JV5', 'Vacío no es leyendo ni es un error (D-762): sin tareas, solo el campo, sin ningún aviso ni grupo; con un cliente elegido sin nada, los clientes siguen; mientras lee, «Leyendo…»; si no se pudo leer, su error con «Reintentar»; mirar las tres partes no escribe nada', async () => {
    await jvEn(async () => {
      await M.movil.releer(); await espera(80); const esc = contarEscrituras(), main = () => W.document.querySelector('#movil main');
      for (const v of ['semana', 'sinfecha', 'hoy']) { await jvParte(v); igual([jvGr().length, !!gdIn(), main().querySelectorAll('.lugar,.mal,.vacio,.titulo p').length, /[Nn]ada|0 tareas/.test(main().textContent)], [0, true, 0, false], 'vacío en ' + v); }
      igual([jvN(), esc.total], [[0, 0, 0], 0], 'los números, o mirar escribió');
      const L = M.movil._L, lista0 = M.personal.lista, t0 = L.tareas;
      try {
        L.tareas = null; let suelta; M.personal.lista = () => new W.Promise((r, no) => { suelta = no; }); W.location.hash = '#hoy'; await espera(150); W.location.hash = '#tareas'; await hasta(() => /Leyendo…/.test(mvTxt(main())), 3000, '«Leyendo…»'); igual(jvGr().length, 0, 'leyendo, con grupos');
        suelta(new W.Error('JV5')); await hasta(() => W.document.querySelector('#movil main .mal [data-a="reintentar"]'), 4000, 'el error con «Reintentar»'); ok(!gdIn(), 'con error, sale como vacío');
      } finally { M.personal.lista = lista0; L.tareas = t0; }
      clicCara('#movil main .mal [data-a="reintentar"]'); await hasta(() => gdIn(), 4000, '«Reintentar» no vuelve a leer');
    });
  });

  prueba('JV6', 'Crear sin conexión en cada parte (D-765, D-268): cada una espera en «sin subir» con el día de su parte, y al volver la red sube con él', async () => {
    await jvEn(async C => {
      for (const [v, fecha] of [['hoy', '2026-11-05'], ['semana', '2026-11-06'], ['sinfecha', undefined]]) {
        await jvParte(v); const txt = 'JV6 en ' + v; sinAviso(); gdEscribe(txt); C.corte.red = false; await gdCrea(); await hasta(() => /sin subir|espera/.test(avisoCara()), 15000, 'el aviso sin conexión en ' + v); await jvListo();
        igual(gdCola('mesa-movil-ops').map(o => [o.campo, o.valor.txt, o.valor.fecha]), [['tareaNueva', txt, fecha].map(x => x === undefined ? null : x)].map(x => x.map(y => y === null ? undefined : y)), 'la que espera en ' + v);
        C.corte.red = true; clicCara('#movil [data-a="sinsubir"]'); const h = await hojaCara('[data-sub]', 'la hoja «Sin subir»'); sinAviso(); h.querySelector('[data-sub]').click(); await hasta(async () => (await tareaDe(txt)).length, 15000, 'subirla en ' + v); await jvListo();
        igual((await tareaDe(txt))[0].fecha, fecha, 'el día con que subió en ' + v); ok(jvGr().some(g => g[1].includes(txt)), 'no sale en su parte: ' + v);
      }
      // sin red del todo, el campo lo dice y no deja crear
      W.dispatchEvent(new W.Event('offline')); await espera(150); try { ok(gdIn().disabled, 'sin red, el campo se puede usar'); } finally { W.dispatchEvent(new W.Event('online')); await espera(100); }
    });
  });

  prueba('JV7', 'La fila (D-767): el título a la izquierda y su cuándo a la derecha, alineados; debajo, a todo el ancho, si es sesión o reunión, su cliente y sus subtareas; sin nada debajo (una personal, D-860), sin hueco; un nombre larguísimo no se sale; lo pasado, en rojo; el aviso de una tarea de hoy abre Tareas y ahí está', async () => {
    await jvEn(async () => {
      const LARGO = 'JV7 ' + 'nombre larguísimo '.repeat(9) + 'X'.repeat(60);
      await jvPon([{ id: 'tkjv7larga001', txt: LARGO, fecha: '2026-10-20', cliente: CLIENTE, subtareas: [{ id: 's1', txt: 'uno', hecha: true }, { id: 's2', txt: 'dos', hecha: false }] }, { id: 'tkjv7corta001', txt: 'JV7 corta', fecha: '2026-11-05', hora: '18:00', personal: true }, { id: 'tkjv7sola0001', txt: 'JV7 sola', fecha: '2026-11-05', personal: true }, { id: 'tkjv7dura0001', txt: 'JV7 dura', fecha: '2026-11-04', fin: { fecha: '2026-11-07' } }]);
      const f = jvFila('tkjv7larga001'), caja = f.closest('.tarea').getBoundingClientRect(), tt = f.querySelector('.tt').getBoundingClientRect(), td = f.querySelector('.mv-td').getBoundingClientRect(), tm = f.querySelector('.tm').getBoundingClientRect();
      igual(mvTxt(f.querySelector('.mv-td')), 'hace 16 días', 'cuánto hace'); ok(tt.right <= td.left && td.right <= caja.right && Math.abs(td.top - tt.top) < 6 && tm.top >= tt.bottom - 1 && tm.width > tt.width, 'la fila larga, montada o salida: ' + json([tt, td, tm, caja]));
      igual(rgbDe(W.getComputedStyle(f.querySelector('.mv-td')).color).join(), rgbDe(gdCol('--red')).join(), 'lo pasado no va en rojo'); ok(/1\/2/.test(mvTxt(f.querySelector('.tm'))) && f.querySelector('.tm').textContent.includes(NOMBRE), 'debajo falta su cliente o sus subtareas: ' + mvTxt(f.querySelector('.tm')));
      ok(W.document.documentElement.scrollWidth <= W.innerWidth, 'la página se sale de lado');
      const c = jvFila('tkjv7corta001'), s = jvFila('tkjv7sola0001'); igual([mvTxt(c.querySelector('.mv-td')), !!c.querySelector('.tm'), !!s.querySelector('.tm'), !!s.querySelector('.mv-td')], ['18:00', false, false, false], 'sin nada debajo queda un hueco');
      { const r = s.closest('.tarea').getBoundingClientRect(), x = s.querySelector('.tt').getBoundingClientRect(), k = s.closest('.tarea').querySelector('.casilla').getBoundingClientRect(); ok(r.height >= 44 && Math.abs((r.top + r.bottom) / 2 - (x.top + x.bottom) / 2) <= 3 && Math.abs((k.top + k.bottom) / 2 - (x.top + x.bottom) / 2) <= 3, 'la de una línea, descentrada: ' + json([r, x, k])); }
      ok(/4.*7 nov/.test(mvTxt(jvFila('tkjv7dura0001').querySelector('.tm'))), 'lo de varios días no dice cuáles');
      // el aviso de una tarea abre «tareas»
      await irMovil('#hoy', '#movil main'); W.location.hash = '#tareas'; await hasta(() => jvFila('tkjv7corta001'), 4000, 'abrir su aviso no la enseña');
    });
  });

  prueba('JV8', 'La que se está creando y la que se está cambiando salen ya en su sitio (D-763, D-271): con un servidor lento, la nueva sale en el grupo del día con que nace y cuenta; una fecha cambiada la lleva a su parte antes de guardarse', async () => {
    await jvEn(async C => {
      await jvPon([{ id: 'tkjv8mueve001', txt: 'JV8 se mueve', fecha: '2026-11-05' }]); await jvParte('semana');
      C.corte.demora = 500; gdEscribe('JV8 nueva'); await gdCrea(); await hasta(() => W.document.querySelector('#movil main .mv-nueva'), 2000, 'la que se está creando');
      igual([jvGr(), jvN()], [[[jvGr()[0][0], ['JV8 nueva']]], [1, 1, 0]], 'mientras se guarda'); ok(/^Mañana, vie 6/.test(jvGr()[0][0]), 'no en su día: ' + jvGr()[0][0]);
      C.corte.demora = 0; await hasta(async () => (await tareaDe('JV8 nueva')).length, 15000, 'crearla'); await jvListo(); ok(!W.document.querySelector('#movil main .mv-nueva') && jvN()[1] === 1, 'guardada, sale dos veces');
      await jvParte('hoy'); clicCara('#movil [data-a="tver"][data-id="tkjv8mueve001"]'); const h = await hojaCara('[data-ed="txt"]', 'la hoja'); h.querySelector('[data-ed-abre="fecha"]').click();
      { const b = await hasta(() => W.document.querySelector('#movil .hoja [data-dia="2026-11-06"]'), 3000, 'sin el día 6 en su calendario'); await espera(60); b.click(); await espera(60); } C.corte.demora = 500; clicCara('#movil .hoja [data-ed-a="guardar"]'); await hasta(() => jvN()[0] === 0 && jvN()[1] === 2, 2500, 'cambiar su fecha no la lleva ya a su parte: ' + json(jvN())); C.corte.demora = 0; await jvListo();
      igual((await M._in.idbGet('tareas', 'tkjv8mueve001')).fecha, '2026-11-06', 'su fecha');
    });
  });
  // ---- /clientes-tareas · lote 2 ----


  // ---- clientes-tareas · lote 4 ----
  // «Inicio», la primera parte de Clientes en el iPhone (D-776 a D-781). Lo dice el núcleo (R.inicio) y la cara lo dibuja tal cual
  const jxG = l => (l || []).map(g => [g.t, ...g.l.map(x => [x.nombre + (x.tag ? ` [${x.tag}]` : ''), x.motivo ? `${sp(x.motivo.txt)}${x.motivo.cola ? ' · ' + sp(x.motivo.cola) : ''}` : '', x.tono, sp(x.dcha), x.otros.map(o => o.k + (o.tarde ? '!' : '')).join(' ')])]);
  const jxLee = async (ests, mios) => { await M.flush(); const R = await M.personal.datos({}), l = R.inicio(ests); return jxG(mios ? l.map(g => ({ ...g, l: g.l.filter(x => mios.has(x.id)) })).filter(g => g.l.length) : l); };
  // lo mismo, de lo que se ve en el iPhone
  const jxS = s => [...W.document.querySelectorAll('#movil ' + s)];
  const jxVe = () => jxS('.mv-in').map(g => [sp(g.querySelector('h2').firstChild.textContent).trim(), ...[...g.querySelectorAll('.mv-inf')].map(b => { const m = b.querySelector('.mv-inm'), t = b.querySelector('.mv-intg'), c = m && m.querySelector('.mv-inc'), o = b.querySelector('.mv-ino'), d = b.querySelector('.mv-ind');
    return [b.querySelector('.mv-inn').textContent + (t ? ` [${t.textContent}]` : ''), m ? sp((c ? m.querySelector('.mv-inz').textContent : m.textContent)).trim() + (c ? sp(c.textContent) : '') : '', m ? (m.classList.contains('tarde') ? 'tarde' : m.classList.contains('pide') ? 'pide' : '') : '', d ? sp(d.textContent) : '', o ? [...o.querySelectorAll('[data-k]')].map(x => x.dataset.k + (x.classList.contains('tarde') ? '!' : '')).join(' ') : '']; })]);
  const jxNum = () => jxS('.mv-in h2 .n').map(n => +n.textContent);
  const jxEsp = (id, txt, o = {}) => M.personal._p.hacer([{ id, despues: { id, tipo: 'esporadico', txt, creada: '2026-10-14T09:00:00.000Z', at: new Date().toISOString(), ...o } }]);
  const jxMes = async (id, name, month, slots) => { await M.init({ client: id, clientName: name, month, slots: slots.map(s => ({ ...s, id: `${id}-${s.id}` })), past: [], force: true }); await M.flush(); };   // sus ids, solo suyos: con el mismo, dos clientes comparten la publicación
  // el iPhone en Clientes, con su reloj; `parte`, la que la pestaña recordaba (nada: la primera vez)
  const jxMovil = (t, fn, o = {}) => enMovilPagina(async () => {
    W.MESA._test.reloj(Date.parse(t)); await M.movil.releer(); (await hasta(() => W.document.querySelector('#movil .tab[data-ir="clientes"]'), 6000, 'Clientes')).click(); await hasta(() => jxS('[data-a="cvista"]').length, 6000, 'el selector');
    await fn(); }, o);
  const jxCero = v => { W.sessionStorage.removeItem('mesa-movil-cest'); if (v) W.sessionStorage.setItem('mesa-movil-cvista', v); else W.sessionStorage.removeItem('mesa-movil-cvista'); };
  const jxFin = async ids => { jxCero(); for (const id of ids || []) try { await M.removeClient(id); } catch (e) { /* */ } await jwFin(); };

  prueba('JX1', 'Quién sale en «Inicio» (D-777): los mensuales activos y los leads, siempre; un esporádico activo, si tiene algo que hacer o próximo; en pausa, terminado o cancelado, solo si debe algo, con su etiqueta; un grupo vacío no sale; el que está cambiando de estado, ya como quedará', async () => {
    relojEn('2026-11-10T10:00:00+01:00'); const ids = ['jx-a', 'jx-l', 'jx-p', 'jx-q', 'jx-r', 'jx-t', 'jx-c'], mios = new Set([...ids, 'jx1e1', 'jx1e2', 'jx1e3', 'jx1e4']);
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 28)]); await jwPon({ r1: 'programado' });
      for (const [id, n, e] of [['jx-a', 'Activo sin nada'], ['jx-l', 'Lead sin nada', 'lead'], ['jx-p', 'Pausa sin deber', 'pausa'], ['jx-q', 'Pausa retrasada', 'pausa'], ['jx-r', 'Pausa sin vencimiento', 'pausa'], ['jx-t', 'Terminado que debe', 'terminado'], ['jx-c', 'Cancelado que debe', 'cancelado']]) { await jwCli(id, n); if (e) ok((await M.estadoCliente(id, e)).ok, 'sin poner en ' + e); }
      await jxEsp('jx1e1', 'Esporádico sin nada'); await jxEsp('jx1e2', 'Esporádico con cita'); await jxEsp('jx1e3', 'Esporádico lead', { estado: 'lead' }); await jxEsp('jx1e4', 'Esporádico en pausa', { estado: 'pausa' });
      await M.sesiones._test.crear({ txt: 'Sesión JX1', clase: 'foto', fecha: '2026-11-14', hora: '16:30', cliente: 'jx1e2' }); await M.sesiones._test.crear({ txt: 'Sesión JX1 b', clase: 'foto', fecha: '2026-11-15', hora: '16:30', cliente: 'jx1e4' });
      await jwRamo('jx-q', { importe: 520, vence: '2026-10-29' }); await jwRamo('jx-r', { importe: 90, vence: '' }); await jwRamo('jx-t', { importe: 180, vence: '2026-11-20' }); await jwRamo('jx-c', { importe: 70, vence: '2026-11-09' });
      igual(await jxLee(null, mios), [
        ['Hoy', ['Pausa retrasada [En pausa]', '520 €, 12 días tarde', 'tarde', '', ''], ['Cancelado que debe [Cancelado]', '70 €, 1 día tarde', 'tarde', '', '']],
        ['Al día', ['Esporádico con cita', 'Sesión, 16:30', '', 'sáb 14', ''], ['Terminado que debe [Terminado]', 'Vence, 180 €', '', 'vie 20', ''], ['Activo sin nada', '', '', '', ''], ['Lead sin nada [Lead]', '', '', '', ''], ['Pausa sin vencimiento [En pausa]', 'Pendiente, 90 €', '', '', ''], ['Esporádico lead [Lead]', '', '', '', '']]
      ], 'quién sale');
      ok(!(await jxLee()).some(g => g.length < 2 || !['Hoy', 'Pronto', 'Esperando al cliente', 'Al día'].includes(g[0])), 'un grupo vacío o con otro nombre');
      // guardándose: uno activo pasa a «En pausa» (deja de salir, no debe nada), y el de la pausa, a «Activo» (sin etiqueta)
      const l = await jxLee(new W.Map([['jx-a', 'pausa'], ['jx-p', 'activo'], ['jx1e2', 'terminado']]), mios), n = l.flatMap(g => g.slice(1).map(x => x[0]));
      igual([n.includes('Activo sin nada'), n.includes('Pausa sin deber'), n.some(x => /^Esporádico con cita/.test(x))], [false, true, false], 'el estado que se guarda: ' + json(n));
      igual((await jxLee(null, mios)).length, 2, 'mirar con otro estado cambió lo de siempre');
      // uno activo que debe algo sin fecha: no le añade motivo, ni saca a un esporádico; dos pendientes de uno en pausa, sumados
      await jwRamo('jx-a', { importe: 60, vence: '' }); await jwRamo('jx1e1', { importe: 60, vence: '' }); await jwRamo('jx-r', { importe: 30.5, vence: '', periodo: '2026-10' });
      { const v = (await jxLee(null, mios)).flatMap(g => g.slice(1)); igual([v.find(x => x[0] === 'Activo sin nada')[1], v.some(x => /^Esporádico sin nada/.test(x[0])), v.find(x => /^Pausa sin venc/.test(x[0]))[1]], ['', false, 'Pendiente, 120,50 €'], 'lo que se debe sin fecha'); }
      // nadie que enseñar: ningún grupo, ni un vacío inventado
      const todos = new W.Map([...M._in.CL.map(c => [c.id, 'pausa']), ...['jx1e1', 'jx1e2', 'jx1e3', 'jx1e4'].map(i => [i, 'pausa'])]); await M._test.cobBorrarTodo(); igual((await M.personal.datos({})).inicio(todos), [], 'sin nadie');
    } finally { await jxFin(ids); }
  });

  prueba('JX2', 'Las tres situaciones del dibujo de «Inicio» (D-776), con el reloj en su día: un martes normal, todo en orden, y cobros, pausas y alguien nuevo: los grupos, su orden, sus palabras, su color y sus números, en el iPhone', async () => {
    const N = { 'jx-no': 'Nordés', 'jx-ro': 'Hotel Roca', 'jx-ma': 'Bar Marina', 'jx-ol': 'Casa Olivo', 'jx-mo': 'Finca El Molino', 'jx-fa': 'Estudio Faro', 'jx-in': 'Taller Índigo', 'jx-ac': 'Agua Clara', 'jx-vn': 'Villa Nara' }, ids = Object.keys(N), base = new Set(['jx2ld', 'jx2cb', ...ids]);
    const D12 = '2026-12', E1 = '2027-01', T = '2026-12-22T10:00:00+01:00', P = (n, t, d, h, m = D12) => ({ ...jwP(n, t, d, h, m), id: `${m}-${n}` });
    const mes = async (id, l, m = D12) => { await jxMes(id, N[id], m, l); }, prog = async (id, l, m = D12) => { await M.open(`${id}-${m}`); for (const i of l) { const r = M.setEstado(`${id}-${m}-${i}`, 'programado'); ok(!r[0].error, id + ' ' + i + ': ' + json(r)); } await M.flush(); };
    const reu = (id, f, h) => M.sesiones._test.crear({ txt: 'Reunión JX2', clase: 'reunion', fecha: f, hora: h, cliente: id }), ses = (id, f, h) => M.sesiones._test.crear({ txt: 'Sesión JX2', clase: 'foto', fecha: f, hora: h, cliente: id });
    const solo = l => l.map(g => [g[0], ...g.slice(1).filter(x => Object.values(N).concat('Lucía y Dani', 'Casa Brisa').some(n => x[0] === n || x[0].startsWith(n + ' [')))]).filter(g => g.length > 1);
    const FIN = [['Lucía y Dani', 'Sesión, 16:30', '', 'dom 27', ''], ['Taller Índigo', 'Foto, 19:00', '', 'dom 27', ''], ['Agua Clara', 'Entrega', '', 'sáb 2 ene', ''], ['Villa Nara', 'Vence, 180 €', '', 'lun 4 ene', ''], ['Casa Brisa', 'Sesión, 10:00', '', 'vie 8 ene', '']];
    const mira = async (esp, que) => { jxCero(); await jxMovil(T, async () => { await hasta(() => jxS('.mv-in').length, 6000, 'los grupos'); const v = jxVe(); igual(solo(v), esp, que); igual(jxNum(), v.map(g => g.length - 1), que + ': los números'); igual(jxG((await M.personal.datos({})).inicio()), v, que + ': lo que se ve no es lo del núcleo'); ok(!jxS('.vacio, .mal, .lugar, .mv-cest, .titulo p').length, que + ': un aviso, la píldora o una línea bajo el título'); }); };
    try {
      relojEn('2026-12-01T10:00:00+01:00'); await sinTareas(); await tablero([jwP(1, 'Foto', 30, '19:00', D12)], { mes: D12 }); await jwPon({ 'r1-2026-12': 'programado' });
      for (const id of ids) await jwCli(id, N[id], id === 'jx-ro' || id === 'jx-ac' ? { servicio: 'contenido' } : {}); await jxEsp('jx2ld', 'Lucía y Dani'); await jxEsp('jx2cb', 'Casa Brisa'); await M._in.ent.leer();
      const roca = await M._in.ent.nueva({ cliente: 'jx-ro', fecha: '2026-12-20', que: 'Reels', cuanto: '4 reels' }); await M._in.ent.nueva({ cliente: 'jx-ac', fecha: '2027-01-02', que: 'Reels', cuanto: '4 reels' }); const tk = await M.personal.tarea({ txt: 'Mandar el guion', cliente: 'jx-ro', fecha: '2026-12-21' });
      await mes('jx-no', [P(1, 'Foto', 22), P(2, 'Reel', 24)]); await mes('jx-ma', [P(1, 'Carrusel', 23), P(2, 'Foto', 27)]); await mes('jx-ol', [P(1, 'Foto', 26)]); await mes('jx-fa', [P(1, 'Carrusel', 23), P(2, 'Foto', 26)]); await mes('jx-in', [P(1, 'Foto', 27)]);
      for (const id of ['jx-no', 'jx-ma', 'jx-fa', 'jx-in']) await jxMes(id, N[id], E1, [P(1, 'Foto', 20, '19:00', E1)]);
      await prog('jx-ma', [1]); await prog('jx-ol', [1]); await prog('jx-fa', [1, 2]); await prog('jx-in', [1]); await prog('jx-no', [2]);
      await reu('jx-mo', '2026-12-23', '17:30'); await ses('jx2ld', '2026-12-27', '16:30'); await ses('jx2cb', '2027-01-08', '10:00'); await jwRamo('jx-vn', { importe: 180, vence: '2027-01-04', emitida: '2026-12-01', periodo: D12 }); const deuda = await jwRamo('jx-no', { importe: 600, vence: '2026-12-15', emitida: '2026-12-01', periodo: D12 });
      relojEn(T);
      await mira([['Hoy', ['Nordés', 'Foto de las 19:00, sin programar', 'pide', '', 'cobro!'], ['Hotel Roca', 'Entrega, 2 días tarde', 'tarde', '', 'tarea!']],
        ['Pronto', ['Bar Marina', 'Sin programar desde el dom 27', 'pide', '', ''], ['Casa Olivo', 'Enero sin crear', 'pide', '', '']],
        ['Al día', ['Finca El Molino', 'Reunión, 17:30', '', 'mañana', ''], ['Estudio Faro', 'Carrusel, 19:00', '', 'mañana', ''], ...FIN]], 'un martes normal');
      // todo en orden: solo «Al día»
      relojEn('2026-12-01T10:00:00+01:00'); await prog('jx-no', [1]); await prog('jx-ma', [2]); relojEn(T); await jxMes('jx-ol', N['jx-ol'], E1, [P(1, 'Foto', 20, '19:00', E1)]); await M._in.ent.cambiar(roca.id, { entregada: '2026-12-20' }); await M._test.cobBorrarTodo(); await jwRamo('jx-vn', { importe: 180, vence: '2027-01-04', emitida: '2026-12-01', periodo: D12 }); { await M.personal._p.cargarTK(); const k = (await M._in.idbAll('tareas')).find(x => x.txt === 'Mandar el guion' && x.cliente === 'jx-ro'); ok(k && tk, 'sin la tarea'); await M.personal._p.hacer([{ id: k.id, antes: k, despues: { ...k, hecha: '2026-12-21T10:00:00.000Z', at: new Date().toISOString() } }]); }
      await mira([['Al día', ['Nordés', 'Foto, 19:00', '', 'hoy', ''], ['Finca El Molino', 'Reunión, 17:30', '', 'mañana', ''], ['Bar Marina', 'Carrusel, 19:00', '', 'mañana', ''], ['Estudio Faro', 'Carrusel, 19:00', '', 'mañana', ''], ['Casa Olivo', 'Foto, 19:00', '', 'sáb 26', ''], ...FIN, ['Hotel Roca', '', '', '', '']]], 'todo en orden');
      // cobros, pausas y alguien nuevo
      await reu('jx-mo', '2026-12-22', '17:30'); ok((await M.estadoCliente('jx-mo', 'lead')).ok && (await M.estadoCliente('jx-fa', 'pausa')).ok, 'los estados'); await jwRamo('jx-fa', { importe: 520, vence: '2026-12-10', emitida: '2026-12-01', periodo: D12 }); await jwRamo('jx-no', { importe: 600, vence: '2026-12-15', emitida: '2026-12-01', periodo: D12 });
      await CB().acuGuardar('jx-ol', { pago: 'mensual', renegociar: '2027-01-05' }); await M.open(`jx-ma-${D12}`); relojEn('2026-12-18T10:00:00+01:00'); const s2 = `jx-ma-${D12}-2`; await poner(s2, [await foto('jx.jpg')]); M.loadCaptions([{ slotId: s2, options: [{ tone: 'Cercano', text: 'uno' }, { tone: 'Profesional', text: 'dos' }, { tone: 'Poético', text: 'tres' }] }]); M._test.setSlot(s2, { caption: { ...slot(s2).caption, pick: 1 } }); { const r = M.setEstado(s2, 'aprobar'); ok(!r[0].error, 'por aprobar: ' + json(r)); } await M.flush(); relojEn(T);
      await mira([['Hoy', ['Finca El Molino [Lead]', 'Reunión, 17:30', 'pide', '', ''], ['Estudio Faro [En pausa]', '520 €, 12 días tarde', 'tarde', '', ''], ['Nordés', '600 €, 7 días tarde', 'tarde', '', '']],
        ['Pronto', ['Casa Olivo', 'Renegociar antes del 5 ene', 'pide', '', '']], ['Esperando al cliente', ['Bar Marina', 'Su visto bueno, desde el vie 18', '', '', '']], ['Al día', ...FIN, ['Hotel Roca', '', '', '', '']]], 'cobros, pausas y alguien nuevo'); ok(deuda && base.size, 'sin sembrar');
    } finally { await jxFin(ids); }
  });

  prueba('JX3', 'Cada motivo, con su tono (D-778): rojo lo que llega tarde, terracota lo que toca o falta, neutro lo que espera al cliente y lo que va al día; y lo tarde de los demás motivos', async () => {
    relojEn('2026-11-10T10:00:00+01:00'); const X = M._in, C = CLIENTE, mio = new Set([C]), mira = async (g, txt, tono, que, otros = '', dcha = '') => igual(await jxLee(null, mio), [[g, [NOMBRE, txt, tono, dcha, otros]]], que);
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 10), jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado' }); await mira('Hoy', 'Foto de las 19:00, sin programar', 'pide', 'hoy, sin programar');
      await tablero([jwP(1, 'Reel', 10), jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado' }); await mira('Hoy', 'Reel de las 19:00, a mano', 'pide', 'un reel, a mano');
      await tablero([jwP(1, 'Foto', 10, ''), jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado' }); await mira('Hoy', 'Foto de hoy, sin programar', 'pide', 'hoy, sin hora');
      await tablero([jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado' }); M._in.S.historias = [1, 2].map(i => ({ id: 'jx3h' + i, date: `2026-11-10T1${i}:00:00.000Z`, name: 'H' + i, photos: [] })); M._in.save(); await M.flush(); await mira('Hoy', '2 historias de hoy, sin programar', 'pide', 'historias de hoy');
      M._in.S.historias = []; M._in.save(); await M.flush(); await M._test.campBorrarTodo(); const cmp = d => M.campanas.cargar([{ cliente: C, nombre: 'Campaña JX3', ancla: { fecha: '2026-11-30' }, entregables: [{ nombre: 'Anuncio', tipo: 'Anuncio', d, estado: 'pendiente' }] }]);
      ok((await cmp(-22)).ok, 'la campaña'); await mira('Hoy', 'Entrega, 2 días tarde', 'tarde', 'un entregable de campaña, pasado'); await M._test.campBorrarTodo(); ok((await cmp(-20)).ok, 'la campaña'); await mira('Hoy', 'Entrega, hoy', 'pide', 'un entregable de campaña, hoy'); await M._test.campBorrarTodo();
      await tablero([jwP(1, 'Foto', 10, '09:00'), jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado' }); await mira('Hoy', 'Foto de las 09:00, sin publicar', 'tarde', 'hoy, ya pasada');
      await jwAntes({ r1: 'programado' }); M._test.zfPoner([{ mesa: `${C}-${MES}|r1`, evento: 'post.failed', categoria: 'auth_expired', programada: '2026-11-10T08:00:00.000Z', hora: '2026-11-10T08:00:40.000Z' }]); await mira('Hoy', 'No se publicó a las 09:00', 'tarde', 'Zernio falló'); M._test.zfPoner([{ mesa: `${C}-${MES}|r1`, evento: 'post.partial', categoria: 'auth_expired', programada: '2026-11-10T08:00:00.000Z', hora: '2026-11-10T08:00:40.000Z' }]); await mira('Hoy', 'Salió a medias a las 09:00', 'tarde', 'salió a medias'); M._test.zfPoner([]);
      await tablero([jwP(1, 'Carrusel', 8), jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado' }); await mira('Hoy', 'Carrusel del dom 8, sin publicar', 'tarde', 'otro día');
      await tablero([jwP(1, 'Foto', 5, '19:00', '2026-10')], { mes: '2026-10' }); await jwAntes({ 'r1-2026-10': 'programado' }, '2026-10-01'); await mira('Hoy', 'Noviembre sin crear', 'pide', 'el mes en curso');
      await tablero([jwP(1, 'Foto', 14), jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado' }); await mira('Pronto', 'Sin programar desde el sáb 14', 'pide', 'en 7 días');
      await jwPon({ r1: 'aprobar' }); await mira('Esperando al cliente', 'Su visto bueno, desde hoy', '', 'su visto bueno'); await jwPon({ r1: 'noaprobado' }); await mira('Esperando al cliente', 'No lo aprobó', '', 'dijo que no');
      await jwPon({ r1: 'programado' }); await mira('Al día', 'Foto, 19:00', '', 'al día', '', 'sáb 14');
      relojEn('2026-11-17T10:00:00+01:00'); await mira('Pronto', 'Diciembre sin crear', 'pide', 'el mes que viene'); relojEn('2026-11-10T10:00:00+01:00');
      // con el ciclo del 15, el mes en curso y el que viene son los suyos, también de un año a otro
      { await jxMes('jx-c15', 'Ciclo del 15', '2026-11', [jwP(1, 'Foto', 20)]); await M.updateClient('jx-c15', { cycleDay: 15 }); await jwPon({ 'jx-c15-r1': 'programado' }); const v = async d => { relojEn(d + 'T10:00:00+01:00'); const l = (await jxLee(null, new Set(['jx-c15']))).find(g => /sin crear/.test(g[1][1])); return l ? [l[0], l[1][1]] : null; };
        igual([await v('2026-11-30'), await v('2026-12-01'), await v('2026-12-14'), await v('2026-12-15')], [null, ['Pronto', '15 dic – 14 ene sin crear'], ['Pronto', '15 dic – 14 ene sin crear'], ['Hoy', '15 dic – 14 ene sin crear']], 'el ciclo del 15');
        await jxMes('jx-c15', 'Ciclo del 15', '2026-12', [jwP(1, 'Foto', 28, '19:00', '2026-12')]); await M.updateClient('jx-c15', { cycleDay: 15 }); relojEn('2026-12-20T10:00:00+01:00'); await jwPon({ 'jx-c15-r1-2026-12': 'programado' }); igual([await v('2027-01-03'), await v('2027-01-15')], [['Pronto', '15 ene – 14 feb sin crear'], ['Hoy', '15 ene – 14 feb sin crear']], 'de un año a otro'); relojEn('2026-11-10T10:00:00+01:00'); await M.removeClient('jx-c15'); await M.open(`${C}-${MES}`); }
      // cuatro motivos: el primero manda; los demás, tres iconos, y en rojo el que llega tarde
      await M.personal.tarea({ txt: 'Mandar el guion JX3', cliente: C, fecha: '2026-11-08' }); await mira('Hoy', 'Mandar el guion JX3 · hace 2 días', 'tarde', 'una tarea pasada');
      await jwRamo(C, { vence: '2026-11-03' }); await mira('Hoy', '600 €, 7 días tarde', 'tarde', 'una factura', 'tarea!');
      await CB().acuGuardar(C, { pago: 'mensual', renegociar: '2026-11-20' }); await M.sesiones._test.crear({ txt: 'Reunión JX3', clase: 'reunion', fecha: '2026-11-10', hora: '17:30', cliente: C }); await jwPon({ r1: 'aprobado' });
      await mira('Hoy', 'Reunión, 17:30', 'pide', 'cinco motivos', 'cobro! tarea! pub');
      const u = (await M.personal.datos({})).inicio().flatMap(g => g.l).find(x => x.id === C); igual(u.otrosTxt, 'También: cobro tarde, tarea tarde y publicación', 'lo que oye un lector de pantalla');
      await sinTareas(); await M._test.cobBorrarTodo(); await jwPon({ r1: 'programado' }); await CB().acuGuardar(C, { pago: 'mensual', renegociar: '2026-11-20' }); await mira('Pronto', 'Renegociar antes del 20 nov', 'pide', 'el acuerdo'); await CB().acuGuardar(C, { pago: 'mensual', renegociar: '2026-11-07' }); await mira('Hoy', 'Renegociar, 3 días tarde', 'tarde', 'el acuerdo, pasado'); await CB().acuGuardar(C, { pago: 'mensual', renegociar: '2026-11-10' }); await mira('Hoy', 'Renegociar, hoy', 'pide', 'el acuerdo, hoy');
      await CB().acuGuardar(C, null); await M.sesiones._test.crear({ txt: 'Sesión pasada JX3', clase: 'foto', fecha: '2026-11-07', hora: '10:00', cliente: C }); await mira('Hoy', 'Sesión pasada JX3 · hace 3 días', 'tarde', 'una sesión pasada'); await sinTareas();
      await M.personal.tarea({ txt: 'Tarea de hoy JX3', cliente: C, fecha: '2026-11-10' }); await CB().acuGuardar(C, null); await mira('Hoy', 'Tarea de hoy JX3', 'pide', 'una tarea de hoy');
    } finally { try { await CB().acuGuardar(CLIENTE, null); } catch (e) { /* */ } await M._test.campBorrarTodo(); await jxFin(); }
  });

  prueba('JX4', '«Inicio», la primera parte de Clientes (D-776, D-780): se abre la primera vez y después la pestaña recuerda la última; el título, «Clientes», sin píldora ni línea debajo; tres botones que la app lee, cada uno con su número, que caben a 375 px y no se mueven al elegir; en el PC no está', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 10)]); await hfCli2(); await jxEsp('jx4e', 'Esporádico JX4'); jxCero();
      await jxMovil('2026-11-10T10:00:00+01:00', async () => {
        const b = () => jxS('.main .seg [data-a="cvista"]'), on = () => b().filter(x => x.classList.contains('on')).map(x => x.dataset.v), t = () => jxS('.titulo h1').map(x => x.textContent);
        igual([b().map(x => [x.dataset.v, x.firstChild.nodeType, x.firstChild.textContent.trim(), /^\d+$/.test(x.querySelector('.num').textContent)]), on(), t()], [[['inicio', 3, 'Inicio', true], ['mensuales', 3, 'Mensuales', true], ['esporadicos', 3, 'Esporádicos', true]], ['inicio'], ['Clientes']], 'la primera vez');
        igual([jxS('.mv-cest').length, jxS('.titulo p').length, jxS('.clis').length], [0, 0, 0], 'la píldora, una línea o las tarjetas'); igual(+b()[0].querySelector('.num').textContent, jxS('.mv-inf').length, 'su número no es el de sus filas');
        const caja = () => b().map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.left * 2), Math.round(r.width * 2)]; });
        for (const w of [375, 393]) { fr$().style.width = w + 'px'; await espera(120); b()[0].click(); await espera(60); const c0 = caja(); for (const x of b()) ok(x.scrollWidth <= x.clientWidth && x.getBoundingClientRect().right <= w - 16 && x.getBoundingClientRect().height >= 36 && W.getComputedStyle(x).whiteSpace === 'nowrap', `a ${w} px no cabe «${x.textContent}»`); for (const v of ['mensuales', 'esporadicos', 'inicio']) { b().find(x => x.dataset.v === v).click(); await espera(60); igual(caja(), c0, `a ${w} px, al elegir ${v}, se mueven`); } }
        const h = W.history.length; b()[1].click(); await espera(60); igual([on(), t(), W.sessionStorage.getItem('mesa-movil-cvista'), jxS('.mv-in').length, jxS('.mv-cest').length], [['mensuales'], ['Mensuales'], 'mensuales', 0, 1], 'Mensuales'); b()[2].click(); await espera(60); igual([on(), t()], [['esporadicos'], ['Esporádicos']], 'Esporádicos');
        b()[0].click(); await espera(60); igual([on(), t(), W.sessionStorage.getItem('mesa-movil-cvista'), W.history.length, W.location.hash], [['inicio'], ['Clientes'], 'inicio', h, '#clientes'], 'de vuelta');
      });
      for (const [v, t] of [['mensuales', 'Mensuales'], ['esporadicos', 'Esporádicos'], ['inicio', 'Clientes'], ['loquesea', 'Clientes']]) { jxCero(v); await jxMovil('2026-11-10T10:00:00+01:00', async () => igual(jxS('.titulo h1').map(x => x.textContent), [t], 'recordaba ' + v)); }
      await paginaAbierta(); await taAbrir({ cvista: 'mensuales', plg: { tareas: true, clientes: false, avisos: false } }); igual(qa('[data-pp="cvista"]').map(x => x.dataset.v), ['mensuales', 'esporadicos'], 'en el PC');
    } finally { await jxFin(); }
  });

  prueba('JX5', 'Tocar una fila de «Inicio» (D-779): abre su mes en Lista, la página de uno de solo contenido o la de un esporádico, lo mismo que su tarjeta; quien nunca ha tenido un mes no abre nada; «Atrás» y el gesto devuelven a «Inicio», a la misma altura, aunque entretanto se haya vuelto a leer', async () => {
    relojEn('2026-11-10T10:00:00+01:00'); const ids = Array.from({ length: 12 }, (_, i) => 'jx5-' + i);
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 10)]); await hfCli2({ servicio: 'contenido' }); await M.updateClient(CLIENTE2, { servicio: 'contenido' }); for (const [i, id] of ids.entries()) await jwCli(id, 'Cliente JX5 ' + i); await jxEsp('jx5e', 'Esporádico JX5'); await M.sesiones._test.crear({ txt: 'Sesión JX5', clase: 'foto', fecha: '2026-11-14', hora: '16:30', cliente: 'jx5e' }); jxCero();
      await jxMovil('2026-11-10T10:00:00+01:00', async () => {
        const f = id => W.document.querySelector(`#movil .mv-inf[data-c="${id}"]`), hash = () => decodeURIComponent(W.location.hash);
        await hasta(() => f(CLIENTE), 6000, 'sus filas'); const va = {}; for (const id of [CLIENTE, CLIENTE2]) va[id] = f(id).dataset.ir;
        ok(f(ids[0]).disabled && !f(ids[0]).dataset.ir && !f(ids[0]).querySelector('.chev svg'), 'quien no ha tenido un mes parece que abre algo');
        jxS('[data-a="cvista"][data-v="mensuales"]')[0].click(); await espera(80); ok(jxS('.cli').some(x => x.dataset.ir === va[CLIENTE]) && jxS('.cli').some(x => x.dataset.ir === va[CLIENTE2]), 'su tarjeta abre otra cosa'); jxS('[data-a="cvista"][data-v="inicio"]')[0].click(); await espera(80);
        for (const [id, h] of [[CLIENTE, `#mes/${CLIENTE}-${MES}/lista/${MES}`], [CLIENTE2, `#cli/${CLIENTE2}`], ['jx5e', '#esp/jx5e']]) for (const como of ['boton', 'gesto', 'releida']) {
          W.scrollTo(0, 99999); await espera(80); const y = W.scrollY; ok(y > 60, 'la lista no se desliza: ' + y); const b0 = f(id).getBoundingClientRect().top;
          f(id).click(); await hasta(() => hash() === h, 4000, h); await espera(250); ok(/Clientes/.test(mvTxt(W.document.querySelector('#movil .back'))), 'no dice «Clientes»'); W.scrollTo(0, 0);
          if (como === 'releida') { M.movil._L.clientes = null; W.history.back(); } else if (como === 'gesto') W.history.back(); else clicCara('#movil .back');
          await hasta(() => hash() === '#clientes' && f(id), 6000, 'de vuelta en «Inicio»'); await hasta(() => Math.abs(W.scrollY - y) < 2, 1500, `con ${como}, a otra altura`).catch(e => { throw new Error(`${e.message}: ${W.scrollY} y no ${y}`); });
          ok(Math.abs(f(id).getBoundingClientRect().top - b0) < 2, 'la fila, en otro sitio');
          if (como === 'gesto') {   // y lo que se guardó o llegó entretanto, que acaba después de volver: ni «Leyendo…» ni un salto
            let ley = false; const ob = new W.MutationObserver(() => { if (/Leyendo…/.test(mvTxt(W.document.querySelector('#movil main')))) ley = true; }); ob.observe(W.document.getElementById('movil'), { childList: true, subtree: true });
            const antes = M.movil._L.clientes; await M.movil._t.releerTodo(); await hasta(() => M.movil._L.clientes && M.movil._L.clientes !== antes, 4000, 'tras guardar, no se lee otra vez'); await espera(120); igual([W.scrollY, ley, !!f(id)], [y, false, true], 'tras guardar, salta');
            f(id).click(); await hasta(() => hash() === h, 4000, h); await espera(200); const p = M.movil.releer(); W.history.back(); await p; await hasta(() => f(id) && Math.abs(W.scrollY - y) < 2, 1500, 'releída a medio volver, a otra altura'); await espera(200); igual([W.scrollY, !!M.movil._L.clientes], [y, true], 'releída a medio volver, salta'); ob.disconnect();
          }
        }
        // elegir otra parte o la pestaña empieza arriba
        W.scrollTo(0, 99999); await espera(60); W.document.querySelector('#movil .tab[data-ir="hoy"]').click(); await espera(200); W.document.querySelector('#movil .tab[data-ir="clientes"]').click(); await espera(300); igual(W.scrollY, 0, 'por la pestaña no empieza arriba');
      }, { w: 375, h: 667 });
    } finally { try { await M.updateClient(CLIENTE2, { servicio: '' }); } catch (e) { /* */ } await jxFin(ids); }
  });

  prueba('JX6', '«Inicio», al día sin salir (D-776): cambia el día con la app abierta y «mañana» pasa a ser hoy; llega un cambio de otro aparato mientras se mira; pasa la hora de una publicación; uno nuevo sin nada sale al final solo con su nombre; mirar no escribe', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 11), jwP(2, 'Foto', 14)]); await jwPon({ r1: 'programado', r2: 'programado' }); await M.sesiones._test.crear({ txt: 'Reunión JX6', clase: 'reunion', fecha: '2026-11-11', hora: '09:30', cliente: CLIENTE }); await jwCli('jx-nuevo', 'Finca JX6'); jxCero();
      await jxMovil('2026-11-10T10:00:00+01:00', async () => {
        const v = n => { for (const g of jxVe()) for (const x of g.slice(1)) if (x[0] === n) return [g[0], ...x.slice(1)]; return null; }, reloj = s => W.MESA._test.reloj(Date.parse(s)), n = contarEscrituras(); await hasta(() => v(NOMBRE), 6000, 'su fila');
        igual([v(NOMBRE), v('Finca JX6'), jxVe().slice(-1)[0].slice(-1)[0][0]], [['Al día', 'Reunión, 09:30', '', 'mañana', ''], ['Al día', '', '', '', ''], 'Finca JX6'], 'el martes'); ok(!W.document.querySelector('#movil .mv-inf[data-c="jx-nuevo"] :is(.mv-inm,.mv-ino,.mv-ind)'), 'quien no tiene nada lleva algo más que su nombre');
        // «Semana · Mes» y el interruptor «Tareas» del PC no cuentan aquí
        { const l = async o => jxG((await W.MESA.personal.datos(o)).inicio()), a = await l({}); igual([await l({ modo: 'mes', desp: 3 }), await l({ avTareas: true }), await l({ avTareas: false, modo: 'semana', desp: -2 })], [a, a, a], 'el periodo o el interruptor lo cambian'); }
        // con una hoja abierta, nada se mueve debajo; al cerrarla, lo nuevo
        M.movil._t.alDia(); await espera(200); clicCara('#movil [data-a="nube"]'); await hasta(() => W.document.querySelector('#movil .hoja'), 3000, 'la hoja'); reloj('2026-11-11T00:01:00+01:00'); ok(M.movil._t.alDia() === true, 'el día nuevo no se vio'); await espera(600); igual((v(NOMBRE) || [])[0], 'Al día', 'se movió con la hoja abierta'); clicCara('#movil .hoja [data-a="cerrarhoja"]'); await hasta(() => (v(NOMBRE) || [])[0] === 'Hoy', 6000, 'el miércoles sigue en ' + json(v(NOMBRE))); igual(v(NOMBRE), ['Hoy', 'Reunión, 09:30', 'pide', '', ''], 'el miércoles');
        // de otro aparato, mientras se mira: la reunión, hecha, y una tarea nueva para mañana
        igual(n.total, 0, 'mirar escribió: ' + n.de.join(', ')); const l = await M._in.idbAll('tareas'), k = l.find(x => x.txt === 'Reunión JX6'); await M._in.diario.sinDiario('tareas', 'readwrite', st => { st.put({ ...k, hecha: '2026-11-10T23:01:00.000Z', at: '2026-11-10T23:01:00.000Z' }, k.id); st.put({ id: 'jx6t', tipo: 'tarea', txt: 'Tarea JX6', fecha: '2026-11-12', cliente: 'jx-nuevo', creada: '2026-11-10T23:00:00.000Z', at: '2026-11-10T23:00:00.000Z' }, 'jx6t'); });
        const y0 = W.scrollY; await M.movil.releer(); await hasta(() => (v('Finca JX6') || [])[1] === 'Tarea JX6', 6000, 'lo de otro aparato no llega: ' + json(jxVe())); igual([v(NOMBRE), v('Finca JX6'), W.scrollY], [['Al día', 'Foto, 19:00', '', 'hoy', ''], ['Al día', 'Tarea JX6', '', 'mañana', ''], y0], 'lo de otro aparato');
        reloj('2026-11-11T19:01:00+01:00'); ok(M.movil._t.alDia() === true, 'pasó su hora y no se lee'); await hasta(() => (v(NOMBRE) || [])[3] === 'sáb 14', 6000, 'sigue la de las 19:00: ' + json(v(NOMBRE)));
      });
    } finally { await jxFin(['jx-nuevo']); }
  });

  prueba('JX7', 'La fila de «Inicio» a su medida (D-778): a 375, 393 y 852 px y con doce clientes, nada se sale ni se monta; 44 px como poco; un nombre largo baja de línea con su etiqueta; un importe de cinco cifras, entero; un título largo se acorta y «hace N días» se lee; lo último, por encima de la barra; sus textos, separados', async () => {
    relojEn('2026-11-10T10:00:00+01:00'); const ids = ['jx7-largo', 'jx7-tk', ...Array.from({ length: 9 }, (_, i) => 'jx7-' + i)], LARGO = 'Restaurante & Terraza <del> «Mirador» de Santa Eulalia "del Río" JX7';
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 10), jwP(2, 'Foto', 28)]); await jwPon({ r2: 'programado' }); await jwCli(ids[0], LARGO); ok((await M.estadoCliente(ids[0], 'pausa')).ok, 'en pausa'); await jwRamo(ids[0], { importe: 14883, base: 12300, iva: 21, vence: '2026-11-03' }); await jwCli(ids[1], 'Cliente con tarea'); for (const id of ids.slice(2)) await jwCli(id, 'Cliente ' + id); await jxEsp('jx7e', 'Esporádico JX7'); await M.sesiones._test.crear({ txt: 'Sesión JX7', clase: 'foto', fecha: '2026-11-14', hora: '16:30', cliente: 'jx7e' });   // uno abre su página y el otro nada: sus días, en la misma columna
      await M.personal.tarea({ txt: 'Un <b>título</b> larguísimo & más que no cabe de ninguna manera en una línea del iPhone JX7', cliente: ids[1], fecha: '2026-11-08' }); await M.personal.tarea({ txt: 'Otro título larguísimo, sin espacios al final y con todo lo que hay que mirar antes de que llegue el día de la sesión de fotos JX7 ' + 'x'.repeat(60), cliente: ids[2], fecha: '2026-11-12' }); await M.personal.tarea({ txt: 'Tarea JX7', cliente: CLIENTE, fecha: '2026-11-08' }); await jwRamo(CLIENTE, { vence: '2026-11-03' }); jxCero();
      await jxMovil('2026-11-10T10:00:00+01:00', async () => {
        await hasta(() => jxS('.mv-inf').length >= 12, 6000, 'las doce');
        for (const [w, h] of [[375, 667], [393, 852], [852, 393]]) {
          fr$().style.width = w + 'px'; fr$().style.height = h + 'px'; await espera(150); ok(W.document.documentElement.scrollWidth <= w, `a ${w} px se desliza de lado`);
          for (const b of jxS('.mv-inf')) { const r = b.getBoundingClientRect(), q = `a ${w} px, «${b.querySelector('.mv-inn').textContent}»: `; ok(r.height >= 56, q + 'de ' + r.height);
            const z = [...b.children].map(x => x.getBoundingClientRect()).filter(x => x.width); ok(z.every(x => x.left >= r.left && x.right <= r.right + .5 && x.top >= r.top && x.bottom <= r.bottom + .5), q + 'algo se sale'); z.forEach((x, i) => z.slice(i + 1).forEach(y => ok(x.right <= y.left + .5, q + 'dos piezas se montan')));
            for (const s of b.querySelectorAll('.mv-inn,.mv-intg,.mv-inc,.mv-ind')) ok(s.scrollWidth <= s.clientWidth + 1 && s.scrollHeight <= s.clientHeight + 2, q + 'se corta «' + s.textContent + '»'); }
          const L1 = W.document.querySelector(`#movil .mv-inf[data-c="${ids[0]}"]`); igual([L1.querySelector('.mv-inn').textContent, L1.querySelector('.mv-intg').textContent, sp(L1.querySelector('.mv-inm').textContent).trim()], [LARGO, 'En pausa', '14.883 €, 7 días tarde'], 'el largo'); ok(L1.querySelector('.mv-inm').scrollWidth <= L1.querySelector('.mv-inm').clientWidth + 1, 'su importe se corta');
          const z = W.document.querySelector(`#movil .mv-inf[data-c="${ids[1]}"] .mv-inz`), c = z.parentNode.querySelector('.mv-inc'); if (w < 400) ok(z.scrollWidth > z.clientWidth && W.getComputedStyle(z).textOverflow === 'ellipsis', 'el título largo no se acorta con «…»'); ok(z.textContent.startsWith('Un <b>título</b> larguísimo & más') && !z.children.length, 'su título, sin escapar: ' + z.innerHTML); igual(sp(c.textContent).trim(), '· hace 2 días', 'cuánto hace');
          const l2 = W.document.querySelector(`#movil .mv-inf[data-c="${ids[2]}"] .mv-inl`); ok(l2.getBoundingClientRect().height <= 38 && l2.scrollWidth <= l2.clientWidth + 1, `a ${w} px, un título sin «hace N días» pasa de dos líneas: ${l2.getBoundingClientRect().height}`);
          W.scrollTo(0, 99999); await espera(80); const u = jxS('.mv-inf').pop().getBoundingClientRect(), t = W.document.querySelector('#movil .tabs').getBoundingClientRect(); ok(u.bottom <= t.top, `a ${w} px, lo último queda bajo la barra`); W.scrollTo(0, 0);
        }
        const t = sp(W.document.querySelector(`#movil .mv-inf[data-c="${CLIENTE}"]`).textContent); ok(t.includes(NOMBRE + ' Foto de las 19:00, sin programar'), 'sus textos, pegados: ' + t); igual(W.document.querySelector(`#movil .mv-inf[data-c="${CLIENTE}"] .mv-ino`).getAttribute('aria-label'), 'También: cobro tarde y tarea tarde', 'los demás, dichos');
        // Safari pega los trozos de una fila («Café NubeFoto»): la fila lleva su frase entera
        const voz = id => sp(W.document.querySelector(`#movil .mv-inf[data-c="${id}"]`).getAttribute('aria-label')); igual([voz(CLIENTE), voz(ids[0]), voz(ids[3])], [NOMBRE + '. Foto de las 19:00, sin programar. También: cobro tarde y tarea tarde', LARGO + '. En pausa. 14.883 €, 7 días tarde', 'Cliente ' + ids[3]], 'lo que oye un lector de pantalla'); ok(/^Cliente con tarea\. Un <b>título.*, hace 2 días$/.test(voz(ids[1])), 'el título, entero: ' + voz(ids[1]));
        fr$().style.width = '375px'; await espera(100); { const dd = jxS('.mv-ind').map(d => Math.round(d.getBoundingClientRect().right)); ok(dd.length > 1 && new Set(dd).size === 1, 'los días, sin alinear: ' + dd); }
        igual(jxS('.mv-in').map(s => s.querySelector('h2') && s.getAttribute('aria-labelledby') === s.querySelector('h2').id), jxS('.mv-in').map(() => true), 'cada grupo, con su nombre');
      }, { w: 375, h: 667 });
    } finally { await jxFin(ids); }
  });

  prueba('JX8', '«Inicio» mientras se lee, si falla y si no se leen los cobros (D-781): «Leyendo…», el error con «Reintentar» y «No se pudieron leer los cobros»; uno que se está pasando a «En pausa» solo pide lo que debe, antes de guardarse; los cobros que se recuperan devuelven la deuda', async () => {
    relojEn('2026-11-10T10:00:00+01:00');
    try {
      await sinTareas(); await tablero([jwP(1, 'Foto', 10)]); await jwRamo(CLIENTE, { vence: '2026-11-03' }); jxCero();
      await jxMovil('2026-11-10T10:00:00+01:00', async () => {
        const main = () => mvTxt(W.document.querySelector('#movil main')), f = () => W.document.querySelector(`#movil .mv-inf[data-c="${CLIENTE}"]`), d0 = M.personal.datos; await hasta(f, 6000, 'su fila'); let suelta;
        W.document.querySelector('#movil .tab[data-ir="hoy"]').click(); await espera(200); M.movil._L.clientes = null; M.personal.datos = () => new W.Promise((r, no) => { suelta = no; });
        try { W.document.querySelector('#movil .tab[data-ir="clientes"]').click(); await hasta(() => /Leyendo…/.test(main()), 3000, '«Leyendo…»'); igual(jxS('.titulo h1').map(x => x.textContent), ['Clientes'], 'el título, leyendo'); suelta(new W.Error('JX8')); await hasta(() => W.document.querySelector('#movil main .mal [data-a="reintentar"]'), 4000, 'el error'); ok(!jxS('.mv-in').length && !/Sin clientes/.test(main()), 'con error, sale como vacío'); } finally { M.personal.datos = d0; }
        clicCara('#movil main .mal [data-a="reintentar"]'); await hasta(f, 4000, '«Reintentar» no vuelve a leer');
        const c = M._in.cob, m0 = c.mal, v0 = c.vivos; await hasta(() => /cobro/.test((f().querySelector('.mv-ino') || { getAttribute: () => '' }).getAttribute('aria-label')), 3000, 'su factura retrasada');
        c.mal = () => true; c.vivos = () => []; try { await M.movil.releer(); await hasta(() => /No se pudieron leer los cobros/.test(main()), 3000, 'sin los cobros, no lo dice'); ok(f() && !f().querySelector('.mv-ino'), 'sin los cobros, no sale nadie'); } finally { c.mal = m0; c.vivos = v0; }
        // se recuperan por su cuenta: el aviso no se va hasta que la lista ya los tiene
        M.movil.pintar(); await espera(60); ok(/No se pudieron/.test(main()) !== !!f().querySelector('.mv-ino'), 'ni el aviso ni la deuda'); W.document.querySelector('#movil .tab[data-ir="hoy"]').click(); await espera(250); W.document.querySelector('#movil .tab[data-ir="clientes"]').click(); await hasta(() => f() && !/No se pudieron/.test(main()) && f().querySelector('.mv-ino'), 4000, 'recuperados, la deuda sigue callada: ' + main().slice(0, 200));
        // si «Inicio» no se puede preparar, lo dice y las otras dos partes siguen
        const R = M.movil._L.clientes.R, i0 = R.inicio, e0 = W.console.error; R.inicio = () => { throw new Error('JX8'); }; W.console.error = () => {}; try { M.movil.pintar(); await hasta(() => /No se pudo preparar «Inicio»/.test(main()), 3000, 'sin «Inicio», no lo dice'); jxS('[data-a="cvista"][data-v="mensuales"]')[0].click(); await hasta(() => jxS('.cli').length, 3000, 'sin «Inicio», caen las tarjetas'); jxS('[data-a="cvista"][data-v="inicio"]')[0].click(); } finally { R.inicio = i0; W.console.error = e0; } M.movil.pintar(); await hasta(f, 3000, '«Inicio» no vuelve');
        W.localStorage.setItem('mesa-movil-ops10', JSON.stringify([{ id: 'opjx8', at: Date.now(), estado: 'nueva', slot: CLIENTE, campo: 'cliEstado', valor: { estado: 'pausa' }, visto: { estado: 'activo' }, nombre: 'JX8' }])); const suya = () => [f().querySelector('.mv-inm').textContent.trim(), (f().querySelector('.mv-intg') || { textContent: '' }).textContent].map(sp); igual(suya(), ['Foto de las 19:00, sin programar', ''], 'activo'); M.movil.pintar(); await hasta(() => f() && f().querySelector('.mv-intg'), 3000, 'guardándose en pausa, aún pide'); igual(suya(), ['600 €, 7 días tarde', 'En pausa'], 'en pausa, solo lo que debe'); W.localStorage.removeItem('mesa-movil-ops10'); M.movil.pintar(); await hasta(() => f() && !f().querySelector('.mv-intg'), 3000, 'no vuelve');
      });
    } finally { try { W.localStorage.removeItem('mesa-movil-ops10'); } catch (e) { /* */ } await jxFin(); }
  });
  // ---- /clientes-tareas · lote 4 ----
  // ---- clientes-tareas · lote 6 ----
  // Esporádicos: la entrega de una sesión, los grupos y sus casillas (D-782 a D-790). El reloj, el martes 12/01/2027 a las 10:00
  const JY_T = '2027-01-12T10:00:00+01:00', jyRec = id => M._in.idbGet('tareas', id), jyP = () => M.personal._p, jyEnt = async id => { const r = await jyRec(id); return [r.entrega || null, !!r.hecha]; };
  // una sesión con su id a la vista: `clientes`, `entrega`, `hecha`, `campana` y `fin` van tal cual
  const jySes = async (id, cli, fecha, o = {}) => { const { entrega, hecha, campana, fin, ...x } = o, r = await M.sesiones._test.crear({ clase: 'foto', txt: 'Sesión ' + id, ...(fecha ? { fecha } : {}), clientes: [].concat(cli), ...(fin ? { fin: { fecha: fin } } : {}), ...x });
    const n = { ...jyP().copia(r), id, ...(entrega ? { entrega } : {}), ...(hecha ? { hecha } : {}), ...(campana ? { campana } : {}) }; await jyP().hacer([{ id: r.id, despues: null }, { id, despues: n }]); return id; };
  const jyCob = (id, cliente, periodo, importe, vence, cobrada = '', o = {}) => M._in.cob.guardar({ id, cliente, periodo, concepto: '', emitida: '2027-01-02', vence, importe, cobrada, factura: '', borrado: false, ...o });
  const jyCaja = c => c ? [c.t + (c.on ? ' ✓' : ''), sp(c.s), c.tono] : null, jyG = ov => { const P = jyP(); return P.espGrupos(P.esps(), ov).map(g => [g.t, ...g.l.map(f => [f.nombre, sp(f.sub), jyCaja(f.ent), jyCaja(f.cob)])]); };
  // lo que se ve: del PC (raíz, .pp-clientes) o del iPhone (#movil)
  const jyVe = raiz => [...raiz.querySelectorAll('.tje-g')].map(g => [sp(g.querySelector('h2,h3').textContent).trim(), ...[...g.querySelectorAll('.tj-b')].map(b => b.closest('.tje') || b).map(n => [n.querySelector('.tj-n').textContent, sp((n.querySelector('.tj-s') || {}).textContent), ...[...n.querySelectorAll('.tje-c')].map(c => sp(c.textContent).trim() + (c.classList.contains('on') ? ' ✓' : ''))])]);
  const jyListo = async () => { relojEn(JY_T); await tablero([pub(1)]); await sinTareas(); await hasta(() => M.personal && M.sesiones && M.personal._p.EXT.sesion && M._in.cob, 8000, 'personal.js y sesiones.js'); await M.personal._p.cargarTK(); await M._in.cob.leer(); await M._test.cobBorrarTodo(); };
  const jyFin = async () => { try { W.localStorage.removeItem('mesa-movil-ops13'); } catch (e) { /* */ } if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo(); await jxFin(); };
  const jyPC = (o = {}) => taAbrir({ cvista: 'esporadicos', fila: 2, plg: { tareas: true, clientes: false, avisos: false }, ...o });
  const jyB = (k, id) => q(`.pp-clientes [data-pp="${k}"][data-id="${id}"]`), jyToast = re => hasta(() => qa('.toasts .toast').find(t => re.test(sp(t.textContent))), 4000, 'el aviso ' + re);

  prueba('JY1', 'La entrega de una sesión, el dato (D-782, D-784): marcarla la da por hecha y ⌘Z deshace las dos cosas de un paso; desmarcarla no quita la hecha; hasta cuándo, nunca antes del último día de la sesión; solo de una sesión con un esporádico, también compartida; las de antes del 23/12/2026, entregadas sin día; duplicarla nace sin entregar; al moverla, su fecha sigue o corre con ella', async () => {
    await jyListo(); const P = jyP(), E = M.personal.entrega;
    try {
      await jxEsp('jy1e', 'Taller JY1'); await jxEsp('jy1f', 'Otro JY1');
      await jySes('jy1a', 'jy1e', '2027-01-10', { hora: '10:00' });
      igual(await E.de('jy1a'), { v: { v: '', fecha: '' }, hecha: false }, 'recién hecha');
      igual(await E.poner('jy1a', { entregada: '2027-01-12' }), { ok: true }, 'marcarla'); igual(await jyEnt('jy1a'), [{ entregada: '2027-01-12' }, true], 'lo escrito');
      await P.deshacer(false); igual(await jyEnt('jy1a'), [null, false], '⌘Z no deshace las dos cosas de un paso');
      await E.poner('jy1a', { entregada: '2027-01-12' }); igual(await E.poner('jy1a', { entregada: '2027-01-12' }), { ok: true, igual: true }, 'dos veces lo mismo'); await E.poner('jy1a', { entregada: '' }); igual(await jyEnt('jy1a'), [{ entregada: '' }, true], 'desmarcarla quita la hecha');
      await E.poner('jy1a', { entregada: '', deshecha: true }); igual((await jyEnt('jy1a'))[1], false, 'el «Deshacer» que la había marcado no la deja como estaba');
      // hasta cuándo
      igual([(await E.poner('jy1a', { fecha: '2027-01-09' })).error, (await jyEnt('jy1a'))[0]], [P.SEN_ANTES, { entregada: '' }], 'antes de la sesión');
      igual(await E.poner('jy1a', { fecha: '2027-01-15' }), { ok: true }, 'con fecha'); igual((await E.de('jy1a')).v, { v: '', fecha: '2027-01-15' }, 'su fecha');
      const mueve = async (f, h) => { const x = P.copia(P.TK.get('jy1a')); P.moverInicio(x, f, h); return [x.fecha, x.entrega.fecha]; };
      igual([await mueve('2027-01-14'), await mueve('2027-01-20'), await mueve('2027-01-08')], [['2027-01-14', '2027-01-15'], ['2027-01-20', '2027-01-25'], ['2027-01-08', '2027-01-15']], 'al mover la sesión'); igual((await jyRec('jy1a')).entrega.fecha, '2027-01-15', 'la copia tocó el registro');
      await E.poner('jy1a', { fecha: '' }); igual((await jyRec('jy1a')).entrega, { entregada: '' }, 'quitarle la fecha');
      // de varios días: cuenta el último
      await jySes('jy1v', 'jy1e', '2027-01-09', { fin: '2027-01-11' }); ok((await E.poner('jy1v', { fecha: '2027-01-10' })).error && (await E.poner('jy1v', { fecha: '2027-01-11' })).ok, 'de varios días, antes de su último día');
      // de quién
      await jySes('jy1r', 'jy1e', '2027-01-10', { clase: 'reunion' }); await jySes('jy1m', CLIENTE, '2027-01-10'); await jySes('jy1c', [CLIENTE, 'jy1e'], '2027-01-10'); await jySes('jy1d', ['jy1e', 'jy1f'], '2027-01-10');
      igual([!!(await E.poner('jy1r', { entregada: '2027-01-12' })).error, !!(await E.poner('jy1m', { entregada: '2027-01-12' })).error, !!(await E.poner('jy1x', { entregada: '2027-01-12' })).error], [true, true, true], 'una reunión, la de un mensual o una que no existe la aceptan'); igual([await jyEnt('jy1r'), await jyEnt('jy1m')], [[null, false], [null, false]], 'lo rechazado escribió');
      for (const v of [{ entregada: 'ayer' }, { fecha: '2027-1-2' }, { entregada: '2027-01-12', fecha: 'mañana' }]) ok((await E.poner('jy1a', v)).error, 'entra ' + json(v));
      ok((await E.poner('jy1c', { entregada: '2027-01-12' })).ok && (await E.poner('jy1d', { entregada: '2027-01-12' })).ok, 'una compartida');
      igual(jyG().flatMap(g => g.slice(1)).map(x => [x[0], /y \d+ más/.test(x[1])]), [['Taller JY1', true], ['Otro JY1', false]], 'la compartida por dos, en las dos tarjetas');
      // el corte: antes del 23/12/2026, entregadas sin día; si Kevin la toca, manda lo suyo
      await jySes('jy1o', 'jy1e', '2026-12-22', { hecha: '2026-12-22T18:00:00.000Z' }); await jySes('jy1p', 'jy1e', '2026-12-23'); igual([(await E.de('jy1o')).v.v, (await E.de('jy1p')).v.v], ['antes', ''], 'el corte');
      await E.poner('jy1o', { entregada: '' }); igual((await E.de('jy1o')).v.v, '', 'tocada, sigue en «entregada»'); await E.poner('jy1o', { entregada: 'antes' }); igual([(await E.de('jy1o')).v.v, (await jyRec('jy1o')).entrega], ['antes', undefined], 'devuelta a como estaba');
      // duplicarla, y cambiarla a reunión: el dato espera
      await E.poner('jy1p', { entregada: '2027-01-12' }); const n0 = new Set((await M._in.idbAll('tareas')).map(r => r.id)); await paginaAbierta(); await M.personal.duplicarSesion('jy1p'); const nu = await hasta(async () => (await M._in.idbAll('tareas')).find(r => !n0.has(r.id)), 3000, 'duplicarla'); igual([nu.entrega, nu.hecha], [undefined, undefined], 'la copia nace entregada'); try { P.cerrarCard(true); } catch (e) { /* */ }
      const x = P.copia(P.TK.get('jy1p')); x.sesion.clase = 'reunion'; igual([P.senVale(x), x.entrega.entregada], [false, '2027-01-12'], 'a reunión: ni se ve ni se pierde');
    } finally { await jyFin(); }
  });

  prueba('JY2', 'Los grupos (D-786): Por cerrar, Con cita, Cerrados y Sin cita, con su orden, lo que dice cada tarjeta y sus dos casillas: sin entregar, tarde, de varios días, sin factura, con IVA, retrasada, varias, a cero, de su campaña, un pago libre, sin fecha, en pausa y lo de antes; habla de la entrega que más tarde va y nunca del cobro de otra sesión; lo que se está guardando ya cuenta', async () => {
    await jyListo();
    try {
      const E = { a: 'Sin factura', b: 'Tarde', c: 'Factura retrasada', d: 'Dos sesiones', e: 'Con sesión', f: 'Con reunión hoy', g: 'Todo hecho', h: 'De antes', i: 'Nueva', j: 'Sin día', k: 'Dos facturas', l: 'Pago libre', m: 'En pausa', n: 'De hoy a mañana', o: 'De tres días', p: 'A cero', r: 'De campaña', s: 'Cerrado antes', t: 'Sin día y debe', u: 'Pausa sin deber', v: 'Sin día y otra tarde', w: 'La nueva, tarde', x: 'Pagada la otra' };
      for (const [k, n] of Object.entries(E)) await jxEsp('jy2' + k, n, k === 'm' || k === 'u' ? { estado: 'pausa' } : {});
      const S = (k, f, o) => jySes('jy2s' + k, 'jy2' + k[0], f, o), C = (k, per, imp, v, co, o) => jyCob('jy2c' + k, 'jy2' + k[0], per, imp, v, co, o), H = d => ({ entrega: { entregada: d }, hecha: d + 'T18:00:00.000Z' });
      await S('a', '2027-01-10'); await S('b', '2027-01-05', { entrega: { entregada: '', fecha: '2027-01-10' } }); await C('b', 'jy2sb', 350, '2027-01-17');
      await S('c', '2027-01-04', H('2027-01-08')); await C('c', 'jy2sc', 580.8, '2027-01-08', '', { base: 480, iva: 21 });
      await S('d1', '2027-01-07'); await S('d2', '2027-01-03'); await C('d1', 'jy2sd1', 100, '2027-01-09', '2027-01-09'); await C('d2', 'jy2sd2', 90, '2027-01-09', '2027-01-08');
      await S('e', '2027-01-23', { hora: '16:30' }); await S('f', '2027-01-12', { clase: 'reunion', hora: '18:00' });
      await S('g', '2027-01-06', H('2027-01-09')); await C('g', 'jy2sg', 220, '2027-01-20', '2027-01-07'); await S('h', '2026-12-20'); await S('s', '2027-01-02', H('2027-01-05')); await C('s', 'jy2ss', 640, '2027-01-20', '2027-01-04');
      await S('j', ''); await S('k', '2027-01-05', H('2027-01-06')); await C('k1', 'jy2sk', 400, '2027-01-30'); await C('k2', '', 300.5, '2027-01-28', '', { concepto: 'Extra' });
      await S('l', '2027-01-08', H('2027-01-11')); await C('l', '', 60, '2027-02-01', '', { concepto: 'Libre' });
      await S('m', '2027-01-08'); await C('m', 'jy2sm', 75, '2027-01-26'); await S('u', '2027-01-08');
      await S('n', '2027-01-12', { fin: '2027-01-13' }); await S('o', '2027-01-09', { fin: '2027-01-11' });
      await S('p', '2027-01-05', H('2027-01-06')); await C('p', 'jy2sp', 0, '2027-01-26');
      await S('r', '2027-01-05', { campana: 'cp1', ...H('2027-01-06') }); await C('r', '2027-01', 900, '2027-01-26', '', { campana: 'cp1' });
      await S('t', ''); await C('t', 'jy2st', 50, '2027-01-26');
      // la que habla: la entrega que más tarde va, aunque haya otra sin fecha o más antigua; y el cobro de otra sesión no es el suyo
      await S('v1', ''); await C('v1', 'jy2sv1', 80, '2027-01-26'); await S('v2', '2027-01-05', { entrega: { entregada: '', fecha: '2027-01-10' } });
      await S('w1', '2027-01-02'); await S('w2', '2027-01-06', { entrega: { entregada: '', fecha: '2027-01-11' } });
      await S('x1', '2026-12-15'); await S('x2', '2026-11-05'); await C('x2', 'jy2sx2', 300, '2026-11-20', '2026-11-10');
      igual(jyG(), [
        ['Por cerrar',
          ['Factura retrasada', 'Sesión del lun 4 ene', ['Entregado ✓', '8 ene', ''], ['Cobrar', '580,80 € · 4 días tarde', 'tarde']],
          ['Sin día y otra tarde', 'Sesión del mar 5 ene y 1 más', ['Entregar', '2 días tarde', 'tarde'], ['Cobrar', '80 € · vence 26 ene · 1 sesión sin factura', 'pend']],
          ['Tarde', 'Sesión del mar 5 ene', ['Entregar', '2 días tarde', 'tarde'], ['Cobrar', '350 € · vence 17 ene', 'pend']],
          ['La nueva, tarde', 'Sesión del mié 6 ene y 1 más', ['Entregar', '1 día tarde', 'tarde'], ['Cobrar', '2 sesiones sin factura', 'falta']],
          ['Sin día y debe', 'Sesión sin fecha', null, ['Cobrar', '50 € · vence 26 ene', 'pend']],
          ['Dos sesiones', 'Sesión del dom 3 ene y 1 más', ['Entregar', '', ''], ['Cobrado ✓', '90 € · 8 ene', '']],
          ['A cero', 'Sesión del mar 5 ene', ['Entregado ✓', '6 ene', ''], ['Cobrar', 'vence 26 ene', 'pend']],
          ['De campaña', 'Sesión del mar 5 ene', ['Entregado ✓', '6 ene', ''], ['Cobrar', '900 € · vence 26 ene', 'pend']],
          ['Dos facturas', 'Sesión del mar 5 ene', ['Entregado ✓', '6 ene', ''], ['Cobrar', '2 facturas · 700,50 €', 'pend']],
          ['En pausa', 'Sesión del vie 8 ene', null, ['Cobrar', '75 € · vence 26 ene', 'pend']],
          ['Pago libre', 'Sesión del vie 8 ene', ['Entregado ✓', '11 ene', ''], ['Cobrar', '60 € · vence 1 feb · 1 sesión sin factura', 'pend']],
          ['Sin factura', 'Sesión del dom 10 ene', ['Entregar', '', ''], ['Cobrar', 'sin factura', 'falta']],
          ['De tres días', 'Sesión del sáb 9 al lun 11 ene', ['Entregar', '', ''], ['Cobrar', 'sin factura', 'falta']]],
        ['Con cita', ['De hoy a mañana', 'Sesión · mar 12 ene – mié 13 ene', null, null], ['Con reunión hoy', 'Reunión · hoy, 18:00', null, null], ['Con sesión', 'Sesión · sáb 23 ene, 16:30', null, null]],
        ['Cerrados', ['Todo hecho', 'Sesión del mié 6 ene', ['Entregado ✓', '9 ene', ''], ['Cobrado ✓', '220 € · 7 ene', '']], ['Cerrado antes', 'Sesión del sáb 2 ene', ['Entregado ✓', '5 ene', ''], ['Cobrado ✓', '640 € · 4 ene', '']], ['De antes', 'Sesión del dom 20 dic', ['Entregado ✓', '', ''], null], ['Pagada la otra', 'Sesión del mar 15 dic', ['Entregado ✓', '', ''], null]],
        ['Sin cita', ['Nueva', 'Sin sesiones todavía', null, null], ['Pausa sin deber', 'Última sesión, 8 ene', null, null], ['Sin día', 'Sesión sin fecha', null, null]]
      ], 'los grupos');
      // la casilla «Cobrar» solo marca con una factura con importe y nada más por facturar
      const F = Object.fromEntries(jyP().espGrupos(jyP().esps()).flatMap(g => g.l.map(f => [f.id.slice(3), f.cob ? f.cob.id : null]))); igual([F.b, F.c, F.k, F.p, F.l, F.a, F.g, F.r], ['jy2cb', 'jy2cc', '', '', '', '', '', 'jy2cr'], 'qué marca');
      // lo que el iPhone está guardando: entregada, cobrada y en pausa, ya cuentan; lo de siempre no cambia
      const ov = { ent: new W.Map([['jy2sb', '2027-01-12'], ['jy2sg', '']]), cob: new W.Map([['jy2cb', { cobrada: '2027-01-12' }]]), ests: new W.Map([['jy2a', 'pausa']]) }, g = jyG(ov), de = n => g.find(x => x.slice(1).some(y => y[0] === n))[0];
      igual([de('Tarde'), de('Todo hecho'), de('Sin factura')], ['Cerrados', 'Por cerrar', 'Sin cita'], 'lo que se guarda'); igual(jyG().map(x => x.length), [14, 4, 5, 4], 'mirarlo cambió lo de siempre');
    } finally { await jyFin(); }
  });

  prueba('JY3', '«Exportar» v37 e IndexedDB 42 (D-783, criterio de D-060): exportar, borrar e importar devuelve la entrega con su fecha; un archivo de antes entra sin ella; el más nuevo gana entero; una entrega mal escrita se rechaza; una Mesa anterior no abre esta base; la web del cliente no la lleva', async () => {
    await jyListo();
    try {
      await jxEsp('jy3e', 'Taller JY3'); await jySes('jy3a', 'jy3e', '2027-01-05', { entrega: { entregada: '2027-01-08', fecha: '2027-01-10' }, hecha: '2027-01-08T10:00:00.000Z' }); await jySes('jy3b', 'jy3e', '2027-01-06', { entrega: { entregada: '', fecha: '2027-01-20' } });
      const antes = [await jyRec('jy3a'), await jyRec('jy3b')], d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()); igual([d.v, M._in.xfer.IDB], [39, 44], 'las versiones'); /* al día a propósito (D-858) */ igual(d.tareas.find(t => t.id === 'jy3a').entrega, { entregada: '2027-01-08', fecha: '2027-01-10' }, 'el archivo no la lleva');
      await sinTareas(); let r = await M.importData(d, { confirm: false }); ok(r && !r.error, 'importar: ' + json(r)); igual([await jyRec('jy3a'), await jyRec('jy3b')], antes, 'la vuelta no es la ida');
      const v36 = JSON.parse(json(d)); v36.v = 36; v36.tareas.forEach(t => { delete t.entrega; }); await sinTareas(); r = await M.importData(v36, { confirm: false }); ok(r && !r.error, 'un v36 no entra: ' + json(r)); igual((await jyRec('jy3a')).entrega, undefined, 'el de antes');
      const n = JSON.parse(json(d)); n.tareas.find(t => t.id === 'jy3a').at = new Date(M._in.ahora() + 60000).toISOString(); r = await M.importData(n, { confirm: false }); ok(r && !r.error, json(r)); igual((await jyRec('jy3a')).entrega, { entregada: '2027-01-08', fecha: '2027-01-10' }, 'el más nuevo del archivo');
      for (const mala of ['sí', { entregada: 1 }, { entregada: 'ayer' }, { entregada: '', fecha: '20-1-2027' }]) { const m = JSON.parse(json(d)); m.tareas.find(t => t.id === 'jy3b').entrega = mala; r = await M.importData(m, { confirm: false }); ok(r && /dañado/.test(r.error || ''), 'entra ' + json(mala) + ': ' + json(r)); }
      const v = await new Promise(res => { const o = W.indexedDB.open('mesa-feed', 41); o.onsuccess = () => { o.result.close(); res('abrió'); }; o.onerror = () => res(o.error && o.error.name); }); igual(v, 'VersionError', 'una Mesa con IndexedDB 41 abre esta base');
      await jyListo(); await jxEsp('jy3e', 'Taller JY3'); await jySes('jy3a', 'jy3e', '2027-01-05', { entrega: { entregada: '2027-01-08' } }); ok(!/entrega/.test(json(M.sesiones.paraCliente(await jyRec('jy3a')))), 'la web del cliente la lleva');
    } finally { await jyFin(); }
  });

  prueba('JY4', 'Las tarjetas en el PC (D-786 y D-787): los grupos con su número; «Entregar» y «Cobrar» se marcan ahí, con «Deshacer» y ⌘Z; la tarjeta se queda un momento en su sitio y un segundo clic no marca otra cosa; entregada en otro aparato, no se quita; el importe abre sus cobros; sin cobros leídos, lo dice y nadie sale cerrado', async () => {
    await jyListo();
    try {
      await jxEsp('jy4e', 'Taller JY4'); await jxEsp('jy4f', 'Barco JY4'); await jySes('jy4a', 'jy4e', '2027-01-05', { entrega: { entregada: '', fecha: '2027-01-10' } }); await jySes('jy4b', 'jy4f', '2027-01-07', { entrega: { entregada: '2027-01-08' }, hecha: '2027-01-08T10:00:00.000Z' });
      await jyCob('jy4c', 'jy4e', 'jy4a', 350, '2027-01-17'); await jyCob('jy4d', 'jy4f', 'jy4b', 200, '2027-01-19'); await jyPC(); const cli = () => q('.pp-clientes');
      const T0 = ['Taller JY4', 'Sesión del mar 5 ene', 'Entregar 2 días tarde', 'Cobrar 350 € · vence 17 ene'], B0 = ['Barco JY4', 'Sesión del jue 7 ene', 'Entregado 8 ene ✓', 'Cobrar 200 € · vence 19 ene']; igual(jyVe(cli()), [['Por cerrar 2', T0, B0]], 'al abrir'); ok(!q('.pp-clientes :is(.pp-cuentas,.pp-esf,.pp-blq)'), 'queda algo del bloque de antes');
      // entregar: se queda en su sitio, un segundo clic no la desmarca, y «Deshacer» la deja como estaba
      let b = jyB('es-ent', 'jy4a'); igual([b.getAttribute('role'), b.getAttribute('aria-checked')], ['checkbox', 'false'], 'su papel'); b.click(); await hasta(async () => (await jyRec('jy4a')).entrega.entregada === '2027-01-12', 4000, 'entregarla'); igual((await jyEnt('jy4a'))[1], true, 'no la da por hecha');
      igual(jyVe(cli())[0].slice(1, 3).map(x => x[0]), ['Taller JY4', 'Barco JY4'], 'se fue de su sitio en el acto'); ok(jyB('es-ent', 'jy4a').getAttribute('aria-checked') === 'true', 'no sale marcada'); jyB('es-ent', 'jy4a').click(); await espera(120); igual((await jyRec('jy4a')).entrega.entregada, '2027-01-12', 'un segundo clic la desmarca');
      const t = await jyToast(/Entregada · Sesión jy4a/); [...t.querySelectorAll('button')].find(x => /Deshacer/.test(x.textContent)).click(); await hasta(async () => (await jyRec('jy4a')).entrega.entregada === '', 4000, '«Deshacer»'); igual(await jyEnt('jy4a'), [{ entregada: '', fecha: '2027-01-10' }, false], 'como estaba'); await hasta(() => !jyP().espQuieta('jy4e'), 3000, 'el momento'); await espera(40); igual(jyVe(cli()), [['Por cerrar 2', T0, B0]], 'tras «Deshacer»');
      // y ⌘Z, el de siempre
      jyB('es-ent', 'jy4a').click(); await hasta(async () => (await jyRec('jy4a')).entrega.entregada === '2027-01-12', 4000, 'entregarla otra vez'); await jyP().deshacer(false); igual(await jyEnt('jy4a'), [{ entregada: '', fecha: '2027-01-10' }, false], '⌘Z'); await hasta(() => !jyP().espQuieta('jy4e'), 3000, 'el momento');
      // entregada ya en otro aparato y sin dibujar aún: el clic no la quita, y sale como está
      await M.personal.render(); { const T = jyP(), x = T.copia(T.TK.get('jy4a')); x.entrega = { ...x.entrega, entregada: '2027-01-11' }; b = jyB('es-ent', 'jy4a'); T.TK.set('jy4a', x); const esc = contarEscrituras(); b.click(); await espera(150); igual([esc.total, jyB('es-ent', 'jy4a').getAttribute('aria-checked'), T.TK.get('jy4a').entrega.entregada], [0, 'true', '2027-01-11'], 'la quita'); await T.cargarTK(); await M.personal.render(); }
      // cobrar: por transferencia, hoy; pasa a «Cerrados» y «Deshacer» la devuelve
      await M.personal.render(); jyB('es-cob', 'jy4d').click(); await hasta(() => M._in.cob.get('jy4d').cobrada === '2027-01-12', 4000, 'cobrarla'); ok(!M._in.cob.get('jy4d').efectivo, 'en efectivo'); await hasta(() => (jyVe(cli())[1] || [])[0] === 'Cerrados 1', 3000, 'a «Cerrados»'); igual(jyVe(cli())[1], ['Cerrados 1', ['Barco JY4', 'Sesión del jue 7 ene', 'Entregado 8 ene ✓', 'Cobrado 200 € · 12 ene ✓']], 'cerrada');
      const c = await jyToast(/Factura de Barco JY4 cobrada/); [...c.querySelectorAll('button')].find(x => /Deshacer/.test(x.textContent)).click(); await hasta(() => M._in.cob.get('jy4d').cobrada === '', 4000, '«Deshacer» del cobro'); await hasta(() => jyVe(cli()).length === 1, 3000, 'de vuelta');
      // el importe abre sus cobros (su página, con ellos a la vista)
      q('.pp-clientes .tje[data-c="jy4e"] .tje-c.dos [data-pp="cobro"]').click(); await hasta(() => q('.pp-ep[data-esp="jy4e"]'), 3000, 'sus cobros'); igual(M._in.cob.get('jy4c').cobrada, '', 'mirar la cobró'); jyP().salirEsp(false); await espera(80);
      // sin poder leer los cobros
      const k = M._in.cob, m0 = k.mal, v0 = k.vivos; k.mal = () => true; k.vivos = () => []; try { await M.personal.render(); ok(/No se pudieron leer los cobros/.test(cli().textContent), 'no lo dice'); igual(jyVe(cli()).map(g => g[0]), ['Por cerrar 1', 'Sin cita 1'], 'sin los cobros, alguien sale cerrado'); ok(!q('.pp-clientes [data-pp="es-cob"]') && !/Cobra/.test(jyVe(cli()).join()), 'una casilla de cobro sin haberlos leído'); } finally { k.mal = m0; k.vivos = v0; }
      ok(q('.pp-clientes .tje-pie [data-pp="esp-nuevo"]'), 'sin «+ Esporádico»');
    } finally { await jyFin(); }
  });

  prueba('JY5', 'La ventana de la sesión en el PC (D-784): «Entregar antes del…» con su fecha y su casilla; una fecha antes de la sesión no entra y lo dice, y al darle un fin corre con él; marcada, «Entregado» con su día; antes de la sesión, sin casilla; en una reunión, en la de un mensual y en la vista del cliente, nada', async () => {
    await jyListo(); const abre = async id => { jyP().abrirCard(id); await hasta(() => q('.pp-ov:not(.sale) .pp-hj-meta'), 4000, 'la ventana de ' + id); await espera(60); }, pz = () => q('.pp-ov:not(.sale) .pp-hj-ent'), cierra = async () => { jyP().cerrarCard(true); await espera(80); };
    try {
      await jxEsp('jy5e', 'Taller JY5'); await jySes('jy5a', 'jy5e', '2027-01-10', { hora: '10:00' }); await jySes('jy5b', 'jy5e', '2027-01-20'); await jySes('jy5r', 'jy5e', '2027-01-10', { clase: 'reunion' }); await jySes('jy5m', CLIENTE, '2027-01-10'); await jySes('jy5f', 'jy5e', '2027-01-10', { entrega: { entregada: '', fecha: '2027-01-10' } }); await jyPC();
      await abre('jy5a'); ok(/Entregar antes del/.test(pz().textContent), 'su pieza: ' + pz().textContent); const f = () => pz().querySelector('[data-hj="ent-fecha"]'); igual([f().value, f().min], ['', '2027-01-10'], 'su fecha');
      const pon = async v => { const i = f(); i.value = v; i.dispatchEvent(new W.Event('change', { bubbles: true })); await espera(150); };
      await pon('2027-01-15'); igual((await jyRec('jy5a')).entrega, { entregada: '', fecha: '2027-01-15' }, 'su fecha escrita'); await pon('2027-01-08'); igual((await jyRec('jy5a')).entrega.fecha, '2027-01-15', 'una antes de la sesión entra'); await jyToast(/no puede ser antes de la sesión/); igual(f().value, '2027-01-15', 'la pieza no vuelve a lo que hay');
      await pon('2027-01-11'); ok(/1 día tarde/.test(pz().textContent) && pz().classList.contains('tarde'), 'pasada, no lo dice: ' + pz().textContent);
      pz().querySelector('[data-hj="ent-hecha"]').click(); await hasta(() => pz() && /^Entregado 12 ene$/.test(sp(pz().textContent).trim()), 4000, '«Entregado»'); igual(await jyEnt('jy5a'), [{ entregada: '2027-01-12', fecha: '2027-01-11' }, true], 'lo escrito'); ok(q('.pp-ov .pp-hj-cab .pp-ck').checked, 'su casilla de hecha no se marca'); ok(!f(), 'entregada, sigue pidiendo fecha');
      pz().querySelector('[data-hj="ent-hecha"]').click(); await hasta(() => f(), 4000, 'desmarcarla'); igual(await jyEnt('jy5a'), [{ entregada: '', fecha: '2027-01-11' }, true], 'desmarcada'); await cierra();
      await abre('jy5b'); ok(f() && !pz().querySelector('[data-hj="ent-hecha"]'), 'se puede entregar antes de hacerla'); await cierra(); for (const id of ['jy5r', 'jy5m']) { await abre(id); ok(!pz(), id + ' la lleva'); await cierra(); }
      await abre('jy5f'); q('.pp-ov:not(.sale) [data-hj="fin"]').click(); await hasta(async () => (await jyRec('jy5f')).fin, 4000, 'su fin'); { const x = await jyRec('jy5f'); igual([x.fin.fecha, x.entrega.fecha], ['2027-01-11', '2027-01-11'], 'con «– Fin», la entrega queda antes de su último día'); } await cierra();
      await abre('jy5a'); q('.pp-ov [data-hj="vista"]').click(); await espera(150); ok(!pz() && !/Entrega/.test(q('.pp-ov .pp-hj-meta') ? q('.pp-ov .pp-hj-meta').textContent : ''), 'la vista del cliente la enseña'); await cierra();
    } finally { await jyFin(); }
  });
  // el iPhone en «Clientes» → «Esporádicos», con la nube simulada y su reloj
  const jyMovil = (fn, o = {}) => enMovilPagina(async () => { const C = await nubeCara(M.status().key); try { relojEn(JY_T); jxCero('esporadicos'); await M.movil.releer(); await irMovil('#clientes', '#movil [data-a="cvista"]'); const s = W.document.querySelector('#movil [data-a="cvista"][data-v="esporadicos"]'); if (s.getAttribute('aria-selected') !== 'true') s.click(); await hasta(() => jxS('.tje').length, 6000, 'sus tarjetas'); await fn(C); } finally { await C.fin(); } }, o);
  const jyM = () => jyVe(W.document.getElementById('movil')), jyLibre = () => hasta(() => !M.movil._ST.guardando && !M.movil._ST.opsN, 15000, 'guardando'), jyBm = (a, id) => W.document.querySelector(`#movil .tje [data-a="${a}"][data-id="${id}"]`), jyDesh = async re => { const b = await hasta(() => re.test(avisoCara()) && W.document.querySelector('#movil .toast.on .mv-tacc'), 8000, '«Deshacer» de ' + re); b.click(); };
  const jyDos = async () => { await jxEsp('jye1', 'Taller JY'); await jxEsp('jye2', 'Barco JY'); await jySes('jyea', 'jye1', '2027-01-05', { hora: '10:00', entrega: { entregada: '', fecha: '2027-01-10' } }); await jySes('jyeb', 'jye2', '2027-01-07', { entrega: { entregada: '2027-01-08' }, hecha: '2027-01-08T10:00:00.000Z' }); await jyCob('jyec', 'jye1', 'jyea', 350, '2027-01-17'); await jyCob('jyed', 'jye2', 'jyeb', 200, '2027-01-19'); };

  prueba('JY6', 'Las mismas tarjetas en el iPhone (D-785 a D-787): los grupos y las palabras del PC; mirar no escribe; «Entregar» y «Cobrar» se guardan, cada una en su cola, con «Deshacer», que deja la sesión sin hacer; un segundo toque no marca otra cosa; el importe abre sus cobros', async () => {
    await jyListo();
    try {
      await jyDos(); await jxEsp('jye3', 'Nuevo JY'); await jySes('jyeh', 'jye3', '2027-01-20', { hora: '09:30' }); await jyPC(); const pc = jyVe(q('.pp-clientes')); ok(pc.length === 2, 'el PC no dibuja sus grupos: ' + json(pc)); paginaCerrada();
      await jyMovil(async C => {
        const esc = contarEscrituras(); igual(jyM(), pc, 'no dicen lo mismo'); await espera(150); igual(esc.total, 0, 'mirar escribe: ' + esc.de.join(', '));
        C.corte.demora = 250; sinAviso(); jyBm('esent', 'jyea').click(); await espera(60); igual([jqOps('mesa-movil-ops13'), jqOps('mesa-movil-ops9'), jqOps('mesa-movil-ops12')], [['trabEntregado'], [], []], 'su cola'); ok(jyBm('esent', 'jyea').getAttribute('aria-checked') === 'true' && jyBm('esent', 'jyea').getAttribute('aria-busy') === 'true', 'no sale marcada al momento'); jyBm('escob', 'jyec').click(); await espera(60);
        C.corte.demora = 0; await hasta(async () => (await jyRec('jyea')).entrega.entregada === '2027-01-12', 15000, 'entregarla'); await jyLibre(); igual([(await jyEnt('jyea'))[1], (await jqRec('jyec')).cobrada], [true, ''], 'la da por hecha, y el segundo toque no cobra');
        await jyDesh(/^Entregada · Sesión jyea/); await hasta(async () => (await jyRec('jyea')).entrega.entregada === '', 15000, '«Deshacer»'); await jyLibre(); igual(await jyEnt('jyea'), [{ entregada: '', fecha: '2027-01-10' }, false], 'como estaba'); igual(jqOps('mesa-movil-ops13'), [], 'la cola no se vació');
        await hasta(() => json(jyM()) === json(pc), 4000, 'las tarjetas de antes'); sinAviso(); jyBm('escob', 'jyed').click(); await hasta(async () => (await jqRec('jyed')).cobrada === '2027-01-12', 15000, 'cobrarla'); ok(!(await jqRec('jyed')).efectivo, 'en efectivo'); await jyLibre();
        await hasta(() => (jyM().find(g => g[0] === 'Cerrados 1') || [])[1], 4000, 'a «Cerrados»'); await jyDesh(/cobrada/); await hasta(async () => (await jqRec('jyed')).cobrada === '', 15000, '«Deshacer» del cobro'); await jyLibre(); await hasta(() => json(jyM()) === json(pc), 4000, 'de vuelta');
        W.document.querySelector('#movil .tje-c.dos [data-a="cobros"][data-c="jye1"]').click(); await hojaCara('[data-cb-a]', 'sus cobros'); igual((await jqRec('jyec')).cobrada, '', 'mirar la cobró');
      });
    } finally { await jyFin(); }
  });

  prueba('JY7', 'La entrega desde el iPhone, en el núcleo (D-785): con lo visto; ya entregada otro día es «ya»; sin entregar allí lo que aquí se quita, se pregunta; su fecha, igual; una hecha antes del corte vuelve a como estaba; una borrada, una reunión, un valor que no vale o sin lo visto no escriben', async () => {
    await jyListo();
    try {
      await jyDos(); await jySes('jyer', 'jye1', '2027-01-05', { clase: 'reunion' }); await jySes('jyeo', 'jye1', '2026-12-10');
      await jyMovil(async () => {
        const op = (campo, valor, visto, o = {}) => xfAplica({ slot: 'jyea', campo, valor, ...(visto ? { visto } : {}), ...o }), en = async () => (await jyRec('jyea')).entrega, ve = async (c, slot = 'jyea') => (await M._in.movil.valor({ slot, campo: c })).v;
        igual([await ve('trabEntregado'), await ve('trabLimite'), await ve('trabEntregado', 'jyeo')], [{ entregada: '' }, { fecha: '2027-01-10' }, { entregada: 'antes' }], 'lo visto');
        let r = await op('trabEntregado', { entregada: '2027-01-12' }, { entregada: '' }); ok(r.ok, json(r)); r = await op('trabEntregado', { entregada: '2027-01-11' }, { entregada: '' }); ok(r.ok && r.ya && !r.choque, 'ya entregada otro día: ' + json(r)); igual((await en()).entregada, '2027-01-12', 'pisó el día');
        r = await op('trabEntregado', { entregada: '' }, { entregada: '2027-01-09' }); igual(r.choque && r.choque.ahora, { entregada: '2027-01-12' }, 'quitar otra, sin preguntar: ' + json(r)); igual((await en()).entregada, '2027-01-12', 'el choque escribió'); r = await op('trabEntregado', { entregada: '' }, { entregada: '2027-01-09' }, { forzar: true }); ok(r.ok, json(r)); igual(await jyEnt('jyea'), [{ entregada: '', fecha: '2027-01-10' }, true], '«Usar lo mío»');
        r = await op('trabLimite', { fecha: '2027-01-20' }, { fecha: '2027-01-15' }); igual(r.choque && r.choque.ahora, { fecha: '2027-01-10' }, 'otra fecha, sin preguntar'); ok((await op('trabLimite', { fecha: '2027-01-20' }, { fecha: '2027-01-10' })).ok && (await en()).fecha === '2027-01-20', 'su fecha'); igual((await op('trabLimite', { fecha: '2027-01-04' }, { fecha: '2027-01-20' })).error, M.personal._p.SEN_ANTES, 'antes de la sesión'); ok((await op('trabLimite', { fecha: '' }, { fecha: '2027-01-20' })).ok, 'quitarla'); igual(await en(), { entregada: '' }, 'sin fecha');
        ok((await xfAplica({ slot: 'jyeo', campo: 'trabEntregado', valor: { entregada: '' }, visto: { entregada: 'antes' } })).ok && (await xfAplica({ slot: 'jyeo', campo: 'trabEntregado', valor: { entregada: 'antes' }, visto: { entregada: '' } })).ok, 'la de antes del corte'); igual((await jyRec('jyeo')).entrega, undefined, 'no vuelve a como estaba');
        for (const [c, v, vi] of [['trabEntregado', { entregada: 'ayer' }, { entregada: '' }], ['trabEntregado', {}, { entregada: '' }], ['trabLimite', { fecha: '1-2-27' }, { fecha: '' }]]) { r = await op(c, v, vi); ok(r && r.error, 'entra ' + json(v) + ': ' + json(r)); }
        igual((await op('trabEntregado', { entregada: '2027-01-12' })).error, 'sin lo visto', 'sin lo visto'); for (const slot of ['jyer', 'jyno']) { r = await xfAplica({ slot, campo: 'trabEntregado', valor: { entregada: '2027-01-12' }, visto: { entregada: '' } }); igual(r.error, 'no existe', slot); } igual([(await jyRec('jyer')).entrega, await jyRec('jyno') || null, await en()], [undefined, null, { entregada: '' }], 'lo no válido escribió');
      });
    } finally { await jyFin(); }
  });

  prueba('JY8', 'Con mala red y con los dos a la vez (D-785): si el envío se corta, queda en su cola, «Sin subir» dice qué es y se guarda desde ahí, una vez; si el Mac la entregó antes, no se pisa su día; si el Mac cambió su fecha, el iPhone pregunta y «Usar lo mío» manda', async () => {
    await jyListo();
    try {
      await jyDos(); await jyMovil(async C => {
        C.corte.red = false; sinAviso(); jyBm('esent', 'jyea').click(); await hasta(() => !M.movil._ST.guardando, 15000, 'que lo deje'); igual([jqOps('mesa-movil-ops13'), (await jyRec('jyea')).entrega.entregada], [['trabEntregado'], ''], 'cortado, no espera en su cola');
        await hasta(() => /1 sin subir/.test(W.document.getElementById('movil').innerText), 6000, '«1 sin subir»'); C.corte.red = true; (await hasta(() => W.document.querySelector('#movil [data-a="sinsubir"]'), 4000, 'su botón')).click(); { const h = await hojaCara('[data-sub]', 'la hoja «Sin subir»'), t = sp(h.innerText).replace(/\s+/g, ' '); ok(/Entrega · Sesión jyea/.test(t) && /Entregada el 12 ene/.test(t), 'no dice qué quedó: ' + t); await espera(420); h.querySelector('[data-sub]').click(); } await hasta(async () => (await jyRec('jyea')).entrega.entregada === '2027-01-12', 15000, 'al volver la red'); await jyLibre(); igual([jqOps('mesa-movil-ops13'), (await jyEnt('jyea'))[1]], [[], true], 'al volver');
        // el Mac la entregó el 11, y el iPhone aún la ve sin entregar
        const mac = async (e, s) => { const r = await jyRec('jyea'); C.sv.escribirMac('tareas', 'jyea', { ...r, entrega: { ...r.entrega, ...e }, at: new Date(M._in.ahora() + s * 1000).toISOString() }); }; await mac({ entregada: '' }, 1); await C.n.mirar(); await hasta(() => jyBm('esent', 'jyea') && jyBm('esent', 'jyea').getAttribute('aria-checked') === 'false' && !jyP().espQuieta('jye1'), 6000, 'sin entregar'); sinAviso();
        await mac({ entregada: '2027-01-11' }, 2); jyBm('esent', 'jyea').click(); await hasta(async () => (await jyRec('jyea')).entrega.entregada, 15000, 'la del Mac'); await jyLibre(); igual((await jyRec('jyea')).entrega.entregada, '2027-01-11', 'pisó el día del Mac'); ok(!W.document.querySelector('#movil .hoja.on [data-r="mio"]'), 'pregunta algo que ya está');
        // la fecha límite, cambiada en los dos sitios
        await mac({ entregada: '' }, 3); await C.n.mirar(); await hasta(async () => (await jyRec('jyea')).entrega.entregada === '', 6000, 'otra vez sin entregar'); await irMovil('#ses/jyea', '#movil [data-a="senlimite"]'); clicCara('#movil [data-a="senlimite"]'); await hojaCara('[data-dia]', 'su calendario'); await mac({ fecha: '2027-01-25' }, 4);
        clicCara('#movil .hoja [data-dia="2027-01-15"]'); await espera(80); clicCara('#movil .hoja [data-a2="guardar"]'); const ch = await hojaCara('[data-r="mio"]', 'la pregunta'), tx = sp(ch.innerText); igual([jqOps('mesa-movil-ops13'), jqOps('mesa-movil-ops12')], [['trabLimite'], []], 'la fecha, en su cola'); ok(/Lo tuyo\s*Antes del 15 ene/.test(tx) && /En la Mesa\s*Antes del 25 ene/.test(tx), 'no se distinguen: ' + tx);
        await espera(420); ch.querySelector('[data-r="mio"]').click(); await hasta(async () => (await jyRec('jyea')).entrega.fecha === '2027-01-15', 15000, '«Usar lo mío»'); await jyLibre();
      });
    } finally { await jyFin(); }
  });

  prueba('JY9', 'La página de la sesión en el iPhone (D-784): «Entregar» con su fecha y cuánto se ha pasado, y «Entregado» con su casilla de 44 px o más; marcada, su día y sin fecha que pedir; sin red, apagadas; en una por venir, sin casilla; en una reunión y en la de un mensual, nada', async () => {
    await jyListo();
    try {
      await jyDos(); await jySes('jyef', 'jye1', '2027-01-20'); await jySes('jyer', 'jye1', '2027-01-05', { clase: 'reunion' }); await jySes('jyem', CLIENTE, '2027-01-05');
      await jyMovil(async () => {
        const f = a => W.document.querySelector(`#movil [data-a="${a}"]`), tx = a => f(a) ? sp(f(a).textContent).replace(/\s+/g, ' ').trim() : null, ir = async id => { await irMovil('#ses/' + id, '#movil .campo'); await espera(120); };
        await ir('jyea'); igual([tx('senlimite'), tx('senhecha'), f('senhecha').getAttribute('role'), f('senhecha').getAttribute('aria-checked')], ['EntregarAntes del dom 10 ene2 días tarde', 'Entregado', 'checkbox', 'false'], 'sus filas'); ok(['senlimite', 'senhecha'].every(a => f(a).getBoundingClientRect().height >= 44), 'de menos de 44 px');
        sinAviso(); f('senhecha').click(); await hasta(async () => (await jyRec('jyea')).entrega.entregada === '2027-01-12', 15000, 'marcarla'); await jyLibre(); await hasta(() => tx('senhecha') === 'Entregado12 ene', 4000, 'su día'); igual([tx('senlimite'), f('senhecha').getAttribute('aria-checked')], [null, 'true'], 'entregada');
        await jyDesh(/^Entregada/); await hasta(async () => (await jyRec('jyea')).entrega.entregada === '', 15000, '«Deshacer»'); await jyLibre(); await hasta(() => f('senlimite') && f('senhecha').getAttribute('aria-checked') === 'false', 4000, 'de vuelta');
        M.movil._ST.red = false; try { M.movil.pintar && M.movil.pintar(); await ir('jyea'); W.dispatchEvent(new W.Event('offline')); await espera(150); ok(f('senlimite').disabled && f('senhecha').disabled, 'sin red, encendidas'); } finally { M.movil._ST.red = true; W.dispatchEvent(new W.Event('online')); await espera(100); }
        await ir('jyef'); igual([tx('senlimite'), tx('senhecha')], ['EntregarSin fecha', null], 'la que está por venir'); for (const id of ['jyer', 'jyem']) { await ir(id); igual([tx('senlimite'), tx('senhecha')], [null, null], id); }
      });
    } finally { await jyFin(); }
  });

  prueba('JY10', 'Una entrega pasada de fecha (D-789): en «Se ha pasado» de Avisos y de Hoy y en Inicio, «Entrega, 2 días tarde»; hoy o mañana no avisa; entregada, sin fecha o de un mensual, tampoco; desde Hoy se desliza a «Fecha» y «Entregada», y entonces se va; si el Mac ya la entregó, no se quita; un clic abre la sesión', async () => {
    await jyListo();
    try {
      await jyDos(); await jySes('jyeg', 'jye2', '2027-01-06', { entrega: { entregada: '', fecha: '2027-01-12' } }); await jySes('jyei', 'jye2', '2027-01-06', { entrega: { entregada: '' } }); await jySes('jyem', CLIENTE, '2027-01-05', { entrega: { entregada: '', fecha: '2027-01-08' } });
      await jyPC(); const av = () => qa('.pp [data-pp="sentrega"]').map(n => [n.dataset.id, sp(n.textContent).replace(/\s+/g, ' ')]); const a = av().find(x => x[0] === 'jyea'); ok(a && /Sesión jyea/.test(a[1]) && /[Ss]in entregar/.test(a[1]), 'Avisos no la lleva: ' + json(av())); ok(!av().some(x => ['jyeg', 'jyei', 'jyem', 'jyeb'].includes(x[0])), 'avisa de lo que no debe: ' + json(av()));
      igual(q('[data-pp="sentrega"][data-id="jyea"]').closest('.pp-grupo').dataset.cat, 'pasado', 'no va en «Se ha pasado»'); const U = (await jxLee(null, new Set(['jye1', 'jye2']))).flatMap(g => g.slice(1)); ok(U.some(x => /Taller JY/.test(x[0]) && /Entrega, 2 días tarde/.test(x[1]) && x[2] === 'tarde') && U.some(x => /Barco JY/.test(x[0]) && /Entrega, hoy/.test(x[1])), 'Inicio: ' + json(U));
      q('[data-pp="sentrega"][data-id="jyea"]').click(); await hasta(() => q('.pp-ov:not(.sale) .pp-hj-ent'), 4000, 'un clic no abre la sesión'); jyP().cerrarCard(true); await espera(80); paginaCerrada();
      await jyMovil(async C => {
        await irMovil('#hoy', '#movil [data-dz="sen:jyea"]'); const w = zaW('sen:jyea'); ok(/Sesión jyea/.test(w.textContent) && /sin entregar · 10 ene/.test(sp(w.textContent)), 'su fila: ' + sp(w.textContent)); igual(zaBotones('sen:jyea').map(b => b[0]), ['Fecha', 'Entregada'], 'sus botones'); ok(!W.document.querySelector('#movil :is([data-dz="sen:jyeg"],[data-dz="sen:jyei"],[data-dz="sen:jyem"])'), 'otra que no toca');
        sinAviso(); await zaAbre('sen:jyea'); await espera(420); zaToque(zaW('sen:jyea').querySelector('[data-a="dzsenhecha"]')); await hasta(async () => (await jyRec('jyea')).entrega.entregada === '2027-01-12', 15000, 'entregarla desde Hoy'); await jyLibre(); await hasta(() => !zaW('sen:jyea'), 4000, 'sigue en Hoy');
        await jyDesh(/^Entregada/); await hasta(() => zaW('sen:jyea'), 15000, '«Deshacer» no la devuelve'); await jyLibre();
        // con la fila deslizada, el Mac la entrega y este iPhone ya lo sabe, sin dibujarlo aún: «Entregada» no la quita
        const mac = async (e, seg) => { const x = await jyRec('jyea'); C.sv.escribirMac('tareas', 'jyea', { ...x, entrega: { ...x.entrega, ...e }, at: new Date(M._in.ahora() + seg * 1000).toISOString() }); await C.n.mirar(); await hasta(() => (jyP().TK.get('jyea').entrega || {}).entregada === e.entregada, 6000, 'lo del Mac'); };
        await espera(420); await zaAbre('sen:jyea'); await espera(420); await mac({ entregada: '2027-01-11' }, 1); ok(zaW('sen:jyea'), 'se redibujó con la fila abierta: esta prueba no prueba nada'); sinAviso(); zaToque(zaW('sen:jyea').querySelector('[data-a="dzsenhecha"]')); await espera(700); await jyLibre(); igual((await jyRec('jyea')).entrega.entregada, '2027-01-11', 'quitó la entrega del Mac'); ok(!/Sin entregar/.test(avisoCara()), 'dice «Sin entregar»');
        await mac({ entregada: '' }, 2); await hasta(() => zaW('sen:jyea'), 6000, 'de vuelta en Hoy'); await espera(420);
        zaW('sen:jyea').firstElementChild.click(); await hasta(() => /^#ses\/jyea/.test(W.location.hash), 4000, 'tocarla no abre la sesión');
      });
    } finally { await jyFin(); }
  });

  prueba('JY11', 'Lo que lee un lector de pantalla (D-790): cada tarjeta, de mensuales y de esporádicos, en el PC y en el iPhone, lleva su frase entera, con comas y puntos; sus casillas dicen qué marcan y de quién; en pantalla, los textos de siempre', async () => {
    await jyListo();
    try {
      await jyDos(); await M.personal.render().catch(() => 0); const lee = raiz => [...raiz.querySelectorAll('.tj-b')].map(b => sp(b.getAttribute('aria-label') || '')).filter(Boolean), cas = raiz => [...raiz.querySelectorAll('.tje :is([role="checkbox"],[data-pp="cobro"],[data-a="cobros"])')].map(b => sp(b.getAttribute('aria-label') || b.textContent).replace(/\s+/g, ' ').trim());
      await jyPC(); const e = lee(q('.pp-clientes')), c = cas(q('.pp-clientes')); igual(e.length, qa('.pp-clientes .tj-b').length, 'una tarjeta sin su frase'); ok(e.some(x => /^Taller JY[.,:] .*[Ss]esión del mar 5 ene/.test(x)), 'su frase: ' + json(e)); ok(c.some(x => /[Ee]ntreg/.test(x) && /Taller JY|Sesión jyea/.test(x)) && c.some(x => /350 €/.test(x)), 'sus casillas: ' + json(c));
      await taAbrir({ cvista: 'mensuales', plg: { tareas: true, clientes: false, avisos: false } }); const m = lee(q('.pp-clientes')); igual(m.length, qa('.pp-clientes .tj-b').length, 'un mensual sin su frase'); ok(m.every(x => /[.,] /.test(x) && !/undefined|null|NaN|<|  /.test(x)), 'mal dichas: ' + json(m)); paginaCerrada();
      await jyMovil(async () => { const r = W.document.getElementById('movil'); igual(lee(r), e, 'el iPhone no lee lo del PC'); igual(cas(r), c, 'ni sus casillas'); W.document.querySelector('#movil [data-a="cvista"][data-v="mensuales"]').click(); await hasta(() => jxS('.clis .tj-b').length === m.length, 4000, 'los mensuales'); igual(lee(r), m, 'los mensuales'); });
    } finally { await jyFin(); }
  });

  prueba('JY12', 'Las tarjetas caben (D-786): en el PC, de 2 y de 1, a 1440, 1180 y 720 px, y en el iPhone a 320, 375, 393 y 852: nada se sale, se corta ni se monta; las casillas del iPhone, de 44 px o más; con un nombre larguísimo, un importe grande y cuatro sesiones', async () => {
    await jyListo(); const fr = $('mesa'), w0 = fr.style.width;
    const mira = (raiz, w, que) => { for (const x of raiz.querySelectorAll('.tje')) { const r = x.getBoundingClientRect(); ok(r.left >= -0.5 && r.right <= w + 0.5, que + 'una tarjeta se sale'); for (const h of x.querySelectorAll('.tj-n,.tj-s,.tj-s>span,.tje-x,.tje-x>b,.tje-s,.tje-k,.tje-b,.tje-m')) { const s = h.getBoundingClientRect(); if (!s.width) continue; ok(s.left >= r.left - 0.5 && s.right <= r.right + 0.5 && s.top >= r.top - 0.5 && s.bottom <= r.bottom + 0.5, que + `se sale «${sp(h.textContent)}»`); if (!h.matches('.tj-n')) ok(h.scrollWidth <= h.clientWidth + 1 || !h.clientWidth, que + `se corta «${sp(h.textContent)}» ${h.className}`); } const z = [...x.querySelectorAll('.tje-c')].map(h => h.getBoundingClientRect()); z.forEach((a, i) => z.slice(i + 1).forEach(b => ok(a.right <= b.left + 0.5 || a.bottom <= b.top + 0.5, que + 'dos cajas se montan'))); } };
    try {
      await jyDos(); await jxEsp('jye9', 'Restaurante y Terraza del Mirador de Santa Eulalia del Río JY12'); for (const [i, d] of ['04', '05', '06', '07'].entries()) await jySes('jye9' + i, 'jye9', '2027-01-' + d, { entrega: { entregada: '', fecha: '2027-01-08' } }); await jyCob('jye9c', 'jye9', 'jye90', 123456.78, '2026-12-01'); await jyCob('jye9d', 'jye9', '', 14883, '2026-12-05', '', { concepto: 'Extra' });
      for (const w of [1440, 1180, 720]) for (const fila of [2, 1]) { fr.style.width = w + 'px'; W.dispatchEvent(new W.Event('resize')); await espera(80); await jyPC({ fila }); mira(q('.pp-clientes'), w, `PC a ${w}, de ${fila}: `); } fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); paginaCerrada();
      await jyMovil(async () => { for (const w of [320, 375, 393, 852]) { fr$().style.width = w + 'px'; await espera(150); mira(W.document.getElementById('movil'), w, `iPhone a ${w}: `); ok(W.document.documentElement.scrollWidth <= w, `a ${w} se desliza de lado`); ok(jxS('.tje :is(.tje-b,.tje-m)').every(b => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.width >= 44; }), `a ${w}, una casilla de menos de 44 px`); } });
    } finally { fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); await jyFin(); }
  });

  prueba('JY13', 'La ventana que solo mira (D-542) y los cambios de cliente (D-782): mirando, las casillas y su fecha no escriben y sale el aviso; al pasar un esporádico a mensual, su entrega se guarda, no se ve y no avisa; borrar un esporádico no deja nada suyo en los grupos', async () => {
    await jyListo();
    try {
      await jyDos(); await jyPC(); const SM = await hasta(() => vaSM(), 4000, 'solomira.js'); igual([jyB('es-ent', 'jyea'), jyB('es-cob', 'jyec'), q('.pp-clientes .tje-c.dos [data-pp="cobro"]'), q('.pp [data-pp="sentrega"]')].map(x => SM.clasificar(x)), ['cambiar', 'cambiar', 'cambiar', 'ver'], 'su clase');
      vaOn(); vaSinAviso(); let n = await vaEscrituras(async () => { for (const [k, id] of [['es-ent', 'jyea'], ['es-cob', 'jyec']]) { vaSinAviso(); vaClic(jyB(k, id)); await espera(100); ok(vaAviso(), k + ' sin el aviso'); } }); vaNada(n, 'las casillas, mirando'); igual([(await jyRec('jyea')).entrega.entregada, (await jqRec('jyec')).cobrada], ['', ''], 'mirando, cambió');
      jyP().abrirCard('jyea'); await hasta(() => q('.pp-ov:not(.sale) .pp-hj-ent'), 4000, 'su ventana'); n = await vaEscrituras(async () => { vaSinAviso(); vaClic(q('.pp-ov .pp-hj-ent [data-hj="ent-hecha"]')); await espera(100); ok(vaAviso(), 'la casilla de la ventana, sin el aviso'); }); vaNada(n, 'la ventana, mirando'); vaOff(); vaSinAviso(); jyP().cerrarCard(true); await espera(80);
      // «Pasar a mensual», el de verdad (en su «⋯»): el registro la conserva; ni tarjeta, ni aviso, ni pieza
      const mas = async (id, a) => { q(`.pp-clientes .tje[data-c="${id}"] .tj-b`).click(); await hasta(() => q(`.pp-ep[data-esp="${id}"]`), 4000, 'su página'); q('[data-pp="ep-mas"]').click(); (await hasta(() => q(`.pp-menu button[data-a="${a}"]:not(:disabled)`), 3000, 'su menú')).click(); };
      await mas('jye1', 'pasar'); (await hasta(() => q('[data-pp-pasar]'), 3000, 'su pregunta')).click(); await hasta(() => M._in.CL.some(c => c.id === 'jye1'), 4000, 'el mensual'); await hasta(() => !q('.pp-ep'), 4000, 'que se cierre'); await espera(200);
      const y = await jyRec('jyea'); igual([y.entrega, jyP().clis(y)], [{ entregada: '', fecha: '2027-01-10' }, ['jye1']], 'se pierde'); await jyPC(); ok(!q('.pp [data-pp="sentrega"][data-id="jyea"]') && !jyB('es-ent', 'jyea') && !q('.pp-clientes .tje[data-c="jye1"]'), 'sigue a la vista'); ok((await M.personal.entrega.poner('jyea', { entregada: '2027-01-12' })).error, 'y se puede marcar');
      // borrar uno, que solo se puede si no tiene nada
      await jxEsp('jye7', 'Vacío JY'); await jyPC(); ok(jyVe(q('.pp-clientes')).flatMap(g => g.slice(1)).some(x => x[0] === 'Vacío JY'), 'no sale'); await mas('jye7', 'borrar'); await hasta(() => !jyP().TK.has('jye7'), 4000, 'borrarlo'); await jyPC(); ok(!jyVe(q('.pp-clientes')).flatMap(g => g.slice(1)).some(x => x[0] === 'Vacío JY'), 'sigue en los grupos');
    } finally { vaOff(); vaSinAviso(); try { await M.removeClient('jye1'); } catch (e) { /* */ } await jyFin(); }
  });
  // ---- /clientes-tareas · lote 6 ----

  // ---- clientes-tareas · lote 7 ----
  // Tareas del iPhone abierta de cero, su barra al cambiar de parte y adónde lleva el aviso de una tarea (D-794 a D-796)
  // movil.html abierto de cero en `ruta`, con la Mesa tardando en abrir: esta página retiene el almacén de los clientes (lo que abrir lee
  // antes de pintar) hasta que `mientras` acaba. El reloj, puesto antes de que pinte nada
  async function jzDeCero(ruta, { iso = '2026-11-05T10:00:00+01:00', mientras = null } = {}) {
    const db = await new Promise((r, j) => { const x = indexedDB.open('mesa-feed'); x.onsuccess = () => r(x.result); x.onerror = () => j(x.error); });
    let reten = true; const st = db.transaction('clients', 'readwrite').objectStore('clients'), gira = () => { if (reten) st.count().onsuccess = gira; }; gira();
    try {
      await new Promise(r => { fr$().onload = r; fr$().src = `../mesa/movil.html?regresion=${Date.now()}#${ruta}`; });
      W = fr$().contentWindow; D = W.document; M = W.MESA; M._test.reloj(Date.parse(iso)); djGuarda();
      const raiz = await hasta(() => W.document.getElementById('movil'), 5000, 'la cara');
      ok(raiz.hidden && !M._in.CL.length, 'control: la Mesa ya había abierto');
      W.document.dispatchEvent(new W.CustomEvent('mesa-avisos'));   // el que mesa.js da al cargar, a tiempo: a veces llega antes que movil.js (3 de 14)
      await espera(400);
      const visto = { hidden: raiz.hidden, pintado: !!raiz.querySelector('main'), leido: !!M.movil._L.tareas };
      if (mientras) await mientras(raiz);
      reten = false; await hasta(() => !raiz.hidden && raiz.querySelector('main .titulo') && M.movil._L.tareas, 10000, 'la cara abierta');
      await espera(250); return visto;
    } finally { reten = false; db.close(); }
  }
  const jzClis = () => Object.fromEntries([...W.document.querySelectorAll('#movil main .tarea')].map(t => [t.querySelector('[data-a="tver"]').dataset.id, mvTxt(t.querySelector('.cn span:last-child'))]));
  const jzQuien = async () => { await sfAbre(); const l = ruOps().map(ruTx); clicCara('#movil .hoja [data-a2="cancelar"]'); await ruCierra('Cancelar'); return l; };   // lo que ofrece la rueda (al día a propósito, D-830: era la tira)
  const jzPone = l => M._in.diario.sinDiario('tareas', 'readwrite', st => l.forEach(r => st.put({ tipo: 'tarea', creada: '2026-11-01T09:00:00.000Z', at: '2026-11-01T09:00:00.000Z', ...r }, r.id)));
  const jzTipos = () => { const x = W.document.querySelector('#movil .mv-nb[data-nb="t"] .mv-nb-tipos'); return !!x && !x.hidden && x.getBoundingClientRect().height > 0; };
  const jzCampo = () => W.document.querySelector('#movil .mv-nb[data-nb="t"] [data-nueva]');

  prueba('JZ1', 'Abierta de cero en Tareas, cada tarea sale con su cliente (D-794): en «Hoy», «Esta semana» y «Sin fecha», con la Mesa tardando en abrir y con algo que pide pintar mientras (los avisos, la red, otra dirección); antes de abrir no se pinta ni se lee nada; sus filtros, también', async () => {
    try {
      await sinTareas(); await tablero([pub(1)]); await M.flush();
      await jzPone([{ id: 'tkjz1hoy00001', txt: 'JZ1 hoy', fecha: '2026-11-05', cliente: CLIENTE }, { id: 'tkjz1man00001', txt: 'JZ1 mañana', fecha: '2026-11-06', cliente: CLIENTE }, { id: 'tkjz1sin00001', txt: 'JZ1 sin fecha', cliente: CLIENTE }]);
      await enMovilPagina(async () => {
        for (const [ruta, id] of [['tareas', 'tkjz1hoy00001'], ['tareas/semana', 'tkjz1man00001'], ['tareas/sinfecha', 'tkjz1sin00001']]) {
          const v = await jzDeCero(ruta);
          igual([jzClis(), await jzQuien()], [{ [id]: NOMBRE }, ['Todos', NOMBRE]], `#${ruta}: su cliente y sus filtros`);
          igual(v, { hidden: true, pintado: false, leido: false }, `#${ruta}: pintó o leyó antes de abrir`);
        }
        // la red que se va y vuelve, y otra dirección (el aviso que se toca), mientras abre
        await jzDeCero('tareas', { mientras: async () => { W.dispatchEvent(new W.Event('offline')); await espera(120); } });
        igual([jzClis(), jzCampo().disabled], [{ tkjz1hoy00001: NOMBRE }, true], 'sin conexión, con lo de este iPhone'); W.dispatchEvent(new W.Event('online')); await espera(120); ok(!jzCampo().disabled, 'al volver la red');
        await jzDeCero('hoy', { mientras: async () => { W.location.hash = '#tareas/semana'; await espera(200); } });
        igual([W.location.hash, jzClis()], ['#tareas/semana', { tkjz1man00001: NOMBRE }], 'otra dirección mientras abre');
      }, { w: 375, h: 667 });
    } finally { await sinTareas(); }
  });

  prueba('JZ2', 'Hoy y Clientes, abiertas de cero con la Mesa tardando, como siempre (D-794; vigila lo que no cambia): sus cifras, su tarea de hoy y sus clientes; y la pestaña Tareas, después, con sus clientes', async () => {
    try {
      await sinTareas(); await tablero([pub(1)]); await M.flush();
      await jzPone([{ id: 'tkjz2hoy00001', txt: 'JZ2 hoy', fecha: '2026-11-05', cliente: CLIENTE }]);
      await enMovilPagina(async () => {
        await jzDeCero('hoy'); await hasta(() => W.document.querySelector('#movil .cifras'), 4000, 'las cifras de Hoy'); await zbAvt(); ok(/JZ2 hoy/.test(mvTxt(W.document.querySelector('#movil main'))), 'Hoy sin su tarea');
        clicCara('#movil .tabs [data-ir="tareas"]'); await hasta(() => jzCampo(), 4000, 'Tareas'); igual(jzClis(), { tkjz2hoy00001: NOMBRE }, 'Tareas, desde Hoy');
        await jzDeCero('clientes'); await hasta(() => W.document.querySelector('#movil [data-a="cvista"]'), 4000, 'Clientes'); ok(mvTxt(W.document.querySelector('#movil main')).includes(NOMBRE), 'Clientes sin su cliente');
      }, { w: 375, h: 667 });
    } finally { await sinTareas(); }
  });

  prueba('JZ3', 'La barra de crear, vacía, se pliega al cambiar de parte aunque no la toque un dedo (D-795): la app pulsa con click(), sin pointerdown; con el tipo ya cambiado vuelve a Tarea; con texto a medias sigue con su tipo; con el campo en uso, sus tipos se quedan; con el dedo, como siempre', async () => {
    await jvEn(async () => {
      const abre = async () => { const i = jzCampo(); i.focus(); if (!W.document.hasFocus()) i.dispatchEvent(new W.FocusEvent('focusin', { bubbles: true })); await espera(60); ok(jzTipos(), 'al tocar el campo no salen sus tipos'); }, cierraTeclado = async () => { jzCampo().blur(); await espera(60); ok(jzTipos(), 'control: soltar el campo ya los plegaba'); };
      const tipo = () => W.document.querySelector('#movil .mv-nb[data-nb="t"] [data-ntipo].on').dataset.ntipo;
      for (const v of ['semana', 'sinfecha', 'hoy']) { await abre(); await cierraTeclado(); await jvParte(v); ok(!jzTipos(), 'siguen abiertos en ' + v); }
      // la pestaña, pulsada igual, desde otra parte
      await jvParte('semana'); await abre(); await cierraTeclado(); clicCara('#movil .tabs [data-ir="tareas"]'); await hasta(() => W.location.hash === '#tareas', 3000, 'la pestaña'); await espera(60); ok(!jzTipos(), 'siguen abiertos con la pestaña');
      // con el tipo ya cambiado y nada escrito
      await abre(); clicCara('#movil .mv-nb[data-nb="t"] [data-ntipo="sesion"]'); await espera(60); await cierraTeclado(); await jvParte('semana'); igual([jzTipos(), tipo()], [false, 'tarea'], 'el tipo cambiado');
      // con algo escrito, se queda como estaba
      await abre(); clicCara('#movil .mv-nb[data-nb="t"] [data-ntipo="reunion"]'); await espera(60); jzCampo().value = 'JZ3 a medias'; jzCampo().dispatchEvent(new W.Event('input', { bubbles: true })); jzCampo().blur(); await espera(60);
      await jvParte('sinfecha'); igual([jzTipos(), tipo(), jzCampo().value], [true, 'reunion', 'JZ3 a medias'], 'lo escrito a medias');
      jzCampo().value = ''; jzCampo().dispatchEvent(new W.Event('input', { bubbles: true })); await jvParte('hoy'); igual([jzTipos(), tipo()], [false, 'tarea'], 'vacía otra vez');
      // con el campo en uso (un teclado de verdad conectado): sigue siendo el mismo, con sus tipos
      await abre(); const i = jzCampo(); await jvParte('semana'); igual([W.document.activeElement === i, i.isConnected, jzTipos()], [true, true, true], 'el campo en uso'); i.blur();
      // con el dedo
      await abre(); jzCampo().blur(); const b = W.document.querySelector('#movil [data-a="tvista"][data-v="hoy"]'); b.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); b.click(); ok(!jzTipos(), 'el dedo ya no los pliega en su mismo toque, antes de pintar la otra parte'); await hasta(() => W.location.hash === '#tareas', 3000, 'el dedo no cambia de parte'); await espera(80); ok(!jzTipos(), 'con el dedo');
      await abre(); W.document.querySelector('#movil .titulo h1').dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); await hasta(() => !jzTipos(), 2000, 'tocar fuera ya no los pliega');
    });
  });

  prueba('JZ4', 'Adónde lleva el aviso de una tarea (D-796): el que llega antes de su día, a «Esta semana», con su día; el de su día, a Hoy; unas horas antes que cruzan la medianoche, también; con su día de Madrid; ni su texto, ni su hora, ni su clave cambian; una sesión, a su página', async () => {
    relojEn('2026-11-05T09:00:00+01:00');
    try {
      await sinTareas(); await tablero([pub(1)]);
      await jzPone([{ id: 'tkjz4a', txt: 'JZ4 con hora', fecha: '2026-11-20', hora: '08:00', cliente: CLIENTE }, { id: 'tkjz4b', txt: 'JZ4 sin hora', fecha: '2026-11-21' }, { id: 'tkjz4c', txt: 'JZ4 de varios días', fecha: '2026-11-24', fin: { fecha: '2026-11-27' } }, { id: 'tkjz4d', txt: 'JZ4 de madrugada', fecha: '2026-11-28', hora: '00:30' }]);
      await taSes('ss-jz4', { txt: 'JZ4 sesión', fecha: '2026-11-22', hora: '10:00', clientes: [CLIENTE] });
      for (const [ref, c] of [['tkjz4a', ['1h', '1d', '1s', { n: 12, u: 'h' }]], ['tkjz4b', ['1h', '1d', { n: 10, u: 'h' }]], ['tkjz4c', ['1d', '1h']], ['tkjz4d', [{ n: 10, u: 'm' }, '1h']], ['ss-jz4', ['1d', '1h']]]) ok((await M.avisos.cosa('tar|' + ref, c)).ok, 'sin su aviso: ' + ref);
      const L = (await M.avisos.lista()).avisos, de = id => L.filter(a => a.k.startsWith(`tar|${id}|`)).map(a => [a.t, a.abrir]);
      igual(de('tkjz4a'), [['2026-11-13T07:00:00.000Z', 'tareas/semana/2026-11-20'], ['2026-11-19T07:00:00.000Z', 'tareas/semana/2026-11-20'], ['2026-11-19T19:00:00.000Z', 'tareas/semana/2026-11-20'], ['2026-11-20T06:00:00.000Z', 'tareas']], 'con hora: 1 semana, 1 día, 12 h y 1 h antes');
      igual(de('tkjz4b'), [['2026-11-20T08:00:00.000Z', 'tareas/semana/2026-11-21'], ['2026-11-20T22:00:00.000Z', 'tareas/semana/2026-11-21'], ['2026-11-21T07:00:00.000Z', 'tareas']], 'sin hora: 1 día, 10 h y 1 h antes');
      igual(de('tkjz4c'), [['2026-11-23T08:00:00.000Z', 'tareas/semana/2026-11-24'], ['2026-11-24T07:00:00.000Z', 'tareas']], 'de varios días: por el primero');
      igual(de('tkjz4d'), [['2026-11-27T22:30:00.000Z', 'tareas/semana/2026-11-28'], ['2026-11-27T23:20:00.000Z', 'tareas']], 'de madrugada: el día es el de Madrid, no el de UTC');
      igual(de('ss-jz4').map(x => x[1]), ['ses/ss-jz4', 'ses/ss-jz4'], 'una sesión');
      const a = L.find(x => x.k === 'tar|tkjz4a|2026-11-19T07:00:00.000Z'); igual([a.tipo, a.titulo, a.cuerpo], ['tar', 'Mañana 08:00 · JZ4 con hora', NOMBRE], 'su texto');
      ok(L.every(x => /^[A-Za-z0-9][A-Za-z0-9/_.~:|%-]*$/.test(x.abrir) && x.abrir.length <= 300), 'un destino que el servidor no admite');
    } finally { relojVuelve(); await sinTareas(); await M._test.avBorrarTodo(); }
  });

  prueba('JZ5', 'Tocar el aviso de una tarea la enseña (D-796): la víspera, en «Esta semana»; ese día o después, en Hoy; con la app abierta o de cero; la dirección queda limpia y no deja entrada en «atrás»; un día que no es un día, a su parte', async () => {
    try {
      await sinTareas(); await tablero([pub(1)]); await M.flush();
      await jzPone([{ id: 'tkjz5a', txt: 'JZ5 la del aviso', fecha: '2026-11-06', cliente: CLIENTE }, { id: 'tkjz5b', txt: 'JZ5 lejos', fecha: '2026-12-15' }]);
      const aHoy = () => irMovil('#hoy', '#movil .cifras');
      // «atrás» vuelve a Hoy de una vez (history.length no sirve: se queda en 50, y en la batería entera ya lo está)
      const va = async (h, sale, id, h1) => { W.location.hash = '#' + h; await hasta(() => W.location.hash === '#' + sale, 3000, `#${h} no acaba en #${sale}`); await espera(80); if (id) ok(jvFila(id), `#${h}: su tarea no está`); if (h1) igual(jvH1(), h1, '#' + h);
        W.history.back(); await hasta(() => W.location.hash !== '#' + sale, 3000, `#${h}: «atrás» no se mueve`); await espera(120); igual(W.location.hash, '#hoy', `#${h} dejó otra entrada`); ok(W.document.querySelector('#movil .cifras'), `#${h}: «atrás» no pinta Hoy`); };
      await enMovilPagina(async () => {
        W.MESA._test.reloj(Date.parse('2026-11-05T09:00:00+01:00')); await M.movil.releer(); await aHoy();
        await va('tareas/semana/2026-11-06', 'tareas/semana', 'tkjz5a', 'Tareas de la semana');
        await va('tareas/semana/2026-12-15', 'tareas/semana', 'tkjz5b');
        await va('tareas/semana/loquesea', 'tareas/semana'); await va('tareas/sinfecha/x', 'tareas/sinfecha');
        // el aviso de ayer, tocado hoy; y dos días después (se ha pasado)
        for (const d of ['06', '08']) { W.MESA._test.reloj(Date.parse(`2026-11-${d}T00:05:00+01:00`)); await M.movil.releer(); await va('tareas/semana/2026-11-06', 'tareas', 'tkjz5a', 'Tareas de hoy'); }
        // de cero
        await jzDeCero('tareas/semana/2026-11-06', { iso: '2026-11-05T09:00:00+01:00' }); igual([W.location.hash, jzClis()], ['#tareas/semana', { tkjz5a: NOMBRE, tkjz5b: 'Trabajo' }], 'de cero, la víspera');
        await jzDeCero('tareas/semana/2026-11-06', { iso: '2026-11-06T09:00:00+01:00' }); igual([W.location.hash, jzClis()], ['#tareas', { tkjz5a: NOMBRE }], 'de cero, ese día');
      }, { w: 375, h: 667 });
    } finally { await sinTareas(); }
  });
  // ---- /clientes-tareas · lote 7 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
