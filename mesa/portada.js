// portada.js · 1.0 · las cuatro tarjetas de arriba del inicio: Hoy, Falta programar, Esperando al cliente y Por cobrar (encargo «Inicio de la
// Mesa», D-906 a D-912). Solo en el Mac (index.html). Se carga en async y se engancha a personal.js con EXT.portada: ella guarda su sitio
// desde el primer dibujo y aquí se pinta lo de dentro. Si no llega, el resto de la página sale igual (vigia.js, personal.js `cabeza`).
//
// Qué es un aviso, qué falta y de quién es algo lo dice personal.js (`cosas`, `estadoPub`, `ve`) y, los cobros, el núcleo: aquí se agrupa y
// se cuenta, una sola vez para todos. Esas cuentas reciben datos y devuelven el resultado, sin `document` ni guardar nada: MESA.portada._r
(function () {
  'use strict';
  const VERSION = '1.0', M = window.MESA, D = document;
  if (!M || D.documentElement.hasAttribute('data-movil')) return;
  const I = () => M._in, P = () => M.personal._p;

  // ---------- las cuentas ----------
  // `d`: { hoy, man, items, hs, hechas, mas(día, n), ve(ids), contestado(x), espera(x) }. `items`, todo lo de `cosas`, sin periodo; lo que es
  // una cosa (una tarea, una sesión, una reunión o un entregable de campaña; nunca una publicación) lleva además `pers`, `ult` y `txt`
  const COSA = { tarea: 1, sesion: 1, centrega: 1 };
  const enDias = (dia, d, dias) => dia >= d.hoy && dia <= d.mas(d.hoy, dias - 1);
  const cuentas = {
    // lo que sale de hoy a `dias` - 1 días más y aún no está programado. Una «En revisión» no: espera al cliente. Un día de historias de un
    // cliente es una sola cosa, si le falta alguna
    faltan: (d, dias = 7) => d.items.filter(x => (x.tipo === 'historias' || (x.tipo === 'post' && x.e !== 'programado' && x.e !== 'aprobar')) && x.cat !== 'pasado' && enDias(x.dia, d, dias)),
    // lo mismo, y delante lo que se pasó sin publicar
    porHacer: (d, dias = 7) => [...d.items.filter(x => x.tipo === 'post' && x.cat === 'pasado'), ...cuentas.faltan(d, dias)],
    // todo lo que sale esos días: {dia, k, x}; k: 'no' (sin programar), 'es' (espera al cliente) o 'ok' (programado)
    salen(d, dias = 7) {
      const l = d.items.filter(x => (x.tipo === 'post' || x.tipo === 'historias') && x.cat !== 'pasado' && enDias(x.dia, d, dias))
        .map(x => ({ dia: x.dia, k: x.tipo === 'historias' ? 'no' : x.e === 'programado' ? 'ok' : x.e === 'aprobar' ? 'es' : 'no', x }));
      const h = new Map();   // las historias de un cliente y un día, todas programadas: `cosas` solo da los días en que falta alguna
      for (const s of d.hs) if (enDias(s.dia, d, dias) && d.ve([s.client])) { const k = s.client + '|' + s.dia, g = h.get(k) || { tipo: 'historias', clientes: [s.client], dia: s.dia, n: 0, sin: 0 }; g.n++; if (!s.prog) g.sin++; h.set(k, g); }
      for (const g of h.values()) if (!g.sin) l.push({ dia: g.dia, k: 'ok', x: g });
      return l;
    },
    // todo lo «En revisión» que no ha pasado, menos lo que el cliente ya contestó en su web; y los entregables de campaña por aprobar
    esperan: d => d.items.filter(x => (x.tipo === 'post' && x.e === 'aprobar' && x.cat !== 'pasado' && !d.contestado(x)) || (x.tipo === 'centrega' && x.cat === 'espera')),
    // cada cliente una vez, con los días de lo que más lleva esperando (null, no se sabe): el que más, primero
    porCliente(d, l) {
      const m = new Map();
      for (const x of l) { const n = d.espera(x); for (const c of x.clientes) { const y = m.get(c); if (y === undefined || (n != null && (y == null || n > y))) m.set(c, n); } }
      return [...m].map(([id, dias]) => ({ id, dias })).sort((a, b) => (b.dias == null ? -1 : b.dias) - (a.dias == null ? -1 : a.dias));
    },
    // las cosas de antes de hoy sin hacer; lo de varios días, desde el último
    retrasadas: d => d.items.filter(x => COSA[x.tipo] && x.cat === 'pasado' && !x.hecha),
    deHoy: d => d.items.filter(x => COSA[x.tipo] && x.cat === 'hoy' && !x.hecha),
    deManana: d => d.items.filter(x => COSA[x.tipo] && !x.hecha && x.cat !== 'pasado' && x.cat !== 'espera' && x.dia <= d.man && x.ult >= d.man),
    de: q => x => q === 'todo' || (q === 'pers') === !!x.pers,
    // lo que se debe, la más urgente primero: las retrasadas y luego las que vencen antes; `l`: [{r, e}], de C.vivos y C.estado
    cobros(l, hoy) {
      const v = x => x.r.vence || '9999', n = x => +x.r.importe || 0, suma = a => Math.round(a.reduce((t, x) => t + n(x), 0) * 100) / 100;
      const debe = l.filter(x => x.e.k === 'retrasada' || x.e.k === 'pendiente').sort((a, b) => (a.e.k === 'pendiente') - (b.e.k === 'pendiente') || v(a).localeCompare(v(b)) || String(a.r.id).localeCompare(String(b.r.id)));
      return { debe, tarde: suma(debe.filter(x => x.e.k === 'retrasada')), nTarde: debe.filter(x => x.e.k === 'retrasada').length, mes: l.filter(x => x.e.k === 'cobrada' && String(x.r.cobrada).slice(0, 7) === hoy.slice(0, 7)) };
    }
  };

  // Lo de una lectura (R, de `calcular`), una vez. Solo lo pide la página del Mac
  const hecho = new WeakMap();
  function datos(R) {
    let d = hecho.get(R); if (d) return d;
    const p = P(), X = I(), KC = X.camp, hoy = R.hoy;
    const cosa = x => (COSA[x.tipo] ? { ...x, pers: !!x.k && p.esPersonal(x.k), ult: x.k ? p.ultDia(x.k) : x.dia, txt: x.k ? x.k.txt : x.e.nombre || 'Entregable' } : x);
    // lo de hoy ya hecho. Lo de varios días, solo si se ha hecho hoy
    const hechas = p.vivos().filter(k => (k.tipo === 'tarea' || k.tipo === 'sesion') && k.hecha && k.fecha && k.fecha <= hoy && p.ultDia(k) >= hoy && (k.fecha === hoy || X.localDay(k.hecha) === hoy) && p.ve(p.clis(k), 'tarea')).map(k => ({ tipo: k.tipo, k, dia: k.fecha, hora: k.hora || '', hecha: true, pers: p.esPersonal(k), txt: k.txt }));
    if (KC && KC.listo()) for (const c of KC.vivas()) if (p.cliOk(c.cliente) && p.ve([c.cliente], 'campana')) for (const e of c.entregables || []) if ((e.estado === 'hecho' || e.estado === 'aprobado') && KC.fecha(c, e) === hoy) hechas.push({ tipo: 'centrega', c, e, dia: hoy, hora: '', hecha: true, pers: false, txt: e.nombre || 'Entregable' });
    d = {
      hoy, man: R.man, items: R.entero().map(cosa).sort((a, b) => a.ts - b.ts), hs: R.hs, hechas, mas: p.addD, ve: ids => p.ve(ids, 'pub'),
      contestado: x => !!(M.web && M.web.contestado && x.clientes.some(c => M.web.contestado(c, x.s.id))),
      espera: x => { const t = x.tipo === 'post' ? p.desde(x, 'aprobar') : null; return t ? Math.max(0, p.difD(X.localDay(t), hoy)) : null; }
    };
    hecho.set(R, d); return d;
  }

  // ---------- las tarjetas ----------
  const esc = s => P().esc(s), eur = n => String(I().cob.eur(n)).replace(/^\d{4}(?!\d)/, t => t[0] + '.' + t.slice(1)),   // «2.250 €», como lo aprobado (el núcleo deja «2250 €»)
    pl = (n, uno, dos) => `${n} ${n === 1 ? uno : dos}`, nombre = id => (P().cliDe(id) || { name: '' }).name || '';
  const DE = [['todo', 'Todo'], ['trab', 'Trabajo'], ['pers', 'Personal']], INI = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  // `abre`: qué hace al pulsarla, en cualquier sitio de la tarjeta; su título es el botón de verdad (el teclado y VoiceOver)
  const tarjeta = (k, t, der, cuerpo, { abre = '', on = null, ayuda = '' } = {}) => `<section class="pt-t${abre ? ' abre' : ''}${on ? ' on' : ''}" data-t="${k}"${abre ? ` data-pp="${abre}"` : ''}><div class="pt-h"><h2${abre ? '' : ' tabindex="-1"'}>${abre ? `<button type="button" class="pt-abre" data-pp="${abre}" data-k="b"${on == null ? '' : ` aria-pressed="${on}"`} title="${ayuda}">${t}</button>` : t}</h2>${der || ''}</div>${cuerpo}</section>`;
  const cifra = (n, t, z) => `<p class="pt-c"><b class="pt-n">${n}</b><span>${t}</span>${z ? `<span class="pt-z">${z}</span>` : ''}</p>`;

  function hoyHTML(R) {
    const p = P(), d = datos(R), de = cuentas.de(p.st.hq), no = cuentas.deHoy(d).filter(de), ok = d.hechas.filter(de), t = no.length + ok.length;
    const man = cuentas.deManana(d).filter(de).length, tarde = cuentas.retrasadas(d).filter(de).length, ahora = I().localTime(new Date(I().ahora()).toISOString());
    const sig = no.filter(x => x.hora && x.hora >= ahora).sort((a, b) => a.hora.localeCompare(b.hora))[0];
    const der = `<span class="pt-r">${tarde ? `<button type="button" class="pt-pil" data-pp="pt-retr" title="Ver lo que se ha pasado">${pl(tarde, 'retrasada', 'retrasadas')}</button>` : ''}<button type="button" class="pt-sel" data-pp="pt-hoy" aria-haspopup="dialog" aria-expanded="${!!(G && G.de === 'hoy')}" title="Todo, trabajo o personal">${DE.find(x => x[0] === p.st.hq)[1]}${p.ICO.chev}</button></span>`;
    return tarjeta('hoy', 'Hoy', der, cifra(no.length || (t ? 'Hecho' : 'Nada'), no.length ? 'por hacer' : t ? 'todo lo de hoy' : 'para hoy', `Mañana, ${pl(man, 'cosa', 'cosas')}`)
      + `<div class="pt-b${t > 14 ? ' muchas' : ''}" aria-hidden="true">${t ? [...ok, ...no].map(x => `<i${x.hecha ? ' class="ok"' : ''} title="${esc(x.txt)}"></i>`).join('') : '<i></i>'}</div>`
      + `<p class="pt-d"><span><b>${pl(ok.length, 'hecha', 'hechas')}</b> de ${t}</span><span class="pt-s">${sig ? `${esc(sig.hora)} <b title="${esc(sig.txt)}">${esc(sig.txt)}</b>` : 'Nada más con hora'}</span></p>`);
  }

  const queEs = x => (x.tipo === 'historias' ? `${nombre(x.clientes[0])}, ${pl(x.n, 'historia', 'historias')}` : `${x.clientes.map(nombre).join(' × ')}, ${x.s.name}${x.hora ? ', ' + x.hora : ''}`);
  function progHTML(R) {
    const p = P(), d = datos(R), l = cuentas.salen(d), n = cuentas.faltan(d).length, ok = l.filter(x => x.k === 'ok').length, on = p.st.filtro === 'prog', ORD = { no: 0, es: 1, ok: 2 }, QUE = { no: 'sin programar', es: 'espera al cliente', ok: 'programado' };
    const dias = Array.from({ length: 7 }, (_, i) => p.addD(R.hoy, i)).map(dia => `<span>${l.filter(x => x.dia === dia).sort((a, b) => ORD[a.k] - ORD[b.k]).map(x => `<i class="${x.k}" title="${esc(queEs(x.x))} · ${QUE[x.k]}"></i>`).join('')}<small>${INI[p.dow(dia)]}</small></span>`).join('');
    return tarjeta('prog', 'Falta programar', '<span class="pt-r">Próximos 7 días</span>', `<div class="pt-2">${l.length ? cifra(n, `de ${l.length}`) : cifra('Nada', 'por programar')}<span class="pt-w" aria-hidden="true">${dias}</span></div>`
      + `<p class="pt-d"><b>${pl(ok, 'programada', 'programadas')}</b></p>`, n || on ? { abre: 'pt-prog', on, ayuda: on && !p.st.plg.avisos ? 'Ver todos los avisos' : 'Ver en Avisos lo que falta' } : {});
  }

  function espHTML(R) {
    const p = P(), d = datos(R), l = cuentas.esperan(d), cl = cuentas.porCliente(d, l), on = p.st.filtro === 'esp', caben = cl.length > 3 ? 2 : 3;   // con más de tres clientes, dos con su nombre y los demás con su foto: la tarjeta no crece
    const txt = c => `${nombre(c.id)}${c.dias == null ? '' : c.dias ? `, ${pl(c.dias, 'día', 'días')}` : ', hoy'}`;
    return tarjeta('esp', 'Esperando al cliente', '', (l.length ? cifra(l.length, 'sin visto bueno') : cifra('Nada', 'por aprobar'))
      + `<div class="pt-q">${cl.map((c, i) => `<span data-c="${esc(c.id)}" title="${esc(txt(c))}">${p.avatar(c.id, 'xs')}${i < caben ? `<span>${esc(txt(c))}</span>` : `<span class="pt-voz">${esc(txt(c))}</span>`}</span>`).join('')}</div>`,
    l.length || on ? { abre: 'pt-esp', on, ayuda: on && !p.st.plg.avisos ? 'Ver todos los avisos' : 'Ver en Avisos lo que espera' } : {});
  }

  // Los cobros se leen aparte: hasta que llegan, la tarjeta sin cifras; si no se pueden leer, lo dice, y nunca «Nada por cobrar»
  let cobLeidos = false;
  const irIngresos = () => !!(I().finanzas && I().finanzas.sabe && I().finanzas.sabe('ingresos'));
  function cobHTML(R) {
    const p = P(), C = I().cob, abre = irIngresos() ? { abre: 'pt-cob', ayuda: 'Abrir Ingresos' } : {};
    if (!C || !cobLeidos) return tarjeta('cob', 'Por cobrar', '', '', {});
    if (C.mal()) return tarjeta('cob', 'Por cobrar', '', '<p class="pt-no" role="status">No se pudieron leer los cobros. Recarga la Mesa.</p>', abre);
    const hay = id => !!p.cliDe(id), t = C.totales(R.hoy, hay), c = cuentas.cobros(C.vivos().filter(r => hay(r.cliente)).map(r => ({ r, e: C.estado(r, R.hoy) })), R.hoy), u = c.debe[0], cobrado = `Cobrado ${esc(eur(t.cobrado))}`;
    const tramo = (cls, n, tit) => (n > 0 ? `<i${cls ? ` class="${cls}"` : ''} style="flex-grow:${n}" title="${tit} ${esc(eur(n))}"></i>` : '');
    const cuando = x => (x.r.vence ? `${x.e.k === 'retrasada' ? 'venció' : 'vence'} el ${p.corto(x.r.vence)}` : x.r.emitida ? `emitida el ${p.corto(x.r.emitida)}` : '');
    return tarjeta('cob', 'Por cobrar', c.nTarde ? `<span class="pt-r"><span class="pt-pil">${esc(eur(c.tarde))} ${c.nTarde === 1 ? 'retrasado' : 'retrasados'}</span></span>` : '',
      (c.debe.length ? cifra(esc(eur(t.pendiente)), pl(c.debe.length, 'factura', 'facturas'), cobrado) : cifra('Nada', 'por cobrar', cobrado))
      + `<div class="pt-b" aria-hidden="true">${tramo('ok', t.cobrado, 'Cobrado este mes') + tramo('re', c.tarde, 'Retrasado') + tramo('', Math.round((t.pendiente - c.tarde) * 100) / 100, 'Pendiente') || '<i></i>'}</div>`
      + (u ? `<div class="pt-f" data-id="${esc(u.r.id)}"><button type="button" class="pt-o" data-pp="pt-cobrar" data-id="${esc(u.r.id)}" title="Marcar cobrada" aria-label="Marcar cobrada la de ${esc(nombre(u.r.cliente))}, ${esc(eur(u.r.importe))}">${p.ICO.hecho}</button><span class="pt-fn" title="${esc([u.r.factura ? 'Factura ' + u.r.factura : '', C.nombre(u.r, R.hoy)].filter(Boolean).join(' · '))}"><span>${esc(nombre(u.r.cliente))}</span><small${u.e.k === 'retrasada' ? ' class="red"' : ''}>${esc(cuando(u))}</small></span><b>${esc(eur(u.r.importe))}</b></div>`
        : `<p class="pt-d"><span>${c.mes.length ? 'Todo cobrado este mes' : 'Ninguna factura pendiente'}</span></p>`), abre);
  }
  const html = R => hoyHTML(R) + progHTML(R) + espHTML(R) + cobHTML(R);

  // ---------- lo que se ve en Avisos con una tarjeta pulsada ----------
  // Cada fila, con la marca de siempre (lo de hoy y lo de mañana sin programar, D-190, D-222 y D-300): `cosas` solo la da en su grupo
  function avisos(f, R) {
    const m = P().marcaDe;
    if (f === 'prog') return { cat: 'falta', t: 'Falta programar', nada: 'Nada por programar', l: cuentas.faltan(datos(R)).map(x => ({ ...x, marca: m(x), cat: 'falta', mano: false, aMano: !!x.reel })) };
    if (f === 'esp') { const d = datos(R); return { cat: 'espera', t: 'Esperando al cliente', nada: 'Nada por aprobar', l: cuentas.esperan(d).map(x => ({ ...x, marca: m(x), cat: 'espera', mano: false, pronto: true, lleva: d.espera(x) || 0 })) }; }
    return null;
  }

  // ---------- el globo de un filtro, con una rueda ----------
  // Cuelga de su botón, dentro de #mesa y fuera de la página: un dato que llega la vuelve a dibujar y él sigue abierto y donde iba. Girar
  // elige en el momento; pulsar una opción, Intro, Esc o un clic fuera, lo cierran con lo que se ve en el centro.
  //   { de, ancla: () => el botón, nombre, opciones, valor, alMover(v), alCerrar() }
  let G = null;
  function colocar() {
    if (!G) return; const n = G.o.ancla(), A = I().anchura; if (!n) return cerrar();
    const r = n.getBoundingClientRect(), w = G.pop.offsetWidth, h = G.pop.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8, sobre = r.bottom + 6 + h > vh - m && r.top - 6 - h >= m;
    G.pop.style.left = Math.round(Math.max(A.barra() + m, Math.min(r.right - w, vw - m - w))) + 'px';
    G.pop.style.top = Math.round(sobre ? r.top - 6 - h : r.bottom + 6) + 'px'; G.pop.classList.toggle('arriba', sobre);
  }
  const elige = v => { if (!G || v == null || v === G.v) return; G.v = v; G.o.alMover(v); };
  const fuera = e => { if (G && !G.pop.contains(e.target) && !(G.o.ancla() || D.createElement('i')).contains(e.target)) cerrar(); };
  const mueve = e => { if (G && !(e && e.target && e.target.nodeType === 1 && G.pop.contains(e.target))) colocar(); };
  const alMarco = () => setTimeout(() => { if (G && D.activeElement && D.activeElement.tagName === 'IFRAME') cerrar(); }, 0);   // un clic en la barra de Finanzas: esta página no lo ve
  function tecla(e) {
    if (!G) return; const c = G.c, k = e.key;
    if (k === 'Escape' || k === 'Enter' || k === ' ' || k === 'Tab') cerrar(true);
    else if (c && (k === 'ArrowDown' || k === 'ArrowUp')) c.mover(k === 'ArrowDown' ? 1 : -1);
    else if (c && (k === 'Home' || k === 'End')) c.ir(k === 'Home' ? 0 : c.opciones().length - 1);
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  function abrir(o) {
    cerrar(); const root = I().root && I().root(); if (!root || root.classList.contains('client')) return false;
    const pop = D.createElement('div'), RC = window.RuedaComun; pop.className = 'pt-glo'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', o.nombre);
    pop.innerHTML = RC ? '<span class="pt-gb" aria-hidden="true"></span>' : '<p class="pt-no">No se ha cargado la lista. Recarga la Mesa.</p>';
    root.append(pop); const g = G = { pop, o, de: o.de, v: o.valor, c: null, ya: false };
    if (RC) {
      const c = g.c = RC.columna({ nombre: o.nombre, opciones: o.opciones, valor: o.valor, alMover: () => { if (G === g && g.ya) elige(c.visto()); }, quieto: () => P().pocoMov() });
      pop.append(c.el); c.colocar(o.valor); g.ya = true;
      pop.addEventListener('click', e => { const s = e.target.closest('[data-i]'); if (s && G === g) { g.toca = c.opciones()[+s.dataset.i].v; cerrar(true); } });
    }
    colocar(); pop.getBoundingClientRect(); pop.classList.add('on');
    D.addEventListener('pointerdown', fuera, true); D.addEventListener('scroll', mueve, true); window.addEventListener('resize', mueve); window.addEventListener('blur', alMarco); window.addEventListener('keydown', tecla, true);
    if (g.c) g.c.el.focus({ preventScroll: true });
    return true;
  }
  // foco: vuelve a su botón. mudo: la página se va, y no hay nada que elegir
  function cerrar(foco, mudo) {
    const g = G; if (!g) return;
    if (!mudo) elige(g.toca !== undefined ? g.toca : g.c ? g.c.valor() : null);   // parada a medias, la que se ve
    G = null; g.pop.remove();
    D.removeEventListener('pointerdown', fuera, true); D.removeEventListener('scroll', mueve, true); window.removeEventListener('resize', mueve); window.removeEventListener('blur', alMarco); window.removeEventListener('keydown', tecla, true);
    if (!mudo && g.o.alCerrar) g.o.alCerrar();
    const n = foco && !mudo && g.o.ancla(); if (n) n.focus({ preventScroll: true });
  }
  const tras = enInicio => { if (G) { if (enInicio && G.o.ancla()) colocar(); else cerrar(false, true); } };

  // ---------- los clics ----------
  const enPag = sel => P().page && P().page.querySelector(sel);
  function filtrar(k) {                        // la tarjeta manda en Avisos: otra vez, lo quita; con Avisos plegado, lo abre
    const p = P(), on = p.st.filtro !== k || !!p.st.plg.avisos; p.st.filtro = on ? k : null; if (on) p.desplegar('avisos');
    p.pintar(); p.refrescar();                 // las fotos de lo que sale más tarde, que aún no se han leído
    if (on) p.irA(enPag('.pp-rail'));
  }
  function verRetrasadas() {                   // la Lista, en «Se ha pasado»; si solo son entregables de campaña, que ahí no salen, los de Avisos
    const p = P(), l = cuentas.retrasadas(datos(p.calcular(p.D))).filter(cuentas.de(p.st.hq));
    if (l.some(x => x.k)) { p.desplegar('tareas'); p.st.vista = 'lista'; p.st.tcli = p.st.hq === 'pers' ? p.PERS : null; } else { p.desplegar('avisos'); p.st.filtro = null; }
    p.pintar(); p.irA(enPag(l.some(x => x.k) ? '.pp-tareas [data-tg="pasado"]' : '.pp-grupo[data-cat="pasado"]'));
  }
  // Al cobrar una, la siguiente ocupa su sitio: un doble clic, o la tecla Intro sin soltar, no la cobran; si era la última, tampoco abre
  // Ingresos encima del «Deshacer». Con el teclado, el foco va al título de la tarjeta, nunca al círculo de la siguiente
  let tCobro = -1e9;
  const seguida = e => (e && e.detail > 1) || performance.now() - tCobro < 500;
  const alTitulo = () => { const a = D.activeElement, t = enPag('.pt-t[data-t="cob"] h2'); if (t && (!a || a === D.body)) (t.querySelector('button') || t).focus({ preventScroll: true }); };
  function clic(k, el, e) {
    const p = P();
    if (k === 'pt-prog') filtrar('prog');
    else if (k === 'pt-esp') filtrar('esp');
    else if (k === 'pt-cob') { if (I().finanzas && !seguida(e)) I().finanzas.ir('ingresos'); }
    else if (k === 'pt-cobrar') { const ya = seguida(e); tCobro = performance.now(); if (!ya) p.cobrar(el.dataset.id).then(() => { if (e && !e.detail) alTitulo(); }); }
    else if (k === 'pt-retr') verRetrasadas();
    else if (k === 'pt-hoy') {
      if (G) return cerrar(true);
      abrir({ de: 'hoy', ancla: () => enPag('[data-pp="pt-hoy"]'), nombre: 'Qué enseña Hoy', opciones: DE, valor: p.st.hq, alMover: v => { p.st.hq = v; p.pintar(); }, alCerrar: () => p.pintar() }); p.pintar();
    }
  }

  const CSS = `
#mesa .pt-t{position:relative;display:flex;flex-direction:column;padding:15px 18px 14px;container-type:inline-size;transition:box-shadow var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-t.abre{cursor:pointer}
#mesa .pt-t.abre:hover{box-shadow:0 0 0 2px var(--line-strong)}
#mesa .pt-t.abre.on{box-shadow:0 0 0 2px var(--acc-ink)}
#mesa .pt-t.abre:active:not(:has(.pt-o:active)){transform:scale(.99)}
#mesa .pt-t:has(.pt-abre:focus-visible){outline:2px solid var(--focus);outline-offset:3px}
#mesa .pt-h{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:24px}
#mesa .pt-h h2{flex:none;margin:0;font-size:16px;font-weight:800;line-height:1.3;letter-spacing:-.015em;color:var(--ink)}
#mesa .pt-abre{margin:0;padding:0;border:0;background:none;font:inherit;letter-spacing:inherit;color:inherit;cursor:pointer;outline:none}
#mesa .pt-r{min-width:0;display:flex;align-items:center;gap:8px;font-size:13px;color:var(--mute);white-space:nowrap}
#mesa .pt-pil{margin:0;padding:3px 9px;border:0;border-radius:var(--r-pill);background:var(--acc);color:var(--on-acc);font:inherit;font-size:12px;font-weight:800;line-height:1.35;white-space:nowrap}
#mesa button.pt-pil{cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}#mesa button.pt-pil:hover{background:var(--acc-hover)}
#mesa .pt-sel{display:inline-flex;align-items:center;gap:3px;margin:0 -6px 0 0;padding:3px 4px 3px 8px;border:0;border-radius:var(--r-pill);background:none;font:inherit;font-size:13px;color:var(--ink-2);cursor:pointer;transition:background var(--d1) var(--ease),color var(--d1) var(--ease)}
#mesa .pt-sel svg{width:15px;height:15px;stroke-width:2;transition:rotate var(--d1) var(--ease)}
#mesa .pt-sel:hover,#mesa .pt-sel[aria-expanded="true"]{background:var(--bg-2);color:var(--ink)}#mesa .pt-sel[aria-expanded="true"] svg{rotate:180deg}
#mesa :is(button.pt-pil,.pt-sel,.pt-o):active{transform:scale(.96)}
#mesa :is(button.pt-pil,.pt-sel,.pt-o):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .pt-t .pt-c{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 9px;margin:9px 0 0;font-size:14px;line-height:1.3;color:var(--ink-2)}
#mesa .pt-n{font-size:38px;font-weight:800;line-height:1;letter-spacing:-.04em;white-space:nowrap;color:var(--ink)}
#mesa .pt-c>span{white-space:nowrap}
#mesa .pt-z{margin-left:auto;font-size:13px;color:var(--mute)}
#mesa .pt-b{display:flex;gap:4px;margin:12px 0 9px}#mesa .pt-b.muchas{gap:2px}
#mesa .pt-b i{flex:1 1 0;min-width:2px;height:7px;border-radius:5px;background:var(--bg-3)}#mesa .pt-b .ok{background:var(--ok)}#mesa .pt-b .re{background:var(--red)}
#mesa .pt-t .pt-d{display:flex;justify-content:space-between;gap:14px;margin:auto 0 0;font-size:13px;line-height:1.4;color:var(--ink-2)}
#mesa .pt-d>*{white-space:nowrap}#mesa .pt-d b{font-weight:600;color:var(--ink)}
#mesa .pt-s{min-width:0;overflow:hidden;text-overflow:ellipsis}
#mesa .pt-2{display:flex;justify-content:space-between;gap:16px}
#mesa .pt-2 .pt-c{flex:none;flex-wrap:nowrap}
#mesa .pt-w{flex:0 1 226px;min-width:98px;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;height:62px}
#mesa .pt-w>span{display:flex;flex-direction:column;justify-content:flex-end;gap:3px;min-height:0}
#mesa .pt-w i{flex:0 1 9px;min-height:3px;box-sizing:border-box;border-radius:3px;background:var(--ok)}#mesa .pt-w .es{background:var(--st-aprobar)}#mesa .pt-w .no{background:none;border:1.6px solid var(--acc-ink)}
#mesa .pt-w small{flex:none;font-size:11px;line-height:1.25;text-align:center;color:var(--mute)}
#mesa .pt-q{display:flex;flex-wrap:wrap;gap:4px 14px;margin:auto 0 0;font-size:13px;color:var(--mute)}
#mesa .pt-q>span{display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%}#mesa .pt-q>span>span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mesa .pt-q .pp-ava{width:22px;height:22px}#mesa .pt-q>span:has(.pt-voz){margin-right:-8px}
#mesa .pt-voz{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#mesa .pt-f{display:flex;align-items:center;gap:10px;min-height:28px;margin:auto 0 -4px;font-size:14px;color:var(--ink)}
#mesa .pt-fn{flex:1;min-width:0;display:flex;align-items:baseline;gap:6px;white-space:nowrap}#mesa .pt-fn>span{min-width:0;overflow:hidden;text-overflow:ellipsis}#mesa .pt-fn small{flex:none;font-size:12.5px;color:var(--mute)}#mesa .pt-fn .red{color:var(--red)}
#mesa .pt-f>b{flex:none;font-weight:800;white-space:nowrap}
#mesa .pt-o{position:relative;flex:none;display:grid;place-items:center;width:19px;height:19px;margin:0;padding:0;border:1.6px solid var(--mute);border-radius:50%;background:none;color:transparent;cursor:pointer;transition:border-color var(--d1) var(--ease),color var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-o::before{content:'';position:absolute;inset:-8px}#mesa .pt-o svg{width:12px;height:12px;stroke-width:3}#mesa .pt-o:hover{border-color:var(--ok);color:var(--ok)}
#mesa .pt-t .pt-no{margin:14px 0 0;font-size:13.5px;line-height:1.4;color:var(--ink-2)}
/* Avisos con una tarjeta pulsada: lo de hoy y lo de mañana sin programar lleva la marca de sus grupos (personal.js; D-190, D-222, D-300) */
#mesa .pp-grupo:is([data-cat="falta"],[data-cat="espera"]) .pp-av.sinprog{box-shadow:inset 3px 0 0 var(--chg)}#mesa .pp-grupo:is([data-cat="falta"],[data-cat="espera"]) .pp-av.sinprog .pp-cu{color:var(--chg)}
#mesa .pp-grupo:is([data-cat="falta"],[data-cat="espera"]) .pp-av.pp-avhoy{background:var(--chg-soft)}#mesa .pp-grupo:is([data-cat="falta"],[data-cat="espera"]) button.pp-av.pp-avhoy:hover{background:var(--chg-soft);box-shadow:inset 3px 0 0 var(--chg),inset 0 0 0 1px var(--chg)}
#mesa .pp-grupo:is([data-cat="falta"],[data-cat="espera"]) .pp-av.pp-avhoy :is(.pp-est,.pp-mano){color:var(--chg)}
/* estrecha: el número baja, lo de la derecha se va debajo y del tercer cliente queda la foto; nada se corta */
@container (max-width:300px){#mesa .pt-n{font-size:32px}#mesa .pt-w{gap:4px}#mesa .pt-pil{padding:3px 8px;font-size:11.5px}#mesa .pt-t .pt-b{margin:10px 0 8px}#mesa .pt-f{gap:8px;font-size:13.5px}#mesa .pt-fn{gap:5px}#mesa .pt-fn small{font-size:12px}
#mesa .pt-q>span:nth-child(n+3)>span:last-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}
#mesa .pt-glo{--fila:34px;position:fixed;z-index:80;box-sizing:border-box;width:190px;padding:6px;border:1px solid var(--line2);border-radius:var(--r-md);background:var(--panel-2);box-shadow:var(--shadow-lg);color:var(--ink);opacity:0;transform:translateY(-6px) scale(.98);transform-origin:top right;transition:opacity var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-glo.arriba{transform:translateY(6px) scale(.98);transform-origin:bottom right}#mesa .pt-glo.on{opacity:1;transform:none}
#mesa .pt-gb{position:absolute;left:6px;right:6px;top:46px;height:34px;border-radius:10px;background:var(--bg-2)}
#mesa .pt-glo .rcol{position:relative;height:114px;padding:40px 0;box-sizing:border-box;overflow:hidden scroll;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none;outline:none;-webkit-user-select:none;user-select:none;cursor:pointer;-webkit-mask-image:linear-gradient(transparent,#000 15%,#000 85%,transparent);mask-image:linear-gradient(transparent,#000 15%,#000 85%,transparent)}
#mesa .pt-glo .rcol::-webkit-scrollbar{display:none}
#mesa .pt-glo .rcol>div{height:34px;display:flex;align-items:center;justify-content:center;padding:0 12px;scroll-snap-align:center;font-size:15px;font-weight:400;line-height:1.2}#mesa .pt-glo .rcol .sel{font-weight:600}
#mesa .pt-glo:has(.rcol:focus-visible) .pt-gb{box-shadow:inset 0 0 0 2px var(--focus)}
#mesa .pt-glo .pt-no{margin:8px;font-size:13.5px;line-height:1.4;color:var(--ink-2)}
@media (prefers-reduced-motion:reduce){#mesa .pt-t,#mesa .pt-sel svg{transition:none}#mesa .pt-t.abre:active:not(:has(.pt-o:active)),#mesa :is(button.pt-pil,.pt-sel,.pt-o):active{transform:none}#mesa .pt-glo,#mesa .pt-glo.arriba{transform:none;transition:opacity .12s linear}#mesa .pt-glo .rcol>div{transition:none!important}}
`;

  // ---------- engancharse ----------
  const repintar = () => { const p = M.personal && M.personal._p; if (p && p.st.on) p.piezasPintar(); };
  function montar() {
    if (!D.getElementById('mesa-pt-css')) { const s = D.createElement('style'); s.id = 'mesa-pt-css'; s.textContent = CSS; D.head.append(s); if (I().anchura.hojas) I().anchura.hojas(); }
    P().EXT.portada = { html, avisos, clic, tras, cerrar: () => cerrar(false, true), globo: { abrir, cerrar, abierto: () => !!G } };
    I().cob.leer().catch(() => {}).then(() => { cobLeidos = true; repintar(); });
    D.addEventListener('mesa-finanzas', repintar);   // Finanzas dice lo que sabe hacer, o deja de estar
    repintar();
  }
  M.portada = { version: VERSION, _r: cuentas, datos: () => datos(P().calcular(P().D)) };
  (function esperar() { if (M.personal && M.personal._p && I() && I().cob && I().anchura) montar(); else setTimeout(esperar, 60); })();
  (window.MESA_CARGA = window.MESA_CARGA || {}).portada = 'ok';   // D-115
})();
