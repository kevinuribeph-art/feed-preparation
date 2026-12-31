// portada.js · 1.1 · las cuatro tarjetas de arriba del inicio: Hoy, Falta programar, Esperando al cliente y Por cobrar, y la ventana que abre
// «Falta programar» (encargo «Inicio de la Mesa», D-906 a D-918). Solo en el Mac (index.html). Se carga en async y se engancha a personal.js con EXT.portada: ella guarda su sitio
// desde el primer dibujo y aquí se pinta lo de dentro. Si no llega, el resto de la página sale igual (vigia.js, personal.js `cabeza`).
//
// Qué es un aviso, qué falta y de quién es algo lo dice personal.js (`cosas`, `estadoPub`, `ve`) y, los cobros, el núcleo: aquí se agrupa y
// se cuenta, una sola vez para todos. Esas cuentas reciben datos y devuelven el resultado, sin `document` ni guardar nada: MESA.portada._r
(function () {
  'use strict';
  const VERSION = '1.1', M = window.MESA, D = document;
  if (!M || D.documentElement.hasAttribute('data-movil')) return;
  const I = () => M._in, P = () => M.personal._p;

  // ---------- las cuentas ----------
  // `d`: { hoy, man, items, pubs, hs, hechas, mas(día, n), ve(ids), contestado(x), espera(x) }. `items`, todo lo de `cosas`, sin periodo; `pubs`,
  // todas las publicaciones, también lo publicado y lo cancelado, con su estado puesto (`estadoPub`). Lo que es
  // una cosa (una tarea, una sesión, una reunión o un entregable de campaña; nunca una publicación) lleva además `pers`, `ult` y `txt`
  const COSA = { tarea: 1, sesion: 1, centrega: 1 };
  const enDias = (dia, d, dias) => dia >= d.hoy && dia <= d.mas(d.hoy, dias - 1);
  // las historias de esos días: un cliente y un día, una sola cosa. n: cuántas; sin: sin programar; vac: de esas, sin diseñar
  const historias = (d, en) => {
    const m = new Map();
    for (const s of d.hs) if (s.dia && en(s.dia) && d.ve([s.client])) { const k = s.client + '|' + s.dia, g = m.get(k) || { tipo: 'historias', clientes: [s.client], B: s.B, dia: s.dia, n: 0, sin: 0, vac: 0 }; g.n++; if (!s.prog) { g.sin++; if (s.vac) g.vac++; } m.set(k, g); }
    return [...m.values()];
  };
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
      for (const g of historias(d, x => enDias(x, d, dias))) if (!g.sin) l.push({ dia: g.dia, k: 'ok', x: g });   // todas programadas: `cosas` solo da los días en que falta alguna
      return l;
    },
    // el lunes de la semana de ese día
    lunes: dia => { const t = Date.UTC(+dia.slice(0, 4), +dia.slice(5, 7) - 1, +dia.slice(8, 10)); return new Date(t - (new Date(t).getUTCDay() + 6) % 7 * 864e5).toISOString().slice(0, 10); },
    // la semana que empieza ese lunes, entera: lo de `salen` y además 'si' (publicado, y las historias de un día que ya pasó) y 'pa' (se pasó
    // sin publicar). Por día y por hora, y las historias al final
    semana(d, lunes) {
      const fin = d.mas(lunes, 6), en = dia => dia >= lunes && dia <= fin, l = [];
      for (const o of d.pubs) if (o.dia && en(o.dia) && o.e0 !== 'cancelado' && d.ve(o.clientes)) l.push({ dia: o.dia, k: o.e === 'publicado' ? 'si' : o.ya ? 'pa' : o.e === 'programado' ? 'ok' : o.e === 'aprobar' ? 'es' : 'no', x: { tipo: 'post', s: o.s, B: o.B, clientes: o.clientes, dia: o.dia, hora: o.hora, e: o.e, reel: o.reel, ts: o.ts } });
      for (const g of historias(d, en)) l.push({ dia: g.dia, k: g.dia < d.hoy ? 'si' : g.sin ? 'no' : 'ok', x: g });
      const h = x => (x.x.tipo === 'historias' ? 2 : x.x.hora ? 0 : 1);
      return l.sort((a, b) => a.dia.localeCompare(b.dia) || h(a) - h(b) || (a.x.ts || 0) - (b.x.ts || 0));
    },
    toca: x => x.k === 'no' || x.k === 'pa',   // de una semana, lo que está por hacer: lo mismo que `porHacer`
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
      hoy, man: R.man, items: R.entero().map(cosa).sort((a, b) => a.ts - b.ts), pubs: R.pubs, hs: R.hs, hechas, mas: p.addD, ve: ids => p.ve(ids, 'pub'),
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
  const tarjeta = (k, t, der, cuerpo, { abre = '', on = null, ayuda = '', ventana = false } = {}) => `<section class="pt-t${abre ? ' abre' : ''}${on ? ' on' : ''}" data-t="${k}"${abre ? ` data-pp="${abre}"` : ''}><div class="pt-h"><h2${abre ? '' : ' tabindex="-1"'}>${abre ? `<button type="button" class="pt-abre" data-pp="${abre}" data-k="b"${on == null ? '' : ` aria-pressed="${on}"`}${ventana ? ' aria-haspopup="dialog"' : ''} title="${ayuda}">${t}</button>` : t}</h2>${der || ''}</div>${cuerpo}</section>`;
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
    const p = P(), d = datos(R), l = cuentas.salen(d), n = cuentas.faltan(d).length, ok = l.filter(x => x.k === 'ok').length, ORD = { no: 0, es: 1, ok: 2 }, QUE = { no: 'sin programar', es: 'espera al cliente', ok: 'programado' };
    const dias = Array.from({ length: 7 }, (_, i) => p.addD(R.hoy, i)).map(dia => `<span>${l.filter(x => x.dia === dia).sort((a, b) => ORD[a.k] - ORD[b.k]).map(x => `<i class="${x.k}" title="${esc(queEs(x.x))} · ${QUE[x.k]}"></i>`).join('')}<small>${INI[p.dow(dia)]}</small></span>`).join('');
    return tarjeta('prog', 'Falta programar', '<span class="pt-r">Próximos 7 días</span>', `<div class="pt-2">${l.length ? cifra(n, `de ${l.length}`) : cifra('Nada', 'por programar')}<span class="pt-w" aria-hidden="true">${dias}</span></div>`
      + `<p class="pt-d"><b>${pl(ok, 'programada', 'programadas')}</b></p>`, l.length ? { abre: 'pt-prog', ventana: true, ayuda: 'Ver la semana' } : {});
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
  const tras = enInicio => { if (G) { if (enInicio && G.o.ancla()) colocar(); else cerrar(false, true); } if (V) { if (enInicio) fotos(); else venCerrar(false, true); } };

  // ---------- la ventana encima (D-916) ----------
  // La de una tarjeta: sale de ella y vuelve a ella. Va en el html de la página (`ventana`, que pide personal.js), así que un dato que llega la
  // vuelve a dibujar en su sitio, abierta y donde iba. Una nueva es una entrada de VENTANAS, con el nombre (`data-t`) de su tarjeta:
  //   { nombre, de(): lo suyo al abrirla (queda en V), html(R): cabecera y cuerpo, clic(k, el, e): sus `pt-v…`, fotos(R): ids de sus miniaturas }
  // V = { k, R (lo último dibujado), …lo suyo }. Se abre con venAbrir(k) y se cierra con venCerrar(foco, mudo); un `pt-v…` nuevo se apunta en solomira.js
  let V = null; const pedidas = new Set();
  const venEl = () => enPag('.pt-ven:not(.pt-sale)');
  const ventana = R => (V && (V.R = R) ? `<div class="pt-ven" data-k="ven"><div class="pt-fon" data-pp="pt-vcer" data-k="fondo"></div><section class="pt-v" data-t="${V.k}" role="dialog" aria-modal="true" aria-label="${VENTANAS[V.k].nombre}" tabindex="-1">${VENTANAS[V.k].html(R)}</section></div>` : '');
  // su cabecera: el título, con ‹ y › si se recorre por fechas (doble clic en él, vuelve a hoy), y cerrar
  const venCab = (t, por) => `<header class="pt-vh">${por ? `<button type="button" class="pt-vi" data-pp="pt-vnav" data-n="-1" aria-label="${por} anterior" title="${por} anterior">${P().ICO.der}</button><h2 data-pp="pt-vhoy" tabindex="0" aria-live="polite" title="Doble clic o Intro: volver a hoy">${t}</h2><button type="button" class="pt-vi" data-pp="pt-vnav" data-n="1" aria-label="${por} siguiente" title="${por} siguiente">${P().ICO.der}</button>` : `<h2>${t}</h2>`}<button type="button" class="pt-vx" data-pp="pt-vcer" data-k="x" aria-label="Cerrar" title="Cerrar">${P().ICO.x}</button></header>`;
  // de dónde sale: un poco hacia su tarjeta
  const haciaSu = (v, k) => { const t = enPag(`.pt-t[data-t="${k}"]`); if (!t) return ''; const a = t.getBoundingClientRect(), b = v.getBoundingClientRect(); return `translate(${Math.round((a.left + a.width / 2 - b.left - b.width / 2) * .12)}px,${Math.round((a.top + a.height / 2 - b.top - b.height / 2) * .12)}px) `; };
  function venEntra(el) {
    const v = el.querySelector('.pt-v'), quieto = P().pocoMov(); if (!v.animate) return;
    el.querySelector('.pt-fon').animate([{ opacity: 0 }, { opacity: 1 }], 180);
    v.animate(quieto ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: haciaSu(v, V.k) + 'scale(.95)', opacity: 0 }, { opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }], quieto ? 120 : { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  // La página se vuelve a dibujar sin ella en el momento, y lo que se va es una copia que no se pulsa: desde donde estaba, también a medio abrir
  function venSale(el, k) {
    const v = el.querySelector('.pt-v'); if (!v.animate) return null;
    const c = getComputedStyle(v), de = { transform: c.transform, opacity: c.opacity }, fon = getComputedStyle(el.querySelector('.pt-fon')).opacity, y = el.querySelector('.pt-vb'), hacia = P().pocoMov() ? de.transform : haciaSu(v, k) + 'scale(.97)', n = el.cloneNode(true);
    n.classList.add('pt-sale'); n.removeAttribute('data-k'); n.inert = true; n.setAttribute('aria-hidden', 'true'); n.querySelectorAll('[data-pp]').forEach(x => x.removeAttribute('data-pp'));
    return () => {
      P().page.append(n); if (y) n.querySelector('.pt-vb').scrollTop = y.scrollTop; const o = { duration: 130, easing: 'ease-in', fill: 'forwards' };
      n.querySelector('.pt-fon').animate([{ opacity: fon }, { opacity: 0 }], o); n.querySelector('.pt-v').animate([de, { transform: hacia, opacity: 0 }], o).finished.catch(() => {}).then(() => n.remove());
    };
  }
  function venAbrir(k) {
    const p = P(), root = I().root(); if (!VENTANAS[k] || !p.st.on || !p.page || root.classList.contains('client')) return false;
    cerrar(false, true); p.page.querySelectorAll('.pt-sale').forEach(n => n.remove()); pedidas.clear();
    if (!V) window.addEventListener('keydown', venTecla, true);
    V = { k, ...VENTANAS[k].de() }; p.cerrada(); p.pintar();
    const el = venEl(); if (!el) { venCerrar(false, true); return false; }
    el.querySelector('.pt-v').focus({ preventScroll: true }); venEntra(el); return true;
  }
  // foco: vuelve al título de su tarjeta. mudo: la página se va, o ya se ha dibujado sin ella
  function venCerrar(foco, mudo) {
    if (!V) return; const k = V.k, el = venEl(), sale = !mudo && el ? venSale(el, k) : null;
    V = null; window.removeEventListener('keydown', venTecla, true); if (el && mudo) el.remove(); if (mudo) return;
    P().cerrada(); P().pintar(); if (sale) sale();
    const t = foco && enPag(`.pt-t[data-t="${k}"] h2`); if (t) (t.querySelector('button') || t).focus({ preventScroll: true });
  }
  // Esc la cierra y el tabulador no sale de ella. Lo que se abra encima (la rueda de un filtro, una tarjeta grande, un menú) tiene antes sus teclas
  function venTecla(e) {
    const el = venEl(), root = I().root(); if (!V || !el || G || P().CARD || root.querySelector('.cpmenu, .detail:not([hidden]), .pp-ov, .pp-dq, .lock')) return;
    if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopImmediatePropagation(); venCerrar(true); return; }
    if (e.key === 'Enter' && D.activeElement === el.querySelector('.pt-vh h2') && VENTANAS[V.k].clic) { e.preventDefault(); VENTANAS[V.k].clic('pt-vhoy', D.activeElement, { detail: 2 }); return; }   // en el título, como el doble clic
    if (e.key !== 'Tab') return;
    const v = el.querySelector('.pt-v'), l = [...v.querySelectorAll('button:not([disabled]),input,select,a[href],[tabindex="0"]')].filter(n => n.getClientRects().length), a = D.activeElement, i = l.indexOf(a);
    if (v.contains(a) && (e.shiftKey ? i > 0 : i < l.length - 1)) return;   // dentro, como siempre; en los bordes, da la vuelta
    e.preventDefault(); e.stopImmediatePropagation(); const n = l[e.shiftKey ? l.length - 1 : 0]; if (n) n.focus();
  }
  // las miniaturas de lo que enseña, que la página no pide: cada una, una vez
  function fotos() {
    const f = VENTANAS[V.k].fotos, l = f && V.R ? f(V.R).filter(id => id && !pedidas.has(id) && !(M.files[id] && M.files[id].thumbUrl)) : []; if (!l.length) return;
    l.forEach(id => pedidas.add(id)); I().loadThumbs(l).catch(() => {}).then(() => { if (V) repintar(); });
  }

  // ---------- la ventana «Falta programar» (D-917, D-918) ----------
  const DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const rango = l => { const a = P().corto(l), b = P().corto(P().addD(l, 6)); return `${a.slice(-3) === b.slice(-3) ? a.slice(0, -4) : a} – ${b}`; };
  // qué le falta, en pocas palabras y por este orden; lo programado, nada: lo dice su color
  function falta({ k, x }) {
    if (x.tipo === 'historias') return !x.sin ? (k === 'si' ? 'Publicadas' : '') : x.vac ? (x.n === 1 ? 'Sin diseñar' : `${x.vac} sin diseñar`) : x.n === 1 ? 'Sin programar' : `${x.sin} sin programar`;
    if (k === 'si') return 'Publicado'; if (k === 'pa') return x.reel ? 'Se pasó: era a mano' : 'Se pasó'; if (k === 'ok') return '';
    const X = I(), s = x.s, h = X.huecosVacios(s, x.B.slots).length;
    if (!(s.photos || []).length) return 'Sin foto';
    if (h) return h === 1 ? 'Falta 1 foto' : `Faltan ${h} fotos`;
    if (!X.capFinal(s)) return 'Sin caption';
    return x.e === 'aprobar' ? 'Espera al cliente' : x.e === 'noaprobado' ? 'Pide cambios' : X.retenida(s) ? 'Retrasada a mano' : x.reel ? 'A mano' : 'Lista';
  }
  const QUE_K = { no: 'sin programar', es: 'espera al cliente', ok: 'programado', si: 'publicado', pa: 'se pasó' };
  function pieza(y) {
    const p = P(), { k, x } = y, hist = x.tipo === 'historias', f = !hist && M.files[(x.s.photos || [])[0]], q = falta(y), id = hist ? `${x.clientes[0]}|${x.dia}` : `${x.B.key}|${x.s.id}`, que = hist ? pl(x.n, 'historia', 'historias') : I().shortLabel(x.s.name, x.s.type);
    return `<button type="button" class="pt-p ${k}" data-pp="${hist ? 'hs' : 'abrir'}" data-id="${esc(id)}" data-key="${esc(x.B.key)}"${hist ? '' : ` data-slot="${esc(x.s.id)}"`} title="${esc(`${x.clientes.map(nombre).join(' × ')} · ${que}`)}">`
      + `<span class="pt-pf">${f && f.thumbUrl ? `<img src="${f.thumbUrl}" alt="" loading="lazy" decoding="async">` : hist ? p.ICO.historias : p.ICO.foto}</span>`
      + `<span class="pt-px"><b>${hist ? 'Historias' : esc(x.hora || 'Sin hora')}</b><span class="pt-pa">${x.clientes.slice(0, 2).map(c => p.avatar(c, 'xs')).join('')}</span><small>${esc(que)}</small></span>`
      + `<span class="pt-voz">${esc(x.clientes.map(nombre).join(' y '))}${q ? '' : ', ' + QUE_K[k]}</span>${q ? `<span class="pt-po">${esc(q)}</span>` : ''}</button>`;
  }
  const suya = x => !V.cli.length || x.x.clientes.some(c => V.cli.includes(c));
  const VENTANAS = {
    prog: {
      nombre: 'Falta programar',
      de: () => ({ sem: cuentas.lunes(I().hoy()), cli: [], hacer: false }),   // la semana de hoy, de todos y con todo
      html(R) {
        V.cli = V.cli.filter(c => R.filas.some(f => f.c.id === c));   // uno que se ha borrado no se queda filtrando sin su botón
        const p = P(), d = datos(R), l = cuentas.semana(d, V.sem), toca = l.filter(cuentas.toca), n = toca.filter(suya).length, sig = cuentas.semana(d, p.addD(V.sem, 7)).filter(x => cuentas.toca(x) && suya(x)).length;
        const con = new Set([...d.pubs.filter(o => o.dia && o.e0 !== 'cancelado').flatMap(o => o.clientes), ...d.hs.map(h => h.client)]);
        const cl = R.filas.map(f => f.c.id).filter(c => V.cli.includes(c) || (con.has(c) && d.ve([c]))), ve = l.filter(x => suya(x) && (!V.hacer || cuentas.toca(x)));
        const dias = Array.from({ length: 7 }, (_, i) => p.addD(V.sem, i)).map(dia => { const a = ve.filter(x => x.dia === dia); return `<section class="pt-vd${dia === d.hoy ? ' hoy' : dia < d.hoy ? ' ant' : ''}${a.length ? '' : ' nada'}" data-f="${dia}"><h3>${DIA3[p.dow(dia)]} <b>${+dia.slice(8)}</b>${dia === d.hoy ? ' hoy' : ''}</h3>${a.map(pieza).join('')}</section>`; }).join('');
        return venCab(esc(rango(V.sem)), 'Semana')
          + `<div class="pt-vf"><button type="button" class="pt-vp" data-pp="pt-vhac" aria-pressed="${V.hacer}">${V.hacer ? p.ICO.hecho : ''}Por hacer <span>${n}</span></button>${cl.map(c => `<button type="button" class="pt-vc" data-pp="pt-vcli" data-c="${esc(c)}" aria-pressed="${V.cli.includes(c)}">${p.avatar(c, 'xs')}<span>${esc(nombre(c))}</span> <em>${toca.filter(x => x.x.clientes.includes(c)).length}</em></button>`).join('')}</div>`
          + `<div class="pt-vb" data-k="lista"><div class="pt-v7">${dias}</div>${ve.length ? '' : `<p class="pt-vn">${l.some(suya) ? 'Nada por hacer esta semana.' : 'Todavía no hay nada en esta semana.'}</p>`}</div>`
          + `<footer class="pt-vl"><span><i class="no"></i>Sin programar</span><span><i class="es"></i>Espera al cliente</span><span><i class="ok"></i>Programado</span><span><i class="si"></i>Publicado</span>${sig ? `<button type="button" class="pt-vs" data-pp="pt-vnav" data-n="1" data-k="sig">La semana siguiente: ${sig} por hacer${p.ICO.der}</button>` : ''}</footer>`;
      },
      clic(k, el, e) {
        const p = P(), sem = V.sem;
        if (k === 'pt-vnav') V.sem = p.addD(V.sem, 7 * el.dataset.n);
        else if (k === 'pt-vhoy') { if (e.detail !== 2) return; V.sem = cuentas.lunes(I().hoy()); }
        else if (k === 'pt-vhac') V.hacer = !V.hacer;
        else if (k === 'pt-vcli') { const c = el.dataset.c; V.cli = V.cli.includes(c) ? V.cli.filter(x => x !== c) : [...V.cli, c]; }
        else return;
        p.pintar(); if (V.sem !== sem) { const b = enPag('.pt-ven .pt-vb'); if (b) b.scrollTop = 0; }
        if (!D.activeElement || D.activeElement === D.body) { const v = enPag('.pt-ven .pt-v'); if (v) v.focus({ preventScroll: true }); }   // «La semana siguiente» se va cuando no queda nada
      },
      fotos: R => cuentas.semana(datos(R), V.sem).map(x => x.x.s && (x.x.s.photos || [])[0])
    }
  };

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
    if (k === 'pt-prog') venAbrir('prog');
    else if (k === 'pt-esp') filtrar('esp');
    else if (k === 'pt-cob') { if (I().finanzas && !seguida(e)) I().finanzas.ir('ingresos'); }
    else if (k === 'pt-cobrar') { const ya = seguida(e); tCobro = performance.now(); if (!ya) p.cobrar(el.dataset.id).then(() => { if (e && !e.detail) alTitulo(); }); }
    else if (k === 'pt-retr') verRetrasadas();
    else if (k === 'pt-vcer') venCerrar(true);
    else if (V && VENTANAS[V.k].clic) VENTANAS[V.k].clic(k, el, e);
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
#mesa .pp-grupo[data-cat="espera"] .pp-av.sinprog{box-shadow:inset 3px 0 0 var(--chg)}#mesa .pp-grupo[data-cat="espera"] .pp-av.sinprog .pp-cu{color:var(--chg)}
#mesa .pp-grupo[data-cat="espera"] .pp-av.pp-avhoy{background:var(--chg-soft)}#mesa .pp-grupo[data-cat="espera"] button.pp-av.pp-avhoy:hover{background:var(--chg-soft);box-shadow:inset 3px 0 0 var(--chg),inset 0 0 0 1px var(--chg)}
#mesa .pp-grupo[data-cat="espera"] .pp-av.pp-avhoy :is(.pp-est,.pp-mano){color:var(--chg)}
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
/* la ventana encima (D-916): sobre toda la Mesa, por debajo de una tarjeta grande (.pp-ov) y de la ventana de una publicación (.detail) */
#mesa .pp:has(.pt-ven:not(.pt-sale)){overflow:hidden}
#mesa .pt-ven{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;padding:35px 32px;box-sizing:border-box}#mesa .pt-ven.pt-sale{pointer-events:none}
#mesa .pt-fon{position:absolute;inset:0;background:var(--scrim)}
#mesa .pt-v{position:relative;box-sizing:border-box;width:100%;max-width:1340px;height:100%;max-height:700px;display:flex;flex-direction:column;padding:22px 26px;border-radius:22px;background:var(--panel);color:var(--ink);box-shadow:0 30px 90px rgba(0,0,0,.5),0 0 0 1px var(--line);container-type:inline-size}#mesa .pt-v:focus-visible{outline:none}
#mesa .pt-vh{flex:none;display:flex;align-items:center;gap:4px;min-height:36px;margin:0 0 12px}
#mesa .pt-vh h2{margin:0;font-size:24px;font-weight:800;line-height:1.15;letter-spacing:-.03em;white-space:nowrap}
#mesa .pt-vh h2[data-pp]{min-width:154px;text-align:center;cursor:default;-webkit-user-select:none;user-select:none}
#mesa :is(.pt-vi,.pt-vx){flex:none;display:grid;place-items:center;width:34px;height:34px;margin:0;padding:0;border:0;border-radius:50%;background:none;color:var(--ink);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-vi:first-child{margin-left:-9px}#mesa .pt-vi:first-child svg{rotate:180deg}#mesa .pt-vi svg{width:19px;height:19px}
#mesa .pt-vx{margin-left:auto;background:var(--bg-2)}#mesa .pt-vx svg{width:15px;height:15px}
#mesa :is(.pt-vi,.pt-vx):hover{background:var(--bg-3)}
#mesa .pt-vf{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 14px}
#mesa .pt-vf button{display:inline-flex;align-items:center;gap:6px;max-width:100%;height:30px;margin:0;padding:0 11px;border:0;border-radius:var(--r-pill);background:var(--bg-3);font-size:13px;white-space:nowrap;color:var(--ink-2);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-vf .pp-ava{flex:none;width:20px;height:20px;margin-left:-6px;font-size:8px}#mesa .pt-vc>span:not(.pp-ava){min-width:0;overflow:hidden;text-overflow:ellipsis}#mesa .pt-vf .pp-ava:not(.kit){background:var(--panel)}#mesa .pt-vf em{font-style:normal;opacity:.8}
#mesa .pt-vc:hover{background:var(--line-strong)}#mesa .pt-vf .pt-vc[aria-pressed="true"]{background:var(--ink);color:var(--bg);font-weight:600}
#mesa .pt-vf .pt-vp{height:34px;margin-right:8px;padding:0 15px;background:var(--acc);font-size:14px;font-weight:800;color:var(--on-acc)}#mesa .pt-vf .pt-vp:hover{background:var(--acc-hover)}
#mesa .pt-vp[aria-pressed="true"]{box-shadow:0 0 0 2.5px var(--panel),0 0 0 4.5px var(--acc)}#mesa .pt-vp svg{width:15px;height:15px;stroke-width:3}
#mesa .pt-vb{position:relative;flex:1;min-height:0;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:thin;margin:0 -10px;padding:0 10px}
#mesa .pt-v7{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:12px;align-items:start}
#mesa .pt-vd{min-width:0;display:grid;gap:7px;align-content:start}
#mesa .pt-vd h3{position:sticky;top:0;z-index:1;margin:0;padding:4px 4px 5px;border-bottom:1px solid var(--line);background:var(--panel);font-size:13px;font-weight:400;line-height:1.5;color:var(--mute)}#mesa .pt-vd h3 b{font-size:15px;font-weight:800;color:var(--ink)}
#mesa .pt-vd.ant h3 b{color:var(--mute)}#mesa .pt-vd.hoy h3,#mesa .pt-vd.hoy h3 b{color:var(--acc-ink)}
#mesa .pt-p{--c:var(--ok);position:relative;display:grid;grid-template-columns:46px minmax(0,1fr);gap:3px 9px;align-items:center;width:100%;margin:0;padding:7px 8px 7px 11px;border:0;border-radius:10px;background:var(--bg-2);box-shadow:inset 3px 0 0 var(--c);font:inherit;text-align:left;color:var(--ink);cursor:pointer;scroll-margin:40px 0 8px;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-p:hover{background:var(--bg-3)}#mesa .pt-p.no{--c:var(--acc-ink)}#mesa .pt-p.es{--c:var(--st-aprobar)}#mesa .pt-p.si{--c:var(--line-strong)}#mesa .pt-p.pa{--c:var(--red);background:var(--red-soft)}
#mesa .pt-pf{display:grid;place-items:center;width:46px;height:58px;overflow:hidden;border-radius:7px;background:var(--bg-3);color:var(--mute)}#mesa .pt-pf img{width:100%;height:100%;object-fit:cover}#mesa .pt-pf svg{width:18px;height:18px}
#mesa .pt-px{min-width:0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 4px;align-items:center;line-height:1.25}#mesa .pt-px b{font-size:14px;font-weight:800;white-space:nowrap}
#mesa .pt-px small{grid-column:1/-1;font-size:12.5px;color:var(--ink-2);overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
#mesa .pt-pa{display:flex}#mesa .pt-pa .pp-ava{width:20px;height:20px;font-size:8px}#mesa .pt-pa .pp-ava+.pp-ava{margin-left:-6px}
#mesa .pt-po{grid-column:1/-1;font-size:12.5px;font-weight:600;line-height:1.35;color:var(--acc-ink)}#mesa .pt-p.pa .pt-po{color:var(--red)}
#mesa .pt-p.es .pt-po{color:color-mix(in srgb,var(--st-aprobar) 50%,var(--ink))}
#mesa .pt-p.si{background:none;box-shadow:inset 3px 0 0 var(--c),inset 0 0 0 1px var(--line)}#mesa .pt-p.si:hover{background:var(--bg-2)}#mesa .pt-p.si .pt-pf{opacity:.6}#mesa .pt-p.si :is(b,small,.pt-po){font-weight:400;color:var(--mute)}
#mesa .pt-vn{margin:26px 0 0;text-align:center;font-size:14px;color:var(--mute)}
#mesa .pt-vl{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:6px 19px;min-height:24px;margin:12px 0 0;font-size:13px;color:var(--mute)}#mesa .pt-vl span{display:inline-flex;align-items:center;gap:7px}
#mesa .pt-vl i{box-sizing:border-box;width:16px;height:9px;border-radius:3px;background:var(--ok)}#mesa .pt-vl .es{background:var(--st-aprobar)}#mesa .pt-vl .no{background:none;border:1.6px solid var(--acc-ink)}#mesa .pt-vl .si{background:none;border:1.6px solid var(--line-strong)}
#mesa .pt-vs{display:inline-flex;align-items:center;gap:6px;margin:-4px -8px -4px auto;padding:4px 8px;border:0;border-radius:var(--r-pill);background:none;font-size:13.5px;font-weight:600;color:var(--acc-ink);cursor:pointer;transition:background var(--d1) var(--ease)}#mesa .pt-vs:hover{background:var(--bg-2)}#mesa .pt-vs svg{width:15px;height:15px}
#mesa :is(.pt-vi,.pt-vx,.pt-vf button):active{transform:scale(.96)}#mesa .pt-p:active{transform:scale(.985)}
#mesa :is(.pt-vi,.pt-vx,.pt-vf button,.pt-vs,.pt-p):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
@container (max-width:1240px){#mesa .pt-v7{gap:9px}#mesa .pt-p{grid-template-columns:36px minmax(0,1fr);gap:3px 7px;padding:7px 6px 7px 9px}#mesa .pt-pf{width:36px;height:46px}
#mesa .pt-pa{position:absolute;top:4px;left:7px}#mesa .pt-pa .pp-ava{width:18px;height:18px;font-size:7.5px;box-shadow:0 0 0 2px var(--bg-2)}}
/* estrecha: los días, uno debajo de otro, y sus cosas en fila */
@container (max-width:880px){#mesa .pt-v7{grid-template-columns:minmax(0,1fr);gap:16px}#mesa .pt-vd{grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}#mesa .pt-vd h3{grid-column:1/-1}#mesa .pt-p{grid-template-columns:46px minmax(0,1fr);gap:3px 9px}#mesa .pt-pf{width:46px;height:58px}#mesa .pt-pa{position:static}#mesa .pt-pa .pp-ava{width:20px;height:20px;font-size:8px;box-shadow:none}}
@media (max-width:720px){#mesa .pt-ven{padding:12px}#mesa .pt-v{padding:16px 16px;border-radius:18px}}
@media (prefers-reduced-motion:reduce){#mesa .pt-t,#mesa .pt-sel svg{transition:none}#mesa .pt-t.abre:active:not(:has(.pt-o:active)),#mesa :is(button.pt-pil,.pt-sel,.pt-o):active{transform:none}#mesa .pt-glo,#mesa .pt-glo.arriba{transform:none;transition:opacity .12s linear}#mesa .pt-glo .rcol>div{transition:none!important}}
`;

  // ---------- engancharse ----------
  const repintar = () => { const p = M.personal && M.personal._p; if (p && p.st.on) p.piezasPintar(); };
  function montar() {
    if (!D.getElementById('mesa-pt-css')) { const s = D.createElement('style'); s.id = 'mesa-pt-css'; s.textContent = CSS; D.head.append(s); if (I().anchura.hojas) I().anchura.hojas(); }
    P().EXT.portada = { html, avisos, clic, tras, cerrar: () => { cerrar(false, true); venCerrar(false, true); }, ventana, venAbrir, venCerrar, globo: { abrir, cerrar, abierto: () => !!G } };
    I().cob.leer().catch(() => {}).then(() => { cobLeidos = true; repintar(); });
    D.addEventListener('mesa-finanzas', repintar);   // Finanzas dice lo que sabe hacer, o deja de estar
    repintar();
  }
  M.portada = { version: VERSION, _r: cuentas, _falta: falta, datos: () => datos(P().calcular(P().D)) };
  (function esperar() { if (M.personal && M.personal._p && I() && I().cob && I().anchura) montar(); else setTimeout(esperar, 60); })();
  (window.MESA_CARGA = window.MESA_CARGA || {}).portada = 'ok';   // D-115
})();
