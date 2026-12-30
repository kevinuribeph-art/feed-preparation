'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- mesa-90 · lote 3 ----
  // El ensayo de la web del cliente (D-658 a D-660). Un doble del servidor propio (`portalFalso` no apunta lo que se le escribe, no
  // filtra lo que se le lee y no falla: con él, «nada sale» pasaría sin probar nada): apunta cada `insertar` (tabla y filas) y
  // devuelve la fila como el servidor; filtra `leer` por `cliente_id=eq.` e `id=in.`; cada cuenta lee solo sus filas de `miembros`
  // (el dueño, todas, como `miembros_ver`); deja hacer fallar la lectura de `miembros` con `observa` (400) y cambiar de usuario.
  const jhFx = (t0 = Date.now()) => {
    const mes = new Date(t0).toISOString().slice(0, 10).slice(0, 7), img = (c, n) => ({ ruta: `${c}/jh${n}.jpg`, mini: `${c}/jh${n}-m.jpg`, an: 1080, al: 1350 }), antes = new Date(t0 - 864e5).toISOString();
    const pub = (c, pid, o) => ({ cliente_id: c, pid, mes, orden: 1, tipo: 'carrusel', nombre: 'Carrusel 1.1', fecha: new Date(t0 + 5 * 864e5).toISOString(), sin_hora: false, caption: 'Un caption de la prueba.', imagenes: [img(c, 1), img(c, 2), img(c, 3)], estado: 'por_aprobar', version: 'v1', visible: true, enviada: antes, ...o });
    return {
      miembros: [],
      clientes: [{ id: 'jh1', nombre: 'Aire JH', handle: 'aire.jh', foto: null, cuota_cent: 10000, proxima_emision: null }, { id: 'jh2', nombre: 'Brisa JH', handle: 'brisa.jh', foto: null, cuota_cent: 10000, proxima_emision: null },
        { id: 'jh3', nombre: 'Cala JH', handle: 'cala.jh', foto: null, cuota_cent: 10000, proxima_emision: null, servicio: 'sesiones' }],
      publicaciones: [pub('jh1', 'p1'), pub('jh1', 'p2', { orden: 2, tipo: 'foto', nombre: 'Foto 2.1', imagenes: [img('jh1', 4)], estado: 'publicada', fecha: new Date(t0 - 3 * 864e5).toISOString() }), pub('jh2', 'q1')],
      aprobaciones: [], comentarios: [{ id: 'k1', cliente_id: 'jh1', pid: 'p1', version: 'v1', diapositiva: null, texto: 'Uno de antes', autor_nombre: 'Kevin · Uribe Visuals', de_kevin: true, hora: antes, resuelto: null }],
      sesiones: [{ cliente_id: 'jh3', id: 'jhs1', mes, nombre: 'Sesión JH', inicio: new Date(t0 + 3 * 864e5).toISOString(), fin: null, sin_hora: false, clase: 'Sesión de foto', tipo: 'sesion', contenido: [{ tipo: 'texto', nombre: 'Orden', texto: '1. Uno' }], fotos: [] }],
      comentarios_sesion: [{ id: 'ks1', cliente_id: 'jh3', sesion: 'jhs1', texto: 'Una de antes', autor_nombre: 'Kevin · Uribe Visuals', de_kevin: true, hora: antes, resuelto: null }],
      meses: [], pagos: [], entregas: [], tareas_notas: []
    };
  };
  // las filas de `miembros`: [usuario, cliente, observa] (los tres clientes si no se dice cuál)
  const jhMiembros = (...l) => l.flatMap(([u, c, obs, nombre]) => (c ? [c] : ['jh1', 'jh2', 'jh3']).map(x => ({ cliente_id: x, nombre: nombre || (u === 'u-ana' ? 'Ana' : 'Bruno'), observa: !!obs, user_id: u })));
  function jhServidor(T, { yo = 'u-bruno', dueno = false, sinObserva = false, sinId = false, verTodos = false } = {}) {
    const srv = { T, yo, dueno, escrito: [], lecturas: [], alCambiar: null, siguiente: null };
    const filtra = ruta => {
      const [t, q = ''] = ruta.split('?'); let l = (T[t] || []).map(r => ({ ...r }));
      if (t === 'miembros') { if (sinObserva && /observa/.test(q)) throw Object.assign(new Error('column miembros.observa does not exist'), { status: 400 }); if (!srv.dueno && !verTodos) l = l.filter(r => r.user_id === srv.yo);
        const cols = (/select=([^&]*)/.exec(q) || [])[1]; if (cols) l = l.map(r => Object.fromEntries(cols.split(',').map(k => [k, r[k]]))); }
      const m = /cliente_id=eq\.([^&]+)/.exec(q); if (m) l = l.filter(r => r.cliente_id === decodeURIComponent(m[1]));
      const i = /(?:^|&)id=in\.\(([^)]*)\)/.exec(q); if (i) { const s = decodeURIComponent(i[1]).split(','); l = l.filter(r => s.includes(r.id)); }
      return l;
    };
    srv.api = {
      usuario: () => (srv.yo ? (sinId ? { email: 'cuenta@prueba.test' } : { id: srv.yo, email: 'cuenta@prueba.test' }) : null),
      leer: async ruta => { srv.lecturas.push(ruta); if (srv.falla && srv.falla.test(ruta)) throw Object.assign(new Error('falla la lectura'), { status: 500 }); return filtra(ruta); },
      firmar: async (b, rs) => Object.fromEntries(rs.map(r => [r, 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="8" height="10"/>'])),
      insertar: async (ruta, filas) => {
        const t = ruta.split('?')[0]; srv.escrito.push({ tabla: t, filas: filas.map(f => ({ ...f })) });
        return filas.map(f => {
          const mia = (T.miembros || []).find(r => r.user_id === srv.yo && r.cliente_id === f.cliente_id);
          const x = { id: 'srv-' + srv.escrito.length, ...f, autor_nombre: srv.dueno ? 'Kevin · Uribe Visuals' : (mia || {}).nombre, hora: new Date().toISOString(), ...(t === 'aprobaciones' ? {} : { de_kevin: srv.dueno, resuelto: null }) };
          if (t === 'aprobaciones') { const p = T.publicaciones.find(q => q.cliente_id === f.cliente_id && q.pid === f.pid && q.version === f.version && ['por_aprobar', 'aprobada', 'cambios'].includes(q.estado)); if (p) p.estado = f.decision === 'retirada' ? 'por_aprobar' : f.decision; }
          (T[t] = T[t] || []).push(x); return x;
        });
      },
      alCambiar: f => { srv.alCambiar = f; }, pedirCodigo: async () => {}, verificarCodigo: async () => { srv.yo = srv.siguiente; }, salir: async () => { srv.yo = null; }
    };
    return srv;
  }
  async function jhPortal({ w = 1200, h = 900, srv }, fn) {
    const html = await (await fetch('../portal/index.html', { cache: 'no-store' })).text();
    const cuerpo = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
    const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;z-index:9999;background:#fff`;
    const x = Date.now(), previas = Object.keys(localStorage).filter(k => k.startsWith('portal-'));
    f.srcdoc = `<!doctype html><html lang="es"><meta charset="utf-8"><link rel="stylesheet" href="../portal/portal.css?fx=${x}"><link rel="stylesheet" href="../portal/feed-mov.css?fx=${x}"><body>${cuerpo}</body></html>`;
    await new Promise(r => { f.onload = r; document.body.append(f); });
    const V = f.contentWindow, d = V.document;
    V.PORTAL_CONFIG = { url: 'https://portal.invalid', publica: 'publica-de-prueba' };
    V.Supa = { crear: () => srv.api };
    try {
      for (const src of ['../portal/feed-mov.js', '../portal/portal.js']) await new Promise((res, rej) => { const sc = d.createElement('script'); sc.src = `${src}?fx=${x}`; sc.async = false; sc.onload = res; sc.onerror = () => rej(new Error('no carga ' + src)); d.body.append(sc); });
      await hasta(() => d.querySelector('.pv .cols'), 8000, 'el portal pintado'); await espera(200);
      return await fn(V, d);
    } finally { f.remove(); Object.keys(localStorage).filter(k => k.startsWith('portal-') && !previas.includes(k)).forEach(k => localStorage.removeItem(k)); }
  }
  const jhEns = V => Object.fromEntries([...((V.PORTAL._st.ensayo instanceof V.Map) ? V.PORTAL._st.ensayo : new Map())].map(([c, v]) => [c, v && v.nombre]));

  prueba('JH1', 'Quién ensaya en la web del cliente (D-658): por su propia fila de `miembros` (la que mira ensaya, con su nombre; la que decide, no; una cuenta que mira unos clientes y decide otros, solo en los que mira); el dueño, sin fila propia, ensaya todo aunque haya filas de otros que miran; sin `observa` en el servidor, sin `id` en la sesión o con una fila sin `user_id`, nadie ensaya', async () => {
    const caso = async (que, miembros, op, esperado) => {
      const T = jhFx(); T.miembros = miembros; const srv = jhServidor(T, op);
      await jhPortal({ srv }, async V => igual(jhEns(V), esperado, que));
    };
    await caso('la que mira', jhMiembros(['u-bruno', null, true]), {}, { jh1: 'Bruno', jh2: 'Bruno', jh3: 'Bruno' });
    await caso('la que decide', jhMiembros(['u-ana', null, false]), { yo: 'u-ana' }, {});
    await caso('la mixta', jhMiembros(['u-bruno', 'jh1', false], ['u-bruno', 'jh2', true], ['u-bruno', 'jh3', true]), {}, { jh2: 'Bruno', jh3: 'Bruno' });
    await caso('el dueño, con filas de otros que deciden y miran', jhMiembros(['u-ana', null, false], ['u-bruno', 'jh2', true]), { yo: 'u-kevin', dueno: true }, { jh1: 'Kevin · Uribe Visuals', jh2: 'Kevin · Uribe Visuals', jh3: 'Kevin · Uribe Visuals' });
    await caso('una que decide, aunque el servidor le diera también las filas de otra que mira', jhMiembros(['u-ana', null, false], ['u-bruno', null, true]), { yo: 'u-ana', verTodos: true }, {});
    await caso('un servidor sin `observa`', jhMiembros(['u-bruno', null, true]), { sinObserva: true }, {});
    await caso('una sesión sin `id`', jhMiembros(['u-bruno', null, true]), { sinId: true }, {});
    const sinUid = jhMiembros(['u-bruno', null, true]).map(r => { const x = { ...r }; delete x.user_id; return x; });
    const T = jhFx(); T.miembros = sinUid; const srv = jhServidor(T); srv.api.leer = async ruta => (ruta.startsWith('miembros') ? sinUid.map(r => ({ ...r })) : (T[ruta.split('?')[0]] || []).filter(r => !/cliente_id=eq\./.test(ruta) || r.cliente_id === decodeURIComponent(/cliente_id=eq\.([^&]+)/.exec(ruta)[1])).map(r => ({ ...r })));
    await jhPortal({ srv }, async V => igual(jhEns(V), {}, 'unas filas sin `user_id`'));
  });
  const jhAbrir = async (d, pid) => { const b = await hasta(() => d.querySelector(`.feed [data-pid="${pid}"]`), 4000, 'la casilla ' + pid); b.click(); await hasta(() => d.querySelector('.hoja .acc'), 4000, 'la ficha ' + pid); await espera(200); return d.querySelector('.hoja'); };
  const jhEscribe = (V, ta, t) => { ta.value = t; ta.dispatchEvent(new V.Event('input', { bubbles: true })); };
  const jhPill = d => ((d.querySelector('.hoja .dl-h .est') || {}).textContent || '').trim();
  const jhToast = d => ((d.querySelector('.toast') || {}).textContent || '').trim();
  const jhBoton = (d, raiz, texto) => [...(raiz || d).querySelectorAll('button')].find(b => b.textContent.trim() === texto && b.offsetParent);
  async function jhCli(d, nombre) { const b = jhBoton(d, d.querySelector('.pv-clis'), nombre); ok(b, 'no está ' + nombre + ' en la barra'); b.click(); await hasta(() => ((d.querySelector('.pv-cli.on') || {}).textContent || '') === nombre && d.querySelector('.pv .cols'), 4000, nombre); await espera(250); }
  async function jhSesion(d) { const b = await hasta(() => d.querySelector('[data-ses="jhs1"], .es-c'), 4000, 'la sesión'); b.click(); await hasta(() => d.querySelector('.dlg.es-hoja'), 3000, 'la hoja de la sesión'); await espera(150); return d.querySelector('.dlg.es-hoja'); }

  prueba('JH2', 'El ensayo se ve igual que la cuenta de un cliente (D-659, sustituye en parte D-266 y D-450): la barra, la hoja de una publicación por aprobar (con «Pedir cambios», «Aprobar», el campo de comentar con su botón y «Sobre la diapositiva»), la de una publicada y la de una sesión de un esporádico dicen lo mismo con una cuenta que decide y con una que ensaya; ninguna frase de «solo mirar» en ningún sitio', async () => {
    const t0 = Date.now(), vista = async (miembros, yo) => {
      const T = jhFx(t0); T.miembros = miembros; const srv = jhServidor(T, { yo }), r = {};
      await jhPortal({ srv }, async (V, d) => {
        const txt = e => e ? e.innerText.replace(/\s+/g, ' ').trim() : null, bots = raiz => [...raiz.querySelectorAll('button, textarea')].filter(b => b.offsetParent).map(b => [b.tagName, b.className, b.textContent.trim(), b.disabled]);
        r.barra = txt(d.querySelector('.pv-top')); r.obs = !!d.querySelector('.pv-obs');
        let hj = await jhAbrir(d, 'p1'); r.porAprobar = [txt(hj.querySelector('.dl')), bots(hj.querySelector('.dl'))]; d.querySelector('.hoja-x').click(); await espera(150);
        hj = await jhAbrir(d, 'p2'); r.publicada = [txt(hj.querySelector('.dl')), bots(hj.querySelector('.dl'))]; d.querySelector('.hoja-x').click(); await espera(150);
        await jhCli(d, 'Cala JH'); const dlg = await jhSesion(d); r.sesion = [txt(dlg), bots(dlg)];
        r.solo = /Solo mirar|Solo puedes mirar|solo mira/i.test(d.body.innerText + ' ' + [...d.querySelectorAll('[title],[aria-label]')].map(e => (e.title || '') + (e.getAttribute('aria-label') || '')).join(' '));
      });
      return r;
    };
    const cliente = await vista(jhMiembros(['u-ana', null, false]), 'u-ana'), ensayo = await vista(jhMiembros(['u-bruno', null, true]), 'u-bruno');
    ok(cliente.porAprobar[1].some(b => b[2] === 'Aprobar' && !b[3]) && cliente.porAprobar[1].some(b => b[0] === 'TEXTAREA'), 'la cuenta que decide no tiene sus botones: ' + json(cliente.porAprobar[1]));
    igual(ensayo.obs, false, 'la franja de «solo mirar» sigue');
    igual(ensayo.solo, false, 'sale una frase de «solo mirar»');
    igual(ensayo.barra, cliente.barra, 'la barra');
    igual(ensayo.porAprobar, cliente.porAprobar, 'la hoja de una por aprobar');
    igual(ensayo.publicada, cliente.publicada, 'la hoja de una publicada');
    igual(ensayo.sesion, cliente.sesion, 'la hoja de una sesión');
  });

  prueba('JH3', 'En ensayo nada se envía (D-659): comentar (con su diapositiva), pedir cambios (con su motivo y su diapositiva), aprobar, deshacer y comentar en una sesión no llaman al servidor ni una vez; la pantalla sigue como con una respuesta de verdad (el hilo, el estado, el feed, el borrador) y sale el aviso «Ensayo: no se ha enviado.», con el del cliente detrás; en la web, una sola escritura al servidor', async () => {
    const src = await (await fetch('../portal/portal.js', { cache: 'no-store' })).text();
    igual((src.match(/S\.insertar\(/g) || []).length, 1, 'escrituras al servidor fuera de `escribir`');
    ok(!/S\.(actualizar|borrar|rpc|patch)\(/.test(src), 'otra escritura al servidor');
    const T = jhFx(); T.miembros = jhMiembros(['u-bruno', null, true]); const srv = jhServidor(T);
    await jhPortal({ srv }, async (V, d) => {
      const nada = que => igual(srv.escrito.length, 0, que + ': salió al servidor ' + json(srv.escrito));
      let hj = await jhAbrir(d, 'p1');
      // comentar, sobre la diapositiva 1 (su borrador se guarda como el del cliente y se limpia al «enviarlo»)
      const ta = hj.querySelector('.escr textarea'); jhEscribe(V, ta, 'Un comentario de ensayo');
      igual([V.localStorage.getItem('portal-borrador-p1'), V.PORTAL._st.bor.get('jh1|portal-borrador-p1')], [null, 'Un comentario de ensayo'], 'el borrador de ensayo: en el navegador o sin guardar (se va al recargar, como lo ensayado)');
      hj.querySelector('.escr .tog').click(); hj.querySelector('.escr .env').click(); await espera(250);
      nada('comentar');
      ok(/Un comentario de ensayo/.test(d.querySelector('.hoja .hilo').innerText) && /Bruno/.test(d.querySelector('.hoja .hilo').innerText) && /Diapositiva 1/.test(d.querySelector('.hoja .hilo').innerText), 'el comentario no sale en el hilo con su autor y su diapositiva');
      igual(jhToast(d), 'Ensayo: no se ha enviado.', 'el aviso al comentar');
      igual([V.PORTAL._st.bor.size, d.querySelector('.hoja .escr textarea').value], [0, ''], 'el borrador no se limpia');
      igual(d.querySelector('.feed [data-pid="p1"] .nc').textContent.trim(), '2 comentarios', 'el feed no cuenta el comentario');
      // pedir cambios, con su motivo, sobre la diapositiva 1
      jhBoton(d, d.querySelector('.hoja .acc'), 'Pedir cambios').click(); const dlg = await hasta(() => d.querySelector('.dlg'), 2000, '«¿Qué cambiarías?»');
      jhEscribe(V, dlg.querySelector('textarea'), 'Otra foto de portada'); if (dlg.querySelector('.tog').getAttribute('aria-pressed') !== 'true') dlg.querySelector('.tog').click();
      jhBoton(d, dlg, 'Enviar').click(); await hasta(() => !d.querySelector('.dlg'), 2000, 'que se cierre'); await espera(200);
      nada('pedir cambios');
      ok(/^Pediste cambios · Bruno/.test(jhPill(d)), 'el estado tras pedir cambios: ' + jhPill(d));
      ok(/pidió cambios/.test(d.querySelector('.hoja .hilo').innerText) && /Otra foto de portada/.test(d.querySelector('.hoja .hilo').innerText), 'el motivo no sale en el hilo');
      const a = V.PORTAL._st.d.aprs.slice(-1)[0]; igual([a.decision, a.motivo, a.diapositiva, a.version, a.autor_nombre], ['cambios', 'Otra foto de portada', 1, 'v1', 'Bruno'], 'la decisión de ensayo');
      igual(jhToast(d), 'Ensayo: no se ha enviado. Enviado: Kevin verá lo que cambiarías.', 'el aviso al pedir cambios');
      ok(/Pediste cambios/.test(d.querySelector('.feed [data-pid="p1"]').getAttribute('aria-label')), 'el feed no marca «Pediste cambios»');
      // aprobar y deshacer
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await hasta(() => /^Aprobada/.test(jhPill(d)), 2000, 'aprobada'); nada('aprobar');
      igual(jhToast(d), 'Ensayo: no se ha enviado. Aprobada. Queda lista para programar.', 'el aviso al aprobar');
      { const e = d.querySelector('.toast .toast-e'), t = d.querySelector('.toast .toast-t'); ok(e && t && t.getBoundingClientRect().top >= e.getBoundingClientRect().bottom - 1, 'lo que vería el cliente no va en su línea, debajo de la marca'); }
      ok(/Aprobada/.test(d.querySelector('.feed [data-pid="p1"]').getAttribute('aria-label')), 'el feed no marca «Aprobada»');
      jhBoton(d, d.querySelector('.hoja .acc'), 'Deshacer').click(); await hasta(() => /^Por aprobar/.test(jhPill(d)), 2000, 'deshecha'); nada('deshacer');
      igual(jhToast(d), 'Ensayo: no se ha enviado. Hecho: vuelve a esperar tu decisión.', 'el aviso al deshacer');
      d.querySelector('.hoja-x').click(); await espera(150);
      // comentar en una sesión de un esporádico
      await jhCli(d, 'Cala JH'); const s = await jhSesion(d);
      jhEscribe(V, s.querySelector('textarea'), 'Hola desde el ensayo'); s.querySelector('.env').click(); await espera(250);
      nada('comentar en una sesión');
      ok(/Hola desde el ensayo/.test(d.querySelector('.dlg.es-hoja .es-hilo').innerText), 'el comentario no sale en la sesión');
      igual(jhToast(d), 'Ensayo: no se ha enviado.', 'el aviso en una sesión');
      // el servidor no recibió nada, tampoco por otra puerta
      igual([T.aprobaciones.length, T.comentarios.length, T.comentarios_sesion.length], [0, 1, 1], 'el servidor tiene filas nuevas');
    });
  });

  prueba('JH4', 'Lo ensayado dura lo que debe (D-659): releer (también forzado) lo conserva sin repetirlo y sin repintar si nada cambió (también con decisiones de verdad en otras publicaciones); cambiar de cliente y volver, también; lo que decide de verdad el cliente después gana; otra versión de Kevin lo deja sin efecto; recargar lo borra', async () => {
    const T = jhFx(); T.miembros = jhMiembros(['u-bruno', null, true]); const srv = jhServidor(T);
    T.aprobaciones.push({ id: 'srv-p2', cliente_id: 'jh1', pid: 'p2', version: 'v1', decision: 'aprobada', motivo: null, diapositiva: null, autor_nombre: 'Ana', hora: new Date(Date.now() - 5 * 864e5).toISOString() });
    await jhPortal({ srv }, async (V, d) => {
      const ens = () => V.PORTAL._st.d.aprs.filter(a => String(a.id).startsWith('ensayo-')).length;
      await jhAbrir(d, 'p1'); jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await hasta(() => /^Aprobada/.test(jhPill(d)), 2000, 'aprobada');
      const cab = d.querySelector('.hoja .dl-h'), ta = d.querySelector('.hoja .escr textarea'); jhEscribe(V, ta, 'a medias'); ta.focus();
      const l0 = srv.lecturas.length; await V.PORTAL.refrescar(); await espera(100);
      ok(!d.hidden && srv.lecturas.length > l0, 'releer sin forzar no leyó (la página, oculta)');
      ok(d.querySelector('.hoja .dl-h') === cab && d.activeElement === ta && ta.value === 'a medias', 'releer sin cambios repinta la hoja o le quita el foco');
      await V.PORTAL.refrescar(true); await espera(100);
      igual([ens(), /^Aprobada/.test(jhPill(d))], [1, true], 'releer forzado lo pierde o lo repite');
      d.querySelector('.hoja-x').click(); await espera(150); await jhCli(d, 'Brisa JH'); await jhCli(d, 'Aire JH'); await jhAbrir(d, 'p1');
      igual([ens(), /^Aprobada · Bruno/.test(jhPill(d))], [1, true], 'cambiar de cliente y volver lo pierde: ' + jhPill(d));
      // el cliente de verdad pide cambios después: gana lo suyo, y en el hilo los dos, en su orden
      T.aprobaciones.push({ id: 'srv-c', cliente_id: 'jh1', pid: 'p1', version: 'v1', decision: 'cambios', motivo: 'De verdad', diapositiva: null, autor_nombre: 'Ana', hora: new Date(Date.now() + 1000).toISOString() });
      T.publicaciones[0].estado = 'cambios';
      await V.PORTAL.refrescar(true); await espera(150);
      ok(/^Pediste cambios · Ana/.test(jhPill(d)), 'la decisión de verdad no gana: ' + jhPill(d));
      igual(V.PORTAL._st.d.aprs.map(a => a.id.startsWith('ensayo-') ? 'ensayo' : a.id), ['ensayo', 'srv-p2', 'srv-c'], 'el orden');
      // Kevin la cambia (otra versión): lo ensayado deja de contar
      T.aprobaciones.length = 0; T.publicaciones[0].estado = 'por_aprobar'; await V.PORTAL.refrescar(true); await espera(150);
      ok(/^Aprobada/.test(jhPill(d)), 'sin la de verdad, vuelve la de ensayo');
      T.publicaciones[0].version = 'v2'; await V.PORTAL.refrescar(true); await espera(150);
      ok(/^Por aprobar/.test(jhPill(d)), 'otra versión: la decisión de ensayo sigue contando: ' + jhPill(d));
      igual(srv.escrito.length, 0, 'salió al servidor');
    });
    T.publicaciones[0].version = 'v1';
    await jhPortal({ srv }, async (V, d) => {   // recargar
      await jhAbrir(d, 'p1');
      igual([V.PORTAL._st.d.aprs.length, V.PORTAL._st.ens.size, /^Por aprobar/.test(jhPill(d))], [0, 0, true], 'recargar no lo borra');
    });
  });

  prueba('JH5', 'Nunca al revés (D-658, D-659): una cuenta que decide escribe de verdad y no ve el aviso de ensayo; una que decide en un cliente y mira otro, cada cliente lo suyo; sin `observa` en el servidor, escribe (decide el servidor); ensayar, salir y entrar sin recargar con una que decide: nada de lo ensayado y sus botones escriben', async () => {
    const aprobar = async (d, pid) => { await jhAbrir(d, pid); jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await espera(300); d.querySelector('.hoja-x').click(); await espera(150); };
    let T = jhFx(); T.miembros = jhMiembros(['u-ana', null, false]); let srv = jhServidor(T, { yo: 'u-ana' });
    await jhPortal({ srv }, async (V, d) => {
      await jhAbrir(d, 'p1'); jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await espera(300);
      igual(srv.escrito.map(e => e.tabla), ['aprobaciones'], 'la que decide no escribe de verdad'); igual(jhToast(d), 'Aprobada. Queda lista para programar.', 'su aviso');
    });
    T = jhFx(); T.miembros = jhMiembros(['u-bruno', 'jh1', false], ['u-bruno', 'jh2', true], ['u-bruno', 'jh3', true]); srv = jhServidor(T);
    await jhPortal({ srv }, async (V, d) => {
      await aprobar(d, 'p1'); igual(srv.escrito.length, 1, 'la mixta no escribe donde decide');
      await jhCli(d, 'Brisa JH'); await aprobar(d, 'q1'); igual(srv.escrito.length, 1, 'la mixta escribe donde mira');
    });
    T = jhFx(); T.miembros = jhMiembros(['u-bruno', null, true]); srv = jhServidor(T, { sinObserva: true });
    await jhPortal({ srv }, async (V, d) => { await aprobar(d, 'p1'); igual(srv.escrito.length, 1, 'sin `observa` en el servidor, ensaya'); });
    // ensayar, salir y entrar con otra cuenta (la que decide en ese cliente), sin recargar
    T = jhFx(); T.miembros = jhMiembros(['u-bruno', null, true], ['u-ana', 'jh1', false]); srv = jhServidor(T);
    await jhPortal({ srv }, async (V, d) => {
      await jhAbrir(d, 'p1'); jhEscribe(V, d.querySelector('.hoja .escr textarea'), 'De ensayo'); d.querySelector('.hoja .escr .env').click(); await espera(200);
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await hasta(() => /^Aprobada/.test(jhPill(d)), 2000, 'aprobada'); igual(srv.escrito.length, 0, 'el ensayo salió');
      d.querySelector('.hoja-x').click(); await espera(100); d.querySelector('.pv-salir').click();
      const f1 = await hasta(() => d.querySelector('form.ent-c input[type=email]'), 3000, 'la entrada'); igual(V.PORTAL._st.ens.size, 0, 'salir no vacía el ensayo');
      srv.siguiente = 'u-ana'; f1.value = 'ana@prueba.test'; f1.form.requestSubmit();
      const f2 = await hasta(() => d.querySelector('form.ent-c input.cod'), 3000, 'el código'); f2.value = '123456'; f2.form.requestSubmit();
      await hasta(() => d.querySelector('.pv .cols'), 4000, 'la web de la otra cuenta'); await espera(200);
      igual(jhEns(V), {}, 'la que decide entra en ensayo');
      const hj = await jhAbrir(d, 'p1');
      ok(!/De ensayo/.test(hj.innerText) && /^Por aprobar/.test(jhPill(d)), 'la que decide ve lo ensayado por la otra');
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await espera(300);
      igual(srv.escrito.map(e => e.tabla), ['aprobaciones'], 'sus botones no escriben de verdad'); ok(!/^Ensayo/.test(jhToast(d)), 've el aviso de ensayo');
    });
  });

  prueba('JH6', 'El dueño ensaya (D-658, decisión de Kevin del 10/12/2026): sin fila propia, aunque las de otros decidan, ni aprueba ni comenta en el servidor; lo ensayado lleva «Kevin · Uribe Visuals»', async () => {
    const T = jhFx(); T.miembros = jhMiembros(['u-ana', null, false]); const srv = jhServidor(T, { yo: 'u-kevin', dueno: true });
    await jhPortal({ srv }, async (V, d) => {
      await jhAbrir(d, 'p1'); jhEscribe(V, d.querySelector('.hoja .escr textarea'), 'Del dueño'); d.querySelector('.hoja .escr .env').click(); await espera(200);
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await hasta(() => /^Aprobada/.test(jhPill(d)), 2000, 'aprobada');
      igual(srv.escrito.length, 0, 'el dueño escribe en el servidor');
      ok(/^Aprobada · Kevin · Uribe Visuals/.test(jhPill(d)) && /Kevin · Uribe Visuals/.test(d.querySelector('.hoja .hilo').innerText), 'el autor de lo ensayado: ' + jhPill(d));
      const c = V.PORTAL._st.d.coms.find(x => x.texto === 'Del dueño'); igual([c && c.de_kevin, !!([...d.querySelectorAll('.hoja .hilo li')].find(li => /Del dueño/.test(li.textContent)) || { classList: { contains: () => false } }).classList.contains('kv')], [true, true], 'el comentario del dueño no es «de Kevin», como lo pondría el servidor');
    });
  });

  prueba('JH7', 'La barra de clientes (D-660): con más de dos, una sola línea que se desliza de lado, sin desbordar en vertical, con «Salir» en la misma fila, el elegido a la vista (también el último) y sitio para el aro del foco; en el ordenador, si caben, todos sin deslizar; con uno o dos, como siempre', async () => {
    const T8 = () => { const T = jhFx(); ['Hotel Salinas Playa Resort', 'Estudio Norte', 'Villa Brisa', 'Club Pádel Sur', 'Mar y Sal'].forEach((n, i) => T.clientes.push({ id: 'jh' + (i + 4), nombre: n + ' JH', handle: 'x' + i, foto: null, cuota_cent: 0, proxima_emision: null }));
      T.miembros = T.clientes.map(c => ({ cliente_id: c.id, nombre: 'Bruno', observa: true, user_id: 'u-bruno' })); return T; };
    const R = e => e.getBoundingClientRect();
    await jhPortal({ w: 390, h: 844, srv: jhServidor(T8()) }, async (V, d) => {
      const nav = d.querySelector('.pv-clis'), bs = [...nav.querySelectorAll('.pv-cli')];
      ok(nav.classList.contains('desliza') && bs.length === 8, 'la barra de ocho no se desliza');
      ok(bs.every(b => Math.abs(R(b).top - R(bs[0]).top) < 0.5 && Math.abs(R(b).height - R(bs[0]).height) < 0.5), 'la barra se parte en varias filas o un nombre en dos líneas');
      igual([nav.scrollHeight, nav.scrollWidth > nav.clientWidth], [nav.clientHeight, true], 'la barra desborda en vertical o no se desliza');
      const sal = R(d.querySelector('.pv-salir')); ok(sal.top < R(nav).bottom && sal.bottom > R(nav).top, '«Salir» va en otra fila');
      ok(R(bs[0]).top - R(nav).top >= 3.5 && R(nav).bottom - R(bs[0]).bottom >= 3.5 && R(bs[0]).left - R(nav).left >= 3.5, 'sin sitio para el aro del foco');
      const ult = bs[bs.length - 1], nombre = ult.textContent; ult.click();
      await hasta(() => ((d.querySelector('.pv-cli.on') || {}).textContent || '') === nombre && d.querySelector('.pv .cols'), 4000, 'el último cliente'); await espera(250);
      const n2 = d.querySelector('.pv-clis'), on = d.querySelector('.pv-cli.on');
      ok(R(on).left >= R(n2).left - 0.5 && R(on).right <= R(n2).right + 0.5, `el elegido no se ve: ${Math.round(R(on).left)}–${Math.round(R(on).right)} en ${Math.round(R(n2).left)}–${Math.round(R(n2).right)}`);
      igual(n2.scrollHeight, n2.clientHeight, 'tras elegir, la barra desborda en vertical');
    });
    await jhPortal({ w: 1440, h: 900, srv: jhServidor(T8()) }, async (V, d) => {
      const nav = d.querySelector('.pv-clis'); igual([nav.scrollWidth, nav.scrollHeight], [nav.clientWidth, nav.clientHeight], 'a 1440, la barra de ocho no cabe');
    });
    const T2 = jhFx(); T2.clientes.length = 2; T2.miembros = jhMiembros(['u-ana', 'jh1', false], ['u-ana', 'jh2', false]);
    await jhPortal({ w: 390, h: 844, srv: jhServidor(T2, { yo: 'u-ana' }) }, async (V, d) => {
      const nav = d.querySelector('.pv-clis'), cs = V.getComputedStyle(nav);
      igual([nav.classList.contains('desliza'), cs.flexWrap, cs.overflowX, cs.marginRight !== '0px'], [false, 'wrap', 'visible', true], 'con dos clientes, la barra cambia');
    });
  });
  prueba('JH8', 'Quién ensaya se vuelve a mirar en cada repaso (D-659, caso límite 6): la cuenta pasa a decidir con la página abierta y lo ensayado deja de verse, sus borradores de ensayo se van y lo siguiente se envía de verdad; si esa lectura falla, sigue como estaba (nada sale); los borradores de ensayo, nunca en el navegador', async () => {
    const T = jhFx(); T.miembros = jhMiembros(['u-bruno', null, true]); const srv = jhServidor(T);
    await jhPortal({ srv }, async (V, d) => {
      await jhAbrir(d, 'p1');
      jhBoton(d, d.querySelector('.hoja .acc'), 'Pedir cambios').click(); const dlg = await hasta(() => d.querySelector('.dlg'), 2000, '«¿Qué cambiarías?»');
      jhEscribe(V, dlg.querySelector('textarea'), 'Un motivo a medias'); jhBoton(d, dlg, 'Cancelar').click(); await espera(150);
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await hasta(() => /^Aprobada · Bruno/.test(jhPill(d)), 2000, 'aprobada en ensayo');
      jhEscribe(V, d.querySelector('.hoja .escr textarea'), 'A medias, de ensayo');
      ok(!Object.keys(V.localStorage).some(k => /^portal-(borrador|motivo)-/.test(k)), 'un borrador de ensayo (el comentario o el motivo) va al navegador');
      // la lectura de `miembros` falla en el repaso: sigue ensayando
      srv.falla = /^miembros/; await V.PORTAL.refrescar(true); await espera(150); srv.falla = null;
      ok(/^Aprobada · Bruno/.test(jhPill(d)) && 'jh1' in jhEns(V), 'una lectura fallida de quién ensaya cambia el ensayo');
      // pasa a decidir en jh1
      T.miembros.filter(m => m.cliente_id === 'jh1').forEach(m => { m.observa = false; });
      await V.PORTAL.refrescar(); await espera(200);
      igual(jhEns(V), { jh2: 'Bruno', jh3: 'Bruno' }, 'quién ensaya tras el repaso');
      ok(/^Por aprobar/.test(jhPill(d)) && !V.PORTAL._st.d.aprs.length, 'lo ensayado se sigue viendo: ' + jhPill(d));
      igual(V.PORTAL._st.bor.size, 0, 'su borrador de ensayo se queda');
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await espera(300);
      igual(srv.escrito.map(e => e.tabla), ['aprobaciones'], 'ya decide: lo siguiente no se envía'); ok(!/^Ensayo/.test(jhToast(d)), 'ya decide y ve el aviso de ensayo');
    });
  });

  prueba('JH9', 'Otra pestaña entra con otra cuenta sin recargar (D-659): esta empieza de cero con la suya (sin lo ensayado de la anterior y escribiendo de verdad si decide); la misma cuenta (un pase renovado) no la toca', async () => {
    const T = jhFx(); T.miembros = jhMiembros(['u-bruno', null, true], ['u-ana', 'jh1', false]); const srv = jhServidor(T);
    await jhPortal({ srv }, async (V, d) => {
      await jhAbrir(d, 'p1'); jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await hasta(() => /^Aprobada · Bruno/.test(jhPill(d)), 2000, 'aprobada en ensayo');
      const n0 = V.PORTAL._st.carga; srv.alCambiar({ id: 'u-bruno', email: 'cuenta@prueba.test' }); await espera(200);
      ok(V.PORTAL._st.carga === n0 && d.querySelector('.hoja') && /^Aprobada · Bruno/.test(jhPill(d)), 'un pase renovado de la misma cuenta la rehace');
      srv.yo = 'u-ana'; srv.alCambiar({ id: 'u-ana', email: 'ana@prueba.test' });
      await hasta(() => V.PORTAL._st.uid === 'u-ana' && d.querySelector('.pv .cols'), 4000, 'la web de la otra cuenta'); await espera(200);
      igual([jhEns(V), V.PORTAL._st.ens.size, !!d.querySelector('.hoja')], [{}, 0, false], 'la otra cuenta hereda el ensayo o la hoja');
      await jhAbrir(d, 'p1'); ok(/^Por aprobar/.test(jhPill(d)), 'la otra cuenta ve lo ensayado: ' + jhPill(d));
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await espera(300);
      igual(srv.escrito.map(e => e.tabla), ['aprobaciones'], 'la que decide no escribe de verdad');
    });
  });

  prueba('JH10', 'Lo ensayado no depende de la hora del aparato (D-659, lección 17): con el servidor por delante, una decisión de ensayo sobre una de verdad sigue contando al releer y nombra a quien la tomó; con el aparato por delante, una de verdad tomada después gana aunque su hora sea anterior a la del aparato', async () => {
    const pAnt = (id, s) => ({ id, cliente_id: 'jh1', pid: 'p1', version: 'v1', decision: 'cambios', motivo: id, diapositiva: null, autor_nombre: 'Ana', hora: new Date(Date.now() + s * 1000).toISOString() });
    // el servidor por delante: la de verdad, «dentro de» 90 s
    let T = jhFx(); T.miembros = jhMiembros(['u-bruno', null, true]); let srv = jhServidor(T);
    T.publicaciones[0].estado = 'cambios'; T.aprobaciones.push(pAnt('srv-a', 90));
    await jhPortal({ srv }, async (V, d) => {
      await jhAbrir(d, 'p1'); ok(/^Pediste cambios · Ana/.test(jhPill(d)), 'de partida: ' + jhPill(d));
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await hasta(() => /^Aprobada · Bruno/.test(jhPill(d)), 2000, 'aprobada en ensayo');
      await V.PORTAL.refrescar(true); await espera(150);
      ok(/^Aprobada · Bruno/.test(jhPill(d)), 'con el servidor por delante, lo ensayado se deshace solo al releer o nombra a otro: ' + jhPill(d));
      igual(V.PORTAL._st.d.aprs.map(a => a.id.startsWith('ensayo-') ? 'ensayo' : a.id), ['srv-a', 'ensayo'], 'el orden de las decisiones');
    });
    // el aparato por delante: la de verdad de antes, hace 60 s; la de después llega con la hora del servidor, «hace» 30 s
    T = jhFx(); T.miembros = jhMiembros(['u-bruno', null, true]); srv = jhServidor(T);
    T.publicaciones[0].estado = 'cambios'; T.aprobaciones.push(pAnt('srv-a', -60));
    await jhPortal({ srv }, async (V, d) => {
      await jhAbrir(d, 'p1'); jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await hasta(() => /^Aprobada · Bruno/.test(jhPill(d)), 2000, 'aprobada en ensayo');
      T.aprobaciones.push(pAnt('srv-b', -30));
      await V.PORTAL.refrescar(true); await espera(150);
      ok(/^Pediste cambios · Ana/.test(jhPill(d)), 'con el aparato por delante, la de verdad de después no gana: ' + jhPill(d));
      igual(srv.escrito.length, 0, 'salió al servidor');
    });
  });

  prueba('JH11', 'La hoja de una sesión de un esporádico (D-659, lección 2): con la lectura de su conversación fallida lo dice («No se pudo leer la conversación…», no «Aún sin comentarios.») y lo ensayado sigue debajo, una vez; con lo de antes, sale una vez. Su borrador de ensayo, nunca en el navegador. En el móvil, el aviso de ensayo va arriba con la hoja de una sesión y no tapa lo que se acaba de escribir', async () => {
    const T = jhFx(); T.miembros = jhMiembros(['u-bruno', null, true]); const srv = jhServidor(T);
    await jhPortal({ w: 390, h: 664, srv }, async (V, d) => {
      await jhCli(d, 'Cala JH'); let s = await jhSesion(d);
      jhEscribe(V, s.querySelector('textarea'), 'Hola de ensayo');
      ok(!Object.keys(V.localStorage).some(k => /^portal-borrador-s-/.test(k)), 'el borrador de ensayo de la sesión va al navegador');
      s.querySelector('.env').click(); await espera(250);
      const t = d.querySelector('.toast'), li = [...s.querySelectorAll('.es-hilo li')].find(x => /Hola de ensayo/.test(x.textContent));
      ok(t && li && t.getBoundingClientRect().bottom <= s.getBoundingClientRect().top + 1, 'el aviso tapa la hoja de la sesión: ' + (t && Math.round(t.getBoundingClientRect().bottom)) + ' / ' + Math.round(s.getBoundingClientRect().top));
      s.querySelector('.plan-x').click(); await espera(150);
      // con lo de antes (el repaso): una vez
      srv.falla = /^comentarios_sesion/; await V.PORTAL.refrescar(true); await espera(150);
      igual(V.PORTAL._st.d.cses.map(c => c.texto), ['Una de antes', 'Hola de ensayo'], 'con lo de antes, lo ensayado se pierde o se repite');
      // sin lo de antes (otro cliente y volver): lo dice, y lo ensayado sigue, una vez, también en el repaso siguiente
      srv.falla = null; await jhCli(d, 'Aire JH'); srv.falla = /^comentarios_sesion/; await jhCli(d, 'Cala JH');
      await V.PORTAL.refrescar(true); await espera(150); srv.falla = null;
      s = await jhSesion(d); const txt = s.querySelector('.es-hilo').innerText;
      ok(/No se pudo leer la conversación/.test(txt) && !/Aún sin comentarios/.test(txt), 'con la lectura fallida, la hoja no lo dice: ' + txt);
      igual(V.PORTAL._st.d.cses.map(c => c.texto), ['Hola de ensayo'], 'con la lectura fallida, lo ensayado se pierde o se repite');
      s.querySelector('.plan-x').click(); await espera(150);
      await V.PORTAL.refrescar(true); await espera(150);
      igual(V.PORTAL._st.d.cses.map(c => c.texto), ['Una de antes', 'Hola de ensayo'], 'al leer bien, la conversación entera y lo ensayado');
      igual(srv.escrito.length, 0, 'salió al servidor');
    });
  });

  prueba('JH12', 'La barra de clientes movida a mano se queda donde se dejó (D-660): al cambiar solo el alto, con cada letra que llega y al repintar un esporádico cada minuto; con otro cliente o con otro ancho, el elegido vuelve a la vista', async () => {
    const T = jhFx(); ['Hotel Salinas Playa Resort', 'Estudio Norte', 'Villa Brisa', 'Club Pádel Sur', 'Mar y Sal'].forEach((n, i) => T.clientes.push({ id: 'jh' + (i + 4), nombre: n + ' JH', handle: 'x' + i, foto: null, cuota_cent: 0, proxima_emision: null }));
    T.clientes.find(c => c.id === 'jh3').nombre = 'Zafiro JH';   // el esporádico, el último de la barra
    T.miembros = T.clientes.map(c => ({ cliente_id: c.id, nombre: 'Bruno', observa: true, user_id: 'u-bruno' }));
    const R = e => e.getBoundingClientRect();
    await jhPortal({ w: 390, h: 844, srv: jhServidor(T) }, async (V, d) => {
      await jhCli(d, 'Zafiro JH');
      const nav = () => d.querySelector('.pv-clis.desliza'), visto = () => { const n = nav(), on = n.querySelector('.pv-cli.on'); return R(on).left >= R(n).left - 0.5 && R(on).right <= R(n).right + 0.5; };
      ok(nav().scrollLeft > 0 && visto(), 'el elegido no está a la vista al elegirlo');
      nav().scrollLeft = 0; await espera(120); ok(!visto(), 'movida a mano, el elegido sigue a la vista (la prueba no prueba nada)');
      V.frameElement.style.height = '700px'; await espera(150); V.dispatchEvent(new V.Event('resize')); await espera(150);
      igual(nav().scrollLeft, 0, 'cambiar solo el alto la vuelve a colocar');
      V.document.fonts.dispatchEvent(new V.Event('loadingdone')); await espera(80); igual(nav().scrollLeft, 0, 'una letra que llega la vuelve a colocar');
      const n0 = nav(); await V.PORTAL.refrescar(true); await espera(200);
      ok(nav() !== n0, 'el esporádico no se repintó entero (la prueba no prueba nada)'); igual(nav().scrollLeft, 0, 'repintar el esporádico la vuelve a colocar');
      V.frameElement.style.width = '420px'; await espera(150); V.dispatchEvent(new V.Event('resize')); await espera(150);
      ok(visto(), 'con otro ancho, el elegido no vuelve a la vista');
      nav().scrollLeft = 0; await espera(120); await jhCli(d, 'Villa Brisa JH'); ok(visto(), 'con otro cliente, el elegido no está a la vista');
    });
  });
  prueba('JH13', 'Los huecos de cargar (D-659): mientras se vuelve a cargar con otra cuenta (otra pestaña), el repaso no pinta lo de antes; si otra cuenta entra mientras tanto, la carga vieja no pisa a la nueva; mientras se cambia de cliente, lo que aún se ve del anterior no escribe con el nuevo, en ningún sentido (de verdad ni en ensayo); la entrada no se repinta con el repaso', async () => {
    const T = jhFx(); T.miembros = jhMiembros(['u-bruno', 'jh1', false], ['u-bruno', 'jh2', true], ['u-bruno', 'jh3', true]); const srv = jhServidor(T);
    await jhPortal({ srv }, async (V, d) => {
      const cerrarHoja = async () => { const hx = d.querySelector('.hoja-x'); if (hx) hx.click(); await espera(150); };
      // la hoja de una del anterior (jh1, decide) con el cliente nuevo puesto (jh2, ensaya)
      await jhAbrir(d, 'p1'); V.PORTAL._st.cli = 'jh2';
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await espera(300);
      igual([srv.escrito.length, V.PORTAL._st.ens.size], [0, 0], 'lo del cliente que decide escribe con el que ensaya');
      ok(!/^Ensayo/.test(jhToast(d)), 'sale el aviso de ensayo'); V.PORTAL._st.cli = 'jh1'; await cerrarHoja();
      // al revés: la de uno que ensaya (jh2) con el cliente nuevo que decide (jh1) puesto
      await jhCli(d, 'Brisa JH'); await jhAbrir(d, 'q1'); V.PORTAL._st.cli = 'jh1';
      jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await espera(300);
      igual([srv.escrito.length, V.PORTAL._st.ens.size], [0, 0], 'lo del cliente que ensaya escribe de verdad con el que decide');
      V.PORTAL._st.cli = 'jh2'; await cerrarHoja();
      // otra cuenta entra (u-bruno2, ensaya) y su lectura de `miembros` tarda; mientras, otra más (u-ana, decide), que lee rápido
      const puertas = {}, leer0 = srv.api.leer;
      srv.api.leer = async ruta => { if (ruta.startsWith('miembros') && puertas[srv.yo]) await puertas[srv.yo].p; return leer0(ruta); };
      const puerta = () => { let r; const p = new Promise(x => { r = x; }); return { p, r }; };
      T.miembros.push(...jhMiembros(['u-bruno2', null, true]).map(m => ({ ...m, nombre: 'Bruno 2' })), ...jhMiembros(['u-ana', 'jh1', false], ['u-ana', 'jh2', true], ['u-ana', 'jh3', true]));
      puertas['u-bruno2'] = puerta(); srv.yo = 'u-bruno2'; srv.alCambiar({ id: 'u-bruno2', email: 'otra@prueba.test' }); await espera(100);
      await V.PORTAL.refrescar(true); await espera(150);
      ok(!d.querySelector('.pv .cols') && V.PORTAL._st.d === null, 'mientras se carga, el repaso pinta lo de antes');
      // la tercera cuenta entra y carga; la lectura vieja (de u-bruno2) llega después, leída ya con la sesión de u-ana
      srv.yo = 'u-ana'; srv.alCambiar({ id: 'u-ana', email: 'ana@prueba.test' });
      await hasta(() => V.PORTAL._st.uid === 'u-ana' && d.querySelector('.pv .cols'), 4000, 'la web de la tercera cuenta'); await espera(150);
      puertas['u-bruno2'].r(); await espera(400);
      igual([V.PORTAL._st.uid, jhEns(V)], ['u-ana', { jh2: 'Ana', jh3: 'Ana' }], 'la carga vieja pisa a la nueva');
      await jhCli(d, 'Aire JH'); await jhAbrir(d, 'p1'); jhBoton(d, d.querySelector('.hoja .acc'), 'Aprobar').click(); await espera(300);
      igual(srv.escrito.map(e => e.tabla), ['aprobaciones'], 'la que decide no escribe de verdad'); await cerrarHoja();
      // la entrada: el repaso no la repinta ni pinta lo de antes encima
      srv.alCambiar(null); const f = await hasta(() => d.querySelector('form.ent-c input[type=email]'), 3000, 'la entrada');
      f.value = 'a-medias@prueba'; await V.PORTAL.refrescar(true); await espera(200);
      ok(d.querySelector('form.ent-c input[type=email]') === f && f.value === 'a-medias@prueba' && !d.querySelector('.pv .cols'), 'el repaso repinta la entrada o pinta lo de antes encima');
    });
  });
  // ---- /mesa-90 · lote 3 ----

  // ---- mesa-100 · lote 1 ----
  const JI_DIC = '2026-12';
  prueba('JI1', 'crearMes no une por error: un id que ya es de otro cliente se rechaza si su tipo o su fecha no son los suyos (el error los dice) y no crea nada; una collab de verdad (mismo id, tipo y fecha) queda unida y su foto va a los dos (D-663)', async () => {
    await limpiar();
    const col = { id: 'ji1-col', name: 'Foto 1.1', type: 'Foto', date: `${MES}-10T12:00:00.000+01:00` }, k2 = `${CLIENTE2}-${MES}`;
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true });
    const [f] = await poner('ji1-col', [await foto('ji1a.jpg')]); await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1)], past: [], force: true });
    const otra = async () => (await M._in.idbGet('boards', k2)).slots.find(s => s.id === 'ji1-col');
    for (const [tipo, fecha] of [['Reel', `${MES}-20T19:30`], ['Foto', `${MES}-11T12:00`], ['Carrusel', `${MES}-10T12:00`]]) {   // otro tipo y otra fecha; solo la fecha; solo el tipo
      const r = await M.crearMes(CLIENTE, MES, [{ id: 'ji1-col', nombre: 'Otra 1.2', tipo, fecha }]);
      ok(r && r.error && (r.problemas || []).some(p => p.includes('ji1-col') && p.includes('Foto') && p.includes(`${MES}-10T12:00`)), `${tipo} ${fecha}: no se rechazó, o el error no dice el tipo y la fecha que tiene: ` + json(r));
      ok(!slot('ji1-col'), `${tipo} ${fecha}: entró en el tablero`);
      const o = await otra(); igual([o.name, o.type, o.date, o.photos], [col.name, col.type, col.date, [f]], `${tipo} ${fecha}: cambió la del otro cliente`);
    }
    const r = await M.crearMes(CLIENTE, MES, [{ id: 'ji1-col', nombre: 'Foto 1.1', tipo: 'Foto', fecha: `${MES}-10T12:00` }]);
    ok(r && r.ok, 'la collab de verdad no se creó: ' + json(r));
    igual(M._test.shared('ji1-col').length, 1, 'la collab no quedó unida');
    igual(slot('ji1-col').photos, [f], 'la foto del otro cliente no está en la collab');
    const [g] = await poner('ji1-col', [await foto('ji1b.jpg')]); await M.flush();
    await hasta(async () => (await otra()).photos.includes(g), 4000, 'la foto nueva en la copia del otro cliente');
  });
  prueba('JI2', 'Una collab no dice «Guardado» si no se pudo escribir la copia del otro cliente: dice «No se pudo guardar», y la copia llega en el guardado siguiente (D-664)', async () => {
    await limpiar();
    const col = { id: 'ji2-col', name: 'COLLAB Foto JI2', type: 'Foto', date: `${MES}-12T12:00:00.000+01:00` }, k2 = `${CLIENTE2}-${MES}`;
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [col], past: [], force: true }); await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [col], past: [], force: true }); await M.flush();
    igual(M._test.shared('ji2-col').length, 1, 'la collab no quedó enlazada');
    const P = W.IDBObjectStore.prototype, put0 = P.put;
    P.put = function (v, k) { if (this.name === 'boards' && k === k2) throw new W.DOMException('JI2: lleno', 'QuotaExceededError'); return put0.call(this, v, k); };
    try {
      M._test.setNote('ji2-col', 'Contexto JI2');
      await hasta(() => /Guardando/.test(q('.save').textContent), 4000, 'el guardado empieza');   // el «Guardado» de antes no cuenta
      await hasta(() => /No se pudo guardar|Guardado/.test(q('.save').textContent), 4000, 'el guardado');
      igual([q('.save').textContent, q('.save').classList.contains('err')], ['No se pudo guardar', true], 'con la copia sin escribir');
    } finally { P.put = put0; }
    await M.flush();
    await hasta(async () => ((await M._in.idbGet('boards', k2)).slots.find(s => s.id === 'ji2-col') || {}).note === 'Contexto JI2', 4000, 'la copia del otro cliente en el guardado siguiente');
    igual(q('.save').textContent, 'Guardado', 'tras escribir la copia');
  });
  prueba('JI3', 'Con cambios sin aplicar en el editor, abrir o crear otro mes desde fuera (MESA.open, crearMes, init, openClient) se niega con «Cierra el editor antes…» y el editor sigue con lo suyo; MESA.status().editor lo dice; MESA.open del mes abierto no lo vuelve a abrir (D-665, D-666)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2)]);
    const kNov = `${CLIENTE}-${MES}`, r0 = await M.crearMes(CLIENTE, JI_DIC, [{ nombre: 'Foto 1.1', tipo: 'Foto', fecha: `${JI_DIC}-03T12:00` }]); ok(r0 && r0.ok, json(r0));
    const kDic = r0.clave;
    igual((await M.open(kNov)).key, kNov, 'de vuelta a noviembre');
    await poner('r1', [await foto('ji3a.jpg'), await foto('ji3b.jpg')]);
    igual(M.status().editor, null, 'sin editor, MESA.status().editor');
    await abrirEditor('r1');
    igual(M.status().editor, { slot: 'r1', pendiente: false }, 'el editor abierto sin cambios');
    const S0 = M._in.S, E0 = ed(), sigue = () => M._in.S === S0 && ed() === E0 && M.libre.abierto() && M.status().key === kNov;
    igual((await M.open(kNov)).key, kNov, 'MESA.open del mes abierto'); ok(sigue(), 'MESA.open del mes abierto lo volvió a abrir y cerró el editor');
    accion('fmt', { v: 'q11' }); await espera(30); ok(M.libre.pendiente(), 'el editor sin cambios sin aplicar');
    igual(M.status().editor, { slot: 'r1', pendiente: true }, 'el editor con cambios');
    for (const [que, fn] of [['open', () => M.open(kDic)], ['crearMes', () => M.crearMes(CLIENTE, JI_DIC, [{ nombre: 'Foto 1.2', tipo: 'Foto', fecha: `${JI_DIC}-04T12:00` }])],
      ['init', () => M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1, 'Carrusel'), pub(2)], past: [] })], ['openClient', () => M.openClient(CLIENTE2)]]) {
      let r; try { r = await fn(); if (que === 'init') r = { error: 'no lanzó: ' + json(r) }; } catch (e) { r = { error: (que === 'init' ? '' : 'lanzó: ') + String((e && e.message) || e) }; }   // init se niega lanzando, como al importar
      ok(r && /^Cierra el editor antes/.test(r.error || ''), `${que} no se negó: ` + json(r));
      ok(sigue() && M.libre.pendiente(), `${que}: cambió el mes o el editor`);
    }
    igual((await M._in.idbGet('boards', kDic)).slots.length, 1, 'crearMes creó algo con el editor con cambios');
    igual((await M.open(kNov)).key, kNov, 'MESA.open del mes abierto con cambios en el editor'); ok(sigue() && M.libre.pendiente(), 'con cambios, MESA.open del mes abierto cerró el editor');
    M.libre.cerrar(); await espera(30);
    igual(M.status().editor, null, 'cerrado el editor');
    igual((await M.open(kDic)).key, kDic, 'cerrado el editor, MESA.open no abre el otro mes');
  });
  prueba('JI4', 'Un ⌘Z tras «Aplicar» deshace solo esa publicación: lo que una skill cambió en otra mientras se editaba se queda, en su propio paso (el siguiente); ⇧⌘Z los rehace en orden (D-667)', async () => {
    await tablero([pub(1, 'Carrusel'), pub(2)]);
    await poner('r1', [await foto('ji4a.jpg'), await foto('ji4b.jpg')]); await M.flush();
    const p0 = slot('r1').photos.slice(), can = () => !!(slot('r2').estado && slot('r2').estado.v === 'cancelado');
    await abrirEditor('r1'); accion('fmt', { v: 'q11' }); await espera(30);
    M.setEstado('r2', 'cancelado', { motivo: 'JI4' }); await M.flush();   // una skill, con el editor abierto
    ok(can(), 'la skill no canceló la otra');
    await aplicarEditor();
    const fmt = () => slot('r1').fmt || 'v45'; igual(fmt(), 'q11', 'no se aplicó');
    M._test.undo(); await espera(60);
    igual([slot('r1').photos, fmt()], [p0, 'v45'], '⌘Z no deshizo lo del editor');
    ok(can(), '⌘Z deshizo también lo que hizo la skill');
    M._test.undo(); await espera(60);
    ok(!can(), 'el segundo ⌘Z no deshizo lo de la skill'); igual(fmt(), 'v45', 'el segundo ⌘Z tocó la del editor');
    M._test.redo(); await espera(60); ok(can() && fmt() === 'v45', '⇧⌘Z: primero lo de la skill');
    M._test.redo(); await espera(60); ok(can() && fmt() === 'q11', '⇧⌘Z: después lo del editor');
  });
  prueba('JI5', 'MESA.mover, MESA.cambiarTipo, MESA.madridISO y MESA.semanaDe hacen lo mismo que las de pruebas que usaba calendar-creator, que siguen como estaban (D-668)', async () => {
    await tablero([pub(1), pub(2, 'Foto', 4)]);
    for (const n of ['mover', 'cambiarTipo', 'madridISO', 'semanaDe']) ok(typeof M[n] === 'function', 'falta MESA.' + n);
    igual(M.madridISO('2026-11-20', '19:30'), M._test.madridISO('2026-11-20', '19:30'), 'madridISO');
    for (const [d, c] of [['2026-11-08', 1], ['2026-11-30', 1], ['2026-12-01', 15]]) igual(M.semanaDe(d, c), M._test.weekOfCycle(d, c), 'semanaDe ' + d);
    igual(M.mover('r1', M.madridISO('2026-11-20', '19:30')), true, 'mover');
    igual(Date.parse(slot('r1').date), Date.parse('2026-11-20T19:30:00+01:00'), 'mover: la fecha');
    igual(M.mover('r1', M.madridISO('2027-03-02', '12:00')), 'fuera de la mesa', 'mover fuera de la mesa');
    igual(M.mover('nada', M.madridISO('2026-11-21', '12:00')), 'no existe', 'mover una que no está');
    igual(M.cambiarTipo('r2', 'Reel'), true, 'cambiarTipo'); igual(slot('r2').type, 'Reel', 'cambiarTipo: el tipo'); igual(M.cambiarTipo('nada', 'Reel'), 'no existe', 'cambiarTipo de una que no está'); ok(/Reel/.test(slot('r2').name), 'el nombre no ganó «Reel»: ' + slot('r2').name);
    igual(M._test.setDate('r2', M.madridISO('2026-11-21', '12:00')), true, 'MESA._test.setDate dejó de funcionar');
    M._test.setType('r2', 'Foto'); igual(slot('r2').type, 'Foto', 'MESA._test.setType dejó de funcionar');
  });
  prueba('JI6', 'En el editor, la barra de tamaño de la bandeja pinchada sigue con el foco tras cada flecha (la segunda pasaba de diapositiva o movía la capa); movida con el ratón, lo suelta como siempre (D-669, D-091)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('ji6a.jpg'), await foto('ji6b.jpg')]);
    const E = await abrirEditor('r1'), r = await hasta(() => E.el.querySelector('.lb-foot .ttam input'), 3000, 'la barra de tamaño');
    const v0 = +r.value, i0 = ed().i;
    const flecha = () => {   // la tecla, donde está el foco; en la barra, lo que hace el navegador con ella (una tecla sintética no la mueve)
      const t = D.activeElement || D.body, ev = new W.KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', bubbles: true, cancelable: true });
      t.dispatchEvent(ev);
      if (t === r && !ev.defaultPrevented) { r.value = String(+r.value + 1); r.dispatchEvent(new W.Event('input', { bubbles: true })); r.dispatchEvent(new W.Event('change', { bubbles: true })); }
    };
    r.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); r.focus(); ok(D.activeElement === r, 'la barra sin el foco');
    flecha(); ok(D.activeElement === r, 'tras la primera flecha, la barra soltó el foco');
    flecha(); ok(D.activeElement === r, 'tras la segunda flecha, la barra soltó el foco');
    igual([+r.value, ed().i], [v0 + 2, i0], 'el valor de la barra o la diapositiva');
    r.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); r.value = String(+r.value - 1); r.dispatchEvent(new W.Event('input', { bubbles: true })); r.dispatchEvent(new W.Event('change', { bubbles: true }));
    ok(D.activeElement !== r, 'movida con el ratón, la barra no soltó el foco (D-091)');
  });
  prueba('JI7', 'Un mes exportado con los restos de Notion (notionAt del tablero, uploaded de cada publicación) y vuelto a importar queda igual, sin ellos, al guardar; notionName, notionDate y notionType siguen; crearMes no escribe notionAt (D-670)', async () => {
    await tablero([pub(1), pub(2, 'Carrusel')]);
    const key = `${CLIENTE}-${MES}`;
    await poner('r1', [await foto('ji7a.jpg')]); await poner('r2', [await foto('ji7b.jpg'), await foto('ji7c.jpg')]);
    M._test.setNote('r1', 'Contexto JI7'); await M.flush();
    const corte = b => ({ key: b.key, month: b.month, span: b.span || 1, crops: b.crops || {}, slots: b.slots.map(x => ({ id: x.id, name: x.name, type: x.type, date: x.date, notionName: x.notionName, notionDate: x.notionDate, notionType: x.notionType, photos: x.photos, note: x.note || '' })) });
    const d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()), b0 = d.boards.find(b => b.key === key), antes = corte(b0);
    b0.notionAt = '2026-10-20T10:00:00.000Z'; b0.slots.forEach(x => { x.uploaded = { fileIds: (x.photos || []).slice(), note: '', crop: '[]', at: '2026-10-20T10:00:00.000Z' }; });
    await sinMes(key);
    const r = await M.importData(d, { confirm: false }); ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(key); await M.flush();
    const g = await M._in.idbGet('boards', key);
    ok(!('notionAt' in g), 'el tablero sigue con notionAt');
    ok(g.slots.every(x => !('uploaded' in x)), 'una publicación sigue con uploaded');
    igual(corte(g), antes, 'el mes importado no quedó igual');
    ok(g.slots.every(x => x.notionName && x.notionDate && x.notionType), 'se perdieron notionName, notionDate o notionType');
    const c = await M.crearMes(CLIENTE, JI_DIC, [{ nombre: 'Foto 1.1', tipo: 'Foto', fecha: `${JI_DIC}-03T12:00` }]); ok(c && c.ok, json(c));
    await M.flush(); ok(!('notionAt' in (await M._in.idbGet('boards', c.clave))), 'crearMes escribió notionAt');
  });
  prueba('JI8', 'La barra de tamaño del editor: con el foco, Escape devuelve las teclas al editor sin cerrarlo; otra tecla en mitad de un arrastre con el ratón no le deja el foco (D-669, D-091)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('ji8a.jpg'), await foto('ji8b.jpg')]);
    const E = await abrirEditor('r1'), r = await hasta(() => E.el.querySelector('.lb-foot .ttam input'), 3000, 'la barra de tamaño');
    const tecla = k => { const t = D.activeElement || D.body, ev = new W.KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true }); t.dispatchEvent(ev); return ev; };
    r.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); r.focus(); tecla('ArrowRight'); ok(D.activeElement === r, 'la barra sin el foco');
    tecla('Escape'); await espera(30);
    ok(D.activeElement !== r, 'Escape no soltó la barra'); ok(M.libre.abierto() && ed() === E, 'Escape en la barra cerró el editor');
    r.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true })); r.focus(); tecla('Shift');
    r.value = String(+r.value + 1); r.dispatchEvent(new W.Event('input', { bubbles: true })); r.dispatchEvent(new W.Event('change', { bubbles: true }));
    ok(D.activeElement !== r, 'con ⇧ en mitad del arrastre, la barra se quedó con el foco');
  });
  prueba('JI9', 'Abrir un mes guardado con los restos de Notion no lo cuenta como un cambio: sus publicaciones no cambian de revisión («at») por perderlos (D-670, D-253)', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    const key = `${CLIENTE}-${MES}`, d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()), b0 = d.boards.find(b => b.key === key);
    b0.notionAt = '2026-10-20T10:00:00.000Z'; b0.slots.forEach(x => { x.uploaded = { fileIds: [], note: '', crop: '[]', at: '2026-10-20T10:00:00.000Z' }; x.at = 1000; });
    await sinMes(key);
    const r = await M.importData(d, { confirm: false }); ok(r && !r.error, 'importar falló: ' + json(r));
    await M.open(key); await M.flush();
    const g = await M._in.idbGet('boards', key);
    igual(g.slots.map(x => x.at), b0.slots.map(() => 1000), 'abrir el mes cambió la revisión de sus publicaciones');
    ok(g.slots.every(x => !('uploaded' in x)) && !('notionAt' in g), 'los restos de Notion siguen en el mes guardado');
  });
  prueba('JI10', 'Si al abrir un mes no se puede guardar, el mes se abre igual y dice «No se pudo guardar» (antes la apertura fallaba a medias; D-664)', async () => {
    await tablero([pub(1), pub(2)]); await M.flush();
    const key = `${CLIENTE}-${MES}`, P = W.IDBObjectStore.prototype, put0 = P.put;
    P.put = function (v, k) { if (this.name === 'boards' && k === key) throw new W.DOMException('JI10: lleno', 'QuotaExceededError'); return put0.call(this, v, k); };
    let st;
    try { st = await M.open(key); } catch (e) { st = { error: 'lanzó: ' + String((e && e.message) || e) }; } finally { P.put = put0; }
    igual(st && st.key, key, 'la apertura falló: ' + json(st));
    igual([q('.save').textContent, q('.save').classList.contains('err')], ['No se pudo guardar', true], 'el aviso');
    ok(M.board().slots.length === 2 && q('.feed'), 'el mes no se dibujó');
    await M.flush(); igual(q('.save').textContent, 'Guardado', 'tras guardar de nuevo');
  });
  prueba('JI11', 'crearMes: una collab cuya fecha en el otro cliente lleva segundos se une con la misma hora al minuto (D-663)', async () => {
    await limpiar();
    await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [{ id: 'ji11-col', name: 'COLLAB Foto JI11', type: 'Foto', date: `${MES}-10T12:00:30.000+01:00` }], past: [], force: true }); await M.flush();
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: MES, slots: [pub(1)], past: [], force: true }); await M.flush();
    const r = await M.crearMes(CLIENTE, MES, [{ id: 'ji11-col', nombre: 'COLLAB Foto JI11', tipo: 'Foto', fecha: `${MES}-10T12:00` }]);
    ok(r && r.ok, 'la collab con segundos no se pudo crear: ' + json(r));
    igual(M._test.shared('ji11-col').length, 1, 'la collab no quedó unida');
    await M.flush(); igual(Date.parse((await M._in.idbGet('boards', `${CLIENTE2}-${MES}`)).slots.find(x => x.id === 'ji11-col').date), Date.parse(`${MES}-10T12:00:30.000+01:00`), 'la fecha del otro cliente perdió sus segundos');
  });
  prueba('JI12', 'Con cambios sin aplicar en el editor, MESA.updateClient que cambia el servicio del cliente abierto se niega con «Cierra el editor antes…» sin cambiar nada (antes lo cambiaba y dejaba abierto el tablero de un cliente de «Solo contenido»; D-665, D-312)', async () => {
    await tablero([pub(1, 'Carrusel')]);
    await poner('r1', [await foto('ji12a.jpg'), await foto('ji12b.jpg')]);
    await abrirEditor('r1'); accion('fmt', { v: 'q11' }); await espera(30); ok(M.libre.pendiente(), 'el editor sin cambios sin aplicar');
    let r; try { r = await M.updateClient(CLIENTE, { servicio: 'contenido' }); r = { error: 'no lanzó: ' + json(r) }; } catch (e) { r = { error: String((e && e.message) || e) }; }
    ok(/^Cierra el editor antes/.test(r.error), 'no se negó: ' + json(r));
    ok((((await M.clients()) || []).find(c => c.id === CLIENTE) || {}).servicio !== 'contenido', 'cambió el servicio');
    ok(M.libre.abierto() && M.libre.pendiente(), 'el editor perdió lo suyo');
    const c = await M.updateClient(CLIENTE, { metricas: '' }); ok(c && c.id === CLIENTE, 'otro cambio del cliente se negó: ' + json(c));
  });
  // ---- /mesa-100 · lote 1 ----
  // ---- mesa-100 · lote 2 ----
  prueba('JJ1', 'El iPhone abierto de un día para otro (D-678): al volver a la app (visibilitychange) y cada minuto, si cambió el día de Madrid, «Tareas» y «Hoy» se leen y se pintan otra vez; el mismo día no relee, y releer no escribe', async () => {   // al día a propósito (D-762): la del miércoles, en «Esta semana» hasta medianoche
    const key = await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), R = [
      { id: 'tkjj1martes00001', tipo: 'tarea', txt: 'Tarea del martes JJ1', fecha: '2026-11-03', creada: ahora, at: ahora },
      { id: 'tkjj1miercoles01', tipo: 'tarea', txt: 'Tarea del miércoles JJ1', fecha: '2026-11-04', creada: ahora, at: ahora }
    ];
    await M._in.diario.sinDiario('tareas', 'readwrite', st => R.forEach(r => st.put(r, r.id)));
    try {
      await enMovilPagina(async () => {
        const grupo = id => ((M.movil._L.tareas || []).find(x => x.id === id) || {}).grupo;
        const seccion = id => { const f = W.document.querySelector(`#movil [data-a="tver"][data-id="${id}"]`), s = f && f.closest('section.sec'); return s ? s.querySelector('.sec-h h2').firstChild.textContent.replace(/\u00a0/g, ' ').trim() : ''; };
        const cabecera = () => (W.document.querySelector('#movil .titulo p') || {}).textContent || '';
        // el martes a las 23:58: el primer repaso ve otro día que el del arranque (el reloj de la batería) y lee
        M._test.reloj(Date.parse('2026-11-03T23:58:00+01:00'));
        await irMovil('#tareas', '#movil .titulo');
        ok(M.movil._t.alDia() === true, 'el repaso no vio el día nuevo respecto al del arranque');
        await hasta(() => grupo('tkjj1martes00001') === 'hoy' && grupo('tkjj1miercoles01') === 'man', 6000, 'las tareas del martes y del miércoles');
        await hasta(() => seccion('tkjj1martes00001') === 'Hoy' && !seccion('tkjj1miercoles01'), 4000, 'la del martes en «Hoy»');
        await irMovil('#tareas/semana', '#movil [data-a="tver"][data-id="tkjj1miercoles01"]'); igual(seccion('tkjj1miercoles01'), 'Mañana, mié 4', 'la del miércoles, en Esta semana'); await irMovil('#tareas', '#movil [data-a="tver"][data-id="tkjj1martes00001"]');
        // el mismo día: nada que releer
        ok(M.movil._t.alDia() === false, 'el mismo día releyó');
        // las 00:01 del miércoles, de vuelta a la app: «Tareas» con el día nuevo, sin escribir nada
        M._test.reloj(Date.parse('2026-11-04T00:01:00+01:00'));
        const n = contarEscrituras(), ls0 = W.localStorage.setItem; let nls = 0; W.localStorage.setItem = function (...a) { nls++; return ls0.apply(this, a); };
        try {
          W.document.dispatchEvent(new W.Event('visibilitychange'));
          await hasta(() => grupo('tkjj1miercoles01') === 'hoy' && grupo('tkjj1martes00001') === 'pasado', 6000, 'al volver a la app, «Tareas» sigue en el martes');
          await hasta(() => seccion('tkjj1miercoles01') === 'Hoy' && seccion('tkjj1martes00001') === 'Se ha pasado', 4000, 'lo pintado sigue en el martes');
          await espera(300);
          igual([n.total, nls], [0, 0], 'releer al cambiar el día escribió: ' + n.de.join(', '));
        } finally { W.localStorage.setItem = ls0; }
        // el jueves, en «Hoy», el repaso de cada minuto: la cabecera y su lista con el jueves
        await irMovil('#hoy', '#movil .titulo p');
        M._test.reloj(Date.parse('2026-11-05T00:02:00+01:00'));
        ok(M.movil._t.alDia() === true, 'el repaso de cada minuto no vio el jueves');
        await hasta(() => /jueves/i.test(cabecera()) && /5/.test(cabecera()), 6000, 'la cabecera de «Hoy» sigue en el miércoles: ' + cabecera());
        // a reading of its own (a change, «Usar aquí») takes the day too: the minute's check doesn't read and paint again (JE13 folded)
        M._test.reloj(Date.parse('2026-11-06T00:03:00+01:00')); await M.movil.releer();
        ok(M.movil._t.alDia() === false, 'tras releer con el viernes, el repaso volvió a leer');
      });
    } finally { M._test.reloj(RELOJ_PRUEBAS); await sinTareas(); }
  });

  prueba('JJ2', 'Una foto que entra suelta de la memoria su miniatura (D-679): la Mesa se queda con la que da IndexedDB, en disco, al soltarla en la bandeja y al subirla a una carpeta, y su <img> la enseña; si guardarla falla sin ser por espacio, dice «no se pudo guardar», no «no se pudo leer»', async () => {
    await tablero([{ id: 'r1', name: 'Foto 1.1', type: 'Foto', date: '2026-11-10T12:30:00.000+01:00' }]);
    const fa = await foto('jj2-a.jpg'), fb = await foto('jj2-b.jpg', 1200, 1500, '#7a4a3c'), fc = await foto('jj2-c.jpg', 1200, 1500, '#3c7a4a');
    // the thumbnails the Mesa makes in memory: none of them is what it keeps once stored
    const hechas = new Set(), tb0 = W.HTMLCanvasElement.prototype.toBlob;
    W.HTMLCanvasElement.prototype.toBlob = function (cb, ...a) { return tb0.call(this, b => { if (b) hechas.add(b); cb(b); }, ...a); };
    let ida, idb;
    try {
      [ida] = await M.addFiles([fa]);
      ok(ida && M.thumbBlobs[ida] && M.thumbBlobs[ida].size > 100, 'no entró a la bandeja');
      ok(hechas.size > 0, 'la prueba no vio hacer la miniatura');
      ok(!hechas.has(M.thumbBlobs[ida]), 'en la bandeja se queda la miniatura hecha en memoria');
      M.crearCarpeta('Carpeta JJ2', null); await M.flush();
      const cp = M.board().carpetas.find(x => x.name === 'Carpeta JJ2'); ok(cp, 'sin carpeta');
      hechas.clear();
      await M.carpetasUI.subir([{ path: [], file: fb }], cp.id, { sinAviso: true });
      idb = await hasta(() => (M.board().carpetas.find(x => x.id === cp.id) || { files: [] }).files[0], 15000, 'la foto en la carpeta');
      ok(M.thumbBlobs[idb] && hechas.size > 0, 'no entró en la carpeta');
      ok(!hechas.has(M.thumbBlobs[idb]), 'en la carpeta se queda la miniatura hecha en memoria');
    } finally { W.HTMLCanvasElement.prototype.toBlob = tb0; }
    // what is drawn shows the one on disk (each <img> changed in place)
    await espera(300);
    const im = q(`.titem[data-file="${ida}"] img`), src = im && im.getAttribute('src');
    ok(!src || !/^blob:/.test(src) || src === M.files[ida].thumbUrl, 'la bandeja enseña otra miniatura: ' + src);
    // a write that fails, not for lack of space
    const p0 = W.IDBObjectStore.prototype.put;
    W.IDBObjectStore.prototype.put = function (v, ...a) { if (this.name === 'files' && v && v.name === 'jj2-c.jpg') throw new W.DOMException('falla de prueba', 'UnknownError'); return p0.call(this, v, ...a); };
    try {
      const r = await M.addFiles([fc]);
      igual(r, [], 'entró sin guardarse');
      await hasta(() => /jj2-c\.jpg: no se pudo guardar\./.test(toasts()), 4000, 'el aviso de «no se pudo guardar»');
      ok(!/jj2-c\.jpg: no se pudo leer/.test(toasts()), 'dice «no se pudo leer»: ' + toasts());
    } finally { W.IDBObjectStore.prototype.put = p0; }
  });
  prueba('JJ3', 'Con el disco lleno, un cambio que no se guarda lo dice en grande y con qué hacer, no deja cerrar sin preguntar, se copia al ocultar la pestaña y se vuelve a intentar solo, sin un paso de ⌘Z de más; guardado, el aviso se va y queda en disco (D-680)', async () => {
    await tablero([{ id: 'r1', name: 'Foto 1.1', type: 'Foto', date: '2026-11-10T12:30:00.000+01:00' }]);
    await M.flush();
    const p0 = W.IDBObjectStore.prototype.put, key = M.board().key;
    W.IDBObjectStore.prototype.put = function (v, ...a) { if (this.name === 'boards') throw new W.DOMException('cupo lleno (simulado)', 'QuotaExceededError'); return p0.call(this, v, ...a); };
    let lleno = true;
    try {
      M._test.setNote('r1', 'Nota con el disco lleno JJ3');
      await hasta(() => M._test.saveMal(), 4000, 'que el guardado falle');
      const t = await hasta(() => qa('.toasts .toast').find(x => /No se pudo guardar: el navegador no tiene espacio\. Quita fotos que ya no uses o termina y sube un mes\. Deja esta pestaña abierta: la Mesa lo vuelve a intentar sola\./.test(x.textContent)), 2000, 'el aviso grande');
      ok(t.dataset.fija === '1', 'el aviso se va solo');
      ok(/No se pudo guardar/.test((q('.save') || {}).textContent || ''), 'el texto pequeño no lo dice');
      const ev = new W.Event('beforeunload', { cancelable: true }); W.dispatchEvent(ev);
      ok(ev.defaultPrevented, 'deja cerrar sin preguntar');
      // hidden: copied to mesa-pending, as a pending save
      W.localStorage.removeItem('mesa-pending');
      W.dispatchEvent(new W.Event('pagehide'));
      const pend = JSON.parse(W.localStorage.getItem('mesa-pending') || 'null');
      ok(pend && pend.key === key && pend.board.slots.find(x => x.id === 'r1').note === 'Nota con el disco lleno JJ3', 'al ocultar no se copió: ' + json(pend && pend.key));
      W.localStorage.removeItem('mesa-pending');
      await espera(300);
      const pasos = M._test.hist().undo;
      // the disk has room again: the Mesa tries again by itself
      W.IDBObjectStore.prototype.put = p0; lleno = false;
      await hasta(() => !M._test.saveMal(), 16000, 'que lo vuelva a intentar');
      await hasta(() => !qa('.toasts .toast').some(x => /No se pudo guardar/.test(x.textContent)), 2000, 'que se vaya el aviso');
      igual(M._test.hist().undo, pasos, 'el reintento apuntó un paso de ⌘Z');
      const ev2 = new W.Event('beforeunload', { cancelable: true }); W.dispatchEvent(ev2);
      ok(!ev2.defaultPrevented, 'guardado, sigue preguntando al cerrar');
      const r = await new Promise((res, rej) => { const o = W.indexedDB.open('mesa-feed'); o.onsuccess = () => { const d = o.result, g = d.transaction('boards').objectStore('boards').get(key); g.onsuccess = () => { d.close(); res(g.result); }; g.onerror = () => { d.close(); rej(g.error); }; }; o.onerror = () => rej(o.error); });
      igual(r.slots.find(x => x.id === 'r1').note, 'Nota con el disco lleno JJ3', 'no quedó en disco');
    } finally { if (lleno) { W.IDBObjectStore.prototype.put = p0; await M.flush().catch(() => null); } W.localStorage.removeItem('mesa-pending'); }
  });
  prueba('JJ4', 'En el iPhone, «Deshacer» de una tarea con foto la devuelve con su foto (D-682, hallazgo 3.8); si la app se cerró antes de subirlo, vuelve sin ella y lo dice, nunca con un objeto vacío; y un «Deshacer» a medias, con la tarea ya devuelta, no se queda en «sin subir» (6.10)', async () => {
    const key = await tableroMovil(); await sinTareas();
    const ahora = new W.Date().toISOString(), hoyD = M._in.hoy();
    const fotoT = { id: 'tfjj4foto00001', w: 600, h: 750, blob: new W.Blob([await foto('jj4-g.jpg', 600, 750)], { type: 'image/jpeg' }), mini: new W.Blob([await foto('jj4-m.jpg', 120, 150)], { type: 'image/jpeg' }) };
    const R = { id: 'tkjj4tarea00001', tipo: 'tarea', txt: 'Tarea con foto JJ4', fecha: hoyD, fotos: [fotoT], creada: ahora, at: ahora };
    await M._in.diario.sinDiario('tareas', 'readwrite', st => st.put(R, R.id));
    const ops2 = () => { try { return JSON.parse(W.localStorage.getItem('mesa-movil-ops2') || '[]'); } catch (e) { return []; } };
    const enCola = (C, id, rec = R) => { W.localStorage.setItem('mesa-movil-ops2', JSON.stringify([{ id, slot: R.id, campo: 'tareaDevolver', valor: { rec: JSON.parse(JSON.stringify(rec)) }, visto: { existe: false }, nombre: R.txt, at: Date.now(), estado: 'quedo' }])); };   // what its queue keeps (JSON: the bytes are {})
    const F = ftMundo();   // the task's photo goes up to a storage of lies (never the network)
    const deNuevo = async C => { await aMarco('../mesa/movil.html', () => W.MESA && W.MESA.movil && W.document.getElementById('movil') && !W.document.getElementById('movil').hidden, 'la cara otra vez'); await C.fin(true); Object.assign(C, await nubeCara(key, { al: F.al })); };
    const subir = async id => { await irMovil('#tareas', '#movil [data-a="sinsubir"]'); sinAviso(); clicCara('#movil [data-a="sinsubir"]'); await hojaCara(`[data-sub="${id}"]`, 'la hoja «Sin subir»'); clicCara(`#movil .hoja [data-sub="${id}"]`); };
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key, { al: F.al });
        try {
          await M.movil.releer(); await irMovil('#tareas', '#movil .mv-dzw[data-dz="tkjj4tarea00001"]');
          sinAviso(); W.document.querySelector('#movil .mv-dzw[data-dz="tkjj4tarea00001"] [data-a="dzelim"]').click();
          await hasta(async () => !(await M._in.idbGet('tareas', R.id)) && /Tarea eliminada/.test(avisoCara()), 15000, 'eliminar')
            .catch(async e => { throw new Error(`${e.message} · ${json({ sigue: !!(await M._in.idbGet('tareas', R.id)), aviso: avisoCara() })}`); });   // si cae, que diga qué faltó
          const des = await hasta(() => W.document.querySelector('#movil .toast.on .mv-tacc'), 4000, 'el «Deshacer»'); des.click();
          const r = await hasta(() => M._in.idbGet('tareas', R.id), 15000, '«Deshacer» no la devolvió');
          ok(r.fotos && r.fotos.length === 1 && r.fotos[0].blob instanceof W.Blob && r.fotos[0].mini instanceof W.Blob && r.fotos[0].blob.size === fotoT.blob.size, 'la foto volvió como: ' + json(r.fotos));
          await hasta(() => !M.movil._ST.guardando, 8000, 'que acabe de guardar');
          // the app closed before its «Deshacer» went up: back without its photo, said
          await M._in.diario.sinDiario('tareas', 'readwrite', st => st.delete(R.id));
          enCola(C, 'opjj4dev00001'); await deNuevo(C);
          await subir('opjj4dev00001');
          await hasta(() => !M.movil._ST.guardando && /La tarea ha vuelto sin su foto: se perdió al cerrarse la app\./.test(avisoCara()), 15000, 'el aviso de la foto perdida');
          ok(W.document.querySelector('#movil .toast.on.error'), 'el aviso de la foto perdida, con el icono de lo que salió bien');
          const r2 = await M._in.idbGet('tareas', R.id);
          ok(r2 && r2.txt === R.txt && Array.isArray(r2.fotos) && r2.fotos.length === 0, 'volvió con una foto vacía: ' + json(r2 && r2.fotos));
          // half done: the task is back already and its «Deshacer» still in «sin subir»; uploaded, it is done
          enCola(C, 'opjj4dev00002'); await deNuevo(C);
          await subir('opjj4dev00002');
          await hasta(() => !M.movil._ST.guardando && !ops2().some(o => o.id === 'opjj4dev00002'), 15000, 'el «Deshacer» a medias sigue en «sin subir»');
          ok(!/no se pudo/i.test(avisoCara()), 'dice que no se pudo: ' + avisoCara());
          igual((await M._in.idbGet('tareas', R.id)).txt, R.txt, 'la tarea cambió');
          // a photo still in the cloud (on the iPhone it comes down when seen): its reference survives the queue and comes back as it is (functional review 1)
          const ref = { __blob: 'tfjj4ref00001', sha256: 'a'.repeat(64), tam: 1000, tipo: 'image/jpeg', ruta: 'pruebas/jj4.jpg' };
          await M._in.diario.sinDiario('tareas', 'readwrite', st => st.delete(R.id));
          enCola(C, 'opjj4dev00003', { ...R, fotos: [{ id: 'tfjj4ref00001', w: 600, h: 750, blob: ref, mini: null }] }); await deNuevo(C);
          await subir('opjj4dev00003');
          await hasta(() => !M.movil._ST.guardando && !ops2().some(o => o.id === 'opjj4dev00003'), 15000, 'el «Deshacer» con la foto en la nube sigue en «sin subir»');
          const r3 = await M._in.idbGet('tareas', R.id);
          ok(r3 && r3.fotos && r3.fotos.length === 1 && r3.fotos[0].blob && r3.fotos[0].blob.__blob === 'tfjj4ref00001', 'la foto de la nube no volvió: ' + json(r3 && r3.fotos));
          ok(!/sin su foto/.test(avisoCara()), 'dice que vuelve sin su foto: ' + avisoCara());
        } finally { await C.fin(); }
      });
    } finally { W.localStorage.removeItem('mesa-movil-ops2'); await sinTareas(); }
  });
  prueba('JJ5', 'Una tarea que no se guarda vuelve a como estaba, en la pantalla y en ⌘Z, y lo dice con qué hacer; deshacer que no se guarda deja su paso donde estaba; MESA.material.cargar y MESA.preguntas.cargar no dicen «ok» sin guardar (D-681, hallazgos 5.5 y 5.6)', async () => {
    await sinTareas();
    await hasta(() => M.personal && M.material && M.preguntas, 15000, 'personal.js y sesiones.js');
    const t = await M.personal.tarea({ txt: 'Tarea JJ5', tipo: 'tarea' }); ok(t && t.id, 'sin tarea');
    const z0 = M.personal._test.H(), p0 = W.IDBObjectStore.prototype.put, d0 = W.IDBObjectStore.prototype.delete;
    const lleno = function (f) { return function (...a) { if (this.name === 'tareas') throw new W.DOMException('cupo lleno (simulado)', 'QuotaExceededError'); return f.apply(this, a); }; };
    W.IDBObjectStore.prototype.put = lleno(p0); W.IDBObjectStore.prototype.delete = lleno(d0);
    try {
      ok(!(await M.personal.hecha(t.id, true)), '«Hecha» dijo que se guardó');
      ok(!(await M.personal.valor(t.id)).hecha, 'la tarea sigue hecha en la pantalla');
      igual(M.personal._test.H(), z0, 'quedó un paso de ⌘Z');
      await hasta(() => /No se pudo guardar el cambio: el navegador no tiene espacio\. Quita fotos que ya no uses o termina y sube un mes\./.test(toasts()), 3000, 'el aviso con qué hacer');
      ok(!(await M.personal.borrar(t.id)), '«Eliminar» dijo que se guardó');
      ok(await M.personal.valor(t.id), 'la tarea se fue de la pantalla');
      igual(M.personal._test.H(), z0, 'eliminar dejó un paso de ⌘Z');
      const rm = await M.material.cargar([{ nombre: 'Cámara JJ5', familia: 'Foto', tipo: 'foto' }]);
      ok(rm && !rm.ok && rm.error === 'no se pudo guardar', 'material: ' + json(rm));
      const rp = await M.preguntas.cargar([{ grupo: 'Grupo JJ5', preguntas: ['¿Pregunta JJ5?'] }]);
      ok(rp && !rp.ok && rp.error === 'no se pudo guardar', 'preguntas: ' + json(rp));
      ok(!(await M.material.ver()).some(x => x.nombre === 'Cámara JJ5'), 'la lista de material cambió sin guardarse');
    } finally { W.IDBObjectStore.prototype.put = p0; W.IDBObjectStore.prototype.delete = d0; }
    // with room again: «Hecha» is saved and its ⌘Z, if it isn't written, stays where it was
    ok(await M.personal.hecha(t.id, true), '«Hecha» con sitio no se guardó');
    const z1 = M.personal._test.H(); igual(z1.u, z0.u + 1, 'sin su paso de ⌘Z');
    W.IDBObjectStore.prototype.put = lleno(p0);
    try {
      ok(!(await M.personal.deshacer()), '⌘Z dijo que se guardó');
      igual(M.personal._test.H(), z1, '⌘Z que no se guardó movió su paso');
      ok((await M.personal.valor(t.id)).hecha, '⌘Z que no se guardó la cambió en la pantalla');
    } finally { W.IDBObjectStore.prototype.put = p0; }
    ok((await M.material.cargar([{ nombre: 'Cámara JJ5', familia: 'Foto', tipo: 'foto' }])).ok, 'material con sitio');
    // two writes at once, the first fails and the second goes in: the screen and ⌘Z keep the second (functional review 4)
    const tx0 = M._in.xfer.tx; let suelta = null; const puerta = new Promise(r => { suelta = r; }); let primera = true;
    M._in.xfer.tx = async function (alm, ...a) { if (alm === 'tareas' && primera) { primera = false; await puerta; throw new W.DOMException('cupo lleno (simulado)', 'QuotaExceededError'); } return tx0.call(this, alm, ...a); };   // the first fails after the second went in
    try {
      const z2 = M.personal._test.H();
      const p1 = M.personal.hecha(t.id, false); await espera(30);
      const b2 = await M.personal.editar(t.id, 'txt', 'Tarea JJ5 cambiada'); suelta(); const b1 = await p1;
      ok(!b1 && b2 && b2.ok, 'las dos escrituras: ' + json([b1, b2]));
      const v = M.personal._test.tk(t.id), d = await M._in.idbGet('tareas', t.id);   // valor() reads the disk again: what the screen has, before
      igual([v.txt, !!v.hecha], [d.txt, !!d.hecha], 'la pantalla no es lo del disco');
      igual(d.txt, 'Tarea JJ5 cambiada', 'la segunda no se guardó');
      igual(M.personal._test.H().u, z2.u + 1, 'en ⌘Z, el paso de la segunda');
    } finally { M._in.xfer.tx = tx0; if (suelta) suelta(); }
    // a new task («/» › «Tarea») whose first save fails keeps its draft: the next keystroke makes it (functional review 3)
    await M.personal.render(); ok(await M.personal.nuevaTarea({}), 'sin la tarjeta nueva'); await espera(200);
    const n0 = (await M.personal.tareas()).length;
    W.IDBObjectStore.prototype.put = lleno(p0); qa('.toasts .toast').forEach(x => x.remove());
    try {
      const tt = ppCard().querySelector('[data-pp="ct"]'); tt.focus(); tt.textContent = 'Borrador JJ5'; tt.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      await hasta(() => /No se pudo guardar el cambio/.test(toasts()), 4000, 'que el primer guardado falle'); await espera(100);
      igual((await M.personal.tareas()).length, n0, 'se hizo sin sitio');
    } finally { W.IDBObjectStore.prototype.put = p0; }
    const tt = ppCard() && ppCard().querySelector('[data-pp="ct"]'); ok(tt, 'la tarjeta se cerró');
    tt.textContent = 'Borrador JJ5 bis'; tt.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
    await hasta(async () => (await M.personal.tareas()).some(x => x.txt === 'Borrador JJ5 bis'), 4000, 'con sitio, el borrador no se hizo');
    ppTecla('Escape'); ppTecla('Escape'); await espera(250);
    await sinTareas();
  });
  prueba('JJ6', 'En el iPhone, si el servidor no contesta con la red bien, dice «El servidor no contesta», no «Sin conexión» (6.9, D-683); y si tras un cambio la lista de avisos no sube, lo intenta otra vez y, si sigue sin subir, lo dice; con el siguiente cambio sube (6.11, D-684)', async () => {
    const key = await tableroMovil(); await sinTareas(); await M._test.avBorrarTodo();
    const ahora = new W.Date().toISOString(), hoyD = M._in.hoy();
    const R = [{ id: 'tkjj6tarea00001', tipo: 'tarea', txt: 'Tarea JJ6 uno', fecha: hoyD, creada: ahora, at: ahora }, { id: 'tkjj6tarea00002', tipo: 'tarea', txt: 'Tarea JJ6 dos', fecha: hoyD, creada: ahora, at: ahora }, { id: 'tkjj6tarea00003', tipo: 'tarea', txt: 'Tarea JJ6 tres', fecha: hoyD, creada: ahora, at: ahora }];
    await M._in.diario.sinDiario('tareas', 'readwrite', st => R.forEach(r => st.put(r, r.id)));
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        const casilla = id => W.document.querySelector(`#movil [data-a="hecha"][data-id="${id}"]`);
        try {
          await M.movil.releer(); await irMovil('#tareas', '#movil [data-a="hecha"][data-id="tkjj6tarea00001"]');
          ok(W.navigator.onLine !== false, 'la prueba necesita la red «bien»');
          igual(M._in.caida('guardado', '', true), 'Guardado en este iPhone; el servidor no contesta: sube en cuanto conteste.', 'guardado y sin subir, con la red bien');
          igual(M._in.caida('guardado', '', false), 'Guardado en este iPhone; sube en cuanto vuelva la red.', 'guardado y sin subir, sin red');
          // the server doesn't answer, the wifi is fine
          C.corte.red = false; sinAviso(); casilla('tkjj6tarea00001').click();
          await hasta(() => /sin subir/.test(avisoCara()), 15000, 'el aviso');
          igual(avisoCara(), 'El servidor no contesta: tu cambio espera en «sin subir».', 'el aviso');
          jbNube('sin_conexion'); const arriba = () => mvTxt(W.document.querySelector('#movil header .nube .num') || W.document.createElement('i'));   // the cloud's phase when it notices (it looks every 10 s)
          await hasta(() => arriba() === 'Sin servidor', 4000, 'el aviso de arriba');
          W.dispatchEvent(new W.Event('online'));   // repainted, as when the cloud notices: what's off says the same (D-683)
          await hasta(() => (W.document.querySelector('#movil [data-nueva]') || {}).placeholder === 'Ahora no se puede crear', 4000, 'el campo de crear dice: ' + (W.document.querySelector('#movil [data-nueva]') || {}).placeholder);
          igual(M._in.caida('hoja', '10:00', true), 'El servidor no contesta. Lo que ves es de las 10:00: en cuanto conteste, baja lo nuevo.', 'la hoja «La nube»');   // its sheet opens with nothing in the queue
          await C.fin(); await sinTareas(); await M._in.diario.sinDiario('tareas', 'readwrite', st => R.forEach(r => st.put(r, r.id)));
          Object.assign(C, await nubeCara(key));
          // the avisos don't go up: once more, then said; with the next change, up
          let n = 0, bien = false; M._test.avReintento(50);
          M._test.avPoner(async () => { n++; return bien ? { ok: true } : { ok: false, error: { codigo: 'prueba' } }; });
          await M.movil.releer(); await irMovil('#tareas', '#movil [data-a="hecha"][data-id="tkjj6tarea00002"]');
          sinAviso(); casilla('tkjj6tarea00002').click();
          await hasta(() => !M.movil._ST.guardando && /avisos/.test(avisoCara()), 15000, 'el aviso de los avisos');
          igual(avisoCara(), 'Guardado. Los avisos se pondrán al día con tu próximo cambio.', 'el aviso');
          ok(W.document.querySelector('#movil .toast.on.error'), 'el aviso, con el icono de lo que salió bien');
          ok((await M._in.idbGet('tareas', 'tkjj6tarea00002')).hecha, 'la tarea no se guardó');
          igual(n, 2, 'los intentos de subir la lista');
          // failing again within 10 s: one try only (a long «Subir» doesn't keep the Mesa), and said
          await hasta(() => casilla('tkjj6tarea00001') && !casilla('tkjj6tarea00001').disabled, 6000, 'la casilla');
          sinAviso(); casilla('tkjj6tarea00001').click();
          await hasta(() => !M.movil._ST.guardando && /avisos/.test(avisoCara()), 15000, 'el aviso de los avisos, otra vez');
          igual(n, 3, 'dentro de 10 s, los intentos');
          bien = true; await hasta(() => casilla('tkjj6tarea00003') && !casilla('tkjj6tarea00003').disabled, 6000, 'la casilla');
          sinAviso(); casilla('tkjj6tarea00003').click();
          await hasta(() => !M.movil._ST.guardando && (M._test.avUlt() || {}).ok, 15000, 'con el siguiente cambio no subió');
          igual(n, 4, 'los intentos');
          ok(!/avisos/.test(avisoCara()), 'sigue diciendo lo de los avisos: ' + avisoCara());
        } finally { M._test.avPoner(null); M._test.avReintento(null); await C.fin(); }
      });
    } finally { await sinTareas(); await M._test.avBorrarTodo(); }
  });
  prueba('JJ7', 'Un cambio del Mac que no se guarda sigue avisando aunque abras otro mes: espera a su mes sin escribir el que no está abierto, y abierto otra vez, lo abierto es lo que se guarda; varios meses sin guardar, cada uno el suyo; uno borrado no vuelve (D-680; revisiones funcionales)', async () => {
    const otro = MES === '2026-12' ? '2027-01' : '2026-12', tercero = MES === '2027-02' ? '2027-03' : '2027-02';
    await tablero([{ id: 'r1', name: 'Foto 1.1', type: 'Foto', date: `${MES}-10T12:30:00.000+01:00` }]);
    const key1 = M.board().key;
    await M.init({ client: CLIENTE, clientName: NOMBRE, month: otro, slots: [{ id: 'r2', name: 'Foto 2.1', type: 'Foto', date: `${otro}-10T12:30:00.000+01:00` }], past: [], force: true });
    const key2 = M.board().key; ok(key2 !== key1, 'sin el otro mes');
    await M.open(key1); await M.flush();
    const p0 = W.IDBObjectStore.prototype.put, lleno = function (v, ...a) { if (this.name === 'boards') throw new W.DOMException('cupo lleno (simulado)', 'QuotaExceededError'); return p0.call(this, v, ...a); };
    const disco = k => new Promise((res, rej) => { const o = W.indexedDB.open('mesa-feed'); o.onsuccess = () => { const d = o.result, g = d.transaction('boards').objectStore('boards').get(k); g.onsuccess = () => { d.close(); res(g.result); }; g.onerror = () => { d.close(); rej(g.error); }; }; o.onerror = () => rej(o.error); });
    const pide = () => { const ev = new W.Event('beforeunload', { cancelable: true }); W.dispatchEvent(ev); return ev.defaultPrevented; };
    const notaDe = (B, id) => (B.slots.find(x => x.id === id) || {}).note || '';
    W.IDBObjectStore.prototype.put = lleno;
    try {
      M._test.setNote('r1', 'Nota JJ7 sin sitio');
      await hasta(() => M._test.saveMal(), 4000, 'que el guardado falle');
      await M.open(key2).catch(() => null);
      igual(M.board().key, key2, 'no abrió el otro mes');
      await M._test.saveReintentar();
      ok((M._test.saveMal() || {}).todas && M._test.saveMal().todas.includes(key1), 'al abrir otro mes se dio por bueno: ' + json(M._test.saveMal()));
      ok(qa('.toasts .toast').some(x => /No se pudo guardar/.test(x.textContent)), 'se fue el aviso grande');
      ok(pide(), 'deja cerrar sin preguntar');
      // with room again and another month open: the one not open is never written (it could have been deleted or imported since)
      W.IDBObjectStore.prototype.put = p0;
      const d0 = await disco(key1);
      await M._test.saveReintentar();
      ok(M._test.saveMal() && M._test.saveMal().todas.includes(key1), 'lo dio por bueno sin su mes abierto');
      igual(notaDe(await disco(key1), 'r1'), notaDe(d0, 'r1'), 'escribió un mes que no está abierto');
      ok(pide(), 'sin su mes, deja cerrar sin preguntar');
      // its month open again: what is open is what is saved, and the screen and the disk say the same
      await M.open(key1); await M._test.saveReintentar();
      ok(!M._test.saveMal(), 'con su mes abierto, sigue sin guardar');
      igual(notaDe(await disco(key1), 'r1'), notaDe(M.board(), 'r1'), 'la pantalla y el disco no dicen lo mismo');
      ok(!qa('.toasts .toast').some(x => /No se pudo guardar/.test(x.textContent)) && !pide(), 'guardado, sigue el aviso o la pregunta');
      // two months that couldn't be saved: each its own, and the notice stays until both are
      W.IDBObjectStore.prototype.put = lleno;
      M._test.setNote('r1', 'Nota JJ7 otra vez'); await hasta(() => M._test.saveMal(), 4000, 'que el segundo guardado falle');
      await M.init({ client: CLIENTE, clientName: NOMBRE, month: tercero, slots: [{ id: 'r3', name: 'Foto 3.1', type: 'Foto', date: `${tercero}-10T12:30:00.000+01:00` }], past: [], force: true }).catch(() => null);
      const key3 = M.board().key;
      await hasta(() => (M._test.saveMal() || { todas: [] }).todas.length === 2, 4000, 'los dos meses sin guardar: ' + json(M._test.saveMal()));
      W.IDBObjectStore.prototype.put = p0;
      await M._test.saveReintentar();
      igual((M._test.saveMal() || { todas: [] }).todas, [key1], 'el abierto no se guardó o el otro se olvidó');
      ok(qa('.toasts .toast').some(x => /No se pudo guardar/.test(x.textContent)) && pide(), 'con uno aún sin guardar, se fue el aviso o la pregunta');
      ok(await disco(key3), 'el mes nuevo no quedó en disco');
      // another client opened meanwhile: its month comes back from disk, without the change; said, and the disk stays as it was
      W.IDBObjectStore.prototype.put = lleno;
      await M.open(key1); M._test.setNote('r1', 'Nota JJ7 perdida'); await hasta(() => M._test.saveMal(), 4000, 'que el tercer guardado falle');
      W.IDBObjectStore.prototype.put = function (v, ...a) { if (this.name === 'boards' && v && v.key === key1) throw new W.DOMException('cupo lleno (simulado)', 'QuotaExceededError'); return p0.call(this, v, ...a); };   // its save on leaving fails too (M.init goes on)
      await M.init({ client: CLIENTE2, clientName: NOMBRE2, month: MES, slots: [{ id: 'r9', name: 'Foto 9.1', type: 'Foto', date: `${MES}-11T12:30:00.000+01:00` }], past: [], force: true });
      W.IDBObjectStore.prototype.put = p0;
      igual(M.board().client, CLIENTE2, 'no se abrió el otro cliente');
      const d1 = await disco(key1); ok(notaDe(d1, 'r1') !== 'Nota JJ7 perdida', 'el cambio llegó al disco: la prueba no mira lo que debe');
      await M.open(key1); await M._test.saveReintentar();
      ok(!M._test.saveMal(), 'sigue esperando un cambio que ya no está');
      igual(notaDe(M.board(), 'r1'), notaDe(d1, 'r1'), 'no se abrió lo del disco');
      igual(notaDe(await disco(key1), 'r1'), notaDe(d1, 'r1'), 'escribió encima del disco');
      ok(qa('.toasts .toast').some(x => /se ha perdido: vuelve a hacerlo/.test(x.textContent)), 'no dice que el cambio se perdió');
      qa('.toasts .toast').forEach(x => x.remove());
      // the turn goes to another window: what waited is lost with the memory, and said (third review)
      W.IDBObjectStore.prototype.put = lleno;
      M._test.setNote('r1', 'Nota JJ7 sin turno'); await hasta(() => M._test.saveMal(), 4000, 'que el guardado sin turno falle');
      await M._test.vv.perder();
      W.IDBObjectStore.prototype.put = p0;
      ok(!M._test.saveMal(), 'sin el turno, sigue esperando');
      ok(qa('.toasts .toast').some(x => /se ha perdido: vuelve a hacerlo/.test(x.textContent)), 'sin el turno, no dice que se perdió');
      ok(!qa('.toasts .toast').some(x => /No se pudo guardar/.test(x.textContent)), 'sin el turno, sigue diciendo que lo vuelve a intentar');
      qa('.toasts .toast').forEach(x => x.remove());
      await vvUsar(); await hasta(() => M.board() && M.board().key === key1, 4000, 'el mes tras «Usar aquí»');
      // a month deleted: its change never comes back
      W.IDBObjectStore.prototype.put = lleno;
      M._test.setNote('r1', 'Nota JJ7 borrada'); await hasta(() => M._test.saveMal(), 4000, 'que el cuarto guardado falle');
      W.IDBObjectStore.prototype.put = p0;
      await M.open(key2); await M.purge(key1);
      ok(!M._test.saveMal(), 'el mes borrado sigue esperando');
      ok(!(await disco(key1)), 'el mes borrado volvió');
    } finally {
      W.IDBObjectStore.prototype.put = p0; await M.flush().catch(() => null);
      if ((await M.clients()).some(x => x.id === CLIENTE2)) { for (const b of (await M._in.idbAll('boards')).filter(b => b.client === CLIENTE2)) await M.purge(b.key); await M.removeClient(CLIENTE2).catch(() => null); }
    }
  });
  // ---- /mesa-100 · lote 2 ----

  // ---- mesa-100 · lote 3 ----
  // La web del cliente (D-690 a D-704). `jkPortal`: el portal de `jhPortal` (lote 3 de «Mesa 9.0») con su reloj puesto (el de la Mesa
  // en la prueba: los dos dicen «hoy» el mismo día), sin su sessionStorage de antes (el marco lo comparte con esta página) y lo que
  // haga falta antes de cargar (`antes`); `listo`, lo que espera ver (la vista o la entrada).
  const jkTxt = e => e ? e.textContent.replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim() : null;
  const jkSs = () => Object.keys(sessionStorage).filter(k => k.startsWith('portal-')).forEach(k => sessionStorage.removeItem(k));
  async function jkPortal({ w = 1200, h = 900, srv, ahora = null, antes = null, listo = '.pv .cols', limpiar = true }, fn) {
    const html = await (await fetch('../portal/index.html', { cache: 'no-store' })).text();
    const cuerpo = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
    const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;border:0;z-index:9999;background:#fff`;
    const x = Date.now(), previas = Object.keys(localStorage).filter(k => k.startsWith('portal-'));
    if (limpiar) jkSs();
    f.srcdoc = `<!doctype html><html lang="es"><meta charset="utf-8"><link rel="stylesheet" href="../portal/portal.css?fx=${x}"><link rel="stylesheet" href="../portal/feed-mov.css?fx=${x}"><body>${cuerpo}</body></html>`;
    await new Promise(r => { f.onload = r; document.body.append(f); });
    const V = f.contentWindow, d = V.document;
    if (ahora != null) {   // su reloj: `new Date()` y `Date.now()` cuentan desde `ahora`
      const R = V.Date, base = R.now(), D = function (...a) { return a.length ? new R(...a) : new R(ahora + R.now() - base); };
      D.now = () => ahora + R.now() - base; D.UTC = R.UTC; D.parse = R.parse; D.prototype = R.prototype; V.Date = D;
    }
    V.PORTAL_CONFIG = { url: 'https://portal.invalid', publica: 'publica-de-prueba' };
    V.Supa = { crear: () => srv.api };
    try {
      if (antes) await antes(V, d);
      for (const src of ['../portal/feed-mov.js', '../portal/portal.js']) await new Promise((res, rej) => { const sc = d.createElement('script'); sc.src = `${src}?fx=${x}`; sc.async = false; sc.onload = res; sc.onerror = () => rej(new Error('no carga ' + src)); d.body.append(sc); });
      await hasta(() => d.querySelector(listo), 8000, 'el portal pintado (' + listo + ')'); await espera(200);
      return await fn(V, d);
    } finally { f.remove(); Object.keys(localStorage).filter(k => k.startsWith('portal-') && !previas.includes(k)).forEach(k => localStorage.removeItem(k)); if (limpiar) jkSs(); }
  }
  // lo que envió la Mesa (`conWeb`), servido al portal por el doble de `jhServidor`, con Ana que decide
  const jkSrv = (db, o) => jhServidor({ ...JSON.parse(JSON.stringify(db)), miembros: [{ cliente_id: CLIENTE, nombre: 'Ana', observa: false, user_id: 'u-bruno' }] }, o);

  prueba('JK1', '«Tus pagos» dice en su web lo mismo que en la «Vista cliente» (D-690): sin «Vence», «Emitida el …»; un cobro sin concepto, «Cobro» (no «Factura»); una fecha de otro año, con su año; sin número de factura, en mayúscula; «Próxima factura, en unos días» solo hasta 10 días después de su día, en los dos', async () => {
    await tablero([pub(1)]);
    relojEn('2026-11-20T10:00:00+01:00');
    await hasta(() => M.cobrosUI, 8000, 'cobros.js');
    await coCliente({ importe: 450, dia: 15, plazo: 10 });
    const t0 = '2026-11-01T09:00:00.000Z';   // la sesión del cobro (no va a su web: sin ojo)
    await M._in.idbPut('tareas', 'jk1-sesion', { id: 'jk1-sesion', tipo: 'sesion', txt: 'Sesión JK', creada: t0, at: t0, clientes: [CLIENTE], fecha: '2026-11-10', sesion: { clase: 'foto', visible: false, plantilla: 1, apartados: [] } });
    try {
    const r = await M.cobros.cargar([
      { id: 'jk1-oct', cliente: CLIENTE, periodo: '2026-10', importe: 450, emitida: '2026-10-15' },   // sin «Vence»
      { id: 'jk1-lib', cliente: CLIENTE, periodo: '', concepto: '', importe: 120, emitida: '2026-11-18', vence: '2026-11-28' },   // suelto, sin concepto
      { id: 'jk1-ses', cliente: CLIENTE, periodo: 'jk1-sesion', importe: 200, emitida: '2026-11-10', vence: '2026-11-30' },   // de una sesión: su nombre
      { id: 'jk1-ven', cliente: CLIENTE, periodo: '2025-11', importe: 450, factura: 'U-40', emitida: '2025-11-03', vence: '2025-11-18' },   // vencida, de otro año
      { id: 'jk1-pag', cliente: CLIENTE, periodo: '2025-12', importe: 450, factura: 'U-41', emitida: '2025-12-03', vence: '2025-12-18', cobrada: '2025-12-20' }]);   // pagada, de otro año
    ok(r.ok, 'cargar: ' + json(r));
    const mesa = () => { const v = W.document.createElement('div'); v.innerHTML = M.cobrosUI.pagos({ cliente: CLIENTE });
      return { pend: jkTxt(v.querySelector('.co-vp')), lin: [...v.querySelectorAll('.co-vl li')].map(li => [jkTxt(li.querySelector('.m')), jkTxt(li.querySelector('.n')).replace(' · ', ' '), jkTxt(li.querySelector('.co-ce'))]), prox: jkTxt(v.querySelector('.co-vprox')) }; };
    const web = d => { const p = d.querySelector('[data-p="pagos"]');
      return { pend: jkTxt(p.querySelector('.pend-pago')), lin: [...p.querySelectorAll('.fac')].map(b => [jkTxt(b.querySelector('b')), [...b.querySelectorAll('.m, .m2')].map(jkTxt).join(' '), jkTxt(b.querySelector('.est'))]), prox: jkTxt(p.querySelector('.emite')) }; };
    const LIN = [['Noviembre 2025 · 450 €', 'Factura U-40 venció el 18 nov 2025', 'Pendiente'], ['Octubre · 450 €', 'Emitida el 15 oct', 'Pendiente'], ['Sesión JK · 200 €', 'Vence el 30 nov', 'Pendiente'],
      ['Cobro · 120 €', 'Vence el 28 nov', 'Pendiente'], ['Diciembre 2025 · 450 €', 'Factura U-41 pagada el 20 dic 2025', 'Pagada']];
    let db = null;
    await conWeb(async sv => { wbSesion(); const e = await M.web.enviar(); ok(e.ok, 'no se envió: ' + json(e)); db = sv.db; });
    // el 20 nov: la próxima (la de noviembre, del 15) aún «en unos días»
    const m1 = mesa(); igual(m1.lin, LIN, 'la «Vista cliente», el 20 nov'); igual(m1.prox, 'Próxima factura, en unos días', 'la próxima en la «Vista cliente», el 20 nov');
    await jkPortal({ srv: jkSrv(db), ahora: Date.parse('2026-11-20T10:00:00+01:00') }, async (V, d) => igual(web(d), m1, 'su web no dice lo mismo que la «Vista cliente» el 20 nov'));
    // el 28 nov, 13 días después de su día: ninguno de los dos dice nada de la próxima
    relojEn('2026-11-28T10:00:00+01:00');
    const m2 = mesa(); igual(m2.prox, null, 'la «Vista cliente» dice la próxima 13 días después de su día'); igual(m2.lin, LIN, 'la «Vista cliente», el 28 nov');
    await jkPortal({ srv: jkSrv(db), ahora: Date.parse('2026-11-28T10:00:00+01:00') }, async (V, d) => igual(web(d), m2, 'su web no dice lo mismo que la «Vista cliente» el 28 nov'));
    } finally { await sinTareas(); }
  });

  prueba('JK2', 'El PDF de una factura que aún no ha bajado a este navegador para «Enviar» (D-691): «falta el PDF de la factura … en este navegador: espera a que baje»; no se envía nada, su web sigue con su PDF y el archivo sigue en el almacén; cuando baja, se envía', async () => {
    await tablero([pub(1)]);
    let r = await M.cobros.cargar([{ id: 'jk2-c1', cliente: CLIENTE, periodo: '2026-09', importe: 450, factura: 'W-1', emitida: '2026-09-05', vence: '2026-09-20' },
      { id: 'jk2-c2', cliente: CLIENTE, periodo: '2026-08', importe: 450, emitida: '2026-08-05', vence: '2026-08-20' }]);
    ok(r.ok, 'no se cargaron los cobros: ' + json(r));
    const pa = pdfDe('jk2-a', 2000), pb = pdfDe('jk2-b', 2100);
    ok((await M.cobros.adjuntar('jk2-c1', pa, 'W-1.pdf')).ok && (await M.cobros.adjuntar('jk2-c2', pb, 'ago.pdf')).ok, 'no se adjuntaron los PDF');
    const ref = id => M._in.cob.get(id).pdf, guardado = {};
    for (const id of ['jk2-c1', 'jk2-c2']) guardado[id] = await M._in.idbGet('cfacturas', ref(id));
    const sinBajar = async id => M._in.idbPut('cfacturas', ref(id), { ...guardado[id], blob: { __blob: 'pendiente-' + id } });   // como lo deja la nube antes de bajar sus bytes
    await conWeb(async sv => {
      wbSesion();
      r = await M.web.enviar(); ok(r.ok, 'no se envió: ' + json(r));
      const ha = await shaDe(pa), hb = await shaDe(pb), pdfs = () => sv.db.pagos.map(x => [x.id, x.pdf]).sort((a, b) => a[0].localeCompare(b[0]));
      igual(pdfs(), [['jk2-c1', `${CLIENTE}/${ha}.pdf`], ['jk2-c2', `${CLIENTE}/${hb}.pdf`]], 'los PDF enviados');
      for (const [id, txt] of [['jk2-c1', 'falta el PDF de la factura W-1 en este navegador'], ['jk2-c2', 'falta el PDF de la factura de agosto en este navegador']]) {
        await sinBajar(id); M.setEstado('r1', 'aprobar');   // y algo más que enviar
        const n0 = sv.pedidos.length; r = await M.web.enviar();
        ok(r.error && r.error.startsWith(txt) && /espera a que baje/.test(r.error), `sin el PDF de ${id} no se paró el envío: ` + json(r));
        igual(sv.pedidos.slice(n0).filter(q => q.met !== 'GET' && !/es_dueno|object\/list/.test(q.ruta)).map(q => q.met + ' ' + q.ruta), [], 'se envió algo sin el PDF');
        igual(pdfs(), [['jk2-c1', `${CLIENTE}/${ha}.pdf`], ['jk2-c2', `${CLIENTE}/${hb}.pdf`]], 'su web perdió un PDF');
        ok(sv.archivos.has(`facturas/${CLIENTE}/${ha}.pdf`) && sv.archivos.has(`facturas/${CLIENTE}/${hb}.pdf`), 'se quitó un PDF del almacén');
        await M._in.idbPut('cfacturas', ref(id), guardado[id]);   // ya bajó
      }
      // sin su registro en este navegador (una importación sin él) no va a bajar: que lo vuelva a subir
      await M._in.idbDel('cfacturas', ref('jk2-c1')); M.setEstado('r1', 'por_aprobar');
      const n1 = sv.pedidos.length; r = await M.web.enviar();
      ok(r.error && r.error.startsWith('falta el PDF de la factura W-1 en este navegador: vuelve a subirlo en «Cobros»') && !/espera a que baje/.test(r.error), 'sin su registro, lo que dice: ' + json(r));
      igual(sv.pedidos.slice(n1).filter(q => q.met !== 'GET' && !/es_dueno|object\/list/.test(q.ruta)).length, 0, 'sin su registro, se envió algo');
      await M._in.idbPut('cfacturas', ref('jk2-c1'), guardado['jk2-c1']);
      // si leer falla (IndexedDB), no dice «vuelve a subirlo»: puede estar
      const g0 = M._in.idbGet; M._in.idbGet = (a, k) => a === 'cfacturas' ? Promise.reject(new Error('lectura rota')) : g0(a, k);
      try { r = await M.web.enviar(); } finally { M._in.idbGet = g0; }
      ok(r.error && r.error.startsWith('no se pudo leer el PDF de la factura W-1 en este navegador: vuelve a enviar'), 'con la lectura rota, lo que dice: ' + json(r));
      r = await M.web.enviar(); ok(r.ok, 'con los PDF aquí no se envió: ' + json(r));
      igual(sv.db.publicaciones.length > 0 && pdfs().every(([, p]) => !!p), true, 'tras bajar, sus PDF');
    });
  });

  // un cliente mensual con una publicación por aprobar en diciembre y otra en enero, lo que lee el portal de `jhServidor`
  const JK_HOY = Date.parse('2026-12-16T10:00:00+01:00');
  const jkFx = () => {
    const pub = (pid, mes, dia) => ({ cliente_id: 'jk', pid, mes, orden: 1, tipo: 'foto', nombre: 'Foto ' + pid, fecha: `${dia}T17:15:00.000Z`, sin_hora: false, caption: 'Un caption de la prueba.',
      imagenes: [{ ruta: `jk/${pid}.jpg`, mini: `jk/${pid}-m.jpg`, an: 1080, al: 1350 }], estado: 'por_aprobar', version: 'v1', visible: true, enviada: '2026-12-01T10:00:00.000Z' });
    return { miembros: [{ cliente_id: 'jk', nombre: 'Ana', observa: false, user_id: 'u-bruno' }], clientes: [{ id: 'jk', nombre: 'Estudio JK', handle: 'estudio.jk', foto: null, cuota_cent: null, proxima_emision: null }],
      publicaciones: [pub('p1', '2026-12', '2026-12-30'), pub('p2', '2027-01', '2027-01-05')], aprobaciones: [], comentarios: [], sesiones: [], comentarios_sesion: [], meses: [], pagos: [], entregas: [], tareas_notas: [] };
  };

  prueba('JK3', 'Una sesión de varios días sale cada día en el calendario de su web (D-692, como su «Vista cliente», D-634): en la rejilla y en la lista por semanas, también en el mes siguiente; la hora, solo el primer día; la primera de cada día', async () => {
    const T = jkFx();
    T.sesiones = [{ cliente_id: 'jk', id: 'jks1', mes: '2026-12', nombre: 'Rodaje JK', inicio: '2026-12-30T08:00:00.000Z', fin: '2027-01-02T17:00:00.000Z', sin_hora: false, clase: 'sesion', tipo: 'foto', contenido: [], fotos: [] },
      { cliente_id: 'jk', id: 'jks2', mes: '2026-12', nombre: 'Reunión JK', inicio: '2026-12-30T07:00:00.000Z', fin: null, sin_hora: false, clase: 'reunion', tipo: 'reunion', contenido: [], fotos: [] }];
    await jkPortal({ srv: jhServidor(T), ahora: JK_HOY }, async (V, d) => {
      const rejilla = () => Object.fromEntries([...d.querySelectorAll('.cent .cal .dia:not(.fuera)')].map(c => [jkTxt(c.querySelector('.n')), [...c.querySelectorAll('.chip.ses')].map(x => [jkTxt(x.querySelector('.cn')), jkTxt(x.querySelector('.ct'))].filter(Boolean).join(' '))]).filter(([, l]) => l.length));
      const lista = () => [...d.querySelectorAll('.cent .agenda li:not(.sem) .ag')].map(a => [jkTxt(a.querySelector('.d b')), jkTxt(a.querySelector('.c')), jkTxt(a.querySelector('.h'))]);
      const ir = async (et, cab) => { const b = [...d.querySelectorAll('.fm-tira:not(.fm-tira2) .fm-mes')].find(x => jkTxt(x) === et); ok(b, 'no está el mes ' + et); b.click(); await hasta(() => jkTxt(d.querySelector('.cent .cal-h')) === cab, 3000, cab); await espera(150); };
      await ir('Dic', 'Diciembre 2026');
      igual(rejilla(), { 30: ['Rodaje JK 09:00', 'Reunión JK 08:00'], 31: ['Rodaje JK'] }, 'diciembre, en la rejilla');
      igual(lista(), [['30', 'Rodaje JK', '09:00'], ['30', 'Reunión JK', '08:00'], ['30', 'Foto p1', '18:15'], ['31', 'Rodaje JK', '']], 'diciembre, en la lista');
      await ir('Ene 27', 'Enero 2027');
      igual(rejilla(), { '1 ene': ['Rodaje JK'], 2: ['Rodaje JK'] }, 'enero, en la rejilla');
      igual(lista(), [['1', 'Rodaje JK', ''], ['2', 'Rodaje JK', ''], ['5', 'Foto p2', '18:15']], 'enero, en la lista');
    });
  });

  prueba('JK4', '«Cómo fue» de su web dice «Frente a …» solo si alguna cifra tiene la del mes de antes (D-693, como su «Vista cliente»)', async () => {
    const T = jkFx(), cif = a => ({ alcance: { valor: 12400, anterior: a }, interacciones: { valor: 830, anterior: null }, guardados: { valor: 96, anterior: null }, publicaciones: { valor: 9, anterior: null } });
    for (const [a, esperado] of [[null, null], [9800, 'Frente a octubre']]) {
      T.meses = [{ cliente_id: 'jk', mes: '2026-11', porque: null, resumen: { cifras: cif(a), posts: [], tipos: [], frase: 'Una frase de la prueba.' } }];
      await jkPortal({ srv: jhServidor(T), ahora: JK_HOY }, async (V, d) => {
        const p = await hasta(() => d.querySelector('[data-p="comofue"]'), 3000, '«Cómo fue»');
        igual([...p.querySelectorAll('p')].map(jkTxt).find(t => /^Frente a/.test(t)) || null, esperado, a == null ? 'sin cifras de octubre dice «Frente a»' : 'con cifras de octubre');
      });
    }
  });

  prueba('JK5', 'La entrada de su web recuerda el paso del código 10 minutos (D-694): tras pedirlo, si la pestaña se recarga, «Mira tu correo» con su correo y su «Reenviar en …»; pasados 10 minutos, tras «Usar otro correo» o ya dentro, el paso del correo', async () => {
    const srv = jhServidor(jkFx()); srv.yo = null; srv.siguiente = 'u-bruno';
    const pedir = async t => jkPortal({ srv, ahora: t, listo: '#e-correo', limpiar: false }, async (V, d) => {
      d.querySelector('#e-correo').value = 'ana@prueba.test'; d.querySelector('form.ent-c').requestSubmit(); await hasta(() => d.querySelector('#e-cod'), 3000, 'el paso del código'); });
    const recarga = (t, fn) => jkPortal({ srv, ahora: t, listo: '#e-correo, #e-cod', limpiar: false }, fn);
    const paso = d => d.querySelector('#e-cod') ? 'código' : d.querySelector('#e-correo') ? 'correo' : '?';
    jkSs();
    try {
      await pedir(JK_HOY);
      await recarga(JK_HOY + 30000, async (V, d) => {
        igual(paso(d), 'código', 'tras recargar a los 30 s');
        ok(/Si ana@prueba\.test está dado de alta/.test(jkTxt(d.querySelector('form.ent-c'))), 'sin su correo');
        ok(/^Reenviar en 0:(2\d|3[0-2])$/.test(jkTxt([...d.querySelectorAll('.otros button')][0])), 'sin su cuenta atrás: ' + jkTxt(d.querySelector('.otros')));
        jhBoton(d, null, 'Usar otro correo').click(); await hasta(() => d.querySelector('#e-correo'), 2000, 'el paso del correo');
      });
      await recarga(JK_HOY + 40000, async (V, d) => igual(paso(d), 'correo', 'tras «Usar otro correo» y recargar'));
      await pedir(JK_HOY);
      await recarga(JK_HOY + 10 * 60000 - 3000, async (V, d) => igual(paso(d), 'código', 'a los 9:57'));
      await recarga(JK_HOY + 10 * 60000 + 1000, async (V, d) => igual(paso(d), 'correo', 'pasados 10 minutos'));
      await pedir(JK_HOY);
      await recarga(JK_HOY + 60000, async (V, d) => {
        d.querySelector('#e-cod').value = '123456'; d.querySelector('form.ent-c').requestSubmit();
        await hasta(() => d.querySelector('.pv .cols'), 4000, 'dentro'); igual(sessionStorage.getItem('portal-codigo'), null, 'ya dentro, el paso del código sigue guardado');
      });
      srv.yo = null; await recarga(JK_HOY + 90000, async (V, d) => igual(paso(d), 'correo', 'tras entrar y salir'));
    } finally { jkSs(); }
  });

  prueba('JK6', 'Con mala red, un comentario o una petición de cambios no llegan dos veces (D-695): cada escritura lleva su id; si se guarda y la respuesta no llega («Sin conexión»), el reintento va con el mismo id, el servidor dice que ya está y la web enseña la guardada, una vez; otro texto, otra escritura', async () => {
    const T = jkFx(), srv = jhServidor(T), ins0 = srv.api.insertar, leer0 = srv.api.leer, intentos = []; let pierde = 0;
    const fallo = (m, status, codigo) => Object.assign(new Error(m), { name: 'SupaError', status, codigo });
    srv.api.insertar = async (ruta, filas) => {   // como el servidor: la clave no se repite; y si se pierde la respuesta, la guarda igual
      const t = ruta.split('?')[0]; intentos.push([t, filas[0].id, filas[0].texto || filas[0].motivo]);
      if (filas.some(f => f.id && (T[t] || []).some(x => x.id === f.id))) throw fallo(`duplicate key value violates unique constraint "${t}_pkey"`, 409, '23505');
      const r = await ins0(ruta, filas); if (pierde > 0) { pierde--; throw fallo('sin conexión', 0, 'red'); } return r;
    };
    srv.api.leer = async ruta => { const l = await leer0(ruta), m = /[?&]id=eq\.([^&]+)/.exec(ruta); return m ? l.filter(x => x.id === decodeURIComponent(m[1])) : l; };
    await jkPortal({ srv, ahora: JK_HOY }, async (V, d) => {
      const hoja = await jhAbrir(d, 'p1'), ta = () => hoja.querySelector('.escr textarea'), env = () => hoja.querySelector('.escr .env'), veces = t => (jkTxt(d.querySelector('.hoja')).match(new RegExp(t, 'g')) || []).length;
      jhEscribe(V, ta(), 'Me gusta la segunda'); pierde = 1; env().click();
      await hasta(() => /Sin conexión/.test(jkTxt(d.querySelector('.hoja .escr'))), 3000, '«Sin conexión»');
      igual(T.comentarios.filter(c => c.texto === 'Me gusta la segunda').length, 1, 'el servidor no la guardó');
      env().click(); await hasta(() => !ta().value, 3000, 'el reintento');
      await espera(200);
      igual(T.comentarios.filter(c => c.texto === 'Me gusta la segunda').length, 1, 'el reintento la guardó otra vez');
      const ic = intentos.filter(x => x[0] === 'comentarios'); igual(ic.length === 2 && ic[0][1] && ic[0][1] === ic[1][1], true, 'el reintento no llevó el mismo id: ' + json(ic));
      igual(veces('Me gusta la segunda'), 1, 'la web no la enseña una vez');
      // otro texto tras el fallo: es otra escritura, con otro id
      jhEscribe(V, ta(), 'Uno'); pierde = 1; env().click(); await hasta(() => /Sin conexión/.test(jkTxt(d.querySelector('.hoja .escr'))), 3000, '«Sin conexión» otra vez');
      jhEscribe(V, ta(), 'Uno más'); env().click(); await hasta(() => !ta().value, 3000, 'el otro texto'); await espera(200);
      igual(T.comentarios.filter(c => /^Uno/.test(c.texto)).map(c => c.texto).sort(), ['Uno', 'Uno más'], 'otro texto, otra escritura');
      // «Pedir cambios»: igual
      jhBoton(d, d.querySelector('.hoja .acc'), 'Pedir cambios').click(); const dlg = await hasta(() => d.querySelector('.dlg textarea') && d.querySelector('.dlg'), 2000, 'el diálogo');
      jhEscribe(V, dlg.querySelector('textarea'), 'La portada, más luminosa'); pierde = 1; jhBoton(d, dlg, 'Enviar').click();
      await hasta(() => /Sin conexión/.test(jhToast(d)) && dlg.isConnected, 3000, '«Sin conexión», con el diálogo abierto');
      jhBoton(d, dlg, 'Enviar').click(); await hasta(() => !dlg.isConnected, 3000, 'el reintento de «Pedir cambios»'); await espera(200);
      igual(T.aprobaciones.filter(a => a.decision === 'cambios').length, 1, 'la petición de cambios llegó dos veces');
      const ia = intentos.filter(x => x[0] === 'aprobaciones'); igual(ia.length === 2 && ia[0][1] === ia[1][1], true, 'el reintento de «Pedir cambios» no llevó el mismo id');
      // «Pedir cambios» falla (guardado), «Aprobar» y «Deshacer» salen y otra vez «Pedir cambios» con el mismo motivo: es una petición nueva
      const acc = t => jhBoton(d, d.querySelector('.hoja .acc'), t);
      const decide = async t => { const n = T.aprobaciones.length; acc(t).click(); await hasta(() => T.aprobaciones.length === n + 1, 3000, t); await hasta(() => acc(t === 'Aprobar' ? 'Deshacer' : 'Pedir cambios'), 3000, 'los botones tras ' + t); await espera(150); };
      const pedir = async (motivo, pierdeLa) => {
        acc('Pedir cambios').click(); const g = await hasta(() => d.querySelector('.dlg textarea') && d.querySelector('.dlg'), 2000, 'el diálogo');
        jhEscribe(V, g.querySelector('textarea'), motivo); pierde = pierdeLa ? 1 : 0; jhBoton(d, g, 'Enviar').click(); return g; };
      await decide('Deshacer');   // de «Pediste cambios» a por aprobar
      let g = await pedir('Más contraste', true); await hasta(() => /Sin conexión/.test(jhToast(d)) && g.isConnected, 3000, '«Sin conexión» al pedir');
      jhBoton(d, g, 'Cancelar').click(); await hasta(() => !g.isConnected, 2000, 'cerrar el diálogo');
      await decide('Aprobar'); await decide('Deshacer');
      g = await pedir('Más contraste', false); await hasta(() => !g.isConnected, 3000, 'pedir otra vez'); await espera(200);
      const ms = T.aprobaciones.filter(a => a.motivo === 'Más contraste');
      igual(ms.length === 2 && ms[0].id !== ms[1].id, true, '«Pedir cambios» otra vez con el mismo motivo tras «Aprobar» se quedó en la de antes: ' + json(ms.map(a => a.id)));
      igual(T.aprobaciones[T.aprobaciones.length - 1].decision, 'cambios', 'lo último en el servidor no es la petición de cambios');
    });
    // la pestaña no deja guardar (datos del sitio bloqueados), una pasarela da 503 con la fila guardada, y entre el intento y el
    // reintento llega otra versión de la publicación: en los tres, el reintento va con el mismo id y queda una
    const bloquea = V => Object.defineProperty(V, 'sessionStorage', { configurable: true, get() { throw new V.DOMException('bloqueado', 'SecurityError'); } });
    for (const modo of ['bloqueado', '503', 'versión']) {
      const t = 'Caso ' + modo; let cae = modo === '503' ? 'p503' : 'red';
      const ins1 = srv.api.insertar; srv.api.insertar = async (ruta, filas) => { if (cae === 'p503') { cae = null; await ins0(ruta, filas); intentos.push([ruta.split('?')[0], filas[0].id, filas[0].texto]); throw fallo('Bad Gateway', 503); } return ins1(ruta, filas); };
      try {
        await jkPortal({ srv, ahora: JK_HOY, antes: modo === 'bloqueado' ? bloquea : null }, async (V, d) => {
          const hoja = await jhAbrir(d, 'p1'), ta = hoja.querySelector('.escr textarea'), env = hoja.querySelector('.escr .env'), err = hoja.querySelector('.escr .err-p');
          jhEscribe(V, ta, t); if (modo !== '503') pierde = 1; env.click(); await hasta(() => !err.hidden, 3000, 'el fallo (' + modo + ')');
          if (modo === 'versión') V.PORTAL._st.abierta.version = 'v2';   // Kevin volvió a enviarla mientras tanto
          env.click(); await hasta(() => !ta.value, 3000, 'el reintento (' + modo + ')'); await espera(200);
          igual(T.comentarios.filter(c => c.texto === t).length, 1, `${modo}: el reintento la guardó otra vez`);
        });
      } finally { srv.api.insertar = ins1; }
    }
    // guardado y sin respuesta, la pestaña se recarga: lo mismo otra vez va con el mismo id (una sola vez)
    jkSs(); pierde = 1;
    try {
      await jkPortal({ srv, ahora: JK_HOY, limpiar: false }, async (V, d) => {
        const hoja = await jhAbrir(d, 'p1'); jhEscribe(V, hoja.querySelector('.escr textarea'), 'Tras recargar'); hoja.querySelector('.escr .env').click();
        await hasta(() => /Sin conexión/.test(jkTxt(d.querySelector('.hoja .escr'))), 3000, '«Sin conexión» antes de recargar'); });
      await jkPortal({ srv, ahora: JK_HOY + 60000, limpiar: false }, async (V, d) => {
        const hoja = await jhAbrir(d, 'p1'), ta = hoja.querySelector('.escr textarea'); jhEscribe(V, ta, 'Tras recargar');   // el mismo texto (su borrador, o lo vuelve a escribir)
        hoja.querySelector('.escr .env').click(); await hasta(() => !ta.value, 3000, 'el reintento tras recargar'); await espera(200);
        igual(T.comentarios.filter(c => c.texto === 'Tras recargar').length, 1, 'tras recargar, el reintento la guardó otra vez');
      });
    } finally { jkSs(); }
  });

  prueba('JK9', 'Con un servidor que aún no deja poner el id (un esquema sin D-695: 42501), la web escribe sin él, como antes, y lo siguiente también; otro 42501 (lo que no es suyo) sigue fallando; si mientras tanto otra pestaña entró con otra cuenta, no hay segunda petición; un 23505 que no es suyo dice «No se pudo guardar» y el siguiente va con otro id; sin sesión, lo pendiente se borra', async () => {
    const T = jkFx(), srv = jhServidor(T), ins0 = srv.api.insertar, conId = [];
    srv.api.insertar = async (ruta, filas) => { if (filas.some(f => 'id' in f)) { conId.push(ruta); throw Object.assign(new Error('permission denied for table comentarios'), { name: 'SupaError', status: 403, codigo: '42501' }); } return ins0(ruta, filas); };
    await jkPortal({ srv, ahora: JK_HOY }, async (V, d) => {
      const hoja = await jhAbrir(d, 'p1'), ta = () => hoja.querySelector('.escr textarea'), env = () => hoja.querySelector('.escr .env');
      for (const t of ['Uno sin id', 'Otro sin id']) { jhEscribe(V, ta(), t); env().click(); await hasta(() => !ta().value, 3000, 'comentar ' + t); }
      igual(T.comentarios.map(c => c.texto).filter(t => /sin id$/.test(t)), ['Uno sin id', 'Otro sin id'], 'con un esquema de antes no se comenta');
      igual(conId.length, 1, 'con un esquema de antes, la web siguió probando con id: ' + conId.length);
      srv.api.insertar = async () => { throw Object.assign(new Error('new row violates row-level security policy'), { name: 'SupaError', status: 403, codigo: '42501' }); };
      jhEscribe(V, ta(), 'No es mía'); env().click(); await hasta(() => !hoja.querySelector('.escr .err-p').hidden, 3000, 'el error'); igual(ta().value, 'No es mía', 'un 42501 de verdad se tragó el texto');
    });
    // otra pestaña entra con la cuenta de Kevin entre la primera petición y la segunda (su aviso arranca esta con la suya): la segunda no sale
    const fallo9 = c => Object.assign(new Error(c === '42501' ? 'permission denied for table comentarios' : 'duplicate key value violates unique constraint "comentarios_pkey"'), { name: 'SupaError', status: c === '42501' ? 403 : 409, codigo: c });
    for (const c of ['42501', '23505']) {
      const T2 = jkFx(), srv2 = jhServidor(T2), ins2 = srv2.api.insertar, leer2 = srv2.api.leer, llamadas = [];
      srv2.api.insertar = async (ruta, filas) => { llamadas.push(ruta); if (llamadas.length === 1) { srv2.yo = 'u-kevin'; srv2.dueno = true; if (srv2.alCambiar) srv2.alCambiar({ id: 'u-kevin' }); await espera(80); throw fallo9(c); } return ins2(ruta, filas); };
      srv2.api.leer = async ruta => { if (/[?&]id=eq\./.test(ruta)) { llamadas.push('leer ' + ruta.split('?')[0]); return []; } return leer2(ruta); };
      await jkPortal({ srv: srv2, ahora: JK_HOY }, async (V, d) => {
        const hoja = await jhAbrir(d, 'p1').catch(e => { throw new Error(`(${c}) ${e.message} · ${jkTxt(d.body).slice(0, 160)}`); }), ta = hoja.querySelector('.escr textarea'), err = hoja.querySelector('.escr .err-p');
        jhEscribe(V, ta, 'Con otra cuenta ' + c); hoja.querySelector('.escr .env').click(); await hasta(() => !err.hidden, 3000, 'el error (' + c + ')'); await espera(300);
        igual(llamadas.length, 1, `con otra cuenta en otra pestaña (${c}), la web hizo otra petición: ` + json(llamadas));
        ok(T2.comentarios.every(x => !/^Con otra cuenta/.test(x.texto)), 'se guardó con la cuenta de otra pestaña');
      });
    }
    const T3 = jkFx(), srv3b = jhServidor(T3), ins3 = srv3b.api.insertar;
    await jkPortal({ srv: srv3b, ahora: JK_HOY }, async (V, d) => {
      const hoja = await jhAbrir(d, 'p1'), ta = () => hoja.querySelector('.escr textarea'), env = () => hoja.querySelector('.escr .env'), err = () => hoja.querySelector('.escr .err-p');
      // un 23505 cuya fila no es suya (no la ve): «No se pudo guardar», y lo siguiente con otro id
      const ids = []; srv3b.api.leer0 = srv3b.api.leer; srv3b.api.leer = async ruta => /[?&]id=eq\./.test(ruta) ? [] : srv3b.api.leer0(ruta);
      srv3b.api.insertar = async (ruta, filas) => { ids.push(filas[0].id); if (ids.length === 1) throw fallo9('23505'); return ins3(ruta, filas); };
      jhEscribe(V, ta(), 'Clave ajena'); env().click(); await hasta(() => !err().hidden && /guardar|duplicate/.test(jkTxt(err())), 3000, 'el error de la clave');
      igual(jkTxt(err()), 'No se pudo guardar: vuelve a intentarlo.', 'un 23505 ajeno, lo que dice');
      env().click(); await hasta(() => !ta().value, 3000, 'el siguiente intento');
      igual(ids.length === 2 && ids[0] !== ids[1], true, 'el siguiente intento no llevó otro id: ' + json(ids));
    });
    // sin sesión, lo pendiente de la cuenta de antes se borra
    jkSs(); sessionStorage.setItem('portal-pend', JSON.stringify({ 'u-bruno|comentarios|jk|p1': { clave: '0', id: '00000000-0000-4000-8000-000000000000', en: Date.now() } }));
    const srv3 = jhServidor(jkFx()); srv3.yo = null;
    try { await jkPortal({ srv: srv3, listo: '#e-correo', limpiar: false }, async () => igual(sessionStorage.getItem('portal-pend'), null, 'sin sesión, lo pendiente sigue')); } finally { jkSs(); }
  });

  prueba('JK7', 'Accesibilidad de su web (D-696): la página ya no es una región viva (solo los avisos, el dato de la gráfica y los errores); el error de la entrada se anuncia; el texto de ejemplo del comentario lleva el color de los textos de ejemplo (--mute), no el gris del navegador', async () => {
    const srv = jhServidor(jkFx());
    await jkPortal({ srv, ahora: JK_HOY }, async (V, d) => {
      igual(d.querySelector('#app').getAttribute('aria-live'), null, 'toda la página es una región viva');
      const hoja = await jhAbrir(d, 'p1'), ta = hoja.querySelector('.escr textarea');
      igual(rgbDe(V.getComputedStyle(ta, '::placeholder').color).join(), rgbDe(V.getComputedStyle(d.documentElement).getPropertyValue('--mute').trim()).join(), 'el color del texto de ejemplo');
    });
    srv.yo = null;
    await jkPortal({ srv, listo: '#e-correo' }, async (V, d) => {
      d.querySelector('#e-correo').value = 'sin-arroba'; d.querySelector('form.ent-c').requestSubmit();
      const e = await hasta(() => d.querySelector('#ent-err'), 2000, 'el error de la entrada'); igual(e.getAttribute('role'), 'alert', 'el error de la entrada no se anuncia');
    });
  });

  prueba('JK8', 'Al abrir un carrusel en su web, la primera foto grande primero y las demás cuando llega (D-698); si la primera no carga, las demás igual; si se atasca (ni llega ni falla), las demás a los 1,5 s', async () => {
    const CUELGA = 'https://cuelga.invalid/c1.jpg';
    for (const caso of ['llega', 'falla', 'cuelga']) {
      const T = jkFx(); T.publicaciones[0] = { ...T.publicaciones[0], tipo: 'carrusel', nombre: 'Carrusel JK', imagenes: [1, 2, 3, 4, 5].map(n => ({ ruta: `jk/c${n}.jpg`, mini: `jk/c${n}-m.jpg`, an: 1080, al: 1350 })) };
      const srv = jhServidor(T), firmar0 = srv.api.firmar, orden = [], t0 = { v: 0 };
      const URL1 = { llega: new URL('../portal/marca/monograma.svg?jk8=' + Date.now(), location.href).href, falla: new URL('../portal/no-existe-jk8.png?' + Date.now(), location.href).href, cuelga: CUELGA }[caso];
      srv.api.firmar = async (b, rs) => { const m = await firmar0(b, rs); if (m['jk/c1.jpg']) m['jk/c1.jpg'] = URL1; return m; };   // la primera, por la red (un data: ya está completo al ponerlo)
      // atascada: su `src` no llega a pedirse (ni `load` ni `error`) y no está completa
      const antes = caso !== 'cuelga' ? null : V => {
        const P = V.HTMLImageElement.prototype, dS = Object.getOwnPropertyDescriptor(P, 'src'), dC = Object.getOwnPropertyDescriptor(P, 'complete'), colg = new WeakSet();
        Object.defineProperty(P, 'src', { configurable: true, get() { return colg.has(this) ? CUELGA : dS.get.call(this); }, set(v) { if (v === CUELGA) { colg.add(this); orden.push('pide 1'); t0.v = performance.now(); } else dS.set.call(this, v); } });
        Object.defineProperty(P, 'complete', { configurable: true, get() { return colg.has(this) ? false : dC.get.call(this); } });
      };
      await jkPortal({ srv, ahora: JK_HOY, antes }, async (V, d) => {
        const n = i => [...d.querySelectorAll('.hoja img[data-grande]')].indexOf(i) + 1, t2 = [];
        const ob = new V.MutationObserver(l => l.forEach(x => { if (x.target.matches && x.target.matches('.hoja img[data-grande]') && x.target.getAttribute('src')) { orden.push('pide ' + n(x.target)); t2.push(performance.now()); } }));
        ob.observe(d, { subtree: true, attributes: true, attributeFilter: ['src'] });
        const fin = e => { if (e.target.matches && e.target.matches('.hoja img[data-grande]') && n(e.target) === 1) orden.push((e.type === 'load' ? 'llega ' : 'falla ') + 1); };
        d.addEventListener('load', fin, true); d.addEventListener('error', fin, true);
        try {
          await jhAbrir(d, 'p1');
          await hasta(() => orden.filter(x => x.startsWith('pide')).length >= 5, 4000, 'las cinco fotos (' + caso + ')');
          const pid = orden.filter(x => x.startsWith('pide'));
          if (caso === 'cuelga') {
            ok(pid.join() === 'pide 1,pide 2,pide 3,pide 4,pide 5' && !orden.some(x => /^(llega|falla)/.test(x)), 'atascada, el orden: ' + orden.join(' · '));
            ok(t2[0] - t0.v >= 1300, 'atascada, las demás no esperaron a los 1,5 s: ' + Math.round(t2[0] - t0.v) + ' ms');
          } else {
            const i1 = orden.indexOf(caso === 'falla' ? 'falla 1' : 'llega 1');
            // rota, la primera se pide otra vez una vez con otra firma (`otraVez`, de antes): ese reintento no frena las demás
            ok(i1 > 0 && orden.slice(0, i1).join() === 'pide 1' && orden.slice(i1 + 1).filter(x => x.startsWith('pide') && x !== 'pide 1').slice(0, 4).join() === 'pide 2,pide 3,pide 4,pide 5', (caso === 'falla' ? 'con la primera rota: ' : '') + 'el orden: ' + orden.join(' · '));
            ok(orden.filter(x => x === 'pide 1').length <= (caso === 'falla' ? 2 : 1), 'la primera se pidió de más: ' + orden.join(' · '));
          }
        } finally { ob.disconnect(); d.removeEventListener('load', fin, true); d.removeEventListener('error', fin, true); }
      });
    }
  });

  // ---- /mesa-100 · lote 3 ----

  // ---- mesa-100 · lote 4 ----
  // D-706: «Exportar» avisa de lo que espera en «Quedó sin subir» (vive en el almacén de la nube: la copia no lo lleva), y una
  // importación de una copia que falla después de guardar sus archivos dice que se vuelva a importar la misma copia.
  prueba('JL7', '«Exportar» avisa de los cambios sin subir («Tienes N cambios sin subir: no van en la copia…», con dónde decidir: «Nube → Quedó sin subir»), dentro de su ventana; en singular con uno; sin ninguno, nada (D-706)', async () => {
    await cpSembrar();
    const NA = M._in.nubeAlmacen, abrirExp = async () => { const p = M.copia.exportar(), d = await hasta(() => fxDlg(), 4000, 'la ventana de Exportar'); await p; return { p, avs: [...d.querySelectorAll('.cp-avl > .cp-avs')].map(x => x.textContent) }; };   // the notice comes a moment after it opens: read once it is made
    const cerrar = async p => { const r = await p; ok(r && r.ok, 'no se preparó: ' + json(r)); M._in.closeDetail(); await espera(60); };
    const ss = NA.sinSubir; let leidas = 0; NA.sinSubir = (...x) => { leidas++; return ss.apply(NA, x); };   // to count, it does not read them (with their photos)
    try {
      await NA.aparteValor('boards', 'jl7-a', { key: 'jl7-a' }, 'bajada'); await NA.aparteValor('boards', 'jl7-b', { key: 'jl7-b' }, 'antes');
      const a2 = await abrirExp();
      ok(a2.avs.some(t => /^Tienes 2 cambios sin subir: no van en la copia\. Súbelos o descártalos en «Nube → Quedó sin subir» y vuelve a exportar si los quieres\.$/.test(t)), 'sin el aviso de los cambios sin subir: ' + json(a2.avs));
      await cerrar(a2.p);
      await NA.quitarSinSubir([['boards', 'jl7-b']]);
      const a1 = await abrirExp();
      ok(a1.avs.some(t => /^Tienes 1 cambio sin subir: no va en la copia\. Súbelo o descártalo en «Nube → Quedó sin subir» y vuelve a exportar si lo quieres\.$/.test(t)), 'con uno, no va en singular: ' + json(a1.avs));
      await cerrar(a1.p);
      await NA.quitarSinSubir([['boards', 'jl7-a']]);
      const a0 = await abrirExp();
      ok(!a0.avs.some(t => /sin subir/.test(t)), 'sin cambios sin subir, avisa igual: ' + json(a0.avs));
      await cerrar(a0.p);
      ok(leidas === 0, 'para contarlos leyó «Quedó sin subir» entero (' + leidas + ' veces)');
    } finally { NA.sinSubir = ss; try { await NA.quitarSinSubir([['boards', 'jl7-a'], ['boards', 'jl7-b']]); } catch (e) { /* */ } await cpFin(); }
  });

  prueba('JL8', 'Una copia que falla al guardar sus registros, con sus archivos ya dentro, dice que se vuelva a importar la misma copia (un solo aviso abajo); al volver a importarla termina (D-706)', async () => {
    await cpSembrar();
    const pr = M.copia._propio;
    try {
      const ar = await cpExportar(), meses0 = (await M._in.idbAll('boards')).length;
      await M._test.vaciarTodo();
      // falla el registro de un mes (`key` y `client`): se escriben después de todos los archivos; al planear no se leen así
      M.copia._propio = v => (v && typeof v === 'object' && typeof v.key === 'string' && 'client' in v && !('blob' in v) ? Promise.reject(new Error('fallo inventado al guardar los registros')) : pr(v));
      const r = await M.importData(cpArchivos(ar), { confirm: false });
      M.copia._propio = pr;
      igual(r && r.error, 'No se pudo importar: fallo inventado al guardar los registros. Vuelve a importar la misma copia para terminar (lo ya guardado no se repite).', 'el fallo no dice qué hacer: ' + JSON.stringify(r).slice(0, 400));
      const ts = qa('.toasts > *').map(t => t.textContent);
      ok(ts.some(t => /Vuelve a importar la misma copia para terminar/.test(t)) && !ts.some(t => /^No se pudo importar: fallo inventado al guardar los registros$/.test(t.trim())), 'el aviso de abajo no lo dice, o salen los dos: ' + json(ts));
      const n = await M._in.xfer.tx('files', 'readonly', st => st.count());
      ok(n > 0, 'no había entrado ningún archivo: así no se prueba lo de a medias');
      igual((await M._in.idbAll('boards')).length, 0, 'entraron los meses: el fallo no fue a medias');
      const r2 = await M.importData(cpArchivos(ar), { confirm: false });
      ok(r2 && !r2.error && !r2.cancelled, 'la segunda importación no terminó: ' + json(r2));
      igual((await M._in.idbAll('boards')).length, meses0, 'tras volver a importar faltan meses');
    } finally { M.copia._propio = pr; await cpFin(); }
  });
  prueba('JL13', 'Sin sitio en el navegador al guardar los registros de una copia (sus archivos ya dentro): una sola orden, «Libera espacio y vuelve a importar la misma copia…», sin «vuelve a intentarlo» (D-706)', async () => {
    await cpSembrar();
    const pr = M.copia._propio;
    try {
      const ar = await cpExportar();
      await M._test.vaciarTodo();
      M.copia._propio = v => { if (v && typeof v === 'object' && typeof v.key === 'string' && 'client' in v && !('blob' in v)) { const e = new Error('cuota inventada'); e.name = 'QuotaExceededError'; return Promise.reject(e); } return pr(v); };
      const r = await M.importData(cpArchivos(ar), { confirm: false });
      M.copia._propio = pr;
      igual(r && r.error, 'El navegador no tiene espacio para importar las fotos. Libera espacio y vuelve a importar la misma copia para terminar (lo ya guardado no se repite).', 'dos órdenes seguidas o sin decir que se vuelva a importar');
      const ts = qa('.toasts > *').map(t => t.textContent);
      ok(ts.some(t => /Libera espacio y vuelve a importar la misma copia/.test(t)) && !ts.some(t => /vuelve a intentarlo/.test(t)), 'el aviso de abajo: ' + json(ts));
      ok((await M._in.xfer.tx('files', 'readonly', st => st.count())) > 0, 'no había entrado ningún archivo: así no se prueba lo de a medias');
    } finally { M.copia._propio = pr; await cpFin(); }
  });
  // ---- /mesa-100 · lote 4 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
