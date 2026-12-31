'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  // ---- sin-frontera · lote 1 ----
  // El filtro de Tareas del iPhone, en una rueda (D-830, D-831): una pastilla junto al título en vez de la tira de clientes
  const sfPil = () => W.document.querySelector('#movil main [data-a="tfil"]');
  const sfDice = () => (sfPil() ? mvTxt(sfPil().querySelector('span')) : null);
  const sfAbre = async () => { clicCara('#movil main [data-a="tfil"]'); await hasta(ruHoja, 1500, 'la hoja del filtro'); await hasta(ruCol, 2500, 'la rueda del filtro'); await espera(60); };
  const sfListo = async () => { clicCara('#movil .hoja [data-a2="listo"]'); await ruCierra('Listo'); };
  const sfElige = async txt => { await sfAbre(); if (ruVe() !== txt) await ruGira(txt); await sfListo(); igual(sfDice(), txt, 'lo que dice la pastilla'); };
  const SF_L = 'Fundación Artesanía del Mediterráneo', SF_C = [['sf-largo', SF_L], ['sf-zeta', 'Zeta Estudio'], ['sf-nada', 'Cliente sin tareas']];
  const sfQuitar = async () => { for (const [c] of SF_C) if ((await M.clients()).some(x => x.id === c)) { await M._test.borrarBandeja(c).catch(() => {}); await M.removeClient(c).catch(() => {}); } };
  const sfOps = () => JSON.stringify(Object.keys(W.localStorage).filter(k => /^mesa-movil-ops/.test(k)).sort().map(k => [k, W.localStorage.getItem(k)]));
  // una de cada: pasada, de hoy, hecha hoy, de esta semana, sin fecha y una nota
  const sfTareas = () => [{ id: 'tksf-hoy-a', txt: 'SF hoy a', fecha: '2026-11-05', cliente: CLIENTE }, { id: 'tksf-hoy-z', txt: 'SF hoy z', fecha: '2026-11-05', cliente: 'sf-zeta' }, { id: 'tksf-hoy-0', txt: 'SF hoy sin nadie', fecha: '2026-11-05' }, { id: 'tksf-pas-l', txt: 'SF pasada l', fecha: '2026-11-03', cliente: 'sf-largo' },
    { id: 'tksf-hecha-z', txt: 'SF hecha z', fecha: '2026-11-05', cliente: 'sf-zeta', hecha: '2026-11-05T07:30:00.000Z' }, { id: 'tksf-sem-l', txt: 'SF semana l', fecha: '2026-11-07', cliente: 'sf-largo' }, { id: 'tksf-sem-a', txt: 'SF semana a', fecha: '2026-11-07', cliente: CLIENTE },
    { id: 'tksf-sin-l', txt: 'SF sin fecha l', cliente: 'sf-largo' }, { id: 'tksf-nota-z', tipo: 'nota', txt: 'SF nota z', cliente: 'sf-zeta' }];
  const sfCon = async (l, fn) => {
    try {
      for (const [id, name] of SF_C) await M.addClient({ id, name });
      await gdEnCara(async (C, key) => {
        await jzPone(l); for (const x of l) C.sv.escribirMac('tareas', x.id, { tipo: 'tarea', creada: '2026-11-01T09:00:00.000Z', at: '2026-11-01T09:00:00.000Z', ...x });
        await M.movil.releer(); await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]'); await espera(60);
        try { await fn(C, key); } finally { if (ruHoja()) { ruEsc(); await espera(400); } if (sfPil() && sfDice() !== 'Todos') await sfElige('Todos'); }
      });
    } finally { await sinTareas(); await sfQuitar(); }
  };
  const sfParte = async k => { await jvParte(k); await espera(40); };
  const sfVe = () => [...W.document.querySelectorAll('#movil main .mv-tks .tarea .tt')].map(mvTxt).sort();

  prueba('SF1', 'El filtro de Tareas, en una rueda (D-830): la tira de clientes ya no está; una pastilla junto al título dice «Todos» y abre la rueda con «Todos» y los que tienen algo en Tareas (los mismos que salían en la tira, en el orden de la Mesa); en las tres partes filtra y cuenta igual que la tira, y sigue puesto al cambiar de parte; los esporádicos, detrás y por su nombre, sea cual sea el orden de sus tareas', async () => {
    await sfCon(sfTareas(), async C => {
      ok(!W.document.querySelector('#movil .filtro, #movil [data-a="tcli"]'), 'sigue la tira');
      igual([sfDice(), sfPil().getAttribute('aria-haspopup'), sfPil().getAttribute('aria-label')], ['Todos', 'dialog', 'Ver las tareas de: Todos'], 'la pastilla');
      ok(sfPil().parentNode === W.document.querySelector('#movil .titulo'), 'la pastilla no está en la fila del título');
      await sfAbre(); const CL = M._in.CL.map(c => c.id), orden = [CLIENTE, 'sf-largo', 'sf-zeta'].sort((a, b) => CL.indexOf(a) - CL.indexOf(b)).map(c => (c === CLIENTE ? NOMBRE : SF_C.find(x => x[0] === c)[1]));
      igual([ruOps().map(ruTx), ruVe(), ruCol().getAttribute('aria-label'), ruHoja().getAttribute('aria-label')], [['Todos', ...orden], 'Todos', 'Ver las tareas de', 'Ver las tareas de'], 'la rueda');
      igual(ruOps().map(o => !!o.querySelector('.av')), [false, true, true, true], 'la inicial de cada cliente'); clicCara('#movil .hoja [data-a2="cancelar"]'); await ruCierra('Cancelar');
      const todo = { hoy: ['SF hecha z', 'SF hoy a', 'SF hoy sin nadie', 'SF hoy z', 'SF pasada l'], semana: ['SF semana a', 'SF semana l'], sinfecha: ['SF nota z', 'SF sin fecha l'] };
      const de = { Todos: [[4, 2, 1], todo], [NOMBRE]: [[1, 1, 0], { hoy: ['SF hoy a'], semana: ['SF semana a'], sinfecha: [] }], 'Zeta Estudio': [[1, 0, 0], { hoy: ['SF hecha z', 'SF hoy z'], semana: [], sinfecha: ['SF nota z'] }], [SF_L]: [[1, 1, 1], { hoy: ['SF pasada l'], semana: ['SF semana l'], sinfecha: ['SF sin fecha l'] }] };
      // elegido en una parte, se mira en las tres: cada una se queda con lo suyo
      for (const [i, quien] of [NOMBRE, 'Zeta Estudio', SF_L, 'Todos'].entries()) {
        await sfParte(['hoy', 'semana', 'sinfecha', 'hoy'][i]); await sfElige(quien);
        for (const k of ['hoy', 'semana', 'sinfecha']) { await sfParte(k); igual([sfDice(), jvN(), sfVe()], [quien, de[quien][0], de[quien][1][k]], `con «${quien}», ${k}`); }
      }
      // dos esporádicos: la tarea del segundo, antes
      await ruEsp(C, 'espsf-z', 'Zoe de prueba'); await ruEsp(C, 'espsf-b', 'Boda de prueba'); const te = [{ id: 'tksf-esp-z', txt: 'SF de Zoe', fecha: '2026-11-04', cliente: 'espsf-z' }, { id: 'tksf-esp-b', txt: 'SF de la boda', fecha: '2026-11-09', cliente: 'espsf-b' }];
      await jzPone(te); for (const x of te) C.sv.escribirMac('tareas', x.id, { tipo: 'tarea', creada: '2026-11-01T09:00:00.000Z', at: '2026-11-01T09:00:00.000Z', ...x }); await M.movil.releer(); await sfParte('hoy');
      await sfAbre(); igual(ruOps().map(ruTx), ['Todos', ...orden, 'Boda de prueba', 'Zoe de prueba'], 'la rueda, con esporádicos'); await ruGira('Zoe de prueba'); await sfListo(); igual([sfDice(), sfVe()], ['Zoe de prueba', ['SF de Zoe']], 'un esporádico'); await sfElige('Todos');
    });
  });

  prueba('SF2', 'Abrir la rueda del filtro y no dar a «Listo» no cambia nada (D-830): Cancelar, Esc y tocar fuera, también girada; ni una operación; el foco vuelve a la pastilla. «Listo» a los 50 ms, con la rueda en marcha, vale lo que se ve', async () => {
    await sfCon(sfTareas(), async () => {
      const ops = sfOps(), antes = sfVe(), foco = () => W.document.activeElement === sfPil();
      for (const [que, fn] of [['Cancelar', () => clicCara('#movil .hoja [data-a2="cancelar"]')], ['Esc', ruEsc], ['fuera', () => clicCara('#movil .velo.on')]]) for (const gira of [false, true]) {
        sfPil().focus(); await sfAbre(); if (gira) await ruGira('Zeta Estudio'); fn(); await ruCierra(que);
        igual([sfDice(), sfVe(), foco()], ['Todos', antes, true], que + (gira ? ', girada' : '') + ': lo que dice, lo que se ve y el foco');
        if (!gira) { W.document.activeElement.blur(); await sfAbre(); fn(); await ruCierra(que); ok(foco(), que + ', abierta con el dedo (Safari no enfoca el botón): el foco no vuelve a la pastilla'); }
      }
      sfPil().focus(); await sfAbre(); await sfListo(); igual([sfDice(), sfVe(), foco()], ['Todos', antes, true], '«Listo» sin girar');
      // en marcha: lo que se ve en ese momento
      await sfAbre(); { const c = ruCol(), l = ruOps(); c.scrollTo({ top: (l.length - 1) * l[0].offsetHeight, behavior: 'smooth' }); await espera(50); await hasta(() => ruVe() !== 'Todos', 2000, 'la rueda no se mueve'); const x0 = c.scrollTop, fin = c.scrollHeight - c.clientHeight, ve = ruVe(); ok(x0 < fin - 1, 'ya parada: no prueba nada'); clicCara('#movil .hoja [data-a2="listo"]'); igual(sfDice(), ve, '«Listo» en marcha'); await ruCierra('Listo en marcha'); igual(sfDice(), ve, 'al cerrarse, cambió'); }
      await sfAbre(); await ruGira('Zeta Estudio'); await sfListo(); igual([sfDice(), sfVe(), foco()], ['Zeta Estudio', ['SF hecha z', 'SF hoy z'], true], 'elegido: lo que dice, lo que se ve y el foco');
      W.document.activeElement.blur(); await sfAbre(); await ruGira('Todos'); await sfListo(); igual([sfDice(), sfVe(), foco()], ['Todos', antes, true], 'elegido con el dedo: lo que dice, lo que se ve y el foco');
      igual(sfOps(), ops, 'mirar escribió algo');
    });
  });

  prueba('SF3', 'La pastilla del filtro no mueve ni corta nada (D-831): a 375, 402 y 440 px y tumbado, con «Todos» y con un nombre largo, el título de las tres partes sale entero, en una línea y siempre del mismo tamaño; la pastilla, a la derecha y centrada con él, recorta el nombre con «…», con 44 px para el dedo; y lo de debajo, en su sitio; también con la hoja de estilo de la app', async () => {
    await sfCon(sfTareas(), async () => {
      const d = W.document, mide = () => {
        const t = d.querySelector('#movil .titulo'), h = t.querySelector('h1'), p = sfPil(), s = p.querySelector('span'), r = x => x.getBoundingClientRect(), g = d.createRange(); g.selectNodeContents(h); const cs = W.getComputedStyle(t), dn = diana(p);
        return { t: r(t), h: r(h), tx: g.getBoundingClientRect(), p: r(p), fs: W.getComputedStyle(h).fontSize, lineas: new Set([...g.getClientRects()].map(q => Math.round(q.top))).size, der: r(t).right - parseFloat(cs.paddingRight), izq: r(t).left + parseFloat(cs.paddingLeft), corta: s.scrollWidth > s.clientWidth, puntos: W.getComputedStyle(s).textOverflow, ancho: s.clientWidth, dn, sig: Math.round(r(d.querySelector('#movil .mv-nb')).top - r(t).top) };
      };
      const hoja = new W.CSSStyleSheet(); hoja.replaceSync('#movil .tabs{display:none!important} #movil .main .seg:has([data-a="cvista"], [data-a="tvista"]){display:none!important}');   // lo que oculta la app del iPhone
      try {
        for (const app of [false, true]) {
          d.adoptedStyleSheets = app ? [hoja] : [];
          for (const [w, h, fs] of [[375, 812, 24], [375, 667, 24], [402, 874, 25.73], [440, 956, 28], [812, 375, 24]]) {
            await ruTam(w, h); W.scrollTo(0, 0); const sig = new Set();
            for (const quien of ['Todos', SF_L]) { await sfElige(quien); W.scrollTo(0, 0);
              for (const k of ['hoy', 'semana', 'sinfecha']) {
                d.querySelector(`#movil [data-a="tvista"][data-v="${k}"]`).click(); await hasta(() => d.querySelector(`#movil [data-a="tvista"][data-v="${k}"].on`), 3000, k); await espera(40); const m = mide(), en = `${app ? 'app, ' : ''}${w}×${h}, ${k}, «${quien}»: `;
                ok(Math.abs(parseFloat(m.fs) - fs) < .1 && m.lineas === 1, en + `el título, a ${m.fs} y en ${m.lineas} líneas`); ok(Math.abs(m.h.left - m.izq) < 1 && m.tx.right <= m.h.right + 1 && m.tx.right <= m.p.left - 7, en + 'el título, movido o tapado ' + json([m.tx.right, m.p.left]));
                ok(Math.abs(m.p.right - m.der) < 1, en + 'la pastilla no llega al margen derecho ' + json([m.p.right, m.der])); ok(Math.abs((m.p.top + m.p.bottom) / 2 - (m.h.top + m.h.bottom) / 2) <= 1, en + 'la pastilla no está centrada con el título');
                ok(quien === 'Todos' ? !m.corta : m.puntos === 'ellipsis' && m.ancho >= 60, en + 'el nombre, cortado o sin sitio: ' + m.ancho); ok(m.dn.h >= 43.5 && m.dn.w >= 43.5, en + 'la diana, ' + json(m.dn)); sig.add(m.sig);
                ok(d.documentElement.scrollWidth <= W.innerWidth, en + 'la página se sale de lado');
              } }
            igual(sig.size, 1, `${app ? 'app, ' : ''}${w}×${h}: al cambiar de parte o de cliente, lo de debajo se mueve ${[...sig]}`);
          }
        }
      } finally { d.adoptedStyleSheets = []; }
      { const quita = jfToque(), p = sfPil(), f = () => W.getComputedStyle(p).backgroundColor, a = f(); try { p.classList.add('jf-act'); ok(f() !== a, 'la pastilla no responde al dedo'); } finally { p.classList.remove('jf-act'); quita(); } }
      ok(M.movil && ![...d.querySelectorAll('#movil main *')].some(e => /auto|scroll/.test(W.getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1), 'queda algo que se desliza de lado en Tareas');
    });
  });

  prueba('SF4', 'El cliente elegido y la barra de crear (D-830): el que ya no tiene nada sigue en la rueda, elegido, para poder quitarlo; el que ya no está sigue puesto con un nombre legible y «Listo» sin girar no lo cambia; lo escrito en la barra no se pierde al cambiar de cliente; un redibujo no quita el foco a la pastilla; sin nadie en Tareas, no hay pastilla y nada se mueve', async () => {
    await sfCon(sfTareas(), async () => {
      gdEscribe('SF4 a medias'); await sfElige('Zeta Estudio'); igual(gdIn().value, 'SF4 a medias', 'lo escrito'); gdEscribe(''); gdIn().blur(); await espera(60);
      { const p = sfPil(); p.focus(); M.movil._L.tareas = M.movil._L.tareas.map(x => ({ ...x, txt: x.txt + ' ·' })); await M.movil.pintar(); await hasta(() => sfPil() && sfPil() !== p, 3000, 'el redibujo'); ok(W.document.activeElement === sfPil(), 'un redibujo le quita el foco a la pastilla'); }
      const L = M.movil._L, guarda = [L.tareas, L.hechasHoy, L.sueltas], deja = async c => { [L.tareas, L.hechasHoy, L.sueltas] = guarda.map(l => (l || []).filter(x => c(x.clientes))); await M.movil.pintar(); await espera(60); };
      const sig = () => Math.round(W.document.querySelector('#movil .mv-tkp').getBoundingClientRect().top), y0 = sig();
      await deja(c => !c.includes('sf-zeta')); igual(sfDice(), 'Zeta Estudio', 'sin nada, se quitó solo'); await sfAbre(); ok(ruOps().map(ruTx).includes('Zeta Estudio') && ruVe() === 'Zeta Estudio', 'no está en la rueda'); await sfListo(); igual(sfDice(), 'Zeta Estudio', '«Listo» sin girar lo cambió');
      await deja(c => !c.length); igual([sfDice(), sfVe()], ['Zeta Estudio', []], 'con el elegido y nadie en Tareas, sin pastilla no habría cómo quitarlo');
      // borrado en el Mac con el filtro puesto
      const CL = M._in.CL, n = CL.findIndex(c => c.id === 'sf-zeta'), z = CL[n]; CL.splice(n, 1);
      try { await deja(c => !c.includes('sf-zeta')); W.document.querySelector('#movil [data-a="tvista"][data-v="semana"]').click(); await hasta(() => jvH1() === 'Tareas de la semana', 3000, 'la parte'); igual(sfDice(), 'Cliente que ya no está', 'el que ya no está'); await sfAbre(); igual([ruVe(), ruTx(ruOps().pop())], ['Cliente que ya no está', 'Cliente que ya no está'], 'en la rueda'); await sfListo(); igual([sfDice(), sfVe()], ['Cliente que ya no está', []], '«Listo» sin girar lo cambió'); await sfElige('Todos'); }
      finally { CL.splice(n, 0, z); }
      await jvParte('hoy'); await deja(c => !c.length); igual([sfPil(), jvH1(), sfVe()], [null, 'Tareas de hoy', ['SF hoy sin nadie ·']], 'sin nadie en Tareas'); igual(sig(), y0, 'sin pastilla, lo de debajo se mueve');
      // y crear con ese filtro puesto lo dice con palabras, no con su clave
      [L.tareas, L.hechasHoy, L.sueltas] = guarda; await M.movil.pintar(); await espera(60); await sfElige('Zeta Estudio'); const m = CL.findIndex(c => c.id === 'sf-zeta'); CL.splice(m, 1);
      try { sinAviso(); gdEscribe('SF4 nueva'); await gdCrea(); await hasta(() => /no sale con el filtro de Cliente que ya no está\./.test(avisoCara()), 8000, 'el aviso de crear: ' + avisoCara()); await jvListo(); } finally { CL.splice(m, 0, z); }
    });
  });

  prueba('SF5', 'La misma rueda en sus otros tres sitios, igual que antes (D-830): en una tarea, en una reunión y en la barra de crear siguen saliendo todos los clientes, también los que no tienen nada, con su «Sin cliente» o «Elige» y su nombre «Cliente»', async () => {
    await sfCon(sfTareas(), async () => {
      const todos = M._in.CL.map(c => c.name), mira = que => igual([ruOps().map(ruTx).slice(0, 1 + todos.length), ruCol().getAttribute('aria-label')], [[que, ...todos], 'Cliente'], que);
      ok(todos.includes('Cliente sin tareas'), 'sin el cliente sin tareas');
      await ruTarea('tksf-hoy-0'); await ruAbre('ed'); mira('Sin cliente'); ruEsc(); await ruCierra('Esc');
      gdFoco(); await espera(60); clicCara('#movil .mv-nb[data-nb="t"] [data-a="ncliente"]'); await hasta(ruCol, 2500, 'la rueda de la barra'); await espera(60); mira('Sin cliente'); clicCara('#movil .hoja [data-a2="cancelar"]'); await ruCierra('Cancelar');
      await ruCita('reunion', 'SF5'); await ruAbre('ct'); mira('Elige');
      sinAviso(); clicCara('#movil .hoja [data-ct-a="no"], #movil .hoja [data-a2="cancelar"]'); await hasta(() => !W.document.querySelector('#movil .hoja') || W.document.querySelector('#movil .hoja [data-desc="si"]'), 3000, 'cerrada o su pregunta'); const si = W.document.querySelector('#movil .hoja [data-desc="si"]'); if (si) { si.click(); await sinHoja(); }
      if (gdIn()) { gdEscribe(''); gdIn().blur(); }
    });
  });
  // ---- /sin-frontera · lote 1 ----

  // ---- sin-frontera · lote 2 ----
  // Una tarea personal o de varios clientes: el dato, sus reglas y las operaciones que faltaban (D-834 a D-839). Nada las crea aún a mano:
  // aquí se crean por la API, y lo de hoy se mira igual que antes
  const sgT = id => M._in.idbGet('tareas', id), sgQ = r => M._in.deQuien.quien(r), sgIds = l => l.map(x => x.id).sort();
  const SG_Z = 'Zeta Estudio', SG_DOS = `${NOMBRE} · ${SG_Z}`;
  const sgEsp = async (id, txt) => { const r = { id, tipo: 'esporadico', txt, creada: '2026-10-14T09:00:00.000Z', at: '2026-10-14T09:00:00.000Z' }; await M.personal._p.hacer([{ id, despues: r }]); return r; };
  // la Mesa del Mac con un tablero, dos clientes más y la página personal lista
  const sgMac = async fn => {
    await tablero([pub(1, 'Foto', 10)]); await sinTareas(); relojEn('2026-11-05T09:00:00+01:00');
    try { for (const [id, name] of SF_C) await M.addClient({ id, name }); await epListo(); await fn(); }
    finally { try { M.personal._p.cerrarCard(true); } catch (e) { /* */ } await epFin(); await M._test.avBorrarTodo(); await sfQuitar(); }
  };
  // las tres de siempre en estas pruebas: una personal, una de un cliente y una de dos
  const sgTres = async (dia = '2026-11-05', b = 'sf-zeta', a = CLIENTE) => ({
    p: await M.personal.tarea({ txt: 'SG personal', fecha: dia, personal: true }),
    u: await M.personal.tarea({ txt: 'SG de uno', fecha: dia, cliente: a }),
    d: await M.personal.tarea({ txt: 'SG de dos', fecha: dia, clientes: [a, b] }) });

  prueba('SF20', 'De quién es una tarea, la regla (D-834, D-835): de nadie, de un cliente (como siempre), de varios (`clientes`, con `cliente` el primero) o personal (sin cliente); un registro que no cuadra se lee por su `cliente`; ponerlo cierra el ojo solo si cambia; una sesión y una nota, como siempre; lo de hoy no se reescribe', async () => {
    const R = M._in.deQuien, t = o => ({ id: 'tksf20', tipo: 'tarea', txt: 'x', ...o });
    for (const [r, cl, per, que] of [
      [t({}), [], false, 'de nadie'], [t({ cliente: 'a' }), ['a'], false, 'de uno'], [t({ cliente: 'a', clientes: ['a', 'b'] }), ['a', 'b'], false, 'de dos'], [t({ personal: true }), [], true, 'personal'],
      [t({ cliente: 'c', clientes: ['a', 'b'] }), ['c'], false, 'una Mesa anterior le cambió el cliente'], [t({ clientes: ['a', 'b'] }), [], false, 'una Mesa anterior se lo quitó'], [t({ cliente: 'a', personal: true }), ['a'], false, 'una Mesa anterior dio un cliente a una personal'],
      [t({ cliente: 'a', clientes: ['a'] }), ['a'], false, 'una lista de uno'], [t({ cliente: 'a', clientes: ['a', 'a', '', 7, 'b'] }), ['a', 'b'], false, 'una lista con restos'], [t({ cliente: 5 }), [], false, 'un cliente que no es un texto'], [t({ personal: 'sí' }), [], false, 'personal, solo true'],
      [{ tipo: 'sesion', clientes: ['b', 'a'], cliente: 'z' }, ['b', 'a'], false, 'una sesión'], [{ tipo: 'sesion', cliente: 'z' }, ['z'], false, 'una sesión de antes de la 4.24'], [{ tipo: 'sesion', clientes: [], personal: true }, [], false, 'una sesión nunca es personal'],
      [{ tipo: 'nota', cliente: 'a', clientes: ['a', 'b'] }, ['a'], false, 'una nota, uno'], [{ tipo: 'nota', personal: true }, [], false, 'una nota nunca es personal'], [null, [], false, 'nada']
    ]) igual([R.clientes(r), R.personal(r)], [cl, per], que);
    igual([R.quien(t({ cliente: 'b', clientes: ['b', 'a'] })), R.quien(t({ personal: true })), R.quien(t({}))], [['a', 'b'], 'personal', []], 'lo que se compara: el orden no cuenta');
    const pon = (r, q) => { const x = JSON.parse(json(r)); return json(R.poner(x, q)); };
    igual(pon(t({ cliente: 'a', visible: true }), ['a']), json(t({ cliente: 'a', visible: true })), 'el mismo cliente toca el registro');
    igual(pon(t({ cliente: 'a', visible: true }), ['a', 'b']), json(t({ cliente: 'a', clientes: ['a', 'b'] })), 'añadir otro no cierra el ojo');
    igual(pon(t({ cliente: 'a', clientes: ['a', 'b'], visible: true }), ['b', 'a']), json(t({ cliente: 'b', clientes: ['b', 'a'], visible: true })), 'los mismos en otro orden cierran el ojo');
    igual(pon(t({ cliente: 'a', clientes: ['a', 'b'], visible: true }), ['b']), json(t({ cliente: 'b' })), 'quitar uno');
    igual(pon(t({ cliente: 'a', clientes: ['a', 'b'], visible: true }), 'personal'), json(t({ personal: true })), 'personal, con restos de sus clientes');
    igual(pon(t({ personal: true }), ['a']), json(t({ cliente: 'a' })), 'de personal a un cliente'); igual(pon(t({ personal: true }), []), json(t({})), 'de personal a trabajo'); igual(pon({ tipo: 'nota', cliente: 'a' }, ['b', 'a']), json({ tipo: 'nota', cliente: 'b' }), 'una nota con dos');
    igual(json(R.cambiar(t({ cliente: 'a', clientes: ['a', 'b'], visible: true }), 'a', 'z')), json(t({ cliente: 'z', clientes: ['z', 'b'], visible: true })), 'un cliente en el sitio de otro');
  });

  prueba('SF21', 'Crear y cambiar de quién es (D-834, D-837), por la API: personal, de un cliente o de varios; marcar, mover, la hora, borrar y ⌘Z las devuelven enteras, cada cambio un paso; quien pone un solo cliente la deja solo con él; lo que no vale no escribe; un cliente que no existe no entra', async () => {
    await sgMac(async () => {
      const { p, u, d } = await sgTres(), P = M.personal, rec = async x => { const { at, ...r } = await sgT(x.id); return r; };
      igual([p.personal, 'cliente' in p, 'clientes' in p, u.cliente, 'clientes' in u, 'personal' in u, d.cliente, d.clientes], [true, false, false, CLIENTE, false, false, CLIENTE, [CLIENTE, 'sf-zeta']], 'lo que se guarda');
      igual((await P.tarea({ txt: 'SG rara', clientes: ['no-existe', 'sf-zeta'] })).cliente, 'sf-zeta', 'uno que no existe'); igual('cliente' in (await P.tarea({ txt: 'SG rara 2', clientes: ['no-existe'] })), false, 'ninguno existe');
      igual((await P.tarea({ tipo: 'nota', txt: 'SG nota', personal: true, clientes: [CLIENTE, 'sf-zeta'], cliente: 'sf-zeta' })).cliente, 'sf-zeta', 'una nota, con su cliente de siempre');
      for (const x of [p, u, d]) {
        const a = await rec(x), paso = async (f, que, mira) => { ok(await f(), que); const r = await rec(x); ok(mira(r), `${que}: ${json(r)}`); igual(sgQ(r), sgQ(a), que + ' cambia de quién es'); await P.deshacer(); igual(await rec(x), a, `⌘Z de «${que}»`); };
        await paso(() => P.hecha(x.id), 'marcar', r => !!r.hecha); await paso(async () => (await P.editar(x.id, 'fecha', '2026-11-20')).ok, 'mover', r => r.fecha === '2026-11-20');
        await paso(async () => (await P.editar(x.id, 'hora', '17:30')).ok, 'la hora', r => r.hora === '17:30'); await paso(async () => (await P.editar(x.id, 'fin', '2026-11-09')).ok, 'el fin', r => r.fin.fecha === '2026-11-09');
        ok(await P.borrar(x.id), 'borrar'); igual(await sgT(x.id), undefined, 'sigue'); await P.deshacer(); igual(await rec(x), a, '⌘Z de borrarla');
        await P.rehacer(); igual(await sgT(x.id), undefined, 'rehacer'); ok(await P.devolver(a), 'devolver'); igual(await rec(x), a, 'devuelta');
      }
      const q = async id => { const r = await sgT(id); return [r.cliente || '', r.clientes || null, !!r.personal]; };
      ok((await P.editar(u.id, 'clientes', ['sf-zeta', CLIENTE])).ok, 'dos'); igual(await q(u.id), ['sf-zeta', ['sf-zeta', CLIENTE], false], 'en el orden elegido'); ok((await P.editar(u.id, 'cliente', 'sf-largo')).ok, 'uno solo'); igual(await q(u.id), ['sf-largo', null, false], 'quien pone uno, la deja con ese');
      ok((await P.editar(u.id, 'personal', true)).ok, 'personal'); igual(await q(u.id), ['', null, true], 'personal'); ok((await P.editar(u.id, 'cliente', '')).ok, 'sin cliente'); igual(await q(u.id), ['', null, true], 'quitarle el cliente a una personal la pasa a trabajo');
      ok((await P.editar(u.id, 'personal', false)).ok, 'de trabajo'); igual(await q(u.id), ['', null, false], 'de trabajo, sin cliente'); ok((await P.editar(d.id, 'personal', false)).ok, 'ya no lo era'); igual(await q(d.id), [CLIENTE, [CLIENTE, 'sf-zeta'], false], '«no personal» le quita los clientes'); await P.editar(u.id, 'personal', true); ok((await P.editar(u.id, 'clientes', [])).ok, 'ninguno'); igual(await q(u.id), ['', null, false], 'de trabajo sin cliente');
      igual([(await P.campo(d.id, 'clientes')).v, (await P.campo(d.id, 'personal')).v, (await P.campo(d.id, 'cliente')).v, (await P.campo(p.id, 'clientes')).v, (await P.campo(p.id, 'cliente')).v, (await P.campo(u.id, 'cliente')).v, (await P.campo(u.id, 'hora')).v], [[CLIENTE, 'sf-zeta'].sort(), [CLIENTE, 'sf-zeta'].sort(), [CLIENTE, 'sf-zeta'].sort(), 'personal', 'personal', '', ''], 'lo que hay en cada campo');
      const antes = await rec(d), sinF = await P.tarea({ txt: 'SG sin fecha' });
      for (const [id, c, v, e] of [[d.id, 'clientes', [''], 'cliente no válido'], [d.id, 'clientes', [null], 'cliente no válido'], [d.id, 'clientes', ['no-existe'], 'cliente no válido'], [d.id, 'clientes', 'sf-zeta', 'cliente no válido'], [d.id, 'personal', 'sí', 'campo no válido'], [d.id, 'hora', '25:00', 'hora no válida'], [d.id, 'hora', '9:00', 'hora no válida'], [sinF.id, 'hora', '09:00', 'sin fecha no hay hora']]) igual(await P.editar(id, c, v), { error: e }, c + ' ' + json(v));
      igual(await rec(d), antes, 'lo no válido escribió'); await P.editar(d.id, 'hora', '09:15'); ok((await P.editar(d.id, 'hora', '')).ok && !('hora' in (await sgT(d.id))), 'quitar la hora');
      // una de las que ya tenía ya no está en la Mesa: se queda al cambiar las demás
      const v = await P.tarea({ txt: 'SG con uno que se va', clientes: ['sf-nada', CLIENTE] }); await M._test.borrarBandeja('sf-nada').catch(() => {}); await M.removeClient('sf-nada'); ok((await P.editar(v.id, 'clientes', ['sf-nada', CLIENTE, 'sf-zeta'])).ok, 'el que ya no está para el cambio'); igual((await sgT(v.id)).clientes, ['sf-nada', CLIENTE, 'sf-zeta'], 'se pierde el que ya no está');
    });
  });

  prueba('SF22', 'En Tareas del Mac (D-834): la de dos clientes, una sola fila con sus nombres con « · » (al día a propósito, D-877: debajo de su texto, sin avatares), sale en el filtro de cada uno y se marca una vez; la personal, sin cliente, con «Todos» y con «Personal» (D-872); igual en la Lista, Semana, Mes y «Hechas hoy», y en «Avisos» con « · » entre los nombres', async () => {
    await sgMac(async () => {
      const { p, u, d } = await sgTres(), T = M.personal._p, filas = () => qa('.pp-tareas .pp-tk[data-tid]').map(x => x.dataset.tid).sort(), fila = id => q(`.pp-tareas .pp-tk[data-tid="${id}"]`), avs = e => [...e.querySelectorAll('.pp-ava')].map(x => x.textContent.trim());
      T.st.plg.tareas = false; T.st.vista = 'lista'; T.st.tcli = null; T.pintar(); await hasta(() => fila(d.id), 3000, 'su fila');
      igual(filas(), sgIds([p, u, d]), 'una fila de cada'); igual([p, u, d].map(k => { const n = fila(k.id).querySelector('.pp-tqn'); return [avs(fila(k.id)).length, n && n.textContent, n && n.title]; }), [[0, null, null], [0, NOMBRE, NOMBRE], [0, SG_DOS, SG_DOS]], 'de quién dice cada fila');
      igual(qa('.pp-tcl [data-pp="tcli"]').map(b => b.dataset.c).sort(), ['', '#personal', CLIENTE, 'sf-zeta'].sort(), 'el filtro: cada cliente de las suyas, y «Personal»');
      for (const [c, l] of [[CLIENTE, [u, d]], ['sf-zeta', [d]], ['#personal', [p]], ['', [p, u, d]]]) { q(`.pp-tcl [data-pp="tcli"][data-c="${c}"]`).click(); await espera(60); igual(filas(), sgIds(l), 'con «' + c + '»'); }
      for (const v of ['semana', 'mes']) { if (v === 'mes') await M.personal.editar(p.id, 'fecha', '2026-11-12'); await M.personal.set({ vista: v }); await espera(60); const f = id => q(`.pt-v [data-tid="${id}"]`); ok(f(p.id) && f(d.id), 'faltan en ' + v); igual([!!f(p.id).querySelector('.pp-ava'), (f(d.id).querySelector('.pp-avn') || {}).title], [false, SG_DOS], 'de quién dice en ' + v); }   // al día a propósito (D-938): en Mes también, a la derecha de cada una
      await M.personal.editar(p.id, 'fecha', '2026-11-05'); await M.personal.set({ vista: 'lista' }); await espera(80); { const A = (await M.personal.datos({ avTareas: true })).items, c = id => (A.find(x => x.k && x.k.id === id) || {}).clientes; igual([c(d.id), c(u.id), c(p.id), qa('.pp-avisos [data-tid]').length], [[CLIENTE, 'sf-zeta'], [CLIENTE], [], 0], 'de quién son en los avisos del iPhone; en los del Mac, no salen (D-930)'); }
      fila(d.id).querySelector('.pp-ck').click(); await hasta(async () => (await sgT(d.id)).hecha, 3000, 'marcarla'); for (const c of [CLIENTE, 'sf-zeta']) { q(`.pp-tcl [data-pp="tcli"][data-c="${c}"]`)?.click(); await espera(60); const f = fila(d.id); ok(!f || f.classList.contains('hecha'), 'sigue por hacer en ' + c); } { const b = q('.pp-tcl [data-pp="tcli"][data-c=""]'); if (b) b.click(); await espera(60); }
      igual((await M.personal.hechasHoy()).filter(x => x.id === d.id).map(x => x.clientes), [[CLIENTE, 'sf-zeta']], '«Hechas hoy»');
    });
  });

  prueba('SF23', 'La tarjeta en grande de una tarea (D-834): leyendo, los nombres de sus clientes con « · »; escribiendo, también, en el botón que abre su lista, donde cada clic añade o quita (al día a propósito, D-871: antes, un desplegable de uno); la personal dice «Personal», «Listo» sin tocar nada no la cambia y «Trabajo» con uno la pasa a trabajo; con nombres largos, nada se sale', async () => {
    await sgMac(async () => {
      const { p, u, d } = await sgTres(), T = M.personal._p, abre = async (id, ed) => { T.cerrarCard(true); await espera(40); T.abrirCard(id, { ed }); await hasta(() => ppCard(), 3000, 'la tarjeta'); await espera(60); return ppCard(); };
      const lee = c => { const e = c.querySelector('[data-pp="lcli"]'); return [e.textContent, e.querySelectorAll('.pp-ava').length, e.classList.contains('vacio')]; }, dice = () => ppCard().querySelector('.pp-ccli').textContent, abreQ = async () => { ppCard().querySelector('.pp-ccli').click(); await hasta(() => dqPop(), 2000, 'su lista'); }, listo = async () => { await dqPulsa('listo'); await espera(120); };
      igual(lee(await abre(d.id)).slice(1), [2, false], 'leyendo, sus avatares'); ok(lee(ppCard())[0].endsWith(SG_DOS), 'leyendo: ' + lee(ppCard())[0]); igual(lee(await abre(p.id)), ['Personal', 0, false], 'una personal'); ok(lee(await abre(u.id))[0].endsWith(NOMBRE), 'la de uno');
      await abre(d.id, true); igual(dice(), SG_DOS, 'escribiendo, juntos');
      await abreQ(); igual(dqElegidos(), [CLIENTE, 'sf-zeta'], 'los que tiene, arriba'); await listo(); igual((await sgT(d.id)).clientes, [CLIENTE, 'sf-zeta'], '«Listo» sin tocar nada la cambia');
      await abreQ(); await dqMarca('', 'sf-largo'); await listo(); igual([(await sgT(d.id)).cliente, (await sgT(d.id)).clientes], ['sf-largo', undefined], 'elegir otro');
      await T.deshacer(); igual((await sgT(d.id)).clientes, [CLIENTE, 'sf-zeta'], '⌘Z');
      await abre(u.id, true); igual(dice(), NOMBRE, 'la de uno, como siempre');
      await abre(p.id, true); igual(dice(), 'Personal', 'una personal, escribiendo'); await abreQ(); await listo(); igual((await sgT(p.id)).personal, true, '«Listo» la cambia'); await abreQ(); await dqPulsa('s-trabajo'); await dqMarca('sf-zeta'); await listo(); igual([(await sgT(p.id)).cliente, 'personal' in (await sgT(p.id))], ['sf-zeta', false], 'elegir uno');
      // uno de los dos ya no está en la Mesa: leyendo y escribiendo se dice el que queda
      const v = await M.personal.tarea({ txt: 'SG con uno que se va', fecha: '2026-11-05', clientes: ['sf-nada', 'sf-zeta'] }); await M._test.borrarBandeja('sf-nada').catch(() => {}); const no = await M.removeClient('sf-nada'); ok(!M._in.CL.some(c => c.id === 'sf-nada'), 'no se borra: ' + no); await M.personal.render(); igual([lee(await abre(v.id))[1], lee(ppCard())[0].endsWith(SG_Z), /sin tareas/.test(lee(ppCard())[0])], [1, true, false], 'leyendo, sin el que se fue'); await abre(v.id, true); igual(dice(), SG_Z, 'escribiendo, sin el que se fue'); await M.addClient({ id: 'sf-nada', name: 'Cliente sin tareas' });
      const l = await M.personal.tarea({ txt: 'SG larga', fecha: '2026-11-05', clientes: ['sf-largo', CLIENTE, 'sf-zeta', 'sf-nada'] });
      for (const ed of [false, true]) { const c = await abre(l.id, ed), r = c.getBoundingClientRect(), malos = [...c.querySelectorAll('.pp-cm, .pp-cm *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > r.right + 1; }); ok(!malos.length && c.scrollWidth <= c.clientWidth + 1, `se sale de la tarjeta (${ed ? 'escribiendo' : 'leyendo'}): ` + malos.map(e => e.className).join(' ')); }
    });
  });

  prueba('SF24', 'Un esporádico y sus tareas compartidas (D-834): la de dos sale en la página de cada uno; el ojo la enseña a los dos y ninguno ve el nombre del otro, ni en «Vista cliente» ni en su web; añadir un cliente cierra el ojo; una personal nunca sale, aunque lleve el ojo puesto a mano; «Pasar a mensual» solo cambia su parte', async () => {
    let nuevo = null;
    await sgMac(async () => {
      try {
        const T = M.personal._p; await sgEsp('sg24a', 'Boda SG24'); await sgEsp('sg24b', 'Taller SG24');
        const d = await M.personal.tarea({ txt: 'Compartida SG24', fecha: '2026-11-12', clientes: ['sg24a', 'sg24b'] }), u = await M.personal.tarea({ txt: 'Solo de la boda SG24', fecha: '2026-11-13', cliente: 'sg24a' }), p = await M.personal.tarea({ txt: 'Personal SG24', fecha: '2026-11-12', personal: true }), m = await M.personal.tarea({ txt: 'Con un mensual SG24', fecha: '2026-11-14', clientes: ['sf-zeta', 'sg24b'] });
        const enPag = () => qa('.pp-ep-tn .pp-tk[data-tid]').map(x => x.dataset.tid).sort(), ojo = id => q(`.pp-ep-tn .pp-tk[data-tid="${id}"] [data-pp="tn-ojo"]`);
        await epAbre('sg24a'); await hasta(() => ojo(d.id), 3000, 'su ojo'); igual(enPag(), sgIds([d, u]), 'la página de la boda'); ojo(d.id).click(); await hasta(async () => (await sgT(d.id)).visible === true, 3000, 'el ojo'); await epAbre('sg24b'); await hasta(() => ojo(d.id), 3000, 'en la del taller'); igual([enPag(), ojo(d.id).getAttribute('aria-pressed')], [sgIds([d, m]), 'true'], 'la página del taller');
        ojo(m.id).click(); await hasta(async () => (await sgT(m.id)).visible === true, 3000, 'el ojo de la compartida con un mensual');
        await M._in.idbPut('tareas', p.id, { ...(await sgT(p.id)), visible: true }); await M.personal._p.cargarTK(true); T.TK.set(p.id, await sgT(p.id));
        const ve = async id => { await epAbre(id); q('.pp-ep-cab [data-pp="ep-vc"]').click(); const pg = await hasta(() => q('.pp-ep.vc'), 3000, 'su «Vista cliente»'); await espera(60); const r = [qa('.pp-ep.vc .pp-ep-vt .pp-ep-vx').map(x => x.textContent).sort(), pg.textContent]; q('.pp-ep.vc [data-pp="ep-vc"]').click(); await hasta(() => !q('.pp-ep.vc'), 3000, 'fuera'); return r; };
        const [a, ta] = await ve('sg24a'), [b, tb] = await ve('sg24b'); igual([a, b], [['Compartida SG24'], ['Compartida SG24', 'Con un mensual SG24']], 'lo que ve cada uno'); ok(!/Taller|Zeta|Personal SG24/.test(ta) && !/Boda|Zeta|Personal SG24/.test(tb), 'uno ve el nombre del otro');
        // su web: lo mismo, y ni una clave ni un nombre de otro
        const web = async id => { const P = await M.web.paquete({ key: 'cliente:' + id, client: id, slots: [], pins: [], contenido: true, esporadico: true }); ok(P && !P.error, 'su paquete: ' + json(P && P.error)); return P; }, wa = await web('sg24a'), wb = await web('sg24b');
        igual([wa.tareasNotas.map(x => x.texto), wb.tareasNotas.map(x => x.texto).sort()], [['Compartida SG24'], ['Compartida SG24', 'Con un mensual SG24']], 'lo que viaja'); igual([/sg24b|Taller|zeta|Personal SG24/i.test(json([wa.tareasNotas, wa.sesiones, wa.cliente])), /sg24a|Boda|zeta|Personal SG24/i.test(json([wb.tareasNotas, wb.sesiones, wb.cliente]))], [false, false], 'viaja algo de otro'); igual(Object.keys(wa.tareasNotas[0]).filter(k => /clientes|personal|cliente$/.test(k)), [], 'viaja de quién es');
        // el ojo se cierra al añadir uno; el de siempre, al cambiar el cliente
        await M.personal.editar(d.id, 'clientes', ['sg24a', 'sg24b', 'sf-zeta']); igual('visible' in (await sgT(d.id)), false, 'añadir un cliente deja el ojo abierto'); await M.personal.editar(d.id, 'clientes', ['sg24a', 'sg24b']); await T.cambiar(d.id, x => { x.visible = true; return x; });
        // «Pasar a mensual»: dice las suyas y deja a los demás
        await epAbre('sg24a'); q('[data-pp="ep-mas"]').click(); (await hasta(() => qa('.pp-menu button[data-a]').find(x => x.dataset.a === 'pasar'), 2000, 'su menú')).click(); const det = await hasta(() => q('.detail[data-dlg="pp-pasar"]:not([hidden])'), 2000, 'su diálogo'); ok(/2 tareas/.test(det.textContent), 'lo que se lleva: ' + det.textContent); q('.detail [data-pp-pasar]').click();
        await hasta(() => M._in.CL.some(c => c.name === 'Boda SG24'), 4000, 'el mensual'); nuevo = M._in.CL.find(c => c.name === 'Boda SG24').id; await hasta(async () => (await sgT(d.id)).cliente === nuevo && (await sgT(u.id)).cliente === nuevo, 3000, 'el cliente nuevo en las dos'); const r = await sgT(d.id); igual([r.cliente, r.clientes, r.visible, (await sgT(u.id)).cliente, 'clientes' in (await sgT(u.id))], [nuevo, [nuevo, 'sg24b'], true, nuevo, false], 'solo su parte');
      } finally { if (nuevo) { await M._test.borrarBandeja(nuevo).catch(() => {}); await M.removeClient(nuevo).catch(() => {}); } }
    });
  });

  prueba('SF25', 'Los calendarios de un cliente (D-586, D-834): la de dos sale en el de cada uno, con la ventana de su día; una personal, en ninguno; en «Vista cliente», ninguna', async () => {
    await sgMac(async () => {
      paginaCerrada(); const dia = '2026-11-18', { p, u, d } = await sgTres(dia), o = await M.personal.tarea({ txt: 'SG de otros dos', fecha: dia, clientes: ['sf-zeta', 'sf-largo'] }), v = await M.personal.tarea({ txt: 'SG de varios días', fecha: '2026-11-16', clientes: ['sf-zeta', CLIENTE] }); await M.personal.editar(v.id, 'fin', '2026-11-17'); W.document.dispatchEvent(new W.CustomEvent('mesa-tareas'));
      const ve = () => [...new Set(qa('.side > .cal [data-tk]').map(c => c.dataset.tk))].sort(); await hasta(() => ve().length, 3000, 'sus chips'); await espera(120); igual(ve(), sgIds([u, d, v]), 'el calendario del tablero');
      await geAbre(q(`.side > .cal .cday[data-day="${dia}"]`)); const f = dvFilas(); ok(f.length === 2 && !/personal|otros/.test(f.join()), 'la ventana del día: ' + f.join(' | ')); dvTecla('Escape'); await hasta(() => !M.diaVentana.abierta(), 3000, 'cerrar la ventana');
      await vistaCliente(true); try { await espera(120); ok(!q('.side > .cal [data-tk]') && !/SG /.test(q('.side > .cal').textContent), 'sale en «Vista cliente»'); } finally { await vistaCliente(false); }
      await paginaAbierta(); await sgEsp('sg25a', 'Boda SG25'); const e = await M.personal.tarea({ txt: 'SG de la boda y otro', fecha: dia, clientes: [CLIENTE, 'sg25a'] }); await M.personal.render(); await epAbre('sg25a'); await hasta(() => qa('.pp-ep .cal [data-tk]').length, 3000, 'el del esporádico'); igual([...new Set(qa('.pp-ep .cal [data-tk]').map(c => c.dataset.tk))], [e.id], 'el calendario del esporádico');
    });
  });

  prueba('SF26', 'Los avisos y «Inicio» (D-834): el aviso de una de dos clientes dice sus nombres con « · » y suena una vez; el de una personal, sin ningún nombre; en «Inicio», la de dos cuenta en la fila de cada uno y la personal en ninguna; un cliente en pausa no la esconde si el otro la ve', async () => {
    await sgMac(async () => {
      const { p, u, d } = await sgTres('2026-11-05'); for (const x of [p, u, d]) await M.personal.editar(x.id, 'hora', '18:00'); ok((await M.avisos.tipo('tar', { on: true, cuando: ['1h'] })).ok, 'las tareas, encendidas');
      const av = async () => (await M.avisos.lista()).avisos.filter(a => a.tipo === 'tar').map(a => [a.k.split('|')[1], a.cuerpo]).sort(); igual(await av(), [[p.id, ''], [u.id, NOMBRE], [d.id, SG_DOS]].sort(), 'lo que dice cada aviso');
      const ini = async () => { const R = await M.personal.datos({}), U = R.urgencia(); return [CLIENTE, 'sf-zeta', 'sf-largo'].map(id => { const x = U.find(y => y.id === id); return x && x.motivo ? x.motivo.txt : ''; }); }; const i = await ini(); ok(/^SG de /.test(i[0]) && i[1] === 'SG de dos' && !i[2], '«Inicio»: ' + json(i)); ok(!json(await M.personal.datos({}).then(R => R.urgencia())).includes('SG personal'), 'una personal, en la fila de un cliente');
      ok(!(await M.estadoCliente('sf-zeta', 'pausa')).error, 'en pausa'); igual((await av()).find(x => x[0] === d.id), [d.id, SG_DOS], 'en pausa uno, el otro la ve'); await M.personal.editar(d.id, 'clientes', ['sf-zeta']); ok(!(await av()).some(x => x[0] === d.id), 'solo del que está en pausa, avisa');
    });
  });

  prueba('SF27', '«Exportar» v38 e IndexedDB 43 (D-836, criterio de D-060): exportar, borrar e importar devuelve las tres iguales; un archivo v37 entra como siempre; una «personal» mal escrita se rechaza; una Mesa anterior no abre esta base; en «Exportar todo», la de dos va en el archivo de cada cliente y la personal solo en el general', async () => {
    await sgMac(async () => {
      const { p, u, d } = await sgTres(), los = async () => [await sgT(p.id), await sgT(u.id), await sgT(d.id)], antes = await los(), D0 = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()); igual([D0.v, M._in.xfer.IDB], [39, 44], 'las versiones'); /* al día a propósito (D-858) */
      await sinTareas(); let r = await M.importData(D0, { confirm: false }); ok(r && !r.error, 'importar: ' + json(r)); igual(await los(), antes, 'la vuelta no es la ida');
      const v37 = JSON.parse(json(D0)); v37.v = 37; v37.tareas = v37.tareas.filter(t => t.id === u.id); await sinTareas(); r = await M.importData(v37, { confirm: false }); ok(r && !r.error, 'un v37 no entra: ' + json(r)); igual(await sgT(u.id), antes[1], 'la de un v37');
      for (const [k, v] of [['personal', 'sí'], ['personal', 1], ['clientes', 'sf-zeta'], ['clientes', [CLIENTE, 7]]]) { const m = JSON.parse(json(D0)); m.tareas.find(t => t.id === d.id)[k] = v; r = await M.importData(m, { confirm: false }); ok(r && /dañado/.test(r.error || ''), `entra ${k}: ${json(v)}`); }
      const v = await new Promise(res => { const o = W.indexedDB.open('mesa-feed', 42); o.onsuccess = () => { o.result.close(); res('abrió'); }; o.onerror = () => res(o.error && o.error.name); }); igual(v, 'VersionError', 'una Mesa con IndexedDB 42 abre esta base');
      r = await M.importData(D0, { confirm: false }); ok(r && !r.error, json(r)); const en = {}; for (const a of await cpExportar()) { const es = await cpTar(a.blob), k = a.name.replace(/^mesa-copia-\d{4}-\d{2}-\d{2}-\d{4}-/, '').replace(/\.tar$/, ''); en[k] = cpJson(es[1].datos).almacenes.tareas.map(x => x[0]).sort(); }
      igual([en[CLIENTE], en['sf-zeta'], en['sf-nada'] || [], en.general], [sgIds([u, d]), [d.id], [], [p.id]], 'dónde va cada una');
    });
  });

  // las tres en la cara del iPhone, con sus clientes en la Mesa y en su nube
  const sgT3 = () => [{ id: 'tksg0personal', txt: 'SG personal', fecha: '2026-11-05', personal: true }, { id: 'tksg0deuno', txt: 'SG de uno', fecha: '2026-11-05', cliente: CLIENTE }, { id: 'tksg0dedos', txt: 'SG de dos', fecha: '2026-11-05', cliente: CLIENTE, clientes: [CLIENTE, 'sf-zeta'] }];
  const sgFila = id => W.document.querySelector(`#movil main .tarea [data-a="tver"][data-id="${id}"]`), sgCn = id => [...sgFila(id).closest('.tarea').querySelectorAll('.cn > span:last-child')].map(mvTxt);
  const sgCola = () => JSON.parse(W.localStorage.getItem('mesa-movil-ops14') || '[]'), sgOtras = () => Object.keys(W.localStorage).filter(k => /^mesa-movil-ops/.test(k) && k !== 'mesa-movil-ops14' && JSON.parse(W.localStorage.getItem(k) || '[]').length);

  prueba('SF28', 'Las operaciones nuevas en el núcleo del iPhone (D-837): la hora, los clientes, «personal» y crear; con lo visto, y si no es lo que hay, se pregunta y no se escribe; `tareaCrear` lleva hora y clientes, sirve también sin cliente y no crea dos veces; lo que no vale lo dice; un cliente que ya no está no pierde la tarea', async () => {
    await sfCon(sgT3(), async () => {
      const op = (slot, campo, valor, visto, o = {}) => xfAplica({ slot, campo, valor, ...(visto === undefined ? {} : { visto }), ...o }), ve = async (slot, campo) => (await M._in.movil.valor({ slot, campo })).v, D = 'tksg0dedos', P = 'tksg0personal', U = 'tksg0deuno', dos = [CLIENTE, 'sf-zeta'].sort();
      igual([await ve(D, 'tareaClientes'), await ve(D, 'tareaPersonal'), await ve(D, 'tareaCliente'), await ve(P, 'tareaClientes'), await ve(P, 'tareaCliente'), await ve(U, 'tareaClientes'), await ve(U, 'tareaCliente'), await ve(U, 'tareaHora')], [dos, dos, dos, 'personal', 'personal', [CLIENTE], CLIENTE, ''], 'lo visto');
      // la hora
      let r = await op(U, 'tareaHora', '09:30', ''); ok(r.ok, json(r)); igual((await sgT(U)).hora, '09:30', 'la hora'); r = await op(U, 'tareaHora', '10:00', '08:00'); igual(r.choque && r.choque.ahora, '09:30', 'otra hora allí, sin preguntar: ' + json(r)); igual((await sgT(U)).hora, '09:30', 'el choque escribió'); r = await op(U, 'tareaHora', '09:30', '08:00'); ok(r.ok && !r.choque, 'la misma hora pregunta: ' + json(r)); r = await op(U, 'tareaHora', '', '09:30'); ok(r.ok && !('hora' in (await sgT(U))), 'quitarla: ' + json(r));
      for (const v of ['24:00', '9:30', 7]) { r = await op(U, 'tareaHora', v, ''); ok(r && r.error, 'entra la hora ' + json(v) + ': ' + json(r)); } ok(!('hora' in (await sgT(U))), 'una hora que no vale escribió');
      // de quién es
      r = await op(U, 'tareaClientes', ['sf-zeta', CLIENTE], [CLIENTE]); ok(r.ok, json(r)); igual((await sgT(U)).clientes, ['sf-zeta', CLIENTE], 'dos'); r = await op(U, 'tareaClientes', [CLIENTE, 'sf-zeta'], [CLIENTE]); ok(r.ok && !r.choque, 'los mismos en otro orden preguntan: ' + json(r)); r = await op(U, 'tareaClientes', ['sf-largo'], [CLIENTE]); igual(r.choque && r.choque.ahora, dos, 'otros allí, sin preguntar: ' + json(r)); r = await op(U, 'tareaCliente', 'sf-largo', CLIENTE); igual(r.choque && r.choque.ahora, dos, 'uno solo sobre dos, sin preguntar: ' + json(r)); igual((await sgT(U)).clientes, ['sf-zeta', CLIENTE], 'un choque escribió');
      r = await op(U, 'tareaCliente', 'sf-largo', CLIENTE, { forzar: true }); ok(r.ok, json(r)); igual([(await sgT(U)).cliente, (await sgT(U)).clientes], ['sf-largo', undefined], '«Usar lo mío»'); r = await op(U, 'tareaPersonal', true, ['sf-largo']); ok(r.ok, json(r)); igual([(await sgT(U)).personal, 'cliente' in (await sgT(U))], [true, false], 'personal'); r = await op(U, 'tareaPersonal', false, 'personal'); ok(r.ok && !('personal' in (await sgT(U))), 'de trabajo: ' + json(r)); r = await op(U, 'tareaClientes', [], []); ok(r.ok, json(r)); r = await op(U, 'tareaClientes', ['no-existe'], []); igual(r.error, 'cliente no válido', 'uno que no existe');
      igual([(await op(D, 'tareaPersonal', true)).error, (await op('tkno0existe', 'tareaHora', '09:00', '')).error], ['sin lo visto', 'no existe'], 'sin lo visto o sin tarea');
      // crear
      const crea = v => xfAplica({ campo: 'tareaCrear', valor: v }), n0 = (await M._in.idbAll('tareas')).length; r = await crea({ id: 'tksg28nueva', txt: '  SG28 con\nhora ', fecha: '2026-11-06', hora: '18:15', clientes: ['sf-zeta', CLIENTE] }); ok(r.ok, json(r)); { const { creada, at, ...x } = await sgT('tksg28nueva'); igual(x, { id: 'tksg28nueva', tipo: 'tarea', txt: 'SG28 con hora', fecha: '2026-11-06', hora: '18:15', cliente: 'sf-zeta', clientes: ['sf-zeta', CLIENTE] }, 'lo creado'); }
      r = await crea({ id: 'tksg28nueva', txt: 'SG28 otra vez', fecha: '2026-11-07' }); ok(r.ok && r.ya, 'dos veces: ' + json(r)); igual((await sgT('tksg28nueva')).txt, 'SG28 con hora', 'la pisa'); ok((await crea({ id: 'tksg28perso', txt: 'SG28 personal', personal: true, clientes: [CLIENTE] })).ok && (await crea({ id: 'tksg28suelta', txt: 'SG28 suelta' })).ok, 'personal y suelta'); igual([sgQ(await sgT('tksg28perso')), sgQ(await sgT('tksg28suelta'))], ['personal', []], 'de quién son');
      r = await crea({ id: 'tksg28falta', txt: 'SG28 sin uno', clientes: ['no-existe', 'sf-zeta'] }); ok(r.ok && /uno de sus clientes/.test((r.avisos || []).join()), 'no dice que falta uno: ' + json(r)); igual(sgQ(await sgT('tksg28falta')), ['sf-zeta'], 'sin el que falta'); r = await crea({ id: 'tksg28solo', txt: 'SG28 sin su cliente', clientes: ['no-existe'] }); ok(r.ok && /sin su cliente/.test((r.avisos || []).join()), 'no lo dice: ' + json(r)); igual((await M._in.idbAll('tareas')).length, n0 + 5, 'cuántas');
      for (const [v, e] of [[{ id: 'malo', txt: 'x' }, 'id de tarea no válido'], [{ id: 'tkABCDEF', txt: 'x' }, 'id de tarea no válido'], [{ txt: 'x' }, 'id de tarea no válido'], [{ id: 'tksg28mala', txt: ' ' }, 'una tarea necesita un texto'], [{ id: 'tksg28mala', txt: 'x', fecha: '2026-13-01' }, 'fecha no válida'], [{ id: 'tksg28mala', txt: 'x', fecha: '2026-11-06', hora: '25:00' }, 'hora no válida'], [{ id: 'tksg28mala', txt: 'x', hora: '09:00' }, 'sin fecha no hay hora'], [{ id: 'tksg28mala', txt: 'x', clientes: 'sf-zeta' }, 'cliente no válido'], [{ id: 'tksg28mala', txt: 'x', clientes: ['sf-zeta', null] }, 'cliente no válido'], [{ id: 'tksg28mala', txt: 'x', personal: 'sí' }, 'campo no válido']]) igual((await crea(v)).error, e, json(v)); igual([await sgT('tksg28mala'), (await M._in.idbAll('tareas')).length], [undefined, n0 + 5], 'lo que no vale escribió');
    });
  });

  prueba('SF29', 'En Tareas del iPhone (D-834): la de dos clientes, una fila con sus nombres con « · », en el filtro de cada uno y se marca una vez; la personal, sin cliente y solo con «Todos»; su hoja dice los dos y la rueda los lleva marcados, cada uno en su sitio (D-863); la de una personal, «Personal», sin rueda (D-862); a 320 px y con nombres largos, nada se sale', async () => {
    await sfCon([...sgT3(), { id: 'tksg0larga', txt: 'SG larga con un texto que ocupa más de una línea en el teléfono', fecha: '2026-11-05', cliente: 'sf-largo', clientes: ['sf-largo', CLIENTE, 'sf-zeta'] }], async () => {
      igual([sgCn('tksg0personal'), sgCn('tksg0deuno'), sgCn('tksg0dedos')], [[], [NOMBRE], [SG_DOS]], 'de quién dice cada fila'); igual(sfVe().length, 4, 'una fila de cada');
      for (const w of [375, 320]) { await W.document.fonts.ready; const f = W.frameElement, w0 = f && f.style.width; if (f) f.style.width = w + 'px'; await espera(120); const r = W.document.documentElement; ok(r.scrollWidth <= W.innerWidth, `a ${w} se sale de lado`); const c = sgFila('tksg0larga').closest('.tarea'), b = c.getBoundingClientRect(), malos = [...c.querySelectorAll('.cn, .cn *')].filter(e => e.getBoundingClientRect().right > b.right + 1); ok(!malos.length, `a ${w}, un nombre se sale de su fila`); if (f) f.style.width = w0; await espera(80); }
      for (const [q, l] of [[NOMBRE, ['SG de dos', 'SG de uno', 'SG larga con un texto que ocupa más de una línea en el teléfono']], ['Zeta Estudio', ['SG de dos', 'SG larga con un texto que ocupa más de una línea en el teléfono']], ['Todos', null]]) { await sfElige(q); igual(l ? sfVe() : sfVe().length, l || 4, 'con «' + q + '»'); }
      await ruTarea('tksg0dedos'); igual(ruFila('ed'), SG_DOS, 'su hoja'); await ruAbre('ed'); igual([ruVe(), ruTx(ruOps()[0]), ruMarcas().sort(), ruOps().length], [NOMBRE, 'Sin cliente', [NOMBRE, SG_Z].sort(), M._in.CL.length + 1], 'la rueda'); await ruGira(SF_L); igual(ruFila('ed'), SG_DOS, 'girar los cambia'); ruEsc(); await ruCierra('Esc');
      await ruTarea('tksg0personal'); igual(ruFila('ed'), 'Personal', 'la hoja de una personal'); clicCara('#movil .hoja [data-ed-abre="cliente"]'); await hasta(() => W.document.querySelector('#movil .hoja [data-dq="personal"]'), 3000, 'sus opciones'); igual([!!ruCol(), W.document.querySelector('#movil .hoja [data-dq="personal"]').getAttribute('aria-checked')], [false, 'true'], 'abierta'); ruEsc(); await ruCierra('Esc');
      const esc = contarEscrituras(); W.document.querySelector('#movil main [data-a="tck"][data-id="tksg0dedos"], #movil main [data-id="tksg0dedos"][role="checkbox"], #movil main input[data-id="tksg0dedos"]').click(); await hasta(async () => (await sgT('tksg0dedos')).hecha, 6000, 'marcarla'); await hasta(() => !M.movil._ST.guardando, 6000, 'que acabe'); igual(esc.de.filter(x => x === 'put tareas').length, 1, 'se escribe más de una vez: ' + esc.de.join(', ')); igual([(await sgT('tksg0dedos')).clientes, (await sgT('tksg0deuno')).hecha], [[CLIENTE, 'sf-zeta'], undefined], 'marca otra cosa');
    });
  });

  prueba('SF30', 'Cambiar de quién es desde la hoja del iPhone (D-837, D-839): en la de dos o en la personal va en su cola nueva y en la de uno, en la de siempre; sin red espera ahí, «Sin subir» dice qué es y se sube una vez; si el Mac la cambió, pregunta con los nombres de los dos y «Usar lo mío» manda; guardar sin tocar el cliente no lo cambia', async () => {
    await sfCon(sgT3(), async C => {
      const guarda = async () => { clicCara('#movil .hoja [data-ed-a="guardar"]'); await espera(60); }, cambia = async (id, a) => { await ruTarea(id); clicCara('#movil .hoja [data-ed-abre="cliente"]'); await espera(60); if (!ruCol()) clicCara('#movil .hoja [data-dq="trabajo"]'); await hasta(ruCol, 2500, 'la rueda'); await espera(60); await ruSolo(a); clicCara('#movil .hoja [data-ed-abre="cliente"]'); await espera(80); await guarda(); }, quieto = () => hasta(() => !M.movil._ST.guardando, 15000, 'que acabe');
      { await ruTarea('tksg0dedos'); const t = W.document.querySelector('#movil .hoja [data-ed="txt"]'); t.focus(); t.value = 'SG de dos bis'; t.dispatchEvent(new W.Event('input', { bubbles: true })); await guarda(); await hasta(async () => (await sgT('tksg0dedos')).txt === 'SG de dos bis', 15000, 'su texto'); await quieto(); igual([(await sgT('tksg0dedos')).clientes, sgCola().length], [[CLIENTE, 'sf-zeta'], 0], 'guardar otra cosa le cambia los clientes'); await M.personal.editar('tksg0dedos', 'txt', 'SG de dos').catch(() => {}); const x = await sgT('tksg0dedos'); C.sv.escribirMac('tareas', x.id, { ...x, txt: 'SG de dos', at: new Date(M._in.ahora() + 1000).toISOString() }); await M.movil.releer(); await C.n.mirar(); await hasta(async () => (await sgT('tksg0dedos')).txt === 'SG de dos', 6000, 'su texto de antes'); await espera(80); }
      C.corte.red = false; await cambia('tksg0dedos', SG_Z); await quieto(); igual([sgCola().map(o => [o.campo, o.valor, o.visto]), sgOtras()], [[['tareaClientes', ['sf-zeta'], [CLIENTE, 'sf-zeta'].sort()]], []], 'en su cola y solo en ella'); igual((await sgT('tksg0dedos')).clientes, [CLIENTE, 'sf-zeta'], 'escribió sin red');
      await hasta(() => /1 sin subir/.test(W.document.getElementById('movil').innerText), 6000, '«1 sin subir»'); C.corte.red = true; (await hasta(() => W.document.querySelector('#movil [data-a="sinsubir"]'), 4000, 'su botón')).click(); { const h = await hojaCara('[data-sub]', '«Sin subir»'), t = sp(h.innerText).replace(/\s+/g, ' '); ok(/Cliente · SG de dos/.test(t) && /Zeta Estudio/.test(t), 'no dice qué quedó: ' + t); await espera(420); h.querySelector('[data-sub]').click(); }
      await hasta(async () => !(await sgT('tksg0dedos')).clientes, 15000, 'al volver la red'); await quieto(); igual([(await sgT('tksg0dedos')).cliente, sgCola().length], ['sf-zeta', 0], 'subida');
      await cambia('tksg0deuno', 'Cliente sin tareas'); await hasta(async () => (await sgT('tksg0deuno')).cliente === 'sf-nada', 15000, 'la de uno'); await quieto(); await cambia('tksg0personal', SG_Z); await hasta(async () => (await sgT('tksg0personal')).cliente === 'sf-zeta', 15000, 'la personal'); await quieto(); igual('personal' in (await sgT('tksg0personal')), false, 'sigue siendo personal');
      // el Mac la cambió mientras la hoja estaba abierta
      await M.movil.releer(); await espera(80); await ruTarea('tksg0deuno'); await ruAbre('ed'); await ruSolo(SF_L); { const x = await sgT('tksg0deuno'); C.sv.escribirMac('tareas', x.id, { ...x, cliente: CLIENTE, clientes: [CLIENTE, 'sf-zeta'], at: new Date(M._in.ahora() + 2000).toISOString() }); } clicCara('#movil .hoja [data-a2="listo"], #movil .hoja [data-ed-abre="cliente"]'); await espera(80); await guarda();
      const h = await hojaCara('[data-r="mio"]', 'la pregunta'), t = sp(h.innerText).replace(/\s+/g, ' '); ok(t.includes('Lo tuyo ' + SF_L) && (t.includes('En la Mesa ' + SG_DOS) || t.includes(`En la Mesa ${SG_Z} · ${NOMBRE}`)), 'no se distinguen: ' + t); await espera(420); h.querySelector('[data-r="mio"]').click(); await hasta(async () => (await sgT('tksg0deuno')).cliente === 'sf-largo', 15000, '«Usar lo mío»'); await quieto(); igual((await sgT('tksg0deuno')).clientes, undefined, 'se queda con otros');
    });
  });

  prueba('SF31', 'La cola nueva (D-837): lo que dejan ahí la hora y crear lo cuenta «Sin subir», dice qué es y se sube una vez, también con dos toques; una Mesa anterior no las lee (van en `mesa-movil-ops14` y en ninguna otra); mientras se guarda, la nueva ya se ve en su sitio, con su hora', async () => {
    await sfCon(sgT3(), async C => {
      const at = Date.now(), OPS = [{ id: 'opsg31a', slot: '', campo: 'tareaCrear', valor: { id: 'tksg31nueva', txt: 'SG31 nueva', fecha: '2026-11-05', hora: '19:45', clientes: [CLIENTE, 'sf-zeta'] }, nombre: 'SG31 nueva', at, estado: 'quedo' }, { id: 'opsg31b', slot: 'tksg0deuno', campo: 'tareaHora', valor: '08:15', visto: '', nombre: 'SG de uno', at: at + 1, estado: 'quedo' }];
      C.corte.red = false; W.localStorage.setItem('mesa-movil-ops14', JSON.stringify(OPS)); W.document.querySelector('#movil main [data-id="tksg0personal"][role="checkbox"], #movil main input[data-id="tksg0personal"], #movil main [data-a="tck"][data-id="tksg0personal"]').click(); await hasta(() => !M.movil._ST.guardando, 15000, 'que lo deje');
      igual(sgCola().map(o => o.campo), ['tareaCrear', 'tareaHora'], 'su cola'); await hasta(() => /3 sin subir/.test(W.document.getElementById('movil').innerText), 6000, 'las tres, contadas'); C.corte.red = true;
      const abre = async () => { (await hasta(() => W.document.querySelector('#movil [data-a="sinsubir"]'), 4000, 'su botón')).click(); const h = await hojaCara('[data-sub]', '«Sin subir»'); await espera(420); return h; }; let h = await abre(), t = sp(h.innerText).replace(/\s+/g, ' '); ok(/Nueva · SG31 nueva Tarea: SG31 nueva/.test(t) && /Hora · SG de uno (A las )?08:15/.test(t), 'no dice qué quedó: ' + t);
      const b = h.querySelector('[data-sub="opsg31a"]'); b.click(); b.click(); await hasta(async () => await sgT('tksg31nueva'), 15000, 'crearla'); await hasta(() => !M.movil._ST.guardando, 15000, 'que acabe'); igual([(await tareaDe('SG31 nueva')).length, (await sgT('tksg31nueva')).hora, (await sgT('tksg31nueva')).clientes], [1, '19:45', [CLIENTE, 'sf-zeta']], 'una vez, entera');
      if (!ruHoja()) h = await abre(); else h = ruHoja(); (h.querySelector('[data-sub="opsg31b"]') || (await abre()).querySelector('[data-sub="opsg31b"]')).click(); await hasta(async () => (await sgT('tksg0deuno')).hora === '08:15', 15000, 'la hora'); await hasta(() => !M.movil._ST.guardando, 15000, 'que acabe'); igual(sgCola().length, 0, 'queda algo');
      // dos cambios seguidos de quién es, cada uno con su operación: el segundo no pregunta por lo que acaba de escribir el primero
      const op2 = (o, k) => W.localStorage.setItem(k, JSON.stringify([{ slot: 'tksg0dedos', nombre: 'SG de dos', estado: 'nueva', ...o }])); op2({ id: 'opsg31c', campo: 'tareaClientes', valor: ['sf-zeta'], visto: [CLIENTE, 'sf-zeta'].sort(), at: Date.now() }, 'mesa-movil-ops14'); op2({ id: 'opsg31d', campo: 'tareaCliente', valor: 'sf-largo', visto: CLIENTE, at: Date.now() + 1 }, 'mesa-movil-ops2');
      { const l = JSON.parse(W.localStorage.getItem('mesa-movil-ops14')); l.push({ id: 'opsg31e', slot: '', campo: 'tareaCrear', valor: { id: 'tksg31otra', txt: 'SG31 otra', fecha: '2026-11-05', hora: '20:15', personal: true }, nombre: 'SG31 otra', at: Date.now() + 2, estado: 'nueva' }); l.push({ id: 'opsg31g', slot: '', campo: 'tareaCrear', valor: { id: 'tksg31mala', txt: 'SG31 mala', hora: '20:15' }, nombre: 'SG31 mala', at: l[l.length - 1].at, estado: 'nueva' }); W.localStorage.setItem('mesa-movil-ops14', JSON.stringify(l));
        W.localStorage.setItem('mesa-movil-ops6', JSON.stringify([{ id: 'opsg31f', slot: 'tar|tksg31otra', campo: 'avisoCosa', valor: { cuando: ['1h'] }, visto: { cuando: null }, nombre: 'SG31 otra', tras: 'opsg31e', at: l[l.length - 1].at, estado: 'nueva' }, { id: 'opsg31h', slot: 'tar|tksg31mala', campo: 'avisoCosa', valor: { cuando: ['1h'] }, visto: { cuando: null }, nombre: 'SG31 mala', tras: 'opsg31g', at: l[l.length - 1].at, estado: 'nueva' }])); }   // su aviso, apuntado a la vez y en una cola que se lee antes: detrás de ella; el de una que no entra, tampoco C.corte.demora = 400; if (ruHoja()) { ruEsc(); await hasta(() => !ruHoja(), 3000, 'cerrar la hoja'); }
      W.document.querySelector('#movil main [data-id="tksg0deuno"][role="checkbox"], #movil main input[data-id="tksg0deuno"], #movil main [data-a="tck"][data-id="tksg0deuno"]').click(); { const nv = await hasta(() => [...W.document.querySelectorAll('#movil main .mv-nueva')].find(x => /SG31 otra/.test(x.textContent)), 4000, 'la nueva, mientras se guarda'); ok(/20:15/.test(nv.textContent) && /guardando/.test(nv.textContent), 'sin su hora: ' + nv.textContent); C.corte.demora = 0; } await hasta(() => !M.movil._ST.guardando && !sgCola().length && !W.localStorage.getItem('mesa-movil-ops2') && !W.localStorage.getItem('mesa-movil-ops6'), 15000, 'los dos seguidos'); igual([(await sgT('tksg31otra')).personal, (await sgT('tksg31otra')).hora], [true, '20:15'], 'la otra nueva'); igual([(await M._in.movil.valor({ campo: 'avisoCosa', slot: 'tar|tksg31otra' })).v, W.localStorage.getItem('mesa-movil-ops6')], [{ cuando: ['1h'] }, null], 'su aviso'); igual([(await sgT('tksg31mala')) || null, (await M._in.movil.valor({ campo: 'avisoCosa', slot: 'tar|tksg31mala' })).v], [null, { cuando: null }], 'el aviso de una tarea que no entró'); igual([(await sgT('tksg0dedos')).cliente, (await sgT('tksg0dedos')).clientes, !!W.document.querySelector('#movil .hoja.on [data-r="mio"]')], ['sf-largo', undefined, false], 'el segundo pregunta por lo suyo');
    });
  });

  prueba('SF32', 'Un texto que cambió en el Mac mientras se cambiaba en el iPhone se pregunta (D-840): hasta la 5.31 dos textos cualquiera se daban por iguales (a los ojos de una fecha, ninguno lo es) y el del iPhone pisaba al otro sin decir nada; igual con sus detalles, su cliente y el nombre de una sesión; lo mismo escrito en los dos sitios no pregunta, y las fechas, como siempre', async () => {
    await sfCon([{ id: 'tksg32a', txt: 'Lo que puso el Mac', fecha: '2026-11-05', cliente: CLIENTE, detalles: 'Detalles del Mac' }], async C => {
      await jzPone([{ id: 'sesg32', tipo: 'sesion', txt: 'Nombre del Mac', fecha: '2026-11-05', clientes: [CLIENTE], sesion: { clase: 'foto', apartados: [] } }]); await M.movil.releer();
      const antes = json([await sgT('tksg32a'), await sgT('sesg32')]), op = (campo, valor, visto, slot = 'tksg32a', o = {}) => xfAplica({ slot, campo, valor, visto, ...o });
      for (const [c, mio, vi, hay, slot] of [['tareaTexto', 'Lo que puse yo', 'Lo que había', 'Lo que puso el Mac'], ['tareaDetalles', 'Los míos', 'Los que había', 'Detalles del Mac'], ['tareaCliente', 'sf-largo', 'sf-zeta', CLIENTE], ['sesNombre', 'El mío', 'El que había', 'Nombre del Mac', 'sesg32'], ['tareaTexto', '2026-12-29 lo mío', '2026-12-27 lista A', 'Lo que puso el Mac'], ['tareaFecha', '2026-11-08', '2026-11-07', '2026-11-05']]) { const r = await op(c, mio, vi, slot); igual(r.choque && [r.choque.ahora, r.choque.valor], [hay, mio], `${c}: pisa lo del Mac sin preguntar: ${json(r)}`); }
      igual(json([await sgT('tksg32a'), await sgT('sesg32')]), antes, 'preguntar escribió'); { const x = await sgT('tksg32a'); await jzPone([{ ...x, txt: '2027-01-03: lista B' }]); const r2 = await op('tareaTexto', 'El mío', '2026-12-27: lista A'); igual(r2.choque && r2.choque.ahora, '2027-01-03: lista B', 'dos textos que empiezan por un día se dan por iguales: ' + json(r2)); await jzPone([x]); }
      let r = await op('tareaTexto', 'Lo que puso el Mac', 'Lo que había'); ok(r.ok && r.ya, 'lo mismo en los dos sitios pregunta: ' + json(r));
      // de punta a punta: la hoja abierta mientras el Mac cambia el texto
      await ruTarea('tksg32a'); const t = W.document.querySelector('#movil .hoja [data-ed="txt"]'); t.focus(); t.value = 'Lo que escribí yo'; t.dispatchEvent(new W.Event('input', { bubbles: true })); { const x = await sgT('tksg32a'); C.sv.escribirMac('tareas', x.id, { ...x, txt: 'Lo último del Mac', at: new Date(M._in.ahora() + 2000).toISOString() }); }
      clicCara('#movil .hoja [data-ed-a="guardar"]'); const h = await hojaCara('[data-r="mio"]', 'la pregunta'), tx = sp(h.innerText).replace(/\s+/g, ' '); ok(/Lo tuyo Lo que escribí yo/.test(tx) && /En la Mesa Lo último del Mac/.test(tx), 'no se distinguen: ' + tx); igual((await sgT('tksg32a')).txt, 'Lo último del Mac', 'pisa el texto del Mac'); await espera(420); h.querySelector('[data-r="mio"]').click(); await hasta(async () => (await sgT('tksg32a')).txt === 'Lo que escribí yo', 15000, '«Usar lo mío»'); await hasta(() => !M.movil._ST.guardando, 15000, 'que acabe');
    });
  });
  // ---- /sin-frontera · lote 2 ----

  // ---- sin-frontera · lote 4 ----
  // El buzón (D-846 a D-848): una Finanzas inventada deja peticiones delante del servidor de la prueba, y la Mesa de verdad las aplica.
  // Da la primera de cada cosa, en orden, y solo las que entiende esa versión, como el de verdad (tests/mesa-servidor.mjs, SF70)
  const shBuzon = sv => {
    const l = [], rpc0 = sv.rpc.bind(sv), no = (codigo, http) => ({ ok: false, error: { codigo, http }, epoca: 'e-mv' }), num = v => v.split('.').reduce((t, x) => t * 10000 + +x, 0), esperan = () => l.filter(p => p.estado === 'espera'), hace = p => (p.hace != null ? p.hace : Math.round((Date.now() - p.t) / 1000));
    const b = { l, llamadas: [], falla: null, avisos: 0, dejar: (id, op, o = {}) => { l.push({ id, op: JSON.parse(json(op)), desde: o.desde || M.version, hace: o.hace, t: Date.now(), estado: 'espera' }); }, de: id => l.find(p => p.id === id), estado: id => (l.find(p => p.id === id) || {}).estado };
    sv.rpc = async (fn, a) => {
      if (/^mesa_avisos/.test(fn)) { b.avisos++; return { ok: true, epoca: 'e-mv', version_minima: '0.0', hora: new Date().toISOString() }; }
      if (!/^mesa_buzon_/.test(fn)) return rpc0(fn, a);
      b.llamadas.push(fn); if (b.falla) throw b.falla; const base = { ok: true, epoca: 'e-mv', hora: new Date().toISOString() }, mia = sv.mac() === a.dispositivo;
      if (fn === 'mesa_buzon_ver') { const e = esperan(), versiones = {}, vs = new Set(); e.forEach(p => { if (!vs.has(p.op.slot)) { vs.add(p.op.slot); versiones[p.desde] = (versiones[p.desde] || 0) + 1; } }); return { ...base, cuantas: e.length, hace: e.length ? hace(e[0]) : null, versiones }; }
      if (!mia) return no('turno', 423);
      if (fn === 'mesa_buzon_tomar') { const v = new Set(), pr = esperan().filter(p => { const k = p.op.slot.replace(/^(pub|his|tar|ent|cmp|cob)\|/, ''); return !v.has(k) && v.add(k); }), si = pr.filter(p => num(p.desde) <= num(a.app)); return { ...base, peticiones: si.map(p => ({ id: p.id, op: JSON.parse(json(p.op)), desde: p.desde })), no_entiende: pr.length - si.length, cuantas: esperan().length }; }
      a.hechas.forEach(h => { const p = b.de(h.id); if (p && p.estado === 'espera') Object.assign(p, { estado: h.ok ? 'hecha' : 'rechazada', respuesta: JSON.parse(json(h.respuesta)) }); }); return { ...base, resultados: [], cuantas: esperan().length };
    };
    return b;
  };
  let shN = 0; const shId = () => 'pide-sh' + String(++shN).padStart(4, '0');
  // la Mesa del Mac con el turno, su nube contra ese servidor y tres tareas
  const shMac = fn => sgMac(async () => {
    const T = await sgTres(), sv = srvMovil('x'); sv.soltarMac(); const B = shBuzon(sv), ap0 = M._in.NUBE.avisosPoner;
    try {
      await nbLimpiar(); await M._in.diario.vaciar(); M._in.NUBE.activa = true; const n = M.nube._con(sv), r = await n.abrir(); igual(r.modo, 'turno', 'abrir con el turno'); M._in.NUBE.alDia = true; M._in.NUBE.modo = 'turno'; M._in.NUBE.avisosPoner = async () => { B.avisos++; return { ok: true }; };
      const pide = async (campo, slot, valor, visto, o) => { const id = shId(); B.dejar(id, { campo, slot, valor, ...(visto === undefined ? {} : { visto }) }, o); const x = await n.buzon(); return { ...B.de(id), ronda: x }; };
      await fn({ ...T, sv, B, n, pide });
    } finally { M._in.NUBE.avisosPoner = ap0; await nbLimpiar(); }
  });
  const shAvisos = () => { const de = () => qa('#mesa .toast').map(x => x.textContent).join(' | '); const v0 = de(); return { nuevos: () => de() !== v0 && de() !== '', dice: () => de() }; };
  const shPasos = () => [M.personal._p.H.u.length, M.personal._p.H.r.length];

  prueba('SF71', 'Lo que Finanzas pide entra en la Mesa del Mac como una operación más (D-847): cada campo de una tarea, sus subtareas, su aviso, crear, borrar y devolver, y cobrar una factura; queda escrito y arriba antes de decir que está hecho; lo mismo otra vez es «ya»; los avisos suben una vez por ronda y no hay preguntas', async () => {
    await shMac(async ({ p, u, d, sv, B, n, pide }) => {
      const av0a = shAvisos(); const hecha = async (campo, slot, valor, visto, mira, que) => { const r = await pide(campo, slot, valor, visto); igual([r.estado, !!(r.respuesta || {}).ya], ['hecha', false], `${que}: ${json(r.respuesta)}`); const x = await sgT(slot); if (mira) ok(mira(x), `${que}: ${json(x)}`); if (x) { const a = sv.reg.get('tareas|' + slot); igual(a && a.valor && json(sgQ(a.valor)) + a.valor.txt, json(sgQ(x)) + x.txt, que + ', arriba'); } return r; };
      await hecha('tareaTexto', u.id, 'Desde Finanzas', 'SG de uno', x => x.txt === 'Desde Finanzas', 'el título'); await hecha('tareaDetalles', u.id, 'Con detalles', '', x => x.detalles === 'Con detalles', 'los detalles');
      await hecha('tareaFecha', u.id, '2026-11-09', '2026-11-05', x => x.fecha === '2026-11-09', 'la fecha'); await hecha('tareaHora', u.id, '17:30', '', x => x.hora === '17:30', 'la hora'); await hecha('tareaFin', u.id, '2026-11-12', '', x => x.fin.fecha === '2026-11-12', '«Hasta»');
      await hecha('tareaClientes', u.id, [CLIENTE, 'sf-zeta'], [CLIENTE], x => json(x.clientes) === json([CLIENTE, 'sf-zeta']), 'dos clientes'); await hecha('tareaPersonal', u.id, true, [CLIENTE, 'sf-zeta'].sort(), x => x.personal && !x.cliente, 'personal'); await hecha('tareaClientes', u.id, [], 'personal', x => !x.personal && !x.cliente, 'de trabajo, sin cliente');
      await hecha('subtarea', u.id, { accion: 'nueva', sid: 'stsf71', txt: 'Una parte' }, null, x => x.subtareas[0].id === 'stsf71' && x.subtareas[0].txt === 'Una parte', 'una subtarea'); await hecha('subtarea', u.id, { accion: 'texto', sid: 'stsf71', txt: 'Otra parte' }, { txt: 'Una parte' }, x => x.subtareas[0].txt === 'Otra parte', 'su texto'); await hecha('subtarea', u.id, { accion: 'hecha', sid: 'stsf71', hecha: true }, { hecha: false }, x => !!x.subtareas[0].hecha, 'marcarla');
      await hecha('tarea', d.id, { hecha: true }, { hecha: false }, x => !!x.hecha, 'marcar'); await hecha('tarea', d.id, { hecha: false }, { hecha: true }, x => !x.hecha, 'desmarcar');
      const nueva = 'tksf71nueva'; await hecha('tareaCrear', nueva, { id: nueva, txt: 'Nueva de Finanzas', fecha: '2026-11-06', hora: '09:00', personal: true }, undefined, x => x.personal && x.hora === '09:00', 'crear');
      const v0 = (await M._in.movil.valor({ slot: 'tar|' + nueva, campo: 'avisoCosa' }).catch(() => null)) || {}; const av0 = B.avisos; let r = await pide('avisoCosa', 'tar|' + nueva, { cuando: ['1h'] }, v0.v || { cuando: null }); igual(r.estado, 'hecha', 'su aviso: ' + json(r.respuesta)); igual((await M._in.idbGet('avisos', 'c|tar|' + nueva)).cuando, ['1h'], 'el aviso, guardado'); igual(B.avisos - av0, 1, 'las veces que suben los avisos en una ronda');
      const antes = await sgT(d.id); r = await hecha('tareaEliminar', d.id, true, { existe: true }, x => x === undefined, 'borrar'); ok(sv.reg.get('tareas|' + d.id).borrado, 'el borrado no subió'); await hecha('tareaDevolver', d.id, { rec: antes }, { existe: false }, x => x.txt === 'SG de dos' && json(x.clientes) === json(antes.clientes), 'devolverla');
      for (const [c, s, v, vi] of [['tareaTexto', u.id, 'Desde  Finanzas '.replace('  ', ' '), 'SG de uno'], ['subtarea', u.id, { accion: 'nueva', sid: 'stsf71', txt: 'Otra parte' }, null], ['tareaCrear', nueva, { id: nueva, txt: 'Nueva de Finanzas', fecha: '2026-11-06', hora: '09:00', personal: true }], ['avisoCosa', 'tar|' + nueva, { cuando: ['1h'] }, { cuando: null }], ['tareaDevolver', d.id, { rec: antes }], ['tareaEliminar', 'tksf71noesta', true, { existe: true }]]) { const a = json(await sgT(u.id)); r = await pide(c, s, v, vi); igual([r.estado, r.respuesta.ya], ['hecha', true], `otra vez ${c}: ${json(r.respuesta)}`); igual(json(await sgT(u.id)), a, `otra vez ${c} escribe`); }
      // una factura: cobrada, y con otro valor en la Mesa no la pisa
      await M.cobros.cargar([{ id: 'sf71cob', cliente: CLIENTE, periodo: '2026-11', importe: 605, base: 500, iva: 21, factura: 'SF-71', emitida: '2026-11-01', vence: '2026-11-15', cobrada: '' }]);
      r = await pide('cobCobrada', 'sf71cob', { cobrada: '2026-11-05' }, { cobrada: '' }); igual([r.estado, (await M._in.idbGet('cobros', 'sf71cob')).cobrada], ['hecha', '2026-11-05'], 'cobrada: ' + json(r.respuesta)); r = await pide('cobEfectivo', 'sf71cob', { cobrada: '2026-11-04', efectivo: true }, { cobrada: '' }); igual([r.estado, r.respuesta.motivo, r.respuesta.ahora.cobrada], ['rechazada', 'cambio', '2026-11-05'], 'otra forma encima: ' + json(r.respuesta));
      ok(!dialogo() && !av0a.nuevos(), 'pregunta o avisa algo: ' + av0a.dice()); igual(await M._in.diario.contar(), 0, 'algo quedó sin subir');
      for (const id of ['sf71cob']) await CB().borrar(id);
    });
  });

  prueba('SF72', 'Lo que choca con la Mesa se rechaza y no escribe (D-847): dice qué hay ahora y con qué frase; nunca abre una pregunta ni obedece a un «forzar»; lo que ya no está, lo que no es de la lista (nada de un tablero) y lo que no vale, también; detrás, la siguiente de esa tarea sigue', async () => {
    await shMac(async ({ p, u, B, n, pide }) => {
      const av0 = shAvisos(); await M.personal.editar(u.id, 'txt', 'Lo de la Mesa'); const antes = json(await sgT(u.id)); const no = async (que, campo, slot, valor, visto, motivo, ahora) => { const r = await pide(campo, slot, valor, visto); igual([r.estado, r.respuesta.motivo], ['rechazada', motivo], `${que}: ${json(r.respuesta)}`); ok(/^[A-ZÁÉÍÓÚÑ¿].*[.!?]$/.test(r.respuesta.error), `${que}, su frase: ${r.respuesta.error}`); if (ahora !== undefined) igual(r.respuesta.ahora, ahora, que + ', lo que hay'); igual(json(await sgT(u.id)), antes, que + ' escribe'); return r; };
      await no('otro título', 'tareaTexto', u.id, 'El de Finanzas', 'SG de uno', 'cambio', 'Lo de la Mesa'); await no('otra fecha', 'tareaFecha', u.id, '2026-11-20', '2026-11-19', 'cambio', '2026-11-05'); await no('sin decir qué vio', 'tareaClientes', u.id, ['sf-zeta'], undefined, 'no');
      { const id = shId(); B.dejar(id, { campo: 'tareaTexto', slot: u.id, valor: 'A la fuerza', visto: 'SG de uno', forzar: true, fuera: false }); await n.buzon(); igual([B.estado(id), json(await sgT(u.id))], ['rechazada', antes], 'un «forzar» que llega'); }
      await no('una que ya no está', 'tareaTexto', 'tksf72noesta', 'x', 'y', 'no_existe'); await no('una fecha que no vale', 'tareaFecha', u.id, '2026-13-40', '2026-11-05', 'no'); await no('una nota por tarea', 'tareaCrear', 'tksf72otra', { id: 'tksf72nueva', txt: 'x' }, undefined, 'campo');
      const S0 = json(M._in.S.slots); await no('algo de un tablero', 'fecha', M._in.S.slots[0].id, '2026-11-20T10:00:00.000Z', null, 'campo'); await no('crear una publicación', 'crear', 'x', {}, undefined, 'campo'); await no('un ajuste', 'avAjuste', 'x', {}, undefined, 'campo'); igual(json(M._in.S.slots), S0, 'tocó el tablero');
      ok(!dialogo() && !av0.nuevos(), 'abre una pregunta o avisa: ' + av0.dice());
      // el navegador no puede guardarlo: espera, sin aviso (Kevin no ha hecho nada) y con la pantalla como estaba
      { const X = M._in.xfer, tx = X.tx, id = shId(); B.dejar(id, { campo: 'tareaHora', slot: u.id, valor: '11:11', visto: '' }); X.tx = () => Promise.reject(new Error('sin sitio')); try { await n.buzon(); } finally { X.tx = tx; } igual([B.estado(id), json(await sgT(u.id)), av0.nuevos(), M.personal._p.TK.get(u.id).hora || ''], ['espera', antes, false, ''], 'sin poder guardarlo: ' + av0.dice()); B.l.splice(B.l.findIndex(x => x.id === id), 1); }
      // dos seguidas y una que choca en medio: las buenas entran en su orden
      const a = shId(), b = shId(), c = shId(); B.dejar(a, { campo: 'tareaTexto', slot: p.id, valor: 'Uno', visto: 'SG personal' }); B.dejar(b, { campo: 'tareaTexto', slot: p.id, valor: 'Mal', visto: 'SG personal' }); B.dejar(c, { campo: 'tareaTexto', slot: p.id, valor: 'Dos', visto: 'Uno' }); const r = await n.buzon();
      igual([B.estado(a), B.estado(b), B.de(b).respuesta.ahora, B.estado(c), (await sgT(p.id)).txt, r.hechas, r.dichas], ['hecha', 'rechazada', 'Uno', 'hecha', 'Dos', 2, 3], 'tres seguidas sobre la misma');
    });
  });

  prueba('SF73', '⌘Z no toca lo que pidió Finanzas (D-847): aplicarlo no suma un paso; deshacer y rehacer lo de Kevin en esa misma tarea deja lo de Finanzas como está, con el mismo campo, con otro o en una subtarea; una tarea que Finanzas borró no vuelve con ⌘Z, y la que creó no se va', async () => {
    await shMac(async ({ p, u, d, pide }) => {
      const P = M.personal, si = async (...a) => { const r = await pide(...a); igual(r.estado, 'hecha', json(a) + ' ' + json(r.respuesta)); }; P._p.H.u.length = P._p.H.r.length = 0;
      await P.editar(u.id, 'txt', 'De Kevin'); igual(shPasos(), [1, 0], 'su paso'); await si('tareaFecha', u.id, '2026-11-20', '2026-11-05'); await si('tareaTexto', d.id, 'De Finanzas', 'SG de dos'); igual(shPasos(), [1, 0], 'aplicar suma un paso');
      await P.deshacer(); igual([(await sgT(u.id)).txt, (await sgT(u.id)).fecha, (await sgT(d.id)).txt], ['SG de uno', '2026-11-20', 'De Finanzas'], '⌘Z'); await si('tareaHora', u.id, '10:00', ''); igual(shPasos(), [0, 1], 'lo aplicado se lleva lo que se podía rehacer');
      await P.rehacer(); igual([(await sgT(u.id)).txt, (await sgT(u.id)).fecha, (await sgT(u.id)).hora], ['De Kevin', '2026-11-20', '10:00'], '⇧⌘Z'); await P.deshacer(); igual([(await sgT(u.id)).txt, (await sgT(u.id)).hora], ['SG de uno', '10:00'], 'otra vez ⌘Z');
      // el mismo campo que cambió Kevin: se queda lo de Finanzas, y su paso ya no hace nada
      P._p.H.u.length = P._p.H.r.length = 0; await P.editar(p.id, 'txt', 'De Kevin'); await si('tareaTexto', p.id, 'De Finanzas', 'De Kevin'); igual(shPasos(), [0, 0], 'un paso que ya no hace nada se queda'); await P.deshacer(); igual((await sgT(p.id)).txt, 'De Finanzas', '⌘Z pisa el mismo campo');
      // subtareas: la de Kevin se deshace y la de Finanzas se queda
      await P._p.hacer([{ id: p.id, despues: { ...(await sgT(p.id)), subtareas: [{ id: 'stkevin', txt: 'De Kevin' }] } }]); await si('subtarea', p.id, { accion: 'nueva', sid: 'stfinanz', txt: 'De Finanzas' }, null); await P.deshacer(); igual((await sgT(p.id)).subtareas.map(x => x.id), ['stfinanz'], '⌘Z con subtareas de los dos'); await P.rehacer(); igual((await sgT(p.id)).subtareas.map(x => x.id).sort(), ['stfinanz', 'stkevin'], '⇧⌘Z con subtareas de los dos');
      // borrada por Finanzas: ⌘Z no la resucita; creada por Finanzas: ⌘Z no la quita
      P._p.H.u.length = P._p.H.r.length = 0; await P.editar(d.id, 'txt', 'Antes de borrarla'); await P.editar(u.id, 'detalles', 'Los de Kevin'); await si('tareaEliminar', d.id, true, { existe: true }); igual(shPasos(), [1, 0], 'los pasos de la borrada'); await P.deshacer(); igual([await sgT(d.id), 'detalles' in (await sgT(u.id))], [undefined, false], '⌘Z tras borrarla Finanzas');
      // de quién es son tres campos y su ojo: van juntos, y lo que puso Finanzas se queda entero (sin cliente → A y [A, Z]; A → Z y [Z, C]; personal → A y [A, Z])
      for (const [antes, kevin, fin] of [[[], [CLIENTE], [CLIENTE, 'sf-zeta']], [[CLIENTE], ['sf-zeta'], ['sf-zeta', CLIENTE]], ['personal', [CLIENTE], [CLIENTE, 'sf-zeta']], [[CLIENTE, 'sf-zeta'], [CLIENTE], ['sf-zeta']], [[CLIENTE], ['sf-zeta'], 'personal']]) {
        const DQ = M._in.deQuien, n = `${json(antes)} → ${json(kevin)} → ${json(fin)}`; await P._p.hacer([{ id: p.id, despues: DQ.poner({ ...(await sgT(p.id)) }, antes) }]); P._p.H.u.length = P._p.H.r.length = 0;
        await P._p.hacer([{ id: p.id, despues: DQ.poner({ ...(await sgT(p.id)) }, kevin) }]); await si(...(fin === 'personal' ? ['tareaPersonal', p.id, true] : ['tareaClientes', p.id, fin]), kevin.slice().sort()); const que = json([DQ.quien(await sgT(p.id)), (await sgT(p.id)).cliente || '', (await sgT(p.id)).clientes || 0, !!(await sgT(p.id)).personal]);
        for (const paso of ['deshacer', 'rehacer', 'deshacer']) { await P[paso](); const x = await sgT(p.id); igual(json([DQ.quien(x), x.cliente || '', x.clientes || 0, !!x.personal]), que, `${paso}, ${n}`); }
      }
      { const x0 = { ...(await sgT(p.id)), visible: true }; M._in.deQuien.poner(x0, [CLIENTE]); x0.visible = true; await P._p.hacer([{ id: p.id, despues: x0 }]); P._p.H.u.length = P._p.H.r.length = 0; await P._p.hacer([{ id: p.id, despues: M._in.deQuien.poner({ ...x0 }, ['sf-zeta']) }]); await si('tareaClientes', p.id, ['sf-zeta', CLIENTE], ['sf-zeta']); await P.deshacer(); ok(!(await sgT(p.id)).visible, '⌘Z abre el ojo a otros clientes'); }
      P._p.H.u.length = P._p.H.r.length = 0; await si('tareaCrear', 'tksf73nueva', { id: 'tksf73nueva', txt: 'De Finanzas' }, undefined); await P.deshacer(); ok(await sgT('tksf73nueva'), '⌘Z quita la que creó Finanzas');
    });
  });

  prueba('SF74', 'Lo que Kevin tiene entre manos no se le mueve (D-847): con la tarea abierta y escribiendo en ella, la petición espera sin rechazarse y lo que escribe sigue ahí; las demás entran; al soltarla, entra; abierta sin tocarla, entra y la hoja la enseña; una factura con su casilla en uso, igual', async () => {
    await shMac(async ({ u, d, B, n }) => {
      const P = M.personal._p, a = shId(), b = shId(); await P.abrirCard(u.id); await hasta(() => P.CARD && P.CARD.id === u.id && ppCard(), 3000, 'su hoja'); await espera(120);
      P.CARD.ed = 'detalles'; B.dejar(a, { campo: 'tareaFecha', slot: u.id, valor: '2026-11-21', visto: '2026-11-05' }); B.dejar(b, { campo: 'tareaTexto', slot: d.id, valor: 'La otra', visto: 'SG de dos' }); await n.buzon();
      igual([B.estado(a), B.estado(b), (await sgT(u.id)).fecha, P.CARD && P.CARD.ed], ['espera', 'hecha', '2026-11-05', 'detalles'], 'con su hoja en uso'); igual(n.estado().buzon && n.estado().buzon.n, 1, 'lo que queda');
      P.CARD.ed = null; await n.buzon(); igual([B.estado(a), (await sgT(u.id)).fecha, !!P.CARD], ['hecha', '2026-11-21', true], 'al soltarla'); await espera(80); ok(/21 nov/i.test(ppCard().textContent), 'la hoja abierta no la enseña: ' + sp(ppCard().textContent).slice(0, 200)); P.cerrarCard(true);
      await M.cobros.cargar([{ id: 'sf74cob', cliente: CLIENTE, periodo: '2026-11', importe: 605, base: 500, iva: 21, factura: 'SF-74', emitida: '2026-11-01', vence: '2026-11-15', cobrada: '' }]);
      const tr = D.createElement('table'); tr.innerHTML = '<tr data-id="sf74cob"><td><input></td></tr>'; M._in.root().appendChild(tr); const c = shId(); B.dejar(c, { campo: 'cobCobrada', slot: 'sf74cob', valor: { cobrada: '2026-11-05' }, visto: { cobrada: '' } });
      try { tr.querySelector('input').focus(); await n.buzon(); igual(B.estado(c), 'espera', 'con su casilla en uso'); tr.querySelector('input').blur(); } finally { tr.remove(); } await n.buzon(); igual(B.estado(c), 'hecha', 'al soltarla'); await CB().borrar('sf74cob');
    });
  });

  prueba('SF75', 'Solo la Mesa que tiene el turno aplica (D-847, D-848): una ventana que mira o en pausa no toma nada; una petición de una versión más nueva espera, con la que va detrás de ella; un servidor sin buzón deja la Mesa igual, y un fallo suyo no se toma por «no hay nada»', async () => {
    await shMac(async ({ u, d, sv, B, n }) => {
      const a = shId(), b = shId(), c = shId(); B.dejar(a, { campo: 'tareaTexto', slot: u.id, valor: 'Uno', visto: 'SG de uno' });
      const r = await M._in.movil.buzon({ id: 'x', op: { campo: 'tareaTexto', slot: u.id, valor: 'Uno', visto: 'SG de uno' } }).catch(e => ({ e: String(e) })); ok(r.hecha, 'el núcleo, con el turno: ' + json(r)); await M.personal.editar(u.id, 'txt', 'SG de uno');
      sv.escribirMac('nada', 'x', {}); B.falla = Object.assign(new Error('sin red'), { status: 0, codigo: 'red' }); await n.buzon(); igual([B.estado(a), n.estado().fase === 'sin_conexion'], ['espera', false], 'sin red en el buzón');
      B.falla = Object.assign(new Error('no existe'), { status: 404, codigo: 'PGRST202' }); const x = await n.buzon(); igual([x.error, n.estado().fase === 'sin_conexion', n.estado().error || null, B.estado(a)], ['sin_buzon', false, null, 'espera'], 'un servidor sin buzón'); B.falla = null;
      B.dejar(b, { campo: 'tareaTexto', slot: d.id, valor: 'De una más nueva', visto: 'SG de dos' }, { desde: '99.1' }); B.dejar(c, { campo: 'tareaHora', slot: d.id, valor: '10:00', visto: '' }); await n.buzon(); igual([B.estado(a), B.estado(b), B.estado(c), (await sgT(d.id)).txt, n.estado().buzon], ['hecha', 'espera', 'espera', 'SG de dos', { n: 2, nueva: true }], 'versiones');
      // en pausa: otro aparato la tiene
      const e = shId(); B.l.length = 0; B.dejar(e, { campo: 'tareaHora', slot: u.id, valor: '10:00', visto: '' }); const L = B.llamadas.length, tenia = json(await sgT(u.id)); await M._in.pausaNube({ motivo: 'cede', dispositivo: 'otro' }); ok(M._in.locked, 'no quedó en pausa');
      const z = await M._in.movil.buzon({ id: 'x', op: { campo: 'tareaHora', slot: u.id, valor: '10:00', visto: '' } }); igual([z.espera, z.motivo, json(await sgT(u.id))], [true, 'turno', tenia], 'en pausa aplica'); ok(B.llamadas.length === L || B.estado(e) === 'espera', 'en pausa toma');
      await nbLimpiar(); M._in.NUBE.pausa = false; const bt = D.createElement('button'); bt.dataset.act = 'takeover'; bt.hidden = true; M._in.root().append(bt); bt.click(); bt.remove(); await hasta(() => !M._in.locked, 6000, 'que vuelva');
    });
  });

  // ---- el iPhone ----
  const shChip = () => { const b = W.document.querySelector('#movil .top [data-a="sinsubir"]'); return b ? sp(b.innerText).trim() : ''; }, shMira = async C => C.n.buzonMirar(await C.n.mirar());
  // a la vista pase lo que pase con la ventana de la batería (la de WebKit se cree escondida, y escondida no la coge)
  const shCara = (l, fn) => sfCon(l, async (C, key) => { const B = shBuzon(C.sv); Object.defineProperty(W.document, 'visibilityState', { configurable: true, get: () => 'visible' }); try { await fn(C, B, key); } finally { delete W.document.visibilityState; } });

  prueba('SF96', 'En el iPhone, con la Mesa libre, lo de Finanzas entra solo (D-848): la coge un momento, lo aplica en orden, lo sube y la suelta, sin preguntar ni avisar, y la pantalla ya lo enseña; con el Mac, ni la pide ni se la quita', async () => {
    await shCara(sgT3(), async (C, B) => {
      const a = shId(), b = shId(), rec = () => C.sv.llamadas.filter(f => /reclamar|pedir/.test(f)).length; C.sv.cederAlPedir(false);
      B.dejar(a, { campo: 'tareaTexto', slot: 'tksg0deuno', valor: 'SG desde Finanzas', visto: 'SG de uno' }); B.dejar(b, { campo: 'tareaHora', slot: 'tksg0deuno', valor: '18:20', visto: '' }); const r0 = rec(); await shMira(C); await espera(80);
      igual([B.estado(a), rec() - r0, M._in.locked, shChip(), !!C.sv.mac()], ['espera', 0, true, '', true], 'con el Mac abierto y recién pedido'); C.sv.soltarMac(); await shMira(C);
      igual([B.estado(a), B.estado(b), (await sgT('tksg0deuno')).txt, (await sgT('tksg0deuno')).hora], ['hecha', 'hecha', 'SG desde Finanzas', '18:20'], 'con la Mesa libre'); await hasta(async () => { await C.n.tic(); return !C.sv.mac() && M._in.locked; }, 6000, 'que la suelte');
      await hasta(() => /SG desde Finanzas/.test(W.document.querySelector('#movil main').innerText), 3000, 'que se vea'); igual([shChip(), avisoCara(), !!W.document.querySelector('#movil .hoja'), sfOps()], ['', '', false, sfOps()], 'avisa o pregunta'); igual(C.sv.llamadas.filter(f => f === 'mesa_turno_pedir').length, 0, 'la pidió');
      const k = C.sv.llamadas.length; await shMira(C); ok(!C.sv.llamadas.slice(k).some(f => /reclamar/.test(f)), 'sin nada pedido la coge');
      Object.defineProperty(W.document, 'visibilityState', { configurable: true, get: () => 'hidden' }); const c = shId(); B.dejar(c, { campo: 'tareaHora', slot: 'tksg0deuno', valor: '19:00', visto: '18:20' }); await shMira(C); igual([B.estado(c), C.sv.llamadas.slice(k).some(f => /reclamar/.test(f))], ['espera', false], 'con la app escondida');
    });
  });

  prueba('SF97', 'Con la Mesa en un Mac que no contesta, o tras un minuto esperando, el iPhone dice «N de Finanzas» donde salen los cambios sin subir (D-848); su hoja dice dónde está la Mesa; «Apuntarlos ahora» pregunta como siempre («no contesta», «Usarla aquí») y entran; «Ahora no» lo deja igual; a 375 y a 320 px, en claro y en oscuro, cabe', async () => {
    await shCara(sgT3(), async (C, B) => {
      const a = shId(), b = shId(), quita = () => W.document.documentElement.removeAttribute('data-tema'); C.sv.cederAlPedir(false); B.dejar(a, { campo: 'tareaTexto', slot: 'tksg0deuno', valor: 'SG desde Finanzas', visto: 'SG de uno' }, { hace: 30 }); B.dejar(b, { campo: 'tarea', slot: 'tksg0dedos', valor: { hecha: true }, visto: { hecha: false } });
      await shMira(C); await espera(60); igual(shChip(), '', 'a los 30 s con el Mac despierto'); B.de(a).hace = 75; await shMira(C); await hasta(() => shChip() === '2 de Finanzas', 3000, 'pasado un minuto: ' + shChip()); B.de(a).hace = 30; await shMira(C); await hasta(() => shChip() === '', 3000, 'que se quite'); C.sv.callar(true); await shMira(C); await hasta(() => shChip() === '2 de Finanzas', 3000, 'con el Mac dormido: ' + shChip());
      igual(W.document.querySelector('#movil .top [data-a="sinsubir"]').getAttribute('aria-label'), '2 cambios de Finanzas sin entrar en la Mesa', 'lo que lee VoiceOver');
      const f = W.frameElement, w0 = f && f.style.width; for (const w of [375, 320]) { if (f) f.style.width = w + 'px'; await espera(120); for (const h of [...['#tareas', '#hoy', '#ajustes']]) { await irMovil(h, '#movil .top'); await espera(60); const c = W.document.querySelector('#movil .top [data-a="sinsubir"]'); ok(W.document.documentElement.scrollWidth <= W.innerWidth, `a ${w}, ${h} se sale`); if (c && c.getClientRects().length) { const n = c.querySelector('.num'), r = c.getBoundingClientRect(); ok(r.right <= W.innerWidth && r.left >= 0 && n.scrollWidth <= n.clientWidth + 1, `a ${w}, ${h}: el aviso no cabe`); } } } if (f) f.style.width = w0;
      ok(/Sincronización\s*2 de Finanzas/.test(sp(W.document.querySelector('#movil main').innerText).replace(/\s+/g, ' ')), '«Ajustes» no lo dice: ' + sp(W.document.querySelector('#movil main').innerText).slice(0, 200)); await irMovil('#tareas', '#movil .mv-nb[data-nb="t"] [data-nueva]');
      const abre = async () => { (await hasta(() => W.document.querySelector('#movil .top [data-a="sinsubir"]'), 3000, 'el aviso')).click(); const h = await hojaCara('[data-fin]', 'su hoja'); await espera(420); return h; };
      C.sv.callar(false); B.de(a).hace = 75; await shMira(C); { const h1 = await abre(); ok(/La Mesa está abierta en .+\. Si no entran solos, recárgala allí o apúntalos ahora desde este iPhone\./.test(sp(h1.innerText).replace(/\s+/g, ' ')), 'con el Mac despierto: ' + sp(h1.innerText)); clicCara('#movil .hoja [data-a2="cancelar"]'); await sinHoja(); } C.sv.callar(true); await shMira(C);
      let h = await abre(), t = sp(h.innerText).replace(/\s+/g, ' '); ok(/^De Finanzas 2 cambios hechos en Finanzas La Mesa está en .+, que no contesta\. Entran cuando la abras allí, o ahora desde este iPhone\. Apuntarlos ahora Cerrar$/.test(t.trim()), 'su hoja: ' + t);
      h.querySelector('[data-fin]').click(); h = await hojaCara('[data-r="forzar"]', '«no contesta»'); await espera(420); h.querySelector('[data-r="no"]').click(); await hasta(() => !M.movil._ST.guardando && !W.document.querySelector('#movil .hoja.on'), 6000, '«Ahora no»'); igual([B.estado(a), C.sv.mac().slice(0, 3), shChip()], ['espera', 'mac', '2 de Finanzas'], 'tras «Ahora no»');
      h = await abre(); h.querySelector('[data-fin]').click(); h = await hojaCara('[data-r="forzar"]', '«no contesta» otra vez'); await espera(420); h.querySelector('[data-r="forzar"]').click(); const dicho = () => { const t = W.document.querySelector('#movil .toast'); return t ? t.textContent : ''; }; await hasta(() => /Lo de Finanzas ya está en la Mesa/.test(dicho()), 15000, 'que entren y lo diga');   // sin mirar su `on`: lo pone un fotograma, y una ventana escondida no los tiene
      igual([B.estado(a), B.estado(b), (await sgT('tksg0deuno')).txt, !!(await sgT('tksg0dedos')).hecha, C.sv.mac(), M._in.locked], ['hecha', 'hecha', 'SG desde Finanzas', true, null, true], '«Usarla aquí»'); await hasta(() => shChip() === '', 3000, 'que se vaya el aviso'); quita();
    });
  });

  prueba('SF98', 'Con cambios sin subir de este iPhone, el aviso sigue siendo el suyo y su hoja enseña los dos, cada uno por su lado (D-848); si lo de Finanzas pide una Mesa más nueva, lo dice sin botón; una mirada sin red no borra lo que se sabía', async () => {
    await shCara(sgT3(), async (C, B) => {
      const a = shId(); C.sv.cederAlPedir(false); C.sv.callar(true); B.dejar(a, { campo: 'tareaTexto', slot: 'tksg0deuno', valor: 'SG desde Finanzas', visto: 'SG de uno' }, { hace: 90 }); await shMira(C); await hasta(() => shChip() === '1 de Finanzas', 3000, 'el aviso: ' + shChip());
      B.falla = Object.assign(new Error('sin red'), { status: 0, codigo: 'red' }); await shMira(C); await espera(60); igual(shChip(), '1 de Finanzas', 'una mirada que falla'); B.falla = null;
      W.localStorage.setItem('mesa-movil-ops14', JSON.stringify([{ id: 'opsf98a', slot: 'tksg0deuno', campo: 'tareaHora', valor: '08:15', visto: '', nombre: 'SG de uno', at: Date.now(), estado: 'quedo' }])); M.movil._ST.opsN = 1; await shMira(C); W.dispatchEvent(new W.Event('online')); await hasta(() => shChip() === '1 sin subir', 3000, 'los dos a la vez: ' + shChip());
      W.document.querySelector('#movil .top [data-a="sinsubir"]').click(); const h = await hojaCara('[data-fin]', 'su hoja'), t = sp(h.innerText).replace(/\s+/g, ' ').trim(); ok(/^Sin subir 1 cambio no llegó a la Mesa\. .*Subir encima.* 1 cambio hecho en Finanzas .*Entra cuando la abras allí.*Apuntarlo ahora Cerrar$/.test(t), 'la hoja con los dos: ' + t); await espera(420); clicCara('#movil .hoja [data-a2="cancelar"]'); await sinHoja();
      W.localStorage.removeItem('mesa-movil-ops14'); M.movil._ST.opsN = 0; B.l.length = 0; B.dejar(shId(), { campo: 'tareaTexto', slot: 'tksg0deuno', valor: 'x', visto: 'y' }, { desde: '99.1' }); C.sv.soltarMac(); const k = C.sv.llamadas.length; await shMira(C); await hasta(() => shChip() === '1 de Finanzas', 3000, 'de una versión nueva: ' + shChip()); ok(!C.sv.llamadas.slice(k).some(f => /reclamar/.test(f)), 'la coge para nada');
      W.document.querySelector('#movil .top [data-a="sinsubir"]').click(); const h2 = await hojaCara('[data-a2="cancelar"]', 'su hoja'); ok(/Pide una Mesa más nueva que esta/.test(h2.innerText) && !h2.querySelector('[data-fin]'), 'la de una más nueva: ' + sp(h2.innerText)); await espera(420); clicCara('#movil .hoja [data-a2="cancelar"]'); await sinHoja();
    });
  });

  prueba('SF99', 'Al volver de Finanzas a la Mesa del Mac, lo pedido se mira en el acto, una vez y sin decir nada por el marco (D-816, D-847)', FN_CON(async () => {
    const b0 = M.nube.buzon, l = []; M.nube.buzon = () => { l.push(1); return Promise.resolve({}); };
    try { await fnDelante('finanzas'); igual(l.length, 0, 'al irse'); fnFalsa().oido.length = 0; await fnDelante('mesa'); igual([l.length, fnFalsa().oido], [1, []], 'al volver'); await fnDelante('mesa'); igual(l.length, 1, 'sin moverse'); M.nube.buzon = () => Promise.reject(new Error('x')); await fnDelante('finanzas'); await fnDelante('mesa'); igual(FN().delante, 'mesa', 'con un fallo'); } finally { M.nube.buzon = b0; }
    igual(await M.nube.buzon(), { hechas: 0, dichas: 0 }, 'sin la nube encendida');
  }));
  // ---- /sin-frontera · lote 4 ----

  // ---- sin-frontera · lote 6 ----
  // El aviso «a su hora» (D-856 a D-858): '0' en el núcleo, el globo del Mac, las hojas del iPhone, el buzón y el archivo
  const siHoy = '2026-11-05T09:00:00+01:00', siSeis = ['0', '1h', '3h', '1d', '1s', '1m'];
  const siCon = async fn => { relojEn(siHoy); try { await sinTareas(); await tablero([pub(1, 'Foto', 20)]); await M._test.avBorrarTodo(); await fn(); } finally { if (M.avisosUI) M.avisosUI.cerrar(); relojVuelve(); await sinTareas(); await M._test.avBorrarTodo(); } };
  const siOps = root => [...root.querySelectorAll('[data-av-op]')].map(b => [mvTxt(b.querySelector('.av-ot')), b.getAttribute('aria-checked'), b.disabled]);
  const siFilas = h => [...h.querySelectorAll('.mv-av-g1 [role="checkbox"]')].map(b => [mvTxt(b), b.getAttribute('aria-checked'), b.disabled]);
  const siMomentos = (f, l) => M.avisos.momentos(f, l).map(t => new Date(t).toISOString());

  prueba('SF110', 'Una tarea avisa a su hora (D-856): el momento es su hora exacta, o las 09:00 de su día si no tiene, también al cambiar la hora de invierno; la lista del servidor lleva ese momento, dice «Hoy» y abre Tareas; se llama «A su hora», o «Ese día» sin hora; solo la ofrecen las tareas', async () => {
    igual([siMomentos('2026-11-06T17:30:00+01:00', ['0']), siMomentos('2026-11-06', ['0']), siMomentos('2026-03-29', ['0']), siMomentos('2026-10-25T10:00:00+01:00', ['0', '1h'])], [['2026-11-06T16:30:00.000Z'], ['2026-11-06T08:00:00.000Z'], ['2026-03-29T07:00:00.000Z'], ['2026-10-25T09:00:00.000Z', '2026-10-25T08:00:00.000Z']], 'sus momentos');
    igual([M.avisos.texto(['0']), M.avisos.texto(['0', '1h'], '2026-11-06'), M.avisos.texto(['0', '1d'], '2026-11-06T17:30:00+01:00'), M.avisos.corto(['0', '1d'], '2026-11-06'), M.avisos.corto(['0']), M.avisos.texto1('1h', '2026-11-06')], ['A su hora', 'Ese día · 1 h antes', 'A su hora · 1 día antes', 'Ese día +1', 'A su hora', '1 h antes'], 'su nombre');
    igual(M.avisos.TIPOS.map(k => [k, M.avisos.opciones(k)[0]]), M.avisos.TIPOS.map(k => [k, k === 'tar' ? '0' : '1h']), 'quién la ofrece'); igual([M.avisos.opciones('tar'), M.avisos.opciones('ses', ['0'])], [siSeis, siSeis], 'su orden, y una que ya la tenía');
    igual(M.avisos.FIJAS, ['1h', '3h', '1d', '1s', '1m'], 'las de siempre');
    await siCon(async () => {
      await jzPone([{ id: 'tksf110a', txt: 'SF110 con hora', fecha: '2026-11-06', hora: '17:30' }, { id: 'tksf110b', txt: 'SF110 sin hora', fecha: '2026-11-07' }, { id: 'tksf110c', txt: 'SF110 como las tareas', fecha: '2026-11-08', hora: '00:15' }]);
      for (const [id, c] of [['tksf110a', ['0', '1d']], ['tksf110b', ['0']]]) ok((await M.avisos.cosa('tar|' + id, c)).ok, 'sin su aviso: ' + id);
      ok((await M.avisos.tipo('tar', { on: true, cuando: ['0'] })).ok, 'el de las tareas');
      const L = (await M.avisos.lista()).avisos.filter(a => a.tipo === 'tar').map(a => [a.k, a.t, a.titulo, a.abrir]).sort((a, b) => (a[1] < b[1] ? -1 : 1));
      igual(L, [['tar|tksf110a|2026-11-05T16:30:00.000Z', '2026-11-05T16:30:00.000Z', 'Mañana 17:30 · SF110 con hora', 'tareas/semana/2026-11-06'], ['tar|tksf110a|2026-11-06T16:30:00.000Z', '2026-11-06T16:30:00.000Z', 'Hoy 17:30 · SF110 con hora', 'tareas'], ['tar|tksf110b|2026-11-07T08:00:00.000Z', '2026-11-07T08:00:00.000Z', 'Hoy · SF110 sin hora', 'tareas'], ['tar|tksf110c|2026-11-07T23:15:00.000Z', '2026-11-07T23:15:00.000Z', 'Hoy 00:15 · SF110 como las tareas', 'tareas']], 'la lista');
    });
  });

  prueba('SF111', 'Lo guardado (D-856, D-857): «A su hora» se guarda, se lee otra vez y no se repite; con las seis marcadas, cabe; siete, no, ni un valor parecido, y lo que había sigue; el iPhone la aplica con lo que vio, y con otra cosa allí, pregunta', async () => {
    await siCon(async () => {
      const ref = 'tar|tksf111', pon = c => M.avisos.cosa(ref, c); await jzPone([{ id: 'tksf111', txt: 'SF111', fecha: '2026-11-09', hora: '10:00' }]);
      ok((await pon(['0', '1h', '0'])).ok, 'no se guarda'); await M.avisos.leer(); igual([M.avisos.propio(ref), (await M._in.idbGet('avisos', 'c|' + ref)).cuando], [['0', '1h'], ['0', '1h']], 'lo guardado');
      ok((await pon(siSeis)).ok, 'seis no caben'); for (const m of [[...siSeis, { n: 2, u: 'd' }], [0], ['00'], ['']]) ok((await pon(m)).error, 'entra ' + json(m)); igual(M.avisos.propio(ref), siSeis, 'lo que había');
    });
    await sfCon([{ id: 'tksf111', txt: 'SF111', fecha: '2026-11-09', hora: '10:00' }], async () => {
      const ref = 'tar|tksf111', op = (valor, visto) => xfAplica({ slot: ref, campo: 'avisoCosa', valor: { cuando: valor }, visto: { cuando: visto } }); let r = await op(siSeis, null); ok(r.ok, 'las seis: ' + json(r)); r = await op([...siSeis, { n: 2, u: 'd' }], siSeis); ok(r.error, 'siete, desde el iPhone: ' + json(r)); r = await op(['0'], siSeis); ok(r.ok, 'el iPhone: ' + json(r)); igual(M.avisos.propio(ref), ['0'], 'lo del iPhone'); r = await op(['1h'], ['3h']); igual(r.choque && r.choque.ahora, { cuando: ['0'] }, 'sin preguntar: ' + json(r)); igual(M.avisos.propio(ref), ['0'], 'el choque escribió');
      r = await xfAplica({ slot: 'tar', campo: 'avisoTipo', valor: { cuando: ['0', '1d'] }, visto: { on: false, cuando: ['1h'] } }); ok(r.ok, 'el de las tareas: ' + json(r)); igual(M.avisos.ajustes().tipos.tar, { on: false, cuando: ['0', '1d'] }, 'el de las tareas');
    });
  });

  prueba('SF112', 'En el globo del Mac (D-856, D-857): una tarea con hora ofrece «A su hora» la primera, con su momento al marcarla, y una sin hora «Ese día»; se guarda y la fila lo dice; al llegar a seis, las demás se apagan y lo dice, y al quitar una vuelven; una sesión y una publicación, como siempre', async () => {
    await hasta(() => M.avisosUI, 8000, 'avisos.js');
    await siCon(async () => {
      const con = await M.personal.tarea({ txt: 'SF112 con hora', fecha: '2026-11-24', hora: '09:30' }), sin = await M.personal.tarea({ txt: 'SF112 sin hora', fecha: '2026-11-25' });
      const chip = id => q(`.pp-card .av-fila[data-av-ref="tar|${id}"]`), abre = async id => { await M.personal._p.cargarTK(); M.personal._p.abrirCard(id); await hasta(() => chip(id), 3000, 'su chip'); chip(id).click(); await hasta(() => q('.av-pop'), 2000, 'el globo'); q('.av-pop [data-av-modo="propio"]').click(); }, listo = async () => { q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre'); }, marca = k => q(`.av-pop [data-av-op="${k}"]`).click(), solo = k => { for (const b of qa('.av-pop [data-av-op][aria-checked="true"]').map(x => x.dataset.avOp)) if (b !== k) marca(b); if (q(`.av-pop [data-av-op="${k}"]`).getAttribute('aria-checked') !== 'true') marca(k); };
      await abre(con.id); igual(siOps(q('.av-pop')).map(x => x[0].replace(/ (Mar|Lun).*/, '')), ['A su hora', '1 h antes', '3 h antes', '1 día antes', '1 semana antes', '1 mes antes', 'Personalizado'], 'las suyas');
      solo('0');
      igual(siOps(q('.av-pop')).filter(x => x[1] === 'true').map(x => x[0]), ['A su hora ' + q('.av-pop [data-av-op="0"] .av-cu').textContent], 'solo ella'); ok(/24 nov · 09:30/.test(q('.av-pop [data-av-op="0"] .av-cu').textContent), 'su momento: ' + q('.av-pop [data-av-op="0"] .av-cu').textContent);
      await listo(); await hasta(() => json(M.avisos.propio('tar|' + con.id)) === '["0"]', 3000, 'no se guardó: ' + json(M.avisos.propio('tar|' + con.id))); await hasta(() => chip(con.id) && /A su hora/.test(mvTxt(chip(con.id))), 3000, 'la fila: ' + mvTxt(chip(con.id))); igual(chip(con.id).title, 'Aviso: A su hora', 'su título');
      chip(con.id).click(); await hasta(() => q('.av-pop'), 2000, 'el globo otra vez'); for (const k of ['1h', '3h', '1d', '1s', '1m']) marca(k); const ops = siOps(q('.av-pop'));
      igual([ops.filter(x => x[1] === 'true').length, ops[6].slice(1), mvTxt(q('.av-pop .av-max'))], [6, ['false', true], 'Como mucho 6.'], 'con seis'); marca('pz'); igual(siOps(q('.av-pop'))[6][1], 'false', 'la séptima se marca'); q('.av-pop [data-av-op="pz"] .av-ot').dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true })); igual(siOps(q('.av-pop'))[6][1], 'false', 'la séptima se marca pulsando su texto (Safari)');
      marca('1m'); igual([siOps(q('.av-pop')).some(x => x[2]), !!q('.av-pop .av-max')], [false, false], 'con cinco'); marca('pz'); igual([siOps(q('.av-pop'))[5].slice(1), siOps(q('.av-pop'))[6].slice(1)], [['false', true], ['true', false]], 'con «Personalizado» de sexta');
      await listo(); await hasta(() => (M.avisos.propio('tar|' + con.id) || []).length === 6, 3000, 'las seis no se guardaron: ' + json(M.avisos.propio('tar|' + con.id))); igual(M.avisos.propio('tar|' + con.id).slice(0, 5), ['0', '1h', '3h', '1d', '1s'], 'su orden');
      M.personal._p.cerrarCard(true); await abre(sin.id); igual(siOps(q('.av-pop'))[0][0].slice(0, 7), 'Ese día', 'sin hora'); solo('0'); ok(/25 nov · 09:00/.test(q('.av-pop [data-av-op="0"] .av-cu').textContent), 'sin hora, su momento'); await listo();
      await hasta(() => json(M.avisos.propio('tar|' + sin.id)) === '["0"]', 3000, 'sin hora no se guardó: ' + json(M.avisos.propio('tar|' + sin.id))); await hasta(() => chip(sin.id) && /Ese día/.test(mvTxt(chip(sin.id))), 3000, 'la fila sin hora: ' + mvTxt(chip(sin.id))); M.personal._p.cerrarCard(true);
      // lo demás, como siempre
      const b = W.document.createElement('div'); q('.side').append(b); try { for (const [ref, tipo] of [['tar|ss-sf112', 'ses'], [`pub|${M._in.S.key}|r1`, 'pub'], ['ent|sf112', 'ent'], ['cob|sf112', 'cob']]) { b.innerHTML = M.avisosUI.fila(ref, tipo, '2026-11-20'); b.firstChild.click(); await hasta(() => q('.av-pop'), 2000, 'el globo de ' + tipo); q('.av-pop [data-av-modo="propio"]').click(); igual([siOps(q('.av-pop')).length, !!q('.av-pop [data-av-op="0"]')], [6, false], tipo + ' la ofrece'); M.avisosUI.cerrar(); await espera(60); } } finally { b.remove(); }
    });
  });

  prueba('SF119', 'En la tarjeta de una tarea del Mac, escribiendo (D-856): al ponerle hora, su aviso pasa de «Ese día» a «A su hora», con su momento en el globo, y al quitársela vuelve; al moverla de día, el momento es el nuevo', async () => {
    await hasta(() => M.avisosUI, 8000, 'avisos.js');
    await siCon(async () => {
      const t = await M.personal.tarea({ txt: 'SF119', fecha: '2026-11-24' }), rec = async () => (await M.personal.tareas()).find(k => k.id === t.id); ok((await M.avisos.cosa('tar|' + t.id, ['0'])).ok, 'su aviso');
      await M.personal._p.cargarTK(); M.personal._p.abrirCard(t.id); const chip = () => q(`.pp-card .av-fila[data-av-ref="tar|${t.id}"]`), nat = () => q('.pp-card .pp-cfecha'); await hasta(chip, 3000, 'su chip'); igual(mvTxt(chip()), 'Ese día', 'antes');
      M.personal._p.editar(true); await hasta(nat, 3000, 'la tarjeta escribiendo');
      const momento_ = async () => { chip().click(); await hasta(() => q('.av-pop [data-av-op="0"] .av-cu'), 2000, 'el globo'); const x = mvTxt(q('.av-pop [data-av-op="0"]')); M.avisosUI.cerrar(); await espera(60); return x; };
      let pop = await hrCal(nat()); hrTecla(hrEscribe(pop, '17:30'), 'Enter'); await hasta(async () => (await rec()).hora === '17:30', 3000, 'la hora'); await hasta(() => mvTxt(chip()) === 'A su hora', 2000, 'con hora: ' + mvTxt(chip())); igual([chip().title, chip().getAttribute('aria-label'), !!nat()], ['Aviso: A su hora', 'Aviso: A su hora', true], 'su título, y sigue escribiendo'); ok(/^A su hora .*24 nov · 17:30$/.test(await momento_()), 'su momento');
      const f = nat(); f.value = '2026-11-25'; f.dispatchEvent(new W.Event('change', { bubbles: true })); await hasta(async () => (await rec()).fecha === '2026-11-25', 3000, 'el día'); await espera(80); { const x = await momento_(); ok(/25 nov · 17:30$/.test(x), 'al moverla: ' + x); }
      pop = await hrCal(nat()); pop.querySelector('.mx-sinh').click(); await hasta(async () => !('hora' in (await rec())), 3000, 'sin hora'); await hasta(() => mvTxt(chip()) === 'Ese día', 2000, 'al quitarla: ' + mvTxt(chip())); { const x = await momento_(); ok(/^Ese día .*25 nov · 09:00$/.test(x), 'sin hora: ' + x); } M.personal._p.cerrarCard(true);
    });
  });

  prueba('SF113', 'La campana de «Nueva tarea» del Mac (D-588, D-856): sin hora todavía, ofrece «Ese día»; al crearla, la tarea lleva su aviso', async () => {
    await tablero([pub(1, 'Foto', 10)]); await sinTareas(); await M._test.avBorrarTodo(); relojEn(siHoy);
    try {
      await hasta(() => M.avisosUI, 8000, 'avisos.js'); await paginaAbierta(); await M.personal.set({ vista: 'lista', plg: { ...M.personal.estado().plg, tareas: false } }); await geNueva('2026-11-25', ''); const cam = () => q('.pp-nueva [data-pp="naviso"]'); await hasta(cam, 2000, 'la campana');
      cam().click(); await hasta(() => q('.av-pop'), 2000, 'el globo'); q('.av-pop [data-av-modo="propio"]').click(); igual(siOps(q('.av-pop'))[0][0].slice(0, 7), 'Ese día', 'la primera'); if (siOps(q('.av-pop'))[0][1] !== 'true') q('.av-pop [data-av-op="0"]').click(); if (siOps(q('.av-pop'))[1][1] === 'true') q('.av-pop [data-av-op="1h"]').click(); q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre');
      igual(mvTxt(cam()), 'Ese día', 'la campana'); const i = q('[data-pp="nueva"]'); i.focus(); i.value = 'Tarea SF113'; i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); i.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await dqTrabajo();
      const t = await geTarea('Tarea SF113'); await hasta(() => json(M.avisos.propio('tar|' + t.id)) === '["0"]', 3000, 'su aviso: ' + json(M.avisos.propio('tar|' + t.id)));
    } finally { if (M.avisosUI) M.avisosUI.cerrar(); await geNueva('', ''); paginaCerrada(); relojVuelve(); await sinTareas(); await M._test.avBorrarTodo(); }
  });

  prueba('SF114', 'En «Avisos» del iPhone (D-856): la casilla de Tareas dice «Antes o a su hora» y su «cuándo» empieza por «A su hora», que se guarda y se ve en la fila y en el resumen; las sesiones, las entregas, las campañas y las facturas no la ofrecen', async () => {
    const key = await tableroMovil(); await M._test.avBorrarTodo();
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          for (const [pg, k] of [['ses', 'ses'], ['ent', 'ent'], ['cmp', 'cmp'], ['fac', 'cob']]) { await irMovil('#avisos/' + pg, `#movil [data-a="avcuando"][data-k="${k}"]`); clicCara(`#movil [data-a="avcuando"][data-k="${k}"]`); const h = await hojaCara('.mv-av-g1', 'la hoja de ' + k); igual([siFilas(h)[0][0], !!h.querySelector('[data-av-f="0"]')], ['1 h antes', false], k + ' la ofrece'); await hasta(() => h.classList.contains('on'), 1500, 'abierta'); ruEsc(); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'que se cierre'); }
          await irMovil('#avisos/tar', '#movil [data-a="avcuando"][data-k="tar"]'); const fila = () => mvTxt(W.document.querySelector('#movil [data-a="avcuando"][data-k="tar"]')); igual(fila(), 'Antes o a su hora 1 h antes', 'su casilla');
          clicCara('#movil [data-a="avcuando"][data-k="tar"]'); const h = await hojaCara('.mv-av-g1', 'la hoja'); await hasta(() => h.classList.contains('on'), 1500, 'abierta'); igual(mvTxt(h.querySelector('.ex')), 'Antes o a la hora de cada tarea; la que no tiene hora cuenta a las 09:00.', 'lo que dice'); igual(siFilas(h).map(x => x[0]), ['A su hora', '1 h antes', '3 h antes', '1 día antes', '1 semana antes', '1 mes antes', 'Personalizado'], 'las suyas');
          ok(h.querySelector('[data-av-f="0"]').getBoundingClientRect().height >= 44, 'su fila, de menos de 44'); h.querySelector('[data-av-f="0"]').click(); await espera(40); h.querySelector('[data-av-f="1h"]').click(); await espera(40); sinAviso(); h.querySelector('[data-av-a="listo"]').click(); await yeGuardado('«Guardado»');
          igual(M.avisos.ajustes().tipos.tar, { on: false, cuando: ['0'] }, 'lo guardado'); await hasta(() => fila() === 'Antes o a su hora A su hora', 4000, 'la fila: ' + fila()); sinAviso(); clicCara('#movil [data-a="avaj"][data-k="tar"]'); await yeGuardado('encenderlo');
          await irMovil('#avisos', '#movil [data-ir="avisos/tar"]'); igual(mvTxt(W.document.querySelector('#movil [data-ir="avisos/tar"]')), 'Tareas A su hora', 'el resumen');
        } finally { await C.fin(); }
      });
    } finally { await yeFin(); }
  });

  prueba('SF115', 'En la hoja de una tarea del iPhone (D-856, D-857): sin hora ofrece «Ese día», con su momento a las 09:00, y con hora «A su hora»; se guarda y la fila lo dice; con seis marcadas, las demás se apagan; sin fecha, también «Ese día»; un cambio que no llegó lo dice igual; una sesión no la ofrece', async () => {
    const key = await tableroMovil(); await sinTareas(); await M._test.avBorrarTodo(); await jzPone([{ id: 'tksf115a', txt: 'SF115 sin hora', fecha: '2026-11-12' }, { id: 'tksf115b', txt: 'SF115 con hora', fecha: '2026-11-12', hora: '18:45' }, { id: 'tksf115c', txt: 'SF115 sin fecha' }]); await taSes('ss-sf115', { txt: 'SF115 sesión', fecha: '2026-11-12', hora: '10:00', clientes: [CLIENTE], clase: 'foto' });
    try {
      await enMovilPagina(async () => {
        const C = await nubeCara(key);
        try {
          relojEn(siHoy); await M.movil.releer();
          const abre = async id => { await irMovil('#tareas', '#movil .titulo'); await irMovil('#tareas/semana', `#movil [data-a="tver"][data-id="${id}"]`); clicCara(`#movil [data-a="tver"][data-id="${id}"]`); const h = await hojaCara('[data-ed-abre="aviso"]', 'la hoja'); await hasta(() => h.classList.contains('on'), 1500, 'abierta'); h.querySelector('[data-ed-abre="aviso"]').click(); await espera(60); h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(h).length, 1500, 'su propio aviso'); return h; };
          for (const [id, nom, llega] of [['tksf115a', 'Ese día', 'Jue 12 nov · 09:00'], ['tksf115b', 'A su hora', 'Jue 12 nov · 18:45']]) {
            const h = await abre(id); igual(siFilas(h)[0], [nom, 'false', false], 'la primera de ' + id); h.querySelector('[data-av-f="0"]').click(); await espera(40); h.querySelector('[data-av-f="1h"]').click(); await espera(40); igual([yeMarcadas(h), mvTxt(h.querySelector('[data-ed-abre="aviso"] .v'))], [[`${nom} ${llega}`], `${nom} Su propio aviso`], 'marcada en ' + id);
            sinAviso(); h.querySelector('[data-ed-a="guardar"]').click(); await yeGuardado('«Guardado»'); igual(M.avisos.propio('tar|' + id), ['0'], 'lo guardado de ' + id); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'que se cierre');
          }
          const h = await abre('tksf115a'); igual(mvTxt(h.querySelector('[data-ed-abre="aviso"] .v')), 'Ese día Su propio aviso', 'la fila al volver'); for (const f of ['1h', '3h', '1d', '1s', '1m']) { h.querySelector(`[data-av-f="${f}"]`).click(); await espera(30); } igual([siFilas(h).filter(x => x[1] === 'true').length, siFilas(h)[6].slice(0, 3), mvTxt(h.querySelector('.mv-av-max'))], [6, ['Personalizado', 'false', true], 'Como mucho 6.'], 'con seis'); ruEsc(); await hasta(() => !W.document.querySelector('#movil .hoja') || W.document.querySelector('#movil .hoja.on [data-r="si"], #movil .hoja.on [data-r="descartar"], #movil .hoja.on [data-desc="si"]'), 3000, 'cerrada o su pregunta'); { const no = W.document.querySelector('#movil .hoja.on [data-r="si"], #movil .hoja.on [data-r="descartar"]'); if (no) { no.click(); await sinHoja(); } }
          // sin fecha tampoco tiene hora: «Ese día», también antes de elegirla
          await irMovil('#tareas/sinfecha', '#movil [data-a="tver"][data-id="tksf115c"]'); clicCara('#movil [data-a="tver"][data-id="tksf115c"]'); { const h = await hojaCara('[data-ed-abre="aviso"]', 'la hoja sin fecha'); await hasta(() => h.classList.contains('on'), 1500, 'abierta'); h.querySelector('[data-ed-abre="aviso"]').click(); await espera(60); h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(h).length, 1500, 'su propio aviso'); igual(siFilas(h)[0][0], 'Ese día', 'la primera de una sin fecha'); ruEsc(); await hasta(() => !W.document.querySelector('#movil .hoja') || W.document.querySelector('#movil .hoja.on [data-r="si"], #movil .hoja.on [data-r="descartar"], #movil .hoja.on [data-desc="si"]'), 3000, 'cerrada o su pregunta'); const no = W.document.querySelector('#movil .hoja.on [data-r="si"], #movil .hoja.on [data-r="descartar"]'); if (no) { no.click(); await sinHoja(); } }
          // lo que dice un cambio que no llegó: como en su hoja
          W.localStorage.setItem('mesa-movil-ops6', JSON.stringify(['a', 'b'].map((k, i) => ({ id: 'opsf115' + k, at: Date.now() + i, estado: 'quedo', slot: 'tar|tksf115' + k, campo: 'avisoCosa', valor: { cuando: ['0', '1d'] }, visto: { cuando: ['0'] }, nombre: 'SF115' + k })))); await M.movil._C.sinsubir(); { const h = await hojaCara('[data-des]', 'la hoja sin subir'); igual([...h.querySelectorAll('.grupo .por')].map(mvTxt), ['Ese día · 1 día antes', 'A su hora · 1 día antes'], 'lo que dice sin subir'); } W.localStorage.removeItem('mesa-movil-ops6'); await hasta(() => W.document.querySelector('#movil .hoja.on'), 1500, 'abierta'); W.document.querySelector('#movil .hoja.on [data-a2="cancelar"]').click(); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, 'que se cierre');
          await irMovil('#ses/ss-sf115', '#movil [data-a="avcosa"]'); clicCara('#movil [data-a="avcosa"]'); const s = await hojaCara('[data-av-m="propio"]', 'la hoja de la sesión'); await hasta(() => s.classList.contains('on'), 1500, 'abierta'); s.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(s).length, 1500, 'el suyo'); ok(!s.querySelector('[data-av-f="0"]') && siFilas(s)[0][0] === '1 h antes', 'una sesión la ofrece');
        } finally { await C.fin(); }
      });
    } finally { relojVuelve(); await sinTareas(); await yeFin(); }
  });

  prueba('SF116', 'La campana de la barra de Tareas del iPhone (D-581, D-856): una tarea nueva, aún sin hora, ofrece «Ese día»; la campana lo dice y la tarea se crea con él', async () => {
    await gdEnCara(async C => {
      await irMovil('#tareas/sinfecha', '#movil .mv-nb[data-nb="t"] [data-nueva]'); gdEscribe('Tarea SF116'); await gdFecha('2026-11-12'); clicCara('#movil .mv-nb[data-nb="t"] [data-a="naviso"]'); const h = await hojaCara('[data-av-m="propio"]', 'la hoja de la campana'); await hasta(() => h.classList.contains('on'), 1500, 'abierta'); h.querySelector('[data-av-m="propio"]').click(); await hasta(() => yeMarcadas(h).length, 1500, 'dibujado');
      igual(siFilas(h)[0][0], 'Ese día', 'la primera'); h.querySelector('[data-av-f="0"]').click(); await espera(40); h.querySelector('[data-av-f="1h"]').click(); await espera(40); h.querySelector('[data-av-a="listo"]').click(); await hasta(() => !W.document.querySelector('#movil .hoja.on'), 3000, '«Listo»'); await espera(60);
      const b = W.document.querySelector('#movil .mv-nb[data-nb="t"] [data-a="naviso"]'); igual([mvTxt(b), b.getAttribute('aria-label')], ['Ese día', 'Aviso: Ese día'], 'la campana'); sinAviso(); await gdCrea(); await hasta(async () => (await tareaDe('Tarea SF116')).length, 15000, 'crearla'); const t = (await tareaDe('Tarea SF116'))[0]; await hasta(() => json(M.avisos.propio('tar|' + t.id)) === '["0"]', 8000, 'su aviso: ' + json(M.avisos.propio('tar|' + t.id)));
    });
  });

  prueba('SF117', 'Lo que pide Finanzas (D-847, D-857): un aviso «a su hora» entra por el buzón, queda guardado y arriba, otra vez es «ya», y con otra cosa en la Mesa no la pisa', async () => {
    await shMac(async ({ u, sv, pide }) => {
      const ref = 'tar|' + u.id, r = await pide('avisoCosa', ref, { cuando: ['0'] }, { cuando: null }); igual([r.estado, !!(r.respuesta || {}).ya], ['hecha', false], json(r.respuesta)); igual([M.avisos.propio(ref), ((sv.reg.get('avisos|c|' + ref) || {}).valor || {}).cuando], [['0'], ['0']], 'guardado y arriba');
      const r2 = await pide('avisoCosa', ref, { cuando: ['0'] }, { cuando: null }); igual([r2.estado, r2.respuesta.ya], ['hecha', true], 'otra vez: ' + json(r2.respuesta)); const r3 = await pide('avisoCosa', ref, { cuando: ['1d'] }, { cuando: ['1h'] }); igual([r3.estado, r3.respuesta.motivo, r3.respuesta.ahora, M.avisos.propio(ref)], ['rechazada', 'cambio', { cuando: ['0'] }, ['0']], 'con otra cosa: ' + json(r3.respuesta));
    });
  });

  prueba('SF118', '«Exportar» v39 e IndexedDB 44 (D-858, criterio de D-060): «A su hora» va y vuelve entera, la de una tarea y la del tipo; un archivo v38 entra como siempre; uno mal escrito se rechaza; una Mesa anterior no abre esta base', async () => {
    await siCon(async () => {
      await jzPone([{ id: 'tksf118', txt: 'SF118', fecha: '2026-11-09', hora: '10:00' }]); ok((await M.avisos.cosa('tar|tksf118', ['0', '1d'])).ok && (await M.avisos.tipo('tar', { on: true, cuando: ['0'] })).ok, 'los avisos'); const los = async () => { await M.avisos.leer(); return [M.avisos.propio('tar|tksf118'), M.avisos.ajustes().tipos.tar]; }, antes = await los(), D0 = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()); igual([D0.v, M._in.xfer.IDB], [39, 44], 'las versiones'); igual(antes, [['0', '1d'], { on: true, cuando: ['0'] }], 'antes');
      await M._test.avBorrarTodo(); let r = await M.importData(D0, { confirm: false }); ok(r && !r.error, 'importar: ' + json(r)); igual(await los(), antes, 'la vuelta no es la ida');
      const v38 = JSON.parse(json(D0)); v38.v = 38; v38.avisos = v38.avisos.map(a => (a.ref ? { ...a, cuando: ['1h'] } : { ...a, tipos: { ...a.tipos, tar: { on: true, cuando: ['3h'] } } })); await M._test.avBorrarTodo(); r = await M.importData(v38, { confirm: false }); ok(r && !r.error, 'un v38 no entra: ' + json(r)); igual(await los(), [['1h'], { on: true, cuando: ['3h'] }], 'el v38');
      const mal = JSON.parse(json(D0)); mal.avisos.find(a => a.ref).cuando = ['00']; r = await M.importData(mal, { confirm: false }); ok(r && /dañado/.test(r.error || ''), 'entra uno mal escrito: ' + json(r)); igual((await new Promise(res => { const o = W.indexedDB.open('mesa-feed', 43); o.onsuccess = () => { o.result.close(); res('abrió'); }; o.onerror = () => res(o.error && o.error.name); })), 'VersionError', 'una Mesa con IndexedDB 43 abre esta base');
    });
  });
  // ---- /sin-frontera · lote 6 ----

  // ---- sin-frontera · lote 10 ----
  // Los cobros que Finanzas crea, cambia y borra (D-878 a D-882): por el buzón, en el Mac y en el iPhone, y directos en el núcleo. Lo que va
  // y vuelve pasa por un jsonb, como en el servidor: con las claves en otro orden (las cortas primero)
  const siJb = v => Array.isArray(v) ? v.map(siJb) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map(k => [k, siJb(v[k])])) : v;
  const siRec = id => M._in.idbGet('cobros', id), siQue = (r, fuera = ['id', 'at']) => { const x = { ...r }; fuera.forEach(k => { delete x[k]; }); return json(siJb(x)); };
  const siCobro = (id, o = {}) => ({ id, cliente: CLIENTE, periodo: '', concepto: 'Edición ' + id, creada: '2026-11-02', importe: 605, base: 500, iva: 21, factura: '', emitida: '', vence: '', cobrada: '', pdf: '', ...o });
  const siEl = (importe, cobrada = '', o = {}) => ({ importe, cobrada, emitida: '', factura: '', ...o });   // lo que Kevin vio al borrarlo
  const siTodo = async () => json([await M._in.idbAll('cobros'), (await M._in.idbAll('cfacturas')).map(f => f.id)]);
  // la Mesa del Mac de los lotes 2 y 4, con su acuerdo de cada mes, un esporádico con IVA, otro sin él, dos sesiones y una reunión
  const siMac = async fn => {
    await hasta(() => M.cobrosUI && M.controles && M.web && M.web.paquete, 8000, 'cobros.js y web.js'); await M._test.cobBorrarTodo();
    try {
      await shMac(async C => {
        const a = await M.cobros.acuerdo(CLIENTE, { pago: 'mensual', importe: 605, base: 500, iva: 21, dia: 5, plazo: 15, desde: '2026-10', renueva: true }); ok(a && a.ok, 'el acuerdo: ' + json(a));
        await sgEsp('es-sfcon', 'Esporádico SF'); const e = await sgEsp('es-sfsin', 'Esporádico sin IVA'); await M.personal._p.hacer([{ id: e.id, despues: { ...e, sinIva: true } }]);
        const ses = (txt, clase, o = {}) => M.sesiones._test.crear({ cliente: CLIENTE, txt, clase, fecha: '2026-11-20', hora: '10:00', ...o }), sv = await ses('Sesión de vídeo SF', 'video'), sf = await ses('Sesión de fotos SF', 'foto'), re = await ses('Reunión SF', 'reunion'), sz = await ses('Sesión de otro SF', 'foto', { cliente: 'sf-zeta' });
        const pide = (campo, slot, valor, visto, o) => C.pide(campo, slot, siJb(valor), visto === undefined ? undefined : siJb(visto), o);
        const arriba = slot => { const x = C.sv.reg.get('cobros|' + slot); return x ? siQue(x.valor, []) : null; };
        const si = async (que, ...x) => { const r = await pide(...x); igual([r.estado, !!(r.respuesta || {}).ya], ['hecha', false], `${que}: ${json(r.respuesta || r.ronda)}`); const rec = await siRec(x[1]); igual(arriba(x[1]), siQue(rec, []), que + ', arriba'); igual(siQue(CB().get(x[1]), []), siQue(rec, []), que + ', en lo que pinta la Mesa'); return { rec, res: r.respuesta }; };
        const ya = async (que, ...x) => { const t = await siTodo(), r = await pide(...x); igual([r.estado, (r.respuesta || {}).ya], ['hecha', true], `${que}: ${json(r.respuesta)}`); igual(await siTodo(), t, que + ' escribe'); return r.respuesta; };
        const no = async (que, motivo, frase, ahora, ...x) => { const t = await siTodo(); let r = await pide(...x); if (/ya tiene/.test(frase.source)) { igual(r.estado, 'espera', que + ', la primera vez'); igual(await siTodo(), t, que + ' escribe'); await C.n.buzon(); r = C.B.de(r.id); } igual([r.estado, (r.respuesta || {}).motivo], ['rechazada', motivo], `${que}: ${json(r.respuesta)}`); ok(frase.test(r.respuesta.error) && /^[A-ZÁÉÍÓÚÑ¿].*[.!?]$/.test(r.respuesta.error), `${que}, su frase: ${r.respuesta.error}`); if (ahora !== undefined) igual(siQue(r.respuesta.ahora, []), siQue(ahora, []), que + ', lo que hay'); igual(await siTodo(), t, que + ' escribe'); };
        const av = shAvisos(), sin = () => ok(!av.nuevos(), 'avisa de algo: ' + av.dice()); if (await fn({ ...C, pide, si, ya, no, arriba, sin, ses: { sv, sf, re, sz } }) !== 'ya mirado') sin();
      });
    } finally { M._in.closeDetail(); await M._test.cobBorrarTodo(); }
  };
  const siPagos = async () => { const p = await M.web.paquete(M._in.S); ok(!p.error, 'el paquete: ' + json(p.error)); return p.pagos; };
  const siTabla = async cli => { await CB().dlgCliente(cli || CLIENTE, 'cobros'); return hasta(jcCob, 3000, '«Cobros puntuales»'); }, siCasilla = (id, k) => q(`tr.co-f[data-id="${id}"] [data-co="${k}"]`);

  prueba('SF200', 'Un cobro suelto que crea Finanzas (D-878) queda igual, campo a campo, que el que Kevin hace en «Cobros» del Mac: lo escrito es la base y su IVA es el del cliente, también en un esporádico y en uno «Sin IVA»; nace sin emitir, o con sus fechas si las lleva; pedido otra vez no hace otro, y uno ya borrado no vuelve', async () => {
    await siMac(async ({ si, ya, B }) => {
      await siTabla(); const antes = new Set(CB().vivos(CLIENTE).map(r => r.id)); (await jcMenu()).find(b => b.dataset.a === '__libre' || /Otro concepto/.test(b.textContent)).click();
      const mano = await hasta(() => CB().vivos(CLIENTE).find(r => !antes.has(r.id)), 3000, 'el hecho a mano'); await hasta(() => siCasilla(mano.id, 'con'), 3000, 'su fila'); coCambiar(siCasilla(mano.id, 'con'), 'Edición  extra SF200 '); await hasta(() => CB().get(mano.id).concepto === 'Edición extra SF200', 3000, 'su concepto'); coCambiar(siCasilla(mano.id, 'imp'), '1.250,50'); await hasta(() => CB().get(mano.id).base === 1250.5, 3000, 'su importe'); M._in.closeDetail();
      const v = { id: 'co-sf200uno', cliente: CLIENTE, concepto: 'Edición  extra SF200 ', importe: '1.250,50' }, { rec, res } = await si('uno suelto', 'cobNuevo', v.id, v); igual(res, {}, 'su respuesta');
      igual(siQue(rec), siQue(await siRec(mano.id)), 'el de Finanzas y el hecho a mano'); igual([rec.importe, rec.base, rec.iva, rec.periodo, rec.creada, CB().estado(rec).k], [1513.11, 1250.5, 21, '', '2026-11-05', 'sinemitir'], 'lo que guarda');
      await ya('el mismo otra vez', 'cobNuevo', v.id, v); for (const o of [{ importe: '10' }, { importe: '' }, { cliente: 'ya-no-esta' }]) await ya('el mismo con ' + json(o), 'cobNuevo', v.id, { ...v, ...o });
      for (const [id, cliente, importe, sale] of [['co-sf200esp', 'es-sfcon', 100, [121, 100, 21]], ['co-sf200sin', 'es-sfsin', '100', [100, 100, 0]]]) { const { rec: r } = await si('de ' + cliente, 'cobNuevo', id, { id, cliente, concepto: 'Montaje', importe }); igual([r.importe, r.base, r.iva, r.cliente], [...sale, cliente], 'de ' + cliente); }
      { const x = await M.cobros.sinIva('sf-zeta', true); ok(x.ok, json(x)); const { rec: r } = await si('de un mensual sin IVA', 'cobNuevo', 'co-sf200zeta', { id: 'co-sf200zeta', cliente: 'sf-zeta', concepto: 'Montaje', importe: '80,5' }); igual([r.importe, r.base, r.iva], [80.5, 80.5, 0], 'de un mensual sin IVA'); await M.cobros.sinIva('sf-zeta', false); }
      { const { rec: r } = await si('ya emitido', 'cobNuevo', 'co-sf200emi', { id: 'co-sf200emi', cliente: CLIENTE, concepto: 'Con fechas', importe: 50, emitida: '2026-11-05', vence: '2026-11-20' }); igual([r.emitida, r.vence, CB().estado(r).k], ['2026-11-05', '2026-11-20', 'pendiente'], 'ya emitido'); }
      igual((await si('un concepto largo', 'cobNuevo', 'co-sf200lar', { id: 'co-sf200lar', cliente: CLIENTE, concepto: 'Largo '.repeat(40), importe: 5 })).rec.concepto, 'Largo '.repeat(20).trim(), 'hasta 120, como el Mac');
      await CB().borrar(v.id); await ya('uno que en la Mesa ya se borró', 'cobNuevo', v.id, v); ok((await siRec(v.id)).borrado, 'volvió'); igual(B.l.filter(p => p.estado === 'espera').length, 0, 'algo se quedó esperando');
    });
  });

  prueba('SF201', 'El cobro de una sesión (D-878): lleva su nombre y su sesión, igual que en el Mac; nunca dos de la misma, ni de una reunión, ni de una sesión de otro cliente o que ya no está; y uno suelto sin concepto, sin importe, con una fecha que no existe, de un cliente que no está o con algo que la Mesa no conoce, se rechaza entero y no escribe', async () => {
    await siMac(async ({ si, no, ses }) => {
      await siTabla(); (await jcMenu()).find(b => b.dataset.a === ses.sf.id || b.textContent.includes('Sesión de fotos SF')).click(); const mano = await hasta(() => CB().vivos(CLIENTE).find(r => r.periodo === ses.sf.id), 3000, 'el de la sesión, a mano'); await hasta(() => siCasilla(mano.id, 'imp'), 3000, 'su fila'); coCambiar(siCasilla(mano.id, 'imp'), '350'); await hasta(() => CB().get(mano.id).base === 350, 3000, 'su importe'); M._in.closeDetail();
      const v = { id: 'co-sf201ses', cliente: CLIENTE, sesion: ses.sv.id, importe: 350 }, { rec } = await si('el de una sesión', 'cobNuevo', v.id, v);
      igual(siQue(rec, ['id', 'at', 'periodo', 'concepto']), siQue(await siRec(mano.id), ['id', 'at', 'periodo', 'concepto']), 'el de Finanzas y el hecho a mano'); igual([rec.periodo, rec.concepto, 'creada' in rec], [ses.sv.id, 'Sesión de vídeo SF', false], 'su sesión');
      const x = (id, o) => { const y = { id, cliente: CLIENTE, concepto: 'SF201', importe: 10, ...o }; for (const k in y) if (y[k] === undefined) delete y[k]; return ['cobNuevo', id, y]; }, s = (id, sesion, o) => x(id, { concepto: undefined, sesion, ...o });
      await no('otro de la misma sesión', 'no', /ya tiene su cobro/, undefined, ...s('co-sf201b', ses.sv.id)); await no('el de una hecha a mano', 'no', /ya tiene su cobro/, undefined, ...s('co-sf201c', ses.sf.id)); await no('de una reunión', 'no', /reunión no tiene cobro/, undefined, ...s('co-sf201d', ses.re.id));
      await no('de la sesión de otro', 'no', /no es de ese cliente/, undefined, ...s('co-sf201e', ses.sz.id)); await no('de una sesión que no está', 'no', /sesión ya no está/, undefined, ...s('co-sf201f', 'ses-no-esta')); await no('de una tarea', 'no', /sesión ya no está/, undefined, ...s('co-sf201g', (await sgTres()).u.id)); await no('de una sesión, con otro concepto', 'no', /nombre de la sesión/, undefined, ...s('co-sf201h', ses.sz.id, { cliente: 'sf-zeta', concepto: 'Otro' }));
      await no('sin concepto', 'no', /necesita su concepto/, undefined, ...x('co-sf201i', { concepto: '  ' })); await no('de un cliente que no está', 'no', /Ese cliente ya no está/, undefined, ...x('co-sf201j', { cliente: 'no-esta' })); await no('de una sesión como cliente', 'no', /Ese cliente ya no está/, undefined, ...x('co-sf201k', { cliente: ses.sv.id }));
      for (const importe of ['', 0, '0', 'mucho', '-5', -5, null, '1e3', undefined, 2e9]) await no('un importe ' + json(importe), 'no', /importe/i, undefined, ...x('co-sf201l', { importe }));
      for (const f of ['2026-02-31', '2026-13-01', '05/11/2026', '1926-11-05', 5]) for (const k of ['emitida', 'vence']) await no(`${k} ${f}`, 'no', /fecha/i, undefined, ...x('co-sf201m', { [k]: f }));
      await no('vence antes de emitirse', 'no', /antes de emitirse/, undefined, ...x('co-sf201n', { emitida: '2026-11-10', vence: '2026-11-09' })); await no('algo que no conoce', 'no', /no conoce/, undefined, ...x('co-sf201o', { cobrada: '2026-11-05' }));
      await no('sin decir bien cuál es', 'no', /cuál es/, undefined, 'cobNuevo', 'co-sf201p', { id: 'co-sf201otro', cliente: CLIENTE, concepto: 'x', importe: 1 }); await no('con un id que no es de un cobro', 'no', /cuál es/, undefined, ...x(CLIENTE + '-2026-11')); await no('sin nada', 'no', /cuál es/, undefined, 'cobNuevo', 'co-sf201q', null);
    });
  });

  prueba('SF202', 'Cambiar el importe desde Finanzas (D-879) hace lo que escribirlo en la tabla del Mac: la base si lleva su IVA aparte (al 21 % o sin él), el total si es de los de antes, y vacío lo deja sin importe; lo demás del cobro no se toca (campaña, efectivo, PDF, número, fechas), tampoco emitido o ya cobrado; lo mismo otra vez es «ya»', async () => {
    await siMac(async ({ si, ya, no }) => {
      const tipos = { base: { importe: 605, base: 500, iva: 21 }, sin: { importe: 300, base: 300, iva: 0 }, antes: { importe: 380, base: undefined, iva: undefined }, vacio: { importe: 0, base: undefined, iva: 21 }, vacio0: { importe: 0, base: undefined, iva: 0 }, nada: { importe: 0, base: undefined, iva: undefined } };
      const lleno = { factura: 'SF-202', emitida: '2026-11-01', vence: '2026-11-15', cobrada: '2026-11-04', efectivo: true, campana: 'cmpsf202', pdf: 'cf-sf202' }, ve = r => ({ iva: r.iva === 21 || r.iva === 0 ? r.iva : null, base: r.base > 0 ? r.base : null, importe: r.importe });
      for (const [t, o] of Object.entries(tipos)) for (const [n, w] of [['mano', 'm'], ['fin', 'f']]) { const r = siCobro(`co-sf202${t}${w}`, { ...lleno, concepto: 'Edición ' + t, ...o }); for (const k in r) if (r[k] === undefined) delete r[k]; await CB().guardar(r); }
      await siTabla(); const esc = { base: ['640', '1.470,5'], sin: ['310,10', ''], antes: ['400', '1.000'], vacio: ['250'], vacio0: ['250'], nada: ['90,90'] };
      for (const [t, l] of Object.entries(esc)) for (const txt of l) {
        const a = `co-sf202${t}m`, b = `co-sf202${t}f`, at = CB().get(a).at, visto = ve(CB().get(b)); await hasta(() => siCasilla(a, 'imp'), 3000, 'la casilla de ' + t); coCambiar(siCasilla(a, 'imp'), txt); await hasta(() => CB().get(a).at !== at, 3000, `«${txt}» a mano en ${t}`);
        const { rec } = await si(`«${txt}» en ${t}`, 'cobCantidad', b, { importe: txt }, visto); igual(siQue(rec), siQue(await siRec(a)), `«${txt}» en ${t}: Finanzas y a mano`); igual([rec.campana, rec.efectivo, rec.pdf, rec.factura, rec.cobrada, rec.emitida], ['cmpsf202', true, 'cf-sf202', 'SF-202', '2026-11-04', '2026-11-01'], `lo demás de ${t}`);
        await ya(`«${txt}» otra vez en ${t}`, 'cobCantidad', b, { importe: txt }, visto); await ya(`lo que ya hay en ${t}`, 'cobCantidad', b, { importe: txt }, ve(CB().get(b)));
      }
      M._in.closeDetail(); igual((({ importe, base, iva }) => [importe, base, iva])(await siRec('co-sf202basef')), [1779.31, 1470.5, 21], 'la base, con su IVA');
      igual([(await si('como número', 'cobCantidad', 'co-sf202antesf', { importe: 12.5 }, ve(CB().get('co-sf202antesf')))).rec.importe], [12.5], 'como número');
      const v = ve(CB().get('co-sf202basef')); for (const importe of ['mucho', -1, '-1', null, undefined, NaN, 2e9, {}]) await no('un importe ' + json(importe), 'no', /importe/i, undefined, 'cobCantidad', 'co-sf202basef', { importe }, v); await no('uno que no está', 'no_existe', /Ya no está/, undefined, 'cobCantidad', 'co-sf202noesta', { importe: 5 }, v);
    });
  });

  prueba('SF203', 'Un importe se cambia sobre lo que Kevin vio (D-879): si en la Mesa ha cambiado se queda lo de la Mesa y se dice lo que hay; también si solo se separó su IVA con el mismo total (lo escrito pasaría de total a base); da igual en qué orden vuelvan las claves, y sin decir lo que vio no se cambia nada', async () => {
    await siMac(async ({ si, ya, no }) => {
      await CB().guardar(siCobro('co-sf203a')); await CB().guardar(siCobro('co-sf203b', { base: undefined, iva: undefined })); const v = { importe: 605, base: 500, iva: 21 }, total = { importe: 605, base: null, iva: null };
      await CB().parche('co-sf203a', { base: 700, importe: 847 }); await no('cambiado en la Mesa', 'cambio', /ha cambiado en la Mesa/, { importe: 847, base: 700, iva: 21 }, 'cobCantidad', 'co-sf203a', { importe: 600 }, v); await ya('el Mac puso lo mismo', 'cobCantidad', 'co-sf203a', { importe: '700' }, v);
      const r = await M.cobros.separar(CLIENTE, 'co-sf203b', 'incluido'); ok(r.ok, 'separar: ' + json(r)); igual(CB().get('co-sf203b').importe, 605, 'el mismo total'); await no('separado mientras tanto', 'cambio', /ha cambiado/, v, 'cobCantidad', 'co-sf203b', { importe: 650 }, total);
      for (const mal of [undefined, null, 605, {}, { importe: 605 }, { importe: 605, base: 500 }]) await no('visto ' + json(mal), 'no', /Falta saber qué había/, undefined, 'cobCantidad', 'co-sf203b', { importe: 650 }, mal);
      igual((await si('con lo que hay', 'cobCantidad', 'co-sf203b', { importe: 650 }, v)).rec.importe, 786.5, 'con lo que hay');
    });
  });

  prueba('SF204', 'Emitir un cobro desde Finanzas, o quitarle las fechas (D-880): «Emitida» y «Vence» van juntas, cada una un día que existe o vacía, y nunca vence antes de emitirse; lo demás no se toca; lo cambiado en la Mesa no se pisa; «Vence» sola sigue sin poder vaciarse', async () => {
    await siMac(async ({ si, ya, no }) => {
      const id = 'co-sf204', nada = { emitida: '', vence: '' }, dos = { emitida: '2026-11-05', vence: '2026-11-20' }; await CB().guardar(siCobro(id, { campana: 'cmpsf204', factura: 'SF-204' })); const r0 = siQue(await siRec(id), ['at', 'emitida', 'vence']);
      let r = (await si('emitirlo', 'cobFechas', id, dos, nada)).rec; igual([r.emitida, r.vence, CB().estado(r).k], ['2026-11-05', '2026-11-20', 'pendiente'], 'emitido'); igual(siQue(r, ['at', 'emitida', 'vence']), r0, 'lo demás'); await ya('otra vez', 'cobFechas', id, dos, nada);
      r = (await si('las dos más tarde', 'cobFechas', id, { emitida: '2026-12-01', vence: '2026-12-16' }, dos)).rec; igual(CB().estado(r).k, 'sinemitir', 'una emisión por llegar'); r = (await si('sin fechas otra vez', 'cobFechas', id, nada, { emitida: '2026-12-01', vence: '2026-12-16' })).rec; igual([r.emitida, r.vence, CB().estado(r).k], ['', '', 'sinemitir'], 'sin fechas');
      r = (await si('solo «Emitida»', 'cobFechas', id, { emitida: '2026-11-05', vence: '' }, nada)).rec; igual(CB().estado(r).k, 'pendiente', 'solo «Emitida»'); const v = { emitida: '2026-11-05', vence: '' };
      await no('vence antes', 'no', /Vence antes de emitirse/, undefined, 'cobFechas', id, { emitida: '2026-11-05', vence: '2026-11-04' }, v); for (const f of ['2026-02-31', '2026-13-01', 'mañana', null, undefined, 5, '1926-11-05']) { await no('emitida ' + json(f), 'no', /fecha/i, undefined, 'cobFechas', id, { emitida: f, vence: '' }, v); await no('vence ' + json(f), 'no', /fecha/i, undefined, 'cobFechas', id, { emitida: '', vence: f }, v); }
      await CB().parche(id, { vence: '2026-11-30' }); await no('cambiado en la Mesa', 'cambio', /ha cambiado/, { emitida: '2026-11-05', vence: '2026-11-30' }, 'cobFechas', id, dos, v); for (const mal of [undefined, {}, { emitida: '2026-11-05' }]) await no('visto ' + json(mal), 'no', /Falta saber/, undefined, 'cobFechas', id, dos, mal);
      await no('«Vence» sola, vacía', 'no', /fecha/i, undefined, 'cobVence', id, { vence: '' }, { vence: '2026-11-30' }); await no('uno que no está', 'no_existe', /Ya no está/, undefined, 'cobFechas', 'co-sf204noesta', dos, nada);
    });
  });

  prueba('SF205', 'Borrar un cobro desde Finanzas y devolverlo (D-881, D-882): la respuesta trae el cobro entero; al devolverlo vuelve con su campaña, su número, sus fechas y su efectivo, y desde D-894 también con su PDF, que espera con su lápida (antes se borraba, y lo decía); dos veces cada cosa es «ya»', async () => {
    await siMac(async ({ si, ya, no, arriba, ses }) => {
      const id = 'co-sf205', lleno = siCobro(id, { factura: 'SF-205', emitida: '2026-11-01', vence: '2026-11-15', cobrada: '2026-11-04', efectivo: true, campana: 'cmpsf205' }); await CB().guardar(lleno); const p = await M.cobros.adjuntar(id, pdfDe('sf205'), 'sf205.pdf'); ok(p.ok, 'su PDF: ' + json(p)); const antes = await siRec(id), v = siEl(605, '2026-11-04', { emitida: '2026-11-01', factura: 'SF-205' });
      const { rec: lap, res } = await si('borrarlo', 'cobEliminar', id, true, v); igual([lap.borrado, lap.cliente, lap.pdf, !!(await M._in.idbGet('cfacturas', p.pdf))], [true, CLIENTE, p.pdf, true], 'la lápida y su PDF'); igual(siQue(res.rec, []), siQue(antes, []), 'lo que trae la respuesta'); ok(json(res).length < 2000, 'la respuesta lleva de más: ' + json(res).length);
      igual((await ya('borrarlo otra vez', 'cobEliminar', id, true, v)).rec, undefined, 'otra vez, sin nada que devolver'); await ya('uno que nunca estuvo', 'cobEliminar', 'co-sf205nunca', true, v);
      const { rec, res: r2 } = await si('devolverlo', 'cobDevolver', id, { rec: siJb(res.rec) }, { existe: false }); igual(siQue(rec, ['at']), siQue(antes, ['at']), 'vuelve como era'); ok(rec.at > lap.at, 'más viejo que su lápida'); igual(r2, {}, 'con su PDF, avisa');
      await ya('devolverlo otra vez', 'cobDevolver', id, { rec: res.rec }, { existe: false }); await CB().guardar(siCobro('co-sf205b')); const b = await si('uno sin PDF', 'cobEliminar', 'co-sf205b', true, siEl(605, '')); igual((await si('su vuelta', 'cobDevolver', 'co-sf205b', { rec: b.res.rec }, { existe: false })).res, {}, 'sin PDF no dice nada');
      // el de una sesión: si mientras tanto se le hizo otro, no vuelve; ni el de un cliente que ya no está, ni lo que no es ese cobro
      await CB().guardar(siCobro('co-sf205s', { periodo: ses.sv.id, creada: undefined })); const s = (await si('el de una sesión', 'cobEliminar', 'co-sf205s', true, siEl(605, ''))).res.rec; await CB().guardar(siCobro('co-sf205t', { periodo: ses.sv.id })); await no('con otro en su sesión', 'no', /ya tiene otro cobro/, undefined, 'cobDevolver', 'co-sf205s', { rec: s }, { existe: false }); await CB().borrar('co-sf205t'); await si('sin el otro', 'cobDevolver', 'co-sf205s', { rec: s }, { existe: false });
      await CB().borrar('co-sf205b'); for (const mal of [null, {}, { ...lleno }, { ...b.res.rec, cliente: 'sf-zeta' }, { ...b.res.rec, importe: 'mucho' }, { ...b.res.rec, base: 900 }, { ...b.res.rec, emitida: '2026-02-31' }, { ...b.res.rec, borrado: true }, { ...b.res.rec, periodo: 5 }, { ...b.res.rec, periodo: '2026-13' }, { ...b.res.rec, hasta: '2026-12' }, { ...b.res.rec, periodo: '2026-11', hasta: '2026-10' }]) await no('devolver ' + json(mal), 'no', /Nada que devolver/, undefined, 'cobDevolver', 'co-sf205b', { rec: mal }, { existe: false });
      await no('uno que nunca estuvo', 'no_existe', /Ya no está/, undefined, 'cobDevolver', 'co-sf205nunca', { rec: { ...lleno, id: 'co-sf205nunca' } }, { existe: false }); ok((await siRec('co-sf205b')).borrado && !arriba('co-sf205nunca'), 'volvió algo');
      { await CB().guardar(siCobro('co-sf205e', { cliente: 'es-sfcon' })); const e = (await si('el de un esporádico', 'cobEliminar', 'co-sf205e', true, siEl(605, ''))).res.rec; await M.personal._p.hacer([{ id: 'es-sfcon', despues: null }]); await no('de un cliente que ya no está', 'no', /Ese cliente ya no está/, undefined, 'cobDevolver', 'co-sf205e', { rec: e }, { existe: false }); }
    });
  });

  prueba('SF206', 'Borrar desde Finanzas (D-881): si mientras tanto se cobró, se emitió, se le puso su número o cambió su importe, no se borra y se dice lo que hay; la factura de un mes de un acuerdo mensual, borrada, no la vuelve a hacer la Mesa (D-533), y no vuelve si su mes ya tiene otra (D-882)', async () => {
    await siMac(async ({ si, no }) => {
      const id = 'co-sf206', v = siEl(605, ''); await CB().guardar(siCobro(id)); await CB().parche(id, { cobrada: '2026-11-05' }); await no('cobrado mientras tanto', 'cambio', /ha cambiado/, siEl(605, '2026-11-05'), 'cobEliminar', id, true, v); await CB().parche(id, { cobrada: '', base: 100, importe: 121 }); await no('con otro importe', 'cambio', /ha cambiado/, siEl(121, ''), 'cobEliminar', id, true, v); await CB().parche(id, { emitida: '2026-11-05' }); await no('emitido mientras tanto', 'cambio', /ha cambiado/, siEl(121, '', { emitida: '2026-11-05' }), 'cobEliminar', id, true, siEl(121)); await CB().parche(id, { emitida: '', factura: 'SF-206' }); await no('con número mientras tanto', 'cambio', /ha cambiado/, siEl(121, '', { factura: 'SF-206' }), 'cobEliminar', id, true, siEl(121)); ok(!(await siRec(id)).borrado, 'se borró');
      for (const mal of [undefined, {}, { importe: 121 }, { importe: 121, cobrada: '' }, true]) await no('visto ' + json(mal), 'no', /Falta saber/, undefined, 'cobEliminar', id, true, mal);
      const mes = () => CB().solasDe().filter(r => r.cliente === CLIENTE).map(r => r.periodo); await CB().guardar(siCobro('co-sf206o', { periodo: '2026-10', concepto: '', creada: undefined })); ok(mes().includes('2026-11'), 'la Mesa no haría la de noviembre: ' + json(mes())); await CB().guardar(siCobro('co-sf206n', { periodo: '2026-11', concepto: '', creada: undefined })); igual(mes().includes('2026-11'), false, 'con la de noviembre'); const n = (await si('la de un mes', 'cobEliminar', 'co-sf206n', true, v)).res.rec; igual(mes().includes('2026-11'), false, 'borrada, la Mesa la haría otra vez');
      for (const o of [{ periodo: '2026-11' }, { periodo: '2026-09', hasta: '2026-12' }]) { await CB().guardar(siCobro('co-sf206z', { concepto: '', creada: undefined, ...o })); await no('con otra en su mes, ' + json(o), 'no', /ya tiene otra factura/, undefined, 'cobDevolver', 'co-sf206n', { rec: n }, { existe: false }); await CB().borrar('co-sf206z'); }
      await si('sin la otra', 'cobDevolver', 'co-sf206n', { rec: n }, { existe: false });
    });
  });

  prueba('SF207', 'Una lectura que falla nunca es «ya no está» (D-878 a D-882): con los cobros, los clientes o las tareas sin poder leerse, la petición espera y entra cuando se puede; igual si no se puede escribir, y nada queda a medias', async () => {
    await siMac(async ({ B, n, ses }) => {
      const id = 'co-sf207', v3 = { importe: 605, base: 500, iva: 21 }; await CB().guardar(siCobro(id)); await CB().guardar(siCobro('co-sf207d')); const dv = (await CB().borrar('co-sf207d')).rec;
      const l = [['cobNuevo', 'co-sf207n', { id: 'co-sf207n', cliente: CLIENTE, concepto: 'x', importe: 5 }], ['cobNuevo', 'co-sf207s', { id: 'co-sf207s', cliente: CLIENTE, sesion: ses.sv.id, importe: 5 }], ['cobNuevo', 'co-sf207e', { id: 'co-sf207e', cliente: 'es-sfcon', concepto: 'x', importe: 5 }], ['cobCantidad', id, { importe: 600 }, v3], ['cobFechas', id, { emitida: '2026-11-05', vence: '' }, { emitida: '', vence: '' }], ['cobEliminar', id, true, siEl(605, '')], ['cobDevolver', 'co-sf207d', { rec: dv }, { existe: false }]];
      for (const alm of ['cobros', 'acuerdos', 'clients', 'tareas', 'escribir']) for (const [campo, slot, valor, visto] of l) {
        if (alm === 'tareas' && !/s$|e$/.test(slot)) continue; if (alm === 'clients' && !/^cob(Nuevo|Devolver)$/.test(campo)) continue; if (alm === 'acuerdos' && campo !== 'cobEliminar') continue; const t = await siTodo();
        const vuelve = alm === 'escribir' ? (() => { const P = W.IDBDatabase.prototype, g = P.transaction; P.transaction = function (a, m, ...z) { if (m === 'readwrite' && [].concat(a).includes('cobros')) throw new W.DOMException('falla de prueba', 'QuotaExceededError'); return g.call(this, a, m, ...z); }; return () => { P.transaction = g; }; })() : alm === 'tareas' ? (() => { const g = W.IDBObjectStore.prototype.get; W.IDBObjectStore.prototype.get = function (...z) { if (this.name === 'tareas') throw new W.DOMException('falla de prueba', 'UnknownError'); return g.apply(this, z); }; return () => { W.IDBObjectStore.prototype.get = g; }; })() : zcFalla(alm); let r; try { r = await M._in.movil.buzon({ id: 'x', op: siJb({ campo, slot, valor, ...(visto ? { visto } : {}) }) }); } finally { vuelve(); }
        await CB().leer(true); await M._in.loadClients(); igual([r.espera, r.motivo], [true, 'fallo'], `${campo} de ${slot} con «${alm}» fallando: ${json(r)}`); igual(await siTodo(), t, `${campo} con «${alm}» fallando escribe`); igual(CB().vivos().map(x => x.id).sort(), [id], `${campo} con «${alm}» fallando: lo que pinta la Mesa`);
      }
      for (const [campo, slot, valor, visto] of l.slice(0, 5).concat([l[6]])) { const p = shId(); B.dejar(p, siJb({ campo, slot, valor, ...(visto ? { visto } : {}) })); await n.buzon(); igual(B.estado(p), 'hecha', `${campo} de ${slot}, cuando ya se puede: ${json(B.de(p).respuesta)}`); }
    });
  });

  prueba('SF208', 'Lo que ve el cliente en su web de un cobro tocado desde Finanzas (D-878 a D-882) es lo mismo que si se hiciera en el Mac, dato a dato: nada mientras está sin emitir, sus datos al emitirse, el importe nuevo al cambiarlo, y fuera al borrarlo; el efectivo, nunca', async () => {
    await siMac(async ({ si }) => {
      const A = 'co-sf208m', Z = 'co-sf208f', ve = async que => { const l = (await siPagos()).filter(p => [A, Z].includes(p.id)), [a, z] = [A, Z].map(i => l.filter(p => p.id === i).map(({ id, ...p }) => p)); igual(json(z), json(a), que + ': Finanzas y a mano'); return z[0]; }, mano = o => CB().parche(A, o);
      await CB().guardar(siCobro(A, { concepto: 'Edición SF208', creada: '2026-11-05', importe: 121, base: 100 })); await si('crearlo', 'cobNuevo', Z, { id: Z, cliente: CLIENTE, concepto: 'Edición SF208', importe: 100 }); igual(await ve('sin emitir'), undefined, 'sin emitir'); await mano({ emitida: '2026-11-05', vence: '2026-11-20' }); await si('emitirlo', 'cobFechas', Z, { emitida: '2026-11-05', vence: '2026-11-20' }, { emitida: '', vence: '' });
      let p = await ve('emitido'); igual([p.concepto, p.importe_cent, p.emitida, p.vence, p.periodo], ['Edición SF208', 12100, '2026-11-05', '2026-11-20', null], 'emitido'); await mano({ base: 150, importe: 181.5 }); await si('otro importe', 'cobCantidad', Z, { importe: 150 }, { importe: 121, base: 100, iva: 21 }); igual((await ve('con otro importe')).importe_cent, 18150, 'otro importe');
      await mano({ cobrada: '2026-11-05', efectivo: true }); await si('cobrado', 'cobEfectivo', Z, { cobrada: '2026-11-05', efectivo: true }, { cobrada: '' }); p = await ve('cobrado en efectivo'); ok(p.cobrada === '2026-11-05' && !/efectivo/i.test(json(p)), 'cobrado en efectivo: ' + json(p));
      await CB().borrar(A); const r = await si('borrarlo', 'cobEliminar', Z, true, siEl(181.5, '2026-11-05', { emitida: '2026-11-05' })); igual(await ve('borrado'), undefined, 'borrado'); await si('devolverlo', 'cobDevolver', Z, { rec: r.res.rec }, { existe: false }); igual((await siPagos()).filter(x => x.id === Z).map(({ id, ...x }) => json(x)), [json(p)], 'devuelto');
    });
  });

  prueba('SF209', 'Con la casilla de ese cobro en uso en el Mac, lo que pide Finanzas de él espera y lo escrito sigue ahí (D-847), y lo de otro cobro y lo de una tarea entran; al soltarla, entra; y la tabla abierta enseña el que se crea y quita el que se borra', async () => {
    await siMac(async ({ B, n, si, u }) => {
      const id = 'co-sf209'; await CB().guardar(siCobro(id)); await siTabla(); const i = await hasta(() => siCasilla(id, 'con'), 3000, 'su fila'); i.focus(); i.value = 'A medio escribir'; const v3 = { importe: 605, base: 500, iva: 21 };
      for (const [campo, valor, visto] of [['cobCantidad', { importe: 600 }, v3], ['cobFechas', { emitida: '2026-11-05', vence: '' }, { emitida: '', vence: '' }], ['cobEliminar', true, siEl(605, '')]]) { const p = shId(); B.dejar(p, siJb({ campo, slot: id, valor, visto })); const ro = await n.buzon(); igual(ro.error, undefined, campo + ' rompe la ronda'); igual([B.estado(p), siCasilla(id, 'con').value, CB().get(id).importe], ['espera', 'A medio escribir', 605], campo + ' con su casilla en uso'); B.l.splice(B.l.findIndex(x => x.id === p), 1); }
      { const p = [shId(), shId(), shId()]; await CB().guardar(siCobro('co-sf209o')); i.value = 'A medio escribir'; i.focus(); ok(D.activeElement === i, 'la casilla perdió el foco'); B.dejar(p[0], siJb({ campo: 'cobCantidad', slot: id, valor: { importe: 600 }, visto: v3 })); B.dejar(p[1], siJb({ campo: 'cobCantidad', slot: 'co-sf209o', valor: { importe: 700 }, visto: v3 })); B.dejar(p[2], { campo: 'tareaTexto', slot: u.id, valor: 'Con otra casilla en uso', visto: 'SG de uno' }); await n.buzon(); igual(p.map(x => B.estado(x)), ['espera', 'hecha', 'hecha'], 'lo demás, con esa casilla en uso'); B.l.splice(B.l.findIndex(x => x.id === p[0]), 1); }
      i.value = CB().get(id).concepto; i.blur(); await si('al soltarla', 'cobCantidad', id, { importe: 600 }, v3); await hasta(() => siCasilla(id, 'imp') && /^600/.test(siCasilla(id, 'imp').value), 3000, 'la tabla con el importe nuevo');
      await si('uno nuevo', 'cobNuevo', 'co-sf209n', { id: 'co-sf209n', cliente: CLIENTE, concepto: 'Nuevo SF209', importe: 5 }); await hasta(() => siCasilla('co-sf209n', 'con') && siCasilla('co-sf209n', 'con').value === 'Nuevo SF209', 3000, 'el nuevo en la tabla'); await si('y borrado', 'cobEliminar', 'co-sf209n', true, siEl(6.05, '')); await hasta(() => !siCasilla('co-sf209n', 'con'), 3000, 'que se vaya de la tabla');
    });
  });

  prueba('SF210', 'En el iPhone, con la Mesa libre, lo que Finanzas pide de un cobro entra solo (D-848, D-878 a D-882): crear, cambiar, emitir, borrar y devolver, en su orden, sin preguntar; y directas en el núcleo, las mismas reglas; un campo que la Mesa no conoce se rechaza', async () => {
    await shCara([], async (C, B) => {
      const id = 'co-sf210uno', pide = (campo, valor, visto, slot = id) => { const p = shId(); B.dejar(p, siJb({ campo, slot, valor, ...(visto === undefined ? {} : { visto }) })); return p; }, r = siCobro(id, { concepto: 'Desde Finanzas SF210', creada: '2026-11-05', importe: 242, base: 200, emitida: '2026-11-04', vence: '2026-11-19', cobrada: '2026-11-05' });
      const l = [pide('cobNuevo', { id, cliente: CLIENTE, concepto: 'Desde Finanzas SF210', importe: '100' }), pide('cobCantidad', { importe: '200' }, { importe: 121, base: 100, iva: 21 }), pide('cobFechas', { emitida: '2026-11-04', vence: '2026-11-19' }, { emitida: '', vence: '' }), pide('cobCobrada', { cobrada: '2026-11-05' }, { cobrada: '' }), pide('cobEliminar', true, siEl(242, '', { emitida: '2026-11-04' })), pide('cobEliminar', true, siEl(242, '2026-11-05', { emitida: '2026-11-04' })), pide('cobDevolver', { rec: r }, { existe: false }), pide('cobInventada', 1, 1, 'co-sf210inv')], de = k => B.de(l[k]).respuesta;
      C.sv.soltarMac(); await shMira(C); igual(l.map(p => B.estado(p)), ['hecha', 'hecha', 'hecha', 'hecha', 'rechazada', 'hecha', 'hecha', 'rechazada'], 'en su orden: ' + json(l.map(p => B.de(p).respuesta))); igual([de(4).motivo, siQue(de(5).rec, ['at']), de(7).motivo], ['cambio', siQue(r, []), 'campo'], 'lo que contesta'); igual(siQue(await siRec(id), ['at']), siQue(r, []), 'lo que queda'); igual(siQue(C.sv.reg.get('cobros|' + id).valor, []), siQue(await siRec(id), []), 'arriba');
      igual([shChip(), avisoCara(), !!W.document.querySelector('#movil .hoja')], ['', '', false], 'avisa o pregunta'); await hasta(async () => { await C.n.tic(); return !C.sv.mac() && M._in.locked; }, 6000, 'que la suelte');
      // directas, en el núcleo del iPhone
      let x = await xfAplica({ slot: id, campo: 'cobCantidad', valor: { importe: 300 }, visto: { iva: 21, base: 200, importe: 242 } }); ok(x.ok && !x.ya, 'directa: ' + json(x)); x = await xfAplica({ slot: id, campo: 'cobCantidad', valor: { importe: 400 }, visto: { iva: 21, base: 200, importe: 242 } }); igual(x.choque && siQue(x.choque.ahora, []), siQue({ importe: 363, base: 300, iva: 21 }, []), 'directa, un choque: ' + json(x));
      x = await xfAplica({ slot: id, campo: 'cobFechas', valor: { emitida: '', vence: '' }, visto: { vence: '2026-11-19', emitida: '2026-11-04' } }); ok(x.ok, 'directa, las fechas: ' + json(x)); x = await xfAplica({ slot: id, campo: 'cobEliminar', valor: true, visto: siEl(363, '2026-11-05') }); ok(x.ok && x.rec && x.rec.id === id, 'directa, borrar: ' + json(x)); const rec = x.rec; x = await xfAplica({ slot: id, campo: 'cobDevolver', valor: { rec }, visto: { existe: false } }); ok(x.ok && !x.ya, 'directa, devolver: ' + json(x));
      x = await xfAplica({ slot: 'co-sf210b', campo: 'cobNuevo', valor: { id: 'co-sf210b', cliente: CLIENTE, concepto: 'Directo', importe: 1 } }); ok(x.ok && !x.ya, 'directa, crear: ' + json(x)); x = await xfAplica({ slot: 'co-sf210b', campo: 'cobNuevo', valor: { id: 'co-sf210b', cliente: CLIENTE, concepto: 'Directo', importe: 1 } }); ok(x.ok && x.ya, 'directa, crear otra vez: ' + json(x));
      x = await xfAplica({ slot: id, campo: 'cobInventada', valor: 1, visto: 1 }); ok(!x.ok, 'una que no conoce: ' + json(x));
    });
    await M._test.cobBorrarTodo();
  });

  prueba('SF211', 'Un cobro de campaña cambiado desde Finanzas sigue en su campaña (D-757, D-879), y con el diálogo de su campaña abierto en el Mac, guardar sin tocar el importe no pisa el que puso Finanzas; borrado desde Finanzas, el diálogo dice que ya no está', async () => {
    await siMac(async ({ si }) => {
      await hasta(() => M.campanasUI && M.personal._p.EXT.camp, 8000, 'campanas.js'); const cid = await cnCamp(), id = 'co-sf211', v3 = { importe: 605, base: 500, iva: 21 }; await CB().guardar(siCobro(id, { campana: cid }));
      const abre = async () => { await cnAbre(cid); (await hasta(() => q(`[data-pp="cmp-cobro"][data-id="${id}"]`), 3000, 'su cobro en la campaña')).click(); return hasta(() => q('.detail[data-dlg="cmp-cob"] form.cmp-dlg'), 3000, 'su diálogo'); };
      let f = await abre(); await si('otro importe', 'cobCantidad', id, { importe: 800 }, v3); f.querySelector('#co-c').value = 'Otro concepto SF211'; f.requestSubmit(); await hasta(() => !dialogo(), 3000, 'el diálogo sigue abierto'); let r = await siRec(id); igual([r.concepto, r.base, r.importe, r.campana], ['Otro concepto SF211', 800, 968, cid], 'los dos cambios');
      await M.personal.render(); f = await abre(); await si('borrarlo', 'cobEliminar', id, true, siEl(968, '')); f.querySelector('#co-c').value = 'Tarde'; f.requestSubmit(); await hasta(() => /ya no está/.test(sp(f.innerText)), 3000, 'que lo diga'); ok((await siRec(id)).borrado, 'volvió'); M._in.closeDetail(); await M._test.campBorrarTodo().catch(() => {});
    });
    await M._test.campBorrarTodo();
  });

  prueba('SF212', 'Crear el cobro de una sesión, deshacerlo y crearlo otra vez, dejado todo a la vez (D-846, D-878): el servidor da lo primero de cada cobro, así que el segundo se encuentra al primero; espera a la vuelta siguiente y entra, y la sesión acaba con uno; con el menú de «+ Cobro» abierto de antes, el Mac no hace otro (D-234)', async () => {
    await siMac(async ({ B, n, si, ses }) => {
      const deja = (campo, slot, valor, visto) => { const p = shId(); B.dejar(p, siJb({ campo, slot, valor, ...(visto === undefined ? {} : { visto }) })); return p; }, nuevo = (id, s) => deja('cobNuevo', id, { id, cliente: CLIENTE, sesion: s, importe: 100 }), de = s => CB().vivos(CLIENTE).filter(r => r.periodo === s).map(r => r.id);
      const l = [nuevo('co-sf212a', ses.sv.id), deja('cobEliminar', 'co-sf212a', true, siEl(121)), nuevo('co-sf212b', ses.sv.id)]; await n.buzon(); igual(l.map(p => B.estado(p)), ['hecha', 'hecha', 'espera'], 'la primera vuelta'); await n.buzon(); igual([B.estado(l[2]), de(ses.sv.id)], ['hecha', ['co-sf212b']], 'la siguiente: ' + json(B.de(l[2]).respuesta));
      await siTabla(); const op = (await jcMenu()).find(b => b.dataset.a === ses.sf.id); ok(op, 'la sesión no sale en el menú'); await si('con el menú abierto', 'cobNuevo', 'co-sf212c', { id: 'co-sf212c', cliente: CLIENTE, sesion: ses.sf.id, importe: 50 }); op.click(); await hasta(() => D.activeElement && D.activeElement === siCasilla('co-sf212c', 'imp'), 3000, 'el foco en el que ya está'); igual(de(ses.sf.id), ['co-sf212c'], 'los de esa sesión');
    });
  });

  prueba('SF213', 'Lo que Finanzas crea, cambia, emite, borra y devuelve viaja en «Exportar todo» y vuelve igual (D-878 a D-882)', async () => {
    await siMac(async ({ si, sin, ses }) => {
      const v3 = { importe: 121, base: 100, iva: 21 }, dos = { emitida: '2026-11-05', vence: '2026-11-20' }, uno = (id, o) => si(id, 'cobNuevo', id, { id, cliente: CLIENTE, importe: 100, ...o });
      await uno('co-sf213a', { concepto: 'Uno' }); await si('importe', 'cobCantidad', 'co-sf213a', { importe: '' }, v3); await uno('co-sf213b', { sesion: ses.sv.id }); await si('fechas', 'cobFechas', 'co-sf213b', dos, { emitida: '', vence: '' }); await uno('co-sf213c', { concepto: 'Tres' }); const r = (await si('borrar', 'cobEliminar', 'co-sf213c', true, siEl(121))).res.rec; await si('devolver', 'cobDevolver', 'co-sf213c', { rec: r }, { existe: false }); await uno('co-sf213d', { concepto: 'Cuatro' }); await si('borrar otro', 'cobEliminar', 'co-sf213d', true, siEl(121));
      const ids = ['a', 'b', 'c', 'd'].map(x => 'co-sf213' + x), lee = async () => { const o = []; for (const i of ids) o.push(siQue(await siRec(i), [])); return o; }, t = await lee(), d = JSON.parse(await (await M.exportAll({ returnBlob: true })).text()); sin(); M._in.NUBE.activa = false;
      try { await M._test.cobBorrarTodo(); const x = await M.importData(d, { confirm: false }); ok(x && x.ok, 'importar: ' + json(x)); igual(await lee(), t, 'lo que vuelve'); } finally { M._in.NUBE.activa = true; }
      return 'ya mirado';   // importar sí avisa
    });
  });
  // ---- /sin-frontera · lote 10 ----

  // ---- sin-frontera · lote 9 ----
  // En Tareas del Mac, de quién es cada tarea (D-870 a D-876): «¿Personal o trabajo?» al dar a Intro, sus clientes con marcas, el filtro
  // «Personal», la ficha, «/tarea», la ventana del día y el aviso de una personal nueva. El globo, con dqPop y compañía (junto a ppCard)
  const sqBarra = () => q('[data-pp="nueva"]'), sqTecla = (k, o) => naTecla(D.activeElement, k, o), sqTxt = e => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
  const sqEscribe = txt => { const i = sqBarra(); i.focus(); i.value = txt; i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); return i; };
  const sqIntro = txt => { sqEscribe(txt); naTecla(sqBarra(), 'Enter'); };
  const sqClic = el => { const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, view: W, clientX: r.left + 3, clientY: r.top + 3 }; el.dispatchEvent(new W.PointerEvent('pointerdown', o)); el.dispatchEvent(new W.PointerEvent('pointerup', o)); el.dispatchEvent(new W.MouseEvent('click', { ...o, detail: 1 })); };
  const sqDe = async id => { const r = await sgT(id); return [r.cliente || '', r.clientes || null, !!r.personal]; };
  const sqMac = fn => sgMac(async () => { await hasta(() => M.avisos && M.avisosUI && M.diaVentana, 8000, 'los avisos y la ventana del día'); await taAbrir(); await sqQuieto(M._in.root()); await fn(); });
  const dqPulsaMini = async k => { const b = await hasta(() => q(`.pp-ov:not(.sale) .pp-cqb[data-dq="${k}"]`), 2000, 'en la tarjeta, «' + k + '»'); b.click(); await espera(60); };
  const sqOlvida = async () => { const T = M.personal._p; T.st.nueva = { ...T.st.nueva, fecha: '', hora: '', cliente: '' }; await M.personal.tarea({ txt: 'Otra cosa', fecha: '2026-11-05' }); await M.personal.render(); };   // como lo deja una sesión creada desde el campo (sesiones.js), con la página dibujada de nuevo
  const sqQuieto = async (e = dqPop()) => { await espera(20); await Promise.all(e.getAnimations({ subtree: true }).filter(a => a.effect.getComputedTiming().endTime < 5000).map(a => a.finished.catch(() => {}))); };   // acabada su entrada, no a los N ms (MD-L24)
  const sqPill = () => sqTxt(q('.pp-nueva .pp-nde'));

  prueba('SF160', '«¿Personal o trabajo?» (D-870): Intro en «Nueva tarea» sin decir de quién es lo pregunta debajo del campo, con el foco en «Personal», y no crea nada; Esc o un clic fuera la cierran sin guardar y lo escrito sigue; un segundo Intro seguido no contesta; «Personal» la crea, con el campo vacío y el foco en él, en un paso de ⌘Z', async () => {
    await sqMac(async () => {
      const n0 = (await geTareas()).length, u0 = M.personal._test.H().u;
      sqIntro('Dentista SF160'); const p = await hasta(() => dqPop(), 2000, 'la pregunta');
      igual([sqTxt(p.querySelector('.pp-dqt')), [...p.querySelectorAll('button')].map(sqTxt), D.activeElement === dqBoton('personal')], ['¿Personal o trabajo?', ['Personal', 'Trabajo'], true], 'lo que pregunta');
      await sqQuieto(); { const a = q('.pp-nueva').getBoundingClientRect(), b = p.getBoundingClientRect(); ok(Math.abs(b.left - a.left) < 1.5 && Math.abs(b.top - a.bottom - 6) < 1.5, 'no va pegada debajo del campo: ' + json([a.left, a.bottom, b.left, b.top])); }
      sqTecla('Escape'); igual([!!dqPop(), sqBarra().value, D.activeElement === sqBarra()], [false, 'Dentista SF160', true], 'Esc');
      naTecla(sqBarra(), 'Enter'); await hasta(() => dqPop(), 2000, 'otra vez'); sqClic(q('.pp-dia')); await espera(60); igual([!!dqPop(), sqBarra().value], [false, 'Dentista SF160'], 'un clic fuera');
      igual([(await geTareas()).length, M.personal._test.H().u], [n0, u0], 'sin contestar se creó algo');
      naTecla(sqBarra(), 'Enter'); ok(dqPop(), 'Intro no pregunta'); igual([naTecla(D.activeElement, 'Enter'), naTecla(D.activeElement, 'Enter', { repeat: true })], [true, true], 'un segundo Intro llega al botón'); await espera(60); ok(dqPop() && (await geTareas()).length === n0, 'un segundo Intro contesta solo');
      sqBarra().value = 'Dentista a las 9 SF160'; await dqPulsa('personal');   // lo escrito se lee al contestar
      const t = await geTarea('Dentista a las 9 SF160'); igual(await sqDe(t.id), ['', null, true], 'de quién es'); await hasta(() => sqBarra().value === '', 2000, 'el campo no se vacía'); igual([D.activeElement === sqBarra(), !!taFila(t.id), M.personal._test.H().u], [true, true, u0 + 1], 'el foco, su fila y un paso');
      await M.personal.deshacer(); igual(await sgT(t.id), undefined, '⌘Z');
    });
  });

  prueba('SF161', '«Trabajo» sigue en la misma ventana con los clientes (D-870, D-871): «Sin cliente» el primero, Mensuales y Esporádicos; cada clic añade o quita, los elegidos en burbujas arriba en su orden; una burbuja quita el suyo y «Sin cliente», todos; no se cierra hasta «Listo»; una sola tarea con los dos, o de trabajo sin cliente; el segundo clic de un doble clic en «Trabajo» no marca a nadie', async () => {
    await sqMac(async () => {
      await sgEsp('sq161', 'Boda SQ161'); await M.personal.render(); const n0 = (await geTareas()).length;
      sqIntro('Moodboard SF161'); await hasta(() => dqBoton('trabajo'), 2000, 'la pregunta'); const p = dqPop();
      dqBoton('trabajo').click(); ok(dqPop() === p, 'es otra ventana'); const f0 = dqFila(CLIENTE), r0 = f0.getBoundingClientRect(); f0.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, detail: 2, clientX: r0.left + 4, clientY: r0.top + 4 })); igual(dqElegidos(), [], 'el segundo clic de un doble clic marca');
      igual([sqTxt(p.querySelector('.pp-dqt')), p.querySelector('.mx-o').dataset.c, [...p.querySelectorAll('.mx-gl')].map(sqTxt)], ['¿Para quién?', '', ['Mensuales', 'Esporádicos']], 'la lista');
      const marcadas = () => [...p.querySelectorAll('.mx-o[aria-selected="true"]')].map(o => o.dataset.c); igual(marcadas(), [''], 'sin elegir, «Sin cliente»');
      await dqMarca('sf-zeta', 'sq161', CLIENTE); igual([dqElegidos(), marcadas().sort()], [['sf-zeta', 'sq161', CLIENTE], ['sf-zeta', 'sq161', CLIENTE].sort()], 'tres, en su orden');
      p.querySelector('.pp-dqb[data-c="sq161"]').click(); igual(dqElegidos(), ['sf-zeta', CLIENTE], 'su burbuja'); await dqMarca('sf-zeta'); igual(dqElegidos(), [CLIENTE], 'otro clic lo quita'); await dqMarca(''); igual([dqElegidos(), marcadas()], [[], ['']], '«Sin cliente»');
      await dqMarca('sf-zeta', CLIENTE); await espera(200); igual([!!dqPop(), (await geTareas()).length], [true, n0], 'se cerró o creó antes de «Listo»');
      await dqPulsa('listo'); const t = await geTarea('Moodboard SF161'); igual([await sqDe(t.id), (await geTareas()).length], [['sf-zeta', ['sf-zeta', CLIENTE], false], n0 + 1], 'una, con los dos en el orden elegido');
      sqIntro('Facturas SF161'); await dqTrabajo(); const s = await geTarea('Facturas SF161'); igual(await sqDe(s.id), ['', null, false], 'sin cliente');
      sqIntro('De uno SF161'); await dqTrabajo('sq161'); igual(await sqDe((await geTarea('De uno SF161')).id), ['sq161', null, false], 'de uno solo');
    });
  });

  prueba('SF162', 'El icono de la persona de «Nueva tarea» (D-871): abre los clientes con «Personal» y «Trabajo» encima; lo elegido se ve en la barra y Intro ya no pregunta; lo elegido en «Trabajo» no se pierde al pasar a «Personal» y volver; un clic fuera se queda con ello y Esc lo descarta; tras crear, la siguiente vuelve a preguntar; crear una sesión desde el campo también lo olvida', async () => {
    await sqMac(async () => {
      const ico = () => q('.pp-nueva .pp-ib[data-pp="ncli"]'), abre = async () => { (q('.pp-nde') || ico()).click(); await hasta(() => dqPop(), 2000, 'sus clientes'); await espera(20); }, on = () => [...dqPop().querySelectorAll('[data-dq^="s-"]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(sqTxt), ve = () => !dqPop().querySelector('.pp-dqq').hidden;
      sqEscribe('Con icono SF162'); await abre(); igual([on(), ve(), dqElegidos()], [['Trabajo'], true, []], 'al abrir');
      await dqMarca(CLIENTE, 'sf-zeta'); await dqPulsa('s-personal'); igual([on(), ve()], [['Personal'], false], '«Personal» no quita la lista'); await dqPulsa('s-trabajo'); igual([ve(), dqElegidos()], [true, [CLIENTE, 'sf-zeta']], 'lo elegido se perdió');
      await dqPulsa('listo'); igual([sqPill(), W.getComputedStyle(ico()).display, sqBarra().value], [SG_DOS, 'none', 'Con icono SF162'], 'en la barra');
      naTecla(sqBarra(), 'Enter'); await espera(40); ok(!dqPop(), 'pregunta lo que ya se dijo'); igual(await sqDe((await geTarea('Con icono SF162')).id), [CLIENTE, [CLIENTE, 'sf-zeta'], false], 'la tarea'); await hasta(() => !q('.pp-nde'), 2000, 'lo elegido sigue tras crear');
      await abre(); await dqMarca(CLIENTE); sqTecla('Escape'); igual([!!dqPop(), sqPill()], [false, null], 'Esc no lo descarta'); await abre(); await dqMarca('sf-zeta'); sqClic(q('.pp-dia')); await hasta(() => !dqPop() && sqPill(), 3000, 'cerrar el globo'); igual([!!dqPop(), sqPill()], [false, SG_Z], 'un clic fuera no se queda con ello');
      await abre(); await dqMarca(''); await dqPulsa('listo'); igual(sqPill(), 'Trabajo', 'de trabajo sin cliente'); await abre(); await dqPulsa('s-personal'); await dqPulsa('listo'); igual(sqPill(), 'Personal', 'personal');
      sqIntro('Personal con icono SF162'); igual(await sqDe((await geTarea('Personal con icono SF162')).id), ['', null, true], 'personal'); await hasta(() => !q('.pp-nde'), 2000, 'sigue «Personal»'); sqIntro('La siguiente SF162'); ok(dqPop(), 'la siguiente no pregunta'); sqTecla('Escape'); sqBarra().value = '';
      await abre(); sqClic(q('.pp-dia')); await espera(60); igual([!!dqPop(), sqPill(), M.personal.estado().nueva.de], [false, null, null], 'abrirlo y cerrarlo sin tocar nada ya dice algo');
      await abre(); const nodo = sqBarra(), y = await M.personal.crearTarea({ txt: 'De fuera SF162', fecha: '2026-11-05' }); await espera(60); igual([sqBarra() === nodo, !!taFila(y.id), !!dqPop()], [true, false, true], 'con el globo abierto se redibuja lo de detrás'); sqTecla('Escape'); await hasta(() => taFila(y.id), 2000, 'al cerrarlo no se pone al día');
      await abre(); await dqMarca(CLIENTE, 'sf-zeta'); await dqPulsa('listo'); await sqOlvida(); igual([M.personal.estado().nueva.de, sqPill()], [null, null], 'como lo deja una sesión creada desde el campo');
    });
  });

  prueba('SF163', 'El filtro «Personal» (D-872): solo si hay alguna personal, detrás de «Todos»; con él, solo las personales, en la Lista, en Semana y en Mes, «Nueva tarea personal», sin el icono, y lo escrito nace personal sin preguntar; con el de un cliente nace suya; borrada la última personal, vuelve «Todos»', async () => {
    await sqMac(async () => {
      const T = M.personal._p, filtros = () => qa('.pp-tcl [data-pp="tcli"]').map(b => b.dataset.c), filas = () => qa('.pp-tareas .pp-tk[data-tid]').map(x => x.dataset.tid).sort();
      const u = await M.personal.tarea({ txt: 'De uno SF163', fecha: '2026-11-05', cliente: CLIENTE }), w = await M.personal.tarea({ txt: 'De nadie SF163', fecha: '2026-11-05' }); await M.personal.render(); igual(filtros(), ['', CLIENTE], 'sin personales');
      const p = await M.personal.tarea({ txt: 'Personal SF163', fecha: '2026-11-05', personal: true }); await M.personal.render(); igual(filtros().slice(0, 2), ['', '#personal'], 'su sitio'); const b = () => q('.pp-tcl [data-c="#personal"]'); igual([sqTxt(b()), !!b().querySelector('svg')], ['Personal', true], 'su icono y su palabra');
      const a0 = b().getBoundingClientRect().width; b().click(); await hasta(() => b().getAttribute('aria-pressed') === 'true' && filas().length === 1, 3000, 'solo las personales'); igual([filas(), b().getAttribute('aria-pressed'), sqBarra().placeholder, !!q('.pp-nueva .pp-ib[data-pp="ncli"]')], [[p.id], 'true', 'Nueva tarea personal', false], 'con «Personal»'); ok(Math.abs(b().getBoundingClientRect().width - a0) < 0.6, 'al ponerlo cambia de ancho');
      sqIntro('Gimnasio SF163'); await espera(40); ok(!dqPop(), 'pregunta con el filtro puesto'); const g = await geTarea('Gimnasio SF163'); igual(await sqDe(g.id), ['', null, true], 'nace personal'); await hasta(() => taFila(g.id), 2000, 'no sale con su filtro');
      T.st.tf = { q: ['#personal'], t: [], noh: false }; await M.personal.set({ vista: 'semana' }); await hasta(() => q(`.pp-sd[data-day="2026-11-05"] [data-tid="${p.id}"]`), 3000, 'en Semana');   // al día a propósito (D-942): en su ventana, con su filtro
      ok(q(`.pp-sd[data-day="2026-11-05"] [data-tid="${p.id}"]`) && !q(`.pp-sem [data-tid="${u.id}"]`) && !q(`.pp-sem [data-tid="${w.id}"]`), 'en Semana salen otras'); await M.personal.set({ vista: 'mes' }); await hasta(() => q(`.pp-md[data-day="2026-11-05"] [data-tid="${p.id}"]`), 3000, 'en Mes'); ok(q(`.pp-md[data-day="2026-11-05"] [data-tid="${p.id}"]`) && !q(`.pp-md [data-tid="${u.id}"]`) && !q(`.pp-md [data-tid="${w.id}"]`), 'en Mes salen otras'); T.st.tf = { q: [], t: [], noh: false }; await M.personal.set({ vista: 'lista' }); await espera(40);
      q(`.pp-tcl [data-c="${CLIENTE}"]`).click(); await hasta(() => json(filas()) === json([u.id]), 3000, 'solo las suyas'); igual(filas(), [u.id], 'con un cliente'); sqIntro('Suya SF163'); await espera(40); ok(!dqPop(), 'pregunta con un cliente puesto'); igual(await sqDe((await geTarea('Suya SF163')).id), [CLIENTE, null, false], 'nace suya');
      b().click(); await espera(60); await M.personal.borrar(p.id); await M.personal.borrar(g.id); await M.personal.render(); igual([M.personal.estado().tcli, !!b()], [null, false], 'sin personales sigue puesto'); ok(taFila(u.id) && taFila(w.id), 'no vuelve «Todos»'); q(`.pp-tcl [data-c="${CLIENTE}"]`).click(); await espera(60); for (const k of await geTareas()) if (k.cliente === CLIENTE) await M.personal.borrar(k.id); await M.personal.render(); ok(!M.personal.estado().tcli && taFila(w.id), 'borrada la última de un cliente, la lista se queda vacía');
    });
  });

  prueba('SF164', 'El aviso de una personal nueva (D-876): desde la barra nace con «A su hora», y la campana lo dice antes; con «Tareas» apagado en «Avisos», con ninguno; elegido otro con la campana, ese; una de trabajo no guarda ninguno propio; una de trabajo que pasa a personal en su tarjeta no cambia el suyo', async () => {
    await sqMac(async () => {
      const av = t => json(M.avisos.propio('tar|' + t.id)), cam = () => q('.pp-nueva [data-pp="naviso"]'), pone = async q0 => { (q('.pp-nde') || q('.pp-nueva .pp-ib[data-pp="ncli"]')).click(); await dqPulsa(q0 === 'p' ? 's-personal' : 's-trabajo'); await dqPulsa('listo'); };
      ok((await M.avisos.tipo('tar', { on: true, cuando: ['1h'] })).ok, 'no se encendió');
      await geNueva('2026-11-20', '09:30'); await hasta(cam, 2000, 'la campana'); igual(mvTxt(cam()), '1 h antes', 'sin decir de quién es'); await pone('p'); igual(mvTxt(cam()), 'A su hora', 'personal: la campana');
      sqIntro('Dentista SF164'); const a = await geTarea('Dentista SF164'); await hasta(() => av(a) === '["0"]', 3000, 'su aviso: ' + av(a)); igual([a.fecha, a.hora, a.personal], ['2026-11-20', '09:30', true], 'su día y su hora');
      sqIntro('Sin día SF164'); await dqPulsa('personal'); const b = await geTarea('Sin día SF164'); await hasta(() => av(b) === '["0"]', 3000, 'sin día: ' + av(b));
      await geNueva('2026-11-21', ''); await pone('p'); cam().click(); await hasta(() => q('.av-pop'), 2000, 'el globo'); igual(siOps(q('.av-pop')).filter(x => x[1] === 'true').map(x => x[0].slice(0, 7)), ['Ese día'], 'lo que trae marcado'); q('.av-pop [data-av-op="1d"]').click(); q('.av-pop [data-av-op="0"]').click(); q('.av-pop [data-av-listo]').click(); await hasta(() => !q('.av-pop'), 2000, 'que se cierre');
      sqIntro('Elegido SF164'); const c = await geTarea('Elegido SF164'); await hasta(() => av(c) === '["1d"]', 3000, 'el elegido: ' + av(c));
      sqIntro('De trabajo SF164'); await dqTrabajo(CLIENTE); const w = await geTarea('De trabajo SF164'); await espera(200); igual(av(w), 'null', 'una de trabajo');
      M.personal._p.abrirCard(w.id, { ed: true }); await espera(60); ppCard().querySelector('.pp-ccli').click(); await dqPulsa('s-personal'); await dqPulsa('listo'); await hasta(async () => (await sgT(w.id)).personal, 2000, 'no pasa a personal'); await espera(200); igual(av(w), 'null', 'una que ya estaba cambia su aviso'); M.personal._p.cerrarCard(true);
      ok((await M.avisos.tipo('tar', { on: false })).ok, 'no se apagó'); sqIntro('Callada SF164'); await dqPulsa('personal'); const d = await geTarea('Callada SF164'); await hasta(() => av(d) === '[]', 3000, 'con «Tareas» apagado: ' + av(d));
    });
  });

  prueba('SF165', 'Cambiar de quién es en su tarjeta (D-871): de uno a dos, de dos a «Personal» y de vuelta, un paso de ⌘Z cada cambio; abrir y «Listo», o los mismos en otro orden, ninguno; un clic fuera se queda con lo marcado y no cierra la tarjeta, Esc lo descarta sin cerrarla; cambiarlos cierra el ojo; lo que se estaba escribiendo sigue', async () => {
    await sqMac(async () => {
      await sgEsp('sq165', 'Boda SQ165'); const t = await M.personal.tarea({ txt: 'Cambia SF165', fecha: '2026-11-12', cliente: 'sq165' }), T = M.personal._p, pasos = () => M.personal._test.H().u; await T.cambiar(t.id, x => { x.visible = true; return x; }); await M.personal.render();
      T.abrirCard(t.id); await espera(80); ppRaton(ppCard().querySelector('[data-pp="lcli"]'), 'click', 1); await hasta(() => dqPop(), 2000, 'su lista'); igual([ppCard().classList.contains('ed'), dqElegidos()], [true, ['sq165']], 'leyendo, un clic en el cliente');
      { const o = D.elementFromPoint(dqPop().getBoundingClientRect().left + 20, dqPop().getBoundingClientRect().top + 20); ok(o && dqPop().contains(o), 'la tarjeta la tapa'); }
      let u = pasos(); await dqPulsa('listo'); await espera(80); igual([pasos(), (await sgT(t.id)).visible], [u, true], 'abrir y «Listo»'); ok(D.activeElement && D.activeElement.matches('.pp-ccli'), 'el foco no vuelve');
      const ti = ppCard().querySelector('[data-pp="ct"]'); ti.textContent = 'Cambia y escribe SF165'; ti.dispatchEvent(new W.InputEvent('input', { bubbles: true }));
      ppCard().querySelector('.pp-ccli').click(); await dqMarca('sf-zeta'); await dqPulsa('listo'); await hasta(async () => (await sgT(t.id)).clientes, 2000, 'dos'); await hasta(async () => (await sgT(t.id)).txt === 'Cambia y escribe SF165', 2000, 'lo escrito'); igual([await sqDe(t.id), 'visible' in (await sgT(t.id)), ppCard().querySelector('[data-pp="ct"]').textContent], [['sq165', ['sq165', 'sf-zeta'], false], false, 'Cambia y escribe SF165'], 'los dos, su ojo cerrado y lo escrito');
      u = pasos(); ppCard().querySelector('.pp-ccli').click(); await dqMarca('sq165', 'sq165'); igual(dqElegidos(), ['sf-zeta', 'sq165'], 'en otro orden'); await dqPulsa('listo'); await espera(80); igual([pasos(), await sqDe(t.id)], [u, ['sq165', ['sq165', 'sf-zeta'], false]], 'los mismos en otro orden');
      ppCard().querySelector('.pp-ccli').click(); await dqMarca(CLIENTE); sqTecla('Escape'); await espera(60); igual([!!dqPop(), !!ppCard(), (await sgT(t.id)).clientes.length], [false, true, 2], 'Esc'); 
      ppCard().querySelector('.pp-ccli').click(); await dqPulsa('s-personal'); sqClic(q('.pp-ov:not(.sale)')); await hasta(async () => (await sgT(t.id)).personal, 2000, 'un clic fuera'); await espera(80); igual([!!dqPop(), !!ppCard(), pasos(), sqTxt(ppCard().querySelector('.pp-ccli'))], [false, true, u + 1, 'Personal'], 'personal, la tarjeta sigue');
      D.activeElement.blur(); ppTecla('z', { metaKey: true }); await hasta(async () => (await sgT(t.id)).clientes, 2000, '⌘Z'); await espera(60); igual([await sqDe(t.id), sqTxt(ppCard().querySelector('.pp-cqz'))], [['sq165', ['sq165', 'sf-zeta'], false], 'Boda SQ165 · ' + SG_Z], 'la tarjeta, tras ⌘Z');
    });
  });

  prueba('SF166', 'Una tarea que nace en su tarjeta (D-873, D-874): desde el clic derecho de un día sin filtro, los dos botones donde va el cliente; «Personal» la hace personal con su aviso, y si vuelve a «Trabajo» allí mismo se le quita; cerrada sin elegir, de trabajo sin cliente; con el filtro «Personal» nace personal; con «/tarea» en una sesión de dos clientes, de los dos, con un solo ojo para sus esporádicos', async () => {
    await sqMac(async () => {
      const T = M.personal._p, av = id => json(M.avisos.propio('tar|' + id)), titulo = async txt => { const c = ppCard().querySelector('[data-pp="ct"]'); c.focus(); c.textContent = txt; c.dispatchEvent(new W.InputEvent('input', { bubbles: true })); return geTarea(txt); }, desde = async () => { a43Ctx(await hasta(() => q('.pp-sd[data-day="2026-11-06"]'), 2000, 'el día 6')); a43Elige('Nueva tarea'); await hasta(() => ppCard(), 2000, 'la tarjeta'); await espera(40); }, minis = () => qa('.pp-ov:not(.sale) .pp-cqb').map(sqTxt), cierra = async () => { ppTecla('Escape'); await ppFuera(); };
      ok((await M.avisos.tipo('tar', { on: true, cuando: ['1h'] })).ok, 'los avisos'); await M.personal.set({ vista: 'semana', tsem: 0, tcli: null }); await espera(80);
      await desde(); igual([minis(), !!ppCard().querySelector('.pp-ccli')], [['Personal', 'Trabajo'], false], 'sus dos botones'); const a = await titulo('Desde el día SF166'); await dqPulsaMini('c-personal'); await hasta(async () => (await sgT(a.id)).personal, 2000, '«Personal»'); await hasta(() => av(a.id) === '["0"]', 3000, 'su aviso: ' + av(a.id)); igual([minis(), sqTxt(ppCard().querySelector('.pp-ccli')), a.fecha], [[], 'Personal', '2026-11-06'], 'ya dicho');
      ppCard().querySelector('.pp-ccli').click(); await dqPulsa('s-trabajo'); await dqMarca(CLIENTE); await dqPulsa('listo'); await hasta(() => av(a.id) === 'null', 3000, 'de trabajo otra vez, su aviso sigue: ' + av(a.id)); igual(await sqDe(a.id), [CLIENTE, null, false], 'de trabajo'); await cierra();
      await desde(); await dqPulsaMini('c-personal'); const b = await titulo('Dicho antes SF166'); igual(await sqDe(b.id), ['', null, true], 'dicho antes del título'); await hasta(() => av(b.id) === '["0"]', 3000, 'su aviso: ' + av(b.id)); await cierra();
      await desde(); const c = await titulo('Sin elegir SF166'); await cierra(); await espera(200); igual([await sqDe(c.id), av(c.id)], [['', null, false], 'null'], 'cerrada sin elegir'); T.abrirCard(c.id, { ed: true }); await espera(60); igual([minis(), sqTxt(ppCard().querySelector('.pp-ccli'))], [[], 'Sin cliente'], 'al volver a abrirla pregunta'); await cierra();
      await desde(); await dqPulsaMini('c-trabajo'); await dqMarca('sf-zeta', CLIENTE); await dqPulsa('listo'); igual(await sqDe((await titulo('De dos SF166')).id), ['sf-zeta', ['sf-zeta', CLIENTE], false], '«Trabajo» con dos'); await cierra();
      await M.personal.set({ tf: { q: ['#personal'], t: [], noh: false } }); await espera(60); await desde();   // al día a propósito (D-942)
      igual([minis(), sqTxt(ppCard().querySelector('.pp-ccli'))], [[], 'Personal'], 'con el filtro «Personal»'); await cierra(); await M.personal.set({ tf: { q: [], t: [], noh: false }, vista: 'lista' });
      // «/tarea» en una sesión de dos esporádicos: los dos, y un ojo
      await seListo(); await sgEsp('sq166a', 'Boda SQ166'); await sgEsp('sq166b', 'Taller SQ166'); const s = await M.sesiones._test.crear({ txt: 'Sesión SF166', clase: 'foto', fecha: '2026-11-07' }); await T.cambiar(s.id, x => { x.clientes = ['sq166a', 'sq166b']; return x; }); await seAbrir(s.id);
      T.comando('tarea', { texto: '', a: 0, b: 0, quitar: () => {} }, 'ap:orden'); await espera(100); igual([minis(), sqTxt(ppCard().querySelector('.pp-ccli'))], [[], 'Boda SQ166 · Taller SQ166'], '«/tarea»'); const d = await titulo('De la sesión SF166'); igual([await sqDe(d.id), d.fecha], [['sq166a', ['sq166a', 'sq166b'], false], '2026-11-07'], 'de los dos, con su día'); await cierra();
      await epAbre('sq166a'); igual(qa(`.pp-ep-tn .pp-tk[data-tid="${d.id}"] [data-pp="tn-ojo"]`).length, 1, 'un solo ojo');
    });
  });

  prueba('SF167', 'La ventana de un día de Tareas (D-875): sin filtro, Intro pregunta debajo de su campo; Esc o un clic fuera de las dos cierran solo la pregunta y lo escrito sigue; al contestar, la tarea con ese día, la ventana sigue y el foco vuelve al campo; con «Personal» puesto nace personal sin preguntar, y con su aviso; en el calendario de un cliente no pregunta', async () => {
    await sqMac(async () => {
      const intro = txt => { const i = geIn(); i.focus(); i.value = txt; i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); naTecla(i, 'Enter'); };
      ok((await M.avisos.tipo('tar', { on: true })).ok, 'los avisos'); await M.personal.set({ vista: 'semana', tsem: 0, tcli: null }); await espera(80); const n0 = (await geTareas()).length;
      await geAbre(await hasta(() => q('.pp-sd[data-day="2026-11-06"]'), 2000, 'el día 6')); await sqQuieto(M._in.root()); intro('Del día SF167'); await hasta(() => dqBoton('personal'), 2000, 'no pregunta'); await sqQuieto(); { const a = geIn().getBoundingClientRect(), b = dqPop().getBoundingClientRect(); ok(Math.abs(b.left - a.left) < 1.5 && (Math.abs(b.top - a.bottom - 6) < 1.5 || b.bottom <= a.top), 'no va pegada a su campo'); }
      sqTecla('Escape'); await espera(260); igual([!!dqPop(), !!geVentana(), geIn() && geIn().value, D.activeElement === geIn()], [false, true, 'Del día SF167', true], 'Esc');
      naTecla(geIn(), 'Enter'); await hasta(() => dqPop(), 2000, 'otra vez'); sqClic(q('.pp-dia')); await espera(260); igual([!!dqPop(), !!geVentana(), geIn() && geIn().value, (await geTareas()).length], [false, true, 'Del día SF167', n0], 'un clic fuera');
      geIn().focus(); naTecla(geIn(), 'Enter'); await hasta(() => dqBoton('trabajo'), 2000, 'y otra'); sqClic(dqBoton('trabajo')); await espera(60); igual([!!dqFila(CLIENTE), !!geVentana()], [true, true], 'un clic en su globo cierra la ventana'); await dqMarca('sf-zeta', CLIENTE); await dqPulsa('listo'); const t = await geTarea('Del día SF167'); igual([await sqDe(t.id), t.fecha], [['sf-zeta', ['sf-zeta', CLIENTE], false], '2026-11-06'], 'la tarea'); await hasta(() => geIn() && geIn().value === '', 2000, 'el campo no se vacía'); igual([!!geVentana(), D.activeElement === geIn()], [true, true], 'la ventana y el foco');
      intro('Cerrada con la ventana SF167'); await hasta(() => dqPop(), 2000, 'no pregunta'); M.diaVentana.cerrar(); await espera(60); ok(!dqPop(), 'la ventana se cierra y su pregunta se queda'); await espera(400); await geAbre(q('.pp-sd[data-day="2026-11-06"]'));
      intro('Personal del día SF167'); await dqPulsa('personal'); const p = await geTarea('Personal del día SF167'); igual(await sqDe(p.id), ['', null, true], 'personal'); await hasta(() => json(M.avisos.propio('tar|' + p.id)) === '["0"]', 3000, 'su aviso');
      M.diaVentana.cerrar(); await espera(460); await M.personal.set({ tf: { q: ['#personal'], t: [], noh: false } }); await espera(60); await geAbre(q('.pp-sd[data-day="2026-11-07"]'));   // al día a propósito (D-942)
      intro('Con el filtro SF167'); await espera(60); ok(!dqPop(), 'pregunta con «Personal» puesto'); const f = await geTarea('Con el filtro SF167'); igual(await sqDe(f.id), ['', null, true], 'nace personal'); M.diaVentana.cerrar(); await M.personal.set({ tcli: null, tf: { q: [], t: [], noh: false }, vista: 'lista' });
      paginaCerrada(); await espera(460); await geAbre(await hasta(() => q('.side > .cal .cday[data-day="2026-11-12"]'), 3000, 'el día 12 del tablero')); intro('Del tablero SF167'); await espera(60); ok(!dqPop(), 'en el calendario de un cliente pregunta'); igual(await sqDe((await geTarea('Del tablero SF167')).id), [CLIENTE, null, false], 'la del cliente'); M.diaVentana.cerrar();
    });
  });

  prueba('SF168', 'El globo de los clientes, con el teclado (D-870, D-871): ← y → entre los dos botones; Tab da la vuelta dentro; en la lista ↑ ↓, Inicio, Fin y las letras mueven sin marcar, Intro y Espacio marcan; ⌘Z no toca lo de detrás; ninguna tecla llega a lo de detrás', async () => {
    await sqMac(async () => {
      const t0 = await M.personal.tarea({ txt: 'De antes SF168', fecha: '2026-11-05', cliente: CLIENTE }), u0 = M.personal._test.H().u, k = (x, o) => sqTecla(x, o), act = () => { const L = dqPop().querySelector('.pp-dql'), o = L.querySelector('.mx-o.act'); igual(L.getAttribute('aria-activedescendant'), o.id, 'la que dice el lector'); return o.dataset.c; }; let oidas = 0; const oye = () => { oidas++; };
      sqIntro('Con teclas SF168'); await espera(300); D.body.addEventListener('keydown', oye); k('ArrowRight'); ok(D.activeElement === dqBoton('trabajo'), '→'); k('ArrowLeft'); ok(D.activeElement === dqBoton('personal'), '←'); k('Tab'); ok(D.activeElement === dqBoton('trabajo'), 'Tab'); k('Tab'); ok(D.activeElement === dqBoton('personal'), 'Tab da la vuelta');
      dqBoton('trabajo').click(); await espera(30); const L = dqPop().querySelector('.pp-dql'), ops = [...L.querySelectorAll('.mx-o')].map(o => o.dataset.c); ok(D.activeElement === L, 'el foco no va a la lista'); igual(act(), '', 'empieza en «Sin cliente»');
      k('ArrowDown'); igual(act(), ops[1], '↓'); k('End'); igual(act(), ops[ops.length - 1], 'Fin'); k('Home'); igual(act(), '', 'Inicio'); k('z'); igual(act(), 'sf-zeta', 'la letra'); igual(dqElegidos(), [], 'mover marca'); k('Enter'); igual(dqElegidos(), ['sf-zeta'], 'Intro'); k(' '); igual(dqElegidos(), [], 'Espacio'); k(' ');
      k('Tab', { shiftKey: true }); ok(D.activeElement.matches('.pp-dqb'), '⇧Tab, a su burbuja'); k('Tab'); k('Tab'); ok(D.activeElement === dqBoton('listo'), 'Tab, a «Listo»'); ok(k('z', { metaKey: true }), '⌘Z llega a lo de detrás'); await espera(80); igual([M.personal._test.H().u, !!(await sgT(t0.id)), !!dqPop()], [u0, true, true], '⌘Z deshace lo de detrás');
      D.body.removeEventListener('keydown', oye); igual([oidas, sqBarra().value], [0, 'Con teclas SF168'], 'algo llegó a lo de detrás'); await dqPulsa('listo'); igual(await sqDe((await geTarea('Con teclas SF168')).id), ['sf-zeta', null, false], 'la tarea');
    });
  });

  prueba('SF169', 'El globo cabe (D-810, D-870): dentro del hueco de la Mesa, con la barra de Finanzas y sin ella, también colgado del final de la barra, y por encima de una tarjeta; con un nombre de 80 letras elegido, nada se sale de él, de la barra ni de la tarjeta; si las burbujas cogen otra línea, la fila pulsada sigue bajo el puntero', async () => {
    await sqMac(async () => {
      const largo = 'Restaurante con un nombre larguísimo de ochenta letras para ver que nada se sale'; igual(largo.length, 80, 'las letras'); await sgEsp('sq169', largo); for (let i = 0; i < 8; i++) await sgEsp('sq169' + i, 'Esporádico número ' + i); await M.personal.render();
      const dentro = que => { const r = dqPop().getBoundingClientRect(), b = M._in.anchura.barra(); ok(r.left >= b + 7.5 && r.right <= D.documentElement.clientWidth - 7.5 && r.top >= 7.5 && r.bottom <= W.innerHeight - 7.5, que + ': se sale: ' + json([b, r.left, r.top, r.right, r.bottom, W.innerWidth, W.innerHeight])); const malos = [...dqPop().querySelectorAll('*')].filter(e => { const x = e.getBoundingClientRect(); return x.width && (x.right > r.right + 1 || x.left < r.left - 1); }); ok(!malos.length, que + ': ' + malos.map(e => e.className).join(' ')); };
      try {
        for (const b of [0, 236]) {
          M._test.barra(b); await M.personal.render(); await espera(60); sqIntro('Cabe SF169'); await sqQuieto(); dentro('la pregunta, barra ' + b); await dqPulsa('trabajo'); await dqMarca('sq169'); await espera(60); dentro('los clientes, barra ' + b); sqTecla('Escape'); sqBarra().value = '';
          q('.pp-nueva .pp-ib[data-pp="ncli"]').click(); await sqQuieto(); dentro('desde el icono, barra ' + b); await dqMarca('sq169', CLIENTE); await dqPulsa('listo'); const n = q('.pp-nueva').getBoundingClientRect(), d = q('.pp-nde').getBoundingClientRect(); ok(d.right <= n.right + 0.5 && d.left >= n.left && sqBarra().getBoundingClientRect().width > 60, 'en la barra: ' + json([n.left, n.right, d.left, d.right, sqBarra().getBoundingClientRect().width])); await sqOlvida();
        }
      } finally { M._test.barra(0); }
      const t = await M.personal.tarea({ txt: 'En su tarjeta SF169', fecha: '2026-11-05', clientes: ['sq169', CLIENTE] }); await M.personal.render(); M.personal._p.abrirCard(t.id, { ed: true }); await espera(200); const c = ppCard().getBoundingClientRect(), k = ppCard().querySelector('.pp-ccli').getBoundingClientRect(); ok(k.right <= c.right + 0.5 && k.width > 40, 'el botón se sale de la tarjeta: ' + json([c.right, k.right]));
      ppCard().querySelector('.pp-ccli').click(); await sqQuieto(); dentro('desde su tarjeta'); await dqMarca('sf-zeta', 'sf-largo'); const L = dqPop().querySelector('.pp-dql'), bs = dqPop().querySelector('.pp-dqbs'); await dqMarca('sf-largo'); L.scrollTop = 60; await espera(30); const f = dqFila('sf-largo'), h0 = bs.offsetHeight, y0 = f.getBoundingClientRect().top; f.click(); await espera(30); ok(bs.offsetHeight > h0, 'las burbujas no cogen otra línea: la prueba no mira nada: ' + json([h0, bs.offsetHeight])); ok(dqElegidos().includes('sf-largo') && Math.abs(f.getBoundingClientRect().top - y0) < 1.5, 'la fila pulsada se mueve: ' + json([y0, f.getBoundingClientRect().top]));
    });
  });

  prueba('SF170', 'Donde no se puede cambiar nada, el globo no se abre (D-541, D-870): en una ventana que solo mira, Intro, el icono y el cliente de una tarjeta dan el aviso de siempre y no escriben; cerrar la página personal o la tarjeta lo cierra', async () => {
    await sqMac(async () => {
      const t = await M.personal.tarea({ txt: 'Mirando SF170', fecha: '2026-11-05', cliente: CLIENTE }); await M.personal.render(); const n0 = (await geTareas()).length, antes = json(await sgT(t.id));
      try {
        vaOn(); await espera(60); vaSinAviso(); sqEscribe('Mirando, con Intro SF170'); naTecla(sqBarra(), 'Enter'); await espera(80); ok(!dqPop() && vaAviso(), 'Intro, mirando'); sqBarra().value = ''; vaSinAviso(); vaClic(q('.pp-nueva .pp-ib[data-pp="ncli"]')); await espera(80); ok(!dqPop() && vaAviso(), 'el icono, mirando'); vaSinAviso();
        vaClic(taFila(t.id).querySelector('.pp-tt')); await hasta(() => ppCard(), 2000, 'mirar la tarjeta'); await espera(700); vaClic(ppCard().querySelector('[data-pp="lcli"]')); await espera(80); ok(!dqPop() && vaAviso(), 'el cliente de la tarjeta, mirando'); M.personal._p.cerrarCard(true); igual([(await geTareas()).length, json(await sgT(t.id))], [n0, antes], 'mirando se escribió');
      } finally { vaOff(); }
      await espera(60); sqIntro('Se cierra SF170'); await hasta(() => dqPop(), 2000, 'la pregunta'); paginaCerrada(); ok(!dqPop(), 'cerrar la página la deja'); await paginaAbierta(); await espera(60);
      M.personal._p.abrirCard(t.id, { ed: true }); await espera(60); ppCard().querySelector('.pp-ccli').click(); await hasta(() => dqPop(), 2000, 'sus clientes'); M.personal._p.cerrarCard(true); ok(!dqPop(), 'cerrar la tarjeta los deja'); igual((await geTareas()).length, n0, 'se creó algo');
    });
  });

  prueba('SF171', 'La fila de la Lista (D-877): una de trabajo, debajo de su texto, el maletín y sus clientes con « · », o «Trabajo» sin ninguno; una personal, nada, y con subtareas solo su barra; una sesión, una reunión o una nota, sus clientes sin maletín; con subtareas, todo en una línea; marcarla no cambia su alto; ni un avatar en la Lista, y los de siempre en Semana y en «Avisos»; un nombre largo se corta con puntos dentro de su fila, también a 720 px', async () => {
    await sqMac(async () => {
      const T = M.personal._p, SUB = [{ txt: 'Uno', hecha: true }, { txt: 'Dos', hecha: false }], crea = o => M.personal.tarea({ fecha: '2026-11-05', ...o }), sub = async id => { await T.cambiar(id, x => { x.subtareas = SUB.map((z, i) => ({ id: 'st' + i + 'abc', ...z })); return x; }); };
      const a = await crea({ txt: 'De uno SF171', cliente: CLIENTE }), b = await crea({ txt: 'De dos SF171', clientes: ['sf-zeta', CLIENTE] }), c = await crea({ txt: 'De nadie SF171' }), p = await crea({ txt: 'Personal SF171', personal: true }), ps = await crea({ txt: 'Personal con subtareas SF171', personal: true }), bs = await crea({ txt: 'De uno con subtareas SF171', fecha: '', cliente: 'sf-largo' }); await sub(ps.id); await sub(bs.id);
      await taSes('ss-sf171', { txt: 'Sesión SF171', fecha: '2026-11-05', hora: '13:00', clientes: [CLIENTE, 'sf-zeta'] }); await taSes('ss-sf171b', { txt: 'Reunión SF171', fecha: '2026-11-05', hora: '18:00', clase: 'reunion' }); const n = await M.personal.tarea({ tipo: 'nota', txt: 'Nota SF171', cliente: 'sf-zeta' });
      await M.personal.render(); await espera(60);
      const lee = f => { const z = f.querySelector('.pp-tqn'); return [z && z.textContent, !!(z && z.querySelector('svg')), !!f.querySelector('.pp-pg')]; };
      igual([a.id, b.id, c.id, p.id, ps.id, bs.id, 'ss-sf171', 'ss-sf171b'].map(id => lee(taFila(id))), [[NOMBRE, true, false], [SG_Z + ' · ' + NOMBRE, true, false], ['Trabajo', true, false], [null, false, false], [null, false, true], [SF_L, true, true], [SG_DOS, false, false], [null, false, false]], 'debajo de cada una');
      igual(lee(q(`.pp-tareas .pp-tk[data-nid="${n.id}"]`)), [SG_Z, false, false], 'una nota sin sitio');
      igual(qa('.pp-tareas .pp-tk.pp-tg .pp-ava, .pp-tareas .pp-tk.pp-tg .pp-avs').length, 0, 'queda una inicial en la Lista');
      { const f = taFila(bs.id), x = f.querySelector('.pp-tqn').getBoundingClientRect(), y = f.querySelector('.pp-pg').getBoundingClientRect(); ok(y.left >= x.right && y.top < x.bottom && y.bottom > x.top, 'el cliente y sus subtareas no van en una línea'); }
      { const t = taFila(a.id).querySelector('.pp-tt').getBoundingClientRect(), z = taFila(a.id).querySelector('.pp-tqn').getBoundingClientRect(); ok(Math.abs(t.left - z.left) < 0.6 && z.top >= t.bottom - 3, 'no va debajo de su texto, alineado: ' + json([t.left, z.left, t.bottom, z.top])); }
      const h0 = taFila(a.id).offsetHeight; await M.personal.set({ ttodas: true }); await M.personal.hecha(a.id); await M.personal.render(); const fh = await hasta(() => { const f = taFila(a.id); return f && f.classList.contains('hecha') && f; }, 2000, 'marcada, con «Todas», sigue'); igual([fh.offsetHeight, lee(fh)[0]], [h0, NOMBRE], 'marcarla cambia su alto'); await M.personal.set({ ttodas: false });
      await M.personal.set({ vista: 'semana' }); await espera(60); igual([b.id, p.id].map(id => q(`.pp-sem [data-tid="${id}"]`).querySelectorAll('.pp-ava').length), [1, 0], 'en Semana'); ok(!q('.pp-sem .pp-tqn'), 'Semana cambia'); await M.personal.set({ vista: 'lista' });
      // un nombre de 80 letras, a lo ancho y a 720 px
      await sgEsp('sq171', 'Restaurante con un nombre larguísimo de ochenta letras para ver que nada se sale'); const l = await crea({ txt: 'Larga SF171', fecha: '', clientes: ['sq171', 'sf-largo'] }), fr = $('mesa'), w0 = fr.style.width;
      try { for (const w of ['', '720px']) { fr.style.width = w || w0; W.dispatchEvent(new W.Event('resize')); await espera(150); await M.personal.render(); await espera(60);
        const f = taFila(l.id), z = f.querySelector('.pp-tqn'), s0 = z.querySelector('span'), R = f.getBoundingClientRect(); ok(z.getBoundingClientRect().right <= R.right + 0.5 && f.scrollWidth <= f.clientWidth + 1 && f.querySelector('.pp-ck').getBoundingClientRect().left >= R.left, 'se sale, ' + (w || 'a lo ancho')); if (w) igual(W.getComputedStyle(f).gridTemplateColumns.split(' ').slice(0, 2), ['42px', '32px'], 'a 720, con su columna del día'); else ok(s0.scrollWidth > s0.clientWidth && W.getComputedStyle(s0).textOverflow === 'ellipsis', 'no se corta con puntos'); ok(z.title.endsWith(SF_L), 'el nombre entero, en su título'); } } finally { fr.style.width = w0; W.dispatchEvent(new W.Event('resize')); await espera(120); }
    });
  });

  prueba('SF172', 'La página de un esporádico no cambia con la fila nueva (D-378, D-877): sus tareas, con su ojo y sus columnas, sin decir de quién son ni a los demás clientes, y su fila mide lo de siempre', async () => {
    await sgMac(async () => {
      await hasta(() => M.personal._p && M.personal._p.EXT.sesion, 8000, 'sesiones.js'); await sgEsp('sq172', 'Boda SQ172'); const d = await M.personal.tarea({ txt: 'Compartida SF172', fecha: '2026-11-12', clientes: ['sq172', 'sf-zeta'] }), s = await M.personal.tarea({ txt: 'Sin día SF172', cliente: 'sq172' });
      await epAbre('sq172'); const f = id => q(`.pp-ep-tn .pp-tk[data-tid="${id}"]`); await hasta(() => f(d.id) && f(s.id), 3000, 'sus tareas');
      igual([d.id, s.id].map(id => [f(id).querySelectorAll('.pp-tqn, .pp-ava').length, W.getComputedStyle(f(id)).gridTemplateColumns.split(' ').filter((x, i) => i !== 2), !!f(id).querySelector('[data-pp="tn-ojo"]'), f(id).offsetHeight]), [[0, ['42px', '32px', '28px'], true, 38], [0, ['42px', '32px', '28px'], true, 38]], 'su fila');
    });
  });

  prueba('SF173', 'El globo de los clientes en una ventana baja (D-870, D-871): con poco sitio debajo encoge su lista, que se desplaza, y nunca tapa el campo ni saca «Listo» de la ventana, tampoco al marcar varios; sin sitio debajo, se abre encima; y al pasar de la pregunta a los clientes, si ya no cabe, cambia de lado; en la ficha, la sigue si cambia de alto (al pasar a edición se recoloca)', async () => {
    await sqMac(async () => {
      const n = await hasta(() => q('#mesa .pp-nueva'), 2000, 'la barra'), caja = () => sqBarra().closest('.pp-nueva').getBoundingClientRect(), pon = hueco => { n.style.transform = ''; const b = caja().bottom; n.style.transform = `translateY(${W.innerHeight - hueco - b}px)`; };
      const mira = (donde, arriba) => { const p = dqPop(), g = p.getBoundingClientRect(), a = (q('.pp-nin')).getBoundingClientRect(), o = dqBoton('listo') || dqBoton('trabajo'), l = o.getBoundingClientRect(), h = D.elementFromPoint(l.left + l.width / 2, l.top + l.height / 2); igual([donde, arriba ? g.bottom <= a.top + 1 : g.top >= a.bottom - 1, g.top >= 7, g.bottom <= W.innerHeight - 7, !!h && (h === o || o.contains(h)), p.classList.contains('arriba')], [donde, true, true, true, true, arriba], 'el globo'); };
      try {
        for (let i = 1; i <= 9; i++) await sgEsp('sq173-' + i, 'Boda SQ173 ' + i); await M.personal.tarea({ txt: 'Debajo SF173', fecha: '2026-11-05' }); const fila = () => [...D.querySelectorAll('#mesa .pp-tareas .pp-tk .pp-tt')].find(x => /Debajo SF173/.test(x.textContent)); await M.personal.render(); await hasta(fila, 2000, 'su fila');
        pon(330); sqIntro('Baja SF173'); await hasta(() => dqBoton('trabajo'), 2000, 'la pregunta'); await sqQuieto(); mira('la pregunta', false);
        await dqPulsa('trabajo'); await sqQuieto(); mira('los clientes', false); const L = dqPop().querySelector('.pp-dql'); ok(L.scrollHeight > L.clientHeight + 40 && L.clientHeight >= 60, 'su lista no se desplaza: ' + [L.scrollHeight, L.clientHeight]); { const b = () => [L.classList.contains('antes'), L.classList.contains('sigue')]; igual(b(), [false, true], 'arriba del todo no se ve que hay más'); L.scrollTop = 30; await hasta(() => json(b()) === json([true, true]), 3000, 'en medio'); igual(b(), [true, true], 'en medio'); sqTecla('End'); await hasta(() => json(b()) === json([true, false]), 3000, 'al final'); igual(b(), [true, false], 'al final'); sqTecla('Home'); await hasta(() => json(b()) === json([false, true]), 3000, 'arriba'); igual(b(), [false, true], 'otra vez arriba'); ok(/gradient/.test(W.getComputedStyle(L).webkitMaskImage || ''), 'su borde no se difumina'); }
        await dqMarca('sf-zeta', CLIENTE, 'sq173-1'); mira('con tres', false); ok(L.clientHeight >= 60, 'la lista, sin sitio: ' + L.clientHeight); sqTecla('Escape'); await espera(60);
        pon(150); naTecla(sqBarra(), 'Enter'); await hasta(() => dqBoton('trabajo'), 2000, 'otra vez'); await sqQuieto(); mira('la pregunta con 150', false); dqBoton('trabajo').click(); sqClic(fila()); await espera(30); igual([!!dqFila(CLIENTE), !!ppCard()], [true, false], 'el segundo clic de un doble clic, cuando el globo ha cambiado de lado'); await sqQuieto(); mira('los clientes, encima', true); await dqMarca('sf-zeta', CLIENTE); mira('con dos, encima', true); sqTecla('Escape'); await espera(60);
        pon(60); naTecla(sqBarra(), 'Enter'); await hasta(() => dqBoton('trabajo'), 2000, 'y otra'); await sqQuieto(); mira('la pregunta, encima', true); await dqPulsa('trabajo'); await sqQuieto(); mira('los clientes, también', true); sqTecla('Escape'); await espera(60); q('.pp-nueva .pp-ib[data-pp="ncli"]').click(); await sqQuieto(); const y0 = dqBoton('s-personal').getBoundingClientRect().top; await dqPulsa('s-personal'); await sqQuieto(); ok(Math.abs(dqBoton('s-personal').getBoundingClientRect().top - y0) < 1.5, 'encima, «Personal» se va de debajo del dedo'); dqBoton('s-trabajo').focus(); sqTecla('Tab'); ok(D.activeElement === dqBoton('listo'), 'Tab entra en la lista que no se ve'); sqTecla('Escape'); await espera(60); igual((await geTareas()).filter(k => k.txt === 'Baja SF173').length, 0, 'creó algo');
      } finally { n.style.transform = ''; }
      const t = await M.personal.tarea({ txt: 'Con la ficha SF173', fecha: '2026-11-05', cliente: CLIENTE }), pega = donde => { const a = ppCard().querySelector('.pp-cqz').getBoundingClientRect(), b = dqPop().getBoundingClientRect(); ok(Math.abs(b.top - a.bottom - 6) < 1.5 || Math.abs(a.top - b.bottom - 6) < 1.5, donde + ', el globo no va pegado a su cliente: ' + [a.top, a.bottom, b.top, b.bottom].map(Math.round)); return a.top; };
      await M.personal._p.abrirCard(t.id); await sqQuieto(M._in.root()); (await hasta(() => ppCard() && ppCard().querySelector('[data-pp="lcli"]'), 2000, 'su cliente')).click(); await hasta(() => dqFila(CLIENTE), 2000, 'los clientes'); await sqQuieto(); const y = pega('al abrir'); ppCard().style.paddingBottom = '100px'; await espera(80); ok(Math.abs(pega('si la ficha cambia de alto') - y) > 20, 'la ficha no se ha movido'); sqTecla('Escape'); await espera(60); M.personal._p.cerrarCard(true);
    });
  });

  prueba('SF174', 'La ficha de una tarea sobre el tablero de un cliente (D-219, D-586, D-871): desde la ventana de su día, el globo se abre por encima de ella y manda en el teclado; pasarla a dos la deja en el calendario; a «Personal», sale de él; y ⌘Z la devuelve', async () => {
    await sqMac(async () => {
      const t = await M.personal.tarea({ txt: 'Del tablero SF174', fecha: '2026-11-12', cliente: CLIENTE }), chip = () => [...D.querySelectorAll('.side > .cal .cday[data-day="2026-11-12"] *')].some(e => /Del tablero SF174/.test(e.textContent + (e.title || '')));
      paginaCerrada(); await espera(460); await geAbre(await hasta(() => q('.side > .cal .cday[data-day="2026-11-12"]'), 3000, 'el día 12 del tablero')); const f = await hasta(() => [...D.querySelectorAll('.dv .dv-f')].find(x => /Del tablero SF174/.test(x.textContent)), 2000, 'su fila en la ventana'); f.click(); await hasta(() => ppCard(), 2000, 'su ficha');
      await sqQuieto(M._in.root()); ppCard().querySelector('[data-pp="lcli"]').click(); await hasta(() => dqFila('sf-zeta'), 2000, 'sus clientes'); await sqQuieto(); { const g = dqPop().getBoundingClientRect(), o = D.elementFromPoint(g.left + 20, g.top + 20); ok(o && dqPop().contains(o), 'algo lo tapa'); ok(D.activeElement === dqPop().querySelector('.pp-dql'), 'sin el foco en la lista'); }
      sqTecla('Escape'); await espera(60); igual([!!dqPop(), !!ppCard()], [false, true], 'Esc cierra también la ficha');
      ppCard().querySelector('[data-pp="lcli"]').click(); await dqMarca('sf-zeta'); await dqPulsa('listo'); await hasta(async () => (await sgT(t.id)).clientes, 2000, 'dos'); igual(await sqDe(t.id), [CLIENTE, [CLIENTE, 'sf-zeta'], false], 'de los dos'); igual(sqTxt(ppCard().querySelector('.pp-cqz')).includes(SG_Z), true, 'la ficha no lo dice'); ok(chip(), 'ya no está en su día');
      const u = M.personal._test.H().u; ppCard().querySelector('[data-pp="lcli"]').click(); await dqPulsa('s-personal'); await dqPulsa('listo'); await hasta(async () => (await sgT(t.id)).personal, 2000, 'personal'); await espera(200); igual([await sqDe(t.id), M.personal._test.H().u], [['', null, true], u + 1], 'personal, un paso'); ok(!chip(), 'una personal sigue en el calendario de un cliente');
      M.personal._p.cerrarCard(true); if (M.diaVentana.abierta()) M.diaVentana.cerrar(); await espera(460); await M.personal.deshacer(); await hasta(async () => json(await sqDe(t.id)) === json([CLIENTE, [CLIENTE, 'sf-zeta'], false]), 3000, '⌘Z'); igual(await sqDe(t.id), [CLIENTE, [CLIENTE, 'sf-zeta'], false], '⌘Z'); await hasta(chip, 2000, 'otra vez en su día');
    });
  });

  prueba('SF175', 'Lo elegido, entero y limpio (D-870, D-871): marcar un cliente en una tarea cuyo cliente ya no existe no deja al que falta el primero; «/sesión» en la barra lleva todos los clientes elegidos; y lo que se escribe mientras se guarda la anterior sigue en el campo', async () => {
    await sqMac(async () => {
      const t = await M.personal.tarea({ txt: 'De quien ya no está SF175', fecha: '2026-11-05' }); await M.personal._p.cambiar(t.id, x => { x.cliente = 'cliente-borrado'; return x; }); await M.personal._p.abrirCard(t.id, { ed: true }); await espera(60);
      ppCard().querySelector('.pp-ccli').click(); await dqMarca(CLIENTE); await dqPulsa('listo'); await hasta(async () => (await sgT(t.id)).cliente !== 'cliente-borrado', 2000, 'sigue el que ya no está'); igual(await sqDe(t.id), [CLIENTE, null, false], 'solo el marcado'); M.personal._p.cerrarCard(true); await espera(60);
      q('.pp-nueva .pp-ib[data-pp="ncli"]').click(); await dqPulsa('s-personal'); await dqPulsa('listo'); sqIntro('Primera SF175'); sqBarra().value = 'Segunda SF175'; await geTarea('Primera SF175'); await espera(200); igual(sqBarra().value, 'Segunda SF175', 'lo escrito mientras se guardaba'); sqBarra().value = '';
      await seListo(); q('.pp-nueva .pp-ib[data-pp="ncli"]').click(); await dqMarca('sf-zeta', CLIENTE); await dqPulsa('listo'); await espera(40); const i = sqEscribe('/'); i.setSelectionRange(1, 1); i.dispatchEvent(new W.InputEvent('input', { bubbles: true })); await espera(40); naTecla(i, 'Enter'); await hasta(() => q('form.pp-ns'), 2000, '«Nueva sesión»');
      igual(qa('form.pp-ns [data-ns="cli-x"]').map(b => b.dataset.c), ['sf-zeta', CLIENTE], 'en «Nueva sesión»'); q('form.pp-ns').dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); const s = await hasta(async () => (await M.personal.tareas()).find(k => k.tipo === 'sesion'), 3000, 'la sesión'); igual([(await sgT(s.id)).clientes, q('.pp-nde')], [['sf-zeta', CLIENTE], null], 'la sesión y la barra vacía'); M.personal._p.cerrarCard(true);
    });
  });

  prueba('SF176', 'Al perder el turno (D-559, D-871): lo marcado en el globo de una ficha y lo escrito en ella entran los dos, y se cierran; la pregunta de la barra se cierra sin crear nada y lo escrito sigue en el campo', async () => {
    await sqMac(async () => {
      try {
        await sgEsp('sq176', 'Boda SQ176'); const t = await M.personal.tarea({ txt: 'Se la llevan SF176', fecha: '2026-11-05', cliente: CLIENTE }); await M.personal._p.abrirCard(t.id, { ed: true }); await espera(60);
        const c = ppCard().querySelector('[data-pp="ct"]'); c.focus(); c.textContent = 'Se la llevan, cambiada SF176'; c.dispatchEvent(new W.InputEvent('input', { bubbles: true })); ppCard().querySelector('.pp-ccli').click(); await dqMarca('sf-zeta', 'sq176'); await vvOtra('sf176-otra'); await hasta(async () => (await sgT(t.id)).txt === 'Se la llevan, cambiada SF176' && json((await sgT(t.id)).clientes) === json([CLIENTE, 'sf-zeta', 'sq176']) && !dqPop() && !ppCard(), 3000, 'guardada y cerrada');
        const r = await sgT(t.id); igual([r.txt, r.cliente, r.clientes, !!dqPop(), !!ppCard()], ['Se la llevan, cambiada SF176', CLIENTE, [CLIENTE, 'sf-zeta', 'sq176'], false, false], 'la ficha'); await vvUsar(); await paginaAbierta(); await taAbrir(); await espera(60);
        await M.personal._p.abrirCard(t.id, { ed: true }); await espera(60); ppCard().querySelector('.pp-ccli').click(); await dqMarca('sf-zeta'); M.personal._p.cerrarCard(); await hasta(async () => json((await sgT(t.id)).clientes) === json([CLIENTE, 'sq176']) && !dqPop(), 3000, 'lo marcado'); igual([(await sgT(t.id)).clientes, !!dqPop()], [[CLIENTE, 'sq176'], false], 'cerrada la ficha sin pulsar «Listo», lo marcado');
        const n = (await geTareas()).length; sqIntro('A medias SF176'); await hasta(() => dqBoton('personal'), 2000, 'la pregunta'); await vvOtra('sf176-otra2'); await espera(250); igual([!!dqPop(), (await geTareas()).length, sqBarra() && sqBarra().value], [false, n, 'A medias SF176'], 'la pregunta de la barra');
      } finally { await vvUsar(); }
    });
  });

  prueba('SF177', 'Con el globo de la barra abierto, el clic en otro icono hace dos cosas (D-871): se queda con lo marcado y vale para ese icono, que no se mueve de debajo del puntero hasta soltarlo: el calendario y la campana se abren a la primera', async () => {
    await sqMac(async () => {
      const raton = (el, tipo) => { const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, view: W, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; el.dispatchEvent(new (tipo === 'click' ? W.MouseEvent : W.PointerEvent)(tipo, tipo === 'click' ? { ...o, detail: 1 } : o)); };
      const pulsaEn = async (sel, que) => { const el = q(sel), x0 = el.getBoundingClientRect().left; raton(el, 'pointerdown'); await espera(60); ok(!dqPop(), que + ': el globo sigue'); igual([el.isConnected, q(sel) === el, Math.abs(el.getBoundingClientRect().left - x0) < 0.6], [true, true, true], que + ' se mueve al pulsarlo'); raton(el, 'pointerup'); raton(el, 'click'); await espera(80); };
      const cal = '.pp-nueva .pp-ib[data-pp="nfecha"]', abre = async (...l) => { await espera(420); (q('.pp-nde') || q('.pp-nueva .pp-ib[data-pp="ncli"]')).click(); await hasta(() => dqPop(), 2000, 'el globo'); for (const f of l) await f(); };
      ok((await M.avisos.tipo('tar', { on: true, cuando: ['1h'] })).ok, 'los avisos'); await abre(() => dqMarca('sf-zeta', CLIENTE)); await pulsaEn(cal, 'el calendario'); await hasta(() => M.controles.abierto(), 2000, 'el calendario no se abre'); igual(sqTxt(q('.pp-nde')), `${SG_Z} · ${NOMBRE}`, 'lo marcado'); M.controles.cerrar(); await hasta(() => !M.controles.abierto(), 3000, 'cerrar el calendario');
      await geNueva('2026-11-20', '09:30'); await hasta(() => q('.pp-nueva [data-pp="naviso"]'), 2000, 'la campana'); await abre(() => dqPulsa('s-personal')); await pulsaEn('.pp-nueva [data-pp="naviso"]', 'la campana'); await hasta(() => q('.av-pop'), 2000, 'la campana no se abre'); igual([sqTxt(q('.pp-nde')), mvTxt(q('.pp-nueva [data-pp="naviso"]'))], ['Personal', 'A su hora'], 'personal'); q('.av-pop [data-av-listo]').click(); await espera(60);
      // soltar fuera de donde se pulsó (sin clic): lo marcado entra igual
      await geNueva('', ''); await abre(() => dqMarca(CLIENTE)); raton(q('.pp-tareas'), 'pointerdown'); raton(q('.pp-tareas'), 'pointerup'); await espera(80); igual([!!dqPop(), sqTxt(q('.pp-nde'))], [false, NOMBRE], 'sin clic');
    });
  });

  prueba('SF178', 'La ficha donde nace una tarea, sin rarezas (D-873, D-876): «Personal» antes de escribir deja el foco en el título; «Trabajo» no vuelve a preguntarlo en el globo, y un clic fuera lo da por dicho; ⌘Z de «Personal» se lleva también su aviso, y ⇧⌘Z lo devuelve; si no se puede guardar, los dos botones siguen', async () => {
    await sqMac(async () => {
      const av = id => json(M.avisos.propio('tar|' + id)), ct = () => ppCard().querySelector('[data-pp="ct"]'), minis = () => qa('.pp-ov:not(.sale) .pp-cqb').map(sqTxt), titulo = async txt => { const c = ct(); c.focus(); c.textContent = txt; c.dispatchEvent(new W.InputEvent('input', { bubbles: true })); return geTarea(txt); }, desde = async () => { a43Ctx(await hasta(() => q('.pp-sd[data-day="2026-11-06"]'), 2000, 'el día 6')); a43Elige('Nueva tarea'); await hasta(() => ppCard(), 2000, 'la tarjeta'); await espera(40); }, cierra = async () => { ppTecla('Escape'); await ppFuera(); };
      ok((await M.avisos.tipo('tar', { on: true, cuando: ['1h'] })).ok, 'los avisos'); await M.personal.set({ vista: 'semana', tsem: 0, tcli: null }); await espera(80);
      await desde(); await dqPulsaMini('c-personal'); ok(D.activeElement === ct(), 'sin título, el foco va a ' + (D.activeElement.className || D.activeElement.tagName)); await cierra();
      await desde(); const a = await titulo('Con aviso SF178'); await dqPulsaMini('c-personal'); await hasta(() => av(a.id) === '["0"]', 3000, 'su aviso: ' + av(a.id)); ok(D.activeElement === ppCard().querySelector('.pp-ccli'), 'con título, el foco'); await M.personal.deshacer(); await hasta(() => av(a.id) === 'null', 3000, '⌘Z deja su aviso: ' + av(a.id)); igual(await sqDe(a.id), ['', null, false], '⌘Z'); await M.personal.rehacer(); await hasta(() => av(a.id) === '["0"]', 3000, '⇧⌘Z sin su aviso: ' + av(a.id)); await cierra();
      await desde(); const b = await titulo('De trabajo SF178'); await dqPulsaMini('c-trabajo'); await hasta(() => dqFila(CLIENTE), 2000, 'los clientes'); igual([!!dqBoton('s-trabajo'), sqTxt(dqPop().querySelector('.pp-dqt'))], [false, '¿Para quién?'], 'lo pregunta otra vez'); sqTecla('Escape'); await espera(40); igual(minis(), ['Personal', 'Trabajo'], 'Esc lo da por dicho'); await dqPulsaMini('c-trabajo'); await hasta(() => dqFila(CLIENTE), 2000, 'los clientes'); { const o = { bubbles: true, cancelable: true, view: W, clientX: 5, clientY: 5 }, c = ct(); c.dispatchEvent(new W.PointerEvent('pointerdown', o)); c.dispatchEvent(new W.PointerEvent('pointerup', o)); } await hasta(() => !minis().length, 2000, 'un clic fuera no lo da por dicho'); igual([sqTxt(ppCard().querySelector('.pp-ccli')), await sqDe(b.id)], ['Sin cliente', ['', null, false]], 'de trabajo'); await cierra();
      await desde(); const c = await titulo('No se guarda SF178'); await espera(80); const P = W.IDBObjectStore.prototype, put0 = P.put; try { P.put = function (v, k) { if (this.name === 'tareas') throw new W.DOMException('SF178: lleno', 'QuotaExceededError'); return put0.call(this, v, k); }; await dqPulsaMini('c-personal'); await espera(250); } finally { P.put = put0; } igual([minis(), (await sqDe(c.id))[2]], [['Personal', 'Trabajo'], false], 'sin guardarse, ya no pregunta'); await dqPulsaMini('c-personal'); await hasta(async () => (await sgT(c.id)).personal, 2000, 'a la segunda'); igual(minis(), [], 'ya dicho'); await cierra(); M._in.clearToasts();
    });
  });
  // ---- /sin-frontera · lote 9 ----

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
