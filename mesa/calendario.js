// Calendario — Mesa de trabajo · v1.5
// The open board's month under the tray (its share of the right column, D-148), Monday to Sunday as in Notion: one chip per post —
// its short name, time and the mark of its state (a dot, ✓, two ✓ or ✕: the mesa's estIco, D-081) — on a pastel of its
// type, as Notion's tags. A cancelled post says why on hover, if it has a reason (D-082). Linked both ways with the grid:
// a click opens the same post view as its cell, hovering one lights the other up. It reads the board only through the
// mesa's bridge (M._in, mesa ≥ 3.32) and is drawn again on every redraw of the grid (renderFeed → M.calendario.render):
// it keeps no copy of any post. If this file doesn't load, the mesa works as before (the tray takes the whole column).
//   Folded: a thin bar with its title (1.16: with the tray folded too, a tab beside the tray's; pressing it opens it, D-148).
//   Remembered per browser (localStorage; if it can't be read, open).
//   Months: the board's cycles and, before them, the previous month (its published posts in grey, read only); the days
//   outside the board's cycles are dimmed. 1.17 (D-153): so are, with their chips muted in their type's colour, the days of
//   another month of the board that show in the month seen (the calendar's month decides, not the step bar's cycle); they
//   work as the others (open, drag, drop) and their chips go back to full colour on hover, focus or the grid's link.
//   The month's total: the posts of the month shown, cancelled ones not counted, in its own row under the grid; never in the
//   vista cliente. No weekly count (Σ) since 1.24 (D-229).
//   Vista cliente (1.24, D-230): only what the client sees, and tabs over the calendar and a right column when M._in.vc has
//   parts with something to show for this client and month.
//   Moving: a chip dragged to another day keeps its time and goes through the mesa's setDate, as the post view's date field
//   (it renumbers, reorders the grid, reaches a collab's boards and is one step of ⌘Z); a past day is refused.
//   Each chip has the grid's mark of changes since the last send to the client's web (D-355).
//   Vista cliente: read only — type, time and colour; no moving, no states, no marks of changes, no cancelled posts.
//   Look (1.16, D-147, mesa ≥ 4.06): the date's calendar (controles.js, D-136) — ‹ month year ›, initials in grey, days out of
//   the month in grey, today with its outline, rounded days without grid lines — with the same tokens (--cx-*, mesa.js).
//   The month's step (1.2, D-084, mesa ≥ 3.68; 1.22, D-192, mesa ≥ 4.18): the legend is the step bar of the month the calendar
//   shows — Por empezar › Captions › En revisión › Por programar › Programado › Publicado, each with its mark (still the legend
//   of the chips) — and, apart and only if the month has one, No aprobado and Cancelado (D-189), which are states of a post.
//   The month is in the step of its most delayed post (the mesa's pasoDe): it goes on and back on its own. The steps done in
//   ink and the current one in a black pill are not pressed; the next one, with a thin border, is, and shows what holds the
//   month back (by date, with why: «sin foto», «sin caption elegido», «caption vacío», «en revisión», «No aprobado», «reel: se
//   programa a mano»…); the later ones in grey. Por programar also approves those in review (No aprobado and those put back
//   by hand stay, D-085) and Programado passes to Programado the photos and carousels to schedule; the reels stay, marked by
//   hand (D-087). One step of ⌘Z; with nothing left behind, only a toast. Captions, En revisión and Publicado come on their
//   own (Publicado as each Programada passes at its time, D-120). 1.10 (D-119): each month of the board has its own step; a
//   calendar month that only shows the end of a cycle shows that cycle's; the previous cycle, read only, has the bar as a
//   legend. 1.11 (D-121, D-120, mesa ≥ 3.92): a board opens on today's month, today marked; if the board doesn't hold today,
//   on its month nearest to today (‹ › are kept until another board opens). A vencida (not cancelled nor published, its
//   moment passed and not a Programada that passes to Publicado on its own) has a thin red border and its time in red; «N
//   vencidas» in the header opens the window that lists the client's, those of its other boards too (earlier and later), by date, each with
//   «Ya se publicó», «Reprogramar» and «Cancelar», one step of ⌘Z each. Nothing of it in the vista cliente; nothing of
//   Zernio, captions or emails.
//   Sessions (1.23, D-219, mesa ≥ 4.24): a session of the personal page (sesiones.js) with a date has a chip on each day of the
//   board it lasts, in the board of each of its monthly clients — clapperboard, name and its time on its first day, slate blue,
//   no state mark — dimmed on another month of the board as the posts' (D-153); always in Kevin's calendar and, in the vista
//   cliente, only with the session's eye open. It never moves nor counts (the month's total, the step bar, the vencidas, «N
//   cambiadas», «Revisar», Notion, Zernio, Descargar: they read the posts only); its click opens its sheet over the board (in
//   the vista cliente, fixed in «Ver como el cliente»). Read from 'tareas' when the first board opens (also one the tab
//   started in) and again after each change («mesa-tareas», also from another tab and after an import).
(function calendarioBoot() {
  'use strict';
  const M = window.MESA = window.MESA || {};
  const I = () => M._in;                       // read on every use: a reloaded mesa replaces the bridge
  const irOpen = (k, o) => (I().ir ? I().ir.open(k, o) : M.open(k, o));   // navigation (D-553): in a window that only looks, without the turn
  const VERSION = '1.59';   // 1.59: in the window of Tareas, dragging also to «Sin fecha» and from it (D-940). 1.58: the window of a day of Tareas asks whose the new task is (D-875). 1.57: a task of several clients in the calendar of each (D-834). 1.56: placed and measured inside the Mesa's own width (D-813, D-814). 1.55: the width, from MESA._in.anchura (D-811). 1.54: a note left in «Sin fecha» is dragged as a row of the Lista; let go over its own row, nothing (D-761). 1.52: in Kevin's view something of several days is one bar over its days, in its lane, cut square where the week or what is seen cuts it, muted only when it falls wholly in another month of the board; each day keeps the room of the lanes over it; dragged by any of its days; the day's window lists it each day; the «Vista cliente», a chip each day as before (D-632 to D-635). 1.51: Kevin's tabs «Calendario · Por qué · Pagos» in the calendar's header, from VC's zone 'kevin': folded, its bar; both folded, one bar; with one open, its panel in the calendar's place (D-628). 1.50: a fade at the bottom of each calendar's body while more of its month is below (D-612); «Nueva tarea» first in a day's right click (D-613); the day window's field reached with Tab keeps its ring until the first key (D-614). 1.49: a client's task of several days on each of its days, square where it goes on, its time on its first day; dragged from any of them, the whole stretch moves (D-591). 1.48: a day's window makes too, also an empty day's: a task in its field, a session, a meeting and what its calendar makes (a story, a delivery, a deliverable); a day's right click the same, also for Tareas and a campaign; a client's tasks in its calendars (D-584 to D-586). 1.47: «La mesa está abierta en otra pestaña» goes to the one notice of a window that looks, «Esta ventana solo mira…» with «Usar aquí» (X.avisoTurno; varias ventanas, lot 4, D-559). 1.46: a notice or a vencida of another board opens it through MESA._in.ir, and its right-click menu opens in a window that only looks (varias ventanas, lote 3, D-553). 1.45: the month's total keeps its line, the weeks fill the height (D-516). 1.44: under a vencida, what Zernio said (D-472). 1.43: a session chip's title with its kind (D-429). 1.42: its web by month in the indicator's list; a post of another month opens in its board (D-418). 1.41: a row or a note of the Lista dragged to its groups (data-dz); nothing selected while something moves (D-412). 1.40: the ‹ › reach the months of all the client's boards, changing board as the header does (D-398). 1.39: a campaign's hitos as chips with a flag, in Kevin's calendars and in the «Vista cliente», that open their campaign and are not dragged; a tab with its campaign's name in the board's «Vista cliente» (D-392, D-393). 1.38: the day's window, a loose piece (MESA.diaVentana, D-390).   // 1.37: «Eliminar sesión» (D-385).   // 1.36: a sporadic client's indicator and its «Vista cliente» calendar (D-378)   // 1.35: the calendar of a sporadic client's page: its sessions and meetings, any month, dragged with the personal page's ⌘Z, its right click (D-377).   // 1.34: one indicator, a dot and a number, and its list of every notice where «N vencidas» was (D-372); one engine to drag posts, sessions, meetings and deliveries, Esc cancels and letting go outside leaves nothing (D-373). 1.33: what was left of comparing with Notion is gone, MESA.calendario.cambios included (D-367). 1.32: «provisional» junto al mes, que un doble clic fija (D-358); su marca de cambios, desde el último envío a la web (D-355). 1.31: the calendar follows the active month of the feed continuo; «Reprogramar» of another board opens the month of its post; the vista cliente's open tab stays when the active month changes board (D-318, D-319, D-327). 1.30: the page of a «Solo contenido» client, any month, without a board (D-312); a day under the mouse also in the vista cliente (D-313). 1.29: a day of the board under the mouse, the date calendar's hover background with --d1; the cells' ring lives in mesa.js (D-302). 1.28: the vista cliente's right column fills the screen, 1/3 and 2/3 (D-293); a «Solo contenido» board in the vista cliente — its «Tus pagos» in place of the agreement, its deliveries «en camino» (D-297). 1.27: a «Solo contenido» board's calendar — its deliveries as chips, no steps, total, Notion nor fold, no «Nueva historia» (D-290); «Nueva reunión» in a day's right click and a meeting's chip with its drawing (D-291). 1.26: a right click in the board's calendar — in a day, «Nueva sesión», «Nueva tarea» and «Nueva historia»; on a post, «Abrir»; on a session, «Abrir», «Duplicar sesión» and «Borrar sesión» (D-285). 1.25: in the vista cliente the calendar's panel round on top, the tabs' panel on the parts' edge and the parts 12 px apart at 720 (D-240). 1.24: no Σ, the month's total always in my view (D-229) and never in the vista cliente, no ‹ › there without another month (D-228); the vista cliente's tabs and right column (D-230); square corners where a session goes on, the legend in --mute (D-231). 1.23: a chip for each day of a session of the board's client, which opens its sheet over the board (D-219). 1.22: «Calendario» at 17 px, as «Bandeja» (D-186); No aprobado and Cancelado in the bar only if the month has one (D-189); the new names of two states (D-191); the month's step goes on and back on its own, the next step shows what holds it back (D-192). 1.21: a client without Notion has nothing of Notion: no «N cambios sin subir» / «Igual que Notion», no «muévela en Notion» (D-184). 1.20: the chips' hours without tabular figures (D-175). 1.18: «Notion a fecha de» in a title, a double click on the month's name, no «Cancelar» / «Cerrar» in its dialogs (D-155, D-156, D-159, D-160). 1.17: the days of another month of the board, dimmed as the previous month's, with their chips muted (D-153). 1.16: the look of the date's calendar, with its tokens (D-147); folds with the column, and is a tab with the tray folded (D-148)
  if (M.calendario && M.calendario._off) { try { M.calendario._off(); } catch (e) { /* */ } }   // a previous copy on this page
  const LS_FOLD = 'mesa-cal-plegado';   // the weekly count Σ is gone, and its «mesa-cal-recuento» no longer read (D-229)
  const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  // pastel of each type (Notion's tag colours); the dot of each state is the mesa's (.edot.e-<state>), other hues
  const TYPE = { 'Reel': 'reel', 'Collab Reel': 'collab', 'Foto': 'foto', 'Carrusel': 'carr', 'Trial Reel': 'trial' };
  const { esc, cssq, lsGet, lsSet, addMonths, utc } = M._in;   // the mesa's own helpers
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const folded = () => { const v = lsGet(LS_FOLD); return v === '1' || (v == null && I().anchura.mira('(max-width:720px)').matches); };   // a narrow pane starts folded

  // ---------- days ('YYYY-MM-DD', Madrid) and months ('YYYY-MM') ----------
  const dayAt = t => new Date(t).toISOString().slice(0, 10);
  const addDays = (d, k) => dayAt(utc(d) + k * 864e5);
  const dow = d => (new Date(utc(d)).getUTCDay() + 6) % 7;            // Monday 0 … Sunday 6
  // what the calendar spans: the previous cycle (published, read only) and the board's cycles
  function span(X) {
    const ms = X.boardMonths(), cd = X.curCd(), lo = X.cycleStart(ms[0], cd), hi = X.cycleEnd(ms[ms.length - 1], cd);
    const plo = X.cycleStart(addMonths(ms[0], -1), cd), list = [];
    for (let m = plo.slice(0, 7); m <= hi.slice(0, 7); m = addMonths(m, 1)) list.push(m);
    return { lo, hi, plo, list, first: lo.slice(0, 7) };
  }
  // where ‹ › go from the month shown m (D-398): within the board's own months, only the calendar's month, as before; past them, the
  // nearest month of another board of the client (the header's months, skipping «sin crear»), changing board as its arrows do; ‹
  // before the first board (or before a gap), the previous cycle, read only, as before (in the vista cliente only when it had arrows
  // before, D-228). {m}: a month of this board; {tablero: m}: another board's; null: nowhere
  function destino(X, sp, m, d, ploOk) {
    const i = sp.list.indexOf(m) + d, propio = x => x >= sp.lo.slice(0, 7), ms = X.boardMonths();
    if (i >= 0 && i < sp.list.length && propio(sp.list[i])) return { m: sp.list[i] };
    const L = X.cabecera && X.cabecera.meses ? X.cabecera.meses() : [], lim = d < 0 ? ms[0] : ms[ms.length - 1];
    const o = d < 0 ? L.filter(x => x < lim).pop() : L.find(x => x > lim);
    if (d < 0 && ploOk && i >= 0 && i < sp.list.length && (!o || o < sp.list[i])) return { m: sp.list[i] };
    return o ? { tablero: o } : null;
  }
  let view = { key: null, m: null };           // the month shown, per open board (opening another board shows today's, D-121)
  // the month an arrow left from to another board (D-398): it opens there if that board has it as its own, so ‹ undoes › also with a
  // cycle across two months (the 22nd: November's board and December's both have a December); only for that change, a moment
  let viene = null;
  // the month a board opens on: today's, if the board holds it; else its month nearest to today (D-121)
  const mesInicial = (X, sp) => { const t = X.hoy(); return t < sp.lo ? sp.lo.slice(0, 7) : t > sp.hi ? sp.hi.slice(0, 7) : t.slice(0, 7); };

  // ---------- drawing ----------
  let hi = null;                               // {k: 'slot' | 'prev', id} lit up in both places
  function chipHTML(X, s, client) {
    const est = X.estadoDe(s), lab = X.ESTADOS.find(e => e[0] === est), t = X.localTime(s.date), mot = est === 'cancelado' ? X.motivoDe(s) : '';
    const venc = !client && !!X.vencida && X.vencida(s);   // its moment passed (D-120)
    const cls = `chip ty-${TYPE[s.type] || 'otro'}${est === 'cancelado' ? ' cx' : ''}${venc ? ' venc' : ''}`;
    const mk = client || est === 'cancelado' ? '' : X.cambiosIco(s, 'cmk');   // the grid's own mark of changes
    const tit = `${s.name} · ${X.fmtDate(s.date)}${est === 'cancelado' ? ' · Cancelada' + (mot ? ': ' + mot : '') : ''}${venc ? ' · Vencida' : ''}`;
    return `<button type="button" class="${cls}" data-slot="${esc(s.id)}" title="${esc(tit)}">`
      + `<span class="cl">${client ? '' : X.estIco(est, ` title="${esc(lab ? lab[1] : est)}"`)}<span class="cn">${esc(X.shortLabel(s.name, s.type))}</span>${mk}</span>`
      + (t ? `<span class="ct">${esc(t)}</span>` : '') + '</button>';
  }
  const pastHTML = (X, p) => `<button type="button" class="chip past" data-prev="${esc(p.id)}" title="${esc(p.name)} · ${esc(X.fmtDate(p.date))} · publicada">`
    + `<span class="cl"><span class="cn">${esc(X.shortLabel(p.name, p.type))}</span></span>${X.localTime(p.date) ? `<span class="ct">${esc(X.localTime(p.date))}</span>` : ''}</button>`;
  const when = (X, iso) => X.dOnly(iso) ? -1 : +X.localTime(iso).replace(':', '');   // a post without a time goes first, as in Notion

  // ---------- the personal page's sessions (D-219): what a chip needs, read from 'tareas' ----------
  let SES = null, TAR = [], sesFirma = '', sesLee = null;   // TAR: a client's tasks with a day and not done (D-586)
  const CLAQ = '<svg class="cses" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.33" stroke-linecap="round" stroke-linejoin="round"><path vector-effect="non-scaling-stroke" d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path vector-effect="non-scaling-stroke" d="m6.2 5.3 3.1 3.9"/><path vector-effect="non-scaling-stroke" d="m12.4 3.4 3.1 4"/><path vector-effect="non-scaling-stroke" d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>';
  const REU = '<svg class="cses" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.33" stroke-linecap="round" stroke-linejoin="round"><path vector-effect="non-scaling-stroke" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle vector-effect="non-scaling-stroke" cx="9" cy="7" r="4"/><path vector-effect="non-scaling-stroke" d="M22 21v-2a4 4 0 0 0-3-3.87"/><path vector-effect="non-scaling-stroke" d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';   // Lucide users (D-291)
  async function leerSes() {
    if (sesLee) { sesLee.otra = true; return; }
    const yo = sesLee = { otra: false };
    try {
      do {
        yo.otra = false;
        const X = I(), todo = ((X && X.idbAll ? await X.idbAll('tareas').catch(() => []) : []) || []), dia = t => /^\d{4}-\d{2}-\d{2}$/.test(t.fecha || '');
        const l = todo.filter(t => t && t.tipo === 'sesion' && t.id && dia(t));
        const tk = todo.filter(t => t && t.tipo === 'tarea' && t.id && !t._b && !t.hecha && X.deQuien.clientes(t).length && dia(t)).map(t => ({ id: t.id, txt: String(t.txt || ''), fecha: t.fecha, hora: /^\d{2}:\d{2}$/.test(t.hora || '') ? t.hora : '', clientes: X.deQuien.clientes(t), fin: t.fin && /^\d{4}-\d{2}-\d{2}$/.test(t.fin.fecha || '') && t.fin.fecha > t.fecha ? t.fin.fecha : t.fecha }));   // a client's tasks to do (D-586); fin: its last day (D-590)
        const n = l.map(t => ({ id: t.id, txt: String(t.txt || ''), fecha: t.fecha, hora: /^\d{2}:\d{2}$/.test(t.hora || '') ? t.hora : '', fin: t.fin && /^\d{4}-\d{2}-\d{2}$/.test(t.fin.fecha || '') && t.fin.fecha > t.fecha ? t.fin.fecha : t.fecha,
          clientes: Array.isArray(t.clientes) ? t.clientes : t.cliente ? [t.cliente] : [], visible: !(t.sesion && t.sesion.visible === false), t: t }));
        const f = JSON.stringify([n.map(({ t, ...x }) => [x, t.fin || null]), tk]);
        if (f !== sesFirma || !SES) { sesFirma = f; SES = n; TAR = tk; render(); }
      } while (yo.otra);
    } finally { if (sesLee === yo) sesLee = null; }
  }
  const alTareas = () => { if (SES || sesLee) leerSes(); };   // a session or a task changed (here or in another tab); during the first reading, it reads again
  // a client's task in its calendars (D-586): the chip of Mes in Tareas, on its day; today's and the gone ones marked as there (D-300).
  // A task of several days (D-590), on each of its days, square where it goes on, as a session; its time on its first day. Things of
  // several days go first each day, in the same order, so that they read as one bar (t -9, enOrden)
  // a day's order: by time; things of several days first (before deliveries and hitos too), by their first day and then their id, as
  // Semana and Mes (personal.js), so that each keeps its row
  const enOrden = (u, v) => u.t - v.t || (u.t === -9 ? (u.f < v.f ? -1 : u.f > v.f ? 1 : String(u.i).localeCompare(String(v.i))) : 0);
  // b: a piece of its bar (D-632): over its days in its lane, square where it goes on beyond them; its circle on the first piece seen
  // and its time on the piece of its first day; «hoy» is the day's, not the bar's; gone past, as an overdue chip
  const barAt = (b, m) => b ? ` cbar${b.ci ? ' sigue-i' : ''}${b.cd ? ' sigue-d' : ''}${b.dias.every(d => d.slice(0, 7) !== m) ? ' cb-otro' : ''}" data-dias="${b.dias.join(',')}" style="grid-row:${b.r + 2};grid-column:${b.a + 1} / span ${b.b - b.a + 1};--cr:${b.carril}` : '';
  function tkHTML(X, x, today, d, b) {
    const m = x.fin < today ? ' venc' : b ? '' : (d ? d === today : x.fecha <= today) ? ' hoy' : '', t = b ? (b.ci ? '' : x.hora) : (!d || x.fecha === d) ? x.hora : '';   // «hoy» only on today's chip
    const sg = !b && d && x.fin > x.fecha ? `${x.fecha < d ? ' sigue-i' : ''}${d < x.fin ? ' sigue-d' : ''}` : '';
    const P = M.personal && M.personal._p, cu = x.fin > x.fecha && P && P.tramo ? ' · ' + P.tramo({ fecha: x.fecha, hora: x.hora, fin: { fecha: x.fin } }) : x.hora ? ' · ' + x.hora : '';
    return `<button type="button" class="chip ty-tk${m}${sg}${barAt(b, b && b.mes)}" data-tk="${esc(x.id)}" title="${esc(`Tarea · ${x.txt}${cu}${m === ' venc' ? ' · se ha pasado' : ''}`)}"><span class="cl">${b && !b.pri ? '' : CIRC}<span class="cn">${esc(x.txt)}</span></span>${t ? `<span class="ct">${esc(t)}</span>` : ''}</button>`;
  }
  function sesHTML(X, x, d, b) {
    const P = M.personal && M.personal._p, cu = P && P.tramo ? P.tramo(x.t) : x.fecha + (x.hora ? ' ' + x.hora : ''), t = b ? (b.ci ? '' : x.hora) : x.fecha === d ? x.hora : '';
    const sg = !b && x.fin > x.fecha ? `${x.fecha < d ? ' sigue-i' : ''}${d < x.fin ? ' sigue-d' : ''}` : '';   // square where it goes on, by its real days (D-231)
    const reu = x.t && x.t.sesion && x.t.sesion.clase === 'reunion';   // a meeting (D-291): its own word and drawing
    return `<button type="button" class="chip ty-ses${sg}${barAt(b, b && b.mes)}" data-ses="${esc(x.id)}" title="${esc(`${X.sesQueCli ? X.sesQueCli(x.t) : `${reu ? 'Reunión' : 'Sesión'} · ${x.txt}`} · ${cu}`)}"><span class="cl">${reu ? REU : CLAQ}<span class="cn">${esc(x.txt)}</span></span>${t ? `<span class="ct">${esc(t)}</span>` : ''}</button>`;
  }
  // the bars of a grid of weeks in Kevin's view (D-632, D-633): `largas` {x, s (a session) | k (a task)}, cut to the days `vale`
  // allows (the board's); what each row's days hold (their lanes' room) and the bars, after the days. Each one kept for the day's
  // window, which lists it on each of its days as a day's chip (BARX)
  const BARX = new Map();
  function barrasDe(X, start, rows, largas, vale, today, m) {
    const filas = Array.from({ length: rows }, (_, r) => Array.from({ length: 7 }, (_, c) => addDays(start, r * 7 + c)));
    const B = X.barras(filas, largas.map(o => ({ id: (o.x || o.k).id, f: (o.x || o.k).fecha, u: (o.x || o.k).fin, o })), vale);
    BARX.clear(); largas.forEach(o => BARX.set(o.x ? 's:' + o.x.id : 't:' + o.k.id, o));
    return { car: (r, d) => { const h = B[r].alto(d); return h ? `<div class="ccar" style="--cn:${h}" aria-hidden="true"></div>` : ''; },
      html: B.map((f, r) => f.l.map(p => { const b = { ...p, r, mes: m }; return p.o.x ? sesHTML(X, p.o.x, null, b) : tkHTML(X, p.o.k, today, null, b); }).join('')).join('') };
  }

  // a campaign's hito (D-392): in the sessions' blue with a flag, each day it lasts; a click opens its campaign; never dragged
  const CIRC = '<svg class="cses" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.33"><circle vector-effect="non-scaling-stroke" cx="12" cy="12" r="9"/></svg>';   // Lucide «circle»: a task, as its checkbox in Tareas (review of lot 5)
  const BANDERA = '<svg class="cses" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.33" stroke-linecap="round" stroke-linejoin="round"><path vector-effect="non-scaling-stroke" d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/></svg>';
  const hitoHTML = x => `<button type="button" class="chip ty-ses ty-hito" data-hito="${esc(x.c.id)}" data-hid="${esc(x.h.id)}" title="${esc(`Hito · ${x.h.nombre} · ${x.c.nombre}`)}"><span class="cl">${BANDERA}<span class="cn">${esc(x.h.nombre)}</span></span></button>`;
  // the hitos of a client's campaigns between two days: {day: [{h: {x, t}}]} into sd (only for Kevin: the client sees its campaign with lot 4d)
  function hitosEn(X, cli, de, a, sd) {
    const K = X.camp; if (!K || !K.listo() || !cli) return;
    for (const c of K.vivas(cli)) for (const h of c.hitos || []) {
      const f = K.fecha(c, h); if (!f) continue;
      for (let d = f, i = 0; i < Math.max(1, h.dias || 1) && i < 60; d = addDays(d, 1), i++) if (d >= de && d <= a) (sd[d] = sd[d] || []).push({ h: { c, h }, t: -3 });
    }
  }
  // a delivery (D-290): its «qué» on its deadline; delivered, with a ✓ and in green; gone past without delivering, red
  const ENT_OK = '<svg class="cent" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.33" stroke-linecap="round" stroke-linejoin="round"><path vector-effect="non-scaling-stroke" d="M20 6 9 17l-5-5"/></svg>';
  function entHTML(X, r, hoy, client) {
    // in the vista cliente (D-297), as the client's web: delivered or on its way, never «sin entregar» (that's Kevin's)
    const k0 = X.ent.estado(r, hoy), k = client && k0 === 'pasada' ? 'pendiente' : k0, tit = `Entrega · ${r.que || 'Sin título'}${r.cuanto ? ' · ' + r.cuanto : ''} · ${k === 'entregada' ? 'entregada' : k === 'pasada' ? 'sin entregar, pasó su fecha' : client ? 'en camino' : 'antes del ' + (+r.fecha.slice(8, 10))}`;
    return `<button type="button" class="chip ty-ent ${k}" data-ent="${esc(r.id)}" title="${esc(tit)}"><span class="cl">${k === 'entregada' ? ENT_OK : ''}<span class="cn">${esc(r.que || 'Sin título')}</span></span></button>`;
  }

  // ---------- the vista cliente's structure (D-230) ----------
  // Its parts are given by others through M._in.vc (mesa.js): tabs beside «Calendario» and the right column. Each part draws
  // for the board's client and the calendar's month; one with nothing ('') doesn't show, and with none the page is as before.
  let vcTab = 'cal';                             // the tab chosen (this visit; back to «Calendario» with another client)
  function vcPartes(X, m, cli) {
    const V = X.vc, ctx = { cliente: cli || X.S.client, mes: m, S: X.S || null };
    const html = p => { try { return String(p.html(ctx) || ''); } catch (e) { return ''; } };
    const titulo = p => { try { return String((typeof p.titulo === 'function' ? p.titulo(ctx) : p.titulo) || ''); } catch (e) { return ''; } };   // one that fails doesn't show
    // a part with abrir (a campaign of that month, D-393): a tab that opens its page instead of a panel
    return { tabs: V ? V.pestanas.map(p => ({ id: p.id, titulo: titulo(p), html: html(p), abrir: typeof p.abrir === 'function' ? () => p.abrir(ctx) : null })).filter(p => (p.html || p.abrir) && p.titulo) : [],
      lado: V ? V.lado.map(p => ({ id: p.id, html: html(p) })).filter(p => p.html) : [] };
  }
  function vcLado(X, root, partes) {             // the right column: each part in its panel; only what changed is drawn again
    const main = root.querySelector('.main'), cont = main && main.querySelector(':scope > .cont'), host = cont || main;   // «Solo contenido»: in its grid, in place of Kevin's agreement (D-297)
    let col = main && main.querySelector(':scope > .vc-lado, :scope > .cont > .vc-lado');
    if (col && col.parentNode !== host) { col.remove(); col = null; }
    root.classList.toggle('vc-lado-on', partes.length > 0);
    if (!partes.length) { if (col) { col.remove(); dispatchEvent(new Event('resize')); } return; }
    if (!col) { col = document.createElement('aside'); col.className = 'vc-lado'; col.setAttribute('aria-label', 'Este cliente'); host.append(col); }
    const ya = new Map([...col.children].map(e => [e.dataset.vc, e]));
    partes.forEach((p, i) => {
      let e = ya.get(p.id); ya.delete(p.id);
      if (!e) { e = document.createElement('section'); e.className = 'vc-parte'; e.dataset.vc = p.id; }
      if (e._h !== p.html) { e.innerHTML = p.html; e._h = p.html; }
      if (col.children[i] !== e) col.insertBefore(e, col.children[i] || null);
    });
    ya.forEach(e => e.remove());
    if (!col._visto) { col._visto = true; dispatchEvent(new Event('resize')); }   // the feed sizes its grid with its new width (lesson 72)
  }
  // ---------- Kevin's tabs beside «Calendario» (D-628, Mesa 8.0 lot 4) ----------
  // Given by others through VC's own zone 'kevin' (mesa.js), never through the vista cliente's lists: «Por qué» and «Pagos»
  // (informe.js). Out of the vista cliente only; a part shows when its `sale` says so, its dot from `punto`, and its html is asked
  // only for the tab that is open. Which tab shows: this module's own (never the vista cliente's), lost when reloading and back to
  // «Calendario» with another client
  let kvTab = 'cal', kvCli = null;
  function kvPartes(X, m, cli, cont) {
    const V = X.vc; if (!V || !V.kevin || !V.kevin.length || !cli) return [];
    if (kvCli !== cli) { kvCli = cli; kvTab = 'cal'; }
    const ctx = { cliente: cli, mes: m, S: X.S || null, cont: !!cont };
    const de = (p, k, d) => { try { return typeof p[k] === 'function' ? p[k](ctx) : p[k] == null ? d : p[k]; } catch (e) { return d; } };
    const sale = p => { try { return typeof p.sale === 'function' ? !!p.sale(ctx) : p.sale !== false; } catch (e) { return false; } };   // one that fails doesn't show
    return V.kevin.filter(sale).map(p => ({ id: p.id, titulo: String(de(p, 'titulo', '') || ''), punto: de(p, 'punto', '') || null, html: () => String(de(p, 'html', '') || '') })).filter(p => p.titulo);
  }
  const KV_DOT = { pend: 'kvt-pend', tarde: 'kvt-tarde' };
  function kvTabsHTML(tabs, cual) {              // the vista cliente's look (.vcp-tab), with ids of its own
    return `<div class="vcp-tabs kv-tabs" role="tablist" aria-label="Este mes">${tabs.map(t => {
      const on = t.id === cual, pt = t.punto && KV_DOT[t.punto.k] ? t.punto : null;
      return `<button type="button" class="vcp-tab kvt${on ? ' on' : ''}" role="tab" id="kvt-${esc(t.id)}" data-cal="kvtab" data-t="${esc(t.id)}" aria-selected="${on}" aria-controls="kvp" tabindex="${on ? 0 : -1}"${pt ? ` title="${esc(pt.t)}" aria-label="${esc(t.titulo + ' · ' + pt.t)}"` : ''}><span class="kvt-t" data-l="${esc(t.titulo)}">${esc(t.titulo)}</span>${pt ? `<i class="kvt-d ${KV_DOT[pt.k]}" aria-hidden="true"></i>` : ''}</button>`;
    }).join('')}</div>`;
  }
  // what its tabs said when drawn (which ones, their dots, the open one's panel): kvAlDia draws the calendar again only when that
  // changed (a payment, the months, a minute), never for nothing
  let kvDibujo = null;
  const kvFirma = (tabs, panel, tab) => JSON.stringify([tabs.map(t => [t.id, t.titulo, t.punto && t.punto.k, t.punto && t.punto.t]), tab, panel ? panel.h : '']);
  function kvAlDia() {
    const d = kvDibujo, X = I(); if (!d || !X) return;
    const k = kvPartes(X, d.m, d.cli, d.cont), t = k.length ? [{ id: 'cal', titulo: 'Calendario' }, ...k] : [];
    const tab = t.some(x => x.id === kvTab) ? kvTab : 'cal', p = t.length && tab !== 'cal' ? t.find(x => x.id === tab) : null; if (p) p.h = p.html();
    if (kvFirma(t, p, tab) !== d.f) render();
  }
  // the open tab's panel in the calendar's place: the same panel stays (nothing jumps) when its html didn't change
  function kvPanel(sec, panel) {
    const ph = sec.querySelector(':scope > .kvp'), old = sec._kvp, mismo = old && old.dataset.t === panel.id && old._h === panel.h;
    if (mismo) { const t = old.scrollTop; ph.replaceWith(old); if (t) old.scrollTop = t; } else { ph.innerHTML = panel.h; ph._h = panel.h; sec._kvp = ph; }
  }
  // the focus on one of its tabs, the fold or the open panel stays there when the calendar is drawn again (a payment changes, a minute)
  // (a link inside the panel, when the same panel stays, keeps it; if the panel changed, the panel)
  function kvFoco(sec) {
    const a = document.activeElement; if (!a || !sec.contains(a)) return null;
    if (a.matches('.calhead .kvt')) return `.kvt[data-t="${cssq(a.dataset.t)}"]`;
    if (a.matches('.calhead .cfold.kvf')) return '.cfold.kvf';
    return a.closest('.vcp-panel.kvp') ? { el: a, q: ':scope > .vcp-panel.kvp' } : null;
  }
  function kvFocoVuelve(sec, f) {
    const el = f && f.el && f.el.isConnected && sec.contains(f.el) ? f.el : null, b = el || (f && sec.querySelector(f.q || f));
    if (b && b.getClientRects().length && document.activeElement !== b) { try { b.focus({ preventScroll: true }); } catch (e) { /* */ } }
  }
  let VE = { key: null, m: null };   // the month of a sporadic client's page, apart from the board's and «Solo contenido»'s (D-377)
  const espSec = sec => !!(sec && sec.dataset && sec.dataset.cli && sec.closest('.pp'));   // the calendar of a sporadic client's page (D-377)
  function render() { renderCal(); if (DV.el && !DV.tras) dvPintar(); }   // its day's window open: its list drawn again in its place (D-584)
  function renderCal() {
    if (mv && mv.on) { later = true; return; }   // a chip being moved: drawn again once it is let go
    const X = I(); if (!X || !X.shellReady || !X.shellReady()) return;
    const root = X.root(), sec = root && root.querySelector('.side > .cal'); if (!sec) return;
    if (espSec(sec)) { const v0 = view; view = VE; try { renderCont(X, root, sec, sec.dataset.cli, true); } finally { VE = view; view = v0; } return; }   // a sporadic client's page, over the board (D-377): only its calendar
    const S = X.S, cc = !S && X.contCli ? X.contCli() : null;
    if (cc) { renderCont(X, root, sec, cc); return; }   // the page of a client of «Solo contenido», without a board (D-312)
    if (!S) { sec.hidden = true; return; }
    if (!SES && !sesLee) leerSes();            // the first board the tab opens (also one it started in, under the personal page: read while hidden, drawn when shown); then each change says so (D-219)
    if (root.classList.contains('pp-on') && !sec.closest('.pp')) return;   // the board's, under the personal page: drawn when the page closes (it draws the board), not while hidden (a task marked there, D-586; AV2)
    const client = root.classList.contains('client'), sp = span(X);
    // the active month (feed continuo, pieza 3a): its month, not today's, when it changes; ‹ › still move only the calendar
    const act = X.mesActivo && X.mesActivo.lee ? X.mesActivo.lee() : null;
    if (view.key !== S.key || view.act !== act || !sp.list.includes(view.m)) {
      if (view.cli !== S.client) vcTab = 'cal';
      const v = viene && viene.para === act && Date.now() - viene.t < 5000 && viene.key !== S.key && sp.list.includes(viene.m) && viene.m >= sp.lo.slice(0, 7) ? viene.m : null; viene = null;
      view = { key: S.key, cli: S.client, act, m: v || (act && sp.list.includes(act) ? act : mesInicial(X, sp)) };
    }   // the vista cliente's tab stays while the active month changes, also to another board (pieza 6, D-327); another client, «Calendario»
    // ‹ › only with another month of the board's own days to go to, in the vista cliente (D-228); without, its month (also when
    // the view comes on while my calendar shows the previous month)
    // and in it, also with another board to go to, as its header (D-398)
    const propios = sp.list.filter(x => x >= sp.lo.slice(0, 7)), ploOk = !client || propios.length > 1;
    const flechas = ploOk || !!(X.cabecera && X.cabecera.meses && X.cabecera.meses().some(x => !X.boardMonths().includes(x)));
    if (!ploOk && !propios.includes(view.m)) view.m = propios[0];   // its own month, also when ‹ › go to another board (D-398)
    const m = view.m, [y, mo] = m.split('-').map(Number), today = X.hoy();
    // posts by day (sorted by time; a cancelled one is drawn crossed out, never in the vista cliente)
    const by = {};
    S.slots.forEach(s => { const d = X.localDay(s.date); if (d) (by[d] = by[d] || []).push({ s, t: when(X, s.date) }); });
    X.pastList(false).forEach(p => { const d = X.localDay(p.date); if (d && !S.slots.some(s => s.id === p.id)) (by[d] = by[d] || []).push({ p, t: when(X, p.date) }); });
    Object.values(by).forEach(a => a.sort((u, v) => u.t - v.t));
    // the sessions of this board's client, a chip each day they last on the board's days; in the vista cliente, those it sees
    // in my view something of several days is one bar over its days (D-632): it goes to `largas`, not to its days; the vista cliente
    // keeps a chip each day (D-634)
    const sd = {}, largas = [];
    if (SES && S.client) for (const x of SES) {
      if (!x.clientes.includes(S.client) || (client && !x.visible)) continue;
      if (!client && x.fin > x.fecha) { if (x.fin >= sp.lo && x.fecha <= sp.hi) largas.push({ x }); continue; }
      for (let d = x.fecha < sp.lo ? sp.lo : x.fecha, i = 0; d <= x.fin && d <= sp.hi && i < 400; d = addDays(d, 1), i++) (sd[d] = sd[d] || []).push({ x, t: x.fin > x.fecha ? -9 : x.fecha === d && x.hora ? +x.hora.replace(':', '') : -1, f: x.fecha, i: x.id });
    }
    if (S.client && !client) for (const x of TAR) if (x.clientes.includes(S.client)) { if (x.fin > x.fecha) { if (x.fin >= sp.lo && x.fecha <= sp.hi) largas.push({ k: x }); continue; } if (x.fecha >= sp.lo && x.fecha <= sp.hi) (sd[x.fecha] = sd[x.fecha] || []).push({ k: x, t: x.hora ? +x.hora.replace(':', '') : -1, f: x.fecha, i: x.id }); }   // its tasks (D-586); of several days (D-590), a bar
    // a client of «Solo contenido» (D-290): its deliveries, a chip each on its deadline (✓ once delivered), no posts, steps nor Notion
    const cont = !!(X.esContenido && X.esContenido(S.client));
    if (cont && X.ent) for (const r of X.ent.vivas(S.client)) { if (r.fecha >= sp.plo && r.fecha <= sp.hi || r.fecha.slice(0, 7) === m) (sd[r.fecha] = sd[r.fecha] || []).push({ e: r, t: -2 }); }
    hitosEn(X, S.client, sp.plo, sp.hi, sd);   // its campaigns' hitos (D-392), also in its «Vista cliente» (D-393)
    const live = it => it.p || X.estadoDe(it.s) !== 'cancelado';       // what counts (and what the vista cliente shows)
    const first = `${m}-01`, start = addDays(first, -dow(first)), dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const rows = Math.ceil((dow(first) + dim) / 7);
    const BR = client ? null : barrasDe(X, start, rows, largas, d => d >= sp.lo && d <= sp.hi, today, m);
    let body = DOW.map(d => `<div class="cdow">${d}</div>`).join('');
    let total = 0;
    for (let r = 0; r < rows; r++) {
      let n = 0;
      for (let c = 0; c < 7; c++) {
        const d = addDays(start, r * 7 + c), inM = d.slice(0, 7) === m, items = (by[d] || []).filter(it => !client || live(it));
        const k = items.filter(live).length; if (inM) n += k;
        // out of the board (off), its previous cycle (prevc) or another month of the board that shows here (otromes, D-153)
        const cls = `cday${inM ? '' : ' out'}${d < sp.plo || d > sp.hi ? ' off' : d < sp.lo ? ' prevc' : inM ? '' : ' otromes'}${d === today ? ' today' : ''}`;
        const num = +d.slice(8) === 1 ? `${+d.slice(8)} ${X.MONTHS[+d.slice(5, 7) - 1].slice(0, 3)}` : String(+d.slice(8));
        body += `<div class="${cls}" data-day="${d}"><div class="dh"><span class="dn">${num}</span>${k > 1 && !client ? `<span class="dmany" title="${k} publicaciones este día">${k}</span>` : ''}</div>${BR ? BR.car(r, d) : ''}`
          + (sd[d] ? [...items, ...sd[d]].sort(enOrden) : items).map(it => it.h ? hitoHTML(it.h) : it.e ? entHTML(X, it.e, today, client) : it.x ? sesHTML(X, it.x, d) : it.k ? tkHTML(X, it.k, today, d) : it.p ? pastHTML(X, it.p) : chipHTML(X, it.s, client)).join('') + '</div>';
      }
      total += n;
    }
    if (BR) body += BR.html;
    // no weekly count (Σ) anywhere; the month's total, always in my view, under the grid (D-229), and never in the vista cliente (D-228)
    if (!client && !cont) body += `<div class="ctot" title="${total} publicaci${total === 1 ? 'ón' : 'ones'} en ${X.MONTHS[mo - 1]}">Total de ${X.MONTHS[mo - 1]} <b>${total}</b></div>`;
    const fo = folded(), aPrev = flechas && destino(X, sp, m, -1, ploOk), aNext = flechas && destino(X, sp, m, 1, ploOk);
    // a double click on the month's name goes back to the month the board opens with (D-121), as ‹ › without a step of ⌘Z (D-159)
    const ini = mesInicial(X, sp), mesNom = `${cap(X.MONTHS[mo - 1])} ${y}`;
    const mesTit = `${mesNom} · doble clic: ${ini === today.slice(0, 7) ? 'el mes de hoy' : 'el más cercano a hoy'}`;
    const leg = cont ? '' : pasosHTML(X, mesBarra(X, m));
    const vh = !client && !cont ? pastilla() : '';   // the one indicator (D-372; before, «N vencidas»)
    // Kevin's tabs (D-628): «Calendario · Por qué · Pagos», with the fold, the indicator and «‹ mes ›» in the same row; with one of
    // them open there is no calendar's body (nor its steps, its fade or its total) but its panel
    const kv = client ? [] : kvPartes(X, m, S.client, cont), kTabs = kv.length ? [{ id: 'cal', titulo: 'Calendario' }, ...kv] : [];
    if (!client && !kTabs.some(t => t.id === kvTab)) kvTab = 'cal';   // gone from its tabs (no payments any more): «Calendario»; in the vista cliente, it waits
    const kT = kvTab;
    const kPanel = kTabs.length && kT !== 'cal' ? kTabs.find(t => t.id === kT) : null; if (kPanel) kPanel.h = kPanel.html();
    kvDibujo = client ? null : { cli: S.client, m, cont, f: kvFirma(kTabs, kPanel, kT) };
    const bodyEl = sec.querySelector('.calbody'), kvVuelta = !bodyEl && !kPanel && sec._kvVuelta && sec._kvVuelta.k === view.key + '|' + m ? sec._kvVuelta : null;   // back from a tab: where its body was
    const top = bodyEl ? bodyEl.scrollTop : kvVuelta ? kvVuelta.top : 0, sig = bodyEl ? bodyEl.classList.contains('cb-sigue') : !!(kvVuelta && kvVuelta.sig);   // its fade goes on to the new body (D-612): nothing fades out and in on each drawing (D-223)
    if (bodyEl && kPanel) sec._kvVuelta = { k: view.key + '|' + m, top, sig };
    const kf = kvFoco(sec);
    // the vista cliente's parts (D-230): with a tab of its own, «Calendario» is a tab (no title nor fold, also at 720 px)
    const vc = client ? vcPartes(X, m) : { tabs: [], lado: [] }, tabs = vc.tabs.length ? [{ id: 'cal', titulo: 'Calendario' }, ...vc.tabs] : [];
    if (!tabs.some(t => t.id === vcTab && !t.abrir)) vcTab = 'cal';
    const conTabs = tabs.length > 0, fo2 = fo && !conTabs, panel = conTabs && vcTab !== 'cal' ? tabs.find(t => t.id === vcTab) : null;
    // a provisional month (D-358): its dates may still move; a double click fixes it (D-159), one step of ⌘Z. Only Kevin's
    const mp = !client && !cont && X.S && X.S.provisional ? mesBarra(X, m) : null, prov = !!(mp && X.S.provisional[mp] === true);
    const pv = prov ? `<span class="cprov" data-mes="${esc(mp)}" title="Sus fechas aún pueden moverse: los captions no nombran días · doble clic: fijar el mes">provisional</span>` : '';
    const nav = `<span class="cnav">${flechas ? `<button type="button" data-cal="prev" aria-label="Mes anterior" ${aPrev ? '' : 'disabled'}>‹</button>` : ''}<span class="cmes" title="${esc(mesTit)}">${esc(mesNom)}</span>${pv}${flechas ? `<button type="button" data-cal="next" aria-label="Mes siguiente" ${aNext ? '' : 'disabled'}>›</button>` : ''}</span>`;
    const cab = conTabs
      ? `<div class="calhead vcp"><div class="vcp-tabs" role="tablist" aria-label="Este mes">${tabs.map(t => t.abrir ? `<button type="button" class="vcp-tab vcp-ir" data-cal="vcir" data-t="${esc(t.id)}" title="Abrir «${esc(t.titulo)}»">${esc(t.titulo)}<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6"/></svg></button>`
        : `<button type="button" class="vcp-tab${t.id === vcTab ? ' on' : ''}" role="tab" id="vcp-t-${esc(t.id)}" data-cal="vctab" data-t="${esc(t.id)}" aria-selected="${t.id === vcTab}" aria-controls="vcp-p" tabindex="${t.id === vcTab ? 0 : -1}">${esc(t.titulo)}</button>`).join('')}</div>${panel ? '' : nav}</div>`
      : cont ? `<div class="calhead">${kTabs.length ? kvTabsHTML(kTabs, kT) : '<b class="ctit">Calendario</b>'}${nav}</div>`   // its own column, never folded (D-290)
      : kTabs.length ? `<div class="calhead kvh"><button type="button" class="cfold kvf" data-cal="fold" aria-expanded="${!fo}" aria-label="${fo ? 'Abrir el calendario' : 'Plegar el calendario'}" title="${fo ? 'Abrir el calendario' : 'Plegar el calendario'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>${kvTabsHTML(kTabs, kT)}${vh}${nav}</div>`   // the fold, its chevron alone (D-628)
      : `<div class="calhead"><button type="button" class="cfold" data-cal="fold" aria-expanded="${!fo}" title="${fo ? 'Abrir el calendario' : 'Plegar el calendario'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg><b>Calendario</b></button>${vh}${nav}</div>`;
    const panelEl = sec.querySelector(':scope > .vcp-panel:not(.kvp)'), mismo = panel && panelEl && panelEl.dataset.t === panel.id && panelEl._h === panel.html, pTop = mismo ? panelEl.scrollTop : 0;
    // the month's total keeps its line and the weeks take the rest (D-516): before, the space left over (the tray folded) went also
    // to the total's row, a band under it; a board of «Solo contenido» has no total and no row for it (in the vista cliente, neither)
    sec.hidden = false; sec._h = null;
    sec.classList.toggle('fold', fo2 && !cont); sec.classList.toggle('vctabs', conTabs); sec.classList.toggle('cont', cont); sec.classList.toggle('kvtabs', kTabs.length > 0);
    sec.innerHTML = cab + (panel ? `<div class="vcp-panel" id="vcp-p" role="tabpanel" aria-labelledby="vcp-t-${esc(panel.id)}" data-t="${esc(panel.id)}" tabindex="0"></div>`
      : kPanel ? `<div class="vcp-panel kvp" id="kvp" role="tabpanel" aria-labelledby="kvt-${esc(kPanel.id)}" data-t="${esc(kPanel.id)}" tabindex="0"></div>`
      : `${leg}<div class="calbody"${conTabs ? ' id="vcp-p" role="tabpanel" aria-labelledby="vcp-t-cal"' : kTabs.length ? ' id="kvp" role="tabpanel" aria-labelledby="kvt-cal"' : ''}><div class="cgrid" style="grid-template-rows:24px repeat(${rows},minmax(58px,auto))${client || cont ? '' : ' min-content'}">${body}</div></div>`);
    { const nb = sec.querySelector('.calbody'); if (nb) { nb.classList.toggle('cb-sigue', sig); if (top) nb.scrollTop = top; } }   // before anything measures (the focus going back): its fade goes on, it doesn't fade in again (D-612)
    if (panel) { const ph = sec.querySelector(':scope > .vcp-panel'); if (mismo) { ph.replaceWith(panelEl); if (pTop) panelEl.scrollTop = pTop; } else { ph.innerHTML = panel.html; ph._h = panel.html; } }   // the same panel stays as it is: nothing jumps
    if (kPanel) kvPanel(sec, kPanel); else sec._kvp = null;
    kvFocoVuelve(sec, kf);
    vcLado(X, root, vc.lado);
    light();
    vencPintar(true);                            // the vencidas' window, if it is open (a ⌘Z, a change from elsewhere)
    sigueTodos();                                // its fade, if the month goes on below (D-612)
  }

  // ---------- the page of a client of «Solo contenido» (D-312) ----------
  // No board nor months: the calendar opens on today's month and ‹ › go to any month, without changing the lists beside it
  // (entregas.js). Its sessions and deliveries, a chip each; the days of another month dimmed, their chips muted (D-153); no
  // total, steps nor Notion. In the vista cliente there is no calendar: its list and «Tus pagos» (D-297)
  // esp: a sporadic client's page (D-377), the same calendar of its sessions and meetings, in the place of the personal page
  function renderCont(X, root, sec, cli, esp) {
    const client = !esp && root.classList.contains('client'), today = X.hoy(), vc = !!(esp && sec.hasAttribute('data-vc'));   // a sporadic client's «Vista cliente» (D-378): only what it sees
    if (client) { kvDibujo = null; sec.hidden = true; sec.innerHTML = ''; sec._h = null; vcLado(X, root, vcPartes(X, today.slice(0, 7), cli).lado); return; }   // its cache goes with it: back from the view, drawn again (cold review)
    if (!esp) vcLado(X, root, []);
    if (view.key !== 'cli:' + cli || view.sec !== sec) view = { key: 'cli:' + cli, m: today.slice(0, 7), sec };   // each time its page opens, today's month
    if (!SES && !sesLee) leerSes();
    const m = view.m, [y, mo] = m.split('-').map(Number), first = `${m}-01`, start = addDays(first, -dow(first)), dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const rows = Math.ceil((dow(first) + dim) / 7), fin = addDays(start, rows * 7 - 1), sd = {};
    const largas = [];   // in my view, something of several days is one bar (D-632); in its «Vista cliente», a chip each day (D-634)
    if (SES) for (const x of SES) {
      if (!x.clientes.includes(cli) || x.fin < start || x.fecha > fin || (vc && !x.visible)) continue;
      if (!vc && x.fin > x.fecha) { largas.push({ x }); continue; }
      for (let d = x.fecha < start ? start : x.fecha, i = 0; d <= x.fin && d <= fin && i < 400; d = addDays(d, 1), i++) (sd[d] = sd[d] || []).push({ x, t: x.fin > x.fecha ? -9 : x.fecha === d && x.hora ? +x.hora.replace(':', '') : -1, f: x.fecha, i: x.id });
    }
    if (!vc) for (const x of TAR) if (x.clientes.includes(cli) && x.fin >= start && x.fecha <= fin) { if (x.fin > x.fecha) { largas.push({ k: x }); continue; } (sd[x.fecha] = sd[x.fecha] || []).push({ k: x, t: x.hora ? +x.hora.replace(':', '') : -1, f: x.fecha, i: x.id }); }   // its tasks (D-586); of several days (D-590), a bar
    const BR = vc ? null : barrasDe(X, start, rows, largas, () => true, today, m);
    if (X.ent && !esp) for (const r of X.ent.vivas(cli)) if (r.fecha >= start && r.fecha <= fin) (sd[r.fecha] = sd[r.fecha] || []).push({ e: r, t: -2 });
    hitosEn(X, cli, start, fin, sd);   // its campaigns' hitos (D-392), also in its «Vista cliente» (D-393)
    let body = DOW.map(d => `<div class="cdow">${d}</div>`).join('');
    for (let i = 0; i < rows * 7; i++) {
      const d = addDays(start, i), inM = d.slice(0, 7) === m;
      const num = +d.slice(8) === 1 ? `${+d.slice(8)} ${X.MONTHS[+d.slice(5, 7) - 1].slice(0, 3)}` : String(+d.slice(8));
      body += `<div class="cday${inM ? '' : ' out otromes'}${d === today ? ' today' : ''}" data-day="${d}"><div class="dh"><span class="dn">${num}</span></div>${BR ? BR.car(Math.floor(i / 7), d) : ''}`
        + (sd[d] || []).sort(enOrden).map(it => it.h ? hitoHTML(it.h) : it.e ? entHTML(X, it.e, today, false) : it.k ? tkHTML(X, it.k, today, d) : sesHTML(X, it.x, d)).join('') + '</div>';
    }
    if (BR) body += BR.html;
    const mesNom = `${cap(X.MONTHS[mo - 1])} ${y}`, mesTit = `${mesNom} · doble clic: el mes de hoy`;
    const nav = `<span class="cnav"><button type="button" data-cal="prev" aria-label="Mes anterior">‹</button><span class="cmes" title="${esc(mesTit)}">${esc(mesNom)}</span><button type="button" data-cal="next" aria-label="Mes siguiente">›</button></span>`;
    // a client of «Solo contenido» (D-631): «Por qué» beside «Calendario» only when that month has one; no «Pagos» (its page has
    // «Acuerdo y pagos»). A sporadic client's page, nothing
    const kv = esp ? [] : kvPartes(X, m, cli, true), kTabs = kv.length ? [{ id: 'cal', titulo: 'Calendario' }, ...kv] : [];
    if (!esp && !kTabs.some(t => t.id === kvTab)) kvTab = 'cal';   // a month without its porqué: «Calendario»
    const kT = kvTab;
    const kPanel = kTabs.length && kT !== 'cal' ? kTabs.find(t => t.id === kT) : null; if (kPanel) kPanel.h = kPanel.html();
    kvDibujo = esp ? null : { cli, m, cont: true, f: kvFirma(kTabs, kPanel, kT) };
    const bodyEl = sec.querySelector('.calbody'), kvVuelta = !bodyEl && !kPanel && sec._kvVuelta && sec._kvVuelta.k === view.key + '|' + m ? sec._kvVuelta : null;   // back from a tab: where its body was
    const top = bodyEl ? bodyEl.scrollTop : kvVuelta ? kvVuelta.top : 0, sig = bodyEl ? bodyEl.classList.contains('cb-sigue') : !!(kvVuelta && kvVuelta.sig);   // its fade goes on to the new body (D-612): nothing fades out and in on each drawing (D-223)
    if (bodyEl && kPanel) sec._kvVuelta = { k: view.key + '|' + m, top, sig };
    const kf = kvFoco(sec);
    sec.hidden = false; sec.classList.remove('fold', 'vctabs'); sec.classList.add('cont'); sec.classList.toggle('kvtabs', kTabs.length > 0);
    const h = `<div class="calhead">${kTabs.length ? kvTabsHTML(kTabs, kT) : '<b class="ctit">Calendario</b>'}${esp && !vc ? pastilla() : ''}${nav}</div>`
      + (kPanel ? `<div class="vcp-panel kvp" id="kvp" role="tabpanel" aria-labelledby="kvt-${esc(kPanel.id)}" data-t="${esc(kPanel.id)}" tabindex="0">${kPanel.h}</div>`
        : `<div class="calbody"${kTabs.length ? ' id="kvp" role="tabpanel" aria-labelledby="kvt-cal"' : ''}><div class="cgrid" style="grid-template-rows:22px repeat(${rows},minmax(44px,auto))">${body}</div></div>`);
    if (sec._h !== h) { sec.innerHTML = h; sec._h = h; const nb = sec.querySelector('.calbody'); if (nb) { nb.classList.toggle('cb-sigue', sig); if (top) nb.scrollTop = top; } kvFocoVuelve(sec, kf); }
    light(); sigueTodos();
  }

  // the fold opens and closes with its height, the same movement as the editor's sections (D-137): from where it is, so a
  // second click halfway goes back from there; with «reduce motion», a short fade
  function pliegue(sec, h0) {
    if (sec._plFin) sec._plFin();
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { sec.classList.add('cal-fade'); setTimeout(() => sec.classList.remove('cal-fade'), 220); return; }
    const h1 = sec.getBoundingClientRect().height;   // where it goes: as it is drawn now
    if (Math.abs(h1 - h0) < 1) return;
    let t = 0;
    const fin = () => { clearTimeout(t); sec.removeEventListener('transitionend', alFin); sec._plFin = null; sec.classList.remove('cal-anim'); ['height', 'flex', 'overflow', 'transition'].forEach(k => { sec.style[k] = ''; }); };
    const alFin = e => { if (e.target === sec && e.propertyName === 'height') fin(); };
    sec.classList.add('cal-anim'); sec.style.transition = 'none'; sec.style.flex = '0 0 auto'; sec.style.overflow = 'hidden'; sec.style.height = h0 + 'px';
    void sec.offsetHeight;
    sec.style.transition = 'height var(--d-m) var(--ease-m)'; sec.style.height = h1 + 'px';
    sec.addEventListener('transitionend', alFin); t = setTimeout(fin, 700); sec._plFin = fin;
  }

  function plegar(X, sec) {
    const cambiar = () => { lsSet(LS_FOLD, folded() ? '0' : '1'); render(); };
    if (X.colPliegue) { X.colPliegue('cal', cambiar); return; }   // the mesa moves the column (D-148)
    const h0 = sec.getBoundingClientRect().height; cambiar(); pliegue(sec, h0);
  }

  // ---------- linked with the grid ----------
  function light() {
    const X = I(), root = X && X.root && X.root(); if (!root) return;
    root.querySelectorAll('.calhi').forEach(e => e.classList.remove('calhi'));
    if (!hi) return;
    const a = hi.k === 'prev' ? 'data-prev' : 'data-slot', q = `[${a}="${cssq(hi.id)}"]`;
    root.querySelectorAll(`.feed .grid .cell${q}, .side > .cal .chip${q}`).forEach(e => e.classList.add('calhi'));
  }
  function onOver(e) {
    const t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#mesa')) return;
    const el = t.closest('#mesa .side > .cal .chip, #mesa .feed .grid .cell');
    const nx = el && el.dataset.slot ? { k: 'slot', id: el.dataset.slot } : el && el.dataset.prev ? { k: 'prev', id: el.dataset.prev } : null;
    if ((nx && nx.id) === (hi && hi.id) && (nx && nx.k) === (hi && hi.k)) return;
    hi = nx; light();
  }
  function onClick(e) {
    const X = I(); if (!X || !e.target.closest) return;
    const dv = e.target.closest('#mesa .detail[data-dlg="venc"] [data-cal]'); if (dv) { enVenc(dv); return; }   // the vencidas' window (D-120)
    if (e.target.closest('#mesa .bar .cvenc[data-cal="venc"]')) { abrirVencidas(); return; }   // a client of «Solo contenido»: in its bar (D-372)
    const sec = e.target.closest('#mesa .side > .cal'); if (!sec) return;
    const root = X.root(), client = root.classList.contains('client');
    const b = e.target.closest('[data-cal]');
    if (b) {
      const a = b.dataset.cal;
      if (a === 'paso') { if (!client) abrirPaso(b.dataset.paso, b.dataset.mes); return; }
      if (a === 'venc') { if (!client) abrirVencidas(); return; }
      if (a === 'fold') { if (!client && sec.classList.contains('fold') && sec.parentNode.querySelector(':scope > .tray.fold')) kvTab = 'cal'; plegar(X, sec); return; }   // both folded: on «Calendario», as its bar (D-628)
      if (a === 'vcir') { const t = vcPartes(X, view.m).tabs.find(x => x.id === b.dataset.t); if (t && t.abrir) t.abrir(); return; }   // its campaign's page (D-393)
      // Kevin's tabs (D-628): folded, pressing one opens the calendar in it; open, it shows in the calendar's place
      if (a === 'kvtab') { const t = b.dataset.t, cerrado = sec.classList.contains('fold'); if (b.classList.contains('on') && !cerrado) return; kvTab = t; if (cerrado) plegar(X, sec); else render(); kvFocoVuelve(sec, `.kvt[data-t="${cssq(t)}"]`); return; }
      if (a === 'vctab') { if (vcTab === b.dataset.t) return; vcTab = b.dataset.t; render(); const t = sec.querySelector(`.vcp-tab[data-t="${cssq(vcTab)}"]`); if (t) t.focus({ preventScroll: true }); return; }
      if ((a === 'prev' || a === 'next') && espSec(sec)) { if (VE.m) VE.m = addMonths(VE.m, a === 'prev' ? -1 : 1); }
      else if ((a === 'prev' || a === 'next') && !X.S) { if (X.contCli && X.contCli()) view.m = addMonths(view.m, a === 'prev' ? -1 : 1); }   // the page (D-312): any month
      else if (a === 'prev' || a === 'next') {
        const sp = span(X), pro = sp.list.filter(x => x >= sp.lo.slice(0, 7)), to = destino(X, sp, view.m, a === 'prev' ? -1 : 1, !client || pro.length > 1);
        if (to && to.tablero) { viene = { m: view.m, para: to.tablero, key: X.S.key, t: Date.now() }; X.cabecera.ir(to.tablero); return; }   // another board: as the header's arrows (its brakes, its toast); the calendar follows the active month (D-398)
        if (to) view.m = to.m;
      }
      render(); return;
    }
    if (sec.classList.contains('fold') && !client && e.target.closest('.calhead') && sec.parentNode.querySelector(':scope > .tray.fold')) { kvTab = 'cal'; plegar(X, sec); return; }   // its tab (D-148), «Calendario» as it says (D-628)
    const ch = e.target.closest('.chip');
    if (!ch) {   // the empty part of a day: its window (D-390), also of an empty day, to make there (D-584); never the click that ends a move, nor in a «Vista cliente»
      const cd = e.target.closest('.cday[data-day]'); if (!cd || Date.now() - noClick < 400 || client || sec.hasAttribute('data-vc')) return;
      dvAbrir({ dia: cd.dataset.day, ancla: cd, items: dvDeCday(cd), crear: diaCrear(X, sec, cd.dataset.day) }); return;
    }
    if (Date.now() - noClick < 400) return;   // the click that ends a move opens nothing
    if (ch.dataset.hito) { const U = M.campanasUI; if (U && (client || sec.hasAttribute('data-vc')) && U.abrirVc) U.abrirVc(ch.dataset.hito); else if (U && U.abrir) U.abrir(ch.dataset.hito); return; }   // its campaign (D-392); from a «Vista cliente», as its client sees it (D-393)
    if (ch.dataset.ent) { if (client) { if (M.entregasUI && M.entregasUI.irA) M.entregasUI.irA(ch.dataset.ent); } else if (M.entregasUI && M.entregasUI.abrir) M.entregasUI.abrir(ch.dataset.ent); return; }   // a delivery: open in its column (D-290); in the vista cliente, its row (D-297)
    if (ch.dataset.tk) { if (M.personal && M.personal.abrirTarea) M.personal.abrirTarea(ch.dataset.tk, { de: `.side > .cal .chip[data-tk="${cssq(ch.dataset.tk)}"]` }); return; }   // a task: in big, as in Tareas (D-586)
    if (ch.dataset.ses) { if (M.personal && M.personal.abrirSesion) M.personal.abrirSesion(ch.dataset.ses, { de: `.side > .cal .chip[data-ses="${cssq(ch.dataset.ses)}"]`, vc: client || !!ch.closest('.cal[data-vc]'), cli: X.S ? X.S.client : X.contCli && X.contCli() }); return; }   // in a sporadic client's «Vista cliente», as its client sees it (D-378)   // its sheet over the board (D-219)
    if (ch.dataset.slot) { if (client) X.openIG(ch.dataset.slot, 0); else X.openDetail(ch.dataset.slot, 0); }
    else if (ch.dataset.prev) { const id = ch.dataset.prev; if (client) X.openIG(id, 0); else X.withPrev(() => X.openPast(id), 'open'); }
  }

  // ---------- the month's step (D-084, D-192) ----------
  const nDe = (k, uno, varios) => `${k} ${k === 1 ? uno : varios}`;
  const PUB = k => nDe(k, 'publicación', 'publicaciones');
  // the board's cycle whose bar shows with the calendar month m: its own, or the one whose end it shows; null: the previous
  // cycle (read only)
  const mesBarra = (X, m) => { const ms = X.boardMonths(); return ms.includes(m) ? m : ms.filter(c => c < m).pop() || null; };
  // The month is in the step of its most delayed post (the mesa's pasoDe, D-192): the steps done and the current one are not
  // pressed; the next one is, and shows what holds it back. Por programar and Programado also do theirs (ACCION).
  const ACCION = { aprobado: 'Aprobar las que están en revisión', programado: 'Pasar a Programado las fotos y carruseles por programar' };
  function pasosHTML(X, mb) {
    const P = X.PASOS, i = mb ? P.findIndex(p => p[0] === X.pasoDe(X.S, mb)) : -9;
    const hayVivas = mb && delMes(X, X.S, mb).some(X.vivo);   // a month without posts has nothing to show: the next step isn't pressed
    const pasos = P.map(([k, l], j) => {
      const ico = X.estIco(k, ' aria-hidden="true"'), t = `${ico}${esc(l)}`;
      if (!mb) return `<span class="cpaso ro" title="Mes anterior: solo lectura">${t}</span>`;
      if (j === i) return `<span class="cpaso act" aria-current="step" title="El mes está en «${esc(l)}»">${t}</span>`;
      if (j === i + 1 && !hayVivas) return `<span class="cpaso fut" title="El mes no tiene publicaciones">${t}</span>`;
      if (j === i + 1) return `<button type="button" class="cpaso sig" data-cal="paso" data-paso="${k}" data-mes="${mb}" title="${ACCION[k] || `Ver qué frena «${esc(l)}»`}">${t}</button>`;
      if (j < i) return `<span class="cpaso hecho" title="Hecho">${t}</span>`;
      return `<span class="cpaso fut" title="Antes, el mes pasa a «${esc(P[i + 1][1])}»">${t}</span>`;
    }).join('<span class="csep" aria-hidden="true">›</span>');
    // No aprobado and Cancelado, only if the month of this bar has one (D-189); the previous cycle has none
    const L = mb ? delMes(X, X.S, mb) : [], hay = k => L.some(s => X.estadoDe(s) === k);
    const extra = ['noaprobado', 'cancelado'].filter(hay).map(k => `<span>${X.estIco(k, ' aria-hidden="true"')}${esc((X.ESTADOS.find(e => e[0] === k) || [k, k])[1])}</span>`).join('');
    return `<div class="cleg${mb ? '' : ' ro'}" role="group" aria-label="${mb ? 'Paso del mes' : 'Mes anterior: solo lectura'}">${pasos}${extra ? `<span class="cextra" title="Estados de cada publicación, no pasos del mes">${extra}</span>` : ''}</div>`;
  }
  // Pressing the next step (D-192): Por programar approves those in review (No aprobado and those put back by hand stay,
  // D-085); Programado passes to Programado the photos and carousels to schedule, and the reels (also Collab Reel and Trial
  // Reel) stay, to be marked by hand (D-087). One step of ⌘Z. Captions, En revisión and Publicado change nothing: they come
  // on their own. Then, if nothing holds the month back, it has gone on and a toast says so; otherwise a window says what
  // changed and, by date, what holds it back and why. «Revisar» no longer runs here.
  const LLEVA = { aprobado: 'aprobar', programado: 'aprobado' };   // the step: the state it takes on
  const LLEGA = { captions: 'Llega solo cuando todas tengan foto.', aprobar: 'Llega solo cuando todas tengan su caption elegido.', publicado: 'Llega solo cuando cada Programada pasa a su hora.', aprobado: 'Ninguna publicación cambia de estado.', programado: 'Ninguna publicación cambia de estado.' };
  const retr = (X, s) => !!(X.retrasada && X.retrasada(s));
  const nivel = (X, e) => X.PASO_DE[e] ?? 0;
  const porFecha = (a, b) => { const t = x => { const v = Date.parse(x.date); return isNaN(v) ? Infinity : v; }; return t(a) - t(b); };   // listed by date, as the calendar
  const delMes = (X, S, m) => S.slots.filter(s => !X.mesDe || X.mesDe(s) === m);   // the posts of that month of the board (D-119)
  const mueven = (X, L, to) => LLEVA[to] ? L.filter(s => X.vivo(s) && !retr(X, s) && X.estadoDe(s) === LLEVA[to] && (to !== 'programado' || !X.isReel(s.type))).sort(porFecha) : [];
  // why a post holds the month back, in a few words
  function porQue(X, s) {
    const e = X.estadoDe(s), v = s.estado && s.estado.v;
    if (X.retenida(s)) return 'retrasada a mano';
    if (e === 'empezar') return 'sin foto';    // the contexto doesn't count (D-086)
    if (e === 'captions') return X.capVacio && X.capVacio(s) ? 'caption vacío' : 'sin caption elegido';
    if (e === 'noaprobado') return 'No aprobado';
    if (e === 'aprobar') return v === 'aprobado' ? 'cambió tras aprobarla' : v === 'noaprobado' ? 'cambió tras no aprobarla' : 'en revisión';
    if (e === 'aprobado') return X.isReel(s.type) ? 'reel: se programa a mano' : 'por programar';
    return 'sin publicar';
  }
  const frenan = (X, L, j) => L.filter(s => X.vivo(s) && nivel(X, X.estadoDe(s)) < j).sort(porFecha);
  const nombres = (X, l) => l.map(s => esc(X.shortLabel(s.name, s.type))).join(', ');
  const lleva = (to, k) => `${PUB(k)} ${k === 1 ? 'pasa' : 'pasan'} a ${{ aprobado: 'Por programar', programado: 'Programado' }[to]}`;
  function abrirPaso(to, m) {
    const X = I(), S = X && X.S; if (!S || !X.PASOS) return;
    if (!X.boardMonths().includes(m)) m = X.boardMonths()[0];
    const P = X.PASOS, idx = k => P.findIndex(p => p[0] === k), i = idx(X.pasoDe(S, m)), j = idx(to);
    if (j < 0 || j !== i + 1) return;            // only the next step
    if (!delMes(X, S, m).some(X.vivo)) { X.toast('Este mes no tiene publicaciones.'); return; }
    const van = mueven(X, delMes(X, S, m), to);
    if (van.length && X.locked) { const m = 'La mesa está abierta en otra pestaña: aquí no se cambian las publicaciones.'; if (X.avisoTurno) X.avisoTurno(m); else X.toast(m); return; }
    const r = van.length ? (I().estadoPoner || M.setEstado)(van.map(s => s.id), to) : null, hechas = Array.isArray(r) ? r.filter(x => !x.error) : [];
    const ok = van.filter(s => hechas.some(x => x.slotId === s.id)), dice = ok.length ? lleva(to, ok.length) : '';
    const fallos = Array.isArray(r) ? r.filter(x => x.error) : [];   // one it couldn't change says why, in the window
    const ahora = idx(X.pasoDe(S, m)), tarde = ahora >= j ? [] : frenan(X, delMes(X, S, m), j);
    if (!tarde.length) { X.toast(`El mes pasa a ${P[ahora][1]}${dice ? ': ' + dice : ''}. ⌘Z lo deshace.`, { ms: 6000 }); return; }
    // no «Cancelar» nor a button to confirm: it is done, or there was nothing to do (D-155)
    X.showDialog('paso', `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>Aún no pasa a ${esc(P[j][1])}</h3>`
      + (ok.length ? `<p class="xwhat"><b>${dice}</b>: <span class="cpn">${nombres(X, ok)}</span>. ⌘Z lo deshace.</p>` : `<p class="xwhat">${esc(LLEGA[to] || '')}</p>`)
      + fallos.map(x => `<p class="cpnota">No se pudo cambiar ${esc(x.name || '')}: ${esc(x.error)}.</p>`).join('')
      + `<p>${tarde.length === 1 ? 'Lo frena' : 'Lo frenan'}:</p><ul class="xsum cplist">${tarde.map(s => `<li><b>${esc(X.shortLabel(s.name, s.type))}</b> <span>· ${esc(X.fmtDate(s.date))} · ${esc(porQue(X, s))}</span></li>`).join('')}</ul>`);
  }

  // ---------- the vencidas (D-120) ----------
  // The client's vencidas, by date: this board's and those of its other boards, earlier and later (pieza 3b), which say their month and open in their
  // board. «Ya se publicó» → Publicado. «Reprogramar» → a day and time ahead inside its board (a Programada warns that
  // Zernio keeps the old one, D-103; its stories go with it, D-057); one of another board opens there, and one whose board
  // has no day ahead can't. «Cancelar» → with its reason (D-082). Each one a step of ⌘Z; nothing of Zernio.
  const EST_TXT = { empezar: 'Por empezar', captions: 'Captions', aprobar: 'En revisión', noaprobado: 'No aprobado', aprobado: 'Por programar', programado: 'Programada' };
  let vabre = null;                            // the row with its form open: {k, que: 'rep' | 'can'}
  const vk = v => v.key + '|' + v.id;
  // ---------- the one indicator beside «Calendario» (D-372; before, «N vencidas», D-160) ----------
  // A dot and a number, every notice of the open client (a row each of its list); red if one is red, else amber; nothing without
  // any. Its list, in order: «Sin publicar» (the vencidas, with today's actions), «Zernio tiene la versión de antes», «Del cliente»,
  // «Sale en 48 h y no está lista» (from the mesa) and «Su web» (web.js, which adds its own to «Del cliente»)
  const SEC = [['venc', 'Sin publicar', true], ['zernio', 'Zernio tiene la versión de antes', true], ['cliente', 'Del cliente', false], ['pronto', 'Sale en 48 h y no está lista', false], ['web', 'Su web', false]];
  const DESG = { venc: ['sin publicar', 'sin publicar'], zernio: ['con Zernio en la versión de antes', 'con Zernio en la versión de antes'], cliente: ['del cliente', 'del cliente'], pronto: ['sale en 48 h sin estar lista', 'salen en 48 h sin estar listas'], web: ['de su web', 'de su web'] };
  function avisos(X) {
    const ep = M.personal && M.personal._p && M.personal._p.espWeb ? M.personal._p.espWeb() : null;   // a sporadic client's page: only its web (D-378)
    const S = X && X.S, cont = !ep && !S && X && X.contCli && X.contCli();
    if (!X || (!S && !cont && !ep) || X.root().classList.contains('client')) return null;
    const a = S && !ep && X.avisosCal ? X.avisosCal() : [], w = M.web && M.web.avisos ? M.web.avisos() : null, filas = {};
    SEC.forEach(([k]) => { filas[k] = []; });
    const nom = s => `<button type="button" class="vnom" data-cal="av-abrir" data-slot="${esc(s.id)}" title="Abrir la publicación"><b>${esc(X.shortLabel(s.name, s.type))}</b></button>`;
    const li = (k, s, que) => `<li data-k="${k}|${esc(s.id)}">${nom(s)} <span class="vque">· ${esc(s.date ? X.fmtDate(s.date) : 'sin fecha')} · ${que}</span></li>`;
    for (const x of a) {
      if (x.sec === 'venc') filas.venc.push(x);
      else if (x.sec === 'zernio') filas.zernio.push(li('zernio', x.s, `cambió ${esc(X.listaY(x.que))} después de programarla: pide «programa»`));
      else if (x.sec === 'cliente') { const m = X.motivoDe ? X.motivoDe(x.s) : ''; filas.cliente.push(li('cliente', x.s, `No aprobado${m ? ': ' + esc(m) : ''}`)); }
      else if (x.sec === 'pronto') filas.pronto.push(li('pronto', x.s, [x.sin ? (X.isReel && X.isReel(x.s.type) ? 'sin programar (se publica a mano)' : 'sin programar') : '', x.huecos ? (x.huecos === 1 ? 'un hueco de foto vacío' : `${x.huecos} huecos de foto vacíos`) : ''].filter(Boolean).join(' y ')));
    }
    if (w) { (w.cliente || []).forEach(h => filas.cliente.push(h)); (w.web || []).forEach(h => filas.web.push(h)); }
    const n = SEC.reduce((t, [k]) => t + filas[k].length, 0), rojo = SEC.some(([k, , r]) => r && filas[k].length);
    const desg = SEC.filter(([k]) => filas[k].length).map(([k]) => `${filas[k].length} ${DESG[k][filas[k].length === 1 ? 0 : 1]}`).join(' · ');
    return { filas, n, rojo, desg, webCab: (w && w.cab) || '', webGrupos: (w && w.grupos) || null };
  }
  function pastilla() {
    const A = avisos(I());
    return `<span class="cavw">${A && A.n ? `<button type="button" class="cvenc ${A.rojo ? 'rojo' : 'ambar'}" data-cal="venc" title="${esc(A.desg)}" aria-label="${A.n} ${A.n === 1 ? 'aviso' : 'avisos'}: ${esc(A.desg)}"><i class="cdot" aria-hidden="true"></i>${A.n}</button>` : ''}</span>`;
  }
  function pastillaPintar() {                  // in its place, without drawing the calendar again (its web, a minute, a send)
    const X = I(), root = X && X.root && X.root(); if (!root) return;
    const ws = root.querySelectorAll('.side > .cal .calhead .cavw, .bar .cavw'); if (!ws.length) return;
    const h = pastilla(), tmp = document.createElement('div'); tmp.innerHTML = h; const dentro = tmp.firstChild.innerHTML;
    ws.forEach(w => { if (w.innerHTML !== dentro) w.innerHTML = dentro; });
    vencPintar(true);
  }
  function vencHTML(X) {
    const A = avisos(X) || { filas: { venc: [] }, n: 0 }, l = X.vencidas(), S = X.S, cd = X.curCd();
    const cab = `<button class="x" data-act="close" aria-label="Cerrar">×</button><h3>${A.n ? `${A.n} ${A.n === 1 ? 'aviso' : 'avisos'}` : 'Avisos'}</h3>`;
    if (!A.n) return cab + '<p>No queda ninguna vencida ni otro aviso.</p>';   // no «Cerrar»: the × (D-155)
    const hoy = X.hoy(), fin = S ? X.cycleEnd(S.month && X.boardMonths()[X.boardMonths().length - 1], cd) : hoy;
    const fila = v => {
      const k = vk(v), f = vabre && vabre.k === k ? vabre.que : null, s = v.aqui ? X.slot(v.id) : null;
      const donde = v.aqui ? '' : ` · <span class="votro">${esc(X.rangeLabel ? X.rangeLabel(v.mes, 1, false, X.curCd()) : v.mes)}, otro tablero</span>`;
      const no = !v.futuro ? ` disabled title="${v.aqui ? 'Su mes ya no tiene días por delante' : 'Su tablero ya no tiene días por delante'}: cancélala."` : v.aqui ? '' : ' title="Se abre en su tablero"';
      let form = '';
      if (f === 'rep' && s) {
        const hora = X.dOnly(s.date) ? '' : X.localTime(s.date), dia = hora ? hoy : addDays(hoy, 1);
        form = `<div class="vform"><input type="date" data-v="dia" min="${hoy}" max="${fin}" value="${dia <= fin ? dia : fin}" aria-label="Día"><input type="time" data-v="hora" value="${esc(hora)}" aria-label="Hora"><button type="button" class="btn" data-cal="v-rep-ok">Mover</button><button type="button" class="btn2" data-cal="v-x">No</button></div>`;
      } else if (f === 'can') form = `<div class="vform"><input type="text" data-v="motivo" placeholder="Motivo (opcional)" maxlength="300" aria-label="Motivo"><button type="button" class="btn" data-cal="v-can-ok">Cancelar la publicación</button><button type="button" class="btn2" data-cal="v-x">No</button></div>`;
      return `<li data-k="${esc(k)}"><button type="button" class="vnom" data-cal="v-abrir" title="Abrir la publicación${v.aqui ? '' : ' en su tablero'}"><b>${esc(X.shortLabel(v.name, v.type))}</b></button>`
        + ` <span class="vque">· ${esc(X.fmtDate(v.date))} · ${esc(EST_TXT[v.estado] || v.estado)}${v.movida ? ', movida después de programarla' : ''}${donde}</span>`
        + (v.zernio ? `<span class="vzer">${esc(v.zernio)}</span>` : '')   // D-472: what Zernio said, under it
        + (f ? form : `<div class="vacc"><button type="button" class="btn2" data-cal="v-pub">Ya se publicó</button><button type="button" class="btn2" data-cal="v-rep"${no}>Reprogramar</button><button type="button" class="btn2" data-cal="v-can">Cancelar</button></div>`) + '</li>';
    };
    const sec = ([k, t, r]) => {
      if (!A.filas[k].length) return '';
      // its web (D-418): every month of the client, a title for each (a page without months, or a single row, without one)
      // a month its web has nothing of goes under «Enviar todo», which never sends it (D-418)
      const grupo = g => g.titulo ? `<div class="avmes"><h5 class="avmh">${esc(g.titulo)}<span>· ${g.n}</span></h5><ul class="avl">${g.html}</ul></div>` : `<ul class="avl">${g.html}</ul>`;
      const web = k === 'web' && A.webGrupos ? A.webGrupos.filter(g => !g.nunca).map(grupo).join('') : null, aparte = k === 'web' && A.webGrupos ? A.webGrupos.filter(g => g.nunca).map(grupo).join('') : '';
      const cuerpo = k === 'venc' ? `<p class="cpnota">Cada cambio se deshace con ⌘Z; no toca Zernio.</p><ul class="vlist">${l.map(fila).join('')}</ul>` : web != null ? web : `<ul class="avl">${A.filas[k].join('')}</ul>`;   // D-156
      return `<section class="avsec" data-sec="${k}"><h4><span class="avtag ${r ? 'rojo' : 'ambar'}">${esc(t)}</span></h4>${cuerpo}${k === 'web' && A.webCab ? `<div class="avpie">${A.webCab}</div>` : ''}${aparte}</section>`;
    };
    return cab + `<div class="avlist">${SEC.map(sec).join('')}</div>`;
  }
  function abrirVencidas() {
    const X = I(), ep = () => M.personal && M.personal._p && M.personal._p.espWeb && M.personal._p.espWeb();   // a sporadic's page too (D-378)
    if (!X || !(X.S || (X.contCli && X.contCli()) || ep()) || !X.vencidas || X.root().classList.contains('client')) return;
    vabre = null;
    X.showDialog('venc', vencHTML(X));
  }
  function vencPintar(desdeFuera) {            // drawn again; from a redraw of the mesa, not while one of its fields is in use
    const X = I(), d = X && X.root && X.root().querySelector('.detail[data-dlg="venc"]'); if (!d || d.hidden || !(X.S || (X.contCli && X.contCli()) || (M.personal && M.personal._p && M.personal._p.espWeb && M.personal._p.espWeb()))) return;
    if (desdeFuera && d.contains(document.activeElement) && document.activeElement.matches('input')) return;
    const c = d.querySelector('.card'); if (!c) return;
    const h = vencHTML(X); if (c._h === h) return;
    const dentro = c.contains(document.activeElement);
    c.innerHTML = h; c._h = h;
    const i = c.querySelector('.vform input[data-v="motivo"], .vform input[data-v="dia"]'); if (i && !desdeFuera) i.focus();
    else if (dentro && !c.contains(document.activeElement)) { const x = c.querySelector('.x'); if (x) x.focus(); }   // the focus stays in it: on the × (D-155)
  }
  async function enVenc(b) {
    const X = I(), S = X && X.S, li = b.closest('li[data-k]'), a = b.dataset.cal;
    if (a === 'av-ses') { const id = b.dataset.id; X.closeDetail(); if (id && M.personal && M.personal._p) M.personal._p.abrirCard(id); return; }   // a sporadic client's session (D-378)
    if (a === 'av-abrir') {                    // a notice opens its post (D-372); one of another month of the client, in its board (D-418)
      const id = b.dataset.slot, key = b.dataset.key; X.closeDetail();
      if (key && (!X.S || X.S.key !== key)) { const r = await irOpen(key, { mes: b.dataset.mes || undefined }); if (r === 'no existe' || (r && r.error)) { I().toast('No se pudo abrir su tablero.'); return; } }
      const Y = I(); if (id && Y.slot && Y.slot(id)) Y.openDetail(id, 0); return;
    }
    if (!S) { if (X) X.closeDetail(); return; }
    const v = li && X.vencidas().find(x => vk(x) === li.dataset.k);
    if (a === 'v-x') { vabre = null; vencPintar(); return; }
    if (!v) { vencPintar(); return; }
    if (a === 'v-abrir' || (a === 'v-rep' && !v.aqui)) {   // one of another board opens in its board
      X.closeDetail();
      if (!v.aqui) { const r = await irOpen(v.key, { mes: v.mes }); if (r === 'no existe' || (r && r.error)) { I().toast('No se pudo abrir su tablero.'); return; } }
      const Y = I(); if (Y && Y.slot(v.id)) Y.openDetail(v.id, 0);
      return;
    }
    if (X.locked) { const m = 'La mesa está abierta en otra pestaña: aquí no se cambia nada.'; if (X.avisoTurno) X.avisoTurno(m); else X.toast(m); return; }
    const nom = `«${X.shortLabel(v.name, v.type)}»`;
    if (a === 'v-pub') {
      const r = v.aqui ? (I().estadoPoner || M.setEstado)(v.id, 'publicado') : X.fueraEstado(v.key, v.id, { v: 'publicado' });
      if ((Array.isArray(r) && r[0] && r[0].error) || (typeof r === 'string' && r)) { X.toast('No se pudo: ' + (Array.isArray(r) ? r[0].error : r) + '.'); return; }
      X.toast(`${nom} pasa a Publicado. ⌘Z lo deshace.`, { key: 'venc-accion', ms: 6000 });
    } else if (a === 'v-rep' || a === 'v-can') { vabre = { k: vk(v), que: a === 'v-rep' ? 'rep' : 'can' }; vencPintar(); return; }
    else if (a === 'v-can-ok') {
      const mot = String((li.querySelector('input[data-v="motivo"]') || {}).value || '').trim();
      const r = v.aqui ? (I().estadoPoner || M.setEstado)(v.id, 'cancelado', mot ? { motivo: mot } : {}) : X.fueraEstado(v.key, v.id, mot ? { v: 'cancelado', motivo: mot } : { v: 'cancelado' });
      if ((Array.isArray(r) && r[0] && r[0].error) || (typeof r === 'string' && r)) { X.toast('No se pudo: ' + (Array.isArray(r) ? r[0].error : r) + '.'); return; }
      vabre = null;
      X.toast(`${nom} se cancela${mot ? ': ' + mot : ''}. ⌘Z lo deshace.`, { key: 'venc-accion', ms: 6000 });
    } else if (a === 'v-rep-ok') {
      const s = X.slot(v.id), dia = (li.querySelector('input[data-v="dia"]') || {}).value, hora = (li.querySelector('input[data-v="hora"]') || {}).value;
      if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(dia || '')) { X.toast('Elige un día.'); return; }
      const iso = hora ? X.madridISO(dia, hora) : dia, ya = X.ahora();
      if (hora ? Date.parse(iso) <= ya : dia <= X.hoy()) { X.toast(hora ? 'Elige un día y una hora por delante.' : 'Elige un día por delante.'); return; }
      const r = X.setDate(v.id, iso);
      if (r !== true) { if (r !== 'fuera de la mesa' && r !== 'publicada') X.toast('No se pudo: ' + r + '.'); return; }   // the mesa's setDate says why
      vabre = null;
      X.toast(`${nom} pasa al ${X.fmtDate(iso)}. ⌘Z lo deshace.`, { key: 'venc-accion', ms: 6000 });
    }
    vencPintar();
  }
  function onKey(e) {                          // Enter in a field of the vencidas' window: its button; Esc: closes the form
    if (mv && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (mv.on) end(null); else mv = null; return; }   // a move under way: cancelled, nothing else (D-373)
    const t = e.target; if (!t || !t.matches) return;
    if (t.matches('#mesa .cal .vcp-tab') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {   // the vista cliente's tabs, as a tab list (D-230)
      const ts = [...t.parentNode.querySelectorAll('.vcp-tab')].filter(x => x.getClientRects().length), i = ts.indexOf(t), k = e.key, n = k === 'Home' ? 0 : k === 'End' ? ts.length - 1 : (i + (k === 'ArrowRight' ? 1 : -1) + ts.length) % ts.length;
      e.preventDefault(); if (!ts[n] || ts[n] === t) return;
      if (t.matches('.kvt') && t.closest('.cal.fold')) { ts[n].focus(); return; }   // Kevin's, folded: the arrows only move along its bar; Enter or a click opens it (D-628)
      ts[n].click(); return;
    }
    if (!t.matches('#mesa .detail[data-dlg="venc"] .vform input')) return;
    if (e.key === 'Enter') { e.preventDefault(); const b = t.closest('.vform').querySelector('[data-cal="v-rep-ok"], [data-cal="v-can-ok"]'); if (b) b.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); vabre = null; vencPintar(); }
  }

  // ---------- moving to another day (its time stays) ----------
  // A post (its time stays; never to the past nor outside its board, D-103), and since D-373 a session, a meeting or a delivery in
  // the board's calendar and the «Solo contenido» page's, and a task or a session in Semana and Mes of the personal page (its days
  // carry data-day): any day in sight, the past too; a session of several days, whole. Since D-412 also a row of the
  // page's Lista, to one of its groups (their data-dz; the page draws the empty ones while it lasts and says what it does). Pointer
  // events (the mesa keeps HTML drag and drop for photos from the computer); a press that doesn't move is a click; Esc cancels;
  // let go elsewhere, nothing.
  let mv = null, later = false, noClick = 0, scr = 0;
  const CAL_D = '#mesa .side > .cal .cday[data-day]', PP_D = '#mesa .pp-sd[data-day], #mesa .pp-md[data-day], #mesa .pt-v .pp-sin[data-dz]';   // of the window of Tareas (D-940): its days and its «Sin fecha»
  const PP_Z = '#mesa .pp-tareas [data-dz]';
  // the day of a bar under the pointer (D-635): it lies over its days, it is in none of them; of its own days, the column at x
  const diaBarra = (b, x) => { const ds = (b.dataset.dias || '').split(','), g = b.parentElement; let mej = ds[0], dm = Infinity;
    for (const d of ds) { const c = g && g.querySelector(`:scope > [data-day="${cssq(d)}"]`); if (!c) continue; const r = c.getBoundingClientRect(), k = x < r.left ? r.left - x : x > r.right ? x - r.right : 0; if (k < dm) { dm = k; mej = d; } }
    return mej; };
  // over its own row, nowhere: a press that moves a little never turns a note left in «Sin fecha» into a task there (D-761)
  // (nor less than 16 px from where it was taken: the empty groups drawn then may push the row from under the pointer)
  const enSuFila = (x, y, m) => { if (m && m.lista && Math.hypot(x - m.x, y - m.y) < 16) return true; const f = m && m.lista && m.on && I().root().querySelector(m.sel), r = f && f.getBoundingClientRect(); return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
  const dayUnder = (x, y, m) => { if (enSuFila(x, y, m)) return null; const el = document.elementFromPoint(x, y); const d = el && el.closest ? el.closest(m && m.lista ? PP_Z : m && m.pp ? PP_D : CAL_D) : null;
    return d && m && m.k === 'tk' && d.dataset.dz && !(m.desde && M.personal.arrastre.vale(m.id, d.dataset.dz)) ? null : d; };   // «Sin fecha» takes what comes from a day; a session, never (D-940)
  function onDown(e) {
    if (e.button !== 0 || e.pointerType === 'touch' || mv) return;
    const X = I(), t = e.target && e.target.closest ? e.target : null; if (!t || !X || X.locked || X.root().classList.contains('client') || t.closest('.cal[data-vc]')) return;   // nothing moves in its «Vista cliente» (D-378)
    const ch = t.closest('#mesa .side > .cal .chip[data-slot], #mesa .side > .cal .chip[data-ses], #mesa .side > .cal .chip[data-ent], #mesa .side > .cal .chip[data-tk], #mesa .pp-fi:is([data-tid], [data-nid]), #mesa .pp-mt[data-tid], #mesa .pp-tareas .pp-tv .pp-tk.pp-tg:is([data-tid], [data-nid])');
    if (!ch || ch.classList.contains('cx') || (t !== ch && t.closest('input, button, a') !== ch.closest('input, button, a'))) return;   // its checkbox or its photo: their own click
    const dia = ch.closest('[data-day]'), b = { el: ch, x: e.clientX, y: e.clientY, on: false, over: null, desde: ch.dataset.dias ? diaBarra(ch, e.clientX) : dia && dia.dataset.day, esp: espSec(ch.closest('.cal')) };   // esp: in a sporadic client's page (D-377); a bar, by the day under the pointer (D-635)
    if (ch.matches('.pp-tk')) {                // a row of the Lista (D-412), or a note left in its «Sin fecha» (D-761)
      const id = ch.dataset.tid || ch.dataset.nid; if (!M.personal || !M.personal.arrastre || !id) return;
      mv = { ...b, k: 'lista', pp: true, lista: true, id, sel: `.pp-tareas .pp-tv .pp-tk[data-${ch.dataset.tid ? 'tid' : 'nid'}="${cssq(id)}"]` }; return;
    }
    if (!b.desde && !ch.closest('.pp-sin')) return;   // of a day, or of «Sin fecha» of the window of Tareas (D-940)
    if (ch.dataset.slot) { const s = X.S && X.S.slots.find(x => x.id === ch.dataset.slot); mv = { ...b, k: 'slot', id: ch.dataset.slot, sel: `.side > .cal .chip[data-slot="${cssq(ch.dataset.slot)}"]`, pub: !!s && X.estadoDe(s) === 'publicado' }; }   // a published one never lands (D-103)
    else if (!M.personal || !M.personal.mover) return;
    else if (ch.dataset.ses) mv = { ...b, k: 'ses', id: ch.dataset.ses, sel: `.side > .cal .chip[data-ses="${cssq(ch.dataset.ses)}"]` };
    else if (ch.dataset.ent) mv = { ...b, k: 'ent', id: ch.dataset.ent, sel: `.side > .cal .chip[data-ent="${cssq(ch.dataset.ent)}"]` };
    else if (ch.dataset.tk) mv = { ...b, k: 'tkc', id: ch.dataset.tk, sel: `.side > .cal .chip[data-tk="${cssq(ch.dataset.tk)}"]` };   // a client's task (D-586)
    else { const nid = ch.dataset.nid, id = ch.dataset.tid || nid; mv = { ...b, k: 'tk', pp: true, id, sel: `.pt-v [data-${nid ? 'nid' : 'tid'}="${cssq(id)}"]` }; }
  }
  function begin() {
    const root = I().root();
    if (!mv.el.isConnected) mv.el = root.querySelector(mv.sel);   // drawn again while pressed
    if (!mv.el) { mv = null; return false; }
    const r = mv.el.getBoundingClientRect(), g = mv.el.cloneNode(true);
    mv.dx = mv.x - r.left; mv.dy = mv.y - r.top; mv.on = true;
    g.classList.remove('calhi'); g.classList.add('cghost'); g.removeAttribute('data-tid'); g.removeAttribute('data-nid'); g.style.width = r.width + 'px';
    if (mv.lista) {                            // a row of «Sin fecha» keeps its columns out of its column, and what it hides there
      const cs = getComputedStyle(mv.el); if (cs.display === 'grid') { const t = cs.gridTemplateColumns.split(' '); t[t.length - 1] = 'minmax(0,1fr)'; g.style.gridTemplateColumns = t.join(' '); }   // its text's track fits the copy (480 px at most, round 2)
      [...mv.el.children].forEach((c, i) => { if (g.children[i] && getComputedStyle(c).display === 'none') g.children[i].style.display = 'none'; });
    }
    root.append(g); mv.ghost = g;
    if (mv.lista) {                            // the empty groups drawn: the row, as drawn again, stays under the pointer (the page scrolls by what they pushed it)
      mv.dx = Math.min(mv.dx, 440);            // its copy is 480 px at most (personal.js): never far from the pointer
      const y0 = mv.el.getBoundingClientRect().top, pg = mv.el.closest('.pp');
      M.personal.arrastre.zonas(mv.id); mv.el = root.querySelector(mv.sel) || mv.el;
      if (pg && mv.el.isConnected) { const s0 = pg.scrollTop; pg.scrollTop += mv.el.getBoundingClientRect().top - y0; mv.dS = pg.scrollTop - s0; mv.pg = pg; }
    }
    else if (mv.k === 'tk') M.personal.arrastre.zonas(mv.id, true);   // a drawing that comes meanwhile waits
    mv.el.classList.add('cmoving'); root.classList.add('calmv');
    if (mv.el.dataset.dias) root.querySelectorAll(mv.sel).forEach(x => x.classList.add('cmoving'));   // a bar: all its pieces (D-635)
    const sel = getSelection(), ae = document.activeElement;   // the text the press itself began to select goes (D-412)
    if (sel && sel.rangeCount && !sel.isCollapsed && root.contains(sel.anchorNode) && !(ae && ae.matches && ae.matches('input, textarea, [contenteditable]'))) sel.removeAllRanges();
    return true;
  }
  const SOLTAR = m => m.pp ? 'pp-dropd' : 'cover';
  function over(day) {
    if (mv.over === day) return;
    if (mv.over) mv.over.classList.remove('cover', 'cno', 'pp-dropd');
    mv.over = day; if (!day) return;
    // a post, only where it lands: never the past, nor a day outside its board or of its previous cycle (it would be refused)
    if (mv.lista) { if (M.personal.arrastre.vale(mv.id, day.dataset.dz)) day.classList.add('pp-dropd'); return; }   // its own group, «Se ha pasado» or a session to «Sin fecha»: not marked (D-412)
    const no = mv.k === 'slot' && (mv.pub || day.dataset.day < I().hoy() || day.classList.contains('off') || day.classList.contains('prevc'));
    day.classList.add(no ? 'cno' : SOLTAR(mv));
  }
  function scrollNear(y) {                     // near the top or bottom edge of the month, it scrolls
    cancelAnimationFrame(scr);
    if (mv && mv.pp && mv.k !== 'tk') return;
    const b = I().root().querySelector(mv && mv.pp ? '.pt-v[data-t="tareas"] .pt-vb' : '.side > .cal .calbody'); if (!b) return;
    const r = b.getBoundingClientRect(), v = y < r.top + 28 ? -8 : y > r.bottom - 28 ? 8 : 0; if (!v) return;
    const step = () => { b.scrollTop += v; scr = requestAnimationFrame(step); }; scr = requestAnimationFrame(step);
  }
  function onMove(e) {
    if (!mv) return;
    if (!mv.on && (Math.hypot(e.clientX - mv.x, e.clientY - mv.y) < 5 || !begin())) return;
    if (!e.buttons) { end(null); return; }     // let go out of the window: nothing (lesson A55-23)
    mv.ghost.style.transform = `translate(${e.clientX - mv.dx}px,${e.clientY - mv.dy}px)`;
    over(dayUnder(e.clientX, e.clientY, mv)); scrollNear(e.clientY);
    e.preventDefault();
  }
  function end(e) {
    const m = mv; mv = null; cancelAnimationFrame(scr);
    if (!m || !m.on) return;
    const day = e && e.type === 'pointerup' ? dayUnder(e.clientX, e.clientY, m) : null;   // only where it is let go: outside a day, nothing
    if (m.over) m.over.classList.remove('cover', 'cno', 'pp-dropd');
    m.ghost.remove(); m.el.classList.remove('cmoving'); I().root().classList.remove('calmv');
    if (m.el.dataset.dias) I().root().querySelectorAll(m.sel).forEach(x => x.classList.remove('cmoving'));
    noClick = Date.now();
    if (m.lista) {                             // the empty groups go; then what it does, where it was let go (D-412)
      const dz = day && day.dataset.dz, pt = e ? { x: e.clientX, y: e.clientY } : null;
      const y1 = m.pg ? m.pg.scrollTop : 0;    // taken before the empty groups go (the browser clamps it when they do, round 2)
      M.personal.arrastre.zonas(null); const el = I().root().querySelector(m.sel); if (el) el.classList.remove('cmoving');
      if (m.dS && m.pg) m.pg.scrollTop = y1 - m.dS;   // back to where it was, without the empty groups
      if (dz) M.personal.arrastre.soltar(m.id, dz, pt);
    } else { if (m.k === 'tk') M.personal.arrastre.zonas(null); if (day) soltar(m, day.dataset.day, day); }
    if (later) { later = false; render(); }
  }
  async function soltar(m, day, el) {
    if (m.k === 'slot') { drop(m.id, day); return; }
    const X = I(), S0 = X && X.S, cli = m.pp || m.esp ? null : S0 ? S0.client : X && X.contCli ? X.contCli() : null;   // taken before the await (A55-14); on the personal page, its own ⌘Z
    const r = m.k === 'ent' ? await M.personal.moverEnt(m.id, day, cli) : m.k === 'tk' && !(m.desde && day) ? await M.personal.arrastre.poner(m.id, day || '') : await M.personal.mover(m.id, day, m.desde, cli);
    if (!r) return;
    if (M.web && M.web.tocado) M.web.tocado();   // one the client sees counts as a change not sent to its web
    // a session that no longer shows in the board's calendar (only its days, D-219) says so
    if (m.pp && el && el.classList.contains('fuera')) X.toast(`«${r.txt || 'La tarea'}» pasa al ${X.fmtDate(r.fecha)}: ya no se ve en este mes. ⌘Z la devuelve.`, { ms: 6000 });   // a day of another month in Mes shows nothing
    if (m.k === 'tkc' && !m.esp && X && X.S && S0 && X.S.key === S0.key) { const sp = span(X), fin = r.fin && r.fin.fecha > r.fecha ? r.fin.fecha : r.fecha; if (fin < sp.lo || r.fecha > sp.hi) X.toast(`«${r.txt || 'La tarea'}» pasa al ${X.fmtDate(r.fecha)}: ya no se ve en este calendario. ⌘Z la devuelve.`, { ms: 6000 }); }   // D-586; one of several days, by all its days (D-590)
    if (m.k === 'ses' && !m.esp && X && X.S && S0 && X.S.key === S0.key) { const sp = span(X), fin = r.fin && r.fin.fecha > r.fecha ? r.fin.fecha : r.fecha; if (fin < sp.lo || r.fecha > sp.hi) X.toast(`«${r.txt || 'La sesión'}» pasa al ${X.fmtDate(r.fecha)}: ya no se ve en este calendario. ⌘Z la devuelve.`, { ms: 6000 }); }
  }
  function drop(id, day) {
    const X = I(), s = X && X.S && X.S.slots.find(x => x.id === id); if (!s || X.localDay(s.date) === day) return;
    if (X.estadoDe(s) === 'publicado') { X.toast('Ya está publicada: no se mueve.', { key: 'mover-publicada' }); return; }
    if (day < X.hoy()) { X.toast('Ese día ya ha pasado: la publicación no se ha movido.'); return; }
    X.setDate(id, X.dOnly(s.date) ? day : X.madridISO(day, X.localTime(s.date)));   // the mesa's own move (says if it falls outside the board)
  }
  const onCancel = () => end(null);

  // ---------- styles (inside #mesa, with its fonts, radii and greys) ----------
  const CSS = `
#mesa .side>.cal{flex:var(--cal-g,1) 1 0;min-height:0;display:flex;flex-direction:column;border-top:1px solid var(--line);background:var(--panel)}
#mesa .side>.cal.fold{flex:none}
#mesa .side>.cal.fold .cleg,#mesa .side>.cal.fold .calbody,#mesa .side>.cal.fold .cnav{display:none}
#mesa .calhead{flex:none;display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;padding:6px 10px 4px 6px;font-size:12px;color:var(--mute)}
#mesa .side>.cal.fold .calhead{padding:4px 10px 4px 6px}
#mesa .cfold{display:inline-flex;align-items:center;gap:5px;border:0;background:none;padding:3px 8px 3px 6px;border-radius:var(--r-pill);color:var(--ink);font:inherit;transition:background var(--d1) ease-out}
#mesa .cfold:hover{background:var(--bg-2)}#mesa .cfold b{font-size:17px;font-weight:800;letter-spacing:-.025em}
#mesa .cfold svg{width:14px;height:14px;transition:transform var(--d-m) var(--ease-m)}#mesa .cal.fold .cfold svg{transform:rotate(-90deg)}
#mesa .side>.cal.fold.cal-anim .cleg{display:flex}#mesa .side>.cal.fold.cal-anim .calbody{display:block}#mesa .side>.cal.fold.cal-anim .cnav{display:inline-flex}
#mesa .side>.cal.fold.cal-anim .cleg,#mesa .side>.cal.fold.cal-anim .calbody,#mesa .side>.cal.fold.cal-anim .cnav{animation:cal-fuera var(--d-m) var(--ease-m) forwards}
#mesa .side>.cal.cal-anim:not(.fold) .cleg,#mesa .side>.cal.cal-anim:not(.fold) .calbody,#mesa .side>.cal.cal-anim:not(.fold) .cnav{animation:cal-dentro var(--d-m) var(--ease-m)}
#mesa .side>.cal.fold.cal-anim .cfold svg{animation:cal-ch-f var(--d-m) var(--ease-m)}#mesa .side>.cal.cal-anim:not(.fold) .cfold svg{animation:cal-ch-a var(--d-m) var(--ease-m)}
@keyframes cal-fuera{to{opacity:0}}@keyframes cal-dentro{from{opacity:0}}@keyframes cal-ch-f{from{transform:none}}@keyframes cal-ch-a{from{transform:rotate(-90deg)}}
@media (prefers-reduced-motion:reduce){#mesa .side>.cal.cal-fade .cleg,#mesa .side>.cal.cal-fade .calbody{animation:cal-dentro .15s linear !important}}
#mesa .cnav{margin-left:auto;display:inline-flex;align-items:center;gap:2px;color:var(--ink)}
#mesa .cnav button{position:relative;border:0;background:none;width:var(--cx-nav);height:var(--cx-nav);padding:0;border-radius:var(--r-pill);font-size:0;color:var(--ink);cursor:pointer;transition:background var(--d1) ease-out}
#mesa .cnav button::before{content:'';position:absolute;inset:0;margin:auto;width:16px;height:16px;background:currentColor;-webkit-mask:var(--i-chev) center/contain no-repeat;mask:var(--i-chev) center/contain no-repeat;transform:rotate(90deg)}#mesa .cnav button[data-cal="next"]::before{transform:rotate(-90deg)}
#mesa .cnav button:hover:not(:disabled){background:var(--cx-hov)}#mesa .cnav button:disabled{color:var(--faint);cursor:default}
#mesa .cprov{margin:0 6px 0 -2px;padding:2px 8px;border-radius:var(--r-pill);background:var(--bg-2);color:var(--ink-2);font-size:12px;font-weight:400;white-space:nowrap;cursor:default;-webkit-user-select:none;user-select:none}
#mesa .cmes{min-width:124px;text-align:center;font-size:var(--cx-tit-fs);font-weight:var(--cx-tit-fw);letter-spacing:var(--cx-tit-ls);-webkit-user-select:none;user-select:none}
#mesa .cleg{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:3px 2px;padding:0 10px 6px;font-size:10.5px;color:var(--mute)}
#mesa .cleg span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
#mesa .cpaso{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;border:1px solid transparent;border-radius:999px;padding:1px 7px;background:none;font:inherit;font-size:10.5px;line-height:15px;color:var(--ink)}
#mesa button.cpaso{cursor:pointer;transition:background var(--d1) ease-out,border-color var(--d1) ease-out}#mesa button.cpaso:hover{background:var(--bg-2)}
#mesa button.cpaso:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .cpaso.act{background:var(--ink);border-color:var(--ink);color:var(--on-ink);font-weight:400}
#mesa .cpaso.act .e-programado,#mesa .cpaso.act .e-publicado{color:var(--ok-on-ink)}
#mesa .cpaso.sig{border-color:var(--faint)}#mesa .cpaso.sig:hover{background:var(--bg);border-color:var(--line-strong);color:var(--ink)}
#mesa .cpaso.fut{color:var(--faint)}#mesa .cpaso.fut .edot,#mesa .cpaso.fut .eico{opacity:.5}
#mesa .cpaso.ro{color:var(--mute)}
#mesa .cavw{display:contents}#mesa .bar .cavw{display:inline-flex;align-items:center}   /* a client of «Solo contenido»: in its bar, after the spacer (D-372) */
#mesa .cvenc{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:24px;border:0;border-radius:var(--r-pill);padding:3px 10px 3px 9px;font:inherit;font-size:12px;font-weight:600;line-height:1;cursor:pointer;white-space:nowrap;text-decoration:none;background:var(--chg-soft);color:var(--chg)}#mesa .cvenc::after{content:'';position:absolute;inset:-6px -4px}   /* the one indicator (D-372) */
#mesa .cvenc.rojo{background:var(--red-soft);color:var(--red)}#mesa .cvenc:hover{box-shadow:inset 0 0 0 1px currentColor;transition:box-shadow var(--d1) var(--ease)}#mesa .cvenc:focus-visible{outline:2px solid var(--focus);outline-offset:2px}   /* the transition only in the state on (A49-10) */
#mesa .cvenc .cdot{width:6px;height:6px;border-radius:50%;background:currentColor}
@media (prefers-reduced-motion:reduce){#mesa .cvenc:hover{transition:none}}
#mesa .avlist{margin-top:6px;max-height:min(64vh,560px);overflow:auto}#mesa .avsec + .avsec{margin-top:16px}
#mesa .avsec h4{display:flex;align-items:center;gap:8px;margin:0 0 2px;font-size:12px;font-weight:800}#mesa .avsec h4 > :not(.avtag){margin-left:auto}
#mesa .avtag{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:800}#mesa .avtag::before{content:'';flex:none;width:7px;height:7px;border-radius:50%;background:currentColor}#mesa .avtag.rojo{color:var(--red)}#mesa .avtag.ambar{color:var(--chg)}   /* a dot of colour and the text, as the indicator's: never mistaken for a button (Kevin, 26/11/2026) */
#mesa .avsec .vlist{max-height:none;overflow:visible;margin-top:2px}#mesa .avsec .cpnota{margin:6px 0 0}
#mesa .avl li:has(> .avtx){display:flex;align-items:center;justify-content:space-between;gap:10px}#mesa .avl li > .btn2{flex:none;font-size:12px;min-height:28px;padding:0 12px}
#mesa .avmes + .avmes,#mesa .avl + .avmes,#mesa .avmes + .avl{margin-top:2px}#mesa .avpie + .avl,#mesa .avpie + .avmes{margin-top:14px}#mesa .avmh{display:flex;align-items:baseline;gap:5px;margin:0;padding:6px 0 2px;font-size:12px;font-weight:800;color:var(--ink)}#mesa .avmh span{font-weight:400;color:var(--mute)}   /* its web by month (D-418) */
#mesa .avpie{display:flex;justify-content:flex-end;align-items:center;gap:10px;margin-top:8px;font-size:12px;color:var(--mute)}   /* «Enviar» and its progress, under its rows (D-372) */
#mesa .chip.venc{box-shadow:inset 0 0 0 1.5px var(--red)}#mesa .chip.venc .ct{color:var(--red);font-weight:600}
#mesa .vlist{list-style:none;margin:8px 0 0;padding:0;max-height:min(60vh,520px);overflow:auto}
#mesa .vlist li,#mesa .avl li{padding:10px 0;border-top:1px solid var(--line2)}#mesa .avl{list-style:none;margin:2px 0 0;padding:0}
#mesa :is(.vlist,.avl) .vnom{border:0;background:none;padding:0;font:inherit;color:var(--ink);cursor:pointer}#mesa :is(.vlist,.avl) .vnom:hover b{text-decoration:underline}#mesa :is(.vlist,.avl) :is(.vnom b,li>b),#mesa .avl .avtx b{font-weight:400}#mesa .avl .avtx b{color:var(--ink)}
#mesa :is(.vlist,.avl) .vque{font-size:12px;color:var(--mute)}#mesa .vlist .vzer{display:block;margin-top:2px;font-size:12px;color:var(--red)}#mesa .vlist .votro{color:var(--ink)}
#mesa .vacc,#mesa .vform{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px}#mesa .vacc button,#mesa .vform button{font-size:12px;min-height:28px;padding:0 12px}#mesa .vform button{min-height:32px}
#mesa .vacc button[disabled]{opacity:.4;cursor:default}
#mesa .vform input{font:inherit;font-size:12px;min-height:32px;padding:0 8px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--panel-2);color:var(--ink);transition:border-color var(--d1) ease-out,box-shadow var(--d1) ease-out}#mesa .vform input:focus{outline:0;border-color:var(--ink);box-shadow:0 0 0 3px var(--ring)}#mesa .vform input[type=text]{flex:1;min-width:160px}
#mesa .cleg .csep{position:relative;display:inline-block;width:10px;height:10px;vertical-align:middle;color:var(--faint);font-size:0}#mesa .cleg .csep::before{content:'';position:absolute;inset:0;background:currentColor;-webkit-mask:var(--i-chev-r) center/contain no-repeat;mask:var(--i-chev-r) center/contain no-repeat}
#mesa .cleg .cextra{gap:8px;margin-left:auto;padding-left:8px;color:var(--mute)}   /* text that is read (D-231) */
#mesa .detail .cplist{max-height:30vh}#mesa .detail .cplist li span.cpb{color:var(--red)}
#mesa .detail .cpnota{font-size:12px}
#mesa .detail .cprv>p{margin:0 0 10px;color:var(--mute);font-size:12.5px}#mesa .detail .cprv>p.xwhat{color:var(--ink);font-size:13px}
#mesa .detail .xwhat .cpn{color:var(--mute);font-size:12.5px}
#mesa .calbody{flex:1;min-height:0;overflow:auto;padding:0 10px 10px}
/* the month goes on below (D-612): while there is more under the bottom edge, a thin fade into the panel says so; it takes no room
   (its own height given back with its margin) nor clicks, and goes at the end. Sticky to the body's visible bottom edge */
#mesa .calbody::after{content:'';display:block;position:sticky;bottom:-10px;height:22px;margin:-22px 0 0;border-radius:0 0 3px 3px;background:linear-gradient(to bottom,transparent,var(--panel));pointer-events:none;opacity:0;transition:opacity var(--d2) var(--ease)}#mesa .calbody.cb-sigue::after{opacity:1}
#mesa .cgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:var(--cx-gap);min-height:100%}
#mesa .cdow{padding:3px 6px;font-size:10.5px;font-weight:400;color:var(--cx-wk-c)}
#mesa .cday{position:relative;min-width:0;display:flex;flex-direction:column;gap:2px;padding:2px 3px 4px;border-radius:var(--cx-r);background:var(--cx-casilla)}
#mesa .cday.off,#mesa .cday.prevc,#mesa .cday.otromes{background:none}
#mesa .cday.out .dn,#mesa .cday.off .dn,#mesa .cday.prevc .dn,#mesa .cday.otromes .dn{color:var(--cx-otro)}
#mesa .cday.today{box-shadow:var(--cx-hoy)}
#mesa .dh{display:flex;align-items:center;justify-content:space-between;gap:4px;min-height:18px;padding:0 1px}
#mesa .dn{font-size:11px;font-weight:400;font-variant-numeric:tabular-nums;color:var(--ink);line-height:18px;padding:0 4px;white-space:nowrap}
#mesa .cday.today .dn{font-weight:600}
#mesa .dmany{font-size:10.5px;line-height:15px;padding:0 6px;border-radius:var(--r-pill);background:var(--chg-soft);color:var(--chg)}
#mesa .chip{display:flex;align-items:center;flex-wrap:wrap;column-gap:4px;width:100%;min-width:0;border:0;border-radius:var(--r-xs);padding:2px 6px;text-align:left;font:inherit;font-size:11px;line-height:15px;cursor:pointer;--cb:var(--ty-trial);--ci:var(--ty-trial-ink);color:var(--ci);background:var(--cb);transition:filter var(--d1) ease-out,background-color var(--d1) ease-out,color var(--d1) ease-out}
#mesa .chip .cl{flex:1 1 auto;min-width:0;max-width:100%;display:flex;align-items:center;gap:4px}
#mesa .chip .cn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:400}
#mesa .chip .ct{flex:none;font-size:10.5px;opacity:.75}
#mesa .chip.ty-reel{--cb:var(--ty-reel);--ci:var(--ty-reel-ink)}
#mesa .chip.ty-collab{--cb:var(--ty-collab);--ci:var(--ty-collab-ink)}
#mesa .chip.ty-foto{--cb:var(--ty-foto);--ci:var(--ty-foto-ink)}
#mesa .chip.ty-carr{--cb:var(--ty-carr);--ci:var(--ty-carr-ink)}
#mesa .chip.ty-trial{--cb:var(--ty-trial);--ci:var(--ty-trial-ink)}
#mesa .chip.ty-tk{--cb:var(--panel-2);--ci:var(--ink);box-shadow:var(--shadow-xs)}#mesa .chip.ty-tk .cl{flex:1 1 4.5em}#mesa .chip.ty-tk .ct{margin-left:auto}#mesa .chip.ty-tk.hoy{--cb:var(--chg-soft)}#mesa .chip.ty-tk.venc{--cb:var(--red-soft);--ci:var(--red)}#mesa .chip.ty-tk.venc .ct{opacity:1}   /* a client's task: the chip of Mes in Tareas, its marks (D-300, D-586) */
#mesa .chip.ty-ses{--cb:var(--ty-ses);--ci:var(--ty-ses-ink)}#mesa .chip.ty-ses .cl{flex:1 1 4.5em}#mesa .chip.ty-ses .ct{margin-left:auto}   /* one line, its name left and its time right, as a post; in a narrow column its time goes under, before the name is cut to a few letters (D-373) */
#mesa .side>.cal .chip[data-ses]:hover,#mesa .side>.cal .chip[data-ent]:hover,#mesa .side>.cal .chip[data-tk]:hover{box-shadow:0 0 0 2px var(--ink)}
#mesa .chip.ty-ent{--cb:var(--acc-soft);--ci:var(--acc-ink)}#mesa .chip.ty-ent.entregada{--cb:var(--ok-soft);--ci:var(--ok)}#mesa .chip.ty-ent.pasada{--cb:var(--red-soft);--ci:var(--red)}
#mesa .chip .cent{flex:none;width:11px;height:11px;margin-right:3px}
#mesa .side>.cal.cont .calhead .ctit{font-size:17px;font-weight:800;letter-spacing:-.025em;color:var(--ink)}#mesa .chip.sigue-i{border-top-left-radius:0;border-bottom-left-radius:0}#mesa .chip.sigue-d{border-top-right-radius:0;border-bottom-right-radius:0}#mesa .chip .cses{flex:none;width:11px;height:11px}
/* something of several days, one bar over its days in its own lane (D-632, D-633): each lane's room kept in every day of its week
   (.ccar, under its number), the bar laid over it from the grid's own place: the day's padding (2), its number's line (18) and the
   gap (2); 19 px each, 2 apart. Over days of another month of the board only, muted as their chips (D-153) */
#mesa .cgrid{position:relative}#mesa .ccar{flex:none;height:calc(var(--cn) * 21px - 2px)}
#mesa .chip.cbar{position:absolute;top:calc(22px + var(--cr) * 21px);left:3px;right:3px;width:auto;height:19px;flex-wrap:nowrap}#mesa .chip.cbar .cl{flex:1 1 auto}
#mesa .chip.cbar.sigue-i{left:0;padding-left:9px}#mesa .chip.cbar.sigue-d{right:0;padding-right:9px}
#mesa:not(.client) .cal:not([data-vc]) .cday.today::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:var(--cx-hoy);pointer-events:none;z-index:1}   /* only in Kevin's view, where bars cross it: the «Vista cliente» draws it as before */
#mesa:not(.client) .cal:not([data-vc]) .cday.today:is(.cover,.cno)::after{display:none}#mesa .calbody::after{z-index:2}   /* letting go on today, its own ring; the fade at the bottom over today's ring */
#mesa .chip.cbar.cb-otro:not(:hover):not(:focus-visible){background:color-mix(in srgb,var(--cb) 45%,transparent);color:color-mix(in srgb,var(--ci) 55%,transparent)}
#mesa .cday.otromes .chip:not(.cx):not(.past):not(:hover):not(:focus-visible):not(.calhi){background:color-mix(in srgb,var(--cb) 45%,transparent);color:color-mix(in srgb,var(--ci) 55%,transparent)}
#mesa .chip.past{background:var(--ty-past);color:var(--faint);cursor:pointer}
#mesa .chip.cx{background:var(--ty-past);color:var(--faint)}#mesa .chip.cx .cn{text-decoration:line-through}
#mesa .chip:hover{filter:brightness(.97)}
#mesa .chip .cmk{display:inline-flex;flex:none;width:9px;height:9px;margin:0 0 0 1px}#mesa .chip .cmk svg{width:100%;height:100%}
#mesa .side>.cal{user-select:none;-webkit-user-select:none}
#mesa .chip.cmoving,#mesa .pp-fi.cmoving,#mesa .pp-mt.cmoving{opacity:.35}
#mesa.calmv .cbar,#mesa.calmv .pp-fb,#mesa.calmv .pp-mb{pointer-events:none}   /* a bar lies over its days: while something moves, the day under it is where it lands (D-635) */
#mesa .chip.cbar.cghost,#mesa .pp-fi.pp-fb.cghost,#mesa .pp-mt.pp-mb.cghost{position:fixed;left:0;top:0;right:auto}   /* over the bar's own place, whichever sheet comes last */
#mesa .cghost{position:fixed;left:0;top:0;z-index:30;pointer-events:none;box-shadow:var(--shadow-drag);opacity:.95}#mesa.calmv .cghost{box-shadow:var(--shadow-drag)}   /* over a card's own shadow too (D-373) */
#mesa.calmv,#mesa.calmv *{cursor:grabbing !important;-webkit-user-select:none !important;user-select:none !important}   /* nothing is selected while it moves (D-412) */
#mesa .cday.cover{background:var(--acc-soft);box-shadow:inset 0 0 0 2px var(--acc)}
#mesa .cday.cno{background:var(--red-soft)}#mesa.calmv .cday.cno,#mesa.calmv .cday.cno *{cursor:not-allowed !important}
#mesa .chip.calhi{box-shadow:0 0 0 2px var(--ink)}
/* D-302: the ring of a cell lives in mesa.js (also on a hole); a day of the board, under the mouse, the date calendar's hover
   background, appearing in --d1; nothing in «Vista cliente» (the pause's veil covers it) nor while something is dropped */
#mesa .side>.cal .cday[data-day]:not(.cover):not(.cno):hover{background:var(--cx-hov);transition:background-color var(--d1) var(--ease)}   /* it appears in --d1, goes at once: where something is dropped, as before; also in the vista cliente and on the page of a client of «Solo contenido» (D-313) */
@media (prefers-reduced-motion:reduce){#mesa .side>.cal .cday[data-day]:not(.cover):not(.cno):hover{transition:none}}
/* the day's window (D-390): beside its day, all its things in a column by time; the day in ink and how many under, never an eyebrow */
#mesa .dv{position:fixed;z-index:6;width:272px;max-height:min(440px,calc(100vh - 16px));display:flex;flex-direction:column;border-radius:var(--r-md);background:var(--panel-2);border:1px solid var(--line2);box-shadow:var(--shadow-lg);opacity:0;transform:scale(.97);transform-origin:top left;transition:opacity var(--d2) var(--ease),transform var(--d2) var(--ease)}
#mesa .dv.on{opacity:1;transform:none}
#mesa .dv.tras{visibility:hidden}
#mesa .dv-cab{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:12px 14px 8px}
#mesa .dv-cab h3{margin:0;font-size:14px;line-height:1.3;font-weight:800;color:var(--ink);letter-spacing:-.02em}
#mesa .dv-cab span{flex:none;font-size:12px;color:var(--mute)}
#mesa .dv-l{min-height:0;overflow:auto;display:flex;flex-direction:column;gap:2px;padding:2px 6px 8px}
#mesa .dv-f{flex:none;padding:3px;border-radius:var(--r-sm);outline:none;cursor:pointer}
#mesa .dv-f>*{pointer-events:none}
#mesa .dv-f:hover{background:var(--cx-hov)}#mesa .dv.tecl .dv-f.on{box-shadow:0 0 0 2px var(--ink)}
#mesa .dv-f:focus-visible{box-shadow:0 0 0 2px var(--focus)}
#mesa .dv-f .chip{font-size:12px;line-height:17px;padding:4px 8px;flex-wrap:nowrap;align-items:flex-start}#mesa .dv-f .chip .ct{font-size:11.5px;margin-left:auto}#mesa .dv-f .chip .cn{white-space:normal;overflow:visible;overflow-wrap:anywhere}#mesa .dv-f .chip.past{color:var(--mute)}#mesa .dv-f .pp-ck{display:none}
#mesa .dv-f .pp-fi,#mesa .dv-f .pp-mt{box-shadow:none;white-space:normal}
#mesa .dv-n[hidden],#mesa .dv-l[hidden]{display:none}
#mesa .dv.crea .dv-l{padding-bottom:4px}
#mesa .dv-cr{flex:none;display:flex;flex-direction:column;gap:6px;padding:8px 9px 10px;border-top:1px solid var(--line2)}
#mesa .dv-l[hidden]+.dv-cr{border-top:0;padding-top:0}
#mesa .dv-in{box-sizing:border-box;width:100%;height:32px;margin:0;padding:0 10px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--bg);color:var(--ink);font:400 13px var(--font);outline:0;transition:border-color var(--d1) ease-out,box-shadow var(--d1) ease-out}
#mesa .dv-in::placeholder{color:var(--mute)}#mesa .dv-in:hover{border-color:var(--line-strong)}#mesa .dv-in:focus,#mesa .dv-in:focus-visible{border-color:var(--pp-escr,var(--ink));box-shadow:none;outline:0}   /* as the field of Tareas: its thin line while written (D-213) */
#mesa .dv-in.dv-tab:focus{outline:2px solid var(--focus);outline-offset:-1px}   /* reached with Tab: the Mesa's ring, until its first key (D-614) */
#mesa .dv-bs{display:flex;flex-wrap:wrap;gap:2px;margin:0 -5px}
#mesa .dv-b{display:inline-flex;align-items:center;gap:5px;min-height:28px;padding:4px 8px 4px 5px;border:0;border-radius:var(--r-sm);background:none;color:var(--acc-ink);font:400 12.5px var(--font);cursor:pointer;white-space:nowrap}
#mesa .dv-b svg{width:15px;height:15px;flex:none;stroke-width:var(--i-trazo,1.33)}#mesa .dv-b svg path{vector-effect:non-scaling-stroke}#mesa .dv-b:hover{background:var(--acc-soft)}#mesa .dv-b:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}
#mesa .dv-b:disabled{color:var(--faint);cursor:default;background:none}
@media (prefers-reduced-motion:reduce){#mesa .dv{transition:none;transform:none}}
#mesa .ctot{grid-column:1/-1;padding:4px 6px 0;text-align:right;font-size:11px;color:var(--mute)}#mesa .ctot b{margin-left:4px;font-weight:600;color:var(--ink)}   /* the month's total, its own row (D-229) */
/* the vista cliente's structure (D-230): «Calendario» and the other tabs; the right column, 360 px */
#mesa .cal.vctabs .calhead{flex-wrap:wrap;padding:12px 14px 4px;gap:6px}
#mesa .vcp-tabs{display:flex;gap:4px;min-width:0;flex-wrap:wrap}
#mesa .vcp-tab{border:0;background:none;font:inherit;font-size:14px;padding:7px 12px;border-radius:var(--r-pill);color:var(--mute);cursor:pointer;transition:background var(--d1) ease-out,color var(--d1) ease-out}
#mesa .vcp-tab:hover:not(.on){background:var(--cx-hov);color:var(--ink)}#mesa .vcp-tab.on{background:var(--ink);color:var(--on-ink);font-weight:var(--w-on);cursor:default}
#mesa .vcp-tab:focus-visible,#mesa .vcp-panel:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
#mesa .vcp-tab:active:not(.on){transform:scale(.97)}
#mesa .vcp-tab.vcp-ir{display:inline-flex;align-items:center;gap:4px;padding-right:8px}#mesa .vcp-ir svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:var(--i-trazo);stroke-linecap:round;stroke-linejoin:round}#mesa .vcp-ir svg path{vector-effect:non-scaling-stroke}   /* its campaign: a tab that opens its page (D-393) */
#mesa .cal.vctabs .calhead .cnav{flex-basis:100%;justify-content:flex-end}
#mesa .vcp-panel{flex:1;min-height:0;overflow:auto;padding:10px 20px 20px;color:var(--ink);font-size:14px;line-height:1.5}
/* Kevin's tabs beside «Calendario» (D-628): the vista cliente's look, in the calendar's own row with its fold, its indicator and «‹ mes ›» */
#mesa .calhead.kvh{gap:6px 8px}
#mesa .cfold.kvf{padding:5px}
#mesa .kv-tabs{gap:2px}
#mesa .calhead .kvt{display:inline-flex;align-items:center;gap:6px;padding:4px 11px}
#mesa .kvt-d{width:7px;height:7px;flex:none;border-radius:50%}
#mesa .kvt.on .kvt-d{box-shadow:0 0 0 1.5px currentColor}   /* on the chosen one's pill (cream in dark) the dot keeps its edge */
#mesa .kvt-t{display:inline-flex;flex-direction:column}#mesa .kvt-t::after{content:attr(data-l);height:0;overflow:hidden;visibility:hidden;font-weight:var(--w-on);pointer-events:none}   /* the bold one's width kept: nothing moves when choosing */
#mesa .calhead.kvh>.kv-tabs{margin-right:8px}   /* its web's «● 7» apart from «Pagos ●» */
#mesa .side>.cal.fold .kvt.on{background:none;color:var(--mute);font-weight:400;cursor:pointer}#mesa .side>.cal.fold .kvt.on:hover{background:var(--cx-hov);color:var(--ink)}#mesa .side>.cal.fold .kvt.on .kvt-d{box-shadow:none}   /* folded, none shows chosen: each opens it */
#mesa .kvt-pend{background:var(--chg)}
#mesa .kvt-tarde{background:var(--red)}
#mesa .vcp-panel.kvp{padding:6px 16px 16px}
#mesa .side>.cal.fold>.kvp{display:none}
#mesa .side>.cal.fold.cal-anim>.kvp{display:block;animation:cal-fuera var(--d-m) var(--ease-m) forwards}
#mesa .side>.cal.cal-anim:not(.fold)>.kvp{animation:cal-dentro var(--d-m) var(--ease-m)}
/* the two folded (D-148): its tab as always, «Calendario» alone, pressed whole */
#mesa:not(.client) .side:has(>.tray.fold):has(>.cal.fold:not([hidden]))>.cal .kvt:not([data-t="cal"]){display:none}
#mesa:not(.client) .side:has(>.tray.fold):has(>.cal.fold:not([hidden]))>.cal .kvt[data-t="cal"]{padding:0;background:none;color:var(--ink);font-size:17px;font-weight:800;letter-spacing:-.025em;cursor:pointer}
#mesa:not(.client) .side:has(>.tray.fold):has(>.cal.fold:not([hidden]))>.cal .calhead.kvh{gap:6px 8px}
#mesa:not(.client) .side:has(>.tray.fold):has(>.cal.fold:not([hidden]))>.cal .cfold.kvf{padding:3px 0 3px 6px}
#mesa:not(.client) .side:has(>.tray.fold):has(>.cal.fold:not([hidden]))>.cal .kv-tabs{margin:0 10px 0 -3px}
@media (min-width:721px) and (max-width:820px){#mesa .calhead.kvh{gap:6px}#mesa .cfold.kvf{padding:3px}#mesa .calhead.kvh .kvt{padding:4px 8px;font-size:13px}#mesa .calhead.kvh>.kv-tabs{margin-right:0}}   /* a narrow column: the fold and its tabs in one row, «‹ mes ›» under them */
/* the right column fills the screen as the portal's (D-293): «Tus pagos» on top, 1/3, and «Cómo fue» 2/3, each one scrolls inside; one alone fills it */
#mesa .vc-lado{flex:0 0 360px;min-width:0;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) minmax(0,2fr);gap:12px;overflow:hidden}
#mesa .vc-parte{min-height:0;overflow-y:auto;background:var(--panel);border-radius:var(--r-lg);padding:18px 20px 20px;color:var(--ink)}
#mesa .vc-lado>.vc-parte:only-child{grid-row:1/-1}
#mesa:not(.client) .vc-lado{display:none}
#mesa.client .cont>.cont-der,#mesa.client .cont>.cont-side{display:none}#mesa .cont>.vc-lado{min-height:0}#mesa.client .cont{grid-template-columns:minmax(0,1fr)}#mesa.client.vc-lado-on .cont{grid-template-columns:minmax(0,1.6fr) minmax(320px,1fr)}   /* its vista cliente (D-312): the list and «Tus pagos», no calendar */
@media (max-width:980px){#mesa .cont>.vc-lado{display:flex;flex-direction:column;overflow:visible}#mesa .cont>.vc-lado>.vc-parte{overflow:visible}}   /* one column: each part as tall as it is */   /* without its parts, the calendar widens, as the portal */   /* «Solo contenido» in the vista cliente: «Tus pagos» in place of the agreement (D-297) */
#mesa.client .side>.cal{border-radius:inherit}   /* alone in its column (no tray): round on top too, as the drawing (D-240) */
#mesa.client.vc-lado-on .feed{width:min(440px,(100vw - var(--md-barra, 0px)) * .32);margin:0}
@media (prefers-reduced-motion:reduce){#mesa .vcp-tab{transition:none}#mesa .vcp-tab:active:not(.on){transform:none}}
#mesa.client .edot,#mesa.client .eico,#mesa.client .cmk,#mesa.client .cleg,#mesa.client .dmany,#mesa.client .chip.cx{display:none}
#mesa.client .chip{cursor:pointer}
@media (max-width:720px){#mesa .side>.cal:not(.fold){flex:none;height:42vh}#mesa .cfold b{font-size:14px}
  #mesa:not(.client) .side:has(>.tray.fold):has(>.cal.fold:not([hidden]))>.cal .kvt[data-t="cal"]{font-size:14px}
  /* the vista cliente with its parts: one column in the drawing's order, and the page scrolls (D-230) */
  #mesa.client:is(.vc-lado-on,:has(.side>.cal.vctabs)) .main{flex:1 1 auto;min-height:0;overflow-y:auto;align-items:stretch;gap:12px}
  #mesa.client:is(.vc-lado-on,:has(.side>.cal.vctabs)) .feed{flex:none;width:auto;height:620px;margin:0}
  #mesa.client:is(.vc-lado-on,:has(.side>.cal.vctabs)) .side{flex:none}
  #mesa.client .side>.cal.vctabs{height:auto}#mesa .cal.vctabs .calbody{flex:none;overflow:visible}
  #mesa .vc-lado{flex:none;display:flex;flex-direction:column;overflow:visible;gap:12px}#mesa .vc-parte{overflow:visible}#mesa .vc-parte{border-radius:var(--r-md);padding:16px}#mesa .vcp-panel{padding:10px 16px 16px}   /* the panels' text on one edge and their gap as the drawing (D-240) */
}`;
  I().estilo('mesa-cal-css', CSS);

  function onDbl(e) {                            // the month's name: back to the month the board opens with (D-159)
    const X = I(), pv = X && e.target.closest && e.target.closest('#mesa .side > .cal .cprov');
    if (pv) { if (M.provisional) { const r = M.provisional(pv.dataset.mes, false); if (r && r.error) X.toast(r.error, { error: true }); else X.toast('Mes fijado: sus fechas ya son firmes'); } return; }   // D-358
    if (!X || !e.target.closest || !e.target.closest('#mesa .side > .cal .cmes')) return;
    if (espSec(e.target.closest('.cal'))) { if (VE.m !== X.hoy().slice(0, 7)) { VE.m = X.hoy().slice(0, 7); render(); } return; }   // a sporadic client's page (D-377): today's month
    if (!X.S) { if (X.contCli && X.contCli() && view.m !== X.hoy().slice(0, 7)) { view.m = X.hoy().slice(0, 7); render(); } return; }   // the page (D-312): today's month
    const ini = mesInicial(X, span(X)); if (view.m !== ini) { view.m = ini; render(); }
  }
  // ---------- the right click (D-285): in a day, what can be made there; on a chip, what it is ----------
  // A day: «Nueva sesión» (that day and the client), «Nueva tarea» (with them; made only with a title, D-204) and, if the day
  // is the board's, «Nueva historia» (one to design that day; the stories' view opens on it). A post: «Abrir». A session:
  // «Abrir», «Duplicar sesión», «Eliminar sesión». Never in the vista cliente nor in a paused tab; elsewhere, the browser's.
  function onCtx(e) {
    const X = I(), sec = X && e.target.closest ? e.target.closest('#mesa .side > .cal') : null, esp = espSec(sec), cc = X && !X.S && X.contCli ? X.contCli() : null; if (!X || (!X.S && !cc && !esp) || !X.menu || !e.target.closest) return;   // also the page of a client of «Solo contenido» (D-312) and of a sporadic one (D-377)
    if (!sec || X.root().classList.contains('client') || (X.tapada ?? X.locked) || sec.hasAttribute('data-vc')) return;   // its «Vista cliente»: no menu (D-378); in «mira» it opens, its entries cut where they change (D-553)
    const ch = e.target.closest('.chip'), dia = e.target.closest('.cday[data-day]'), P = M.personal, cli = esp ? sec.dataset.cli : X.S ? X.S.client : cc;
    let l = null;
    if (ch && ch.dataset.ses) {
      const id = ch.dataset.ses, de = `.side > .cal .chip[data-ses="${cssq(id)}"]`;
      l = [{ t: 'Abrir', hacer: () => P && P.abrirSesion && P.abrirSesion(id, { de, vc: false, cli }) }, { t: 'Duplicar sesión', off: !(P && P.duplicarSesion), hacer: () => P.duplicarSesion(id) }, { t: 'Eliminar sesión', off: !(P && P.borrarSesion), hacer: () => P.borrarSesion(id) }];   // «Eliminar», with «Deshacer» (D-385)
    } else if (ch && ch.dataset.slot) { const id = ch.dataset.slot; l = [{ t: 'Abrir', hacer: () => X.openDetail(id, 0) }]; }
    else if (ch && ch.dataset.tk) { const id = ch.dataset.tk; l = [{ t: 'Abrir', off: !(P && P.abrirTarea), hacer: () => P.abrirTarea(id, { de: `.side > .cal .chip[data-tk="${cssq(id)}"]` }) }, { t: 'Eliminar tarea', off: !(P && P.borrarTarea), hacer: () => P.borrarTarea(id) }]; }   // as in Tareas (D-385, D-586)
    else if (ch && ch.dataset.ent) { const id = ch.dataset.ent; l = [{ t: 'Abrir', off: !(M.entregasUI && M.entregasUI.abrir), hacer: () => M.entregasUI.abrir(id) }]; }   // D-290
    else if (ch && ch.dataset.hito) { const id = ch.dataset.hito; l = [{ t: 'Abrir la campaña', off: !(M.campanasUI && M.campanasUI.abrir), hacer: () => M.campanasUI.abrir(id) }]; }   // D-392
    else if (ch && ch.dataset.prev) { const id = ch.dataset.prev; l = [{ t: 'Abrir', hacer: () => X.withPrev(() => X.openPast(id), 'open') }]; }
    else if (dia) { const d = dia.dataset.day, c = diaCrear(X, sec, d); if (c) l = menuDia(c, d, `.side > .cal .cday[data-day="${d}"]`); }   // what its window makes (D-585)
    if (!l) return;
    e.preventDefault(); e.stopPropagation();
    X.menu(e.clientX, e.clientY, l, { label: 'Calendario' });
  }
  function nuevaHistoria(d) {                    // one to design that day, and the stories' view on it (D-285)
    if (!M.hs.anadir(d)) return;
    M.hs.ver(true);
    requestAnimationFrame(() => { const X = I(), r = X && X.root().querySelector(`.hv .hv-rail[data-day="${d}"]`); if (r) r.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  }
  // ---------- the day's window (D-390): all of a day, from a click on its empty part ----------
  // A loose piece (the campaign's calendar uses it too, lot 4): it gets the day, the place to open by (the day's cell) and its
  // things, each with what it draws (a copy of how its calendar draws it), its time and what opens it. The list goes by time, what
  // has no time at the end; its title, the day and how many. A click on one opens it as always and the window steps aside; Esc
  // there brings the list back; Esc on the list closes it; a click outside closes everything. ↑ ↓ move, Enter opens, the focus
  // goes back where it was. Never in a «Vista cliente».
  //   1.48 (D-584): it makes too. With o.crear ({cliente, donde, campana, historia, ve}) it opens on an empty day as well and keeps
  // up when its day empties; under its list, a field «Nueva tarea» (Enter makes it with that day and that client and the window
  // stays, the field empty, for the next) and one line with what else that day makes, each opening its usual making with the day
  // set. Its keys stay its own: ↑ ↓ and Enter in the list, the field's own typing, and Tab around the list, the field and the
  // buttons. Its list is drawn again in its place when its calendar is (alDia): the field and the focus are never touched
  const DV = { el: null, o: null, tras: false, antes: null };
  const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], DIAS_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const dvAbierto = () => { const X = I(), r = X && X.root && X.root(); return !!(r && (r.querySelector(':scope > .detail:not([hidden])') || r.querySelector('.pp-ov'))); };   // what it opened: a post's window, a card or a session's sheet
  function dvItems(o) {
    const l = (typeof o.items === 'function' ? o.items() : o.items) || [], k = x => (/^\d{2}:\d{2}$/.test(x.hora || '') ? x.hora : '99:99');
    return l.map((x, i) => ({ ...x, i })).sort((a, b) => k(a).localeCompare(k(b)) || a.i - b.i);   // by time; without one, at the end, as drawn
  }
  function dvPintar() {
    const o = DV.o, X = I(), w = DV.el, l = dvItems(o); DV.l = l;
    if (!l.length && !o.crear) { dvCerrar(); return; }
    if (!w.firstChild) {   // its frame, once: what is written in its field is never drawn again
      const d = o.dia, MS = X.MONTHS, t = `${DIAS_L[new Date(d + 'T12:00:00Z').getUTCDay()]} ${+d.slice(8)} de ${MS[+d.slice(5, 7) - 1]}`;
      w.innerHTML = `<div class="dv-cab"><h3 id="dv-t">${esc(t.charAt(0).toUpperCase() + t.slice(1))}</h3><span class="dv-n"></span></div><div class="dv-l" role="listbox" aria-labelledby="dv-t"></div>` + (o.crear ? dvCrearHTML(o) : '');
    }
    const n = w.querySelector('.dv-n'), nt = !l.length ? '' : l.length === 1 ? '1 cosa' : l.length + ' cosas'; if (n.textContent !== nt) n.textContent = nt; n.hidden = !nt;
    const L = w.querySelector('.dv-l'), h = l.map((x, i) => `<div class="dv-f" role="option" tabindex="-1" data-dv="${i}" aria-label="${esc(x.titulo || '')}">${x.html}</div>`).join('');
    if (DV.lh !== h) {   // only when it changed: a row with the focus is focused again
      const a = document.activeElement, enL = !!(a && L.contains(a)), on = [...L.querySelectorAll('.dv-f')].findIndex(x => x.classList.contains('on'));
      DV.lh = h; L.innerHTML = h;
      L.querySelectorAll('.dv-f .sigue-i, .dv-f .sigue-d').forEach(x => x.classList.remove('sigue-i', 'sigue-d'));   // alone in its list, a session of several days is whole
      L.querySelectorAll('.dv-f *').forEach(x => { x.removeAttribute('id'); x.removeAttribute('tabindex'); for (const at of [...x.attributes]) if (/^data-/.test(at.name)) x.removeAttribute(at.name); if (/^(BUTTON|INPUT|A)$/.test(x.tagName)) x.tabIndex = -1; });   // a drawing, not a second copy that acts
      if (on >= 0 && l.length) { const f = L.querySelectorAll('.dv-f'), k = Math.min(on, f.length - 1); f[k].classList.add('on'); if (enL) f[k].focus({ preventScroll: true }); }
      else if (enL) { const i = w.querySelector('.dv-in'); if (i) i.focus({ preventScroll: true }); }
    }
    L.hidden = !l.length;
    dvColocar();
  }
  const MAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>';   // Lucide «plus»
  function dvCrearHTML(o) {
    DV.cr = crearDe(o.crear, o.dia);
    return `<div class="dv-cr"><input class="dv-in" type="text" placeholder="Nueva tarea" aria-label="Nueva tarea para este día" autocomplete="off" enterkeyhint="done">`
      + `<div class="dv-bs" role="group" aria-label="Crear en este día">${DV.cr.map((x, i) => `<button type="button" class="dv-b" data-dvc="${i}" aria-label="${esc(x.m || x.t)}"${x.off ? ' disabled' : ''}>${MAS}<span>${esc(x.t)}</span></button>`).join('')}</div></div>`;
  }
  // Enter in its field: the task with that day and that client; the window stays, its field empty. A day of Tareas with no filter doesn't
  // say whose: «¿Personal o trabajo?» under the field (D-875), and what it answers (q) makes it; closed without an answer, the text stays. Where that calendar doesn't draw
  // tasks (a campaign's, a day off the board), a line says where it went, as the iPhone's (D-582)
  async function dvTarea(q) {
    const o = DV.o, w = DV.el, i = w && w.querySelector('.dv-in'), txt = i ? i.value.trim() : '', P = M.personal;
    if (!o || !o.crear || !txt || !P || !P.crearTarea || DV.creando) return;
    const de = q || (o.crear.personal ? { personal: true } : o.crear.cliente ? { cliente: o.crear.cliente } : o.crear.trabajo ? { clientes: [] } : null);   // trabajo: the window of Tareas filtered by «Trabajo» (D-942)
    if (!de && P.pregunta && P.pregunta.abrir({ ancla: () => (DV.el === w ? i : null), foco: () => (DV.el === w ? i : null), alElegir: x => { if (DV.el === w) dvTarea(x); } })) return;
    DV.creando = true; let r = null;
    try { const cli = (o.crear.donde === 'tablero' || o.crear.donde === 'cont') && o.crear.ve !== false ? o.crear.cliente || null : null; r = await P.crearTarea({ txt, fecha: o.dia, ...de, cli }); } finally { DV.creando = false; }   // cli: the board's ⌘Z reaches it, as a task dragged there (D-373): only one its calendar shows, with the client of when it opened (review of lot 5)
    if (!r) return;
    if (i.isConnected && i.value.trim() === txt) i.value = '';
    if (o.crear.hecha) o.crear.hecha(r);
    if (o.crear.ve === false) { const X = I(); if (X && X.toast) X.toast(`Guardado en Tareas, para el ${DIAS_C[new Date(o.dia + 'T12:00:00Z').getUTCDay()]} ${+o.dia.slice(8)}.`); }
  }
  function dvCrear(i) {   // one of its buttons: the window goes and its making opens, with that day
    const x = DV.cr && DV.cr[i]; if (!x || x.off) return;
    dvCerrar(true); x.hacer();
  }
  function dvColocar() {
    const a = DV.o.ancla, w = DV.el; if (!w) return; const A = I().anchura, izq = A.barra(), medio = izq + A.util() / 2;
    const r = a && a.isConnected ? a.getBoundingClientRect() : DV.r || { left: medio, right: medio, top: 120, bottom: 120 }; DV.r = r;
    const W0 = w.offsetWidth, H0 = w.offsetHeight, m = 8;
    let x = r.right + m; if (x + W0 > innerWidth - m) x = r.left - m - W0; if (x < izq + m) x = Math.max(izq + m, Math.min(innerWidth - m - W0, r.left));   // beside the day, inside the Mesa
    w.style.transformOrigin = x < r.left ? 'top right' : 'top left';   // it grows from the side of its day
    let y = r.top; if (y + H0 > innerHeight - m) y = innerHeight - m - H0; if (y < m) y = m;
    w.style.left = Math.round(x) + 'px'; w.style.top = Math.round(y) + 'px';
  }
  function dvAbrir(o) {
    if (!o || !o.dia) return false;
    if (DV.el) dvCerrar(true);
    const X = I(), root = X && X.root && X.root(); if (!root || root.classList.contains('client')) return false;
    if (!o.crear && !dvItems(o).length) return false;   // an empty day opens nothing, unless it makes (D-584)
    DV.o = o; DV.tras = false; DV.t = Date.now(); DV.lh = null; DV.cr = null; DV.antes = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    const w = DV.el = document.createElement('div'); w.className = 'dv' + (o.crear ? ' crea' : ''); w.setAttribute('role', 'dialog'); w.setAttribute('aria-labelledby', 'dv-t');
    root.append(w); dvPintar(); if (!DV.el) return false;
    requestAnimationFrame(() => { if (DV.el === w) w.classList.add('on'); });
    if (DV.l.length) dvFoco(0); else { const i = w.querySelector('.dv-in'); if (i) i.focus({ preventScroll: true }); }   // an empty day: straight into its field
    return true;
  }
  function dvFoco(i) { if (!DV.el) return; const f = DV.el.querySelectorAll('.dv-f'); if (!f.length) return; const k = Math.max(0, Math.min(f.length - 1, i)); f.forEach((x, j) => x.classList.toggle('on', j === k)); f[k].focus({ preventScroll: false }); }
  const dvPreg = () => { const P = M.personal; return P && P.pregunta && P.pregunta.abierta() ? P.pregunta : null; };   // its question, up (D-875)
  function dvCerrar(ya) {
    clearInterval(DV.vigia); DV.vigia = 0; if (DV.el && !DV.tras && dvPreg()) dvPreg().cerrar();
    const w = DV.el, antes = DV.antes; DV.el = null; DV.o = null; DV.tras = false; DV.antes = null; if (!w) return;
    if (ya || matchMedia('(prefers-reduced-motion: reduce)').matches) w.remove(); else { w.classList.remove('on'); setTimeout(() => w.remove(), 200); }
    if (antes && antes.isConnected) { try { antes.focus({ preventScroll: true }); } catch (e) { /* */ } }
  }
  function dvVolver() { clearInterval(DV.vigia); DV.vigia = 0; if (!DV.el) return; DV.tras = false; DV.el.classList.remove('tras'); dvPintar(); if (!DV.el) return; if (DV.el.querySelector('.dv-f')) dvFoco(DV.ult || 0); else { const i = DV.el.querySelector('.dv-in'); if (i) i.focus({ preventScroll: true }); } }   // its list emptied: into its field (review of lot 5)   // back from what it opened: the list as it is now
  // what it opened is watched (its own Esc may stop the key before it gets here): once it closes, a click outside it closes
  // everything and anything else (Esc, its «Cerrar») brings the list back; something that opens in its place (a delivery in its
  // column) leaves nothing on top: the window goes
  function dvElegir(i) {
    const x = DV.l && DV.l[i]; if (!x || typeof x.abrir !== 'function') return;
    DV.ult = i; DV.tras = true; DV.el.classList.add('tras'); DV.visto = false; DV.t0 = Date.now(); DV.fueraT = 0;
    clearInterval(DV.vigia); DV.vigia = setInterval(dvVigia, 100);
    try { x.abrir(); } catch (e) { dvVolver(); return; }
    if (dvAbierto()) DV.visto = true;
  }
  function dvVigia() {
    if (!DV.el || !DV.tras) { clearInterval(DV.vigia); DV.vigia = 0; return; }
    if (dvAbierto()) { DV.visto = true; return; }
    if (DV.visto) { if (Date.now() - DV.fueraT < 2000) dvCerrar(true); else dvVolver(); return; }
    if (Date.now() - DV.t0 > 3000) dvCerrar(true);   // nothing came on top (a delivery opens in its column): the window goes
  }
  function dvTecla(e) {
    if (!DV.el) return;
    if (DV.tras) return;   // its own keys: Esc closes what it opened, and then the list comes back (dvVigia)
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dvCerrar(); return; }
    const f = [...DV.el.querySelectorAll('.dv-f')], i = f.findIndex(x => x.classList.contains('on')), a = document.activeElement;
    const enIn = !!(a && DV.el.contains(a) && a.classList.contains('dv-in')), enB = !!(a && DV.el.contains(a) && a.closest('.dv-b'));
    if (e.key === 'Tab') {   // the focus stays in the window while it is up: its list (one stop), its field, its buttons (D-584)
      e.preventDefault(); e.stopPropagation(); DV.el.classList.add('tecl');
      const p = [f[i] || f[0], DV.el.querySelector('.dv-in'), ...DV.el.querySelectorAll('.dv-b:not(:disabled)')].filter(Boolean); if (!p.length) return;
      const k = enIn || enB ? p.indexOf(a) : 0, n = p[((k < 0 ? 0 : k) + (e.shiftKey ? -1 : 1) + p.length) % p.length];
      if (n.classList.contains('dv-f')) dvFoco(f.indexOf(n)); else n.focus({ preventScroll: true });
      DV.el.querySelectorAll('.dv-tab').forEach(x => x.classList.remove('dv-tab')); if (n.classList.contains('dv-in')) n.classList.add('dv-tab');   // its field reached with Tab: the Mesa's ring, until its first key (D-614)
      return;
    }
    if (enIn && !/^(Shift|Meta|Alt|Control|CapsLock)$/.test(e.key)) a.classList.remove('dv-tab');
    if (enIn) { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); e.stopPropagation(); dvTarea(); } return; }   // its field: the rest is its typing
    if (enB) return;   // a button: its own Enter and space (its click, dvClic)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!f.length) return; e.preventDefault(); e.stopPropagation(); DV.el.classList.add('tecl'); dvFoco(i + (e.key === 'ArrowDown' ? 1 : -1)); return; }
    if (e.key === 'Enter' && f[i]) { e.preventDefault(); e.stopPropagation(); dvElegir(i); }
  }
  // a click outside: with the list up, it closes it and does nothing else; behind what it opened, if that closed, everything goes
  let dvTrag = 0;
  const parar = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  function dvFuera(e) {
    if (!DV.el) return;
    const pr = dvPreg(); if (pr && pr.suya(e.target)) return;   // its question's own clicks, and those of the clients of a card it opened (D-875)
    DV.el.querySelectorAll('.dv-tab').forEach(x => x.classList.remove('dv-tab'));   // the pointer, anywhere: its field's ring was only for the keyboard (D-614)
    if (e.button === 2 || (e.button === 0 && e.ctrlKey)) { if (!DV.tras && !DV.el.contains(e.target)) dvCerrar(true); return; }   // a right click (also ctrl + click): its menu, without the window over it; behind what it opened, it stays
    if (e.button > 0 || DV.el.contains(e.target)) return;
    if (!DV.tras && Date.now() - DV.t < 450 && DV.o && DV.o.ancla && DV.o.ancla.contains(e.target)) { parar(e); dvTrag = Date.now(); return; }   // the second click of a double click on its day
    if (DV.tras) { const ov = e.target.closest && e.target.closest('.pp-ov, #mesa > .detail'); DV.fueraT = ov && ov !== e.target ? 0 : Date.now(); return; }   // on its veil or beside it: outside
    if (pr) { pr.cerrar(); dvTrag = Date.now(); parar(e); return; }   // outside both: only the question goes, what is written stays
    dvCerrar(); dvTrag = Date.now(); parar(e);
  }
  function dvClic(e) {
    if (dvTrag && Date.now() - dvTrag < 500) { dvTrag = 0; parar(e); return; }   // the click of that press
    if (!DV.el || DV.tras || !DV.el.contains(e.target)) return;
    if (e.target.closest('.dv-in')) { e.target.closest('.dv-in').classList.remove('dv-tab'); return; }   // its field: a click puts the caret, as always (D-584); with the pointer, no ring (D-614)
    const b = e.target.closest('.dv-b'); if (b) { parar(e); dvCrear(+b.dataset.dvc); return; }
    const f = e.target.closest('.dv-f'); parar(e); if (f) dvElegir(+f.dataset.dv);
  }
  const dvMover = () => { if (DV.el && !DV.tras) dvColocar(); };
  // What a day of a calendar makes (D-584, D-585), the same in its window and in its right click: a session and a meeting with that
  // day and its client; in the board, a story (a day of the board with a feed, D-290); in «Solo contenido», a delivery; in a
  // campaign, a deliverable with that day fixed. c: {cliente, donde: 'tablero' | 'cont' | 'esp' | 'tareas' | 'campana', campana, historia}
  function crearDe(c, d) {
    const P = M.personal, ses = !!(P && P.nuevaSesion), l = [
      { k: 'sesion', t: 'Sesión', m: 'Nueva sesión', off: !ses, hacer: () => P.nuevaSesion({ fecha: d, cliente: c.cliente, campana: c.campana }) },
      { k: 'reunion', t: 'Reunión', m: 'Nueva reunión', off: !ses, hacer: () => P.nuevaSesion({ fecha: d, cliente: c.cliente, clase: 'reunion', campana: c.campana }) }];   // D-291
    if (c.historia && M.hs && M.hs.anadir) l.push({ k: 'historia', t: 'Historia', m: 'Nueva historia', hacer: () => nuevaHistoria(d) });
    if (c.donde === 'cont' && c.entrega) l.push({ k: 'entrega', t: 'Entrega', m: 'Nueva entrega', off: !(M.entregasUI && M.entregasUI.nueva), hacer: () => M.entregasUI.nueva(d) });
    if (c.donde === 'campana') l.push({ k: 'entregable', t: 'Entregable', m: 'Nuevo entregable', off: !(M.campanasUI && M.campanasUI.nuevoEntregable), hacer: () => M.campanasUI.nuevoEntregable(c.campana, d) });
    return l;
  }
  // its right click: the same, and «Nueva tarea» (with them, in big: made only with a title, D-204), first, as in its window (D-613);
  // de, the day to go back to
  function menuDia(c, d, de) {
    const X = I(), P = M.personal, kb = `${+d.slice(8)} ${X.MONTHS[+d.slice(5, 7) - 1].slice(0, 3)}`, l = crearDe(c, d), e = x => ({ t: x.m, kb, off: x.off, hacer: x.hacer });
    const m = [{ t: 'Nueva tarea', kb, off: !(P && P.nuevaTarea), hacer: () => P.nuevaTarea({ fecha: d, cliente: c.cliente, personal: c.personal, de }) }, ...l.slice(0, 2).map(e)];
    if (l.length > 2) m.push('-', ...l.slice(2).map(e));
    return m;
  }
  // a day of a calendar of this file: the board's (its client; a story only on a day of the board with a feed), the page of a client
  // of «Solo contenido» (D-312) and a sporadic client's (D-377). ve: whether that calendar draws the task made there (D-586)
  function diaCrear(X, sec, d) {
    const esp = espSec(sec), cc = !X.S && X.contCli ? X.contCli() : null, cli = esp ? sec.dataset.cli : X.S ? X.S.client : cc; if (!cli) return null;
    const cont = !esp && !!(cc || (X.S && X.esContenido && X.esContenido(X.S.client))), sp = !esp && X.S ? span(X) : null, en = !!(sp && d >= sp.lo && d <= sp.hi);
    return { cliente: cli, donde: esp ? 'esp' : cont ? 'cont' : 'tablero', historia: en && !cont, entrega: !!cc, ve: esp || (cont && !X.S) || en };   // a delivery only on its own page (an old board of the client: no, review of lot 5)
  }
  // the board's calendars: a day's chips as its window's things (the chip opens as always: its own click)
  function dvDeCday(cd) {
    const sel = c => c.dataset.slot ? `[data-slot="${cssq(c.dataset.slot)}"]` : c.dataset.prev ? `[data-prev="${cssq(c.dataset.prev)}"]` : c.dataset.ses ? `[data-ses="${cssq(c.dataset.ses)}"]` : c.dataset.ent ? `[data-ent="${cssq(c.dataset.ent)}"]` : c.dataset.tk ? `[data-tk="${cssq(c.dataset.tk)}"]` : c.dataset.hid ? `[data-hid="${cssq(c.dataset.hid)}"]` : null;   // a hito too (D-392)
    const d = cd.dataset.day, q = `#mesa .side > .cal .cday[data-day="${cssq(d)}"]`;
    // a bar over this day (D-632): listed as that day's chip, its time on its first day; first, as before (things of several days)
    const deBarra = c0 => { const X = I(), g = c0.parentElement; return !X || !g ? [] : [...g.querySelectorAll(':scope > .cbar')].filter(c => (c.dataset.dias || '').split(',').includes(d)).map(c => {
      const o = BARX.get(c.dataset.ses ? 's:' + c.dataset.ses : 't:' + c.dataset.tk), k = sel(c); if (!o) return null;
      const html = o.x ? sesHTML(X, o.x, d) : tkHTML(X, o.k, X.hoy(), d), x = o.x || o.k;
      return { html, hora: x.fecha === d ? x.hora || '' : '', titulo: c.title || c.textContent.trim(), abrir: () => { const n = k && document.querySelector('#mesa .side > .cal .cgrid > .cbar' + k); if (n) n.click(); }, _o: [x.fecha, String(x.id)] };
    }).filter(Boolean).sort((a, b) => (a._o[0] < b._o[0] ? -1 : a._o[0] > b._o[0] ? 1 : a._o[1].localeCompare(b._o[1]))); };   // by its first day, as the chips were (enOrden)
    return () => { const c0 = document.querySelector(q) || cd; return [...deBarra(c0), ...[...c0.querySelectorAll(':scope > .chip')].map(c => { const k = sel(c), t = c.querySelector('.ct'); return { html: c.outerHTML, hora: t ? t.textContent.trim() : '', titulo: c.title || c.textContent.trim(), abrir: () => { const n = k && document.querySelector(q + ' > .chip' + k); if (n) n.click(); } }; })]; };
  }

  // ---------- the month goes on below (D-612) ----------
  // Every calendar body of this file (the board's, «Solo contenido», a sporadic client's, the vista cliente's) knows whether there
  // is more under its bottom edge: its scroll, its size and its content's (a ResizeObserver, renewed with each drawing so a body
  // drawn over is let go). Folded (no body to see) or all in sight, nothing
  const sigueRO = window.ResizeObserver ? new ResizeObserver(l => l.forEach(e => sigue(e.target.closest && e.target.closest('.calbody')))) : null;
  function sigue(b) { if (!b || !b.isConnected) return; const v = b.clientHeight > 0 && b.scrollHeight - b.scrollTop - b.clientHeight > (parseFloat(getComputedStyle(b).paddingBottom) || 0) + 1; if (b.classList.contains('cb-sigue') !== v) b.classList.toggle('cb-sigue', v); }
  function sigueTodos() {
    if (sigueRO) sigueRO.disconnect();
    document.querySelectorAll('#mesa .calbody').forEach(b => { if (sigueRO) { sigueRO.observe(b); if (b.firstElementChild) sigueRO.observe(b.firstElementChild); } else sigue(b); });   // the observer tells the first time, after the layout and before painting: no layout forced on each drawing
  }
  const sigueScroll = e => { const b = e.target; if (b && b.classList && b.classList.contains('calbody')) sigue(b); };
  const ON = [['pointerover', onOver], ['click', onClick, false], ['dblclick', onDbl, false], ['contextmenu', onCtx, false], ['pointerdown', onDown], ['pointermove', onMove], ['pointerup', end], ['pointercancel', onCancel], ['keydown', onKey]];
  ON.push(['keydown', dvTecla]);   // the day's window (D-390)
  ON.forEach(([t, f, c]) => document.addEventListener(t, f, c !== false));
  // its pointer and click on the window, in capture: before every listener of the page (personal.js, web.js: a click outside does nothing else)
  window.addEventListener('pointerdown', dvFuera, true); window.addEventListener('click', dvClic, true);
  window.addEventListener('resize', dvMover); window.addEventListener('scroll', dvMover, true);
  document.addEventListener('scroll', sigueScroll, true);   // a calendar's body scrolled: its fade (D-612)
  document.addEventListener('mesa-tareas', alTareas);
  const alEntregas = () => { const X = I(); if (X && X.contCli && X.contCli()) render(); };   // a delivery changed (D-290), on its page (D-312)
  document.addEventListener('mesa-entregas', alEntregas);
  const alCampanas = () => { const X = I(); if (X && X.shellReady && X.shellReady()) render(); };   // a campaign changed (D-392): its hitos in the calendar
  document.addEventListener('mesa-campanas', alCampanas);
  M.calendario = {
    version: VERSION, render, vencidas: abrirVencidas, pastilla, pastillaPintar, kvAlDia, avisos: () => avisos(I()), movido: () => Date.now() - noClick < 400,
    _off: () => { dvCerrar(true); window.removeEventListener('pointerdown', dvFuera, true); window.removeEventListener('click', dvClic, true); window.removeEventListener('resize', dvMover); window.removeEventListener('scroll', dvMover, true); document.removeEventListener('scroll', sigueScroll, true); if (sigueRO) sigueRO.disconnect(); ON.forEach(([t, f, c]) => document.removeEventListener(t, f, c !== false)); document.removeEventListener('mesa-tareas', alTareas); document.removeEventListener('mesa-entregas', alEntregas); document.removeEventListener('mesa-campanas', alCampanas); if (mv) onCancel(); }
  };
  // the day's window, for whoever draws a calendar (personal.js, the campaign's): {dia, ancla, items: [{html, hora, titulo, abrir}] or a function}
  // 1.48 (D-584, D-585): crear in abrir (what that day makes: {cliente, donde, campana, ve}); menu(x, y, crear, dia, de), its right
  // click (never in a «Vista cliente» nor with the Mesa covered); alDia(), its list drawn again where its calendar was
  M.diaVentana = {
    abrir: dvAbrir, cerrar: () => dvCerrar(true), abierta: () => !!DV.el, alDia: () => { if (DV.el && !DV.tras) dvPintar(); },
    menu: (x, y, c, d, de) => { const X = I(); if (!X || !X.menu || !c || !/^\d{4}-\d{2}-\d{2}$/.test(d || '') || X.root().classList.contains('client') || (X.tapada ?? X.locked)) return false; X.menu(x, y, menuDia(c, d, de), { label: 'Calendario' }); return true; }
  };
  render();                                     // the mesa may have drawn its board before this file arrived
  (window.MESA_CARGA = window.MESA_CARGA || {}).calendario = 'ok';   // it ran to the end: a module that throws while loading is told apart (D-115)
})();
