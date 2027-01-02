// portada.js · 1.9 · las cuatro tarjetas de arriba del inicio: Hoy, Falta programar, Esperando al cliente y Por cobrar, las ventanas que abren
// y Avisos (encargo «Inicio de la Mesa», D-906 a D-944), «Tu día» (D-964 a D-974) y el menú del + de la barra (D-976 a D-980). Solo en el Mac (index.html). Se carga en async y se engancha a personal.js con EXT.portada: ella guarda su sitio
// desde el primer dibujo y aquí se pinta lo de dentro. Si no llega, el resto de la página sale igual (vigia.js, personal.js `cabeza`).
//
// Qué es un aviso, qué falta y de quién es algo lo dice personal.js (`cosas`, `estadoPub`, `ve`) y, los cobros, el núcleo: aquí se agrupa y
// se cuenta, una sola vez para todos. Esas cuentas reciben datos y devuelven el resultado, sin `document` ni guardar nada: MESA.portada._r
(function () {
  'use strict';
  const VERSION = '1.12', M = window.MESA, D = document;   // 1.12: a window you confirm goes into the button he pressed, which becomes its tick (D-1202 to D-1206). 1.11: a tick is drawn when a charge or an overdue thing is marked, and «Copiar recordatorio» says so in itself (D-1194, D-1197)
  if (!M || D.documentElement.hasAttribute('data-movil')) return;
  const I = () => M._in, P = () => M.personal._p;

  // ---------- las cuentas ----------
  // `d`: { hoy, man, items, pubs, hs, hechas, mas(día, n), ve(ids), contestado(x), pide(x), espera(x) }. `items`, todo lo de `cosas`, sin periodo; `pubs`,
  // todas las publicaciones, también lo publicado y lo cancelado, con su estado puesto (`estadoPub`). Lo que es
  // una cosa (una tarea, una sesión, una reunión o un entregable de campaña; nunca una publicación) lleva además `pers`, `ult` y `txt`
  const COSA = { tarea: 1, sesion: 1, centrega: 1 };
  const enDias = (dia, d, dias) => dia >= d.hoy && dia <= d.mas(d.hoy, dias - 1);
  // las historias de esos días: un cliente y un día, una sola cosa. n: cuántas; sin: sin programar; vac: de esas, sin diseñar
  const historias = (d, en) => {
    const m = new Map();
    for (const s of d.hs) if (s.dia && en(s.dia) && d.ve([s.client])) { const k = s.client + '|' + s.dia, g = m.get(k) || { tipo: 'historias', clientes: [s.client], B: s.B, dia: s.dia, n: 0, sin: 0, vac: 0, ult: 0 }; g.n++; g.ult = Math.max(g.ult, s.ts || Infinity); if (!s.prog) { g.sin++; if (s.vac) g.vac++; } m.set(k, g); }
    return [...m.values()];
  };
  const pideCambios = (d, x) => x.tipo === 'post' && x.cat !== 'pasado' && (x.e === 'noaprobado' || (x.e === 'aprobar' && d.pide(x)));
  const cuentas = {
    historias, pide: pideCambios,   // y las usa el buscador (buscador.js, D-983)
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
    // a las que el cliente pide cambios: en «No aprobado», o recién pedidos en su web y la Mesa aún la tiene «En revisión» (D-926)
    piden: d => d.items.filter(x => pideCambios(d, x)),
    // ---- inicio-mesa · lote 5 ----
    // Avisos (D-930 a D-934): cada cosa en un solo grupo. p, se ha pasado; h, hoy, con lo que ha dicho un cliente delante; m, mañana; r, más
    // adelante (hasta seis días más: lo que falta por programar, sesiones, reuniones y campañas); s, sin prisa, que no cuenta. f: todo lo que
    // falta por programar, lo mismo que la tarjeta. Las tareas, no; lo que espera al cliente, solo si sale hoy o mañana: lo demás, en su ventana
    avisos(d) {
      const fin = d.mas(d.hoy, 6), g = { p: [], h: [], m: [], r: [], s: [] }, dicho = [];
      for (const x of d.items) {
        if (x.hecha || x.tipo === 'tarea') continue;
        if (x.cat === 'pasado') { g.p.push(x); continue; }
        if (x.tipo === 'acuerdo') { g.s.push(x); continue; }
        if (x.tipo === 'cobro' || x.tipo === 'entrega' || x.tipo === 'sentrega' || (x.tipo === 'centrega' && x.cat === 'espera')) continue;   // lo que vence y aún no ha vencido, en su tarjeta o en su sitio
        if (x.tipo === 'post' && (pideCambios(d, x) || d.contestado(x))) { dicho.push(x); continue; }
        if (x.dia <= d.hoy) g.h.push(x); else if (x.dia === d.man) g.m.push(x);
        else if (x.dia <= fin && !(x.tipo === 'post' && (x.e === 'programado' || x.e === 'aprobar'))) g.r.push(x);
      }
      for (const x of historias(d, dia => dia === d.hoy || dia === d.man)) if (!x.sin && !(x.ult <= d.ahora)) g[x.dia === d.hoy ? 'h' : 'm'].push(x);   // las ya programadas del todo: `cosas` solo da los días en que falta alguna. Cuando ha salido la última, se va, como una publicación
      g.h.unshift(...dicho); if (d.informe) g.s.push(d.informe);
      return { ...g, f: cuentas.faltan(d, 7) };
    },
    // las historias de un cliente en varios días, en una fila, donde va su primer día: { dia, a (el último), dias, n, sin }
    junta(l) {
      const m = new Map(), o = [];
      for (const x of l) {
        if (x.tipo !== 'historias') { o.push(x); continue; }
        const c = x.clientes[0], y = m.get(c); if (!y) { m.set(c, { ...x, a: x.dia, dias: 1 }); o.push(m.get(c)); continue; }
        y.dias++; y.n += x.n; y.sin += x.sin; if (x.dia > y.a) y.a = x.dia;
      }
      return o;
    },
    // ---- /inicio-mesa · lote 5 ----
    // cada cliente una vez, con los días de lo que más lleva esperando (null, aún no la tiene): el que más, primero
    porCliente(d, l) {
      const m = new Map();
      for (const x of l) { const n = d.espera(x); for (const c of x.clientes) { const y = m.get(c); if (y === undefined || (n != null && (y == null || n > y))) m.set(c, n); } }
      return [...m].map(([id, dias]) => ({ id, dias })).sort((a, b) => (b.dias == null ? -1 : b.dias) - (a.dias == null ? -1 : a.dias));
    },
    // ---- inicio-mesa · lote 9 ----
    // Tu día (D-966). `l`: [{ dia, u (su último día), hora, ya (hecha, y ya no recién marcada: esa sigue en su sitio), c (cuándo se creó) }]. Lo de ese día, también lo que empezó antes y sigue: `h`, su hora,
    // solo el primer día. Por hora; lo que no tiene, al final, y lo hecho detrás
    delDia: (l, dia) => l.filter(x => x.dia && x.dia <= dia && x.u >= dia).map(x => ({ ...x, h: x.dia === dia ? x.hora || '' : '' }))
      .sort((a, b) => (a.h || '99').localeCompare(b.h || '99') || (a.h ? 0 : !!a.ya - !!b.ya) || String(a.c || '').localeCompare(String(b.c || ''))),
    // hoy, alrededor de la raya: encima, lo hecho sin hora y lo que ya ha empezado; debajo, lo que queda
    conRaya(l, hoy, ahora) {
      const t = cuentas.delDia(l, hoy), fue = x => (x.h ? x.h < ahora || (x.h === ahora && !!x.ya) : !!x.ya), a = t.filter(fue);
      return { antes: [...a.filter(x => !x.h), ...a.filter(x => x.h)], quedan: t.filter(x => !fue(x)) };
    },
    // de un tramo, por días: [{ dia, l }], solo los que tienen algo; lo de varios días, en cada uno
    porDias(l, d0, d1, mas) {
      const m = new Map();
      for (const x of l) if (x.dia) for (let d = x.dia > d0 ? x.dia : d0, u = x.u < d1 ? x.u : d1; d <= u; d = mas(d, 1)) m.set(d, [...(m.get(d) || []), x]);
      return [...m.keys()].sort().map(dia => ({ dia, l: cuentas.delDia(m.get(dia), dia) }));
    },
    // ---- /inicio-mesa · lote 9 ----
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
      hoy, ahora: X.ahora(), man: R.man, items: R.entero().map(cosa).sort((a, b) => a.ts - b.ts), pubs: R.pubs, hs: R.hs, hechas, informe: R.items.find(x => x.tipo === 'informe') || null, mas: p.addD, ve: ids => p.ve(ids, 'pub'),
      contestado: x => !!(M.web && M.web.contestado && x.clientes.some(c => M.web.contestado(c, x.s.id))),
      pide: x => !!(M.web && M.web.pide && x.clientes.some(c => M.web.pide(c, x.s.id))),   // en una colaboración, cualquiera de los dos
      tiene: x => (x.tipo === 'post' ? X.espera.tiene(x.clientes, x.s.id, x.copias) || VUELVE.get(idEsp(x)) || null : null),   // desde cuándo la tiene el cliente por aprobar; null, aún no la tiene (D-923)
      espera: x => { const t = d.tiene(x); return t ? Math.max(0, p.difD(X.localDay(t), hoy)) : null; }
    };
    hecho.set(R, d); return d;
  }

  // ---------- las tarjetas ----------
  const esc = s => P().esc(s), eur = n => String(I().cob.eur(n)).replace(/^\d{4}(?!\d)/, t => t[0] + '.' + t.slice(1)),   // «2.250 €», como lo aprobado (el núcleo deja «2250 €»)
    pl = (n, uno, dos) => `${n} ${n === 1 ? uno : dos}`, nombre = id => (P().cliDe(id) || { name: '' }).name || '';
  const DE = [['todo', 'Todo'], ['trab', 'Trabajo'], ['pers', 'Personal']], INI = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  // `abre`: qué hace al pulsarla, en cualquier sitio de la tarjeta; su título es el botón de verdad (el teclado y VoiceOver)
  const tarjeta = (k, t, der, cuerpo, { abre = '', ayuda = '', ventana = false } = {}) => `<section class="pt-t${abre ? ' abre' : ''}" data-t="${k}"${abre ? ` data-pp="${abre}"` : ''}><div class="pt-h"><h2${abre ? '' : ' tabindex="-1"'}>${abre ? `<button type="button" class="pt-abre" data-pp="${abre}" data-k="b"${ventana ? ' aria-haspopup="dialog"' : ''} title="${ayuda}">${t}</button>` : t}</h2>${der || ''}</div>${cuerpo}</section>`;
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
    const p = P(), d = datos(R), l = cuentas.esperan(d), cl = cuentas.porCliente(d, l), caben = cl.length > 3 ? 2 : 3;   // con más de tres clientes, dos con su nombre y los demás con su foto: la tarjeta no crece
    const txt = c => `${nombre(c.id)}${c.dias == null ? '' : c.dias ? `, ${pl(c.dias, 'día', 'días')}` : ', hoy'}`;
    return tarjeta('esp', 'Esperando al cliente', '', (l.length ? cifra(l.length, 'sin visto bueno') : cifra('Nada', 'por aprobar'))
      + `<div class="pt-q">${cl.map((c, i) => `<span data-c="${esc(c.id)}" title="${esc(txt(c))}">${p.avatar(c.id, 'xs')}${i < caben ? `<span>${esc(txt(c))}</span>` : `<span class="pt-voz">${esc(txt(c))}</span>`}</span>`).join('')}</div>`,
    l.length || cuentas.piden(d).length ? { abre: 'pt-esp', ventana: true, ayuda: 'Ver lo que espera' } : {});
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
  // cada una por su lado: la rejilla de la página (personal.js, `pagina`) las pone en su columna
  const tarjetas = R => ({ hoy: hoyHTML(R), prog: progHTML(R), esp: espHTML(R), cob: cobHTML(R), dia: diaHTML(R) });

  // ---------- el globo de un filtro, con una rueda ----------
  // Cuelga de su botón, dentro de #mesa y fuera de la página: un dato que llega la vuelve a dibujar y él sigue abierto y donde iba. Girar
  // elige en el momento; pulsar una opción, Intro, Esc o un clic fuera, lo cierran con lo que se ve en el centro.
  //   { de, ancla: () => el botón, nombre, opciones, valor, alMover(v), alCerrar() }
  // Uno con más cosas dentro (D-942): { de, ancla, nombre, clase, izq (se alinea por la izquierda), armar(pop) → dónde va el foco, poner(): lo de
  // ahora, tras cada dibujo de la página, tecla(e) → si era suya, alCerrar(), borde() → de quién es esa izquierda, si no la de su botón }. Ese no se cierra al pulsar dentro, y el tabulador da la vuelta
  // Y, si hace falta (D-956): sep (a cuánto queda), tabs() → por dónde pasa el tabulador, vuelve() → dónde va el foco al cerrar, esc() → si Esc era de algo de dentro, antes(): a punto de irse, aún en la página, alIrse(): si se va muda, en vez de alCerrar
  let G = null;
  function colocar() {
    if (!G) return; const n = G.o.ancla(), A = I().anchura; if (!n) return cerrar();
    const r = n.getBoundingClientRect(), iz = ((G.o.borde && G.o.borde()) || n).getBoundingClientRect().left, w = G.pop.offsetWidth, h = G.pop.offsetHeight, s = G.o.sep || 6, vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8, sobre = r.bottom + s + h > vh - m && r.top - s - h >= m;
    G.pop.style.left = Math.round(Math.max(A.barra() + m, Math.min(G.o.izq ? iz : r.right - w, vw - m - w))) + 'px';
    G.pop.style.top = Math.round(sobre ? r.top - s - h : G.o.sep ? Math.max(m, Math.min(r.bottom + s, vh - m - h)) : r.bottom + s) + 'px'; G.pop.classList.toggle('arriba', sobre);
  }
  const elige = v => { if (!G || v == null || v === G.v) return; G.v = v; G.o.alMover(v); };
  const fuera = e => { if (G && !G.pop.contains(e.target) && !(G.o.ancla() || D.createElement('i')).contains(e.target) && !(G.o.tabs && e.target.closest && e.target.closest('.mx-pop'))) cerrar(); };
  const mueve = e => { if (G && !(e && e.target && e.target.nodeType === 1 && G.pop.contains(e.target))) colocar(); };
  const alMarco = () => setTimeout(() => { if (G && D.activeElement && D.activeElement.tagName === 'IFRAME') cerrar(); }, 0);   // un clic en la barra de Finanzas: esta página no lo ve
  function tecla(e) {
    if (!G) return; const c = G.c, k = e.key;
    if (G.o.armar) {
      const cede = (M.controles && M.controles.abierto && M.controles.abierto()) || I().root().querySelector('.lock'); if (cede) return;
      if (k === 'Escape' && !e.isComposing) { if (!(G.o.esc && G.o.esc())) cerrar(true); }
      else if (k === 'Tab') { const l = G.o.tabs ? G.o.tabs() : [...G.pop.querySelectorAll('button:not([disabled]),input,[tabindex="0"]')], i = l.indexOf(D.activeElement); if (l.length) l[(i + (e.shiftKey ? l.length - 1 : 1) + (i < 0 && e.shiftKey ? 1 : 0)) % l.length].focus(); }
      else if (!(G.o.tecla && G.o.tecla(e))) return;
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (k === 'Escape' || k === 'Enter' || k === ' ' || k === 'Tab') cerrar(true);
    else if (c && (k === 'ArrowDown' || k === 'ArrowUp')) c.mover(k === 'ArrowDown' ? 1 : -1);
    else if (c && (k === 'Home' || k === 'End')) c.ir(k === 'Home' ? 0 : c.opciones().length - 1);
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  function abrir(o) {
    cerrar(); const root = I().root && I().root(); if (!root || root.classList.contains('client')) return false;
    const pop = D.createElement('div'), RC = window.RuedaComun; pop.className = 'pt-glo' + (o.clase ? ' ' + o.clase : ''); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', o.nombre);
    pop.innerHTML = o.armar ? '' : RC ? '<span class="pt-gb" aria-hidden="true"></span>' : '<p class="pt-no">No se ha cargado la lista. Recarga la Mesa.</p>';
    root.append(pop); const g = G = { pop, o, de: o.de, v: o.valor, c: null, ya: false };
    if (o.armar) g.foco = o.armar(pop);
    else if (RC) {
      const c = g.c = RC.columna({ nombre: o.nombre, opciones: o.opciones, valor: o.valor, alMover: () => { if (G === g && g.ya) elige(c.visto()); }, quieto: () => P().pocoMov() });
      pop.append(c.el); c.colocar(o.valor); g.ya = true;
      pop.addEventListener('click', e => { const s = e.target.closest('[data-i]'); if (s && G === g) { g.toca = c.opciones()[+s.dataset.i].v; cerrar(true); } });
    }
    colocar(); pop.getBoundingClientRect(); pop.classList.add('on');
    D.addEventListener('pointerdown', fuera, true); D.addEventListener('scroll', mueve, true); window.addEventListener('resize', mueve); window.addEventListener('blur', alMarco); window.addEventListener('keydown', tecla, true);
    const f = g.foco || (g.c && g.c.el); if (f) f.focus({ preventScroll: true });
    return true;
  }
  // foco: vuelve a su botón. mudo: la página se va, y no hay nada que elegir
  function cerrar(foco, mudo) {
    const g = G; if (!g) return;
    if (!mudo && g.o.antes) g.o.antes();
    if (!mudo) elige(g.toca !== undefined ? g.toca : g.c ? g.c.valor() : null);   // parada a medias, la que se ve
    G = null; g.pop.remove();
    D.removeEventListener('pointerdown', fuera, true); D.removeEventListener('scroll', mueve, true); window.removeEventListener('resize', mueve); window.removeEventListener('blur', alMarco); window.removeEventListener('keydown', tecla, true);
    if (mudo) { if (g.o.alIrse) g.o.alIrse(); } else if (g.o.alCerrar) g.o.alCerrar();
    const n = foco && !mudo && (g.o.vuelve ? g.o.vuelve() : g.o.ancla()); if (n) n.focus({ preventScroll: true });
  }
  // ---------- lo que cambia en las tarjetas se ve cambiar (D-1111) ----------
  // La página se dibuja entera en su sitio con cada dato; VISTO guarda la cifra y la barra de cada tarjeta. Si cambian justo después de que él haga
  // algo, ruedan solo los dígitos que cambian y la barra crece en medio segundo; lo que llega de otro aparato, al momento. Un dibujo a mitad
  // las devuelve a su sitio y siguen por donde iban
  const VISTO = new Map(), nums = s => /\d/.test(s), CIFRA = 280, BARRA = 500;
  const tramosDe = b => (b ? [...b.children].filter(x => !x.hasAttribute('data-va')).map(x => [x.className, parseFloat(x.style.flexGrow) || 1]) : []);
  function mueveTarjetas(enInicio) {
    const mv = I().mueve, pag = P().page; if (!enInicio || !pag || !mv) { VISTO.clear(); return; }
    const ya = performance.now(), vale = mv.si() && mv.hace() < 2500;
    for (const t of pag.querySelectorAll('.pt-t[data-t]')) {
      const k = t.dataset.t, n = t.querySelector('.pt-n'), b = t.querySelector('.pt-b'), cf = n ? n.textContent : '', tr = tramosDe(b), st = k === 'hoy' ? P().st.hq : '', v = VISTO.get(k);
      if (!v || v.st !== st) { VISTO.set(k, { st, cf, tr }); continue; }
      if (cf !== v.cf) { v.cfA = vale && n && v.cf ? { de: v.cf, t: ya } : null; v.cf = cf; }
      if (JSON.stringify(tr) !== JSON.stringify(v.tr)) { v.trA = vale && b && v.tr.length ? { de: v.tr, t: ya } : null; v.tr = tr; }
      if (v.cfA && ya - v.cfA.t < CIFRA) gira(n, v.cfA.de, cf, ya - v.cfA.t); else v.cfA = null;
      if (v.trA && ya - v.trA.t < BARRA) crece(b, v.trA.de, tr, ya - v.trA.t); else v.trA = null;
    }
  }
  function gira(n, de, a, va) {
    const mv = I().mueve, pon = an => { if (an && va > 1) an.currentTime = va; return an; };
    if (mv.poco()) { pon(mv.anima(n, { opacity: 0 }, { opacity: 1 }, 200)); return; }
    const porDig = nums(de) && nums(a), A = porDig ? [...a] : [a], D0 = porDig ? [...de] : [de]; while (D0.length < A.length) D0.unshift('');
    const sobra = D0.splice(0, D0.length - A.length).join('');   // lo que tenía de más por la izquierda, con el primero
    if (sobra) D0[0] = sobra + D0[0];
    n.innerHTML = A.map((c, i) => (c === D0[i] ? esc(c) : `<span class="pt-g" data-o="${esc(D0[i])}"><span>${esc(c)}</span></span>`)).join('');
    let u = null; n.querySelectorAll('.pt-g').forEach(g => { u = pon(mv.anima(g.firstChild, { transform: 'translateY(90%)', opacity: 0 }, { transform: 'none', opacity: 1 }, CIFRA)) || u; pon(g.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-90%)', opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards', pseudoElement: '::after' })); });
    mv.luego(u, () => { if (n.isConnected && n.querySelector('.pt-g') && n.textContent === a) n.textContent = a; });
  }
  function crece(b, de, a, va) {
    const mv = I().mueve, hijos = [...b.children].filter(x => !x.hasAttribute('data-va')); if (mv.poco()) return;
    const pon = an => { if (an && va > 1) an.currentTime = va; return an; }, mismo = (x, y) => x[0] === y[0];
    if (!b.querySelector('[style*="flex-grow"]') && de.every(x => x[1] === 1)) {   // una rayita por cosa: las que se han hecho se llenan
      if (de.length !== a.length) return; const s = getComputedStyle(b), gris = s.getPropertyValue('--bg-3').trim(), ok = s.getPropertyValue('--ok').trim();
      hijos.forEach((x, i) => { if (mismo(de[i], a[i])) return; const w = x.offsetWidth, hecha = a[i][0] === 'ok'; pon(mv.anima(x, { boxShadow: `inset ${hecha ? -w : w}px 0 0 0 ${hecha ? gris : ok}` }, { boxShadow: `inset 0 0 0 0 ${hecha ? gris : ok}` }, BARRA, mv.EM)); });
      return;
    }
    const dv = new Map(de); hijos.forEach((x, i) => pon(mv.anima(x, { flexGrow: dv.get(a[i][0]) || 0 }, { flexGrow: a[i][1] }, BARRA, mv.EM)));   // un trozo por clase: cada uno de lo que era a lo que es
    b.querySelectorAll('[data-va]').forEach(x => x.remove());
    for (const [c, g] of de) if (!a.some(x => x[0] === c)) { const x = document.createElement('i'); x.className = c; x.setAttribute('data-va', ''); x.style.flexGrow = 0; const an = mv.anima(x, { flexGrow: g }, { flexGrow: 0 }, BARRA, mv.EM); b.insertBefore(x, c === 'ok' ? b.firstChild : c === 're' ? b.querySelector('i:not([class])') : null); pon(an); mv.luego(an, () => { if (x.hasAttribute('data-va')) x.remove(); }); }   // un dibujo a mitad puede haberlo vuelto un trozo de verdad: ese se queda
  }
  const tras = enInicio => { mueveTarjetas(enInicio); trasDia(enInicio); if (G) { if (enInicio && G.o.ancla()) { if (G.o.poner) G.o.poner(); colocar(); } else cerrar(false, true); } if (V) { if (enInicio) fotos(); else venCerrar(false, true); } };

  // ---------- la ventana encima (D-916) ----------
  // La de una tarjeta: sale de ella y vuelve a ella. Va en el html de la página (`ventana`, que pide personal.js), así que un dato que llega la
  // vuelve a dibujar en su sitio, abierta y donde iba. Una nueva es una entrada de VENTANAS, con el nombre (`data-t`) de su tarjeta:
  //   { nombre, de(o): lo suyo al abrirla (queda en V), html(R): cabecera y cuerpo, clic(k, el, e): sus `pt-v…`, fotos(R): ids de sus miniaturas,
  //     sale(): de dónde sale y a dónde vuelve el foco, si no es de su tarjeta; encima: se abre sobre la que haya, que sigue debajo (D-943) }
  // V = { k, bajo (la de debajo), R (lo último dibujado), …lo suyo }: la de arriba. Se abre con venAbrir(k, o) y se cierra con venCerrar(foco, mudo); un `pt-v…`
  // nuevo se apunta en solomira.js
  let V = null; const pedidas = new Set();
  const venEl = () => (P().page ? [...P().page.querySelectorAll('.pt-ven:not(.pt-sale)')].pop() : null) || null;
  const abierta = k => { for (let v = V; v; v = v.bajo) if (v.k === k) return true; return false; };
  function ventana(R) {
    const l = [], arriba = V; for (let v = V; v; v = v.bajo) l.unshift(v);
    try { return l.map(v => { V = v; v.R = R; return `<div class="pt-ven" data-k="ven-${v.k}"${v === arriba ? '' : ' inert'}><div class="pt-fon" data-pp="pt-vcer" data-k="fondo"></div><section class="pt-v" data-t="${v.k}" role="dialog" aria-modal="true" aria-label="${VENTANAS[v.k].nombre}" tabindex="-1">${VENTANAS[v.k].html(R)}</section></div>`; }).join(''); } finally { V = arriba; }
  }
  // su cabecera: el título, con ‹ y › si se recorre por fechas (doble clic en él, vuelve a hoy), y cerrar
  const venX = () => `<button type="button" class="pt-vx" data-pp="pt-vcer" data-k="x" aria-label="Cerrar" title="Cerrar">${P().ICO.x}</button>`;
  const venCab = (t, por, mas = '') => `<header class="pt-vh">${por ? `<button type="button" class="pt-vi" data-pp="pt-vnav" data-n="-1" aria-label="${por} anterior" title="${por} anterior">${P().ICO.der}</button><h2 data-pp="pt-vhoy" tabindex="0" aria-live="polite" title="Doble clic o Intro: volver a hoy">${t}</h2><button type="button" class="pt-vi" data-pp="pt-vnav" data-n="1" aria-label="${por} siguiente" title="${por} siguiente">${P().ICO.der}</button>` : `<h2>${t}</h2>`}${mas}${venX()}</header>`;
  // de dónde sale: un poco hacia su tarjeta
  const suSitio = k => (VENTANAS[k].sale ? VENTANAS[k].sale() : enPag(`.pt-t[data-t="${k}"]`));
  const haciaSu = (v, k) => { const t = suSitio(k); if (!t) return ''; const a = t.getBoundingClientRect(), b = v.getBoundingClientRect(); return `translate(${Math.round((a.left + a.width / 2 - b.left - b.width / 2) * .12)}px,${Math.round((a.top + a.height / 2 - b.top - b.height / 2) * .12)}px) `; };
  function venEntra(el) {
    const v = el.querySelector('.pt-v'), quieto = P().pocoMov(); if (!v.animate) return;
    el.querySelector('.pt-fon').animate([{ opacity: 0 }, { opacity: 1 }], 180);
    v.animate(quieto ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: haciaSu(v, V.k) + 'scale(.95)', opacity: 0 }, { opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }], quieto ? 120 : { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.then(() => { if (G) colocar(); }, () => {});   // un filtro abierto mientras llegaba, a su sitio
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
  function venAbrir(k, o) {
    const p = P(), root = I().root(); if (!VENTANAS[k] || !p.st.on || !p.page || root.classList.contains('client') || abierta(k)) return false;
    cerrar(false, true); p.page.querySelectorAll('.pt-sale').forEach(n => n.remove()); pedidas.clear();
    if (!V) window.addEventListener('keydown', venTecla, true);
    V = { k, bajo: (VENTANAS[k].encima && V) || null, ...(VENTANAS[k].de ? VENTANAS[k].de(o || {}) : {}) }; p.cerrada(); p.pintar();
    const el = venEl(); if (!el) { venCerrar(false, true); return false; }
    el.querySelector('.pt-v').focus({ preventScroll: true }); venEntra(el); return true;
  }
  // Cierra la de arriba. foco: vuelve al título de su tarjeta, o a donde se abrió. mudo: la página se va, o ya se ha dibujado sin ella: todas
  function venCerrar(foco, mudo) {
    if (!V) return; const { k, bajo } = V, el = venEl(), sale = !mudo && el ? venSale(el, k) : null;
    V = mudo ? null : bajo; if (!V) window.removeEventListener('keydown', venTecla, true);
    if (mudo) { if (P().page) P().page.querySelectorAll('.pt-ven').forEach(n => n.remove()); return; }
    P().cerrada(); P().pintar(); if (sale) sale(); if (!foco) return;
    const s = suSitio(k), t = s && s.matches('.pt-t') ? s.querySelector('h2 button') || s.querySelector('h2') : s || (V && venEl() && venEl().querySelector('.pt-v')); if (t) t.focus({ preventScroll: true });
  }
  // Esc la cierra y el tabulador no sale de ella. Lo que se abra encima (la rueda de un filtro, una tarjeta grande, un menú) y lo que se esté arrastrando tienen antes sus teclas
  function venTecla(e) {
    const el = venEl(), root = I().root(); if (!V || !el || G || P().CARD || P().st.arr || (M.controles && M.controles.abierto && M.controles.abierto()) || [...root.querySelectorAll('.cpmenu, .detail:not([hidden]), .pp-ov, .pp-dq, .dv:not([hidden]), .av-pop, .lock')].some(x => !x.closest('[data-visto]'))) return;
    if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopImmediatePropagation(); venCerrar(true); return; }
    if (e.key === 'Enter' && D.activeElement && D.activeElement.matches('[data-pp="trango"]')) { e.preventDefault(); if (V.k === 'tareas') { const s = P().st; if (s.vista === 'mes') s.tmes = 0; else s.tsem = 0; P().pintar(); } return; }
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
        p.pintar(); if (V.sem !== sem) { const b = venEl() && venEl().querySelector('.pt-vb'); if (b) b.scrollTop = 0; }
        if (!D.activeElement || D.activeElement === D.body) { const v = venEl() && venEl().querySelector('.pt-v'); if (v) v.focus({ preventScroll: true }); }   // «La semana siguiente» se va cuando no queda nada
      },
      fotos: R => cuentas.semana(datos(R), V.sem).map(x => x.x.s && (x.x.s.photos || [])[0])
    },
    // ---- inicio-mesa · lote 4 ----
    esp: {
      nombre: 'Esperando al cliente',
      de: () => { if (M.web && M.web.leerRespuestas) M.web.leerRespuestas(); return {}; },   // lo que han dicho, al día
      html(R) {
        const d = datos(R), l = porSalida(cuentas.esperan(d)), c = porSalida(cuentas.piden(d)), no = sinLeer();
        return venCab('Esperando al cliente') + `<div class="pt-vb" data-k="lista">${no ? `<p class="pt-en" role="status">${esc(no)}</p>` : ''}`
          + `<h3 class="pt-eg">Sin visto bueno <span>${l.length}</span></h3>${l.map(x => filaEspera(x, d)).join('') || '<p class="pt-ev">Nadie tiene nada por aprobar.</p>'}`
          + (c.length ? `<h3 class="pt-eg">Pide cambios <span>${c.length}</span></h3>${c.map(x => filaPide(x, d)).join('')}` : '') + '</div>';
      },
      clic(k, el, e) { if (k === 'pt-vcop') copiar(el); else if (k === 'pt-vapr') aprobar(el, e); },
      fotos: R => { const d = datos(R); return [...cuentas.esperan(d), ...cuentas.piden(d)].map(x => x.s && (x.s.photos || [])[0]); }
    },
    // ---- inicio-mesa · lote 6 ----
    // lo suyo (la semana o el mes, el campo y el filtro) está en el `st` de personal.js, que dibuja los días y «Sin fecha» (tareasHTML)
    tareas: {
      nombre: 'Tareas', sale: () => enPag('[data-pp="pt-tar"]'),
      de(o) { const s = P().st; s.vista = o.vista === 'mes' ? 'mes' : 'semana'; s.tsem = o.sem || 0; s.tmes = 0; return {}; },   // por hoy; desde Tu día, por la semana que se esté mirando
      html(R) {
        const p = P(), s = p.st; fLimpia();
        const z = p.tareasHTML(R, null, true), t = esc(May(p.tramoV(R.hoy).t)), n = retrasadas(datos(R)).length, por = s.vista === 'mes' ? 'Mes' : 'Semana', et = etiqueta();
        const seg = [['semana', 'Semana'], ['mes', 'Mes']].map(([v, x]) => `<button type="button" class="${s.vista === v ? 'on' : ''}" data-pp="tvista" data-v="${v}" aria-pressed="${s.vista === v}">${x}</button>`).join('');
        const ir = (d, x) => `<button type="button" class="pt-vi ${d < 0 ? 'pp-ant' : 'pp-sig'}" data-pp="tnav" data-d="${d}" data-n="${d}" aria-label="${por} ${x}" title="${por} ${x}">${p.ICO.der}</button>`;
        return `<header class="pt-vh pt-vht"><h2>Tareas</h2><div class="seg pt-vs2" role="group" aria-label="Por semana o por mes">${seg}</div>`
          + botonF('pt-vfil', 'pt-vfqx', 'filtro', et)
          + `<span class="pt-vnv">${ir(-1, 'anterior')}<b class="pp-rango" data-pp="trango" role="button" tabindex="0" aria-live="polite" title="Doble clic o Intro: volver a hoy">${t}</b>${ir(1, 'siguiente')}</span>${venX()}</header>`
          + `<div class="pt-vt">${z.nueva}${n ? `<button type="button" class="pt-vre" data-pp="pt-retr" title="Ver lo que se ha pasado"><b>Retrasadas</b> <span>${n}</span>${p.ICO.der}</button>` : ''}</div>`
          + `<div class="pt-vb pt-vtc" data-k="lista">${z.sin}<div class="pt-vdd">${z.cuerpo}</div></div>`;
      },
      clic(k) {
        if (k === 'pt-vfil') { if (G) cerrar(true); else filtroAbrir(); }
        else if (k === 'pt-vfqx') fuera1(false);
      }
    },
    retr: {
      nombre: 'Retrasadas', encima: true, de(o) { retrDia = o.todas ? 'todas' : !!o.dia; return {}; },   // de la línea de Tu día, con su filtro; de la pastilla de Hoy, con lo que mira ella; del buscador, todas (D-983)
      sale: () => enPag('.pt-v[data-t="tareas"] [data-pp="pt-retr"]') || (V ? null : retrDia ? enPag('.pt-dia [data-pp="pt-retr"]') || enPag('.pt-dia [data-pp="pt-tar"]') : enPag('.pt-t[data-t="hoy"] [data-pp="pt-retr"]') || enPag('.pt-t[data-t="hoy"]')),
      html(R) {
        const d = datos(R), l = retrasadas(d), n = l.filter(x => x.k).length;
        return venCab('Retrasadas', '', l.length > 1 ? `<span class="pt-rn">${l.length} sin hacer</span>` : '')
          + `<div class="pt-vb" data-k="lista">${l.map(x => filaRetr(x, d)).join('') || '<p class="pt-ev">No queda ninguna.</p>'}</div>`
          + (n > 1 ? `<footer class="pt-rp"><button type="button" class="pt-rt" data-pp="pt-rtod"${l.length > n ? ' title="Las de una campaña se cambian de una en una"' : ''}>Pasar las ${n} a hoy</button></footer>` : '');
      },
      clic(k, el, e) { if (/^pt-r/.test(k)) alRetr(k, el, e); }
    }
    // ---- /inicio-mesa · lote 6 ----
  };

  // ---------- la ventana «Esperando al cliente» (D-922 a D-927) ----------
  const porSalida = l => [...l].sort((a, b) => (a.ts || Date.parse(a.dia)) - (b.ts || Date.parse(b.dia)));
  // «sáb 19», y el mes si no es el de hoy
  const elDia = dia => `${DIA3[P().dow(dia)]} ${dia.slice(0, 7) === I().hoy().slice(0, 7) ? +dia.slice(8) : P().corto(dia)}`;
  const idEsp = x => (x.tipo === 'post' ? `${x.B.key}|${x.s.id}` : `${x.c.id}|${x.e.id}`), suNombre = x => (x.tipo === 'post' ? I().shortLabel(x.s.name, x.s.type) || x.s.type : x.e.nombre || 'Entregable');
  // si lo que han dicho los clientes no se ha podido leer, se dice: no es que nadie haya dicho nada (D-927)
  function sinLeer() {
    const w = M.web && M.web.lectura && M.web.estado && M.web.estado().proyecto ? M.web.lectura() : null; if (!w || !w.mal) return '';
    const X = I(), dia = w.at && X.localDay(new Date(w.at).toISOString()), hora = w.at && X.localTime(new Date(w.at).toISOString()), at = w.at ? ` Lo que ves es de ${dia === X.hoy() ? 'las' : `el ${elDia(dia)} a las`} ${hora}.` : '';
    return w.mal === 'mira' ? 'Lo que contestan los clientes lo lee la otra ventana de la Mesa.' : w.mal === 'sesion' ? 'No has entrado en la web de los clientes: aquí no se ve si han contestado.' : 'No se ha podido leer si los clientes han contestado.' + at;
  }
  function filaEsp(x, que, lineas, botones) {
    const f = x.tipo === 'post' && M.files[(x.s.photos || [])[0]], n = suNombre(x);
    return `<article class="pt-ef" data-k="ef-${esc(idEsp(x))}" data-id="${esc(idEsp(x))}"><span class="pt-pf">${f && f.thumbUrl ? `<img src="${f.thumbUrl}" alt="" loading="lazy" decoding="async">` : x.tipo === 'post' ? P().ICO.foto : P().ICO.campana}</span>`
      + `<div class="pt-ex"><h4>${esc(n)}</h4><p class="s">${esc(que)}</p>${lineas}</div><span class="pt-eb">${botones}</span></article>`;
  }
  const boton = (k, x, t, cls = 'btn2') => `<button type="button" class="${cls}" data-pp="${k}" data-id="${esc(idEsp(x))}" aria-label="${esc(`${t}: ${suNombre(x)}, ${x.clientes.map(nombre).join(' y ')}`)}">${t}</button>`;
  const abrirla = x => (x.tipo === 'post' ? boton('abrir', x, 'Abrir la publicación', 'btn').replace(' data-id=', ` data-key="${esc(x.B.key)}" data-slot="${esc(x.s.id)}" data-id=`) : boton('campana', x, 'Abrir la campaña', 'btn').replace(' data-id=', ` data-cmp="${esc(x.c.id)}" data-id=`));
  function filaEspera(x, d) {
    const p = P(), X = I(), pronto = x.dia < p.addD(d.hoy, 4) ? ' class="amb"' : '', quien = x.clientes.map(nombre).join(' × ');
    if (x.tipo !== 'post') return filaEsp(x, `${quien}, ${x.c.nombre || 'Campaña'}, para el ${elDia(x.dia)}`, `<p${pronto}>Entregable de una campaña</p>`, abrirla(x) + boton('pt-vapr', x, 'Marcar aprobada'));
    const t = d.tiene(x), n = d.espera(x), re = x.copias.map(s => s.esperaCliente).filter(e => e && e.v === 'aprobar' && e.recordado).map(e => e.recordado).sort().pop(), dr = re && X.localDay(re);
    const suya = x.clientes.map(c => ({ c, r: X.envDe(x.s, { client: c }) })), con = suya.filter(y => y.r && y.r.visible !== false && y.r.estado === 'por_aprobar');   // de una colaboración, quién la tiene si no la tienen los dos
    const desde = t ? `${con.length && con.length < suya.length ? con.map(y => nombre(y.c)).join(' y ') + ' lo tiene' : 'Lo tiene'} desde ${n ? `el ${elDia(X.localDay(t))}, ${pl(n, 'día', 'días')}` : 'hoy'}` : suya.some(y => y.r) ? 'En su web no sale por aprobar' : X.espera.leido() ? 'Aún no se la has enviado' : 'No se ha podido leer si se la has enviado';
    return filaEsp(x, `${quien}, sale el ${elDia(x.dia)}`, `<p${pronto}>${esc(desde)}</p>${t ? `<p class="s">${!dr ? 'Aún no se lo has recordado' : dr === d.hoy ? 'Se lo has recordado hoy' : `Se lo recordaste el ${elDia(dr)}`}</p>` : ''}`,
      (t ? boton('pt-vcop', x, 'Copiar recordatorio', 'btn').replace('>Copiar recordatorio<', '><span>Copiar recordatorio</span><') : abrirla(x)) + boton('pt-vapr', x, 'Marcar aprobada'));
  }
  // lo que escribe el cliente entra como texto. De una colaboración, lo último, y de quién es
  function filaPide(x, d) {
    const X = I(), p = P(), m = x.clientes.map(c => ({ c, m: M.web && M.web.motivo && M.web.motivo(c, x.s.id) })).filter(y => y.m).sort((a, b) => (a.m.hora < b.m.hora ? 1 : -1))[0];
    const cu = m && new Date(m.m.hora).toISOString(), dia = m && X.localDay(cu), va = m && `${dia === d.hoy ? 'hoy' : dia === p.addD(d.hoy, -1) ? 'ayer' : 'el ' + elDia(dia)} a las ${X.localTime(cu)}`, quien = m && x.clientes.length > 1 ? esc(nombre(m.c)) + ' ' : '';
    return filaEsp(x, `${x.clientes.map(nombre).join(' × ')}, sale el ${elDia(x.dia)}`,
      m && m.m.motivo ? `<p class="mot">«${esc(m.m.motivo)}»</p><p class="s">${quien ? quien + 'lo' : 'Lo'} escribió ${va}</p>` : m ? `<p class="s">${quien ? quien + 'los' : 'Los'} pidió ${va}, sin escribir nada</p>` : sinLeer() || !(M.web && M.web.lectura) ? '' : M.web.lectura().leyendo ? '<p class="s">Leyendo lo que ha escrito…</p>' : x.clientes.every(c => M.web.mirado(c, x.s.id)) ? '<p class="s">No ha escrito nada en su web</p>' : '', abrirla(x));
  }
  const laDe = id => { const d = datos(P().calcular(P().D)); return cuentas.esperan(d).find(x => idEsp(x) === id); };
  const avisa = (t, o) => { if (!I().root().classList.contains('client')) I().toast(t, o); };
  // Copiar no escribe a nadie: deja el texto en el portapapeles y apunta el día. El nombre, como lo ve el cliente en su web
  async function copiar(el) {
    const X = I(), x = laDe(el.dataset.id); if (!x || x.tipo !== 'post') return;
    const suyo = x.clientes.map(c => X.envDe(x.s, { client: c })).find(r => r && r.nombre), t = `Hola, tienes por aprobar «${suyo ? suyo.nombre : suNombre(x)}», que sale el ${elDia(x.dia)}. Lo ves en clientes.uribevisuals.studio. ¡Gracias!`;
    try { await navigator.clipboard.writeText(t); } catch (e) { avisa('No se ha podido copiar el recordatorio. Vuelve a intentarlo.', { key: 'pt-cop' }); return; }
    let n = 0; try { n = await X.espera.recordar(x.s.id); } catch (e) { /* se dice abajo */ }
    avisa(n ? `Copiado: «${t}»` : 'Copiado, pero no se ha podido apuntar que se lo has recordado.', { key: 'pt-cop', ms: 6000 }); await P().refrescar(); copiado(el.dataset.id);
  }
  // Su visto, delante del texto y ya pintada la fila (D-1197): el texto le deja el sitio y el botón mide lo mismo
  function copiado(id) {
    const b = enPag(`.pt-v [data-pp="pt-vcop"][data-id="${window.CSS.escape(id)}"]`), m = I().mueve; if (!b) return; const v = b.querySelector('.pt-cv'); if (v) v.remove();
    b.insertAdjacentHTML('afterbegin', `<i class="pt-cv" aria-hidden="true">${P().ICO.hecho}</i>`); b.classList.add('ya'); const y = b.firstChild;
    if (m && !m.tecla()) { m.boton.visto(y.firstChild); m.anima(b.lastElementChild, { transform: 'none' }, { transform: getComputedStyle(b.lastElementChild).transform }, 200); }
    setTimeout(() => { if (y.isConnected) { y.remove(); b.classList.remove('ya'); } }, 1800);
  }
  // un entregable de campaña, de un estado a otro: un paso del ⌘Z de la página, como en su campaña
  async function entregable(x, de, a) {
    const K = I().camp, r0 = K.get(x.c.id), antes = r0 && JSON.parse(JSON.stringify(r0)), suyo = r => ((r && r.entregables) || []).find(y => y.id === x.e.id); if (I().locked || !suyo(antes) || suyo(antes).estado !== de) return null;
    let n = null; try { n = await K.cambiar(x.c.id, r => { suyo(r).estado = a; return r; }); } catch (e) { return null; }
    if (n) await P().hacerCamp(x.c.id, antes, n); return n;
  }
  // Al aprobar una, la siguiente ocupa su sitio: un doble clic, o la tecla sin soltar, no la aprueban. Con el teclado, el foco va a la siguiente
  let tApr = -1e9; const APR = [], VAN = new Set(), VUELVE = new Map();                  // lo aprobado aquí, para ⌘Z: { n: su turno, volver }
  const SU_WEB = { red: 'En su web sigue por aprobar: sube con el próximo envío.', sesion: 'No has entrado en la web de los clientes: sube con el próximo envío.', cambios: 'Tiene más cambios sin enviar: su web cambia cuando se los envíes.', cliente: 'El cliente acaba de contestar en su web: míralo en su tablero.' };
  async function aprobar(el, e) {
    const ya = (e && e.detail > 1) || performance.now() - tApr < 700; tApr = performance.now(); if (ya || VAN.has(el.dataset.id)) return;   // VAN: las que aún se están guardando
    const id = el.dataset.id; VAN.add(id); const c = I().confirma(el, { e }); try { await aprobarla(id, c); } finally { VAN.delete(id); if (c) c.suelta(); }
  }
  async function aprobarla(id, c) {   // c: what he confirms (D-1204)
    const siguen = () => (venEl() ? venEl().querySelectorAll('.pt-ef') : []);
    const p = P(), X = I(), x = laDe(id); if (!x) return; const t0 = datos(p.calcular(p.D)).tiene(x);   // desde cuándo la tenía: al deshacer, mientras su web vuelve, sigue diciéndolo (VUELVE)
    const filas = [...venEl().querySelectorAll('.pt-ef')], sig = filas[filas.findIndex(f => f.dataset.id === id) + 1], sigId = sig && sig.querySelector('[data-pp="pt-vapr"]') ? sig.dataset.id : null, key = 'pt-apr-' + id;
    const foco = () => { const a = D.activeElement, v = venEl(); if (v && (!a || a === D.body)) ((sigId && v.querySelector(`.pt-ef[data-id="${window.CSS.escape(sigId)}"] [data-pp="pt-vapr"]`)) || v.querySelector('.pt-v')).focus({ preventScroll: true }); };
    if (x.tipo !== 'post') {
      if (!(await entregable(x, 'aprobar', 'aprobado'))) { avisa('No se ha podido aprobar. Vuelve a intentarlo.', { key }); await p.refrescar(); return; }
      const paso = p.H.u[p.H.u.length - 1]; if (c) c.ya('sola', siguen); await p.refrescar(); foco();
      I().trasVisto(c, () => p.H.u[p.H.u.length - 1] === paso && avisa('Aprobada.', { action: 'Deshacer', ms: 6000, key, onAction: async () => { if (p.H.u[p.H.u.length - 1] === paso) await p.deshacer(false); else await entregable(x, 'aprobado', 'aprobar'); await p.refrescar(); } }));
      return;
    }
    const o = await X.espera.aprobar(x.B.key, x.s.id);
    if (!o.ok) { avisa({ cambio: 'Ya no está «En revisión».', guardar: 'No se ha podido guardar: sigue «En revisión». Vuelve a intentarlo.', mira: 'La Mesa está abierta en otro sitio: pulsa «Usar aquí».' }[o.error] || 'No se ha podido aprobar. Vuelve a intentarlo.', { key }); await p.refrescar(); return; }
    let vuelta = false;
    const volver = async () => {
      if (vuelta) return true; vuelta = true; const i = APR.indexOf(yo); if (i >= 0) APR.splice(i, 1);
      const v = await X.espera.volver(o.paso);
      if (!v.ok) {
        if (v.error === 'cambio' || v.error === 'no existe') { avisa('Ha cambiado desde entonces: míralo en su tablero.', { key }); return false; }
        vuelta = false; if (i >= 0) APR.splice(i, 0, yo); avisa(v.error === 'mira' ? 'La Mesa está abierta en otro sitio: sigue aprobada.' : 'No se ha podido deshacer: sigue aprobada.', { action: 'Deshacer', ms: 8000, key, onAction: volver }); return false;   // se puede repetir
      }
      if (M.web && M.web.estadoYa) { if (t0) VUELVE.set(id, t0); M.web.estadoYa(v.s, v.B, x.clientes).catch(() => 'red').then(w => { VUELVE.delete(id); if (w) avisa('Vuelve a «En revisión». ' + (w === 'cambios' || w === 'cliente' ? SU_WEB[w] : 'En su web sigue aprobada: cambia con el próximo envío.'), { key, ms: 7000 }); return p.refrescar(); }).catch(() => 0); }
      await p.refrescar(); return true;
    }, yo = { n: X.zN(), volver, que: suNombre(x) }; APR.push(yo); if (APR.length > 30) APR.shift();
    if (c) c.ya('sola', siguen);
    const dilo = (t, ms) => X.trasVisto(c, () => { if (!vuelta) avisa(t, { action: 'Deshacer', ms, key, onAction: volver }); });   // undone meanwhile with ⌘Z: nothing to say
    dilo(o.medio ? 'Aprobada. Su colaboración se pone al día al abrir el otro tablero.' : 'Aprobada.', 6000);
    if (M.web && M.web.estadoYa) M.web.estadoYa(o.s, o.B, x.clientes).then(w => { if (w && !vuelta) dilo('Aprobada. ' + SU_WEB[w], 8000); });   // su web, sola y al momento (D-925); si no puede, se dice
    await p.refrescar(); foco();
  }
  // ⌘Z en la página: la última aprobación, si se hizo después del último paso de las tareas
  function z() { const a = APR[APR.length - 1], u = P().H.u[P().H.u.length - 1]; if (!a || (u && (u.n || 0) > a.n)) return false; a.volver().then(ok => { if (ok) { toastFuera(); avisa(`Deshecho: «${a.que}» vuelve a «En revisión».`, { ms: 4000, key: 'pt-apr' }); } }); return true; }
  const toastFuera = () => I().root().querySelectorAll('.toasts .toast').forEach(t => { if (/^pt-apr-/.test(t.dataset.msg || '')) t.remove(); });
  // ---- /inicio-mesa · lote 4 ----

  // ---- inicio-mesa · lote 6 ----
  // el segundo clic de uno doble. Safari le da `detail` 1 si debajo ya hay otra cosa (la rueda ha girado): entonces, por el sitio y el tiempo
  let ULT = null;
  const repe = e => { const u = ULT; if (e.detail > 1) return true; if (!e.detail || (u && u.e === e)) return false; const si = !!u && (e.clientX || e.clientY) && e.timeStamp - u.t < 400 && Math.abs(e.clientX - u.x) < 5 && Math.abs(e.clientY - u.y) < 5; if (!si && e.type === 'click') ULT = { e, t: e.timeStamp, x: e.clientX, y: e.clientY }; return si; };
  // ---------- la rueda que marca varias (D-941) ----------
  // Girar es mirar; pulsar una opción (o Intro o espacio, la del centro) la marca o la quita. La primera es «todas», lo que vale sin ninguna marcada. rueda.js,
  // tal cual: aquí va lo que ella no hace en el Mac. ↑ y ↓ giran, y Inicio y Fin; el segundo clic de uno doble no marca a la vecina, que la rueda ya ha puesto bajo
  // el ratón; y, para un lector de pantalla, «seleccionada» es la marcada y no la del centro.
  //   { nombre, opciones(): [{ v, t (texto), ico (HTML), n (cuántas) }], marcas(): [v…], alTocar(v), nada (sin ninguna marcada, ninguna lo parece) } → { el, armar(): ya en la página, poner(): lo de ahora, sin
  //   moverla, tecla(e): true si era suya } · Sus estilos, .pt-rv
  function ruedaVarias(o) {
    const RC = window.RuedaComun; if (!RC) return null;
    const lee = () => o.opciones().map(x => ({ v: x.v, txt: x.t, n: x.n, antes: `<b class="pt-cas">${P().ICO.hecho}</b>${x.ico || ''}<em></em>` }));
    let c = null, l = lee();
    const marca = () => { if (!c) return; const m = o.marcas(); [...c.el.children].forEach((f, i) => { const x = l[i], si = m.length || o.nada ? m.includes(x.v) : !i, em = f.querySelector('em'); f.classList.toggle('on', si); f.setAttribute('aria-selected', String(si)); if (x.n != null) { em.textContent = x.n; f.setAttribute('aria-label', `${x.txt}, ${x.n}`); } }); };
    c = RC.columna({ nombre: o.nombre, opciones: l, valor: l[0] && l[0].v, alMover: marca, quieto: () => P().pocoMov() });
    c.el.classList.add('pt-rv'); c.el.setAttribute('aria-multiselectable', String(!o.una)); if (o.una) c.el.classList.add('una');
    const poner = () => { const n = lee(), igual = n.length === l.length && n.every((x, i) => x.v === l[i].v && x.txt === l[i].txt); l = n; if (!igual) c.poner(l, c.visto()); marca(); };
    const toca = i => { if (l[i]) { o.alTocar(l[i].v); poner(); } };
    c.el.addEventListener('click', e => { if (repe(e)) e.stopImmediatePropagation(); }, true);
    c.el.addEventListener('click', e => { const f = e.target.closest('[data-i]'); if (f) toca(+f.dataset.i); });
    const tecla = e => {
      const k = e.key; if (e.metaKey || e.ctrlKey || e.altKey) return false;
      if (k === 'ArrowDown' || k === 'ArrowUp') c.mover(k === 'ArrowDown' ? 1 : -1); else if (k === 'Home' || k === 'End') c.ir(k === 'Home' ? 0 : l.length - 1);
      else if (k === 'Enter' || k === ' ') { if (!e.repeat) { const v = c.valor(); toca(l.findIndex(x => x.v === v)); } } else return false;
      return true;
    };
    return { el: c.el, armar: () => { c.colocar((l.find(x => o.marcas().includes(x.v)) || l[0] || {}).v); marca(); }, poner, tecla, medir: c.medir };
  }

  // ---- inicio-mesa · lote 8 ----
  // ---------- la hora, con dos ruedas (D-959) ----------
  // Horas de 00 a 23 y minutos de cinco en cinco; una de antes que no caiga en cinco sale también, en su sitio. Girar ya la cambia (alMover);
  // `valor()`, al confirmarla, la que se ve, o a la que iba por una flecha o un toque, y las para. ↑ ↓ giran, ← → pasan de una a otra.
  //   ruedasHora({ hora: 'HH:MM', alMover(h) }) → { el, armar(): ya en la página, valor(), tecla(e): true si era suya, foco() }
  function ruedasHora(o) {
    const RC = window.RuedaComun; if (!RC) return null;
    const dos = n => String(n).padStart(2, '0'), [h0, m0] = o.hora.split(':'), M5 = Array.from({ length: 12 }, (x, i) => dos(i * 5)); if (!M5.includes(m0)) M5.push(m0), M5.sort();
    const el = D.createElement('div'); el.className = 'pt-hor'; let ya = false;
    const mueve = () => { if (ya) o.alMover(`${h.visto()}:${m.visto()}`); }, una = (nombre, opciones, valor) => RC.columna({ nombre, opciones, valor, alMover: mueve, quieto: () => P().pocoMov() });
    const h = una('Hora', Array.from({ length: 24 }, (x, i) => dos(i)), h0), m = una('Minutos', M5, m0); el.append(h.el, Object.assign(D.createElement('b'), { textContent: ':', ariaHidden: 'true' }), m.el);
    const tecla = e => {
      const c = [h, m].find(x => x.el === D.activeElement), k = e.key; if (!c || e.metaKey || e.ctrlKey || e.altKey) return false;
      if (k === 'ArrowDown' || k === 'ArrowUp') c.mover(k === 'ArrowDown' ? 1 : -1); else if (k === 'Home' || k === 'End') c.ir(k === 'Home' ? 0 : c.opciones().length - 1);
      else if (k === 'ArrowLeft' || k === 'ArrowRight') (k === 'ArrowLeft' ? h : m).el.focus({ preventScroll: true }); else return false;
      return true;
    };
    return { el, armar: () => { h.colocar(h0); m.colocar(m0); ya = true; }, valor: () => { ya = false; const v = `${h.valor()}:${m.valor()}`; ya = true; return v; }, tecla, foco: () => h.el.focus({ preventScroll: true }) };
  }

  // ---------- la ventana de la tarea nueva (D-956 a D-961) ----------
  // Cuelga de su campo (personal.js: lo elegido vive allí, en st.nueva y st.nuevaV, y su pastilla lo dice): el calendario con la hora y, al lado, para
  // quién y el aviso. Cada cosa entra al elegirla; se cierra con Esc, pulsando fuera o creando. Con el ratón, el foco no sale del campo: se sigue escribiendo.
  const TDO = '#t', MAXAV = 6, UNI = [['m', 'minutos'], ['h', 'horas'], ['d', 'días'], ['s', 'semanas']];
  let T = null;   // { ven, pop, mes: 'AAAA-MM', dia (el del teclado), rh (las ruedas de la hora, abiertas), era (lo de antes de abrirlas), q, a, falta }
  const tN = () => P().nuevaN(T.ven), tV = () => P().verN(T.ven), tCampo = () => P().campoN(T.ven);
  const mesMas = (m, n) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)).toISOString().slice(0, 7);
  const DIAL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], diaLargo = d => { const p = P(); return `${DIAL[p.dow(d)]} ${+d.slice(8)} de ${p.MESL[+d.slice(5, 7) - 1]} de ${d.slice(0, 4)}`; };
  function campoAbrir(ven, teclado) {
    const p = P(), i = p.campoN(ven); if (!i) return false; const base = p.verN(ven).fecha || I().hoy();
    const ok = abrir({
      de: 'nueva', ancla: () => p.cajaN(ven), nombre: 'Fecha, aviso y para quién', clase: 'pt-tdo' + (ven ? '' : ' izq'), izq: !ven, sep: 8, vuelve: () => p.campoN(ven),
      armar(pop) {
        T = { ven, pop, mes: base.slice(0, 7), dia: base, rh: null, era: null, q: null, a: null, falta: false };
        pop.innerHTML = `<div class="pt-tca"></div><div class="pt-tdr"><section><h3 id="pt-tqh">Para quién</h3><div class="pt-frr" data-r="q"></div></section><section><h3>Aviso en tu iPhone</h3><div class="pt-tav"></div></section><div class="pt-tpi"><button type="button" class="pt-tcr" data-n="crear">Crear tarea <span>Intro</span></button></div></div>`;
        const ico = k => `<span class="pt-ric">${p.ICO[k]}</span>`, quien = () => { const q = p.nuevaDe(ven); if (q === p.PERS) return [p.PERS]; if (!q) return []; const l = q.filter(c => p.cliDe(c)); return l.length ? l : [TDO]; };
        T.q = ruedaVarias({ nombre: 'Para quién', nada: true, marcas: quien, opciones: () => { const l = p.calcular(p.D).filas.map(f => f.c.id); return [{ v: p.PERS, t: 'Personal', ico: ico('cliente') }, { v: TDO, t: 'Trabajo, sin cliente', ico: ico('maletin') }, ...[...new Set([...l, ...p.esps().map(e => e.id), ...quien().filter(c => c !== TDO && c !== p.PERS)])].map(c => ({ v: c, t: nombre(c), ico: p.avatar(c, 'xs') }))]; }, alTocar: tQuien });
        if (T.q) pop.querySelector('[data-r="q"]').append(T.q.el); else pop.querySelector('[data-r="q"]').innerHTML = '<p class="pt-no">No se ha cargado la lista. Recarga la Mesa.</p>';
        calDibuja(); avDibuja(); if (T.q) T.q.armar(); if (T.a) T.a.armar();
        pop.addEventListener('mousedown', e => { if (!e.target.closest('input,select,.mx-f,.mx-sel')) e.preventDefault(); });   // el foco sigue en el campo
        pop.addEventListener('click', e => { if (!e.target.closest('[data-n="ant"],[data-n="sig"],input,.mx-f,.mx-sel') && repe(e)) { e.stopPropagation(); e.preventDefault(); } }, true);   // el segundo de uno doble cae en lo que haya puesto el primero
        pop.addEventListener('click', tClic); pop.addEventListener('change', tCambia); pop.addEventListener('keydown', tNumero);
        return teclado ? pop.querySelector('[data-d][tabindex="0"]') : i;
      },
      poner: () => { calDibuja(); if (T.q) T.q.poner(); avDibuja(); },
      tabs: () => [tCampo(), ...T.pop.querySelectorAll('button:not([disabled]),input,select,[tabindex="0"]')].filter(x => x && x.tabIndex >= 0 && x.offsetParent),
      esc: () => { if (!T.rh) return false; Object.assign(tN(), T.era); horaCierra(); p.camposNueva(ven); return true; },
      tecla: tTecla,
      antes: () => { if (T.rh) horaVale(); const n = T.pop.querySelector('[data-pz="n"]'); const a = D.activeElement; if (n && n === a) tCambia({ target: n }); else if (a && T.pop.contains(a) && a.matches('.mx-in')) a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); },   // lo tecleado sin confirmar entra
      alIrse: () => { T = null; p.clasesN(ven); sinHueco(); },
      alCerrar: () => { T = null; p.trasClic(() => { p.clasesN(ven); if (!T) sinHueco(); }); }
    });
    if (!ok) return false; p.clasesN(ven); hueco(); colocar(); return true;
  }
  // si no cabe ni debajo ni encima, la página sube lo justo, sin que el campo se vaya; si es corta y no puede subir, con sitio de más hasta que se cierre
  function hueco() {
    const n = P().cajaN(T.ven), c = n && !T.ven && n.closest('.pp'); if (!c) return; const r = n.getBoundingClientRect(), h = T.pop.offsetHeight + 16, falta = r.bottom + h - window.innerHeight;
    if (falta <= 0 || r.top - h >= 0) return; const s = Math.ceil(Math.min(falta, Math.max(0, r.top - c.getBoundingClientRect().top - 8))), y = c.scrollTop + s;
    c.style.setProperty('--pt-alto', c.firstElementChild.offsetHeight + 'px');   // en una sola pantalla la página mide lo que la ventana: que no encoja con el sitio de más
    if (y > c.scrollHeight - c.clientHeight) { const de = parseFloat(getComputedStyle(c).paddingBottom) + c.clientHeight; c.style.paddingBottom = de + 'px'; c.style.paddingBottom = Math.ceil(de - (c.scrollHeight - c.clientHeight - y)) + 'px'; }
    c.scrollTop = y;
  }
  const sinHueco = () => { const c = P().page; if (c) { c.style.paddingBottom = ''; c.style.removeProperty('--pt-alto'); } };
  // el calendario o, en su sitio y del mismo alto, las dos ruedas de la hora
  function calDibuja() {
    const p = P(), N = tV(), hoy = I().hoy(), c = T.pop.querySelector('.pt-tca'), a = D.activeElement, era = c.contains(a) ? a.dataset.d ? '[data-d][tabindex="0"]' : a.dataset.n ? `[data-n="${a.dataset.n}"]` : '' : '';
    if (T.rh) { c.querySelector('.pt-tch b').textContent = p.diaN(N.fecha); horaLinea(); return; }
    const d1 = T.mes + '-01', desde = p.addD(d1, -((p.dow(d1) + 6) % 7)), b = (k, i, t) => `<button type="button" class="pt-tci" data-n="${k}" aria-label="${t}" title="${t}">${p.ICO[i]}</button>`;
    if (T.dia.slice(0, 7) !== T.mes) T.dia = N.fecha.slice(0, 7) === T.mes ? N.fecha : hoy.slice(0, 7) === T.mes ? hoy : d1;
    c.innerHTML = `<div class="pt-tch">${b('ant', 'der', 'Mes anterior')}<b aria-live="polite">${p.MESL[+T.mes.slice(5) - 1].replace(/^./, x => x.toUpperCase())} ${T.mes.slice(0, 4)}</b>${b('sig', 'der', 'Mes siguiente')}</div>`
      + `<div class="pt-tcd" role="group" aria-label="Día">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<small aria-hidden="true">${x}</small>`).join('')}${Array.from({ length: 42 }, (x, i) => p.addD(desde, i)).map(d => `<button type="button" data-d="${d}" tabindex="${d === T.dia ? 0 : -1}" aria-pressed="${d === N.fecha}"${d === hoy ? ' aria-current="date"' : ''}${d.slice(0, 7) === T.mes ? '' : ' class="ot"'} aria-label="${diaLargo(d)}">${+d.slice(8)}</button>`).join('')}</div>`
      + `<div class="pt-tho"></div><div class="pt-tcp"><button type="button" class="pt-tgr" data-n="sin">Sin fecha</button><button type="button" class="pt-tac" data-n="hoy">Hoy</button></div>`;
    horaLinea(); if (era) { const n = c.querySelector(era); if (n) n.focus({ preventScroll: true }); }
  }
  function horaLinea() {
    const p = P(), N = tV(), h = T.pop.querySelector('.pt-tho'), t = `<button type="button" class="pt-thb${N.hora ? '' : ' va'}" data-n="hora" aria-expanded="${!!T.rh}" aria-label="${N.hora ? 'Hora: ' + N.hora : 'Sin hora. Ponerle una'}">${p.ICO.reloj}<b>${N.hora || 'Sin hora'}</b>${p.ICO.chev}</button>${T.rh ? '<button type="button" class="pt-tac" data-n="listo">Listo</button>' : ''}${N.hora ? '<button type="button" class="pt-tgr" data-n="sinh">Quitar la hora</button>' : ''}`;
    if (h._t === t) return; const a = D.activeElement, k = h.contains(a) && a.dataset.n; h.innerHTML = h._t = t; if (k) { const n = h.querySelector(`[data-n="${k}"]`) || h.querySelector('[data-n="hora"]'); n.focus({ preventScroll: true }); }
  }
  function horaAbre() {
    const p = P(), N = tN(), c = T.pop.querySelector('.pt-tca'), era = { fecha: N.fecha, hora: N.hora, sinF: N.sinF }, h = N.hora || '10:00';
    const rh = ruedasHora({ hora: h, alMover: v => { if (T && T.rh === rh) { tN().hora = v; p.pastillaPon(T.ven); horaLinea(); avDibuja(); } } }); if (!rh) return;
    N.fecha = tV().fecha || I().hoy(); N.sinF = false; N.hora = h; T.era = era; T.rh = rh;
    c.innerHTML = `<div class="pt-tch"><button type="button" class="pt-tci" data-n="listo" aria-label="Volver al calendario" title="Volver al calendario">${p.ICO.der}</button><b></b><span class="pt-tci"></span></div><div class="pt-thc"></div><div class="pt-tho"></div>`;
    c.querySelector('.pt-thc').append(rh.el); rh.armar(); calDibuja(); p.pastillaPon(T.ven); avDibuja(); rh.foco();
  }
  const horaCierra = () => { T.rh = null; T.era = null; T.mes = (tV().fecha || T.mes).slice(0, 7); T.dia = tV().fecha || T.dia; calDibuja(); avDibuja(); const i = tCampo(); if (i) i.focus({ preventScroll: true }); };
  const horaVale = () => { tN().hora = T.rh.valor(); P().camposNueva(T.ven); };
  function tDia(d, teclado) {
    const N = tN(); N.fecha = d; N.sinF = !d; if (!d) N.hora = ''; if (d) { T.dia = d; if (teclado) T.mes = d.slice(0, 7); }
    P().camposNueva(T.ven); calDibuja(); avDibuja();
  }
  function tQuien(v) {
    const p = P(), q = p.nuevaDe(T.ven), l = Array.isArray(q) ? q : [];
    p.ponerNueva(v === p.PERS ? (q === p.PERS ? null : p.PERS) : v === TDO ? (Array.isArray(q) && !q.length ? null : []) : mete(l, v), T.ven); p.camposNueva(T.ven); avDibuja();
    if (T.falta) { tFalta(false); const i = tCampo(); if (i) i.focus({ preventScroll: true }); }   // ya está dicho: Intro crea
  }
  function tFalta(si) { T.falta = si; const h = T.pop.querySelector('#pt-tqh'); h.textContent = si ? '¿Para quién?' : 'Para quién'; h.parentNode.classList.toggle('falta', si); if (si && T.q) T.q.el.focus({ preventScroll: true }); }
  // ----- el aviso: los de siempre (D-475), y uno a su manera. Sin día no hay cuándo, y con lo ya pasado no llegaría: se dice
  const tAv = () => P().avisoN(T.ven), esPz = x => typeof x === 'object';
  function avDibuja() {
    const p = P(), N = tV(), c = T.pop.querySelector('.pt-tav'), pasado = N.fecha && p.pasoN(N);
    const no = !N.fecha ? 'Ponle un día y podrás avisarte.' : !pasado ? '' : N.fecha === I().hoy() && !N.hora ? 'Sin hora, avisa a las 09:00 y ya ha pasado. Ponle una hora.' : 'Ya ha pasado: no puede avisarte.';
    if (no) { T.a = null; const t = `<p class="pt-tno">${no}</p>`; if (c._t !== t) c.innerHTML = c._t = t; return; }
    if (T.a) T.a.poner();
    else {
      const A = M.avisos, l = () => tAv(), otros = () => l().filter(esPz).slice(1);
      T.a = ruedaVarias({
        nombre: 'Aviso en tu iPhone', marcas: () => { const pz = l().filter(esPz); return [...l().filter(x => !esPz(x)), ...pz.slice(1).map((x, i) => 'o' + i), ...(pz.length ? ['pz'] : [])]; },
        opciones: () => [{ v: '', t: 'Sin aviso' }, ...A.opciones('tar', l().filter(x => !esPz(x))).map(k => ({ v: k, t: A.texto1(k, p.cuandoN(tV())) })), ...otros().map((x, i) => ({ v: 'o' + i, t: A.texto1(x, p.cuandoN(tV())) })), { v: 'pz', t: 'Personalizado' }], alTocar: tAviso
      });
      if (!T.a) { c.innerHTML = c._t = '<p class="pt-tno">No se ha cargado la lista. Recarga la Mesa.</p>'; return; }
      c._t = ''; c.innerHTML = '<div class="pt-frr" data-r="a"></div><div class="pt-tpz" hidden></div>'; c.firstChild.append(T.a.el); T.a.armar();
    }
    pzDibuja();
  }
  function avGuarda(l) { const ops = M.avisos.opciones('tar', l.filter(x => !esPz(x))); P().ponAviso([...ops.filter(k => l.includes(k)), ...l.filter(esPz)], T.ven); }
  function tAviso(v) {
    const l = tAv(), pz = l.filter(esPz), x = v === 'pz' ? pz[0] : /^o\d+$/.test(v) ? pz[+v.slice(1) + 1] : v;
    if (!v) avGuarda([]); else if (x !== undefined && l.includes(x)) avGuarda(l.filter(y => y !== x));
    else if (l.length >= MAXAV) avisa(`Como mucho ${MAXAV} avisos.`, { key: 'pt-avmax' }); else avGuarda([...l, v === 'pz' ? { n: 2, u: 'd', h: '18:00' } : v]);
    pzDibuja();
  }
  function pzDibuja() {
    const c = T.pop.querySelector('.pt-tpz'), z = tAv().find(esPz); if (!c) return; const era = !c.hidden; c.hidden = !z; if (!z) { c.innerHTML = ''; c._u = ''; if (era) colocar(); return; }
    const ho = z.u === 'd' || z.u === 's'; if (c._u === z.u) { const n = c.querySelector('[data-pz="n"]'); if (n !== D.activeElement) n.value = z.n; return; }
    c._u = z.u; c.innerHTML = `<input type="text" role="spinbutton" aria-valuemin="1" aria-valuemax="999" aria-valuenow="${z.n}" inputmode="numeric" maxlength="3" autocomplete="off" value="${z.n}" aria-label="Cuántos" data-pz="n"><select aria-label="Unidad" data-pz="u">${UNI.map(([k, t]) => `<option value="${k}"${z.u === k ? ' selected' : ''}>${t}</option>`).join('')}</select>${ho ? `<span class="pt-tph">antes, a las<input type="time" value="${esc(z.h || '')}" aria-label="Hora" data-pz="h"></span>` : '<span>antes</span>'}`;
    if (M.controles && M.controles.mejorar) M.controles.mejorar(c); if (!era) { hueco(); colocar(); }
  }
  function tCambia(e) {
    const k = e.target.dataset && e.target.dataset.pz, l = tAv(), z = l.find(esPz); if (!k || !z) return; let n = { ...z };
    if (k === 'n') { const v = Math.round(+e.target.value); if (v >= 1 && v <= 999) n.n = v; e.target.value = String(n.n); e.target.setAttribute('aria-valuenow', String(n.n)); }
    else if (k === 'u') { n.u = e.target.value; if (n.u === 'm' || n.u === 'h') delete n.h; else if (!n.h) n.h = '18:00'; }
    else if (/^\d\d:\d\d$/.test(e.target.value)) n.h = e.target.value; else delete n.h;
    avGuarda(l.map(x => (x === z ? n : x))); pzDibuja();
  }
  function tNumero(e) {   // ↑ y ↓ en cuántos, como en el resto de la Mesa
    const t = e.target; if (!t.dataset || t.dataset.pz !== 'n' || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); t.value = String(Math.min(999, Math.max(1, (parseInt(t.value, 10) || 0) + (e.key === 'ArrowUp' ? 1 : -1)))); tCambia({ target: t });
  }
  // ----- lo que se pulsa y lo que se teclea
  function tClic(e) {
    const b = e.target.closest('button'); if (!b || !T) return; const k = b.dataset.n, d = b.dataset.d;
    if (d) return tDia(d, !e.detail);
    if (k === 'ant' || k === 'sig') { T.mes = mesMas(T.mes, k === 'ant' ? -1 : 1); calDibuja(); }
    else if (k === 'hoy') { T.mes = I().hoy().slice(0, 7); tDia(I().hoy()); }
    else if (k === 'sin') tDia('');
    else if (k === 'hora') { if (T.rh) { horaVale(); horaCierra(); } else horaAbre(); }
    else if (k === 'listo') { horaVale(); horaCierra(); }
    else if (k === 'sinh') { tN().hora = ''; if (T.rh) horaCierra(); P().camposNueva(T.ven); calDibuja(); avDibuja(); }
    else if (k === 'crear') campoCrear(e.detail > 0, b, e);
  }
  const FLE = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  function tTecla(e) {
    const a = D.activeElement, k = e.key, w = [T.q, T.a].find(x => x && x.el === a);
    if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'z' && a && a.tagName !== 'INPUT') return true;   // ⌘Z aquí no deshace lo de debajo
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return false;
    if (a === tCampo()) { if (k !== 'Enter' || (M.escritura && M.escritura.menuDe(a))) return false; if (!e.repeat) campoCrear(); return true; }
    if (T.rh && a && a.closest('.pt-hor')) { if (k === 'Enter') { horaVale(); horaCierra(); return true; } return T.rh.tecla(e); }
    if (w) return w.tecla(e);
    if (a && a.dataset.d && T.pop.contains(a)) {
      const p = P(), d = a.dataset.d; let n = '';
      if (FLE[k]) n = p.addD(d, FLE[k]); else if (k === 'Home') n = p.addD(d, -((p.dow(d) + 6) % 7)); else if (k === 'End') n = p.addD(d, 6 - ((p.dow(d) + 6) % 7));
      else if (k === 'PageUp' || k === 'PageDown') { const m = mesMas(d.slice(0, 7), k === 'PageUp' ? -1 : 1), u = +p.addD(mesMas(m, 1) + '-01', -1).slice(8); n = `${m}-${String(Math.min(u, +d.slice(8))).padStart(2, '0')}`; }
      if (!n) return false; T.dia = n; T.mes = n.slice(0, 7); calDibuja(); T.pop.querySelector(`[data-d="${n}"]`).focus({ preventScroll: true }); return true;
    }
    return false;
  }
  async function campoCrear(raton, b, e) {
    const p = P(), ven = T.ven, i = tCampo(); if (T.rh) { horaVale(); horaCierra(); }
    if (!i.value.trim()) { i.focus({ preventScroll: true }); avisa('Escribe antes la tarea.', { key: 'pt-tdo' }); return; }
    if (p.nuevaDe(ven) == null) return tFalta(true);
    const c = raton ? I().confirma(b, { e, hoja: T.pop }) : null; if (c) c.tapa();   // D-1203
    cerrar(true); if (raton) unSolo(); const r = await p.crearDesdeCampo(undefined, ven); if (c) { if (r) c.ya('larga'); else c.quitar(); }
  }
  // creada con el ratón, el segundo clic de uno doble cae en lo que había debajo: no pulsa nada ni se lleva el foco
  // Lo que se va al pulsarlo deja a otra cosa debajo del ratón: el segundo clic de uno doble no la toca. Con el teclado, nada
  const unaVez = e => { if (e && e.detail) { repe(e); unSolo(1000); } };
  function unSolo(ms = 450) { const n = ['mousedown', 'click', 'dblclick'], f = e => { if (repe(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }; n.forEach(t => window.addEventListener(t, f, true)); setTimeout(() => n.forEach(t => window.removeEventListener(t, f, true)), ms); }
  // «/» en el campo abre su menú: la ventana le deja el sitio
  D.addEventListener('input', () => setTimeout(() => { if (T && M.escritura && M.escritura.menuAbierto()) cerrar(); }, 0));
  const campo = { abrir: campoAbrir, abierto: v => !!T && (v === undefined || T.ven === !!v), cerrar: foco => { if (T) cerrar(foco); }, soltar: () => { if (!T) return; if (T.rh) { Object.assign(tN(), T.era); T.rh = null; P().camposNueva(T.ven); } cerrar(); } };
  // ---- /inicio-mesa · lote 8 ----

  // ---------- el filtro de Clientes (D-950) ----------
  // Cinco ruedas: qué marca cada una y qué cumple cada cliente lo dice personal.js (cliTodos, pasaCF). La cifra de una opción es cuántos saldrían con
  // solo ella en su rueda y las demás como están
  const botonCli = () => enPag('[data-pp="pt-cfil"]');
  function cliFiltroAbrir() {
    const p = P(), E = I().estado, W = {}; let T = [], caja = null;
    const lee = () => { T = p.cliTodos(p.calcular(p.D)); }, cuantos = f => T.filter(x => p.pasaCF(x, { ...p.st.cf, ...f })).length;
    const mes = () => { const l = [...new Set(T.map(x => x.f.crea).filter(Boolean))]; return l.length > 1 ? 'Sin crear' : 'Sin ' + (l[0] || p.MESL[+I().hoy().slice(5, 7) % 12]); };   // con ciclos distintos, no todos esperan el mismo
    const RU = [
      ['t', 'Tipo', () => [['', 'Todos'], ['men', 'Mensuales'], ['esp', 'Esporádicos']]],
      ['e', 'Estado', () => [['', 'Todos'], ...(E ? E.filtro.map(k => [k, E.plural(k)]) : [])]],
      ['u', 'Qué necesita', () => [['', 'Todos'], ['hoy', 'Hoy'], ['pronto', 'Pronto'], ['espera', 'Esperando'], ['aldia', 'Al día']]],
      ['c', 'Que tenga', () => [['', 'Todos'], ['cob', 'Por cobrar'], ['sin', mes()], ['camp', 'Campaña']]],
      ['o', 'Orden', () => [['', 'Lo que urge'], ['nom', 'Nombre'], ['pes', 'Pestañas']]]
    ];
    const mide = () => { const h = enPag('.pp-clientes .pp-phr'), w = h ? h.offsetWidth + 12 : 0; caja.style.width = w >= 660 ? Math.min(766, w) + 'px' : ''; };   // sin tapar Avisos, si caben las cinco
    const todas = () => { if (!caja) return; mide(); lee(); for (const k in W) W[k].poner(); pie(); };   // también si la página se queda igual: las cifras de las demás dependen de esta
    const pie = () => { caja.querySelector('.pt-fn2').textContent = pl(cuantos({}), 'cliente', 'clientes'); caja.querySelector('.pt-fqu').disabled = !p.cfN(p.st.cf); };
    abrir({
      de: 'cli', ancla: botonCli, borde: () => { const s = enPag('.pp-clientes'); return s && s.querySelector('.pp-phr'); }, nombre: 'Filtrar los clientes', clase: 'pt-cfi', izq: true, alCerrar: () => p.pintar(),
      armar(pop) {
        caja = pop; lee(); mide();
        pop.innerHTML = `<div class="pt-cfg">${RU.map(([k, t]) => `<div><h3>${t}</h3><div class="pt-frr" data-r="${k}"></div></div>`).join('')}</div><div class="pt-fpi"><button type="button" class="pt-fqu">Quitar filtros</button><span class="pt-fn2" role="status"></span></div>`;
        for (const [k, t, ops] of RU) {
          const una = k === 'o', w = W[k] = ruedaVarias({ nombre: t, una, marcas: () => [].concat(p.st.cf[k]).filter(Boolean), alTocar: v => { p.cfPon({ [k]: una ? v : mete(p.st.cf[k], v) }); todas(); }, opciones: () => ops().map(([v, x]) => ({ v, t: x, ...(una ? {} : { n: cuantos({ [k]: v ? [v] : [] }) }) })) });
          if (!w) { pop.innerHTML = '<p class="pt-no">No se ha cargado la lista. Recarga la Mesa.</p>'; caja = null; return null; }
          pop.querySelector(`[data-r="${k}"]`).append(w.el); w.armar();
        }
        pop.querySelector('.pt-fqu').addEventListener('click', () => { sinFiltroCli(); todas(); W.t.el.focus({ preventScroll: true }); });
        pie(); return W.t.el;
      },
      poner: todas,
      tecla: e => { const w = Object.values(W).find(x => x && x.el === D.activeElement); return !!w && w.tecla(e); }
    });
    p.pintar();
  }
  const sinFiltroCli = () => P().cfPon({ ...P().CF0 });
  // «Crear enero» no crea nada: copia lo que se le pide a Claude, y lo dice (D-948)
  async function copiarCrear(t) {
    try { await navigator.clipboard.writeText(t); } catch (e) { avisa('No se ha podido copiar. Vuelve a intentarlo.', { key: 'pt-ccr' }); return; }
    avisa(`Copiado: «${t}». Pégaselo a Claude.`, { key: 'pt-ccr', ms: 6000 });
  }

  // ---------- el filtro de las tareas, el mismo en su ventana y en Tu día (D-942, D-968) ----------
  const TIPOS = [['tarea', 'Tareas', 'tarea'], ['sesion', 'Sesiones', 'sesion'], ['reunion', 'Reuniones', 'reunion'], ['camp', 'Campañas', 'campana']];
  const botonFiltro = pag => enPag(pag ? '.pt-dia [data-pp="pt-dfil"]' : '.pt-v[data-t="tareas"] [data-pp="pt-vfil"]');
  const quienF = x => (x === P().PERS ? 'Personal' : x === P().TRAB ? 'Trabajo' : nombre(x));
  // lo elegido, en pocas palabras: hasta dos por su nombre, y más, cuántos
  function etiqueta() {
    const f = P().st.tf, u = [], y = (l, un) => (l.length === 1 ? l[0] : l.length === 2 ? `${l[0]} y ${un ? l[1].toLowerCase() : l[1]}` : '');
    if (f.q.length) u.push(y(f.q.map(quienF)) || (f.q.some(x => x === P().PERS || x === P().TRAB) ? `${f.q.length} elegidos` : `${f.q.length} clientes`));
    if (f.t.length) u.push(y(TIPOS.filter(t => f.t.includes(t[0])).map(t => t[1]), true) || `${f.t.length} tipos`);
    if (f.noh) u.push('Sin lo hecho'); return u.map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(', ');
  }
  const botonF = (abre, quita, de, et) => `<span class="pt-bf${et ? ' act' : ''}"><button type="button" class="pt-bfb" data-pp="${abre}" aria-haspopup="dialog" aria-expanded="${!!(G && G.de === de)}" aria-label="Filtrar${et ? ': ' + esc(et) : ''}" title="${et ? esc(et) : 'Filtrar'}">${P().ICO.filtro}${et ? `<span>${esc(et)}</span>` : ''}</button>${et ? `<button type="button" class="pt-bfx" data-pp="${quita}" aria-label="Quitar el filtro" title="Quitar el filtro">${P().ICO.x}</button>` : ''}</span>`;
  const fLimpia = () => { const p = P(), f = p.st.tf; if (f.q.some(x => x !== p.PERS && x !== p.TRAB && !p.cliOk(x))) p.st.tf = { ...f, q: f.q.filter(x => x === p.PERS || x === p.TRAB || p.cliOk(x)) }; };   // uno que se ha borrado no se queda filtrando
  const pon = f => { P().st.tf = { ...P().st.tf, ...f }; P().pintar(); }, sinFiltro = () => pon({ q: [], t: [], noh: false });
  // en Tu día, quitarlo lo devuelve también a hoy, si lo que se ve lo eligió «Cuándo»
  const sinFiltroDia = () => { const p = P(), t = p.st.td; if (t.solo || (t.v !== 'd' && !t.l)) p.st.td = { ...p.TD0 }; sinFiltro(); };
  const fuera1 = pag => { cerrar(false, true); if (pag) sinFiltroDia(); else sinFiltro(); const b = botonFiltro(pag); if (b) b.focus({ preventScroll: true }); };
  const mete = (l, v) => (!v ? [] : l.includes(v) ? l.filter(x => x !== v) : [...l, v]);
  // pag: el de Tu día, que lleva además «Cuándo» y cuenta lo que mira la tarjeta
  function filtroAbrir(pag) {
    const p = P(), ico = i => `<span class="pt-ric">${p.ICO[i]}</span>`, W = {}; let caja = null, C = null;
    const lee = () => { const R = !pag && V && V.R ? V.R : p.calcular(p.D); return pag ? cosasD(R) : p.cosasV(R); }, cuantas = f => C.dentro.filter(k => p.pasaV(k, { ...p.st.tf, ...f })).length;
    const quienes = () => { const con = new Set([...C.l.filter(k => !k.hecha), ...C.dentro].flatMap(k => p.clis(k))), R = p.calcular(p.D); return [...R.filas.map(f => f.c.id), ...p.esps().map(e => e.id)].filter(c => con.has(c) || p.st.tf.q.includes(c)); };
    const pie = () => { caja.querySelector('[data-f="noh"]').setAttribute('aria-checked', String(p.st.tf.noh)); caja.querySelector('.pt-fn2').textContent = pl(cuantas({}), 'cosa', 'cosas'); };
    const mide = () => { const t = pag && enPag('.pt-dia'); if (t) caja.style.width = Math.max(261, Math.min(440, t.offsetWidth - 18)) + 'px'; };   // de lado a lado de su tarjeta; con menos de 261, sus nombres no caben
    const borde = () => { const t = enPag('.pt-dia'), c = t && t.getBoundingClientRect(); return t && { getBoundingClientRect: () => ({ left: c.left + (c.width - caja.offsetWidth) / 2 }) }; };   // en medio de ella
    const todas = () => { if (!caja) return; mide(); C = lee(); for (const k in W) W[k].poner(); pie(); };   // también si la página se queda igual: las cifras de una rueda dependen de las otras
    const RU = [
      ['q', 'De quién', { marcas: () => p.st.tf.q, alTocar: v => { pon({ q: mete(p.st.tf.q, v) }); todas(); }, opciones: () => [{ v: '', t: 'Todos', ico: ico('reunion'), n: cuantas({ q: [] }) }, { v: p.TRAB, t: 'Trabajo', ico: ico('maletin') }, { v: p.PERS, t: 'Personal', ico: ico('cliente') }, ...quienes().map(c => ({ v: c, t: nombre(c), ico: p.avatar(c, 'xs') }))].map(x => ({ n: cuantas({ q: [x.v] }), ...x })) }],
      ...(pag ? [['c', 'Cuándo', { una: true, marcas: () => [cuaOn()].filter(Boolean), alTocar: v => { cua(v); todas(); }, opciones: () => [{ v: '', t: cuaIni() }, ...CUA.map(([v, t]) => ({ v, t }))] }]] : []),
      ['t', 'Qué', { marcas: () => p.st.tf.t, alTocar: v => { pon({ t: mete(p.st.tf.t, v) }); todas(); }, opciones: () => [{ v: '', t: 'Todo', ico: '', n: cuantas({ t: [] }) }, ...TIPOS.map(([v, x, i]) => ({ v, t: x, ico: ico(i), n: cuantas({ t: [v] }) }))] }]
    ];
    abrir({
      de: pag ? 'fdia' : 'filtro', ancla: () => botonFiltro(pag), nombre: 'Filtrar las tareas', clase: 'pt-fil' + (pag ? ' pt-fdi' : ''), izq: true, alCerrar: () => p.pintar(), ...(pag ? { sep: 5, borde } : {}),
      armar(pop) {
        caja = pop; mide(); C = lee();
        pop.innerHTML = RU.map(([k, t]) => `<div class="pt-fr"><h3>${t}</h3><div class="pt-frr" data-r="${k}"></div></div>`).join('')
          + `<div class="pt-fno"><button type="button" role="checkbox" aria-checked="false" data-f="noh"><b class="pt-cas">${p.ICO.hecho}</b>Esconder lo hecho</button></div><div class="pt-fpi"><button type="button" class="pt-fqu" data-f="nada">Quitar filtros</button><span class="pt-fn2" role="status"></span></div>`;
        for (const [k, t, o] of RU) {
          const r = W[k] = ruedaVarias({ nombre: t, ...o }); if (!r) { delete W[k]; pop.innerHTML = '<p class="pt-no">No se ha cargado la lista. Recarga la Mesa.</p>'; caja = null; return null; }
          pop.querySelector(`[data-r="${k}"]`).append(r.el); r.armar();
        }
        pop.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; if (b.dataset.f === 'noh') pon({ noh: !p.st.tf.noh }); else { if (pag) sinFiltroDia(); else sinFiltro(); W.q.el.focus({ preventScroll: true }); } todas(); });
        pie(); return W.q.el;
      },
      poner: todas,
      tecla: e => { const r = Object.values(W).find(x => x.el === D.activeElement); return !!r && r.tecla(e); }
    });
    p.pintar();
  }

  // ---------- la ventana «Retrasadas» (D-943) ----------
  // Las que cuentan la pastilla de Hoy y las líneas de la ventana de tareas y de Tu día, cada una con su filtro: la que lleva más tiempo, primero
  let retrDia = false;                         // «Retrasadas», abierta desde Tu día
  const porFiltro = x => P().pasaV(x.k || { tipo: 'centrega', cliente: x.clientes[0], hecha: false }), queCuentan = () => (abierta('retr') && retrDia === 'todas' ? () => true : abierta('tareas') || (abierta('retr') && retrDia) ? porFiltro : cuentas.de(P().st.hq));
  const retrasadas = d => cuentas.retrasadas(d).filter(queCuentan()).sort((a, b) => (a.ult || a.dia).localeCompare(b.ult || b.dia) || (a.hora || '99').localeCompare(b.hora || '99'));
  const idRetr = x => (x.k ? x.k.id : idEsp(x));
  function filaRetr(x, d) {
    const p = P(), u = x.ult || x.dia, n = p.difD(u, d.hoy), id = ` data-id="${esc(idRetr(x))}"`, varios = x.k && u > x.dia, cl = x.clientes.map(nombre).filter(Boolean).join(' y '), t = x.txt || 'Sin título';
    const cuando = varios ? `${p.rangoT(x.k)}, acabó ${n === 1 ? 'ayer' : `hace ${n} días`}` : n === 1 ? 'Ayer' : `${May(elDia(u))}, hace ${n} días`, quien = x.pers ? 'Personal' : cl + (x.c && x.c.nombre ? `, ${x.c.nombre}` : '');
    const b = (v, txt, ico = '', ay = txt) => `<button type="button" class="pt-rb" data-pp="pt-rdia"${id} data-v="${v}" aria-label="${esc(`${ay}: ${t}`)}">${ico}${txt}</button>`;
    return `<article class="pt-rf" data-k="r-${esc(idRetr(x))}"${id}><button type="button" class="pt-o" data-pp="pt-rok"${id} title="Hecha" aria-label="${esc(`Hecha: ${t}`)}">${p.ICO.hecho}</button>`
      + `<div class="pt-rx"><button type="button" class="pt-rti" data-pp="${x.k ? 'tver' : 'campana'}"${x.k ? ` data-tid="${esc(x.k.id)}"` : ` data-cmp="${esc(x.c.id)}"`}${id} title="${esc(t)}">${x.tipo === 'sesion' ? `<i>${p.ICO[x.k.sesion && x.k.sesion.clase === 'reunion' ? 'reunion' : 'sesion']}</i>` : x.k ? '' : `<i>${p.ICO.campana}</i>`}<span>${esc(t)}</span></button>`
      + `<p><b>${esc(cuando)}</b>${x.hora && !varios ? ` a las ${esc(x.hora)}` : ''}${quien ? ` · ${esc(quien)}` : ''}</p></div>`
      + `<span class="pt-rbs">${b('hoy', 'Hoy', '', 'Pasar a hoy')}${b('man', 'Mañana', '', 'Pasar a mañana')}${b('otro', 'Otro día', p.ICO.fecha)}${x.tipo === 'tarea' ? b('sin', 'Sin fecha', p.ICO.sinFecha, 'Dejar sin fecha') : ''}<button type="button" class="pt-rb pt-rq" data-pp="pt-rdel"${id} title="Borrar" aria-label="${esc(`Borrar: ${t}`)}">${p.ICO.borrar}</button></span></article>`;
  }
  // Un entregable, con lo que haga `fn` en su registro: un paso del ⌘Z de la página, como en su campaña. null, si no es el que se veía o no se ha podido
  async function enEntregable(id, vale, fn) {
    const [c, e] = id.split('|'), K = I().camp, r0 = K.get(c), antes = r0 && JSON.parse(JSON.stringify(r0)), suyo = r => ((r && r.entregables) || []).find(y => y.id === e); if (I().locked || !suyo(antes) || !vale(suyo(antes))) return null;
    let n = null; try { n = await K.cambiar(c, r => { fn(suyo(r), r); return r; }); } catch (x) { return null; }
    if (n) await P().hacerCamp(c, antes, n); return n;
  }
  const alDia = (dia, hoy) => (!dia ? 'sin fecha' : dia === hoy ? 'a hoy' : dia === P().addD(hoy, 1) ? 'a mañana' : `al ${elDia(dia)}`);
  // Tareas, sesiones y reuniones a un día ('', sin fecha), en una sola escritura: o todas o ninguna, y un solo paso de ⌘Z. Se leen otra vez justo antes: una que
  // otra ventana acaba de borrar o de hacer no vuelve ni se toca. Lo de varios días empieza ese día y dura lo mismo (moverInicio)
  async function pasar(ids, dia) {
    const p = P(), hoy = I().hoy(); await p.cargarTK();
    const l = ids.map(i => p.TK.get(i)).filter(r => r && !r._b && !r.hecha && r.fecha && (r.tipo === 'tarea' || (r.tipo === 'sesion' && dia))), antes = l.map(r => p.copia(r));
    if (!l.length) { avisa(ids.length === 1 ? 'Ya no está: se ha hecho o borrado en otro sitio.' : 'Ya no queda ninguna.', { key: 'pt-ret' }); await p.refrescar(); return; }
    const ok = await p.hacer(antes.map(r => { const x = p.copia(r); if (dia) p.moverInicio(x, dia); else p.moverInicio(x, '', ''); x.at = p.ahoraISO(); return { id: x.id, despues: x }; }));
    if (!ok) { await p.refrescar(); return; }   // no se ha guardado ninguna: ya lo dice `hacer`
    const paso = p.H.u[p.H.u.length - 1], n = l.length, luego = antes.map(r => { const t = p.TK.get(r.id); return t && p.copia(t); }); p.pintar(); if (M.web && M.web.tocado) M.web.tocado();
    avisa(n > 1 ? `Pasadas ${n} ${alDia(dia, hoy)}.` : dia ? `«${l[0].txt}» pasa ${alDia(dia, hoy)}.` : `«${l[0].txt}» se queda sin fecha.`, { action: 'Deshacer', ms: 6000, key: 'pt-ret', onAction: () => volver(paso, antes, luego) });
  }
  // «Deshacer»: el paso de ⌘Z, si sigue siendo el último; si no, solo lo que cambió ese paso y sigue como lo dejó: lo que se le haya hecho después se queda
  async function volver(paso, antes, luego) {
    const p = P(); if (paso && p.H.u[p.H.u.length - 1] === paso) { await p.deshacer(false); return; }
    if (p.H.r.includes(paso)) return;          // ya deshecho con ⌘Z
    await p.cargarTK(); const j = JSON.stringify, l = antes.map((r, i) => { const t = p.TK.get(r.id), y = luego[i]; if (!t || t._b || !y) return null; const x = p.copia(t), dia = j([t.fecha, t.fin]) === j([y.fecha, y.fin]), ks = ['fecha', 'hora', 'fin', 'entrega', 'hecha'].filter(k => (dia || k === 'hecha') && j(r[k]) !== j(y[k]) && j(t[k]) === j(y[k])); for (const k of ks) if (r[k] === undefined) delete x[k]; else x[k] = r[k]; x.at = p.ahoraISO(); return ks.length ? { id: x.id, despues: x } : null; }).filter(Boolean);
    if (l.length) await p.hacer(l); p.pintar(); if (M.web && M.web.tocado) M.web.tocado();
  }
  // Al quitar una, la siguiente ocupa su sitio: un doble clic, o la tecla sin soltar, no la tocan. Con el teclado, el foco va a la siguiente
  let tRet = -1e9, velo = false;
  async function alRetr(k, el, e) {
    const ya = (e && e.detail > 1) || performance.now() - tRet < 450 || (k === 'pt-rok' && el.classList.contains('va')); tRet = performance.now(); if (ya) return;   // «va»: done already, its tick is still seen
    const p = P(), id = el.dataset.id, ent = !!id && id.includes('|'), hoy = I().hoy(), filas = [...venEl().querySelectorAll('.pt-rf')], i = filas.findIndex(f => f.dataset.id === id), sig = filas[i + 1] || filas[i - 1], sigId = sig && sig.dataset.id;
    const foco = () => { tRet = performance.now(); const a = D.activeElement, v = venEl(); if (V && V.k === 'retr' && v && (!a || a === D.body)) ((sigId && v.querySelector(`.pt-rf[data-id="${window.CSS.escape(sigId)}"] .pt-rti`)) || v.querySelector('.pt-v')).focus({ preventScroll: true }); };
    // un entregable: lo que se le hace, su aviso y su vuelta atrás
    let visto = null;
    const enSu = async (fn, txt) => {
      const c0 = id.split('|')[0], x0 = ((I().camp.get(c0) || {}).entregables || []).find(y => y.id === id.split('|')[1]), n = await enEntregable(id, y => y.estado !== 'hecho' && y.estado !== 'aprobado', fn);
      if (!n) { avisa('No se ha podido guardar. Vuelve a intentarlo.', { key: 'pt-ret' }); await p.refrescar(); return; }
      const paso = p.H.u[p.H.u.length - 1]; await visto; await p.refrescar();
      avisa(txt(x0.nombre || 'Entregable'), { action: 'Deshacer', ms: 6000, key: 'pt-ret', onAction: async () => { if (p.H.u[p.H.u.length - 1] === paso) await p.deshacer(false); else avisa('Ha cambiado algo después: deshazlo con ⌘Z o en su campaña.', { key: 'pt-ret' }); await p.refrescar(); } });
    };
    const dia = d => (ent ? enSu(y => { delete y.d; y.fecha = d; }, t => `«${t}» pasa ${alDia(d, hoy)}.`) : pasar([id], d));
    if (k === 'pt-rtod') { await pasar(retrasadas(datos(p.calcular(p.D))).filter(x => x.k).map(x => x.k.id), hoy); foco(); return; }
    if (k === 'pt-rok') {
      visto = hechoYa(el, e); p.alVer(visto);
      if (ent) await enSu(y => { y.estado = 'hecho'; }, t => `«${t}», hecho.`);
      else { const r = p.TK.get(id), antes = r && p.copia(r); if (r && (await p.marcar(id, true))) { const paso = p.H.u[p.H.u.length - 1], luego = p.copia(p.TK.get(id)); await visto; p.repasar(); avisa(`«${r.txt}», hecha.`, { action: 'Deshacer', ms: 6000, key: 'pt-ret', onAction: () => volver(paso, [antes], [luego]) }); } else await p.refrescar(); }
    } else if (k === 'pt-rdel') { if (ent) await enSu((y, r) => { r.entregables = r.entregables.filter(z => z !== y); }, t => `«${t}», borrado.`); else await p.eliminar(id); }
    else if (k === 'pt-rdia') {
      const v = el.dataset.v; if (v === 'otro') { p.pedirFecha(el.getBoundingClientRect(), { valor: '', alCerrar: () => { const b = venEl() && venEl().querySelector(`.pt-rf[data-id="${window.CSS.escape(id)}"] [data-v="otro"]`); if (b && (!D.activeElement || D.activeElement === D.body)) b.focus({ preventScroll: true }); } }, x => { if (x) dia(x).then(foco); }); return; }
      await dia(v === 'hoy' ? hoy : v === 'man' ? p.addD(hoy, 1) : '');
    }
    foco();
  }
  // ---- /inicio-mesa · lote 6 ----

  // ---- inicio-mesa · lote 9 ----
  // ---------- «Tu día» (D-964 a D-974) ----------
  // Lo que se mira está en `st.td` (personal.js): { v: 'd' un día, 's' una semana, 'm' este mes, 't' todo; d: '' hoy, 'sin' sin fecha, o un día; l: el lunes de su
  // semana, '' la de hoy; solo: hoy sin «Mañana» }. Cada cambio es un objeto nuevo: con él, la lista se vuelve a colocar. Nunca salen publicaciones
  const DIAM = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const horaYa = () => I().localTime(new Date(I().ahora()).toISOString());
  function miraD(hoy) {
    const p = P(), t = p.st.td, esta = cuentas.lunes(hoy), v = t.v, l = v === 'd' && t.d && t.d !== 'sin' ? cuentas.lunes(t.d) : t.l || esta, d = v !== 'd' ? '' : t.d || hoy, es = d === hoy, otra = l !== esta;
    const [d0, d1] = v === 'd' ? [d, d] : v === 's' ? [otra ? l : hoy, p.addD(l, 6)] : v === 'm' ? [hoy, p.addD(mesMas(hoy.slice(0, 7), 1) + '-01', -1)] : [hoy, '9999-12-31'];
    return { v, d, l, d0, d1, es, otra, sin: d === 'sin', casa: es && !otra, man: es && !t.solo, tarde: es || (v !== 'd' && !otra) };   // tarde: con lo de hoy delante, la línea «Retrasadas»
  }
  const tramoTxt = (l, u) => `${l.slice(0, 7) === u.slice(0, 7) ? +l.slice(8) : P().corto(l)} – ${P().corto(u)}`;
  const tituloD = (m, hoy) => (m.v === 'm' ? May(P().MESL[+hoy.slice(5, 7) - 1]) : m.v === 't' ? 'Todo' : m.v === 's' ? tramoTxt(m.l, P().addD(m.l, 6)) : m.sin ? 'Sin fecha' : m.es ? 'Tu día' : `${DIAM[P().dow(m.d)]} ${+m.d.slice(8)}`);
  const cosaD = k => { const u = k.fecha ? P().ultDia(k) : ''; return { k, dia: k.fecha || '', u, hora: !k.camp && /^\d{2}:\d{2}$/.test(k.hora || '') ? k.hora : '', hecha: !!k.hecha, ya: !!k.hecha && !P().saliendo(k.id), c: k.creada }; };
  const cuentaD = k => P().ve(P().clis(k), k.camp ? 'campana' : 'tarea');   // false: de un cliente en pausa; se ve, y no cuenta
  const viejaD = (k, hoy) => !k.hecha && !k.espera && !!k.fecha && P().ultDia(k) < hoy && !cuentaD(k);   // tarde y fuera de «Retrasadas»: va con lo de hoy, lo primero (D-974), como en la ventana
  // todo lo que puede salir, y lo que mira ahora (`dentro`, para las cifras del filtro). Lo hecho sin fecha, solo el día en que se hizo
  function cosasD(R) {
    const p = P(), hoy = R.hoy, m = miraD(hoy), l = [...p.enLista(), ...p.entregablesV()].filter(k => k.fecha || !k.hecha || I().localDay(k.hecha) === hoy), nota = p.sueltas(), hasta = m.man ? p.addD(hoy, 1) : m.d1;
    const sin = m.sin || m.v === 't';
    return { l, nota, dentro: [...l.filter(k => (k.fecha ? (!m.sin && k.fecha <= hasta && p.ultDia(k) >= m.d0) || (m.tarde && viejaD(k, hoy)) : sin)), ...(sin ? nota : [])] };
  }
  // Una fila: su hora, su círculo, lo que es y, a la derecha, sus subtareas, cuántos días dura y de quién es. Detrás del nombre, si lleva detalles o foto
  function filaD(x, dia, hoy, ahora) {
    const p = P(), k = x.k, id = esc(k.id), nota = k.tipo === 'nota', n = nota ? p.tituloN(k.txt) : null, t = nota ? n.t : k.txt || 'Sin título', h = x.h || '';
    const quieta = x.hecha || k.espera, pas = !quieta && !!x.u && x.u < hoy, tarde = !quieta && dia === hoy && h && h < ahora, dias = x.u > x.dia ? p.difD(x.dia, x.u) + 1 : 0;
    const su = k.subtareas || [], nh = su.filter(y => y.hecha).length, hs = `${nh} de ${su.length} subtareas hechas`, mas = (su.length ? ` · ${hs}` : '') + (dias ? ` · ${p.tramo(k)}` : ''), dice = pas ? 'retrasada' : tarde ? 'ya ha pasado su hora' : '', cl = p.clis(k).filter(p.cliOk), det = nota ? n.mas : p.conTxt(k.detalles), fo = (k.fotos || []).length;
    const abre = k.camp ? `data-pp="campana" data-cmp="${esc(k.camp)}"` : 'data-pp="tver"', que = k.tipo === 'sesion' ? (p.esReunion(k) ? ['reunion', 'Reunión'] : ['sesion', 'Sesión']) : k.camp ? ['campana', `Campaña: ${k.de}`] : null;
    const casilla = nota ? `<span class="pt-dn" title="Nota">${p.ICO.nota}</span>` : k.apr ? `<span class="pt-dn ok" title="Aprobado por el cliente">${p.ICO.hecho}</span>`
      : `<input type="checkbox" class="pp-ck" data-pp="${k.camp ? 'pt-dent' : 'ck'}" data-id="${id}" data-r="${dia}"${x.hecha ? ' checked' : ''} aria-label="${esc(`Hecha: ${t}`)}">`;
    return `<div class="pt-df${x.hecha ? ' hecha' : ''}${pas ? ' pas' : ''}${tarde ? ' tarde' : ''}${su.length || dias || (pas && dia === hoy) ? ' mas' : ''}${su.length && dias ? ' mas2' : ''}" ${nota ? `data-nid="${id}"` : k.camp ? `data-id="${id}" ${abre}` : `data-tid="${id}"`} data-k="${dia}"${h ? ` data-h="${h}"` : ''}>${h ? `<span class="pt-dh">${h}</span>` : ''}${casilla}`
      + `<span class="pt-dx"><span class="pt-dt" ${abre} data-id="${id}" data-r="${dia}" tabindex="0" role="button"${nota || dice ? ` aria-label="${nota ? 'Nota: ' : ''}${esc(t)}${dice ? ', ' + dice : ''}"` : ''} title="${esc(t + mas)}">${que ? `<i title="${esc(que[1])}">${p.ICO[que[0]]}</i>` : ''}<span>${esc(t)}</span></span>${det ? `<i class="pt-di" title="Con detalles">${p.ICO.texto}</i>` : ''}${fo ? `<i class="pt-di" title="${fo === 1 ? 'Con una foto' : `Con ${fo} fotos`}">${p.ICO.foto}</i>` : ''}</span>`
      + (su.length ? `<span class="pt-ds" title="${hs}"><span aria-hidden="true"><i style="width:${Math.round(nh / su.length * 100)}%"></i></span>${nh}/${su.length}</span>` : '') + (dias ? `<b class="pt-dd" title="${esc(p.tramo(k))}">${dias} días</b>` : pas && dia === hoy ? `<b class="pt-dd" title="${esc(diaLargo(x.u))}">${p.corto(x.u)}</b>` : '')
      + (cl.length ? `<span class="pt-da" title="${esc(cl.map(nombre).join(' · '))}">${cl.length < 3 ? cl.map(c => p.avatar(c, 'xs')).join('') : p.avatarN(cl)}<span class="pt-voz">${esc(cl.map(nombre).join(' y '))}</span></span>` : '') + `</div>`;
  }
  const cuantosD = l => { const n = l.filter(x => !x.hecha && !x.k.espera && cuentaD(x.k)).length;   // lo mismo que «Mañana» en la tarjeta Hoy
    return n ? ` <span>${n}</span>` : ''; };
  // La raya no dice aquí su hora: la pone `trasDia`, y cada minuto se cambia sola sin dibujar la página. Solo se dibuja si adelanta a algo
  function listaD(R, m, con) {
    const p = P(), hoy = R.hoy, ahora = horaYa(), man = p.addD(hoy, 1), C = cosasD(R), sigue = k => p.saliendo(k.id), l = C.l.filter(k => p.pasaV(k) || (sigue(k) && p.pasaV(k, { ...p.st.tf, noh: false }))).map(cosaD);
    const filas = (a, dia) => a.map(x => filaD(x, dia, hoy, ahora)).join(''), viejas = a => a.filter(x => viejaD(x.k, hoy)).sort((y, z) => y.dia.localeCompare(z.dia)), nada = t => `<p class="pt-dv">${t}${con}.</p>`;
    if (m.es) {
      const h = cuentas.conRaya(l, hoy, ahora), v = viejas(l), a = m.man ? cuentas.delDia(l, man) : [];
      return filas(v, hoy) + filas(h.antes, hoy) + `<div class="pt-ah" data-k="ahora" data-dia="${hoy}" data-propio></div>` + (filas(h.quedan, hoy) || (h.antes.length || v.length ? '<p class="pt-dv">Nada más por hoy.</p>' : nada('Nada para hoy'))) + (a.length ? `<h3 class="pt-dg">Mañana${cuantosD(a)}</h3>${filas(a, man)}` : '');
    }
    const sin = () => { const s = l.filter(x => !x.dia).sort((a, b) => a.ya - b.ya || String(a.c || '').localeCompare(String(b.c || ''))), n = C.nota.filter(k => p.pasaV(k)).map(cosaD); return [...s, ...n]; };   // las notas que quedan sueltas, al final (D-761)
    if (m.v === 'd') return filas(m.sin ? sin() : cuentas.delDia(l, m.d), m.sin ? '' : m.d) || nada(m.sin ? 'Nada sin fecha' : 'Nada para este día');
    const D7 = cuentas.porDias(l, m.d0, m.d1, p.addD), v7 = m.tarde ? viejas(l) : []; if (v7.length) { if (D7.length && D7[0].dia === hoy) D7[0].l.unshift(...v7); else D7.unshift({ dia: hoy, l: v7 }); }
    const G2 = D7.map(g => [g.dia === hoy ? 'Hoy' : g.dia === man ? 'Mañana' : `${DIAM[p.dow(g.dia)]} ${g.dia.slice(0, 7) === hoy.slice(0, 7) ? +g.dia.slice(8) : p.corto(g.dia)}${g.dia.slice(0, 4) === hoy.slice(0, 4) ? '' : ' ' + g.dia.slice(0, 4)}`, g.l, g.dia]);
    if (m.v === 't') { const s = sin(); if (s.length) G2.push(['Sin fecha', s, '']); }
    return G2.map(([t, a, dia]) => `<h3 class="pt-dg">${t}${cuantosD(a)}</h3>${filas(a, dia)}`).join('') || nada('Nada en estos días');
  }
  function diaHTML(R) {
    const p = P(), hoy = R.hoy; fLimpia(); const m = miraD(hoy), ef = etiqueta(), et = !(m.es && p.st.td.solo) ? ef : 'Solo hoy' + (ef ? `, ${ef.charAt(0).toLowerCase()}${ef.slice(1)}` : ''), n = m.tarde ? cuentas.retrasadas(datos(R)).filter(porFiltro).length : 0;
    const ir = (d, t) => `<button type="button" class="pt-dir" data-pp="pt-dsem" data-v="${d}" aria-label="${t}" title="${t}">${p.ICO.der}</button>`;
    const dias = Array.from({ length: 7 }, (x, i) => p.addD(m.l, i)).map(d => `<button type="button" class="${d === hoy ? 'hoy' : d < hoy ? 'ant' : ''}" data-pp="pt-ddia" data-v="${d}" aria-pressed="${m.d === d}"${d === hoy ? ' aria-current="date"' : ''} aria-label="${diaLargo(d)}"><small>${INI[p.dow(d)]}</small><b>${+d.slice(8)}</b></button>`).join('');
    return `<section class="pt-t pt-dia pp-tareas" data-t="dia" data-k="dia"><div class="pt-h${et && !m.casa ? ' mu' : ''}"><h2><button type="button" class="pt-dti" data-pp="pt-tar" aria-haspopup="dialog" title="Abrir las tareas por semana y por mes"><span>${esc(tituloD(m, hoy))}</span>${p.ICO.der}</button></h2>${botonF('pt-dfil', 'pt-dfqx', 'fdia', et)}${m.casa ? '' : '<button type="button" class="pt-dho" data-pp="pt-dcasa">Hoy</button>'}</div>`
      + p.nuevaHTML(false)
      + `<div class="pt-tira" role="group" aria-label="Qué día se ve">${ir(-1, 'Semana anterior')}<button type="button" class="pt-dsf" data-pp="pt-ddia" data-v="sin" aria-pressed="${m.sin}" aria-label="Sin fecha" title="Lo que no tiene fecha">${p.ICO.fechaX}</button>${dias}${ir(1, 'Semana siguiente')}</div>`
      + (n ? `<button type="button" class="pt-vre pt-dre" data-pp="pt-retr" title="Ver lo que se ha pasado"><b>Retrasadas</b> <span>${n}</span>${p.ICO.der}</button>` : '')
      + `<div class="pt-baj" data-k="lista">${listaD(R, m, ef ? ' con este filtro' : '')}<div class="pt-hu" data-k="hueco" data-propio aria-hidden="true"></div></div></section>`;
  }
  // ----- lo que se elige: otro día, otra semana, «Cuándo», y volver a hoy
  const ponD = o => { const p = P(); p.st.td = { ...p.TD0, ...o }; p.pintar(); p.camposNueva(false); };   // la pastilla del campo dice el día que se mira
  const CUA = [['hoy', 'Solo hoy'], ['sem', 'Esta semana'], ['mes', 'Este mes'], ['todo', 'Todos los días']];
  const cuaOn = () => { const t = P().st.td; return t.solo ? 'hoy' : t.v === 's' ? (miraD(I().hoy()).otra ? '' : 'sem') : { m: 'mes', t: 'todo' }[t.v] || ''; };
  const cuaIni = () => { const m = miraD(I().hoy()); return m.es || cuaOn() ? 'Hoy y mañana' : tituloD(m, I().hoy()); };   // la primera: lo que se ve sin tocar «Cuándo»
  function cua(v) { if (!v) { if (cuaOn()) ponD({}); return; } ponD(v === cuaOn() ? {} : { hoy: { solo: true }, sem: { v: 's' }, mes: { v: 'm' }, todo: { v: 't' } }[v]); }
  const lunesD = l => (l === cuentas.lunes(I().hoy()) ? '' : l);
  function clicD(k, el) {
    const p = P(), hoy = I().hoy(), m = miraD(hoy), v = el.dataset.v;
    if (k === 'pt-ddia') ponD(v === 'sin' ? { d: 'sin' } : { d: v === hoy ? '' : v, l: lunesD(cuentas.lunes(v)) });
    else if (k === 'pt-dsem') { const l = lunesD(p.addD(m.l, 7 * +v)); ponD(l ? { v: 's', l } : {}); }
    else if (k === 'pt-dcasa') { ponD({}); const b = enPag('.pt-dia .hoy'); if (b && (!D.activeElement || D.activeElement === D.body)) b.focus({ preventScroll: true }); }
    else if (k === 'pt-dfil') { if (G) cerrar(true); else filtroAbrir(true); }
    else if (k === 'pt-dfqx') fuera1(true);
  }
  // Un entregable de campaña, hecho o por hacer: un paso del ⌘Z de la página, como en su campaña. Si no se guarda, su casilla vuelve a como estaba
  const ERA = new Map();   // cómo estaba cada uno antes de marcarlo aquí: desmarcarlo lo deja igual
  async function marcaEnt(el) {
    const p = P(), si = el.checked, id = el.dataset.id, n = await enEntregable(id, y => y.estado !== 'aprobado' && (y.estado === 'hecho') !== si, y => { if (si) { ERA.set(id, y.estado); y.estado = 'hecho'; } else { y.estado = ERA.get(id) || 'pendiente'; ERA.delete(id); } });
    if (!n) { el.checked = !si; avisa('No se ha podido guardar. Vuelve a intentarlo.', { key: 'pt-dent' }); } await p.refrescar();
  }
  // El día de una tarea nueva si no se ha elegido otro (D-970): el que se mira, nunca uno pasado; sin día elegido, el lunes de esa semana; en «Sin fecha», ninguno
  const baseDia = () => { const hoy = I().hoy(), m = miraD(hoy), d = m.v === 'd' ? m.d : m.otra ? m.l : hoy; return d === 'sin' ? '' : d < hoy ? hoy : d; };
  // Creada en el campo: se trae a la vista y se enciende un momento; si no está entre lo que se mira, se dice a qué día ha ido
  function creada(r) {
    const li = listaEl(), f = li && li.querySelector(`.pt-df[data-tid="${window.CSS.escape(r.id)}"]`);
    if (!f) { avisa(`«${r.txt}» está creada${r.fecha ? `, para ${r.fecha === I().hoy() ? 'hoy' : 'el ' + elDia(r.fecha)}` : ', sin fecha'}.`, { key: 'pp-novev', ms: 6000, action: 'Ver', onAction: () => { const h = I().hoy(); ponD(!r.fecha ? { d: 'sin' } : { d: r.fecha === h ? '' : r.fecha, l: lunesD(cuentas.lunes(r.fecha)) }); if (listaEl() && listaEl().querySelector(`.pt-df[data-tid="${window.CSS.escape(r.id)}"]`)) creada(r); } }); return; }
    const a = f.getBoundingClientRect(), b = li.getBoundingClientRect(); if (seBaja(li)) { if (a.top < b.top + 24 || a.bottom > b.bottom - 8) { li.scrollTop += a.top - b.top - 90; alMano = true; ySuyo = li.scrollTop; } } else f.scrollIntoView({ block: 'nearest' });
    if (f.animate) { const c = getComputedStyle(P().page).getPropertyValue('--acc-soft').trim(); f.animate([{ backgroundColor: c }, { backgroundColor: c, offset: .45 }, { backgroundColor: 'transparent' }], { duration: 1500, easing: 'ease-out' }); }
  }
  // ----- la lista: dónde se queda
  // Se coloca sola con la raya siempre a la misma altura, o más arriba si hay algo atrasado de hoy que ver; en cuanto él la mueve, ya no. Vuelve a colocarse al abrir la
  // página, al volver a hoy, al cambiar lo que se mira o el filtro y a medianoche
  let alMano = false, diaDe = '', tdDe = null, tfDe = null, puesto = 0, altoDe = 0, ySuyo = 0, liDe = null, tRaya = 0, RO = null;
  const listaEl = () => enPag('.pt-dia .pt-baj'), seBaja = li => getComputedStyle(li).overflowY === 'auto';
  function rayaPon() { const a = enPag('.pt-dia .pt-ah'); if (!a) return null; const t = `${horaYa()}, ahora`; if (a.textContent !== t) a.textContent = t; return a; }
  function coloca(auto) {
    const li = listaEl(); if (!li) return; const hu = li.querySelector('.pt-hu'), a = li.querySelector('.pt-ah'), baja = seBaja(li), b = li.getBoundingClientRect(), y = e => e.getBoundingClientRect().top - b.top + li.scrollTop;
    let va = 0; if (a && baja) { const y0 = y(a), la = li.querySelector('.pt-df.tarde'); va = y0 - 46; if (la) va = Math.min(va, y(la) - 8); va = Math.round(Math.max(0, y0 - 170, va)); }
    const alto = baja && a ? Math.max(0, Math.ceil(va + li.clientHeight - y(hu))) + 'px' : '0px'; if (hu.style.height !== alto) hu.style.height = alto;
    altoDe = li.clientHeight; if (auto && baja && Math.abs(li.scrollTop - va) >= 1) li.scrollTop = va; puesto = li.scrollTop; if (auto) ySuyo = puesto;
  }
  const borra = li => li.classList.toggle('cor', li.scrollTop > 2);   // con algo por encima, su borde se desvanece
  function trasDia(enInicio) {
    const p = P(), l = enInicio && p.page ? [...p.page.querySelectorAll('.pt-baj')] : [];
    for (const li of l) { if (!li._pt) { li._pt = true; li.addEventListener('scroll', () => { borra(li); if (li !== listaEl()) return; if (li.clientHeight !== altoDe) { coloca(!alMano); return; } if (Math.abs(li.scrollTop - puesto) > 1) { alMano = true; ySuyo = puesto = li.scrollTop; } }, { passive: true }); } borra(li); }
    const li = l.length ? listaEl() : null; if (!li) { liDe = null; clearTimeout(tRaya); return; }
    if (tdDe !== p.st.td || tfDe !== p.st.tf || diaDe !== I().hoy()) { tdDe = p.st.td; tfDe = p.st.tf; diaDe = I().hoy(); alMano = false; if (!li.querySelector('.pt-ah')) li.scrollTop = 0; }
    const nueva = li !== liDe; liDe = li; const ra = rayaPon(); if (ra) ra.dataset.dia = I().hoy(); coloca(!alMano); if (nueva && alMano) { li.scrollTop = ySuyo; puesto = li.scrollTop; }   // de vuelta de la página de un cliente: donde estaba
    if (nueva && window.ResizeObserver) { if (RO) RO.disconnect(); RO = new ResizeObserver(() => { const x = listaEl(); if (x && x.clientHeight !== altoDe) coloca(!alMano); }); RO.observe(li); }
    borra(li); reloj();
  }
  // cada minuto en punto: la hora de la raya y, si ha llegado a algo o ha cambiado el día, la página otra vez, en su sitio
  function reloj() { clearTimeout(tRaya); if (enPag('.pt-dia .pt-ah')) tRaya = setTimeout(minuto, 60030 - (I().ahora() % 60000)); }
  function minuto() {
    const p = P(); if (!p.st.on) return; const a = rayaPon(), li = listaEl(), h = horaYa(); if (!a || !li) return;
    let n = a.nextElementSibling, pasa = a.dataset.dia !== I().hoy(); for (; n && !pasa && n.matches('.pt-df'); n = n.nextElementSibling) if (n.dataset.h && n.dataset.h < h) pasa = true;
    if (pasa) { const sobre = li.matches(':hover'), era = alMano; if (sobre) alMano = true; p.repasar(); if (sobre) alMano = era; }   // con el ratón encima, lo que iba a pulsar no se le va de debajo
    reloj();
  }
  // ---- /inicio-mesa · lote 9 ----

  // ---------- los clics ----------
  const enPag = sel => P().page && P().page.querySelector(sel);
  // Al cobrar una, la siguiente ocupa su sitio: un doble clic, o la tecla Intro sin soltar, no la cobran; si era la última, tampoco abre
  // Ingresos encima del «Deshacer». Con el teclado, el foco va al título de la tarjeta, nunca al círculo de la siguiente
  let tCobro = -1e9;
  const hechoYa = (el, e) => { const m = I().mueve; return m && m.boton ? m.boton.hecho(el, e) : null; };   // su círculo se llena y su visto se dibuja antes de que la fila se vaya (D-1194)
  const seguida = e => (e && e.detail > 1) || performance.now() - tCobro < 500;
  const alTitulo = () => { const a = D.activeElement, t = enPag('.pt-t[data-t="cob"] h2'); if (t && (!a || a === D.body)) (t.querySelector('button') || t).focus({ preventScroll: true }); };
  function clic(k, el, e) {
    const p = P();
    if (k === 'pt-prog') venAbrir('prog');
    else if (k === 'pt-esp') venAbrir('esp');
    else if (k === 'pt-cob') { if (I().finanzas && !seguida(e)) I().finanzas.ir('ingresos'); }
    else if (k === 'pt-cobrar') { const ya = seguida(e) || el.classList.contains('va'); tCobro = performance.now(); if (!ya) { unaVez(e); p.alVer(hechoYa(el, e)); p.cobrar(el.dataset.id).then(ok => { if (!ok) el.classList.remove('va'); if (e && !e.detail) alTitulo(); }); } }   // si era la última, la tarjeta se encoge y sube la de debajo
    else if (k === 'pt-dent') unaVez(e);
    else if (k === 'pt-tar') { const hoy = I().hoy(), m = miraD(hoy); venAbrir('tareas', { vista: m.v === 'm' ? 'mes' : 'semana', sem: Math.round(p.difD(cuentas.lunes(hoy), m.l) / 7) }); }   // por lo que se está mirando
    else if (k === 'pt-retr') venAbrir('retr', { dia: !!el.closest('.pt-dia') });
    else if (/^pt-d(dia|sem|casa|fil|fqx)$/.test(k)) clicD(k, el);
    else if (k === 'pt-cfil') { if (G) cerrar(true); else cliFiltroAbrir(); }
    else if (k === 'pt-cfqx') { cerrar(false, true); sinFiltroCli(); const b = botonCli(); if (b) b.focus({ preventScroll: true }); }
    else if (k === 'pt-ccr') copiarCrear(el.dataset.t);
    else if (k === 'pt-avf') { p.st.avf = p.st.avf === el.dataset.v ? '' : el.dataset.v; p.pintar(); }
    else if (k === 'pt-avn') { p.st.avn = !p.st.avn; p.pintar(); }
    else if (k === 'pt-vcer') { if (velo && el.matches('.pt-fon')) velo = false; else venCerrar(true); }   // con un filtro abierto, un clic fuera cierra solo el filtro
    else if (V && VENTANAS[V.k].clic) VENTANAS[V.k].clic(k, el, e);
    else if (k === 'pt-hoy') {
      if (G) return cerrar(true);
      abrir({ de: 'hoy', ancla: () => enPag('[data-pp="pt-hoy"]'), nombre: 'Qué enseña Hoy', opciones: DE, valor: p.st.hq, alMover: v => { p.st.hq = v; p.pintar(); }, alCerrar: () => p.pintar() }); p.pintar();
    }
  }

  const CSS = `
