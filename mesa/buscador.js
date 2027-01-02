// buscador.js · 1.0 · buscar en la Mesa: ⌘K y la lupa de la barra (encargo «Inicio de la Mesa», lote 11: D-982 a D-988). Solo en el Mac (index.html).
// Se carga en async, detrás de personal.js y portada.js, y se registra en EXT.buscador: finanzas.js dice con él que la lupa es suya (`buscar`), lo abre
// y lo cierra. Si no llega, la lupa de la barra hace lo suyo en Finanzas y ⌘K no hace nada.
//
// No tiene reglas propias: qué se ha pasado, qué falta, qué urge y de quién es algo lo dicen personal.js, portada.js y el núcleo; aquí se pone en
// filas y se busca. No guarda lo que se escribe ni manda nada fuera: solo, en este navegador, las claves de lo último que se abrió desde aquí.
// Las cuentas (MESA.buscador._r) reciben datos y devuelven el resultado, sin `document`.
(function () {
  'use strict';
  const VERSION = '1.1', M = window.MESA, D = document;
  if (!M || D.documentElement.hasAttribute('data-movil')) return;
  const I = () => M._in, P = () => M.personal._p, E = () => P().EXT.portada;

  // ---------- las cuentas ----------
  const TIPOS = [['todo', 'Todo'], ['pub', 'Publicaciones'], ['tar', 'Tareas'], ['ses', 'Sesiones y reuniones'], ['cli', 'Clientes'], ['fac', 'Facturas'], ['cam', 'Campañas']];
  const ORDEN = ['cli', 'pub', 'tar', 'ses', 'fac', 'cam'], nomTipo = k => (TIPOS.find(t => t[0] === k) || ['', ''])[1], TOPE = 4;
  const llano = t => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  // todas las palabras, en cualquier orden. Vacío, todo
  const busca = (q, l) => { const pa = llano(q).split(/\s+/).filter(Boolean); return pa.length ? l.filter(y => pa.every(w => y.z.includes(w))) : l; };
  // De una lectura, lo que se ve: [{ n: su nombre, k: su tipo, l: filas, hay: cuántas hay en total }]. x: { q, tp, vacio(): los grupos sin texto,
  // hacer: las filas de «Hacer», crea(texto): la última, o null }
  function grupos(filas, x) {
    const q = x.q.trim(), cre = q && (x.tp === 'todo' || x.tp === 'tar') && x.crea(q), fin = cre ? [{ n: '', k: 'cre', l: [cre], hay: 1 }] : [];
    if (x.tp !== 'todo') {
      const m = new Map(); for (const y of busca(q, filas.filter(f => f.k === x.tp))) { const g = y.gk || y.g; if (!m.has(g)) m.set(g, { n: y.g, k: x.tp, l: [] }); m.get(g).l.push(y); }
      return [...[...m.values()].map(g => ({ ...g, hay: g.l.length })), ...fin];
    }
    if (!q) return x.vacio().filter(g => g.l.length);
    const l = busca(q, filas), g = ORDEN.map(k => { const s = l.filter(y => y.k === k); return { n: nomTipo(k), k, l: s.slice(0, TOPE), hay: s.length }; }), h = busca(q, x.hacer);
    return [...g, { n: 'Hacer', k: 'hac', l: h, hay: h.length }].filter(y => y.l.length).concat(fin);
  }
  // lo último abierto: la clave delante, sin repetirla, y seis como mucho
  const reciente = (l, u) => [u, ...l.filter(y => y !== u)].slice(0, 6);
  // lo que pide atención, tres de cada como mucho; si hay más, una fila que lleva al resto
  const tres = (l, resto) => (l.length > 3 ? [...l.slice(0, 3), resto(l.length - 3)] : l);

  // ---------- de cada cosa, su fila ----------
  // { k tipo · u su clave · ico su dibujo, o `foto` · t nombre · s de quién y cómo va · m a la derecha · mc su color · g grupo con su tipo elegido · o orden ·
  //   gk su clave, si dos pueden llamarse igual · sg la `s` con su tipo elegido, donde el grupo ya dice el resto · x lo demás que se busca · he hecha, tachada · r lo que se hace sin abrirla · ab lo que abre } y z, su texto llano
  const DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], DIAL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const NB = ' ', pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, May = t => t.charAt(0).toUpperCase() + t.slice(1), GR = 1e14;
  const enlista = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);
  function filasDe(R, pide1) {
    const p = P(), X = I(), C = X.cob, KC = X.camp, ES = X.estado, a = [], hoy = R.hoy, dias = x => p.difD(x, hoy), num = x => +x.replace(/-/g, '');
    const corto = x => p.corto(x) + (Math.abs(dias(x)) < 180 ? '' : ' ' + x.slice(0, 4));   // el año, solo si está lejos
    // «Hoy», «Mañana», «Ayer», «vie 18» o, de otro mes, «vie 2 ene»; con su hora
    const cuando = (x, h) => { if (!x) return 'Sin fecha'; const n = dias(x), t = n === 0 ? 'Hoy' : n === -1 ? 'Mañana' : n === 1 ? 'Ayer' : `${DIA3[p.dow(x)]} ${x.slice(0, 7) === hoy.slice(0, 7) ? +x.slice(8) : corto(x)}`; return h ? `${t}, ${h}` : t; };
    const hace = n => (n === 1 ? 'Ayer' : `hace ${n} días`), deDia = x => (x ? `${DIAL[p.dow(x)]} ${+x.slice(8)} ${p.MESL[+x.slice(5, 7) - 1]} ${x.slice(0, 4)}` : 'sin fecha');
    const nombre = c => String((p.cliDe(c) || {}).name || ''), nombres = l => enlista(l.map(nombre));
    const pon = f => { f.z = llano([f.t, f.s, f.m, f.x].filter(Boolean).join(' ')); a.push(f); return f; };

    // los clientes: los mensuales, los esporádicos y, detrás, los que no están en marcha. A la derecha, lo que urge de cada uno, como en su fila de Clientes
    const urg = new Map(R.urgencia().map(u => [u.id, u]));
    [...R.filas.map(f => [f.c, X.esContenido && X.esContenido(f.c.id) ? 'Solo contenido' : 'Mensual']), ...p.esps().map(e => [{ ...e, name: String(e.txt || '') }, 'Esporádico'])].forEach(([c, tipo], i) => {
      const q = p.urge({ c }, urg.get(c.id)), act = !ES || ES.de(c) === 'activo', esp = tipo === 'Esporádico';
      pon({ k: 'cli', u: 'cli:' + c.id, cli: c.id, t: String(c.name || ''), s: tipo, m: q.txt, mc: q.k, g: !act ? 'Los demás' : esp ? 'Esporádicos' : 'Mensuales', o: (act ? 0 : 1e4) + (esp ? 5e3 : 0) + i, x: 'cliente', ab: () => abreCliente(c.id) });
    });

    // las publicaciones de todos los meses, cada una una vez: una colaboración está en dos tableros
    const cont = c => !!(X.esContenido && X.esContenido(c));   // los tableros viejos de un cliente de «Solo contenido» no se ven ni se abren (D-312): sus publicaciones, tampoco
    for (const o of R.pubs) {
      const cs = o.clientes.filter(c => p.cliOk(c) && !cont(c)); if (!cs.length || cont(o.B.client)) continue;
      const canc = o.e0 === 'cancelado', x = { tipo: 'post', s: o.s, B: o.B, clientes: cs, dia: o.dia, hora: o.hora, e: o.e, reel: o.reel, ts: o.ts, cat: o.ya ? 'pasado' : '' };
      const k = canc ? 'ca' : o.e === 'publicado' ? 'si' : o.dia && o.ya ? 'pa' : o.e === 'programado' ? 'ok' : o.e === 'aprobar' ? 'es' : 'no', pide = k !== 'pa' && !canc && pide1(x) && motivo(x);
      const como = pide || { ca: 'Cancelado', ok: 'Programado', si: 'Publicado', pa: 'Se ha pasado', es: 'Espera al cliente' }[k] || M.portada._falta({ k, x }).replace(/^Lista$/, 'Sin programar');
      const f = (o.s.photos || [])[0];
      pon({ k: 'pub', u: 'pub:' + o.s.id, foto: f || '', ico: 'foto', t: X.shortLabel(o.s.name, o.s.type) || 'Publicación', s: `${cs.map(nombre).join(' × ')} · ${como}`, m: canc && !o.dia ? '' : cuando(o.dia, o.hora), mc: k === 'pa' ? 'red' : '',
        g: canc ? 'Canceladas' : k === 'pa' ? 'Se han pasado' : k === 'si' ? 'Publicadas' : o.dia ? 'Próximas' : 'Sin fecha', o: canc ? 6 * GR - o.ts : k === 'pa' ? o.ts : k === 'si' ? 4 * GR - o.ts : o.dia ? GR + o.ts : 2 * GR,
        x: `${deDia(o.dia)} ${o.reel ? 'reel' : o.k === 'c' ? 'carrusel' : 'foto'} ${{ pa: 'sin publicar', no: 'sin programar', es: 'en revisión' }[k] || ''}`, pa: k === 'pa', ab: () => p.abrirPost(o.B.key, o.s.id) });
    }
    // las historias: un cliente y un día, una sola cosa, como en todo el inicio
    for (const h of M.portada._r.historias({ hs: R.hs, ve: () => true }, () => true)) {
      const c = h.clientes[0]; if (!p.cliOk(c) || cont(c)) continue; const fue = h.dia < hoy, ts = X.ts(h.dia + 'T12:00:00Z'), como = h.sin ? M.portada._falta({ k: 'no', x: h }) : (fue ? 'Publicada' : 'Programada') + (h.n === 1 ? '' : 's');
      pon({ k: 'pub', u: `hs:${c}|${h.dia}`, foto: '', ico: 'historias', t: pl(h.n, 'historia', 'historias'), s: `${nombre(c)} · ${como}`, m: cuando(h.dia), mc: '', g: !fue ? 'Próximas' : h.sin ? 'Historias pasadas' : 'Publicadas', o: !fue ? GR + ts : (h.sin ? 5 : 4) * GR - ts, x: deDia(h.dia) + ' historias', ab: () => p.abrirHist(h.B.key) });
    }

    // las tareas, las sesiones y las reuniones, y las notas sueltas, que en «Tu día» son tareas sin fecha
    for (const k of p.vivos()) {
      const nota = k.tipo === 'nota'; if (k._b || (k.tipo !== 'tarea' && k.tipo !== 'sesion' && !nota)) continue;
      const cs = p.clis(k).filter(p.cliOk); if (nota && (k.hecha || p.espCli(k.cliente))) continue;
      const ses = k.tipo === 'sesion', reu = ses && p.esReunion(k), dia = k.fecha || '', ult = dia ? p.ultDia(k) : '', hecha = !!k.hecha, tarde = !hecha && !!dia && ult < hoy, ya = hecha || (dia && ult < hoy);
      const t = nota ? p.tituloN(k.txt).t : String(k.txt || '').trim() || (reu ? 'Reunión' : ses ? 'Sesión' : 'Tarea'), h = /^\d{2}:\d{2}$/.test(k.hora || '') && dia >= hoy ? k.hora : '', en = dia && dia < hoy ? hoy : dia;   // la que empezó antes y sigue, hoy
      pon({ k: ses ? 'ses' : 'tar', u: 'tk:' + k.id, ico: hecha && !ses ? 'hecho' : reu ? 'reunion' : ses ? 'camara' : nota ? 'nota' : 'tarea', t, s: p.esPersonal(k) ? 'Personal' : cs.length ? nombres(cs) : 'Trabajo', m: hecha ? 'Hecha' : tarde ? hace(dias(ult)) : cuando(en, h), mc: tarde ? 'ter' : '', he: hecha && !ses,
        g: tarde ? 'Retrasadas' : ya ? (ses ? 'Pasadas' : 'Hechas') : dia ? 'Próximas' : 'Sin fecha', o: tarde ? num(ult) : ya ? 4 * GR - num(dia || X.localDay(k.hecha)) * 1e4 : dia ? GR + num(en) * 1e4 + (h ? +h.replace(':', '') : 2400) : 2 * GR - (Date.parse(k.creada) || 0) / 6e4,
        x: `${deDia(dia)} ${reu ? 'reunión' : ses ? 'sesión' : nota ? 'nota tarea' : 'tarea'}${tarde ? ' retrasada' : ''}`, r: !ses && !nota && !hecha && puedo() ? 'Marcar hecha' : '', id: k.id, ab: () => p.abrirCard(k.id, { tablero: !p.st.on }) });
    }

    // las facturas: lo que te deben, lo que aún no está emitido y lo cobrado, lo último primero
    if (C && !(C.mal && C.mal())) for (const r of C.vivos()) {
      if (!p.cliOk(r.cliente)) continue; const e = C.estado(r, hoy), tarde = e.k === 'retrasada', debe = tarde || e.k === 'pendiente', cob = e.k === 'cobrada', el = x => (x === hoy ? 'hoy' : `el ${corto(x)}`);
      const imp = +r.importe > 0 ? String(C.impTxt(r)).replace(/^\d{4}(?!\d)/, t => t[0] + '.' + t.slice(1)) : '', va = cob ? `cobrada ${el(r.cobrada)}` : tarde ? `venció ${el(r.vence)}` : debe ? (r.vence ? `vence ${el(r.vence)}` : 'pendiente') : 'sin emitir';
      pon({ k: 'fac', u: 'fac:' + r.id, ico: 'euro', t: r.factura ? 'Factura ' + r.factura : 'Factura de ' + C.nombreFrase(r), s: nombre(r.cliente), m: imp ? `${imp}, ${va}` : May(va), mc: tarde ? 'red' : '', g: debe ? 'Te deben' : cob ? 'Cobradas' : 'Sin emitir',
        o: cob ? 4 * GR - num(r.cobrada) : debe ? (tarde ? 0 : GR) + num(r.vence || '9999-12-31') : 2 * GR + num(r.vence || r.emitida || '9999-12-31'), x: `cobro ${C.nombre(r)} ${r.importe || ''}`, r: debe && puedo() ? 'Marcar cobrada' : '', id: r.id, ab: () => abreCobros(r.cliente) });
    }

    // las campañas: cada entregable, en el grupo de la suya; la que aún no tiene ninguno sale ella
    if (KC && KC.listo()) KC.vivas().filter(c => p.cliOk(c.cliente)).forEach((c, i) => {
      const g = c.nombre || 'Campaña', quien = nombre(c.cliente), ab = () => { E().cerrar(); p.verCamp(c.id); }, base = { k: 'cam', ico: 'campana', ab, g, gk: c.id }, o = i * 1e12;
      if (!(c.entregables || []).length) pon({ ...base, u: 'cam:' + c.id, t: g, s: `${quien} · Campaña`, sg: quien, m: '', o, x: '' });
      for (const y of c.entregables || []) {
        const f = KC.fecha(c, y), ya = y.estado === 'hecho' || y.estado === 'aprobado', tarde = !ya && y.estado !== 'aprobar' && !!f && f < hoy, como = y.estado === 'aprobar' ? 'Espera al cliente' : y.estado === 'no' ? 'Pide cambios' : '';
        pon({ ...base, u: `ent:${c.id}|${y.id}`, t: y.nombre || 'Entregable', s: `${quien} · ${g}`, sg: como ? `${quien} · ${como}` : quien, m: ya ? (y.estado === 'hecho' ? 'Hecho' : 'Aprobado') : tarde ? hace(dias(f)) : cuando(f), mc: tarde ? 'ter' : '', o: o + (ya ? 5e11 : 0) + (f ? num(f) : 99999999) * 1e3, x: `campaña ${como} ${deDia(f)}` });
      }
    });
    return a.sort((x, y) => x.o - y.o);
  }
  // lo que pide un cliente de una publicación, con sus palabras si las hay; vacío, no pide nada
  function motivo(x) {
    const w = M.web || {}, q = w.motivo && x.clientes.map(c => w.motivo(c, x.s.id)).filter(Boolean).sort((a, b) => (a.hora < b.hora ? 1 : -1))[0];
    return q && q.motivo ? `Pide cambios: «${q.motivo.replace(/\s+/g, ' ')}»` : 'Pide cambios';
  }

  // ---------- lo que se hace desde aquí ----------
  // [clave, dibujo, nombre, lo que abre, cuándo se puede]. Lo de Finanzas, solo si ella ha dicho que sabe (D-912); crear, si esta ventana no solo mira
  const puedo = () => !I().mira && P().puede(), sabe = c => !!(I().finanzas && I().finanzas.sabe && I().finanzas.sabe(c)), crea = k => () => E().mas.crear(k);
  // en el inicio, sin nada abierto y ya dibujado: recién abierta la Mesa, aún se está leyendo
  function enInicio(f, n = 0) { const p = P(); if (!n) { E().cerrar(); if (!p.alInicio()) return; } if (p.D && p.st.on) f(); else if (n < 150 && p.st.on) setTimeout(enInicio, 40, f, n + 1); }
  const ventana = (k, o) => () => enInicio(() => E().venAbrir(k, o));
  const HACER = [
    ['tarea', 'tarea', 'Nueva tarea', crea('tarea'), puedo], ['sesion', 'camara', 'Nueva sesión', crea('sesion'), puedo], ['reunion', 'reunion', 'Nueva reunión', crea('reunion'), puedo],
    ['cobro', 'euro', 'Nuevo cobro', crea('cobro'), () => puedo() && sabe('nuevo')], ['semana', 'fecha', 'Tu semana', () => enInicio(() => P().verTareas('semana'))], ['prog', 'foto', 'Falta programar', ventana('prog')],
    ['esp', 'reloj', 'Esperando al cliente', ventana('esp')], ['cob', 'euro', 'Por cobrar', () => I().finanzas.ir('ingresos'), () => sabe('ingresos')], ['retr', 'tarea', 'Tareas retrasadas', ventana('retr', { todas: true })]
  ];
  const hacer = () => HACER.filter(h => !h[4] || h[4]()).map(([k, ico, t, ab, no]) => ({ k: 'hac', u: 'hac:' + k, ico, t, s: '', m: '', z: llano(t), ab, crea: !!no && k !== 'cob' }));
  const filaCrea = q => (puedo() ? { k: 'cre', u: 'cre', ico: 'mas', t: `Crear la tarea «${q}»`, s: '', m: '', crea: true, ab: () => crearTarea(q) } : null);
  function abreCliente(id) { const p = P(); if (p.espDe(id)) { E().cerrar(); return p.abrirEsp(id); } return p.abrirCliente(id); }
  function abreCobros(id) { const p = P(); if (p.espDe(id)) { E().cerrar(); return p.abrirEsp(id, { cobros: true }); } return I().cob.dlgCliente(id, 'cobros'); }
  // «Crear la tarea «…»»: va al campo de «Tu día», con lo escrito puesto, y sigue como si se pulsara Intro en él: crea, o pregunta de quién es. Si allí ya
  // había algo a medio escribir no se pisa: la pregunta sale debajo del campo y lo suyo se queda
  function crearTarea(txt) {
    if (!E().mas.crear('tarea')) return; const p = P(); let n = 0;
    (function va() {
      const c = p.campoN(false); if (!c || D.activeElement !== c) { if (n++ < 120 && p.st.on) setTimeout(va, 40); return; }
      if (!c.value.trim()) { c.value = txt; c.dispatchEvent(new Event('input', { bubbles: true })); p.crearDesdeCampo(undefined, false); return; }
      const hace = async q => { const r = await M.personal.crearTarea({ txt, fecha: E().baseDia(), ...q }); if (r) E().creada(r); return r; }, f = p.deFiltro();   // ni el día ni de quién era la otra: lo que mira «Tu día»
      if (f != null) hace(f === p.PERS ? { personal: true } : { clientes: f }); else M.personal.pregunta.abrir({ ancla: () => p.cajaN(false), foco: () => p.campoN(false), alElegir: hace });
    })();
  }

  // ---------- lo último que abriste ----------
  // Solo desde aquí, solo en este navegador y solo claves («tk:…»): lo borrado, o lo que ya no se lee, no sale
  const LS = 'mesa-buscador';
  const ultimas = () => { try { const l = JSON.parse(P().lsGet(LS) || '[]'); return Array.isArray(l) ? l.filter(u => typeof u === 'string').slice(0, 6) : []; } catch (e) { return []; } };

  // ---------- la lectura ----------
  // L = { D, R, d, filas, por (clave → fila), todo: si es de todos los meses }. En la página, la suya; en un tablero, al momento lo que haya, con el mes
  // abierto en su sitio, y en cuanto se leen los demás se completa
  let L = null, lee = 0, fallo = false;
  function calcula(Dt, todo) {
    const p = P(), R = p.calcular(Dt), d = M.portada.deLectura(R), filas = filasDe(R, x => M.portada._r.pide(d, x));
    L = { D: Dt, R, d, filas, por: new Map(filas.map(f => [f.u, f])), todo };
  }
  function alMomento() {
    const p = P(), X = I(), S = X.S, D0 = p.D; if (p.st.on && D0) return calcula(D0, true);
    const l = D0 ? D0.boards.filter(b => !S || b.key !== S.key) : []; calcula({ CL: X.CL.slice(), boards: S ? [...l, S] : l }, false);
  }
  // entera, de lo guardado. Si mientras tanto se cierra o empieza otra, la que llega tarde no cuenta
  async function leer() {
    const n = ++lee, p = P(), KC = I().camp; let Dt;
    try { [Dt] = await Promise.all([p.leer(), KC && !KC.listo() ? KC.leer().catch(() => {}) : null, I().cob.leer().catch(() => {})]); } catch (e) { if (n === lee && B) { fallo = true; repinta(); } return; }
    if (n !== lee || !B) return; fallo = false; calcula(Dt, true); repinta();
    Promise.all(Dt.CL.map(c => p.kitColor(c.id, Dt))).then(() => { if (n === lee && B) avatares(); });   // el color de los que tienen diseños
  }
  let tLee = 0; const cambia = () => { if (!B || !B.ab) return; clearTimeout(tLee); tLee = setTimeout(leer, 120); };   // algo ha cambiado, aquí o en otra ventana: lo de otra lo reparte solo el núcleo (D-551), y piezasPintar lo dice

  // ---------- sin texto ----------
  function vacio() {
    const p = P(), { R, d, por } = L, c = M.portada._r, de = u => por.get(u), hoy = R.hoy, ya = new Set(), usa = l => l.filter(f => f && !ya.has(f.u) && ya.add(f.u));
    const pas = usa(d.items.filter(x => x.tipo === 'post' && x.cat === 'pasado').map(x => de('pub:' + x.s.id))), deu = usa(d.items.filter(x => x.tipo === 'cobro' && x.cat === 'pasado').map(x => de('fac:' + x.r.id))), pid = usa(c.piden(d).map(x => de('pub:' + x.s.id))), re = c.retrasadas(d);
    const mas = (k, uno, unas, q) => n => ({ k: 'hac', u: 'mas:' + k + uno, ico: k === 'fac' ? 'euro' : 'foto', t: n === 1 ? uno : unas(n), s: '', m: '', tipo: k, q });
    const at = [...tres(pas, mas('pub', '1 publicación más se ha pasado', n => `${n} publicaciones más se han pasado`)), ...tres(deu, mas('fac', '1 factura más, retrasada', n => `${n} facturas más, retrasadas`)), ...tres(pid, mas('pub', '1 publicación más con cambios', n => `${n} publicaciones más con cambios`, 'pide cambios'))];
    if (re.length) { const n = Math.max(...re.map(x => p.difD(x.ult, hoy))); at.push({ k: 'hac', u: 'hac:retr', ico: 'tarea', t: re.length === 1 ? '1 tarea retrasada' : re.length + ' tareas retrasadas', s: '', m: re.length === 1 ? (n === 1 ? 'De ayer' : `hace ${n} días`) : `La más antigua, ${n === 1 ? 'de ayer' : `hace ${n} días`}`, mc: 'ter', ab: ventana('retr', { todas: true }) }); }
    const min = Math.floor(I().ahora() / 6e4) * 6e4, si = usa(d.items.filter(x => x.dia === hoy && x.hora && x.ts >= min && !x.hecha && x.cat !== 'pasado' && (x.tipo === 'post' || x.tipo === 'tarea' || x.tipo === 'sesion')).sort((a, b) => a.ts - b.ts).slice(0, 3).map(x => de(x.tipo === 'post' ? 'pub:' + x.s.id : 'tk:' + x.k.id)));
    return [{ n: 'Pide tu atención', l: at }, { n: 'Lo siguiente', l: si }, { n: 'Lo último que abriste', l: usa(ultimas().map(de)).slice(0, 3) }, { n: 'Crear', l: hacer().filter(h => /^hac:(tarea|sesion|reunion)$/.test(h.u)) }].map(g => ({ k: 'vac', hay: 0, ...g }));
  }

  // ---------- la ventana ----------
  // B = { el, ab, q, tp, i (la fila marcada), G (los grupos), F (sus filas, seguidas), n (cuántas están pintadas), foco (a dónde vuelve), en (cuándo se abrió), xy }
  let B = null;
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, LUPA = svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'), INTRO = svg('<polyline points="9 10 4 15 9 20"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/>');   // Lucide search, corner-down-left
  const q$ = s => B.el.querySelector(s), campo = () => q$('.bu-q'), lista = () => q$('.bu-l'), TANDA = 60, SALE = 120;
  const esc = t => P().esc(t);
  function dibujo(y) {
    const p = P(); if (y.k === 'cli') return `<span class="bu-i" data-cli="${esc(y.cli)}">${p.avatar(y.cli)}</span>`;
    if (y.foto === undefined) return `<span class="bu-i">${p.ICO[y.ico]}</span>`;
    const f = y.foto && M.files[y.foto]; return `<span class="bu-i"><span class="bu-fo"${y.foto && !(f && f.thumbUrl) ? ` data-f="${esc(y.foto)}"` : ''}>${f && f.thumbUrl ? `<img src="${f.thumbUrl}" alt="">` : p.ICO[y.ico]}</span></span>`;
  }
  const filaHTML = (y, i) => `<div class="bu-f${y.he ? ' he' : ''}" role="option" id="bu-f${i}" aria-selected="false" data-bu="abrir" data-n="${i}">${dibujo(y)}<span class="bu-x${y.t.length < 25 ? ' bu-cto' : ''}"><b>${esc(y.t)}</b>${y.s ? `<small>${esc(B.tp === 'cam' && y.sg !== undefined ? y.sg : y.s)}</small>` : ''}</span>`
    + `${y.r ? `<button type="button" tabindex="-1" class="bu-r" data-bu="marcar">${P().ICO.hecho}${y.r}</button>` : ''}${y.m ? `<span class="bu-m ${y.mc || ''}">${esc(y.m)}</span>` : ''}<span class="bu-in">${INTRO}</span></div>`;
  const gruHTML = (g, j) => `<div class="bu-g${g.n ? '' : ' sola'}" role="group"${g.n ? ` aria-label="${esc(g.n)}"` : ''} data-g="${j}">${g.n ? `<p class="bu-gt"><span>${esc(g.n)}</span>${B.tp === 'todo' && g.hay > TOPE && g.k !== 'hac' ? `<button type="button" data-bu="tipo" data-t="${g.k}">Ver ${g.k === 'cli' ? 'los' : 'las'} ${g.hay}</button>` : ''}</p>` : ''}</div>`;
  // Pinta hasta la fila `n`: con un tipo elegido puede haber miles, y solo se ven unas pocas. Las demás, al bajar
  function pintaHasta(n) {
    const l = lista(); n = Math.min(n, B.F.length); if (n <= B.n) return; const de = B.n; let i = 0;
    B.G.forEach((g, j) => { const a = Math.max(i, B.n), z = Math.min(i + g.l.length, n); if (a < z) { let c = l.querySelector(`[data-g="${j}"]`); if (!c) { l.insertAdjacentHTML('beforeend', gruHTML(g, j)); c = l.lastElementChild; } c.insertAdjacentHTML('beforeend', g.l.slice(a - i, z - i).map((y, m) => filaHTML(y, a + m)).join('')); } i += g.l.length; });
    B.n = n; fotos(B.F.slice(de, n));
  }
  // las fotos que aún no están: cada una entra en su sitio, sin rehacer la lista
  function fotos(l) {
    const ids = l.map(y => y.foto).filter(f => f && !(M.files[f] && M.files[f].thumbUrl)); if (!ids.length) return; const el = B.el;
    I().loadThumbs(ids).catch(() => {}).then(() => { if (!B || B.el !== el) return; for (const s of el.querySelectorAll('.bu-fo[data-f]')) { const f = M.files[s.dataset.f]; if (f && f.thumbUrl) { s.innerHTML = `<img src="${f.thumbUrl}" alt="">`; s.removeAttribute('data-f'); } } });
  }
  function avatares() { for (const s of B.el.querySelectorAll('.bu-i[data-cli]')) { const h = P().avatar(s.dataset.cli); if (s.innerHTML !== h) s.innerHTML = h; } }
  const tiposHTML = () => TIPOS.map(([k, t]) => `<button type="button" class="bu-b" data-bu="tipo" data-t="${k}" aria-pressed="${B.tp === k}">${t}</button>`).join('');
  const tecla = (t, l, c) => `<span${c ? ` class="${c}"` : ''}>${t}${l.map(k => `<kbd>${k}</kbd>`).join('')}</span>`;
  const pieHTML = y => tecla('Cerrar', ['Esc']) + tecla('Cambiar de tipo', ['←', '→'], 'bu-pt') + '<i></i>' + (y && y.r ? tecla(y.r, ['⌥', '↵']) : '') + (y ? tecla(y.crea ? 'Crear' : 'Abrir', ['↵']) : '');
  // La lista entera, con otra búsqueda, otro tipo u otra lectura. `queda`: la misma búsqueda, así que la fila marcada y el sitio se quedan donde estaban
  function repinta(queda = true) {
    if (!B || !L) return; const l = lista(), u = queda && B.tocada && B.F[B.i] ? B.F[B.i].u : null, top = queda ? l.scrollTop : 0, n = queda ? B.n : 0, i0 = queda ? B.i : 0;
    B.G = grupos(L.filas, { q: B.q, tp: B.tp, vacio, hacer: hacer(), crea: filaCrea }); B.F = B.G.flatMap(g => g.l); B.n = 0;
    const q = B.q.trim(), nada = !B.F.length || B.F[0].k === 'cre', j = u ? B.F.findIndex(y => y.u === u) : -1;
    const C = I().cob, no = `${q ? `Nada con «${q}»` : 'Nada'}${B.tp === 'todo' ? '' : ' en ' + nomTipo(B.tp).toLowerCase()}`, di = !nada || (!q && B.tp === 'todo') ? '' : B.tp === 'fac' && C.mal && C.mal() ? 'No se pudieron leer los cobros. Recarga la Mesa.' : L.todo ? no + '.' : fallo ? no + '. Los demás meses no se pudieron leer: recarga la Mesa.' : no + ' todavía. Leyendo los demás meses…';
    l.innerHTML = di ? `<p class="bu-no">${esc(di)}</p>` : ''; if (q$('.bu-vo').textContent !== di) q$('.bu-vo').textContent = di;
    B.i = Math.max(0, Math.min(j >= 0 ? j : i0, B.F.length - 1)); pintaHasta(Math.max(TANDA, n, B.i + 1)); l.scrollTop = top; marca(false); if (D.activeElement === D.body) campo().focus({ preventScroll: true });
  }
  // la fila marcada y, abajo, lo que se le puede hacer. `ver`: que quede a la vista, con su título
  function marca(ver) {
    const l = lista(); pintaHasta(B.i + 12); for (const f of l.querySelectorAll('.bu-f.on')) { f.classList.remove('on'); f.setAttribute('aria-selected', 'false'); }
    const f = l.querySelector('#bu-f' + B.i), y = B.F[B.i], pie = pieHTML(y); if (f) { f.classList.add('on'); f.setAttribute('aria-selected', 'true'); campo().setAttribute('aria-activedescendant', f.id); } else campo().removeAttribute('aria-activedescendant');
    if (B.pie !== pie) q$('.bu-p').innerHTML = B.pie = pie;
    if (!ver || !f) return; const a = f.offsetTop, z = a + f.offsetHeight; if (!B.i) l.scrollTop = 0; else if (a < l.scrollTop + 34) l.scrollTop = a - 34; else if (z > l.scrollTop + l.clientHeight - 8) l.scrollTop = z - l.clientHeight + 8;
  }
  function mueve(n) { if (!B.F.length) return; B.tocada = true; tHaz = -1e9; B.i = (B.i + n + B.F.length) % B.F.length; marca(true); }
  function tipo(k) { B.tp = k; B.tocada = false; q$('.bu-t').innerHTML = tiposHTML(); repinta(false); const b = q$('.bu-b[aria-pressed="true"]'); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); campo().focus({ preventScroll: true }); }

  // ---------- abrirlo ----------
  // Si no se puede y se sabe por qué, se dice. En «Vista cliente», en la entrada, en pausa o con Finanzas delante no pasa nada: no es su sitio
  const NO = 'Cierra antes lo que tienes abierto.';
  function donde(foco) {
    const X = I(), p = P(), root = X.root && X.root(), s = p.st; if (!root || !root.isConnected || !X.shellReady() || !E()) return 'no';
    if (root.classList.contains('client') || (s.on && ((s.camp && s.campVc === s.camp) || (s.esp && s.espVc === s.esp))) || D.querySelector('#mesa-entrada') || root.querySelector('.lock') || (X.finanzas && X.finanzas.estado && X.finanzas.estado().delante === 'finanzas')) return 'no';
    const a = foco || D.activeElement, dv = root.querySelector('.dv:not([hidden])'), dq = root.querySelector('.pp-dq');
    if (p.CARD || root.querySelector('.detail:not([hidden])') || (M.libre && M.libre.abierto && M.libre.abierto()) || (M.diseno && M.diseno.abierto && M.diseno.abierto()) || (dq && dq.querySelector('[data-dq="personal"]'))) return 'algo';
    if (dv && [...dv.querySelectorAll('input[type="text"], textarea')].some(c => c.value.trim())) return 'algo';
    return a && a.matches && a.matches('textarea, [contenteditable]:not([contenteditable="false"])') && !a.matches('[data-pp="nueva"]') ? 'algo' : '';   // se está escribiendo un texto largo en su sitio: no se le quita
  }
  // o: { foco: a dónde vuelve al cerrarlo }. Da si se ha abierto
  function abrir(o = {}) {
    if (B && B.ab) return true; const p = P(), X = I(), no = donde(o.foco); if (no) { if (no === 'algo') X.toast(NO, { key: 'bu-no' }); return false; }
    E().mas.cerrar(true); if (M.diaVentana) M.diaVentana.cerrar(); if (M.avisosUI) M.avisosUI.cerrar(); if (M.controles && M.controles.cerrar) M.controles.cerrar(); p.salirDQ(); p.cerrarMenu(); if (X.menuCerrar) X.menuCerrar(true); E().globo.cerrar();   // lo que flota, como al pulsar fuera
    if (B) quita(); const a = D.activeElement, foco = o.foco || (a && a !== D.body ? a : null);   // detrás: lo que flotaba ya ha devuelto el suyo
    const el = D.createElement('div'); el.className = 'bu'; el.innerHTML = `<div class="bu-ve" data-bu="cerrar"></div><div class="bu-c" role="dialog" aria-modal="true" aria-label="Buscar en la Mesa"><div class="bu-h">${LUPA}<input type="text" class="bu-q" data-bu="campo" role="combobox" aria-expanded="true" aria-controls="bu-l" aria-autocomplete="list" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="200" placeholder="Buscar en la Mesa" aria-label="Buscar en la Mesa"><button type="button" class="bu-ce" data-bu="cerrar" aria-label="Cerrar">${p.ICO.x}</button></div><div class="bu-t" role="group" aria-label="Qué se busca"></div><div class="bu-l" id="bu-l" role="listbox" aria-label="Resultados"></div><div class="bu-p" aria-hidden="true"></div><p class="bu-vo" role="status"></p></div>`;
    B = { el, ab: true, q: '', tp: 'todo', i: 0, G: [], F: [], n: 0, foco, en: Date.now(), xy: '', pie: null, tocada: false, mo: null }; q$('.bu-t').innerHTML = tiposHTML();
    el.addEventListener('click', clic); el.addEventListener('input', () => { B.q = campo().value; B.tocada = false; repinta(false); }); el.addEventListener('mousemove', raton);
    el.addEventListener('mousedown', e => { if (!e.target.closest('.bu-q')) e.preventDefault(); });   // apretar en una fila no le quita el cursor al campo
    lista().addEventListener('scroll', () => { const l = lista(); if (l && B.n < B.F.length && l.scrollTop + l.clientHeight > l.scrollHeight - 400) pintaHasta(B.n + TANDA); }, { passive: true });
    X.root().append(el); X.root().classList.add('bu-on'); B.mo = new MutationObserver(() => { const r = I().root(); if (r.querySelector('.lock, .detail:not([hidden])') || r.classList.contains('client')) cerrar({ ya: true }); }); B.mo.observe(X.root(), { childList: true, attributes: true, attributeFilter: ['class'] }); for (const d of X.root().querySelectorAll('.detail')) B.mo.observe(d, { attributes: true, attributeFilter: ['hidden'] });   // en pausa, en «Vista cliente» o si la Mesa abre sola una ventana: ya no es su sitio
    campo().focus({ preventScroll: true }); alMomento(); repinta(false); if (!p.st.on || !p.D) leer();
    if (!p.pocoMov()) { q$('.bu-c').animate([{ opacity: 0, transform: 'scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: SALE, easing: 'cubic-bezier(.2,.8,.2,1)' }); q$('.bu-ve').animate([{ opacity: 0 }, { opacity: 1 }], { duration: SALE, easing: 'linear' }); }
    return true;
  }
  function quita() { if (!B) return; B.mo.disconnect(); B.el.remove(); I().root().classList.remove('bu-on'); B = null; L = null; lee++; clearTimeout(tLee); }
  // o.ya: sin devolver el foco (se abre otra cosa, o Finanzas pasa delante)
  function cerrar(o = {}) {
    if (!B || !B.ab) return; const f = B.foco; B.ab = false; quita();
    if (!o.ya && f && f.isConnected && f.getClientRects().length) f.focus({ preventScroll: true });
  }

  // ---------- usarlo ----------
  function abre(y) {
    if (!y) return; if (y.tipo) { if (y.q) B.q = campo().value = y.q; return tipo(y.tipo); } const p = P();
    if (/^(pub|cli|tk|fac|ent|cam|hs):/.test(y.u)) p.lsSet(LS, JSON.stringify(reciente(ultimas(), y.u)));
    cerrar({ ya: true }); if (y.crea && !puedo()) return I().avisoTurno('Esta ventana solo mira: pulsa «Usar aquí» para crear algo.'); y.ab();
  }
  // Hecha o cobrada sin abrirla, con «Deshacer»; el buscador se queda donde estaba
  let haciendo = false, tHaz = -1e9;
  async function haz(y) {
    if (!y || !y.r || haciendo) return; const ya = performance.now() - tHaz < 450; tHaz = performance.now(); if (ya) return; const p = P(); haciendo = true;   // dos seguidos: la siguiente ya está en el sitio de la primera y se marcaría sola (D-911)
    try {
      if (y.k === 'fac') { if (!(await p.cobrar(y.id))) return; }
      else {
        const r = p.TK.get(y.id), antes = r && p.copia(r); if (!r || r.hecha) return;
        if (!(await p.marcar(y.id, true))) return I().toast('No se ha podido guardar. Vuelve a intentarlo.', { key: 'bu-ok' });
        const paso = p.H.u[p.H.u.length - 1], luego = p.copia(p.TK.get(y.id)); if (p.st.on) p.repasar();
        I().toast(`«${r.txt}», hecha.`, { action: 'Deshacer', ms: 6000, key: 'bu-ok:' + y.id, onAction: async () => { await E().volver(paso, [antes], [luego]); otra(); } });
      }
    } finally { haciendo = false; tHaz = performance.now(); if (B) B.tocada = false; otra(); }   // la hecha se va a su sitio: lo marcado se queda en este
  }
  const otra = () => { if (!B || !L) return; calcula(L.D, L.todo); repinta(); };
  function clic(e) {
    e.stopPropagation(); if (!B || !B.ab) return; const b = e.target.closest('[data-bu]'), k = b && b.dataset.bu; if (!k || k === 'campo') return;
    if (e.detail && Date.now() - B.en < P().DBL) return;   // el segundo clic de uno doble, en la lupa: cae en lo que acaba de salir debajo
    if (k === 'tipo') return tipo(b.dataset.t); if (e.detail > 1) return; const f = e.target.closest('.bu-f'), y = f && B.F[+f.dataset.n];
    if (k === 'marcar') { B.i = +f.dataset.n; B.tocada = true; marca(false); haz(y); return; }
    if (e.detail) E().tapa(); if (k === 'cerrar') cerrar(); else abre(y);
  }
  // el ratón marca la fila solo si se mueve él: al desplazar con las flechas, la que pasa por debajo no
  function raton(e) { const xy = e.clientX + '/' + e.clientY, f = e.target.closest('.bu-f'); if (xy === B.xy) return; const era = B.xy; B.xy = xy; if (!era) return; if (f && +f.dataset.n !== B.i) { B.i = +f.dataset.n; B.tocada = true; marca(false); } }
  // Las teclas, antes que nadie (MESA._in.teclaEncima). Con él abierto ninguna llega a lo de debajo; lo que hace el navegador en el campo, sí. Da si es suya
  const esK = e => e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && String(e.key).toLowerCase() === 'k';   // ⌘K, como en Finanzas: ⌃K, en un campo del Mac, borra hasta el final
  function teclas(e) {
    if (!B || !B.ab) { if (!esK(e) || e.isComposing) return false; if (e.repeat) return false; const x = donde(); if (x === 'no') return false; e.preventDefault(); e.stopImmediatePropagation(); abrir(); return true; }
    e.stopImmediatePropagation(); if (D.activeElement === D.body) campo().focus({ preventScroll: true });   // lo que tenía el cursor ya no está (un «Deshacer» pulsado)
    const k = e.key, t = D.activeElement, en = t === campo(), hago = () => e.preventDefault(); if (e.isComposing) return true;
    if (esK(e)) { hago(); if (!e.repeat) cerrar(); return true; }
    if (k === 'Escape') { hago(); cerrar(); return true; }
    if (k === 'Tab') { const l = [...B.el.querySelectorAll('input, button:not([tabindex="-1"])'), ...I().root().querySelectorAll('.toasts button')].filter(n => n.getClientRects().length), i = l.indexOf(t); hago(); l[i < 0 ? 0 : (i + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); return true; }   // no sale de aquí; el «Deshacer» de abajo, también
    if ((k === 'ArrowDown' || k === 'ArrowUp') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) { hago(); mueve(k === 'ArrowDown' ? 1 : -1); return true; }
    if (!en) { if (k === 'Enter' && !B.el.contains(t)) tHaz = performance.now(); return true; }   // «Deshacer» con el teclado: el cursor vuelve al campo, y un segundo Intro abriría la fila
    if (k === 'Enter') { hago(); if (e.repeat || e.metaKey || e.ctrlKey || e.shiftKey) return true; const y = B.F[B.i]; if (e.altKey) haz(y); else if (performance.now() - tHaz > 450) abre(y); return true; }
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || t.selectionStart !== t.selectionEnd) return true;
    if ((k === 'ArrowRight' && t.selectionEnd === t.value.length) || (k === 'ArrowLeft' && !t.selectionStart)) { hago(); const i = TIPOS.findIndex(x => x[0] === B.tp), n = TIPOS.length; tipo(TIPOS[(i + (k === 'ArrowRight' ? 1 : n - 1)) % n][0]); }
    return true;
  }

  const CSS = `
#mesa .bu{position:fixed;inset:0;z-index:105;color:var(--ink);font-size:14.5px;--mute:var(--mute-p);--acc-ink:var(--acc-ink-p)}#mesa.bu-on .toasts{z-index:106}
#mesa .bu-ve{position:absolute;inset:0;background:var(--scrim)}
#mesa .bu-c{position:absolute;left:0;right:0;top:clamp(16px,calc(50% - 266px),84px);box-sizing:border-box;width:min(860px,calc(100% - 32px));height:min(748px,max(calc(100% - 150px),min(calc(100% - 32px),550px)));display:flex;flex-direction:column;margin:0 auto;overflow:hidden;border-radius:24px;background:var(--panel-2);box-shadow:0 30px 90px rgba(0,0,0,.5),0 0 0 1px var(--line);transform-origin:50% 0;cursor:default;-webkit-user-select:none;user-select:none}
#mesa .bu svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#mesa .bu-h{flex:none;display:flex;align-items:center;gap:14px;padding:18px 18px 10px 26px}#mesa .bu-h>svg{flex:none;width:21px;height:21px;color:var(--mute)}
#mesa .bu-q{flex:1;min-width:0;height:36px;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;font:400 20px var(--font);color:var(--ink);-webkit-user-select:text;user-select:text}#mesa .bu-q::placeholder{color:var(--mute);opacity:1}#mesa .bu-q:focus,#mesa .bu-q:focus-visible{outline:none;box-shadow:none}
#mesa .bu-ce{flex:none;display:grid;place-items:center;width:34px;height:34px;margin:0;padding:0;border:0;border-radius:50%;background:var(--bg-2);color:var(--ink)}#mesa .bu-ce svg{width:15px;height:15px}#mesa .bu-ce:hover{background:var(--bg-3)}
#mesa .bu-t{flex:none;display:flex;gap:4px;padding:2px 18px 14px;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}#mesa .bu-t::-webkit-scrollbar{display:none}
#mesa .bu-b{flex:none;height:34px;margin:0;padding:0 13px;border:0;border-radius:11px;background:none;font-size:14.5px;white-space:nowrap;color:var(--ink-2)}#mesa .bu-b:hover{color:var(--ink)}#mesa .bu-b[aria-pressed="true"]{background:color-mix(in srgb,var(--dato) 21%,transparent);font-weight:600;color:var(--ink)}
#mesa .bu-l{position:relative;flex:1;min-height:0;overflow:hidden auto;overscroll-behavior:contain;padding:6px 12px 12px;scrollbar-width:thin;scrollbar-color:var(--line-strong) transparent}
#mesa .bu-gt{display:flex;justify-content:space-between;align-items:center;margin:0;padding:12px 14px 5px;font-size:13.5px;line-height:18px;color:var(--mute)}#mesa .bu-gt button{margin:0;padding:0;border:0;background:none;font-size:13px;font-weight:600;color:var(--acc-ink)}#mesa .bu-gt button:hover{color:var(--ink)}
#mesa .bu-g.sola:not(:first-child){margin-top:8px;padding-top:8px;border-top:1px solid var(--line)}#mesa .bu-no{margin:0;padding:22px 14px 10px;color:var(--mute)}
#mesa .bu-f{display:flex;align-items:center;gap:13px;height:47px;padding:0 9px 0 14px;border-radius:13px;font-size:15px;cursor:pointer}#mesa .bu-f.on{background:color-mix(in srgb,var(--dato) 15%,transparent)}
#mesa .bu-i{flex:none;display:grid;place-items:center;width:30px;color:var(--ink-2)}#mesa .bu-i>svg{width:20px;height:20px}#mesa .bu-i .pp-ava{width:30px;height:30px;font-size:11.5px}
#mesa .bu-fo{display:grid;place-items:center;width:30px;height:38px;overflow:hidden;border-radius:6px;background:var(--bg-3)}#mesa .bu-fo img{display:block;width:100%;height:100%;object-fit:cover}#mesa .bu-fo svg{width:16px;height:16px}
#mesa .bu-x{flex:1;min-width:0;display:flex;align-items:baseline;gap:9px;white-space:nowrap}#mesa .bu-x b{flex:0 4 auto;min-width:30%;font-weight:600;overflow:hidden;text-overflow:ellipsis}#mesa .bu-x small{flex:0 1 auto;min-width:0;font-size:14px;overflow:hidden;text-overflow:ellipsis;color:var(--ink-2)}
#mesa .bu-x.bu-cto b{flex:none;min-width:0}#mesa .bu-f.he .bu-x b{font-weight:400;text-decoration:line-through;color:var(--mute)}
#mesa .bu-m{flex:0 1 auto;max-width:60%;overflow:hidden;text-overflow:ellipsis;font-size:13.5px;white-space:nowrap;color:var(--ink-2)}#mesa .bu-m.red{color:var(--red)}#mesa .bu-m.ter{color:var(--acc-ink)}#mesa .bu-m.az{color:var(--bu-az)}
#mesa .bu{--bu-az:#38649A}:root[data-theme="dark"] #mesa .bu{--bu-az:#7FA6D6}
#mesa .bu-in{flex:none;visibility:hidden;display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:var(--ink);color:var(--bg)}#mesa .bu-in svg{width:16px;height:16px;stroke-width:2.2}#mesa .bu-f.on .bu-in{visibility:visible}
#mesa .bu-r{flex:none;display:none;align-items:center;gap:6px;height:30px;margin:0;padding:0 11px 0 9px;border:0;border-radius:15px;background:var(--panel-2);box-shadow:0 0 0 1px var(--line-strong);font-size:13px;font-weight:600;white-space:nowrap}#mesa .bu-f.on .bu-r{display:inline-flex}#mesa .bu-r svg{width:14px;height:14px;stroke-width:2.6;color:var(--ok)}#mesa .bu-r:hover{background:var(--bg-3)}
#mesa .bu-p{flex:none;display:flex;align-items:center;gap:22px;height:50px;padding:0 26px;border-top:1px solid var(--line);font-size:13px;color:var(--ink-2)}#mesa .bu-p i{flex:1}#mesa .bu-p span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
#mesa .bu-p kbd{box-sizing:border-box;display:grid;place-items:center;min-width:22px;height:22px;padding:0 5px;border:0;border-radius:7px;background:none;box-shadow:inset 0 0 0 1px var(--line-strong);font:400 12px var(--font);color:var(--ink)}#mesa .bu-p kbd:first-of-type{margin-left:4px}
@media (max-width:820px){#mesa .bu-b{padding:0 9px;font-size:14px}#mesa .bu-p{gap:14px;padding:0 18px}}
@media (max-width:640px){#mesa .bu-pt{display:none}#mesa .bu-r{font-size:0;gap:0;padding:0 8px}}
#mesa .bu-vo{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media print{#mesa .bu{display:none}}
`;

  // ---------- engancharse ----------
  function montar() {
    if (!D.getElementById('mesa-bu-css')) { const s = D.createElement('style'); s.id = 'mesa-bu-css'; s.textContent = CSS; D.head.append(s); if (I().anchura.hojas) I().anchura.hojas(); }
    const antes = I().teclaEncima; I().teclaEncima = e => { if (!teclas(e) && antes) antes(e); };   // el menú del + las tiene también (D-978)
    P().EXT.buscador = { alDia: cambia, abrir, cerrar: () => cerrar({ ya: true }), abierto: () => !!(B && B.ab) };
    for (const t of ['mesa-tareas', 'mesa-cobros', 'mesa-campanas', 'mesa-meses']) D.addEventListener(t, cambia);
    if (I().finanzas) I().finanzas.digo();   // la lupa de la barra ya es suya (D-982)
  }
  M.buscador = { version: VERSION, _r: { llano, busca, grupos, reciente, tres, TIPOS }, filas: () => (L ? L.filas : []) };
  (function esperar() { if (M.personal && M.personal._p && P().EXT.portada && M.portada && I() && I().cob && I().anchura) montar(); else setTimeout(esperar, 60); })();
  (window.MESA_CARGA = window.MESA_CARGA || {}).buscador = 'ok';   // D-115
})();
