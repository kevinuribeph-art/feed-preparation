// Campañas — Mesa de trabajo · v1.0 (D-391, D-392)
// A client's campaigns: the line of each one at the top of its page, «Nueva campaña» and its page (tablero A1): the timeline, its
// deliverables (the ones written here and the posts of its client's boards between its dates), its brief (the questions of its
// meeting), its calendar, its actions and creators and its numbers. The data lives in mesa.js (M._in.camp, the store 'campanas'):
// here nothing is kept but what this tab shows. Its «Vista cliente» (D-393): the same page as its client sees it, «Ver el feed»
// and the ways its client comes to it; its face in the iPhone (D-394): movil.js draws what M.campanasUI.movil reads. If this file
// doesn't load, the rest of the Mesa is as always.
(function campanasBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const VERSION = '1.14';   // 1.14: a window you confirm goes into the button he pressed, which becomes its tick (D-1202 to D-1206). 1.13: a row waits for its tick (D-1194) and its round buttons sink (D-1198). 1.12: a campaign's line, under the clients (D-952). 1.11: placed and measured inside the Mesa's own width (D-813, D-814). 1.10: a client's line under its card leaves no empty one in the others (D-768). 1.9: the dialog of a payment saves only what was changed in it, over the payment as it is now (D-757). 1.7: a day of its calendar makes from its window and its right click; a deliverable with that day fixed (D-584, D-585). 1.6: «La mesa está abierta en otra pestaña» goes to the one notice of a window that looks, «Esta ventana solo mira…» with «Usar aquí» (X.avisoTurno; varias ventanas, lot 4, D-559). 1.5: its boards open through MESA._in.ir: in a window that only looks, without the turn (varias ventanas, lote 3, D-553). 1.4: a campaign's date with its aviso; one Zernio said failed isn't counted as published (D-472, D-475). 1.3: the iPhone gets all the brief's questions by groups (D-462). 1.2: what the iPhone's sheets edit (editar, cuandoTxt), its ideas with their ids and its creators' part always (D-423); the other client's name, the core's. 1.1: a post of its feed with its month for Kevin, without it in its «Vista cliente» (D-415)
  const MOVIL = document.documentElement.hasAttribute('data-movil');   // the iPhone (D-394): nothing mounts, only M.campanasUI.movil
  const I = () => M._in, K = () => M._in && M._in.camp, P = () => M.personal && M.personal._p;
  const irOpen = k => (I().ir ? I().ir.open(k) : M.open(k));   // navigation (D-553): in a window that only looks, without the turn
  if (M.campanasUI && M.campanasUI._off) { try { M.campanasUI._off(); } catch (e) { /* */ } }
  const OFF = [];
  const on = (t, ty, f, o) => { t.addEventListener(ty, f, o); OFF.push(() => t.removeEventListener(ty, f, o)); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hoy = () => I().hoy();
  const MS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MSL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
  const dia = f => f ? `${+f.slice(8)} ${MS[+f.slice(5, 7) - 1]}` : '';
  const dias = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const mas = (f, n) => { const t = new Date(f + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const dn = n => n === 0 ? 'D' : n > 0 ? `D+${n}` : `D−${-n}`;   // «D−30», «D», «D+5» (the minus sign, not a hyphen)
  const eur = n => I().cob ? I().cob.eur(n) : (Math.round(n * 100) / 100).toLocaleString('es-ES') + ' €';
  const toast = (t, o) => { const X = I(); if (X && X.toast) X.toast(t, o); };

  // ---------- icons (Lucide, the mesa's stroke, D-168) ----------
  const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>`;
  const IC = {
    campana: svg('<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>'),
    chev: svg('<path d="m9 18 6-6-6-6"/>'), atras: svg('<path d="m15 18-6-6 6-6"/>'), abajo: svg('<path d="m6 9 6 6 6-6"/>'),
    sesion: svg('<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>'),
    reunion: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>'),
    ojoNo: svg('<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>'),
    ojo: svg('<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>'),
    mas: svg('<path d="M5 12h14"/><path d="M12 5v14"/>'), mas3: svg('<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>'),
    tablero: svg('<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>'),
    hecho: svg('<path d="M20 6 9 17l-5-5"/>'), hechoC: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'), circulo: svg('<circle cx="12" cy="12" r="9"/>'),
    anuncio: svg('<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/>'),
    arroba: svg('<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>'),
    hito: svg('<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>'),
    accion: svg('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'),
    entregable: svg('<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/>'),
    euro: svg('<path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>'),
    foto: svg('<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'),
    descarga: svg('<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>'),
    enlace: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>')
  };

  // ---------- its client ----------
  // a sporadic one (its record in 'tareas', not passed), a monthly one of the list (with its boards, or of «Solo contenido»)
  function cliente(cid) {
    const X = I(), p = P(), r = p && p.TK.get(cid), c = (X.CL || []).find(x => x.id === cid);
    if (r && r.tipo === 'esporadico' && !r.pasado) return { id: cid, nombre: r.txt || 'Cliente', tipo: 'esp', iva: r.sinIva === true ? 0 : 21 };
    if (c) return { id: cid, nombre: c.name || cid, tipo: X.esContenido && X.esContenido(cid) ? 'cont' : 'mensual', iva: X.cob && X.cob.ivaCliente ? X.cob.ivaCliente(cid) : 21 };
    return { id: cid, nombre: (r && r.txt) || 'Cliente', tipo: 'otro', iva: 21 };
  }

  // ---------- what is left: its line, its page's head, the board's pill ----------
  // «faltan N días» up to its key day, then «en marcha», and «terminada» once its last date is gone (D-391)
  function falta(c) {
    const h = hoy(), t = K().tramo(c), a = c.ancla && c.ancla.fecha;
    if (t[1] < h) return { txt: 'terminada', acc: false };
    if (!a) return { txt: '', acc: false };
    const n = dias(h, a);
    return n > 1 ? { txt: `faltan ${n} días`, acc: true } : n === 1 ? { txt: 'mañana', acc: true } : n === 0 ? { txt: 'hoy', acc: true } : { txt: 'en marcha', acc: false };
  }
  const tramoTxt = c => { const [a, b] = K().tramo(c); return a === b ? dia(a) : `${dia(a)} – ${dia(b)}`; };

  // ---------- everything its page shows, from its record, the sessions and the boards (read, never opened: lesson F-171) ----------
  const fechaDe = (c, x) => K().fecha(c, x);
  // the posts of its client's boards between its dates (the personal page's reading: each post once, its state with its board)
  function feedDe(c, D) {
    const p = P(), X = I(); if (!p || !D || !p.prep) return { posts: [], hs: [] };
    const Q = p.prep(D), [a, b] = K().tramo(c), t = X.ahora(), h = hoy();
    const posts = (Q.porCli.get(c.cliente) || []).filter(o => o.dia && o.dia >= a && o.dia <= b && o.e0 !== 'cancelado').map(o => {
      const e = o.e0 === 'publicado' && X.zFalloSola && X.zFalloSola(o.s, o.B) ? 'programado' : o.e0 === 'programado' && p.paso_(o, t, h) && X.programadaAlDia(o.s) && !(o.s.estado && o.s.estado.tarde) && !(X.zFallo && X.zFallo(o.s, o.B)) ? 'publicado' : o.e0;   // one that passed on its own is published (D-120); not if Zernio said it failed (D-472)
      const nom = o.s.name && X.conMes && o.dia ? X.conMes(o.s.name, X.cycleOfDay(o.dia, X.curCd(o.B)), o.s.type) : o.s.name;   // with its month, also from a board saved without it (D-415)
      return { k: 'p', id: o.s.id, key: o.B.key, s: o.s, nombre: nom || 'Publicación', tipo: p.tipoTxt(o.s), dia: o.dia, hora: o.hora, e, hecho: e === 'publicado' };
    }).sort((x, y) => x.dia.localeCompare(y.dia) || String(x.hora).localeCompare(String(y.hora)));
    const hs = (Q.hsCli.get(c.cliente) || []).filter(x => x.dia >= a && x.dia <= b);
    return { posts, hs };
  }
  const ESTADO_PUB = { empezar: 'Por empezar', captions: 'Captions', aprobar: 'En revisión', noaprobado: 'No aprobado', aprobado: 'Por programar', programado: 'Programado', publicado: 'Publicado' };
  const ESTADO_ENT = { pendiente: 'Pendiente', aprobar: 'Por aprobar', aprobado: 'Aprobado', no: 'No aprobado', hecho: 'Hecho' };
  const ESTADO_CR = { propuesto: 'Propuesto', confirmado: 'Confirmado', entregado: 'Entregado', descartado: 'Descartado' };
  // in its «Vista cliente» (D-393), as its client calls them (the board's window, mesa.js EST_CLI; lesson 85)
  const PUB_CLI = { empezar: 'En preparación', captions: 'En preparación', aprobar: 'Por aprobar', noaprobado: 'Pediste cambios', aprobado: 'Aprobada', programado: 'Programada', publicado: 'Publicada' };
  const ENT_CLI = { aprobar: 'Por aprobar', no: 'Pediste cambios', aprobado: 'Aprobado' };
  const visibleSes = k => !(k && k.sesion && k.sesion.visible === false);   // a session its client sees (its eye, D-378)
  // its sessions and meetings: of its client, marked with it
  function citasDe(c) {
    const p = P(); if (!p) return [];
    return [...p.TK.values()].filter(k => k && k.tipo === 'sesion' && !k._b && k.campana === c.id).sort((a, b) => String(a.fecha || '9999').localeCompare(String(b.fecha || '9999')) || String(a.hora || '').localeCompare(String(b.hora || '')));
  }
  const esReu = k => !!(k && k.sesion && k.sesion.clase === 'reunion');
  const preguntasDe = k => { const a = k && k.sesion && (k.sesion.apartados || []).find(x => x.id === 'preguntas' || x.t === 'preguntas'); return a || null; };
  // its brief: the questions of its meeting (the one it keeps, or its first meeting with questions)
  function reunionDe(c, citas) {
    const p = P(), r = c.reunion && p && p.TK.get(c.reunion);
    if (r && r.tipo === 'sesion' && esReu(r) && r.campana === c.id) return r;
    return citas.find(k => esReu(k) && preguntasDe(k) && (preguntasDe(k).grupos || []).some(g => (g.items || []).length)) || citas.find(esReu) || null;
  }
  // its groups by the hito each one ends at; each thing falls in its own (a deliverable may choose it) or in the one of its date
  function enGrupos(c, cosas) {
    const gs = (c.grupos || []).map(g => { const h = (c.hitos || []).find(x => x.id === g.hasta); return { ...g, fin: h ? fechaDe(c, h) || '9999' : '9999', l: [] }; }).sort((a, b) => a.fin.localeCompare(b.fin));
    if (!gs.length) return [{ id: '', nombre: '', fin: '9999', l: cosas.slice() }];
    for (const x of cosas) {
      const g = (x.k === 'e' && x.grupo && gs.find(y => y.id === x.grupo)) || gs.find(y => (x.dia || '9999') < y.fin) || gs[gs.length - 1];
      g.l.push(x);
    }
    return gs;
  }
  function vista(c, D, vc) {
    const h = hoy(), cli = cliente(c.cliente), tr = K().tramo(c), feed0 = feedDe(c, D), sm = I().sinMes;
    const feed = vc && sm ? { ...feed0, posts: feed0.posts.map(x => ({ ...x, nombre: sm(x.nombre) })) } : feed0, citas = citasDe(c).filter(k => !vc || visibleSes(k));   // its «Vista cliente»: only the ones its client sees
    const hitos = (c.hitos || []).map(x => { const f = fechaDe(c, x); return { ...x, dia: f, finDia: f ? mas(f, Math.max(1, x.dias || 1) - 1) : '' }; }).filter(x => x.dia).sort((a, b) => a.dia.localeCompare(b.dia));
    const ents = (c.entregables || []).map(e => ({ k: 'e', id: e.id, e0: e, nombre: e.nombre || 'Entregable', tipo: e.tipo || 'Otro', grupo: e.grupo || '', dia: fechaDe(c, e), d: Number.isInteger(e.d) ? e.d : null, e: e.estado || 'pendiente', hecho: e.estado === 'hecho' }));
    const cosas = [...ents, ...feed.posts].sort((a, b) => String(a.dia || '9999').localeCompare(String(b.dia || '9999')));
    const reu = reunionDe(c, citas), X = I();
    const cobros = X.cob ? X.cob.vivos().filter(r => r && r.campana === c.id && !r.borrado) : [];
    return { vc: !!vc, h, c, cli, tr, feed, citas, hitos, ents, cosas, grupos: enGrupos(c, cosas), reu, cobros, oc: c.ocultos || {}, nom: k => (c.nombres && c.nombres[k]) || SERIE[k] };
  }
  const SERIE = { entregables: 'Entregables', brief: 'Brief', calendario: 'Calendario', acciones: 'Acciones', creadores: 'Creadores', numeros: 'Números' };

  // ---------- its page (D-392) ----------
  const V = { id: null, abiertos: new Set(), tab: 'acciones', mes: null, ed: null, ro: null, ancho: 0 };   // this visit: what is unfolded, its tab, its calendar's month, what is being written
  function pagina(id, R, D) {
    const c = K().get(id); if (!c || c.borrado) return '';
    if (V.id !== id) { V.id = id; V.abiertos.clear(); V.tab = 'acciones'; V.mes = null; }
    const vc = esVc(id); if (V.vc !== vc) { V.vc = vc; vzCerrar(); }
    const v = vista(c, D, vc);
    if (vc) return paginaVc(v);
    return `<div class="pp-ep cmp" data-cmp="${esc(id)}">${cabecera(v)}${lineaTiempo(v)}<div class="cmp-cols"><div class="cmp-col">${entregables(v)}</div><div class="cmp-col">${brief(v)}${calendario(v)}</div><div class="cmp-col">${acciones(v)}${numeros(v)}</div></div></div>`;
  }
  // its «Vista cliente» (D-393): the same page without what is hidden, nothing to write in it; a column with nothing goes
  function paginaVc(v) {
    const o = v.oc, cols = [o.entregables ? '' : entregables(v), (briefVisto(v) ? brief(v) : '') + (o.calendario ? '' : calendario(v)), acciones(v) + (o.numeros ? '' : numeros(v))].filter(Boolean);
    return `<div class="pp-ep cmp cmp-vc" data-cmp="${esc(v.c.id)}">${cabecera(v)}${lineaTiempo(v)}<div class="cmp-cols${cols.length < 3 ? ' cmp-c' + cols.length : ''}">${cols.map(x => `<div class="cmp-col">${x}</div>`).join('')}</div></div>`;
  }
  const esVc = id => { const p = P(); return !!(p && id && p.st.campVc === id); };
  const apT = (v, k) => v.vc ? '' : ` data-pp="cmp-ap" data-k="${k}" title="Doble clic: cambiar el nombre"`;   // a section's title: its name with a double click, only Kevin's
  const ojo = (v, k, que) => v.vc ? '' : v.oc[k] ? `<button type="button" class="cmp-oc on" data-pp="cmp-ojo" data-k="${k}" aria-pressed="false" title="${esc(que)}: el cliente no lo ve · clic: que lo vea">${IC.ojoNo}</button>`
    : `<button type="button" class="cmp-oc" data-pp="cmp-ojo" data-k="${k}" aria-pressed="true" title="${esc(que)}: el cliente lo ve · clic: ocultarlo">${IC.ojo}</button>`;
  function cabecera(v) {
    const c = v.c, f = falta(c), vacia = (c.hitos || []).length <= 1 && !(c.entregables || []).length;
    const fechas = vacia ? `${esc(v.hitos[0] ? v.hitos[0].nombre : 'Día clave')} ${c.ancla && c.ancla.aprox ? '≈ ' : ''}${esc(dia(c.ancla && c.ancla.fecha))}` : esc(tramoTxt(c));
    const vcs = `<label class="sw cmp-vcs"><input type="checkbox" data-pp="cmp-vc"${v.vc ? ' checked' : ''}> Vista cliente</label>`;   // what its client sees (D-393)
    if (v.vc) return `<div class="cmp-cab"><button type="button" class="pp-ep-vol" data-pp="cmp-volver">${IC.atras}${esc(v.cli.nombre)}</button><span class="cmp-av">${IC.campana}</span>`
      + `<div class="cmp-t"><h1 class="cmp-nom" tabindex="-1">${esc(c.nombre)}</h1><p>${fechas}${f.txt ? ` · <b${f.acc ? ' class="cmp-dato"' : ''}>${esc(f.txt)}</b>` : ''}${c.objetivo ? ` · <span class="cmp-obj">${esc(c.objetivo)}</span>` : ''}</p></div><span class="cmp-sp"></span>`
      + `<div class="cmp-acc">${vcs}</div></div>`;
    const obj = c.objetivo ? `<span class="cmp-obj" data-pp="cmp-obj" title="Clic: cambiar el objetivo">${esc(c.objetivo)}</span>` : `<span class="cmp-obj cmp-vac" data-pp="cmp-obj" title="Clic: escribir su objetivo">Su objetivo</span>`;
    return `<div class="cmp-cab"><button type="button" class="pp-ep-vol" data-pp="cmp-volver">${IC.atras}${esc(v.cli.nombre)}</button><span class="cmp-av">${IC.campana}</span>`
      + `<div class="cmp-t"><h1 class="cmp-nom" data-pp="cmp-nom" tabindex="-1" title="Clic: cambiar el nombre">${esc(c.nombre)}</h1><p>${fechas}${f.txt ? ` · <b${f.acc ? ' class="cmp-dato"' : ''}>${esc(f.txt)}</b>` : ''} · ${obj}</p></div><span class="cmp-sp"></span>`
      + `<div class="cmp-acc"><button type="button" class="btn" data-pp="cmp-nuevo" aria-haspopup="menu">${IC.mas}Nuevo</button>${vcs}<button type="button" class="ibtn" data-pp="cmp-mas" aria-haspopup="menu" aria-label="Más de la campaña" title="Más">${IC.mas3}</button></div></div>`;
  }

  // ---------- the timeline: its hitos over, its sessions and meetings under, today marked ----------
  function lineaTiempo(v) {
    const c = v.c, h = v.h, [ini, fin] = v.tr;
    let a = ini, b = fin;
    for (const k of v.citas) if (k.fecha) { const g = (k.fin && k.fin.fecha) || k.fecha; if (k.fecha < a) a = k.fecha; if (g > b) b = g; }   // a session before its first milestone (or after its last) stays on the line, not on its edge
    const span = dias(a, b);
    if (span < 28) { const m = mas(a, Math.floor(span / 2)); a = mas(m, -14); b = mas(m, 14); }
    const pad = Math.max(2, Math.round(dias(a, b) * 0.04)), t0 = mas(a, -pad), t1 = mas(b, pad), tot = Math.max(1, dias(t0, t1));
    const pos = f => Math.max(0, Math.min(100, dias(t0, f) / tot * 100));
    const al = p => p < 6 ? ' cmp-izq' : p > 94 ? ' cmp-der' : '';
    const lado = p => `left:calc(34px + (100% - 68px) * ${(p / 100).toFixed(4)})`;
    const hp = pos(h), anc = c.ancla && c.ancla.fecha;
    let s = `<div class="cmp-eje"><i style="width:${hp.toFixed(2)}%"></i></div><div class="cmp-hoy" style="${lado(hp)}" aria-hidden="true"></div>`;
    for (const x of v.hitos) {
      const p = pos(x.dia), hecho = x.finDia < h, dur = (x.dias || 1) > 1;
      const txt = dur ? (x.dia.slice(5, 7) === x.finDia.slice(5, 7) ? `${+x.dia.slice(8)}–${dia(x.finDia)}` : `${dia(x.dia)} – ${dia(x.finDia)}`) : dia(x.dia);
      const rel = anc && Number.isInteger(x.d) ? ` · ${dn(x.d)}` : anc ? ` · ${dn(dias(anc, x.dia))}` : '';
      s += `<span class="cmp-pt${x.ancla ? ' cmp-ancla' : hecho ? ' cmp-ok' : ''}${dur ? ' cmp-dur' : ''}" style="${lado(p)}" aria-hidden="true"></span>`;
      const dentro = `<b>${esc(x.nombre)}</b><span class="cmp-sub">${x.ancla && c.ancla.aprox ? '≈ ' : ''}${esc(txt)}${esc(rel)}</span>`;
      s += v.vc ? `<span class="cmp-h${al(p)}${x.ancla ? ' cmp-ancl' : ''}" style="${lado(p)}" title="${esc(x.nombre)} · ${esc(txt)}">${dentro}</span>`
        : `<button type="button" class="cmp-h${al(p)}${x.ancla ? ' cmp-ancl' : ''}" style="${lado(p)}" data-pp="cmp-hito" data-id="${esc(x.id)}" title="${esc(x.nombre)} · ${esc(txt)}${x.ancla ? ' · clic: cambiar su fecha' : ' · clic: cambiarlo'}">${dentro}</button>`;
    }
    s += `<span class="cmp-h cmp-hoyl${al(hp)}" style="${lado(hp)}"><b>Hoy</b><span class="cmp-sub">${esc(dia(h))}${anc ? ' · ' + esc(dn(dias(anc, h))) : ''}</span></span>`;
    for (const k of v.citas) {
      if (!k.fecha) continue;
      const p = pos(k.fecha), hecha = (k.fin && k.fin.fecha ? k.fin.fecha : k.fecha) < h, reu = esReu(k);
      s += `<span class="cmp-ic${hecha ? ' cmp-hecha' : ''}" style="${lado(p)}" aria-hidden="true">${reu ? IC.reunion : IC.sesion}</span>`;
      s += `<button type="button" class="cmp-s${al(p)}${hecha ? ' cmp-hecha' : ''}" style="${lado(p)}" data-pp="${v.vc ? 'cmp-vcita' : 'cmp-cita'}" data-id="${esc(k.id)}" title="${reu ? 'Reunión' : 'Sesión'} · ${esc(k.txt)}"><b>${esc(k.txt)}</b><span class="cmp-sub">${esc(dia(k.fecha))}${k.hora ? ' · ' + esc(k.hora) : ''}</span></button>`;
    }
    return `<section class="cmp-tl" aria-label="Fechas">${s}</section>`;
  }

  // ---------- Entregables: by groups, the posts of its boards on their own; «En el feed» at its foot ----------
  const tipoCls = t => /^(Foto|Carrusel|Reel)$/.test(t) ? ` cmp-${t}` : /Reel/.test(t) ? ' cmp-Reel' : '';
  function filaCosa(x, v) {
    const h = v.h, prox = !x.hecho && x.dia && x.dia >= h && dias(h, x.dia) <= 3;
    const f = x.k === 'e' && x.d != null ? dn(x.d) : dia(x.dia);
    if (x.k === 'p') {
      const est = x.e === 'publicado' ? '' : `<span class="cmp-es${x.e === 'aprobar' ? ' cmp-aprobar' : x.e === 'noaprobado' ? ' cmp-no' : ' cmp-mute'}">${esc((v.vc ? PUB_CLI : ESTADO_PUB)[x.e] || '')}</span>`;
      return `<button type="button" class="cmp-r${x.hecho ? ' cmp-hecha' : ''}" data-pp="${v.vc ? 'cmp-vpub' : 'cmp-pub'}" data-key="${esc(x.key)}" data-slot="${esc(x.id)}" title="${esc(x.nombre)} · ${v.vc ? 'clic: verla' : 'de su tablero · clic: abrirla'}"><span class="cmp-tb">${IC.tablero}</span><span class="cmp-kx">${esc(x.nombre)}</span><span class="cmp-ty${tipoCls(x.tipo)}">${esc(x.tipo)}</span>${est}<span class="cmp-f${prox ? ' cmp-prox' : ''}">${esc(f)}</span></button>`;
    }
    const est = x.e === 'aprobar' ? '<span class="cmp-es cmp-aprobar">Por aprobar</span>' : x.e === 'no' ? `<span class="cmp-es cmp-no">${v.vc ? ENT_CLI.no : 'No aprobado'}</span>` : x.e === 'aprobado' ? '<span class="cmp-es cmp-ok">Aprobado</span>' : '';
    if (v.vc) return `<div class="cmp-r${x.hecho ? ' cmp-hecha' : ''}" data-ent="${esc(x.id)}"><span class="cmp-ck${x.hecho ? ' cmp-ok' : ''}" aria-hidden="true">${x.hecho ? IC.hechoC : IC.circulo}</span>`   // only to look: its date, never «D−7» (that's Kevin's)
      + `<span class="cmp-rx" title="${esc(x.nombre)}${x.dia ? ' · ' + esc(dia(x.dia)) : ''}"><span class="cmp-kx">${esc(x.nombre)}</span><span class="cmp-ty${tipoCls(x.tipo)}">${esc(x.tipo)}</span>${est}<span class="cmp-f${prox ? ' cmp-prox' : ''}">${esc(dia(x.dia))}</span></span></div>`;
    return `<div class="cmp-r${x.hecho ? ' cmp-hecha' : ''}" data-ent="${esc(x.id)}"><button type="button" class="cmp-ck${x.hecho ? ' cmp-ok' : ''}" data-pp="cmp-ehecho" data-id="${esc(x.id)}" aria-pressed="${x.hecho}" aria-label="${x.hecho ? 'Hecho · clic: pendiente' : 'Marcar como hecho'}" title="${x.hecho ? 'Hecho · clic: pendiente' : 'Marcar como hecho'}">${x.hecho ? IC.hechoC : IC.circulo}</button>`
      + `<button type="button" class="cmp-rx" data-pp="cmp-ent" data-id="${esc(x.id)}" title="${esc(x.nombre)}${x.dia ? ' · ' + esc(dia(x.dia)) : ''} · clic: cambiarlo"><span class="cmp-kx">${esc(x.nombre)}</span><span class="cmp-ty${tipoCls(x.tipo)}">${esc(x.tipo)}</span>${est}<span class="cmp-f${prox ? ' cmp-prox' : ''}">${esc(f)}</span></button></div>`;
  }
  function entregables(v) {
    const todos = v.cosas, nH = todos.filter(x => x.hecho).length, nom = v.nom('entregables');
    let h = '';
    if (!todos.length) h = v.vc ? '<p class="cmp-vacio">Aún no hay entregables.</p>' : `<p class="cmp-vacio">Aún no hay entregables. ${v.cli.tipo === 'mensual' ? 'Las publicaciones de su tablero entre sus fechas saldrán aquí solas.' : 'Añádelos con <b>+ Nuevo › Entregable</b>.'}</p>`;
    else for (const g of v.grupos) {
      if (!g.l.length) continue;
      const n = g.l.length, k = g.l.filter(x => x.hecho).length, gid = g.id || '_';
      if (g.id && k === n && !V.abiertos.has('g:' + gid)) { h += `<button type="button" class="cmp-pl" data-pp="cmp-plg" data-k="g:${esc(gid)}" aria-expanded="false"><span class="cmp-ok">${IC.hechoC}</span><b>${esc(g.nombre)}</b>${k} de ${n}<span class="cmp-chv">${IC.abajo}</span></button>`; continue; }
      if (g.id) h += `<div class="cmp-g" data-g="${esc(gid)}"><b${v.vc ? '' : ` data-pp="cmp-grupo" data-id="${esc(g.id)}" title="${esc(g.nombre)} · clic derecho: cambiarlo"`}>${esc(g.nombre)}</b>${k} de ${n}${k === n ? `<button type="button" class="cmp-glk" data-pp="cmp-plg" data-k="g:${esc(gid)}" aria-expanded="true" title="Plegar">${IC.abajo}</button>` : ''}</div>`;
      const pend = g.l.filter(x => !x.hecho), hech = g.l.filter(x => x.hecho);
      h += pend.map(x => filaCosa(x, v)).join('');
      if (hech.length && k !== n) {
        const ab = V.abiertos.has('h:' + gid);
        h += `<button type="button" class="cmp-pl" data-pp="cmp-plg" data-k="h:${esc(gid)}" aria-expanded="${ab}"><span class="cmp-ok">${IC.hecho}</span>${hech.length === 1 ? '1 hecho' : hech.length + ' hechos'}<span class="cmp-chv${ab ? ' cmp-arr' : ''}">${IC.abajo}</span></button>`;
        if (ab) h += hech.map(x => filaCosa(x, v)).join('');
      } else if (k === n) h += hech.map(x => filaCosa(x, v)).join('');
    }
    const fp = v.feed.posts, nP = fp.filter(x => x.hecho).length;
    // its «Vista cliente»: «Ver el feed» opens its glimpse (P1, D-393); nothing in its feed yet, nothing said
    const lk = v.vc ? `<button type="button" class="cmp-lk" data-pp="cmp-vistazo" aria-haspopup="dialog" aria-expanded="${!!(VZ.el && VZ.id === v.c.id)}">Ver el feed${IC.chev}</button>` : `<button type="button" class="cmp-lk" data-pp="cmp-tablero">Abrir su tablero${IC.chev}</button>`;
    const feed = v.cli.tipo !== 'mensual' || (v.vc && !fp.length) ? '' : `<div class="cmp-feed"><div class="cmp-fh">${IC.tablero}<b>En el feed</b><span>${fp.length}${fp.length ? ` · ${nP} ${nP === 1 ? 'publicada' : 'publicadas'}` : ''}</span>${lk}</div>`
      + (fp.length ? `<div class="cmp-tira">${fp.slice(0, 12).map(x => miniatura(x, v.vc)).join('')}</div>` : '') + `</div>`;
    return `<section class="cmp-k cmp-llena" aria-label="${esc(nom)}" data-ap="entregables"><div class="cmp-kh"><h2${apT(v, 'entregables')}>${esc(nom)}</h2><span class="cmp-n">${todos.length ? `${nH} de ${todos.length}` : ''}</span>${ojo(v, 'entregables', nom)}</div><div class="cmp-l" data-fit="entregables">${h}</div>${feed}</section>`;
  }
  // a post's thumbnail, the one of now (never revoked here: A55-17); without one, its frame
  function miniatura(x, vc) {
    const id = x.s.photos && x.s.photos[0], f = id && M.files && M.files[id];
    const pend = !x.hecho ? ' cmp-pend' : '', pp = vc ? 'cmp-vpub' : 'cmp-pub';
    return f && f.thumbUrl ? `<button type="button" class="cmp-mi${pend}" data-pp="${pp}" data-key="${esc(x.key)}" data-slot="${esc(x.id)}" title="${esc(x.nombre)} · ${esc(dia(x.dia))}"><img src="${esc(f.thumbUrl)}" alt="" loading="lazy" decoding="async"></button>`
      : `<button type="button" class="cmp-mi cmp-sin${pend}" data-pp="${pp}" data-key="${esc(x.key)}" data-slot="${esc(x.id)}" title="${esc(x.nombre)} · ${esc(dia(x.dia))}"></button>`;
  }

  // ---------- Brief: the questions of its meeting, not a copy ----------
  // in its «Vista cliente», only with the eye of «Preguntas» of its meeting open and something in it (D-392)
  const briefVisto = v => { const a = preguntasDe(v.reu); return !!(a && a.visible !== false && (a.grupos || []).some(g => (g.items || []).length)); };
  function brief(v) {
    const nom = v.nom('brief'), r = v.reu, a = preguntasDe(r), L = a ? (a.grupos || []).flatMap(g => (g.items || []).map(i => ({ ...i, g: g.nombre }))) : [];
    const n = L.length, k = L.filter(i => i.hecha).length;
    const oculto = !a || a.visible === false;   // its eye is the one of «Preguntas» of its meeting (D-392)
    const ojoB = r && a ? (oculto ? `<button type="button" class="cmp-oc on" data-pp="cmp-ojob" aria-pressed="false" title="${esc(nom)}: el cliente no lo ve · clic: que lo vea">${IC.ojoNo}</button>` : `<button type="button" class="cmp-oc" data-pp="cmp-ojob" aria-pressed="true" title="${esc(nom)}: el cliente lo ve · clic: ocultarlo">${IC.ojo}</button>`) : '';
    let body;
    if (!r) body = `<p class="cmp-vacio">Sin reunión. <b>+ Nuevo › Reunión</b> trae sus preguntas de descubrimiento.</p>`;
    else if (!n) body = `<p class="cmp-vacio">Su reunión aún no tiene preguntas: ábrela y pulsa «Cargar preguntas de descubrimiento».</p>`;
    else {
      const abiertas = L.filter(i => !i.hecha), gs = (a.grupos || []).filter(g => (g.items || []).length && (g.items || []).every(i => i.hecha));
      const hechas = gs.reduce((s, g) => s + g.items.length, 0);
      body = abiertas.map(i => v.vc ? `<div class="cmp-q" title="${esc(i.p)}"><span class="cmp-pq" aria-hidden="true"></span><span class="cmp-kx">${esc(i.p)}</span><span class="cmp-kg">${esc(i.g)}</span></div>`
        : `<button type="button" class="cmp-q" data-pp="cmp-reu" data-id="${esc(r.id)}" title="${esc(i.p)} · clic: abrir la reunión"><span class="cmp-pq" aria-hidden="true"></span><span class="cmp-kx">${esc(i.p)}</span><span class="cmp-kg">${esc(i.g)}</span></button>`).join('')
        + (gs.length ? `<div class="cmp-q cmp-hecho"><span class="cmp-ok">${IC.hecho}</span><span class="cmp-kx">${esc(gs.map(g => g.nombre).join(', ').replace(/, ([^,]*)$/, ' y $1'))} · ${hechas} de ${hechas}</span></div>` : '');
    }
    const lk = r && (!v.vc || visibleSes(r)) ? `<button type="button" class="cmp-lk" data-pp="${v.vc ? 'cmp-vcita' : 'cmp-reu'}" data-id="${esc(r.id)}">${esc(r.fecha ? 'Reunión del ' + dia(r.fecha) : r.txt)}${IC.chev}</button>` : '';
    return `<section class="cmp-k cmp-brief" aria-label="${esc(nom)}" data-ap="brief"><div class="cmp-kh"><h2${apT(v, 'brief')}>${esc(nom)}</h2><span class="cmp-n">${n ? `${k} de ${n}` : ''}</span>${v.vc ? '' : ojoB}${lk}</div><div class="cmp-l" data-fit="brief">${body}</div></section>`;
  }

  // ---------- Calendario: only its months; what has a date, one thing a day with «+N»; a click on a day, its window ----------
  function mesesDe(v) {
    const [a, b] = v.tr, out = []; let m = a.slice(0, 7);
    while (m <= b.slice(0, 7) && out.length < 24) { out.push(m); m = I().addMonths(m, 1); }
    return out;
  }
  function delDia(v) {
    const ev = new Map(), pon = (f, x) => { if (!f) return; if (!ev.has(f)) ev.set(f, []); ev.get(f).push(x); };
    for (const x of v.feed.posts) pon(x.dia, { o: 0, t: x.hora || '99', html: `<span class="cmp-ce${tipoCls(x.tipo)}">${miniCe(x)}<span>${esc(x.nombre)}</span></span>`, titulo: `${x.nombre} · ${x.tipo}`, hora: x.hora, abrir: v.vc ? () => verPub(x.key, x.id) : () => abrirPub(x.key, x.id) });
    const hsN = new Map(); for (const s of v.feed.hs) hsN.set(s.dia, (hsN.get(s.dia) || 0) + 1);
    for (const [f, n] of hsN) pon(f, { o: 2, t: '99', html: `<span class="cmp-ce"><span>${n === 1 ? 'Historia' : n + ' historias'}</span></span>`, titulo: n === 1 ? 'Una historia' : `${n} historias`, hora: '', abrir: v.vc ? null : () => abrirTablero(v.c, f) });
    for (const k of v.citas) { if (!k.fecha) continue; const reu = esReu(k); pon(k.fecha, { o: 1, t: k.hora || '99', html: `<span class="cmp-ce cmp-ses">${reu ? IC.reunion : IC.sesion}<span>${esc(k.hora || k.txt)}</span></span>`, titulo: `${reu ? 'Reunión' : 'Sesión'} · ${k.txt}`, hora: k.hora || '', abrir: v.vc ? () => verCita(k.id) : () => P().abrirCard(k.id) }); }
    for (const x of v.ents) if (x.e === 'aprobar' && x.dia) pon(x.dia, { o: 1, t: '98', html: `<span class="cmp-ce cmp-apr"><span>${v.vc ? 'Por aprobar' : 'Aprobar'}</span></span>`, titulo: `${x.nombre} · por aprobar`, hora: '', abrir: v.vc ? null : () => dlgEntregable(v.c.id, x.id) });   // its client approves it in its web (lot 5)
    for (const l of ev.values()) l.sort((a, b) => a.t.localeCompare(b.t) || a.o - b.o);
    return ev;
  }
  const miniCe = x => { const id = x.s.photos && x.s.photos[0], f = id && M.files && M.files[id]; return f && f.thumbUrl ? `<img class="cmp-th" src="${esc(f.thumbUrl)}" alt="" loading="lazy" decoding="async">` : '<i class="cmp-th" aria-hidden="true"></i>'; };
  function calendario(v) {
    const nom = v.nom('calendario'), ms = mesesDe(v), h = v.h;
    if (!V.mes || !ms.includes(V.mes)) V.mes = ms.includes(h.slice(0, 7)) ? h.slice(0, 7) : ms[0];
    const mes = V.mes, i = ms.indexOf(mes), [y, m] = mes.split('-').map(Number), w0 = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, ini = mas(mes + '-01', -w0);
    const nd = new Date(Date.UTC(y, m, 0)).getUTCDate(), filas = Math.ceil((w0 + nd) / 7);
    const ev = delDia(v), an0 = v.c.numeros && v.c.numeros.anuncio, an = v.vc && v.oc.anuncio ? null : an0, hd = new Set(v.hitos.flatMap(x => { const o = []; for (let d = x.dia; d <= x.finDia && o.length < 60; d = mas(d, 1)) o.push(d); return o; }));
    let g = DS.map(d => `<span class="cmp-wd">${d}</span>`).join('');
    for (let k = 0; k < filas * 7; k++) {
      const f = mas(ini, k), fuera = f.slice(0, 7) !== mes, l = ev.get(f) || [], ad = an && an.desde && an.hasta && f >= an.desde && f <= an.hasta;
      const hito = hd.has(f) ? `<i class="cmp-dia" title="${esc(v.hitos.filter(x => f >= x.dia && f <= x.finDia).map(x => x.nombre).join(' · '))}"></i>` : '';
      g += `<div class="cmp-dd${fuera ? ' cmp-fuera' : ''}${f === h ? ' cmp-hoy' : ''}${ad ? ' cmp-ad' : ''}" data-day="${f}"><span class="cmp-nu"><b>${+f.slice(8)}</b>${hito}${l.length > 1 ? `<span class="cmp-cm">+${l.length - 1}</span>` : ''}</span>${l.length ? `<button type="button" class="cmp-cb" data-pp="cmp-dchip" data-day="${f}" title="${esc(l[0].titulo)}">${l[0].html}</button>` : ''}</div>`;
    }
    const ley = `<span class="cmp-ley"><span><i class="cmp-dl"></i>hito</span>${an && an.desde ? '<span><i class="cmp-al"></i>anuncio</span>' : ''}</span>`;
    const fl = ms.length > 1 ? `<span class="cmp-fl"><button type="button" class="ibtn" data-pp="cmp-mes" data-d="-1" aria-label="Mes anterior"${i <= 0 ? ' disabled' : ''}>${IC.atras}</button><button type="button" class="ibtn" data-pp="cmp-mes" data-d="1" aria-label="Mes siguiente"${i >= ms.length - 1 ? ' disabled' : ''}>${IC.chev}</button></span>` : '';
    return `<section class="cmp-k cmp-cal cmp-llena" aria-label="${esc(nom)}" data-ap="calendario"><div class="cmp-ch"><h2${apT(v, 'calendario')}>${esc(nom)}</h2><span class="cmp-mes">${MSL[m - 1]}</span>${fl}${ojo(v, 'calendario', nom)}${ley}</div><div class="cmp-gr" style="--filas:${filas}">${g}</div></section>`;
  }

  // ---------- Acciones and Creadores, one block with two tabs; Números under ----------
  // its «Vista cliente» (D-393): what its client sees of its actions and creators, only to look; nothing for it, no block
  function accionesVc(v) {
    const c = v.c, o = v.oc, ac = o.acciones ? [] : c.acciones || [], cr = o.creadores ? [] : (c.creadores || []).filter(k => k.estado !== 'descartado');
    const si = ac.filter(a => a.estado === 'si'), hechas = ac.filter(a => a.estado === 'hecha'), ideas = ac.filter(a => a.estado === 'idea'), conA = !!(si.length || hechas.length || ideas.length);
    if (!conA && !cr.length) return '';
    const tab = cr.length && (V.tab === 'creadores' || !conA) ? 'creadores' : 'acciones', nA = v.nom('acciones'), nC = v.nom('creadores');
    const crOk = cr.filter(k => k.estado === 'confirmado' || k.estado === 'entregado').length;
    const t = (k, nom, n, sel) => `<button type="button" role="tab" class="cmp-tab${sel ? ' cmp-on' : ''}" data-pp="cmp-tab" data-k="${k}" aria-selected="${sel}"><span class="cmp-tn" data-k="${k}">${esc(nom)}</span><span class="cmp-n">${n}</span></button>`;
    const tabs = `<div class="cmp-tabs" role="tablist">${conA ? t('acciones', nA, si.length ? `${si.length} sí` : '', tab === 'acciones') : ''}${cr.length ? t('creadores', nC, `${crOk} de ${cr.length}`, tab === 'creadores') : ''}</div>`;
    const ico = a => a.estado === 'hecha' ? [' cmp-ok', IC.hechoC] : a.estado === 'si' ? [' cmp-si', IC.hecho] : ['', IC.circulo];
    const fila = a => `<div class="cmp-r cmp-ra${a.estado === 'hecha' ? ' cmp-hecha' : ''}"><span class="cmp-ck${ico(a)[0]}" aria-hidden="true">${ico(a)[1]}</span><span class="cmp-kx">${esc(a.txt)}</span><span class="cmp-f">${esc(a.cuando || '')}</span></div>`;
    const body = tab === 'creadores'
      ? cr.map(k => `<div class="cmp-r"><span class="cmp-tb">${IC.arroba}</span><span class="cmp-kx">${esc(k.quien)}${k.entrega ? ` <span class="cmp-sub2">· ${esc(k.entrega)}</span>` : ''}</span><span class="cmp-es${k.estado === 'entregado' ? ' cmp-ok' : k.estado === 'confirmado' ? ' cmp-conf' : ' cmp-mute'}">${esc(ESTADO_CR[k.estado] || '')}</span></div>`).join('')
      : si.map(fila).join('')
        + (hechas.length ? (V.abiertos.has('a:hechas') ? hechas.map(fila).join('') : `<button type="button" class="cmp-pl" data-pp="cmp-plg" data-k="a:hechas" aria-expanded="false"><span class="cmp-ok">${IC.hecho}</span>${hechas.length === 1 ? '1 hecha' : hechas.length + ' hechas'}<span class="cmp-chv">${IC.abajo}</span></button>`) : '')
        + (ideas.length ? (V.abiertos.has('a:ideas') ? `<button type="button" class="cmp-pl" data-pp="cmp-plg" data-k="a:ideas" aria-expanded="true"><b>Ideas · ${ideas.length}</b><span class="cmp-chv cmp-arr">${IC.abajo}</span></button>` + ideas.map(fila).join('') : `<button type="button" class="cmp-pl" data-pp="cmp-plg" data-k="a:ideas" aria-expanded="false"><b>Ideas · ${ideas.length}</b><span class="cmp-ideas">${esc(ideas.map(a => a.txt).join(' · '))}</span></button>`) : '');
    return `<section class="cmp-k cmp-acc2" aria-label="${esc(conA ? nA : nC)}${conA && cr.length ? ' y ' + esc(nC) : ''}" data-ap="${tab}">${tabs}<div class="cmp-l" data-fit="${tab}">${body}</div></section>`;
  }
  function acciones(v) {
    if (v.vc) return accionesVc(v);
    const c = v.c, cr = c.creadores || [], tab = cr.length && V.tab === 'creadores' ? 'creadores' : 'acciones';
    const ac = c.acciones || [], si = ac.filter(a => a.estado === 'si'), hechas = ac.filter(a => a.estado === 'hecha'), ideas = ac.filter(a => a.estado === 'idea');
    const nA = v.nom('acciones'), nC = v.nom('creadores'), crOk = cr.filter(k => k.estado === 'confirmado' || k.estado === 'entregado').length;
    const t = (k, nom, n, sel) => `<button type="button" role="tab" class="cmp-tab${sel ? ' cmp-on' : ''}" data-pp="cmp-tab" data-k="${k}" aria-selected="${sel}" title="${sel ? 'Doble clic: cambiar el nombre' : ''}"><span class="cmp-tn" data-k="${k}">${esc(nom)}</span>${v.oc[k] ? `<span class="cmp-oct" title="El cliente no lo ve">${IC.ojoNo}</span>` : ''}<span class="cmp-n">${n}</span></button>`;
    const tabs = `<div class="cmp-tabs" role="tablist">${t('acciones', nA, si.length ? `${si.length} sí` : '', tab === 'acciones')}${cr.length ? t('creadores', nC, `${crOk} de ${cr.length}`, tab === 'creadores') : ''}${ojo(v, tab, tab === 'acciones' ? nA : nC)}</div>`;
    let body;
    if (tab === 'creadores') body = cr.filter(k => k.estado !== 'descartado' || V.abiertos.has('cr:desc')).map(k => `<button type="button" class="cmp-r${k.estado === 'descartado' ? ' cmp-hecha' : ''}" data-pp="cmp-cre" data-id="${esc(k.id)}" title="${esc(k.quien)} · clic: cambiarlo"><span class="cmp-tb">${IC.arroba}</span><span class="cmp-kx">${esc(k.quien)}${k.entrega ? ` <span class="cmp-sub2">· ${esc(k.entrega)}</span>` : ''}</span>${k.derechos ? '<span class="cmp-es cmp-mute" title="Firmó los derechos de uso">Derechos</span>' : ''}<span class="cmp-es${k.estado === 'entregado' ? ' cmp-ok' : k.estado === 'confirmado' ? ' cmp-conf' : ' cmp-mute'}">${esc(ESTADO_CR[k.estado] || '')}</span></button>`).join('')
      + (cr.some(k => k.estado === 'descartado') && !V.abiertos.has('cr:desc') ? `<button type="button" class="cmp-pl" data-pp="cmp-plg" data-k="cr:desc" aria-expanded="false">${cr.filter(k => k.estado === 'descartado').length} descartados<span class="cmp-chv">${IC.abajo}</span></button>` : '');
    else if (!ac.length && V.ed !== 'accion-nueva') body = `<p class="cmp-vacio">Sin acciones. Apunta cada idea con <b>+ Nuevo › Acción</b>.</p>`;
    else {
      const fila = a => `<div class="cmp-r cmp-ra${a.estado === 'hecha' ? ' cmp-hecha' : ''}" data-acc="${esc(a.id)}"><button type="button" class="cmp-ck${a.estado === 'hecha' ? ' cmp-ok' : a.estado === 'si' ? ' cmp-si' : ''}" data-pp="cmp-aest" data-id="${esc(a.id)}" title="${a.estado === 'si' ? 'Sí · clic: hecha' : a.estado === 'hecha' ? 'Hecha · clic: sí' : 'Idea · clic: sí'}">${a.estado === 'hecha' ? IC.hechoC : a.estado === 'si' ? IC.hecho : IC.circulo}</button><span class="cmp-kx" data-pp="cmp-atxt" data-id="${esc(a.id)}" title="Clic: cambiarla · clic derecho: más">${esc(a.txt)}</span><span class="cmp-f" data-pp="cmp-acu" data-id="${esc(a.id)}" title="Clic: cuándo">${esc(a.cuando || '')}</span></div>`;
      const nueva = V.ed === 'accion-nueva' ? `<div class="cmp-r cmp-ra" data-acc="_nueva"><span class="cmp-ck">${IC.circulo}</span><span class="cmp-kx cmp-escr" data-pp="cmp-atxt" data-id="_nueva"></span></div>` : '';
      body = nueva + si.map(fila).join('')
        + (hechas.length ? (V.abiertos.has('a:hechas') ? hechas.map(fila).join('') : `<button type="button" class="cmp-pl" data-pp="cmp-plg" data-k="a:hechas" aria-expanded="false"><span class="cmp-ok">${IC.hecho}</span>${hechas.length === 1 ? '1 hecha' : hechas.length + ' hechas'}<span class="cmp-chv">${IC.abajo}</span></button>`) : '')
        + (ideas.length ? (V.abiertos.has('a:ideas') ? `<button type="button" class="cmp-pl" data-pp="cmp-plg" data-k="a:ideas" aria-expanded="true"><b>Ideas · ${ideas.length}</b><span class="cmp-chv cmp-arr">${IC.abajo}</span></button>` + ideas.map(fila).join('') : `<button type="button" class="cmp-pl" data-pp="cmp-plg" data-k="a:ideas" aria-expanded="false"><b>Ideas · ${ideas.length}</b><span class="cmp-ideas">${esc(ideas.map(a => a.txt).join(' · '))}</span></button>`) : '');
    }
    return `<section class="cmp-k cmp-acc2" aria-label="${esc(nA)}${cr.length ? ' y ' + esc(nC) : ''}" data-ap="${tab}">${tabs}<div class="cmp-l" data-fit="${tab}">${body}</div></section>`;
  }
  // its «Vista cliente» (D-393): the leads; the ad only with its eye open; the payment as «Tus pagos» (cobros.js), its PDF to download
  function numerosVc(v) {
    const c = v.c, o = v.oc, nom = v.nom('numeros'), n = c.numeros || {}, le = n.leads || {}, an = o.anuncio ? null : n.anuncio, X = I(), h = v.h, C = X.cob;
    const real = le.real, meta = le.meta;
    const leads = !o.leads && (real != null || meta != null) ? `<div class="cmp-met" data-ln="leads"><div class="cmp-v cmp-acc"><span class="cmp-num">${esc(String(real != null ? real : 0))}</span><small>de ${meta != null ? esc(String(meta)) : '—'} leads</small></div>`
      + (meta ? `<div class="cmp-barra"><i style="width:${Math.min(100, (real || 0) / meta * 100).toFixed(1)}%"></i></div>` : '') + `</div>` : '';
    const cpl = an && an.eur != null && real ? ` · ${eur(Math.round(an.eur / real * 100) / 100)} por lead` : '';
    const anuncio = an ? `<div class="cmp-an"><div class="cmp-s">${IC.anuncio}<span>${esc(an.nombre || 'Anuncio')}${an.eur != null ? ` · ${esc(eur(an.eur))}` : ''}${an.desde && an.hasta ? ` · ${esc(dia(an.desde))}–${esc(dia(an.hasta))}` : ''}${esc(cpl)}</span></div></div>` : '';
    let pagos = '';
    const cobs = o.cobro || !C ? [] : v.cobros.slice().sort((a, b) => String(a.vence || a.emitida || a.creada || '').localeCompare(String(b.vence || b.emitida || b.creada || '')));
    if (!o.cobro && n.incluida && !cobs.length) pagos = `<div class="cmp-met" data-ln="cobro"><p class="cmp-vacio">Incluida en tu plan.</p></div>`;
    else if (cobs.length) {
      const tot = cobs.reduce((s, r) => s + (+r.importe || 0), 0), pag = cobs.filter(r => r.cobrada).reduce((s, r) => s + (+r.importe || 0), 0);
      const filas = cobs.map(r => {
        const k = C.estado(r, h).k, [cls, txt] = k === 'cobrada' ? ['cmp-ok', 'Pagada'] : k === 'retrasada' ? ['cmp-no', 'Pendiente'] : ['cmp-aprobar', 'Pendiente'];   // as «Tus pagos»: paid or still to pay
        const cu = k === 'cobrada' ? `pagada el ${dia(r.cobrada)}` : k === 'retrasada' ? `venció el ${dia(r.vence)}` : r.vence ? `vence el ${dia(r.vence)}` : '';
        const dl = r.pdf ? `<button type="button" class="ibtn cmp-dl" data-co="dl" data-id="${esc(r.id)}" title="Descargar la factura (PDF)" aria-label="Descargar la factura de ${esc(r.concepto || 'este pago')} (PDF)">${IC.descarga}</button>` : '';
        return `<div class="cmp-r"><span class="cmp-kx">${esc(r.concepto || 'Pago')} · ${esc(eur(r.importe))}</span><span class="cmp-f">${esc(cu)}</span><span class="cmp-es ${cls}">${txt}</span>${dl}</div>`;
      }).join('');
      pagos = `<div class="cmp-met" data-ln="cobro"><div class="cmp-v">${esc(eur(pag))}<small>de ${esc(eur(tot))} pagados</small></div><div class="cmp-barra cmp-ink"><i style="width:${tot ? Math.min(100, pag / tot * 100).toFixed(1) : 0}%"></i></div></div><div class="cmp-l" data-fit="cobros">${filas}</div>`;
    }
    if (!leads && !anuncio && !pagos) return '';
    return `<section class="cmp-k cmp-llena cmp-numeros" aria-label="${esc(nom)}" data-ap="numeros"><div class="cmp-kh"><h2>${esc(nom)}</h2></div>${leads}${anuncio}${pagos ? `${leads || anuncio ? '<div class="cmp-sep"></div>' : ''}${pagos}` : ''}</section>`;
  }
  function numeros(v) {
    if (v.vc) return numerosVc(v);
    const c = v.c, nom = v.nom('numeros'), n = c.numeros || {}, le = n.leads || {}, an = n.anuncio, X = I(), h = v.h;
    const real = le.real, meta = le.meta;
    const leads = `<div class="cmp-met" data-ln="leads"><div class="cmp-v cmp-acc"><span class="cmp-num" data-pp="cmp-leads" data-k="real" title="Clic: los leads de ahora">${real != null ? esc(String(real)) : '0'}</span><small>de <span class="cmp-num" data-pp="cmp-leads" data-k="meta" title="Clic: la meta">${meta != null ? esc(String(meta)) : '—'}</span> leads</small>${ojo(v, 'leads', 'Los leads')}</div>`
      + (meta ? `<div class="cmp-barra"><i style="width:${Math.min(100, (real || 0) / meta * 100).toFixed(1)}%"></i></div>` : '') + `</div>`;
    const cpl = an && an.eur != null && real ? ` · ${eur(Math.round(an.eur / real * 100) / 100)} por lead` : '';
    const anuncio = an ? `<button type="button" class="cmp-s" data-pp="cmp-anuncio" data-ln="anuncio" title="Clic: cambiarlo">${IC.anuncio}<span>${esc(an.nombre || 'Anuncio')}${an.eur != null ? ` · ${esc(eur(an.eur))} del cliente` : ''}${an.desde && an.hasta ? ` · ${esc(dia(an.desde))}–${esc(dia(an.hasta))}` : ''}${esc(cpl)}</span></button>${ojo(v, 'anuncio', 'El anuncio')}` : '';
    const C = X.cob, cobs = v.cobros, tot = cobs.reduce((s, r) => s + (+r.importe || 0), 0);   // its total, with its IVA (D-374)
    const cob = cobs.filter(r => r.cobrada).reduce((s, r) => s + (+r.importe || 0), 0);
    let pagos = '';
    if (n.incluida && !cobs.length) pagos = `<div class="cmp-met" data-ln="cobro"><p class="cmp-vacio">Incluida en su plan.</p></div>`;
    else if (cobs.length) {
      const filas = cobs.sort((a, b) => String(a.vence || a.emitida || a.creada || '').localeCompare(String(b.vence || b.emitida || b.creada || ''))).map(r => {
        const e = C.estado(r, h), [cls, txt] = e.k === 'cobrada' ? ['cmp-ok', 'Cobrada'] : e.k === 'retrasada' ? ['cmp-no', `Retrasada ${e.dias} ${e.dias === 1 ? 'día' : 'días'}`] : e.k === 'pendiente' ? ['cmp-aprobar', 'Pendiente'] : ['cmp-mute', 'Sin emitir'];
        const cu = r.cobrada ? `cobrada el ${dia(r.cobrada)}` : r.vence ? `vence el ${dia(r.vence)}` : '';
        return `<button type="button" class="cmp-r" data-pp="cmp-cobro" data-id="${esc(r.id)}" title="Clic: cambiarlo"><span class="cmp-kx">${esc(r.concepto || 'Cobro')} · ${esc(C.impTxt ? C.impTxt(r) : eur(r.importe))}</span><span class="cmp-f">${esc(cu)}</span><span class="cmp-es ${cls}">${esc(txt)}</span></button>`;
      }).join('');
      pagos = `<div class="cmp-met" data-ln="cobro"><div class="cmp-v">${esc(eur(cob))}<small>de ${esc(eur(tot))} cobrados</small>${ojo(v, 'cobro', 'El cobro')}</div><div class="cmp-barra cmp-ink"><i style="width:${tot ? Math.min(100, cob / tot * 100).toFixed(1) : 0}%"></i></div></div><div class="cmp-l" data-fit="cobros">${filas}</div>`;
    }
    const nada = meta == null && real == null && !an && !cobs.length && !n.incluida;
    const body = nada ? `<p class="cmp-vacio">Pon la meta de leads, el anuncio y el cobro con <b>+ Nuevo</b>.</p>` : `${leads}${anuncio ? `<div class="cmp-an">${anuncio}</div>` : ''}${pagos ? `<div class="cmp-sep"></div>${pagos}` : ''}`;
    return `<section class="cmp-k cmp-llena cmp-numeros" aria-label="${esc(nom)}" data-ap="numeros"><div class="cmp-kh"><h2 data-pp="cmp-ap" data-k="numeros" title="Doble clic: cambiar el nombre">${esc(nom)}</h2>${ojo(v, 'numeros', nom)}</div>${body}</section>`;
  }

  // ---------- once drawn: the timeline's labels that would touch and «N más» (D-392) ----------
  function despejar(tl) {
    if (!tl) return;
    for (const sel of ['.cmp-h', '.cmp-s']) {
      const l = [...tl.querySelectorAll(sel)].map(e => ({ e, r: e.getBoundingClientRect() })).sort((a, b) => a.r.left - b.r.left);
      const fuerte = e => e.classList.contains('cmp-ancl') || e.classList.contains('cmp-hoyl');
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1].e, b = l[i].e;
        const choca = () => !a.classList.contains('cmp-sin') && !b.classList.contains('cmp-sin') && b.getBoundingClientRect().left < a.getBoundingClientRect().right + 10;
        if (!choca()) continue;
        const debil = fuerte(b) && !fuerte(a) ? a : b;
        debil.classList.add('cmp-corta'); if (choca()) { debil.classList.add('cmp-sin'); if (fuerte(debil)) { debil.classList.remove('cmp-sin'); (debil === a ? b : a).classList.add('cmp-sin'); } }
      }
    }
  }
  const tresCols = () => I().anchura.util() > 1180;
  // what doesn't fit in a block's list goes out and is counted: «y N más» opens the whole block (only in three columns)
  function encajar(root) {
    root.querySelectorAll('.cmp-mas').forEach(x => x.remove());
    root.querySelectorAll('[data-fit] > [data-cmp-oc]').forEach(x => { x.hidden = false; x.removeAttribute('data-cmp-oc'); });
    if (!tresCols()) return;
    root.querySelectorAll('[data-fit]').forEach(l => {
      const lim = l.getBoundingClientRect().bottom + 0.5, hijos = [...l.children];
      if (!hijos.length || hijos[hijos.length - 1].getBoundingClientRect().bottom <= lim) return;
      let ocultas = 0;
      const tapa = el => { el.hidden = true; el.setAttribute('data-cmp-oc', ''); if (el.matches('.cmp-r, .cmp-q, .cmp-pl')) ocultas++; };
      for (let i = hijos.length - 1; i >= 0 && hijos[i].getBoundingClientRect().bottom > lim; i--) tapa(hijos[i]);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cmp-mas'; b.dataset.pp = 'cmp-vermas'; b.dataset.k = l.dataset.fit;
      b.textContent = `y ${Math.max(1, ocultas)} más`; l.appendChild(b);   // measured with its text
      for (let i = hijos.length - 1; i >= 0 && b.getBoundingClientRect().bottom > lim; i--) if (!hijos[i].hidden) tapa(hijos[i]);
      b.textContent = `y ${Math.max(1, ocultas)} más`;
    });
  }
  function tras(page) {
    const ep = page.querySelector('.pp-ep.cmp'); if (!ep) return;
    despejar(ep.querySelector('.cmp-tl'));
    encajar(ep);
    if (!V.ro && window.ResizeObserver) { V.ro = new ResizeObserver(() => { cancelAnimationFrame(V.raf); V.raf = requestAnimationFrame(() => { const e2 = P() && P().page && P().page.querySelector('.pp-ep.cmp'); if (e2) { despejar(e2.querySelector('.cmp-tl')); encajar(e2); } }); }); }
    if (V.ro && V.obs !== ep) { V.ro.disconnect(); V.ro.observe(ep); V.obs = ep; }
    vzSeguir(ep);
    // the thumbnails in sight that aren't read yet: read, then drawn again (in place)
    const c = K().get(V.id), p = P(); if (!c || !p || !p.D) return;
    const falta = vista(c, p.D).feed.posts.map(x => x.s.photos && x.s.photos[0]).filter(id => id && !(M.files[id] && M.files[id].thumbUrl) && !V.pedidas.has(id));
    if (falta.length && I().loadThumbs) { falta.forEach(id => V.pedidas.add(id)); I().loadThumbs(falta).catch(() => {}).then(() => { if (P().st.camp === c.id) P().pintar(); }); }
  }
  V.pedidas = new Set();

  // ---------- writing: one function for every change of a campaign, a step of ⌘Z each (D-392) ----------
  // fn gets a copy of the record and gives it back changed; junta: the steps of one gesture within 2 s are one
  async function cambiar(id, fn, junta) {
    const X = I(), p = P(); if (!K() || !p) return null;
    if (X.locked) { const m = 'La mesa está abierta en otra pestaña: pulsa «Usar aquí».'; if (X.avisoTurno) X.avisoTurno(m); else toast(m); return null; }
    const antes = K().get(id); if (!antes || antes.borrado) return null;
    const a = JSON.parse(JSON.stringify(antes));
    let n = null;
    try { n = await K().cambiar(id, r => fn(r)); } catch (e) { toast('No se pudo guardar la campaña: ' + ((e && e.message) || e)); return null; }
    if (n) p.hacerCamp(id, a, n, junta);
    if (p.st.camp === id) p.pintar();
    return n;
  }
  // what the client will see may not name another client (CE-3): checked in the field, before it is kept
  // the agency's own is never another (D-245); the rule is the core's, the same the iPhone's operations check (D-423)
  const otroCliente = (c, texto) => { const X = I(); return X.camp && X.camp.otro ? X.camp.otro(c, texto) : ''; };

  // ---------- writing in its place: a name, its objective, an action, a section's title, the leads (D-392) ----------
  // Enter keeps it, Esc leaves it as it was; a press elsewhere or the focus going to another element keeps it (never the
  // window losing the focus, A55-46); o: {valor, numero, max, guardar(v) → promise, vacio}
  function escribirEn(el, o) {
    if (!el || V.ed || !el.isConnected) return;
    V.ed = { el, o, vis: el.textContent, v0: o.valor == null ? el.textContent : o.valor };   // vis: what it showed, back if nothing is kept
    el.textContent = V.ed.v0;
    el.setAttribute('contenteditable', 'plaintext-only'); el.setAttribute('role', 'textbox'); el.classList.add('cmp-escr'); el.removeAttribute('title');
    el.focus({ preventScroll: true });
    const rg = document.createRange(); rg.selectNodeContents(el); if (!o.todo) rg.collapse(false); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(rg);
    const fuera = ev => { if (ev.type === 'pointerdown' ? !el.contains(ev.target) : ev.relatedTarget && !el.contains(ev.relatedTarget)) finEscribir(true); };
    V.ed.fuera = fuera; document.addEventListener('pointerdown', fuera, true); el.addEventListener('focusout', fuera);
  }
  async function finEscribir(guardar) {
    const E = V.ed; if (!E) return; V.ed = null;
    document.removeEventListener('pointerdown', E.fuera, true); E.el.removeEventListener('focusout', E.fuera);
    let v = E.el.textContent.replace(/\s+/g, ' ').trim(); if (E.o.max) v = v.slice(0, E.o.max);
    E.el.removeAttribute('contenteditable'); E.el.removeAttribute('role'); E.el.classList.remove('cmp-escr');
    E.el.textContent = E.vis;   // as it was drawn: a drawing with nothing new would leave what was typed (the page isn't drawn again when it's the same)
    if (guardar && v !== String(E.v0).trim()) {
      if (E.o.numero && v !== '' && !/^\d{1,7}$/.test(v.replace(/\./g, ''))) { toast('Escribe un número.'); P().pintar(); return; }
      const m = E.o.numero ? '' : otroCliente(K().get(V.id), v);
      if (m) { toast(m, { ms: 9000 }); P().pintar(); return; }
      await E.o.guardar(E.o.numero ? (v === '' ? null : +v.replace(/\./g, '')) : v);
      if (E.hoja && E.el.isConnected) E.el.textContent = v;   // written in «y N más»: the sheet stays, with it (its page is drawn again)
    } else if (E.o.alSalir) E.o.alSalir();
    P().pintar();
  }

  // ---------- its clicks, its changes and its keys (routed by personal.js while its page is open) ----------
  const camp = () => K().get(V.id);
  let dblT = 0, dblK = '';
  function clic(k, a, e) {
    const c = camp(); if (!c) return;
    if (esVc(c.id)) {   // its «Vista cliente» (D-393): only to look
      if (k === 'cmp-vcita') { verCita(a.dataset.id); return; }
      if (k === 'cmp-vpub') { verPub(a.dataset.key, a.dataset.slot); return; }
      if (k === 'cmp-vistazo') { if (VZ.el) vzCerrar(true); else vzAbrir(a); return; }
      if (!/^cmp-(volver|plg|mes|tab|vermas|dchip)$/.test(k)) return;
    }
    if (V.ed && V.ed.el !== a && a.contains(V.ed.el)) { if (e && e.target && V.ed.el.contains(e.target)) return; }   // inside the name being written (a tab's, in its button): its caret, not its button
    if (V.ed && !V.ed.el.contains(a) && !a.contains(V.ed.el)) finEscribir(true);
    if (k === 'cmp-volver') { P().salirCamp(); return; }
    if (k === 'cmp-nom') { if (!P().seleccionando()) escribirEn(a, { valor: c.nombre, max: 80, guardar: v => v ? cambiar(c.id, r => { r.nombre = v; return r; }) : null }); return; }
    if (k === 'cmp-obj') { escribirEn(a, { valor: c.objetivo || '', max: 200, guardar: v => cambiar(c.id, r => { r.objetivo = v; return r; }) }); return; }
    if (k === 'cmp-nuevo') { menuNuevo(a, c); return; }
    if (k === 'cmp-mas') { menuMas(a, c); return; }
    if (k === 'cmp-hito') { const x = (c.hitos || []).find(y => y.id === a.dataset.id); if (!x) return; if (x.ancla) pedirAncla(c, a); else dlgHito(c.id, x.id); return; }
    if (k === 'cmp-cita' || k === 'cmp-reu') { P().abrirCard(a.dataset.id); return; }
    if (k === 'cmp-ent') { dlgEntregable(c.id, a.dataset.id); return; }
    if (k === 'cmp-ehecho') { const id = a.dataset.id; cambiar(c.id, r => { const x = r.entregables.find(y => y.id === id); if (x) x.estado = x.estado === 'hecho' ? 'pendiente' : 'hecho'; return r; }); return; }
    if (k === 'cmp-pub') { abrirPub(a.dataset.key, a.dataset.slot); return; }
    if (k === 'cmp-tablero') { abrirTablero(c); return; }
    if (k === 'cmp-plg') { const q = a.dataset.k; if (V.abiertos.has(q)) V.abiertos.delete(q); else V.abiertos.add(q); P().pintar(); return; }
    if (k === 'cmp-mes') { const ms = mesesDe(vista(c, P().D)), i = ms.indexOf(V.mes) + (+a.dataset.d); if (ms[i]) { V.mes = ms[i]; P().pintar(); } return; }
    if (k === 'cmp-ojo') { const q = a.dataset.k; cambiar(c.id, r => { r.ocultos = { ...(r.ocultos || {}) }; if (r.ocultos[q]) delete r.ocultos[q]; else r.ocultos[q] = true; return r; }); return; }
    if (k === 'cmp-ojob') { ojoBrief(c); return; }
    if (k === 'cmp-tab') {
      const q = a.dataset.k, ahora = Date.now();
      if (dblK === 'tab:' + q && ahora - dblT < 450 && V.tab === q) { dblT = 0; renombrar(c, q, a.querySelector('.cmp-tn')); return; }   // a double click on the tab in use: its name (D-206)
      dblT = ahora; dblK = 'tab:' + q;
      if (V.tab !== q) { V.tab = q; P().pintar(); }
      return;
    }
    if (k === 'cmp-aest') { const id = a.dataset.id; cambiar(c.id, r => { const x = r.acciones.find(y => y.id === id); if (x) x.estado = x.estado === 'si' ? 'hecha' : 'si'; return r; }); return; }
    if (k === 'cmp-atxt') { const id = a.dataset.id, x = (c.acciones || []).find(y => y.id === id); if (!x) return; escribirEn(a, { valor: x.txt, max: 200, guardar: v => cambiar(c.id, r => { if (v) { const y = r.acciones.find(z => z.id === id); if (y) y.txt = v; } else r.acciones = r.acciones.filter(z => z.id !== id); return r; }) }); return; }
    if (k === 'cmp-acu') { const id = a.dataset.id, x = (c.acciones || []).find(y => y.id === id); if (!x) return; escribirEn(a, { valor: x.cuando || '', max: 40, guardar: v => cambiar(c.id, r => { const y = r.acciones.find(z => z.id === id); if (y) y.cuando = v; return r; }) }); return; }
    if (k === 'cmp-cre') { dlgCreador(c.id, a.dataset.id); return; }
    if (k === 'cmp-leads') { const q = a.dataset.k, le = (c.numeros && c.numeros.leads) || {}; escribirEn(a, { valor: le[q] != null ? String(le[q]) : '', numero: true, todo: true, guardar: v => cambiar(c.id, r => { r.numeros = { ...(r.numeros || {}) }; r.numeros.leads = { ...(r.numeros.leads || {}), [q]: v }; return r; }) }); return; }
    if (k === 'cmp-anuncio') { dlgAnuncio(c.id); return; }
    if (k === 'cmp-cobro') { dlgCobro(c.id, a.dataset.id); return; }
    if (k === 'cmp-vermas') { verMas(c, a.dataset.k); return; }
    if (k === 'cmp-dchip') { const l = delDia(vista(c, P().D, esVc(c.id))).get(a.dataset.day); if (l && l[0] && l[0].abrir) l[0].abrir(); return; }   // a thing of a day: opened directly (D-390); in its «Vista cliente» a story or one to approve opens nothing
    if (k === 'cmp-ap') return;   // a section's title: its name with a double click (dbl)
  }
  // a double click on a section's title: its name in its place (D-206); a click on it does nothing else (A55-13)
  function dbl(e) {
    const c = camp(); if (!c || V.ed || esVc(c.id)) return false;
    const h = e.target.closest && e.target.closest('[data-pp="cmp-ap"]'); if (!h) return false;
    e.preventDefault(); renombrar(c, h.dataset.k, h); return true;
  }
  function renombrar(c, q, el) {
    if (!el || !SERIE[q] || esVc(c.id)) return;
    escribirEn(el, { valor: (c.nombres && c.nombres[q]) || SERIE[q], max: 40, todo: true, guardar: v => cambiar(c.id, r => { r.nombres = { ...(r.nombres || {}) }; if (!v || v === SERIE[q]) delete r.nombres[q]; else r.nombres[q] = v; return r; }) });
  }
  function ojoBrief(c) {
    const p = P(), r = reunionDe(c, citasDe(c)); if (!r) return;
    p.cambiar(r.id, x => { const a = preguntasDe(x); if (!a) return null; a.visible = a.visible === false; return x; }).then(() => p.pintar());
  }
  // its switch «Vista cliente» (D-393), as a sporadic client's (D-378): its page as its client sees it; off, Kevin's
  function cambio(t) {
    if (!(t && t.matches && t.matches('[data-pp="cmp-vc"]'))) return false;
    const p = P(), c = camp(); if (!c || !p) return true;
    if (V.ed) finEscribir(true);
    p.st.campVc = t.checked ? c.id : null; vzCerrar(); p.pintar();
    return true;
  }
  function tecla(e) {
    if (!V.ed) return false;
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finEscribir(true); return true; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finEscribir(false); return true; }
    return false;
  }
  const ocupada = () => { const E = V.ed; if (E && !E.el.isConnected) { V.ed = null; document.removeEventListener('pointerdown', E.fuera, true); } return !!V.ed; };   // a node gone (its sheet closed): nothing being written
  const vivo = n => !!(V.ed && n.nodeType === 1 && n === V.ed.el);
  function cerrar() { if (V.ed) finEscribir(true); vzCerrar(); V.id = null; if (V.ro) { V.ro.disconnect(); V.obs = null; } }
  // its right click: a section's title (its name, back to the one of serie), an action, a group
  function menu(e) {
    const c = camp(); if (!c || !P().page || !P().page.contains(e.target)) return false;
    if (esVc(c.id)) { e.preventDefault(); return true; }   // its «Vista cliente»: no menu (D-228)
    const t = e.target.closest('[data-pp="cmp-ap"], .cmp-tn, [data-acc], [data-pp="cmp-grupo"], [data-pp="cmp-cita"]');
    if (!t) {   // a day of its calendar: what its window makes (D-585)
      const d = e.target.closest('.cmp-dd[data-day]');
      if (d && M.diaVentana && M.diaVentana.menu && M.diaVentana.menu(e.clientX, e.clientY, diaCrear(c), d.dataset.day, `[data-ap="calendario"] .cmp-dd[data-day="${CSS.escape(d.dataset.day)}"]`)) { e.preventDefault(); e.stopPropagation(); return true; }
      return false;
    }
    e.preventDefault(); const p = P();
    if (t.matches('[data-pp="cmp-ap"], .cmp-tn')) {
      const q = t.dataset.k, nom = (c.nombres && c.nombres[q]) || SERIE[q];
      p.abrirMenu(e.clientX, e.clientY, [['ren', 'Cambiar el nombre', () => renombrar(c, q, t)], ...(nom !== SERIE[q] ? [['serie', `Volver a «${esc(SERIE[q])}»`, () => cambiar(c.id, r => { r.nombres = { ...(r.nombres || {}) }; delete r.nombres[q]; return r; })]] : [])]);
      return true;
    }
    if (t.matches('[data-acc]')) {
      const id = t.dataset.acc, x = (c.acciones || []).find(y => y.id === id); if (!x) return true;
      const est = q => () => cambiar(c.id, r => { const y = r.acciones.find(z => z.id === id); if (y) y.estado = q; return r; });
      p.abrirMenu(e.clientX, e.clientY, [['idea', 'Idea', est('idea')], ['si', 'Sí', est('si')], ['hecha', 'Hecha', est('hecha')], ['desc', 'Descartada', est('descartada')], '-', ['del', 'Eliminar', () => cambiar(c.id, r => { r.acciones = r.acciones.filter(z => z.id !== id); return r; })]]);
      return true;
    }
    if (t.matches('[data-pp="cmp-grupo"]')) { dlgGrupo(c.id, t.dataset.id); return true; }
    if (t.matches('[data-pp="cmp-cita"]')) { const id = t.dataset.id; p.abrirMenu(e.clientX, e.clientY, [['abrir', 'Abrir', () => p.abrirCard(id)], ['quitar', 'Quitar de la campaña', () => p.cambiar(id, x => { delete x.campana; return x; }).then(() => p.pintar())]]); return true; }
    return false;
  }

  // what a day of its calendar makes (D-584, D-585): for its client and of it; a task made there is not drawn in it (it says where it went)
  const diaCrear = c => ({ cliente: c.cliente, donde: 'campana', campana: c.id, ve: false });
  // ---------- «+ Nuevo» and «⋯» ----------
  const mi = (ic, t) => `<span class="pp-mi">${IC[ic]}${t}</span>`;
  function menuNuevo(a, c) {
    const p = P(), q = a.getBoundingClientRect(), cli = cliente(c.cliente);
    const libres = clase => [...p.TK.values()].filter(k => k && k.tipo === 'sesion' && !k._b && !k.campana && (clase === 'reunion') === esReu(k) && (p.clis ? p.clis(k) : [k.cliente]).includes(c.cliente));
    const ses = clase => {
      const l = libres(clase), hacer = () => nuevaSesion(c, clase);
      if (!l.length) return hacer();
      const r = a.getBoundingClientRect();
      p.abrirMenu(r.left, r.bottom + 4, [['nueva', clase === 'reunion' ? 'Nueva reunión' : 'Nueva sesión', hacer], '-', ...l.slice(0, 12).map(k => [k.id, `${esc(k.txt)}${k.fecha ? ` <span class="co-mf">· ${esc(dia(k.fecha))}</span>` : ''}`, () => p.cambiar(k.id, x => { x.campana = c.id; return x; }).then(() => p.pintar())])], a);
    };
    p.abrirMenu(q.left, q.bottom + 4, [
      ['ent', mi('entregable', 'Entregable'), () => dlgEntregable(c.id)], ['hito', mi('hito', 'Hito'), () => dlgHito(c.id)],
      ['acc', mi('accion', 'Acción'), () => nuevaAccion(c)], ['cre', mi('arroba', 'Creador'), () => dlgCreador(c.id)], '-',
      ['ses', mi('sesion', 'Sesión'), () => ses('fotovideo')], ['reu', mi('reunion', 'Reunión'), () => ses('reunion')], '-',
      ['anu', mi('anuncio', 'Anuncio'), () => dlgAnuncio(c.id)], ['cob', mi('euro', 'Cobro'), () => dlgCobro(c.id)]
    ], a);
    if (cli.tipo === 'otro') toast('Su cliente ya no está en la Mesa.');
  }
  function nuevaSesion(c, clase) {
    const p = P(); if (!p.EXT.sesion || !p.EXT.sesion.nueva) return;
    const cli = cliente(c.cliente), e = p.TK.get(c.cliente);
    p.EXT.sesion.nueva({ ctx: null, campo: 'ficha', desde: cli.tipo === 'esp' && e ? e : { cliente: c.cliente }, clase: clase === 'reunion' ? 'reunion' : undefined, campana: c.id });
  }
  function nuevaAccion(c) {
    const p = P(); V.tab = 'acciones'; V.ed = null;
    cambiar(c.id, r => { r.acciones = [{ id: K().idC('a'), txt: 'Nueva acción', estado: 'idea', cuando: '' }, ...(r.acciones || [])]; V.abiertos.add('a:ideas'); return r; }).then(n => {
      if (!n) return; const id = n.acciones[0].id, el = p.page && p.page.querySelector(`[data-pp="cmp-atxt"][data-id="${CSS.escape(id)}"]`);
      if (el) escribirEn(el, { valor: 'Nueva acción', max: 200, todo: true, guardar: v => cambiar(c.id, r => { if (v) { const y = r.acciones.find(z => z.id === id); if (y) y.txt = v; } else r.acciones = r.acciones.filter(z => z.id !== id); return r; }) });
    });
  }
  function menuMas(a, c) {
    const p = P(), q = a.getBoundingClientRect(), h = (c.hitos || []).find(x => x.ancla);
    p.abrirMenu(q.right - 240, q.bottom + 4, [['ancla', `Cambiar la fecha de ${esc(h ? 'la ' + h.nombre.toLowerCase() : 'su día clave')}…`, () => pedirAncla(c, a)], '-', ['del', 'Eliminar campaña', () => eliminar(c.id)]], a);
  }
  // its anchor to another day: what goes by D±n moves with it, in one step (D-391); a session left on the other side, said
  function pedirAncla(c, a) {
    const p = P(), r0 = a.getBoundingClientRect();
    p.pedirFecha(r0, { valor: c.ancla && c.ancla.fecha }, async f => {
      if (!f || f === (c.ancla && c.ancla.fecha)) return;
      const antes = JSON.parse(JSON.stringify(K().get(c.id))), viejo = c.ancla.fecha;
      let n = null; try { n = await K().ancla(c.id, f); } catch (e) { toast('No se pudo mover: ' + ((e && e.message) || e)); return; }
      if (!n) return;
      p.hacerCamp(c.id, antes, n); p.pintar();
      const cruzan = citasDe(n).filter(k => k.fecha && (k.fecha < viejo) !== (k.fecha < f)).length;
      toast(`${n.hitos.find(x => x.ancla) ? n.hitos.find(x => x.ancla).nombre : 'Su día clave'}: ${dia(f)}. Lo que va con «D±n» se ha movido con ella.${cruzan ? ` ${cruzan === 1 ? 'Una sesión queda' : cruzan + ' sesiones quedan'} al otro lado: muévelas si hace falta.` : ''}`, { ms: 8000 });
    });
  }
  // «Eliminar campaña» (D-391): without asking, its notice with «Deshacer»; its sessions, meetings, payments and posts stay
  async function eliminar(id) {
    const p = P(), c = K().get(id); if (!c) return;
    const antes = JSON.parse(JSON.stringify(c));
    let r = null; try { r = await K().borrar(id); } catch (e) { toast('No se pudo eliminar: ' + ((e && e.message) || e)); return; }
    if (!r) return;
    p.hacerCamp(id, antes, null);
    const paso = p.H.u[p.H.u.length - 1];
    if (p.st.camp === id) p.salirCamp(false);
    toast(`Campaña eliminada: «${c.nombre}».`, { action: 'Deshacer', ms: 6000, key: 'cmp-eliminada', onAction: async () => { const x = K().get(id); if (x && !x.borrado) return; if (p.H.u[p.H.u.length - 1] === paso) await p.deshacer(false); else { await K().devolver(antes); } p.pintar(); } });
  }

  // ---------- its dialogs: a deliverable, a hito, a group, a creator, the ad, a payment ----------
  // a date: «Desde <its key day>» (D±n, it moves with it) or «Fija»
  function fechaHTML(c, x, pre, fija) {   // fija: a new one with that day fixed (a day of its calendar, D-584)
    const rel = x ? Number.isInteger(x.d) : !fija, a = (c.hitos || []).find(h => h.ancla), an = a ? a.nombre.toLowerCase() : 'su día clave';
    return `<label>Fecha</label><div class="cmp-seg2" role="radiogroup" aria-label="Cómo va su fecha"><label><input type="radio" name="${pre}-modo" value="d"${rel ? ' checked' : ''}><span>Desde la ${esc(an)}</span></label><label><input type="radio" name="${pre}-modo" value="f"${rel ? '' : ' checked'}><span>Fija</span></label></div>`
      + `<div class="cmp-dn" data-modo="d"${rel ? '' : ' hidden'}><input id="${pre}-d" type="text" maxlength="6" value="${esc(x && Number.isInteger(x.d) ? dn(x.d) : 'D')}" aria-label="Días desde la ${esc(an)}" class="cmp-dd2"><span class="cmp-ayuda" data-pp-ayuda></span></div>`
      + `<div class="cmp-dn" data-modo="f"${rel ? ' hidden' : ''}><input id="${pre}-f" type="date" value="${esc(x && x.fecha ? x.fecha : (x && fechaDe(c, x)) || fija || (c.ancla && c.ancla.fecha) || '')}" aria-label="Fecha fija"></div>`
      + (M.avisosUI && x && x.id && c && c.id && x.estado !== 'hecho' && x.estado !== 'no' ? M.avisosUI.fila(`cmp|${c.id}|${x.id}`, 'cmp', fechaDe(c, x) || '') : '');   // D-475: its aviso
  }
  const leerD = s => { const m = String(s || '').trim().replace(/[−–]/g, '-').match(/^D?\s*([+-]?\s*\d{1,3})?$/i); if (!m) return null; const n = m[1] ? parseInt(m[1].replace(/\s+/g, ''), 10) : 0; return Number.isInteger(n) && Math.abs(n) <= 999 ? n : null; };
  function fechaVivo(f, c) {
    const modos = [...f.querySelectorAll('input[type="radio"][name$="-modo"]')], cajas = [...f.querySelectorAll('.cmp-dn[data-modo]')], d = f.querySelector('.cmp-dd2'), ay = f.querySelector('[data-pp-ayuda]');
    const ayuda = () => { const n = leerD(d.value); ay.textContent = n == null ? 'Escribe D, D−20 o D+5' : `≈ ${dia(mas(c.ancla.fecha, n))} · se mueve con ella`; };
    modos.forEach(r => r.addEventListener('change', () => cajas.forEach(b => { b.hidden = b.dataset.modo !== (modos.find(x => x.checked) || {}).value; })));
    d.addEventListener('input', ayuda); ayuda();
    return () => { const m = (modos.find(x => x.checked) || {}).value; if (m === 'f') { const v = f.querySelector('input[type="date"]').value; return /^\d{4}-\d{2}-\d{2}$/.test(v) ? { fecha: v } : null; } const n = leerD(d.value); return n == null ? null : { d: n }; };
  }
  function dialogo(kind, titulo, cuerpo, boton, alGuardar, borrar) {
    const X = I(); if (!X.showDialog) return null;
    X.showDialog(kind, `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>${titulo}</h3><form class="form cmp-dlg" autocomplete="off">${cuerpo}<p class="ferr" hidden></p><div class="row">${borrar ? '<button type="button" class="btn2 cmp-del" data-cmp-del>Eliminar</button>' : ''}<button type="submit" class="btn">${boton}</button></div></form>`);
    const det = X.root().querySelector('.detail'), f = det && det.querySelector('form.cmp-dlg'); if (!f) return null;
    det.querySelector('.card.dlg').classList.add('cmp-dlgc');
    if (M.controles && M.controles.mejorar) M.controles.mejorar(f);
    const err = f.querySelector('.ferr'), di = m => { err.textContent = m; err.hidden = !m; };
    f.addEventListener('submit', async ev => { ev.preventDefault(); const b = f.querySelector('[type="submit"]'), c = X.confirma(b, { e: ev }); b.disabled = true; let m = null; try { m = await alGuardar(f); } catch (e) { m = String((e && e.message) || e); } if (m) { if (c) c.quitar(); di(m); b.disabled = false; return; } X.closeDetail(c, 'larga'); });   // c: D-1203
    const bd = f.querySelector('[data-cmp-del]'); if (bd) bd.addEventListener('click', async () => { X.closeDetail(); await borrar(); });
    const pr = f.querySelector('input[type="text"]'); if (pr) { pr.focus(); pr.select(); }
    return f;
  }
  const val = (f, s) => { const e = f.querySelector(s); return e ? String(e.value || '').trim() : ''; };
  function dlgEntregable(cid, eid, fija) {   // fija: a new one, from a day of its calendar, with that day fixed (D-584, D-585)
    const c = K().get(cid); if (!c) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fija || '')) fija = '';
    const x = eid ? (c.entregables || []).find(e => e.id === eid) : null; if (eid && !x) return;
    const tipos = ['Foto', 'Carrusel', 'Reel', 'Historias', 'Fotos', 'Vídeo', 'Anuncio', 'Otro'];
    const gs = c.grupos || [], gOpt = `<option value="">${gs.length ? 'El de su fecha' : 'Sin grupo'}</option>${gs.map(g => `<option value="${esc(g.id)}"${x && x.grupo === g.id ? ' selected' : ''}>${esc(g.nombre)}</option>`).join('')}<option value="_nuevo">Nuevo grupo…</option>`;
    const est = Object.entries(ESTADO_ENT).map(([k, t]) => `<option value="${k}"${(x ? x.estado : 'pendiente') === k ? ' selected' : ''}>${t}</option>`).join('');
    const hitosOpt = `<option value="">Hasta el final</option>${(c.hitos || []).map(h => `<option value="${esc(h.id)}">${esc(h.nombre)}</option>`).join('')}`;
    const cuerpo = `<label for="ce-n">Nombre</label><input id="ce-n" type="text" maxlength="120" value="${esc(x ? x.nombre : '')}" placeholder="Ej.: Anuncio de preventa" required>`
      + `<div class="cmp-fila"><div><label for="ce-t">Tipo</label><select id="ce-t">${tipos.map(t => `<option${(x ? x.tipo : 'Fotos') === t ? ' selected' : ''}>${t}</option>`).join('')}</select></div><div><label for="ce-g">Grupo</label><select id="ce-g">${gOpt}</select></div></div>`
      + `<div class="cmp-fila" data-ng hidden><div><label for="ce-gn">Nombre del grupo</label><input id="ce-gn" type="text" maxlength="60" placeholder="Ej.: Preventa"></div><div><label for="ce-gh">Llega hasta</label><select id="ce-gh">${hitosOpt}</select></div></div>`
      + fechaHTML(c, x, 'ce', x ? '' : fija) + (x ? `<label for="ce-e">Estado</label><select id="ce-e">${est}</select>` : '')
      + `<label for="ce-x">Lo que verá el cliente <span>(para aprobarlo)</span></label><textarea id="ce-x" maxlength="2200" rows="2" placeholder="Texto (opcional)">${esc(x ? x.texto : '')}</textarea>`
      + `<input id="ce-l" type="text" inputmode="url" maxlength="1000" placeholder="Enlace al vídeo (opcional, https://…)" value="${esc(x ? x.enlace : '')}">`;
    const f = dialogo('cmp-ent', x ? 'Entregable' : 'Nuevo entregable', cuerpo, x ? 'Guardar' : 'Añadir', async f => {
      const nombre = val(f, '#ce-n'); if (!nombre) return 'Ponle un nombre.';
      const cu = leerF(); if (!cu) return 'Mira su fecha: D, D−20, D+5 o una fecha fija.';
      const m = otroCliente(c, nombre) || otroCliente(c, val(f, '#ce-x')); if (m) return m;
      const enl = val(f, '#ce-l'); if (enl && !/^https:\/\/\S+$/i.test(enl)) return 'El enlace tiene que empezar por https://';
      let g = val(f, '#ce-g'), nuevoG = null;
      if (g === '_nuevo') { const gn = val(f, '#ce-gn'); if (!gn) return 'Ponle un nombre al grupo.'; const mg = otroCliente(c, gn); if (mg) return mg; nuevoG = { id: K().idC('g'), nombre: gn, hasta: val(f, '#ce-gh') }; g = nuevoG.id; }
      const n = await cambiar(cid, r => {
        if (nuevoG) r.grupos = [...(r.grupos || []), nuevoG];
        const base = { nombre, tipo: val(f, '#ce-t') || 'Otro', grupo: g, ...cu, texto: val(f, '#ce-x'), enlace: enl };
        if (x) { const i = r.entregables.findIndex(e => e.id === x.id); if (i >= 0) { const { d, fecha, ...y } = r.entregables[i]; r.entregables[i] = { ...y, ...base, estado: val(f, '#ce-e') || y.estado }; } }
        else r.entregables = [...(r.entregables || []), { id: K().hex16(), estado: 'pendiente', fotos: [], ...base }];
        return r;
      });
      return n ? null : 'No se pudo guardar.';
    }, x ? () => cambiar(cid, r => { r.entregables = r.entregables.filter(e => e.id !== x.id); return r; }) : null);
    if (!f) return;
    const leerF = fechaVivo(f, c), gsel = f.querySelector('#ce-g'), ng = f.querySelector('[data-ng]');
    gsel.addEventListener('change', () => { ng.hidden = gsel.value !== '_nuevo'; if (!ng.hidden) f.querySelector('#ce-gn').focus(); });
  }
  function dlgHito(cid, hid) {
    const c = K().get(cid); if (!c) return;
    const x = hid ? (c.hitos || []).find(h => h.id === hid) : null; if (hid && !x) return;
    const dur = [1, 2, 3, 4, 5, 6, 7, 14].map(n => `<option value="${n}"${(x ? x.dias || 1 : 1) === n ? ' selected' : ''}>${n === 1 ? 'Un día' : n === 7 ? 'Una semana' : n === 14 ? 'Dos semanas' : n + ' días'}</option>`).join('');
    const cuerpo = `<label for="ch-n">Nombre</label><input id="ch-n" type="text" maxlength="60" value="${esc(x ? x.nombre : '')}" placeholder="Ej.: Preventa" required>`
      + (x && x.ancla ? '' : fechaHTML(c, x, 'ch')) + `<label for="ch-u">Dura</label><select id="ch-u">${dur}</select><p class="cmp-ayuda">Un grupo de entregables puede acabar en este hito.</p>`;
    const f = dialogo('cmp-hito', x ? 'Hito' : 'Nuevo hito', cuerpo, x ? 'Guardar' : 'Añadir', async f => {
      const nombre = val(f, '#ch-n'); if (!nombre) return 'Ponle un nombre.';
      const m = otroCliente(c, nombre); if (m) return m;
      const cu = x && x.ancla ? null : leerF(); if (!(x && x.ancla) && !cu) return 'Mira su fecha: D, D−20, D+5 o una fecha fija.';
      const ds = +val(f, '#ch-u') || 1;
      const n = await cambiar(cid, r => {
        if (x) { const i = r.hitos.findIndex(h => h.id === x.id); if (i >= 0) { const y = r.hitos[i]; if (y.ancla) r.hitos[i] = { ...y, nombre, dias: ds }; else { const { d, fecha, ...z } = y; r.hitos[i] = { ...z, nombre, dias: ds, ...cu }; } } }
        else r.hitos = [...(r.hitos || []), { id: K().idC('h'), nombre, dias: ds, ...cu }];
        return r;
      });
      return n ? null : 'No se pudo guardar.';
    }, x && !x.ancla ? () => cambiar(cid, r => { r.hitos = r.hitos.filter(h => h.id !== x.id); r.grupos = (r.grupos || []).map(g => g.hasta === x.id ? { ...g, hasta: '' } : g); return r; }) : null);
    const leerF = f && !(x && x.ancla) ? fechaVivo(f, c) : null;
  }
  function dlgGrupo(cid, gid) {
    const c = K().get(cid), x = c && (c.grupos || []).find(g => g.id === gid); if (!x) return;
    const hitosOpt = `<option value="">Hasta el final</option>${(c.hitos || []).map(h => `<option value="${esc(h.id)}"${x.hasta === h.id ? ' selected' : ''}>${esc(h.nombre)}</option>`).join('')}`;
    dialogo('cmp-grupo', 'Grupo', `<label for="cg-n">Nombre</label><input id="cg-n" type="text" maxlength="60" value="${esc(x.nombre)}" required><label for="cg-h">Llega hasta</label><select id="cg-h">${hitosOpt}</select>`, 'Guardar', async f => {
      const nombre = val(f, '#cg-n'); if (!nombre) return 'Ponle un nombre.'; const m = otroCliente(c, nombre); if (m) return m;
      return (await cambiar(cid, r => { const g = r.grupos.find(y => y.id === gid); if (g) { g.nombre = nombre; g.hasta = val(f, '#cg-h'); } return r; })) ? null : 'No se pudo guardar.';
    }, () => cambiar(cid, r => { r.grupos = r.grupos.filter(g => g.id !== gid); r.entregables = r.entregables.map(e => e.grupo === gid ? { ...e, grupo: '' } : e); return r; }));
  }
  function dlgCreador(cid, kid) {
    const c = K().get(cid); if (!c) return;
    const x = kid ? (c.creadores || []).find(k => k.id === kid) : null; if (kid && !x) return;
    const est = Object.entries(ESTADO_CR).map(([k, t]) => `<option value="${k}"${(x ? x.estado : 'propuesto') === k ? ' selected' : ''}>${t}</option>`).join('');
    const cuerpo = `<label for="cc-q">Su @ o su nombre público</label><input id="cc-q" type="text" maxlength="60" value="${esc(x ? x.quien : '')}" placeholder="@usuario" required>`
      + `<div class="cmp-fila"><div><label for="cc-e">Qué entrega</label><input id="cc-e" type="text" maxlength="120" value="${esc(x ? x.entrega : '')}"></div><div><label for="cc-r">Qué recibe</label><input id="cc-r" type="text" maxlength="120" value="${esc(x ? x.recibe : '')}"></div></div>`
      + `<label for="cc-s">Estado</label><select id="cc-s">${est}</select><label class="cmp-chk"><input id="cc-d" type="checkbox"${x && x.derechos ? ' checked' : ''}> Firmó los derechos de uso</label><p class="cmp-ayuda">Solo su @ o su nombre público: ni teléfono, ni correo, ni DNI.</p>`;
    dialogo('cmp-cre', x ? 'Creador' : 'Nuevo creador', cuerpo, x ? 'Guardar' : 'Añadir', async f => {
      const quien = val(f, '#cc-q'); if (!quien) return 'Pon su @ o su nombre público.';
      if (/[^\s@]+@[^\s@]+\.[a-z]{2,}|\+?\d[\d\s]{7,}/i.test(quien)) return 'Solo su @ o su nombre público: ni correo ni teléfono.';
      const m = otroCliente(c, quien) || otroCliente(c, val(f, '#cc-e')) || otroCliente(c, val(f, '#cc-r')); if (m) return m;
      const y = { quien, entrega: val(f, '#cc-e'), recibe: val(f, '#cc-r'), estado: val(f, '#cc-s') || 'propuesto', derechos: !!f.querySelector('#cc-d').checked };
      const t0 = V.tab; if (!x) V.tab = 'creadores';   // a new one: its tab in sight, drawn with it
      const n = await cambiar(cid, r => { if (x) r.creadores = r.creadores.map(k => k.id === x.id ? { ...k, ...y } : k); else r.creadores = [...(r.creadores || []), { id: K().idC('k'), ...y }]; return r; });
      if (!n) V.tab = t0;
      return n ? null : 'No se pudo guardar.';
    }, x ? () => cambiar(cid, r => { r.creadores = r.creadores.filter(k => k.id !== x.id); return r; }) : null);
  }
  function dlgAnuncio(cid) {
    const c = K().get(cid); if (!c) return;
    const an = c.numeros && c.numeros.anuncio;
    const cuerpo = `<label for="ca-n">Nombre</label><input id="ca-n" type="text" maxlength="80" value="${esc(an ? an.nombre : 'Anuncio')}" required>`
      + `<label for="ca-e">Presupuesto (lo paga el cliente)</label><input id="ca-e" type="text" inputmode="decimal" maxlength="12" value="${an && an.eur != null ? esc(String(an.eur).replace('.', ',')) : ''}" placeholder="0 €">`
      + `<div class="cmp-fila"><div><label for="ca-d">Desde</label><input id="ca-d" type="date" value="${esc(an ? an.desde || '' : '')}"></div><div><label for="ca-h">Hasta</label><input id="ca-h" type="date" value="${esc(an ? an.hasta || '' : '')}"></div></div>`;
    dialogo('cmp-anu', an ? 'Anuncio' : 'Nuevo anuncio', cuerpo, an ? 'Guardar' : 'Añadir', async f => {
      const nombre = val(f, '#ca-n') || 'Anuncio', m = otroCliente(c, nombre); if (m) return m;
      const t = val(f, '#ca-e').replace(/\s|€/g, '').replace(/\./g, '').replace(',', '.'), e = t === '' ? null : +t; if (t !== '' && !(e >= 0)) return 'El presupuesto, en euros.';
      const d = val(f, '#ca-d'), h = val(f, '#ca-h'); if (d && h && h < d) return 'Acaba antes de empezar.';
      return (await cambiar(cid, r => { r.numeros = { ...(r.numeros || {}), anuncio: { nombre, eur: e, desde: d, hasta: h } }; return r; })) ? null : 'No se pudo guardar.';
    }, an ? () => cambiar(cid, r => { r.numeros = { ...(r.numeros || {}), anuncio: null }; return r; }) : null);
  }
  // a payment of the campaign: a free one of its client (D-377) marked with it; a monthly one may say «Incluida en su plan»
  function dlgCobro(cid, rid) {
    const c = K().get(cid), C = I().cob; if (!c || !C) return;
    const x = rid ? C.get(rid) : null, cli = cliente(c.cliente), inc = c.numeros && c.numeros.incluida;
    const cuerpo = (cli.tipo !== 'esp' && !x ? `<label class="cmp-chk"><input id="co-inc" type="checkbox"${inc ? ' checked' : ''}> Incluida en su plan (sin cobro aparte)</label>` : '')
      + `<div data-co-campos${inc && !x ? ' hidden' : ''}><label for="co-c">Concepto</label><input id="co-c" type="text" maxlength="80" value="${esc(x ? x.concepto : c.nombre)}">`
      + `<div class="cmp-fila"><div><label for="co-i">Importe${(x ? +x.iva : cli.iva) ? ' (sin IVA)' : ''}</label><input id="co-i" type="text" inputmode="decimal" maxlength="12" value="${x ? esc(String(x.base != null ? x.base : x.importe || '').replace('.', ',')) : ''}" placeholder="0 €"></div><div><label for="co-v">Vence</label><input id="co-v" type="date" value="${esc(x ? x.vence || '' : '')}"></div></div>`
      + `<label class="cmp-chk"><input id="co-ok" type="checkbox"${x && x.cobrada ? ' checked' : ''}> Cobrada${x && x.cobrada ? ` el ${esc(dia(x.cobrada))}` : ''}</label></div>`;
    const f = dialogo('cmp-cob', x ? 'Cobro' : 'Nuevo cobro', cuerpo, x ? 'Guardar' : 'Añadir', async f => {
      const ic = f.querySelector('#co-inc');
      if (ic && ic.checked) { return (await cambiar(cid, r => { r.numeros = { ...(r.numeros || {}), incluida: true }; return r; })) ? null : 'No se pudo guardar.'; }
      const con = val(f, '#co-c') || c.nombre, m = otroCliente(c, con); if (m) return m;
      const t = val(f, '#co-i').replace(/\s|€/g, '').replace(/\./g, '').replace(',', '.'), imp = t === '' ? 0 : +t; if (!(imp >= 0)) return 'El importe, en euros.';
      const v = val(f, '#co-v'), ok = f.querySelector('#co-ok').checked;
      // what's typed is its base and its IVA the client's (D-374): «Sin IVA», 0
      const impDe = iva => (imp > 0 ? { base: imp, iva, importe: C.ivaTotal ? C.ivaTotal(imp, iva) : imp } : { importe: 0, iva });
      try {
        // only what was changed here, over the payment as it is now: what another device did meanwhile stays (D-757). Paid there too, its
        // day and how it was paid stay; without an amount, no base; one of before without its IVA, its total as it's written (D-374, as the
        // table «Cobros»); deleted there, it doesn't come back
        if (x) {
          const cI = imp !== +(x.base != null ? x.base : x.importe || 0), cC = con !== (String(x.concepto || '').trim() || c.nombre), cV = v !== (x.vence || ''), cO = ok !== !!x.cobrada;
          if ((cI || cC || cV || cO) && !(await C.parche(x.id, r => {
            if (cC) r.concepto = con; if (cV) r.vence = v; if (cO) r.cobrada = ok ? r.cobrada || hoy() : '';
            if (cI) { if (r.iva == null) r.importe = imp; else { delete r.base; Object.assign(r, impDe(+r.iva)); } }
            return r;
          }))) return 'Este cobro ya no está: se eliminó mientras tanto.';
        }
        else { await C.guardar({ id: C.nuevoId(), cliente: c.cliente, periodo: '', concepto: con, ...impDe(cli.iva), factura: '', emitida: '', vence: v, cobrada: ok ? hoy() : '', pdf: '', creada: hoy(), campana: cid }); if (inc) await cambiar(cid, r => { r.numeros = { ...(r.numeros || {}), incluida: false }; return r; }); }
      } catch (e) { return 'No se pudo guardar: ' + ((e && e.message) || e); }
      P().pintar(); return null;
    }, x ? async () => { let a = null; try { a = await C.borrar(x.id); } catch (e) { toast('No se pudo eliminar el cobro.'); return; } P().pintar(); if (a) toast('Cobro eliminado.', { action: 'Deshacer', ms: 6000, onAction: async () => { try { await C.devolver(a); } catch (e) { toast('No se pudo devolver el cobro.'); } P().pintar(); } }); } : null);   // «Deshacer» puts back what cobBorrar gave: its record and its PDF
    if (f) { const ic = f.querySelector('#co-inc'), cp = f.querySelector('[data-co-campos]'); if (ic) ic.addEventListener('change', () => { cp.hidden = ic.checked; }); }
  }
  // «y N más»: the whole block in a sheet (the mesa's dialog), each row with its click
  function verMas(c, k) {
    const X = I(), p = P(), v = vista(c, p.D), sec = p.page && p.page.querySelector(`[data-fit="${CSS.escape(k)}"]`); if (!sec) return;
    const cont = sec.cloneNode(true); cont.querySelectorAll('[data-cmp-oc]').forEach(x => { x.hidden = false; x.removeAttribute('data-cmp-oc'); }); cont.querySelectorAll('.cmp-mas').forEach(x => x.remove());
    const nom = k === 'cobros' ? 'Cobros' : v.nom(k);
    X.showDialog('cmp-mas', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>${esc(nom)}</h3><div class="cmp-hoja">${cont.innerHTML}</div>`);
    const det = X.root().querySelector('.detail'); if (!det) return;
    det.querySelector('.card.dlg').classList.add('cmp-dlgc', 'cmp-dlgl');
    det.querySelector('.cmp-hoja').addEventListener('click', ev => {
      const a = ev.target.closest('[data-pp]'); if (!a) return; ev.preventDefault(); ev.stopPropagation();
      if (V.ed && V.ed.el === a) return;                     // writing in it: its caret
      if (/^cmp-(atxt|acu)$/.test(a.dataset.pp)) { if (V.ed) finEscribir(true); clic(a.dataset.pp, a, ev); if (V.ed && V.ed.el === a) V.ed.hoja = true; return; }   // an action's text: written here, in the sheet (B2 of lot 4's review)
      X.closeDetail(); clic(a.dataset.pp, a, ev);
    });
  }

  // ---------- its boards: «Abrir su tablero» and a post's window (P3: «‹ <campaign>» on the board to come back, D-392) ----------
  async function tableroDe(c, f, D0) {   // D0: what was read (the iPhone's, D-394); on the Mac, the page's
    const X = I(), bs = ((D0 ? D0.boards : await X.idbAll('boards').catch(() => [])) || []).filter(b => b && b.client === c.cliente && b.month).sort((a, b) => a.month.localeCompare(b.month));
    if (!bs.length) return null;
    const enDia = d => bs.find(b => X.inBoard ? X.inBoard(d, b) : Array.from({ length: b.span || 1 }, (_, i) => X.addMonths(b.month, i)).includes(d.slice(0, 7)));   // by its cycle (a board from the 22nd, F-100)
    const h = f || hoy(), [a, b2] = K().tramo(c);
    if (f) return enDia(f) || null;
    if (h >= a && h <= b2 && enDia(h)) return enDia(h);   // the month of today, if it is of the campaign
    const p = P(), D = D0 || (p && p.D), prim = D ? feedDe(c, D).posts.find(x => !x.hecho) : null;   // else the one of its first post pending
    return (prim && bs.find(b => b.key === prim.key)) || enDia(a) || bs[bs.length - 1];
  }
  async function abrirTablero(c, f) {
    const b = await tableroDe(c, f); if (!b) { toast('Su cliente aún no tiene tablero.'); return; }
    vuelta(c.id); const p = P(); p.cerrarCard && p.CARD && p.cerrarCard(true);
    if (p.st.on) { const X = I(); const id = c.id; p.st.camp = null; p.st.campDe = null; try { sessionStorage.removeItem('mesa-pp-camp'); } catch (e) { /* */ } V.vuelta = { id, cli: c.cliente }; M.personal.cerrar(); if (!(X.S && X.S.key === b.key)) await irOpen(b.key); else X.render(); }
    else await irOpen(b.key);
  }
  async function abrirPub(key, slot) {
    const c = camp(); if (!c) return;
    vuelta(c.id); const p = P(), X = I();
    V.vuelta = { id: c.id, cli: c.cliente }; p.st.camp = null; p.st.campDe = null; try { sessionStorage.removeItem('mesa-pp-camp'); } catch (e) { /* */ }
    if (p.st.on) M.personal.cerrar();
    if (!(X.S && X.S.key === key)) await irOpen(key);
    if (slot && X.S && X.S.slots.some(s => s.id === slot) && X.openDetail) X.openDetail(slot, 0);
  }
  // a post of any of its client's boards in its window of always as its client sees it (D-295): only to look, the board open stays
  // as it is (D-393); a session or a meeting, fixed in «Ver como el cliente» (D-219)
  function boardDe(key) { const X = I(), p = P(); if (X.S && X.S.key === key) return X.S; return (p && p.D && (p.D.boards || []).find(b => b.key === key)) || null; }
  function verPub(key, slot) { const B = boardDe(key), X = I(); if (B && X.openIG) X.openIG(slot, 0, true, B); }
  const verCita = id => { const p = P(); if (p) p.abrirCard(id, { vc: true, de: `.pp-ep.cmp [data-id="${CSS.escape(id)}"]` }); };

  // ---------- «Ver el feed» (P1, D-393): a small glimpse of its feed beside its link, in its «Vista cliente» ----------
  // It doesn't cover the page and goes with Esc, a press outside it or the pointer leaving it (never the window losing the focus,
  // A55-46; never with its post's window over it: Esc closes only that one). A post opens its window as its client sees it.
  const VZ = { el: null, id: null, lk: null, t: 0 };
  const vzPosts = v => v.feed.posts.slice().sort((a, b) => String(b.dia || '').localeCompare(String(a.dia || '')) || String(b.hora || '').localeCompare(String(a.hora || '')));   // as its feed: the newest first
  function vzHTML(v) {
    const fp = vzPosts(v), nP = fp.filter(x => x.hecho).length;
    const mi = x => {
      const id = x.s.photos && x.s.photos[0], f = id && M.files && M.files[id], img = f && f.thumbUrl ? `<img src="${esc(f.thumbUrl)}" alt="" decoding="async">` : '';
      return `<button type="button" class="cmp-vzm${img ? '' : ' cmp-sin'}" data-vz="${esc(x.key)}" data-slot="${esc(x.id)}" title="${esc(x.nombre)} · ${esc(dia(x.dia))}${x.e === 'publicado' ? '' : ' · ' + esc(PUB_CLI[x.e] || '')}">${img}${x.e === 'aprobar' ? '<span class="cmp-vzb">Por aprobar</span>' : ''}</button>`;
    };
    return `<div class="cmp-vzh"><b>El feed de la campaña</b><span>${fp.length} · ${nP} ${nP === 1 ? 'publicada' : 'publicadas'}</span></div><div class="cmp-vzg">${fp.map(mi).join('')}</div><p class="cmp-vzp">Pulsa una publicación para verla · Esc&nbsp;cierra</p>`;
  }
  const detAbierta = () => { const d = I().root().querySelector('.detail'); return !!(d && !d.hidden); };
  function vzAbrir(lk) {
    const c = camp(), p = P(); if (!c || !p || !p.D || !lk) return;
    vzCerrar();
    const el = document.createElement('div'); el.className = 'cmp-vz'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'El feed de la campaña');
    el.innerHTML = el._h = vzHTML(vista(c, p.D, true));
    I().root().appendChild(el); Object.assign(VZ, { el, id: c.id, lk });
    lk.setAttribute('aria-expanded', 'true');
    vzColocar();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) el.classList.add('on'); else requestAnimationFrame(() => { if (VZ.el === el) el.classList.add('on'); });
    el.addEventListener('click', ev => { const b = ev.target.closest('[data-vz]'); if (b) verPub(b.dataset.vz, b.dataset.slot); });
    el.addEventListener('pointerenter', () => clearTimeout(VZ.t));
    el.addEventListener('pointerleave', ev => {   // the pointer leaving it: it goes a moment later, unless it came back or went to its link
      if (ev.pointerType === 'touch') return;
      clearTimeout(VZ.t); VZ.t = setTimeout(() => { if (VZ.el === el && !detAbierta() && !el.matches(':hover') && !(VZ.lk && VZ.lk.matches(':hover'))) vzCerrar(false); }, 350);
    });
    el.addEventListener('focusout', ev => { const r = ev.relatedTarget; if (!r || el.contains(r) || (VZ.lk && VZ.lk.contains(r)) || (r.closest && r.closest('.detail'))) return; vzCerrar(false); });   // Tab out of it (not the window losing the focus)
    const b = el.querySelector('.cmp-vzm'); if (b) b.focus({ preventScroll: true });
  }
  // next to its link, never over it: above if it fits, else under, else on the side with more room with its grid shorter (it
  // scrolls inside); inside the window (measured from where it lands, whatever contains it)
  function vzColocar() {
    const el = VZ.el, lk = VZ.lk, g = el && el.querySelector('.cmp-vzg'); if (!el || !lk || !lk.isConnected) return;
    el.style.left = '0px'; el.style.top = '0px'; if (g) g.style.maxHeight = '';
    const o = el.getBoundingClientRect(), r = lk.getBoundingClientRect(), w = el.offsetWidth, m = 8;
    if (r.bottom < 0 || r.top > innerHeight) { vzCerrar(false); return; }   // its link went out of sight with the page
    const arriba = r.top - 10 - m, abajo = innerHeight - r.bottom - 10 - m;
    let h = el.offsetHeight, encima = h <= arriba || (h > abajo && arriba >= abajo);
    if (g && h > (encima ? arriba : abajo)) { g.style.maxHeight = Math.max(120, g.offsetHeight - (h - (encima ? arriba : abajo))) + 'px'; h = el.offsetHeight; }
    const y = encima ? r.top - 10 - h : r.bottom + 10, x = Math.max(I().anchura.barra() + m, Math.min(innerWidth - w - m, r.left));
    el.style.left = Math.round(x - o.left) + 'px'; el.style.top = Math.round(Math.max(m, y) - o.top) + 'px';
  }
  function vzCerrar(foco) {
    const el = VZ.el, lk = VZ.lk; clearTimeout(VZ.t); VZ.el = null; VZ.id = null; VZ.lk = null; if (!el) return;
    if (lk && lk.isConnected) lk.setAttribute('aria-expanded', 'false');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) el.remove(); else { el.classList.remove('on'); setTimeout(() => el.remove(), 160); }
    if (foco) { const l = lk && lk.isConnected ? lk : P() && P().page && P().page.querySelector('[data-pp="cmp-vistazo"]'); if (l) l.focus({ preventScroll: true }); }
  }
  // the page drawn again (a thumbnail that arrived, a change from elsewhere): its glimpse follows its link, or goes with it
  function vzSeguir(ep) {
    if (!VZ.el) return;
    const lk = ep.querySelector('[data-pp="cmp-vistazo"]'), c = camp(), p = P();
    if (!lk || !c || VZ.id !== c.id || !esVc(c.id)) { vzCerrar(false); return; }
    VZ.lk = lk; lk.setAttribute('aria-expanded', 'true');
    const h = vzHTML(vista(c, p.D, true));
    if (VZ.el._h !== h) { const a = document.activeElement, s0 = a && VZ.el.contains(a) && a.dataset.slot; VZ.el.innerHTML = VZ.el._h = h; const b = s0 && VZ.el.querySelector(`[data-slot="${CSS.escape(s0)}"]`); if (b) b.focus({ preventScroll: true }); }
    vzColocar();
  }

  // the way back from the board to the campaign: while its client's board is open; another client takes it away (D-392)
  function vuelta(id) { const c = K().get(id); if (c) V.vuelta = { id, cli: c.cliente }; }
  function vueltaHTML() {
    const X = I(), w = V.vuelta; if (!w || !X || !X.S) return '';
    if (X.S.client !== w.cli || I().root().classList.contains('client')) { V.vuelta = null; return ''; }
    const c = K() && K().get(w.id); if (!c || c.borrado) { V.vuelta = null; return ''; }
    return `<button type="button" class="cmp-vuelta" data-cmp-vuelta="${esc(c.id)}" title="Volver a la campaña">${IC.atras}<span>${esc(c.nombre)}</span></button>`;
  }
  // the pill of a monthly client's campaign in progress, on its board's bar: its name and what is left (D-392)
  function pastillaHTML() {
    const X = I(); if (!X || !X.S || !K() || !K().listo() || X.root().classList.contains('client')) return '';
    if (V.vuelta) { const v = vueltaHTML(); if (v) return v; }
    const l = K().vivas(X.S.client).filter(c => !K().terminada(c)); if (!l.length) return '';
    const c = l[0], f = falta(c);
    return `<button type="button" class="cmp-pill" data-cmp-abrir="${esc(c.id)}" title="Abrir la campaña${l.length > 1 ? ` · tiene ${l.length}` : ''}">${IC.campana}<span class="cmp-pn">${esc(c.nombre)}</span>${f.txt ? `<span class="cmp-pto" aria-hidden="true">·</span><span class="cmp-dato">${esc(f.txt)}</span>` : ''}</button>`;
  }

  // ---------- its line on its client's page ----------
  const cuenta = (c, D) => {
    const l = c.entregables || [], fp = D ? feedDe(c, D).posts : [], n = l.length + fp.length, k = l.filter(e => e.estado === 'hecho').length + fp.filter(x => x.hecho).length;
    const apr = l.filter(e => e.estado === 'aprobar').length;
    return n ? `${k} de ${n} ${n === 1 ? 'entregable' : 'entregables'}${apr ? ` · ${apr} por aprobar` : ''}` : 'sin entregables';
  };
  // one line per campaign at the top of its client's page (D-391): its name, its dates, what is left and its deliverables
  // o.ir: on a «Solo contenido» page (entregas.js), where no page routes its click: the click of the bar's pill
  function lineasHTML(cli, o = {}) {
    const X = K(); if (!X || !X.listo() || !cli) return '';
    const l = X.vivas(cli); if (!l.length) return '';
    const p = P(), D = p && p.D, sep = '<span class="cmp-pto" aria-hidden="true">·</span>';
    return `<div class="cmp-lineas">${l.map(c => {
      const f = falta(c);
      return `<button type="button" class="cmp-linea${f.txt === 'terminada' ? ' terminada' : ''}" ${o.ir ? `data-cmp-abrir="${esc(c.id)}"` : 'data-pp="ep-campana"'} data-cmp="${esc(c.id)}" title="Abrir la campaña"><span class="cmp-av">${IC.campana}</span><b>${esc(c.nombre)}</b><span>${esc(tramoTxt(c))}</span>`
        + (f.txt ? `${sep}<span${f.acc ? ' class="cmp-dato"' : ''}>${esc(f.txt)}</span>` : '') + `${sep}<span class="cmp-cu">${esc(cuenta(c, D))}</span><span class="cmp-chv">${IC.chev}</span></button>`;
    }).join('')}</div>`;
  }
  // under the clients of the personal page: each campaign in progress, one line (D-392, D-952)
  const enMarcha = cli => { const X = K(); return X && X.listo() && cli ? X.vivas(cli).filter(c => !X.terminada(c)) : []; };
  function bloqueHTML(cli, quien) {
    const l = enMarcha(cli), p = P(), D = p && p.D;
    return l.map(c => { const f = falta(c), n = cuenta(c, D); return `<button type="button" class="cmp-bl" data-pp="campana" data-cmp="${esc(c.id)}" aria-label="${esc([`${c.nombre}, campaña de ${quien}`, f.txt, n].filter(Boolean).join(', '))}" title="Abrir la campaña">${IC.campana}<span class="cmp-bt"><b>${esc(c.nombre)}</b> · campaña${f.txt ? ', ' + esc(f.txt) : ''}</span><span class="cmp-bc">${esc(n)}</span></button>`; }).join('');
  }

  // ---------- «Nueva campaña» ----------
  // asks for the least (D-391): its name, its key day and its date (≈ when it isn't fixed yet); the rest, on its page. cli: its
  // client; for a monthly one from the logo's menu, a choice of the monthly clients (the one open, chosen)
  const donde = () => { const p = P(), X = I(); return p && p.st.on ? (p.st.esp || null) : X.S ? X.S.client : X.contCli ? X.contCli() || null : null; };   // the client of where it is
  function nueva(cli, o = {}) {
    const X = I(); if (!X || !X.showDialog || !K()) return;
    const elegir = !cli || o.elegir, CLs = (X.CL || []).filter(c => !c.archivado);
    if (elegir && !CLs.length) { toast('Aún no hay clientes mensuales.'); return; }
    const sel = elegir ? `<label for="cmp-nf-cli">Cliente</label><select id="cmp-nf-cli">${CLs.map(c => `<option value="${esc(c.id)}"${c.id === (cli || X.curClient) ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : '';
    X.showDialog('cmp-nueva', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Nueva campaña</h3><form class="form cmp-nf" autocomplete="off">${sel}`
      + `<label for="cmp-nf-nom">Nombre</label><input id="cmp-nf-nom" type="text" maxlength="80" placeholder="Ej.: Campaña de apertura" required>`
      + `<div class="cmp-nf-2"><div><label for="cmp-nf-dia">Su día clave</label><input id="cmp-nf-dia" type="text" maxlength="60" value="Apertura" required></div>`
      + `<div><label for="cmp-nf-fecha">Fecha</label><input id="cmp-nf-fecha" type="date"></div></div>`
      + `<label class="cmp-nf-aprox"><input id="cmp-nf-aprox" type="checkbox"> La fecha es aproximada (≈)</label>`
      + `<p class="ferr" hidden></p><div class="row"><button type="submit" class="btn">Crear campaña</button></div></form>`);
    const det = X.root().querySelector('.detail'), f = det && det.querySelector('form.cmp-nf'); if (!f) return;
    if (M.controles && M.controles.mejorar) M.controles.mejorar(f);
    const nomI = f.querySelector('#cmp-nf-nom'); if (elegir) nomI.focus();
    const err = f.querySelector('.ferr'), di = m => { err.textContent = m; err.hidden = !m; };
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const quien = elegir ? f.querySelector('#cmp-nf-cli').value : cli;
      const nombre = nomI.value.trim(), diaClave = f.querySelector('#cmp-nf-dia').value.trim(), fecha = f.querySelector('#cmp-nf-fecha').value, aprox = f.querySelector('#cmp-nf-aprox').checked;
      if (!quien) { di('Elige su cliente.'); return; }
      if (!nombre) { di('Ponle un nombre.'); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) { di('Elige la fecha de su día clave.'); return; }
      const m = otroCliente({ cliente: quien }, nombre) || otroCliente({ cliente: quien }, diaClave); if (m) { di(m); return; }
      const b = f.querySelector('[type="submit"]'), c = X.confirma(b, { e: ev }); b.disabled = true;
      let r = null; try { r = await K().nueva({ cliente: quien, nombre, diaClave: diaClave || 'Apertura', fecha, aprox }); } catch (e) { if (c) c.quitar(); di(String((e && e.message) || e)); b.disabled = false; return; }
      X.closeDetail(c, r ? 'larga' : false);
      if (!r) return;
      const p = P(); if (p) p.hacerCamp(r.id, null, r);
      // chosen in the logo's menu, another client than where it was: «‹ <client>» goes to that client's board (B6 of lot 4's review)
      let de = o.de; if (!de && elegir && quien !== donde()) { const b = await tableroDe(r).catch(() => null); de = b ? { t: 'tablero', key: b.key, cli: quien } : { t: 'pp' }; }
      abrir(r.id, de);
    });
  }
  // its page, in the place of the page (personal.js): from its line, its client's board or the personal page
  function abrir(id, de) {
    const p = P(), c = K() && K().get(id); if (!p || !c || c.borrado) return false;
    const X = I();
    if (!de) de = p.st.on && p.st.esp ? { t: 'esp', id: p.st.esp } : p.st.on ? { t: 'pp' } : X.S ? { t: 'tablero', key: X.S.key, cli: X.S.client } : X.contCli && X.contCli() ? { t: 'cont', cli: X.contCli() } : { t: 'pp' };
    return p.abrirCamp(id, de);
  }

  // from a «Vista cliente» (its board's tab, a hito's chip, its line on a sporadic or «Solo contenido» client's page): its page as
  // its client sees it, and «‹ <client>» back to that «Vista cliente» (D-393). The board's goes while it is open (the page can't
  // open over it) and comes back with «‹»
  function abrirVc(id) {
    const p = P(), X = I(), c = K() && K().get(id); if (!p || !c || c.borrado) return false;
    let de = null;
    if (p.st.on && p.st.esp && p.st.espVc === p.st.esp) de = { t: 'esp', id: p.st.esp, vc: true };
    else if (X.root().classList.contains('client')) {
      de = X.S ? { t: 'tablero', key: X.S.key, cli: X.S.client, vc: true } : X.contCli && X.contCli() ? { t: 'cont', cli: X.contCli(), vc: true } : null;
      p.vcPoner(false);
    }
    return p.abrirCamp(id, de || undefined, { vc: true });
  }
  // its board's «Vista cliente»: a tab with its name beside «Calendario» and «Por qué», for the month it is in; it opens its page
  const delMes = ctx => { const k = K(); if (!k || !k.listo() || !ctx || !ctx.cliente) return null; return k.vivas(ctx.cliente).filter(c => { const [a, b] = k.tramo(c); return a.slice(0, 7) <= ctx.mes && b.slice(0, 7) >= ctx.mes; })[0] || null; };


  // ---------- its face in the iPhone (D-394): what movil.js draws, from the same reading as the Mac's page (vista), as plain copies ----------
  // Nothing is mounted there (no listener, no style, no cleaning: lesson R1); only reading. Its dates as a list, the next ones first
  // and the past apart; its deliverables by groups, the pending ones first; its brief's open questions; its actions and creators; its
  // numbers to read. What its client doesn't see goes marked (oculto), as on the Mac's page, never left out: this is Kevin's
  const ESTADO_ENT_M = { aprobar: 'Por aprobar', no: 'No aprobado', aprobado: 'Aprobado' };
  const diaSem = f => `${DS[(new Date(f + 'T12:00:00Z').getUTCDay() + 6) % 7]} ${dia(f)}`;   // «jue 14 ene»
  async function leerM() {   // its campaigns, its tasks and sessions, its payments and the boards: read, nothing opened (lesson F-171)
    const k = K(), p = P(); if (!k || !p || !p.leer) throw new Error('sin núcleo');
    await k.leer(true); if (k.mal()) throw new Error('no se pudieron leer las campañas');
    const d = await p.leer();
    try { if (I().cob && I().cob.leer) await I().cob.leer(); } catch (e) { /* its payments say they failed */ }
    return d;
  }
  // its line for the iPhone (D-394): its name, what is left and how many of its deliverables are done («6 de 12», the approved drawing)
  const cortaM = (c, d) => { const l = c.entregables || [], fp = d ? feedDe(c, d).posts : [], n = l.length + fp.length; return n ? `${l.filter(e => e.estado === 'hecho').length + fp.filter(x => x.hecho).length} de ${n}` : 'sin entregables'; };
  const lineaM = (c, d) => { const f = falta(c); return { id: c.id, nombre: String(c.nombre || ''), tramo: tramoTxt(c), faltaTxt: f.txt, acc: !!f.acc, terminada: f.txt === 'terminada', cuenta: cuenta(c, d), corta: cortaM(c, d) }; };
  async function lineasM(cli, o = {}) {   // o.enMarcha: only the ones not finished (a monthly client's month, as its board's pill)
    const k = K(); if (!cli || !k) return [];
    await k.leer(true); if (k.mal()) throw new Error('no se pudieron leer las campañas');
    if (!k.vivas(cli).some(c => !o.enMarcha || !k.terminada(c))) return [];   // without one, nothing else is read
    const d = await leerM();
    return k.vivas(cli).filter(c => !o.enMarcha || !k.terminada(c)).map(c => lineaM(c, d));
  }
  async function vistaM(id) {
    const d = await leerM(), k = K(), c = k.get(id);
    if (!c || c.borrado) return { id, fuera: true };
    const v = vista(c, d, false), h = v.h, X = I(), C = X.cob, anc = c.ancla && c.ancla.fecha;
    const rel = x => anc && Number.isInteger(x.d) ? dn(x.d) : anc && x.dia ? dn(dias(anc, x.dia)) : '';
    // its dates: its hitos and its sessions and meetings with a day, as the timeline; the past ones apart, the latest first
    const fs = [...v.hitos.map(x => { const dur = (x.dias || 1) > 1, txt = dur ? (x.dia.slice(5, 7) === x.finDia.slice(5, 7) ? `${+x.dia.slice(8)}–${dia(x.finDia)}` : `${dia(x.dia)} – ${dia(x.finDia)}`) : dia(x.dia);
      const aprox = !!(x.ancla && c.ancla.aprox);
      return { k: 'hito', id: x.id, nombre: String(x.nombre || ''), dia: x.dia, fin: x.finDia, hora: '', diaTxt: aprox ? '≈ ' + txt : dur ? txt : diaSem(x.dia), rel: rel(x), ancla: !!x.ancla }; }),
      ...v.citas.filter(s => s.fecha).map(s => ({ k: esReu(s) ? 'reunion' : 'sesion', id: s.id, nombre: String(s.txt || ''), dia: s.fecha, fin: (s.fin && s.fin.fecha) || s.fecha, hora: s.hora || '', diaTxt: diaSem(s.fecha), rel: '', ancla: false }))]
      .sort((a, b) => a.dia.localeCompare(b.dia) || (a.k === 'hito' ? -1 : 0) - (b.k === 'hito' ? -1 : 0) || String(a.hora).localeCompare(String(b.hora)));
    // its deliverables: each row as the Mac's (its type and date, «D−7 · 25 ene» when it goes by its key day), by groups
    const fila = x => x.k === 'p'
      ? { k: 'p', id: x.id, key: x.key, nombre: String(x.nombre), tipo: x.tipo, diaTxt: dia(x.dia), dia: x.dia || '', estado: x.e, estadoTxt: x.e === 'publicado' ? '' : ESTADO_PUB[x.e] || '', aprobar: x.e === 'aprobar', hecho: !!x.hecho }
      : { k: 'e', id: x.id, nombre: String(x.nombre), tipo: x.tipo, diaTxt: [x.d != null ? dn(x.d) : '', dia(x.dia)].filter(Boolean).join(' · '), dia: x.dia || '', estado: x.e, estadoTxt: ESTADO_ENT_M[x.e] || '', aprobar: x.e === 'aprobar', hecho: !!x.hecho };
    const grupos = v.grupos.filter(g => g.l.length).map(g => ({ id: g.id, nombre: String(g.nombre || ''), n: g.l.length, k: g.l.filter(x => x.hecho).length, l: g.l.map(fila) }));
    const fp = v.feed.posts, tb = v.cli.tipo === 'mensual' ? await tableroDe(c, null, d) : null;
    let mes = ''; if (tb) { const ms = Array.from({ length: tb.span || 1 }, (_, i) => X.addMonths(tb.month, i)), prim = fp.find(x => !x.hecho && x.key === tb.key), hm = X.cycleOfDay ? X.cycleOfDay(h, tb.cycleDay) : h.slice(0, 7), cy = d => X.cycleOfDay ? X.cycleOfDay(d, tb.cycleDay) : d.slice(0, 7); mes = ms.includes(hm) && h >= v.tr[0] && h <= v.tr[1] ? hm : prim ? cy(prim.dia) : ms.find(m => m >= cy(v.tr[0])) || ms[0]; }
    // its brief: the open questions of its meeting, each with what the iPhone's sheet needs to answer it (sesPregunta, D-383)
    const r = v.reu, ap = preguntasDe(r), L = ap ? (ap.grupos || []).flatMap(g => (g.items || []).map(i => ({ ap: ap.id, g: g.id, gn: String(g.nombre || ''), q: i.id, p: String(i.p || ''), r: String(i.r || ''), hecha: !!i.hecha }))) : [];
    const gHechos = ap ? (ap.grupos || []).filter(g => (g.items || []).length && g.items.every(i => i.hecha)) : [];
    // all of them by groups, for its sheet «Brief» (D-462): the groups with something to answer first, as they are; the complete ones after
    const gTodos = ap ? (ap.grupos || []).filter(g => (g.items || []).length).map(g => { const l = L.filter(i => i.g === g.id); return { id: g.id, nombre: String(g.nombre || ''), n: l.length, k: l.filter(i => i.hecha).length, items: l }; }) : [];
    const gBrief = [...gTodos.filter(g => g.k < g.n), ...gTodos.filter(g => g.k === g.n)];
    const ac = c.acciones || [], cr = c.creadores || [], crV = cr.filter(x => x.estado !== 'descartado');
    const n = c.numeros || {}, le = n.leads || {}, an = n.anuncio, cobs = v.cobros.slice().sort((a, b) => String(a.vence || a.emitida || a.creada || '').localeCompare(String(b.vence || b.emitida || b.creada || '')));
    const tot = cobs.reduce((s, x) => s + (+x.importe || 0), 0), cob = cobs.filter(x => x.cobrada).reduce((s, x) => s + (+x.importe || 0), 0);
    const pagoM = x => { const e = C.estado(x, h); return { id: x.id, concepto: String(x.concepto || 'Cobro'), importe: C.impTxt ? C.impTxt(x) : eur(x.importe), estado: e.k, estadoTxt: e.k === 'cobrada' ? 'cobrada' : e.k === 'retrasada' ? `retrasada ${e.dias} ${e.dias === 1 ? 'día' : 'días'}` : e.k === 'pendiente' ? 'pendiente' : 'sin emitir' }; };
    const oc = v.oc;
    return {
      id: c.id, nombre: String(c.nombre || ''), objetivo: String(c.objetivo || ''), hoy: h,
      cliente: { id: v.cli.id, nombre: v.cli.nombre, tipo: v.cli.tipo }, tramo: tramoTxt(c), faltaTxt: falta(c).txt, acc: !!falta(c).acc, hoyRel: anc ? dn(dias(anc, h)) : '',
      fechas: { proximas: fs.filter(x => x.fin >= h), pasadas: fs.filter(x => x.fin < h).reverse() },
      entregables: { nombre: v.nom('entregables'), oculto: !!oc.entregables, n: v.cosas.length, hechos: v.cosas.filter(x => x.hecho).length, grupos },
      feed: v.cli.tipo === 'mensual' ? { n: fp.length, publicadas: fp.filter(x => x.hecho).length, key: tb ? tb.key : '', mes } : null,
      brief: { nombre: v.nom('brief'), oculto: !ap || ap.visible === false, reunion: r ? { id: r.id, txt: String(r.txt || ''), diaTxt: r.fecha ? dia(r.fecha) : '' } : null, n: L.length, k: L.filter(i => i.hecha).length, abiertas: L.filter(i => !i.hecha), grupos: gBrief,
        hechosTxt: gHechos.length ? `${gHechos.map(g => g.nombre).join(', ').replace(/, ([^,]*)$/, ' y $1')} · ${gHechos.reduce((s, g) => s + g.items.length, 0)} de ${gHechos.reduce((s, g) => s + g.items.length, 0)}` : '' },
      acciones: { nombre: v.nom('acciones'), oculto: !!oc.acciones, si: ac.filter(a => a.estado === 'si').map(a => ({ id: a.id, txt: String(a.txt || ''), cuando: String(a.cuando || '') })), hechas: ac.filter(a => a.estado === 'hecha').map(a => ({ id: a.id, txt: String(a.txt || ''), cuando: String(a.cuando || '') })), ideas: ac.filter(a => a.estado === 'idea').map(a => String(a.txt || '')), ideasL: ac.filter(a => a.estado === 'idea').map(a => ({ id: a.id, txt: String(a.txt || ''), cuando: String(a.cuando || '') })) },   // ideasL: each one, to open it in its sheet (D-423)
      creadores: { nombre: v.nom('creadores'), oculto: !!oc.creadores, n: cr.length, ok: cr.filter(x => x.estado === 'confirmado' || x.estado === 'entregado').length, l: crV.map(x => ({ id: x.id, quien: String(x.quien || ''), entrega: String(x.entrega || ''), estado: x.estado, estadoTxt: (ESTADO_CR[x.estado] || '').toLowerCase() })) },   // without any, too: the iPhone adds the first one there (D-423)
      numeros: { nombre: v.nom('numeros'), oculto: !!oc.numeros,
        leads: le.real != null || le.meta != null ? { real: le.real != null ? le.real : 0, meta: le.meta != null ? le.meta : null, pct: le.meta ? Math.min(100, (le.real || 0) / le.meta * 100) : 0, oculto: !!oc.leads } : null,
        anuncio: an ? { txt: [an.nombre || 'Anuncio', an.eur != null ? `${eur(an.eur)} del cliente` : '', an.desde && an.hasta ? `${dia(an.desde)}–${dia(an.hasta)}` : '', an.eur != null && le.real ? `${eur(Math.round(an.eur / le.real * 100) / 100)} por lead` : ''].filter(Boolean).join('\u00a0· '), oculto: !!oc.anuncio } : null,
        cobro: cobs.length ? { cobrado: eur(cob), total: eur(tot), pct: tot ? Math.min(100, cob / tot * 100) : 0, oculto: !!oc.cobro, mal: !!(C.mal && C.mal()), pagos: cobs.map(pagoM) } : n.incluida ? { incluida: true, oculto: !!oc.cobro } : null }
    };
  }

  // what the iPhone's sheets edit (D-423): each item as it is kept, with its date in words; the labels are these, never movil.js's
  const ESTADO_AC = { idea: 'Idea', si: 'Sí', hecha: 'Hecha', descartada: 'Descartada' };
  // «D−7 · lun 25 ene» (by its key day) or «lun 25 ene» (fixed); '' without a date
  function cuandoM(c, x) { const f = x && (x.fecha || (Number.isInteger(x.d) && c && c.ancla && c.ancla.fecha ? mas(c.ancla.fecha, x.d) : '')); return f ? [x && Number.isInteger(x.d) && !x.fecha ? dn(x.d) : '', diaSem(f)].filter(Boolean).join(' · ') : ''; }
  async function editarM(id) {
    await leerM(); const c = K().get(id); if (!c || c.borrado) return null;
    const ancla = (c.hitos || []).find(h => h.ancla), cu = x => (x.fecha ? { fecha: x.fecha } : Number.isInteger(x.d) ? { d: x.d } : {});
    return {
      id: c.id, nombre: String(c.nombre || ''), objetivo: String(c.objetivo || ''), anclaFecha: (c.ancla && c.ancla.fecha) || '', anclaNombre: ancla ? String(ancla.nombre || '') : 'su día clave',
      tipos: (K().TIPOS || []).slice(), grupos: (c.grupos || []).map(g => ({ id: g.id, hasta: g.hasta || '' })), estados: { ent: { ...ESTADO_ENT }, acc: { ...ESTADO_AC }, cre: { ...ESTADO_CR } },
      ent: (c.entregables || []).map((x, i) => ({ id: x.id, pos: i, nombre: String(x.nombre || ''), tipo: x.tipo, estado: x.estado, cuando: cu(x), cuandoTxt: cuandoM(c, x), texto: String(x.texto || ''), enlace: String(x.enlace || ''), raw: { ...x } })),
      acc: (c.acciones || []).map((x, i) => ({ id: x.id, pos: i, txt: String(x.txt || ''), estado: x.estado, cuando: String(x.cuando || ''), raw: { ...x } })),
      cre: (c.creadores || []).map((x, i) => ({ id: x.id, pos: i, quien: String(x.quien || ''), entrega: String(x.entrega || ''), recibe: String(x.recibe || ''), estado: x.estado, derechos: !!x.derechos, raw: { ...x } })),
      hito: (c.hitos || []).map((x, i) => ({ id: x.id, pos: i, nombre: String(x.nombre || ''), cuando: cu(x), cuandoTxt: cuandoM(c, x), dias: x.dias || 1, ancla: !!x.ancla, raw: { ...x } })),
      leads: { real: (c.numeros && c.numeros.leads && c.numeros.leads.real) ?? null, meta: (c.numeros && c.numeros.leads && c.numeros.leads.meta) ?? null },
      ocultos: { ...(c.ocultos || {}) }
    };
  }
  const cuandoTxtM = (id, cuando) => cuandoM(K().get(id), cuando || {});

  // ---------- mounting ----------
  let listoP = null;
  const listo = () => listoP || (listoP = new Promise((res, rej) => { const t0 = Date.now(), t = setInterval(() => { if (I() && I().camp && I().estilo && I().showDialog && P() && P().EXT) { clearInterval(t); res(); } else if (Date.now() - t0 > 30000) { clearInterval(t); rej(new Error('sin núcleo')); } }, 50); }));
  // its line and its page follow its campaigns: drawn again, in place (D-223)
  const repintar = () => { const p = P(); if (p && M.personal.abierta && M.personal.abierta()) { if (p.viendo) p.repasar(); else p.pintar(); } else { barra(); if (M.entregasUI && M.entregasUI.pintar && I().contCli && I().contCli()) M.entregasUI.pintar(); } };
  // the board's bar: its pill or its way back (a span of its own at the start of the bar, never written over by the bar's drawing)
  let NODO = null;
  function barraNodo() {
    const html = pastillaHTML(); if (!html) { if (NODO) NODO._h = ''; return null; }
    if (!NODO) { NODO = document.createElement('span'); NODO.className = 'cmp-campa'; }
    if (NODO._h !== html) { NODO.innerHTML = html; NODO._h = html; }
    return NODO;
  }
  function barra() { const X = I(); if (X && X.renderBar && X.S && !(M.personal && M.personal.abierta && M.personal.abierta())) X.renderBar(); }
  const barraMin = () => { if ((pastillaHTML() || '') !== ((NODO && NODO._h) || '')) barra(); };   // each minute, only when its pill says something else (its focus stays, CE-31)
  M.campanasUI = {
    version: VERSION, lineasHTML, bloqueHTML, enMarcha, nueva, abrir, abrirVc, falta, barra, barraNodo, pastillaHTML,
    nuevoEntregable: (cid, dia) => dlgEntregable(cid, null, dia),   // from a day of its calendar, with that day fixed (D-584, D-585)
    movil: { lineas: lineasM, vista: vistaM, editar: editarM, cuandoTxt: cuandoTxtM },   // its face in the iPhone (D-394); what its sheets edit (D-423)
    _v: V, _vz: VZ, _test: { vista, eliminar, cambiar, encajar, tableroDe, barraMin },
    _off: () => { OFF.splice(0).forEach(f => f()); const p = P(); if (p && p.EXT) delete p.EXT.camp; if (V.ro) V.ro.disconnect(); }
  };
  if (MOVIL) { (window.MESA_CARGA = window.MESA_CARGA || {}).campanas = 'ok'; return; }   // the iPhone (D-394): nothing mounted, only its reading
  listo().then(() => {
    const p = P();
    p.EXT.camp = { pagina, tras, clic, cambio, tecla, ocupada, vivo, cerrar, menu, dbl, existe: id => { const c = K().get(id); return !!(c && !c.borrado); }, listo: () => K().listo(), cliDe: id => { const c = K().get(id); return c ? c.cliente : null; },
      enfocar: page => requestAnimationFrame(() => { const h = page && page.querySelector('.cmp-nom'); if (h) h.focus({ preventScroll: true }); }) };
    on(document, 'mesa-campanas', repintar);
    on(document, 'dblclick', e => { const pp = P(); if (pp && pp.st.on && pp.st.camp && pp.page && pp.page.contains(e.target)) dbl(e); }, true);
    on(document, 'contextmenu', e => { const pp = P(); if (pp && pp.st.on && pp.st.camp && !pp.CARD) menu(e); }, true);
    // the board's pill and its way back
    on(document, 'click', e => {
      const a = e.target.closest && e.target.closest('[data-cmp-abrir], [data-cmp-vuelta]'); if (!a) return;
      e.preventDefault(); const X = I(), id = a.dataset.cmpAbrir || a.dataset.cmpVuelta; V.vuelta = null;
      if (X.root().classList.contains('client')) { abrirVc(id); return; }   // a line in a «Vista cliente» (a «Solo contenido» page, D-393)
      abrir(id, X.S ? { t: 'tablero', key: X.S.key, cli: X.S.client } : null);
    });
    // the board's «Vista cliente» on: its pill goes (it's Kevin's); off, it comes back before the months (D-393)
    on(document, 'change', e => {
      if (!(e.target && e.target.matches && e.target.matches('.clientToggle'))) return;
      const X = I(), bar = X.root().querySelector('.bar');
      if (X.root().classList.contains('client')) { if (NODO && NODO.isConnected) NODO.remove(); }
      else if (bar && X.S) { const n = barraNodo(); if (n && !n.isConnected) bar.prepend(n); }
    });
    // its glimpse: Esc (with its post's window over it, that one first, mesa.js), a press outside it, the page moving
    on(window, 'keydown', e => { if (!VZ.el || e.key !== 'Escape' || detAbierta()) return; e.preventDefault(); e.stopImmediatePropagation(); vzCerrar(true); }, true);
    on(window, 'pointerdown', e => { if (!VZ.el) return; const t = e.target; if (VZ.el.contains(t) || (VZ.lk && VZ.lk.contains(t)) || (t.closest && t.closest('.detail'))) return; vzCerrar(false); }, true);
    on(document, 'scroll', () => { if (VZ.el) vzColocar(); }, true);
    on(window, 'resize', () => { if (VZ.el) vzColocar(); });
    if (I().vc && I().vc.poner) I().vc.poner('pestana', { id: 'campana', orden: 30, titulo: ctx => { const c = delMes(ctx); return c ? c.nombre : ''; }, html: () => '', abrir: ctx => { const c = delMes(ctx); if (c) abrirVc(c.id); } });
    // a click on the empty part of a day of its calendar: all of that day in its window (D-390), and what can be made there (D-584)
    on(document, 'click', e => {
      const pp = P(); if (!pp || !pp.st.on || !pp.st.camp || !pp.page || !pp.page.contains(e.target)) return;
      const d = e.target.closest('.cmp-dd[data-day]'); if (!d || e.target.closest('[data-pp], button, a, input')) return;
      const c = camp(); if (!c || !M.diaVentana) return;
      const vc = esVc(c.id), l = delDia(vista(c, pp.D, vc)).get(d.dataset.day); if (vc && !(l && l.length)) return;   // its «Vista cliente»: only to look (D-393)
      M.diaVentana.abrir({ dia: d.dataset.day, ancla: d, crear: vc ? null : diaCrear(c), items: () => (delDia(vista(camp() || c, pp.D, vc)).get(d.dataset.day) || []).map(x => ({ html: x.html, hora: x.hora, titulo: x.titulo, abrir: x.abrir })) });
    });
    const t = setInterval(barraMin, 60000); OFF.push(() => clearInterval(t));
    I().estilo('mesa-cmp-css', ESTILO);
    repintar();
    (window.MESA_CARGA = window.MESA_CARGA || {}).campanas = 'ok';
  }).catch(() => { (window.MESA_CARGA = window.MESA_CARGA || {}).campanas = 'fallo'; });

  const ESTILO = `
#mesa .cmp-lineas{flex:none;display:flex;flex-direction:column;gap:8px;margin:0 0 12px}
#mesa .cmp-linea{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 16px;border:0;border-radius:var(--r-lg);background:var(--panel);font:inherit;font-size:13.5px;color:var(--mute);text-align:left;cursor:pointer;transition:background var(--d1) ease-out;min-width:0}
#mesa .cmp-linea:hover{background:var(--bg-3)}
#mesa .cmp-linea:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .cmp-linea>*{flex:none;white-space:nowrap}
#mesa .cmp-linea b{font-size:15px;font-weight:800;letter-spacing:-.02em;color:var(--ink);min-width:0;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}
#mesa .cmp-linea .cmp-cu{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
#mesa .cmp-linea .cmp-dato{color:var(--acc-ink);font-weight:400}
#mesa .cmp-linea .cmp-chv{margin-left:auto;display:flex;color:var(--mute)}
#mesa .cmp-linea.terminada b{color:var(--ink-2)}
#mesa .cmp-av{width:32px;height:32px;border-radius:50%;background:var(--acc-soft);color:var(--acc-ink);display:flex;align-items:center;justify-content:center;flex:none}
#mesa .cmp-linea svg,#mesa .cmp-av svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round}
#mesa .cmp-linea svg path{vector-effect:non-scaling-stroke}
#mesa .cmp-nf-2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 12px}
#mesa .cmp-nf-2 .mx-f{display:flex;width:100%}
#mesa .form .cmp-nf-aprox{display:flex;align-items:center;gap:8px;margin:12px 0 0;font-size:13px;font-weight:400;color:var(--ink-2);cursor:pointer}
/* its page (D-392): in the page's place; three columns that fit a screen from 1.181 px, one below */
#mesa .pp.pp-cmp-on:not([hidden]){overflow-y:auto}
#mesa .pp-ep.cmp{min-height:min(100%,680px)}
#mesa .pp-ep.cmp svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round;flex:none}
#mesa .pp-ep.cmp svg *{vector-effect:non-scaling-stroke}
#mesa .pp-ep.cmp button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;text-align:left;cursor:pointer}
#mesa .pp-ep.cmp button.btn{display:inline-flex;align-items:center;gap:6px;padding:0 16px 0 13px;min-height:36px;color:var(--on-acc);background:var(--acc);border-radius:var(--r-pill);font-weight:600}
#mesa .pp-ep.cmp button.btn:hover{background:var(--acc-h, var(--acc))}
#mesa .pp-ep.cmp button.ibtn{width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:var(--mute)}
#mesa .pp-ep.cmp button.ibtn:hover:not(:disabled){background:var(--bg-2);color:var(--ink)}
#mesa .pp-ep.cmp button.ibtn:disabled{color:var(--line-strong);cursor:default}
#mesa .pp-ep.cmp button:focus-visible,#mesa .pp-ep.cmp [tabindex]:focus-visible{outline:2px solid var(--focus);outline-offset:1px;border-radius:var(--r-sm)}
#mesa .pp-ep.cmp .pp-ep-vol{display:inline-flex;align-items:center;gap:2px;min-height:32px;margin:0 2px 0 -6px;padding:0 8px 0 2px;border-radius:var(--r-pill);font-size:13px;font-weight:400;color:var(--acc-ink)}
#mesa .pp-ep.cmp .pp-ep-vol:hover{background:var(--bg-2)}
#mesa .cmp-cab{flex:none;display:flex;align-items:center;gap:10px 14px;padding:6px 0 10px;min-width:0}
#mesa .cmp-cab .cmp-av{width:40px;height:40px}
#mesa .cmp-cab .cmp-av svg{width:19px;height:19px}
#mesa .cmp-t{min-width:0;flex:0 1 auto}
#mesa .pp-ep.cmp h1.cmp-nom{margin:0 0 0 -6px;padding:1px 6px;border-radius:var(--r-sm);font-size:22px;font-weight:800;line-height:1.2;letter-spacing:-.02em;cursor:text;overflow-wrap:anywhere}
#mesa .cmp-nom:hover:not(.cmp-escr),#mesa .cmp-obj:hover:not(.cmp-escr){background:var(--bg-2)}
#mesa .cmp-t p{margin:1px 0 0;font-size:13px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mesa .cmp-t p b{font-weight:400;color:var(--ink-2)}
#mesa .cmp-t p b.cmp-dato{color:var(--acc-ink)}
#mesa .cmp-obj{border-radius:var(--r-xs);padding:0 3px;margin:0 -3px;cursor:text}
#mesa .cmp-obj.cmp-vac{color:var(--mute);font-style:italic}
#mesa .cmp-escr{background:none;box-shadow:inset 0 0 0 1px var(--pp-escr, var(--acc));outline:none;border-radius:var(--r-xs);font-style:normal;color:var(--ink);white-space:pre-wrap;cursor:text}
#mesa .cmp-sp{flex:1}
#mesa .cmp-acc{display:flex;align-items:center;gap:8px;flex:none}
#mesa .cmp-acc .cmp-vcs{margin:0 2px 0 6px}#mesa .pp-ep.cmp-vc .cmp-acc .cmp-vcs{margin-right:46px}   /* «Vista cliente» (D-393): the switch doesn't move, «⋯» isn't there */
#mesa .cmp-dl{width:28px;height:28px;margin:-4px -6px -4px 0;flex:none}   /* its invoice's PDF, in its «Vista cliente» */
#mesa .cmp-dl svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round}
#mesa .cmp-dl svg path{vector-effect:non-scaling-stroke}
#mesa .cmp-vz{position:fixed;z-index:4;width:244px;background:var(--panel-2);border-radius:var(--r-lg);box-shadow:var(--shadow-lg);border:1px solid var(--line2);padding:12px 12px 10px;opacity:0;transform:translateY(4px) scale(.98);transform-origin:left bottom;transition:opacity var(--d2) var(--ease),transform var(--d2) var(--ease)}   /* «Ver el feed» (P1, D-393) */
#mesa .cmp-vz.on{opacity:1;transform:none}
#mesa .cmp-vzh{display:flex;flex-direction:column;gap:1px;margin:0 2px 9px}
#mesa .cmp-vzh b{font-size:15px;font-weight:800;letter-spacing:-.02em;color:var(--ink)}
#mesa .cmp-vzh span{font-size:12.5px;color:var(--mute)}
#mesa .cmp-vzg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;max-height:min(420px,60vh);overflow:auto;overscroll-behavior:contain}
#mesa .cmp-vzm{position:relative;display:block;aspect-ratio:4/5;border:0;padding:0;border-radius:3px;overflow:hidden;background:var(--bg-2);cursor:pointer;font:inherit}
#mesa .cmp-vzm img{display:block;width:100%;height:100%;object-fit:cover;transition:opacity var(--d1) ease-out}
#mesa .cmp-vzm:hover img{opacity:.86}
#mesa .cmp-vzm.cmp-sin{box-shadow:inset 0 0 0 1.5px var(--line-strong)}
#mesa .cmp-vzm:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
#mesa .cmp-vzb{position:absolute;left:5px;bottom:5px;font-size:10px;font-weight:600;line-height:16px;border-radius:var(--r-pill);padding:0 6px;background:var(--chg-soft);color:var(--chg)}
#mesa .cmp-vzp{font-size:12px;color:var(--mute);margin:8px 2px 0;text-wrap:balance}
@media (prefers-reduced-motion:reduce){#mesa .cmp-vz{transition:none;transform:none}}
#mesa .cmp-tl{flex:none;position:relative;height:114px;background:var(--panel);border-radius:var(--r-lg);margin:0 0 12px;overflow:hidden}
#mesa .cmp-tl .cmp-eje{position:absolute;left:34px;right:34px;top:46px;height:2px;background:var(--line)}
#mesa .cmp-tl .cmp-eje i{position:absolute;left:0;top:0;height:2px;background:var(--ink)}
#mesa .pp-ep.cmp .cmp-tl .cmp-h,#mesa .pp-ep.cmp .cmp-tl .cmp-s{position:absolute;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:12px;color:var(--mute);line-height:1.3;border-radius:var(--r-sm);padding:1px 4px}
#mesa .cmp-tl button.cmp-h,#mesa .cmp-tl button.cmp-s{text-align:center}
#mesa .cmp-tl button.cmp-h:hover,#mesa .cmp-tl button.cmp-s:hover{background:var(--bg-2)}
#mesa .cmp-tl .cmp-h{top:4px}#mesa .cmp-tl .cmp-s{top:78px}
#mesa .cmp-tl .cmp-h b,#mesa .cmp-tl .cmp-s b{display:block;color:var(--ink);font-weight:400;font-size:12.5px}
#mesa .cmp-tl .cmp-sub{display:block}
#mesa .cmp-tl .cmp-corta .cmp-sub{display:none}#mesa .cmp-tl .cmp-sin{visibility:hidden}
#mesa .pp-ep.cmp .cmp-tl .cmp-izq{transform:none;text-align:left!important}#mesa .pp-ep.cmp .cmp-tl .cmp-der{transform:translateX(-100%);text-align:right!important}
#mesa .cmp-tl .cmp-s.cmp-hecha b{color:var(--mute);font-weight:400}
#mesa .cmp-tl .cmp-pt{position:absolute;top:40px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:var(--panel-2);border:2px solid var(--line-strong);box-sizing:border-box}
#mesa .cmp-tl .cmp-pt.cmp-ok{background:var(--ink);border-color:var(--ink)}
#mesa .cmp-tl .cmp-pt.cmp-ancla{width:16px;height:16px;margin-left:-8px;top:39px;background:var(--acc);border-color:var(--acc);box-shadow:0 0 0 3px var(--acc-soft)}
#mesa .cmp-tl .cmp-ic{position:absolute;top:59px;margin-left:-8px;color:var(--ty-ses-ink);display:flex}
#mesa .cmp-tl .cmp-ic.cmp-hecha{color:var(--mute)}
#mesa .cmp-tl .cmp-hoy{position:absolute;top:38px;height:20px;border-left:1.5px dashed var(--acc)}
#mesa .cmp-tl .cmp-hoyl b{color:var(--acc-ink)!important}
#mesa .cmp-cols{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
#mesa .cmp-cols.cmp-c2{grid-template-columns:repeat(2,minmax(0,1fr))}#mesa .cmp-cols.cmp-c1{grid-template-columns:minmax(0,1fr)}   /* its «Vista cliente» without a column (D-393) */
#mesa .cmp-col{min-height:0;min-width:0;display:flex;flex-direction:column;gap:12px}
#mesa .cmp-k{position:relative;min-height:0;min-width:0;background:var(--panel);border-radius:var(--r-lg);padding:13px 16px 12px;display:flex;flex-direction:column;overflow:hidden}
#mesa .cmp-k.cmp-llena{flex:1}
#mesa .cmp-brief{flex:0 1 auto;max-height:46%}
#mesa .cmp-acc2{flex:0 1 auto;max-height:48%}
#mesa .cmp-cal{min-height:300px}
#mesa .cmp-kh{flex:none;display:flex;align-items:center;gap:8px;margin:0 0 6px;min-width:0}
#mesa .pp-ep.cmp .cmp-kh h2,#mesa .pp-ep.cmp .cmp-ch h2{margin:0 0 0 -6px;padding:0 6px;border-radius:var(--r-sm);font-size:17px;font-weight:800;letter-spacing:-.025em;color:var(--ink);cursor:default;white-space:nowrap}
#mesa .cmp-kh .cmp-n{font-size:13px;color:var(--mute)}
#mesa .pp-ep.cmp .cmp-lk{margin-left:auto;font-size:12.5px;font-weight:400;color:var(--acc-ink);display:inline-flex;align-items:center;gap:2px;white-space:nowrap;border-radius:var(--r-sm);padding:2px 4px}
#mesa .pp-ep.cmp .cmp-lk:hover{background:var(--bg-2)}
#mesa .pp-ep.cmp .cmp-lk svg{width:14px;height:14px}
#mesa .pp-ep.cmp .cmp-oc{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;color:var(--mute);opacity:0;transition:opacity var(--d1) ease-out,transform var(--d1) var(--ease)}#mesa .pp-ep.cmp .cmp-oc:active{transform:scale(.96)}
#mesa .pp-ep.cmp .cmp-oc.on{opacity:1}
#mesa .pp-ep.cmp .cmp-oc svg{width:14px;height:14px}
#mesa .pp-ep.cmp .cmp-k:hover .cmp-oc,#mesa .pp-ep.cmp .cmp-met:hover .cmp-oc,#mesa .pp-ep.cmp .cmp-an:hover .cmp-oc,#mesa .pp-ep.cmp .cmp-oc:focus-visible{opacity:1}
#mesa .pp-ep.cmp .cmp-oc:hover{background:var(--bg-2);color:var(--ink)}
#mesa .cmp-tabs{flex:none;display:flex;align-items:center;gap:4px;margin:0 0 6px -6px;min-width:0}
#mesa .pp-ep.cmp .cmp-tab{display:inline-flex;align-items:baseline;gap:6px;padding:0 6px;border-radius:var(--r-sm);font-size:17px;font-weight:800;letter-spacing:-.025em;color:var(--mute);white-space:nowrap}
#mesa .pp-ep.cmp .cmp-tab:hover:not(.cmp-on){color:var(--ink-2)}
#mesa .pp-ep.cmp .cmp-tab.cmp-on{color:var(--ink)}
#mesa .cmp-tab .cmp-n{font-size:13px;font-weight:400;letter-spacing:0;color:var(--mute)}
#mesa .cmp-tab .cmp-oct{display:inline-flex;align-self:center;color:var(--mute)}
#mesa .pp-ep.cmp .cmp-tab .cmp-oct svg{width:14px;height:14px}
#mesa .cmp-tn{border-radius:var(--r-xs)}
#mesa .cmp-l{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column}
#mesa .pp-ep.cmp .cmp-r{flex:none;display:flex;align-items:center;gap:9px;min-height:32px;padding:0 2px;border-bottom:1px solid var(--line2);font-size:13.5px;min-width:0;width:100%;border-radius:0}
#mesa .pp-ep.cmp button.cmp-r:hover,#mesa .pp-ep.cmp .cmp-rx:hover{background:var(--bg-2)}
#mesa .pp-ep.cmp .cmp-rx{flex:1;min-width:0;display:flex;align-items:center;gap:9px;align-self:stretch;padding:0 2px;margin:0 -2px}
#mesa .cmp-l>.cmp-r:last-child{border-bottom:0}
#mesa .cmp-r .cmp-kx{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--ink)}
#mesa .cmp-r .cmp-sub2{color:var(--mute)}
#mesa .cmp-r .cmp-f{font-size:12.5px;color:var(--mute);white-space:nowrap;flex:none}
#mesa .cmp-r .cmp-f.cmp-prox{color:var(--ink);font-weight:400}
#mesa .pp-ep.cmp .cmp-ck{color:var(--line-strong);display:flex;flex:none;border-radius:50%}
#mesa .pp-ep.cmp .cmp-ck svg{width:17px;height:17px}
#mesa .pp-ep.cmp .cmp-ck:hover{color:var(--mute)}
#mesa .pp-ep.cmp .cmp-ck.cmp-ok,#mesa .pp-ep.cmp .cmp-ck.cmp-si{color:var(--ok)}
#mesa .cmp-r .cmp-tb{color:var(--mute);display:flex;flex:none;width:17px;justify-content:center}
#mesa .pp-ep.cmp .cmp-r .cmp-tb svg{width:14px;height:14px}
#mesa .cmp-r.cmp-hecha .cmp-kx{color:var(--mute)}
#mesa .cmp-ra .cmp-kx,#mesa .cmp-ra .cmp-f{cursor:text;border-radius:var(--r-xs);padding:1px 2px;margin:0 -2px}
#mesa .cmp-ra .cmp-kx:hover:not(.cmp-escr),#mesa .cmp-ra .cmp-f:hover:not(.cmp-escr){background:var(--bg-2)}
#mesa .cmp-ra .cmp-f:empty{min-width:36px;min-height:18px}
#mesa .cmp-g{flex:none;display:flex;align-items:center;gap:6px;margin:8px 0 1px;font-size:12.5px;color:var(--mute)}
#mesa .cmp-g b{font-weight:400;color:var(--ink)}
#mesa .cmp-l>.cmp-g:first-child{margin-top:0}
#mesa .pp-ep.cmp .cmp-glk{display:inline-flex;color:var(--mute);margin-left:auto;transform:rotate(180deg)}
#mesa .pp-ep.cmp .cmp-glk svg{width:14px;height:14px}
#mesa .pp-ep.cmp .cmp-pl{flex:none;display:flex;align-items:center;gap:8px;min-height:32px;padding:0 2px;border-bottom:1px solid var(--line2);font-size:13px;color:var(--mute);width:100%;min-width:0}
#mesa .pp-ep.cmp .cmp-pl:hover{background:var(--bg-2)}
#mesa .cmp-pl b{font-weight:400;color:var(--ink-2);white-space:nowrap}
#mesa .cmp-pl .cmp-ok{color:var(--ok);display:flex}
#mesa .cmp-pl .cmp-ideas{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mesa .cmp-pl .cmp-chv{margin-left:auto;color:var(--mute);display:flex;transition:transform var(--d1) var(--ease)}
#mesa .cmp-pl .cmp-chv.cmp-arr{transform:rotate(180deg)}
#mesa .pp-ep.cmp .cmp-pl .cmp-chv svg{width:14px;height:14px}
#mesa .cmp-ty{flex:none;font-size:11.5px;line-height:18px;border-radius:var(--r-xs);padding:0 7px;white-space:nowrap;background:var(--bg-3);color:var(--ink-2)}
#mesa .cmp-ty.cmp-Reel{background:var(--ty-reel);color:var(--ty-reel-ink)}#mesa .cmp-ty.cmp-Foto{background:var(--ty-foto);color:var(--ty-foto-ink)}#mesa .cmp-ty.cmp-Carrusel{background:var(--ty-carr);color:var(--ty-carr-ink)}
#mesa .cmp-es{flex:none;font-size:12px;font-weight:400;line-height:18px;border-radius:var(--r-xs);padding:0 7px;white-space:nowrap}
#mesa .cmp-es.cmp-aprobar{background:var(--chg-soft);color:var(--chg)}
#mesa .cmp-es.cmp-no{background:var(--red-soft);color:var(--red)}
#mesa .cmp-es.cmp-ok{background:var(--ok-soft);color:var(--ok)}
#mesa .cmp-es.cmp-conf{background:var(--ty-ses);color:var(--ty-ses-ink)}
#mesa .cmp-es.cmp-mute{background:var(--bg-2);color:var(--mute);font-weight:400}
#mesa .pp-ep.cmp [data-cmp-oc]{display:none!important}   /* what doesn't fit: out, over its own display (A55-35) */
#mesa .pp-ep.cmp .cmp-mas{flex:none;font-size:12.5px;font-weight:400;color:var(--acc-ink);padding:6px 2px 0;align-self:flex-start;border-radius:var(--r-xs)}
#mesa .pp-ep.cmp .cmp-mas:hover{text-decoration:underline}
#mesa .cmp-feed{flex:none;border-top:1px solid var(--line2);margin-top:auto;padding-top:9px}
#mesa .cmp-fh{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--mute)}
#mesa .cmp-fh b{font-weight:400;color:var(--ink)}
#mesa .cmp-tira{display:flex;gap:4px;margin-top:7px;overflow:hidden}
#mesa .pp-ep.cmp .cmp-mi{width:38px;height:48px;border-radius:4px;flex:none;overflow:hidden;background:var(--bg-3)}
#mesa .cmp-mi img{width:100%;height:100%;object-fit:cover;display:block}
#mesa .pp-ep.cmp .cmp-mi.cmp-pend{box-shadow:inset 0 0 0 1.5px var(--line-strong)}
#mesa .pp-ep.cmp .cmp-mi.cmp-pend img{opacity:.85}
#mesa .pp-ep.cmp .cmp-q{flex:none;display:flex;align-items:center;gap:9px;min-height:30px;border-bottom:1px solid var(--line2);font-size:13.5px;width:100%;min-width:0}
#mesa .pp-ep.cmp button.cmp-q:hover{background:var(--bg-2)}
#mesa .cmp-q .cmp-kx{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--ink)}
#mesa .cmp-q .cmp-kg{font-size:12px;color:var(--mute);white-space:nowrap;flex:none}
#mesa .cmp-q .cmp-pq{width:15px;height:15px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--line-strong);flex:none}
#mesa .cmp-q.cmp-hecho{border-bottom:0}
#mesa .cmp-q.cmp-hecho .cmp-kx{color:var(--mute)}
#mesa .cmp-q.cmp-hecho .cmp-ok{color:var(--ok);display:flex}
#mesa .cmp-cal .cmp-ch{flex:none;display:flex;align-items:center;gap:6px;margin:0 0 6px}
#mesa .cmp-cal .cmp-mes{font-size:13px;color:var(--mute)}
#mesa .cmp-cal .cmp-fl{display:inline-flex}
#mesa .pp-ep.cmp .cmp-cal .cmp-fl button.ibtn{width:26px;height:26px}
#mesa .cmp-cal .cmp-ley{margin-left:auto;display:inline-flex;gap:10px;font-size:11.5px;color:var(--mute);align-items:center}
#mesa .cmp-cal .cmp-ley i{display:inline-block;width:8px;height:8px;margin-right:4px}
#mesa .cmp-cal .cmp-ley i.cmp-dl{background:var(--acc);transform:rotate(45deg)}
#mesa .cmp-cal .cmp-ley i.cmp-al{height:3px;width:12px;background:color-mix(in srgb,var(--acc) 45%,transparent);vertical-align:middle}
#mesa .cmp-gr{flex:1;min-height:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:16px repeat(var(--filas),minmax(0,1fr));gap:var(--cx-gap, 4px)}
#mesa .cmp-gr .cmp-wd{font-size:11px;color:var(--cx-wk-c, var(--mute));padding-left:4px;line-height:16px}
#mesa .cmp-gr .cmp-dd{position:relative;min-width:0;min-height:0;overflow:hidden;background:var(--cx-casilla, var(--bg-2));border-radius:var(--cx-r, 6px);padding:3px 4px 5px;display:flex;flex-direction:column;gap:2px;cursor:pointer}
#mesa .cmp-gr .cmp-dd:hover{background:var(--bg-3)}
#mesa .cmp-gr .cmp-dd.cmp-fuera{background:transparent}
#mesa .cmp-gr .cmp-dd .cmp-nu{display:flex;align-items:center;gap:4px;height:14px;font-size:11px;color:var(--ink-2);flex:none}
#mesa .cmp-gr .cmp-dd.cmp-fuera .cmp-nu{color:var(--cx-otro, var(--mute))}
#mesa .cmp-gr .cmp-dd.cmp-hoy{box-shadow:var(--cx-hoy, inset 0 0 0 1.5px var(--acc))}
#mesa .cmp-gr .cmp-dd .cmp-nu b{font-weight:400}
#mesa .cmp-gr .cmp-dd.cmp-hoy .cmp-nu b{background:var(--acc);color:var(--on-acc);border-radius:var(--r-pill);min-width:18px;padding:0 4px;text-align:center;font-weight:600}
#mesa .cmp-gr .cmp-dd.cmp-ad::after{content:'';position:absolute;left:4px;right:4px;bottom:2px;height:2px;border-radius:2px;background:color-mix(in srgb,var(--acc) 45%,transparent)}
#mesa .cmp-gr .cmp-cm{margin-left:auto;font-size:10.5px;color:var(--mute)}
#mesa .cmp-gr .cmp-dia{width:7px;height:7px;transform:rotate(45deg);background:var(--acc);flex:none;margin-left:1px}
#mesa .pp-ep.cmp .cmp-cb{display:flex;min-width:0;flex:none;border-radius:4px}
#mesa .cmp-ce{flex:0 1 auto;display:flex;align-items:center;gap:3px;height:16px;border-radius:4px;padding:0 4px;font-size:10.5px;white-space:nowrap;min-width:0;overflow:hidden;background:var(--bg-3);color:var(--ink-2)}
#mesa .cmp-ce span{overflow:hidden;text-overflow:ellipsis;min-width:0}
#mesa .pp-ep.cmp .cmp-ce svg{width:10px;height:10px}
#mesa .cmp-ce .cmp-th{width:10px;height:12px;border-radius:2px;flex:none;object-fit:cover;background:var(--line)}
#mesa .cmp-ce.cmp-Foto{background:var(--ty-foto);color:var(--ty-foto-ink)}#mesa .cmp-ce.cmp-Carrusel{background:var(--ty-carr);color:var(--ty-carr-ink)}#mesa .cmp-ce.cmp-Reel{background:var(--ty-reel);color:var(--ty-reel-ink)}
#mesa .cmp-ce.cmp-ses{background:var(--ty-ses);color:var(--ty-ses-ink)}#mesa .cmp-ce.cmp-apr{background:var(--chg-soft);color:var(--chg)}
#mesa .cmp-met{flex:none}
#mesa .cmp-met .cmp-v{font-size:21px;font-weight:800;letter-spacing:-.04em;line-height:1.2;display:flex;align-items:baseline;gap:6px;color:var(--dato)}
#mesa .cmp-met .cmp-v small{font-size:13px;font-weight:400;letter-spacing:0;color:var(--mute)}
#mesa .cmp-met .cmp-v.cmp-acc{color:var(--acc-ink)}
#mesa .cmp-met .cmp-v .cmp-oc{align-self:center;margin-left:auto}
#mesa .cmp-num{border-radius:var(--r-xs);cursor:text;padding:0 2px;margin:0 -2px}
#mesa .cmp-num:hover:not(.cmp-escr){background:var(--bg-2)}
#mesa .cmp-an{display:flex;align-items:center;gap:4px;margin-top:4px;min-width:0}
#mesa .pp-ep.cmp .cmp-an .cmp-s{flex:1;min-width:0;font-size:12.5px;color:var(--mute);display:flex;align-items:center;gap:5px;border-radius:var(--r-xs);padding:2px}
#mesa .pp-ep.cmp .cmp-an .cmp-s:hover{background:var(--bg-2)}
#mesa .cmp-an .cmp-s span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#mesa .pp-ep.cmp .cmp-an .cmp-s svg{width:14px;height:14px}
#mesa .cmp-barra{height:5px;border-radius:var(--r-pill);background:var(--bg-3);overflow:hidden;margin-top:6px}
#mesa .cmp-barra i{display:block;height:100%;background:var(--acc);border-radius:var(--r-pill)}
#mesa .cmp-barra.cmp-ink i{background:var(--ink)}
#mesa .cmp-sep{flex:none;height:1px;background:var(--line2);margin:10px 0}
#mesa .cmp-numeros .cmp-l{margin-top:6px}
#mesa .pp-ep.cmp .cmp-vacio{margin:2px 0 0;font-size:13px;color:var(--mute)}
#mesa .cmp-vacio b{font-weight:400;color:var(--acc-ink)}
/* the board's pill and its way back; the line under a client's block */
#mesa .cmp-campa{display:inline-flex;align-items:center;margin-right:10px;flex:none;min-width:0}
#mesa .cmp-pill,#mesa .cmp-vuelta{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 13px 0 10px;border:1px solid var(--line);border-radius:var(--r-pill);background:var(--panel-2);color:var(--ink);font:inherit;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer;max-width:340px;min-width:0;transition:background var(--d1) ease-out}
#mesa .cmp-pill:hover{background:var(--bg-2)}
#mesa .cmp-vuelta{border-color:transparent;background:var(--acc-soft);color:var(--acc-ink);padding:0 12px 0 6px;gap:2px}
#mesa .cmp-vuelta:hover{background:color-mix(in srgb,var(--acc-soft) 70%,var(--acc) 12%)}
#mesa .cmp-pill .cmp-pn,#mesa .cmp-vuelta span{overflow:hidden;text-overflow:ellipsis;min-width:0}
#mesa .cmp-pto{color:var(--mute);font-weight:400}
#mesa .cmp-pill .cmp-dato{color:var(--acc-ink)}
#mesa .cmp-pill svg,#mesa .cmp-vuelta svg,#mesa .cmp-bl svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round;flex:none}
#mesa .cmp-pill svg *,#mesa .cmp-vuelta svg *,#mesa .cmp-bl svg *{vector-effect:non-scaling-stroke}
#mesa .cmp-pill:focus-visible,#mesa .cmp-vuelta:focus-visible,#mesa .cmp-bl:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .cmp-bl{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin:0;padding:8px 6px;border:0;background:none;font:inherit;font-size:14px;line-height:1.35;color:var(--mute-p);text-align:left;cursor:pointer;min-width:0;transition:background var(--d1) ease-out}#mesa .cmp-bl+.cmp-bl{border-top:1px solid var(--line)}
#mesa .cmp-bl:hover{background:var(--panel-2)}
#mesa .cmp-bl>svg{color:var(--acc-ink-p)}
#mesa .cmp-bt{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}#mesa .cmp-bl b{font-weight:600;color:var(--ink)}
#mesa .cmp-bl .cmp-bc{flex:none;white-space:nowrap;font-size:13px}
/* its dialogs */
#mesa .card.dlg.cmp-dlgc{max-width:460px}
#mesa .card.dlg.cmp-dlgl{max-width:560px}
#mesa .cmp-dlg .cmp-fila{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 12px}
#mesa .cmp-dlg .cmp-fila[hidden],#mesa .cmp-dlg .cmp-dn[hidden],#mesa .cmp-dlg [data-co-campos][hidden]{display:none}
#mesa .cmp-dlg .cmp-dn{display:flex;gap:8px;align-items:center;margin-top:6px}
#mesa .cmp-dlg .cmp-dn .cmp-dd2{width:96px;flex:none}
#mesa .cmp-dlg .cmp-seg2{display:inline-flex;background:var(--bg-3);border-radius:var(--r-pill);padding:3px;gap:2px}
#mesa .cmp-dlg .cmp-seg2 label{margin:0;display:inline-flex;cursor:pointer}
#mesa .cmp-dlg .cmp-seg2 input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
#mesa .cmp-dlg .cmp-seg2 span{padding:4px 12px;border-radius:var(--r-pill);font-size:12.5px;font-weight:400;color:var(--ink-2)}
#mesa .cmp-dlg .cmp-seg2 input:checked+span{background:var(--panel-2);color:var(--ink);font-weight:var(--w-on);box-shadow:var(--shadow-sm)}
#mesa .cmp-dlg .cmp-seg2 input:focus-visible+span{outline:2px solid var(--focus);outline-offset:1px}
#mesa .cmp-dlg .cmp-ayuda{margin:4px 0 0;font-size:12.5px;color:var(--mute)}
#mesa .cmp-dlg .cmp-chk{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:400;margin-top:12px;color:var(--ink-2);cursor:pointer}
#mesa .cmp-dlg textarea{display:block;width:100%;box-sizing:border-box;min-height:56px;resize:vertical;border:1px solid var(--line);border-radius:var(--r-md);background:var(--panel-2);padding:7px 12px;font:13px/1.45 var(--font);color:var(--ink);transition:border-color var(--d1) ease-out,box-shadow var(--d1) ease-out}
#mesa .cmp-dlg textarea:hover{border-color:var(--line-strong)}
#mesa .cmp-dlg textarea:focus{outline:0;border-color:var(--ink);box-shadow:0 0 0 3px var(--ring)}
#mesa .cmp-dlg textarea::placeholder{color:var(--mute)}
#mesa .cmp-dlg #ce-l{margin-top:8px}
#mesa .cmp-dlg .row .cmp-del{margin-right:auto}
#mesa .cmp-hoja{display:flex;flex-direction:column;max-height:min(70vh,640px);overflow-y:auto;margin:4px -4px 0;padding:0 4px}
#mesa .cmp-hoja .cmp-r,#mesa .cmp-hoja .cmp-q,#mesa .cmp-hoja .cmp-pl{display:flex;align-items:center;gap:9px;min-height:36px;width:100%;border:0;border-bottom:1px solid var(--line2);background:none;font:inherit;font-size:13.5px;color:var(--ink);text-align:left;cursor:pointer;padding:0 2px}
#mesa .cmp-hoja .cmp-kx{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mesa .cmp-hoja .cmp-f,#mesa .cmp-hoja .cmp-kg{font-size:12.5px;color:var(--mute)}
#mesa .cmp-hoja svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round;flex:none}
#mesa .cmp-hoja .cmp-rx{display:flex;align-items:center;gap:9px;flex:1;min-width:0;border:0;background:none;font:inherit;color:inherit;cursor:pointer;text-align:left;padding:0;align-self:stretch}
#mesa .cmp-hoja button{text-align:left}
#mesa .cmp-hoja .cmp-ty{font-size:11.5px;line-height:18px}
#mesa .cmp-hoja .cmp-ck{border:0;background:none;color:var(--line-strong);display:flex;padding:0}
@media (max-width:1180px){
  #mesa .pp.pp-cmp-on:not([hidden]){display:block}
  #mesa .pp-ep.cmp{display:block;min-height:0}
  #mesa .cmp-cols{display:flex;flex-direction:column}
  #mesa .cmp-col{display:contents}
  #mesa .cmp-k{overflow:visible;flex:none;margin-bottom:12px}
  #mesa .cmp-brief,#mesa .cmp-acc2{max-height:none}
  #mesa .cmp-l{overflow:visible}
  #mesa .cmp-cal{height:420px}
  #mesa .cmp-tl{height:120px}
}
@media (max-width:720px){#mesa .cmp-cab{flex-wrap:wrap}#mesa .cmp-t p{white-space:normal}}
@media (prefers-reduced-motion:reduce){#mesa .cmp-linea,#mesa .cmp-pill,#mesa .cmp-vuelta,#mesa .cmp-bl,#mesa .pp-ep.cmp .cmp-oc,#mesa .cmp-pl .cmp-chv{transition:none}#mesa .pp-ep.cmp .cmp-oc:active{transform:none}}
`;
})();
