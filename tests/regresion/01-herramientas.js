'use strict';   // un trozo de la batería: el índice y cómo se carga, en tests/regresion.js
  const CLIENTE = 'prueba-regresion', NOMBRE = 'Cliente de prueba', MES = '2026-11';
  const V_ARCHIVO = 39, V_IDB = 45;   // IndexedDB 45 desde la 5.54 (las bases de la nube, D-1022: no viajan en el archivo); IndexedDB 44 y v39 desde la 5.34 (un aviso «a su hora», D-858); IndexedDB 43 y v38 desde la 5.32 (una tarea personal o de varios clientes, D-836); IndexedDB 42 y v37 desde la 5.23 (la entrega de una sesión, D-783); IndexedDB 41 y v36 desde la 5.15 (un cobro en efectivo, D-732); IndexedDB 40 y v35 desde la 5.08 (seis claves más en los avisos, D-645); IndexedDB 39 y v34 desde la 5.07 (el estado de un cliente, D-637); IndexedDB 38 y v33 desde la 5.00 (el vídeo de un reel, D-599); IndexedDB 37 y v32 desde la 4.99 (el fin de una tarea de varios días, D-590); IndexedDB 36 y v31 desde la 4.77 (los avisos, D-471); IndexedDB 35 y v30 desde la 4.73 (los seguidores en «Cómo fue», D-430); IndexedDB 34 y v29 desde la 4.68 (el mes en el nombre, D-415); IndexedDB 33 y v28 desde la 4.65 (las campañas, D-391); IndexedDB 32 y v27 desde la 4.63 (las preguntas, la hora de una tarea y las notas hechas, D-383 a D-385); IndexedDB 31 y v26 desde la 4.61 (el ojo de las tareas y notas de un esporádico, D-378); 30 y v25 desde la 4.60 (el cobro libre de un esporádico, sin sesión, D-377); 29 y v24 desde la 4.59 (el IVA de acuerdos y facturas, «Sin IVA» del cliente y los paquetes con permanencia, lo que no incluyen y sus condiciones, D-374, D-375); 28 y v23 desde la 4.58 (la huella de lo demás de su web, en «enviados», D-372); 27 y v22 desde la 4.54 (los estilos, lo enviado a la web y los meses provisionales, D-355, D-356, D-358); 26 y v21 desde la 4.51 (los acuerdos y los paquetes, D-305 a D-307); 25 y v20 desde la 4.47 (el acuerdo, el servicio, las entregas y la reunión, D-288 a D-292); 24 desde la 4.33 (la marca «copia» de una foto que bajó como copia de trabajo, D-259); 23 desde la 4.32 (la nube, almacén 'nube', D-253); 22 desde la 4.31 (el diario de cambios, D-250); v19 y 21 desde la 4.27 (el porqué y cómo fue de cada mes, el almacén 'meses', D-238); v18 y 20 desde la 4.26 (cobros y sus facturas en PDF, la cuota de un cliente, D-232); v17 y 19 desde la 4.24 (varios clientes, fin y plantillas de material de una sesión, D-217 a D-220); v16 y 18 desde la 4.22 (sesiones, esporádicos, material y el almacén 'tfotos', D-206 a D-208); la versión del archivo de «⇅ Exportar» y la de IndexedDB: v8 y 10 desde la 3.91 (D-119); v9 y 11 desde la 3.92 (D-120); v10 y 12 desde la 3.95 (D-124); v11 y 13 desde la 4.01 (D-130); v12 y 14 desde la 4.15 (D-179); v13 y 15 desde la 4.16 (D-180); v14 y 16 desde la 4.17 (D-183); v15 y 17 desde la 4.19 (D-193)
  // la batería va con el reloj de la mesa parado antes de sus fechas (noviembre de 2026): nada vence ni pasa solo a Publicado
  // salvo en las pruebas que lo adelantan (D-120)
  const RELOJ_PRUEBAS = Date.parse('2026-10-01T10:00:00+02:00');
  const CLIENTE2 = 'prueba-regresion-b', NOMBRE2 = 'Otro cliente de prueba';   // el segundo cliente (bandeja por cliente, D-041)
  const DE_PRUEBA = c => c === CLIENTE || c === CLIENTE2;
  const $ = id => document.getElementById(id);
  const T = [];                                    // {id, titulo, fn}
  // un id repetido, también en otro archivo, es un error de la batería: se apunta y no empieza (D-902)
  const prueba = (id, titulo, fn) => { if (T.some(t => t.id === id)) BATERIA.repetida(id); T.push({ id, titulo, fn }); };
  let W, D, M;                                     // la ventana del iframe, su documento y su MESA

  // Lo que se mueve (D-1102 a D-1114) va apagado en toda la batería, que mide y pulsa en cuanto algo está dibujado, salvo en sus pruebas
  // (38-animaciones.js), que lo encienden: `mvSe`. Se dice antes de cada prueba y cada vez que una recarga la Mesa
  let mvSe = false;
  const mvQuieta = () => { const v = M && M._in && M._in.mueve; if (v) v.quieto(!mvSe); };

  // ---------- utilidades ----------
  const espera = ms => new Promise(r => setTimeout(r, ms));
  // Una espera nunca se rinde antes de HASTA_MIN (D-899): con el Mac cargado lo esperado llega, pero tarde, y una espera de 1 a 3 s
  // caía sin que nada estuviera roto. La prueba que pasa no tarda más: sale en cuanto se cumple. `justo`: el plazo es lo que se prueba.
  const HASTA_MIN = 6000;
  async function hasta(fn, ms = 6000, que = 'la condición', justo = false) {
    const tope = justo ? ms : Math.max(ms, HASTA_MIN), t0 = Date.now();
    for (;;) {
      let v; try { v = await fn(); } catch (e) { v = null; }
      if (v) return v;
      if (Date.now() - t0 > tope) throw new Error(`no se cumplió ${que} en ${tope} ms`);
      await espera(50);
    }
  }
  function ok(c, msg) { if (!c) throw new Error(msg); }
  const json = v => JSON.stringify(v);
  function igual(a, b, msg) { if (json(a) !== json(b)) throw new Error(`${msg}\n  esperado: ${json(b)}\n  obtenido: ${json(a)}`); }
  function cerca(a, b, tol, msg) { if (!(Math.abs(a - b) <= tol)) throw new Error(`${msg}: ${a} frente a ${b} (tolerancia ${tol})`); }
  const q = s => D.querySelector(s), qa = s => [...D.querySelectorAll(s)];
  const slot = id => M.board().slots.find(s => s.id === id);
  // lo que una Mesa de antes guardaba al subir a Notion (markUploaded, apagado desde el lote 4, D-361): para probar datos viejos
  const subidoViejo = (id, fileIds = slot(id).photos.slice(), note = String(slot(id).note || '').trim()) => M._test.setSlot(id, { uploaded: { fileIds, note, crop: '[]', at: new Date().toISOString() } });
  const celda = id => q(`.cell[data-slot="${id}"]`);

  // fotos sintéticas: un color, una cuadrícula y su nombre; la misma foto (nombre) siempre da los mismos bytes
  const FOTOS = {};
  async function foto(nombre, w = 1200, h = 1500, color = '#4a7a9c') {
    if (!FOTOS[nombre]) {
      const c = D.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d');
      x.fillStyle = color; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w / 4, h / 4);                 // una esquina marcada: se ve si se voltea o recorta
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = Math.max(2, w / 300);
      for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(w * i / 10, 0); x.lineTo(w * i / 10, h); x.moveTo(0, h * i / 10); x.lineTo(w, h * i / 10); x.stroke(); }
      x.fillStyle = '#ffffff'; x.font = `bold ${Math.round(w / 12)}px sans-serif`; x.textAlign = 'center'; x.fillText(nombre, w / 2, h / 2);
      FOTOS[nombre] = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
    }
    return new W.File([FOTOS[nombre]], nombre, { type: 'image/jpeg', lastModified: 1767225600000 });
  }

  // publicaciones de prueba: {id:'r1', name:'Foto 1.1', type, date} en noviembre de 2026
  const TIPO_NOMBRE = { Foto: 'Foto', Carrusel: 'Carrusel', Reel: 'Reel' };
  function pub(n, tipo = 'Foto', dia = n + 2, mes = MES) {
    const d = String(dia).padStart(2, '0');
    return { id: `r${n}${mes === MES ? '' : '-' + mes}`, name: `${TIPO_NOMBRE[tipo]} 1.${n}`, type: tipo, date: `${mes}-${d}T12:00:00.000+01:00` };
  }

  async function limpiar() {
    if (M.libre && M.libre.abierto()) M.libre.cerrar();
    if (M.hs && M.hs.activo()) M.hs.ver(false);
    if (M.revisar && M.revisar._reset) M.revisar._reset();   // una revisión de «sube» pendiente no llega a la prueba siguiente
    await M.flush();                               // el guardado va con retraso: purge borra las fotos que nombra el tablero guardado
    for (const b of await M.boards()) if (DE_PRUEBA(b.client)) await M.purge(b.key);
    for (const c of [CLIENTE, CLIENTE2]) await M._test.borrarBandeja(c);   // la bandeja ya no se va con el último mes (D-072)
    for (const c of [CLIENTE, CLIENTE2]) W.localStorage.removeItem('mesa-pestanas:' + c);
    M._test.vaciarClip();
    if (M._test.olvidarDonde) M._test.olvidarDonde();
    if (M._test.ubBorrar) await M._test.ubBorrar();   // el catálogo de ubicaciones y las listas (D-124)
    if (M._test.perBorrar) await M._test.perBorrar();   // las listas de personas (D-130)
    if (M._test.cobBorrarTodo) await M._test.cobBorrarTodo();   // los cobros, sus PDF y las cuotas (D-232)
    if (M._test.mesBorrarTodo) await M._test.mesBorrarTodo();   // el porqué y cómo fue de cada mes (D-238)
    if (M._test.estBorrarTodo) await M._test.estBorrarTodo();   // los estilos y lo enviado a la web (D-355, D-356)
    if (M._test.entBorrarTodo) await M._test.entBorrarTodo();   // las entregas (D-290)
    if (M._test.campBorrarTodo) await M._test.campBorrarTodo();   // las campañas (D-391)
    if (M._test.avBorrarTodo) await M._test.avBorrarTodo();   // los avisos (D-471)
    if (M._test.zfPoner) M._test.zfPoner([]);   // lo que dijo Zernio (D-472)
    if (M._test.camposBorrar) await M._test.camposBorrar([CLIENTE, CLIENTE2]);   // servicio, día de entregas y métricas (D-289, D-290, D-292)
  }
  // borrar el mes y su bandeja: como una mesa que no tiene ese tablero
  const sinMes = async key => { await M.purge(key); await M._test.borrarBandeja(CLIENTE); };
  // un tablero nuevo del cliente de prueba (borra antes los suyos)
  async function tablero(slots, { mes = MES } = {}) {
    await limpiar();
    const r = await M.init({ client: CLIENTE, clientName: NOMBRE, month: mes, slots, past: [], force: true });
    ok(r && r.key === `${CLIENTE}-${mes}`, 'no se abrió el tablero de prueba: ' + json(r));
    return r;
  }
  // fotos a la bandeja y de ahí a una publicación (sin avisos: es la primera vez que se usan)
  async function poner(slotId, files) {
    const ids = await M.addFiles(files);
    ok(ids.length === files.length, `no entraron las fotos: ${json(ids)}`);
    for (const id of ids) M._test.place(slotId, id);
    return ids;
  }
  const dialogo = () => q('.detail:not([hidden])');
  // lote 4 de «Varias ventanas» (D-558): el «claim» de otra ventana deja esta mirando, sin tapa; «Usar aquí» la devuelve donde estaba
  async function vvOtra(id = 'otra-pestana-de-prueba') { const bc = new W.BroadcastChannel('mesa-feed'); bc.postMessage({ t: 'claim', id }); bc.close(); await hasta(() => M._in.mira, 4000, 'la mesa mirando'); }
  async function vvUsar() { if (M._in.mira) await M._test.vv.usar(); await hasta(() => !M._in.locked && !M._in.mira, 4000, '«Usar aquí»'); }
  async function pulsar(sel, ms = 4000) { const b = await hasta(() => q(sel), ms, `el botón ${sel}`); b.click(); await espera(30); return b; }

  // ---------- editor ----------
  const ed = () => M.libre._ed();
  async function abrirEditor(slotId, i = 0) {
    const r = await M.libre.abrir(slotId, i);
    ok(r && r.ok, 'no se abrió el editor: ' + json(r));
    await hasta(() => ed() && ed().el && ed().el.isConnected, 4000, 'el editor abierto');
    return ed();
  }
  // pulsa una acción del editor como sus botones (data-lb), aunque ese botón no esté a la vista ahora
  function accion(lb, data = {}) {
    const E = ed(); ok(E, 'el editor no está abierto');
    const b = D.createElement('button'); b.type = 'button'; b.hidden = true; b.dataset.lb = lb;
    Object.entries(data).forEach(([k, v]) => { b.dataset[k] = v; });
    E.el.append(b); b.click(); b.remove();
  }
  function tecla(key, o = {}) {
    const e = new W.KeyboardEvent('keydown', { key, code: o.code ?? '', metaKey: !!o.meta, altKey: !!o.alt, shiftKey: !!o.shift, ctrlKey: !!o.ctrl, bubbles: true, cancelable: true });
    (o.en || D.body).dispatchEvent(e);
  }
  // el menú de copias: clic derecho en el símbolo de la cabecera (D-263)
  const mcLogo = () => q('.appbar .brand');
  const mcAbrir = () => { const b = mcLogo(), r = b.getBoundingClientRect(); b.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, view: W })); return q('.cpmenu.cp-copias'); };
  const mcCerrar = () => tecla('Escape', { en: D.activeElement || D.body });
  const mcItems = m => [...m.querySelectorAll('[role="menuitem"]')].map(b => b.firstChild.textContent.trim());
  const mcElegir = t => { const m = mcAbrir(); ok(m, 'sin el menú de copias'); const b = [...m.querySelectorAll('[role="menuitem"]')].find(x => x.firstChild.textContent.trim() === t); ok(b, 'el menú de copias no tiene ' + t); b.click(); };
  async function nuevoCliente(tipo = 'redes') {   // del menú del símbolo (D-284): primero el tipo en tres tarjetas y después sus datos (D-289)
    mcElegir('Nuevo cliente'); const f = await hasta(() => q('.detail form.nctipos'), 2000, 'las tarjetas de «Nuevo cliente»');
    f.querySelector(`input[value="${tipo}"]`).click(); f.requestSubmit(); await hasta(() => q('.detail [data-form="newclient"]'), 2000, '«Nuevo cliente»'); }   // del menú del símbolo (D-284; antes «+ Cliente»)
  // «+ Hueco» desde el clic derecho del feed (D-282; antes, un chip de la barra del mes): con 2, apagado, no hace nada
  async function huecoMas() {
    const g = await hasta(() => q('.feed .grid'), 4000, 'el feed'), r = g.getBoundingClientRect();
    g.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.x + 5, clientY: r.y + 5, view: W }));
    const m = await hasta(() => q('.cpmenu[aria-label="Feed"]'), 2000, 'el menú del feed');
    const b = [...m.querySelectorAll('[role="menuitem"]')].find(x => /Hueco/.test(x.textContent) && !/Quitar/.test(x.textContent));
    if (b && !b.disabled) b.click(); else tecla('Escape', { en: D.activeElement || D.body });
    await espera(30);
  }
  const compDe = i => { const x = ed().sl[i]; return x.comp || x.raw; };
  const elegir = el => { ed().sel = el.id; ed().mas = []; };
  // tamaño de la diapositiva abierta en px de salida (1440 de ancho), por su formato; no se usa E.sz, que es el del último
  // dibujo y no cambia con la pestaña en segundo plano
  const tam = () => { const E = ed(), x = compDe(E.i), p = x.els.find(e => e.t === 'foto' && M.files[e.src]), d = p ? M.files[p.src] : { w: 4, h: 5 }; return { W: 1440, H: Math.round(1440 / M._in.fmtRatio(E.fmt || 'v45', d.w, d.h)) }; };
  // un hueco de foto (elemento 'hueco', libre ≥ 1.9) en x, y, w, h (fracciones de la diapositiva)
  const huecoEl = (id, x, y, w, h) => ({ id, t: 'hueco', x, y, w, h, rot: 0, op: 1, lock: false, sh: 0, color: '#d9d5cd', b: 0, bc: null, r: 0, textos: [] });
  // una foto puesta en un hueco como desde la bandeja del editor (pickf), en la diapositiva abierta; tecla: lo que se contesta
  // si su orientación no coincide con la del hueco (D-050)
  async function enHueco(i, huecoId, f, resp) {
    ok(ed().i === i, `la diapositiva abierta es la ${ed().i + 1}, no la ${i + 1}`);
    ed().pick = { modo: 'rep', id: huecoId };
    accion('pickf', { f });
    if (resp) { await hasta(() => preguntaHueco(), 4000, 'la pregunta 1 / 2'); tecla(resp); }
    return hasta(() => compDe(i).els.find(e => e.t === 'foto' && e.src === f), 4000, 'la foto en el hueco');
  }
  const preguntaHueco = () => { const a = ed() && ed().ask; return a && a.classList.contains('lb-ask12') ? a : null; };
  async function aplicarEditor() {
    accion('aplicar');
    await hasta(() => !M.libre.abierto() && !M.libre.aplicando(), 15000, 'que el editor aplique y se cierre');
    await espera(100);
  }

BATERIA.llega();   // la última línea: sin ella, la batería da este archivo por roto y no empieza