/* ---- inicio-mesa · lote 10 ---- */
/* el + de la barra con la Mesa delante (D-976, D-977). Su botón es el de Finanzas, letra incluida (700, la que lleva allí): sale encima y no se nota el cambio */
#mesa .pt-mas{position:fixed;inset:0;z-index:110;--mas:.34s cubic-bezier(.32,.72,0,1)}
#mesa .pt-mve{position:absolute;inset:0;background:rgba(0,0,0,.42);opacity:0;transition:opacity var(--mas)}#mesa .pt-mas.ab .pt-mve{opacity:1}
#mesa .pt-mbo{position:absolute;box-sizing:border-box;display:flex;align-items:center;gap:11px;margin:0;padding:0 11px;border:0;border-radius:10px;overflow:hidden;background:var(--acc);color:#FFF;font:inherit;font-size:14px;font-weight:700;line-height:1.3;white-space:nowrap;text-align:left;cursor:pointer;transition:transform .12s ease-out}
#mesa .pt-mbo svg{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:transform var(--mas),scale .12s ease-out}#mesa .pt-mas.ab .pt-mbo svg{transform:rotate(45deg)}
#mesa .pt-mbo:not(.fila) :is(span,kbd){display:none}#mesa .pt-mbo kbd{display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;min-width:20px;height:20px;margin-left:auto;padding:0 5px;border-radius:6px;background:rgba(22,17,14,.2);font:600 11.5px/1 -apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif;transition:opacity .14s}#mesa .pt-mas.ab kbd{opacity:0}
#mesa .pt-mbo:hover{background:#A3472F}#mesa .pt-mbo:not(.fila):active{transform:scale(.93)}#mesa .pt-mbo.fila:active svg{scale:.93}#mesa .pt-mbo:focus-visible{outline:2px solid #FFF;outline-offset:-4px}
#mesa .pt-mem{position:absolute;box-sizing:border-box;width:222px;padding:8px;border-radius:26px;overflow:hidden;outline:none;background:var(--panel-2);box-shadow:0 18px 50px rgba(0,0,0,.34),0 0 0 1px var(--line);opacity:0;transform:scale(.86);transition:transform var(--mas),opacity .2s ease-out,height var(--mas)}#mesa .pt-mas.ab .pt-mem{opacity:1;transform:none}#mesa .pt-mas .pt-mem:focus-visible{outline:none}
#mesa .pt-mfi{display:flex;align-items:center;gap:11px;box-sizing:border-box;width:100%;height:46px;margin:0;padding:0 13px;border:0;border-radius:18px;background:none;font:inherit;font-size:15px;color:var(--ink);text-align:left;cursor:pointer;transition:background var(--d1) var(--ease),transform .12s ease-out}
#mesa .pt-mfi svg{flex:none;width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;color:var(--ink-2)}#mesa .pt-mfi i{display:inline-flex;margin-left:auto}#mesa .pt-mfi i svg{width:15px;height:15px;color:var(--mute)}#mesa .pt-mfi.vo{font-weight:600}#mesa .pt-mfi.vo svg{rotate:180deg}
#mesa .pt-mfi:hover{background:var(--bg-3)}#mesa .pt-mfi:active{transform:scale(.97)}#mesa .pt-mfi:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
#mesa .pt-mse{height:1px;margin:6px 13px;background:var(--line)}
@media (prefers-reduced-motion:reduce){#mesa .pt-mbo,#mesa .pt-mbo svg{transition:none}#mesa .pt-mem{transform:none;transition:opacity .2s ease-out}#mesa .pt-mve{transition:opacity .2s ease-out}}
@media print{#mesa .pt-mas{display:none}}
/* ---- inicio-mesa · lote 9 ---- */
/* «Tu día» (D-964 a D-971): el título abre la ventana de tareas; debajo, el campo, la semana, «Retrasadas» y la lista del día, por hora */
#mesa .pt-dia .pt-h{flex:none;justify-content:flex-start;gap:12px;min-height:28px}#mesa .pt-dia .pt-h h2{flex:0 1 auto;min-width:0;display:flex}
#mesa .pt-dti{display:inline-flex;align-items:center;gap:3px;min-width:0;height:28px;margin:0 0 0 -8px;padding:0 6px 0 8px;border:0;border-radius:15px;background:none;font:inherit;letter-spacing:inherit;color:inherit;white-space:nowrap;cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}#mesa .pt-dti span{min-width:0;overflow:hidden;text-overflow:ellipsis}#mesa .pt-dti svg{flex:none;width:13px;height:13px;color:var(--mute)}
#mesa .pt-dia .pt-bf{height:28px;margin-left:0}#mesa .pt-dia :is(.pt-bfb,.pt-bfx){height:28px;min-width:28px}#mesa .pt-dia .pt-bf:not(.act) .pt-bfb{padding:0}#mesa .pt-dia .pt-bf.act{flex-shrink:9999;min-width:58px;overflow:hidden}   /* antes que el título, encoge lo que dice el filtro */
#mesa .pt-dho{flex:none;height:28px;margin:0 0 0 auto;padding:0 12px;border:0;border-radius:var(--r-pill);background:var(--bg-2);font:inherit;font-size:13px;font-weight:600;color:var(--ink);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-dti:hover,#mesa .pt-dho:hover{background:var(--bg-3)}
#mesa .pt-dia .pp-nueva{flex:none;margin:10px 0 0}
#mesa .pt-tira{flex:none;display:grid;grid-template-columns:20px 44px repeat(7,minmax(0,1fr)) 20px;gap:2px;margin:10px -8px 6px}
#mesa .pt-tira button{display:grid;justify-items:center;align-content:center;min-width:0;min-height:38px;margin:0;padding:3px 0;border:0;border-radius:10px;background:none;font:inherit;line-height:1.2;color:var(--mute);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-tira small{font-size:11px}#mesa .pt-tira b{font-size:14px;font-weight:600;color:var(--ink)}#mesa .pt-tira .ant b{color:var(--mute)}#mesa .pt-tira .hoy b{color:var(--acc-ink)}
#mesa .pt-tira .pt-dsf{color:var(--ink)}#mesa .pt-dsf svg{width:27px;height:27px;stroke-width:1.7}#mesa .pt-dir svg{width:14px;height:14px}#mesa .pt-dir:first-child svg{rotate:180deg}
#mesa .pt-tira button:hover{background:var(--bg-2);--mute:var(--mute-p)}#mesa .pt-tira [aria-pressed="true"],#mesa .pt-tira [aria-pressed="true"]:hover{background:var(--bg-3);--mute:var(--ink-2);--acc-ink:color-mix(in srgb,var(--acc-ink-p) 92%,var(--ink))}
#mesa .pt-vre.pt-dre{width:100%;height:36px;margin:2px 0 4px;padding:0 10px 0 12px;border-radius:10px}#mesa .pt-dre svg{margin-left:auto}
#mesa :is(.pt-dti,.pt-dho,.pt-tira button):active{transform:scale(.96)}#mesa :is(.pt-dti,.pt-dho,.pt-tira button):focus-visible{outline:2px solid var(--focus);outline-offset:1px}#mesa .pt-dt:focus-visible{outline:2px solid var(--focus);outline-offset:3px;border-radius:4px}
#mesa .pt-df{position:relative;box-sizing:border-box;display:flex;align-items:center;gap:10px;min-height:43px;padding:5px 0;border-top:1px solid var(--line);font-size:14.5px;line-height:1.35;color:var(--ink);cursor:pointer}
#mesa .pt-df:first-child,#mesa :is(.pt-ah,.pt-dg,.pt-df.pas) + .pt-df{border-top-color:transparent}
#mesa .pt-df::before{content:'';position:absolute;z-index:0;inset:0 -8px;border-radius:10px;transition:background var(--d1) var(--ease)}#mesa .pt-df:not(.pas):hover::before{background:var(--bg-2)}#mesa .pt-df>*{position:relative}
#mesa .pt-dh{flex:none;width:40px;font-size:13.5px;font-weight:600;white-space:nowrap}
#mesa .pt-df .pp-ck{width:19px;height:19px;box-shadow:inset 0 0 0 1.6px var(--mute)}#mesa .pt-df .pp-ck::after{content:'';position:absolute;inset:-9px}#mesa .pt-df .pp-ck:hover{box-shadow:inset 0 0 0 1.6px var(--ok)}#mesa .pt-df .pp-ck:checked{background:var(--ok);box-shadow:none}#mesa .pt-df .pp-ck:checked::before{inset:3px;background:var(--panel)}
#mesa .pt-dn{flex:none;display:grid;place-items:center;width:19px;height:19px;color:var(--mute)}#mesa .pt-dn svg{width:16px;height:16px}#mesa .pt-dn.ok{border-radius:50%;background:var(--ok);color:var(--panel)}#mesa .pt-dn.ok svg{width:12px;height:12px;stroke-width:3}
#mesa .pt-dx{flex:1;min-width:0;display:flex;align-items:center;gap:6px}#mesa .pt-dt{flex:0 1 auto;min-width:0;display:flex;align-items:center;gap:5px;outline:none}#mesa .pt-dt>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mesa .pt-dt>i{flex:none;display:inline-flex;color:var(--chg)}#mesa .pt-dt svg{width:15px;height:15px}#mesa .pt-di{flex:none;display:inline-flex;color:var(--mute)}#mesa .pt-di svg{width:14px;height:14px}
#mesa .pt-ds{flex:none;display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--mute)}#mesa .pt-ds>span{width:38px;height:5px;border-radius:3px;overflow:hidden;background:var(--bg-3)}#mesa .pt-ds i{display:block;height:100%;border-radius:3px;background:var(--ok)}
#mesa .pt-df .pt-dd{flex:none;font-size:13px;font-weight:600;white-space:nowrap}#mesa .pt-da{flex:none;display:inline-flex;align-items:center}#mesa .pt-da .pp-ava{width:22px;height:22px;font-size:8.5px}#mesa .pt-da>.pp-ava+.pp-ava{margin-left:-6px;box-shadow:0 0 0 2px var(--panel)}
#mesa .pt-df.hecha :is(.pt-dh,.pt-dt,.pt-dt>i){font-weight:400;color:var(--mute)}#mesa .pt-df.hecha .pt-dt>span{text-decoration:line-through}#mesa .pt-df.tarde .pt-dh{color:var(--chg)}
#mesa .pt-df.pas{min-height:41px;margin:3px -8px;padding:5px 8px 5px 11px;border-top:0;border-radius:9px;background:var(--red-soft);box-shadow:inset 3px 0 0 var(--red)}#mesa .pt-df.pas:hover{box-shadow:inset 3px 0 0 var(--red),inset 0 0 0 1px var(--red)}#mesa .pt-df.pas .pp-ck:not(:checked){background:var(--panel)}
#mesa .pt-df:is(.pas,:hover){--mute:var(--mute-p)}#mesa .pt-df.pp-drop{box-shadow:0 0 0 2px var(--acc);border-radius:9px}
#mesa .pt-ah{display:flex;align-items:center;gap:8px;height:18px;font-size:11.5px;font-weight:600;line-height:18px;white-space:nowrap;color:var(--acc-ink)}#mesa .pt-ah::after{content:'';flex:1;height:2px;border-radius:1px;background:currentColor}
#mesa .pt-dia .pt-dg{margin:11px 0 3px;font-size:13.5px;font-weight:600;line-height:1.35;letter-spacing:-.01em;color:var(--ink)}#mesa .pt-dia .pt-dg:first-child{margin-top:4px}#mesa .pt-dg span{margin-left:4px;font-weight:400;color:var(--mute)}
#mesa .pt-baj .pt-dv{margin:0;padding:10px 0;font-size:14px;color:var(--mute)}
#mesa .pt-fdi .pt-fr{grid-template-columns:minmax(58px,86px) minmax(min(100% - 66px,196px),1fr)}#mesa .pt-fdi .pt-fr+.pt-fr{margin-top:3px}#mesa .pt-fdi .pt-rv.rcol>div{gap:6px}#mesa .pt-fdi .pt-fpi{margin-top:4px}
/* en una columna estrecha, el nombre manda (D-964): se quita la barra de las subtareas, después los iconos y, con subtareas, los días que dura; lo dice el nombre al pasar el ratón */
@container (max-width:350px){#mesa .pt-df.mas2 .pt-ds>span{display:none}}
@container (max-width:300px){#mesa .pt-df .pt-ds>span{display:none}#mesa :is(.pt-df.mas .pt-di,.pt-df.mas2 .pt-dd){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}#mesa .pt-dia .pt-h{gap:8px}#mesa .pt-h.mu .pt-dti{padding-right:2px}#mesa .pt-h.mu .pt-dti svg,#mesa .pt-h.mu .pt-bfb span{display:none}}
@container (max-width:232px){#mesa .pt-df{gap:8px}#mesa .pt-dh{width:37px;font-size:13px}#mesa .pt-dia .pt-h.mu{gap:6px}#mesa .pt-h.mu .pt-dho{padding:0 9px}}
/* ---- /inicio-mesa · lote 9 ---- */
/* Avisos (D-930): la nube, los cuatro botones y las filas */
#mesa .pt-av4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;max-width:560px;margin:3px -6px 11px;flex:none}
#mesa .pt-av4 button{display:grid;justify-items:center;min-width:0;margin:0;padding:7px 0 6px;border:0;border-radius:12px;background:var(--bg-2);font:inherit;font-size:12.5px;line-height:1.15;color:var(--mute);white-space:nowrap;cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-av4 b{font-size:19px;font-weight:800;letter-spacing:-.03em;color:var(--ink)}#mesa .pt-av4 .red{color:var(--red)}
#mesa .pt-av4 button:hover,#mesa .pt-av4 [aria-pressed="true"]{background:var(--bg-3);color:var(--ink-2)}#mesa .pt-av4 button:active{transform:scale(.97)}
#mesa .pt-av4 [aria-pressed="true"]{box-shadow:inset 0 0 0 1.6px var(--acc-ink);color:var(--ink)}#mesa .pt-av4 [aria-pressed="true"] span{font-weight:600}
#mesa :is(.pt-av4 button,.pt-avl):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .pp-avisos .pp-gt{margin:0 0 3px;padding:0;font-size:13.5px;letter-spacing:-.01em}
#mesa .pp-grupo + .pp-grupo{margin-top:12px}#mesa .pp-avisos .pp-lista{gap:0}#mesa .pp-avisos .pp-orden{margin:0;padding:8px 0}
#mesa .pt-ran{margin:6px 0 3px;font-size:13px;color:var(--mute)}
#mesa .pp-avisos .pp-mas{margin:3px 0 0 32px}
#mesa .pp-av{position:relative;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;min-height:52px;margin:0;padding:5px 0;border:0;border-top:1px solid var(--line);background:none;font:inherit;font-size:14.5px;line-height:1.35;color:var(--ink);text-align:left;cursor:pointer}
#mesa .pp-av:first-child,#mesa .pp-av.sinprog,#mesa .pp-av.sinprog + .pp-av{border-top-color:transparent}
#mesa .pp-av.pp-avinf{cursor:default}
#mesa .pp-av:not(.pp-avinf,.nubeav)::before{content:'';position:absolute;z-index:0;inset:0 -8px;border-radius:9px;transition:background var(--d1) var(--ease)}#mesa .pp-av:not(.sinprog):hover::before{background:var(--bg-2)}#mesa .pp-av>*{position:relative}
#mesa .pp-av.sinprog{width:calc(100% + 16px);margin:3px -8px;padding:5px 8px 5px 11px;border-radius:9px;box-shadow:inset 3px 0 0 var(--m)}#mesa .pp-av.sinprog::before{inset:0}
#mesa .pp-av:is(.pp-avhoy,.pp-avman){--m:var(--chg)}#mesa .pp-av.pp-avpas{--m:var(--red);background:var(--red-soft)}#mesa .pp-av.pp-avhoy{background:var(--chg-soft)}
#mesa .pp-av.sinprog:hover{box-shadow:inset 3px 0 0 var(--m),inset 0 0 0 1px var(--m)}
#mesa .pp-afoto{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:40px;border-radius:6px;overflow:hidden;background:var(--bg-2);color:var(--ink-2)}#mesa .pp-afoto.vacia{background:none}
#mesa .pp-afoto img{width:100%;height:100%;object-fit:cover;display:block}#mesa .pp-afoto svg{width:17px;height:17px}
#mesa .pp-avx{flex:1;min-width:0;outline:none}
#mesa .pp-av .pp-nm,#mesa .pp-av .pp-est{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mesa .pp-av .pp-nm{font-weight:400}#mesa .pp-av .pp-est{font-size:13px;color:var(--mute)}#mesa .pp-av .pp-est.ok{color:var(--ok)}#mesa .pp-av.sinprog .pp-est{color:var(--m)}#mesa .pp-av.largo .pp-est{white-space:normal}
#mesa .pp-av .pp-avs{flex:none}#mesa .pp-av .pp-ava{width:24px;height:24px}#mesa .pp-av .pp-ava:only-child{box-shadow:none}#mesa .pp-av.sinprog .pp-ava:not(.kit){background:var(--line)}
#mesa .pp-av.ses .pp-avx::after{content:'';position:absolute;inset:-6px -42px -6px -50px}#mesa .pp-av.ses:has(.pp-avx:focus-visible){outline:2px solid var(--focus);outline-offset:2px;border-radius:9px}
#mesa .pp-repro{z-index:1;flex:none;min-height:30px;padding:0 11px;font-size:12.5px}
#mesa .pp-repro svg{display:none;width:16px;height:16px}
/* en una columna estrecha, los cuatro botones se reparten por lo que dicen, y «Reprogramar» es su calendario: el nombre de la sesión se lee */
@container (max-width:300px){#mesa .pp-av .pp-repro{width:30px;padding:0;border-radius:50%}#mesa .pp-repro svg{display:block;flex:none}#mesa .pp-repro span{display:none}}
@container (max-width:335px){#mesa .pt-av4{display:flex;gap:4px;margin-inline:-10px}#mesa .pt-av4 button{flex:1 1 auto;padding-inline:3px;font-size:12px}}
#mesa .pt-avn{margin:4px 0 0}
#mesa .pt-avl{display:flex;align-items:center;gap:8px;width:calc(100% + 16px);min-height:38px;margin:0 -8px;padding:6px 8px;border:0;border-radius:9px;background:var(--chg-soft);font:inherit;font-size:13.5px;color:var(--chg);text-align:left;cursor:pointer}
#mesa .pt-avl span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mesa .pt-avl em{flex:none;font-style:normal;white-space:nowrap}#mesa .pt-avl svg{flex:none;width:16px;height:16px}#mesa .pt-avl svg:last-child{margin-left:auto;rotate:90deg;transition:rotate var(--d1) var(--ease)}#mesa .pt-avl[aria-expanded="true"] svg:last-child{rotate:270deg}
#mesa .pt-avl:hover{box-shadow:inset 0 0 0 1px var(--chg)}
#mesa .pt-avn .pp-gt{display:none}#mesa .pt-avn .pp-lista{gap:4px;margin:6px -8px 0}#mesa .pt-avn .nubeav{border:0;border-radius:9px;padding:5px 8px}
#mesa .pt-t{position:relative;display:flex;flex-direction:column;padding:15px 18px 14px;container-type:inline-size;transition:box-shadow var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-t.abre{cursor:pointer}
#mesa .pt-t.abre:hover{box-shadow:0 0 0 2px var(--line-strong)}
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
#mesa .pt-g{position:relative;display:inline-block;clip-path:inset(0 -6px)}#mesa .pt-g>span{display:inline-block}#mesa .pt-g::after{content:attr(data-o);position:absolute;left:0;top:0;white-space:nowrap}#mesa .pt-b i[data-va]{min-width:0}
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
#mesa .pt-o::before{content:'';position:absolute;inset:-8px}#mesa .pt-o svg{width:12px;height:12px;stroke-width:3}#mesa .pt-o:hover{border-color:var(--ok);color:var(--ok)}#mesa .pt-o.va{border-color:var(--ok);background:var(--ok);color:var(--panel)}
#mesa .pt-t .pt-no{margin:14px 0 0;font-size:13.5px;line-height:1.4;color:var(--ink-2)}
/* estrecha: el número baja, lo de la derecha se va debajo y del tercer cliente queda la foto; nada se corta */
@container (max-width:300px){#mesa .pt-n{font-size:32px}#mesa .pt-w{gap:4px}#mesa .pt-pil{padding:3px 8px;font-size:11.5px}#mesa .pt-t .pt-b{margin:10px 0 8px}#mesa .pt-f{gap:8px;font-size:13.5px}#mesa .pt-fn{gap:5px}#mesa .pt-fn small{font-size:12px}
#mesa .pt-q>span:nth-child(n+3)>span:last-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}
@container (max-width:232px){#mesa :is(.pt-t[data-t="prog"] .pt-r,.pt-q>span:nth-child(n+2)>span:last-child,.pt-fn small){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}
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
/* «Esperando al cliente» (D-922): del alto de lo que lleva, hasta donde quepa */
#mesa .pt-v[data-t="esp"]{max-width:920px;height:auto;max-height:100%}
#mesa .pt-vb .pt-eg{margin:4px 0 3px;font-size:13.5px;font-weight:800;line-height:1.35;color:var(--ink)}#mesa .pt-eg span{margin-left:4px;font-weight:400;color:var(--mute)}#mesa .pt-ef+.pt-eg,#mesa .pt-ev+.pt-eg{margin-top:11px}
#mesa .pt-ef{display:flex;align-items:center;gap:16px;padding:12px 0;border-top:1px solid var(--line)}
#mesa .pt-ef .pt-pf{flex:none;width:64px;height:80px;border-radius:9px}
#mesa .pt-ex{flex:1;min-width:0;overflow-wrap:anywhere}#mesa .pt-ex :is(h4,p){margin:0;font-size:14.5px;font-weight:400;line-height:1.35;color:var(--ink)}
#mesa .pt-ex h4{font-size:17px;font-weight:800;letter-spacing:-.01em}#mesa .pt-ex .s{font-size:13px;color:var(--mute)}#mesa .pt-ex .amb{color:var(--chg)}#mesa .pt-ex .mot{white-space:pre-line;color:var(--acc-ink)}
#mesa .pt-eb{flex:none;display:flex;flex-wrap:wrap;gap:8px}#mesa .pt-eb :is(.btn,.btn2){min-height:36px;padding:0 14px;font-size:13.5px;white-space:nowrap}#mesa [data-pp="pt-vcop"]{position:relative}#mesa [data-pp="pt-vcop"]>span{display:inline-block}#mesa .pt-cv{position:absolute;left:5px;top:50%;width:14px;height:14px;margin-top:-7px}#mesa .btn .pt-cv svg{display:block;width:14px;height:14px;stroke-width:2.2}#mesa [data-pp="pt-vcop"].ya>span{transform:translateX(7px)}#mesa .pt-eb .btn2{border-color:transparent;background:var(--bg-2)}#mesa .pt-eb .btn2:hover{border-color:transparent;background:var(--bg-3)}
#mesa .pt-vb .pt-ev{margin:0;padding:16px 0 14px;border-top:1px solid var(--line);font-size:14px;color:var(--mute)}
#mesa .pt-vb .pt-en{margin:0 0 12px;padding:10px 13px;border-radius:10px;background:var(--bg-2);font-size:13.5px;line-height:1.4;color:var(--ink-2)}
#mesa .pt-vl{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:6px 19px;min-height:24px;margin:12px 0 0;font-size:13px;color:var(--mute)}#mesa .pt-vl span{display:inline-flex;align-items:center;gap:7px}
#mesa .pt-vl i{box-sizing:border-box;width:16px;height:9px;border-radius:3px;background:var(--ok)}#mesa .pt-vl .es{background:var(--st-aprobar)}#mesa .pt-vl .no{background:none;border:1.6px solid var(--acc-ink)}#mesa .pt-vl .si{background:none;border:1.6px solid var(--line-strong)}
#mesa .pt-vs{display:inline-flex;align-items:center;gap:6px;margin:-4px -8px -4px auto;padding:4px 8px;border:0;border-radius:var(--r-pill);background:none;font-size:13.5px;font-weight:600;color:var(--acc-ink);cursor:pointer;transition:background var(--d1) var(--ease)}#mesa .pt-vs:hover{background:var(--bg-2)}#mesa .pt-vs svg{width:15px;height:15px}
#mesa :is(.pt-vi,.pt-vx,.pt-vf button):active{transform:scale(.96)}#mesa .pt-p:active{transform:scale(.985)}
#mesa :is(.pt-vi,.pt-vx,.pt-vf button,.pt-vs,.pt-p):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
@container (max-width:1240px){#mesa .pt-v7{gap:9px}#mesa .pt-p{grid-template-columns:36px minmax(0,1fr);gap:3px 7px;padding:7px 6px 7px 9px}#mesa .pt-pf{width:36px;height:46px}
#mesa .pt-pa{position:absolute;top:4px;left:7px}#mesa .pt-pa .pp-ava{width:18px;height:18px;font-size:7.5px;box-shadow:0 0 0 2px var(--bg-2)}}
/* estrecha: los días, uno debajo de otro, y sus cosas en fila */
@container (max-width:880px){#mesa .pt-v7{grid-template-columns:minmax(0,1fr);gap:16px}#mesa .pt-vd{grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}#mesa .pt-vd h3{grid-column:1/-1}#mesa .pt-p{grid-template-columns:46px minmax(0,1fr);gap:3px 9px}#mesa .pt-pf{width:46px;height:58px}#mesa .pt-pa{position:static}#mesa .pt-pa .pp-ava{width:20px;height:20px;font-size:8px;box-shadow:none}}
@container (max-width:640px){#mesa .pt-ef{flex-wrap:wrap;gap:10px 14px}#mesa .pt-ex{flex-basis:calc(100% - 78px)}#mesa .pt-eb{flex:1 1 100%;padding-left:78px}}
/* la de tareas (D-938): la semana o el mes, y «Sin fecha» a la izquierda */
#mesa .pt-v[data-t="tareas"]{max-height:840px}
#mesa .pt-vht{gap:8px 16px}#mesa .pt-vs2{flex:none;padding:3px;background:var(--bg-2)}#mesa .pt-vs2 button{min-height:26px;padding:0 13px;font-size:13.5px}#mesa .pt-vs2 button.on{font-weight:600;background:var(--bg-3)}
#mesa .pt-bf{flex:0 1 auto;min-width:0;display:inline-flex;align-items:center;height:30px;margin-left:-6px;border-radius:15px;color:var(--ink2,var(--ink-2))}#mesa .pt-bf.act{background:var(--acc-soft);color:var(--acc-ink-p)}
#mesa :is(.pt-bfb,.pt-bfx){display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:30px;height:30px;margin:0;padding:0 7px;border:0;border-radius:15px;background:none;font:inherit;font-size:13px;font-weight:600;white-space:nowrap;color:inherit;cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}
#mesa .pt-bfb svg{flex:none;width:16px;height:16px}#mesa .pt-bf.act .pt-bfb{min-width:0;padding:0 3px 0 9px}#mesa .pt-bfb span{min-width:0;max-width:240px;overflow:hidden;text-overflow:ellipsis}#mesa .pt-bfx{flex:none;min-width:26px;padding:0}#mesa .pt-bfx svg{width:13px;height:13px}
#mesa .pt-mf:is(.b1,.b2,.b3,circle){opacity:0}#mesa [aria-expanded="true"] .pt-mf{opacity:1}   /* open, its lines are sliders (D-1192): each in two, with its knob between; closed, the lines of always, whole */
#mesa [aria-expanded="true"] .pt-mf.a1{transform:translateX(1.217px) scaleX(.5944)}#mesa [aria-expanded="true"] .pt-mf.b1{transform:translateX(17.85px) scaleX(.15)}#mesa [aria-expanded="true"] .pt-mf.c1{transform:translateX(4px)}
#mesa [aria-expanded="true"] .pt-mf.a2{transform:translateX(1.11px) scaleX(.27)}#mesa [aria-expanded="true"] .pt-mf.b2{transform:translateX(2.81px) scaleX(1.07)}#mesa [aria-expanded="true"] .pt-mf.c2{transform:translateX(-4px)}
#mesa [aria-expanded="true"] .pt-mf.a3{transform:translateX(-18.75px) scaleX(2.175)}#mesa [aria-expanded="true"] .pt-mf.b3{transform:translateX(4.55px) scaleX(1.175)}#mesa [aria-expanded="true"] .pt-mf.c3{transform:translateX(2px)}
#mesa .pt-bf:not(.act) .pt-bfb:is(:hover,[aria-expanded="true"]){background:var(--bg-3);color:var(--ink)}#mesa .pt-bf.act :is(.pt-bfb,.pt-bfx):hover{background:color-mix(in srgb,var(--acc) 16%,transparent)}
#mesa .pt-vnv{flex:none;display:inline-flex;align-items:center;gap:4px;margin:0 auto}#mesa .pt-vnv .pt-vi{margin:0}#mesa .pt-vnv .pp-ant svg{rotate:180deg}#mesa .pt-vnv b{min-width:124px;padding:3px 6px;border-radius:8px;font-size:15px;font-weight:600;text-align:center;white-space:nowrap;cursor:default;-webkit-user-select:none;user-select:none}
#mesa .pt-vht .pt-vx{margin-left:0}
#mesa .pt-vt{flex:none;display:flex;gap:12px;margin:0 0 12px}#mesa .pt-vt .pp-nueva{flex:1;min-width:0;margin:0;border-radius:12px}
#mesa .pt-vre{flex:none;display:inline-flex;align-items:center;gap:7px;height:38px;margin:0;padding:0 12px 0 14px;border:0;border-radius:12px;background:var(--acc);font:inherit;font-size:13.5px;white-space:nowrap;color:var(--on-acc);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}#mesa .pt-vre b{font-weight:800}#mesa .pt-vre svg{width:15px;height:15px}#mesa .pt-vre:hover{background:var(--acc-hover)}
#mesa .pt-vtc{display:grid;grid-template-columns:176px minmax(0,1fr);gap:22px;align-content:stretch}#mesa .pt-vdd{min-width:0}
#mesa :is(.pt-bfb,.pt-bfx,.pt-vre):active{transform:scale(.96)}#mesa :is(.pt-bfb,.pt-bfx,.pt-vre,.pt-vnv b):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
@container (max-width:1100px){#mesa .pt-vtc{grid-template-columns:148px minmax(0,1fr);gap:14px}#mesa .pt-vtc .pp-sem{gap:7px}#mesa .pt-vtc .pp-fi:not(.pp-fb){gap:5px;padding:6px 7px;font-size:12.5px}}
@container (max-width:836px){#mesa .pt-vtc{grid-template-columns:minmax(0,1fr);gap:18px;align-content:start}#mesa .pt-vtc .pp-sin{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));align-items:start;padding-bottom:6px}#mesa .pt-vtc .pp-sin h3{grid-column:1/-1;position:static}#mesa .pt-vtc .pp-sem{gap:12px}#mesa .pt-vht{flex-wrap:wrap}#mesa .pt-vht h2{order:-2}#mesa .pt-vht .pt-vx{order:-1;margin-left:auto}#mesa .pt-vht .pt-vs2{margin-right:0}#mesa .pt-vht .pt-vnv{margin-right:0}
#mesa .pt-vht::before{content:'';flex-basis:100%;height:0;margin-top:-8px}}
@container (max-width:560px){#mesa .pt-vnv b{min-width:96px}#mesa .pt-bfb span{max-width:90px}}
/* su filtro (D-942): dos ruedas que marcan varias, una encima de otra. .pt-rv, la rueda, vale en cualquier sitio */
#mesa .pt-cas{flex:none;display:grid;place-items:center;box-sizing:border-box;width:17px;height:17px;border:1.6px solid var(--line-strong);border-radius:5px;color:transparent}#mesa .pt-cas svg{width:11px;height:11px;stroke-width:3.2}#mesa :is(.on,[aria-checked="true"])>.pt-cas,#mesa .on>.r-antes>.pt-cas{border-color:var(--acc);background:var(--acc);color:var(--on-acc)}
#mesa .pt-rv.rcol{--fila:34px;position:relative;box-sizing:border-box;height:114px;padding:40px 0;overflow:hidden scroll;overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;outline:none;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-mask-image:linear-gradient(transparent,#000 15%,#000 85%,transparent);mask-image:linear-gradient(transparent,#000 15%,#000 85%,transparent)}#mesa .pt-rv.rcol::-webkit-scrollbar{display:none}
#mesa .pt-rv.rcol>div{display:flex;align-items:center;justify-content:flex-start;gap:7px;height:34px;padding:0 9px;scroll-snap-align:center;font-size:14px;font-weight:400;line-height:1.2;color:var(--ink-2)}#mesa .pt-rv.rcol>.on{font-weight:600;color:var(--ink)}
#mesa .pt-rv .r-antes{display:contents;font-style:normal}#mesa .pt-rv span:last-child{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mesa .pt-rv em{order:3;flex:none;font-style:normal;font-size:12.5px;font-weight:400;color:var(--mute)}
#mesa .pt-ric{flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--bg-3);color:var(--ink-2)}#mesa .pt-ric svg{width:12px;height:12px}#mesa .pt-rv .pp-ava{width:20px;height:20px;font-size:8px}
#mesa .pt-fil{width:360px;max-width:calc((100vw - var(--md-barra, 0px)) - 16px);padding:14px 16px 12px;border-radius:16px;transform-origin:top left}#mesa .pt-fil.arriba{transform-origin:bottom left}
#mesa .pt-fr{display:grid;grid-template-columns:86px minmax(0,1fr);align-items:center;gap:8px}#mesa .pt-fr+.pt-fr{margin-top:5px}#mesa .pt-fr h3{margin:0;font-size:13px;font-weight:600;color:var(--ink)}
#mesa .pt-frr{position:relative}#mesa .pt-frr::before{content:'';position:absolute;left:0;right:0;top:40px;height:34px;border-radius:10px;background:var(--bg-3)}#mesa .pt-frr:has(.rcol:focus-visible)::before{box-shadow:inset 0 0 0 2px var(--focus)}#mesa .pt-frr .pt-ric{background:var(--bg-2)}#mesa .pt-frr[data-r="t"] .pt-ric{width:18px;background:none}#mesa .pt-frr[data-r="t"] .pt-ric svg{width:15px;height:15px}
#mesa .pt-fno{margin-top:8px;padding:6px 0;border-block:1px solid var(--line)}#mesa .pt-fno button{display:flex;align-items:center;gap:8px;width:100%;min-height:32px;margin:0;padding:0;border:0;border-radius:8px;background:none;font:inherit;font-size:14px;text-align:left;color:var(--ink-2);cursor:pointer}#mesa .pt-fno [aria-checked="true"]{font-weight:600;color:var(--ink)}
/* la ventana de la tarea nueva (D-956): el calendario, o la hora en su sitio, y al lado dos ruedas */
#mesa .pt-tdo{display:grid;grid-template-columns:262px 280px;gap:20px;width:590px;max-width:calc((100vw - var(--md-barra, 0px)) - 16px);max-height:calc(100vh - 16px);overflow:auto;padding:14px;border:0;border-radius:20px;box-shadow:0 0 0 1px var(--line2),var(--shadow-lg);font-size:14.5px;transform:scale(.95);transform-origin:top left;transition:opacity .17s var(--ease),transform .17s var(--ease)}#mesa .pt-tdo.arriba{transform:scale(.95);transform-origin:bottom left}#mesa .pt-tdo:not(.izq){transform-origin:top right}#mesa .pt-tdo.on{transform:none}
#mesa :where(.pt-tdo button){margin:0;border:0;font-family:inherit;cursor:pointer;color:inherit}#mesa .pt-tdo button:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
#mesa .pt-tca{display:flex;flex-direction:column;min-width:0;height:348px;-webkit-user-select:none;user-select:none}#mesa .pt-tch{display:flex;align-items:center;justify-content:space-between;height:28px;margin:0 0 6px}#mesa .pt-tch b{font-weight:800}
#mesa .pt-tci{display:grid;place-items:center;width:28px;height:28px;padding:0;border-radius:9px;background:none}#mesa .pt-tci svg{width:15px;height:15px;stroke-width:2.4}#mesa button.pt-tci:hover{background:var(--bg-3)}#mesa .pt-tch>:first-child svg{transform:rotate(180deg)}
#mesa .pt-tcd{display:grid;grid-template-columns:repeat(7,1fr)}#mesa .pt-tcd small{display:grid;place-items:center;height:24px;font-size:11.5px;color:var(--mute)}#mesa .pt-tcd button{height:31px;padding:0;border-radius:9px;background:none;font-size:14px;font-variant-numeric:tabular-nums}#mesa .pt-tcd button:hover{background:var(--bg-3)}#mesa .pt-tcd .ot{color:var(--faint)}
#mesa .pt-tcd [aria-current]{box-shadow:inset 0 0 0 1.6px var(--acc);font-weight:600}#mesa .pt-tcd [aria-pressed="true"]{background:var(--acc);font-weight:800;color:var(--on-acc)}
#mesa .pt-tho{display:flex;align-items:center;gap:9px;margin-top:8px;padding-top:9px;border-top:1px solid var(--line)}#mesa .pt-thb{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 9px 0 8px;border-radius:10px;background:var(--bg-3);font-size:14px}#mesa .pt-thb b{font-weight:600}#mesa .pt-thb.va b{font-weight:400;color:var(--ink-2)}#mesa .pt-thb svg{width:17px;height:17px;stroke-width:2;color:var(--ink-2)}#mesa .pt-thb svg:last-child{width:13px;height:13px;stroke-width:2.4;color:var(--mute)}#mesa .pt-thb[aria-expanded="true"]{box-shadow:inset 0 0 0 1.6px var(--acc)}
#mesa :is(.pt-tgr,.pt-tac){padding:4px 6px;margin:-4px -6px;border-radius:8px;background:none;font-size:13px;white-space:nowrap}#mesa .pt-tgr{color:var(--mute)}#mesa .pt-tac{font-weight:600;color:var(--acc-ink-p)}#mesa :is(.pt-tgr,.pt-tac):hover{background:var(--bg-3);color:var(--ink)}#mesa .pt-tho .pt-tgr{margin-left:auto}#mesa .pt-tho .pt-tac{margin-left:4px;font-size:14px}#mesa .pt-tcp{display:flex;align-items:center;justify-content:space-between;padding-top:8px}
#mesa .pt-tdo :is(.pt-thb,.pt-tci,.pt-tcd button,.pt-tcr):active{transform:scale(.96)}
#mesa .pt-hor{--fila:42px;position:relative;display:grid;grid-template-columns:1fr 10px 1fr;align-items:center;height:236px;font-variant-numeric:tabular-nums}#mesa .pt-hor::before{content:'';position:absolute;left:0;right:0;top:97px;height:42px;border-radius:12px;background:var(--bg-3)}#mesa .pt-hor>b{position:relative;font-size:23px;font-weight:800;line-height:1;text-align:center}
#mesa .pt-hor .rcol{position:relative;box-sizing:border-box;height:236px;padding:97px 0;overflow:hidden scroll;overscroll-behavior:contain;scroll-snap-type:y mandatory;scrollbar-width:none;outline:none;border-radius:12px;cursor:pointer;-webkit-mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent);mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent)}#mesa .pt-hor .rcol::-webkit-scrollbar{display:none}
#mesa .pt-hor .rcol>div{display:flex;align-items:center;height:42px;padding:0 20px;scroll-snap-align:center;font-size:22px;font-weight:400}#mesa .pt-hor .rcol:first-child>div{justify-content:flex-end;transform-origin:right}#mesa .pt-hor .rcol:last-child>div{justify-content:flex-start;transform-origin:left}#mesa .pt-hor .rcol .sel{font-weight:800}#mesa .pt-hor .rcol:focus-visible .sel>span{box-shadow:0 0 0 2px var(--focus);border-radius:6px;padding:0 4px;margin:0 -4px}
#mesa .pt-tdr{display:flex;flex-direction:column;gap:16px;min-width:0}#mesa .pt-tdr h3{margin:0 0 7px;font-size:14px;font-weight:800;line-height:19px}#mesa .pt-tdr .falta h3{color:var(--acc-ink-p)}#mesa .pt-tdr .falta .pt-frr::before{box-shadow:inset 0 0 0 2px var(--acc)}
#mesa .pt-tav{min-height:114px}#mesa .pt-tno{margin:0;font-size:13.5px;line-height:1.4;color:var(--mute)}#mesa .pt-tpz{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px;font-size:13px;color:var(--ink-2)}#mesa .pt-tpz[hidden]{display:none}#mesa .pt-tph{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}#mesa .pt-tpz [data-pz="n"]{box-sizing:border-box;width:46px;height:32px;padding:0 10px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--panel-2);font:inherit;font-variant-numeric:tabular-nums;color:var(--ink);outline:0}#mesa .pt-tpz [data-pz="n"]:focus{border-color:var(--ink);box-shadow:0 0 0 3px var(--ring)}
#mesa .pt-tpi{display:flex;justify-content:flex-end;margin-top:auto}#mesa .pt-tcr{height:36px;padding:0 16px;border-radius:18px;background:var(--acc);font-size:14px;font-weight:600;white-space:nowrap;color:var(--on-acc);transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}#mesa .pt-tcr span{margin-left:5px;font-weight:400;opacity:.85}#mesa .pt-tcr:hover{background:var(--acc-hover)}
@media (max-width:606px){#mesa .pt-tdo{grid-template-columns:minmax(0,1fr);width:306px}}
/* el de Clientes (D-950): cinco ruedas en fila, y las que quepan si es estrecho */
#mesa .pt-cfi{width:766px;max-width:calc((100vw - var(--md-barra, 0px)) - 16px);padding:14px}#mesa .pt-cfg{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}#mesa .pt-cfg h3{margin:0 0 4px;font-size:13.5px;font-weight:600;text-align:center;color:var(--ink)}
#mesa .pt-cfi .pt-rv.rcol{height:170px;padding:68px 0}#mesa .pt-cfi .pt-rv.rcol>div{gap:6px;padding:0 6px}#mesa .pt-cfi .pt-frr::before{top:68px}#mesa .pt-rv.una .pt-cas{border-radius:50%}#mesa .pt-cfi .pt-fpi{padding-top:10px;border-top:1px solid var(--line)}#mesa .pt-fqu:disabled{color:var(--mute);background:none;cursor:default}
#mesa .pt-fpi{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px;font-size:13px;color:var(--mute)}#mesa .pt-fqu{margin:0 0 0 -8px;padding:5px 8px;border:0;border-radius:8px;background:none;font:inherit;font-weight:600;color:var(--acc-ink-p);cursor:pointer}
#mesa .pt-fqu:hover{background:var(--bg-2)}#mesa .pt-fno button:hover{color:var(--ink)}#mesa :is(.pt-fno button,.pt-fqu):focus-visible{outline:2px solid var(--focus);outline-offset:1px}
/* «Retrasadas» (D-943) */
#mesa .pt-v[data-t="retr"]{max-width:780px;height:auto;max-height:100%}#mesa .pt-v[data-t="retr"] .pt-vh h2{color:var(--acc-ink)}#mesa .pt-rn{margin-left:12px;font-size:13px;color:var(--mute)}
#mesa .pt-v[data-t="retr"] .pt-vb{max-height:520px}
#mesa .pt-rf{display:flex;align-items:center;gap:13px;min-height:62px;padding:7px 0;box-sizing:border-box;border-top:1px solid var(--line)}#mesa .pt-rf:first-child{border-top:0}
#mesa .pt-rx{flex:1;min-width:0}#mesa .pt-rx p{margin:1px 0 0;font-size:13px;line-height:1.35;color:var(--mute)}#mesa .pt-rx p b{font-weight:400;color:var(--acc-ink)}
#mesa .pt-rti{display:flex;align-items:center;gap:6px;max-width:100%;margin:0;padding:0;border:0;border-radius:6px;background:none;font:inherit;font-size:15.5px;font-weight:600;line-height:1.35;text-align:left;color:var(--ink);cursor:pointer}#mesa .pt-rti span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mesa .pt-rti:hover span{text-decoration:underline;text-underline-offset:3px}#mesa .pt-rti i{flex:none;display:grid;color:var(--ink-2)}#mesa .pt-rti svg{width:16px;height:16px}
#mesa .pt-rbs{flex:none;display:flex;gap:5px}#mesa .pt-rb{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;margin:0;padding:0 11px;border:0;border-radius:10px;background:var(--bg-2);font:inherit;font-size:13.5px;font-weight:600;white-space:nowrap;color:var(--ink);cursor:pointer;transition:background var(--d1) var(--ease),transform var(--d1) var(--ease)}#mesa .pt-rb svg{width:15px;height:15px;color:var(--ink-2)}#mesa .pt-rb:hover{background:var(--bg-3)}#mesa .pt-rq{width:32px;padding:0}
#mesa .pt-rp{flex:none;padding-top:10px;border-top:1px solid var(--line)}#mesa .pt-rt{margin:0 0 0 -8px;padding:5px 8px;border:0;border-radius:8px;background:none;font:inherit;font-size:14px;font-weight:600;color:var(--acc-ink);cursor:pointer}#mesa .pt-rt:hover{background:var(--bg-2)}
#mesa .pt-rb:active{transform:scale(.96)}#mesa :is(.pt-rb,.pt-rti,.pt-rt):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
@container (max-width:640px){#mesa .pt-rf{flex-wrap:wrap;gap:8px 13px}#mesa .pt-rx{flex-basis:calc(100% - 40px)}#mesa .pt-rbs{flex:1 1 100%;flex-wrap:wrap;padding-left:32px}}
@media (max-width:720px){#mesa .pt-ven{padding:12px}#mesa .pt-v{padding:16px 16px;border-radius:18px}}
@media (prefers-reduced-motion:reduce){#mesa .pt-t,#mesa .pt-sel svg{transition:none}#mesa .pt-t.abre:active:not(:has(.pt-o:active)),#mesa :is(button.pt-pil,.pt-sel,.pt-o):active{transform:none}#mesa .pt-glo,#mesa .pt-glo.arriba{transform:none;transition:opacity .12s linear}#mesa .pt-glo .rcol>div{transition:none!important}}
`;

  // ---- inicio-mesa · lote 5 ----
  // ---------- Avisos (D-930 a D-936) ----------
  const May = t => t.charAt(0).toUpperCase() + t.slice(1), elMes = dia => `${DIA3[P().dow(dia)]} ${P().corto(dia)}`;
  const HUECO = { p: 'Nada se ha pasado.', h: 'Nada para hoy.', m: 'Nada para mañana.', f: 'Todo programado.' }, TOPE = 8;
  const BOTON = [['p', 'Se ha pasado'], ['h', 'Hoy'], ['m', 'Mañana'], ['f', 'Programar']], GRUPO = [['p', 'pasado', 'Se ha pasado'], ['h', 'hoy', 'Hoy'], ['m', 'man', 'Mañana'], ['r', 'prox', 'Más adelante'], ['s', 'calma', 'Sin prisa']];
  // lo que se ve de una fila: { ico o foto, t (título), s (debajo), ok (en verde), m (su marca: pasado, hoy o man), voz }
  function deAviso(x, d) {
    const p = P(), X = I(), antes = x.cat === 'pasado', lejos = x.dia > d.man, hoyMan = !antes && !lejos, tarde = n => `${pl(n, 'día', 'días')} tarde`;
    const era = antes ? (x.dia === d.hoy ? 'era hoy' : `era el ${elDia(x.dia)}`) : lejos ? elDia(x.dia) : '', con = (...l) => esc(May(l.filter(Boolean).join(', '))), m = p.marcaDe(x);
    if (x.tipo === 'post') {
      const w = M.web || {}, dice = w.contestado ? x.clientes.map(c => w.contestado(c, x.s.id)).find(Boolean) : '', pide = !antes && pideCambios(d, x), t = suNombre(x), f = M.files[(x.s.photos || [])[0]], base = { foto: f && f.thumbUrl, ico: p.ICO.foto, t };
      const sale = lejos ? `sale el ${elDia(x.dia)}` : x.dia === d.man ? `sale mañana${x.hora ? ' a las ' + x.hora : ''}` : `sale hoy${x.hora ? ' a las ' + x.hora : ''}`;
      if (pide) { const q = w.motivo && x.clientes.map(c => w.motivo(c, x.s.id)).filter(Boolean).sort((a, b) => (a.hora < b.hora ? 1 : -1))[0]; const mo = q && q.motivo ? `Pide cambios: «${q.motivo.replace(/\s+/g, ' ')}»` : ''; return { ...base, s: mo ? esc(mo) : con('pide cambios', sale), m: 'hoy', que: mo ? `${mo} · ${sale}` : `Pide cambios, ${sale}` }; }
      if (!antes && dice) return { ...base, s: con(`${dice} en su web`, sale), m };
      const z = antes && X.zFallo && X.zFallo(x.s, x.B), que = z ? (X.zfTexto ? X.zfTexto(z).replace(/^Zernio: /, '') : 'no se publicó') : x.e === 'programado' ? 'programado' : x.e === 'aprobar' ? 'espera al cliente' : x.e === 'noaprobado' ? 'pide cambios' : x.reel ? `se ${lejos ? 'programa' : 'publica'} a mano` : 'sin programar';
      return { ...base, s: con(era, hoyMan || (antes && x.dia === d.hoy) ? x.hora : '', que.charAt(0).toLowerCase() + que.slice(1)), ok: hoyMan && x.e === 'programado', m: z && !m ? 'pasado' : m, que: z ? que : '' };
    }
    if (x.tipo === 'historias') {
      const t = x.dias > 1 ? `Historias de ${x.dias} días` : pl(x.n, 'historia', 'historias'), falta = !x.sin ? (x.n === 1 ? 'programada' : 'programadas') : x.sin === x.n ? 'sin programar' : `${x.sin} sin programar`;
      return { ico: p.ICO.historias, t, s: x.dias > 1 ? `Del ${elDia(x.dia)} al ${elDia(x.a)}, ${x.n} en total${x.sin < x.n ? `, ${x.sin} sin programar` : ''}` : con(era, falta), ok: !x.sin, m: x.dias > 1 || !x.sin ? '' : x.dia === d.hoy ? 'hoy' : x.dia === d.man ? 'man' : '' };   // un día suyo sin programar lleva la marca, como una publicación (D-932)
    }
    if (x.tipo === 'sesion') { const r = !!(x.k.sesion && x.k.sesion.clase === 'reunion'), h = x.ult && x.ult > d.hoy && x.dia < d.hoy ? `hasta el ${elDia(x.ult)}` : ''; return { ico: r ? p.ICO.reunion : p.ICO.sesion, t: x.k.txt || (r ? 'Reunión' : 'Sesión'), s: con(era, x.hora, h, antes ? '' : r ? 'reunión' : 'sesión'), m }; }
    if (x.tipo === 'centrega') return { ico: p.ICO.campana, t: x.e.nombre || 'Entregable', s: con(antes ? tarde(p.difD(x.dia, d.hoy)) : era, 'campaña', x.c.nombre), m };
    if (x.tipo === 'cobro') { const C = I().cob, r = x.r; return { ico: p.ICO.euro, t: r.factura ? 'Factura ' + r.factura : 'Factura de ' + C.nombreFrase(r), s: con(C.impTxt(r).replace(/^\d{4}(?!\d)/, t => t[0] + '.' + t.slice(1)), tarde(x.dias)), m }; }
    if (x.tipo === 'entrega' || x.tipo === 'sentrega') return { ico: p.ICO.entrega, t: (x.r ? x.r.que : x.k.txt) || (x.r ? 'Entrega' : 'Sesión'), s: con(tarde(p.difD(x.dia, d.hoy)), 'sin entregar'), m };
    if (x.tipo === 'informe') return { ico: p.ICO.grafica, t: `Cómo fue ${p.MESL[+x.mes.slice(5, 7) - 1]}`, s: esc(`Falta desde el ${p.corto(d.hoy.slice(0, 8) + '03')}: ${x.clientes.map(nombre).join(', ')}`), m: '' };
    const c = p.acuerdoCuando(x).split(' · '); return { ico: p.ICO.reloj, t: 'Renegociar el acuerdo', s: con(p.corto(x.dia), ...c), m, largo: true };
  }
  const suId = x => (x.tipo === 'post' ? idEsp(x) : x.tipo === 'historias' ? `h|${x.clientes[0]}|${x.dia}` : x.tipo === 'centrega' ? `c|${idEsp(x)}` : x.tipo === 'acuerdo' ? `a|${x.c.id}` : x.tipo === 'informe' ? 'informe' : `${x.tipo}|${(x.r || x.k).id}`);
  function filaAviso(x, d) {
    const p = P(), v = deAviso(x, d), quien = x.clientes.map(nombre).filter(Boolean), id = i => ` data-id="${esc(i)}"`, voz = quien.length ? `<span class="pt-voz">, ${esc(quien.join(' y '))}</span>` : '';
    const cls = `pp-av${x.tipo === 'sesion' ? ' ses' : ''}${v.m ? ' sinprog' : ''}${v.m === 'pasado' ? ' pp-avpas' : v.m === 'hoy' ? ' pp-avhoy' : v.m ? ' pp-avman' : ''}${v.largo ? ' largo' : ''}`;
    const titulo = [v.t, quien.join(' × '), x.tipo === 'post' ? `${p.corto(x.dia)}${x.hora ? ' ' + x.hora : ''}` : x.tipo === 'historias' || x.tipo === 'informe' ? '' : p.corto(x.dia), v.que].filter(Boolean).join(' · ');
    const dentro = `<span class="pp-afoto${v.foto ? '' : ' vacia'}">${v.foto ? `<img src="${v.foto}" alt="" loading="lazy" decoding="async">` : v.ico}</span>`, txt = `<b class="pp-nm">${esc(v.t)}</b>${voz} <span class="pp-est${v.ok ? ' ok' : ''}">${v.s}</span>`, av = `<span class="pp-avs">${x.clientes.slice(0, 2).map(c => p.avatar(c, 'xs')).join('')}</span>`;
    if (x.tipo === 'sesion') return `<div class="${cls}" data-tid="${esc(x.k.id)}" data-k="${esc(suId(x))}" title="${esc(titulo)}">${dentro}<span class="pp-avx" data-pp="tver"${id(x.k.id)} data-k="av" tabindex="0" role="button">${txt}</span>${x.cat === 'pasado' ? `<button type="button" class="btn2 pp-repro" data-pp="reprog"${id(x.k.id)} data-k="av" title="Otra fecha para la sesión" aria-label="Reprogramar">${P().ICO.fecha}<span>Reprogramar</span></button>` : ''}${av}</div>`;
    if (x.tipo === 'informe') return `<div class="${cls} pp-avinf" data-k="informe" title="${esc(`Dile a Claude «cómo fue ${p.MESL[+x.mes.slice(5, 7) - 1]}»: lo carga de todos los clientes a la vez`)}">${dentro}<span class="pp-avx">${txt}</span>${av}</div>`;   // solo lo recuerda: no abre nada (D-362)
    const pp = x.tipo === 'post' ? ` data-pp="abrir" data-key="${esc(x.B.key)}" data-slot="${esc(x.s.id)}"` : x.tipo === 'historias' ? ` data-pp="hs" data-key="${esc(x.B.key)}"` : x.tipo === 'centrega' ? ` data-pp="campana" data-cmp="${esc(x.c.id)}"` : x.tipo === 'cobro' ? ` data-pp="cobro" data-c="${esc(x.r.cliente)}"${id(x.r.id)}`
      : x.tipo === 'acuerdo' ? ` data-pp="cobro" data-c="${esc(x.c.id)}" data-acu="${esc(x.a.id || '')}"` : x.tipo === 'entrega' ? ` data-pp="entrega" data-c="${esc(x.r.cliente)}"${id(x.r.id)}` : ` data-pp="sentrega"${id(x.k.id)}`;
    return `<button type="button" class="${cls}"${pp} data-k="${esc(suId(x))}" title="${esc(titulo + (x.tipo === 'acuerdo' ? ' · clic derecho: «Hecho»' : ''))}">${dentro}<span class="pp-avx">${txt}</span>${av}</button>`;
  }
  // la nube y LaLiga, en una línea que se despliega ahí mismo, solo si pasa algo (D-935)
  function nubeHTML(st) {
    const N = M.nube, n = N && N.avisosN ? N.avisosN() : 0; if (!n) { st.avn = false; return ''; }
    const t = (N.avisosTit ? N.avisosTit() : [])[0] || 'Avisos de la nube';
    return `<div class="pt-avn"><button type="button" class="pt-avl" data-pp="pt-avn" aria-expanded="${!!st.avn}">${P().ICO.alerta}<span>${esc(t)}</span>${n > 1 ? `<em>y ${n - 1} más</em>` : ''}${P().ICO.der}</button>${st.avn ? N.avisosHTML() : ''}</div>`;
  }
  function avisosHTML(R) {
    const st = P().st, d = datos(R), g = cuentas.avisos(d), F = st.avf;
    const filas = l => cuentas.junta(l).map(x => filaAviso(x, d));
    const grupo = (c, t, l, todo) => { if (!l.length) return ''; const f = filas(l), mas = todo || st.abiertos.has(c) ? 0 : f.length - TOPE; return `<section class="pp-grupo" data-cat="${c}" data-k="g-${c}">${t}<div class="pp-lista">${(mas > 0 ? f.slice(0, TOPE) : f).join('')}${mas > 0 ? `<button type="button" class="pp-mas" data-pp="mas" data-c="${c}">${mas} más</button>` : ''}</div></section>`; };
    const cuerpo = F ? (F === 'f' ? `<p class="pt-ran">Hasta el ${elMes(d.mas(d.hoy, 6))}</p>` : '') + grupo(F === 'f' ? 'falta' : GRUPO.find(x => x[0] === F)[1], '', g[F], true) + (g[F].length ? '' : `<p class="pp-orden">${HUECO[F]}</p>`)
      : GRUPO.map(([k, c, t]) => grupo(c, `<h3 class="pp-gt">${t}</h3>`, g[k])).join('') || '<p class="pp-orden">Nada que mirar.</p>';
    return nubeHTML(st) + `<div class="pt-av4" role="group" aria-label="Qué avisos ver">${BOTON.map(([k, t]) => `<button type="button" data-pp="pt-avf" data-v="${k}" aria-pressed="${F === k}"><b${k === 'p' && g.p.length ? ' class="red"' : ''}>${g[k].length}</b> <span>${t}</span></button>`).join('')}</div><div class="pp-grupos pt-baj" data-k="lista">${cuerpo}</div>`;
  }
  // ---- /inicio-mesa · lote 5 ----

  // ---- inicio-mesa · lote 10 ----
  // ---------- el + de la barra, con la Mesa delante (D-976 a D-980) ----------
  // La barra es de Finanzas: al pulsar su + dice dónde está el dibujo (finanzas.js, `mas`) y aquí sale encima el mismo botón, que gira hasta ser una ×, y su
  // menú. Todo cuelga de #mesa, por encima de la barra. Abrir y cerrar es poner y quitar `ab`: a medias, sigue desde donde está.
  // B = { el, s (su sitio, por si vuelve), ab, foco (a dónde vuelve), mov (en «Movimiento»), en (cuándo cambió lo que hay debajo del ratón), t, mo }
  const svgM = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, M_CIE = 340, M_FILA = 46, M_ANCHO = 222;
  const M_ICO = { mas: svgM('<path d="M12 6v12M6 12h12"/>'), mov: svgM('<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>'), gasto: svgM('<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>'), ingreso: svgM('<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>'), traspaso: svgM('<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>') };   // Lucide credit-card, arrow-down, arrow-up, arrow-left-right
  const M_MESA = [['tarea', 'Tarea'], ['sesion', 'Sesión'], ['reunion', 'Reunión']], M_FIN = [['cobro', 'Cobro'], ['mov', 'Movimiento']], M_MOV = [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['traspaso', 'Traspaso']];
  const M_NO = 'Esta ventana solo mira: pulsa «Usar aquí» para crear algo.';
  let B = null;
  const mFilas = () => (B ? [...B.el.querySelectorAll('.pt-mfi')] : []), enPausa = () => !!I().root().querySelector('.lock');
  const mIco = k => M_ICO[k] || { tarea: P().ICO.tarea, sesion: P().ICO.camara, reunion: P().ICO.reunion, cobro: P().ICO.euro }[k];
  const mFila = ([k, t]) => `<button type="button" role="menuitem" class="pt-mfi" data-mas="${k}" tabindex="-1"${k === 'mov' ? ' aria-haspopup="menu"' : ''}>${mIco(k)}<span>${t}</span>${k === 'mov' ? `<i>${P().ICO.der}</i>` : ''}</button>`;
  // solo lo que se puede: lo de Finanzas, si ha dicho que sabe (D-912); lo de la Mesa, si no está en pausa
  const mLista = () => [...(enPausa() ? [] : M_MESA), ...(I().finanzas && I().finanzas.sabe('nuevo') ? M_FIN : [])], mAlto = () => 16 + (B.mov ? 13 + M_FILA * (M_MOV.length + 1) : M_FILA * mLista().length);
  function mPinta() {
    const me = B.el.querySelector('.pt-mem'); me.setAttribute('aria-label', B.mov ? 'Movimiento' : 'Añadir'); me.style.height = mAlto() + 'px';
    me.innerHTML = `<div class="pt-mli">${B.mov ? `<button type="button" role="menuitem" class="pt-mfi vo" data-mas="volver" tabindex="-1" aria-label="Movimiento. Volver">${P().ICO.der}<span>Movimiento</span></button><div class="pt-mse" role="separator"></div>${M_MOV.map(mFila).join('')}` : mLista().map(mFila).join('')}</div>`;
  }
  function mMov(si, teclado) {
    B.mov = si; B.en = Date.now(); mPinta(); const l = mFilas(), me = B.el.querySelector('.pt-mem'), li = me.firstChild;
    if (!P().pocoMov()) li.animate([{ transform: `translateX(${si ? 18 : -18}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.32,.72,0,1)' });
    (teclado ? (si ? l[1] : l[l.length - 1]) : me).focus({ preventScroll: true });
  }
  // Su botón, igual que el de la barra y en su mismo sitio: plegada, un cuadro; abierta, la fila entera. El menú, debajo del cuadro, o al lado: con la
  // barra abierta y si debajo no cabe
  function mColoca(o) {
    const barra = I().anchura.barra(), vw = document.documentElement.clientWidth, vh = window.innerHeight, a = 11, m = 8, h = o.lado + 2 * a, x = o.x - a, y = o.y - a, ancho = barra - 2 * x, fila = ancho > h + 40, w = fila ? ancho : h, al = mAlto();
    const lado = fila || y + h + 10 + al > vh - m, mx = Math.max(m, Math.min(lado ? x + w + 10 : x, vw - m - M_ANCHO)), my = Math.max(m, Math.min(lado ? y : y + h + 10, vh - m - al));
    const bo = B.el.querySelector('.pt-mbo'), me = B.el.querySelector('.pt-mem'); bo.classList.toggle('fila', fila);
    Object.assign(bo.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    Object.assign(me.style, { left: mx + 'px', top: my + 'px', transformOrigin: lado ? `0 ${y + h / 2 - my}px` : `${x + h / 2 - mx}px 0` });   // crece desde el +
  }
  function masAbrir(o) {
    const root = I().root(); if (!root || root.classList.contains('client')) return false;
    if (I().mira) { I().avisoTurno(M_NO); return false; }
    const s = [o.x, o.y, o.lado, I().anchura.barra()].join(); if (B && B.s !== s) masQuita();
    if (B && B.ab) return true;
    if (!B) {
      const el = D.createElement('div'); el.className = 'pt-mas'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Añadir');
      el.innerHTML = `<div class="pt-mve"></div><button type="button" class="pt-mbo" data-mas="cerrar">${M_ICO.mas}<span>Añadir</span><kbd aria-hidden="true">N</kbd></button><div class="pt-mem" role="menu" tabindex="-1"></div>`;
      B = { el, s, ab: false, foco: null, mov: false, en: 0, t: 0, mo: null }; if (!mLista().length) { B = null; return false; }
      el.addEventListener('click', mClic); el.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); }); el.addEventListener('mousedown', e => e.preventDefault());   // apretar no le quita el foco al menú
      const pausa = enPausa(); B.mo = new MutationObserver(() => { if (enPausa() !== pausa) masCerrar(true); }); B.mo.observe(root, { childList: true }); root.append(el);   // la Mesa entra en pausa: sus filas ya no valen
    }
    clearTimeout(B.t); cerrar(); B.mov = false; B.foco = o.foco || null; mPinta(); mColoca(o); void B.el.offsetWidth;
    B.ab = true; B.en = Date.now(); B.el.inert = false; B.el.classList.add('ab'); mBoton(); B.el.querySelector('.pt-mem').focus({ preventScroll: true }); return true;
  }
  const mBoton = () => { const b = B.el.querySelector('.pt-mbo'); b.setAttribute('aria-expanded', String(B.ab)); b.setAttribute('aria-label', B.ab ? 'Cerrar' : 'Añadir'); };
  function masQuita() { if (!B) return; clearTimeout(B.t); B.mo.disconnect(); B.el.remove(); B = null; }
  // El segundo clic de uno doble no toca lo que queda debajo al cerrarse, sea la Mesa, la barra o Finanzas: por eso va fuera de #mesa, un momento
  function tapa() { const t = D.createElement('div'); t.className = 'pt-tapa'; t.style.cssText = 'position:fixed;inset:0;z-index:2147483647'; for (const k of ['pointerdown', 'mousedown', 'click', 'contextmenu']) t.addEventListener(k, e => { e.preventDefault(); e.stopPropagation(); }); D.body.append(t); setTimeout(() => t.remove(), P().DBL); }
  // ya: sin verse irse (Finanzas pasa delante, o la ventana pasa a mirar). El foco vuelve a donde estaba en la Mesa antes de ir a la barra
  function masCerrar(ya) {
    if (!B) return; if (!B.ab) { if (ya) masQuita(); return; }
    const f = B.foco, suyo = B.el.contains(D.activeElement), l = I().root().querySelector('.lock'); B.ab = false; B.el.classList.remove('ab'); mBoton();
    if (suyo) { D.activeElement.blur(); if (f && f.isConnected && f.getClientRects().length && (!l || l.contains(f))) f.focus({ preventScroll: true }); }
    B.el.inert = true; if (ya) masQuita(); else B.t = setTimeout(masQuita, M_CIE + 20);
  }
  function mClic(e) {
    e.stopPropagation(); if (!B || !B.ab || (e.detail && Date.now() - B.en < P().DBL)) return;   // el segundo clic de uno doble, en el + o en «Movimiento»: lo que acaba de salir debajo no es suyo
    if (e.detail && !e.target.closest('[data-mas=mov],[data-mas=volver]') && e.target.closest('.pt-mve,[data-mas]')) tapa();
    if (e.target.matches('.pt-mve')) return masCerrar();
    const b = e.target.closest('[data-mas]'), k = b && b.dataset.mas; if (!k) return;
    if (k === 'cerrar') masCerrar(); else if (k === 'mov' || k === 'volver') mMov(k === 'mov', !e.detail); else { masCerrar(); crear(k); }
  }
  // Con él abierto, ninguna tecla llega a lo que hay debajo: el núcleo se las da antes que a nadie (MESA._in.teclaEncima)
  function mTecla(e) {
    if (!B || !B.ab) return; e.stopImmediatePropagation(); if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const k = e.key, l = mFilas(), a = D.activeElement, i = l.indexOf(a), va = n => l[(n + l.length) % l.length].focus();
    if (k === 'Escape') masCerrar();
    else if (k === 'ArrowDown') va(i + 1); else if (k === 'ArrowUp') va(i < 0 ? l.length - 1 : i - 1);
    else if (k === 'Home') va(0); else if (k === 'End') va(l.length - 1);
    else if (k === 'ArrowRight' && a && a.dataset.mas === 'mov') mMov(true, true); else if (k === 'ArrowLeft' && B.mov) mMov(false, true);
    else if (k === 'Tab') { const t = [B.el.querySelector('.pt-mbo'), ...l], j = t.indexOf(a); t[j < 0 ? (e.shiftKey ? 0 : 1) : (j + (e.shiftKey ? t.length - 1 : 1)) % t.length].focus(); }
    else return;
    e.preventDefault();
  }
  // Crear algo desde cualquier sitio de la Mesa: lo que hace cada fila del + (y cada «Crear» del buscador). `k`: tarea, sesion, reunion, cobro, gasto, ingreso
  // o traspaso. false: no se ha podido, y se dice (en pausa, ya lo dice ella). Lo que tenga a medias una publicación, una ficha, un diálogo o un editor no se pisa
  function crear(k) {
    const X = I(), p = P(); if (X.mira) { X.avisoTurno(M_NO); return false; }
    if (!M_MESA.some(x => x[0] === k)) { const si = !!(X.finanzas && X.finanzas.nuevo(k)); if (!si) X.toast('Un momento: Finanzas aún se está cargando.'); return si; }
    if (enPausa()) return false;
    if (p.CARD || (M.libre && M.libre.abierto && M.libre.abierto()) || (M.diseno && M.diseno.abierto && M.diseno.abierto()) || X.root().querySelector('.detail:not([hidden])')) { X.toast('Cierra antes lo que tienes abierto.'); return false; }
    if (M.diaVentana) M.diaVentana.cerrar(); if (M.avisosUI) M.avisosUI.cerrar(); p.salirDQ(); cerrar();   // lo que flota, como al pulsar fuera
    if (k !== 'tarea') { if (!p.EXT.sesion) { X.toast('Un momento: las sesiones aún se están cargando.'); return false; } M.personal.nuevaSesion({ clase: k === 'reunion' ? k : undefined }); return true; }
    while (V) venCerrar(false); if (!p.alInicio()) return false; alCampo(); return true;
  }
  // el cursor en el campo de «Tu día», detrás de lo escrito; recién abierta la página, en cuanto está dibujada
  let campoT = 0;
  function alCampo(n = 0) {
    clearTimeout(campoT); const p = P(), c = p.campoN(false); if (!p.st.on || p.st.esp || p.st.camp) return;
    if (!c) { if (n < 100) campoT = setTimeout(alCampo, 40, n + 1); return; }
    c.focus(); c.setSelectionRange(c.value.length, c.value.length); c.scrollIntoView({ block: 'nearest' });
  }
  // ---- /inicio-mesa · lote 10 ----

  // ---------- engancharse ----------
  const repintar = () => { const p = M.personal && M.personal._p; if (p && p.st.on) p.piezasPintar(); };
  function montar() {
    if (!D.getElementById('mesa-pt-css')) { const s = D.createElement('style'); s.id = 'mesa-pt-css'; s.textContent = CSS; D.head.append(s); if (I().anchura.hojas) I().anchura.hojas(); }
    P().EXT.portada = { tarjetas, baseDia, creada, marcaEnt, avisos: avisosHTML, z, clic, tras, cerrar: () => { cerrar(false, true); venCerrar(false, true); }, ventana, venAbrir, venCerrar, abierta, globo: { abrir, cerrar, abierto: () => !!G, de: () => G && G.de }, ruedaVarias, ruedasHora, campo, lista: { minuto }, mas: { abrir: masAbrir, cerrar: masCerrar, abierto: () => !!(B && B.ab), crear }, tapa, volver };
    window.addEventListener('pointerdown', e => { velo = !!(G && G.o.armar && e.target.matches && e.target.matches('.pt-fon')); }, true);
    I().teclaEncima = mTecla; window.addEventListener('resize', () => masCerrar());   // la barra o la ventana cambian de ancho: su sitio ya no es ese
    if (I().finanzas) I().finanzas.digo();   // su + ya está (D-976)
    I().cob.leer().catch(() => {}).then(() => { cobLeidos = true; repintar(); });
    D.addEventListener('mesa-finanzas', repintar);   // Finanzas dice lo que sabe hacer, o deja de estar
    repintar();
  }
  M.portada = { version: VERSION, _r: cuentas, _falta: falta, datos: () => datos(P().calcular(P().D)), deLectura: datos };
  (function esperar() { if (M.personal && M.personal._p && I() && I().cob && I().anchura) montar(); else setTimeout(esperar, 60); })();
  (window.MESA_CARGA = window.MESA_CARGA || {}).portada = 'ok';   // D-115
})();
